import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'

const url = process.argv[2] || 'http://localhost:3000/'
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH })
const errors = []
await mkdir('test-results', { recursive: true })
try {
  const p = await browser.newPage({ viewport: { width: 1180, height: 660 } })
  p.setDefaultTimeout(60000)
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.url())
  })
  await p.addInitScript(() => {
    const play = HTMLMediaElement.prototype.play
    window.startedTracks = []
    HTMLMediaElement.prototype.play = function () {
      const result = play.call(this)
      result.then(
        () => window.startedTracks.push(this),
        () => {},
      )
      return result
    }
  })
  let release
  const gate = new Promise((done) => {
    release = done
  })
  await p.route('**/art/actors.webp', async (route) => {
    await gate
    await route.continue()
  })
  await p.goto(url, { waitUntil: 'domcontentloaded' })
  await p.waitForFunction(() => document.getElementById('art-progress')?.value > 0.5)
  assert.equal(await p.locator('#hud').evaluate((h) => h.inert), true)
  assert.equal(
    await p.evaluate(
      () => document.elementFromPoint(45, window.innerHeight - 80).closest('#loading') !== null,
    ),
    true,
  )
  await p.screenshot({ path: 'test-results/loading.png' })
  await p.setViewportSize({ width: 360, height: 760 })
  await p.screenshot({ path: 'test-results/loading-phone.png' })
  release()
  await p.waitForSelector('#loading', { state: 'detached' })
  assert.equal(await p.locator('#hud').evaluate((h) => h.inert), false)
  await p.setViewportSize({ width: 1180, height: 660 })
  await p.keyboard.down('Space')
  await p.waitForFunction(() =>
    ['sword', 'meadow'].every((id) =>
      window.startedTracks.some((a) => a.src.endsWith(id + '.mp3') && a.currentTime > 0),
    ),
  )
  await p.keyboard.up('Space')
  await p.screenshot({ path: 'test-results/swing.png' })
  await p.locator('[data-act="controls"]:visible').click()
  await p.locator('[data-act="audio"]:visible').click()
  await p.locator('dialog footer [data-act="back"]').click()
  await p.waitForTimeout(400)
  assert.ok(await p.evaluate(() => window.startedTracks.every((a) => a.paused)))
  assert.deepEqual(errors, [])
  console.log(
    'Passed delayed art, loading overlay, controls, meadow and sword playback, and mute',
    await p.title(),
  )
} finally {
  await browser.close()
}
