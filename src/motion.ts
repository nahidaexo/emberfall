import type { Enemy } from './game.ts'
import type { View } from './render.ts'
import { dir, step } from './world.ts'
import { isBoss, isNew, pattern } from './encounters.ts'

// Each line is a four-pose cycle. Cell edges and foot lines vary between rows.
// Rectangles use top, baseline and five horizontal boundaries in sheet pixels.
const rows = [
  [25, 307, 0, 310, 622, 931, 1254],
  [330, 598, 0, 310, 607, 896, 1254],
  [659, 898, 0, 315, 635, 920, 1254],
  [931, 1238, 0, 300, 610, 901, 1254],
  [26, 287, 0, 309, 635, 909, 1254],
  [310, 602, 0, 305, 608, 892, 1254],
  [604, 918, 0, 313, 616, 872, 1254],
  [945, 1239, 0, 310, 617, 890, 1254],
  [4, 301, 0, 310, 626, 905, 1254],
  [319, 610, 0, 310, 622, 900, 1254],
  [630, 920, 0, 310, 611, 905, 1254],
  [933, 1243, 0, 307, 634, 923, 1254],
  [0, 298, 0, 312, 638, 916, 1254],
  [344, 600, 0, 314, 639, 907, 1254],
  [606, 905, 0, 316, 638, 899, 1254],
  [912, 1233, 0, 303, 622, 891, 1254],
  [0, 303, 0, 302, 624, 919, 1254],
  [316, 588, 0, 310, 617, 913, 1254],
  [598, 914, 0, 300, 626, 906, 1254],
  [939, 1246, 0, 314, 633, 929, 1254],
  [0, 305, 0, 305, 627, 889, 1254],
  [307, 607, 0, 262, 595, 873, 1254],
  [609, 925, 0, 287, 630, 882, 1254],
  [955, 1229, 0, 306, 626, 921, 1254],
]
const poses: Partial<Record<Enemy['kind'], number>> = {
  wolf: 0,
  shade: 1,
  bat: 2,
  king: 3,
  crab: 4,
  corsair: 5,
  serpent: 6,
  lynx: 7,
  golem: 8,
  stag: 9,
  wisp: 10,
  owl: 11,
  lancer: 12,
  bolt: 13,
  thorn: 14,
  hex: 15,
  bull: 16,
  cantor: 17,
  lion: 18,
  wyrm: 19,
  briar: 20,
  sentinel: 21,
}
export const animationSheets = {
  'glen-fight': new Image(),
  'coast-fight': new Image(),
  'sky-fight': new Image(),
  'siege-fight': new Image(),
  'crown-fight': new Image(),
  'crest-fight': new Image(),
}
const films = Object.values(animationSheets)
export const legion = [
  [8, 5, 290, 295],
  [324, 34, 298, 267],
  [645, 4, 281, 297],
  [947, 39, 307, 265],
  [3, 315, 310, 271],
  [317, 339, 290, 250],
  [611, 316, 330, 273],
  [960, 315, 294, 275],
  [2, 590, 309, 315],
  [312, 589, 297, 317],
  [611, 604, 347, 298],
  [960, 594, 294, 308],
  [10, 937, 297, 292],
  [313, 914, 266, 325],
  [581, 910, 429, 335],
  [1010, 910, 244, 328],
]
export function troopPose(
  v: View,
  row: number,
  pose: number,
  x: number,
  y: number,
  h: number,
  left: boolean,
) {
  const r = rows[row],
    width = r[pose + 3] - r[pose + 2],
    height = r[1] - r[0]
  const c = v.c
  c.save()
  c.translate(x, y)
  if (!left) c.scale(-1, 1)
  const w = (h * width) / height
  c.drawImage(animationSheets['crest-fight'], r[pose + 2], r[0], width, height, -w / 2, -h, w, h)
  c.restore()
}
export function actorPose(v: View, f: Enemy, art: number, h: number, lift: number) {
  const { g, c } = v
  const row = poses[f.kind],
    boss = isBoss(f)
  const facing = f.wind > 0 || f.release > 0 ? f.target : (g.battle?.target(f) ?? g.p)
  const angle = dir(f, facing)
  const left = Math.cos(angle) < 0
  const flip = left !== isNew(f)
  const floating = ['owl', 'bat', 'wisp', 'cantor', 'wyrm'].includes(f.kind)
  const t = v.reduced ? 0 : g.time
  const wind = f.wind > 0 ? 1 - f.wind / f.windMax : 0
  const hit = v.reduced ? 0 : Math.max(0, f.hurt / 0.14)
  const swing = v.reduced ? 0 : Math.sin((Math.PI * f.release) / 0.32)
  const retract = v.reduced ? 0 : wind * wind * (boss ? 25 : 12) + hit * 10
  const follow = step(f, angle, swing * (boss ? 31 : 16) - retract)
  const x = follow.x,
    y = follow.y - lift
  const shade = isNew(f) ? pattern(f).color : f.kind === 'king' ? '#ff7926' : '#c490ff'
  if (!v.reduced && f.wind > 0) {
    const d = h * (0.68 - wind * 0.39)
    v.light(x, y - h * 0.53, h * 0.78, shade + '73')
    for (let j = 0; j < (boss ? 12 : 5); j++) {
      const a = t * 6 + j * 2.4
      v.glint(x + Math.cos(a) * d, y - h * 0.48 + Math.sin(a) * d * 0.8, 2 + wind * 3, shade)
    }
  }
  if (!v.reduced && boss && f.enraged) {
    for (let j = 0; j < 11; j++) {
      const k = (j * 0.61 + t * 1.12) % 1
      v.glint(x + Math.sin(j * 3.75 + t) * h * 0.56, y - k * h * 1.24, 6 * (1 - k), shade)
    }
  }
  c.save()
  if (hit > 0.1) c.filter = 'brightness(175%)'
  if (row === undefined || v.reduced) {
    v.sprite(art, x, y, h, flip, false)
  } else {
    const gait = Math.floor((floating ? t * 6 : f.stride / 18) + f.anchor.x) % 2
    const pose = f.release > 0 ? 3 : f.wind > 0 ? 2 : floating || f.stride > 0 ? gait : 0
    const rect = rows[row]
    const sx = rect[2 + pose],
      sy = rect[0],
      sw = rect[3 + pose] - sx,
      sh = rect[1] - sy
    const height = h * (row === 2 ? 1.27 : row === 0 ? 1.13 : 1.04)
    const width = (height * sw) / sh
    c.translate(Math.round(x), Math.round(y))
    if (flip) c.scale(-1, 1)
    const draw = () =>
      c.drawImage(films[Math.floor(row / 4)], sx, sy, sw, sh, -width / 2, -height, width, height)
    if (swing > 0.26) {
      c.save()
      c.globalAlpha = 0.23 * swing
      c.translate((row < 4 ? -1 : 1) * h * 0.21, 0)
      draw()
      c.restore()
    }
    draw()
  }
  c.restore()
  if (!v.reduced && f.release > 0.18) {
    const p = step(f, angle, h * 0.43)
    v.glint(p.x, p.y - h * 0.48, (18 * (f.release - 0.18)) / 0.14, '#fff4b1')
  }
}
