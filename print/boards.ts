/**
 * The boards, drawn from the rules: the map board (the Europe ring, the open sea, the places of the tiles); the Europe board, one A4
 * piece (the rounds, every building's pile, the market, the barracks; the salon and the pier as card rows along its edges); and a
 * colony board for each nation, three to an A4 sheet (its crosses, six building places, the warehouse, the hold; the war's colony
 * slots, the deck and discard, and the Founding Fathers as card places along its edges).
 * Illustrated, not boxed: the game's art fills each board and is softened behind the play areas; card and tile places are framed
 * windows the art shows through; places off the board are tabs on its edge that point to them.
 */
import { BUILDING, CARD, MINI } from "./cards.ts";
import type { Component } from "./layout.ts";
import { art, cap, esc, icons, img, L, type Lang, name, nationName, R, S, url, year } from "./model.ts";
import { rose } from "./ornaments.ts";
import { CELL_MM } from "./tiles.ts";

const mm = (n: number) => `${+n.toFixed(2)}mm`;
const at = (x: number, y: number, w: number, h: number) => `left:${mm(x)};top:${mm(y)};width:${mm(w)};height:${mm(h)}`;
const ic = (k: string, cls = "ic") => `<svg class="${cls}"><use href="#i-${k}"/></svg>`;
const put = (x: number, y: number, w: number, h: number, html: string, cls = "", style = "") => `<div class="${cls}" style="position:absolute;${at(x, y, w, h)};${style}">${html}</div>`;
/** A title set on the board between two fine rules. */
const title = (x: number, y: number, w: number, t: string) => put(x, y, w, 8, `<i></i><span>${t}</span><i></i>`, "ttl");
/** A small note in the board's light italic. */
const note = (x: number, y: number, w: number, t: string, cls = "") => put(x, y, w, 9, icons(t), `bnote ${cls}`);
const STOCK = {
  en: "Board or 2 mm greyboard laminated both sides, or 300 gsm card mounted on board; matt",
  ru: "Переплётный картон 2 мм, оклеенный с двух сторон, или картон 300 г/м², наклеенный на основу; матовый"
};
const RES = ["food", "timber", "crops", "goods", "silver"] as const;
const EDU = ["eduNone", "eduBasic", "eduHigher"];
/** The board's picture, full bleed and softened, under a wash of the board's colour. */
const backdrop = (src: string, x = 50, y = 50, blur = 1.2, wash = ".62") =>
  `<div class="bg" style="background-image:${url(src)};background-position:${x}% ${y}%;filter:blur(${blur}mm)"></div><div class="wash" style="opacity:${wash}"></div>`;

/* ---- the map board: a sea chart; Europe is its margin ---- */
function mapBoard(l: Lang, style: "painted" | "vector"): Component {
  const e = S.ring.europe,
    o = S.ring.openSea,
    t = S.map.size,
    n = t * 3 + 2 * (e + o),
    C = CELL_MM,
    F = 8,
    W = n * C + 2 * F,
    a = F + (e + o) * C;
  const svg: string[] = [];
  // Europe: the chart's margin, a ship's berth in every cell, a compass in each corner
  const eu: string[] = [];
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const d = Math.min(x, y, n - 1 - x, n - 1 - y);
      if (d >= e) continue;
      const corner = (x < e || x >= n - e) && (y < e || y >= n - e);
      const label = Math.abs(x - (n - 1) / 2) < 1 || Math.abs(y - (n - 1) / 2) < 1; // the side's name lies over these
      if (corner) eu.push(`<g transform="translate(${F + x * C + C / 2} ${F + y * C + C / 2})">${rose(C * 0.44, { light: "#fbf5e6", dark: "#b99a5b", ink: "#5b4520", ring: "#9a7c43" }, { lily: false, ticks: false })}</g>`);
      else if (!label) eu.push(`<use href="#i-ship" x="${F + x * C + 6.5}" y="${F + y * C + 6.5}" width="${C - 13}" height="${C - 13}" opacity=".2" color="#6b4f1c"/>`);
    }
  svg.push(`<path d="M${F} ${F}h${n * C}v${n * C}h${-n * C}Z M${F + e * C} ${F + e * C}v${(n - 2 * e) * C}h${(n - 2 * e) * C}v${-(n - 2 * e) * C}Z" fill="#f3ead3" fill-rule="evenodd"/>`);
  svg.push(eu.join(""));
  // the grid: every cell counts for moving; Europe's in ink, the sea's in light lines
  const g: string[] = [],
    ge: string[] = [];
  for (let i = 0; i <= n; i++) {
    g.push(`M${F + i * C} ${F + e * C}V${W - F - e * C}M${F + e * C} ${F + i * C}H${W - F - e * C}`);
    ge.push(`M${F + i * C} ${F}V${F + e * C}M${F + i * C} ${W - F - e * C}V${W - F}M${F} ${F + i * C}H${F + e * C}M${W - F - e * C} ${F + i * C}H${W - F}`);
  }
  svg.push(`<path d="${g.join("")}" stroke="#ffffff" stroke-opacity=".2" stroke-width=".3"/>`);
  svg.push(`<path d="${ge.join("")}" stroke="#9a7c43" stroke-opacity=".55" stroke-width=".3"/>`);
  // Europe's edge: a double rule, as on a chart's border
  for (const [k, w] of [
    [0, 0.9],
    [1.6, 0.3]
  ] as const)
    svg.push(`<rect x="${F + e * C + k}" y="${F + e * C + k}" width="${(n - 2 * e) * C - 2 * k}" height="${(n - 2 * e) * C - 2 * k}" fill="none" stroke="#5b4520" stroke-width="${w}"/>`);
  // the tiles' places: corner ticks and the arrow every tile carries
  const ticks: string[] = [];
  for (let i = 0; i < t; i++)
    for (let j = 0; j < t; j++) {
      const x = a + i * 3 * C,
        y = a + j * 3 * C,
        s = 3 * C,
        k = 5;
      ticks.push(`M${x + 1.5} ${y + 1.5 + k}v${-k}h${k}M${x + s - 1.5 - k} ${y + 1.5}h${k}v${k}M${x + s - 1.5} ${y + s - 1.5 - k}v${k}h${-k}M${x + 1.5 + k} ${y + s - 1.5}h${-k}v${-k}`);
      svg.push(`<path transform="translate(${x + 1.5 * C} ${y + 1.5 * C})" d="M0-8 6 1.6H2.2V8H-2.2V1.6H-6Z" fill="#ffffff" fill-opacity=".28"/>`);
    }
  svg.push(`<path d="${ticks.join("")}" stroke="#ffffff" stroke-opacity=".75" stroke-width=".55" fill="none" stroke-linecap="round"/>`);
  // the names, on each side, facing out
  const side = (txt: string, off: number, cls: string, size: number) =>
    [0, 90, 180, 270].map(r => `<text transform="rotate(${r} ${W / 2} ${W / 2}) translate(${W / 2} ${W - off})" text-anchor="middle" dominant-baseline="central" class="${cls}" font-size="${size}">${txt}</text>`).join("");
  svg.push(side(esc(L(l, "Europe", "Европа")), F + (e * C) / 2, "eu", 7.5));
  svg.push(side(esc(L(l, "Open sea", "Открытое море")), F + e * C + (o * C) / 2, "sea", 5.6));
  svg.push(`<text x="${W / 2}" y="${W - F / 2}" text-anchor="middle" dominant-baseline="central" class="frame" font-size="3.6">${esc(L(l, "Colonization", "Колонизация"))}</text>`);
  // the sea under it all: the tiles' own ocean, so board and tiles meet as one sea
  // the sea under it all: the tiles' own ocean, mirrored at every repeat so it has no seams, under the same tint the tiles use
  const T = 86,
    href = encodeURI(`file://${art.file("Terrain/ocean.png")}`),
    im = (tf: string) => `<image href="${href}" width="${T}" height="${T}" preserveAspectRatio="none" transform="${tf}"/>`;
  svg.unshift(
    style === "painted"
      ? `<defs><pattern id="sea" patternUnits="userSpaceOnUse" x="${F}" y="${F}" width="${2 * T}" height="${2 * T}">${im("")}${im(`translate(${2 * T} 0) scale(-1 1)`)}${im(`translate(0 ${2 * T}) scale(1 -1)`)}${im(`translate(${2 * T} ${2 * T}) scale(-1 -1)`)}</pattern></defs><rect x="${F}" y="${F}" width="${n * C}" height="${n * C}" fill="url(#sea)"/><rect x="${F}" y="${F}" width="${n * C}" height="${n * C}" fill="#1f5b86" fill-opacity=".76"/>`
      : `<rect x="${F}" y="${F}" width="${n * C}" height="${n * C}" fill="#3484b2"/>`
  );
  const front = `<div class="board" style="--deck:#16304a"><div class="field"></div><svg class="mapb" viewBox="0 0 ${W} ${W}" style="position:absolute;inset:0;width:${mm(W)};height:${mm(W)}">${svg.join("")}</svg><div class="mapframe"></div></div>`;
  return {
    id: style === "painted" ? "03-map-board" : "04-map-board-vector",
    title: style === "painted" ? { en: "Map board", ru: "Игровое поле" } : { en: "Map board, flat style (to playtest)", ru: "Игровое поле, плоский стиль (для сравнения)" },
    w: W,
    h: W,
    radius: 0,
    split: true,
    stock: STOCK,
    pieces: [{ id: "map-board", front }]
  };
}

/** A tab on the board's edge for a place off the board: a half pill with an icon and a word, on the given side. */
const edge = (side: "top" | "bottom" | "left" | "right", c: number, len: number, icon: string, label: string) => {
  const d = 5.6,
    box = side === "top" ? at(c - len / 2, 0, len, d) : side === "bottom" ? at(c - len / 2, -d, len, d) : side === "left" ? at(0, c - len / 2, d, len) : at(-d, c - len / 2, d, len);
  return `<div class="etab ${side}" style="position:absolute;${box}${side === "bottom" ? ";top:auto;bottom:0" : side === "right" ? ";left:auto;right:0" : ""}"><span>${ic(icon)}${label}</span></div>`;
};
/** A place for a building tile: its frame, and the building's name faintly, for when the pile is empty. */
const tilePlace = (x: number, y: number, label = "", icon = "building") => put(x, y, BUILDING.w, BUILDING.h, `${ic(icon, "ic ghost")}${label ? `<span>${label}</span>` : ""}`, "place tp");
/** A place for a cube. */
const cell = (x: number, y: number, s: number, inner = "", cls = "") => put(x, y, s, s, inner, `cell ${cls}`);

/* ---- the Europe board: one A4 piece. The rounds across its head, every building's pile in two rows (each improvement under the
 * building it improves), the market and the barracks below; the salon's Founding Fathers along the top edge, the pier's agents
 * along the bottom. ---- */
const EUROPE = { w: 285, h: 198 };
function europeBoard(l: Lang): Component {
  const { w: W, h: H } = EUROPE,
    rounds = S.rounds.max;
  const parts: string[] = [backdrop(art.file("Boards/back raw.png"), 50, 55, 1.2, ".6")];
  // off the board: the salon above, the pier below
  const fs = MINI.w + 6,
    as = CARD.w + 2;
  for (let i = 0; i < S.fathers.salon; i++) parts.push(edge("top", W / 2 + (i - (S.fathers.salon - 1) / 2) * fs, MINI.w - 6, "fathers", esc(L(l, "Salon", "Салон"))));
  for (let i = 0; i < S.pier.slots; i++) parts.push(edge("bottom", W / 2 + (i - (S.pier.slots - 1) / 2) * as, 34, "pawn", esc(L(l, "Pier", "Причал"))));
  // the name, and the rounds: medallions on a line with their years
  parts.push(put(9, 10, 70, 24, `${ic("king")}<div><b>${esc(L(l, "Europe", "Европа"))}</b><small>${esc(L(l, "The Old World", "Старый Свет"))}</small></div>`, "hero"));
  const rx = 84,
    rw = W - 9 - rx,
    step = rw / rounds,
    d = 11.5;
  parts.push(put(rx + step / 2, 16 + d / 2 - 0.3, step * (rounds - 1), 0.6, "", "line"));
  for (let i = 0; i < rounds; i++) {
    const cx = rx + step * i + step / 2;
    parts.push(put(cx - d / 2, 16, d, d, `<b>${i + 1}</b>`, "medal-r"));
    parts.push(put(cx - 10, 16 + d + 1.4, 20, 3.6, `${year(i + 1)}`, "yr"));
  }
  parts.push(note(rx, 33.4, rw, L(l, `Tax: the round's number in 🟡. Pay: +${S.tax.payBells} 🔔. Refuse: +${S.tax.refuseRef} 🟥 to the barracks (2 players +${S.tax.refuseRefTwo}, solo +${S.tax.refuseRefSolo})`, `Налог — 🟡 по номеру тура. Заплатить: +${S.tax.payBells} 🔔. Отказ: +${S.tax.refuseRef} 🟥 в казармы (вдвоём +${S.tax.refuseRefTwo}, соло +${S.tax.refuseRefSolo})`)));
  // the buildings' piles: the plain buildings in a row, each improvement under the building it improves
  const all = Object.values(R.buildings),
    base = all.filter(b => !b.improvement).sort((a, b) => a.timber - b.timber),
    k = base.length,
    g = 2.5,
    bw = k * BUILDING.w + (k - 1) * g,
    bx = (W - bw) / 2,
    by = 44;
  parts.push(title(bx, by - 8.6, bw, esc(L(l, "Buildings", "Постройки"))));
  base.forEach((b, i) => {
    const x = bx + i * (BUILDING.w + g),
      up = all.find(u => u.requires === b.id);
    parts.push(tilePlace(x, by, esc(name(b, l))));
    if (up) parts.push(tilePlace(x, by + BUILDING.h + 3, esc(name(up, l)), "up"));
  });
  // the market: a row per resource, its prices left to right, the start price in gold; the demand places after
  const my = by + 2 * BUILDING.h + 3 + 12,
    c = 10.2,
    cg = 1.2,
    prices = S.market.maxPrice + 1,
    demand = S.players.max - 1,
    mx = bx,
    rowH = c + 2;
  const pw = prices * (c + cg) - cg,
    dx = mx + 12 + pw + 5;
  parts.push(title(mx, my - 8.6, dx - 5 - mx, esc(L(l, "Market", "Рынок"))));
  parts.push(title(dx, my - 8.6, demand * (c + cg) - cg, esc(L(l, "Demand", "Спрос"))));
  RES.forEach((r, j) => {
    const y = my + j * rowH,
      start = (R.resources as Record<string, { price: number }>)[r]?.price ?? 0;
    parts.push(put(mx, y - 0.4, c + 0.8, c + 0.8, ic(r), "resdisc"));
    for (let v = 0; v < prices; v++) parts.push(put(mx + 12 + v * (c + cg), y, c, c, `${v}`, `price sq${v === start ? " start" : ""}`));
    for (let i = 0; i < demand; i++) parts.push(cell(dx + i * (c + cg), y, c, `${i + 1}`, "demand"));
  });
  const mEnd = my + RES.length * rowH;
  parts.push(note(mx, mEnd + 0.6, dx + demand * (c + cg) - mx, L(l, "A sold cube goes on demand; when it would fill, the price falls by 1 and the cubes leave. In gold: the start price", "Проданный кубик ложится на спрос; когда он заполнится, цена падает на 1, кубики уходят. Золотом — начальная цена")));
  // the barracks: the King's soldier on a seal; the Royal Army's cubes gather in the yard beside it
  const kx = dx + demand * (c + cg) + 8,
    kw = W - 9 - kx;
  parts.push(title(kx, my - 8.6, kw, esc(L(l, "Barracks", "Казармы"))));
  parts.push(put(kx, my - 1, kw, RES.length * rowH + 1, `<div class="seal" style="${at(kw / 2 - 12, 4, 24, 24)};position:absolute"><svg viewBox="0 0 64 64" data-art="ART.redcoat()"></svg></div>`, "yard"));
  parts.push(note(kx, mEnd + 0.6, kw, L(l, "The Royal Army: every 🟥 here", "Королевская армия — все 🟥 здесь")));
  const front = `<div class="board europe" style="--deck:#1d3a57">${parts.join("")}</div>`;
  return { id: "05-europe-board", title: { en: "Europe board", ru: "Планшет Европы" }, ...EUROPE, radius: 3, stock: STOCK, pieces: [{ id: "europe-board", front }] };
}

/* ---- the colony boards, 194 × 93 mm, three to an A4 sheet: the nation's colour and colony; crosses across the head; six building
 * places, the warehouse and the hold. Off the board, by tabs on its edges: the war's colony slots above (the cards of a siege go
 * there), the deck on the left and the discard on the right, the Founding Fathers below. ---- */
export const COLONY = { w: 194, h: 93 };
function nationBoards(l: Lang): Component {
  const { w: W, h: H } = COLONY;
  const board = (id: string) => {
    const n = R.nations[id]!,
      pic = art.nation(id),
      parts: string[] = [backdrop(pic.src, 50, 60, 0, ".18")];
    // the head: the nation's band with its crest and name, and the crosses track
    const hb = 21;
    parts.push(put(-3, -3, W + 6, hb + 3, "", "hband"));
    for (let i = 0; i < S.colony.max; i++) parts.push(edge("top", W / 2 + (i - 1) * (CARD.w + 4), 40, "power", `${esc(L(l, "Colony", "Колония"))} ${i + 1}`));
    parts.push(put(7, 7.6, 12, 12, `<svg viewBox="0 0 40 40" data-art="ART.emblemDisc('${id}',0,0,40,'${n.color}')"></svg>`, "crest"));
    parts.push(put(22, 7.2, 56, 13, `<b>${esc(nationName(id, l))}</b><small>${"★".repeat(n.stars)}<em>${"★".repeat(Math.max(0, 4 - n.stars))}</em></small>`, "nname"));
    const tx = 80,
      tn = S.crosses.max + 1,
      ts = (W - 6 - tx - 7) / tn;
    parts.push(put(tx, 9.2, 6, 6, ic("crosses"), "tcap"));
    for (let i = 0; i < tn; i++) parts.push(cell(tx + 7 + i * ts, 9.4 - 0.2, ts - 0.7, `${i}`, `track${i % 5 === 0 ? " five" : ""}`));
    // six building places
    const bx = 8.5,
      by = hb + 3.2,
      g = 2.5;
    for (let i = 0; i < S.buildings.max; i++) parts.push(tilePlace(bx + (i % 3) * (BUILDING.w + g), by + Math.floor(i / 3) * (BUILDING.h + g)));
    const bEnd = bx + 3 * BUILDING.w + 2 * g;
    // the warehouse: the first places always, the dashed ones with a warehouse building; the hold beside it; the starting deck under them
    const base = S.warehouse.base,
      cs = 10.4,
      cg = 1.2,
      cols = 3,
      gw = cols * (cs + cg) - cg + 4 + cs,
      wx = bEnd + (W - 7 - bEnd - gw) / 2,
      wy = by + 4.4,
      slots = base + ((R.buildings.warehouse as { storage?: number } | undefined)?.storage ?? 6);
    parts.push(put(wx, by - 0.6, cols * (cs + cg) - cg, 4, esc(L(l, "Warehouse", "Склад")), "lab"));
    for (let i = 0; i < slots; i++) parts.push(cell(wx + (i % cols) * (cs + cg), wy + Math.floor(i / cols) * (cs + cg), cs, i >= base ? ic("building") : "", i >= base ? "more" : ""));
    const hx = wx + cols * (cs + cg) + 2.8;
    parts.push(put(hx - 2, by - 0.6, cs + 4, 4, esc(L(l, "Hold", "Трюм")), "lab"));
    for (let i = 0; i < S.hold.size; i++) parts.push(cell(hx, wy + i * (cs + cg), cs, "", "hold"));
    const dy = wy + Math.ceil(slots / cols) * (cs + cg) + 0.4,
      deck = [...n.deck].sort((a, b) => Number(!R.agents[b]!.nation) - Number(!R.agents[a]!.nation));
    parts.push(put(wx - 3, dy, gw + 6, H - 6.4 - dy, `${deck.map(a => `<span class="${R.agents[a]!.nation ? "own" : ""}">${ic(EDU[R.agents[a]!.edu]!)}${esc(cap(name(R.agents[a]!, l)))}</span>`).join("")}`, "deckchips"));
    // off the board: deck and discard at the sides, the Founding Fathers below
    parts.push(edge("left", by + 31, 40, "cards", esc(L(l, "Deck", "Колода"))));
    parts.push(edge("right", by + 31, 40, "cards", esc(L(l, "Discard", "Сброс"))));
    for (let i = 0; i < S.fathers.max; i++) parts.push(edge("bottom", W / 2 + (i - (S.fathers.max - 1) / 2) * (MINI.w + 6), MINI.w - 4, "fathers", esc(L(l, "Founding Father", "Отец-основатель"))));
    return `<div class="board nation" style="--deck:${n.color}">${parts.join("")}</div>`;
  };
  return {
    id: "06-colony-boards",
    title: { en: "Colony boards", ru: "Планшеты колоний" },
    ...COLONY,
    radius: 2,
    stock: STOCK,
    pieces: Object.keys(R.nations).map(id => ({ id: `nation-${id}`, front: board(id) }))
  };
}

export const boards = (l: Lang): Component[] => [mapBoard(l, "painted"), mapBoard(l, "vector"), europeBoard(l), nationBoards(l)];
