import { colors, isPort, portIndex, settledPort } from './ports.ts'
import type { View } from './render.ts'
import { scale, spots, regionPoint, district, isKingdomZone, isCrown, crowns } from './world.ts'
import { frontier, starOrder } from './realm.ts'

type DrawList = [number, () => void][]
export function scenery(view: View, draws: DrawList) {
  const { g, c } = view,
    t = view.reduced ? 0 : g.time,
    z = g.s.zone
  // Moving residents stay on the grass paths, and sort with the player by ground contact.
  function walk(n: number, x: number, y: number, size: number, range: number, speed: number, phase: number) {
    const p = regionPoint(z, x + range * Math.sin(t * speed + phase), y + 4 * Math.sin(2 * t * speed + phase))
    draws.push([
      p.y,
      () =>
        view.sprite(
          n,
          p.x,
          p.y - (view.reduced ? 0 : Math.abs(Math.sin(t * 7 + phase)) * 3),
          size,
          Math.cos(t * speed + phase) < 0,
        ),
    ])
  }
  if (isPort(z)) {
    const index = portIndex(z),
      col = colors[index]
    walk(60, 620, 591, 69, 81, 0.58, 2)
    walk(61, 861, 720, 68, 86, 0.6, 4)
    walk(103, 572, 483, 72, 66, 0.58, 1)
    if (settledPort(g.s.flags, z) || g.s.conquest.sea.terms[index]) {
      for (const x of [710, 830]) walk(80, x, 388, 76, 18, 0.51, 1)
    }
    for (const m of g.markers)
      if (['evidence', 'vaultDoor', 'portLord'].includes(m.kind)) {
        view.light(m.x, m.y - 33, 124, col + '72')
        view.oval(m.x, m.y, 49 + Math.cos(t * 3) * 6, 18, col, 3)
        for (let j = 0; j < 6; j++)
          view.glint(m.x + Math.sin(j * 37 + t) * 44, m.y - ((j * 41 + t * 36) % 125), 3, col)
      }
    for (let i = 0; i < 140; i++) {
      const x = (i * 137 + t * 16) % 2500,
        y = 1417 + ((i * 37) % 270) + Math.sin(i + t * 3) * 8
      if (Math.abs(x - 1267) > 89) view.oval(x, y, 7 + Math.sin(i + t) * 4, 1.8, '#daffff88')
    }
    return
  }
  if (isKingdomZone(z)) {
    walk(60, 638, 782, 65, 73, 0.46, 3)
    walk(61, 901, 606, 76, 108, 0.32, 5)
    walk(103, 468, 620, 63, 81, 0.28, 2)
    if (g.s.conquest.kingdoms[z].status !== 'neutral')
      for (let i = 0; i < 4; i++) walk(80, 701 + i * 38, 847, 73, 29, 0.41, 1)
  }
  if (isCrown(z)) {
    const i = crowns.indexOf(z)
    // Royal households keep to the edge of the square, away from the patrols.
    for (const [x, y] of [
      [553, 245],
      [1235, 725],
      [573, 811],
    ]) {
      const p = regionPoint(z, x, y)
      if (view.inFrame(p))
        draws.push([
          p.y,
          () => {
            c.save()
            if (Math.abs(p.x - g.p.x) < 108 && g.p.y < p.y && g.p.y > p.y - 188) c.globalAlpha = 0.42
            view.sprite(108 + i, p.x, p.y, 154)
            c.restore()
          },
        ])
    }
    walk(103, 604, 855, 58, 60, 0.37, 2)
    walk(61, 775, 177, 69, 96, 0.47, 1)
    walk(60, 1234, 754, 56, 64, 0.3, 4)
    if (g.has('pact-' + z))
      for (let j = 0; j < 4; j++) walk(j % 2 ? 80 : 81, 844 + j * 38, 821, 61, 30, 0.5, 1)
    const pack = g.caravan
    if (pack && g.escorting)
      draws.push([pack.y, () => view.sprite(104, pack.x, pack.y + Math.sin(t * 7) * 2, 103, pack.x < g.p.x)])
    for (const m of spots[z]) {
      if (m.kind !== 'pledge' || !g.has(m.id)) continue
      if (z === 'grove') {
        view.light(m.x + 11, m.y - 46, 148 + Math.sin(4 * t) * 8, '#ffad21ed')
        for (let j = 0; j < 8; j++) {
          const k = (j / 8 + t * 0.31) % 1
          view.glint(m.x + 24 * Math.sin(j * 51 + t * 3), m.y - 48 - k * 102, 4 * (1 - k), '#ffef8a')
        }
      }
      if (z === 'mere' && m.id !== 'glass') {
        const q = regionPoint(z, 770, 477)
        c.save()
        c.beginPath()
        c.moveTo(m.x, m.y - 62)
        c.lineTo(q.x, q.y - 54)
        c.lineWidth = 9
        c.strokeStyle = '#e7aeff78'
        c.stroke()
        c.lineWidth = 3
        c.strokeStyle = '#fffcec'
        c.setLineDash([15, 9])
        c.lineDashOffset = -58 * t
        c.stroke()
        c.restore()
        view.light(q.x, q.y - 50, 95, '#ffdaf4be')
      }
    }
  }
  if (z === 'camp') {
    walk(58, 405, 615, 31, 49, 0.6, 0)
    walk(58, 367, 630, 24, 41, 0.62, 1)
    if (g.has('lodge')) walk(60, 706, 309, 58, 77, 0.47, 0)
  }
  if (z === 'town') {
    const r = g.s.realm.ranks
    const rank = district.reduce((sum, b) => sum + r[b], 0)
    for (let i = 0; i < Math.min(7, rank); i++)
      walk(60, 425 + 624 * (i % 2), 464 + (i % 3) * 34, 57, 162, 0.3 + i * 0.021, i * 1.43)
    if (r.barracks) {
      walk(61, 771, 239, 69, 115, 0.43, 0)
      walk(61, 1106, 781, 67, 121, 0.36, 3)
    }
    if (r.farm) for (let i = 0; i < 4; i++) walk(58, 365, 780 + i * 10, 28, 65, 0.58 + i * 0.07, i * 1.56)
    if (r.market) walk(59, 494, 559, 81, 173, 0.22, 0)
    for (const m of spots.town) {
      if (m.kind !== 'site') continue
      const i = district.indexOf(m.id as (typeof district)[number])
      const v = r[district[i]]
      if (!v) {
        c.save()
        c.strokeStyle = '#fff1b57a'
        c.lineWidth = 2
        c.setLineDash([9, 8])
        c.strokeRect(m.x - 88, m.y - 92, 176, 94)
        c.restore()
        view.sprite(47, m.x, m.y, 84)
        view.text(m.x, m.y + 17, m.name, '#fff6ce', 16)
      } else {
        if (v === 2) draws.push([m.y + 1, () => view.sprite(47, m.x + 88, m.y, 93)])
        if (i === 0 || i === 4)
          for (let j = 0; j < 6; j++) {
            const q = (j / 6 + t * 0.27) % 1
            view.oval(
              m.x - 24 + q * 30,
              m.y - m.height + 10 - q * 58,
              6 + q * 10,
              7 + q * 8,
              'rgba(246,242,229,' + 0.34 * (1 - q) + ')',
            )
          }
      }
    }
    for (let i = 0; i < 10; i++) {
      const k = (i / 10 + 0.75 * t) % 1
      view.oval(960 + Math.sin(i * 4) * k * 37, 539 - 98 * k * (1 - k) + 39 * k, 2, 4, '#a2f1ffbf')
    }
  }
  if (z === 'sky') {
    for (const m of spots.sky)
      if (m.kind === 'star' && starOrder.indexOf(m.id) < g.s.realm.stars) {
        view.light(m.x, m.y - 43, 100, '#ffde67c9')
        c.save()
        c.strokeStyle = '#ffe783bb'
        c.lineWidth = 3
        c.setLineDash([12, 7])
        c.lineDashOffset = -t * 25
        c.beginPath()
        c.moveTo(m.x, m.y)
        c.lineTo(969, 611)
        c.stroke()
        c.restore()
      }
  }
}
export function weather(v: View) {
  const { g, c, left, top, vw, vh } = v
  const t = v.reduced ? 0 : g.time,
    z = g.s.zone
  if (v.reduced) return
  c.save()
  if (isPort(z)) {
    const index = portIndex(z)
    for (let j = 0; j < 60; j++) {
      const x = left + ((j * 311 + t * (18 + (j % 21)) + Math.sin(t + j) * 33 + vw) % vw)
      const y = top + ((j * 143 + t * (26 + (j % 33))) % vh)
      c.save()
      c.translate(x, y)
      c.rotate(t + j)
      c.fillStyle = colors[index] + 'b0'
      if (index === 1 || index === 4) v.glint(0, 0, 3 + Math.sin(t + j), colors[index])
      else if (index === 5) v.glint(0, 0, 3 + Math.sin(t * 3 + j), '#ffbb6d')
      else c.fillRect(-4, -1.6, 7, 3.2)
      c.restore()
    }
    c.restore()
    return
  }
  if (isCrown(z)) {
    const sand = z === 'reach'
    for (let i = 0; i < (sand ? 85 : 57); i++) {
      const x = left + ((i * 237 + 1560 + t * (sand ? 128 : 25) + Math.cos(t * 2 + i) * 12) % vw)
      const y = top + ((i * 359 + t * (sand ? 11 : z === 'grove' ? 51 : 19)) % vh)
      if (z === 'mere' && i % 4 === 0) v.glint(x, y, 3 + Math.sin(i + t * 3) * 2, '#faf3ffbb')
      else {
        c.save()
        c.translate(x, y)
        c.rotate(sand ? -0.08 : t * 1.3 + i)
        c.fillStyle = sand ? '#fff6bf8a' : z === 'grove' ? (i % 2 ? '#ff853ad5' : '#ffe369cd') : '#ffbdf6b8'
        c.fillRect(-4, -2, sand ? 10 + (i % 34) : 8, sand ? 2 : 3 + Math.sin(i + 3 * t) * 2)
        c.restore()
      }
    }
  }
  if (z === 'frost') {
    for (let i = 0; i < 192; i++) {
      const x = left + ((i * 337 + 1700 + Math.sin(t + i) * 13 + t * (13 + (i % 21))) % vw)
      const y = top + ((i * 557 + t * (33 + (i % 56))) % vh)
      const r = (i % 3) + 1
      c.fillStyle = i % 4 ? '#fffffff0' : '#dfedffdc'
      c.fillRect(x, y, r, r * 1.5)
    }
  } else if (z === 'coast') {
    const size = scale.coast
    for (let i = 0; i < 106; i++) {
      const x = (i * 97) % 1536,
        y = 909 + ((i * 103) % 107)
      c.globalAlpha = 0.7 * Math.max(0, Math.sin(t * 3 + i * 33))
      c.fillStyle = '#fdffff'
      c.fillRect((x + 6 * Math.sin(t * 2 + i)) * size, y * size, 6 + (i % 20), 3)
    }
  } else if (z === 'camp' || z === 'town' || z === 'woods') {
    if (g.hour < 18 && g.hour > 6) {
      c.globalCompositeOperation = 'screen'
      for (let i = 0; i < 5; i++) {
        const x = left + vw * (i * 0.19 + 0.15) + Math.sin(t * 0.31 + i) * 16
        const beam = c.createLinearGradient(x, top, x, top + vh * 0.68)
        beam.addColorStop(0, '#fff3b41e')
        beam.addColorStop(1, '#fff3b400')
        c.beginPath()
        c.moveTo(x, top)
        c.lineTo(x + 18 + 9 * i, top)
        c.lineTo(x - vh * 0.31 + 74, top + vh * 0.73)
        c.lineTo(x - vh * 0.31 - 42, top + vh * 0.73)
        c.fillStyle = beam
        c.fill()
      }
    }
  }
  c.restore()
  if (z === 'sky' || z === 'camp' || z === 'town') {
    const blossom = z === 'sky'
    for (let i = 0; i < (blossom ? 86 : 22); i++) {
      const x = (i * 321 + Math.sin(i + t * 0.88) * 26 + t * (14 + (i % 12))) % (1536 * scale[z])
      const y = (i * 715 + t * (16 + (i % 19))) % (1024 * scale[z])
      c.save()
      c.translate(x, y)
      c.rotate(i + t * 0.88)
      c.fillStyle = blossom ? '#ffaddfee' : i % 2 ? '#ffd44ccc' : '#d3ee61ac'
      c.fillRect(-4, 0, 8, 2 + 2 * Math.sin(t * 3 + i))
      c.restore()
    }
  }
  if ((frontier(z) && z !== 'sky' && z !== 'frost') || z === 'camp') {
    for (let i = 0; i < 3; i++) {
      const x = left + ((t * 74 + 36 * i) % (vw + 420)) - 230
      const y = top + vh * 0.32 + Math.sin(t * 0.8) * 29 + 19 * i
      const flap = Math.cos(7 * t + i) * 7
      c.beginPath()
      c.moveTo(x - 12, y - flap)
      c.lineTo(x, y)
      c.lineTo(x + 10, y - flap + 2)
      c.lineWidth = 3
      c.strokeStyle = '#241f304f'
      c.stroke()
    }
  }
}
