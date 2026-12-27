import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Game, readSave } from '../src/game.ts'
import { watersAction, lighthouseEnding, lighthouseLog } from '../src/archipelago.ts'
import { ports, outer, berths, portLock } from '../src/ports.ts'
import { dist, walkable } from '../src/world.ts'
import { beginRun } from '../src/expedition.ts'

import { harborAction } from '../src/harbor.ts'
import { conquestDawn } from '../src/conquest.ts'

function homecoming() {
  const g = new Game()
  g.s.conquest.sea.terms.fill('annex')
  g.s.conquest.sea.chapter.fill(3)
  g.open('harbor')
  harborAction(g, 'sea-home')
  assert.equal(g.page, 'homecoming')
  g.open(null)
  return g
}
function reload(g) {
  const save = readSave(JSON.stringify(g.s))
  assert.ok(save)
  const copy = new Game(save)
  copy.started = true
  return copy
}
function cross(g, i) {
  g.open('harbor')
  watersAction(g, 'sail-' + i)
  const p = g.grand.naval
  for (let j = 0; j < 700 && p.dock?.i !== i; j++) g.update(1 / 30, 0, 0, true)
  assert.equal(p.dock?.i, i)
  p.command('interact')
  assert.equal(g.s.zone, ports[i])
  assert.ok(g.s.realm.visited.includes(ports[i]))
  assert.ok(walkable(g.s.zone, g.s.built, g.p))
  assert.equal(g.grand, undefined)
}
function follow(g, goal) {
  for (let j = 0; j < 60 * 125 && g.page !== 'fallen'; j++) {
    if (g.page === 'island') {
      if (g.has(goal)) return
      g.open(null)
    }
    if (j % 10 === 0 && !g.intent) g.track()
    if (j % 12 === 0 && g.s.hp < g.maxHp - 33) g.drink()
    if (j % 24 === 0 && g.foes.some((f) => dist(f, g.p) < 156) && g.pulseCd <= 0 && g.energy >= 35) g.pulse()
    if (j % 30 === 0 && g.foes.some((f) => dist(f, g.p) < 110) && g.energy >= 30) g.heavy()
    if (j % 4 === 0 && g.foes.some((f) => f.wind > 0 && f.wind < 0.22) && g.energy >= 15) g.parry()
    g.update(1 / 60, 0, 0, false, true)
  }
  assert.fail(goal + ' unreachable at ' + g.objective.join(' / ') + ' · ' + g.page)
}
test('A crossing remembers the fleet, its course and cargo, and permits manual steering and travel home', () => {
  let g = new Game()
  watersAction(g, 'sail-4')
  for (let i = 0; i < 80; i++) g.update(1 / 30)
  const saved = g.s.conquest.run.crossing
  assert.equal(saved.course, 4)
  assert.ok(saved.ships[0].x > 500)
  g = reload(g)
  const n = g.grand.naval
  assert.equal(n.destination.i, 4)
  assert.deepEqual(
    n.boats.map(({ x, y, hp }) => ({ x, y, hp })),
    saved.ships,
  )
  assert.deepEqual(n.drops, saved.cargo)
  g.update(1 / 30, 1, 0)
  assert.equal(n.destination, undefined)
  n.chart(8)
  for (let i = 0; i < 300 && !n.dock; i++) g.update(1 / 30)
  n.disembark()
  assert.equal(g.s.zone, 'camp')
  assert.equal(g.s.conquest.run, undefined)
})
test('Sealed ports and invalid checkpoints cannot skip the investigation, fleet action or homecoming', () => {
  const g = new Game()
  for (const i of [3, 7]) {
    watersAction(g, 'sail-' + i)
    assert.equal(g.grand, undefined)
  }
  watersAction(g, 'ocean')
  const n = g.grand.naval
  for (const i of [3, 7]) {
    assert.equal(n.chart(i), false)
    Object.assign(n.hero, { x: berths[i].x, y: berths[i].y })
    n.disembark()
    assert.equal(g.s.zone, 'camp')
  }
  n.chart(0)
  g.s.conquest.run.crossing.course = 99
  assert.equal(readSave(JSON.stringify(g.s)), null)
  g.travel('vespera')
  beginRun(g, 'flotilla', outer[0].shore, '0')
  assert.equal(g.grand, undefined)
  g.s.conquest.run = { mode: 'vault', zone: outer[0].shore, key: '0', stage: 2, route: '' }
  assert.equal(readSave(JSON.stringify(g.s)), null)
  for (const z of ports.slice(4, 7)) g.flag('crown-' + z)
  assert.match(portLock(g.s.flags, [], 7), /song home/)
})
test('The four original kingdoms now have walkable investigations and contribute pilots to the final fleet', () => {
  let g = homecoming()
  for (let i = 0; i < 4; i++) {
    cross(g, i)
    follow(g, 'watch-' + ports[i])
    g = reload(g)
    assert.ok(g.has('watch-' + ports[i]))
  }
  watersAction(g, 'sail-0')
  assert.equal(g.s.zone, 'solcara')
  assert.equal(g.grand, undefined)
  g.s.conquest.sea.escorts = 3
  for (const z of ports.slice(4, 7)) g.flag('free-' + z)
  cross(g, 7)
  follow(g, 'halcyon-find-2')
  watersAction(g, 'port-battle')
  const n = g.grand.naval
  assert.equal(n.foe.length, 27)
  assert.equal(n.boats.length, 46)
  n.command('rally')
  n.command('rally')
  assert.equal(n.shots.length, 19)
  assert.ok(n.shots.at(-1).delay > 0)
  assert.equal(reload(g).grand.naval.boats.length, 46)
})
test('From Mara’s paper boat to both endings, fight through all four ports with an unmodified ship', () => {
  let g = homecoming()
  for (const i of [4, 5, 6, 7]) {
    const z = ports[i]
    cross(g, i)
    follow(g, z + '-find-2')
    watersAction(g, 'port-vault')
    assert.equal(g.grand, undefined)
    watersAction(g, 'port-battle')
    const n = g.grand.naval
    for (let j = 0; j < 30 * 150 && g.grand && !g.page; j++) {
      const t = n.target
      if (n.hero.hp < n.hero.max - 105) n.command('drink')
      n.command('pulse')
      n.command('rally')
      if (t && dist(n.hero, t) > 425) g.update(1 / 30, t.x - n.hero.x, t.y - n.hero.y, true)
      else g.update(1 / 30, 0, 0, true)
    }
    assert.equal(n.ended, 'won', z)
    if (i === 4) assert.equal(n.wave, 2)
    assert.ok(g.has('fleet-' + z))
    g.open(null)
    follow(g, 'depth-' + z)
    const influence = g.s.conquest.influence
    watersAction(g, i % 2 ? 'port-free' : 'port-crown')
    watersAction(g, i % 2 ? 'port-crown' : 'port-free')
    assert.equal(g.s.conquest.influence, influence + 8)
    assert.equal(g.has('free-' + z), !!(i % 2))
    g = reload(g)
  }
  for (const choice of ['port-guide', 'port-hide']) {
    const ending = reload(g)
    ending.open('island')
    watersAction(ending, choice)
    watersAction(ending, choice === 'port-guide' ? 'port-hide' : 'port-guide')
    assert.ok(ending.has('beacon-lit'))
    assert.match(lighthouseEnding(reload(ending).s), choice === 'port-guide' ? /shipping lanes/ : /fleeing/)
  }
})

test('The ship’s log reveals only discovered leads and reflects treaty income and the Hollow Bell', () => {
  const g = homecoming()
  assert.doesNotMatch(lighthouseLog(g), /Mina|the little girl/)
  g.flag('heard-kestrel')
  assert.match(lighthouseLog(g), /letters?|letter/i)
  assert.doesNotMatch(lighthouseLog(g), /the little girl/)
  g.flag('depth-kestrel')
  g.flag('free-kestrel')
  g.flag('crown-vespera')
  assert.match(lighthouseLog(g), /the little girl/)
  const before = { ...g.s.bag }
  conquestDawn(g, 1)
  assert.equal(g.s.bag.gold - before.gold, 4 * 18 + 24)
  assert.equal(g.s.bag.potions - before.potions, 2)
  const power = g.damage
  g.flag('beacon-lit')
  assert.equal(g.damage, power + 12)
  g.s.ending = 'break'
  assert.match(lighthouseLog(g), /scrap of brass/)
  g.s.ending = 'ring'
  assert.match(lighthouseLog(g), /lantern winks/)
})
test('A lost fleet battle returns to the correct island and replays grant no extra completion reward', () => {
  const g = new Game()
  cross(g, 4)
  follow(g, 'vespera-find-2')
  watersAction(g, 'port-battle')
  g.grand.naval.hero.hp = 0
  g.update(0.02)
  assert.equal(g.page, 'island')
  assert.equal(g.s.zone, 'vespera')
  assert.ok(!g.has('fleet-vespera'))
  const gold = g.s.bag.gold
  for (let i = 0; i < 2; i++) {
    watersAction(g, 'port-battle')
    g.grand.win()
    assert.equal(g.s.bag.gold, gold + 80)
  }
  assert.ok(g.has('fleet-vespera'))
})
