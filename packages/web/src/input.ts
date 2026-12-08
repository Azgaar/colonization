/* Lifting, hovering and dropping agents; clicks and keys. */
import { clearNews } from './ui/reports.ts';
import { art, at, CELL, colonyAt, D, me, P, pick, RES, settlementAt, t } from './data.ts';
import { act, cargo, commit, focus, go, read, settle } from './flow.ts';
import { Board, PICK } from './map/board.ts';
import { paint } from './paint.ts';
import { Places } from './places.ts';
import { Sim, type Opt } from './sim.ts';
import { keepSound, Sound } from './sound.ts';
import { keepOptions, Options } from './options.ts';
import { pickedAt, S, U, X } from './state.ts';
import { cancelable, deciding, paintStep, pickedCards } from './ui/decisions.ts';
import { fanTip } from './ui/fans.ts';
import { setTutorial } from './ui/tutorial.ts';
import { reveal, showFront } from './ui/war.ts';
/* ---- lifting, hovering, dropping ---- */
/** An agent pressed in the hand; `on` once it is dragged. */
let press: { card: string; slot: number; x: number; y: number; on: boolean } | null = null, ghost: HTMLElement | null = null;
const find = (x: number, y: number): string | null => { for (const e of document.elementsFromPoint(x, y)) { const s = e.closest<HTMLElement>('[data-space]'); if (s) return s.dataset.space!; if (e.closest('.map-stage')) { const c = Board.stage.cell(x, y); return c === null ? null : `cell:${c}`; } if (e.closest('[data-solid]')) return null; } return null; };
export const bub = () => { let b = document.querySelector<HTMLElement>('.kb'); if (!b) { b = document.createElement('div'); b.className = 'kb'; document.body.append(b); } return b; };
function hover(x: number, y: number) {
  // Choosing a cell (where the ship starts): the pointer near one lights the cell a click there would take.
  let id = find(x, y);
  if (PICK.has(Sim.kind() ?? '') && !S.card) { const o = pickAt(x, y); id = o ? `cell:${o.cell}` : null; }
  if (id !== S.over) { document.querySelectorAll('.over').forEach((e) => e.classList.remove('over')); S.over = id; if (id && !id.startsWith('cell:')) document.querySelector(`[data-space="${id}"]`)?.classList.add('over'); fanTip(id ? document.querySelector(`.fan [data-space="${id}"]`) : null); Board.draw(); }
  const b = bub(), s = id && S.card ? Places.spaces(S.card)[id] : null, show = () => { b.hidden = false; b.style.left = `${Math.min(innerWidth - 120, Math.max(120, x))}px`; b.style.top = `${Math.max(b.offsetHeight + 6, y - 46)}px`; };
  // In a move, the bubble says what the cell would do and the points it costs of those left.
  const tip = id?.startsWith('cell:') && !S.card && Sim.kind() === 'move' && !Sim.busy && !X.reports.length ? Board.tip(+id.slice(5)) : null;
  // A plain move with an agent in hand says nothing by the pointer: its points are on the cell.
  const plain = s?.options?.length === 1 && !!s.options[0].path?.length && !(s.options[0].foot && s.options[0].a === 'moveShip') && !s.site;
  if (id?.startsWith('cell:') && s?.options?.length && !plain) { const o = s.options, v = settlementAt(+id.slice(5)); b.classList.toggle('ch', !!v); const say = (o.length === 1 ? `<b>${Places.verb(o[0])}</b> ${Places.effect(o[0]).join(' ')}` : `<b>${[...new Set(o.map(Places.verb))].join(t('input.or'))}</b>`) + (s.site ? `<small class="st">⚑ ${t('input.colony_founded')}</small>${Board.siteYields(+id.slice(5))}` : ''); b.innerHTML = (v ? `<img src="${art.tribe(v.tribe)}" alt=""><i>${pick(D.names.tribes[v.tribe])}</i><span>${say}</span>` : say); show(); }
  else if (tip) { b.classList.remove('ch'); b.innerHTML = tip; show(); } else b.hidden = true;
}
function drop(x: number, y: number) {
  const id = find(x, y), s = id ? Places.spaces(S.card)[id] : null;
  bub().hidden = true;
  if (!id || !s?.options?.length) return false;
  if (s.options.length === 1) { choose(s.options[0], s.cell === undefined ? id : `cell:${s.cell}`); return true; }
  S.pickAt = { x, y, id }; picker(); return true;
}
/** A choice on the map or in a panel. Picking the ship or the pawn only marks it, to show its ways (a second pick puts it down): the agent is played when it moves. */
function choose(o: Opt, space: string) {
  if (o.c !== 'actor') { void commit(o, space); return; }
  S.actor = S.actor === o.actor ? null : (o.actor as 'ship' | 'infantry'); S.pickAt = S.over = null; bub().hidden = true; paint(); bring();
}
/** The piece picked comes into view, out from under the list of actions and the hand, so the cells it can reach are seen. */
function bring() { const c = S.actor === 'ship' ? P.ship : S.actor === 'infantry' ? P.inf : null; if (typeof c === 'number' && c >= 0) Board.show(c); }
export function picker() {
  let p = document.querySelector<HTMLElement>('.kp'); if (!p) { p = document.createElement('div'); p.className = 'kp'; p.dataset.solid = ''; document.body.append(p); }
  const at = S.pickAt, s = at && S.card ? Places.spaces(S.card)[at.id] : null; if (!at || !s?.options?.length) { p.hidden = true; S.pickAt = null; return; }
  p.innerHTML = s.options.map((o, i) => { const f = Places.face(o); return `<button class="${f ? 'im' : ''}" data-opt="${i}">${f ? `<img src="${f}" alt="">` : ''}<b>${Places.verb(o)}</b><span>${Places.effect(o).join(' ')}</span></button>`; }).join('');
  p.hidden = false; const r = p.getBoundingClientRect(); p.style.left = `${Math.max(12, Math.min(innerWidth - r.width - 12, at.x - r.width / 2))}px`; p.style.top = `${Math.max(12, Math.min(innerHeight - r.height - 12, at.y - r.height - 22))}px`;
}
const put = () => { ghost?.remove(); ghost = null; S.drag = null; };
addEventListener('pointerdown', (e: PointerEvent) => { const a = (e.target as Element).closest<HTMLElement>('[data-agent]'); if (a && e.button === 0 && Sim.kind() === 'turn' && !Sim.busy && !X.reports.length) { press = { card: a.dataset.agent!, slot: +a.dataset.i!, x: e.clientX, y: e.clientY, on: false }; e.preventDefault(); } });
addEventListener('pointermove', (e: PointerEvent) => {
  if (press) {
    if (!press.on && Math.hypot(e.clientX - press.x, e.clientY - press.y) > 7) { press.on = true; S.card = S.drag = press.card; S.slot = press.slot; S.pickAt = null; S.look = null; paint(); ghost = document.createElement('div'); ghost.className = 'ghost'; ghost.innerHTML = `<img src="${art.agent(press.card)}" alt="">`; document.body.append(ghost); }
    if (press.on && ghost) { ghost.style.left = `${e.clientX}px`; ghost.style.top = `${e.clientY}px`; hover(e.clientX, e.clientY); }
  } else if ((S.card || Sim.kind() === 'move' || PICK.has(Sim.kind() ?? '')) && !S.pickAt) hover(e.clientX, e.clientY);
  // The cell under the pointer shows the plates of what stands there.
  const c = e.target instanceof Element && e.target.closest('.map-stage') ? Board.stage.cell(e.clientX, e.clientY) : null;
  if (c !== S.hov) { S.hov = c; Board.draw(); }
  // The clicked cell's note closes soon after the pointer leaves the cell and the note: long enough to cross the gap between them.
  const stay = S.look === null || c === S.look || (e.target instanceof Element && !!e.target.closest('#look'));
  if (stay) { clearTimeout(lookT); lookT = undefined; } else if (lookT === undefined) { const was = S.look; lookT = setTimeout(() => { lookT = undefined; if (S.look === was) { S.look = null; paint(); } }, 400); }
});
let lookT: ReturnType<typeof setTimeout> | undefined;
addEventListener('pointerup', (e: PointerEvent) => {
  const p = press; press = null; if (!p) return;
  if (p.on) { put(); if (!drop(e.clientX, e.clientY)) S.card = null; S.over = null; if (!Sim.busy) paint(); }
  else { const same = pickedAt(P.hand) === p.slot; S.card = same ? null : p.card; S.slot = same ? null : p.slot; S.pickAt = null; S.look = null; bub().hidden = true; paint(); }
});
/* ---- touch ---- */
/** Whether the last press was a finger: a tap on the map then shows first what a second tap would do. */
let touch = false;
addEventListener('pointerdown', (e: PointerEvent) => { touch = e.pointerType === 'touch'; }, true);
/** A first tap on a cell that only shows what a second tap there would do. */
const preview = (id: string, x: number, y: number) => { if (!touch || S.over === id) return false; hover(x, y); return S.over === id; };
// A long press shows what the pointer's tooltip would; the tap it ends in does nothing.
let held: ReturnType<typeof setTimeout> | undefined, heldAt: [number, number] | null = null, swallow = false;
const tipBox = () => { let b = document.querySelector<HTMLElement>('.tap-tip'); if (!b) { b = document.createElement('div'); b.className = 'tap-tip'; b.hidden = true; document.body.append(b); } return b; };
addEventListener('pointerdown', (e: PointerEvent) => {
  tipBox().hidden = true; clearTimeout(held); heldAt = null; const el = (e.target as Element).closest<HTMLElement>('[title]');
  if (e.pointerType !== 'touch' || !el?.title) return;
  heldAt = [e.clientX, e.clientY];
  held = setTimeout(() => { const b = tipBox(), r = el.getBoundingClientRect(); swallow = true; b.textContent = el.title; b.hidden = false; const below = r.top < 90; b.classList.toggle('below', below); b.style.left = `${Math.min(innerWidth - 12, Math.max(12, r.left + r.width / 2))}px`; b.style.top = `${below ? r.bottom + 8 : r.top - 8}px`; }, 450);
}, true);
addEventListener('pointermove', (e: PointerEvent) => { if (heldAt && Math.hypot(e.clientX - heldAt[0], e.clientY - heldAt[1]) > 10) { clearTimeout(held); heldAt = null; } }, true);
addEventListener('pointerup', () => { clearTimeout(held); heldAt = null; }, true);
addEventListener('click', (e) => { if (swallow) { swallow = false; e.stopImmediatePropagation(); e.preventDefault(); } }, true);
addEventListener('contextmenu', (e) => { if (touch) e.preventDefault(); });
// Safari on iOS zooms the page on a pinch whatever the viewport says: the map's own pinch runs on pointer events, so the page's is turned off.
addEventListener('gesturestart', (e) => e.preventDefault());
// The phone's Back is the Esc of a screen without keys. A step of history stands in front of the game for it, put back after each use; from the title's first page it leaves.
let armed = false;
const arm = () => { if (!armed) { armed = true; history.pushState({ back: 1 }, ''); } };
addEventListener('pointerdown', arm, true);
addEventListener('popstate', () => { armed = false; if (U.title === 'main') { history.back(); return; } document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); arm(); });
/** The nearest cell the engine takes, within a cell and a half, for a click or tap that missed the narrow ones (the edge of the map at the start). */
function nearest(x: number, y: number) {
  let best: { o: ReturnType<typeof Sim.legal>[number]; d: number } | null = null;
  for (const o of Sim.legal()) { if (typeof o.cell !== 'number') continue; const [a, b] = at(o.cell), [px, py, k] = Board.stage.point(a + CELL / 2, b + CELL / 2), d = Math.hypot(px - x, py - y); if (d < Math.max(28, k * CELL * 1.6) && (!best || d < best.d)) best = { o, d }; }
  return best?.o;
}
/** Choosing a cell: what a click at this point takes, which the pointer lights first. The cell under it or the nearest the engine takes, also through the bars over the map's edge (the date, the purse);
 * nothing over a box or a control, which take the click themselves. */
const OWN = '[data-solid],.toasts,button,a,input,select';
function pickAt(x: number, y: number) {
  if (document.elementFromPoint(x, y)?.closest(OWN)) return undefined;
  const c = Board.stage.cell(x, y);
  return Sim.legal().find((o) => c !== null && o.cell === c) ?? nearest(x, y);
}
/* ---- clicks ---- */
/** The ship cannot stand on land: a click on your own colony sails it to the colony's water it reaches with the most points left, unless it is there already (then the click picks the pawn). */
function dock(m: ReturnType<typeof Board.moving>, c: number) {
  if (m.actor !== 'ship' || colonyAt(c)?.owner !== me) return undefined;
  const near = Sim.s.map.neighbours[c];
  if (near.includes(P.ship)) return undefined;
  return near.map((x) => m.ways.get(x)).filter((w) => w && !w.foot).sort((a, b) => b!.left - a!.left || a!.path.length - b!.path.length)[0];
}
/** Picks the piece to move: only a choice on the screen until it moves. */
function pickActor(k: 'ship' | 'infantry') { S.actor = k; S.over = null; bub().hidden = true; paint(); bring(); }
export function onCell(c: number | null, x: number, y: number) {
  if (Sim.busy || S.card) return;
  const k = Sim.kind(), picking = k === 'startCell' || k === 'freeColony' || k === 'colonyWater' || k === 'refuge';
  if (c === null) { const o = picking ? nearest(x, y) : undefined; if (o) act(o); return; }
  if (k === 'move' && !X.reports.length) { const m = Board.moving(), w = m.ways.get(c) ?? dock(m, c); if ((w || (m.frags.includes(D.frag[c]) && !D.open[c])) && preview(`cell:${c}`, x, y)) return; S.over = null; bub().hidden = true;
    // The piece picked takes over the points only now, as it moves: until then the choice is free.
    const take = () => { if (m.actor !== m.move.token) Sim.apply({ c: 'switch' }); S.actor = null; };
    if (m.frags.includes(D.frag[c]) && !D.open[c]) { take(); act({ c: 'explore', frag: D.frag[c] }); return; } if (w) { take(); go(w.path); return; }
    // A click on the other piece picks it.
    const other = m.actor === 'ship' ? 'infantry' : 'ship'; if ((other === 'ship' ? P.ship : P.inf) === c && Board.canPick(other)) pickActor(other); return; }
  if (picking) { const o = Sim.legal().find((l) => l.cell === c) ?? nearest(x, y); if (o) { act(o); return; } }
  if (S.war >= 0) return;
  if (colonyAt(c)?.owner === me && !deciding()) { S.view = 'colony'; S.look = null; U.menu = false; } else S.look = S.look === c ? null : c;
  paint();
}
document.addEventListener('click', async (e: MouseEvent) => {
  const el = e.target as Element, q = (s: string) => el.closest<HTMLElement>(s); let x: HTMLElement | null;
  // The click that ends a drag of the map only moved the view: it plays nothing, even where it lets go on a lit cell.
  if (e.detail > 0 && q('.map-stage') && Board.stage.panned()) return;
  if ((x = q('[data-opt]'))) { const at = S.pickAt, o = at && Places.spaces(S.card)[at.id]?.options?.[+x.dataset.opt!]; if (at && o) { const c = Places.spaces(S.card)[at.id]?.cell; choose(o, c === undefined ? at.id : `cell:${c}`); } return; }
  // An agent is lifted by the pointer (above); from the keyboard or a screen reader, a click picks it or puts it down.
  if ((x = q('[data-agent]'))) { if (e.detail === 0 && Sim.kind() === 'turn' && !Sim.busy && !X.reports.length) { const same = pickedAt(P.hand) === +x.dataset.i!; S.card = same ? null : x.dataset.agent!; S.slot = same ? null : +x.dataset.i!; S.pickAt = null; S.look = null; bub().hidden = true; paint(); } return; }
  if ((x = q('[data-fold]'))) { const k = x.dataset.fold as 'w'; U.fold = U.fold === k ? null : k; paint(); return; }
  // Choosing a cell: a click on the bars over the map's edge takes the cell lit under the pointer, as a click on the map does (the map's own clicks go to onCell).
  if (PICK.has(Sim.kind() ?? '') && !S.card && !Sim.busy && e.detail > 0 && !q(`.map-stage,${OWN}`)) { const o = pickAt(e.clientX, e.clientY); if (o) { act(o); return; } }
  // A click from the keyboard or a screen reader has no pointer: it lands in the middle of the place it was given to.
  let cx = e.clientX, cy = e.clientY; const by = e.detail === 0 ? q('[data-space]') : null; if (by) { const r = by.getBoundingClientRect(); cx = r.left + r.width / 2; cy = r.top + r.height / 2; }
  if (S.card && !q('button:not([data-space])')) { const id = find(cx, cy); if (id?.startsWith('cell:') && Places.spaces(S.card)[id]?.options?.length && preview(id, cx, cy)) return; if (id && drop(cx, cy)) return; if (id && !id.startsWith('cell:') && nudge(id)) return; if (S.pickAt && !q('.kp')) { S.pickAt = null; paint(); return; } }
  // While the others play, a click elsewhere still closes the King's panel and the points' panel.
  if (Sim.busy && !q('[data-menu],[data-fast],[data-mute],[data-sheet],[data-page],[data-king],[data-vp],[data-deck]')) { if (document.contains(el) && (U.king || U.vp !== null) && !q('.kingbox')) { U.king = false; U.vp = null; paint(); } return; }
  if (q('[data-ok]')) read();
  else if ((x = q('[data-do]'))) act(JSON.parse(x.dataset.do!));
  else if ((x = q('[data-cargo]'))) cargo(x.dataset.cargo!, x.dataset.r ?? '');
  else if ((x = q('[data-actor]'))) pickActor(x.dataset.actor as 'ship' | 'infantry');
  else if ((x = q('[data-sell]'))) { const r = x.dataset.sell!, sell = X.sell!; if (r === 'ok') { Sim.mark(); for (const k of RES) if (sell[k] > 0) { const n = sell[k]; if (Sim.kind() === 'trade') Sim.apply({ c: 'sell', r: k, n }); } if (Sim.kind() === 'trade') Sim.apply({ c: 'done' }); X.sell = null; settle(); } else { sell[r] += +x.dataset.n!; paintStep(); } }
  else if ((x = q('[data-sel]'))) { const v = x.dataset.sel!; if (v === 'ok' || v === 'top') { const k = Sim.kind(), cards = pickedCards(); Sim.mark(); for (const card of cards) if (Sim.kind() === k) Sim.apply({ c: k === 'commit' ? 'add' : 'discard', card }); if (Sim.kind() === k && D.pending?.player === me) Sim.apply({ c: k === 'commit' ? (v === 'top' ? 'top' : 'done') : 'keep' }); X.sel = []; settle(); } else { const i = +v; X.sel = X.sel.includes(i) ? X.sel.filter((n) => n !== i) : [...X.sel, i]; paintStep(); } }
  else if ((x = q('[data-deploy]'))) { X.deploy = x.dataset.deploy!; paintStep(); }
  else if (q('[data-place-all]')) { Sim.mark(); const at = Sim.s.pending?.siege; for (let c = Sim.legal().find((o) => o.c === 'place'); c && Sim.mine() && Sim.kind() === 'deploy' && Sim.s.pending?.siege === at; c = Sim.legal().find((o) => o.c === 'place')) Sim.apply(c); settle(); }
  else if ((x = q('[data-muster]'))) { X.muster += +x.dataset.muster!; paintStep(); }
  else if (q('[data-undo]')) undo();
  else if (q('[data-pass]')) { Sim.mark(); S.card = null; Sim.apply({ c: 'pass' }); settle(); }
  else if (q('[data-recruit]')) { Sim.mark(); S.card = null; Sim.apply({ c: 'recruit' }); settle(); }
  else if (q('[data-peace]')) { S.war = -1; paint(); }
  else if (q('[data-reveal]')) { reveal(); paint(); }
  else if (q('[data-front]')) { if (D.over && D.war) { showFront(true); if (S.war < 0 || S.war >= D.war.sieges.length) S.war = 0; S.view = 'map'; S.look = null; U.king = false; focus(); paint(); } }
  else if ((x = q('[data-war]'))) { if (D.over) { showFront(false); S.war = +x.dataset.war!; S.view = 'map'; S.look = null; U.king = false; focus(); paint(); } }
  else if ((x = q('[data-lang]'))) { document.documentElement.lang = Options.lang = x.dataset.lang!; keepOptions(); Sim.refresh(); paint(); }
  else if ((x = q('[data-grid]'))) { Board.grid = !!x.dataset.grid; paint(); }
  else if ((x = q('[data-follow]'))) { Board.view.auto = x.dataset.follow ? 1 : 0; keepOptions(); Board.look(); Board.land(); paint(); }
  else if ((x = q('[data-tutorial]'))) { setTutorial(!!x.dataset.tutorial); paint(); }
  // The tutorial again, from its first step not yet done in this game: the menu closes so it is seen.
  else if (q('[data-tutorial-again]')) { setTutorial(true); U.menu = false; paint(); }
  else if ((x = q('[data-fast]'))) { Sim.fast = !!x.dataset.fast; paint(); }
  else if ((x = q('[data-mute]'))) { Sound.mute = !!x.dataset.mute; keepSound(); paint(); }
  else if (q('[data-reset]')) { Object.assign(Board.view, Board.VIEW); keepOptions(); Board.look(); Board.land(); paint(); }
  else if ((x = q('[data-cam]'))) { const c = x.dataset.cam; if (c === 'in' || c === 'out') Board.stage.zoomBy(c === 'in' ? 1.25 : 0.8); else if (c === 'home') Board.home(); else Board.fit(); }
  else if (q('[data-auto]')) { const r = D.round; U.menu = false; await Sim.auto((s) => s.round > r || !!s.war); clearNews(); Sim.news(); settle(); }
  else if (q('[data-menu]')) { U.menu = !U.menu; U.king = U.sheet = false; U.vp = null; paint(); }
  // The King's box is not shown over an agent in hand: opening it puts the agent down.
  else if (q('[data-king]')) { U.king = !U.king; U.sheet = U.menu = false; U.vp = null; if (U.king) { S.card = S.actor = S.pickAt = null; bub().hidden = true; } paint(); }
  else if ((x = q('[data-vp]'))) { const i = +x.dataset.vp!; U.vp = U.vp === i ? null : i; U.king = U.menu = false; paint(); }
  else if (q('[data-sheet]')) { U.sheet = !U.sheet; U.page = null; U.king = U.menu = false; U.vp = null; paint(); }
  else if ((x = q('[data-page]'))) { U.page = x.dataset.page || null; paint(); }
  else if (q('[data-deck]')) { U.deck = !U.deck; U.king = U.sheet = U.menu = false; U.vp = null; paint(); }
  else if (q('[data-close]')) { S.view = 'map'; U.menu = false; paint(); }
  else if ((x = q('[data-go]'))) { const g = x.dataset.go; if (!deciding() && (g === 'colony' || g === 'europe')) { S.view = S.view === g ? 'map' : g; U.menu = false; paint(); } }
  else if (document.contains(el) && ((U.menu && !q('.menu')) || ((U.king || U.vp !== null) && !q('.kingbox')))) { U.menu = U.king = false; U.vp = null; paint(); }
});
// The map sliders of the game menu: seen at once while dragged, kept when let go; a new tilt grows the trees differently, so the land is painted again.
document.addEventListener('input', (e) => { const el = e.target as HTMLInputElement, k = el.dataset.viewSet as keyof typeof Board.view | undefined; if (!k) return; Board.view[k] = +el.value; el.nextElementSibling!.textContent = `${Board.view[k]}${el.dataset.unit}`; Board.look(); });
document.addEventListener('change', (e) => { const k = (e.target as HTMLElement).dataset.viewSet; if (!k) return; keepOptions(); if (['tilt', 'most'].includes(k)) void Board.land(); });
document.addEventListener('change', (e) => { const el = e.target as HTMLInputElement; if (el.dataset.rename === undefined) return; Sim.rename(+el.dataset.rename, el.value); paint(); });
/** A row that can't be played, clicked: its tip opens and says why (on a touch screen there is no hover to show it). */
function nudge(id: string) { const el = document.querySelector(`.fan [data-space="${id}"]`); if (!el || Places.spaces(S.card)[id]?.options?.length) return false; fanTip(el, true); return true; }
/** Take back the last choice: the agent goes back to the hand, the cards picked in a battle too. */
function undo() { Sim.undo(); clearNews(); S.card = null; S.war = -1; X.sel = []; paint(); void Board.land(); }
addEventListener('keydown', (e: KeyboardEvent) => {
  const field = e.target instanceof HTMLInputElement && e.target.dataset.rename !== undefined ? e.target : null;
  if (field) { if (e.key === 'Enter') field.blur(); if (e.key !== 'Escape') return; }
  // Esc puts down or closes what is open, one thing at a time; with nothing left open on the map, it opens the options menu, but not in the middle of a move (its bar ends it).
  // In your own attack, before your cards go in, Esc takes the attack back like its Cancel.
  // The options menu lies over everything else: Esc closes it first.
  if (e.key === 'Escape' && !U.title && U.menu) { U.menu = false; paint(); return; }
  if (e.key === 'Escape' && !U.title && cancelable()) { undo(); return; }
  if (e.key === 'Escape' && !U.title) { put(); if (S.pickAt) S.pickAt = null; else if (S.card && S.actor) S.actor = null; else if (S.card) S.card = null; else if (S.war >= 0) S.war = -1; else if (U.vp !== null) U.vp = null; else if (U.menu || U.king || U.sheet || U.deck) U.menu = U.king = U.sheet = U.deck = false; else if (S.view !== 'map') S.view = 'map'; else if (!(Sim.mine() && Sim.kind() === 'move')) U.menu = true; bub().hidden = true; paint(); }
  if (e.key === 'Enter' && X.reports.length && !Sim.busy) { e.preventDefault(); read(); }
  if (/^[1-9]$/.test(e.key) && Sim.kind() === 'turn' && !Sim.busy && P.hand[+e.key - 1]) { S.card = P.hand[+e.key - 1]!; S.slot = +e.key - 1; S.pickAt = null; paint(); }
});
