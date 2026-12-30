import { WorldAudio } from './soundscape.ts'
import { isPort } from './ports.ts'
import { asset } from './assets.ts'
import '@fontsource/pixelify-sans/latin-700.css'
import '@fontsource/ibm-plex-sans/latin-500.css'
import '@fontsource/ibm-plex-sans/latin-600.css'
import './style.css'
import './knock.css'
import { Game, readSave, type Cue } from './game.ts'
import { View, loadArt } from './render.ts'
import { UI, element } from './ui.ts'
import { dist, pt } from './world.ts'

const saveKey = 'emberfall:1'
function stored(key: string) {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}
const game = new Game(readSave(stored(saveKey)) ?? undefined)
const canvas = element<HTMLCanvasElement>('world')
const view = new View(game, canvas)
const ui = new UI(game, view)
const keys = new Set<string>()
const ambience = new Audio(asset('/audio/meadow.mp3'))
ambience.loop = true
ambience.volume = 0.31
ui.muted = stored('muted') === '1'
view.reduced =
  stored('reduced') === '1' ||
  (stored('reduced') === null && matchMedia('(prefers-reduced-motion:reduce)').matches)
function save() {
  try {
    localStorage.setItem(saveKey, JSON.stringify(game.s))
    localStorage.setItem('muted', ui.muted ? '1' : '0')
    localStorage.setItem('reduced', view.reduced ? '1' : '0')
    ui.saved = true
  } catch {
    ui.saved = false
  }
}
game.changed = save
let coast: WorldAudio | undefined
let unsupported = false
const nearSea = () => isPort(game.s.zone) || game.s.zone === 'coast' || game.s.zone === 'stormhaven'
function updateMix() {
  if (!coast) return
  const quiet = ui.muted || document.hidden
  const waves = game.page || !game.started ? 0 : game.grand?.naval ? 0.17 : !game.grand && !game.battle && nearSea() ? 0.12 : 0
  coast.mix(quiet, waves)
}
function unlock() {
  if (ui.muted || unsupported) return
  try {
    coast ??= new WorldAudio()
    coast.resume()
    updateMix()
  } catch {
    unsupported = true
  }
}
game.spatialSound = (id, x, distance) => {
  if (ui.muted || document.hidden) return
  if (coast) coast.play(id, x, distance)
  else if (id === 'dodge') game.sound('sword')
  else if (!['spray', 'boot', 'gravel', 'hoof'].includes(id))
    game.sound(id === 'dock' || id === 'rescue' ? 'reward' : 'strike')
}
const cues = new Map<Cue, HTMLAudioElement[]>()
game.sound = (id) => {
  if (ui.muted || document.hidden) return
  const voices = cues.get(id) ?? []
  let a = voices.find((voice) => voice.paused)
  if (!a && voices.length < 3) {
    a = new Audio(asset('/audio/' + id + '.mp3'))
    voices.push(a)
    cues.set(id, voices)
  }
  if (!a) return
  a.volume = id === 'rift' ? 0.24 : 0.41
  a.currentTime = 0
  a.play().catch(() => {})
}
let audioZone = game.s.zone
function syncAudio() {
  audioZone = game.s.zone
  updateMix()
  if (ui.muted || document.hidden) for (const voices of cues.values()) for (const voice of voices) voice.pause()
  if (ui.muted || game.page || game.s.zone === 'citadel' || game.battle || game.grand || (coast && nearSea()) || document.hidden)
    ambience.pause()
  else if (game.started && ambience.paused) ambience.play().catch(() => {})
}

let stick = pt(0, 0),
  origin = pt(0, 0),
  drag = false,
  pointer = -1,
  touchAttack = false
function clear() {
  keys.clear()
  stick = pt(0, 0)
  drag = false
  touchAttack = false
  pointer = -1
  element('joystick').hidden = true
}
function direction() {
  const pressed = (a: string, b: string) => Number(keys.has(a) || keys.has(b))
  const x = pressed('d', 'arrowright') - pressed('a', 'arrowleft')
  const y = pressed('s', 'arrowdown') - pressed('w', 'arrowup')
  return [x || stick.x, y || stick.y]
}
function activate(id: string) {
  game.started = true
  if (id !== 'arts') element('moves').hidden = true
  if (id === 'restart' && game.page === 'reset') {
    try {
      localStorage.removeItem(saveKey)
    } catch {}
    game.changed = () => {}
    restarting = true
    location.reload()
    return
  }
  if (id.startsWith('nav-')) id = id.slice(4)
  if (game.grand?.naval && !game.page && !['back', 'pause', 'controls', 'map'].includes(id)) {
    if (id === 'zoom') game.grand.command(id)
    else if (['harbor', 'conquest', 'council'].includes(id)) game.open('harbor')
    else game.grand.naval.command(id === 'broadside' ? 'attack' : id)
  } else if (id === 'zoom' || id === 'order' || id === 'rally') {
    if (game.grand) game.grand.command(id)
    else if (id !== 'zoom') game.battle?.command(id)
  } else if (id === 'block') game.block()
  else if (id === 'jump') game.jump()
  else if (id === 'council' && game.grand) game.open('conquest')
  else if (id === 'parry') game.parry()
  else if (id === 'interact') game.interact()
  else if (id === 'attack') game.attack()
  else if (id === 'dodge') {
    const [x, y] = direction()
    game.dodge(x, y)
  } else if (id === 'heavy') game.heavy()
  else if (id === 'ultimate') game.ultimate()
  else if (id === 'mount') game.toggleMount()
  else if (id === 'conquest') game.open('conquest')
  else if (id.startsWith('weapon')) game.equip(Number(id.slice(6)))
  else if (id === 'pulse') game.pulse()
  else ui.menu(id)
  if (game.page) clear()
  if (id === 'audio') unlock()
  save()
  syncAudio()
  ui.update()
}
let restarting = false
const shortcuts: Record<string, string> = {
  '1': 'weapon0',
  '2': 'weapon1',
  '3': 'weapon2',
  '4': 'weapon3',
  '5': 'weapon4',
  '6': 'weapon5',
  '7': 'weapon6',
  '8': 'weapon7',
  '9': 'weapon8',
  '0': 'weapon9',
  '-': 'weapon10',
  f2: 'harbor',
  h: 'mount',
  y: 'zoom',
  l: 'jump',
  u: 'block',
  x: 'heavy',
  o: 'ultimate',
  n: 'conquest',
  c: 'council',
  t: 'order',
  v: 'rally',
  z: 'parry',
  q: 'pulse',
  f: 'drink',
  e: 'interact',
  shift: 'dodge',
  b: 'build',
  g: 'atlas',
  k: 'kingdom',
  i: 'pack',
  j: 'journal',
  m: 'map',
  p: 'pause',
  escape: 'back',
}
function inputs() {
  window.addEventListener('pointerdown', unlock, true)
  window.addEventListener('keydown', unlock, true)
  window.addEventListener('click', unlock, true)
  document.addEventListener('click', (e) => {
    const b = (e.target as Element).closest<HTMLElement>('button[data-act]')
    if (!b || (game.page && !b.closest('dialog'))) return
    if (!['attack', 'broadside'].includes(b.dataset.act!) || e.detail === 0) activate(b.dataset.act!)
    b.blur()
  })
  for (const atk of document.querySelectorAll<HTMLElement>('[data-act="attack"], [data-act="broadside"]')) {
    atk.onpointerdown = (e) => {
      atk.setPointerCapture(e.pointerId)
      touchAttack = true
      activate('attack')
    }
    atk.onlostpointercapture = () => {
      touchAttack = false
    }
  }
  window.addEventListener('keydown', (e) => {
    if (e.metaKey || e.altKey || e.ctrlKey) return
    const k = e.key.toLowerCase()
    if (game.page) {
      if (k === 'escape' || (!e.repeat && shortcuts[k] === game.page)) {
        e.preventDefault()
        if (!e.repeat) activate('back')
      }
      return
    }
    if (e.repeat) return
    if (k === ' ' && document.activeElement instanceof HTMLButtonElement) return
    if (shortcuts[k]) {
      e.preventDefault()
      activate(shortcuts[k])
      return
    }
    if (['w', 'a', 's', 'd', 'r', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) {
      e.preventDefault()
      keys.add(k)
      game.started = true
      syncAudio()
    }
  })
  window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()))
  canvas.addEventListener('pointerdown', (e) => {
    if (game.page || pointer !== -1 || e.button !== 0) return
    game.started = true
    syncAudio()
    origin = pt(e.clientX, e.clientY)
    pointer = e.pointerId
    drag = false
    canvas.setPointerCapture(pointer)
  })
  canvas.addEventListener('pointermove', (e) => {
    if (game.page) return
    const pos = view.point(e.clientX, e.clientY)
    if (e.pointerType === 'mouse') view.cursor = pos
    if (e.pointerId !== pointer) return
    const d = dist(origin, pt(e.clientX, e.clientY))
    if (d < 10 && !drag) return
    drag = true
    stick = d < 6 ? pt(0, 0) : pt((e.clientX - origin.x) / d, (e.clientY - origin.y) / d)
    const joy = element('joystick')
    joy.hidden = false
    joy.style.left = origin.x + 'px'
    joy.style.top = origin.y + 'px'
    joy.firstElementChild!.setAttribute('style', `transform:translate(${stick.x * 29}px,${stick.y * 29}px)`)
  })
  canvas.onpointerleave = () => {
    view.cursor = undefined
  }
  canvas.onpointerup = (e) => {
    if (pointer === e.pointerId && !drag && !game.page) {
      game.click(view.point(e.clientX, e.clientY))
      // A tap on a pier can finish a rescue and open the log before the next frame.
      if (game.page) {
        clear()
        save()
        syncAudio()
      }
    }
  }
  canvas.onlostpointercapture = (e) => {
    if (pointer !== e.pointerId) return
    stick = pt(0, 0)
    pointer = -1
    drag = false
    element('joystick').hidden = true
  }
  window.addEventListener('blur', clear)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && game.started && !game.page) {
      clear()
      game.open('pause')
    }
    syncAudio()
  })
  window.addEventListener('pagehide', () => {
    if (!restarting) save()
  })
  setInterval(() => {
    if (game.started && !game.page && !restarting) save()
  }, 3500)
}
let last = 0
function frame(t: number) {
  let delta = Math.min(0.08, (t - last) / 1000)
  last = t
  const [x, y] = direction()
  if (!game.page) {
    while (delta > 0) {
      const dt = Math.min(1 / 60, delta)
      game.update(dt, x, y, keys.has(' ') || touchAttack, keys.has('r'))
      delta -= dt
    }
    if (audioZone !== game.s.zone) syncAudio()
    else updateMix()
    view.draw()
    if (game.page) {
      clear()
      syncAudio()
    }
  }
  ui.update()
  requestAnimationFrame(frame)
}
const progress = element<HTMLProgressElement>('art-progress')
Promise.all([loadArt((fraction) => (progress.value = fraction)), document.fonts.ready])
  .then(() => {
    inputs()
    view.draw()
    ui.update()
    element('loading').remove()
    element('hud').inert = false
    requestAnimationFrame(frame)
  })
  .catch((err) => {
    console.error(err)
    element('loading').innerHTML =
      '<b>Could not load the valley</b><button onclick="location.reload()">Try again</button>'
  })
