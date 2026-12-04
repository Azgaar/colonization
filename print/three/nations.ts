/**
 * A nation token for each nation, 3D-printed: `pnpm print:3d:nations [--size=<mm>] [--copies=<n>] [--bed=<mm>]` → print/dist/3d-nations/.
 *
 * A rounded square printed face up in two colours with one stop between them, for a printer without AMS
 * (made for the Bambu Lab A1 mini, 0.4 mm nozzle, 0.2 mm layers, 0.4 mm lines):
 * - the base: a flat slab BASE mm thick (five layers) in the nation's colour;
 * - on it, TOP mm (five layers) of white: a border round the whole token and the nation's emblem in the centre.
 * The border is three lines wide; the emblem keeps its detail: strokes down to one line, gaps down to 0.3 mm.
 *
 * A plate holds the tokens of one player colour (the two nations that share it), so it needs one filament swap:
 * its 3MF prints both parts with one filament; add a pause before the top's first layer in the slicer.
 */
import { execFile } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { promisify } from "node:util";
import { COLOURS, nationsOf, R, ROOT } from "../model.ts";
import { draw, emblem, type Face, polygon } from "./faces.ts";
import { binaryStl, bounds, type Mesh, type Obj, parseStl, threeMf } from "./mesh.ts";

const OPENSCAD = [process.env.OPENSCAD, "/Applications/OpenSCAD.app/Contents/MacOS/OpenSCAD", "/Applications/OpenSCAD-2021.01.app/Contents/MacOS/OpenSCAD", "/usr/bin/openscad", "/usr/local/bin/openscad", "/opt/homebrew/bin/openscad"].find(
  p => p && existsSync(p)
);
if (!OPENSCAD) throw new Error("OpenSCAD not found: install it or set OPENSCAD");
const run = promisify(execFile);
const arg = (k: string, d: number) => Number(process.argv.find(a => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d);
const OUT = `${ROOT}/print/dist/3d-nations`,
  WORK = `${ROOT}/print/dist/.build/3d-nations`;

const LAYER = 0.2,
  LINE = 0.4;
const SIZE = arg("size", 18), // the square's side
  CORNER = 3, // its corners' radius
  BASE = 1, // the field, in the nation's colour: five layers
  TOP = 1, // the border and the emblem, white: five layers
  BORDER = 3 * LINE, // the frame along the edge
  CLEAR = 2 * LINE, // field kept at least between the emblem and the border
  EMBLEM = SIZE * 0.76, // the emblem's height and greatest width
  COPIES = arg("copies", R.settings.players.nationTokens), // a nation's tokens: one on each ally's tribe card and each enemy colony slot attacked
  WHITE = "#ffffff";
/** The base's and the top's colours for a nation. */
const colours = (c: string) => ({ base: c, top: WHITE });
const layers = (z0: number, z1: number) => `${Math.round(z0 / LAYER) + 1}–${Math.round(z1 / LAYER)}`;
/** The emblem as relief: strokes under one line (OPEN × 2) dropped, gaps under CLOSE × 2 closed; round offsets (sharp ones
 *  throw miter spikes out of acute corners), corners rounded no more than the nozzle rounds them anyway. */
const OPEN = LINE / 2,
  CLOSE = 0.15;
const clean = `offset(r=-${CLOSE}) offset(r=${CLOSE}) offset(r=${OPEN}) offset(r=-${OPEN})`;
const BED = arg("bed", 180),
  EDGE = 8,
  GAP = 4;

const nations = Object.values(R.nations);
const rounded = (side: number, r: number) => `offset(r=${r}) square(${side - 2 * r}, center=true);`;

function scad(art: string): { base: string; top: string } {
  const inner = SIZE - 2 * BORDER;
  return {
    base: `$fa = 6; $fs = 0.2;\nlinear_extrude(${BASE}) ${rounded(SIZE, CORNER)}`,
    top: `$fa = 6; $fs = 0.2;
module art() { ${art} }
translate([0, 0, ${BASE}]) linear_extrude(${TOP}) union() {
  difference() { ${rounded(SIZE, CORNER)} ${rounded(inner, CORNER - BORDER)} }
  intersection() { ${clean} art(); ${rounded(inner - 2 * CLEAR, Math.max(0.5, CORNER - BORDER - CLEAR))} }
}`
  };
}

/* ---- the build ---- */
const t0 = Date.now();
rmSync(OUT, { recursive: true, force: true });
for (const d of [OUT, `${OUT}/stl`, `${OUT}/3mf`, `${OUT}/plates`, WORK]) mkdirSync(d, { recursive: true });

// 1. the emblems, drawn and traced
const faces: Face[] = nations.map(n => ({ w: SIZE, h: SIZE, rows: [{ cy: 0, gap: 0, items: [{ svg: emblem(n.id), h: EMBLEM, maxW: EMBLEM, solid: true }] }] }));
const masks = await draw(faces, WORK);

// 2. the solids: the base is the same shape for all
const meshes = new Map<string, Mesh>();
const make = async (name: string, src: string) => {
  const f = `${WORK}/${name}`;
  writeFileSync(`${f}.scad`, src);
  await run(OPENSCAD, ["-o", `${f}.stl`, `${f}.scad`], { maxBuffer: 1 << 26 });
  const m = parseStl(readFileSync(`${f}.stl`, "utf8"));
  if (!m.t.length) throw new Error(`3d-nations: ${name} came out empty`);
  meshes.set(name, m);
  writeFileSync(`${OUT}/stl/${name}.stl`, binaryStl(m, name));
};
await Promise.all([
  make("base", scad("").base),
  ...nations.map((n, i) => {
    const p = polygon(faces[i]!, masks[i]!);
    if (!p.n) throw new Error(`3d-nations: no emblem traced for ${n.id}`);
    return make(`${n.id}.top`, scad(p.scad).top);
  })
]);
console.log(`3d-nations: ${nations.length} tokens made (${((Date.now() - t0) / 1000).toFixed(1)} s)`);

// 3. a 3MF a nation, two parts in two filaments (for a printer with AMS, or to look at)
const tokenOf = (id: string, c: { base: string; top: string }): Obj => ({
  name: `${R.nations[id]!.en} nation token`,
  parts: [
    { name: "base", mesh: meshes.get("base")!, color: c.base },
    { name: "top", mesh: meshes.get(`${id}.top`)!, color: c.top }
  ]
});
for (const n of nations) writeFileSync(`${OUT}/3mf/${n.id}.3mf`, threeMf([tokenOf(n.id, colours(n.color))], [{ obj: 0, x: BED / 2, y: BED / 2 }], `Colonization: ${n.en} nation token`));

// 4. a plate a player colour: both its nations, every copy, one filament (the swap is a pause added in the slicer)
const lo = bounds(meshes.get("base")!).lo;
const perRow = Math.floor((BED - 2 * EDGE + GAP) / (SIZE + GAP));
const plates: { name: string; title: string; pieces: number; first: string; then: string }[] = [];
for (const c of COLOURS) {
  const { base, top } = colours(c),
    ns = nationsOf(c),
    objs = ns.map(n => tokenOf(n.id, { base, top: base })),
    items = objs.flatMap((_, i) => Array.from({ length: COPIES }, () => i)).map((obj, k) => ({ obj, x: EDGE + (k % perRow) * (SIZE + GAP) - lo[0]!, y: EDGE + Math.floor(k / perRow) * (SIZE + GAP) - lo[1]! }));
  if (EDGE + Math.ceil(items.length / perRow) * (SIZE + GAP) - GAP > BED - EDGE) throw new Error(`3d-nations: ${items.length} tokens don't fit a ${BED} mm bed: fewer copies`);
  const name = ns.map(n => n.id).join("-"),
    title = `Nation tokens: ${ns.map(n => n.en).join(", ")}`;
  writeFileSync(`${OUT}/plates/${name}.3mf`, threeMf(objs, items, `Colonization: ${title}`));
  plates.push({ name, title, pieces: items.length, first: base, then: top });
}

// 5. a picture of them all
const cols = 5,
  step = SIZE + 6;
writeFileSync(
  `${WORK}/preview.scad`,
  nations
    .map((n, i) => {
      const at = `translate([${(i % cols) * step}, ${-Math.floor(i / cols) * step}, 0])`;
      const c = colours(n.color);
      return `${at} color("${c.base}") import("${OUT}/stl/base.stl");\n${at} color("${c.top}") import("${OUT}/stl/${n.id}.top.stl");`;
    })
    .join("\n")
);
try {
  await run(OPENSCAD, ["-o", `${OUT}/preview.png`, "--imgsize=3000,1400", "--viewall", "--autocenter", "--camera=0,0,0,25,0,0,0", "--projection=ortho", "--colorscheme=Tomorrow", `${WORK}/preview.scad`], { maxBuffer: 1 << 26 });
} catch (e) {
  console.log(`3d-nations: no preview (${(e as Error).message.split("\n")[0]})`);
}

// 6. the README
writeFileSync(
  `${OUT}/README.md`,
  `# Colonization — 3D-printed nation tokens

Built by \`pnpm print:3d:nations\` (\`--size=${SIZE}\`, \`--copies=${COPIES}\`, \`--bed=${BED}\`) from the rules' nations and the game's emblems (\`packages/web/art/emblem\`).

A ${SIZE} × ${SIZE} mm rounded square (${CORNER} mm corners), ${+(BASE + TOP).toFixed(1)} mm thick, printed face up:
- the base: ${BASE} mm in the nation's colour (layers ${layers(0, BASE)}), flat;
- the top: ${TOP} mm of white (layers ${layers(BASE, BASE + TOP)}): a ${+BORDER.toFixed(2)} mm border round the edge and the emblem, ${+EMBLEM.toFixed(1)} mm, in the centre, the base's colour between them.

## Files

- \`plates/\` — one plate per player colour, both nations of that colour (they never play in the same game), ${COPIES} of each, everything on one filament: load the colour, add the pause (below), swap to white when the printer stops.
${plates.map(p => `  - \`${p.name}.3mf\` — ${p.title}: ${p.pieces} pieces; start with ${p.first.toUpperCase()}, swap to ${p.then.toUpperCase()}`).join("\n")}
- \`3mf/\` — one token per nation, two parts in two filaments (base and top), for a printer with AMS.
- \`stl/\` — \`base.stl\` (the same for every nation) and \`<nation>.top.stl\`; load the two together as one object with two parts.
- \`preview.png\` — all ten.

## Slicer (Bambu Studio, A1 mini)

- 0.4 mm nozzle, 0.20 mm Standard (first layer 0.2 mm too: the swap must fall at exactly ${BASE} mm), line width 0.4 mm, PLA.
- After slicing, on the layer slider go to layer ${Math.round(BASE / LAYER) + 1} (${+(BASE + LAYER).toFixed(1)} mm, the top's first), right-click its + → **Add pause**. The printer stops before that layer; swap the filament, resume.
- No supports, no brim.
- Ironing (top surfaces) makes the face smoother.
`
);
console.log(`3d-nations: ${nations.length * COPIES} tokens on ${plates.length} plates → print/dist/3d-nations (${((Date.now() - t0) / 1000).toFixed(1)} s)`);
