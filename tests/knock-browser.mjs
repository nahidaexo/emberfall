import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { newGame } from '../src/game.ts'

const url = process.argv[2] || 'http://127.0.0.1:3000/'
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH })
const errors = []
await mkdir('test-results', { recursive: true })
try {
  for (const mobile of [false, true]) {
    const p = await browser.newPage({
      viewport: mobile ? { width: 375, height: 812 } : { width: 1180, height: 700 },
      hasTouch: mobile,
      isMobile: mobile,
    })
    p.on('pageerror', (e) => errors.push(e.message))
    p.on('response', (r) => {
      if (r.status() >= 400) errors.push(r.url())
    })
    const seed = newGame()
    seed.flags.push(
      'bram',
      'song-home',
      'beacon-lit',
      mobile ? 'port-hide' : 'port-guide',
      'ferry-needle',
      'ferry-bark',
      'ferry-wren',
    )
    seed.built.push('lodge')
    seed.boon = 'oak'
    seed.ending = mobile ? 'ring' : 'break'
    await p.addInitScript((s) => {
      if (!localStorage.getItem('emberfall:1')) localStorage.setItem('emberfall:1', JSON.stringify(s))
    }, seed)
    const ready = () => p.waitForSelector('#loading', { state: 'detached', timeout: 90000 })
    const save = () => p.evaluate(() => JSON.parse(localStorage.getItem('emberfall:1')))
    const snap = async (name) => {
      await p.waitForTimeout(300)
      await p.screenshot({ path: 'test-results/knock-' + name + (mobile ? '-phone' : '') + '.png' })
      assert.ok(
        await p.locator('dialog').evaluate((el) => el.clientWidth >= el.scrollWidth - 1),
        'Horizontal overflow: ' + name,
      )
    }
    const choose = async (...ids) => {
      for (let id of ids) {
        const b = p.locator('dialog[open] [data-act="knock-' + id + '"]').first()
        await (mobile ? b.tap() : b.click())
      }
    }
    const story = async () => {
      if (mobile) await p.locator('[data-act="journal"]:visible').first().tap()
      else await p.keyboard.press('j')
      await choose('book')
    }
    try {
      await p.goto(url, { waitUntil: 'domcontentloaded' })
      await ready()
      await story()
      await snap('journal')
      await choose('read-0')
      await snap('memory')
      await choose('book', 'follow', 'long', 'short', 'short')
      await p.getByText(/Bram shakes/).waitFor()
      await choose('short', 'short')
      await snap('latch')
      await choose('long', 'book', 'follow', 'seal', 'song')
      await snap('evidence')
      await choose('wood', 'book', 'follow', 'launch', 'ahead', 'ahead')
      await p.getByText(/turned back/).waitFor()
      await choose('launch')
      const left = mobile ? 'right' : 'left',
        right = mobile ? 'left' : 'right'
      await choose(left, 'wait', 'ahead', right, right, left, left)
      await p.getByText(/turned back/).waitFor()
      await choose('launch', left, 'wait', 'ahead')
      await snap('crossing')
      assert.equal((await save()).skiff.moves.length, 3)
      await p.reload({ waitUntil: 'domcontentloaded' })
      await ready()
      await story()
      await choose('follow')
      await p.locator('.kn-stock', { hasText: 'Row 2 / 6' }).waitFor()
      if (mobile) {
        await p.setViewportSize({ width: 812, height: 375 })
        await snap('landscape')
        await p.setViewportSize({ width: 375, height: 812 })
      }
      await choose(right, right, 'ahead', 'wait', left, 'follow')
      await p.locator('[data-act="knock-answer"]').waitFor()
      await snap('bank')
      await choose('answer')
      await p.getByText(/turnip/).waitFor()
      await snap('home')
      await choose(mobile ? 'ferry' : 'table')
      await snap('ending')
      await choose('book')
      assert.ok((await save()).flags.includes(mobile ? 'finn-ferry' : 'finn-table'))
      assert.equal(await p.locator('[data-act=knock-follow]').count(), 0)
      // On the full glen map the lodge and pier are both within reach of the camera.
      await p.keyboard.press('Escape')
      await p.setViewportSize({ width: 1490, height: 1010 })
      await p.waitForFunction(() => document.querySelector('#world').width === 1490)
      await snap('return')
      const position = mobile ? { x: 1085, y: 503 } : { x: 760, y: 356 }
      const world = p.locator('#world')
      await (mobile ? world.tap({ position }) : world.click({ position }))
      await p.locator('dialog[open] h2', { hasText: 'Room for one more' }).waitFor()
      assert.ok((await save()).flags.includes(mobile ? 'finn-ferry' : 'finn-table'))
      console.log(
        mobile ? 'Hidden inlet on touch' : 'Public channel on desktop',
        'passed incl. retry, reload, signal and choice',
      )
    } catch (e) {
      console.error(await p.locator('body').innerText(), errors)
      await p.screenshot({ path: 'test-results/knock-fail.png' })
      throw e
    } finally {
      await p.close()
    }
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
