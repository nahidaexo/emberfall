# Emberfall · The Fourth Knock

![A lantern at the lodge guides Finn’s skiff home](public/art/finn.webp)

**Version 1.7** follows a signal from a carpenter’s door to a skiff trapped beyond the customs boom. Finn left to ferry families who were refused a berth. His sister Elin found his voice in a crystal. Where did the rest of him go?

[Read the complete story and gameplay guide in Word](docs/Emberfall-Story-and-Gameplay.docx) · [Start the new story](#the-fourth-knock)

## The Hollow Bell

The king saved the valley from a wildfire by ringing a bell. The price was one voice from every home.

Play as Rowan, a traveler rebuilding a refuge in Briar Glen. A carpenter's missing daughter knows where the voices went. The knight guarding them knows your name.

**Version 1.6.1 · The Night Ferry** continues the story after either lighthouse ending. Follow three distress lanterns through the shipping lanes or the hidden inlets. The seas now have directional cannon fire, moving reflections and a surf soundscape. [Start the rescue voyages](#the-night-ferry)

**Version 1.6 · The Last Lighthouse** follows a paper boat back to a child who has erased her own name. Steer through the straits, walk ashore in eight island kingdoms and decide who gets to see the light.

![The fleet opens fire in the strait of Halcyon](docs/lighthouse.webp)

[Explore the islands](#the-last-lighthouse) · [Release notes](docs/CHANGELOG-v1.6.md)

**Version 1.5 · Tides of Dominion** follows the echo of the Hollow Bell out to sea. Captain Mara heard a familiar lullaby below the wreck of the Wren. Now a drowned fleet off Stormhaven is singing it back.

![Rowan’s flagship leads the grain convoy past the reefs of Solcara](docs/tides.webp)

[Watch the gameplay clip](docs/tides.mp4) · [Start sailing](#tides-of-dominion) · [Release notes](docs/CHANGELOG-v1.5.md)

**Version 1.4 · The Age of Conquest** brings the atlas to 16 lands. Fight beside cavalry, break a castle gate under fire, and decide which of six rival courts gets a seat at your table.

![Rowan leads cavalry toward two lines of infantry at the walls of Valdoria](docs/conquest-siege.webp)

[Watch 22 seconds of gameplay](docs/conquest.mp4) · [Start the campaign](#the-age-of-conquest) · [Release notes](docs/CHANGELOG-v1.4.md) · [Performance report](docs/PERFORMANCE-v1.4.md)

**New in version 1.3** — A king lends his brother an hour of sunlight. Seven centuries later, the dead are marching through it. Cross three new kingdoms, win their support and lead up to 72 troops against 72 imperial soldiers in **The Borrowed Sun**.

![Rowan and the royal armies battle for the three standards in Glassmere](docs/glassmere.webp)

[Watch The Borrowed Sun](docs/borrowed-sun.mp4) · [Play the earlier campaign](#the-borrowed-sun) · [Controls](#controls)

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

## The Fourth Knock

Build the lodge. Open **Quest journal (J) → The Fourth Knock → Visit the lodge** in Briar Glen. The journal walks Rowan to each scene. You can also open it from Bram or the campfire after building the lodge. The first signal has visual cues and no timer.

After the Hollow Bell, compare three messages with Elin. Both choices at the throne work. Bring Mara’s song home from Nacreon, choose where Mina points the lighthouse, and finish all three Night Ferry rescues. Return to Briar Glen to guide Finn from the pier and meet the family at the fire. Saves from earlier versions count past victories immediately.

- **Read the chart from the skiff upward.** Move one row ahead or diagonally into a neighboring lane. The outlined row shows the next rocks and searchlight. Wait lets the light move. Each order spends one oil. A collision costs one hull. You can leave and resume the crossing at the pier.
- **Eight memories** open as the campaign progresses. The Astral Warden and Undying Emperor add oil. Defending Crownstead and deciding the fate of the six courts add hull. Supplies update at the start of a crossing. Both routes are possible without these bonuses.
- **Choose a permanent ending.** Keeping the table gives one extra tonic per rest. Running the ferry adds one repair to each great fleet battle on top of Perrin’s repair. Visit Finn by the lodge or the pier to see the ending again.

## The Night Ferry

After choosing the fate of the beacon, open **Harbor (F2)** and select **Follow the lantern**. You can also tap the marked skiff at sea. Pick up the passenger, protect your flagship and use **Dock (E)** at the marked destination. Your escorts switch to Guard on pickup. If you take the helm, open **Fleet** to set the course again. Your passenger and rescue destination survive a reload. Withdrawing or losing your flagship resets the current rescue.

Mina’s public light leads to Solcara, Cinnabar and Halcyon. Her hidden signal leads to Skeld, Viridane and Kestrel. Each safe arrival pays 45 gold and 60 XP. Deliver all three passengers to earn an extra repair in every great fleet battle.

Lighting changes with the hour in the forests and at sea. The new effects use Web Audio after your first interaction. Headphones make it easier to hear which side of the ship took a hit. At sea, open **Fleet → Settings & controls** to adjust sound or motion without withdrawing. The sound toggle also silences surf, footsteps, hoofbeats and signal bells. Reduced motion keeps the lantern markers still.

## The Last Lighthouse

Open **Harbor (F2)** or **Atlas (G)** and pick a port. Your crew sets a course on the open sea. Steer with movement keys or drag to take the helm. Pick a different destination in **Fleet** or tap the harbor lights. Use **E** or **Dock** near a pier to go ashore. Discovered ports become fast travel destinations. Choose **Cast off** to sail from a pier again.

The islands bring the world to 24 regions. Meet each ruler, defeat the sentries and gather three clues. Tap the quest tracker to find the next lead. Finish the shore tales of Solcara, Skeld, Viridane and Nacreon for four pilots. Each brings an extra ship into the new battles.

| Kingdom | Naval objective | Dungeon | Guardian |
| --- | --- | --- | --- |
| Vespera | Break two lines of cutters | Orrery of Ash | Astra |
| Cinnabar | Destroy three coastal batteries | The Red Kiln | Ferrum |
| Kestrel | Hunt two flagships | Shrine of Falling Paper | Sumi |
| Halcyon | Defeat the admiral and his guard | The Last Lighthouse | Aureon |

**Order a fleet broadside** with **V** every 11 seconds. Half the fleet targets your chosen ship while the rest spread their fire. Approach the north gate after victory. Recover the relic and return to the ruler. Annexation pays 24 gold each dawn. Autonomy supplies two tonics each dawn and another escort in fleet battles.

Explore the first three eastern ports in any order. To find Halcyon, settle all three and bring Mara’s song home from Nacreon in **Tides of Dominion**. The light you choose at the end is permanent. Your earlier decision at the Hollow Bell and your treaties change the epilogue.

## Tides of Dominion

Open **Harbor** with the anchor button or **F2**. The first three island kingdoms can be played in any order. For the fullest story, finish The Hollow Bell and meet Mara on Amber Coast first. You can also start at level one. The Harbor is accessible through the journal and the atlas. Find the original sea battles and landings under **Tides of Dominion** in the Harbor. Your mainland objectives resume when you return.

| Kingdom | Sea battle | Soldiers including reserves | Dungeon |
| --- | --- | ---: | --- |
| Solcara | Escort the grain ship through the blockade | 580 | The Copper Wells |
| Skeld | Silence both signal forts | 650 | The White Belfry |
| Viridane | Survive two waves of ghost ships | 720 | Orchard of Bones |
| Nacreon | Break the violet ward and sink the flagship | 800 | The Ninth Sound |

**At sea** steer with WASD, the arrow keys or a drag. Tap water to set a heading and tap an enemy to focus fire. Hold **Space** or **Volley** to keep shooting. Use **Q** for a mortar strike, **Shift** for a burst of speed and a ram, **F** for repairs, **T** for escort orders, and **Y** to zoom. Sail over chests to recover hull. Red rings mark incoming fire. Upgrade your hull, guns and escort count at the shipyard.

**On shore** a successful landing or dungeon exit places you on the island. During a landing use **V** to rally and call in fire from the fleet. Blue rings mark friendly strikes. Use **T** for formations. In each dungeon, clear the watch, solve the lock, defeat the guardian and collect the relic. Tap the objective to pursue a foe or find the next puzzle marker.

**At the treaty table** annex a port for gold or offer a charter for supplies. The choice is permanent. Settle three ports to reveal Nacreon. Take the song home to Briar Glen after the last treaty. Reopen Mara’s log to read the completed chapters. Replays grant no second completion reward. Reloading during an expedition restarts the current battle or chamber.

## The Age of Conquest

Press **N** or tap **Conquest**. **Grand battle** puts you straight into a field engagement. For the story, build the lodge in Briar Glen and use **G** to travel through Crownstead. Pick Valdoria or Stormhaven on the lower rows of the atlas.

1. Talk to the ruler, awaken three shrines, and defeat the guardian. Tap the quest to follow the current objective. A live contract takes priority until you turn it in or abandon it.
2. Return to the ruler. An alliance brings higher starting loyalty. A siege lets you install a governor under your own banner. Either choice unlocks six regional soldiers and their recruitment.
3. Open **Conquest → Story** for 26 milestones across the six courts and eight dungeons. The local boards carry 30 optional contracts. Finish a contract at the same board to earn influence, essence and gold.
4. In Ashenmoor, investigate the general’s betrayal, silence the Choir and descend to the Abyssal Throne after settling all six courts. The final choice is permanent. A majority of alliances or conquests opens the corresponding ending. The sea pact is always available.

| Kingdom | Guardian | Local dungeon | Regional unit |
| --- | --- | --- | --- |
| Valdoria | Gilded Colossus | Crimson Citadel | Lancer |
| Drakenshold | Ignaroth | Dragonbone Caverns | Dragoon |
| Frostgard | Fenrath | The Frozen Abyss | Huskarl |
| Sylvaris | Queen Nythera | Temple of the Eternal Moon | Warden |
| Ashenmoor | Hollow Titan | The Obsidian Labyrinth | Revenant |
| Stormhaven | Tempest Sovereign | The Drowned Kingdom | Marine |

![The Abyssal King unleashes a violet volley](docs/abyssal.webp)

**Sieges.** Select a ram for strong manual strikes, a tower for cover, a trebuchet for automatic bombardment, or ladders to shorten the breach and bypass part of the guard. Use **E** beside both towers and then the gate. Keep your host alive while crossing the courtyard. Defeat the royal guard and hold the standard for four seconds. Scout the court before battle or earn Ivo’s trust for a chance to negotiate. Withdrawing ends the attempt. A reload restarts the current stage.

**Command.** Your blue troops fight in three divisions. Tap the troop count to change individual orders. **T** cycles all three together. Rally near wounded soldiers and watch for the second wave after seven seconds. Local levies fill out the first ranks. Grand battles deploy 300–500 soldiers including reserves. The courtyard has a smaller force. Survivors and casualties reset after a battle, while recruitment, drills and army experience persist.

**Governance.** Use the six court cards to set taxes, trade, scout, appoint governors, or strengthen garrisons. Dawn brings tribute and payroll. Increasing taxes costs loyalty. A threat gives you two days to intervene. A garrison plus ten points per fort level automatically holds at 35 or more. A lost kingdom can be reclaimed at court.

**Combat.** Buy and train a horse at the stables. Gallop into a group with a lance, or switch to a bow and keep moving. The armory offers eight more weapon classes beyond the original three, four enchantments, and three equipment slots. Choose a specialization for its ultimate. Leveling grants two points for passive skills across all four trees.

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
| Conquest | N | Conquest button |
| Mount or dismount | H | Skills menu |
| Heavy spin, leap, block | X, L, U | Skills menu |
| Ultimate | O | Skills menu |
| Trained weapons | 4–9, 0, minus | Armory |
| Tactical zoom | Y | Troop count → Tactical view |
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

The Age of Conquest uses `src/army.ts` for troops and orders, `src/expedition.ts` for siege and dungeon progression, `src/conquest.ts` for state and government, `src/chronicles14.ts` for contracts, and `src/ageUi.ts` and `src/ageView.ts` for the interface and visuals.

Tides of Dominion adds `src/sea.ts` for fleet movement and combat, `src/harbor.ts` for the campaign and epilogue, `src/ocean.ts` for naval rendering and `src/delve.ts` for the island dungeons.

The Last Lighthouse adds `src/ports.ts` for the island stories and routes, and `src/archipelago.ts` for exploration, investigation and the final choice.

Run `npm test` for simulation coverage of all seven campaigns, including save migration, battlefield commands, contracts, bosses, siege checkpoints, and endings. With the dev server running on port 3000, run the browser checks in a second terminal.

```sh
npx playwright install chromium
npm run e2e
npm run e2e:conquest
npm run e2e:tides
npm run e2e:lighthouse
npm run e2e:startup
npm run e2e:ferry
npm run e2e:knock
npm run offline
npm run e2e:offline
npm run benchmark
```

Set `CHROME_PATH` to use an installed Chromium executable. To test another build, pass its URL to `npm run e2e -- <url>`. The startup check holds back one sprite sheet and verifies the loading screen, first attack and audio playback. The ferry check starts just before the beacon choice. It covers both rescue routes, reloads, animated sea frames, stereo output and mute. Playwright writes screenshots to `test-results/`.

## Assets

The original environments, character sprites, props and inventory art were generated for Emberfall with OpenAI Image Generation. The forest ambience and effects were generated with Sound. The interface uses Pixelify Sans, IBM Plex Sans and Lucide. See [third-party notices](public/THIRD-PARTY-NOTICES.txt).
