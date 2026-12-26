{
  const t = JSON.parse(document.getElementById('demo-text').textContent)
  const map = document.getElementById('demo-map'), list = document.getElementById('demo-list'), say = document.getElementById('demo-say')
  let stops = [...FIXED], added = []
  const put = p => { stops.splice(suggest(p, stops).index, 0, p); added.push(p) }
  put(document.querySelector('[data-place][aria-pressed=true]').dataset.place)
  for (const b of document.querySelectorAll('[data-place]')) b.addEventListener('click', () => {
    const p = b.dataset.place
    if (added.includes(p)) {
      stops = stops.filter(s => s !== p); added = added.filter(s => s !== p)
      say.textContent = t.removed.replace('%p', t.places[p])
    } else {
      say.textContent = daySay(p, stops, t); put(p)
    }
    b.setAttribute('aria-pressed', added.includes(p))
    map.innerHTML = dayMap(stops, added, t); list.innerHTML = dayList(stops, added, t)
  })
}
