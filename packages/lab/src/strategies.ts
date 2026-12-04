/**
 * The strategy check of docs/strategies.md §6: mechanics used, strategy bots and signatures, against the DD-175 targets.
 * Plays 4-player games with Normal bots twice: each bot drawing its strategy from its nation's list, and every personality in equal seats.
 * Usage: pnpm strategies [by-nation games, 400] [mixed games, 480] [setting=value ...]   → prints markdown and writes out/strategies.md
 * The defaults take under a minute; a bot's wins are then about ±4–6 points. Mixed games in multiples of 12 give each bot equal seats.
 * Rule changes test a variant on the same seeds, e.g. `pnpm strategies 400 480 settings.tax.refuseRef=2`.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { loadRuleset } from '@col/data';
import { PERSONALITIES, strategyFor, type Personality } from '@col/bots';
import { runAll, type BotSpec } from './pool.ts';
import { table } from './design.ts';
import type { GameRecord } from './record.ts';
import { mdTable } from './metrics.ts';

const nationGames = Number(process.argv[2] ?? 400), mixedGames = Number(process.argv[3] ?? 480), players = 4;
const sets = process.argv.slice(4).map((a) => a.split('=')), changes = sets.length ? Object.fromEntries(sets.map(([k, v]) => [k, JSON.parse(v)])) : undefined;
const def = loadRuleset();

/** One seat of one game, with what the record says it did. */
interface Seat {
  game: GameRecord; nation: string; bot: string; win: number; score: number; loyalist: boolean; founded: number; kept: number; qualifies: boolean;
  parts: Record<string, number>; gold: Record<string, number>; crosses: Record<string, number>; produced: Record<string, number>;
  actions: Record<string, number>; fathers: string[]; buildings: string[];
  /** Attacks made, on settlements and on other players' tokens and colonies. */
  onNatives: number; onPlayers: number;
}
const seats = (rs: GameRecord[]): Seat[] => rs.flatMap((r) => r.nations.map((nation, p) => ({
  game: r, nation, bot: r.bots[p], win: r.winners.includes(p) ? 1 / r.winners.length : 0, score: r.scores[p], loyalist: r.loyalist === p,
  founded: r.founded[p], kept: r.colonies[p], qualifies: r.qualifies[p], parts: r.parts[p], gold: r.gold[p], crosses: r.crosses[p],
  produced: r.produced?.[p] ?? {}, actions: r.actions[p], fathers: r.fathers[p], buildings: r.buildings[p],
  onNatives: r.attacks.filter((a) => a.p === p && a.kind === 'settlement').length, onPlayers: r.attacks.filter((a) => a.p === p && a.kind !== 'settlement').length,
})));

const A = (s: Seat, ...k: string[]) => k.reduce((a, x) => a + (s.actions[x] ?? 0), 0);
const sales = (s: Seat) => A(s, 'trade', 'customs', 'smuggle');
const found = (s: Seat) => (s.gold['+poi'] ?? 0) + (s.gold['+loot'] ?? 0) + (s.gold['+explore'] ?? 0);
const sites = (s: Seat) => (s.gold['+poi'] ?? 0) + (s.gold['+explore'] ?? 0);
const crossesGained = (s: Seat) => Object.entries(s.crosses).filter(([k]) => k.startsWith('+')).reduce((a, [, v]) => a + v, 0) + (s.produced.crosses ?? 0);
type Test = [name: string, level: string, test: (s: Seat) => boolean];

/** The main mechanics (§2) and the level that counts as using one. */
const MECHANICS: Test[] = [
  ['Exploration', '5+ 🟡 from sites, loot, exploring', (s) => found(s) >= 5],
  ['Colonies', '2+ founded', (s) => s.founded >= 2],
  ['Production', '10+ plays', (s) => A(s, 'produce', 'docks', 'work') >= 10],
  ['Buildings', '4+', (s) => s.buildings.length >= 4],
  ['Trade', '3+ sales', (s) => sales(s) >= 3],
  ['Hiring', '2+ hires', (s) => A(s, 'hire') >= 2],
  ['Bells', '8+ 🔔 produced', (s) => (s.produced.bells ?? 0) >= 8],
  ['Crosses', '3+ ✝️ gained', (s) => crossesGained(s) >= 3],
  ['Founding Fathers', '3+', (s) => s.fathers.length >= 3],
  ['Natives: gift', '2+', (s) => A(s, 'gift') >= 2],
  ['Natives: preach', '1+', (s) => A(s, 'preach') >= 1],
  ['Natives: attack', '1+', (s) => A(s, 'attack') >= 1],
  ['Paying tax', 'at least once', (s) => (s.gold['-tax'] ?? 0) > 0],
];
/** Each strategy's signature in the record (§3), keyed by the personality that plays it. Chosen so that its own bot shows it far more often
 * than the others do (2,400 mixed games, 2026-12-04): see docs/strategies.md §3. */
const SIGNATURES: [Personality | '', ...Test][] = [
  ['revolutionary', 'Revolutionary', '12+ 🔔 produced, patriot', (s) => (s.produced.bells ?? 0) >= 12 && !s.loyalist],
  ['trader', 'Trader', '4+ sales', (s) => sales(s) >= 4],
  ['expansionist', 'Expansionist', '2+ colonies and 1+ attack on a player', (s) => s.founded >= 2 && s.onPlayers >= 1],
  ['loyalist', 'Loyalist', 'the loyalist', (s) => s.loyalist],
  ['', 'with Trader', 'loyalist, 4+ sales', (s) => s.loyalist && sales(s) >= 4],
  ['', 'with 3 colonies', 'loyalist, 3 colonies', (s) => s.loyalist && s.founded >= 3],
  ['explorer', 'Explorer', '10+ 🟡 from ruins, wrecks, exploring', (s) => sites(s) >= 10],
  ['native_friend', 'Native Friend', '5+ gifts and alliances', (s) => A(s, 'gift', 'alliance') >= 5],
  ['conquistador', 'Conquistador', '2+ attacks on settlements', (s) => s.onNatives >= 2],
  ['builder', 'Builder', '6 buildings', (s) => s.buildings.length >= 6],
  ['educator', 'Educator', 'university and 5+ teachings', (s) => s.buildings.includes('university') && A(s, 'teach') >= 5],
  ['deckbuilder', 'Deckbuilder', '4+ hires', (s) => A(s, 'hire') >= 4],
  ['preacher', 'Preacher', '15+ ✝️ gained or 3+ sermons', (s) => crossesGained(s) >= 15 || A(s, 'preach') >= 3],
];

const share = (xs: Seat[], f: (s: Seat) => boolean) => xs.filter(f).length / Math.max(1, xs.length);
const wins = (xs: Seat[]) => xs.reduce((a, s) => a + s.win, 0) / Math.max(1, xs.length);
const pc = (x: number) => `${Math.round(100 * x)}%`;
/** Binomial 95% margin, in points. */
const margin = (xs: Seat[]) => `±${Math.round(196 * Math.sqrt(Math.max(1e-9, wins(xs) * (1 - wins(xs)) / Math.max(1, xs.length))))}`;
const mark = (x: number, lo: number, hi: number) => (Math.round(100 * x) >= lo && Math.round(100 * x) <= hi ? '✅' : '⚠️');
const used = (xs: Seat[], f: (s: Seat) => boolean) => { const u = xs.filter(f), o = xs.filter((s) => !f(s)); return { players: u.length / xs.length, wins: wins(u), others: wins(o) }; };
const groupBy = (xs: Seat[], key: (s: Seat) => string) => xs.reduce<Record<string, Seat[]>>((o, s) => ((o[key(s)] ??= []).push(s), o), {});
const label = (k: string) => SIGNATURES.find(([p]) => p === k)?.[1] ?? k[0].toUpperCase() + k.slice(1);

// --- Games -------------------------------------------------------------------------------
const normal = (personality: Personality): BotSpec => ({ kind: 'level', name: personality, level: 'normal', personality });
const t0 = performance.now(), say = (what: string) => console.error(`${((performance.now() - t0) / 1000).toFixed(0)} s: ${what}`);
const byNationSpecs = table(def, { prefix: `nat${players}`, games: nationGames, players, bots: [{ kind: 'level', name: 'normal', level: 'normal' }], changes })
  .map((g) => ({ ...g, bots: g.nations.map((k, p) => normal(strategyFor('random', k, `${g.seed}${p}`))) }));
const byNation = await runAll(byNationSpecs);
say(`${byNation.length} games by nation`);
const mixed = await runAll(table(def, { prefix: `mix${players}`, games: mixedGames, players, bots: (Object.keys(PERSONALITIES) as Personality[]).map(normal), changes }));
say(`${mixed.length} mixed games`);
const SN = seats(byNation), SM = seats(mixed);

// --- Tables ------------------------------------------------------------------------------
const out: string[] = [`By nation: ${byNation.length} games; mixed: ${mixed.length} games. ${players} players, Normal bots.${changes ? ` Changes: ${JSON.stringify(changes)}.` : ''}`];

const nations = groupBy(SN, (s) => def.nations[s.nation].en);
const nationWins = Object.entries(nations).map(([k, xs]) => [k, wins(xs)] as const).sort((a, b) => b[1] - a[1]);
const kpis = (rs: GameRecord[], xs: Seat[]) => {
  const lo = xs.filter((s) => s.loyalist), withLoyalist = share(xs, (s) => s.loyalist) * players;
  return {
    loyalist: wins(lo), withLoyalist, lost: share(xs, (s) => !s.qualifies), kept: xs.reduce((a, s) => a + s.kept, 0) / Math.max(1, xs.reduce((a, s) => a + s.founded, 0)),
    early: rs.filter((r) => r.rounds < 8).length / rs.length, bells: rs.filter((r) => r.reason === 'bells').length / rs.length,
    rounds: rs.reduce((a, r) => a + r.rounds, 0) / rs.length, score: xs.reduce((a, s) => a + s.score, 0) / xs.length,
  };
};
const kn = kpis(byNation, SN), km = kpis(mixed, SM);
const [top, bottom] = [nationWins[0], nationWins[nationWins.length - 1]];
out.push('## The game', mdTable(['KPI', 'By nation', 'Mixed', 'Target'], [
  ['Nation wins', `${pc(bottom[1])}–${pc(top[1])} (${top[0]} ${pc(top[1])}, ${bottom[0]} ${pc(bottom[1])})`, '—', `20–30% ${mark(bottom[1], 20, 30) === '✅' && mark(top[1], 20, 30) === '✅' ? '✅' : '⚠️'}`],
  ['Loyalist wins', pc(kn.loyalist), pc(km.loyalist), `about 25% ${mark(kn.loyalist, 20, 30)}`],
  ['Games with a loyalist', pc(kn.withLoyalist), pc(km.withLoyalist), '—'],
  ['Players who lose every colony', pc(kn.lost), pc(km.lost), `about 25% ${mark(kn.lost, 20, 30)}`],
  ['Colonies that survive the war', pc(kn.kept), pc(km.kept), `40–70% ${mark(kn.kept, 40, 70)}`],
  ['Games over before round 8', pc(kn.early), pc(km.early), `under 25% ${mark(kn.early, 0, 24)}`],
  ['War started by bells (else round 10)', pc(kn.bells), pc(km.bells), '—'],
  ['Rounds; score', `${kn.rounds.toFixed(2)}; ${kn.score.toFixed(1)}`, `${km.rounds.toFixed(2)}; ${km.score.toFixed(1)}`, '—'],
]));
out.push(`Nation wins, by nation: ${nationWins.map(([k, w]) => `${k} ${pc(w)}`).join(', ')}.`);
const parts: Record<string, number> = {};
for (const s of SN) for (const [k, v] of Object.entries(s.parts)) parts[k] = (parts[k] ?? 0) + v;
out.push(`Points a player, by nation: ${Object.entries(parts).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${(v / SN.length).toFixed(1)}`).join(', ')}.`);

out.push('## Mechanics (by nation)', mdTable(['Mechanic', 'Level counted as use', 'Players (target 30%+)', 'Wins when used (20–35%)', 'Others'],
  MECHANICS.map(([k, level, f]) => { const u = used(SN, f); return [k, level, `${pc(u.players)} ${mark(u.players, 30, 100)}`, `${pc(u.wins)} ${mark(u.wins, 20, 35)}`, pc(u.others)]; })));

const bn = groupBy(SN, (s) => s.bot), bm = groupBy(SM, (s) => s.bot), allWins = SN.reduce((a, s) => a + s.win, 0), balanced = bm.balanced ?? [];
const sig = (k: string) => SIGNATURES.find(([p]) => p === k)?.[3];
out.push('## Strategy bots', mdTable(['Bot', 'Mixed wins (20–30%)', 'By nation: share of seats', 'Wins (20–30%)', 'Share of all wins', 'Lost every colony', 'Plays its signature', 'Balanced bot, same'],
  Object.keys(bm).sort((a, b) => wins(bn[b] ?? bm[b]) - wins(bn[a] ?? bm[a])).map((k) => {
    const x = bn[k] ?? [], m = bm[k], f = sig(k), name = label(k) + (k === 'explorer' ? ' (secondary)' : '');
    if (k === 'balanced') return [name, `${pc(wins(m))} ${margin(m)}`, '—', '—', '—', '—', '—', '—'];
    return [name, `${pc(wins(m))} ${margin(m)} ${mark(wins(m), 20, 30)}`, pc(x.length / SN.length), x.length ? `${pc(wins(x))} ${margin(x)} ${mark(wins(x), 20, 30)}` : '—',
      pc(x.reduce((a, s) => a + s.win, 0) / allWins), pc(share(x, (s) => !s.qualifies)), f ? pc(share(m, f)) : '—', f ? pc(share(balanced, f)) : '—'];
  })));

out.push('## Strategy signatures (by nation)', mdTable(['Strategy', 'Level', 'Players', 'Wins', 'Others'],
  SIGNATURES.map(([, k, level, f]) => { const u = used(SN, f); return [k, level, pc(u.players), pc(u.wins), pc(u.others)]; })));

const text = out.join('\n\n');
mkdirSync('out', { recursive: true });
writeFileSync(changes ? `out/strategies-${sets.map(([k, v]) => `${k.split('.').pop()}${v}`).join('-')}.md` : 'out/strategies.md', text + '\n');
console.log(text);
