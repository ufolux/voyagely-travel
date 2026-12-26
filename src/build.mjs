// Builds the site: node build.mjs [outDir] [--release]
// Without --release the pages say noindex, so a preview can't be picked up by a search engine.
import { readFileSync, writeFileSync, mkdirSync, cpSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const read = f => readFileSync(join(here, f), 'utf8')
const release = process.argv.includes('--release')
const out = process.argv.slice(2).find(a => !a.startsWith('--')) ?? join(here, '../dist')
const config = JSON.parse(read('config.json'))
const texts = ['text.en.json', 'text.zh.json'].map(f => JSON.parse(read(f)))

const siteUrl = process.env.SITE_URL || config.siteUrl
if (release && !/^https:\/\//.test(siteUrl)) { console.error('A release needs the site address: set SITE_URL or siteUrl in config.json'); process.exit(1) }
const site = siteUrl && siteUrl.replace(/\/*$/, '/')
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
const day = read('day.js')
const { dayMap, dayList, daySay, suggest, FIXED, PLACES } = new Function(day + ';return{dayMap,dayList,daySay,suggest,FIXED,PLACES}')()

// Chinese headings break after a comma, never inside a phrase.
const head = s => /[\u4e00-\u9fff]/.test(s) ? s.split(/(?<=，)/).map(x => `<span>${x}</span>`).join('') : s
const PLANE = 'M374.5 450.5L349 462L351.5 322L350 320H348L301.5 343L273.5 352.5L258.5 356L195.5 366.5L174.5 368.5L170 366.5L168.5 363V358.5L170 356L178.5 348L180 344.5L178.5 340.5L138 295.5L139 294.5L153.5 286.5L159.5 286H167.5L234.5 314L240.5 311L322.5 269L319.5 265.5L229.5 190L234.5 186.5L247.5 180H262L296.5 193.5L399.5 235L463.5 201.5L498.5 187.5L521.5 183.5H540L552.5 187.5L560 194.5L561.5 201.5L557.5 209L549.5 218.5L531 233L506 248.5L433.5 282.5L401 374L384 425L374.5 450.5Z'
// The crossing streets behind the suitcase on the app icon.
const roads = `<svg class="roads" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMin slice" aria-hidden="true"><g stroke="#35507B" stroke-opacity=".075" stroke-width="58" fill="none"><path d="M-80 420L520-180M60 1000L1240-180M700 1000L1880-180M-80 260L660 1000M260-60L1320 1000M860-60L1560 640"/></g></svg>`
const trip = `<svg class="trip" viewBox="0 -8 1176 218" aria-hidden="true"><path d="M70 74C240 240 700 240 1066 128" fill="none" stroke="#e0a04a" stroke-width="7" stroke-linecap="round" stroke-dasharray="26 22"/><g transform="translate(-26 -48) scale(.24)"><path d="${PLANE}" fill="#f97b29"/></g><path d="M1100 44a34 34 0 0 0-34 34c0 26 34 58 34 58s34-32 34-58a34 34 0 0 0-34-34zm0 20a14 14 0 1 1 0 28 14 14 0 0 1 0-28z" fill="#cf4a0a" fill-rule="evenodd"/></svg>`

function page(t) {
  const zh = t.lang !== 'en', code = zh ? 'zh' : 'en'
  const a = (zh ? '../' : '') + 'assets/'
  const other = texts.find(x => x.lang === t.other.lang)
  const otherHref = config.previewLinks?.[other.lang] ?? (zh ? '../' : './') + other.dir
  const d = t.demo, stops = [...FIXED], added = ['nijo']
  const say = daySay('nijo', stops, d)
  stops.splice(suggest('nijo', stops).index, 0, 'nijo')
  const colors = { trip: '#33505a', day2: '#2156a6', day3: '#8c6d3f' }
  const phone = { trip: [1000, 746], day2: [1000, 746], day3: [1000, 862] }
  const cta = config.appStoreUrl
    ? `<a class="btn" href="${esc(config.appStoreUrl)}">${t.get}</a><a class="soon" href="#plan">${t.try}</a>`
    : `<a class="btn" href="#plan">${t.try}</a><span class="soon">${t.soon}</span>`
  // A page that isn't there yet shows as a note in the preview and is left out of a release.
  const link = k => config[k + 'Url'] ? `<a href="${esc(config[k + 'Url'])}">${t.footer[k]}</a>` : release ? '' : `<span>${t.footer[k]} <small>(${t.footer.pending})</small></span>`
  const ld = {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'WebSite', name: 'Voyagely', alternateName: ['远迹', '远迹 Voyagely'], ...(site && { url: site }) },
      { '@type': 'MobileApplication', name: t.name, description: t.description, operatingSystem: 'iOS 17.6, iPadOS 17.6', applicationCategory: 'TravelApplication', inLanguage: ['en', 'zh-Hans', 'zh-Hant', 'es', 'de', 'fr'], featureList: t.book.concat(t.more).map(x => x[0]), ...(site && { image: site + 'assets/icon-512.png', screenshot: site + `assets/${code}-day3-2000.webp`, url: site + t.dir }), ...(config.appStoreUrl && { downloadUrl: config.appStoreUrl }) },
    ],
  }
  return `<!DOCTYPE html>
<html lang="${t.lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(t.title)}</title>
${release ? '' : `<meta name="claude:search" content="${esc(t.search)}">\n<meta name="robots" content="noindex">\n`}<meta name="description" content="${esc(t.description)}">
${site ? `<link rel="canonical" href="${site}${t.dir}">
${texts.map(x => `<link rel="alternate" hreflang="${x.lang}" href="${site}${x.dir}">`).join('\n')}
<link rel="alternate" hreflang="x-default" href="${site}">
<meta property="og:url" content="${site}${t.dir}">
<meta property="og:image" content="${site}assets/og-${code}.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(t.ogAlt)}">
` : ''}<meta property="og:type" content="website">
<meta property="og:site_name" content="${esc(t.name)}">
<meta property="og:title" content="${esc(t.ogTitle)}">
<meta property="og:description" content="${esc(t.description)}">
<meta property="og:locale" content="${zh ? 'zh_CN' : 'en_US'}">
<meta name="twitter:card" content="summary_large_image">
${config.appStoreId ? `<meta name="apple-itunes-app" content="app-id=${esc(config.appStoreId)}">\n` : ''}<meta name="theme-color" content="#d4f9f4">
<link rel="icon" type="image/png" href="${a}favicon.png">
<link rel="apple-touch-icon" href="${a}apple-touch-icon.png">
<link rel="preload" as="font" type="font/woff2" href="${a}jakarta.woff2" crossorigin>
<style>${read('style.css').replaceAll('url(A/', `url(${a}`)}</style>
<script type="application/ld+json">${JSON.stringify(ld).replaceAll('<', '\\u003c')}</script>
</head>
<body>
<a class="skip" href="#main">${t.skip}</a>
<header class="hero">
${roads}
<div class="wrap">
<nav class="top"><a class="mark" href="#main"><img src="${a}wordmark-${code}.webp" width="560" height="${zh ? 342 : 228}" alt="${esc(t.name)}"></a>
${t.nav.map(([h, l]) => `<a class="jump" href="${h}">${l}</a>`).join('\n')}
<a class="lang" href="${esc(otherHref)}" hreflang="${other.lang}" lang="${other.lang}">${t.other.label}</a></nav>
<div class="pitch" id="main"><h1>${head(t.h1)}</h1>
<div><p class="lede">${t.lead}</p><div class="act">${cta}</div></div></div>
<div class="views" role="group" aria-label="${esc(t.viewsLabel)}">
${t.views.map(([k, l]) => `<input type="radio" name="view" id="v-${k}" aria-label="${esc(l)}"${k === 'day3' ? ' checked' : ''}>`).join('')}
<div class="tabs">${t.views.map(([k, l]) => `<label class="t-${k}" for="v-${k}" style="--c:${colors[k]}"><i></i>${l}</label>`).join('')}</div>
${t.views.map(([k, , c], i) => `<figure class="f-${k}"><picture><source media="(max-width:620px)" srcset="${a}${code}-${k}-phone.webp" width="${phone[k][0]}" height="${phone[k][1]}"><img src="${a}${code}-${k}-1200.webp" srcset="${a}${code}-${k}-1200.webp 1200w, ${a}${code}-${k}-2000.webp 2000w" sizes="(max-width:1240px) 95vw, 1176px" width="2000" height="1500" alt="${esc(t.viewAlt[i])}"${k === 'day3' ? ' fetchpriority="high"' : ' loading="lazy"'}></picture><figcaption>${c}<small>${t.sample}</small></figcaption></figure>`).join('\n')}
</div>
</div>
</header>
<main>
<section class="band plan" id="plan"><div class="wrap">
<div><h2>${head(t.planTitle)}</h2><p class="lede">${t.planText}</p>
<div class="picks" role="group" aria-label="${esc(d.add)}">${Object.keys(PLACES).filter(p => !FIXED.includes(p)).map(p => `<button type="button" data-place="${p}" aria-pressed="${p === 'nijo'}">${d.places[p]}</button>`).join('')}</div>
<p class="say" id="demo-say" aria-live="polite">${say}</p><p class="note">${d.note}</p></div>
<div class="board"><svg viewBox="0 0 620 440" role="img" aria-label="${esc(d.mapLabel)}"><style>${read('map.css')}</style><g id="demo-map">${dayMap(stops, added, d)}</g></svg>
<div class="day"><p>${d.day}</p><ol id="demo-list">${dayList(stops, added, d)}</ol></div></div>
</div></section>
<section class="band book" id="bookings"><div class="wrap">
<div><h2>${head(t.bookTitle)}</h2><p class="lede">${t.bookText}</p><ul class="facts">${t.book.map(([h, p]) => `<li><h3>${h}</h3><p>${p}</p></li>`).join('')}</ul></div>
<div class="stack"><img class="arc" src="${a}${code}-arc.webp" width="1500" height="984" loading="lazy" alt="${esc(t.arcAlt)}"><img class="card" src="${a}${code}-bookings.webp" width="1000" height="908" loading="lazy" alt="${esc(t.bookAlt)}"></div>
</div></section>
<section class="band today" id="today"><div class="wrap">
<img class="shot" src="${a}${code}-today.webp" width="900" height="${zh ? 1373 : 1403}" loading="lazy" alt="${esc(t.todayAlt)}">
<div><h2>${head(t.todayTitle)}</h2><p class="lede">${t.todayText}</p><dl>${t.today.map(([h, p]) => `<div><dt>${h}</dt><dd>${p}</dd></div>`).join('')}</dl></div>
</div></section>
<section class="band more"><div class="wrap"><h2>${head(t.moreTitle)}</h2><ul>${t.more.map(([h, p]) => `<li><h3>${h}</h3><p>${p}</p></li>`).join('')}</ul></div></section>
<section class="band faq" id="questions"><div class="wrap"><h2>${t.faqTitle}</h2><dl>${t.faq.map(([q, p]) => `<div><dt>${q}</dt><dd>${p}</dd></div>`).join('')}</dl></div></section>
<section class="end">${roads}<div class="wrap"><h2>${t.endTitle}</h2><p class="lede">${t.endText}</p><div class="act">${cta}</div>${trip}</div></section>
</main>
<footer><div class="wrap"><div class="row"><b>${t.name}</b>${link('privacy')}${link('terms')}${link('support')}<a href="${esc(otherHref)}" hreflang="${other.lang}" lang="${other.lang}">${t.other.label}</a></div>
<p class="apple">${t.footer.apple}</p></div></footer>
<script type="application/json" id="demo-text">${JSON.stringify(d).replaceAll('<', '\\u003c')}</script>
<script>${day}${read('page.js')}</script>
</body>
</html>
`
}

mkdirSync(join(out, 'zh'), { recursive: true })
cpSync(join(here, 'assets'), join(out, 'assets'), { recursive: true })
for (const t of texts) writeFileSync(join(out, t.dir, 'index.html'), page(t))
if (site) {
  const alt = texts.map(x => `<xhtml:link rel="alternate" hreflang="${x.lang}" href="${site}${x.dir}"/>`).join('')
  writeFileSync(join(out, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">${texts.map(x => `<url><loc>${site}${x.dir}</loc>${alt}</url>`).join('')}</urlset>\n`)
  writeFileSync(join(out, 'robots.txt'), release ? `User-agent: *\nAllow: /\nSitemap: ${site}sitemap.xml\n` : 'User-agent: *\nDisallow: /\n')
}
console.log('built', out, release ? '(release)' : '(preview, noindex)')
