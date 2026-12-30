import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Game, newGame, readSave } from '../src/game.ts'
import { Naval } from '../src/sea.ts'
import { memories, errand, passage, supplies } from '../src/knock.ts'

function town(hide = false) {
  const s = newGame()
  s.built.push('lodge')
  s.boon = 'oak'
  s.ending = hide ? 'ring' : 'break'
  s.flags.push(
    'bram',
    'song-home',
    'beacon-lit',
    hide ? 'port-hide' : 'port-guide',
    'ferry-needle',
    'ferry-bark',
    'ferry-wren',
  )
  return new Game(s)
}
function resume(g) {
  const saved = readSave(JSON.stringify(g.s))
  assert.ok(saved)
  return new Game(saved)
}
function doActions(g, ...actions) {
  for (const a of actions) g.knock.act(g, a)
}
function walk(g, id) {
  assert.equal(errand(g)?.id, id)
  doActions(g, 'book', 'follow')
  for (let i = 0; i < 600 && !g.page; i++) g.update(1 / 30)
  assert.equal(g.page, 'knock', 'Path to ' + id + ' stopped at ' + JSON.stringify(g.p))
  assert.equal(g.knock.screen, 'scene')
}
test('The fourth knock: no skipped requirements, no spoilers, no doubled latch reward', () => {
  const g = new Game()
  doActions(g, 'book', 'read-7', 'follow', 'ferry')
  assert.equal(g.knock.screen, 'book')
  assert.equal(errand(g), undefined)
  assert.equal(memories(g).filter((m) => m.ready).length, 0)
  const count = g.s.bag.potions
  g.s.built.push('lodge')
  walk(g, 'lodge')
  doActions(g, 'long', 'short', 'long')
  assert.equal(g.knock.pattern, '')
  assert.ok(g.knock.message)
  doActions(g, 'short', 'short', 'long', 'short', 'short', 'long', 'wood', 'answer', 'table')
  assert.equal(g.s.bag.potions, count + 2)
  assert.equal(errand(g), undefined)
  assert.equal(g.has('finn-answer'), false)
  g.s.boon = 'flame'
  g.s.ending = 'break'
  walk(g, 'rescued')
  doActions(g, 'song', 'seal')
  assert.equal(g.has('finn-proof'), false)
  doActions(g, 'wood')
  assert.equal(g.has('finn-proof'), true)
  assert.equal(errand(g), undefined)
})
for (const hidden of [true, false]) {
  test(
    'Full route with old saves, cutscene reloads and permanent consequences · ' +
      (hidden ? 'hidden' : 'public'),
    () => {
      let g = resume(town(hidden))
      walk(g, 'lodge')
      doActions(g, 'short', 'short', 'long')
      g = resume(g)
      walk(g, 'rescued')
      doActions(g, 'wood')
      walk(g, 'pier')
      doActions(g, 'launch', 'ahead', 'ahead')
      assert.ok(passage(g.s.skiff, hidden).failed)
      doActions(g, 'launch', ...Array(8).fill('wait'))
      assert.equal(passage(g.s.skiff, hidden).oil, 0)
      doActions(g, 'launch')
      const left = hidden ? 'right' : 'left',
        right = hidden ? 'left' : 'right'
      doActions(g, left, left, 'wait', 'ahead')
      assert.equal(g.s.skiff.moves.length, 3)
      const checkpoint = g.s.skiff
      g = resume(g)
      assert.deepEqual(g.s.skiff, checkpoint)
      walk(g, 'pier')
      doActions(g, right, right, 'ahead', 'wait', left)
      assert.equal(g.s.skiff, undefined)
      assert.ok(g.has('finn-landed'))
      walk(g, 'fire')
      doActions(g, 'table', 'ferry')
      assert.equal(g.has('finn-ferry') || g.has('finn-table'), false)
      doActions(g, 'answer')
      g = resume(g)
      walk(g, 'fire')
      doActions(g, hidden ? 'ferry' : 'table', 'table', 'ferry')
      assert.equal(errand(g), undefined)
      g = resume(g)
      assert.equal(g.has('finn-ferry'), hidden)
      assert.equal(g.has('finn-table'), !hidden)
      const [finn] = g.markers.filter((m) => m.kind === 'finn')
      assert.equal(finn.id, hidden ? 'finn-ferry' : 'finn-table')
      assert.ok(g.can(finn))
      g.walkTo(finn, finn.id)
      for (let i = 0; i < 600 && !g.page; i++) g.update(1 / 30)
      assert.equal(g.page, 'knock')
      assert.equal(g.knock.screen, 'ending')
      const before = g.s.bag.potions
      g.open('fire')
      g.choose('rest')
      assert.equal(g.s.bag.potions - before, hidden ? 0 : 1)
      assert.equal(new Naval(g, 0, 'flotilla').repairs, hidden ? 6 : 5)
    },
  )
}
test('Optional victories reward new attempts and never change an existing checkpoint', () => {
  const g = town()
  g.flag('finn-latch')
  g.flag('finn-proof')
  walk(g, 'pier')
  doActions(g, 'launch')
  g.flag('owl')
  g.flag('won-dawn')
  g.flag('won-eclipse')
  g.s.conquest.ending = 'pact'
  assert.equal(memories(g).filter((m) => m.ready).length, 8)
  assert.deepEqual(g.s.skiff, { oil: 8, hull: 2, moves: '' })
  doActions(g, 'ahead', 'ahead', 'launch')
  assert.deepEqual(g.s.skiff, { oil: 10, hull: 4, moves: '' })
  assert.deepEqual(g.s.skiff, supplies(g.s))
  for (const bad of [
    null,
    { moves: 23 },
    { ...g.s.skiff, moves: 'LL' },
    { ...g.s.skiff, moves: 'x' },
    { ...g.s.skiff, oil: 1000 },
  ]) {
    g.s.skiff = bad
    assert.equal(resume(g).s.skiff, undefined)
  }
})
test('No story fast travel while away from Briar Glen or on a trial', () => {
  const g = town()
  g.travel('woods')
  doActions(g, 'book', 'follow')
  assert.equal(g.s.zone, 'woods')
  assert.equal(g.knock.walking, '')
  g.travel('camp')
  g.s.wave = 1
  doActions(g, 'book', 'follow')
  assert.equal(g.page, null)
})

test('Destroying the skiff on the sixth row still offers a retry after reloading', async () => {
  const { knockPanel } = await import('../src/knockView.ts')
  let g = town()
  g.flag('finn-latch')
  g.flag('finn-proof')
  walk(g, 'pier')
  doActions(g, 'launch', 'left', 'wait', 'ahead', 'right', 'right', 'left', 'left')
  const outcome = passage(g.s.skiff, false)
  assert.equal(outcome.row, 6)
  assert.equal(outcome.hull, 0)
  assert.equal(g.has('finn-landed'), false)
  g = resume(g)
  walk(g, 'pier')
  let panel = ''
  knockPanel(g, (_, html) => {
    panel = html
  })
  assert.match(panel, /Retry crossing/)
  doActions(g, 'launch')
  assert.deepEqual(g.s.skiff, supplies(g.s))
})
