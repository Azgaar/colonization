# UI playtest 2026-12-05 (Opus, first-time player)

Setup: one human vs bots at Normal, tutorial on, sound off, dev mode off; browser pane 800x600.

## Title screen
- First impression: lovely painted archipelago map behind a big serif "COLONIZATION — The New World" title. The tagline tells me the span (1620 to the War of Independence) and the verbs: explore, settle, trade, build, fight, via "agent cards". Good pitch in one line.
- Menu: Continue / New game / Load game / Options / About, with dash bullets. Clean. "Continue" is shown even though I've never played — maybe there's an old save in this browser.

## Options & New game screen
- Options: Sound was already off, Tutorial on, Dev mode off. Panel is semi-transparent over the busy title map, so the title text "COLONIZATION" shows through behind "Options" — slightly muddy but readable.
- New game screen is handsome: 10 nation tiles with painted vignettes, a big detail panel with crest, a difficulty star rating ("For a regular game" / "For experienced governors") and 5 starting agent cards with art.
- I picked **New Netherland** (1 star, regular): Negotiant, Colonist, Sailor, Soldier, Slave. I like that it isn't the default and sounds trade-focused.
- Nice touch: when I picked New Netherland, the rival that was New Netherland silently became New France. 
- Confusion: the agent card stat lines ("+1 coin/card?", "+2 [boat-ish icon]", "+1 [square] only") are tiny icons with no tooltip on hover. I can't tell yet what "Slave +1 □ only" means. Rival "Strategy" (Expansionist/Loyalist/Explorer/Deckbuilder) hints at play styles, which is a useful clue for a newcomer.
- 4 players, King's power Normal (I assume the King is some kind of shared antagonist), seed random. Set sail → 1620.

## Intro
- Watched the whole intro (~40 s, 7 slides with a progress-dash bar and a Skip button). 3D-rendered scenes: galleon at sunset flying *my* Dutch lion flag (nice personalisation), royal charter by candlelight, old map, storm crossing, landfall, palisade colony day→night. One-line captions ("The King grants you a charter, and expects his share." / "In time, the Crown will ask too much.") set up the King-as-antagonist theme neatly. Atmospheric; the slow fade-in from pure black at the start made me think for ~2 s it had hung.

## Setup (1620)
- Board: the whole map is under fog/clouds; an "EUROPE" lane runs down both sides of the map; a ship sits on the right lane. Prompt at the bottom: "Choose where your ship starts, on the edge of the map".
- Tutorial 1/17 popup is clear: play agents each round to explore, found colonies, produce, build, trade; most victory points at the end wins. 17 steps is a lot but "one thing at a time, moves on when you've done it" sounds right.
- HUD top: round dial "1", year 1620, crown with Tax 1 (coin) and Army 0, then coins 5, bell 0, cross 0, then four nation crests each with "2" and a sun-like VP icon. Bottom-left "Warehouse 0/6", bottom-right "Prices in Europe" with 5 goods (fish 1, ? 1, leaf 3, crate 7, ? 5). Big round "Colony" and "Europe" buttons in the corners.

## Round 1 (1620)
- Tutorial steps 2–7 are dense but genuinely useful: win condition ("only a governor who holds a colony after the war can win", VP = 8/colony, 1 per 3 bells, 1/building, 1/Father, 1 per 4 coins, 1 per 3 crosses, 1 per 5 agents). That explains why everyone starts on 2 VP (5 coins + 5 agents). Talents step decoded the agent-card icons I couldn't read on the setup screen — would have loved that info as a tooltip there.
- Start cell: hovering the edge shows a "Start here" box. Clear. New France had already placed on the right edge and played first (log: "Preacher: sailed 3 cells, new land"). The round counter says **10 rounds** total — good to know the game length up front.
- Played Sailor (7 sail points). Clicking the card opened a big **action menu** panel on the left (Tokens / Build / Founding Fathers / Agents). It's a whole menu of everything in the game at once — a bit overwhelming on first click, but it doubles as a reference. It covered my ship, so I had to use the "Ship 7" entry in the menu rather than click the ship on the map as the tutorial said.
- Sailing: hover shows a path with step numbers and "N left" — excellent. Explore buttons sit on the cloud blocks; each explore cost 1 point. Revealed: a sand island, a white stepped temple/pyramid (native city?), a small island with a tower, more islands NE.
- ANNOYANCE: the tutorial panel (top-right, ~250x310 px) covers a big chunk of the map at this 800x600 size, including the clouds next to my ship, so I couldn't see Explore buttons there and had to drag the map around. Can't move or minimise it.
- Misjudged: I spent my last point moving next to the clouds, then the move auto-ended at 0 points. I'd hoped to explore from there. Not a bug, just me — but I didn't realise reaching 0 ends the action immediately.
- New France jumped from 2 to **10 VP** in round 1 — they founded a colony (8 VP). The 8 VP per colony is huge relative to everything else; founding fast clearly matters.
- Visuals: the tilted map with painted islands, fish shoals, and soft volumetric clouds is gorgeous. The cell grid only shows as faint white outlines, fine.
- Turn 2–5 of round 1: Colonist+ship explored east (each Explore = 1 point). Found a long island with a thatched native village in the middle and a forest tip to the south. Hover tooltips on cells are excellent: "Forest — food 2, timber 1; Raids threaten: Aztec, Iroquois", "No forest here: no timber to build with", "Land the pawn — ⚑ a colony can be founded here". This is the best part of the UI so far.
- Soldier+ship: sailed next to the forest and landed the pawn (cost 2 points).
- **MISTAKE / UI TRAP**: picked the Negotiant, then clicked "Colony" in the left menu, intending "Found a colony". Instead I ended up in a *Ship* move with 4 points and my pawn back aboard the ship. I still don't know exactly what I clicked — probably the menu wasn't fully drawn yet and the click landed on something else, or "Colony" means something different from "found a colony". There was no visible Undo (the DOM has an Undo button with zero size), Cmd+Z did nothing, and clicking the ship again didn't cancel either. So I re-landed the pawn and lost the action. With only the Slave left (produce only) I couldn't found the colony this round. Cost me a whole round of 8 VP for a colony. Suggest: an always-visible Undo during a move, and make "Found a colony" a distinct, obvious action when your pawn stands on a ⚑ site.
- The "Colony" tooltip reads "Land your pawn on a free coast cell (⚑ while it moves), then play an agent on it" — "play an agent on it" suggests dragging the agent *onto the pawn*. I'll try that.
- Advice with only the Slave in hand: "Nothing to suggest here." Honest, but not helpful — could have said "Slave can only produce; you have no colony yet, so pass".
- Pass dialog: "Unused agents stay in your hand. Click those you would rather discard." Clear. An Undo button finally appeared at the bottom during the pass dialog.
- The tutorial panel overlaps the Pass dialog and the end-of-round event cards; its text sits on top of them.
- End of round: event card "Stamp Act" (nice woodcut-style art; goods price +1, pay 2 coin per something or +1 redcoat each unpaid, "Natives stir: settlement 6, not found yet"). Then "The King demands 1 coin": Pay (−1 coin, +2 bells) or Refuse (+2 redcoats to the war). Paid: bells are VP, and a 1-coin tax seems cheap. I like this choice; it ties the King theme to a real decision.
- Round 1 result: me 2 VP, England 2, Spain 10, France 11. Behind already.

## Round 2 (1640)
- Dragged the Colonist **onto my pawn** on the map: a little popup offered "Found a colony +8" / "Pick the pawn". That's the clear path. And now I could see why last round failed: the left menu had an extra **"Aboard"** row in the Tokens block, sitting exactly where "Colony" had been in the other layout. The menu's rows shift with context, so muscle memory / a quick click hits the wrong action. Suggest: keep rows in fixed positions (grey out instead of inserting/removing), or confirm "Aboard" when it would undo a landing.
- **New Amsterdam** founded → 10 VP. Lovely: the name banner pops up on the map in my colour.
- Slave dropped on the colony → 2 timber. Tutorial steps 9–17 then streamed in (produce, Colony/Europe boards, sell for gold, natives, King's tax, War of Independence, Royal Army, "over to you"). Step 14 seemed to be skipped (13 → 15 on one click). Step 15 (the war) is a very long paragraph — the most important rules of the game are in the densest text box. I got: game ends after round 10 or when someone hits 20 bells; fewest bells = loyalist who sides with the King (6 VP/colony instead of 8, bells worth nothing); Royal Army + hostile natives attack the patriots; defend with soldiers, militia (1 bell each), mercenaries (5 gold); die rolls if outnumbered; no colony = 0 VP.
- Crown panel ("Estimated armies"): barracks 3, **hostile natives +10**, my max defence vs King's attack, current loyalist = New Spain (0 bells). Very useful at-a-glance war forecast. The "6 / 9" with tiny sword icons was hard to read at this size.
- Pressing Escape to close the crown panel opened the game menu instead (Main menu / Save / **Automate round** / Almanac / settings). Minor.
- **Colony board** is great: one screen with the colony mini-map, warehouse, ship hold, 14 buildings with timber cost, effect and prerequisite ("Needs Chapel"), and 4 Founding Father slots. The note "one of each in the game" makes buildings a race — exciting. The red hint "No food in the warehouse: a new colony needs it…" is a helpful nudge.
- Built **Town hall** (2 timber) with the Soldier by dragging onto the building card; Newspaper then lit up as available. Sailor worked in the Town hall → +1 bell. Drag-and-drop on this board feels natural.
- CONFUSION: dropped the Negotiant on the colony's forest cell hoping for **food** (the map tooltip said forest = food 2, timber 1). It produced **1 timber** automatically, no choice. The mini-map only shows a "timber 1" badge on that cell. I wanted food for a second colony. How do I choose what a cell produces?
- End of round: event "Mutiny" — pay 2 coins per soldier agent or it leaves (+2 redcoats). Paid to keep the Soldier. Then the King demanded 2 → paid (now 0 coins, 5 bells). Two money sinks in a row while I've had no way to earn money yet — feels harsh but thematic.

## Round 3 (1660)
- Score check at start: Spain 19 (two colonies already), France 14, me 11, England 10 → 21 a moment later. I'm the slow one.
- Advice this time was concrete: "1. Slave: produce +2 timber at G14 — Play it" with a one-click button. Nice. But "G14" is a grid coordinate the map doesn't show (Cell grid is off by default), so the location means nothing to me.
- Built **Docks** (1 timber) with the Colonist and **Chapel** (2) with the Soldier. Colony now 3/6 buildings.
- Picking an agent on the map now shows a richer menu with a **Work** section (Ocean +1 fish, Forest +1 timber, Docks +2 fish, Town hall +1 bell, Chapel +3 crosses) — this finally answers last round's "how do I choose food vs timber": pick the cell/building from the menu. The map also shows small yield badges around the colony when an agent is picked. Good, but I only discovered this by accident.
- Founding Father tooltips on hover are short and clear: Penn "Found a colony: 2 food, not 5", Sepúlveda "Take 2 slaves", Cabral "Your ship always counts as in Europe", Hudson "Take a captain", Benedict Arnold (loyalist effect). Historical one-liners in italics are a nice flavour touch.
- Clicked Sepúlveda → a "Win over one more?" dialog let me buy **another** Father in the same action. Took Penn too (−4 bells total). Pleasant surprise; I didn't know you could chain them.
- My played pile jumped by 2: the slaves arrive immediately. I now understand the bottom-left: **deck (draw pile) / played pile**. It's a deck-builder: hand of 5 drawn from my deck each round.
- Negotiant: menu "Aboard" (pawn boards, 1 point), sailed 4 to a big SE island a rival had uncovered. While the ship is picked, ⚑ flags appear on valid sites — and hover gives "Land the pawn — Mountains: fish 1, timber 1, crops 1, silver 1". Landed on the Mountains (silver sells at 6). Log said "sailed 4 cells, went aboard" although the pawn went *ashore* — wording bug?
- End of round: "El Dorado Rumors" — "Sell the top agent of your deck? +5 gold" repeatedly. Blind: I can't see which agent is on top. All rivals sold one. I declined (agents = actions). Iroquois raided Spain and destroyed their Workshop; Royal Army jumped by +8.
- King demanded 3, I had 0 → only "Refuse" possible (+2 redcoats). Army now 19. I've had zero income all game; I don't yet see a cheap way to earn gold with forest+sea (timber/fish sell for 1).

## Round 4 (1680)
- Hand: Colonist, Sailor, 3× Slave; deck shows 2 left (Negotiant, Soldier not drawn). Clicking one Slave raised all three Slave cards — identical agents are grouped. OK once you see it.
- Slave on Docks → +4 fish (slave talent applies). Town hall and Chapel are greyed out for Slaves (no education). Makes sense with the education icons on the cards.
- Tried to found Fort Orange: dragging the Colonist on the pawn just *picked the pawn* and "Colony" was greyed. Tooltip on the greyed item: "Found a colony — **needs 2 timber**". So William Penn's "2 [icon], not 5 [fish]" meant **2 timber**, not 2 food — I misread the tiny brown icon. The tooltip on the disabled action saved me; good pattern. Suggest writing "2 timber" in words on the Father card, the icons are tiny.
- My first drag attempt happened while rivals were still taking turns — it silently did nothing. There's no strong "your turn" signal; I had to notice the hand cards were dimmed.
- Slave → Forest +2 timber, then Colonist on pawn → popup "Found a colony −2 timber +8 VP" → **Fort Orange** founded. 22 VP.
- Log: France's Preacher "explored ruins: Golden City +10 gold". The hex markers on the map are treasure ruins! Hovering them shows nothing, though — no tooltip.
- **Europe board**: market with price-drop circles, a Pier to hire agents (Miner 3, Captain 10, Fisherman 3, **Criminal 0**, Trader 5, Recruit with crosses), "up to 2 per action, every 5 agents give 1 VP", and a Salon of Fathers. Clear layout, nice art.
- Sailor: "Load cargo" opened a neat Load/Unload dialog (Warehouse ↔ Hold, Load all / Unload all / Done). Loading cost 1 point. The warehouse seems national, not per colony (loaded fish produced at New Amsterdam onto the ship at Fort Orange). Sailed 1 cell into the Europe ring. There was no "Sell" option inside the move, so selling must be its own action next round.
- Slave → Mountains +2 silver.
- Still 0 gold, tax 4. I'll have to refuse again. My money engine is far too slow — I spent round 1–3 with no income at all.
- End of round 4: "Black Market" event let me sell warehouse goods to smugglers at price −1 ("2× Silver +8 gold +2 redcoats"). Lifesaver; first real income of the game in round 4.
- King demanded 4. I had a cunning plan: stay at the fewest bells and become the **loyalist** (King's army spares my colonies). Refused. Then I opened the crown panel: "Loyalist: New England: 0 bells, the next 1" — England already sits at 0 and a tie means nobody joins, so the plan was impossible and I'd just fed the King's army. The info was there, I just should have checked before deciding. Worth surfacing "you are / aren't the loyalist" right on the tax dialog.

## Round 5 (1700)
- Crown panel: barracks 25, natives +10, my max defence 9 vs King's attack 10. Very glad this panel exists.
- Negotiant on the ship in Europe: menu showed "Sell cargo +8" (preview of the gain!), then "Sell everything +8 / Sell some". 4 fish → 8 gold (Negotiant +1 each). Fish price dropped to 0 afterwards — the market saturation is visible on the Europe board.
- Europe Pier: dragged Soldier onto **Dragoon** (8 gold, +3 strength) → "Hire one more?" → **Criminal** (free). The Pier refills with new cards (Recruiter, a 2nd Dragoon, Eli Whitney in the Salon). Felt good.
- My first drag onto the Pier hit a card that had just been replaced (France hired the Miner between my look and my drag) — nothing happened, harmless.
- Slaves: Mountains +2 silver, Forest +2 timber.
- Colony board now shows **both colonies** as mini-maps, each with its own "Defence N = colony 1 + forest 1 + stockade 1 · the King's army now N". Buildings are **national** (New Netherland 4/6), not per colony — that surprised me but it's simpler.
- Sailor built **Stockade** → defence +1 at both colonies.
- Event "Broken Treaties": natives raided France and England. "Iroquois raided New England but found nothing: an empty warehouse, buildings guarded by the Stockade" — so England has a Stockade too: I'd misread "one of each in the game" as all buildings; it's only the *improvement* row. Reading it again, the sentence does say that; my bad, but it's easy to misread.
- Paid tax 5 → 3 gold, 3 bells.

## Round 6 (1720)
- Smooth round, I'm getting the hang of it: Slave → Mountains +2 silver (4 in stock), Slave → Forest +2 timber, Sailor: ship Europe → Fort Orange (1 pt), "Load and unload" (click each silver bar to move it to the hold — fine, "Load all" would have also grabbed the timber), back to Europe. Negotiant: "Sell cargo +24" → 27 gold. That's the economic loop I was missing: produce → ferry → sell with the Negotiant. It took me five rounds to find it.
- Colonist built Workshop (Buildings 5/6). Fort now shows "None left" (England built it).
- Clicking a card while rivals are still acting is silently ignored. Several of my clicks were lost this way. A subtle "waiting for New Spain…" state on the hand would help.
- "Seven Years War": again "Sell the top agent of your deck? +6 gold +1 redcoat" — blind. My remaining deck held Soldier/Dragoon/Criminal/Slave, so I declined. Showing which card is on top (or letting me pick one of the top 3) would make it a real decision instead of a coin flip.
- I've realised **hand size is always 5**, so extra agents don't give extra actions; they dilute the deck. The Criminal I hired "for free" was probably a mistake except for the 1 VP per 5 agents. I wish the Pier or the tutorial had said "hand = 5" plainly.
- Paid tax 6 → 21 gold, 5 bells.

## Round 7 (1740)
- Crown panel: barracks 40, natives +8, my max defence 21 vs King's attack 10, "Loyalist: none (the fewest are tied at 0)". Reassuring.
- Third colony in three clean actions: Slave → Forest +2 timber; Soldier → Pawn: flags and a path preview appear across the island ("Move — ⚑ a colony can be founded here", "2 left"), marched 3 cells to the north tip; Dragoon dropped on the pawn → "Found a colony −2 timber +8" → **Breukelen**. 38 VP, first place. This flow feels great once you know it.
- Negotiant: Kościuszko (3 bells, +1 defence with a stockade) + Benedict Arnold (1 bell) via "Win over one more?". Fathers 4/4.
- Criminal → Mountains +1 silver. An **Undo** button sat next to Pass after my last action this time — I hadn't seen it during my round-1 mishap. Is Undo only available for some actions?
- "Salem Witch Trials": the player with the most crosses picked me → "You lose a learned agent: Dragoon or Negotiant". Kept the Dragoon for the war. Painful but a fun, clear choice with card art.
- King demanded 7; all three rivals refused (army 50). I paid (14 gold, 3 bells).

## Round 8 (1760)
- Crown panel: my defence 22 vs King's attack 18 (agents 5 + militia 3 + mercenaries 2 + defence 12). The attack on me nearly doubled because everyone else refuses the tax.
- Routine economy round: 2 Slaves → 4 silver, Sailor ferried 4 to Europe, Soldier sold (+20, no Negotiant bonus now), Colonist worked Chapel (+3 crosses). 34 gold, 44 VP.
- Log highlight: "New Spain defeats Pueblo — 5 (1 played + 4 Conquistador) vs 1 settlement — dice 1 5 1 6 → 2 successes". The combat breakdown in the log is clear and satisfying even as a spectator.

## Round 9 (1780)
- Crown panel scared me: my max defence 27 vs King's attack 29. But the "max defence" counts every agent I own, and the per-colony view later made the real question clear (each colony separately vs 8). Two different "defence vs attack" framings (national total in the crown panel, per colony in the Muster) took me a while to reconcile.
- No fighters on the Pier, so I kept to the economy: 2 Slaves → silver, Colonist → Town hall (+1 bell, 6 bells), Criminal → silver, Dragoon ferried 4 silver.
- Spain took Simón Bolívar. Event "Prison Ships". Refused tax 9: I believed I was at the militia cap already (6 bells = 6 militia), so the +2 bells for paying were worth less to me than the 9 gold (2 VP).

## Round 10 (1800)
- Soldier sold the silver: +16 → 42 gold. Colonist worked the Chapel (6 crosses). Slave cut timber. Sailor built the Warehouse (6/6 buildings). Passed with the Criminal.
- Event "Boston Tea Party". Refused tax 10.

## War of Independence
- Banner: "the fewest bells are tied: nobody stands with the King". Clear, and it explained why my early loyalist plan could never have worked.
- King's tactic "Surprise Assault" (4, 5, 6 take a colony). Shown up front, good.
- **The Muster** is the best screen in the game. On one screen you see the militia (1 bell each, replaces an agent without a sword), mercenaries (5 gold each), your army as cards, and every nation's front line with "holds N%". I could do the arithmetic exactly: NA 4, FO 5, Breukelen 4, all vs 8 → I needed +11. I had Dragoon 3 + Soldier 2 + 6 militia = 11, plus 1 mercenary as a buffer (−5 gold, about −1 VP).
- Small confusion: after "+" six times, the button reads "Call 6 militia". Then the mercenary block has its own "Hire 1 mercenary" / "No mercenaries" button. I wasn't sure whether clicking it confirms the whole muster. It does: it took me to placement. A single "Done" for the muster would be clearer.
- It also wasn't spelled out that militia spend bells, and bells are VP: 6 bells → 0 cost me 2 VP. That's fine and fair, but the "−6 bells" next to the counter could add "(−2 VP)", like the gold side could.
- **Front lines** (placement): pick a card, then a colony. All cards placed this turn go to that one colony; rivals reply with face-down cards ("5+?"). The live "holds 6% → 50% → 100%" as I added cards was wonderful feedback. When I placed my last card the phase ended by itself. Fine, though I briefly wondered if I'd skipped something.
- Battles: one tab per colony (with ✓/✗ in the tab strip), a banner breakdown on each side (Colony +1, Terrain +1, Stockade +1, Kościuszko +1, Ship and pawn +1, Agents +N) vs the King (Redcoats +8). Rivals' cards are "turned over" on a click, which adds drama. Jamestown 4 vs 13: nine dice, three of them 4–6, lost to the King. Dice coloured green/red reads instantly.
- All three of my colonies held (8/8/9 vs 8).
- The rival VP in the top bar turned into "?" during the war. Nice suspense.

## Final score
"Independence: your colonies stood against the King, and the new nation is yours to lead." **48 VP, 1st of 4.**

| Nation | Colonies | Bells | Agents | Gold | Buildings | Fathers | Crosses | Bolívar | Total |
|---|---|---|---|---|---|---|---|---|---|
| New Netherland (me) | 24 | – | 3 | 9 | 6 | 4 | 2 | – | **48** |
| New England | 16 | – | 1 | 5 | 5 | 4 | – | – | 31 |
| New Spain | 16 | – | 2 | 1 | 5 | 3 | – | 4 | 31 |
| New France | 8 | 1 | 2 | 1 | 6 | 4 | – | – | 22 |

- The score screen is lovely: a portrait, a VP-per-round line chart (my orange line climbs from last to first after 1700), event/Father icons on the timeline, and a per-category table. The column headers are icons only, and I had to hover to learn that the quill means Fathers and the person means Bolívar. Short text labels would help.

## Verdict

### 1. Result
Won as New Netherland (Patriot): **48 VP**, 1st of 4. New England 31, New Spain 31, New France 22. All three of my colonies held against the King; New England lost Jamestown.

### 2. Did I get the game?
Mostly, by round 6. The **core loop**: each round, play your 5-card hand of agents one at a time. Each agent takes an action: produce on a colony cell or in a building, build, move the ship or pawn, buy in Europe, or win over a Founding Father. You use these to found up to 3 colonies (8 VP each, by far the biggest source), fill 6 buildings, and turn goods into gold by ferrying them to Europe and selling. Each round the King demands tax: pay it for bells, or refuse and his army grows. After round 10 every colony must hold against that army. So the **goal** is to expand early, set up a production → ferry → sell engine, and keep enough strength for the war.

**Still unclear or learned late:**
- Hand size is always 5, so hiring extra agents dilutes your deck rather than adding actions. I learned this by observation.
- Production and selling are separate steps, and the ship carries goods. It took me five rounds to find "produce silver → ferry → sell with the Negotiant".
- How the King's attack is split between colonies. The crown panel shows a national total (29); the Muster shows 8 per colony. I never quite worked out the formula.
- When Undo is available. I saw it in round 7, but in round 1, when I needed it, I couldn't find it.
- The loyalist side: I never saw what playing as the loyalist actually looks like.
- How rivals' crosses drive events like the Witch Trials.

### 3. UI: top 5 issues
1. **The action menu reorders with context, and there is no visible undo when you need it** (the agent action menu on the map).
   - In round 1, "Colony" moved and I clicked "Aboard" in its place. That cost me a whole round of founding.
   - Fix: keep rows in a fixed order, greying out unavailable ones. Always show Undo next to Pass after a reversible step.
2. **No clear "whose turn" signal** (the hand and the top bar during bot turns). Clicks during rivals' moves are silently ignored, so I lost several.
   - Fix: dim the hand and show "New Spain is playing…" on it. Or queue the click and apply it when my turn comes.
3. **The economy loop isn't taught** (tutorial and advisor). Neither tells you that the hand is 5, that goods must be loaded, shipped to the Europe ring and then sold as a separate action, or that the Negotiant adds gold when he sells. Also, the advisor's "G14" coordinates aren't shown on the map.
   - Fix: add one tutorial step "Make money: produce → load → sail to Europe → sell". Add a line "Your hand is always 5 cards" on the deck widget. Show coordinates or highlight the hex the advisor names.
4. **Tiny unlabeled cost and talent icons** (Father costs in the Salon, e.g. Penn's "2 timber" read as food; card talents on the setup screen; score table headers). There are also no tooltips on ruins or hex features.
   - Fix: add a text label or tooltip on every cost icon. Use word labels on the score columns. Add hover text for map features.
5. **The tutorial panel covers the map and dialogs at small window sizes** (the tutorial overlay, 800×600). It can't be moved or minimised.
   - Fix: make it draggable or collapsible, or dock it to an edge that doesn't overlap modals.

Honourable mentions:
- The blind "sell the top agent of your deck?" events. Show the top card.
- The Muster has two confirm buttons ("Call 6 militia", "Hire 1 mercenary"). Use one "Done".
- The crown panel's national defence total doesn't match how the per-colony war works.

### 4. Visual design
Beautiful, and clearly a strength.
- **Map:** the painted map with its hatched "Europe" ring, and the ships, redcoats and colony buildings drawn on it, looks like a premium board game.
- **Cards and screens:** the card art (agents, events, Fathers) is consistent and full of character. The battle banners and the score portrait are a treat. The intro sets the tone well.
- **Readability:** typography is readable and the dark-teal panels with gold accents feel period-appropriate. Weak spots are the very small icons and numbers at 800×600, where several glyphs (food vs timber, quill vs agents) are hard to tell apart.
- **Information design:** hover tooltips on cells, path previews with "N left", and "holds N%" on the war screens are excellent.

### 5. Would I play again?
Yes.
- **The arc:** the game ramps nicely, from a fumbling start, to an engine clicking in the middle, to a tense, fully transparent war at the end. Going from last to first felt earned.
- **The decisions:** the tax choice every round (bells vs gold vs the King's army) is a neat dilemma.
- **The wish:** I want to replay knowing the money loop from round 1, and to try the loyalist side.
- **The caveat:** I'd want the menu-order and turn-indicator fixes first. Those were the only moments the interface, rather than the game, beat me.
