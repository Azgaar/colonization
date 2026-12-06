/**
 * The map board's frame for a 3D printer: four like L pieces, each a corner and half of the two sides beside it, locked at the
 * middle of every side by a dovetail (the tab on one arm's end, the socket in the other's); and the map tiles' carriers, square
 * plates the tiles' paper is glued on, so every tile comes out the same size. `pnpm print:3d:map [--bed=<mm>]` →
 * print/dist/3d-map/ with the STLs, plates for the bed (180 mm by default: the Bambu Lab A1 mini), a test of the joint, a
 * picture of the frame put together with its tiles and a README.
 *
 * The outline is the printed map board's own (FRAME in print/boards.ts), so the paper art glued on top fits it: change the
 * cells or the rings, run both again. The piece is as thick as the tiles, so a ship steps from tile to frame on the level.
 */
import { execFile } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { promisify } from "node:util";
import { FRAME } from "../boards.ts";
import { TILE_MM, TILE_PLAY } from "../tiles.ts";
import { R, ROOT } from "../model.ts";
import { binaryStl, bounds, type Mesh, parseStl, threeMf } from "./mesh.ts";

const OPENSCAD = [process.env.OPENSCAD, "/Applications/OpenSCAD.app/Contents/MacOS/OpenSCAD", "/Applications/OpenSCAD-2021.01.app/Contents/MacOS/OpenSCAD", "/usr/bin/openscad", "/usr/local/bin/openscad", "/opt/homebrew/bin/openscad"].find(
  p => p && existsSync(p)
);
if (!OPENSCAD) throw new Error("OpenSCAD not found: install it or set OPENSCAD");
const run = promisify(execFile);
const OUT = `${ROOT}/print/dist/3d-map`,
  WORK = `${ROOT}/print/dist/.build/3d-map`;
const THICK = 2, // the tiles and the frame alike, so a ship steps from tile to frame on the level
  PLAY = 0.15, // the socket this much larger all round than the tab
  ROUND = 0.4, // outer corners rounded: the socket's mouth clears the corner the nozzle leaves in the tab's root
  FOOT = { h: 0.2, in: 0.3 }, // the first layer drawn in, against elephant's foot
  TEST = 28, // the joint test: each arm's end, this long
  SPACE = 4, // between the tiles on their plate
  COLOR = "#5b4520";
const BED = Number(process.argv.find(a => a.startsWith("--bed="))?.slice(6) ?? 180);

const { arm: A, w, h, width, outline, socket, tab } = FRAME;
const f = (n: number) => +n.toFixed(3);
/** Points of the y-down outline, as OpenSCAD's y-up: seen from above the same shape, so the art lies on it face up. */
const poly = (pts: readonly (readonly [number, number])[]) => `polygon([${pts.map(([x, y]) => `[${f(x)}, ${f(A - y)}]`).join(", ")}]);`;
const rounded = (body: string) => `offset(r=${ROUND}) offset(delta=-${ROUND}) ${body}`;
const shape = rounded(`difference() { ${poly(outline)} offset(delta=${PLAY}) ${poly(socket)} }`);
/** A 2D shape made a plate as thick as the tiles, its first layer drawn in. */
const plate = (s: string) => `$fn = 48;
module shape() { ${s} }
linear_extrude(${FOOT.h}) offset(delta=-${FOOT.in}) shape();
translate([0, 0, ${FOOT.h - 0.01}]) linear_extrude(${f(THICK - FOOT.h + 0.01)}) shape();`;
const solid = (cut = "") => plate(cut ? `intersection() { ${shape} ${cut} }` : shape);
// a tile's carrier: the tile less its room on every side, so the tiles laid edge to edge fill the frame's hole without binding
const TILE = TILE_MM - 2 * TILE_PLAY;
// the joint test: the tab's end of the top arm and the socket's end of the left arm, in y-up coordinates
const tests = {
  tab: `translate([${A - TEST}, ${A - width - 1}]) square([${TEST + tab.len + 1}, ${width + 2}]);`,
  socket: `translate([-1, -1]) square([${width + 2}, ${TEST + 1}]);`
};

async function build(name: string, scad: string): Promise<Mesh> {
  const file = `${WORK}/${name}`;
  writeFileSync(`${file}.scad`, scad);
  await run(OPENSCAD!, ["-o", `${file}.stl`, `${file}.scad`], { maxBuffer: 1 << 26 });
  const m = parseStl(readFileSync(`${file}.stl`, "utf8"));
  if (!m.t.length) throw new Error(`frame: ${name} came out empty`);
  return m;
}

const t0 = Date.now();
rmSync(OUT, { recursive: true, force: true });
for (const d of [OUT, `${OUT}/stl`, `${OUT}/plates`, `${OUT}/previews`, WORK]) mkdirSync(d, { recursive: true });

const [piece, tabEnd, socketEnd, tile] = await Promise.all([
  build("frame-piece", solid()),
  build("joint-tab", solid(tests.tab)),
  build("joint-socket", solid(tests.socket)),
  build("tile", plate(rounded(`square(${f(TILE)});`)))
]);
const size = bounds(piece).size;
if (size[0]! > BED || size[1]! > BED) throw new Error(`frame piece ${f(size[0]!)} × ${f(size[1]!)} mm does not fit a ${BED} mm bed`);
writeFileSync(`${OUT}/stl/frame-piece.stl`, binaryStl(piece, "map frame piece"));
writeFileSync(`${OUT}/stl/joint-tab.stl`, binaryStl(tabEnd, "map frame joint test, tab"));
writeFileSync(`${OUT}/stl/joint-socket.stl`, binaryStl(socketEnd, "map frame joint test, socket"));
writeFileSync(`${OUT}/stl/tile.stl`, binaryStl(tile, "map tile carrier"));

// the plate: one piece in the middle of the bed (print it four times); the test: both ends side by side
const centre = (m: Mesh, x = BED / 2, y = BED / 2) => {
  const b = bounds(m);
  return { x: x - b.lo[0]! - b.size[0]! / 2, y: y - b.lo[1]! - b.size[1]! / 2 };
};
writeFileSync(`${OUT}/plates/frame-piece.3mf`, threeMf([{ name: "map-frame", parts: [{ name: "frame", mesh: piece, color: COLOR }] }], [{ obj: 0, ...centre(piece) }], "Colonization: map frame piece (print 4)"));
writeFileSync(
  `${OUT}/plates/joint-test.3mf`,
  threeMf(
    [
      { name: "joint-tab", parts: [{ name: "frame", mesh: tabEnd, color: COLOR }] },
      { name: "joint-socket", parts: [{ name: "frame", mesh: socketEnd, color: COLOR }] }
    ],
    [
      { obj: 0, ...centre(tabEnd, BED / 2 - 25, BED / 2) },
      { obj: 1, ...centre(socketEnd, BED / 2 + 25, BED / 2) }
    ],
    "Colonization: map frame joint test"
  )
);
// the tiles: as many as the bed takes in rows and columns, SPACE apart, the block in the middle
const across = Math.floor((BED - 10 + SPACE) / (TILE + SPACE)),
  perPlate = across * across,
  plates = Math.ceil(R.tiles.length / perPlate),
  from = (BED - across * TILE - (across - 1) * SPACE) / 2;
if (!across) throw new Error(`a ${f(TILE)} mm tile does not fit a ${BED} mm bed`);
writeFileSync(
  `${OUT}/plates/tiles.3mf`,
  threeMf(
    [{ name: "map-tile", parts: [{ name: "tile", mesh: tile, color: COLOR }] }],
    Array.from({ length: perPlate }, (_, i) => ({
      obj: 0,
      ...centre(tile, from + (i % across) * (TILE + SPACE) + TILE / 2, from + Math.floor(i / across) * (TILE + SPACE) + TILE / 2)
    })),
    `Colonization: map tile carriers (print ${plates} times)`
  )
);

// a picture: the four pieces round the frame's centre (each the last turned a quarter clockwise), every other one a shade lighter,
// and the tiles in the hole, the frame's centre at (A, 0)
const quarters = [0, 1, 2, 3].map(i => `color("${i % 2 ? "#8a6a33" : COLOR}") translate([${A}, 0, 0]) rotate([0, 0, ${-90 * i}]) translate([${-A}, 0, 0]) import("${OUT}/stl/frame-piece.stl");`),
  side = Math.round((FRAME.side - 2 * width) / TILE_MM),
  laid = Array.from({ length: side * side }, (_, i) => {
    const x = width + (i % side) * TILE_MM + TILE_PLAY,
      y = A - width - (Math.floor(i / side) + 1) * TILE_MM + TILE_PLAY;
    return `color("${(i + Math.floor(i / side)) % 2 ? "#3f7fa8" : "#2f6b93"}") translate([${f(x)}, ${f(y)}, 0]) import("${OUT}/stl/tile.stl");`;
  });
writeFileSync(`${WORK}/frame.scad`, [...quarters, ...laid].join("\n"));
await run(OPENSCAD, ["-o", `${OUT}/previews/frame.png`, "--imgsize=1600,1600", "--viewall", "--autocenter", "--camera=0,0,0,35,0,25,0", "--colorscheme=Tomorrow", `${WORK}/frame.scad`], { maxBuffer: 1 << 26 });

const mm = (n: number) => `${+n.toFixed(1)}`;
writeFileSync(
  `${OUT}/README.md`,
  `# Colonization — 3D-printed map frame

Built by \`pnpm print:3d:map\` from the printed map board's own outline (\`FRAME\` in \`print/boards.ts\`).
The map board is only a frame round the map tiles: the Europe ring outside the open sea. It is four like L pieces; each is a
corner and half of the two sides beside it, and they lock with a dovetail at the middle of every side.

## Files

- \`plates/frame-piece.3mf\` — one piece on a ${BED} × ${BED} mm bed${BED === 180 ? " (Bambu Lab A1 mini)" : ""}. **Print it four times.**
- \`plates/joint-test.3mf\` — the two ends of a joint, ${TEST} mm of each arm: print these first and check the fit.
- \`plates/tiles.3mf\` — ${perPlate} tile carriers. **Print it ${plates} times** for the ${R.tiles.length} tiles${plates * perPlate > R.tiles.length ? ` (${plates * perPlate - R.tiles.length} spare)` : ""}.
- \`stl/\` — the piece, the two test ends and a tile carrier alone.
- \`previews/frame.png\` — the four pieces put together, the tiles in.

## Sizes

- Piece: ${mm(size[0]!)} × ${mm(size[1]!)} × ${THICK} mm; each arm ${mm(A)} mm from the outer corner to the joint, ${mm(width)} mm wide.
- Frame put together: ${mm(FRAME.side)} mm square outside, ${mm(FRAME.side - 2 * width)} mm inside: ${FRAME.ring} cells of ${FRAME.C} mm in each ring, and the tiles' ${(FRAME.side - 2 * width) / TILE_MM} × ${(FRAME.side - 2 * width) / TILE_MM} tiles of ${TILE_MM} mm inside (the tiles are printed ${TILE_PLAY} mm smaller on every side, for room).
- Tile carrier: ${mm(TILE)} × ${mm(TILE)} × ${THICK} mm, the tile's ${TILE_MM} mm less ${TILE_PLAY} mm on every side; ${side} × ${side} of them fill the frame with ${2 * TILE_PLAY} mm between neighbours.
- Dovetail: ${tab.len} mm long, ${tab.root} mm wide at its root and ${tab.tip} mm at its end; the socket ${PLAY} mm larger all round.

## Printing

- 0.4 mm nozzle, 0.2 mm layers, PLA; no supports, no brim; top face up. The first layer is drawn in ${FOOT.in} mm against elephant's foot.
- The piece nearly fills the bed: centre it and keep the slicer from adding a skirt that leaves the bed.
- Print a tile plate first and check a carrier with calipers: ${mm(TILE)} mm. If it comes out large, set the slicer's XY contour compensation to take it back, or the tiles will bind in the frame.
- If the dovetail is tight, sand the tab's sides, or set the slicer's XY hole compensation; if loose, a drop of glue on the tab of a frame that stays together.

## The art

\`pnpm print\` → \`03-map-board.pdf\`: one A4 sheet per corner (the pieces are alike, their pictures are not: the water and the
hatching run on across the joints), named on the waste with an arrow to the top of the board. The picture runs 3 mm past every
edge of the piece, the tab and the socket too. Cut the sheet roughly round the picture, glue it on a piece face up (spray
adhesive or a glue stick, thin and even), turn it over and cut along the piece's edge with a sharp knife.

The tiles the same way: \`pnpm print\` → \`01-map-tiles.pdf\`, fronts and backs. Glue a front on a carrier, cut along the
carrier from behind; then a back on the other face, its arrow pointing to the front's top (turn the tile over left to right
to check), and cut it from the front side along the edge.
`
);
console.log(`map frame: ${mm(size[0]!)} × ${mm(size[1]!)} mm piece, joint test, ${perPlate} tiles a plate × ${plates}, picture → print/dist/3d-map (${((Date.now() - t0) / 1000).toFixed(1)} s)`);
