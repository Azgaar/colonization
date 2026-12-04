/**
 * Round tokens, die-cut: each nation's ship and pawn, colony and alliance markers; the two-sided war tokens
 * (the two nations of one colour back to back); settlement markers; the round and first-player markers;
 * gold, bell and cross coins. Flat discs in the cards' style: a colour field, a cream keyline, the game's own drawings and icons.
 */
import type { Component, Piece } from "./layout.ts";
import { COLOURS, esc, L, type Lang, nationsOf, R, S } from "./model.ts";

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

/** Colony markers, settlement markers and the war's two-sided nation tokens: all fit a map cell. */
function markers(l: Lang) {
  const colonies = nations.flatMap(n =>
    Array.from({ length: S.colony.max }, (_, i) => ({ id: `colony-${n.id}-${i + 1}`, front: disc(n.color, sprite(`ART.colony('${n.id}','${n.color}')`)), back: disc(n.color, emblem(n.id), "flip") }))
  );
  const settlements = Array.from({ length: S.natives.maxSettlements }, (_, i) => ({
    id: `settlement-${i + 1}`,
    front: disc("#8a4b22", `<b class="num">${i + 1}</b>`),
    back: disc("#8a4b22", `${ic("natives")}`, "flip")
  }));
  // war tokens: per colour, (players − 1) × colonies of them, one nation of the colour on each side
  const per = (S.players.max - 1) * S.colony.max;
  const war = COLOURS.flatMap(c => {
    const [a, b] = nationsOf(c);
    if (!a || !b) return [];
    return [{ id: `war-${a.id}-${b.id}`, copies: per, front: disc(c, emblem(a.id), "war"), back: disc(c, emblem(b.id), "war") }];
  });
  return round("17-markers", { en: "Colony, settlement and war markers", ru: "Маркеры колоний, поселений и войны" }, 19, [...colonies, ...settlements, ...war]);
}

/** Alliance markers: four per nation, small, laid on a tribe card. */
function alliances(l: Lang) {
  return round(
    "18-alliances",
    { en: "Alliance markers", ru: "Маркеры союза" },
    15,
    nations.map(n => ({ id: `alliance-${n.id}`, copies: 4, front: disc(n.color, ic("alliances"), "small"), back: disc(n.color, emblem(n.id), "flip small") }))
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
  return [
    set("20-coins-1", 20, 1, [
      ["gold", 40],
      ["bells", 40],
      ["crosses", 30]
    ]),
    set("21-coins-5", 24, 5, [
      ["gold", 24],
      ["bells", 24],
      ["crosses", 12]
    ]),
    set("22-coins-10", 28, 10, [["gold", 8]])
  ];
}

export const tokens = (l: Lang): Component[] => [ships(l), markers(l), alliances(l), ...big(l), ...coins(l)];
