import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Game, readSave } from '../src/game.ts'
import { dist, crowns, areas, spots, relations } from '../src/world.ts'
import { royalAction, royalAudience, courts, sworn } from '../src/sun.ts'
import { fronts, warAction, missionReady, canMarch } from '../src/campaign.ts'
import { regionalAction, travelRule, yields } from '../src/realm.ts'
import { isBoss, pattern } from '../src/encounters.ts'

function ready() {
  const g = new Game()
  g.s.built.push('lodge')
  g.s.flags.push('bram', 'charter')
  g.travel('town')
  g.open('council')
  warAction(g, 'muster')
  g.open(null)
  return g
}
function resume(g) {
  const save = readSave(JSON.stringify(g.s))
  assert.ok(save)
  return new Game(save)
}
function takeRoad(g, z) {
  assert.equal(travelRule(g, z), '')
  g.open('atlas')
  regionalAction(g, 'go-' + z)
  assert.equal(g.page, 'travel')
  g.choose('travel')
  assert.equal(g.s.zone, z)
}
function answer(g, z) {
  const id = royalAudience(g, z).choices[0]?.[0]
  assert.ok(id)
  regionalAction(g, id)
  assert.equal(g.page, null)
  assert.ok(g.has(id))
}
test('all royal roads lead both ways and quests grant one pact each across saves', () => {
  let g = ready()
  assert.equal(Object.keys(areas).length, 24)
  for (const z of crowns) {
    for (const k of relations[z]) {
      assert.ok(relations[k].includes(z))
      assert.ok(spots[k].some((m) => m.id === 'to-' + z))
      assert.ok(spots[z].some((m) => m.id === 'to-' + k))
    }
    takeRoad(g, z)
    assert.equal(g.objective[2], courts[z].lord)
    assert.equal(missionReady(g, courts[z].mission), false)
    g = resume(g)
    for (let i = 0; i < 9500 && !g.has('pact-' + z); i++) {
      if (g.page === 'story') {
        answer(g, z)
        continue
      }
      assert.equal(g.page, null, z + ' ' + g.objective)
      if (!g.intent) g.track()
      if (g.s.hp < g.maxHp - 42 && g.s.bag.potions) g.drink()
      if (g.energy > 34 && g.pulseCd <= 0 && g.nearest(g.foes, 179)) g.pulse()
      if (g.foes.some((f) => f.wind > 0 && f.wind < 0.16 && dist(f.target, g.p) < 113)) g.parry()
      g.update(1 / 60, 0, 0, !!g.nearest(g.foes, 100))
      if (i === 450) g = resume(g)
    }
    assert.equal(g.objective[2], 'to-town', z + ' ' + g.objective)
    assert.ok(g.has('pact-' + z))
    assert.deepEqual(royalAudience(g, z).choices, [])
    assert.ok(!g.escorting)
    g = resume(g)
  }
  assert.equal(g.has('vixen'), true)
  assert.equal(g.foes.some(isBoss), false)
  assert.deepEqual(sworn(g), crowns)
  takeRoad(g, 'town')
  assert.ok(missionReady(g, 'dunes') && missionReady(g, 'pass'))
  assert.equal(missionReady(g, 'eclipse'), false)
})
test('lantern order, caravan guards and mirror conditions gate progression', () => {
  const g = ready()
  const use = (id) =>
    royalAction(
      g,
      g.markers.find((m) => m.id === id),
    )
  g.travel('grove')
  use('dusk')
  assert.ok(!g.has('dusk'))
  g.flag('sui')
  use('dusk')
  assert.ok(g.has('dusk'))
  use('sunrise')
  assert.ok(!g.has('dusk') && !g.has('sunrise'))
  g.travel('reach')
  g.flag('navid')
  use('caravan')
  assert.ok(!g.has('caravan'))
  g.foes = []
  use('well')
  assert.ok(!g.has('well'))
  use('caravan')
  assert.ok(resume(g).escorting)
  g.travel('mere')
  g.flag('oren')
  use('winter')
  use('glass')
  assert.ok(!g.has('glass'))
  use('spring')
  use('glass')
  assert.equal(resume(g).foes.filter(isBoss).length, 1)
})
function deploy(g, m) {
  g.open('council')
  warAction(g, 'brief-' + m)
  assert.equal(g.page, 'brief')
  warAction(g, 'march')
  assert.equal(g.battle.id, m)
  assert.ok([...g.battle.army, ...g.foes, ...g.markers, g.p].every((p) => g.can(p)))
  assert.equal(g.battle.orderLabel, 'Charge')
}
for (const m of fronts)
  test('full battle and commander with the starting company · ' + m, (t) => {
    // Exercise a full fight without depending on a lucky critical hit or a random phase change.
    t.mock.method(Math, 'random', () => 0.5)
    const g = ready(),
      s = g.s
    if (m === 'eclipse') s.flags.push('won-dunes', 'won-pass', 'pact-grove', 'pact-mere', 'pact-reach')
    else s.flags.push('pact-' + (m === 'pass' ? 'grove' : 'reach'))
    s.xp = m === 'eclipse' ? 760 : 145
    s.hp = g.maxHp
    s.bag.potions = 3
    const power = g.damage,
      health = g.maxHp,
      income = yields(s).gold
    deploy(g, m)
    const b = g.battle
    assert.equal(b.army.length, m === 'eclipse' ? 64 : 52)
    assert.equal(g.foes.length, m === 'eclipse' ? 72 : 63)
    let boss = false
    for (let i = 0; i < 6600 && !g.page; i++) {
      const near = g.markers.some((p) => dist(p, g.p) < 92)
      if (!g.intent && !near) g.track()
      if (g.s.hp < g.maxHp - 43) g.drink()
      if (!b.rallyCd && i > 180) b.command('rally')
      if (g.foes.some((f) => f.wind > 0 && f.wind < 0.16 && dist(f.target, g.p) < 113)) g.parry()
      if (g.energy > 35 && g.pulseCd < 0.01 && g.nearest(g.foes, 189)) g.pulse()
      g.update(1 / 60, 0, 0, near)
      if (!boss && b.bossPhase) {
        boss = true
        const loaded = resume(g)
        assert.equal(loaded.foes.filter(isBoss).length, 1)
        assert.equal(loaded.markers.length, 0)
      }
    }
    assert.equal(boss, true)
    assert.equal(g.page, 'victory', g.objective.join(' '))
    const saved = resume(g)
    assert.equal(saved.page, 'victory')
    warAction(saved, 'claim')
    assert.ok(saved.has('won-' + m))
    assert.ok(canMarch(saved, m) && !missionReady(saved, m))
    assert.equal(saved.damage - power, m === 'pass' ? 8 : 3)
    assert.equal(saved.maxHp - health, m === 'eclipse' ? 38 : 8)
    assert.equal(yields(saved.s).gold - income, m === 'dunes' ? 10 : 0)
    assert.equal(saved.battle, undefined)
  })
test('144 combatants, capped reinforcements and a safe withdrawal', () => {
  const g = ready()
  g.s.flags.push('won-dunes', 'won-pass', 'pact-grove', 'pact-mere', 'pact-reach')
  g.s.realm.ranks.barracks = 2
  g.s.war.roster = { guard: 6, bow: 4, medic: 2 }
  deploy(g, 'eclipse')
  assert.equal(g.foes.length + g.battle.army.length, 144)
  g.battle.command('order')
  assert.equal(g.battle.orderLabel, 'Hold')
  g.update(1 / 60)
  const s = resume(g)
  assert.equal(s.battle.army.length, 72)
  s.open('council')
  warAction(s, 'withdraw')
  assert.equal(s.s.zone, 'town')
  assert.deepEqual(s.s.war.roster, g.s.war.roster)
  assert.ok(!s.has('won-eclipse'))
})
test('attack poses use their own clock and all four new bosses change attack patterns', () => {
  const g = ready()
  g.started = true
  for (const weapon of [0, 1, 2]) {
    g.weapon = weapon
    g.attack()
    assert.equal(g.stroke.weapon, weapon)
    g.weapon = 0
    assert.equal(g.stroke.weapon, weapon)
    for (let i = 0; i < 50; i++) g.update(1 / 60)
    assert.equal(g.stroke, undefined)
  }
  for (const kind of ['raven', 'vixen', 'emperor', 'scorpion']) {
    g.spawn(kind, kind, 999, 888)
    const f = g.foes.at(-1)
    f.turn = 1
    const a = pattern(f)
    f.turn++
    const b = pattern(f)
    assert.notDeepEqual(a, b)
    assert.ok(isBoss(f))
  }
})
