import { outer } from './ports.ts'
import type { Game, Page } from './game.ts'
import { asset } from './assets.ts'
import { kingdomZones, isKingdomZone, areas, type Cost } from './world.ts'
import {
  dungeonMeta,
  formations,
  kingdoms,
  hostRoles,
  hostCap,
  unitLock,
  payroll,
  countHost,
  settled,
  journal,
  type HostUnitId,
} from './conquest.ts'
import { history, sideQuests, currentJob, contractTarget, jobAction } from './chronicles14.ts'
import {
  weaponList,
  weaponUnlocked,
  elements,
  equipment,
  specs,
  skillById,
  skillNodes,
  skillPoints,
  breedLocked,
  horseList,
  horseUpgradeCost,
  type Spec,
} from './armory.ts'
import { beginRun } from './expedition.ts'

type Button = (id: string, name: string, disabled?: boolean) => string
const cost = (c: Cost) =>
  Object.entries(c)
    .map(([k, n]) => n + ' ' + k)
    .join(' · ')
export const medallion = (key: string, n: number) =>
  `<i class="medallion" style="background-image:url('${asset('/art/' + key + '.webp')}');background-position:${((n % 4) * 100) / 3}% ${(Math.floor(n / 4) * 100) / 3}%"></i>`
const tile = (image: string, name: string, caption: string, end = '') =>
  `<article>${image}<div><strong>${name}</strong><p>${caption}</p></div>${end}</article>`
const endings = {
  unite: [
    'A round table',
    'The six thrones become benches. Aurelia brings a seventh, three feet high, for the boy with the ledger. His first motion is to make bread free on market day. It passes by a single vote.',
  ],
  conquer: [
    'A crown of iron',
    'Your banner flies from every tower. In the mint, a new coin turns under the die. Rowan on one face. The door of a prison on the other. Mara orders the die locked away and keeps the first coin.',
  ],
  pact: [
    'The last ferryman',
    'You lower the crown into the water. The dead get one night a year to come home. On the first crossing, a small dog waits on the jetty. Its master has been gone for sixty years.',
  ],
}
const storyPages = [
  'conquest',
  'province',
  'host',
  'chronicles',
  'armory',
  'stable',
  'skills',
  'contracts',
  'conquestEnding',
]
export const agePage = (page: Page | null) => !!page && storyPages.includes(page)
const unitIds = Object.keys(hostRoles) as HostUnitId[]
function orders(g: Game, action: Button) {
  const c = g.s.conquest
  return `<div class="orders">${c.command.map((f, i) => action('ac-order-' + i, ['West', 'Center', 'East'][i] + ' · ' + f)).join('')}</div>
 <p>Tap a division to change orders. Line advances, wall guards, wedge charges and square counters riders. Volley extends range. Flank circles the front, ambush delays the assault and retreat pulls back.</p>`
}
export function agePanel(
  g: Game,
  show: (title: string, body: string, foot: string, category: string) => void,
  action: Button,
) {
  const s = g.s,
    c = s.conquest,
    a = c.armory,
    h = c.horse,
    r = g.grand,
    z = kingdomZones[c.general],
    k = c.kingdoms[z],
    data = kingdoms[z]
  const nav = r
    ? [
        ['conquest', 'Orders'],
        ['armory', 'Weapons'],
        ['skills', 'Skills'],
      ]
    : [
        ['conquest', 'Realms'],
        ['host', 'Army'],
        ['stable', 'Stables'],
        ['armory', 'Armory'],
        ['skills', 'Skills'],
        ['chronicles', 'Story'],
        ['contracts', 'Contracts'],
      ]
  const tabs =
    '<nav class="age-tabs">' +
    nav
      .map(([id, name]) => `<button data-act="${id}" aria-pressed="${id === g.page}">${name}</button>`)
      .join('') +
    '</nav>'
  const panel = (title: string, body: string, foot = action('back', r ? 'Resume' : 'Return')) =>
    show(
      title,
      tabs + '<div class="age">' + body + '</div>',
      foot,
      'The Age of Conquest · ' + s.bag.gold + ' gold · ' + c.essence + ' essence',
    )
  const buy = (id: string, name: string, price: Cost, off = false) =>
    action('ac-' + id, name + ' · ' + cost(price), off || !g.afford(price))
  const card = (key: string, i: number, title: string, desc: string, button: string) =>
    tile(medallion(key, i), title, desc, button)
  const local = isKingdomZone(s.zone) ? s.zone : undefined
  switch (g.page) {
    case 'conquest':
      if (r) {
        const army = r.army
        panel(
          r.title,
          `<p class="quote">${r.goal[0]} · ${r.goal[1]}</p>` +
            (army
              ? `<div class="age-stat">${army.count[0]} allies · ${army.count[1]} rivals · Morale ${Math.round(army.morale[0])}% · Fatigue ${Math.round(army.fatigue[0])}%</div>` +
                orders(g, action) +
                '<p>Fight beside the blue ranks. Rally heals nearby troops, restores morale and reduces fatigue. Reinforcements join after seven seconds.</p>'
              : '') +
            (r.siege
              ? '<p>Ram blows hit hardest. A siege tower shields against oil. A trebuchet fires from the rear. Ladders give access to a shorter assault. Approach each defense and use E repeatedly. Defeat the royal guard, then hold the standard for four seconds.</p>'
              : r.delve
                ? '<p>' +
                  (r.run.mode === 'vault' ? outer[Number(r.run.key)].descent : r.isle.tale[2]) +
                  ' Follow the objective and step clear of the red circles.</p>'
                : r.run.mode === 'landing'
                  ? '<p>' + r.isle.tale[1] + ' Rally to call covering fire from Mara’s fleet.</p>'
                  : r.dungeon
                    ? '<p>Clear the guards and use the north door. Read the seals in order. Find the hidden route for extra essence. The sanctuary is safe from traps.</p>'
                    : '') +
            '<p>Autosaves restart this stage. Withdrawing ends the expedition.</p>',
          action('back', 'Resume') +
            (!r.dungeon ? action('ac-zoom', r.zoom ? 'Follow Rowan' : 'Tactical view') : '') +
            action('ac-leave', 'Withdraw'),
        )
        return
      }
      panel(
        'The Age of Conquest',
        `<div class="age-stat">${settled(s).length} / 6 courts · ${countHost(c.host)} soldiers · ${c.influence} influence · ${c.captives} captives</div>` +
          (c.threat
            ? tile(
                '',
                'Under attack · ' + areas[c.threat],
                'Respond by dawn ' + c.deadline,
                action('ac-defend', 'Defend'),
              )
            : '') +
          `<div class="courts">${kingdomZones
            .map((zone, i) => {
              const b = c.kingdoms[zone]
              return `<button data-act="ac-court-${i}" style="--accent:${kingdoms[zone].colors[0]};background-image:linear-gradient(90deg,#160f22f5,#160f2278),url('${asset('/art/' + zone + '.webp')}')">${medallion('royals', i)}<span>${areas[zone]}<small>${b.status === 'neutral' ? (g.has(kingdoms[zone].boss) ? 'Awaiting terms' : g.has('court-' + zone) ? 'Commissioned' : 'Independent') : b.status + ' · ' + b.loyalty + '%'}</small></span></button>`
            })
            .join('')}</div>` +
          '<p>Build a lodge and travel through Crownstead to Valdoria or Stormhaven. Meet each ruler, awaken three shrines, then choose an alliance or a siege.</p>' +
          c.feed
            .slice(0, 3)
            .map((line) => '<p class="dispatch">' + line + '</p>')
            .join(''),
        action('ac-field', 'Grand battle', !!s.wave) +
          action('atlas', 'World atlas') +
          action('back', 'Close'),
      )
      return
    case 'province': {
      const owned = k.status !== 'neutral'
      const text = history[c.general]
      panel(
        areas[z],
        card('royals', c.general, data.title, text[1], action('pin-' + z, 'Atlas')) +
          `<div class="age-stat">${k.status} · ${k.treasury} treasury · ${k.garrison} garrison · ${k.loyalty}% loyalty</div>` +
          (owned
            ? `<p>Daily tribute · ${cost(data.resourceGain)}. High taxes reduce loyalty. A revolt starts below 30%. A garrison plus ten per fort level holds automatically at 35.</p>
   <div class="orders">${action('ac-tax', 'Taxes · ' + ['None', 'Low', 'Fair', 'High'][k.tax])}${action('ac-govern', 'Governor · ' + (k.governor || 'vacant'))}${buy('trade', k.trade ? 'Trading' : 'Trade', { gold: 18 }, k.trade)}${buy('fort', 'Fort · ' + k.fort + '/3', { stone: 6, gold: 20 }, k.fort >= 3)}${buy('guard', '+6 guards', { gold: 12 }, k.garrison >= 40)}${buy('peace', 'Truce · 5 days', { gold: 24 }, k.peace > g.dawnDay)}</div>
   <p>Reeves collect 8 extra gold, marshals train three guards daily. Trade gives 9 gold and two loyalty. A truce prevents new attacks.</p>`
            : `<p>${text[2]} ${k.rival >= 0 ? 'Rival court · ' + areas[kingdomZones[k.rival]] : ''}</p><div class="orders">${buy('scout', k.scout ? 'Scouted' : 'Scout for surrender', { gold: 10 }, k.scout)}${buy('envoy', 'Envoy · disband 6 guards', { gold: 15 }, k.garrison === 0)}${action('ac-siege', 'Lay siege', local !== z || !g.has(data.boss))}</div>
    <p>Defeat the local guardian to lay siege here, or return to the ruler to sign an alliance.</p>`) +
          card(
            'weapons',
            15,
            dungeonMeta[data.dungeon].name,
            'Relic · ' + dungeonMeta[data.dungeon].relic,
            g.has('depth-' + data.dungeon) ? 'Cleared' : '',
          ),
        action('conquest', 'All realms') +
          action('ac-field', 'Field battle', !!s.wave) +
          action('back', 'Close'),
      )
      return
    }
    case 'host':
      panel(
        'Command the host',
        `<div class="age-stat">${countHost(c.host)} / ${hostCap(s)} regulars · ${payroll(s)} gold per dawn · ${c.hostXp} army XP</div>` +
          orders(g, action) +
          `<div class="orders">${buy('drill', 'Drill · ' + c.drills + '/5', { gold: 28 }, c.drills >= 5)}${action('ac-ransom', 'Ransom · ' + c.captives + ' captives', !c.captives)}${action('ac-free', 'Release for influence', !c.captives)}</div>` +
          '<p>Drills grant 5% damage each. Local levies fill the ranks. Your first 165 upkeep is covered. Missed payroll costs eight loyalty.</p><div class="recruits">' +
          unitIds
            .map((id, i) => {
              const u = hostRoles[id],
                lock = unitLock(s, id)
              return card(
                u.role === 'cavalry' ? 'riders' : 'troops',
                u.role === 'cavalry' ? 8 : [0, 1, 2, 3, 4, 5, 6, 7][i % 8],
                u.name + ' × ' + (c.host[id] || 0),
                lock ? 'Requires ' + lock : cost(u.cost) + ' · ' + u.hp + ' HP',
                action('ac-hire-' + id, '+1', !!lock || countHost(c.host) >= hostCap(s) || !g.afford(u.cost)),
              )
            })
            .join('') +
          '</div>',
        action('ac-field', 'Grand battle', !!s.wave) + action('back', 'Close'),
      )
      return
    case 'stable':
      panel(
        'The royal stables',
        `<div class="age-stat">${h.owned ? 'Ash · Training ' + h.level + '/3 · ' + h.wins + ' victories' : 'Build momentum by galloping into a target. Press H to ride.'}</div>` +
          horseList
            .map((b, i) =>
              card(
                'riders',
                i * 2,
                b.name,
                b.desc +
                  ' ' +
                  (breedLocked(s, b.id)
                    ? ['', 'Ally with Valdoria.', 'Ally with Drakenshold.', 'Settle three kingdoms.'][i]
                    : 'Speed ' + b.speed + ' · Charge ×' + b.charge),
                h.owned && b.id === h.breed
                  ? 'Current'
                  : buy('horse-' + b.id, h.owned ? 'Replace' : 'Buy', b.cost, breedLocked(s, b.id)),
              ),
            )
            .join('') +
          '<p>Replacing your mount keeps its training. Each rank adds armor, speed and charge power. Ride with a lance for stronger impacts or fire a bow at speed.</p>',
        (h.owned
          ? action('ac-mount', h.active ? 'Dismount' : 'Ride') +
            buy('train', 'Train', horseUpgradeCost(h.level), h.level >= 3)
          : '') + action('back', 'Close'),
      )
      return
    case 'armory':
      panel(
        'The armory',
        `<div class="age-stat">Power ${g.damage} · Health ${g.maxHp} · Enchantment ${a.enchant || 'none'}</div>` +
          '<p>Enchant all weapons for 25 gold and 2 essence. Gain 1% mastery per weapon kill up to 20%.</p><div class="orders">' +
          elements
            .map((key) =>
              action('ac-enchant-' + key, key, key === a.enchant || c.essence < 2 || s.bag.gold < 25),
            )
            .join('') +
          '</div>' +
          a.pieces
            .map((key) => {
              const e = equipment[key]
              return card(
                'weapons',
                e.slot === 'armor' ? 13 : e.slot === 'relic' ? 15 : 14,
                e.name,
                e.slot +
                  ' · +' +
                  e.hp +
                  ' health · +' +
                  e.power +
                  ' power · +' +
                  Math.round(e.crit * 100) +
                  '% crit',
                action('ac-wear-' + key, a.worn.includes(key) ? 'Remove' : 'Wear'),
              )
            })
            .join('') +
          weaponList
            .map((w, i) =>
              card(
                'weapons',
                i,
                w.name + ' · ' + Math.min(20, a.kills[w.id] || 0) + '%',
                w.special,
                weaponUnlocked(s, i)
                  ? action('ac-equip-' + i, i === g.weapon ? 'Equipped' : 'Equip', i === g.weapon)
                  : buy('learn-' + i, 'Train', { gold: w.training }),
              ),
            )
            .join(''),
      )
      return
    case 'skills':
      panel(
        'Specializations',
        `<div class="age-stat">${skillPoints(s)} points · Two per level · O unleashes your chosen ultimate</div>` +
          (Object.keys(specs) as Spec[])
            .map((key, i) => {
              const b = specs[key]
              return (
                card(
                  'weapons',
                  [3, 2, 8, 15][i],
                  b.name + ' · ' + b.ultimate,
                  b.ultDesc,
                  action(
                    'ac-spec-' + key,
                    key === c.skills.spec ? 'Active' : 'Choose',
                    key === c.skills.spec,
                  ),
                ) +
                '<div class="orders">' +
                skillNodes
                  .filter((u) => u.spec === key)
                  .map((u) =>
                    action(
                      'ac-skill-' + u.id,
                      u.name + (c.skills.nodes.includes(u.id) ? ' ✓' : '') + '<small>' + u.desc + '</small>',
                      skillPoints(s) < 1 ||
                        c.skills.nodes.includes(u.id) ||
                        (!!u.requires && !c.skills.nodes.includes(u.requires)),
                    ),
                  )
                  .join('') +
                '</div>'
              )
            })
            .join(''),
      )
      return
    case 'contracts': {
      const now = currentJob(g),
        active = sideQuests.find((q) => q.id === c.side.active)
      panel(
        'Contracts · ' + c.side.done.length + '/30',
        (active
          ? tile(
              '',
              active.title,
              active.story + ' ' + (contractTarget(g)?.[1] ?? 'Return to ' + areas[active.zone]),
              action('ac-drop', 'Abandon'),
            )
          : '') +
          (local
            ? sideQuests
                .filter((q) => q.zone === local)
                .map((q) =>
                  tile(
                    '',
                    q.title,
                    q.story + (q.j === 3 ? ' Bring 4 ' + q.material + '.' : ''),
                    c.side.done.includes(q.id)
                      ? 'Complete'
                      : q === now
                        ? action(
                            'ac-claim-job',
                            'Claim',
                            g.near()?.kind !== 'board' ||
                              contractTarget(g)?.[2] !== 'board-' + q.zone ||
                              (q.j === 3 && s.bag[q.material] < 4),
                          )
                        : action('ac-take-' + q.id, 'Accept', !!active),
                  ),
                )
                .join('')
            : '<p>Five contracts await in each of the six kingdoms. Travel to a kingdom to enlist. Collect payment at its board.</p>'),
        action('atlas', 'Atlas') + action('back', 'Close'),
      )
      return
    }
    case 'chronicles': {
      const total =
        kingdomZones.reduce(
          (n, v) =>
            n +
            Number(g.has('court-' + v)) +
            Number(g.has(kingdoms[v].boss)) +
            Number(c.kingdoms[v].status !== 'neutral'),
          0,
        ) + Object.keys(dungeonMeta).filter((key) => g.has('depth-' + key)).length
      panel(
        'The six witnesses · ' + total + '/26',
        `<p>The Emperor’s shadow is calling in an old debt. Six rulers carry the memory of his promise. Win their signatures or take their seals by force.</p>` +
          card(
            'legends6',
            8,
            'Seren · Trust ' + c.friends[0],
            '“The garrison changes its colors in a day. It takes a lifetime to change the captain.” Four trust adds five power.',
            '',
          ) +
          card(
            'legends6',
            12,
            'Ivo · Trust ' + c.friends[1],
            '“I sold the General our route. He promised to let the children through.” Four trust unlocks surrender terms.',
            g.has('depth-obsidian') && !g.has('verdict')
              ? action('ac-forgive', 'Forgive') + action('ac-exile', 'Exile')
              : '',
          ) +
          kingdomZones
            .map((v, i) =>
              card(
                'royals',
                i,
                history[i][0],
                [
                  ['Commission', g.has('court-' + v)],
                  ['Guardian', g.has(kingdoms[v].boss)],
                  ['Treaty or siege', c.kingdoms[v].status !== 'neutral'],
                  [dungeonMeta[kingdoms[v].dungeon].name, g.has('depth-' + kingdoms[v].dungeon)],
                ]
                  .map(([text, done]) => (done ? '✓ ' : '') + text)
                  .join(' · '),
                action('pin-' + v, areas[v]),
              ),
            )
            .join('') +
          tile(
            '',
            'The sixth witness',
            'Silence the Choir in the Cathedral of the Forgotten in Ashenmoor.',
            g.has('depth-cathedral') ? '✓' : '',
          ) +
          tile(
            '',
            'A shadow of our own',
            'Settle all six courts, clear the Cathedral and descend to the Abyssal Throne in Ashenmoor.',
            g.has('depth-abyssal') ? action('conquestEnding', 'The ending') : '',
          ),
      )
      return
    }
    case 'conquestEnding':
      panel(
        c.ending ? endings[c.ending][0] : 'The seventh seat',
        c.ending
          ? `<p class="quote">${endings[c.ending][1]}</p><p>${g.has('exile') ? 'Ivo’s chair stays empty.' : c.friends[1] >= 4 ? 'Ivo records the vote by lamplight.' : 'A clerk records the vote in the old ledger.'}</p>`
          : '<p class="quote">The shadow sets a crown between six empty chairs. “I was promised a kingdom. Which of you will be the first to keep your word?”</p><p>Your choice is permanent. The world remains open afterward.</p>' +
              tile(
                '',
                'Unite the courts',
                'Three alliances give you a majority.',
                action(
                  'ac-end-unite',
                  'Share power',
                  settled(s).filter((v) => c.kingdoms[v].status === 'allied').length < 3,
                ),
              ) +
              tile(
                '',
                'Claim the empire',
                'Three conquered capitals secure the throne.',
                action(
                  'ac-end-conquer',
                  'Take the crown',
                  settled(s).filter((v) => c.kingdoms[v].status === 'conquered').length < 3,
                ),
              ) +
              tile(
                '',
                'Bind the shadow',
                'Give the kingdom beneath the sea to the dead.',
                action('ac-end-pact', 'Seal the pact'),
              ),
      )
  }
}

// Menu prices and prerequisites are checked again when the command is applied.
export function ageAction(g: Game, id: string) {
  if (!agePage(g.page) || !id.startsWith('ac-')) return
  const s = g.s,
    c = s.conquest,
    a = c.armory,
    h = c.horse,
    z = kingdomZones[c.general],
    k = c.kingdoms[z]
  const [, cmd, ...rest] = id.split('-'),
    arg = rest.join('-'),
    n = Number(arg)
  if (
    g.grand &&
    !['order', 'leave', 'zoom', 'wear', 'equip', 'learn', 'enchant', 'spec', 'skill'].includes(cmd)
  )
    return
  if (cmd === 'field')
    return beginRun(g, 'field', isKingdomZone(s.zone) && g.page !== 'province' ? s.zone : z)
  if (cmd === 'defend' && c.threat) return beginRun(g, 'defend', c.threat)
  if (cmd === 'siege' && z === s.zone) return beginRun(g, 'siege', z)
  if (cmd === 'leave') return g.grand?.leave()
  if (cmd === 'zoom') {
    g.grand?.command('zoom')
    g.open(null)
    return
  }
  if (cmd === 'court' && kingdomZones[n]) {
    c.general = n
    g.open('province')
    return
  }
  if (g.page === 'contracts') return jobAction(g, id.slice(3))
  if (cmd === 'order' && c.command[n])
    c.command[n] = formations[(formations.indexOf(c.command[n]) + 1) % formations.length]
  else if (g.page === 'province') {
    if (k.status === 'neutral') {
      if (cmd === 'scout' && !k.scout && g.pay({ gold: 10 })) k.scout = true
      if (cmd === 'envoy' && k.garrison && g.pay({ gold: 15 })) k.garrison = Math.max(0, k.garrison - 6)
    } else if (cmd === 'tax') k.tax = (k.tax + 1) % 4
    else if (cmd === 'govern') k.governor = k.governor === 'reeve' ? 'marshal' : k.governor ? '' : 'reeve'
    else if (cmd === 'trade' && !k.trade && g.pay({ gold: 18 })) k.trade = true
    else if (cmd === 'fort' && k.fort < 3 && g.pay({ stone: 6, gold: 20 })) k.fort++
    else if (cmd === 'guard' && k.garrison < 40 && g.pay({ gold: 12 }))
      k.garrison = Math.min(40, k.garrison + 6)
    else if (cmd === 'peace' && k.peace <= g.dawnDay && g.pay({ gold: 24 })) k.peace = g.dawnDay + 5
  } else if (g.page === 'host') {
    if (cmd === 'drill' && c.drills < 5 && g.pay({ gold: 28 })) c.drills++
    if (cmd === 'ransom') {
      s.bag.gold += c.captives * 6
      c.captives = 0
    }
    if (cmd === 'free') {
      c.influence += c.captives
      c.captives = 0
    }
    const u = unitIds.find((x) => x === arg)
    if (
      cmd === 'hire' &&
      u &&
      !unitLock(s, u) &&
      countHost(c.host) < hostCap(s) &&
      (c.host[u] || 0) < 250 &&
      g.pay(hostRoles[u].cost)
    )
      c.host[u] = (c.host[u] || 0) + 1
  } else if (g.page === 'stable') {
    const b = horseList.find((v) => v.id === arg)
    if (cmd === 'horse' && b && (!h.owned || b.id !== h.breed) && !breedLocked(s, b.id) && g.pay(b.cost)) {
      h.owned = true
      h.breed = b.id
      h.active = g.mounted = true
    }
    if (cmd === 'train' && h.owned && h.level < 3 && g.pay(horseUpgradeCost(h.level))) h.level++
    if (cmd === 'mount') {
      g.toggleMount()
      g.open(null)
    }
  } else if (g.page === 'armory') {
    if (
      cmd === 'learn' &&
      weaponList[n] &&
      !weaponUnlocked(s, n) &&
      g.pay({ gold: weaponList[n].training })
    ) {
      a.owned.push(weaponList[n].id)
      g.equip(n)
    }
    if (cmd === 'equip' && weaponUnlocked(s, n)) {
      g.equip(n)
      g.open(null)
    }
    if (cmd === 'wear' && a.pieces.includes(arg)) {
      const on = a.worn.includes(arg)
      a.worn = a.worn.filter((key) => equipment[key].slot !== equipment[arg].slot)
      if (!on) a.worn.push(arg)
      s.hp = Math.min(s.hp, g.maxHp)
    }
    const element = elements.find((v) => v === arg)
    if (cmd === 'enchant' && element && a.enchant !== element && c.essence >= 2 && g.pay({ gold: 25 })) {
      a.enchant = element
      c.essence -= 2
    }
  } else if (g.page === 'skills') {
    const node = skillById(arg)
    if (cmd === 'spec' && Object.hasOwn(specs, arg)) c.skills.spec = arg as Spec
    if (
      cmd === 'skill' &&
      node &&
      !c.skills.nodes.includes(arg) &&
      (!node.requires || c.skills.nodes.includes(node.requires)) &&
      skillPoints(s) >= node.cost
    )
      c.skills.nodes.push(arg)
  } else if (
    g.page === 'chronicles' &&
    g.has('depth-obsidian') &&
    !g.has('verdict') &&
    (cmd === 'forgive' || cmd === 'exile')
  ) {
    g.flag('verdict')
    g.flag(cmd)
    if (cmd === 'forgive') {
      c.friends[1] += 4
      journal(s, 'Ivo surrendered his spy ring. The gates will open to an offer of mercy.')
    } else {
      c.friends[0] += 4
      c.friends[1] = 0
      journal(s, 'Seren led Ivo beyond the border and buried his green cloak.')
    }
  } else if (cmd === 'end' && !c.ending && g.has('depth-abyssal')) {
    if (
      arg === 'pact' ||
      ((arg === 'unite' || arg === 'conquer') &&
        settled(s).filter((v) => c.kingdoms[v].status === (arg === 'unite' ? 'allied' : 'conquered'))
          .length >= 3)
    )
      c.ending = arg
  }
  g.sound('reward')
  g.changed()
}
