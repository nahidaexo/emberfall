import { ports } from './ports.ts'
import { newFleet, validFleet, maritime, islands, seaModes, access } from './sea.ts'
// Emberfall v1.4 - conquest state, host armies, kingdoms, dungeons and side contracts.
import type { Cost } from './world.ts'
import { areas, regionPoint, kingdomZones, isKingdomZone, spots, type KingdomZone } from './world.ts'
import type { Game, Save, Enemy } from './game.ts'
import {
  newArmory,
  newSkills,
  newHorse,
  equipmentForBoss,
  validHorse,
  bonus,
  weaponList,
  skillById,
  equipment as equipmentTable,
  elements,
  specs,
} from './armory.ts'
import { contractEnemies, history, sideQuests } from './chronicles14.ts'
import { beginRun, engines } from './expedition.ts'

export type HostUnitId =
  | 'rider'
  | 'cataphract'
  | 'sword'
  | 'spear'
  | 'shield'
  | 'knight'
  | 'cav'
  | 'ha'
  | 'xbow'
  | 'mage'
  | 'healer'
  | 'berserker'
  | 'engineer'
  | 'royal'
  | 'commander'
  | 'valorian'
  | 'dragoon'
  | 'huskarl'
  | 'warden'
  | 'revenant'
  | 'marine'

export type HostRole = {
  name: string
  cost: Cost
  upkeep: number
  hp: number
  dmg: number
  speed: number
  range: number
  armor: number
  role: 'infantry' | 'cavalry' | 'ranged' | 'magic' | 'support' | 'siege'
}

export const hostRoles: Record<HostUnitId, HostRole> = {
  rider: {
    name: 'Horse archer',
    cost: { gold: 12, wood: 2 },
    upkeep: 2,
    hp: 45,
    dmg: 8,
    speed: 1.58,
    range: 2.1,
    armor: 1,
    role: 'cavalry',
  },
  cataphract: {
    name: 'Heavy cavalry',
    cost: { gold: 16, stone: 2 },
    upkeep: 3,
    hp: 74,
    dmg: 11,
    speed: 1.37,
    range: 1.2,
    armor: 3,
    role: 'cavalry',
  },
  sword: {
    name: 'Swordsman',
    cost: { gold: 4 },
    upkeep: 1,
    hp: 40,
    dmg: 6,
    speed: 1.0,
    range: 1.0,
    armor: 1,
    role: 'infantry',
  },
  spear: {
    name: 'Spearman',
    cost: { gold: 4 },
    upkeep: 1,
    hp: 38,
    dmg: 5,
    speed: 0.95,
    range: 1.3,
    armor: 1,
    role: 'infantry',
  },
  shield: {
    name: 'Shieldbearer',
    cost: { gold: 5 },
    upkeep: 1,
    hp: 55,
    dmg: 4,
    speed: 0.85,
    range: 0.9,
    armor: 3,
    role: 'infantry',
  },
  knight: {
    name: 'Knight',
    cost: { gold: 12, stone: 2 },
    upkeep: 2,
    hp: 70,
    dmg: 9,
    speed: 1.1,
    range: 1.0,
    armor: 3,
    role: 'infantry',
  },
  cav: {
    name: 'Light cavalry',
    cost: { gold: 10 },
    upkeep: 2,
    hp: 50,
    dmg: 8,
    speed: 1.6,
    range: 1.0,
    armor: 1,
    role: 'cavalry',
  },
  ha: {
    name: 'Heavy archer',
    cost: { gold: 6, wood: 1 },
    upkeep: 1,
    hp: 34,
    dmg: 7,
    speed: 0.9,
    range: 2.2,
    armor: 0,
    role: 'ranged',
  },
  xbow: {
    name: 'Crossbowman',
    cost: { gold: 7, wood: 1 },
    upkeep: 1,
    hp: 36,
    dmg: 9,
    speed: 0.85,
    range: 2.4,
    armor: 1,
    role: 'ranged',
  },
  mage: {
    name: 'Battle mage',
    cost: { gold: 14, herbs: 2 },
    upkeep: 2,
    hp: 30,
    dmg: 11,
    speed: 0.9,
    range: 2.0,
    armor: 0,
    role: 'magic',
  },
  healer: {
    name: 'Field medic',
    cost: { gold: 8 },
    upkeep: 1,
    hp: 28,
    dmg: 2,
    speed: 0.9,
    range: 1.6,
    armor: 0,
    role: 'support',
  },
  berserker: {
    name: 'Berserker',
    cost: { gold: 9 },
    upkeep: 2,
    hp: 46,
    dmg: 12,
    speed: 1.2,
    range: 1.0,
    armor: 0,
    role: 'infantry',
  },
  engineer: {
    name: 'Engineer',
    cost: { gold: 8, wood: 2 },
    upkeep: 1,
    hp: 32,
    dmg: 3,
    speed: 0.85,
    range: 1.8,
    armor: 0,
    role: 'siege',
  },
  royal: {
    name: 'Royal guard',
    cost: { gold: 20, stone: 3 },
    upkeep: 3,
    hp: 90,
    dmg: 12,
    speed: 1.0,
    range: 1.0,
    armor: 4,
    role: 'infantry',
  },
  commander: {
    name: 'Commander',
    cost: { gold: 16 },
    upkeep: 2,
    hp: 60,
    dmg: 8,
    speed: 1.0,
    range: 1.2,
    armor: 2,
    role: 'support',
  },
  valorian: {
    name: 'Valdorian lancer',
    cost: { gold: 11 },
    upkeep: 2,
    hp: 52,
    dmg: 10,
    speed: 1.5,
    range: 1.2,
    armor: 2,
    role: 'cavalry',
  },
  dragoon: {
    name: 'Drakenshold dragoon',
    cost: { gold: 13 },
    upkeep: 2,
    hp: 58,
    dmg: 11,
    speed: 1.4,
    range: 1.1,
    armor: 2,
    role: 'cavalry',
  },
  huskarl: {
    name: 'Frostgard huskarl',
    cost: { gold: 9 },
    upkeep: 1,
    hp: 62,
    dmg: 8,
    speed: 0.9,
    range: 1.0,
    armor: 3,
    role: 'infantry',
  },
  warden: {
    name: 'Sylvaris warden',
    cost: { gold: 10, herbs: 1 },
    upkeep: 1,
    hp: 44,
    dmg: 7,
    speed: 1.0,
    range: 1.8,
    armor: 1,
    role: 'ranged',
  },
  revenant: {
    name: 'Ashen revenant',
    cost: { gold: 12 },
    upkeep: 2,
    hp: 50,
    dmg: 9,
    speed: 1.0,
    range: 1.2,
    armor: 2,
    role: 'infantry',
  },
  marine: {
    name: 'Storm marine',
    cost: { gold: 11 },
    upkeep: 1,
    hp: 46,
    dmg: 8,
    speed: 1.1,
    range: 1.6,
    armor: 1,
    role: 'ranged',
  },
}

export const hostCap = (s: Save) =>
  120 + (s.conquest?.influence ?? 0) * 2 + (s.conquest?.skills?.nodes?.includes('c-logistics') ? 40 : 0)

export function countHost(host: Record<string, number>) {
  return Object.values(host).reduce((a, b) => a + (b || 0), 0)
}

export function hostUpkeep(host: Record<string, number>) {
  return Object.entries(host).reduce(
    (a, [k, v]) => a + (hostRoles[k as HostUnitId]?.upkeep ?? 0) * (v || 0),
    0,
  )
}

export function hostPower(host: Record<string, number>, s: Save) {
  const b = s.conquest?.skills?.nodes?.includes('c-banner') ? 1.15 : 1
  const h = s.conquest?.skills?.nodes?.includes('c-veteran') ? 1.2 : 1
  return Object.entries(host).reduce((a, [k, v]) => {
    const r = hostRoles[k as HostUnitId]
    return a + (r ? r.dmg * r.hp * (v || 0) * b * h : 0)
  }, 0)
}

export const formations = ['line', 'wall', 'wedge', 'square', 'volley', 'flank', 'ambush', 'retreat'] as const
export type Formation = (typeof formations)[number]
export type Run = {
  crossing?: {
    ships: { x: number; y: number; hp: number }[]
    cargo: { x: number; y: number }[]
    passenger?: string
    course: number
    repairs: number
    order: number
  }
  mode:
    'passage' | 'flotilla' | 'vault' | (typeof seaModes)[number] | 'siege' | 'defend' | 'field' | 'dungeon'
  zone: KingdomZone
  key: string
  stage: number
  route: string
}
export type KingdomState = {
  status: 'neutral' | 'allied' | 'conquered'
  influence: number
  tax: number
  garrison: number
  loyalty: number
  trade: boolean
  scout: boolean
  governor: string
  peace: number
  treasury: number
  fort: number
  rival: number
}
const freshCourt = (i: number): KingdomState => ({
  status: 'neutral',
  influence: 0,
  tax: 0,
  garrison: 0,
  loyalty: 72,
  trade: false,
  scout: false,
  governor: '',
  peace: 0,
  treasury: 60 + i * 14,
  fort: 0,
  rival: -1,
})
export type Conquest = {
  kingdoms: Record<string, KingdomState>
  host: Record<string, number>
  hostXp: number
  influence: number
  ending: '' | 'unite' | 'conquer' | 'pact'
  side: { active: string; done: string[]; progress: Record<string, number> }
  dungeons: Record<string, number>
  kills: number
  armory: ReturnType<typeof import('./armory.ts').newArmory>
  skills: ReturnType<typeof import('./armory.ts').newSkills>
  horse: ReturnType<typeof import('./armory.ts').newHorse>
  essence: number
  invasion: boolean
  invaded: boolean
  formation: string
  sea: ReturnType<typeof newFleet>
  run?: Run
  threat?: KingdomZone
  deadline: number
  command: Formation[]
  captives: number
  activeWeapon: number
  tack: number
  friends: number[]
  feed: string[]
  general: number
  drills: number
  bonusGear: number
}

export function newConquest(): Conquest {
  return {
    kingdoms: Object.fromEntries(kingdomZones.map((z, i) => [z, freshCourt(i)])),
    sea: newFleet(),
    deadline: 0,
    command: ['line', 'line', 'line'],
    captives: 0,
    activeWeapon: 0,
    tack: 0,
    friends: [0, 0],
    feed: [],
    general: 0,
    drills: 0,
    bonusGear: 0,
    host: {
      cav: 12,
      cataphract: 6,
      rider: 8,
      mage: 5,
      commander: 3,
      engineer: 4,
      knight: 4,
      sword: 24,
      spear: 22,
      shield: 12,
      xbow: 8,
      ha: 8,
      healer: 4,
    },
    hostXp: 0,
    influence: 0,
    ending: '',
    side: { active: '', done: [], progress: {} },
    dungeons: {},
    kills: 0,
    armory: newArmory(),
    skills: newSkills(),
    horse: newHorse(),
    essence: 0,
    invasion: false,
    invaded: false,
    formation: 'line',
  }
}

export function validConquest(c: Conquest) {
  if (!c || !c.kingdoms || !c.host || !c.side || !validHorse(c.horse)) return false
  const defaults = newConquest()
  for (const key of Object.keys(defaults) as (keyof Conquest)[])
    if (c[key] === undefined) Object.assign(c, { [key]: defaults[key] })
  const num = (x: number) => Number.isSafeInteger(x) && x >= 0
  if (
    ![
      c.influence,
      c.essence,
      c.hostXp,
      c.tack,
      c.captives,
      c.general,
      c.activeWeapon,
      c.deadline,
      c.kills,
      c.drills,
      c.bonusGear,
    ].every(num)
  )
    return false
  if (
    c.general >= kingdomZones.length ||
    c.drills > 5 ||
    !['', 'unite', 'conquer', 'pact'].includes(c.ending) ||
    (c.threat && !isKingdomZone(c.threat))
  )
    return false
  if (!Object.entries(c.host).every(([k, n]) => Object.hasOwn(hostRoles, k) && num(n) && n <= 250))
    return false
  if (!Array.isArray(c.command) || c.command.length !== 3 || c.command.some((f) => !formations.includes(f)))
    return false
  if (
    !Array.isArray(c.side.done) ||
    !c.side.progress ||
    !c.dungeons ||
    !Array.isArray(c.feed) ||
    !c.friends.every(num) ||
    c.friends.length !== 2
  )
    return false
  const job = (id: string) => sideQuests.some((q) => q.id === id)
  if (
    (c.side.active && !job(c.side.active)) ||
    !c.side.done.every(job) ||
    !Object.values(c.side.progress).every(num) ||
    !Object.values(c.dungeons).every(num) ||
    !c.feed.every((line) => typeof line === 'string' && !/[<>]/.test(line))
  )
    return false
  for (const [i, z] of kingdomZones.entries()) {
    const s = (c.kingdoms[z] = { ...freshCourt(i), ...c.kingdoms[z] })
    if (
      s.loyalty > 100 ||
      s.tax > 3 ||
      s.fort > 3 ||
      !['neutral', 'allied', 'conquered'].includes(s.status) ||
      ![s.influence, s.tax, s.garrison, s.loyalty, s.fort, s.peace, s.treasury].every(num) ||
      !['', 'reeve', 'marshal'].includes(s.governor) ||
      !Number.isInteger(s.rival) ||
      s.rival < -1 ||
      s.rival >= 6
    )
      return false
  }
  if (!validFleet(c.sea)) return false
  const r = c.run,
    a = c.armory
  if (
    r &&
    (!isKingdomZone(r.zone) ||
      !num(r.stage) ||
      !['field', 'siege', 'defend', 'dungeon', 'passage', 'flotilla', 'vault', ...seaModes].includes(
        r.mode,
      ) ||
      (r.mode === 'dungeon' ? !Object.hasOwn(dungeonMeta, r.key) || r.stage > 4 : r.stage > 5))
  )
    return false
  if (
    r &&
    ((['passage', 'flotilla'].includes(r.mode) && r.stage !== 0) || (r.mode === 'vault' && r.stage > 2))
  )
    return false
  if (r?.crossing !== undefined) {
    const b = r.crossing
    const onSea = (p: { x: number; y: number }) =>
      Number.isFinite(p.x) && Number.isFinite(p.y) && p.x >= 100 && p.x <= 3200 && p.y >= 100 && p.y <= 2100
    if (
      !b ||
      r.mode !== 'passage' ||
      !Number.isInteger(b.course) ||
      b.course < -1 ||
      b.course > 9 ||
      (b.passenger !== undefined && typeof b.passenger !== 'string') ||
      !num(b.repairs) ||
      b.repairs > 2 ||
      !num(b.order) ||
      b.order > 2 ||
      !Array.isArray(b.ships) ||
      b.ships.length !== 7 ||
      !b.ships[0].hp ||
      !b.ships.every((p) => onSea(p) && num(p.hp) && p.hp <= 530) ||
      !Array.isArray(b.cargo) ||
      b.cargo.length > 9 ||
      !b.cargo.every(onSea)
    )
      return false
  }
  if (r && maritime(r.mode)) {
    const i = Number(r.key)
    if (
      !islands[i] ||
      String(i) !== r.key ||
      islands[i].shore !== r.zone ||
      !access(c.sea, i) ||
      c.sea.chapter[i] < seaModes.findIndex((m) => m === r.mode) ||
      r.stage > (r.mode === 'delve' ? 2 : 0)
    )
      return false
  }
  if (
    r &&
    ((r.mode === 'siege' && r.stage > 0 && !engines.includes(r.route)) ||
      (r.mode === 'dungeon' && r.stage > 2 && !['secret', 'honor'].includes(r.route)) ||
      (['defend', 'field'].includes(r.mode) && r.stage !== 0))
  )
    return false
  if (
    !a.kills ||
    !Object.values(a.kills).every(num) ||
    new Set(a.worn.map((id) => equipmentTable[id]?.slot)).size !== a.worn.length ||
    !a.owned.every((k) => weaponList.some((w) => w.id === k)) ||
    !a.worn.every((k) => a.pieces.includes(k) && Object.hasOwn(equipmentTable, k)) ||
    !a.pieces.every((k) => Object.hasOwn(equipmentTable, k)) ||
    !c.skills.nodes.every((k) => skillById(k)) ||
    (c.skills.spec && !Object.hasOwn(specs, c.skills.spec)) ||
    (a.enchant && !elements.includes(a.enchant))
  )
    return false
  return !!weaponList[c.activeWeapon]
}
// ── Kingdom metadata ─────────────────────────────────────────────────────────
export type KingdomMeta = {
  ruler: string
  culture: string
  title: string
  intro: string
  task: string
  hint: string
  victory: string
  lines: string[]
  boss: string
  dungeon: string
  unit: HostUnitId
  resourceGain: Partial<Record<string, number>>
  colors: [string, string]
}
export const kingdoms: Record<string, KingdomMeta> = {
  valdoria: {
    ruler: 'aurelia',
    culture: 'Gold',
    title: 'Empress Aurelia',
    intro: 'The gilded court of Valdoria.',
    task: 'Shrine of gold, oaths and crowns.',
    hint: 'Send envoys and win the court.',
    victory: 'Aurelia bends the knee.',
    lines: ['Gold buys loyalty.'],
    boss: 'colossus',
    dungeon: 'crimson',
    unit: 'valorian',
    resourceGain: { gold: 12 },
    colors: ['#f6d365', '#b8860b'],
  },
  drakenshold: {
    ruler: 'vargr',
    culture: 'Fire',
    title: 'Dragonlord Vargr',
    intro: 'The dragon aeries of Drakenshold.',
    task: 'Dragonfire pyre and wyrm eggs.',
    hint: 'Break the dragon flights.',
    victory: 'Vargr yields his aeries.',
    lines: ['Fire answers fire.'],
    boss: 'ignaroth',
    dungeon: 'dragonbone',
    unit: 'dragoon',
    resourceGain: { stone: 8, gold: 6 },
    colors: ['#ff6b35', '#8b1a1a'],
  },
  frostgard: {
    ruler: 'halvar',
    culture: 'Ice',
    title: 'Jarl Halvar',
    intro: 'The frozen halls of Frostgard.',
    task: 'Winter runes and ancestral hearths.',
    hint: 'Endure the cold and the jarl.',
    victory: 'Halvar joins the alliance.',
    lines: ['Winter tests the worthy.'],
    boss: 'fenrath',
    dungeon: 'frozen',
    unit: 'huskarl',
    resourceGain: { stone: 10 },
    colors: ['#a8d8ea', '#2c5f8a'],
  },
  sylvaris: {
    ruler: 'sylva',
    culture: 'Nature',
    title: 'Archdruid Sylva',
    intro: 'The moonlit groves of Sylvaris.',
    task: 'Moonwells and elder roots.',
    hint: 'Respect the old magic.',
    victory: 'Sylva lends the groves.',
    lines: ['The forest remembers.'],
    boss: 'nythera',
    dungeon: 'moon',
    unit: 'warden',
    resourceGain: { herbs: 8 },
    colors: ['#7cffb2', '#1e6b3a'],
  },
  ashenmoor: {
    ruler: 'morvane',
    culture: 'Shadow',
    title: 'Queen Morvane',
    intro: 'The shadowed moors of Ashenmoor.',
    task: 'Grave seals and cursed reliquaries.',
    hint: 'Cleanse the moor.',
    victory: 'Morvane’s throne empties.',
    lines: ['Shadows hide knives.'],
    boss: 'hollow',
    dungeon: 'obsidian',
    unit: 'revenant',
    resourceGain: { herbs: 4, gold: 8 },
    colors: ['#9b7cff', '#3a1a5c'],
  },
  stormhaven: {
    ruler: 'veya',
    culture: 'Storm',
    title: 'Admiral Veya',
    intro: 'The storm-wracked coasts of Stormhaven.',
    task: 'Storm beacons and tidal anchors.',
    hint: 'Weather the storm fleet.',
    victory: 'Veya sails with you.',
    lines: ['The sea obeys the bold.'],
    boss: 'tempest',
    dungeon: 'drowned',
    unit: 'marine',
    resourceGain: { gold: 10, wood: 6 },
    colors: ['#5cc8ff', '#0a3d6b'],
  },
}

export const dungeonMeta: Record<
  string,
  {
    name: string
    boss: string
    hint: string
    rooms: string[]
    guards: number
    essence: number
    relic: string
  }
> = {
  crimson: {
    name: 'Crimson Citadel',
    boss: 'varkos',
    hint: 'Enter the red keep.',
    rooms: ['outer', 'inner'],
    guards: 6,
    essence: 3,
    relic: 'Bloodoath',
  },
  dragonbone: {
    name: 'Dragonbone Caverns',
    boss: 'eyes',
    hint: 'Descend into the bone caves.',
    rooms: ['outer', 'inner'],
    guards: 6,
    essence: 3,
    relic: 'Thousand-Eyed Mask',
  },
  frozen: {
    name: 'The Frozen Abyss',
    boss: 'rimewraith',
    hint: 'Break the ice.',
    rooms: ['outer', 'inner'],
    guards: 6,
    essence: 3,
    relic: 'Frozen Halo',
  },
  moon: {
    name: 'Temple of the Eternal Moon',
    boss: 'oracle',
    hint: 'Walk the moonlit halls.',
    rooms: ['outer', 'inner'],
    guards: 6,
    essence: 3,
    relic: 'Moonwoven Robe',
  },
  obsidian: {
    name: 'The Obsidian Labyrinth',
    boss: 'malachar',
    hint: 'Find the general.',
    rooms: ['outer', 'inner'],
    guards: 6,
    essence: 3,
    relic: 'Oathbreaker Plate',
  },
  cathedral: {
    name: 'Cathedral of the Forgotten',
    boss: 'choir',
    hint: 'Hear the choir.',
    rooms: ['outer', 'inner'],
    guards: 6,
    essence: 4,
    relic: 'Hymn of Bones',
  },
  drowned: {
    name: 'The Drowned Kingdom',
    boss: 'admiral',
    hint: 'Dive the ruins.',
    rooms: ['outer', 'inner'],
    guards: 6,
    essence: 3,
    relic: 'Tidepiercer',
  },
  abyssal: {
    name: 'The Abyssal Throne',
    boss: 'abyssal',
    hint: 'Face the deep.',
    rooms: ['outer', 'inner'],
    guards: 8,
    essence: 5,
    relic: 'Crown of the Deep',
  },
}

export const settled = (s: Save) => kingdomZones.filter((z) => s.conquest.kingdoms[z].status !== 'neutral')
export const journal = (s: Save, entry: string) => {
  const log = s.conquest.feed
  log.unshift('Day ' + (1 + Math.floor(s.minutes / 1440)) + ' · ' + entry)
  log.length = Math.min(6, log.length)
}
export function unitLock(s: Save, id: HostUnitId) {
  const z = kingdomZones.find((z) => kingdoms[z].unit === id)
  return z && s.conquest.kingdoms[z].status === 'neutral' ? areas[z] : ''
}
export function resolveCourt(g: Game, z: KingdomZone, conquer: boolean) {
  const c = g.s.conquest,
    k = c.kingdoms[z]
  if (k.status !== 'neutral') return
  k.status = conquer ? 'conquered' : 'allied'
  k.loyalty = conquer ? 54 : 92
  k.tax = conquer ? 2 : 1
  k.garrison = 12
  k.rival = -1
  const id = kingdoms[z].unit
  c.host[id] = Math.min(250, (c.host[id] || 0) + 6)
  g.flag((conquer ? 'conquer-' : 'ally-') + z)
  if (!g.has('reward-' + z)) {
    g.flag('reward-' + z)
    g.earn(80)
    c.influence += 8
    c.friends[conquer ? 0 : 1] += 2
    g.s.bag.gold += conquer ? 65 : 30
  }
  const msg = areas[z] + (conquer ? ' taken' : ' allied') + ' · 6 regional troops'
  journal(g.s, msg)
  g.tell(msg)
}
export function kingdomAudience(g: Game, z: KingdomZone) {
  const k = kingdoms[z],
    index = kingdomZones.indexOf(z),
    h = history[index],
    first = !g.has('court-' + z)
  const won = g.has(k.boss),
    ready = won && g.s.conquest.kingdoms[z].status === 'neutral'
  const choices: [string, string][] = first
    ? [['court-' + z, 'Accept the commission']]
    : ready
      ? [
          ['ally-' + z, 'Sign alliance'],
          ['conquer-' + z, 'Lay siege'],
        ]
      : won
        ? [['conquest', 'Manage the realm']]
        : []
  return {
    name: k.title,
    role: h[0],
    portrait: 120 + index,
    speech: won ? h[3] : h[1],
    hint: ready
      ? 'Allies trade freely. A conquered province pays higher taxes but may rebel.'
      : won
        ? k.victory
        : h[2],
    choices,
  }
}
export function kingdomStoryAction(g: Game, id: string) {
  const z = g.s.zone
  if (!isKingdomZone(z) || !kingdomAudience(g, z).choices.some(([key]) => key === id)) return
  if (id.startsWith('conquer-')) return beginRun(g, 'siege', z)
  if (id.startsWith('court-')) {
    g.flag(id)
    g.earn(25)
    g.s.bag.potions += 3
    g.heal(g.maxHp)
  } else resolveCourt(g, z, false)
  g.open(null)
  g.sound('reward')
  g.changed()
}
export function shrineAction(g: Game, id: string) {
  const z = g.s.zone
  if (!isKingdomZone(z) || !g.has('court-' + z)) return g.tell('Ask the ruler about this shrine')
  if (g.has(id)) return g.tell('The shrine is awake')
  g.flag(id)
  g.earn(22)
  g.effect('ring', g.p, kingdoms[z].colors[0], 0.6, 119)
  g.sound('rift')
  if (shrines(g, z) === 3) {
    g.heal(g.maxHp)
    summonKingdomBoss(g, z)
  } else g.tell('Awakened · ' + shrines(g, z) + '/3')
}
export const shrines = (g: Game, z: KingdomZone) =>
  spots[z].filter((m) => m.kind === 'shrine' && g.has(m.id)).length
function summonKingdomBoss(g: Game, z: KingdomZone) {
  const key = kingdoms[z].boss
  if (g.has(key) || g.foes.some((e) => e.id === key)) return
  const p = regionPoint(z, 763, 478)
  g.spawn(key as Enemy['kind'], key, p.x, p.y, 0.43)
}
export function dungeonAction(g: Game, id: string) {
  const z = g.s.zone,
    key = id.slice(3)
  if (!isKingdomZone(z) || !dungeonMeta[key] || !spots[z].some((m) => m.id === id)) return
  if (key === 'abyssal' && (settled(g.s).length < 6 || !g.has('depth-cathedral')))
    return g.tell('Settle six kingdoms and finish the Cathedral first')
  beginRun(g, 'dungeon', z, key)
}
export function populateKingdom(g: Game) {
  const z = g.s.zone
  if (!isKingdomZone(z)) return
  const h = history[kingdomZones.indexOf(z)]
  for (const [i, p] of [
    [412, 414],
    [1041, 369],
    [682, 555],
    [898, 340],
    [1120, 541],
    [469, 704],
  ].entries()) {
    const id = z + '-patrol-' + i
    if (!g.s.dead.includes(id) && !(g.s.conquest.kingdoms[z].status !== 'neutral' && i > 2))
      g.spawn(i % 2 ? h[4] : h[5], id, p[0] * 2, p[1] * 2, 1.4)
  }
  if (shrines(g, z) === 3) summonKingdomBoss(g, z)
  contractEnemies(g)
}
export function onKingdomKill(g: Game, f: Enemy) {
  const c = g.s.conquest,
    a = c.armory,
    e = equipmentForBoss(f.kind)
  if (e && !a.pieces.includes(e.id)) {
    a.pieces.push(e.id)
    c.essence += 3
    c.influence += 4
    g.tell('Legendary · ' + e.name)
  }
}
export const payroll = (s: Save) => Math.ceil(Math.max(0, hostUpkeep(s.conquest.host) - 165) / 12)
export function conquestDawn(g: Game, days: number) {
  const s = g.s,
    c = s.conquest
  for (let d = 0; d < Math.min(365, days); d++) {
    const day = g.dawnDay - days + d + 1
    for (const z of ports.slice(4)) {
      if (g.has('crown-' + z)) s.bag.gold += 24
      if (g.has('free-' + z)) s.bag.potions += 2
    }
    for (const treaty of c.sea.terms) {
      if (treaty === 'annex') s.bag.gold += 18
      if (treaty === 'charter') {
        s.bag.wood += 6
        s.bag.stone += 3
        s.bag.potions++
      }
    }
    const owned = settled(s)
    if (c.threat && day > c.deadline && !c.run) {
      const k = c.kingdoms[c.threat]
      if (k.fort * 10 + k.garrison >= 35) {
        k.garrison = Math.max(0, k.garrison - 6)
        journal(s, areas[c.threat] + ' held the line')
      } else {
        k.status = 'neutral'
        k.trade = false
        k.garrison = 0
        journal(s, areas[c.threat] + ' broke away. Return to court.')
      }
      c.threat = undefined
    }
    for (const [i, z] of kingdomZones.entries()) {
      const k = c.kingdoms[z],
        rival = kingdomZones[(i + day) % 6]
      k.treasury = Math.min(600, k.treasury + 7 + i)
      if (k.status === 'neutral') {
        if (day % 3 === 0 && z !== rival) {
          k.rival = kingdomZones.indexOf(rival)
          k.garrison = Math.min(42, k.garrison + 4)
          journal(
            s,
            areas[z] + (day % 2 ? ' is mobilizing against ' : ' signed a league with ') + areas[rival],
          )
        }
        continue
      }
      for (const item of ['gold', 'stone', 'wood', 'herbs'] as const)
        s.bag[item] += kingdoms[z].resourceGain[item] || 0
      const levy = Math.min(
        k.treasury,
        Math.floor((k.tax * 7 + (k.governor === 'reeve' ? 8 : 0)) * bonus(s).tax),
      )
      k.treasury -= levy
      s.bag.gold += levy + (k.trade ? 9 : 0)
      k.loyalty = Math.max(
        0,
        Math.min(100, k.loyalty + 4 - k.tax * 3 + (k.trade ? 2 : 0) + (k.governor ? 1 : 0)),
      )
      if (k.governor === 'marshal') k.garrison = Math.min(40, k.garrison + 3)
      if (!c.threat && k.peace < day && (k.loyalty < 30 || ((day + i) % 6 === 0 && owned.length))) {
        c.threat = z
        c.deadline = day + 2
        journal(
          s,
          (k.loyalty < 30 ? 'Revolt in ' : 'Invasion of ') + areas[z] + ' · hold until day ' + c.deadline,
        )
      }
    }
    const bill = payroll(s)
    if (bill > s.bag.gold)
      for (const z of owned) c.kingdoms[z].loyalty = Math.max(0, c.kingdoms[z].loyalty - 8)
    s.bag.gold = Math.max(0, s.bag.gold - bill)
  }
}
