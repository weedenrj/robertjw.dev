import { goalText } from './goals.mjs'
import { glyph } from './icons.mjs'
import { pageProduction, isMine, formatRate as fmt, itemTitle as title } from './rates.mjs'
import { itemIcon } from './art.mjs'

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

// Match calculator fields to game items for icons and the port highlight on the canvas.
const fieldItems = new Map(
  Object.entries({
    Stone: 'stone',
    Coal: 'coal',
    'Iron plates': 'iron-plate',
    'Copper plates': 'copper-plate',
    'Steel plates': 'steel-plate',
    'Stone bricks': 'stone-brick',
    'Green chips': 'electronic-circuit',
    'Green circuits': 'electronic-circuit',
    'Red chips': 'advanced-circuit',
    'Red circuits': 'advanced-circuit',
    'Copper cable': 'copper-cable',
    'Plastic bars': 'plastic-bar',
    Sulfur: 'sulfur',
    'Crude oil': 'crude-oil',
    Water: 'water',
  }),
)
const plain = (label) => label.replace(/ \(.*\)$/, '')
const status = (tone, title, note = '') =>
  '<div class="status" data-tone="' +
  tone +
  '">' +
  glyph(tone === 'short' ? 'alert' : 'check', 17) +
  '<div><b>' +
  title +
  '</b>' +
  (note ? '<small>' + note + '</small>' : '') +
  '</div></div>'

// Pointing at an input marks its ports. Otherwise the current bottleneck stays marked.
function watchPorts(spotlight, rest) {
  for (const line of panel.querySelectorAll('[data-item]')) {
    line.onpointerenter = line.onfocus = () => spotlight(line.dataset.item)
    line.onpointerleave = line.onblur = () => spotlight(rest())
    for (const input of line.querySelectorAll('input')) {
      input.onfocus = line.onfocus
      input.onblur = line.onblur
    }
  }
}

const changeTarget = `<button id="changeTarget" title="Edit target" aria-label="Edit target">${glyph('pen', 16)}</button>`

function comparison({ amount, unit }, value) {
  const complete = value + 1e-9 >= amount
  const text = complete ? 'Target met' : fmt(amount - value) + '/' + unit + ' short'
  const html = `<strong>${fmt(value)}</strong><span> of ${fmt(amount)} / ${unit}</span>
    <progress max="${amount}" value="${Math.min(amount, value)}" aria-label="Target progress" class="${complete ? 'met' : ''}"></progress>`
  const label = fmt(value) + ' of ' + fmt(amount) + '/' + unit
  return { complete, text, html, label, tone: complete ? 'ok' : 'short' }
}

function stamp(plan) {
  const { machine, item, placed, each, capacity, needed, extra } = plan
  const mixed = Math.abs(placed * each - capacity) > 1e-7
  const count = mixed ? '+' + fmt(extra) : fmt(placed) + ' / ' + fmt(needed)
  return `<h3>Machines</h3>
    <button id="stamp" class="rate-row" title="Place ${title(machine)} · ${title(item)}">
      ${itemIcon(machine, 26)}<span>${title(machine)}</span><b>${count}</b>${glyph('plus', 15)}
    </button>`
}

function placement({ machine, recipe }, place) {
  return () => place({ name: machine, direction: 0, ...(recipe ? { recipe } : {}) })
}

function showGoal({ target: plan, summary }, bp, place, generate, report, spotlight) {
  const { machine, inputs, amount, unit, capacity, placed, item, extra } = plan
  const progress = comparison(plan, capacity)
  const canBuild =
    plan.inline && !bp.entities?.length && !bp.tiles?.length && !bp.description && !bp.wires?.length
  const machineLabel = title(machine)
  const assumption =
    machine === 'electric-mining-drill'
      ? 'Counts all drills on this ore.'
      : machine === 'electric-furnace'
        ? 'Counts all furnaces on this recipe.'
        : 'Base speed with full supply.'
  const missing = extra + ' × ' + machineLabel
  panel.innerHTML = `
    <div class="rate-title">${itemIcon(item, 30)}<b>${summary.item}</b>${changeTarget}</div>
    <output id="result">${progress.html}</output>
    ${progress.complete ? status('ok', 'Target met at full supply') : status('short', (placed ? 'Add ' : 'Needs ') + missing, placed ? 'to reach ' + fmt(amount) + '/' + unit : '')}
    ${stamp(plan)}
    ${canBuild ? '<button id="generate" class="outline wide">Build line</button>' : ''}
    ${
      inputs.length
        ? `<h3>Inputs needed <span>per ${unit === 's' ? 'second' : 'minute'}</span></h3>${inputs
            .map(
              ({ item, rate }) =>
                `<div class="rate-row" data-item="${item}">${itemIcon(item, 24)}<span>${title(item)}</span><b>${fmt(rate)}</b></div>`,
            )
            .join('')}`
        : ''
    }
    <p>${assumption} No modules.</p>`
  const start = placement(plan, place)
  el('#stamp').onclick = start
  if (canBuild) el('#generate').onclick = generate
  watchPorts(spotlight, () => null)
  spotlight(null)
  report({
    item,
    value: progress.label,
    text: progress.complete ? 'Target met at full supply' : 'Needs ' + missing,
    tone: progress.tone,
    goal: { text: goalText(plan), missing, machineLabel, start },
    build: canBuild ? generate : null,
  })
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
  report,
  spotlight,
}) {
  const output = pageProduction(root, bp, page, preferences)
  const { model, key, target } = output
  if (target && !model) return showGoal(output, bp, place, generate, report, spotlight)
  const rerender = () =>
    showRates({ root, bp, page, preferences, save, togglePatch, place, generate, report, spotlight })
  const scroll = panel.scrollTop
  if (!model) {
    panel.innerHTML =
      '<p>Choose Set target in the blueprint menu to plan a line. Recognized recipes show production estimates here.</p>'
    spotlight(null)
    report(null)
    return
  }
  const { fields, scope, crude } = model
  const { item, icon } = output.summary
  const twins = key === 'pair'
  const four = key === 'four'
  const brick = key === 'brick'
  const prefs = (preferences[key] ??= {})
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
  // Research and mining fields carry their own units.
  const perSecond = !research && model.drills == null
  const resetLabel =
    research ||
    (four && model.mode !== 'bus') ||
    model.key === 'plastic' ||
    model.key === 'oil' ||
    model.drills != null
      ? 'Reset'
      : 'Full supply'
  panel.innerHTML =
    '<div class="rate-title">' +
    itemIcon(icon, 30) +
    '<b>' +
    item +
    '</b>' +
    (target ? changeTarget : '') +
    (scope ? '<small>' + scope + ' combined</small>' : '') +
    '</div>' +
    '<output id="result" aria-live="polite"></output><div id="limit"></div>' +
    (target?.placed && !scope && !four ? stamp(target) : '') +
    (four && description ? '<p id="hookup"></p>' : '') +
    '<h3>' +
    (research ? 'Research' : model.drills != null ? 'Mining' : 'Inputs') +
    '<button id="resetRate">' +
    resetLabel +
    '</button></h3>' +
    selector +
    fields
      .map(([label, initial], i) => {
        const id = fieldItems.get(plain(label))
        return (
          '<div class="feed"' +
          (id ? ' data-item="' + id + '"' : '') +
          '><label>' +
          (id ? itemIcon(id, 24) : '') +
          '<span>' +
          label +
          '</span><span class="amount"><input type="number" min="' +
          (research && i === 0 ? 1 : 0) +
          '" ' +
          (label === 'Active drills' ? 'max="' + initial + '" step="1"' : 'step="any"') +
          ' inputmode="decimal" value="' +
          output.values[i] +
          '">' +
          (perSecond ? '<small>/s</small>' : '') +
          '</span></label><div class="need" hidden><progress max="1"></progress><small></small></div></div>'
        )
      })
      .join('') +
    (supportsField || brick
      ? '<div class="presets"><span>Try</span>' +
        (supportsField ? '<button id="field">37.8 crude/s</button>' : '') +
        (brick ? '<button id="quarry">32 drills</button>' : '') +
        '</div>'
      : '') +
    (mine
      ? '<button id="patch" class="outline wide" aria-pressed="' +
        (preferences.patch !== false) +
        '">Estimated patch</button>'
      : '') +
    (!four && description ? '<h3>Hookup</h3><p id="hookup"></p>' : '') +
    (twins ? '<div id="perSide"></div>' : '') +
    '<h3>Details</h3><div id="rateDetails"></div><p id="formula"></p>'
  if (el('#stamp')) el('#stamp').onclick = placement(target, place)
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
  const controls = [...panel.querySelectorAll('.feed input')]
  const seconds = target?.unit === 's' ? 1 : 60
  const required = target ? target.amount / seconds : model.cap
  let bottleneck = null
  function refresh({ rate, value, limit, details, summary, values }) {
    const builtIn = ['Machines', 'Drill speed', 'Labs'].includes(limit)
    // Some limits name a stage downstream of the input that starves it.
    const cause = { 'Pack supply': 'Slowest pack/min', 'Gas after sulfur': 'Crude oil' }[limit]
    const tight = builtIn ? -1 : fields.findIndex(([name]) => name === (cause || limit))
    const eps = 1e-6
    const short = (model.costs || []).filter(
      (cost, i) => Number(values[i]) + eps < required * cost,
    ).length
    const progress = target && comparison(target, value)
    el('#result').innerHTML = progress
      ? progress.html
      : `<strong>${fmt(value)}</strong><span> / min${output.each}</span><em>${fmt(rate)}/s</em>` +
        (model.cap
          ? `<progress max="${model.cap}" value="${Math.min(rate, model.cap)}" class="${builtIn ? 'met' : ''}" aria-label="Share of full speed"></progress>`
          : '')
    let note = ''
    if (target && model.costs && !builtIn && required > model.cap + eps) {
      note = 'Capacity is ' + fmt(model.cap * seconds) + '/' + target.unit
    } else if (tight >= 0 && model.costs && short) {
      const full = target ? fmt(target.amount) + '/' + target.unit : fmt(model.cap * 60) + '/min'
      const more = required * model.costs[tight] - Number(values[tight])
      note =
        short > 1
          ? short + ' inputs are too low for ' + full
          : 'Add ' + fmt(more) + '/s to reach ' + full
    }
    const idle = model.cap === 0
    if (idle) note = 'A machine in this recipe chain is missing'
    const text = idle
      ? 'No output yet'
      : builtIn
        ? 'At capacity'
        : 'Bottleneck: ' + plain(limit).toLowerCase()
    const tone = builtIn && !idle ? 'ok' : 'short'
    el('#limit').innerHTML = progress
      ? status(progress.tone, progress.text, [text, note].filter(Boolean).join(' · '))
      : status(tone, text, note)
    panel.querySelectorAll('.feed').forEach((feed, i) => {
      feed.classList.toggle('tight', i === tight)
      const need = feed.querySelector('.need')
      need.hidden = !model.costs
      if (!model.costs) return
      const goal = required * model.costs[i],
        value = Math.max(0, Number(values[i]) || 0)
      const low = value + eps < goal
      const bar = need.querySelector('progress')
      bar.value = goal ? Math.min(1, value / goal) : 1
      bar.className = low ? '' : 'met'
      bar.setAttribute('aria-label', fields[i][0] + ' supply')
      need.querySelector('small').textContent = low
        ? (target ? 'Target needs ' : 'Full speed needs ') + fmt(goal) + '/s'
        : 'Uses ' + fmt(rate * model.costs[i]) + '/s'
    })
    el('#resetRate').hidden = values.every((v, i) => Number(v) === fields[i][1])
    bottleneck = fieldItems.get(plain(fields[tight]?.[0] || '')) || null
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
    const active = document.activeElement?.closest?.('#calculator [data-item]')
    spotlight(active?.dataset.item || bottleneck)
    report({
      item: icon,
      value: progress?.label ?? summary.out,
      text: progress?.text ?? text,
      tone: progress?.tone ?? tone,
    })
  }
  watchPorts(spotlight, () => bottleneck)
  controls.forEach((c, i) => {
    c.oninput = () => {
      if (c.max !== '' && Number(c.value) > Number(c.max)) c.value = c.max
      inputs[i] = Math.max(Number(c.min), Number(c.value) || 0)
      refresh(output.calculate(controls.map((control) => control.value)))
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
  refresh(output)
  panel.scrollTop = scroll
}
