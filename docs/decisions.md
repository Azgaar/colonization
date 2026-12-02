# Decisions

The tracker for rule changes and design choices. A change reaches `rules/` only by the designer's choice (`pnpm rules apply | drop`, which adds a line to the log below). Details live in `rules/`, [rules-spec.md](rules-spec.md), the lab reports in `out/` and git history.

## Open

Questions and candidates awaiting the designer. Candidates are the overrides of [`rulesets/proposed.json`](../rulesets/proposed.json); evidence: `pnpm proposals 400` → `out/proposals.md`.

| # | Item | Note |
|---|---|---|
| O-2 | Early endings: 56–67% of games end before round 8 at 4–5 players | Find where the racing player's bells come from before choosing a fix. Bots that judge their chance of being the loyalist honestly (low early, since only one can be) lean loyalist on 1% of turns, not 73%: they all race for bells, games last 6.8 rounds, not 9.1, and every war starts by bells, not half; the loyalist wins about 5% either way |
| O-3 | 5 players may overshoot: loyalist wins 6% | Event cards can tune it later |
| O-4 | Tuned bots still let the loyalist win 29–49% at 3–5 players | Retune the bots under the new war first |
| O-5 | Dead cards: school (before DD-75), slave, smuggler | May be the bots, not the cards |
| O-6 | Town hall, stockade, work action, alliances look dominated | Recheck after the war changes |
| O-7 | Bots move one token per action | Lab numbers understate DD-73 |
| O-20 | Taxes are dead: nobody has the gold | Only 27% of players have 1 🟡 after round 2 (mean 2.4–2.7). The rules allow about 20: a colony on silver in round 1, 4 silver made, shipped (2 steps from the edge) and sold in round 2 for 4 × 5 🟡; a crops site gives 12, food or timber 4. But it costs 6 of the first 10 cards, silver is in sight in round 1 only 39% of the time, and early gold does not raise the score: bots forced into that opening had 8.5 🟡 after round 2 and the same final score (+0.2 ±0.7, 300 paired games). So bots explore and build instead (10 timber a game against 0.9 silver). Trade changes (crops at 4, five custom houses at 2 🪵, prices recovering, a hold of 6) add about 3 🟡 a game, nothing by round 2. What gives early gold (400 paired games, 2 / 4 players): (a) colony income, "before taxes, take 1 🟡 per colony": 4.2 / 3.7 🟡 after round 2, taxes paid 7 → 17% / 5 → 15%, Royal Army 44.5 → 39.3 / 54.9 → 48.6; (b) start with 5 🟡: 6.0 / 6.2 🟡, taxes paid 21% / 12%, Royal Army 37.9 / 48.5. Both direct, each a new setting. Gold at 1 🏅 per 3 🟡 (`settings.score.goldPerPoint`) doubles trade (units sold 2.7 → 5.9) but not round-2 gold. Selling on arrival in Europe, without a trade action, saves a card a trip for a person (round-2 ceiling 32–36 🟡) Tested start gold: candidate `start-gold-5` (10 🟡 adds little more). |
| O-23 | Franklin (5 🔔; each card that makes 🔔 makes 2 more): his takers win 64% at 4 players, at any price | The bell leader takes him, so making him weaker or dearer only changes how often he is taken: +1 🔔 instead of +2 left his takers at 56%; 7 🔔 at 66% (taken in 26% of games, from 31%), 9 🔔 at 61% (21%). To break the snowball, change what he does. To test: (a) catch-up: the +2 🔔 only while you do not have the most 🔔; (b) the French alliance: no bells, but in the war one free card of 🗡️ 3 on a colony of yours. Each converts directly (card text) and needs a small engine change Tested +1 🔔 under today's rules: takers win 56% / 50% at 3 / 4 players; candidate `franklin-1`. |
| O-24 | Natives: attacks stay rare | Applied: war-path (DD-158) and stockade keeps buildings, fort stops raids (DD-159). Bots now count wiping a settlement out (its raids, war party and loot) and provoking a distant tribe against a rival's colony; attacks rose from 0.8 to 1.1 a game (400 games, 4 players), and the new bots are as strong (+0.1 ±0.1 points). Attacks stay rare because one attack card wins about 1 time in 3: a settlement has about 3 people plus its terrain, so wiping it out takes some 3 wins and 9 cards. Against a hostile settlement the bots rate an attack −0.8 🏅 against +3.1 for their best move. To test: settlement strength = population only (no terrain), or loot on every won attack, not only the last Tested settlement strength = terrain + 1, as for colonies: candidate `settlement-defence-1` (attacks on settlements 0.7 → 1.4 a game at 4 players). Applied `settlement-defence-1` (DD-160). |
| O-25 | More ways to make players deal with the natives | Number changes barely move it (400 paired games, 4 players): Braves 🗡️ 3–4, 2–3 🐟 from calm settlements, raids of 3–4 resources change nothing; an attack raising hostility to 3 instead of 5 lifts attacks 1.4 → 1.7; raids from hostility 3 lift raids 3.5 → 6.1, gifts 6.9 → 7.3, attacks 1.4 → 1.7. Candidates `land-pressure-2` (the strongest: gifts 6.9 → 11.6, attacks 1.4 → 2.2, but colonies kept 55 → 50% and scores −1.5) and `natives-every-round` (raids +1.2 a game). Not built yet, each direct: (a) trade with a calm settlement: sell its wanted resource there for 🟡 without the trip to Europe, early gold near home (O-20); (b) tribute: each allied settlement gives its ally 1 resource of its terrain every round; (c) learning: an agent spending an action at a calm settlement is trained into its expert (fisherman, farmer, trapper) |
| O-26 | Trade is weak: under 1 sale in about 40 actions, about 2 points a game ([nations-2026-11-29.md](nations-2026-11-29.md#11-why-trade-is-weak-and-what-could-make-it-a-main-strategy)) | On track: contracts from Europe (three face-up orders such as «3 🌿 → 2 🏅»; a Trade action fulfils one, first come). Tested (§12): 3 🟡 a point doubles sales with no nation shifting beyond the noise — suggested; 2 🟡 too much; goods at 7 🟡 a second step; agents a point does not touch trade. Applied: 3 🟡 a point and goods at 7 🟡 (DD-174). Rejected by the designer: ship hold 6, trade earns bells, trade without the trip, a hand that grows with the deck. Being tested: agents a point (5, 3, 2, none), contracts |
| O-28 | Gifts lose: givers win 13%, the Native Friend bot 21% ([strategies.md](strategies.md#9-gifts-that-make-an-alliance-test-build)) | The designer's rework, tested in the worktree: a gift that brings the tribe's hostility to 0 allies the settlement with the giver. Gifts 1.10 → 1.43 a game, Native Friend wins 21% → 24% and loses every colony 30% → 18%, scores +0.7, no nation shifts. To decide: does it still need a 🎓 agent. Conversion: direct. Table wording: «Если дар снижает враждебность племени до 0, поселение заключает союз с дарителем» |
| O-29 | Exploring earns no points. Parked by the designer (2026-12-02): not to be followed for now | Measured (500 games, Normal bots, 2–5 players, explore by cells as in DD-182): of the 16 fragments 10.8 are open at the end (median 11; 8.6 / 10.4 / 11.6 / 12.5 at 2 / 3 / 4 / 5 players), all 16 in 16% of games (15 of 125 at 2 players); 98% are revealed by moving tokens, 2% by cards. Rejected idea: 3 🏅 for opening the last fragment. It rarely happens, goes to whoever is next to the farthest fragment (opened in rounds 3–9), changes the winner in 7 of 500 games (median winning margin 7 🏅), and makes players hold back from opening the 15th. Proposal: a Cartographer card, as Longest Road: the first player to have opened 4 fragments takes it (2 🏅); a player who has opened more than its holder takes it; ties stay with the holder. 4 is above the average per player (2.5–4.3). Parked because counting who opened each fragment needs markers on the tiles, hard to track at the table. Conversion: [D] new settings `score.cartographer = 2`, `score.cartographerFrom = 4`, one card. Table wording: «Открывая фрагмент, кладите на него свой маркер. Первый, у кого 4 маркера, берёт карту Картографа (2 🏅); у кого маркеров больше, чем у владельца, забирает её; при равенстве карта остаётся у владельца» / “When you reveal a tile, put one of your markers on it. The first player with 4 markers takes the Cartographer card (2 🏅); a player with more markers than its holder takes it; ties stay with the holder.” Not built or tested |

## Where the board stands

4 players, mixed bots, before DD-71 and later changes. Targets in [ai-and-testlab.md](ai-and-testlab.md#balance-targets).

| | Now | Target |
|---|---|---|
| Loyalist wins | 11% | about 25% (DD-175) |
| Patriot colonies that survive | 56% | 40–70% |
| Games ending before round 8 | 56% | under 25% |

## Decided by the designer (2026-11-25)

| # | Decision |
|---|---|
| DD-1 | "Активация индейцев: 🛖 N" activates settlement N |
| DD-2 | Solo has no loyalist |
| DD-3 | Buildings belong to the player and serve all colonies |
| DD-4 | One sale may fill the demand track several times; the price changes from the next trade action |
| DD-5 | "Среднее" education is basic 📖 |
| DD-6 | Where sources disagree, the spreadsheet is correct |
| DD-7 | Outdated component exports are ignored |
| DD-8 | Write the PRD before building |
| DD-9 | The PC version may look like a PC 4X and must be easy to tweak |
| DD-10 | PC rules follow board rules and must stay convertible to them |
| DD-11 | Activation affects the nearest colony's player. Hostility 0–2: 1 🟨; 3: nothing; 4–5: raid |
| DD-12 | Around the map: inner ring open sea, outer ring Europe |
| DD-13 | Tax track 0, 1, 3, 6, 10, 10, 15, 15, 20, 25; price cap 5 |
| DD-14 | Ocean cells give 1 🟨 without docks; docks give +1 |
| DD-15 | The warehouse is shared by all the player's colonies |
| DD-16 | Empty desert and tundra are intended; the Cossack can use tundra |
| DD-17 | Sepúlveda gives 2 slaves |
| DD-18 | Spreadsheet bonus frequencies are untested |
| DD-19 | Four-card starting decks are intended (superseded by DD-165) |
| DD-20 | Activation with no such settlement or no colony does nothing |
| DD-21 | The Cossack principle covers the Trapper and Planter |
| DD-22 | Propaganda takes up to 2 Fathers |
| DD-23 | The action card counts 1 in combat |
| DD-24 | "All patriots" stays; meant to be very rare |
| DD-25 | The designer applies source edits later; the spec is ahead of them |
| DD-26 | Loyalist win rate at 4 players about 15%; other balance targets accepted |
| DD-27 | Numbers missing from the workbook go in a settings file |
| DD-28 | Criminals and slaves count as support in battle |
| DD-29 | Ship and pawn move in one action only by embarking. Replaced by DD-73 |
| DD-30 | Solo is won by keeping a colony |
| DD-31 | Docks include the fish bonus; a fisherman adds +1 more |
| DD-32 | Balance later; first check the systems work |
| DD-33 | Interface direction B, painted world |
| DD-34 | Nation emblems white on the nation's colour |
| DD-35 | Map at least 80% of the screen; colony west, Europe east |
| DD-36 | Dragging an agent shows every possible action |
| DD-37 | The King's army is shown as an exact number; no war screen |
| DD-38 | Keep large agent cards, full-screen Colony and Europe, Governors view |
| DD-39 | Placed agents stay visible until the round ends |
| DD-40 | Goods are drawn as heaps; dragging never moves the camera |
| DD-41 | Europe is the marked outer ring of cells, water beyond |
| DD-42 | Colony preview left, Europe preview right; options in their own menu |
| DD-43 | The tilted map (B8) is the interface, now `packages/web` |
| DD-44 | The pier shows faces; details on hover |
| DD-45 | Hiring, building and Fathers show all choices when an agent is lifted |
| DD-46 | The Europe border is faint hatching |
| DD-47 | Mountains carry no food bonus |
| DD-48 | The interface is strict TypeScript with minimal unit tests |

## Decided by the designer (2026-11-26)

| # | Decision |
|---|---|
| DD-49 | Applied: each Royal Army cube attacks with 1 ⚔️, not 2 |
| DD-50 | Applied: refusing the tax gives no bell |
| DD-51 | Dropped: base colony defence 4. The King's cubes balance the colony instead |
| DD-52 | Applied: refusing the tax adds 1 cube, not 2 (solo unchanged) |

## Decided by the designer (2026-11-27)

| # | Decision |
|---|---|
| DD-53 | Games rarely end by round 5 (Q14); covered by the "before round 8" target |
| DD-54 | A damaged ship goes to Europe, or next to an own colony with a shipyard |
| DD-55 | Settlements next to colonies are placed as usual; the distance rule limits founding only |
| DD-56 | Forest gives timber only; fur needs a bonus or a trapper |
| DD-57 | Supply stays as written: a card swap |
| DD-58 | A 2-player game has no loyalist |
| DD-59 | The loyalist takes a fallen colony at 1 per cube; intended |
| DD-60 | Applied: recruiting with crosses is an action; crosses spent = agents looked at; Roger Williams takes up to 2 |
| DD-61 | The King's army is called the Royal Army (Королевская армия) |
| DD-62 | Applied: a colony may be founded on the map edge |
| DD-63 | Applied: grassland gives 🍂 only |
| DD-64 | Applied: Planter (farmer) gives +1 🍂 |
| DD-65 | Applied: Squanto gives +1 🐟 |
| DD-66 | Applied: Indian gives +1 🐟 |
| DD-67 | Corn is gone; food is fish only |
| DD-68 | Farmer renamed Planter (Земледелец); Danish planter renamed Cane Planter (Плантатор) |
| DD-69 | `rules/` is the one master; the game data, the Google Sheet and the rulebook come from it |
| DD-70 | The Docks building is «Доки»; «Причал» is only the pier |
| DD-71 | Applied: paying the tax gives +1 🔔 |
| DD-72 | Applied: excess warehouse goods are discarded at once |
| DD-73 | Applied: one pool of 💨 for ship and pawn; move bonuses name no token; Scout 🎓, 6 🟡 |
| DD-74 | Applied: landing or boarding costs the target cell, like any move |
| DD-75 | Applied: a school swaps the agent for a profession it teaches; school 2 🟫, university 4 🟫 |
| DD-76 | Applied: one icon and cube colour per resource: food 🟦 blue (🐟), timber 🟫 brown (🪵), crops 🟩 green (🌿: cash crops and fur), goods 🟧 orange (📦), silver ⬜ light grey (🪙 ingot). 🦫 fur is folded into 🌿, so John Rolfe also adds to fur. Earlier rows keep the old signs (🟨 food, 🟦 goods, 🍂 leaf) |
| DD-77 | Applied `stockade-stops-raids`: Rulebook, raids: a player with a stockade (not only a fort) is never raided. Stockade card: +1 ⚔️ колонии, no raids |
| DD-78 | Applied `gift-any-resource`: Gift: pay 1 resource of any kind (not only goods) |
| DD-79 | Applied `custom-house-open`: Custom house card: price 3 🪵, worker 📖 (not 🎓), sells up to 2 of one resource |
| DD-80 | Applied `newspaper-2`: Newspaper card: → 2 🔔 |
| DD-81 | Dropped `workshop-2-goods`: Blacksmith shop built by 18% and barely worked: 1 🌾 for 1 goods loses value; factory never built |
| DD-82 | Dropped `recruit-half-round`: Crosses are almost never spent: about 0.03 recruits a game, since a recruit costs the round number in ✝️ and a chapel makes 1 a use |
| DD-83 | Applied `fort-3`: Fort card: price 3 🪵 |
| DD-84 | Fort +3 as an upgrade over the stockade (+3 in its place, not +4). Improvements are upgrades (factory, newspaper, church, fort: laid over their building; a passive effect counts once, the upgrade's; the building stays workable by agents without the upgrade's education) or extensions (custom house, shipyard, university: a new effect beside it). `BuildingDef.upgrade` replaces `fort.replacesStockade` |
| DD-85 | Applied `chapel-2-church-4`: Chapel card: → 2 ✝️. Church card: 🎓: → 4 ✝️ |
| DD-86 | Applied `gift-fixed-3`: Gift: give 1 resource from your warehouse; the tribe's hostility drops by 3 (no dice) |
| DD-87 | Applied `shipyard-repairs`: Shipyard card: a damaged ship of yours may return to your colony instead of Europe, fully repaired |
| DD-88 | Dropped `gift-fixed-1`: A gift rolls 3 dice for a drop of 1–4 hostility; a fixed result is quicker at the table and easy to plan |
| DD-89 | Dropped `gift-fixed-2`: A gift rolls 3 dice for a drop of 1–4 hostility; a fixed result is quicker at the table and easy to plan |
| DD-90 | Dropped `goods-6`: Blacksmith shop built by 16% and barely worked, factory never: 1 🌿 (price 3) for 1 📦 (price 5) is worth little; a higher goods price and a longer track give goods a reason |
| DD-91 | Dropped `goods-7`: Blacksmith shop built by 16% and barely worked, factory never: 1 🌿 (price 3) for 1 📦 (price 5) is worth little; a higher goods price and a longer track give goods a reason |
| DD-92 | Dropped `upgrade-in-place`: An upgrade (factory, newspaper, church, fort) stops the effect of the building under it, yet both take a slot of the 6 |
| DD-93 | No upgrade logic (DD-84 withdrawn): an improvement is a second building beside its basic one, with its own slot and 1 🏅 like any building; defences add up. Fort +2 (+3 with the stockade). A Father's bonus for a building (Kościuszko) counts once, the best |
| DD-94 | Dropped `goods-as-tools`: Bots value 1 gold at about 0.15 points and 1 goods at 0.36, timber at 0.6–0.9: goods have no use but a sale, so manufacturing never pays; as tools they feed the buildings that score |
| DD-95 | Dropped `goods-as-tools-3`: Bots value 1 gold at about 0.15 points and 1 goods at 0.36, timber at 0.6–0.9: goods have no use but a sale, so manufacturing never pays; as tools they feed the buildings that score |
| DD-96 | Kościuszko: +1 for the stockade and +1 more for the fort (+2 with both, was +1 or +2); his bonus stays under Siege Artillery, which takes away only the buildings' own defence |
| DD-97 | Applied `gold-5`: Scoring: 1 🏅 for every 5 💰 (not 10) |
| DD-98 | Dropped `gold-7`: Gold scores little (10 a point at the end) and bots value it at about 0.15 points, so selling and manufacturing rarely pay |
| DD-99 | Jakob Fugger: 1 🏅 for every 3 💰 (was 7, against 10), so he keeps his edge over the new 5 (DD-97) |
| DD-100 | Custom house sells like the Europe market, from the warehouse and with no ship: any resources, any amounts, Europe's prices, demand after the sale (replaces DD-79's up to 2 of one resource) |
| DD-101 | Gift: hostility falls by the Europe price of the resource given (goods calm more than food), no dice; replaces the fixed 3 (DD-86) |
| DD-102 | A pawn is never alone in Europe: a beaten pawn, an attacking pawn with no colony, or a pawn a card sends back goes aboard its own ship, wherever the ship is; cargo that no longer fits the hold is discarded. Was: the pawn waited in Europe for its ship. Conversion: direct (rulebook wording) |
| DD-103 | Applied `counter-sieges`: War: after the Royal Army is placed, place war cards one at a time, the loyalist first, then the patriots by bells; you may stop. The loyalist joins any patriot siege or guards their own colonies; a patriot defends their own or besieges a loyalist colony (cards, militia, mercenaries). A loyalist colony that falls (board dice) is scored by the patriot with the most strength there; tied patriots roll a die |
| DD-104 | Applied `loyalist-colony-6`: Scoring: each loyalist colony 6 🏅, as a patriot colony (not 3) |
| DD-105 | Applied `war-20-bells`: The war starts when a player reaches 20 🔔 (not 15) |
| DD-106 | Applied `bells-2-per-point`: At the end, patriots score 1 🏅 per 2 unspent 🔔 (not 1 🏅 per 🔔) |
| DD-107 | Applied `fathers-cheaper-low`: New price in 🔔: Francisco Pizarro 2, Francis Drake 2, Squanto 2, Thomas Hooker 2, John Smith 2, Pedro Cabral 2, Eli Whitney 2, John Rolfe 2, Benedict Arnold 1, Thomas Jefferson 4, Christopher Columbus 1, Michiel de Ruyter 1, William Bradford 2, Roger Williams 1, Olaudah Equiano 1, Francisco de Orellana 1, Pocahontas 1, John Eliot 1, Hernan Cortes 1, Peter Minuit 1 |
| DD-108 | Applied `propaganda-anywhere`: Propaganda: the ship doesn't need to be in Europe |
| DD-109 | Applied `hooker-crosses`: Thomas Hooker: take 6 ✝️ (instead of → +1 ✝️) |
| DD-110 | Applied `whitney-workshop`: Eli Whitney: also get a blacksmith's shop free, if you can (keeps → +1 📦) |
| DD-111 | Applied `squanto-harvest`: Squanto: take 5 🐟 into your warehouse, enough for a colony (instead of → +1 🐟) |
| DD-112 | Dropped `rolfe-trade`: Rolfe: each resource sold brings +1 🟡 — the designer found it odd; replaced by `rolfe-farmers` |
| DD-113 | Dropped `cabral-brazilwood`: Cabral: 3 🪵 on gain; replaced by `cabral-europe` (the ship counts as in Europe) |
| DD-114 | Dropped `drake-treasure`: Drake: 6 🟡 on gain — not liked; replaced by `drake-corsair` or `drake-king` |
| DD-115 | Dropped `drake-corsair`: Drake: a corsair on gain; replaced by damaging rival ships (`drake-ships-away`, `drake-ship-one`) |
| DD-116 | Dropped `drake-king`: Drake: −3 🟥 from the King's army — unique, but Drake served the King |
| DD-117 | Dropped `champlain-no-food`: Champlain: all colonies without 🐟 — too much; replaced by `champlain-next-colony` (only the next one) |
| DD-118 | Applied `rolfe-farmers`: John Rolfe: put 2 planters into your discard, from the deck or the common discard (instead of → +1 🌿) |
| DD-119 | Applied `cabral-europe`: Pedro Cabral: your ship always counts as in Europe: trade, hire, repair and taking on your pawn from Europe wherever it is, events that hit ships away from Europe pass it by, and it cannot be attacked (instead of +2 💨) |
| DD-120 | Applied `drake-ships-away`: Francis Drake: every other player's ship not in Europe takes 1 damage (instead of ship attack +2 🗡️) |
| DD-121 | Dropped `drake-ship-one`: Alternative to drake-ships-away: one rival ship of your choice away from Europe takes 1 damage, 49% |
| DD-122 | Dropped `champlain-next-colony`: Champlain is taken 73–76% at 4–6 🔔 and his takers score about +5.5 and win 1.8×. Only the next colony free, at 3 🔔: 60%, takers +3.5 and 1.35×; at 4 🔔: 56%, +5.3 |
| DD-123 | Applied by the designer (was O-16): the war is fought with cards on the colony slots of the nation boards, no player cubes. Royal Army shared by formula; Braves (🗡️ 2) per ally for every player, the loyalist too; patriots swap agents without 🗡️ for Militia (1 🔔, 🗡️ 1); anyone buys Mercenaries (5 🟡, 🗡️ 1); placing face down, several cards a turn, until all pass; nation tokens on enemy slots; patriots never help each other; ties for a patriot colony by die against the King; a colony the King takes scores for nobody; war cards count as agents. `war.allyCubes` 3 → 2, `war.militiaCards` and `war.mercenaryCards` 18 added. Conversion: component (colony slots, 6 Braves, 18 Militia, 18 Mercenaries, 60 two-sided nation tokens). Rulebook, rulings, rules-spec, engine, bots and screen all play it; `war.counterSieges` removed. Placeholder art: militia and mercenaries show the colonist and the soldier |
| DD-124 | Applied by the designer (was O-17): two players never take nations of one colour (5 colours, 2 nations each). Conversion: direct (rulebook wording). The engine refuses such a game; the new-game screen and the lab pick nations apart |
| DD-125 | Applied `hudson-3`: Henry Hudson costs 3 🔔 (not 2) |
| DD-126 | Applied `fugger-cheaper`: Jakob Fugger costs 2 🔔 (not 3) |
| DD-127 | Applied `pizarro-loot`: Francisco Pizarro: +10 🟡 for each native settlement you destroy (instead of double loot) |
| DD-128 | Applied `indian-power`: Indian agent card: +1 🗡️ on land |
| DD-129 | Applied `jefferson-two`: Thomas Jefferson: take the two cheapest Fathers free, one after the other; you may have 6 Fathers |
| DD-130 | Applied `smith-allies`: John Smith: ally at once with every revealed settlement with no ally at hostility 0–2 to you (instead of alliances up to hostility 3) |
| DD-131 | Dropped `fathers-cheaper`: Every Father 1 🔔 cheaper, at least 1 (after DD-107) |
| DD-132 | Dropped `fathers-cheaper-2`: Every Father 2 🔔 cheaper, at least 1 (after DD-107) |
| DD-133 | Dropped `fathers-keep-bells`: Bots take 1.2 Fathers a game of the 8 they see: a patriot's 🔔 score 1 🏅 each at the end, so a Father costing 2–5 🔔 and scoring 1 🏅 costs points unless its effect is strong |
| DD-134 | Dropped `war-25-bells`: At 20 🔔 games last only 7.5 rounds and 99% of wars still start by bells |
| DD-135 | Dropped `bells-5-per-point`: A patriot's unspent 🔔 score 1 🏅 each, so spending them on Fathers or militia costs points, and the bell leader's 20+ 🔔 are most of the winning score |
| DD-136 | Dropped `events-1-cube`: Five event cards add 2 cubes per player, card or unit; with cube strength 1 and no refusal bell the Royal Army still takes most colonies (loyalist wins 45-69% at 4 players) |
| DD-137 | Dropped `raids-at-5`: Raids start at hostility 4 of 5, so one hostile neighbour raids every activation |
| DD-138 | Dropped `crosses-every-round`: Players gain 0.14 ✝️ a game: a chapel must be worked for 1 ✝️ while a recruit costs the round number |
| DD-139 | Dropped `shipyard-repairs-on-build`: A second way to repair: a player whose ship is damaged can build the shipyard to repair it at once, wherever it is |
| DD-140 | Dropped `town-hall-higher`: Every bot builds a town hall by round 3–4 and races for bells; most starting agents (📖) can work it |
| DD-141 | Dropped `father-scores-price`: A Father costs 2–5 🔔 (2–5 🏅 for a patriot) and scores 1 🏅; scoring its price makes the purchase neutral, so the effect is the gain |
| DD-142 | Dropped `newspaper-per-player`: AI games, 2 players (40 games, two seeds): the newspaper is unique and makes 2 🔔 a card (3 with a politician); bots build it in rounds 3 to 4, the player who has it wins the bell race and chooses when the war comes, the other is shut out for the rest of the game |
| DD-143 | Dropped `newspaper-needs-crops`: The newspaper turns any spare card into 2 🔔 with no other cost, so the bell race is won by building it first; a crop per print ties the bells to the economy, as the workshop ties goods to crops |
| DD-144 | Dropped `newspaper-dearer`: The newspaper costs 4 🟫, which a slave on a bonus forest makes in two cards; at 6 🟫 it comes later, after the colonies, instead of in round 2 to 4 |
| DD-145 | Dropped `salon-rotates`: Fathers stay in the salon until taken, so the weak ones fill its 5 places: a game shows about 14 of the 34, and half of them are never taken |
| DD-146 | Dropped `fugger-per-2`: Players end with about 8 🟡. At 2 🔔 (DD-124) Fugger is taken 46% of the time; with 1 🏅 per 2 🟡 too: 62% |

Questions Q1–Q21 are answered in DD-11 to DD-67.

## Decided by the designer (2026-11-28)

| # | Decision |
|---|---|
| DD-147 | Applied `destroyed-scores-zero`: A nation with no colony after the war is destroyed and scores 0 🏅 |
| DD-148 | Applied `tax-two-2`: Tax refusal in a 2-player game adds 2 🟥 (not 1) |
| DD-149 | Applied `loyalist-colony-4`: Scoring: each colony the loyalist holds after the war scores 4 🏅, not 6 |
| DD-150 | Applied `no-loyalist-on-tie`: War, sides: if the players with the fewest 🔔 also tie on ✝️ and 🟡, there is no loyalist (was O-18) |
| DD-151 | Dropped O-19: 3 players keep `loyalist-colony-4`, though the loyalist wins 26% there |
| DD-152 | Applied O-22: a pawn aboard counts for a colony's defence only through its ship. Conversion: direct (rulebook wording, already printed); La Salle and single-copy improvements need no wording |
| DD-153 | Dropped O-21's timing idea (cube events into the lower half of the deck): the setup stays simple. Pirate Blockade's ransom equal to the round number is candidate `pirate-ransom-round` |

## Decided by the designer (2026-11-29)

| # | Decision |
|---|---|
| DD-154 | Applied `pirate-ransom-round`: Pirate Blockade: the ransom is 🟡 equal to the round number (not 3) |
| DD-155 | Applied `bolivar-2`: Simón Bolívar (4 🔔): at the end, +2 🏅 for each colony you hold as a patriot (not +3) |
| DD-156 | Applied `start-gold-5`: Setup: each player starts with 5 🟡 |
| DD-157 | Applied `franklin-1`: Benjamin Franklin (5 🔔): each card that makes 🔔 makes 1 more (not 2) |
| DD-158 | Applied `native-war-path`: War, the King's army: each settlement at hostility 4–5 puts 🟥 equal to its population on the slot of the nearest patriot colony, instead of 1 🟥 to the Royal Army |
| DD-159 | Applied `stockade-keeps-buildings`: Stockade: a raid on your colony takes resources but never a building. Fort: no raids on your colonies |
| DD-160 | Applied `settlement-defence-1`: Attacking a settlement: it defends with its terrain + 1, not its population |
| DD-161 | With no loyalist, the war starts with the current first player (was the player with the most 🔔). Conversion: direct (rulebook wording) |
| DD-162 | Rulings: a colony taken in the war may take a nation past 3 colonies (a nation token marks it if the markers run out); a tribe's hostility is red cubes on one of its cards; the round track, numbered, is on the Europe board. Components list adds alliance markers, the first-player marker, round and tax markers, settlement markers numbered 1–6. Conversion: direct (rulebook wording) |
| DD-163 | English card names: Pontiac’s Rebellion, Smugglers’ Cache, Natives’ Ambush, Predator’s Lair, Smugglers’ Cave, Simón Bolívar, Hernán Cortés, Juan de Sepúlveda, Bartolomé de las Casas, Ponce de León, Thaddeus Kościuszko; ids unchanged. «Обстрел» stays the Russian word |
| DD-164 | Applied `explore-diagonal`: Explore (1 point): reveal a closed fragment next to the one your ship or pawn is in, also diagonally |
| DD-165 | Starting hands: every nation starts with 5 cards. France: Sailor → Slave; Netherlands: Preacher → Slave; Sweden, Denmark, Russia, Courland and Scotland add a Criminal (nation card, no bonus, only production). Stars: ★ England, Portugal, Spain, France, Netherlands; ★★ Sweden; ★★★ Courland; ★★★★ Russia, Scotland; ★★★★★ Denmark. Tested in [nations-2026-11-29.md](nations-2026-11-29.md). Conversion: component (2 Slave and 5 Criminal nation cards; French Sailor and Dutch Preacher leave the decks; `starting units` and `difficulty` columns) |
| DD-166 | The native agent card is renamed Convert (Неофит), apart from the Brave (Воин) war card; id `indian`, effect and copies unchanged. The rulebook reference lists it with the Brave, Militia and Mercenary as Special agents (Особые агенты). Conversion: direct (card name and rulebook wording) |
| DD-167 | Applied `convert-fisher`: Convert: production +2 🐟; it no longer adds 🗡️. Conversion: direct (card text «производство: +2 🐟») |
| DD-168 | Applied `converts-4`: Converts: 4 cards in the pile, not 8. Conversion: component (4 Convert cards instead of 8) |
| DD-169 | Cane Planter: production +2 🌿 on grassland (was +1 🌿 on an island of 3 cells or fewer), a better Farmer. Trapper: production +2 🌿 in forest (was +1). Tested in [nations-2026-11-29.md](nations-2026-11-29.md) §11: each bonus is used about 10–40× more often, no nation's strength moves. Conversion: direct (effect text: «производство: +2 🌿 на лугу», «производство: +2 🌿 в лесу») |
| DD-170 | Starting decks are the nation's unique agent plus common agents, taken out of the common agents at setup; the rest is the agent deck, so its make-up depends on the nations in play. Common copies: Colonist, Criminal, Preacher, Sailor, Slave 2 → 6, Soldier 6 → 10 (enough for 5 nations plus at least 1 left). A removed starting agent is a common card (common discard); only unique agents leave the game. The 40 nation copies of common agents are gone. Conversion: component (73 common agent cards instead of 49 + 40 nation cards; 10 unique agent cards) and rulebook wording (setup, B-10) |
| DD-171 | Applied `agent-counts`: Common agents: Colonist, Criminal, Preacher, Sailor 5 cards each; Soldier 6; Captain 2; Scout and Craftsman 1. Slave stays at 6. With 5 nations the starting decks may take every Colonist, Criminal, Preacher or Sailor. Conversion: component (common agents 73 → 61 cards) |
| DD-172 | Applied `puritan-3`: Puritan: production +3 ✝️ (was +2). Conversion: direct (card text «производство: +3 ✝️») |
| DD-173 | Applied `trader-5`: Trader: price 5 🟡 (was 6). Conversion: direct (card price) |
| DD-174 | Trade: 1 point per 3 🟡 (was 5); goods start at 7 🟡 (was 5); the price cap is 7 for every resource (was 5). Jakob Fugger: 1 point per 2 🟡 (was 3, so he keeps his edge). Tested in [nations-2026-11-29.md](nations-2026-11-29.md) §12: sales about 2.5 a game (was 0.9), gold about 8 points (was 2.5), every nation within its interval. Conversion: direct (score rule «3 🟡 = 1 🏅»; goods price track starts at 7 and every track runs to 7; Fugger's text «+1 ПО за каждые 2 🟡 (вместо 3 🟡)») |
| DD-175 | Main mechanics and win strategies defined, with targets ([strategies.md](strategies.md)): 13 mechanics players act on (exploration, colonies, production, buildings, trade, hiring, bells, crosses, Founding Fathers, natives by gift, preaching and attack, paying tax) and 11 strategies (Revolution, Trader, Colonialist, Loyalism, Explorer as secondary, Native friend, Conquistador, Builder, Educator, Deck builder, Preacher), and the Raider, who attacks the other players. The loyalist should have an equal chance to win, about 25% at 4 players (replaces DD-26's 15%), and about 25% of players losing every colony is fine. Each strategy is a bot personality; a bot left to chance draws its strategy from its nation's list (Spain mostly Conquistador, England Revolutionary and Preacher, the Netherlands Trader), and at setup a player may pick a strategy, Random or Balanced. Conversion: none (design targets and bots) |
| DD-176 | Scoring: 1 point per 3 ✝️ held at the end (new) and per 3 unspent 🔔 (was 2), like 1 per 3 🟡, so gold, bells and crosses score alike and every strategy shows on the score track. Was O-27; the chapel paying every round was rejected. Tested (2,000 games, strategies by nation): Preacher wins 22% → 28%, gathering crosses no longer loses (27% against 25%), Revolutionaries 42% → 35%, loyalist 25%, no nation shifts; the war starts on bells in 19% of games instead of 35%, and the Colonialist bot falls 20% → 16% ([strategies.md](strategies.md#8-why-crosses-are-rarely-gathered)). Conversion: direct (score track; `score.bellsPerPoint` 3, new `score.crossesPerPoint` 3). Table wording: «Конец игры: 1 ПО за каждые 3 🟡, 3 🔔 и 3 ✝️» |
| DD-177 | The Colonialist and the Raider merged into one strategy, the **Expansionist**: grows and harasses the other players where they are weak, to interrupt their trade and production. Bot weights colonies 1.4, raids on players 3, strength 1.2, no extra hiring; it takes both old strategies' places in the nation lists. Tested: level with the normal bot in the same seat (+0.16 ±0.69), founds 2.1 colonies and attacks twice as often; drawn by nation it wins 25% ([strategies.md](strategies.md#why-the-colonialist-loses)). Conversion: none (bots) |
| DD-178 | Applied `jefferson-one`: Thomas Jefferson takes the cheapest Father free (was the two cheapest, one after the other, DD-129); the limit of six stays. In the 4-player AI game t4a he gave three Fathers for 4 🔔, the one Father always worth taking. Not tested. Conversion: direct (`fathers.thomas_jefferson.onGain`: one `cheapestFather`). Table wording: «Бесплатно получи отца-основателя с наименьшей ценой в 🔔. Можешь иметь 6 Отцов-Основателей.» |
| DD-179 | Loyalist: the player with the fewest 🔔; if the fewest 🔔 tie, there is no loyalist. ✝️ and 🟡 no longer break the tie (was DD-150). By the designer, from a playtest. Not tested. Conversion: direct (rule text, War, sides). Table wording: «если наименьшее число 🔔 у нескольких игроков, лоялиста нет» |
| DD-180 | The Exchange action removed (was R-13: discard 2 cards, the played one included, draw 1): unlikely ever to be played, and Supply already swaps a weak card. The criminal and the slave can still be discarded to pay a card cost. By the designer. Not tested. Conversion: direct (delete the action from the rulebook and the player aid; criminal/slave text «может быть сброшен в уплату за карту»). |
| DD-181 | Olaudah Equiano (1 🔔): every slave in your pool is replaced, with no stop at the 4-agent minimum (a swap never shrinks the pool; with no agent left to draw, the rest stay), and each replaced slave gives +1 🔔. He was a near-even trade: a slave (3 🟡, +1 production) for a random agent. By the designer. Not tested. Conversion: direct (`fathers.json` Olaudah Equiano effect). Table wording: «Удали всех агентов <i>раб</i> из своей колоды; за каждого возьми нового агента с верха колоды в свой сброс и +1 🔔» |
| DD-182 | Explore goes by cells, not fragments (M-5; replaces DD-164): a token reveals a closed fragment only when its own cell touches it, by a side or a corner. Exploring from anywhere in the neighbouring fragment read oddly, more so on screen, where the fragments of open land are not marked. `explore.diagonal` now says whether a corner counts; «Copy the charts» (`revealAdjacent`) still reveals the fragments around its own. By the designer. Not tested. Conversion: direct (rulebook, Explore). Table wording: «За 1 💨 откройте закрытый фрагмент, которого касается клетка вашей фишки — стороной или углом» / “For 1 💨, turn face up a face-down tile that your token’s cell touches, by a side or a corner.” |

## Decided by the designer (2026-12-02)

| # | Decision |
|---|---|
| DD-183 | Applied `tax-linear-2`: The tax equals the round number. Pay it and gain 2 🔔, or refuse. The tax track and tax marker leave the game |

## Source edits still to make

The spreadsheet is published from `rules/`; what is left is the document, which the new rulebook replaces.

| Edit in the document | From |
|---|---|
| Describe the two rings | DD-12 |
| Salon: up to 2 Fathers | DD-22 |
| Starting decks, stars, Торговец, Поселенец, Эквиано: follow the spreadsheet | DD-6 |
| Food is 🐟 only | DD-67 |
| Planter and Cane Planter names | DD-68 |
| Royal Army: cube attacks with 1; called Royal Army | DD-49, DD-61 |
| Tax: no bell for refusing; 1 cube | DD-50, DD-52 |
| 2 players: no loyalist | DD-58 |
| Recruiting is an action | DD-60 |
| Colonies may be on the map edge | DD-62 |

## To adopt a change

1. `pnpm rules apply proposed <id>` (or Design bench → Export → Into the rules): writes `rules/`, rebuilds, logs here.
2. Update the printed texts it lists (`pnpm rules todo`), then `pnpm rules:review`.
3. `pnpm rules:sheet publish`.
