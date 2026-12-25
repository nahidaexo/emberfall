import type { Battle, Fighter } from './battle.ts'
import { type Unit } from './campaign.ts'
import { isBoss } from './encounters.ts'
import { sworn } from './sun.ts'
import { pt, step } from './world.ts'

// Every rank occupies three separated wings. Front ranks form first, regardless
// of recruitment order. Player troops and pact troops share the same simulation.
export const highField = 1.65
const wing = (i: number) => 1267 + ((i % 3) - 1) * 642
const file = (i: number) => ((Math.floor(i / 3) % 7) - 3) * 78
export function deployHost(b: Battle, add: (kind: Unit) => void) {
  const { g, id } = b
  if (g.grand) {
    for (let i = 0; i < 200; i++) add(i < 150 ? 'guard' : i < 185 ? 'bow' : 'medic')
  } else {
    for (let i = 0; i < 42; i++) add(i < 30 ? 'guard' : i < 39 ? 'bow' : 'medic')
    for (const pact of sworn(g)) {
      for (let i = 0; i < 6; i++)
        add(i < (pact === 'grove' ? 2 : 4) ? 'guard' : pact === 'mere' ? 'medic' : 'bow')
    }
  }
  b.order = 1
  const rank = { guard: 0, bow: 1, medic: 2 }
  b.army.sort((a, b) => rank[a.kind] - rank[b.kind])
  b.army.forEach((u, i) => {
    u.slot = i
    u.x = wing(i) + file(i)
    u.y = 1005 + Math.floor(i / 21) * 82
    u.cool = (i * 0.13) % 1.2
  })
  g.s.hero = pt(1267, 1125)
  b.anchor = { ...g.p }
  if (g.s.war.stage === 2) return
  if (b.bossPhase) {
    b.boss()
    return
  }
  for (let i = 0; i < 3; i++)
    b.posts.push({
      ...pt(wing(i), 835),
      id: 'post' + i,
      kind: 'post',
      name: ['West', 'Center', 'East'][i] + (id === 'pass' ? ' fire' : ' standard'),
      sprite: id === 'pass' ? 105 : 107,
      height: 92,
      progress: 0,
    })
  const n = g.grand ? 250 : id === 'eclipse' ? 72 : 63
  for (let i = 0; i < n; i++) {
    const heavy = id === 'pass' || (id === 'eclipse' && i % 2 === 0)
    const ranged = i >= 42
    const kind = ranged ? (heavy && i % 4 === 0 ? 'hex' : 'bolt') : heavy && i % 4 !== 0 ? 'thorn' : 'lancer'
    g.spawn(kind, 'imperial-' + i, wing(i) + file(i), 653 - Math.floor(i / 21) * 74, 1.45)
    const f = g.foes.at(-1)!
    f.active = true
    f.cool = 1 + ((i * 31) % 27) * 0.06
  }
}
export function linePosition(u: Fighter, b: Battle) {
  // Escort and hold keep ranks at the edges, even when Rowan is against a wall.
  const center = b.order === 2 ? b.anchor : b.g.p
  const x = Math.max(996, Math.min(1538, center.x))
  const y = Math.max(532, Math.min(1150, center.y))
  return pt(x + ((u.slot % 3) - 1) * 458 + file(u.slot) * 0.81, y - 94 + Math.floor(u.slot / 21) * 81)
}
export function bodyguard(b: Battle) {
  const g = b.g
  for (let i = 0; i < 12; i++) {
    const kind = i % 3 === 0 ? 'bolt' : i % 2 ? 'thorn' : 'lancer'
    const x = 1267 + (i % 2 ? -1 : 1) * (185 + Math.floor(i / 2) * 109)
    g.spawn(kind, 'regiment-' + b.volleys + '-' + i, x, 505 + (i % 3) * 64)
    g.foes.at(-1)!.active = true
  }
}
export function bombard(b: Battle) {
  const { g, id } = b
  b.cycle = id === 'eclipse' ? 3.8 : 5.4
  if (b.bossPhase) {
    const boss = g.foes.find(isBoss)
    if (!boss) return
    if (id === 'eclipse' && b.volleys % 3 === 0 && g.foes.length < 4) bodyguard(b)
    if (id === 'dunes') {
      for (let i = -2; i <= 2; i++) b.hazards.push({ ...step(g.p, Math.PI / 2, i * 151), t: 1.36, r: 82 })
    }
    return
  }
  for (const post of b.markers) {
    const from = pt(post.x, 334)
    const target = g.nearest(b.armyAlive, Infinity, post) ?? g.p
    b.fly('fire', from, target, 1.56, 17)
  }
  if (id === 'eclipse') b.fly('fire', pt(1267, 315), g.p, 1.56, 22)
}
