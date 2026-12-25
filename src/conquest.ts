// Emberfall v1.4 - conquest state, host armies, kingdoms, dungeons and side contracts.
import type { Cost } from './world.ts'
import { regionPoint } from './world.ts'
import { Battle } from './battle.ts'
import type { Game, Save } from './game.ts'
import { newArmory, newSkills, newHorse, equipmentForBoss } from './armory.ts'

export type HostUnitId =
  | 'sword' | 'spear' | 'shield' | 'knight' | 'cav' | 'ha' | 'xbow'
  | 'mage' | 'healer' | 'berserker' | 'engineer' | 'royal'
  | 'commander' | 'valorian' | 'dragoon' | 'huskarl' | 'warden'
  | 'revenant' | 'marine'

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
  sword: { name: 'Swordsman', cost: { gold: 4 }, upkeep: 1, hp: 40, dmg: 6, speed: 1.0, range: 1.0, armor: 1, role: 'infantry' },
  spear: { name: 'Spearman', cost: { gold: 4 }, upkeep: 1, hp: 38, dmg: 5, speed: 0.95, range: 1.3, armor: 1, role: 'infantry' },
  shield: { name: 'Shieldbearer', cost: { gold: 5 }, upkeep: 1, hp: 55, dmg: 4, speed: 0.85, range: 0.9, armor: 3, role: 'infantry' },
  knight: { name: 'Knight', cost: { gold: 12, stone: 2 }, upkeep: 2, hp: 70, dmg: 9, speed: 1.1, range: 1.0, armor: 3, role: 'infantry' },
  cav: { name: 'Light cavalry', cost: { gold: 10 }, upkeep: 2, hp: 50, dmg: 8, speed: 1.6, range: 1.0, armor: 1, role: 'cavalry' },
  ha: { name: 'Heavy archer', cost: { gold: 6, wood: 1 }, upkeep: 1, hp: 34, dmg: 7, speed: 0.9, range: 2.2, armor: 0, role: 'ranged' },
  xbow: { name: 'Crossbowman', cost: { gold: 7, wood: 1 }, upkeep: 1, hp: 36, dmg: 9, speed: 0.85, range: 2.4, armor: 1, role: 'ranged' },
  mage: { name: 'Battle mage', cost: { gold: 14, herbs: 2 }, upkeep: 2, hp: 30, dmg: 11, speed: 0.9, range: 2.0, armor: 0, role: 'magic' },
  healer: { name: 'Field medic', cost: { gold: 8 }, upkeep: 1, hp: 28, dmg: 2, speed: 0.9, range: 1.6, armor: 0, role: 'support' },
  berserker: { name: 'Berserker', cost: { gold: 9 }, upkeep: 2, hp: 46, dmg: 12, speed: 1.2, range: 1.0, armor: 0, role: 'infantry' },
  engineer: { name: 'Engineer', cost: { gold: 8, wood: 2 }, upkeep: 1, hp: 32, dmg: 3, speed: 0.85, range: 1.8, armor: 0, role: 'siege' },
  royal: { name: 'Royal guard', cost: { gold: 20, stone: 3 }, upkeep: 3, hp: 90, dmg: 12, speed: 1.0, range: 1.0, armor: 4, role: 'infantry' },
  commander: { name: 'Commander', cost: { gold: 16 }, upkeep: 2, hp: 60, dmg: 8, speed: 1.0, range: 1.2, armor: 2, role: 'support' },
  valorian: { name: 'Valdorian lancer', cost: { gold: 11 }, upkeep: 2, hp: 52, dmg: 10, speed: 1.5, range: 1.2, armor: 2, role: 'cavalry' },
  dragoon: { name: 'Drakenshold dragoon', cost: { gold: 13 }, upkeep: 2, hp: 58, dmg: 11, speed: 1.4, range: 1.1, armor: 2, role: 'cavalry' },
  huskarl: { name: 'Frostgard huskarl', cost: { gold: 9 }, upkeep: 1, hp: 62, dmg: 8, speed: 0.9, range: 1.0, armor: 3, role: 'infantry' },
  warden: { name: 'Sylvaris warden', cost: { gold: 10, herbs: 1 }, upkeep: 1, hp: 44, dmg: 7, speed: 1.0, range: 1.8, armor: 1, role: 'ranged' },
  revenant: { name: 'Ashen revenant', cost: { gold: 12 }, upkeep: 2, hp: 50, dmg: 9, speed: 1.0, range: 1.2, armor: 2, role: 'infantry' },
  marine: { name: 'Storm marine', cost: { gold: 11 }, upkeep: 1, hp: 46, dmg: 8, speed: 1.1, range: 1.6, armor: 1, role: 'ranged' },
}

export const hostCap = (s: Save) => 120 + (s.conquest?.influence ?? 0) * 2 + (s.conquest?.skills?.nodes?.includes('c-logistics') ? 40 : 0)

export function countHost(host: Record<string, number>) {
  return Object.values(host).reduce((a, b) => a + (b || 0), 0)
}

export function hostUpkeep(host: Record<string, number>) {
  return Object.entries(host).reduce((a, [k, v]) => a + (hostRoles[k as HostUnitId]?.upkeep ?? 0) * (v || 0), 0)
}

export function hostPower(host: Record<string, number>, s: Save) {
  const b = s.conquest?.skills?.nodes?.includes('c-banner') ? 1.15 : 1
  const h = s.conquest?.skills?.nodes?.includes('c-veteran') ? 1.2 : 1
  return Object.entries(host).reduce((a, [k, v]) => {
    const r = hostRoles[k as HostUnitId]
    return a + (r ? r.dmg * r.hp * (v || 0) * b * h : 0)
  }, 0)
}

export type KingdomState = { status: 'neutral' | 'allied' | 'conquered'; influence: number; tax: number; garrison: number }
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
  grand?: any
}

export function newConquest(): Conquest {
  return {
    kingdoms: Object.fromEntries(
      ['valdoria', 'drakenshold', 'frostgard', 'sylvaris', 'ashenmoor', 'stormhaven'].map((z) => [
        z,
        { status: 'neutral', influence: 0, tax: 0, garrison: 0 },
      ]),
    ),
    host: { sword: 24, spear: 22, shield: 12, xbow: 8, ha: 8, healer: 4 },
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

export function validConquest(c: any) {
  if (!c || typeof c !== 'object') return false
  if (!c.kingdoms || typeof c.kingdoms !== 'object') return false
  if (!c.host || typeof c.host !== 'object') return false
  if (!c.side || typeof c.side !== 'object') return false
  if (!Array.isArray(c.side.done)) return false
  if (!c.armory || typeof c.armory !== 'object') return false
  if (!c.skills || typeof c.skills !== 'object') return false
  if (!c.horse || typeof c.horse !== 'object') return false
  return true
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
  valdoria: { ruler: 'aurelia', culture: 'Gold', title: 'Empress Aurelia', intro: 'The gilded court of Valdoria.', task: 'Shrine of gold, oaths and crowns.', hint: 'Send envoys and win the court.', victory: 'Aurelia bends the knee.', lines: ['Gold buys loyalty.'], boss: 'colossus', dungeon: 'crimson', unit: 'valorian', resourceGain: { gold: 12 }, colors: ['#f6d365', '#b8860b'] },
  drakenshold: { ruler: 'vargr', culture: 'Fire', title: 'Dragonlord Vargr', intro: 'The dragon aeries of Drakenshold.', task: 'Dragonfire pyre and wyrm eggs.', hint: 'Break the dragon flights.', victory: 'Vargr yields his aeries.', lines: ['Fire answers fire.'], boss: 'ignaroth', dungeon: 'dragonbone', unit: 'dragoon', resourceGain: { stone: 8, gold: 6 }, colors: ['#ff6b35', '#8b1a1a'] },
  frostgard: { ruler: 'halvar', culture: 'Ice', title: 'Jarl Halvar', intro: 'The frozen halls of Frostgard.', task: 'Winter runes and ancestral hearths.', hint: 'Endure the cold and the jarl.', victory: 'Halvar joins the alliance.', lines: ['Winter tests the worthy.'], boss: 'fenrath', dungeon: 'frozen', unit: 'huskarl', resourceGain: { stone: 10 }, colors: ['#a8d8ea', '#2c5f8a'] },
  sylvaris: { ruler: 'sylva', culture: 'Nature', title: 'Archdruid Sylva', intro: 'The moonlit groves of Sylvaris.', task: 'Moonwells and elder roots.', hint: 'Respect the old magic.', victory: 'Sylva lends the groves.', lines: ['The forest remembers.'], boss: 'nythera', dungeon: 'moon', unit: 'warden', resourceGain: { herbs: 8 }, colors: ['#7cffb2', '#1e6b3a'] },
  ashenmoor: { ruler: 'morvane', culture: 'Shadow', title: 'Queen Morvane', intro: 'The shadowed moors of Ashenmoor.', task: 'Grave seals and cursed reliquaries.', hint: 'Cleanse the moor.', victory: 'Morvane’s throne empties.', lines: ['Shadows hide knives.'], boss: 'hollow', dungeon: 'obsidian', unit: 'revenant', resourceGain: { herbs: 4, gold: 8 }, colors: ['#9b7cff', '#3a1a5c'] },
  stormhaven: { ruler: 'veya', culture: 'Storm', title: 'Admiral Veya', intro: 'The storm-wracked coasts of Stormhaven.', task: 'Storm beacons and tidal anchors.', hint: 'Weather the storm fleet.', victory: 'Veya sails with you.', lines: ['The sea obeys the bold.'], boss: 'tempest', dungeon: 'drowned', unit: 'marine', resourceGain: { gold: 10, wood: 6 }, colors: ['#5cc8ff', '#0a3d6b'] },
}

export const dungeonMeta: Record<string, { name: string; boss: string; hint: string; rooms: string[]; guards: number; essence: number; relic: string }> = {
  crimson: { name: 'Crimson Citadel', boss: 'varkos', hint: 'Enter the red keep.', rooms: ['outer', 'inner'], guards: 6, essence: 3, relic: 'Bloodoath' },
  dragonbone: { name: 'Dragonbone Caverns', boss: 'eyes', hint: 'Descend into the bone caves.', rooms: ['outer', 'inner'], guards: 6, essence: 3, relic: 'Thousand-Eyed Mask' },
  frozen: { name: 'The Frozen Abyss', boss: 'rimewraith', hint: 'Break the ice.', rooms: ['outer', 'inner'], guards: 6, essence: 3, relic: 'Frozen Halo' },
  moon: { name: 'Temple of the Eternal Moon', boss: 'oracle', hint: 'Walk the moonlit halls.', rooms: ['outer', 'inner'], guards: 6, essence: 3, relic: 'Moonwoven Robe' },
  obsidian: { name: 'The Obsidian Labyrinth', boss: 'malachar', hint: 'Find the general.', rooms: ['outer', 'inner'], guards: 6, essence: 3, relic: 'Oathbreaker Plate' },
  cathedral: { name: 'Cathedral of the Forgotten', boss: 'choir', hint: 'Hear the choir.', rooms: ['outer', 'inner'], guards: 6, essence: 4, relic: 'Hymn of Bones' },
  drowned: { name: 'The Drowned Kingdom', boss: 'admiral', hint: 'Dive the ruins.', rooms: ['outer', 'inner'], guards: 6, essence: 3, relic: 'Tidepiercer' },
  abyssal: { name: 'The Abyssal Throne', boss: 'abyssal', hint: 'Face the deep.', rooms: ['outer', 'inner'], guards: 8, essence: 5, relic: 'Crown of the Deep' },
}

export const sideQuests: { id: string; zone: string; kind: string; target: string; title: string }[] = (() => {
  const zones = ['valdoria', 'drakenshold', 'frostgard', 'sylvaris', 'ashenmoor', 'stormhaven']
  const targets: Record<string, string[]> = {
    valdoria: ['duelist', 'halberd'],
    drakenshold: ['cinder', 'wyvern'],
    frostgard: ['yeti', 'valkyrie'],
    sylvaris: ['treant', 'pixie'],
    ashenmoor: ['ghoul', 'necro'],
    stormhaven: ['raider', 'siren'],
  }
  const out: any[] = []
  for (const z of zones) {
    const [a, b] = targets[z]
    out.push({ id: z + '-hunt-a', zone: z, kind: 'hunt', target: a, title: 'Hunt ' + a })
    out.push({ id: z + '-hunt-b', zone: z, kind: 'hunt', target: b, title: 'Hunt ' + b })
    out.push({ id: z + '-gather', zone: z, kind: 'gather', target: '', title: 'Gather supplies' })
    out.push({ id: z + '-donate', zone: z, kind: 'donate', target: '', title: 'Donate to the court' })
    out.push({ id: z + '-lair', zone: z, kind: 'lair', target: '', title: 'Clear the lair' })
  }
  return out
})()

// ── Helpers used by game/realm ───────────────────────────────────────────────
export function unitLock(_s: Save, _id: HostUnitId) {
  return ''
}
export function sideReady(g: Game, id: string) {
  const q = sideQuests.find((x) => x.id === id)
  if (!q) return false
  const prog = g.s.conquest.side.progress[id] || 0
  return prog >= 3
}
export function kingdomGoal(g: Game): string[] {
  const z = g.s.zone
  if (!(z in kingdoms)) return ['Conquest', 'Explore', '']
  const c = g.s.conquest.kingdoms[z]
  if (!c) return ['Conquest', 'Explore', '']
  if (c.status === 'neutral') return ['Conquest', 'Win ' + z, 'board-' + z]
  if (c.status === 'allied') return ['Conquest', 'Deepen the alliance', 'board-' + z]
  return ['Conquest', 'Defend ' + z, 'board-' + z]
}
export function kingdomAudience(g: Game, z: string) {
  const k = kingdoms[z]
  const rulerName = k ? k.title : 'Ruler'
  const portrait = k ? (z === 'valdoria' ? 54 : z === 'drakenshold' ? 55 : z === 'frostgard' ? 56 : z === 'sylvaris' ? 57 : z === 'ashenmoor' ? 58 : 59) : 53
  const status = g.s.conquest.kingdoms[z]?.status ?? 'neutral'
  return {
    name: rulerName,
    role: k ? k.culture + ' court' : 'Court',
    portrait,
    speech: k ? k.intro : 'Welcome.',
    hint: status === 'neutral' ? (k?.hint ?? '') : 'The court awaits your next move.',
    choices: status === 'neutral' ? ([['ally-' + z, 'Offer alliance'], ['conquer-' + z, 'Demand surrender']] as [string, string][]) : [],
  }
}
export function kingdomStoryAction(g: Game, id: string) {
  const s = g.s
  if (id.startsWith('ally-')) {
    const z = id.slice(5)
    if (s.conquest.kingdoms[z]) {
      s.conquest.kingdoms[z].status = 'allied'
      s.flags.push('ally-' + z)
      g.earn(60)
      g.tell('Alliance with ' + z)
    }
  } else if (id.startsWith('conquer-')) {
    const z = id.slice(8)
    if (s.conquest.kingdoms[z]) {
      s.conquest.kingdoms[z].status = 'conquered'
      s.flags.push('conquer-' + z)
      g.earn(80)
      g.tell('Conquered ' + z)
    }
  } else {
    g.tell('Audience granted')
  }
  g.open(null)
  g.sound('reward')
  g.changed()
}
export function shrineAction(g: Game, _id: string) {
  const s = g.s
  if (!s.conquest) return
  s.conquest.influence += 1
  g.earn(15)
  g.tell('Shrine honoured')
  g.open(null)
  g.changed()
}
export function summonKingdomBoss(g: Game, z: string) {
  const k = kingdoms[z]
  if (!k) return
  const m = g.markers.find((x) => x.kind === 'speaker' && x.id === k.ruler)
  if (m) g.spawn(k.boss as any, k.boss, m.x, m.y + 60)
}
export function dungeonAction(g: Game, id: string) {
  const s = g.s
  const meta = dungeonMeta[id.replace('dg-', '')]
  if (!meta) return
  s.conquest.side.active = id
  g.tell('Entering ' + meta.name)
  g.open(null)
  g.changed()
}
export function summonDungeonBoss(g: Game, id: string) {
  const key = id.replace('dg-', '')
  const meta = dungeonMeta[key]
  if (!meta) return
  const m = g.markers.find((x) => x.id === id)
  if (m) g.spawn(meta.boss as any, meta.boss, m.x, m.y + 40)
}
export function populateKingdom(g: Game) {
  const z = g.s.zone
  const patrols: Record<string, [string, number, number][]> = {
    valdoria: [['duelist', 420, 520], ['halberd', 980, 460], ['duelist', 760, 700]],
    drakenshold: [['cinder', 500, 560], ['wyvern', 1080, 380], ['cinder', 760, 720]],
    frostgard: [['yeti', 400, 600], ['valkyrie', 1120, 420], ['yeti', 780, 760]],
    sylvaris: [['treant', 460, 540], ['pixie', 1040, 400], ['treant', 760, 740]],
    ashenmoor: [['ghoul', 380, 580], ['necro', 1100, 440], ['ghoul', 760, 720]],
    stormhaven: [['raider', 520, 560], ['siren', 1080, 400], ['raider', 760, 760]],
  }
  const list = patrols[z]
  if (list) {
    list.forEach(([kind, x, y], i) => {
      const id = z + '-patrol-' + i
      if (g.s.dead.includes(id)) return
      const pos = regionPoint(z as any, x, y)
      g.spawn(kind as any, id, pos.x, pos.y)
    })
  }
}
export function onKingdomKill(g: Game, f: any) {
  const s = g.s
  if (!s.conquest) return
  s.conquest.kills++
  if (f && f.kind && equipmentForBoss(f.kind)) {
    const eq = equipmentForBoss(f.kind)
    if (eq && !s.conquest.armory.pieces.includes(eq.id)) {
      s.conquest.armory.pieces.push(eq.id)
      g.tell(eq.name + ' claimed')
    }
  }
}
export function kingdomYields(s: Save) {
  const c = s.conquest
  if (!c) return { wood: 0, stone: 0, herbs: 0, gold: 0, potions: 0 }
  let gold = 0, wood = 0, stone = 0, herbs = 0
  for (const [z, st] of Object.entries(c.kingdoms)) {
    if (st.status !== 'neutral') {
      const k = kingdoms[z]
      if (k?.resourceGain) {
        gold += k.resourceGain.gold || 0
        wood += k.resourceGain.wood || 0
        stone += k.resourceGain.stone || 0
        herbs += k.resourceGain.herbs || 0
      }
    }
  }
  return { wood, stone, herbs, gold, potions: 0 }
}
export function conquestDawn(g: Game) {
  const s = g.s
  if (!s.conquest) return
  const ky = kingdomYields(s)
  for (const k of ['wood', 'stone', 'herbs', 'gold'] as const) s.bag[k] += ky[k]
}
export function startGrand(g: Game, mode: string, kingdom?: string) {
  g.grand = { mode, kingdom, units: countHost(g.s.conquest.host), stage: 0, active: true }
  if (!g.s.flags.includes('muster')) g.s.flags.push('muster')
  g.s.war.active = 'eclipse'
  g.s.war.stage = 0
  g.s.zone = 'town'
  g.battle = new Battle(g, 'eclipse')
  g.tell('Grand battle begins · ' + mode)
}
export function grandResult(g: Game, win: boolean, _mode: string, kingdom?: string) {
  const s = g.s
  if (win) {
    s.conquest.kills += 10
    g.earn(200)
    g.tell('Victory in the grand battle')
    if (kingdom && s.conquest.kingdoms[kingdom]) s.conquest.kingdoms[kingdom].status = 'allied'
  } else {
    g.tell('Defeat in the grand battle')
  }
  g.grand = undefined
  if (s.conquest) s.conquest.grand = undefined
}
export function conquestAction(g: Game, action: string) {
  const s = g.s
  const c = s.conquest
  if (!c) return
  if (action === 'tax') { c.influence += 1; s.bag.gold += 5; g.tell('+5 gold tax') }
  else if (action === 'gov') { c.influence += 2; g.tell('Governance improved') }
  else if (action === 'envoy') { c.influence += 1; g.tell('Envoy sent') }
  else if (action === 'fort') { c.influence += 1; g.tell('Fortified') }
  else if (action === 'scout') { g.tell('Scouted') }
  else if (action === 'accept') { g.tell('Contract accepted') }
  else if (action === 'claim') { g.tell('Claimed') }
  else if (action === 'abandon') { g.tell('Abandoned') }
  else if (action === 'enlist') { c.host.sword = (c.host.sword || 0) + 1; g.tell('Enlisted') }
  else if (action === 'disband') { if (c.host.sword) c.host.sword--; g.tell('Disbanded') }
  else if (action.startsWith('form-')) { c.formation = action.slice(5); g.tell('Formation: ' + c.formation) }
  else if (action.startsWith('armory-train-')) { const id = action.slice(13); c.armory.owned.push(id); g.tell('Trained ' + id) }
  else if (action.startsWith('armory-enchant-')) { c.armory.enchant = action.slice(15) as any; g.tell('Enchanted') }
  else if (action.startsWith('armory-wear-')) {
    const id = action.slice(12)
    if (!c.armory.worn.includes(id)) c.armory.worn.push(id)
    g.tell('Wore ' + id)
  }
  else if (action.startsWith('skill-spec-')) { c.skills.spec = action.slice(11) as any; g.tell('Specialized') }
  else if (action.startsWith('skill-learn-')) { const id = action.slice(12); if (!c.skills.nodes.includes(id)) c.skills.nodes.push(id); g.tell('Learned ' + id) }
  else if (action.startsWith('stable-buy-')) { c.horse.owned = true; c.horse.breed = action.slice(11) as any; g.tell('Bought horse') }
  else if (action.startsWith('stable-train')) { c.horse.level = Math.min(3, c.horse.level + 1); g.tell('Trained horse') }
  else if (action.startsWith('battle-')) { startGrand(g, action.slice(7)) }
  g.changed()
}

export { equipmentForBoss }
