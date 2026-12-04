/* Events, ruins and wrecks: what their cards say, in words and signs. */
import type { Cost, Node, PoiCardDef } from '@col/data';
import { D, lang, me, pick, t } from '../data.ts';
import { icon } from '../icons.ts';
import { Sim, type Entry } from '../sim.ts';
import { Texts } from '../texts.ts';
import { bigCard, plus } from './kit.ts';
/* ---- ruins and wrecks: a large card with every option and everything that can come of it ---- */
/** The player's last ruin or wreck. */
export const lastPoi = (): Entry | undefined => Sim.s.log.filter((x) => x.e === 'poi' && x.p === me).at(-1);
/** The card of a ruin or wreck, from the log entry of the draw (`deck`, `card`). */
export const poiDef = (e: Entry): PoiCardDef => (e.deck === 'ruin' ? Sim.s.def.ruins : Sim.s.def.wrecks)[e.card];
const GBC = ['gold', 'bells', 'crosses'] as const;
/** Goods in a stock, with their amounts. */
const stock = (x: Partial<Record<string, number>> | undefined) => Object.entries(x || {}).filter((q): q is [string, number] => q[1] !== undefined);
/** What an effect does, in words and signs. */
function says(n: Node): string {
  const skull = 'skull' in n && n.skull ? ' 💀' : '';
  switch (n.n) {
    case 'gain': case 'lose': {
      const k = n.n === 'gain' ? 1 : -1, got = n.n === 'gain' ? n : null;
      return [...GBC.filter((q) => n[q]).map((q) => plus(k * (n[q] ?? 0), q)), ...stock(got?.wh).map(([q, v]) => plus(k * v, q)), ...stock(got?.hold).map(([q, v]) => `${plus(k * v, q)} ${t('cards.hold')} ${icon('ship', 16)}`)].join(' ');
    }
    case 'endMove': return t('cards.move_ends');
    case 'moves': return `+${n.add} ${t('cards.moves', { n: n.add })}`;
    case 'toEurope': return `${icon('ship', 16)} ${t('cards.sent_europe')}${skull}`;
    case 'damage': return `${n.amount} ${t('cards.damage')}${skull}`;
    case 'hostilityNearest': return `${n.add > 0 ? '+' : '−'}${Math.abs(n.add)} ${icon('hostility', 18)} ${t('cards.nearest_settlement')} ${icon('natives', 18)}`;
    case 'discardCards': return t('cards.discard', { n: n.amount });
    case 'loseTopAgent': return t('cards.lose_top_agent') + skull;
    case 'discardHand': return t('cards.discard_hand') + skull;
    case 'pierLeftmost': return t('cards.first_agent');
    case 'drawPoi': return t('cards.draw_another');
    case 'guide': return t('cards.look_cards', { look: n.look });
    case 'revealAdjacent': return t('cards.reveal_fragments');
    case 'freeBasicBuilding': return t('cards.free_basic');
    case 'toColonyWater': return t('cards.moved_next');
    case 'takeAgent': { const a = Object.values(D.agents).find((x) => x.base === n.agent); return `${n.amount} × ${pick(a || ['', ''])}`; }
    case 'dropHold': return t('cards.lose_cargo');
    case 'ref': return plus(n.add ?? 0, 'redcoat');
    default: return '';
  }
}
export const all = (list: Node[] | undefined) => (list || []).filter((n) => n.n !== 'roll' && n.n !== 'choice').map(says).filter(Boolean).join(', ');
/** The roll among the effects, if there is one. */
export const rollOf = (list: Node[] | undefined) => (list || []).find((n): n is Extract<Node, { n: 'roll' }> => n.n === 'roll');
export const table = (list: Node[] | undefined) => { const q = rollOf(list); if (!q) return ''; let from = 1; return `<ul class="rl">${q.table.map((x) => { const span = from === x.max ? `${from}` : `${from}–${x.max}`; from = x.max + 1; return `<li><i>${icon('die', 13)}${span}</i>${all(x.do) || t('cards.nothing')}</li>`; }).join('')}</ul>`; };
export const costs = (k: Cost = {}) => [...GBC.filter((q) => k[q]).map((q) => plus(-(k[q] ?? 0), q)), k.cards ? `−${k.cards} ${t('cards.from_hand', { n: k.cards })}` : '', k.anyFood ? plus(-k.anyFood, 'food') : '', k.anyResource ? t('cards.good', { anyResource: k.anyResource }) : '', k.holdResource ? t('cards.good_hold', { holdResource: k.holdResource }) : '', k.wholeHold ? t('cards.whole_cargo', { wholeHold: k.wholeHold }) : '', k.agent ? `${k.agent === 'scout' ? t('cards.needs_scout') : `${icon('power', 15)} ${t('cards.needs_agent')}`}` : ''].filter(Boolean).join(', ');
export const poiCard = (e: Entry, body: string, buttons = '') => bigCard(e.deck, e.card, pick(D.names[e.deck === 'ruin' ? 'ruins' : 'wrecks'][e.card]), t(e.deck), `${flav(e.deck, e.card)}${body}${tale(e.deck, e.card)}`, buttons);
export const sinceEvent = (): Entry[] => { const l = Sim.s.log, i = l.findLastIndex((x) => x.e === 'event'); return i < 0 ? [] : l.slice(i + 1); };
/** A card's story line: printed in Russian on the card (the rules), English from the locale. */
const flav = (k: keyof typeof D.flavor, id: string) => { const s = lang() === 'ru' ? D.flavor[k][id] : D.flavor[k][id] && t(`flavor.${k}.${id}`); return s ? `<p class="flav">${s}</p>` : ''; };
/** The tribe of the settlement numbered `n` in this game (numbered as they are found). */
export const tribeAt = (n: number) => { const x = Sim.s.settlements[n - 1]; return x ? pick(D.names.tribes[x.tribe]) : t('cards.no_settlement', { n }); };
/** What happens in the story as the effects play, under them. */
const tale = (k: 'event' | 'ruin' | 'wreck', id: string) => { const s = Texts.story(k, id); return s ? `<p class="flav tale">${s}</p>` : ''; };
export const eventCard = (id: string, more: string, buttons: string) => bigCard('event', id, pick(D.names.events[id]), '', `${flav('event', id)}<p>${Texts.event(id, 16, tribeAt)}</p>${tale('event', id)}${more}`, buttons);
