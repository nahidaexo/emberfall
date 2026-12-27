import type { Game, Save, Enemy } from './game.ts'
import { type Spot, regionPoint } from './world.ts'
import {
  ports,
  portIndex,
  isPort,
  governors,
  colors,
  outer,
  landfalls,
  settledPort,
  searched,
  finding,
  portLock,
  portNames,
} from './ports.ts'
import { beginRun } from './expedition.ts'
import { islands } from './sea.ts'
import { journal } from './conquest.ts'

export function portGoal(g: Game) {
  const z = g.s.zone,
    i = portIndex(z)
  const talk = 'port-' + z,
    title = outer[i - 4]?.mission ?? landfalls[i]?.[0]
  if (!g.has('heard-' + z)) return [title, 'Meet ' + governors[i], talk]
  for (let j = 0; j < 3; j++) {
    const id = finding(z, j)
    if (g.has(id)) continue
    const watch = g.foes.find((f) => f.id === id + '-guard')
    const m = g.markers.find((m) => m.id === id)
    return [
      title,
      watch ? 'Defeat the sentry · ' + (j + 1) + '/3' : 'Find ' + m?.name + ' · ' + (j + 1) + '/3',
      watch?.id ?? id,
    ]
  }
  if (i < 4) {
    if (!g.has('watch-' + z)) return [title, 'Bring the clues to ' + governors[i], talk]
    if (!g.s.conquest.sea.terms[i]) return ['Tides of Dominion', 'Continue the campaign', talk]
  } else {
    if (!g.has('fleet-' + z)) return [title, 'Lead the fleet at the pier', 'pier']
    if (!g.has('depth-' + z)) return [title, 'Enter ' + outer[i - 4].dungeon, 'vault-' + z]
    if (!isPort(z) || !settledPort(g.s.flags, z)) return [title, 'Decide the treaty', talk]
    if (z === 'halcyon' && !g.has('beacon-lit')) return [title, 'Choose the beacon’s course', talk]
  }
  return ['The Open Sea', 'Return to the pier', 'pier']
}
export function populatePort(g: Game) {
  const z = g.s.zone,
    i = portIndex(z)
  const types: Enemy['kind'][] = [
    'duelist',
    'yeti',
    'pixie',
    'siren',
    'valkyrie',
    'cinder',
    'necro',
    'raider',
  ]
  for (const [j, [x, y]] of [
    [340, 504],
    [1179, 614],
    [1341, 525],
    [229, 566],
  ].entries()) {
    const id = j < 2 ? finding(z, j) + '-guard' : z + '-patrol-' + j
    if (g.s.dead.includes(id) || g.has(finding(z, j))) continue
    const p = regionPoint(z, x, y)
    g.spawn(types[(i + j * 3) % 8], id, p.x, p.y, i < 4 ? 0.86 : 1.25)
  }
}
export function atPort(g: Game, m: Spot) {
  const z = g.s.zone,
    i = portIndex(z)
  if (m.kind === 'pier') {
    if (!isPort(z)) g.open('harbor')
    else if (i >= 4 && searched(g.s.flags, z) && !g.has('fleet-' + z)) g.open('island')
    else beginRun(g, 'passage', 'stormhaven')
    return
  }
  if (!isPort(z)) return
  if (m.kind === 'evidence') {
    if (!g.has('heard-' + z)) return g.tell('Speak with ' + governors[i] + ' first')
    if (g.has(m.id)) return
    if (g.guards(m.id)) return g.tell('Defeat the sentry guarding this clue')
    g.flag(m.id)
    g.earn(24)
    g.s.bag.gold += 12
    g.effect('burst', m, colors[i], 0.65, 110)
    g.sound('reward')
    if (searched(g.s.flags, z)) {
      journal(g.s, 'Recovered the clues in ' + portNames[z])
      g.open('island')
    } else g.tell(m.name + ' · 12 gold')
    g.changed()
    return
  }
  if (m.kind === 'vaultDoor') {
    if (i >= 4 && g.has('fleet-' + z)) return beginRun(g, 'vault', outer[i - 4].shore, String(i - 4))
    if (i < 4 && g.s.conquest.sea.chapter[i] >= 2) return beginRun(g, 'delve', islands[i].shore, String(i))
    return g.tell(i < 4 ? 'Win the landing in the Harbor first.' : 'Win the naval battle at the pier first.')
  }
  if (m.kind === 'portLord') {
    if (!g.has('heard-' + z)) g.flag('heard-' + z)
    if (i < 4 && searched(g.s.flags, z) && !g.has('watch-' + z)) {
      g.flag('watch-' + z)
      g.earn(70)
      g.s.bag.gold += 40
      g.s.bag.potions += 2
      journal(g.s, landfalls[i][0] + ' · Pilot enlisted')
      g.sound('reward')
    }
    g.open('island')
    g.changed()
  }
}
export function watersAction(g: Game, id: string) {
  const z = g.s.zone,
    i = portIndex(z),
    k = outer[i - 4]
  if (g.battle || g.s.wave) return
  if (g.grand) {
    const sea = g.grand.naval
    if (sea?.passage && id.startsWith('course-')) {
      const j = Number(id.slice(7))
      if (sea.chart(j)) g.open(null)
    }
    return
  }
  if (id === 'ocean') return beginRun(g, 'passage', 'stormhaven')
  if (id.startsWith('sail-')) {
    const j = Number(id.slice(5))
    if (!ports[j] || portLock(g.s.flags, g.s.conquest.sea.terms, j)) return
    if (g.s.realm.visited.includes(ports[j])) return g.travel(ports[j])
    beginRun(g, 'passage', 'stormhaven')
    const ship = (g as Game).grand?.naval
    if (ship) {
      ship.chart(j)
      g.tell('Course set · ' + portNames[ports[j]] + ' · E to dock')
    }
    return
  }
  if (!isPort(z) || g.page !== 'island') return
  if (id === 'port-story' && i < 4) {
    g.s.conquest.sea.selected = i
    g.open('harbor')
  }
  if (id === 'port-follow') return g.track()
  if (!k) return
  if (id === 'port-battle') beginRun(g, 'flotilla', k.shore, String(i - 4))
  if (id === 'port-vault') beginRun(g, 'vault', k.shore, String(i - 4))
  if ((id === 'port-crown' || id === 'port-free') && g.has('depth-' + z) && !settledPort(g.s.flags, z)) {
    g.flag(id.slice(5) + '-' + z)
    g.s.conquest.influence += 8
    journal(g.s, portNames[z] + (id === 'port-crown' ? ' joined the Crown' : ' signed the harbor compact'))
    g.sound('reward')
    g.changed()
  }
  if (
    z === 'halcyon' &&
    settledPort(g.s.flags, z) &&
    !g.has('beacon-lit') &&
    ['port-guide', 'port-hide'].includes(id)
  ) {
    g.flag('beacon-lit')
    g.flag(id)
    journal(g.s, 'The Last Lighthouse · ' + (id === 'port-guide' ? 'The light returns' : 'A quiet sea'))
    g.sound('reward')
    g.changed()
  }
}
export function lighthouseEnding(s: Save) {
  const free = ports.slice(4).filter((z) => s.flags.includes('free-' + z)).length
  const light = s.flags.includes('port-guide')
    ? 'Mina turns the lens toward the shipping lanes. At midnight, the first ship in thirteen years sails into Halcyon with all hands aboard.'
    : 'Mina turns the lens toward the sky. People fleeing the Crown can still find the island by the gap between two stars.'
  const answer =
    free === 2
      ? 'Two royal captains and two elected pilots take the first watch.'
      : free > 2
        ? 'Every child on the quay gets a turn at the wheel.'
        : 'The watchmen salute your banner. Mina salutes her sister.'
  const song =
    s.ending === 'ring'
      ? 'In the Keep, your lantern winks back.'
      : s.ending === 'break'
        ? 'A scrap of brass in Briar Glen catches the light.'
        : 'A man in the Keep whistles the last line of your song.'
  return light + ' ' + answer + ' ' + song
}
export function lighthouseLog(g: Game) {
  const s = g.s
  const pilots = ports.slice(0, 4).filter((z) => g.has('watch-' + z))
  const remain = ports
    .slice(4, 7)
    .filter((z) => !settledPort(s.flags, z))
    .map((z) => portNames[z])
  const tip = g.has('beacon-lit')
    ? 'The First Name · +12 attack. Read the last entry in the ship’s log.'
    : settledPort(s.flags, 'halcyon')
      ? 'Mina is waiting for your answer at Halcyon.'
      : remain.length
        ? 'Choose a port to sail there or revisit a discovered shore. Seek a treaty in ' +
          remain.join(' · ') +
          '.'
        : portLock(s.flags, s.conquest.sea.terms, 7) ||
          'Follow the light east to Halcyon. Admiral Vale is waiting.'
  const note = g.has('song-home')
    ? 'Mara’s list came back on the tide with a new name penciled in. Nobody.'
    : 'A paper boat arrived from the east. “Nobody” is written inside the fold.'
  const entries = outer
    .map((k, i) => {
      const z = ports[i + 4],
        seen = g.has('heard-' + z)
      if (!seen) return ''
      const suffix = g.has('crown-' + z) ? k.crown : g.has('free-' + z) ? k.free : ''
      const paragraph = g.has('depth-' + z)
        ? k.after
        : g.has('fleet-' + z)
          ? k.descent
          : searched(s.flags, z)
            ? k.message
            : k.speech
      return `<p><b>${portNames[z]} · ${k.mission}</b> ${paragraph} ${suffix}</p>`
    })
    .join('')
  const closing = g.has('beacon-lit') ? `<p><b>Last entry</b> ${lighthouseEnding(s)}</p>` : ''
  return `<p class="chart-tip">${tip}</p><details><summary>Ship’s log · ${pilots.length}/4 pilots</summary><p>${note}</p><p>Help the people of Solcara, Skeld, Viridane and Nacreon on foot. Each pilot brings a ship to your fleet. ${pilots.length ? 'Aboard · ' + pilots.map((z) => portNames[z]).join(' · ') : ''}</p>${entries}${closing}</details>`
}
type Button = (id: string, label: string, disabled?: boolean) => string
export const backdrop = (i: number) =>
  `background-image:var(--${i < 4 ? 'firstlight' : 'farports'});background-position:${(i % 2) * 100}% ${i % 4 >= 2 ? 100 : 0}%`
export function seaChart(g: Game, atSea = false) {
  const s = g.s
  return `<div class="sea-grid">${ports
    .map((z, i) => {
      const lock = portLock(s.flags, s.conquest.sea.terms, i),
        visited = s.realm.visited.includes(z)
      return `<button data-act="${atSea ? 'course-' : 'sail-'}${i}" style="--tint:${colors[i]}" ${lock || s.wave ? 'disabled' : ''} title="${lock || portNames[z]}"><i style="${backdrop(i)}"></i><b>${portNames[z]}</b><small>${lock ? 'Sealed' : settledPort(s.flags, z) || s.conquest.sea.terms[i] ? 'Settled' : visited ? 'Discovered' : 'Uncharted'}</small></button>`
    })
    .join('')}</div>`
}
export function islandPanel(
  g: Game,
  show: (title: string, body: string, foot: string, category: string) => void,
  button: Button,
) {
  const s = g.s,
    z = s.zone
  if (!isPort(z)) return
  const i = portIndex(z),
    k = outer[i - 4],
    done = searched(s.flags, z),
    held = settledPort(s.flags, z)
  const old = i < 4 ? landfalls[i] : null
  const goal = portGoal(g)
  const follow = button('port-follow', goal[1])
  let story: string = old ? old[1] : k.speech
  let actions = follow,
    extra = ''
  if (old) {
    if (done) story = old[2]
    if (g.has('watch-' + z)) {
      extra = 'Pilot recruited · One extra escort in the great fleet battles.'
      actions = button('port-story', 'Tides of Dominion') + button('ocean', 'Cast off')
    } else actions += button('port-story', 'Harbor campaign')
  } else {
    if (done) {
      story = k.message
      actions =
        button('port-battle', g.has('fleet-' + z) ? 'Replay fleet battle' : 'Lead the fleet') +
        button('ocean', 'Cast off')
      extra = k.objective + ' · V calls an allied broadside.'
    }
    if (g.has('fleet-' + z)) {
      story = k.descent
      actions = follow + button('port-battle', 'Replay battle')
      extra = 'Take the north gate to ' + k.dungeon + '.'
    }
    if (g.has('depth-' + z)) {
      story = k.after
      extra =
        'Permanent treaty · Crown ports pay 24 gold per dawn. Free ports deliver two tonics and send another escort.'
      actions = button('port-crown', 'Annex') + button('port-free', 'Grant autonomy')
    }
    if (held) {
      extra = g.has('crown-' + z) ? k.crown : k.free
      actions =
        button('ocean', 'Cast off') +
        button('port-vault', 'Replay dungeon') +
        button('port-battle', 'Replay fleet')
      if (i < 7) extra += ' ' + (portLock(s.flags, s.conquest.sea.terms, 7) || 'The way to Halcyon is open.')
      else if (!g.has('beacon-lit')) {
        story += ' Mina rests her hand on the lens. “Who should be able to find us?”'
        actions = button('port-guide', 'Guide every ship') + button('port-hide', 'Shelter the fugitives')
      } else story = lighthouseEnding(s)
    }
  }
  const hook = g.has('song-home')
    ? 'Mara’s paper boat washes back ashore. A child has drawn a star inside it.'
    : 'A paper boat has washed in from the east. A child has written “Nobody” where her name should be.'
  show(
    old ? old[0] : k.mission,
    `<div class="port-scene"><i style="${backdrop(i)}"></i></div><small>${governors[i]}</small><p class="quote">${story}</p><p>${extra || (old ? 'Collect three clues and report back to enlist a pilot.' : hook)}</p>`,
    actions,
    portNames[z] + ' · ' + (old ? 'Island tales' : 'The Last Lighthouse'),
  )
}
