import { planGoal, parseGoal } from './goals.mjs'
import { isBrickFloor, label } from './core.mjs'
import { glyph } from './icons.mjs'
import { production, evaluate, isMine } from './rates.mjs'
import { itemIcon } from './art.mjs'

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

const friendly = new Map(
  Object.entries({
    'advanced-circuit': 'Red chips',
    'electronic-circuit': 'Green chips',
    'processing-unit': 'Blue chips',
    'plastic-bar': 'Plastic bars',
    'assembling-machine-2': 'Assembler 2',
    'engine-unit': 'Engines',
    'chemical-science-pack': 'Blue science',
    'iron-gear-wheel': 'Iron gears',
    'copper-plate': 'Copper plates',
    'iron-plate': 'Iron plates',
  }),
)
const title = (id) => friendly.get(id) || label(id)

function showGoal(plan, bp, place, generate, clear) {
  const { machine, inputs, amount, unit, capacity, placed, needed, item, recipe, each, extra } =
    plan
  const complete = capacity + 1e-9 >= amount
  const mixed = Math.abs(placed * each - capacity) > 1e-7
  const canBuild =
    plan.inline && !bp.entities?.length && !bp.tiles?.length && !bp.description && !bp.wires?.length
  const machineLabel = title(machine)
  const count = mixed ? '+' + fmt(extra) : fmt(placed) + ' / ' + fmt(needed)
  const assumption =
    machine === 'electric-mining-drill'
      ? 'All drills on this ore'
      : machine === 'electric-furnace'
        ? 'All furnaces on this recipe'
        : 'Base speed, full supply'
  panel.innerHTML = `
    <div class="capacity">
      <div class="line">${itemIcon(item, 25)}<span>Capacity</span><b>${fmt(capacity)}/${unit}</b></div>
      <progress max="${amount}" value="${Math.min(amount, capacity)}" aria-label="Goal progress" class="${complete ? 'met' : ''}"></progress>
    </div>
    ${
      inputs.length
        ? `<h3>Inputs <span>/${unit}</span></h3>${inputs
            .map(
              ({ item, rate }) =>
                `<div class="rate-row">${itemIcon(item, 24)}<span>${title(item)}</span><b>${fmt(rate)}</b></div>`,
            )
            .join('')}`
        : ''
    }
    <h3>Machines</h3>
    <button id="stamp" class="rate-row" title="Place ${machineLabel} · ${title(item)}">
      ${itemIcon(machine, 26)}<span>${machineLabel}</span><b>${count}</b>${glyph('plus', 15)}
    </button>
    ${canBuild ? '<button id="generate" class="primary wide">Build line</button>' : ''}
    <div class="goal-foot"><small>${assumption}</small><button id="clearGoal">Clear goal</button></div>`
  el('#stamp').onclick = () => place({ name: machine, direction: 0, ...(recipe ? { recipe } : {}) })
  if (canBuild) el('#generate').onclick = generate
  el('#clearGoal').onclick = clear
}

// Only the local draft stores these inputs. The blueprint data is left untouched.
export function showRates({
  root,
  bp,
  page,
  preferences,
  save,
  togglePatch,
  place,
  generate,
  clear,
}) {
  const target = planGoal(parseGoal(preferences.goals?.[page] || ''), bp)
  if (target) return showGoal(target, bp, place, generate, clear)
  const twins = root.blueprint_book?.blueprints?.some(
    (p) => p.blueprint?.label === 'PAIR | green to red',
  )
  const four =
    root.blueprint_book?.blueprints?.length === 3 &&
    root.blueprint_book.blueprints.some((p) => p.blueprint?.label === 'Site | Twin science')
  const brick = bp.label === 'Site | Stone to brick' || isBrickFloor(bp)
  const key = four ? 'four' : twins ? 'pair' : brick ? 'brick' : 'page' + page
  const prefs = (preferences[key] ??= {})
  const model = production(root, bp, prefs)
  const rerender = () =>
    showRates({ root, bp, page, preferences, save, togglePatch, place, generate, clear })
  const scroll = panel.scrollTop
  if (!model) {
    panel.innerHTML = '<p>Enter a rate and item, like 50 red chips/min.</p>'
    return
  }
  const { fields, item, icon, scope, crude } = model
  const mine = isMine(bp)
  const research = model.key === 'research'
  const inputs = (prefs.values ??= [])
  const description =
    research && bp.label === 'Research | 165 labs'
      ? 'W5 · Blue + military (separate lanes)\nW6 · Green + red (separate lanes)'
      : mine
        ? 'Match the yellow tile to the bottom center of the top-left drill. Power the pole below the west exit.'
        : bp.description
  const selector = four
    ? '<div class="rate-switch">' +
      [
        ['bus', 'Bus'],
        ['basic', 'Basic oil'],
        ['cracking', 'Cracking'],
      ]
        .map(
          ([mode, name]) =>
            `<button data-oil="${mode}" aria-pressed="${mode === model.mode}">${name}</button>`,
        )
        .join('') +
      '</div>'
    : model.switchOil
      ? '<div class="rate-switch"><button id="plastic" aria-pressed="' +
        !crude +
        '">Plastic</button><button id="crude" aria-pressed="' +
        !!crude +
        '">Crude oil</button></div>'
      : ''
  const supportsField = model.switchOil && crude
  panel.innerHTML =
    '<div class="rate-title">' +
    itemIcon(icon, 30) +
    '<b>' +
    item +
    '</b></div>' +
    (scope ? '<div class="rate-scope">' + scope + ' combined</div>' : '') +
    '<output id="result" aria-live="polite"></output><div id="rateDetails"></div>' +
    (four && description ? '<p id="hookup"></p>' : '') +
    '<h3>' +
    (research ? 'Research' : model.drills != null ? 'Mining' : 'Inputs per second') +
    '</h3>' +
    selector +
    fields
      .map(
        ([label, initial], i) =>
          '<label class="feed">' +
          label +
          '<input type="number" min="' +
          (research && i === 0 ? 1 : 0) +
          '" ' +
          (label === 'Active drills' ? 'max="' + initial + '" step="1"' : 'step="any"') +
          ' inputmode="decimal" value="' +
          (Number.isFinite(inputs[i]) ? inputs[i] : initial) +
          '"></label>',
      )
      .join('') +
    '<div class="presets">' +
    (supportsField ? '<button id="field">37.8 crude/s</button>' : '') +
    (brick ? '<button id="quarry">32 drills</button>' : '') +
    '<button id="resetRate">' +
    (research ||
    (four && model.mode !== 'bus') ||
    model.key === 'plastic' ||
    model.key === 'oil' ||
    model.drills != null
      ? 'Reset'
      : 'Full supply') +
    '</button></div>' +
    '<p id="formula"></p>' +
    (mine
      ? '<button id="patch" class="outline wide" aria-pressed="' +
        (preferences.patch !== false) +
        '">Estimated patch</button>'
      : '') +
    (!four && description ? '<h3>Hookup</h3><p id="hookup"></p>' : '') +
    (twins ? '<div id="perSide"></div>' : '')
  if (description) el('#hookup').textContent = description
  if (mine)
    el('#patch').onclick = () => {
      preferences.patch = preferences.patch === false
      el('#patch').setAttribute('aria-pressed', String(preferences.patch))
      togglePatch()
      save()
    }
  for (const option of panel.querySelectorAll('[data-oil]')) {
    option.onclick = () => {
      prefs.oilMode = option.dataset.oil
      rerender()
      save()
    }
  }
  const notes = {
    four:
      model.mode === 'bus'
        ? 'One set uses all four colors. Allow 16 MW for both buildings.'
        : 'Oil estimate for red chips and sulfur. Assumes all gas goes to science.',
    research: '',
    brick: 'Two stone per brick. Mine exits share 30 stone/s. Twin science uses 450 bricks/min.',
    steel: 'Each plate uses 5 iron and 0.18 coal. Twin science takes 112.5 steel/min.',
    plastic: 'Basic oil. All gas goes to plastic.',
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
    (notes[model.key] || '') +
    (mine || research || model.key === 'plastic' ? '' : ' Recipe limits, no modules.')
  el('#formula').hidden = !el('#formula').textContent
  const controls = [...panel.querySelectorAll('input')]
  function refresh() {
    const { rate, limit, details } = evaluate(
      model,
      controls.map((c) => c.value),
    )
    el('#result').innerHTML =
      '<strong>' +
      fmt(rate * 60) +
      '</strong><span> / min' +
      (research || four ? ' each' : '') +
      '</span><div>' +
      fmt(rate) +
      '/s &nbsp; · &nbsp; ' +
      (limit === 'Machines' || limit === 'Drill speed' || limit === 'Labs'
        ? 'At capacity'
        : 'Limited by ' + limit.toLowerCase()) +
      '</div>'
    el('#rateDetails').innerHTML = details
      .filter(([name]) => !(name === 'Lab capacity' && limit === 'Labs'))
      .map(row)
      .join('')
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
      inputs[i] = Math.max(Number(c.min), Number(c.value) || 0)
      refresh()
      save()
    }
    c.onchange = () => {
      c.value = inputs[i] ?? fields[i][1]
    }
  })
  function reset(crudeMode, useField = false) {
    prefs.crude = crudeMode
    prefs.values =
      useField || crudeMode !== crude ? [inputs[0], inputs[1], crudeMode ? 37.8 : null] : []
    rerender()
    save()
  }
  el('#resetRate').onclick = () => reset(crude)
  if (brick)
    el('#quarry').onclick = () => {
      // 32 electric drills at base speed. Only older brick floors require coal.
      const stone = 32 * 0.5
      prefs.values = fields.length === 1 ? [stone] : [stone, (stone / 2) * 0.036]
      rerender()
      save()
    }
  if (model.switchOil) {
    el('#plastic').onclick = () => crude && reset(false)
    el('#crude').onclick = () => !crude && reset(true, true)
    if (el('#field')) el('#field').onclick = () => reset(true, true)
  }
  refresh()
  panel.scrollTop = scroll
}
