/**
 * Figures for the 3D set: a ship, an infantryman, a colony, a native settlement, and ruin and wreck markers, all STL models from
 * models/ (the modelled infantryman, an alternative, is drawn here in OpenSCAD). All print upright, flat bottom on the bed.
 * Sizes in millimetres; the front faces −y.
 * - Ship: a three-master model imported from models/ship.stl, 25 mm tall; its hull at the waterline is longer than a 21.5 mm
 *   map cell, and the bowsprit and the stern castle reach further over the cell's edges, above the board. Its stern castle, sail bottoms and bow lean out
 *   a little past 45°.
 * - Infantryman, colony, settlement, ruin and wreck: models from models/, already at the game's size (below).
 */

import { fileURLToPath } from "node:url";

const f = (n: number) => +n.toFixed(3);
const v = (p: number[]) => `[${p.map(f).join(", ")}]`;

/* ---- the ship ---- */
/**
 * The ship: a three-master model (models/ship.stl, 11.2 × 30.1 × 22, bow to +y), scaled to stand `height` mm tall, its hull's
 * lowest 2 units (x 0.6–10.6, y 3.1–27.2) centred on the cell.
 */
const SHIP = { file: fileURLToPath(new URL("./models/ship.stl", import.meta.url)), hull: { x: [0.6, 10.6], y: [3.1, 27.2] }, tall: 22, height: 25 };

export function ship(): string {
  const { x, y } = SHIP.hull;
  return `scale(${f(SHIP.height / SHIP.tall)}) translate(${v([-(x[0]! + x[1]!) / 2, -(y[0]! + y[1]!) / 2, 0])}) import("${SHIP.file}");`;
}

/* ---- the infantryman, the colony, the ruin and the wreck ---- */
/**
 * Models reduced for the game and stored at its size, centred, foot on the bed (vertices merged on a 0.1 mm grid, far below what
 * a 0.4 mm nozzle draws):
 * - infantry.stl: a Continental soldier in tricorn, musket grounded, 26 mm tall, on his own sculpted 16 mm round base
 *   (ground and rocks), as modelled. His musket is about 0.8 mm thick at the bottom.
 * - colony.stl: four houses on a 19 mm round base, the colony marker's size; 10.4 mm tall.
 * - settlement.stl: a tipi of bark shingles, its poles tied at the top, on its own round base; 21.2 × 21.5 × 26 mm (merged on a
 *   0.15 mm grid), printed at SETTLEMENT mm tall (14.7 × 14.9 × 18). Its doormat's strands and its pine needles' tips come out rough.
 * - ruin.stl: a stepped temple in ruins with its stair, towers and a gateway, on its own flat plinth; 18.8 × 21.5 × 9.9 mm,
 *   printed at RUIN mm on its long side (15.7 × 18 × 8.3), well inside a map cell. Almost nothing is under 0.4 mm; the finest
 *   carving is left as texture.
 * - wreck.stl: a broken ship on rocks, its stern castle, stump of a mast and upturned bowsprit; 21.5 × 7.8 × 12.9 mm. Its
 *   shrouds and the rope from bowsprit to mast are 0.2–0.4 mm, finer than a nozzle draws, so they mostly come out missing.
 */
const model = (name: string) => `import("${fileURLToPath(new URL(`./models/${name}.stl`, import.meta.url))}");`;
export const infantry = () => model("infantry");
export const colony = () => model("colony");
/** The ruin's long side as printed (ruin.stl is 21.5 mm). */
export const RUIN = 18;
export const ruin = () => `scale(${f(RUIN / 21.5)}) ${model("ruin")}`;
export const wreck = () => model("wreck");

/* ---- the infantryman, modelled: the alternative to infantry.stl (pnpm print:3d --infantry=modelled) ---- */
/**
 * A line infantryman of the 1700s at order arms, 26 mm tall on the same 10 mm square base: tricorn with a crown, queue,
 * long coat with lapels, open in front with split skirts, cuffs, crossbelts and waist belt, cartridge box behind the right hip,
 * breeches and gaiters, the musket grounded by the right foot and leaning into his shoulder. Sturdier than the model: no
 * part thinner than 0.8 mm (the musket 1 mm), every free end tied to the body, every underside at 45° or steeper but the
 * hat's short brim (48–54°).
 */
export function infantryModelled(): string {
  const B = 1.6, // the base's top: soles
    s = 10, // a cube's size: he stands in a hold's 10.3 mm pocket
    r = 0.8,
    H = 26, // his height, base included
    top = 19.2, // the crown's top above the soles, as drawn for a 22 mm figure; stretched upright to it (taller only steepens)
    g = (H - B) / (22 - B), // then grown to H in all three directions
    K = (H - B) / top;
  const sq = (w: number, z: number, h = 0.01) => `translate([0, 0, ${f(z)}]) linear_extrude(${h}) offset(r = ${r}) square(${f(w - 2 * r)}, center = true);`;
  /** A flat ellipse at height z above the soles, the pieces hulled into limbs and bodies. */
  const el = (rx: number, ry: number, z: number, x = 0, y = 0) => `translate(${v([x, y, z])}) scale([${f(rx)}, ${f(ry)}, 1]) cylinder(r = 1, h = 0.01);`;
  const ball = (p: number[], r: number) => `translate(${v(p)}) sphere(r = ${f(r)});`;
  const egg = (p: number[], rr: number[]) => `translate(${v(p)}) scale(${v(rr)}) sphere(r = 1);`;
  const hull = (...parts: string[]) => `hull() { ${parts.join(" ")} }`;
  const chain = (parts: string[]) => parts.slice(1).map((p, i) => hull(parts[i]!, p)).join("\n  ");
  const leg = (x: number) =>
    [
      // shoe: heel, toe and instep, the toe turned a little out
      hull(el(0.7, 0.8, 0, x, 0.45), el(0.55, 0.6, 0, x * 1.25, -1.55), el(0.52, 0.55, 0.45, x * 1.25, -1.5), el(0.7, 0.75, 0.95, x, 0.1)),
      // gaiter: ankle, calf, below the knee and its top band; the knee; the thigh in breeches up into the hip
      chain([el(0.7, 0.75, 0.9, x, 0.1), el(0.95, 0.98, 3.4, x, 0.1), el(0.88, 0.92, 4.5, x), el(0.96, 0.98, 4.75, x), el(0.94, 1.0, 5.3, x, -0.05), el(1.28, 1.32, 9.6, x * 0.9, 0.05)])
    ].join("\n  ");
  // the coat: skirts from the waist to above the knee, the hem's underside drawn in at 45° to the legs, open in front from the
  // waist down, split at the back
  const skirt = `difference() {
    union() { ${hull(el(1.95, 1.35, 11.2), el(2.6, 1.95, 6.4))} ${hull(el(2.6, 1.95, 6.4), el(1.85, 1.2, 5.65))} }
    translate(${v([0, -0.2, 5])}) rotate([90, 0, 0]) linear_extrude(3) polygon(${JSON.stringify([[-1.55, 0], [1.55, 0], [1.25, 1.4], [0.3, 6.3], [-0.3, 6.3], [-1.25, 1.4]])});
    translate(${v([-0.15, 1.0, 5])}) cube([0.3, 2, 3.6]);
  }`;
  // the waistcoat and the coat's body, hips to shoulders, the shoulders sloping in to the collar
  const torso = [el(1.85, 1.3, 9.6), el(1.75, 1.22, 11.2), el(1.98, 1.36, 12.3), el(2.15, 1.45, 13.4), el(2.2, 1.42, 14.1), el(2.2, 1.35, 14.75), el(1.55, 1.05, 15.45)];
  const chest = `hull() { ${torso.join(" ")} }`;
  // straps standing 0.3 mm proud of the body
  const strap = (a: number) => `intersection() { scale([1.13, 1.2, 1]) ${chest} translate(${v([0, 0, 13])}) rotate([0, ${a}, 0]) cube([0.8, 6, 9], center = true); translate(${v([0, 0, 12.9])}) cube([7, 6, 4.2], center = true); }`;
  const belt = `intersection() { scale([1.09, 1.13, 1]) ${chest} translate(${v([0, 0, 11.05])}) cube([7, 6, 0.6], center = true); }`;
  // the coat's lapels, turned back down the front from the collar to the waist
  const lapel = (x: number) => `intersection() { scale([1.12, 1.16, 1]) ${chest} translate(${v([x, -2, 13.3])}) rotate([0, ${x > 0 ? -8 : 8}, 0]) cube([1.0, 3, 4.1], center = true); }`;
  // an arm: shoulder, elbow, cuff (turned back, wider than the sleeve) and hand
  const arm = (pts: number[][]) =>
    [chain([ball(pts[0]!, 0.8), ball(pts[1]!, 0.68)]), chain([ball(pts[1]!, 0.66), ball(pts[2]!, 0.8), ball(pts[3]!, 0.56)]), ball(pts[3]!, 0.6)].join("\n  ");
  const head = [0, -0.05, 17.25],
    hatZ = 17.45,
    corners = [[0, -2.6, hatZ + 1.15], [2.25, 1.3, hatZ + 1.45], [-2.25, 1.3, hatZ + 1.45]]; // the tricorn's: the front one dips
  return `$fn = 40;
module tri() polygon(${JSON.stringify(corners.map(c => [c[0], c[1]]))});
union() {
  // the base: a cube's footprint, chamfered 0.4 mm at the bottom and 0.3 mm at the top
  hull() { ${sq(s - 0.8, 0)} ${sq(s, 0.4, 0.9)} ${sq(s - 0.6, 1.59)} }
  // drawn with the musket at +x, then mirrored: it is in his right hand (he faces −y)
  translate([0, 0, ${B}]) scale([${f(g)}, ${f(g)}, ${f(K)}]) mirror([1, 0, 0]) union() {
  ${leg(-1.15)}
  ${leg(1.15)}
  ${skirt}
  ${chest}
  ${strap(36)}
  ${strap(-36)}
  ${belt}
  ${lapel(-0.8)}
  ${lapel(0.8)}
  // pocket flaps on the skirts, their undersides at 45°
  ${[-1, 1].map(x => hull(`translate(${v([x * 1.75, -1.0, 8.6])}) rotate([0, 0, ${x * 25}]) translate([-0.7, 0, 0]) cube([1.4, 0.1, 0.55]);`, `translate(${v([x * 1.75, -1.25, 8.85])}) rotate([0, 0, ${x * 25}]) translate([-0.7, 0, 0]) cube([1.4, 0.35, 0.3]);`)).join("\n  ")}
  // the cartridge box behind the right hip, its underside at 45°
  ${hull(`translate(${v([0.35, 1.2, 9.4])}) cube([1.8, 0.1, 1.3]);`, `translate(${v([0.35, 1.2, 10.0])}) cube([1.8, 0.7, 0.7]);`)}
  // arms: the left hanging, its hand by the thigh; the right holding the musket
  ${arm([[-2.22, 0.05, 14.35], [-2.6, 0.2, 12.1], [-2.55, 0, 10.55], [-2.5, -0.1, 9.95]])}
  ${arm([[2.22, 0.05, 14.35], [2.65, 0.25, 12.6], [3.15, -0.15, 12.0], [3.4, -0.35, 11.6]])}
  // collar, neck, the head drawn down into the neck at the jaw, nose and queue
  ${hull(el(1.1, 0.95, 15.3), el(0.9, 0.8, 15.8))}
  ${hull(el(0.75, 0.7, 15.3), el(0.7, 0.68, 16.35, 0, 0.05))}
  ${hull(egg(head, [1.15, 1.25, 1.35]), egg([0, -0.4, 16.35], [0.72, 0.7, 0.5]))}
  ${ball([0, -1.28, 17.1], 0.25)}
  ${[-1, 1].map(x => egg([x * 1.1, 0.25, 16.95], [0.18, 0.3, 0.42])).join(" ")}
  ${hull(ball([0, 1.2, 16.9], 0.3), ball([0, 1.18, 15.85], 0.28))}
  // the tricorn: sitting low, the brim turned up into a triangle through three rounded corners, the front one forward and
  // dipping, rising out of the forehead at 48–54° from upright (the one underside past 45°: short, like a printed miniature's
  // brim); the crown in its hollow; a cockade on the left
  difference() {
    hull() { translate(${v([0, 0, hatZ])}) cylinder(r = 1.3, h = 0.01); ${corners.map(c => ball(c, 0.3)).join(" ")} }
    translate(${v([0, 0, hatZ + 0.75])}) linear_extrude(2) offset(delta = -0.55) tri();
  }
  ${hull(el(1.2, 1.2, hatZ + 0.6), `translate(${v([0, 0.1, hatZ + 1.15])}) scale([1, 1, 0.55]) sphere(r = 1.1);`)}
  ${ball([-1.1, -0.72, hatZ + 0.95], 0.32)}
  // the musket at order arms: butt by the right foot, stock tapering to the wrist, barrel leaning into the shoulder; the lock
  ${hull(`translate(${v([3.45, -0.3, 0])}) linear_extrude(0.01) square([1.0, 2.0], center = true);`, `translate(${v([3.45, -0.35, 3.6])}) cylinder(r = 0.55, h = 0.01);`)}
  ${hull(`translate(${v([3.45, -0.35, 3.6])}) cylinder(r = 0.55, h = 0.01);`, `translate(${v([3.2, -0.35, 15.6])}) cylinder(r = 0.5, h = 0.01);`)}
  ${hull(`translate(${v([3.45, -0.9, 5.3])}) cube([0.9, 0.2, 1.1], center = true);`, `translate(${v([3.45, -0.65, 5.2])}) cube([0.9, 0.2, 1.5], center = true);`)}
  }
}`;
}

/* ---- the settlement ---- */
/** The settlement's height as printed (settlement.stl is 26 mm tall); its base is then 14.7 × 14.9 mm. */
export const SETTLEMENT = 18;
const SK = SETTLEMENT / 26;
/** The settlement: a tipi model (models/settlement.stl) of bark shingles on its own round base, its door and two pine branches to the front. */
export const settlement = () => `scale(${f(SK)}) ${model("settlement")}`;

/**
 * The settlement's number as pips on the side of its own rim, round domes pointing outward like a die's: the rim is 1 mm tall and
 * its edge is 7.3–7.4 mm out (the door and pine branches fill the front), so each dome fills its height and stands on the bed.
 * `n` domes `d` mm across, centred `r` mm out (just inside the rim's edge), `step`° apart, centred on the back.
 */
const PIP = { r: 7.25, d: 1, step: 28 };
export function pips(n: number): string {
  const { r, d, step } = PIP;
  return Array.from({ length: n }, (_, i) => {
    const a = ((90 + (i - (n - 1) / 2) * step) * Math.PI) / 180;
    return `translate(${v([r * Math.cos(a), r * Math.sin(a), d / 2])}) sphere(d = ${d}, $fn = 24);`;
  }).join("\n");
}
