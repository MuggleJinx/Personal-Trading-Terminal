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
  return new Map(
    policy
      .split(';')
      .map((directive) => directive.trim())
      .filter(Boolean)
      .map((directive) => {
        const [name, ...sources] = directive.split(/\s+/)
        return [name.toLowerCase(), sources]
      }),
  )
}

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
