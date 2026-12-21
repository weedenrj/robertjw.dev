// Original 64-unit illustrations. Rasterize each design once, on first use.
import { names, belt, isArm } from './core.mjs'
const ink = '#0a1119',
  steel = '#99aebe',
  gold = '#ffb343',
  blue = '#50b7fc',
  red = '#ff655f',
  green = '#75de80'
const parts = new Set([
  ...names,
  ...'iron-plate copper-plate steel-plate plastic-bar electronic-circuit advanced-circuit processing-unit copper-cable iron-gear-wheel engine-unit electric-engine-unit coal stone stone-brick iron-ore copper-ore sulfur crude-oil water petroleum-gas basic-oil-processing advanced-oil-processing lubricant sulfuric-acid automation-science-pack logistic-science-pack chemical-science-pack military-science-pack utility-science-pack production-science-pack blueprint'.split(
    ' ',
  ),
])
const images = new Map(),
  urls = new Map()
export function artwork(name) {
  const id = parts.has(name) ? name : 'unknown'
  if (!images.has(id)) images.set(id, draw(id))
  return images.get(id)
}
export function imageURL(name) {
  const id = parts.has(name) ? name : 'unknown'
  if (!urls.has(id)) urls.set(id, artwork(id).toDataURL())
  return urls.get(id)
}
export const armColor = (n) =>
  n === 'fast-inserter'
    ? blue
    : n === 'long-handed-inserter'
      ? red
      : n === 'bulk-inserter'
        ? green
        : gold
export const tier = (n) => (n.startsWith('fast-') ? red : n.startsWith('express-') ? blue : gold)
function draw(n) {
  const img = document.createElement('canvas')
  img.width = img.height = n.startsWith('factory-')
    ? 384
    : /machine|plant|refinery|tank|furnace/.test(n)
      ? 192
      : 96
  const c = img.getContext('2d')
  c.scale(img.width / 64, img.height / 64)
  c.lineJoin = 'round'
  c.lineCap = 'round'
  const grad = (a, b, z) => {
    const g = c.createLinearGradient(0, 0, 14, 62)
    g.addColorStop(0, a)
    if (z) g.addColorStop(0.44, z)
    g.addColorStop(1, b)
    return g
  }
  const metal = grad('#d5e3eb', '#455361', '#7f96ad')
  const gunmetal = grad('#637684', '#202b3b', '#435469')
  function paint(shape, fill, stroke = ink, w = 2) {
    if (fill) {
      c.fillStyle = fill
      c.fill(shape)
    }
    if (stroke) {
      c.lineWidth = w
      c.strokeStyle = stroke
      c.stroke(shape)
    }
  }
  function box(x, y, w, h, r, ...a) {
    const s = new Path2D()
    s.roundRect(x, y, w, h, r)
    paint(s, ...a)
  }
  function dot(x, y, r, ...a) {
    const s = new Path2D()
    s.arc(x, y, r, 0, Math.PI * 2)
    paint(s, ...a)
  }
  function path(d, ...a) {
    paint(new Path2D(d), ...a)
  }
  const line = (d, s, w = 2) => path(d, null, s, w)
  const word = (str, y = 38, r = 18, color = '#eeeff1') => {
    c.textAlign = 'center'
    c.fillStyle = color
    c.font = 'bold ' + r + 'px monospace'
    c.fillText(str, 32, y, 50)
  }
  function gear(x, y, r, k) {
    c.save()
    c.translate(x, y)
    c.scale(r / 18, r / 18)
    for (let i = 0; i < 8; i++) {
      c.rotate(Math.PI / 4)
      box(-4, -19, 8, 10, 1, k)
    }
    dot(0, 0, 14, k)
    dot(0, 0, 6, ink, k, 2)
    c.restore()
  }
  const chassis = (color) => {
    box(2, 4, 60, 59, 5, '#182431')
    box(2, 1, 60, 58, 5, gunmetal)
    box(6, 5, 52, 50, 3, '#17222f', '#95acc1', 1)
    for (const x of [3, 53]) {
      box(x, 12, 8, 36, 2, grad(color, '#293951', color), ink, 1.5)
      for (const y of [16, 20, 24, 43]) line('M' + (x + 1) + ' ' + y + 'h6', '#14202d92', 1.5)
      for (const y of [6, 54]) dot(x + 4, y, 2.35, metal, ink, 1)
    }
    for (const y of [5, 51]) box(15, y, 34, 4, 1, color, ink, 1)
  }
  if (n.startsWith('assembling-machine')) {
    const k = [steel, blue, green][Number(n.at(-1)) - 1]
    chassis(k)
    box(12, 10, 40, 40, 5, gunmetal)
    for (let i = 15; i < 50; i += 4) line('M15 ' + i + 'h34', '#121d2b', 1.4)
    gear(26, 25, 13, '#adc5d3')
    gear(40, 37, 9, steel)
    box(13, 41, 12, 7, 1, ink, null)
    for (const x of [16, 21]) dot(x, 44, 1.5, x === 16 ? green : gold, null)
    for (const x of [14, 44]) box(x, 4, 6, 5, 1, metal, ink, 1)
    line('M10 52H54', '#e3edff55', 1)
  } else if (n.endsWith('circuit') || n === 'processing-unit') {
    const k = n === 'electronic-circuit' ? green : n === 'advanced-circuit' ? red : blue
    box(3, 10, 58, 47, 5, '#172126')
    box(4, 7, 56, 46, 5, grad(k, '#142731'), ink, 3)
    box(7, 10, 50, 40, 3, null, k, 1)
    for (const y of [17, 27, 37, 45]) {
      const d = y < 34 ? 5 : -5
      line('M10 ' + y + 'h7l5 ' + d + 'h9M54 ' + y + 'h-6l-5 ' + d + 'h-9', '#ffe68b', 2.6)
      for (const x of [10, 54]) dot(x, y, 2.3, '#fff1a8', '#6f552b', 1)
    }
    box(23, 19, 18, 22, 2, ink, k, 2)
    box(27, 23, 10, 14, 1, '#364658', null)
  } else if (n === 'copper-cable') {
    for (const [x, y] of [
      [39, 32],
      [32, 33],
      [25, 34],
    ]) {
      c.beginPath()
      c.ellipse(x, y, 17, 21, -0.43, 0, Math.PI * 2)
      for (const [color, w] of [
        [ink, 10],
        ['#ae542d', 7],
        ['#ffad68', 4],
      ]) {
        c.strokeStyle = color
        c.lineWidth = w
        c.stroke()
      }
    }
    line('M9 25q1-10 11-10M30 13l4 2M37 12l5 2', '#ffe6b6', 3)
  } else if (n.endsWith('-plate') || n === 'plastic-bar' || n === 'stone-brick') {
    const k =
      n === 'copper-plate'
        ? '#ffab7e'
        : n === 'iron-plate'
          ? '#bccfe1'
          : n === 'steel-plate'
            ? '#8d9fb0'
            : n === 'stone-brick'
              ? '#c9ac8d'
              : '#e6f4ff'
    for (const y of [7, 0]) {
      c.save()
      c.translate(0, y)
      path('M3 29 36 8 61 22V29L28 51 3 36Z', grad(k, ink))
      path('M3 29 36 8 61 22 28 44Z', k)
      line('M10 29 36 13 48 19', '#ffffff68', 3)
      c.restore()
    }
  } else if (belt(n) || n.endsWith('splitter') || n.endsWith('underground-belt')) {
    const k = tier(n)
    const strip = (y) => {
      box(3, y, 58, 24, 3, metal)
      box(4, y + 4, 56, 16, 1, '#202a35')
      for (let x = 11; x < 54; x += 14) line('M' + x + ' ' + (y + 7) + 'l6 5-6 5', k, 4)
    }
    if (n.endsWith('splitter')) {
      strip(6)
      strip(34)
      box(24, 6, 15, 52, 3, gunmetal)
      for (const y of [12, 19, 26, 33, 40, 47]) line('M28 ' + y + 'h7', k, 3)
    } else {
      strip(22)
      if (n.endsWith('underground-belt')) {
        path('M5 15H36L45 23V49H5Z', k)
        path('M19 46V28Q19 17 31 17Q43 17 43 28V46Z', ink)
        line('M34 32h18m-6-6 6 6-6 6', k, 4)
      }
    }
  } else if (isArm(n)) {
    const k = armColor(n)
    box(4, 45, 34, 12, 4, gunmetal)
    for (const [d, w] of [
      ['M21 47 12 22 38 12', 14],
      ['M21 47 12 22 38 12', 9],
    ])
      line(d, w === 14 ? ink : k, w)
    line('M13 19 35 11', '#fff9da88', 2)
    for (const [x, y] of [
      [21, 46],
      [12, 22],
      [39, 12],
    ]) {
      dot(x, y, 7, metal)
      dot(x, y, 3, ink, null)
    }
    line('M43 15 53 25M58 31 54 22 44 24 42 34 51 38', ink, 8)
    line('M43 15 53 25M58 31 54 22 44 24 42 34 51 38', steel, 4)
  } else if (n.endsWith('electric-pole')) {
    const k = n === 'small-electric-pole' ? '#c38a50' : steel
    path('M21 60 30 10H34L43 60Z', gunmetal)
    line('M26 59 37 44 29 34 35 25M38 59 27 44 35 34 29 25', k, 2.6)
    for (const y of n === 'big-electric-pole' ? [12, 25] : [15]) {
      box(5, y, 54, 5, 2, k)
      for (const x of [11, 32, 53]) box(x - 3, y - 9, 6, 10, 2, metal)
    }
  } else if (n.endsWith('chest')) {
    const k =
      {
        'wooden-chest': '#b87e4a',
        'steel-chest': '#d7ecf9',
        'passive-provider-chest': red,
        'active-provider-chest': '#be91ff',
        'requester-chest': blue,
        'storage-chest': gold,
        'buffer-chest': green,
      }[n] || steel
    box(5, 16, 54, 39, 4, grad(k, '#384556'))
    box(4, 10, 56, 20, 4, k)
    line('M10 15H54', '#fff7', 2)
    for (const x of [11, 47]) box(x, 10, 6, 45, 1, metal, ink, 1)
    box(26, 25, 12, 12, 1, gunmetal)
    dot(32, 30, 2, gold, null)
  } else if (n.startsWith('factory-')) {
    box(1, 5, 62, 56, 2, gunmetal)
    for (let i = 3; i <= 60; i += 4) box(i, 38, 2, 20, 1, metal, null)
    path('M1 42V9L8 1H55L63 9V42L32 34Z', grad('#d76b3a', '#65332e'))
    for (let i = 6; i < 41; i += 3) line('M3 ' + i + 'L32 ' + (i - 6) + 'L61 ' + i, '#54271fb0', 1)
    line('M32 2V34', steel, 2)
    box(24, 45, 16, 18, 2, ink, steel, 1)
    word(n.at(-1), 55, 12, gold)
  } else if (n.endsWith('furnace')) {
    chassis(n === 'stone-furnace' ? '#bc9b75' : n === 'steel-furnace' ? steel : blue)
    path('M15 48V31A17 18 0 0 1 49 31V48Z', ink, steel, 3)
    path('M26 44Q17 39 30 19Q29 28 38 32L41 25Q48 47 26 44Z', '#f27536')
    dot(32, 39, 5, '#ffe56b', null)
  } else if (n.includes('pipe') || n === 'pump' || n === 'offshore-pump') {
    box(20, 4, 24, 56, 5, metal)
    for (const y of [5, 49]) box(15, y, 34, 10, 2, metal)
    if (n === 'pipe-to-ground') {
      box(6, 36, 52, 20, 4, gunmetal)
      box(13, 42, 38, 10, 2, ink)
      path('M24 31 32 21 40 31Z', gold, null)
    } else if (n !== 'pipe') {
      if (n === 'offshore-pump')
        for (const y of [48, 56]) line('M7 ' + y + 'q8 -5 16 0t16 0t16 0', blue, 4)
      dot(32, 31, 17, gunmetal)
      dot(32, 31, 11, ink, steel)
      path('M24 34 32 23 40 34Z', blue, null)
    }
  } else if (n === 'oil-refinery' || n === 'chemical-plant' || n === 'storage-tank') {
    const k = n === 'chemical-plant' ? '#7acabc' : n === 'oil-refinery' ? '#ee955f' : steel
    chassis(k)
    if (n === 'storage-tank') {
      dot(32, 31, 24, metal)
      dot(32, 30, 20, gunmetal)
      dot(32, 30, 14, metal)
    } else {
      for (const x of [9, 26, 43]) {
        const y = x === 26 ? 3 : 12
        box(x, y, 13, 53 - y, 5, metal)
        for (const h of [y + 3, y + 10, 36, 45]) box(x - 1, h, 15, 4, 1, k, ink, 1)
      }
      line('M5 56V31H53V60', ink, 6)
      line('M5 56V31H53V60', k, 3)
    }
  } else if (n === 'solar-panel' || n === 'display-panel' || n === 'blueprint') {
    box(4, 7, 56, 50, 3, grad('#5daffc', '#1c3469'))
    for (const x of [9, 21, 33, 45])
      for (const y of [12, 26, 40]) box(x, y, 10, 12, 1, '#143c70', '#80b5ed', 1)
  } else if (n === 'lab' || n.endsWith('science-pack')) {
    const k =
      {
        'automation-science-pack': red,
        'logistic-science-pack': green,
        'utility-science-pack': gold,
        'production-science-pack': '#d082e5',
        'military-science-pack': steel,
      }[n] || blue
    if (n === 'lab') {
      dot(32, 34, 25, grad('#b7e6fa', '#314979'))
      line('M9 27H55M32 10Q5 38 32 56Q59 38 32 10M9 44H55', steel, 2)
      box(5, 50, 54, 8, 2, metal)
    } else {
      path('M24 6H40V24Q69 55 38 58H26Q-5 55 24 24Z', k)
      line('M21 8H43M20 42l5-7', '#edf4fa', 5)
    }
  } else if (
    ['water', 'crude-oil', 'petroleum-gas', 'sulfuric-acid', 'lubricant'].includes(n) ||
    n.endsWith('oil-processing')
  ) {
    path(
      'M32 4Q14 30 14 40A18 18 0 0 0 50 40Q50 30 32 4Z',
      n === 'water' ? blue : n === 'lubricant' ? green : n === 'sulfuric-acid' ? gold : '#383343',
      steel,
      3,
    )
    line('M23 43q-2-4 2-9', '#fff', 3)
  } else if (['sulfur', 'stone', 'coal', 'iron-ore', 'copper-ore'].includes(n)) {
    const k =
      n === 'sulfur'
        ? '#ffe253'
        : n === 'stone'
          ? '#ccab83'
          : n === 'iron-ore'
            ? steel
            : n === 'coal'
              ? '#434963'
              : '#f18b5e'
    for (const [x, y] of [
      [21, 20],
      [7, 40],
      [34, 42],
    ]) {
      c.save()
      c.translate(x, y)
      path('M-3 7 3-10 18-13 25 0 20 14 5 14Z', k)
      path('M-2 6 13 1 18-12 25 0 20 14 5 14Z', '#10132055', null)
      c.restore()
    }
  } else if (n === 'iron-gear-wheel') gear(32, 32, 27, metal)
  else {
    chassis(steel)
    if (n === 'accumulator' || n === 'substation') path('M35 10 18 35H29L26 54 46 27H34Z', gold)
    else if (n === 'small-lamp') {
      dot(32, 30, 16, gold)
      dot(32, 30, 10, '#fff8d1', null)
    } else if (n === 'pumpjack') {
      line('M19 44 31 16 42 44M15 18 49 12', gold, 5)
      line('M48 12V39', metal, 4)
      dot(17, 24, 7, steel)
    } else if (n === 'electric-mining-drill') {
      line('M17 44 28 18 44 40', gold, 6)
      line('M43 14 44 45M14 13 46 18', steel, 6)
      gear(28, 33, 9, metal)
    } else if (n === 'roboport' || n === 'radar') {
      dot(32, 30, 18, metal)
      dot(32, 30, 11, gunmetal)
      line('M32 30 45 14', gold, 4)
    } else
      word(
        n === 'unknown'
          ? '?'
          : n
              .split('-')
              .map((s) => s[0])
              .join('')
              .toUpperCase(),
      )
  }
  return img
}
