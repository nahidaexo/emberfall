import type { Game, Save } from './game.ts'
import { ferryDone } from './ferry.ts'
import { dist } from './world.ts'

// Freeze supplies at launch. The short command log is the entire checkpoint.
// Replaying it derives the hazards, damage and position without a second clock.
export type Skiff = { oil: number; hull: number; moves: string }
export const shoals = [[1, 2], [1], [0, 2], [0, 1], [1], [0, 2]]
const sweep = [1, 0, 1, 2]
const turns = new Map([
  ['left', 'L'],
  ['ahead', 'A'],
  ['right', 'R'],
  ['wait', 'W'],
])
export const bank = (n: number, hidden: boolean) => (hidden ? 2 - n : n)
export function supplies(s: Save): Skiff {
  return {
    oil: 8 + Number(s.flags.includes('owl')) + Number(s.flags.includes('won-eclipse')),
    hull: 2 + Number(s.flags.includes('won-dawn')) + Number(!!s.conquest.ending),
    moves: '',
  }
}
export function passage(run: Skiff, hidden: boolean) {
  let lane = 1,
    row = 0,
    oil = run.oil,
    hull = run.hull,
    hit = false,
    from = lane
  for (const move of run.moves) {
    if (row >= shoals.length || !hull || !oil) return
    from = lane
    lane += move === 'L' ? -1 : move === 'R' ? 1 : 0
    if (lane < 0 || lane > 2) return
    const x = bank(lane, hidden)
    hit = move !== 'W' && (shoals[row].includes(x) || sweep[(run.oil - oil) % 4] === x)
    if (hit) hull--
    if (move !== 'W') row++
    oil--
  }
  const home = hull > 0 && row === shoals.length
  return {
    lane,
    row,
    hull,
    oil,
    hit,
    home,
    from,
    failed: !home && (!oil || !hull),
    beam: bank(sweep[run.moves.length % 4], hidden),
  }
}
export function validSkiff(s: Save) {
  const r = s.skiff,
    limit = supplies(s)
  if (
    !r ||
    !Number.isInteger(r.oil) ||
    !Number.isInteger(r.hull) ||
    r.oil < 8 ||
    r.oil > limit.oil ||
    r.hull < 2 ||
    r.hull > limit.hull ||
    typeof r.moves !== 'string' ||
    r.moves.length > r.oil ||
    /[^LARW]/.test(r.moves)
  )
    return false
  const state = passage(r, s.flags.includes('port-hide'))
  return !!state && !state.home
}

export function ending(g: Game) {
  return g.has('finn-table') ? 'table' : g.has('finn-ferry') ? 'ferry' : ''
}
export function errand(g: Game) {
  if (ending(g)) return
  if (!g.has('finn-latch')) return g.has('lodge') ? { id: 'lodge', label: 'Visit the lodge' } : undefined
  if (!g.s.ending || !g.s.boon) return
  if (!g.has('finn-proof')) return { id: 'rescued', label: 'Meet Elin' }
  if (!ferryDone(g.s.flags) || !g.has('beacon-lit') || !(g.has('port-guide') || g.has('port-hide'))) return
  if (!g.has('finn-landed'))
    return { id: 'pier', label: g.s.skiff ? 'Resume at the pier' : 'Meet Perrin at the pier' }
  return { id: 'fire', label: 'Gather at the fire' }
}

export class Knock {
  screen: 'book' | 'scene' | 'memory' | 'latch' | 'proof' | 'arrival' | 'ending' = 'book'
  walking = ''
  pattern = ''
  message = ''
  memory = 0

  arrive(g: Game, id: string) {
    if (!this.walking || this.walking !== id || errand(g)?.id !== id || g.s.zone !== 'camp') return false
    this.screen = 'scene'
    this.message = ''
    this.pattern = ''
    g.open('knock')
    return true
  }

  act(g: Game, cmd: string) {
    if (g.battle || g.grand || g.s.wave || g.s.hp <= 0) return
    if (cmd === 'book') {
      this.screen = 'book'
      g.open('knock')
      return
    }
    if (g.page !== 'knock') return
    if (cmd.startsWith('read-')) {
      const n = Number(cmd.slice(5))
      if (!memories(g)[n]?.ready) return
      this.memory = n
      this.screen = 'memory'
      return
    }
    const task = errand(g)
    if (!task || g.s.zone !== 'camp') return
    const spot = g.markers.find((m) => m.id === task.id)
    if (!spot) return
    if (cmd === 'follow') {
      g.open(null)
      this.walking = spot.id
      if (dist(g.p, spot) <= 90) this.arrive(g, spot.id)
      else g.walkTo(spot, spot.id)
      return
    }
    if (this.screen !== 'scene' || dist(g.p, spot) > 98) return
    const s = g.s
    if (task.id === 'lodge' && (cmd === 'short' || cmd === 'long')) {
      this.pattern += cmd === 'short' ? '.' : '-'
      this.message = ''
      g.spatialSound(cmd === 'short' ? 'knock' : 'scrape')
      if (this.pattern === '..-') {
        g.flag('finn-latch')
        s.bag.potions += 2
        this.screen = 'latch'
        g.spatialSound('answer')
      } else if (this.pattern.length === 3) {
        this.pattern = ''
        this.message = 'Bram shakes his head. Two short taps. Then a long scrape.'
      }
    } else if (task.id === 'rescued') {
      if (cmd === 'seal') this.message = 'Bram made that seal. He can stamp a hundred copies before lunch.'
      if (cmd === 'song') this.message = 'Listen to the cough. It comes in exactly the same place every time.'
      if (cmd === 'wood') {
        g.flag('finn-proof')
        this.screen = 'proof'
        g.sound('reward')
      }
    } else if (task.id === 'pier') {
      const state = s.skiff && passage(s.skiff, g.has('port-hide'))
      if (cmd === 'launch' && (!state || state.failed)) {
        s.skiff = supplies(s)
        g.spatialSound('dock')
      } else {
        const key = turns.get(cmd)
        if (!key || !s.skiff || !state || state.failed) return
        const run = { ...s.skiff, moves: s.skiff.moves + key }
        const next = passage(run, g.has('port-hide'))
        if (!next) return
        if (next.home) {
          delete s.skiff
          g.flag('finn-landed')
          this.screen = 'arrival'
          g.spatialSound('rescue')
        } else {
          s.skiff = run
          g.spatialSound(next.hit ? 'hit' : cmd === 'wait' ? 'knock' : 'spray', (next.lane - 1) * 500)
        }
      }
    } else if (task.id === 'fire') {
      if (!g.has('finn-answer') && cmd === 'answer') {
        g.flag('finn-answer')
        g.spatialSound('knock')
      } else if (g.has('finn-answer') && (cmd === 'table' || cmd === 'ferry')) {
        g.flag('finn-' + cmd)
        this.screen = 'ending'
        g.sound('reward')
      }
    }
    g.changed()
  }
}

export function memories(g: Game) {
  const crown = g.s.conquest.ending
  const gift =
    crown === 'pact'
      ? 'A ferryman lends Finn a plank from a ship sixty years overdue.'
      : crown === 'unite'
        ? 'Aurelia sends an oak offcut from the seventh bench.'
        : 'Mara spends the first iron coin on a sheet of copper for the hull.'
  return [
    {
      name: 'The sticking door',
      goal: 'Raise the hearth lodge',
      ready: g.has('lodge'),
      art: 'camp',
      text: 'The lodge door catches on the floor. Rowan suggests reversing the hinges. Bram planes another inch off the bottom. “My son will come up those steps carrying somebody. He’ll need to push with his shoulder.”',
    },
    {
      name: 'A voice in the cedar',
      goal: 'Decide the fate of the Bell',
      ready: !!g.s.ending,
      art: 'woods',
      text:
        'Elin slept in the cedar for three nights. In the crystal her brother sang the same line over and over. “He used to change the words to make me laugh.” ' +
        (g.s.ending === 'ring'
          ? 'All winter at the Keep, Rowan watches for a flash of red wool.'
          : 'The bucket brigade saves a place for Finn on the riverbank.'),
    },
    {
      name: 'Seven taps below the ice',
      goal: 'Defeat the Astral Warden',
      ready: g.has('owl'),
      art: 'sky',
      aid: '+1 oil',
      text: 'Tor counted seven answers through the ice. Lio finds an eighth in the brass owl. Two dents and a long groove, punched into the intake side. “If it got in, it can get out. Take my lamp oil.”',
    },
    {
      name: 'A perfect forgery',
      goal: 'Defeat the Oath Eater',
      ready: g.has('won-dawn'),
      art: 'town',
      aid: '+1 hull',
      text: 'The false letter called Oran Father. His son called him Papa. On the blank page the dragon left behind Ysra writes an order letting any boat in distress land. A carpenter sends a spare plank with it.',
    },
    {
      name: 'The thirteenth hour',
      goal: 'Defeat the Undying Emperor',
      ready: g.has('won-eclipse'),
      art: 'mere',
      aid: '+1 oil',
      text: 'Oren stays beside his brother until the hour ends. Sui pencils the missing children into the register so they can correct her spelling. Under the page lies a ferry receipt for oil, dated inside the missing hour.',
    },
    {
      name: 'The price of an open gate',
      goal: 'Decide the fate of the six courts',
      ready: !!crown,
      art: 'valdor',
      aid: '+1 hull',
      text:
        'A child who escaped through the General’s lines remembers a ferryman with a red cuff. He spoke with a boat hook. ' +
        gift,
    },
    {
      name: 'Rowan, row home',
      goal: 'Bring the song home from Nacreon',
      ready: g.has('song-home'),
      art: 'coast',
      text: 'Mara’s list comes back upstream folded into a boat. There’s one more name inside. Nobody. On the underside two dents and a groove press through the paper.',
    },
    {
      name: 'Three passengers',
      goal: 'Deliver Ivo, Senna and Perrin',
      ready: ferryDone(g.s.flags),
      art: 'finn',
      text:
        'Ivo the tailor sewed names into the linings. Senna kept the key dry. Perrin opened the log and showed Mara where a boy with a red cuff pulled him out. ' +
        (g.has('port-guide')
          ? 'Mina illuminates the public channel.'
          : 'Mina hides the inlet between two stars.'),
    },
  ]
}
