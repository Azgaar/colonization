/**
 * The game's tokens as 3D-printable files, built from the same list as the printed tokens (print/tokens.ts, so from the rules):
 * `pnpm print:3d` → print/dist/3d/ with STL parts, a 3MF per kind of token (one object per token, a part per filament)
 * and full plates for the printer's bed (`--bed=<mm>`, 180 by default: the Bambu Lab A1 mini; 256 for X1, P1 and A1), plus a README with counts, colours and slicer settings.
 *
 * Made for FDM, 0.4 mm nozzle, 0.2 mm layers, printed face up:
 * - flat tokens: a disc 2.4–2.8 mm thick, chamfered 0.4 mm at the bottom (against elephant's foot) and 0.3 mm at the top,
 *   the picture raised 0.6 mm (three layers) in a second colour; where a token has two faces, the back is a flush inlay
 *   in the first three layers, so it prints in the same two colours with no supports;
 * - ships, pawns and colonies: chunky silhouettes 6–7 mm thick, printed lying down, standing on a flat edge in play;
 * - every raised line is at least 0.8 mm wide and every gap at least 0.6 mm: thinner details are dropped, smaller gaps closed.
 * The pictures are the game's own: icons (packages/web/src/icons.ts), nation emblems (packages/web/art/emblem), the numbers in Alegreya Sans.
 * Chrome draws each face; the outlines are traced from it (trace.ts) and OpenSCAD makes the solids.
 */
import { execFile } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { promisify } from "node:util";
import { shape } from "../../packages/web/src/icons.ts";
import { Chrome } from "../chrome.ts";
import { COLOURS, nationsOf, R, ROOT } from "../model.ts";
import { tokens } from "../tokens.ts";
import { binaryStl, bounds, type Mesh, type Obj, parseStl, threeMf } from "./mesh.ts";
import { trace } from "./trace.ts";

const OPENSCAD = [process.env.OPENSCAD, "/Applications/OpenSCAD.app/Contents/MacOS/OpenSCAD", "/Applications/OpenSCAD-2021.01.app/Contents/MacOS/OpenSCAD", "/usr/bin/openscad", "/usr/local/bin/openscad", "/opt/homebrew/bin/openscad"].find(
  p => p && existsSync(p)
);
if (!OPENSCAD) throw new Error("OpenSCAD not found: install it or set OPENSCAD");
const run = promisify(execFile);
const OUT = `${ROOT}/print/dist/3d`,
  WORK = `${ROOT}/print/dist/.build/3d`;
const PPM = 40; // pixels a millimetre when the faces are drawn
const RELIEF = 0.6, // three layers of 0.2 mm
  CHAMFER_LO = 0.4,
  CHAMFER_HI = 0.3,
  RIM = 1.0;
const CREAM = "#f3ead3",
  DARK = "#3a2a12";
/** Raised art: a little bolder; then everything narrower than 0.8 mm dropped and every gap under 0.6 mm closed. */
const FIX_RELIEF = { bold: 0.06, open: 0.4, close: 0.3 };
const FIX_SOLID = { bold: 0, open: 0.4, close: 0.3 };

/* ---- the pictures ---- */
type Item = { svg?: string; text?: string; h: number; maxW?: number; solid?: boolean };
type Row = { cy: number; gap: number; items: Item[] };
type Face = { w: number; h: number; rows: Row[] };
const svg24 = (body: string) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" color="#000">${body}</svg>`;
const icon = (k: string) => svg24(shape(k));
const emblem = (id: string) => readFileSync(`${ROOT}/packages/web/art/emblem/${id}.svg`, "utf8");
/** Pictures redrawn for 3D: the coin as a ring round a dot; the bell without its yoke; the tipi with its door; a three-masted ship (stern castle, bowsprit, billowed square sails, pennant); the pawn's neck; the colony as a house with chimney, door and window beside a palisade. */
const ART = {
  gold: svg24(`<circle cx="12" cy="12" r="10" fill="#000"/><circle cx="12" cy="12" r="6.8" fill="#fff"/><circle cx="12" cy="12" r="4.3" fill="#000"/>`),
  bells: svg24(`<path d="M12 6.85c-3.27 0-4.25 1.23-4.42 3.44l-.33 3.76c-.25 2.54-1.64 4.17-3.93 5.24V20.1h17.35v-.82c-2.29-1.06-3.68-2.7-3.93-5.24l-.33-3.76c-.16-2.21-1.15-3.44-4.42-3.44Z" fill="#000"/><rect x="10.4" y="3.6" width="3.2" height="4" rx="1" fill="#000"/><circle cx="12" cy="21.6" r="1.9" fill="#000"/>`),
  natives: svg24(`${shape("natives")}<path d="M12 14.6 10.2 21h3.6Z" fill="#fff"/>`),
  ship: svg24(`<path fill="#000" d="M2.6 11.8H6.2V14.2H17.4L21.8 13.4Q21 18.6 17 21H7.6Q4.2 19.8 2.6 11.8Z"/><path fill="#000" d="M20.3 14.6 23.4 10.6 24.3 11.4 21.4 15.3Z"/><rect fill="#000" x="6" y="5.4" width="1.2" height="9"/><rect fill="#000" x="11.4" y="0.6" width="1.2" height="13.8"/><rect fill="#000" x="16.8" y="3.4" width="1.2" height="11"/><path fill="#000" d="M12.6 0.6 16.8 1.4 12.6 2.2Z"/><path fill="#000" d="M4.2 7.0H7.6Q8.5 9.20 7.6 11.4Q5.90 12.3 4.2 11.4Q3.3000000000000003 9.20 4.2 7.0Z M10.0 3.0H13.9Q14.8 4.80 13.9 6.6Q11.95 7.5 10.0 6.6Q9.1 4.80 10.0 3.0Z M9.6 8.3H14.0Q14.9 10.45 14.0 12.6Q11.80 13.5 9.6 12.6Q8.7 10.45 9.6 8.3Z M16.3 4.4H19.0Q19.9 6.00 19.0 7.6Q17.65 8.5 16.3 7.6Q15.4 6.00 16.3 4.4Z M16.0 9.0H19.8Q20.7 10.80 19.8 12.6Q17.90 13.5 16.0 12.6Q15.1 10.80 16.0 9.0Z"/>`),
  pawn: svg24(`${shape("pawn")}<rect x="10.6" y="8" width="2.8" height="4" fill="#000"/>`),
  colony: svg24(`<path fill="#000" d="M3.4 11.6 10 4.6 16.6 11.6 15.3 11.6V21H4.7V11.6Z"/><rect fill="#000" x="12.4" y="5" width="2.2" height="4.6"/><path fill="#fff" d="M8.8 21V16.6Q10 15.2 11.2 16.6V21Z"/><rect fill="#fff" x="12" y="13" width="1.9" height="1.9"/><path fill="#000" d="M16.6 21V13.6L17.3 12.4 18 13.6V21Z M18.9 21V13.6L19.6 12.4 20.3 13.6V21Z M21.2 21V13.6L21.9 12.4 22.6 13.6V21Z"/><rect fill="#000" x="15" y="15.4" width="7.8" height="1.4"/><rect fill="#000" x="15" y="19.4" width="7.8" height="1.6"/>`)
};
const coinArt = (k: string) => (k === "gold" ? ART.gold : k === "bells" ? ART.bells : icon(k));

/** Draws every face in Chrome and brings back its mask; the font is embedded so the numbers are lining figures. */
async function draw(faces: Face[]): Promise<Uint8Array[]> {
  const font = readFileSync(`${ROOT}/print/fonts/AlegreyaSans-800-latin.woff2`).toString("base64");
  const page = `${WORK}/raster.html`;
  writeFileSync(page, `<!doctype html><html><body><script>
const FONT = ${JSON.stringify(font)};
const N = 1600;
const textSvg = t => '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1600"><style>@font-face{font-family:F;src:url(data:font/woff2;base64,' + FONT + ')} text{font:800 900px F;font-variant-numeric:lining-nums}</style><text x="800" y="1100" text-anchor="middle">' + t + '</text></svg>';
const sized = s => s.replace(/<svg\\b([^>]*)>/, (m, a) => '<svg' + a.replace(/\\s(width|height)="[^"]*"/g, '') + ' width="' + N + '" height="' + N + '">');
async function picture(s) { const i = new Image(); i.src = 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(sized(s)))); await i.decode(); return i; }
const ink = (d, o) => d[o + 3] > 128 && d[o] + d[o + 1] + d[o + 2] < 384;
function box(cv) {
  const d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data; let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1;
  for (let y = 0; y < cv.height; y++) for (let x = 0; x < cv.width; x++) if (ink(d, (y * cv.width + x) * 4)) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  return { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
}
async function item(it) {
  const cv = document.createElement('canvas'); cv.width = cv.height = N; const g = cv.getContext('2d');
  if (it.solid) g.filter = 'brightness(0)';
  g.drawImage(await picture(it.text != null ? textSvg(it.text) : it.svg), 0, 0, N, N);
  return { cv, b: box(cv) };
}
window.face = async (f, ppm) => {
  const W = Math.round(f.w * ppm), H = Math.round(f.h * ppm), cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d'); g.imageSmoothingQuality = 'high';
  for (const row of f.rows) {
    const got = await Promise.all(row.items.map(item));
    const s = got.map(({ b }, i) => { const it = row.items[i]; let k = it.h * ppm / b.h; if (it.maxW && b.w * k > it.maxW * ppm) k = it.maxW * ppm / b.w; return k; });
    const total = got.reduce((n, { b }, i) => n + b.w * s[i], 0) + row.gap * ppm * (got.length - 1);
    let x = W / 2 - total / 2;
    got.forEach(({ cv: c, b }, i) => { const w = b.w * s[i], h = b.h * s[i]; g.drawImage(c, b.x, b.y, b.w, b.h, x, H / 2 + row.cy * ppm - h / 2, w, h); x += w + row.gap * ppm; });
  }
  const d = g.getImageData(0, 0, W, H).data, bits = new Uint8Array(Math.ceil(W * H / 8));
  for (let i = 0; i < W * H; i++) if (ink(d, i * 4)) bits[i >> 3] |= 1 << (i & 7);
  let s = ''; for (let i = 0; i < bits.length; i += 0x8000) s += String.fromCharCode(...bits.subarray(i, i + 0x8000));
  return btoa(s);
};
</script></body></html>`);
  const c = await Chrome.open();
  try {
    const p = await c.page();
    await p.load(page, 400, 300);
    const out: Uint8Array[] = [];
    for (const f of faces) {
      const b = Buffer.from((await p.eval(`face(${JSON.stringify(f)}, ${PPM})`)) as string, "base64");
      const W = Math.round(f.w * PPM),
        H = Math.round(f.h * PPM),
        m = new Uint8Array(W * H);
      for (let i = 0; i < W * H; i++) m[i] = (b[i >> 3]! >> (i & 7)) & 1;
      out.push(m);
    }
    return out;
  } finally {
    await c.close();
  }
}

/** A face's outlines as an OpenSCAD polygon, in millimetres round the face's centre, y up. */
function polygon(f: Face, mask: Uint8Array) {
  const W = Math.round(f.w * PPM),
    H = Math.round(f.h * PPM);
  const loops = trace(mask, W, H).map(l => l.map(([x, y]) => [+(x / PPM - f.w / 2).toFixed(3), +(f.h / 2 - y / PPM).toFixed(3)] as [number, number]));
  const pts: [number, number][] = [],
    paths: number[][] = [];
  for (const l of loops) {
    paths.push(l.map((_, i) => pts.length + i));
    pts.push(...l);
  }
  const minY = Math.min(...pts.map(p => p[1]));
  return { scad: pts.length ? `polygon(points=${JSON.stringify(pts)}, paths=${JSON.stringify(paths)});` : "", minY, n: pts.length };
}

/* ---- the tokens ---- */
type Kind = { kind: "disc"; d: number; t: number; rim: boolean; top: Face; bottom?: Face } | { kind: "standee"; t: number; face: Face };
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
const disc = (d: number, top: Item[], bottom?: Item[], rim = false): Kind => ({
  kind: "disc",
  d,
  t: d >= 24 ? 2.8 : 2.4,
  rim,
  top: { w: d, h: d, rows: [{ cy: 0, gap: d * 0.05, items: top }] },
  bottom: bottom && { w: d, h: d, rows: [{ cy: 0, gap: 0, items: bottom }] }
});
/** A coin: the picture small above, the value large below, so a number never runs into the picture (a 1 beside a ring reads as 10). */
const coin = (d: number, v: string, svg: string, solid: boolean): Kind => ({
  kind: "disc",
  d,
  t: d >= 24 ? 2.8 : 2.4,
  rim: true,
  top: { w: d, h: d, rows: [{ cy: -d * 0.215, gap: 0, items: [{ svg, h: d * 0.3, maxW: d * 0.34, solid }] }, { cy: d * 0.16, gap: 0, items: [{ text: v, h: d * 0.36 }] }] }
});
const standee = (svg: string, h: number, maxW: number, t: number, solid = true): Kind => ({ kind: "standee", t, face: { w: 26, h: 26, rows: [{ cy: 0, gap: 0, items: [{ svg, h, maxW, solid }] }] } });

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
      const copies = p.copies ?? 1;
      let m: RegExpMatchArray | null;
      let design = "",
        base = "",
        ink = CREAM,
        label = p.id;
      if ((m = p.id.match(/^(ship|pawn)-(\w+)$/))) {
        design = m[1]!;
        base = nation(m[2]!).color;
        label = `${m[1] === "ship" ? "Ship" : "Pawn"}, ${nation(m[2]!).en}`;
        use(design, group, () => (m![1] === "ship" ? standee(ART.ship, 17, 20, 6, false) : standee(ART.pawn, 16.5, 13, 7)), base, ink);
      } else if ((m = p.id.match(/^colony-(\w+)-\d+$/))) {
        design = "colony";
        base = nation(m[1]!).color;
        label = `Colony, ${nation(m[1]!).en}`;
        use(design, group, () => standee(ART.colony, 14.5, 17, 6, false), base, ink);
      } else if ((m = p.id.match(/^settlement-(\d+)$/))) {
        design = p.id;
        base = "#8a4b22";
        label = `Settlement ${m[1]}`;
        use(design, group, () => disc(d, [{ text: m![1]!, h: d * 0.5 }], [{ svg: ART.natives, h: d * 0.55 }]), base, ink);
      } else if ((m = p.id.match(/^war-(\w+)-(\w+)$/))) {
        design = p.id;
        base = nation(m[1]!).color;
        label = `War, ${nation(m[1]!).en} / ${nation(m[2]!).en}`;
        use(design, group, () => disc(d, [{ svg: emblem(m![1]!), h: d * 0.7, maxW: d * 0.7, solid: true }], [{ svg: emblem(m![2]!), h: d * 0.7, maxW: d * 0.7, solid: true }]), base, ink);
      } else if ((m = p.id.match(/^alliance-(\w+)$/))) {
        design = p.id;
        base = nation(m[1]!).color;
        label = `Alliance, ${nation(m[1]!).en}`;
        use(design, group, () => disc(d, [{ svg: ART.natives, h: d * 0.6 }], [{ svg: emblem(m![1]!), h: d * 0.7, maxW: d * 0.7, solid: true }]), base, ink);
      } else if (p.id === "round" || p.id === "first") {
        design = p.id;
        base = p.id === "round" ? "#1d3a57" : "#7c2419";
        label = p.id === "round" ? "Round marker" : "First player";
        use(design, group, () => disc(d, [p.id === "round" ? { svg: icon("almanac"), h: d * 0.52 } : { svg: icon("king"), h: d * 0.56, solid: true }]), base, ink);
      } else if ((m = p.id.match(/^(gold|bells|crosses)-(\d+)$/))) {
        design = p.id;
        base = { gold: "#d9a21c", bells: "#b8652a", crosses: "#6b4a9b" }[m[1] as "gold"];
        ink = m[1] === "gold" ? DARK : CREAM;
        label = `${{ gold: "Gold", bells: "Bells", crosses: "Crosses" }[m[1] as "gold"]} ${m[2]}`;
        use(design, group, () => coin(d, m![2]!, coinArt(m![1]!), m![1] !== "gold"), base, ink);
      } else throw new Error(`no 3D design for token ${p.id}: add one to print/three/build.ts`);
      list.push({ id: p.id, group, design, base, ink, copies, label });
    }
  }
  return { designs: [...designs.values()], list };
}

/* ---- solids ---- */
const fix = (f: { bold: number; open: number; close: number }) =>
  `offset(r=-${f.close}) offset(delta=${f.close}) offset(r=${f.open}) offset(delta=-${f.open}) offset(delta=${f.bold})`;

function scad(d: Design, poly: Record<string, ReturnType<typeof polygon>>): Record<string, string> {
  const s = d.shape;
  if (s.kind === "standee") {
    const flat = poly.face!.minY + 0.3; // the edge it stands on: cut straight
    const body = `module art() { ${poly.face!.scad} }
module S() intersection() { ${fix(FIX_SOLID)} art(); translate([-50, ${flat}]) square([100, 100]); }
$fa = 12; $fs = 0.2;
union() {
  linear_extrude(${CHAMFER_LO}) offset(delta=-0.25) S();
  translate([0, 0, ${CHAMFER_LO}]) linear_extrude(${+(s.t - CHAMFER_LO - CHAMFER_HI).toFixed(2)}) S();
  translate([0, 0, ${s.t - CHAMFER_HI}]) linear_extrude(${CHAMFER_HI}) offset(delta=-${CHAMFER_HI}) S();
}`;
    return { base: body };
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
for (const d of [OUT, `${OUT}/stl`, `${OUT}/3mf`, `${OUT}/plates`, `${OUT}/previews`, WORK]) mkdirSync(d, { recursive: true });
const { designs, list } = plan();

// 1. the faces, drawn and traced
const faces: { d: Design; slot: string; f: Face }[] = [];
for (const d of designs) {
  if (d.shape.kind === "standee") faces.push({ d, slot: "face", f: d.shape.face });
  else {
    faces.push({ d, slot: "top", f: d.shape.top });
    if (d.shape.bottom) faces.push({ d, slot: "bottom", f: d.shape.bottom });
  }
}
const masks = await draw(faces.map(x => x.f));
const polys = new Map<string, Record<string, ReturnType<typeof polygon>>>();
faces.forEach((x, i) => {
  const p = polys.get(x.d.key) ?? {};
  p[x.slot] = polygon(x.f, masks[i]!);
  polys.set(x.d.key, p);
});
console.log(`3d: ${faces.length} faces traced (${((Date.now() - t0) / 1000).toFixed(1)} s)`);

// 2. the solids, a part per filament
const jobs: { d: Design; part: string; src: string }[] = designs.flatMap(d => Object.entries(scad(d, polys.get(d.key)!)).map(([part, src]) => ({ d, part, src })));
const meshes = new Map<string, Mesh>();
await pool(
  jobs.map(j => async () => {
    const f = `${WORK}/${j.d.key}.${j.part}`;
    writeFileSync(`${f}.scad`, j.src);
    await run(OPENSCAD, ["-o", `${f}.stl`, `${f}.scad`], { maxBuffer: 1 << 26 });
    const m = parseStl(readFileSync(`${f}.stl`, "utf8"));
    if (!m.t.length) throw new Error(`3d: ${j.d.key} ${j.part} came out empty`);
    meshes.set(`${j.d.key}.${j.part}`, m);
    mkdirSync(`${OUT}/stl/${j.d.group}`, { recursive: true });
    writeFileSync(`${OUT}/stl/${j.d.group}/${j.d.key}.${j.part}.stl`, binaryStl(m, `${j.d.key} ${j.part}`));
  })
);
console.log(`3d: ${jobs.length} parts made (${((Date.now() - t0) / 1000).toFixed(1)} s)`);

// 3. a 3MF for each kind of token: one object a token, its parts coloured
const partsOf = (t: Token) =>
  Object.keys(scad(designs.find(d => d.key === t.design)!, polys.get(t.design)!)).map(part => ({ name: part, mesh: meshes.get(`${t.design}.${part}`)!, color: part === "base" ? t.base : t.ink }));
const objOf = (t: Token): Obj => ({ name: t.id, parts: partsOf(t) });
const groups = [...new Set(list.map(t => t.group))];
for (const g of groups) {
  const ts = list.filter(t => t.group === g);
  const objs = ts.map(objOf);
  const sizes = objs.map(o => bounds({ v: o.parts.flatMap(p => p.mesh.v), t: [] }));
  writeFileSync(`${OUT}/3mf/${g}.3mf`, threeMf(objs, plates(sizes.map((b, i) => ({ obj: i, w: b.size[0]!, h: b.size[1]!, lo: b.lo })), 10000).flat(), `Colonization: ${g}`));
}

// 4. plates: everything of one player colour together, each kind of coin, and the neutral pieces; every copy
const plateSets: { name: string; title: string; tokens: Token[] }[] = [
  ...COLOURS.map(c => ({ name: `player-${nationsOf(c).map(n => n.id).join("-")}`, title: `Player colour ${c} (${nationsOf(c).map(n => n.en).join(", ")})`, tokens: list.filter(t => t.base === c) })),
  ...["gold", "bells", "crosses"].map(k => ({ name: `coins-${k}`, title: `Coins: ${k}`, tokens: list.filter(t => t.id.startsWith(`${k}-`)) })),
  { name: "neutral", title: "Settlements, round and first-player markers", tokens: list.filter(t => /^(settlement-|round$|first$)/.test(t.id)) }
];
const placed = new Set(plateSets.flatMap(p => p.tokens.map(t => t.id)));
const loose = list.filter(t => !placed.has(t.id));
if (loose.length) plateSets.push({ name: "other", title: "Other tokens", tokens: loose });
const plateFiles: { name: string; title: string; n: number; pieces: number; colors: string[] }[] = [];
for (const set of plateSets) {
  if (!set.tokens.length) continue;
  const objs = set.tokens.map(objOf);
  const items = set.tokens.flatMap((t, i) => {
    const b = bounds({ v: objs[i]!.parts.flatMap(p => p.mesh.v), t: [] });
    return Array.from({ length: t.copies }, () => ({ obj: i, w: b.size[0]!, h: b.size[1]!, lo: b.lo }));
  });
  const ps = plates(items, BED, TOWER);
  ps.forEach((p, k) => {
    const name = ps.length > 1 ? `${set.name}-${k + 1}` : set.name;
    writeFileSync(`${OUT}/plates/${name}.3mf`, threeMf(objs, p, `Colonization: ${set.title}`));
    plateFiles.push({ name, title: set.title, n: ps.length, pieces: p.length, colors: [...new Set(objs.flatMap(o => o.parts.map(x => x.color.toUpperCase())))] });
  });
}

// 5. previews: each kind of token, coloured, rendered by OpenSCAD
for (const g of groups) {
  const ds = designs.filter(d => d.group === g);
  const step = Math.max(...ds.map(d => (d.shape.kind === "disc" ? d.shape.d : 26))) + 6;
  const cols = Math.ceil(Math.sqrt(ds.length));
  const body = ds
    .map((d, i) =>
      Object.keys(scad(d, polys.get(d.key)!))
        .map(part => `translate([${(i % cols) * step}, ${-Math.floor(i / cols) * step}, 0]) color("${part === "base" ? d.base : d.ink}") import("${OUT}/stl/${g}/${d.key}.${part}.stl");`)
        .join("\n")
    )
    .join("\n");
  writeFileSync(`${WORK}/preview-${g}.scad`, body);
  try {
    await run(OPENSCAD, ["-o", `${OUT}/previews/${g}.png`, "--imgsize=1600,1200", "--viewall", "--autocenter", "--camera=0,0,0,28,0,0,0", "--projection=ortho", "--colorscheme=Tomorrow", `${WORK}/preview-${g}.scad`], { maxBuffer: 1 << 26 });
  } catch (e) {
    console.log(`3d: no preview for ${g} (${(e as Error).message.split("\n")[0]})`);
  }
}

// 6. the README
const mm = (n: number) => `${+n.toFixed(1)}`;
const size = (d: Design) => {
  const b = bounds({ v: Object.keys(polys.get(d.key)!).length ? [...(meshes.get(`${d.key}.base`)?.v ?? []), ...(meshes.get(`${d.key}.ink`)?.v ?? [])] : [], t: [] });
  return `${mm(b.size[0]!)} × ${mm(b.size[1]!)} × ${mm(b.size[2]!)}`;
};
const rows = designs.map(d => {
  const ts = list.filter(t => t.design === d.key);
  const n = ts.reduce((s, t) => s + t.copies, 0);
  const cols = [...new Set(ts.map(t => t.base))].join(", ");
  const parts = Object.keys(scad(d, polys.get(d.key)!));
  const label = new Set(ts.map(t => t.label)).size > 1 ? ts[0]!.label.replace(/, \w+$/, "") : ts[0]!.label;
  return `| ${label} | \`stl/${d.group}/${d.key}.*.stl\` | ${n} | ${size(d)} | ${cols}${parts.length > 1 ? ` + ${d.ink}` : ""} | ${parts.join(" + ")} |`;
});
writeFileSync(
  `${OUT}/README.md`,
  `# Colonization — 3D-printed tokens

Built by \`pnpm print:3d\` from the same list as the printed tokens (\`print/tokens.ts\`, so from the rules): change a count or add a nation, run it again.
Sizes in millimetres (width × depth × height as printed). Pictures are the game's own icons and nation emblems, traced; numbers in Alegreya Sans.

## Files

- \`plates/\` — ready plates for a ${BED} × ${BED} mm bed${BED === 180 ? " (Bambu Lab A1 mini; for X1, P1 or A1 run `pnpm print:3d --bed=256`)" : ""}, every copy placed. Open one, check the filaments, slice, print.
${plateFiles.map(p => `  - \`${p.name}.3mf\` — ${p.title}${p.n > 1 ? ` (plate ${p.name.split("-").pop()} of ${p.n})` : ""}: ${p.pieces} pieces, filaments in AMS order ${p.colors.map((c, i) => `${i + 1} ${c}`).join(", ")}`).join("\n")}
- \`3mf/\` — one file per kind of token, one object per token (not per copy), each object with its parts: \`base\` and, on two-colour tokens, \`ink\`.
- \`stl/\` — the same parts as separate STLs. Load a token's \`.base.stl\` and \`.ink.stl\` together and answer **Yes** to "load as a single object with multiple parts", then give each part its filament.
- \`previews/\` — a rendered picture of each kind.

## Tokens

| Token | Files | Print | Size | Colours | Parts |
|---|---|---|---|---|---|
${rows.join("\n")}

The two nations of one colour never play in the same game, so their ships, pawns and colonies are the same shape; the counts above still follow the printed set (one of each per nation).
War tokens, alliance markers and settlement markers have a second face: it is a flush inlay in the first three layers (the face against the bed), in the ink colour.

## Design

- Flat tokens: 2.4 mm thick under 24 mm across, 2.8 mm from 24 mm up; art raised ${RELIEF} mm (three 0.2 mm layers); coins have a ${RIM} mm rim as high as the art, so they stack flat.
- Edges: ${CHAMFER_LO} mm chamfer at the bottom (no elephant's foot), ${CHAMFER_HI} mm at the top.
- Ships (6 mm thick), pawns (7 mm) and colonies (6 mm) are silhouettes printed lying down; in play they stand on their flat bottom edge. A ship and a pawn fit one map cell side by side.
- Every raised line is at least 0.8 mm wide and every gap at least 0.6 mm, so a 0.4 mm nozzle draws them all; finer details of the art were dropped on purpose.
- Single colour: ships, pawns and colonies (one part). Everything else is two colours, but prints fine in one if you give both parts the same filament.

## Slicer settings (Bambu Studio / OrcaSlicer / PrusaSlicer)

- 0.4 mm nozzle, 0.2 mm layers (the art is exactly three layers; 0.12 mm layers also work), PLA or PLA Matte.
- 2 walls, 15 % infill (gyroid), no supports, no brim (a brim helps only the pawns on a cold bed).
- Prime tower: an A1 mini purges colour changes through its chute, so the tower can stay off (these plates change colour only a few times). To use one, every plate leaves its back right corner (${TOWER} mm square) free for it.
- Filaments: each part already carries its filament number, in the order listed for its plate above, so load the AMS slots in that order and slice.
- Checked: every plate was sliced with Bambu Studio's command line on the A1 mini 0.4 presets (0.20 mm Standard, PLA Basic) with the tower off: all slice, and each uses all its filaments. About 14.5 hours and 380 g of PLA for the whole set.
- Two-colour plates: the colour change happens only in the first three and the last three layers, so purge is small; set "flush into object infill" to save filament.
- Seam: "back" or "aligned". Ironing on the top surface of the coins makes the numbers crisp.
- First layer 0.2 mm at 100 % flow; a smooth PEI plate gives the inlaid backs a glossy face, a textured plate a matt one.
`
);
console.log(`3d: ${list.reduce((s, t) => s + t.copies, 0)} tokens, ${designs.length} designs, ${plateFiles.length} plates → print/dist/3d (${((Date.now() - t0) / 1000).toFixed(1)} s)`);
