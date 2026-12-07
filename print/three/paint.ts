/**
 * The painting frame for the 10 mm cubes: a plain rectangular frame, no floor, that holds one colour's batch (CUBES in
 * print/model.ts) packed side by side, 5 × 6, so they stand still while their tops are painted.
 * `pnpm print:3d:paint [--play=<mm>]` → print/dist/3d/paint-frame.3mf.
 * `--play`: how much larger the opening is than the cubes, for cubes larger or smaller than 10 mm.
 */
import { execFile } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { promisify } from "node:util";
import { CUBES, ROOT } from "../model.ts";
import { clearPlates, outDir, plateFile, previewFile, stlFile, writeIndex } from "./out.ts";
import { binaryStl, bounds, parseStl, threeMf } from "./mesh.ts";

const OPENSCAD = [process.env.OPENSCAD, "/Applications/OpenSCAD.app/Contents/MacOS/OpenSCAD", "/Applications/OpenSCAD-2021.01.app/Contents/MacOS/OpenSCAD", "/usr/bin/openscad", "/usr/local/bin/openscad", "/opt/homebrew/bin/openscad"].find(
  p => p && existsSync(p)
);
if (!OPENSCAD) throw new Error("OpenSCAD not found: install it or set OPENSCAD");
const run = promisify(execFile);
const OUT = outDir("paint"),
  WORK = `${ROOT}/print/dist/.build/3d-paint`;
const CUBE = 10,
  COLS = 5,
  ROWS = 6,
  PLAY = Number(process.argv.find(a => a.startsWith("--play="))?.slice(6) ?? 0.4), // the opening this much larger each way than the packed cubes
  WALL = 3,
  HEIGHT = 5, // half a cube: the upper half of the outer sides stays free
  CORNER = 2,
  COLOR = "#c9c3b4",
  BED = 180;
if (COLS * ROWS !== CUBES.resource) throw new Error(`paint frame: ${COLS * ROWS} places, but a colour has ${CUBES.resource} cubes`);

const f = (n: number) => +n.toFixed(3);
const IW = COLS * CUBE + PLAY,
  IH = ROWS * CUBE + PLAY;
const scad = `$fn = 32;
linear_extrude(${HEIGHT}) difference() {
  offset(r = ${CORNER}) translate([${CORNER - WALL}, ${CORNER - WALL}]) square([${f(IW + 2 * WALL - 2 * CORNER)}, ${f(IH + 2 * WALL - 2 * CORNER)}]);
  square([${f(IW)}, ${f(IH)}]);
}
`;

const t0 = Date.now();
rmSync(OUT, { recursive: true, force: true });
clearPlates("paint");
for (const d of [OUT, WORK]) mkdirSync(d, { recursive: true });
writeFileSync(`${WORK}/paint-frame.scad`, scad);
await run(OPENSCAD, ["-o", `${WORK}/paint-frame.stl`, `${WORK}/paint-frame.scad`], { maxBuffer: 1 << 26 });
const mesh = parseStl(readFileSync(`${WORK}/paint-frame.stl`, "utf8"));
if (!mesh.t.length) throw new Error("paint frame: came out empty");
const b = bounds(mesh);
writeFileSync(stlFile("paint", "paint-frame"), binaryStl(mesh, "cube painting frame"));
writeFileSync(
  plateFile("paint", "paint-frame"),
  threeMf([{ name: "paint-frame", parts: [{ name: "frame", mesh, color: COLOR }] }], [{ obj: 0, x: BED / 2 - b.lo[0]! - b.size[0]! / 2, y: BED / 2 - b.lo[1]! - b.size[1]! / 2 }], "Colonization: cube painting frame")
);
// a picture: the frame full of cubes, the first row painted
const cubes = Array.from({ length: COLS * ROWS }, (_, i) => `color("${i < COLS ? "#2f6fb6" : "#e8d9b8"}") translate([${f(PLAY / 2 + (i % COLS) * CUBE)}, ${f(PLAY / 2 + Math.floor(i / COLS) * CUBE)}, 0]) cube(${CUBE - 0.05});`);
writeFileSync(`${WORK}/picture.scad`, [`color("${COLOR}") import("${stlFile("paint", "paint-frame")}");`, ...cubes].join("\n"));
await run(OPENSCAD, ["-o", previewFile("paint", "frame"), "--imgsize=1400,1200", "--viewall", "--autocenter", "--camera=0,0,0,50,0,25,0", "--colorscheme=Tomorrow", `${WORK}/picture.scad`], { maxBuffer: 1 << 26 });

const mm = (n: number) => `${+n.toFixed(1)}`;
writeFileSync(
  `${OUT}/README.md`,
  `# Colonization — painting frame for the cubes

Built by \`pnpm print:3d:paint\`. A plain frame, no floor, that holds ${COLS * ROWS} plain 10 mm wooden cubes packed side by side, ${COLS} × ${ROWS}, one colour's worth, while you paint them.

## Files

- \`paint-frame.3mf\`, in \`print/dist/3d/\` with all the plates.

## Sizes

- ${mm(b.size[0]!)} × ${mm(b.size[1]!)} × ${HEIGHT} mm; walls ${WALL} mm. The opening is ${mm(IW)} × ${mm(IH)} mm: the packed cubes and ${PLAY} mm play each way.

## Printing

- PLA, 0.4 mm nozzle, 0.2 mm layers, no supports, no brim.
- Fill it with cubes: they should go in by hand and not shift. Loose: build again with \`--play=${mm(Math.max(0, PLAY - 0.2))}\`; too tight: \`--play=${mm(PLAY + 0.2)}\`.

## Painting

Lay the frame on paper, fill it with cubes and paint their tops. When they are dry, turn each cube to a new face up and paint again: six passes cover a cube.
`
);
writeIndex();
console.log(`cube painting frame: ${mm(b.size[0]!)} × ${mm(b.size[1]!)} × ${mm(b.size[2]!)} mm → print/dist/3d (${((Date.now() - t0) / 1000).toFixed(1)} s)`);
