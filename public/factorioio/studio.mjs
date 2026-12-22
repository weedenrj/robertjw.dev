import {
  empty,
  starter,
  shouldResume,
  decode,
  encode,
  pages,
  factoryViews,
  catalog,
  names,
  label,
  size,
  rect,
  bounds,
  belt,
  isArm,
  hasRecipe,
  ports,
  spatialIndex,
} from './core.mjs'
import { parseGoal, goalText, buildLine, linePorts } from './goals.mjs'
import { showRates } from './calculator.mjs'
import { isMine } from './rates.mjs'
import { renderer } from './render.mjs'
import { itemIcon as img } from './art.mjs'
import { recipes, chemical, refining, materials } from './inventory.mjs'
import { glyph } from './icons.mjs'

const $ = (s) => document.querySelector(s),
  all = (s) => [...document.querySelectorAll(s)]
const esc = (s) =>
  String(s).replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  )
const btn = (icon, id, title) =>
  '<button id="' +
  id +
  '" aria-label="' +
  title +
  '" title="' +
  title +
  '">' +
  glyph(icon) +
  '</button>'
for (const el of all('[data-icon]')) el.innerHTML = glyph(el.dataset.icon)
for (const el of all('button[title]')) el.setAttribute('aria-label', el.title)
const canvas = $('#canvas'),
  dialog = $('#dialog'),
  inspector = $('#inspector')
let root,
  bp,
  page = 0,
  docId,
  tool = 'select',
  brush = null,
  hover = null,
  gesture,
  space = false,
  filter = null
let preview = [],
  invalid = false,
  marquee = null,
  mouse = null,
  annotations = null,
  showList = false
const selection = new Set(),
  back = [],
  forward = []
const storage = 'rjw.factorio.v1.'
let grid,
  preferences = {},
  loadingPlan = false
const getScene = () => ({
  bp,
  selected: selection,
  preview,
  invalid,
  hover,
  filter,
  drag: gesture?.done ? gesture.move : null,
  marquee,
  annotations,
  patch: bp && isMine(bp) && preferences.patch !== false,
})
const { view, paint, invalidate } = renderer(canvas, getScene)
const library = [
  ['Brick-small', 'Stone bricks · Electric · Factory 1', 'stone-brick'],
  ['Steel-small', 'Steel · Small factory · 360/min', 'steel-plate'],
  ['Science-four', 'Twin science · 90/min each', 'blueprint-book'],
  ['Research-165', 'Research · 165 labs', 'lab'],
  ['Plastic-max', 'Plastic · Three wells', 'plastic-bar'],
  ['Coal-west', 'Coal · Two west exits', 'coal'],
  ['Coal-west-single', 'Coal · One west exit', 'coal'],
  ['Twin-factories', 'Twin factories', 'blueprint-book'],
  ['First-oil', 'First oil', 'plastic-bar'],
  ['Nauvis-book', 'Nauvis book', 'blueprint-book'],
  ['Red-chips-45', 'Red circuits · 45/min', 'advanced-circuit'],
  ['Red-chips-medium', 'Red circuits · 225/min', 'advanced-circuit'],
].map(([name, title, icon]) => ({ name, title, icon }))
let timer,
  saver,
  index = {}
function toast(text) {
  clearTimeout(timer)
  $('#notice').textContent = text
  $('#notice').hidden = false
  timer = setTimeout(() => ($('#notice').hidden = true), 2350)
}
const nameOf = () => root.blueprint_book?.label || bp.label || 'Untitled blueprint'
let unsaved = false
function save() {
  clearTimeout(saver)
  if (!root) return false
  try {
    const data = JSON.stringify({ root, page, preferences })
    const entries = JSON.parse(localStorage.getItem(storage + 'index') || '{}')
    entries[docId] = { name: nameOf(), time: Date.now(), book: !!root.blueprint_book }
    localStorage.setItem(storage + docId, data)
    localStorage.setItem(storage + 'index', JSON.stringify(entries))
    localStorage.setItem(storage + 'last', docId)
    index = entries
    unsaved = false
    $('#saved').dataset.state = 'saved'
    $('#saved').textContent = 'Saved locally'
    return true
  } catch {
    unsaved = true
    $('#saved').dataset.state = 'error'
    $('#saved').textContent = 'Unsaved'
    toast('Local storage unavailable or full. Export a copy.')
    return false
  }
}
function dirty() {
  unsaved = true
  $('#saved').dataset.state = 'busy'
  $('#saved').textContent = 'Saving…'
  clearTimeout(saver)
  saver = setTimeout(save, 350)
}
function flush() {
  if (unsaved) save()
}
window.addEventListener('pagehide', flush)
document.addEventListener('visibilitychange', () => {
  if (document.hidden) flush()
})
window.addEventListener('beforeunload', (e) => {
  if (unsaved && !save()) {
    e.preventDefault()
    e.returnValue = true
  }
})
// Show the exterior and individual floors together for workshop factory books.
function setupBook(list) {
  const book = !!root.blueprint_book
  const views = $('#factoryViews')
  const tabs = factoryViews(list)
  views.hidden = !tabs
  $('#book').hidden = !book || !!tabs
  $('#copyPage').hidden = !book
  const copy = $('#quickCopy')
  copy.title = book ? 'Copy entire book' : 'Copy current blueprint'
  copy.setAttribute('aria-label', copy.title)
  $('#copyLabel').textContent = book ? 'Copy book' : 'Copy'
  views.replaceChildren()
  if (!tabs) return
  tabs.forEach((label, i) => {
    const button = document.createElement('button')
    button.title = list[i].label
    const icons =
      i === 2 ? ['factory-2'] : (list[i].icons || []).slice(0, 2).map((icon) => icon?.signal?.name)
    button.innerHTML = icons.map((name) => img(name, 19)).join('')
    button.append(label)
    button.onclick = () => {
      if (i !== page) switchPage(i)
    }
    views.append(button)
  })
}
function updateCopy() {
  const empty = !(bp?.entities?.length || bp?.tiles?.length)
  $('#copyPage').disabled = loadingPlan || empty
  $('#quickCopy').disabled = loadingPlan || (empty && !root?.blueprint_book)
}
function update() {
  grid = spatialIndex(bp.entities)
  invalidate()
  $('#title').textContent = nameOf()
  $('#editGoal input').placeholder = bp.entities?.length ? 'Set a goal…' : '50 red chips/min'
  $('#undo').disabled = !back.length
  $('#redo').disabled = !forward.length
  for (const [i, tab] of [...$('#factoryViews').children].entries())
    tab.setAttribute('aria-pressed', String(i === page))
  $('#page').textContent =
    page + 1 + ' / ' + pages(root).length + '  ·  ' + (bp.label || 'Untitled')
  $('#export').disabled = !(bp.entities?.length || bp.tiles?.length || root.blueprint_book)
  updateCopy()
  document.title = nameOf() + ' · Factorio IO'
  if (!$('#sidebar').hidden) rates()
  annotations = [...ports(bp), ...linePorts(bp)]
  inspect()
  paint()
}
function checkpoint() {
  const snapshot = JSON.stringify(bp)
  const limit = Math.max(2, Math.min(80, Math.floor(18000000 / snapshot.length)))
  if (back.length >= limit) back.splice(0, back.length - limit + 1)
  back.push(snapshot)
  forward.length = 0
}
function changed() {
  update()
  dirty()
}
function restore(from, to) {
  if (!from.length || gesture) return
  to.push(JSON.stringify(bp))
  const snapshot = JSON.parse(from.pop())
  for (const k of Object.keys(bp)) delete bp[k]
  Object.defineProperties(bp, Object.getOwnPropertyDescriptors(snapshot))
  mode('select')
  changed()
}
$('#undo').onclick = () => restore(back, forward)
$('#redo').onclick = () => restore(forward, back)
let autoFit = true
function fit() {
  autoFit = true
  const b = bounds(bp)
  view.x = b.x + b.w / 2
  view.y = b.y + b.h / 2
  view.scale = b.w
    ? Math.max(
        0.005,
        Math.min(68, (view.w - 32) / (b.w + 4.5), Math.max(50, view.h - 110) / (b.h + 2.1)),
      )
    : 35
  if (b.w) view.y += Math.min(28, view.h * 0.07) / view.scale
  paint()
}
function resize() {
  view.w = canvas.clientWidth
  view.h = canvas.clientHeight
  paint()
}
new ResizeObserver(() => {
  resize()
  if (bp && autoFit && view.w && view.h && (bp.entities?.length || bp.tiles?.length)) fit()
}).observe(canvas)
function local(x, y) {
  return { x: view.x + (x - view.w / 2) / view.scale, y: view.y + (y - view.h / 2) / view.scale }
}
function zoom(scale, x = view.w / 2, y = view.h / 2) {
  autoFit = false
  const focus = local(x, y)
  view.scale = Math.max(0.005, Math.min(150, scale))
  const after = local(x, y)
  view.x += focus.x - after.x
  view.y += focus.y - after.y
  paint()
}
function startScreen() {
  if (unsaved && !save()) return
  root = bp = docId = undefined
  $('header').hidden = $('main').hidden = true
  $('#start').hidden = false
  $('#notice').hidden = true
  document.title = 'Factorio IO · Blueprint editor'
  try {
    localStorage.removeItem(storage + 'last')
  } catch {}
  $('#startGoal').reset()
  $('#startProblem').hidden = true
  $('#startGoal input').focus({ preventScroll: true })
}

function newId() {
  return crypto.randomUUID?.() ?? crypto.getRandomValues(new Uint32Array(4)).join('-')
}
function openDoc(doc, id = newId(), i = 0, settings = {}) {
  if (
    root &&
    unsaved &&
    !save() &&
    !confirm('Your changes could not be saved. Discard this draft?')
  )
    return false
  clearTimeout(saver)
  unsaved = false
  $('#saved').textContent = ''
  delete $('#saved').dataset.state
  // A new blank canvas becomes a saved draft on the first edit.
  designPreview = undefined
  docId = id ?? newId()
  preferences = settings
  root = doc
  $('#start').hidden = true
  $('header').hidden = $('main').hidden = false
  if (dialog.open && $('#startFiles')) dialog.close()
  showPalette(false)
  $('#sidebar').hidden = true
  setupBook(pages(doc))
  switchPage(i, false)
  if (id !== null) save()
  return true
}
function switchPage(i, persist = true) {
  const list = pages(root)
  page = list[i] ? i : 0
  bp = list[page]
  back.length = forward.length = 0
  $('#pages').hidden = true
  gesture = null
  mode('select')
  $('#editGoal input').value = preferences.goals?.[page] || ''
  $('#problem').hidden = true
  const expanded = !!preferences.goals?.[page] || (persist && !$('#sidebar').hidden)
  $('#sidebar').hidden = !expanded
  $('#rates').setAttribute('aria-expanded', String(expanded))
  update()
  resize()
  fit()
  if (persist) dirty()
}
function load(id) {
  const data = JSON.parse(localStorage.getItem(storage + id))
  if (!data) throw Error('Draft missing')
  openDoc(data.root, id, data.page, data.preferences || {})
}
function mode(next, source = null) {
  tool = next
  brush = source
  selection.clear()
  preview = []
  marquee = hover = filter = null
  showList = false
  for (const b of all('[data-tool]')) b.classList.toggle('active', b.dataset.tool === tool)
  for (const b of all('[data-part]')) b.classList.toggle('active', b.dataset.part === brush?.name)
  canvas.style.cursor = tool === 'hand' ? 'grab' : tool === 'select' ? 'default' : 'crosshair'
  $('#rotate').hidden = !brush
  $('[data-tool=select]').hidden = tool === 'select'
  inspect()
  paint()
}
function setGoal(value) {
  const goals = (preferences.goals ??= {})
  if (value) goals[page] = value
  else delete goals[page]
  $('#editGoal input').value = value
  $('#problem').hidden = true
  if (brush?.recipe) mode('select')
  rates()
  dirty()
}
function startGoal(goal) {
  const text = goalText(goal)
  const title = text.slice(text.indexOf(' ') + 1, text.lastIndexOf('/'))
  openDoc(empty(label(title)), undefined, 0, { goals: { 0: text } })
}
for (const [id, error] of [
  ['startGoal', 'startProblem'],
  ['editGoal', 'problem'],
]) {
  const form = $('#' + id),
    field = form.elements.objective,
    problem = $('#' + error)
  field.oninput = () => {
    problem.hidden = true
  }
  form.onsubmit = (e) => {
    e.preventDefault()
    const value = field.value.trim()
    if (!value && id === 'editGoal') return setGoal('')
    const goal = parseGoal(value)
    if (!goal) {
      problem.textContent = 'Try a known item and rate, like 50 red chips/min or 2 gears/s.'
      problem.hidden = false
      field.focus()
      return
    }
    if (id === 'startGoal') startGoal(goal)
    else setGoal(goalText(goal))
    canvas.focus()
  }
}
function rates() {
  showRates({
    root,
    bp,
    page,
    preferences,
    save: dirty,
    togglePatch: () => paint(),
    clear: () => setGoal(''),
    place: (source) => {
      mode('place', source)
      canvas.focus()
    },
    generate: () => {
      if (bp.entities?.length || bp.tiles?.length || gesture) return
      const line = buildLine(parseGoal(preferences.goals[page]))
      checkpoint()
      mode('select')
      Object.assign(bp, line)
      changed()
      resize()
      fit()
      canvas.focus()
    },
  })
}
function showRatesPanel(on) {
  $('#sidebar').hidden = !on
  $('#rates').setAttribute('aria-expanded', String(on))
  if (on) {
    $('#problem').hidden = true
    $('#editGoal input').value = preferences.goals?.[page] || ''
    rates()
  }
  resize()
  if (autoFit && (bp.entities?.length || bp.tiles?.length)) fit()
}
$('#rates').onclick = () => showRatesPanel($('#sidebar').hidden)
$('#closeRates').onclick = () => showRatesPanel(false)
$('#menu').addEventListener('click', (e) => {
  if (e.target.closest('button')) $('#menu').hidePopover()
})
function showPalette(on) {
  $('#palette').hidden = !on
  $('#parts').setAttribute('aria-expanded', String(on))
  if (on) {
    if (!$('#categories').childElementCount) palette()
    $('#pages').hidden = true
    if (matchMedia('(pointer:fine)').matches) $('#query').focus()
  }
}
$('#parts').onclick = () => showPalette($('#palette').hidden)
$('#quickParts').innerHTML = [
  'assembling-machine-2',
  'fast-transport-belt',
  'fast-inserter',
  'medium-electric-pole',
]
  .map(
    (name) =>
      '<button data-part="' +
      name +
      '" title="' +
      label(name) +
      '" aria-label="' +
      label(name) +
      '">' +
      img(name, 28) +
      '</button>',
  )
  .join('')
$('.tools').onclick = (e) => {
  const name = e.target.closest('[data-part]')?.dataset.part
  if (!name) return
  mode('place', {
    name,
    direction: defaultDirection(name),
    ...(name.endsWith('underground-belt') ? { type: 'input' } : {}),
  })
  showPalette(false)
  canvas.focus()
}
function palette() {
  const query = $('#query')
    .value.toLowerCase()
    .trim()
    .replaceAll('-', ' ')
    .replace(/(belts|inserters|assemblers|poles|splitters|chests)$/, (s) => s.slice(0, -1))
  let html = ''
  for (const [section, ids] of Object.entries(catalog)) {
    const filtered = ids
      .split(' ')
      .filter((id) =>
        (
          label(id) +
          ' ' +
          section +
          ' ' +
          (id.includes('assembling')
            ? 'assembler ' + id.at(-1)
            : id.includes('belt') || id.includes('splitter')
              ? (id.startsWith('fast') ? 'red ' : id.startsWith('express') ? 'blue ' : 'yellow ') +
                (id.includes('belt') ? 'belt' : 'splitter')
              : '')
        )
          .toLowerCase()
          .includes(query),
      )
    if (!filtered.length) continue
    html +=
      '<h3><button>' +
      section +
      glyph('down', 14) +
      '</button></h3><div class="tiles">' +
      filtered
        .map(
          (n) =>
            '<button class="tile ' +
            (brush?.name === n ? 'active' : '') +
            '" title="' +
            label(n) +
            '" aria-label="' +
            label(n) +
            '" data-part="' +
            n +
            '">' +
            img(n, 36) +
            '</button>',
        )
        .join('') +
      '</div>'
  }
  $('#categories').innerHTML = html || '<p>No matching parts.</p>'
  for (const b of all('#categories h3 button'))
    b.onclick = () => {
      const group = b.parentElement.nextElementSibling
      group.hidden = !group.hidden
      b.querySelector('svg').style.transform = group.hidden ? 'rotate(-90deg)' : ''
    }
}
function defaultDirection(name) {
  return belt(name) || name.endsWith('splitter') || name.endsWith('underground-belt') ? 4 : 0
}
$('#query').oninput = palette
function row(item, text, sub = '', extra = '') {
  return (
    '<button class="row" ' +
    extra +
    '>' +
    img(item) +
    '<span class="truncate">' +
    esc(text) +
    '</span><small>' +
    esc(sub) +
    '</small></button>'
  )
}
// Only follow the disk copy while the editor still shows the original design.
let designPreview
function openExample(sample, plan, id, start, settings) {
  if (openDoc(plan, id, start, settings) && window.updates) {
    designPreview = { name: sample.name, id: docId, original: JSON.stringify(root) }
  }
}
if (window.updates) {
  const clean = () =>
    designPreview &&
    designPreview.id === docId &&
    !gesture &&
    !dialog.open &&
    JSON.stringify(root) === designPreview.original

  window.addEventListener('blueprint', async ({ detail: { name, text } }) => {
    if (designPreview?.name !== name || designPreview.id !== docId) return
    // A newer save can finish decoding first.
    const current = { ...designPreview }
    designPreview = current
    try {
      const plan = await decode(text)
      if (designPreview !== current) return
      if (!clean()) return toast('File changed. Reopen the design to keep your draft separate.')
      openExample(current, plan, docId, page, preferences)
    } catch (error) {
      toast(error.message)
    }
  })
  window.addEventListener('before-reload', () => {
    if (!clean()) return
    const query = new URLSearchParams({ plan: designPreview.name, page: page + 1 })
    history.replaceState(null, '', '?' + query)
  })
}
async function example(sample) {
  if (sample.name === 'Green-circuits') return starter()
  const response = await fetch(new URL('./blueprints/' + sample.name + '.txt', import.meta.url))
  if (!response.ok) throw Error('Blueprint unavailable')
  return decode(await response.text())
}
function startLibrary() {
  modal('Library', '<div class="scroll" id="startFiles"></div>')
  shelf($('#startFiles'))
}
function shelf(list) {
  try {
    index = JSON.parse(localStorage.getItem(storage + 'index') || '{}')
  } catch {
    /* storage unavailable */
  }
  const docs = Object.entries(index).sort((a, b) => b[1].time - a[1].time)
  list.innerHTML =
    (docs.length ? '<h3>My blueprints</h3>' : '') +
    docs
      .map(
        ([id, d], i) =>
          '<div class="draft' +
          (id === docId ? ' current' : '') +
          '">' +
          row(d.book ? 'blueprint-book' : 'blueprint', d.name, '', 'data-draft="' + i + '"') +
          '<button class="trash" aria-label="Delete ' +
          esc(d.name) +
          '" title="Delete local copy" data-trash="' +
          i +
          '">' +
          glyph('trash', 15) +
          '</button></div>',
      )
      .join('') +
    '<h3>From the workshop</h3>' +
    row('electronic-circuit', 'Green circuits', '', 'id="startTemplate"') +
    library.map(({ title, icon }, i) => row(icon, title, '', 'data-example="' + i + '"')).join('')
  for (const b of list.querySelectorAll('[data-draft]'))
    b.onclick = () => {
      const id = docs[b.dataset.draft][0]
      if (id === docId) dialog.close()
      else {
        try {
          load(id)
        } catch {
          toast('Draft unavailable. Reopen the library.')
        }
      }
    }
  for (const b of list.querySelectorAll('[data-trash]'))
    b.onclick = () => {
      const [id, doc] = docs[b.dataset.trash]
      modal(
        'Delete local copy?',
        '<p>' +
          esc(doc.name) +
          '</p><div class="actions"><button class="outline" id="cancel">Cancel</button><button class="danger" id="confirm">Delete</button></div>',
      )
      $('#cancel').onclick = () => startLibrary()
      $('#confirm').onclick = () => {
        dialog.close()
        try {
          const latest = JSON.parse(localStorage.getItem(storage + 'index') || '{}')
          delete latest[id]
          localStorage.setItem(storage + 'index', JSON.stringify(latest))
          localStorage.removeItem(storage + id)
          index = latest
        } catch {
          return toast('Could not delete this draft.')
        }
        if (id === docId) {
          clearTimeout(saver)
          unsaved = false
          startScreen()
        } else startLibrary()
      }
    }
  for (const b of list.querySelectorAll('[data-example]'))
    b.onclick = async () => {
      try {
        const sample = library[b.dataset.example]
        const plan = await example(sample)
        if (!b.isConnected || !dialog.open) return
        openExample(sample, plan)
      } catch (e) {
        toast(e.message)
      }
    }
  list.querySelector('#startTemplate').onclick = () => openDoc(starter())
}
function modal(title, body) {
  $('#modal').innerHTML =
    '<div class="line"><h2 id="dialogTitle">' +
    esc(title) +
    '</h2>' +
    btn('close', 'close', 'Close') +
    '</div>' +
    body
  $('#close').onclick = () => dialog.close()
  if (!dialog.open) dialog.showModal()
}
function naming(currentPage = false) {
  modal(
    'Blueprint name',
    '<form id="naming"><input class="field" id="name" aria-label="Name" required maxlength="120" placeholder="Name" value="' +
      esc(currentPage ? bp.label || '' : nameOf()) +
      '"><div class="actions"><button type="submit" class="primary">Rename</button></div></form>',
  )
  $('#name').select()
  $('#naming').onsubmit = (e) => {
    e.preventDefault()
    const name = $('#name').value.trim() || 'Untitled'
    if (currentPage || !root.blueprint_book) {
      checkpoint()
      bp.label = name
    } else root.blueprint_book.label = name
    setupBook(pages(root))
    changed()
    save()
    dialog.close()
  }
}
$('#editName').onclick = () => naming()
$('#create').onclick = () => openDoc(empty('Untitled blueprint'), null)
$('#library').onclick = startLibrary
$('#book').onclick = () => {
  const box = $('#pages')
  box.hidden = !box.hidden
  box.innerHTML = pages(root)
    .map((p, i) =>
      row(
        p.icons?.[0]?.signal?.name || 'blueprint',
        p.label || 'Page ' + (i + 1),
        i + 1,
        'data-page="' + i + '"',
      ),
    )
    .join('')
  for (const b of all('[data-page]')) b.onclick = () => switchPage(+b.dataset.page)
}
async function readText(f) {
  if (f.size > 32 * 1024 * 1024) throw Error('Choose a file under 32 MB.')
  return f.text()
}
function importDialog(input = '') {
  modal(
    'Import blueprint',
    '<textarea id="string" aria-label="Blueprint input" spellcheck="false" placeholder="Paste a blueprint, book or JSON"></textarea><div id="error" class="error"></div><div class="actions"><input id="upload" type="file" accept=".txt,.json,.bp" hidden><button id="browse" class="outline">Choose file</button><button id="read" class="primary">Import</button></div>',
  )
  $('#string').value = input
  $('#string').focus()
  $('#browse').onclick = () => $('#upload').click()
  $('#upload').onchange = async () => {
    const f = $('#upload').files[0]
    if (f)
      try {
        const field = $('#string')
        field.value = await readText(f)
        $('#error').textContent = ''
      } catch (e) {
        if ($('#error')) $('#error').textContent = e.message
      }
  }
  $('#read').onclick = async () => {
    const button = $('#read')
    button.disabled = true
    try {
      const data = await decode($('#string').value)
      if (!dialog.open || button !== $('#read')) return
      if (!openDoc(data)) return
      dialog.close()
      if (!unsaved) toast('Imported')
    } catch (e) {
      if ($('#error')) $('#error').textContent = e.message
    } finally {
      button.disabled = false
    }
  }
}
$('#import').onclick = $('#startImport').onclick = () => importDialog()
$('#startLibrary').onclick = startLibrary
$('#startNew').onclick = () => openDoc(empty('Untitled blueprint'), null)
$('#home').onclick = startScreen
window.addEventListener('paste', (e) => {
  if (dialog.open || e.target.matches('input,textarea,select')) return
  const str = e.clipboardData.getData('text').trim()
  if (str) importDialog(str)
})
window.addEventListener('dragover', (e) => {
  e.preventDefault()
  if (!dialog.open) $('#drop').hidden = false
})
window.addEventListener('dragleave', (e) => {
  if (!e.relatedTarget) $('#drop').hidden = true
})
window.addEventListener('drop', async (e) => {
  e.preventDefault()
  $('#drop').hidden = true
  const f = e.dataTransfer.files[0]
  if (f && !dialog.open)
    try {
      importDialog(await readText(f))
    } catch (e) {
      toast(e.message)
    }
})
async function copyNow(data) {
  if (loadingPlan || gesture || !data) return
  const book = !!data.blueprint_book
  const encoded = encode(data)
  try {
    // Safari requires the write itself to run within the click gesture.
    if (navigator.clipboard?.write && window.ClipboardItem) {
      const blob = encoded.then((text) => new Blob([text], { type: 'text/plain' }))
      await navigator.clipboard.write([new ClipboardItem({ 'text/plain': blob })])
    } else {
      const text = await encoded
      await navigator.clipboard.writeText(text)
    }
    toast(book ? 'Book copied · ' + pages(data).length + ' pages' : 'Blueprint copied')
  } catch {
    try {
      const text = await encoded
      modal(
        'Copy ' + (book ? 'book' : 'blueprint'),
        '<textarea id="manualCopy" aria-label="Blueprint string" readonly></textarea><p>Press Ctrl+C or ⌘C, or touch and hold to copy.</p>',
      )
      $('#manualCopy').value = text
      $('#manualCopy').focus()
      $('#manualCopy').select()
    } catch (e) {
      toast(e.message)
    }
  }
}
$('#quickCopy').onclick = () => copyNow(root)
$('#copyPage').onclick = () => copyNow({ blueprint: bp })
let exportRequest = 0
$('#export').onclick = async () => {
  modal(
    'Export blueprint',
    '<div class="line"><span id="outName" class="truncate"></span>' +
      btn('pen', 'rename', 'Rename') +
      '</div>' +
      (root.blueprint_book
        ? '<select id="scope" aria-label="Export scope"><option value="book">Entire book</option><option value="page">Current blueprint</option></select>'
        : '') +
      '<textarea id="out" readonly aria-label="Blueprint string"></textarea><div class="actions"><button class="outline" id="download">Download .txt</button><button class="primary" id="copy">' +
      glyph('copy') +
      ' Copy string</button></div>',
  )
  $('#rename').onclick = () => naming($('#scope')?.value === 'page')
  async function fill() {
    const pageOnly = $('#scope')?.value === 'page'
    const data = pageOnly ? { blueprint: bp } : root
    $('#copy').className = pageOnly ? 'outline' : 'primary'
    const n = data.blueprint_book?.label || data.blueprint?.label || 'Blueprint'
    $('#outName').textContent = n
    $('#copy').disabled = $('#download').disabled = true
    const request = ++exportRequest
    let text
    try {
      text = await encode(data)
    } catch (e) {
      $('#out').value = e.message
      return
    }
    if (request !== exportRequest || !$('#out')) return
    $('#out').value = text
    $('#copy').disabled = $('#download').disabled = false
    $('#copy').onclick = async () => {
      try {
        await navigator.clipboard.writeText(text)
        dialog.close()
        toast(data.blueprint_book ? 'Book copied' : 'Blueprint copied')
      } catch {
        $('#out').select()
        $('#copy').textContent = 'Press Ctrl+C'
      }
    }
    $('#download').onclick = () => {
      const link = document.createElement('a')
      link.href = URL.createObjectURL(new Blob([text], { type: 'text/plain' }))
      link.download = n.replace(/[^a-zA-Z0-9_-]+/g, '-') + '.txt'
      link.click()
      setTimeout(() => URL.revokeObjectURL(link.href), 5000)
    }
  }
  if ($('#scope')) $('#scope').onchange = fill
  await fill()
}
$('#credits').onclick = () =>
  modal(
    'Artwork',
    `
    <div class="credits">
      <p>Factorio icons © Wube Software Ltd. All rights reserved. No redistribution.</p>
      <p>Icons come from the <a href="https://wiki.factorio.com/Factorio:Copyrights" target="_blank" rel="noopener">official Factorio Wiki</a>. The <a href="https://factorio.com/terms-of-service" target="_blank" rel="noopener">Factorio terms</a> apply.</p>
      <p>Factory buildings and icons from <a href="https://mods.factorio.com/mod/factorissimo-2-notnotmelon" target="_blank" rel="noopener">Factorissimo 3</a> by MagmaMcFry, LambdaLemon, TheKingJo and contributors. <a href="/factorioio/factorissimo/LICENSE" target="_blank" rel="noopener">MIT license</a></p>
      <p>Factorio IO is an independent, noncommercial fan tool. Wube does not sponsor or endorse it.</p>
    </div>`,
  )
$('#help').onclick = () =>
  modal(
    'Shortcuts',
    [
      ['Select / move', 'V'],
      ['Pan', 'Right drag / Space + drag'],
      ['Zoom', 'Scroll / pinch / + −'],
      ['Sample part', 'Q'],
      ['Erase', 'E'],
      ['Rotate', 'R'],
      ['Flip tunnel end', 'T'],
      ['Select all', 'Ctrl A'],
      ['Duplicate selection', 'Ctrl D'],
      ['Undo / redo', 'Ctrl Z / Ctrl Y'],
      ['Fit', 'F'],
      ['Recipe icons', 'Alt'],
      ['Build list', 'B'],
      ['Grid', 'G'],
      ['Search parts', '/'],
      ['Import', 'Ctrl V'],
      ['Cancel', 'Esc'],
    ]
      .map(([a, k]) => '<div class="line">' + a + '<kbd>' + k + '</kbd></div>')
      .join(''),
  )

function inspect() {
  $('#bill').classList.toggle('active', showList)
  inspector.hidden = !showList && !selection.size
  if (inspector.hidden) return
  const header = (name) =>
    '<div class="line"><b>' + esc(name) + '</b>' + btn('close', 'dismiss', 'Close') + '</div>'
  if (showList) {
    const counts = new Map()
    for (const e of [...(bp.entities || []), ...(bp.tiles || [])])
      counts.set(e.name, (counts.get(e.name) || 0) + 1)
    const items = [...counts].sort((a, b) => b[1] - a[1])
    inspector.innerHTML =
      header('Build list') +
      (items
        .map(([name, count], i) => row(name, label(name), '×' + count, 'data-focus="' + i + '"'))
        .join('') || '<p>Place a part to begin.</p>')
    if (typeof bp.description === 'string' && bp.description) {
      const info = document.createElement('p')
      info.className = 'description'
      info.textContent = bp.description
      inspector.append(info)
    }
    for (const b of all('[data-focus]'))
      b.onclick = () => {
        const n = items[b.dataset.focus][0]
        filter = filter === n ? null : n
        for (const q of all('[data-focus]')) q.classList.toggle('selected', !!filter && q === b)
        paint()
      }
  } else {
    const [e] = selection,
      single = selection.size === 1
    inspector.innerHTML =
      header(single ? label(e.name) : selection.size + ' selected') +
      (single
        ? '<div class="row">' +
          img(e.name, 34) +
          '<small>' +
          e.position.x +
          ' , ' +
          e.position.y +
          '  ·  ' +
          size(e).join(' × ') +
          '</small></div>'
        : '') +
      (hasRecipe(e.name) && [...selection].every((t) => t.name === e.name)
        ? '<button id="recipe" class="outline choose">' +
          (e.recipe ? img(e.recipe) + esc(label(e.recipe)) : 'Set recipe') +
          '</button>'
        : '') +
      (single && e.type && e.name.endsWith('underground-belt')
        ? '<button id="tunnel" class="outline choose">' +
          esc(label(e.type)) +
          ' · Switch end</button>'
        : '') +
      (single && isArm(e.name)
        ? '<button id="filter" class="outline choose">' +
          (e.filters?.[0]?.name ? 'Filter · ' + esc(label(e.filters[0].name)) : 'Set filter') +
          '</button>'
        : '') +
      '<div class="line">' +
      btn('rotate', 'spin', 'Rotate') +
      btn('copy', 'duplicate', 'Duplicate') +
      btn('trash', 'delete', 'Delete') +
      '</div>'
    $('#delete').onclick = removeSelected
    $('#duplicate').onclick = duplicate
    $('#spin').onclick = rotate
    if ($('#tunnel')) $('#tunnel').onclick = toggleEnd
    if ($('#recipe')) $('#recipe').onclick = () => recipeDialog(e, false)
    if ($('#filter')) $('#filter').onclick = () => recipeDialog(e, true)
  }
  $('#dismiss').onclick = () => mode('select')
}
function recipeDialog(e, isFilter) {
  const list = isFilter
    ? [...new Set([...recipes, ...names, ...materials])]
    : e.name === 'chemical-plant'
      ? chemical
      : e.name === 'oil-refinery'
        ? refining
        : recipes.filter((n) => !chemical.includes(n) && !refining.includes(n))
  modal(
    isFilter ? 'Inserter filter' : 'Select recipe',
    '<input id="find" class="field" placeholder="Search or enter internal name"><div class="scroll" id="options"></div>',
  )
  function choose(n) {
    checkpoint()
    for (const a of selection) {
      if (isFilter) {
        a.use_filters = !!n
        a.filters = n ? [{ index: 1, name: n }] : []
        a.filter_mode = 'whitelist'
      } else {
        if (n) a.recipe = n
        else delete a.recipe
      }
    }
    changed()
    dialog.close()
  }
  function populate() {
    const q = $('#find').value.toLowerCase().trim().replaceAll(' ', '-')
    const terms = {
      'electronic-circuit': 'green-chip green-circuit',
      'advanced-circuit': 'red-chip red-circuit',
      'processing-unit': 'blue-chip blue-circuit',
      'copper-cable': 'wire',
      'chemical-science-pack': 'blue-science',
    }
    const ids = list.filter((n) => n.includes(q) || terms[n]?.includes(q))
    if (q && !ids.length && /^[a-z0-9_-]+$/.test(q)) ids.push(q)
    $('#options').innerHTML =
      '<button class="row" id="clear">Clear</button>' +
      ids
        .slice(0, 55)
        .map((n, i) => row(n, label(n), '', 'data-choose="' + i + '"'))
        .join('')
    $('#clear').onclick = () => choose(null)
    for (const el of all('[data-choose]')) el.onclick = () => choose(ids[el.dataset.choose])
  }
  $('#find').oninput = populate
  populate()
  $('#find').focus()
}
function overlaps(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y
}
function hit(p) {
  return grid.hit(p)
}
function conflicts(group, ignore) {
  return grid.conflicts(group, ignore)
}
function remove(group) {
  for (const e of group) grid.remove(e)
  invalidate()
  const ids = new Set([...group].map((e) => e.entity_number))
  bp.entities = bp.entities.filter((e) => !group.has(e))
  if (bp.wires) bp.wires = bp.wires.filter(([a, , b]) => !ids.has(a) && !ids.has(b))
}
function removeSelected() {
  if (!selection.size) return
  checkpoint()
  remove(selection)
  mode('select')
  changed()
}
function add(e) {
  bp.entities ??= []
  e.entity_number = grid.next()
  grid.insert(e)
  invalidate()
  bp.entities.push(e)
  // Auto-connect nearby electric poles, keeping copper reach conservative.
  const reach = {
    'small-electric-pole': 7.5,
    'medium-electric-pole': 9,
    'big-electric-pole': 30,
    substation: 18,
  }
  if (!reach[e.name]) return
  const dist = (t) => Math.hypot(e.position.x - t.position.x, e.position.y - t.position.y)
  const poles = bp.entities
    .filter((t) => t !== e && dist(t) <= Math.min(reach[t.name], reach[e.name]))
    .sort((a, b) => dist(a) - dist(b))
  if (poles.length) (bp.wires ??= []).push([poles[0].entity_number, 5, e.entity_number, 5])
}
function duplicate() {
  if (!selection.size) return
  const original = [...selection]
  const b = bounds({ entities: original }),
    delta = Math.ceil(b.w) + 1
  let offset = delta
  const group = structuredClone(original)
  do {
    group.forEach((e, i) => (e.position.x = original[i].position.x + offset))
    offset += delta
  } while (conflicts(group))
  checkpoint()
  const ids = new Map()
  let id = bp.entities.reduce((v, e) => Math.max(v, e.entity_number), 0)
  for (const e of group) {
    ids.set(e.entity_number, ++id)
    e.entity_number = id
    bp.entities.push(e)
  }
  if (bp.wires)
    bp.wires.push(
      ...bp.wires
        .filter(([a, , b]) => ids.has(a) && ids.has(b))
        .map(([a, p, b, q]) => [ids.get(a), p, ids.get(b), q]),
    )
  selection.clear()
  group.forEach((e) => selection.add(e))
  changed()
  const a = bounds({ entities: group })
  view.x = a.x + a.w / 2
  view.y = a.y + a.h / 2
  paint()
}
function rotate() {
  if (brush) {
    brush.direction = ((brush.direction || 0) + 4) % 16
    if (mouse) ghost(mouse)
    paint()
    return
  }
  const group = selection.size ? [...selection] : hover ? [hover] : []
  if (!group.length) {
    toast('Select a part to rotate')
    return
  }
  const b = bounds({ entities: group })
  const next = group.map((e) => {
    const x = e.position.x - b.x,
      y = e.position.y - b.y
    return {
      ...e,
      position: { x: b.x + b.h - y, y: b.y + x },
      direction: ((e.direction || 0) + 4) % 16,
    }
  })
  if (conflicts(next, new Set(group))) {
    toast('Rotation blocked')
    return
  }
  checkpoint()
  group.forEach((e, i) => Object.assign(e, next[i]))
  changed()
}
function toggleEnd() {
  const e = brush || [...selection][0]
  if (!e?.name.endsWith('underground-belt')) return
  if (!brush) checkpoint()
  e.type = e.type === 'input' ? 'output' : 'input'
  if (brush) {
    if (mouse) ghost(mouse)
    paint()
  } else changed()
}
function sample(e) {
  if (!e) return
  const copy = structuredClone(e)
  for (const k of ['position', 'entity_number', 'connections', 'neighbours']) delete copy[k]
  mode('place', copy)
}
function snapped(p) {
  const [w, h] = size(brush)
  return { ...brush, position: { x: Math.floor(p.x) + w / 2, y: Math.floor(p.y) + h / 2 } }
}
function ghost(p) {
  preview = [snapped(p)]
  invalid = conflicts(preview)
}
function stroke(p) {
  const g = gesture
  const item = hit(p)
  if (g.type === 'erase') {
    if (item) {
      if (!g.done) checkpoint()
      remove(new Set([item]))
      g.done = true
    }
    return
  }
  const e = snapped(p)
  if (conflicts([e])) return
  autoFit = false
  if (!g.done) checkpoint()
  if (g.lastPart && belt(brush.name)) {
    const dx = e.position.x - g.lastPart.position.x,
      dy = e.position.y - g.lastPart.position.y
    if (Math.abs(dx) + Math.abs(dy) === 1) {
      brush.direction =
        e.direction =
        g.lastPart.direction =
          dx > 0 ? 4 : dx < 0 ? 12 : dy > 0 ? 8 : 0
    }
  }
  add(e)
  g.lastPart = e
  g.done = true
  if (brush.name.endsWith('underground-belt')) toggleEnd()
}
function coords(e) {
  const b = canvas.getBoundingClientRect()
  return local(e.clientX - b.left, e.clientY - b.top)
}
canvas.oncontextmenu = (e) => e.preventDefault()
canvas.onwheel = (e) => {
  e.preventDefault()
  const b = canvas.getBoundingClientRect()
  zoom(
    view.scale * Math.exp(-Math.max(-200, Math.min(200, e.deltaY)) * 0.0018),
    e.clientX - b.left,
    e.clientY - b.top,
  )
  mouse = coords(e)
  if (brush) ghost(mouse)
}
// Defer painting with a finger until a tap or drag is distinguishable from a pinch.
const touches = new Map()
let pinch
function pair() {
  const [a, b] = touches.values(),
    r = canvas.getBoundingClientRect()
  return {
    x: (a.clientX + b.clientX) / 2 - r.left,
    y: (a.clientY + b.clientY) / 2 - r.top,
    span: Math.max(1, Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY)),
  }
}
canvas.onpointerdown = (e) => {
  if (e.pointerType === 'touch') {
    touches.set(e.pointerId, e)
    canvas.setPointerCapture(e.pointerId)
    if (touches.size >= 2) {
      finish(true)
      pinch = pair()
      return
    }
  }
  if (gesture || pinch) return
  showPalette(false)
  $('#pages').hidden = true
  canvas.focus()
  const pos = (mouse = coords(e)),
    item = hit(pos)
  // Always allow panning without changing the active brush or the layout.
  const type = e.button === 1 || e.button === 2 || space ? 'hand' : tool
  if (type === 'hand') {
    e.preventDefault()
    preview = []
    hover = null
  }
  if (type === 'pick') {
    sample(item)
    return
  }
  if (type === 'erase') {
    selection.clear()
    inspect()
  }
  canvas.setPointerCapture(e.pointerId)
  gesture = {
    type,
    start: pos,
    last: pos,
    px: e.clientX,
    py: e.clientY,
    x: view.x,
    y: view.y,
    id: e.pointerId,
  }
  if (type === 'hand') canvas.style.cursor = 'grabbing'
  if (type === 'select') {
    showList = false
    filter = null
    if (item) {
      if (e.shiftKey && selection.has(item)) selection.delete(item)
      else {
        if (!e.shiftKey && !selection.has(item)) selection.clear()
        selection.add(item)
      }
      gesture.move = new Set(selection)
    } else {
      if (!e.shiftKey) selection.clear()
      gesture.box = true
    }
    inspect()
  }
  if (['place', 'erase'].includes(type)) {
    if (e.pointerType === 'touch') gesture.tap = true
    else stroke(pos)
  }
  paint()
}
canvas.onpointermove = (e) => {
  if (touches.has(e.pointerId)) touches.set(e.pointerId, e)
  if (pinch) {
    if (touches.size >= 2) {
      const p = pair()
      zoom((view.scale * p.span) / pinch.span, pinch.x, pinch.y)
      view.x -= (p.x - pinch.x) / view.scale
      view.y -= (p.y - pinch.y) / view.scale
      pinch = p
    }
    return
  }
  if (gesture?.tap) {
    if (Math.hypot(e.clientX - gesture.px, e.clientY - gesture.py) < 6) return
    gesture.tap = false
    stroke(gesture.start)
  }
  mouse = coords(e)
  const g = gesture
  if (g && e.pointerId !== g.id) return
  if (!g) {
    hover = tool === 'select' || tool === 'pick' || tool === 'erase' ? hit(mouse) : null
    const port =
      view.alt &&
      annotations?.find(
        (p) =>
          Math.abs(mouse.x - p.x) < 0.62 &&
          Math.abs(mouse.y - p.y) < (Array.isArray(p.id) ? 1.22 : 0.62),
      )
    canvas.title = port
      ? (port.output ? 'Out · ' : 'In · ') + [port.id].flat().map(label).join(' + ')
      : hover
        ? label(hover.name) + (hover.recipe ? ' · ' + label(hover.recipe) : '')
        : ''
    if (brush) ghost(mouse)
  } else if (g.type === 'hand') {
    autoFit = false
    view.x = g.x - (e.clientX - g.px) / view.scale
    view.y = g.y - (e.clientY - g.py) / view.scale
  } else if (g.box) {
    marquee = {
      x: Math.min(mouse.x, g.start.x),
      y: Math.min(mouse.y, g.start.y),
      w: Math.abs(mouse.x - g.start.x),
      h: Math.abs(mouse.y - g.start.y),
    }
  } else if (g.move) {
    const dx = Math.round(mouse.x - g.start.x),
      dy = Math.round(mouse.y - g.start.y)
    preview = [...g.move].map((t) => ({
      ...t,
      position: { x: t.position.x + dx, y: t.position.y + dy },
    }))
    invalid = conflicts(preview, g.move)
    g.done = !!(dx || dy)
  } else if (!brush?.name.endsWith('underground-belt') || g.type === 'erase') {
    let x = Math.floor(g.last.x),
      y = Math.floor(g.last.y)
    const a = Math.floor(mouse.x),
      b = Math.floor(mouse.y)
    if (Math.abs(a - x) + Math.abs(b - y) < 300) {
      while (x !== a || y !== b) {
        if (Math.abs(a - x) >= Math.abs(b - y)) x += Math.sign(a - x)
        else y += Math.sign(b - y)
        stroke({ x: x + 0.5, y: y + 0.5 })
      }
    }
    g.last = mouse
  }
  paint()
}
function finish(cancel = false) {
  const g = gesture
  if (!g) return
  if (!cancel && marquee)
    for (const e of bp.entities || []) if (overlaps(rect(e), marquee)) selection.add(e)
  if (g.move && g.done && !cancel && !invalid) {
    autoFit = false
    checkpoint()
    ;[...g.move].forEach((e, i) => (e.position = preview[i].position))
  }
  if (g.move && invalid && !cancel) toast('Space occupied')
  gesture = null
  preview = []
  marquee = null
  invalid = false
  hover = null
  canvas.style.cursor = tool === 'hand' ? 'grab' : tool === 'select' ? 'default' : 'crosshair'
  if (g.done) changed()
  else {
    inspect()
    paint()
  }
}
function release(e) {
  touches.delete(e.pointerId)
  if (!touches.size) pinch = null
  if (gesture?.id !== e.pointerId) return
  const cancel = e.type !== 'pointerup'
  if (!cancel && gesture.tap) stroke(gesture.start)
  finish(cancel)
}
canvas.onpointerup = canvas.onpointercancel = canvas.onlostpointercapture = release
canvas.onpointerleave = () => {
  if (!gesture) {
    hover = mouse = null
    preview = []
    paint()
  }
}
canvas.ondblclick = (e) => {
  const t = hit(coords(e))
  if (tool === 'select' && t && hasRecipe(t.name)) recipeDialog(t, false)
}
for (const b of all('[data-tool]')) b.onclick = () => mode(b.dataset.tool)
$('#rotate').onclick = rotate
$('#fit').onclick = fit
for (const key of ['grid', 'alt'])
  $('#' + key).onclick = () => {
    view[key] = !view[key]
    $('#' + key).setAttribute('aria-pressed', String(view[key]))
    paint()
  }
$('#bill').onclick = () => {
  filter = null
  selection.clear()
  showList = !showList
  inspect()
  paint()
}
window.onkeydown = (e) => {
  if (dialog.open || !root) return
  if (e.target.matches('input,textarea,select')) {
    if (e.key === 'Escape') {
      if (e.target.id === 'query') {
        e.target.value = ''
        palette()
        showPalette(false)
      }
      if (e.target.form?.id === 'editGoal') {
        e.target.value = preferences.goals?.[page] || ''
        $('#problem').hidden = true
      }
      canvas.focus()
    }
    return
  }
  const k = e.key.toLowerCase(),
    mod = e.ctrlKey || e.metaKey
  if (k === 'escape') {
    finish(true)
    mode('select')
    $('#pages').hidden = true
    showPalette(false)
    return
  }
  if (gesture) return
  if (mod) {
    if (!['a', 'z', 'y', 'd', 's'].includes(k)) return
    e.preventDefault()
    if (k === 'z' || k === 'y') $('#' + (k === 'y' || e.shiftKey ? 'redo' : 'undo')).click()
    if (k === 'd') duplicate()
    if (k === 's') {
      if (save()) toast('Saved locally')
    }
    if (k === 'a') {
      mode('select')
      for (const t of bp.entities || []) selection.add(t)
      inspect()
      paint()
    }
    return
  }
  if (k === ' ') {
    space = true
    e.preventDefault()
    return
  }
  if (k === '/' || k === '?') e.preventDefault()
  if (k === '/') {
    showPalette(true)
    $('#query').focus()
    return
  }
  if (k === 'q') {
    if (hover) sample(hover)
    else mode(brush ? 'select' : 'pick')
    return
  }
  if (k === 't') toggleEnd()
  if (k === 'delete' || k === 'backspace') removeSelected()
  const actions = { v: 'select', h: 'hand', e: 'erase' }
  if (Object.hasOwn(actions, k)) mode(actions[k])
  if (k === '+' || k === '-' || k === '=') return zoom(view.scale * (k === '-' ? 0.8 : 1.25))
  const buttons = {
    r: 'rotate',
    g: 'grid',
    b: 'bill',
    f: 'fit',
    alt: 'alt',
    '?': 'help',
  }
  if (Object.hasOwn(buttons, k) && !e.repeat) {
    e.preventDefault()
    $('#' + buttons[k]).click()
  }
}
window.onkeyup = (e) => {
  if (e.key === ' ') space = false
}
window.onblur = () => {
  touches.clear()
  pinch = null
  space = false
  finish(true)
}
resize()
const params = new URLSearchParams(location.search)
function resume() {
  try {
    index = JSON.parse(localStorage.getItem(storage + 'index') || '{}')
    const last = localStorage.getItem(storage + 'last')
    if (last && !params.has('plan') && !params.has('goal')) {
      const saved = JSON.parse(localStorage.getItem(storage + last))
      if (
        shouldResume(last, saved?.root) ||
        (saved?.root && saved.preferences?.goals?.[saved.page])
      )
        openDoc(saved.root, last, saved.page, saved.preferences)
    }
  } catch {
    // The start screen still works when browser storage is blocked.
  }
}
async function openLinkedPlan() {
  const key = params.get('plan')
  if (!key) {
    const goal = parseGoal(params.get('goal') || '')
    if (goal) {
      startGoal(goal)
      history.replaceState(null, '', location.pathname)
    }
    return
  }
  const initial = root
  const localFile = window.updates && /^[\w-]+$/.test(key)
  const sample = key === 'Green-circuits' || localFile ? { name: key } : library.find((f) => f.name === key)
  if (!sample) return toast('Blueprint unavailable')
  loadingPlan = true
  $('#quickCopy').disabled = true
  try {
    const plan = await example(sample)
    if (root !== initial || back.length || gesture || dialog.open) return
    const start = Number(params.get('page') || 1) - 1
    const serialized = JSON.stringify(plan)
    let match,
      settings = {}
    for (const id of Object.keys(index)) {
      if (
        !index[id].name ||
        index[id].name !== (plan.blueprint_book?.label || plan.blueprint?.label)
      )
        continue
      const data = id === docId ? root : JSON.parse(localStorage.getItem(storage + id))?.root
      if (JSON.stringify(data) === serialized) {
        match = id
        settings =
          id === docId
            ? preferences
            : JSON.parse(localStorage.getItem(storage + id))?.preferences || {}
        break
      }
    }
    openExample(sample, plan, match, Number.isInteger(start) ? start : 0, settings)
    history.replaceState(null, '', location.pathname)
  } catch (e) {
    toast(e.message)
  } finally {
    loadingPlan = false
    updateCopy()
  }
}
queueMicrotask(() => {
  resume()
  openLinkedPlan().finally(() => {
    $('#startActions').hidden = false
  })
})
