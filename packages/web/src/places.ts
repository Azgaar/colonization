/* What every place means for the agent in hand: the options there, or why there are none. All options come from the rules engine. */
import type { BuildingWork, Mod, Resource } from '@col/data';
import { foundCost, map, util, warForces } from '@col/engine';
import { ACT, art, colonyAt, D, me, P, pick, settlementAt, tokenAt, why as reason, RES, t, W } from './data.ts';
import { icon } from './icons.ts';
import { Sim, type Opt } from './sim.ts';
import { S } from './state.ts';
import type { Snapshot } from './view.ts';
import { playerEmblem } from './emblem.ts';

type Settlement = Snapshot['settlements'][number];
/** What is missing for an option: amounts and icons, e.g. 2 timber. */
export type Need = [number | string, string][];
/** What a place means for the agent in hand: the engine's options there, or why there are none and what is missing. */
export interface Space {
  options?: Opt[]; why?: string; need?: Need | null; cost?: number; passive?: boolean; wants?: string | null; cell?: number;
  /** On the map: what can be gathered, a settlement to deal with, an attack, a colony site, how the token gets there. */
  gather?: Opt[]; village?: Settlement; attack?: boolean; found?: boolean; sea?: boolean; foot?: boolean; site?: boolean; own?: 'ship' | 'infantry';
}
export type Spaces = Record<string, Space>;
/** A cell a token can reach: the points left, the way there and what each step of it costs. `foot` is true once the infantry walks.
 *  `diag` and `turns` count its diagonal steps and changes of direction: of two ways that leave as many points, the straighter is kept. */
export interface Way { c: number; left: number; path: number[]; costs: number[]; foot: boolean; diag: number; turns: number }
/** Modifiers of one kind, typed by their kind. */
const mods = <K extends Mod['mod']>(l: Mod[], kind: K) => l.filter((m): m is Extract<Mod, { mod: K }> => m.mod === kind);
/** The agent's own modifiers and those of the player's Fathers. */
const allMods = (card: string) => [...D.agents[card].mods, ...P.fathers.flatMap((f) => Sim.s.def.fathers[f].mods)];
/** What working in a building uses up, if anything. */
const uses = (w: BuildingWork | undefined) => (w?.kind === 'produce' ? w.consumes : undefined);
/** The pictogram of a gathered icon: its own name. */
const ico = (i: string) => i;
const homes = () => D.colonies.filter((c) => c.owner === me);
const inEurope = () => D.zone[P.ship] === 'europe' || P.fathers.some((f) => Sim.s.def.fathers[f].mods.some((m) => m.mod === 'europeAnywhere'));
const sum = (x: Record<string, number>) => RES.reduce((n, r) => n + x[r], 0);
const AWAY = () => t('places.ship_europe');
/* ---- ways over the map ---- */
/** Cells a token can reach with these points, with the way there: the one that leaves the most points, and of those the one with the fewest diagonal steps, then the fewest turns.
 *  Infantry aboard may step ashore, which costs a point. */
function ways(token: 'ship' | 'infantry', points: number): Map<number, Way> {
  const s = Sim.s, start = token === 'ship' || P.inf === 'ship' ? P.ship : P.inf, best = new Map<number, Way>(), aboard = P.inf === 'ship';
  if (typeof start !== 'number') return best;
  const step = (a: number, b: number) => b - a, prev = (n: Way) => (n.path.length > 1 ? n.path[n.path.length - 2]! : start);
  const todo: Way[] = [{ c: start, left: points, path: [], costs: [], foot: token === 'infantry' && !aboard, diag: 0, turns: 0 }], go = (n: Way, c: number, left: number, foot: boolean) => {
    if (left < 0) return;
    const d = step(n.c, c), diag = n.diag + (Math.abs(d) === W || Math.abs(d) === 1 ? 0 : 1), turns = n.turns + (n.path.length && step(prev(n), n.c) !== d ? 1 : 0);
    const old = best.get(c); if (old && (old.left > left || (old.left === left && (old.diag < diag || (old.diag === diag && old.turns <= turns))))) return;
    const x = { c, left, path: [...n.path, c], costs: [...n.costs, n.left - left], foot, diag, turns }; best.set(c, x); if (left > 0) todo.push(x);
  };
  while (todo.length) {
    const n = todo.shift()!;
    if (!n.foot && (token === 'ship' || aboard)) {
      if (token === 'ship') for (const c of s.map.neighbours[n.c]) if (map.canShipEnter(s, c)) { const k = map.enterCost(s, c, n.left); if (k !== null && k <= n.left) go(n, c, n.left - k, false); }
      if (aboard) for (const c of s.map.neighbours[n.c]) if (map.canInfantryEnter(s, me, c)) { const k = map.enterCost(s, c, n.left); if (k !== null) go(n, c, n.left - k, true); }
    } else if (n.foot) for (const c of s.map.neighbours[n.c]) if (c !== start && map.canInfantryEnter(s, me, c)) { const k = map.enterCost(s, c, n.left); if (k !== null) go(n, c, n.left - k, true); }
  }
  best.delete(start);
  return best;
}
const points = (card: string) => D.settings.move.points + mods(allMods(card), 'move').reduce((n, m) => n + m.add, 0);
/** The way a move option of a played agent takes, with what each step costs. */
const wayOf = (o: Opt): Way | undefined => (o.path?.length ? ways(o.a === 'moveInfantry' ? 'infantry' : 'ship', points(o.card)).get(o.cell) : undefined);
/* ---- spaces ---- */
let kept: { card: string; sp: Spaces } | null = null;
const forget = () => { kept = null; };
function spaces(card: string | null): Spaces { if (!card) return {}; if (kept?.card !== card) kept = { card, sp: work(card) }; return kept.sp; }
const price = (card: string, id: string) => Math.max(0, (D.agents[id].price ?? 0) + mods(allMods(card), 'cost').filter((m) => m.of === 'hire').reduce((n, m) => n + m.add, 0));
const worth = (card: string | null) => RES.reduce((n, r) => n + P.hold[r] * (card ? D.sell[card]?.[r] ?? D.price[r] : D.price[r]), 0);
function work(card: string): Spaces {
  const list = new Map((D.actions[card] || []).map((a) => [a.action as string, a])), has = (a: string) => (list.get(a)?.options || []) as Opt[], why = (a: string, f = '') => { const w = list.get(a)?.why; return w ? reason(w) : f; }, out: Spaces = {}, only = D.agents[card].mods.some((m) => m.mod === 'onlyProduce'), gathers = t('places.gathers');
  // Buildings that stand.
  for (const b of P.buildings) {
    const w = D.buildings[b].work, k = w?.kind, need = uses(w), act = k ? ({ produce: 'work', ocean: 'docks', sell: 'customs', market: 'customs', repair: 'shipyard', teach: 'teach' } as Record<string, string>)[k] : undefined;
    let o: Opt[] = k === 'produce' ? has('work').filter((q) => q.building === b) : k === 'ocean' ? has('docks').map((o) => ({ ...o, n: D.docks[card]?.find((y) => y.cell === o.cell)?.n ?? 1 })).sort((a, b) => b.n - a.n).slice(0, 1) : k === 'teach' ? has('teach').filter((q) => q.building === b) : act ? has(act) : [];
    if (k === 'ocean' && !has('docks').length) o = [];
    out[`lot:${b}`] = o.length ? { options: o } : { why: !w ? t('places.works_itself') : only && k !== 'produce' && k !== 'ocean' && k !== 'teach' ? gathers : D.buildings[b].edu > D.agents[card].edu ? t('places.needs_education') : need && P.wh[need.res] < need.amount ? t('places.needs_crops') : why(act ?? '', t('why')), passive: !w, need: !w || (only && k !== 'produce' && k !== 'ocean') ? null : D.buildings[b].edu > D.agents[card].edu ? [['', D.buildings[b].edu === 2 ? 'eduHigher' : 'eduBasic']] : need && P.wh[need.res] < need.amount ? [[need.amount - P.wh[need.res], need.res]] : null };
  }
  // Buildings that could stand.
  for (const [b, def] of Object.entries(D.buildings)) if (!P.buildings.includes(b)) {
    const o = has('build').filter((q) => q.building === b), cost = D.build[card]?.[b] ?? def.timber;
    out[`build:${b}`] = o.length ? { options: o, cost } : { cost, why: only ? gathers : !homes().length ? t('places.needs_colony') : D.left[b] <= 0 ? t('places.none_left') : P.buildings.length >= D.settings.buildings.max ? (def.requires ? t('places.no_free_up', { max: D.settings.buildings.max, b: pick(D.buildings[def.requires]).toLowerCase() }) : t('places.no_free', { max: D.settings.buildings.max })) : def.requires && !P.buildings.includes(def.requires) ? `${t('places.needs')}: ${pick(D.buildings[def.requires]).toLowerCase()}` : t('places.too_little'), need: !only && homes().length && D.left[b] > 0 && P.buildings.length < D.settings.buildings.max && !(def.requires && !P.buildings.includes(def.requires)) && cost > P.wh.timber ? [[cost - P.wh.timber, 'timber']] : null, wants: def.requires && !P.buildings.includes(def.requires) ? def.requires : null };
  }
  // Europe.
  const away = only ? gathers : inEurope() ? null : AWAY(), play = (a: string, x: Record<string, unknown> = {}): Opt => ({ c: 'play', card, a, ...x });
  out['eu:market'] = away ? { why: away } : sum(P.hold) ? { options: [play('trade', { all: true })] } : { why: t('places.hold_empty') };
  out['eu:some'] = away || sum(P.hold) < 2 ? { why: away || t('places.hold_empty') } : { options: [play('trade')] };
  // The panel's one Sell cargo row (in Tokens: it is the ship's hold): everything, or some, picked from its quick menu.
  out['eu:sell'] = out['eu:market'].options ? { options: [...out['eu:market'].options, ...(out['eu:some'].options ?? [])] } : { why: out['eu:market'].why };
  for (const [id] of D.pier) { const p = price(card, id); out[`pier:${id}`] = away ? { why: away, cost: p } : p <= P.gold ? { cost: p, options: [play('hire', { agent: id })] } : { cost: p, why: t('places.too_little2'), need: [[p - P.gold, 'gold']] }; }
  out['pier:new'] = away ? { why: away } : { options: [play('hire', { refresh: true })] };
  const full = (!has('propaganda').length && why('propaganda')) || '';
  for (const f of D.salon) out[`salon:${f}`] = away && !D.settings.propaganda.anywhere ? { why: away } : D.fathers[f].bells > P.bells ? { why: t('places.too_few'), need: [[D.fathers[f].bells - P.bells, 'bells']] } : has('propaganda').length ? { options: [play('propaganda', { father: f })] } : { why: full };
  // Recruiting as an action works anywhere: the deck beside the pier takes the card.
  if (D.settings.crosses.recruitAction) out['eu:recruit'] = has('recruit').length ? { options: has('recruit') } : { why: only ? gathers : why('recruit', t('why')), need: !only && P.crosses < D.recruit ? [[D.recruit - P.crosses, 'crosses']] : null };
  out['eu:yard'] = away ? { why: away } : has('repair').length ? { options: has('repair') } : { why: t('places.no_damage') };
  // The map.
  const cell = (c: number, x: Space) => { const id = `cell:${c}`; out[id] = { ...(out[id] || {}), ...x, options: [...(out[id]?.options || []), ...(x.options || [])] }; };
  // Gathering: the engine's options, with the amount each would bring.
  if (has('produce').length) {
    const by = new Map<number, Opt[]>(), n = (o: Opt) => D.yields[card]?.find((y) => y.cell === o.cell && y.icon === o.icon)?.n ?? 1;
    for (const o of has('produce')) by.set(o.cell, [...(by.get(o.cell) ?? []), { ...o, n: n(o) }]);
    // The engine offers one cell for each result; every other cell that gives the same is offered too, and plays the engine's option.
    for (const y of D.yields[card] ?? []) {
      const o = has('produce').find((q) => q.icon === y.icon && n(q) === y.n);
      if (o && o.cell !== y.cell && !by.get(y.cell)?.some((q) => q.icon === y.icon)) by.set(y.cell, [...(by.get(y.cell) ?? []), { ...o, n: y.n }]);
    }
    // On the map each good of a cell is a chip of its own (`gc:`), clicked to gather it, and the cell is no place to click; the colony's picture of its land keeps one place a cell (`land:`).
    for (const [c, l] of by) { l.sort((a, b) => b.n - a.n); if (!S.actor) { cell(c, { gather: l }); out[`land:${c}`] = { options: l, cell: c }; for (const o of l) out[`gc:${c}:${o.icon}`] = { options: [o], cell: c }; } }
    // The panel's Gather rows: each good once, where it gives the most.
    const best = new Map<string, Opt>();
    for (const l of by.values()) for (const o of l) { const b = best.get(o.icon); if (!b || o.n > b.n) best.set(o.icon, o); }
    for (const [i, o] of best) out[`gather:${i}`] = { options: [o] };
  }
  // A cell beside a colony with a piece on it gives nothing while the piece stands there: its row stays, off, and says whose piece it is.
  const anyPiece = D.settings.production.emptyMeans === 'noToken';
  for (const col of D.colonies) if (col.owner === me) for (const c of map.nb(Sim.s, col.cell)) {
    const tok = tokenAt(c);
    if (tok && (anyPiece || tok.p !== me) && D.open[c] && D.zone[c] === 'map' && !colonyAt(c) && !settlementAt(c)) out[`taken:${c}`] = { why: t(`places.${tok.p === me ? 'own' : 'occupied'}_${tok.kind === 'ship' ? 'ship' : 'pawn'}`, { who: plain(tok.p) }) };
  }
  // A gift of any resource gives the one held most of, one gift a village; when the gift calms by its price (DD-101), the player picks the resource.
  const held = (o: Opt) => (o.r ? P.wh[o.r as Resource] : 0);
  const most = (l: Opt[]) => l.filter((o) => l.find((b) => b.settlement === o.settlement && held(b) === Math.max(...l.filter((c) => c.settlement === o.settlement).map(held))) === o);
  // A piece picked to move: the map shows only where it goes (and the piece, to put it down).
  if (!S.actor) {
    for (const a of ['gift', 'preach', 'alliance']) for (const o of a === 'gift' && !D.settings.natives.giftByPrice ? most(has(a)) : has(a)) { const x = D.settlements[o.settlement - 1]; cell(x.cell, { village: x, options: [o] }); }
    for (const o of has('attack')) cell(o.cell, { attack: true, options: [o] });
    if (has('found').length && typeof P.inf === 'number') cell(P.inf, { found: true, options: has('found') });
  }
  // The Tokens rows: each settlement to deal with and each attack, one row each, played on its cell.
  for (const a of ['gift', 'preach', 'alliance']) for (const o of a === 'gift' && !D.settings.natives.giftByPrice ? most(has(a)) : has(a)) { const x = D.settlements[o.settlement - 1], id = `tk:${a}:${o.settlement}`; out[id] = { options: [...(out[id]?.options ?? []), o], cell: x.cell }; }
  for (const o of has('attack')) { const id = `tk:attack:${o.cell}`; out[id] = { options: [...(out[id]?.options ?? []), o], cell: o.cell }; }
  out.found = has('found').length && typeof P.inf === 'number' ? { options: has('found'), cell: P.inf } : { why: only ? gathers : why('found', t('why')) };
  // Moving: the ship or the pawn is picked first (on the map or in the Tokens rows), and only then are its ways offered; picking binds nothing.
  // A click on the picked piece on the map starts its move where it stands (to load, unload or go aboard); its Tokens row puts it down again.
  const pickIt = (k: 'ship' | 'infantry'): Opt => ({ c: 'actor', card, a: 'select', actor: k });
  // The clouds a piece touches where it stands (M-5) carry Explore: a click starts its move there and explores them. With no piece picked, both pieces offer theirs, the ship first.
  const tiles = new Map<number, Opt>();
  const clouds = (a: string, token: 'ship' | 'infantry', from: number) => {
    if ((S.actor && S.actor !== token) || points(card) < D.settings.move.explore) return;
    for (const f of map.explorable(Sim.s, from)) if (!tiles.has(f)) { const o = play(a, { cell: from, path: [], frag: f }); tiles.set(f, o); D.frag.forEach((x, c) => { if (x === f && !D.open[c]) cell(c, { options: [o] }); }); }
  };
  // A place for a colony is flagged only while one more can be founded: at the limit the flags go.
  const room = homes().length < D.settings.colony.max;
  if (has('moveShip').length) {
    if (S.actor === 'ship') for (const [c, n] of ways('ship', points(card))) cell(c, { options: [play('moveShip', { cell: c, path: n.path, foot: n.foot })], sea: !n.foot, foot: n.foot, site: room && n.foot && !map.colonyProblem(Sim.s, c) });
    if (P.ship >= 0) { cell(P.ship, { own: 'ship', options: [S.actor === 'ship' ? play('moveShip', { cell: P.ship, path: [] }) : pickIt('ship')] }); out['mv:ship'] = { options: [pickIt('ship')] }; }
    if (P.ship >= 0) clouds('moveShip', 'ship', P.ship);
    // Beside a colony, the ship can load and unload before it sails: the move starts where it stands, with the cargo first, its first point spent.
    const sea = sum(P.hold) + sum(P.wh) > 0 && points(card) >= D.settings.move.cargo && D.colonies.some((c) => c.owner === me && map.adjacent(Sim.s, c.cell, P.ship)) && (sum(P.hold) > 0 || util.holdFree(Sim.s, me) > 0);
    if (P.ship >= 0 && sea) out['mv:cargo'] = { options: [play('moveShip', { cell: P.ship, path: [], cargo: true })], cell: P.ship };
    // Off, the row stays and says why: the ship away from the colonies, nothing to carry, too few points or no room.
    else if (P.ship >= 0 && homes().length) out['mv:cargo'] = { why: !D.colonies.some((c) => c.owner === me && map.adjacent(Sim.s, c.cell, P.ship)) ? t('places.cargo_far') : sum(P.hold) + sum(P.wh) === 0 ? t('places.cargo_none') : points(card) < D.settings.move.cargo ? t('places.cargo_points', { n: D.settings.move.cargo }) : t('places.hold_full') };
    // The pawn beside the ship (or both in Europe) can go aboard before it sails: the move starts where the ship stands, boarding first.
    const board = P.inf !== 'ship' && util.holdFree(Sim.s, me) > 0 && (P.inf === 'europe' ? inEurope() : typeof P.inf === 'number' && map.adjacent(Sim.s, P.inf, P.ship));
    if (P.ship >= 0 && board) out['mv:embark'] = { options: [play('moveShip', { cell: P.ship, path: [], embark: true })], cell: P.ship };
    else if (P.ship >= 0 && typeof P.inf === 'number') out['mv:embark'] = { why: map.adjacent(Sim.s, P.inf, P.ship) ? t('places.hold_full') : t('places.embark_far') };
  } else out['mv:ship'] = { why: only ? gathers : why('moveShip', t('why')) };
  if (has('moveInfantry').length && typeof P.inf === 'number') {
    if (S.actor === 'infantry') for (const [c, n] of ways('infantry', points(card))) cell(c, { options: [play('moveInfantry', { cell: c, path: n.path, foot: true })], foot: true, site: room && !map.colonyProblem(Sim.s, c) });
    cell(P.inf, { own: 'infantry', options: [S.actor === 'infantry' ? play('moveInfantry', { cell: P.inf, path: [] }) : pickIt('infantry')] }); out['mv:infantry'] = { options: [pickIt('infantry')] };
    clouds('moveInfantry', 'infantry', P.inf);
  } else out['mv:infantry'] = { why: only ? gathers : P.inf === 'ship' ? t('places.pawn_aboard') : why('moveInfantry', t('why')) };
  // The Tokens row Explore, there while a piece touches clouds: the only tile is explored at once; with several, the move starts where the piece stands and the clouds are clicked.
  const first = [...tiles.values()][0];
  if (first) out['mv:explore'] = { options: [tiles.size === 1 ? first : play(first.a, { cell: first.cell, path: [] })], cell: first.cell };
  // The hand and the piles.
  out.deck = has('supply').length ? { options: has('supply') } : { why: only ? gathers : why('supply', t('places.needs_1')), need: !only && P.wh.food < 1 ? [[1, 'food']] : null };
  if (has('smuggle').length) out.smuggle = { options: has('smuggle') };
  return out;
}
/* ---- what a choice changes, in signs ---- */
/** What a building or a Father to gain gives at the end, after the rest of what it does: "· 1 ⓥ", kept on one line. */
const gain = (n: number) => `<span class="gain" title="${t('vp')}">·&nbsp;${n}${icon('vp', 16)}</span>`;
const plus = (n: number, i: string, s = 18) => `${n > 0 ? '+' : '−'}${Math.abs(n)} ${icon(i, s)}`;
function effect(o: Opt): string[] {
  if (o.a === 'produce') return [plus(o.n, ico(o.icon))];
  if (o.a === 'docks') return [plus(o.n, 'food')];
  if (o.a === 'teach') return [o.from === 'pier' ? t('places.from_pier') : o.from === 'deck' ? t('places.from_deck') : t('places.from_discard')];
  if (o.a === 'work') {
    const w = D.buildings[o.building].work; if (w?.kind !== 'produce') return []; const n = D.works[o.card]?.[o.building], v = typeof n === 'number' ? n : w.amount;
    // Crosses stop at the most a player may hold: the row gives only what still fits, and says when none does.
    const most = D.settings.crosses.max, room = w.icon === 'crosses' ? most - P.crosses : Infinity;
    return [...(w.consumes ? [plus(-w.consumes.amount, w.consumes.res)] : []), room <= 0 ? `<span class="no" title="${t('places.crosses_full', { max: most })}">${icon('crosses', 15)}&nbsp;${t('places.full')} (${t('top.most', { max: most })})</span>` : plus(Math.min(v, room), ico(w.icon))];
  }
  if (o.a === 'build') return [plus(-(D.build[o.card]?.[o.building] ?? 0), 'timber'), plus(D.settings.score.building, 'vp')];
  if (o.a === 'trade') return o.all ? [plus(worth(o.card), 'gold')] : [];
  if (o.a === 'hire') return o.refresh ? [] : [price(o.card, o.agent) ? plus(-price(o.card, o.agent), 'gold') : t('places.free')];
  if (o.a === 'propaganda') return [...(D.settings.fathers.keepBells ? [] : [plus(-D.fathers[o.father].bells, 'bells')]), plus(D.settings.score.fatherByPrice ? D.fathers[o.father].bells : D.settings.score.father, 'vp')];
  if (o.a === 'customs') return o.r ? [plus(-1, o.r), plus(D.sell[o.card][o.r], 'gold')] : [t('texts.sells_any')];
  if (o.a === 'smuggle') return [plus(-1, o.r), `+ ${icon('gold', 18)}`];
  if (o.a === 'supply') return [plus(-1, 'food'), t('places.draw_1')];
  if (o.a === 'gift') { const n = D.settings.natives; return [plus(-1, o.r ?? 'goods'), `${icon('hostility', 17)} −${n.giftByPrice ? D.price[(o.r ?? 'goods') as Resource] : `${n.giftBase}${n.giftDice ? `–${n.giftBase + n.giftDice}` : ''}`}`]; }
  // Preaching takes one of the village's people: the last one, and the village is gone.
  if (o.a === 'preach') return [t('places.native_agent'), (D.settlements[o.settlement - 1]?.pop ?? 2) <= 1 ? t('places.village_gone') : t('places.one_less')];
  if (o.a === 'recruit') return [plus(-o.n, 'crosses')];
  // The price of a colony: none for the first, the rules' otherwise, or a Father's (Penn: timber instead of food).
  if (o.a === 'found') { const p = foundCost(Sim.s, me); return [...(p ? [plus(-p.value, p.resource)] : []), plus(D.settings.score.patriotColony, 'vp')]; }
  // A move's points are shown on the map, on the cell it ends on.
  if (o.path) return [];
  return [];
}
const verb = (o: Opt): string => (o.c === 'actor' ? t(S.actor === o.actor ? 'places.put_down' : o.actor === 'ship' ? 'places.pick_ship' : 'places.pick_pawn') : o.a === 'hire' ? (o.refresh ? t('places.new_agents') : pick(D.agents[o.agent])) : o.a === 'propaganda' ? pick(D.fathers[o.father]) : o.a === 'build' || o.a === 'work' ? pick(D.buildings[o.building]) : o.a === 'teach' ? pick(D.agents[o.target]) : o.a === 'recruit' ? t('places.look', { n: o.n }) : o.a === 'customs' || o.a === 'smuggle' ? pick(D.names.resources[o.r]) : o.a === 'trade' ? t(o.all ? 'places.sell_everything' : 'fans.sell2') : o.frag !== undefined ? t('board.explore') : o.path && !o.path.length ? (o.a === 'moveShip' ? t('places.load_unload') : t('places.explore_go')) : o.foot && o.a === 'moveShip' ? t('places.land_infantry') : pick(ACT[o.a] || [o.a, o.a]));
const face = (o: Opt): string | null => (o.a === 'hire' && o.agent ? art.agent(o.agent) : o.a === 'teach' && o.target ? art.agent(o.target) : o.father ? art.father(o.father) : o.building ? art.building(o.building) : o.a === 'docks' ? art.building('docks') : o.target ? art.agent(o.target) : null);
const lack = (s: Space | undefined) => (s?.need ? s.need.map(([n, i]) => `<span class="lack" title="${s.why}">${n}${icon(i, 17)}</span>`).join('') : '');
function label(s: Space | undefined): string {
  if (!s) return '';
  if (!s.options?.length && s.need) return lack(s);
  if (!s.options?.length) return s.why && s.why !== AWAY() ? `<span class="no">${s.why}</span>` : '';
  if (s.options.length === 1) return `<span class="yes">${effect(s.options[0]).join(' ') || verb(s.options[0])}</span>`;
  return `<span class="yes">${[...new Set(s.options.map((o) => pick(ACT[o.a] || ['', ''])))].join(' / ')}</span>`;
}
/* ---- the King's army, exactly ---- */
function army() {
  const warPath = D.settings.war.nativeWarPath, from = D.settings.war.hostileFrom;
  // Hostile settlements join the shared army, or (war-path) march with their population on the colony nearest them.
  const hostile = warPath ? Object.values(D.parties).reduce((n, k) => n + k, 0) : D.settlements.filter((x) => x.alive && x.hostility >= from).length * D.settings.war.hostileCubes, order = D.players.map((p, i) => ({ i, b: p.bells, c: p.crosses, g: p.gold })).sort((a, b) => b.b - a.b || b.c - a.c || b.g - a.g), loyal = D.loyal, targets = order.filter((x) => x.i !== loyal).flatMap((x) => D.colonies.filter((c) => c.owner === x.i)), pool = D.ref + hostile, shared = warPath ? D.ref : pool, per: Record<number, number> = {};
  targets.forEach((c, k) => { per[c.cell] = Math.floor(shared / targets.length) + (k < shared % targets.length ? 1 : 0) + (warPath ? D.parties[c.cell] ?? 0 : 0); });
  return { ref: D.war ? D.war.pool : D.ref, hostile, pool, loyal, targets: targets.length, per };
}
/** The war if it came now, against your colonies: your strongest defence (all you could raise, and your colonies' own) and the King's attack. */
function threat() {
  const A = army(), mine = homes(), f = warForces(Sim.s, me), held = mine.reduce((n, c) => n + c.defence, 0);
  return { forces: f, held, defence: f.total + held, king: mine.reduce((n, c) => n + (A.per[c.cell] || 0) * D.settings.war.refStrength, 0), loyal: A.loyal === me };
}
const tokens = (id: string) => Sim.placed.filter((x) => x.space === id).map((x) => `<span class="placed" title="${pick(D.agents[x.card])}"><img src="${art.agent(x.card)}" alt=""></span>`).join('');
const em = playerEmblem;
/** A nation's name as text, for titles, options and labels. */
const plain = (p: number) => pick(D.names.nations[D.players[p].nation]);
/** A nation's name as shown everywhere in the page: its emblem, sized to the text, then the name. */
const name = (p: number) => `<span class="nat">${em(p, 24)}${plain(p)}</span>`;
export const Places = { points, spaces, forget, ways, wayOf, effect, verb, face, label, lack, army, threat, tokens, em, name, plain, homes, inEurope, worth, price, sum, ico, AWAY, plus, gain };
