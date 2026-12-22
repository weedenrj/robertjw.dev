import test from 'node:test'
import assert from 'node:assert/strict'
import { readdir, readFile } from 'node:fs/promises'
import {
  bounds,
  decode,
  encode,
  names,
  pages,
  factoryViews,
  ports,
  rect,
  starter,
  shouldResume,
  empty,
  spatialIndex,
} from '../public/factorioio/core.mjs'
import {
  imageURL,
  buildingURL,
  iconNames,
  recipes,
  materials,
  chemical,
  refining,
} from '../public/factorioio/inventory.mjs'
import { production, evaluate } from '../public/factorioio/rates.mjs'

import {
  parseGoal,
  goalText,
  goalItems,
  planGoal,
  buildLine,
  linePorts,
} from '../public/factorioio/goals.mjs'

const library = new URL('../public/factorioio/blueprints/', import.meta.url)
const read = async (name) => decode(await readFile(new URL(name, library), 'utf8'))

test('all local workshop files preserve all fields through an export', async () => {
  for (const file of await readdir(library)) {
    if (!file.endsWith('.txt')) continue
    const original = await read(file)
    const encoded = await encode(original)
    assert.equal(encoded[0], '0')
    assert.deepEqual(await decode(encoded), original)
  }
})

test('the starter has no tile collisions or orphaned wire connections', () => {
  const { blueprint: b } = starter()
  assert.deepEqual(bounds(b), { x: 0, y: 0, w: 23, h: 12 })
  assert.equal(b.entities.length, 110)
  const occupied = new Set()
  for (const entity of b.entities) {
    const { x, y, w, h } = rect(entity)
    for (let i = x; i < x + w; ++i) {
      for (let j = y; j < y + h; ++j) {
        assert.equal(occupied.has(i + ',' + j), false)
        occupied.add(i + ',' + j)
      }
    }
  }
  const ids = new Set(b.entities.map((e) => e.entity_number))
  for (const [a, , b] of starter().blueprint.wires) assert.ok(ids.has(a) && ids.has(b))
})

test('ports for both buildings, exterior and first oil follow the original blueprints', async () => {
  const twin = pages(await read('Twin-factories.txt'))
  assert.deepEqual(
    twin.map((p) => ports(p).length),
    [12, 7, 9],
  )
  assert.deepEqual(ports(twin[1])[1].id, ['electronic-circuit', 'plastic-bar'])
  const oil = (await read('First-oil.txt')).blueprint
  const inputs = ports(oil)
    .filter((p) => !p.output)
    .map((p) => p.id)
  assert.deepEqual(inputs, ['crude-oil', 'water', 'coal'])
})

test('rejects invalid strings and malformed positions', async () => {
  await assert.rejects(decode('0asdf'))
  await assert.rejects(decode('{"blueprint":{"entities":[{"entity_number":1,"name":"pipe"}]}}'))
})

test('hit tests and placement respect negative coordinates, large parts and rotation', async () => {
  const { spatialIndex } = await import('../public/factorioio/core.mjs')
  const factory = { entity_number: 7, name: 'factory-2', position: { x: 0, y: 0 } }
  const index = spatialIndex([factory])
  assert.equal(index.hit({ x: -5.9, y: -5.9 }), factory)
  assert.equal(index.hit({ x: 6, y: 0 }), undefined)
  const splitter = { entity_number: 8, name: 'fast-splitter', position: { x: 6.5, y: 1 }, direction: 4 }
  assert.equal(index.conflicts([splitter]), false)
  assert.equal(index.conflicts([{ ...splitter, direction: 0 }]), true)
  assert.equal(index.conflicts([factory], new Set([factory])), false)
  assert.equal(index.next(), 8)
  index.insert(splitter)
  index.remove(factory)
  assert.equal(index.next(), 9)
  assert.equal(index.hit({ x: 6.7, y: 1.9 }), splitter)
  assert.equal(index.hit({ x: 0, y: 0 }), undefined)
})

test('nested books, Unicode and unknown properties round trip', async () => {
  const root = {
    blueprint_book: {
      label: 'Nauvis → 🛰',
      blueprints: [starter(), { blueprint_book: { blueprints: [starter()] } }],
    },
  }
  pages(root)[1].entities[0].tags = { variant: 19 }
  assert.deepEqual(await decode(await encode(root)), root)
  await assert.rejects(decode('{"blueprint":true}'))
  await assert.rejects(decode('{"blueprint_book":{"blueprints":"oops"}}'))
})

test('both coal layouts send 60 drills west and share a single belt ceiling', async () => {
  for (const [file, exits] of [
    ['Coal-west.txt', 2],
    ['Coal-west-single.txt', 1],
  ]) {
    const root = await read(file)
    const bp = root.blueprint
    const outputs = ports(bp)
    assert.equal(outputs.length, exits)
    assert.ok(outputs.every((p) => p.output && p.dx === -1 && p.id === 'coal'))
    const mine = production(root, bp)
    assert.equal(mine.drills, 60)
    assert.equal(evaluate(mine).rate, 30)
    assert.equal(evaluate(mine).details[2][1], 30 / exits)
    assert.equal(evaluate(mine, [40, 10]).rate, 22)
    assert.equal(evaluate(mine, [60, 100]).limit, 'Red belt')
    assert.equal(evaluate(mine, [60, 100]).rate, 30)
    bp.entities.splice(
      bp.entities.findIndex((e) => e.name === 'electric-mining-drill'),
      1,
    )
    assert.equal(evaluate(production(root, bp), [60, 0]).rate, 29.5)
  }
})

test('twin factory pages share one calculation and respect material limits', async () => {
  const book = await read('Twin-factories.txt')
  for (const bp of pages(book)) {
    const m = production(book, bp)
    assert.deepEqual(
      m.fields.map((f) => f[1]),
      [70, 28, 28],
    )
    assert.equal(evaluate(m).rate * 60, 840)
    assert.equal(evaluate(m, [50, 28, 28]).rate, 10)
    assert.equal(evaluate(m, [70, 28, 0]).limit, 'Plastic bars')
    const fromOil = production(book, bp, { crude: true })
    assert.ok(Math.abs(evaluate(fromOil, [70, 28, 37.8]).rate * 60 - 51.03) < 1e-6)
  }
})

test('workshop recipe limits cover oil, the circuit starter and every Nauvis page', async () => {
  const green = starter()
  assert.equal(evaluate(production(green, green.blueprint)).rate * 60, 360)
  const root = await read('First-oil.txt')
  const oil = production(root, root.blueprint)
  assert.ok(Math.abs(evaluate(oil).rate * 60 - 102.06) < 1e-6)
  assert.equal(evaluate(oil, [40, 1, 15]).rate, 0.3)
  const book = await read('Nauvis-book.txt')
  const plans = pages(book).map((p) => production(book, p))
  assert.deepEqual(
    plans.map((m) => evaluate(m).rate * 60),
    [45, 90, 90, 45, 22.5, 22.5, 225],
  )
  assert.equal(plans[5].fields.find(([i]) => i === 'Crude oil')[1], 31.25)
})

test('all parts, recipes, sample items, book icons and port labels have an inventory image', async () => {
  const needed = new Set([
    ...names,
    ...materials,
    ...recipes,
    ...chemical,
    ...refining,
    'blueprint',
    'blueprint-book',
  ])
  for (const file of await readdir(library)) {
    if (!file.endsWith('.txt')) continue
    const root = await read(file)
    for (const bp of pages(root)) {
      for (const entity of bp.entities) {
        needed.add(entity.name)
        if (entity.recipe) needed.add(entity.recipe)
      }
      for (const icon of bp.icons || []) needed.add(icon.signal.name)
      for (const port of ports(bp)) for (const item of [port.id].flat()) needed.add(item)
      const output = production(root, bp)
      if (output) needed.add(output.icon)
    }
  }
  assert.deepEqual(
    [...needed].filter((n) => !imageURL(n)),
    [],
  )
  assert.equal(
    imageURL('long-handed-inserter'),
    'https://wiki.factorio.com/images/Long-handed_inserter.png',
  )
  assert.equal(imageURL('small-lamp'), 'https://wiki.factorio.com/images/Lamp.png')
  assert.equal(imageURL('stone-wall'), 'https://wiki.factorio.com/images/Wall.png')
  for (const id of iconNames) {
    if (!id.startsWith('factory-')) {
      assert.match(imageURL(id), /^https:\/\/wiki\.factorio\.com\/images\/[\w-]+\.png$/)
      continue
    }
    for (const asset of [imageURL(id), buildingURL(id)]) {
      const file = await readFile(new URL('../public' + asset, import.meta.url))
      assert.equal(file.subarray(1, 4).toString(), 'PNG')
      assert.ok(file.readUInt32BE(16) >= 64)
    }
  }
})
test('unknown mod names cannot turn into image requests', () => {
  for (const id of [
    'secret-custom-build',
    '../iron-ore',
    'constructor',
    'https://example.org/x',
    'factory-2.png',
    '__proto__',
  ]) {
    assert.equal(imageURL(id), undefined)
    assert.equal(buildingURL(id), undefined)
  }
})

test('the start screen replaces empty layouts and the original automatic demo', () => {
  assert.equal(shouldResume(null, undefined), false)
  assert.equal(shouldResume('scratch', empty('Blank')), false)
  assert.equal(shouldResume('green-circuits', starter()), false)
  const edited = starter()
  edited.blueprint.entities[0].direction = 12
  assert.equal(shouldResume('green-circuits', edited), true)
  assert.equal(shouldResume('user-copy', starter()), true)
  const tiled = empty('Concrete')
  tiled.blueprint.tiles = [{ name: 'concrete', position: { x: 0, y: 0 } }]
  assert.equal(shouldResume('tiles', tiled), true)
  assert.equal(
    shouldResume('book', { blueprint_book: { blueprints: [empty('Empty'), starter()] } }),
    true,
  )
})

test('goals recognize common names, plural forms and units, and reject malformed targets', () => {
  const goal = parseGoal('50 red chip /min')
  assert.deepEqual(goal, { item: 'advanced-circuit', amount: 50, unit: 'min' })
  for (const text of [
    '50 red chips/min',
    '50 Advanced Circuits per minute',
    '50 advanced-circuit',
    '50 red circuits/m',
  ])
    assert.deepEqual(parseGoal(text), goal)
  for (const text of [
    '-1 red chip',
    '0 red chip',
    '1e10 red chips',
    'red chips',
    '10 unlisted items/min',
    '2 gears per month',
  ])
    assert.equal(parseGoal(text), null)
  assert.equal(parseGoal('1.5 green chips/sec').unit, 's')
  for (const item of goalItems) {
    const target = { item, amount: 50, unit: 'min' }
    assert.deepEqual(parseGoal(goalText(target)), target)
    const plan = planGoal(target)
    assert.ok(imageURL(item) && imageURL(plan.machine))
    for (const input of plan.inputs) assert.ok(imageURL(input.item))
    const stamp = { name: plan.machine, recipe: plan.recipe }
    const projected = planGoal(target, { entities: Array(plan.needed).fill(stamp) })
    assert.ok(projected.capacity >= 50 - 1e-8)
    assert.ok(projected.capacity - plan.each < 50)
  }
})
test('red circuit objective sizes an editable seven-assembler line and updates after removal', async () => {
  const goal = parseGoal('50 red chip /min')
  const p = planGoal(goal)
  assert.equal(p.needed, 7)
  assert.deepEqual(
    p.inputs.map((i) => [i.item, i.rate]),
    [
      ['electronic-circuit', 100],
      ['plastic-bar', 100],
      ['copper-cable', 200],
    ],
  )
  const root = empty('Chips'),
    b = root.blueprint
  Object.assign(b, buildLine(goal))
  assert.deepEqual(await decode(await encode(root)), root)
  assert.equal(planGoal(goal, b).capacity, 52.5)
  assert.equal(b.entities.length, 135)
  assert.deepEqual(
    linePorts(b).map((p) => p.id),
    ['electronic-circuit', 'plastic-bar', 'copper-cable', 'advanced-circuit'],
  )
  b.entities.splice(
    b.entities.findIndex((e) => e.recipe),
    1,
  )
  assert.equal(planGoal(goal, b).extra, 1)
  assert.equal(planGoal(goal, b).capacity, 45)
  assert.equal(planGoal(parseGoal('1 blue science/s')).needed, 16)
  assert.equal(planGoal(parseGoal('5 plastic/s')).needed, 3)
  assert.throws(() => buildLine(parseGoal('90 blue chips/min')))
  assert.throws(() => buildLine(parseGoal('40000 red chips/min')))
})
function verifyTiles(b) {
  const grid = spatialIndex()
  for (const e of b.entities) {
    assert.equal(grid.conflicts([e]), false, e.name + ' #' + e.entity_number)
    grid.insert(e)
  }
  return grid
}
test('supported belt lines have no tile conflicts, dangling wires or unpowered machines', () => {
  for (const item of goalItems) {
    const goal = { item, amount: 50, unit: 'min' }
    if (!planGoal(goal).inline) continue
    const b = buildLine(goal)
    verifyTiles(b)
    const poles = b.entities.filter((e) => e.name === 'medium-electric-pole')
    for (const e of b.entities.filter((e) => e.recipe || e.name.endsWith('inserter'))) {
      assert.ok(
        poles.some(
          (p) =>
            Math.abs(e.position.x - p.position.x) <= 3 &&
            Math.abs(e.position.y - p.position.y) <= 3,
        ),
        item,
      )
    }
    const ids = new Set(poles.map((p) => p.entity_number))
    for (const [a, , end] of b.wires) assert.ok(ids.has(a) && ids.has(end))
  }
})
test('research lab layout fits Factory 2 and connects W5/W6 with red belts', async () => {
  const root = await read('Research-165.txt'),
    b = root.blueprint
  assert.deepEqual(bounds(b), { x: -1, y: 0, w: 47, h: 46 })
  const grid = verifyTiles(b)
  const labs = b.entities.filter((e) => e.name === 'lab')
  assert.equal(labs.length, 165)
  assert.equal(b.entities.length, 503)
  assert.deepEqual(
    b.entities
      .filter((e) => e.position.x < 0)
      .map((e) => [e.position.x, e.position.y, e.name, e.direction]),
    [
      [-0.5, 36.5, 'fast-transport-belt', 4],
      [-0.5, 41.5, 'fast-transport-belt', 4],
    ],
  )
  assert.deepEqual(
    ports(b).map((p) => p.id),
    [
      ['chemical-science-pack', 'military-science-pack'],
      ['logistic-science-pack', 'automation-science-pack'],
    ],
  )
  const fed = new Set()
  for (const e of b.entities.filter((e) => e.name.endsWith('inserter'))) {
    const dy = (e.direction === 8 ? -1 : 1) * (e.name === 'fast-inserter' ? 1 : 2)
    const dest = grid.hit({ x: e.position.x, y: e.position.y + dy }),
      src = grid.hit({ x: e.position.x, y: e.position.y - dy })
    assert.equal(dest?.name, 'lab')
    assert.ok(['lab', 'fast-transport-belt'].includes(src?.name))
    fed.add(dest)
  }
  assert.equal(fed.size, 165)
  const model = production(root, b)
  assert.equal(evaluate(model).rate * 60, 330)
  assert.equal(evaluate(model, [15, 0, 900]).rate * 60, 660)
  assert.equal(evaluate(model, [30, 50, 900]).rate * 60, 495)
  assert.equal(evaluate(model, [30, 50, 75]).rate * 60, 75)
  assert.equal(evaluate(model, [15, 100, 1200]).limit, 'Belt lane')
  assert.equal(evaluate(model, [30, 0, 0]).rate, 0)
  assert.equal(evaluate(model).details[1][1], 9.9)
})
test('three-well plastic uses no sulfur or water and caps at two basic refineries', async () => {
  const root = await read('Plastic-max.txt'),
    b = root.blueprint
  verifyTiles(b)
  assert.deepEqual(
    ports(b).map((p) => p.id),
    ['crude-oil', 'coal', 'plastic-bar'],
  )
  const p = production(root, b)
  assert.equal(p.fields.length, 2)
  assert.ok(Math.abs(evaluate(p).rate * 60 - 102.06) < 1e-6)
  assert.equal(evaluate(p, [40, 1]).rate, 1.8)
  assert.equal(evaluate(p, [40, 0.5]).rate, 1)
})

test('twin science fits Factory 2 ports and arms connect machines to the correct tiles', async () => {
  const [a, b, site] = pages(await read('Science-four.txt'))
  assert.deepEqual(
    [a, b, site].map((p) => ports(p).length),
    [8, 9, 10],
  )
  assert.deepEqual(
    ports(site)
      .filter((p) => p.output)
      .map((p) => p.id),
    [
      ['military-science-pack', 'chemical-science-pack'],
      ['automation-science-pack', 'logistic-science-pack'],
    ],
  )
  const grid = verifyTiles(site)
  for (const [p, cy] of [
    [a, 20],
    [b, 0],
  ]) {
    const inside = verifyTiles(p)
    assert.equal(grid.hit({ x: 0, y: cy })?.name, 'factory-2')
    const slots = new Map([
      [4, -4.5],
      [9, -3.5],
      [14, -2.5],
      [31, 2.5],
      [36, 3.5],
      [41, 4.5],
    ])
    for (const e of p.entities) {
      const { x, y, w, h } = rect(e)
      if (x < 0 || y < 0 || x + w > 46 || y + h > 46) {
        assert.equal(e.name, 'fast-transport-belt')
        const pos =
          x === -1 || x === 46
            ? { x: x === -1 ? -6.5 : 6.5, y: cy + slots.get(y) }
            : { x: slots.get(x), y: cy + (y === -1 ? -6.5 : 6.5) }
        const outside = grid.hit(pos)
        assert.equal(outside?.name, 'fast-transport-belt')
        assert.equal(outside.direction, e.direction)
      }
      if (!e.name.endsWith('inserter')) continue
      const [dx, dy] = [
        [0, -1],
        [1, 0],
        [0, 1],
        [-1, 0],
      ][(e.direction || 0) / 4]
      const reach = e.name === 'fast-inserter' ? 1 : 2
      const ends = [-reach, reach].map(
        (k) => inside.hit({ x: x + 0.5 + k * dx, y: y + 0.5 + k * dy })?.name,
      )
      assert.ok(ends.includes('assembling-machine-2'))
      assert.ok(
        ends.every((n) => n === 'assembling-machine-2' || n === 'fast-transport-belt'),
        x + ',' + y,
      )
    }
  }
})
test('four-pack rate includes internal engines, both oil paths and the 2.1 piercing recipe', async () => {
  const root = await read('Science-four.txt')
  for (const p of pages(root)) {
    const plan = production(root, p)
    assert.deepEqual(
      plan.fields.map(([, v]) => v),
      [1.875, 2.25, 22.5, 7.5, 7.5, 2.25, 0.75, 1.5],
    )
    assert.equal(evaluate(plan).rate * 60, 90)
    assert.equal(evaluate(plan, [1]).rate * 60, 48)
    assert.equal(evaluate(plan, [undefined, undefined, 15]).rate * 60, 60)
    for (const [oilMode, target] of [
      ['basic', 27.216],
      ['cracking', 58.968],
    ]) {
      const oil = production(root, p, { oilMode })
      assert.ok(Math.abs(evaluate(oil).rate * 60 - target) < 1e-7)
      assert.equal(evaluate(oil).limit, 'Crude oil')
      const v = oil.fields.map(([, n]) => n)
      v[8] = 0
      assert.equal(evaluate(oil, v).rate, 0)
    }
  }
  const [a, b] = pages(root)
  a.entities.splice(
    a.entities.findIndex((e) => e.recipe === 'engine-unit'),
    1,
  )
  assert.equal(evaluate(production(root, b)).rate * 60, 85.5)
  b.entities.splice(
    b.entities.findIndex((e) => e.recipe === 'piercing-rounds-magazine'),
    1,
  )
  assert.equal(evaluate(production(root, a)).rate * 60, 60)
})

test('paired factory books show both interiors and the exterior in blueprint order', async () => {
  const science = pages(await read('Science-four.txt'))
  const chips = pages(await read('Twin-factories.txt'))
  assert.deepEqual(factoryViews(science), ['Lower A', 'Upper B', 'Outside'])
  assert.deepEqual(factoryViews(chips), ['Left', 'Right', 'Outside'])
  for (const pair of [science, chips]) {
    for (const interior of pair.slice(0, 2))
      assert.ok(interior.entities.some((e) => e.name === 'assembling-machine-2'))
    assert.equal(pair[2].entities.filter((e) => e.name === 'factory-2').length, 2)
    assert.equal(factoryViews(pair.toReversed()), null)
  }
  assert.equal(factoryViews(pages(await read('Nauvis-book.txt'))), null)
  assert.equal(factoryViews([science[1]]), null)
})

test('small steel fits Factory 1 and connects every furnace to both feeds and an exit', async () => {
  const { blueprint: b } = await read('Steel-small.txt')
  const grid = verifyTiles(b)
  assert.deepEqual(bounds(b), { x: -1, y: 3, w: 32, h: 23 })
  assert.deepEqual(
    b.entities
      .filter(({ position: p }) => p.x < 0 || p.x > 30)
      .map((e) => [e.position.x, e.position.y, e.name, e.direction]),
    [
      [-0.5, 5.5, 'fast-transport-belt', 4],
      [-0.5, 9.5, 'fast-transport-belt', 4],
      [30.5, 20.5, 'fast-transport-belt', 4],
    ],
  )
  assert.deepEqual(
    ports(b).map((p) => [p.id, p.output]),
    [
      ['iron-plate', false],
      ['coal', false],
      ['steel-plate', true],
    ],
  )
  const machines = new Map(b.entities.filter((e) => e.name === 'steel-furnace').map((e) => [e, []]))
  assert.equal(machines.size, 48)
  for (const arm of b.entities.filter((e) => e.name.endsWith('inserter'))) {
    const { x, y } = arm.position
    const dy = (arm.direction === 8 ? -1 : 1) * (arm.name === 'fast-inserter' ? 1 : 2)
    const from = grid.hit({ x, y: y - dy })
    const to = grid.hit({ x, y: y + dy })
    if (machines.has(to)) {
      assert.equal(from?.name, 'fast-transport-belt')
      const row = from.position.y
      assert.ok([8.5, 9.5, 19.5, 20.5].includes(row))
      machines.get(to).push(row === 8.5 || row === 20.5 ? 'iron' : 'coal')
    } else {
      assert.equal(to?.name, 'fast-transport-belt')
      assert.ok([3.5, 14.5, 25.5].includes(to.position.y))
      machines.get(from).push('steel')
    }
  }
  for (const items of machines.values()) assert.deepEqual(items.sort(), ['coal', 'iron', 'steel'])
})

test('small steel accounts for fuel, furnace count and the twin science draw', async () => {
  const root = await read('Steel-small.txt')
  const model = production(root, root.blueprint)
  assert.deepEqual(model.fields, [
    ['Iron plates', 30],
    ['Coal', 1.08],
  ])
  assert.equal(evaluate(model).rate, 6)
  assert.deepEqual(evaluate(model).details.at(-1), ['After twin science', 247.5, '/min'])
  assert.equal(evaluate(model, [9.375]).rate, 1.875)
  assert.equal(evaluate(model, [15]).limit, 'Iron plates')
  assert.equal(evaluate(model, [30, 0.54]).limit, 'Coal')
  assert.ok(Math.abs(evaluate(model, [30, 0.54]).rate - 3) < 1e-9)
  assert.deepEqual(evaluate(model, [0]).details.at(-1), ['Science shortfall', 112.5, '/min'])
  root.blueprint.entities.splice(
    root.blueprint.entities.findIndex((e) => e.name === 'steel-furnace'),
    1,
  )
  assert.equal(evaluate(production(root, root.blueprint)).rate, 47 / 8)
})

test('brick Factory 1 overlaps the two southbound mine exits and its pole', async () => {
  const [site, floor] = pages(await read('Brick-small.txt'))
  assert.deepEqual(factoryViews([site, floor]), ['Outside', 'Inside'])
  const outside = verifyTiles(site)
  assert.equal(outside.hit({ x: 0, y: 0 }).name, 'factory-1')
  const mine = (await read('Coal-west.txt')).blueprint
  const exit = mine.entities.filter((e) => e.position.x <= -12.5)
  assert.equal(exit.length, 5)
  for (const e of exit) {
    const overlap = outside.hit({ x: e.position.y - 11, y: -e.position.x - 18 })
    assert.equal(overlap.name, e.name)
    if (e.name === 'fast-transport-belt') assert.equal(overlap.direction, 8)
  }
  const grid = verifyTiles(floor)
  assert.deepEqual(bounds(floor), { x: 3, y: -1, w: 25, h: 32 })
  for (const p of [site, floor])
    assert.deepEqual(
      ports(p).map((m) => [m.id, m.output]),
      [
        ['stone', false],
        ['stone', false],
        ['stone-brick', true],
      ],
    )
  for (const [x, insideX] of [
    [1.5, 20.5],
    [2.5, 24.5],
  ]) {
    assert.equal(outside.hit({ x, y: -4.5 }).direction, 8)
    assert.equal(grid.hit({ x: insideX, y: -0.5 }).direction, 8)
  }
  assert.equal(outside.hit({ x: 1.5, y: 4.5 }).direction, 8)
  assert.equal(grid.hit({ x: 20.5, y: 30.5 }).direction, 8)
  assert.ok(!outside.hit({ x: 2.5, y: 4.5 }))
  assert.ok(!grid.hit({ x: 24.5, y: 30.5 }))
  const loads = new Map(
    floor.entities.filter((e) => e.name === 'electric-furnace').map((e) => [e, []]),
  )
  assert.equal(loads.size, 24)
  assert.equal(floor.entities.filter((e) => e.name === 'steel-furnace').length, 0)
  for (const e of floor.entities.filter((e) => e.name.endsWith('inserter'))) {
    assert.equal(e.name, 'fast-inserter')
    const { x, y } = e.position
    const dx = e.direction === 12 ? 1 : -1
    const from = grid.hit({ x: x - dx, y }),
      to = grid.hit({ x: x + dx, y })
    if (loads.has(to)) {
      assert.equal(from.name, 'fast-transport-belt')
      assert.ok([9.5, 21.5].includes(from.position.x))
      loads.get(to).push('stone')
    } else {
      assert.ok([3.5, 15.5, 27.5].includes(to.position.x))
      assert.equal(to.direction, 8)
      loads.get(from).push('brick')
    }
  }
  for (const items of loads.values()) assert.deepEqual(items.sort(), ['brick', 'stone'])
})

test('electric brick book shares the mine limit, furnace draw and science demand across pages', async () => {
  const root = await read('Brick-small.txt')
  const [site, floor] = pages(root)
  for (const bp of [site, floor]) {
    const model = production(root, bp)
    assert.deepEqual(model.fields, [['Stone (both belts)', 30]])
    assert.equal(evaluate(model).rate * 60, 900)
    const quarry = evaluate(model, [16])
    assert.equal(quarry.rate * 60, 480)
    assert.deepEqual(quarry.details.at(-1), ['After twin science', 30, '/min'])
    assert.deepEqual(quarry.details.at(-2), ['Furnace power', 2.448, 'MW'])
    assert.equal(evaluate(model, [0]).rate, 0)
  }
  floor.entities.splice(
    floor.entities.findIndex((e) => e.name === 'electric-furnace'),
    1,
  )
  assert.equal(evaluate(production(root, site)).rate, 23 / 1.6)
})

test('saved brick floors with steel furnaces still use their original fuel calculation', () => {
  const root = empty('Brick | Small factory')
  const b = root.blueprint
  b.entities = Array.from({ length: 24 }, () => ({ name: 'steel-furnace' }))
  const model = production(root, b)
  assert.deepEqual(model.fields, [
    ['Stone (both belts)', 30],
    ['Coal', 0.54],
  ])
  assert.equal(evaluate(model, [30, 0.27]).limit, 'Coal')
  assert.equal(evaluate(model, [30, 0]).rate, 0)
})
