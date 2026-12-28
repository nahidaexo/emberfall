import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { newGame } from '../src/game.ts'
import { regionPoint } from '../src/world.ts'

const browser = await chromium.launch({
  headless: !process.env.SHOW_BROWSER,
  executablePath: process.env.CHROME_PATH,
})
const url = process.argv[2] || 'http://localhost:3000/'
const failures = []
await mkdir('test-results', { recursive: true })

// Meter the actual Web Audio output, after compression. Leave all game connections intact.
function listen() {
  const create = AudioContext.prototype.createDynamicsCompressor
  AudioContext.prototype.createDynamicsCompressor = function () {
    const compressor = create.call(this)
    const split = this.createChannelSplitter(2)
    compressor.connect(split)
    const meters = [0, 1].map((i) => {
      const analyser = this.createAnalyser()
      analyser.fftSize = 4096
      split.connect(analyser, i)
      return analyser
    })
    window.readSound = async (ms) => {
      const frame = new Float32Array(4096)
      const peaks = [0, 0]
      const end = performance.now() + ms
      do {
        for (const i of [0, 1]) {
          meters[i].getFloatTimeDomainData(frame)
          for (const sample of frame) peaks[i] = Math.max(peaks[i], Math.abs(sample))
        }
        await new Promise((r) => setTimeout(r, 20))
      } while (performance.now() < end)
      return { state: this.state, peaks }
    }
    return compressor
  }
}

async function compareFrames(p) {
  const changed = await p.evaluate(async () => {
    const world = document.getElementById('world')
    const ctx = world.getContext('2d')
    const read = () => ctx.getImageData(0, 0, world.width, world.height).data
    const before = read()
    await new Promise((done) => setTimeout(done, 420))
    const after = read()
    let count = 0
    for (let i = 0; i < after.length; i += 16) if (Math.abs(before[i] - after[i]) > 12) count++
    return count
  })
  assert.ok(changed > 100, 'Expected motion on the sea, got ' + changed + ' changed pixels')
}
try {
  for (const mobile of [false, true]) {
    const p = await browser.newPage({
      viewport: mobile ? { width: 390, height: 844 } : { width: 1200, height: 670 },
      isMobile: mobile,
      hasTouch: mobile,
    })
    p.setDefaultTimeout(60000)
    p.on('pageerror', (e) => failures.push(e.message))
    p.on('response', (r) => {
      if (r.status() >= 400) failures.push([r.status(), r.url()])
    })
    const data = newGame()
    data.zone = 'halcyon'
    data.hero = regionPoint('halcyon', 768, 595)
    data.minutes = 1280
    data.conquest.sea.chapter.fill(3)
    data.conquest.sea.terms.fill('charter')
    data.flags.push(
      'song-home',
      'free-kestrel',
      'free-vespera',
      'crown-cinnabar',
      'heard-halcyon',
      'halcyon-find-0',
      'halcyon-find-1',
      'halcyon-find-2',
      'fleet-halcyon',
      'depth-halcyon',
    )
    await p.addInitScript((s) => {
      if (!localStorage.getItem('emberfall:1')) localStorage.setItem('emberfall:1', JSON.stringify(s))
    }, data)
    await p.addInitScript(listen)
    const click = async (id) => {
      const b = p.locator('[data-act="' + id + '"]:visible').last()
      await (mobile ? b.tap() : b.click())
    }
    const save = () => p.evaluate(() => JSON.parse(localStorage.getItem('emberfall:1')))
    const snap = (name) => p.screenshot({ path: 'test-results/' + name + (mobile ? '-phone' : '') + '.png' })
    const ready = () => p.waitForSelector('#loading', { state: 'hidden' })
    const audio = async (enabled) => {
      const { state, peaks } = await p.evaluate(() => window.readSound(600))
      console.log('Stereo', state, peaks)
      assert.equal(state, 'running')
      for (const peak of peaks)
        assert.ok(enabled ? peak > 0.0005 && peak < 1 : peak < 0.00005, 'Unexpected audio level ' + peak)
    }
    try {
      await p.goto(url)
      await ready()
      await click('controls')
      await click('back')
      await audio(true)
      if (!mobile) {
        const tracks = await p.evaluate(async () => {
          const context = new AudioContext()
          const tracks = []
          for (const id of ['meadow', 'sword', 'rift', 'strike', 'reward']) {
            const r = await fetch('/audio/' + id + '.mp3')
            const b = await context.decodeAudioData(await r.arrayBuffer())
            const samples = b.getChannelData(0)
            if (!samples.some((v) => Math.abs(v) > 0.001)) throw Error('Silent audio ' + id)
            tracks.push([id, b.duration.toFixed(2)])
          }
          await context.close()
          return tracks
        })
        console.log('Decoded audio', tracks)
      }
      await click('controls')
      await click('audio')
      await click('motion')
      await click('back')
      await p.waitForTimeout(440)
      await audio(false)
      await p.reload()
      await ready()
      assert.deepEqual(await p.evaluate(() => ['muted', 'reduced'].map((k) => localStorage.getItem(k))), [
        '1',
        '1',
      ])
      await click('controls')
      await click('audio')
      await click('motion')
      await click('back')
      await audio(true)
      await click('track')
      await click('port-free')
      await click(mobile ? 'port-hide' : 'port-guide')
      await p.locator('dialog', { hasText: mobile ? 'fleeing' : 'shipping lanes' }).waitFor()
      await click('back')
      await click('harbor')
      await snap('ferry-log')
      const routes = mobile ? ['Skeld', 'Viridane', 'Kestrel'] : ['Solcara', 'Cinnabar', 'Halcyon']
      const gold = (await save()).bag.gold
      for (const [i, port] of routes.entries()) {
        await click('sea-ferry')
        await p.locator('#sea-info', { hasText: 'Rescue' }).waitFor()
        if (!i) {
          assert.equal(await p.locator('#nav-extra').innerText(), 'Set course')
          await snap('ferry-signal')
          for (const enabled of [false, true]) {
            await click('nav-harbor')
            await click('controls')
            await click('audio')
            await click('motion')
            await click('back')
            await p.waitForTimeout(360)
            await audio(enabled)
            assert.equal((await save()).conquest.run.mode, 'passage')
          }
          await compareFrames(p)
          await click('nav-pulse')
          await audio(true)
        }
        await p.locator('#sea-info', { hasText: 'aboard' }).waitFor()
        if (!i) {
          await snap('ferry-aboard')
          await click('nav-harbor')
          assert.equal((await save()).conquest.run.crossing.passenger, 'ferry-needle')
          await p.reload()
          await ready()
          await click('nav-harbor')
          await click('course-9')
        }
        await p.locator('#nav-extra', { hasText: 'Dock · ' + port }).waitFor()
        await click('nav-interact')
        const now = await save()
        assert.equal(now.zone, port.toLowerCase())
        assert.equal(now.bag.gold, gold + 45 * (i + 1))
        assert.equal(now.conquest.run, undefined)
        console.log('Delivered', port, now.bag.gold)
      }
      await p.locator('dialog', { hasText: 'one extra repair' }).waitFor()
      assert.equal(await p.locator('[data-act="sea-ferry"]').count(), 0)
      await p.locator('summary', { hasText: 'Earlier rescues' }).click()
      await p.locator('details[open]', { hasText: 'Ivo hands' }).waitFor()
      await snap('ferry-end')
    } catch (e) {
      await snap('ferry-failure')
      console.error('Page', (await p.locator('body').innerText()).slice(-700), failures)
      throw e
    } finally {
      await p.close()
    }
  }
  assert.deepEqual(failures, [])
} finally {
  await browser.close()
}
