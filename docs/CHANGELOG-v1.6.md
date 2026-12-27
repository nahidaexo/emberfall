# Emberfall 1.6 · The Last Lighthouse

## A name in the fold

After the last voyage, Mara sent her list of missing sailors downriver in a paper boat. It came back with a new name. A glass bearing from an observatory, a rivet from a sun forge and a letter that never reached its reader point to a child the Hollow Bell could never find.

Explore Vespera, Cinnabar and Kestrel in any order. The ship’s log in the Harbor keeps your leads together. Take Mara’s song home at the end of **Tides of Dominion** and settle all three eastern ports to open Halcyon. The final decision changes who can find the island. Visit Bram afterward to see what it means for Briar Glen.

## Eight walkable shores

![The eight ports in the Harbor](archipelago.webp)

The atlas now tracks 24 regions. **Harbor (F2)** and **Atlas (G)** share a sea chart. Pick an unexplored port, take the helm with movement keys or a drag, and use **Dock** or **E** when close. You can sail freely between ports, change course in **Fleet**, collect cargo and fight patrols on the crossing. Selecting a discovered port from shore takes you straight there.

Each port has a ruler, three clues, patrols, a hearth, a cache and a dungeon entrance. Your successful landings and dungeon exits in the original four island campaigns now leave you on their shores. Help the people of Solcara, Skeld, Viridane and Nacreon to recruit a pilot from each port. The pilots are optional.

## Fleet actions and guardians

| Shore | Battle | Dungeon | Guardian |
| --- | --- | --- | --- |
| Vespera | Two waves of 14 cutters | Align four stars in the Orrery of Ash | Astra tightens a rotating star pattern |
| Cinnabar | Three batteries protected by 18 ships | Cool the paired vents in the Red Kiln | Ferrum alternates a charge with lines of fire |
| Kestrel | Two flagships among 21 ships | Follow the lanterns in the Shrine of Falling Paper | Sumi cuts across the room and scatters ink |
| Halcyon | The admiral and 26 escorts | Carry the three memories through the Last Lighthouse | Aureon sweeps two spirals across the floor |

Press **V** or tap **Broadside** to coordinate allied fire every 11 seconds. Your flagship starts each new battle with eight escorts. Three shipyard upgrades, four pilots and three autonomous ports can raise that to 18 escorts by the first confrontation with Admiral Vale. A free Halcyon contributes another ship on replay.

![Aureon signals an attack at the lighthouse](aureon.webp)

New island landscapes, four dungeon interiors and 16 guardian poses accompany the story. Watch for the wind-up before a charge and a second attack pattern below half health. Rowan leaves a short trail when dodging. A broadside sends rings across the sea as each allied gun fires. Reduced motion turns off the new trails, rings and drifting weather effects.

## Rewards and saves

- Each first victory at sea or in a new vault grants 140 XP, 80 gold, three tonics and four essence. Replays preserve your treaties and award no second completion bonus.
- Annex a new port to earn 24 gold at dawn. Grant autonomy to receive two tonics at dawn and an escort in the new fleet actions. Both terms are permanent.
- The last choice grants 12 attack. Your treaties and your decision at the Hollow Bell affect the ending.
- Existing saves continue at the same browser address. Open-sea crossings preserve course, ship positions and hulls, cargo, repairs and orders. In-flight projectiles and cooldowns reset. Instanced battles and dungeon chambers restart at their current checkpoint.

## Verification

Run `npm test` for simulations, including both endings. With the dev server on port 3000, run `npm run e2e:lighthouse` for desktop and touch emulation. Run `npm run offline` followed by `npm run e2e:offline` to serve only the standalone HTML on a temporary loopback port and check that the ending, chart and sailing need no external files.

[Return to the campaign guide](../README.md#the-last-lighthouse)
