import test from 'node:test'
import assert from 'node:assert/strict'
import { readdir, readFile } from 'node:fs/promises'
import {
  bounds,
  decode,
  encode,
  names,
  pages,
  ports,
  rect,
  starter,
  shouldResume,
  empty,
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
