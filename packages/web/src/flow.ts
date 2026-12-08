/* The flow of the game: the player's choices go to the engine, then the others play until it is the player's turn again. */
import type { Choice } from '@col/engine';
import { D, P, RES, showSeat, t } from './data.ts';
import { bub } from './input.ts';
import { Board } from './map/board.ts';
import { paint } from './paint.ts';
import { Places } from './places.ts';
import { Sim, type Opt } from './sim.ts';
import { S, X } from './state.ts';
import { paintStep } from './ui/decisions.ts';
import { report } from './ui/reports.ts';
import { tell } from './ui/notices.ts';
import { Toast } from './ui/toasts.ts';
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
/** The fields of an option that the engine takes with each action. */
const KEEP: Record<string, string[]> = { produce: ['cell', 'icon'], docks: ['cell'], work: ['building'], build: ['building'], customs: ['r'], smuggle: ['r'], teach: ['building', 'target', 'from'], attack: ['token', 'mode', 'cell'], gift: ['settlement', 'r'], preach: ['settlement'], alliance: ['settlement'], recruit: ['n'] };
const clean = (o: Opt): Choice => { const keep = (KEEP[o.a] || []).filter((k) => o[k] !== undefined); return { c: 'play', card: o.card, a: o.a, ...Object.fromEntries(keep.map((k) => [k, o[k]])) }; };
export async function commit(o: Opt, space: string) {
  if (Sim.busy) return;
  Sim.mark(); S.card = S.over = S.pickAt = null; bub().hidden = true;
  Sim.placed.push({ card: o.card, space: o.path ? `cell:${o.cell}` : space });
  Sim.apply(clean(o));
  if (o.a === 'hire') Sim.apply(o.refresh ? { c: 'refresh' } : { c: 'buy', agent: o.agent });
  if (o.a === 'propaganda' && o.father) Sim.apply({ c: 'take', father: o.father });
  if (o.a === 'trade' && o.all) sellAll();
  // Load and unload before sailing: the cargo opens at once, and the ship sails on with the points left.
  if (o.cargo && Sim.kind() === 'move' && Sim.legal().some((c) => c.c === 'cargo')) return act({ c: 'cargo' });
  // The pawn goes aboard before sailing.
  if (o.embark && Sim.kind() === 'move' && Sim.legal().some((c) => c.c === 'embark')) return act({ c: 'embark' });
  // Clouds clicked: the piece goes beside them, then explores them.
  if (o.frag !== undefined) { await go(o.path ?? []); if (Sim.kind() === 'move' && Sim.legal().some((c) => c.c === 'explore' && c.frag === o.frag)) return act({ c: 'explore', frag: o.frag }); return; }
  if (o.path) return go(o.path);
  return settle();
}
function sellAll() { while (Sim.kind() === 'trade') { const l: Opt[] = Sim.legal().filter((c) => c.c === 'sell'); if (!Sim.apply(l.length ? l.reduce((a, b) => (b.r === l[0].r && b.n > a.n ? b : a), l[0]) : { c: 'done' })) break; } }
/** Walk the token along a way, one cell at a time. */
export async function go(path: number[]) {
  for (const c of path) {
    if (Sim.kind() !== 'move') break;
    const s = Sim.legal().find((x) => (x.c === 'step' || x.c === 'disembark') && x.cell === c);
    if (!s) break;
    if (!Sim.apply(s)) break;
    Sim.refresh(); Places.forget(); Board.draw(); await wait(110);
  }
  return settle();
}
export async function act(c: Choice) { if (!['move', 'cargo'].includes(Sim.kind() ?? '')) Sim.mark(); Sim.apply(c); return settle(); }
/** After any choice: show what happened, and let the others play until it is our decision again. */
/** Hot-seat: the person whose decision it is takes the screen. Hands are no secret between people at one table; bots still see only their own. */
const take = () => { const p = Sim.waiting(); if (p !== null) showSeat(p); };
export async function settle() {
  // A move ends by itself only when nothing is left to do with it; otherwise the player ends it. Points left unused are told, or the move seems cut short.
  if (Sim.mine() && Sim.kind() === 'move' && Sim.legal().every((c) => c.c === 'end')) { const left = D.move?.points ?? 0; Sim.apply({ c: 'end' }); if (left > 0) Toast.add({ slim: true, html: `<b>${t('notes.move_stuck', { n: left })}</b>` }); }
  take();
  // The piece picked for a move is forgotten once the move is over.
  if (Sim.kind() !== 'move') S.actor = null;
  const round = D.round;
  // Nothing left to choose: go on.
  while (['hire', 'propaganda'].includes(Sim.kind() ?? '')) { const l = Sim.legal(); if (!(l.length === 1 && l[0].c === 'done' && Sim.apply(l[0]))) break; }
  Sim.refresh(); report(Sim.news()); tell();
  const pass = () => { if (D.round !== round) Sim.placed.splice(0); paint(); Board.land(); };
  pass();
  if (X.reports.length && !Sim.mine() && !D.over) return; // read first, the others wait
  if (!Sim.mine() && !D.over && Sim.waiting() === null) { const run = Sim.run(note); paint(); await run; take(); report(Sim.news()); tell(); pass(); }
  if (D.over && S.war < 0 && !X.reports.length) { S.war = 0; S.view = 'map'; focus(); paint(); }
  // Saved at every decision of the player, so a reload goes on from here.
  Sim.keep();
}
/** After each turn of the bots: what they did. */
function note() { tell(false); paint(); Board.land(); }
/** Show the besieged colony above the war box. */
export const focus = () => {
  const x = D.war?.sieges[S.war]; if (!x) return;
  Board.stage.look(x.cell);
  // Once the war box is drawn, the colony moves to the middle of the map left above it.
  requestAnimationFrame(() => { const top = document.getElementById('war')?.getBoundingClientRect().top ?? 0; if (top > 120) Board.stage.look(x.cell, (top + 60) / 2); });
};
export function read() { X.reports.shift()?.after?.(); if (X.reports.length) return paint(); tell(); if (!Sim.mine() && !D.over) return settle(); if (D.over && S.war < 0) { S.war = 0; S.view = 'map'; focus(); } paint(); }
export function cargo(to: string, r: string) {
  const c = X.cargo; if (!c) return;
  if (to === 'ok') {
    const diff = Object.fromEntries(RES.map((k) => [k, c.hold[k] - c.was[k]]));
    for (const k of RES) if (diff[k] < 0 && Sim.kind() === 'cargo') Sim.apply({ c: 'unload', r: k, n: -diff[k] });
    for (const k of RES) if (diff[k] > 0 && Sim.kind() === 'cargo') Sim.apply({ c: 'load', r: k, n: diff[k] });
    if (Sim.kind() === 'cargo') Sim.apply({ c: 'done' });
    X.cargo = null; return settle();
  }
  const room = () => 4 - Places.sum(c.hold) - P.damage - (P.inf === 'ship' ? 1 : 0), move = (k: string, a: 'wh' | 'hold', b: 'wh' | 'hold') => { c[a][k]--; c[b][k]++; };
  if (to === 'none') for (const k of RES) while (c.hold[k]) move(k, 'hold', 'wh');
  else if (to === 'all') { for (const k of RES.slice().sort((a, b) => D.price[b] - D.price[a])) while (c.wh[k] && room() > 0) move(k, 'wh', 'hold'); }
  else if (to === 'hold') { if (room() > 0) move(r, 'wh', 'hold'); } else move(r, 'hold', 'wh');
  paintStep();
}
