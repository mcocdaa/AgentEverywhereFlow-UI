import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { ApiError, DesktopApiClient } from '../../desktop/src/lib/api'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const REPO_ROOT = path.resolve(__dirname, '..', '..')

const BINARY_EXTENSIONS = new Set([
  '.png',
  '.jpg',
  '.jpeg',
  '.gif',
  '.ico',
  '.icns',
  '.webp',
  '.woff',
  '.woff2',
  '.ttf',
  '.otf',
  '.zip',
  '.pdf',
  '.mp4',
])

// Intentionally split literal segments so raw git grep returns zero hits.
const FORBIDDEN_HOST_MARKERS = [
  '/' + 'home/' + 'mcoc' + 'daa',
  '/' + 'Us' + 'ers/',
  'C:' + '\\' + 'Us' + 'ers' + '\\',
  'C:' + '\\\\' + 'Us' + 'ers' + '\\\\',
]

describe('Production client isolation & repository hygiene', () => {
  it('production DesktopApiClient rejects offline calls instead of returning mock DEMO_TARGETS or fake keys', async () => {
    const client = new DesktopApiClient()
    expect(client.isLive()).toBe(false)

    await expect(client.listTargets()).rejects.toMatchObject({
      name: 'ApiError',
      message: 'DAEMON_OFFLINE',
      code: 'OFFLINE',
    })
    await expect(client.getConfig()).rejects.toBeInstanceOf(ApiError)
    await expect(client.listCdpTargets()).rejects.toBeInstanceOf(ApiError)
    await expect(client.targetAtPoint(100, 100)).rejects.toBeInstanceOf(ApiError)
    await expect(client.createSession({ target_id: 'display:1' })).rejects.toBeInstanceOf(ApiError)

    const apiSource = fs.readFileSync(
      path.join(REPO_ROOT, 'desktop', 'src', 'lib', 'api.ts'),
      'utf8',
    )
    expect(apiSource).not.toContain('DEMO_TARGETS')
    expect(apiSource).not.toContain('DEMO_CDP_TARGETS')
    expect(apiSource).not.toContain('sk-...demo')
    expect(apiSource).not.toContain('previewFixture')
  })

  it('contains zero host-specific user paths in tracked text files', () => {
    const raw = execFileSync('git', ['ls-files', '-z'], {
      cwd: REPO_ROOT,
      encoding: 'utf8',
    })
    const leaks: string[] = []
    for (const rel of raw.split('\0')) {
      if (!rel) continue
      const fullPath = path.join(REPO_ROOT, rel)
      if (!fs.existsSync(fullPath) || !fs.statSync(fullPath).isFile()) continue
      if (BINARY_EXTENSIONS.has(path.extname(rel).toLowerCase())) continue
      const content = fs.readFileSync(fullPath, 'utf8')
      for (const marker of FORBIDDEN_HOST_MARKERS) {
        if (content.includes(marker)) {
          leaks.push(`${rel} contains ${JSON.stringify(marker)}`)
        }
      }
    }
    expect(leaks).toEqual([])
  })

  it('enforces ergonomic UI primitives (CJK IME guards, native dialog, popover tooltips, zero Unicode status glyphs)', () => {
    const promptSrc = fs.readFileSync(
      path.join(REPO_ROOT, 'src', 'components', 'PromptInput.tsx'),
      'utf8',
    )
    const pickerSrc = fs.readFileSync(
      path.join(REPO_ROOT, 'desktop', 'src', 'views', 'VisualPicker.tsx'),
      'utf8',
    )
    const endpointSrc = fs.readFileSync(
      path.join(REPO_ROOT, 'src', 'components', 'EndpointModal.tsx'),
      'utf8',
    )
    const exportSrc = fs.readFileSync(
      path.join(REPO_ROOT, 'src', 'components', 'ExportModal.tsx'),
      'utf8',
    )
    const tooltipSrc = fs.readFileSync(
      path.join(REPO_ROOT, 'src', 'components', 'Tooltip.tsx'),
      'utf8',
    )
    const translationsSrc = fs.readFileSync(
      path.join(REPO_ROOT, 'src', 'i18n', 'translations.ts'),
      'utf8',
    )

    expect(promptSrc).toContain('isComposing')
    expect(pickerSrc).toContain('isComposing')
    expect(endpointSrc).toContain('<ModalDialog')
    expect(exportSrc).toContain('<ModalDialog')
    expect(tooltipSrc).toContain('popover="manual"')
    expect(translationsSrc).not.toMatch(/[✓⚠]/)

    const rawFiles = execFileSync('git', ['ls-files', '-z', 'src/', 'desktop/src/'], {
      cwd: REPO_ROOT,
      encoding: 'utf8',
    })
    const titleHits: string[] = []
    for (const rel of rawFiles.split('\0')) {
      if (!rel || !rel.endsWith('.tsx')) continue
      const content = fs.readFileSync(path.join(REPO_ROOT, rel), 'utf8')
      if (/\btitle=/.test(content)) {
        titleHits.push(rel)
      }
    }
    expect(titleHits).toEqual([])
  })
})
