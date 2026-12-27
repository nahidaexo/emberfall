import { isKingdomZone, kingdomZones, regionPoint, spots, type Spot, type KingdomZone } from './world.ts'
import type { Game, Enemy } from './game.ts'
import { kingdoms } from './conquest.ts'
export const history = [
  [
    'The weight of a sovereign',
    'My crown was struck from the last coins of seven villages. A boy brought me the ledger. He asked what a loaf would cost if I took it off.',
    'Collect the three stamped accounts. The gold giant guards the original die.',
    'We broke the dies. Tonight the royal mint is making ploughshares.',
    'duelist',
    'halberd',
  ],
  [
    'The hatchling’s debt',
    'The aerie has gone silent. Our riders chained the last brood to the mountain. Even the eldest dragon was once small enough to sleep in a saddlebag.',
    'Smother the pyre, free the eggs and break the riders’ binding.',
    'Ignaroth has flown. At sundown a hatchling landed on my wrist.',
    'cinder',
    'wyvern',
  ],
  [
    'Summer under ice',
    'My mother gave half her harvest for safe passage over the ice. The wolf kept the grain. We found the sleigh last week, still warm.',
    'Trace the winter runes to call the beast that keeps the summer.',
    'Snow came off the roofs this morning. I had forgotten that sound.',
    'yeti',
    'valkyrie',
  ],
  [
    'A forest of witnesses',
    'Our oldest oak remembers the Emperor as a child. It heard him promise his shadow a kingdom of its own. Last night that shadow came to collect.',
    'Draw the memory out of three shrines and confront the Moon Witch.',
    'I gave the grove your name. Wherever you sleep, a branch will know you.',
    'treant',
    'pixie',
  ],
  [
    'Who buried the general',
    'I have been to Malachar’s funeral three times. This morning his horse came home, riderless, with an invitation to a fourth.',
    'Burn the grave seals. Find what holds the Titan together.',
    'The graves are quiet. Your companion has something to confess.',
    'ghoul',
    'necro',
  ],
  [
    'The salt parliament',
    'A ship rang its bell under our keel. My father answered from the deck. He was standing beside me when the same voice ordered us to fire.',
    'Light the storm markers and draw the Sovereign out of hiding.',
    'The drowned fleet sails east. Even the dead deserve a port of their own.',
    'raider',
    'siren',
  ],
] as const
// Each row follows a local character through a hunt, rescue, investigation,
// delivery and an ambush. A contract can be abandoned without losing a reward.
const stories = [
  [
    'The brass tax|A collector carries a purse sewn from a miller’s wedding coat. Recover it.',
    'A baker in chains|Get the boy who weighed the crown past the watch.',
    'A second ledger|Find the ledger under the old toll stone. Take it to the second clerk.',
    'Bread before gold|Bring timber to rebuild the guild ovens.',
    'Knife in the gallery|Draw the mint assassins out of the counting house.',
  ],
  [
    'The last scale|Track the hound that stole the firekeeper’s glove.',
    'A name for the ash|Guide a scorched dragon rider out of the lava fields.',
    'Contraband|Follow a smuggler’s mark to the stolen hatchery manifest.',
    'A cold forge|Bring stone for a nursery that will survive the next eruption.',
    'The empty saddle|Meet a deserter at the ridge. His old wing is on your trail.',
  ],
  [
    'The bell in the snow|Track the yeti by the sleigh bell caught in its fur.',
    'Hands of the healer|Lead the surgeon home through the whiteout.',
    'Where the sled stopped|Read the sleigh tracks and uncover a hidden grain store.',
    'Green in winter|Bring sunleaf to the miners with frostbite.',
    'The ninth spear|Flush out the Valkyries who sold Halvar’s winter stores.',
  ],
  [
    'The walking gallows|Break the spell on the hangman’s moving tree.',
    'Flightless|Escort a wounded messenger carrying the last fae treaty.',
    'The missing ring|Track a vow carved in bark to a ring lost in a pool.',
    'The ash orchard|Bring timber to brace a tree that remembers the first winter.',
    'A circle of thorns|Spring the hunters’ snare before the druid procession arrives.',
  ],
  [
    'Feast of the nameless|Slay the ghoul stealing names from the headstones.',
    'A lantern for one|Walk the last living gravekeeper back to the fire.',
    'The wrong coffin|Compare a soldier’s grave with his sister’s letter.',
    'Under the black chapel|Deliver stone to seal the crypt beneath the school.',
    'Keeper of the shroud|Confront the cult that stole Malachar’s body.',
  ],
  [
    'The laughing tide|A raider is robbing the families of shipwrecked sailors.',
    'Lost at low water|Take the lighthouse keeper home before the tide turns.',
    'Two captains|Trace the false captain’s seal from the shore to a cargo ledger.',
    'Salt fever|Deliver sunleaf to the quarantined passengers.',
    'The false beacon|Lure the wreckers to their own signal fire.',
  ],
]
export const sideQuests = kingdomZones.flatMap((zone, i) =>
  stories[i].map((line, j) => {
    const [title, story] = line.split('|')
    const id = zone + ['-hunt-a', '-hunt-b', '-gather', '-donate', '-lair'][j]
    return {
      id,
      zone,
      j,
      title,
      story,
      material: (['wood', 'stone', 'herbs'] as const)[i % 3],
      enemy: history[i][4],
      guard: history[i][5],
    }
  }),
)
export const currentJob = (g: Game) =>
  sideQuests.find((q) => q.id === g.s.conquest.side.active && q.zone === g.s.zone)
export function contractEnemies(g: Game) {
  const q = currentJob(g)
  if (!q) return
  const n = g.s.conquest.side.progress[q.id] || 0
  const total = q.j === 0 ? 2 : q.j === 4 && n > 0 ? 4 : 0
  for (let i = 0; i < total; i++) {
    const id = q.id + '-foe' + i
    if (g.s.dead.includes(id)) continue
    const p = regionPoint(q.zone, 420 + 62 * i, 363 + 57 * (i % 2))
    g.spawn(i % 2 ? q.guard : q.enemy, id, p.x, p.y, 1.4)
  }
}
export function contractSpots(g: Game): Spot[] {
  const q = currentJob(g)
  if (!q) return []
  const n = g.s.conquest.side.progress[q.id] || 0
  const add = (x: number, y: number, name: string, sprite: number): Spot => ({
    ...regionPoint(q.zone, x, y),
    id: 'errand',
    name,
    kind: 'errand',
    sprite,
    height: 78,
  })
  if (q.j === 1 && !n) return [add(1124, 358, 'Prisoner', 126)]
  if (q.j === 2 && n < 2) return [n ? add(1122, 586, 'Hidden cache', 7) : add(532, 397, 'Clue', 57)]
  if (q.j === 4 && !n) return [add(518, 362, 'Informant', 127)]
  return []
}
export function contractTarget(g: Game): string[] | undefined {
  const q = currentJob(g)
  if (!q) return
  const a = g.s.conquest.side.progress[q.id] || 0
  const f = g.foes.find((f) => f.id.startsWith(q.id + '-foe'))
  const m = contractSpots(g)[0]
  return [
    q.title,
    f
      ? 'Defeat the patrol'
      : m
        ? m.name
        : q.j === 3
          ? 'Deliver 4 ' + q.material
          : q.j === 1 && a
            ? 'Return with the prisoner'
            : 'Report to the board',
    f?.id ?? m?.id ?? 'board-' + q.zone,
  ]
}
export function jobAction(g: Game, cmd: string) {
  const s = g.s.conquest.side
  const q = currentJob(g)
  if (cmd === 'drop') {
    if (q) g.foes = g.foes.filter((f) => !f.id.startsWith(q.id + '-foe'))
    s.active = ''
  } else if (cmd.startsWith('take-')) {
    const j = sideQuests.find((v) => v.id === cmd.slice(5) && v.zone === g.s.zone)
    if (!j || s.active || s.done.includes(j.id)) return
    s.active = j.id
    contractEnemies(g)
  } else if (q && cmd === 'errand' && contractSpots(g).length) {
    s.progress[q.id] = (s.progress[q.id] || 0) + 1
    contractEnemies(g)
    g.tell(
      q.j === 1
        ? 'Stay together · Return to the contract board'
        : q.j === 4
          ? 'Ambush!'
          : 'A clue found · Follow the trail',
    )
  } else if (
    q &&
    cmd === 'claim-job' &&
    contractTarget(g)?.[2] === 'board-' + q.zone &&
    g.near()?.kind === 'board'
  ) {
    if (q.j === 3 && !g.pay({ [q.material]: 4 })) return
    s.active = ''
    s.done.push(q.id)
    const c = g.s.conquest
    c.influence += 2
    c.essence++
    c.kingdoms[q.zone].loyalty = Math.min(100, c.kingdoms[q.zone].loyalty + 8)
    c.friends[q.j % 2]++
    g.s.bag.gold += 24
    g.earn(35)
    g.tell('Contract complete · 24 gold, 1 essence and 2 influence')
  } else return
  g.open(null)
  g.sound('reward')
  g.changed()
}
export function localKinds(z: KingdomZone): Enemy['kind'][] {
  const h = history[kingdomZones.indexOf(z)]
  return [h[4], h[5]]
}
export function nextStory(g: Game) {
  const z = g.s.zone
  if (!isKingdomZone(z)) return
  const k = kingdoms[z],
    h = history[kingdomZones.indexOf(z)]
  if (!g.has('court-' + z)) return [h[0], 'Meet ' + k.title, k.ruler]
  const task = spots[z].find((m) => m.kind === 'shrine' && !g.has(m.id))
  if (task) return [h[0], task.name, task.id]
  if (!g.has(k.boss)) return ['The guardian of ' + k.culture, 'Defeat the guardian', k.boss]
  if (g.s.conquest.kingdoms[z].status === 'neutral')
    return ['The price of power', 'Return to ' + k.title, k.ruler]
  if (!g.has('depth-' + k.dungeon)) return ['Under the throne', 'Investigate the dungeon', 'dg-' + k.dungeon]
  if (z === 'ashenmoor' && !g.has('depth-cathedral'))
    return ['The sixth witness', 'Enter the cathedral', 'dg-cathedral']
  if (z === 'ashenmoor' && !g.has('depth-abyssal'))
    return ['The silent throne', 'Enter the Abyssal Throne', 'dg-abyssal']
  return ['Age of Conquest', 'Review the six realms', 'conquest']
}
