import { courts, sworn } from './sun.ts'
import { crowns, areas } from './world.ts'
import { asset } from './assets.ts'
import {
  pitched,
  theater,
  fronts,
  countArmy,
  capacity,
  company,
  units,
  missionsData,
  missionReady,
  canMarch,
  missions,
  isSiege,
  outcome,
  type Mission,
} from './campaign.ts'
import type { Game } from './game.ts'
import type { Cost } from './world.ts'
type Show = (title: string, body: string, foot?: string, category?: string) => void
type Action = (id: string, text: string, off?: boolean) => string
function crest(i: number) {
  return `<i class="marshal" style="background-image:url('${asset('/art/sun-fight.webp')}');background-position:0% ${(i * 100) / 3}%"></i>`
}
function bust(i: number) {
  return `<i class="marshal" style="background-position:${((i % 4) * 100) / 3}% ${(Math.floor(i / 4) * 100) / 3}%"></i>`
}
function scene(id: Mission) {
  return `<img class="scout" src="${asset('/art/' + (id === 'dawn' ? 'town' : pitched(id) ? theater[id] : id) + '.webp')}" alt="">`
}
export function council(g: Game, show: Show, action: Action, cost: (c: Cost) => string) {
  const { s, battle: b } = g
  const w = s.war
  const tally = countArmy(s) + ' / ' + capacity(s) + ' soldiers'
  const back = action('council', 'War council')
  const dawn = missionsData.dawn
  const report = (id: Mission) =>
    `<div class="report">${pitched(id) ? crest(missionsData[id].art) : bust(missionsData[id].art)}<p>${outcome(g, id)}</p></div><p class="spoils">${missionsData[id].reward}</p>`
  if (g.page === 'routed') {
    show(
      'The standard fell',
      '<p>The guard got the last families out in time. Your soldiers have regrouped. Keep them close to the blue flag and draw the dragon away between charges.</p>',
      back,
      'Crownstead · Retreat',
    )
    return
  }
  if (g.page === 'victory' && w.active) {
    const m = w.active
    if (g.has('won-' + m)) {
      show(
        'Drill complete',
        `<p>Your company cleared ${missionsData[m].name}. Treaties and campaign rewards are unchanged.</p>`,
        action('claim', 'Return to council'),
        'Training · ' + missionsData[m].title,
      )
      return
    }
    const choice = isSiege(m)
    const reinforcements = m === 'redwall' ? 'a pikeman and a longbow' : 'a pikeman and a chaplain'
    show(
      missionsData[m].name,
      report(m) +
        (choice
          ? `<p>Set permanent terms. An ally sends ${reinforcements} for the last stand. Tribute adds 12 gold every dawn.</p>`
          : ''),
      choice
        ? action('ally', 'Sign alliance') + action('tribute', 'Demand tribute')
        : action('claim', 'Return to council'),
      'Victory · ' + missionsData[m].title,
    )
    return
  }
  if (b) {
    const m = missionsData[b.id]
    show(
      'Field orders',
      `<p>${m.orders}</p><p><b>${b.armyAlive.length} of ${b.army.length} soldiers standing</b> · ${b.orderLabel}</p>
     <p>Press T to cycle between escort, charge and holding ground. V rallies your troops, restoring health and speeding up their attacks for five seconds. Z parries a strike or reflects a bolt.</p>
     <p>Retreat ends the mission. Your recruits stay with you. Reloading restarts the current phase.</p>`,
      action('back', 'Resume') + action('withdraw', 'Retreat'),
      m.name + ' · ' + m.title,
    )
    return
  }
  if (g.page === 'brief') {
    const m = missionsData[g.briefing]
    if (g.has('won-' + g.briefing)) {
      show(
        m.name,
        scene(g.briefing) +
          `<p>${m.orders}</p><p class="spoils">Replay with your current army. Enemies have 35% more health. Your treaties stand and no additional rewards are paid.</p>`,
        action('march', 'Start drill') + back,
        'Training · ' + m.title,
      )
      return
    }
    show(
      m.title,
      scene(g.briefing) +
        (pitched(g.briefing)
          ? `<p class="spoils">${countArmy(g.s) + 42 + sworn(g).length * 6} allied troops · ${g.briefing === 'eclipse' ? 72 : 63} imperial troops · Start in Charge</p>`
          : '') +
        `<p class="quote">${m.line}</p><p>${m.orders}</p><p class="spoils">${m.reward}</p>`,
      action('march', 'Deploy army') + back,
      m.type + ' · ' + m.name,
    )
    return
  }
  if (g.page === 'recruit') {
    const full = countArmy(s) >= capacity(s)
    show(
      'Muster the army',
      units
        .map((k, i) => {
          const u = company[k]
          return `<article class="troop">${bust(i)}<div><strong>${u.name} × ${w.roster[k]}</strong><p>${u.description}</p>${cost(u.cost)}</div><div class="draft">${countArmy(s) > 4 && w.roster[k] ? action('retire-' + k, 'Release') : ''}${action('enlist-' + k, full ? 'Full' : 'Recruit', full || !g.afford(u.cost))}</div></article>`
        })
        .join('') +
        `<p>Each barracks rank adds three places and 20 health per soldier. Wounded troops recover after each mission. Releasing soldiers frees a place without refunding supplies.</p>`,
      back + action('kingdom', 'Kingdom'),
      tally + ' · Crownstead',
    )
    return
  }
  if (!g.has('muster') || s.zone !== 'town') {
    const here = s.zone === 'town',
      ready = here && g.has('charter')
    const help = !g.has('lodge')
      ? 'Build the hearth lodge in Briar Glen, then travel to Crownstead.'
      : !here
        ? 'Travel to Crownstead to meet the war council.'
        : !ready
          ? 'Speak with Ysra at the fountain to found Crownstead first.'
          : 'Two pikemen, a longbow and a chaplain stand ready. Take command to receive two tonics and open both fronts.'
    show(
      'War council',
      `<div class="banners">${scene('redwall')}${scene('ivywall')}</div><p class="quote">“The banner over the pass is ours. The orders under it are written in my hand. I never sent them.”</p><p>Ysra brings word of two marching armies. Redwake and Thornmere both believe Crownstead has declared war.</p><p class="spoils">${help}</p>`,
      (ready
        ? action('muster', 'Raise the banner')
        : here || !g.has('lodge')
          ? action('track', 'Follow objective')
          : action('atlas', 'World atlas')) + action('back', 'Close'),
      'The False Oath · A summons',
    )
    return
  }
  function front(id: 'redwall' | 'ivywall') {
    const first = id === 'redwall' ? 'vault' : 'abbey'
    const treaty = w[id]
    const status =
      treaty === 'rival' ? 'Rival' : treaty === 'ally' ? 'Ally · +2 soldiers' : 'Tribute · +12 gold'
    const row = (m: Mission) => {
      const d = missionsData[m],
        done = g.has('won-' + m)
      return `<div class="operation">${bust(d.art)}<div><small>${d.type}</small><strong>${m === id ? d.title : d.name}</strong></div>${action('brief-' + m, done ? 'Drill' : missionReady(g, m) ? 'Scout' : 'Locked', !canMarch(g, m))}</div>`
    }
    return `<div class="front">${scene(id)}<div class="crest"><b>${missionsData[id].name}</b><span>${status}</span></div>${row(first)}${row(id)}</div>`
  }
  const done = missions.filter((id) => !pitched(id) && g.has('won-' + id)).length
  const campaign = `<div class="sunhead"><b>Royal armies</b><span>${sworn(g).length}/3 pacts · ${fronts.filter((id) => g.has('won-' + id)).length}/3 victories</span></div><p>Win a pact in each kingdom to add six soldiers to the 42 royal troops and your own recruits. The first two victories open the road to the Emperor.</p>
  <div class="sunfronts">${crowns
    .map((z) => {
      const { mission: id, name } = courts[z],
        m = missionsData[id]
      const ready = canMarch(g, id),
        signed = g.has(m.unlock)
      return `<div class="front">${scene(id)}<div class="operation">${crest(m.art)}<div><strong>${areas[z]}</strong><small>${!signed ? 'Visit ' + name : !ready ? 'Win both fronts' : m.title}</small></div></div>${!signed ? action('pin-' + z, 'Find on atlas') : action('brief-' + id, g.has('won-' + id) ? 'Drill' : ready ? 'Scout' : 'Locked', !ready)}</div>`
    })
    .join('')}</div>`
  const final = g.has('won-dawn')
    ? report('dawn') + action('brief-dawn', 'Replay the last stand')
    : `<div class="operation lastStand">${bust(14)}<div><strong>${dawn.title}</strong><p>${missionReady(g, 'dawn') ? 'The Oath Eater descends on Crownstead.' : 'Set terms with both rulers to unlock the last stand.'}</p></div>${action('brief-dawn', 'Defend', !missionReady(g, 'dawn'))}</div>`
  show(
    'War council',
    `<div class="campaigns">${action('oath-front', 'The False Oath', !g.sunCouncil)}${action('sun-front', 'The Borrowed Sun', g.sunCouncil)}</div>` +
      (g.sunCouncil ? campaign : `<div class="fronts">${front('redwall')}${front('ivywall')}</div>${final}`),
    action('recruit', 'Army · ' + countArmy(s) + '/' + capacity(s)) +
      action('kingdom', 'Kingdom') +
      action('back', 'Close'),
    g.sunCouncil
      ? 'The Borrowed Sun · ' + (countArmy(s) + 42 + sworn(g).length * 6) + ' allied troops'
      : 'The False Oath · ' + done + ' of 5 victories',
  )
}
