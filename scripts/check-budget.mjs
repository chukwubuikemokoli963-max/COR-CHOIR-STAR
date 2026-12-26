import console from 'node:console'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync, statSync } from 'node:fs'

// Count each public precache asset once plus the service worker and its runtime.
const worker = readFileSync('dist/sw.js', 'utf8')
const assets = new Set([...worker.matchAll(/url:"([^"]+)"/g)].map(match => match[1]))
assert.ok(assets.has('index.html') && [...assets].some(path => path.startsWith('assets/index-') && path.endsWith('.js')))
assets.add('sw.js')
for (const file of readdirSync('dist')) if (/^workbox-.*\.js$/.test(file)) assets.add(file)
let shellBytes = 0
for (const path of assets) {
  assert.match(path, /^(assets\/)?[\w.-]+$/)
  assert.doesNotMatch(path, /PdfScore|offline|emulatorAuth/i)
  shellBytes += statSync('dist/' + path).size
}
assert.ok(shellBytes <= 1_000_000, 'Exceeded the COR-00 cold shell allowance')

// Planning assumptions from docs/COR-00.md. These are not live usage counters.
function daily(active, reads = 40) {
  const totalReads = active * reads + 2000
  const writes = active * 4 + 500
  return { totalReads, writes, review: totalReads >= 50000 * .8 || writes >= 20000 * .8 }
}
const baseline = daily(600)
const doubled = daily(600, 80)
assert.equal(baseline.review, false)
assert.equal(doubled.review, true)
const monthlyBytes = (600 * shellBytes) + (600 * 50000 * 30)
const dailyColdBytes = 600 * shellBytes * 30
assert.ok(monthlyBytes < 10_000_000_000 * .8, 'Review expected monthly hosting transfer')
console.log(JSON.stringify({ shellBytes, baseline, doubled, monthlyBytes, dailyColdBytes }))
