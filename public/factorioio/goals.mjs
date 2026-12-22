// Base recipes in Factorio 2.1. Seconds per craft, output quantity and direct inputs.
// Mining time is per resource. Fluids use game units.
const formulas = new Map([
  ['advanced-circuit', [6, 1, { 'electronic-circuit': 2, 'plastic-bar': 2, 'copper-cable': 4 }]],
  ['electronic-circuit', [0.5, 1, { 'iron-plate': 1, 'copper-cable': 3 }]],
  [
    'processing-unit',
    [10, 1, { 'electronic-circuit': 20, 'advanced-circuit': 2, 'sulfuric-acid': 5 }],
  ],
  ['chemical-science-pack', [24, 2, { 'engine-unit': 2, 'advanced-circuit': 3, sulfur: 1 }]],
  ['plastic-bar', [1, 2, { 'petroleum-gas': 20, coal: 1 }]],
  ['copper-cable', [0.5, 2, { 'copper-plate': 1 }]],
  ['iron-gear-wheel', [0.5, 1, { 'iron-plate': 2 }]],
  ['engine-unit', [10, 1, { 'steel-plate': 1, 'iron-gear-wheel': 1, pipe: 2 }]],
  ['sulfur', [1, 2, { water: 30, 'petroleum-gas': 30 }]],
  ['sulfuric-acid', [1, 50, { sulfur: 5, 'iron-plate': 1, water: 100 }]],
  ['lubricant', [1, 10, { 'heavy-oil': 10 }]],
  ['battery', [4, 1, { 'sulfuric-acid': 20, 'iron-plate': 1, 'copper-plate': 1 }]],
  ['explosives', [4, 2, { sulfur: 1, coal: 1, water: 10 }]],
  ['iron-stick', [0.5, 2, { 'iron-plate': 1 }]],
  ['electric-engine-unit', [10, 1, { 'engine-unit': 1, lubricant: 15, 'electronic-circuit': 2 }]],
  ['pipe', [0.5, 1, { 'iron-plate': 1 }]],
  ['automation-science-pack', [5, 1, { 'copper-plate': 1, 'iron-gear-wheel': 1 }]],
  ['logistic-science-pack', [6, 1, { inserter: 1, 'transport-belt': 1 }]],
  [
    'military-science-pack',
    [10, 2, { 'piercing-rounds-magazine': 1, grenade: 1, 'stone-wall': 2 }],
  ],
  [
    'production-science-pack',
    [21, 3, { 'electric-furnace': 1, 'productivity-module': 1, rail: 30 }],
  ],
  [
    'utility-science-pack',
    [21, 3, { 'low-density-structure': 3, 'processing-unit': 2, 'flying-robot-frame': 1 }],
  ],
  ['low-density-structure', [15, 1, { 'steel-plate': 2, 'copper-plate': 20, 'plastic-bar': 5 }]],
  [
    'flying-robot-frame',
    [20, 1, { 'electric-engine-unit': 1, battery: 2, 'steel-plate': 1, 'electronic-circuit': 3 }],
  ],
  ['construction-robot', [0.5, 1, { 'flying-robot-frame': 1, 'electronic-circuit': 2 }]],
  ['logistic-robot', [0.5, 1, { 'flying-robot-frame': 1, 'advanced-circuit': 2 }]],
  ['rail', [0.5, 2, { stone: 1, 'iron-stick': 1, 'steel-plate': 1 }]],
  [
    'train-stop',
    [0.5, 1, { 'electronic-circuit': 5, 'iron-plate': 6, 'iron-stick': 6, 'steel-plate': 3 }],
  ],
  ['locomotive', [4, 1, { 'engine-unit': 20, 'electronic-circuit': 10, 'steel-plate': 30 }]],
  ['cargo-wagon', [1, 1, { 'iron-gear-wheel': 10, 'iron-plate': 20, 'steel-plate': 20 }]],
  [
    'fluid-wagon',
    [1.5, 1, { 'iron-gear-wheel': 10, 'steel-plate': 16, pipe: 8, 'storage-tank': 1 }],
  ],
  ['rocket-fuel', [15, 1, { 'solid-fuel': 10, 'light-oil': 10 }]],
  [
    'satellite',
    [
      5,
      1,
      {
        'low-density-structure': 100,
        'solar-panel': 100,
        accumulator: 100,
        radar: 5,
        'processing-unit': 100,
        'rocket-fuel': 50,
      },
    ],
  ],
  [
    'rocket-silo',
    [
      30,
      1,
      {
        'steel-plate': 1000,
        concrete: 1000,
        pipe: 100,
        'processing-unit': 200,
        'electric-engine-unit': 200,
      },
    ],
  ],
  ['concrete', [10, 10, { 'stone-brick': 5, 'iron-ore': 1, water: 100 }]],
  ['refined-concrete', [15, 10, { concrete: 20, 'iron-stick': 8, 'steel-plate': 1, water: 100 }]],
  ['landfill', [0.5, 1, { stone: 50 }]],
  ['stone-wall', [0.5, 1, { 'stone-brick': 5 }]],
  ['gate', [0.5, 1, { 'stone-wall': 1, 'steel-plate': 2, 'electronic-circuit': 2 }]],
  ['repair-pack', [0.5, 1, { 'electronic-circuit': 2, 'iron-gear-wheel': 2 }]],
  ['firearm-magazine', [1, 1, { 'iron-plate': 4 }]],
  [
    'piercing-rounds-magazine',
    [6, 2, { 'firearm-magazine': 2, 'steel-plate': 1, 'copper-plate': 2 }],
  ],
  ['grenade', [8, 1, { 'iron-plate': 5, coal: 10 }]],
  ['explosive-rocket', [8, 1, { rocket: 1, explosives: 2 }]],
  ['rocket', [4, 1, { explosives: 1, 'iron-plate': 2 }]],
  ['cannon-shell', [8, 1, { 'steel-plate': 2, 'plastic-bar': 2, explosives: 1 }]],
  ['gun-turret', [8, 1, { 'iron-gear-wheel': 10, 'copper-plate': 10, 'iron-plate': 20 }]],
  ['laser-turret', [20, 1, { 'steel-plate': 20, 'electronic-circuit': 20, battery: 12 }]],
  ['car', [2, 1, { 'engine-unit': 8, 'iron-plate': 20, 'steel-plate': 5 }]],
  [
    'tank',
    [5, 1, { 'engine-unit': 32, 'steel-plate': 50, 'iron-gear-wheel': 15, 'advanced-circuit': 10 }],
  ],
  ['light-armor', [3, 1, { 'iron-plate': 40 }]],
  ['heavy-armor', [8, 1, { 'copper-plate': 100, 'steel-plate': 50 }]],
  ['modular-armor', [15, 1, { 'advanced-circuit': 30, 'steel-plate': 50 }]],
  [
    'power-armor',
    [20, 1, { 'processing-unit': 40, 'electric-engine-unit': 20, 'steel-plate': 40 }],
  ],
  ['speed-module', [15, 1, { 'advanced-circuit': 5, 'electronic-circuit': 5 }]],
  ['productivity-module', [15, 1, { 'advanced-circuit': 5, 'electronic-circuit': 5 }]],
  ['efficiency-module', [15, 1, { 'advanced-circuit': 5, 'electronic-circuit': 5 }]],
  ['speed-module-2', [30, 1, { 'speed-module': 4, 'advanced-circuit': 5, 'processing-unit': 5 }]],
  [
    'efficiency-module-2',
    [30, 1, { 'efficiency-module': 4, 'advanced-circuit': 5, 'processing-unit': 5 }],
  ],
  [
    'productivity-module-2',
    [30, 1, { 'productivity-module': 4, 'advanced-circuit': 5, 'processing-unit': 5 }],
  ],
  [
    'beacon',
    [
      15,
      1,
      { 'electronic-circuit': 20, 'advanced-circuit': 20, 'steel-plate': 10, 'copper-cable': 10 },
    ],
  ],
  [
    'centrifuge',
    [4, 1, { concrete: 100, 'steel-plate': 50, 'advanced-circuit': 100, 'iron-gear-wheel': 100 }],
  ],
  [
    'nuclear-reactor',
    [8, 1, { concrete: 500, 'steel-plate': 500, 'advanced-circuit': 500, 'copper-plate': 500 }],
  ],
  ['heat-exchanger', [3, 1, { 'steel-plate': 10, 'copper-plate': 100, pipe: 10 }]],
  ['steam-turbine', [3, 1, { 'iron-gear-wheel': 50, 'copper-plate': 50, pipe: 20 }]],
  ['heat-pipe', [1, 1, { 'steel-plate': 10, 'copper-plate': 20 }]],
  ['small-lamp', [0.5, 1, { 'electronic-circuit': 1, 'copper-cable': 3, 'iron-plate': 1 }]],
  [
    'programmable-speaker',
    [2, 1, { 'iron-plate': 3, 'iron-stick': 4, 'copper-cable': 5, 'electronic-circuit': 4 }],
  ],
  ['constant-combinator', [0.5, 1, { 'copper-cable': 5, 'electronic-circuit': 2 }]],
  ['decider-combinator', [0.5, 1, { 'copper-cable': 5, 'electronic-circuit': 5 }]],
  ['arithmetic-combinator', [0.5, 1, { 'copper-cable': 5, 'electronic-circuit': 5 }]],
  ['barrel', [1, 1, { 'steel-plate': 1 }]],
  ['transport-belt', [0.5, 2, { 'iron-plate': 1, 'iron-gear-wheel': 1 }]],
  ['fast-transport-belt', [0.5, 1, { 'iron-gear-wheel': 5, 'transport-belt': 1 }]],
  [
    'express-transport-belt',
    [0.5, 1, { 'iron-gear-wheel': 10, 'fast-transport-belt': 1, lubricant: 20 }],
  ],
  ['splitter', [1, 1, { 'electronic-circuit': 5, 'iron-plate': 5, 'transport-belt': 4 }]],
  ['underground-belt', [1, 2, { 'iron-plate': 10, 'transport-belt': 5 }]],
  ['fast-underground-belt', [2, 2, { 'iron-gear-wheel': 40, 'underground-belt': 2 }]],
  [
    'express-underground-belt',
    [2, 2, { 'iron-gear-wheel': 80, 'fast-underground-belt': 2, lubricant: 40 }],
  ],
  ['fast-splitter', [2, 1, { splitter: 1, 'iron-gear-wheel': 10, 'electronic-circuit': 10 }]],
  ['inserter', [0.5, 1, { 'electronic-circuit': 1, 'iron-gear-wheel': 1, 'iron-plate': 1 }]],
  ['fast-inserter', [0.5, 1, { 'electronic-circuit': 2, 'iron-plate': 2, inserter: 1 }]],
  ['long-handed-inserter', [0.5, 1, { 'iron-gear-wheel': 1, 'iron-plate': 1, inserter: 1 }]],
  [
    'bulk-inserter',
    [
      0.5,
      1,
      {
        'iron-gear-wheel': 15,
        'electronic-circuit': 15,
        'advanced-circuit': 1,
        'fast-inserter': 1,
      },
    ],
  ],
  [
    'express-splitter',
    [2, 1, { 'fast-splitter': 1, 'iron-gear-wheel': 10, 'advanced-circuit': 10, lubricant: 80 }],
  ],
  ['small-electric-pole', [0.5, 2, { wood: 1, 'copper-cable': 2 }]],
  ['medium-electric-pole', [0.5, 1, { 'iron-stick': 4, 'steel-plate': 2, 'copper-cable': 2 }]],
  ['substation', [0.5, 1, { 'steel-plate': 10, 'advanced-circuit': 5, 'copper-cable': 6 }]],
  [
    'assembling-machine-1',
    [0.5, 1, { 'electronic-circuit': 3, 'iron-gear-wheel': 5, 'iron-plate': 9 }],
  ],
  [
    'assembling-machine-2',
    [
      0.5,
      1,
      {
        'steel-plate': 2,
        'electronic-circuit': 3,
        'iron-gear-wheel': 5,
        'assembling-machine-1': 1,
      },
    ],
  ],
  ['assembling-machine-3', [0.5, 1, { 'speed-module': 4, 'assembling-machine-2': 2 }]],
  [
    'electric-mining-drill',
    [2, 1, { 'electronic-circuit': 3, 'iron-gear-wheel': 5, 'iron-plate': 10 }],
  ],
  ['stone-furnace', [0.5, 1, { stone: 5 }]],
  ['steel-furnace', [3, 1, { 'steel-plate': 6, 'stone-brick': 10 }]],
  ['electric-furnace', [5, 1, { 'steel-plate': 10, 'advanced-circuit': 5, 'stone-brick': 10 }]],
  ['lab', [2, 1, { 'electronic-circuit': 10, 'iron-gear-wheel': 10, 'transport-belt': 4 }]],
  ['pipe-to-ground', [0.5, 2, { pipe: 10, 'iron-plate': 5 }]],
  ['pump', [2, 1, { 'engine-unit': 1, 'steel-plate': 1, pipe: 1 }]],
  ['storage-tank', [3, 1, { 'iron-plate': 20, 'steel-plate': 5 }]],
  [
    'pumpjack',
    [5, 1, { 'steel-plate': 5, 'iron-gear-wheel': 10, 'electronic-circuit': 5, pipe: 10 }],
  ],
  [
    'oil-refinery',
    [
      8,
      1,
      {
        'steel-plate': 15,
        'iron-gear-wheel': 10,
        'stone-brick': 10,
        'electronic-circuit': 10,
        pipe: 10,
      },
    ],
  ],
  [
    'chemical-plant',
    [5, 1, { 'steel-plate': 5, 'iron-gear-wheel': 5, 'electronic-circuit': 5, pipe: 5 }],
  ],
  ['offshore-pump', [0.5, 1, { pipe: 3, 'iron-gear-wheel': 2 }]],
  ['wooden-chest', [0.5, 1, { wood: 2 }]],
  ['iron-chest', [0.5, 1, { 'iron-plate': 8 }]],
  ['steel-chest', [0.5, 1, { 'steel-plate': 8 }]],
  [
    'passive-provider-chest',
    [0.5, 1, { 'steel-chest': 1, 'electronic-circuit': 3, 'advanced-circuit': 1 }],
  ],
  [
    'requester-chest',
    [0.5, 1, { 'steel-chest': 1, 'electronic-circuit': 3, 'advanced-circuit': 1 }],
  ],
  ['storage-chest', [0.5, 1, { 'steel-chest': 1, 'electronic-circuit': 3, 'advanced-circuit': 1 }]],
  ['buffer-chest', [0.5, 1, { 'steel-chest': 1, 'electronic-circuit': 3, 'advanced-circuit': 1 }]],
  [
    'active-provider-chest',
    [0.5, 1, { 'steel-chest': 1, 'electronic-circuit': 3, 'advanced-circuit': 1 }],
  ],
  ['big-electric-pole', [0.5, 1, { 'iron-stick': 8, 'steel-plate': 5, 'copper-cable': 4 }]],
  ['solar-panel', [10, 1, { 'steel-plate': 5, 'electronic-circuit': 15, 'copper-plate': 5 }]],
  ['accumulator', [10, 1, { 'iron-plate': 2, battery: 5 }]],
  ['steam-engine', [0.5, 1, { 'iron-gear-wheel': 8, pipe: 5, 'iron-plate': 10 }]],
  ['boiler', [0.5, 1, { 'stone-furnace': 1, pipe: 4 }]],
  ['radar', [0.5, 1, { 'electronic-circuit': 5, 'iron-gear-wheel': 5, 'iron-plate': 10 }]],
  ['roboport', [5, 1, { 'steel-plate': 45, 'iron-gear-wheel': 45, 'advanced-circuit': 45 }]],
  ['display-panel', [0.5, 1, { 'iron-plate': 1, 'electronic-circuit': 1 }]],
  ['copper-plate', [3.2, 1, { 'copper-ore': 1 }]],
  ['iron-plate', [3.2, 1, { 'iron-ore': 1 }]],
  ['stone-brick', [3.2, 1, { stone: 2 }]],
  ['steel-plate', [16, 1, { 'iron-plate': 5 }]],
  ['petroleum-gas', [5, 45, { 'crude-oil': 100 }]],
  ['coal', [1, 1, {}]],
  ['iron-ore', [1, 1, {}]],
  ['copper-ore', [1, 1, {}]],
  ['stone', [1, 1, {}]],
])

const alias = {
  'advanced-circuit': ['red chip', 'red circuit', 'advanced chip'],
  'electronic-circuit': ['green chip', 'green circuit', 'chip'],
  'processing-unit': ['blue chip', 'blue circuit'],
  'chemical-science-pack': ['blue science', 'blue science pack', 'chemical science'],
  'logistic-science-pack': ['green science', 'green science pack', 'logistic science'],
  'automation-science-pack': ['red science', 'red science pack', 'automation science'],
  'military-science-pack': ['military science', 'black science', 'gray science'],
  'production-science-pack': ['purple science', 'production science'],
  'utility-science-pack': ['yellow science', 'utility science'],
  'engine-unit': ['engine'],
  'electric-engine-unit': ['electric engine'],
  'copper-cable': ['cable', 'copper wire', 'wire'],
  'plastic-bar': ['plastic'],
  'iron-gear-wheel': ['gear', 'iron gear', 'gear wheel'],
  'petroleum-gas': ['gas', 'petroleum'],
  sulfur: ['sulphur'],
  'sulfuric-acid': ['acid', 'sulphuric acid'],
  'fast-transport-belt': ['red belt', 'fast belt'],
  'transport-belt': ['yellow belt', 'belt'],
  'express-transport-belt': ['blue belt', 'express belt'],
  'steel-plate': ['steel'],
  'iron-plate': ['iron'],
  'copper-plate': ['copper'],
  'assembling-machine-1': ['assembler 1'],
  'assembling-machine-2': ['assembler 2'],
  'assembling-machine-3': ['assembler 3'],
  'electric-mining-drill': ['drill', 'electric drill'],
  'stone-brick': ['brick'],
}
const names = new Map()
for (const id of formulas.keys()) {
  for (const word of [id.replaceAll('-', ' '), ...(alias[id] || [])]) {
    names.set(word, id)
    if (!word.endsWith('s')) names.set(word + 's', id)
  }
}
const parse = (text) =>
  text
    .trim()
    .toLowerCase()
    .replace(/(?<=[a-z])[-_]/g, ' ')
    .replace(/\s+/g, ' ')
    .match(
      /^((?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?|\.\d+)\s*([a-z][a-z0-9 ]*?)(?:\s*(?:\/|\bper\b)\s*(m|min|mins|minutes?|s|sec|secs|seconds?))?$/,
    )
export function parseGoal(text) {
  const match = parse(text)
  if (!match) return null
  const item = names.get(match[2].trim()),
    amount = Number(match[1].replaceAll(',', ''))
  if (!item || amount < 0.001 || amount > 1e6) return null
  return { item, amount, unit: match[3]?.startsWith('s') ? 's' : 'min' }
}
export function goalText(goal) {
  if (!goal || !formulas.has(goal.item)) return ''
  const words = alias[goal.item]?.[0] || goal.item.replaceAll('-', ' ')
  const plural =
    goal.amount !== 1 &&
    /(?:chip|gear|engine|circuit|pack|belt|drill|pipe|plate|brick|inserter|furnace|robot|module)$/.test(
      words,
    )
  return goal.amount + ' ' + words + (plural ? 's' : '') + '/' + goal.unit
}
export const goalItems = [...formulas.keys()]
const chemical = new Set([
  'plastic-bar',
  'sulfur',
  'sulfuric-acid',
  'lubricant',
  'battery',
  'explosives',
])
const smelting = new Set(['copper-plate', 'iron-plate', 'steel-plate', 'stone-brick'])
const fluids = new Set([
  'light-oil',
  'heavy-oil',
  'water',
  'lubricant',
  'sulfuric-acid',
  'petroleum-gas',
  'crude-oil',
])
const tiers = new Map([
  ['assembling-machine-1', 0.5],
  ['assembling-machine-2', 0.75],
  ['assembling-machine-3', 1.25],
])
const furnaces = new Map([
  ['stone-furnace', 1],
  ['steel-furnace', 2],
  ['electric-furnace', 2],
])
const basic = 'assembling-machine-2'
const machines = {
  'electric-mining-drill': 0.5,
  'chemical-plant': 1,
  'oil-refinery': 1,
}
export function planGoal(goal, bp = {}) {
  if (!goal || !formulas.has(goal.item)) return null
  const { item, amount, unit } = goal
  const [time, yieldCount, costs] = formulas.get(item)
  const seconds = unit === 's' ? 1 : 60
  const ore = !Object.keys(costs).length
  const machine = ore
    ? 'electric-mining-drill'
    : smelting.has(item)
      ? 'electric-furnace'
      : chemical.has(item)
        ? 'chemical-plant'
        : item === 'petroleum-gas'
          ? 'oil-refinery'
          : basic
  const recipe =
    ore || smelting.has(item) ? null : item === 'petroleum-gas' ? 'basic-oil-processing' : item
  const speed = (name) =>
    machine === basic
      ? tiers.get(name)
      : smelting.has(item)
        ? furnaces.get(name)
        : machine === name
          ? machines[machine]
          : 0
  const inputs = Object.entries(costs).map(([name, qty]) => ({
    item: name,
    rate: (amount * qty) / yieldCount,
  }))
  const perSpeed = (seconds * yieldCount) / time
  const each = speed(machine) * perSpeed
  let placed = 0,
    totalSpeed = 0
  for (const e of bp.entities || []) {
    if (recipe && e.recipe !== recipe) continue
    const rate = speed(e.name)
    if (rate) {
      placed++
      totalSpeed += rate
    }
  }
  const capacity = totalSpeed * perSpeed
  const needed = Math.ceil(amount / each - 1e-10)
  const extra = Math.max(0, Math.ceil((amount - capacity) / each - 1e-10))
  // One red belt per ingredient and one output lane. Leave swing-time headroom at stack size one.
  const inline =
    machine === basic &&
    inputs.length <= 3 &&
    needed <= 24 &&
    each / seconds <= (inputs.length === 3 ? 1.3 : 2) &&
    (needed * each) / seconds <= 15 &&
    Object.entries(costs).every(([id, n], i) => {
      const rate = (n * speed(machine)) / time
      return (
        !fluids.has(id) && rate <= (i === 0 && inputs.length > 1 ? 1.3 : 2) && rate * needed <= 30
      )
    })
  return {
    item,
    amount,
    unit,
    inputs,
    machine,
    recipe,
    capacity,
    each,
    placed,
    needed,
    extra,
    inline,
  }
}

// Each row has its own input belt. The output on the south edge runs east.
// A pair of medium poles powers two neighboring assemblers and both inserter rows.
export function buildLine(goal) {
  const plan = planGoal(goal)
  if (!plan?.inline) throw Error('Use manual placement for this target.')
  const { item, machine, recipe, inputs, needed } = plan
  const entities = [],
    wires = []
  function put(name, x, y, direction = 0, settings = {}) {
    const entity_number = entities.length + 1
    entities.push({
      entity_number,
      name,
      position: { x: x + 0.5, y: y + 0.5 },
      direction,
      ...settings,
    })
    return entity_number
  }
  const width = needed * 3 + 2
  const top = inputs.length === 1 ? 1 : 2
  const bottom = top + 4
  const bottomFeed = inputs.length === 3
  for (let x = 0; x < width; x++) {
    for (const y of [0, ...(top === 2 ? [1] : []), bottom + 1, ...(bottomFeed ? [bottom + 2] : [])])
      put('fast-transport-belt', x, y, 4)
  }
  let previous
  for (let i = 0; i < needed; i++) {
    const x = 2 + i * 3
    put(machine, x, top + 2, 0, { recipe })
    put('fast-inserter', x, top)
    if (top === 2) put('long-handed-inserter', x - 1, top)
    if (bottomFeed) put('fast-inserter', x - 1, bottom, 8)
    put(bottomFeed ? 'long-handed-inserter' : 'fast-inserter', x, bottom)
    if (i % 2 === 0) {
      const a = put('medium-electric-pole', x + 1, top)
      const b = put('medium-electric-pole', x + 1, bottom)
      wires.push([a, 5, b, 5])
      if (previous) wires.push([previous, 5, a, 5])
      previous = a
    }
  }
  const description =
    'West inputs, top to bottom · ' +
    inputs.map((r) => r.item.replaceAll('-', ' ')).join(', ') +
    '. East output · ' +
    item.replaceAll('-', ' ') +
    '.'
  return {
    entities,
    wires,
    description,
    icons: [{ index: 1, signal: { type: 'item', name: item } }],
  }
}

// Derive port badges from the original line. Never add planner metadata to a game string.
export function linePorts(bp) {
  if (!bp.description?.startsWith?.('West inputs, top to bottom · ')) return []
  // The library icon can be changed independently of the product.
  const item = bp.entities?.find((e) => e.name === basic && e.recipe)?.recipe ?? bp.icons?.[0]?.signal?.name
  const plan = planGoal({ item, amount: 1, unit: 'min' })
  if (!plan || plan.machine !== basic || plan.inputs.length > 3) return []
  const feeds = plan.inputs.map((r) => r.item)
  const bottom = feeds.length === 1 ? 6 : feeds.length === 2 ? 7 : 8
  const belts = (bp.entities || []).filter(
    (e) => e.name === 'fast-transport-belt' && e.direction === 4,
  )
  const result = []
  function badge(row, id, output) {
    const edge = belts
      .filter((e) => e.position.y === row + 0.5)
      .reduce(
        (x, e) => (output ? Math.max(x, e.position.x) : Math.min(x, e.position.x)),
        output ? -Infinity : Infinity,
      )
    if (!Number.isFinite(edge)) return
    const dx = output ? 1 : -1
    result.push({ x: edge + dx * 1.36, y: row + 0.5, id, dx, dy: 0, output, scale: 0.8 })
  }
  feeds.forEach((id, i) => badge(i === 2 ? 7 : i, id, false))
  badge(bottom, item, true)
  return result
}
