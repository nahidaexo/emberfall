import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Game, readSave } from '../src/game.ts'
import { ferryDone, ferryLog, nextFerry, signal } from '../src/ferry.ts'
import { harborAction } from '../src/harbor.ts'
import { watersAction } from '../src/archipelago.ts'
import { ports } from '../src/ports.ts'
import { Naval } from '../src/sea.ts'

function ending(choice) {
  const g = new Game()
  g.s.conquest.sea.chapter.fill(3)
  g.s.conquest.sea.terms.fill('charter')
  g.s.flags.push('song-home', 'beacon-lit', choice)
  for (const z of ports.slice(4)) g.flag('free-' + z)
  g.travel('halcyon')
  g.open('harbor')
  return g
}

function resume(g) {
  const save = readSave(JSON.stringify(g.s))
  assert.ok(save)
  return new Game(save)
}

function until(g, reached) {
  for (let j = 0; j < 900 && g.grand && !g.page; j++) {
    if (reached(g.grand.naval)) return
    g.update(1 / 30, 0, 0, true)
  }
  assert.fail('Ferry stalled · ' + g.notice)
}

for (const [choice, stops] of [
  ['port-guide', ['solcara', 'cinnabar', 'halcyon']],
  ['port-hide', ['skeld', 'viridane', 'kestrel']],
]) {
  test('The Night Ferry · ' + choice + ' · every passenger survives two reloads', () => {
    let g = ending(choice)
    const gold = g.s.bag.gold
    const xp = g.s.xp
    for (const [index, stop] of stops.entries()) {
      assert.equal(nextFerry(g.s.flags).index, index)
      harborAction(g, 'sea-ferry')
      g = resume(g)
      assert.equal(g.grand.naval.destination.i, signal)
      assert.equal(g.grand.naval.dock, undefined, 'Do not offer the departure port on a rescue')
      g.grand.naval.command('interact')
      assert.equal(g.grand?.naval?.destination.i, signal)
      until(g, (n) => n.aboard)
      g = resume(g)
      const n = g.grand.naval
      assert.equal(n.aboard, true)
      assert.equal(n.order, 2)
      assert.equal(n.chart(8), false)
      assert.equal(ports[n.destination.i], stop)
      until(g, (n) => !!n.dock)
      n.command('interact')
      assert.equal(g.s.zone, stop)
      assert.equal(g.page, 'harbor')
      assert.equal(g.s.bag.gold, gold + (index + 1) * 45)
    }
    assert.equal(g.s.xp, xp + 180)
    assert.ok(ferryDone(g.s.flags))
    const log = ferryLog(g.s.flags, '')
    assert.match(log, /one extra repair/)
    assert.match(log, /Perrin ashore/)
    assert.match(log, /Earlier rescues.*Ivo.*Senna/)
    harborAction(g, 'sea-ferry')
    assert.equal(g.grand, undefined)
    assert.equal(new Naval(g, 3, 'flotilla').repairs, 6)
  })
}

test('The beacon gates the ferry and an abandoned passenger can be recovered again', () => {
  const early = new Game()
  early.open('harbor')
  harborAction(early, 'sea-ferry')
  assert.equal(early.grand, undefined)
  assert.equal(ferryLog(early.s.flags, ''), '')
  const g = ending('port-hide')
  watersAction(g, 'ocean')
  const ship = g.grand.naval
  ship.click({ x: ship.ferry.x, y: ship.ferry.y })
  until(g, (n) => n.aboard)
  const gold = g.s.bag.gold
  g.open('harbor')
  harborAction(g, 'sea-leave')
  assert.equal(g.s.bag.gold, gold)
  assert.equal(nextFerry(g.s.flags).index, 0)
  harborAction(g, 'sea-ferry')
  assert.equal(g.grand.naval.aboard, false)
  assert.equal(g.grand.naval.destination.i, signal)
})
