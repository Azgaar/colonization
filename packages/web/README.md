# Interface

The game in the browser (milestones M3 and M4). It plays the real rules engine: people in their seats (seat 0, and more for hot-seat), bots in the others at their difficulty, plus the design bench for changing and testing rules. It grew out of the interface prototype (DD-43) and is now TypeScript in strict mode, built with rolldown.

## Running

```bash
pnpm web
```

Builds `dist/app.js`, the lab's worker `dist/lab-worker.js`, the search bots' worker `dist/playout-worker.js`, the list of sound files `dist/sounds.json` and the service worker `sw.js`, and serves this package at http://localhost:8765. While working on it, run `pnpm web:watch` in one terminal and `node packages/web/tools/serve.ts` in another, then reload the page after a change.

| Command | When |
|---|---|
| `pnpm web:build` | Build the bundle once. The engine, bots and data are bundled from their sources |
| `pnpm replay [seed] [players] [personalities]` | Play a game with the bots and save it as `out/replays/<seed>.json`, to open in the interface (Options → Open a replay) |
| `uv run --with pillow python packages/web/tools/art.py` | After a change to the art in `assets/`. Rewrites `art/` and `src/generated/textures.json` |
| `uv run --with pillow --with numpy --with scipy python packages/web/tools/quilt.py <original.png> <out.png> <seed> [snow]` | To make a ground picture in `assets/Terrain/` seamless from its original in `assets/Terrain/original/` (seed 7; `snow` for mountains), then run `art.py` |
| `pnpm typecheck`, `pnpm test` | Types of the whole interface; its unit tests are in `test/` |

## What it does

- **Title screen**: Continue, New game, Load game, Rules, Design bench (dev mode only), Options, About, over a living map where bots play a game of their own under a still camera.
- **New game**: your nation from a gallery with its starting agents, the seed, and for each rival its nation and who plays it: a person (hot-seat: the screen switches to whoever decides) or a bot at a difficulty (easy, normal, hard, expert: how well it thinks, never what it gets) with its character. A new game opens with a short film drawn in code (harbour, open sea, storm, landfall, first colony); Enter, Esc, Space or Skip end it.
- **Saving**: the game is saved in the browser after every decision and taken up again on reload. Options → Save to a file / Open a file moves a game between browsers.
- **Undo** takes back the player's own choices until something hidden shows: dice, a new tile, a card from a deck, or the bots' turns (FR-U-12).
- **Replays**: a recorded game is stepped through choice by choice, jumped to any point and seen from any seat.
- **Tutorial**: part of every new game until turned off: in Options (in the game or on the title screen), by ending it, or by reading its last step. Turned on again, it starts over in the game being played. A coach gives seat 0 one step at a time, from the first move to the war and the score, keeps off the player's ship and pawn, and moves on by itself when the step is done (FR-U-20).
- **Rules** (F1, or Rules in the game menu): the board game's rules in short, in both languages, with the numbers of the rules being played.
- **Advice** next to Pass: the search bot's three best moves with its reasons; one click plays the whole action, a sail to its end (FR-A-8).
- **Forecast** (dev mode): each governor's expected score and chance to keep a colony, the likely loyalist, and how each of your colonies would hold now and at the expected war.
- **Design bench** (dev mode only): Rules (your own rulesets: every value with the rules' value, validation, reset, and each change's conversion label and table wording), Lab (compare two rulesets on paired seeds, sweep a value, find problems: bot games in the browser's workers), Export (conversion report, the cells to edit by sheet, row and column, the ruleset file; in dev mode also Toward the board game: add a change to `pc`, promote it to `board` or drop it, written to `rulesets/` and `docs/decisions.md` by the local server).
- **Sound**: effects for what happens, and music: a signature piece for the main menu, one rotation for the game, marches for the war, one piece for a win and one for a loss, from `sound/fx` and `sound/music` (see [docs/audio.md](../../docs/audio.md)); Music, Effects and Sound on/off in Options and the game menu. A missing file is silent.
- **Dev mode** (Options → Dev mode, only when the game runs on this computer, not in a deployed copy): Options then offers the Forecast in the Governors sheet (FR-U-15) and the Dev menu, to edit the game, force the next event, agent and dice, give cards, take any seat, undo anything and change the rules mid-game (FR-U-19, FR-R-6).
- Both languages, switchable at any time.
- **App** (PWA): installable (Options → Play as an app, where the browser offers it), opens full screen when installed, Full screen in Options otherwise. The service worker keeps every file, so the game opens at once and plays offline: the page, styles, code, art and effects before it counts as installed, the music in the background after; an update downloads only the files that changed and is offered as Update next to the version on the title screen, or as a notice in the game. An installed game keeps its saves from being cleared and opens saved games from the system's files. On this computer the service worker stays off so a rebuild shows at once; add `?pwa` to the address to test it.

## Files

| Path | What |
|---|---|
| `index.html` | The page: the empty elements, the styles, then `dist/app.js` |
| `manifest.webmanifest`, `icons/` | The app's name, colours, display and icons (`icons/` drawn by `tools/icons.py`) |
| `sw/sw.ts` | The service worker; `tools/pwa.ts` puts the list of files with their hashes in front of it as `sw.js` (built, not in git) |
| `dist/` | Built, not in git |
| `art/` | Web-sized art, made by `tools/art.py` |
| `styles/` | One file per area, loaded in order. Later files may rely on earlier ones, as in one stylesheet |
| `tools/` | `art.py` (art), `serve.ts` (the server; from this computer it also takes rule changes toward the board game), `sounds.ts` (lists the sound files), `pwa.ts` (writes `sw.js`), `icons.py` (the app icons), `fx.sh` and `music.sh` (build `sound/fx` and `sound/music` from `assets/Sound`) |
| `sound/` | Effects (`fx/`) and music (`music/`), `.ogg`, with `music.json`: each piece's title, performers, licence and mood; see docs/audio.md |
| `test/` | Unit tests: what the view hides, the session's undo, replays |

`src/` modules, each importing what it uses:

| Module | What |
|---|---|
| `main.ts` | Start-up |
| `pwa.ts` | The installed app: registers the service worker, offers updates, Install and Full screen |
| `sim.ts` | The session: engine and bots, setup, people's seats, saving, undo, news since the last look, bots playing their turns, replays, the advisor, dev mode |
| `sound.ts` | Effects from new log entries, music by mood with crossfades, volumes kept in the browser; plays only the files listed in `dist/sounds.json` |
| `rules.ts` | The rulesets: built-in ones and the designer's own, kept in the browser, compiled once |
| `forecast.ts` | The standing forecast, from the shown seat's view |
| `view.ts` | What the interface reads from a game state (`GameView`), only what the shown seat may know |
| `data.ts` | The view object `D` and the shown player `P`, language (`pick`, `L`, `t`), words, art paths |
| `i18n.ts`, `../locales/` | Every word of the interface, one file per language (`en.json`, `ru.json`); a new language is a new file, offered in Options by its `lang.name`. Code says `t('file.word', { name })` for text shown now and `msg(…)` for text kept in data and said later by `pick`; plurals and ordinals as `{n, plural, one {…} other {…}}` and `{n, selectordinal, …}`; a missing word falls back to English. Keys are short: the file, then one or two words. Card names and Russian card texts come from the workbook. The first language shown is the browser's, until one is picked in Options. `test/i18n.test.ts` checks that every language has every key with the same placeholders, and that every key the code names exists |
| `state.ts` | What the interface is doing: `S` (agent in hand, open screen, clicked cell), `U` (open boxes), `X` (decision panels and reports) |
| `places.ts` | What every place means for the agent in hand: the engine's options there, or why there are none |
| `flow.ts` | Choices to the engine, then the bots play until it is the player's decision again |
| `input.ts` | Dragging and dropping agents, hovering, clicks, keys |
| `paint.ts` | `paint()` draws everything again after any change. Call it rather than a single painter |
| `icons.ts`, `texts.ts` | Flat pictograms and emblems; card texts (Russian as printed in the workbook, other languages from the locale files) |
| `map/` | `board.ts` the map and what stands on it, `camera.ts` pan, zoom and tilt, `terrain.ts` the painted ground and sea, `sprites.ts` and `towns.ts` ships, pawns, villages, colonies, `bonus.ts` bonus resources on the ground |
| `ui/` | One module per part of the screen: `top`, `hand`, `fans` (choices off the map and the glimpse behind a door), `scenes` (Colony and Europe), `look` (a clicked cell), `decisions` (a panel per decision), `reports`, `cards` and `news` (events, ruins, wrecks, other players' turns), `war`, `title`, `attract`, `newgame` and `intro` (the title screen, its living map, the new game screen, the opening film), `setup` (starting games, files, replays), `toasts`, `goods`, `kit` (shared pieces), `bench`, `lab` and `md` (the design bench and its reports), `sandbox` (the Dev menu), `advisor`, `tutorial` and `guide` (the coach and the rules) |

## Ways of working

- The engine decides. The interface only shows `Sim.legal()` choices and sends one back with `Sim.apply`, which checks it against the engine's list: a choice that is not legal now is refused (it returns false and warns in the console) and the game is left as it was. Build options from the engine's lists, never from the view's tables alone. A rule that the board game would not have does not belong here.
- After changing `S`, `U` or `X`, call `paint()`.
- A new decision from the engine gets a panel in `ui/decisions.ts` (`V[kind]`); without one it gets the generic panel.
- Text the player reads comes in both languages: `L('English', 'Русский')`, or a pair in `data.ts`.
- Engine log entries, decisions and choices carry loose fields; read them through `Entry`, `Pending` and `Opt` from `sim.ts`, nothing else is `any`.
- In the browser console `Sim`, `S`, `X`, `Board`, `Places`, `Toast` and `paint` are at hand.
