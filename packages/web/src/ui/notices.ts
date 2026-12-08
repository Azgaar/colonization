/* Notices: what happened, read from the game's log. Each shows once as a toast and stays in the Chronicle, on the page of its round.
 * Read again from the log every time, so they survive a reload, an undo and a change of language. */
import { art, D, me, pick, t } from '../data.ts';
import { icon } from '../icons.ts';
import { Places } from '../places.ts';
import { Sim, type Entry } from '../sim.ts';
import { X } from '../state.ts';
import { bar, dial, dice, name } from './kit.ts';
import { doing, foe } from './news.ts';
import { Toast, type Notice } from './toasts.ts';

/** A notice with its place in the log (`key`), the cell it is about, where it shows (both, only as a toast, or only in the Chronicle), and whether it tells what an event card shows. */
export interface Note extends Notice { key: string; at: number; cell?: number; only?: 'toast' | 'page'; card?: boolean }
/** A page of the Chronicle: a round, or the war. */
export interface Page { id: string; round: number; war: boolean; notes: Note[] }
/** What is still going on in the game: a stretch of the log that is not over yet tells nothing until it is. */
interface Live { pending: string | null; event: boolean }
/** A stretch of the log told together: a player's turn, an event and what it did, the tax. */
interface Part { kind: 'turn' | 'event' | 'tax'; at: number; p?: number; l: Entry[] }

/** A settlement that raided or was called by an event, the log entry, what it did, and what the raid destroyed or stole, or that it found nothing (`lost`, said as a phrase). */
interface Tribe { v: (typeof D.settlements)[number]; x: Entry; p: number; what: string; burned: string[]; took: string[]; lost: string }
/** Who got what from a stretch of the log: per player, per settlement, and the King's army. `open`: the stretch ends in a raid still waiting for its victim's choice or payment, so what it takes is not all known yet. */
export function lines(l: Entry[], open = false) {
  const by = new Map<number, string[]>(), tribes: Tribe[] = [], add = (p: number | null | undefined, x: string) => { if (p === undefined || p === null) return; if (!by.has(p)) by.set(p, []); by.get(p)!.push(x); };
  let ref = 0, raid: Tribe | null = null;
  // Resources paid, counted per player (or per raid) and told once, as one line each.
  const paid = new Map<number | Tribe, Map<string, number>>(), pay = (k: number | Tribe, r: string) => { if (!paid.has(k)) paid.set(k, new Map()); paid.get(k)!.set(r, (paid.get(k)!.get(r) ?? 0) + 1); };
  for (const x of l) {
    // What a raid took follows it in the log, and is told with the raid.
    if (raid && x.p === raid.p && (x.e === 'pay' || x.e === 'buildingLost')) {
      if (x.e === 'pay') pay(raid, x.r); else raid.burned.push(pick(D.buildings[x.building]));
      continue;
    }
    raid = null;
    if (x.e === 'pay') pay(x.p!, x.r);
    if (['gold', 'bells', 'crosses'].includes(x.e)) add(x.p, Places.plus(x.n, x.e, 17));
    if (x.e === 'ref') ref += x.n;
    if (x.e === 'gainAgent') add(x.p, `+ ${pick(D.agents[x.agent])}`);
    if (x.e === 'removed') add(x.p, `− ${pick(D.agents[x.card])}`);
    if (x.e === 'build') add(x.p, `+ ${pick(D.buildings[x.building])}`);
    if (x.e === 'buildingLost') add(x.p, `− ${pick(D.buildings[x.building])}`);
    if (x.e === 'damage') add(x.p, t('reports.ship_damaged'));
    if (x.e === 'sell') add(x.p, `${t('reports.sold')} ${x.n} ${icon(x.r, 16)}`);
    if (x.e === 'raid' || x.e === 'activate') { const v = D.settlements.find((q) => q.n === x.settlement); if (!v || (x.e === 'activate' && x.hostility >= 4)) continue; const tr: Tribe = { v, x, p: x.p!, what: x.e === 'raid' ? t(x.stopped ? 'reports.raid_stopped' : 'reports.raid') : x.hostility <= 2 ? t('reports.bring_1') : t('reports.stay_calm'), burned: [], took: [], lost: '' }; tribes.push(tr); if (x.e === 'raid' && !x.stopped) raid = tr; }
  }
  for (const [k, m] of paid) for (const [r, n] of m) { if (typeof k === 'number') add(k, Places.plus(-n, r, 17)); else k.took.push(`${n} ${icon(r, 17)}`); }
  // The raid still taking (its choice, or the goods paid one by one) tells what it took so far, and never that it found nothing.
  const waiting = open ? raid : null;
  for (const tr of tribes) tr.lost = [...(tr.burned.length ? [t('reports.raid_destroyed', { x: tr.burned.join(', ') })] : []), ...(tr.took.length ? [t('reports.raid_stole', { x: tr.took.join(', ') })] : [])].join(', ') || (tr !== waiting && tr.x.e === 'raid' && !tr.x.stopped ? (tr.x.kept ? t('reports.raid_nothing_kept', { b: pick(D.buildings[D.settings.raid.keptBy]) }) : t('reports.raid_nothing')) : '');
  return { by, tribes, ref };
}

/** A nation's emblem, in place of a picture. */
const em = (p: number) => Places.em(p, 40);
/** The year a round is played in. */
export const year = (n: number) => D.settings.rounds.firstYear + (n - 1) * D.settings.rounds.yearStep;
/** A new turn begins: an agent played, a pass, or crosses spent to recruit before playing. */
const turnStart = (x: Entry, cur: Part | null) => x.e === 'play' || x.e === 'pass'
  || (x.e === 'crosses' && x.why === 'recruit' && !(cur?.kind === 'turn' && cur.p === x.p && cur.l[0]?.e === 'play' && cur.l[0].a === 'recruit'));
/** Is this stretch still going on (the last one of the log)? A raid after the event card (natives stirring) is still the event's: what it takes is told with it, once paid. */
const going = (k: Part['kind'], live: Live) => (k === 'turn' ? live.pending !== null && live.pending !== 'turn' : k === 'event' ? live.event || live.pending === 'raid' || live.pending === 'payResource' : live.pending === 'tax');

/** Notices told at once, from one entry. */
function single(x: Entry, at: number): Omit<Note, 'key'>[] {
  if (x.e === 'combat') {
    const d = foe(x), head = d ? t(x.hits ? 'notes.won' : 'notes.lost', { a: name(x.p!), d }) : `${name(x.p!)} ${x.hits ? t('reports.wins_battle') : t('reports.attacks_vain')}`;
    // A fight the player was in has its own screen; the Chronicle still keeps it.
    return [{ at, pic: art.agent(x.a[0]), ms: 10000, tone: x.hits ? 'good' : 'bad', cell: x.cell, ...(x.p === me || x.defender === me ? { only: 'page' as const } : {}), html: `<b>${head}</b>${bar(x.attack, 'atk')}${bar(x.defence, 'def')}<small>${x.dice.length ? `${dice(x.dice)} ` : ''}${x.hits ? t('reports.hits', { hits: x.hits }) : t('reports.no_success')}</small>` }];
  }
  if (x.e === 'plunder') return [{ at, mark: em(x.p!), tone: 'bad', html: `<b>${name(x.p!)}</b>${typeof x.from === 'number' ? t('notes.plunder', { from: name(x.from) }) : t('reports.takes')} ${icon(x.r, 18)}` }];
  // An alliance ends quietly in the engine (the tribe grew hostile, an event, the village gone): it is told, as its allies leave the war.
  if (x.e === 'allianceLost') { const v = D.settlements.find((q) => q.n === x.settlement); return v ? [{ at, pic: art.tribe(v.tribe), tone: x.p === me ? 'bad' : '', cell: v.cell, html: `<b>${t('notes.alliance_lost', { tribe: pick(D.names.tribes[v.tribe]), who: name(x.p!) })}</b>` }] : []; }
  if (x.e === 'toEurope') return [{ at, mark: em(x.p!), html: `<b>${name(x.p!)}</b>${t(x.token)} ${t('reports.sent_europe')}` }];
  if (x.e === 'round') return [{ at, only: 'toast', slim: true, mark: dial(x.n), html: `<b>${t('notes.new_round', { n: x.n, of: D.settings.rounds.max, year: year(x.n) })}</b>` }];
  if (x.e === 'war') return [{ at, pic: 'art/event/seven_years_war.webp', tone: 'bad', html: `<b>${t('war')}</b>${t('loyalist')}: ${x.loyalist === null ? t('none') : name(x.loyalist)}` }];
  // The war screen shows each siege as it is fought; the Chronicle keeps them.
  if (x.e === 'siege') return [{ at, only: 'page', mark: em(x.p!), tone: x.fell ? 'bad' : 'good', cell: x.cell, html: `<b>${name(x.p!)}: ${x.fell ? t('notes.fell') : t('notes.held')}</b>${bar(x.attack, 'atk')}${bar(x.defence, 'def')}${x.dice.length ? `<small>${dice(x.dice)}</small>` : ''}` }];
  return [];
}
/** Notices told once a stretch is over. */
function whole(g: Part): Omit<Note, 'key'>[] {
  const at = g.at;
  if (g.kind === 'turn') {
    const p = g.p!, line = doing(p, g.l), play = g.l.find((x) => x.e === 'play'), spot = g.l.findLast((x) => (x.e === 'found' || x.e === 'step') && x.p === p);
    return line ? [{ at, pic: play ? art.agent(play.card) : '', mark: em(p), cell: spot?.cell, html: `<b>${name(p)}</b>${line}` }] : [];
  }
  if (g.kind === 'tax') {
    const paid = g.l.filter((x) => x.e === 'tax');
    // A refusal is followed in the log by the redcoats it sent.
    const sent = (x: Entry) => { const r = g.l[g.l.indexOf(x) + 1]; return r?.e === 'ref' ? ` ${Places.plus(r.n, 'redcoat', 16)}` : ''; };
    return paid.length ? [{ at, pic: 'art/europe.webp', html: `<b>${t('tax')} ${paid[0].rate}${icon('gold', 16)}</b>${paid.map((x) => `${name(x.p!)} ${x.pay ? t('notes.paid') : `${t('notes.refused')}${sent(x)}`}`).join(', ')}` }] : [];
  }
  const id = g.l[0].id as string | null;
  if (!id) return [];
  // What an event did is told once its card is read.
  const { by, tribes, ref } = lines(g.l.slice(1)), head = `<b>${pick(D.names.events[id])}</b>`, pic = `art/event/${id}.webp`, out: Omit<Note, 'key'>[] = [];
  for (const [p, xs] of by) out.push({ at, pic, html: `${head}${name(p)}: ${xs.join(', ')}` });
  for (const { v, x, p, what, lost } of tribes) out.push({ at, pic: art.tribe(v.tribe), tone: x.e === 'raid' && !x.stopped ? 'bad' : '', cell: v.cell, html: `${head}${pick(D.names.tribes[v.tribe])} ${what} ${name(p)}${lost ? ` ${lost}` : ''}` });
  if (ref) out.push({ at, pic, tone: 'bad', html: `${head}${t('ref')} ${Places.plus(ref, 'redcoat', 16)}` });
  // An event that did nothing is not news when it happens, but the Chronicle keeps it.
  if (!out.length) out.push({ at, pic, only: 'page', html: `${head}${t('notes.no_effect')}` });
  return out.map((n) => ({ ...n, card: true }));
}

/** Every notice of the game, page by page. */
export function pages(log: Entry[], live: Live): Page[] {
  const out: Page[] = [], start = (round: number, war: boolean) => { out.push({ id: war ? 'war' : `${round}`, round, war, notes: [] }); };
  let cur: Part | null = null;
  const put = (l: Omit<Note, 'key'>[]) => { if (!out.length) start(0, false); out.at(-1)!.notes.push(...l.map((n, i) => ({ ...n, key: `${n.at}.${i}` }))); };
  const end = (open = false) => { if (cur && !open) put(whole(cur)); cur = null; };
  log.forEach((x, at) => {
    if (turnStart(x, cur)) { end(); cur = { kind: 'turn', at, p: x.p, l: [] }; }
    else if (x.e === 'event') { end(); cur = { kind: 'event', at, l: [] }; }
    else if (x.e === 'tax' && cur?.kind !== 'tax') { end(); cur = { kind: 'tax', at, l: [] }; }
    else if (x.e === 'round' || x.e === 'war') { end(); start(x.e === 'round' ? x.n : out.at(-1)?.round ?? 0, x.e === 'war'); }
    cur?.l.push(x);
    put(single(x, at));
  });
  if (cur) end(going((cur as Part).kind, live));
  for (const p of out) p.notes.sort((a, b) => a.at - b.at);
  return out;
}
/** What is going on now in the game being played. */
export const live = (): Live => ({ pending: Sim.s.over ? null : Sim.s.pending?.kind ?? null, event: !!Sim.s.event });

const shown = new Set<string>();
let game: unknown = null;
/** Toast what has not been told yet, in order. A game just loaded, started or taken back has no news: what is in its log was told before.
 * A card being read goes first; while the bots play (`cards` false), an event's card is still to come, so the telling stops there. */
export function tell(cards = true) {
  const all = pages(Sim.s.log as Entry[], live()).flatMap((p) => p.notes);
  if (game !== Sim.s) { game = Sim.s; shown.clear(); for (const n of all) shown.add(n.key); return; }
  if (X.reports.length) return;
  for (const n of all) {
    if (shown.has(n.key)) continue;
    if (n.card && !cards) break;
    shown.add(n.key); if (n.only !== 'page') Toast.add(n);
  }
}
/** Old news: after undo, a skipped round, a new game. */
export function hush() { game = null; }
