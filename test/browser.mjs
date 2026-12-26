// Opens the built pages in real browsers at phone, tablet and desktop widths. Needs playwright.
import { createServer } from 'node:http'
import { readFile, mkdir } from 'node:fs/promises'
import { join, extname } from 'node:path'
import assert from 'node:assert/strict'
import * as playwright from 'playwright'

const dist = process.argv[2] ?? 'dist'
const types = { '.html': 'text/html', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2' }
const server = createServer(async (req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname)
  if (p.endsWith('/')) p += 'index.html'
  try { const body = await readFile(join(dist, p)); res.writeHead(200, { 'content-type': types[extname(p)] ?? 'text/plain' }); res.end(body) }
  catch { res.writeHead(404); res.end() }
}).listen(0)
const base = `http://localhost:${server.address().port}`
await mkdir('shots', { recursive: true })

for (const engine of ['chromium', 'webkit']) {
  const browser = await playwright[engine].launch()
  for (const [path, code] of [['/', 'en'], ['/zh/', 'zh']]) for (const width of [360, 390, 768, 1280]) {
    const page = await browser.newPage({ viewport: { width, height: width < 700 ? 844 : 800 }, deviceScaleFactor: 1 })
    const errors = []
    page.on('pageerror', e => errors.push(String(e)))
    page.on('response', r => { if (r.status() >= 400) errors.push(r.url()) })
    await page.goto(base + path, { waitUntil: 'networkidle' })
    const where = `${engine} ${code} ${width}`
    const over = await page.evaluate(() => {
      const w = document.documentElement.clientWidth
      return { page: document.documentElement.scrollWidth - w, wide: [...document.querySelectorAll('h1,h2,h3,p,a,button,label,dt,dd,li')].filter(e => e.getBoundingClientRect().right > w + 1).map(e => e.outerHTML.slice(0, 80)) }
    })
    assert.equal(over.page, 0, `${where}: scrolls sideways`)
    assert.deepEqual(over.wide, [], where)

    assert.ok(await page.isVisible('.f-day3 img'))
    await page.click('.t-day2')
    assert.ok(await page.isVisible('.f-day2 img') && !(await page.isVisible('.f-day3 img')), `${where}: day switch`)
    await page.click('.t-day3')
    assert.equal(await page.locator('#demo-list li').count(), 4)
    await page.click('[data-place=nishiki]')
    assert.equal(await page.locator('#demo-list li').count(), 5, `${where}: add a place`)
    await page.click('[data-place=nishiki]')

    // Lazy pictures load as they come into view.
    for (const img of await page.locator('main img').all()) await img.scrollIntoViewIfNeeded()
    await page.waitForFunction(() => [...document.querySelectorAll('main img, .f-day3 img')].every(i => i.complete && i.naturalWidth))
    await page.evaluate(() => scrollTo(0, 0))
    assert.deepEqual(errors, [], where)
    if (width === 390 || width === 1280) await page.screenshot({ path: `shots/${engine}-${code}-${width}.jpg`, fullPage: true, type: 'jpeg', quality: 60 })
    await page.close()
    console.log('ok', where)
  }
  await browser.close()
}
server.close()
