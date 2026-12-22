export const version = 2 * 2 ** 48 + 2 ** 32 + 25 * 65536
export const empty = (label) => ({ blueprint: { item: 'blueprint', label, version, entities: [] } })
export const catalog = {
  Logistics:
    'transport-belt fast-transport-belt express-transport-belt splitter underground-belt fast-underground-belt express-underground-belt fast-splitter inserter fast-inserter long-handed-inserter bulk-inserter express-splitter small-electric-pole medium-electric-pole substation',
  Production:
    'assembling-machine-1 assembling-machine-2 assembling-machine-3 electric-mining-drill stone-furnace steel-furnace electric-furnace lab',
  Fluids:
    'pipe pipe-to-ground pump storage-tank pumpjack oil-refinery chemical-plant offshore-pump',
  Storage:
    'wooden-chest iron-chest steel-chest passive-provider-chest requester-chest storage-chest buffer-chest active-provider-chest',
  Power: 'big-electric-pole solar-panel accumulator steam-engine boiler small-lamp radar roboport',
  Factory: 'factory-1 factory-2 factory-3 display-panel',
}
export const names = Object.values(catalog).flatMap((s) => s.split(' '))
export const label = (s) =>
  String(s || 'Untitled')
    .replaceAll('-', ' ')
    .replace(/^./, (c) => c.toUpperCase())
export const isArm = (n) => n.endsWith('inserter')
export const belt = (n) => n.endsWith('transport-belt')
export const hasRecipe = (n) =>
  /assembling-machine|^oil-refinery$|^chemical-plant$|centrifuge|foundry|electromagnetic-plant|cryogenic-plant/.test(
    n,
  )
export const sizes = Object.create(null)
for (const [s, list] of Object.entries({
  2: 'stone-furnace steel-furnace accumulator big-electric-pole substation gun-turret laser-turret small-worm-turret',
  3: 'assembling-machine-1 assembling-machine-2 assembling-machine-3 electric-mining-drill electric-furnace lab storage-tank pumpjack chemical-plant solar-panel radar centrifuge electric-energy-interface beacon electromagnetic-plant',
  4: 'roboport',
  5: 'oil-refinery nuclear-reactor foundry cryogenic-plant',
  8: 'factory-1',
  12: 'factory-2',
  16: 'factory-3',
}))
  for (const n of list.split(' ')) sizes[n] = [+s, +s]
Object.assign(sizes, {
  pump: [1, 2],
  boiler: [3, 2],
  'steam-engine': [3, 5],
  'steam-turbine': [3, 5],
  'offshore-pump': [1, 2],
  'train-stop': [2, 2],
  'cargo-wagon': [2, 6],
  locomotive: [2, 6],
})
export function size(e) {
  const [w, h] = e.name.endsWith('splitter') ? [2, 1] : sizes[e.name] || [1, 1]
  return (e.direction || 0) % 8 === 4 ? [h, w] : [w, h]
}
export function rect(e) {
  const [w, h] = size(e)
  return { x: e.position.x - w / 2, y: e.position.y - h / 2, w, h }
}
export function bounds(b) {
  let x = Infinity,
    y = Infinity,
    r = -Infinity,
    t = -Infinity
  const include = (a, c, w, h) => {
    x = Math.min(x, a)
    y = Math.min(y, c)
    r = Math.max(r, a + w)
    t = Math.max(t, c + h)
  }
  for (const e of b.entities || []) {
    const a = rect(e)
    include(a.x, a.y, a.w, a.h)
  }
  for (const tile of b.tiles || []) include(tile.position.x, tile.position.y, 1, 1)
  return x === Infinity ? { x: 0, y: 0, w: 0, h: 0 } : { x, y, w: r - x, h: t - y }
}
export function pages(data) {
  const list = []
  function walk(d, depth) {
    if (depth > 25) throw Error('Book is nested too deeply.')
    if (d?.blueprint) {
      if (typeof d.blueprint !== 'object' || Array.isArray(d.blueprint))
        throw Error('Invalid blueprint.')
      list.push(d.blueprint)
    } else if (d?.blueprint_book) {
      const b = d.blueprint_book
      if ((b.label != null && typeof b.label !== 'string') || !Array.isArray(b.blueprints))
        throw Error('Invalid book.')
      for (const child of b.blueprints) walk(child, depth + 1)
    }
  }
  walk(data, 0)
  return list
}
async function stream(bytes, compress) {
  const pipeline = compress ? new CompressionStream('deflate') : new DecompressionStream('deflate')
  const reader = new Blob([bytes]).stream().pipeThrough(pipeline).getReader()
  const chunks = []
  let length = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    length += value.length
    if (length > 32 * 1024 * 1024) {
      await reader.cancel()
      throw Error('This blueprint is too large.')
    }
    chunks.push(value)
  }
  return new Uint8Array(await new Blob(chunks).arrayBuffer())
}
export async function encode(data) {
  const buf = await stream(new TextEncoder().encode(JSON.stringify(data)), true)
  let raw = ''
  for (let i = 0; i < buf.length; i += 16384)
    raw += String.fromCharCode(...buf.subarray(i, i + 16384))
  return '0' + btoa(raw)
}
export async function decode(text) {
  const input = text.trim()
  if (input.length > 32 * 1024 * 1024) throw Error('This file is too large.')
  let root
  try {
    if (input.startsWith('{')) root = JSON.parse(input)
    else {
      if (input[0] !== '0') throw Error()
      const raw = atob(input.slice(1).replace(/\s/g, ''))
      const buf = new Uint8Array(raw.length)
      for (let i = 0; i < raw.length; i++) buf[i] = raw.charCodeAt(i)
      root = JSON.parse(new TextDecoder().decode(await stream(buf, false)))
    }
  } catch {
    throw Error('Paste a complete Factorio string or blueprint JSON.')
  }
  return validate(root)
}

// Stored drafts and imported strings must be safe to open before replacing the canvas.
export function validate(root) {
  const all = pages(root)
  if (!all.length) throw Error('No blueprints found in this file.')
  const valid = (e) =>
    typeof e?.name === 'string' &&
    e.name.length > 0 &&
    ['x', 'y'].every((k) => Number.isFinite(e.position?.[k]) && Math.abs(e.position[k]) < 1e8)
  for (const p of all) {
    if (p.label != null && typeof p.label !== 'string') throw Error('Invalid label.')
    for (const key of ['entities', 'tiles']) {
      if (p[key] != null && (!Array.isArray(p[key]) || !p[key].every(valid)))
        throw Error('Invalid ' + key + '.')
    }
    if (
      p.entities?.some(
        (e) =>
          (e.recipe != null && typeof e.recipe !== 'string') ||
          (e.type != null && typeof e.type !== 'string') ||
          !Number.isSafeInteger(e.entity_number) ||
          e.entity_number < 1 ||
          (e.direction != null &&
            (!Number.isInteger(e.direction) || e.direction < 0 || e.direction > 15)),
      )
    )
      throw Error('Invalid entity ID or direction.')
    if (new Set(p.entities?.map((e) => e.entity_number)).size !== (p.entities?.length || 0))
      throw Error('Duplicate entity IDs.')
    if (p.wires && (!Array.isArray(p.wires) || !p.wires.every(Array.isArray)))
      throw Error('Invalid wires.')
  }
  return root
}

// Keep previously saved fuel-burning brick floors usable alongside the electric version.
export function isBrickFloor(bp) {
  return bp.label === 'Brick | Electric furnaces' || bp.label === 'Brick | Small factory'
}

export function factoryViews(list) {
  if (list.length === 2 && list[0].label === 'Site | Stone to brick' && isBrickFloor(list[1]))
    return ['Outside', 'Inside']
  if (list.length !== 3) return null
  const [a, b, site] = list.map((p) => p.label)
  if (site === 'Site | Twin science' && a === 'A | Red + green' && b === 'B | Blue + military')
    return ['Lower A', 'Upper B', 'Outside']
  if (
    site === 'PAIR | green to red' &&
    a === 'GREEN | circuits + cable' &&
    b === 'RED | 112 assemblers'
  )
    return ['Left', 'Right', 'Outside']
  return null
}

// Port legends live outside the exported game data. Hide them when the layout no longer matches.
export function ports(bp) {
  const b = bounds(bp),
    labels = []
  const add = (x, y, id, side = 'left', output = false, scale = 1, offsetY = 0) => {
    const px = b.x + x,
      py = b.y + y
    if (
      !bp.entities?.some(
        (e) => e.position.x === px && e.position.y === py && (belt(e.name) || e.name === 'pipe'),
      )
    )
      return
    const offset =
      side === 'left' ? [-1, 0] : side === 'right' ? [1, 0] : side === 'top' ? [0, -1] : [0, 1]
    const [dx, dy] = offset
    labels.push({ x: px + dx * 1.36, y: py + dy * 1.36 + offsetY, id, dx, dy, output, scale })
  }
  if (bp.label?.startsWith('Coal | West |') && b.w === 35 && b.h === 33) {
    if (bp.label.includes('Two')) add(0.5, 15.5, 'coal', 'left', true, 0.77)
    add(0.5, 16.5, 'coal', 'left', true, 0.77)
  }
  if (bp.label === 'Green circuits' && b.w === 23 && b.h === 12) {
    add(0.5, 0.5, 'copper-plate')
    add(0.5, 11.5, 'iron-plate')
    add(22.5, 10.5, 'electronic-circuit', 'right', true)
  }
  const plate = (i) => (i % 3 === 1 ? 'iron-plate' : 'copper-plate')
  const green = (i) => (i % 3 === 1 ? 'electronic-circuit' : 'copper-cable')
  if (b.w === 48 && b.h === 46) {
    const rows = [4.5, 9.5, 14.5, 31.5, 36.5, 41.5]
    if (bp.label === 'GREEN | circuits + cable')
      rows.forEach((y, i) => {
        add(0.5, y, plate(i))
        add(47.5, y, green(i), 'right', true)
      })
    if (bp.label === 'RED | 112 assemblers') {
      rows.forEach((y, i) => add(0.5, y, i % 3 === 1 ? [green(i), 'plastic-bar'] : green(i)))
      add(47.5, 14.5, 'advanced-circuit', 'right', true)
    }
  }
  if (bp.label === 'PAIR | green to red' && b.w === 44 && b.h === 20) {
    ;[5.5, 6.5, 7.5, 12.5, 13.5, 14.5].forEach((y, i) => add(0.5, y, plate(i), 'left', false, 0.76))
    add(22.5, 0.5, 'plastic-bar', 'top')
    add(22.5, 19.5, 'plastic-bar', 'bottom')
    add(43.5, 7.5, 'advanced-circuit', 'right', true)
  }
  if (bp.label === 'First oil | Plastic + sulfur' && b.w === 18 && b.h === 20) {
    add(8.5, 0.5, 'crude-oil', 'top')
    add(0.5, 12.5, 'water')
    add(17.5, 14.5, 'coal', 'right')
    add(0.5, 17.5, 'sulfur', 'left', true)
    add(0.5, 19.5, 'plastic-bar', 'left', true)
  }
  if (bp.label === 'A | Red + green' && b.w === 48 && b.h === 46) {
    const feed = [
      'iron-plate',
      'steel-plate',
      'iron-plate',
      'electronic-circuit',
      'copper-plate',
      'iron-plate',
    ]
    ;[5.5, 10.5, 15.5, 32.5, 37.5, 42.5].forEach((y, i) => add(0.5, y, feed[i]))
    add(42.5, 0.5, 'engine-unit', 'top', true)
    add(47.5, 32.5, ['automation-science-pack', 'logistic-science-pack'], 'right', true)
  }
  if (bp.label === 'B | Blue + military' && b.w === 48 && b.h === 48) {
    const feed = ['iron-plate', 'coal', 'stone-brick', 'advanced-circuit', 'sulfur']
    ;[5.5, 10.5, 15.5, 32.5, 37.5].forEach((y, i) => add(0.5, y, feed[i]))
    add(37.5, 0.5, 'copper-plate', 'top')
    add(42.5, 0.5, 'steel-plate', 'top')
    add(42.5, 47.5, 'engine-unit', 'bottom')
    add(47.5, 32.5, ['military-science-pack', 'chemical-science-pack'], 'right', true)
  }
  if (bp.label === 'Site | Twin science' && b.w === 43 && b.h === 39) {
    const feed = [
      'steel-plate',
      'copper-plate',
      'iron-plate',
      'coal',
      'stone-brick',
      'advanced-circuit',
      'sulfur',
      'electronic-circuit',
    ]
    ;[0.5, 4.5, 8.5, 9.5, 10.5, 15.5, 16.5, 35.5].forEach((y, i) =>
      add(0.5, y, feed[i], 'left', false, 0.77),
    )
    add(42.5, 24.5, ['military-science-pack', 'chemical-science-pack'], 'right', true, 0.87, -0.62)
    add(42.5, 25.5, ['automation-science-pack', 'logistic-science-pack'], 'right', true, 0.87, 0.62)
  }
  if (bp.label === 'Site | Stone to brick' && b.w === 8 && b.h === 13) {
    add(5.5, 0.5, 'stone', 'top', false, 0.77)
    add(6.5, 0.5, 'stone', 'top', false, 0.77)
    add(5.5, 12.5, 'stone-brick', 'bottom', true, 0.77)
    add(6.5, 12.5, 'coal', 'bottom', false, 0.77)
  }
  if (bp.label === 'Brick | Electric furnaces' && b.w === 25 && b.h === 32) {
    add(17.5, 0.5, 'stone', 'top')
    add(21.5, 0.5, 'stone', 'top')
    add(17.5, 31.5, 'stone-brick', 'bottom', true)
  }
  if (bp.label === 'Brick | Small factory' && b.w === 16 && b.h === 32) {
    add(11.5, 0.5, 'stone', 'top')
    add(15.5, 0.5, 'stone', 'top')
    add(11.5, 31.5, 'stone-brick', 'bottom', true)
    add(15.5, 31.5, 'coal', 'bottom')
  }
  if (bp.label === 'Steel | Small factory' && b.w === 32 && b.h === 23) {
    add(0.5, 2.5, 'iron-plate')
    add(0.5, 6.5, 'coal')
    add(31.5, 17.5, 'steel-plate', 'right', true)
  }
  if (bp.label === 'Research | 165 labs' && b.w === 47 && b.h === 46) {
    add(0.5, 36.5, ['chemical-science-pack', 'military-science-pack'])
    add(0.5, 41.5, ['logistic-science-pack', 'automation-science-pack'])
  }
  if (bp.label === 'Plastic | Three wells' && b.w === 18 && b.h === 20) {
    add(8.5, 0.5, 'crude-oil', 'top')
    add(17.5, 14.5, 'coal', 'right')
    add(0.5, 19.5, 'plastic-bar', 'left', true)
  }
  return labels
}
export function starter() {
  const root = empty('Green circuits')
  const bp = root.blueprint
  bp.icons = [{ index: 1, signal: { type: 'item', name: 'electronic-circuit' } }]
  bp.description =
    'Copper plates east on top. Iron plates east along the bottom. Green circuits out on the belt above iron.'
  const put = (name, x, y, direction = 0, options = {}) =>
    bp.entities.push({
      entity_number: bp.entities.length + 1,
      name,
      position: { x: x + 0.5, y: y + 0.5 },
      direction,
      ...options,
    })
  for (let x = 0; x <= 22; x++) {
    if (x <= 20) put('transport-belt', x, 0, 4)
    if (x <= 19) put('transport-belt', x, 11, 4)
    if (x >= 4) put('transport-belt', x, 10, 4)
  }
  for (const start of [2, 12]) {
    for (let i = 0; i < 3; i++) {
      let x = start + 3 * i + 1
      put('assembling-machine-2', x, 3, 0, { recipe: 'copper-cable' })
      put('fast-inserter', i === 1 ? x - 1 : x, 1, 0)
    }
    for (const x of [start + 2, start + 6]) {
      put('assembling-machine-2', x, 7, 0, { recipe: 'electronic-circuit' })
      for (const off of [-1, 0, 1]) put('fast-inserter', x + off, 5, 0)
      put('fast-inserter', x, 9, 0)
      for (const off of [-1, 1]) put('long-handed-inserter', x + off, 9, 8)
    }
  }
  bp.wires = []
  for (const y of [2, 8]) {
    let last
    for (const x of [1, 6, 11, 16, 21]) {
      let id = put('medium-electric-pole', x, y === 2 && (x === 6 || x === 16) ? 1 : y)
      if (last) bp.wires.push([last, 5, id, 5])
      if (y === 8) bp.wires.push([id - 5, 5, id, 5])
      last = id
    }
  }
  return root
}

// Small groups of tiles keep pointer hit tests local, even on a large book page.
export function spatialIndex(entities = []) {
  const bins = new Map()
  let last = 0
  function visit(r, fn) {
    for (let x = Math.floor(r.x / 8); x < Math.ceil((r.x + r.w) / 8); x++) {
      for (let y = Math.floor(r.y / 8); y < Math.ceil((r.y + r.h) / 8); y++) {
        if (fn(x + ',' + y)) return true
      }
    }
    return false
  }
  function insert(e) {
    last = Math.max(last, e.entity_number)
    visit(rect(e), (key) => {
      if (!bins.has(key)) bins.set(key, new Set())
      bins.get(key).add(e)
    })
  }
  for (const e of entities) insert(e)
  return {
    insert,
    next: () => last + 1,
    remove(e) {
      visit(rect(e), (k) => {
        bins.get(k)?.delete(e)
      })
    },
    hit(p) {
      const bin = bins.get(Math.floor(p.x / 8) + ',' + Math.floor(p.y / 8))
      let found
      for (const e of bin || []) {
        const a = rect(e)
        if (p.x >= a.x && p.x < a.x + a.w && p.y >= a.y && p.y < a.y + a.h) found = e
      }
      return found
    },
    conflicts(group, ignore) {
      return group.some((e) => {
        const a = rect(e)
        return visit(a, (key) => {
          for (const t of bins.get(key) || []) {
            if (ignore?.has(t)) continue
            const b = rect(t)
            if (a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y)
              return true
          }
        })
      })
    },
  }
}

// Keep old edits, but never auto-open the demo that earlier versions saved on first visit.
export function shouldResume(id, root) {
  if (!root || !pages(root).some((p) => p.entities?.length || p.tiles?.length)) return false
  return id !== 'green-circuits' || JSON.stringify(root) !== JSON.stringify(starter())
}
