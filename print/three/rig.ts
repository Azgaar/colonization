/**
 * The gluing rig for the map tiles: a lattice over the block of tiles on a sheet, a pocket over every tile and a thin border
 * round them, that puts the 3D-printed carriers (frame.ts) on a sheet of sticker paper exactly where its tiles are printed.
 * `pnpm print:3d:rig [--bed=<mm>]` → print/dist/3d-rig/ with the STLs, a plate per piece, a picture and a README.
 *
 * Every tile sheet carries eight punch marks (RIG in print/tiles.ts): one near each corner of the sheet and one at the middle of
 * each side, beside a joint. Under each the rig has a needle hole, countersunk on the face the sheet goes on: a needle pushed
 * through a mark into its hole puts the sheet in place. Tabs off the border reach the holes. The rig is thinner than a carrier,
 * so a flat board laid on top presses every carrier. It is too large for a printer's bed, so it is printed in four pieces, cut
 * across the open pockets, that a round knob in a socket joins on a small ear at each cut; glue them once.
 *
 * The pockets are the sheet's own layout (grid in print/layout.ts), so change the tiles or their gap, and run this again.
 */
import { execFile } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { promisify } from "node:util";
import { A4, grid } from "../layout.ts";
import { RIG, TILE_GAP, TILE_MM, TILE_PLAY } from "../tiles.ts";
import { ROOT } from "../model.ts";
import { binaryStl, bounds, type Mesh, parseStl, threeMf } from "./mesh.ts";

const OPENSCAD = [process.env.OPENSCAD, "/Applications/OpenSCAD.app/Contents/MacOS/OpenSCAD", "/Applications/OpenSCAD-2021.01.app/Contents/MacOS/OpenSCAD", "/usr/bin/openscad", "/usr/local/bin/openscad", "/opt/homebrew/bin/openscad"].find(
  p => p && existsSync(p)
);
if (!OPENSCAD) throw new Error("OpenSCAD not found: install it or set OPENSCAD");
const run = promisify(execFile);
const OUT = `${ROOT}/print/dist/3d-rig`,
  WORK = `${ROOT}/print/dist/.build/3d-rig`;
const THICK = 1, // half a carrier (2 mm, frame.ts): the carriers stand above it, so a board laid on top presses them all
  CARRIER_THICK = 2,
  CARRIER = TILE_MM - 2 * TILE_PLAY, // the carrier's side (frame.ts)
  POCKET = 0.1, // each pocket this much larger all round than the tile, so a carrier drops in: it may sit 0.2 mm off at most
  EAR = { out: 5, along: 20 }, // a tab past the border where a cut crosses it, room for the joint
  KNOB = { neck: 3, len: 2, r: 2.6 }, // the joint: a round knob on a neck, its socket PLAY larger
  PLAY = 0.15,
  HOLE = { r: 0.7, mouth: 1.3, sink: 0.5, pad: 3.5 }, // a needle hole, countersunk to `mouth` on the sheet's face; tabs reach `pad` past it
  ARROW = { w: 7, h: 5 }, // a tab on the top border pointing to the sheet's top
  FOOT = { h: 0.2, in: 0.3 }, // the first layer drawn in, against elephant's foot: the pockets' mouths stay full size
  COLOR = "#c9c3b4";
const BED = Number(process.argv.find(a => a.startsWith("--bed="))?.slice(6) ?? 180);

const [PW, PH] = A4,
  G = grid({ w: TILE_MM, h: TILE_MM, gap: TILE_GAP }, true),
  pitch = TILE_MM + TILE_GAP,
  { left: L, top: T, right: R, bottom: B } = RIG.block,
  E = RIG.border;
const f = (n: number) => +n.toFixed(3);
/** Sheet coordinates (mm from the top left, y down) as OpenSCAD's (y up), seen from above with the sheet face up on the rig. */
const at = (x: number, y: number) => `[${f(x)}, ${f(PH - y)}]`;
/** A rectangle in sheet coordinates. */
const rect = (x0: number, y0: number, x1: number, y1: number) => `translate(${at(x0, y1)}) square([${f(x1 - x0)}, ${f(y1 - y0)}]);`;

// the pockets: every tile of a full sheet, POCKET larger all round; square corners, as the carriers' are rounded 0.4 mm
// (frame.ts), more than the nozzle rounds a pocket's corner
const pockets = Array.from({ length: G.cols * G.rows }, (_, i) => {
  const x = L + (i % G.cols) * pitch - POCKET,
    y = T + Math.floor(i / G.cols) * pitch - POCKET;
  return rect(x, y, x + TILE_MM + 2 * POCKET, y + TILE_MM + 2 * POCKET);
});

// The cuts (RIG in print/tiles.ts): each crosses only the border, at an ear, and the thin walls between pockets.
const { x: SX, y: SY } = RIG.cut;
const inPocket = (v: number, from: number, n: number) => v > from && v < from + n * pitch && (v - from) % pitch > 1 && (v - from) % pitch < TILE_MM - 1;
if (!inPocket(SX, L, G.cols) || !inPocket(SY, T, G.rows)) throw new Error("rig: a cut misses the pockets");
const band = (E + EAR.out) / 2; // the middle of border and ear together, where the knob lies
// tabs off the border out to the holes near the sheet's top and bottom edges: one at each corner, and the ears at the middle,
// which also hold the joints; the holes at the middle of the left and right sides lie in the border itself
const reach = { top: Math.min(...RIG.punch.map(p => p[1])) - HOLE.pad, bottom: Math.max(...RIG.punch.map(p => p[1])) + HOLE.pad },
  corner = 2 * (RIG.punch[0][0] - (L - E)) + HOLE.pad / 2; // as wide as the border with the hole in its middle, and a little more
const ears = [
  rect(SX - EAR.along / 2, reach.top, SX + EAR.along / 2, T - E + 0.01),
  rect(SX - EAR.along / 2, B + E - 0.01, SX + EAR.along / 2, reach.bottom),
  rect(L - E - EAR.out, SY - EAR.along / 2, L - E + 0.01, SY + EAR.along / 2),
  rect(R + E - 0.01, SY - EAR.along / 2, R + E + EAR.out, SY + EAR.along / 2),
  rect(L - E, reach.top, L - E + corner, T - E + 0.01),
  rect(R + E - corner, reach.top, R + E, T - E + 0.01),
  rect(L - E, B + E - 0.01, L - E + corner, reach.bottom),
  rect(R + E - corner, B + E - 0.01, R + E, reach.bottom)
];
// the arrow: a tab on the top border, right of the joint, pointing to the sheet's top
const arrow = (() => {
  const x = (SX + R) / 2,
    y = T - E + 0.01;
  return `polygon([${[
    [x - ARROW.w / 2, y],
    [x, y - ARROW.h],
    [x + ARROW.w / 2, y]
  ]
    .map(([a, b]) => at(a!, b!))
    .join(", ")}]);`;
})();
const rig = `difference() { union() { ${rect(L - E, T - E, R + E, B + E)} ${ears.join(" ")} ${arrow} } ${pockets.join(" ")} }`;

// a knob on the cut at (x, y) in sheet coordinates, reaching right (across the cut down the middle) or down (across the cut across)
const knob = (x: number, y: number, dir: "right" | "down", grow = 0) => {
  const { neck, len, r } = KNOB,
    o = grow ? `offset(delta=${grow}) ` : "";
  return dir === "right"
    ? `${o}union() { translate(${at(x - 1, y + neck / 2)}) square([${len + 1 + r}, ${neck}]); translate(${at(x + len + r, y)}) circle(r=${r}); }`
    : `${o}union() { translate(${at(x - neck / 2, y + len + r)}) square([${neck}, ${len + 1 + r}]); translate(${at(x, y + len + r)}) circle(r=${r}); }`;
};
const joints = (grow = 0) => ({
  middle: [knob(SX, T - band, "right", grow), knob(SX, B + band, "right", grow)],
  across: [knob(L - band, SY, "down", grow), knob(R + band, SY, "down", grow)]
});
const knobs = joints(),
  sockets = joints(PLAY);
const big = 1000;
const half = {
  left: `union() { translate([${-big}, ${-big}]) square([${big + SX}, ${2 * big}]); ${knobs.middle.join(" ")} }`,
  right: `difference() { translate([${SX}, ${-big}]) square([${big}, ${2 * big}]); ${sockets.middle.join(" ")} }`,
  top: `union() { translate([${-big}, ${f(PH - SY)}]) square([${2 * big}, ${big}]); ${knobs.across.join(" ")} }`,
  bottom: `difference() { translate([${-big}, ${-big}]) square([${2 * big}, ${f(big + PH - SY)}]); ${sockets.across.join(" ")} }`
};
const pieces = [
  { id: "top-left", region: [half.top, half.left] },
  { id: "top-right", region: [half.top, half.right] },
  { id: "bottom-left", region: [half.bottom, half.left] },
  { id: "bottom-right", region: [half.bottom, half.right] }
] as const;
const inside = (id: string, x: number, y: number) => (id.includes("left") ? x < SX : x > SX) && (id.startsWith("top") ? y < SY : y > SY);
// the needle holes, one under each punch mark, through the rig and countersunk on the face the sheet goes on
const holes = (id: string) =>
  RIG.punch
    .filter(([x, y]) => inside(id, x, y))
    .map(([x, y]) => {
      const c = at(x, y).slice(1, -1);
      return `translate([${c}, -1]) cylinder(h=${THICK + 2}, r=${HOLE.r}); translate([${c}, ${THICK - HOLE.sink}]) cylinder(h=${HOLE.sink + 0.01}, r1=${HOLE.r}, r2=${HOLE.mouth});`;
    })
    .join(" ");
const solid = (id: string, region: readonly string[]) => `$fn = 40;
module shape() { intersection() { ${rig} ${region.join(" ")} } }
difference() {
  union() {
    linear_extrude(${FOOT.h}) offset(delta=-${FOOT.in}) shape();
    translate([0, 0, ${FOOT.h - 0.01}]) linear_extrude(${f(THICK - FOOT.h + 0.01)}) shape();
  }
  ${holes(id)}
}`;

async function build(name: string, scad: string): Promise<Mesh> {
  const file = `${WORK}/${name}`;
  writeFileSync(`${file}.scad`, scad);
  await run(OPENSCAD!, ["-o", `${file}.stl`, `${file}.scad`], { maxBuffer: 1 << 26 });
  const m = parseStl(readFileSync(`${file}.stl`, "utf8"));
  if (!m.t.length) throw new Error(`rig: ${name} came out empty`);
  return m;
}

const t0 = Date.now();
rmSync(OUT, { recursive: true, force: true });
for (const d of [OUT, `${OUT}/stl`, `${OUT}/plates`, `${OUT}/previews`, WORK]) mkdirSync(d, { recursive: true });
if (RIG.punch.some(([x, y]) => !pieces.some(p => inside(p.id, x, y)))) throw new Error("rig: a punch mark lies on a cut");
const meshes = await Promise.all(pieces.map(p => build(`rig-${p.id}`, solid(p.id, p.region))));
const sizes = meshes.map(m => bounds(m).size);
for (const [i, s] of sizes.entries()) if (s[0]! > BED - 4 || s[1]! > BED - 4) throw new Error(`rig: the ${pieces[i]!.id} piece, ${f(s[0]!)} × ${f(s[1]!)} mm, does not fit a ${BED} mm bed`);
const centre = (m: Mesh) => {
  const b = bounds(m);
  return { x: BED / 2 - b.lo[0]! - b.size[0]! / 2, y: BED / 2 - b.lo[1]! - b.size[1]! / 2 };
};
meshes.forEach((m, i) => {
  const id = pieces[i]!.id;
  writeFileSync(`${OUT}/stl/rig-${id}.stl`, binaryStl(m, `map tile rig, ${id}`));
  writeFileSync(`${OUT}/plates/rig-${id}.3mf`, threeMf([{ name: `rig-${id}`, parts: [{ name: "rig", mesh: m, color: COLOR }] }], [{ obj: 0, ...centre(m) }], `Colonization: map tile rig, ${id} piece`));
});
// a picture: the pieces put together, the sheet's face up, a carrier in every other pocket
const laid = Array.from({ length: G.cols * G.rows }, (_, i) => i)
  .filter(i => i % 2 === 0)
  .map(i => `color("#2f6b93") translate([${f(L + (i % G.cols) * pitch + TILE_PLAY)}, ${f(PH - T - Math.floor(i / G.cols) * pitch - TILE_MM + TILE_PLAY)}, 0]) cube([${f(CARRIER)}, ${f(CARRIER)}, ${CARRIER_THICK}]);`);
writeFileSync(`${WORK}/rig.scad`, [...pieces.map((p, i) => `color("${i % 3 ? "#bdb6a6" : COLOR}") import("${OUT}/stl/rig-${p.id}.stl");`), ...laid].join("\n"));
await run(OPENSCAD, ["-o", `${OUT}/previews/rig.png`, "--imgsize=1400,1600", "--viewall", "--autocenter", "--camera=0,0,0,30,0,15,0", "--colorscheme=Tomorrow", `${WORK}/rig.scad`], { maxBuffer: 1 << 26 });

const mm = (n: number) => `${+n.toFixed(1)}`;
writeFileSync(
  `${OUT}/README.md`,
  `# Colonization — gluing rig for the map tiles

Built by \`pnpm print:3d:rig\` from the tile sheets' own layout. It puts the tile carriers (\`pnpm print:3d:map\`) on a sheet of
sticker paper exactly where its ${G.cols * G.rows} tiles are printed, all at once, fronts and backs alike.

## Files

- \`plates/rig-*.3mf\` — the four pieces, one to a ${BED} mm bed. Print each once.
- \`stl/\` — the same pieces alone.
- \`previews/rig.png\` — the rig put together, the sheet's face up, carriers in some of the pockets.

## Sizes

- Put together: ${mm(R - L + 2 * E)} × ${mm(B - T + 2 * E)} × ${THICK} mm: the block of tiles and a ${E} mm border, with tabs out to the needle holes at the corners and the middle of the top and bottom (these also hold the joints), ears for the joints at the middle of the sides, and an arrow on the top. Thinner than a carrier (${CARRIER_THICK} mm), so the carriers stand ${CARRIER_THICK - THICK} mm above it.
- Pockets: ${mm(TILE_MM + 2 * POCKET)} mm square, the tile and ${POCKET} mm all round; a carrier is ${mm(CARRIER)} mm, so it sits at most ${mm(POCKET + TILE_PLAY)} mm off. The tiles' art runs ${mm(TILE_GAP / 2)} mm past their edges.
- Needle holes: ${RIG.punch.length}, under the punch marks (mm from the sheet's top left: ${RIG.punch.map(p => p.join(", ")).join("; ")}): one near each corner of the sheet and one at the middle of each side, beside a joint. Each ${mm(2 * HOLE.r)} mm across, countersunk to ${mm(2 * HOLE.mouth)} mm on the face the sheet goes on.
- Pieces: ${pieces.map((p, i) => `${p.id} ${mm(sizes[i]![0]!)} × ${mm(sizes[i]![1]!)} mm`).join(", ")}. Each pair joins with a round knob in a socket on an ear of the border, ${PLAY} mm play.

## Printing and putting together

- PLA, 0.4 mm nozzle, 0.2 mm layers, countersinks up (as the plates lie), no supports, no brim. The first layer is drawn in ${FOOT.in} mm, so the pockets' mouths stay full size.
- Check a carrier drops into a pocket without forcing. If it binds, set the slicer's XY hole compensation, or sand the pocket.
- Lay the four pieces countersinks up on a flat table, push the knobs into their sockets and glue them (cyanoacrylate). Check
  the whole rig against a tile sheet laid over it before the glue sets: the punch marks over the holes, the tiles over the pockets.
- A small hole comes out narrow: open each with the needle you will use, or a 1 mm drill.

## Gluing a sheet

1. Print the tile sheets at **actual size** (no "fit to page"). Check with a ruler that the corner punch marks are ${mm(RIG.punch[1][0] - RIG.punch[0][0])} mm apart across and ${mm(RIG.punch[2][1] - RIG.punch[0][1])} mm down.
2. Push a needle through each corner punch mark from the printed face, and leave it in.
3. Peel off the backing. Lay it under the rig, shiny side up: where the sheet sags into a pocket it then touches nothing it sticks to.
4. Hold the sheet printed face up over the rig, its top by the rig's arrow (the holes fit only that way), put the needles' tips
   into the corner holes and let the sheet slide down them onto the rig. Push needles through the four middle marks into their
   holes too, then press the sheet onto the rig's border and walls, and take the needles out. The rig touches only the waste
   between the tiles and round them.
5. Turn rig and sheet over together onto a cutting mat. The sticky back of every tile now shows in a pocket.
6. Fronts: drop a carrier into every pocket. Backs: drop a tile in, front up, its top toward the arrow on the rig.
7. Lay a flat board over the carriers and press hard. Lift the rig off the sheet, peeling it away from the waste.
8. Turn the sheet over and cut it from behind along each carrier with a sharp knife, the carrier as your rule.
`
);
console.log(`map tile rig: ${pieces.map((p, i) => `${p.id} ${mm(sizes[i]![0]!)} × ${mm(sizes[i]![1]!)}`).join(", ")} mm, picture → print/dist/3d-rig (${((Date.now() - t0) / 1000).toFixed(1)} s)`);
