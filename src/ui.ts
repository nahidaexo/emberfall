import { knockPanel, picture as storyPicture } from './knockView.ts'
import { seaChart, watersAction, islandPanel } from './archipelago.ts'
import { isPort } from './ports.ts'
import { Anchor } from 'lucide'
import { hearthSong, harborPanel, harborAction, helm, updateHelm } from './harbor.ts'
import { courts } from './sun.ts'
import { crowns, isCrown } from './world.ts'
import { council } from './council.ts'
import { warAction } from './campaign.ts'
import { Shield, Swords, Flag, Users } from 'lucide'
import { asset } from './assets.ts'
import {
  createElement,
  Settings,
  Sun,
  Moon,
  Pause,
  X,
  Volume2,
  VolumeX,
  ChevronRight,
  Footprints,
  Heart,
  Zap,
  Check,
  type IconNode,
} from 'lucide'
import {
  chart,
  descriptions,
  locked,
  travelRule,
  price,
  sites,
  prerequisite,
  trade,
  yields,
  population,
  regionalAction,
} from './realm.ts'
import { audience, chronicles } from './chronicle.ts'
import { district, spots, relations, type Zone, type Item } from './world.ts'
import { isBoss } from './encounters.ts'
import { agePage, ageAction, agePanel, medallion } from './ageUi.ts'
import { isKingdomZone, kingdomZones } from './world.ts'
import { weapon } from './armory.ts'
import { beasts, Game, type Page } from './game.ts'
import { areas, buildings, plans, items, labels, itemArt, clamp, type Cost, type Building } from './world.ts'
import { View } from './render.ts'

export const element = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
const icon = (i: IconNode, n = 20) => createElement(i, { width: n, height: n, 'stroke-width': 2.3 }).outerHTML
const art = (id: number, size = 36) =>
  `<i aria-hidden="true" class="art" style="--x:${id % 4};--y:${Math.floor(id / 4)};--s:${size}px"></i>`
const button = (id: string, name: string, contents: string, cls = '') =>
  `<button class="${cls}" aria-label="${name}" data-act="${id}" data-tip="${name}">${contents}</button>`
const action = (id: string, name: string, disabled = false, cls = '') =>
  `<button class="action ${cls}" data-act="${id}" ${disabled ? 'disabled' : ''}>${name}</button>`
const key = (k: string) => `<kbd>${k}</kbd>`
const pad = (n: number) => String(n).padStart(2, '0')
const picture = (sheet: 'kingdom' | 'people', i: number) => {
  const cols = sheet === 'kingdom' ? 3 : 4
  return `<i class="illustration ${sheet}" style="--cols:${cols};--ix:${i % cols};--iy:${Math.floor(i / cols)}"></i>`
}
const portrait = (n: number) =>
  n >= 120
    ? medallion('royals', n - 120)
    : n >= 100
      ? `<i class="marshal" style="background-image:url('${asset('/art/envoys.webp')}');background-position:${((n - 100) * 100) / 3}% 0"></i>`
      : n >= 50
        ? picture('people', n - 50)
        : `<i class="portrait p${n}"></i>`
function slots(entries: [string, string, string, number][]) {
  return entries
    .map(([id, name, k, n]) =>
      button(id, name + ' [' + k + ']', art(n, 52) + key(k) + `<b id="${id}-count"></b>`, 'slot'),
    )
    .join('')
}
const instruction = `<div class="keylist">
 <span>Move</span><b>WASD · arrows · click</b>
 <span>Talk, gather, travel</span><b>E · click object</b>
 <span>Attack</span><b>Hold Space · click enemy</b>
 <span>Weapons</span><b>1–9 · 0 · minus</b>
 <span>Conquest / mount</span><b>N / H</b>
 <span>Heavy / ultimate</span><b>X / O</b>
 <span>Block / leap</span><b>U / L</b>
 <span>Tactical view</span><b>Y</b>
 <span>Dodge / sprint</span><b>Shift / hold R</b>
 <span>Frost nova / tonic</span><b>Q / F</b>
 <span>Parry / War council</span><b>Z / C</b>
 <span>Change orders / rally</span><b>T / V</b>
 <span>Pack / build</span><b>I / B</b>
 <span>Journal / map</span><b>J / M</b>
 <span>World atlas / kingdom</span><b>G / K</b>
 <span>Pause / back</span><b>Esc</b>
</div><p>Tap the quest to follow it. On touchscreens, drag to move and tap enemies to keep attacking. A third hit in quick succession triggers a finisher. Dodge just before a red circle fills to recover the stamina cost and ready an instant finisher. Parry just before impact to reflect a bolt or block a blow, recover stamina and prime a finisher.</p>`

export class UI {
  selection?: Zone
  g: Game
  view: View
  dialog = element<HTMLDialogElement>('dialog')
  muted = false
  saved = true
  lastPage: Page | null = null
  lastStamp = ''
  lastMap = -1
  constructor(g: Game, v: View) {
    this.g = g
    this.view = v
    element('hud').innerHTML = `
    <button data-act="pack" aria-label="Rowan’s character sheet" id="stats" class="frame">
      <div id="hero">${portrait(0)}</div>
      <div id="values">
        <div id="playername">Rowan <small id="lv"></small></div>
        <div class="meter health"><i id="life"></i>${icon(Heart, 15)}<span id="hp"></span></div>
        <div class="meter energy"><i id="stamina"></i>${icon(Zap, 15)}<span id="sp"></span></div>
        <div id="exp"><i></i></div>
      </div>
    </button>
    <button id="quest" data-act="track" data-tip="Follow objective" aria-label="Follow objective"></button>
    <div id="boss" class="frame" hidden></div><div id="location"><div class="frame" id="clock"></div><div id="region"></div></div>
    <div id="tools">
      <button id="resources" class="frame" data-act="pack" aria-label="Supplies">
        ${(['wood', 'stone', 'gold'] as const).map((k) => `<span>${art(itemArt[k], 34)}<b id="${k}"></b></span>`).join('')}
      </button>
      ${button('controls', 'Settings & controls', icon(Settings, 23), 'frame square')}
      ${button('pause', 'Pause [Esc]', icon(Pause, 23), 'frame square')}
    </div>
    ${helm}<div id="realmnav">${button('harbor', 'Harbor [F2]', icon(Anchor, 22) + '<span>Harbor</span>', 'frame')}${button('council', 'War council [C]', icon(Swords, 22) + '<span>War council</span>', 'frame')}${button('atlas', 'World atlas [G]', art(9, 31) + '<span>Atlas</span>', 'frame')}${button('kingdom', 'Kingdom [K]', picture('kingdom', 5) + '<span>Kingdom</span>', 'frame')}${button('conquest', 'Conquest [N]', art(7, 31) + '<span>Conquest</span>', 'frame')}</div>
    <div id="arts"><button data-act="arts" class="frame" id="art-toggle">Skills</button><div hidden id="moves">${[
      ['heavy', 'Spin · X'],
      ['jump', 'Leap · L'],
      ['block', 'Block · U'],
      ['ultimate', 'Ultimate · O'],
      ['mount', 'Mount · H'],
      ['armory', 'Armory'],
      ['conquest', 'Orders'],
    ]
      .map(([id, label]) => button(id, label, label, 'frame'))
      .join('')}</div></div>
    <div id="command" hidden>
      ${button('council', 'Field orders [C]', icon(Users, 19) + '<b id="army-total"></b>', 'frame')}
      ${button('order', 'Cycle orders [T]', icon(Flag, 18) + '<b id="stance"></b>', 'frame')}
      ${button('rally', 'Rally [V]', icon(Heart, 18) + '<b id="rally-label"></b>', 'frame')}
    </div>
    <div id="books">${slots([
      ['pack', 'Backpack', 'I', 8],
      ['build', 'Build', 'B', 10],
      ['journal', 'Quest journal', 'J', 11],
      ['map', 'Map', 'M', 9],
    ])}</div>
    <div id="belt" class="frame">${slots([
      ['weapon0', 'Longsword · Quick combo', '1', 0],
      ['weapon1', 'Axe · Heavy stagger', '2', 1],
      ['weapon2', 'Bow · Ranged volley', '3', 2],
      ['pulse', 'Frost nova · 35 stamina', 'Q', 12],
      ['drink', 'Tonic · Heal 55 HP', 'F', 3],
    ])}${button('parry', 'Parry [Z] · 15 stamina', key('Z') + icon(Shield, 32) + '<b id="parry-count"></b>', 'slot parry')}</div>
    <div id="touch">${button('dodge', 'Dodge [Shift]', icon(Footprints, 24), 'round')}${button('attack', 'Attack [Space]', art(0, 41), 'round')}</div>
    <button class="frame" data-act="interact" id="use" hidden></button>
    <button data-act="map" id="radar" aria-label="Open map" data-tip="Map [M]"><canvas width="280" height="280" id="minimap"></canvas><span>N</span></button>`
    this.dialog.addEventListener('cancel', (e) => {
      e.preventDefault()
      this.back()
    })
    document.addEventListener('pointerover', (e) => {
      const el = (e.target as Element).closest<HTMLElement>('[data-tip]'),
        tip = element('tooltip')
      if (!el || e.pointerType === 'touch' || this.g.page) {
        tip.hidden = true
        return
      }
      tip.innerText = el.dataset.tip!
      tip.hidden = false
      const box = el.getBoundingClientRect()
      tip.style.left =
        clamp(box.left + box.width / 2 - tip.offsetWidth / 2, 7, innerWidth - 7 - tip.offsetWidth) + 'px'
      tip.style.top = (box.top < 70 ? box.bottom + 12 : box.top - tip.offsetHeight - 11) + 'px'
    })
    document.addEventListener('pointerout', () => {
      element('tooltip').hidden = true
    })
  }
  back() {
    const g = this.g
    if (g.page === 'fallen' || g.page === 'victory') return
    g.open(g.page === 'reset' ? 'pause' : g.page ? null : 'pause')
  }
  update() {
    const { g } = this,
      { s } = g
    if (g.page !== this.lastPage) this.panel()
    if (g.page) {
      element('tooltip').hidden = true
      return
    }
    const sea = g.grand?.naval
    element('hud').classList.toggle('sailing', !!sea)
    if (sea) {
      updateHelm(sea)
      element('message').hidden = g.noticeTime <= 0
      element('message').textContent = g.notice
      return
    }
    const near = g.near(),
      goal = g.objective
    const boss = g.foes.find(isBoss)
    const b = g.battle
    const stamp = [
      g.grand?.title,
      g.grand?.delve ? goal.join() : null,
      g.grand?.army?.count.join(),
      Math.ceil(g.grand?.army?.rallyCd ?? 0),
      s.conquest.command.join(),
      g.mounted,
      Math.ceil(g.ultCd),
      b?.id,
      b?.order,
      b?.armyAlive.length,
      b?.grand ? g.foes.length : 0,
      Math.ceil(b?.rallyCd ?? 0),
      Math.ceil(b?.cycle ?? 0),
      Math.ceil(g.parryCd),
      g.parryTime > 0,
      boss?.hp,
      s.hp,
      s.zone,
      s.xp,
      g.level,
      Math.round(g.energy),
      Math.floor(s.minutes),
      g.weapon,
      ...Object.values(s.bag),
      goal.join(),
      near?.id,
      g.has('south'),
      g.has('eastSeal'),
      Math.ceil(g.pulseCd),
      s.conquest.threat,
      g.notice,
      g.noticeTime > 0,
    ].join('|')
    if (g.time - this.lastMap > 0.1 || g.time < this.lastMap) {
      this.view.map(element('minimap'), true)
      this.lastMap = g.time
    }
    if (stamp === this.lastStamp) return
    this.lastStamp = stamp
    const army = g.grand?.army
    element('realmnav').hidden = !!b || !!army
    element('realmnav').classList.toggle('expedition', !!g.grand)
    element('command').hidden = !b && !army
    element('resources').hidden = !!b || !!army
    element('art-toggle').innerText = g.weapon >= 3 ? weapon(g.weapon).className + ' +' : 'Skills +'
    const mount = element('moves').querySelector('button[data-act=mount]')!
    mount.textContent = g.mounted ? 'Dismount · H' : 'Mount · H'
    element('moves').querySelector('button[data-act=ultimate]')!.textContent =
      g.ultCd > 0 ? 'Ultimate ' + Math.ceil(g.ultCd) + 's' : 'Ultimate · O'
    if (army) {
      element('army-total').textContent = army.count.join(' / ')
      element('stance').textContent = s.conquest.command.every((o) => o === s.conquest.command[0])
        ? s.conquest.command[0]
        : 'Split'
      element('rally-label').textContent = army.rallyCd > 0 ? Math.ceil(army.rallyCd) + 's' : 'Rally'
    }
    if (b) {
      element('army-total').textContent = b.armyAlive.length + '/' + b.army.length
      element('stance').textContent = b.orderLabel
      element('rally-label').textContent = b.rallyCd > 0 ? Math.ceil(b.rallyCd) + 's' : 'Rally'
    }
    element('location').hidden = !!boss
    element('boss').hidden = !boss
    if (boss)
      element('boss').innerHTML =
        `<strong>${boss.id === 'ruler' ? g.grand?.goal[1].replace(/^Defeat /, '') : beasts[boss.kind].name}</strong><span>${Math.ceil((100 * boss.hp) / boss.max)}%</span><div class="meter health"><i style="width:${(boss.hp / boss.max) * 100}%"></i></div>`

    element('lv').textContent = 'Lv. ' + g.level
    element('life').style.width = (s.hp / g.maxHp) * 100 + '%'
    element('stamina').style.width = g.energy + '%'
    element('exp').firstElementChild!.setAttribute('style', 'width:' + (s.xp % 100) + '%')
    element('hp').textContent = s.hp + ' / ' + g.maxHp
    element('sp').textContent = Math.round(g.energy) + ' / 100'
    for (const id of ['wood', 'stone', 'gold'] as const) element(id).textContent = String(s.bag[id])
    const q = element('quest')
    let details = ''
    if (!g.grand && g.has('bram') && !g.has('lodge'))
      details = `<small>${art(4, 23)} ${s.bag.wood}/6 ${art(5, 23)} ${s.bag.stone}/4</small>`
    if (s.conquest.threat && !g.grand && !g.battle)
      details =
        '<small>⚔ ' + areas[s.conquest.threat] + ' · Defend by dawn ' + s.conquest.deadline + ' [N]</small>'
    q.innerHTML = `<strong><i></i>${goal[0]}</strong><span>${goal[1]} ${icon(ChevronRight, 15)}</span>${details}`
    element('clock').innerHTML =
      `${icon(g.hour > 18 || g.hour < 6 ? Moon : Sun, 21)} Day ${g.day} <i></i> ${pad(Math.floor(g.hour))}:${pad(Math.floor(s.minutes % 60))}`
    element('region').textContent = g.location
    if (army) element('clock').textContent = 'Morale ' + Math.round(army.morale[0]) + '%'
    if (b)
      element('clock').textContent =
        b.grand && !b.bossPhase
          ? 'Imperial · ' + g.foes.length
          : b.id === 'abbey' && !b.bossPhase
            ? 'Flood · ' + Math.ceil(b.cycle) + 's'
            : b.siege && !b.bossPhase
              ? 'Towers · ' + b.captured + '/2'
              : b.bossPhase
                ? 'Guardian'
                : 'First wave'
    element('parry-count').textContent = g.parryCd > 0 ? String(Math.ceil(g.parryCd)) : ''
    element('parry-count').parentElement!.classList.toggle('cool', g.parryCd > 0)
    element('parry-count').parentElement!.classList.toggle('blocking', g.parryTime > 0)
    for (let i = 0; i < 3; i++)
      element('weapon' + i + '-count').parentElement!.classList.toggle('selected', i === g.weapon)
    element('drink-count').innerText = String(s.bag.potions)
    element('pulse-count').innerText = g.pulseCd > 0 ? String(Math.ceil(g.pulseCd)) : ''
    element('pulse-count').parentElement!.classList.toggle('cool', g.pulseCd > 0)
    const use = element('use')
    use.hidden = !near || !!b
    if (near) {
      const verb =
        near.kind === 'site'
          ? 'Manage '
          : near.kind === 'relic' || near.kind === 'letter'
            ? 'Collect '
            : near.kind === 'star'
              ? 'Light '
              : near.kind === 'finn' || near.kind === 'speaker' || (near.sprite >= 10 && near.sprite < 18)
                ? 'Talk to '
                : near.sprite >= 3 && near.sprite <= 5
                  ? 'Gather '
                  : near.kind === 'chest'
                    ? 'Open '
                    : near.sprite === 8 || near.kind === 'route'
                      ? 'Travel to '
                      : ''
      use.innerHTML = key('E') + verb + near.name
    }
    const msg = element('message')
    msg.hidden = g.noticeTime <= 0
    msg.textContent = g.notice
  }
  cost(price: Cost) {
    return `<div class="cost">${items
      .filter((k) => price[k])
      .map(
        (k) =>
          `<span class="${this.g.s.bag[k] < (price[k] ?? 0) ? 'low' : ''}">${art(itemArt[k], 26)} ${this.g.s.bag[k]}/${price[k]}</span>`,
      )
      .join('')}</div>`
  }
  card(n: number, title: string, desc: string, btn = '', cost?: Cost) {
    return `<article>${art(n, 52)}<div><strong>${title}</strong><p>${desc}</p>${cost ? this.cost(cost) : ''}</div>${btn}</article>`
  }
  panel() {
    const { g, dialog: d } = this,
      { s, page } = g
    d.classList.toggle('knock-book', page === 'knock')
    d.classList.toggle('kn-still', this.view.reduced)
    if (page !== 'atlas') this.selection = undefined
    d.classList.toggle(
      'wide',
      page === 'harbor' ||
        agePage(page) ||
        page === 'atlas' ||
        page === 'kingdom' ||
        (page === 'council' && !g.battle && s.zone === 'town' && g.has('muster')),
    )
    this.lastPage = page
    this.lastStamp = ''
    if (!page) {
      d.close()
      return
    }
    const show = (title: string, body: string, foot = '', category = 'Emberfall', npc = -1) => {
      d.innerHTML = `<header>${npc >= 0 ? portrait(npc) : ''}<div><small>${category}</small><h2 id="title">${title}</h2></div>
       ${page !== 'fallen' && page !== 'victory' ? button('back', 'Close', icon(X, 22), 'close') : ''}</header>
       <section>${body}</section>${foot ? `<footer>${foot}</footer>` : ''}`
      if (!d.open) d.showModal()
      d.scrollTop = 0
    }
    const go = (name = 'Continue', id = 'back') => action(id, name)
    const quote = (t: string) => `<p class="quote">“${t}”</p>`
    const supplies = `<div class="supplies">${items.map((k) => `<div>${art(itemArt[k], 42)}<b>${s.bag[k]}</b><small>${labels[k]}</small></div>`).join('')}</div>`
    if (page === 'knock') {
      knockPanel(g, show)
      return
    }
    if (page === 'island') {
      islandPanel(g, show, action)
      return
    }
    if (page === 'harbor') {
      harborPanel(g, show, action)
      return
    }
    if (agePage(page)) {
      agePanel(g, show, action)
      return
    }
    switch (page) {
      case 'council':
      case 'victory':
      case 'recruit':
      case 'routed':
      case 'brief':
        council(g, show, action, (c) => this.cost(c))
        break
      case 'atlas': {
        const selected = this.selection ?? s.zone
        const reason = travelRule(g, selected)
        const zones = Object.keys(areas) as Zone[]
        const routes = relations[s.zone]
          .filter((z) => !isPort(z))
          .map((z) => areas[z])
          .join(' · ')
        const pins = zones
          .filter((z) => !isPort(z))
          .filter((z) => !isCrown(z) && !isKingdomZone(z))
          .map((z) => {
            const [x, y] = chart[z]
            const state =
              z === s.zone ? 'here' : locked(g, z) ? 'sealed' : s.realm.visited.includes(z) ? 'visited' : ''
            return `<button style="left:${x}%;top:${y}%" class="pin ${state} ${selected === z ? 'picked' : ''}" aria-pressed="${selected === z}" data-act="pin-${z}"><i></i>${areas[z]}</button>`
          })
          .join('')
        const kingdoms = `<div class="royalroads">${[...crowns, ...kingdomZones].map((z) => `<button class="pin road ${selected === z ? 'picked' : ''} ${z === s.zone ? 'here' : g.has('pact-' + z) ? 'visited' : ''}" data-act="pin-${z}" aria-pressed="${z === selected}"><img alt="" src="${asset('/art/' + z + '.webp')}"><span><i></i>${areas[z]}</span></button>`).join('')}</div>`
        show(
          'World atlas',
          `<div class="worldchart"><img alt="The seven lands of Emberfall" src="${asset('/art/atlas2.webp')}">${pins}</div>${kingdoms}
          <div class="chart-title"><strong>The Open Sea</strong>${go('Cast off', 'ocean')}</div>${seaChart(g)}
          <div class="trip"><div><strong>${areas[selected]}</strong><p>${selected === s.zone ? 'Roads to ' + routes : reason || descriptions[selected]}</p></div>${selected === s.zone ? go('Local map', 'map') : action('go-' + selected, 'Travel', !!reason)}</div>`,
          go('Kingdom', 'kingdom') +
            go('Star Roads', 'roads') +
            go('Borrowed Sun', 'sun') +
            go('Harbor', 'harbor') +
            go('Close'),
          'Emberfall · ' + s.realm.visited.length + ' / ' + zones.length + ' discovered',
        )
        break
      }
      case 'kingdom': {
        const income = yields(s)
        const ranks = s.realm.ranks
        const incomeText = items
          .filter((k) => income[k])
          .map((k) => `<span>${art(itemArt[k], 24)}+${income[k]}</span>`)
          .join('')
        const stat = `<div class="census"><b>${population(s)} residents</b><span>${district.filter((b) => ranks[b]).length}/6 plots</span>${incomeText || '<span>No daily income</span>'}</div>`
        const tip =
          s.zone !== 'town'
            ? 'Travel to Crownstead to manage these plots.'
            : !g.has('charter')
              ? 'Meet Ysra at the fountain to claim your building grant.'
              : 'Materials arrive each dawn. Rest by the fountain to advance a day.'
        const cards = district
          .map((b, i) => {
            const rank = ranks[b],
              cost = price(s, b),
              reason = prerequisite(g, b)
            return `<div class="plot">${picture('kingdom', i)}<div><strong>${spots.town.find((m) => m.id === b)!.name} ${['', 'I', 'II'][rank]}</strong>
             <p>${sites[b].benefit}</p>${rank < 2 ? this.cost(cost) : ''}${reason && b === 'castle' && rank < 2 && s.zone === 'town' && g.has('charter') ? `<small>${reason}</small>` : ''}</div>${rank === 2 ? icon(Check) : action('raise-' + b, rank ? 'Upgrade' : 'Build', !!reason || !g.afford(cost))}</div>`
          })
          .join('')
        show(
          'Crownstead',
          stat + `<p class="tip">${tip}</p><div class="plots">${cards}</div>`,
          (s.zone === 'town' && ranks.market ? go('Trade', 'market') : '') +
            (s.zone === 'town' ? go('Rest', 'fire') : go('World atlas', 'atlas')) +
            go('War council', 'council') +
            go('Camp buildings', 'build'),
          s.realm.order
            ? s.realm.order === 'shelter'
              ? 'Haven charter'
              : 'Vanguard charter'
            : 'The royal district',
        )
        break
      }
      case 'market':
        show(
          'Market',
          supplies +
            Object.entries(trade)
              .map(([k, cost]) =>
                this.card(
                  itemArt[k as Item],
                  k === 'gold' ? 'Sell a bundle' : 'Buy ' + (k === 'herbs' ? 2 : 3) + ' ' + labels[k as Item],
                  k === 'gold' ? 'Trade timber and stone for 5 gold.' : 'Restock from the caravan.',
                  action('buy-' + k, 'Trade', !g.afford(cost)),
                  cost,
                ),
              )
              .join(''),
          go('Kingdom', 'kingdom') + go('Done'),
          'Crownstead · Caravan',
        )
        break
      case 'story': {
        const info = audience(g)
        show(
          info.name,
          quote(info.speech) + '<p>' + info.hint + '</p>',
          info.choices.map(([id, label]) => go(label, id)).join('') || go(),
          info.role,
          info.portrait,
        )
        break
      }
      case 'sun': {
        show(
          'The Borrowed Sun',
          `<p>Three kingdoms have lost the same hour. Earn each ruler’s pledge to rally six soldiers per pact. Deploy from the war council in Crownstead.</p>` +
            crowns
              .map((z) => {
                const { mission, title, task, name } = courts[z]
                const signed = g.has('pact-' + z),
                  won = g.has('won-' + mission)
                const text = won
                  ? 'Victory · Allied'
                  : signed
                    ? 'Pact sealed · ' +
                      (z === 'mere' && !(g.has('won-dunes') && g.has('won-pass'))
                        ? 'Win at Saffron Reach and Raincourt.'
                        : 'Deploy at the war council.')
                    : 'Meet ' + name + '. ' + task
                return `<article>${portrait(courts[z].portrait)}<div><strong>${title}</strong><p>${text}</p></div>${s.zone === z ? go('Follow', 'track') : signed && s.zone === 'town' ? go('Council', 'council') : go('Atlas', 'pin-' + (signed ? 'town' : z))}</article>`
              })
              .join(''),
          go('War council', 'council') + go('World atlas', 'atlas'),
          'Three kingdoms · Campaign',
        )
        break
      }
      case 'roads': {
        const list = chronicles(g)
        show(
          'The Star Roads',
          list
            .map(([name, desc, done], i) =>
              this.card([15, 9, 12, 7, 0, 14, 11][i], name, desc, done ? icon(Check) : ''),
            )
            .join(''),
          go('World atlas', 'atlas') + go('Hollow Bell', 'journal'),
          'Quests · ' + list.filter((e) => e[2]).length + ' / ' + list.length + ' complete',
        )
        break
      }
      case 'homecoming':
        show(
          'Rowan, row home',
          quote('Row the river, row the foam. Leave one light to call me home.') +
            '<p>' +
            hearthSong(g) +
            '</p>' +
            (g.has('beacon-lit')
              ? ''
              : '<p>A week later the boat comes back against the current. Someone has drawn a star in the fold. Mara points to the observatory on Vespera.</p>'),
          go('Stay in Briar Glen') + go('Mara’s log', 'harbor'),
          'Tides of Dominion · Epilogue',
          50,
        )
        break
      case 'bram': {
        const known = g.has('bram')
        const line = s.ending
          ? g.has('finn-answer') ? 'I should have made that door wider.' : 'Hear that? Hammers on wood. I’ll know Finn’s knock among a hundred of them.'
          : s.boon
            ? 'Elin made it home. She says the Keeper still wears your family crest.'
            : g.has('lodge')
              ? 'Follow the road over the eastern bridge. Elin used to hide in the hollow cedar. Start there.'
              : 'The king rang the Hollow Bell to stop the fires. It took a voice from every house. My son Finn took a skiff out to the families the watch turned away. Elin went into the woods to find his voice. Help me raise a lodge before we go after her.'
        show(
          'Bram',
          (known ? '' : storyPicture('finn', 'The last boat out')) + quote(line) +
            (g.has('beacon-lit')
              ? g.has('port-guide')
                ? '<p>Bram has a crate of letters to deliver. On the top envelope, a child has written her own name in enormous capitals. MINA.</p>'
                : '<p>Bram fits a false bottom to each fishing boat. “So there’s room for one more,” he says, and winks.</p>'
              : g.has('song-home')
                ? '<p>Bram taps the rhythm of the sailors’ song on the handle of his hammer.</p>'
                : '') +
            (g.has('lodge')
              ? ''
              : '<p>Gather 6 timber and 4 stone from the glen, then open Build with B.</p>'),
          !known ? go('I’ll help', 'accept') : !g.has('lodge') ? go('Open Build', 'build') : go('The Fourth Knock','knock-book') + go(),
          'Camp carpenter',
          4,
        )
        break
      }
      case 'fox':
        show(
          'Pip',
          quote('Yip!') +
            '<p>A little fox noses your pack. Two sprigs of sunleaf will win his trust. Pip follows you and restores 8 health every 12 seconds.</p>' +
            this.cost({ herbs: 2 }),
          action('adopt', 'Share sunleaf', s.bag.herbs < 2),
          'A hungry traveler',
          6,
        )
        break
      case 'fire':
        show(
          s.zone === 'town' ? 'Town hearth' : isCrown(s.zone) ? 'Travelers’ hearth' : 'Campfire',
          (g.has('finn-table')?'<p>Finn has left an extra tonic for you.</p>':'') + '<p>Rest until morning to refill health and stamina. Timber, stone and sunleaf return across the realm. Your district sends its daily production. Opened chests stay empty.</p>',
          go('Rest until dawn', 'rest') + go('Brew tonics', 'pack') + (s.zone==='camp' && g.has('lodge') ? go('The Fourth Knock','knock-book') : ''),
          areas[s.zone],
        )
        break
      case 'build':
        show(
          'Build',
          (!g.has('bram')
            ? '<p>Speak to Bram beside the fire to unlock construction.</p>'
            : s.zone !== 'camp'
              ? '<p>Return to Briar Glen to build.</p>'
              : '') +
            buildings
              .map((b, i) => {
                const owned = g.has(b),
                  plan = plans[b]
                return this.card(
                  [15, 10, 14][i],
                  plan.name,
                  plan.desc,
                  owned
                    ? icon(Check, 25)
                    : action(
                        'build-' + b,
                        'Build',
                        !g.has('bram') ||
                          s.zone !== 'camp' ||
                          !g.afford(plan.cost) ||
                          (i > 0 && !g.has('lodge')),
                      ),
                  owned ? undefined : plan.cost,
                )
              })
              .join(''),
          go('Kingdom', 'kingdom') + go('Back to game'),
          'Briar Glen · ' + s.built.length + '/3 structures',
        )
        break
      case 'pack':
        show(
          'Backpack',
          supplies +
            this.card(
              3,
              'Sunleaf tonic',
              'Brew two sprigs into a tonic. Restores 55 HP.',
              action('brew', 'Brew', s.bag.herbs < 2),
              { herbs: 2 },
            ) +
            this.card(
              0,
              'Weapon rank ' + (s.gear + 1),
              s.gear === 2
                ? 'Fully tempered.'
                : !g.has('smithy')
                  ? 'Build a smithy to temper your weapons.'
                  : s.zone !== 'camp'
                    ? 'Visit Briar Glen to temper your weapons.'
                    : 'Gain 7 power with every weapon.',
              s.gear < 2
                ? action('forge', 'Temper', s.zone !== 'camp' || !g.has('smithy') || !g.afford(g.forgeCost))
                : '',
              s.gear === 2 ? undefined : g.forgeCost,
            ) +
            `<p>${s.xp % 100}/100 XP to next level · ${g.damage} power · ${s.hp}/${g.maxHp} HP</p>`,
          action('drink', 'Use tonic', s.hp === g.maxHp || !s.bag.potions) + go('Close'),
          'Rowan · Level ' + g.level,
          0,
        )
        break
      case 'journal': {
        const entries = [
          ['The quiet valley', 'The Hollow Bell fell silent. Find the carpenter by the campfire.'],
          [
            'A roof before dusk',
            'Bram’s daughter vanished. Shelter the families with 6 timber and 4 stone. Rest at the fire to regrow supplies.',
          ],
          [
            'Into the pines',
            'Cross the bridge east and look for Elin in the hollow tree. Click an enemy to pursue it, or hold Space to attack.',
          ],
          [
            'The twin seals',
            'Elin chose you to bear the ' +
              (s.boon === 'oak' ? 'oak charm' : 'flame charm') +
              '. Awaken both shrines in Whisperwood and follow the path north.',
          ],
          [
            'The last watch',
            'Your father guards the stolen voices. Enter the Keep. Aster waits at the foot of the bridge.',
          ],
          ['The Hollow Bell', 'Approach the throne. Choose what the valley remembers.'],
          [
            'A new morning',
            s.ending === 'ring'
              ? 'The voices returned. The Keeper’s vow is now yours.'
              : 'The bell is broken. Its magic has become a thousand tiny voices.',
          ],
        ]
        const chapter = [
          g.has('bram'),
          g.has('lodge'),
          !!s.boon,
          g.has('south') && g.has('eastSeal'),
          g.has('king'),
          !!s.ending,
        ].filter(Boolean).length
        show(
          'Quest journal',
          (s.wave ? '' : action('knock-book', 'The Fourth Knock · Finn’s story')) + entries
            .slice(0, chapter + 1)
            .reverse()
            .map(([name, line], i) => this.card(i === 0 ? 11 : 9, name, line, i ? icon(Check) : ''))
            .join('') +
            this.card(
              6,
              'A hungry traveler',
              g.has('pip')
                ? 'Pip follows you and heals you during battle.'
                : 'Find a fox in the glen. Offer him two sprigs of sunleaf.',
            ),
          go('The Star Roads', 'roads') +
            go('Borrowed Sun', 'sun') +
            go('War council', 'council') +
            go('Harbor', 'harbor') +
            go('Follow objective', 'track'),
          'The Hollow Bell · Chapter ' + (chapter + 1),
        )
        break
      }
      case 'map':
        show(
          g.location,
          `<canvas id="largeMap" width="900" height="600"></canvas><p class="legend">◆ Objective　 <em>● Gate</em>　 <b>● Enemy</b>　 ▲ You</p>`,
          go('World atlas', 'atlas') +
            go('Follow objective', 'track') +
            (s.zone === 'woods' && g.has('tower') ? go('Travel home', 'home') : ''),
          'Valley map',
        )
        this.view.map(element('largeMap'), false)
        break
      case 'travel': {
        const dest = g.travelTo
        const description = descriptions[dest]
        show(
          areas[dest],
          `<img class="destination" alt="" src="${asset('/art/' + dest + '.webp')}"><p>${description}</p>` +
            (s.wave ? '<p>Leaving ends this trial.</p>' : ''),
          go('Travel', 'travel') + go('Stay'),
          'Travel from ' + areas[s.zone],
        )
        break
      }
      case 'elin':
        show(
          'Elin',
          quote(
            s.boon
              ? g.has('finn-answer') ? 'He changed the last word to “turnip.” I’ve missed that ridiculous boy.' : g.has('finn-proof') ? 'The paper boat is Finn’s mark. Follow it downriver.' : 'I hear the same cough in the stone, over and over. I want to hear him change the words again.'
              : 'Listen. That’s my brother Finn singing inside the crystal. The cough always comes in the same place. Your father, the Bell Keeper, locked every stolen voice behind two seals. I found his charms. Take one and wake the seals to open the Keep.',
          ) +
            (s.boon
              ? ''
              : '<p>Choose a permanent blessing. Elin will return home and leave you two tonics.</p>'),
          s.boon ? go('The Fourth Knock','knock-book') + go() : go('Oak · 32% less damage taken', 'oak') + go('Flame · +7 power', 'flame'),
          'Forest healer',
          5,
        )
        break
      case 'knight':
        show(
          'Captain Aster',
          quote(
            'Your father begged me to keep you away. Every year the Bell takes another voice to hold back the fire. He’s forgotten his own name. Please, Rowan. Bring him back.',
          ) +
            '<p>Aster restores your health. Dodge out of the Keeper’s red circles and slip between his firebolts.</p>',
          go('Challenge the Keeper', 'fight'),
          'Last of the guard',
          7,
        )
        break
      case 'fate':
        show(
          'The Hollow Bell',
          quote(
            g.has('song-home')
              ? 'Rowan, row home. I heard you on the other side of the wall. I remember the whole song now.'
              : 'Rowan? I had a song for you once. I thought I could save them all.',
          ) +
            '<p>Your father lowers his sword. Ring the Bell and take his place as Keeper, or shatter it and face the fires together.</p><p>Ring it to shorten frost nova’s cooldown on each trial kill. Shatter it to recover health instead.</p>',
          go('Ring the Bell', 'ring') + go('Shatter it', 'break'),
          'The Keeper',
        )
        break
      case 'ending':
        show(
          s.ending === 'ring' ? 'The new Keeper' : 'A valley of sparks',
          quote(
            s.ending === 'ring'
              ? 'On the first morning, Bram sang as he worked. On the second, my father joined him. Every winter I keep the vigil. Every spring they climb these steps and sing my name.'
              : 'We carried the pieces home in our pockets. When the next fire came we stood shoulder to shoulder, passing buckets from the river. My father sang the whole way down the line.',
          ) +
            '<p>' +
            g.trialGift +
            '</p><p>Your story is saved locally. Open The Fourth Knock in your journal back in the glen. The throne offers endless combat trials.</p>',
          go('Return home', 'home') + go('Stay at the Keep'),
          'Emberfall · Epilogue',
          0,
        )
        break
      case 'survival':
        show(
          'Trials of the Bell',
          '<p>' +
            g.trialGift +
            '</p><p>Face endless waves of stronger foes. Every fourth wave brings a boss. Guardians you defeat on the Star Roads join the rotation. Clearing a wave restores 44 HP. Leave through the southern gate to return home.</p>',
          go('Start trial', 'trial'),
          'Best wave · ' + s.record,
        )
        break
      case 'fallen':
        show(
          'Return to the fire',
          '<p>Bram carries you home. You keep every upgrade, recovered item and completed quest. Unfinished fights reset.</p>',
          go(g.battle ? 'Regroup in Crownstead' : 'Wake in Briar Glen', 'revive'),
          'Fallen in ' + g.location,
        )
        break
      case 'pause':
        show(
          'Game paused',
          `<p>${g.location} · Day ${g.day} · Level ${g.level}</p><p>${this.saved ? 'Progress saves automatically in this browser.' : 'Browser storage unavailable. Progress will last until you reload.'}</p>`,
          go('Resume') + go('Settings & controls', 'controls') + action('reset', 'New game', false, 'quiet'),
          'Emberfall · The Hollow Bell',
        )
        break
      case 'reset':
        show(
          'Begin again?',
          '<p>This will replace your local save and erase your progress in this browser.</p>',
          go('Keep playing', 'back') + action('restart', 'Erase and restart', false, 'quiet'),
          'New game',
        )
        break
      case 'controls':
        show(
          'Settings & controls',
          instruction,
          go(icon(this.muted ? VolumeX : Volume2, 18) + (this.muted ? ' Sound off' : ' Sound on'), 'audio') +
            go('Motion · ' + (this.view.reduced ? 'Reduced' : 'Full'), 'motion') +
            go('Done'),
          'Emberfall',
        )
        break
    }
  }
  menu(id: string) {
    const g = this.g
    if (id === 'back') {
      this.back()
      return
    }
    const scroll = this.dialog.scrollTop,
      page = g.page
    if (id === 'arts') {
      element('moves').hidden = !element('moves').hidden
      return
    }
    if (id.startsWith('knock-')) g.knock.act(g, id.slice(6))
    else if (id === 'ocean' || id.startsWith('course-') || id.startsWith('port-') || id.startsWith('sail-'))
      watersAction(g, id)
    else if (id === 'harbor') g.open('harbor')
    else if (id.startsWith('sea-')) harborAction(g, id)
    else if (id.startsWith('ac-')) ageAction(g, id)
    else if (id.startsWith('pin-')) {
      this.selection = id.slice(4) as Zone
      g.open('atlas')
    } else if (
      [
        'atlas',
        'kingdom',
        'roads',
        'sun',
        'market',
        'fire',
        'host',
        'chronicles',
        'conquest',
        'contracts',
        'stable',
        'armory',
        'skills',
        'conquestEnding',
      ].includes(id)
    )
      g.open(id as Page)
    else if (id === 'track') g.track()
    else if (id.startsWith('build-')) g.build(id.slice(6) as Building)
    else if (id === 'brew' || id === 'forge') g.craft(id)
    else if (id === 'drink') g.drink()
    else if (
      [
        'journal',
        'pause',
        'controls',
        'build',
        'pack',
        'map',
        'reset',
        'conquest',
        'contracts',
        'stable',
        'armory',
        'skills',
      ].includes(id)
    )
      g.open(id as Page)
    else if (id === 'motion') this.view.reduced = !this.view.reduced
    else if (id === 'audio') this.muted = !this.muted
    else if (id === 'council' || ['brief', 'council', 'recruit', 'victory', 'routed'].includes(g.page ?? ''))
      warAction(g, id)
    else if (['story', 'atlas', 'market', 'kingdom'].includes(g.page ?? '')) regionalAction(g, id)
    else g.choose(id)
    this.panel()
    if (page === g.page && agePage(page)) this.dialog.scrollTop = scroll
  }
}
