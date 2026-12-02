/* Below the map: the hand of agents, the doors to the Colony and Europe, and the goods. */
import { $, art, D, me, P, pick, RES, t } from '../data.ts';
import { eduIcon, icon } from '../icons.ts';
import { Places, type Spaces } from '../places.ts';
import { Sim } from '../sim.ts';
import { S, U } from '../state.ts';
import { traits } from '../texts.ts';
import { goods, heap } from './goods.ts';
/** A long name or talent (Russian ones often are) gets smaller until it fits its card, down to `least` pixels. */
/** Small marks on the action buttons: a turning arrow for undo, the compass star for advice. */
const UNDO = '<svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true"><path d="M9 14 4 9l5-5" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"/><path d="M4 9h10a6 6 0 0 1 0 12h-3" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round"/></svg>';
const STAR = '<svg viewBox="-12 -12 24 24" width="17" height="17" aria-hidden="true"><path d="M0-11 2.500-2.500 11 0 2.500 2.500 0 11-2.500 2.500-11 0-2.500-2.500Z" fill="#edb443"/></svg>';
function fit(el: HTMLElement, least = el.classList.contains('nm') ? 9.5 : 10.5) {
  el.style.fontSize = ''; el.style.width = ''; el.classList.remove('two');
  // Not laid out (the table is covered): nothing to measure, so the name keeps its size until the next drawing.
  if (!el.clientWidth) return;
  // The width of the text itself, not of its box: a line that fills its box exactly reports the box's width, and would shrink for nothing.
  // Measured on the screen, where the card may be turned a little, then scaled back to the box.
  const need = () => { const r = document.createRange(); r.selectNodeContents(el); const a = r.getBoundingClientRect().width, b = el.getBoundingClientRect().width; return b ? (a / b) * el.offsetWidth : 0; };
  // A pixel to spare: widths are rounded, and a clipped name shows an ellipsis.
  // In the hand the next card lies over this one's right side: a talent fits the part still seen.
  const next = el.classList.contains('tr') ? el.closest('.card')?.nextElementSibling : null, box = el.getBoundingClientRect();
  const seen = next?.classList.contains('card') && box.width ? ((next.getBoundingClientRect().left - box.left) / box.width) * el.offsetWidth - 4 : Infinity;
  const room = Math.min(el.clientWidth - 1, seen);
  // Icons keep their size, so a second or third try may be needed.
  for (let i = 0; i < 3 && need() > room; i++) {
    const size = parseFloat(getComputedStyle(el).fontSize);
    if (size <= least) break;
    el.style.fontSize = `${Math.max(least, Math.floor(size * (room / need()) * 10) / 10)}px`;
  }
  // A talent that still does not fit takes two lines.
  if (need() > room && el.classList.contains('tr')) { el.classList.add('two'); el.style.fontSize = '12px'; if (seen < el.clientWidth) el.style.width = `${Math.floor(seen)}px`; }
}
export function hand(sp: Spaces) {
  $('dw').style.backgroundImage = `url(${art.nation(P.nation)})`; $('dw').innerHTML = `<b>${t('colony')}</b>`;
  $('de').innerHTML = `<b>${t('europe')}</b><span class="who">${Sim.placed.filter((p) => /^(eu|pier|salon):/.test(p.space || '')).map((p) => `<span class="placed"><img src="${art.agent(p.card)}" alt=""></span>`).join('')}</span>`;
  // The hold is shown when the ship is hovered; beside the door only the warehouse.
  const [wh, whl] = heap(P.wh, D.cap, 'wh'); U.last = { wh: whl, hold: goods(P.hold) };
  // Each heap of numbers says what it is: the warehouse with how full it is, the prices as Europe's.
  const held = whl.length, whCap = t('hud.warehouse', { n: held, max: D.cap });
  $('heaps').innerHTML = `<small class="cap">${whCap}</small><div title="${whCap}">${wh}</div>`;
  $('side').innerHTML = `<small class="cap">${t('hud.prices')}</small><div class="prices" title="${t('hud.prices')}">${RES.map((r) => `<span>${icon(r, 24)}${D.price[r]}</span>`).join('')}</div>`;
  const turn = Sim.kind() === 'turn';
  $('hand').style.setProperty('--n', `${P.hand.length}`); $('hand').style.setProperty('--pc', P.color);
  $('hand').innerHTML = piles() + (P.hand.length ? P.hand.map((c, i) => `<button style="--k:${i - (P.hand.length - 1) / 2};--k2:${(i - (P.hand.length - 1) / 2) ** 2}" class="card${S.card === c ? ' sel' : ''}${S.drag === c ? ' drag' : ''}" aria-pressed="${S.card === c}" data-agent="${c}"><span class="b"><span class="nm"><span class="edu">${eduIcon(D.agents[c].edu)}</span>${pick(D.agents[c])}</span></span><span class="pic"><img src="${art.agent(c)}" alt=""><span class="tr">${traits(c).map((x) => `<i>${x}</i>`).join(' ')}</span></span></button>`).join('') : `${D.over ? `<button class="over1" data-war="${D.war?.sieges.length ?? 0}" title="${t('hand.see_game')}">${t('hand.war_over')}</button>` : (Sim.kind() === 'startCell' ? '' : `<span class="over1">${turn ? t('hand.no_agents') : t('hand.round_over')}</span>`)}`) + `<div class="acts">${Sim.canUndo() ? `<button class="undo" data-undo>${UNDO}${t('undo')}</button>` : ''}${turn && P.hand.length ? `<button class="advise" data-advise title="${t('hand.ask_advisor')}">${STAR}${t('hand.advice')}</button>` : ''}${turn ? `<button class="pass${P.hand.length ? '' : ' now'}" data-pass>${t('pass')}</button>` : ''}</div>`;
  // While the bots play, the hand is dimmed and says whose turn it is: a click on it waits for them.
  const other = Sim.busy && !D.over && D.turnOf !== null && D.turnOf !== me ? D.turnOf : null;
  if (other !== null) $('hand').insertAdjacentHTML('beforeend', `<span class="playing">${t('hand.playing', { who: Places.name(other) })}</span>`);
  $('hand').querySelectorAll<HTMLElement>('.card .nm, .card .tr').forEach((el) => fit(el));
  deckBox();
}
/** Beside the hand: the deck (face down, so only how many) and the discard (its last card face up). Either opens all the player's agents. */
function piles(): string {
  const top = P.discard[P.discard.length - 1], open = t('hand.see_agents');
  return `<div class="piles"><button class="pile deck${P.deck.length ? '' : ' empty'}" data-deck title="${t('hand.deck')}: ${open}"><span class="stack">${P.deck.length ? '<i></i><i></i><i></i>' : ''}</span><b>${P.deck.length}</b></button>`
    + `<button class="pile disc${top ? '' : ' empty'}" data-deck title="${t('hand.discard')}: ${open}"><span class="stack">${top ? `<i></i><img src="${art.agent(top)}" alt="">` : ''}</span><b>${P.discard.length}</b></button></div>`;
}
/** All the player's agents: in hand, in play, in the deck (drawn in random order) and discarded (shuffled back when the deck runs out). */
function deckBox() {
  const el = $('deckbox'); el.hidden = !U.deck; if (!U.deck) return;
  const mini = (c: string) => `<figure><img src="${art.agent(c)}" alt=""><figcaption><span class="edu">${eduIcon(D.agents[c].edu)}</span>${pick(D.agents[c])}</figcaption></figure>`;
  const part = (title: string, note: string, list: string[]) => (list.length ? `<section><h3>${title}<b>${list.length}</b></h3>${note ? `<p>${note}</p>` : ''}<div class="minis">${list.map(mini).join('')}</div></section>` : '');
  const inPlay = P.inPlay ? [P.inPlay] : [];
  el.innerHTML = `<div class="veil" data-deck aria-hidden="true"></div><div class="box"><button class="x" data-deck>${t('close')}</button><h2>${t('hand')}<b>${P.hand.length + inPlay.length + P.deck.length + P.discard.length}</b></h2>
${part(t('hand.hand'), '', P.hand)}${part(t('hand.play'), '', inPlay)}${part(t('hand.deck'), t('hand.drawn_random'), P.deck)}${part(t('hand.discard'), t('hand.shuffled_deck'), P.discard.slice().reverse())}</div>`;
}
