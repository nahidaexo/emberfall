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
import { Game, type Page } from './game.ts'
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
const portrait = (n: number) => `<i class="portrait p${n}"></i>`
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
 <span>Change weapon</span><b>1 · 2 · 3</b>
 <span>Dodge / sprint</span><b>Shift / hold R</b>
 <span>Frost nova / tonic</span><b>Q / F</b>
 <span>Pack / build</span><b>I / B</b>
 <span>Journal / map</span><b>J / M</b>
 <span>Pause / back</span><b>Esc</b>
</div><p>Tap the quest to follow it. On touchscreens, drag to move and tap enemies to keep attacking. A third hit in quick succession triggers a finisher. Dodge just before a red circle fills to recover the stamina cost and ready an instant finisher.</p>`

export class UI {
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
    ])}</div>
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
    if (g.page === 'fallen') return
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
    const near = g.near(),
      goal = g.objective
    const boss = g.foes.find((f) => f.kind === 'king')
    const stamp = [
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
      g.notice,
      g.noticeTime > 0,
    ].join('|')
    if (g.time - this.lastMap > 0.1 || g.time < this.lastMap) {
      this.view.map(element('minimap'), true)
      this.lastMap = g.time
    }
    if (stamp === this.lastStamp) return
    this.lastStamp = stamp
    element('location').hidden = !!boss
    element('boss').hidden = !boss
    if (boss)
      element('boss').innerHTML =
        `<strong>The Bell Keeper</strong><span>${Math.ceil((100 * boss.hp) / boss.max)}%</span><div class="meter health"><i style="width:${(boss.hp / boss.max) * 100}%"></i></div>`

    element('lv').textContent = 'Lv. ' + g.level
    element('life').style.width = (s.hp / g.maxHp) * 100 + '%'
    element('stamina').style.width = g.energy + '%'
    element('exp').firstElementChild!.setAttribute('style', 'width:' + (s.xp % 100) + '%')
    element('hp').textContent = s.hp + ' / ' + g.maxHp
    element('sp').textContent = Math.round(g.energy) + ' / 100'
    for (const id of ['wood', 'stone', 'gold'] as const) element(id).textContent = String(s.bag[id])
    const q = element('quest')
    let details = ''
    if (g.has('bram') && !g.has('lodge'))
      details = `<small>${art(4, 23)} ${s.bag.wood}/6 ${art(5, 23)} ${s.bag.stone}/4</small>`
    q.innerHTML = `<strong><i></i>${goal[0]}</strong><span>${goal[1]} ${icon(ChevronRight, 15)}</span>${details}`
    element('clock').innerHTML =
      `${icon(g.hour > 18 || g.hour < 6 ? Moon : Sun, 21)} Day ${g.day} <i></i> ${pad(Math.floor(g.hour))}:${pad(Math.floor(s.minutes % 60))}`
    element('region').textContent = areas[s.zone]
    for (let i = 0; i < 3; i++)
      element('weapon' + i + '-count').parentElement!.classList.toggle('selected', i === g.weapon)
    element('drink-count').innerText = String(s.bag.potions)
    element('pulse-count').innerText = g.pulseCd > 0 ? String(Math.ceil(g.pulseCd)) : ''
    element('pulse-count').parentElement!.classList.toggle('cool', g.pulseCd > 0)
    const use = element('use')
    use.hidden = !near
    if (near) {
      const verb =
        near.sprite >= 10
          ? 'Talk to '
          : near.sprite >= 3 && near.sprite <= 5
            ? 'Gather '
            : near.kind === 'chest'
              ? 'Open '
              : near.sprite === 8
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
    this.lastPage = page
    this.lastStamp = ''
    if (!page) {
      d.close()
      return
    }
    const show = (title: string, body: string, foot = '', category = 'Emberfall', npc = -1) => {
      d.innerHTML = `<header>${npc >= 0 ? portrait(npc) : ''}<div><small>${category}</small><h2 id="title">${title}</h2></div>
       ${page !== 'fallen' ? button('back', 'Close', icon(X, 22), 'close') : ''}</header>
       <section>${body}</section>${foot ? `<footer>${foot}</footer>` : ''}`
      if (!d.open) d.showModal()
      d.scrollTop = 0
    }
    const go = (name = 'Continue', id = 'back') => action(id, name)
    const quote = (t: string) => `<p class="quote">“${t}”</p>`
    const supplies = `<div class="supplies">${items.map((k) => `<div>${art(itemArt[k], 42)}<b>${s.bag[k]}</b><small>${labels[k]}</small></div>`).join('')}</div>`
    switch (page) {
      case 'bram': {
        const known = g.has('bram')
        const line = s.ending
          ? 'Hear that? Hammers on wood. The finest sound in the valley.'
          : s.boon
            ? 'Elin made it home. She says the Keeper still wears your family crest.'
            : g.has('lodge')
              ? 'Follow the road over the eastern bridge. Elin used to hide in the hollow cedar. Start there.'
              : 'The king rang the Hollow Bell to stop the fires. It took a voice from every house. My daughter Elin ran into the woods to bring them back. Help me raise a lodge for the families before we go after her.'
        show(
          'Bram',
          quote(line) +
            (g.has('lodge')
              ? ''
              : '<p>Gather 6 timber and 4 stone from the glen, then open Build with B.</p>'),
          !known ? go('I’ll help', 'accept') : !g.has('lodge') ? go('Open Build', 'build') : go(),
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
          'Campfire',
          '<p>Rest until morning to refill health and stamina. Timber, stone and sunleaf return to both regions. Opened chests stay empty.</p>',
          go('Rest until dawn', 'rest') + go('Brew tonics', 'pack'),
          'Briar Glen',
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
          go('Back to game'),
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
          entries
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
          go('Follow objective', 'track'),
          'The Hollow Bell · Chapter ' + (chapter + 1),
        )
        break
      }
      case 'map':
        show(
          areas[s.zone],
          `<canvas id="largeMap" width="900" height="600"></canvas><p class="legend">◆ Objective　 <em>● Gate</em>　 <b>● Enemy</b>　 ▲ You</p>`,
          go('Follow objective', 'track') +
            (s.zone === 'woods' && g.has('tower') ? go('Travel home', 'home') : ''),
          'Valley map',
        )
        this.view.map(element('largeMap'), false)
        break
      case 'travel': {
        const dest = g.travelTo
        const description =
          dest === 'camp'
            ? 'Return to the hearth. Your supplies and completed quests travel with you.'
            : dest === 'woods'
              ? 'Claw marks score the far side of the bridge. Elin’s trail bends toward a hollow tree.'
              : 'The road ends at a throne of glass. The Bell Keeper is waiting.'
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
              ? 'I can hear them singing in the stone. It will be your choice, Rowan.'
              : 'Listen. That’s my brother singing inside the crystal. Your father, the Bell Keeper, locked every stolen voice behind two seals. I found his charms. Take one and wake the seals to open the Keep.',
          ) +
            (s.boon
              ? ''
              : '<p>Choose a permanent blessing. Elin will return home and leave you two tonics.</p>'),
          s.boon ? go() : go('Oak · 32% less damage taken', 'oak') + go('Flame · +7 power', 'flame'),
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
          quote('Rowan? I had a song for you once. I thought I could save them all.') +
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
            '</p><p>Your story is saved locally. Explore the glen or return to the throne for endless combat trials.</p>',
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
            '</p><p>Face endless waves of stronger foes. A Keeper arrives every fourth wave. Clearing a wave restores 44 HP. Leave through the southern gate to return home.</p>',
          go('Start trial', 'trial'),
          'Best wave · ' + s.record,
        )
        break
      case 'fallen':
        show(
          'Return to the fire',
          '<p>Bram carries you home. You keep every upgrade, recovered item and completed quest. Unfinished fights reset.</p>',
          go('Wake in Briar Glen', 'revive'),
          'Fallen in ' + areas[s.zone],
        )
        break
      case 'pause':
        show(
          'Game paused',
          `<p>${areas[s.zone]} · Day ${g.day} · Level ${g.level}</p><p>${this.saved ? 'Progress saves automatically in this browser.' : 'Browser storage unavailable. Progress will last until you reload.'}</p>`,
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
    if (id === 'track') g.track()
    else if (id.startsWith('build-')) g.build(id.slice(6) as Building)
    else if (id === 'brew' || id === 'forge') g.craft(id)
    else if (id === 'drink') g.drink()
    else if (['journal', 'pause', 'controls', 'build', 'pack', 'map', 'reset'].includes(id))
      g.open(id as Page)
    else if (id === 'motion') this.view.reduced = !this.view.reduced
    else if (id === 'audio') this.muted = !this.muted
    else g.choose(id)
    this.panel()
  }
}
