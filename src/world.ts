import { ports, portNames, governors, outer, finding, type Port } from './ports.ts'
function perPort<T>(f: (z: Port, i: number) => T) {
  return Object.fromEntries(ports.map((z, i) => [z, f(z, i)])) as Record<Port, T>
}
export type Point = { x: number; y: number }
export const areas = {
  camp: 'Briar Glen',
  woods: 'Whisperwood',
  citadel: 'Sunken Keep',
  town: 'Crownstead',
  coast: 'Amber Coast',
  frost: 'Frostvale',
  sky: 'Starfall Spire',
  reach: 'Saffron Reach',
  grove: 'Raincourt',
  mere: 'Glassmere',
  valdoria: 'Valdoria',
  drakenshold: 'Drakenshold',
  frostgard: 'Frostgard',
  sylvaris: 'Sylvaris',
  ashenmoor: 'Ashenmoor',
  stormhaven: 'Stormhaven',
  ...portNames,
}
export type Zone = keyof typeof areas
export const kingdomZones = [
  'valdoria',
  'drakenshold',
  'frostgard',
  'sylvaris',
  'ashenmoor',
  'stormhaven',
] as const
export type KingdomZone = (typeof kingdomZones)[number]
export const isKingdomZone = (z: Zone | string): z is KingdomZone =>
  (kingdomZones as readonly string[]).includes(z)
export const scale: Record<Zone, number> = {
  camp: 1,
  woods: 1,
  citadel: 1,
  town: 1.25,
  coast: 1.75,
  frost: 1.75,
  sky: 1.25,
  reach: 2,
  grove: 2.125,
  mere: 2.25,
  valdoria: 2,
  drakenshold: 2,
  frostgard: 2,
  sylvaris: 2,
  ashenmoor: 2,
  stormhaven: 2,
  ...perPort(() => 1.65),
}
export const district = ['mill', 'quarry', 'farm', 'market', 'barracks', 'castle'] as const
export type District = (typeof district)[number]
export const regionPoint = (z: Zone, x: number, y: number) => pt(scale[z] * x, scale[z] * y)
export const arrival: Record<Zone, number[]> = {
  camp: [752, 550],
  woods: [234, 494],
  citadel: [770, 777],
  town: [770, 618],
  coast: [758, 203],
  frost: [787, 812],
  sky: [768, 764],
  reach: [768, 800],
  grove: [768, 800],
  mere: [768, 800],
  valdoria: [768, 800],
  drakenshold: [768, 800],
  frostgard: [768, 800],
  sylvaris: [768, 800],
  ashenmoor: [768, 800],
  stormhaven: [768, 800],
  ...perPort(() => [768, 785]),
}
export const relations: Record<Zone, Zone[]> = {
  camp: ['woods', 'citadel', 'town', 'coast', ...ports],
  town: ['camp', 'coast', 'frost', 'sky', 'reach', 'grove', 'mere', 'valdoria', 'stormhaven'],
  reach: ['town', 'grove', 'mere'],
  grove: ['town', 'reach', 'mere'],
  mere: ['town', 'reach', 'grove'],
  coast: ['town', 'camp', 'woods', ...ports],
  frost: ['town', 'woods', 'sky'],
  sky: ['town', 'frost'],
  woods: ['camp', 'frost', 'coast', 'citadel'],
  citadel: ['camp'],
  valdoria: ['town', 'frostgard', 'ashenmoor'],
  drakenshold: ['frostgard', 'ashenmoor'],
  frostgard: ['valdoria', 'drakenshold'],
  sylvaris: ['ashenmoor', 'stormhaven'],
  ashenmoor: ['valdoria', 'drakenshold', 'sylvaris'],
  stormhaven: ['town', 'sylvaris', ...ports],
  ...perPort<Zone[]>((_z, i) => ['camp', 'coast', 'stormhaven', ports[(i + 1) % 8], ports[(i + 7) % 8]]),
}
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
    desc: 'Give the refugees shelter. Opens the atlas roads and raises health by 20.',
    cost: { wood: 6, stone: 4 },
  },
  smithy: {
    name: 'Smithy',
    desc: 'Unlock two upgrades for all weapons at the forge.',
    cost: { wood: 5, stone: 6, gold: 8 },
  },
  tower: {
    name: 'Watchtower',
    desc: 'Halve the stamina cost of dodging. Use the atlas to revisit any discovered land.',
    cost: { wood: 6, stone: 8, gold: 14 },
  },
}
export const pt = (x: number, y: number): Point => ({ x, y })
export const dist = (a: Point, b: Point) => Math.hypot(b.x - a.x, b.y - a.y)
export const dir = (a: Point, b: Point) => Math.atan2(b.y - a.y, b.x - a.x)
export const step = (p: Point, a: number, d: number) => pt(p.x + Math.cos(a) * d, p.y + Math.sin(a) * d)
export const clamp = (x: number, l: number, h: number) => Math.max(l, Math.min(h, x))
export type SpotKind =
  | 'finn'
  | 'pier'
  | 'portLord'
  | 'evidence'
  | 'vaultDoor'
  | 'pledge'
  | 'post'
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
  | 'route'
  | 'site'
  | 'speaker'
  | 'relic'
  | 'star'
  | 'signal'
  | 'letter'
  | 'board'
  | 'shrine'
  | 'dungeon'
  | 'errand'
  | 'event'
  | 'stable'
export type Spot = Point & { id: string; kind: SpotKind; name: string; sprite: number; height: number }
const spots: Record<Zone, Spot[]> = {
  camp: [],
  woods: [],
  citadel: [],
  town: [],
  coast: [],
  frost: [],
  sky: [],
  reach: [],
  grove: [],
  mere: [],
  valdoria: [],
  drakenshold: [],
  frostgard: [],
  sylvaris: [],
  ashenmoor: [],
  stormhaven: [],
  ...perPort<Spot[]>(() => []),
}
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
  spots[zone].push({ id, kind, ...regionPoint(zone, x, y), name, sprite, height })
}
add('camp', 'bram', 567, 553, 'Bram', 14, 69)
add('camp', 'finn', 760, 395, 'Finn', -1, 81, 'finn-table')
add('camp', 'finn', 1232, 507, 'Finn', -1, 81, 'finn-ferry')
add('camp', 'fire', 484, 524, 'Campfire')
add('camp', 'fox', 896, 616, 'Pip', 16, 44)
add('camp', 'lodge', 600, 335, 'Hearth lodge', 0, 159)
add('camp', 'smithy', 500, 773, 'Smithy', 1, 141)
add('camp', 'tower', 1019, 367, 'Watchtower', 2, 183)
add('camp', 'east', 1388, 494, 'Whisperwood', 8, 88)
add('camp', 'gate', 746, 190, 'Sunken Keep', -1, 74)
add('camp', 'chest', 1437, 672, 'Traveler’s chest', 7, 46, 'gladeChest')
add('camp', 'elin', 678, 344, 'Elin', 15, 73, 'rescued')
add('camp', 'stable', 996, 567, 'Royal stables', 136, 110, 'stable')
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
// Atlas ids 30–38 are monsters, 40–48 are town props, and 50–61 are people and quest items.
function road(from: Zone, to: Zone, x: number, y: number, sprite = 8) {
  add(from, 'route', x, y, areas[to], sprite, sprite === 48 ? 113 : 80, 'to-' + to)
}
road('camp', 'town', 147, 505, 47)
road('camp', 'coast', 880, 833)
road('woods', 'coast', 857, 845)
road('woods', 'frost', 1388, 486)
road('town', 'camp', 1363, 488)
road('town', 'coast', 749, 840)
road('town', 'frost', 766, 169)
road('town', 'sky', 174, 490, 48)
road('coast', 'camp', 803, 118)
road('coast', 'town', 141, 457)
road('coast', 'woods', 1430, 343)
road('frost', 'town', 801, 900)
road('frost', 'woods', 1421, 457)
road('frost', 'sky', 755, 178, 48)
road('sky', 'frost', 184, 521, 48)
road('sky', 'town', 768, 883, 48)
add('town', 'speaker', 899, 513, 'Steward Ysra', 53, 86, 'ysra')
add('coast', 'speaker', 623, 274, 'Captain Mara', 50, 78, 'mara')
add('frost', 'speaker', 688, 720, 'Tor', 51, 78, 'tor')
add('sky', 'speaker', 624, 706, 'Lio', 52, 83, 'lio')
add('town', 'fire', 646, 532, 'Town hearth', 46, 85, 'hearth')
add('town', 'letter', 362, 475, 'Lost dispatch', 57, 42, 'letter')
const plots = [
  [334, 377],
  [1197, 375],
  [366, 752],
  [600, 752],
  [1087, 751],
  [948, 377],
]
district.forEach((b, i) =>
  add(
    'town',
    'site',
    plots[i][0],
    plots[i][1],
    ['Sawmill', 'Quarry', 'Farm', 'Market', 'Barracks', 'Royal keep'][i],
    40 + i,
    i === 5 ? 231 : 175,
    b,
  ),
)
for (const [i, [x, y]] of [
  [327, 618],
  [878, 733],
  [1265, 329],
].entries())
  add('coast', 'relic', x, y, 'Singing shell', 54, 46, 'shell' + i)
for (const [i, [x, y]] of [
  [395, 643],
  [896, 372],
  [1168, 634],
].entries())
  add('frost', 'relic', x, y, 'Frost crystal', 55, 62, 'ice' + i)
add('coast', 'signal', 1087, 614, 'Wreck bell', 46, 100, 'tide')
add('frost', 'signal', 276, 294, 'Mine bell', 46, 100, 'mine')
add('sky', 'signal', 773, 318, 'Orrery', -1, 121, 'orrery')
add('sky', 'star', 375, 494, 'West star', 56, 72, 'west')
add('sky', 'star', 1142, 497, 'East star', 56, 72, 'rising')
add('sky', 'star', 770, 634, 'South star', 56, 72, 'low')
add('coast', 'letter', 1130, 668, 'Captain’s log', 57, 48, 'log')
add('frost', 'letter', 1193, 326, 'Undelivered letter', 57, 51, 'reply')
add('coast', 'chest', 367, 355, 'Keeper’s cache', 7, 48, 'coastChest')
add('frost', 'chest', 1335, 555, 'Snowbound cache', 7, 48, 'frostChest')
add('sky', 'chest', 1122, 686, 'Celestial cache', 7, 48, 'skyChest')
resources('coast', 'wood', [410, 387], [908, 563], [1234, 217], [747, 704])
resources('coast', 'stone', [966, 258], [526, 526], [212, 551])
resources('coast', 'herbs', [541, 203], [681, 438], [1325, 450], [478, 642])
resources('frost', 'wood', [503, 751], [473, 420], [1042, 695])
resources('frost', 'stone', [261, 475], [633, 294], [1134, 409], [928, 822])
resources('frost', 'herbs', [703, 540], [344, 553], [911, 674])
// The three royal roads converge on Crownstead's north and south walls.
road('town', 'reach', 425, 835, 47)
road('town', 'grove', 389, 221, 47)
road('town', 'mere', 1105, 216, 47)
export const crowns = ['reach', 'grove', 'mere'] as const
export type Crown = (typeof crowns)[number]
export const isCrown = (z: Zone): z is Crown => crowns.some((k) => k === z)
for (const [index, z] of crowns.entries()) {
  const other = crowns.filter((k) => k !== z)
  road(z, 'town', 768, 915, 47)
  road(z, other[0], 183, 485)
  road(z, other[1], 1356, 435)
  add(
    z,
    'speaker',
    685,
    739,
    ['Prince Navid', 'Empress Sui', 'King Oren'][index],
    100 + index,
    88,
    ['navid', 'sui', 'oren'][index],
  )
  add(z, 'chest', index === 1 ? 317 : 1206, 252, 'Royal cache', 7, 49, z + 'Chest')
  add(z, 'fire', 926, 732, 'Travelers’ hearth', 46, 80, z + 'Hearth')
  resources(z, 'wood', [360 + index * 49, 676], [1000, 219], [244, 391 + index * 112])
  resources(z, 'stone', [1162, 534 + index * 53], [370, 275 + index * 33], [527, 479])
  resources(z, 'herbs', [444, 800], [1074, 390], [835 + index * 63, 281], [557, 609])
}
add('reach', 'pledge', 360, 544, 'Caravan camp', 104, 101, 'caravan')
add('reach', 'pledge', 1124, 341, 'The last well', 46, 86, 'well')
add('grove', 'pledge', 365, 560, 'Dusk lantern', 105, 101, 'dusk')
add('grove', 'pledge', 783, 236, 'Midnight lantern', 105, 101, 'midnight')
add('grove', 'pledge', 1167, 617, 'Dawn lantern', 105, 101, 'sunrise')
add('mere', 'pledge', 391, 423, 'Mirror of winter', 106, 102, 'winter')
add('mere', 'pledge', 1173, 520, 'Mirror of spring', 106, 102, 'spring')
add('mere', 'pledge', 770, 477, 'Palace sundial', 111, 106, 'glass')

// ── The Age of Conquest: six new kingdoms ────────────────────────────────────
// Roads connect the new realms to Crownstead and to each other.
road('town', 'valdoria', 1238, 792, 47)
road('town', 'stormhaven', 289, 754, 47)
road('valdoria', 'town', 768, 870, 47)
road('valdoria', 'frostgard', 1270, 520)
road('valdoria', 'ashenmoor', 290, 520)
road('drakenshold', 'frostgard', 290, 520)
road('drakenshold', 'ashenmoor', 768, 870)
road('frostgard', 'valdoria', 290, 520)
road('frostgard', 'drakenshold', 1270, 520)
road('sylvaris', 'ashenmoor', 290, 520)
road('sylvaris', 'stormhaven', 1270, 520)
road('ashenmoor', 'valdoria', 290, 520)
road('ashenmoor', 'drakenshold', 1270, 520)
road('ashenmoor', 'sylvaris', 768, 870)
road('stormhaven', 'town', 768, 870, 47)
road('stormhaven', 'sylvaris', 290, 520)

const kingdomInfo: Record<
  KingdomZone,
  { ruler: [string, string, number]; task: string[]; dungeons: [string, string, number, number][] }
> = {
  valdoria: {
    ruler: ['aurelia', 'Empress Aurelia', 54],
    task: ['Shrine of gold', 'Shrine of oaths', 'Shrine of crowns'],
    dungeons: [['crimson', 'Crimson Citadel', 330, 640]],
  },
  drakenshold: {
    ruler: ['vargr', 'Dragonlord Vargr', 55],
    task: ['Dragonfire pyre', 'Wyrm egg altar', 'Rider’s oath stone'],
    dungeons: [['dragonbone', 'Dragonbone Caverns', 1210, 360]],
  },
  frostgard: {
    ruler: ['halvar', 'Jarl Halvar', 56],
    task: ['Winter rune', 'Frozen banner', 'Hearth of ancestors'],
    dungeons: [['frozen', 'The Frozen Abyss', 330, 640]],
  },
  sylvaris: {
    ruler: ['sylva', 'Archdruid Sylva', 57],
    task: ['Moonwell', 'Elder root', 'Fae ring'],
    dungeons: [['moon', 'Temple of the Eternal Moon', 1210, 360]],
  },
  ashenmoor: {
    ruler: ['morvane', 'Queen Morvane', 58],
    task: ['Grave seal', 'Cursed reliquary', 'Pale brazier'],
    dungeons: [
      ['obsidian', 'The Obsidian Labyrinth', 340, 630],
      ['cathedral', 'Cathedral of the Forgotten', 1040, 790],
      ['abyssal', 'The Abyssal Throne', 700, 250],
    ],
  },
  stormhaven: {
    ruler: ['veya', 'Admiral Veya', 59],
    task: ['Storm beacon', 'Tidal anchor', 'Thunder horn'],
    dungeons: [['drowned', 'The Drowned Kingdom', 1210, 360]],
  },
}
for (const z of kingdomZones) {
  const info = kingdomInfo[z]
  add(z, 'speaker', 720, 700, info.ruler[1], 120 + kingdomZones.indexOf(z), 108, info.ruler[0])
  add(z, 'board', 860, 700, 'Contract board', 42, 106, 'board-' + z)
  add(z, 'fire', 980, 660, 'Travelers’ hearth', 46, 82, z + 'Hearth')
  add(z, 'chest', 1220, 700, 'Royal cache', 7, 49, z + 'Cache')
  info.task.forEach((name, i) => {
    const pos = [
      [430, 470],
      [1110, 460],
      [760, 320],
    ][i]
    add(z, 'shrine', pos[0], pos[1], name, 46, 98, 'task-' + z + '-' + i)
  })
  resources(z, 'wood', [320, 410], [900, 790], [520, 820])
  resources(z, 'stone', [960, 350], [370, 750], [1180, 420])
  resources(z, 'herbs', [610, 360], [1180, 760], [570, 610])
  info.dungeons.forEach(([id, name, x, y], _k) => {
    add(z, 'dungeon', x, y, name, 48, 118, 'dg-' + id)
  })
}
// The docks open directly onto the same sea as the Harbor and atlas.
add('camp', 'pier', 1140, 482, 'Harbor', 8, 80, 'pier')
add('coast', 'pier', 774, 411, 'Harbor', 8, 80, 'pier')
add('stormhaven', 'pier', 665, 784, 'Harbor', 8, 80, 'pier')
for (const [i, z] of ports.entries()) {
  const k = outer[i - 4]
  const tokens =
    k?.tokens ??
    [
      ['Brass tap', 'Wellhead', 'Stopcock'],
      ['Fog bell', 'Watch bell', 'Wake bell'],
      ['Elm', 'Cedar', 'Willow'],
      ['Bow knot', 'Stern knot', 'Anchor knot'],
    ][i]
  add(z, 'pier', 768, 873, 'Cast off', 140, 88, 'pier')
  add(z, 'portLord', 768, 548, governors[i], [120, 122, 123, 125, 52, 121, 54, 124][i], 96, 'port-' + z)
  add(
    z,
    'vaultDoor',
    773,
    334,
    k?.dungeon ?? ['Copper Wells', 'White Belfry', 'Orchard of Bones', 'Ninth Sound'][i],
    48,
    124,
    'vault-' + z,
  )
  for (const [j, [x, y]] of [
    [313, 466],
    [1207, 637],
    [1054, 388],
  ].entries())
    add(z, 'evidence', x, y, tokens[j], 104 + j, 74, finding(z, j))
  add(z, 'fire', 600, 664, 'Travelers’ hearth', 46, 75, z + 'Hearth')
  add(z, 'chest', 228, 670, 'Lost cargo', 7, 47, z + 'Cache')
  resources(z, 'wood', [458, 728], [1255, 455])
  resources(z, 'herbs', [518, 421], [1124, 739])
  resources(z, 'stone', [900, 464], [428, 591])
}
export { spots }

type Polygon = number[][]
// Coordinates are in the 1536 x 1024 terrain atlases, measured at the actor's feet.
const terrain: Record<Zone, Polygon[]> = {
  ...perPort<Polygon[]>(() => [
    [
      [115, 481],
      [224, 352],
      [666, 345],
      [768, 310],
      [917, 343],
      [1303, 352],
      [1420, 486],
      [1390, 634],
      [1207, 747],
      [900, 812],
      [809, 835],
      [809, 954],
      [727, 954],
      [727, 835],
      [626, 807],
      [330, 750],
      [143, 638],
    ],
  ]),
  reach: [
    [
      [144, 515],
      [208, 248],
      [434, 171],
      [725, 157],
      [781, 132],
      [1136, 174],
      [1389, 302],
      [1386, 466],
      [1341, 790],
      [1097, 872],
      [826, 888],
      [810, 980],
      [710, 980],
      [700, 890],
      [356, 839],
      [145, 634],
    ],
  ],
  grove: [
    [
      [94, 421],
      [212, 218],
      [692, 179],
      [762, 144],
      [871, 181],
      [1251, 189],
      [1451, 364],
      [1392, 792],
      [1157, 881],
      [815, 926],
      [800, 984],
      [711, 984],
      [697, 911],
      [334, 849],
      [131, 762],
    ],
  ],
  mere: [
    [
      [93, 377],
      [288, 199],
      [679, 166],
      [780, 131],
      [852, 165],
      [1250, 195],
      [1431, 317],
      [1393, 707],
      [1196, 872],
      [832, 921],
      [815, 982],
      [723, 982],
      [680, 911],
      [357, 890],
      [122, 726],
    ],
  ],
  coast: [
    [
      [90, 441],
      [240, 365],
      [421, 319],
      [550, 155],
      [728, 138],
      [805, 65],
      [854, 148],
      [1264, 175],
      [1444, 336],
      [1345, 566],
      [1081, 722],
      [1014, 809],
      [703, 779],
      [613, 823],
      [526, 750],
      [257, 713],
      [143, 600],
    ],
  ],
  frost: [
    [
      [92, 426],
      [273, 254],
      [484, 270],
      [742, 104],
      [978, 266],
      [1253, 316],
      [1448, 433],
      [1296, 609],
      [1158, 787],
      [863, 863],
      [775, 966],
      [677, 860],
      [396, 802],
      [180, 569],
    ],
  ],
  town: [
    [
      [91, 482],
      [186, 302],
      [286, 189],
      [707, 187],
      [763, 109],
      [832, 185],
      [1210, 177],
      [1398, 356],
      [1453, 494],
      [1258, 811],
      [824, 885],
      [750, 974],
      [689, 883],
      [278, 855],
      [155, 604],
    ],
    [
      [713, 469],
      [771, 448],
      [820, 471],
      [798, 512],
      [737, 514],
    ],
  ],
  sky: [
    [
      [100, 523],
      [336, 341],
      [603, 308],
      [758, 266],
      [1071, 305],
      [1339, 407],
      [1415, 506],
      [1155, 674],
      [865, 806],
      [804, 937],
      [699, 908],
      [646, 782],
      [391, 695],
    ],
  ],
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
  valdoria: [
    [
      [260, 310],
      [760, 205],
      [1270, 310],
      [1350, 560],
      [1260, 850],
      [980, 900],
      [768, 920],
      [540, 900],
      [250, 800],
      [180, 520],
    ],
  ],
  drakenshold: [
    [
      [260, 310],
      [760, 205],
      [1270, 310],
      [1350, 560],
      [1260, 850],
      [980, 900],
      [768, 920],
      [540, 900],
      [250, 800],
      [180, 520],
    ],
  ],
  frostgard: [
    [
      [260, 310],
      [760, 205],
      [1270, 310],
      [1350, 560],
      [1260, 850],
      [980, 900],
      [768, 920],
      [540, 900],
      [250, 800],
      [180, 520],
    ],
  ],
  sylvaris: [
    [
      [260, 310],
      [760, 205],
      [1270, 310],
      [1350, 560],
      [1260, 850],
      [980, 900],
      [768, 920],
      [540, 900],
      [250, 800],
      [180, 520],
    ],
  ],
  ashenmoor: [
    [
      [260, 310],
      [760, 205],
      [1270, 310],
      [1350, 560],
      [1260, 850],
      [980, 900],
      [768, 920],
      [540, 900],
      [250, 800],
      [180, 520],
    ],
  ],
  stormhaven: [
    [
      [260, 310],
      [760, 205],
      [1270, 310],
      [1350, 560],
      [1260, 850],
      [980, 900],
      [768, 920],
      [540, 900],
      [250, 800],
      [180, 520],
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
  if (scale[zone] !== 1) p = pt(p.x / scale[zone], p.y / scale[zone])
  if (!inside(p, polygons[0])) return false
  for (let i = 1; i < polygons.length; i++) if (inside(p, polygons[i])) return false
  if (zone === 'camp')
    for (const b of built) {
      const s = spots.camp.find((v) => v.kind === b)!
      if (Math.abs(p.x - s.x) < (b === 'tower' ? 45 : 71) && p.y < s.y + 2 && p.y > s.y - 69) return false
    }
  return true
}

export function onPlot(p: Point, plot: Spot) {
  return Math.abs(p.x - plot.x) < plot.height * 0.438 && p.y < plot.y + 3 && p.y > plot.y - plot.height * 0.46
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
