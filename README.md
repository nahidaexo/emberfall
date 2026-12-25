# Emberfall · The Age of Conquest

The king saved the valley from a wildfire by ringing a bell. The price was one voice from every home.

Play as Rowan, a traveler rebuilding a refuge in Briar Glen. A carpenter's missing daughter knows where the voices went. The knight guarding them knows your name.

**New in version 1.4** — Six new kingdoms join the map. Train ten new weapon classes, master four skill trees, breed warhorses and lead 300–500 soldiers in multi-stage sieges. Conquer or unite the realms and choose one of three endings.

**New in version 1.3** — A king lends his brother an hour of sunlight. Seven centuries later, the dead are marching through it. Cross three new kingdoms, win their support and lead up to 72 troops against 72 imperial soldiers in **The Borrowed Sun**.

![Rowan and the royal armies battle for the three standards in Glassmere](docs/glassmere.webp)

[Watch the new battles and animations](docs/borrowed-sun.mp4) · [Start the campaign](#the-borrowed-sun) · [Controls](#controls)

Existing saves load automatically in the same browser at the same address. The Hollow Bell, The Star Roads and The False Oath remain playable.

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

## The Borrowed Sun

Build the hearth lodge, then use **G** to travel west to Crownstead. Speak to Ysra by the fountain and choose **Raise the banner** in the war council (**C**). From Crownstead, the three roads below the atlas lead to new kingdoms. You can start these quests in any order. Choose **Borrowed Sun** in the journal (**J**) to follow your progress.

| Kingdom | How to earn its support | Reinforcements |
| --- | --- | --- |
| Saffron Reach | Help Navid free the caravan. Escort the water to the last well and clear its guards. | Four pikemen and two longbows |
| Raincourt | Hear Empress Sui’s story. Relight the lanterns in the order she remembers. A mistake puts out the flames. | Two pikemen and four longbows |
| Glassmere | Turn the winter and spring mirrors, wind Oren’s sundial and face the Moon Vixen. | Four pikemen and two chaplains |

Return to each ruler to seal the pact. In Crownstead, open **War council → The Borrowed Sun**. Each pact adds six soldiers to all three battles. Your personal company of 4–12 fights alongside 42 royal troops and those reinforcements. All soldiers move, take damage and fight individually.

- **Salt and bronze** — Break the line of 63 imperial troops and hold two circles. When the Brass Sting surfaces, move out of the rows of molten glass. Victory brings 10 gold each dawn.
- **The lantern guard** — Take all three signal fires under bombardment and defeat 63 soldiers. Kuro’s sword cuts in a cross. Move between the arms before the warning fills. Victory adds 5 power.
- **The thirteenth hour** — Win both earlier battles and secure Glassmere’s pact. Capture all three standards, rout 72 troops and fight the Undying Emperor and his returning guard. Victory adds 30 maximum health.

The royal armies begin in **Charge**. Use **T** to switch orders, **V** to rally and **Z** to parry. The gold chevron marks Rowan. Tap the quest tracker to run to the next circle or pursue the current target. Rest at a travelers’ hearth to replenish supplies between expeditions. Reloading a battle starts its current phase again.

Rowan has individual sword, axe, bow and northbound running animations. Enemy charges, attacks and recoveries use the game clock. Select **Settings & controls → Motion** to reduce movement effects.

## The False Oath

Two orders bearing the same royal seal have sent rival armies to war. Trace the forgeries, lay siege to two castles and defend Crownstead.

![The army of Crownstead at the walls of Redwake](docs/redwake.webp)

[Watch the siege preview](docs/false-oath.mp4)

Build the hearth lodge and open the atlas with **G**. Travel to Crownstead and meet Ysra at the fountain. Press **C** or select **War council** and choose **Raise the banner**. You can begin before finishing either earlier campaign.

![Choose a dungeon or castle on the War Council screen](docs/council.webp)

### Command your army

You start with two pikemen, a longbow and a chaplain. Spend timber, gold and sunleaf to recruit more soldiers. You can field six troops at first. Each barracks rank adds three places and 20 health per soldier. Wounded troops return for the next mission.

- **Escort** keeps troops near Rowan. **Charge** sends them after enemies anywhere on the field. **Hold** anchors the formation at your current position and reduces damage to soldiers. Press **T** or tap the current order to switch.
- **Rally** heals the company and speeds attacks for five seconds. Its cooldown is 18 seconds.
- **Parry** just before impact to block a blow or reflect a bolt. A successful parry restores stamina and primes the next finisher. Watch for the enemy to draw back its weapon, then tap the shield just before the warning fills.

### Choose your first front

| Expedition | How to win | What changes |
| --- | --- | --- |
| Cinder Vault | Break three stone molds, dodge lines of furnace fire and face Brasshorn. | A catapult joins your sieges. |
| Redwake | Capture a flank, breach the gate and defeat King Oran. | Set terms with the lion kingdom. |
| Drowned Abbey | Silence three bells and shelter in their circles during floods. Defeat Mother Vesper. | Rally heals 54 HP instead of 24. |
| Thornmere | Take the towers and survive Queen Ilex’s thorn volleys. | Set terms with the forest kingdom. |
| Crownstead | Protect the blue standard through the assault and defeat the Oath Eater. | Gain 6 permanent power and see the result of your treaties. |

Each dungeon unlocks the siege on its front. Hold either gold circle until the ring fills to open the gate to attacks. Take both to silence the towers and deal 55% more damage to the gate. If you clear the Cinder Vault first, the engineers bombard the gate as soon as you capture a flank.

An **alliance** adds two reinforcements for the last stand. **Tribute** pays 12 gold each dawn. Each treaty is permanent. After a victory, use **Drill** to replay that mission with 35% tougher enemies and no additional campaign rewards.

Reloading mid-battle restarts the current phase. Open the field orders with **C** to retreat with your army.

## The Star Roads

![The ten regions of Emberfall on the world atlas](docs/royal-roads.webp)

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
| Barracks | 4 weapon power, 3 army places and 20 HP per soldier |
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
| Parry | Z | Shield on the belt |
| War council, field orders | C | Crossed swords or troop count |
| Cycle orders, rally | T, V | Flag or heart during missions |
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

The False Oath uses `src/campaign.ts` for progression and treaties, `src/battle.ts` for army behavior and field objectives, `src/council.ts` for screens, and `src/motion.ts` and `src/warView.ts` for combat animation.

The Borrowed Sun adds `src/sun.ts` for the three royal quests and `src/host.ts` for battle formations, reinforcements and bombardment.

Run `npm test` for the simulation suite, including the four campaigns, thirteen bosses, both charters, the army and treaties, district production, combat timing and save migration. With the dev server running on port 3000, run the browser checks in a second terminal.

```sh
npx playwright install chromium
npm run e2e
```

Set `CHROME_PATH` to use an installed Chromium executable. To test another build, pass its URL to `npm run e2e -- <url>`. Playwright writes screenshots to `test-results/`.

## Assets

The original environments, character sprites, props and inventory art were generated for Emberfall with OpenAI Image Generation. The forest ambience and effects were generated with Sound. The interface uses Pixelify Sans, IBM Plex Sans and Lucide. See [third-party notices](public/THIRD-PARTY-NOTICES.txt).
