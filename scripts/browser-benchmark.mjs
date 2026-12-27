import { chromium } from 'playwright'
import { newGame } from '../src/game.ts'
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH })
try {
  const p = await browser.newPage({ viewport: { width: 1280, height: 720 } })
  const s = newGame()
  s.conquest.host.royal = 90
  s.conquest.influence = 100
  Object.assign(s.conquest.sea, {
    chapter: [3, 3, 3, 1],
    terms: ['charter', 'annex', 'charter', ''],
    selected: 3,
  })
  s.conquest.run = { mode: 'landing', zone: 'ashenmoor', key: '3', stage: 0, route: '' }
  await p.addInitScript((s) => {
    localStorage.setItem('emberfall:1', JSON.stringify(s))
    localStorage.setItem('muted', '1')
  }, s)
  await p.goto(process.argv[2] || 'http://localhost:3000/')
  await p.waitForSelector('#command:visible')
  await p.keyboard.press('y')
  console.log('Chromium', browser.version(), '1280×720, DPR 1, 800 troops including reserves, tactical view')
  console.log(
    await p.evaluate(async () => {
      const times = []
      const frame = () => new Promise((resolve) => requestAnimationFrame(resolve))
      await frame()
      const start = await frame()
      let t = start
      const first = document.getElementById('army-total').innerText
      while (t - start < 10000) {
        const next = await frame()
        times.push(next - t)
        t = next
      }
      times.sort((a, b) => a - b)
      return {
        fps: ((times.length * 1000) / (t - start)).toFixed(1),
        frames: times.length,
        medianMs: times[Math.floor(times.length * 0.5)].toFixed(1),
        p95Ms: times[Math.floor(times.length * 0.95)].toFixed(1),
        first,
        last: document.getElementById('army-total').innerText,
      }
    }),
  )
} finally {
  await browser.close()
}
