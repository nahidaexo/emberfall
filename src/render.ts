import { ferryman } from './ferryman.ts'
import { isPort } from './ports.ts'
import { seascape } from './ocean.ts'
import { asset } from './assets.ts'
import { type Point, clamp, pt, dist, step, dir, buildings } from './world.ts'
import { Game, beasts, type Enemy } from './game.ts'

import { scale, type District } from './world.ts'
import { isBoss, isNew, pattern } from './encounters.ts'
import { scenery, weather } from './atmosphere.ts'
import { pitched, theater } from './campaign.ts'
import { highField } from './host.ts'
import { actorPose, animationSheets, legion, envoys, heroAction } from './motion.ts'
import { field, flights } from './warView.ts'
const stride = [
  [49, 18, 340, 399],
  [495, 22, 329, 390],
  [931, 21, 358, 389],
  [1398, 18, 315, 398],
  [77, 458, 260, 406],
  [525, 459, 263, 406],
  [976, 460, 255, 404],
  [1417, 457, 260, 403],
]
const monsters = [
  [9, 85, 395, 303],
  [414, 24, 368, 367],
  [820, 0, 434, 394],
  [0, 444, 401, 360],
  [400, 440, 424, 373],
  [830, 403, 424, 415],
  [0, 882, 373, 372],
  [374, 818, 366, 430],
  [744, 818, 510, 436],
]
const kingdom = [
  [29, 18, 379, 375],
  [434, 48, 386, 348],
  [857, 59, 375, 323],
  [30, 472, 368, 319],
  [446, 462, 369, 332],
  [856, 412, 365, 404],
  [41, 848, 344, 366],
  [499, 828, 244, 405],
  [828, 842, 420, 375],
]
const people = [
  [49, 10, 264, 377],
  [373, 10, 336, 378],
  [741, 4, 296, 389],
  [1116, 0, 271, 396],
  [27, 411, 318, 275],
  [395, 395, 288, 301],
  [769, 396, 270, 297],
  [1096, 428, 313, 244],
  [50, 744, 247, 321],
  [342, 741, 374, 328],
  [768, 719, 254, 357],
  [1111, 700, 279, 380],
]
const actors = [
  [45, 18, 236, 328],
  [387, 32, 299, 311],
  [783, 24, 235, 324],
  [1161, 17, 196, 338],
  [40, 381, 287, 322],
  [411, 366, 257, 337],
  [764, 439, 226, 264],
  [1120, 364, 283, 341],
  [21, 768, 319, 295],
  [382, 737, 287, 324],
  [707, 800, 374, 195],
  [1079, 723, 356, 346],
]
const props = [
  [22, 28, 410, 412],
  [443, 45, 414, 392],
  [910, 0, 267, 440],
  [27, 499, 381, 281],
  [429, 496, 396, 297],
  [861, 472, 370, 324],
  [33, 822, 357, 386],
  [458, 906, 338, 275],
  [923, 833, 277, 383],
]
import {
  newArt,
  ground,
  landscape,
  pose,
  newEnemy,
  hero,
  battlefield,
  volleys,
  atmosphere,
} from './ageView.ts'
const sheets = {
  ...newArt,
  ...animationSheets,
  redwall: new Image(),
  reach: new Image(),
  grove: new Image(),
  mere: new Image(),
  rowan: new Image(),
  envoys: new Image(),
  ivywall: new Image(),
  vault: new Image(),
  abbey: new Image(),
  legion: new Image(),
  town: new Image(),
  coast: new Image(),
  frost: new Image(),
  sky: new Image(),
  kingdom: new Image(),
  people: new Image(),
  monsters: new Image(),
  stride: new Image(),
  camp: new Image(),
  woods: new Image(),
  citadel: new Image(),
  valdoria: new Image(),
  drakenshold: new Image(),
  frostgard: new Image(),
  sylvaris: new Image(),
  ashenmoor: new Image(),
  stormhaven: new Image(),
  actors: new Image(),
  icons: new Image(),
  props: new Image(),
}
export async function loadArt(progress?: (fraction: number) => void) {
  const images = Object.entries(sheets)
  let ready = 0
  await Promise.all(
    images.map(async ([name, img]) => {
      img.src = asset('/art/' + name + '.webp')
      await img.decode()
      progress?.(++ready / images.length)
    }),
  )
}
const tau = 2 * Math.PI
const gold = '#ffdb64'
export class View {
  canvas: HTMLCanvasElement
  c: CanvasRenderingContext2D
  g: Game
  zoom = 1
  vw = 0
  vh = 0
  left = 0
  top = 0
  cursor?: Point
  reduced = false
  constructor(g: Game, canvas: HTMLCanvasElement) {
    this.g = g
    this.canvas = canvas
    this.c = canvas.getContext('2d', { alpha: false })!
  }
  point(x: number, y: number) {
    return pt(x / this.zoom + this.left, y / this.zoom + this.top)
  }
  get size() {
    if (this.g.grand) return this.g.grand.dungeon ? 1 : 2.1
    return this.g.battle?.grand ? highField : this.g.battle ? 1 : scale[this.g.s.zone]
  }
  get ground() {
    const active = this.g.s.war.active
    if (this.g.grand)
      return ['landing', 'field'].includes(this.g.grand.run.mode)
        ? (landscape(this.g.grand.run.zone) ?? sheets.stormhaven)
        : ground(this.g.grand)

    if (!active && landscape(this.g.s.zone)) return landscape(this.g.s.zone)!
    if (pitched(active)) return sheets[theater[active]]
    if (active && active !== 'dawn') return sheets[active]
    if (isPort(this.g.s.zone)) return landscape(this.g.s.zone)!
    return sheets[this.g.s.zone]
  }
  camera() {
    const { p } = this.g,
      w = innerWidth,
      h = innerHeight
    const ratio = Math.min(2, window.devicePixelRatio || 1)
    if (this.canvas.width !== Math.floor(w * ratio) || this.canvas.height !== Math.floor(h * ratio)) {
      this.canvas.width = w * ratio
      this.canvas.height = h * ratio
    }
    this.zoom = Math.max(w / 1490, h / 1010, Math.min(w / 1310, h / 778), 0.67)
    if (this.g.battle?.grand) this.zoom = Math.max(w / 2510, h / 1680, Math.min(w / 2180, h / 1320), 0.51)
    if (this.g.grand && !this.g.grand.dungeon) {
      this.zoom = this.g.grand.zoom
        ? this.g.grand.naval && w < h
          ? Math.max(w / 1850, h / 3250)
          : Math.max(w / 3225, h / 2150)
        : Math.max(w / 3110, h / 2090, Math.min(w / 1940, h / 1190), this.g.grand.naval ? 0.42 : 0.55)
    }
    this.vw = w / this.zoom
    this.vh = h / this.zoom
    const focus = this.g.grand?.dungeon ? this.g.foes.find(isBoss) : undefined
    const centerY = focus ? Math.min(p.y, (p.y + focus.y - 70) / 2) : p.y
    const shake = this.reduced || this.g.shake <= 0 ? 0 : 4
    this.left = clamp(
      p.x - this.vw * 0.5 + shake * Math.sin(this.g.time * 100),
      0,
      1536 * this.size - this.vw,
    )
    this.top = clamp(
      centerY - this.vh * 0.55 + shake * Math.cos(this.g.time * 133),
      0,
      1024 * this.size - this.vh,
    )
    if (this.g.grand?.naval && this.vh > 2150) this.top = (2150 - this.vh) / 2
    const k = this.zoom * ratio
    this.c.setTransform(k, 0, 0, k, -this.left * k, -this.top * k)
    this.c.imageSmoothingEnabled = true
    this.c.imageSmoothingQuality = 'low'
  }
  oval(x: number, y: number, r: number, ry: number, col: string, line = 0) {
    const c = this.c
    c.beginPath()
    c.ellipse(x, y, r, ry, 0, 0, tau)
    if (line) {
      c.lineWidth = line
      c.strokeStyle = col
      c.stroke()
    } else {
      c.fillStyle = col
      c.fill()
    }
  }
  light(x: number, y: number, r: number, col: string) {
    const c = this.c,
      gr = c.createRadialGradient(x, y, 0, x, y, r)
    gr.addColorStop(0, col)
    // Preserve the hue at zero opacity so the gradient has no dark edge.
    gr.addColorStop(1, col.slice(0, 7) + '00')
    c.fillStyle = gr
    c.fillRect(x - r, y - r, r * 2, r * 2)
  }
  text(x: number, y: number, t: string, color = '#fff5d1', size = 16) {
    const c = this.c
    c.font = `700 ${size}px "Pixelify Sans",sans-serif`
    c.textBaseline = 'middle'
    c.textAlign = 'center'
    c.lineJoin = 'round'
    c.lineWidth = 4
    c.strokeStyle = '#201b20'
    c.strokeText(t, x, y)
    c.fillStyle = color
    c.fillText(t, x, y)
  }
  sprite(n: number, x: number, y: number, h: number, flip = false, shadow = true) {
    if (n === 140) {
      pose(this, 'armada', 3, x, y + (this.reduced ? 0 : Math.sin(this.g.time * 3) * 4), h)
      return
    }
    if (n === 136) {
      this.sprite(43, x, y, h)
      pose(this, 'riders', 8, x + 35, y + 9, 66, true)
      return
    }
    if (n >= 120) {
      if (shadow) this.oval(x, y, h * 0.39, Math.min(16, h * 0.12), '#110f2280')
      pose(this, 'royals', n - 120, x, y, h, flip)
      return
    }
    const [source, frames, idx] =
      n >= 100
        ? ([sheets.envoys, envoys, n - 100] as const)
        : n >= 80
          ? ([sheets.legion, legion, n - 80] as const)
          : n >= 70
            ? ([sheets.stride, stride, n - 70] as const)
            : n >= 50
              ? ([sheets.people, people, n - 50] as const)
              : n >= 40
                ? ([sheets.kingdom, kingdom, n - 40] as const)
                : n >= 30
                  ? ([sheets.monsters, monsters, n - 30] as const)
                  : n >= 10
                    ? ([sheets.actors, actors, n - 10] as const)
                    : ([sheets.props, props, n] as const)
    const [sx, sy, sw, sh] = frames[idx]
    const c = this.c,
      w = (h * sw) / sh
    if (shadow) this.oval(x, y - 3, w * 0.47, Math.min(14, w * 0.14), '#110f2290')
    c.save()
    c.translate(x, y)
    if (flip) c.scale(-1, 1)
    c.drawImage(source, sx, sy, sw, sh, -w / 2, -h, w, h)
    c.restore()
  }
  glint(x: number, y: number, r: number, color = '#ffefa1') {
    const c = this.c
    c.fillStyle = color
    c.fillRect(x - r, y - 1, 2 * r, 2)
    c.fillRect(x - 1, y - 1.4 * r, 2, 2.8 * r)
    c.fillRect(x - 2, y - 2, 4, 4)
  }
  marker(x: number, y: number, bang = false) {
    const c = this.c
    y += this.reduced ? 0 : Math.sin(this.g.time * 3.2) * 3
    this.light(x, y, 34, '#ffb52888')
    if (bang) {
      c.save()
      c.shadowColor = '#ffa811'
      c.shadowBlur = 6
      this.text(x, y, '!', '#ffdc40', 40)
      c.restore()
      return
    }
    c.save()
    c.translate(x, y)
    c.rotate(Math.PI / 4)
    c.fillStyle = '#412525'
    c.fillRect(-10, -10, 20, 20)
    c.strokeStyle = gold
    c.lineWidth = 3
    c.strokeRect(-8, -8, 16, 16)
    c.fillStyle = '#fff6b2'
    c.fillRect(-3, -3, 6, 6)
    c.restore()
  }
  player() {
    const { p, moving, face, weapon, invul, time: t, dash } = this.g,
      c = this.c
    const left = Math.cos(face) < 0,
      north = Math.sin(face) < -0.75,
      pace = Math.sin((this.g.stride * Math.PI) / 34)
    const cycle = Math.floor(this.g.stride / 17) % 4
    const frame = dash > 0 ? 70 : moving ? (north ? 13 : (Math.sin(face) > 0.77 ? 74 : 70) + cycle) : 10
    const hop = this.reduced ? 0 : moving ? Math.abs(pace) * 5 : Math.sin(t * 3) * 1.3
    const x = p.x,
      y = p.y
    if (this.g.battle?.grand || this.g.grand?.army) {
      this.light(x, y - 29, 88, '#ffdf836f')
      this.oval(x, y - 3, 46, 19, '#38202c', 7)
      this.oval(x, y - 3, 46, 19, '#fff6a0', 4)
      c.save()
      c.translate(x, y - 113 + (this.reduced ? 0 : 4 * Math.sin(t * 5)))
      c.beginPath()
      c.moveTo(-14, -10)
      c.lineTo(0, 4)
      c.lineTo(14, -10)
      c.lineWidth = 10
      c.strokeStyle = '#422225'
      c.stroke()
      c.lineWidth = 6
      c.strokeStyle = '#ffee81'
      c.stroke()
      c.restore()
    }
    if (!this.reduced && dash > 0 && !this.g.mounted) {
      const a = this.g.dashAngle
      const range = Math.min(98, Math.max(0, 0.17 - dash) * 780)
      c.save()
      for (let j = 3; j >= 1; j--) {
        const dx = x - (Math.cos(a) * range * j) / 3,
          dy = y - (Math.sin(a) * range * j) / 3
        c.globalAlpha = 0.38 - j * 0.09
        this.sprite(70, dx, dy - 3, 81, Math.cos(a) < 0, false)
        c.globalAlpha = 0.9 - j * 0.17
        this.glint(dx + Math.sin(a) * j * 5, dy - 12 - j * 8, j + 2, '#8cfaff')
      }
      c.restore()
    }
    if (this.g.parryTime > 0) {
      this.oval(x, y - 37, 53, 55, '#63eefe55')
      this.oval(x, y - 37, 53, 55, '#b7fbff', 4)
      this.glint(x + 35, y - 76, 12)
      if (!this.reduced) {
        const a = (0.34 - this.g.parryTime) * 11
        c.save()
        c.strokeStyle = '#ddffff'
        c.lineWidth = 3
        for (let i = 0; i < 3; i++) {
          const angle = a + (i * tau) / 3
          c.beginPath()
          c.arc(x, y - 37, 60, angle - 0.95, angle)
          c.stroke()
          this.glint(x + 60 * Math.cos(angle), y - 37 + 60 * Math.sin(angle), 6, '#d9ffff')
        }
        c.restore()
      }
    }
    if (this.g.counter > 0) {
      this.light(x, y - 34, 72, '#5fffee8f')
      this.oval(x, y - 3, 39, 14, '#a0fffc', 3)
    }
    this.oval(x, y - 3, 32, 11, '#21132270')
    this.oval(x, y - 3, 34, 11, '#ffe59cb0', 2)
    if (hero(this, left, frame, hop)) return
    if (heroAction(this, sheets.rowan, north)) return
    c.save()
    if ((invul > 0 && this.g.flash > 0 && Math.sin(t * 40) > 0.4) || dash > 0) c.globalAlpha = 0.57
    const offset = (left ? -1 : 1) * (frame === 10 || frame >= 74 ? 6 : frame >= 70 ? 10 : 0)
    this.sprite(frame, x - offset, y - hop, 81, left, false)
    if (!moving && dash <= 0) {
      c.save()
      c.translate(x + (left ? -19 : 19), y - 25 - hop)
      c.scale(left ? -1 : 1, 1)
      const swing = this.g.effects.find((e) => e.kind === 'arc' && e.color === '#fff0a1')
      const start = left ? Math.PI - face : face
      c.rotate(
        swing
          ? start + 0.78 + (swing.t / swing.life - 0.5) * 2.5
          : weapon === 2 && this.g.attackCd > 0
            ? start + 0.8
            : -0.19,
      )
      c.drawImage(sheets.icons, weapon * 313, 29, 311, 310, -10, -37, 46, 46)
      c.restore()
    }
    c.restore()
  }
  danger(f: Enemy) {
    const c = this.c
    if (f.wind <= 0) return
    const progress = 1 - f.wind / f.windMax
    if (this.g.battle?.grand && !isBoss(f) && dist(f.target, this.g.p) > 192 && dist(f, this.g.p) > 285)
      return
    if (isNew(f)) {
      const { charge, angles, circles, color } = pattern(f)
      c.save()
      for (const a of angles) {
        const end = step(f, a, 500)
        c.beginPath()
        c.moveTo(f.x, f.y)
        c.lineTo(end.x, end.y)
        c.strokeStyle = '#582040a6'
        c.lineWidth = 7
        c.stroke()
        c.lineWidth = 2 + 3 * progress
        c.strokeStyle = color
        c.stroke()
      }
      if (charge) {
        c.beginPath()
        c.moveTo(f.x, f.y)
        c.lineTo(f.target.x, f.target.y)
        c.lineCap = 'round'
        c.strokeStyle = '#ef304958'
        c.lineWidth = f.radius * 2
        c.stroke()
        c.lineWidth = 6
        c.strokeStyle = '#930c22'
        c.stroke()
        c.lineWidth = 3
        c.strokeStyle = '#ffdc98'
        c.stroke()
      }
      for (const { x, y } of circles) {
        this.oval(x, y, f.radius, f.radius, '#d9234f6b')
        this.oval(x, y, f.radius * progress, f.radius * progress, '#fd422e75')
        this.oval(x, y, f.radius, f.radius, '#851535', 6)
        this.oval(x, y, f.radius, f.radius, color, 3)
      }
      c.restore()
      return
    }
    if (f.kind === 'bat' || (f.kind === 'king' && f.turn % 3 === 0)) {
      const count = f.kind === 'bat' ? 1 : f.enraged ? 12 : 7
      for (let j = 0; j < count; j++) {
        const to = step(f, dir(f, f.target) + (tau * j) / count, 352)
        c.beginPath()
        c.moveTo(f.x, f.y)
        c.lineTo(to.x, to.y)
        c.strokeStyle = '#ff7053bb'
        c.lineWidth = 3 + progress * 4
        c.stroke()
      }
    } else {
      const { x, y } = f.target,
        r = f.radius
      this.oval(x, y, r, r, '#e63d2440')
      this.oval(x, y, r * progress, r * progress, '#fd592960')
      this.oval(x, y, r, r, '#ff8b63', 3)
    }
  }
  monster(f: Enemy) {
    const { time: t } = this.g,
      info = beasts[f.kind],
      c = this.c
    const mass = this.g.battle?.grand && !isBoss(f)
    const height = info.h * (mass ? 0.87 : 1)
    const hop = this.reduced
      ? 0
      : ['bat', 'wisp', 'owl', 'cantor', 'wyrm'].includes(f.kind)
        ? 20 + Math.sin(t * 6) * 8
        : f.active
          ? Math.abs(Math.sin((f.stride * Math.PI) / 18)) * 4
          : 0
    if (isNew(f) && isBoss(f)) {
      const color = pattern(f).color
      const clock = this.reduced ? 0 : t * (f.enraged ? 1.8 : 1)
      const radius = info.h * 0.63
      this.light(f.x, f.y - 60, radius * 1.5, color + (f.enraged ? 'cf' : '66'))
      // Keep the orbit low enough to leave attack warnings legible.
      for (let i = 0; i < 12; i++) {
        const a = clock * 1.6 + (i * tau) / 12
        const x = f.x + Math.cos(a) * radius
        const y = f.y + Math.sin(a) * radius * 0.28
        if (f.kind === 'serpent') this.oval(x, y, 12, 4, color + 'b0', 2)
        else this.glint(x, y - (f.kind === 'owl' ? 58 : 0), 3 + (i % 3), color)
      }
    } else if (f.enraged) this.light(f.x, f.y - 43, 120, '#ff360497')
    this.oval(f.x, f.y - 3, info.h * 0.41, Math.min(17, info.h * 0.156), '#160f255c')
    if (f.kind === 'gatehouse' || f.kind === 'mold') {
      this.sprite(info.art, f.x, f.y, info.h, false, false)
      if (f.kind === 'gatehouse' && !this.g.battle?.captured) this.light(f.x, f.y - 85, 125, '#61bfffb0')
      if (f.hp < f.max * 0.6) this.light(f.x, f.y - 20, 80, '#ff6b27ab')
    } else if (!newEnemy(this, f, height)) actorPose(this, f, info.art, height, hop)
    if (mass && f.hp === f.max) return
    if (isBoss(f)) {
      if (this.g.shielded) {
        this.oval(f.x, f.y - 65, 84, 84, '#af86ff3b')
        this.oval(f.x, f.y - 65, 84, 84, '#d7a0ff', 3)
      }
      return
    }
    const w = f.kind === 'gatehouse' ? 152 : mass ? 40 : 58,
      y = f.y - height - 14 - hop
    c.fillStyle = '#281521'
    c.fillRect(f.x - w / 2 - 2, y - 2, w + 4, 10)
    c.fillStyle = '#ef5443'
    c.fillRect(f.x - w / 2, y, (w * f.hp) / f.max, 6)
  }
  // Pool light around real landmarks, and keep the combat warnings above it.
  daylight(night: number) {
    const { g, c, left, top, vw, vh } = this
    const t = this.reduced ? 0 : g.time
    const z = g.s.zone
    if (g.grand || g.battle || z === 'citadel') return
    const lowSun = Math.max(0, 1 - Math.abs(Math.abs(g.hour - 12) - 5) / 2.6)
    const woods = z === 'camp' || z === 'woods' || z === 'grove' || z === 'sylvaris'
    c.save()
    if (night > 0) {
      c.globalAlpha = night
      for (const m of g.markers) {
        if (!this.inFrame(m, 260)) continue
        if (m.kind === 'pier' || m.kind === 'fire') {
          const flicker = 9 * Math.sin(t * 5 + m.x) + 4 * Math.cos(t * 11)
          this.light(m.x, m.y - 26, 190 + flicker, '#ffac4988')
          this.light(m.x, m.y - 31, 65 + flicker, '#ffda7a70')
        } else if (m.kind === 'vaultDoor') this.light(m.x, m.y - 51, 173, '#83b7ff72')
      }
    }
    if (night < 1 && (woods || lowSun > 0)) {
      c.globalAlpha = (1 - night) * (woods ? 0.62 + 0.38 * lowSun : lowSun)
      const sunrise = g.hour < 12
      const source = left + (sunrise ? 0 : vw)
      const light = c.createLinearGradient(source, top, left + vw * 0.5, top + vh)
      light.addColorStop(0, lowSun > 0.4 ? '#ffaf5362' : '#fff3af4c')
      light.addColorStop(0.74, '#ffe59700')
      c.fillStyle = light
      c.fillRect(left, top, vw, vh)
      if (woods) {
        // Anchor the gaps in the canopy to world coordinates as the camera pans.
        const shift = (sunrise ? 1 : -1) * 0.44
        const y = top + vh
        const rays = c.createLinearGradient(0, top, 0, y)
        rays.addColorStop(0, '#fff8bd30')
        rays.addColorStop(0.84, '#ffee9900')
        c.fillStyle = rays
        for (let j = 0; j < 10; j++) {
          const x = j * 294 - 426 + 85 * Math.cos(j * 7) + 17 * Math.sin(t * 0.32 + j)
          const w = 18 + (j * 57) % 106
          c.beginPath()
          c.moveTo(x + top * shift, top)
          c.lineTo(x + top * shift + w, top)
          c.lineTo(x + y * shift + w * 1.6, y)
          c.lineTo(x + y * shift, y)
          c.closePath()
          c.fill()
        }
      }
    }
    c.restore()
  }
  ambient() {
    const g = this.g,
      c = this.c,
      t = this.reduced ? 0 : g.time,
      z = g.s.zone
    if (z === 'camp') {
      c.save()
      c.globalCompositeOperation = 'lighter'
      this.light(486, 498, 86 + 6 * Math.sin(9 * t), '#ff75075a')
      if (g.has('south') && g.has('eastSeal')) this.light(740, 143, 89, '#60ffe5a4')
      for (let i = 0; i < 26; i++) {
        const phase = (i * 0.383 + t * 0.67) % 1
        c.fillStyle = i % 3 === 0 ? '#f64319' : '#ffb03c'
        c.globalAlpha = (1 - phase) * 0.88
        c.fillRect(484 + 17 * Math.sin(i * 343 + phase * 5), 514 - phase * 76, 3, 4)
      }
      for (let i = 0; i < 95; i++) {
        const y = ((i * 191 + 29 * t) % 900) + 69
        if (y > 409 && y < 603) continue
        const x = 1232 + Math.max(0, 295 - y) * 0.78 + 64 * Math.sin(i * 742)
        c.globalAlpha = 0.7 * Math.max(0, Math.sin(i * 17 + t * 4))
        c.fillStyle = '#d6fdff'
        c.fillRect(x, y, 4 + (i % 13), 2)
      }
      c.restore()
    }
    c.save()
    for (let i = 0; i < 79; i++) {
      const x = (i * 707.13 + t * 9 + 15 * Math.sin(i + t)) % 1536
      const y = (i * 376.3 + t * (z === 'citadel' ? -20 : 6) + 8192 + 9 * Math.sin(x)) % 1024
      c.globalAlpha = 0.42 + 0.39 * Math.sin(i * 73 + t * 1.7)
      c.fillStyle = z === 'citadel' ? '#ff832d' : '#ffef90'
      if (z !== 'camp' || i % 5 === 0) this.light(x, y, 13, z === 'woods' ? '#9bffd9ce' : '#ffcc519c')
      c.fillStyle = z === 'citadel' ? '#ff9438' : '#fffcac'
      c.fillRect(x, y, 3 + (i % 3), 3)
      if (z === 'camp' && i % 9 === 0) {
        c.globalAlpha = 0.9
        c.fillStyle = i % 2 ? '#f7943f' : '#fff8e1'
        const k = 2 + Math.abs(Math.sin(t * 12 + i)) * 4
        c.fillRect(x - k, y - 4, k, 6)
        c.fillRect(x + 2, y - 4, k, 6)
      }
    }
    c.restore()
  }
  fx() {
    const { g, c } = this
    for (const s of g.shots) {
      if (!this.inFrame(s)) continue
      c.save()
      c.translate(s.x, s.y - 25)
      c.rotate(s.angle)
      if (s.hostile) {
        if (!this.reduced && (!g.battle?.grand || s.color !== '#ff8050')) {
          for (let j = 1; j <= 5; j++) {
            c.globalAlpha = 0.63 - j * 0.1
            this.oval(-j * 10, Math.sin(g.time * 22 - j) * 3, 10 - j, 7 - j, s.color || '#ff9946')
          }
          c.globalAlpha = 1
        }
        this.light(0, 0, 39, s.color || '#ff4018')
        this.oval(-8, 0, 20, 8, (s.color || '#ff431a') + '88')
        this.oval(0, 0, 12, 10, s.color || '#fc5427')
        this.oval(0, 0, 8, 6, '#ffe1a4')
      } else {
        if (!this.reduced) {
          const fade = c.createLinearGradient(-78, 0, 0, 0)
          fade.addColorStop(0, '#fff7d300')
          fade.addColorStop(1, s.color ?? '#fdec86')
          c.fillStyle = fade
          c.fillRect(-78, -2, 78, 4)
        }
        c.fillStyle = '#713c17'
        c.fillRect(-21, -3, 40, 6)
        c.fillStyle = '#fff9c1'
        c.fillRect(-20, -2, 38, 3)
        c.rotate(Math.PI / 4)
        c.fillRect(7, -16, 9, 9)
      }
      c.restore()
    }
    for (const e of g.effects) {
      if (!this.inFrame(e, e.r + 155)) continue
      const k = e.t / e.life,
        r = e.r,
        x = e.x,
        y = e.y - 20
      c.save()
      c.globalAlpha = Math.min(1, (1 - k) * 1.8)
      if (e.kind === 'text') this.text(x, y - 64 - k * 42, e.label, e.color, 23)
      if (e.kind === 'burst' && !this.reduced)
        for (let i = 0; i < (g.battle?.grand && r < 80 ? 6 : 20); i++) {
          const a = i * 2.33,
            d = Math.sqrt(k) * r * (1 - 0.15 * (i % 4))
          c.fillStyle = e.color
          c.fillRect(x + Math.cos(a) * d, y + Math.sin(a) * d + k * k * 23, 5, 5)
        }
      if (e.kind === 'ring' || e.kind === 'dash') {
        this.oval(x, e.y, r * k, r * k, e.color, 5 * (1 - k))
        this.light(x, y, r, e.color + '47')
      }
      if (e.kind === 'arc') {
        c.translate(x, y - 7)
        c.rotate(e.angle + 2 * (k - 0.5))
        if (!this.reduced && r >= 100) {
          this.oval(r * 0.77, 0, 38, 19, e.color + '44')
          for (let j = 0; j < 9; j++) {
            const a = -1.7 + j * 0.34
            const d = r * (0.85 + 0.21 * k + 0.08 * Math.sin(j * 5))
            this.glint(Math.cos(a) * d, Math.sin(a) * d * 0.82, 5 * (1 - k), e.color)
          }
          c.beginPath()
          c.arc(0, 0, r + 6, -1.57, 0.92)
          c.strokeStyle = e.color + 'aa'
          c.lineWidth = 3
          c.stroke()
        }
        c.scale(1, 0.83)
        c.fillStyle = e.color
        c.beginPath()
        c.arc(0, 0, r, -1.5, 1.35)
        c.arc(-12, 0, r - 3, 1.35, -1.5, true)
        c.fill()
      }
      c.restore()
    }
  }
  inFrame(p: Point, m = 250) {
    return (
      p.x > this.left - m &&
      p.y > this.top - m &&
      p.x < this.left + this.vw + m &&
      p.y < this.top + this.vh + m
    )
  }
  draw() {
    this.camera()
    const { g, c } = this,
      { zone } = g.s,
      t = this.reduced ? 0 : g.time
    const size = this.size
    if (g.grand?.naval && this.vh > 2150) {
      c.fillStyle = '#061829'
      c.fillRect(this.left, this.top, this.vw, this.vh)
    }
    c.drawImage(this.ground, 0, 0, 1536 * size, 1024 * size)
    if (g.grand?.naval) return seascape(this, g.grand.naval)
    const night = clamp((Math.abs(g.hour - 12) - 5) / 2, 0, 1)
    if (!g.grand && !g.battle && night > 0 && zone !== 'citadel') {
      c.fillStyle = `rgba(10,14,67,${night * (zone === 'camp' || zone === 'town' ? 0.55 : 0.29)})`
      c.fillRect(0, 0, 1536 * size, 1024 * size)
      this.light(g.p.x, g.p.y, 200, '#ffe49346')
      if (zone === 'camp') this.light(486, 495, 281, '#ff911690')
    }
    this.daylight(night)
    if (g.path.length && !g.intent) {
      const { x, y } = g.path[g.path.length - 1]
      this.oval(x, y, 18, 9, '#fff3bd', 2)
      this.oval(x, y, 4, 3, '#fff3bd')
    }
    for (const f of g.foes) if (this.inFrame(f, 600)) this.danger(f)
    const draws: [number, () => void][] = [
      // Keep Rowan visible in dense formations and behind tall siege engines.
      [g.grand?.army ? Infinity : g.p.y + (g.battle?.grand ? 36 : 0), () => this.player()],
    ]
    if (g.grand) battlefield(this, draws)
    else if (g.battle) field(this, draws)
    else {
      scenery(this, draws)
      atmosphere(this, draws)
    }
    if (!this.reduced)
      for (const e of g.effects) {
        if (e.kind === 'dash' && e.r === 20) {
          c.globalAlpha = 0.15 * (1 - e.t / e.life)
          this.sprite(70, e.x, e.y, 81, Math.cos(g.dashAngle) < 0, false)
          c.globalAlpha = 1
        } else if (e.kind === 'step') {
          c.globalAlpha = (1 - e.t / e.life) * 0.36
          this.oval(e.x, e.y, 4 + e.t * 3, 2 + e.t * 2, e.color)
          c.globalAlpha = 1
        }
      }
    const target = g.objective[2],
      markers = g.markers
    if (g.has('pip'))
      draws.push([
        g.pet.y,
        () => this.sprite(16, g.pet.x, g.pet.y + Math.sin(t * 5) * 2, 43, g.pet.x > g.p.x),
      ])
    for (const f of g.foes) if (this.inFrame(f)) draws.push([f.y, () => this.monster(f)])
    for (const m of markers)
      if (this.inFrame(m))
        draws.push([
          m.y,
          () => {
            const { x, y, height: h, sprite: n } = m
            const over =
              this.cursor &&
              Math.abs(this.cursor.x - x) < Math.max(40, h * 0.46) &&
              this.cursor.y > y - h - 15 &&
              this.cursor.y < y + 17
            if (m.kind === 'finn') {
              this.oval(x,y,28,8,'#110f2280')
              ferryman(c,x,y,t)
              this.text(x,y+14,'Finn','#ffdf90',16)
            }
            if (n >= 0) {
              if (
                (buildings.some((b) => b === m.kind) || m.kind === 'site') &&
                g.p.y < y &&
                dist(g.p, m) < h + 20
              )
                c.globalAlpha = 0.66
              if (
                (m.kind === 'pledge' || m.kind === 'post') &&
                (dist(g.p, m) < h || g.foes.some((f) => f.y <= y && dist(m, f) < h * 0.8))
              )
                c.globalAlpha = 0.36
              if (over) c.filter = 'brightness(115%)'
              const bob =
                (n >= 10 && n < 22) || n >= 50 ? (m.kind === 'relic' ? 5 : 1.55) * Math.sin(t * 2.5 + x) : 0
              if (m.kind === 'relic' || m.kind === 'letter' || n === 48)
                this.light(x, y - h * 0.45, h, n === 48 ? '#e751f2a6' : '#ffff9894')
              this.sprite(
                n,
                x,
                y + bob,
                h + (m.kind === 'site' && g.s.realm.ranks[m.id as District] === 2 ? 24 : 0),
                n === 16,
              )
              c.globalAlpha = 1
              c.filter = 'none'
              if (night > 0 && m.kind === 'site') {
                c.save()
                c.globalAlpha = night
                c.globalCompositeOperation = 'screen'
                this.light(x, y - h * 0.27, 82 + Math.sin(6 * t + x) * 5, '#ffa53dba')
                this.oval(x, y + 4, 64, 16, '#ffd44e4d')
                c.restore()
              }
            }
            if (zone === 'camp' && m.kind === 'lodge' && g.has('finn-latch')) {
              const lx=x+62, ly=y-45
              this.light(lx,ly,54+Math.sin(4*t)*4,'#ffb73eb8')
              c.fillStyle='#51242a'
              c.fillRect(lx-6,ly-10,12,19)
              c.fillStyle='#ffef96'
              c.fillRect(lx-4,ly-6,8,12)
            }
            if (m.kind === 'ward' && g.has(m.id)) this.light(x, y - h / 2, 100, '#42f9ffba')
            if (n >= 3 && n <= 7) {
              const a = Math.sin(t * 3 + x)
              if (a > -0.3) this.glint(x + 13, y - h + 8, Math.max(1, a * 7))
            }
            if (m.id === target) this.marker(x, y - h - 26, m.kind === 'speaker' || (n >= 10 && n < 18))
            else if (m.kind === 'letter') this.glint(x, y - h - 7, 6)
            if (
              ['pier', 'evidence', 'portLord', 'vaultDoor'].includes(m.kind) ||
              m.kind === 'event' ||
              (m.kind === 'route' && dist(g.p, m) < 340)
            )
              this.text(x, y + 16, m.name, '#ffe8a9', 16)
            if (over && dist(g.p, m) > 90 && !(m.kind === 'site' && n < 0))
              this.text(x, y - h - (m.id === target ? 58 : 15), m.name)
          },
        ])
    draws.sort(([a], [b]) => a - b).forEach(([, draw]) => draw())
    if (g.grand) volleys(this)
    else if (g.battle) flights(this)
    else {
      if (size === 1) this.ambient()
      weather(this)
    }
    this.fx()
    if (g.flash > 0 && !this.reduced) {
      c.fillStyle = `rgba(255,12,12,${g.flash * 0.85})`
      c.fillRect(0, 0, 1536 * size, 1024 * size)
    }
  }
  map(canvas: HTMLCanvasElement, mini: boolean) {
    const c = canvas.getContext('2d')!,
      g = this.g
    const w = canvas.width,
      h = canvas.height
    c.save()
    const size = this.size
    const center = pt(clamp(g.p.x, 560, 1536 * size - 560), clamp(g.p.y, 512, 1024 * size - 512))
    if (mini)
      c.setTransform(w / 1120, 0, 0, h / 1120, w / 2 - (center.x * w) / 1120, h / 2 - (center.y * h) / 1120)
    else c.setTransform(w / (1536 * size), 0, 0, h / (1024 * size), 0, 0)
    c.fillStyle = '#17291d'
    c.fillRect(-100, -100, 1736 * size, 1224 * size)
    c.drawImage(this.ground, 0, 0, 1536 * size, 1024 * size)
    c.fillStyle = '#211d2850'
    c.fillRect(0, 0, 1536 * size, 1024 * size)
    const dot = (p: Point, color: string, r: number) => {
      c.fillStyle = '#191721'
      c.beginPath()
      c.arc(p.x, p.y, r + 6, 0, tau)
      c.fill()
      c.fillStyle = color
      c.beginPath()
      c.arc(p.x, p.y, r, 0, tau)
      c.fill()
    }
    if (g.grand?.naval)
      for (const b of g.grand.naval.boats) if (b.hp) dot(b, b.red ? '#ff7259' : '#63fdd0', 27)
    const target = g.objective[2]
    const markers = g.markers
    if (g.grand?.army)
      for (const u of g.grand.army.men)
        if (u.hp > 0 && u.id % 4 < 2) {
          c.fillStyle = u.team ? '#ff8361' : '#6bcfff'
          c.fillRect(u.x - 8, u.y - 8, 17, 17)
        }
    if (g.battle) for (const u of g.battle.armyAlive) dot(u, '#80eaff', g.battle.grand ? 11 : mini ? 18 : 12)
    for (const f of g.foes) dot(f, '#ff5b49', g.battle?.grand ? 12 : mini ? 23 : 14)
    for (const m of markers) {
      if (m.id === target) continue
      if (['gate', 'east', 'home', 'exit', 'trail', 'ward', 'throne', 'route', 'signal'].includes(m.kind))
        dot(m, '#6ae7fc', mini ? 25 : 17)
      else if (m.sprite >= 10) dot(m, '#fdf4bd', mini ? 20 : 15)
      else if (!mini) dot(m, '#cfbc9f', 9)
    }
    const goal = markers.find((m) => m.id === target) ?? g.foes.find((f) => f.id === target)
    if (goal) {
      // A distant objective stays on the rim of the circular radar.
      const point = mini && dist(center, goal) > 458 ? step(center, dir(center, goal), 458) : goal
      c.save()
      c.translate(point.x, point.y)
      c.rotate(Math.PI / 4)
      const r = mini ? 32 : 21 * size
      c.fillStyle = gold
      c.strokeStyle = '#27152a'
      c.lineWidth = 8
      c.fillRect(-r, -r, r * 2, r * 2)
      c.strokeRect(-r, -r, r * 2, r * 2)
      c.restore()
    }
    c.translate(g.p.x, g.p.y)
    c.rotate(g.face)
    const r = mini ? 48 : 26
    c.beginPath()
    c.moveTo(r, 0)
    c.lineTo(-r * 0.7, -r * 0.74)
    c.lineTo(-r * 0.4, 0)
    c.lineTo(-r * 0.7, r * 0.74)
    c.closePath()
    c.lineWidth = mini ? 15 : 8
    c.strokeStyle = '#232427'
    c.stroke()
    c.fillStyle = '#fff'
    c.fill()
    c.restore()
  }
}
