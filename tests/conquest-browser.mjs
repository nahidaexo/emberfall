import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { newGame } from '../src/game.ts'
import { mkdir } from 'node:fs/promises'
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH })
const url = process.argv[2] || 'http://localhost:3000/'
const errors = []
try {
  await mkdir('test-results', { recursive: true })
  for (const touch of [false, true]) {
    const p = await browser.newPage({
      viewport: touch ? { width: 390, height: 844 } : { width: 1366, height: 768 },
      isMobile: touch,
      hasTouch: touch,
    })
    p.on('pageerror', (e) => errors.push(e.message))
    p.on('response', (r) => {
      if (r.status() >= 400) errors.push(r.url())
    })
    const s = newGame()
    s.built = ['lodge', 'tower']
    s.zone = 'town'
    s.hero = { x: 951, y: 770 }
    Object.assign(s.bag, { gold: 350, wood: 50, stone: 50 })
    await p.addInitScript((s) => {
      const fixture = sessionStorage.getItem('conquest-fixture')
      if (fixture) localStorage.setItem('emberfall:1', fixture)
      if (!localStorage.getItem('emberfall:1')) localStorage.setItem('emberfall:1', JSON.stringify(s))
      localStorage.setItem('muted', '1')
    }, s)
    const click = async (id) => {
      const loc = p.locator('[data-act="' + id + '"]:visible').last()
      await (touch ? loc.tap() : loc.click())
    }
    const save = () => p.evaluate(() => JSON.parse(localStorage.getItem('emberfall:1')))
    const screen = async (name) =>
      p.screenshot({ path: 'test-results/' + name + (touch ? '-mobile' : '') + '.png' })
    const load = async () => {
      await p.reload()
      await p.waitForSelector('#loading', { state: 'hidden' })
    }
    await p.goto(url)
    await p.waitForSelector('#loading', { state: 'hidden' })
    await click('conquest')
    await screen('courts')
    await click('stable')
    await click('ac-horse-palfrey')
    await click('ac-train')
    await click('armory')
    await click('ac-learn-10')
    await click('skills')
    await click('ac-spec-ranger')
    await click('host')
    await click('ac-order-1')
    assert.equal((await save()).conquest.command[1], 'wall')
    await click('ac-field')
    await p.waitForSelector('#command:visible')
    await click('rally')
    await click('order')
    await screen('army')
    await click('council')
    await click('ac-zoom')
    await click('council')
    await click('ac-leave')
    assert.equal((await save()).conquest.run, undefined)
    await click('atlas')
    await click('pin-valdoria')
    await click('go-valdoria')
    await click('travel')
    await click('track')
    await click('court-valdoria')
    await load()
    assert.ok((await save()).flags.includes('court-valdoria'))
    await click('conquest')
    await click('contracts')
    await click('ac-take-valdoria-hunt-b')
    await screen('province')
    const state = await save()
    assert.equal(state.conquest.side.active, 'valdoria-hunt-b')
    assert.equal(state.conquest.horse.level, 1)
    assert.equal(state.conquest.activeWeapon, 10)
    for (const [mode, stage] of [
      ['siege', 1],
      ['dungeon', 1],
      ['dungeon', 4],
    ]) {
      state.conquest.run = {
        mode,
        zone: 'valdoria',
        key: mode === 'dungeon' ? 'crimson' : '',
        route: mode === 'siege' ? 'Ram' : stage === 4 ? 'honor' : '',
        stage,
      }
      await p.evaluate((s) => sessionStorage.setItem('conquest-fixture', JSON.stringify(s)), state)
      await load()
      await screen(mode + stage)
      if (mode === 'siege') await p.waitForSelector('#command:visible')
      else if (stage === 4) await p.waitForSelector('#boss:visible')
      else assert.match(await p.locator('#quest').innerText(), /Vault of seals/)
    }
    await p.close()
    console.log('Conquest browser checks passed on ' + (touch ? 'touch' : 'desktop'))
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
