# Emberfall 1.4 performance check

## Tactical view

Headless Chromium 156.0.8078.79 on the Linux Cloud workspace drew **415 frames in 10.0 seconds**, averaging **41.4 fps**. The median frame interval was 16.7 ms. The 95th percentile was 49.9 ms. The frame timing shows occasional visible hitches. An earlier run on the previous draw order averaged 39.9 fps.

The benchmark loads the self-contained HTML over local HTTP at 1280 × 720 and device pixel ratio 1. It seeds 250 troops per side, including 15 reserves per side. It selects the tactical camera and samples animation frame intervals for ten seconds. It includes the live simulation, Canvas 2D renderer, overlays and minimap. The troop counters went from 250 vs 250 to 172 vs 89 as the battle progressed.

This is one headless browser measurement. Real hardware, thermal limits, screen size, graphics drivers and the number of visible troops affect performance. Touch checks used browser emulation. Physical phones were not benchmarked.

## Simulation cost

Node.js v24.22.3 ran the army model without graphics. Each group had a warmup and five measured rounds of 450 updates at a fixed 30 Hz. The times below are milliseconds per update over the opening 15 simulated seconds, including casualties, reinforcement arrivals, healing and projectiles.

| Starting troops | Measured updates | Median | 95th percentile | 99th percentile |
| ---: | ---: | ---: | ---: | ---: |
| 300 | 2,250 | 0.045 | 0.752 | 2.335 |
| 400 | 2,250 | 0.056 | 0.563 | 1.571 |
| 500 | 2,250 | 0.086 | 0.719 | 1.626 |

Troops use spatial bins and staggered retargeting. Rendered soldiers reuse pre-scaled, direction-specific frames. Canvas drawing and browser overhead are included only in the tactical view measurement.

## Reproduce

Run `npm ci` and `npm run offline`. With system Chromium installed, run the following commands from the project root. Alternatively, install Chromium with `npx playwright install chromium` and omit `CHROME_PATH`.

```sh
npm run benchmark
python3 -m http.server 4174 --bind 127.0.0.1 --directory dist
```

In a second terminal, run the live capture.

```sh
CHROME_PATH=/usr/bin/chromium node scripts/browser-benchmark.mjs http://127.0.0.1:4174/Emberfall.html
```

The [gameplay clip](conquest.mp4) was rendered separately using scripted inputs and prepared saves at 30 frames per second. The clip is a visual demonstration.
