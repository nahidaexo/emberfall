import type { Game } from './game.ts'
import { asset } from './assets.ts'
import { ferryDone } from './ferry.ts'
import { bank, ending, errand, memories, passage, shoals, supplies } from './knock.ts'

const key = (name: string, label: string, off = false) =>
  `<button class="action" data-act="knock-${name}" ${off ? 'disabled' : ''}>${label}</button>`
const back = key('book', 'Story journal')
const signal = (marks: string) =>
  `<div class="kn-signal" aria-label="${marks.replaceAll('.', 'Short ').replaceAll('-', 'Long ')}">${[0, 1, 2, 3].map((i) => `<i class="${marks[i] ? 'lit' : ''}">${marks[i] === '.' ? '•' : marks[i] === '-' ? '━' : ' '}</i>`).join('')}</div>`
export function picture(art: string, caption: string) {
  return `<div class="kn-view" style="background-image:linear-gradient(transparent 25%,#10101cea),url('${asset('/art/' + art + '.webp')}')"><strong>${caption}</strong><i></i></div>`
}
function conclusion(g: Game) {
  const table = ending(g) === 'table'
  return (
    picture(table ? 'camp' : 'finn', table ? 'Keep the table' : 'Run the ferry') +
    (table
      ? '<p>Finn and Elin set a bowl at the end of every bench. Bram starts to ask how many beds they need. He looks at the door and goes to fetch his saw.</p><b>Each rest now gives one extra tonic.</b>'
      : '<p>Bram buys the first ticket. He insists on carrying his own toolbox. By morning the ferry has a second bench and a door wide enough for two.</p><b>One more repair in each new great fleet battle.</b>') +
    '<p>Elin · “Leave the gap after the third. Someone else might want to answer.”</p><p>At the lodge, a very wet shoe holds the door open.</p>'
  )
}
function guide(g: Game) {
  if (!g.has('lodge')) return 'Talk to Bram in Briar Glen. Build the lodge with six timber and four stone.'
  if (!g.has('finn-latch')) return 'Bram is waiting to teach you the signal Finn used on the river.'
  if (!g.s.ending) return 'Find Elin in Whisperwood, wake both seals and decide the fate of the Hollow Bell.'
  if (!g.has('finn-proof')) return 'Elin has three messages. Only one could be from her brother.'
  if (!g.has('song-home'))
    return 'In Harbor, settle the four Tides of Dominion ports and bring Mara’s song home from Nacreon.'
  if (!g.has('beacon-lit'))
    return 'Settle Vespera, Cinnabar and Kestrel. Find Halcyon and decide where Mina points the light.'
  if (!ferryDone(g.s.flags))
    return 'In Harbor choose Follow the lantern. Bring all three Night Ferry passengers ashore.'
  if (!g.has('finn-landed'))
    return 'Perrin has spotted Finn’s skiff beyond the customs boom. Guide it through the shoals.'
  return 'The skiff has reached the bank. The family is gathering around the fire.'
}
const lanes = ['left', 'middle', 'right']
const boat = `<svg viewBox="0 0 60 32" aria-hidden="true"><path fill="#2c1b2d" d="M3 13h54l-9 16H13z"/><path fill="#c66a34" d="M7 16h46l-7 9H15z"/><path stroke="#ffcf73" stroke-width="3" d="M6 16h48M17 22h24M28 15V1"/><path fill="#fff3c0" d="M31 1v12h17z"/><path fill="#ff8055" d="M25 1v10H14z"/></svg>`
const rock = `<svg viewBox="0 0 50 30" aria-hidden="true"><path fill="#122335" stroke="#92ccd5" stroke-width="1.5" d="M2 26l8-14 8 4 9-14 9 8 4 8 3-1 5 9z"/><path fill="#8399a7" d="M7 21l4-7 4 3-5 2zm12-2L27 5l6 6-6-1-4 7z"/></svg>`
function river(g: Game) {
  const run = g.s.skiff!,
    hidden = g.has('port-hide'),
    x = passage(run, hidden)!
  const rows = []
  for (let y = shoals.length; y >= 0; y--) {
    const active = y === x.row + 1
    rows.push(
      `<div class="kn-row ${active ? 'active' : ''}">${lanes
        .map((_, i) => {
          const skiff = y === x.row && x.lane === i
          const danger = y > x.row && shoals[y - 1].includes(bank(i, hidden))
          return `<div class="${active && i === x.beam ? 'beam' : ''} ${skiff ? (run.moves && !run.moves.endsWith('W') ? 'skiff moved' : 'skiff') : ''}">${skiff ? boat : danger ? rock : '<i></i>'}</div>`
        })
        .join('')}</div>`,
    )
  }
  // The last move can wreck the skiff at home. There is no seventh row to chart.
  const rocks = lanes.filter((_, i) => shoals[x.row]?.includes(bank(i, hidden))).join(' and ')
  const legend = `<div class="kn-stock"><span>Oil ${x.oil}</span><span>Hull ${x.hull}</span><span>Row ${x.row} / 6</span></div>`
  const status = x.failed
    ? x.hull
      ? 'The lantern went dark.'
      : 'The skiff turned back for repairs.'
    : `Boat ${lanes[x.lane]}. Rocks ${rocks}. Beam ${lanes[x.beam]}.`
  return (
    legend +
    `<div class="kn-river" aria-hidden="true" style="--drift:${(x.from - x.lane) * 100}%">${rows.join('')}</div>
    <div class="kn-report" role="status">${x.hit ? 'Hull hit! ' : ''}${status}</div>
    <div class="kn-keys">${
      x.failed
        ? key('launch', 'Retry crossing')
        : key('left', '← Left', !x.lane) +
          key('ahead', '↑ Ahead') +
          key('right', 'Right →', x.lane === 2) +
          key('wait', 'Wait')
    }</div>
    <details><summary>How to guide the skiff</summary><p>Travel up six rows. Move one lane sideways as you advance, go straight, or wait for the beam to move. Each order uses one oil. Only the outlined row matters this turn. Rocks or light cost one hull. Waiting is safe. You can close this chart and resume at the pier.</p></details>`
  )
}
type Show = (title: string, body: string, foot: string, category: string) => void
export function knockPanel(g: Game, show: Show) {
  const k = g.knock,
    task = errand(g),
    list = memories(g)
  const scene = (title: string, body: string, buttons = back, cap = 'The Fourth Knock') =>
    show(title, body, buttons, cap)
  if (k.screen === 'memory') {
    const m = list[k.memory]
    return scene(
      m.name,
      picture(m.art, m.goal) +
        '<p class="quote">' +
        m.text +
        '</p>' +
        (m.aid ? '<b>Crossing supplies · ' + m.aid + '</b>' : ''),
      back,
      'Memories of the river',
    )
  }
  if (k.screen === 'ending') return scene('Room for one more', conclusion(g), back)
  if (k.screen === 'latch')
    return scene(
      'The answering knock',
      signal('..-.') +
        '<p>Bram strikes the fourth beat. “When you hear him, you answer. Count the blankets afterwards.” He hangs a lamp at the door and puts two tonics in your pack. Across the bridge a wolf worries at a strip of red wool.</p>',
    )
  if (k.screen === 'proof')
    return scene(
      'Salt in the grain',
      picture('coast', 'A mark on the wood') +
        '<p>“He left us a place to answer.” Elin rubs charcoal over the back. A folded paper boat appears in black. “I know this mark. They take you aboard without asking your name.”</p>',
    )
  if (k.screen === 'arrival')
    return scene(
      'A skiff at the bank',
      signal('..-') +
        '<p>A small figure lifts the hook. The lantern goes still. For the first time Bram lets you answer. Meet the family at the fire.</p>',
      key('follow', 'Walk to the fire') + back,
    )
  if (k.screen === 'scene' && task) {
    const note = `<p role="status">${k.message}</p>`
    if (task.id === 'lodge')
      return scene(
        'The sticking door',
        picture('camp', 'Bram · At the lodge') +
          '<p>“My son Finn lost his voice the first winter. When the watch sent families away for having no papers, he took them in his skiff. Here’s how he called to us.”</p><b>Two short taps, then one long scrape. Leave a space for the reply.</b>' +
          signal(k.pattern) +
          note,
        key('short', 'Short tap') + key('long', 'Long scrape') + back,
      )
    if (task.id === 'rescued')
      return scene(
        'The reply',
        picture('woods', 'Elin · Three messages') +
          '<p>“The king’s seal looks perfect. The crystal sings Finn’s song, down to the cough. This plank has two dents, one groove and a blank space.”</p><b>Which one is waiting for an answer?</b>' +
          note,
        key('seal', 'Royal seal') + key('song', 'Crystal') + key('wood', 'Scored wood'),
      )
    if (task.id === 'pier') {
      const kit = supplies(g.s)
      return g.s.skiff
        ? scene(
            g.has('port-guide') ? 'The public channel' : 'The hidden inlet',
            river(g),
            back,
            'The fourth crossing',
          )
        : scene(
            'The river mouth',
            picture('finn', 'Perrin · Beyond the boom') +
              `<p>“That red cuff! It’s the boy who pulled me out. The watch is calling him onto the rocks with borrowed voices. He can see you. Show him where it’s safe to go.”</p><p>Light the next lane to guide Finn six rows home. Dodge rocks and the moving beam. Wait to let it pass. Every turn costs oil.</p><b>${kit.oil} oil · ${kit.hull} hull</b>`,
            key('launch', 'Raise the lantern') + back,
          )
    }
    if (!g.has('finn-answer'))
      return scene(
        'The fourth knock',
        picture('finn', 'Briar Glen · The bank') +
          signal('..-') +
          '<p>Two taps, one long scrape. Bram passes you the hammer. Everyone on the bank is listening.</p>',
        key('answer', 'Knock once'),
      )
    return scene(
      'The door opens',
      `<p>Finn pushes the door with his shoulder. He carries a sleeping woman, a child fastened to his coat with red wool.</p>
      <p>“I cut an inch off the bottom,” Bram says. “Did it help?”<br>“You might have made it wider.”</p>
      <p>Finn sings the line from the cedar, changes the last word to “turnip” and coughs in the wrong place. Elin laughs so hard she has to sit down.</p>
      <p>${g.s.ending === 'ring' ? 'Your father takes the watch while you eat.' : 'Your father brings the last bucket from the river and washes the dishes.'} ${g.has('port-guide') ? 'Neighbors arrive with blankets.' : 'Mina passes blankets through an unmarked door.'}</p>
      <b>Choose once. A table gives +1 tonic per rest. A ferry gives +1 repair per great fleet battle.</b>`,
      key('table', 'Keep the table') + key('ferry', 'Run the ferry'),
    )
  }
  const here = g.s.zone === 'camp'
  const intro = ending(g)
    ? conclusion(g)
    : `<p>${guide(g)} ${task && !here ? 'Return to Briar Glen to continue.' : ''}</p>`
  const index = list
    .map(
      (m, i) =>
        `<button data-act="knock-read-${i}" ${m.ready ? '' : 'disabled'}><strong>${m.ready ? '✓ ' : ''}${m.name}</strong><small>${m.goal}${m.aid ? ' · ' + m.aid : ''}</small></button>`,
    )
    .join('')
  const first = task && here ? key('follow', task.label) : ''
  return scene(
    'The Fourth Knock',
    intro +
      first +
      `<h3>River memories · ${list.filter((m) => m.ready).length}/8</h3><div class="kn-list">${index}</div>`,
    '<button class="action" data-act="journal">Quest journal</button><button class="action" data-act="back">Close</button>',
    'Briar Glen · Finn’s story',
  )
}
