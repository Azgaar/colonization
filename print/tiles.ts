/**
 * The map tiles: 3 × 3 cells each, 21.5 mm a cell (64.5 mm square, twelve to an A4 sheet), face down until explored.
 * The ground is painted in the page as the game paints its map (packages/web/src/map/terrain.ts): textures blended across wavy cell edges,
 * lit relief, beaches, shallows and surf, trees, peaks and dunes; then villages, ruins and wrecks are drawn with the game's own sprites,
 * and each bonus resource as its bare icon, thinly outlined, as the game's overview shows it. Each village is drawn in the style of the tribe it belongs to (DD-217).
 */
import { type Component, grid as sheetGrid } from "./layout.ts";
import { art, R } from "./model.ts";
import { north, rose } from "./ornaments.ts";

export const CELL_MM = 21.5;
const TILE = CELL_MM * 3;
/** The tile's size on the grid, and its room: a tile is made (printed in 3D, its paper trimmed to it) this much smaller on every
 *  side, so tiles side by side fit the map board's opening; its art is drawn for the full size. */
export const TILE_MM = TILE;
export const TILE_PLAY = 0.1;
/** The tiles' gap on the sheet: each tile keeps half of it as bleed. */
export const TILE_GAP = 2;
/** The gluing rig (print/three/rig.ts) as the tile sheets need to know it: its border round the block of tiles; the two cuts
 *  that part it into four pieces for a printer's bed, down the middle of the sheet and across the pockets just above the gap
 *  nearest the middle; and the punch marks, the same on every sheet, fronts and backs alike, each over a needle hole in the rig:
 *  one near each corner of the sheet and one at the middle of each side, beside the joint there. The bottom ones lie higher than
 *  the top ones are low, clear of the sheet's caption, so the sheet goes on the rig one way up only. All in mm from the sheet's
 *  top left. */
export const RIG = (() => {
  const border = 5,
    g = sheetGrid({ w: TILE, h: TILE, gap: TILE_GAP }, true),
    pitch = TILE + TILE_GAP,
    left = g.x0,
    top = g.y0,
    right = g.x0 + g.cols * pitch - TILE_GAP,
    bottom = g.y0 + g.rows * pitch - TILE_GAP,
    x = g.cols % 2 ? g.pw / 2 : g.pw / 2 + pitch / 2, // the middle of a pocket
    y = top + Math.round(g.rows / 2) * pitch - TILE_GAP - 8, // 8 mm above the gap nearest the middle, in the pockets
    side = 4, // the holes this far in from the sheet's left and right edges, in the rig's border there
    head = 6, // and this far from its top edge, where a home printer still prints
    foot = 9, // and from its bottom edge, above the caption
    beside = 5; // the holes at the middle of a side: this far from the cut, on the top or left piece
  const [pw, ph] = [g.pw, g.ph];
  const punch = [
    [side, head],
    [pw - side, head],
    [side, ph - foot],
    [pw - side, ph - foot],
    [x - beside, head],
    [x - beside, ph - foot],
    [side, y - beside],
    [pw - side, y - beside]
  ] as const;
  return { border, block: { left, top, right, bottom }, cut: { x, y }, punch };
})();
/** The cell grid that ties the map together: on every tile, each of its edges too, and over the map board's rings, in one style:
 *  dashed, ten dashes to a cell, a dash on every cell corner (each line starts on one, mid-dash), so the dashes run on from tile to
 *  tile and onto the board. */
export const GRID = { color: "#ffffff", opacity: 0.6, width: 0.28, dash: [1.25, CELL_MM / 10 - 1.25] as const };
/** A path of grid lines (mm), drawn in the grid's style. */
export const grid = (d: string) =>
  `<path d="${d}" fill="none" stroke="${GRID.color}" stroke-opacity="${GRID.opacity}" stroke-width="${GRID.width}" stroke-dasharray="${GRID.dash.map(v => +v.toFixed(3)).join(" ")}" stroke-dashoffset="${(GRID.dash[0] / 2).toFixed(3)}"/>`;
/** A w × h piece's cell lines, its edges among them: each edge's line just inside the cut (and the tile's room), so cutting never
 *  shaves it; where two pieces meet, their lines lie side by side. */
export const gridLines = (w: number, h: number, cell: number, inset = GRID.width / 2) => {
  const e = inset,
    xs = [e, ...Array.from({ length: Math.round(w / cell) - 1 }, (_, i) => (i + 1) * cell), w - e],
    ys = [e, ...Array.from({ length: Math.round(h / cell) - 1 }, (_, i) => (i + 1) * cell), h - e];
  return [...xs.map(x => `M${+x.toFixed(3)} 0V${h}`), ...ys.map(y => `M0 ${+y.toFixed(3)}H${w}`)].join("");
};

/** Page code shared by the tiles and the map board: a texture ({ d, w, h }, RGBA) made to repeat as it is, with no seams and no
 *  mirroring, so every wave keeps its way. Each edge is faded into a copy shifted by half the texture; the middle stays as painted. */
export const SEAMLESS = String.raw`
function seamless(t) {
  const N = t.w, H = N >> 1, s = t.d, o = new Uint8ClampedArray(N * N * 4), band = 0.2;
  const a = Float32Array.from({ length: N }, (_, i) => { const u = Math.min(1, Math.min(i, N - 1 - i) / (band * N)); return u * u * (3 - 2 * u); });
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const ax = a[x], ay = a[y], x2 = (x + H) % N, y2 = (y + H) % N;
    const w0 = ax * ay, w1 = (1 - ax) * ay, w2 = ax * (1 - ay), w3 = (1 - ax) * (1 - ay);
    const p0 = (y * N + x) * 4, p1 = (y * N + x2) * 4, p2 = (y2 * N + x) * 4, p3 = (y2 * N + x2) * 4;
    for (let k = 0; k < 3; k++) o[p0 + k] = w0 * s[p0 + k] + w1 * s[p1 + k] + w2 * s[p2 + k] + w3 * s[p3 + k];
    o[p0 + 3] = 255;
  }
  return { d: o, w: N, h: N };
}
`;
/** The ocean picture's scale on the tiles: one repeat across 224 / OCEAN map units, 64 to a cell. */
export const OCEAN = 0.9;
export const OCEAN_MM = (224 / OCEAN) * (CELL_MM / 64);
/** The open sea's shade on the map board: the tiles' sea darkens away from land up to .45; this is it a cell or two out. */
export const SEA_DEEP = 0.2;

const PAINTER = String.raw`
(() => {
${SEAMLESS}
const KINDS = ['ocean', 'forest', 'grassland', 'mountains', 'desert', 'tundra'];
function rnd(x, y) { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
function noise(x, y) { const a = Math.floor(x), b = Math.floor(y), u = x - a, v = y - b, s = u * u * (3 - 2 * u), q = v * v * (3 - 2 * v); return (rnd(a, b) * (1 - s) + rnd(a + 1, b) * s) * (1 - q) + (rnd(a, b + 1) * (1 - s) + rnd(a + 1, b + 1) * s) * q; }
const mix = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const CELL = 64, K = 5.2, PAD = 9; // map units per cell; pixels per unit (about 380 dpi); units of bleed painted round the tile
async function textures() {
  const out = {};
  await Promise.all(KINDS.map(k => new Promise(ok => { const im = new Image(); im.onload = () => { const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.drawImage(im, 0, 0); out[k] = { d: g.getImageData(0, 0, im.width, im.height).data, w: im.width, h: im.height }; ok(); }; im.src = TERRAIN[k]; })));
  out.ocean = seamless(out.ocean); // the sea repeats as it is, so its waves keep one way on every tile and on the board
  return out;
}
const TINT = { 2: [128, 168, 62], 1: [58, 96, 48], 3: [150, 140, 122], 4: [226, 190, 122], 5: [196, 206, 200] };
// mirrored repeat: no seams whatever the texture (the land's); the sea, made seamless, repeats as it is
const mirror = (v, n) => { const m = ((v % (2 * n)) + 2 * n) % (2 * n); return m < n ? m : 2 * n - 1 - m; };
const wrap = (v, n) => ((v % n) + n) % n;
function paint(tile, tex, seed) {
  const U = 3 * CELL + 2 * PAD, N = Math.round(U * K), f = new Uint8Array(N * N);
  const sx = seed * 977, sy = seed * 613;
  const cellAt = (X, Y) => { // X, Y in tile units
    const wx = X + (noise((X + sx) / 26, (Y + sy) / 26) - 0.5) * 36 + (noise((X + sx) / 8 + 50, (Y + sy) / 8) - 0.5) * 11,
      wy = Y + (noise((X + sx) / 26 + 90, (Y + sy) / 26 + 40) - 0.5) * 36 + (noise((X + sx) / 8, (Y + sy) / 8 + 70) - 0.5) * 11;
    // near the tile's edge the cells meet straight, so that tiles butt cleanly
    const e = Math.min(X, Y, 3 * CELL - X, 3 * CELL - Y), k = Math.max(0, Math.min(1, e / 14));
    const cx = Math.min(2, Math.max(0, Math.floor((X + (wx - X) * k) / CELL))), cy = Math.min(2, Math.max(0, Math.floor((Y + (wy - Y) * k) / CELL)));
    return cy * 3 + cx;
  };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) f[y * N + x] = KINDS.indexOf(tile[cellAt(x / K - PAD, y / K - PAD)].terrain);
  const field = (goal) => {
    const d = new Float32Array(N * N).fill(1e4), r = 1.41;
    for (let i = 0; i < N * N; i++) if (goal(f[i])) d[i] = 0;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x; let v = d[i]; if (x) v = Math.min(v, d[i - 1] + 1); if (y) { v = Math.min(v, d[i - N] + 1); if (x) v = Math.min(v, d[i - N - 1] + r); if (x < N - 1) v = Math.min(v, d[i - N + 1] + r); } d[i] = v; }
    for (let y = N - 1; y >= 0; y--) for (let x = N - 1; x >= 0; x--) { const i = y * N + x; let v = d[i]; if (x < N - 1) v = Math.min(v, d[i + 1] + 1); if (y < N - 1) { v = Math.min(v, d[i + N] + 1); if (x) v = Math.min(v, d[i + N - 1] + r); if (x < N - 1) v = Math.min(v, d[i + N + 1] + r); } d[i] = v; }
    return d;
  };
  const land = v => v > 0, toLand = field(land), toSea = field(v => v === 0);
  const ground = (v, X, Y, s) => { const t = tex[KINDS[v]], k = s * t.w / 224, r = v ? mirror : wrap, i = r(Math.floor((Y + sy) * k), t.h) * t.w + r(Math.floor((X + sx) * k), t.w); return [t.d[i * 4], t.d[i * 4 + 1], t.d[i * 4 + 2]]; };
  const J = [[0, 0], [7, 2], [-7, -2], [2, 8], [-3, -8]].map(([a, b]) => [Math.round(a * K), Math.round(b * K)]);
  const c = document.createElement('canvas'); c.width = c.height = N;
  const g = c.getContext('2d'), im = g.createImageData(N, N), o = im.data;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = y * N + x, v = f[i], X = x / K - PAD, Y = y / K - PAD;
    let col;
    if (land(v)) {
      let acc = [0, 0, 0];
      for (const [a, b] of J) { const qx = x + a, qy = y + b, u = qx >= 0 && qy >= 0 && qx < N && qy < N ? f[qy * N + qx] : v, w = land(u) ? u : v, t = mix(ground(w, X, Y, 1.15), TINT[w], w === 3 || w === 1 ? 0.55 : 0.36); acc[0] += t[0]; acc[1] += t[1]; acc[2] += t[2]; }
      col = [acc[0] / 5, acc[1] / 5, acc[2] / 5];
      const h = (noise((X + sx) / 30, (Y + sy) / 30) - noise((X + sx + 5) / 30, (Y + sy + 5) / 30)) * 1.5 + (noise((X + sx) / 11, (Y + sy) / 11) - noise((X + sx + 2) / 11, (Y + sy + 2) / 11)) * 0.5;
      col = mix(col, h > 0 ? [255, 244, 206] : [24, 44, 40], Math.min(0.4, Math.abs(h)));
      const d = toSea[i] / K, u = 4 + noise((X + sx) / 14, (Y + sy) / 14) * 4;
      if (d < u) col = mix(col, [236, 214, 160], 0.88 - (d / u) * 0.5);
      if (d < 1.1) col = mix(col, [120, 96, 60], 0.45);
    } else {
      const d = toLand[i] / K;
      let t = ground(0, X, Y, ${OCEAN});
      col = mix(mix(t, [22, 92, 138], 0.5), [10, 52, 92], Math.min(0.45, Math.max(0, d - 40) / 200));
      if (d < 60) col = mix(col, [92, 190, 184], 0.8 * (1 - d / 60) ** 1.4);
      const wave = Math.sin(d / 2.6 + noise((X + sx) / 16, (Y + sy) / 16) * 5);
      if (d < 22 && wave > 0.86) col = mix(col, [236, 248, 242], 0.5 * (1 - d / 22));
      if (d < 2.4) col = mix(col, [246, 250, 240], 0.85);
      const qx = x - Math.round(4 * K), qy = y - Math.round(5 * K);
      if (qx >= 0 && qy >= 0 && land(f[qy * N + qx])) col = mix(col, [8, 40, 60], 0.35);
    }
    o[i * 4] = col[0]; o[i * 4 + 1] = col[1]; o[i * 4 + 2] = col[2]; o[i * 4 + 3] = 255;
  }
  g.putImageData(im, 0, 0);
  scatter(g, tile, f, N, seed);
  return c.toDataURL('image/jpeg', 0.93);
}
const TREES = { forest: 22, mountains: 5, grassland: 7, desert: 5, tundra: 8 };
function scatter(g, tile, f, N, seed) {
  const items = [];
  for (let c = 0; c < 9; c++) {
    const t = tile[c].terrain;
    if (t === 'ocean') continue;
    const x0 = (c % 3) * CELL, y0 = Math.floor(c / 3) * CELL, busy = !!tile[c].poi;
    for (let k = 0; k < TREES[t]; k++) {
      const x = x0 + 4 + rnd(c * 3 + 1 + seed * 31, k * 7) * 56, y = y0 + 8 + rnd(k * 5, c * 3 + 2 + seed * 17) * 54;
      if (busy && Math.hypot(x - x0 - 32, y - y0 - 34) < 25) continue;
      if (tile[c].bonus && Math.hypot(x - x0 - 50, y - y0 - 50) < 14) continue;
      const px = Math.round((x + PAD) * K), py = Math.round((y + PAD) * K);
      if (f[py * N + px] !== KINDS.indexOf(t)) continue;
      items.push([y, x, t, rnd(k + seed, c)]);
    }
  }
  items.sort((a, b) => a[0] - b[0]);
  g.save(); g.scale(K, K); g.translate(PAD, PAD);
  for (const [y, x, t, r] of items) {
    if (t === 'forest') {
      const s = 4.6 + r * 2.6, pine = r > 0.45;
      g.fillStyle = '#0c241c66'; g.beginPath(); g.ellipse(x + 2.5, y + 1.5, s, s * 0.45, 0, 0, 7); g.fill();
      g.fillStyle = pine ? ['#274f33', '#2f5c38', '#1f4630'][(r * 9 | 0) % 3] : ['#4d7a34', '#5d8a3a', '#416d33'][(r * 9 | 0) % 3];
      if (pine) { g.beginPath(); g.moveTo(x - s * 0.75, y + 1); g.lineTo(x, y - s * 2.2); g.lineTo(x + s * 0.75, y + 1); g.fill(); g.fillStyle = '#ffffff1f'; g.beginPath(); g.moveTo(x - s * 0.75, y + 1); g.lineTo(x, y - s * 2.2); g.lineTo(x - s * 0.1, y + 1); g.fill(); }
      else { g.beginPath(); g.arc(x, y - s * 0.7, s, 0, 7); g.fill(); g.fillStyle = '#e8f0a82e'; g.beginPath(); g.arc(x - s * 0.3, y - s * 1.05, s * 0.5, 0, 7); g.fill(); }
    } else if (t === 'mountains') {
      const s = 12 + r * 9;
      g.fillStyle = '#1c28283d'; g.beginPath(); g.ellipse(x + 6, y + 2, s * 1.1, s * 0.3, 0, 0, 7); g.fill();
      g.fillStyle = '#8d8676'; g.beginPath(); g.moveTo(x - s, y + 3); g.lineTo(x - s * 0.2, y - s * 1.25); g.lineTo(x + s * 0.3, y - s * 0.85); g.lineTo(x + s, y + 3); g.fill();
      g.fillStyle = '#5c584f'; g.beginPath(); g.moveTo(x - s * 0.2, y - s * 1.25); g.lineTo(x + s * 0.3, y - s * 0.85); g.lineTo(x + s, y + 3); g.lineTo(x + s * 0.05, y + 3); g.lineTo(x + s * 0.12, y - s * 0.5); g.fill();
      g.fillStyle = '#fbfaf4'; g.beginPath(); g.moveTo(x - s * 0.5, y - s * 0.72); g.lineTo(x - s * 0.2, y - s * 1.25); g.lineTo(x + s * 0.3, y - s * 0.85); g.lineTo(x + s * 0.08, y - s * 0.66); g.lineTo(x - s * 0.12, y - s * 0.84); g.lineTo(x - s * 0.28, y - s * 0.6); g.fill();
    } else if (t === 'grassland') { g.strokeStyle = r > 0.5 ? '#5d862f' : '#8fb04a'; g.lineWidth = 1.3; g.beginPath(); for (const k of [-2.4, 0, 2.4]) { g.moveTo(x + k * 0.5, y); g.lineTo(x + k, y - 4.6); } g.stroke(); }
    else if (t === 'desert') { g.strokeStyle = '#b98c4a88'; g.lineWidth = 1.4; g.beginPath(); g.arc(x, y + 5, 9 + r * 5, 3.7, 5.6); g.stroke(); }
    else { g.fillStyle = r > 0.5 ? '#ffffffb0' : '#8a9a8ea0'; g.beginPath(); g.ellipse(x, y, 5 + r * 5, 2.4, 0, 0, 7); g.fill(); }
  }
  g.restore();
}
window.tasks.push(async () => {
  const tex = await textures(), done = new Map();
  for (const el of document.querySelectorAll('.tile[data-cells]')) {
    const id = +el.dataset.n, key = el.dataset.cells;
    if (!done.has(key)) done.set(key, paint(JSON.parse(key), tex, id));
    const img = el.querySelector('img.ground');
    img.src = done.get(key);
    await img.decode();
  }
});
})();
`;

export function tiles(): Component {
  const terrain = Object.fromEntries(["ocean", "forest", "grassland", "mountains", "desert", "tundra"].map(k => [k, `file://${art.file(`Terrain/${k}.png`)}`]));
  const bleedMm = (9 / 64) * CELL_MM; // the painted bleed, PAD units
  const front = (t: (typeof R.tiles)[number]) => {
    // each ruin and wreck of a tile in its own picture: ART.ruin and ART.wreck take consecutive numbers to different pictures
    const seen = { ruin: 0, wreck: 0 };
    const sprites = t.cells
      .map((c, i) => {
        const x = (i % 3) * CELL_MM,
          y = Math.floor(i / 3) * CELL_MM;
        const out: string[] = [];
        if (c.poi) {
          const call =
            c.poi === "village" ? `ART.village('${c.tribe}', ${R.tribes[c.tribe!]!.population})` : c.poi === "ruin" ? `ART.ruin(${t.id * 3 + seen.ruin++})` : `ART.wreck(${t.id * 3 + seen.wreck++})`;
          out.push(`<svg class="poi" viewBox="0 0 64 64" style="left:${x + 2.2}mm;top:${y + 1.6}mm;width:${CELL_MM - 4.4}mm;height:${CELL_MM - 4.4}mm" data-art="${call}"></svg>`);
        }
        // as the game's overview draws it: the bare pictogram, thinly outlined, 22 units of the cell's 64, in its bottom right corner;
        // held 2 mm in from the corner, clear of the cut and the grid
        const size = (CELL_MM * 22) / 64,
          at = CELL_MM - size - 2;
        if (c.bonus) out.push(`<svg class="bonus" viewBox="0 0 24 24" style="left:${x + at}mm;top:${y + at}mm;width:${size}mm;height:${size}mm"><use href="#i-${c.bonus}" filter="url(#halo)"/></svg>`);
        return out.join("");
      })
      .join("");
    return `<div class="tile" data-n="${t.id}" data-cells='${JSON.stringify(t.cells)}'><img class="ground" style="left:-${bleedMm}mm;top:-${bleedMm}mm;width:${TILE + 2 * bleedMm}mm;height:${TILE + 2 * bleedMm}mm" alt=""><svg class="grid" viewBox="0 0 ${TILE} ${TILE}">${grid(gridLines(TILE, TILE, CELL_MM, TILE_PLAY + GRID.width / 2))}</svg>${sprites}</div>`;
  };
  // Backs: one engraved chart, the same on every tile; its lines meet across neighbouring tiles, so the face-down map reads as one sheet.
  const back = `<div class="tile-back" style="background:#24577a"><svg class="chart" viewBox="-3 -3 72 72"><path d="${[0, 11, 22, 33, 44, 55, 66].map(v => `M${v} -3V69M-3 ${v}H69`).join("")}" stroke="#f8f2e4" stroke-opacity=".16" stroke-width=".2"/><path d="M-3 -3L69 69M69 -3L-3 69M33 -3V69M-3 33H69" stroke="#f8f2e4" stroke-opacity=".26" stroke-width=".25" stroke-dasharray="1 1"/><g transform="translate(33 33)">${rose(17, { light: "#f8f2e4", dark: "#a9cbd8", ink: "#24577a", ring: "#f8f2e4" }, { lily: true, ticks: true })}</g></svg><div class="arrow">${north(9, "#f8f2e4", "#24577a")}</div></div>`;
  return {
    id: "01-map-tiles",
    title: { en: "Map tiles", ru: "Фрагменты карты" },
    w: TILE,
    h: TILE,
    radius: 0,
    gap: TILE_GAP,
    punch: RIG.punch,
    stock: {
      en: "Board or 1.5–2 mm greyboard laminated both sides; square corners, so the tiles butt together",
      ru: "Переплётный картон 1,5–2 мм, оклеенный с двух сторон; прямые углы, чтобы фрагменты стыковались"
    },
    pieces: R.tiles.map(t => ({ id: `tile-${t.id}`, front: front(t), back })),
    script: `const TERRAIN = ${JSON.stringify(terrain)};\n${PAINTER}`
  };
}
