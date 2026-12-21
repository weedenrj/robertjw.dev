import test from 'node:test'
import assert from 'node:assert/strict'
import { readdir, readFile } from 'node:fs/promises'
import { bounds, decode, encode, pages, ports, rect, starter } from '../public/factorioio/core.mjs'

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
