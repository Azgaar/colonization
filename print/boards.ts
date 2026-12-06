/**
 * The boards, drawn from the rules: the map board (a frame of four L pieces round the tiles: the Europe ring, the open sea); the Europe board, one
 * A4 piece (the rounds, every building's pile, the market, the barracks; the salon and the pier lie beside it); and a board for
 * each nation, two to an A4 sheet (the treasury, six building places, the warehouse, the hold). Gold, bells and crosses are
 * tokens, so no board has a track for them.
 * Every place is the real size of the tile or 10 mm cube that goes on it; cards lie beside the boards, at tabs their own width.
 */
import { BUILDING, CARD, MINI } from "./cards.ts";
import type { Component } from "./layout.ts";
import { art, cap, esc, img, L, type Lang, name, nationName, R, S, year } from "./model.ts";
import { CELL_MM, grid, GRID, OCEAN_MM, SEA_DEEP, SEAMLESS } from "./tiles.ts";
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

/* ---- the map board: no board under the tiles, only a frame round them, the Europe ring outside the open sea. It is four like L
 * pieces, each a corner and half of the two sides beside it, that lock at the middle of every side with a dovetail: the tab on
 * one arm's end, the socket in the other's. Each piece fits a 180 mm printer bed: printed in 3D (print/three/frame.ts) with its
 * art glued on top, or glued on board and cut. The art is the web map's: open water, Europe's ring hatched, no words; drawn
 * once for the whole frame, so each corner has its own sheet. ---- */
type Pt = readonly [number, number];
/** The frame's geometry, in millimetres from the outer corner of the top-left piece, y down; every piece is this one turned. */
export const FRAME = (() => {
  const C = CELL_MM,
    ring = S.ring.europe + S.ring.openSea,
    side = (S.map.size * 3 + 2 * ring) * C,
    arm = side / 2,
    width = ring * C, // the rings' cells, exactly: the tiles' room is in the tiles (TILE_PLAY)
    tab = { len: 5, root: 9, tip: 13 },
    mid = width / 2;
  // clockwise from the outer corner: the top arm with its tab, the inner edge, the left arm with its socket
  const outline: Pt[] = [
    [0, 0],
    [arm, 0],
    [arm, mid - tab.root / 2],
    [arm + tab.len, mid - tab.tip / 2],
    [arm + tab.len, mid + tab.tip / 2],
    [arm, mid + tab.root / 2],
    [arm, width],
    [width, width],
    [width, arm],
    [mid + tab.root / 2, arm],
    [mid + tab.tip / 2, arm - tab.len],
    [mid - tab.tip / 2, arm - tab.len],
    [mid - tab.root / 2, arm],
    [0, arm]
  ];
  // the socket, carried 2 mm past the arm's end, to cut it with some play
  const flare = (tab.tip - tab.root) / 2 / tab.len,
    socket: Pt[] = [
      [mid - tab.root / 2 + 2 * flare, arm + 2],
      [mid - tab.tip / 2, arm - tab.len],
      [mid + tab.tip / 2, arm - tab.len],
      [mid + tab.root / 2 - 2 * flare, arm + 2]
    ];
  return { C, ring, side, arm, width, tab, w: arm + tab.len, h: arm, outline, socket };
})();
const path = (pts: readonly Pt[]) => `M${pts.map(([x, y]) => `${+x.toFixed(3)} ${+y.toFixed(3)}`).join("L")}Z`;

/** Runs in the page: the ocean picture made seamless as on the tiles (print/tiles.ts), so it repeats as it is, every wave one way. */
const SEAMLESS_SEA = `${SEAMLESS}
window.tasks.push(async () => {
  const els = [...document.querySelectorAll('svg.mapb image.sea')];
  if (!els.length) return;
  const im = new Image(); im.src = els[0].getAttribute('href'); await im.decode();
  const c = document.createElement('canvas'); c.width = c.height = im.naturalWidth;
  const g = c.getContext('2d'); g.drawImage(im, 0, 0);
  const t = seamless({ d: g.getImageData(0, 0, c.width, c.height).data, w: c.width, h: c.height });
  g.putImageData(new ImageData(t.d, t.w, t.h), 0, 0);
  const url = URL.createObjectURL(await new Promise(ok => c.toBlob(ok, 'image/png')));
  await Promise.all(els.map(e => new Promise(ok => { e.addEventListener('load', ok, { once: true }); e.addEventListener('error', ok, { once: true }); e.setAttribute('href', url); })));
});
`;

function mapBoard(l: Lang): Component {
  const { C, side, arm: A, width: Wd, w, h, outline } = FRAME,
    B = 3, // bleed
    s = C / 64; // the web map's units: 64 to a cell
  const n = (v: number) => +v.toFixed(3);
  // The whole frame, drawn once over the board, so the water and the hatching run on across every joint and every wave keeps its
  // way; each piece is cut from its own corner of it (the pieces are alike, their pictures are not).
  const pic: string[] = [];
  // the water: the tiles' own ocean at their scale, repeated as it is (made seamless in the page), shaded as their open sea is
  const T = OCEAN_MM,
    href = encodeURI(`file://${art.file("Terrain/ocean.png")}`);
  for (let i = -1; i * T < side + B; i++) for (let j = -1; j * T < side + B; j++) pic.push(`<image class="sea" href="${href}" x="${n(i * T - 0.1)}" y="${n(j * T - 0.1)}" width="${n(T + 0.2)}" height="${n(T + 0.2)}" preserveAspectRatio="none"/>`);
  pic.push(`<rect x="${-B}" y="${-B}" width="${side + 2 * B}" height="${side + 2 * B}" fill="rgb(22 92 138)" fill-opacity=".5"/><rect x="${-B}" y="${-B}" width="${side + 2 * B}" height="${side + 2 * B}" fill="rgb(10 52 92)" fill-opacity="${SEA_DEEP}"/>`);
  // Europe, as on the web map: fine light hatching over its ring, fainter towards the edge, and a thin line on its inner side.
  // The fade is in bands that meet edge to edge, each the hatching at one strength under the web map's rounded corners (no masks:
  // they print unreliably; no overlaps: they show as beads along the lines).
  const r = (38 * Math.PI) / 180,
    dir = [Math.cos(r), Math.sin(r)] as const,
    nor = [-Math.sin(r), Math.cos(r)] as const,
    p = 13 * s,
    L2 = side * 1.5,
    lines: string[] = [];
  for (let k = Math.floor(-L2 / p); k * p < L2; k++) {
    const t = k * p + 6.475 * s; // the stripe's middle in the web map's pattern
    lines.push(`M${n(nor[0] * t - dir[0] * L2)} ${n(nor[1] * t - dir[1] * L2)}l${n(2 * dir[0] * L2)} ${n(2 * dir[1] * L2)}`);
  }
  // inset a from the board's edge: the web map's corner radius there, and how strong the hatching is
  const radius = (a: number) => (29 + (62 - a / s) / 2) * s,
    strength = (a: number) => Math.max(0, Math.min(1, 1 - (62 - a / s) / 2 / 30)) ** 0.9;
  const rr = (a: number) => {
    const x0 = n(a), x1 = n(side - a), q = n(radius(a));
    return `M${n(a + q)} ${x0}H${n(side - a - q)}A${q} ${q} 0 0 1 ${x1} ${n(a + q)}V${n(side - a - q)}A${q} ${q} 0 0 1 ${n(side - a - q)} ${x1}H${n(a + q)}A${q} ${q} 0 0 1 ${x0} ${n(side - a - q)}V${n(a + q)}A${q} ${q} 0 0 1 ${n(a + q)} ${x0}Z`;
  };
  const BANDS = 16,
    bands: string[] = [];
  for (let j = 0; j < BANDS; j++) {
    const a0 = (j * C) / BANDS,
      a1 = ((j + 1) * C) / BANDS,
      m = strength((a0 + a1) / 2),
      band = `${rr(a0)} ${rr(a1)}`;
    bands.push(`<clipPath id="mapl-band${j}"><path d="${band}" clip-rule="evenodd"/></clipPath>`);
    pic.push(`<path d="${band}" fill-rule="evenodd" fill="#bfe3ea" fill-opacity="${n(0.06 * m)}"/><path clip-path="url(#mapl-band${j})" d="${lines.join("")}" stroke="#f6e2ae" stroke-opacity="${n(0.46 * m)}" stroke-width="${n(1.35 * s)}"/>`);
  }
  pic.push(`<rect x="${C}" y="${C}" width="${side - 2 * C}" height="${side - 2 * C}" rx="${n(28 * s)}" fill="none" stroke="#f6dfa4" stroke-opacity=".72" stroke-width="${n(1.7 * s)}"/>`);
  // the cell grid, as on the tiles: across both rings, along the line between them, and just inside the edge the tiles lie against
  // (the lines that end there bend into that one); at the joint in the middle of each side, a line just inside each piece, as
  // where two tiles meet. Every line starts on a cell's corner, so its dashes match the tiles'. One side, turned four times.
  const e = GRID.width / 2,
    top: [number, number, number, number][] = [];
  const at = (x: number) => (Math.abs(x - A) < 0.01 ? [A - e, A + e] : Math.abs(x - Wd) < 0.01 ? [Wd - e] : Math.abs(x - (side - Wd)) < 0.01 ? [side - Wd + e] : [x]);
  for (let k = 1; k * C < side - 0.01; k++) for (const x of at(k * C)) top.push([x, 0, x, Wd]);
  top.push([C, C, side - C, C], [Wd - e, Wd - e, side - Wd + e, Wd - e]);
  const turn = ([x, y]: [number, number], k: number): [number, number] => (k ? turn([side - y, x], k - 1) : [x, y]);
  pic.push(
    grid(
      [0, 1, 2, 3]
        .flatMap(k => top.map(([x0, y0, x1, y1]) => [turn([x0, y0], k), turn([x1, y1], k)]))
        .map(([[x0, y0], [x1, y1]]) => `M${n(x0)} ${n(y0)}L${n(x1)} ${n(y1)}`)
        .join("")
    )
  );
  // only the ring and its bleed: the tiles' place stays white on the sheet
  const ring = `M${-B} ${-B}H${side + B}V${side + B}H${-B}Z M${Wd + B} ${Wd + B}V${side - Wd - B}H${side - Wd - B}V${Wd + B}Z`;
  const defs = `<defs>${bands.join("")}<clipPath id="mapl-ring"><path d="${ring}" clip-rule="evenodd"/></clipPath><clipPath id="mapl-cut"><path d="${path(outline)}"/></clipPath></defs>`;
  const corners = [
    { id: "nw", name: L(l, "Top left", "Верхний левый") },
    { id: "ne", name: L(l, "Top right", "Верхний правый") },
    { id: "se", name: L(l, "Bottom right", "Нижний правый") },
    { id: "sw", name: L(l, "Bottom left", "Нижний левый") }
  ];
  // corner k is the top-left piece turned k quarters clockwise round the frame's centre: on the sheet it is turned back, so every
  // piece lies on its sheet alike, its art 3 mm past every edge (no cut line: it is cut from behind, along the piece); on the waste
  // in its middle, which corner it is and an arrow to the top of the board
  const front = (k: number, corner: string) =>
    `<div class="mapl"><svg class="mapb" viewBox="${-B} ${-B} ${w + 2 * B} ${h + 2 * B}" style="position:absolute;left:${mm(-B)};top:${mm(-B)};width:${mm(w + 2 * B)};height:${mm(h + 2 * B)}">${defs}<g class="art"><g transform="rotate(${-90 * k} ${A} ${A})" clip-path="url(#mapl-ring)">${pic.join("")}</g></g><g class="which" transform="translate(${n((Wd + A) / 2)} ${n((Wd + A) / 2)})"><path transform="rotate(${-90 * k})" d="M0 -14 5 -6H1.6V6H-1.6V-6H-5Z"/><text y="${k % 2 ? 22 : 24}" text-anchor="middle">${esc(corner)}</text></g></svg></div>`;
  return {
    id: "03-map-board",
    title: { en: "Map board", ru: "Игровое поле" },
    w,
    h,
    radius: 0,
    gap: 2 * B, // the whole bleed kept on the sheet: the paper is glued on the piece and cut from behind along its edge, tabs and sockets too
    stock: {
      en: "Paper, glued on the 3D-printed frame pieces (pnpm print:3d:map) and cut from behind along their edges",
      ru: "Бумага, наклеенная на детали рамки из 3D-принтера (pnpm print:3d:map) и обрезанная с изнанки по их краю"
    },
    pieces: corners.map((c, k) => ({ id: `map-frame-${c.id}`, front: front(k, c.name) })),
    script: SEAMLESS_SEA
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
  /** A nest on a slide: joined to its neighbours in the group by a channel, so the piece in it slides from one to the next (the round track). */
  slide?: boolean;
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
    hole({ group: "rounds", x: cx - 8.15, y: cy - 8.15, w: 16.3, h: 16.3, r: 8.15, slide: true });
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

export const boards = (l: Lang): Component[] => [mapBoard(l), europeBoard(l), nationBoards(l)];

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
