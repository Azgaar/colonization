/* Card texts: what every card says comes from one source, packages/data/src/cardtext.ts, which the printed cards and the rulebook
 * use too. Here they are only drawn: their icons as the game's, sized for the screen. */
import { cardText, type GameDef } from '@col/data';
import en from '../locales/en.json' with { type: 'json' };
import { D, lang } from './data.ts';
import { eduIcon, icon, iconize, ICONS } from './icons.ts';
import { t } from './i18n.ts';
import { Sim } from './sim.ts';
let made: { def: GameDef; ct: ReturnType<typeof cardText> } | null = null;
/** The cards' texts for the rules in play. */
const CT = () => (made?.def === Sim.s.def ? made.ct : (made = { def: Sim.s.def, ct: cardText(Sim.s.def, en) }).ct);
const L = () => (lang() === 'ru' ? 'ru' : 'en');
export const draw = (s: string, size = 16) => iconize(s.replace(/\{(\w+)\}/g, (_: string, k: string) => icon(k, size)).replace(/(\d) ПО(?![А-Яа-я])/g, (_: string, n: string) => `${n} ${icon('vp', size)}`).replace(/<\/?i>/g, ''), (k) => icon(k, size)).replace(/ ?\/ /g, '. ').replace(/\.\. /g, '. ').replace(/👨🏻‍🌾|\uFE0F/gu, '').trim();
/** Which settlement the natives stir in (`{natives} 1`, printed `🛖 1`): named by its tribe when the game knows it. */
const stir = (s: string, tribe?: (n: number) => string | undefined) => (tribe ? s.replace(/(\{natives\}|🛖) (\d)/gu, (m: string, k: string, n: string) => { const x = tribe(+n); return x ? `${k} <b>${x}</b>` : m; }) : s);
/** The English of an event is a sentence to a step, each in a <span>: read here as one paragraph. */
const flat = (s: string) => s.replace(/<\/span><span>/g, ' ').replace(/<\/?span>/g, '');
export const Texts = {
  father: (id: string, n: number) => draw(CT().father({ id }, L()), n),
  event: (id: string, n: number, tribe?: (n: number) => string | undefined) => draw(stir(flat(CT().event(Sim.s.def.events[id], L())), tribe), n),
  region: (id: string) => CT().region({ id }, L()),
  tactic: (id: string, n = 15) => draw(CT().tactic(Sim.s.def.tactics[id], L()), n),
  /** What happens in the story as a card's effects play, printed under them (plain text). */
  story: (kind: 'event' | 'ruin' | 'wreck', id: string) => { const d = Sim.s.def, c = kind === 'event' ? d.events[id] : d[kind === 'ruin' ? 'ruins' : 'wrecks'][id]; return c ? CT().story(kind, c, L()) : ''; },
  /** A ruin's or wreck's whole card, its options and rolls a line each. */
  poi: (kind: 'ruin' | 'wreck', id: string, n: number) => draw(CT().poi(kind, Sim.s.def[kind === 'ruin' ? 'ruins' : 'wrecks'][id], L()), n).replace(/\n/g, '<br>'),
};
/** A card line in words, for a tooltip: its icons named. */
const words = (s: string) => s.replace(/<[^>]+>/g, '').replace(/\{(\w+)\}/g, (m: string, k: string) => (ICONS[k] ? t(ICONS[k].tooltip) : m)).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
/** What an agent can do, in signs (the hand, the pier, lists): its card's lines, in words, as the tooltip. */
export const traits = (id: string) => {
  const a = Sim.s.def.agents[id], tip = CT().agent(a, L()).map(words).join('; ');
  return CT().agentShort(a, L()).filter(Boolean).map((x) => `<span class="trt" title="${tip}">${draw(x, 15)}</span>`);
};
/** What an agent can do, as its card says it, "action: effect" (the Almanac). */
export const talent = (id: string) => CT().agent(Sim.s.def.agents[id], L()).map((x) => draw(x, 15));
export const trait = (c: string) => `${eduIcon(D.agents[c].edu)} ${traits(c).join(' ')}`;
/** What a building does: its card's lines. */
export const work = (id: string) => CT().building(Sim.s.def.buildings[id], L()).map((x) => draw(x, 15)).join('<br>');
