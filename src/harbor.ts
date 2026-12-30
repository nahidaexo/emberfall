import { ferryDone, ferryLog, nextFerry, signal } from './ferry.ts'
import { lighthouseLog, seaChart } from './archipelago.ts'
import { outer, ports, settledPort } from './ports.ts'
import type { Game } from './game.ts'
import { access, armySize, islands, seaModes, type Naval } from './sea.ts'
import { beginRun } from './expedition.ts'
import { journal } from './conquest.ts'
import { medallion } from './ageUi.ts'
import { asset } from './assets.ts'

const parts = ['hull', 'guns', 'escorts'] as const
const price = (rank: number) => [35, 70, 120][rank]
const actions = ['broadside', 'nav-pulse', 'nav-dodge', 'nav-drink', 'nav-order', 'nav-zoom', 'nav-harbor']
const labels = ['Volley', 'Mortar', 'Ram', 'Repair', 'Orders', 'Zoom', 'Fleet']
const keys = ['Space', 'Q', 'Shift', 'F', 'T', 'Y', 'F2']
export const helm = `<div id="navhud"><button class="frame" id="nav-extra" hidden></button><div id="sea-info" class="frame"><strong></strong><div></div><meter min="0" max="1" aria-label="Hull"></meter><small></small></div>
<div id="helms">${actions.map((id, i) => `<button class="frame" data-act="${id}">${labels[i]}<small>${keys[i]}</small></button>`).join('')}</div></div>`
export function updateHelm(n: Naval) {
  const info = document.getElementById('sea-info')!
  const extra = document.getElementById('nav-extra')! as HTMLButtonElement
  extra.hidden = !n.grandFleet && !n.passage
  const prompt = n.grandFleet
    ? n.salvo > 0
      ? 'Broadside · ' + Math.ceil(n.salvo) + 's'
      : 'Broadside · V'
    : n.dock
      ? 'Dock · ' + n.dock.name
      : 'Set course'
  if (extra.textContent !== prompt) extra.textContent = prompt
  extra.dataset.act = n.grandFleet ? 'nav-rally' : n.dock ? 'nav-interact' : 'nav-harbor'
  extra.disabled = n.grandFleet && n.salvo > 0
  const set = (el: Element, text: string) => {
    if (el.textContent !== text) el.textContent = text
  }
  const b = n.hero
  set(info.children[0], n.title + '   ·   ' + b.hp + ' / ' + b.max + ' hull')
  set(info.children[1], n.objective)
  ;(info.children[2] as HTMLMeterElement).value = b.hp / b.max
  const compass = ['→', '↘', '↓', '↙', '←', '↖', '↑', '↗'][(Math.round((n.wind * 4) / Math.PI) + 8) % 8]
  set(
    info.children[3],
    `Wind ${compass}  ·  ${n.foe.length} hostile${n.foe.length === 1 ? '' : 's'}${n.merchant ? '  ·  Cargo ' + Math.min(100, Math.floor((n.merchant.x - 480) / 22.7)) + '%' : (n.grandFleet && n.index === 0) || (!n.grandFleet && n.index === 2) ? '  ·  Wave ' + n.wave + '/2' : ''}`,
  )
  const buttons = document.querySelectorAll('#helms small')
  ;[b.cd, n.mortar, n.boostCd].forEach((cd, i) => set(buttons[i], cd > 0 ? Math.ceil(cd) + 's' : keys[i]))
  set(buttons[3], 'F × ' + n.repairs)
  set(buttons[4], ['Hunt', 'Focus', 'Guard'][n.order])
}

export function harborAction(g: Game, id: string) {
  if (g.page !== 'harbor') return
  const s = g.s.conquest.sea,
    i = s.selected
  if (g.grand?.naval) {
    if (id === 'sea-leave') {
      g.grand.leave()
      g.open('harbor')
    }
    return
  }
  if (g.battle || g.grand) return
  const [, verb, value] = id.split('-')
  const j = Number(value)
  if (verb === 'ferry' && !g.s.wave && nextFerry(g.s.flags)) {
    beginRun(g, 'passage', 'stormhaven')
    ;(g as Game).grand?.naval?.chart(signal)
    return
  }
  if (verb === 'home' && s.terms[3] && !g.s.wave) {
    if (!g.has('song-home')) {
      g.flag('song-home')
      journal(g.s, 'Rowan brought the last verse home to Briar Glen.')
    }
    g.travel('camp')
    g.open('homecoming')
    return
  }
  if (verb === 'select' && islands[j]) {
    s.selected = j
    s.dispatch = ''
  }
  if (verb === 'run' && seaModes[j]) beginRun(g, seaModes[j], islands[i].shore, String(i))
  if (verb === 'part' && parts[j]) {
    const part = parts[j],
      rank = s[part]
    if (rank >= 3 || g.s.bag.gold < price(rank)) return
    g.s.bag.gold -= price(rank)
    s[part]++
    g.sound('reward')
  }
  if ((verb === 'annex' || verb === 'charter') && s.chapter[i] === 3 && !s.terms[i] && access(s, i)) {
    s.terms[i] = verb
    s.dispatch = islands[i].name + (verb === 'annex' ? ' joined the Crown' : ' signed the Free Charter')
    journal(g.s, s.dispatch)
    g.sound('reward')
  }
}

export function homecoming(g: Game) {
  const s = g.s.conquest.sea
  const crown = s.terms.filter((t) => t === 'annex').length
  const last =
    s.terms[3] === 'charter'
      ? 'Mara gives the Pearl to the ferrymen. Each crossing costs a song.'
      : 'You set the Pearl above the harbor gate. At sunset it calls every ship by name.'
  const epilogue =
    crown === 2
      ? 'The tide divides the harbor neatly in two. The children jump across the line until the tide takes it.'
      : crown > 2
        ? 'You order a choir for the royal docks. The sailors sing the right notes. Mara misses the wrong ones.'
        : 'Four bells answer from four islands. Each keeps its own time. For one breath every morning they agree.'
  return (
    last +
    ' ' +
    epilogue +
    ' ' +
    (g.s.ending === 'break'
      ? 'At home, a shard of brass in your father’s pocket starts to hum.'
      : g.s.ending === 'ring'
        ? 'On the longest night of your vigil, the whole harbor sings you home.'
        : 'Somewhere in the Sunken Keep, a man remembers a lullaby.')
  )
}
export function hearthSong(g: Game) {
  const welcome =
    g.s.ending === 'ring'
      ? 'Your father climbs the steps with a lantern. For the first time in your vigil he takes the night watch and sends you down to the fire.'
      : g.s.ending === 'break'
        ? 'Your father is passing buckets from the river. He stops when he sees Mara coming up the bank with a fiddle.'
        : g.s.boon
          ? 'Elin hears you humming by the fire. “I heard the Keeper sing that through the crystal,” she says.'
          : 'Bram stops working when he hears you humming. “I knew a man who used to sing that to a baby on these very steps.”'
  const answer = g.s.ending
    ? 'Your father sings the first verse. You miss the high note, the same one you always missed as a child. He laughs and misses it with you.'
    : 'You sing the last line toward the Keep. From behind the walls, a man whistles the first.'
  return (
    welcome +
    ' ' +
    answer +
    ' At dawn Mara crosses the last name off her list of missing sailors. She folds the paper into a boat and lets it go.'
  )
}
export function prologue(g: Game) {
  const past = g.s.conquest.ending
  const lead =
    past === 'pact'
      ? 'On their one night ashore, the dead left Mara a chart.'
      : past === 'conquer'
        ? 'A sailor paid Mara with a coin bearing your face. On the back the prison door stood open.'
        : past === 'unite'
          ? 'The boy at the round table saved Mara a loaf. A chart was baked into its crust.'
          : g.has('tempest')
            ? 'Mara followed the drowned fleet east from Stormhaven.'
            : 'Captain Mara brings a waterlogged chart from Stormhaven.'
  const bell =
    g.s.ending === 'ring'
      ? 'Keeper, last night the sea rang back.'
      : g.s.ending === 'break'
        ? 'You broke the Bell, Rowan. Its echo still travels.'
        : 'Rowan, I heard the Hollow Bell nine fathoms down.'
  return (
    lead +
    ' “' +
    bell +
    ' The drowned are trying to sing us home. Find the Shell, the Pinion and the Lantern.”'
  )
}
type Button = (id: string, name: string, disabled?: boolean) => string
const guide =
  'Steer with WASD or drag. Tap the sea to sail, or a ship to focus fire. Hold Space or Volley to keep firing. Q fires a long-range mortar. Shift rams, F repairs. Collect floating chests for hull. T orders escorts to hunt, focus fire or guard you. Y changes zoom.'
export function harborPanel(
  g: Game,
  show: (title: string, body: string, foot: string, category: string) => void,
  button: Button,
) {
  const s = g.s.conquest.sea,
    i = s.selected,
    k = islands[i],
    n = s.chapter[i],
    term = s.terms[i]
  const sea = g.grand?.naval
  const resume = () => button('back', 'Resume') + button('controls', 'Settings & controls')
  if (sea?.passage && sea.aboard && sea.ferry)
    return show(
      'The Night Ferry',
      ferryLog(g.s.flags, button('course-' + signal, 'Set course for ' + sea.ferry.home.name), true),
      resume() + button('sea-leave', 'Withdraw'),
      'Passage · ' + sea.ferry.name + ' aboard',
    )
  if (sea?.passage)
    return show(
      'The Open Sea',
      `<p>Choose a heading. Steer with WASD or drag. When you reach the lights, tap Dock or press E to go ashore.</p>${ferryLog(g.s.flags, button('course-' + signal, 'Follow the lantern'))}${seaChart(g, true)}<p>Raise Nacreon through the first three treaties. Find Halcyon by bringing the song home and settling the three eastern ports.</p>`,
      resume() + button('course-8', 'Briar Glen') + button('sea-leave', 'Withdraw'),
      'Sea chart',
    )
  if (sea?.grandFleet)
    return show(
      sea.title,
      `<p>${outer[sea.index].message}</p><b>${sea.objective}</b><p>V orders a coordinated broadside every eleven seconds. ${guide}</p>`,
      resume() + button('sea-leave', 'Withdraw'),
      'The Last Lighthouse',
    )
  if (sea)
    return show(
      k.missions[0],
      `<p>${k.tale[0]}</p><b>${sea.objective}</b><p>${guide}</p><p>Autosaves restart this battle.</p>`,
      resume() + button('sea-leave', 'Withdraw'),
      k.name + ' · Fleet orders',
    )
  const locked = !access(s, i)
  const tabs = islands
    .map(
      (a, j) =>
        `<button data-act="sea-select-${j}" aria-pressed="${j === i}" style="--tint:${a.color}">${medallion('armada', [2, 9, 7, 6][j])}<span>${a.name}<small>${!access(s, j) ? 'Sealed' : s.terms[j] === 'annex' ? 'Crown' : s.terms[j] ? 'Charter' : s.chapter[j] + ' / 3'}</small></span></button>`,
    )
    .join('')
  const title = locked
    ? 'The hidden island'
    : term && i === 3
      ? 'Row home'
      : n === 3
        ? k.relic
        : k.missions[n]
  const iron = s.terms.slice(0, 3).filter((t) => t === 'annex').length
  const aid = `${3 - iron} free cutters · +${4 * iron} gun damage · ${(3 - iron) * 1.5}s protection and −${iron * 7}% guardian health in the Ninth Sound`
  const story = locked
    ? 'Settle the first three islands to open the passage. Their relics hold the tune, the words and the names of the drowned.'
    : n < 3
      ? k.tale[n]
      : term && i === 3
        ? homecoming(g)
        : k.after
  const detail = locked
    ? 'Nacreon awaits'
    : n === 0
      ? k.objective
      : n === 1
        ? armySize(i) * 2 + ' combatants · V rallies and calls naval fire · T changes formation'
        : n === 2
          ? k.dungeon + ' · Follow the objective to solve each lock'
          : k.perk
  const remaining = s.terms.findIndex((t) => !t)
  const next = locked
    ? ''
    : n < 3
      ? button('sea-run-' + n, ['Set sail', 'Lead the landing', 'Enter ' + k.dungeon][n], !!g.s.wave)
      : !term
        ? button('sea-annex', 'Annex · 18 gold / day') +
          button('sea-charter', 'Charter · 6 wood, 3 stone, 1 potion / day')
        : remaining >= 0
          ? button('sea-select-' + remaining, 'Chart a course for ' + islands[remaining].name)
          : button(
              'sea-home',
              g.has('song-home') ? 'Revisit the epilogue' : 'Take the song home to Briar Glen',
              !!g.s.wave,
            )
  const replay = k.missions
    .slice(0, n)
    .map((name, j) => button('sea-run-' + j, name))
    .join('')
  const fleet = parts
    .map((key, j) =>
      button(
        'sea-part-' + j,
        ['Hull +60', 'Guns +4', 'Escort +1'][j] +
          ' · ' +
          (s[key] === 3 ? 'Max' : price(s[key]) + 'g') +
          ' (' +
          s[key] +
          '/3)',
        s[key] === 3 || g.s.bag.gold < price(s[key]),
      ),
    )
    .join('')
  const lore =
    n === 3 && !term
      ? 'Choose permanent terms.' +
        (i < 3
          ? ' At Nacreon, annexation supplies iron for your guns and weakens Pelagos. A charter brings a cutter and extra protection.'
          : ' The last treaty decides who keeps the Pearl.')
      : i === 3 && !locked
        ? aid
        : n === 0 && !locked
          ? 'Tap a ship to fire. Space volleys · Q mortar · Shift ram · F repair · T escorts'
          : ''
  show(
    'The Open Sea',
    `<div class="ports">
 <div class="chart-title"><strong>The Last Lighthouse · ${ports.slice(4).filter((p) => settledPort(g.s.flags, p)).length}/4</strong>${button('ocean', 'Cast off', !!g.s.wave)}</div>
 ${ferryLog(g.s.flags, button('sea-ferry', 'Follow the lantern', !!g.s.wave))}
 ${ferryDone(g.s.flags) && !g.s.wave ? button('knock-book','The Fourth Knock · Finn’s story') : ''}
 ${seaChart(g)}
 ${lighthouseLog(g)}
 <details class="tide-log" open><summary>Tides of Dominion · ${s.chapter.reduce((a, b) => a + b, 0)} / 12 missions</summary><nav>${tabs}</nav>
 ${s.dispatch ? '<strong class="dispatch">' + s.dispatch + '</strong>' : ''}
 <article style="background-image:linear-gradient(90deg,#05182ff5 20%,#062046bb 72%,#03152518),url('${asset('/art/tides.webp')}')">
 <div><small>${k.name} · ${k.queen}</small><h3>${title}</h3><p>${story}</p><b>${detail}</b></div>
 ${n < 2 ? medallion('armada', n === 0 ? 0 : 11) : medallion('seaLords', i * 4 + 2)}</article>
 ${lore ? '<p>' + lore + '</p>' : ''}
 ${g.s.wave ? '<p>Finish your trial to sail.</p>' : ''}
 <div class="port-actions">${next}</div>
 <details ${!s.chapter.some(Boolean) ? 'open' : ''}><summary>Mara’s log · The hollow sea</summary><p>${prologue(g)}</p>${islands
   .map(
     (isle, j) =>
       isle.missions
         .slice(0, s.chapter[j])
         .map((quest, stage) => '<p><b>' + isle.name + ' · ' + quest + '</b> ' + isle.tale[stage] + '</p>')
         .join('') + (s.chapter[j] === 3 ? '<p><b>' + isle.relic + '</b> · ' + isle.after + '</p>' : ''),
   )
   .join('')}</details>
 </details><details open><summary>Shipyard · ${g.s.bag.gold} gold</summary><div class="port-actions">${fleet}</div></details>
 ${replay ? '<details><summary>Replay victories</summary><div class="port-actions">' + replay + '</div></details>' : ''}
 <details><summary>Sailing controls</summary><p>${guide}</p></details></div>`,
    '',
    'Harbor · ' + ports.filter((z) => g.s.realm.visited.includes(z)).length + ' / 8 shores discovered',
  )
}
