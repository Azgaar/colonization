/* The Almanac (FR-U-20), F1, the book in the top line or the game menu: the rulebook's chapters, its advice and glossary, and every card of the game, with a search over all of it.
 * Every number comes from the rules being played, so a changed ruleset reads true here as well. The rulebook's text: rulebook/src (taken by rulebook/web.ts);
 * the cards: the rules themselves, the English said in full as the rulebook does (rulebook/describe.ts), the Russian as printed, and how each card works in full (rulebook/rulings.json). */
import { getPath, type AgentDef, type GameDef } from '@col/data';
import book from '../generated/rulebook.json' with { type: 'json' };
import printedTexts from '../../../data/generated/texts.json' with { type: 'json' };
import rulingsJson from '../../../../rulebook/rulings.json' with { type: 'json' };
import { describe } from '../../../../rulebook/describe.ts';
import { $, art, cap, D, lang, pick, t } from '../data.ts';
import { eduIcon, icon, SHAPES } from '../icons.ts';
import { Sim } from '../sim.ts';
import { Texts, trait, work } from '../texts.ts';
import { all, costs, table } from './cards.ts';
import { esc } from './md.ts';

/** A page of the Almanac. `meta` is the line under its name; `of` and `at` send it to a heading of another page (a rulebook chapter's parts). */
interface Entry { id: string; title: string; body: () => string; /** What the search reads, when not the whole page. */ text?: () => string; img?: string; sub?: string; meta?: string[]; head?: string; imp?: boolean; ruling?: string; of?: string; at?: number }
/** A shelf of pages: `tiles` shows them as cards with pictures, `toc` as a list. */
interface Group { id: string; title: string; lead?: string; img?: string; look: 'tiles' | 'toc' | 'glossary'; shape?: 'tall' | 'square' | 'wide' | 'sign'; entries: Entry[]; rules?: boolean }

/** Open, the page shown (a shelf's id, or a page's), what is searched for, and the shelf folded in the index though it is shown. */
const G = { open: false, at: 'book', q: '', shut: '' };
export const openGuide = (at = G.at) => { G.open = true; G.at = at; guide(); };
export const guideOpen = () => G.open;


/* ---- words and signs ---- */
const PRINTED = printedTexts as Record<string, string>;
const RULINGS = rulingsJson as Record<string, { en: string; ru: string }>;
type Book = { chapters: { title: string; lead: string; img: string; part: string; html: string }[]; glossary: [string, string][]; refs: Record<string, { lead?: string; head?: string }> };
const BOOK = book as unknown as Record<'en' | 'ru', Book>;
/** The emoji of the rulebook and the printed cards, drawn as the game's icons. */
const EMOJI = new Map(Object.entries({
  '🟡': 'gold', '🔔': 'bells', '✝️': 'crosses', '✝': 'crosses', '🟥': 'redcoat', '🟦': 'food', '🟫': 'timber', '🟩': 'crops', '🟧': 'goods', '⬜': 'silver',
  '🐟': 'food', '🪵': 'timber', '🌿': 'crops', '📦': 'goods', '🪙': 'silver', '🗡️': 'power', '🗡': 'power', '💢': 'hostility', '📖': 'eduBasic', '🎓': 'eduHigher', '👒': 'eduNone',
  '💨': 'move', '🎲': 'die', '⛵': 'ship', '♟️': 'pawn', '♟': 'pawn', '👥': 'population', '🏅': 'vp',
}));
const EMOJI_RE = new RegExp([...EMOJI.keys()].sort((a, b) => b.length - a.length).join('|'), 'gu');
const iconize = (s: string, size = 17) => s
  .replace(/(\d) ПО(?![А-Яа-я])/g, '$1 🏅')
  .replace(/\{(\w+)\}/g, (m, k: string) => (SHAPES[k] ? icon(k, size) : m))
  .replace(EMOJI_RE, (e) => icon(EMOJI.get(e)!, size))
  .replace(/\uFE0F/g, '');
/** A sentence closed with a full stop. */
const stop = (s: string) => (!s.trim() || /[.!?…:]$/.test(s.trim()) ? s.trim() : `${s.trim()}.`);
const plain = (html: string) => html.replace(/<\/(p|li|h\d|td|th|dd|dt|div)>|<br>/g, ' ').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&quot;/g, '"').replace(/\s+/g, ' ').trim();
/** For the search: lower case, no accents, ё as е (the length stays, so a found place can be shown). */
const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/ё/g, 'е');
const link = (id: string, label: string) => `<button class="lk" data-guide-at="${id}">${label}</button>`;
const p = (s: string) => (s ? `<p>${s}</p>` : '');
/** A card's story line: printed in Russian on the card, English from the locale. */
const flavor = (k: 'father' | 'event' | 'ruin' | 'wreck', id: string) => { const s = D.flavor[k][id] && (lang() === 'ru' ? D.flavor[k][id] : t(`flavor.${k}.${id}`)); return s ? `<p class="flav">${esc(s)}</p>` : ''; };

/** A value of the rules as the rulebook names it (`<rv p="…">`): a path into the rules, or one worked out from them. */
function value(R: GameDef, path: string): string {
  const S = R.settings, n = (o: object) => Object.keys(o).length, list = (xs: (string | number)[]) => new Intl.ListFormat(lang(), { type: 'conjunction' }).format(xs.map(String));
  const scoring = () => list(Object.values(R.fathers).filter((f) => f.mods.some((m) => m.mod === 'pointsPerAlliance' || m.mod === 'pointsPerPatriotColony')).map((f) => cap(pick(f))));
  const V: Record<string, () => unknown> = {
    'year.first': () => S.rounds.firstYear, 'year.last': () => S.rounds.firstYear + (S.rounds.max - 1) * S.rounds.yearStep, 'year.step': () => S.rounds.yearStep,
    'deck.min': () => Math.min(...Object.values(R.nations).map((x) => x.deck.length)), 'deck.max': () => Math.max(...Object.values(R.nations).map((x) => x.deck.length)),
    'warehouse.full': () => S.warehouse.base + (R.buildings.warehouse?.storage ?? 0),
    'tax.first': () => S.tax.track.findIndex((x) => x > 0) + 1, 'tax.track': () => S.tax.track.join(' · '), 'tax.round4': () => S.tax.track[3],
    'success': () => list(S.combat.successFaces), 'success.ru': () => list(S.combat.successFaces),
    'agents.native': () => Object.values(R.agents).reduce((k, a) => k + (a.kind === 'native' ? a.copies : 0), 0),
    'hostility.calm': () => S.activation.giftMaxHostility + 1, 'hostility.raidFrom': () => S.activation.raidMinHostility,
    'events.count': () => n(R.events), 'ruins.count': () => n(R.ruins), 'wrecks.count': () => n(R.wrecks), 'fathers.count': () => n(R.fathers),
    'fathers.points': scoring, 'fathers.points.ru': scoring,
  };
  let v: unknown;
  try { v = V[path] ? V[path]() : getPath(R, path); } catch { v = undefined; }
  return Array.isArray(v) ? v.join(' · ') : v === undefined || v === null || typeof v === 'object' ? '?' : String(v);
}
/** The two tables the rulebook's chapters hold, from the rules being played. */
function bookTable(R: GameDef, k: string): string {
  if (k === 'resources') return `<table><thead><tr><th>${t('guide.g_resources')}</th><th>${t('guide.from')}</th><th class="num">${icon('gold', 16)}</th></tr></thead><tbody>${Object.values(R.resources).map((r) => `<tr><td>${icon(r.id, 17)} ${esc(cap(pick(r)))}</td><td>${sources(R, r.id).map(([, n]) => n).join(', ')}</td><td class="num">${r.price}</td></tr>`).join('')}</tbody></table>`;
  if (k === 'terrain') return `<table><thead><tr><th>${t('terrain')}</th><th>${t('guide.gives')}</th><th>${t('guide.to_enter')}</th><th>${t('defence')}</th></tr></thead><tbody>${Object.values(R.terrain).map((x) => `<tr><td>${icon(x.id, 17)} ${esc(cap(pick(x)))}</td><td>${x.yields.map((y) => icon(y, 17)).join(' ') || '—'}</td><td>${x.move === 'all' ? t('guide.all_left') : `${x.move} ${icon('move', 16)}`}</td><td>${x.defence ? `+${x.defence} ${icon('power', 15)}` : '—'}</td></tr>`).join('')}</tbody></table>`;
  return '';
}
/** Where a resource comes from: the land that gives it and the buildings that make it, as [page, name]. */
const sources = (R: GameDef, r: string): [string, string][] => [
  ...Object.values(R.terrain).filter((x) => x.yields.includes(r as never)).map((x): [string, string] => [`terrain.${x.id}`, esc(cap(pick(x)))]),
  ...Object.values(R.buildings).filter((b) => b.work?.kind === 'produce' && b.work.icon === r).map((b): [string, string] => [`buildings.${b.id}`, esc(cap(pick(b)))]),
];
/** A rulebook text with its values and icons. */
const filled = (R: GameDef, html: string) => iconize(html.replace(/<rv-table of="(\w+)"><\/rv-table>/g, (_, k: string) => bookTable(R, k)).replace(/<rv p="([\w.]+)"><\/rv>/g, (_, k: string) => `<b class="val">${esc(value(R, k))}</b>`));
/** A rulebook chapter cut at its headings: what comes before the first, then each heading with what follows it. */
function cut(html: string): { title: string; html: string }[] {
  const tpl = document.createElement('template');
  tpl.innerHTML = html;
  const out = [{ title: '', html: '' }];
  for (const el of [...tpl.content.children].flatMap((e) => (e.classList.contains('cols') ? [...e.children] : [e]))) {
    if (el.tagName === 'H3') out.push({ title: el.innerHTML, html: '' });
    else out.at(-1)!.html += el.outerHTML;
  }
  return out;
}

/* ---- the shelves ---- */
let built: { key: string; groups: Group[]; hay: Map<string, string> } | null = null;
/** Every shelf and page, built once for each language and ruleset. */
function shelves(): Group[] {
  const R = Sim.s.def, key = `${lang()}|${R.rulesetHash}`;
  if (built?.key === key) return built.groups;
  const ru = lang() === 'ru', B = BOOK[ru ? 'ru' : 'en'], E = describe(R), S = R.settings, ic = (n: string, s = 17) => icon(n, s);
  const name = (x: { en: string; ru: string }) => esc(cap(pick(x)));
  const printed = (k: string) => (PRINTED[k] ? iconize(stop(cap(PRINTED[k]))) : '');
  const cards = (n: number) => t('guide.cards', { n });
  const ref = (k: string) => { const r = B.refs[k] ?? {}; return { ...r, lead: r.lead && filled(R, r.lead) }; };
  const groups: Group[] = [];

  // The rulebook's chapters and its advice.
  const chapters = B.chapters.filter((c) => c.part === B.chapters[0].part), advice = B.chapters.find((c) => c.part !== B.chapters[0].part);
  const rulebook: Entry[] = [];
  chapters.forEach((c, i) => {
    const parts = cut(c.html), id = `book.${i}`;
    rulebook.push({ id, title: c.title, sub: filled(R, c.lead), img: c.img, body: () => filled(R, c.html), text: () => `${c.lead} ${filled(R, parts[0].html)}` });
    // Each heading of a chapter is found on its own, and opens the chapter there.
    parts.slice(1).forEach((x, k) => rulebook.push({ id: `${id}.${k}`, of: id, at: k, title: `${c.title} · ${x.title}`, body: () => filled(R, x.html) }));
  });
  groups.push({ id: 'book', title: t('guide.g_book'), look: 'toc', rules: true, entries: rulebook });
  if (advice) groups.push({ id: 'advice', title: advice.title, lead: filled(R, advice.lead), img: advice.img, look: 'toc', rules: true, entries: cut(advice.html).filter((x) => x.title).map((x, k) => ({ id: `advice.${k}`, title: x.title, body: () => filled(R, x.html) })) });

  // The cards.
  const unique = (a: AgentDef) => (a.nation ? t('guide.unique_of', { nation: pick(D.names.nations[a.nation]) }) : '');
  const agent = (a: AgentDef, head?: string): Entry => ({
    id: `agents.${a.id}`, title: name(a), img: art.agent(a.id), sub: `${a.price === null ? '' : `${a.price}${ic('gold', 15)} · `}${trait(a.id)}`, head,
    meta: [a.price === null ? '' : `${a.price} ${ic('gold')}`, eduIcon(a.edu), a.unique ? unique(a) : cards(a.copies)].filter(Boolean),
    ruling: `agent.${a.base}`,
    body: () => p((ru ? printed(`agent.${a.base}`) : iconize(stop(E.talent(a.mods)))) || t('guide.no_talent')),
  });
  const byPrice = (a: AgentDef, b: AgentDef) => (a.price ?? 0) - (b.price ?? 0) || pick(a).localeCompare(pick(b), lang());
  const A = Object.values(R.agents), war = S.war, special = ref('specialAgents').head;
  const warCard = (id: string, img: string, title: string, meta: string[], text: string): Entry => ({ id: `agents.${id}`, title, img, head: special, meta, body: () => p(text) });
  groups.push({ id: 'agents', title: t('guide.g_agents'), lead: ref('agents').lead, look: 'tiles', shape: 'tall', entries: [
    ...A.filter((a) => a.kind === 'common').sort(byPrice).map((a) => agent(a, ref('agents').head)),
    ...A.filter((a) => a.unique).sort(byPrice).map((a) => agent(a, ref('nationAgents').head)),
    ...A.filter((a) => a.kind === 'native').map((a) => agent(a, special)),
    warCard('brave', 'art/agent/brave.webp', t('guide.brave'), [cards(S.natives.maxSettlements)], t('guide.brave_text', { n: war.allyCubes, power: ic('power') })),
    warCard('militia', art.agent('militia'), t('guide.militia'), [`1 ${ic('bells')}`, cards(war.militiaCards)], t('guide.militia_text', { power: ic('power'), bells: ic('bells') })),
    warCard('mercenary', art.agent('mercenary'), t('guide.mercenary'), [`${war.mercenaryGold} ${ic('gold')}`, cards(war.mercenaryCards)], t('guide.mercenary_text', { n: war.mercenaryGold, power: ic('power'), gold: ic('gold') })),
  ] });
  groups.push({ id: 'buildings', title: t('guide.g_buildings'), lead: ref('buildings').lead, look: 'tiles', shape: 'square', entries: Object.values(R.buildings).sort((a, b) => Number(a.improvement) - Number(b.improvement) || a.timber - b.timber).map((b): Entry => ({
    id: `buildings.${b.id}`, title: name(b), img: art.building(b.id), sub: work(b.id), imp: b.improvement, ruling: `building.${b.id}`,
    meta: [`${b.timber} ${ic('timber')}`, b.work?.kind === 'teach' ? t('guide.student', { edu: b.edu ? eduIcon(b.edu) : t('guide.anyone') }) : b.work ? t('guide.worker', { edu: eduIcon(b.edu) }) : t('guide.no_worker'), cards(b.copies)],
    body: () => p(ru ? printed(`building.${b.id}`) : iconize(stop(E.work(b)))) + (b.requires ? p(t('guide.needs', { b: link(`buildings.${b.requires}`, name(R.buildings[b.requires])) })) : ''),
  })) });
  groups.push({ id: 'fathers', title: t('guide.g_fathers'), lead: ref('fathers').lead, look: 'tiles', shape: 'tall', entries: Object.values(R.fathers).sort((a, b) => a.bells - b.bells || pick(a).localeCompare(pick(b), lang())).map((f): Entry => ({
    id: `fathers.${f.id}`, title: name(f), img: art.father(f.id), sub: `${f.bells} ${ic('bells', 15)}`, ruling: `father.${f.id}`,
    meta: [`${f.bells} ${ic('bells')}`, t(`guide.cat_${f.category}`)],
    body: () => `${flavor('father', f.id)}${p(stop(Texts.father(f.id, 17)))}`,
  })) });
  const event = (id: string) => (ru ? p(Texts.event(id, 17)) : iconize(E.event(R.events[id] as never)).replace(/<span>/g, '<p>').replace(/<\/span>/g, '</p>'));
  groups.push({ id: 'events', title: t('guide.g_events'), lead: ref('events').lead, look: 'tiles', shape: 'wide', entries: Object.values(R.events).map((e): Entry => ({ id: `events.${e.id}`, title: name(e), img: `art/event/${e.id}.webp`, ruling: `event.${e.id}`, body: () => `${flavor('event', e.id)}${event(e.id)}` })) });
  for (const k of ['ruins', 'wrecks'] as const) {
    const kind = k === 'ruins' ? 'ruin' : 'wreck';
    groups.push({ id: k, title: t(`guide.g_${k}`), lead: ref('ruins').lead, look: 'tiles', shape: 'wide', entries: Object.values(R[k]).map((c): Entry => ({
      id: `${k}.${c.id}`, title: name(c), img: `art/event/${c.id}.webp`, ruling: `${kind}.${c.id}`,
      body: () => {
        const opts = c.do.flatMap((n) => (n.n === 'choice' ? n.options : []));
        return `${flavor(kind, c.id)}${p(cap(all(c.do)))}${table(c.do)}${opts.length ? `<ul class="opts">${opts.map((o) => { const k2 = costs(o.cost); return `<li><b>${esc(pick([o.en, o.ru]))}</b>${k2 ? ` <small>${k2}</small>` : ''}: ${all(o.do) || (table(o.do) ? '' : t('cards.nothing'))}${table(o.do)}</li>`; }).join('')}</ul>` : ''}`;
      },
    })) });
  }
  groups.push({ id: 'nations', title: t('guide.g_nations'), lead: ref('nations').lead, look: 'tiles', shape: 'wide', entries: Object.values(R.nations).sort((a, b) => a.stars - b.stars).map((n): Entry => {
    const own = n.deck.map((id) => R.agents[id]).find((a) => a?.unique), deck = n.deck.map((id) => R.agents[id]).filter((a) => a && !a.unique);
    return { id: `nations.${n.id}`, title: esc(pick(D.names.nations[n.id])), img: art.nation(n.id), sub: '★'.repeat(n.stars), meta: [`<span class="stars">${'★'.repeat(n.stars)}<i>${'★'.repeat(Math.max(0, 5 - n.stars))}</i></span>`, `<span class="emb" style="background:${n.color}"><img src="${art.emblem(n.id)}" alt=""></span>`],
      body: () => `${p(`<b>${t('guide.start_agents')}:</b> ${[own, ...deck].filter((a): a is AgentDef => !!a).map((a) => link(`agents.${(a.unique ? a : A.find((x) => x.kind === 'common' && x.base === a.base) ?? a).id}`, name(a))).join(', ')}`)}${own ? p(`${link(`agents.${own.id}`, `<b>${name(own)}</b>`)} ${eduIcon(own.edu)}: ${(ru ? printed(`agent.${own.base}`) : iconize(stop(E.talent(own.mods)))) || t('guide.no_talent')}`) : ''}` };
  }) });
  groups.push({ id: 'tribes', title: t('guide.g_tribes'), lead: ref('tribes').lead, look: 'tiles', shape: 'square', entries: Object.values(R.tribes).sort((a, b) => a.terrain.localeCompare(b.terrain) || pick(a).localeCompare(pick(b), lang())).map((x): Entry => {
    const loot = x.loot.gold ? `${x.loot.gold} ${ic('gold')}` : `${x.loot.amount ?? 0} ${ic(x.loot.res ?? 'goods')}`;
    return { id: `tribes.${x.id}`, title: name(x), img: art.tribe(x.id), sub: `${ic(x.terrain, 15)} ${name(R.terrain[x.terrain])}`, ruling: `tribe.${x.id}`,
      meta: [`${ic('population')} ${x.population}`, `${ic('hostility')} ${x.hostility}`, `${t('loot')} ${loot}`, cards(x.copies)],
      body: () => p(`${t('terrain')}: ${link(`terrain.${x.terrain}`, `${ic(x.terrain)} ${name(R.terrain[x.terrain])}`)}`) };
  }) });
  groups.push({ id: 'tactics', title: t('guide.g_tactics'), look: 'toc', entries: Object.values(R.tactics).map((x): Entry => ({ id: `tactics.${x.id}`, title: name(x), sub: iconize(esc(Texts.tactic(x.id))), ruling: `tactic.${x.id}`, body: () => p(iconize(stop(ru ? Texts.tactic(x.id) : E.tactic(x)))) })) });
  groups.push({ id: 'terrain', title: t('guide.g_terrain'), look: 'tiles', shape: 'sign', entries: Object.values(R.terrain).map((x): Entry => {
    const tribes = Object.values(R.tribes).filter((r) => r.terrain === x.id);
    return { id: `terrain.${x.id}`, title: name(x), img: x.id, sub: x.yields.map((y) => ic(y, 15)).join(' ') || '—',
      meta: [`${t('guide.gives')} ${x.yields.map((y) => ic(y)).join(' ') || '—'}`, `${t('guide.to_enter')} ${x.move === 'all' ? t('guide.all_left') : `${x.move} ${ic('move')}`}`, `${t('defence')} ${x.defence ? `+${x.defence} ${ic('power')}` : '—'}`],
      body: () => (tribes.length ? p(`${t('guide.g_tribes')}: ${tribes.map((r) => link(`tribes.${r.id}`, name(r))).join(', ')}`) : '') };
  }) });
  groups.push({ id: 'resources', title: t('guide.g_resources'), look: 'tiles', shape: 'sign', entries: Object.values(R.resources).map((r): Entry => ({
    id: `resources.${r.id}`, title: name(r), img: r.id, sub: `${r.price} ${ic('gold', 15)}`, meta: [`${t('guide.start_price')} ${r.price} ${ic('gold')}`],
    body: () => { const s = sources(R, r.id); return s.length ? p(`${t('guide.from')}: ${s.map(([id, n]) => link(id, n)).join(', ')}`) : ''; },
  })) });
  groups.push({ id: 'glossary', title: t('guide.g_glossary'), look: 'glossary', entries: B.glossary.map(([term, def], k): Entry => ({ id: `glossary.${k}`, title: filled(R, term), body: () => p(filled(R, def)) })) });
  built = { key, groups, hay: new Map() };
  return groups;
}

/* ---- the search ---- */
const words = (q: string) => norm(q).split(/\s+/).filter(Boolean);
/** The pages that have every word searched for, those named by it first; with the place each was found. */
function hits(q: string): { e: Entry; g: Group; near: string }[] {
  const w = words(q), out: { e: Entry; g: Group; near: string; rank: number }[] = [];
  if (!w.length) return [];
  for (const g of shelves()) for (const e of g.entries) {
    let text = built!.hay.get(e.id);
    if (text === undefined) built!.hay.set(e.id, (text = plain(`${e.sub ?? ''} ${(e.text ?? e.body)()} ${e.ruling && RULINGS[e.ruling] ? RULINGS[e.ruling][lang() === 'ru' ? 'ru' : 'en'] : ''}`)));
    const title = norm(plain(e.title)), body = norm(text);
    if (!w.every((x) => title.includes(x) || body.includes(x) || norm(g.title).includes(x))) continue;
    const at = Math.max(0, body.indexOf(w.find((x) => body.includes(x)) ?? '')), near = text && !w.every((x) => title.includes(x)) ? `${at > 30 ? '…' : ''}${text.slice(Math.max(0, at - 30), at + 70)}…` : '';
    out.push({ e, g, near, rank: w.every((x) => title.includes(x)) ? (title.startsWith(w[0]) ? 0 : 1) : 2 });
  }
  return out.sort((a, b) => a.rank - b.rank).slice(0, 80);
}
/** Marks the words searched for in a page. */
function mark(root: HTMLElement, q: string) {
  const w = words(q).filter((x) => x.length > 1).map((x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  if (!w.length) return;
  const re = new RegExp(w.join('|'), 'gi'), walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), nodes: CharacterData[] = [];
  while (walk.nextNode()) nodes.push(walk.currentNode as CharacterData);
  for (const n of nodes) {
    if (!n.data.match(re)) continue;
    const s = document.createElement('span');
    s.innerHTML = esc(n.data).replace(re, (m) => `<mark>${m}</mark>`);
    n.replaceWith(...s.childNodes);
  }
}

/* ---- the pages ---- */
const find = (id: string) => { for (const g of shelves()) { if (g.id === id) return { g, e: null }; const e = g.entries.find((x) => x.id === id); if (e) return { g, e }; } return null; };
const pic = (g: Group, src: string, cls: string) => (g.shape === 'sign' ? `<span class="${cls} sign">${icon(src, 64)}</span>` : `<img class="${cls} ${g.shape ?? ''}" src="${src}" alt="" loading="lazy">`);
function shelf(g: Group): string {
  const top = `${g.img ? `<img class="banner" src="${g.img}" alt="">` : ''}<h2>${esc(g.title)}</h2>${g.lead ? `<p class="lead">${iconize(g.lead)}</p>` : ''}`;
  const shown = g.entries.filter((e) => !e.of);
  if (g.look === 'glossary') return `${top}<dl class="gloss">${shown.map((e) => `<dt>${e.title}</dt><dd>${e.body()}</dd>`).join('')}</dl>`;
  if (g.look === 'toc') return `${top}<div class="toc">${shown.map((e) => `<button data-guide-at="${e.id}"><b>${e.title}</b>${e.sub ? `<small>${g.id === 'book' ? iconize(e.sub) : e.sub}</small>` : ''}</button>`).join('')}</div>`;
  let head: string | undefined;
  return `${top}<div class="tiles ${g.shape ?? ''}">${shown.map((e) => {
    const h = e.head !== head ? `<h3>${esc((head = e.head) ?? '')}</h3>` : '';
    return `${h}<button class="tile${e.imp ? ' imp' : ''}" data-guide-at="${e.id}">${e.img ? pic(g, e.img, 'ti') : ''}<b>${e.title}</b>${e.sub ? `<small>${e.sub}</small>` : ''}</button>`;
  }).join('')}</div>`;
}
function page(g: Group, e: Entry): string {
  const shown = g.entries.filter((x) => !x.of), i = shown.indexOf(e), prev = shown[i - 1], next = shown[i + 1];
  const r = e.ruling && RULINGS[e.ruling], how = r ? `<div class="ruling"><h4>${t('guide.ruling')}</h4><p>${iconize(r[lang() === 'ru' ? 'ru' : 'en'])}</p></div>` : '';
  const crumb = `<button class="crumb" data-guide-at="${g.id}">${esc(g.title)}</button>`;
  const head = g.id === 'book'
    ? `${e.img ? `<img class="banner" src="${e.img}" alt="">` : ''}${crumb}<h2>${e.title}</h2>${e.sub ? `<p class="lead">${iconize(e.sub)}</p>` : ''}`
    : `<header class="ce${e.img ? ` ${g.shape}` : ''}">${e.img ? pic(g, e.img, 'pic') : ''}<div>${crumb}<h2>${e.title}</h2>${e.meta?.length ? `<p class="meta">${e.meta.map((m) => `<span>${m}</span>`).join('')}</p>` : ''}</div></header>`;
  const step = (x: Entry | undefined, back: boolean) => (x ? `<button class="${back ? 'pv' : 'nx'}" data-guide-at="${x.id}"><small>${back ? '‹' : '›'}</small> ${x.title.replace(/<[^>]+>/g, '')}</button>` : '<span></span>');
  return `${head}<div class="body">${e.body()}${how}</div><nav class="pn">${step(prev, true)}${step(next, false)}</nav>`;
}
/** The index on the left: the shelves, or what was found. */
function index(): string {
  if (G.q.trim()) {
    const h = hits(G.q);
    return h.length ? h.map(({ e, g, near }) => `<button class="hit${e.id === G.at ? ' on' : ''}" data-guide-at="${e.id}"><b>${e.title.replace(/<svg[\s\S]*?<\/svg>/g, '')}</b><small>${esc(g.title)}${near ? ` · ${esc(near)}` : ''}</small></button>`).join('') : `<p class="none">${t('guide.no_results')}</p>`;
  }
  // An accordion: the shelf shown opens on its pages, with the subheadings its cards have.
  const at = G.at.split('.')[0], here = find(G.at)?.e?.of ?? G.at;
  return shelves().map((g, i, l) => {
    const open = g.id === at && G.shut !== g.id;
    let head: string | undefined;
    const pages = open ? `<div class="sub" role="group">${g.entries.filter((e) => !e.of).map((e) => `${e.head !== head && (head = e.head) ? `<small class="sh">${esc(head)}</small>` : ''}<button class="${e.id === here ? 'on' : ''}"${e.id === here ? ' aria-current="page"' : ''} data-guide-at="${e.id}">${e.title}</button>`).join('')}</div>` : '';
    return `${i && g.rules !== l[i - 1].rules ? '<hr>' : ''}<button class="shelf${g.id === at ? ' on' : ''}" aria-expanded="${open}"${g.id === G.at ? ' aria-current="page"' : ''} data-guide-at="${g.id}"><span>${esc(g.title)}</span><i class="chev" aria-hidden="true"></i></button>${pages}`;
  }).join('');
}
const showIndex = () => { const n = $('guide').querySelector('nav.ix'); if (n) { n.innerHTML = index(); n.classList.toggle('hits', !!G.q.trim()); } };

let shown = '';
/** The Almanac over the table: the search and the index on the left, the page on the right. Esc or the cross closes it. */
export function guide() {
  const el = $('guide');
  el.hidden = !G.open;
  if (!G.open) { shown = ''; return; }
  const key = `${G.at}|${lang()}|${Sim.s.def.rulesetHash}`;
  if (key === shown) return;
  shown = key;
  const f = find(G.at) ?? find('book')!, target = f.e?.of ? find(f.e.of)! : f, typing = document.activeElement?.matches('[data-guide-q]');
  el.innerHTML = `<div class="gd" role="dialog" aria-label="${t('guide.almanac')}"><aside><input class="gq" type="search" data-guide-q placeholder="${t('guide.search')}" aria-label="${t('guide.search')}" value="${esc(G.q)}"><nav class="ix${G.q.trim() ? ' hits' : ''}">${index()}</nav></aside>
<article data-shelf="${target.g.id}">${target.e ? page(target.g, target.e) : shelf(target.g)}</article>
<button class="x" data-guide-close>${t('close')}</button></div>`;
  const a = el.querySelector('article')!, input = el.querySelector<HTMLInputElement>('[data-guide-q]')!;
  el.querySelector('nav.ix .sub .on')?.scrollIntoView({ block: 'nearest' });
  if (G.q.trim()) mark(a, G.q);
  a.scrollTop = 0;
  if (f.e?.of && f.e.at !== undefined) a.querySelectorAll('.body h3')[f.e.at]?.scrollIntoView({ block: 'start' });
  else if (G.q.trim()) a.querySelector('mark')?.scrollIntoView({ block: 'center' });
  if (typing || (!target.e && G.at === 'book' && matchMedia('(pointer: fine)').matches)) { input.focus(); input.setSelectionRange(input.value.length, input.value.length); }
}
const close = () => { G.open = false; guide(); };

document.addEventListener('click', (e) => {
  const t = e.target as HTMLElement, q = (s: string) => t.closest<HTMLElement>(s);
  let x: HTMLElement | null;
  if ((x = q('[data-guide]'))) { e.stopPropagation(); openGuide(x.dataset.guide || undefined); }
  // A shelf's name opens it; on its own page, it folds and unfolds it.
  else if ((x = q('[data-guide-at]'))) { const to = x.dataset.guideAt!; if (x.classList.contains('shelf') && to === G.at) { G.shut = G.shut === to ? '' : to; showIndex(); } else { G.at = to; G.shut = ''; guide(); } }
  else if (q('[data-guide-close]') || (G.open && t === $('guide'))) close();
}, true);
document.addEventListener('input', (e) => { const x = e.target as HTMLInputElement; if (!x.matches?.('[data-guide-q]')) return; G.q = x.value; showIndex(); });
// F1 opens and closes the Almanac anywhere; Esc empties the search, then closes it. Enter in the search opens the first page found.
document.addEventListener('keydown', (e) => {
  if (e.key === 'F1') { e.preventDefault(); G.open = !G.open; guide(); }
  else if (e.key === 'Escape' && G.open) { e.stopImmediatePropagation(); if (G.q && (e.target as HTMLElement).matches?.('[data-guide-q]')) { G.q = ''; (e.target as HTMLInputElement).value = ''; showIndex(); } else close(); }
  else if (e.key === 'Enter' && G.open && (e.target as HTMLElement).matches?.('[data-guide-q]')) { const h = hits(G.q)[0]; if (h) { G.at = h.e.id; guide(); } }
}, true);
// While it is open, the game's own keys (the cards' numbers, Enter) stay out of it.
document.addEventListener('keydown', (e) => { if (G.open) e.stopPropagation(); });
