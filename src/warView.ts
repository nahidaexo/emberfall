import { troopPose } from './motion.ts'
import type { View } from './render.ts'
import { standard } from './campaign.ts'
import { clamp, dir, dist, type Point } from './world.ts'
type DrawList = [number, () => void][]
const tau = Math.PI * 2
function warning(v: View, p: Point, r: number, k: number) {
  v.oval(p.x, p.y, r, r, '#e9473272')
  v.oval(p.x, p.y, r * k, r * k, '#f5503277')
  v.oval(p.x, p.y, r, r, '#96152d', 6)
  v.oval(p.x, p.y, r, r, '#ffe889', 2)
}
function bar(v: View, x: number, y: number, size: number, hp: number, color: string) {
  const c = v.c
  c.fillStyle = '#1d1524'
  c.fillRect(x - size / 2 - 2, y - 2, size + 4, 9)
  c.fillStyle = color
  c.fillRect(x - size / 2, y, hp * size, 5)
}
export function field(v: View, draws: DrawList) {
  const b = v.g.battle!
  const { c, g } = v
  const t = v.reduced ? 0 : g.time
  const { id } = b
  if (b.grand) {
    c.fillStyle = id === 'dunes' ? '#60253335' : id === 'pass' ? '#122b4145' : '#1e104535'
    c.fillRect(0, 0, 1536 * v.size, 1024 * v.size)
    for (const p of b.markers) {
      draws.push([320, () => v.sprite(107, p.x, 320, 112)])
      v.light(p.x, 290, 94, '#ff845ba8')
    }
    if (!v.reduced)
      for (let j = 0; j < 63; j++) {
        const x = (j * 173 + t * 28) % 2490,
          y = 1550 - ((t * (25 + (j % 77)) + j * 347) % 1530)
        v.glint(x, y, 2 + (j % 4), id === 'eclipse' ? '#ffaddbcc' : '#fff0a7ae')
      }
  }
  if (id === 'dawn') {
    c.fillStyle = 'rgba(45,22,80,.27)'
    c.fillRect(0, 0, 1536, 1024)
    v.oval(standard.x, standard.y, 118, 70, '#86dfff40')
    v.light(standard.x, standard.y - 38, 128, '#82eeffc3')
    draws.push([
      standard.y,
      () => {
        v.sprite(95, standard.x, standard.y, 113)
        bar(v, standard.x, standard.y - 135, 108, b.bannerHp / b.bannerMax, '#9eefff')
      },
    ])
  }
  if (id === 'vault' || id === 'abbey') {
    for (const x of [180, 1356])
      v.light(x, 238, 186 + Math.sin(4 * t) * 15, id === 'vault' ? '#ff651752' : '#62fff954')
    for (let i = 0; i < 74; i++) {
      const y = 1024 - ((77 * i + t * (13 + (i % 61))) % 1024)
      const x = (83 * i + 16 * Math.sin(t + i) + 16) % 1536
      v.glint(x, y, 2 + Math.sin(3 * t + i), id === 'vault' ? '#ffaf55bb' : '#9afcf7b5')
    }
  }
  if (id === 'abbey' && !b.bossPhase && b.cycle < 1.65) {
    const k = clamp(1 - b.cycle / 1.65, 0, 1)
    c.fillStyle = 'rgba(62,202,255,' + k * 0.19 + ')'
    c.fillRect(0, 0, 1536, 1024)
    v.oval(768, 510, 920 * (1 - k), 720 * (1 - k), '#7dfffaab', 5)
    v.text(
      g.p.x,
      g.p.y - 105,
      b.posts.some((p) => dist(g.p, p) < 104) ? 'Sheltered' : 'Flood · Reach a bell!',
      '#a9f7ff',
      18,
    )
  }
  for (const h of b.hazards) warning(v, h, h.r, 1 - h.t / 1.36)
  if (b.siege && g.has('won-vault')) {
    const kick = v.reduced ? 0 : Math.max(0, b.artillery - 2.9) * 28
    draws.push([b.engine.y, () => v.sprite(83, b.engine.x, b.engine.y + kick, 113)])
  }
  if (b.order === 2) v.oval(b.anchor.x, b.anchor.y, 182, 140, '#c9f7ff94', 3)
  for (const p of b.posts) {
    const captured = p.progress >= 1
    const tint = captured ? '#71ffe4' : '#ffdf77'
    v.oval(p.x, p.y, 104, 104, tint + '27')
    v.oval(p.x, p.y, 104, 104, '#3823449e', 6)
    v.oval(p.x, p.y, 104, 104, tint, 2)
    if (p.progress > 0 && !captured) {
      c.beginPath()
      c.arc(p.x, p.y, 100, -Math.PI / 2, tau * p.progress - Math.PI / 2)
      c.lineWidth = 9
      c.strokeStyle = '#86ffe2'
      c.stroke()
    }
    if (captured) {
      draws.push([p.y, () => v.sprite(95, p.x, p.y, 91)])
      v.light(p.x, p.y - 15, 117, '#52ffda74')
    }
  }
  for (const shot of b.flights) if (shot.kind === 'fire') warning(v, shot.to, 112, shot.t / shot.life)
  for (const u of b.armyAlive)
    if (v.inFrame(u))
      draws.push([
        u.y,
        () => {
          const face = Math.cos(u.face) < 0
          const arc = v.reduced ? 0 : Math.sin(Math.PI * clamp(u.swing / 0.32, 0, 1))
          const hop = v.reduced || !u.moving ? 0 : Math.abs(Math.sin(t * 11 + u.slot)) * 5
          const h = u.kind === 'guard' ? 66 : 60
          if (b.rallyTime > 0) v.light(u.x, u.y - 30, 62, '#fbe4799c')
          v.oval(u.x, u.y, 23, 8, '#86eeffdd', 2)
          if (u.kind === 'medic' || v.reduced)
            v.sprite(
              u.kind === 'guard' ? 80 : u.kind === 'bow' ? 81 : 82,
              u.x + arc * 12 * Math.cos(u.face),
              u.y - hop + arc * 8 * Math.sin(u.face),
              h,
              face,
            )
          else {
            v.oval(u.x, u.y - 3, 23, 7, '#150f204d')
            const pose =
              u.swing > 0
                ? 3
                : !u.moving && u.cool >= 0 && u.cool < 0.23
                  ? 2
                  : u.moving
                    ? Math.floor(t * 6 + u.slot) % 2
                    : 0
            troopPose(
              v,
              u.kind === 'guard' ? 22 : 23,
              pose,
              u.x + arc * 10 * Math.cos(u.face),
              u.y - hop,
              h,
              face,
            )
          }
          if (!b.grand || u.hp < u.max) bar(v, u.x, u.y - h - 12 - hop, 42, u.hp / u.max, '#64e9ff')
        },
      ])
}
export function flights(v: View) {
  const { c, g } = v
  for (const f of g.battle!.flights) {
    const k = clamp(f.t / f.life, 0, 1)
    const rock = f.kind === 'fire' || f.kind === 'stone'
    const end = f.target ?? f.to
    const x = f.from.x + (end.x - f.from.x) * k
    const y = f.from.y + (end.y - f.from.y) * k - 31
    if (rock) v.oval(x, y + 31, 16, 8, '#22131b72')
    c.save()
    c.translate(x, y - 4 * k * (1 - k) * (rock ? 223 : 36))
    c.rotate(dir(f.from, end))
    if (rock) {
      v.light(0, 0, 51, '#ff8613cf')
      v.oval(-9, 0, 27, 13, '#ff630a')
      v.oval(0, 0, 13, 13, '#fff4bc')
      v.oval(2, 0, 9, 9, '#522f24')
    } else if (f.kind === 'heal') {
      v.light(0, 0, 38, '#5bffcb')
      v.glint(0, 0, 9)
    } else {
      c.fillStyle = '#2e4c59'
      c.fillRect(-19, -3, 35, 6)
      c.fillStyle = '#c5feff'
      c.fillRect(-19, -1, 36, 3)
    }
    c.restore()
  }
}
