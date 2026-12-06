// Bundles scripts/state-checks.ts with esbuild (already installed with Vite) and runs it in Node.
import { build } from 'esbuild'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

const dir = mkdtempSync(join(tmpdir(), 'state-checks-'))
const out = join(dir, 'checks.mjs')
try {
  await build({
    entryPoints: ['scripts/state-checks.ts'],
    bundle: true,
    platform: 'node',
    format: 'esm',
    jsx: 'automatic',
    outfile: out,
    loader: { '.webp': 'empty', '.woff2': 'empty', '.css': 'empty' },
    logLevel: 'error',
  })
  await import(pathToFileURL(out).href)
} finally {
  rmSync(dir, { recursive: true, force: true })
}
