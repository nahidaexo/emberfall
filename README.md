# Emberfall · The Hollow Bell & The Star Roads

The king saved the valley from a wildfire by ringing a bell. The price was one voice from every home.

Play as Rowan, a traveler rebuilding a refuge in Briar Glen. A carpenter's missing daughter knows where the voices went. The knight guarding them knows your name.

**Version 1.1 adds The Star Roads.** Build the hearth lodge, open the atlas with **G** and travel to Crownstead. Existing saves load automatically in the same browser at the same address. You can start the seven new quests before or after finishing The Hollow Bell.

![World atlas with the seven regions of Emberfall](docs/atlas.webp)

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

## The Star Roads

Take the western road from Briar Glen or choose a destination in the atlas. The watchtower lets you jump directly between previously visited regions. Open the journal and select **The Star Roads** to check progress. A gold diamond at the edge of the radar points toward distant objectives.

- **Crownstead** — Meet Steward Ysra near the fountain. Claim a building grant, look for the missing dispatch and decide what the first law of your kingdom should be.
- **Amber Coast** — Captain Mara hears the voices of her crew in seashells. Brave the reef crabs and lost corsairs to ring the wreck bell. Look for gaps in the Tide Queen’s volleys.
- **Frostvale** — Tor has seven miners trapped beneath a glacier. Collect crystals while avoiding snow leopards and frost golems. Dodge sideways when Rimehart lines up a charge.
- **Starfall Spire** — Return to Mara and Tor to collect both sky keys. Find Lio, trace the sun’s path and wake the Astral Warden. Star wisps and sentinels guard the orrery.

![Rowan and Pip face the Astral Warden at Starfall Spire](docs/starfall-spire.webp)

## Building a kingdom

In Crownstead, select a marked plot or press **K**. Each structure has two ranks. Rest at the town hearth or campfire to advance to the next morning. Production arrives at 06:00 even if you are out exploring.

| Structure | Benefit per rank |
| --- | --- |
| Sawmill | 4 timber per day |
| Quarry | 3 stone per day |
| Farm | 2 sunleaf per day |
| Market | 6 gold per day and access to trading |
| Barracks | 4 additional weapon power |
| Royal keep | 25 additional maximum health |

Build the market and barracks to unlock the keep. After defeating the Astral Warden, speak to Ysra with a keep standing. Choose **Haven** for a daily tonic or **Vanguard** for 7 more power. The decision is permanent for that save.

![Residents, guards and merchants in a developed Crownstead](docs/crownstead.webp)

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
| Journal, local map | J, M | Book or parchment |
| World atlas, kingdom | G, K | Atlas or castle in the upper right |
| Pause, close | Escape | Pause or close button |

The gear menu includes reduced motion, sound and a controls guide.

## Combat and choices

- Chain three attacks for a finisher. The sword is quick, the axe interrupts enemies and the bow fires a three-arrow volley on its third shot.
- Dodge just before a red circle fills or an incoming bolt hits. A perfect dodge refunds stamina and primes a finisher for 2.5 seconds. Frost nova clears nearby enemy shots.
- Build the smithy to temper weapons twice. The watchtower halves dodge cost and unlocks a return route from the forest map.
- When the Bell Keeper calls his bats, defeat them to break his shield. Your final decision changes both the epilogue and the reward for kills in the endless trials at the throne. Every fourth wave features a boss. Defeated Star Roads guardians join the rotation alongside the Bell Keeper.

## Development

`src/game.ts` runs the simulation independently of the browser. `src/world.ts` defines terrain, routes and interactable objects. The kingdom and travel rules live in `src/realm.ts`, the new dialogue and quest log in `src/chronicle.ts`, and the regional enemies and attacks in `src/encounters.ts`. Canvas rendering and regional effects live in `src/render.ts` and `src/atmosphere.ts`. The HUD and story panels are in `src/ui.ts`, with input, audio and browser storage in `src/main.ts`.

Run `npm test` for the simulation suite, including both campaigns, all four bosses, both charters, district production, travel, crafting, dodge timing and save migration. With the dev server running on port 3000, run the browser checks in a second terminal.

```sh
npx playwright install chromium
npm run e2e
```

Set `CHROME_PATH` to use an installed Chromium executable. To test another build, pass its URL to `npm run e2e -- <url>`. Playwright writes screenshots to `test-results/`.

## Assets

The original environments, character sprites, props and inventory art were generated for Emberfall with OpenAI Image Generation. The forest ambience and effects were generated with Sound. The interface uses Pixelify Sans, IBM Plex Sans and Lucide. See [third-party notices](public/THIRD-PARTY-NOTICES.txt).
