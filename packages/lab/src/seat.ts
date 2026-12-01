/**
 * One seat played from the command line, a decision at a time, so that an agent (Claude Code) can play the game.
 * The other seats are bots of a level; between the seat's decisions they play on their own.
 * The game is kept in out/seat/<id>.json as its seed and choices. When it ends, the same seed is played with a bot
 * of that level in the seat, so that the result says whether the seat did better than the bot would have.
 *
 *   node packages/lab/src/seat.ts new [id] [--vs normal|easy|hard|expert] [--players 2] [--seat 0] [--seed s] [--nations a,b] [--hints]
 *   node packages/lab/src/seat.ts show [id] [--seat n]   the current decision again
 *   node packages/lab/src/seat.ts pick <n> [id] [--seat n] [--is "words of the line"] [--why "reason"]
 *   node packages/lab/src/seat.ts wait [id] --seat n      until it is that seat's turn (several seats only)
 *   node packages/lab/src/seat.ts result [id] [--seat n]
 *   node packages/lab/src/seat.ts bots --seed s [--def f] [--vs normal]   every bot level in the seat, for comparison
 *   node packages/lab/src/seat.ts review [id]         round by round, the seat's actions next to a bot's in the same seat
 *
 * The rulebook as text is written to out/seat/rules.txt (built from rulebook/dist/en.html by `pnpm rulebook`).
 * --hints shows the goal bot's best candidates with each decision. Each game keeps its rules in out/seat/<id>.def.json;
 * --def <that file> starts a game by the same rules, so that a series stays comparable while rules/ changes.
 * Several seats: --seat 0,2 gives two agents a seat each in one game; each names its seat with --seat on every command.
 * --vs takes one level, or one per player (normal,hard,hard,normal): a seat's own level is the bot it is compared with.
 * --strategy: the bots' strategy, one for all or one per player: balanced (the default), random (drawn from the nation's list,
 * as in the game) or any strategy (trader, revolutionary...). The seats' entries are the strategies of the bots they are compared with.
 * A move offers, besides its single steps, every cell its token can reach by steps alone as one pick ("go to").
 */
import { existsSync, mkdirSync, readFileSync, renameSync, statSync, writeFileSync } from 'node:fs';
import { botForLevel, goalBot, LEVELS, STRATEGY_CHOICES, strategyFor, type Bot, type Level, type Personality } from '@col/bots';
import { applyInPlace, choiceKey, clone, createGame, nationsApart, viewFor, type Choice, type LogEntry, type State } from '@col/engine';
import { parseArgs } from './args.ts';
import type { GameDef } from '@col/data';
import { defFor } from './game.ts';
import { choiceText, decisionPrompt, nameOf, rulebookText } from './llm/describe.ts';
import { mean } from './stats.ts';

interface Saved {
  id: string; seed: string; nations: string[]; seat: number; vs: Level; ruleset: string; hints: boolean;
  /** The agents' seats and every player's level; older games have one seat and one level. */
  seats?: number[]; levels?: Level[];
  /** Per seat, where in the log its last pick was. */
  froms?: Record<number, number>;
  /** Every player's strategy as drawn at the start; older games are balanced. */
  strategies?: Personality[];
  /** The same game with bots in the seats, kept once played: it takes minutes against search bots. */
  base?: { scores: number[]; sides: string[]; winners: number[] };
  choices: Choice[];
  /** The seat's own decisions: where in `choices`, what it picked and why. */
  picks: { at: number; round: number; kind: string; options: number; picked: string; why?: string; bot: boolean; seat?: number }[];
  /** Where in the log the seat's last pick was, so that `show` repeats what happened since. */
  from?: number;
}
const DIR = 'out/seat';
const file = (id: string) => `${DIR}/${id}.json`;
const { pos, opt } = parseArgs(process.argv.slice(2));
const [cmd = 'show'] = pos;

/** Search levels count samples only, so that the game is the same every time it is replayed. */
const levelBot = (level: Level, seed: string, strategy: Personality = 'balanced'): Bot => botForLevel(level, seed, strategy, LEVELS[level].search ? { iterations: LEVELS[level].search!.iterations } : undefined);
const seatsOf = (g: Saved) => g.seats ?? [g.seat];
const levelOf = (g: Saved, p: number): Level => g.levels?.[p] ?? g.vs;
/** Every player as a bot of its level: the seats' bots are the ones they are compared with. */
const botsOf = (g: Saved): Bot[] => g.nations.map((_, p) => levelBot(levelOf(g, p), `${g.seed}-${p}`, g.strategies?.[p]));
/** --strategy: one for every player, or one each; `random` draws from the nation's list as the game does. */
function strategiesFrom(arg: string | undefined, nations: string[], seed: string): Personality[] | undefined {
  if (!arg) return undefined;
  const given = arg.split(',');
  for (const x of given) if (!(STRATEGY_CHOICES as string[]).includes(x)) throw new Error(`unknown strategy "${x}": use ${STRATEGY_CHOICES.join(', ')}`);
  if (given.length > 1 && given.length !== nations.length) throw new Error(`--strategy: one, or one per player (${nations.length})`);
  const out = nations.map((n, p) => strategyFor(given[given.length > 1 ? p : 0], n, `${seed}-${p}`));
  return out.every((x) => x === 'balanced') ? undefined : out;
}
/** The seat a command is for: --seat, needed when the game has several. */
function seatOf(g: Saved): number {
  const all = seatsOf(g);
  if (opt.seat === undefined) { if (all.length > 1) throw new Error(`this game has seats ${all.join(', ')}: add --seat <n>`); return all[0]; }
  const n = Number(opt.seat);
  if (!all.includes(n)) throw new Error(`P${n} is not a seat of this game: use ${all.join(', ')}`);
  return n;
}

function load(id: string): { g: Saved; s: State } {
  if (!existsSync(file(id))) throw new Error(`no game "${id}": start one with "new ${id}"`);
  const g = JSON.parse(readFileSync(file(id), 'utf8')) as Saved;
  const s = createGame({ def: defOf(g.id), seed: g.seed, nations: g.nations, logging: true });
  for (const c of g.choices) applyInPlace(s, c, true);
  return { g, s };
}
/** The rules a game is played by, frozen when it starts, so that rules edited meanwhile cannot change it. */
const defFile = (id: string) => `${DIR}/${id}.def.json`;
const defOf = (id: string): GameDef => JSON.parse(readFileSync(defFile(id), 'utf8')) as GameDef;
/** Written whole and then renamed, so that a seat waiting for its turn never reads half a file. */
const save = (g: Saved) => { writeFileSync(`${file(g.id)}.tmp`, JSON.stringify(g)); renameSync(`${file(g.id)}.tmp`, file(g.id)); };

/** The bots play, and the seats' decisions with one choice are taken, until a seat has something to decide. */
function advance(g: Saved, s: State) {
  const bots = botsOf(g), seats = seatsOf(g);
  while (!s.over) {
    const p = s.pending!.player, v = viewFor(s, p), seat = seats.includes(p);
    if (seat && v.legal.length > 1) return;
    const c = seat ? v.legal[0] : bots[p].choose(v);
    g.choices.push(c);
    applyInPlace(s, c, true);
  }
}

function show(g: Saved, s: State, seat: number) {
  if (s.over) { result(g, s, seat); return; }
  if (s.pending!.player !== seat) { console.log(`P${s.pending!.player} is deciding. Answer: node packages/lab/src/seat.ts wait ${g.id} --seat ${seat}`); return; }
  const v = viewFor(s, seat), go = routes(s, seat);
  let hints: { index: number; why: string }[] | undefined;
  if (g.hints) {
    const gb = goalBot(`${g.seed}-hint`), keys = v.legal.map(choiceKey);
    gb.choose(v);
    hints = gb.last.map((c) => ({ index: keys.indexOf(choiceKey(c.choice)), why: c.why })).filter((h) => h.index >= 0);
  }
  console.log(decisionPrompt(v, { hints, more: [...go].map(([cell, r]) => routeText(v, cell, r)) }));
  console.log(`\nAnswer: node packages/lab/src/seat.ts pick <number> ${g.id}${seatsOf(g).length > 1 ? ` --seat ${seat}` : ''} --is "<words from that line>" --why "<short reason>"`);
}

function result(g: Saved, s: State, me: number) {
  const r = s.over!;
  const line = (st: State) => {
    const sc = st.over!.players.map((x) => x.score), won = st.over!.winners.includes(me);
    return { score: sc[me], others: mean(sc.filter((_, i) => i !== me)), won, text: st.over!.players.map((x) => `P${x.player} ${x.score} (${x.side})`).join(', ') };
  };
  // The same game with bots of their levels in the seats, played once and kept.
  if (!g.base) {
    const base = createGame({ def: s.def, seed: g.seed, nations: g.nations, logging: false }), bots = botsOf(g);
    while (!base.over) { const p = base.pending!.player; applyInPlace(base, bots[p].choose(viewFor(base, p)), true); }
    g.base = { scores: base.over.players.map((x) => x.score), sides: base.over.players.map((x) => x.side), winners: base.over.winners };
    save(g);
  }
  const bs = g.base.scores, a = line(s);
  const b = { score: bs[me], others: mean(bs.filter((_, i) => i !== me)), won: g.base.winners.includes(me), text: bs.map((x, p) => `P${p} ${x} (${g.base!.sides[p]})`).join(', ') };
  console.log(`Game over (${r.reason}). You were P${me} (${s.def.nations[g.nations[me]].en}).`);
  const w = s.map.width;
  for (const x of s.war?.sieges ?? []) if (x.attack !== undefined) console.log(`Siege of P${x.owner}'s colony at r${Math.floor(x.cell / w)}c${x.cell % w}: attack ${x.attack}, defence ${x.defence}${x.dice?.length ? `, dice ${x.dice.join(' ')}` : ''}: ${x.fell ? `fell, ${taker(x.takenBy)}` : 'held'}.`);
  console.log(`You:            ${a.text}. Winners ${r.winners.map((w) => `P${w}`).join(', ') || 'nobody'}.${tieNote(s)}`);
  console.log(`Bot in your seat: ${b.text}. Winners ${g.base.winners.map((w) => `P${w}`).join(', ') || 'nobody'}.`);
  if (g.strategies) console.log(`Strategies: ${g.strategies.map((x, p) => `P${p} ${x}`).join(', ')}.`);
  console.log(`Your margin over the others' mean ${(a.score - a.others).toFixed(1)}${a.won ? ', you won' : ''}; the ${LEVELS[levelOf(g, me)].label} bot's in your seat ${(b.score - b.others).toFixed(1)}${b.won ? ', it won' : ''}.`);
  const mine = g.picks.filter((p) => (p.seat ?? g.seat) === me);
  console.log(`${mine.length} decisions, ${mine.filter((p) => p.bot).length} the same as the goal bot would pick. Decisions with reasons: ${file(g.id)}`);
}

mkdirSync(DIR, { recursive: true });
if (cmd === 'new') {
  const id = pos[1] ?? `game-${Date.now().toString(36)}`, ruleset = opt.ruleset ?? 'board';
  // --def: the frozen rules of an earlier game, to play a series by the same rules.
  const def: GameDef = opt.def ? (JSON.parse(readFileSync(opt.def, 'utf8')) as GameDef) : defFor({ ruleset });
  const players = Number(opt.players ?? 2), given = (opt.vs ?? 'normal').split(',') as Level[];
  for (const l of given) if (!(l in LEVELS)) throw new Error(`unknown level "${l}": use ${Object.keys(LEVELS).join(', ')}`);
  if (given.length > 1 && given.length !== players) throw new Error(`--vs: one level, or one per player (${players})`);
  const vs = given[0], levels = given.length > 1 ? given : undefined;
  const seats = (opt.seat ?? '0').split(',').map(Number);
  if (seats.some((p) => !Number.isInteger(p) || p < 0 || p >= players)) throw new Error(`--seat: players are 0 to ${players - 1}`);
  if (existsSync(file(id)) && opt.force !== 'true') throw new Error(`game "${id}" exists: pick another id or add --force`);
  const seed = opt.seed ?? id, all = Object.keys(def.nations);
  // Nations drawn from the seed unless given.
  const nations = opt.nations ? opt.nations.split(',') : nationsApart(def, [...all].sort((x, y) => hash(`${seed}${x}`) - hash(`${seed}${y}`)), players);
  if (!opt.def || !existsSync(`${DIR}/rules.txt`)) writeFileSync(`${DIR}/rules.txt`, rulebookText());
  writeFileSync(defFile(id), JSON.stringify(def));
  const strategies = strategiesFrom(opt.strategy, nations, seed);
  const g: Saved = { id, seed, nations, seat: seats[0], vs, ruleset, hints: opt.hints === 'true', choices: [], picks: [], ...(seats.length > 1 && { seats }), ...(levels && { levels }), ...(strategies && { strategies }) };
  const s = createGame({ def, seed, nations, logging: true });
  advance(g, s);
  save(g);
  writeFileSync(`${DIR}/last`, g.id);
  if (seats.length > 1) {
    console.log(`Game "${id}": ${nations.map((n, p) => `P${p} ${def.nations[n].en} (${seats.includes(p) ? `seat, compared with ${LEVELS[levelOf(g, p)].label}` : LEVELS[levelOf(g, p)].label})`).join(', ')}. Rules: ${DIR}/rules.txt`);
    console.log(`P${s.pending!.player} decides first.`);
  } else {
    console.log(`Game "${id}": you are P${g.seat} (${def.nations[nations[g.seat]].en}) against ${levels ? 'bots' : `${LEVELS[vs].label} bots`}: ${nations.map((n, p) => (p === g.seat ? null : `P${p} ${def.nations[n].en}${levels ? ` (${LEVELS[levelOf(g, p)].label})` : ''}`)).filter(Boolean).join(', ')}. ${players} players${players < 3 ? ', so no loyalist' : ''}. Rules: ${DIR}/rules.txt\n`);
    show(g, s, g.seat);
  }
} else if (cmd === 'pick') {
  const n = Number(pos[1]), { g, s } = load(pos[2] ?? last()), seat = seatOf(g);
  if (s.over) { result(g, s, seat); process.exit(0); }
  if (s.pending!.player !== seat) { console.log('Nothing picked: it is not your turn.'); show(g, s, seat); process.exit(0); }
  const v = viewFor(s, seat), go = [...routes(s, seat)];
  if (!Number.isInteger(n) || n < 0 || n >= v.legal.length + go.length) throw new Error(`pick a number from 0 to ${v.legal.length + go.length - 1}`);
  // A "go to" is its steps one after another, stopping early if something on the way asks for a decision.
  const route = n >= v.legal.length ? go[n - v.legal.length] : null;
  const c = route ? route[1].path[0] : v.legal[n], text = route ? routeText(v, ...route) : choiceText(v, c), gb = goalBot(`${g.seed}-agree`);
  // --is: words the picked line must contain, so that a number taken from an older list picks nothing.
  // Whole words, so that a letter or a fragment cannot pass on the wrong line.
  const words = (t: string) => t.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean), line = new Set(words(text));
  if (opt.is && !(words(opt.is).length && words(opt.is).every((word) => line.has(word)))) {
    console.log(`Nothing picked: choice ${n} is "${text}", which does not contain "${opt.is}". The current decision:\n`);
    show(g, s, seat);
    process.exit(0);
  }
  g.picks.push({ at: g.choices.length, round: s.round, kind: s.pending!.kind, options: v.legal.length + go.length, picked: text, ...(opt.why && { why: opt.why }), bot: choiceKey(gb.choose(v)) === choiceKey(c), ...(g.seats && { seat }) });
  const from = s.log.length;
  for (const step of route ? route[1].path : [c]) {
    if (step !== c && !(s.pending?.kind === 'move' && s.pending.player === seat && s.move?.token === route![1].token)) break;
    g.choices.push(step);
    applyInPlace(s, step, true);
  }
  advance(g, s);
  // While another seat decides, what is printed now has been seen: `wait` then shows only what comes after.
  if (g.seats) g.froms = { ...g.froms, [seat]: s.over || s.pending!.player === seat ? from : s.log.length };
  else g.from = from;
  save(g);
  writeFileSync(`${DIR}/last`, g.id);
  console.log(`Picked: ${text}\n`);
  process.stdout.write(feed(s, seat, from));
  show(g, s, seat);
} else if (cmd === 'show' || cmd === 'result') {
  const { g, s } = load(pos[1] ?? last());
  if (cmd === 'result' && !s.over) console.log(`Game "${g.id}" is still on: round ${s.round}.`);
  else if (cmd === 'result' && opt.seat === undefined) for (const seat of seatsOf(g)) result(g, s, seat);
  else { const seat = seatOf(g); if (cmd === 'show') process.stdout.write(feed(s, seat, fromOf(g, seat))); show(g, s, seat); }
} else if (cmd === 'wait') {
  // Another seat is deciding: look again every 2 seconds, when the file has changed, until it is this seat's turn.
  const id = pos[1] ?? last(), until = Date.now() + Number(opt.for ?? 540) * 1000;
  for (let seen = 0; ;) {
    const t = statSync(file(id)).mtimeMs;
    if (t !== seen) {
      seen = t;
      const { g, s } = load(id), seat = seatOf(g);
      if (s.over || s.pending!.player === seat) { process.stdout.write(feed(s, seat, fromOf(g, seat))); show(g, s, seat); break; }
      if (Date.now() > until) { console.log(`P${s.pending!.player} is still deciding. Run wait again.`); break; }
    } else if (Date.now() > until) { console.log('Still waiting. Run wait again.'); break; }
    await new Promise((r) => setTimeout(r, 2000));
  }
} else if (cmd === 'bots') {
  // Every level in the seat against the opponents' level, on one seed and set of rules: what the AI's result compares with.
  const def: GameDef = opt.def ? (JSON.parse(readFileSync(opt.def, 'utf8')) as GameDef) : defFor({ ruleset: opt.ruleset ?? 'board' });
  const seed = opt.seed ?? 'bots', players = Number(opt.players ?? 2), seat = Number(opt.seat ?? 0), vs = (opt.vs ?? 'normal') as Level;
  const all = Object.keys(def.nations), nations = opt.nations ? opt.nations.split(',') : nationsApart(def, [...all].sort((x, y) => hash(`${seed}${x}`) - hash(`${seed}${y}`)), players);
  const st = strategiesFrom(opt.strategy, nations, seed);
  console.log(`Seed ${seed}: seat P${seat} (${def.nations[nations[seat]].en}) against ${LEVELS[vs].label} bots (${nations.filter((_, p) => p !== seat).map((n) => def.nations[n].en).join(', ')}).`);
  console.log('| In the seat | Score | Others | Margin | Won | Ended |\n|---|---|---|---|---|---|');
  for (const level of Object.keys(LEVELS) as Level[]) {
    const t0 = performance.now(), s = createGame({ def, seed, nations, logging: false });
    const bots = nations.map((_, p) => levelBot(p === seat ? level : vs, `${seed}-${p}`, st?.[p]));
    while (!s.over) { const p = s.pending!.player; applyInPlace(s, bots[p].choose(viewFor(s, p)), true); }
    const sc = s.over.players.map((x) => x.score), others = mean(sc.filter((_, i) => i !== seat));
    console.log(`| ${LEVELS[level].label} | ${sc[seat]} | ${others.toFixed(1)} | ${(sc[seat] - others).toFixed(1)} | ${s.over.winners.includes(seat) ? 'yes' : 'no'} | round ${s.round} (${((performance.now() - t0) / 1000).toFixed(0)} s) |`);
  }
} else if (cmd === 'review') review(load(pos[1] ?? last()).g);
else throw new Error(`unknown command "${cmd}": use new, show, pick, wait, result, review or bots`);

/** One public log entry as a short line, or null for steps too small to show. Nothing secret is logged in these kinds. */
function entryText(s: State, e: LogEntry): string | null {
  const name = (id: unknown) => (typeof id === 'string' ? nameOf(s.def, id) ?? id : String(id));
  const w = s.map.width, at = (c: unknown) => (typeof c === 'number' ? `r${Math.floor(c / w)}c${c % w}` : String(c));
  switch (e.e) {
    case 'war': return `WAR (${e.reason}), Royal Army ${e.pool}`;
    case 'siege': { const x = e as unknown as { cell: number; attack: { total: number }; defence: { total: number }; fell: boolean; takenBy?: number | null }; return `siege ${at(x.cell)} ${x.attack.total} v ${x.defence.total}${x.fell ? ` FELL, ${taker(x.takenBy)}` : ''}`; }
    case 'event': return `event ${name(e.id)}`;
    case 'ref': return `Royal Army ${(e.n as number) > 0 ? '+' : ''}${e.n} (${e.why})`;
    case 'play': return `${name(e.card)}: ${e.a}`;
    case 'found': return `FOUND ${at(e.cell)}`;
    case 'build': return `BUILD ${name(e.building)}`;
    case 'father': return `Founding Father ${name(e.father)}`;
    case 'hire': case 'recruit': case 'gainAgent': return `${e.e === 'gainAgent' ? 'gained' : e.e} ${name(e.agent)}`;
    case 'sell': return `sold ${e.n} ${e.r} at ${e.price}`;
    case 'produce': return `+${e.n} ${e.icon}`;
    case 'overflow': return `lost 1 ${e.r} (warehouse full)`;
    case 'poi': return `${e.deck} ${name(e.card)}`;
    case 'bells': case 'crosses': case 'gold': return e.why === 'production' || e.why === 'trade' ? null : `${(e.n as number) > 0 ? '+' : ''}${e.n} ${e.e} (${e.why})`;
    case 'tax': return e.pay ? `paid tax ${e.rate}` : `refused tax ${e.rate}`;
    case 'pass': return e.forced ? null : `PASSED with ${e.n ?? '?'} cards`;
    case 'removed': return `lost ${name(e.card)}`;
    case 'attack': return `attacked ${e.target} at ${at(e.cell)}`;
    case 'alliance': return `alliance with settlement ${e.settlement}`;
    case 'damage': return `ship damaged ${e.n}`;
    case 'toEurope': return `${e.token} sent to Europe`;
    case 'raid': return e.stopped ? `natives raided P${e.p}'s colony, stopped by the ${nameOf(s.def, s.def.settings.raid.stoppedBy)}` : `natives raided P${e.p}'s colony: ${s.def.settings.raid.resources} resources or a building lost`;
    default: return null;
  }
}
/** What happened since a point in the log, for the seat to read before its decision. */
function feed(s: State, seat: number, from: number): string {
  const lines: string[] = [];
  let at = '';
  for (const e of s.log.slice(from)) {
    if (e.e === 'round') { lines.push(`-- round ${e.n} begins`); continue; }
    const t = entryText(s, e);
    if (!t) continue;
    const who = e.p === undefined || ['war', 'siege', 'event', 'ref', 'raid'].includes(e.e) ? '' : e.p === seat ? 'You' : `P${e.p}`;
    if (who !== at || !who) { lines.push(`${who ? `${who}: ` : ''}${t}`); at = who; } else lines[lines.length - 1] += `; ${t}`;
  }
  return lines.length ? `Since your last decision:\n${lines.join('\n')}\n\n` : '';
}
/** The seat's actions per round, from a game's log. */
function actions(s: State, seat: number): string[][] {
  const out: string[][] = [[]];
  for (const e of s.log) {
    if (e.e === 'round') { out[e.n as number] = []; continue; }
    if (e.p !== seat && e.e !== 'war' && e.e !== 'siege') continue;
    const t = entryText(s, e);
    if (t) out[out.length - 1].push(t);
  }
  return out;
}
function review(g: Saved) {
  const def = defOf(g.id);
  const a = createGame({ def, seed: g.seed, nations: g.nations, logging: true });
  for (const c of g.choices) applyInPlace(a, c, true);
  const b = createGame({ def, seed: g.seed, nations: g.nations, logging: true });
  const bots = botsOf(g);
  while (!b.over) { const p = b.pending!.player; applyInPlace(b, bots[p].choose(viewFor(b, p)), true); }
  const seat = seatOf(g), x = actions(a, seat), y = actions(b, seat);
  for (let r = 1; r < Math.max(x.length, y.length); r++) {
    console.log(`Round ${r}\n  seat: ${(x[r] ?? ['-']).join('; ')}\n  bot:  ${(y[r] ?? ['-']).join('; ')}`);
  }
  for (const [label, s] of [['seat', a], ['bot', b]] as const) {
    console.log(`\n${label} game: ${s.over!.players.map((p) => `P${p.player} ${p.score} (${p.parts.map((q) => `${q.label} ${q.value}`).join(', ')})`).join(' | ')}`);
  }
}

/** Where the moving token can get by steps alone, two steps or more away, each by the route that leaves the most points:
 * one pick instead of a step at a time. The route stops where a step leads to a decision (a ruin, a wreck). */
type Route = { path: Choice[]; points: number; token: string };
function routes(s: State, seat: number): Map<number, Route> {
  const out = new Map<number, Route>(), m = s.move;
  if (s.pending?.kind !== 'move' || s.pending.player !== seat || !m) return out;
  const token = m.token, here = (st: State) => (token === 'ship' ? st.players[seat].ship : st.players[seat].inf);
  const best = new Map<unknown, number>([[here(s), m.points]]);
  for (let open = [{ st: s, path: [] as Choice[] }]; open.length; ) {
    const next: typeof open = [];
    for (const { st, path } of open) {
      for (const c of viewFor(st, seat).legal) {
        if (c.c !== 'step') continue;
        const n = clone(st);
        applyInPlace(n, c, true);
        const goesOn = n.pending?.kind === 'move' && n.pending.player === seat && n.move?.token === token, points = goesOn ? n.move!.points : 0;
        if ((best.get(c.cell) ?? -1) >= points) continue;
        best.set(c.cell, points);
        const p = [...path, c];
        if (p.length > 1) out.set(c.cell as number, { path: p, points, token });
        if (goesOn && points > 0) next.push({ st: n, path: p });
      }
    }
    open = next;
  }
  return out;
}
function routeText(v: ReturnType<typeof viewFor>, cell: number, r: Route): string {
  return `go to ${choiceText(v, { c: 'step', cell }).replace(/^step \| cell /, '')} | ${r.path.length} steps, ${r.points} movement point${r.points === 1 ? '' : 's'} left`;
}
/** Who took a fallen colony: a player, or nobody when the King took it. */
function taker(p: number | null | undefined): string { return p === null || p === undefined ? 'lost to the King' : `taken by P${p}`; }
/** Why a tie on points went one way (W-16): more gold, then more agents; a tie on both is a shared win. */
function tieNote(s: State): string {
  const ok = s.over!.players.filter((x) => x.qualifies), top = Math.max(...ok.map((x) => x.score)), tied = ok.filter((x) => x.score === top);
  if (tied.length < 2) return '';
  if (s.over!.winners.length === tied.length) return ` Tied on ${top} points with equal gold and agents: a shared win.`;
  const gold = tied.map((x) => s.players[x.player].gold);
  return ` Tied on ${top} points: ${new Set(gold).size > 1 ? `more gold wins (${tied.map((x, k) => `P${x.player} ${gold[k]}`).join(', ')})` : 'equal gold, more agents wins'}.`;
}
function fromOf(g: Saved, seat: number): number { return (g.seats ? g.froms?.[seat] : g.from) ?? 0; }
function last(): string {
  if (!existsSync(`${DIR}/last`)) throw new Error('give the game id');
  return readFileSync(`${DIR}/last`, 'utf8').trim();
}
function hash(x: string): number { let h = 2166136261; for (const ch of x) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return h >>> 0; }
