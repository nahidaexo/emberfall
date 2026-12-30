import { Knock, validSkiff, type Skiff } from './knock.ts'
import type { SpatialCue } from './soundscape.ts'
import { isPort, validPassage } from './ports.ts'
import { populatePort, atPort, portGoal } from './archipelago.ts'
import {
  areas,
  arrival,
  regionPoint,
  onPlot,
  district,
  buildings,
  clamp,
  dir,
  dist,
  items,
  labels,
  pathTo,
  plans,
  isKingdomZone,
  pt,
  spots,
  step,
  walkable,
} from './world.ts'
import type { Building, Cost, Item, Point, Spot, Zone, District } from './world.ts'

import { founding, validRealm, dawn, visible, frontier, frontierGoal, type Realm } from './realm.ts'
import { creatures, expedition, populateLands, isBoss, isNew, tickLands, threatens } from './encounters.ts'
import { royalAction } from './sun.ts'
import { Battle } from './battle.ts'
import {
  type War,
  type Mission,
  fortification,
  missionsData,
  newWar,
  onField,
  standard,
  validWar,
} from './campaign.ts'
import {
  newConquest,
  validConquest,
  type Conquest,
  shrineAction,
  dungeonAction,
  populateKingdom,
  onKingdomKill,
} from './conquest.ts'
import { newFleet } from './sea.ts'
import { Expedition } from './expedition.ts'
import { jobAction, contractSpots, contractTarget, nextStory } from './chronicles14.ts'
import { bonus, weapon, horseStats, weaponUnlocked, type Element } from './armory.ts'
export type Page =
  | 'knock'
  | 'council'
  | 'brief'
  | 'recruit'
  | 'victory'
  | 'routed'
  | 'story'
  | 'roads'
  | 'sun'
  | 'kingdom'
  | 'market'
  | 'atlas'
  | 'bram'
  | 'elin'
  | 'knight'
  | 'fox'
  | 'fire'
  | 'build'
  | 'pack'
  | 'journal'
  | 'pause'
  | 'map'
  | 'ending'
  | 'fate'
  | 'fallen'
  | 'reset'
  | 'travel'
  | 'survival'
  | 'controls'
  | 'province'
  | 'host'
  | 'chronicles'
  | 'harbor'
  | 'island'
  | 'homecoming'
  | 'conquest'
  | 'contracts'
  | 'stable'
  | 'armory'
  | 'skills'
  | 'conquestEnding'
export type Cue = 'sword' | 'rift' | 'strike' | 'reward'
type Monster = keyof typeof creatures | 'wolf' | 'shade' | 'bat' | 'king'
export const beasts = {
  ...creatures,
  wolf: { name: 'Dusk wolf', hp: 56, speed: 114, hit: 12, range: 94, art: 18, h: 54 },
  shade: { name: 'Hollow guard', hp: 85, speed: 87, hit: 16, range: 120, art: 19, h: 70 },
  bat: { name: 'Gloamwing', hp: 40, speed: 93, hit: 9, range: 316, art: 20, h: 45 },
  king: { name: 'The Bell Keeper', hp: 570, speed: 91, hit: 24, range: 158, art: 21, h: 133 },
}
export type Enemy = Point & {
  id: string
  kind: Monster
  hp: number
  max: number
  anchor: Point
  cool: number
  hurt: number
  wind: number
  stride: number
  release: number
  windMax: number
  target: Point
  radius: number
  enraged: boolean
  turn: number
  active: boolean
  origin?: Point
  look?: number
  status?: Element
  ticks?: number
  nextTick?: number
}
export type Effect = Point & {
  kind: 'text' | 'ring' | 'arc' | 'burst' | 'dash' | 'step'
  color: string
  t: number
  life: number
  angle: number
  r: number
  label: string
}
type Shot = Point & {
  weapon?: number
  color?: string
  angle: number
  ttl: number
  hostile: boolean
  dmg: number
}
export type Save = {
  war: War
  realm: Realm
  version: 1
  zone: Zone
  hero: Point
  hp: number
  minutes: number
  xp: number
  gear: number
  bag: Record<Item, number>
  built: Building[]
  collected: string[]
  dead: string[]
  flags: string[]
  boon: '' | 'oak' | 'flame'
  ending: '' | 'break' | 'ring'
  wave: number
  record: number
  conquest: Conquest
  skiff?: Skiff
}
export function newGame(): Save {
  return {
    war: newWar(),
    realm: founding(),
    version: 1,
    zone: 'camp',
    hero: pt(748, 555),
    hp: 100,
    minutes: 480,
    xp: 0,
    gear: 0,
    bag: { wood: 2, stone: 1, herbs: 0, gold: 12, potions: 3 },
    built: [],
    collected: [],
    dead: [],
    flags: [],
    boon: '',
    ending: '',
    wave: 0,
    record: 0,
    conquest: newConquest(),
  }
}
export function readSave(raw: string | null): Save | null {
  if (!raw) return null
  try {
    const s = JSON.parse(raw)
    const safe = (v: number) => Number.isFinite(v) && v >= 0
    const hero = s?.hero
    const coords =
      typeof hero === 'object' &&
      hero !== null &&
      typeof hero.x === 'number' &&
      Number.isFinite(hero.x) &&
      typeof hero.y === 'number' &&
      Number.isFinite(hero.y)
    if (
      !s ||
      s.version !== 1 ||
      !Object.hasOwn(areas, s.zone) ||
      !coords ||
      ![s.flags, s.dead, s.collected, s.built].every(
        (a) => Array.isArray(a) && a.every((k) => typeof k === 'string'),
      ) ||
      !s.built.every((b: Building) => buildings.includes(b)) ||
      new Set(s.built).size !== s.built.length ||
      ![s.xp, s.gear, s.hp, s.minutes, ...items.map((k) => s.bag[k])].every(safe) ||
      !Number.isInteger(s.wave) ||
      s.wave < 0 ||
      !Number.isInteger(s.record) ||
      s.record < 0 ||
      !['', 'oak', 'flame'].includes(s.boon) ||
      !['', 'break', 'ring'].includes(s.ending)
    )
      return null
    s.realm ??= founding(Math.max(1, Math.floor((s.minutes - 360) / 1440) + 1))
    s.war ??= newWar()
    s.conquest ??= newConquest()
    if (!Object.hasOwn(s.conquest, 'sea')) s.conquest.sea = newFleet()
    if (
      !validRealm(s.realm) ||
      !validWar(s) ||
      !validConquest(s.conquest) ||
      (s.conquest.run &&
        !validPassage(
          s.conquest.run.mode,
          s.conquest.run.key,
          s.conquest.run.zone,
          s.flags,
          s.zone,
          s.conquest.sea.terms,
        )) ||
      (s.conquest.run && (s.war.active || s.wave))
    )
      return null
    if (s.skiff !== undefined && !validSkiff(s)) delete s.skiff
    const level = 1 + Math.floor(s.xp / 100)
    const maxHp =
      bonus(s).hp +
      (s.flags.includes('won-eclipse') ? 30 : 0) +
      s.realm.ranks.castle * 25 +
      100 +
      (level - 1) * 8 +
      (s.built.includes('lodge') || s.flags.includes('lodge') ? 20 : 0)
    if (s.hp > maxHp) return null
    if (s.war.active) {
      if (!onField(s.war.active, s.hero)) s.hero = pt(standard.x, standard.y)
    } else if (!walkable(s.zone, s.built, s.hero)) {
      const zone = s.zone as Zone
      const [x, y] = arrival[zone]
      s.hero = regionPoint(zone, x, y)
    }
    return s
  } catch {
    return null
  }
}

export class Game {
  battle?: Battle
  grand?: Expedition
  guard = 0
  leap = 0
  strikeCd = 0
  get guarding() {
    return this.guard > 0
  }
  equip(n: number) {
    if (!weaponUnlocked(this.s, n)) {
      this.open('armory')
      return
    }
    this.weapon = this.s.conquest.activeWeapon = n
    this.stroke = undefined
    this.tell(weapon(n).name)
  }
  mounted = false
  charge = 0
  charging = false
  ultMeter = 0
  ultCd = 0
  sunCouncil = false
  briefing: Mission = 'vault'
  parryCd = 0
  parryTime = 0
  get location() {
    return this.grand?.title ?? (this.battle ? missionsData[this.battle.id].name : areas[this.s.zone])
  }
  knock = new Knock()
  speaker = ''
  s: Save
  foes: Enemy[] = []
  effects: Effect[] = []
  shots: Shot[] = []
  path: Point[] = []
  intent = ''
  caravan?: Point
  pet = pt(0, 0)
  time = 0
  started = false
  energy = 100
  face = 0
  stride = 0
  moving = false
  weapon = 0
  combo = 0
  comboTimer = 0
  stroke?: { start: number; angle: number; weapon: number; finisher: boolean; duration: number }
  attackCd = 0
  pulseCd = 0
  dodgeCd = 0
  invul = 0
  dash = 0
  dashAngle = 0
  counter = 0
  healCd = 0
  flash = 0
  shake = 0
  page: Page | null = null
  notice = ''
  noticeTime = 0
  travelTo: Zone = 'camp'
  sound: (s: Cue) => void = () => {}
  spatialSound: (id: SpatialCue, x?: number, distance?: number) => void = () => {}
  changed: () => void = () => {}
  constructor(save: Save = newGame()) {
    this.s = save
    this.mounted = save.conquest.horse.owned && save.conquest.horse.active
    if (weaponUnlocked(save, save.conquest.activeWeapon)) this.weapon = save.conquest.activeWeapon
    this.sunCouncil = save.flags.some((k) => k.startsWith('pact-'))
    if (!save.realm.visited.includes(save.zone)) save.realm.visited.push(save.zone)
    this.placePet()
    this.populate()
    if (this.escorting) this.caravan = { ...this.pet }
    if (this.grand?.naval) this.started = true
    if (save.hp <= 0) this.open('fallen')
  }
  get escorting() {
    return this.s.zone === 'reach' && this.has('caravan') && !this.has('well')
  }
  placePet() {
    for (const angle of [Math.PI - 0.24, 0.24, Math.PI / 2, -Math.PI / 2]) {
      const pos = step(this.p, angle, 58)
      if (this.can(pos)) {
        this.pet = pos
        return
      }
    }
    this.pet = { ...this.p }
  }
  get p() {
    return this.s.hero
  }
  get level() {
    return 1 + Math.floor(this.s.xp / 100)
  }
  get maxHp() {
    return (
      (this.has('won-eclipse') ? 30 : 0) +
      this.s.realm.ranks.castle * 25 +
      100 +
      (this.level - 1) * 8 +
      (this.has('lodge') ? 20 : 0) +
      (this.s.conquest ? bonus(this.s).hp : 0)
    )
  }
  get damage() {
    return (
      (this.has('beacon-lit') ? 12 : 0) +
      (this.s.conquest.sea.chapter[3] === 3 ? 10 : 0) +
      (this.has('won-dawn') ? 6 : 0) +
      (this.has('won-pass') ? 5 : 0) +
      this.s.realm.ranks.barracks * 4 +
      (this.s.realm.order === 'vanguard' ? 7 : 0) +
      19 +
      (this.s.conquest.friends[0] >= 4 ? 5 : 0) +
      (this.level - 1) * 3 +
      this.s.gear * 7 +
      (this.s.boon === 'flame' ? 7 : 0) +
      (this.s.conquest ? bonus(this.s).power : 0)
    )
  }
  get day() {
    return Math.floor(this.s.minutes / 1440) + 1
  }
  get dawnDay() {
    return Math.max(1, Math.floor((this.s.minutes - 360) / 1440) + 1)
  }
  get hour() {
    return (this.s.minutes % 1440) / 60
  }
  get shielded() {
    return this.foes.some((f) => f.id === 'wing1' || f.id === 'wing2')
  }
  get trialGift() {
    return this.s.ending === 'ring'
      ? 'Echo · Each kill shortens the frost nova cooldown by 3 seconds.'
      : 'Sparks · Each kill restores 9 health.'
  }
  get dodgeCost() {
    return (this.has('tower') ? 10 : 20) * bonus(this.s).dodge
  }
  has = (id: string) => this.s.flags.includes(id) || this.s.built.includes(id as Building)
  can = (p: Point) => {
    if (this.grand) return this.grand.can(p)
    if (this.s.war.active) return onField(this.s.war.active, p)
    if (!walkable(this.s.zone, this.s.built, p)) return false
    if (this.s.zone === 'town') {
      for (const building of district) {
        if (
          this.s.realm.ranks[building] &&
          onPlot(
            p,
            spots.town.find((m) => m.id === building)!,
          )
        )
          return false
      }
    }
    return true
  }
  get markers(): Spot[] {
    if (this.grand) return this.grand.markers
    if (this.battle) return this.battle.markers
    return spots[this.s.zone]
      .concat(contractSpots(this))
      .filter((m) => {
        if (this.s.collected.includes(m.id) || !visible(this, m.id, m.kind)) return false
        if (m.kind === 'finn') return this.has(m.id)
        if (m.kind === 'evidence') return !this.has(m.id)
        if (m.kind === 'fox') return !this.has('pip')
        if (m.id === 'rescued') return !!this.s.boon
        if (m.id === 'elin') return !this.s.boon
        if (m.kind === 'knight') return !this.has('aster')
        if (buildings.includes(m.kind as Building)) return this.has(m.kind)
        return true
      })
      .map((m) =>
        m.kind === 'site' && !this.s.realm.ranks[m.id as District] ? { ...m, sprite: -1, height: 84 } : m,
      )
  }
  get objective(): string[] {
    if (this.grand) return this.grand.goal
    if (this.battle) return this.battle.goal
    if (isPort(this.s.zone)) return portGoal(this)
    if (isKingdomZone(this.s.zone)) return contractTarget(this) ?? nextStory(this)!
    const c = this.s.zone === 'camp',
      w = this.s.zone === 'woods'
    if (this.s.wave) return ['Trial ' + this.s.wave, 'Survive the onslaught', '']
    if (frontier(this.s.zone)) return frontierGoal(this)
    if (c && this.knock.walking) return ['The Fourth Knock','Follow the lantern',this.knock.walking]
    if (this.s.ending)
      return ['A new morning', 'Explore or face the trials', c ? 'gate' : w ? 'trail' : 'throne']
    if (!this.has('bram')) return ['A New Beginning', 'Speak with Bram', 'bram']
    if (!this.has('lodge')) {
      const need = this.s.bag.wood < 6 ? 'wood' : this.s.bag.stone < 4 ? 'stone' : ''
      return [
        'A Roof Before Dusk',
        need ? 'Gather timber and stone' : 'Build the hearth lodge',
        need ? this.markers.find((m) => m.kind === need)?.id || 'fire' : 'build',
      ]
    }
    if (!this.s.boon)
      return [
        'Into the Pines',
        c
          ? 'Cross the eastern bridge'
          : this.guards('elin')
            ? 'Defeat the wolves near Elin'
            : 'Speak with Elin',
        c ? 'east' : 'elin',
      ]
    if (!this.has('south') || !this.has('eastSeal')) {
      const id = this.has('south') ? 'eastSeal' : 'south'
      return [
        'The Twin Seals',
        c
          ? 'Return to Whisperwood'
          : this.guards(id)
            ? 'Defeat the seal guardians'
            : 'Awaken the ' + (id === 'south' ? 'southern' : 'eastern') + ' seal',
        c ? 'east' : id,
      ]
    }
    if (c || w) return ['The Hollow Bell', 'Enter the Sunken Keep', c ? 'gate' : 'trail']
    if (!this.has('aster')) return ['An Unbroken Oath', 'Speak with Captain Aster', 'knight']
    if (this.shielded)
      return [
        'The Last Watch',
        'Break the shield · Defeat the bats',
        this.foes.find((f) => f.id.startsWith('wing'))!.id,
      ]
    if (!this.has('king')) return ['The Last Watch', 'Defeat the Bell Keeper', 'king']
    return ['The Hollow Bell', 'Decide the valley’s fate', 'throne']
  }
  guards(id: string) {
    return this.foes.some((f) => f.id.startsWith(id + '-'))
  }
  tell(text: string) {
    this.notice = text
    this.noticeTime = 2.7
  }
  open(page: Page | null) {
    if (
      this.battle &&
      page &&
      [
        'harbor',
        'atlas',
        'build',
        'kingdom',
        'journal',
        'recruit',
        'fire',
        'market',
        'roads',
        'sun',
        'conquest',
        'contracts',
        'stable',
        'armory',
        'skills',
      ].includes(page)
    )
      page = 'council'
    if (
      this.grand &&
      page &&
      !['pause', 'map', 'controls', 'fallen', 'reset', 'armory', 'skills', 'conquest'].includes(page)
    )
      page = 'conquest'
    if (this.grand?.naval && page === 'conquest') page = 'harbor'
    this.page = page
    this.stop()
    this.moving = false
  }
  stop() {
    this.knock.walking = ''
    this.path = []
    this.intent = ''
  }
  effect(kind: Effect['kind'], p: Point, color: string, life = 0.4, r = 45, angle = 0, label = '') {
    this.effects.push({ x: p.x, y: p.y, kind, color, t: 0, life, r, angle, label })
  }
  float(p: Point, label: string, color = '#fff1a7') {
    this.effect('text', p, color, 0.86, 0, 0, label)
  }
  earn(points: number) {
    const lv = this.level
    this.s.xp += points
    if (lv !== this.level) {
      this.s.hp = this.maxHp
      this.effect('ring', this.p, '#ffda6a', 0.9, 136)
      this.tell('Level ' + this.level + '  ·  Health restored  ·  +3 power')
      this.sound('reward')
    }
  }
  flag(id: string) {
    if (!this.has(id)) this.s.flags.push(id)
  }
  afford(price: Cost) {
    return items.every((k) => this.s.bag[k] >= (price[k] ?? 0))
  }
  pay(price: Cost) {
    if (!this.afford(price)) {
      this.tell('Gather the missing supplies first')
      return false
    }
    for (const k of items) this.s.bag[k] -= price[k] ?? 0
    return true
  }
  relocate(site: Spot) {
    // Prefer the doorstep, then search outward for any spot the hero can stand on.
    const door = pt(site.x, site.y + 28)
    if (this.can(door)) {
      this.s.hero = door
      return
    }
    for (let r = 8; r <= 240; r += 8)
      for (let i = 0, n = Math.max(8, Math.round(r / 4)); i < n; i++) {
        const a = Math.PI / 2 + (i * 2 * Math.PI) / n
        const p = pt(site.x + Math.cos(a) * r, site.y + Math.sin(a) * r)
        if (this.can(p)) {
          this.s.hero = p
          return
        }
      }
  }
  build(b: Building) {
    if (this.s.zone !== 'camp' || !this.has('bram') || this.has(b) || (b !== 'lodge' && !this.has('lodge')))
      return
    if (!this.pay(plans[b].cost)) return
    this.s.built.push(b)
    const site = this.markers.find((m) => m.kind === b)!
    if (!this.can(this.p)) this.relocate(site)
    if (b === 'lodge') this.s.hp += 20
    this.earn(36)
    this.open(null)
    this.sound('strike')
    this.effect('burst', site, '#ffdf78', 1.2, 155)
    this.tell(
      b === 'lodge'
        ? 'Lodge built · Find The Fourth Knock in your journal'
        : plans[b].name + ' built  ·  +36 XP',
    )
    this.changed()
  }
  get forgeCost(): Cost {
    return { gold: 10 + 12 * this.s.gear, stone: 3 + this.s.gear * 2 }
  }
  craft(kind: 'brew' | 'forge') {
    if (kind === 'brew') {
      if (!this.pay({ herbs: 2 })) return
      this.s.bag.potions++
    } else {
      if (!this.has('smithy') || this.s.gear >= 2 || this.s.zone !== 'camp' || !this.pay(this.forgeCost))
        return
      this.s.gear++
    }
    this.sound('reward')
    this.changed()
  }
  drink() {
    if (!this.s.bag.potions) {
      this.tell('Out of tonics · Brew more in your pack')
      return
    }
    if (this.s.hp >= this.maxHp) {
      this.tell('Already at full health')
      return
    }
    this.s.bag.potions--
    this.heal(55)
    this.sound('reward')
    this.changed()
  }
  heal(n: number) {
    const amount = Math.min(this.maxHp - this.s.hp, n)
    this.s.hp += amount
    if (amount > 0) this.float(this.p, '+' + amount, '#9effb2')
    this.effect('ring', this.p, '#6efaaf', 0.5, 58)
  }
  move(p: Point, angle: number, d: number) {
    // Small substeps prevent a dash tunneling across a bank or building.
    const n = Math.ceil(d / 6)
    for (let i = 0; i < n; i++) {
      const to = step(p, angle, d / n)
      if (this.can(to)) {
        p.x = to.x
        p.y = to.y
        continue
      }
      if (this.can(pt(to.x, p.y))) p.x = to.x
      if (this.can(pt(p.x, to.y))) p.y = to.y
    }
  }
  nearest<T extends Point>(arr: T[], limit = Infinity, p = this.p) {
    let hit: T | undefined
    for (const obj of arr) {
      const d = dist(obj, p)
      if (d < limit) {
        limit = d
        hit = obj
      }
    }
    return hit
  }
  near() {
    return this.nearest(this.markers, 91)
  }
  click(pos: Point) {
    if (this.grand?.naval) return this.grand.naval.click(pos)
    const foe = this.foes.find(
      (f) => dist(pt(f.x, f.y - beasts[f.kind].h * 0.45), pos) < Math.max(48, beasts[f.kind].h * 0.62),
    )
    const spot = this.nearest(
      this.markers.filter(
        (m) =>
          Math.abs(m.x - pos.x) < Math.max(43, m.height * 0.58) &&
          pos.y < m.y + 23 &&
          pos.y > m.y - m.height - 37,
      ),
      Infinity,
      pos,
    )
    this.walkTo(foe || spot || pos, foe?.id || spot?.id || '')
  }
  walkTo(dest: Point, id = '') {
    if (id !== this.knock.walking) this.knock.walking=''
    this.intent = id
    // Aim for the doorstep so the path doesn't end inside a finished building.
    const door = this.s.zone === 'town' && district.some((b) => b === id)
    this.path = pathTo(this.p, door ? pt(dest.x, dest.y + 16) : dest, this.can)
    this.started = true
  }
  track() {
    if (this.knock.walking) return
    const id = this.objective[2]
    if (id === 'kingdom') {
      this.open('kingdom')
      return
    }
    if (id === 'build') {
      this.open('build')
      return
    }
    if (id === 'conquest') {
      this.open('conquest')
      return
    }

    this.open(null)
    const target = this.markers.find((s) => s.id === id) || this.foes.find((f) => f.id === id)
    if (target) this.walkTo(target, id)
    else this.tell('Defeat the remaining enemies')
  }
  interact(m = this.near()) {
    if (!m) {
      this.tell('Move closer, or click a character or object')
      return
    }
    if (dist(this.p, m) > 98) return
    if (this.knock.arrive(this, m.id)) return
    this.stop()
    switch (m.kind) {
      case 'finn':
        this.knock.screen='ending'
        this.open('knock')
        break
      case 'pier':
      case 'portLord':
      case 'evidence':
      case 'vaultDoor':
        atPort(this, m)
        break
      case 'pledge':
        royalAction(this, m)
        break
      case 'post':
        this.tell('Stand inside the marked circle to claim it')
        return
      case 'speaker':
      case 'route':
      case 'signal':
      case 'star':
      case 'relic':
      case 'letter':
      case 'site':
        expedition(this, m)
        break
      case 'wood':
      case 'stone':
      case 'herbs':
      case 'chest':
        this.gather(m)
        break
      case 'bram':
      case 'fire':
      case 'fox':
      case 'knight':
        this.open(m.kind)
        break
      case 'lodge':
        this.open('fire')
        break
      case 'tower':
        this.open('map')
        break
      case 'smithy':
        this.open('pack')
        break
      case 'east':
        if (!this.has('lodge')) this.tell('Build the hearth lodge before setting out')
        else this.askTravel('woods')
        break
      case 'exit':
      case 'home':
        this.askTravel('camp')
        break
      case 'gate':
      case 'trail':
        if (this.has('south') && this.has('eastSeal')) this.askTravel('citadel')
        else this.tell('Two forest seals hold this gate shut')
        break
      case 'elin':
        if (this.guards('elin')) this.tell('Drive off the two wolves first')
        else this.open('elin')
        break
      case 'ward':
        if (this.has(m.id)) this.tell('This seal is awake')
        else if (!this.s.boon) this.tell('Find Elin at the hollow tree first')
        else if (this.guards(m.id)) this.tell('Defeat the guardians of this seal')
        else {
          this.flag(m.id)
          this.earn(40)
          this.sound('rift')
          this.heal(30)
          this.tell(
            this.has('south') && this.has('eastSeal')
              ? 'Both seals awake · The Keep opens'
              : 'The seal sings · +40 XP',
          )
        }
        break
      case 'board':
        this.open('contracts')
        break
      case 'shrine':
        shrineAction(this, m.id)
        break
      case 'dungeon':
        dungeonAction(this, m.id)
        break
      case 'event':
        this.grand?.interact(m)
        break
      case 'errand':
        jobAction(this, m.id)
        break
      case 'stable':
        this.open('stable')
        break
      case 'throne':
        if (!this.has('king')) this.tell('The Bell Keeper stands in your way')
        else if (this.s.wave) this.tell('Finish this trial first')
        else this.open(this.s.ending ? 'survival' : 'fate')
    }
    this.changed()
  }
  gather(m: Spot) {
    if (this.s.collected.includes(m.id)) return
    this.s.collected.push(m.id)
    if (m.kind === 'chest') {
      this.s.bag.gold += 16
      this.s.bag.potions++
      this.sound('reward')
      this.float(m, '+16 gold  +1 tonic')
    } else {
      const k = m.kind as Item,
        n = k === 'wood' ? 4 : k === 'stone' ? 3 : 2
      this.s.bag[k] += n
      this.face = dir(this.p, m)
      this.effect('arc', this.p, '#fff0a1', 0.24, 71, this.face)
      this.float(m, '+' + n + ' ' + labels[k])
      this.sound('strike')
    }
    this.earn(9)
    this.effect('burst', m, '#fcea99', 0.5, 60)
  }
  choose(action: string) {
    const s = this.s
    if (action === 'accept' && this.page === 'bram' && !this.has('bram')) {
      this.flag('bram')
      this.earn(20)
      this.tell('Gather timber and stone · Click the sparkling piles')
    } else if (action === 'adopt' && this.page === 'fox' && !this.has('pip')) {
      if (!this.pay({ herbs: 2 })) return
      this.flag('pip')
      this.placePet()
      this.tell('Pip joined you · Heals 8 HP every 12s')
    } else if (action === 'rest' && this.page === 'fire') {
      if (this.has('finn-table')) s.bag.potions++
      s.minutes = this.dawnDay * 1440 + 420
      dawn(this)
      this.heal(this.maxHp)
      this.energy = 100
      this.tell(
        'Day ' +
          this.day +
          (this.s.realm.ranks.mill ||
          this.s.realm.ranks.quarry ||
          this.s.realm.ranks.farm ||
          this.s.realm.ranks.market
            ? ' · Crownstead delivered supplies'
            : ' · Supplies replenished'),
      )
    } else if ((action === 'oak' || action === 'flame') && this.page === 'elin' && !s.boon) {
      s.boon = action
      s.bag.potions += 2
      this.earn(30)
      this.tell('Elin returns to the glen · +2 tonics')
    } else if (action === 'fight' && this.page === 'knight') {
      this.flag('aster')
      this.spawn('king', 'king', 768, 380)
      this.heal(this.maxHp)
    } else if ((action === 'ring' || action === 'break') && this.page === 'fate') {
      s.ending = action
      this.open('ending')
      this.sound('rift')
      this.changed()
      return
    } else if (action === 'trial' && this.page === 'survival') {
      s.wave = 1
      this.populate()
    } else if (action === 'travel' && this.page === 'travel') {
      this.travel(this.travelTo)
      return
    } else if (action === 'revive' && this.page === 'fallen') {
      s.hp = this.maxHp
      s.bag.potions = Math.max(2, s.bag.potions)
      this.travel(this.battle ? 'town' : 'camp')
      return
    } else if (
      action === 'home' &&
      (this.page === 'ending' || (this.page === 'map' && this.has('tower') && s.zone === 'woods'))
    ) {
      this.travel('camp')
      return
    } else return
    this.open(null)
    this.sound('reward')
    this.changed()
  }
  askTravel(zone: Zone) {
    this.travelTo = zone
    this.open('travel')
  }
  travel(zone: Zone) {
    const s = this.s
    this.stroke = undefined
    this.leap = this.guard = this.charge = 0
    this.caravan = undefined
    this.battle = undefined
    this.grand = undefined
    s.conquest.run = undefined
    this.mounted = s.conquest.horse.owned && s.conquest.horse.active
    s.war.active = ''
    s.war.stage = 0
    this.parryTime = this.parryCd = 0
    s.wave = 0
    s.zone = zone
    const [x, y] = arrival[zone]
    s.hero = regionPoint(zone, x, y)
    if (!s.realm.visited.includes(zone)) s.realm.visited.push(zone)
    this.placePet()
    this.open(null)
    this.effects = []
    this.shots = []
    this.dash = 0
    this.counter = 0
    this.invul = 1
    this.energy = 100
    this.pulseCd = 0
    this.populate()
    this.tell(areas[zone])
    this.sound('rift')
    this.changed()
  }
  spawn(kind: Monster, id: string, x: number, y: number, mult = 1) {
    const drill = this.s.war.active && this.has('won-' + this.s.war.active)
    const hp = Math.round(beasts[kind].hp * mult * (drill ? 1.35 : 1))
    this.foes.push({
      kind,
      id,
      x,
      y,
      max: hp,
      hp,
      anchor: pt(x, y),
      cool: 0.55,
      hurt: 0,
      wind: 0,
      windMax: 0,
      release: 0,
      stride: 0,
      target: pt(x, y),
      radius: 0,
      enraged: false,
      turn: 0,
      active: false,
    })
  }
  populate() {
    this.foes = []
    if (this.s.conquest.run) {
      this.grand = new Expedition(this)
      return
    }
    if (this.s.war.active) {
      this.battle = new Battle(this, this.s.war.active)
      this.placePet()
      if (this.s.war.stage === 2) this.open('victory')
      return
    }
    if (isPort(this.s.zone)) populatePort(this)
    else if (frontier(this.s.zone)) populateLands(this)
    else if (isKingdomZone(this.s.zone)) populateKingdom(this)
    else if (this.s.zone === 'woods') {
      this.spawn('wolf', 'elin-1', 416, 400)
      this.spawn('wolf', 'elin-2', 515, 383)
      this.spawn('bat', 'south-1', 556, 679)
      this.spawn('shade', 'south-2', 727, 725)
      this.spawn('wolf', 'eastSeal-1', 1098, 394)
      this.spawn('shade', 'eastSeal-2', 1261, 414)
      this.spawn('bat', 'eastSeal-3', 1336, 376)
      this.spawn('shade', 'cache', 1186, 643)
      this.foes = this.foes.filter((f) => !this.s.dead.includes(f.id))
    } else if (this.s.zone === 'citadel') {
      const wave = this.s.wave
      if (wave) {
        // A conquered region contributes its patrols and guardian to later trials.
        const rotation: Monster[] = ['king']
        const roster: Monster[] = ['wolf', 'bat', 'shade']
        for (const [boss, first, second] of [
          ['serpent', 'crab', 'corsair'],
          ['stag', 'lynx', 'golem'],
          ['owl', 'wisp', 'sentinel'],
          ['vixen', 'wisp', 'lynx'],
        ] as const) {
          if (!this.has(boss)) continue
          rotation.push(boss)
          if (wave >= 3) roster.push(first, second)
        }
        const guardian = wave % 4 === 0 ? rotation[(wave / 4 - 1) % rotation.length] : null
        // Leave space to dodge the larger guardians' volleys.
        const slots = guardian && guardian !== 'king' ? 4 : Math.min(2 + wave, 10)
        for (let i = 0; i < slots; i++) {
          const a = i * 2.4 + wave
          this.spawn(
            i === 0 && guardian ? guardian : roster[(i + wave) % roster.length],
            'trial' + i,
            768 + 424 * Math.cos(a),
            555 + 184 * Math.sin(a),
            1 + wave * 0.14,
          )
        }
      } else if (this.has('aster') && !this.has('king')) this.spawn('king', 'king', 768, 380)
    }
  }
  attack(target = this.nearest(this.foes, Math.max(470, weapon(this.weapon).range))) {
    if (this.attackCd > 0 || this.dash > 0) return
    const w = weapon(this.weapon)
    const ranged = w.style === 'ranged' || w.style === 'magic'
    const aim = target ?? this.grand?.army?.near(this.p, 1, w.range + 40)
    const a = aim ? dir(this.p, aim) : this.face
    this.face = a
    this.combo = this.comboTimer > 0 ? (this.combo % 3) + 1 : 1
    this.comboTimer = 1.13
    const finisher = this.combo === 3 || this.counter > 0
    this.counter = 0
    const mult = finisher ? (this.s.conquest.skills.nodes.includes('w-execute') ? 2.14 : 1.65) : 1
    const dmg = Math.round(
      this.damage * w.damage * (this.mounted && this.weapon === 10 ? 1 + this.charge * 0.8 : 1) * mult,
    )
    this.stroke = {
      start: this.time,
      angle: a,
      weapon: this.weapon,
      finisher,
      duration: w.duration + (finisher ? 0.04 : 0),
    }
    this.attackCd = w.cooldown + (finisher ? 0.1 : 0)
    this.sound('sword')
    if (ranged) {
      const shots = w.shots + (finisher ? 2 : 0) + (bonus(this.s).extraShot || 0)
      for (let i = 0; i < shots; i++) {
        const delta = shots > 1 ? (i - (shots - 1) / 2) * (w.spread || 0.16) : 0
        this.shots.push({
          ...this.p,
          angle: a + delta,
          dmg,
          weapon: this.weapon,
          ttl: w.range / 620,
          hostile: false,
          color: w.status ? '#ff8a6a' : undefined,
        })
      }
    } else {
      const r = w.range + (finisher ? (this.weapon === 3 ? 96 : 22) : 0)
      if (finisher && [3, 6].includes(this.weapon))
        this.effect('ring', this.p, this.weapon === 3 ? '#ffba65' : '#b4e2ff', 0.42, r)
      this.grand?.army?.cleave(this.p, r, dmg, finisher ? undefined : a)
      this.effect('arc', this.p, finisher ? '#ffb247' : '#fffbd6', 0.23, r, a)
      for (const f of [...this.foes])
        if (dist(f, this.p) < r && (finisher || Math.cos(dir(this.p, f) - a) > -0.28)) {
          this.strike(f, dmg, finisher || this.weapon === 1 || this.weapon === 6, this.weapon)
          if (finisher && this.weapon === 5) this.harm(f, dmg, true)
        }
    }
  }
  pulse() {
    if (this.pulseCd > 0) {
      this.tell('Frost nova is recharging')
      return
    }
    const factor = bonus(this.s).nova
    if (this.energy < 35 * factor) {
      this.tell('Not enough stamina')
      return
    }
    this.energy -= 35 * factor
    this.pulseCd = 7 * factor
    this.grand?.army?.cleave(this.p, 206, Math.floor(this.damage * 1.6))
    this.sound('rift')
    this.shake = 0.16
    this.effect('ring', this.p, '#7cfeff', 0.54, 206)
    this.effect('burst', this.p, '#bcffff', 0.64, 208)
    for (const f of [...this.foes])
      if (dist(f, this.p) < 206) {
        this.harm(f, Math.floor(this.damage * 1.6), true)
        if (!isBoss(f)) {
          f.cool = 1.55
          f.wind = 0
        }
      }
    this.shots = this.shots.filter((v) => !v.hostile || dist(v, this.p) > 206)
  }
  block() {
    if (this.energy < 10 || this.guard > 0) return
    this.energy -= 10
    this.guard = 1.25
    this.effect('ring', this.p, '#75ccff', 0.32, 65)
  }
  jump() {
    if (this.energy < 25 || this.dash > 0 || this.leap > 0) return
    this.energy -= 25
    this.leap = 0.5
    this.invul = 0.42
  }
  heavy() {
    if (this.attackCd > 0 || this.dash > 0) return
    const w = weapon(this.weapon)
    const a = this.face
    this.face = a
    const dmg = Math.round(this.damage * w.damage * 2.1 * (this.mounted ? 1.4 : 1))
    this.stroke = {
      start: this.time,
      angle: a,
      weapon: this.weapon,
      finisher: true,
      duration: w.duration + 0.12,
    }
    this.attackCd = w.cooldown + 0.25
    this.sound('sword')
    if (this.energy < 20) {
      this.attackCd = 0
      this.stroke = undefined
      this.tell('You need 20 stamina')
      return
    }
    this.energy -= 20
    const r = Math.min(w.range, 173) + 30
    this.effect('burst', this.p, '#ff9a4a', 0.35, r)
    for (let i = 0; i < 3; i++) this.effect('arc', this.p, '#ffdf84', 0.38, r, a + i * 2.094)
    this.grand?.army?.cleave(this.p, r, dmg)
    for (const f of [...this.foes]) if (dist(f, this.p) < r) this.harm(f, dmg, true)
  }
  ultimate() {
    if (this.ultCd > 0) {
      this.tell('Ultimate recharging')
      return
    }
    const s = this.s
    const spec = s.conquest?.skills?.spec
    if (!spec) {
      this.open('skills')
      return
    }
    this.ultCd = 18
    if (spec === 'commander') {
      this.grand?.army?.rally()
      if (this.grand?.army) this.grand.army.morale[1] = Math.max(0, this.grand.army.morale[1] - 15)
    }
    if (spec === 'warrior' || spec === 'mage')
      this.grand?.army?.cleave(this.p, spec === 'warrior' ? 220 : 260, this.damage * 3)
    this.sound('rift')
    this.shake = 0.2
    if (spec === 'warrior') {
      this.effect('burst', this.p, '#ff5a3a', 0.6, 220)
      for (const f of [...this.foes])
        if (dist(f, this.p) < 220) this.harm(f, Math.round(this.damage * 3), true)
    } else if (spec === 'ranger') {
      for (let i = 0; i < 16; i++)
        this.shots.push({
          ...this.p,
          angle: (i * Math.PI * 2) / 16,
          dmg: Math.round(this.damage * 1.4),
          ttl: 1.1,
          hostile: false,
        })
    } else if (spec === 'mage') {
      this.effect('ring', this.p, '#ff8a4a', 0.8, 260)
      for (const f of [...this.foes])
        if (dist(f, this.p) < 260) this.strike(f, Math.round(this.damage * 2.4), true, 8)
    } else {
      this.heal(40)
      this.effect('ring', this.p, '#ffd36a', 0.6, 180)
      for (const f of [...this.foes]) if (dist(f, this.p) < 180) f.cool = 2
    }
  }
  toggleMount() {
    if (!this.s.conquest?.horse?.owned) {
      this.tell('Buy a horse at the stables first')
      return
    }
    if (this.grand?.dungeon || this.grand?.courtyard) return this.tell('The passage is too narrow')
    this.mounted = this.s.conquest.horse.active = !this.mounted
    this.tell(this.mounted ? 'Mounted' : 'Dismounted')
  }
  parry() {
    if (this.page || this.dash > 0 || this.parryCd > 0) return
    if (this.energy < 15) {
      this.tell('You need 15 stamina')
      return
    }
    this.energy -= 15
    this.parryTime = 0.34
    this.parryCd = 1.7
    this.effect('ring', this.p, '#83faff', 0.34, 65)
    this.sound('sword')
  }
  dodge(x: number, y: number) {
    if (this.energy < this.dodgeCost || this.dodgeCd > 0) return
    this.dashAngle =
      x || y ? Math.atan2(y, x) : this.foes.length ? dir(this.nearest(this.foes)!, this.p) : this.face
    this.stop()
    this.dash = 0.17
    this.invul = 0.37
    this.dodgeCd = 0.79
    this.energy -= this.dodgeCost
    const timed = this.foes.some((f) => f.wind > 0 && f.wind <= 0.23 && threatens(f, this.p))
    const incoming = this.shots.some(
      (s) => s.hostile && dist(this.p, s) < 80 && Math.cos(dir(s, this.p) - s.angle) > 0.9,
    )
    if (timed || incoming) {
      this.counter = 2.5
      this.attackCd = 0
      this.energy = Math.min(100, this.energy + this.dodgeCost)
      this.float(this.p, 'Perfect dodge!', '#88fcff')
      this.effect('burst', this.p, '#92f8ff', 0.6, 83)
    }
    this.spatialSound('dodge', Math.cos(this.dashAngle) * 400)
  }
  strike(f: Enemy, n: number, stagger: boolean, index: number) {
    const b = bonus(this.s),
      w = weapon(index),
      a = this.s.conquest.armory
    const crit = Math.random() < b.crit + ([4, 7].includes(index) ? 0.17 : 0)
    n = Math.round(n * (1 + Math.min(20, a.kills[w.id] || 0) * 0.01) * (crit ? 2 : 1))
    if (crit) this.float(pt(f.x, f.y - 33), 'Critical!', '#ffe263')
    const element = a.enchant || w.status
    if (element) {
      f.status = element
      f.ticks = Math.round(4 * b.status)
      f.nextTick = 0.56
      if (element === 'storm') {
        f.cool = 1
        f.wind = 0
      }
    }
    this.harm(f, n, stagger)
    if (index === 8) {
      this.effect('ring', f, '#ffc881', 0.35, 94)
      for (const other of [...this.foes])
        if (other !== f && dist(other, f) < 94) this.harm(other, Math.ceil(n * 0.45), false)
    }
    if (f.hp <= 0) a.kills[w.id] = (a.kills[w.id] || 0) + 1
  }
  harm(f: Enemy, n: number, stagger: boolean) {
    if (f.hp <= 0 || !this.foes.includes(f)) return
    if (f.kind === 'gatehouse' && this.battle) {
      if (!this.battle.captured) {
        if (f.hurt <= 0) this.float(f, 'Ward active', '#83faff')
        f.hurt = 0.14
        return
      }
      if (this.battle.captured === 2) n = Math.round(n * 1.55)
    }
    if (f.kind === 'king' && this.shielded) n = Math.max(1, Math.round(n * 0.25))
    f.hp -= n
    f.hurt = 0.14
    f.active = true
    if (!this.battle?.grand || isBoss(f) || dist(f, this.p) < 180 || stagger)
      this.float(f, String(n), stagger ? '#ffda56' : '#fff')
    this.effect('burst', f, '#ffe279', 0.26, 42)
    if (stagger && !isBoss(f) && !fortification(f.kind)) {
      this.move(f, dir(this.p, f), 30)
      f.cool = 0.54
      f.wind = 0
    }
    if (f.hp > 0) return
    this.foes = this.foes.filter((v) => v !== f)
    if (this.grand) {
      this.grand.defeated(f)
      return
    }
    if (isKingdomZone(this.s.zone)) this.s.conquest.kills++
    if (this.battle) {
      this.effect('burst', f, '#ffe283', 0.6, 78)
      this.battle.defeated(f)
      return
    }
    if (
      !this.s.wave &&
      (this.s.zone === 'woods' || frontier(this.s.zone) || isKingdomZone(this.s.zone) || isPort(this.s.zone))
    )
      this.s.dead.push(f.id)
    if (!this.s.wave && isBoss(f)) onKingdomKill(this, f)
    if (!this.s.wave && isBoss(f) && (isNew(f) || isKingdomZone(this.s.zone))) {
      this.flag(f.id)
      this.shots = []
      this.heal(48)
      this.tell(beasts[f.kind].name + ' defeated · +30 gold')
    }
    if (this.s.wave) {
      if (this.s.ending === 'ring') this.pulseCd = Math.max(0, this.pulseCd - 3)
      if (this.s.ending === 'break') this.heal(9)
    }
    this.s.bag.gold += isBoss(f) ? 30 : 4
    this.earn(isBoss(f) ? 100 : 19)
    this.effect('burst', f, '#ffc859', 0.69, 79)
    this.sound('reward')
    if (f.id === 'king') {
      this.flag('king')
      this.foes = []
      this.shots = []
      this.tell('The Keeper falls · Approach the throne')
    } else if (!this.foes.length && this.s.wave) {
      this.s.record = Math.max(this.s.record, this.s.wave++)
      this.shots = []
      this.heal(44)
      this.populate()
      this.tell('Wave ' + this.s.wave + ' · +44 health')
    }
    this.changed()
  }
  damageHero(hit: number, from: Point) {
    if (this.s.hp <= 0 || this.page) return
    if (this.parryTime > 0) {
      this.counter = 2.5
      this.parryTime = 0
      this.invul = 0.45
      this.attackCd = 0
      this.energy = Math.min(100, this.energy + 25)
      this.spatialSound('parry', from.x - this.p.x)
      this.float(this.p, 'Riposte!', '#9bffff')
      this.effect('burst', this.p, '#fff5a7', 0.42, 128)
      this.sound('reward')
      return
    }
    if (this.invul > 0) return
    const damage = Math.max(
      1,
      Math.round(
        hit * bonus(this.s).damageTaken * (this.guarding ? 0.3 : 1) * (this.s.boon === 'oak' ? 0.68 : 1) -
          (this.mounted ? horseStats(this.s).armor : 0),
      ),
    )
    this.s.hp = Math.max(0, this.s.hp - damage)
    this.invul = 0.51
    this.flash = 0.19
    this.shake = 0.14
    this.sound('strike')
    this.float(this.p, '−' + damage, '#ff9480')
    this.move(this.p, dir(from, this.p), 16)
    if (this.s.hp === 0) {
      this.open('fallen')
      this.changed()
    }
  }
  updateEnemy(f: Enemy, dt: number) {
    const data = beasts[f.kind],
      d = dist(this.p, f)
    const boss = f.kind === 'king',
      bat = f.kind === 'bat'
    f.cool -= dt
    f.hurt -= dt
    if (isNew(f)) return tickLands(this, f, dt)
    if (!f.active && (boss || this.s.wave || d < (bat ? 257 : 216))) f.active = true
    if (!f.active) return
    if (boss && f.hp <= f.max / 2 && !f.enraged) {
      f.enraged = true
      this.tell('Defeat the bats to break the Keeper’s shield')
      this.spawn('bat', 'wing1', 469, 523)
      this.spawn('bat', 'wing2', 1045, 523)
      for (const wing of this.foes.slice(-2)) wing.active = true
      this.effect('ring', f, '#ff6458', 0.9, 230)
    }
    if (f.wind > 0) {
      f.wind -= dt
      if (f.wind <= 0) {
        const a = dir(f, f.target)
        if (bat || (boss && f.turn % 3 === 0)) {
          const count = bat ? 1 : f.enraged ? 12 : 7
          for (let i = 0; i < count; i++)
            this.shots.push({
              ...f,
              angle: a + (i * 2 * Math.PI) / count,
              hostile: true,
              dmg: data.hit,
              ttl: 2.6,
            })
        } else {
          if (f.kind === 'wolf') this.move(f, a, Math.min(65, dist(f, f.target)))
          this.effect('ring', f.target, '#ff6942', 0.32, f.radius)
          if (dist(this.p, f.target) < f.radius) this.damageHero(data.hit, f)
        }
        f.cool = f.enraged ? 0.5 : bat ? 1.6 : 0.94
      }
    } else if (d <= data.range && f.cool <= 0) {
      f.turn++
      f.wind = f.windMax = boss ? (f.enraged ? 0.62 : 0.88) : 0.51
      f.target =
        (boss && f.turn % 3 === 0) || bat ? { ...this.p } : f.kind === 'shade' ? pt(f.x, f.y) : { ...this.p }
      f.radius = boss ? 134 : f.kind === 'shade' ? 126 : 67
    } else if (d > data.range * 0.69 && (!f.hurt || f.hurt <= 0)) {
      this.move(f, dir(f, this.p), dt * data.speed * (f.enraged ? 1.5 : 1))
    }
    for (const other of this.foes)
      if (other !== f && dist(f, other) < 47) this.move(f, dir(other, f), dt * 52)
  }
  update(dt: number, dx = 0, dy = 0, attacking = false, sprint = false) {
    if (this.page) return
    this.time += dt
    if (
      this.stroke &&
      (this.time - this.stroke.start >= this.stroke.duration || this.dash > 0 || this.parryTime > 0)
    )
      this.stroke = undefined
    this.noticeTime -= dt
    if (!this.started) return
    this.s.minutes += dt * 2
    if (this.dawnDay > this.s.realm.lastDawn) dawn(this)
    if (this.grand?.naval) {
      this.grand.sail(dt, dx, dy, attacking)
      return
    }
    this.attackCd -= dt
    this.guard -= dt
    this.strikeCd -= dt
    if (this.leap > 0) {
      this.move(this.p, this.face, dt * 256)
      this.leap -= dt
      if (this.leap <= 0) {
        this.effect('ring', this.p, '#ffc47d', 0.38, 155)
        this.shake = 0.11
        for (const f of [...this.foes]) if (dist(f, this.p) < 155) this.harm(f, this.damage * 2, true)
        this.grand?.army?.cleave(this.p, 155, this.damage * 2)
      }
    }
    this.counter -= dt
    this.comboTimer -= dt
    this.invul -= dt
    this.dodgeCd -= dt
    this.pulseCd -= dt
    this.ultCd = Math.max(0, this.ultCd - dt)
    if (this.mounted && this.moving) this.charge = Math.min(1, this.charge + dt * 1.6)
    else this.charge = Math.max(0, this.charge - dt * 3)
    this.parryCd = Math.max(0, this.parryCd - dt)
    this.parryTime = Math.max(0, this.parryTime - dt)
    this.flash -= dt
    this.shake -= dt
    for (const e of this.effects) e.t += dt
    this.effects = this.effects.filter((e) => e.t < e.life)
    if (dx || dy || (attacking && !this.intent)) this.stop()
    this.moving = false
    if (this.dash > 0) {
      this.dash -= dt
      this.move(this.p, this.dashAngle, dt * 780)
      this.effect('dash', this.p, '#9de8fe', 0.18, 20)
    } else {
      const foe = this.foes.find((f) => f.id === this.intent)
      const spot = this.markers.find((m) => m.id === this.intent)
      if (spot && dist(spot, this.p) < 79) {
        this.interact(spot)
        if (this.page) return
      } else if (foe && dist(foe, this.p) < weapon(this.weapon).range * 0.89) {
        this.attack(foe)
      } else {
        if (
          spot &&
          this.grand?.delve &&
          (!this.path.length || dist(this.path[this.path.length - 1], spot) > 30)
        )
          this.path = [spot]
        if (foe && (!this.path.length || dist(this.path[this.path.length - 1], foe) > 30))
          this.path = pathTo(this.p, foe, this.can)
        if (this.intent && !foe && !spot) this.stop()
        const next = this.path[0]
        if (dx || dy || next) {
          const run = sprint && this.energy > 2
          this.face = next ? dir(this.p, next) : Math.atan2(dy, dx)
          this.moving = true
          const speed =
            dt *
            (this.mounted ? (run ? horseStats(this.s).sprint : horseStats(this.s).speed) : run ? 316 : 216)
          if (run) this.energy -= dt * 32 * (this.mounted ? horseStats(this.s).stamina : 1)
          const start = { ...this.p }
          this.move(this.p, this.face, next ? Math.min(speed, dist(this.p, next)) : speed)
          const moved = dist(start, this.p)
          if (Math.floor(this.stride / 34) !== Math.floor((this.stride + moved) / 34)) {
            const right = Math.floor(this.stride / 34) % 2
            const hard = this.grand?.dungeon || isPort(this.s.zone) || this.s.zone === 'citadel'
            this.spatialSound(this.mounted ? 'hoof' : hard ? 'gravel' : 'boot', right ? 155 : -155)
            const foot = step(
              start,
              this.face + ((right ? 1 : -1) * Math.PI) / 2,
              7,
            )
            this.effect(
              'step',
              foot,
              this.s.zone === 'frost' ? '#6486b0' : '#ffedac',
              this.s.zone === 'frost' ? 1.2 : 0.39,
            )
          }
          this.stride += moved
          if (this.mounted && this.charge > 0.82 && this.strikeCd <= 0 && moved > 0) {
            const p = step(this.p, this.face, 52)
            if (this.nearest(this.foes, 76, p) || this.grand?.army?.near(p, 1, 76)) {
              const damage = Math.round(
                this.damage * horseStats(this.s).charge * (this.weapon === 10 ? 1.8 : 1),
              )
              for (const f of [...this.foes]) if (dist(f, p) < 76) this.harm(f, damage, true)
              this.grand?.army?.cleave(p, 76, damage)
              this.strikeCd = 0.45
              this.charge = 0.15
              this.effect('burst', p, '#ffc869', 0.38, 104)
              this.shake = 0.09
            }
          }
          if (next && dist(this.p, next) < 0.1) this.path.shift()
        }
      }
      if (attacking) this.attack()
      if (!sprint || !this.moving) this.energy = clamp(this.energy + dt * 16, 0, 100)
    }
    if (this.escorting) {
      const pack = (this.caravan ??= { ...this.p })
      if (dist(pack, this.p) > 112) this.move(pack, dir(pack, this.p), dt * 272)
      if (dist(pack, this.p) > 385) this.caravan = { ...this.p }
    }
    if (this.has('pip')) {
      if (dist(this.pet, this.p) > 63) this.move(this.pet, dir(this.pet, this.p), dt * 263)
      if (dist(this.pet, this.p) > 225) this.placePet()
      this.healCd -= dt
      if (this.healCd <= 0 && this.s.hp < this.maxHp) {
        this.heal(8)
        this.healCd = 12
      }
    }
    if (this.page) return
    this.battle?.update(dt)
    this.grand?.update(dt)
    for (const f of [...this.foes]) {
      if (this.page) return
      const previous = f.wind,
        x = f.x,
        y = f.y
      f.release = Math.max(0, f.release - dt)
      if (f.ticks && f.status) {
        f.nextTick = (f.nextTick ?? 0) - dt
        if (f.nextTick <= 0) {
          f.ticks--
          f.nextTick = 0.56
          this.harm(
            f,
            Math.ceil(
              (f.status === 'venom' ? f.max * 0.008 : this.damage * (f.status === 'flame' ? 0.22 : 0.11)) *
                bonus(this.s).status,
            ),
            false,
          )
          if (f.hp <= 0) continue
        }
      }
      this.updateEnemy(f, f.ticks && f.status === 'frost' ? dt * 0.55 : dt)
      const movement = Math.hypot(f.x - x, f.y - y)
      f.stride += movement
      if (f.wind > 0) f.look = dir(f, f.target)
      else if (movement > 0.5 && f.release === 0 && previous <= 0) f.look = Math.atan2(f.y - y, f.x - x)
      if (previous > 0 && f.wind <= 0) {
        f.release = 0.32
        f.origin = pt(x, y)
        this.effect(
          'burst',
          pt(f.x, f.y - beasts[f.kind].h * 0.45),
          isBoss(f) ? '#ffe680' : '#ff8855',
          0.22,
          isBoss(f) ? 77 : 36,
        )
      }
    }
    for (const shot of this.shots) {
      if (this.page) return
      shot.ttl -= dt
      const p = step(shot, shot.angle, dt * (shot.hostile ? 234 : 620))
      Object.assign(shot, p)
      if (shot.hostile) {
        if (dist(this.p, p) < 28) {
          const reflect = this.parryTime > 0
          this.damageHero(shot.dmg, shot)
          if (reflect) {
            shot.hostile = false
            shot.ttl = 1.3
            shot.dmg = this.damage * 2
            shot.angle += Math.PI
          } else shot.ttl = 0
        } else if (this.battle?.intercept(p, shot.dmg)) shot.ttl = 0
      } else {
        const f = this.nearest(this.foes, 36, p)
        if (f) {
          this.strike(f, shot.dmg, false, shot.weapon ?? 2)
          shot.ttl = 0
        } else if (this.grand?.army?.arrow(p, shot.dmg)) shot.ttl = 0
      }
    }
    this.shots = this.shots.filter((v) => v.ttl > 0)
  }
}
