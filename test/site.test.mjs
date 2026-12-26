// node --test test/site.test.mjs
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const URL_ = 'https://example.com/some-path/'
const build = (args, env = {}) => {
  const out = mkdtempSync(join(tmpdir(), 'site-'))
  execFileSync(process.execPath, [join(root, 'src/build.mjs'), out, ...args], { env: { ...process.env, SITE_URL: '', ...env }, stdio: 'pipe' })
  return out
}
const pages = { en: 'index.html', zh: 'zh/index.html' }

test('every local file a page asks for exists', () => {
  const out = build([])
  for (const f of Object.values(pages)) {
    const html = readFileSync(join(out, f), 'utf8')
    const found = [...html.matchAll(/(?:src|href|srcset)="([^"]+)"|url\(([^)]+)\)/g)]
      .flatMap(m => (m[1] ?? m[2]).split(',').map(x => x.trim().split(' ')[0]))
      .filter(u => u && !/^(https?:|#)/.test(u))
    assert.ok(found.length > 15)
    for (const u of found) assert.ok(existsSync(join(out, dirname(f), u)), `${f}: ${u}`)
    for (const [, id] of html.matchAll(/href="#([^"]+)"/g)) assert.ok(html.includes(`id="${id}"`), `${f}: #${id}`)
  }
})

test('a preview stays out of search engines', () => {
  const out = build([])
  for (const f of Object.values(pages)) assert.match(readFileSync(join(out, f), 'utf8'), /name="robots" content="noindex"/)
})

test('a release points every address at the site', () => {
  const out = build(['--release'], { SITE_URL: URL_ })
  for (const [code, f] of Object.entries(pages)) {
    const html = readFileSync(join(out, f), 'utf8')
    const self = URL_ + (code === 'zh' ? 'zh/' : '')
    assert.doesNotMatch(html, /noindex/)
    assert.ok(html.includes(`<link rel="canonical" href="${self}">`))
    assert.ok(html.includes(`hreflang="en" href="${URL_}"`) && html.includes(`hreflang="zh-Hans" href="${URL_}zh/"`))
    const image = html.match(/og:image" content="([^"]+)"/)[1]
    assert.ok(image.startsWith(URL_) && existsSync(join(out, image.slice(URL_.length))))
    JSON.parse(html.match(/ld\+json">(.*?)<\/script>/s)[1])
    assert.doesNotMatch(html, /link to come|链接待补/)
  }
  assert.equal(readFileSync(join(out, 'sitemap.xml'), 'utf8').match(/<loc>/g).length, 2)
})

test('a release without an address stops', () => {
  assert.throws(() => build(['--release']))
})

test('a new place goes where it adds the least travel', () => {
  const { suggest, FIXED } = new Function(readFileSync(join(root, 'src/day.js'), 'utf8') + ';return{suggest,FIXED}')()
  assert.equal(suggest('ryoan', FIXED).index, 1)
  assert.equal(suggest('nijo', FIXED).index, 2)
  assert.equal(suggest('tofuku', FIXED).index, 2)
})
