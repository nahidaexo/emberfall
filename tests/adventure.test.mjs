import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Game, readSave } from '../src/game.ts'
import { dist, pt, buildings } from '../src/world.ts'

function advance(g, seconds, attack = false) {
  for (let i = 0; i < seconds * 60 && !g.page; i++) g.update(1 / 60, 0, 0, attack)
}
function follow(g) {
  g.track()
  advance(g, 6)
}
function reach(g, id) {
  const target = g.markers.find((m) => m.id === id)
  assert.ok(target, id)
  g.walkTo(target, id)
  advance(g, 8)
  assert.ok(dist(g.p, target) < 98, 'reach ' + id)
}
function freshCamp() {
  const g = new Game()
  follow(g)
  assert.equal(g.page, 'bram')
  g.choose('accept')
  follow(g)
  follow(g)
  assert.equal(g.s.bag.wood, 6)
  assert.equal(g.s.bag.stone, 4)
  follow(g)
  assert.equal(g.page, 'build')
  g.build('lodge')
  assert.equal(g.s.hp, 120)
  assert.equal(g.s.bag.wood, 0)
  return g
}
function fight(g, group) {
  for (let n = 0; n < 3000; n++) {
    const foes = g.foes.filter((f) => f.id.startsWith(g.shielded ? 'wing' : group))
    if (!foes.length) return
    const closest = g.nearest(foes)
    if (g.intent !== closest.id) g.walkTo(closest, closest.id)
    if (g.s.hp < 58 && g.s.bag.potions) g.drink()
    if (dist(closest, g.p) < 150 && g.pulseCd <= 0) g.pulse()
    g.update(1 / 60)
    assert.notEqual(g.page, 'fallen')
  }
  assert.fail('stalled at ' + group)
}
test('quest routing, optional fox, renewables, upgrades and one-time chests', () => {
  const g = freshCamp()
  reach(g, 'campherbs0')
  reach(g, 'fox')
  g.choose('adopt')
  assert.ok(g.has('pip'))
  reach(g, 'gladeChest')
  reach(g, 'fire')
  g.choose('rest')
  assert.equal(g.day, 2)
  assert.deepEqual(g.s.collected, ['gladeChest'])
  reach(g, 'campwood0')
  reach(g, 'campwood1')
  reach(g, 'campstone0')
  reach(g, 'campstone1')
  g.build('smithy')
  assert.ok(g.has('smithy'))
  reach(g, 'campstone2')
  const old = g.damage
  g.craft('forge')
  assert.equal(g.damage, old + 7)
  assert.deepEqual(readSave(JSON.stringify(g.s)), g.s)
})
for (const [boon, ending] of [
  ['oak', 'ring'],
  ['flame', 'break'],
]) {
  test('campaign through ' + ending + ' ending, then trials', () => {
    const g = freshCamp()
    follow(g)
    assert.equal(g.page, 'travel')
    g.choose('travel')
    assert.equal(g.s.zone, 'woods')
    fight(g, 'elin-')
    follow(g)
    assert.equal(g.page, 'elin')
    g.choose(boon)
    for (const id of ['south', 'eastSeal']) {
      fight(g, id + '-')
      follow(g)
      assert.ok(g.has(id))
    }
    follow(g)
    g.choose('travel')
    assert.equal(g.s.zone, 'citadel')
    follow(g)
    assert.equal(g.page, 'knight')
    g.choose('fight')
    fight(g, 'king')
    follow(g)
    assert.equal(g.page, 'fate')
    g.choose(ending)
    assert.equal(g.s.ending, ending)
    assert.equal(g.page, 'ending')
    const loaded = new Game(readSave(JSON.stringify(g.s)))
    follow(loaded)
    assert.equal(loaded.page, 'survival')
    loaded.choose('trial')
    assert.equal(loaded.s.wave, 1)
    for (const f of [...loaded.foes]) loaded.harm(f, 1000, false)
    assert.equal(loaded.s.wave, 2)
    assert.equal(loaded.s.record, 1)
  })
}
test('a dash cannot cross the river and prevents incoming damage', () => {
  const g = new Game()
  g.s.hero = pt(1050, 380)
  g.started = true
  g.dodge(1, 0)
  advance(g, 0.2)
  assert.ok(g.can(g.p))
  assert.ok(g.p.x < 1100)
  g.damageHero(15, pt(1000, 400))
  assert.equal(g.s.hp, 100)
  advance(g, 0.35)
  g.damageHero(15, pt(1000, 400))
  assert.equal(g.s.hp, 85)
  g.drink()
  assert.equal(g.s.hp, 100)
})
test('bow fires projectiles and hits at range, nova cooldown prevents spam', () => {
  const g = new Game()
  g.started = true
  g.weapon = 2
  g.spawn('shade', 'dummy', 970, 560)
  g.attack()
  assert.equal(g.shots.length, 1)
  advance(g, 0.4)
  assert.ok(g.foes[0].hp < 85)
  g.pulse()
  g.pulse()
  assert.equal(g.energy, 65)
  g.open('pause')
  const t = g.time
  g.update(1)
  assert.equal(g.time, t)
})
test('invalid saves are rejected and defeat can always return to camp', () => {
  const g = freshCamp()
  assert.equal(readSave('bad json'), null)
  assert.equal(readSave(JSON.stringify({ ...g.s, hero: pt(0, 0) })), null)
  assert.equal(readSave(JSON.stringify({ ...g.s, version: 2 })), null)
  g.travel('woods')
  advance(g, 1.2)
  g.damageHero(999, pt(0, 0))
  const loaded = new Game(readSave(JSON.stringify(g.s)))
  assert.equal(loaded.page, 'fallen')
  loaded.choose('revive')
  assert.equal(loaded.s.zone, 'camp')
  assert.equal(loaded.s.hp, loaded.maxHp)
  assert.ok(loaded.has('lodge'))
})
test('paths stay navigable between landmarks before and after all buildings', () => {
  for (const built of [[], [...buildings]]) {
    const g = new Game()
    g.s.built = built
    const markers = g.markers
    for (const a of markers)
      for (const b of markers) {
        if (!g.can(a) || a === b) continue
        g.s.hero = pt(a.x, a.y)
        g.walkTo(b)
        for (let i = 0; g.path.length && i < 360; i++) g.update(1 / 40)
        assert.ok(dist(g.p, b) < 76, a.id + ' to ' + b.id)
      }
  }
})
test('every guardian and arena wave spawns on navigable terrain', () => {
  const g = new Game()
  g.travel('woods')
  for (const f of g.foes) assert.ok(g.can(f), f.id)
  g.travel('citadel')
  for (let n = 1; n <= 64; n++) {
    g.s.wave = n
    g.populate()
    for (const f of g.foes) assert.ok(g.can(f), f.id)
  }
})
test('last-moment dodge refunds stamina and sets up one finisher', () => {
  const g = new Game()
  g.started = true
  g.spawn('wolf', 'timing', g.p.x + 45, g.p.y)
  advance(g, 0.9)
  assert.ok(g.foes[0].wind > 0)
  g.dodge(-1, 0)
  assert.equal(g.energy, 100)
  assert.ok(g.counter > 0)
  advance(g, 0.23)
  assert.equal(g.s.hp, g.maxHp)
  g.weapon = 2
  g.attack()
  assert.equal(g.shots.length, 3)
  assert.equal(g.counter, 0)
})
test('trial gifts apply only for the chosen ending', () => {
  for (const ending of ['ring', 'break']) {
    const g = new Game()
    g.s.ending = ending
    g.s.wave = 1
    g.s.hp = 40
    g.pulseCd = 5
    g.spawn('wolf', 'one', 766, 430)
    g.spawn('wolf', 'two', 776, 420)
    g.harm(g.foes[0], 100, false)
    assert.equal(g.s.hp, ending === 'break' ? 49 : 40)
    assert.equal(g.pulseCd, ending === 'ring' ? 2 : 5)
  }
})
