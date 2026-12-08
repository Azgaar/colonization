/* Off the map: every choice behind the doors while an agent is lifted. */
import { $, ACT, art, cap, colonyAt, colonyName, D, lang, msg, P, pick, settlementAt, t, tokenAt } from '../data.ts';
import { icon } from '../icons.ts';
import { Places, type Spaces } from '../places.ts';
import { S, U } from '../state.ts';
import { Texts, trait, work } from '../texts.ts';
/** A Father's lines from history: the rules keep them in Russian, the English comes from the locale (as on the cards). */
export const lore = (f: string) => (D.flavor.father[f] ? (lang() === 'ru' ? D.flavor.father[f] : t(`flavor.father.${f}`)) : '');
export const fatherCard = (f: string, more = '', vp = '') => `<div class="mini" title="${lore(f)}"><img src="${art.father(f)}" alt=""><span><b>${pick(D.fathers[f])}</b><small>${Texts.father(f, 14)}${vp && ` ${vp}`}</small></span>${more}</div>`;
/* ---- all the choices off the map while an agent is lifted: one panel on the left, the map keeps the rest ---- */
// A row is one line: picture, name, what it gives or costs. What it does, and why it can't, wait in its tip (shown beside the panel on hover).
const tipBox = () => { let b = document.getElementById('ftip'); if (!b) { b = document.createElement('div'); b.id = 'ftip'; b.className = 'ftip'; b.hidden = true; document.body.append(b); } return b; };
/** Shows the tip of a row hovered in the panel, beside the panel at the row's height; anything else hides it. Clicked (`nudge`), its reason it can't be played shakes. */
export function fanTip(el: Element | null, nudge = false) {
  const b = tipBox(), x = el?.closest('.fan .tl')?.querySelector('.tip');
  if (!x) { b.hidden = true; return; }
  b.innerHTML = x.innerHTML; b.hidden = false; b.classList.remove('nudge'); if (nudge) { void b.offsetWidth; b.classList.add('nudge'); }
  const r = el!.closest('.tl')!.getBoundingClientRect(), f = $('fw').getBoundingClientRect();
  b.style.left = `${f.right + 8}px`; b.style.top = `${Math.max(8, Math.min(innerHeight - b.offsetHeight - 8, r.top + r.height / 2 - b.offsetHeight / 2))}px`;
}
/** The agent the panel was last drawn for: a tip is drawn again only for the same agent, not left over from one put down. */
let drawnFor: string | null = null;
export function fans(sp: Spaces) {
  if (!S.card || S.view !== 'map') { $('fw').innerHTML = ''; tipBox().hidden = true; drawnFor = null; return; }
  const ok = (id: string) => !!sp[id]?.options?.length, id = (x: string) => x.split(':')[1];
  // A row that can't be played shows nothing on its right: what it costs and why it can't wait in its tip.
  const tip = (x: string, name: string, desc = '', no = sp[x]?.why ?? '', price = '') => { const why = ok(x) ? '' : no; return `<i class="tip" hidden><b>${name}</b>${desc ? `<span>${desc}</span>` : ''}${price && !ok(x) ? `<span>${t('fans.cost', { x: price })}</span>` : ''}${why ? `<span class="no">${why}</span>` : ''}</i>`; };
  // A row's name is short, its main word first, so a name cut to the column still reads; the tip gives it in full (`full`).
  const tl = (x: string, pic: string, name: string, right = '', desc = '', cls = '', no?: string, price = '', full = name) => `<button type="button" class="tl${cls}" data-space="${x}">${pic}<span><b>${name}</b></span><span class="rs">${price ? (ok(x) ? price : '') : right}</span>${tip(x, full, desc, no, price)}</button>`;
  const cost = (n: number | undefined, i: string) => `<em class="pr">${n ?? 0}${icon(i, 14)}</em>`;
  const ico = (i: string) => `<span class="rot">${icon(i, 20)}</span>`, img = (src: string, cls = '') => `<img${cls ? ` class="${cls}"` : ''} src="${src}" alt="">`;
  const sec = (title: string, rows: string, cls = '', more = '') => (rows ? `<h4>${title}${more}</h4><div class="tls${cls ? ` ${cls}` : ''}">${rows}</div>` : '');
  // A row shows what it gives or costs, never what it lacks: why it can't waits in its tip.
  const right = (x: string) => (ok(x) ? Places.label(sp[x]) : '');
  // The colony, in Tokens, says in its tip why it can't be founded (the limit reached too).
  const full = Places.homes().length >= D.settings.colony.max, whyNot = full ? t('fans.colony_limit', { max: D.settings.colony.max }) : sp.found?.why || '';
  const found = tl('found', '<span class="rot">⚑</span>', t('colony'), sp.found?.options ? Places.effect(sp.found.options[0]).join(' ') : '', sp.found?.options ? t('fans.infantry_stands') : Places.homes().length ? '' : t('fans.land_infantry'), ' fd', whyNot, '', pick(ACT.found));
  // On an upright phone the panel folds to a tab over the hand (FR-U-22).
  const fold = `<button class="fold" data-fold="w" aria-expanded="${U.fold === 'w'}">${t('fans.actions')}</button>`; $('fw').classList.toggle('open', U.fold === 'w');
  // Moving: pick the ship or the pawn (here or on the map) to see its ways; picked, a click on it on the map starts its move where it stands.
  const mover = (k: 'ship' | 'infantry') => { const x = `mv:${k}`, name = t(k === 'ship' ? 'fans.ship' : 'fans.pawn'), on = S.actor === k; const noSite = on && (k === 'infantry' || P.inf === 'ship') && !full && Object.values(sp).some((s) => s.foot) && !Object.values(sp).some((s) => s.site); return tl(x, ico(k === 'ship' ? 'ship' : 'pawn'), name, ok(x) ? `${Places.points(S.card!)}${icon('move', 15)}` : '', on ? `${t('fans.picked')}${noSite ? `; ${t('decisions.no_site')}` : ''}` : '', on ? ' picked' : ''); };
  // Tokens: everything the ship and the pawn can do: move, be repaired, deal with a settlement, attack.
  const target = (k: string) => { const o = sp[k].options![0], c = sp[k].cell!, v = settlementAt(c), col = colonyAt(c), tok = tokenAt(c); return v ? pick(D.names.tribes[v.tribe]) : col ? colonyName(col) : tok ? Places.plain(tok.p) : o.a; };
  const deal = Object.keys(sp).filter((k) => k.startsWith('tk:')).map((k) => { const o = sp[k].options![0], v = settlementAt(sp[k].cell!); return tl(k, v ? img(art.tribe(v.tribe)) : ico('power'), `${pick(ACT[o.a] || [o.a, o.a])}: ${target(k)}`, o.a === 'attack' ? '' : Places.label(sp[k])); }).join('');
  // Selling in Europe is the ship's: its hold is sold, all of it or some (a quick menu); the row says what it all is worth.
  const sell = tl('eu:sell', img('art/crate.webp'), t('fans.sell_cargo'), ok('eu:sell') ? `<em class="pr">+${Places.worth(S.card)}${icon('gold', 14)}</em>` : '', t('fans.sell_cargo_sub'));
  const repair = P.damage ? tl('eu:yard', img(art.building('shipyard')), pick(ACT.repair)) : '';
  // The rows always there come first, in the same places, so that a row that comes and goes (Explore) never moves another.
  const moves = sec(t('fans.tokens'), mover('ship') + mover('infantry') + found + sell + (sp['mv:cargo'] ? tl('mv:cargo', img('art/crate.webp'), t('fans.load'), '', t('fans.load_sub', { n: D.settings.move.cargo, move: icon('move', 14) })) : '') + (sp['mv:embark'] ? tl('mv:embark', ico('pawn'), t('fans.aboard'), '', t('fans.embark_sub'), '', undefined, '', t('decisions.take_infantry')) : '') +(sp['mv:explore'] ? tl('mv:explore', ico('explore'), t('board.explore'), '', t('fans.start_here')) : '') + repair + deal, 'c2');
  // Gathering is work on the land: each good the agent can take, once, from the cell that gives the most of it, named by that cell's terrain.
  const goods = Object.keys(sp).filter((k) => k.startsWith('gather:')).map((k) => { const o = sp[k].options![0], tr = D.terrain[o.cell], name = tr ? cap(pick(D.names.terrain[tr])) : cap(t(`icon.${Places.ico(o.icon)}`)); return tl(k, ico(tr ?? Places.ico(o.icon)), name, Places.label(sp[k]), pick(ACT.produce)); }).join('');
  // A cell a piece stands on: off, named by its terrain, its tip says whose piece it is.
  const taken = Object.keys(sp).filter((k) => k.startsWith('taken:')).map((k) => { const tr = D.terrain[+id(k)]; return tr ? tl(k, ico(tr), cap(pick(D.names.terrain[tr])), '', pick(ACT.produce)) : ''; }).join('');
  // Buildings keep their order whatever the agent, so a row is found where it was last time; one that can't be played is dimmed, not moved.
  const lots = P.buildings.filter((b) => D.buildings[b].work).map((b) => `lot:${b}`), plans = Object.keys(D.buildings).filter((b) => !P.buildings.includes(b)).map((b) => `build:${b}`);
  const bld = (x: string, r: string) => tl(x, img(art.building(id(x))), cap(pick(D.buildings[id(x)])), r, work(id(x)));
  const work_ = goods + taken + lots.map((x) => bld(x, right(x))).join('') + (sp.smuggle ? tl('smuggle', ico('gold'), pick(ACT.smuggle || msg('act.smuggle'))) : '');
  const build = plans.map((x) => tl(x, img(art.building(id(x))), cap(pick(D.buildings[id(x)])), '', work(id(x)), '', undefined, cost(sp[x].cost, 'timber'))).join('');
  // Europe: always listed, so every choice is seen; without the ship there the rows are off and their tips say why.
  const hire = D.pier.map(([x, n]) => tl(`pier:${x}`, img(art.agent(x), 'por'), `${pick(D.agents[x])}${n > 1 ? ` <small>${t('fans.pile', { n })}</small>` : ''}`, '', trait(x), '', undefined, cost(sp[`pier:${x}`].cost, 'gold'))).join('') + tl('pier:new', '<span class="rot">↻</span>', t('fans.new_agents'), '', t('fans.new_agents_sub'));
  const salon = D.salon.map((f) => tl(`salon:${f}`, img(art.father(f), 'por'), pick(D.fathers[f]), '', `${Texts.father(f, 13)}${lore(f) ? `<em class="lore">${lore(f)}</em>` : ''}`, '', undefined, cost(D.fathers[f].bells, 'bells'))).join('');
  // Last, Agents: hired at the pier (above), one drawn from the deck for food, or recruited for crosses (anywhere).
  const agents = tl('deck', ico('cards'), pick(ACT.supply), '', t('fans.draw_1'), '', undefined, Places.plus(-1, 'food', 15))
    + (D.settings.crosses.recruitAction ? tl('eu:recruit', ico('crosses'), t('act.recruit'), '', t('scenes.spend_crosses'), '', undefined, `<em class="pr">${D.recruit}+${icon('crosses', 14)}</em>`) : '');
  // What every building and every Father gives at the end is the same, so it is said once, by the heading. Fathers' names are long: one to a line, in full.
  const each = (n: number) => (n ? ` ${Places.gain(n)}` : '');
  $('fw').innerHTML = fold + moves + sec(t('fans.work'), work_, 'c2') + sec(t('fans.build'), build, 'c2', each(D.settings.score.building))
    + sec(t('fathers'), salon, '', each(D.settings.score.father)) + sec(t('fans.agents'), hire + agents, 'c2');
  fanTip(S.over && drawnFor === S.card ? document.querySelector(`.fan [data-space="${S.over}"]`) : null);
  drawnFor = S.card;
}
