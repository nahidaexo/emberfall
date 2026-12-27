import { validPassage, outer, ports } from './ports.ts'
import type { Game, Enemy } from './game.ts'
import { areas, dist, pt, kingdomZones, type KingdomZone, type Point, type Spot } from './world.ts'
import {
  kingdoms,
  resolveCourt,
  onKingdomKill,
  journal,
  dungeonMeta,
  type Run,
  formations,
  countHost,
} from './conquest.ts'
import { Delve } from './delve.ts'
import { Naval, maritime, armySize, islands, access, seaModes } from './sea.ts'
import { Army } from './army.ts'
import { localKinds } from './chronicles14.ts'

export const engines = ['Ram', 'Siege tower', 'Trebuchet', 'Ladders']
export const stages = [
  'Raise the camp',
  'The outer defenses',
  'Breach the wall',
  'The inner ward',
  'Capture the keep',
  'The throne',
]
const seals = ['Sun', 'Tide', 'Leaf']
export const roomNames = ['The threshold', 'Vault of seals', 'The fork', 'The warden', 'Sanctum']
type Hazard = Point & { time: number; max: number; r: number; fire: boolean }
export function beginRun(g: Game, mode: Run['mode'], zone: KingdomZone, key = '') {
  if (g.grand || g.battle || g.s.wave) return
  const k = g.s.conquest.kingdoms[zone]
  if (mode === 'siege' && (k.status !== 'neutral' || !g.has(kingdoms[zone].boss))) return
  if (mode === 'defend' && g.s.conquest.threat !== zone) return
  if (mode === 'dungeon' && !Object.hasOwn(dungeonMeta, key)) return
  if (!validPassage(mode, key, zone, g.s.flags, g.s.zone, g.s.conquest.sea.terms)) return
  if (maritime(mode)) {
    const i = Number(key),
      s = g.s.conquest.sea
    if (
      !islands[i] ||
      String(i) !== key ||
      zone !== islands[i].shore ||
      !access(s, i) ||
      s.chapter[i] < seaModes.findIndex((m) => m === mode)
    )
      return
    s.selected = i
    s.dispatch = ''
  }
  g.s.conquest.run = { mode, zone, key, stage: 0, route: '' }
  g.grand = new Expedition(g)
  g.started = true
  g.changed()
}
const mark = (id: string, name: string, x: number, y: number, sprite = 107, height = 106): Spot => ({
  kind: 'event',
  id,
  name,
  x,
  y,
  sprite,
  height,
})
export class Expedition {
  g: Game
  run: Run
  army?: Army
  naval?: Naval
  delve?: Delve
  get isle() {
    return islands[Number(this.run.key)]
  }
  zoom = false
  progress = 0
  time = 0
  volleys = 0
  hazards: Hazard[] = []
  siegeHp = [100, 100, 100]
  gate = 100
  private reload = 1
  private strike = 0
  private pulse = 0
  private impact = 0
  constructor(g: Game) {
    this.g = g
    this.run = g.s.conquest.run!
    this.setup()
  }
  get dungeon() {
    return this.run.mode === 'dungeon' || this.run.mode === 'delve' || this.run.mode === 'vault'
  }
  get siege() {
    return this.run.mode === 'siege'
  }
  get courtyard() {
    return this.siege && this.run.stage >= 3
  }
  get title() {
    const r = this.run
    if (r.mode === 'passage') return 'The Open Sea'
    if (r.mode === 'flotilla') return outer[Number(r.key)].mission
    if (r.mode === 'vault') return outer[Number(r.key)].dungeon
    if (maritime(r.mode))
      return r.mode === 'delve'
        ? this.isle.dungeon
        : this.isle.name + (r.mode === 'naval' ? ' Strait' : ' · Landing')
    return this.dungeon
      ? dungeonMeta[r.key].name
      : (this.siege ? 'Siege of ' : r.mode === 'defend' ? 'Defense of ' : 'Battle of ') + areas[r.zone]
  }
  get puzzle() {
    const i = Object.keys(dungeonMeta).indexOf(this.run.key)
    return [i % 3, (i + (i % 2 ? 2 : 1)) % 3, (i + (i % 2 ? 1 : 2)) % 3]
  }
  get canParley() {
    return (
      this.g.s.conquest.kingdoms[this.run.zone].scout ||
      (!this.g.has('exile') && this.g.s.conquest.friends[1] >= 4)
    )
  }
  get markers(): Spot[] {
    if (this.delve) return this.delve.markers
    const r = this.run
    if (this.dungeon) {
      if (r.stage === 1)
        return seals.map((v, i) => mark('seal' + i, v, [426, 768, 1110][i], [625, 365, 625][i], 104 + i, 107))
      if (r.stage === 2)
        return [
          mark('honor', 'Face the warden', 478, 435, 107),
          mark('secret', 'Search the cracked wall', 1140, 560, 7, 58),
        ]
      return this.g.foes.length
        ? []
        : [mark('pass', r.stage === 4 ? 'Take the relic' : 'Descend', 768, 300, 107)]
    }
    if (!this.siege) return []
    if (!r.stage) return engines.map((s, i) => mark(s, s, 1058 + 370 * i, 1610, 128 + i, 180))
    if (r.stage <= 2)
      return [
        mark('west', 'West tower', 850, 920, 133, 164),
        mark('gate', 'Gatehouse', 1613, 920, 134, 184),
        mark('east', 'East tower', 2376, 920, 133, 164),
      ].filter((_, i) => this.siegeHp[i] > 0 && (r.stage === 2 ? i === 1 : i !== 1))
    if (r.stage === 4) return [mark('keep', 'Royal standard', 1613, 475, 107)]
    if (r.stage === 5 && !this.g.foes.length)
      return [
        mark('duel', 'Challenge the ruler', 1613, 537, 120 + kingdomZones.indexOf(r.zone), 152),
        ...(this.canParley ? [mark('parley', 'Offer safe passage', 1950, 600, 127)] : []),
      ]
    return []
  }
  get goal() {
    if (this.naval) return [this.title, this.naval.objective, 'helm']
    if (this.delve) return this.delve.goal
    if (this.run.mode === 'landing') return [this.title, 'V rallies and calls naval fire', 'conquest']
    const r = this.run,
      f = this.g.foes[0],
      m = this.markers[0],
      a = this.army
    if (this.dungeon) {
      const hint =
        r.stage === 1
          ? this.puzzle.map((i) => seals[i]).join(' → ') + ' · ' + this.progress + '/3'
          : r.stage === 2
            ? 'Choose a path or search east'
            : f
              ? r.stage === 3
                ? 'Defeat the warden'
                : 'Clear the chamber'
              : m?.name
      return [
        roomNames[r.stage] + ' · ' + (r.stage + 1) + '/5',
        hint ?? '',
        r.stage === 1 ? 'seal' + this.puzzle[this.progress] : (f?.id ?? m?.id ?? ''),
      ]
    }
    if (!this.siege)
      return [
        this.title,
        r.mode === 'field'
          ? 'Break their army · V rallies'
          : 'Defend the gate · ' + Math.ceil(this.gate) + '%',
        'conquest',
      ]
    const hint = [
      'Choose a siege engine',
      'Destroy both towers · E',
      'Breach with ' + r.route + ' · E',
      'Rout the garrison · ' + a?.count[1] + ' left',
      f ? 'Break the royal guard' : 'Hold the standard · ' + Math.floor(this.progress * 25) + '%',
      f
        ? 'Defeat ' + kingdoms[r.zone].title
        : this.canParley
          ? 'Duel or negotiate safe passage'
          : 'Duel the ruler',
    ]
    return [stages[r.stage] + ' · ' + (r.stage + 1) + '/6', hint[r.stage], f?.id ?? m?.id ?? 'conquest']
  }
  can(p: Point) {
    return this.dungeon
      ? p.x > 120 && p.x < 1416 && p.y > 231 && p.y < 907
      : p.x > 173 && p.x < 3053 && p.y > (this.courtyard ? 390 : 836) && p.y < (this.courtyard ? 941 : 2004)
  }
  private setup() {
    const g = this.g,
      r = this.run,
      c = g.s.conquest,
      k = c.kingdoms[r.zone]
    this.time = this.progress = this.volleys = 0
    this.hazards = []
    this.reload = 1.35
    g.open(null)
    g.foes = []
    g.shots = []
    g.effects = []
    g.dash = g.charge = g.leap = g.guard = 0
    g.invul = 1.3
    g.energy = 100
    g.stroke = undefined
    g.s.hero = this.dungeon
      ? pt(768, 821)
      : this.courtyard
        ? pt(1613, 866)
        : pt(1613, r.mode === 'defend' ? 1125 : this.siege && !r.stage ? 1810 : 1540)
    g.mounted = c.horse.active && !this.dungeon && !this.courtyard
    const [a, b] = localKinds(r.zone)
    const spawn = (kind: Enemy['kind'], id: string, x: number, y: number, m: number) => {
      g.spawn(kind, id, x, y, m)
      g.foes.at(-1)!.active = true
    }
    if (r.mode === 'passage' || r.mode === 'flotilla') {
      g.mounted = false
      this.naval = new Naval(g, Number(r.key), r.mode)
      this.zoom = r.mode === 'flotilla'
    } else if (r.mode === 'vault') {
      this.delve = new Delve(g, 4 + Number(r.key), r.stage)
    } else if (r.mode === 'naval') {
      g.mounted = false
      this.naval = new Naval(g, Number(r.key))
    } else if (r.mode === 'landing') {
      const n = armySize(Number(r.key))
      this.army = new Army(g, r.zone, n, n)
    } else if (r.mode === 'delve') {
      this.delve = new Delve(g, Number(r.key), r.stage)
    } else if (this.dungeon) {
      const d = dungeonMeta[r.key]
      if (r.stage === 0)
        for (let i = 0; i < d.guards; i++) {
          const theta = (i * Math.PI * 2) / d.guards + Object.keys(dungeonMeta).indexOf(r.key) * 0.39
          spawn(i % 2 ? b : a, 'guard' + i, 768 + Math.cos(theta) * 399, 521 + Math.sin(theta) * 194, 1.3)
        }
      if (r.stage === 3) {
        spawn(b, 'warden', 768, 413, 6.4)
        if (r.route !== 'secret') for (const x of [446, 1090]) spawn(a, 'sentinel' + x, x, 485, 1.8)
      }
      if (r.stage === 4)
        spawn(d.boss as Enemy['kind'], d.boss, 768, 378, g.has('depth-' + r.key) ? 1.1 : 0.62)
    } else if (!this.siege || r.stage === 1 || r.stage === 2 || r.stage === 3) {
      const defend = r.mode === 'defend'
      const friendly = Math.min(250, Math.max(150, countHost(c.host) + 42 + (defend ? k.garrison : 0)))
      const hostile = Math.min(
        250,
        150 +
          (r.mode === 'field' ? Math.min(100, c.influence) : k.garrison + kingdomZones.indexOf(r.zone) * 5),
      )
      if (r.stage !== 2 || !this.army)
        this.army = new Army(
          g,
          r.zone,
          this.courtyard ? 64 : friendly,
          this.courtyard ? (r.route === 'Ladders' ? 37 : 58) : hostile,
          this.courtyard,
          defend,
        )
      if (r.stage === 2) this.siegeHp = [0, r.route === 'Ladders' ? 48 : 100, 0]
    } else {
      this.army = undefined
      if (r.stage === 4) for (let i = 0; i < 5; i++) spawn(i % 2 ? a : b, 'royal' + i, 1273 + i * 170, 608, 2)
    }
    g.placePet()
    // The objective is already in the HUD. Keep the play area clear on small screens.
    g.noticeTime = 0
    if (this.delve && r.stage === 2) {
      g.tell(
        [
          'Brineclaw · I stopped the pipes so you could sleep.',
          'Kera · I kept the bell quiet. Why did the children go on singing?',
          'Coraline · I promised them spring. I never said which year.',
          'Pelagos · You came for their names. Do you remember yours?',
          ...outer.map((v) => v.challenge),
        ][this.delve.index],
      )
      g.noticeTime = 4
    }
  }
  private advance() {
    this.run.stage++
    this.setup()
    this.g.heal(28)
    this.g.sound('rift')
    this.g.changed()
  }
  interact(m: Spot) {
    const g = this.g,
      r = this.run
    if (this.delve) {
      if (this.delve.use(m)) {
        if (r.stage === 2) this.win()
        else this.advance()
      }
      return
    }
    if (!this.markers.some((v) => v.id === m.id)) return
    if (this.dungeon) {
      if (r.stage === 1) {
        if (m.id === 'seal' + this.puzzle[this.progress]) {
          this.progress++
          g.effect('ring', m, '#9ffffc', 0.6, 150)
          g.sound('rift')
          if (this.progress === 3) this.advance()
        } else {
          this.progress = 0
          g.damageHero(14, m)
          g.tell('The lock resets')
        }
      } else if (r.stage === 4) this.win()
      else {
        if (r.stage === 2) r.route = m.id
        this.advance()
      }
      return
    }
    if (!this.siege) return
    if (!r.stage) {
      r.route = m.id
      this.advance()
    } else if (r.stage <= 2) this.breach(m.id === 'west' ? 0 : m.id === 'east' ? 2 : 1)
    else if (r.stage === 5) {
      if (m.id === 'parley') {
        g.s.conquest.friends[1]++
        this.win()
        return
      }
      g.spawn(kingdoms[r.zone].boss as Enemy['kind'], 'ruler', 1613, 530, 0.44)
      g.tell('Last stand · ' + kingdoms[r.zone].title)
    }
  }
  private breach(index: number, auto = false) {
    if (!auto && this.impact > 0) return
    const engine = engines.indexOf(this.run.route)
    const n =
      (auto ? [7, 10, 18, 5] : [36, 27, 19, 28])[engine] + Math.min(10, this.g.s.conquest.host.engineer || 0)
    this.siegeHp[index] = Math.max(0, this.siegeHp[index] - n)
    const p = pt([850, 1613, 2376][index], 858)
    this.g.effect('burst', p, '#ff9659', 0.58, 130)
    this.g.shake = 0.13
    if (!auto) {
      this.impact = 0.55
      this.g.sound('strike')
    }
    if (!this.siegeHp[index]) {
      if (index === 1 || !this.siegeHp[2 - index]) this.advance()
      else this.g.tell('Tower down · Move to the other flank')
    }
  }
  command(id: string) {
    if (id === 'zoom') this.zoom = !this.zoom
    if (id === 'rally' && this.army && this.army.rallyCd <= 0) {
      this.army.rally()
      if (this.run.mode === 'landing') {
        const guns = this.g.s.conquest.sea.guns
        for (const x of [773, 1613, 2453]) {
          const u = this.army.near(pt(x, 1360), 1, 750)
          if (u) this.hazards.push({ x: u.x, y: u.y, r: 204 + guns * 13, time: 1, max: 1, fire: true })
        }
        this.g.tell('Mara answers · Covering fire!')
      }
    }
    if (id === 'order') {
      const c = this.g.s.conquest
      const next = formations[(formations.indexOf(c.command[0]) + 1) % formations.length]
      c.command.fill(next)
      this.g.tell('All divisions · ' + next)
    }
  }
  sail(dt: number, x: number, y: number, attack: boolean) {
    const n = this.naval!
    n.update(dt, x, y, attack)
    if (n.ended === 'won') this.win()
    else if (n.ended === 'lost') {
      this.g.s.conquest.sea.dispatch = n.hero.hp
        ? 'The grain ship sank. Stay close and intercept its attackers.'
        : 'The flagship sank. Recover floating cargo to mend the hull.'
      this.leave()
      this.g.open(this.run.mode === 'flotilla' ? 'island' : 'harbor')
    }
  }
  update(dt: number) {
    if (this.delve) {
      this.delve.update(dt)
      return
    }
    const g = this.g,
      r = this.run,
      a = this.army
    this.time += dt
    this.reload -= dt
    this.impact -= dt
    this.strike -= dt
    this.pulse -= dt
    if (r.stage === 5 && this.siege && this.progress > 0) {
      this.win()
      return
    }
    if (this.dungeon && r.stage === 3 && this.pulse <= 0 && g.foes.some((f) => f.id === 'warden')) {
      const warden = g.foes.find((f) => f.id === 'warden')!
      const n = 5 + Object.keys(dungeonMeta).indexOf(r.key)
      this.pulse = 3.1
      g.effect('ring', warden, '#ed83fc', 0.6, 157)
      for (let i = 0; i < n; i++)
        g.shots.push({
          x: warden.x,
          y: warden.y,
          hostile: true,
          dmg: 13,
          angle: this.time + (i * Math.PI * 2) / n,
          ttl: 2.4,
          color: '#df80f7',
        })
    }
    if (a) {
      a.update(dt)
      if (this.strike <= 0) {
        const danger = a.near(g.p, 1, 60)
        if (danger) {
          g.damageHero(8, danger)
          this.strike = 0.91
        }
        if (g.page) return
      }
      if (r.mode === 'defend' && a.men.some((u) => u.team && u.hp > 0 && u.y < 1000)) this.gate -= dt * 4
      if (this.gate <= 0 || (!a.count[0] && a.count[1] > 20)) {
        if (r.mode === 'landing') {
          g.s.conquest.sea.dispatch = 'The landing failed. Rally with V for covering fire from the fleet.'
          this.leave()
          g.open('harbor')
          return
        }
        this.leave('The host scattered · Regroup and rally earlier')
        return
      }
      if (a.count[1] === 0 && a.time >= 7) {
        if (!this.siege) {
          this.win()
          return
        }
        if (this.courtyard) {
          this.advance()
          return
        }
      }
    }
    if (this.siege && r.stage === 4 && dist(g.p, this.markers[0]) < 124 && !g.foes.length) {
      this.progress += dt
      if (this.progress >= 4) {
        this.advance()
        return
      }
    } else if (this.siege && r.stage === 4 && g.foes.length && this.time > 1 && this.pulse <= 0) {
      g.tell('Defeat the royal guard before claiming the standard')
      this.pulse = 5
    }
    const bombard = this.siege && r.stage > 0 && r.stage <= 2
    if (this.reload <= 0 && (bombard || (this.dungeon && r.stage < 4))) {
      this.volleys++
      this.reload = bombard ? 2.75 : 3.3
      const motif = Object.keys(dungeonMeta).indexOf(r.key)
      const n = bombard ? 3 : 2 + (motif % 4)
      for (let i = 0; i < n; i++) {
        const angle = bombard ? 0 : motif * 0.52 + this.volleys * 0.74 + (motif >= 4 ? i * 2.4 : 0)
        const offset = (i % 2 ? -1 : 1) * Math.ceil(i / 2) * 148
        this.hazards.push({
          x: g.p.x + Math.cos(angle) * offset,
          y: g.p.y + Math.sin(angle) * offset,
          time: 1.32,
          max: 1.32,
          r: bombard ? 82 : 69,
          fire: !bombard || this.volleys % 2 === 0,
        })
      }
      if (bombard && a?.count[0] && this.volleys % 2 === 0) {
        this.breach(r.stage === 2 ? 1 : this.siegeHp[0] > 0 ? 0 : 2, true)
      }
    }
    for (const h of this.hazards) {
      h.time -= dt
      if (h.time > 0) continue
      if (r.mode === 'landing') a?.cleave(h, h.r, 33 + g.s.conquest.sea.guns * 5)
      else {
        if (dist(h, g.p) < h.r) g.damageHero(r.route === 'Siege tower' ? 7 : 15, h)
        a?.cleave(h, h.r, 16, undefined, 0)
      }
      g.effect('burst', h, h.fire ? '#ff8e40' : '#c4d8ff', 0.47, h.r)
    }
    this.hazards = this.hazards.filter((h) => h.time > 0)
  }
  defeated(f: Enemy) {
    this.g.effect('burst', f, '#ffce67', 0.72, 95)
    if (f.id === 'ruler') this.progress = 1
    if (!this.g.foes.length) this.g.shots = []
  }
  private win() {
    const g = this.g,
      s = g.s,
      c = s.conquest,
      r = this.run,
      k = c.kingdoms[r.zone]
    if (r.mode === 'flotilla' || r.mode === 'vault') {
      const k = outer[Number(r.key)],
        fleet = r.mode === 'flotilla'
      const id = (fleet ? 'fleet-' : 'depth-') + ports[4 + Number(r.key)]
      const reward = fleet ? k.mission + ' · Sea lane secured' : k.relic + ' recovered'
      if (!g.has(id)) {
        g.flag(id)
        g.earn(140)
        s.bag.gold += 80
        s.bag.potions += 3
        c.essence += 4
        journal(s, reward)
      }
      g.heal(g.maxHp)
      this.leave(reward)
      g.sound('reward')
      if (fleet) g.open('island')
      return
    }
    let msg = this.title + ' won'
    if (maritime(r.mode)) {
      const i = Number(r.key),
        sea = c.sea,
        stage = seaModes.findIndex((m) => m === r.mode)
      const first = sea.chapter[i] === stage
      sea.dispatch = this.isle.missions[stage] + ' complete'
      if (first) {
        sea.chapter[i]++
        c.influence += 5
        c.essence += stage + 1
        s.bag.gold += 45
        g.earn(95)
        g.heal(g.maxHp)
        s.bag.potions += 2
        if (stage === 1) c.hostXp += 65
        sea.dispatch += stage === 2 ? ' · ' + this.isle.relic : ' · 45 gold and 95 XP'
        journal(s, sea.dispatch)
      }
      // A successful landing or dungeon exit leaves Rowan on that island.
      if (r.mode === 'landing' || r.mode === 'delve') {
        g.travel(ports[i])
        g.tell(sea.dispatch)
      } else this.leave(sea.dispatch)
      g.open('harbor')
      g.sound('reward')
      return
    }
    if (this.dungeon) {
      const d = dungeonMeta[r.key]
      const first = !g.has('depth-' + r.key)
      g.flag('depth-' + r.key)
      g.flag(d.boss)
      c.dungeons[r.key] = (c.dungeons[r.key] || 0) + 1
      if (first) onKingdomKill(g, { kind: d.boss } as Enemy)
      c.essence += (r.route === 'secret' ? 2 : 0) + d.essence
      c.friends[r.route === 'secret' ? 1 : 0]++
      msg = first ? 'Relic recovered · ' + d.relic : 'Essence recovered · ' + d.name
    } else {
      c.hostXp += 45
      c.captives += r.mode === 'field' ? 2 : 5
      if (c.horse.active) c.horse.wins++
      if (this.siege) resolveCourt(g, r.zone, true)
      if (r.mode === 'defend') {
        k.loyalty = 90
        k.peace = g.dawnDay + 4
        c.threat = undefined
      }
    }
    s.bag.gold += this.dungeon ? 45 : 30
    g.earn(this.dungeon ? 135 : 65)
    journal(s, msg)
    this.leave(msg)
    if (r.key === 'abyssal' && !c.ending) g.open('conquestEnding')
    else if (r.key === 'obsidian' && !g.has('verdict')) g.open('chronicles')
    g.sound('reward')
  }
  leave(message = 'Withdrew to the road') {
    const g = this.g
    g.travel(
      ['field', 'passage', 'flotilla', 'vault'].includes(this.run.mode) || maritime(this.run.mode)
        ? g.s.zone
        : this.run.zone,
    )
    g.tell(message)
  }
}
