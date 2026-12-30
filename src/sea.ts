import { nextFerry, ferryDone, signal } from './ferry.ts'
import { berths, ports, portIndex, portLock, outer, portNames } from './ports.ts'
import type { Game } from './game.ts'
import { clamp, dir, dist, pt, step, type Point } from './world.ts'

// Each island is a campaign on the sea chart. Its three victories persist independently.
export const islands = [
  {
    name: 'Solcara',
    queen: 'The salt queen',
    color: '#ffbc65',
    shore: 'valdoria',
    boss: 'brineclaw',
    dungeon: 'The Copper Wells',
    relic: 'Shell of Tides',
    missions: ['Bread for the blockade', 'The saffron landing', 'Salt in the cistern'],
    tale: [
      'Queen Ines has chained the grain fleet to the reef. The baker’s son found a copper pipe in a sack of grain. It hums your name. Get his green-sailed ship to the eastern channel alive.',
      'The boy fits the pipe to a broken pump. Salt water drips onto his bread. Break through the royal guard to reach the pumps.',
      'The crab king has been pinching the pipes shut. Something underneath is singing through them. Turn the three valves and wake him.',
    ],
    after:
      'When the first clear water runs out, Ines is still in the queue. The baker hands her a loaf. Inside the Shell is the first verse of the drowned sailors’ song.',
    objective: 'Escort the green ship and sink the blockade',
    perk: 'Your flagship gains 40 hull.',
  },
  {
    name: 'Skeld',
    queen: 'The beacon jarl',
    color: '#a2edff',
    shore: 'frostgard',
    boss: 'thunderwing',
    dungeon: 'The White Belfry',
    relic: 'Storm Pinion',
    missions: ['The false lights', 'Footprints on the ice', 'The bell with no tongue'],
    tale: [
      'Two signal forts are calling ships onto the teeth of the reef. Mara taps out the flashes. You know this lullaby. Someone sang it in Briar Glen. Silence the forts.',
      'The jarl’s children keep that tune on their lips to remember the way home in fog. His guards refuse to let anyone cross the ice.',
      'Kera stole the bell’s tongue to stop the false signals. The forts are silent now. Chase the moving light across the ice before facing the bird.',
    ],
    after:
      'The bell sounds across the channels. The children sing the missing verse into the hollow of a feather.',
    objective: 'Destroy both signal forts',
    perk: 'Ram recharges in four seconds instead of six.',
  },
  {
    name: 'Viridane',
    queen: 'The coral regent',
    color: '#72edbc',
    shore: 'sylvaris',
    boss: 'coraline',
    dungeon: 'Orchard of Bones',
    relic: 'Green Lantern',
    missions: ['A ship returns twice', 'The root battalions', 'An orchard under glass'],
    tale: [
      'The drowned sailors of Stormhaven have come back with green flowers in their eyes. Break the ghost convoy. Expect a second wave from the east.',
      'The regent plants a tree for every sailor lost. Now the roots have pulled his palace under. Cut a path to the orchard.',
      'Every grave reflects its twin. Match the runes in pairs, then drive the regent’s gardener away from the dead.',
    ],
    after:
      'The gardeners send a sapling to every widow. By lantern light, the roots spell out the sailors’ names.',
    objective: 'Sink both waves of ghost ships',
    perk: 'An extra repair crew sails with you.',
  },
  {
    name: 'Nacreon',
    queen: 'The keeper of names',
    color: '#d6abff',
    shore: 'ashenmoor',
    boss: 'pelagos',
    dungeon: 'The Ninth Sound',
    relic: 'Pearl of Names',
    missions: ['The black flagship', 'Eight hundred banners', 'The ninth sound'],
    tale: [
      'Mara sings both verses and reads the names. The Lantern reveals Nacreon. A black flagship circles its harbor like the hand of a clock. Sink it to open the channel for the army.',
      'Every soldier on this shore wears the name of someone swept out to sea. Break the keeper’s army and give those names back.',
      'A serpent has been humming the names to keep the drowned asleep. Carry the three echoes into the center seal and hear the last name.',
    ],
    after:
      'The last name is Rowan. Mara looks up. “You’re alive.” The Pearl kept every name the Hollow Bell heard, even those sung to a child. In the silence after your name, a voice starts again. “Rowan, row home.” You know the rest by heart.',
    objective: 'Sink the black flagship',
    perk: 'The Pearl adds 10 power to every weapon.',
  },
] as const
export type Isles = (typeof islands)[number]
export type Fleet = {
  chapter: number[]
  terms: string[]
  hull: number
  guns: number
  escorts: number
  selected: number
  dispatch: string
}
export function newFleet(): Fleet {
  return {
    chapter: [0, 0, 0, 0],
    terms: ['', '', '', ''],
    hull: 0,
    guns: 0,
    escorts: 0,
    selected: 0,
    dispatch: '',
  }
}
export const seaModes = ['naval', 'landing', 'delve'] as const
export const maritime = (mode: string) => seaModes.some((m) => m === mode)
export const access = (s: Fleet, i: number) => i < 3 || s.terms.slice(0, 3).every(Boolean)
export function validFleet(s: Fleet) {
  if (!s || !Array.isArray(s.terms) || !Array.isArray(s.chapter) || (s.chapter[3] && !access(s, 3)))
    return false
  const rank = (n: number) => Number.isInteger(n) && n >= 0 && n <= 3
  return (
    [s.selected, s.hull, s.guns, s.escorts].every(rank) &&
    s.chapter.length === 4 &&
    s.chapter.every(rank) &&
    s.terms.length === 4 &&
    s.terms.every((v, i) => ['', 'annex', 'charter'].includes(v) && (!v || s.chapter[i] === 3)) &&
    typeof s.dispatch === 'string' &&
    !/[<>]/.test(s.dispatch)
  )
}
export const armySize = (i: number) => [290, 325, 360, 400][i]
export type Ship = Point & {
  id: number
  art: number
  red: boolean
  hp: number
  max: number
  cd: number
  angle: number
  vx: number
  vy: number
  flash: number
  wake: Point[]
  dead: number
}
type Shot = Point & {
  to: Point
  red: boolean
  delay: number
  time: number
  life: number
  damage: number
  r: number
}
type Splash = Point & { fire: boolean; time: number; size: number }
const inBounds = (p: Point) => {
  p.x = clamp(p.x, 160, 3060)
  p.y = clamp(p.y, 195, 2000)
}
export class Naval {
  g: Game
  index: number
  boats: Ship[] = []
  shots: Shot[] = []
  debris: Splash[] = []
  drops: Point[] = []
  rocks = [pt(570, 484), pt(806, 1590), pt(1490, 694), pt(1890, 1480), pt(2430, 500), pt(2670, 1690)]
  helm?: Point
  lock?: Ship
  time = 0
  boost = 0
  boostCd = 0
  mortar = 0
  repairs = 2
  wave = 1
  passage = false
  grandFleet = false
  salvo = 0
  destination?: Point & { i: number; name: string }
  ferry?: ReturnType<typeof nextFerry>
  aboard = false
  get dock() {
    const berth = this.passage ? this.g.nearest(berths, 210, this.hero) : undefined
    // Passing a pier on the way to a different port or skiff must not end the voyage.
    if (this.destination && this.destination !== berth) return undefined
    return !this.aboard || this.ferry?.home === berth ? berth : undefined
  }
  private checkpoint() {
    const r = this.g.s.conquest.run
    if (r?.mode !== 'passage' || !this.hero.hp) return
    r.crossing = {
      ships: this.boats.map(({ x, y, hp }) => ({ x, y, hp })),
      cargo: this.drops.map(({ x, y }) => ({ x, y })),
      course: this.destination?.i ?? -1,
      passenger: this.aboard ? this.ferry?.id : undefined,
      repairs: this.repairs,
      order: this.order,
    }
  }
  chart(i: number) {
    const berth = i === signal ? (this.aboard ? this.ferry?.home : this.ferry) : berths[i]
    if (!this.passage || !berth) return false
    if (this.aboard && berth !== this.ferry?.home) {
      this.g.tell('Deliver your passenger or withdraw in Fleet')
      return false
    }
    const lock = portLock(this.g.s.flags, this.fleet.terms, i)
    if (lock) {
      this.g.tell(lock)
      return false
    }
    this.destination = berth
    this.helm = pt(berth.x, berth.y)
    this.checkpoint()
    return true
  }
  disembark() {
    const b = this.dock
    if (!b) {
      this.g.tell(this.destination ? this.objective : 'Steer closer to the lights of a harbor')
      return
    }
    const lock = portLock(this.g.s.flags, this.fleet.terms, b.i)
    if (lock) {
      this.g.tell(lock)
      return
    }
    if (b.i < 4) this.fleet.selected = b.i
    const g = this.g
    const rescued = this.aboard && !!this.ferry && this.ferry.home === b && !g.has(this.ferry.id)
    if (rescued && this.ferry) {
      g.flag(this.ferry.id)
      g.s.bag.gold += 45
      g.earn(60)
    }
    g.travel(ports[b.i] ?? 'camp')
    g.spatialSound('dock')
    if (rescued) g.open('harbor')
  }
  get ward() {
    return !this.grandFleet && this.index === 3 && this.boats.some((b) => b.art === 7 && b.hp > 0)
  }
  get objective() {
    if (this.passage) {
      const b = this.dock
      if (b) return 'E · Dock at ' + b.name
      if (this.aboard && this.ferry) return this.ferry.name + ' aboard · Dock at ' + this.ferry.home.name
      if (this.destination?.i === signal)
        return 'Rescue ' + this.destination.name + ' · ' + Math.round(dist(this.hero, this.destination)) + ' m'
      return this.destination
        ? 'Bound for ' + this.destination.name + ' · ' + Math.round(dist(this.hero, this.destination)) + ' m'
        : 'Tap a port or choose a course in Fleet'
    }
    if (this.grandFleet) return outer[this.index].objective
    if (this.ward) return 'Sink the two violet ward ships'
    if (this.index === 0 && !this.foe.length) return 'Guard the grain ship to the eastern lights'
    return islands[this.index].objective
  }
  wind = 0
  order = 0
  ended = ''
  merchant?: Ship
  get hero() {
    return this.boats[0]
  }
  get foe() {
    return this.boats.filter((b) => b.red && b.hp > 0)
  }
  get fleet() {
    return this.g.s.conquest.sea
  }
  get title() {
    if (this.passage) return 'Open Sea'
    if (this.grandFleet) return portNames[ports[this.index + 4]]
    return islands[this.index].name
  }
  get target() {
    const candidates = this.ward ? this.foe.filter((b) => b.art === 7) : this.foe
    return this.lock && candidates.includes(this.lock)
      ? this.lock
      : this.g.nearest(candidates, Infinity, this.hero)
  }
  constructor(g: Game, index: number, mode = 'naval') {
    this.g = g
    this.index = index
    const s = this.fleet
    if (mode === 'passage') {
      this.passage = true
      this.ferry = nextFerry(g.s.flags)
      const b = berths[portIndex(g.s.zone)] ?? berths[8]
      this.rocks = []
      this.add(0, b.x, b.y, 350 + 60 * s.hull)
      this.add(1, b.x - 104, b.y + 165, 145)
      this.add(3, b.x + 123, b.y - 180, 151)
      for (const [x, y] of [
        [1230, 830],
        [2170, 1340],
        [2160, 782],
        [1080, 1250],
      ])
        this.add(4, x, y, 124)
      this.drops = [pt(1150, 560), pt(2130, 1020), pt(1890, 1555)]
      const saved = g.s.conquest.run?.crossing
      if (saved) {
        saved.ships.forEach(({ x, y, hp }, i) =>
          Object.assign(this.boats[i], { x, y, hp: Math.min(hp, this.boats[i].max) }),
        )
        this.drops = saved.cargo
        this.aboard = !!this.ferry && saved.passenger === this.ferry.id
        this.repairs = saved.repairs
        this.order = saved.order
        if (saved.course >= 0) this.chart(saved.course)
      }
      g.s.hero = pt(this.hero.x, this.hero.y)
      return
    }
    if (mode === 'flotilla') {
      this.grandFleet = true
      this.rocks = [pt(1540, 502), pt(1710, 1735)]
      const allies = 8 + s.escorts + ports.filter((z) => g.has('watch-' + z) || g.has('free-' + z)).length
      this.add(0, 1040, 1090, 460 + s.hull * 65 + (s.chapter[0] === 3 ? 40 : 0))
      g.s.hero = pt(this.hero.x, this.hero.y)
      for (let j = 0; j < allies; j++)
        this.add(j % 3 ? 1 : 3, 750 - 203 * Math.floor(j / 7), 335 + (j % 7) * 250, 205)
      this.repairs = (s.chapter[2] === 3 ? 5 : 4) + Number(ferryDone(g.s.flags)) + Number(g.has('finn-ferry'))
      this.line()
      return
    }
    this.add(0, 974, 1090, 300 + 60 * s.hull + (s.chapter[0] === 3 ? 40 : 0))
    if (s.chapter[2] === 3) this.repairs++
    g.s.hero = pt(this.hero.x, this.hero.y)
    for (let j = 0; j < 2 + s.escorts; j++)
      this.add(j % 2 ? 3 : 1, 675 - 132 * Math.floor(j / 2), 1090 + (j % 2 ? -1 : 1) * (210 + 52 * j), 126)
    if (index === 0) this.merchant = this.add(2, 480, 1190, 235)
    if (index === 1) {
      this.add(11, 2230, 710, 220)
      this.add(11, 2400, 1400, 220)
    }
    if (index === 3) {
      // Free captains bring their own cutters. Crown ports supply iron for the guns.
      for (let i = 0; i < 3; i++) if (s.terms[i] === 'charter') this.add(1, 380 + 185 * i, 580, 145)
    }
    this.armada()
  }
  private line() {
    const i = this.index
    const count = [14, 18, 21, 27][i]
    for (let j = 0; j < count; j++) {
      const boss = (i === 2 && (j === 3 || j === 5)) || (i === 3 && j === 4)
      this.add(
        boss ? 6 : i === 3 && j % 3 === 0 ? 7 : 4 + (j % 2),
        1960 + Math.floor(j / 9) * 232 + (this.wave - 1) * 420,
        282 + (j % 9) * 197,
        boss ? (i === 3 ? 1170 : 630) : 122 + i * 9,
      )
    }
    if (i === 1) for (const y of [525, 1070, 1615]) this.add(11, 2780, y, 430)
  }
  private add(art: number, x: number, y: number, hp: number) {
    const red = art >= 4
    const b: Ship = {
      x,
      y,
      art,
      id: this.boats.length,
      hp,
      max: hp,
      red,
      cd: red ? 2 + this.boats.length * 0.12 : 0.35,
      angle: red ? Math.PI : 0,
      vx: 0,
      vy: 0,
      flash: 0,
      wake: [],
      dead: 0,
    }
    this.boats.push(b)
    return b
  }
  private armada() {
    const n = [5, 5, 4, 8][this.index]
    for (let j = 0; j < n; j++) {
      const type = this.index === 3 && j === 0 ? 6 : this.index === 2 ? 7 : 4 + (j % 2)
      this.add(
        type,
        (this.wave === 2 ? 2540 : 1690) + (j % 3) * 222,
        1050 + (j % 2 ? -1 : 1) * Math.floor((j + 1) / 2) * 193,
        type === 6 ? 1090 : 135 + this.index * 19,
      )
    }
  }
  private splash(p: Point, size: number, fire = false) {
    this.debris.push({ x: p.x, y: p.y, size, fire, time: 0 })
  }
  private hit(b: Ship, n: number) {
    if (b.hp <= 0) return
    if (b.art === 6 && this.ward) return
    b.hp = Math.max(0, b.hp - n)
    b.flash = 0.19
    if (!this.grandFleet && b.art === 6 && this.wave === 1 && b.hp <= b.max / 2) {
      this.wave = 2
      this.g.tell('Mara · Cut the violet threads binding the flagship!')
      for (const side of [-1, 1]) {
        const escort = this.add(7, clamp(b.x + 385, 300, 2880), clamp(b.y + side * 401, 250, 1880), 258)
        escort.cd = 1.6
      }
      this.lock = undefined
    }
    if (!b.hp) {
      this.splash(b, 110, true)
      if (b.red && b.art !== 11) this.drops.push(pt(b.x, b.y))
    }
    if (b === this.hero || !b.hp) {
      this.g.shake = 0.16
      this.g.spatialSound(b.hp ? 'hit' : 'sink', b.x - this.hero.x, dist(b, this.hero))
    }
  }
  click(p: Point) {
    if (this.passage) {
      if (this.ferry && !this.aboard && dist(this.ferry, p) < 130) {
        this.chart(signal)
        return
      }
      const berth = this.g.nearest(berths, 142, p)
      if (berth) {
        if (this.dock === berth) this.disembark()
        else this.chart(berth.i)
        return
      }
    }
    const t = this.g.nearest(
      this.foe.map((b) => ({ x: b.x, y: b.y - 47, b })),
      110,
      p,
    )
    if (t) {
      if (this.ward && t.b.art !== 7) {
        this.g.tell('Sink the violet ships to break the ward')
        return
      }
      this.lock = t.b
      this.fire()
      return
    }
    if (!this.aboard && this.destination?.i !== signal) this.destination = undefined
    this.helm = p
    inBounds(p)
  }
  command(id: string) {
    if (id === 'interact' && this.passage) this.disembark()
    if (id === 'rally' && this.grandFleet && this.salvo <= 0) {
      const target = this.target
      if (!target) return
      const allies = this.boats.filter((b) => !b.red && b.hp > 0)
      this.salvo = 11
      for (const [j, b] of allies.entries()) {
        const t = j % 2 === 0 ? target : this.foe[j % this.foe.length]
        this.launch(b, t, 36, 121, false, 1.05, t, j * 0.052)
      }
      this.g.spatialSound('fleet')
      this.g.tell('Fleet broadside · ' + allies.length + ' guns')
    }
    if (id === 'attack') this.fire()
    if (id === 'pulse') this.fire(true)
    if (id === 'drink' && this.repairs > 0 && this.hero.hp < this.hero.max) {
      this.repairs--
      this.hero.hp = Math.min(this.hero.max, this.hero.hp + 105)
      this.g.sound('reward')
    }
    if (id === 'dodge' && this.boostCd <= 0) {
      this.boost = 1
      this.g.spatialSound('boost')
      this.boostCd = this.fleet.chapter[1] === 3 ? 4 : 6
    }
    if (id === 'order') this.order = (this.order + 1) % 3
    if (id === 'track' && this.target) this.helm = pt(this.target.x, this.target.y)
  }
  private fire(mortar = false) {
    const t = this.target,
      b = this.hero
    if (!t || this.ended || (mortar ? this.mortar : b.cd) > 0) return
    if (dist(b, t) > (mortar ? 1420 : 925)) {
      this.g.tell('Close the distance or use the mortar')
      return
    }
    if (mortar) this.mortar = 6
    else b.cd = 1.06
    const iron =
      this.index === 3 || this.grandFleet
        ? this.fleet.terms.slice(0, 3).filter((k) => k === 'annex').length
        : 0
    const a = dir(b, t)
    for (let j = mortar ? 0 : -1; j <= (mortar ? 0 : 1); j++) {
      const p = step(b, a + Math.PI / 2, j * 42)
      const q = step(t, a + Math.PI / 2, j * 58)
      this.launch(
        p,
        t,
        mortar ? 82 + this.fleet.guns * 9 : 23 + this.fleet.guns * 4 + iron * 4,
        mortar ? 195 : 74,
        false,
        mortar ? 1 : 0.5,
        q,
        (j + 1) * 0.07,
      )
    }
    this.g.spatialSound(mortar ? 'mortar' : 'volley')
  }
  private launch(
    from: Point,
    t: Ship,
    n: number,
    r: number,
    red: boolean,
    life: number,
    aim: Point = t,
    delay = 0,
  ) {
    const lead = red ? 0.22 : 0.67
    this.shots.push({
      x: from.x,
      y: from.y,
      red,
      life,
      delay,
      time: 0,
      damage: n,
      r,
      to: pt(aim.x + t.vx * life * lead, aim.y + t.vy * life * lead),
    })
    this.splash(from, 32, true)
  }
  private move(b: Ship, dx: number, dy: number, speed: number, dt: number) {
    const d = Math.hypot(dx, dy) || 1
    const f = Math.min(1, dt * 4)
    b.vx += ((dx / d) * speed - b.vx) * f
    b.vy += ((dy / d) * speed - b.vy) * f
    if (Math.hypot(b.vx, b.vy) > 8) b.angle = Math.atan2(b.vy, b.vx)
    b.x += b.vx * dt
    b.y += b.vy * dt
    for (const rock of this.rocks) if (dist(b, rock) < 115) Object.assign(b, step(rock, dir(rock, b), 115))
    inBounds(b)
  }
  update(dt: number, x: number, y: number, shoot: boolean) {
    const g = this.g,
      h = this.hero
    if (this.ended) return
    this.time += dt
    this.wind = Math.sin(this.time * 0.18 + this.index) * 2
    this.mortar -= dt
    this.boostCd -= dt
    this.boost -= dt
    g.shake -= dt
    this.salvo -= dt
    if (x || y) {
      this.helm = undefined
      if (this.destination?.i !== signal && !this.aboard) this.destination = undefined
    }
    if (this.helm) {
      if (dist(h, this.helm) < 42) this.helm = undefined
      else {
        x = this.helm.x - h.x
        y = this.helm.y - h.y
      }
    }
    if (this.boost > 0 && !x && !y) {
      x = Math.cos(h.angle)
      y = Math.sin(h.angle)
    }
    const speed = this.boost > 0 ? 566 : 255 + 52 * Math.cos(Math.atan2(y, x) - this.wind)
    this.move(h, x, y, speed, dt)
    if (shoot) this.fire()
    const friends = this.boats.filter((v) => !v.red && v.hp > 0),
      foes = this.ward ? this.foe.filter((b) => b.art === 7) : this.foe
    for (const b of this.boats) {
      if (!b.hp) {
        b.dead += dt
        continue
      }
      b.cd -= dt
      b.flash -= dt
      if (Math.floor(this.time * 14) !== Math.floor((this.time - dt) * 14)) {
        b.wake.unshift(pt(b.x, b.y))
        if (b.wake.length > 17) b.wake.pop()
      }
      if (b === h) continue
      if (b === this.merchant) {
        this.move(b, 1, (1190 - b.y) / 180, b.x < 2750 ? 103 : 0, dt)
        continue
      }
      const target =
        b.art === 6
          ? h
          : (!b.red && this.order === 1 && this.target) || g.nearest(b.red ? friends : foes, Infinity, b)
      if (!target) continue
      const d = dist(b, target),
        fort = b.art === 11
      if (this.passage && d > 720 && b.red) continue
      if (!fort) {
        const close = !b.red && this.order === 2 && dist(h, b) > 280
        const a = close
          ? dir(b, h)
          : dir(b, target) + (d < 361 ? 1.76 : d < 566 ? 1.02 : 0.08) * (b.id % 2 ? 1 : -1)
        this.move(b, Math.cos(a), Math.sin(a), b.red ? 92 : 142, dt)
      }
      if (b.art === 6 && b.cd <= 0 && d < 1200) {
        const a = dir(b, target) + Math.PI / 2
        for (let j = -2; j <= 2; j++)
          this.launch(b, target, 25, 82, true, 1.35, step(target, a, j * 168), Math.abs(j) * 0.13)
        b.cd = this.wave === 1 ? 3.4 : 2.5
      } else if (b.cd <= 0 && d < (fort ? 1120 : 700)) {
        this.launch(
          b,
          target,
          b.red ? (fort ? 32 : 18) : 24,
          fort ? 145 : b.red ? 98 : 88,
          b.red,
          b.red ? 1.18 : 0.66,
        )
        b.cd = b.red ? (fort ? 2.9 : 2.2 + (b.id % 4) * 0.17) : 1.48
      }
      for (const other of this.boats) {
        if (b === other || !other.hp || dist(b, other) > 130) continue
        if (other === h && b.red && this.boost > 0) {
          this.hit(b, 125)
          this.boost = 0
          this.splash(h, 88)
        }
        if (!fort) Object.assign(b, step(other, dir(other, b), 130))
      }
      inBounds(b)
    }
    Object.assign(g.p, pt(h.x, h.y))
    for (const s of this.shots) {
      s.time += dt
      if (s.time < s.life + s.delay) continue
      let hit = false
      for (const b of s.red ? friends : foes)
        if (dist(b, s.to) < s.r + 32) {
          this.hit(b, s.damage)
          hit = true
        }
      this.splash(s.to, s.r * 0.7, hit)
      if (!hit && dist(h, s.to) < 850) g.spatialSound('spray', s.to.x - h.x, dist(h, s.to))
    }
    this.shots = this.shots.filter((s) => s.time < s.life + s.delay)
    this.debris = this.debris.filter((s) => (s.time += dt) < 0.73)
    this.drops = this.drops.filter((p) => {
      if (!h.hp || dist(h, p) > 126) return true
      h.hp = Math.min(h.max, h.hp + 33)
      g.sound('reward')
      return false
    })
    if (!h.hp || this.merchant?.hp === 0) this.ended = 'lost'
    else if (this.passage) {
      if (this.ferry && !this.aboard && this.destination === this.ferry && dist(h, this.ferry) < 120) {
        this.aboard = true
        this.chart(this.ferry.home.i)
        this.order = 2
        g.spatialSound('rescue')
        g.tell(this.ferry.name + ' aboard · Escorts guarding · Head to ' + this.ferry.home.name)
        this.checkpoint()
        g.changed()
      } else this.checkpoint()
    }
    else if (this.grandFleet) {
      if (this.index === 0 && this.wave === 1 && !this.foe.length) {
        this.wave++
        this.line()
        g.tell('Mara · Second line incoming!')
      } else if (this.won) this.ended = 'won'
    } else if (this.index === 2 && this.wave === 1 && !this.foe.length) {
      this.wave++
      this.armada()
      g.tell('Mara · They’re back! Look east!')
    } else if (this.won) this.ended = 'won'
  }
  get won() {
    if (this.passage) return false
    if (this.grandFleet) {
      if (this.index === 1) return !this.foe.some((b) => b.art === 11)
      if (this.index === 2) return !this.foe.some((b) => b.art === 6)
      return (this.index !== 0 || this.wave === 2) && !this.foe.length
    }
    if (this.index === 0) return !this.foe.length && this.merchant!.x >= 2750
    if (this.index === 1) return !this.foe.some((b) => b.art === 11)
    if (this.index === 3) return !this.foe.some((b) => b.art === 6)
    return this.wave === 2 && !this.foe.length
  }
}
