import type { Game } from './game.ts'
import { crowns, isCrown, regionPoint, type Crown, type Spot } from './world.ts'

export const courts = {
  reach: {
    lord: 'navid',
    name: 'Navid',
    role: 'Prince of Saffron Reach',
    portrait: 100,
    title: 'The last well',
    mission: 'dunes',
    aid: '4 pikemen and 2 longbows',
    opening:
      'My brother died on the Salt Road. Yesterday he rode through our gates at the head of a thousand dead. He stopped long enough to ask me for a drink.',
    task: 'Free the western caravan from the imperial patrol. Take its water to the well in the northeast.',
    ending:
      'The men who drank your water remembered their names. My brother remembered mine. He drew this scorpion in the sand before he crumbled into salt.',
    gift: 'The sun coin buys safe passage for the grain carts.',
  },
  grove: {
    lord: 'sui',
    name: 'Sui',
    role: 'Empress of Raincourt',
    portrait: 101,
    title: 'A night in three flames',
    mission: 'pass',
    aid: '2 pikemen and 4 longbows',
    opening:
      'The raven stole a whole night. The lamps are still warm, but every child born between sunset and dawn is missing from the register. My daughter was one of them.',
    task: 'Light the dusk lantern in the west, then midnight in the north, then dawn in the east. A wrong flame extinguishes the others.',
    ending:
      'There she is, just below my thumb. Nine pounds, head full of hair. The ink is wet. Bring our archers to the pass before the raven can take another night.',
    gift: 'Sui pins a jade feather to your cloak.',
  },
  mere: {
    lord: 'oren',
    name: 'Oren',
    role: 'King of Glassmere',
    portrait: 102,
    title: 'The orchard in the glass',
    mission: 'eclipse',
    aid: '4 pikemen and 2 chaplains',
    opening:
      'I lent the emperor an hour of sunlight to ripen his wheat. He has kept that hour for seven hundred years. Now he can march an army through it.',
    task: 'Turn both mirrors toward the sundial in the middle of the orchard. Wake the fox and break the spell on her crown.',
    ending:
      'Look at the shadow under the trees. For the first time in seven centuries it has moved. Take my flower. There is one hour left to stop him.',
    gift: 'The glass blossom unfolds in your palm.',
  },
} as const
export const sworn = (g: Game) => crowns.filter((z) => g.has('pact-' + z))
export const lanterns = ['dusk', 'midnight', 'sunrise']
function finished(g: Game, z: Crown) {
  return g.has(z === 'reach' ? 'well' : z === 'grove' ? 'sunrise' : 'vixen')
}
export function royalAudience(g: Game, z: Crown) {
  const c = courts[z],
    first = !g.has(c.lord),
    ready = finished(g, z),
    signed = g.has('pact-' + z)
  const choices: [string, string][] = []
  if (first) choices.push([c.lord, 'Take the quest'])
  else if (ready && !signed) choices.push(['pact-' + z, 'Seal the pact'])
  const speech = signed ? c.gift : ready ? c.ending : c.opening
  const hint = signed
    ? 'Our company is waiting in Crownstead. Open the war council there to command it.'
    : ready
      ? 'Our kingdom will send ' + c.aid + ' to every battle of the Borrowed Sun.'
      : c.task
  return { name: c.name, role: c.role, portrait: c.portrait, speech, hint, choices }
}
export function swear(g: Game, z: Crown, id: string) {
  if (
    g.page !== 'story' ||
    g.speaker !== courts[z].lord ||
    !royalAudience(g, z).choices.some(([key]) => key === id)
  )
    return
  g.flag(id)
  const pact = id.startsWith('pact-')
  g.s.bag.potions += pact ? 1 : 2
  if (pact) {
    g.s.bag.gold += 20
    g.sunCouncil = true
  }
  g.earn(pact ? 50 : 15)
  g.heal(g.maxHp)
  g.open(null)
  g.tell(pact ? 'Pact sealed · 6 allies, 20 gold and 1 tonic' : 'Quest accepted · +2 tonics')
  g.sound('reward')
  g.changed()
}
export function royalGoal(g: Game, z: Crown) {
  const { lord, title, name } = courts[z]
  if (!g.has(lord)) return [title, 'Speak with ' + name, lord]
  if (g.has('pact-' + z)) return ['The Borrowed Sun', 'Return to Crownstead', 'to-town']
  if (finished(g, z)) return [title, 'Return to ' + name, lord]
  if (z === 'reach') {
    const dest = g.has('caravan') ? 'well' : 'caravan'
    const guard = g.nearest(g.foes.filter((f) => f.id.startsWith(dest + '-')))
    if (guard) return [title, dest === 'caravan' ? 'Free the caravan' : 'Clear the well', guard.id]
    return [title, dest === 'caravan' ? 'Meet the caravan' : 'Deliver the water', dest]
  }
  if (z === 'grove') {
    const k = lanterns.filter(g.has).length
    return [title, 'Light the ' + ['dusk', 'midnight', 'dawn'][k] + ' lamp · ' + k + '/3', lanterns[k]]
  }
  if (!g.has('winter') || !g.has('spring'))
    return [
      title,
      'Turn both mirrors · ' + (g.has('winter') || g.has('spring') ? 1 : 0) + '/2',
      !g.has('winter') ? 'winter' : 'spring',
    ]
  if (!g.has('glass')) return [title, 'Wind the sundial', 'glass']
  return [title, 'Free the Moon Vixen', 'vixen']
}
export function royalAction(g: Game, m: Spot) {
  const z = g.s.zone
  if (!isCrown(z)) return
  const { id } = m
  if (g.has(id))
    return g.tell(
      z === 'grove'
        ? 'Already lit'
        : z === 'reach'
          ? 'Water delivered'
          : id === 'glass'
            ? 'The dial is turning'
            : 'Mirror aligned',
    )
  if (!g.has(courts[z].lord)) return g.tell('Speak with ' + courts[z].name + ' first')
  if (z === 'reach') {
    if (id === 'well' && !g.has('caravan')) return g.tell('Find the water caravan west of the sundial')
    if (g.guards(id)) return g.tell('Defeat the imperial patrol first')
    if (id === 'caravan') g.caravan = { x: m.x, y: m.y }
    g.tell(
      id === 'well' ? 'The soldiers lay down their blades' : 'The caravan follows you · Take it to the well',
    )
  } else if (z === 'grove') {
    if (id !== lanterns.find((k) => !g.has(k))) {
      g.s.flags = g.s.flags.filter((k) => !lanterns.includes(k))
      g.sound('strike')
      g.effect('burst', m, '#9a75ff')
      return g.tell('Flames lost · Dusk, midnight, dawn')
    }
    g.tell(
      id === 'sunrise'
        ? 'The lamps bring back the missing night'
        : 'A flame catches · ' + (1 + lanterns.indexOf(id)) + '/3',
    )
  } else if (id === 'glass') {
    if (!g.has('winter') || !g.has('spring')) return g.tell('Turn both mirrors first')
    g.heal(g.maxHp)
    wakeVixen(g)
    g.tell('Moon Vixen · Dodge across the frost trails')
  } else g.tell('A beam of sunlight turns toward the dial')
  g.flag(id)
  // A failed lantern sequence can be retried. Award experience once.
  if (z !== 'grove' || id === 'sunrise') g.earn(z === 'grove' ? 45 : 15)
  g.sound('rift')
  g.effect('ring', m, '#ffde88', 0.65, 142)
}
function wakeVixen(g: Game) {
  const p = regionPoint('mere', 772, 346)
  g.spawn('vixen', 'vixen', p.x, p.y)
}
export function royalPatrol(g: Game, z: Crown) {
  type Patrol = [Parameters<Game['spawn']>[0], number, number, string?]
  const patrols: Record<Crown, Patrol[]> = {
    reach: [
      ['lancer', 396, 526, 'caravan-a'],
      ['bolt', 332, 490, 'caravan-b'],
      ['sentinel', 1072, 346, 'well-a'],
      ['lancer', 1189, 386, 'well-b'],
      ['bolt', 687, 408],
      ['corsair', 856, 510],
      ['lancer', 1169, 683],
      ['corsair', 443, 303],
    ],
    grove: [
      ['thorn', 440, 562],
      ['hex', 303, 506],
      ['bolt', 694, 294],
      ['thorn', 804, 322],
      ['hex', 1094, 558],
      ['thorn', 1171, 695],
      ['wisp', 549, 436],
      ['hex', 1122, 306],
    ],
    mere: [
      ['sentinel', 410, 483],
      ['wisp', 289, 400],
      ['sentinel', 1100, 548],
      ['wisp', 1139, 447],
      ['lynx', 688, 581],
      ['sentinel', 1006, 276],
      ['lynx', 496, 280],
      ['wisp', 365, 707],
    ],
  }
  for (const [i, [kind, x, y, key]] of patrols[z].entries()) {
    const id = key ?? z + '-patrol' + i
    if (!g.s.dead.includes(id)) {
      const p = regionPoint(z, x, y)
      g.spawn(kind, id, p.x, p.y)
    }
  }
  if (z === 'mere' && g.has('glass') && !g.has('vixen')) wakeVixen(g)
}
