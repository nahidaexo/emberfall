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
    p.setDefaultTimeout(60000)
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
    const load = async () => {
      await p.reload()
      await p.waitForSelector('#loading', { state: 'hidden' })
    }
    await p.goto(url)
    await p.waitForSelector('#loading', { state: 'hidden' })
    await click('harbor')
    assert.ok(await p.locator('[data-act="sail-7"]').isDisabled())
    assert.equal(await p.locator('.sea-grid button').count(), 8)
    const painted = await p
      .locator('.sea-grid i')
      .last()
      .evaluate((e) => getComputedStyle(e).backgroundImage !== 'none')
    assert.ok(painted)
    await screen('chart16')
    await click('sail-4')
    await p.waitForSelector('#sea-info:visible')
    await p.waitForTimeout(950)
    await screen('voyage16')
    await load()
    assert.equal((await save()).conquest.run.crossing.course, 4)
    await p.locator('#nav-extra', { hasText: 'Dock · Vespera' }).waitFor()
    await click('nav-interact')
    await p.locator('#quest', { hasText: 'Astronomer' }).waitFor()
    assert.equal((await save()).zone, 'vespera')
    await screen('vespera16')
    await click('track')
    await p.locator('dialog h2', { hasText: 'orphan star' }).waitFor()
    await screen('lio16')
    await click('back')
    await click('atlas')
    await click('sail-4')
    assert.equal((await save()).conquest.run, undefined)
    const data = await save()
    data.zone = 'halcyon'
    data.flags.push(
      'song-home',
      'free-kestrel',
      'free-vespera',
      'free-cinnabar',
      'heard-halcyon',
      'halcyon-find-0',
      'halcyon-find-1',
      'halcyon-find-2',
      'fleet-halcyon',
      'watch-solcara',
      'watch-skeld',
      'watch-viridane',
      'watch-nacreon',
    )
    data.conquest.sea.terms.fill('charter')
    data.conquest.sea.chapter.fill(3)
    data.conquest.sea.escorts = 3
    for (const [mode, stage] of [
      ['flotilla', 0],
      ['vault', 1],
      ['vault', 2],
    ]) {
      data.conquest.run = { mode, stage, zone: 'stormhaven', key: '3', route: '' }
      await p.evaluate((s) => sessionStorage.setItem('fixture', JSON.stringify(s)), data)
      await load()
      if (mode === 'flotilla') {
        await p.locator('#sea-info', { hasText: '27 hostile' }).waitFor()
        await click('nav-rally')
        assert.ok(await p.locator('#nav-extra').isDisabled())
        await p.waitForTimeout(540)
        await screen('fleet16')
        await click('nav-harbor')
        await click('sea-leave')
        assert.equal((await save()).zone, 'halcyon')
        assert.equal((await save()).conquest.run, undefined)
      } else {
        await p.keyboard.press('ArrowUp')
        await p.waitForTimeout(900)
        await screen(stage === 2 ? 'aureon16' : 'lens16')
      }
    }
    await p.close()
    console.log(
      'Chart, crossing, reload, docking, shore quest, fleet command, withdrawal and lighthouse on',
      mobile ? 'phone' : 'desktop',
    )
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
