/* The game session: the real rules engine with the players in their seats (one or more people, hot-seat) and bots in the others; or a recorded game, replayed. */
import { applyInPlace, clone, createGame, IllegalChoice, load, map, problems, save, viewFor, type Choice, type Decision, type LogEntry, type State } from '@col/engine';
import { advise, botForLevel, goalBot, PERSONALITIES, STRATEGY_CHOICES, strategyFor, type Bot, type Level, type SearchBot, type StrategyChoice } from '@col/bots';
import { runPlayouts } from './playouts.ts';
import type { GameDef } from '@col/data';
import { defOf, ids } from './rules.ts';
import { exportRules, exportState, type GameView } from './view.ts';
import { fx, hear } from './sound.ts';
import { keepOptions, Options } from './options.ts';

/** A log entry or a decision as the interface reads them: the engine keeps their fields loose. */
export type Entry = LogEntry & Record<string, any>;
export type Pending = Decision & Record<string, any>;
/** A choice the engine offers, with its own fields (card, cell, building…). */
export type Opt = Choice & Record<string, any>;

/** A suggestion of the advisor: the choice, the bot's goal with it (e.g. "ship: explore"), the cell a move heads for,
 * and the choices that follow at once (what to sell, whom to hire, which Father), worked out in advance on a copy of the game. */
export interface Advice { choice: Choice; goal: string; to?: number; then: Choice[] }
/** Follow-up decisions the advisor settles in advance: they hide nothing, so the copy plays them as the game will. */
const SETTLED = new Set(['trade', 'hire', 'propaganda']);

/** How a new game is set up (FR-U-1). Seat 0 is a person; `bots[i - 1]` is the strategy of seat i when a bot plays it, `random` for a draw from its nation's list.
 * `humans` lists the seats people play (hot-seat, FR-U-16; seat 0 alone when left out); `levels[i - 1]` is a bot's difficulty (FR-A-6);
 * In dev mode (`Dev.on`) every game is a sandbox (FR-U-19, FR-R-6). */
/** `picked`: the rivals (by index in `bots`) whose strategy the player chose; the others were drawn from their nation's weights and are drawn again next time. */
/** `king`: the King's power chosen for the game (settings.tax.kingPower); the rules' default if absent. */
export interface Setup { nations: string[]; bots: StrategyChoice[]; ruleset: string; seed: string; humans?: number[]; levels?: string[]; picked?: number[]; king?: number }
/** A recorded game: what is needed to play it again choice by choice. */
export interface Replay { ruleset: string; rulesetHash?: string; seed: string; nations: string[]; bots?: string[]; king?: number; choices: Choice[] }

export const NATIONS = ['french', 'portuguese', 'english', 'spanish', 'dutch', 'swedish', 'curonian', 'russian', 'scottish', 'danish'];
export const PERSONALITY_NAMES = STRATEGY_CHOICES;
/** The rulesets a new game may use: the built-in ones and the designer's own. */
export const RULESETS = ids;
const SAVE = 'game', wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
/** A copy of the game run on this computer (`pnpm web`), not a deployed one: only there can dev mode be switched on. */
export const LOCAL = typeof location !== 'undefined' && /^(localhost|127\.0\.0\.1|\[::1\]|.+\.local)$/.test(location.hostname);
/** Dev mode, switched in Options and kept in this browser: the Dev menu (edit the game, force dice and cards, any seat, unlimited undo, other rules mid-game) and, if chosen, the forecast. */
export const Dev = {
  get on() { return LOCAL && Options.dev; }, set on(v: boolean) { Options.dev = v; keepOptions(); },
  get forecast() { return Dev.on && Options.forecast; }, set forecast(v: boolean) { Options.forecast = v; keepOptions(); },
};
/** Log entries that show something hidden: dice, a new tile, a card from a deck. Undo stops there (FR-U-12). */
const REVEALS = new Set(['roll', 'combat', 'reveal', 'settlement', 'poi', 'event', 'gainAgent', 'siege', 'war']);

/** The first game, before the player sets one up. */
export const DEFAULT: Setup = { nations: ['french', 'english', 'spanish', 'dutch'], bots: ['random', 'random', 'random'], ruleset: 'board', seed: 'start' };
let def: GameDef = defOf('board'), setup: Setup = DEFAULT;
let s: State, bots: Bot[] = [], history: { json: string; placed: Placed[] }[] = [], seen = 0, busy = false;
let replay: { data: Replay; at: number; marks: Map<number, string> } | null = null;
/** A game the bots play alone behind the title screen. Never saved. */
let demo = false;
const told = new Set<LogEntry>();
/** An agent that was played on the board, shown where it went until the round ends. */
export interface Placed { card: string; space: string }

/** What the interface reads: kept as one object whose identity never changes, refreshed in place. */
export const D = exportRules(def) as GameView;
let P0: GameView['players'][number] | null = null;

/** The seat whose view is shown: the player, or any seat in a replay. */
let seat = 0;
function refresh() {
  const x = exportState(s, seat);
  if (P0) { Object.assign(P0, x.players[seat]); x.players[seat] = P0; } else P0 = x.players[seat];
  Object.assign(D, x);
}
/** A bot for every seat: the others play at their difficulty (FR-A-6), and a person's seat has one too, to play a round for them. */
const seatBots = () => {
  bots = s.players.map((_, i) => {
    const character = i === 0 ? 'balanced' : strategyFor(setup.bots[i - 1], setup.nations[i], `${s.seed}${i}`), level = setup.levels?.[i - 1];
    return i > 0 && level && !humans.has(i) ? botForLevel(level as Level, `${s.seed}${i}`, character) : goalBot(`${s.seed}${i}`, PERSONALITIES[character]);
  });
};
const begin = () => { humans = new Set(setup.humans ?? [0]); s.logging = true; seen = s.log.length; history = []; Sim.placed.splice(0); names = {}; seatBots(); refresh(); };
/** The seats people play. */
let humans = new Set<number>([0]);
/** Names the players gave their colonies, by cell. A colony without one has its nation's next name (`colonyName`). */
let names: Record<number, string> = {};
const live = () => !replay && !demo && !s.over;
/** A decision for the interface: a person's, in the seat shown. */
const mine = () => live() && !!s.pending && humans.has(s.pending.player) && s.pending.player === seat;

export const Sim = {
  D, placed: [] as Placed[],
  get names(): Readonly<Record<number, string>> { return names; },
  /** Rename a colony; an empty name gives it back its own. Not a move: it is kept with the game and never undone. */
  rename(cell: number, name: string) { const n = name.replace(/[<>&"]/g, '').trim().slice(0, 24); if (n) names[cell] = n; else delete names[cell]; Sim.keep(); },
  get s() { return s; }, get busy() { return busy; }, get seat() { return seat; }, get setup() { return setup; },
  get fast() { return Options.fast; }, set fast(v: boolean) { Options.fast = v; keepOptions(); },
  get replay() { return replay; },
  /** The kind of decision the player has to make now, if any. */
  kind: (): string | null => (mine() ? s.pending!.kind : null),
  pending: () => (mine() ? (s.pending as Pending) : null),
  mine,
  refresh,
  /** Hot-seat: the person whose decision it is when another one is shown, or null. The interface then shows their seat. */
  waiting: (): number | null => (live() && s.pending && humans.has(s.pending.player) && s.pending.player !== seat ? s.pending.player : null),
  get humans() { return humans; },
  get sandbox() { return Dev.on && !replay && !demo; },
  /** A new game. */
  start(x: Setup) {
    Sim.older = false; setup = x; demo = false; def = defOf(x.ruleset); replay = null; seat = 0;
    s = createGame({ def, seed: x.seed, nations: x.nations, king: x.king, logging: true });
    Object.assign(D, exportRules(def)); begin();
  },
  /** A game saved under older rules was taken up under the current ones (`older`); the saved game no longer fits the rules and cannot go on (`unfit`). */
  older: false, unfit: false,
  /** The game saved in this browser, if there is one, taken up again. A game saved under older rules goes on under the current ones if it still holds together under them.
   *  A saved game is never thrown away here: one that cannot go on stays until the player forgets it or starts a new game. */
  resume(): boolean {
    const raw = localStorage.getItem(SAVE); Sim.older = Sim.unfit = false; if (!raw) return false;
    try {
      const x = JSON.parse(raw) as { setup: Setup; game: string; placed: Placed[]; names?: Record<number, string> }, d = defOf(x.setup.ruleset), g = load(x.game, d, true);
      const older = (JSON.parse(x.game) as { rulesetHash?: string }).rulesetHash !== d.rulesetHash;
      if (older && problems(g).length) throw new Error('the saved game does not fit the current rules');
      demo = false; setup = x.setup; def = d; replay = null; seat = 0; s = g; Object.assign(D, exportRules(def)); begin(); Sim.placed.push(...x.placed); names = x.names ?? {}; Sim.older = older; return true;
    } catch { Sim.unfit = true; return false; }
  },
  /** Save the game at this decision (FR-E-10). */
  keep() { if (!replay && !demo) { localStorage.setItem(SAVE, JSON.stringify({ setup, game: save(s), placed: Sim.placed, names })); Sim.unfit = false; } },
  hasSaved: () => !!localStorage.getItem(SAVE),
  /** What the saved game is, without loading it: the player's nation, the round, the players, the seed. */
  savedInfo(): { nation: string; round: number; players: number; seed: string; over: boolean } | null {
    try {
      const x = JSON.parse(localStorage.getItem(SAVE) ?? '') as { setup: Setup; game: string }, g = JSON.parse(x.game) as { state: { round: number; over: unknown; players: { nation: string }[] } };
      return { nation: g.state.players[0].nation, round: g.state.round, players: g.state.players.length, seed: x.setup.seed, over: !!g.state.over };
    } catch { return null; }
  },
  forget() { localStorage.removeItem(SAVE); Sim.unfit = false; },
  /** The setup of the player's last game (not the demo's), to start the new game screen from. */
  lastSetup(): Setup { try { return (JSON.parse(localStorage.getItem(SAVE) ?? '') as { setup: Setup }).setup; } catch { return demo ? DEFAULT : setup; } },
  /** Save as a file to keep or to send. */
  file: () => JSON.stringify({ setup, game: save(s), placed: Sim.placed, names }),
  /** Open a saved game from a file; if it cannot go on, the game saved before stays. */
  open(text: string) { const was = localStorage.getItem(SAVE); localStorage.setItem(SAVE, text); if (Sim.resume()) return true; if (was === null) localStorage.removeItem(SAVE); else localStorage.setItem(SAVE, was); Sim.unfit = false; return false; },
  legal: (): Choice[] => (mine() ? viewFor(s, seat).legal : []),
  /** Remember this moment, so that it can be taken back. */
  mark() { history.push({ json: save(s), placed: Sim.placed.slice() }); if (history.length > 40) history.shift(); },
  canUndo: () => history.length > 0 && !busy && !replay,
  undo() { const h = history.pop(); if (!h) return; s = load(h.json, def); s.logging = true; Sim.placed.splice(0, 99, ...h.placed); seen = s.log.length; refresh(); },
  /** One choice of the player, checked against the engine's list: one that is not legal now is refused and the game is left as it was. Once something hidden shows, earlier moments cannot be taken back. */
  apply(c: Choice): boolean {
    const from = s.log.length;
    try { applyInPlace(s, c); } catch (e) { if (e instanceof IllegalChoice) { console.warn('refused', JSON.stringify(c), e.message); return false; } throw e; }
    // Recruiting shows the top agent of the deck: that, too, cannot be taken back. A sandbox takes anything back (FR-U-12).
    if (!Sim.sandbox && (s.log.slice(from).some((e) => REVEALS.has(e.e)) || s.pending?.kind === 'recruit')) history = [];
    if (live() || s.over) hear(s.log.slice(from) as Entry[], seat, true);
    return true;
  },
  /** These entries were already told. */
  seen(l: LogEntry[]) { l.forEach((e) => told.add(e)); },
  /** News since the last look. */
  news(): Entry[] { const l = s.log.slice(seen).filter((e) => !told.has(e) || !['combat', 'attack'].includes(e.e)); seen = s.log.length; return l as Entry[]; },
  /** The bots play until a person has to decide. `show` is called after each of their turns. What they did cannot be undone (except in a sandbox). */
  async run(show: (p: number, l: Entry[]) => void) {
    if (busy || replay) return; busy = true;
    let last: { p: number; from: number } | null = null, acted = false, painted = performance.now();
    while (!s.over && !humans.has(s.pending!.player)) {
      const p = s.pending!.player, k = s.pending!.kind, from = s.log.length, bot = bots[p], at = s;
      // Hard and Expert search on Web Workers, so the page stays free while they think.
      const c = 'chooseAsync' in bot ? await (bot as SearchBot).chooseAsync(viewFor(s, p), runPlayouts) : bot.choose(viewFor(s, p));
      // While it thought, another game may have been started or opened (the menu works meanwhile): its bots play on in this run, as a new run does not start while this one is busy.
      if (replay) break;
      if (s !== at) { last = null; acted = false; continue; }
      // A seat taken over by a person meanwhile (sandbox) is theirs.
      if (humans.has(p)) continue;
      applyInPlace(s, c, true); acted = true;
      // A bot that thinks long (hard and expert search) lets the page paint and move between its decisions; input waits while bots play.
      if (performance.now() - painted > 50) { await new Promise((r) => setTimeout(r)); painted = performance.now(); }
      if (k === 'turn') last = { p, from };
      const ended = s.over || s.pending!.kind === 'turn' || humans.has(s.pending!.player);
      if (last && ended) { refresh(); if (!Options.fast) hear(s.log.slice(last.from) as Entry[], seat, false); show(last.p, s.log.slice(last.from) as Entry[]); last = null; if (!Options.fast) await wait(650); }
    }
    if (acted && !Sim.sandbox) history = [];
    // The end of the game always sounds; otherwise a chime when it is a person's decision again.
    if (acted && s.over) hear(s.log.slice(-4) as Entry[], seat, false); else if (acted) fx('turn', 0.3);
    busy = false; refresh();
  },
  /** Let a bot play for the player as well, up to some point. */
  async auto(until: (s: State) => boolean) {
    if (busy || replay) return; Sim.mark(); let n = 0;
    while (!s.over && !until(s) && n++ < 5000) { const p = s.pending!.player; applyInPlace(s, bots[p].choose(viewFor(s, p)), true); }
    if (!Sim.sandbox) history = [];
    Sim.placed.splice(0); refresh();
  },

  /** The advisor (FR-A-8): the search bot's best suggestions for the decision in front of the person, with its reasons. Takes most of a second. */
  advise(): Advice[] {
    if (!mine()) return [];
    const helper = goalBot(`${s.seed}-advice`, PERSONALITIES.balanced);
    return advise(viewFor(s, seat), { ms: 700, seed: `${s.seed}-advice-${s.log.length}` }).map((x) => {
      const then: Choice[] = [], c = clone(s);
      try {
        applyInPlace(c, x.choice);
        // New agents on the pier would show what is hidden in the deck: from there on, the bot decides as it plays.
        for (let n = 0; n < 20 && !c.over && c.pending?.player === seat && SETTLED.has(c.pending.kind); n++) {
          const k = helper.choose(viewFor(c, seat));
          if (k.c === 'refresh') break;
          then.push(k); applyInPlace(c, k);
        }
      } catch { then.length = 0; }
      return { choice: x.choice, goal: x.goal ?? x.why, to: x.to, then };
    });
  },

  /** After a suggestion is played: the seat's bot carries the action through (each step of a move, loading, the choices it brings) until the decision is no longer this person's or a new turn begins. `step` runs after each choice, to show it. */
  async finish(step: () => Promise<void>) {
    for (let n = 0; n < 300 && mine() && s.pending!.kind !== 'turn'; n++) { if (!Sim.apply(bots[seat].choose(viewFor(s, seat)))) break; await step(); }
  },

  /* ---- sandbox (FR-U-19, FR-R-6) ---- */
  /** Change the game directly. Kept for undo first. */
  edit(f: (s: State) => void) { if (!Sim.sandbox) return; Sim.mark(); f(s); refresh(); },
  /** A seat is played by a person, or by its bot again. One person at least. */
  setHuman(p: number, on: boolean) { if (!Sim.sandbox) return; if (on) humans.add(p); else if (humans.size > 1) humans.delete(p); setup.humans = [...humans].sort((a, b) => a - b); },
  /** Play on under other rules (only in a sandbox, and on a map of the same size). The moments before cannot be taken back: they belong to the old rules. */
  setRules(id: string): string | null {
    if (!Sim.sandbox) return 'only in a sandbox';
    const d = defOf(id), width = (x: GameDef) => x.settings.map.size * 3 + 2 * (x.settings.ring.openSea + x.settings.ring.europe);
    if (width(d) !== width(def)) return 'the map would be another size';
    def = d; s.def = d; setup = { ...setup, ruleset: id }; history = [];
    Object.assign(D, exportRules(def)); refresh(); return null;
  },

  /* ---- the game behind the title screen ---- */
  get demo() { return demo; },
  /** A bot game for the title screen, with the seed and nations it is given, already some rounds in, so there is land, colonies and ships to see. The same seed plays the same game. */
  startDemo(seed: string, n: string[]) {
    setup = { nations: n, bots: ['random', 'random', 'random'], ruleset: 'board', seed };
    def = defOf('board'); replay = null; seat = 0; demo = true;
    s = createGame({ def, seed: setup.seed, nations: n, logging: true }); Object.assign(D, exportRules(def)); begin(); demo = true;
    for (let k = 0; k < 6000 && !s.over && s.round < 3; k++) Sim.demoStep();
    // The whole New World is charted for the title screen: no clouds over the land, every settlement in its place.
    s.revealed.forEach((open, f) => { if (!open) map.reveal(s, f, 0); });
    refresh();
  },
  /** One choice of the demo game, by whoever has to make it. False once it is over. */
  demoStep(): boolean { if (!demo || s.over) return false; const p = s.pending!.player; applyInPlace(s, bots[p].choose(viewFor(s, p)), true); return true; },

  /* ---- replays (FR-U-17, FR-T-6) ---- */
  /** Open a recorded game at its start. */
  watch(data: Replay) {
    demo = false;
    def = defOf(data.ruleset);
    if (data.rulesetHash && data.rulesetHash !== def.rulesetHash) throw new Error(`recorded with another version of ruleset "${data.ruleset}"`);
    setup = { nations: data.nations, bots: [], ruleset: data.ruleset, seed: data.seed, king: data.king };
    replay = { data, at: 0, marks: new Map() }; seat = 0; Object.assign(D, exportRules(def)); Sim.seek(0);
  },
  /** Go to the moment after `at` choices, rebuilding from the nearest kept moment before it. */
  seek(at: number) {
    if (!replay) return;
    const r = replay, to = Math.max(0, Math.min(r.data.choices.length, at)), STEP = 200;
    const from = [...r.marks.keys()].filter((k) => k <= to).sort((a, b) => b - a)[0];
    let n = from ?? 0;
    s = from === undefined ? createGame({ def, seed: r.data.seed, nations: r.data.nations, king: r.data.king, logging: true }) : load(r.marks.get(from)!, def);
    s.logging = true;
    while (n < to) { applyInPlace(s, r.data.choices[n], true); n++; if (n % STEP === 0 && !r.marks.has(n)) r.marks.set(n, save(s)); }
    r.at = to; seen = s.log.length; Sim.placed.splice(0); refresh();
  },
  /** Whose view the replay shows. */
  view(p: number) { seat = p; refresh(); },
  stopWatching() { replay = null; seat = 0; if (!Sim.resume()) Sim.start(DEFAULT); },
};

// Something to show from the first moment: the saved game, or a new one.
if (!Sim.resume()) Sim.start(setup);
