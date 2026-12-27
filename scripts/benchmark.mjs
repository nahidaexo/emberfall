import { Game } from '../src/game.ts'
import { Army } from '../src/army.ts'
import { performance } from 'node:perf_hooks'

for (const count of [150, 200, 250, 400]) {
  const samples = []
  for (let run = 0; run < 6; run++) {
    const g = new Game()
    const field = new Army(g, 'valdoria', count, count)
    for (let step = 0; step < 450; step++) {
      const start = performance.now()
      field.update(1 / 30)
      if (run > 0) samples.push(performance.now() - start)
    }
  }
  samples.sort((a, b) => a - b)
  const q = (n) => samples[Math.floor(samples.length * n)].toFixed(3)
  console.log(
    count * 2,
    'soldiers',
    samples.length,
    'steps · median',
    q(0.5),
    'ms · p95',
    q(0.95),
    'ms · p99',
    q(0.99),
    'ms',
  )
}
