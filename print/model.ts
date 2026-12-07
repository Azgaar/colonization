/**
 * What the print build knows about the game: the rules (`rules/`, compiled), each card's printed text in Russian and English,
 * and where each picture is and which part of it a card shows. Nothing here is typed by hand that the rules already say:
 * a new card, a changed text or value comes through on the next `pnpm print`.
 */
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { type GameDef, loadRuleset } from "../packages/data/src/index.ts";
import { toId } from "../packages/data/src/import.ts";
import en from "../packages/web/locales/en.json" with { type: "json" };
import { COLONIAL } from "../packages/web/src/colonial.ts";
import { ICONS, iconize as emoji } from "../packages/web/src/icons.ts";
import { cardText } from "../packages/data/src/cardtext.ts";
import { FOCUS } from "./focus.ts";

export type Lang = "en" | "ru";
export const ROOT = fileURLToPath(new URL("..", import.meta.url)).replace(/\/$/, "");
export const R: GameDef = loadRuleset("board");
export const S = R.settings;
const EN = en as Record<string, string>;

export const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
export const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
export const L = (l: Lang, e: string, r: string) => (l === "ru" ? r : e);
export const name = (x: { en: string; ru: string }, l: Lang) => cap(l === "ru" ? x.ru : x.en);
export const nationName = (id: string, l: Lang) => (l === "ru" ? cap(R.nations[id]!.ru) : (COLONIAL[id] ?? R.nations[id]!.en));
export const year = (round: number) => S.rounds.firstYear + (round - 1) * S.rounds.yearStep;
/** Sentence with its full stop. */
export const stop = (s: string) => (/[.!?…]$/.test(s.trim()) ? s.trim() : `${s.trim()}.`);

/** Gold, bell and cross coins: how many of each value. */
export const COINS: Record<"gold" | "bells" | "crosses", Record<number, number>> = {
  gold: { 1: 28, 3: 12, 5: 20, 10: 8 },
  bells: { 1: 28, 3: 12, 5: 20 },
  crosses: { 1: 20, 3: 10, 5: 8 }
};
/** Ruin and wreck markers of each kind: 16 random tiles of 74 hold at most 8 ruins in 99.7 % of games and 8 wrecks in 99.1 %, all revealed and none taken. */
export const MARKERS = S.markers.ruin; // rules/settings.json `markers`; wrecks have as many
/** 10 mm cubes for the box. Population never grows, so the largest settlements on the map at once set the black cubes. */
const POPULATION = Object.values(R.tribes)
  .flatMap(t => Array<number>(t.copies).fill(t.population))
  .sort((a, b) => b - a)
  .slice(0, S.natives.maxSettlements)
  .reduce((a, b) => a + b, 0);
export const CUBES = {
  /** Of each resource colour: 5-player games peak near 28 of one colour. */
  resource: S.players.max * 6,
  /** Every player refuses every tax at the strongest King, every settlement at full hostility, and all their people join the King in the war;
   *  rounded to tens (5-player games at the strongest King peak near 249). Ship damage uses them too: it never peaks with all the rest. */
  red: Math.round((S.rounds.max * S.players.max * Math.max(...S.tax.kingPower) + S.natives.maxSettlements * S.natives.maxHostility + POPULATION) / 10) * 10,
  /** Settlement population only. */
  black: POPULATION
};

/* ---- symbols: emoji in the texts are drawn as the game's own icons ---- */
/** Emoji to icon tags: `<i class="ic" data-i="gold"></i>`, drawn by the page from one SVG sprite (so a PDF holds each icon once). */
export const icons = (html: string) =>
  emoji(
    html
      // a settlement called by its number ("🛖 3", on the events) is one icon, the number in it (page.ts)
      .replace(/🛖\s?([1-9])(?!\d)/gu, '<svg class="ic"><use href="#i-natives$1"/></svg>')
      .replace(/(\d) ПО(?![А-Яа-я])/g, "$1 🏅")
      .replace(/(\d) VP\b/g, "$1 🏅")
      // the English texts name icons as {gold}: each becomes its icon
      .replace(/\{(\w+)\}/g, (m, k: string) => (k === "vp" ? "🏅" : ICONS[k] ? `<svg class="ic"><use href="#i-${k}"/></svg>` : m)),
    k => `<svg class="ic"><use href="#i-${k}"/></svg>`
  )
    .replace(/️/g, "")
    // a number, its icon and the punctuation after it stay on one line
    .replace(/((?:[+−-]?\d+(?:[–-]\d+)?\s?)?(?:<svg class="ic"><use href="#i-\w+"\/><\/svg>\s?)+[,.;:!?)]*)/g, '<span class="nw">$1</span>');

/** A card's printed Russian text: options (➥) as a list, rolls (🎲) under their option, " / " between steps. */
function printedRu(s: string | undefined): Body {
  const body: Body = { steps: [], options: [] };
  if (!s) return body;
  const head: string[] = [];
  for (const raw of s.split("\n")) {
    const x = raw.trim();
    if (!x) continue;
    if (x.startsWith("➥")) {
      const t = x.slice(1).trim(),
        m = /^([^:(]+?)(\s*\([^)]*\))?\s*:\s*(.*)$/.exec(t);
      body.options.push(m ? { title: m[1]!, cost: m[2]?.trim().replace(/^\(|\)$/g, ""), text: m[3] ?? "", rolls: [] } : { title: t, text: "", rolls: [] });
    } else if (x.startsWith("🎲") && body.options.length) body.options[body.options.length - 1]!.rolls.push(x.replace(/^🎲\s*/, ""));
    else head.push(x);
  }
  body.steps = head
    .join(" ")
    .split(/\s?\/\s/)
    .map(p => p.trim())
    .filter(Boolean);
  return body;
}
/** The English of the same, read back from the rulebook's HTML (describe.ts writes it from the effects). */
function describedEn(html: string): Body {
  const body: Body = { steps: [], options: [] };
  const strip = (s: string) => s.replace(/<[^>]+>/g, "").trim();
  for (const m of html.matchAll(/<span>(.*?)<\/span>/g)) if (!html.includes('class="rolls"') || !m[0].includes("🎲")) body.steps.push(strip(m[1]!));
  for (const m of html.matchAll(/<p>(.*?)<\/p>/g)) body.steps.push(strip(m[1]!));
  for (const li of html.matchAll(/<li>([\s\S]*?)<\/li>/g)) {
    const x = li[1]!,
      title = /<b>(.*?)<\/b>/.exec(x)?.[1] ?? "",
      cost = /<span class="cost">\((.*?)\)<\/span>/.exec(x)?.[1],
      rolls = [...x.matchAll(/<span>(🎲[^<]*)<\/span>/g)].map(r => r[1]!.replace(/^🎲\s*/, "")),
      text = strip(x.replace(/<span class="rolls">[\s\S]*$/, "").replace(/<b>.*?<\/b>/, "").replace(/<span class="cost">.*?<\/span>/, "")).replace(/^:\s*/, "");
    body.options.push({ title, cost, text, rolls });
  }
  // event steps written as spans inside a list are not options
  if (!body.options.length && !body.steps.length) body.steps.push(strip(html));
  return body;
}
export interface Option {
  title: string;
  cost?: string;
  text: string;
  rolls: string[];
  /** Ruins and wrecks: the story before the rolls (or before the effect of a card with one outcome), and each roll's own story. */
  lead?: string;
  says?: Map<string, string>;
}
export interface Body {
  steps: string[];
  options: Option[];
}

/* ---- texts of each kind of card: all from the one source, packages/data/src/cardtext.ts ---- */
export const CT = cardText(R, EN);
const one = (s: string) => cap(s.trim().replace(/\.$/, ""));
export const T = {
  father: (f: GameDef["fathers"][string], l: Lang) => one(CT.father(f, l)),
  flavor: (kind: string, c: { id: string; flavor?: string }, l: Lang) => {
    const t = CT.flavor(kind, c, l);
    if (c.flavor && !t) throw new Error(`en.json: no flavor.${kind}.${c.id}`);
    return t;
  },
  /** What happens in the story as the effects play: printed under them. */
  story: (kind: string, c: { id: string; story?: string }, l: Lang) => {
    const t = CT.story(kind, c, l);
    if (c.story && !t) throw new Error(`en.json: no story.${kind}.${c.id}`);
    return t;
  },
  event: (e: GameDef["events"][string], l: Lang): Body => (l === "ru" ? printedRu(CT.event(e, l)) : describedEn(CT.event(e, l))),
  poi: (kind: "ruin" | "wreck", c: GameDef["ruins"][string], l: Lang): Body => (l === "ru" ? printedRu(CT.poi(kind, c, l)) : describedEn(CT.poi(kind, c, l))),
  tactic: (t: GameDef["tactics"][string], l: Lang) => CT.tactic(t, l)
};

/** Where the tribes live, in English (the rules name the region in Russian only). */
const REGION_EN: Record<string, string> = {
  inca: "The Andes",
  aztec: "Valley of Mexico",
  arawak: "Orinoco Basin",
  caribs: "Lesser Antilles",
  cherokee: "Appalachians",
  iroquois: "Great Lakes",
  sioux: "Great Plains",
  apache: "Southwest",
  tupi: "Atlantic Forest",
  mapuche: "Araucanía",
  comanche: "Comancheria",
  inuit: "The Arctic",
  pueblo: "Rio Grande"
};
const sheet = (f: string) => JSON.parse(readFileSync(`${ROOT}/rules/${f}.json`, "utf8")).rows as Record<string, any>[];
const REGION_RU = Object.fromEntries(sheet("indians").map(r => [toId(r.nickname), r.region as string]));
export const region = (id: string, l: Lang) => {
  const r = l === "ru" ? REGION_RU[id] : REGION_EN[id];
  if (!r) throw new Error(`print/model.ts: no ${l} region for tribe ${id}`);
  return r;
};

/* ---- pictures ---- */
export interface Art {
  src: string;
  /** Which point of the picture stays in view: percent across and down, as CSS object-position. */
  x: number;
  y: number;
  /** Enlargement, 1 = cover. */
  zoom: number;
}
const A = `${ROOT}/assets`,
  WEB = `${ROOT}/packages/web/art`;
const pick = (...files: string[]) => {
  const f = files.find(existsSync);
  if (!f) throw new Error(`no picture: ${files.join(" or ")}`);
  return f;
};
/** The designer's crop from the rules' image column ("File.png,x,y,zoom"), then this build's own (focus.ts), which wins. */
function fromRules(kind: string, id: string, image: string | undefined, dir: string, fallback: string[]): Art {
  const [file, x, y, z] = (image ?? "").split(",").map(s => s.trim());
  const src = pick(...(file ? [`${dir}/${file}`] : []), ...fallback);
  const f = FOCUS[`${kind}.${id}`];
  return {
    src,
    x: f?.[0] ?? Math.min(100, Math.max(0, Number(x ?? 50) || 50)),
    y: f?.[1] ?? Math.min(100, Math.max(0, Number(y ?? (kind === "tribe" ? 16 : 30)) || 30)),
    zoom: f?.[2] ?? (Number(z ?? 100) || 100) / 100
  };
}
const IMG: Record<string, Record<string, string>> = {};
for (const [k, f] of [
  ["agent", "agents"],
  ["agent", "sp-agents"],
  ["building", "buildings"],
  ["father", "fathers"],
  ["tribe", "indians"],
  ["nation", "europeans"]
] as const)
  for (const r of sheet(f)) (IMG[k] ??= {})[toId(r.nickname)] = r.image;

const BACKS = {
  event: "global-event-back.png",
  ruin: "burial-back.png",
  wreck: "wreck-back.png",
  tribe: "tribes-back.png",
  tactic: "kings-tactic-back.jpeg",
  agent: "agents-back.jpeg",
  father: "fathers-back.jpeg"
} as const;
export const art = {
  /** A deck's back picture, the whole card; none yet for a deck whose picture is still to be drawn (docs/art/backs.md). */
  back: (kind: keyof typeof BACKS): Art | undefined => {
    const src = `${A}/Backs/${BACKS[kind]}`;
    return existsSync(src) ? { src, x: 50, y: 50, zoom: 1 } : undefined;
  },
  agent: (id: string) => {
    const a = R.agents[id]!;
    const r = fromRules("agent", a.base, IMG.agent![id], `${A}/Agents`, [`${WEB}/agent/${a.base}.webp`]);
    // The rules' crop was set for the old full-height frame: here the window shows head to knees, so the height is this build's own.
    return FOCUS[`agent.${a.base}`] ? r : { ...r, y: 18, zoom: 1 };
  },
  /** War cards: each its own picture, as in the game. */
  war: (id: "brave" | "militia" | "mercenary") => {
    const f = FOCUS[`war.${id}`];
    const src = { brave: pick(`${A}/Agents/Brave.png`, `${WEB}/agent/brave.webp`), militia: pick(`${A}/Agents/Militia.png`, `${WEB}/agent/militia.webp`), mercenary: pick(`${A}/Agents/Mercenary.png`, `${WEB}/agent/mercenary.webp`) }[id];
    return { src, x: f?.[0] ?? 50, y: f?.[1] ?? 30, zoom: f?.[2] ?? 1 };
  },
  building: (id: string) => fromRules("building", id, IMG.building![id], `${A}/Buildings`, [`${WEB}/building/${id}.webp`]),
  /** Portraits: the face in the upper part, whatever crop the old frame used. */
  father: (id: string) => {
    const r = fromRules("father", id, IMG.father![id], `${A}/Founding Fathers`, [`${A}/Founding Fathers/${id.replace(/_/g, " ")}.png`, `${WEB}/father/${id}.webp`]);
    return FOCUS[`father.${id}`] ? r : { ...r, x: 50, y: 14, zoom: 1 };
  },
  /** The full portraits (square), centred: the card shows their whole height and the middle of their width. */
  tribe: (id: string) => {
    const r = fromRules("tribe", id, undefined, `${A}/Indians`, [`${A}/Indians/${id}.png`, `${WEB}/tribe/${id}.webp`]);
    return FOCUS[`tribe.${id}`] ? r : { ...r, x: 50, y: 50, zoom: 1 };
  },
  nation: (id: string) => fromRules("nation", id, IMG.nation![id], `${A}/Colony`, [`${WEB}/nation/${id}.webp`]),
  emblem: (id: string) => pick(`${WEB}/emblem/${id}.svg`),
  /** Events, ruins and wrecks: the game's own pictures. */
  scene: (kind: string, id: string) => {
    const f = FOCUS[`${kind}.${id}`];
    return { src: pick(`${WEB}/event/${id}.webp`), x: f?.[0] ?? 50, y: f?.[1] ?? (kind === "event" ? 40 : 22), zoom: f?.[2] ?? 1 };
  },
  role: (id: string) => pick(`${A}/Roles/${id}.png`, `${WEB}/role/${id}.webp`),
  /** The King's tactics: each its own picture; the Royalist painting for one that has none yet. */
  tactic: (id: string): Art => {
    const f = FOCUS[`tactic.${id}`];
    const src = [`${A}/Tactics/${id}.png`, `${WEB}/tactic/${id}.webp`].find(existsSync);
    return { src: src ?? pick(`${A}/Roles/royalist.png`, `${WEB}/role/royalist.webp`), x: f?.[0] ?? 50, y: f?.[1] ?? 30, zoom: f?.[2] ?? 1 };
  },
  file: (rel: string) => pick(`${A}/${rel}`)
};
/** A picture as an <img> that covers its box, kept on its focus point. */
export const img = (a: Art, cls = "art") =>
  `<img class="${cls}" src="${encodeURI(`file://${a.src}`)}" style="object-position:${a.x}% ${a.y}%;${a.zoom !== 1 ? `transform:scale(${a.zoom});transform-origin:${a.x}% ${a.y}%;` : ""}" alt="">`;
export const url = (f: string) => `url('${encodeURI(`file://${f}`)}')`;

/* ---- counts ---- */
export const count = <V>(o: Record<string, V>, f: (x: V) => boolean = () => true) => Object.values(o).filter(f).length;
export const sum = <V>(o: Record<string, V>, f: (x: V) => number) => Object.values(o).reduce((n, x) => n + f(x), 0);
/** The nations' colours, each shared by two nations (S-1), in the rules' order. */
export const COLOURS = [...new Set(Object.values(R.nations).map(n => n.color))];
export const nationsOf = (c: string) => Object.values(R.nations).filter(n => n.color === c);
