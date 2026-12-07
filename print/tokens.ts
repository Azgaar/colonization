/**
 * Round tokens, die-cut: each nation's ship and pawn, colony markers and nation tokens (for alliances and attacks in the war);
 * settlement markers; the round and first-player markers;
 * gold, bell and cross coins. Flat discs in the cards' style: a colour field, a cream keyline, the game's own drawings and icons.
 */
import type { Component, Piece } from "./layout.ts";
import { COINS, esc, L, type Lang, R, S } from "./model.ts";

const STOCK = {
  en: "Board or 2 mm greyboard laminated both sides; die-cut round",
  ru: "Переплётный картон 2 мм, оклеенный с двух сторон; круглая вырубка"
};
const ic = (k: string) => `<svg class="ic"><use href="#i-${k}"/></svg>`;
const disc = (color: string, inner: string, cls = "") => `<div class="tok ${cls}" style="--deck:${color}"><div class="field"></div><div class="ring"></div>${inner}</div>`;
const sprite = (call: string, cls = "spr") => `<svg class="${cls}" viewBox="0 0 64 64" data-art="${call}"></svg>`;
const emblem = (id: string) => `<svg class="emb" viewBox="0 0 40 40" data-art="ART.emblemDisc('${id}',0,0,40,'${R.nations[id]!.color}')"></svg>`;
const round = (id: string, title: { en: string; ru: string }, mm: number, pieces: Piece[]): Component => ({ id, title, w: mm, h: mm, round: true, gap: 3, stock: STOCK, pieces });
const nations = Object.values(R.nations);

/** Ships and pawns: the game's sprites on the nation's colour; the emblem on the back. */
function ships(l: Lang) {
  return round(
    "16-ships-pawns",
    { en: "Ships and pawns", ru: "Корабли и пешки" },
    26,
    nations.flatMap(n => [
      { id: `ship-${n.id}`, front: disc(n.color, sprite(`ART.ship('${n.id}','${n.color}')`)), back: disc(n.color, emblem(n.id), "flip") },
      { id: `pawn-${n.id}`, front: disc(n.color, sprite(`ART.infantry('${n.id}','${n.color}')`)), back: disc(n.color, emblem(n.id), "flip") }
    ])
  );
}

/** A settlement's number as pips round the rim, centred on the top, like the 3D tipis' (in a 40-unit box: 19 mm → 1.8 mm pips). */
const pips = (n: number) =>
  `<svg class="pips" viewBox="0 0 40 40">${Array.from({ length: n }, (_, i) => {
    const a = ((-90 + (i - (n - 1) / 2) * 32) * Math.PI) / 180;
    return `<circle cx="${(20 + 13.5 * Math.cos(a)).toFixed(2)}" cy="${(20 + 13.5 * Math.sin(a)).toFixed(2)}" r="1.9"/>`;
  }).join("")}</svg>`;

/** Colony and settlement markers: all fit a map cell. */
function markers(l: Lang) {
  const colonies = nations.flatMap(n =>
    Array.from({ length: S.colony.max }, (_, i) => ({ id: `colony-${n.id}-${i + 1}`, front: disc(n.color, sprite(`ART.colony('${n.id}','${n.color}')`)), back: disc(n.color, emblem(n.id), "flip") }))
  );
  // two of each number: one on the map, its twin on the settlement's tribe card
  const settlements = Array.from({ length: S.natives.maxSettlements }, (_, i) => ({
    id: `settlement-${i + 1}`,
    copies: 2,
    front: disc("#8a4b22", `${ic("natives")}${pips(i + 1)}`, "settle"),
    back: disc("#8a4b22", `${ic("natives")}${pips(i + 1)}`, "settle flip")
  }));
  return round("17-markers", { en: "Colony and settlement markers", ru: "Маркеры колоний и поселений" }, 19, [...colonies, ...settlements]);
}

/** Nation tokens: each nation's emblem on its colour, one on each ally's tribe card and on each enemy colony slot attacked in the war. */
function nationTokens(l: Lang) {
  return round(
    "18-nation-tokens",
    { en: "Nation tokens", ru: "Жетоны наций" },
    18,
    nations.map(n => ({ id: `nation-${n.id}`, copies: S.players.nationTokens, front: disc(n.color, emblem(n.id), "war"), back: disc(n.color, emblem(n.id), "war") }))
  );
}

/** The first-player marker; the round marker, a 16 mm picture for a glass cabochon that sits in a round's well on the Europe board. */
function big(l: Lang): Component[] {
  return [
    round("19-first-player", { en: "First-player marker", ru: "Маркер первого игрока" }, 30, [
      { id: "first", front: disc("#7c2419", `${ic("king")}<span class="cap">${esc(L(l, "First player", "Первый игрок"))}</span>`, "big"), back: disc("#7c2419", `${ic("king")}<span class="cap">${esc(L(l, "First player", "Первый игрок"))}</span>`, "big") }
    ]),
    round("19-round-marker", { en: "Round marker", ru: "Маркер тура" }, 16, [{ id: "round", front: disc("#1d3a57", ic("almanac")), back: disc("#1d3a57", ic("almanac")) }])
  ];
}

/** Coins: the value large, the icon small; each value has its own size, so they sort by touch. */
const COIN = {
  gold: { color: "#d9a21c" },
  bells: { color: "#b8652a" },
  crosses: { color: "#6b4a9b" }
} as const;
const coin = (k: keyof typeof COIN, v: number, mm: number) => {
  const c = COIN[k];
  const face = `<div class="coin" style="font-size:${+(mm * 1.05).toFixed(1)}pt"><b>${v}</b>${ic(k)}</div>`;
  return { front: disc(c.color, face, "money"), back: disc(c.color, face, "money") };
};
function coins(l: Lang): Component[] {
  const set = (id: string, mm: number, v: number, list: [keyof typeof COIN, number][]) =>
    round(
      id,
      { en: `Coins of ${v}`, ru: `Жетоны по ${v}` },
      mm,
      list.map(([k, n]) => ({ id: `${k}-${v}`, copies: n, ...coin(k, v, mm) }))
    );
  const of = (v: number) => (Object.keys(COINS) as (keyof typeof COIN)[]).flatMap(k => (COINS[k][v] ? [[k, COINS[k][v]] as [keyof typeof COIN, number]] : []));
  return [set("20-coins-1", 20, 1, of(1)), set("20-coins-3", 22, 3, of(3)), set("21-coins-5", 24, 5, of(5)), set("22-coins-10", 28, 10, of(10))];
}

export const tokens = (l: Lang): Component[] => [ships(l), markers(l), nationTokens(l), ...big(l), ...coins(l)];
