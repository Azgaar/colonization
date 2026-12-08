/* What happened, as large cards to read. */
import { hasLoyalist } from '@col/engine';
import { art, D, me, pick, t } from '../data.ts';
import { icon } from '../icons.ts';
import { Places } from '../places.ts';
import { Sim, type Entry } from '../sim.ts';
import { lang } from '../i18n.ts';
import { fx } from '../sound.ts';
import { X } from '../state.ts';
import { Texts } from '../texts.ts';
import { all, eventCard, lastPoi, poiCard, poiDef, rollOf } from './cards.ts';
import { bigCard, btn, dice, name } from './kit.ts';
import { Toast } from './toasts.ts';
import { hush, lines } from './notices.ts';
import { banner, card, colorOf, fight, flip, lines as sides, men, stage } from './siege.ts';
/** What the player got: gold, bells, crosses and agents. */
const gains = (l: Entry[]): string[] => l.filter((e) => e.p === me && ['gold', 'bells', 'crosses'].includes(e.e)).map((e) => Places.plus(e.n, e.e)).concat(l.filter((e) => e.p === me && e.e === 'gainAgent').map((e) => pick(D.agents[e.agent])));
/** The war begins: who sides with the King, and who rises against him. */
const warStart = (e: Entry) => {
  // Why the war began: a governor rang the bells of liberty, or the King would wait no longer; and who sides with him.
  const rebels: number[] = e.rebels ?? [], bells: number[] = e.bells ?? [], list = (l: string[]) => new Intl.ListFormat(lang(), { type: 'conjunction' }).format(l);
  const why = e.reason === 'bells' && rebels.length ? t('war.declared', { who: list(rebels.map((p) => name(p))), n: `${Math.max(...rebels.map((p) => bells[p] ?? 0))} ${icon('bells', 16)}` }) : t('war.king_moves', { year: D.year });
  const side = e.loyalist === null ? t(e.tie ? 'war.no_loyalist_tie' : 'war.no_loyalist') : t('war.loyalist_why', { who: name(e.loyalist) });
  return `<p class="wwhy">${why}</p><p class="wwhy">${side}</p>`;
};
/** The King's tactic, drawn from its deck: the top card lifts off and turns over; under it, the army it leads. */
const tacticDraw = (e: Entry) => {
  const left = Math.min(5, Math.max(1, Object.keys(D.names.tactics).length - 1)), back = `<i class="tback">${icon('king', 34)}</i>`;
  return `<article class="rc war tdraw"><div class="in"><div class="tstage"><div class="tdeck">${back.repeat(left)}</div>`
    + `<div class="tcard">${back}<div class="tfront"><img class="tpic" src="${art.tactic(e.tactic)}" alt=""><b>${pick(D.names.tactics[e.tactic])}</b><span class="rule"></span><p>${Texts.tactic(e.tactic)}</p></div></div></div>`
    + `<h2>${t('tactic')}</h2><div class="rule"></div><div class="tx"><p class="tarmy">${men(Math.min(e.pool, 10))}<b>${e.pool}</b>${t('war.redcoats_n', { n: e.pool })}</p></div><div class="bts">${btn(t('reports.continue'), 'data-ok', 'go')}</div></div></article>`;
};
/** The King's letter, on the tax card of the round before rounds 3, 5 and 8 and the last: what he makes of his colonies. Then what to weigh before paying or refusing,
 *  every round: when the war comes, how hard it would hit your colonies now, who stands nearest the King's side by bells, and that a governor with no colony scores nothing. */
const LETTERS: Record<number, string> = { 3: '3', 5: '5', 8: '8' };
export function crown() {
  const max = D.settings.rounds.max, next = D.round + 1, key = next === max ? 'last' : next < max ? LETTERS[next] : undefined;
  const letter = key ? `<h3>${t('lore.title')}</h3><p class="flav">${t(`lore.king_${key}`)}</p>` : '';
  // The players with this many bells, you named as such.
  const bells = D.players.map((p) => p.bells), most = Math.max(...bells), fewest = Math.min(...bells);
  const who = (n: number) => new Intl.ListFormat(lang(), { type: 'conjunction' }).format(D.players.flatMap((_, i) => (bells[i] === n ? [i === me ? t('you') : name(i)] : [])));
  const w = Places.threat(), power = (n: number) => `${n} ${icon('power', 16)}`, clues: string[] = [];
  if (most > 0) clues.push(t('lore.bells', { who: who(most), n: `${most} ${icon('bells', 16)}`, war: D.settings.war.bells, max }));
  if (!w.loyal && w.king > 0) clues.push(t('lore.threat', { n: power(w.king), m: power(w.defence) }));
  if (hasLoyalist(Sim.s)) clues.push(t('decisions.tax_bells', { bells: icon('bells', 16), who: who(fewest), m: fewest }));
  if (Places.homes().length <= 1) clues.push(t('top.vp_note'));
  return { letter, clues: clues.length ? `<ul class="clues">${clues.map((c) => `<li>${c}</li>`).join('')}</ul>` : '' };
}
/** A fight the player was in, after the dice: the other side's agents turn over one by one, then the dice and what came of it. */
const fought = (e: Entry) => {
  const att = e.p === me, foe: number | null = att ? e.defender : e.p, my: string[] = att ? e.a : e.d, their: string[] = att ? e.d : e.a;
  const mine = att ? e.attack : e.defence, theirs = att ? e.defence : e.attack;
  // An agent's strength in this fight, as the engine counted it.
  const power = (ex: typeof mine, k: string) => ex.parts.find((q: { label: string }) => q.label === k)?.value ?? 0;
  const v = e.target === 'settlement' ? D.settlements.find((q) => q.cell === e.cell) : undefined;
  // The attacker's agent was seen when the attack began; the rest turn over.
  const seen = att ? 0 : 1, turning = their.length - seen, late = `style="--late:${(turning * 0.26 + 0.5).toFixed(2)}s"`;
  const won = e.hits > 0, word = att ? (won ? 'battle.won' : 'battle.repulsed') : won ? 'battle.lost' : 'battle.held';
  const left = banner(colorOf(me), '', name(me), mine.total, false, sides(mine));
  const right = banner(foe === null ? '#6b4a2b' : colorOf(foe), foe === null ? `<img class="screst" src="${v ? art.tribe(v.tribe) : ''}" alt="">` : '', foe === null ? (v ? pick(D.names.tribes[v.tribe]) : '') : name(foe), theirs.total, false, sides(theirs), turning ? late : '', {
    // Before their cards turn: their effects and the agent seen, the rest still a question.
    total: theirs.parts.filter((q: { label: string }) => !D.agents[q.label] && q.label !== 'cards').reduce((n: number, q: { value: number }) => n + q.value, 0) + (seen ? power(theirs, their[0]!) : 0),
    hidden: true, lines: sides(theirs.parts.filter((q: { label: string }) => !D.agents[q.label] && q.label !== 'cards')),
  });
  // Continue comes with the verdict, so it is not clicked before the result is seen.
  const center = `<div class="slate" ${late}>${e.dice.length ? dice(e.dice) : ''}<b class="sverd ${(att ? won : !won) ? 'good' : 'bad'}">${t(word)}</b>${btn(t('reports.continue'), 'data-ok', 'go')}</div>`;
  return stage(fight(e.target, e.cell, e.defender), left, my.map((k) => card(k, { w: 62, power: power(mine, k) })).join(''), center, right, their.map((k, i) => (i < seen ? card(k, { w: 62, power: power(theirs, k) }) : flip(foe, k, 62, power(theirs, k), 'turn', i - seen))).join(''));
};
export function results(l: Entry[]): string {
  // A raid at the end of the log may still wait for the player's choice, then for the goods paid one by one: what it takes is told once paid.
  const k = Sim.s.pending?.kind, open = (k === 'raid' || k === 'payResource') && l.at(-1) === Sim.s.log.at(-1);
  const { by, ref, tribes: tr } = lines(l, open), tribes = tr.map(({ v, p, what, lost }) => `<li class="tr"><img class="chf" src="${art.tribe(v.tribe)}" alt=""><span><b>${pick(D.names.tribes[v.tribe])}</b> ${what} <b class="pl">${name(p)}</b>${lost ? `<span>${lost}</span>` : ''}</span></li>`);
  const rows = [...by].map(([p, xs]) => `<li><b class="pl">${name(p)}</b><span>${xs.join(', ')}</span></li>`).join('');
  return rows || tribes.length || ref ? `<ul class="who">${rows}${tribes.join('')}${ref ? `<li><span class="kg">${icon('king', 22)}</span><b>${t('ref')}</b><span>${Places.plus(ref, 'redcoat', 17)}</span></li>` : ''}</ul>` : '';
}
/** Turn news from the engine into large cards to read. The short notices are told apart (notices.ts). */
export function report(l: Entry[]) {
  l.forEach((e, i) => {
    const after = l.slice(i + 1);
    // The event that is asking a question right now shows itself.
    if (e.e === 'event') { const stop = after.findIndex((x) => ['round', 'tax', 'event'].includes(x.e)), got = stop < 0 ? after : after.slice(0, stop); if (!(Sim.mine() && D.event === e.id)) X.reports.push({ big: true, html: eventCard(e.id, results(got), btn(t('reports.continue'), 'data-ok', 'go')) }); }
    if (e.e === 'poi' && e.p === me && !after.some((x) => x.e === 'poi')) { const roll = after.find((x) => x.e === 'roll'), g = gains(after); if (Sim.kind() !== 'nodeChoice') X.reports.push({ big: true, html: poiCard(e, `<p>${all(poiDef(e).do)}</p>${g.length || roll ? `<p class="bigp">${roll ? `${dice([roll.die], [])} ` : ''}${g.join(', ')}</p>` : ''}`, btn(t('reports.continue'), 'data-ok', 'go')) }); }
    // A choice is told again only when a die decided it: otherwise its card already said what it does.
    // A choice that cost the player an agent (fleeing an ambush) says which one: the card only said "the top agent".
    if (e.e === 'choice' && e.p === me) { const q = lastPoi(), till = after.findIndex((x) => ['play', 'event', 'round', 'poi'].includes(x.e)), lost = (till < 0 ? after : after.slice(0, till)).filter((x) => x.e === 'removed' && x.p === me).map((x) => x.card as string); if (q && lost.length && !after.some((x) => x.e === 'roll')) X.reports.push({ big: true, html: poiCard(q, `<h3>${t('reports.lost_agent', { n: lost.length })}</h3><div class="cds">${lost.map((k) => card(k, { w: 90 })).join('')}</div>`, btn(t('reports.continue'), 'data-ok', 'go')) }); }
    if (e.e === 'choice' && e.p === me) { const roll = after.find((x) => x.e === 'roll'), q = lastPoi(), o = q && poiDef(q).do.flatMap((n) => (n.n === 'choice' ? n.options : [])).find((x) => x.id === e.option), hit = roll && rollOf(o?.do)?.table.find((x) => roll.die <= x.max); if (q && o && roll && !after.some((x) => x.e === 'poi')) X.reports.push({ big: true, html: poiCard(q, `<h3>${pick([o.en, o.ru])}</h3><p class="bigp">${dice([roll.die], [])} ${(hit ? all(hit.do) : all(o.do)) || t('cards.nothing')}</p>`, btn(t('reports.continue'), 'data-ok', 'go')) }); }
    if (e.e === 'combat' && (e.p === me || e.defender === me)) X.reports.push({ big: true, after: null, html: fought(e) });
    if (e.e === 'war') X.reports.push({ big: true, after: () => fx('reveal', 0.6), html: bigCard('war', e.reason === 'bells' ? 'art/role/rivalry.webp' : 'art/role/royalist.webp', t('war'), `${D.year}`, warStart(e), btn(t('reports.continue'), 'data-ok', 'go')) }, { big: true, html: tacticDraw(e) });
  });
}
/** Reports and notifications that no longer matter: after undo, a skipped round, a new game. */
export function clearNews() { X.reports = []; X.key = ''; hush(); Toast.clear(); }
