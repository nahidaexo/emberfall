# Emberfall v1.4 · The Age of Conquest

[Gameplay capture](conquest.mp4) · [Player guide](../README.md#the-age-of-conquest) · [Performance](PERFORMANCE-v1.4.md)

## The six courts

- The atlas now connects 16 lands. Roads from Crownstead reach Valdoria and Stormhaven. Visit each ruler to accept a commission, awaken shrines, defeat a guardian and negotiate terms.
- The journal tracks 26 campaign milestones. Each court has a commission, guardian and settlement. The other eight milestones are dungeon clears. The 30 optional contracts cover hunts, rescues, investigations, deliveries and ambushes.
- Seren and Ivo respond to conquest, alliances and contracts. The Obsidian Labyrinth reveals Ivo’s betrayal. Choose exile or forgiveness. In the finale, share power, take the crown or sign the sea pact.
- Each court has a treasury, loyalty, tax rate, garrison and fortifications. Hire a reeve or marshal. Trade improves income and loyalty. A truce buys time. Rebellion or invasion can cost you the region if defenses are weak.
- Ashenmoor holds the Cathedral of the Forgotten and the Abyssal Throne in addition to the Obsidian Labyrinth. Finish the Cathedral and settle all six courts to reach the last boss.

## Armies and castles

- Grand field engagements deploy 300–500 individual soldiers, including 15 reserves per side. Troops have health, armor, movement, morale, fatigue, attack timing and local target selection. There are 21 recruit types, including six court units.
- Charge with light cavalry, heavy cavalry and mounted archers. Spears counter riders. Rally heals nearby allies. Earn army experience, drill regulars and ransom or free prisoners.
- Change the west, center and east orders separately. Eight orders cover line, wall, wedge, square, volley, flank, ambush and retreat. Switch the tactical camera with **Y**.
- The siege progresses from camp through the towers, breach, courtyard, keep and throne. Choose a ram, siege tower, trebuchet or ladders. The assault includes warning circles, incoming volleys, burning ruins and a smaller courtyard battle. Scout the court for a surrender option or face the ruler.
- Answer invasions from Conquest and defend the gate. Strong garrisons can repel attacks without Rowan.

## Combat and exploration

- Four horse breeds share three training ranks. Riding builds momentum for impacts. Use a lance for stronger charges or shoot on horseback.
- Eleven weapon classes, elemental enchantments, critical strikes, weapon mastery, twelve passive skills and four specialization ultimates are available in the armory and skill menus.
- The six guardians and eight dungeon bosses have distinct attack patterns, second phases, sprite poses and equipment drops. The new kingdoms also have 12 local enemy types.
- Each dungeon uses five stages with a guard fight, seal sequence, route choice, warden and boss. The hidden route changes the warden fight and grants extra essence. The eight dungeons share the stage structure and use their own backgrounds, enemies and hazard arrangements.
- New sprite sheets cover riders, opposing armies, rulers, equipment, companions and monsters. The renderer uses measured pose bounds, cached troop frames, telegraphed strikes and region-specific particles. Reduced motion remains available.
- Keyboard shortcuts and touch actions now reach the extra moves, orders and equipment. New saves retain weapons, mount, court status and active expedition stage. Reloading a stage restarts its fight and resets local puzzle progress.

## Verification

- Run `npm test`, `npm run offline`, `npm run e2e` and `npm run e2e:conquest`. The browser suites take an optional URL after `--`. Set `CHROME_PATH` when using system Chromium.
- The gameplay clip uses scripted inputs and prepared saves with a fixed simulation clock. It is silent. Its 30 fps encoding does not measure live performance.
- The single-file build is generated at `dist/Emberfall.html`. Keep the same browser and address for save continuity.
