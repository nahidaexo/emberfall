import { hostRoles, kingdoms, type HostUnitId as Unit, type Formation } from './conquest.ts'
import { bonus } from './armory.ts'
import { clamp, type Point, type KingdomZone } from './world.ts'
import type { Game } from './game.ts'

export type Soldier = Point & {
  id: number
  team: 0 | 1
  wing: number
  unit: Unit
  hp: number
  max: number
  cd: number
  stride: number
  face: number
  charge: number
  flash: number
  attack: number
  focus?: Soldier
  moving: boolean
  down: number
  morale: number
}
type Bolt = Point & { target: Soldier; time: number; duration: number; damage: number; color: string }
const levy: Unit[] = [
  'sword',
  'shield',
  'spear',
  'sword',
  'ha',
  'spear',
  'cav',
  'xbow',
  'sword',
  'spear',
  'knight',
  'berserker',
  'healer',
  'cav',
  'mage',
  'rider',
  'cataphract',
  'commander',
]
const rank = (id: Unit) => (hostRoles[id].range >= 1.6 ? 2 : hostRoles[id].role === 'cavalry' ? 0 : 1)
const sq = (p: Point, q: Point) => (p.x - q.x) ** 2 + (p.y - q.y) ** 2
const lane = (x: number) => Math.floor(x / 128)
export class Army {
  g: Game
  men: Soldier[] = []
  bolts: Bolt[] = []
  total = [0, 0]
  count = [0, 0]
  morale = [100, 100]
  fatigue = [0, 0]
  rallyCd = 0
  time = 0
  tick = 0
  private bins: Soldier[][] = Array.from({ length: 28 }, () => [])
  private damage = 1
  private pending = 0
  private reserves: Soldier[] = []
  private courtyard: boolean
  private defend: boolean
  private y: number
  constructor(g: Game, zone: KingdomZone, ally: number, enemy: number, courtyard = false, defend = false) {
    this.g = g
    this.courtyard = courtyard
    this.defend = defend
    this.y = courtyard ? 653 : 1390
    const c = g.s.conquest,
      b = bonus(g.s)
    this.damage = b.hostDamage * (1 + c.drills * 0.05 + Math.min(8, c.hostXp / 100) * 0.02)
    const roster = (Object.keys(c.host) as Unit[]).flatMap((id) => Array<Unit>(c.host[id]).fill(id))
    const regional = kingdoms[zone].unit
    for (const team of [0, 1] as const) {
      const n = team ? enemy : ally
      this.count[team] = this.total[team] = n
      const troops = Array.from({ length: n }, (_, i) =>
        team
          ? i % 6 === 0
            ? regional
            : levy[(i * 5) % levy.length]
          : (roster[Math.floor(i * Math.max(1, roster.length / n))] ?? levy[i % levy.length]),
      )
      troops.sort((a, b) => rank(a) - rank(b))
      for (let i = 0; i < n; i++) {
        const unit = troops[i],
          hp = Math.round(hostRoles[unit].hp * (team ? 1 : b.hostHp))
        const wing = i % 3,
          col = (Math.floor(i / 3) % 11) - 5
        const x = 1613 + (wing - 1) * (courtyard ? 630 : 840) + col * (courtyard ? 53 : 65)
        const y =
          this.y +
          (!!team !== defend ? -1 : 1) *
            (courtyard
              ? 94 + Math.floor(i / 33) * 44
              : 130 + Math.floor(i / 33) * Math.min(56, 390 / Math.ceil(n / 33)))
        const u: Soldier = {
          x,
          y,
          id: i * 2 + team,
          wing,
          team,
          unit,
          hp,
          max: hp,
          cd: (i * 0.13) % 1.4,
          stride: 0,
          face: team ? -1 : 1,
          charge: 0,
          flash: 0,
          attack: 0,
          moving: false,
          down: 0,
          morale: 100,
        }
        if (!courtyard && i >= n - (n > 250 ? Math.floor(n * 0.14) : 15)) this.reserves.push(u)
        else this.men.push(u)
      }
    }
    this.index()
  }
  private index() {
    for (const bin of this.bins) bin.length = 0
    for (const m of this.men) if (m.hp > 0) this.bins[lane(m.x)].push(m)
  }
  near(p: Point, team: number, r: number, wounded = false) {
    let best = r * r,
      hit: Soldier | undefined
    for (let i = Math.max(0, lane(p.x - r)); i <= Math.min(this.bins.length - 1, lane(p.x + r)); i++) {
      const bin = this.bins[i]
      for (const m of bin) {
        if (m.team !== team || m.hp <= 0 || (wounded && m.hp === m.max)) continue
        const d = sq(m, p)
        if (d < best) {
          best = d
          hit = m
        }
      }
    }
    return hit
  }
  private hit(m: Soldier, dmg: number) {
    if (m.hp <= 0) return
    m.hp = Math.min(m.max, m.hp - dmg)
    m.flash = dmg < 0 ? -0.22 : 0.17
    if (m.hp <= 0) {
      this.count[m.team]--
      m.down = 0.7
      this.morale[m.team] = Math.max(
        0,
        this.morale[m.team] - 85 / this.total[m.team] - (m.unit === 'commander' ? 2 : 0),
      )
    }
  }
  cleave(p: Point, r: number, n: number, angle?: number, team = 1) {
    for (const m of this.men)
      if (
        m.hp > 0 &&
        m.team === team &&
        sq(p, m) < r * r &&
        (angle === undefined || Math.cos(Math.atan2(m.y - p.y, m.x - p.x) - angle) > -0.28)
      ) {
        this.hit(m, n)
      }
  }
  arrow(p: Point, n: number) {
    const target = this.near(p, 1, 31)
    if (target) this.hit(target, n)
    return !!target
  }
  rally() {
    if (this.rallyCd > 0) return
    this.rallyCd = 12
    this.morale[0] = Math.min(110, this.morale[0] + 28)
    this.fatigue[0] = Math.max(0, this.fatigue[0] - 36)
    this.g.effect('ring', this.g.p, '#ffee90', 0.8, 510)
    for (const u of this.men) if (!u.team && sq(u, this.g.p) < 510 ** 2) this.hit(u, -14)
    this.g.sound('reward')
  }
  update(dt: number) {
    this.pending += dt
    while (this.pending >= 1 / 30) {
      this.pending -= 1 / 30
      this.advance(1 / 30)
    }
  }
  private advance(dt: number) {
    this.time += dt
    this.tick++
    if (this.reserves.length && this.time >= 7) {
      this.men.push(...this.reserves)
      this.reserves = []
      this.g.tell('Reinforcements have arrived')
    }
    this.rallyCd = Math.max(0, this.rallyCd - dt)
    for (const i of [0, 1]) this.fatigue[i] = Math.min(60, this.fatigue[i] + dt * 1.65)
    this.index()
    for (const u of this.men) {
      if (u.hp <= 0) {
        u.down -= dt
        continue
      }
      u.cd -= dt
      u.attack = Math.max(0, u.attack - dt)
      u.flash = Math.sign(u.flash) * Math.max(0, Math.abs(u.flash) - dt)
      const role = hostRoles[u.unit],
        cav = role.role === 'cavalry',
        ranged = role.range >= 1.6
      const order: Formation = u.team
        ? u.wing === 1
          ? 'line'
          : this.time < 5
            ? 'wedge'
            : 'line'
        : this.g.s.conquest.command[u.wing]
      const enemy = 1 - u.team
      if (!u.focus || u.focus.hp <= 0 || (u.id + this.tick) % 14 === 0) {
        u.focus =
          (u.unit === 'healer' ? this.near(u, u.team, 255, true) : undefined) ??
          this.near(u, enemy, 395) ??
          this.near(u, enemy, 3600)
      }
      const t = u.focus
      u.moving = false
      if (!t) continue
      const heal = t.team === u.team
      const reach = heal ? 245 : ranged ? role.range * (order === 'volley' ? 166 : 132) : 48 * role.range
      const d = Math.sqrt(sq(u, t)),
        sign = !!u.team !== this.defend ? 1 : -1
      u.face = t.x < u.x ? -1 : 1
      u.morale = this.morale[u.team]
      const retreat = order === 'retreat' || (u.morale < 18 && u.id % 4 < 2 && this.time < 36)
      if ((d > reach || retreat) && !heal) {
        const flank = order === 'flank' && this.time < 4
        const dx = flank ? (u.wing === 0 ? -1 : 1) * 180 : retreat ? 0 : t.x - u.x
        const dy = retreat ? -sign * 180 : flank ? sign * 215 : t.y - u.y
        const stamina = 1 - this.fatigue[u.team] * 0.005
        const speed =
          dt *
          role.speed *
          stamina *
          (order === 'wall'
            ? 59
            : order === 'ambush' && this.time < 2
              ? 0
              : order === 'wedge' || flank
                ? 135
                : 94)
        const k = speed / (Math.hypot(dx, dy) || 1)
        u.x += dx * k
        u.y += dy * k
        u.stride += speed
        u.moving = true
        if (cav) u.charge = Math.min(1, u.charge + speed / 175)
      } else if (u.cd <= 0 && d <= reach) {
        const counter = t.unit === 'spear' && cav
        const guard = !t.team ? this.g.s.conquest.command[t.wing] : 'line'
        const power =
          (u.team ? 1 : this.damage) *
          (0.68 + u.morale * 0.0038) *
          (order === 'ambush' && this.time < 7 ? 1.65 : 1)
        const armor = hostRoles[t.unit].armor + (guard === 'wall' ? 2 : guard === 'square' && cav ? 6 : 0)
        const n = heal
          ? -10
          : Math.max(
              2,
              Math.round(
                role.dmg *
                  power *
                  (counter ? 0.62 : 1 + u.charge * 1.6) *
                  (u.unit === 'spear' && hostRoles[t.unit].role === 'cavalry' ? 2 : 1) -
                  (u.unit === 'xbow' ? 0 : armor),
              ),
            )
        if (ranged) {
          const duration = 0.18 + d / 730
          this.bolts.push({
            x: u.x,
            y: u.y,
            target: t,
            time: duration,
            duration,
            damage: n,
            color: heal ? '#63ffb2' : u.unit === 'mage' ? '#cb8dff' : u.team ? '#ff9870' : '#fff1b9',
          })
        } else {
          this.hit(t, n)
          if (u.charge > 0.65 && !counter) {
            t.y += sign * 32
            this.g.effect('burst', t, '#ffcb70', 0.26, 38)
          }
        }
        u.attack = 0.29
        u.charge = 0
        u.cd = (ranged ? 1.32 : 0.87) + (u.id % 7) * 0.04 + this.fatigue[u.team] * 0.006
      }
      // Stagger local separation work across frames so adjacent ranks keep their shape.
      if ((this.tick + u.id) % 3 === 0) {
        for (const other of this.bins[lane(u.x)]) {
          if (other === u || other.hp <= 0) continue
          const d2 = sq(u, other)
          if (d2 < 32 ** 2) {
            const f = (32 - Math.sqrt(d2)) * 0.009
            u.x += (u.x - other.x || 1) * f
            u.y += (u.y - other.y) * f
          }
        }
      }
      u.x = clamp(u.x, 215, 3010)
      u.y = clamp(u.y, this.courtyard ? 410 : 860, this.courtyard ? 910 : 1980)
    }
    for (const b of this.bolts) if ((b.time -= dt) <= 0) this.hit(b.target, b.damage)
    this.bolts = this.bolts.filter((b) => b.time > 0)
  }
}
