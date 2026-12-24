import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Game, newGame, readSave } from '../src/game.ts'
import { district, dist, spots } from '../src/world.ts'
import { dawn, population, provinces, regionalAction, travelRule, yields } from '../src/realm.ts'
import { audience, chronicles } from '../src/chronicle.ts'
import { isBoss, pattern, threatens } from '../src/encounters.ts'

function afterLodge() {
  const s = newGame()
  s.built.push('lodge')
  s.flags.push('bram')
  s.hp = 120
  return new Game(s)
}
function reload(g) {
  const s = readSave(JSON.stringify(g.s))
  assert.ok(s)
  return new Game(s)
}
function reach(g, id) {
  const m = g.markers.find((m) => m.id === id)
  assert.ok(m, 'missing ' + id)
  assert.equal(g.page, null)
  if (g.objective[2] === id) g.track()
  else g.walkTo(m, id)
  for (let i = 0; i < 1200 && g.intent; i++) g.update(1 / 60)
  assert.equal(g.intent, '', 'stalled at ' + id)
  assert.ok(dist(g.p, m) < 98, 'unreachable ' + id)
  assert.notEqual(g.page, 'fallen')
}
function say(g, id, answer) {
  reach(g, id)
  assert.equal(g.page, 'story')
  assert.ok(
    audience(g).choices.some(([k]) => k === answer),
    answer,
  )
  regionalAction(g, answer)
  assert.equal(g.page, null)
}
function atlas(g, z) {
  g.open('atlas')
  regionalAction(g, 'go-' + z)
  assert.equal(g.page, 'travel', 'travel to ' + z)
  g.choose('travel')
  assert.equal(g.s.zone, z)
  assert.ok(g.can(g.p))
}
function road(g, z) {
  reach(g, 'to-' + z)
  assert.equal(g.page, 'travel')
  g.choose('travel')
  assert.equal(g.s.zone, z)
}
function build(g, b) {
  const rank = g.s.realm.ranks[b]
  g.open('kingdom')
  regionalAction(g, 'raise-' + b)
  assert.equal(g.s.realm.ranks[b], rank + 1, b)
  assert.equal(g.page, null)
}
function rest(g) {
  g.open('fire')
  g.choose('rest')
}
function clear(g) {
  for (let i = 0; i < 7000 && g.foes.length; i++) {
    const target = g.nearest(g.foes)
    if (g.intent !== target.id) g.walkTo(target, target.id)
    if (g.s.hp < 65 && g.s.bag.potions) g.drink()
    if (g.pulseCd <= 0 && g.energy >= 35 && dist(g.p, target) < 168) g.pulse()
    g.update(1 / 60)
    assert.notEqual(g.page, 'fallen', 'lost to ' + target.kind)
  }
  assert.equal(g.foes.length, 0, 'stalled in ' + g.s.zone + ' at ' + g.intent)
}
test('pre-expansion saves keep the completed campaign and acquire a valid district', () => {
  const legacy = newGame()
  delete legacy.realm
  Object.assign(legacy, { built: ['lodge', 'tower'], ending: 'ring', minutes: 4500, xp: 611, record: 8 })
  const loaded = readSave(JSON.stringify(legacy))
  assert.deepEqual({ ...loaded, realm: undefined }, { ...legacy, realm: undefined })
  assert.equal(loaded.realm.lastDawn, 3)
  assert.equal(loaded.realm.ranks.market, 0)
  loaded.realm.ranks.farm = 3
  assert.equal(readSave(JSON.stringify(loaded)), null)
})
test('every new sign, plot, pickup and speaker is reachable and all patrols start on land', () => {
  for (const zone of provinces) {
    const g = afterLodge()
    g.travel(zone)
    for (const f of g.foes) assert.ok(g.can(f), f.id)
    g.foes = []
    for (const m of spots[zone]) {
      g.open(null)
      reach(g, m.id)
      assert.ok(g.can(g.p))
    }
  }
})
test('atlas gates and physical roads agree and the tower connects discovered lands', () => {
  const g = new Game()
  assert.match(travelRule(g, 'town'), /lodge/)
  reach(g, 'to-town')
  assert.equal(g.page, null)
  g.s.built.push('lodge')
  assert.match(travelRule(g, 'frost'), /connecting/)
  assert.match(travelRule(g, 'sky'), /keys/)
  assert.match(travelRule(g, 'citadel'), /seals/)
  road(g, 'town')
  atlas(g, 'frost')
  atlas(g, 'town')
  atlas(g, 'camp')
  assert.ok(travelRule(g, 'frost'))
  g.s.built.push('tower')
  assert.equal(travelRule(g, 'frost'), '')
  atlas(g, 'frost')
  assert.ok(travelRule(g, 'sky'))
})
test('plots, production, midnight, rest, ranks and trade conserve supplies across saves', () => {
  let g = afterLodge()
  atlas(g, 'town')
  reach(g, 'market')
  assert.equal(g.page, 'kingdom')
  regionalAction(g, 'raise-mill')
  assert.equal(g.s.realm.ranks.mill, 0)
  g.open(null)
  say(g, 'ysra', 'charter')
  build(g, 'mill')
  build(g, 'quarry')
  const before = structuredClone(g.s.bag)
  g.open('kingdom')
  regionalAction(g, 'raise-castle')
  regionalAction(g, 'raise-mill')
  assert.deepEqual(g.s.bag, before)
  g.open(null)
  g.s.minutes = 1439.99
  g.update(0.02)
  assert.deepEqual(g.s.bag, before)
  g.s.minutes = 1799.99
  g.update(0.02)
  assert.equal(g.s.bag.wood, before.wood + 4)
  assert.equal(g.s.bag.stone, before.stone + 3)
  g = reload(g)
  dawn(g)
  assert.equal(g.s.bag.wood, before.wood + 4)
  rest(g)
  build(g, 'market')
  reach(g, 'market')
  assert.equal(g.page, 'market')
  const { gold, wood } = g.s.bag
  regionalAction(g, 'buy-wood')
  assert.equal(g.s.bag.gold, gold - 4)
  assert.equal(g.s.bag.wood, wood + 3)
  g.open(null)
  for (let i = 0; i < 40; i++) rest(g)
  for (const b of district) if (!g.s.realm.ranks[b]) build(g, b)
  for (const b of district) if (b !== 'castle') build(g, b)
  g.open('kingdom')
  regionalAction(g, 'raise-castle')
  assert.equal(g.s.realm.ranks.castle, 1)
  g.flag('owl')
  build(g, 'castle')
  assert.equal(population(g.s), 65)
  assert.deepEqual(yields(g.s), { wood: 8, stone: 6, herbs: 4, gold: 12, potions: 0 })
  for (const b of district) {
    const plot = spots.town.find((m) => m.id === b)
    assert.ok(!g.can(plot))
    reach(g, b)
    assert.equal(g.page, b === 'market' ? 'market' : 'kingdom')
    g.open(null)
  }
  assert.deepEqual(reload(g).s, g.s)
})
test('both sky keys, seven quests, three bosses and both permanent charters', () => {
  let g = afterLodge()
  g.s.built.push('smithy', 'tower')
  g.s.boon = 'oak'
  g.s.xp = 310
  g.s.gear = 2
  g.flag('pip')
  road(g, 'town')
  say(g, 'ysra', 'charter')
  reach(g, 'letter')
  build(g, 'mill')
  build(g, 'quarry')
  rest(g)
  road(g, 'coast')
  for (const [zone, npc, key, signal, boss, letter] of [
    ['coast', 'mara', 'shell', 'tide', 'serpent', 'log'],
    ['frost', 'tor', 'ice', 'mine', 'stag', 'reply'],
  ]) {
    assert.equal(g.s.zone, zone)
    say(g, npc, npc)
    clear(g)
    reach(g, letter)
    reach(g, signal)
    assert.equal(g.foes.length, 0)
    for (let i = 0; i < 3; i++) {
      assert.ok(g.objective[2].startsWith(key))
      reach(g, g.objective[2])
    }
    reach(g, signal)
    g = reload(g)
    assert.equal(g.foes.length, 1)
    const f = g.foes[0]
    assert.ok(isBoss(f) && g.can(f))
    assert.equal(f.kind, boss)
    clear(g)
    assert.ok(f.enraged)
    assert.ok(travelRule(g, 'sky'))
    say(g, npc, npc + 'Thanks')
    assert.equal(reload(g).foes.length, 0)
    if (zone === 'coast') {
      road(g, 'town')
      for (let i = 0; i < 6; i++) rest(g)
      build(g, 'market')
      build(g, 'barracks')
      build(g, 'castle')
      road(g, 'frost')
    }
  }
  road(g, 'sky')
  say(g, 'lio', 'lio')
  clear(g)
  reach(g, 'rising')
  reach(g, 'west')
  assert.equal(g.s.realm.stars, 0)
  for (const id of ['rising', 'low', 'west', 'orrery']) {
    assert.equal(g.objective[2], id)
    reach(g, id)
    g = reload(g)
  }
  assert.equal(g.foes[0].kind, 'owl')
  clear(g)
  assert.ok(g.has('owl'))
  road(g, 'town')
  say(g, 'ysra', 'courier')
  const other = reload(g)
  const power = g.damage
  say(g, 'ysra', 'vanguard')
  assert.equal(g.damage, power + 7)
  say(other, 'ysra', 'shelter')
  const pots = other.s.bag.potions
  rest(other)
  assert.equal(other.s.bag.potions, pots + 1)
  for (const game of [g, other]) {
    assert.ok(chronicles(reload(game)).every(([, , done]) => done))
    reach(game, 'ysra')
    assert.ok(
      !audience(game).choices.some(([id]) => id === 'courier' || id === 'shelter' || id === 'vanguard'),
    )
  }
})
test('boss charge, tidal pools and eclipse blasts match the telegraphed danger zones', () => {
  const g = afterLodge()
  g.spawn('stag', 'stag', 100, 100)
  const f = g.foes[0]
  Object.assign(f, { target: { x: 300, y: 100 }, radius: 58, turn: 1 })
  assert.ok(threatens(f, { x: 175, y: 150 }))
  assert.ok(!threatens(f, { x: 175, y: 160 }))
  Object.assign(f, { kind: 'serpent', turn: 2 })
  assert.equal(pattern(f).circles.length, 3)
  assert.ok(threatens(f, { x: 300, y: 232 }))
  Object.assign(f, { kind: 'owl', turn: 3 })
  assert.equal(pattern(f).circles.length, 5)
  f.turn = 1
  assert.equal(pattern(f).angles.length, 12)
  f.enraged = true
  assert.equal(pattern(f).angles.length, 18)
  assert.ok(threatens(f, f.target))
})

test('trials rotate conquered guardians without awarding campaign flags', () => {
  const g = afterLodge()
  g.s.ending = 'break'
  g.travel('citadel')
  g.s.wave = 8
  g.populate()
  assert.equal(g.foes[0].kind, 'king')
  g.s.flags.push('serpent', 'stag', 'owl')
  for (const [index, kind] of ['king', 'serpent', 'stag', 'owl', 'king'].entries()) {
    g.s.wave = (index + 1) * 4
    g.populate()
    const f = g.foes[0]
    assert.equal(f.kind, kind)
    assert.ok(g.foes.every((foe) => g.can(foe)))
    g.updateEnemy(g.foes[1], 1 / 60)
    assert.ok(g.foes[1].active)
    const flags = [...g.s.flags]
    g.harm(f, f.max, false)
    assert.deepEqual(g.s.flags, flags)
    assert.deepEqual(g.s.dead, [])
  }
})

test('Pip arrives beside Rowan on open ground, including after reloading', () => {
  const g = afterLodge()
  g.flag('pip')
  for (const z of ['camp', 'woods', 'citadel', ...provinces]) {
    g.travel(z)
    for (const game of [g, reload(g)]) {
      assert.ok(game.can(game.pet))
      assert.ok(dist(game.p, game.pet) > 45)
    }
  }
})
