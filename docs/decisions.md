# Decisions

The tracker for rule changes and design choices. A change reaches `rules/` only by the designer's choice (`pnpm rules apply | drop`, which adds a line to the log below). Every item has one status: Applied (in the rules now), Open (awaiting the designer) or Rejected (dropped, or applied and later replaced). Open items list their evidence; candidates are the overrides of [`rulesets/proposed.json`](../rulesets/proposed.json), with evidence from `pnpm proposals 400` → `out/proposals.md`. Details live in `rules/`, [rules-spec.md](rules-spec.md), the lab reports in `out/` and git history.

## To adopt a change

1. `pnpm rules apply proposed <id>` (or Design bench → Export → Into the rules): writes `rules/`, rebuilds, logs here.
2. Update the printed texts it lists (`pnpm rules todo`), then `pnpm rules:review`.
3. `pnpm rulebook`.

## Log

| ID | Status | Description |
|---|---|---|
| DD-1 | Applied | "Активация индейцев: 🛖 N" activates settlement N |
| DD-2 | Applied | Solo has no loyalist |
| DD-3 | Applied | Buildings belong to the player and serve all colonies |
| DD-4 | Applied | A sale may fill the demand track several times; price changes from the next trade |
| DD-5 | Applied | "Среднее" education is basic 📖 |
| DD-6 | Applied | Where sources disagree, the spreadsheet is correct |
| DD-7 | Applied | Outdated component exports are ignored |
| DD-8 | Applied | Write the PRD before building |
| DD-9 | Applied | The PC version may look like a PC 4X and must be easy to tweak |
| DD-10 | Applied | PC rules follow board rules and must stay convertible |
| DD-11 | Applied | Activation hits the nearest colony's player: hostility 0–2 gives food, 3 nothing, 4–5 raid |
| DD-12 | Applied | Map: inner ring open sea, outer ring Europe |
| DD-13 | Rejected | Tax track 0–25; price cap 5 (replaced by DD-183, DD-174) |
| DD-14 | Applied | Ocean cells give 1 food; docks +1 |
| DD-15 | Applied | The warehouse is shared by all the player's colonies |
| DD-16 | Applied | Empty desert and tundra are intended |
| DD-17 | Applied | Sepúlveda gives 2 slaves |
| DD-18 | Applied | Spreadsheet bonus frequencies are untested |
| DD-19 | Rejected | Four-card starting decks (superseded by DD-165) |
| DD-20 | Applied | Activation with no such settlement or colony does nothing |
| DD-21 | Applied | The Cossack principle covers the Trapper and Planter |
| DD-22 | Applied | Propaganda takes up to 2 Fathers |
| DD-23 | Applied | The action card counts 1 in combat |
| DD-24 | Applied | "All patriots" stays; meant to be very rare |
| DD-25 | Applied | The spec is ahead of the source edits |
| DD-26 | Rejected | Loyalist target about 15% at 4 players (replaced by DD-175) |
| DD-27 | Applied | Numbers missing from the workbook go in a settings file |
| DD-28 | Applied | Criminals and slaves count as support in battle |
| DD-29 | Rejected | Ship and pawn move together only by embarking (replaced by DD-73) |
| DD-30 | Applied | Solo is won by keeping a colony |
| DD-31 | Applied | Docks include the fish bonus; a fisherman adds +1 |
| DD-32 | Applied | Balance later; first check the systems work |
| DD-33 | Applied | Interface direction B, painted world |
| DD-34 | Applied | Nation emblems white on the nation's colour |
| DD-35 | Applied | Map at least 80% of the screen; colony west, Europe east |
| DD-36 | Applied | Dragging an agent shows every possible action |
| DD-37 | Applied | The King's army is an exact number; no war screen |
| DD-38 | Applied | Large agent cards, full-screen Colony and Europe, Governors view |
| DD-39 | Applied | Placed agents stay visible until the round ends |
| DD-40 | Applied | Goods drawn as heaps; dragging never moves the camera |
| DD-41 | Applied | Europe is the marked outer ring of cells |
| DD-42 | Applied | Colony preview left, Europe right; options in their own menu |
| DD-43 | Applied | The tilted map (B8) is the interface |
| DD-44 | Applied | The pier shows faces; details on hover |
| DD-45 | Applied | Lifting an agent shows all hiring, building and Father choices |
| DD-46 | Applied | The Europe border is faint hatching |
| DD-47 | Applied | Mountains carry no food bonus |
| DD-48 | Applied | The interface is strict TypeScript with minimal tests |
| DD-49 | Applied | Each Royal Army cube attacks with 1 |
| DD-50 | Applied | Refusing the tax gives no bell |
| DD-51 | Rejected | Base colony defence 4 |
| DD-52 | Applied | Refusing the tax adds 1 cube, not 2 (solo unchanged) |
| DD-53 | Applied | Games ending by round 5 are covered by the "before round 8" target |
| DD-54 | Applied | A damaged ship goes to Europe, or to an own colony with a shipyard |
| DD-55 | Applied | The distance rule limits founding colonies only |
| DD-56 | Applied | Forest gives timber only |
| DD-57 | Applied | Supply stays a card swap |
| DD-58 | Applied | A 2-player game has no loyalist |
| DD-59 | Applied | The loyalist takes a fallen colony at 1 per cube; intended |
| DD-60 | Applied | Recruiting with crosses is an action |
| DD-61 | Applied | The King's army is called the Royal Army |
| DD-62 | Applied | Colonies may be founded on the map edge |
| DD-63 | Applied | Grassland gives crops only |
| DD-64 | Applied | Planter gives +1 crops |
| DD-65 | Applied | Squanto gives +1 food |
| DD-66 | Applied | Indian gives +1 food |
| DD-67 | Applied | Corn is gone; food is fish only |
| DD-68 | Applied | Farmer renamed Planter; Danish planter renamed Cane Planter |
| DD-69 | Applied | `rules/` is the one master for game data, sheet and rulebook |
| DD-70 | Applied | The Docks building is «Доки»; «Причал» is only the pier |
| DD-71 | Applied | Paying the tax gives +1 🔔 |
| DD-72 | Applied | Excess warehouse goods are discarded at once |
| DD-73 | Applied | One pool of 💨 for ship and pawn |
| DD-74 | Applied | Landing or boarding costs the target cell |
| DD-75 | Applied | A school swaps an agent for a profession it teaches |
| DD-76 | Applied | One icon and cube colour per resource; fur folded into crops |
| DD-77 | Rejected | `stockade-stops-raids`: a stockade (not only a fort) stops raids (replaced by DD-159) |
| DD-78 | Applied | `gift-any-resource`: Gift: pay 1 resource of any kind (not only goods) |
| DD-79 | Rejected | `custom-house-open`: Custom house: 3 🪵, 📖 worker, sells up to 2 of one resource (replaced by DD-100) |
| DD-80 | Applied | `newspaper-2`: Newspaper → 2 🔔 |
| DD-81 | Rejected | `workshop-2-goods`: the workshop makes 2 goods per use |
| DD-82 | Rejected | `recruit-half-round`: recruiting costs half the round number in ✝️ |
| DD-83 | Applied | `fort-3`: Fort costs 3 🪵 |
| DD-84 | Rejected | Improvements as upgrades (withdrawn by DD-93) |
| DD-85 | Applied | `chapel-2-church-4`: Chapel → 2 ✝️, Church (🎓) → 4 ✝️ |
| DD-86 | Rejected | `gift-fixed-3`: a gift lowers hostility by 3, no dice (replaced by DD-101) |
| DD-87 | Applied | `shipyard-repairs`: Shipyard: a damaged ship may return to your colony, fully repaired |
| DD-88 | Rejected | `gift-fixed-1`: a gift lowers hostility by a fixed 1; 3 chosen (DD-86) |
| DD-89 | Rejected | `gift-fixed-2`: a gift lowers hostility by a fixed 2; 3 chosen (DD-86) |
| DD-90 | Rejected | `goods-6`: goods start at 6 🟡 |
| DD-91 | Rejected | `goods-7`: goods start at 7 🟡 |
| DD-92 | Rejected | `upgrade-in-place`: an upgrade replaces the building under it; improvements stay second buildings (DD-93) |
| DD-93 | Applied | An improvement is a second building beside its basic one; defences add up |
| DD-94 | Rejected | `goods-as-tools`: goods used as tools for buildings |
| DD-95 | Rejected | `goods-as-tools-3`: goods used as tools, 3 per building |
| DD-96 | Applied | Kościuszko: +1 for stockade and +1 for fort |
| DD-97 | Rejected | `gold-5`: Scoring: 1 🏅 for every 5 💰 (not 10) (replaced by DD-174) |
| DD-98 | Rejected | `gold-7`: gold scores 1 🏅 per 7 💰; 5 chosen (DD-97) |
| DD-99 | Rejected | Jakob Fugger: 1 🏅 per 3 💰 (replaced by DD-174) |
| DD-100 | Applied | Custom house sells like the Europe market, with no ship |
| DD-101 | Applied | Gift: hostility falls by the Europe price of the resource given |
| DD-102 | Applied | A pawn sent back goes aboard its own ship, never waits in Europe |
| DD-103 | Rejected | `counter-sieges`: war cards placed one at a time, the loyalist first, then the patriots by bells (replaced by DD-123) |
| DD-104 | Rejected | `loyalist-colony-6`: Scoring: each loyalist colony 6 🏅, as a patriot colony (not 3) (replaced by DD-149) |
| DD-105 | Applied | `war-20-bells`: The war starts when a player reaches 20 🔔 (not 15) |
| DD-106 | Rejected | `bells-2-per-point`: At the end, patriots score 1 🏅 per 2 unspent 🔔 (not 1 🏅 per 🔔) (replaced by DD-176) |
| DD-107 | Applied | `fathers-cheaper-low`: cheaper Fathers: most low ones at 1–2 🔔, Thomas Jefferson 4 |
| DD-108 | Applied | `propaganda-anywhere`: Propaganda: the ship doesn't need to be in Europe |
| DD-109 | Applied | `hooker-crosses`: Thomas Hooker: take 6 ✝️ (instead of → +1 ✝️) |
| DD-110 | Applied | `whitney-workshop`: Eli Whitney: also get a blacksmith's shop free, if you can (keeps → +1 📦) |
| DD-111 | Applied | `squanto-harvest`: Squanto: take 5 🐟 into your warehouse, enough for a colony (instead of → +1 🐟) |
| DD-112 | Rejected | `rolfe-trade`: Rolfe: +1 🟡 per resource sold; the designer found it odd |
| DD-113 | Rejected | `cabral-brazilwood`: Cabral: 3 🪵 on gain; replaced by `cabral-europe` |
| DD-114 | Rejected | `drake-treasure`: Drake: 6 🟡 on gain; not liked |
| DD-115 | Rejected | `drake-corsair`: Drake: a corsair on gain; replaced by damaging rival ships |
| DD-116 | Rejected | `drake-king`: Drake: −3 🟥 from the King's army; Drake served the King |
| DD-117 | Rejected | `champlain-no-food`: Champlain: every colony needs no 🐟; too much |
| DD-118 | Rejected | `rolfe-farmers`: John Rolfe: put 2 planters into your discard, from the deck or the common discard (instead of → +1 🌿) (replaced by DD-184) |
| DD-119 | Applied | `cabral-europe`: Pedro Cabral: your ship always counts as in Europe and cannot be attacked (instead of +2 💨) |
| DD-120 | Applied | `drake-ships-away`: Francis Drake: every other player's ship not in Europe takes 1 damage (instead of ship attack +2 🗡️) |
| DD-121 | Rejected | `drake-ship-one`: Drake damages one rival ship of your choice; `drake-ships-away` chosen |
| DD-122 | Rejected | `champlain-next-colony`: Champlain: only the next colony needs no 🐟 |
| DD-123 | Applied | The war is fought with cards on the colony slots of the nation boards |
| DD-124 | Applied | Two players never take nations of one colour |
| DD-125 | Applied | `hudson-3`: Henry Hudson costs 3 🔔 (not 2) |
| DD-126 | Applied | `fugger-cheaper`: Jakob Fugger costs 2 🔔 (not 3) |
| DD-127 | Applied | `pizarro-loot`: Francisco Pizarro: +10 🟡 for each native settlement you destroy (instead of double loot) |
| DD-128 | Rejected | `indian-power`: Indian agent card: +1 🗡️ on land (replaced by DD-167) |
| DD-129 | Rejected | `jefferson-two`: Thomas Jefferson: take the two cheapest Fathers free, one after the other (replaced by DD-178) |
| DD-130 | Applied | `smith-allies`: John Smith: ally at once with every revealed settlement at hostility 0–2 with no ally |
| DD-131 | Rejected | `fathers-cheaper`: Every Father 1 🔔 cheaper, at least 1 (after DD-107) |
| DD-132 | Rejected | `fathers-cheaper-2`: Every Father 2 🔔 cheaper, at least 1 (after DD-107) |
| DD-133 | Rejected | `fathers-keep-bells`: 🔔 spent on Fathers still score |
| DD-134 | Rejected | `war-25-bells`: the war starts at 25 🔔; 20 kept (DD-105) |
| DD-135 | Rejected | `bells-5-per-point`: 1 🏅 per 5 unspent 🔔 |
| DD-136 | Rejected | `events-1-cube`: cube events add 1 cube instead of 2 for each player, refusal, unit or seller |
| DD-137 | Rejected | `raids-at-5`: raids only at hostility 5 |
| DD-138 | Rejected | `crosses-every-round`: chapel and church are not worked: each round a player gains the ✝️ of the best one they own |
| DD-139 | Rejected | `shipyard-repairs-on-build`: building a shipyard repairs a damaged ship at once |
| DD-140 | Rejected | `town-hall-higher`: the town hall needs a 🎓 worker |
| DD-141 | Rejected | `father-scores-price`: a Father scores its price instead of 1 🏅 |
| DD-142 | Rejected | `newspaper-per-player`: a newspaper for each player instead of one unique |
| DD-143 | Rejected | `newspaper-needs-crops`: the newspaper uses 1 🌿 per print |
| DD-144 | Rejected | `newspaper-dearer`: the newspaper costs 6 🟫 (not 4) |
| DD-145 | Rejected | `salon-rotates`: Fathers leave the salon over time instead of staying until taken |
| DD-146 | Rejected | `fugger-per-2`: Fugger: 1 🏅 per 2 🟡; taken too often |
| DD-147 | Applied | `destroyed-scores-zero`: A nation with no colony after the war is destroyed and scores 0 🏅 |
| DD-148 | Rejected | `tax-two-2`: Tax refusal in a 2-player game adds 2 🟥 (not 1) (replaced by DD-215) |
| DD-149 | Applied | `loyalist-colony-4`: Scoring: each colony the loyalist holds after the war scores 4 🏅, not 6 |
| DD-150 | Rejected | `no-loyalist-on-tie`: if the fewest-🔔 players also tie on ✝️ and 🟡, there is no loyalist (replaced by DD-179) |
| DD-151 | Applied | 3 players keep `loyalist-colony-4` |
| DD-152 | Applied | A pawn aboard defends a colony only through its ship |
| DD-153 | Rejected | Cube events moved into the lower half of the event deck: the setup stays simple |
| DD-154 | Applied | `pirate-ransom-round`: Pirate Blockade: the ransom is 🟡 equal to the round number (not 3) |
| DD-155 | Applied | `bolivar-2`: Simón Bolívar (4 🔔): at the end, +2 🏅 for each colony you hold as a patriot (not +3) |
| DD-156 | Rejected | `start-gold-5`: Setup: each player starts with 5 🟡 (replaced by DD-214) |
| DD-157 | Applied | `franklin-1`: Benjamin Franklin (5 🔔): each card that makes 🔔 makes 1 more (not 2) |
| DD-158 | Applied | `native-war-path`: in the war each settlement at hostility 4–5 puts 🟥 equal to its population at the nearest patriot colony |
| DD-159 | Applied | `stockade-keeps-buildings`: a raid on a colony with a stockade never takes a building; a fort stops raids |
| DD-160 | Applied | `settlement-defence-1`: Attacking a settlement: it defends with its terrain + 1, not its population |
| DD-161 | Applied | With no loyalist, the war starts with the current first player |
| DD-162 | Applied | Rulings on extra colonies, hostility cubes, round track; components list extended |
| DD-163 | Applied | English card names fixed; ids unchanged |
| DD-164 | Rejected | `explore-diagonal`: Explore (1 point): reveal a closed fragment next to the one your ship or pawn is in, also diagonally (replaced by DD-182) |
| DD-165 | Applied | Every nation starts with 5 cards; nation stars set |
| DD-166 | Applied | Native agent renamed Convert, apart from the Brave |
| DD-167 | Applied | `convert-fisher`: Convert: production +2 🐟, no 🗡️ |
| DD-168 | Applied | `converts-4`: Converts: 4 cards in the pile, not 8 |
| DD-169 | Applied | Cane Planter +2 crops on grassland; Trapper +2 crops in forest |
| DD-170 | Applied | Starting decks are drawn from the common agents |
| DD-171 | Applied | `agent-counts`: common agent counts: Colonist, Criminal, Preacher, Sailor 5; Soldier 6; Captain 2; Scout, Craftsman 1; Slave 6 |
| DD-172 | Applied | `puritan-3`: Puritan: production +3 ✝️ (was +2) |
| DD-173 | Applied | `trader-5`: Trader: price 5 🟡 (was 6) |
| DD-174 | Applied | Trade: 1 point per 3 🟡; goods start at 7; price cap 7 |
| DD-175 | Applied | Main mechanics, win strategies and targets defined ([strategies.md](strategies.md)) |
| DD-176 | Applied | Scoring: 1 point per 3 ✝️ and per 3 unspent 🔔 |
| DD-177 | Applied | Colonialist and Raider merged into the Expansionist |
| DD-178 | Applied | `jefferson-one`: Thomas Jefferson takes the cheapest Father free (was the two cheapest, one after the other, DD-129) |
| DD-179 | Applied | Loyalist: fewest 🔔; a tie means no loyalist |
| DD-180 | Applied | The Exchange action removed |
| DD-181 | Applied | Olaudah Equiano replaces every slave, +1 🔔 each |
| DD-182 | Applied | Explore by cells: a token reveals a fragment its cell touches |
| DD-183 | Applied | `tax-linear-2`: tax equals the round number; paying gives 2 🔔 |
| DD-184 | Applied | `rolfe-tobacco-boom`: John Rolfe (2 🔔): the 🌿 you sell don't go on the demand track |
| DD-185 | Applied | `captain-per-card`: Captain: +1 🗡️ in attack and defence for each of your cards in the battle, the Captain included |
| DD-186 | Applied | Extended Supply Lines: only a 6 is a success |
| DD-187 | Applied | Gold scores 1 point per 4 🟡; Fugger per 3 |
| DD-188 | Applied | `drake-1`: Francis Drake costs 1 🔔 (was 2) |
| DD-189 | Applied | `orellana-3`: Francisco de Orellana gives +3 🟡 per exploration (was +2) |
| DD-190 | Applied | `las-casas-allies-2`: Bartolomé de las Casas: 2 🏅 per allied 🛖 at the end, still no attacks on 🛖; free preaching removed |
| DD-191 | Rejected | `las-casas-allies-1`: 1 🏅 per allied 🛖 is strictly worse than Peter Minuit |
| DD-192 | Rejected | `land-pressure-2`: land pressure gave more gifts and attacks but fewer colonies kept and lower scores |
| DD-193 | Rejected | `natives-every-round`: a die after every event added about 1 raid a game and little else |
| DD-194 | Applied | `gift-allies`: a gift that brings the tribe's hostility to 0 allies that settlement with the giver, if it has no ally |
| DD-195 | Applied | `alliance-any-agent`: any agent may make an alliance (no 🎓 needed) |
| DD-196 | Rejected | Franklin catch-up: his +2 🔔 only while you do not have the most 🔔 (O-23) |
| DD-197 | Rejected | Franklin as the French alliance: no 🔔, but in the war one free 🗡️ 3 card on a colony of yours (O-23) |
| DD-198 | Rejected | Trade with a calm settlement: sell its wanted resource there for 🟡, without the trip to Europe (O-25) |
| DD-199 | Rejected | Tribute: each allied settlement gives its ally 1 resource of its terrain every round (O-25) |
| DD-200 | Rejected | Learning: an agent spending an action at a calm settlement is trained into its expert (fisherman, farmer, trapper) (O-25) |
| DD-201 | Rejected | Contracts from Europe: three face-up orders such as «3 🌿 → 2 🏅»; a Trade action fulfils one, first come (O-26) |
| DD-202 | Rejected | Agents worth a point at the end (5, 3, 2 or none) (O-26) |
| DD-203 | Rejected | Cartographer card: the first player to open 4 fragments takes it (2 🏅); whoever opens more takes it over (O-29) |
| DD-204 | Applied | Bots spend one move action on both ship and pawn, as DD-73 allows (O-7) |
| DD-205 | Rejected | Settlement strength from population only, or loot on every won attack: native attacks may stay rare (O-24) |
| DD-206 | Open | Loyalist wins and game length at 3 and 5 players are not measured under the current rules; at 4 players the loyalist wins 23% and games last 9.7 rounds (O-2, O-3, O-4) |
| DD-207 | Open | The Smuggler may be a dead card; not measured since 2026-11-26 (O-5) |
| DD-208 | Open | Town hall, stockade, work action and alliances looked dominated before the war, stockade and alliance changes; recheck (O-6) |
| DD-209 | Open | Bots refuse 78% of the taxes they could pay at 4 players (O-20) |
| DD-210 | Applied | `refuse-ref-2`: Refusing the tax adds 2 🟥 to the barracks |
| DD-211 | Applied | `patriot-colony-8`: At the end, a patriot colony scores 8 🏅 |
| DD-212 | Applied | `loyalist-colony-6`: At the end, a loyalist colony scores 6 🏅 |
| DD-213 | Applied | `victory-bells-2`: A won attack (at least one success) gives the winner +2 🔔 |
| DD-214 | Applied | `seat-gold`: Setup: the first player takes 4 🟡; going clockwise, each next player takes 1 🟡 more than the one before |
| DD-215 | Applied | `refuse-ref-small-tables`: A refusal adds 4 🟥 in a solo game and 3 🟥 in a 2-player game |
| DD-216 | Applied | `king-power`: Before the game, choose the King's power: a refused tax adds 1 🟥 (easy), 2 (normal), 3 (hard) or 4 (extreme); a 2-player game adds 1 🟥 more, a solo game 2 more (as DD-215 at normal) |
| DD-217 | Applied | `fixed-villages` (Component: map tiles reprinted, each village in its tribe's style): every village on a tile belongs to one tribe, named in the tile's `bonus` column; revealed, it takes a card of that tribe, and with none left it is plain land (N-1). One village picture always means one tribe. Sites per tribe: Aztec 6, Sioux 6, Comanche 5, Arawak 5, Inca 5, Cherokee 5, Caribs 4, Iroquois 4, Tupi 4, Mapuche 4, Apache 3, Pueblo 2, Inuit 2; tribe cards stay 2 each, one per settlement (site counts changed by DD-218) |
| DD-218 | Applied | `village-shares` (Direct: names on the reprinted tiles): within each terrain the empires are the rare villages; grassland Sioux 7, Comanche 6, Aztec 4; mountains Cherokee 6, Mapuche 5, Inca 3; forest, desert and tundra unchanged. Same village cells, only their tribes change |
| DD-219 | Applied | `no-token-defence`: War: your ship and pawn on or next to a colony no longer add to its defence |
| DD-220 | Applied | `champlain-on-ruins` (Direct: Champlain's ruling): Champlain may found on a ruin cell; the ruin's marker is removed and no ruin card is drawn (B-6) |
| DD-221 | Applied | `pocahontas-gift-alliance` (Direct: Pocahontas' ruling): a gift that leaves the hostility at 1 makes the alliance for Pocahontas' owner, as her other hostility checks already did (N-13) |
| DD-222 | Applied | `components-limited` (Direct: every component is limited): when a card, marker, token or cube runs out, whatever needs it does not happen; the engine now caps ruin and wreck markers at `markers` (8 each), so a revealed ruin or wreck with none left is not placed (M-6) |
| DD-223 | Applied | `supply-by-anyone` (Direct: criminals and slaves may take Supply): Supply is open to criminals and slaves too, since it only swaps a weak card; their cards read "Produce and supply only" (P-2) |
| DD-224 | Applied | `ties-pick-nobody` (Direct: simpler tie rule): when "Most" or "Fewest" on an event is tied, nobody is chosen and that part does not happen, instead of the closest clockwise from the first player (V-3) |
| DD-225 | Applied | `loyalist-always-fewest` (Direct: simpler loyalist rule): the player with the fewest 🔔 is the loyalist even if everyone has 20 🔔 or more; a tie still means none (W-2) |
| DD-226 | Applied | `leftover-redcoats-by-bells` (Direct: simpler share-out): leftover redcoats go by most 🔔, ties to the player nearer the first player; ✝️ and 🟡 no longer break ties (W-5) |
| DD-227 | Applied | `war-first-player` (Direct: one order for the war): the loyalist takes the first-player marker at the start of the war (with none, it stays); troops, placing and sieges all go clockwise from the first player (W-2, W-15) |
| DD-228 | Rejected | `six-siege-dice` (Direct: 6 dice in the box): a siege rolls at most 6 dice; an attack stronger by 7 or more takes the colony with no roll. `war.diceCap` 10 → 6 (W-12) (superseded by DD-231) |
| DD-229 | Applied | `tie-by-crosses` (Direct: scoring tie-break): a tie on points goes to more gold, then more ✝️, then more agents (W-22) |
| DD-230 | Applied | `one-die` (Direct: one d6 in the box, no cap): an ordinary battle and a siege roll the box's single die once per point of difference, uncapped. A 6-dice cap was tried and dropped (C-5, W-12) |
| DD-231 | Applied | `siege-dice-uncapped` (Direct: roll every die): a siege rolls one die per point of difference, however many, with the box's single die; replaces DD-228's fall with no roll past 6 and the old cap of 10. `war.diceCap` 6 → none (W-12) |
| DD-232 | Applied | `site-cards-review` (Direct: printed texts): wrecks and ruins reworked after a card review. Message in a Bottle 3: destroying costs nothing and does nothing (was −1 🔔). Smugglers' Cache: taking the silver adds +2 🟥, reporting it −2 🟥 (was −1). Pirate Ambush: full sail discards 1 card (was 2). Shipwreck: +2 🟫 (was 1). Guide: threatening raises 💢 by 1 (was −1). Smugglers' Cave: +1 🟧 (was 2). Predator's Lair: fleeing discards 2 cards from hand 💀 (was the whole hand). Protective Amulet: taking gives +5 🟡 (was 10). Desecrated Burial: reburying also lowers 💢 by 1. Stone Wall: 🎲 1–2 lose the top card, 3–4 +8 🟡 (was 1, 2–4 +10). Hidden Granaries: +5 🟦 (was 4), the cost of a colony |
