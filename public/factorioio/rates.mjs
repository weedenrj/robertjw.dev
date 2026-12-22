// Unmoduled recipe limits for saved layouts. No simulation of inserter or lane timing.
import { isBrickFloor, label, pages } from './core.mjs'
import { parseGoal, planGoal } from './goals.mjs'

const green = 'electronic-circuit'
const red = 'advanced-circuit'
const blue = 'chemical-science-pack'
const cable = 'copper-cable'
const oil = 'basic-oil-processing'
const plastic = 'plastic-bar'
const drill = 'electric-mining-drill'
const speeds = new Map([
  ['assembling-machine-1', 0.5],
  ['assembling-machine-2', 0.75],
  ['assembling-machine-3', 1.25],
  ['oil-refinery', 1],
  ['chemical-plant', 1],
])

function machines(prints) {
  const total = new Map()
  for (const p of prints)
    for (const e of p.entities || []) {
      const key = e.name === drill ? drill : e.recipe
      if (key) total.set(key, (total.get(key) || 0) + (key === drill ? 1 : speeds.get(e.name) || 0))
    }
  return (key) => total.get(key) || 0
}
export function isMine(bp) {
  return ['Coal | West | Two outputs', 'Coal | West | One red belt'].includes(bp.label)
}
export function production(root, bp, settings = {}) {
  const count = machines([bp])
  const field = (label, cost) => [label, cost]
  const min = Math.min
  const labs = bp.entities?.filter((e) => e.name === 'lab').length || 0
  if (labs || bp.label === 'Research | 165 labs') {
    const factory = bp.label === 'Research | 165 labs'
    const laneLimit = factory ? 15 : Infinity
    return {
      key: 'research',
      item: labs + ' labs',
      icon: 'lab',
      labs,
      fields: [
        ['Seconds per unit', 30],
        ['Lab speed bonus %', 0],
        ['Slowest pack/min', factory ? 900 : labs * 2],
      ],
      calculate: ([seconds, speed, supply]) => {
        const capacity = (labs * (1 + speed / 100)) / Math.max(1, seconds)
        const rate = min(capacity, supply / 60, laneLimit)
        return {
          rate,
          limit: rate === capacity ? 'Labs' : rate === laneLimit ? 'Belt lane' : 'Pack supply',
          details: [
            ['Lab capacity', capacity * 60, '/min'],
            ['Labs at full load', labs * 0.06, 'MW'],
          ],
        }
      },
    }
  }
  if (count(drill) || isMine(bp)) {
    const exits = isMine(bp) ? (bp.label.includes('Two') ? 2 : 1) : 0
    const drills = count(drill),
      cap = drills * 0.5
    return {
      key: 'mine',
      item: isMine(bp) ? 'Coal' : 'Ore',
      icon: isMine(bp) ? 'coal' : drill,
      cap,
      drills,
      exits,
      fields: [
        ['Active drills', drills],
        ['Productivity %', 0],
      ],
      calculate: ([active, bonus]) => {
        const powered = min(Math.floor(active), drills)
        const raw = powered * 0.5 * (1 + bonus / 100)
        const rate = exits ? min(30, raw) : raw
        return {
          rate,
          limit: raw > rate ? 'Red belt' : powered < drills ? 'Active drills' : 'Drill speed',
          details: [
            ['Active power', powered * 0.09, 'MW'],
            ['Raw mining', raw, '/s'],
            ...(exits ? [[exits === 2 ? 'Per exit' : 'West belt', rate / exits, '/s']] : []),
          ],
        }
      },
    }
  }
  const book = pages(root)
  const twins = book.length === 3 && book.some((p) => p.label === 'PAIR | green to red')
  const sciencePair = bp.label === '06  Exterior | science pair' && book.length >= 6
  const m = twins ? machines(book) : sciencePair ? machines(book.slice(3, 5)) : count
  // Derive input requirements for a unit of final output from the recipe chain.
  function model(key, item, icon, cap, inputs, extra = {}) {
    const fields = inputs.map(([name, cost]) => [
      name,
      Math.ceil(cap * cost * 10000 - 1e-7) / 10000,
    ])
    return {
      key,
      item,
      icon,
      cap,
      fields,
      // Units of each input per unit of output, in field order.
      costs: inputs.map(([, cost]) => cost),
      ...extra,
      calculate: (values) => {
        const limits = inputs.map(([, cost], i) => values[i] / cost)
        const rate = min(cap, ...limits)
        const limit = rate + 1e-8 >= cap ? 'Machines' : inputs[limits.indexOf(rate)][0]
        return {
          rate,
          limit,
          details: [
            ['Capacity', cap * 60, '/min'],
            ['Utilization', cap ? (100 * rate) / cap : 0, '%'],
            ...(extra.details?.(rate) || []),
          ],
        }
      },
    }
  }
  const steelPerSet = 1.25
  const bricksPerSet = 5
  const brickFloor =
    bp.label === 'Site | Stone to brick' ? book.find(isBrickFloor) : isBrickFloor(bp) ? bp : null
  if (brickFloor || bp.label === 'Steel | Small factory') {
    const electric = brickFloor?.label === 'Brick | Electric furnaces'
    const machine = electric ? 'electric-furnace' : 'steel-furnace'
    const furnaces = (brickFloor || bp).entities?.filter((e) => e.name === machine).length || 0
    // Both furnace types run at speed 2. Steel furnaces burn 90 kW at 4 MJ per coal.
    const seconds = brickFloor ? 1.6 : 8
    const cost = brickFloor ? 2 : 5
    // Both mine exits share one upstream red belt.
    const cap = min(furnaces / seconds, 30 / cost)
    return model(
      brickFloor ? 'brick' : 'steel',
      brickFloor ? 'Stone bricks' : 'Steel plates',
      brickFloor ? 'stone-brick' : 'steel-plate',
      cap,
      [
        field(brickFloor ? 'Stone (both belts)' : 'Iron plates', cost),
        ...(electric ? [] : [field('Coal', (seconds * 90) / 4000)]),
      ],
      {
        details: (rate) => {
          const spare = rate * 60 - 90 * (brickFloor ? bricksPerSet : steelPerSet)
          return [
            [electric ? 'Electric furnaces' : 'Steel furnaces', furnaces, ''],
            // 180 kW per active furnace plus a constant 6 kW each, excluding inserters.
            ...(electric
              ? [['Furnace power', (rate * seconds * 180 + furnaces * 6) / 1000, 'MW']]
              : []),
            [spare < 0 ? 'Science shortfall' : 'After twin science', Math.abs(spare), '/min'],
          ]
        },
      },
    )
  }
  if (book.length === 3 && book.some((p) => p.label === 'Site | Twin science')) {
    // One matched set is one of each color. The engine belt is internal.
    const all = machines(book)
    const cap = min(
      all('automation-science-pack') / 5,
      all('logistic-science-pack') / 6,
      all(blue) / 12,
      all('military-science-pack') / 5,
      all('engine-unit') / 10,
      all('pipe'),
      all('iron-gear-wheel') / 1.75,
      all('inserter') * 2,
      all('transport-belt') * 4,
      all('grenade') / 4,
      all('stone-wall') * 2,
      all('firearm-magazine') * 2,
      all('piercing-rounds-magazine') / 1.5,
      30 / 15, // one red belt of iron
    )
    const inputs = [
      field('Steel plates', steelPerSet),
      field('Copper plates', 1.5),
      field('Iron plates', 15),
      field('Coal', 5),
      field('Stone bricks', bricksPerSet),
      field('Red chips', 1.5),
      field('Sulfur', 0.5),
      field('Green chips', 1),
    ]
    const mode = ['basic', 'cracking'].includes(settings.oilMode) ? settings.oilMode : 'bus'
    // 3 plastic and half a sulfur per blue cost 37.5 petroleum in total.
    const crude = 37.5 / (mode === 'basic' ? 0.45 : 0.975)
    if (mode !== 'bus') inputs.push(field('Crude oil', crude))
    const plan = model('four', 'Four science packs', blue, cap, inputs, {
      mode,
      details: (r) => [
        ['Balanced total', r * 240, '/min'],
        ...(mode === 'bus' ? [] : [['Crude for full speed', cap * crude, '/s']]),
      ],
    })
    if (mode !== 'bus') plan.fields.at(-1)[1] = 37.8
    return plan
  }
  if (m(blue) || sciencePair) {
    const cap = min(m(blue) / 12, m('engine-unit') / 10, m('iron-gear-wheel') * 2, m('pipe'))
    const metals = [field('Iron plates', 4), field('Steel plates', 1)]
    if (!sciencePair)
      return model('science', 'Blue science', blue, cap, [
        field('Red circuits', 1.5),
        field('Sulfur', 0.5),
        ...metals,
      ])
    const pairCap = min(
      cap,
      m(red) / 9,
      m(cable) / 1.5,
      (m(oil) * 9) / 37.5,
      (m(plastic) * 2) / 3,
      m('sulfur') * 4,
    )
    return model(
      'science-pair',
      'Blue science',
      blue,
      pairCap,
      [
        field('Copper plates', 3),
        field('Green circuits', 3),
        field('Crude oil', 37.5 / 0.45),
        field('Coal', 1.5),
        field('Water', 7.5),
        ...metals,
      ],
      { scope: 'Science pair' },
    )
  }
  if (m(red) || twins) {
    const integrated = twins || m(green) > 0
    const onSite = m(oil) > 0 && m(plastic) > 0
    const useOil = onSite || settings.crude === true
    const inputs = integrated
      ? [field('Copper plates', 5), field('Iron plates', 2)]
      : [field('Copper plates', 2), field('Green circuits', 2)]
    const madeHere = integrated || m(cable) > 0
    if (!madeHere) inputs.splice(0, 1, field('Copper cable', 4))
    const sulfur = onSite && m('sulfur') > 0
    const gas = 20 + (sulfur ? 3.75 : 0)
    inputs.push(useOil ? field('Crude oil', gas / 0.45) : field('Plastic bars', 2))
    if (onSite) inputs.push(field('Coal', 1))
    if (sulfur) inputs.push(field('Water', 3.75))
    const cap = min(
      m(red) / 6,
      integrated ? m(green) : Infinity,
      madeHere ? (m(cable) * 4) / (integrated ? 10 : 4) : Infinity,
      onSite ? (m(oil) * 9) / gas : Infinity,
      onSite ? m(plastic) : Infinity,
      sulfur ? m('sulfur') * 8 : Infinity,
    )
    return model('red', 'Red circuits', red, cap, inputs, {
      scope: twins ? 'Twin factories' : null,
      switchOil: !onSite,
      crude: useOil,
      details: (r) => [
        ...(integrated ? [['Green circuits', 2 * r, '/s']] : []),
        ['Plastic used', 2 * r, '/s'],
        ...(sulfur ? [['Sulfur', r * 0.25, '/s']] : []),
      ],
    })
  }
  if (m(green)) {
    const cap = min(m(green) * 2, (m(cable) * 4) / 3)
    return model('green', 'Green circuits', green, cap, [
      field('Copper plates', 1.5),
      field('Iron plates', 1),
    ])
  }
  if (m(oil) && m(plastic) && !m('sulfur')) {
    const cap = min(m(oil) * 0.9, m(plastic) * 2)
    return model(
      'plastic',
      'Plastic bars',
      plastic,
      cap,
      [field('Crude oil', 10 / 0.45), field('Coal', 0.5)],
      {
        fields: [
          ['Crude oil', 37.8],
          ['Coal', cap / 2],
        ],
        details: (r) => [
          ['Petroleum used', 10 * r, '/s'],
          ['Coal used', r / 2, '/s'],
        ],
      },
    )
  }
  if (m(oil) && m(plastic)) {
    const cap = min(m(oil) * 0.9, m(plastic) * 2)
    return {
      key: 'oil',
      item: 'Plastic bars',
      icon: plastic,
      cap,
      fields: [
        ['Crude oil', 37.8],
        ['Coal', cap / 2],
        ['Water', 0],
      ],
      calculate: ([crude, coal, water]) => {
        const gas = min(crude * 0.45, m(oil) * 9)
        const sulfur = min(m('sulfur') * 2, water / 15, gas / 15)
        const rate = min(m(plastic) * 2, coal * 2, Math.max(0, gas - 15 * sulfur) / 10)
        const limit =
          rate >= m(plastic) * 2
            ? 'Plants'
            : rate === coal * 2
              ? 'Coal'
              : sulfur
                ? 'Gas after sulfur'
                : crude * 0.45 < m(oil) * 9
                  ? 'Crude oil'
                  : 'Refineries'
        return {
          rate,
          limit,
          details: [
            ['Petroleum', gas, '/s'],
            ['Sulfur', sulfur * 60, '/min'],
            ['Plastic ceiling', cap * 60, '/min'],
          ],
        }
      },
    }
  }
  return null
}

export function evaluate(model, values = []) {
  return model.calculate(
    model.fields.map(([, fallback], i) => {
      const value = Number(values[i] ?? fallback)
      return Number.isFinite(value) ? Math.max(0, Math.min(1e9, value)) : fallback
    }),
  )
}

const number = new Intl.NumberFormat('en-US', { maximumFractionDigits: 3 })
export const formatRate = (n) => number.format(n)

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
export const itemTitle = (id) => friendly.get(id) || label(id)

const sciencePacks = new Set(['automation-science-pack', 'logistic-science-pack', blue, 'military-science-pack'])
function measuresTarget(model, target, bp) {
  if (!model || model.key === 'research') return false
  if (model.key === 'four') return sciencePacks.has(target.item)
  if (model.icon === drill) return target.machine === drill
  // A standalone line takes cable or engines directly, without the upstream machines.
  if (['green', 'science'].includes(model.key) && bp.entities.every((e) => !e.recipe || e.recipe === target.item))
    return false
  return model.icon === target.item
}

// The library and the live panel share the same goals, saved supply and units.
// Keep this read-only so previewing a page never creates or changes preferences.
export function pageProduction(root, bp, page, preferences = {}) {
  const target = planGoal(parseGoal(preferences.goals?.[page] || ''), bp)
  const entries = root.blueprint_book?.blueprints
  const four = entries?.length === 3 && entries.some((p) => p.blueprint?.label === 'Site | Twin science')
  const twins = entries?.some((p) => p.blueprint?.label === 'PAIR | green to red')
  const brick = bp.label === 'Site | Stone to brick' || isBrickFloor(bp)
  const key = four ? 'four' : twins ? 'pair' : brick ? 'brick' : 'page' + page
  const prefs = preferences[key]
  const model = production(root, bp, prefs)
  if (target && !measuresTarget(model, target, bp)) {
    const out = formatRate(target.capacity) + '/' + target.unit
    return { target, summary: { out, icon: target.item, item: itemTitle(target.item) } }
  }
  if (!model) return { summary: { out: '', icon: '', item: '' } }

  const each = model.key === 'research' || (four && !target) ? ' each' : ''
  const specific = target && (model.key === 'four' || model.icon === drill)
  const icon = specific ? target.item : model.icon
  const item = specific ? itemTitle(icon) : model.item
  const unit = target?.unit || 'min'
  const calculate = (values) => {
    const result = evaluate(model, values)
    const value = result.rate * (unit === 's' ? 1 : 60)
    const out = formatRate(value) + '/' + unit + each
    return { ...result, value, values, summary: { out, icon, item } }
  }
  const values = model.fields.map(([, initial], i) => {
    const value = prefs?.values?.[i]
    return Number.isFinite(value) ? value : initial
  })
  return { key, model, target, each, calculate, ...calculate(values) }
}

export function productionSummary(root, page = 0, preferences = {}) {
  return pageProduction(root, pages(root)[page], page, preferences).summary
}
