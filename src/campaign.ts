import type { Game, Save } from './game.ts'
import type { Cost, Point } from './world.ts'

export const units = ['guard', 'bow', 'medic'] as const
export type Unit = (typeof units)[number]
export const company: Record<Unit, { name: string; hp: number; cost: Cost; description: string }> = {
  guard: {
    name: 'Pikeman',
    hp: 175,
    cost: { gold: 7, wood: 2 },
    description: 'Intercepts attacks at the front.',
  },
  bow: { name: 'Longbow', hp: 92, cost: { gold: 9, wood: 3 }, description: 'Fires from behind the line.' },
  medic: {
    name: 'Chaplain',
    hp: 105,
    cost: { gold: 12, herbs: 2 },
    description: 'Heals one wounded ally at a time.',
  },
}
export const fronts = ['dunes', 'pass', 'eclipse'] as const
export type Front = (typeof fronts)[number]
export const pitched = (id: string): id is Front => fronts.some((k) => k === id)
export const theater = { dunes: 'reach', pass: 'grove', eclipse: 'mere' } as const
export const missions = ['vault', 'redwall', 'abbey', 'ivywall', 'dawn', ...fronts] as const
export type Mission = (typeof missions)[number]
export type Stronghold = 'redwall' | 'ivywall'
type Accord = 'rival' | 'ally' | 'tribute'
export type War = {
  roster: Record<Unit, number>
  active: Mission | ''
  stage: 0 | 1 | 2
  redwall: Accord
  ivywall: Accord
}
export const isSiege = (id: string): id is Stronghold => id === 'redwall' || id === 'ivywall'
export const countArmy = (s: Save) => units.reduce((sum, key) => sum + s.war.roster[key], 0)
export const capacity = (s: Save) => 6 + s.realm.ranks.barracks * 3
export const tributes = (s: Save) => Number(s.war.redwall === 'tribute') + Number(s.war.ivywall === 'tribute')
export const orderName = ['Escort', 'Charge', 'Hold'] as const
export function newWar(): War {
  return { roster: { guard: 0, bow: 0, medic: 0 }, active: '', stage: 0, redwall: 'rival', ivywall: 'rival' }
}
export function validWar(s: Save) {
  const w = s.war
  return (
    [...missions, ''].includes(w.active) &&
    [0, 1, 2].includes(w.stage) &&
    (!w.active ? w.stage === 0 : s.zone === 'town' && !s.wave && s.flags.includes('muster')) &&
    [w.redwall, w.ivywall].every((k) => ['rival', 'ally', 'tribute'].includes(k)) &&
    units.every((k) => Number.isInteger(w.roster[k]) && w.roster[k] >= 0) &&
    countArmy(s) <= capacity(s)
  )
}
export const missionsData = {
  dunes: {
    name: 'Saffron Reach',
    type: 'Army battle',
    title: 'Salt and bronze',
    boss: 'scorpion',
    unlock: 'pact-reach',
    art: 0,
    line: 'Navid unfolds a map drawn on the back of a water bill. “Every well on the Salt Road is linked by a tunnel. It can feel a boot hit the sand from a mile away. We’ll march anyway.”',
    orders:
      'Lead three wings against 63 soldiers. Hold two gold circles to cut the supply lines and rout the army. Dodge the Brass Sting’s rows of molten glass.',
    result:
      'Navid pulls a clock spring from the scorpion’s throat. A thousand boot prints run east. They are filling with water.',
    reward: 'Salt Road · +10 gold each dawn and 40 gold now',
  },
  pass: {
    name: 'Raincourt',
    type: 'Army battle',
    title: 'The lantern guard',
    boss: 'raven',
    unlock: 'pact-grove',
    art: 1,
    line: '“He taught me a sword stroke for each hour of the day,” says Sui, tying her sleeves. “The one he saved for midnight goes straight through the heart.”',
    orders:
      'Seize the three signal fires and defeat 63 soldiers. Duck between the cross-shaped strikes of Kuro, the raven swordmaster.',
    result:
      'Kuro folds his wings. In the lantern light he looks like a very old man. “Teach her the morning stroke first,” he tells Sui.',
    reward: 'Morning stroke · +5 power and 40 gold',
  },
  eclipse: {
    name: 'Glassmere',
    type: 'Army battle',
    title: 'The thirteenth hour',
    boss: 'emperor',
    unlock: 'pact-mere',
    art: 3,
    line: 'Oren puts his hand on the sundial. The shadow is pointing at you. “He has worn the faces of a hundred kings. I gave him his first one. He was my little brother.”',
    orders:
      'Capture all three standards under bombardment. Rout 72 imperial soldiers, then break through the Emperor’s ring of fire. His guard returns with each eclipse.',
    result:
      'The sword falls into the grass. Oren sits beside his brother until the hour ends. At first light, all three kingdoms set their clocks by the same small shadow, cast by a girl planting wheat.',
    reward: 'Keeper of time · +30 max health and 60 gold',
  },
  vault: {
    name: 'Cinder Vault',
    type: 'Dungeon',
    title: 'The king’s signature',
    boss: 'bull',
    unlock: 'muster',
    art: 8,
    line: 'Bram lays two letters on the anvil. “One orders Redwake to burn us out. The other asks us to strike first. I made the royal seal, Rowan. Both of these are perfect.”',
    orders: 'Smash the three stone molds between bursts of furnace fire. Defeat the smith who made them.',
    result:
      'In the last mold lies a scale of violet glass. Bram prises it free. “Dragon iron. I could hurl it through an oak door.” His engineers join your column.',
    reward: 'Siege catapult · 28 gold',
  },
  redwall: {
    name: 'Redwake',
    type: 'Castle siege',
    title: 'A lion at the gates',
    boss: 'lion',
    unlock: 'won-vault',
    art: 10,
    line: '“I buried my son in a coat of your blue,” says King Oran from the wall. “Then you sent his voice back to me in a letter. How did you know his last words?”',
    orders:
      'Stand in either flank circle to break the gate ward. Capture both to silence artillery. Break the gate and face Oran.',
    result:
      'Oran reads the order you carried. There is a long silence. “He called me Papa. That letter called me Father.” He takes off his crown and waits for your terms.',
    reward: 'Redwake treaty · 40 gold',
  },
  abbey: {
    name: 'Drowned Abbey',
    type: 'Dungeon',
    title: 'A choir under water',
    boss: 'cantor',
    unlock: 'muster',
    art: 9,
    line: 'A ferryman brings Ysra a jar of rain. From inside it, her son begs her to open the gates. “I spoke to him this morning,” she says. “Find whoever taught the rain to lie.”',
    orders:
      'Stay beside each of three bells until it falls silent. Their circles shelter you when the water rises. Defeat Mother Vesper.',
    result:
      'Vesper opens her hands. Hundreds of stolen voices stream out, each trailing a single black thread. A strand runs north into the roots beneath Thornmere.',
    reward: 'Healing rain on Rally · 28 gold',
  },
  ivywall: {
    name: 'Thornmere',
    type: 'Castle siege',
    title: 'The orchard of names',
    boss: 'briar',
    unlock: 'won-abbey',
    art: 11,
    line: 'Queen Ilex has planted a tree for every soldier she lost. Tonight the trees speak with one voice. “Bring us the head of the one who carries the bell.”',
    orders:
      'Capture the flank circles under thorn fire. Each breaks a ward and silences a tower. Breach the gate and defeat Ilex.',
    result:
      'Ilex cuts through the black thread wound around her wrist. “There was a dragon asleep beneath the roots. Every oath I swore to avenge my people fed it.”',
    reward: 'Thornmere treaty · 40 gold',
  },
  dawn: {
    name: 'Crownstead',
    type: 'Last stand',
    title: 'When the ink takes wing',
    boss: 'wyrm',
    unlock: '',
    art: 14,
    line: 'A dragon folds itself out of the letters on Ysra’s desk. On each scale is a promise of revenge. “Get the families below the fountain,” she whispers. “We have until first light.”',
    orders:
      'Keep the blue standard standing. Intercept the first wave, then defeat the Oath Eater before the standard falls. Allies send reinforcements.',
    result:
      'Morning finds Ysra at the gate with a pot of ink. The dragon has left one blank sheet. This time the letter will be signed in person.',
    reward: 'Oathbreaker · +6 power and 60 gold',
  },
} as const
export function missionReady(g: Game, id: Mission) {
  const w = g.s.war
  if (w.active || g.s.zone !== 'town' || !g.has('muster') || g.has('won-' + id)) return false
  if (id === 'eclipse' && !(g.has('won-dunes') && g.has('won-pass'))) return false
  if (id === 'dawn') return w.redwall !== 'rival' && w.ivywall !== 'rival'
  return g.has(missionsData[id].unlock)
}
export function canMarch(g: Game, id: Mission) {
  return (
    missionReady(g, id) || (!g.s.war.active && g.s.zone === 'town' && g.has('muster') && g.has('won-' + id))
  )
}
export function outcome(g: Game, id: Mission) {
  let text: string = missionsData[id].result
  if (id === 'dawn') {
    const t = tributes(g.s)
    text +=
      t === 0
        ? ' Three rulers take turns at the table. By sunset, children from all three kingdoms are using the old siege ladders to pick apples.'
        : t === 1
          ? ' One ruler comes in person. The other sends a cart of silver. Ysra leaves a chair empty for next year.'
          : ' Two wagons of gold arrive at the gates. Neither bears a flag. Ysra folds the sheet, still blank, and locks it away.'
  }
  return text
}
export const standard = { x: 768, y: 625 }
export function onField(id: Mission, p: Point) {
  if (pitched(id)) return p.x >= 290 && p.x <= 2244 && p.y >= 380 && p.y <= 1345
  const top =
    id === 'redwall' ? 302 : id === 'ivywall' ? 346 : id === 'abbey' ? 244 : id === 'vault' ? 222 : 235
  const edge = id === 'redwall' ? 235 : id === 'ivywall' ? 175 : 140
  return p.x >= edge && p.x <= 1536 - edge && p.y >= top && p.y <= (isSiege(id) ? 936 : 855)
}
export function warAction(g: Game, id: string) {
  const w = g.s.war
  if (id === 'council' || id === 'recruit') {
    g.open(id)
    return
  }
  if (g.page === 'council' && !w.active && (id === 'sun-front' || id === 'oath-front')) {
    g.sunCouncil = id === 'sun-front'
    return
  }
  if (g.page === 'victory' && w.active && w.stage === 2) {
    const m = w.active
    if (isSiege(m) && !g.has('won-' + m)) {
      if (id !== 'ally' && id !== 'tribute') return
      w[m] = id
    } else if (id !== 'claim') return
    if (!g.has('won-' + m)) {
      g.flag('won-' + m)
      g.s.bag.gold += m === 'dawn' || m === 'eclipse' ? 60 : isSiege(m) || pitched(m) ? 40 : 28
      g.earn(100)
    }
    g.travel('town')
    g.heal(g.maxHp)
    g.open('council')
    g.changed()
    return
  }
  if (g.page === 'council' && id === 'withdraw' && w.active) {
    g.travel('town')
    g.tell('Your army regrouped in Crownstead')
    return
  }
  if (g.s.zone !== 'town' || !g.has('charter') || w.active) return
  if (g.page === 'council' && id === 'muster' && !g.has('muster')) {
    g.flag('muster')
    w.roster = { guard: 2, bow: 1, medic: 1 }
    g.s.bag.potions += 2
    g.sound('reward')
    g.open('recruit')
  } else if (g.page === 'recruit' && id.startsWith('enlist-') && g.has('muster')) {
    const key = units.find((k) => id === 'enlist-' + k)
    if (!key || countArmy(g.s) >= capacity(g.s) || !g.pay(company[key].cost)) return
    w.roster[key]++
    g.sound('reward')
  } else if (g.page === 'recruit' && id.startsWith('retire-') && g.has('muster')) {
    const key = units.find((k) => id === 'retire-' + k)
    if (!key || countArmy(g.s) <= 4 || !w.roster[key]) return
    w.roster[key]--
  } else if (g.page === 'council' && id.startsWith('brief-')) {
    const key = missions.find((k) => id === 'brief-' + k)
    if (!key || !canMarch(g, key)) return
    g.briefing = key
    g.open('brief')
  } else if (g.page === 'brief' && id === 'march' && canMarch(g, g.briefing)) {
    w.active = g.briefing
    w.stage = 0
    g.open(null)
    g.started = true
    g.populate()
    g.sound('rift')
  } else return
  g.changed()
}

export const warBeasts = {
  lancer: { name: 'Red lancer', hp: 122, speed: 107, hit: 18, range: 109, art: 84, h: 79 },
  bolt: { name: 'Crossbow', hp: 89, speed: 96, hit: 14, range: 342, art: 85, h: 69 },
  thorn: { name: 'Briar knight', hp: 146, speed: 130, hit: 21, range: 175, art: 86, h: 86 },
  hex: { name: 'Root caller', hp: 92, speed: 91, hit: 17, range: 310, art: 87, h: 82 },
  bull: { name: 'Brasshorn', hp: 895, speed: 127, hit: 24, range: 245, art: 88, h: 147 },
  cantor: { name: 'Mother Vesper', hp: 868, speed: 119, hit: 21, range: 336, art: 89, h: 143 },
  lion: { name: 'King Oran', hp: 1280, speed: 140, hit: 28, range: 212, art: 90, h: 159 },
  briar: { name: 'Queen Ilex', hp: 1290, speed: 143, hit: 25, range: 318, art: 91, h: 158 },
  gatehouse: { name: 'Castle gate', hp: 1480, speed: 0, hit: 0, range: 0, art: 92, h: 176 },
  mold: { name: 'Stone mold', hp: 180, speed: 0, hit: 0, range: 0, art: 93, h: 102 },
  wyrm: { name: 'The Oath Eater', hp: 2250, speed: 124, hit: 32, range: 370, art: 94, h: 192 },
}
export const fortification = (kind: string) => kind === 'mold' || kind === 'gatehouse'
