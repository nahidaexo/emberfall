import { berths } from './ports.ts'

// Rescue courses share the chart with normal travel, but never count as docks.
export const signal = 9
const watches = [
  {
    id: 'ferry-needle', name: 'Ivo', x: 980, y: 978,
    publicPort: 0, hiddenPort: 1,
    call: 'Ivo the tailor waves a red sleeve from a skiff. He has sewn a name into every coat on board.',
    answer: 'Ivo hands a coat to a shivering sailor. She reads the stitching twice before she remembers how to say her name.',
  },
  {
    id: 'ferry-bark', name: 'Senna', x: 2010, y: 608,
    publicPort: 5, hiddenPort: 2,
    call: 'A courier is bailing with a wooden shoe. The mailbag is dry. Each letter is addressed to someone on Ivo’s list.',
    answer: 'Senna opens the last envelope. A tiny brass key falls out. Its teeth fit the lock on Mara’s old sea chest.',
  },
  {
    id: 'ferry-wren', name: 'Perrin', x: 2080, y: 1690,
    publicPort: 7, hiddenPort: 6,
    call: 'Inside the chest is the Wren’s second log. Its last entry gives the position of the lifeboat Mara searched for thirteen years ago.',
    answer: 'The old boatswain climbs onto the quay. Mara forgets the speech she practiced for thirteen years. “You still owe me a shoe,” she says. Perrin shows her two dents and a groove in the rail. “A boy with a red cuff pulled me out.”',
  },
]
export function nextFerry(flags: string[]) {
  if (!flags.includes('beacon-lit')) return
  const guide = flags.includes('port-guide')
  if (!guide && !flags.includes('port-hide')) return
  const index = watches.findIndex((w) => !flags.includes(w.id))
  if (index < 0) return
  const w = watches[index]
  return { ...w, index, i: signal, home: berths[guide ? w.publicPort : w.hiddenPort] }
}
export const ferryDone = (flags: string[]) => watches.every((w) => flags.includes(w.id))

export function ferryLog(flags: string[], action: string, aboard = false) {
  if (!flags.includes('beacon-lit')) return ''
  const current = nextFerry(flags)
  const done = watches.filter((w) => flags.includes(w.id))
  const last = done.at(-1)
  const route = flags.includes('port-guide')
    ? 'Mina sweeps the lens across the shipping lanes. Three skiffs answer.'
    : 'Three small lights blink in the gap between two stars. Mina marks the quiet inlets where the Crown has no lookouts.'
  const report = last ? `<p><b>${last.name} ashore</b> · +45 gold · +60 XP<br>${last.answer}</p>` : ''
  const earlier = done.slice(0, -1)
  const log = earlier.length
    ? `<details><summary>Earlier rescues</summary>${earlier.map((w) => `<p><b>${w.name}</b> · ${w.answer}</p>`).join('')}</details>`
    : ''
  const task = current
    ? `<p>${aboard ? current.name + ' is aboard.' : current.call} Dock at ${current.home.name}. Withdrawing resets this rescue.</p>${action}`
    : `<p>${flags.includes('port-guide') ? 'Mara puts Perrin’s name back on the crew list.' : 'Mara leaves a blank line in the log. Only the crew will know who filled it.'} The Wren’s crew grants one extra repair in every great fleet battle.</p>`
  return `<section><strong>The Night Ferry · ${done.length}/3</strong>${last ? '' : `<p>${route}</p>`}${report}${task}${log}</section>`
}
