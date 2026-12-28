import { berths, portLock, colors } from './ports.ts'
import { pose } from './ageView.ts'
import type { View } from './render.ts'
import type { Naval, Ship } from './sea.ts'
import { clamp, dist, dir } from './world.ts'

const blue = '#62edff',
  gold = '#ffe27c',
  red = '#ff7357'
// Draw light on the water in separate ripples so the reflection moves with the swell.
function lantern(v: View, x: number, y: number, t: number, color: string, size: number) {
  const c = v.c
  c.save()
  v.light(x, y - 49, size, color + '79')
  v.glint(x, y - 50, 9 + Math.sin(t * 3), '#fff8ce')
  for (let i = 0; i < 10; i++) {
    const a = i * 1.91 + t * 2.3 + x
    c.globalAlpha = (1 - i / 11) * 0.66
    v.oval(x + 11 * Math.sin(a), y + 6 + i * 8, (10 - i) * (2.6 + Math.cos(a)), 2.6, color)
  }
  c.restore()
}
function signalBoat(v: View, n: Naval, t: number) {
  const f = n.ferry
  if (!f || n.aboard) return
  const { c } = v
  const bob = v.reduced ? 0 : Math.sin(t * 2.7) * 5
  c.save()
  for (let j = 0; j < 2; j++) {
    const wave = (t * 0.52 + j * 0.5) % 1
    c.globalAlpha = 1 - wave
    v.oval(f.x, f.y, 78 + 90 * wave, 35 + 43 * wave, '#ffe59a', 4)
  }
  c.restore()
  pose(v, 'armada', 2, f.x, f.y + bob, 93, false, bob * 0.014)
  lantern(v, f.x + 29, f.y + bob - 11, t, '#ffd36b', 120)
  v.text(f.x, f.y - 123, f.name + ' · SOS', '#fff1a4', 28)
}
function vessel(v: View, n: Naval, b: Ship, t: number, target: Ship | undefined) {
  if (b.dead >= 1) return
  const { x, y, art } = b,
    c = v.c
  const fort = art === 11,
    hero = b === n.hero
  const size = hero ? 169 : art === 6 ? 194 : fort ? 212 : art === 1 ? 94 : 121
  const col = hero ? gold : b.red ? red : b === n.merchant ? '#82ff83' : blue
  const wave = t * 2.9 + b.id * 5
  const bob = fort || v.reduced ? 0 : Math.sin(wave) * 4
  const left = Math.cos(b.angle) < 0
  const tilt = fort || v.reduced ? 0 : Math.sin(wave + 0.7) * 0.047 + b.vy * 0.00019
  c.save()
  c.globalAlpha = 1 - b.dead
  v.oval(x, y, size * 0.58, 19, '#051d4180')
  if (b === target || hero) {
    const r = size * 0.75 + Math.sin(t * 4) * 5
    v.oval(x, y, r, r * 0.32, col, 4)
    if (!hero) v.oval(x, y, r + 9, r * 0.32 + 6, col + '88', 2)
  }
  if (art === 7 || (hero && n.boost > 0)) v.light(x, y - 57, 202, art === 7 ? '#ae66ffd0' : '#39edffd0')
  if (b.flash > 0 && !v.reduced) c.filter = 'brightness(180%)'
  pose(v, 'armada', art, x, y + 16 + bob + b.dead * 81, size, !fort && left !== b.red, tilt + b.dead * 0.78)
  c.filter = 'none'
  if (hero && n.aboard) lantern(v, x + (left ? 53 : -53), y + bob, t, '#ffce6c', 117)
  if (!fort && !v.reduced) {
    for (let j = 0; j < 8; j++) {
      const q = (t * 1.8 + j / 8) % 1
      v.oval(
        x + (left ? -1 : 1) * size * (0.51 - q * 0.48),
        y + 9 + bob + Math.sin(j * 5) * 9,
        3 + q * 7,
        2,
        '#b1f5ffc2',
      )
    }
  }
  if (b.hp < b.max * 0.4 && !v.reduced) {
    v.light(x, y - 29, 70, '#ff5723ba')
    for (let i = 0; i < 13; i++) {
      const p = (t * 1.43 + i / 13) % 1
      v.oval(
        x + Math.cos(i * 29) * 31 + p * p * 48,
        y - 28 - 132 * p,
        5 + p * 12,
        8 + p * 14,
        p < 0.22 ? '#ffcc56ed' : p < 0.4 ? '#ef4829be' : '#261f3466',
      )
    }
  }
  if (b.hp) {
    const w = hero || art === 6 ? 137 : 92
    c.fillStyle = '#071327'
    c.fillRect(x - w / 2 - 3, y + 28, w + 6, 13)
    c.fillStyle = col
    c.fillRect(x - w / 2, y + 31, (w * b.hp) / b.max, 7)
    const label = hero
      ? 'Rowan'
      : b === n.merchant
        ? 'Grain ship'
        : art === 6
          ? 'Black flagship'
          : fort
            ? 'Signal fort'
            : ''
    if (label) v.text(x, y - size - 6, label, col, 23)
  }
  c.restore()
}
export function seascape(v: View, n: Naval) {
  const t = v.reduced ? 0 : n.time,
    { c } = v,
    h = n.hero
  const tint = ['#13ceaa24', '#92cfff30', '#54248a42', '#3105576e'][n.index]
  c.fillStyle = tint
  c.fillRect(0, 0, 3226, 2151)
  // Gold at sunset and indigo on the night watch. Draw beneath the danger rings.
  const dusk = clamp((Math.abs(n.g.hour - 12) - 4) / 3, 0, 1)
  if (dusk || n.ferry) {
    c.save()
    const horizon = c.createLinearGradient(0, 0, 720, 2150)
    horizon.addColorStop(0, '#df735035')
    horizon.addColorStop(0.48, '#42276c52')
    horizon.addColorStop(1, '#061639a6')
    c.globalAlpha = n.ferry ? 1 : dusk
    c.fillStyle = horizon
    c.fillRect(0, 0, 3226, 2151)
    c.restore()
  }
  // Wind ripples run with the same current that pushes the flagship.
  if (!v.reduced) {
    c.save()
    c.lineWidth = 2
    for (let i = 0; i < 345; i++) {
      const x = (i * 547 + Math.sin(t * 0.56 + i) * 45 + 3226) % 3226,
        y = (i * 383) % 2150
      const p = (1 + Math.sin(i * 9 + t * 2)) * 0.5
      c.globalAlpha = p * 0.67
      c.strokeStyle = '#c2feff'
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(x + Math.cos(n.wind) * 37 * p, y + Math.sin(n.wind) * 37 * p)
      c.stroke()
      if (i % 5 === 0) v.glint(x, y, 8 * p, '#e5ffff')
    }
    c.restore()
  }
  if (n.passage) {
    c.save()
    c.setLineDash([11, 16])
    c.lineWidth = 4
    c.lineDashOffset = -t * 29
    for (const [i, j] of [
      [8, 0],
      [8, 1],
      [0, 3],
      [0, 2],
      [1, 2],
      [1, 4],
      [2, 3],
      [2, 4],
      [2, 5],
      [4, 5],
      [5, 7],
      [7, 6],
      [3, 6],
      [6, 2],
    ]) {
      c.strokeStyle = '#a0ecff57'
      c.beginPath()
      c.moveTo(berths[i].x, berths[i].y)
      c.lineTo(berths[j].x, berths[j].y)
      c.stroke()
    }
    if (n.destination) {
      c.strokeStyle = '#ffeb98'
      c.lineWidth = 5
      c.beginPath()
      c.moveTo(h.x, h.y)
      c.lineTo(n.destination.x, n.destination.y)
      c.stroke()
    }
    c.restore()
    signalBoat(v, n, t)
    for (const p of berths) {
      const locked = portLock(n.g.s.flags, n.fleet.terms, p.i)
      const color = locked ? '#abaec6' : (colors[p.i] ?? gold)
      v.light(p.x, p.y - 32, 206, color + '8a')
      v.oval(p.x, p.y, 169 + Math.sin(t * 2 + p.i) * 10, 77, color + 'cc', 4)
      pose(v, 'armada', [8, 9, 8, 11, 9, 11, 8, 9, 11][p.i], p.x, p.y + 8, 172)
      v.text(p.x, p.y - 204, (locked ? '× ' : '') + p.name, color, 33)
      if (!locked) {
        v.glint(p.x, p.y - 163, 11 + Math.sin(t * 3) * 5, color)
        if (p === n.destination || dusk > 0.5) lantern(v, p.x, p.y + 17, t, color, 144)
      }
    }
  }
  n.rocks.forEach((p, i) => {
    v.light(p.x, p.y, 218, '#2cffe092')
    v.oval(p.x, p.y, 135 + Math.cos(t * 2 + i) * 6, 66, '#b6fcff8c', 4)
    pose(v, 'armada', 8 + ((i + n.index) % 3), p.x, p.y + 58, 215)
  })
  if (n.merchant) {
    for (let i = 0; i < 6; i++) v.glint(2750, 1050 + 55 * i, 10 + Math.sin(t * 3 + i) * 4, gold)
    v.text(2824, 1000, 'Safe channel', gold, 26)
  }
  if (n.helm) {
    v.oval(n.helm.x, n.helm.y, 47, 24, gold, 4)
    v.glint(n.helm.x, n.helm.y, 17, gold)
  }
  for (const p of n.drops) {
    v.light(p.x, p.y, 66, '#ffbf3baa')
    pose(v, 'armada', 13, p.x, p.y + 17 + Math.sin(t * 4) * 5, 52)
    v.glint(p.x + 18, p.y - 36, 11, gold)
  }
  if (!v.reduced)
    for (const b of n.boats) {
      if (b.dead || b.art === 11) continue
      for (const [i, p] of b.wake.entries()) {
        const dx = p.x - b.x,
          dy = p.y - b.y
        const r = 1 - i / 17
        if (Math.hypot(dx, dy) < 22) continue
        c.globalAlpha = r
        v.oval(p.x, p.y, 57, 27, b.art === 7 ? '#bd9dff49' : '#9efcff38')
        for (const a of [-1, 1]) {
          const k = a * (33 + i * 2 + Math.sin(i + t * 6) * 6)
          v.oval(p.x + Math.sin(b.angle) * k, p.y - Math.cos(b.angle) * k, 14 * r, 6 * r, '#ceffffbf')
        }
      }
    }
  c.globalAlpha = 1
  for (const s of n.shots)
    if (s.red) {
      const { x, y } = s.to
      v.oval(x, y, s.r, s.r, '#ff4e4559')
      v.oval(x, y, s.r, s.r, '#ff876f', 4)
      const r = s.r * Math.max(0, (s.time - s.delay) / s.life)
      v.oval(x, y, r, r, '#ffe397', 3)
    }
  if (n.ward) {
    const king = n.boats.find((b) => b.art === 6)!
    v.oval(king.x, king.y - 60, 165, 131, '#b852fb66')
    v.oval(king.x, king.y - 60, 165, 131, '#e8a6ff', 4)
    for (const b of n.foe.filter((f) => f.art === 7)) {
      c.beginPath()
      c.moveTo(king.x, king.y - 32)
      c.lineTo(b.x, b.y - 32)
      c.strokeStyle = '#c368ff'
      c.lineWidth = 6
      c.stroke()
      for (let j = 0; j < 7; j++) {
        const q = (j / 7 + t * 0.43) % 1
        v.glint(b.x + (king.x - b.x) * q, b.y + (king.y - b.y) * q - 32, 10, '#ffdeff')
      }
    }
  }
  if (n.grandFleet && n.salvo > 9.6 && !v.reduced) {
    const q = (11 - n.salvo) / 1.4
    c.save()
    c.globalAlpha = 1 - q
    for (let j = 0; j < 2; j++) {
      const radius = 85 + q * 470 + j * 24
      v.oval(h.x, h.y, radius, radius * 0.56, j ? '#fff1a1' : '#fffce4', 6 - j * 3)
    }
    c.restore()
  }
  const target = n.target
  for (const b of [...n.boats].sort((a, b) => a.y - b.y)) vessel(v, n, b, t, target)
  for (const s of n.shots) {
    const q = (s.time - s.delay) / s.life
    if (q < 0) continue
    if (n.grandFleet && s.r === 121 && q < 0.25 && !v.reduced) {
      const flash = 1 - q * 4
      v.light(s.x, s.y - 35, 136 * flash, '#fff29cde')
      v.glint(s.x, s.y - 35, 24 * flash, '#fffbed')
    }
    for (let j = v.reduced ? 0 : 7; j >= 0; j--) {
      const z = Math.max(0, q - j * 0.016),
        x = s.x + (s.to.x - s.x) * z,
        y = s.y + (s.to.y - s.y) * z
      const arc = y - 34 * (1 - z) - Math.sin(z * Math.PI) * (s.r > 160 ? 267 : 123)
      if (!j) {
        v.oval(x, y, 13, 6, '#091432a9')
        v.light(x, arc, 49, s.red ? '#fe472fdd' : '#ffe489cf')
      }
      const r = 11 - j
      v.oval(x, arc, r, r, j ? (s.red ? '#ff8963be' : '#fff8b8ae') : '#fffde9')
    }
  }
  for (const s of n.debris) {
    const q = s.time / 0.73
    c.globalAlpha = 1 - q
    if (!v.reduced && s.size > 36) {
      const r = s.size * (0.4 + q * 1.75)
      v.oval(s.x, s.y, r, r * 0.44, s.fire ? '#ffc271' : '#bdffff', 4 * (1 - q) + 1)
      for (let i = 0; i < 8; i++) {
        const a = i * 2.4
        const lift = Math.sin(q * Math.PI) * (46 + 11 * (i % 4))
        v.oval(s.x + r * Math.cos(a), s.y + r * 0.39 * Math.sin(a) - lift, 3, 6, '#e0faff')
      }
    }
    if (!s.fire || s.size > 50) pose(v, 'armada', 15, s.x, s.y + 18, s.size * (0.6 + q))
    if (s.fire) {
      v.light(s.x, s.y - 32, s.size * 1.8, '#ff6911fd')
      if (!v.reduced)
        for (let i = 0; i < 17; i++) {
          const r = s.size * q * 1.4,
            a = i * 2.4
          v.oval(
            s.x + r * Math.cos(a),
            s.y - 29 + r * Math.sin(a) - Math.sin(q * Math.PI) * 57,
            7,
            9,
            i % 2 ? gold : '#ff8731',
          )
        }
    }
  }
  c.globalAlpha = 1
  const goal = n.destination ?? n.target ?? n.merchant
  if (goal) {
    const x = clamp(goal.x, v.left + 58, v.left + v.vw - 58),
      y = clamp(goal.y, v.top + 108, v.top + v.vh - 145)
    if (dist(goal, { x, y }) > 55) {
      c.save()
      c.translate(x, y)
      c.rotate(dir({ x, y }, goal))
      c.fillStyle = 'red' in goal && goal.red ? red : gold
      c.strokeStyle = '#17213e'
      c.lineWidth = 5
      c.beginPath()
      c.moveTo(29, 0)
      c.lineTo(-17, -19)
      c.lineTo(-9, 0)
      c.lineTo(-17, 19)
      c.closePath()
      c.stroke()
      c.fill()
      c.restore()
    }
    if (!n.destination && n.target && dist(h, goal) > 925)
      v.text(h.x, h.y + 70, Math.round(dist(h, goal)) + ' m', gold, 22)
  }
}
