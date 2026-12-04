/**
 * The boards, drawn from the rules: the map board (the Europe ring, the open sea, the places of the tiles); the Europe board, one
 * A4 piece (the rounds, every building's pile, the market, the barracks; the salon and the pier lie beside it); and a board for
 * each nation, two to an A4 sheet (the treasury, six building places, the warehouse, the hold). Gold, bells and crosses are
 * tokens, so no board has a track for them.
 * Every place is the real size of the tile or 10 mm cube that goes on it; cards lie beside the boards, at tabs their own width.
 */
import { BUILDING, CARD, MINI } from "./cards.ts";
import type { Component } from "./layout.ts";
import { art, cap, esc, img, L, type Lang, name, nationName, R, S, year } from "./model.ts";
import { rose } from "./ornaments.ts";
import { CELL_MM } from "./tiles.ts";
import enText from "../packages/web/locales/en.json" with { type: "json" };
import ruText from "../packages/web/locales/ru.json" with { type: "json" };

const mm = (n: number) => `${+n.toFixed(2)}mm`;
const at = (x: number, y: number, w: number, h: number) => `left:${mm(x)};top:${mm(y)};width:${mm(w)};height:${mm(h)}`;
const ic = (k: string, cls = "ic") => `<svg class="${cls}"><use href="#i-${k}"/></svg>`;
const put = (x: number, y: number, w: number, h: number, html: string, cls = "", style = "") => `<div class="${cls}" style="position:absolute;${at(x, y, w, h)};${style}">${html}</div>`;
const STOCK = {
  en: "Board or 2 mm greyboard laminated both sides, or 300 gsm card mounted on board; matt",
  ru: "Переплётный картон 2 мм, оклеенный с двух сторон, или картон 300 г/м², наклеенный на основу; матовый"
};
const RES = ["food", "timber", "crops", "goods", "silver"] as const;
const EDU = ["eduNone", "eduBasic", "eduHigher"];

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
  svg.push(`<text x="${W / 2}" y="${W - F / 2}" text-anchor="middle" dominant-baseline="central" class="frame" font-size="3.6">${esc(L(l, "Colonization · The New World", "Колонизация · Новый Свет"))}</text>`);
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

/* ---- the Europe and nation boards, in the cards' own look: the board's picture fills it under a veil of its colour; each play
 * area is a tinted panel with a dark name tab on its top edge, as on a card; on the panels, places the real size of their tiles
 * and cells for 10 mm cubes. Cards lie off the board: a tab on its edge, the card's own width, marks where each one goes. ---- */
/** A cell for one 10 mm cube. */
const CUBE = 12;
/** Room a panel keeps above its places for its tab, and around them; how far a card's tab reaches in from the edge. */
const TOP = 5.2,
  PAD = 3,
  TAB = 5.5;
/** The resources' own colours, for the market's rows. */
const RES_COLOR: Record<string, string> = { food: "#3a7fb4", timber: "#8a5a33", crops: "#4c8a35", goods: "#cf762a", silver: "#7d8794" };
/** A place for a tile, its own size and corners: a picture or a faint icon, and its name. */
const place = (x: number, y: number, s: { w: number; h: number; radius: number }, inner: string, cls = "") => put(x, y, s.w, s.h, inner, `place ${cls}`, `border-radius:${mm(s.radius)}`);
const cube = (x: number, y: number, inner = "", cls = "", style = "") => put(x, y, CUBE, CUBE, inner, `cell ${cls}`, style);
/** A panel with its name on a tab across its top edge. */
const panel = (x: number, y: number, w: number, h: number, name: string, cls = "") =>
  put(x, y, w, h, "", `panel ${cls}`) + `<div class="ptab ${cls}" style="position:absolute;left:${mm(x + w / 2)};top:${mm(y)}"><span>${name}</span></div>`;
/** Where a card lies off the board: a tab on the edge, as long as the card is wide (or tall, on the sides), reaching into the bleed. */
const ext = (side: "top" | "bottom" | "left" | "right", c: number, len: number, icon: string, label: string) => {
  const b = 3,
    box =
      side === "top" ? at(c - len / 2, -b, len, TAB + b) : side === "bottom" ? `left:${mm(c - len / 2)};bottom:${mm(-b)};width:${mm(len)};height:${mm(TAB + b)}` : side === "left" ? at(-b, c - len / 2, TAB + b, len) : `right:${mm(-b)};top:${mm(c - len / 2)};width:${mm(TAB + b)};height:${mm(len)}`;
  return `<div class="ext ${side}" style="position:absolute;${box}"><span>${ic(icon)}${label}</span></div>`;
};
/** Positions of n equal things of length len, gap apart, centred on c. */
const row = (n: number, len: number, gap: number, c: number) => Array.from({ length: n }, (_, i) => c + (i - (n - 1) / 2) * (len + gap));
/** A pocket of the 3D-printed overlay (print/three/overlays.ts): where a piece sits, in board millimetres; holes of one group make one printed piece. */
export interface Hole {
  group: string;
  x: number;
  y: number;
  w: number;
  h: number;
  r: number;
  /** Where the ties to its side neighbours run (board y), when the board draws them: the round track's two gilt lines. */
  tieY?: number[];
}
let HOLES: Hole[] | null = null;
const hole = (h: Hole) => HOLES?.push(h);
/** A 10 mm cube's pocket, 10.3 mm, centred in its printed cell. */
const CUBE_POCKET = 10.3;
const cubeHole = (group: string, x: number, y: number) => hole({ group, x: x + (CUBE - CUBE_POCKET) / 2, y: y + (CUBE - CUBE_POCKET) / 2, w: CUBE_POCKET, h: CUBE_POCKET, r: 1 });
/** A building tile's pocket: 0.4 mm larger all round than the tile (cut cardboard varies). */
const tileHole = (group: string, x: number, y: number) => hole({ group, x: x - 0.4, y: y - 0.4, w: BUILDING.w + 0.8, h: BUILDING.h + 0.8, r: BUILDING.radius + 0.4 });
const board = (deck: string, pic: string, parts: string[], cls = "") =>
  `<div class="nb ${cls}" style="--deck:${deck}"><div class="ground"><img src="${encodeURI(`file://${pic}`)}" alt=""></div>${parts.join("")}</div>`;

/* The Europe board, one A4 piece: the name and the rounds across its head; every building's pile, with its picture (each
 * improvement under the building it improves); the market's rows with their demand cells; the barracks. Off the board: the
 * Founding Fathers' deck and the salon's five above it; the pier's five stacks below it; the agent deck on its right; the events
 * and their discard on its left. */
const EUROPE = { w: 285, h: 198 };
const NAVY = "#1d3a57";
function europeBoard(l: Lang): Component {
  const { w: W, h: H } = EUROPE,
    m = 8;
  const parts: string[] = [];
  // off the board
  const fx = row(S.fathers.salon + 1, MINI.w, 3, W / 2);
  fx.forEach((c, i) => parts.push(ext("top", c, MINI.w, i ? "fathers" : "cards", esc(i ? L(l, "Salon", "Салон") : L(l, "Fathers", "Отцы")))));
  // the pier along the foot (the end stacks reach past the corners), the agent deck on the right, the events on the left
  row(S.pier.slots, CARD.w, 4, W / 2).forEach(c => parts.push(ext("bottom", c, CARD.w, "card", esc(L(l, "Pier", "Причал")))));
  parts.push(ext("right", H / 2, 40, "cards", esc(L(l, "Agent deck", "Колода агентов"))));
  const ey = row(2, CARD.h, 3, H / 2);
  parts.push(ext("left", ey[0]!, 40, "almanac", esc(L(l, "Events", "События"))));
  parts.push(ext("left", ey[1]!, 40, "cards", esc(L(l, "Events discard", "Сброс событий"))));
  // the head: the name, the rounds in a track
  parts.push(put(m + 1, 7, 74, 24, `${ic("king", "ic crown")}<div><b>${esc(L(l, "Europe", "Европа"))}</b><small>${esc(L(l, "The Old World", "Старый Свет"))}</small></div>`, "title"));
  const rounds = S.rounds.max,
    tx = 84,
    tw = W - m - tx,
    d = 16.5, // a well for the round marker, a 16 mm glass cabochon
    cy = 18,
    step = tw / rounds;
  parts.push(put(tx, cy - 5, tw, 10, "", "track"));
  for (let i = 0; i < rounds; i++) {
    const cx = tx + step * i + step / 2;
    parts.push(put(cx - d / 2, cy - d / 2, d, d, `<b>${i + 1}</b>`, "round"));
    // the track's gilt edge lines run .35 mm inside its 10 mm bar: the ties between the wells follow them
    hole({ group: "rounds", x: cx - 8.15, y: cy - 8.15, w: 16.3, h: 16.3, r: 8.15, tieY: [cy - 5 + 0.175, cy + 5 - 0.175] });
    parts.push(put(cx - step / 2, cy + d / 2 + 2, step, 3.4, `${year(i + 1)}`, "yr"));
  }
  // the buildings' piles
  const all = Object.values(R.buildings),
    base = all.filter(b => !b.improvement).sort((a, b) => a.timber - b.timber),
    k = base.length,
    py = 39,
    bg = (W - 2 * m - 2 * PAD - k * BUILDING.w) / (k - 1),
    by = py + TOP,
    ph = TOP + 2 * BUILDING.h + 2.6 + PAD;
  parts.push(panel(m, py, W - 2 * m, ph, esc(L(l, "Buildings", "Постройки"))));
  const pile = (b: (typeof all)[number], up = false) => `${img(art.building(b.id), "pic")}<b>${up ? ic("up") : ""}${esc(name(b, l))}</b>`;
  base.forEach((b, i) => {
    const x = m + PAD + i * (BUILDING.w + bg),
      up = all.find(u => u.requires === b.id);
    parts.push(place(x, by, BUILDING, pile(b), "tile"));
    // the overlay in two pieces besides the rounds, each fitting a 180 mm bed: the left piles with the market, the right piles with the demand cells and the barracks
    const half = i < Math.ceil(k / 2) ? "left" : "right";
    tileHole(half, x, by);
    if (up) parts.push(place(x, by + BUILDING.h + 2.6, BUILDING, pile(up, true), "tile up")), tileHole(half, x, by + BUILDING.h + 2.6);
  });
  // the market: a row per resource in its colour, prices left to right, the start price ringed; the demand cells after a rule
  const qy = py + ph + 5.4,
    my = qy + TOP,
    rg = 1.2,
    pg = 1.6,
    prices = S.market.maxPrice + 1,
    demand = S.players.max - 1,
    px = m + PAD + CUBE + 3.5,
    dx = px + prices * (CUBE + pg) - pg + 8,
    mEnd = dx + demand * (CUBE + pg) - pg,
    mh = RES.length * (CUBE + rg) - rg,
    qh = TOP + mh + PAD;
  parts.push(panel(m, qy, mEnd + PAD - m, qh, esc(L(l, "Market", "Рынок"))));
  parts.push(put(dx - 4.6, my, 0.3, mh, "", "vrule"));
  parts.push(`<div class="ptab sub" style="position:absolute;left:${mm((dx + mEnd) / 2)};top:${mm(qy)}"><span>${esc(L(l, "Demand", "Спрос"))}</span></div>`);
  RES.forEach((r, j) => {
    const y = my + j * (CUBE + rg),
      start = (R.resources as Record<string, { price: number }>)[r]?.price ?? 0,
      st = `--rc:${RES_COLOR[r]}`;
    parts.push(put(m + PAD, y, CUBE, CUBE, ic(r), "res", st));
    for (let v = 0; v < prices; v++) parts.push(cube(px + v * (CUBE + pg), y, `${v}`, `price${v === start ? " start" : ""}`, st)), cubeHole("left", px + v * (CUBE + pg), y);
    for (let i = 0; i < demand; i++) parts.push(cube(dx + i * (CUBE + pg), y, "", "demand", st)), cubeHole("right", dx + i * (CUBE + pg), y);
  });
  // the barracks: the yard for the Royal Army's cubes
  const kx = mEnd + PAD + 5,
    kw = W - m - kx;
  parts.push(panel(kx, qy, kw, qh, esc(L(l, "Barracks", "Казармы"))));
  parts.push(put(kx + PAD, my, kw - 2 * PAD, mh, "", "yard"));
  hole({ group: "right", x: kx + PAD, y: my, w: kw - 2 * PAD, h: mh, r: 2 });
  return { id: "05-europe-board", title: { en: "Europe board", ru: "Планшет Европы" }, ...EUROPE, radius: 3, stock: STOCK, pieces: [{ id: "europe-board", front: board(NAVY, art.file("Boards/Europe.png"), parts, "europe") }] };
}

/* A nation board, two to an A4 sheet: crest, name and starting deck; six building places; the warehouse and the hold. Off the
 * board, by tabs on its edges (the sides' only marks, not a card's height): the war's three colony slots above, the deck on the left and the discard on the right, the
 * Founding Fathers below. */
export const NATION = { w: 198, h: 112 };
function nationBoards(l: Lang, only?: string): Component {
  const { w: W, h: H } = NATION,
    m = 8;
  const one = (id: string) => {
    const n = R.nations[id]!,
      parts: string[] = [];
    // off the board
    const towns = ((l === "ru" ? ruText : enText) as Record<string, string>)[`colonies.${id}`]?.split(", ") ?? [];
    row(S.colony.max, CARD.w, 4, W / 2).forEach((c, i) => parts.push(ext("top", c, CARD.w, "colony", esc(towns[i] ?? `${L(l, "Colony", "Колония")} ${i + 1}`))));
    parts.push(ext("left", H / 2, 40, "cards", esc(L(l, "Deck", "Колода"))));
    parts.push(ext("right", H / 2, 40, "cards", esc(L(l, "Discard", "Сброс"))));
    row(S.fathers.max, MINI.w, 4, W / 2).forEach(c => parts.push(ext("bottom", c, MINI.w, "fathers", esc(L(l, "Founding Father", "Отец-основатель")))));
    // the head
    parts.push(put(m + 1, 8.4, 19, 19, `<svg viewBox="0 0 40 40" data-art="ART.emblemDisc('${id}',0,0,40,'${n.color}')"></svg>`, "crest"));
    parts.push(put(m + 25, 8, 150, 10, `<b>${esc(nationName(id, l))}<small>${"★".repeat(n.stars)}<em>${"★".repeat(Math.max(0, 5 - n.stars))}</em></small></b>`, "nname"));
    const deck = [...n.deck].sort((a, b) => Number(!R.agents[b]!.nation) - Number(!R.agents[a]!.nation));
    parts.push(
      `<div class="chips" data-fitw style="position:absolute;${at(m + 25, 19.4, 150, 7)}"><span>${deck.map(a => `<i class="${R.agents[a]!.nation ? "own" : ""}">${ic(EDU[R.agents[a]!.edu]!)}${esc(cap(name(R.agents[a]!, l)))}</i>`).join("")}</span></div>`
    );
    // six building places; the warehouse and the hold
    const g = 1.8,
      bw = 3 * BUILDING.w + 2 * g + 2 * PAD,
      sy = 33,
      sh = TOP + 2 * BUILDING.h + g + PAD;
    parts.push(panel(m, sy, bw, sh, esc(L(l, "Buildings", "Постройки"))));
    for (let i = 0; i < S.buildings.max; i++) {
      const x = m + PAD + (i % 3) * (BUILDING.w + g),
        y = sy + TOP + Math.floor(i / 3) * (BUILDING.h + g);
      parts.push(place(x, y, BUILDING, ic("building", "ic gh"), "tile"));
      tileHole("buildings", x, y);
    }
    const base = S.warehouse.base,
      slots = base + ((R.buildings.warehouse as { storage?: number } | undefined)?.storage ?? 6),
      wg = (2 * BUILDING.h + g - 4 * CUBE) / 3,
      hx0 = m + bw + 3.6,
      hx = W - m - PAD - CUBE,
      wx = hx0 + PAD;
    parts.push(panel(hx0, sy, W - m - hx0, sh, `${esc(L(l, "Warehouse", "Склад"))} · ${esc(L(l, "Hold", "Трюм"))}`));
    for (let i = 0; i < slots; i++) {
      const x = wx + (i % 3) * (CUBE + 1),
        y = sy + TOP + Math.floor(i / 3) * (CUBE + wg);
      parts.push(cube(x, y, i >= base ? ic("building") : "", i >= base ? "more" : "store"));
      cubeHole("warehouse", x, y);
    }
    parts.push(put(hx - 2.6, sy + TOP, 0.3, 4 * CUBE + 3 * wg, "", "vrule"));
    for (let i = 0; i < S.hold.size; i++) parts.push(cube(hx, sy + TOP + i * (CUBE + wg), ic("ship"), "hold")), cubeHole("warehouse", hx, sy + TOP + i * (CUBE + wg));
    return board(n.color, art.nation(id).src, parts, "nation");
  };
  return {
    id: "06-nation-boards",
    title: { en: "Nation boards", ru: "Планшеты наций" },
    ...NATION,
    radius: 3,
    stock: STOCK,
    pieces: Object.keys(R.nations)
      .filter(id => !only || id === only)
      .map(id => ({ id: `nation-${id}`, front: one(id) }))
  };
}

export const boards = (l: Lang): Component[] => [mapBoard(l, "painted"), mapBoard(l, "vector"), europeBoard(l), nationBoards(l)];

/** The overlays' pockets: the Europe board's, and one nation board's (every nation board is laid out alike). */
export function overlayHoles() {
  HOLES = [];
  europeBoard("en");
  const europe = HOLES;
  HOLES = [];
  const first = Object.keys(R.nations)[0]!;
  nationBoards("en", first);
  const nation = HOLES;
  HOLES = null;
  return [
    { id: "europe", title: "Europe board", ...EUROPE, holes: europe },
    { id: "nation", title: "Nation board", ...NATION, holes: nation }
  ];
}
