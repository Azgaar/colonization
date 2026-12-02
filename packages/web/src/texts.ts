/* Card texts. Russian is printed in the rules (rules/, compiled to texts.json), English is written here. */
import texts from '../../data/generated/texts.json' with { type: 'json' };
import { D, lang, pick, t, table } from './data.ts';
import type { Pair } from './view.ts';
import { eduIcon, icon, iconize } from './icons.ts';
import { Places } from './places.ts';
/** Card texts as printed, from the spreadsheet: `father.<id>`, `event.<id>`, `ruin.<id>`… */
const PRINTED: Record<string, string> = texts;
const TACTIC: Record<string, Pair> = table('tactic');
const draw = (s: string, size = 16) => iconize(s.replace(/\{(\w+)\}/g, (_: string, k: string) => icon(k, size)).replace(/(\d) ПО(?![А-Яа-я])/g, (_: string, n: string) => `${n} ${icon('vp', size)}`).replace(/<\/?i>/g, ''), (k) => icon(k, size)).replace(/ ?\/ /g, '. ').replace(/\.\. /g, '. ').replace(/👨🏻‍🌾|\uFE0F/gu, '').trim();
/** A card's text: Russian as printed in the workbook, other languages from the locale files. */
const raw = (key: string) => (lang() === 'ru' && PRINTED[key] ? PRINTED[key] : t(key));
const text = (key: string, size: number) => draw(raw(key), size);
/** Which settlement the natives stir in (`{natives} 1`, printed `🛖 1`): named by its tribe when the game knows it. */
const stir = (s: string, tribe?: (n: number) => string | undefined) => (tribe ? s.replace(/(\{natives\}|🛖) (\d)/gu, (m: string, k: string, n: string) => { const x = tribe(+n); return x ? `${k} <b>${x}</b>` : m; }) : s);
export const Texts = { father: (id: string, n: number) => text(`father.${id}`, n), event: (id: string, n: number, tribe?: (n: number) => string | undefined) => draw(stir(raw(`event.${id}`), tribe), n), tactic: (id: string) => pick(TACTIC[id] || ['', '']) };
/* What an agent is good at, from its modifiers: each talent in signs, with its meaning in words as its tooltip (the signs alone name only the icons). */
export function traits(id: string) {
  const out: [string, string][] = [], n = (x: number) => (x > 0 ? `+${x}` : `${x}`), name = (k: string) => t(`icon.${k}`), or = (l: string[]) => l.join(t('input.or'));
  const sword = { infantry: 0, ship: 0 };
  for (const m of D.agents[id].mods) {
    if (m.mod === 'production') out.push([`${n(m.add)} ${m.icons ? m.icons.map((i) => icon(Places.ico(i), 15)).join('') : icon('anyResource', 15)}${m.terrain ? icon(m.terrain, 15) : ''}`, t('texts.tip_gather', { n: n(m.add), what: m.icons ? or([...new Set(m.icons.map((i) => name(Places.ico(i))))]) : name('anyResource'), where: m.terrain ? t('texts.tip_on', { x: name(m.terrain) }) : '' })]);
    if (m.mod === 'move') out.push([`${n(m.add)} ${icon('move', 15)}`, `${n(m.add)} ${name('move')}`]);
    if (m.mod === 'combat' && m.terrain && !m.vs) out.push([`${n(m.add)} ${icon('power', 14)}${icon(m.terrain, 15)}`, `${n(m.add)} ${name('power')}${t('texts.tip_on', { x: name(m.terrain) })}`]);
    if (m.mod === 'combat') sword[m.token] += m.vs || m.terrain ? 0 : m.add;
    if (m.mod === 'cost') out.push([`${m.add} ${m.of === 'hire' ? icon('gold', 15) : icon('timber', 15)}`, t(m.of === 'hire' ? 'texts.tip_hire' : 'texts.tip_build', { n: m.add })]);
    if (m.mod === 'sellPrice') out.push([`${n(m.add)} ${icon('gold', 15)} ${t('texts.per_good')}`, `${n(m.add)} ${name('gold')} ${t('texts.per_good')}`]);
    if (m.mod === 'bombard') out.push([t('texts.bombards'), t('texts.bombards')]);
  }
  // Gathering only: said once, after the gathering bonus if there is one.
  if (D.agents[id].mods.some((m) => m.mod === 'onlyProduce')) { const i = out.findIndex(([x]) => x.includes('ic-anyResource')); if (i >= 0) out[i] = [`${out[i][0]} ${t('texts.only')}`, `${out[i][1]}; ${t('texts.tip_only')}`]; else out.push([`${icon('anyResource', 15)} ${t('texts.only')}`, t('texts.tip_only')]); }
  if (sword.infantry) out.unshift([`+${sword.infantry} ${icon('power', 14)}`, t('texts.tip_power', { n: sword.infantry })]); else if (sword.ship) out.unshift([`+${sword.ship} ${icon('power', 14)}${icon('ship', 15)}`, t('texts.tip_power_ship', { n: sword.ship })]);
  const q = (x: string) => x.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  return out.map(([html, tip]) => `<span class="trt" title="${q(tip)}">${html}</span>`);
}
export const trait = (c: string) => `${eduIcon(D.agents[c].edu)} ${traits(c).join(' ')}`;
/** What a building does, in signs: schools show who may enter ▸ what they become (DD-75). */
export const work = (id: string) => { const b = D.buildings[id], w = b.work; if (b.storage) return `+${b.storage} ${t('texts.places')}`; if (b.defence) return `+${b.defence} ${icon('power', 14)}${id === D.settings.raid.stoppedBy ? `, ${t('texts.no_raids')}` : id === D.settings.raid.keptBy ? `, ${t('texts.keeps_buildings')}` : ''}`; if (!w) return ''; if (w.kind === 'ocean') return `2 ${icon('food', 16)}`; if (w.kind === 'sell') return w.amount > 1 ? t('texts.sells', { n: w.amount }) : t('texts.sells_1'); if (w.kind === 'market') return t('texts.sells_any'); if (w.kind === 'repair') return t('texts.full_repair'); if (w.kind === 'teach') return `${b.edu ? eduIcon(b.edu) : icon('population', 15)} ▸ ${icon(w.maxEdu === 2 ? 'eduHigher' : 'eduBasic', 15)}`; return `${w.consumes ? `${w.consumes.amount}${icon(w.consumes.res, 16)} ▸ ` : ''}${w.amount}${icon(Places.ico(w.icon), 16)}`; };
