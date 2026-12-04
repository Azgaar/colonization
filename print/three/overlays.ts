/**
 * 3D-printed overlays for the Europe and nation boards: low, thin rings glued on the printed cardboard so cubes, tiles and the
 * round marker stay in their places. `pnpm print:3d:boards [--bed=<mm>]` → print/dist/3d-boards/ with an STL per piece, 3MF
 * plates for the printer's bed, and pictures of each board with its overlay in place.
 *
 * The pockets come from the boards' own layout (print/boards.ts), so they stay where the printed places are:
 * - cubes: 10.3 mm pockets centred in the printed 12 mm cells (the ring traces the cell's edge);
 * - building tiles: 0.4 mm larger than the tile all round;
 * - the round marker, a 16 mm glass cabochon: 16.3 mm wells.
 * Every pocket has a WALL mm ring round it; rings that touch merge, and short ties join each ring to its neighbours, so the holes
 * of one group make one piece. Where pieces meet, the piece made first keeps the wall.
 */
import { execFile } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { promisify } from "node:util";
import { Chrome } from "../chrome.ts";
import { type Hole, overlayHoles } from "../boards.ts";
import { ROOT } from "../model.ts";
import { binaryStl, bounds, type Mesh, type Obj, parseStl, threeMf } from "./mesh.ts";

const OPENSCAD = [process.env.OPENSCAD, "/Applications/OpenSCAD.app/Contents/MacOS/OpenSCAD", "/Applications/OpenSCAD-2021.01.app/Contents/MacOS/OpenSCAD", "/usr/bin/openscad", "/usr/local/bin/openscad", "/opt/homebrew/bin/openscad"].find(
  p => p && existsSync(p)
);
if (!OPENSCAD) throw new Error("OpenSCAD not found: install it or set OPENSCAD");
const run = promisify(execFile);
const OUT = `${ROOT}/print/dist/3d-boards`,
  WORK = `${ROOT}/print/dist/.build/3d-boards`;
const HEIGHT = 1, // five 0.2 mm layers
  WALL = 0.8, // two lines of a 0.4 mm nozzle
  TIE = 0.8, // the bars joining rings
  NEAR = 8, // rings this far apart or closer are tied to each other
  COLOR = "#c9a24a";
const BED = Number(process.argv.find(a => a.startsWith("--bed="))?.slice(6) ?? 180),
  EDGE = 4,
  GAP = 5;

const f = (n: number) => +n.toFixed(3);
/** A rounded rectangle (a circle when it is round), in the y-up coordinates of a piece whose top edge is at y1. */
const rect = (x: number, y: number, w: number, h: number, r: number, y1: number) => {
  if (Math.abs(w - h) < 1e-6 && r >= w / 2 - 1e-6) return `translate([${f(x + w / 2)}, ${f(y1 - y - h / 2)}]) circle(d=${f(w)});`;
  const rr = Math.max(0.01, Math.min(r, w / 2 - 0.01, h / 2 - 0.01));
  return `translate([${f(x + rr)}, ${f(y1 - y - h + rr)}]) offset(r=${f(rr)}) square([${f(w - 2 * rr)}, ${f(h - 2 * rr)}]);`;
};
type Box = { x: number; y: number; w: number; h: number };

/** A bar across the gap between two pockets that face each other (side by side or one above the other), at the middle of the span they share; null when they don't face. */
function tie(a: Box, b: Box, at = 0.5): { box: Box; gap: number } | null {
  const ov = (a0: number, a1: number, b0: number, b1: number) => [Math.max(a0, b0), Math.min(a1, b1)] as const;
  const [y0, y1] = ov(a.y, a.y + a.h, b.y, b.y + b.h),
    [x0, x1] = ov(a.x, a.x + a.w, b.x, b.x + b.w);
  if (y1 - y0 > 2) {
    const [l, r] = a.x < b.x ? [a, b] : [b, a],
      gap = r.x - (l.x + l.w),
      c = y0 + (y1 - y0) * at;
    if (gap > 0) return { gap, box: { x: l.x + l.w - WALL / 2, y: c - TIE / 2, w: gap + WALL, h: TIE } };
  }
  if (x1 - x0 > 2) {
    const [t, u] = a.y < b.y ? [a, b] : [b, a],
      gap = u.y - (t.y + t.h),
      c = x0 + (x1 - x0) * at;
    if (gap > 0) return { gap, box: { x: c - TIE / 2, y: t.y + t.h - WALL / 2, w: TIE, h: gap + WALL } };
  }
  return null;
}

const hits = (a: Box, b: Box) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
/**
 * The ties of one piece: each pocket to its nearest neighbours; then, while the piece falls apart, two bridges between its parts,
 * across the narrowest gap and as far apart as the gaps allow. No tie crosses a keep-out (the panels' name tabs).
 */
function ties(holes: Hole[], keep: Box[]): Box[] {
  const clear = (b: Box) => !keep.some(k => hits(b, k));
  const out: Box[] = [],
    up = holes.map((_, i) => i),
    find = (i: number): number => (up[i] === i ? i : (up[i] = find(up[i]!))),
    join = (i: number, j: number) => (up[find(i)] = find(j));
  for (let i = 0; i < holes.length; i++)
    for (let j = i + 1; j < holes.length; j++) {
      const t = tie(holes[i]!, holes[j]!);
      if (!t || t.gap > NEAR) continue;
      // nothing between them
      const between = holes.some((o, k) => k !== i && k !== j && tie(holes[i]!, o) && tie(o, holes[j]!) && (tie(holes[i]!, o)!.gap < t.gap && tie(o, holes[j]!)!.gap < t.gap));
      if (between) continue;
      if (t.gap > 2 * WALL) {
        const a = holes[i]!,
          b = holes[j]!,
          // ties where the board draws them, else one at the middle of the shared span
          // (off the middle a round pocket's ring curves away from the gap, so these run from centre to centre: the pockets cut them back to the rings)
          [l, r] = a.x < b.x ? [a, b] : [b, a],
          boxes = a.tieY && b.tieY && t.box.h === TIE ? a.tieY.map(y => ({ x: l.x + l.w / 2, y: y - TIE / 2, w: r.x + r.w / 2 - (l.x + l.w / 2), h: TIE })) : [t.box];
        if (!boxes.every(clear)) continue;
        out.push(...boxes);
      }
      join(i, j);
    }
  for (;;) {
    // every clear bridge between two parts, from the part of the first pocket
    const roots = [...new Set(holes.map((_, i) => find(i)))];
    if (roots.length < 2) break;
    const cand: { box: Box; gap: number; to: number }[] = [];
    for (let i = 0; i < holes.length; i++)
      for (let j = 0; j < holes.length; j++) {
        if (find(i) !== roots[0] || find(j) === roots[0]) continue;
        for (const at of [0.15, 0.3, 0.5, 0.7, 0.85]) {
          const t = tie(holes[i]!, holes[j]!, at);
          if (t && clear(t.box)) cand.push({ ...t, to: find(j) });
        }
      }
    if (!cand.length) throw new Error("overlay: a piece's parts cannot be joined without crossing a tab");
    const gap = Math.min(...cand.map(c => c.gap)),
      first = cand.find(c => c.gap === gap)!,
      mid = (b: Box) => [b.x + b.w / 2, b.y + b.h / 2],
      dist = (a: Box, b: Box) => Math.hypot(mid(a)[0]! - mid(b)[0]!, mid(a)[1]! - mid(b)[1]!);
    const second = cand.filter(c => c.to === first.to && c.gap <= gap + 2).sort((a, b) => dist(b.box, first.box) - dist(a.box, first.box))[0]!;
    out.push(first.box);
    if (dist(second.box, first.box) > 5) out.push(second.box);
    join(first.to, roots[0]!);
  }
  return out;
}

interface Piece {
  board: string;
  name: string;
  holes: Hole[];
  x0: number; // the piece's extent in board millimetres
  y0: number;
  w: number;
  h: number;
}

function extent(board: string, name: string, holes: Hole[]): Piece {
  const x0 = Math.min(...holes.map(h => h.x)) - WALL,
    y0 = Math.min(...holes.map(h => h.y)) - WALL,
    x1 = Math.max(...holes.map(h => h.x + h.w)) + WALL,
    y1 = Math.max(...holes.map(h => h.y + h.h)) + WALL;
  return { board, name, holes, x0, y0, w: x1 - x0, h: y1 - y0 };
}

/** A piece's outline in 2D: its rings and ties, minus every pocket of the board and the rings of the pieces made before it; slivers thinner than half a wall dropped. */
function shape(p: Piece, all: Hole[], before: Piece[], keep: Box[]) {
  const at = (o: Box & { r?: number }) => rect(o.x - p.x0, o.y - p.y0, o.w, o.h, o.r ?? 0, p.h);
  return `$fn = 72;
offset(delta=-${WALL / 4}) offset(delta=${WALL / 4}) difference() {
  union() {
    offset(r=${WALL}) union() { ${p.holes.map(at).join(" ")} }
    ${ties(p.holes, keep).map(t => at(t)).join("\n    ")}
  }
  ${all.map(at).join("\n  ")}
  ${before.length ? `offset(r=${WALL}) union() { ${before.flatMap(q => q.holes).map(at).join(" ")} }` : ""}
}`;
}

/** Pieces on beds of BED mm, EDGE mm clear of the edge, GAP mm apart, on shelves; a piece too long for the bed lies diagonally, alone. */
function plates(items: { obj: number; w: number; h: number; lo: number[]; diag?: boolean }[]) {
  type Shelf = { y: number; h: number; x: number };
  const room = BED - 2 * EDGE;
  const out: { shelves: Shelf[]; items: { obj: number; x: number; y: number }[] }[] = [];
  for (const it of [...items].sort((a, b) => b.h - a.h || b.w - a.w)) {
    if (it.w > room || it.h > room) throw new Error(`overlay piece ${it.w.toFixed(0)} × ${it.h.toFixed(0)} mm does not fit a ${BED} mm bed`);
    const put = (pl: (typeof out)[number], sh: Shelf) => (pl.items.push({ obj: it.obj, x: sh.x - it.lo[0]!, y: sh.y - it.lo[1]! }), (sh.x += it.w + GAP));
    let done = false;
    for (const pl of it.diag ? [] : out) {
      const sh = pl.shelves.find(s => s.h >= it.h && s.x + it.w <= BED - EDGE);
      if (sh) {
        put(pl, sh), (done = true);
        break;
      }
      const top = pl.shelves.reduce((y, s) => Math.max(y, s.y + s.h + GAP), EDGE);
      if (top + it.h <= BED - EDGE) {
        const ns = { y: top, h: it.h, x: EDGE };
        pl.shelves.push(ns), put(pl, ns), (done = true);
        break;
      }
    }
    if (!done) {
      const ns = { y: EDGE, h: it.diag ? room : it.h, x: it.diag ? EDGE + (room - it.w) / 2 : EDGE },
        pl = { shelves: it.diag ? [] : [ns], items: [] };
      if (it.diag) ns.y = EDGE + (room - it.h) / 2;
      out.push(pl), put(pl, ns);
    }
  }
  return out.map(p => p.items);
}

/** The mesh turned 45° about its centre, for a piece longer than the bed. */
function diagonal(m: Mesh): Mesh {
  const b = bounds(m),
    cx = b.lo[0]! + b.size[0]! / 2,
    cy = b.lo[1]! + b.size[1]! / 2,
    c = Math.SQRT1_2;
  const v = m.v.slice();
  for (let i = 0; i < v.length; i += 3) {
    const x = v[i]! - cx,
      y = v[i + 1]! - cy;
    v[i] = cx + x * c - y * c;
    v[i + 1] = cy + x * c + y * c;
  }
  return { v, t: m.t };
}

const t0 = Date.now();
rmSync(OUT, { recursive: true, force: true });
for (const d of [OUT, `${OUT}/stl`, `${OUT}/plates`, `${OUT}/previews`, WORK]) mkdirSync(d, { recursive: true });

const layouts = overlayHoles();
const pieces = layouts.flatMap(b => [...new Set(b.holes.map(h => h.group))].map(g => extent(b.id, g, b.holes.filter(h => h.group === g))));
// keep-outs: the panels' name tabs, measured on the printed board's own page (with a millimetre round them)
const page = (id: string) => `${ROOT}/print/dist/.build/en-${id === "europe" ? "05-europe-board" : "06-nation-boards"}-gallery.html`;
const keep = new Map<string, Box[]>();
if (layouts.every(b => existsSync(page(b.id)))) {
  const c = await Chrome.open();
  try {
    for (const b of layouts) {
      const p = await c.page();
      await p.load(page(b.id), 1600, 1000);
      const boxes = (await p.eval(
        `(() => { const pc = document.querySelector('.pc'), r = pc.getBoundingClientRect(), k = ${b.w} / r.width; return [...pc.querySelectorAll('.ptab span')].map(e => { const t = e.getBoundingClientRect(); return { x: (t.left - r.left) * k - 1, y: (t.top - r.top) * k - 1, w: t.width * k + 2, h: t.height * k + 2 }; }); })()`
      )) as Box[];
      keep.set(b.id, boxes);
    }
  } finally {
    await c.close();
  }
} else console.log("overlays: build the boards first (node print/build.ts en 05-europe-board 06-nation-boards): without them ties may cross the panels' tabs, and there are no pictures");
const shapes = new Map(pieces.map((p, i) => [p, shape(p, layouts.find(b => b.id === p.board)!.holes, pieces.slice(0, i).filter(q => q.board === p.board), keep.get(p.board) ?? [])]));
const meshes = new Map<Piece, Mesh>();
await Promise.all(
  pieces.map(async p => {
    const file = `${WORK}/${p.board}-${p.name}`;
    writeFileSync(`${file}.scad`, `linear_extrude(${HEIGHT}) { ${shapes.get(p)!} }`);
    writeFileSync(`${file}.2d.scad`, shapes.get(p)!);
    await Promise.all([run(OPENSCAD, ["-o", `${file}.stl`, `${file}.scad`], { maxBuffer: 1 << 26 }), run(OPENSCAD, ["-o", `${file}.svg`, `${file}.2d.scad`], { maxBuffer: 1 << 26 })]);
    const m = parseStl(readFileSync(`${file}.stl`, "utf8"));
    if (!m.t.length) throw new Error(`overlay ${p.board} ${p.name} came out empty`);
    meshes.set(p, m);
    writeFileSync(`${OUT}/stl/${p.board}-${p.name}.stl`, binaryStl(m, `${p.board} ${p.name}`));
  })
);

const plateFiles: { name: string; board: string; pieces: number }[] = [];
for (const b of layouts) {
  const ps = pieces.filter(p => p.board === b.id);
  const room = BED - 2 * EDGE,
    diag = ps.map(p => p.w > room || p.h > room),
    laid = ps.map((p, i) => (diag[i] ? diagonal(meshes.get(p)!) : meshes.get(p)!));
  const objs: Obj[] = ps.map((p, i) => ({ name: `${b.id}-${p.name}`, parts: [{ name: "overlay", mesh: laid[i]!, color: COLOR }] }));
  const placed = plates(
    ps.map((_, i) => {
      const bb = bounds(laid[i]!);
      return { obj: i, w: bb.size[0]!, h: bb.size[1]!, lo: bb.lo, diag: diag[i] };
    })
  );
  placed.forEach((pl, k) => {
    const name = placed.length > 1 ? `${b.id}-${k + 1}` : b.id;
    writeFileSync(`${OUT}/plates/${name}.3mf`, threeMf(objs, pl, `Colonization: ${b.title} overlay`));
    plateFiles.push({ name, board: b.title, pieces: pl.length });
  });
}

// pictures: each printed board (the gallery page of `pnpm print`) with its overlay on it, in gold with a soft shadow
if (keep.size) {
  const c = await Chrome.open();
  try {
    for (const b of layouts) {
      const paths = pieces
        .filter(p => p.board === b.id)
        .map(p => {
          const svg = readFileSync(`${WORK}/${p.board}-${p.name}.svg`, "utf8");
          const d = [...svg.matchAll(/<path d="([^"]+)"/g)].map(m => m[1]).join(" ");
          return `<path transform="translate(${f(p.x0)} ${f(p.y0 + p.h)})" d="${d}"/>`;
        })
        .join("");
      const overlay = `<svg viewBox="0 0 ${b.w} ${b.h}" style="position:absolute;inset:0;width:100%;height:100%;z-index:50;overflow:visible"><defs><linearGradient id="gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f0d68a"/><stop offset=".5" stop-color="${COLOR}"/><stop offset="1" stop-color="#9c7a2e"/></linearGradient><filter id="lift" x="-5%" y="-5%" width="110%" height="110%"><feDropShadow dx=".25" dy=".35" stdDeviation=".3" flood-color="#000" flood-opacity=".65"/></filter></defs><g fill="url(#gold)" fill-rule="evenodd" stroke="#5c4413" stroke-width=".08" filter="url(#lift)">${paths}</g></svg>`;
      const p = await c.page();
      await p.load(page(b.id), 1600, 1000);
      const r = (await p.eval(`(() => { const e = document.querySelector('.pc'); e.insertAdjacentHTML('beforeend', ${JSON.stringify(overlay)}); const b = e.getBoundingClientRect(); return { x: b.left, y: b.top, width: b.width, height: b.height }; })()`)) as { x: number; y: number; width: number; height: number };
      await p.png(`${OUT}/previews/${b.id}.png`, r, 3);
    }
  } finally {
    await c.close();
  }
}

const mm = (n: number) => `${+n.toFixed(1)}`;
const rows = pieces.map(p => `| ${p.board} | \`stl/${p.board}-${p.name}.stl\` | ${mm(p.w)} × ${mm(p.h)} | ${mm(p.x0)}, ${mm(p.y0)} |`);
writeFileSync(
  `${OUT}/README.md`,
  `# Colonization — 3D-printed board overlays

Built by \`pnpm print:3d:boards\` from the boards' own layout (\`print/boards.ts\`): move a place on the board, run it again.
Low grids glued on the printed Europe and nation boards, so cubes, building tiles and the round marker don't slide.

## Files

- \`plates/\` — plates for a ${BED} × ${BED} mm bed${BED === 180 ? " (Bambu Lab A1 mini)" : ""}; a piece longer than the bed lies diagonally. Print the Europe plates once and the nation plate once per nation board.
${plateFiles.map(p => `  - \`${p.name}.3mf\` — ${p.board}: ${p.pieces} piece${p.pieces > 1 ? "s" : ""}`).join("\n")}
- \`stl/\` — each piece alone.
- \`previews/\` — each board with its pieces in place.

## Pieces

Position: the piece's top-left corner, in millimetres from the board's top-left corner (as the board is printed, before bleed).

| Board | File | Size | Position |
|---|---|---|---|
${rows.join("\n")}

## Design

- ${HEIGHT} mm high, walls ${WALL} mm (two lines of a 0.4 mm nozzle); no floor, so the board's art shows through every pocket.
- A ring round every pocket; rings that touch merge into one wall, and ${TIE} mm ties join each ring to its neighbours, so each group of places is one piece.
- Cube pockets 10.3 mm, centred in the printed 12 mm cells; building pockets 0.4 mm larger than the tile all round; round wells 16.3 mm for the 16 mm glass cabochon.
- Europe: three pieces, the round track; the left building piles with the market; the right piles with the demand cells and the barracks. A nation board: two pieces, the buildings; the warehouse with the hold.

## Printing and fitting

- 0.4 mm nozzle, 0.2 mm layers, PLA; no supports, no brim. Thin rings like these like a slower first layer and a clean plate.
- A smooth PEI plate gives a clean flat underside that sits well on the board.
- Fit: lay each piece on the board so its rings sit on the printed cell and tile edges, check with a cube or tile, then glue it with a little spray adhesive or thin double-sided tape on its underside.
`
);
console.log(`overlays: ${pieces.length} pieces, ${plateFiles.length} plates → print/dist/3d-boards (${((Date.now() - t0) / 1000).toFixed(1)} s)`);
