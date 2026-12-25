import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Game, readSave, newGame } from '../src/game.ts'
import { capacity, countArmy, missionReady, newWar, standard, warAction } from '../src/campaign.ts'
import { dist, pt } from '../src/world.ts'
import { isBoss } from '../src/encounters.ts'
import { yields } from '../src/realm.ts'

const reload = (g) => new Game(readSave(JSON.stringify(g.s)))
function council() {
  const g = new Game()
  g.s.built.push('lodge')
  g.s.flags.push('bram', 'charter')
  g.s.xp = 110
  g.s.hp = g.maxHp
  g.travel('town')
  g.open('council')
  warAction(g, 'muster')
  assert.equal(g.page, 'recruit')
  g.open('council')
  return g
}
function deploy(g, id) {
  g.open('council')
  assert.ok(missionReady(g, id), id)
  warAction(g, 'brief-' + id)
  assert.equal(g.page, 'brief')
  warAction(g, 'march')
  assert.equal(g.page, null)
  assert.equal(g.battle.id, id)
  assert.ok(g.battle.army.every((u) => g.can(u)))
  assert.ok(g.foes.every((f) => g.can(f)))
}
function campaignFight(g) {
  // Follow real objectives, fight in melee and use rally, nova and tonics when needed.
  const b = g.battle
  b.command('order')
  let phase = 0
  for (let i = 0; i < 5400 && !g.page; i++) {
    const foe = g.nearest(g.foes.filter((f) => f.kind !== 'gatehouse'))
    const near = g.markers.find((p) => dist(p, g.p) <= 95)
    if (foe && dist(g.p, foe) < 174 && g.pulseCd <= 0 && g.energy >= 35) g.pulse()
    if (g.page) break
    if (!g.intent && !near) g.track()
    if (g.s.hp < g.maxHp - 32 && !b.rallyCd) b.command('rally')
    if (g.s.hp < 60 && g.s.bag.potions) g.drink()
    if (g.foes.some((f) => f.wind > 0 && f.wind < 0.15 && dist(f.target, g.p) < 100)) g.parry()
    if (g.s.war.stage === 1) phase = 1
    g.update(1 / 60, 0, 0, !!near)
  }
  assert.equal(
    g.page,
    'victory',
    JSON.stringify({
      mission: b.id,
      phase,
      hp: g.s.hp,
      banner: b.bannerHp,
      p: g.p,
      goal: g.objective,
      enemies: g.foes.map((f) => [f.kind, f.hp]),
      intent: g.intent,
    }),
  )
  assert.equal(g.s.war.stage, 2)
  assert.equal(phase, 1)
}
test('old saves keep Star Roads progress, and army recruitment respects prices and capacity', () => {
  const s = newGame()
  delete s.war
  s.realm.ranks.barracks = 2
  const migrated = readSave(JSON.stringify(s))
  assert.deepEqual(migrated.war, newWar())
  assert.equal(capacity(migrated), 12)
  migrated.war.roster.bow = -1
  assert.equal(readSave(JSON.stringify(migrated)), null)
  const g = council()
  g.open('recruit')
  const n = countArmy(g.s)
  g.s.bag.gold = 0
  warAction(g, 'enlist-bow')
  assert.equal(countArmy(g.s), n)
  Object.assign(g.s.bag, { gold: 40, wood: 20 })
  for (let i = 0; i < 4; i++) warAction(g, 'enlist-bow')
  assert.equal(countArmy(g.s), capacity(g.s))
  assert.equal(g.s.bag.gold, 22)
  assert.equal(g.s.bag.wood, 14)
  assert.deepEqual(reload(g).s.war, g.s.war)
})
for (const policy of ['ally', 'tribute']) {
  test('the False Oath, both sieges and final defense with ' + policy + ' terms', () => {
    let g = council()
    assert.ok(!missionReady(g, 'dawn'))
    assert.ok(!missionReady(g, 'ivywall'))
    assert.ok(!missionReady(g, 'redwall'))
    const order =
      policy === 'ally' ? ['vault', 'redwall', 'abbey', 'ivywall'] : ['abbey', 'ivywall', 'vault', 'redwall']
    for (const id of [...order, 'dawn']) {
      const before = g.s.bag.gold
      deploy(g, id)
      if (id === 'dawn') assert.equal(g.battle.army.length, policy === 'ally' ? 8 : 4)
      campaignFight(g)
      assert.equal(g.s.bag.gold, before)
      g = reload(g)
      assert.equal(g.page, 'victory')
      const choice = id.endsWith('wall') ? policy : 'claim'
      warAction(g, choice)
      assert.equal(g.page, 'council')
      assert.equal(g.battle, undefined)
      assert.ok(g.has('won-' + id))
      assert.ok(!missionReady(g, id))
      const gold = g.s.bag.gold
      assert.ok(gold > before)
      warAction(g, choice)
      assert.equal(g.s.bag.gold, gold)
      g = reload(g)
    }
    assert.equal(yields(g.s).gold, policy === 'ally' ? 0 : 24)
    assert.equal(g.s.war.redwall, policy)
    assert.equal(g.s.war.ivywall, policy)
  })
}
test('defenses, orders and reinforcements persist through stage checkpoints and retreat', () => {
  const g = council()
  g.flag('won-vault')
  deploy(g, 'redwall')
  const gate = g.foes.find((f) => f.kind === 'gatehouse')
  g.harm(gate, 99999, true)
  assert.equal(gate.hp, gate.max)
  const b = g.battle
  b.command('order')
  b.command('order')
  assert.equal(b.orderLabel, 'Hold')
  const ally = b.army[0]
  ally.hp = 54
  b.command('rally')
  const hp = ally.hp
  b.command('rally')
  assert.ok(hp > 54 && ally.hp === hp)
  g.track()
  for (let i = 0; i < 480; i++) g.update(1 / 60)
  assert.equal(b.captured, 1)
  assert.ok(gate.hp < gate.max)
  g.harm(gate, 99999, false)
  assert.equal(g.s.war.stage, 1)
  const restored = reload(g)
  assert.ok(restored.foes.some(isBoss))
  assert.ok(!restored.foes.includes(gate))
  restored.open('atlas')
  assert.equal(restored.page, 'council')
  warAction(restored, 'withdraw')
  assert.ok(!restored.battle)
  assert.equal(restored.s.war.active, '')
  assert.ok(!restored.has('won-redwall'))
  assert.equal(countArmy(restored.s), 4)
})
test('parry converts a hostile projectile and sets up one riposte', () => {
  const g = new Game()
  g.started = true
  const shot = { ...g.p, dmg: 20, angle: Math.PI, hostile: true, ttl: 2 }
  g.shots.push(shot)
  g.parry()
  assert.equal(g.energy, 85)
  g.update(1 / 60)
  assert.equal(g.s.hp, g.maxHp)
  assert.equal(shot.hostile, false)
  assert.equal(shot.dmg, g.damage * 2)
  assert.equal(g.energy, 100)
  assert.ok(g.counter > 0)
  g.attack()
  assert.equal(g.counter, 0)
  g.parry()
  assert.equal(g.parryTime, 0)
})
test('broken standard ends the battle and allows another attempt', () => {
  const g = council()
  g.s.war.ivywall = g.s.war.redwall = 'ally'
  deploy(g, 'dawn')
  g.battle.intercept(standard, 9999)
  g.battle.hitBanner(9999)
  g.update(1 / 60)
  assert.equal(g.page, 'routed')
  assert.ok(missionReady(g, 'dawn'))
  assert.ok(!g.has('won-dawn'))
  deploy(g, 'dawn')
  g.invul = 0
  g.damageHero(999, pt(750, 700))
  assert.equal(g.page, 'fallen')
  const restored = reload(g)
  restored.choose('revive')
  assert.equal(restored.s.zone, 'town')
  assert.equal(countArmy(restored.s), 4)
  assert.ok(!restored.battle)
})

test('drills preserve terms, rewards and roster while strengthening enemies', () => {
  const g = council()
  g.flag('won-vault')
  g.flag('won-redwall')
  g.s.war.redwall = 'ally'
  const gold = g.s.bag.gold
  warAction(g, 'brief-redwall')
  warAction(g, 'march')
  assert.ok(g.foes.find((f) => f.kind === 'gatehouse').hp > 1480)
  g.battle.advance()
  const boss = g.foes.find(isBoss)
  g.harm(boss, boss.hp, false)
  assert.equal(g.page, 'victory')
  warAction(g, 'tribute')
  assert.equal(g.page, 'victory')
  warAction(g, 'claim')
  assert.equal(g.s.war.redwall, 'ally')
  assert.equal(g.s.bag.gold, gold)
  g.open('recruit')
  warAction(g, 'retire-guard')
  assert.equal(countArmy(g.s), 4)
  warAction(g, 'enlist-guard')
  assert.equal(countArmy(g.s), 5)
  warAction(g, 'retire-guard')
  assert.equal(countArmy(g.s), 4)
})
test('enemy attack frames begin on release and end on cooldown', () => {
  for (const kind of ['wolf', 'crab', 'golem', 'owl', 'wyrm', 'briar', 'lion', 'bull', 'lancer']) {
    const g = council()
    g.open(null)
    g.invul = 0
    g.started = true
    g.spawn(kind, 'foe', g.p.x + 75, g.p.y)
    const f = g.foes[0]
    f.cool = 0
    g.update(1 / 60)
    assert.ok(f.wind > 0, kind)
    assert.equal(f.release, 0)
    for (let frame = 0; frame < 80 && f.wind > 0; frame++) g.update(1 / 60)
    assert.ok(f.release > 0, kind)
    for (let frame = 0; frame < 24; frame++) g.update(1 / 60)
    assert.equal(f.release, 0, kind)
  }
})
