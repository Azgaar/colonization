/**
 * The game's tokens as 3D-printable files, built from the same list as the printed tokens (print/tokens.ts, so from the rules):
 * `pnpm print:3d` → ready plates in print/dist/3d/ (tokens-*.3mf, one object per token, a part per filament) and a picture of each kind; the STL parts in print/three/models/
 * and full plates for the printer's bed (`--bed=<mm>`, 180 by default: the Bambu Lab A1 mini; 256 for X1, P1 and A1), plus a README with counts, colours and slicer settings.
 * `--infantry=modelled` swaps the infantry model (models/infantry.stl) for the sturdier infantryman modelled in figures.ts in the
 * plates; the other infantryman is written as an STL either way (models/tokens-infantry-modelled or -sculpted.stl).
 *
 * Made for FDM, 0.4 mm nozzle, 0.2 mm layers, printed face up:
 * - flat tokens: a disc 2.4–2.8 mm thick, chamfered 0.4 mm at the bottom (against elephant's foot) and 0.3 mm at the top,
 *   the picture raised 0.6 mm (three layers) in a second colour; where a token has two faces, the back is a flush inlay
 *   in the first three layers, so it prints in the same two colours with no supports;
 * - ships, infantry, colonies and settlements: STL models from figures.ts, printed upright;
 * - ruin and wreck markers, in place of the black cubes: MARKERS_3D of each, figures from figures.ts;
 * - every raised line is at least 0.8 mm wide and every gap at least 0.6 mm: thinner details are dropped, smaller gaps closed.
 * The pictures are the game's own icons (packages/web/src/icons.ts), the numbers in Alegreya Sans; nation tokens are made by nations.ts.
 * Chrome draws each face; the outlines are traced from it (trace.ts) and OpenSCAD makes the solids.
 */
import { execFile } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { promisify } from "node:util";
import { shape } from "../../packages/web/src/icons.ts";
import { COLOURS, MARKERS as MARKERS_3D, nationsOf, R, ROOT, S } from "../model.ts";
import { clearPlates, outDir, plateFile, plateName, previewFile, stlFile, writeIndex } from "./out.ts";
import { tokens } from "../tokens.ts";
import { binaryStl, bounds, type Mesh, type Obj, parseStl, threeMf } from "./mesh.ts";
import { draw, type Face, fix, type Item, polygon } from "./faces.ts";
import { colony, infantry, infantryModelled, pips, ruin, SETTLEMENT, settlement, ship, wreck } from "./figures.ts";

const OPENSCAD = [process.env.OPENSCAD, "/Applications/OpenSCAD.app/Contents/MacOS/OpenSCAD", "/Applications/OpenSCAD-2021.01.app/Contents/MacOS/OpenSCAD", "/usr/bin/openscad", "/usr/local/bin/openscad", "/opt/homebrew/bin/openscad"].find(
  p => p && existsSync(p)
);
if (!OPENSCAD) throw new Error("OpenSCAD not found: install it or set OPENSCAD");
const run = promisify(execFile);
const OUT = outDir("tokens"),
  WORK = `${ROOT}/print/dist/.build/3d`;
const RELIEF = 0.6, // three layers of 0.2 mm
  CHAMFER_LO = 0.4,
  CHAMFER_HI = 0.3,
  RIM = 1.0;
const CREAM = "#f3ead3";
const MODELLED = process.argv.includes("--infantry=modelled");
// the infantryman left out of the plates, written as an STL only, to print instead
const ALT_PAWN = MODELLED ? { key: "infantry-sculpted", scad: () => infantry() } : { key: "infantry-modelled", scad: () => infantryModelled() };
/** Raised art: a little bolder; then everything narrower than 0.8 mm dropped and every gap under 0.6 mm closed. */
const FIX_RELIEF = { bold: 0.06, open: 0.4, close: 0.3 };
const FIX_SOLID = { bold: 0, open: 0.4, close: 0.3 };

/* ---- the pictures ---- */
const svg24 = (body: string) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" color="#000">${body}</svg>`;
const icon = (k: string) => svg24(shape(k));

/* ---- the tokens ---- */
type Kind =
  | { kind: "disc"; d: number; t: number; rim: boolean; top: Face; bottom?: Face }
  | { kind: "coin"; form: Form; sides: number; r: number; top: Face }
  | { kind: "figure"; scad: string; size: number; extra?: { name: string; scad: string } }; // from figures.ts; `extra`, a part of its own in the same colour, merged by the slicer
interface Design {
  key: string;
  group: string;
  shape: Kind;
  base: string; // colour of the body
  ink: string; // colour of the raised art and inlay
}
interface Token {
  id: string; // the piece's id in tokens.ts
  group: string;
  design: string;
  base: string;
  ink: string;
  copies: number;
  label: string;
}
const nation = (id: string) => R.nations[id]!;
/** The two nations of a colour never play in the same game: one set of figures serves both, made under the first nation's id. */
const otherOfColour = (id: string) => nationsOf(nation(id).color)[0]!.id !== id;
const colourNations = (id: string) => nationsOf(nation(id).color).map(n => n.en).join("/");
const disc = (d: number, top: Item[], bottom?: Item[], rim = false): Kind => ({
  kind: "disc",
  d,
  t: d >= 24 ? 2.8 : 2.4,
  rim,
  top: { w: d, h: d, rows: [{ cy: 0, gap: d * 0.05, items: top }] },
  bottom: bottom && { w: d, h: d, rows: [{ cy: 0, gap: 0, items: bottom }] }
});
/** Gold coins, one filament, made like the nation tokens: a flat body `base` mm thick, and `top` mm raised on it a border round
 *  the edge with the value inside. Each value has its own shape, so they sort by touch, and they grow with the value:
 *  `size` is the mean of two measures of the outline (a pointed shape looks larger than its area and smaller than its extent):
 *  the diameter of a disc of the same area and the mean of its width and height; the corners are rounded. */
const COIN = {
  base: 1,
  top: 1,
  border: 1.2, // three lines
  clear: 0.8, // two lines between the border and the value
  corner: 1.6,
  shape: {
    "1": { form: "circle", sides: 0, size: 17 },
    "3": { form: "reuleaux", sides: 3, size: 19 },
    "5": { form: "reuleaux", sides: 5, size: 21 },
    "10": { form: "polygon", sides: 10, size: 23 }
  } as Record<string, { form: Form; sides: number; size: number }>
};
type Form = "circle" | "polygon" | "reuleaux";
const shapeName = (x: { form: Form; sides: number }) =>
  x.form === "circle" ? "round" : `${x.form === "reuleaux" ? "Reuleaux " : ""}${{ 3: "triangle", 5: "pentagon", 10: "decagon" }[x.sides] ?? `${x.sides}-gon`}`;
/** A regular polygon's corners round its centre, one corner up, `r` from the centre. */
const corners = (sides: number, r: number) =>
  Array.from({ length: sides }, (_, i) => {
    const a = Math.PI / 2 + (2 * Math.PI * i) / sides;
    return [r * Math.cos(a), r * Math.sin(a)] as [number, number];
  });
const xy = (p: [number, number]) => `[${+p[0].toFixed(3)}, ${+p[1].toFixed(3)}]`;
/** A Reuleaux polygon's width (an odd number of corners `r` from the centre): from a corner to either opposite one. */
const reuleauxWidth = (sides: number, r: number) => 2 * r * Math.cos(Math.PI / (2 * sides));
/** The coin's outline round its centre, `r` the radius of its corners: a circle; a regular polygon with a corner up; or a Reuleaux
 *  polygon, corner up (an arc between each two corners, centred on the corner opposite, so it is as wide every way). Corners rounded. */
const coinOutline = (form: Form, sides: number, r: number) => {
  const round = `offset(r=${COIN.corner}) offset(delta=-${COIN.corner})`;
  if (form === "circle") return `circle(r=${r});`;
  if (form === "polygon") return `${round} polygon([${corners(sides, r).map(xy).join(", ")}]);`;
  const w = reuleauxWidth(sides, r);
  return `${round} intersection() { ${corners(sides, r).map(p => `translate(${xy(p)}) circle(r=${+w.toFixed(3)});`).join(" ")} }`;
};
/** A coin's shape for a value: its form, and the radius of its corners and of the circle inside it. */
const coinShape = (v: string) => {
  const { form, sides, size } = COIN.shape[v] ?? { form: "circle" as Form, sides: 0, size: 18 };
  let r: number, inner: number; // the corners' radius and the inner circle's
  if (form === "circle") r = inner = size / 2;
  else if (form === "reuleaux") {
    // at r = 1: as wide (w) every way; its area the polygon's and an arc's segment (angle π / sides, radius w) on each side
    const w = reuleauxWidth(sides, 1),
      t = Math.PI / sides,
      area = (sides / 2) * Math.sin((2 * Math.PI) / sides) + sides * ((w * w) / 2) * (t - Math.sin(t));
    r = size / ((Math.sqrt((4 * area) / Math.PI) + w) / 2);
    inner = (w - 1) * r;
  } else {
    const unit = corners(sides, 1),
      span = (k: 0 | 1) => Math.max(...unit.map(p => p[k])) - Math.min(...unit.map(p => p[k])),
      areaD = Math.sqrt((2 * sides * Math.sin((2 * Math.PI) / sides)) / Math.PI); // at r = 1
    r = size / ((areaD + (span(0) + span(1)) / 2) / 2);
    inner = r * Math.cos(Math.PI / sides);
  }
  return { form, sides, r, inner };
};
/** A gold coin: its value in the middle, as large as the shape's inner circle takes. */
const coin = (v: string): Kind => {
  const { form, sides, r, inner } = coinShape(v);
  const a = inner - COIN.border - COIN.clear, // the value's room
    w = 2 * r + 2;
  return { kind: "coin", form, sides, r, top: { w, h: w, rows: [{ cy: 0, gap: 0, items: [{ text: v, h: a * 1.25, maxW: a * 1.45 }] }] } };
};
/** Bells and crosses coins: the gold coin's shape for the value, and no number, only the icon, once for each point of value:
 *  one in the middle, or one toward each corner of the shape, as large as they fit inside the border without touching.
 *  `reach`: how far the icon's ink goes from the middle of its box, as a share of the box's height. */
const ICON_COIN = { gap: 1, reach: { bells: 0.75, crosses: 0.51 } as Record<string, number> };
/** How many of each bells and crosses coin to print in 3D: fewer than the printed set (about 100 bells and 60 crosses in all). */
const COPIES_3D: Record<string, number> = { "bells-1": 16, "bells-3": 8, "bells-5": 12, "crosses-1": 14, "crosses-3": 7, "crosses-5": 5 };
/** Two of each settlement: one on the map, one on its tribe's card to show which number the tribe has. */
const SETTLEMENT_COPIES = 2;
const iconCoin = (k: string, v: string): Kind => {
  const { form, sides, r, inner } = coinShape(v);
  const n = Number(v),
    m = COIN.border + COIN.clear,
    width = reuleauxWidth(sides, r),
    // how far a point is from the inside of the border (the outline drawn in by m; its rounded corners are within m)
    room = (p: [number, number]) =>
      form === "circle"
        ? r - m - Math.hypot(...p)
        : form === "reuleaux"
          ? Math.min(...corners(sides, r).map(c => width - m - Math.hypot(p[0] - c[0], p[1] - c[1])))
          : Math.min(...corners(sides, 1).map((c, i, all) => r * Math.cos(Math.PI / sides) - m - (p[0] * (c[0] + all[(i + 1) % sides]![0]) + p[1] * (c[1] + all[(i + 1) % sides]![1])) / (2 * Math.cos(Math.PI / sides))));
  // each icon in a circle of radius rho, its centre d from the middle toward a corner: as large as the room and its neighbours allow
  let best = { d: 0, rho: n > 1 ? -Infinity : inner - m };
  if (n > 1)
    for (let d = 0; d < r; d += 0.01) {
      const rho = Math.min(room([0, d]), d * Math.sin(Math.PI / n) - ICON_COIN.gap / 2);
      if (rho > best.rho) best = { d, rho };
    }
  const h = best.rho / ICON_COIN.reach[k]!,
    w = 2 * r + 2,
    rows = Array.from({ length: n }, (_, i) => {
      const a = Math.PI / 2 + (2 * Math.PI * i) / n;
      return { cx: best.d * Math.cos(a), cy: -best.d * Math.sin(a), gap: 0, items: [{ svg: icon(k), h, solid: true }] };
    });
  return { kind: "coin", form, sides, r, top: { w, h: w, rows } };
};

function plan() {
  const designs = new Map<string, Design>(),
    list: Token[] = [];
  const use = (key: string, group: string, make: () => Kind, base: string, ink: string) => {
    if (!designs.has(key)) designs.set(key, { key, group, shape: make(), base, ink });
  };
  for (const c of tokens("en")) {
    const group = c.id.replace(/^\d+-/, ""),
      d = c.w;
    for (const p of c.pieces) {
      let copies = COPIES_3D[p.id] ?? p.copies ?? 1;
      let m: RegExpMatchArray | null;
      let design = "",
        base = "",
        ink = CREAM,
        label = p.id;
      if ((m = p.id.match(/^(ship|pawn)-(\w+)$/))) {
        if (otherOfColour(m[2]!)) continue;
        design = m[1]!;
        base = nation(m[2]!).color;
        label = `${m[1] === "ship" ? "Ship" : "Infantry"}, ${colourNations(m[2]!)}`;
        use(design, group, () => (m![1] === "ship" ? { kind: "figure", scad: ship(), size: 35 } : { kind: "figure", scad: MODELLED ? infantryModelled() : infantry(), size: MODELLED ? 10 : 16 }), base, ink);
      } else if ((m = p.id.match(/^colony-(\w+)-\d+$/))) {
        if (otherOfColour(m[1]!)) continue;
        design = "colony";
        base = nation(m[1]!).color;
        label = `Colony, ${colourNations(m[1]!)}`;
        use(design, group, () => ({ kind: "figure", scad: colony(), size: 19 }), base, ink);
      } else if ((m = p.id.match(/^settlement-(\d+)$/))) {
        design = p.id;
        copies = SETTLEMENT_COPIES;
        base = "#8a4b22";
        label = `Settlement ${m[1]}`;
        use(design, group, () => ({ kind: "figure", scad: settlement(), size: 16, extra: { name: "pips", scad: pips(Number(m![1])) } }), base, ink);
      } else if (p.id.startsWith("nation-")) continue; // their own design: print/three/nations.ts
      else if (p.id === "round" || p.id === "first") {
        design = p.id;
        base = p.id === "round" ? "#1d3a57" : "#7c2419";
        label = p.id === "round" ? "Round marker" : "First player";
        use(design, group, () => disc(d, [p.id === "round" ? { svg: icon("almanac"), h: d * 0.52 } : { svg: icon("king"), h: d * 0.56, solid: true }]), base, ink);
      } else if ((m = p.id.match(/^(gold|bells|crosses)-(\d+)$/))) {
        const k = m[1] as "gold" | "bells" | "crosses";
        design = p.id;
        base = { gold: "#d9a21c", bells: "#b8652a", crosses: "#6b4a9b" }[k];
        ink = base; // one filament
        label = `${{ gold: "Gold", bells: "Bells", crosses: "Crosses" }[k]} ${m[2]}`;
        use(design, group, () => (k === "gold" ? coin(m![2]!) : iconCoin(k, m![2]!)), base, ink);
      } else throw new Error(`no 3D design for token ${p.id}: add one to print/three/build.ts`);
      list.push({ id: p.id, group, design, base, ink, copies, label });
    }
  }
  // ruin and wreck markers, in place of the black cubes
  for (const k of ["ruin", "wreck"] as const) {
    const base = k === "ruin" ? "#8c8577" : "#6b4a2b";
    use(k, "ruins-wrecks", () => ({ kind: "figure", scad: k === "ruin" ? ruin() : wreck(), size: 22 }), base, base);
    list.push({ id: k, group: "ruins-wrecks", design: k, base, ink: base, copies: MARKERS_3D, label: k === "ruin" ? "Ruin marker" : "Wreck marker" });
  }
  return { designs: [...designs.values()], list };
}

/* ---- solids ---- */

function scad(d: Design, poly: Record<string, ReturnType<typeof polygon>>): Record<string, string> {
  const s = d.shape;
  if (s.kind === "figure") return { base: s.scad, ...(s.extra ? { [s.extra.name]: s.extra.scad } : {}) };
  if (s.kind === "coin") {
    // art cleaned with round offsets (sharp ones throw spikes out of acute corners): strokes under one line dropped, gaps under 0.3 mm closed
    return {
      base: `$fa = 6; $fs = 0.2;
module art() { ${poly.top!.scad} }
module outline() { ${coinOutline(s.form, s.sides, s.r)} }
union() {
  linear_extrude(${COIN.base}) outline();
  translate([0, 0, ${COIN.base}]) linear_extrude(${COIN.top}) union() {
    difference() { outline(); offset(delta=-${COIN.border}) outline(); }
    intersection() { offset(r=-0.15) offset(r=0.15) offset(r=0.2) offset(r=-0.2) art(); offset(delta=-${COIN.border + COIN.clear}) outline(); }
  }
}`
    };
  }
  const r = s.d / 2,
    T = s.t,
    hiR = r - CHAMFER_HI;
  // the body's profile, turned round the axis: bottom chamfer, side, top chamfer, and on coins a raised rim
  const prof: [number, number][] = s.rim
    ? [[0, 0], [r - CHAMFER_LO, 0], [r, CHAMFER_LO], [r, T + RELIEF - CHAMFER_HI], [hiR, T + RELIEF], [r - RIM, T + RELIEF], [r - RIM, T], [0, T]]
    : [[0, 0], [r - CHAMFER_LO, 0], [r, CHAMFER_LO], [r, T - CHAMFER_HI], [hiR, T], [0, T]];
  const clip = s.rim ? r - RIM - 0.6 : r - 1.1;
  const top = `intersection() { ${fix(FIX_RELIEF)} art_top(); circle(r=${clip}); }`;
  const bottom = poly.bottom?.scad ? `mirror([1, 0, 0]) intersection() { ${fix(FIX_RELIEF)} art_bottom(); circle(r=${r - 1.4}); }` : "";
  const head = `$fa = 12; $fs = 0.2;
module art_top() { ${poly.top!.scad} }
module art_bottom() { ${poly.bottom?.scad ?? ""} }
module body() { rotate_extrude($fn = 160) polygon(${JSON.stringify(prof.map(p => p.map(n => +n.toFixed(3))))}); }`;
  return {
    base: `${head}\n${bottom ? `difference() { body(); translate([0, 0, -0.01]) linear_extrude(${RELIEF + 0.01}) ${bottom} }` : "body();"}`,
    ink: `${head}\nunion() { translate([0, 0, ${T}]) linear_extrude(${RELIEF}) ${top} ${bottom ? `linear_extrude(${RELIEF}) ${bottom}` : ""} }`
  };
}

async function pool<T>(jobs: (() => Promise<T>)[], n = 8): Promise<T[]> {
  const out: T[] = new Array(jobs.length);
  let next = 0;
  await Promise.all(
    Array.from({ length: n }, async () => {
      while (next < jobs.length) {
        const i = next++;
        out[i] = await jobs[i]!();
      }
    })
  );
  return out;
}

/* ---- plates: shelves on a square bed, 8 mm clear of its edge, 4 mm between pieces; a two-colour plate keeps its far corner
 * (TOWER mm square) free for the slicer's prime tower ---- */
const BED = Number(process.argv.find(a => a.startsWith("--bed="))?.slice(6) ?? 180),
  EDGE = 8,
  GAP = 4,
  TOWER = 60;
function plates(items: { obj: number; w: number; h: number; lo: number[] }[], depth = BED, tower = 0) {
  const sorted = [...items].sort((a, b) => b.h - a.h || b.w - a.w);
  const out: { obj: number; x: number; y: number }[][] = [];
  let cur: { obj: number; x: number; y: number }[] = [],
    x = EDGE,
    y = EDGE,
    shelf = 0;
  for (const it of sorted) {
    const right = (y: number) => (tower && y + it.h > depth - tower ? BED - tower : BED - EDGE);
    if (x + it.w > right(y)) (x = EDGE), (y += shelf + GAP), (shelf = 0);
    if (y + it.h > depth - EDGE) out.push(cur), (cur = []), (x = EDGE), (y = EDGE), (shelf = 0);
    cur.push({ obj: it.obj, x: x - it.lo[0]!, y: y - it.lo[1]! });
    x += it.w + GAP;
    shelf = Math.max(shelf, it.h);
  }
  if (cur.length) out.push(cur);
  return out;
}

/* ---- the build ---- */
const t0 = Date.now();
rmSync(OUT, { recursive: true, force: true });
clearPlates("tokens");
for (const d of [OUT, WORK]) mkdirSync(d, { recursive: true });
const { designs, list } = plan();

// 1. the faces, drawn and traced
const faces: { d: Design; slot: string; f: Face }[] = [];
for (const d of designs) {
  if (d.shape.kind === "figure") continue;
  faces.push({ d, slot: "top", f: d.shape.top });
  if (d.shape.kind === "disc" && d.shape.bottom) faces.push({ d, slot: "bottom", f: d.shape.bottom });
}
const masks = await draw(faces.map(x => x.f), WORK);
const polys = new Map<string, Record<string, ReturnType<typeof polygon>>>(designs.map(d => [d.key, {}]));
faces.forEach((x, i) => {
  const p = polys.get(x.d.key) ?? {};
  p[x.slot] = polygon(x.f, masks[i]!);
  polys.set(x.d.key, p);
});
console.log(`3d: ${faces.length} faces traced (${((Date.now() - t0) / 1000).toFixed(1)} s)`);

// 2. the solids, a part per filament
const jobs: { d: Design; part: string; src: string }[] = designs.flatMap(d => Object.entries(scad(d, polys.get(d.key)!)).map(([part, src]) => ({ d, part, src })));
const meshes = new Map<string, Mesh>();
await pool([
  async () => {
    const f = `${WORK}/${ALT_PAWN.key}.base`;
    writeFileSync(`${f}.scad`, ALT_PAWN.scad());
    await run(OPENSCAD, ["-o", `${f}.stl`, `${f}.scad`], { maxBuffer: 1 << 26 });
    writeFileSync(stlFile("tokens", ALT_PAWN.key), binaryStl(parseStl(readFileSync(`${f}.stl`, "utf8")), `${ALT_PAWN.key} base`));
  },
  ...jobs.map(j => async () => {
    const f = `${WORK}/${j.d.key}.${j.part}`;
    writeFileSync(`${f}.scad`, j.src);
    await run(OPENSCAD, ["-o", `${f}.stl`, `${f}.scad`], { maxBuffer: 1 << 26 });
    const m = parseStl(readFileSync(`${f}.stl`, "utf8"));
    if (!m.t.length) throw new Error(`3d: ${j.d.key} ${j.part} came out empty`);
    meshes.set(`${j.d.key}.${j.part}`, m);
    writeFileSync(stlFile("tokens", `${j.d.key}.${j.part}`), binaryStl(m, `${j.d.key} ${j.part}`));
  })
]);
console.log(`3d: ${jobs.length} parts made (${((Date.now() - t0) / 1000).toFixed(1)} s)`);

// 3. a 3MF for each kind of token: one object a token, its parts coloured
const partsOf = (t: Token) =>
  Object.keys(scad(designs.find(d => d.key === t.design)!, polys.get(t.design)!)).map(part => ({ name: part, mesh: meshes.get(`${t.design}.${part}`)!, color: part === "ink" ? t.ink : t.base }));
const objOf = (t: Token): Obj => ({ name: t.id, parts: partsOf(t) });
const groups = [...new Set(list.map(t => t.group))];

// 4. plates: the player pieces, each kind of coin, the settlements, the markers, the ruins and wrecks; every copy
// the player colours' pieces are the same shapes: one plate, printed once in each colour
const playerColours = COLOURS.map(c => `${c} (${nationsOf(c).map(n => n.en).join(", ")})`).join(", ");
const plateSets: { name: string; title: string; tokens: Token[]; each?: string }[] = [
  { name: "player", title: `Player pieces: a ship, an infantryman and ${S.colony.max} colonies`, tokens: list.filter(t => t.base === COLOURS[0]), each: playerColours },
  ...["gold", "bells", "crosses"].map(k => ({ name: `coins-${k}`, title: `Coins: ${k}`, tokens: list.filter(t => t.id.startsWith(`${k}-`)) })),
  { name: "settlements", title: `Settlements: ${SETTLEMENT_COPIES} of each number, one for the map and one for the tribe's card`, tokens: list.filter(t => t.id.startsWith("settlement-")) },
  { name: "markers", title: "Round and first-player markers", tokens: list.filter(t => /^(round|first)$/.test(t.id)) },
  { name: "ruins-wrecks", title: "Ruin and wreck markers", tokens: list.filter(t => t.id === "ruin" || t.id === "wreck") }
];
const placed = new Set(plateSets.flatMap(p => p.tokens.map(t => t.id)));
const loose = list.filter(t => !placed.has(t.id) && !COLOURS.includes(t.base));
if (loose.length) plateSets.push({ name: "other", title: "Other tokens", tokens: loose });
const plateFiles: { name: string; title: string; n: number; pieces: number; colors: string[]; each?: string }[] = [];
for (const set of plateSets) {
  if (!set.tokens.length) continue;
  const objs = set.tokens.map(objOf);
  const items = set.tokens.flatMap((t, i) => {
    const b = bounds({ v: objs[i]!.parts.flatMap(p => p.mesh.v), t: [] });
    return Array.from({ length: t.copies }, () => ({ obj: i, w: b.size[0]!, h: b.size[1]!, lo: b.lo }));
  });
  const ps = plates(items, BED, new Set(objs.flatMap(o => o.parts.map(x => x.color))).size > 1 ? TOWER : 0);
  ps.forEach((p, k) => {
    const name = ps.length > 1 ? `${set.name}-${k + 1}` : set.name;
    writeFileSync(plateFile("tokens", name), threeMf(objs, p, `Colonization: ${set.title}`));
    plateFiles.push({ name, title: set.title, n: ps.length, pieces: p.length, colors: [...new Set(objs.flatMap(o => o.parts.map(x => x.color.toUpperCase())))], each: set.each });
  });
}

// 5. previews: each kind of token, coloured, rendered by OpenSCAD
for (const g of groups) {
  const ds = designs.filter(d => d.group === g);
  const step = Math.max(...ds.map(d => (d.shape.kind === "disc" ? d.shape.d : d.shape.kind === "coin" ? 2 * d.shape.r : d.shape.kind === "figure" ? d.shape.size : 26))) + 6;
  const cols = Math.ceil(Math.sqrt(ds.length));
  const body = ds
    .map((d, i) =>
      Object.keys(scad(d, polys.get(d.key)!))
        .map(part => `translate([${(i % cols) * step}, ${-Math.floor(i / cols) * step}, 0]) color("${part === "ink" ? d.ink : d.base}") import("${stlFile("tokens", `${d.key}.${part}`)}");`)
        .join("\n")
    )
    .join("\n");
  writeFileSync(`${WORK}/preview-${g}.scad`, body);
  try {
    await run(OPENSCAD, ["-o", previewFile("tokens", g), "--imgsize=1600,1200", "--viewall", "--autocenter", "--camera=0,0,0,28,0,0,0", "--projection=ortho", "--colorscheme=Tomorrow", `${WORK}/preview-${g}.scad`], { maxBuffer: 1 << 26 });
  } catch (e) {
    console.log(`3d: no preview for ${g} (${(e as Error).message.split("\n")[0]})`);
  }
}

// 6. the README
const mm = (n: number) => `${+n.toFixed(1)}`;
const size = (d: Design) => {
  const b = bounds({ v: Object.keys(scad(d, polys.get(d.key)!)).flatMap(p => meshes.get(`${d.key}.${p}`)?.v ?? []), t: [] });
  return `${mm(b.size[0]!)} × ${mm(b.size[1]!)} × ${mm(b.size[2]!)}`;
};
const rows = designs.map(d => {
  const ts = list.filter(t => t.design === d.key);
  const n = ts.reduce((s, t) => s + t.copies, 0);
  const cols = [...new Set(ts.map(t => t.base))].join(", ");
  const parts = Object.keys(scad(d, polys.get(d.key)!));
  const label = new Set(ts.map(t => t.label)).size > 1 ? ts[0]!.label.replace(/, [^,]+$/, "") : ts[0]!.label;
  return `| ${label} | ${n} | ${size(d)} | ${cols}${parts.includes("ink") ? ` + ${d.ink}` : ""} | ${parts.join(" + ")} |`;
});
writeFileSync(
  `${OUT}/README.md`,
  `# Colonization — 3D-printed tokens

Built by \`pnpm print:3d\` from the same list as the printed tokens (\`print/tokens.ts\`, so from the rules): change a count or add a nation, run it again.
Sizes in millimetres (width × depth × height as printed). Pictures are the game's own icons, traced; numbers in Alegreya Sans.

## Files

- Ready plates, in \`print/dist/3d/\` with all the other 3D parts' plates, for a ${BED} × ${BED} mm bed${BED === 180 ? " (Bambu Lab A1 mini; for X1, P1 or A1 run `pnpm print:3d --bed=256`)" : ""}, every copy placed. Open one, check the filaments, slice, print.
${plateFiles.map(p => `  - \`${plateName("tokens", p.name)}.3mf\` — ${p.title}${p.n > 1 ? ` (plate ${p.name.split("-").pop()} of ${p.n})` : ""}: ${p.pieces} pieces, ${p.each ? `one filament; **print it ${COLOURS.length} times**, once in each player colour: ${p.each}` : `filaments in AMS order ${p.colors.map((c, i) => `${i + 1} ${c}`).join(", ")}`}`).join("\n")}

## Tokens

| Token | Print | Size | Colours | Parts |
|---|---|---|---|---|
${rows.join("\n")}

The two nations of one colour never play in the same game, so they share one set of figures: for each of the ${COLOURS.length} colours a ship, an infantryman and ${S.colony.max} colonies.
Nation tokens are made apart, as two-colour squares with one filament swap: \`pnpm print:3d:nations\` → \`print/dist/3d/nations-*.3mf\`.

## Design

- Flat tokens: 2.4 mm thick under 24 mm across, 2.8 mm from 24 mm up; art raised ${RELIEF} mm (three 0.2 mm layers).
- Gold coins, one filament: a ${COIN.base} mm flat body, and ${COIN.top} mm raised on it a ${COIN.border} mm border and the value. A shape for each value, growing with it: ${Object.entries(COIN.shape).map(([v, x]) => `${v} ${shapeName(x)} ${x.size} mm`).join(", ")} (the mean of the same-area diameter and of width and height).
- Bells and crosses coins: the same shapes for the same values, with no number: only the icon, once for each point of value (one in the middle; three or five toward the corners). Fewer than the printed set: ${["bells", "crosses"].map(k => `${k} ${["1", "3", "5"].map(v => `${COPIES_3D[`${k}-${v}`]} × ${v}`).join(", ")} (${["1", "3", "5"].reduce((s, v) => s + COPIES_3D[`${k}-${v}`]! * +v, 0)} in all)`).join("; ")}.
- Edges: ${CHAMFER_LO} mm chamfer at the bottom (no elephant's foot), ${CHAMFER_HI} mm at the top.
- Ships, infantry, colonies and settlements are figures, printed upright. The ship is a three-master model, 25 mm tall; its hull is longer than a map cell, and its bowsprit and stern castle reach further over the edges; its stern castle, sail bottoms and bow lean out a little past 45°, so test one ship and add supports only if the castle sags. The infantryman, ${MODELLED ? "a sturdy line infantryman in tricorn, lapelled coat and gaiters, at order arms" : "a Continental soldier in tricorn with his musket grounded"}, 26 mm tall, ${MODELLED ? "stands on a 10 mm square base, a cube's size, so he fits a pocket of the ship's hold; every part is at least 0.8 mm thick and only his hat's brim leans past 45°" : "stands on his own sculpted 16 mm round base, too wide for a pocket of the ship's hold; his musket is about 0.8 mm thick, so print him slowly"}. ${MODELLED ? "The sculpted Continental soldier, 26 mm tall on his own 16 mm round base, too wide for the hold, is in `print/three/models/tokens-infantry-sculpted.stl`; print it instead if you like (`pnpm print:3d` puts him on the plates)." : "A sturdier infantryman, a line infantryman in tricorn, lapelled coat and gaiters at order arms, 26 mm tall on a 10 mm square base that fits the hold, every part at least 0.8 mm thick, is in `print/three/models/tokens-infantry-modelled.stl`; print it instead if you like (`pnpm print:3d --infantry=modelled` puts him on the plates)."} A colony is four houses on a 19 mm round base. A settlement is a tipi of bark shingles on its own round base, ${SETTLEMENT} mm tall (${mm(14.7 * SETTLEMENT / 18)} × ${mm(14.9 * SETTLEMENT / 18)} mm at the foot), well inside a map cell; its number is that many pips on the side of its rim round the back, round domes 1 mm across pointing outward, a part of their own in the tipi's colour that the slicer merges into it. ${SETTLEMENT_COPIES} of each number: one for the map, one for the tribe's card. The doormat's strands and the pine needles' tips are finer than a nozzle draws and come out rough. It needs no supports.
- Ruin and wreck markers stand in for the black cubes on revealed ruins and wrecks (remove one when a pawn or ship takes the card): ${MARKERS_3D} of each, enough for 99 games in 100 even with every tile revealed and nothing taken; in the rare game with more, use black cubes for the rest. The ruin is a stepped temple in ruins, 15.7 × 18 × 8.3 mm on its own flat plinth; it needs no supports. The wreck is a broken ship on rocks, 21.5 × 7.8 × 12.9 mm; its rigging is finer than a 0.4 mm nozzle draws and mostly comes out missing, and its bowsprit leans past 45°, so test one without supports first.
- On the flat tokens every raised line is at least 0.8 mm wide and every gap at least 0.6 mm, so a 0.4 mm nozzle draws them all; finer details of the art were dropped on purpose.
- Single colour: ships, infantry, colonies, settlements, ruins and wrecks. Everything else is two colours, but prints fine in one if you give both parts the same filament.

## Slicer settings (Bambu Studio / OrcaSlicer / PrusaSlicer)

- 0.4 mm nozzle, 0.2 mm layers (the art is exactly three layers; 0.12 mm layers also work), PLA or PLA Matte.
- 2 walls, 15 % infill (gyroid), no supports (but see the ship above), no brim (a brim helps only the pawns on a cold bed).
- Prime tower: an A1 mini purges colour changes through its chute, so the tower can stay off (these plates change colour only a few times). To use one, every plate leaves its back right corner (${TOWER} mm square) free for it.
- Filaments: each part already carries its filament number, in the order listed for its plate above, so load the AMS slots in that order and slice.
- Checked: every plate was sliced with Bambu Studio's command line on the A1 mini 0.4 presets (0.20 mm Standard, PLA Basic) with the tower off: all slice, and each uses all its filaments. About 14.5 hours and 380 g of PLA for the whole set.
- Two-colour plates: the colour change happens only in the first three and the last three layers, so purge is small; set "flush into object infill" to save filament.
- Seam: "back" or "aligned". Ironing the coins' top surface makes the numbers and icons crisp.
- First layer 0.2 mm at 100 % flow; a smooth PEI plate gives the inlaid backs a glossy face, a textured plate a matt one.
`
);
writeIndex();
console.log(`3d: ${list.reduce((s, t) => s + t.copies, 0)} tokens, ${designs.length} designs, ${plateFiles.length} plates → print/dist/3d (${((Date.now() - t0) / 1000).toFixed(1)} s)`);
