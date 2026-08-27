#!/usr/bin/env node
/**
 * Copy the Canva 2026 whitepaper into docs/investor/.
 * Usage: node scripts/copy-canva-whitepaper.mjs [path-to.pdf]
 * Default: ~/Downloads/Goldbit,whitepaper,2026..pdf (falls back to older export names)
 */
import { copyFileSync, existsSync, mkdirSync, statSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const defaultCandidates = [
  join(homedir(), 'Downloads', 'Goldbit,whitepaper,2026..pdf'),
  join(homedir(), 'Downloads', 'Goldbit whitepaper,2026.pdf'),
  join(homedir(), 'Downloads', 'Goldbit whitepaper ,2026.pdf'),
]
const argSrc = process.argv[2] || process.env.WHITEPAPER_SRC
const src = resolve(
  argSrc || defaultCandidates.find((p) => existsSync(p)) || defaultCandidates[0],
)

function copy() {
  const size = statSync(src).size
  if (size < 100_000) {
    console.error('Source PDF looks too small:', src)
    process.exit(1)
  }
  const destDir = join(root, 'docs', 'investor')
  mkdirSync(destDir, { recursive: true })
  const dest = join(destDir, 'Goldbit-Whitepaper-2026.pdf')
  copyFileSync(src, dest)
  console.log('Copied ->', dest)
  console.log(`Done (${(size / 1_048_576).toFixed(1)} MB, source: ${src})`)
}

try {
  statSync(src)
  copy()
} catch {
  console.error('Whitepaper not found:', src)
  console.error('Usage: node scripts/copy-canva-whitepaper.mjs "/path/to/whitepaper.pdf"')
  process.exit(1)
}
