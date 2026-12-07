# Rules specification

The board-game rules as the engine implements them (`rules/`, ruleset `board`). Each rule has an ID used in code and tests. Numbers are ruleset values; `setting` names the value to change. Why a rule is what it is: [decisions.md](decisions.md).

## Vocabulary

| Term | Russian | Meaning |
|---|---|---|
| Agent | агент | A card played for an action; also a fighter |
| Ship, Pawn | корабль, пешка | Each player's two map tokens |
| Cell / Fragment | клетка / фрагмент | One map square / a 3×3 tile revealed at once |
| Settlement / Tribe | поселение / племя | A native village / its people; a tribe may have several |
| Hostility 💢 | враждебность | 0–5, shared by a tribe |
| Warehouse / Hold | склад / трюм | A player's store / the ship's cargo |
| Pier / Salon | причал / салон | Agents for hire / Founding Fathers on offer |
| Royal Army 🟥 | Королевская армия | The King's cubes |
| Education | 👒 / 📖 / 🎓 | None / basic / higher |

Resources: food 🟦 (🐟), timber 🟫 (🪵), crops 🟩 (🌿, cash crops and fur), goods 🟧 (📦), silver ⬜ (🪙). Special: bells 🔔, crosses ✝️, gold 🟡.

## S. Setup

| ID | Rule |
|---|---|
| S-1 | 1–5 players. Each takes a nation and its starting deck (its unique agent plus common agents taken from the agent deck), a ship with the pawn aboard. The first player takes 4 🟡, each next player clockwise 1 🟡 more (DD-214). No two players take nations of one colour |
| S-2 | The map is 16 random fragments of 74, 4×4, face down, north up |
| S-3 | Around the 12×12 map: a ring of open sea, then a ring of Europe cells |
| S-4 | Unique and native agents stay out of the agent deck. Converts form their own pile of 4 |
| S-5 | Pier: 5 stacks of different agents; a duplicate goes on its own stack and drawing goes on |
| S-6 | Salon: 5 Fathers face up. Buildings: 5 of each basic one, 1 of each improvement |
| S-7 | Prices: food 1, timber 1, crops 3, goods 7, silver 5. Range 0–7 |
| S-8 | The tax equals the round number |
| S-9 | Ships start on free Europe cells, picked in turn order. The first player is random |

## T. Round

| ID | Rule |
|---|---|
| T-1 | **Draw** up to 5 agents. An empty deck is refilled from the discard, also mid-draw |
| T-2 | **Actions** clockwise, one card per turn. Passing ends your round; keep or discard any cards left |
| T-3 | A player with no cards must pass |
| T-4 | **Event** when all have passed (V) |
| T-5 | **Tax:** pay it for +2 🔔, or refuse: +🟥 by the King's power chosen before the game, 1 easy, 2 normal, 3 hard, 4 extreme; +1 🟥 more at 2 players, +2 solo (DD-210, DD-215, DD-216). Who cannot pay refuses |
| T-6 | **End:** check for war (W-1), advance the round, pass the first-player marker left |
| T-7 | A warehouse over capacity (F-5) is cut back at once, by its owner's choice |
| T-8 | Every action takes an agent, recruiting too |

## P. Playing a card

| ID | Rule |
|---|---|
| P-1 | Any agent takes any standard action and applies its bonus |
| P-2 | Criminals and slaves only produce or supply (DD-223). They count 1 as battle support and may be discarded to pay a card cost |
| P-3 | The played card goes to the discard |
| P-4 | Removal effects never take a collection below 4 agents |

## M. Movement and exploration

| ID | Rule |
|---|---|
| M-1 | 5 💨 per move action, shared by ship and pawn in any order. Eight directions |
| M-2 | Entry cost: ocean, grassland 1; forest, desert, tundra 2; mountains all remaining (at least 1) |
| M-3 | Ships stay on water, the pawn on land unless aboard. One token per cell, except a pawn aboard |
| M-4 | The pawn may enter its own colony; no token enters a settlement or a foreign colony |
| M-5 | **Explore** (1 💨): reveal a face-down fragment the token's cell touches, by side or corner (`explore.diagonal`) |
| M-6 | On reveal, ruins and wrecks are marked, while markers of that kind remain (`markers`); settlements are placed (N-1) |
| M-7 | **Load / unload** (1 💨 per operation, any amount) between hold and warehouse, next to an own colony |
| M-8 | **Landing / boarding** costs the entered cell, like any move |
| M-9 | The hold has 4 slots: 1 per resource, 1 for the pawn, 1 per damage |
| M-10 | A damaged ship cannot move or attack |
| M-11 | Entering an unexplored ruin or wreck triggers it (X). "Ends its move" ends the whole action |
| M-12 | A pawn sent back goes aboard its own ship; cargo that no longer fits is discarded |
| M-13 | A ship sent to Europe goes to the nearest free Europe cell, with its pawn and cargo |
| M-14 | A damaged ship goes to Europe, or, with a shipyard, next to an own colony fully repaired |

## F. Colonies

| ID | Rule |
|---|---|
| F-1 | Up to 3. The first is free, each other costs 5 🟦 |
| F-2 | Founded by the pawn on its land cell, map edge allowed; not next to a colony or settlement (diagonals too); touching ocean linked to Europe by revealed water |
| F-3 | Colonies are never removed; only the war takes them |
| F-4 | Warehouse, buildings and Fathers belong to the player and serve all colonies |
| F-5 | Warehouse capacity 6, or 12 with the warehouse building |

## A. Actions in Europe

The ship must be on a Europe cell, unless stated.

| ID | Rule |
|---|---|
| A-1 | **Trade:** sell any resources from the hold at the current price. Sold cubes go on that resource's demand track (size = players) |
| A-2 | Each time a track fills, the price drops by 1 and the track keeps the excess. One sale is all at the old price |
| A-3 | **Hire** 1 or 2 different agents from the pier to the discard, or discard and refill the whole pier |
| A-4 | Discarded pier cards form the common discard, reshuffled into an empty agent deck |
| A-5 | **Propaganda** (ship anywhere): take up to 2 Fathers for their 🔔 |
| A-6 | **Repair** 1 damage. With a shipyard: all damage, next to an own colony |
| A-7 | **Recruit** (ship anywhere): spend ✝️, at least the round number, look at that many top agents, keep one or none; the rest go to the bottom |

## C. Combat

| ID | Rule |
|---|---|
| C-1 | Attack an adjacent cell with an agent of the right 🗡️ (pawn or ship; the captain both) |
| C-2 | Both sides secretly add hand cards; the defender may add the top card of their deck unseen |
| C-3 | Strength = cards (the played one too) + matching 🗡️ + terrain and other bonuses |
| C-4 | Each side uses its own token's 🗡️ (ship or pawn); bombardment takes the higher. Terrain bonuses look at the fighter's cell |
| C-5 | Attacker not stronger: nothing happens. Else roll the die once per point of difference (DD-230); each 5–6 is 1 damage |
| C-6 | A beaten pawn goes back aboard (M-12). Tokens are never destroyed |
| C-7 | **Ship vs ship:** each damage fills a hold slot (max 4); the loser goes as M-14. The winner takes cargo up to its free space; a pawn takes none |
| C-8 | **Colony:** defence +1, terrain, stockade +1, fort +2. Each success takes 1 resource or destroys 1 cheapest building. The pawn then goes to its nearest colony, or aboard; a bombarding ship stays |
| C-9 | Landing attack −1; pawn against ship −1 |
| C-10 | **Bombardment** (cannoneer, or any 🗡️ agent with de Ruyter): ship vs land or pawn vs ship, no penalty |
| C-11 | A won fight gives +1 🔔 |
| C-12 | No combat on Europe cells |
| C-13 | All committed cards go to their owners' discards |

## R. Colony actions

| ID | Rule |
|---|---|
| R-1 | **Produce** 1 resource from the colony's cell or an empty neighbour (no colony, settlement or token) |
| R-2 | Forest timber, grassland crops, mountains silver, ocean food; desert and tundra nothing |
| R-3 | Ocean gives 1 🟦; worked through docks +1. Fish bonus +1, fisherman +1: up to 4 |
| R-4 | A cell bonus adds +1 to its resource, and allows it where the terrain yields nothing (1 in total) |
| R-5 | Agent and Father bonuses add to matching production. Cossack and trapper also produce where the terrain yields nothing: cossack 2 🌿 on tundra, trapper 2 🌿 in forest |
| R-6 | Cane Planter: +2 🌿 on grassland |
| R-7 | **Work a building:** one per action; the agent's education must reach the building's. Cells and buildings may be reused |
| R-8 | Workshop 1 🌿 → 1 📦, factory 1 🌿 → 2 📦; bonuses add output. An improvement is a separate building |
| R-9 | **Build:** pay 🪵; at most 6 buildings, one of each. An improvement needs its basic building |
| R-10 | **School / university:** the agent leaves the collection (B-10) and is replaced in the discard by a profession it teaches, from the deck, common discard or pier. School: any agent → 📖 profession; university: 📖+ agent → 🎓 profession. Never a nation's or native one |
| R-11 | **Custom house:** sell from the warehouse as in Europe (A-1) |
| R-12 | **Supply:** pay 1 🟦, draw 1 card |
| R-14 | **Smuggling** (smuggler): sell 1 warehouse resource at price −1, outside the demand track |
| R-15 | Crosses cap at 15; bells have no cap |

## N. Natives

| ID | Rule |
|---|---|
| N-1 | A revealed village belongs to the tribe printed on its tile (DD-217) and takes a card of that tribe, up to 6 settlements; with no card of the tribe left it is plain terrain. Destroyed ones free no slot |
| N-2 | Settlements are numbered 1–6 as they appear; events use the numbers |
| N-3 | A tribe's later settlement joins at its current hostility |
| N-4 | Native actions need the pawn or ship next to the settlement |
| N-5 | **Gift** 1 warehouse resource: hostility falls by its Europe price. At 0 the settlement allies with the giver, if it has no ally |
| N-6 | **Preach:** pay ✝️ equal to hostility; gain a Convert; hostility +1, population −1. At 0 the settlement disappears, no loot |
| N-7 | **Attack:** the settlement defends with terrain + 1. A win: optional Convert, +1 🔔, population −1; the last one gives loot. Any attack sets hostility to 5 |
| N-8 | Loot goes to the warehouse; gold to the player |
| N-9 | **Alliance** (any agent): hostility 0–1, settlement not allied, a nation token left (6 a nation; it lies on the tribe card while the alliance lasts). Ends at hostility 4–5. John Smith allies with every free settlement at 0–2 |
| N-10 | No Convert left: none gained, no preaching |
| N-11 | **Activation of settlement N** hits the owner of the nearest colony: hostility 0–2 gives 1 🟦, 3 nothing, 4–5 a raid. No such settlement or colony: nothing |
| N-12 | **Raid** on the nearest colony (ties by turn order): discard 2 resources or lose 1 building. A stockade keeps the buildings; a fort stops raids. Too little to give: lose all resources |
| N-13 | Pocahontas: hostility counts 1 lower for her owner, also when a gift makes an alliance (1 is enough) |
| N-14 | A settlement revealed next to a colony is placed as usual |

## B. Founding Fathers

All 34 work as printed. Clarifications:

| ID | Rule |
|---|---|
| B-1 | At most 4 (Jefferson: 6). The salon refills after the action |
| B-2 | Sepúlveda: 2 slaves, as many as remain |
| B-3 | Equiano: each slave goes to the common discard for the top agent of the deck and +1 🔔. P-4 does not apply |
| B-4 | Las Casas: no attacks on natives; 2 🏅 per allied settlement at the end (stacks with Minuit) |
| B-5 | Franklin and Whitney add to every matching production. Hooker and Squanto give ✝️ and 🐟 once. Rolfe: your 🌿 sales skip the demand track. Cabral: your ship always counts as in Europe |
| B-6 | Champlain: any revealed legal cell, within the limit of 3; on a ruin, its marker is removed and no ruin card drawn |
| B-7 | Jefferson: the cheapest Father in the salon (ties: owner's choice) |
| B-8 | Kościuszko: +1 for a stockade, +1 for a fort; Siege Artillery does not cancel it |
| B-9 | Arnold works only for the loyalist |
| B-10 | A removed card goes to the common discard; Converts to their pile; unique agents out of the game |

## V. Events

| ID | Rule |
|---|---|
| V-1 | 22 cards, one per round, no reshuffle |
| V-2 | Effects resolve in printed order; players act in turn order |
| V-3 | "Most" and "Fewest": a tie picks nobody, and that part of the event does not happen (DD-224). Most with all at 0: nothing |
| V-4 | Stock counts the warehouse, not the hold |
| V-5 | Price changes stay within 0–7 and leave the demand track |
| V-6 | "May" effects go round in turn order; joint ones (Great Awakening) are secret and simultaneous |
| V-7 | Settlement activation comes last |
| V-8 | 🟥 "per player" counts every player |
| V-9 | "Add an agent": from the agent deck or common discard. "Remove from the top of your deck": refill first. P-4 applies |
| V-10 | Great Awakening: chapel and church together. Stamp Act: 1 🔔 for town hall or newspaper. Sacred Forest: most timber, else (nobody has timber) most buildings |
| V-11 | Smuggling events sell from the warehouse at market price, no bonuses |

## X. Ruins and wrecks

| ID | Rule |
|---|---|
| X-1 | A pawn entering a ruin draws a ruin card; a ship entering a wreck draws a wreck card. The marker goes |
| X-2 | Used cards are reshuffled when the deck runs out |
| X-3 | An option needs its cost and requirement met; none possible: nothing |
| X-4 | "An agent with 🗡️" or a scout: the agent played for the move, or one discarded from hand |
| X-5 | A scout ignores 💀 effects, for the ship too |
| X-6 | "Nearest settlement": straight distance, ties by choice; none: skipped |
| X-7 | Bell and cross losses stop at 0; bell costs must be affordable |

## W. War of Independence

| ID | Rule |
|---|---|
| W-1 | Starts after the tax when a player has 20 🔔 or round 10 ends |
| W-2 | The loyalist has the fewest 🔔, however many (DD-225); a tie means none. No loyalist below 3 players (`war.loyalistFrom`). The loyalist takes the first-player marker; the whole war goes clockwise from the first player (DD-227) |
| W-3 | Draw one King's tactic |
| W-4 | Royal Army = all 🟥 plus the tactic. Each settlement at hostility 4–5 puts 🟥 equal to its population on the nearest patriot colony |
| W-5 | The war is fought on the colony slots of the nation boards. Each patriot colony gets ⌊🟥 ÷ patriot colonies⌋; the rest go one each by most 🔔 (ties: nearer the first player, DD-226), colony 1 first |
| W-6 | **Troops**, clockwise from the first player: take your whole agent pool as a hand; 1 Brave (🗡️ 2) per allied settlement; patriots may swap an agent without 🗡️ for Militia (🗡️ 1) for 1 🔔; anyone buys Mercenaries (🗡️ 1) for 5 🟡. 18 of each |
| W-7 | **Placing**, clockwise from the first player until all pass: cards face down on a colony slot. Loyalist: any slot. Patriot: own slots or the loyalist's, never another patriot's. Stacks on enemy slots carry a nation token: a new enemy slot needs one left (6 a nation, less those on allies' cards); without, only own slots and enemy slots already attacked |
| W-8 | Washington: 2 swaps per 🔔. Revere: up to 4 free swaps. Loyalist Militia tactic: 1 free Militia per ✝️ |
| W-9 | Patriot colony attack: 1 per 🟥 + tactic + loyalist cards' 🗡️. Card count adds nothing |
| W-10 | Defence: 1 + terrain + buildings + own cards' 🗡️ (DD-219: the owner's tokens no longer count). A loyalist colony is attacked by patriot cards' 🗡️, without the tactic |
| W-11 | A slot with no enemy cubes or cards is not attacked |
| W-12 | Attack higher: roll one die per point of difference, however many (DD-231); any success and the colony falls |
| W-13 | A fallen patriot colony goes to the loyalist if their 🗡️ beat the Royal Army (die roll on a tie), else to nobody. A fallen loyalist colony goes to the patriot with most 🗡️ there (die roll on a tie) |
| W-14 | Tactics apply as printed. Loyalist Militia does nothing without a loyalist |
| W-15 | Sieges resolve from the first player's colony 1 clockwise; the order changes nothing |

### Scoring

| ID | Rule |
|---|---|
| W-20 | Patriot: 6 per colony held, 1 per 3 🔔. Loyalist: 4 per colony, taken ones too, no 🔔 |
| W-21 | Everyone: 1 per 5 agents (war cards too), 1 per 4 🟡 (Fugger 3), 1 per 3 ✝️, 1 per building, 1 per Father, plus card bonuses. Round down |
| W-22 | A nation with no colony after the war scores 0. The winner holds a colony and has the most points; ties: gold, then ✝️ (DD-229), then agents, then shared |
| W-23 | Nobody qualifies: the Crown wins. Solo: win by holding a colony |
| W-24 | A loyalist colony taken by a patriot scores for them as their own |

## Settings that choose a reading

| Setting | Value | Alternative |
|---|---|---|
| `activation.giftMaxHostility`, `raidMinHostility`, `gift` | 2, 4, 1 | 1–3, 3–5, 0–2 |
| `natives.preachMin` | 0 | 1 |
| `damage.sendsToEurope` | true | false |
| `ring.openSea`, `ring.europe` | 1, 1 | 0, 1 |
| `propaganda.maxFathers` | 2 | 1 |
| `cargo.costPer` | operation | unit |
| `combat.countPlayedCard`, `supportFromCriminalSlave` | true | false |
| `combat.diceCap` | none | 10 |
| `europe.safe` | true | false |
| `explore.diagonal` | true | false |
| `production.emptyMeans` | noToken | noForeignToken |
| `war.refStrengthIncludesTactic` | true | false |
