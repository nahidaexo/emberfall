import { chromium } from 'playwright'
import { newGame } from '../src/game.ts'
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH })
const url = process.argv[2] || 'http://localhost:3000/'
const errors = []
await mkdir('test-results', { recursive: true })
try {
  for (const mobile of [false, true]) {
    const p = await browser.newPage({
      viewport: mobile ? { width: 390, height: 844 } : { width: 1366, height: 768 },
      isMobile: mobile,
      hasTouch: mobile,
    })
    p.setDefaultTimeout(30000)
    p.on('pageerror', (e) => {
      console.error(e)
      errors.push(e.message)
    })
    p.on('response', (r) => {
      if (r.status() >= 400) errors.push(r.url())
    })
    const s = newGame()
    s.bag.gold = 400
    await p.addInitScript((s) => {
      const stage = sessionStorage.getItem('fixture')
      if (stage) localStorage.setItem('emberfall:1', stage)
      if (!localStorage.getItem('emberfall:1')) localStorage.setItem('emberfall:1', JSON.stringify(s))
      localStorage.setItem('muted', '1')
    }, s)
    const click = async (id) => {
      const b = p.locator('[data-act="' + id + '"]:visible').last()
      await (mobile ? b.tap() : b.click())
    }
    const screen = (name) =>
      p.screenshot({ path: 'test-results/' + name + (mobile ? '-phone' : '') + '.png' })
    const save = () => p.evaluate(() => JSON.parse(localStorage.getItem('emberfall:1')))
    const ready = () => p.waitForSelector('#loading', { state: 'hidden', timeout: 90000 })
    const load = async () => {
      await p.reload()
      await ready()
    }
    await p.goto(url)
    await ready()
    await screen('harbor-key')
    await click('harbor')
    await screen('harbor')
    await click('sea-select-3')
    assert.equal(await p.locator('[data-act="sea-run-0"]').count(), 0)
    await click('sea-select-0')
    await click('sea-part-0')
    assert.equal((await save()).conquest.sea.hull, 1)
    await click('sea-run-0')
    await p.waitForSelector('#sea-info:visible')
    await click('nav-order')
    await click('nav-pulse')
    await click('broadside')
    await click('nav-zoom')
    await p.waitForTimeout(300)
    await screen('fleet')
    await load()
    assert.equal((await save()).conquest.run.mode, 'naval')
    await p.keyboard.down('d')
    await p.waitForTimeout(1250)
    await p.keyboard.up('d')
    await click('broadside')
    await p.waitForTimeout(210)
    await screen('naval')
    await click('nav-harbor')
    await click('sea-leave')
    assert.equal((await save()).conquest.run, undefined)
    await click('back')
    for (const [mode, stage] of [
      ['landing', 0],
      ['delve', 1],
      ['delve', 2],
    ]) {
      const data = await save()
      Object.assign(data.conquest.sea, {
        chapter: [3, 3, 3, 2],
        terms: ['annex', 'charter', 'charter', ''],
        selected: 3,
      })
      data.conquest.run = { mode, zone: 'ashenmoor', stage, key: '3', route: '' }
      await p.evaluate((s) => sessionStorage.setItem('fixture', JSON.stringify(s)), data)
      await load()
      assert.equal((await save()).conquest.run?.mode, mode)
      if (mode === 'landing') await click('rally')
      else await p.keyboard.press('ArrowUp')
      await p.waitForTimeout(350)
      await screen(mode + stage)
    }
    const end = await save()
    delete end.conquest.run
    end.conquest.sea.chapter[3] = 3
    end.ending = mobile ? 'ring' : 'break'
    await p.evaluate((s) => sessionStorage.setItem('fixture', JSON.stringify(s)), end)
    await load()
    await click('harbor')
    await click('sea-charter')
    await click('sea-home')
    assert.match(await p.locator('dialog').innerText(), mobile ? /night watch/ : /river/)
    assert.ok((await save()).flags.includes('song-home'))
    await screen('homecoming')
    await p.close()
    console.log(
      'Passed Harbor, fleet controls, reload, withdrawal, 800 soldiers and final dungeon on',
      mobile ? 'phone' : 'desktop',
    )
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
