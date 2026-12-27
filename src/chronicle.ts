import { isCrown } from './world.ts'
import { isKingdomZone } from './world.ts'
import { kingdomAudience } from './conquest.ts'
import { royalAudience } from './sun.ts'
import type { Game } from './game.ts'
import { count, starOrder } from './realm.ts'

export function audience(g: Game) {
  if (isKingdomZone(g.s.zone)) return kingdomAudience(g, g.s.zone)
  if (isCrown(g.s.zone)) return royalAudience(g, g.s.zone)
  const reply = (
    name: string,
    role: string,
    portrait: number,
    speech: string,
    hint: string,
    ...choices: [string, string][]
  ) => ({ name, role, portrait, speech, hint, choices })
  const { realm } = g.s
  switch (g.speaker) {
    case 'mara':
      if (!g.has('mara'))
        return reply(
          'Mara',
          'Captain of the Wren',
          50,
          'I tied a rope around my waist and dove for the crew. All I brought up was a shell. Listen. That’s my first mate asking for tea.',
          'Recover three singing shells along the beach and the eastern cliffs. Ring the brass bell by the wreck to call the Tide Queen.',
          ['mara', 'Take the diving satchel'],
        )
      if (!g.has('serpent'))
        return reply(
          'Mara',
          'Captain of the Wren',
          50,
          'The Queen likes to sweep the beach with a wall of foam. Look for a gap between the crests.',
          count(g, 'shell') + '/3 shells recovered. Bring them to the wreck bell.',
        )
      if (!g.has('maraThanks'))
        return reply(
          'Mara',
          'Captain of the Wren',
          50,
          'I heard three voices from the lifeboat just now. They made it! Here. The Queen was sleeping on this key. Your father’s seal is stamped on the bow.',
          'The first sky key opens half of the lock above Crownstead. Tor knows where to find its twin.',
          ['maraThanks', 'Accept Mara’s thanks'],
        )
      return reply(
        'Mara',
        'Captain of the Wren',
        50,
        g.has('song-home')
          ? 'My first mate finally named the new ship. Come down to the wharf and see the letters on her bow. Home.'
          : g.s.conquest.sea.chapter.some(Boolean)
            ? 'The first mate is teaching the crew that tune from the islands. The one the Bell carried all the way from your valley.'
            : 'The Wren will sail again. A chart washed up on the beach this morning. I can hear a song coming from it.',
        'Open the Harbor to follow the song, or visit the steward in Crownstead to check the mail.',
        ['harbor', 'Open the Harbor'],
      )
    case 'tor':
      if (!g.has('tor'))
        return reply(
          'Tor',
          'Foreman of the North Cut',
          51,
          'Hear that tapping? Seven miners below the ice. I told them to dig until the bell rang. When it took their voices, they kept on digging.',
          'Gather three frost crystals in the valley. The mine bell needs their resonance to break the ice.',
          ['tor', 'Join the rescue'],
        )
      if (!g.has('stag'))
        return reply(
          'Tor',
          'Foreman of the North Cut',
          51,
          'Rimehart watched over this pass for a hundred winters. That shard in his chest has turned him against us. Step across his charge, never back.',
          count(g, 'ice') + '/3 frost crystals. The mine bell stands in the northwest.',
        )
      if (!g.has('torThanks'))
        return reply(
          'Tor',
          'Foreman of the North Cut',
          51,
          'Seven came out. I counted twice. One handed me this half of a key and said the stars were falling into the mine. Whatever’s up there, shut it off.',
          'Both sky keys open the portals in Frostvale and Crownstead.',
          ['torThanks', 'Accept Tor’s thanks'],
        )
      return reply(
        'Tor',
        'Foreman of the North Cut',
        51,
        'We’ll plant pines where the old mine stood. Let the next generation climb instead of digging.',
        'Use the northern portal with both sky keys.',
      )
    case 'lio':
      if (!g.has('lio'))
        return reply(
          'Lio',
          'Apprentice astronomer',
          52,
          'The Bell was built to warn us. The king turned it into a furnace. Every voice he stole winds the brass owl another turn. I can stop it if you can wake it.',
          'Light the stars in the order of the sun. East at dawn, south at noon, west at dusk. Then wind the orrery at the top of the steps.',
          ['lio', 'Remember the sequence'],
        )
      return reply(
        'Lio',
        'Apprentice astronomer',
        52,
        g.has('owl')
          ? 'Look down. Every light in that valley belongs to a family now.'
          : 'When the owl opens its wings, look to your feet. The light follows you.',
        g.has('owl')
          ? 'Return to Steward Ysra to choose a charter.'
          : 'Light the eastern, southern and western stars in order, then wind the orrery.',
      )
    default:
      if (!g.has('charter'))
        return reply(
          'Ysra',
          'Steward of Crownstead',
          53,
          'The king left us the walls. Your father left us this charter, blank except for a thumbprint. He wanted the people who live here to write the first law.',
          'Found the district with 8 timber, 6 stone and 8 gold. Free the coast and the mountain to reopen the Star Roads.',
          ['charter', 'Found Crownstead'],
        )
      if (['letter', 'log', 'reply'].every(g.has) && !g.has('courier'))
        return reply(
          'Ysra',
          'The Lost Post',
          53,
          'A letter from my son. Look at the date. He reached the glacier before the storm. The whole mail route was still working, even after the Crown fell.',
          'Deliver all three letters to earn 32 gold and 3 tonics.',
          ['courier', 'Deliver the post'],
        )
      if (g.has('owl') && !realm.order && realm.ranks.castle)
        return reply(
          'Ysra',
          'A Crown for All',
          53,
          'The owl is still. You’ve given us time to write one law before the next winter. Should we throw open the infirmary or gather the old guard?',
          'This charter is permanent. Haven supplies one tonic each dawn. Vanguard adds 7 power to every weapon.',
          ['shelter', 'Haven · +1 tonic'],
          ['vanguard', 'Vanguard · +7 power'],
        )
      return reply(
        'Ysra',
        'Steward of Crownstead',
        53,
        realm.order === 'shelter'
          ? 'The first night we left the doors open, every bed filled. Today half the patients volunteered to help.'
          : realm.order === 'vanguard'
            ? 'The guard carries a new crest. Two hands holding a lantern. I had the old crown melted down.'
            : 'Our first families have arrived. A sawmill and a quarry will keep the builders supplied as you travel.',
        realm.order
          ? 'Your charter stands. The district will grow with each new building.'
          : g.has('owl')
            ? 'Build a market, barracks and royal keep, then return to choose a charter.'
            : 'Ask Mara and Tor about the two sky keys. Look for three lost letters around the town, the wreck and the glacier.',
        ['kingdom', 'Manage the district'],
        ['atlas', 'World atlas'],
      )
  }
}

export function chronicles(g: Game): [string, string, boolean][] {
  const post = ['letter', 'log', 'reply'].filter(g.has).length
  return [
    ['The Empty Ward', 'Meet Ysra at the fountain in Crownstead and found a settlement.', g.has('charter')],
    [
      'Voices at Sea',
      g.has('serpent')
        ? 'Speak to Mara for your reward.'
        : 'Help Captain Mara recover the crew’s voices on Amber Coast. ' + count(g, 'shell') + '/3 shells.',
      g.has('maraThanks'),
    ],
    [
      'Under the Mountain',
      g.has('stag')
        ? 'Return to Tor at the south trail.'
        : 'Free Tor’s miners in Frostvale. ' + count(g, 'ice') + '/3 crystals.',
      g.has('torThanks'),
    ],
    [
      'Wheel of Heaven',
      'Recover both sky keys, then meet Lio at Starfall Spire. ' +
        g.s.realm.stars +
        '/' +
        starOrder.length +
        ' stars lit.',
      g.has('orrery'),
    ],
    ['Borrowed Fire', 'Silence the Astral Warden before the next eclipse.', g.has('owl')],
    [
      'A Crown for All',
      g.s.realm.order
        ? 'The people chose the ' + (g.s.realm.order === 'shelter' ? 'Haven' : 'Vanguard') + ' charter.'
        : 'Defeat the Warden, build a royal keep and give Ysra your decision.',
      !!g.s.realm.order,
    ],
    [
      'The Lost Post',
      'Find the dispatch west of the fountain, the log near the shipwreck and the letter by the glacier. Return all three to Ysra. ' +
        post +
        '/3.',
      g.has('courier'),
    ],
  ]
}
