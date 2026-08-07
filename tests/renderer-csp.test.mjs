import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'

const rendererHtmlUrl = new URL('../src/renderer/index.html', import.meta.url)

function parseAttributes(tag) {
  return Object.fromEntries(
    [...tag.matchAll(/([\w-]+)\s*=\s*(["'])(.*?)\2/gs)].map((match) => [
      match[1].toLowerCase(),
      match[3],
    ]),
  )
}

function parseDirectives(policy) {
  const directives = new Map()

  for (const directive of policy.split(';').map((value) => value.trim()).filter(Boolean)) {
    const [rawName, ...sources] = directive.split(/\s+/)
    const name = rawName.toLowerCase()

    assert.ok(!directives.has(name), `duplicate CSP directive: ${name}`)
    directives.set(name, sources)
  }

  return directives
}

test('CSP parser rejects duplicate directives', () => {
  assert.throws(
    () => parseDirectives("connect-src *; connect-src 'self' http://127.0.0.1:8787"),
    /duplicate CSP directive: connect-src/,
  )
})

test("renderer CSP restricts sidecar connections to 'self' and loopback port 8787", async () => {
  const html = await readFile(rendererHtmlUrl, 'utf8')
  const metaTags = html.match(/<meta\b[^>]*>/gis) ?? []
  const cspMeta = metaTags
    .map(parseAttributes)
    .find((attributes) => attributes['http-equiv']?.toLowerCase() === 'content-security-policy')

  assert.ok(cspMeta, 'expected a Content-Security-Policy meta tag')

  const directives = parseDirectives(cspMeta.content ?? '')
  assert.deepEqual(directives.get('connect-src'), ["'self'", 'http://127.0.0.1:8787'])
})
