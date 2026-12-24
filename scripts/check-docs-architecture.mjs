#!/usr/bin/env node
/**
 * Mechanical CI guard for repository documentation architecture & markdown links.
 */
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(__dirname, '..')
const LINK_RE = /\[[^\]]+\]\(([^)]+)\)/g
const SKIP_PREFIXES = ['http://', 'https://', 'mailto:', 'file://', '#']

const errors = []

function resolveLinks(mdPath) {
  const targets = new Set()
  const content = fs.readFileSync(mdPath, 'utf8')
  for (const match of content.matchAll(LINK_RE)) {
    const raw = match[1]
    const href = raw.trim().split(/\s+/)[0].split('#', 1)[0]
    if (!href || SKIP_PREFIXES.some((prefix) => href.startsWith(prefix))) {
      continue
    }
    const target = path.resolve(path.dirname(mdPath), href)
    if (!fs.existsSync(target)) {
      errors.push(`broken link in ${path.relative(ROOT, mdPath)}: ${raw}`)
    }
    targets.add(target)
  }
  return targets
}

const agentsPath = path.join(ROOT, 'AGENTS.md')
const claudePath = path.join(ROOT, 'CLAUDE.md')
const ledgerPath = path.join(ROOT, 'docs', 'README.md')

if (!fs.existsSync(ledgerPath)) {
  console.error('FAIL: missing docs/README.md')
  process.exit(1)
}

if (!fs.existsSync(agentsPath)) {
  errors.push('missing AGENTS.md')
} else {
  const agentLinks = resolveLinks(agentsPath)
  if (!agentLinks.has(ledgerPath)) {
    errors.push('AGENTS.md does not link to docs/README.md')
  }
  const agentsText = fs.readFileSync(agentsPath, 'utf8')
  if (!agentsText.includes('git rev-parse --show-superproject-working-tree')) {
    errors.push('AGENTS.md missing upward superproject check')
  }
}

if (!fs.existsSync(claudePath) || fs.realpathSync(claudePath) !== fs.realpathSync(agentsPath)) {
  errors.push('CLAUDE.md missing or does not resolve to AGENTS.md')
}

const indexed = resolveLinks(ledgerPath)

const trackedDocs = execFileSync('git', ['ls-files', 'docs/'], {
  cwd: ROOT,
  encoding: 'utf8',
})
  .split(/\r?\n/)
  .filter((rel) => rel.endsWith('.md') && rel !== 'docs/README.md')

for (const rel of trackedDocs) {
  const docPath = path.resolve(ROOT, rel)
  if (!fs.existsSync(docPath)) continue
  resolveLinks(docPath)
  if (!indexed.has(docPath)) {
    errors.push(`orphan doc not linked in docs/README.md: ${rel}`)
  }
  const header = fs.readFileSync(docPath, 'utf8').split(/\r?\n/).slice(0, 10).join('\n')
  if (!header.includes('Status:') || !header.includes('Authority:')) {
    errors.push(`missing Status:/Authority: in first 10 lines: ${rel}`)
  }
}

const desktopReadme = path.join(ROOT, 'desktop', 'README.md')
if (fs.existsSync(desktopReadme)) {
  const header = fs.readFileSync(desktopReadme, 'utf8').split(/\r?\n/).slice(0, 10).join('\n')
  if (!header.includes('Status:') || !header.includes('Authority:')) {
    errors.push('missing Status:/Authority: in first 10 lines: desktop/README.md')
  }
  if (!indexed.has(desktopReadme)) {
    errors.push('desktop/README.md not linked in docs/README.md')
  }
}

if (errors.length > 0) {
  console.error('FAIL:\n- ' + errors.join('\n- '))
  process.exit(1)
}

console.log(
  `OK: docs/README.md ledger, AGENTS.md chain, and ${trackedDocs.length} tracked docs/*.md verified`,
)
