/* One panel for every decision that is not placing an agent. */
import { RESOURCES, type ChoiceOption, type Node, type Resource } from '@col/data';
import { map } from '@col/engine';
import { $, art, cap, cellName, colonyName, D, me, P, pick, settlementAt, t, table as words } from '../data.ts';
import { icon } from '../icons.ts';
import { Places } from '../places.ts';
import { Board } from '../map/board.ts';
import { Sim, type Entry, type Opt, type Pending } from '../sim.ts';
import { S, X } from '../state.ts';
import { Texts, trait } from '../texts.ts';
import type { Pair, Snapshot } from '../view.ts';
import { all, costs, eventCard, lastPoi, poiCard, poiDef, sinceEvent, table, tribeAt } from './cards.ts';
import { goods } from './goods.ts';
import { bigCard, btn, choice, name, panel, res } from './kit.ts';
import { crown, results } from './reports.ts';
import { holdChance as holdOdds, warFaces } from './war.ts';
import { back, banner, card, chance, colorOf, fight, frontLines, isAgents, lines, men, odds, perCard, stage, strongest, warPower } from './siege.ts';
/** How a choice looks on a button: a picture, a title and a line under it. */
interface Face { img?: string; title: string; sub?: string }
/** What a decision shows: a panel, a bar over the map, or a large card. */
type Shown = string | { bar: true; html: string } | { big: true; html: string };
type Combat = NonNullable<Snapshot['combat']>;
const mods = (card: string) => D.agents[card].mods;
export const deciding = () => X.reports.length > 0 || (Sim.mine() && !Sim.busy && Sim.kind() !== 'turn') || false;
/* ---- generic choices ---- */
const ASK: Record<string, Pair> = words('ask');
const WORD: Record<string, Pair> = words('word');
/** The options of a ruin or wreck that asks for a choice. */
const optsOf = (d: Pending): ChoiceOption[] => d.opts;
export const where = cellName;
/** Your own attack, before your cards go in, can still be taken back: it has shown nothing hidden yet. */
export const cancelable = () => Sim.kind() === 'commit' && D.pending?.side === 'a' && D.pending.player === me && !X.reports.length && Sim.canUndo();
/** How a choice looks in a decision panel. */
export function look(c: Opt, d: Pending): Face {
  // Selling agents or goods at an event: what each choice brings and what it costs, not just its verb.
  if (d.kind === 'sellAgents') return c.c === 'remove' ? { title: t('decisions.sell_top'), sub: `${Places.plus(d.node.gold, 'gold', 16)}${d.node.refEach ? ` ${Places.plus(d.node.refEach, 'redcoat', 16)}` : ''}` } : { title: t('decisions.keep_rest') };
  if (d.kind === 'sellOff' && c.c === 'sell') { const r: Resource = c.r, each = Math.max(0, D.price[r] + (d.node.priceAdd ?? 0)), ref = c.n * (d.node.refPerUnit ?? 0) + (d.any ? 0 : d.node.refPerSeller ?? 0); return { title: `${c.n} × ${res(r)}`, sub: `${Places.plus(c.n * each, 'gold', 16)}${ref ? ` ${Places.plus(ref, 'redcoat', 16)}` : ''}` }; }
  if (d.kind === 'sellOff' && c.c === 'done') return { title: t(d.any ? 'word.done' : 'decisions.sell_none') };
  if (c.c === 'option') { const o = optsOf(d).find((x) => x.id === c.id)!, k = o.cost || {}; return { title: pick([o.en, o.ru]) + (c.card ? `: ${pick(D.agents[c.card])}` : ''), sub: (['gold', 'bells', 'crosses'] as const).filter((q) => k[q]).map((q) => Places.plus(-(k[q] ?? 0), q, 16)).join(' ') + (k.agent && !c.card ? t('decisions.agent') : '') }; }
  if (c.card && D.agents[c.card]) return { img: art.agent(c.card), title: pick(D.agents[c.card]), sub: trait(c.card) };
  if (c.card) return { title: pick(D.names.ruins[c.card] || D.names.wrecks[c.card] || [c.card, c.card]) };
  if (c.agent) return { img: art.agent(c.agent), title: pick(D.agents[c.agent]), sub: trait(c.agent) };
  if (c.father) return { img: art.father(c.father), title: pick(D.fathers[c.father]), sub: Texts.father(c.father, 14) };
  if (c.b) return { img: art.building(c.b), title: cap(pick(D.buildings[c.b])) };
  if (c.r) return { title: `${c.n ? `${c.n} × ` : ''}${res(c.r)}`, sub: c.from ? t(c.from === 'wh' ? 'warehouse' : 'hold') : '' };
  if (c.settlement) return { img: art.tribe(D.settlements[c.settlement - 1].tribe), title: pick(D.names.tribes[D.settlements[c.settlement - 1].tribe]) };
  if (c.cell !== undefined) return { title: where(c.cell) };
  if (c.player !== undefined) return { title: name(c.player) };
  if (c.n !== undefined) return { title: String(c.n) };
  if (c.c === 'pay' && d.gold !== undefined) { const r: Resource = d.res; return { title: pick(WORD.pay), sub: Places.plus(-(d.kind === 'boycott' ? d.gold * P.wh[r] : d.gold), 'gold', 16) }; }
  if (c.c === 'refuse' && d.ref) return { title: pick(WORD.refuse), sub: `${Places.plus(d.ref, 'redcoat', 16)}${d.bells ? ` ${Places.plus(d.bells, 'bells', 16)}` : ''}` };
  return { title: pick(WORD[c.c] || [c.c, c.c]) };
}
function poiChoice(e: Entry, d: Pending, legal: Opt[]): Shown {
  const always = all(poiDef(e).do), rows = optsOf(d).map((o) => {
    const l = legal.filter((c) => c.id === o.id), cost = costs(o.cost), inner = `<span class="nm"><b>${pick([o.en, o.ru])}</b>${cost ? `<small class="cst">${cost}</small>` : ''}${o.needs ? `<small class="cst">${t('decisions.needs_colony')}</small>` : ''}</span><span class="res">${all(o.do) || (table(o.do) ? '' : cost ? t('decisions.nothing') : t('decisions.nothing_happens'))}${table(o.do)}</span>`;
    if (l.length === 1 && !l[0].card) return `<button class="opt" ${choice(l[0])}>${inner}</button>`;
    if (!l.length) return `<div class="opt no">${inner}</div>`;
    return `<div class="opt">${inner}<span class="ag">${l.map((c) => `<button ${choice(c)} title="${c.card ? pick(D.agents[c.card]) : ''}">${c.card ? `<img src="${art.agent(c.card)}" alt="">${pick(D.agents[c.card])}` : pick([o.en, o.ru])}</button>`).join('')}</span></div>`;
  }).join('');
  return { big: true, html: poiCard(e, `${always ? `<p class="alw">${always}</p>` : ''}<div class="opts">${rows}</div>`) };
}
/** Paying is shown even when the gold is short, greyed, so that losing the agent is seen as the price of too little gold. */
const short = (d: Pending, legal: Opt[]) => (d.kind === 'payOrRemove' && !legal.some((c) => c.c === 'pay') ? btn(`${pick(WORD.pay)} <small>${Places.plus(-d.gold, 'gold', 16)}</small>`, 'disabled') : '');
/** Both kinds of choice: those with a picture (cards) and the rest (buttons). */
const facesOf = (d: Pending, legal: Opt[]) => legal.map((c): [Opt, Face] => [c, look(c, d)]);
function generic(d: Pending, legal: Opt[]): Shown {
  // A question an event asks is part of its card.
  if (D.event) { const most = Sim.s.def.events[D.event]?.do.find((n): n is Extract<Node, { n: 'mostPays' }> => n.n === 'mostPays'), faces = facesOf(d, legal), q = `${d.kind === 'payOrRef' && most ? `<p><b>${t('decisions.you_have')} ${icon(most.res, 16)}</b></p>` : ''}<h3>${d.kind === 'payResource' && d.n > 1 ? t('ask.pay_n', { n: d.n }) : pick(ASK[d.kind] || ['', ''])}${d.kind === 'mayTake' ? `: ${pick(D.agents[d.agent])} ${Places.plus(-d.gold, 'gold', 17)}` : d.kind === 'payOrRemove' ? `: ${pick(D.agents[d.card])}` : ''}</h3>${d.kind === 'payOrRemove' ? `<p>${t('decisions.you_have')} ${P.gold} ${icon('gold', 16)}.</p>` : ''}${faces.some(([, f]) => f.img) ? `<div class="cds">${faces.filter(([, f]) => f.img).map(([c, f]) => `<button class="cd" ${choice(c)}><img src="${f.img}" alt=""><b>${f.title}</b><small>${f.sub || ''}</small></button>`).join('')}</div>` : ''}`; return { big: true, html: eventCard(D.event, results(sinceEvent()) + q, faces.filter(([, f]) => !f.img).map(([c, f]) => btn(`${f.title}${f.sub ? ` <small>${f.sub}</small>` : ''}`, choice(c))).join('') + short(d, legal)) }; }
  const ev = D.event ? `<p class="ev"><b>${pick(D.names.events[D.event])}.</b> ${Texts.event(D.event, 15, tribeAt)}</p>` : '';
  let title = d.kind === 'payResource' && d.n > 1 ? t('ask.pay_n', { n: d.n }) : pick(ASK[d.kind] || [d.kind, d.kind]), img = '', body = ev;
  if (d.kind === 'nodeChoice') { const e = lastPoi(); if (e) return poiChoice(e, d, legal); }
  if (d.kind === 'mayTake') { body += `<p>${pick(D.agents[d.agent])}${d.gold ? `, ${d.gold} ${icon('gold', 16)}` : ''}</p>`; img = art.agent(d.agent); }
  if (d.kind === 'payOrRemove') { img = art.agent(d.card); body += `<p>${pick(D.agents[d.card])}</p>`; }
  if (d.kind === 'overflow') body += `<p>${t(d.from === 'wh' ? 'warehouse' : 'hold')}</p>`;
  if (d.kind === 'recruit' && d.action) title = d.take > 1 ? t('decisions.take_up', { take: d.take }) : t('decisions.take_one');
  const faces = facesOf(d, legal), cards = faces.some(([, f]) => f.img);
  return panel(title, `${body}${cards ? `<div class="cds">${faces.filter(([, f]) => f.img).map(([c, f]) => `<button class="cd" ${choice(c)}><img src="${f.img}" alt=""><b>${f.title}</b><small>${f.sub || ''}</small></button>`).join('')}</div>` : ''}`, faces.filter(([, f]) => !f.img).map(([c, f]) => btn(`${f.title}${f.sub ? ` <small>${f.sub}</small>` : ''}`, choice(c))).join(''), img);
}
/* ---- the special ones ---- */
const sellAt = (card: string, r: Resource) => Math.max(0, D.price[r] + [...mods(card), ...P.fathers.flatMap((f) => Sim.s.def.fathers[f].mods)].filter((m) => m.mod === 'sellPrice').reduce((n, m) => n + m.add, 0));
/** The swords an agent adds in this battle: for the attacker's token when attacking, for the attacked ship or infantry when defending. */
/** A card's 🗡️ in this battle; `n` is how many cards its side has (a Captain counts each). */
const might = (card: string, c: Combat, side: 'a' | 'd', n = 1) => { const kind = side === 'd' ? (c.target === 'ship' ? 'ship' : 'infantry') : c.token, v = { infantry: 0, ship: 0 }; for (const m of mods(card)) if (m.mod === 'combat' && (m.vs !== 'native' || c.target === 'settlement') && (!m.terrain || D.terrain[c.from] === m.terrain)) v[m.token] += m.perCard ? m.add * n : m.add; return c.bombard ? Math.max(v.infantry, v.ship) : v[kind]; };
/** The decisions with a panel of their own. */
const V: Record<string, (d: Pending, legal: Opt[]) => Shown> = {
  move(d, legal) {
    const m = D.move; if (!m) return '';
    const mv = Board.moving(), actor = mv.actor, ship = actor === 'ship', has = (k: string) => k === 'explore' ? mv.frags.length > 0 : legal.some((c) => c.c === k);
    // Which piece moves: the ship or the pawn, when the pawn stands on the map. Picking is free; the piece picked takes over the points when it moves.
    const who = (k: 'ship' | 'infantry') => { const on = actor === k; return `<button class="who${on ? ' on' : ''}" ${on ? 'aria-pressed="true"' : Board.canPick(k) ? `data-actor="${k}"` : 'disabled'} title="${t(k === 'ship' ? 'board.use_ship' : 'board.use_pawn')}">${icon(k === 'ship' ? 'ship' : 'pawn', 20)}${t(k)}</button>`; };
    // With the pawn on the way, land in reach and room for another colony, the bar says when none of that land takes one, as no flag shows then.
    const pawn = actor === 'infantry' || P.inf === 'ship', land = [...mv.ways].filter(([, n]) => n.foot).map(([c]) => c);
    const noSite = pawn && land.length > 0 && Places.homes().length < D.settings.colony.max && !land.some((c) => !map.colonyProblem(Sim.s, c));
    // Loading on the last point ends the move: its button says so.
    const last = m.points <= D.settings.move.cargo;
    const pieces = typeof P.inf === 'number' ? `<span class="whos">${who('ship')}${who('infantry')}</span>` : `<span class="ttl">${icon(ship ? 'ship' : 'pawn', 20)} ${t(ship ? 'ship' : 'infantry')}:</span>`;
    return { bar: true, html: `${pieces}<span class="ttl"><b>${m.points}</b> ${t('decisions.points_left', { n: m.points })}</span><span class="tip">${[t('decisions.click_lit'), has('explore') ? t('decisions.click_clouds') : '', noSite ? t('decisions.no_site') : ''].filter(Boolean).join(', ')}</span>${has('cargo') ? btn(`${t('decisions.load_unload')}${last ? ` <small>${t('decisions.ends_move')}</small>` : ''}`, choice({ c: 'cargo' }), 'hot') : ''}${has('embark') ? btn(t('decisions.take_infantry'), choice({ c: 'embark' })) : ''}${btn(t('decisions.end_move'), choice({ c: 'end' }), 'go')}` };
  },
  cargo() {
    X.cargo ??= { wh: { ...P.wh }, hold: { ...P.hold }, was: { ...P.hold } };
    const c = X.cargo, free = 4 - Places.sum(c.hold) - P.damage - (P.inf === 'ship' ? 1 : 0), over = Places.sum(c.wh) - D.cap, list = (x: Record<string, number>, to: 'hold' | 'wh') => goods(x).map((r) => `<button data-cargo="${to}" data-r="${r}" ${to === 'hold' && free <= 0 ? 'disabled' : ''} aria-label="${pick(D.names.resources[r])}">${icon(r, 34)}</button>`).join('') || `<span class="dim">${t('none')}</span>`;
    return panel(t('decisions.load_unload2'), `<p>${t('decisions.click_good')}</p><div class="crg"><div><h4>${t('warehouse')} ${Places.sum(c.wh)}/${D.cap}</h4><div class="gs">${list(c.wh, 'hold')}</div></div><div><h4>${t('hold')} ${4 - free}/4</h4><div class="gs">${list(c.hold, 'wh')}</div></div></div><p class="warn"${over > 0 ? '' : ' style="visibility:hidden"'}>${t('decisions.too_many', { over: Math.max(1, over) })}</p>`, btn(t('decisions.load'), 'data-cargo="all"') + btn(t('decisions.unload'), 'data-cargo="none"') + btn(t('word.done'), 'data-cargo="ok"', 'go'));
  },
  trade(d) {
    // Europe sells the hold, all of it by default; a custom house sells the warehouse, nothing by default.
    const from = d.from === 'wh' ? P.wh : P.hold;
    const sell = (X.sell ??= Object.fromEntries(RESOURCES.map((r) => [r, d.done.includes(r) || d.from === 'wh' ? 0 : from[r]])));
    const gold = RESOURCES.reduce((n, r) => n + sell[r] * sellAt(d.card, r), 0);
    return panel(t('market'), `<div class="sl">${RESOURCES.filter((r) => from[r]).map((r) => `<span>${icon(r, 28)}</span><span>${pick(D.names.resources[r])}, ${sellAt(d.card, r)} ${icon('gold', 16)}</span><span class="stp"><button data-sell="${r}" data-n="-1" ${sell[r] <= 0 ? 'disabled' : ''}>−</button><b>${sell[r]}</b>/${from[r]}<button data-sell="${r}" data-n="1" ${sell[r] >= from[r] ? 'disabled' : ''}>+</button></span><span class="dim">${t('demand')} ${D.demand[r]}/${D.players.length}</span>`).join('')}</div>`, btn(`${t('decisions.sell')} <small>${Places.plus(gold, 'gold', 16)}</small>`, 'data-sell="ok"', 'go'));
  },
  hire(d, legal) { return panel(d.bought.length ? t('decisions.hire_one') : t('act.hire'), `<div class="cds">${legal.filter((c) => c.agent).map((c) => `<button class="cd" ${choice(c)}><img src="${art.agent(c.agent)}" alt=""><b>${pick(D.agents[c.agent])}</b><small>${trait(c.agent)}</small><em>${Places.price(d.card, c.agent)}${icon('gold', 15)}</em></button>`).join('') || `<p>${t('decisions.cannot_afford')}</p>`}</div>`, legal.filter((c) => !c.agent).map((c) => btn(c.c === 'refresh' ? t('places.new_agents') : t('decisions.enough'), choice(c), 'go')).join('')); },
  propaganda(d, legal) { return panel(t('decisions.win_over'), `<div class="cds">${legal.filter((c) => c.father).map((c) => `<button class="cd fa" ${choice(c)}><img src="${art.father(c.father)}" alt=""><b>${pick(D.fathers[c.father])}</b><small>${Texts.father(c.father, 14)}</small><em>${D.fathers[c.father].bells}${icon('bells', 15)}</em></button>`).join('')}</div>`, legal.filter((c) => !c.father).map((c) => btn(t('decisions.enough'), choice(c), 'go')).join('')); },
  discardHand() { return panel(t('pass'), `<p>${t('decisions.unused_agents')}</p><div class="cds">${P.hand.map((c, i) => `<button class="cd${X.sel.includes(i) ? ' off' : ''}" data-sel="${i}" aria-pressed="${X.sel.includes(i)}"><img src="${art.agent(c)}" alt=""><b>${pick(D.agents[c])}</b><small>${X.sel.includes(i) ? t('decisions.discard') : t('decisions.keep')}</small></button>`).join('')}</div>`, btn(t('pass'), 'data-sel="ok"', 'go')); },
  // Pay and Refuse look alike, so the game leans neither way; Refuse stands out only when the gold is short and it is the one choice.
  tax(d, legal) { const can = legal.some((c) => c.c === 'pay'), set = D.settings.tax, since = Sim.s.log.slice(Sim.s.log.findLastIndex((x) => x.e === 'event' || x.e === 'round') + 1), paid = since.filter((x) => x.e === 'tax'), sent = (x: Entry) => { const r = since[since.indexOf(x) + 1]; return r?.e === 'ref' ? ` ${Places.plus(r.n as number, 'redcoat', 16)}` : ''; }; const king = crown(); return { big: true, html: bigCard('tax', 'art/europe.webp', `${t('decisions.king_demands')} ${D.tax} ${icon('gold', 34)}`, '', `${king.letter}<p>${t('decisions.you_have')} ${P.gold} ${icon('gold', 16)}. ${set.refuseBells ? t('decisions.refusing_gives') : t('decisions.refuse_king')}</p>${king.clues}${paid.length ? `<ul class="who">${paid.map((x) => `<li><span class="pl">${Places.em(x.p!, 22)}<b>${name(x.p!)}</b></span><span>${x.pay ? t('decisions.paid') : `${t('decisions.refused')}${sent(x)}`}</span></li>`).join('')}</ul>` : ''}`, btn(`${t('word.pay')} <small>${Places.plus(-D.tax, 'gold', 17)}${set.payBells ? ` ${Places.plus(set.payBells, 'bells', 17)}` : ''}</small>`, can ? choice({ c: 'pay' }) : 'disabled') + btn(`${t('decisions.refuse')} <small>${Places.plus(set.refuseRef, 'redcoat', 17)}${set.refuseBells ? ` ${Places.plus(set.refuseBells, 'bells', 17)}` : ''}</small>`, choice({ c: 'refuse' }), can ? '' : 'go')) }; },
  // A battle: your banner against theirs, your agents face up, theirs face down (they add theirs unseen), the chance as a range.
  commit(d, legal) {
    const c = D.combat; if (!c) return '';
    const side = d.side as 'a' | 'd', foe = side === 'a' ? c.defender : c.attacker, set = D.settings.combat;
    const mine = c.strength[side === 'a' ? 'attack' : 'defence'], theirs = c.strength[side === 'a' ? 'defence' : 'attack'], picked = X.sel.map((i) => P.hand[i]!);
    // Seen of the other side: its effects and, of an attacker, the agent it played; the agents it adds are not seen.
    // Cards already on my side (the engine counted them), and how many there are with the ones picked now: a Captain counts each.
    const base = side === 'a' ? [c.card, ...c.a] : c.d, n = base.length + picked.length, sum = (l: readonly string[], k: number) => l.reduce((s, x) => s + might(x, c, side, k), 0);
    const played = side === 'd' ? might(c.card, c, 'a', 1 + c.a.length) : 0, known = theirs.parts.filter((p) => !isAgents(p) && p.label !== 'cards').reduce((n, p) => n + p.value, 0) + played;
    const agents = sum([...base, ...picked], n), total = mine.total + picked.length + agents - sum(base, base.length);
    const fp = foe === null ? null : D.players[foe]!, count = (v: string[] | number) => (typeof v === 'number' ? v : v.length);
    const unseen = !fp ? 0 : side === 'a' ? count(fp.hand) + (count(fp.deck) + fp.discard.length > 0 ? 1 : 0) : count(fp.hand) + c.a.length, most = unseen * (1 + strongest());
    const win = (gap: number) => chance(gap, set.successFaces.length, 1, set.diceCap ?? 30);
    const [lo, hi] = side === 'a' ? [win(total - known - most), win(total - known)] : [1 - win(known + most - total), 1 - win(known - total)];
    const myLines = [...lines([...mine.parts.filter((p) => !isAgents(p)), ...(picked.length ? [{ label: 'cards', value: picked.length }] : [])]), ...(agents ? [{ label: t('battle.agents'), value: agents }] : [])];
    const theirLines = [...lines(theirs.parts.filter((p) => !isAgents(p) && p.label !== 'cards')), ...(played ? [{ label: t('battle.agents'), value: played }] : []), ...(unseen ? [{ label: t('battle.agents'), value: `+0–${most}`, hid: true }] : [])];
    const tribe = c.target === 'settlement' ? settlementAt(c.cell)?.tribe : undefined;
    const left = banner(colorOf(me), '', name(me), total, false, myLines);
    const right = banner(foe === null ? '#6b4a2b' : colorOf(foe), foe === null ? `<img class="screst" src="${tribe ? art.tribe(tribe) : ''}" alt="">` : '', foe === null ? (tribe ? pick(D.names.tribes[tribe]) : '') : name(foe), known, unseen > 0, theirLines);
    const mineRow = [...(side === 'a' ? [c.card] : []), ...picked].map((k) => card(k, { w: 62, power: might(k, c, side, n) })).join('');
    const theirRow = (side === 'd' ? card(c.card, { w: 62, power: played }) : '') + Array.from({ length: Math.min(unseen, 6) }, () => back(foe, 50)).join('');
    const hand = P.hand.map((h, i) => (legal.some((q) => q.card === h) ? card(h, { button: true, power: might(h, c, side, X.sel.includes(i) ? n : n + 1), cls: X.sel.includes(i) ? ' sel' : '', attrs: `data-sel="${i}" aria-pressed="${X.sel.includes(i)}"` }) : '')).join('');
    const center = `${odds(lo, hi, t(side === 'a' ? 'battle.to_win' : 'war.to_hold'))}${btn(side === 'a' ? t('decisions.attack') : t('decisions.defend'), 'data-sel="ok"', 'go')}${legal.some((q) => q.c === 'top') ? btn(t('decisions.add_top'), 'data-sel="top"') : ''}${cancelable() ? btn(t('word.cancel'), 'data-undo') : ''}`;
    return { big: true, html: stage(fight(c.target, c.cell, c.defender), left, mineRow, center, right, theirRow, hand) };
  },
  // W-7, the front lines: a lane for each colony, the attackers above and the defenders below; pick a card, then a lane.
  deploy(d, legal) {
    const w = D.war!, cards = [...new Set(legal.filter((c) => c.c === 'place').map((c) => c.card as string))], card0 = cards.includes(X.deploy ?? '') ? X.deploy! : cards[0];
    const have = (k: string) => w.hand.filter((c) => c === k).length, place = (i: number) => legal.find((c) => c.c === 'place' && c.card === card0 && c.siege === i);
    const hand = cards.map((k) => card(k, { button: true, power: D.agents[k] ? warPower(k) : 0, per: perCard(k), n: have(k), cls: k === card0 ? ' sel' : '', attrs: `data-deploy="${k}" aria-pressed="${k === card0}"` })).join('');
    // Once the colony is chosen, the rest of the hand can go there at once rather than card by card.
    const bts = d.siege !== undefined ? btn(t('war.place_all'), 'data-place-all') + btn(t('decisions.done_placing'), choice({ c: 'done' }), 'go') : btn(t('decisions.pass_war'), choice({ c: 'pass' }));
    // The King's tactic changes this war: it is told under the colonies, where the cards go.
    const tac = `<p class="stac">${icon('king', 16)}<b>${pick(D.names.tactics[w.tactic])}.</b> ${Texts.tactic(w.tactic)}</p>`;
    // One colony a turn (W-7): said before it is chosen, and which one it is after.
    const at = d.siege === undefined ? null : w.sieges[d.siege as number], hint = at ? t('war.place_here', { x: colonyName(at) }) : t('war.place_pick');
    return { big: true, html: `<div class="siege front"><h2>${t('war.front')}</h2><p class="mfhint">${hint}</p>${diceRule()}${frontLines(w.sieges, (i) => { const c = place(i); return c ? choice(c) : null; }, false)}${tac}<div class="sfoot"><div class="shand">${hand}</div><div class="bts">${bts}</div></div></div>` };
  },
  militia(d, legal) { return muster('militia', legal); },
  mercenaries(d, legal) { return muster('mercenaries', legal); },
  betray(d, legal) { return panel(pick(ASK.betray), `<div class="sgs">${legal.filter((c) => c.c === 'betray').map((c) => siege(c.siege, choice(c), true)).join('')}</div>`, btn(pick(WORD.skip), choice({ c: 'skip' }))); },
  startCell() { return { bar: true, html: `<span class="ttl">${pick(ASK.startCell)}</span>` }; },
};
/** A besieged colony as a small battle: whose it is, the King's soldiers there, the colony's strength against theirs, and its chance to hold (or, for the loyalist, to fall). */
function siege(i: number, act: string, fall = false) {
  const x = D.war?.sieges[i]; if (!x) return '';
  const a = x.attack.total, d = x.defence.total, share = a + d ? (d / (a + d)) * 100 : 50;
  return `<button class="sg" ${act || 'disabled'} style="--pc:${D.players[x.owner]!.color}"><span class="sgn"><b>${name(x.owner)}</b><small>${colonyName(x)}</small>${cards(x)}</span>${men(x.cubes, 10)}<span class="sgv"><span class="nums"><b>${d}</b><i>${a}</i></span><span class="wtug"><i style="width:${share.toFixed(1)}%"></i><i></i></span><small>${fall ? t('decisions.chance_to_fall') : t('odds')} ${((fall ? 1 - holdOdds(x, x.counter ? '' : D.war!.tactic) : holdOdds(x, x.counter ? '' : D.war!.tactic)) * 100).toFixed(0)}%</small></span></button>`;
}
/** How many cards lie face down on a colony, defending and attacking: everyone sees the counts, not the cards (DD-123). */
function cards(x: NonNullable<typeof D.war>['sieges'][number]) {
  const all = Object.entries(x.stacks), d = all.filter(([q]) => Number(q) === x.owner).reduce((n, [, c]) => n + c.length, 0), a = all.filter(([q]) => Number(q) !== x.owner).reduce((n, [, c]) => n + c.length, 0);
  return d || a ? `<small>${t('decisions.cards_on', { d, a })}</small>` : '';
}
/** How the war's dice work, said where the cards are placed: one die for each point the attack has over the defence, and the faces that take a colony. */
function diceRule() {
  const f = warFaces(), faces = f.length > 1 ? `${f.slice(0, -1).join(', ')}${t('input.or')}${f[f.length - 1]}` : String(f[0] ?? '');
  return `<p class="mfhint">${t('war.dice_rule', { power: icon('power', 14), faces })}</p>`;
}
/** War cards, which no agent can be swapped for. */
const WAR = ['brave', 'militia', 'mercenary'];
/** A stepper's minus or plus, drawn so that it sits in the middle of its round button whatever the font. */
const SIGN = (d: string) => `<svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="${d}" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>`;
/** The muster (W-6): militia for bells, then mercenaries for gold, each chosen with a stepper and taken with one button; your war army as it will be; what the others raised, in the open. */
function muster(kind: 'militia' | 'mercenaries', legal: Opt[]): Shown {
  const w = D.war!, most = Math.max(0, ...legal.map((c) => c.n as number)), n = (X.muster = Math.min(most, Math.max(0, X.muster)));
  const pick0 = legal.find((c) => c.n === n), gold = D.settings.war.mercenaryGold, count = (k: string, l: readonly string[]) => l.filter((c) => c === k).length;
  // A militia takes the place of an agent without 🗡️, the first of them in the hand, as the engine does.
  const civil = w.hand.filter((k) => !WAR.includes(k) && !D.agents[k]!.mods.some((m) => m.mod === 'combat')), out = kind === 'militia' ? civil.slice(0, n) : [];
  const after = w.hand.slice();
  for (const o of out) after.splice(after.indexOf(o), 1);
  after.push(...Array<string>(n).fill(kind === 'militia' ? 'militia' : 'mercenary'));
  const power = (l: readonly string[]) => l.reduce((m, k) => m + warPower(k), 0);
  const offer = (k: 'militia' | 'mercenaries') => {
    const on = k === kind, done = kind === 'mercenaries' && k === 'militia', card0 = k === 'militia' ? 'militia' : 'mercenary';
    const cost = k === 'militia' ? `${pick0?.bells ? `−${pick0.bells}` : '0'}${icon('bells', 16)}` : `${n ? `−${n * gold}` : '0'}${icon('gold', 16)}`;
    const step = on ? `<div class="mstep"><button data-muster="-1" ${n <= 0 ? 'disabled' : ''} aria-label="−">${SIGN('M2 7h10')}</button><b>${n}</b><button data-muster="1" ${n >= most ? 'disabled' : ''} aria-label="+">${SIGN('M2 7h10M7 2v10')}</button><span class="mcost">${cost}</span></div>${btn(n ? t(k === 'militia' ? 'war.call_n' : 'war.hire_n', { n }) : t(k === 'militia' ? 'war.no_militia' : 'war.no_mercenaries'), pick0 ? choice(pick0) : 'disabled', 'go')}` : '';
    const got = done ? count('militia', w.gained[me] ?? []) : 0;
    return `<section class="moffer${on ? ' on' : ''}">${card(card0, { w: 84, power: 1 })}<div><h3>${t(k === 'militia' ? 'decisions.call_militia' : 'decisions.hire_mercenaries')}<small class="shave">${k === 'militia' ? `${P.bells}${icon('bells', 15)}` : `${P.gold}${icon('gold', 15)}`}</small></h3>`
      + `<p>${t(k === 'militia' ? 'war.militia_rule' : 'war.mercenary_rule', { gold: `${gold} ${icon('gold', 14)}`, bells: icon('bells', 14), power: icon('power', 14) })}</p>${step}${done ? `<p class="mgot">${got ? `+${got} ${pick(D.agents.militia!)}` : t('war.no_militia')}</p>` : ''}</div></section>`;
  };
  // Your army: each kind once with how many, the agents a militia replaces struck out, the new cards lit.
  const kinds = [...new Set([...w.hand, ...after])];
  const army = kinds.map((k) => { const was = count(k, w.hand), now = count(k, after); return (now ? card(k, { w: 66, power: warPower(k), per: perCard(k), n: now, cls: now > was ? ' new' : '' }) : '') + (was > now ? card(k, { w: 66, power: warPower(k), per: perCard(k), n: was - now, cls: ' out' }) : ''); }).join('');
  const others = D.players.map((_, p) => p).filter((p) => p !== me && (w.gained[p] ?? []).length).map((p) => `<div class="sother">${Places.em(p, 26)}${[...new Set(w.gained[p]!)].map((k) => card(k, { w: 40, n: count(k, w.gained[p]!) })).join('')}</div>`).join('');
  return { big: true, html: `<div class="siege muster"><h2>${t('war.muster')}</h2><div class="mgrid"><div class="moffers">${w.loyalist === me ? '' : offer('militia')}${offer('mercenaries')}</div>`
    + `<aside class="marmy"><h3>${t('war.your_army')}<span class="sbn">${power(after)}${icon('power', 22)}</span>${power(after) > power(w.hand) ? `<em>+${power(after) - power(w.hand)}</em>` : ''}</h3><div class="mcards">${army}</div></aside></div>${others ? `<div class="sothers"><small>${t('war.others_raised')}</small>${others}</div>` : ''}`
    // The front lines, seen before buying: which colonies the King strikes and how hard, and which can be taken (the loyalist's); cards are placed there next.
    + `<div class="mfront"><h3>${t('war.front')}</h3><p class="mfhint">${t(w.loyalist === null || w.loyalist === me ? 'war.front_next' : 'war.front_next_loyalist', { power: icon('power', 14) })}</p>${diceRule()}${frontLines(w.sieges, () => null, false)}</div></div>` };
}
/* ---- showing ---- */
/** Where the war's screens were scrolled, and on which kind of decision: kept while the bots take their turns. */
let keptScroll = { kind: '', top: 0, step: 0 };
export function paintStep() {
  const el = $('step'), d: Pending | null = D.pending, key = d ? `${d.kind}${Sim.s.log.length}${P.hand.length}` : '';
  if (key !== X.key) { X.key = key; X.sel = []; if (d?.kind !== 'cargo') X.cargo = null; if (d?.kind !== 'trade') X.sell = null; if (d?.kind !== 'deploy') X.deploy = null; X.muster = 0; }
  let html = '', isBar = false, big = false;
  if (Sim.busy || S.war >= 0) html = '';
  else if (X.reports.length) { big = !!X.reports[0].big; html = big ? X.reports[0].html : X.reports[0].html.replace('<div class="bts">', `<div class="bts">${btn('OK', 'data-ok', 'go')}`); }
  else if (Sim.mine() && d && d.kind !== 'turn') { const l = Sim.legal(), v = V[d.kind] ? V[d.kind](d, l) : generic(d, l); if (typeof v === 'string') html = v; else if ('bar' in v) { html = v.html; isBar = true; } else { html = v.html; big = true; } }
  el.className = `step${html ? ' on' : ''}${isBar ? ' bar' : ''}${big ? ' evt' : ''}`; document.body.classList.toggle('shaded', big);
  // Drawn again after each card placed (and between the others' turns), the front lines open where they were scrolled, not at the top.
  const box = () => el.querySelector<HTMLElement>('.siege');
  // A report shown between them (its own box) is not a decision: it neither keeps nor takes the place.
  if (box() && el.dataset.k) keptScroll = { kind: el.dataset.k, top: box()!.scrollTop, step: el.scrollTop };
  if (el.dataset.h !== html) { el.innerHTML = html; el.dataset.h = html; const b = box(); if (b && !X.reports.length && d?.kind === keptScroll.kind) { b.scrollTop = keptScroll.top; el.scrollTop = keptScroll.step; } }
  el.dataset.k = X.reports.length ? '' : d?.kind ?? '';
  document.body.classList.toggle('step-on', !!html); document.body.classList.toggle('moving', isBar);
}
/** The cards picked in a panel, sorted. */
export function pickedCards(): string[] { return X.sel.map((i) => P.hand[i]).sort(); }
