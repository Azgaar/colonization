/* The top line, the King's army box, the Governors sheet and the game menu. */
import { hasLoyalist, warForces } from '@col/engine';
import { $, cap, D, me, P, t } from '../data.ts';
import type { Entry } from '../sim.ts';
import { icon, mark } from '../icons.ts';
import { Places } from '../places.ts';
import { Dev, Sim } from '../sim.ts';
import { outlook } from '../forecast.ts';
import { S, U } from '../state.ts';
import { live, pages, year } from './notices.ts';
import { named } from './score.ts';
import { dial } from './kit.ts';
import { face } from './toasts.ts';
import { settings } from './settings.ts';
import { scoresTold } from './war.ts';
/** The King's panel, short: the Royal Army (the barracks and the hostile natives), then you against the King in all, as the war would come now.
 *  What your side is made of is one quiet line under it; what limits militia and mercenaries is in its tooltip. The loyalist, whom the King does not attack, sees the army only. */
function army() {
  const A = Places.army(), war = D.settings.war, mine = Places.homes(), rc = icon('redcoat', 16);
  const row = (k: string, v: string | number, why = '', cls = '') => `<dt class="${cls}"${why ? ` title="${why}"` : ''}>${k}</dt><dd class="${cls}"${why ? ` title="${why}"` : ''}>${v}</dd>`;
  const out = [row(t('top.barracks'), `${D.ref}${rc}`, t('top.barracks_why')),
    row(t('top.war_parties'), `+${A.hostile}${rc}`, t(war.nativeWarPath ? 'top.war_parties_why' : 'top.hostile_why', { n: war.hostileFrom, k: war.hostileCubes }))];
  if (A.loyal === me) return out.join('');
  const f = warForces(Sim.s, me), held = mine.reduce((n, c) => n + c.defence, 0), king = mine.reduce((n, c) => n + (A.per[c.cell] || 0) * war.refStrength, 0);
  const parts = [[f.agents, 'top.part_agents'], [f.militia.n, 'top.part_militia'], [f.mercenaries.n, 'top.part_mercenaries'], [f.braves * war.allyCubes, 'top.part_allies'], [held, 'top.part_colonies']] as const;
  const why = [t(`top.militia_by_${f.militia.by}`), t(`top.mercenaries_by_${f.mercenaries.by}`, { n: war.mercenaryGold })].join(' ');
  out.push(row(t('top.you_king'), `${f.total + held}${icon('power', 15)} / ${king}${icon('power', 15)}`, t('top.you_king_why'), 'sum'),
    `<dd class="mnote" title="${why}">${parts.filter(([n]) => n).map(([n, k]) => `${t(k)} ${n}`).join(' + ') || t('top.part_none')}</dd>`);
  return out.join('');
}
/** Who stands nearest the King by bells: the loyalist's and the next player's, or that the fewest are tied, and so nobody is the loyalist (it can change until the war). */
function fewest(loyal: number | null) {
  if (!hasLoyalist(Sim.s)) return '';
  const lo = D.players.map((p) => p.bells).sort((a, b) => a - b), bells = icon('bells', 15);
  if (loyal !== null) return `: ${t('top.loyalist_next', { n: D.players[loyal].bells, m: lo[1], bells })}`;
  return lo[0] === lo[1] && lo[0] < D.settings.war.bells ? ` (${t('top.loyalist_tie', { n: lo[0], bells })})` : '';
}
export function top() {
  const A = Places.army(), who = D.over ? null : Sim.busy ? D.turnOf : D.pending ? me : D.turnOf;
  $('date').innerHTML = `${dial(D.round)}<div><b>${D.year}</b></div><button class="king" data-king title="${t('ref')}">${icon('king', 30)}<span class="rl"><span>${t('top.tax_line')} <b>${D.tax}</b>${icon('gold', 17)}</span><span>${t('top.army_line')} <b>${A.ref}</b>${icon('redcoat', 22)}</span></span></button>`;
  $('purse').innerHTML = (['gold', 'bells', 'crosses'] as const).map((k) => `<span title="${t(k)}${k === 'crosses' ? `, ${t('top.most', { max: D.settings.crosses.max })}` : ''}">${icon(k, 26)}${P[k]}</span>`).join('');
  // The final scores wait until the war has been told siege by siege. Under each score, the bells: the race to the war, and to the loyalist's seat.
  const told = scoresTold(), vp = (i: number) => (told ? D.players[i]!.score : '?');
  $('court').innerHTML = D.players.map((_, i) => `<button class="${i === me ? 'me' : ''}${i === who ? ' now' : ''}" data-sheet data-hvp="${i}" aria-label="${Places.plain(i)}. ${t('vp')}: ${vp(i)}. ${t('bells')}: ${D.players[i]!.bells}${i === A.loyal ? `. ${t('top.likely_loyalist')}` : ''}">${Places.em(i, 38)}${i === A.loyal ? `<span class="loy" title="${t('top.likely_loyalist')}">${icon('king', 11)}</span>` : ''}<span><b>${icon('vp', 17)}${vp(i)}</b><small title="${t('bells')}">${icon('bells', 13)}${D.players[i]!.bells}</small></span></button>`).join('') + `<button class="gear book" data-guide title="${t('guide.almanac')} (F1)" aria-label="${t('guide.almanac')}">${mark('almanac', 22)}</button><button class="gear" data-menu title="${t('title.options')}" aria-label="${t('title.options')}">${mark('options', 22)}</button>`;
  $('king').hidden = !U.king || S.war >= 0 || !!S.card; $('king').innerHTML = `<h3>${t('top.estimate')}</h3><dl>${army()}</dl><p>${t('loyalist')}: <b>${A.loyal === null ? t('none') : Places.name(A.loyal)}</b>${A.loyal === me ? ` (${t('you')})` : ''}${fewest(A.loyal)}.</p>${hasLoyalist(Sim.s) ? `<p class="loyx">${t('top.loyalist_means', { loyal: D.settings.score.loyalistColony, patriot: D.settings.score.patriotColony, vp: icon('vp', 15), bells: icon('bells', 15) })}</p>` : ''}`;
  vpBox();
  $('sheet').className = `sheet${U.sheet ? ' on' : ''}`;
  $('sheet').innerHTML = `<button class="x" data-sheet>${t('close')}</button><h2>${t('rivals')}</h2>${D.players.map((p, i) => `<div class="riv${i === me ? ' me' : ''}"><span>${Places.name(i)}${i === me ? ` <small>(${t('you')})</small>` : ''}<small class="two-l"><span title="${t('top.agents')}">${icon('population', 15)}${p.agents}</span> <span title="${t('gold')}">${icon('gold', 15)}${p.gold}</span> <span title="${t('buildings')}">${icon('building', 15)}${p.buildings.length}</span> <span title="${t('fathers')}">${icon('fathers', 15)}${p.fathers.length}</span> <span title="${t('bells')}">${icon('bells', 15)}${p.bells}</span> <span title="${t('crosses')}">${icon('crosses', 15)}${p.crosses}</span></small></span><button class="v" data-vp="${i}" title="${t('vp')}">${icon('vp', 26)}${vp(i)}</button></div>`).join('')}${U.sheet && Dev.forecast ? foresight() : ''}${U.sheet ? chronicle() : ''}`;
}
/** One player's victory points, where they come from: shown while the pointer is on their emblem, or for the points clicked in the Governors sheet. */
function vpBox() {
  const box = $('vpbox');
  box.hidden = U.vp === null || S.war >= 0 || !!S.card || !scoresTold(); box.classList.toggle('by-sheet', U.sheet); if (U.vp !== null) box.innerHTML = points(U.vp);
}
// A mouse resting on an emblem shows that player's points; a click on it opens the Governors sheet. A touch has no hover: the sheet's points open the same box.
// The box comes and goes after a moment, so a pointer passing over the emblems does not flash it; once open, it follows from emblem to emblem at once.
let hover: ReturnType<typeof setTimeout> | undefined;
const hoverTo = (i: number | null) => { clearTimeout(hover); if (U.vp === i) return; const go = () => { U.vp = i; vpBox(); }; if (i !== null && U.vp !== null) go(); else hover = setTimeout(go, 300); };
$('court').addEventListener('pointerover', (e) => { const b = (e.target as Element).closest<HTMLElement>('[data-hvp]'); if (e.pointerType === 'mouse' && b) hoverTo(+b.dataset.hvp!); });
$('court').addEventListener('pointerout', (e) => { const b = (e.target as Element).closest('[data-hvp]'); if (e.pointerType === 'mouse' && b && !b.contains(e.relatedTarget as Node | null)) hoverTo(null); });
$('court').addEventListener('pointerdown', () => clearTimeout(hover));
/** The Chronicle: the notices of the game, a page per round, the latest first shown. */
function chronicle() {
  const all = pages(Sim.s.log as Entry[], live()).filter((p, i, l) => p.notes.some((n) => n.only !== 'toast') || i === l.length - 1);
  // A round just begun has nothing to tell yet: the Chronicle opens on the round before, and the new one is a page later.
  const told = (p: (typeof all)[number] | undefined) => !!p?.notes.some((n) => n.only !== 'toast'), latest = all.length > 1 && !told(all.at(-1)) ? all.length - 2 : all.length - 1;
  const i = Math.max(0, U.page === null ? latest : all.findIndex((p) => p.id === U.page)), pg = all[i];
  if (!pg) return '';
  const go = (k: number, back: boolean) => `<button data-page="${k === latest ? '' : all[k]?.id ?? ''}"${all[k] ? '' : ' disabled'} aria-label="${back ? t('top.earlier') : t('top.later')}">${mark(back ? 'earlier' : 'later', 18)}</button>`;
  const notes = pg.notes.filter((n) => n.only !== 'toast').map((n) => `<li class="toast on ${n.tone ?? ''}${n.slim ? ' slim' : ''}${n.cell === undefined ? '' : ' at'}"${n.cell === undefined ? '' : ` data-look="${n.cell}" title="${t('top.show_map')}"`}>${face(n)}</li>`).join('');
  return `<div class="chron"><h2>${t('log')}</h2><span class="pg">${go(i - 1, true)}<b>${pg.war ? t('war') : `${t('round')} ${pg.round}`}${pg.war ? '' : ` <small>${year(pg.round)}</small>`}</b>${go(i + 1, false)}</span></div><ul class="news">${notes || `<li class="none">${t('top.nothing_yet')}</li>`}</ul>`;
}
/** Where a governor's victory points come from, if the game ended now: each source with its count and rate, then the total. */
function points(i: number) {
  const p = D.players[i], sc = D.settings.score, part = (l: string) => p.parts.find((x) => x.label === l)?.value ?? 0, loyal = D.war?.loyalist === i;
  const rate = loyal ? sc.loyalistColony : sc.patriotColony;
  // Fathers may change how much gold a point costs (Jakob Fugger).
  const perGold = p.fathers.flatMap((f) => Sim.s.def.fathers[f].mods).reduce((n, m) => (m.mod === 'goldPerPoint' ? Math.min(n, m.value) : n), sc.goldPerPoint);
  const row = (ic: string, l: string, calc: string) => `<dt>${icon(ic, 18)}${cap(named(l))}</dt><dd class="calc">${calc}</dd><dd>${part(l)}</dd>`;
  const own = ['colonies', 'bells', 'agents', 'gold', 'crosses', 'buildings', 'fathers'];
  return `<h3>${Places.name(i)}</h3><dl>${row('colony', 'colonies', `${part('colonies') / rate} × ${rate}`)}${loyal ? '' : row('bells', 'bells', sc.bellsPerPoint > 1 ? `${p.bells} ÷ ${sc.bellsPerPoint}` : `${p.bells} × ${sc.perBell}`)}${row('population', 'agents', `${p.agents} ÷ ${sc.agentsPerPoint}`)}${row('gold', 'gold', `${p.gold} ÷ ${perGold}`)}${row('crosses', 'crosses', `${p.crosses} ÷ ${sc.crossesPerPoint}`)}${row('colony', 'buildings', `${p.buildings.length} × ${sc.building}`)}${row('fathers', 'fathers', `${p.fathers.length} × ${sc.father}`)}
${p.parts.filter((x) => !own.includes(x.label)).map((x) => `<dt>${cap(named(x.label))}</dt><dd class="calc"></dd><dd>${x.value}</dd>`).join('')}<dt class="sum">${icon('vp', 20)}${t('vp')}</dt><dd class="sum calc"></dd><dd class="sum">${p.score}</dd></dl><p>${t('top.vp_note')}</p>`;
}
/** The forecast (FR-U-15): expected scores, the likely loyalist, and how the shown player's colonies would fare in the war. Only worked out while the sheet is open. */
function foresight() {
  const o = outlook(); if (!o) return '';
  const pc = (x: number) => `${Math.round(x * 100)}%`;
  const rows = o.players.map((x, i) => `<div class="fc"><span>${Places.name(i)}${i === o.loyalist ? `<span class="loy" title="${t('top.likely_loyalist')}">${icon('king', 18)}</span>` : ''}</span><b title="${t('top.expected_final')}">≈ ${x.points}</b><span title="${t('top.chance_keep')}">${pc(x.keeps)}</span></div>`).join('');
  const cols = o.colonies.map((c, k) => `<div class="fc col"><span>${t('colony')} ${k + 1}</span><span title="${t('top.attack_defence')}">${c.now.attack}/${c.defence} · ${pc(c.now.hold)}</span><span title="${t('top.expected_war')}">${c.then.attack}/${c.defence} · ${pc(c.then.hold)}</span></div>`).join('');
  return `<h2 style="margin-top:20px">${t('top.forecast')}</h2><p class="fnote">${o.rounds ? t('top.war_expected', { warRound: o.warRound }) : t('top.war_comes')}</p>
<div class="fc head"><span></span><span>${t('top.score')}</span><span>${t('top.keeps_colony')}</span></div>${rows}
${cols ? `<div class="fc head"><span>${t('top.colonies')}</span><span>${t('top.now')}</span><span>${t('top.war')}</span></div>${cols}<p class="fnote">${t('top.attack_defence2')}</p>` : ''}`;
}
/** The game menu (the gear, or Esc): first what is done to the game itself, then how it is shown. */
export function menu() {
  $('menu').hidden = !U.menu;
  if (!U.menu) return;
  const act = (attr: string, name: string, off = false, why = '') => `<button ${attr}${off ? ` disabled title="${why}"` : ''}>${name}</button>`;
  $('menu').innerHTML = `<div class="do">${act('data-t-open="main"', t('top.main_menu'))}
${Sim.replay ? '' : `${act('data-save-file', t('top.save_file'))}
${act('data-auto="round"', t('top.automate_round'), !!D.over, t('hand.war_over'))}`}
${act('data-guide', t('guide.almanac'))}</div>${settings(true)}`;
}
