import { readFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'

// Count entry scripts and Vite modulepreloads, not lazy quest/armory chunks.
const html = readFileSync('dist/index.html', 'utf8')
const scripts = new Set([...html.matchAll(/(?:src|href)="(\/assets\/[^"?]+\.js)"/g)].map((match) => match[1]))
if (!scripts.size) throw new Error('No entry scripts found. Run npm run build first.')
const bytes = Array.from(scripts).reduce(
  (total, file) => total + gzipSync(readFileSync('dist' + file)).length,
  0,
)
console.log('Initial JavaScript: ' + (bytes / 1000).toFixed(1) + ' kB gzip (budget 150 kB)')
if (bytes > 150_000) process.exitCode = 1
