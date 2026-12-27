import { outer, colors } from './ports.ts'
import type { Game, Enemy } from './game.ts'
import { islands } from './sea.ts'
import { pt, dist, step, type Point, type Spot } from './world.ts'

const gates = ['Break the watch', 'The inner lock', 'The guardian']
const clues = [
  'Open valves from cold to hot',
  'Catch the flame three times',
  'Pair Moon, Star and Sun',
  'Return each echo to the seal',
  'Dusk → Moon → Star → Dawn',
  'Cool twin vents in pairs',
  'Follow the drifting lanterns',
  'Bring Glass, Iron, Ink to the light',
]
const locations = [
  [374, 478],
  [746, 320],
  [1154, 476],
  [541, 716],
  [984, 738],
  [742, 559],
]
export class Delve {
  g: Game
  index: number
  stage: number
  visited: number[] = []
  carry = false
  elapsed = 0
  next = 2
  traps: (Point & { time: number })[] = []
  constructor(g: Game, index: number, stage: number) {
    this.g = g
    this.index = index
    this.stage = stage
    const guards: Enemy['kind'][][] = [
      ['raider', 'duelist'],
      ['yeti', 'valkyrie'],
      ['pixie', 'necro'],
      ['siren', 'ghoul'],
      ['valkyrie', 'pixie'],
      ['cinder', 'halberd'],
      ['ghoul', 'duelist'],
      ['raider', 'siren'],
    ]
    const tier = index % 4
    if (stage === 0)
      for (let i = 0; i < 5 + tier; i++) {
        const p = step(pt(768, 483), (i * Math.PI * 2) / (5 + tier), 233)
        g.spawn(guards[index][i % 2], 'watch' + i, p.x, p.y, 1.15 + tier * 0.33 + (index >= 4 ? 0.23 : 0))
      }
    if (stage === 2) {
      const boss = [...islands, ...outer][index].boss
      const ports = g.s.conquest.sea.terms.slice(0, 3)
      if (index === 3) g.invul += ports.filter((x) => x === 'charter').length * 1.5
      g.spawn(boss, boss, 768, 394, index === 3 ? 1 - 0.07 * ports.filter((x) => x === 'annex').length : 1)
    }
    for (const f of g.foes) f.active = true
  }
  get markers(): Spot[] {
    const mark = (id: string, name: string, x: number, y: number, sprite: number): Spot => ({
      id,
      kind: 'event',
      x,
      y,
      name,
      sprite,
      height: 89,
    })
    const n = this.visited.length
    if (this.stage !== 1)
      return this.g.foes.length
        ? []
        : [
            mark(
              'pass',
              this.stage === 0 ? 'Descend' : 'Recover ' + [...islands, ...outer][this.index].relic,
              768,
              338,
              107,
            ),
          ]
    if (this.index === 6) {
      const a = this.elapsed * 0.53 + n * 2.09
      return [mark('1', 'Lantern ' + (n + 1), 768 + 263 * Math.sin(a), 559 + 155 * Math.sin(2 * a), 106)]
    }
    if (this.index === 1) {
      const a = this.elapsed * 0.54 + n * 2.7
      return [mark('1', 'Stormfire', 768 + 363 * Math.cos(a), 533 + 181 * Math.sin(a), 105)]
    }
    if (this.carry) return [mark('seal', 'Release echo', 768, 559, 107)]
    const names = [
      ['Warm', 'Hot', 'Cold'],
      [],
      ['Moon', 'Star', 'Sun', 'Star', 'Moon', 'Sun'],
      ['Memory', 'Voice', 'Breath'],
      ['Dawn', 'Star', 'Dusk', 'Moon'],
      ['Ash', 'Coal', 'Flame', 'Coal', 'Ash', 'Flame'],
      [],
      ['Glass', 'Ink', 'Iron'],
    ][this.index]
    return names.flatMap((name, i) =>
      this.visited.includes(i)
        ? []
        : [mark(String(i), name, locations[i][0], locations[i][1], 104 + (names.indexOf(name) % 3))],
    )
  }
  get goal() {
    const left = this.g.foes[0],
      s = this.stage,
      m = this.markers
    const sequence = [
      [2, 0, 1],
      [1, 1, 1],
      [0, 4, 1, 3, 2, 5],
      [0, 1, 2],
      [2, 3, 1, 0],
      [0, 4, 1, 3, 2, 5],
      [1, 1, 1],
      [0, 2, 1],
    ][this.index]
    const n = this.visited.length
    const desired =
      [2, 5].includes(this.index) && n % 2 ? [4, 3, 5, 1, 0, 2][this.visited[n - 1]] : sequence[n]
    const id = m.find((v) => v.id === String(desired))?.id ?? m[0]?.id
    return [
      gates[s] + ' · ' + (s + 1) + '/3',
      s === 1
        ? clues[this.index] + ' · ' + n + '/' + sequence.length
        : left
          ? s === 2
            ? 'Defeat the guardian'
            : 'Clear the watch'
          : (m[0]?.name ?? ''),
      left?.id ?? id ?? '',
    ]
  }
  use(m: Spot) {
    if (!this.markers.some((a) => a.id === m.id && dist(a, this.g.p) < 100)) return false
    if (this.stage !== 1) return true
    const g = this.g,
      n = this.visited.length,
      i = Number(m.id)
    if (this.index === 3 || this.index === 7) {
      if (this.index === 7 && !this.carry && [0, 2, 1][n] !== i) {
        g.tell('Glass first, then iron, then ink')
        g.damageHero(12, m)
        return false
      }
      if (!this.carry) {
        this.carry = true
        this.visited.push(i)
        g.tell('Carry the echo to the middle')
        return false
      }
      this.carry = false
    } else {
      if (
        (this.index === 0 && [2, 0, 1][n] !== i) ||
        (this.index === 4 && [2, 3, 1, 0][n] !== i) ||
        ([2, 5].includes(this.index) && n % 2 === 1 && [4, 3, 5, 1, 0, 2][i] !== this.visited[n - 1])
      ) {
        this.visited.splice([0, 4].includes(this.index) ? 0 : n - 1)
        g.damageHero(12, m)
        g.tell('The lock snaps shut')
        return false
      }
      this.visited.push(i)
    }
    g.sound('rift')
    g.effect('ring', m, colors[this.index], 0.5, 115)
    return this.visited.length === ([2, 5].includes(this.index) ? 6 : this.index === 4 ? 4 : 3)
  }
  update(dt: number) {
    this.elapsed += dt
    if (this.stage === 2 || (this.stage === 0 && !this.g.foes.length)) return
    if (this.elapsed >= this.next) {
      this.next = this.elapsed + 3.7 - (this.index % 4) * 0.27
      for (let j = 0; j <= this.index % 4; j++) {
        const p = step(this.g.p, this.elapsed + j * 2.094, j ? 159 : 0)
        this.traps.push({ ...p, time: 1.45 })
      }
    }
    this.traps = this.traps.filter((p) => {
      p.time -= dt
      if (p.time > 0) return true
      this.g.effect('burst', p, colors[this.index], 0.46, 89)
      if (dist(this.g.p, p) < 89) this.g.damageHero(13, p)
      return false
    })
  }
}
