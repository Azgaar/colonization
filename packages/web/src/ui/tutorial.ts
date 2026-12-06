/* The tutorial (FR-U-20): part of every new game until the player turns it off in Options; ending it closes it in that game only. A coach gives one step at a time to seat 0,
 * points at what to use, and moves on by itself once the game shows the step done. Every step can be skipped; the game itself is an ordinary one. */
import type { State } from '@col/engine';
import { refuseCubes } from '@col/engine';
import { $, D, me, msg, pick, t, type Text } from '../data.ts';
import { icon } from '../icons.ts';
import { paint } from '../paint.ts';
import { Places } from '../places.ts';
import { Sim } from '../sim.ts';
import { S, U } from '../state.ts';
import { keepOptions, Options } from '../options.ts';
import { esc } from './md.ts';
import { introPlaying } from './intro.ts';

/** A step: what to read (HTML: it may carry icons), what to point at, and when it is done (no test: the player moves on with Next).
 *  `early`: the moment it is about (the tax card on the table), when it comes before the step's turn: it is shown then, ahead of the steps still waiting, once. */
interface Step { title: Text; text: Text; done?: (s: State) => boolean; hi?: string; early?: () => boolean }
const mine = (s: State, e: string) => s.log.some((x) => x.e === e && x.p === 0);
/** The steps for this game: its nation, solo or not, and the numbers of the rules being played. */
function steps(): Step[] {
  const s = D.settings, sc = s.score, ic = (n: string) => icon(n, 17), m = s.move, solo = Sim.s.players.length === 1;
  const rr = refuseCubes(Sim.s);
  /** The faces that succeed, as words: "5 or 6". */
  const faces = (l: readonly number[]) => (l.length > 1 ? `${l.slice(0, -1).join(', ')}${t('input.or')}${l[l.length - 1]}` : String(l[0] ?? ''));
  return [
    { title: msg('tutorial.welcome_governor'), text: msg('tutorial.welcome', { nation: Places.name(0), goal: solo ? t('tutorial.goal_solo') : t('tutorial.goal_vp', { vp: ic('vp') }) }) },
    // How points are won comes first: everything after is a way to them. The loyalist's points are told with the war, where the loyalist is met.
    { title: msg('tutorial.win'), text: msg('tutorial.score', { rule: t(solo ? 'tutorial.rule_solo' : 'tutorial.rule'), vp: ic('vp'), colony: sc.patriotColony, bell: sc.perBell, bpp: sc.bellsPerPoint, bells: ic('bells'), building: sc.building, fathers: sc.father, per: sc.goldPerPoint, gold: ic('gold'), cpp: sc.crossesPerPoint, crosses: ic('crosses'), agents: sc.agentsPerPoint, ally: '' }) },
    { title: msg('tutorial.points_title'), text: msg('tutorial.points', { vp: ic('vp') }), hi: '#court' },
    { title: msg('tutorial.start'), text: msg('tutorial.outlined_edge'), done: (x) => x.players[0].ship >= 0 },
    { title: msg('hand'), text: msg('tutorial.agents', { others: solo ? '' : t('tutorial.others') }), hi: '#hand .card' },
    { title: msg('tutorial.talents'), text: msg('tutorial.icons_top', { move: ic('move'), ship: ic('ship'), food: ic('food'), power: ic('power'), gold: ic('gold') }), hi: '#hand .card' },
    { title: msg('tutorial.sail_explore'), text: msg('tutorial.drop_agent', { points: m.points }), done: (x) => mine(x, 'reveal'), hi: '#hand .card' },
    { title: msg('tutorial.found_colony'), text: msg('tutorial.infantry_rides', { pawn: ic('pawn'), flag: `<b style="color:${D.players[0]?.color ?? 'inherit'}">⚑</b>`, cost: s.colony.foundCost?.value ?? 0, food: ic(s.colony.foundCost?.resource ?? 'food'), max: s.colony.max }), done: (x) => x.colonies.some((c) => c.owner === 0) },
    { title: msg('tutorial.gather'), text: msg('tutorial.colony_works', { food: ic('food'), timber: ic('timber'), crops: ic('crops'), silver: ic('silver'), base: s.warehouse.base }), done: (x) => mine(x, 'produce') },
    { title: msg('tutorial.colony_europe'), text: msg('tutorial.round_buttons', { timber: ic('timber'), buildings: s.buildings.max, fathers: s.fathers.max }), hi: '.door' },
    { title: msg('tutorial.sell'), text: msg('tutorial.sell_gold', { gold: ic('gold'), ship: ic('ship') }), hi: '#de' },
    { title: msg('tutorial.natives'), text: msg('tutorial.native_villages', { crosses: ic('crosses'), hostility: ic('hostility'), maxHostility: s.natives.maxHostility }) },
    // The tax before the round ends, so its card is known when it comes: read with Next, never passed over; a player still on an earlier step reads it when the card comes.
    { early: () => Sim.kind() === 'tax', title: msg('tutorial.king_s'), text: msg('tutorial.tax', { gold: ic('gold'), pay: s.tax.payBells ? t('tutorial.tax_pay', { n: s.tax.payBells, bells: ic('bells') }) : '', bells: s.tax.refuseBells ? t('tutorial.tax_bells', { n: s.tax.refuseBells, bells: ic('bells') }) : '', n: rr, king: ic('king') }), hi: '.king' },
    // Read with Next, not passed over once the round has ended: it is where the hand's size is told.
    { title: msg('tutorial.end_round'), text: msg('tutorial.done_want', { size: s.hand.size }), hi: '.acts .pass' },
    { title: msg('guide.war_independence'), text: msg('tutorial.war', { who: t(solo ? 'tutorial.you_reach' : 'tutorial.someone_reaches'), n: s.war.bells, bells: ic('bells'), max: s.rounds.max, loyalist: solo || s.war.loyalistFrom > Sim.s.players.length ? '' : `${t('tutorial.loyalist')}${t('tutorial.ally', { n: sc.loyalistColony }).trim()} `, king: ic('king'), whose: t(solo ? 'tutorial.your_colonies' : 'tutorial.their_colonies'), power: ic('power'), gold: `${s.war.mercenaryGold} ${ic('gold')}`, faces: faces(s.combat.successFaces) }), hi: '.king' },
    // The King's panel is opened once, so its place is known.
    { title: msg('tutorial.royal_army'), text: msg('tutorial.royal_army_panel', { king: ic('king'), power: ic('power') }), done: () => U.king, hi: '.king' },
    { title: msg('tutorial.over'), text: msg('tutorial.know_enough') },
  ];
}
const KEY = 'tutorial', READ = 'tutorial-early';
/** The step shown, kept in the browser with the game, so Continue goes on where the tutorial was. */
const at = () => Math.min(steps().length, Number(localStorage.getItem(KEY) ?? 0));
/** The steps already read ahead of their turn: passed over when their turn comes. A new start forgets them. */
const readEarly = (): number[] => { try { return JSON.parse(localStorage.getItem(READ) ?? '[]') as number[]; } catch { return []; } };
const go = (n: number) => { localStorage.setItem(KEY, String(n)); if (!n) localStorage.removeItem(READ); };
/** Shown to seat 0 only: in a hot-seat game the others see the table without it; and not over the opening film, where a click would pass a step unread. */
const on = () => tutorialOn() && !Sim.replay && !Sim.demo && !U.title && !introPlaying() && me === 0 && at() < steps().length;

/** Whether the tutorial is on (by default): every new game starts with it until the player turns it off in Options. Turned on again, it starts over in the game being played. */
export const tutorialOn = () => Options.tutorial;
export function setTutorial(x: boolean) { Options.tutorial = x; keepOptions(); if (x) go(0); }
/** A new game: the tutorial from its first step. */
export const coachFromStart = () => go(0);

export function coach() {
  const el = $('coach');
  document.querySelectorAll('.coach-hi').forEach((x) => x.classList.remove('coach-hi'));
  if (!on()) { el.hidden = true; return; }
  // Steps already done (by playing ahead), or read ahead of their turn, are passed over.
  const list = steps(), early = readEarly();
  let n = at();
  while (n < list.length && (list[n].done?.(Sim.s) || early.includes(n))) n++;
  if (n !== at()) go(n);
  if (n >= list.length) { el.hidden = true; return; }
  // A later step whose moment has come is shown first; the step waiting keeps its place.
  const ahead = list.findIndex((x, i) => i > n && !early.includes(i) && !!x.early?.()), i = ahead >= 0 ? ahead : n;
  const st = list[i], last = i === list.length - 1;
  el.hidden = false; el.dataset.step = String(i);
  el.innerHTML = `<small>${t('tutorial.tutorial', { v: i + 1, length: list.length })}</small><h3>${esc(pick(st.title))}</h3><p>${pick(st.text)}</p>
<div class="cb">${st.done ? `<button data-coach="skip">${t('tutorial.skip_step')}</button>` : `<button class="go" data-coach="next">${last ? t('tutorial.play') : t('tutorial.next')}</button>`}<button data-coach="end">${t('tutorial.end_tutorial')}</button></div>`;
  if (st.hi) document.querySelectorAll(st.hi).forEach((x) => x.classList.add('coach-hi'));
  dodge();
}

/** The coach keeps off the player's ship and infantry, and off the actions of a picked agent, which open on the left: it moves to the other side of the screen when it would cover them. */
function dodge() {
  const el = $('coach');
  if (el.hidden) return;
  el.style.width = ''; el.classList.remove('away');
  // The colony and Europe boards fill the screen with cards from the top: the coach waits at the foot, above the hand.
  if (S.view !== 'map') { el.classList.add('south'); el.classList.remove('east'); return; }
  // A card or a question to answer (an event, the tax, what to keep on passing) comes first: the coach goes beside it, narrowed to the room there,
  // or, with too little room, out of sight until it is answered.
  const step = $('step'), box = step.classList.contains('on') && !step.classList.contains('bar') ? step.getBoundingClientRect() : null;
  if (box) {
    const gap = 12, over = () => { const r = el.getBoundingClientRect(); return r.right > box.left - gap && r.left < box.right + gap && r.bottom > box.top - gap && r.top < box.bottom + gap; };
    el.classList.remove('south', 'east');
    if (!over()) return;
    el.classList.add('east');
    if (!over()) return;
    const left = box.left - 20 - gap, right = innerWidth - box.right - 20 - gap;
    el.classList.toggle('east', right > left);
    if (Math.max(left, right) >= 160) el.style.width = `${Math.floor(Math.max(left, right))}px`; else el.classList.add('away');
    return;
  }
  const pl = Sim.s.players[0], ids = [pl.ship >= 0 ? 's0' : '', typeof pl.inf === 'number' ? 'i0' : ''].filter(Boolean);
  const near = ids.flatMap((id) => [...document.querySelectorAll(`[data-thing="${id}"]`)].map((t) => t.getBoundingClientRect()));
  const g = 24, hits = () => { const r = el.getBoundingClientRect(); return near.some((t) => t.right > r.left - g && t.left < r.right + g && t.bottom > r.top - g && t.top < r.bottom + g); };
  // The actions' list holds the ship and the pawn as well, so it comes first; so does the King's panel, opened under the coach's corner.
  if ($('fw').innerHTML || !$('king').hidden) { el.classList.add('east'); el.classList.remove('south'); return; }
  el.classList.remove('south');
  if (!hits()) return;
  el.classList.toggle('east');
  if (!hits()) return;
  // Covered on both sides (on a narrow screen the coach spans it): it goes down, over the hand, where the map is not played.
  el.classList.remove('east'); el.classList.add('south');
  if (hits()) el.classList.remove('south');
}
// The map moves under the coach when it is dragged or zoomed.
let dodgeT = 0;
for (const ev of ['pointerup', 'wheel']) addEventListener(ev, () => { clearTimeout(dodgeT); dodgeT = window.setTimeout(dodge, 250); }, { passive: true });

document.addEventListener('click', (e) => {
  const x = (e.target as HTMLElement).closest<HTMLElement>('[data-coach]');
  if (!x) return;
  // Ending the tutorial, or reading its last step, ends it in this game only: every new game starts with it again until it is turned off in Options.
  const i = Number($('coach').dataset.step ?? at());
  if (x.dataset.coach === 'end') go(steps().length);
  else if (i !== at()) localStorage.setItem(READ, JSON.stringify([...readEarly(), i]));
  else go(at() + 1);
  paint();
});
