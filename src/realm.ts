import { ports, isPort, portIndex, portLock, portNames } from './ports.ts'
import { areas, district, items, relations, spots, type Zone, type Cost, type District } from './world.ts'
import { isCrown, crowns } from './world.ts'
import { isKingdomZone } from './world.ts'
import { conquestDawn, kingdomStoryAction } from './conquest.ts'
import { royalGoal, swear } from './sun.ts'
import { tributes } from './campaign.ts'
import type { Game, Save } from './game.ts'

export type Realm = {
  ranks: Record<District, number>
  visited: Zone[]
  order: '' | 'shelter' | 'vanguard'
  stars: number
  lastDawn: number
}
export function founding(day = 1): Realm {
  return {
    ranks: { mill: 0, quarry: 0, farm: 0, market: 0, barracks: 0, castle: 0 },
    visited: ['camp'],
    order: '',
    stars: 0,
    lastDawn: day,
  }
}
export function validRealm(r: Realm) {
  return (
    district.every((b) => [0, 1, 2].includes(r.ranks[b])) &&
    ['', 'shelter', 'vanguard'].includes(r.order) &&
    Array.isArray(r.visited) &&
    r.visited.every((z) => Object.hasOwn(areas, z)) &&
    [0, 1, 2, 3].includes(r.stars) &&
    Number.isInteger(r.lastDawn) &&
    r.lastDawn >= 1
  )
}
export const provinces = ['town', 'coast', 'frost', 'sky', ...crowns] as const
export function frontier(zone: Zone) {
  return provinces.some((z) => z === zone)
}
export const trade = {
  wood: { gold: 4 },
  stone: { gold: 5 },
  herbs: { gold: 4 },
  gold: { wood: 3, stone: 1 },
} satisfies Record<string, Cost>
export const sites: Record<District, { price: Cost; benefit: string }> = {
  mill: { price: { wood: 4, stone: 2 }, benefit: 'Cut 4 timber each dawn per rank.' },
  quarry: { price: { wood: 4, gold: 5 }, benefit: 'Deliver 3 stone each dawn per rank.' },
  farm: { price: { wood: 3, stone: 3 }, benefit: 'Grow 2 sunleaf each dawn per rank.' },
  market: {
    price: { wood: 5, stone: 3, gold: 7 },
    benefit: 'Trade supplies. Earn 6 gold per rank each dawn.',
  },
  barracks: {
    price: { wood: 7, stone: 6, gold: 12 },
    benefit: 'Train with the guard for +4 power per rank.',
  },
  castle: {
    price: { wood: 10, stone: 10, gold: 30 },
    benefit: '+25 health per rank. Unlock the royal charter.',
  },
}
export function yields(s: Save) {
  const r = s.realm.ranks
  return {
    wood: r.mill * 4,
    stone: r.quarry * 3,
    herbs: r.farm * 2,
    gold: r.market * 6 + tributes(s) * 12 + (s.flags.includes('won-dunes') ? 10 : 0),
    potions: s.realm.order === 'shelter' ? 1 : 0,
  }
}
export function population(s: Save) {
  return (
    (s.built.includes('lodge') ? 5 : 0) +
    district.reduce((v, b) => v + s.realm.ranks[b] * (b === 'castle' ? 12 : b === 'farm' ? 6 : 3), 0)
  )
}
export function price(s: Save, b: District): Cost {
  const cost = { ...sites[b].price }
  if (s.realm.ranks[b]) for (const k of items) if (cost[k]) cost[k]! *= 2
  return cost
}
export function prerequisite(g: Game, b: District) {
  const r = g.s.realm.ranks
  if (!g.has('lodge')) return 'Build the hearth lodge'
  if (g.s.zone !== 'town') return 'Visit Crownstead'
  if (!g.has('charter')) return 'Speak with Ysra'
  if (r[b] === 2) return 'Fully upgraded'
  if (b === 'castle' && (!r.barracks || !r.market)) return 'Build a market and barracks'
  if (b === 'castle' && r[b] && !g.has('owl')) return 'Defeat the Astral Warden'
  return ''
}

export function settle(g: Game, b: District) {
  const s = g.s
  if (prerequisite(g, b) || !g.pay(price(s, b))) return
  const site = spots.town.find((m) => m.id === b)!
  s.realm.ranks[b]++
  if (!g.can(g.p)) s.hero = { x: site.x, y: site.y + 23 }
  if (b === 'castle') s.hp += 25
  g.earn(24)
  g.open(null)
  g.sound('strike')
  g.effect('burst', site, '#ffcc7e', 1, 150)
  g.tell(site.name + ' · Rank ' + s.realm.ranks[b] + ' · ' + population(s) + ' residents')
  g.changed()
}
export function dawn(g: Game) {
  const s = g.s,
    days = g.dawnDay - s.realm.lastDawn
  if (days <= 0) return
  s.realm.lastDawn = g.dawnDay
  s.collected = s.collected.filter((id) => id.endsWith('Chest') || id.endsWith('Cache'))
  const gain = yields(s)
  for (const key of items) s.bag[key] += days * gain[key]
  conquestDawn(g, days)
  if (Object.values(gain).some(Boolean)) g.tell('Dawn · Crownstead delivered supplies')
}
export function locked(g: Game, z: Zone) {
  if (z === 'camp') return ''
  if (isPort(z)) return portLock(g.s.flags, g.s.conquest.sea.terms, portIndex(z))
  if (!g.has('lodge')) return 'First build the hearth lodge in Briar Glen.'
  if (z === 'citadel' && !(g.has('south') && g.has('eastSeal'))) return 'Awaken both seals in Whisperwood.'
  if (z === 'sky' && !(g.has('maraThanks') && g.has('torThanks')))
    return 'Collect the sky keys from Mara and Tor after defeating their guardians.'
  return ''
}
export function travelRule(g: Game, z: Zone) {
  if (z === g.s.zone) return 'You are here.'
  if (g.s.wave) return 'Leave by the southern gate to end the trial.'
  const seal = locked(g, z)
  if (seal) return seal
  if (isPort(z) && g.s.realm.visited.includes(z)) return ''
  if (isPort(z) && !relations[g.s.zone].includes(z))
    return 'Reach a harbor at Briar Glen, Amber Coast or Stormhaven.'
  if (relations[g.s.zone].includes(z)) return ''
  if (g.has('tower') && g.s.realm.visited.includes(z)) return ''
  return 'Travel by a connecting road, or build a watchtower to revisit discovered lands.'
}
export const descriptions: Record<Zone, string> = {
  ...portNames,
  reach: 'Navid’s water caravan is overdue. Ride to the last well and learn why the dead are marching.',
  grove:
    'The lanterns of Raincourt have gone out. A raven has stolen the night of the empress’s daughter’s birth.',
  mere: 'Follow two beams of stolen sunlight to the royal sundial. King Oren is waiting by the southern road.',
  coast:
    'The tide has taken the king’s fleet. Captain Mara waits on the path inland. Find out why the lighthouse has fallen quiet.',
  town: 'A caravan of refugees has reached the old walls. Ysra, the royal steward, is at the fountain with a sealed letter.',
  frost: 'Lights flicker under the glacier. Tor waits on the south trail with a map of the buried mine.',
  sky: 'The sky keys turn. Above the valley, a brass machine is counting down to the next fire.',
  camp: 'Return to the hearth. Supplies and completed quests travel with you.',
  woods: 'Claw marks score the far side of the bridge. Elin’s trail bends toward a hollow tree.',
  citadel: 'The road ends at a throne of glass. The Bell Keeper is waiting.',
  valdoria: 'The gilded court of Empress Aurelia.',
  drakenshold: 'The dragon aeries of Dragonlord Vargr.',
  frostgard: 'The frozen halls of Jarl Halvar.',
  sylvaris: 'The moonlit groves of Archdruid Sylva.',
  ashenmoor: 'The shadowed moors of Queen Morvane.',
  stormhaven: 'The storm-wracked coasts of Admiral Veya.',
}
export const chart: Record<Exclude<Zone, (typeof ports)[number]>, number[]> = {
  reach: [17, 84],
  grove: [50, 84],
  mere: [83, 84],
  camp: [50, 53],
  town: [21, 55],
  frost: [20, 28],
  coast: [37, 85],
  sky: [52, 20],
  woods: [82, 54],
  citadel: [82, 28],
  valdoria: [92, 70],
  drakenshold: [78, 30],
  frostgard: [62, 24],
  sylvaris: [38, 30],
  ashenmoor: [50, 60],
  stormhaven: [12, 72],
}
export const starOrder = ['rising', 'low', 'west']
export function count(g: Game, key: string) {
  return [0, 1, 2].filter((i) => g.has(key + i)).length
}
export function frontierGoal(g: Game): string[] {
  const { s } = g
  if (isCrown(s.zone)) return royalGoal(g, s.zone)
  if (s.zone === 'town') {
    if (!g.has('charter')) return ['The Empty Ward', 'Meet Steward Ysra', 'ysra']
    if (g.has('owl') && !s.realm.order && !s.realm.ranks.castle)
      return ['A Crown for All', 'Build the royal keep', 'kingdom']
    if (g.has('owl') && !s.realm.order) return ['A Crown for All', 'Ratify the charter with Ysra', 'ysra']
    if (!g.has('maraThanks')) return ['Voices at Sea', 'Follow the southern road', 'to-coast']
    if (!g.has('torThanks')) return ['Under the Mountain', 'Take the north road', 'to-frost']
    if (!g.has('owl')) return ['Wheel of Heaven', 'Open the western portal', 'to-sky']
    return ['Crownstead', 'Grow the royal district', 'kingdom']
  }
  if (s.zone === 'sky') {
    if (!g.has('lio')) return ['Wheel of Heaven', 'Speak with Lio', 'lio']
    if (s.realm.stars < 3)
      return ['Wheel of Heaven', 'Light stars · East, south, west', starOrder[s.realm.stars]]
    if (!g.has('orrery')) return ['Wheel of Heaven', 'Wind the orrery', 'orrery']
    if (!g.has('owl')) return ['Borrowed Fire', 'Defeat the Astral Warden', 'owl']
    return ['A Crown for All', 'Return to Crownstead', 'to-town']
  }
  const coast = s.zone === 'coast'
  const npc = coast ? 'mara' : 'tor',
    relic = coast ? 'shell' : 'ice',
    signal = coast ? 'tide' : 'mine',
    boss = coast ? 'serpent' : 'stag'
  const quest = coast ? 'Voices at Sea' : 'Under the Mountain'
  if (!g.has(npc)) return [quest, coast ? 'Speak with Captain Mara' : 'Find Tor on the south road', npc]
  const n = count(g, relic)
  if (n < 3)
    return [
      quest,
      (coast ? 'Find singing shells' : 'Gather frost crystals') + ' · ' + n + '/3',
      g.nearest(g.markers.filter((m) => m.kind === 'relic'))?.id || npc,
    ]
  if (!g.has(signal)) return [quest, coast ? 'Ring the wreck bell' : 'Ring the mine bell', signal]
  if (!g.has(boss)) return [quest, coast ? 'Slay the Tide Queen' : 'Break the Rimehart’s curse', boss]
  if (!g.has(npc + 'Thanks')) return [quest, coast ? 'Return to Mara' : 'Return to Tor', npc]
  if (g.has('torThanks') && g.has('maraThanks') && !g.has('owl') && !coast)
    return ['Wheel of Heaven', 'Enter the northern portal', 'to-sky']
  return ['The Star Roads', 'Return to Crownstead', 'to-town']
}
export function visible(g: Game, id: string, kind: string) {
  if (kind === 'pledge' && id === 'caravan') return !g.has(id)
  if (kind === 'letter' || kind === 'relic') return !g.has(id)
  if (kind === 'signal') return !g.has(id)
  return true
}
export function regionalAction(g: Game, id: string) {
  const s = g.s
  if (isKingdomZone(s.zone) && g.page === 'story') {
    kingdomStoryAction(g, id)
    return
  }
  if (id.startsWith('raise-')) {
    const site = district.find((k) => k === id.slice(6))
    if (site && g.page === 'kingdom') settle(g, site)
    return
  }
  if (id.startsWith('buy-') && g.page === 'market' && s.realm.ranks.market && s.zone === 'town') {
    const k = id.slice(4) as keyof typeof trade
    if (Object.hasOwn(trade, k) && g.pay(trade[k])) {
      s.bag[k] += k === 'gold' ? 5 : k === 'herbs' ? 2 : 3
      g.sound('reward')
      g.changed()
    }
    return
  }
  if (id.startsWith('go-') && g.page === 'atlas') {
    const z = id.slice(3) as Zone
    if (Object.hasOwn(areas, z) && !travelRule(g, z)) g.askTravel(z)
    return
  }
  if (g.page !== 'story') return
  if (isCrown(s.zone)) return swear(g, s.zone, id)
  if (id === 'charter' && g.speaker === 'ysra' && !g.has(id)) {
    s.bag.wood += 8
    s.bag.stone += 6
    s.bag.gold += 8
    g.tell('Royal grant · +8 timber, +6 stone, +8 gold')
  } else if (['mara', 'tor', 'lio'].includes(id) && g.speaker === id && !g.has(id)) {
    s.bag.potions += 2
    g.tell('+2 tonics · New objective')
  } else if (
    (id === 'shelter' || id === 'vanguard') &&
    g.speaker === 'ysra' &&
    g.has('owl') &&
    s.realm.ranks.castle &&
    !s.realm.order
  ) {
    s.realm.order = id
    g.tell('The Star Roads are open · ' + (id === 'shelter' ? 'Haven' : 'Vanguard') + ' charter')
  } else if (
    (id === 'maraThanks' || id === 'torThanks') &&
    id === g.speaker + 'Thanks' &&
    !g.has(id) &&
    g.has(id === 'maraThanks' ? 'serpent' : 'stag')
  ) {
    s.bag.gold += 15
    g.heal(g.maxHp)
    g.tell('Recovered sky key · +15 gold')
  } else if (
    id === 'courier' &&
    g.speaker === 'ysra' &&
    !g.has(id) &&
    ['letter', 'log', 'reply'].every(g.has)
  ) {
    s.bag.gold += 32
    s.bag.potions += 3
    g.tell('The Lost Post · +32 gold and 3 tonics')
  } else return
  g.flag(id)
  g.earn(28)
  g.open(null)
  g.sound('reward')
  g.changed()
}
