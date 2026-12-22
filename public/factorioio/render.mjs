import { rect, belt, isArm } from './core.mjs'
import { artwork, armColor, tier } from './art.mjs'
const points = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0],
]

function beltTurn(x, y, q, belts) {
  const feeds = (d) => belts.get(x - points[d][0] + ',' + (y - points[d][1])) === d
  const left = (q + 3) % 4,
    right = (q + 1) % 4
  if (feeds(q) || feeds(left) === feeds(right)) return 0
  return feeds(left) ? 1 : -1
}

// Approximate west/east tile limits for each row of the coal example.
const seam = [
  [2, 11],
  [0, 11],
  [-2, 11],
  [-4, 11],
  [-4, 11],
  [-4, 12],
  [-4, 16],
  [-4, 17],
  [-5, 18],
  [-5, 19],
  [-6, 19],
  [-6, 19],
  [-6, 19],
  [-6, 19],
  [-6, 19],
  [-6, 19],
  [-5, 19],
  [-5, 21],
  [-5, 21],
  [-5, 21],
  [-5, 20],
  [-5, 20],
  [-5, 18],
  [-5, 15],
  [-5, 14],
  [-3, 14],
  [6, 14],
  [7, 13],
  [10, 12],
]
function coalOutline() {
  const path = new Path2D()
  for (let i = 0; i < seam.length; i++) {
    path.lineTo(seam[i][0], i - 1)
    path.lineTo(seam[i][0], i)
  }
  for (let i = seam.length - 1; i >= 0; i--) {
    path.lineTo(seam[i][1] + 1, i)
    path.lineTo(seam[i][1] + 1, i - 1)
  }
  path.closePath()
  return path
}

export function renderer(canvas, getScene) {
  const base = document.querySelector('#surface')
  const scene = base.getContext('2d', { alpha: false }),
    overlay = canvas.getContext('2d')
  let ctx,
    previous,
    prevDrag,
    prevFilter,
    revision = 0,
    occupied,
    belts
  function invalidate() {
    revision++
  }
  const outline = coalOutline()
  const view = { x: 0, y: 0, scale: 36, w: 0, h: 0, grid: true, alt: true }

  let pending = false
  function paint() {
    if (pending) return
    pending = true
    requestAnimationFrame(() => {
      pending = false
      draw(getScene())
    })
  }
  function box(x, y, w, h, r, fill, border, lw = 0.03) {
    ctx.beginPath()
    ctx.roundRect(x, y, w, h, r)
    if (fill) {
      ctx.fillStyle = fill
      ctx.fill()
    }
    if (border) {
      ctx.lineWidth = lw
      ctx.strokeStyle = border
      ctx.stroke()
    }
  }
  function icon(id, x, y, s) {
    ctx.drawImage(artwork(id), x - s / 2, y - s / 2, s, s)
  }
  // Draw each variant once. Rotations and corners share the same geometry.
  const tracks = new Map()
  function conveyor(x, y, q, turn, color) {
    const key = color + q + ',' + turn
    if (!tracks.has(key)) {
      const tile = document.createElement('canvas')
      tile.width = tile.height = 96
      const c = tile.getContext('2d')
      c.translate(48, 48)
      c.scale(96, 96)
      c.rotate((q * Math.PI) / 2)
      c.beginPath()
      if (turn) {
        c.moveTo(-turn * 0.52, 0)
        c.quadraticCurveTo(0, 0, 0, -0.52)
      } else {
        c.moveTo(0, 0.52)
        c.lineTo(0, -0.52)
      }
      for (const [stroke, width] of [
        ['#080f16', 0.97],
        ['#677382', 0.88],
        ['#1b2632', 0.76],
        ['#394554', 0.68],
      ]) {
        c.lineWidth = width
        c.strokeStyle = stroke
        c.stroke()
      }
      if (!turn) {
        for (const y of [-0.38, -0.14, 0.14, 0.38]) {
          c.fillStyle = '#233040'
          c.fillRect(-0.34, y, 0.68, 0.035)
        }
        for (const x of [-0.439, 0.38]) {
          c.fillStyle = '#adb8c5'
          c.fillRect(x, -0.3, 0.06, 0.24)
        }
      } else {
        c.translate(-turn * 0.12, -0.12)
        c.rotate((-turn * Math.PI) / 4)
      }
      for (const y of [-0.17, 0.16]) {
        c.beginPath()
        c.moveTo(-0.23, y + 0.09)
        c.lineTo(0, y - 0.07)
        c.lineTo(0.23, y + 0.09)
        c.strokeStyle = '#16202a'
        c.lineWidth = 0.17
        c.stroke()
        c.strokeStyle = color
        c.lineWidth = 0.104
        c.stroke()
      }
      tracks.set(key, tile)
    }
    ctx.drawImage(tracks.get(key), x - 0.504, y - 0.504, 1.008, 1.008)
  }
  function arrow(x, y, dir, c, r) {
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate((dir * Math.PI) / 8)
    ctx.beginPath()
    ctx.moveTo(0, -r)
    ctx.lineTo(r * 0.82, r * 0.48)
    ctx.lineTo(-r * 0.82, r * 0.48)
    ctx.closePath()
    ctx.fillStyle = c
    ctx.fill()
    ctx.strokeStyle = '#080e15'
    ctx.lineWidth = 0.04
    ctx.stroke()
    ctx.restore()
  }
  function line(x, y, a, b, w, color) {
    ctx.strokeStyle = color
    ctx.lineWidth = w
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(a, b)
    ctx.stroke()
  }
  function entity(e, occupied, belts) {
    let {
      name: n,
      position: { x, y },
      direction: d = 0,
    } = e
    const { w, h } = rect(e),
      q = Math.floor(d / 4) % 4
    const r = Math.min(w, h)
    if (belt(n)) {
      conveyor(x, y, q, beltTurn(x, y, q, belts), tier(n))
      return
    }
    if (isArm(n)) {
      const color = armColor(n)
      ctx.save()
      ctx.translate(x, y)
      ctx.rotate((d * Math.PI) / 8)
      box(-0.33, -0.29, 0.66, 0.57, 0.11, '#283645', '#060d14', 0.06)
      line(-0.21, -0.25, 0.15, 0.11, 0.22, '#090e14')
      line(-0.21, -0.25, 0.15, 0.11, 0.125, color)
      box(-0.09, -0.08, 0.19, 0.18, 0.08, '#bcdaef', '#0c1721', 0.04)
      arrow(0, 0.38, 8, color, 0.235)
      ctx.restore()
      return
    }
    if (n === 'pipe') {
      const offsets = points.filter(([dx, dy]) => occupied.has([x + dx, y + dy].join(',')))
      for (const [dx, dy] of offsets) {
        line(x, y, x + dx * 0.51, y + dy * 0.51, 0.51, '#10151d')
        line(x, y, x + dx * 0.51, y + dy * 0.51, 0.4, '#667786')
        line(x - 0.06, y - 0.06, x + dx * 0.51 - 0.06, y + dy * 0.51 - 0.06, 0.09, '#a9b4ba')
      }
      box(x - 0.26, y - 0.26, 0.52, 0.52, 0.13, '#82939d', '#27303b', 0.065)
      return
    }
    if (n === 'small-electric-pole' || n === 'medium-electric-pole') {
      ctx.drawImage(artwork(n), x - 0.58, y - 1.61, 1.16, 2.1)
      return
    }
    if (n.endsWith('splitter') || n.includes('underground-belt')) {
      ctx.save()
      ctx.translate(x, y)
      ctx.rotate(((d - 4) * Math.PI) / 8)
      ctx.drawImage(
        artwork(n),
        -0.5,
        n.endsWith('splitter') ? -1 : -0.5,
        1,
        n.endsWith('splitter') ? 2 : 1,
      )
      ctx.restore()
    } else ctx.drawImage(artwork(n), x - w / 2, y - h / 2, w, h)
    if (n === 'electric-mining-drill') {
      const [dx, dy] = points[q]
      arrow(x + dx * 1.21, y + dy * 1.21, d, '#ffcc65', 0.37)
    }
    if (view.alt && e.recipe && view.scale * r > 9) {
      const size = Math.min(1.74, r * 0.57)
      box(x - size / 2, y - size / 2, size, size, 0.16, '#111b27', '#080f18', 0.06)
      icon(e.recipe, x, y, size)
    }
    if (
      n.includes('underground-belt') ||
      n.endsWith('splitter') ||
      n === 'pipe-to-ground' ||
      n === 'pump'
    ) {
      arrow(x, y, d, e.type === 'output' ? '#96edb7' : '#ffe09b', 0.36)
      if (e.type) {
        ctx.save()
        ctx.translate(x, y)
        ctx.rotate((d * Math.PI) / 8)
        let a = e.type === 'output' ? 0.39 : -0.39
        line(-0.36, a, 0.36, a, 0.09, '#ffdf72')
        ctx.restore()
      }
    }
    if (n === 'chemical-plant' || n === 'oil-refinery') {
      ctx.save()
      ctx.translate(x, y)
      ctx.rotate((d * Math.PI) / 8)
      if (n === 'chemical-plant') {
        for (const a of [-1, 1]) arrow(a, -1.41, 8, '#7bd4ff', 0.18)
      } else {
        arrow(1, 2.36, 0, '#7bd4ff', 0.19)
        arrow(2, -2.36, 0, '#ffca67', 0.19)
      }
      ctx.restore()
    }
  }
  function draw({ bp, selected, preview, invalid, hover, filter, drag, marquee, annotations, patch }) {
    if (!bp) return
    const { scale: s, x: cx, y: cy, w, h } = view
    const pr = Math.min(2, devicePixelRatio || 1)
    if (canvas.width !== Math.round(w * pr) || canvas.height !== Math.round(h * pr)) {
      canvas.width = Math.round(w * pr)
      canvas.height = Math.round(h * pr)
    }
    const X = w / 2 - cx * s,
      Y = h / 2 - cy * s
    const key = [revision, pr, s, cx, cy, w, h, view.grid, view.alt, patch].join('/')
    // Hover, marquee and placement previews never rebuild the full scene.
    if (key !== previous || prevDrag !== drag || prevFilter !== filter) {
      previous = key
      prevDrag = drag
      prevFilter = filter
      if (base.width !== canvas.width || base.height !== canvas.height) {
        base.width = canvas.width
        base.height = canvas.height
      }
      ctx = scene
      ctx.setTransform(pr, 0, 0, pr, 0, 0)
      ctx.fillStyle = '#111821'
      ctx.fillRect(0, 0, w, h)
      if (view.grid) {
        let step = 1
        while (step * s < 12) step *= 2
        for (let j = 0; j < 2; j++) {
          const ofs = j ? Y : X,
            max = j ? h : w
          for (let a = Math.floor(-ofs / s / step) * step; a * s + ofs <= max; a += step) {
            const i = Math.floor(a * s + ofs) + 0.5
            const c = (a / step) % 5 === 0 ? '#2a3542' : '#1e2935'
            if (j) line(0, i, w, i, 1, c)
            else line(i, 0, i, h, 1, c)
          }
        }
      }
      ctx.translate(X, Y)
      ctx.scale(s, s)
      ctx.imageSmoothingQuality = 'high'
      if (patch) {
        ctx.fillStyle = '#8ed6ff20'
        ctx.fill(outline)
      }
      const ents = bp.entities || [],
        byID = new Map()
      occupied = new Set()
      belts = new Map()
      const visible = (x, y, w, h) =>
        !(x * s + X > wView + 4 || y * s + Y > hView + 4 || (x + w) * s + X < 0 || (y + h) * s + Y < 0)
      const wView = w,
        hView = h
      for (const t of bp.tiles || []) {
        const { x, y } = t.position
        if (visible(x, y, 1, 1)) box(x, y, 1, 1, 0, '#53606a66', '#737c8522')
      }
      for (const e of ents) {
        byID.set(e.entity_number, e)
        if (belt(e.name) || (e.name.endsWith('underground-belt') && e.type === 'output'))
          belts.set(e.position.x + ',' + e.position.y, Math.floor((e.direction || 0) / 4))
        if (e.name === 'pipe' || e.name === 'pipe-to-ground' || e.name === 'pump')
          occupied.add(e.position.x + ',' + e.position.y)
        if (['chemical-plant', 'storage-tank', 'oil-refinery'].includes(e.name)) {
          const a = rect(e)
          for (let i = 0.5; i < a.w; i++)
            for (let j = 0.5; j < a.h; j++) occupied.add(a.x + i + ',' + (a.y + j))
        }
      }

      for (const e of ents) {
        const a = rect(e)
        if (!visible(a.x, a.y - 1.5, a.w, a.h + 1.5)) continue
        if (drag?.has(e) || (filter && e.name !== filter)) ctx.globalAlpha = 0.24
        entity(e, occupied, belts)
        ctx.globalAlpha = 1
      }
      for (const [u, p, v, q] of bp.wires || []) {
        const a = byID.get(u),
          b = byID.get(v)
        if (!a || !b) continue
        const anchor = (e) => e.position.y - (e.name.endsWith('electric-pole') ? 1.14 : 0)
        const x = a.position.x,
          y = anchor(a),
          xx = b.position.x,
          yy = anchor(b)
        ctx.beginPath()
        ctx.moveTo(x, y)
        ctx.quadraticCurveTo((x + xx) / 2, (y + yy) / 2 + 0.82, xx, yy)
        ctx.lineWidth = Math.max(0.032, 0.7 / s)
        ctx.strokeStyle = p === 5 || q === 5 ? '#dc9150a6' : p === 1 ? '#ff625c' : '#55cf82'
        ctx.stroke()
      }
      if (patch) {
        ctx.save()
        ctx.strokeStyle = '#94dbff'
        ctx.lineWidth = 1.5 / s
        ctx.setLineDash([0.32, 0.16])
        ctx.stroke(outline)
        ctx.restore()
        box(0.02, 0.02, 0.96, 0.96, 0.12, '#ffdd3622', '#ffdf48', 2 / s)
      }
      if (view.alt && annotations) {
        for (const { x, y, id, dx, dy, output, scale } of annotations) {
          const ids = [id].flat()
          const w = 1.22 * scale,
            h = w * ids.length
          box(x - w / 2, y - h / 2, w, h, 0.24 * scale, '#151e27', '#536475')
          ids.forEach((n, i) => icon(n, x, y - h / 2 + (i + 0.5) * w, scale))
          const d = dx < 0 ? 4 : dx > 0 ? 12 : dy < 0 ? 8 : 0
          arrow(x - dx * 0.86, y - dy * 0.86, output ? d + 8 : d, '#d6e0ea', 0.19)
        }
      }
    }
    ctx = overlay
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    ctx.setTransform(s * pr, 0, 0, s * pr, X * pr, Y * pr)
    const outlines = filter
      ? (bp.entities || []).filter((e) => e.name === filter).map((e) => [rect(e), true])
      : [...selected].map((e) => [rect(e), true])
    if (hover && !selected.has(hover)) outlines.push([rect(hover), false])
    for (const [a, sel] of outlines)
      box(
        a.x,
        a.y,
        a.w,
        a.h,
        0.08,
        sel ? '#ffab3520' : '#ffffff0b',
        sel ? '#ffb448' : '#acbbc8',
        1.8 / s,
      )
    for (const e of preview || []) {
      const a = rect(e)
      ctx.globalAlpha = 0.76
      entity(e, occupied, belts)
      ctx.globalAlpha = 1
      box(
        a.x,
        a.y,
        a.w,
        a.h,
        0.075,
        invalid ? '#ff534944' : '#91ffaf22',
        invalid ? '#ff574e' : '#6cec94',
        2 / s,
      )
    }
    if (marquee) box(marquee.x, marquee.y, marquee.w, marquee.h, 0, '#ffb44718', '#ffb447', 1 / s)
  }
  return { view, paint, invalidate }
}
