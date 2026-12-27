// Emberfall v1.4 — weapons, skills, equipment and horses.
// This module holds data and pure rules. The simulation in game.ts calls it.
import type { Cost } from './world.ts'
import type { Save } from './game.ts'

export type Element = 'flame' | 'frost' | 'storm' | 'venom'
export const elements: Element[] = ['flame', 'frost', 'storm', 'venom']
export const elementNames: Record<Element, string> = {
  flame: 'Flame',
  frost: 'Frost',
  storm: 'Storm',
  venom: 'Venom',
}

export type WeaponDef = {
  id: string
  name: string
  className: string
  style: 'melee' | 'ranged' | 'magic'
  icon: number
  damage: number
  cooldown: number
  range: number
  duration: number
  shots: number
  spread: number
  status: Element | ''
  special: string
  desc: string
  training: number
}

// The first three keep the Hollow Bell timings. The next eight are the new classes.
export const weaponList: WeaponDef[] = [
  {
    id: 'longsword',
    name: 'Longsword',
    className: 'Sword',
    style: 'melee',
    icon: 0,
    damage: 1,
    cooldown: 0.34,
    range: 100,
    duration: 0.3,
    shots: 1,
    spread: 0,
    status: '',
    special: 'Finisher sweeps every enemy around Rowan.',
    desc: 'Quick, balanced strikes. Every third blow is a wide finisher.',
    training: 0,
  },
  {
    id: 'waraxe',
    name: 'War axe',
    className: 'Axe',
    style: 'melee',
    icon: 1,
    damage: 1.75,
    cooldown: 0.69,
    range: 120,
    duration: 0.47,
    shots: 1,
    spread: 0,
    status: '',
    special: 'Every hit staggers and interrupts.',
    desc: 'A slow, heavy cleave that breaks enemy windups.',
    training: 0,
  },
  {
    id: 'longbow',
    name: 'Longbow',
    className: 'Bow',
    style: 'ranged',
    icon: 2,
    damage: 0.87,
    cooldown: 0.52,
    range: 470,
    duration: 0.32,
    shots: 1,
    spread: 0.15,
    status: '',
    special: 'Third shot looses a three-arrow fan.',
    desc: 'Strikes from range. Keep moving between shots.',
    training: 0,
  },
  {
    id: 'greatsword',
    name: 'Greatsword',
    className: 'Greatsword',
    style: 'melee',
    icon: 0,
    damage: 1.55,
    cooldown: 0.58,
    range: 140,
    duration: 0.52,
    shots: 1,
    spread: 0,
    status: '',
    special: 'Finisher is a crushing ground slam with shockwave.',
    desc: 'A towering blade with long reach and brutal finishers.',
    training: 30,
  },
  {
    id: 'daggers',
    name: 'Dual daggers',
    className: 'Daggers',
    style: 'melee',
    icon: 1,
    damage: 0.62,
    cooldown: 0.22,
    range: 86,
    duration: 0.24,
    shots: 1,
    spread: 0,
    status: 'venom',
    special: 'Fast strikes with a high critical chance.',
    desc: 'Short blades that strike in a blur and punish with critical hits.',
    training: 30,
  },
  {
    id: 'spear',
    name: 'Spear',
    className: 'Spear',
    style: 'melee',
    icon: 0,
    damage: 1.14,
    cooldown: 0.4,
    range: 162,
    duration: 0.38,
    shots: 1,
    spread: 0,
    status: '',
    special: 'Long reach. Strikes twice on a finisher.',
    desc: 'Keep enemies at the point. Very long reach.',
    training: 28,
  },
  {
    id: 'warhammer',
    name: 'Warhammer',
    className: 'Warhammer',
    style: 'melee',
    icon: 1,
    damage: 1.9,
    cooldown: 0.78,
    range: 116,
    duration: 0.56,
    shots: 1,
    spread: 0,
    status: 'storm',
    special: 'Disrupts casting. A finisher sends out a shock ring.',
    desc: 'Slow, crushing blows that break guards and stun.',
    training: 34,
  },
  {
    id: 'katana',
    name: 'Katana',
    className: 'Katana',
    style: 'melee',
    icon: 0,
    damage: 1.28,
    cooldown: 0.28,
    range: 112,
    duration: 0.3,
    shots: 1,
    spread: 0,
    status: '',
    special: 'High critical chance and quick recovery.',
    desc: 'A folded blade that rewards clean timing.',
    training: 36,
  },
  {
    id: 'staff',
    name: 'Magical staff',
    className: 'Staff',
    style: 'magic',
    icon: 12,
    damage: 1.15,
    cooldown: 0.48,
    range: 430,
    duration: 0.45,
    shots: 1,
    spread: 0,
    status: 'flame',
    special: 'Bolts burst on impact and can freeze or burn.',
    desc: 'A focus for battle magic. Each bolt is an elemental burst.',
    training: 40,
  },
  {
    id: 'crossbow',
    name: 'Crossbow',
    className: 'Crossbow',
    style: 'ranged',
    icon: 2,
    damage: 1.85,
    cooldown: 0.72,
    range: 520,
    duration: 0.4,
    shots: 1,
    spread: 0,
    status: '',
    special: 'Long-range bolt with high impact damage.',
    desc: 'One heavy bolt. It pierces the toughest hides.',
    training: 36,
  },
  {
    id: 'lance',
    name: 'War lance',
    className: 'Lance',
    style: 'melee',
    icon: 0,
    damage: 1.45,
    cooldown: 0.62,
    range: 168,
    duration: 0.5,
    shots: 1,
    spread: 0,
    status: '',
    special: 'Mounted charges gain up to +80% damage and knockback.',
    desc: 'A cavalry lance. Its true power shows at a gallop.',
    training: 42,
  },
]
export const weapon = (n: number) => weaponList[n] ?? weaponList[0]
export const weaponKey: Record<string, number> = {
  '1': 0,
  '2': 1,
  '3': 2,
  '4': 3,
  '5': 4,
  '6': 5,
  '7': 6,
  '8': 7,
  '9': 8,
  '0': 9,
  '-': 10,
}

export function weaponUnlocked(s: Save, index: number) {
  const w = weaponList[index]
  if (!w) return false
  return w.training === 0 || s.conquest.armory.owned.includes(w.id)
}

export type Armory = {
  owned: string[]
  enchant: '' | Element
  pieces: string[]
  worn: string[]
  kills: Record<string, number>
}

export function newArmory(): Armory {
  return { owned: ['longsword', 'waraxe', 'longbow'], enchant: '', pieces: [], worn: [], kills: {} }
}

export const rarity = {
  rare: { name: 'Rare', color: '#6fd4ff', power: 1 },
  epic: { name: 'Epic', color: '#d58cff', power: 2 },
  legendary: { name: 'Legendary', color: '#ffce5c', power: 3 },
} as const
export type Rarity = keyof typeof rarity

export type Equipment = {
  id: string
  name: string
  slot: 'armor' | 'trinket' | 'relic'
  rarity: Rarity
  power: number
  hp: number
  crit: number
  desc: string
  boss: string
}

// One exclusive legendary drops from each new boss.
export const equipment: Record<string, Equipment> = {
  colossus: {
    id: 'colossus',
    name: 'Gilded Aegis',
    slot: 'armor',
    rarity: 'legendary',
    power: 4,
    hp: 40,
    crit: 0.03,
    desc: 'A golden breastplate that turns royal steel.',
    boss: 'The Gilded Colossus',
  },
  ignaroth: {
    id: 'ignaroth',
    name: 'Heart of Cinders',
    slot: 'trinket',
    rarity: 'legendary',
    power: 7,
    hp: 20,
    crit: 0.05,
    desc: 'A dragon scale that never cools.',
    boss: 'Ignaroth, the Ancient Flame Dragon',
  },
  fenrath: {
    id: 'fenrath',
    name: 'Winter’s Fang',
    slot: 'trinket',
    rarity: 'legendary',
    power: 6,
    hp: 35,
    crit: 0.04,
    desc: 'An icy fang from the Frost Beast.',
    boss: 'Fenrath, the Frost Beast',
  },
  nythera: {
    id: 'nythera',
    name: 'Crown of Tides',
    slot: 'relic',
    rarity: 'legendary',
    power: 5,
    hp: 25,
    crit: 0.06,
    desc: 'A moonstone crown that sharpens every spell.',
    boss: 'Queen Nythera, the Moon Witch',
  },
  hollow: {
    id: 'hollow',
    name: 'Titan’s Rib',
    slot: 'armor',
    rarity: 'legendary',
    power: 3,
    hp: 70,
    crit: 0,
    desc: 'A bone plate from the Hollow Titan.',
    boss: 'The Hollow Titan',
  },
  tempest: {
    id: 'tempest',
    name: 'Stormheart',
    slot: 'trinket',
    rarity: 'legendary',
    power: 8,
    hp: 20,
    crit: 0.05,
    desc: 'Lightning sleeps inside this pearl.',
    boss: 'The Tempest Sovereign',
  },
  varkos: {
    id: 'varkos',
    name: 'Bloodoath',
    slot: 'relic',
    rarity: 'legendary',
    power: 10,
    hp: 15,
    crit: 0.08,
    desc: 'A crimson blade that drinks the wounds it makes.',
    boss: 'Varkos, the Blood Emperor',
  },
  rimewraith: {
    id: 'rimewraith',
    name: 'Frozen Halo',
    slot: 'trinket',
    rarity: 'legendary',
    power: 5,
    hp: 30,
    crit: 0.05,
    desc: 'A crown of ice from the Frozen Abyss.',
    boss: 'The Frostbound Regent',
  },
  eyes: {
    id: 'eyes',
    name: 'Thousand-Eyed Mask',
    slot: 'trinket',
    rarity: 'legendary',
    power: 5,
    hp: 20,
    crit: 0.12,
    desc: 'It sees every opening.',
    boss: 'The Thousand-Eyed Guardian',
  },
  oracle: {
    id: 'oracle',
    name: 'Moonwoven Robe',
    slot: 'armor',
    rarity: 'legendary',
    power: 4,
    hp: 45,
    crit: 0.04,
    desc: 'Woven from moonlight in the temple.',
    boss: 'The Moonbound Oracle',
  },
  malachar: {
    id: 'malachar',
    name: 'Oathbreaker Plate',
    slot: 'armor',
    rarity: 'legendary',
    power: 5,
    hp: 55,
    crit: 0.03,
    desc: 'Armour of a general who forgot his king.',
    boss: 'Malachar, the Fallen General',
  },
  choir: {
    id: 'choir',
    name: 'Hymn of Bones',
    slot: 'relic',
    rarity: 'legendary',
    power: 9,
    hp: 20,
    crit: 0.06,
    desc: 'The forgotten still sing through it.',
    boss: 'The Forgotten Choir',
  },
  admiral: {
    id: 'admiral',
    name: 'Tidepiercer',
    slot: 'trinket',
    rarity: 'legendary',
    power: 8,
    hp: 20,
    crit: 0.07,
    desc: 'A compass that points at weak points.',
    boss: 'The Drowned Admiral',
  },
  abyssal: {
    id: 'abyssal',
    name: 'Crown of the Deep',
    slot: 'relic',
    rarity: 'legendary',
    power: 12,
    hp: 50,
    crit: 0.1,
    desc: 'The ancient throne’s last gift.',
    boss: 'The Abyssal King',
  },
}
export const equipmentForBoss = (kind: string) => equipment[kind]

// ── Skill trees ───────────────────────────────────────────────────────────────
export type Spec = 'warrior' | 'ranger' | 'mage' | 'commander'
export const specs: Record<
  Spec,
  { name: string; tagline: string; icon: number; ultimate: string; ultDesc: string }
> = {
  warrior: {
    name: 'Warrior',
    tagline: 'Break the line. Stand in the storm.',
    icon: 0,
    ultimate: 'Crimson Whirl',
    ultDesc: 'A spinning slash that staggers nearby enemies.',
  },
  ranger: {
    name: 'Ranger',
    tagline: 'Strike first. Never be caught.',
    icon: 2,
    ultimate: 'Storm Volley',
    ultDesc: 'Loose a ring of enchanted arrows in all directions.',
  },
  mage: {
    name: 'Mage',
    tagline: 'Bend fire, frost and storm to your will.',
    icon: 12,
    ultimate: 'Falling Star',
    ultDesc: 'Call down a blazing meteor that explodes and burns.',
  },
  commander: {
    name: 'Commander',
    tagline: 'Win battles before the armies meet.',
    icon: 22,
    ultimate: 'War Horn',
    ultDesc: 'Rally your host, heal Rowan and terrify nearby foes.',
  },
}
export type SkillNode = {
  id: string
  spec: Spec
  name: string
  desc: string
  requires: string
  cost: number
}
export const skillNodes: SkillNode[] = [
  {
    id: 'w-cleave',
    spec: 'warrior',
    name: 'Iron Cleave',
    desc: '+5 power with every weapon.',
    requires: '',
    cost: 1,
  },
  {
    id: 'w-vitality',
    spec: 'warrior',
    name: 'Iron Hide',
    desc: '+35 maximum health.',
    requires: 'w-cleave',
    cost: 1,
  },
  {
    id: 'w-execute',
    spec: 'warrior',
    name: 'Executioner',
    desc: 'Finishers deal +30% damage and crit more often.',
    requires: 'w-vitality',
    cost: 1,
  },
  {
    id: 'r-volley',
    spec: 'ranger',
    name: 'Split Arrow',
    desc: 'Bows and crossbows fire one extra shot.',
    requires: '',
    cost: 1,
  },
  {
    id: 'r-swift',
    spec: 'ranger',
    name: 'Windstep',
    desc: 'Dodging costs 35% less stamina.',
    requires: 'r-volley',
    cost: 1,
  },
  {
    id: 'r-precision',
    spec: 'ranger',
    name: 'Deadeye',
    desc: '+12% critical chance. Critical hits deal double damage.',
    requires: 'r-swift',
    cost: 1,
  },
  {
    id: 'm-ember',
    spec: 'mage',
    name: 'Kindled Soul',
    desc: 'Status effects are 50% stronger and last longer.',
    requires: '',
    cost: 1,
  },
  {
    id: 'm-focus',
    spec: 'mage',
    name: 'Deep Focus',
    desc: 'Frost nova recharges 25% faster and costs less.',
    requires: 'm-ember',
    cost: 1,
  },
  {
    id: 'm-aegis',
    spec: 'mage',
    name: 'Spell Aegis',
    desc: 'Take 15% less damage from every attack.',
    requires: 'm-focus',
    cost: 1,
  },
  {
    id: 'c-banner',
    spec: 'commander',
    name: 'Golden Banner',
    desc: 'Your host deals 15% more damage.',
    requires: '',
    cost: 1,
  },
  {
    id: 'c-logistics',
    spec: 'commander',
    name: 'Logistics',
    desc: 'Host capacity +40 and kingdom taxes +20%.',
    requires: 'c-banner',
    cost: 1,
  },
  {
    id: 'c-veteran',
    spec: 'commander',
    name: 'Veterans',
    desc: 'Your soldiers have 20% more health.',
    requires: 'c-logistics',
    cost: 1,
  },
]
export const skillById = (id: string) => skillNodes.find((n) => n.id === id)
export type Skills = { spec: '' | Spec; nodes: string[] }
export function newSkills(): Skills {
  return { spec: '', nodes: [] }
}
export function skillPoints(s: Save) {
  return Math.max(0, 2 * (1 + Math.floor(s.xp / 100) - 1) - s.conquest.skills.nodes.length)
}
export function bonus(s: Save) {
  const n = s.conquest.skills.nodes
  const h = (id: string) => n.includes(id)
  let power = 0,
    hp = 0,
    crit = 0.04,
    status = 1,
    damageTaken = 1,
    dodge = 1,
    nova = 1,
    hostDamage = 1,
    hostHp = 1,
    tax = 1,
    capacity = 0,
    extraShot = 0
  for (const id of s.conquest.armory.worn) {
    const e = equipment[id]
    if (!e) continue
    power += e.power
    hp += e.hp
    crit += e.crit
  }
  if (s.conquest.armory.enchant) power += 5
  if (h('w-cleave')) power += 5
  if (h('w-vitality')) hp += 35
  if (h('w-execute')) crit += 0.08
  if (h('r-volley')) extraShot += 1
  if (h('r-swift')) dodge *= 0.65
  if (h('r-precision')) crit += 0.12
  if (h('m-ember')) status *= 1.5
  if (h('m-focus')) nova *= 0.75
  if (h('m-aegis')) damageTaken *= 0.85
  if (h('c-banner')) hostDamage *= 1.15
  if (h('c-logistics')) {
    capacity += 40
    tax *= 1.2
  }
  if (h('c-veteran')) hostHp *= 1.2
  return {
    power,
    hp,
    crit,
    status,
    damageTaken,
    dodge,
    nova,
    hostDamage,
    hostHp,
    tax,
    capacity,
    extraShot,
  }
}

export function trainingPrice(index: number) {
  return weaponList[index]?.training ?? 0
}

export function enchantPrice() {
  return { gold: 25, essence: 2 }
}

// ── Horses and cavalry ───────────────────────────────────────────────────────
export type HorseId = 'palfrey' | 'charger' | 'destrier' | 'royal'
export type HorseDef = {
  id: HorseId
  name: string
  desc: string
  speed: number
  sprint: number
  charge: number
  stamina: number
  armor: number
  cost: Cost
  require: string
  palette: [string, string, string]
}
export const horseList: HorseDef[] = [
  {
    id: 'palfrey',
    name: 'Palfrey',
    desc: 'A sure-footed courser from Valdoria. A fine first horse.',
    speed: 330,
    sprint: 530,
    charge: 1,
    stamina: 0.72,
    armor: 0,
    cost: { gold: 30, wood: 4 },
    require: '',
    palette: ['#b97b4a', '#6f4328', '#f4dfae'],
  },
  {
    id: 'charger',
    name: 'Charger',
    desc: 'A nimble warhorse bred for the charge. Better momentum and speed.',
    speed: 360,
    sprint: 570,
    charge: 1.3,
    stamina: 0.8,
    armor: 1,
    cost: { gold: 55, wood: 8, stone: 4 },
    require: 'ally-valdoria',
    palette: ['#d7d0c4', '#88382d', '#fff2d8'],
  },
  {
    id: 'destrier',
    name: 'Destrier',
    desc: 'A heavy warhorse in steel barding. Strong knockback and armour.',
    speed: 345,
    sprint: 545,
    charge: 1.65,
    stamina: 0.84,
    armor: 3,
    cost: { gold: 80, stone: 12 },
    require: 'ally-drakenshold',
    palette: ['#4e4a55', '#b98a3e', '#d9e0e8'],
  },
  {
    id: 'royal',
    name: 'Royal warhorse',
    desc: 'An armoured white steed of the old kings. Unmatched in every measure.',
    speed: 385,
    sprint: 605,
    charge: 1.9,
    stamina: 0.9,
    armor: 5,
    cost: { gold: 140, stone: 16 },
    require: 'resolved-3',
    palette: ['#f2eadc', '#c79d45', '#7e4fa8'],
  },
]
export const horse = (id: HorseId) => horseList.find((h) => h.id === id) ?? horseList[0]
export const horseUpgradeCost = (level: number): Cost => ({
  gold: 20 + level * 18,
  wood: 4 + level * 2,
  stone: 3 + level * 2,
})
export type HorseState = {
  owned: boolean
  breed: HorseId
  level: number
  active: boolean
  name: string
  wins: number
}
export function newHorse(): HorseState {
  return { owned: false, breed: 'palfrey', level: 0, active: false, name: 'Ash', wins: 0 }
}
export function validHorse(h: HorseState) {
  return (
    typeof h.owned === 'boolean' &&
    horseList.some((b) => b.id === h.breed) &&
    Number.isInteger(h.level) &&
    h.level >= 0 &&
    h.level <= 3 &&
    typeof h.active === 'boolean' &&
    typeof h.name === 'string'
  )
}
export function horseStats(s: Save) {
  const h = s.conquest.horse,
    b = horse(h.breed),
    bonus = 1 + h.level * 0.05
  return {
    speed: b.speed * bonus,
    sprint: b.sprint * bonus,
    charge: b.charge * (1 + h.level * 0.1),
    stamina: b.stamina * (1 + h.level * 0.06),
    armor: b.armor + h.level,
  }
}
export function breedLocked(s: Save, id: HorseId) {
  const req = horse(id).require
  if (!req) return false
  if (req.startsWith('ally-')) return !s.flags.includes(req)
  if (req === 'resolved-3')
    return (
      ['valdoria', 'drakenshold', 'frostgard', 'sylvaris', 'ashenmoor', 'stormhaven'].filter((z) =>
        s.flags.some((f) => f === 'ally-' + z || f === 'conquer-' + z),
      ).length < 3
    )
  return false
}
