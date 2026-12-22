import { production, evaluate, isMine } from './rates.mjs'
import { imageURL } from './art.mjs'

const number = new Intl.NumberFormat('en-US', { maximumFractionDigits: 3 })
const fmt = (n) => number.format(n)
const panel = document.querySelector('#calculator')
const el = (selector) => panel.querySelector(selector)
const row = ([name, value, unit]) =>
  '<div class="rate-row"><span>' +
  name +
  '</span><b>' +
  fmt(value) +
  (unit.startsWith('/') || unit === '%' ? '' : ' ') +
  unit +
  '</b></div>'

// Only the local draft stores these inputs. The blueprint data is left untouched.
export function showRates({ root, bp, page, preferences, save, copyBook, togglePatch }) {
  const twins = root.blueprint_book?.blueprints?.some(
    (p) => p.blueprint?.label === 'PAIR | green to red',
  )
  const key = twins ? 'pair' : 'page' + page
  const prefs = (preferences[key] ??= {})
  const model = production(root, bp, prefs)
  const rerender = () => showRates({ root, bp, page, preferences, save, copyBook, togglePatch })
  const scroll = panel.scrollTop
  const book = root.blueprint_book
    ? '<button class="outline wide" id="copyBook">Copy entire book</button>'
    : ''
  if (!model) {
    panel.innerHTML =
      '<h3>Production</h3><p>Open a workshop build to see its inputs and output rates.</p>' + book
    if (book) el('#copyBook').onclick = copyBook
    return
  }
  const { fields, item, icon, scope, crude } = model
  const mine = isMine(bp)
  const inputs = (prefs.values ??= [])
  const description = mine
    ? 'Match the yellow tile to the bottom center of the top-left drill. Power the pole below the west exit.'
    : bp.description
  const selector = model.switchOil
    ? '<div class="rate-switch"><button id="plastic" aria-pressed="' +
      !crude +
      '">Plastic</button><button id="crude" aria-pressed="' +
      !!crude +
      '">Crude oil</button></div>'
    : ''
  const supportsField = model.switchOil && crude
  panel.innerHTML =
    '<div class="rate-title"><img src="' +
    imageURL(icon) +
    '" alt="" width="30" height="30"><b>' +
    item +
    '</b></div>' +
    (scope ? '<div class="rate-scope">' + scope + ' combined</div>' : '') +
    '<output id="result" aria-live="polite"></output><div id="rateDetails"></div>' +
    '<h3>' +
    (model.drills != null ? 'Mining' : 'Inputs per second') +
    '</h3>' +
    selector +
    fields
      .map(
        ([label, initial], i) =>
          '<label class="feed">' +
          label +
          '<input type="number" min="0" ' +
          (label === 'Active drills' ? 'max="' + initial + '" step="1"' : 'step="any"') +
          ' inputmode="decimal" value="' +
          (Number.isFinite(inputs[i]) ? inputs[i] : initial) +
          '"></label>',
      )
      .join('') +
    '<div class="presets">' +
    (supportsField ? '<button id="field">37.8 crude/s</button>' : '') +
    '<button id="resetRate">' +
    (model.key === 'oil' || model.drills != null ? 'Reset' : 'Full supply') +
    '</button></div>' +
    '<p id="formula"></p>' +
    (mine
      ? '<button id="patch" class="outline wide" aria-pressed="' +
        (preferences.patch !== false) +
        '">Estimated patch</button>'
      : '') +
    (description ? '<h3>Hookup</h3><p id="hookup"></p>' : '') +
    (twins ? '<div id="perSide"></div>' : '') +
    book
  if (description) el('#hookup').textContent = description
  if (book) el('#copyBook').onclick = copyBook
  if (mine)
    el('#patch').onclick = () => {
      preferences.patch = preferences.patch === false
      el('#patch').setAttribute('aria-pressed', String(preferences.patch))
      togglePatch()
      save()
    }
  const notes = {
    mine:
      '0.5/s per drill at 90 kW. ' +
      (model.exits === 2
        ? 'Both exits share one red belt. A single open exit can carry 30/s.'
        : model.exits
          ? 'One red belt carries 30/s.'
          : 'Assumes standard ore.'),
    oil: 'Basic oil yields 0.45 gas per crude. Sulfur gets first use of gas here. Leave water at zero for plastic only.',
    green: '1 iron and 1.5 copper plates per green circuit.',
    science: 'Each pack needs 1.5 red circuits, 0.5 sulfur and one engine.',
    'science-pair': 'Combined feed for the red circuit and blue science floors. Uses basic oil.',
    red:
      (scope ? '5 copper, 2 iron and 2 plastic per red. ' : '') +
      (crude
        ? 'Basic oil, all gas to plastic. Assumes enough refineries, plants and coal.'
        : fields.some(([s]) => s === 'Water')
          ? 'Reserves gas for 1 sulfur per 4 red circuits.'
          : ''),
  }
  el('#formula').textContent =
    (notes[model.key] || '') + ' ' + (model.key === 'mine' ? '' : 'Recipe limits, no modules.')
  const controls = [...panel.querySelectorAll('input')]
  function refresh() {
    const { rate, limit, details } = evaluate(
      model,
      controls.map((c) => c.value),
    )
    el('#result').innerHTML =
      '<strong>' +
      fmt(rate * 60) +
      '</strong><span> / min</span><div>' +
      fmt(rate) +
      '/s &nbsp; · &nbsp; ' +
      (limit === 'Machines' || limit === 'Drill speed'
        ? 'At capacity'
        : 'Limited by ' + limit.toLowerCase()) +
      '</div>'
    el('#rateDetails').innerHTML = details.map(row).join('')
    if (twins)
      el('#perSide').innerHTML = [
        ['W1, W6 · copper', rate, '/s each'],
        ['W2, W5 · iron', rate, '/s each'],
        ['W3, W4 · copper', 1.5 * rate, '/s each'],
        ['N, S · plastic', rate, '/s each'],
      ]
        .map(row)
        .join('')
  }
  controls.forEach((c, i) => {
    c.oninput = () => {
      if (c.max !== '' && Number(c.value) > Number(c.max)) c.value = c.max
      inputs[i] = Math.max(0, Number(c.value) || 0)
      refresh()
      save()
    }
    c.onchange = () => {
      c.value = inputs[i] ?? fields[i][1]
    }
  })
  function reset(crudeMode, useField = false) {
    prefs.crude = crudeMode
    prefs.values = useField || crudeMode !== crude ? [inputs[0], inputs[1], crudeMode ? 37.8 : null] : []
    rerender()
    save()
  }
  el('#resetRate').onclick = () => reset(crude)
  if (model.switchOil) {
    el('#plastic').onclick = () => crude && reset(false)
    el('#crude').onclick = () => !crude && reset(true, true)
    if (el('#field')) el('#field').onclick = () => reset(true, true)
  }
  refresh()
  panel.scrollTop = scroll
}
