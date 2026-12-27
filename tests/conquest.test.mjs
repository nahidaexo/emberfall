import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Game, newGame, readSave } from '../src/game.ts'
import { kingdomZones, spots, regionPoint, walkable } from '../src/world.ts'
import { regionalAction, dawn } from '../src/realm.ts'
import {
  settled,
  kingdoms,
  dungeonMeta,
  kingdomAudience,
  hostCap,
  resolveCourt,
  formations,
} from '../src/conquest.ts'
import { beginRun, engines } from '../src/expedition.ts'
import { ageAction } from '../src/ageUi.ts'
import { weaponList, skillNodes } from '../src/armory.ts'
import { pattern } from '../src/encounters.ts'
import { sideQuests } from '../src/chronicles14.ts'
import { Army } from '../src/army.ts'
function fixture() {
  const s = newGame()
  s.built = ['lodge', 'tower']
  s.gear = 2
  s.xp = 750
  s.hp = 176
  Object.assign(s.bag, { gold: 1000, wood: 80, herbs: 80, stone: 80 })
  return new Game(s)
}
function use(g, id) {
  const m = g.markers.find((m) => m.id === id)
  assert.ok(m, 'marker ' + id + ' in ' + g.location)
  assert.ok(g.can(m), 'unreachable ' + id)
  g.s.hero = { x: m.x, y: m.y }
  g.interact(m)
}
function reload(g) {
  const s = readSave(JSON.stringify(g.s))
  assert.ok(s)
  const next = new Game(s)
  next.started = true
  return next
}
function clear(g) {
  for (const f of [...g.foes]) g.harm(f, f.max * 3, true)
}
function atCourt(g, z) {
  g.travel(z)
  use(g, kingdoms[z].ruler)
  assert.equal(g.page, 'story')
  regionalAction(g, 'court-' + z)
  for (let i = 0; i < 3; i++) use(g, 'task-' + z + '-' + i)
  const boss = g.foes.find((f) => f.kind === kingdoms[z].boss)
  assert.ok(boss)
  g.harm(boss, boss.max, true)
  use(g, kingdoms[z].ruler)
  assert.equal(kingdomAudience(g, z).choices.length, 2)
}
test('six courts have reachable roads, guardians, alliances and distinct regional troops', () => {
  const g = fixture()
  for (const z of kingdomZones) {
    for (const m of spots[z]) assert.ok(walkable(z, [], m), z + ' ' + m.id)
    atCourt(g, z)
    regionalAction(g, 'ally-' + z)
    assert.equal(g.s.conquest.host[kingdoms[z].unit], 6)
    assert.ok(g.s.conquest.armory.pieces.includes(kingdoms[z].boss))
    assert.equal(reload(g).s.conquest.kingdoms[z].status, 'allied')
  }
  assert.equal(settled(g.s).length, 6)
  for (const m of spots.town.filter((s) => ['to-stormhaven', 'to-valdoria'].includes(s.id)))
    assert.ok(walkable('town', [], m))
})
test('30 regional contracts with kill, escort, cache, delivery and ambush objectives pay once at their boards', () => {
  let g = fixture()
  for (const q of sideQuests) {
    g.travel(q.zone)
    const board = 'board-' + q.zone
    use(g, board)
    ageAction(g, 'ac-take-' + q.id)
    assert.equal(g.s.conquest.side.active, q.id)
    g = reload(g)
    while (g.markers.find((m) => m.kind === 'errand')) use(g, 'errand')
    for (const f of [...g.foes]) if (f.id.startsWith(q.id + '-foe')) g.harm(f, f.max, true)
    assert.equal(g.objective[2], board)
    use(g, board)
    ageAction(g, 'ac-claim-job')
    assert.equal(g.s.conquest.side.active, '')
    assert.ok(g.s.conquest.side.done.includes(q.id))
    use(g, board)
    ageAction(g, 'ac-take-' + q.id)
    assert.equal(g.s.conquest.side.active, '')
  }
  assert.equal(new Set(g.s.conquest.side.done).size, 30)
  assert.equal(g.s.conquest.essence, 30)
})
test('eight dungeons support traps, puzzle resets, both branches, checkpoint reloads, relics and three endings', () => {
  let g = fixture()
  g.travel('ashenmoor')
  use(g, 'dg-abyssal')
  assert.equal(g.grand, undefined)
  for (const [i, z] of kingdomZones.entries()) resolveCourt(g, z, i < 3)
  for (const [i, key] of Object.keys(dungeonMeta).entries()) {
    const z = kingdomZones.find((z) => kingdoms[z].dungeon === key) ?? 'ashenmoor'
    g.travel(z)
    use(g, 'dg-' + key)
    assert.equal(g.grand.run.stage, 0)
    for (let frame = 0; frame < 90; frame++) g.grand.update(1 / 60)
    assert.ok(g.grand.hazards.length)
    clear(g)
    use(g, 'pass')
    g = reload(g)
    const code = g.grand.puzzle
    use(g, 'seal' + code[1])
    assert.equal(g.grand.progress, 0)
    for (const j of code) use(g, 'seal' + j)
    assert.equal(g.grand.run.stage, 2)
    use(g, i % 2 ? 'secret' : 'honor')
    assert.equal(g.foes.length, i % 2 ? 1 : 3)
    clear(g)
    use(g, 'pass')
    g = reload(g)
    assert.equal(g.grand.run.stage, 4)
    const boss = g.foes[0]
    assert.equal(boss.kind, dungeonMeta[key].boss)
    g.harm(boss, boss.max * 0.6, false)
    g.update(0.02)
    assert.ok(boss.enraged)
    clear(g)
    use(g, 'pass')
    assert.equal(g.grand, undefined)
    assert.ok(g.s.conquest.armory.pieces.includes(boss.kind))
    assert.ok(g.has('depth-' + key))
  }
  assert.equal(g.page, 'conquestEnding')
  for (const e of ['unite', 'conquer', 'pact']) {
    const copy = reload(g)
    copy.open('conquestEnding')
    ageAction(copy, 'ac-end-' + e)
    ageAction(copy, 'ac-end-pact')
    assert.equal(reload(copy).s.conquest.ending, e)
  }
})
test('every new boss telegraphs a damaging pattern that changes in phase two', () => {
  const g = fixture()
  for (const { boss } of [...Object.values(kingdoms), ...Object.values(dungeonMeta)]) {
    g.spawn(boss, boss, 800, 600)
    const f = g.foes.at(-1)
    f.target = { x: 700, y: 610 }
    let changes = 0
    for (let i = 1; i <= 3; i++) {
      f.turn = i
      f.enraged = false
      const a = pattern(f)
      f.enraged = true
      const b = pattern(f)
      if (JSON.stringify(a) !== JSON.stringify(b)) changes++
      for (const p of [a, b]) assert.ok(p.charge || p.circles.length || p.angles.length, boss)
    }
    assert.ok(changes, boss)
  }
})
test('all four siege engines, stage saves, capture, duel and negotiated victory', () => {
  for (const [i, engine] of engines.entries()) {
    let g = fixture()
    const z = 'valdoria'
    atCourt(g, z)
    g.s.conquest.kingdoms[z].scout = i % 2 === 0
    regionalAction(g, 'conquer-' + z)
    use(g, engine)
    assert.equal(g.grand.run.stage, 1)
    g = reload(g)
    for (const id of ['west', 'east', 'gate']) {
      for (let j = 0; j < 9 && g.markers.some((m) => m.id === id); j++) {
        use(g, id)
        for (let n = 0; n < 36; n++) g.update(1 / 60)
      }
    }
    assert.equal(g.grand.run.stage, 3)
    for (let j = 0; j < 500 && g.grand.run.stage === 3; j++) {
      g.grand.army.cleave(g.p, 3500, 200)
      g.update(1 / 60)
    }
    assert.equal(g.grand.run.stage, 4)
    clear(g)
    use(g, 'keep')
    for (let n = 0; n < 244; n++) g.update(1 / 60)
    assert.equal(g.grand.run.stage, 5)
    if (i % 2) {
      use(g, 'duel')
      clear(g)
      g.update(0.02)
    } else use(g, 'parley')
    assert.equal(g.grand, undefined)
    assert.equal(reload(g).s.conquest.kingdoms[z].status, 'conquered')
  }
})
test('500 soldiers, ranged volleys, formation orders, cavalry, reinforcements, rally and rout', () => {
  const g = fixture()
  const army = new Army(g, 'valdoria', 250, 250)
  assert.equal(army.men.length, 470)
  let missiles = 0
  for (let i = 0; i < 232; i++) {
    army.update(1 / 30)
    missiles += army.bolts.length
  }
  assert.ok(missiles > 0)
  assert.equal(army.men.length, 500)
  assert.ok(army.count.every((n) => n < 250))
  assert.ok(army.morale.every((n) => n < 100))
  assert.ok(army.fatigue[0] > 0)
  army.rally()
  assert.equal(army.fatigue[0], 0)
  g.open('host')
  for (const f of formations) {
    assert.equal(g.s.conquest.command[0], f)
    ageAction(g, 'ac-order-0')
  }
  g.s.conquest.command.fill('retreat')
  beginRun(g, 'field', 'valdoria')
  g.grand.army.cleave(g.p, 3500, 300, undefined, 0)
  for (let i = 0; i < 500; i++) g.update(1 / 60)
  g.grand.army.cleave(g.p, 3500, 300, undefined, 0)
  g.update(0.02)
  assert.equal(g.grand, undefined)
  assert.equal(g.s.conquest.hostXp, 0)
})
test('a playable field victory uses the simulation and Rowan’s attacks', () => {
  const g = new Game()
  beginRun(g, 'field', 'valdoria')
  for (let i = 0; i < 1800 && g.grand; i++) {
    if (i === 110 || i === 501) g.grand.army.rally()
    g.update(1 / 30, 0, i < 22 ? -1 : 0, true)
  }
  assert.equal(g.page, null)
  assert.equal(g.grand, undefined)
  assert.ok(g.s.conquest.hostXp)
})
test('taxes, trade, rebellion, defense, garrisons and territory loss', () => {
  const g = fixture(),
    c = g.s.conquest
  resolveCourt(g, 'valdoria', true)
  const k = c.kingdoms.valdoria
  g.open('province')
  ageAction(g, 'ac-trade')
  ageAction(g, 'ac-tax')
  assert.equal(k.tax, 3)
  k.loyalty = 21
  const prev = g.s.bag.gold
  g.s.minutes += 1440
  dawn(g)
  assert.ok(g.s.bag.gold > prev)
  assert.equal(c.threat, 'valdoria')
  g.open('conquest')
  ageAction(g, 'ac-defend')
  assert.equal(g.grand.run.mode, 'defend')
  for (let i = 0; i < 470 && g.grand; i++) {
    g.grand.army.cleave(g.p, 4000, 300)
    g.update(1 / 60)
  }
  assert.equal(c.threat, undefined)
  assert.equal(k.loyalty, 90)
  for (const guards of [40, 2]) {
    k.peace = 0
    k.garrison = guards
    k.loyalty = 70
    c.threat = 'valdoria'
    c.deadline = g.dawnDay
    g.s.minutes += 1440
    dawn(g)
    assert.equal(k.status, guards === 40 ? 'conquered' : 'neutral')
  }
})
test('mount training, charging, equipment, skills, saved health, weapon unlocks and enchantment', () => {
  const g = fixture(),
    c = g.s.conquest
  g.equip(10)
  assert.equal(g.weapon, 0)
  g.open('stable')
  ageAction(g, 'ac-horse-palfrey')
  ageAction(g, 'ac-train')
  assert.ok(g.mounted)
  assert.equal(c.horse.level, 1)
  g.open('armory')
  for (let i = 3; i < weaponList.length; i++) ageAction(g, 'ac-learn-' + i)
  assert.equal(g.weapon, 10)
  c.armory.pieces.push('colossus')
  ageAction(g, 'ac-wear-colossus')
  c.essence = 2
  ageAction(g, 'ac-enchant-flame')
  assert.equal(c.armory.enchant, 'flame')
  const cap = hostCap(g.s)
  g.open('skills')
  ageAction(g, 'ac-skill-w-execute')
  assert.equal(c.skills.nodes.length, 0)
  for (const node of skillNodes) ageAction(g, 'ac-skill-' + node.id)
  assert.equal(hostCap(g.s), cap + 40)
  g.s.hp = g.maxHp
  const next = reload(g)
  assert.equal(next.s.hp, next.maxHp)
  assert.equal(next.weapon, 10)
  next.travel('valdoria')
  next.foes = []
  next.spawn('duelist', 'spar', next.p.x + 285, next.p.y, 4)
  next.started = true
  for (let i = 0; i < 42; i++) next.update(1 / 60, 1)
  assert.ok(next.foes.length === 0 || next.foes[0].hp < 200)
})
test('legacy saves migrate and corrupt run or inventory data is rejected', () => {
  const s = newGame()
  delete s.conquest
  assert.ok(readSave(JSON.stringify(s)).conquest)
  for (const bad of [
    { host: { rider: -1 } },
    { command: ['line'] },
    { run: { mode: 'dungeon', key: 'unknown', stage: 4, zone: 'valdoria' } },
    { activeWeapon: 24 },
  ]) {
    const s = newGame()
    Object.assign(s.conquest, bad)
    assert.equal(readSave(JSON.stringify(s)), null)
  }
  assert.equal(walkable('camp', [], regionPoint('camp', 996, 567)), true)
})

// Exercise the same tracker, locomotion and combat loop as the browser.
// No teleports, direct damage calls or forced stage transitions after deployment.
test('Rowan can take Valdoria and recover Bloodoath through normal movement and combat', () => {
  const g = fixture()
  g.s.xp = 1300
  g.s.boon = 'oak'
  g.s.hp = g.maxHp
  g.s.bag.potions = 10
  g.s.conquest.horse.active = g.s.conquest.horse.owned = true
  g.s.conquest.command.fill('wall')
  g.travel('valdoria')
  g.flag('colossus')
  for (const mode of ['siege', 'dungeon']) {
    beginRun(g, mode, 'valdoria', mode === 'siege' ? '' : 'crimson')
    const stages = new Set()
    for (let i = 0; i < 90 * 60 && g.grand && !g.page; i++) {
      const e = g.grand
      stages.add(e.run.stage)
      if (i % 24 === 0 && !g.intent && g.objective[2] !== 'conquest') g.track()
      if (
        i % 126 === 0 &&
        g.energy > 35 &&
        g.pulseCd <= 0 &&
        (g.foes.some((f) => Math.hypot(g.p.x - f.x, g.p.y - f.y) < 180) || e.army?.near(g.p, 1, 180))
      )
        g.pulse()
      if (i % 90 === 0 && g.s.hp < 120) g.drink()
      if (e.army?.time > 4 && e.army.rallyCd <= 0) e.army.rally()
      if (!g.intent && e.army && i % 6 === 0 && e.army.near(g.p, 1, 140)) g.attack()
      g.update(1 / 60, 0, 0, false, true)
    }
    assert.equal(stages.size, mode === 'siege' ? 6 : 5)
    assert.equal(g.grand, undefined)
    assert.equal(g.page, null)
  }
  assert.equal(g.s.conquest.kingdoms.valdoria.status, 'conquered')
  assert.ok(g.s.conquest.armory.pieces.includes('varkos'))
})
