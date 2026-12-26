// The place demo. The rule is the app's own: straight-line distance, least extra travel.
// Used twice: by build.mjs for the first view, and in the page when someone presses a place.
const PLACES = {
  kinkaku: { lat: 35.0394, lon: 135.7292, side: 'r' },
  arashi: { lat: 35.0116, lon: 135.6761, side: 'b' },
  fushimi: { lat: 34.9671, lon: 135.7727, side: 'b' },
  ryoan: { lat: 35.0345, lon: 135.7182, side: 'l' },
  nijo: { lat: 35.0142, lon: 135.7481, side: 'r' },
  nishiki: { lat: 35.005, lon: 135.7649, side: 'r' },
  tofuku: { lat: 34.9763, lon: 135.7738, side: 'r' },
}
const FIXED = ['kinkaku', 'arashi', 'fushimi']

function km(a, b) {
  const p = PLACES[a], q = PLACES[b], r = Math.PI / 180
  const h = Math.sin((q.lat - p.lat) * r / 2) ** 2
    + Math.cos(p.lat * r) * Math.cos(q.lat * r) * Math.sin((q.lon - p.lon) * r / 2) ** 2
  return 2 * 6371 * Math.asin(Math.sqrt(h))
}

function suggest(place, stops) {
  let best = null
  for (let i = stops.length; i >= 0; i--) {
    const extra = i === 0 ? km(place, stops[0])
      : i === stops.length ? km(place, stops[i - 1])
      : km(stops[i - 1], place) + km(place, stops[i]) - km(stops[i - 1], stops[i])
    if (!best || extra < best.extra - 0.001) best = { index: i, extra }
  }
  return best
}

function dayMap(stops, added, t) {
  const x = p => 50 + (PLACES[p].lon - 135.665) * 3500, y = p => 32 + (35.045 - PLACES[p].lat) * 4273
  const line = stops.map((p, i) => (i ? 'L' : 'M') + x(p).toFixed(1) + ' ' + y(p).toFixed(1)).join('')
  const spare = Object.keys(PLACES).filter(p => !stops.includes(p))
  const label = (p, cls) => {
    const s = PLACES[p].side, dx = s === 'r' ? 26 : s === 'l' ? -26 : 0, dy = s === 'b' ? 46 : 7
    const anchor = s === 'r' ? 'start' : s === 'l' ? 'end' : 'middle'
    return `<text class="${cls}" x="${(x(p) + dx).toFixed(1)}" y="${(y(p) + dy).toFixed(1)}" text-anchor="${anchor}">${t.places[p]}</text>`
  }
  return `<path class="halo" d="${line}"/><path class="line" d="${line}"/>`
    + spare.map(p => `<circle class="spare" cx="${x(p).toFixed(1)}" cy="${y(p).toFixed(1)}" r="7"/>${label(p, 'quiet')}`).join('')
    + stops.map((p, i) => `<g class="${added.includes(p) ? 'new' : 'stop'}"><circle cx="${x(p).toFixed(1)}" cy="${y(p).toFixed(1)}" r="18"/><text class="n" x="${x(p).toFixed(1)}" y="${(y(p) + 6.5).toFixed(1)}" text-anchor="middle">${i + 1}</text>${label(p, 'name')}</g>`).join('')
}

function dayList(stops, added, t) {
  return stops.map((p, i) => `<li${added.includes(p) ? ' class="new"' : ''}><b>${i + 1}</b><span>${t.places[p]}</span></li>`).join('')
}

function daySay(place, stops, t) {
  const s = suggest(place, stops)
  const where = s.index === 0 ? t.first : t.after.replace('%', t.places[stops[s.index - 1]])
  return (s.extra < 0.1 ? t.sayNear : t.say).replace('%p', t.places[place]).replace('%w', where).replace('%k', s.extra.toFixed(1))
}
