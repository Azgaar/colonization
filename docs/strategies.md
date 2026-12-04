# Main mechanics and win strategies

Defined by the designer on 2026-11-30 (DD-175). This is what should balance before any more rebalancing: the mechanics players act on, the ways to win, and the targets that say when they are in balance. Nothing here changes `rules/`.

The figures in §6 are from the current rules (to DD-213, 2026-12-04) and the Normal bot, at 4 players, by `pnpm strategies`. The tests in §8–9d give their own sizes.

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
| **Expansionist** | grows and harasses the other players where they are weak (the Colonialist and Raider merged, DD-177) | 2+ colonies and 1+ attack on a player | open land, weak or rich neighbours; Russia, Scotland, Sweden | forts, stockades, strong neighbours | colonies 1.4, raids on players 3, strength 1.2 |
| **Loyalist** | staying low on bells; combines with Trader or Expansionist | the loyalist | a bell race already lost; a big Royal Army | patriots defending; counter-sieges | the King's side 2, strength, buildings |
| **Explorer** | secondary, not expected to be strong | 10+ 🟡 from ruins, wrecks, exploring | many unexplored tiles, ruins and wrecks | rivals exploring first; skull events | exploring 2, ruins and wrecks 4 |
| **Native Friend** | gifts and alliances | 5+ gifts and alliances | many friendly settlements nearby | hostile tribes; rivals raiding them | alliances 3, raids on natives 0.3 |
| **Conquistador** | eliminates the natives | 2+ attacks on settlements | rich, weak settlements nearby | allied natives, forts | raids on natives 3, strength, hiring |
| **Builder** | all six buildings | 6 buildings | forest, timber | raids that destroy buildings | buildings 2.5, timber 1.4 |
| **Educator** | an army from an early school and university | university and 5+ teachings | timber early, educated agents | the cost of the university | teaching 2.5, buildings, strength |
| **Deckbuilder** | hiring, preaching, crosses | 4+ hires | gold, a good pier | the dilution of a five-card hand | hiring 4, crosses, preaching |
| **Preacher** | gathers crosses | 15+ ✝️ gained or 3+ sermons | a chapel, the Puritan, friendly natives | hostile tribes, few converts left | crosses 0.6, preaching |
| **Balanced** | none | — | — | — | the base weights |

**How well the signatures pick out their bot** (revised 2026-12-04, after DD-213). A signature should be common for its own bot and rare for the others. 2,400 mixed games, share of seats showing it:

| Signature | Was | Own bot | Balanced | All other bots | Most of the others |
|---|---|---|---|---|---|
| Revolutionary: 12+ 🔔 produced, patriot | — | 34% | 17% | 14% | Educator 35% |
| Trader: 4+ sales | — | 39% | 9% | 8% | Loyalist 32% |
| Expansionist: 2+ colonies and 1+ attack on a player | any attack: Conquistador 53%, others 20% | 33% | 0% | 0% | Trader 1% |
| Loyalist: the loyalist | — | 28% | 11% | 11% | Builder 17% |
| Explorer: 10+ 🟡 from ruins, wrecks, exploring | with loot: others 24%, Conquistador 42% | 47% | 20% | 18% | Builder 22% |
| Native Friend: 5+ gifts and alliances | 3+: others 22% | 71% | 10% | 8% | Expansionist 13% |
| Conquistador: 2+ attacks on settlements | any 2 attacks | 64% | 9% | 13% | Explorer 37% |
| Builder: 6 buildings | — | 82% | 51% | 41% | Revolutionary 49% |
| Educator: university and 5+ teachings | 3+: others 15% | 58% | 11% | 11% | Expansionist 16% |
| Deckbuilder: 4+ hires | 3+: others 24% | 48% | 9% | 9% | Trader 18% |
| Preacher: 15+ ✝️ gained or 3+ sermons | 5+ ✝️ or 2 sermons: others 43% | 80% | 35% | 23% | Builder 38% |

- The old cross signature fitted almost everyone: every player now gains about 11 ✝️ a game.
- **Two strategies can't be told apart by their record.** The Educator makes as many bells as the Revolutionary (9.0 against 9.9 🔔), from its school and university. And every bot builds 4–5 buildings, so the Builder's 6 is reached by 41% of the others; what it builds more is only the docks and the warehouse. Their bots play close to the others.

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

## 6. Where the game is now (KPIs, 2026-12-04)

The current rules (to DD-213: 2 🟥 a refused tax, colonies 8 / 6 🏅, 2 🔔 a victory), the current bots, 4 players. Rerun with `pnpm strategies` (`packages/lab/src/strategies.ts`, under a minute; it writes `out/strategies.md`):
- **By nation:** 400 games where every bot draws its strategy from its nation's list.
- **Mixed:** 480 games where each of the 12 bots plays 160 seats.

✅ is inside the target, ⚠️ outside. ± is the 95% margin: at this size a bot's wins are ±4–9 points, so only gaps beyond that count. Pass larger counts (`pnpm strategies 2000 2400`) to settle one.

### The game

| KPI | By nation | Mixed | Target |
|---|---|---|---|
| Nation wins | 18%–32% (Netherlands 32%, Scotland 18%) | — | 20–30% ⚠️ |
| Loyalist wins | 24% | 29% | about 25% ✅ |
| Games with a loyalist | 45% | 50% | — |
| Players who lose every colony | 15% | 16% | about 25% ⚠️ |
| Colonies that survive the war | 58% | 57% | 40–70% ✅ |
| Games over before round 8 | 7% | 7% | under 25% ✅ |
| War started by bells (else round 10) | 27% | 30% | — |
| Rounds; score | 9.63; 22.6 | 9.62; 22.1 | — |

Nation wins, by nation: Netherlands 32%, Sweden 27%, Spain 26%, France 26%, England 26%, Portugal 24%, Courland 24%, Denmark 24%, Russia 22%, Scotland 18%.

Points a player, by nation: colonies 9.1, buildings 3.8, Fathers 3.0, gold 2.9, agents 1.5, crosses 0.9, unspent bells 0.8, alliances 0.4, Simón Bolívar 0.2.

### Mechanics (by nation)

| Mechanic | Level counted as use | Players (target 30%+) | Wins when used (20–35%) | Others |
|---|---|---|---|---|
| Exploration | 5+ 🟡 from sites, loot, exploring | 39% ✅ | 29% ✅ | 22% |
| Colonies | 2+ founded | 68% ✅ | 24% ✅ | 27% |
| Production | 10+ plays | 90% ✅ | 26% ✅ | 18% |
| Buildings | 4+ | 72% ✅ | 29% ✅ | 14% |
| Trade | 3+ sales | 24% ⚠️ | 36% ⚠️ | 22% |
| Hiring | 2+ hires | 54% ✅ | 27% ✅ | 23% |
| Bells | 8+ 🔔 produced | 21% ⚠️ | 33% ✅ | 23% |
| Crosses | 3+ ✝️ gained | 38% ✅ | 26% ✅ | 24% |
| Founding Fathers | 3+ | 81% ✅ | 27% ✅ | 16% |
| Natives: gift | 2+ | 34% ✅ | 19% ⚠️ | 28% |
| Natives: preach | 1+ | 40% ✅ | 20% ✅ | 28% |
| Natives: attack | 1+ | 37% ✅ | 25% ✅ | 25% |
| Paying tax | at least once | 97% ✅ | 25% ✅ | 14% |

Trade is still close to a must (sellers win 36%) and used by too few, gifts still lose (19% against 28%), and bells are made by too few. Attacks are now used by 37% (29% before 2 🔔 a victory).

### Strategy bots

| Bot | Mixed wins (20–30%) | By nation: share of seats | Wins (20–30%) | Share of all wins | Lost every colony | Plays its signature | Balanced bot, same |
|---|---|---|---|---|---|---|---|
| Trader | 18% ±6 ⚠️ | 15% | 34% ±6 ⚠️ | 20% | 14% | 39% | 11% |
| Preacher | 32% ±7 ⚠️ | 6% | 33% ±9 ⚠️ | 8% | 14% | 74% | 31% |
| Revolutionary | 26% ±7 ✅ | 7% | 30% ±8 ✅ | 9% | 14% | 31% | 19% |
| Loyalist | 30% ±7 ✅ | 7% | 29% ±8 ✅ | 8% | 25% | 27% | 9% |
| Balanced | 28% ±7 | — | — | — | — | — | — |
| Builder | 33% ±7 ⚠️ | 6% | 27% ±9 ✅ | 7% | 16% | 78% | 50% |
| Deckbuilder | 17% ±6 ⚠️ | 7% | 25% ±8 ✅ | 7% | 11% | 46% | 8% |
| Native Friend | 24% ±7 ✅ | 5% | 24% ±9 ✅ | 5% | 21% | 68% | 11% |
| Expansionist | 25% ±7 ✅ | 24% | 21% ±4 ✅ | 20% | 15% | 36% | 0% |
| Explorer (secondary) | 26% ±7 ✅ | 8% | 20% ±7 ✅ | 7% | 14% | 49% | 19% |
| Educator | 25% ±7 ✅ | 5% | 19% ±8 ⚠️ | 4% | 8% | 63% | 11% |
| Conquistador | 18% ±6 ⚠️ | 9% | 16% ±6 ⚠️ | 6% | 17% | 66% | 10% |

- **7 of 11 strategies are on target** in games by nation, and the Educator's 19% is within its margin. The Trader (34%) and the Preacher (33%) are high, the Conquistador low (16–18%). All three gaps are about the size of the margin.
- The Expansionist's signature now needs an attack on a player, which only it makes: 36% of its seats, none of the Balanced bot's.

### Strategy signatures (by nation)

These count whoever did a strategy's things, whatever bot they were. Signatures revised 2026-12-04 (§3).

| Strategy | Level | Players | Wins | Others |
|---|---|---|---|---|
| Revolutionary | 12+ 🔔 produced, patriot | 15% | 37% | 23% |
| Trader | 4+ sales | 13% | 40% | 23% |
| Expansionist | 2+ colonies and 1+ attack on a player | 8% | 20% | 25% |
| Loyalist | the loyalist | 11% | 24% | 25% |
| with Trader | loyalist, 4+ sales | 2% | 52% | 25% |
| with 3 colonies | loyalist, 3 colonies | 5% | 32% | 25% |
| Explorer | 10+ 🟡 from ruins, wrecks, exploring | 20% | 29% | 24% |
| Native Friend | 5+ gifts and alliances | 10% | 14% | 26% |
| Conquistador | 2+ attacks on settlements | 17% | 27% | 25% |
| Builder | 6 buildings | 44% | 33% | 18% |
| Educator | university and 5+ teachings | 13% | 34% | 24% |
| Deckbuilder | 4+ hires | 13% | 24% | 25% |
| Preacher | 15+ ✝️ gained or 3+ sermons | 24% | 29% | 24% |

## 7. Gaps, in order

1. **The Conquistador is low** (16–18%), even with 2 🔔 a victory and attacks used by 37%.
2. **Trade wins too much and gifts too little:** sellers win 36%, givers 19%. The Trader bot is at 34% by nation. The Native Friend bot is fine (24%), so the gift figure is mostly players next to hostile settlements.
3. **Players who lose every colony,** 15–16% against about 25%.
4. **Nations:** 18–32%; Scotland low, the Netherlands high (±6 at this size).
5. **Mechanics used by fewer than 30%:** trade 24%, bells 21%.
6. **The Educator and the Builder can't be told apart from the others by their record** (§3).
7. **"The game decides" is not measured yet.**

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

## 9c. Two redcoats for a refused tax, and colonies that score more (applied, DD-210–212)

**Why:** colonies rarely fall under the current rules (§6). A refused tax adds 1 🟥 to the Royal Army; the test makes it 2 at 3+ players (`settings.tax.refuseRef` 2). `pnpm strategies 2000 2400 settings.tax.refuseRef=2`, same seeds as §6:

| | Now | 2 🟥 a refusal |
|---|---|---|
| Royal Army at the war (from taxes) | 58 (29) | 86 (57) |
| Redcoats a siege; attack against defence | 7.3; 8.6 against 7.7 | 11.3; 13.2 against 8.0 |
| Sieges won by the King | 28% | 50% |
| Players who lose every colony (about 25%) | 7% ⚠️ | 18% ⚠️ |
| Colonies that survive the war (40–70%) | 77% ⚠️ | 56% ✅ |
| Taxes refused that could be paid | 69% | 63% |
| Games with a loyalist; loyalist wins | 42%; 20% | 49%; 20% |
| Nation wins | 16–33% | 18–32% |
| Score | 24.4 | 19.4 |
| Bots out of 20–30% (by nation) | Preacher 34, Builder 32, Educator 15, Conquistador 15 | Preacher 32, Loyalist 31, Educator 16, Conquistador 19, Deckbuilder 19 |

- **It moves the war to the targets:** half the sieges fall, 18% of players lose every colony, and colonies kept is inside 40–70%. The Conquistador rises from 15% to 19%, and the nation spread narrows a little.
- **The bots barely arm against it:** fighters hired stay at 0.9 a player and the defence of a siege rises only from 7.7 to 8.0, while mercenaries take 4.7 🟡 instead of 3.0.
- **More army doesn't pay, so the bots are right.** One seat weighing strength more, against three balanced bots, 2,000 games each:

| Strength weight | Wins | Lost every colony | Colonies kept | Fighters hired | Others lost every colony |
|---|---|---|---|---|---|
| 1 (as now) | 25.7% ±1.9 | 15% | 1.15 | 0.95 | 14% |
| 1.5 | 24.4% ±1.9 | 10% | 1.24 | 1.09 | 17% |
| 2 | 20.5% ±1.8 | 10% | 1.25 | 1.14 | 19% |

  Arming more keeps more colonies, and the King's army falls on the neighbours instead, but the cards and gold it takes cost as many points as the colonies save. Making bots arm more would make them weaker. If defence should pay, the war has to reward it, such as more points for a colony held.
- **Refusing stays cheap for the one who refuses:** the redcoats go to a shared pool that falls on every patriot, so a refusal costs its player about a quarter of the harm at 4 players.

**Test: colonies held score more** (with 2 🟥 a refusal). A patriot colony scores 6 and a loyalist one 4 now. `pnpm strategies 2000 2400 settings.tax.refuseRef=2 settings.score.patriotColony=… settings.score.loyalistColony=…`, same seeds:

| Colony points, patriot / loyalist | 6 / 4 (now) | 8 / 4 | 10 / 4 | 8 / 5 | **8 / 6** |
|---|---|---|---|---|---|
| Nation wins (20–30%) | 18–32% ⚠️ | 20–29% ✅ | 18–30% ⚠️ | 20–29% ✅ | **21–29% ✅** |
| Loyalist wins (about 25%), by nation / mixed | 20% / 19% | 12% / 12% ⚠️ | 10% / 7% ⚠️ | 17% / 18% ⚠️ | **25% / 23% ✅** |
| Players who lose every colony (about 25%) | 18% | 15% | 13% | 15% | 15% |
| Colonies that survive the war (40–70%) | 56% | 58% | 61% | 58% | 58% |
| Strategy bots in 20–30%, by nation / mixed (of 11) | 6 / 8 | 10 / 10 | 9 / 10 | 9 / 9 | 7 / 7 |
| Outside, by nation | Preacher 32, Loyalist 31, Educator 16, Conquistador 19, Deckbuilder 19 | Deckbuilder 18 | Educator 19, Native Friend 19 | Educator 19, Deckbuilder 18 | Preacher 31, Loyalist 31, Educator 19, Deckbuilder 19 |
| Points from colonies a player | 6.1 | 8.7 | 12.0 | 9.0 | 9.1 |
| Score | 19.4 | 22.0 | 25.1 | 22.3 | 22.3 |

- **8 points a patriot colony** brings the nations into 20–30% and all but one strategy into range, but the loyalist falls to 12%: its colonies stay at 4.
- **8 / 6 keeps the loyalist at 25%** and the nations at 21–29%. Fewer bots are in range (7 of 11), but each one outside is within 1–2 points and inside its margin of ±3–4: the Preacher and the Loyalist at 31%, the Builder at 31% in mixed games, the Educator, the Deckbuilder and the Conquistador at 18–19%.
- **10 points** makes colonies most of the score (12 of 25 points) and drops the loyalist to 7–10%.
- **Arming still doesn't pay.** The same seat test at 8 / 4 and 10 / 4: weighing strength 1.5 or 2 keeps a few more colonies but wins 20–24%, against 25–26% as now. Defence in this war is bought with cards and gold that score elsewhere, and a colony saved is worth about what they cost. Nothing short of a different war (cheaper defence, or attacks that pick the weakest colonies) changes that; not tested.
- Players who lose every colony stay at 15%, below the 25% target, in every variant.

**Applied by the designer (DD-210–212, 2026-12-04),** all three together:
- **Rule:** «Отказ от налога добавляет 2 🟥 в казармы». «В конце игры колония патриота приносит 8 🏅, колония лоялиста — 6 🏅».
- **Conversion:** values (`settings.tax.refuseRef` 2, `settings.score.patriotColony` 8, `settings.score.loyalistColony` 6; the rulebook reads all three).

## 9d. Bells for military victories (applied, DD-213)

The rules after DD-212. A won attack (at least one success) gives the attacker 1 🔔 now (`settings.combat.victoryBells`). Two variants: 2 🔔 a victory, or 1 🔔 for each success (the test switch `settings.combat.victoryBellsPerHit`, off in the rules). The bots value the bells a won attack brings by the same settings. `pnpm strategies 200 200 …`, same seeds. With 200 games a bot's wins are ±9–13 points and a mechanic's use about ±3, so only the attack figures are worth reading:

| | 1 🔔 a victory (now) | 2 🔔 a victory | 1 🔔 a success |
|---|---|---|---|
| Players who attack (1+), by nation | 29% | **38%** | 33% |
| Their wins (others) | 21% (26%) | 24% (25%) | 23% (25%) |
| Expansionist signature (2+ colonies, 1+ attack): players; wins | 21%; 19% | **28%; 24%** | 24%; 22% |
| Conquistador signature (2+ attacks): players; wins | 16%; 19% | 23%; 23% | 18%; 24% |
| Conquistador bot wins, mixed / by nation | 21% / 14% | 16% / 11% | 16% / 19% |
| Expansionist bot wins, mixed / by nation | 19% / 21% | 26% / 18% | 19% / 26% |
| Players who lose every colony; colonies kept | 16%; 57% | 16%; 57% | 17%; 56% |
| Loyalist wins | 20% | 27% | 21% |
| Nation wins | 20–36% | 19–34% | 16–35% |

- **2 🔔 a victory brings attacks to the 30% use target** (29% → 38%), and attacking stops losing (24% against 25%). It is the simpler rule: one number.
- **A bell for each success** does less (33%): a won attack has 1–2 successes on average, and the bots attack the same targets.
- Neither moves the war, the loyalist or the nations beyond the noise. The Conquistador bot stays low; it needs more than bells.
- With the rules applied, attacks are used by 37% (400 games, §6).

**Applied by the designer (DD-213, 2026-12-04):**
- **Rule:** «Победа в атаке хотя бы с одним успехом даёт победителю +2 🔔».
- **Conversion:** direct (`settings.combat.victoryBells` 2; the rulebook reads it).

## 10. Limits of these figures

- **Signatures are after the fact.** A strategy's followers are the players who did its things, so a strong position can show up as a strong strategy. The bot results, where the plan is chosen in advance, are the better test.
- **The personalities are first versions.** They are weight changes on one bot, set by hand and not tuned. A weak result can mean a weak bot rather than a weak strategy; search bots and human games settle which.
- **"The game decides" is not measured yet.** That needs the records to carry conditions, such as settlements next to a player's colonies, crop and mountain cells in reach, timber, the Royal Army's size and the events drawn.

## 11. Next steps

1. The Conquistador, and trade against gifts (§7).
2. Add the conditions to the game records, and measure which strategy is best where.
3. Then the strong Trader and Preacher.
