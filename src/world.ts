export type Point = { x: number; y: number }
export type Zone = 'camp' | 'woods' | 'citadel'
export const areas = { camp: 'Briar Glen', woods: 'Whisperwood', citadel: 'Sunken Keep' }
export const items = ['wood', 'stone', 'herbs', 'gold', 'potions'] as const
export type Item = (typeof items)[number]
export type Cost = Partial<Record<Item, number>>
export const itemArt = { wood: 4, stone: 5, herbs: 6, gold: 7, potions: 3 }
export const labels = { wood: 'Timber', stone: 'Stone', herbs: 'Sunleaf', gold: 'Gold', potions: 'Tonics' }
export const buildings = ['lodge', 'smithy', 'tower'] as const
export type Building = (typeof buildings)[number]
export const plans: Record<Building, { name: string; desc: string; cost: Cost }> = {
  lodge: {
    name: 'Hearth lodge',
    desc: 'Give the refugees shelter. Opens the forest trail and raises your health by 20.',
    cost: { wood: 6, stone: 4 },
  },
  smithy: {
    name: 'Smithy',
    desc: 'Unlock two upgrades for all weapons at the forge.',
    cost: { wood: 5, stone: 6, gold: 8 },
  },
  tower: {
    name: 'Watchtower',
    desc: 'A lookout trains you to dodge for half the stamina. Unlocks safe travel home from the woods.',
    cost: { wood: 6, stone: 8, gold: 14 },
  },
}
export const pt = (x: number, y: number): Point => ({ x, y })
export const dist = (a: Point, b: Point) => Math.hypot(b.x - a.x, b.y - a.y)
export const dir = (a: Point, b: Point) => Math.atan2(b.y - a.y, b.x - a.x)
export const step = (p: Point, a: number, d: number) => pt(p.x + Math.cos(a) * d, p.y + Math.sin(a) * d)
export const clamp = (x: number, l: number, h: number) => Math.max(l, Math.min(h, x))
export type SpotKind =
  | Building
  | 'wood'
  | 'stone'
  | 'herbs'
  | 'fire'
  | 'bram'
  | 'elin'
  | 'fox'
  | 'chest'
  | 'east'
  | 'home'
  | 'gate'
  | 'ward'
  | 'exit'
  | 'throne'
  | 'trail'
  | 'knight'
export type Spot = Point & { id: string; kind: SpotKind; name: string; sprite: number; height: number }
const spots: Record<Zone, Spot[]> = { camp: [], woods: [], citadel: [] }
// Actors start at 10, terrain landmarks use their own artwork in the map.
function add(
  zone: Zone,
  kind: SpotKind,
  x: number,
  y: number,
  name: string,
  sprite = -1,
  height = 45,
  id: string = kind,
) {
  spots[zone].push({ id, kind, x, y, name, sprite, height })
}
add('camp', 'bram', 567, 553, 'Bram', 14, 69)
add('camp', 'fire', 484, 524, 'Campfire')
add('camp', 'fox', 896, 616, 'Pip', 16, 44)
add('camp', 'lodge', 600, 335, 'Hearth lodge', 0, 159)
add('camp', 'smithy', 500, 773, 'Smithy', 1, 141)
add('camp', 'tower', 1019, 367, 'Watchtower', 2, 183)
add('camp', 'east', 1388, 494, 'Whisperwood', 8, 88)
add('camp', 'gate', 746, 190, 'Sunken Keep', -1, 74)
add('camp', 'chest', 1437, 672, 'Traveler’s chest', 7, 46, 'gladeChest')
add('camp', 'elin', 678, 344, 'Elin', 15, 73, 'rescued')
add('woods', 'home', 130, 485, 'Briar Glen', 8, 80)
add('woods', 'elin', 392, 318, 'Elin', 15, 73)
add('woods', 'ward', 638, 751, 'Southern seal', 6, 98, 'south')
add('woods', 'ward', 1260, 324, 'Eastern seal', 6, 98, 'eastSeal')
add('woods', 'chest', 1237, 698, 'Royal cache', 7, 49, 'woodChest')
add('woods', 'trail', 827, 155, 'Sunken Keep', 8, 80)
add('citadel', 'exit', 768, 859, 'Briar Glen', 8, 76)
add('citadel', 'knight', 678, 741, 'Captain Aster', 17, 78)
add('citadel', 'throne', 768, 274, 'Hollow Bell', -1, 80)
function resources(zone: Zone, kind: 'wood' | 'stone' | 'herbs', ...points: number[][]) {
  const [sprite, height] = { wood: [3, 53], stone: [4, 53], herbs: [5, 46] }[kind]
  points.forEach(([x, y], i) => add(zone, kind, x, y, labels[kind], sprite, height, zone + kind + i))
}
resources('camp', 'wood', [388, 307], [782, 739], [224, 609], [963, 270])
resources('camp', 'stone', [1018, 684], [657, 414], [310, 704], [1449, 409])
resources('camp', 'herbs', [292, 321], [991, 448], [628, 706], [1430, 579])
resources('woods', 'wood', [260, 626], [705, 305], [1120, 784])
resources('woods', 'stone', [549, 578], [966, 375], [877, 801])
resources('woods', 'herbs', [340, 442], [1002, 693], [795, 589])
export { spots }

type Polygon = number[][]
// Coordinates are in the 1536 x 1024 terrain atlases, measured at the actor's feet.
const terrain: Record<Zone, Polygon[]> = {
  camp: [
    [
      [92, 481],
      [187, 465],
      [223, 364],
      [338, 284],
      [460, 254],
      [681, 255],
      [708, 178],
      [778, 178],
      [841, 239],
      [1057, 242],
      [1092, 309],
      [1077, 393],
      [1106, 466],
      [1370, 466],
      [1388, 385],
      [1465, 396],
      [1505, 478],
      [1494, 675],
      [1390, 730],
      [1360, 626],
      [1354, 536],
      [1104, 536],
      [1074, 729],
      [1011, 793],
      [948, 899],
      [846, 919],
      [815, 792],
      [715, 836],
      [514, 788],
      [339, 738],
      [210, 639],
      [172, 561],
      [82, 529],
    ],
    [
      [228, 459],
      [343, 389],
      [484, 416],
      [568, 469],
      [539, 491],
      [420, 493],
      [398, 539],
      [240, 530],
    ],
    [
      [446, 498],
      [511, 498],
      [523, 530],
      [482, 547],
      [445, 534],
    ],
  ],
  woods: [
    [
      [75, 480],
      [215, 391],
      [354, 334],
      [367, 256],
      [501, 355],
      [755, 208],
      [822, 114],
      [900, 128],
      [874, 241],
      [1042, 343],
      [1200, 336],
      [1291, 219],
      [1390, 367],
      [1484, 474],
      [1373, 632],
      [1253, 739],
      [1100, 838],
      [644, 887],
      [307, 718],
      [174, 688],
    ],
  ],
  citadel: [
    [
      [115, 487],
      [299, 322],
      [542, 333],
      [663, 214],
      [869, 214],
      [1020, 323],
      [1269, 318],
      [1414, 516],
      [1318, 773],
      [1163, 829],
      [878, 839],
      [862, 904],
      [680, 904],
      [642, 834],
      [349, 834],
      [195, 728],
    ],
  ],
}
function inside(p: Point, poly: Polygon) {
  let odd = false
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [x, y] = poly[i],
      [u, v] = poly[j]
    if (y > p.y !== v > p.y && p.x < ((u - x) * (p.y - y)) / (v - y) + x) odd = !odd
  }
  return odd
}
export function walkable(zone: Zone, built: Building[], p: Point) {
  const polygons = terrain[zone]
  if (!inside(p, polygons[0])) return false
  for (let i = 1; i < polygons.length; i++) if (inside(p, polygons[i])) return false
  if (zone === 'camp')
    for (const b of built) {
      const s = spots.camp.find((v) => v.kind === b)!
      if (Math.abs(p.x - s.x) < (b === 'tower' ? 45 : 71) && p.y < s.y + 2 && p.y > s.y - 69) return false
    }
  return true
}

export function clearLine(a: Point, b: Point, can: (p: Point) => boolean) {
  const n = Math.ceil(dist(a, b) / 1.5)
  for (let i = 1; i <= n; i++)
    if (!can(pt(a.x + ((b.x - a.x) * i) / n, a.y + ((b.y - a.y) * i) / n))) return false
  return true
}
// Flood from the player's feet only on a click. Pick the nearest reachable
// tile even if the target is a roof, the water or another non-walkable point.
export function pathTo(start: Point, end: Point, can: (p: Point) => boolean): Point[] {
  if (clearLine(start, end, can)) return [end]
  const nodes = [{ ...start, parent: -1 }],
    seen = new Set([0])
  let best = 0,
    nearest = dist(start, end)
  for (let i = 0; i < nodes.length && nearest > 11; i++) {
    const p = nodes[i]
    for (const [dx, dy] of [
      [16, 0],
      [-16, 0],
      [0, 16],
      [0, -16],
    ]) {
      const x = p.x + dx,
        y = p.y + dy,
        key = Math.round(x - start.x) * 4096 + Math.round(y - start.y)
      if (seen.has(key)) continue
      seen.add(key)
      const next = { x, y, parent: i }
      if (!can(next) || !clearLine(p, next, can)) continue
      nodes.push(next)
      const d = dist(next, end)
      if (d < nearest) {
        best = nodes.length - 1
        nearest = d
      }
    }
  }
  const path: Point[] = []
  while (best > 0) {
    const node = nodes[best]
    path.unshift(pt(node.x, node.y))
    let prev = node.parent
    while (nodes[prev].parent >= 0 && clearLine(node, nodes[nodes[prev].parent], can))
      prev = nodes[prev].parent
    best = prev
  }
  return path
}
