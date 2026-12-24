# Emberfall · The Hollow Bell

The king saved the valley from a wildfire by ringing a bell. The price was one voice from every home.

Play as Rowan, a traveler rebuilding a refuge in Briar Glen. A carpenter's missing daughter knows where the voices went. The knight guarding them knows your name.

![Rowan, Bram and Pip beside the campfire in Briar Glen](docs/briar-glen.webp)

## Play locally

Use Node.js 22.18 or newer and npm.

```sh
npm ci
npm run dev -- --port 3000
```

Open [localhost:3000](http://localhost:3000). To get a single file with all the art, audio, fonts and game code included, run `npm run offline` and open `dist/Emberfall.html` in a modern browser. The regular production build is `npm run build`. Serve its `dist/` directory at the root of the site.

Progress saves in the current browser. Switching browsers, ports or devices starts a separate save. Browsers can restrict storage for files opened from disk. Use the local server for reliable saves. Opening the pause menu shows whether the browser can save.

## Your first day

1. Tap **A New Beginning** or walk up to Bram beside the fire. The quest tracker can lead you to each objective.
2. Gather timber and stone from the sparkling piles. Build the hearth lodge to shelter the refugees and open the road east. Rest by the fire to replenish resources.
3. Look for Pip, the fox. Share two sprigs of sunleaf and he'll follow and heal you. Save extra sunleaf for tonics.
4. Cross the bridge into Whisperwood. Find Elin, choose a blessing, wake the two seals and take the northern trail to the Sunken Keep.

## Controls

| Action | Keyboard | Mouse or touchscreen |
| --- | --- | --- |
| Move | WASD or arrows, hold R to sprint | Click the ground or drag |
| Interact | E | Select a character, resource or gate |
| Attack | Hold Space | Select an enemy to pursue and attack |
| Sword, axe, bow | 1, 2, 3 | Select a weapon on the belt |
| Dodge | Shift | Footprints button on touchscreens |
| Frost nova, tonic | Q, F | Crystal or red bottle |
| Backpack, build | I, B | Backpack or hammer |
| Journal, map | J, M | Book or parchment |
| Pause, close | Escape | Pause or close button |

The gear menu includes reduced motion, sound and a controls guide.

## Combat and choices

- Chain three attacks for a finisher. The sword is quick, the axe interrupts enemies and the bow fires a three-arrow volley on its third shot.
- Dodge just before a red circle fills or an incoming bolt hits. A perfect dodge refunds stamina and primes a finisher for 2.5 seconds. Frost nova clears nearby enemy shots.
- Build the smithy to temper weapons twice. The watchtower halves dodge cost and unlocks a return route from the forest map.
- When the Bell Keeper calls his bats, defeat them to break his shield. Your final decision changes both the epilogue and the reward for kills in the endless trials at the throne.

## Development

`src/game.ts` runs the simulation independently of the browser. `src/world.ts` defines terrain, routes and interactable objects. Canvas rendering lives in `src/render.ts`. The HUD and story panels are in `src/ui.ts`, with input, audio and browser storage in `src/main.ts`.

Run `npm test` for the simulation suite, including both endings, travel routes, crafting, enemy spawns, dodging and save recovery. With the dev server running on port 3000, run the browser checks in a second terminal.

```sh
npx playwright install chromium
npm run e2e
```

Set `CHROME_PATH` to use an installed Chromium executable. To test another build, pass its URL to `npm run e2e -- <url>`. Playwright writes screenshots to `test-results/`.

## Assets

The original environments, character sprites, props and inventory art were generated for Emberfall with OpenAI Image Generation. The forest ambience and effects were generated with Sound. The interface uses Pixelify Sans, IBM Plex Sans and Lucide. See [third-party notices](public/THIRD-PARTY-NOTICES.txt).
