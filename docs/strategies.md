# Main mechanics and win strategies

Defined by the designer on 2026-11-30 (DD-175). This is what should balance before any more rebalancing: the mechanics players act on, the ways to win, and the targets that say when they are in balance. Nothing here changes `rules/`.

The figures are from the current rules (DD-174) and the Normal bot, hire weight 2, at 4 players:
- **Mixed:** 2,400 games, each of the 12 personalities in 800 seats.
- **By nation:** 2,000 games where every bot draws its strategy from its nation's list (§4), as the game now does. These include the Raider and the defending Trader (2026-11-30).

## 1. Goal

1. **Every main mechanic is used**, and each one shows up across the various game scenarios: maps, natives, rivals and events. No mechanic is a trap that loses when used, and none is a must that every winner needs.
2. **The strategies are in balance.** A player can win in different ways.
3. **The game decides.** The map, the natives, the other players, the events and the cards on offer change which strategy is best, so players have to read the game and react. No strategy is best everywhere.

## 2. Main mechanics

These are the mechanics a player acts on. Events and the map are the conditions they react to.

| # | Mechanic | Rules |
|---|---|---|
| M1 | Exploration | ship moves, revealing tiles, ruins and wrecks (M, X) |
| M2 | Colonies | founding, up to 3 (F) |
| M3 | Production | cells, docks, work in buildings (R-1–R-8) |
| M4 | Buildings | timber into buildings, at most 6 (R-9) |
| M5 | Trade | Europe market, custom house, smuggling (A, R-11, R-14) |
| M6 | Hiring | the pier (A) |
| M7 | Bells | producing bells, propaganda; the war at 20 🔔 (B, W-1) |
| M8 | Crosses | producing crosses, recruiting (R-15, A) |
| M9 | Founding Fathers | the salon, the Fathers' effects (B) |
| M10 | Natives: gift | a resource for lower hostility (N-5) |
| M11 | Natives: preach | crosses for a native agent (N-6) |
| M12 | Natives: attack | raids on settlements, loot (N-7) |
| M13 | Paying tax | paying or refusing, the Royal Army (T) |

## 3. Strategies and the bots that play them

Each strategy is a bot personality (`packages/bots/src/weights.ts`). Its signature is what a player following it does, read from the game record. A player may follow more than one.

| Bot | Plan | Signature in the record | Favoured when | Countered by | Leans on (weights) |
|---|---|---|---|---|---|
| **Revolutionary** | the bell race | 12+ 🔔 produced, patriot | town hall, newspaper, Franklin; slow rivals | rivals racing bells; a big Royal Army | bells 1.6, ending early, never the King |
| **Trader** | the gold race; still builds and defends | 4+ sales | crop land, mountains, a custom house, high prices | falling prices, events, rivals selling the same | trade 3, crops, strength 1.5, buildings 1.2, keeping a colony |
| **Expansionist** | grows and harasses the other players where they are weak (the Colonialist and Raider merged, DD-177) | 2+ colonies and 1+ attack | open land, weak or rich neighbours; Russia, Scotland, Sweden | forts, stockades, strong neighbours | colonies 1.4, raids on players 3, strength 1.2 |
| **Loyalist** | staying low on bells; combines with Trader or Expansionist | the loyalist | a bell race already lost; a big Royal Army | patriots defending; counter-sieges | the King's side 2, strength, buildings |
| **Explorer** | secondary, not expected to be strong | 10+ 🟡 from sites, loot, exploring | many unexplored tiles, ruins and wrecks | rivals exploring first; skull events | exploring 2, ruins and wrecks 4 |
| **Native Friend** | gifts and alliances | 3+ gifts and alliances | many friendly settlements nearby | hostile tribes; rivals raiding them | alliances 3, raids on natives 0.3 |
| **Conquistador** | eliminates the natives | 2+ attacks | rich, weak settlements nearby | allied natives, forts | raids on natives 3, strength, hiring |
| **Builder** | all six buildings | 6 buildings | forest, timber | raids that destroy buildings | buildings 2.5, timber 1.4 |
| **Educator** | an army from an early school and university | university and 3+ teachings | timber early, educated agents | the cost of the university | teaching 2.5, buildings, strength |
| **Deckbuilder** | hiring, preaching, crosses | 3+ hires | gold, a good pier | the dilution of a five-card hand | hiring 4, crosses, preaching |
| **Preacher** | gathers crosses | 5+ ✝️ gained or 2+ sermons | a chapel, the Puritan, friendly natives | hostile tribes, few converts left | crosses 0.6, preaching |
| **Balanced** | none | — | — | — | the base weights |

The old Rebel is now the Revolutionary, the Missionary is split into the Native Friend and the Preacher, the Conquistador raids natives, and the Defender, then the Colonialist and the Raider, became the Expansionist (DD-177).

## 4. Strategies by nation

When a seat's strategy is Random (the default at setup), the bot draws it from its nation's list, by these weights (`NATION_STRATEGIES` in `packages/bots/src/strategies.ts`). They follow each nation's own agent. At setup a player can also pick any one strategy, or Balanced.

| Nation (own agent) | Strategies, by weight |
|---|---|
| France (Trapper: crops in forest) | Native Friend 3, Trader 3, Expansionist 2, Explorer 1, Revolutionary 1, Preacher 1 |
| Netherlands (Negotiant: +1 🟡 a sale) | Trader 5, Expansionist 2, Deckbuilder 2, Loyalist 2, Builder 1, Native Friend 1 |
| England (Puritan: +3 ✝️) | Revolutionary 4, Preacher 4, Expansionist 2, Educator 1 |
| Portugal (Navigator: +4 💨) | Explorer 4, Trader 3, Expansionist 3, Conquistador 1, Deckbuilder 1 |
| Spain (Conquistador: +2 🗡️, +2 more against natives) | Conquistador 5, Expansionist 3, Loyalist 2, Preacher 1, Explorer 1 |
| Sweden (Settler: buildings −1 🪵) | Builder 4, Expansionist 4, Educator 2, Revolutionary 1, Native Friend 1 |
| Denmark (Cane Planter: +2 🌿 on grassland) | Trader 4, Builder 2, Loyalist 2, Expansionist 2, Deckbuilder 1 |
| Russia (Cossack: +2 🗡️, crops on tundra) | Expansionist 5, Conquistador 2, Loyalist 2, Trader 2, Explorer 1 |
| Courland (Adventurer: hiring −2 🟡) | Deckbuilder 5, Expansionist 3, Explorer 2, Trader 1, Conquistador 1 |
| Scotland (Highlander: +1 🗡️, +2 more in mountains) | Expansionist 5, Educator 3, Revolutionary 2, Conquistador 1, Builder 1 |

## 5. Targets

These are the targets of `ai-and-testlab.md` §5, changed and extended by DD-175:

| Target | Range | Measured how |
|---|---|---|
| Each main mechanic is used | by at least 30% of players at the level in §6 | games by nation |
| No mechanic is a trap or a must | players who use it win 20–35% | games by nation |
| Each strategy is viable | its bot wins 20–30% in mixed games and in games by nation; the Explorer, being secondary, may be lower | both |
| Wins are spread | no strategy takes more than 30% of all wins, each at least 10% (Explorer excepted) | games by nation |
| The game decides | each strategy has a condition (map, natives, rivals, events) in which it is the best; none is best in all | games split by condition |
| Players who lose every colony | about 25% | both |
| Loyalist wins | about 25% (20–30%) at 4 players, an equal chance | both |
| Nation win rate | 20–30% for one-star nations (unchanged) | games by nation |

## 6. Where the game is now (KPIs, after DD-176)

The current rules (DD-176: 🟡, 🔔 and ✝️ each 3 a point), the current bots, 4 players:
- **By nation:** 2,000 games where every bot draws its strategy from its nation's list.
- **Mixed:** 2,600 games where each of the 13 bots plays 800 seats.

✅ is inside the target, ⚠️ outside. ± is the 95% margin.

### The game

| KPI | By nation | Mixed | Target |
|---|---|---|---|
| Nation wins | 20–31% (Netherlands 31%, Scotland 20%) | — | 20–30% ✅ |
| Loyalist wins | 25% | 26% | about 25% ✅ |
| Players who lose every colony | 22% | 22% | about 25% ✅ |
| Colonies that survive the war | 60% | 60% | 40–70% ✅ |
| Games over before round 8 | 3% | 4% | under 25% ✅ |
| War started by bells (else round 10) | 19% | 20% | — |
| Rounds; score | 9.80; 18.2 | 9.76; 18.3 | — |

Points a player, by nation: colonies 5.6, gold 5.4, buildings 3.3, Fathers 1.8, agents 1.3, unspent bells 0.5, crosses 0.2, card bonuses 0.1.

### Mechanics (by nation)

| Mechanic | Level counted as use | Players (target 30%+) | Wins when used (20–35%) | Others |
|---|---|---|---|---|
| Exploration | 5+ 🟡 from sites, loot, exploring | 36% ✅ | 28% ✅ | 23% |
| Colonies | 2+ founded | 56% ✅ | 23% ✅ | 28% |
| Production | 10+ plays | 93% ✅ | 26% ✅ | 11% |
| Buildings | 4+ | 68% ✅ | 30% ✅ | 15% |
| Trade | 3+ sales | 39% ✅ | 34% ✅ | 20% |
| Hiring | 2+ hires | 63% ✅ | 24% ✅ | 27% |
| Bells | 8+ 🔔 produced | 24% ⚠️ | 32% ✅ | 23% |
| Crosses | 3+ ✝️ gained | 19% ⚠️ | 27% ✅ | 25% |
| Founding Fathers | 3+ | 43% ✅ | 31% ✅ | 20% |
| Natives: gift | 2+ | 27% ⚠️ | **14% ⚠️** | 29% |
| Natives: preach | 1+ | 24% ⚠️ | 21% ✅ | 26% |
| Natives: attack | 1+ | 29% ⚠️ | 25% ✅ | 25% |
| Paying tax | at least once | 61% ✅ | 26% ✅ | 24% |

Gifts are the only trap left. Five mechanics are used by fewer than 30% of players, though attacks and gifts are close.

### Strategy bots

With the Expansionist (DD-177). By nation: 2,000 games; mixed: 2,400 games, each of the 12 bots in 800 seats.

| Bot | Mixed wins (20–30%) | By nation: share of seats | Wins (20–30%) | Share of all wins | Lost every colony | Plays its signature | Balanced bot, same |
|---|---|---|---|---|---|---|---|
| Builder | 34% ±3 ⚠️ | 7% | 31% ±4 ⚠️ | 8% | 20% | 81% | 46% |
| Preacher | 25% ±3 ✅ | 6% | 29% ±4 ✅ | 7% | 26% | 56% | 18% |
| Loyalist | 30% ±3 ✅ | 7% | 28% ±4 ✅ | 8% | 26% | 24% | 24% |
| Trader | 22% ±3 ✅ | 16% | 27% ±2 ✅ | 17% | 19% | 54% | 31% |
| Revolutionary | 26% ±3 ✅ | 7% | 26% ±4 ✅ | 8% | 21% | 33% | 19% |
| Educator | 27% ±3 ✅ | 5% | 26% ±4 ✅ | 5% | 11% | 44% | 12% |
| **Expansionist** | 27% ±3 ✅ | 25% | **25% ±2 ✅** | 26% | 15% | 30% | 11% |
| Deckbuilder | 23% ±3 ✅ | 7% | 22% ±3 ✅ | 6% | 20% | 76% | 29% |
| Explorer (secondary) | 24% ±3 ✅ | 8% | 21% ±3 ✅ | 7% | 24% | 59% | 21% |
| Native Friend | 15% ±2 ⚠️ | 5% | 18% ±4 ⚠️ | 4% | 24% | 86% | 15% |
| Conquistador | 20% ±3 ✅ | 8% | 17% ±3 ⚠️ | 5% | 24% | 42% | 8% |
| Balanced | 27% ±3 | — | — | — | — | — | — |

- **The Expansionist is on target:** 25–27% wins, and its 26% share of wins matches its 25% of seats. Drawn by nation it founds 2.19 colonies, keeps 1.28 (others 1.05), attacks 0.70 times a game, is the loyalist in 26% of games, and loses every colony in 15%.
- **9 of 11 strategies are on target** in games by nation.
- **Builder is high** (31–34%). **Native Friend (15–18%) and Conquistador (17–20%) are low.**
- The game: nation wins 21–31%, loyalist 24–26%, players who lose every colony 20–21%, colonies kept 61%, games over before round 8 4–5%.

### Strategy signatures (by nation)

These count whoever did a strategy's things, whatever bot they were. 2,000 games with the Expansionist (DD-177).

| Strategy | Players | Wins | Others |
|---|---|---|---|
| Revolutionary | 17% | 35% | 23% |
| Trader | 26% | 36% | 21% |
| Expansionist (2+ colonies and 1+ attack) | 18% | 23% | 25% |
| Loyalist | 25% | 24% | 25% |
| with Trader | 6% | 40% | 24% |
| with 3 colonies | 8% | 27% | 25% |
| Explorer | 25% | 28% | 24% |
| Native Friend | 17% | **13%** | 28% |
| Conquistador | 16% | 25% | 25% |
| Builder | 39% | 31% | 21% |
| Educator | 13% | 36% | 23% |
| Deckbuilder | 29% | 23% | 26% |
| Preacher | 21% | 24% | 25% |

## 7. Gaps, in order

1. **The Native Friend and the Conquistador,** at 15–20%. Both natives strategies are at the bottom: gifts still lose (O-28 open), and the Conquistador fell after the Expansionist took its seats.
2. **Gifts and the Native Friend:** givers win 14% against 29%, and the Native Friend bot wins 18–20%. O-28, gifts that ally, is still open.
3. **Mechanics used by fewer than 30%:** bells 24% (fewer since DD-176), crosses 19%, preaching 24%, gifts 27%, attacks 29%.
4. **The Loyalist and Builder bots are slightly high,** at 30–31%.
5. **"The game decides" is not measured yet.**

### Why the Colonialist loses

The Colonialist does its job. It founds the most colonies (2.3 against 1.9), keeps the most (1.5 against 1.2), and is the bot least often wiped out (10% against 17%). It still loses in every nation: by nation it wins 12–24%, while the same nation's other bots win 22–30%. So the nation mix is not the cause.

**Seat test.** One seat played by a Colonialist variant, against normal bots in the other seats, compared with a normal bot in the same seat. 2,000 games each, current rules:

| Seat | Gain | Wins | Founded | Kept | Loyalist | Buildings | Fathers | Bells made | Gold points | 🟡 on hiring |
|---|---|---|---|---|---|---|---|---|---|---|
| Normal bot | — | 25% | 1.88 | 1.16 | 25% | 4.5 | 2.4 | 6.2 | 6.9 | 13.3 |
| Colonialist | **−1.50 ±0.73** | 16% | 2.28 | 1.55 | **40%** | 3.3 | 1.8 | 4.5 | 4.2 | 19.4 |
| without the hire weight | −1.52 ±0.73 | 17% | 2.30 | 1.51 | 37% | 3.3 | 1.7 | 4.1 | 5.1 | 14.4 |
| without the strength weight | −1.23 ±0.73 | 18% | 2.45 | 1.54 | 37% | 4.1 | 2.1 | 5.0 | 4.8 | 20.0 |
| without the colony weight | −1.07 ±0.74 | 19% | 1.76 | 1.34 | 36% | 3.6 | 2.0 | 5.1 | 4.5 | 20.6 |
| without keeping a colony | −1.58 ±0.72 | 16% | 2.28 | 1.52 | 38% | 3.5 | 1.9 | 5.1 | 4.2 | 19.5 |
| never siding with the King | −1.46 ±0.73 | 16% | 2.28 | 1.55 | 40% | 3.3 | 1.8 | 4.5 | 4.2 | 19.5 |
| no army (colonies only) | −0.98 ±0.75 | 20% | 2.46 | 1.47 | 34% | 4.1 | 2.0 | 4.8 | 6.5 | 12.2 |
| with bells 1.5 | −1.92 ±0.72 | 16% | 2.24 | 1.48 | 33% | 3.3 | 1.9 | 6.3 | 3.8 | 19.1 |

Points against the normal bot in the same seat: colonies +1.5, gold −2.7, buildings −0.75, Fathers −0.4, unspent bells −0.2. The net is −2.7.

**What is specific to it:**
1. **The army doesn't pay for itself.** It spends 19 🟡 hiring against 13, and sells less, which costs 2.7 points of gold. Yet as a patriot it keeps only 1.2 of its ~2.3 colonies. In the war the Royal Army is split across every patriot colony (W-5), so three colonies take three shares, and one hand of cards has to defend all three. Without the army weights it loses half as much (−0.98).
2. **Expansion makes it the loyalist.** Founding and guarding colonies takes the actions that would make bells, so it has the fewest bells in 34–40% of games, against 25%. The loyalist is decided by bells alone, so telling the bot to avoid the King's side changes nothing. As loyalist its colonies score 4 instead of 6. Valuing bells more brings its bells up to normal, but it is still the loyalist in 33% of games and loses more elsewhere.
3. **No single weight is the cause.** Removing any one recovers at most 0.4 points. The plan itself pays too little: under the current rules a second or third colony, plus an army to hold it, costs more than it scores.

**Directions** (rules, none tested yet):
- Holding many colonies pays more, such as a bonus for 3 colonies held after the war.
- Colonies make bells, so a wide player does not fall into the loyalist role by default.
- Defence scales with colonies, such as each colony getting a free Militia in the war.

**Outcome (DD-177):** the Colonialist and the Raider are merged into the **Expansionist**: grow, and harass rivals where they are weak. Seat tests against normal bots in the same seat:

| Weights | Gain | Wins | Founded | Kept | Loyalist | Attacks | 🟡 on hiring |
|---|---|---|---|---|---|---|---|
| Normal bot | — | 25% | 1.88 | 1.16 | 25% | 0.34 | 13.3 |
| Raider (raids 4, strength 1.4, hiring 2.8) | −0.11 ±0.72 | 22% | 1.76 | 1.27 | 28% | 0.90 | 19.3 |
| Colonialist + raids (hiring 3, strength 1.5) | −1.92 ±0.73 | 17% | 2.30 | 1.50 | 38% | 0.86 | 19.1 |
| Lighter army (colonies 1.5, raids 4, strength 1.4, hiring 2.8) | −1.22 ±0.73 | 17% | 2.21 | 1.47 | 34% | 0.78 | 19.3 |
| **Expansionist: colonies 1.4, raids 3, strength 1.2** | **+0.16 ±0.69** | 23% | 2.14 | 1.37 | 30% | 0.68 | 13.1 |
| Raids 4, strength 1.3 | −0.73 ±0.72 | 21% | 2.17 | 1.37 | 29% | 0.80 | 13.3 |

Dropping the extra hiring is what makes it work: the army comes from the normal budget. The Colonialist's bigger army cost more than it saved, and it rarely held its colonies through the war.

## 8. Why crosses are rarely gathered

| Where crosses come from | Per player a game |
|---|---|
| Ruins and wrecks | 0.64 |
| Working the chapel or church | 0.38 |
| Events | 0.02 |

| Where they go | Per player a game |
|---|---|
| Preaching | 0.20 |
| Recruiting | 0.08 |
| William Bradford | 0.08 |

1. **Only a building makes crosses, and each batch takes a card.** The chapel (2 🪵) gives 2 ✝️ each time an agent works it (+1 Preacher, +2 Priest, +3 Puritan), and the church 4. Only 4% of players build a chapel, and even England, with the Puritan, builds one in 5% of games.
2. **What crosses buy is worth less than the cards spent on them.**
   - **Recruiting** costs the round number in crosses plus a card, for one agent. In round 5 that is 5 ✝️, about 2–3 chapel plays, plus the recruit play: 3–4 cards for one agent. Hiring the same agent takes 1 card and 3–6 🟡.
   - **A convert** produces +2 🐟 and has no education, and only 4 exist.
   - **Crosses don't score.**
3. **Players who do build a chapel** gain about 10 ✝️, spend about 3, and win 21%.

**Test: the chapel pays every round.** The rules already have the switch (`crosses.everyRound`): the best cross building gives its ✝️ at the end of each round without a card. 2,000 games, strategies by nation, same seeds:

| Variant | Chapel built | ✝️ gained | Spent recruiting / preaching | Recruits | Sermons | Crosses used (3+) | Preacher wins | Score | Nation wins |
|---|---|---|---|---|---|---|---|---|---|
| Now | 4% | 1.0 | 0.1 / 0.2 | 0.02 | 0.34 | 14% | 22% | 18.0 | 21–29% |
| **Chapel every round** | **65%** | **10.3** | **3.1 / 1.0** | **0.44** | **0.62** | **70%** | **26%** | 17.8 | 20–29% |
| Recruiting without a card | 4% | 1.0 | 0.0 / 0.2 | 0.00 | 0.34 | 14% | 24% | 18.1 | 21–30% |
| Both | 65% | 9.7 | 0.1 / 1.1 | 0.00 | 0.67 | 70% | 28% | 17.7 | 19–31% |

- **The chapel every round fixes the source.** Chapels go from 4% to 65% of players, crosses are used by 70%, recruiting and preaching both rise, the Preacher wins 26%, and no nation moves beyond the noise (England +0.5 ±1.1).
- **Recruiting without a card adds nothing, and with the chapel it is worse.** The free recruit, at the round number in crosses, is taken almost never, and the bots stop recruiting.
- **The catch:** with the switch on, the chapel can no longer be worked, so the Puritan's +3 ✝️, the Preacher's +1 and the Priest's +2 do nothing. A full version would keep both: the income each round, and working the chapel for more with those agents. Not tested.
- Crosses are still gained faster than spent (10 against 4). A better sink, such as crosses that score or convert to bells at the end, would make them count. Not tested.

**Rejected by the designer** (2026-11-30): the chapel paying every round. Next: crosses that score (below).

**Test: unspent crosses score** (the designer's idea). 1 point per 2, 3 or 5 ✝️ held at the end, with the cap of 15 kept. This is test code in the worktree (`score.crossesPerPoint`), and the bots value a cross at least at its share of a point. 2,000 games, strategies by nation, same seeds:

| Crosses a point | Chapel built | ✝️ gained | Crosses used (3+) | Points from crosses | Preacher wins | Players with a chapel win | England | Score | Nation wins |
|---|---|---|---|---|---|---|---|---|---|
| none (now) | 4% | 1.0 | 14% | 0 | 22% | 15% | 25% | 18.0 | 21–29% |
| 5 | 4% | 1.3 | 17% | 0.09 | 24% | — | +0.6 ±0.6 | 18.1 | 21–29% |
| 3 | 4% | 1.4 | 19% | 0.18 | 26% | — | +0.4 ±0.8 | 18.3 | 21–28% |
| **2** | **7%** | **1.7** | **22%** | **0.37** | **29%** | **22%** | 28% (+0.2 ±1.0) | 18.3 | 21–29% |

- **Scoring makes the Preacher a strategy.** At 2 ✝️ a point, the Preacher bot wins 29% (was 22%) and scores 1.5 points from crosses. Players who build a chapel win 22% (was 15%), and England 28%. No nation moves beyond the noise.
- **3 a point is the milder step:** the Preacher wins 26%. At 5 a point it barely matters.
- **It doesn't make crosses common.** Even at 2 a point, only 7% of players build a chapel and 22% gather 3+ crosses, below the 30% use target. The source is still the limit: a chapel, then a card for every 2–3 ✝️. Crosses outside the Preacher's plan would need another source, such as the Preacher agent adding +1 ✝️ to any production, or a cross from each calm settlement nearby. Not tested.

**Test: everything at 3 a point** (the designer's idea). 1 point per 3 ✝️ and per 3 unspent 🔔 (was 2), like gold at 3 🟡. Bells alone at 3 are shown too, to tell the two changes apart. 2,000 games, strategies by nation, same seeds:

| | Now | ✝️ 3 a point | 🔔 3 a point | **Both: 🟡, 🔔, ✝️ all 3 a point** |
|---|---|---|---|---|
| Points from crosses / unspent bells | 0 / 1.22 | 0.18 / 1.22 | 0 / 0.51 | 0.19 / 0.51 |
| Bells made a player | 6.8 | 6.8 | 5.4 | 5.5 |
| War started by bells / by round 10 | 35% / 65% | 36% / 64% | 19% / 81% | **19% / 81%** |
| Rounds; games over before round 8 | 9.57; 7% | 9.55; 7% | 9.79; 3% | 9.80; 3% |
| Players gathering 3+ ✝️; their wins (others) | 14%; 21% (26%) | 19% | — | **19%; 27% (25%)** |
| Revolutionaries (12+ 🔔); their wins (others) | 21%; 42% (21%) | — | — | **16%; 35% (23%)** |
| Bots' wins | 19–30% | 19–30% | 17–30% | 16–31% |
| Preacher / Revolutionary / Colonialist bot | 22% / 28% / 20% | 26% / 29% / 19% | 24% / 26% / 17% | **28%** / 28% / **16%** |
| Loyalist wins; players who lose every colony | 22%; 23% | 22%; 22% | 26%; 21% | 25%; 22% |
| Nation wins | 21–29% | 21–28% | 21–33% | 20–31% |
| Score | 18.0 | 18.3 | 18.1 | 18.2 |

- **Everything at 3 levels the score track.**
  - The Preacher bot wins 28%, and gathering crosses stops losing: 27% against 25%.
  - Bells stop being close to a must. Revolutionaries win 35% instead of 42%.
  - The loyalist moves to the target, 25%.
- **The bell race slows.** Unspent bells are worth less, so players make fewer (5.5 against 6.8). The war starts on bells in 19% of games instead of 35%, and most games now run to round 10. That is inside the targets (under 25% end before round 8), but it is a real change to the pace.
- **No nation moves beyond the noise.** The largest are the Netherlands and Denmark +1.0 ±1.1, and France −0.8 ±1.1.
- **The Colonialist bot falls to 16%,** further below the range. It is already the weakest strategy, and this makes it weaker. It needs its own fix either way. Since replaced by the Expansionist (DD-177).

**Applied by the designer (DD-176, 2026-11-30):** it simplifies the rules, and every strategy shows on the score track, so players see it and have to weigh it.
- **Rule:** «Конец игры: 1 ПО за каждые 3 🟡, 3 🔔 и 3 ✝️».
- **Conversion:** direct (the score track and two settings: `score.bellsPerPoint` 3, and a new `score.crossesPerPoint` 3).

## 9. Gifts that make an alliance (test build)

**The designer's rework:** a gift that brings the tribe's hostility to 0 also allies the settlement with the giver, without the 🎓 agent or a separate action. This is test code in the worktree (`natives.giftAlly = 0`), and the bots value the alliance a gift brings. 2,000 games, strategies by nation, same seeds:

| | Now | Gift to 0 allies |
|---|---|---|
| Gifts a player a game | 1.10 | **1.43** |
| Alliance actions | 0.43 | 0.19 (gifts do it instead) |
| Native Friend bot wins | 21% | **24%** |
| Native Friend bots that lose every colony | 30% | **18%** |
| Players who lose every colony | 23% | 20% |
| Score | 18.0 | 18.7 |
| Nation wins | 21–29% | 19–31% |

- **The Native Friend becomes viable:** 24% wins, and it keeps its colonies, since allied Braves defend in the war.
- **Players who give 2+ gifts still win less (16% against 30%).** That figure is after the fact: players who give gifts are the ones next to hostile settlements. The bot result is the better guide.
- No nation shifts beyond the noise.

Proposal, in `docs/decisions.md` O-28:
- **Rule:** «Если дар снижает враждебность племени до 0, поселение заключает союз с дарителем».
- **Conversion:** direct (rule text).
- **To decide:** whether an alliance formed by a gift needs the 🎓 agent too.

## 9b. Bots that choose their strategy from the game (tested, not adopted)

**Idea:** a seat left on Random plays each strategy of its nation's list, and Balanced, forward on sampled hidden information. It does this at the start of rounds 1, 4 and 7, and keeps the strategy with the best forecast margin. Rivals in those playouts play a strategy drawn from their nation's list. Code: `packages/bots/src/adapt.ts`, with the switch `LEVELS[level].adapt` in `packages/bots/src/levels.ts`, off for every level.

**Full games** (seat 0 against bots drawing by nation, 813 games):
- Margin against the same seat playing its nation's draw: +0.50 ±1.15.
- Wins: 30% against 25%.

**Round-1 choice scored on known games** (the same games played with seat 0 fixed to each strategy):

| Choice at round 1 | Games | Gain over the nation draw | Gain over Balanced |
|---|---|---|---|
| 8 samples, 3 rounds ahead | 200 | −0.23 ±1.99 | −1.74 ±2.21 |
| 16 samples, 3 rounds ahead | 100 | +0.78 ±2.49 | −2.96 ±2.79 |
| 8 samples, to the end of the game | 100 | +2.18 ±2.86 | −1.56 ±2.40 |
| Leave Balanced only for a forecast lead of 5+ points | 100–200 | — | −0.49 to −1.30 |

**Why it doesn't help yet:**
- **Balanced was tuned by self-play; the strategy bots are hand-set.** On average, switching to one of them costs more than any per-game fit gains. Even always playing Expansionist or Educator does no better than Balanced on these games.
- **Short playouts scored by the forecast don't predict how a whole game goes.** The more the choice defers to Balanced, the better it scores.
- **A real gain of about 1 point needs some 1,000+ games per setting to show.**

To make it work, the strategy bots would first need tuning, each as strong as it can be while keeping its plan. That takes long tuning runs.

## 10. Limits of these figures

- **Signatures are after the fact.** A strategy's followers are the players who did its things, so a strong position can show up as a strong strategy. The bot results, where the plan is chosen in advance, are the better test.
- **The personalities are first versions.** They are weight changes on one bot, set by hand and not tuned. A weak result can mean a weak bot rather than a weak strategy; search bots and human games settle which.
- **"The game decides" is not measured yet.** That needs the records to carry conditions, such as settlements next to a player's colonies, crop and mountain cells in reach, timber, the Royal Army's size and the events drawn.

## 11. Next steps

1. The designer decides O-27 (chapel every round) and O-28 (gifts that ally).
2. Add the conditions to the game records, and measure which strategy is best where.
3. Then the natives strategies (Native Friend, Conquistador) and the strong Builder.
