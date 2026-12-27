// Serve only the packed HTML. A forgotten external asset must fail the check.
import { chromium } from 'playwright'
import { createServer } from 'node:http'
import { createReadStream } from 'node:fs'
import { once } from 'node:events'
import { strict as assert } from 'node:assert'
import { newGame } from '../src/game.ts'
import { regionPoint } from '../src/world.ts'

const errors = []
const server = createServer((req, res) => {
  if (req.url !== '/Emberfall.html') {
    errors.push(req.url)
    res.writeHead(404).end()
    return
  }
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' })
  createReadStream('dist/Emberfall.html').pipe(res)
})
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH })
try {
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const p = await browser.newPage({ viewport: { width: 1280, height: 720 } })
  p.setDefaultTimeout(90000)
  p.on('pageerror', (e) => errors.push(e.message))
  const url = `http://127.0.0.1:${server.address().port}/Emberfall.html`
  p.on('request', (r) => {
    if (/^https?:/.test(r.url()) && r.url() !== url) errors.push(r.url())
  })
  const data = newGame()
  data.zone = 'halcyon'
  data.hero = regionPoint('halcyon', 768, 595)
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
  data.conquest.sea.terms.fill('charter')
  data.conquest.sea.chapter.fill(3)
  await p.addInitScript((s) => {
    localStorage.setItem('emberfall:1', JSON.stringify(s))
    localStorage.setItem('muted', '1')
  }, data)
  await p.goto(url)
  await p.waitForSelector('#loading', { state: 'hidden' })
  const click = (id) =>
    p
      .locator('[data-act="' + id + '"]:visible')
      .last()
      .click()
  await click('track')
  await click('port-free')
  await click('port-guide')
  await p.locator('dialog', { hasText: 'shipping lanes' }).waitFor()
  assert.ok(
    (await p.evaluate(() => JSON.parse(localStorage.getItem('emberfall:1')).flags)).includes('beacon-lit'),
  )
  await click('back')
  await click('harbor')
  assert.equal(await p.locator('.sea-grid i').count(), 8)
  assert.ok(
    await p
      .locator('.sea-grid i')
      .last()
      .evaluate((e) => getComputedStyle(e).backgroundImage.includes('data:image/webp')),
  )
  await click('sail-0')
  await p.waitForSelector('#sea-info:visible')
  assert.deepEqual(errors, [])
  console.log(
    'Standalone build passed the lighthouse ending, embedded chart art and open sea with no external requests.',
  )
} finally {
  await browser.close()
  server.close()
}
