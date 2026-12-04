# UI playtest — 2026-12-04 (Opus, first-time player)

Live think-aloud commentary from a newcomer playing one full game in the browser (http://localhost:8766), learning only from what the game shows. Sound off, dev mode off, one human vs bots at normal difficulty.

## Setup
- Title screen is lovely: painted archipelago map as background, serif title, short pitch line. Options: Sound was already off (the toggle sits on the "Sound" section header with no label of its own — I had to zoom to see it was off; screen readers get an unnamed "switch"). Tutorial was on, dev mode off.
- My first click on "New game" landed on "About" because the menu shifted position after closing Options (the title block moved up). The About page is actually the best one-paragraph rules intro I've seen so far: play one agent per turn, event + King's tax each round, War of Independence at 15 bells or after round 10, score colonies/bells/agents/gold/buildings/Fathers. Worth showing to every newcomer.
- New game screen: 10 nations as illustrated cards with stars. New France pre-selected, 1 star, "For a regular game". I read the stars as difficulty (1 = easiest?) but nothing says so. Starting agents shown as cards: Trapper "+2 [crops] in [forest]", Colonist, Preacher "+1 [crosses]", Soldier "+2 [strength]", Slave "+1 [any resource] only". Icons are tiny; "+1 [box] only" is cryptic before I know the rules.
- Defaults kept: 4 players, King's power Normal, rivals at Normal with strategies Educator / Conquistador / Deckbuilder (nice that the rivals' strategies are visible). Big gold "Set sail 1620" button — clear call to action.

## Intro and first turn (1620, round 1)
- Intro cinematic (7 shots: ship at sunset, sealed charter, map, storm, palisade, flag) is beautiful and sets the mood; Skip is visible. ~50 s is a bit long for repeat players but fine once.
- Game screen opens with the whole map under clouds. Tutorial 1–3 of 16 is clear. Step 2 "How to win" is a wall of text: "1 per 3 [bells] left" — left after what? The loyalist rule ("scores 6 per colony it holds after the war… and nothing for bells") is too much on step 2 before I know what bells are.
- Choosing a start cell is blind (all clouds). Hover shows "Start here", which is nice, but I had no basis to choose. The rival ship marker on the left edge hinted where not to go.
- Viewport here is 800x600-ish: when I pick an agent, the action menu (Tokens / Build / Founding Fathers / Agents) fills the left half and the tutorial box the right half, so the map in between is a narrow strip. Readable but cramped.
- Sailing felt good: picked Colonist → Ship, moved 1 cell in, two "Explore" buttons appeared on cloud blocks; each explore cost 1 point (I only learned that from the counter "4 points left" → "3 points left"; the tutorial didn't say exploring costs movement). Second explore revealed a 4-cell island next to me. 
- Hover tooltips on land are great: "Land the pawn — Grassland, [fish]1 [timber]1 [crops]1, Raids threaten: Iroquois". I didn't realise I could land within the same sail action until I hovered. Landed on the SW grassland next to a forest.
- Surprise: by the time my pawn landed, New Spain's pawn and ship were on the mountain cell right next to mine, and New Netherland jumped to 10 VP (founded a colony). Rivals' turns flew by without me seeing them — I only noticed through the score chips.

## Round 1, rest (1620)
- Founded my colony with the Preacher (menu "Colony +8 [VP]" — showing the VP gain on the button is great). 2 → 10 VP instantly.
- New Spain founded right on the north tip of *my* 4-cell island the same round; there is also a native village (pink pawn) in the middle. It feels crowded/contested from turn 1 — fine, but I had no warning the AI would land beside me.
- Producing is satisfying: picking an agent shows "Work" options with exact yields per agent (Trapper: Forest +2 crops; Slave: +2 in anything). The Slave being strictly better at producing than my free Colonist is grim but mechanically clear. Warehouse fills as little icons bottom-left ("Warehouse 5/6").
- Advice button worked ("Thinking…" then 3 options with "Play it"); handy, and it revealed a hidden grid (letters/numbers on the Europe ring) only while open.
- Event "The Great Awakening": "All secretly discard any [cross]. For every 4 [cross] together: −1 [?] (4 at most)." — I could not tell what the −1 icon is or whether I was asked to do anything; no choice appeared, so presumably nothing.
- Tax card: buttons "Pay −1 [gold] +2 [?]" / "Refuse +2 [?]" — icons tiny with no tooltip. Only *after* paying did tutorial step 13 tell me Pay gives 2 bells and Refuse adds 2 redcoats. The tutorial step should come before the first tax card, not after.
- Round 2 (1640): 4 gold, 2 bells, tax now 2. Hand refilled to all 5 agents.

## Round 2 (1640)
- Tutorial 14 says the war comes when someone reaches **20 bells**; the About page said **15 bells**. Which is it? (Inconsistency a newcomer will notice.)
- Royal Army panel (click the crown) is excellent: "Hostile natives +13", "Your max defence / the King's attack 5 / 0", "Loyalist: none (the fewest bells are tied at 2)". Immediately told me natives are the real early threat.
- The in-game Rulebook (book icon) is genuinely good: searchable, worked examples with named players ("Clara's ship…"). The "Moving and exploring" page answered everything the tutorial skipped (explore costs 1, load/unload costs 1, hold has 4 spaces incl. the pawn).
- Load/unload dialog is clear (click goods to move them, Load all / Unload all / Done). One sail action did: load (1) + sail 2 cells into Europe. Hover on the ring says "Europe: sell, hire, repair" — nice.
- News feed top-right ("New England — Soldier: gift to Aztec, hostility −3") finally showed me what rivals do. Good, but it vanishes fast.
- Europe screen is gorgeous: market tracks, pier portraits with prices, salon of Founding Fathers with effects. Picking an agent highlights only what I can afford — very clear. Sold 1 crop + 3 silver for 18. Bought Ponce de León (2 bells) → took Politician and Dragoon free. Great combo, felt clever.
- Annoyance: New Spain's pawn wandered onto *my* forest, and the Forest option silently disappeared from my Work list. Then it moved to my mountain and Mountains disappeared. The rule ("cell must be empty") is in the rulebook but the UI never says why an option vanished — a greyed "Forest — occupied by New Spain" would help.
- Colony board (Québec): clear building grid with timber costs and effects, warning "No food in the warehouse: a new colony needs it…". Dark buildings = not built, but all of mine are "not built" so everything looks disabled — took a moment to read.
- Event "Sugar Act" let me sell crops to smugglers (+2 gold, +1 redcoat each) with three buttons — a real decision, well presented. Paid tax again (bells 1 → 3).

## Round 3 (1660)
- Sail–load–sail round trip works in one action (2 + 1 + 2 points). Nice economy once you see it, but I first parked one cell too far from the colony: "Load and unload" / "Take the pawn aboard" only appear when adjacent, and nothing told me why they were missing. Highlighting the cells adjacent to my colony while the ship is picked would help.
- There's a small round portrait badge that sits next to my ship / on worked cells. I still don't know what it means (worked-this-round marker? the agent playing?). No tooltip.
- Europe: sold for +10 (silver had already dropped to 4, then 3 — selling is a race). La Salle → free Stockade (only option, since a fort needs a stockade). Hired Lumberjack + Trader with the Dragoon. "Win over one more?" / "Hire one more?" follow-up dialogs are smooth.
- Clicking "Map" during the Europe→map cross-fade got swallowed once; the fade (~1.5 s) is slow when switching often.
- Event "Broken Treaties" and the tax: round summary in the news panel ("New Spain defeats Comanche" with dice 1 4 6 2 and "1 success") is cool but I can't parse the coloured bars without explanation.

## Round 4 (1680)
- Built Docks (1 timber) with the Politician, Slave fished +3 via docks. The build list shows the cost only on affordable items — good.
- Took the pawn aboard, sailed, explored a cloud block → new island with mountains and flags. Hover warning "No forest here: no timber to build with" on one site is *exactly* the right hint. Landed the pawn on the other mountain site next to forest.
- Couldn't found yet (Colony greyed: need 5 food, have 3). Bought William Penn (2 bells) so the colony costs 2 food next round. VP stayed 19 → I realised spending bells also costs VP (1 per 3 bells). The game never says "this will cost you a point"; the Father button shows "+1" only.
- Little friction: the left action menu covers the western third of the map; when I want to pick a target to the west I have to pan first.

## Round 5 (1700)
- My mistake, but a UI one: I read William Penn as "found a colony for 2 food instead of 5". It's "2 [timber], not 5 [fish]" — the timber icon (brown logs) is tiny and I pattern-matched to food. The greyed Colony button's hover "Found a colony — needs 2 timber" saved me. Spelling out "2 timber instead of 5 food" on the Father card would avoid this. (Also the hover tooltip stayed stuck on screen after I put the card down.)
- Lumberjack +2 timber → founded colony #2 on the mountain (27 VP, now leading). The button "Col… −2 [timber] +8 [VP]" is great feedback but truncated to "Col…".
- Boarding the pawn was confusing: with the Pawn picked, clicking the ship's cell just switched to the Ship. The right path is the "Aboard" button (tooltip: "Take the pawn aboard — the pawn boards the ship where it stands…"). Then flags appeared on the southwest island and I landed for colony #3.
- The native village that used to be on that island seems gone after "Smallpox Epidemic" ("Every [village]: −1 [?]") — I'm guessing; nothing told me a village was removed.
- Two timber produced for next round's founding. 5 agents/round feels tight in a good way.

## Round 6 (1720)
- "Atlantic Storms" damaged every ship and sent them all to Europe (cargo lost). Harsh but fair; the event card listing each nation's result is clear. I had to spend an action on Repair.
- Royal Army panel now: barracks 13, my defence 18 vs King's attack 4, "Loyalist: New Spain: 2 [bells], the next 5" — useful, though "the next 5" took me a second (it means me, the runner-up).
- Founded colony #3 "Trois-Rivières" (35 VP, leading). Colony name label on the map is a nice touch. Built Town hall.
- Soldier's menu offered "Attack: New S…" (truncated) against the New Spain pawn standing next to my colony — I didn't know pawns could be attacked; interesting, but the truncation hides the target.
- Rivals snapped up Bolívar, Whitney, Arnold, Champlain the turn after they appeared. The salon is competitive and the news feed is the only way to see it.
- Tax 6: I refused for the first time (the rest of the table refused too, Royal Army 21 → 29). The tax is a real dilemma now: 6 gold ≈ 1.5 VP vs 2 bells ≈ 0.7 VP + loyalist safety. I like that.

## Round 7 (1740)
- Built Warehouse, Chapel, Workshop (6/6 buildings). Fort tooltip "None left" explained why it was greyed — good; I wish every greyed option had that tooltip (Forest/Mountains when occupied didn't).
- "Stamp Act": first a card listing results, then on Continue the same card asks "For how many buildings do you pay?" with buttons 0–6. The two-step reveal made me think the event was already resolved. Paid 0.
- Royal Army jumped 29 → 41 → 55 in one round-end: everyone refuses the tax now. Panel: "Your max defence 21 / the King's attack 24" — first time I'm under.

## Round 8 (1760) — a strategic pivot
- Read the rulebook's War page (long but complete; the Gregor example is excellent). Key learning: the Royal Army never attacks the loyalist, and the loyalist can *capture* patriot colonies. With 55+ redcoats split over the patriots, being the loyalist looked safer than defending at 21 vs 24.
- So I spent all 6 bells in the salon: Jefferson (4, "take the cheapest Father free, up to 6 Fathers") auto-gave me Pocahontas, then John Smith (2, ally with every village at hostility 0–2). Panel now: "Loyalist: New France (you): 0 [bells], the next 4." This is the most interesting decision of the game so far and the UI supported it well.
- But: no feedback on what John Smith actually did — which villages are now my allies? Nothing in the news, nothing on the map that I can see.
- Colony board header says "Founding Fathers 6/4" after Jefferson — should read 6/6. The Pocahontas card name breaks as "POCAHONTA / S".
- Colony board's per-colony defence breakdown ("Montréal: Defence 4 = colony 1 + mountains 2 + stockade 1") is great.

- Colony board as a workplace: with an agent picked, the three colony mini-maps light up cell by cell with yields, and buildings light up as workplaces. Lovely. But every un-buildable building card gets the same long overlay ("All 6 building places are taken. An improvement needs a place of its own: the warehouse stays") stacked on top of the card text — six copies at once, unreadable clutter.
- Trapper +2 crops → Politician in Workshop (1 crop → 1 goods) → Dragoon and Trader in the Chapel (+3 crosses each). Crosses for VP now that bells are worthless to me as loyalist.
- Event "El Dorado Rumors": sell the top agent of my deck blind for +5 gold each, one click at a time. I knew my deck held only non-fighters, so I sold 3 (+15 gold). Fun push-your-luck, but the game doesn't show what's in my draw pile, so a newcomer is gambling blind.
- END OF ROUND 8: "War of Independence — New Netherland reached 20 bells and declared independence… New France rang the fewest bells and stands with the King." Big dramatic red card. The pivot paid off just in time; the war came two rounds earlier than the "after round 10" I was planning around. (Nice that the trigger is spelled out on the card.)

## The war (after round 8, 1760)
- Muster screen: "Hire mercenaries" stepper + "Your army" cards with strength badges + a "front lines" preview of every colony with redcoats and "holds 2%". Instantly readable; the per-colony hold chance is the best piece of UI in the game.
- My army showed no Braves at all, so John Smith's "ally with every village at 0–2" did nothing for me — and the game never told me that at the time of purchase.
- Bought 3 mercenaries (15 gold). Placement is a nice bluffing mini-game: cards face down, rival nation badges on the stacks. New Spain and New Netherland put 4 cards on Montréal and 2 on Trois-Rivières; I covered both. Reveal: the 4 on Montréal were Convert/Craftsman/Politician/Planter — pure bluff, my 2 mercenaries there were wasted. The 2 on Trois-Rivières were real (Cannoneer + Dragoon = 4 vs my 6). Clever, and I fell for it — good design.
- Siege-by-siege reveal with dice ("2 6 3 3 6 3 5 …", green = success) and "Lost to the King" is dramatic and clear. New England held Jamestown 19 vs 14 with a big stack; every other patriot colony fell, so New Spain and New Netherland ended with no colony and 0 points.
- Possible bug: the King's tactic was "Siege Artillery — Defence: no stockade or fort", yet New Amsterdam's and Fort Orange's defence breakdowns still listed "Stockade +1" and "Fort +1".
- I clicked the mercenary "+" three times quickly and the counter stayed at 0; later single clicks worked. Could have been my clicks landing during a re-render. Not sure.

---

# Final report

## 1. Result
"Long live the King". **New France (me, loyalist) 36, 1st of 4**: colonies 18, agents 1, gold 3, buildings 6, Fathers 6, crosses 2. New England 21 (colonies 8, agents 2, gold 2, buildings 3, Fathers 4, last column 2). New Spain 0, New Netherland 0: both lost every colony in the war. The game ended in 1760 after 8 rounds, because New Netherland reached 20 bells.

## 2. Did I get the game?
Mostly yes. Each round you play 5 agent cards, one action each. You sail and explore, found up to 3 colonies, produce goods, ship them to Europe to sell, build up to 6 buildings, hire agents and buy Founding Fathers with bells. Each round ends with an event and a tax: paying it gives bells, refusing it grows the Royal Army. The war comes at 20 bells or after round 10. The governor with the fewest bells sides with the King. Points come from colonies held, buildings, Fathers, gold, crosses, bells and agents. The real arc is "grow fast, then decide which side of the war you are on", and the bells/loyalist tension is the best part.
Still unclear at the end:
- What the round portrait badges on map cells and next to my ship mean.
- What "−1 [icon]" in some events refers to.
- Whether John Smith did anything for me.
- Which village disappeared, and why.
- What the last two columns of the final score table are (the icons have no labels).
- How the bot rivals hit 20 bells so fast. Newspaper +3 a round showed up only in the news feed.

## 3. UI and design
Works:
- The art direction is gorgeous and consistent: title map, intro film, Europe harbour, event cards, war banners.
- Hover tooltips on land ("Land the pawn — Grassland … Raids threaten: Iroquois", "No forest here: no timber to build with").
- The action menu shows VP and costs on its buttons ("Colony +8", "Col… −2 timber +8").
- Europe board, with affordable options highlighted.
- Royal Army estimate panel.
- Colony board, with its per-colony defence breakdown and clickable mini-maps.
- War muster and front-lines screens with hold chances.
- The searchable rulebook with worked examples.
- The Advice button.

Doesn't:
- At about 800x600, picking an agent covers the left third of the map with the action menu, and the tutorial box covers the right.
- Icons carry too much meaning at 10–12 px: timber vs food on William Penn; the Pay/Refuse icons on the tax card have no tooltip.
- Options vanish or grey out without saying why. Forest and Mountains disappeared while a rival pawn stood on them; Load/Unload is missing when the ship is not adjacent. Only Fort ("None left") and Colony ("needs 2 timber") explain themselves.
- Rival turns are nearly invisible: the news toasts fade fast and there's no persistent log button I could find.
- Some multi-step event cards look resolved before they ask you something (Stamp Act).
- Colony board with an agent picked: six copies of "All 6 building places are taken…" are stacked over the cards.
- Truncation: "Col…", "Attack: New S…", "Mountai…".

## 4. Top 5 fixes
1. **Say why an option is unavailable.** Keep greyed options with a reason ("Forest — occupied by New Spain", "Load — sail next to your colony first", "Colony — needs 2 timber"). Don't let them vanish. This was my #1 source of confusion.
2. **Spell out key costs and effects in words, not just icons**, on Founding Father cards and tax/event buttons ("2 timber instead of 5 food", "Pay 2 gold → +2 bells"). Show "−1 VP" when spending bells lowers your score.
3. **Re-order and trim the tutorial.** Show the King's tax step *before* the first tax card. Split "How to win" into two steps. Fix 15 vs 20 bells between the About page and the tutorial/rulebook.
4. **Make rival activity reviewable**: a persistent news log, plus a marker when a rival lands next to you or takes a Father you were eyeing. Also give feedback on effects like John Smith ("allied with: none — no village at hostility 0–2").
5. **Free up the map at small sizes.** Make the action menu collapsible or narrower, and let the tutorial box dock away from the map. Label the final-score columns and the round portrait badges.

## 5. Bugs
- **Founding Fathers header reads "6/4"** on the colony board after Jefferson raised the limit to 6. Steps: buy Jefferson with 3 Fathers already owned, open Colony.
- **"POCAHONTA / S"**: the name breaks mid-word on the Fathers card on the colony board.
- **Siege Artillery possibly ignored**: the tactic says "Defence: no stockade or fort", but the New Amsterdam and Fort Orange siege breakdowns still showed "Stockade +1" and "Fort +1".
- **Stuck tooltip**: "Found a colony — needs 2 timber" stayed on screen after I put the agent down (Esc) and picked another.
- **Main-menu layout shift**: after closing Options, the menu moved, so my next click meant for "New game" opened "About".
- **Maybe**: rapid clicks on the mercenary "+" did not register (counter stayed 0); single clicks later worked.
- **Maybe**: the colony board shows "Fort — None left", but neither the news nor the map told me who built it. Not a bug, but it felt like missing information.
