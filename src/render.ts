import { asset } from './assets.ts'
import { type Point, clamp, pt, dist, step, dir, buildings } from './world.ts'
import { Game, beasts, type Enemy } from './game.ts'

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
const sheets = {
  camp: new Image(),
  woods: new Image(),
  citadel: new Image(),
  actors: new Image(),
  icons: new Image(),
  props: new Image(),
}
export async function loadArt() {
  await Promise.all(
    Object.entries(sheets).map(([name, img]) => {
      img.src = asset('/art/' + name + '.webp')
      return img.decode()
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
    this.vw = w / this.zoom
    this.vh = h / this.zoom
    const shake = this.reduced || this.g.shake <= 0 ? 0 : 4
    this.left = clamp(p.x - this.vw * 0.5 + shake * Math.sin(this.g.time * 100), 0, 1536 - this.vw)
    this.top = clamp(p.y - this.vh * 0.55 + shake * Math.cos(this.g.time * 133), 0, 1024 - this.vh)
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
    gr.addColorStop(1, 'transparent')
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
    const actor = n >= 10
    const [sx, sy, sw, sh] = actor ? actors[n - 10] : props[n]
    const c = this.c,
      w = (h * sw) / sh
    if (shadow) this.oval(x, y - 3, w * 0.47, Math.min(14, w * 0.14), '#110f2290')
    c.save()
    c.translate(Math.round(x), Math.round(y))
    if (flip) c.scale(-1, 1)
    c.drawImage(actor ? sheets.actors : sheets.props, sx, sy, sw, sh, -w / 2, -h, w, h)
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
      pace = Math.sin(t * 16)
    const frame = moving ? (north ? 13 : pace > 0 ? 11 : 12) : 10
    const hop = this.reduced ? 0 : moving ? Math.abs(pace) * 5 : Math.sin(t * 3) * 1.3
    const x = p.x,
      y = p.y
    if (this.g.counter > 0) {
      this.light(x, y - 34, 72, '#5fffee8f')
      this.oval(x, y - 3, 39, 14, '#a0fffc', 3)
    }
    this.oval(x, y - 3, 32, 11, '#21132270')
    this.oval(x, y - 3, 34, 11, '#ffe59cb0', 2)
    c.save()
    if ((invul > 0 && this.g.flash > 0 && Math.sin(t * 40) > 0.4) || dash > 0) c.globalAlpha = 0.57
    const offset = (left ? -1 : 1) * (frame === 11 ? 13 : frame === 10 ? 6 : 0)
    this.sprite(frame, x - offset, y - hop, 81, left, false)
    if (!moving || this.g.attackCd > 0.15) {
      c.save()
      c.translate(x + (left ? -19 : 19), y - 25 - hop)
      c.scale(left ? -1 : 1, 1)
      c.rotate(this.g.attackCd > 0 ? 0.9 + Math.sin(t * 22) * 0.65 : -0.19)
      c.drawImage(sheets.icons, weapon * 313, 29, 311, 310, -10, -37, 46, 46)
      c.restore()
    }
    c.restore()
  }
  danger(f: Enemy) {
    const c = this.c
    if (f.wind <= 0) return
    const progress = 1 - f.wind / f.windMax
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
    const { time: t, p } = this.g,
      info = beasts[f.kind],
      c = this.c
    const hop = this.reduced
      ? 0
      : f.kind === 'bat'
        ? 20 + Math.sin(t * 6) * 8
        : f.active
          ? Math.abs(Math.sin(t * 9)) * 4
          : 0
    if (f.enraged) this.light(f.x, f.y - 43, 120, '#ff360497')
    if (f.hurt > 0) c.filter = 'brightness(220%)'
    this.sprite(info.art, f.x, f.y - hop, info.h, f.x > p.x)
    c.filter = 'none'
    if (f.kind === 'king') {
      if (this.g.shielded) {
        this.oval(f.x, f.y - 65, 84, 84, '#af86ff3b')
        this.oval(f.x, f.y - 65, 84, 84, '#d7a0ff', 3)
      }
      return
    }
    const w = 58,
      y = f.y - info.h - 14 - hop
    c.fillStyle = '#281521'
    c.fillRect(f.x - w / 2 - 2, y - 2, w + 4, 10)
    c.fillStyle = '#ef5443'
    c.fillRect(f.x - w / 2, y, (w * f.hp) / f.max, 6)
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
      c.save()
      c.translate(s.x, s.y - 25)
      c.rotate(s.angle)
      if (s.hostile) {
        this.light(0, 0, 35, '#ff4018')
        this.oval(0, 0, 12, 10, '#fc5427')
        this.oval(0, 0, 8, 6, '#ffe1a4')
      } else {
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
      const k = e.t / e.life,
        r = e.r,
        x = e.x,
        y = e.y - 20
      c.save()
      c.globalAlpha = Math.min(1, (1 - k) * 1.8)
      if (e.kind === 'text') this.text(x, y - 64 - k * 42, e.label, e.color, 23)
      if (e.kind === 'burst' && !this.reduced)
        for (let i = 0; i < 20; i++) {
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
  draw() {
    this.camera()
    const { g, c } = this,
      { zone } = g.s,
      t = this.reduced ? 0 : g.time
    c.drawImage(sheets[zone], 0, 0, 1536, 1024)
    const night = clamp((Math.abs(g.hour - 12) - 5) / 2, 0, 1)
    if (night > 0 && zone !== 'citadel') {
      c.fillStyle = `rgba(10,14,67,${night * (zone === 'camp' ? 0.55 : 0.19)})`
      c.fillRect(0, 0, 1536, 1024)
      this.light(g.p.x, g.p.y, 200, '#ffe49346')
      if (zone === 'camp') this.light(486, 495, 281, '#ff911690')
    }
    if (g.path.length && !g.intent) {
      const { x, y } = g.path[g.path.length - 1]
      this.oval(x, y, 18, 9, '#fff3bd', 2)
      this.oval(x, y, 4, 3, '#fff3bd')
    }
    for (const f of g.foes) this.danger(f)
    const draws: [number, () => void][] = [[g.p.y, () => this.player()]]
    const target = g.objective[2],
      markers = g.markers
    if (g.has('pip'))
      draws.push([
        g.pet.y,
        () => this.sprite(16, g.pet.x, g.pet.y + Math.sin(t * 5) * 2, 43, g.pet.x > g.p.x),
      ])
    for (const f of g.foes) draws.push([f.y, () => this.monster(f)])
    for (const m of markers)
      draws.push([
        m.y,
        () => {
          const { x, y, height: h, sprite: n } = m
          const over =
            this.cursor &&
            Math.abs(this.cursor.x - x) < Math.max(40, h * 0.46) &&
            this.cursor.y > y - h - 15 &&
            this.cursor.y < y + 17
          if (n >= 0) {
            if (buildings.some((b) => b === m.kind) && g.p.y < y && dist(g.p, m) < 177) c.globalAlpha = 0.66
            if (over) c.filter = 'brightness(115%)'
            let bob = n >= 10 ? 1.55 * Math.sin(t * 2.5 + x) : 0
            this.sprite(n, x, y + bob, h, n === 16)
            c.globalAlpha = 1
            c.filter = 'none'
          }
          if (m.kind === 'ward' && g.has(m.id)) this.light(x, y - h / 2, 100, '#42f9ffba')
          if (n >= 3 && n <= 7) {
            const a = Math.sin(t * 3 + x)
            if (a > -0.3) this.glint(x + 13, y - h + 8, Math.max(1, a * 7))
          }
          if (m.id === target) this.marker(x, y - h - 26, n >= 10)
          if (over && dist(g.p, m) > 90) this.text(x, y - h - (m.id === target ? 58 : 15), m.name)
        },
      ])
    draws.sort(([a], [b]) => a - b).forEach(([, draw]) => draw())
    this.ambient()
    this.fx()
    if (g.flash > 0 && !this.reduced) {
      c.fillStyle = `rgba(255,12,12,${g.flash * 0.85})`
      c.fillRect(0, 0, 1536, 1024)
    }
  }
  map(canvas: HTMLCanvasElement, mini: boolean) {
    const c = canvas.getContext('2d')!,
      g = this.g
    const w = canvas.width,
      h = canvas.height
    c.save()
    if (mini)
      c.setTransform(
        w / 1120,
        0,
        0,
        h / 1120,
        w / 2 - (clamp(g.p.x, 560, 976) * w) / 1120,
        h / 2 - (512 * h) / 1120,
      )
    else c.setTransform(w / 1536, 0, 0, h / 1024, 0, 0)
    c.fillStyle = '#17291d'
    c.fillRect(-100, -100, 1736, 1224)
    c.drawImage(sheets[g.s.zone], 0, 0, 1536, 1024)
    c.fillStyle = '#211d2850'
    c.fillRect(0, 0, 1536, 1024)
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
    for (const f of g.foes) dot(f, '#ff5b49', mini ? 23 : 14)
    for (const m of g.markers) {
      if (m.id === g.objective[2]) dot(m, gold, mini ? 38 : 26)
      else if (['gate', 'east', 'home', 'exit', 'trail', 'ward', 'throne'].includes(m.kind))
        dot(m, '#6ae7fc', mini ? 25 : 17)
      else if (m.sprite >= 10) dot(m, '#fdf4bd', mini ? 20 : 15)
      else if (!mini) dot(m, '#cfbc9f', 9)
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
