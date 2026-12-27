import { dir, dist, pt, regionPoint, step, type Point, type Spot } from './world.ts'
import type { Game, Enemy } from './game.ts'
import { count, starOrder, locked } from './realm.ts'
import { isCrown } from './world.ts'
import { royalPatrol } from './sun.ts'
import type { Zone } from './world.ts'
import { warBeasts, fortification } from './campaign.ts'
export const creatures = {
  ...warBeasts,
  vixen: { name: 'Moon Vixen', hp: 850, speed: 152, hit: 22, range: 322, art: 96, h: 159 },
  scorpion: { name: 'The Brass Sting', hp: 3900, speed: 142, hit: 27, range: 293, art: 97, h: 155 },
  raven: { name: 'Kuro of the Lost Night', hp: 4150, speed: 186, hit: 26, range: 356, art: 98, h: 172 },
  emperor: { name: 'The Undying Emperor', hp: 7400, speed: 145, hit: 30, range: 368, art: 99, h: 194 },
  crab: { name: 'Reef crab', hp: 78, speed: 85, hit: 14, range: 110, art: 30, h: 58 },
  corsair: { name: 'Lost corsair', hp: 110, speed: 115, hit: 19, range: 141, art: 31, h: 82 },
  serpent: { name: 'Tide Queen', hp: 560, speed: 125, hit: 22, range: 283, art: 32, h: 158 },
  lynx: { name: 'Snow leopard', hp: 88, speed: 163, hit: 15, range: 160, art: 33, h: 67 },
  golem: { name: 'Frost golem', hp: 155, speed: 74, hit: 26, range: 132, art: 34, h: 95 },
  stag: { name: 'Rimehart', hp: 670, speed: 147, hit: 25, range: 286, art: 35, h: 175 },
  wisp: { name: 'Star wisp', hp: 99, speed: 104, hit: 18, range: 322, art: 36, h: 64 },
  sentinel: { name: 'Sun sentinel', hp: 187, speed: 117, hit: 26, range: 199, art: 37, h: 93 },
  owl: { name: 'Astral Warden', hp: 1000, speed: 122, hit: 32, range: 339, art: 38, h: 184 },
  halberd: { name: 'Halberdier', hp: 60, speed: 95, hit: 12, range: 130, art: 30, h: 70 },
  duelist: { name: 'Duelist', hp: 50, speed: 130, hit: 10, range: 100, art: 31, h: 64 },
  wyvern: { name: 'Wyvern', hp: 70, speed: 140, hit: 14, range: 150, art: 32, h: 78 },
  cinder: { name: 'Cinder hound', hp: 55, speed: 120, hit: 11, range: 110, art: 33, h: 60 },
  yeti: { name: 'Yeti', hp: 80, speed: 80, hit: 16, range: 120, art: 34, h: 90 },
  valkyrie: { name: 'Valkyrie', hp: 65, speed: 125, hit: 13, range: 140, art: 35, h: 76 },
  treant: { name: 'Treant', hp: 90, speed: 60, hit: 15, range: 130, art: 36, h: 95 },
  pixie: { name: 'Pixie', hp: 40, speed: 150, hit: 8, range: 200, art: 37, h: 50 },
  ghoul: { name: 'Ghoul', hp: 55, speed: 100, hit: 12, range: 110, art: 38, h: 66 },
  necro: { name: 'Necromancer', hp: 50, speed: 85, hit: 14, range: 220, art: 39, h: 72 },
  raider: { name: 'Raider', hp: 60, speed: 115, hit: 12, range: 120, art: 40, h: 70 },
  siren: { name: 'Siren', hp: 50, speed: 100, hit: 11, range: 230, art: 41, h: 64 },
  colossus: { name: 'The Gilded Colossus', hp: 2200, speed: 70, hit: 30, range: 160, art: 90, h: 190 },
  ignaroth: {
    name: 'Ignaroth, the Ancient Flame Dragon',
    hp: 3200,
    speed: 110,
    hit: 34,
    range: 260,
    art: 91,
    h: 210,
  },
  fenrath: { name: 'Fenrath, the Frost Beast', hp: 2600, speed: 120, hit: 30, range: 220, art: 92, h: 195 },
  nythera: {
    name: 'Queen Nythera, the Moon Witch',
    hp: 2400,
    speed: 100,
    hit: 28,
    range: 300,
    art: 93,
    h: 180,
  },
  hollow: { name: 'The Hollow Titan', hp: 3500, speed: 60, hit: 36, range: 180, art: 94, h: 220 },
  tempest: { name: 'The Tempest Sovereign', hp: 2800, speed: 130, hit: 32, range: 280, art: 95, h: 200 },
  varkos: { name: 'Varkos, the Blood Emperor', hp: 3000, speed: 105, hit: 33, range: 200, art: 96, h: 195 },
  rimewraith: { name: 'The Frostbound Regent', hp: 2500, speed: 95, hit: 29, range: 240, art: 97, h: 185 },
  eyes: { name: 'The Thousand-Eyed Guardian', hp: 2300, speed: 90, hit: 27, range: 260, art: 98, h: 175 },
  oracle: { name: 'The Moonbound Oracle', hp: 2400, speed: 80, hit: 28, range: 280, art: 99, h: 180 },
  malachar: {
    name: 'Malachar, the Fallen General',
    hp: 2700,
    speed: 100,
    hit: 31,
    range: 200,
    art: 100,
    h: 190,
  },
  choir: { name: 'The Forgotten Choir', hp: 2600, speed: 70, hit: 30, range: 260, art: 101, h: 185 },
  admiral: { name: 'The Drowned Admiral', hp: 2500, speed: 110, hit: 29, range: 250, art: 102, h: 180 },
  astrolabe: { name: 'Astra, Star Reader', hp: 980, speed: 104, hit: 15, range: 340, art: 108, h: 175 },
  crucible: { name: 'Ferrum, the Forge', hp: 1280, speed: 127, hit: 18, range: 255, art: 109, h: 172 },
  inkfox: { name: 'Sumi, the Unwritten', hp: 1550, speed: 152, hit: 19, range: 242, art: 110, h: 171 },
  aureon: { name: 'Aureon of the Beacon', hp: 2650, speed: 124, hit: 26, range: 320, art: 111, h: 224 },
  brineclaw: {
    name: 'Brineclaw, Keeper of Wells',
    hp: 680,
    speed: 86,
    hit: 14,
    range: 210,
    art: 104,
    h: 164,
  },
  thunderwing: { name: 'Kera, the Bell Thief', hp: 920, speed: 138, hit: 17, range: 260, art: 105, h: 189 },
  coraline: { name: 'Coraline, Root Mother', hp: 1130, speed: 98, hit: 19, range: 305, art: 106, h: 182 },
  pelagos: { name: 'Pelagos, Keeper of Names', hp: 1760, speed: 117, hit: 23, range: 305, art: 107, h: 222 },
  abyssal: { name: 'The Abyssal King', hp: 4200, speed: 80, hit: 40, range: 300, art: 103, h: 230 },
}
export function isBoss(f: Enemy) {
  return [
    'king',
    'stag',
    'serpent',
    'owl',
    'bull',
    'lion',
    'cantor',
    'briar',
    'wyrm',
    'scorpion',
    'raven',
    'vixen',
    'emperor',
    'colossus',
    'ignaroth',
    'fenrath',
    'nythera',
    'hollow',
    'tempest',
    'varkos',
    'rimewraith',
    'eyes',
    'oracle',
    'malachar',
    'choir',
    'admiral',
    'astrolabe',
    'crucible',
    'inkfox',
    'aureon',
    'brineclaw',
    'thunderwing',
    'coraline',
    'pelagos',
    'abyssal',
  ].includes(f.kind)
}
type NewKind = keyof typeof creatures
export function isNew(f: Enemy): f is Enemy & { kind: NewKind } {
  return Object.hasOwn(creatures, f.kind)
}
const patrols: Partial<Record<Zone, [NewKind, number, number][]>> = {
  coast: [
    ['crab', 352, 570],
    ['crab', 562, 651],
    ['crab', 863, 681],
    ['corsair', 1113, 482],
    ['corsair', 1228, 290],
    ['crab', 815, 393],
    ['corsair', 418, 355],
  ],
  frost: [
    ['lynx', 446, 612],
    ['lynx', 874, 476],
    ['golem', 930, 357],
    ['golem', 1120, 620],
    ['lynx', 1110, 736],
    ['golem', 450, 339],
    ['lynx', 1200, 427],
  ],
  sky: [
    ['sentinel', 409, 465],
    ['wisp', 359, 397],
    ['wisp', 1114, 432],
    ['sentinel', 1002, 578],
    ['wisp', 761, 402],
  ],
}
const guardians = {
  coast: ['serpent', 'tide', 954, 578],
  frost: ['stag', 'mine', 467, 375],
  sky: ['owl', 'orrery', 770, 501],
} as const
export function summon(g: Game) {
  const z = g.s.zone
  if (z !== 'coast' && z !== 'frost' && z !== 'sky') return
  const [boss, key, x, y] = guardians[z]
  if (!g.has(key) || g.has(boss)) return
  const p = regionPoint(z, x, y)
  g.spawn(boss, boss, p.x, p.y)
}
export function populateLands(g: Game) {
  const z = g.s.zone
  if (isCrown(z)) return royalPatrol(g, z)
  patrols[z]?.forEach(([kind, x, y], i) => {
    const pos = regionPoint(z, x, y)
    if (!g.s.dead.includes(z + i)) g.spawn(kind, z + i, pos.x, pos.y)
  })
  summon(g)
}
export function expedition(g: Game, m: Spot) {
  const { id, kind } = m
  if (kind === 'site') g.open(m.id === 'market' && g.s.realm.ranks.market ? 'market' : 'kingdom')
  if (kind === 'speaker') {
    g.speaker = id
    g.open('story')
  }
  if (kind === 'route') {
    const dest = id.slice(3) as Zone
    const reason = locked(g, dest)
    if (reason) g.tell(reason)
    else g.askTravel(dest)
  }
  if (g.has(id)) return
  if (kind === 'letter' || kind === 'relic') {
    const shell = id.startsWith('shell')
    if (kind === 'relic' && !g.has(shell ? 'mara' : 'tor')) {
      g.tell(shell ? 'Ask Mara about the shells first' : 'Speak to Tor first')
      return
    }
    g.flag(id)
    g.earn(14)
    g.sound('reward')
    g.effect('burst', m, '#ffdc83')
    if (kind === 'letter')
      g.tell(
        (
          {
            letter: 'Ysra’s note · “The mail ship ran aground. Check the wreck.”',
            log: 'Ship’s log · “Last delivery to the glacier, beneath the purple ice.”',
            reply: 'A sealed reply for Ysra · Collect all three letters.',
          } as Record<string, string>
        )[id],
      )
    else g.float(m, m.name + ' ' + count(g, shell ? 'shell' : 'ice') + '/3')
  }
  if (kind === 'star') {
    if (!g.has('lio')) {
      g.tell('Speak to Lio first')
      return
    }
    if (g.s.realm.stars === 3) return
    if (id === starOrder[g.s.realm.stars]) {
      g.s.realm.stars++
      g.sound('reward')
      g.effect('ring', m, '#ffdd45', 0.6, 92)
      g.tell('Constellation · ' + g.s.realm.stars + '/3')
    } else {
      g.s.realm.stars = 0
      g.tell('The stars go dark · Start in the east')
    }
  }
  if (kind === 'signal') {
    if ((id === 'tide' ? count(g, 'shell') : id === 'mine' ? count(g, 'ice') : g.s.realm.stars) !== 3) {
      g.tell('Follow the region quest before ringing the bell')
      return
    }
    g.flag(id)
    g.heal(g.maxHp)
    g.effect('ring', m, '#fff2ab', 1, 280)
    summon(g)
    g.sound('rift')
    g.shake = 0.22
  }
}

// The renderer and simulation use the same attack geometry.
export function pattern(f: Enemy) {
  const phase = f.enraged,
    a = dir(f, f.target)
  const angles: number[] = [],
    circles: Point[] = []
  let charge = false,
    color = '#ff8050'
  function fan(n: number, spread: number) {
    for (let i = 0; i < n; i++) angles.push(a + (i - (n - 1) / 2) * spread)
  }
  function ring(n: number) {
    for (let i = 0; i < n; i++) angles.push(a + (i * 2 * Math.PI) / n)
  }
  switch (f.kind) {
    case 'colossus':
      color = '#ffcf57'
      if (f.turn % 2) for (let i = -2; i <= 2; i++) circles.push(step(f.target, 0, i * 171))
      else ring(phase ? 18 : 9)
      if (phase && f.turn % 2) fan(5, 0.51)
      break
    case 'ignaroth':
      color = '#ff662c'
      if (f.turn % 3 === 0) charge = true
      else fan(phase ? 13 : 7, 0.19)
      if (phase || charge) for (let i = 0; i < 4; i++) circles.push(step(f, a, 111 * i))
      break
    case 'fenrath':
      color = '#6ae8ff'
      if (f.turn % 3) charge = true
      else for (let i = 0; i < 6; i++) circles.push(step(f.target, a + (i * Math.PI) / 3, 162))
      if (phase) ring(8)
      break
    case 'nythera':
      color = '#dba6ff'
      for (let i = -2; i <= 2; i++) circles.push(step(f.target, a + i * 0.72 + f.turn, 195))
      if (f.turn % 2 === 0) ring(phase ? 16 : 9)
      if (phase) circles.push(f.target)
      break
    case 'hollow':
      color = '#b6ed76'
      for (let j = 0; j < (phase ? 4 : 2); j++) {
        circles.push(step(f, a - 0.48, 155 * j), step(f, a + 0.48, 155 * j))
      }
      if (f.turn % 2 === 0) charge = true
      break
    case 'tempest':
      color = '#75d7ff'
      for (let j = -2; j <= 2; j++) circles.push(step(f.target, (f.turn * Math.PI) / 2, j * 160))
      if (phase || f.turn % 2 === 0) fan(phase ? 8 : 4, 0.48)
      break
    case 'varkos':
      color = '#ff2e5e'
      if (f.turn % 2) charge = true
      else ring(12)
      if (phase || !charge)
        for (let j = -2; j <= 2; j++) circles.push(step(f.target, a + Math.PI / 2, j * 131))
      break
    case 'eyes':
      color = '#ffb947'
      for (let i = 0; i < 3; i++) for (let j = -1; j <= 1; j++) angles.push(a + 2.094 * i + 0.19 * j)
      if (phase || f.turn % 2 === 0) circles.push(f.target, step(f.target, a, 169))
      break
    case 'rimewraith':
      color = '#bce9ff'
      for (let i = -2; i <= 2; i++) circles.push(step(f.target, Math.PI / 4, i * 163))
      if (phase) for (let i = -2; i <= 2; i++) if (i) circles.push(step(f.target, -Math.PI / 4, i * 163))
      if (f.turn % 2 === 0) fan(5, 0.33)
      break
    case 'oracle':
      color = '#e8d1ff'
      ring(phase ? 20 : 10)
      for (let i = 0; i < 5; i++) circles.push(step(f, a + 1.257 * i + f.turn, phase ? 280 : 177))
      break
    case 'malachar':
      color = '#c384ff'
      if (f.turn % 3 !== 2) charge = true
      else fan(11, 0.23)
      if (phase) {
        circles.push(f.target)
        fan(3, 0.48)
      }
      break
    case 'choir':
      color = '#7affc8'
      for (let i = -1; i <= 1; i++) {
        circles.push(step(f.target, a + i * 2.094 + f.turn, 149))
        if (phase) circles.push(step(f.target, a + i * 2.094 + f.turn, 288))
      }
      if (f.turn % 2) ring(9)
      else fan(5, 0.18)
      break
    case 'admiral':
      color = '#48eedc'
      if (f.turn % 3 === 0) charge = true
      else for (let j = -3; j <= 3; j++) circles.push(step(f.target, Math.PI / 2, j * 146))
      if (phase) fan(7, 0.27)
      break
    case 'astrolabe':
      color = '#66d6ff'
      for (let j = 0; j < 5; j++) {
        const theta = j * Math.PI * 0.4 + f.turn
        circles.push(step(f.target, theta, phase ? 157 : 214))
        angles.push(theta, a + theta)
      }
      if (phase || f.turn % 2) circles.push(f.target)
      break
    case 'crucible':
      color = '#ff7f35'
      charge = f.turn % 3 !== 0
      for (let j = -3; j <= 3; j++) {
        circles.push(step(f.target, a + (charge ? 0 : Math.PI * 0.5), j * 128))
        if (phase && !charge) circles.push(step(f.target, a, j * 128))
      }
      if (phase) fan(6, 0.49)
      break
    case 'inkfox':
      color = '#ff8bce'
      charge = f.turn % 2 === 1
      for (let side of [-1, 1])
        for (let j = 0; j <= 4; j++) circles.push(step(f.target, a + side * 0.84, j * 117))
      if (!charge) fan(phase ? 15 : 9, 0.24)
      else if (phase) ring(8)
      break
    case 'aureon':
      color = '#6dffdf'
      charge = f.turn % 4 === 0
      for (let side of [-1, 1])
        for (let j = 0; j <= 5; j++) {
          const theta = a + side * (j * 0.34 + f.turn * 0.6)
          circles.push(step(f.target, theta, j * 87))
          angles.push(theta)
        }
      if (phase) fan(7, 0.22)
      break
    case 'brineclaw':
      color = '#ffa444'
      charge = f.turn % 2 === 0
      for (const side of [-1, 1])
        for (let i = 1; i <= 3; i++) circles.push(step(f.target, a + side * 1.57, 115 * i))
      if (phase || !charge) fan(phase ? 7 : 3, 0.27)
      break
    case 'thunderwing':
      color = '#80f6ff'
      charge = f.turn % 3 === 1
      for (let i = -3; i <= 3; i++) circles.push(step(f.target, a + f.turn * 1.57, 145 * i))
      if (phase || !charge) ring(phase ? 11 : 6)
      break
    case 'coraline':
      color = '#86ffb6'
      for (let i = 0; i < 6; i++) circles.push(step(f.target, a + f.turn + i * 1.047, phase ? 158 : 210))
      if (f.turn % 2) circles.push(f.target)
      fan(phase ? 13 : 7, 0.24)
      break
    case 'pelagos':
      color = '#c496ff'
      charge = f.turn % 3 === 0
      for (let i = 0; i < (phase ? 12 : 7); i++) circles.push(step(f.target, i * 2.4 + f.turn, 38 * i))
      for (let i = 0; i < 3; i++)
        for (let j = -1; j <= (phase ? 3 : 1); j++) angles.push(a + i * 2.094 + j * 0.18)
      break
    case 'abyssal':
      color = '#dd76ff'
      if (f.turn % 3 === 0) {
        charge = true
        ring(phase ? 21 : 12)
      } else {
        fan(phase ? 13 : 7, 0.28)
        for (let i = 0; i < 8; i++) circles.push(step(f.target, a + (Math.PI * i) / 4, phase ? 165 : 223))
        if (phase) circles.push(f.target)
      }
      break
    case 'siren':
    case 'necro':
    case 'pixie':
      color = f.kind === 'siren' ? '#5cecff' : '#b2ff72'
      fan(f.kind === 'pixie' ? 2 : 3, 0.31)
      break
    case 'wyvern':
    case 'valkyrie':
    case 'duelist':
    case 'cinder':
      charge = true
      break
    case 'scorpion':
      color = '#ffb342'
      if (f.turn % 3 === 0) {
        charge = true
        if (phase) ring(10)
      } else {
        for (let j = 0; j < (phase ? 5 : 3); j++)
          circles.push(step(f.target, a + ((j % 2 ? 1 : -1) * Math.PI) / 2, Math.ceil(j / 2) * 152))
        if (f.turn % 3 === 2) fan(5, 0.35)
      }
      break
    case 'raven':
      color = '#71ffda'
      if (f.turn % 2) {
        charge = true
        if (phase) fan(7, 0.21)
      } else {
        for (let i = -2; i <= 2; i++)
          circles.push(
            step(f.target, a + Math.PI * 0.25, 152 * i),
            ...(i ? [step(f.target, a - Math.PI * 0.25, i * 152)] : []),
          )
        if (phase) ring(11)
      }
      break
    case 'vixen':
      color = '#fb9eff'
      if (f.turn % 3 === 1) charge = true
      else if (f.turn % 3 === 2) fan(phase ? 9 : 5, 0.24)
      else {
        for (let j = 0; j < 6; j++) circles.push(step(f.target, (j * Math.PI) / 3 + a, 161))
        if (phase) ring(8)
      }
      break
    case 'emperor':
      color = '#ff4167'
      if (f.turn % 3 === 1) {
        ring(phase ? 22 : 14)
        for (let j = 0; j < 8; j++) circles.push(step(f, a + (j * Math.PI) / 4, 246))
      } else if (f.turn % 3 === 2) {
        charge = true
        if (phase) fan(9, 0.28)
      } else {
        circles.push(f.target)
        for (let j = 0; j < 6; j++) circles.push(step(f.target, a + (j * Math.PI) / 3, phase ? 205 : 270))
        fan(phase ? 11 : 7, 0.29)
      }
      break
    case 'bolt':
      fan(1, 0)
      break
    case 'thorn':
      charge = true
      break
    case 'hex':
      color = '#7eff83'
      fan(3, 0.22)
      break
    case 'bull':
      color = '#ff9945'
      if (f.turn % 2) charge = true
      else {
        circles.push(f.target)
        for (let j = 1; j <= (phase ? 3 : 2); j++)
          circles.push(step(f.target, a + Math.PI / 2, 125 * j), step(f.target, a - Math.PI / 2, 125 * j))
      }
      break
    case 'cantor':
      color = '#56ffef'
      if (f.turn % 2) ring(phase ? 16 : 10)
      else {
        fan(phase ? 7 : 3, 0.32)
        circles.push(f.target)
      }
      break
    case 'lion':
      color = '#ffb13a'
      if (f.turn % 3 === 0) charge = true
      else {
        circles.push(pt(f.x, f.y))
        if (phase || f.turn % 3 === 2) fan(phase ? 7 : 4, 0.31)
      }
      break
    case 'briar':
      color = '#9fff84'
      if (f.turn % 2) {
        for (let j = 0; j < 5; j++) circles.push(step(f, a, 80 + j * 114))
      } else fan(phase ? 11 : 7, 0.23)
      if (phase) circles.push(f.target)
      break
    case 'wyrm':
      color = '#e491ff'
      if (f.turn % 3 === 1) {
        ring(phase ? 22 : 15)
        circles.push(f.target)
      } else if (f.turn % 3 === 2) {
        charge = true
        if (phase) ring(10)
      } else {
        fan(phase ? 9 : 6, 0.24)
        for (let j = 0; j < 6; j++) circles.push(step(f.target, (j * Math.PI) / 3, 159))
      }
      break
    case 'serpent':
      color = '#36fbdc'
      if (f.turn % 2) fan(phase ? 7 : 5, 0.23)
      else {
        circles.push(f.target, step(f.target, a + Math.PI / 2, 132), step(f.target, a - Math.PI / 2, 132))
        if (phase) ring(8)
      }
      break
    case 'stag':
      color = '#638cff'
      if (f.turn % 2) charge = true
      else {
        ring(phase ? 14 : 9)
        circles.push(f.target)
      }
      break
    case 'owl':
      color = '#db7dff'
      if (f.turn % 3 === 1) ring(phase ? 18 : 12)
      else if (f.turn % 3 === 2) fan(phase ? 9 : 5, 0.26)
      else {
        circles.push(f.target)
        for (let i = 0; i < 4; i++) circles.push(step(f.target, (Math.PI * i) / 2, 172))
      }
      if (phase && f.turn % 3 !== 0) circles.push(f.target)
      break
    case 'wisp':
      color = '#da78ff'
      fan(3, 0.29)
      break
    case 'lynx':
    case 'sentinel':
      charge = true
      break
    default:
      circles.push(f.kind === 'crab' || f.kind === 'golem' ? pt(f.x, f.y) : f.target)
  }
  return { angles, circles, charge, color }
}
export function segmentDistance(p: Point, a: Point, b: Point) {
  const dx = b.x - a.x,
    dy = b.y - a.y
  const u = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1)))
  return dist(p, pt(a.x + dx * u, a.y + dy * u))
}
export function threatens(f: Enemy, p: Point) {
  if (!isNew(f))
    return f.kind !== 'bat' && !(f.kind === 'king' && f.turn % 3 === 0) && dist(f.target, p) < f.radius
  const { circles, charge } = pattern(f)
  return (charge && segmentDistance(p, f, f.target) < f.radius) || circles.some((q) => dist(p, q) < f.radius)
}
export function tickLands(g: Game, f: Enemy & { kind: NewKind }, dt: number) {
  const data = creatures[f.kind],
    boss = isBoss(f)
  if (fortification(f.kind)) return
  const prey = g.battle?.target(f) ?? g.p
  const d = dist(f, prey)
  if (!f.active && (boss || g.s.wave || d < (f.kind === 'wisp' ? 295 : 225))) f.active = true
  if (!f.active) return
  if (boss && !f.enraged && f.hp <= f.max / 2) {
    f.enraged = true
    g.tell(
      (
        {
          vixen: 'Moonrise · A volley follows the pounce',
          scorpion: 'Molten glass · Leave the stinger’s path',
          raven: 'Black feathers · Dodge across the blade',
          emperor: 'Eternal noon · Break through the sun ring',
          bull: 'Overheat · Get clear of the fault line',
          cantor: 'Undertow · Watch the gaps in the choir',
          lion: 'Last oath · Oran’s axe sprays fire',
          briar: 'Wild growth · Vines seek your feet',
          wyrm: 'Nightfall · Protect the standard',
          serpent: 'High tide · Watch the gaps between waves',
          stag: 'Whiteout · Dodge across the charge',
          owl: 'Eclipse · Keep moving between volleys',
        } as Record<string, string>
      )[f.kind] || data.name + ' · Second phase',
    )
    g.effect('ring', f, pattern(f).color, 0.7, 225)
  }
  if (f.wind > 0) {
    f.wind -= dt
    if (f.wind > 0) return
    const { angles, circles, charge, color } = pattern(f)
    const a = dir(f, f.target)
    if (threatens(f, g.p)) g.damageHero(data.hit, f)
    g.battle?.strike(f, data.hit)
    if (charge) {
      const distance = dist(f, f.target)
      for (let i = 0; i < distance; i += 27) g.effect('dash', step(f, a, i), color, 0.34, 32)
      g.move(f, a, distance)
    }
    for (const angle of angles)
      g.shots.push({ x: f.x, y: f.y, angle, hostile: true, dmg: data.hit, ttl: 3, color })
    for (const q of circles) {
      g.effect('ring', q, color, 0.32, f.radius)
      g.effect('burst', q, color, 0.45, f.radius)
    }
    if (boss) g.shake = 0.1
    f.cool = boss ? (f.enraged ? 0.51 : 0.87) : 1.04
    return
  }
  if (d <= data.range && f.cool <= 0) {
    f.turn++
    f.target = pt(prey.x, prey.y)
    f.windMax = f.wind = boss ? (f.enraged ? 0.62 : 0.87) : 0.58
    f.radius =
      f.kind === 'lion' && f.turn % 3 !== 0
        ? 186
        : f.kind === 'briar'
          ? 70
          : f.kind === 'stag'
            ? 58
            : f.kind === 'golem'
              ? 147
              : f.kind === 'crab'
                ? 116
                : pattern(f).charge
                  ? 47
                  : 92
    if (g.battle?.grand && !boss && f.kind === 'lancer') f.radius = 54
  } else if (d > data.range * 0.65 && f.hurt <= 0) {
    g.move(f, dir(f, prey), data.speed * dt * (f.enraged ? 1.36 : 1))
  }
  for (const other of g.foes)
    if (other !== f && (f.x - other.x) ** 2 + (f.y - other.y) ** 2 < 54 ** 2)
      g.move(f, dir(other, f), dt * 57)
}
