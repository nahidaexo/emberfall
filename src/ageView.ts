import { portIndex } from './ports.ts'
import type { View } from './render.ts'
import { bounds } from './poses.ts'
import { kingdomZones, isKingdomZone } from './world.ts'
import { dungeonMeta, kingdoms, hostRoles, type HostUnitId } from './conquest.ts'
import { engines, type Expedition } from './expedition.ts'
import { pattern } from './encounters.ts'
import type { Enemy } from './game.ts'
import { currentJob } from './chronicles14.ts'
import type { Soldier } from './army.ts'

export const newArt: Record<string, HTMLImageElement> = Object.fromEntries(
  [
    ...Object.keys(bounds),
    'depths0',
    'depths1',
    'isles',
    'firstlight',
    'farports',
    'vaults',
    'tides',
    'bastion',
    'valdor',
    'draken',
    'north',
    'moor',
    'sylvan',
  ].map((k) => [k, new Image()]),
)
const crops = new Map<string, HTMLCanvasElement>()
const lands = ['valdor', 'draken', 'north', 'sylvan', 'moor', 'stormhaven']
export function ground(e: Expedition) {
  if (e.naval) return newArt.tides
  if (!e.dungeon) return newArt.bastion
  const key = e.delve ? 'isle-' + e.delve.index : e.run.key
  if (!crops.has(key)) {
    const n = e.delve ? e.delve.index : Object.keys(dungeonMeta).indexOf(key)
    const img = e.delve ? (n >= 4 ? newArt.vaults : newArt.isles) : newArt['depths' + Math.floor(n / 4)],
      c = document.createElement('canvas')
    c.width = img.naturalWidth / 2
    c.height = img.naturalHeight / 2
    c.getContext('2d')!.drawImage(img, -(n % 2) * c.width, -(n % 4 >= 2 ? c.height : 0))
    crops.set(key, c)
  }
  return crops.get(key)!
}
export function landscape(z: string) {
  const i = portIndex(z)
  if (i >= 0) {
    if (!crops.has(z)) {
      const img = i >= 4 ? newArt.farports : newArt.firstlight,
        c = document.createElement('canvas')
      c.width = img.naturalWidth / 2
      c.height = img.naturalHeight / 2
      c.getContext('2d')!.drawImage(img, -(i % 2) * c.width, -(i % 4 >= 2 ? c.height : 0))
      crops.set(z, c)
    }
    return crops.get(z)!
  }
  return isKingdomZone(z) ? newArt[lands[kingdomZones.indexOf(z)]] : undefined
}
export function pose(
  v: View,
  key: string,
  i: number,
  x: number,
  y: number,
  h: number,
  flip = false,
  angle = 0,
) {
  const [sx, sy, w, d] = bounds[key][i],
    width = (h * w) / d,
    c = v.c
  c.save()
  c.translate(x, y)
  if (flip) c.scale(-1, 1)
  if (angle) c.rotate(angle)
  c.drawImage(newArt[key], sx, sy, w, d, -width / 2, -h, width, h)
  c.restore()
}
const sequence =
  'colossus ignaroth fenrath nythera hollow tempest varkos rimewraith eyes oracle malachar choir admiral abyssal duelist halberd cinder wyvern yeti valkyrie treant pixie ghoul necro raider siren _ _ brineclaw thunderwing coraline pelagos astrolabe crucible inkfox aureon'.split(
    ' ',
  )
const colors = { storm: '#85d6ff', venom: '#acff77', flame: '#ff953c', frost: '#69fcff' }
export function newEnemy(v: View, f: Enemy, h: number) {
  const n = sequence.indexOf(f.kind)
  if (f.status && f.ticks) {
    const col = colors[f.status]
    v.light(f.x, f.y - 24, 74, col + '77')
    for (let i = 0; i < 5; i++)
      v.glint(f.x + Math.cos(i * 8 + v.g.time * 3) * 30, f.y - ((v.g.time * 83 + i * 21) % 96), 4, col)
  }
  if (n < 0) return false
  const key = n >= 32 ? 'starLords' : n >= 28 ? 'seaLords' : 'legends' + Math.floor(n / 4),
    base = (n % 4) * 4,
    dir = Math.cos(f.look ?? Math.PI) > 0
  const t = v.reduced ? 0 : v.g.time
  const wind = f.wind > 0 ? 1 - f.wind / f.windMax : 0
  const action = !v.reduced && f.release > 0 ? Math.sin((f.release * Math.PI) / 0.32) : 0
  const frame = base + (f.release > 0 ? 3 : f.wind > 0 ? 2 : Math.floor(f.stride / 28 + t * 1.65) % 2)
  const rise = [1, 3, 5, 7, 8, 9, 11, 13, 17, 19, 21, 23, 25, 29, 30, 31, 32, 35].includes(n)
    ? 13 + Math.sin(t * 4 + n) * 8
    : Math.abs(Math.sin(f.stride / 18)) * 5
  // Ease a charging enemy from its wind-up position into the strike.
  const pull = v.reduced ? 0 : Math.max(0, (f.release - 0.2) / 0.12) ** 3
  const x =
    f.x +
    (dir ? 1 : -1) * (action * 26 - (v.reduced ? 0 : wind * wind + pull) * 10) +
    ((f.origin?.x ?? f.x) - f.x) * pull
  const feet = f.y + ((f.origin?.y ?? f.y) - f.y) * pull
  if (n >= 32) {
    const col = pattern(f).color
    if (!v.reduced)
      for (let band = 0; band < 2; band++) {
        const c = v.c
        c.save()
        c.translate(x, feet - 12)
        c.scale(1, 0.37)
        c.rotate((band ? -1 : 1) * t * (1 + wind * 2))
        const r = h * (0.46 + 0.12 * band + 0.3 * action)
        c.setLineDash([r * 0.32, r * 0.15])
        v.oval(0, 0, r, r, col + 'bb', 4 + wind * 4)
        c.restore()
      }
  }
  if (n >= 28) {
    const col = pattern(f).color
    v.light(x, feet - h * 0.33, h, col + '56')
    if (!v.reduced)
      for (let i = 0; i < 18; i++) {
        const a = i * 2.4 + t * 1.8,
          r = h * (0.46 + 0.21 * Math.sin(i * 4 + t * 2))
        v.glint(x + Math.cos(a) * r, feet - ((t * 57 + i * 37) % h) + Math.sin(a) * 22, 3 + wind * 5, col)
      }
  }
  if (f.id === 'warden') {
    h *= 1.55
    v.light(x, f.y - h * 0.44, 124, '#ff3e5277')
    v.text(x, f.y - h - 32, 'Warden', '#ffcc83', 18)
  }
  const height = (h * bounds[key][frame][3]) / bounds[key][base][3]
  if (f.wind > 0 || f.release > 0) {
    const color = pattern(f).color
    v.light(x, f.y - h / 2, h, color + '49')
    if (!v.reduced)
      for (let i = 0; i < 10; i++) {
        const a = i * 0.628 + t * 3,
          r = h * (0.74 - wind * 0.42)
        v.glint(x + r * Math.cos(a), f.y - h * 0.46 + Math.sin(a) * r, 2 + 4 * wind, color)
      }
  }
  v.c.save()
  if (n >= 32 && action > 0.12) {
    v.c.save()
    v.c.globalAlpha = 0.24 * action
    pose(v, key, frame, x + (dir ? -1 : 1) * h * 0.24 * action, feet - rise + 8, height, dir)
    v.c.restore()
  }
  if (f.hurt > 0) v.c.filter = 'brightness(165%)'
  if (f.id === 'ruler')
    pose(v, 'royals', kingdomZones.indexOf(v.g.grand!.run.zone), x, f.y - rise, h * 0.78, dir, -action * 0.22)
  else
    pose(
      v,
      key,
      frame,
      x,
      feet - rise,
      height,
      dir,
      v.reduced ? 0 : Math.sin(t * 3 + n) * 0.028 + wind * 0.08 - action * 0.06,
    )
  v.c.restore()
  return true
}
export function hero(v: View, left: boolean, frame: number, hop: number) {
  const g = v.g,
    { p, stroke: s, mounted, weapon: w } = g,
    c = v.c
  const age = s ? Math.min(1, (g.time - s.start) / s.duration) : 0
  const swing = s && !v.reduced ? Math.sin(Math.PI * age) : 0
  const jump = g.leap > 0 ? Math.sin(g.leap * Math.PI * 2) * 59 : 0
  if (g.guarding || g.parryTime > 0) {
    v.light(p.x, p.y - 43, 87, '#8adfff59')
    pose(v, 'weapons', 11, p.x + (left ? -38 : 38), p.y - 20, 48, left)
  }
  if (!mounted && w < 3 && !jump) return false
  const sign = left ? -1 : 1,
    x = p.x + sign * 12 * swing,
    y = p.y - jump
  if (mounted) {
    const i = g.moving ? Math.floor(g.stride / 19) % 8 : 0
    const offset = v.reduced ? 0 : g.moving ? Math.sin(g.stride / 19) * 3 : Math.sin(g.time * 3) * 2
    v.oval(p.x, p.y, 61, 14, '#22152378')
    if (!v.reduced && g.charge > 0.55) {
      v.light(x, y - 21, 95, '#ff9a4244')
      for (let i = 0; i < 8; i++) {
        const f = (i / 8 + g.time * 1.45) % 1
        v.oval(
          p.x - sign * (28 + 62 * f),
          p.y - 6 - f * 24 + 8 * Math.sin(i * 2),
          4 + f * 8,
          2 + f * 5,
          '#f1c38669',
        )
      }
    }
    const breed = g.s.conquest.horse.breed
    c.save()
    if (breed === 'destrier') c.filter = 'saturate(.65) brightness(.78)'
    if (breed === 'charger') c.filter = 'sepia(.24) brightness(1.25)'
    if (breed === 'royal') {
      v.light(x, y - 40, 99, '#ffdd7840')
      c.filter = 'saturate(.55) brightness(1.42)'
    }
    pose(v, 'riders', i, x, y - offset, 108, left)
    c.restore()
    if (g.s.conquest.horse.level > 0) v.glint(x + sign * 31, y - 50, 6)
  } else v.sprite(frame, x, y - hop, 81, left, false)
  const thrust = w === 5 || w === 10
  const aiming = w === 2 || w === 8 || w === 9
  const angle =
    (s ? (left ? Math.PI - s.angle : s.angle) : 0) +
    0.75 +
    (thrust || aiming ? 0 : s ? -1.85 + Math.min(1, age * 1.6) * 2.91 : -1.32)
  c.save()
  c.translate(x + sign * (mounted ? 25 : 18), y - (mounted ? 64 : 34) - hop * 0.5)
  c.scale(sign, 1)
  c.rotate(angle)
  const length = thrust ? 92 : [3, 6, 8].includes(w) ? 64 : 48
  if (s) {
    c.globalAlpha = 0.28
    pose(v, 'weapons', w, length * 0.34, -length * 0.04, length, false, -0.22)
    c.globalAlpha = 1
  }
  pose(v, 'weapons', w, length * 0.35 + (thrust ? 22 * swing : 0), length * 0.16, length)
  c.restore()
  return true
}
const art: Partial<Record<HostUnitId, number>> = {
  spear: 1,
  shield: 2,
  knight: 3,
  commander: 3,
  royal: 3,
  xbow: 4,
  ha: 5,
  mage: 6,
  healer: 6,
  berserker: 7,
  marine: 4,
  warden: 5,
  huskarl: 7,
  engineer: 7,
}
const sprites = new Map<string, HTMLCanvasElement>()
function soldier(v: View, u: Soldier) {
  const c = v.c,
    red = u.team === 1,
    cav = hostRoles[u.unit].role === 'cavalry',
    t = v.reduced ? 0 : u.stride
  const key = cav ? 'riders' : 'troops',
    n = cav ? (red ? 12 : 8) + (Math.floor(t / 23) % 4) : (red ? 8 : 0) + (art[u.unit] ?? 0)
  const flip = (u.face === -1) !== (red && !cav)
  const id = key + n + flip
  if (!sprites.has(id)) {
    const canvas = document.createElement('canvas'),
      [sx, sy, w, h] = bounds[key][n]
    canvas.height = cav ? 124 : 99
    canvas.width = (canvas.height * w) / h
    const context = canvas.getContext('2d')!
    if (flip) {
      context.translate(canvas.width, 0)
      context.scale(-1, 1)
    }
    context.drawImage(newArt[key], sx, sy, w, h, 0, 0, canvas.width, canvas.height)
    sprites.set(id, canvas)
  }
  const img = sprites.get(id)!,
    x = u.x,
    y = u.y
  const attack = Math.sin((Math.PI * u.attack) / 0.29)
  const rise = u.moving ? Math.abs(Math.sin(t / 15)) * 5 : 0
  const h =
    (cav ? (u.unit === 'cataphract' ? 76 : 66) : u.unit === 'commander' ? 63 : 52) *
    (u.hp > 0 ? 1 : Math.max(0.1, u.down / 0.7))
  const w = (h * img.width) / img.height
  v.oval(x, y, w * 0.44, 7, '#160f2670')
  if (u.hp <= 0) c.globalAlpha = u.down
  c.drawImage(img, x - w / 2 + attack * u.face * 9, y - h - rise, w, h)
  c.globalAlpha = 1
  if (u.unit === 'commander' || u.unit === 'healer')
    v.glint(x, y - h - 8, 5, u.unit === 'healer' ? '#65ffad' : '#fff1a1')
  if (u.flash)
    v.glint(x + u.face * 12, y - h * 0.45, Math.abs(u.flash) * 51, u.flash > 0 ? '#ffe98c' : '#76ffaf')
  if (u.attack > 0.13 && hostRoles[u.unit].range < 1.6) {
    c.beginPath()
    c.arc(x + u.face * 6, y - 28, 29, u.face > 0 ? -1.2 : 1.94, u.face > 0 ? 1.2 : 4.34)
    c.strokeStyle = red ? '#ffa378' : '#cfffff'
    c.lineWidth = 3
    c.stroke()
  }
}
export function battlefield(v: View, draws: [number, () => void][]) {
  const e = v.g.grand!,
    c = v.c,
    t = v.reduced ? 0 : v.g.time
  if (e.dungeon) {
    if (e.delve)
      for (const p of e.delve.traps) {
        v.oval(p.x, p.y, 89, 89, '#f92d425a')
        v.oval(p.x, p.y, 89, 89, '#ffe9aa', 3)
        const r = 89 * (1 - p.time / 1.45)
        v.oval(p.x, p.y, r, r, '#ff3a4f', 5)
      }
    const tone = ['#ee673f', '#5ed3ff', '#9b65ff', '#ffa956', '#f56cc4'][e.run.stage]
    v.light(768, 486, 544, tone + '30')
    for (let i = 0; i < 24; i++) {
      const a = (i * Math.PI) / 12 + t * 0.28
      v.glint(768 + Math.cos(a) * 336, 532 + Math.sin(a) * 212, 4 + Math.sin(t * 3 + i) * 2, tone)
    }
    if (e.run.stage === 1)
      for (const [i, m] of e.markers.entries()) {
        const col = ['#ffbd49', '#72e1ff', '#aaff8a'][i % 3]
        v.light(m.x, m.y - 54, 121, col + '8a')
        v.oval(m.x, m.y, 77, 30, col, 4)
      }
  } else if ((e.siege && !e.courtyard) || e.run.mode === 'defend') {
    const def = e.run.mode === 'defend'
    for (let i = 0; i < 19; i++) {
      const x = 245 + 152 * i
      const id = i === 4 ? 0 : i === 9 ? 1 : i === 14 ? 2 : -1
      if (id < 0) v.sprite(132, x, 879, 140)
      else if (e.siegeHp[id] === 0) {
        v.sprite(135, x, 886, 112)
        v.light(x, 807, 145, '#ff4e18c7')
        for (let j = 0; j < 21; j++) {
          const a = (t * 0.61 + j / 21) % 1
          v.oval(
            x + Math.cos(j * 67 + t) * 44 + a * 50,
            860 - a * 235,
            16 + 24 * a,
            23 + a * 18,
            a < 0.25 ? '#ff9436a9' : '#33263844',
          )
        }
      } else {
        if (def || !e.markers.some((m) => Math.abs(m.x - x) < 40)) v.sprite(id === 1 ? 134 : 133, x, 894, 216)
        const hp = def ? e.gate : e.siegeHp[id]
        c.fillStyle = '#321725'
        c.fillRect(x - 76, 664, 152, 15)
        c.fillStyle = def ? '#94ebfa' : '#ff9161'
        c.fillRect(x - 73, 667, (146 * hp) / 100, 9)
      }
    }
    if (e.siege && e.run.stage > 0) {
      const engine = engines.indexOf(e.run.route)
      const y = engine === 2 ? 1710 : Math.max(1070, 1610 - e.time * 67)
      for (const x of [850, 1613, 2376]) {
        const cycle = (e.time / 2.75 + x / 763) % 1
        draws.push([y, () => v.sprite(128 + engine, x, y - (engine === 0 ? Math.sin(t * 7) * 11 : 0), 172)])
        if (engine === 2 || engine === 1) {
          for (let j = 0; j < 4; j++) {
            const u = (cycle + j * 0.024) % 1,
              fy = y - (y - 792) * u - 315 * Math.sin(u * Math.PI)
            v.oval(x + 44 * Math.sin(u * Math.PI), fy, 14 - j * 3, 16 - j * 3, j ? '#ff9b42a0' : '#ffeb9d')
          }
        }
      }
    }
  }
  for (const h of e.hazards) {
    const q = 1 - h.time / h.max
    const friendly = e.run.mode === 'landing'
    v.oval(h.x, h.y, h.r, h.r, friendly ? '#4aced644' : '#f7553640')
    v.oval(h.x, h.y, h.r * q, h.r * q, '#ffdf83', 4)
    v.oval(h.x, h.y, h.r, h.r, friendly ? '#70faff' : '#ff5344', 3)
    const x = h.x - 257 * (1 - q),
      y = h.y - (1 - q) * 400 - 205 * Math.sin(q * Math.PI)
    if (h.fire) {
      v.light(x, y, 54, '#ffb44be8')
      v.oval(x, y, 12, 12, '#fff1a8')
    } else for (let i = -3; i <= 3; i++) v.oval(x + i * 18, y, 3, 21, '#f4f8ff')
  }
  const a = e.army
  if (!a) return
  for (const u of a.men)
    if ((u.hp > 0 || u.down > 0) && v.inFrame(u, 114)) draws.push([u.y, () => soldier(v, u)])
}
export function volleys(v: View) {
  const a = v.g.grand?.army,
    c = v.c
  if (!a) return
  for (const b of a.bolts) {
    const f = 1 - b.time / b.duration
    const x = b.x + (b.target.x - b.x) * f,
      y = b.y + (b.target.y - b.y) * f - 35 - Math.sin(Math.PI * f) * 83
    c.beginPath()
    c.moveTo(x, y)
    c.lineTo(x + (b.x - b.target.x) * 0.07, y + (b.y - b.target.y) * 0.07 + Math.cos(Math.PI * f) * 19)
    c.strokeStyle = b.color
    c.lineWidth = 3
    c.stroke()
    v.glint(x, y, 3, b.color)
  }
}
export function atmosphere(v: View, draws: [number, () => void][]) {
  const g = v.g,
    z = g.s.zone,
    t = v.reduced ? 0 : g.time,
    c = v.c
  if (!isKingdomZone(z)) return
  for (let i = 0; i < 2; i++)
    if (g.s.conquest.friends[i] >= 2 && !(i === 1 && g.has('exile'))) {
      const x = g.p.x - 102 - i * 48,
        y = g.p.y - 48 + i * 52
      draws.push([
        y,
        () => pose(v, 'legends6', 8 + i * 4 + (g.moving ? Math.floor(t * 8) % 2 : 0), x, y, 75, true),
      ])
    }
  const job = currentJob(g)
  if (job?.j === 1 && g.s.conquest.side.progress[job.id]) {
    draws.push([g.p.y + 18, () => v.sprite(126, g.p.x - 68, g.p.y + 18 + Math.sin(t * 7) * 3, 72)])
  }
  const col = kingdoms[z].colors[0]
  for (const m of g.markers)
    if (m.kind === 'shrine') {
      v.light(m.x, m.y - 40, 103, g.has(m.id) ? '#8affc5bf' : col + '80')
      v.oval(m.x, m.y - 3, 62, 22, g.has(m.id) ? '#a1ffde' : col, 3)
    }
  if (v.reduced) return
  for (let i = 0; i < 85; i++) {
    const x = v.left + ((i * 371 + t * (17 + (i % 41)) + 14 * Math.sin(t + i) + 90) % v.vw)
    const y =
      v.top +
      ((i * 541 + t * (z === 'stormhaven' ? 590 : z === 'drakenshold' ? -58 : 39 + (i % 53)) + v.vh * 10000) %
        v.vh)
    if (z === 'stormhaven') {
      c.fillStyle = '#bde9ff88'
      c.fillRect(x, y, 1.6, 19)
    } else if (i % 5 === 0) v.glint(x, y, 3 + Math.sin(i + t) * 2, col)
    else {
      c.fillStyle = z === 'frostgard' ? '#ffffffbf' : col + '99'
      c.fillRect(x, y, 3 + (i % 3), 3)
    }
  }
}
