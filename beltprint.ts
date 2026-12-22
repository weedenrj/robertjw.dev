import { bounds, decode, encode, pages, rect, starter } from './public/factorioio/core.mjs'
import { library } from './public/factorioio/library.mjs'

const base = '/beltprint/blueprints'
const site = 'https://www.robertjw.dev'
const image = site + '/assets/images/projects/beltprint.jpg'
const alt = 'A blue factory schematic becomes a working assembly line with an orange robot arm moving copper coils.'
const esc = Bun.escapeHTML
type Design = typeof library[number]
const link = (design: Design) => base + '/' + design.name.toLowerCase()

function catalog() {
  return `<ul>${library.map(design => `
    <li><a href="${link(design)}"><strong>${esc(design.title)}</strong>
      <span>${esc(design.description)}</span></a></li>`).join('')}</ul>`
}

// Use the same footprints as the editor, without downloading any game artwork.
function layout(page: ReturnType<typeof pages>[number]) {
  const { x, y, w, h } = bounds(page)
  const paths = new Map<string, string>()
  for (const entity of page.entities ?? []) {
    const box = rect(entity)
    const fill = box.w * box.h > 4 ? '#67c9ef' : entity.name.includes('belt') ? '#ffb64c' : '#788ca4'
    const tile = `M${box.x - x} ${box.y - y}h${box.w}v${box.h}h-${box.w}Z`
    paths.set(fill, (paths.get(fill) || '') + tile)
  }
  return `<svg viewBox="-1 -1 ${w + 2} ${h + 2}" role="img" stroke="#101720" stroke-width=".16">
    <title>${esc(page.label)} layout, ${w} by ${h} tiles including connections. Belts in gold, large machines and buildings in blue.</title>
    ${Array.from(paths, ([color, d]) => `<path fill="${color}" d="${d}"/>`).join('')}
  </svg>`
}

async function details(design: Design) {
  const file = '/factorioio/blueprints/' + design.name + '.txt'
  const green = design.name === 'Green-circuits'
  const book = green ? starter() : await decode(await Bun.file(import.meta.dir + '/public' + file).text())
  const download = green ? 'data:text/plain,' + encodeURIComponent(await encode(book)) : file
  const sheets = pages(book)
  const editor = '/beltprint?plan=' + design.name
  return `<div class="actions">
      <a class="primary" href="${editor}">Open in editor</a>
      <a href="${download}" download="${design.name}.txt">Download ${sheets.length > 1 ? 'book' : 'blueprint'} (.txt)</a>
    </div>
    ${sheets.map((page, i) => `
    <section>
      ${layout(page)}
      <div>
        <small>${sheets.length > 1 ? 'Page ' + (i + 1) + ' of ' + sheets.length + ' · ' : ''}${page.entities?.length ?? 0} entities</small>
        <h2>${esc(page.label)}</h2>
        <p>${esc(page.description)}</p>
        ${sheets.length > 1 ? `<a href="${editor}&amp;page=${i + 1}">Open page ${i + 1} →</a>` : ''}
      </div>
    </section>`).join('')}
    <p>Open the design in Beltprint and choose <b>${sheets.length > 1 ? 'Copy book' : 'Copy'}</b>. In Factorio, choose <b>Import string</b> and paste it.</p>`
}

export async function blueprintPage(path: string) {
  const design = library.find(entry => link(entry) === path)
  if (!design && path !== base) return new Response('Not found', { status: 404 })
  const name = design?.title ?? 'Factorio blueprints'
  const title = design ? name + ' · Factorio blueprint · Beltprint' : 'Factorio blueprints and books · Beltprint'
  const description = design?.description ?? 'Browse factory layouts for Factorio 2.x and Factorissimo 3. Check the connections, download a blueprint or open it in Beltprint to adjust the design.'
  const url = site + path
  const schema = {
    '@context': 'https://schema.org',
    '@type': design ? 'CreativeWork' : 'CollectionPage',
    '@id': url, url, name, description, image, isAccessibleForFree: true,
    creator: { '@type': 'Person', name: 'Robert Weeden', '@id': site + '/#robert-weeden' },
    isPartOf: { '@id': design ? site + base : site + '/beltprint#app' },
    hasPart: design ? undefined : library.map(item => ({ '@id': site + link(item), name: item.title })),
  }
  return new Response(`<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}">
  <link rel="canonical" href="${url}">
  <link rel="icon" href="/factorioio/mark.svg">
  <link rel="stylesheet" href="/factorioio/library.css">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="Beltprint">
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(description)}">
  <meta property="og:url" content="${url}">
  <meta property="og:image" content="${image}">
  <meta property="og:image:type" content="image/jpeg">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="628">
  <meta property="og:image:alt" content="${alt}">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${esc(title)}">
  <meta name="twitter:description" content="${esc(description)}">
  <meta name="twitter:image" content="${image}">
  <meta name="twitter:image:alt" content="${alt}">
  <script type="application/ld+json">${JSON.stringify(schema).replaceAll('<', '\\u003c')}</script>
</head>
<body>
  <nav><a href="/beltprint"><img src="/factorioio/mark.svg" alt="" width="26" height="26">Beltprint</a>
    ${design ? `<a href="${base}">All blueprints</a>` : '<a href="/beltprint">Open editor →</a>'}</nav>
  <main>
    <header>
      <div><h1>${esc(name)}</h1><p>${esc(description)}</p></div>
      ${design ? '' : `<img src="/assets/images/projects/beltprint.jpg" alt="${alt}" width="1200" height="628">`}
    </header>
    ${design ? await details(design) : catalog()}
  </main>
  <footer>Built by <a href="/">Robert Weeden</a>. Beltprint is an unofficial Factorio fan tool.</footer>
</body>
</html>`, { headers: { 'Content-Type': 'text/html; charset=utf-8' } })
}
