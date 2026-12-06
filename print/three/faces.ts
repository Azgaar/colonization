/** Faces for the 3D tokens: pictures and numbers laid out on a face, drawn in Chrome, traced to outlines for OpenSCAD. */
import { readFileSync, writeFileSync } from "node:fs";
import { Chrome } from "../chrome.ts";
import { ROOT } from "../model.ts";
import { trace } from "./trace.ts";

export const PPM = 40; // pixels a millimetre when the faces are drawn
export type Item = { svg?: string; text?: string; h: number; maxW?: number; solid?: boolean };
export type Row = { cx?: number; cy: number; gap: number; items: Item[] };
export type Face = { w: number; h: number; rows: Row[] };
export const emblem = (id: string) => readFileSync(`${ROOT}/packages/web/art/emblem/${id}.svg`, "utf8");
/** OpenSCAD 2D operations that make art printable: bolder by `bold`, then everything narrower than 2 × open dropped and every gap under 2 × close closed. */
export const fix = (f: { bold: number; open: number; close: number }) =>
  `offset(r=-${f.close}) offset(delta=${f.close}) offset(r=${f.open}) offset(delta=-${f.open}) offset(delta=${f.bold})`;

/** Draws every face in Chrome and brings back its mask; the font is embedded so the numbers are lining figures. */
export async function draw(faces: Face[], work: string): Promise<Uint8Array[]> {
  const font = readFileSync(`${ROOT}/print/fonts/AlegreyaSans-800-latin.woff2`).toString("base64");
  const page = `${work}/raster.html`;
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
    let x = W / 2 + (row.cx || 0) * ppm - total / 2;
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
export function polygon(f: Face, mask: Uint8Array) {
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
