# Missing art

79 pictures the game lacked; 17 are done (marked **Done** below), 62 to go. Prompts, one per picture, ready to paste: [prompts.md](prompts.md).

Every event, ruin and wreck card shows a picture borrowed from an agent, building, tribe or ship (`packages/web/tools/art.py`, `EVENTS`), and 15 groups of two or three cards share one picture. The nine King's tactics all print the Royalist painting. Benedict Arnold shows Edward Colston's portrait. Militia and Mercenary borrow the Patriot painting and Scotland's Highlander.

## How to generate

The prompts are written for Nano Banana, as plain narrative text, which is the form Google's guide recommends.

1. Open [prompts.md](prompts.md) and take one prompt.
2. Attach the pictures listed as its references. The prompt tells the model to take only rendering, colour and grain from them, not their composition.
3. Paste the prompt text as it is.
4. Save the result at the path given (PNG, full size).

Each prompt is built around one idea and one viewpoint, so the cards don't all come out as "a person standing in a landscape". [prompts.json](prompts.json) holds the same prompts for scripts.

Picture shapes:

- **Portraits** (Founding Fathers), 2:3, 1024 × 1536: head and shoulders in the upper half, eyes at about 30% of the height.
- **Figures** (war cards), 2:3, 1024 × 1536: the character in a scene of their own, face and hands in the top 60%.
- **Scenes** (events, ruins, wrecks, tactics), 3:4, 1536 × 2048: the action between 15% and 55% of the height. The screen crops these to 4:3 or 16:9 around the upper middle, and the printed card covers the bottom 40% with text.
- **Endings**, 3:4: the action in the left 70%, because the right edge fades into the text panel.

### Priority 1: wrong or shared picture on a card that matters (12)

| Picture | Deck | Uses now |
|---|---|---|
| Benedict Arnold `benedict_arnold` | Founding Father | **Done** |
| Militia `militia` | War card | **Done** |
| Mercenary `mercenary` | War card | **Done** |
| Line Infantry `line_infantry` | King's tactic | **Done** |
| Ships of the Line `ships_of_the_line` | King's tactic | **Done** |
| Native Scouts `native_scouts` | King's tactic | **Done** |
| Hessian Mercenaries `hessian_mercenaries` | King's tactic | **Done** |
| Surprise Assault `surprise_assault` | King's tactic | **Done** |
| Siege Artillery `siege_artillery` | King's tactic | **Done** |
| Loyalist Militia `loyalist_militia` | King's tactic | **Done** |
| Extended Supply Lines `extended_supply_lines` | King's tactic | **Done** |
| Gentleman's War `gentlemans_war` | King's tactic | **Done** |

### Priority 2: events (a big card every round) (22)

| Picture | Deck | Uses now |
|---|---|---|
| Sugar Act `sugar_act` | Event | the Custom House building |
| Silver Fleet `silver_fleet` | Event | the galleon unit picture (shared with Sunken Galleon) |
| Seven Years War `seven_years_war` | Event | the Soldier agent picture |
| The Great Awakening `the_great_awakening` | Event | the Church building |
| Smallpox Epidemic `smallpox_epidemic` | Event | the Iroquois tribe portrait |
| Stamp Act `stamp_act` | Event | the Newspaper building |
| Atlantic Storms `atlantic_storms` | Event | the caravel unit picture (shared with Shipwreck) |
| Pontiac's Rebellion `pontiacs_rebellion` | Event | the Cherokee tribe portrait (shared with Natives' Ambush) |
| Broken Treaties `broken_treaties` | Event | the Sioux tribe portrait (shared with Warrior Burial) |
| Black Market `black_market` | Event | the Smuggler agent picture (shared with two other cards) |
| Starving Time `starving_time` | Event | the Colonist agent picture |
| Prison Ships `prison_ships` | Event | the Criminal agent picture |
| Common Sense `common_sense` | Event | the Politician agent picture (shared with two other cards) |
| Industrial Boom `industrial_boom` | Event | the Factory building |
| Salem Witch Trials `salem_witch_trials` | Event | the Puritan agent picture |
| Mutiny `mutiny` | Event | the Sailor agent picture (shared with Man Overboard) |
| Sacred Forest `sacred_forest` | Event | the Neophyte agent picture (shared with Guide) |
| El Dorado Rumors `el_dorado_rumors` | Event | the Inca tribe portrait (shared with Stone Wall) |
| Slave Rebellion `slave_rebellion` | Event | the Slave agent picture (shared with Slave Ship) |
| Treaty of Paris `treaty_of_paris` | Event | the Negotiant agent picture (shared with Message in a Bottle 1) |
| The Boston Tea Party `the_boston_tea_party` | Event | the Docks building (shared with Calm Seas) |
| Pirate Blockade `pirate_blockade` | Event | the privateer unit picture (shared with Pirate Ambush) |

### Priority 3: ruins and wrecks (drawn when exploring) (40)

| Picture | Deck | Uses now |
|---|---|---|
| Natives' Ambush `natives_ambush` | Ruins | the Cherokee tribe portrait |
| Predator's Lair `predators_lair` | Ruins | the Trapper agent picture |
| Golden City `golden_city` | Ruins | the Aztec tribe portrait |
| Silver Mines `silver_mines` | Ruins | the Miner agent picture |
| Survivor `survivor` | Ruins | the Adventurer agent picture |
| Abandoned Fort `abandoned_fort` | Ruins | the Fort building |
| Hidden Granaries `hidden_granaries` | Ruins | the Farmer agent picture |
| Smugglers' Cave `smugglers_cave` | Ruins | the Smuggler agent picture (shared with two other cards) |
| Mere Rumors `mere_rumors` | Ruins | the Scout agent picture |
| Native Burial `native_burial` | Ruins | the Apache tribe portrait |
| Desecrated Burial `desecrated_burial` | Ruins | the Comanche tribe portrait |
| Sacred Totem Circle `sacred_totem_circle` | Ruins | the Tupi tribe portrait |
| Guide `guide` | Ruins | the Neophyte agent picture (shared with Sacred Forest) |
| Warrior Burial `warrior_burial` | Ruins | the Sioux tribe portrait (shared with Broken Treaties) |
| Bandeirante Tracks `bandeirante_tracks` | Ruins | the Conquistador agent picture |
| Stone Wall `stone_wall` | Ruins | the Inca tribe portrait (shared with El Dorado Rumors) |
| Protective Amulet `protective_amulet` | Ruins | the Pueblo tribe portrait |
| Defiled Shrine `defiled_shrine` | Ruins | the Arawak tribe portrait |
| Lost Tomb `lost_tomb` | Ruins | the Mapuche tribe portrait |
| Trail Marker `trail_marker` | Ruins | the Caribs tribe portrait |
| Shipwreck `shipwreck` | Wreck | the caravel unit picture (shared with Atlantic Storms) |
| Sunken Galleon `sunken_galleon` | Wreck | the galleon unit picture (shared with Silver Fleet) |
| Man Overboard `man_overboard` | Wreck | the Sailor agent picture (shared with Mutiny) |
| Floating Cargo `floating_cargo` | Wreck | the fluyt unit picture (shared with Plague Ship) |
| Plague Ship `plague_ship` | Wreck | the fluyt unit picture (shared with Floating Cargo) |
| Drifting Frigate `drifting_frigate` | Wreck | the frigate unit picture (shared with Treacherous Reefs) |
| Pirate Ambush `pirate_ambush` | Wreck | the privateer unit picture (shared with Pirate Blockade) |
| Sea Charts `sea_charts` | Wreck | the Navigator agent picture |
| Smugglers' Cache `smugglers_cache` | Wreck | the Smuggler agent picture (shared with two other cards) |
| Surviving Crew `surviving_crew` | Wreck | the Captain agent picture |
| Treacherous Reefs `treacherous_reefs` | Wreck | the frigate unit picture (shared with Drifting Frigate) |
| Slave Ship `slave_ship` | Wreck | the Slave agent picture (shared with Slave Rebellion) |
| Gutted Hull `gutted_hull` | Wreck | the Shipyard building |
| Calm Seas `calm_seas` | Wreck | the Docks building (shared with the Boston Tea Party) |
| Capricious Official `capricious_official` | Wreck | the Politician agent picture (shared with two other cards) |
| Lost Relic `lost_relic` | Wreck | the Priest agent picture |
| Message in a Bottle 1 `message_in_a_bottle_1` | Wreck | the Negotiant agent picture (shared with Treaty of Paris) |
| Message in a Bottle 2 `message_in_a_bottle_2` | Wreck | the Politician agent picture (shared with two other cards) |
| Message in a Bottle 3 `message_in_a_bottle_3` | Wreck | the Fisherman agent picture |
| Rich Reefs `rich_reefs` | Wreck | the Corsair agent picture |

### Priority 4: endings (screen only) (5)

| Picture | Deck | Uses now |
|---|---|---|
| Independence `patriot_won` | Ending | **Done** |
| Your colonies stand `patriot_placed` | Ending | **Done** |
| The rebellion fails you `patriot_lost` | Ending | **Done** |
| Long live the King `loyalist_won` | Ending | **Done** |
| The Crown's cause is lost `loyalist_lost` | Ending | **Done** |

## Where new pictures go

Save the full-size PNG at the path the prompt gives, then run `uv run --with pillow python packages/web/tools/art.py` to make the web sizes. Print and the rulebook read the same files.

- **Founding Fathers, war cards**: `assets/Founding Fathers/`, `assets/Agents/`. Picked up as they are.
- **King's tactics**: `assets/Tactics/<id>.png`. Picked up as they are (`art.tactic` in `print/model.ts` and `packages/web/src/data.ts`).
- **Endings**: `assets/Endings/<id>.png`. Picked up as they are (`ENDINGS` in `packages/web/src/ui/ending.ts`).
- **Events, ruins, wrecks**: `art.py` still builds `art/event/<id>.webp` from the stand-ins in its `EVENTS` map. It needs to read `assets/Events/{Global,Ruins,Wrecks}/<id>.png` first.
- The war notice in `packages/web/src/ui/notices.ts` shows `seven_years_war`. Once that card has its own recruiting scene, the notice should show `role/rivalry` instead.

New art comes out both too dark (night scenes) and too pale (fog, skies). Ours has its darkest 5% at about 0.20, a median of 0.57–0.62, its brightest 5% at about 0.90 and saturation about 0.27. Correct with a tone curve that keeps true blacks: lifting the black point makes pictures milky.

Workshop shows the Blacksmith's Shop. That is a fair match, so it is not on the list.
