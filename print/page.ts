/** A print page: the shared head (fonts, design system, icons, the paper grain, the game's sprites) and the scripts that finish it in Chrome. */
import { ICONS, shape } from "../packages/web/src/icons.ts";
import { ROOT, S } from "./model.ts";

/** The thin cream outline round a bare pictogram on the map, as the game's overview draws a bonus resource (24-unit icon box):
 *  the shape blurred and cut sharp again a little way out, so the outline is round at every point and corner. */
const HALO =
  '<filter id="halo" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur in="SourceAlpha" stdDeviation=".7"/><feComponentTransfer result="d"><feFuncA type="linear" slope="60" intercept="-1.36"/></feComponentTransfer><feFlood flood-color="#f7f1e1" flood-opacity=".9"/><feComposite in2="d" operator="in"/><feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge></filter>';

/** A settlement by its number, as the events call it: the tipi, wider and with no door, its number large in white inside (i-natives1…). */
const numbered = (n: number) =>
  `<symbol id="i-natives${n}" viewBox="0 0 24 24" overflow="visible"><path d="M12 2 .5 23h23Z" fill="currentColor"/><path d="M8.800 .2 12 2.600l3.200-2.400" stroke="currentColor" stroke-width="1.600" fill="none" stroke-linecap="round"/><text x="12" y="19.8" text-anchor="middle" fill="#fff" style="font: 900 15px var(--sans)">${n}</text></symbol>`;

const icons = () =>
  `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${Object.keys(ICONS)
    .map(k => `<symbol id="i-${k}" viewBox="0 0 24 24" overflow="visible">${shape(k)}</symbol>`)
    .join("")}${Array.from({ length: S.natives.maxSettlements }, (_, i) => numbered(i + 1)).join("")}${HALO}</defs></svg>`;

/** Runs in the page: the paper grain (one seeded noise picture for every piece), the components' own scripts, then text fitting. */
const FINISH = `
(() => {
  const rnd = (s => () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296)(7);
  const N = 512, c = document.createElement('canvas'); c.width = c.height = N;
  const g = c.getContext('2d'), im = g.createImageData(N, N);
  // two octaves of value noise, tileable, plus fine speckle: reads as laid paper, not as digital noise
  const lat = (n) => { const a = new Float32Array(n * n); for (let i = 0; i < a.length; i++) a[i] = rnd(); return a; };
  const L1 = lat(16), L2 = lat(64);
  const sm = (t) => t * t * (3 - 2 * t);
  const v = (L, n, x, y) => { const X = x / N * n, Y = y / N * n, i = Math.floor(X), j = Math.floor(Y), u = sm(X - i), w = sm(Y - j), a = L[(j % n) * n + i % n], b = L[(j % n) * n + (i + 1) % n], cc = L[((j + 1) % n) * n + i % n], d = L[((j + 1) % n) * n + (i + 1) % n]; return (a * (1 - u) + b * u) * (1 - w) + (cc * (1 - u) + d * u) * w; };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const k = 0.5 * v(L1, 16, x, y) + 0.3 * v(L2, 64, x, y) + 0.2 * rnd();
    const q = Math.round(238 + (k - 0.5) * 34), o = (y * N + x) * 4;
    im.data[o] = q; im.data[o + 1] = q - 2; im.data[o + 2] = q - 7; im.data[o + 3] = 255;
  }
  g.putImageData(im, 0, 0);
  document.documentElement.style.setProperty('--grain', 'url(' + c.toDataURL('image/jpeg', 0.9) + ')');
})();
window.report = { fit: [] };
// the game's drawings: an element with data-art="ART.ship('french', '#233e8b')" gets that SVG inside it
document.getElementById('art-defs').innerHTML = ART.DEFS;
for (const el of document.querySelectorAll('[data-art]')) el.innerHTML = new Function('ART', 'return ' + el.dataset.art)(ART);
// with data-centre, the drawing is moved to the middle of its box (the game draws some at the foot of theirs)
for (const el of document.querySelectorAll('svg[data-centre]')) {
  const b = el.getBBox(), v = el.viewBox.baseVal;
  el.setAttribute('viewBox', [b.x + b.width / 2 - v.width / 2, b.y + b.height / 2 - v.height / 2, v.width, v.height].join(' '));
}
window.ready = (async () => {
  await document.fonts.ready;
  for (const t of (window.tasks || [])) await t();
  await Promise.all([...document.images].map(i => i.complete ? 0 : new Promise(r => { i.onload = i.onerror = r; })));
  // Names that do not fit their plaque are set a little narrower and smaller.
  for (const box of document.querySelectorAll('[data-fitw]')) {
    const inner = box.firstElementChild, cs = getComputedStyle(box), room = box.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    let z = 1;
    while (inner.getBoundingClientRect().width > room + 0.5 && z > 0.6) { z -= 0.02; inner.style.zoom = z; }
  }
  // Text that does not fit its panel is made smaller, step by step; the build lists every piece that needed it.
  for (const box of document.querySelectorAll('[data-fit]')) {
    const inner = box.firstElementChild; if (!inner) continue;
    const cs = getComputedStyle(box), room = box.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
    let z = 1;
    while (inner.getBoundingClientRect().height > room + 0.5 && z > 0.55) { z -= 0.02; inner.style.zoom = z; }
    if (z < 1) { const id = box.closest('[data-id]')?.dataset.id; if (id && !window.report.fit.some(f => f[0] === id)) window.report.fit.push([id, +z.toFixed(2)]); }
  }
})();
`;

export function doc(opts: { lang: string; css: string; body: string; script?: string; title: string }) {
  return `<!doctype html><html lang="${opts.lang}"><head><meta charset="utf-8"><title>${opts.title}</title>
<link rel="stylesheet" href="file://${ROOT}/print/design.css">
<style>${opts.css}</style>
<script src="file://${ROOT}/print/dist/.build/art.js"></script>
<script>globalThis.EMBLEMS = ${JSON.stringify(`file://${ROOT}/packages/web/art/emblem`)}; window.tasks = [];</script>
${opts.script ? `<script>${opts.script}</script>` : ""}
</head><body>${icons()}<svg id="art-defs" width="0" height="0" style="position:absolute"></svg>${opts.body}<script>${FINISH}</script></body></html>`;
}
