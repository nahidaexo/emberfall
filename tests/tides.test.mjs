import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Game, readSave, newGame } from '../src/game.ts'
import { islands, armySize, newFleet } from '../src/sea.ts'
import { harborAction, homecoming, hearthSong, prologue } from '../src/harbor.ts'
import { beginRun } from '../src/expedition.ts'
import { isBoss, pattern } from '../src/encounters.ts'
import { conquestDawn } from '../src/conquest.ts'
import { ports } from '../src/ports.ts'
import { dist } from '../src/world.ts'

function resume(g) {
  const save = readSave(JSON.stringify(g.s))
  assert.ok(save)
  const copy = new Game(save)
  copy.started = true
  return copy
}
function sail(g) {
  const n = g.grand.naval
  for (let j = 0; j < 2700 && g.grand; j++) {
    const t = n.target
    if (n.hero.hp < n.hero.max - 100) n.command('drink')
    if (t) n.command('pulse')
    if (t && dist(n.hero, t) > 425) g.update(1 / 30, t.x - n.hero.x, t.y - n.hero.y, true)
    else g.update(1 / 30, 0, 0, true)
  }
  assert.equal(n.ended, 'won', n.title)
  assert.equal(g.page, 'harbor')
  if (n.index === 0) assert.ok(n.merchant.hp > 0 && n.merchant.x >= 2750)
  if (n.index === 2) assert.equal(n.wave, 2)
}
function follow(g) {
  const id = g.objective[2]
  assert.ok(
    g.markers.some((m) => m.id === id),
    id,
  )
  g.track()
  for (let j = 0; j < 450 && g.intent && !g.page; j++) g.update(1 / 30)
  assert.equal(g.intent, '', id + ' unreachable')
}
test('all twelve objectives from a new voyage, including real ship combat, rallies, tracked puzzles and save checkpoints', () => {
  let g = new Game()
  for (const i of [0, 1, 2, 3]) {
    g.open('harbor')
    harborAction(g, 'sea-select-' + i)
    harborAction(g, 'sea-run-0')
    g = resume(g)
    sail(g)
    assert.equal(g.s.conquest.sea.chapter[i], 1)
    harborAction(g, 'sea-run-1')
    g = resume(g)
    assert.deepEqual(g.grand.army.count, [armySize(i), armySize(i)])
    for (let j = 0; j < 2100 && g.grand && !g.page; j++) {
      if (!g.grand.army.rallyCd) g.grand.command('rally')
      g.update(1 / 30, 0, 0, true)
    }
    assert.equal(g.s.conquest.sea.chapter[i], 2, islands[i].name + ' ' + g.notice)
    assert.equal(g.s.zone, ports[i])
    assert.ok(g.s.realm.visited.includes(ports[i]))
    harborAction(g, 'sea-run-2')
    assert.ok(g.foes.length >= 5)
    for (const f of [...g.foes]) g.harm(f, f.hp, false)
    follow(g)
    g = resume(g)
    assert.equal(g.grand.run.stage, 1)
    for (let j = 0; j < 7 && g.grand.run.stage === 1; j++) follow(g)
    assert.equal(g.grand.run.stage, 2)
    g = resume(g)
    const boss = g.foes[0]
    assert.ok(isBoss(boss))
    assert.equal(boss.kind, islands[i].boss)
    const p = pattern(boss)
    g.harm(boss, Math.ceil(boss.max * 0.55), false)
    for (let j = 0; j < 135; j++) g.update(1 / 30)
    assert.ok(boss.enraged && boss.turn > 0)
    assert.notDeepEqual(pattern(boss), p)
    g.harm(boss, boss.max, false)
    follow(g)
    assert.equal(g.page, 'harbor')
    assert.equal(g.s.conquest.sea.chapter[i], 3)
    assert.equal(g.s.zone, ports[i])
    harborAction(g, i % 2 ? 'sea-charter' : 'sea-annex')
    assert.equal(g.s.conquest.sea.terms[i], i % 2 ? 'charter' : 'annex')
    g = resume(g)
  }
  assert.match(homecoming(g), /children/)
  const damage = g.damage
  g.s.conquest.sea.chapter[3] = 2
  assert.equal(g.damage, damage - 10)
})
test('kingdom terms change reinforcements, the guardian, the epilogue and daily supplies', () => {
  const voyages = ['annex', 'charter'].map((term) => {
    const g = new Game()
    const s = g.s.conquest.sea
    s.chapter.fill(3)
    s.terms.fill(term)
    const before = { ...g.s.bag }
    conquestDawn(g, 1)
    assert.equal(g.s.bag.gold - before.gold, term === 'annex' ? 72 : 0)
    assert.equal(g.s.bag.potions - before.potions, term === 'charter' ? 4 : 0)
    beginRun(g, 'naval', 'ashenmoor', '3')
    const size = g.grand.naval.boats.length
    g.grand.leave()
    beginRun(g, 'delve', 'ashenmoor', '3')
    g.grand.run.stage = 2
    const fight = resume(g)
    return { size, hp: fight.foes[0].hp, shield: fight.invul, text: homecoming(g) }
  })
  const [empire, free] = voyages
  assert.equal(free.size - empire.size, 3)
  assert.ok(free.hp > empire.hp && free.shield > empire.shield)
  assert.notEqual(free.text, empire.text)
})
test('old saves migrate, corrupt fleets are rejected and neither missions nor treaties can skip ahead', () => {
  const s = newGame()
  delete s.conquest.sea
  const g = new Game(readSave(JSON.stringify(s)))
  assert.deepEqual(g.s.conquest.sea, newFleet())
  g.open('harbor')
  for (const id of ['sea-annex', 'sea-run-1', 'sea-run-2', 'sea-select-3', 'sea-run-0']) harborAction(g, id)
  assert.equal(g.grand, undefined)
  assert.equal(g.s.conquest.sea.terms.join(''), '')
  for (const bad of [
    { guns: 4 },
    { chapter: [0, 0, 0, 1] },
    { terms: ['annex', '', '', ''] },
    { dispatch: '<b>' },
  ]) {
    g.s.conquest.sea = { ...newFleet(), ...bad }
    assert.equal(readSave(JSON.stringify(g.s)), null)
  }
})
test('shipyard prices, orders, cooldowns, wreck recovery, loss and first-clear rewards', () => {
  const g = new Game()
  g.open('harbor')
  g.s.bag.gold = 225
  for (let i = 0; i < 5; i++) harborAction(g, 'sea-part-0')
  assert.equal(g.s.bag.gold, 0)
  assert.equal(g.s.conquest.sea.hull, 3)
  harborAction(g, 'sea-run-0')
  const n = g.grand.naval
  n.command('order')
  n.command('dodge')
  n.command('pulse')
  n.command('pulse')
  assert.equal(n.order, 1)
  assert.equal(n.shots.length, 1)
  assert.ok(n.boost > 0)
  n.hero.hp = 100
  n.command('drink')
  assert.equal(n.hero.hp, 205)
  n.drops.push({ ...n.hero })
  n.merchant.hp = 0
  g.update(0.02)
  assert.equal(n.hero.hp, 238)
  assert.equal(g.page, 'harbor')
  assert.equal(g.s.conquest.sea.chapter[0], 0)
  for (let j = 0; j < 2; j++) {
    harborAction(g, 'sea-run-0')
    sail(g)
  }
  assert.equal(g.s.xp, 95)
  assert.equal(g.s.bag.gold, 45)
})

test('Rowan can defeat all four island guardians using normal controls and the quest tracker', () => {
  const g = new Game()
  g.s.xp = 960
  g.s.gear = 2
  g.s.boon = 'oak'
  g.s.bag.potions = 14
  g.s.hp = g.maxHp
  for (const [i, island] of islands.entries()) {
    g.s.conquest.sea.chapter[i] = 2
    beginRun(g, 'delve', island.shore, String(i))
    for (let k = 0; k < 60 * 90 && g.grand && !g.page; k++) {
      if (k % 10 === 0 && !g.intent) g.track()
      if (k % 30 === 0 && g.s.hp < 100) g.drink()
      if (k % 24 === 0 && g.foes.some((f) => dist(f, g.p) < 156) && g.pulseCd <= 0 && g.energy >= 35)
        g.pulse()
      g.update(1 / 60, 0, 0, false, true)
    }
    assert.equal(g.page, 'harbor', island.name + ' ' + g.objective)
    assert.equal(g.s.conquest.sea.chapter[i], 3)
    harborAction(g, 'sea-charter')
  }
})

test('island detour before Bram works in reverse order without seeded stats, skips or forced damage', () => {
  let g = new Game()
  for (const i of [2, 1, 0, 3]) {
    g.open('harbor')
    harborAction(g, 'sea-select-' + i)
    harborAction(g, 'sea-run-0')
    sail(g)
    harborAction(g, 'sea-run-1')
    for (let j = 0; j < 2100 && g.grand && !g.page; j++) {
      if (!g.grand.army.rallyCd) g.grand.command('rally')
      g.update(1 / 30, 0, 0, true)
    }
    harborAction(g, 'sea-run-2')
    for (let k = 0; k < 60 * 90 && g.grand && !g.page; k++) {
      if (k % 10 === 0 && !g.intent) g.track()
      if (k % 20 === 0 && g.s.hp < g.maxHp - 33) g.drink()
      if (k % 24 === 0 && g.foes.some((f) => dist(f, g.p) < 156) && g.pulseCd <= 0 && g.energy >= 35)
        g.pulse()
      if (k % 30 === 0 && g.foes.some((f) => dist(f, g.p) < 110) && g.energy >= 30) g.heavy()
      if (k % 4 === 0 && g.foes.some((f) => f.wind > 0 && f.wind < 0.22) && g.energy >= 15) g.parry()
      g.update(1 / 60, 0, 0, false, true)
    }
    assert.equal(g.page, 'harbor')
    harborAction(g, 'sea-charter')
    assert.equal(g.s.conquest.sea.terms[i], 'charter')
    g = resume(g)
  }
  g.open('harbor')
  harborAction(g, 'sea-home')
  assert.equal(g.page, 'homecoming')
  assert.equal(g.s.zone, 'camp')
  assert.match(hearthSong(g), /Bram/)
  g = resume(g)
  assert.equal(g.objective[2], 'bram')
  assert.equal(g.has('song-home'), true)
})
test('Mara remembers the mainland outcomes and an island defeat keeps the last earned chapter', () => {
  const g = new Game()
  for (const [ending, phrase] of [
    ['unite', /round table/],
    ['pact', /night ashore/],
    ['conquer', /coin/],
  ]) {
    g.s.conquest.ending = ending
    assert.match(prologue(g), phrase)
  }
  for (const [ending, phrase] of [
    ['ring', /night watch/],
    ['break', /river/],
  ]) {
    g.s.ending = ending
    assert.match(hearthSong(g), phrase)
  }
  g.s.conquest.sea.chapter[1] = 2
  beginRun(g, 'delve', 'frostgard', '1')
  g.invul = 0
  g.damageHero(5000, g.foes[0])
  const fallen = resume(g)
  assert.equal(fallen.page, 'fallen')
  fallen.choose('revive')
  assert.equal(fallen.s.conquest.sea.chapter[1], 2)
  assert.equal(fallen.s.ending, 'break')
  assert.equal(fallen.s.conquest.ending, 'conquer')
  fallen.open('harbor')
  harborAction(fallen, 'sea-run-2')
  assert.equal(fallen.grand.delve.index, 1)
})
