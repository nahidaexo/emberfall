import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { newGame } from '../src/game.ts'
import { mkdir } from 'node:fs/promises'

const target = process.argv[2] || 'http://127.0.0.1:3000/'
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH })
const errors = []
const folder = 'test-results'
await mkdir(folder, { recursive: true })
async function open(width, height, touch = false) {
  const p = await browser.newPage({ viewport: { width, height }, hasTouch: touch, isMobile: touch })
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.status() + ' ' + r.url())
  })
  p.setDefaultTimeout(11000)
  await p.goto(target)
  await p.waitForSelector('#loading', { state: 'hidden' })
  await p.evaluate(() => document.fonts.ready)
  return p
}
try {
  const p = await open(1366, 768)
  const snap = (name) => p.screenshot({ path: folder + '/' + name + '.png' })
  const action = (id) =>
    p
      .locator('[data-act="' + id + '"]')
      .last()
      .click()
  const title = async (text) => p.locator('dialog[open] h2', { hasText: text }).waitFor()
  const follow = () => action('track')
  const saved = () => p.evaluate(() => JSON.parse(localStorage.getItem('emberfall:1')))
  await snap('glade')
  await follow()
  await title('Bram')
  await action('accept')
  await follow()
  await p.waitForFunction(() => document.getElementById('wood').innerText === '6')
  await follow()
  await p.waitForFunction(() => document.getElementById('stone').innerText === '4')
  await follow()
  await title('Build')
  await snap('building')
  await action('build-lodge')
  await p.keyboard.press('i')
  await title('Backpack')
  await p.keyboard.press('Escape')
  await p.keyboard.press('j')
  await title('Quest journal')
  await p.keyboard.press('Escape')
  await p.keyboard.press('m')
  await title('Briar Glen')
  await p.keyboard.press('Escape')
  await p.keyboard.press('3')
  assert.equal(await p.locator('.selected').getAttribute('data-act'), 'weapon2')
  await p.reload()
  await p.waitForSelector('#loading', { state: 'hidden' })
  assert.deepEqual((await saved()).built, ['lodge'])
  await follow()
  await title('Whisperwood')
  await action('travel')
  await snap('woods')
  await p.keyboard.press('2')
  await follow()
  await p.keyboard.down('Space')
  await p.waitForFunction(() => document.getElementById('quest').innerText.includes('Speak with Elin'))
  await p.keyboard.up('Space')
  await follow()
  await title('Elin')
  await action('oak')
  assert.equal((await saved()).boon, 'oak')
  console.log('Passed quest, construction, keyboard, save/reload, travel, combat and choice')
  const s = {
    ...newGame(),
    zone: 'citadel',
    hp: 142,
    xp: 352,
    hero: { x: 770, y: 777 },
    built: ['lodge'],
    boon: 'oak',
    flags: ['bram', 'south', 'eastSeal'],
  }
  await p.addInitScript((state) => localStorage.setItem('emberfall:1', JSON.stringify(state)), s)
  await p.reload()
  await p.waitForSelector('#loading', { state: 'hidden' })
  await follow()
  await title('Captain Aster')
  await action('fight')
  await p.waitForTimeout(1350)
  await snap('keep')
  await p.keyboard.press('Escape')
  await title('Game paused')
  await action('controls')
  await action('audio')
  await action('motion')
  await p.keyboard.press('Escape')
  await p.close()
  const mobile = await open(390, 844, true)
  await mobile.screenshot({ path: folder + '/mobile.png' })
  await mobile.locator('#quest').tap()
  await mobile.locator('[data-act="accept"]').tap()
  await mobile.locator('[data-act="build"]').tap()
  await mobile.locator('dialog[open] h2', { hasText: 'Build' }).waitFor()
  await mobile.locator('dialog .close').tap()
  await mobile.locator('[data-act="pulse"]').tap()
  assert.ok(await mobile.locator('#pulse-count').innerText())
  await mobile.setViewportSize({ width: 844, height: 390 })
  await mobile.locator('[data-act="pause"]').tap()
  await mobile.locator('dialog[open] h2', { hasText: 'Game paused' }).waitFor()
  await mobile.close()
  assert.deepEqual(errors, [])
  console.log('Passed boss, settings, portrait and landscape touch controls')
} catch (e) {
  for (const p of browser.contexts().flatMap((c) => c.pages()))
    await p.screenshot({ path: folder + '/failure.png' })
  throw e
} finally {
  if (errors.length) console.error(errors)
  await browser.close()
}
