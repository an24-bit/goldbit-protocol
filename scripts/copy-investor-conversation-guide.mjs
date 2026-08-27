#!/usr/bin/env node
/**
 * Copy Goldbit-Investor-Conversation-Guide.pdf into docs/investor/.
 * Usage: node scripts/copy-investor-conversation-guide.mjs [path-to.pdf]
 * Default: ~/Downloads/Goldbit-Investor-Conversation-Guide .pdf (falls back to older export names)
 */
import { copyFileSync, existsSync, mkdirSync, statSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const defaultCandidates = [
  join(homedir(), 'Downloads', 'Goldbit-Investor-Conversation-Guide .pdf'),
  join(homedir(), 'Downloads', 'Goldbit-Investor-Conversation-Guide.pdf'),
  join(homedir(), 'Downloads', 'Goldbit-Investor-Conversation-Guide (1).pdf'),
]
const argSrc = process.argv[2] || process.env.INVESTOR_GUIDE_SRC
const src = resolve(
  argSrc || defaultCandidates.find((p) => existsSync(p)) || defaultCandidates[0],
)

function copy() {
  const size = statSync(src).size
  if (size < 5_000) {
    console.error('Source PDF looks too small:', src)
    process.exit(1)
  }
  const destDir = join(root, 'docs', 'investor')
  mkdirSync(destDir, { recursive: true })
  const dest = join(destDir, 'Goldbit-Investor-Conversation-Guide.pdf')
  copyFileSync(src, dest)
  console.log('Copied ->', dest)
  console.log(`Done (${(size / 1024).toFixed(1)} KB, source: ${src})`)
}

try {
  statSync(src)
  copy()
} catch {
  console.error('Investor conversation guide not found:', src)
  console.error('Usage: node scripts/copy-investor-conversation-guide.mjs "/path/to/guide.pdf"')
  process.exit(1)
}
