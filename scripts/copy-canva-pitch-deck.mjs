#!/usr/bin/env node
/**
 * Copy the Canva 2026 pitch deck into docs/investor/.
 * Usage: node scripts/copy-canva-pitch-deck.mjs [path-to.pdf]
 * Default: ~/Downloads/Goldbit pitch Deck , 2026..pdf (falls back to older export names)
 */
import { copyFileSync, existsSync, mkdirSync, statSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const defaultCandidates = [
  join(homedir(), 'Downloads', 'Goldbit pitch Deck , 2026..pdf'),
  join(homedir(), 'Downloads', 'Goldbit pitch Deck , 2026.pdf'),
  join(homedir(), 'Downloads', 'Goldbit Pitch Deck , 2026.pdf'),
]
const argSrc = process.argv[2] || process.env.PITCH_DECK_SRC
const src = resolve(
  argSrc || defaultCandidates.find((p) => existsSync(p)) || defaultCandidates[0],
)

function copy() {
  const size = statSync(src).size
  if (size < 1_000_000) {
    console.error('Source PDF looks too small (expected Canva export):', src)
    process.exit(1)
  }
  const destDir = join(root, 'docs', 'investor')
  mkdirSync(destDir, { recursive: true })
  const dest = join(destDir, 'Goldbit-Pitch-Deck-2026.pdf')
  copyFileSync(src, dest)
  console.log('Copied ->', dest)
  console.log(`Done (${(size / 1_048_576).toFixed(1)} MB, source: ${src})`)
}

try {
  statSync(src)
  copy()
} catch {
  console.error('Pitch deck not found:', src)
  console.error('Usage: node scripts/copy-canva-pitch-deck.mjs "/path/to/pitch-deck.pdf"')
  process.exit(1)
}
