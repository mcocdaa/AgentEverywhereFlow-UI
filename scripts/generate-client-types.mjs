#!/usr/bin/env node
/**
 * Deterministic OpenAPI -> TypeScript contract generator & drift checker.
 *
 * Usage:
 *   node scripts/generate-client-types.mjs           # Regenerate from local schema/openapi.json
 *   node scripts/generate-client-types.mjs --check   # Exit non-zero if generated types drift
 *   node scripts/generate-client-types.mjs --sync    # Copy ../AgentEverywhereFlow/openapi.json first
 */

import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const REPO_ROOT = path.resolve(__dirname, '..')
const SCHEMA_PATH = path.join(REPO_ROOT, 'packages', 'aeflow-client', 'schema', 'openapi.json')
const OUT_PATH = path.join(
  REPO_ROOT,
  'packages',
  'aeflow-client',
  'src',
  'generated',
  'openapi-types.ts',
)
const SIBLING_SCHEMA_PATH = path.resolve(REPO_ROOT, '..', 'AgentEverywhereFlow', 'openapi.json')

function resolveRefName(ref) {
  const prefix = '#/components/schemas/'
  if (!ref.startsWith(prefix)) {
    throw new Error(`Unsupported $ref: ${ref}`)
  }
  return ref.slice(prefix.length)
}

function renderLiteral(value) {
  return JSON.stringify(value)
}

function renderSchemaType(schema) {
  if (!schema || typeof schema !== 'object') return 'unknown'
  if (schema.$ref) return resolveRefName(schema.$ref)
  if (Array.isArray(schema.enum)) {
    return [...new Set(schema.enum)].map(renderLiteral).join(' | ')
  }
  if ('const' in schema) {
    return renderLiteral(schema.const)
  }
  if (Array.isArray(schema.anyOf)) {
    const parts = schema.anyOf.map((branch) => renderSchemaType(branch))
    return [...new Set(parts)].join(' | ')
  }
  if (Array.isArray(schema.oneOf)) {
    const parts = schema.oneOf.map((branch) => renderSchemaType(branch))
    return [...new Set(parts)].join(' | ')
  }
  if (Array.isArray(schema.allOf)) {
    const parts = schema.allOf.map((branch) => renderSchemaType(branch))
    return parts.join(' & ')
  }

  switch (schema.type) {
    case 'null':
      return 'null'
    case 'boolean':
      return 'boolean'
    case 'integer':
    case 'number':
      return 'number'
    case 'string':
      return 'string'
    case 'array': {
      const inner = renderSchemaType(schema.items)
      return inner.includes('|') || inner.includes('&') ? `Array<${inner}>` : `${inner}[]`
    }
    case 'object': {
      if (schema.properties && Object.keys(schema.properties).length > 0) {
        const required = new Set(schema.required ?? [])
        const entries = Object.keys(schema.properties)
          .sort()
          .map((key) => {
            const prop = schema.properties[key]
            const opt = required.has(key) ? '' : '?'
            return `${key}${opt}: ${renderSchemaType(prop)}`
          })
        return `{ ${entries.join('; ')} }`
      }
      if (schema.additionalProperties && typeof schema.additionalProperties === 'object') {
        return `Record<string, ${renderSchemaType(schema.additionalProperties)}>`
      }
      return 'Record<string, unknown>'
    }
    default:
      return 'unknown'
  }
}

function renderDeclaration(name, schema) {
  if (Array.isArray(schema.enum)) {
    return `export type ${name} = ${[...new Set(schema.enum)].map(renderLiteral).join(' | ')}`
  }
  if (schema.type === 'object' && schema.properties) {
    const required = new Set(schema.required ?? [])
    const lines = [`export interface ${name} {`]
    for (const key of Object.keys(schema.properties).sort()) {
      const prop = schema.properties[key]
      const optional = required.has(key) ? '' : '?'
      const safeKey = /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(key) ? key : JSON.stringify(key)
      lines.push(`  ${safeKey}${optional}: ${renderSchemaType(prop)}`)
    }
    lines.push('}')
    return lines.join('\n')
  }
  return `export type ${name} = ${renderSchemaType(schema)}`
}

export function generateTypesSource(spec) {
  const paths = Object.keys(spec.paths ?? {}).sort()
  const schemas = spec.components?.schemas ?? {}
  const schemaNames = Object.keys(schemas).sort()

  const chunks = [
    '/*',
    ' * AUTO-GENERATED from packages/aeflow-client/schema/openapi.json.',
    ' * Do not edit manually; run `pnpm contracts:generate` instead.',
    ' */',
    '',
    `export const OPENAPI_SPEC_VERSION = ${JSON.stringify(spec.info?.version ?? 'unknown')} as const`,
    '',
    'export const OPENAPI_PATHS = [',
    ...paths.map((p) => `  ${JSON.stringify(p)},`),
    '] as const',
    '',
    'export type OpenApiPath = (typeof OPENAPI_PATHS)[number]',
    '',
  ]

  for (const name of schemaNames) {
    chunks.push(renderDeclaration(name, schemas[name]))
    chunks.push('')
  }

  return `${chunks.join('\n').trimEnd()}\n`
}

function main() {
  const args = new Set(process.argv.slice(2))

  if (args.has('--sync')) {
    if (!fs.existsSync(SIBLING_SCHEMA_PATH)) {
      console.error(`Sibling OpenAPI schema not found at ${SIBLING_SCHEMA_PATH}`)
      process.exit(1)
    }
    fs.mkdirSync(path.dirname(SCHEMA_PATH), { recursive: true })
    fs.copyFileSync(SIBLING_SCHEMA_PATH, SCHEMA_PATH)
  }

  const spec = JSON.parse(fs.readFileSync(SCHEMA_PATH, 'utf8'))
  const rendered = generateTypesSource(spec)

  if (args.has('--check')) {
    const existing = fs.existsSync(OUT_PATH) ? fs.readFileSync(OUT_PATH, 'utf8') : ''
    if (existing !== rendered) {
      console.error(
        'OpenAPI client types are out of sync with packages/aeflow-client/schema/openapi.json. Run `pnpm contracts:generate`.',
      )
      process.exit(1)
    }
    console.log(`OpenAPI client contract verified (${Object.keys(spec.paths ?? {}).length} paths, ${Object.keys(spec.components?.schemas ?? {}).length} schemas).`)
    return
  }

  fs.mkdirSync(path.dirname(OUT_PATH), { recursive: true })
  fs.writeFileSync(OUT_PATH, rendered, 'utf8')
  console.log(`Generated ${path.relative(REPO_ROOT, OUT_PATH)}`)
}

main()
