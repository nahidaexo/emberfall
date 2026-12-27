# Emberfall 1.5 · Tides of Dominion

## A song from the deep

Captain Mara hears the Hollow Bell beneath the waves. A blockade, a chain of false beacons and a fleet of drowned sailors lead Rowan to the last name in a forgotten song.

Open **Harbor** from the anchor, the atlas, the journal or **F2**. Solcara, Skeld and Viridane are independent starting points. Each has a naval objective, a landing and a three-stage dungeon. Settle their futures to reach Nacreon. The four kingdoms add twelve quests to the Harbor.

Mara’s log records completed chapters and the recovered relics. Her introduction acknowledges Stormhaven and the endings of The Hollow Bell and The Age of Conquest. At the end, take the song back to Briar Glen. The scene changes depending on whether Rowan has met Elin, broken the Bell, taken the vigil or just arrived in the valley. Mara’s dialogue on Amber Coast and the Keeper’s dialogue at the throne can reflect the voyage.

## Naval combat

- Steer a flagship with momentum and wind. Mark a ship for focused fire or tap the sea to steer. Fire a three-shot volley, bombard at range, ram, repair or collect floating supplies.
- Command escorts to hunt, focus fire or guard. Upgrade hull, guns and escort count up to three times each.
- Escort a grain ship, silence signal forts, break two ghost fleets and sink a flagship guarded by spectral ships.
- New art includes an ocean battlefield, ships, wrecks, island scenery, four dungeon arenas and four sets of guardian poses. Animated wakes, shell arcs, impact rings, fire, sinking ships and ward links show the state of combat.

## Landings and dungeons

| Kingdom | Combatants including reserves | Guardian | Lock |
| --- | ---: | --- | --- |
| Solcara | 290 vs 290 | Brineclaw | Turn the valves from cold to hot |
| Skeld | 325 vs 325 | Kera | Catch a moving flame |
| Viridane | 360 vs 360 | Coraline | Match pairs of runes |
| Nacreon | 400 vs 400 | Pelagos | Carry three echoes back to the seal |

Each landing holds 14% of each army in reserve, rounded down. Reinforcements arrive seven seconds into the battle. Rally calls in naval fire on the hostile ranks. Shipyard gun upgrades extend its radius and increase its damage.

Each guardian changes its attacks at half health. The quest tracker can follow a moving marker. Avoid trap circles as they fill.

## Decisions and saves

- An annexed kingdom delivers 18 gold per dawn. A chartered kingdom delivers six wood, three stone and a tonic. Treaties are permanent.
- For each of the first three kingdoms, annexation strengthens the flagship’s volleys and weakens Pelagos. A charter provides a cutter and extra protection at the start of the guardian fight. The last treaty decides who keeps the Pearl.
- Existing saves in the same browser and origin gain a new fleet automatically. A reload restarts the current chamber or battle. Shipyard purchases, relics, settlements and completed quests persist. Replays do not duplicate first-clear rewards.
- The mainland atlas still has sixteen lands. The island campaigns use a separate Harbor screen. Their landings use existing regional terrain and levies.

## Verification

Run `npm test` for simulations. With the server running on port 3000, run `npm run e2e`, `npm run e2e:conquest` and `npm run e2e:tides`. The naval browser checks use desktop and touch emulation. `npm run benchmark` measures the army simulation up to 800 troops. `npm run offline` packs the game into `dist/Emberfall.html`.

[Watch the gameplay clip](tides.mp4) · [Controls and campaign guide](../README.md#tides-of-dominion)
