import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

const shell = await readFile('dist/index.html', 'utf8')
async function check(path, type) {
  const response = await globalThis.fetch('http://127.0.0.1:5050' + path, { redirect: 'error' })
  assert.equal(response.status, 200, path)
  assert.match(response.headers.get('content-type'), type)
  assert.equal(response.headers.get('x-content-type-options'), 'nosniff')
  assert.equal(response.headers.get('x-frame-options'), 'DENY')
  assert.equal(response.headers.get('cache-control'), path.startsWith('/assets/')
    ? 'public, max-age=31536000, immutable' : 'no-cache')
  return response.text()
}
for (const route of ['/', '/sign-in', '/music/example', '/more/members', '/events?period=past']) {
  assert.equal(await check(route, /text\/html/), shell)
}
const entry = shell.match(/src="(\/assets\/index-[\w-]+\.js)"/)
assert.ok(entry)
await check(entry[1], /javascript/)
await check('/sw.js', /javascript/)
assert.equal(JSON.parse(await check('/manifest.webmanifest', /json|manifest/)).name, 'COR CHOIR')
