import { deployHost, bodyguard, bombard, linePosition } from './host.ts'
import type { Game, Enemy } from './game.ts'
import {
  pitched,
  company,
  fortification,
  isSiege,
  missionsData,
  orderName,
  standard,
  units,
  type Unit,
  type Mission,
} from './campaign.ts'
import { dir, dist, pt, step, type Point, type Spot } from './world.ts'
import { isBoss, threatens } from './encounters.ts'

export type Fighter = Point & {
  kind: Unit
  hp: number
  max: number
  protectedUntil: number
  cool: number
  swing: number
  face: number
  slot: number
  moving: boolean
}
export type Flight = {
  from: Point
  to: Point
  t: number
  life: number
  kind: 'stone' | 'fire' | 'heal' | 'arrow'
  hit: number
  target?: Enemy
}
export type Post = Spot & { progress: number }
const copy = (p: Point) => pt(p.x, p.y)
const isTarget = (e: Enemy) => !fortification(e.kind)
export class Battle {
  g: Game
  id: Mission
  army: Fighter[] = []
  posts: Post[] = []
  flights: Flight[] = []
  hazards: (Point & { t: number; r: number })[] = []
  order = 0
  rallyCd = 0
  rallyTime = 0
  cycle = 4.2
  volleys = 0
  artillery = 1.5
  bannerSafeUntil = 0
  bannerHp = 530
  bannerMax = 530
  anchor = pt(768, 765)
  engine = pt(768, 865)
  elapsed = 0
  constructor(g: Game, id: Mission) {
    this.g = g
    this.id = id
    this.bannerMax = this.bannerHp = 530 + g.s.realm.ranks.castle * 115
    this.start()
  }
  get grand() {
    return pitched(this.id)
  }
  get required() {
    return this.id === 'dunes' ? 2 : 3
  }
  get siege() {
    return isSiege(this.id)
  }
  get bossPhase() {
    return this.g.s.war.stage === 1
  }
  get captured() {
    return this.posts.filter((p) => p.progress >= 1).length
  }
  get markers() {
    return this.posts.filter((p) => p.progress < 1)
  }
  get armyAlive() {
    return this.army.filter((u) => u.hp > 0)
  }
  get goal(): string[] {
    const g = this.g
    const { title } = missionsData[this.id]
    const nearest = g.nearest(g.foes)
    if (g.s.war.stage === 2) return [title, 'Return to the council', '']
    if (this.bossPhase) {
      const boss = g.foes.find(isBoss)
      return [
        title,
        'Defeat ' +
          {
            dunes: 'the Brass Sting',
            pass: 'Kuro',
            eclipse: 'the Emperor',
            vault: 'Brasshorn',
            abbey: 'Mother Vesper',
            redwall: 'King Oran',
            ivywall: 'Queen Ilex',
            dawn: 'the Oath Eater',
          }[this.id],
        boss?.id ?? '',
      ]
    }
    if (this.grand) {
      const post = g.nearest(this.markers)
      return this.captured < this.required
        ? [title, 'Hold circles · ' + this.captured + '/' + this.required, post?.id ?? '']
        : [title, 'Rout the army · ' + g.foes.length + ' left', nearest?.id ?? '']
    }
    if (this.id === 'vault') {
      const molds = g.foes.filter((f) => f.kind === 'mold')
      return [title, 'Shatter the molds · ' + (3 - molds.length) + '/3', g.nearest(molds)?.id ?? '']
    }
    if (this.id === 'dawn')
      return [title, 'Defend the standard · ' + g.foes.length + ' left', nearest?.id ?? '']
    const post = g.nearest(this.markers)
    if (this.id === 'abbey') return [title, 'Hold bell circles · ' + this.captured + '/3', post?.id ?? '']
    const gate = g.foes.find((f) => f.kind === 'gatehouse')
    return this.captured
      ? [
          title,
          'Breach the gate · ' + Math.ceil((100 * (gate?.hp ?? 0)) / (gate?.max ?? 1)) + '%',
          'gatehouse',
        ]
      : [title, 'Hold a flank circle', 'post0']
  }
  start() {
    const { g, id } = this
    g.stop()
    g.stroke = undefined
    g.invul = 1.4
    g.dash = 0
    g.energy = 100
    g.pulseCd = g.parryCd = g.parryTime = g.attackCd = 0
    g.shots = []
    g.effects = []
    g.foes = []
    g.s.hero = pt(768, id === 'dawn' ? 690 : this.siege ? 776 : 724)
    this.anchor = copy(g.p)
    const add = (kind: Unit) => {
      const slot = this.army.length
      const max = company[kind].hp + g.s.realm.ranks.barracks * 20
      const offset = (1 + (Math.floor(slot / 2) % 3)) * (slot % 2 ? -1 : 1)
      this.army.push({
        ...pt(768 + offset * 81, g.p.y - 45 + Math.floor(slot / 6) * 71),
        kind,
        slot,
        hp: max,
        max,
        protectedUntil: 0,
        cool: slot * 0.074,
        swing: 0,
        face: -1,
        moving: false,
      })
    }
    for (const k of units) for (let i = 0; i < g.s.war.roster[k]; i++) add(k)
    if (this.grand) return deployHost(this, add)
    if (id === 'dawn') {
      for (const kingdom of ['redwall', 'ivywall'] as const)
        if (g.s.war[kingdom] === 'ally') {
          add('guard')
          add(kingdom === 'redwall' ? 'bow' : 'medic')
        }
    }
    if (g.s.war.stage === 2) return
    if (this.bossPhase) {
      this.boss()
      return
    }
    if (this.siege || id === 'abbey') {
      const points = this.siege
        ? [
            [374, 566],
            [1162, 566],
          ]
        : [
            [313, 550],
            [768, 328],
            [1223, 550],
          ]
      points.forEach(([x, y], i) =>
        this.posts.push({
          x,
          y,
          kind: 'post',
          id: 'post' + i,
          name: this.siege ? (i ? 'East tower' : 'West tower') : 'Choir bell',
          sprite: this.siege ? 95 : 46,
          height: 88,
          progress: 0,
        }),
      )
    }
    if (id === 'vault') {
      for (const [x, y] of [
        [316, 491],
        [768, 304],
        [1220, 491],
      ])
        g.spawn('mold', 'mold' + x, x, y)
      this.squad(
        ['lancer', 'bolt', 'lancer', 'bolt'],
        [
          [512, 494],
          [320, 355],
          [1024, 494],
          [1216, 355],
        ],
      )
    } else if (id === 'abbey') {
      this.squad(
        ['thorn', 'hex', 'thorn', 'hex'],
        [
          [486, 561],
          [348, 318],
          [1050, 561],
          [1188, 318],
        ],
      )
    } else if (this.siege) {
      g.spawn('gatehouse', 'gatehouse', 768, id === 'redwall' ? 308 : 350)
      const [a, b] = id === 'redwall' ? (['lancer', 'bolt'] as const) : (['thorn', 'hex'] as const)
      this.squad(
        [a, b, a, a, b, a],
        [
          [387, 512],
          [506, 397],
          [683, 504],
          [853, 504],
          [1030, 397],
          [1149, 512],
        ],
      )
    } else {
      this.squad(
        ['thorn', 'bolt', 'lancer', 'hex', 'thorn', 'lancer', 'bolt', 'hex'],
        [
          [235, 651],
          [335, 362],
          [550, 300],
          [1147, 364],
          [1301, 651],
          [986, 300],
          [642, 301],
          [900, 277],
        ],
      )
    }
  }
  squad(kinds: Enemy['kind'][], positions: number[][]) {
    kinds.forEach((kind, i) => {
      const [x, y] = positions[i]
      this.g.spawn(kind, kind + i, x, y)
      this.g.foes.at(-1)!.active = true
    })
  }
  boss() {
    const { g, id } = this
    const m = missionsData[id]
    g.spawn(m.boss, m.boss, this.grand ? 1267 : 768, this.grand ? 517 : this.siege ? 407 : 370)
    if (this.grand) bodyguard(this)
    if (this.siege)
      this.squad(id === 'redwall' ? ['bolt', 'lancer'] : ['hex', 'thorn'], [
        [480, 436],
        [1056, 436],
      ])
    g.effect('ring', g.foes[0], '#ffb674', 0.87, 215)
  }
  advance() {
    const { g } = this
    if (this.grand) this.posts = []
    g.s.war.stage = 1
    g.foes = []
    g.shots = []
    this.flights = []
    this.hazards = []
    g.stop()
    this.boss()
    this.cycle = 4
    this.volleys = 0
    g.heal(45)
    g.tell(
      (this.grand ? 'The commander takes the field' : this.siege ? 'Gate breached' : 'The guardian wakes') +
        ' · +45 HP',
    )
    g.shake = 0.24
    g.sound('rift')
    g.changed()
  }
  defeated(f: Enemy) {
    const { g } = this
    if (g.page || g.s.war.stage === 2) return
    if (isBoss(f)) {
      g.s.war.stage = 2
      g.foes = []
      g.shots = []
      this.flights = []
      this.hazards = []
      g.open('victory')
      g.changed()
    } else if (
      f.kind === 'gatehouse' ||
      (f.kind === 'mold' && !g.foes.some((v) => v.kind === 'mold')) ||
      (this.grand && !this.bossPhase && this.captured >= this.required && !g.foes.length) ||
      (this.id === 'dawn' && !g.foes.length)
    )
      this.advance()
  }
  command(id: string) {
    const g = this.g
    if (g.page) return
    if (id === 'order') {
      this.order = (this.order + 1) % 3
      this.anchor = copy(g.p)
      g.tell(
        ['Escort · Stay close to Rowan', 'Charge · Hunt the nearest foe', 'Hold · Defend this position'][
          this.order
        ],
      )
      g.effect('ring', g.p, '#80eaff', 0.45, 135)
    } else if (id === 'rally' && this.rallyCd <= 0) {
      this.rallyTime = 5
      this.rallyCd = 18
      const amount = g.has('won-abbey') ? 54 : 24
      g.heal(amount)
      for (const man of this.armyAlive) {
        man.hp = Math.min(man.max, man.hp + amount)
        g.effect('ring', man, '#76fcd9', 0.45, 46)
      }
      g.effect('ring', g.p, '#ffcb53', 0.68, 370)
      g.tell('Rally · Restored ' + amount + ' HP · Haste for 5 seconds')
      g.sound('reward')
    }
  }
  get orderLabel() {
    return orderName[this.order]
  }
  target(f: Enemy): Point {
    if (this.id === 'dawn' && ((f.kind === 'wyrm' && f.turn % 2 === 1) || dist(f, standard) < 145))
      return standard
    const ally = this.closest(f, dist(f, this.g.p) * (isBoss(f) ? 0.74 : 1.1))
    return (
      ally ??
      (this.id === 'dawn' && !isBoss(f) && dist(f, standard) < dist(f, this.g.p) ? standard : this.g.p)
    )
  }
  closest(p: Point, limit: number) {
    let near: Fighter | undefined,
      best = limit * limit
    for (const u of this.army) {
      if (!u.hp) continue
      const d = (u.x - p.x) ** 2 + (u.y - p.y) ** 2
      if (d < best) {
        near = u
        best = d
      }
    }
    return near
  }
  wound(u: Fighter, hit: number) {
    // A single radial volley can overlap several times at its origin.
    if (this.elapsed < u.protectedUntil) return
    u.protectedUntil = this.elapsed + 0.35
    const damage = Math.ceil(
      hit *
        (this.grand ? (this.bossPhase ? 1.4 : 1.92) : 1) *
        (u.kind === 'guard' ? 0.62 : 1) *
        (this.order === 2 ? 0.64 : 1),
    )
    u.hp = Math.max(0, u.hp - damage)
    this.g.effect('burst', u, u.hp ? '#ffac6b' : '#83d9ff', 0.28, u.hp ? 24 : 48)
  }
  hitBanner(hit: number) {
    if (this.elapsed < this.bannerSafeUntil) return
    this.bannerSafeUntil = this.elapsed + 0.55
    this.bannerHp = Math.max(0, this.bannerHp - hit)
    this.g.effect('burst', standard, '#ffc820', 0.35, 52)
  }
  strike(f: Enemy, hit: number) {
    for (const u of this.armyAlive) if (threatens(f, u)) this.wound(u, hit)
    if (this.id === 'dawn' && threatens(f, standard)) this.hitBanner(hit)
  }
  intercept(p: Point, hit: number) {
    const unit = this.closest(p, 23)
    if (unit) {
      this.wound(unit, hit)
      return true
    }
    if (this.id === 'dawn' && dist(p, standard) < 36) {
      this.hitBanner(hit)
      return true
    }
    return false
  }
  fly(kind: Flight['kind'], from: Point, to: Point, life: number, hit = 0, target?: Enemy) {
    this.flights.push({ kind, from: copy(from), to: copy(to), t: 0, life, hit, target })
  }
  soldier(u: Fighter, dt: number) {
    const { g } = this
    const medic = u.kind === 'medic',
      ranged = u.kind === 'bow'
    const haste = this.rallyTime > 0 ? 1.55 : 1
    u.cool -= dt * haste
    u.swing -= dt
    const center = this.order === 2 ? this.anchor : g.p
    const formation = this.grand ? linePosition(u, this) : step(center, 2.4 * u.slot - 0.85, 64 + u.slot * 6)
    const range = medic ? 320 : ranged ? 403 : 90
    const leash = this.order === 2 ? 250 : this.order === 1 ? Infinity : 325
    let foe: Enemy | undefined,
      best = Infinity
    if (!medic)
      for (const f of g.foes) {
        if (!isTarget(f)) continue
        const place = this.grand ? formation : center
        if (
          this.order !== 1 &&
          (f.x - place.x) ** 2 + (f.y - place.y) ** 2 >= (leash + (ranged ? 180 : 0)) ** 2
        )
          continue
        const d = (u.x - f.x) ** 2 + (u.y - f.y) ** 2
        if (d < best) {
          foe = f
          best = d
        }
      }
    if (!foe && !this.grand)
      foe = g.nearest(
        g.foes.filter((f) => f.kind === 'mold' || (this.captured && f.kind === 'gatehouse')),
        leash,
        u,
      )
    let to: Point = formation
    if (medic) {
      const wounded = this.armyAlive
        .filter((v) => v.hp < v.max - 8)
        .sort((a, b) => a.hp / a.max - b.hp / b.max)[0]
      const hurt = g.s.hp < g.maxHp - 12
      const heal = hurt && (!wounded || g.s.hp / g.maxHp < wounded.hp / wounded.max) ? g.p : wounded
      if (heal && dist(u, heal) <= range && u.cool <= 0) {
        if (heal === g.p) g.heal(14)
        else if (wounded) wounded.hp = Math.min(wounded.max, wounded.hp + 21)
        this.fly('heal', u, heal, 0.36)
        u.cool = 2.2
        u.swing = 0.43
      }
    } else if (foe) {
      to = foe
      const distance = dist(u, foe)
      u.face = dir(u, foe)
      if (distance <= range) {
        to = u
        if (u.cool <= 0) {
          u.swing = 0.32
          u.cool = ranged ? 1.3 : 0.92
          const force = Math.round(
            ((ranged ? 17 : 13) + g.damage * 0.1) * (this.grand ? (isBoss(foe) ? 0.36 : 0.89) : 1),
          )
          if (ranged) this.fly('arrow', u, foe, distance / 700, force, foe)
          else {
            g.effect('arc', u, '#aaf0ff', 0.17, 72, u.face)
            g.harm(foe, force, false)
          }
        }
      }
    }
    u.moving = dist(u, to) > 13
    if (u.moving) {
      u.face = dir(u, to)
      g.move(u, u.face, dt * (this.order === 1 ? 197 : 226))
    }
    for (const other of this.army)
      if (other !== u && other.hp && (u.x - other.x) ** 2 + (u.y - other.y) ** 2 < 54 ** 2)
        g.move(u, dir(other, u), dt * 62)
    if (dist(u, g.p) < 54) g.move(u, dir(g.p, u), dt * 105)
  }

  impact(p: Point, r: number, hit: number) {
    const { g } = this
    if (dist(p, g.p) < r) g.damageHero(hit, p)
    for (const u of this.armyAlive) if (dist(p, u) < r) this.wound(u, hit)
    g.effect('ring', p, '#ff9954', 0.35, r)
    g.effect('burst', p, '#ffca60', 0.48, r)
    g.shake = 0.12
  }
  update(dt: number) {
    const { g, id } = this
    if (g.page || g.s.war.stage === 2) return
    if (this.bannerHp <= 0) {
      g.travel('town')
      g.open('routed')
      return
    }
    this.elapsed += dt
    this.rallyCd = Math.max(0, this.rallyCd - dt)
    this.rallyTime = Math.max(0, this.rallyTime - dt)
    for (const u of this.armyAlive) {
      if (g.page) return
      this.soldier(u, dt)
    }
    if (g.page) return
    if (!this.bossPhase)
      for (const p of this.markers) {
        if (dist(g.p, p) > 104) continue
        p.progress = Math.min(1, p.progress + dt / (id === 'abbey' ? 1.8 : 2.35))
        if (p.progress === 1) {
          g.effect('burst', p, '#5affdc', 0.75, 138)
          g.sound('reward')
          if (this.grand) {
            g.tell('Battery silenced · ' + this.captured + '/' + this.required)
            if (this.captured >= this.required && !g.foes.length) this.advance()
          } else if (this.siege)
            g.tell(
              this.captured === 2
                ? 'Both towers silenced · Gate exposed'
                : 'Ward broken · Storm the gate or take the second tower',
            )
          else {
            g.tell('Silenced a bell · ' + this.captured + '/3')
            if (this.captured === 3) this.advance()
          }
        }
      }
    this.cycle -= dt
    if (this.cycle <= 0) {
      this.volleys++
      if (this.grand) bombard(this)
      else if (id === 'vault') {
        this.cycle = this.bossPhase ? 3.1 : 4.3
        const point = copy(g.p)
        this.hazards.push({ ...point, t: 1.36, r: 98 })
        for (let i = -2; i <= 2; i++)
          if (i)
            this.hazards.push({ ...step(point, this.volleys % 2 ? 0 : Math.PI / 2, i * 170), t: 1.36, r: 84 })
      } else if (id === 'abbey' && !this.bossPhase) {
        if (!this.posts.some((p) => dist(p, g.p) <= 104)) g.damageHero(19, pt(768, 485))
        g.effect('ring', pt(768, 485), '#37eafa', 0.75, 730)
        this.cycle = 5.4
      } else if (this.siege && !this.bossPhase) {
        for (const p of this.markers) {
          const from = pt(p.x, 240)
          this.fly('fire', from, g.p, 1.56, 19)
        }
        if (this.markers.length && this.volleys % 3 === 0 && g.foes.length < 6) {
          const kind = id === 'redwall' ? 'lancer' : 'thorn'
          g.spawn(kind, 'sortie' + this.volleys, 768, 396)
          g.foes.at(-1)!.active = true
        }
        this.cycle = id === 'redwall' ? 3.65 : 3.1
      } else if (id === 'dawn' && this.bossPhase) {
        this.cycle = 9.7
        if (g.foes.length < 6) {
          for (const [kind, x] of [
            ['lancer', 335],
            ['thorn', 1201],
          ] as const) {
            g.spawn(kind, kind + '-wave' + this.volleys, x, 341)
            g.foes.at(-1)!.active = true
          }
        }
      }
    }
    if (this.siege && !this.bossPhase && g.has('won-vault') && this.captured) {
      this.artillery -= dt
      const gate = g.foes.find((f) => f.kind === 'gatehouse')
      if (gate && this.artillery <= 0) {
        this.fly('stone', this.engine, gate, 1.16, 218, gate)
        this.artillery = 3.2
        g.effect('burst', this.engine, '#d9c599', 0.29, 44)
      }
    }
    for (const h of this.hazards) {
      h.t -= dt
      if (h.t <= 0) this.impact(h, h.r, 18)
    }
    this.hazards = this.hazards.filter((h) => h.t > 0)
    for (const shot of this.flights) {
      if (g.page) break
      shot.t += dt
      if (shot.t < shot.life) continue
      if (shot.kind === 'fire') this.impact(shot.to, 112, shot.hit)
      else if (shot.target && g.foes.includes(shot.target)) {
        if (shot.kind === 'stone') {
          g.shake = 0.2
          g.effect('burst', shot.to, '#ffc777', 0.51, 114)
          g.sound('strike')
        }
        g.harm(shot.target, shot.hit, false)
      }
    }
    this.flights = this.flights.filter((p) => p.t < p.life)
  }
}
