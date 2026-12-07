/**
 * The rulebook, Russian and English, built from the rules (`rules/`, compiled by `pnpm rules:build`).
 * Sources: rulebook/src/<lang>.html. Every number of the rules is written there as `<rv p="settings.tax.track"></rv>` (or a computed key, see VALUES),
 * and every generated part as `<rv-table of="agents"></rv-table>`; this fills them in and stops on anything it does not know, so no value is typed by hand.
 * Symbols are written as emoji in the sources and card texts, and drawn here as the game's own icons (packages/web/src/shapes.ts).
 * Output: rulebook/dist/<lang>.html, opened in a browser and printed from there (rulebook.css sets the pages).
 * Usage: pnpm rulebook [en|ru]
 */
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { type GameDef, getPath, loadRuleset } from "../packages/data/src/index.ts";
import en from "../packages/web/locales/en.json" with { type: "json" };
import { COLONIAL } from "../packages/web/src/colonial.ts";
import { iconize as emoji, ICONS, shape } from "../packages/web/src/icons.ts";
import { cardText, warLine } from "../packages/data/src/cardtext.ts";
import { RES } from "../packages/data/src/describe.ts";
import { ornamentsCss } from "./ornaments.ts";
import { bundleArt } from "../print/web/bundle.ts";
import { COLOR, eventBody, type Ink, poiBody } from "../print/cards.ts";
import { COINS, CUBES, MARKERS, T } from "../print/model.ts";
import rulings from "./rulings.json" with { type: "json" };

type Lang = "en" | "ru";
const at = (p: string) => fileURLToPath(new URL(p, import.meta.url));
const R: GameDef = loadRuleset("board");
const S = R.settings;
const EN = en as Record<string, string>;
/** Every card's text, from the one source the game and the printed cards use too. */
const CT = cardText(R, EN);
const ART = "../../packages/web/art";
const EDU = ["👒", "📖", "🎓"];
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const name = (x: { en: string; ru: string }, l: Lang) => esc(cap(l === "ru" ? x.ru : x.en));
/** A nation by its colony's name, as in the game. */
const nation = (n: GameDef["nations"][string], l: Lang) => (l === "ru" ? name(n, l) : esc(COLONIAL[n.id] ?? n.en));
const L = (l: Lang, e: string, r: string) => (l === "ru" ? r : e);
const year = (round: number) => S.rounds.firstYear + (round - 1) * S.rounds.yearStep;
const count = <T>(o: Record<string, T>, f: (x: T) => boolean = () => true) => Object.values(o).filter(f).length;
const sum = <T>(o: Record<string, T>, f: (x: T) => number) => Object.values(o).reduce((n, x) => n + f(x), 0);

/* ---- the game's icons in place of the emoji ---- */
const svg = (k: string) => `<svg class="ic ic-${k}" viewBox="0 0 24 24" aria-hidden="true">${shape(k)}</svg>`;
/** The emoji of a text drawn as the game's icons; also the game texts' {icon} tokens and "N ПО" (victory points). */
const iconize = (html: string) =>
  emoji(
    html
      .replace(/(\d) ПО(?![А-Яа-я])/g, "$1 🏅")
      .replace(/\{(\w+)\}/g, (m, k: string) => (k === "vp" ? "🏅" : ICONS[k] ? `⁣${k}⁣` : m)),
    svg
  )
    .replace(/⁣(\w+)⁣/g, (_, k: string) => svg(k))
    .replace(/️/g, "");

/** Events, ruins and wrecks are laid out as on the printed cards (print/cards.ts); their icons are drawn with the rest of the page. */
const INK: Ink = {
  // a number, its icons and the punctuation after them stay on one line, as on the cards
  tx: s =>
    emoji(esc(s).replace(/&lt;(\/?)(i|b)&gt;/g, "<$1$2>"), k => `{${k}}`)
      .replace(/️/g, "")
      .replace(/((?:[+−-]?\d+(?:[–-]\d+)?\s?)?(?:\{\w+\}\s?)+[,.;:!?)]*)/g, '<span class="nw">$1</span>'),
  ic: k => `{${k}}`
};

/* ---- values that are not a single path of the rules ---- */
const VALUES: Record<string, () => string | number> = {
  "year.first": () => S.rounds.firstYear,
  "year.last": () => year(S.rounds.max),
  "year.step": () => S.rounds.yearStep,
  "tiles.total": () => R.tiles.length,
  "tiles.used": () => S.map.size ** 2,
  "map.cells": () => S.map.size * 3,
  "agents.common": () => sum(R.agents, a => (a.kind === "common" ? a.copies : 0)),
  "agents.nation": () => sum(R.agents, a => (a.kind === "nation" ? a.copies : 0)),
  "agents.native": () => sum(R.agents, a => (a.kind === "native" ? a.copies : 0)),
  "agents.types": () => count(R.agents, a => a.kind === "common"),
  "nations.count": () => count(R.nations),
  "deck.min": () => Math.min(...Object.values(R.nations).map(n => n.deck.length)),
  "deck.max": () => Math.max(...Object.values(R.nations).map(n => n.deck.length)),
  /** The starting decks' size: one number when every nation starts alike. */
  "deck.sizes": () => deckSizes(" or "),
  "deck.sizes.ru": () => deckSizes(" или "),
  "buildings.basic": () => count(R.buildings, b => !b.improvement),
  "buildings.improvements": () => count(R.buildings, b => b.improvement),
  "buildings.basicCopies": () => Object.values(R.buildings).find(b => !b.improvement)!.copies,
  "warehouse.full": () => S.warehouse.base + (R.buildings.warehouse?.storage ?? 0),
  "fathers.count": () => count(R.fathers),
  "events.count": () => count(R.events),
  "ruins.count": () => count(R.ruins),
  "wrecks.count": () => count(R.wrecks),
  "tactics.count": () => count(R.tactics),
  "tribes.count": () => count(R.tribes),
  success: () => S.combat.successFaces.join(" and "),
  "success.ru": () => S.combat.successFaces.join(" и "),
  "tax.track": () => S.tax.track.join(" · "),
  "tax.first": () => S.tax.track.findIndex(x => x > 0) + 1,
  "tax.round4": () => S.tax.track[3]!,
  "hostility.calm": () => S.activation.giftMaxHostility + 1,
  "hostility.raidFrom": () => S.activation.raidMinHostility,
  "fathers.points": () => list(scoringFathers("en"), " and "),
  "fathers.points.ru": () => list(scoringFathers("ru"), " и ")
};
/** "A, B and C". */
const list = (xs: string[], and: string) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")}${and}${xs.at(-1)}`);
function deckSizes(or: string) {
  const n = Object.values(R.nations).map(x => x.deck.length), lo = Math.min(...n), hi = Math.max(...n);
  return lo === hi ? `${lo}` : `${lo}${or}${hi}`;
}
/** The Founding Fathers who add points of their own at the end. */
function scoringFathers(l: Lang) {
  return Object.values(R.fathers)
    .filter(f => f.mods.some(m => m.mod === "pointsPerAlliance" || m.mod === "pointsPerPatriotColony"))
    .map(f => cap(l === "ru" ? f.ru : f.en));
}
function value(p: string): string {
  if (VALUES[p]) return String(VALUES[p]!());
  let v: unknown;
  try {
    v = getPath(R, p);
  } catch {
    throw new Error(`<rv p="${p}">: no such value in the rules`);
  }
  if (v === undefined) throw new Error(`<rv p="${p}">: no such value in the rules`);
  if (Array.isArray(v)) return v.join(" · ");
  if (typeof v === "number" && v < 0) return `−${-v}`; // a minus sign, not a hyphen
  if (typeof v === "object" && v) throw new Error(`<rv p="${p}">: a group of values, not one`);
  return String(v);
}

/* ---- generated parts: card references, tables, the map ---- */
type Card = { id: string; en: string; ru: string; flavor?: string };
const img = (src: string, cls = "face") => `<img class="${cls}" src="${src}" alt="">`;
const agentArt = (base: string) => `${ART}/agent/${base}.webp`;
const fatherArt = (id: string) => `${ART}/father/${id}.webp`;
const buildingArt = (id: string) => `${ART}/building/${id === "workshop" ? "blacksmiths_shop" : id}.webp`;
const entry = (pic: string, title: string, meta: string, body: string, cls = "", deck = "") =>
  `<div class="entry${cls ? ` ${cls}` : ""}"${deck ? ` style="--deck:${deck}"` : ""}>${pic}<div><h4><span>${title}</span>${meta ? `<small>${meta}</small>` : ""}</h4>${body}</div></div>`;
/** An agent's talent as its card says it. */
const talent = (a: GameDef["agents"][string], l: Lang) => `<p>${CT.agent(a, l).join("<br>")}</p>`;
/** A sentence closed with a full stop, unless it already ends in one. */
const stop = (s: string) => (/[.!?…]$/.test(s.trim()) ? s.trim() : `${s.trim()}.`);
const agentEntry = (a: GameDef["agents"][string], l: Lang, meta: string) =>
  entry(img(agentArt(a.base)), `${name(a, l)} ${EDU[a.edu]}`, meta, talent(a, l) + ruling(`agent.${a.base}`, l));
const copies = (n: number, l: Lang) =>
  L(l, `${n} ${n === 1 ? "card" : "cards"}`, `${n} ${n === 1 ? "карта" : n < 5 ? "карты" : "карт"}`);
const emblem = (n: GameDef["nations"][string]) =>
  `<span class="emblem" style="--c:${n.color}"><img src="${ART}/emblem/${n.id}.svg" alt=""></span>`;
/** A card's story line: the printed Russian one (rules/), or its English in the game's locale (`flavor.<kind>.<id>`). */
const flavor = (c: Card, l: Lang, kind: string) => {
  if (!c.flavor) return "";
  const t = CT.flavor(kind, c, l);
  if (!t) throw new Error(`en.json: no flavor.${kind}.${c.id}`);
  return `<p class="flav">${esc(t)}</p>`;
};
/** How a card works in full (rulebook/rulings.json, keyed "<kind>.<id>", English and Russian): printed under the card's own text in the reference. */
const RULINGS = rulings as Record<string, { en: string; ru: string }>;
const usedRulings = new Set<string>();
const ruling = (key: string, l: Lang) => {
  const r = RULINGS[key];
  if (!r) return "";
  usedRulings.add(key);
  if (!r[l]) throw new Error(`rulings.json: "${key}" has no ${l} text`);
  return `<p class="ruling">${r[l]}</p>`;
};

/** The colour of each resource's cubes on the table, as a swatch and its name; the cube emoji in texts stand for the resource's icon. */
const CUBE: Record<string, [string, string, string]> = {
  food: ["#2f6fb6", "blue", "синий"],
  timber: ["#7b4a26", "brown", "коричневый"],
  crops: ["#3e8f3a", "green", "зелёный"],
  goods: ["#e27c20", "orange", "оранжевый"],
  silver: ["#c9ced3", "light grey", "светло-серый"]
};
/* ---- the game's own drawings of what stands on the map (villages, ruins, wrecks), bundled as for the print pages and run here ---- */
const DRAW: { DEFS: string; village: (tribe: string, pop: number) => string; ruin: (n: number) => string; wreck: (n: number) => string } = await (async () => {
  const dir = mkdtempSync(join(tmpdir(), "rulebook-art-")), f = join(dir, "art.js");
  await bundleArt(f);
  new Function(readFileSync(f, "utf8"))();
  rmSync(dir, { recursive: true, force: true });
  return (globalThis as any).ART;
})();
/** About the colour of each terrain on the tiles, behind the pictures of what stands on it. */
const GROUND: Record<string, string> = { ocean: "#5f9fc0", forest: "#8fae74", grassland: "#b9c99a", mountains: "#bdb6a6", desert: "#e6d2a2", tundra: "#dfe5e2" };
const sprite = (body: string) => `<svg class="sprite" viewBox="0 0 64 64" aria-hidden="true">${body}</svg>`;
/** Every distinct picture of a ruin or a wreck: the drawings go round, so the first repeat ends the list. */
const pictures = (draw: (n: number) => string) => {
  const out: string[] = [];
  for (let n = 0; !out.includes(draw(n)); n++) out.push(draw(n));
  return out;
};
const cube = (id: string, l: Lang, word = true) => {
  const [c, e, r] = CUBE[id]!;
  return `<span class="cube" style="--c:${c}"></span>${word ? L(l, e, r) : ""}`;
};

const TABLES: Record<string, (l: Lang) => string> = {
  resources: l => {
    const from: Record<string, [string, string]> = {
      food: ["Ocean", "Океан"],
      timber: ["Forest", "Лес"],
      crops: ["Grassland; fur from a bonus, the trapper or the Cossack", "Луг; мех — с бонуса, у трапера или казака"],
      goods: ["Crops in a workshop", "Сырьё в мастерской"],
      silver: ["Mountains", "Горы"]
    };
    return `<table class="res"><thead><tr><th>${L(l, "Resource", "Ресурс")}</th><th>${L(l, "From", "Откуда")}</th><th class="num">${L(l, "Price", "Цена")}</th></tr></thead><tbody>${Object.values(
      R.resources
    )
      .map(
        r =>
          `<tr><td class="nw">${cube(r.id, l, false)}${RES[r.id]} <b>${name(r, l)}</b></td><td class="nw">${L(l, ...(from[r.id] ?? ["", ""]))}</td><td class="num">${r.price} 🟡</td></tr>`
      )
      .join("")}</tbody></table>`;
  },
  terrain: l => {
    const give: Record<string, string> = {
      food: "🟦",
      timber: "🟫",
      crops: "🟩",
      silver: "⬜"
    };
    return `<table class="terrain"><thead><tr><th>${L(l, "Terrain", "Местность")}</th><th>${L(l, "Gives", "Даёт")}</th><th>${L(l, "To enter", "Вход")}</th><th>${L(l, "Defence", "Защита")}</th></tr></thead><tbody>${Object.values(
      R.terrain
    )
      .map(
        t =>
          `<tr><td><b>${name(t, l)}</b></td><td>${t.yields.map(y => give[y] ?? y).join(" ") || "—"}</td><td>${t.move === "all" ? L(l, "all 💨 left, at least 1", "все оставшиеся 💨, не меньше 1") : `${t.move} 💨`}</td><td>${t.defence ? `+${t.defence} 🗡️` : "—"}</td></tr>`
      )
      .join("")}</tbody></table>`;
  },
  components: l => {
    /** «кубика» after 2–4 (not 12–14), else «кубиков». */
    const cubes = (n: number) => ([2, 3, 4].includes(n % 10) && ![12, 13, 14].includes(n % 100) ? "кубика" : "кубиков");
    const coins = (k: keyof typeof COINS) => sum(COINS[k], n => n);
    /** "28 of 1, 12 of 3, 20 of 5": how many of each value. */
    const values = (k: keyof typeof COINS) => Object.entries(COINS[k]).map(([v, n]) => `${n} ${L(l, "of", "по")} ${v}`).join(", ");
    const li = (n: string | number, e: string, r: string) => `<li><b>${n}</b> ${L(l, e, r)}</li>`;
    return `<ul class="components">${[
      li(R.tiles.length, "map tiles of 3 × 3 cells", "фрагментов карты по 3 × 3 клетки"),
      li(
        VALUES["agents.common"]!(),
        `common agent cards, ${VALUES["agents.types"]!()} professions`,
        `карт общих агентов, ${VALUES["agents.types"]!()} профессий`
      ),
      li(
        VALUES["agents.nation"]!(),
        `unique agent cards, one for each nation; the rest of a starting deck comes from the common agents`,
        `карт уникальных агентов, по одной на нацию; остальная стартовая колода берётся из общих агентов`
      ),
      li(VALUES["agents.native"]!(), "Convert cards", "карт неофитов"),
      li(
        sum(R.buildings, b => b.copies),
        `building cards: ${count(R.buildings, b => !b.improvement)} basic buildings, ${VALUES["buildings.basicCopies"]!()} of each, and ${count(R.buildings, b => b.improvement)} improvements`,
        `карт построек: ${count(R.buildings, b => !b.improvement)} базовых, по ${VALUES["buildings.basicCopies"]!()} каждой, и ${count(R.buildings, b => b.improvement)} улучшений`
      ),
      li(count(R.fathers), "Founding Father cards", "карты Отцов-основателей"),
      li(count(R.events), "event cards", "карты событий"),
      li(count(R.ruins), "ruin cards", "карт руин"),
      li(count(R.wrecks), "wreck cards", "карт кораблекрушений"),
      li(count(R.tactics), "King’s tactic cards", "карт тактики Короля"),
      li(
        sum(R.tribes, t => t.copies),
        `tribe cards (${count(R.tribes)} tribes), and ${2 * S.natives.maxSettlements} settlement markers, two of each number from 1 to ${S.natives.maxSettlements} (in pips round the rim): one for the map, one for the tribe card`,
        `карт племён (${count(R.tribes)} племён) и ${2 * S.natives.maxSettlements} маркеров поселений, по два на каждый номер от 1 до ${S.natives.maxSettlements} (точками по краю): один на карту, другой на карту племени`
      ),
      li(
        count(R.nations),
        `nation boards with ${S.colony.max} colony slots each, and for each nation a ⛵ ship, a ♟️ pawn, colony markers and ${S.players.nationTokens} nation tokens (for alliances and for attacks in the war) in its colour; every colour has two nations`,
        `планшетов наций, на каждом ${S.colony.max} ячейки колоний, и у каждой нации ⛵ корабль, ♟️ пешка, маркеры колоний и ${S.players.nationTokens} жетонов нации (для союзов и атак на войне) своего цвета; у каждого цвета две нации`
      ),
      li(
        S.natives.maxSettlements + S.war.militiaCards + S.war.mercenaryCards,
        `war cards with the agents’ back: ${S.natives.maxSettlements} Braves, ${S.war.militiaCards} Militia and ${S.war.mercenaryCards} Mercenaries`,
        `военных карт с рубашкой агентов: ${S.natives.maxSettlements} воинов, ${S.war.militiaCards} ополченцев и ${S.war.mercenaryCards} наёмников`
      ),
      `<li>${L(l, "The Europe board: the round track (numbered rounds with their years), the market with its price and demand tracks, the pier, the salon and the barracks; a round marker", "Планшет Европы: трек туров (номера туров и их годы), рынок с треками цен и спроса, причал, салон и казармы; маркер тура")}</li>`,
      `<li>${L(l, "The first-player marker", "Маркер первого игрока")}</li>`,
      li(
        5 * CUBES.resource,
        `resource cubes, ${CUBES.resource} in each of five colours: ${cube("food", l, false)}blue food, ${cube("timber", l, false)}brown timber, ${cube("crops", l, false)}green crops, ${cube("goods", l, false)}orange goods, ${cube("silver", l, false)}light grey silver`,
        `кубиков ресурсов, по ${CUBES.resource} каждого из пяти цветов: ${cube("food", l, false)}синие — еда, ${cube("timber", l, false)}коричневые — древесина, ${cube("crops", l, false)}зелёные — сырьё, ${cube("goods", l, false)}оранжевые — товары, ${cube("silver", l, false)}светло-серые — серебро`
      ),
      li(CUBES.red, "red cubes 🟥 for the Royal Army, each tribe’s hostility (kept on one of its cards) and ship damage", `красных ${cubes(CUBES.red)} 🟥 для королевской армии, враждебности каждого племени (на одной из его карт) и повреждений кораблей`),
      li(CUBES.black, "black cubes ⬛ for settlement population", `чёрных ${cubes(CUBES.black)} ⬛ для населения поселений`),
      li(2 * MARKERS, `ruin and wreck markers, ${MARKERS} of each`, `маркеров руин и кораблекрушений, по ${MARKERS} каждого`),
      li(coins("gold"), `gold tokens 🟡: ${values("gold")}`, `жетонов золота 🟡: ${values("gold")}`),
      li(coins("bells"), `bell tokens 🔔: ${values("bells")}`, `жетонов колоколов 🔔: ${values("bells")}`),
      li(coins("crosses"), `cross tokens ✝️: ${values("crosses")}`, `жетонов крестов ✝️: ${values("crosses")}`),
      li(1, "six-sided die 🎲", "шестигранный кубик 🎲")
    ].join("")}</ul>`;
  },
  /** The table at setup: the Europe ring, the open sea ring, the map's tiles face down. */
  map: l => {
    const e = S.ring.europe,
      o = S.ring.openSea,
      t = S.map.size,
      n = t * 3 + 2 * (e + o),
      c: string[] = [],
      g: string[] = [];
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        const d = Math.min(x, y, n - 1 - x, n - 1 - y);
        c.push(`<rect x="${x}" y="${y}" width="1" height="1" class="${d < e ? "eu" : d < e + o ? "sea" : "tile"}"/>`);
      }
    for (let i = 0; i <= t; i++) {
      const p = e + o + i * 3;
      g.push(`M${p} ${e + o}V${n - e - o}M${e + o} ${p}H${n - e - o}`);
    }
    // Every tile carries the same arrow: they are laid all pointing one way.
    const arrows: string[] = [];
    for (let i = 0; i < t; i++)
      for (let j = 0; j < t; j++) {
        const x = e + o + i * 3 + 1.5,
          y = e + o + j * 3 + 1.5;
        arrows.push(`M${x} ${y - 0.95}l.7.8h-.42v.95h-.56v-.95h-.42Z`);
      }
    return `<figure class="map"><svg viewBox="-.1 -.1 ${n + 0.2} ${n + 0.2}">${c.join("")}<path class="grid" d="${g.join("")}"/><path class="north" d="${arrows.join("")}"/></svg><figcaption><span><i class="k eu"></i>${L(l, "Europe", "Европа")}</span><span><i class="k sea"></i>${L(l, "open sea", "открытое море")}</span><span><i class="k tile"></i>${L(l, `${t * t} tiles face down, arrows one way`, `${t * t} фрагментов рубашкой вверх, стрелки в одну сторону`)}</span></figcaption></figure>`;
  },
  nations: l =>
    `<div class="cards two">${Object.values(R.nations)
      .map(n => {
        const own = n.deck.map(id => R.agents[id]!).find(a => a.unique);
        const deck = n.deck
          .map(id => R.agents[id]!)
          .filter(a => !a.unique)
          .map(a => name(a, l))
          .join(", ");
        return `<div class="entry nation">${img(`${ART}/nation/${n.id}.webp`, "art")}<div><h4><span>${emblem(n)} ${nation(n, l)}</span><small class="stars" title="${n.stars}">${"★".repeat(n.stars)}<i>${"★".repeat(5 - n.stars)}</i></small></h4><p><b>${L(l, "Starting agents", "Стартовые агенты")}:</b> ${deck}.</p>${own ? `<p class="own"><span><b>${name(own, l)}</b> ${EDU[own.edu]}: ${CT.agent(own, l).join("; ")}</span></p>` : ""}</div></div>`;
      })
      .join("")}</div>`,
  agents: l =>
    `<div class="cards">${Object.values(R.agents)
      .filter(a => a.kind === "common")
      .sort((a, b) => (a.price ?? 0) - (b.price ?? 0) || name(a, l).localeCompare(name(b, l), l))
      .map(a => agentEntry(a, l, `${a.price} 🟡 · ${copies(a.copies, l)}`))
      .join("")}</div>`,
  nationAgents: l =>
    `<div class="cards">${Object.values(R.agents)
      .filter(a => a.unique)
      .sort((a, b) => name(a, l).localeCompare(name(b, l), l))
      .map(a => agentEntry(a, l, nation(R.nations[a.nation!]!, l)))
      .join("")}</div>`,
  /** Agents no one can hire, recruit or teach: the Convert, then the war cards (DD-123). */
  specialAgents: l => {
    const w = S.war,
      war: [string, [string, string], string, string, [number, [number, string][]]][] = [
        ["brave", ["Brave", "Воин"], agentArt("brave"), copies(S.natives.maxSettlements, l), [w.allyCubes, []]],
        ["militia", ["Militia", "Ополчение"], agentArt("militia"), `1 🔔 · ${copies(w.militiaCards, l)}`, [1, [[1, "bells"], [1, "cards"]]]],
        ["mercenary", ["Mercenary", "Наёмник"], agentArt("mercenary"), `${w.mercenaryGold} 🟡 · ${copies(w.mercenaryCards, l)}`, [1, [[w.mercenaryGold, "gold"]]]]
      ];
    return `<div class="cards">${Object.values(R.agents)
      .filter(a => a.kind === "native")
      .map(a => agentEntry(a, l, copies(a.copies, l)))
      .join(
        ""
      )}${war.map(([id, n, art, meta, [power, cost]]) => entry(img(art), L(l, ...n), meta, `<p>${warLine(power, cost, l)}</p>${ruling(`agent.${id}`, l)}`)).join("")}</div>`;
  },
  buildings: l =>
    `<div class="cards">${Object.values(R.buildings)
      .sort((a, b) => Number(a.improvement) - Number(b.improvement) || a.timber - b.timber)
      .map(b =>
        entry(
          img(buildingArt(b.id), "art"),
          name(b, l),
          `${b.timber} 🟫 · ${b.work?.kind === "teach" ? (b.edu ? `${L(l, "student", "ученик")} ${EDU[b.edu]}` : L(l, "any student", "любой ученик")) : b.work ? `${L(l, "worker", "работник")} ${EDU[b.edu]}` : L(l, "no worker", "без работника")}`,
          `<p>${CT.building(b, l).join("<br>")}</p>${b.requires ? `<p class="req">${L(l, "Requires", "Требуется")}: ${name(R.buildings[b.requires]!, l)}. ${L(l, "Only one", "Только одна")}.</p>` : ""}${ruling(`building.${b.id}`, l)}`,
          b.improvement ? "imp" : ""
        )
      )
      .join("")}</div>`,
  fathers: l =>
    `<div class="cards">${Object.values(R.fathers)
      .sort((a, b) => a.bells - b.bells || name(a, l).localeCompare(name(b, l), l))
      .map(f =>
        entry(
          img(fatherArt(f.id)),
          name(f, l),
          `${f.bells} 🔔`,
          `${flavor(f as Card, l, "father")}<p>${stop(l === "ru" ? CT.father(f, l) : esc(CT.father(f, l)))}</p>${ruling(`father.${f.id}`, l)}`
        )
      )
      .join("")}</div>`,
  events: l =>
    `<div class="cards">${Object.values(R.events)
      .map(e =>
        entry(
          img(`${ART}/event/${e.id}.webp`, "art"),
          name(e, l),
          "",
          flavor(e as Card, l, "event") + eventBody(T.event(e, l), T.story("event", e, l), INK) + ruling(`event.${e.id}`, l),
          "event",
          COLOR.event
        )
      )
      .join("")}</div>`,
  ruins: l => poiCards(R.ruins, "ruin", l),
  wrecks: l => poiCards(R.wrecks, "wreck", l),
  tribes: l =>
    `<div class="cards">${Object.values(R.tribes)
      .sort((a, b) => a.terrain.localeCompare(b.terrain) || a.en.localeCompare(b.en))
      .map(t => {
        const loot = t.loot as { gold?: number; res?: string; amount?: number };
        return entry(
          img(`${ART}/tribe/${t.id}.webp`),
          name(t, l),
          name(R.terrain[t.terrain]!, l),
          `<p class="stats"><span>👥 ${t.population}</span><span>💢 ${t.hostility}</span><span>${L(l, "loot", "добыча")} ${loot.gold ? `${loot.gold} 🟡` : `${loot.amount} ${RES[loot.res!]}`}</span><span>${copies(t.copies, l)}</span></p>${ruling(`tribe.${t.id}`, l)}`
        );
      })
      .join("")}</div>`,
  tactics: l =>
    `<div class="cards">${Object.values(R.tactics)
      .map(t =>
        entry(
          img(`${ART}/tactic/${t.id}.webp`, "art"),
          name(t, l),
          "",
          `<p>${CT.tactic(t, l)}</p>${ruling(`tactic.${t.id}`, l)}`
        )
      )
      .join("")}</div>`,
  /** The map tiles' key: how each terrain looks, the bonus resources, the ruins and wrecks, and every tribe's village, grouped by
   *  the terrain it stands on. Every picture sits in a square of the same size, on its ground's colour, so the keys line up. */
  tileTerrain: l => {
    const look: Record<string, [string, string]> = {
      ocean: ["blue water, white surf along the coast", "синяя вода, белый прибой у берега"],
      forest: ["dark green, full of trees", "тёмно-зелёный, весь в деревьях"],
      grassland: ["light green, tufts of grass", "светло-зелёный, пучки травы"],
      mountains: ["grey rock, snowy peaks", "серые скалы, снежные вершины"],
      desert: ["yellow sand, dunes", "жёлтый песок, дюны"],
      tundra: ["pale grey and white, patches of snow", "бледно-серый и белый, пятна снега"]
    };
    return `<dl class="terrain-key">${Object.values(R.terrain)
      .map(t => `<div><i class="swatch" style="--ground:${GROUND[t.id]}"></i><dt>${name(t, l)}</dt><dd>${L(l, ...(look[t.id] ?? ["", ""]))}</dd></div>`)
      .join("")}</dl>`;
  },
  tileBonuses: l => {
    const where = new Map<string, Set<string>>();
    for (const t of R.tiles) for (const c of t.cells) if (c.bonus) (where.get(c.bonus) ?? where.set(c.bonus, new Set()).get(c.bonus)!).add(c.terrain);
    const order = Object.keys(R.terrain);
    // as the tiles print it: the bare pictogram with a thin round light outline (print/page.ts draws it the same way)
    const halo =
      '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><filter id="bonus-halo" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur in="SourceAlpha" stdDeviation=".7"/><feComponentTransfer result="d"><feFuncA type="linear" slope="60" intercept="-1.36"/></feComponentTransfer><feFlood flood-color="#f7f1e1" flood-opacity=".9"/><feComposite in2="d" operator="in"/><feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge></filter></svg>';
    return `${halo}<div class="key">${[...where]
      .map(([k, on]) => {
        const r = R.resources[k as keyof typeof R.resources],
          ts = [...on].sort((a, b) => order.indexOf(a) - order.indexOf(b));
        return `<div class="pic"><span class="sprite bonus" style="--ground:${GROUND[ts[0]!]}"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><g filter="url(#bonus-halo)">${shape(k)}</g></svg></span><b>${r ? name(r, l) : k}</b><small>${ts.map(t => name(R.terrain[t as keyof typeof R.terrain]!, l)).join(", ")}</small></div>`;
      })
      .join("")}</div>`;
  },
  tileRuins: () => `<div class="key">${pictures(DRAW.ruin).map(p => `<div class="pic">${sprite(p)}</div>`).join("")}</div>`,
  tileWrecks: () => `<svg width="0" height="0" style="position:absolute" aria-hidden="true">${DRAW.DEFS}</svg><div class="key">${pictures(DRAW.wreck).map(p => `<div class="pic" style="--ground:${GROUND.ocean}">${sprite(p)}</div>`).join("")}</div>`,
  tileVillages: l =>
    `<div class="villages">${Object.values(R.terrain)
      .map(t => [t, Object.values(R.tribes).filter(x => x.terrain === t.id).sort((a, b) => a.en.localeCompare(b.en))] as const)
      .filter(([, tribes]) => tribes.length)
      .map(
        ([t, tribes]) =>
          `<div class="group"><b class="on"><i class="swatch" style="--ground:${GROUND[t.id]}"></i>${name(t, l)}</b><div class="key" style="--n:${tribes.length}">${tribes
            .map(x => `<div class="pic" style="--ground:${GROUND[t.id]}">${sprite(DRAW.village(x.id, x.population))}<b>${name(x, l)}</b><small>👥 ${x.population}</small></div>`)
            .join("")}</div></div>`
      )
      .join("")}</div>`,
  symbols: l => {
    const rows: [string, string, string][] = [
      ["🟡", "gold", "золото"],
      ["🔔", "bells", "колокола"],
      ["✝️", "crosses", "кресты"],
      ["🟥", "a redcoat of the Royal Army, a red cube", "красный мундир королевской армии, красный кубик"],
      ["🟦", "food: fish, a blue cube", "еда: рыба, синий кубик"],
      ["🟫", "timber: logs, a brown cube", "древесина: брёвна, коричневый кубик"],
      ["🟩", "crops: cash crops or fur, a green cube", "сырьё: плантационные культуры или мех, зелёный кубик"],
      ["🟧", "goods: a crate, an orange cube", "товары: ящик, оранжевый кубик"],
      ["⬜", "silver: an ingot, a light grey cube", "серебро: слиток, светло-серый кубик"],
      ["🗡️", "fighting strength", "боевая сила"],
      ["💨", "movement points", "очки передвижения"],
      ["⛵", "ship", "корабль"],
      ["♟️", "pawn", "пешка"],
      ["🛖", "native settlement", "поселение индейцев"],
      ["👥", "population", "население"],
      ["💢", "hostility", "враждебность"],
      ["⬛", "black cube", "чёрный кубик"],
      ["💀", "danger, a scout ignores it", "опасность, скаут её игнорирует"],
      ["🎲", "die", "кубик"],
      ["🏅", "victory points", "победные очки"],
      ["👒", "no education", "без образования"],
      ["📖", "basic education", "базовое образование"],
      ["🎓", "higher education", "высшее образование"]
    ];
    return `<dl class="symbols">${rows.map(([i, e, r]) => `<div><dt>${i}</dt><dd>${L(l, e, r)}</dd></div>`).join("")}</dl>`;
  }
};
function poiCards(o: GameDef["ruins"], kind: "ruin" | "wreck", l: Lang): string {
  return `<div class="cards two">${Object.values(o)
    .map(c =>
      entry(
        img(`${ART}/event/${c.id}.webp`, "art"),
        name(c, l),
        "",
        flavor(c as Card, l, kind) + poiBody(T.poi(kind, c, l), T.story(kind, c, l), INK) + ruling(`${kind}.${c.id}`, l),
        "event",
        COLOR[kind]
      )
    )
    .join("")}</div>`;
}

function build(l: Lang) {
  const src = readFileSync(at(`src/${l}.html`), "utf8");
  let out = src
    .replace(/<rv-table\s+of="([\w.]+)"\s*><\/rv-table>/g, (_, k: string) => {
      if (!TABLES[k]) throw new Error(`<rv-table of="${k}">: no such table`);
      return TABLES[k]!(l);
    })
    // Tags may wrap over lines when the source is reflowed.
    .replace(/<rv\s+p="([\w.]+)"\s*><\/rv>/g, (_, p: string) => `<span class="rv">${esc(value(p))}</span>`);
  const left = /<rv[\s>-]/.exec(out);
  if (left) throw new Error(`${l}: an <rv> was not filled near "${out.slice(left.index, left.index + 60)}"`);
  // Each part after the first starts a page (data-part names it in the contents); then the ornaments' stylesheet.
  let parts = 0;
  out = out
    .replace(
      /<section class="([^"]*chapter[^"]*)" data-part="([^"]+)"/g,
      (_, cls: string, part: string) => `<section class="${cls}${parts++ ? " new-page" : ""}" data-part="${part}"`
    )
    .replace(
      '<link rel="stylesheet" href="../rulebook.css">',
      '<link rel="stylesheet" href="../rulebook.css">\n<link rel="stylesheet" href="ornaments.css">'
    );
  const body = out.indexOf("<body");
  out = out.slice(0, body) + iconize(out.slice(body));
  mkdirSync(at("dist"), { recursive: true });
  writeFileSync(at(`dist/${l}.html`), out);
  writeFileSync(at("dist/ornaments.css"), ornamentsCss());
  console.log(`rulebook/dist/${l}.html`);
}
const langs = (process.argv.length > 2 ? process.argv.slice(2) : ["en", "ru"]) as Lang[];
for (const l of langs) build(l);
const stale = Object.keys(RULINGS).filter(k => !usedRulings.has(k));
if (stale.length) throw new Error(`rulings.json: no card for ${stale.join(", ")}`);
