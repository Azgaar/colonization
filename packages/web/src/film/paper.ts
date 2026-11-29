/* The film's paperwork, drawn on canvases that the desk shots lay on their tables: the royal charter, written line by line and sealed,
 * and the sea chart of the crossing, a portolan with its wind lines, coasts, roses and a route inked across it. */

import { clamp, ease, lerp } from './math.ts';

let seed = 1;
const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const canvas = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const ctx2 = (c: HTMLCanvasElement) => c.getContext('2d')!;

/** Aged parchment: warm, uneven, foxed and stained, darker and torn along its edges. */
function parchment(w: number, h: number, s: number, tint: [number, number, number] = [236, 220, 178]) {
  seed = s;
  const c = canvas(w, h), g = ctx2(c);
  // a deckled outline
  const edge = (n: number, len: number) => Array.from({ length: n + 1 }, (_, i) => [i / n * len, (Math.sin(i * 0.7) * 0.4 + rnd() - 0.5) * 10] as const);
  g.beginPath();
  for (const [x, d] of edge(80, w)) g.lineTo(x, 14 + d);
  for (const [y, d] of edge(80, h)) g.lineTo(w - 14 - d, y);
  for (const [x, d] of edge(80, w).reverse()) g.lineTo(x, h - 14 - d);
  for (const [y, d] of edge(80, h).reverse()) g.lineTo(14 + d, y);
  g.closePath(); g.save(); g.clip();
  const [r0, g0, b0] = tint;
  const base = g.createLinearGradient(0, 0, w, h);
  base.addColorStop(0, `rgb(${r0 + 4},${g0 + 4},${b0 + 6})`); base.addColorStop(0.5, `rgb(${r0},${g0},${b0})`); base.addColorStop(1, `rgb(${r0 - 16},${g0 - 22},${b0 - 34})`);
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  // mottling in several sizes
  for (let i = 0; i < 900; i++) {
    const x = rnd() * w, y = rnd() * h, r = 8 + rnd() ** 3 * 160, dark = rnd() < 0.55;
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, dark ? `rgba(120,80,30,${0.03 + rnd() * 0.05})` : `rgba(255,248,225,${0.04 + rnd() * 0.06})`); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // fibres
  g.lineWidth = 1;
  for (let i = 0; i < 2600; i++) {
    const x = rnd() * w, y = rnd() * h, a = rnd() * Math.PI, l = 4 + rnd() * 18;
    g.strokeStyle = rnd() < 0.5 ? `rgba(110,75,35,${0.05 + rnd() * 0.08})` : `rgba(255,250,235,${0.06 + rnd() * 0.08})`;
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l * 0.5 + rnd() * 3, y + Math.sin(a) * l * 0.5, x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
  }
  // foxing and a ring stain
  for (let i = 0; i < 60; i++) { const x = rnd() * w, y = rnd() * h, r = 1 + rnd() * 5; g.fillStyle = `rgba(130,70,20,${0.12 + rnd() * 0.2})`; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
  const rx = w * (0.15 + rnd() * 0.7), ry = h * (0.2 + rnd() * 0.6), rr = Math.min(w, h) * 0.09;
  g.strokeStyle = 'rgba(120,70,25,.10)'; g.lineWidth = 7; g.beginPath(); g.arc(rx, ry, rr, 0.3, 5.9); g.stroke();
  g.strokeStyle = 'rgba(120,70,25,.06)'; g.lineWidth = 16; g.beginPath(); g.arc(rx, ry, rr - 6, 0, 7); g.stroke();
  // folds
  for (const f of [0.34, 0.67]) {
    const gr = g.createLinearGradient(0, h * f - 18, 0, h * f + 18);
    gr.addColorStop(0, 'rgba(255,250,235,0)'); gr.addColorStop(0.45, 'rgba(255,250,235,.18)'); gr.addColorStop(0.5, 'rgba(90,55,20,.16)'); gr.addColorStop(1, 'rgba(90,55,20,0)');
    g.fillStyle = gr; g.fillRect(0, h * f - 18, w, 36);
  }
  // burnt, darker edges
  // Each gradient runs from one edge inwards and is clear beyond its depth, so it can cover the whole sheet.
  const edgeShade = (x0: number, y0: number, x1: number, y1: number) => {
    const gr = g.createLinearGradient(x0, y0, x1, y1);
    gr.addColorStop(0, 'rgba(70,35,8,.55)'); gr.addColorStop(0.25, 'rgba(110,60,15,.22)'); gr.addColorStop(1, 'rgba(110,60,15,0)');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  };
  const d = Math.min(w, h) * 0.12;
  edgeShade(0, 0, d, 0); edgeShade(w, 0, w - d, 0); edgeShade(0, 0, 0, d); edgeShade(0, h, 0, h - d);
  g.restore();
  // the torn rim, a darker line
  g.strokeStyle = 'rgba(80,45,15,.5)'; g.lineWidth = 2.5; g.stroke();
  return c;
}

/* ---------- the royal charter ---------- */
/** The King's sign: cubic curves (start, two controls, end), relative to the start of the sign and its line. */
const FLOURISH: number[][] = [
  [200, 10, 230, -70, 280, -60, 270, 10], [270, 10, 262, 70, 330, -40, 360, -10], [360, -10, 390, 20, 410, -30, 440, 0],
  [440, 0, 470, 30, 520, -20, 560, 4], [560, 4, 610, 40, 300, 60, 180, 36],
];
/** Curves as a fine line of points, with the way to find the point at a length along it. */
function sampled(curves: number[][]) {
  const pts: [number, number][] = [], acc: number[] = [];
  for (const [x0, y0, x1, y1, x2, y2, x3, y3] of curves) for (let j = pts.length ? 1 : 0; j <= 40; j++) {
    const u = j / 40, v = 1 - u;
    pts.push([v * v * v * x0 + 3 * v * v * u * x1 + 3 * v * u * u * x2 + u * u * u * x3, v * v * v * y0 + 3 * v * v * u * y1 + 3 * v * u * u * y2 + u * u * u * y3]);
  }
  pts.forEach((p, i) => acc.push(i ? acc[i - 1] + Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) : 0));
  const len = acc[acc.length - 1];
  const at = (d: number) => {
    let i = 0; while (i < pts.length - 2 && acc[i + 1] < d) i++;
    const f = clamp((d - acc[i]) / Math.max(acc[i + 1] - acc[i], 1e-6));
    return { i, x: lerp(pts[i][0], pts[i + 1][0], f), y: lerp(pts[i][1], pts[i + 1][1], f) };
  };
  return { pts, len, at };
}
const LATIN = 'Nos, Dei gratia Rex, universis et singulis ad quos praesentes litterae pervenerint, salutem. Sciatis quod nos, de gratia nostra speciali ac ex certa scientia et mero motu nostris, concessimus et per praesentes concedimus dilecto nobis capitaneo, haeredibus et assignatis suis, plenam potestatem navigandi trans Oceanum, terras novas inveniendi, colonias condendi, regendi et defendendi, salva semper nobis et successoribus nostris quinta parte omnis auri et argenti ibidem inventi. In cuius rei testimonium has litteras nostras fieri fecimus patentes. Teste meipso, anno Domini millesimo sexcentesimo vicesimo.';

/** A sheet drawn for moment k of its shot; draw says whether the picture changed, so that an unchanged one need not be sent again. */
export interface Charter { canvas: HTMLCanvasElement; draw(k: number, t: number): boolean }
/** The charter at moment k of its shot (0..1): written already, it unrolls, the King signs it, and it is sealed. */
export function charter(title: string, color: string, emblem: HTMLImageElement | null): Charter {
  const W = 1200, H = 1580, c = canvas(W, H), g = ctx2(c), paper = parchment(W, H, 41);
  let drawn = '', flourish: ({ y: number } & ReturnType<typeof sampled>) | null = null;
  // Lay out the text once.
  const font = '600 41px "Cormorant Garamond", serif', lines: string[] = [], left = 140, right = W - 120, top = 480, lh = 60;
  g.font = `italic ${font}`;
  { const words = LATIN.split(' '); let line = ''; let first = true;
    for (const w of words) { const test = line ? `${line} ${w}` : w, max = first ? right - left - 120 : right - left; if (g.measureText(test).width > max && line) { lines.push(line); line = w; first = false; } else line = test; }
    if (line) lines.push(line); }
  const sealColor = shade(color, 1.55);
  /** The crown over the title. */
  const crown = (g: CanvasRenderingContext2D, x: number, y: number, s: number) => {
    g.save(); g.translate(x, y); g.scale(s, s);
    const gold = g.createLinearGradient(0, -60, 0, 20); gold.addColorStop(0, '#f6d77a'); gold.addColorStop(0.5, '#c8902c'); gold.addColorStop(1, '#7a4e12');
    g.fillStyle = gold; g.strokeStyle = '#4a2c08'; g.lineWidth = 2.5;
    g.beginPath(); g.moveTo(-70, 10); g.lineTo(-78, -40); g.lineTo(-44, -14); g.lineTo(-24, -58); g.lineTo(0, -20); g.lineTo(24, -58); g.lineTo(44, -14); g.lineTo(78, -40); g.lineTo(70, 10); g.closePath(); g.fill(); g.stroke();
    g.fillRect(-72, 8, 144, 18); g.strokeRect(-72, 8, 144, 18);
    for (const [px, py, r, col] of [[-78, -44, 7, '#c8902c'], [-24, -62, 7, '#c8902c'], [24, -62, 7, '#c8902c'], [78, -44, 7, '#c8902c'], [0, -26, 9, '#9a1a1a'], [-40, 17, 5, '#1f4fa0'], [0, 17, 6, '#9a1a1a'], [40, 17, 5, '#1f6a3a']] as const) { g.fillStyle = col; g.beginPath(); g.arc(px, py, r, 0, 7); g.fill(); g.stroke(); }
    g.restore();
  };
  const rule = (g: CanvasRenderingContext2D, y: number, w: number) => {
    g.strokeStyle = 'rgba(110,30,20,.8)'; g.lineWidth = 2.2;
    g.beginPath(); g.moveTo(W / 2 - w, y); g.bezierCurveTo(W / 2 - w * 0.5, y - 14, W / 2 - 30, y + 14, W / 2, y); g.bezierCurveTo(W / 2 + 30, y - 14, W / 2 + w * 0.5, y + 14, W / 2 + w, y); g.stroke();
    g.fillStyle = 'rgba(110,30,20,.9)'; g.beginPath(); g.moveTo(W / 2, y - 9); g.lineTo(W / 2 + 9, y); g.lineTo(W / 2, y + 9); g.lineTo(W / 2 - 9, y); g.fill();
  };
  /** The quill, its nib at (x, y). */
  const quill = (x: number, y: number, wob: number) => {
    g.save(); g.translate(x, y); g.rotate(-0.62 + wob * 0.04); g.scale(1.35, 1.35);
    g.shadowColor = 'rgba(20,8,0,.45)'; g.shadowBlur = 26; g.shadowOffsetX = 70; g.shadowOffsetY = 60;
    const vane = g.createLinearGradient(-40, -420, 40, -420); vane.addColorStop(0, '#d9d2c2'); vane.addColorStop(0.5, '#fbf8f0'); vane.addColorStop(1, '#bdb4a2');
    g.fillStyle = vane;
    g.beginPath(); g.moveTo(0, -60); g.bezierCurveTo(-60, -180, -70, -380, -14, -600); g.bezierCurveTo(10, -470, 40, -300, 30, -150); g.bezierCurveTo(26, -110, 12, -80, 0, -60); g.fill();
    g.shadowColor = 'transparent';
    g.strokeStyle = 'rgba(150,140,120,.55)'; g.lineWidth = 1.2;
    for (let i = 0; i < 46; i++) { const k = i / 46, yy = -80 - k * 500; g.beginPath(); g.moveTo(-1 + k * -10, yy); g.quadraticCurveTo(-30 - k * 10, yy - 20, -48 + k * 30 - Math.sin(k * 3) * 8, yy - 34 - k * 10); g.stroke(); g.beginPath(); g.moveTo(1 + k * -10, yy); g.quadraticCurveTo(18, yy - 16, 26 - k * 14, yy - 30); g.stroke(); }
    g.strokeStyle = '#a89a80'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, -20); g.quadraticCurveTo(-4, -300, -14, -600); g.stroke();
    g.fillStyle = '#e9dfc8'; g.beginPath(); g.moveTo(-4, -70); g.lineTo(4, -70); g.lineTo(1.5, 0); g.lineTo(-1.5, 0); g.fill();
    g.fillStyle = '#20140a'; g.beginPath(); g.moveTo(-3, -22); g.lineTo(3, -22); g.lineTo(0.5, 0); g.lineTo(-0.5, 0); g.fill();
    g.restore();
  };
  /** The wax seal, its ribbons, the nation's arms pressed into it. */
  const seal = (x: number, y: number, k: number) => {
    if (k <= 0) return;
    const s = 1 + (1 - ease(k)) * 0.5, a = clamp(k * 3);
    g.save(); g.globalAlpha = a; g.translate(x, y); g.rotate(-0.12);
    // ribbons
    g.fillStyle = sealColor; g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 2;
    for (const dir of [-1, 1]) { g.beginPath(); g.moveTo(dir * 14, 20); g.lineTo(dir * 70, 210); g.lineTo(dir * 40, 190); g.lineTo(dir * 28, 230); g.lineTo(dir * -10, 30); g.closePath(); g.fill(); g.stroke(); }
    g.scale(s, s);
    g.shadowColor = 'rgba(30,5,0,.55)'; g.shadowBlur = 24 * s; g.shadowOffsetX = 18 * s; g.shadowOffsetY = 20 * s;
    // the blob of wax, irregular
    g.beginPath();
    for (let i = 0; i <= 40; i++) { const an = (i / 40) * Math.PI * 2, r = 96 + Math.sin(an * 5 + 1) * 5 + Math.sin(an * 11) * 3; g.lineTo(Math.cos(an) * r, Math.sin(an) * r); }
    const wax = g.createRadialGradient(-30, -34, 10, 0, 0, 110); wax.addColorStop(0, shade(sealColor, 1.35)); wax.addColorStop(0.6, sealColor); wax.addColorStop(1, shade(sealColor, 0.55));
    g.fillStyle = wax; g.fill();
    g.shadowColor = 'transparent';
    // the gloss of the wax
    const gl = g.createRadialGradient(-38, -44, 2, -30, -36, 60); gl.addColorStop(0, 'rgba(255,255,255,.55)'); gl.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gl; g.fill();
    // the pressed rim and the arms, embossed
    g.strokeStyle = shade(sealColor, 0.5); g.lineWidth = 5; g.beginPath(); g.arc(0, 0, 70, 0, 7); g.stroke();
    g.strokeStyle = shade(sealColor, 1.5); g.lineWidth = 2; g.beginPath(); g.arc(1.5, 1.5, 73, 0, 7); g.stroke();
    for (let i = 0; i < 28; i++) { const an = (i / 28) * Math.PI * 2; g.fillStyle = shade(sealColor, 0.6); g.beginPath(); g.arc(Math.cos(an) * 82, Math.sin(an) * 82, 2.6, 0, 7); g.fill(); }
    if (emblem) {
      const e = embossed(emblem, 104, sealColor);
      g.drawImage(e, -52, -52, 104, 104);
    }
    g.restore();
  };
  // The charter is written already: its heading, its great initial and its text are painted on the parchment once.
  {
    const p = ctx2(paper);
    crown(p, W / 2, 205, 1.05);
    p.font = '700 84px "Cormorant SC", serif'; p.textAlign = 'center'; p.textBaseline = 'alphabetic';
    const tg = p.createLinearGradient(0, 260, 0, 350); tg.addColorStop(0, '#7a1a12'); tg.addColorStop(1, '#3e0c08');
    p.fillStyle = tg; p.fillText(title, W / 2, 340, W - 220);
    rule(p, 385, 300);
    // the great initial, red and gold
    p.fillStyle = '#8a1a12'; p.fillRect(left - 4, top - 44, 108, 108);
    p.strokeStyle = '#c8902c'; p.lineWidth = 4; p.strokeRect(left + 2, top - 38, 96, 96);
    p.font = '700 96px "Cormorant SC", serif'; p.fillStyle = '#f3d27a'; p.textAlign = 'center'; p.fillText(lines[0][0], left + 50, top + 46);
    // the text, the first line after the initial
    p.font = `italic ${font}`; p.textAlign = 'left'; p.fillStyle = 'rgba(40,20,8,.92)';
    lines.forEach((l, i) => p.fillText(i ? l : l.slice(1), i ? left : left + 120, top + i * lh));
  }
  return {
    canvas: c,
    draw(k, t) {
      // Only the unrolling, the quill, the sign and the seal move: between them the sheet stays as it was.
      const moving = k < 0.25 || (k > 0.35 && k < 0.76);
      const key = moving ? `${k.toFixed(4)}:${(t * 22).toFixed(1)}` : `${Math.min(k, 0.25) > 0.24}:${k > 0.76}`;
      if (key === drawn) return false;
      drawn = key;
      g.clearRect(0, 0, W, H);
      g.drawImage(paper, 0, 0);
      const unroll = ease(k / 0.24);
      let nib: [number, number] | null = null;
      // the King's sign, a flourish: the ink and the nib follow the same line, measured along its length
      const sign = clamp((k - 0.44) / 0.18), sy = top + lines.length * lh + 70;
      if (!flourish || flourish.y !== sy) flourish = { y: sy, ...sampled(FLOURISH.map(([x0, y0, x1, y1, x2, y2, x3, y3]) => [x0 + 470, sy + y0, x1 + 470, sy + y1, x2 + 470, sy + y2, x3 + 470, sy + y3])) };
      const F = flourish, start = F.pts[0], last = F.pts[F.pts.length - 1];
      if (sign > 0) {
        const at = F.at(sign * F.len);
        g.save(); g.strokeStyle = '#25120a'; g.lineWidth = 4; g.lineCap = 'round'; g.lineJoin = 'round';
        g.beginPath(); g.moveTo(start[0], start[1]);
        for (let i = 1; i <= at.i; i++) g.lineTo(F.pts[i][0], F.pts[i][1]);
        g.lineTo(at.x, at.y); g.stroke(); g.restore();
        if (sign < 1) nib = [at.x, at.y];
      }
      // the quill comes down to where the sign begins, and lifts away from where it ends
      if (sign <= 0 && k > 0.36) { const a = ease((k - 0.36) / 0.08); nib = [lerp(start[0] + 580, start[0], a), lerp(start[1] - 260, start[1], a)]; }
      if (sign >= 1 && k < 0.7) { const a = ease((k - 0.62) / 0.08); nib = [lerp(last[0], last[0] + 650, a), lerp(last[1], last[1] - 300, a)]; }
      seal(330, sy + 40, clamp((k - 0.68) / 0.07));
      if (nib) quill(nib[0], nib[1], sign > 0 && sign < 1 ? Math.sin(t * 22) : 0);
      // Not yet unrolled: the paper below the roll is still wound.
      if (unroll < 1) { const cut = 40 + unroll * (H - 40); g.clearRect(0, cut, W, H - cut); }
      return true;
    },
  };
}
/** A colour lighter or darker. */
function shade(hex: string, f: number) {
  const m3 = /rgb\((\d+),(\d+),(\d+)\)/.exec(hex), n = parseInt(hex.replace('#', '').slice(0, 6), 16);
  const [r, g, b] = m3 ? [Number(m3[1]), Number(m3[2]), Number(m3[3])] : [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  const m = (v: number) => Math.round(Math.max(0, Math.min(255, f > 1 ? v + (255 - v) * (f - 1) * 0.6 : v * f)));
  return `rgb(${m(r)},${m(g)},${m(b)})`;
}
/** The arms pressed into wax: a dark lower edge, a light upper one, the face in the wax's colour. */
function embossed(img: HTMLImageElement, s: number, color: string) {
  const c = canvas(s * 2, s * 2), g = ctx2(c), m = canvas(s * 2, s * 2), mg = ctx2(m);
  mg.drawImage(img, 0, 0, s * 2, s * 2);
  const tint = (col: string) => { const t = canvas(s * 2, s * 2), tg = ctx2(t); tg.drawImage(m, 0, 0); tg.globalCompositeOperation = 'source-in'; tg.fillStyle = col; tg.fillRect(0, 0, s * 2, s * 2); return t; };
  g.drawImage(tint(shade(color, 0.45)), 4, 4); g.drawImage(tint(shade(color, 1.6)), -3, -3); g.drawImage(tint(shade(color, 0.95)), 0, 0);
  return c;
}

/* ---------- the sea chart ---------- */
/** Each nation's crossing on the chart (Hondius, "America noviter delineata", c. 1613; 2048 x 1300): from Iberian ports or down from
 * the Channel, past the islands, to where its colonies will be: the St Lawrence, the Hudson, the Chesapeake, or the Antilles. */
const FROM_SOUTH: [number, number][] = [[1888, 262], [1770, 335], [1712, 520], [1650, 735], [1380, 880]];
const FROM_NORTH: [number, number][] = [[1600, 120], [1555, 250], [1480, 470], [1310, 640]];
const TO: Record<string, [number, number][]> = {
  french: [[1050, 620], [820, 560], [640, 500], [520, 468]],
  english: [[1000, 820], [760, 800], [575, 778]], scottish: [[1000, 820], [760, 800], [575, 778]],
  dutch: [[1000, 720], [700, 660], [520, 612]], swedish: [[1000, 760], [720, 730], [545, 700]],
  spanish: [[1100, 980], [920, 1080], [780, 1150]], portuguese: [[1100, 980], [920, 1080], [780, 1150]],
  danish: [[1100, 960], [880, 1060], [720, 1135]], curonian: [[1150, 1050], [980, 1200], [885, 1262]], russian: [[1050, 560], [860, 480], [745, 445]],
};
export interface Chart { canvas: HTMLCanvasElement; draw(k: number, t: number): boolean; at(k: number): [number, number] }
/** The chart of the crossing: an engraved map of the Atlantic printed on aged paper, the nation's route inked across it to moment k;
 * `at(k)` is where the route's head is, as a fraction of the sheet. */
export function chart(map: HTMLImageElement | null, nation: string, color: string): Chart {
  const W = 2048, H = 1300, c = canvas(W, H), g = ctx2(c), base = parchment(W, H, 99, [234, 218, 176]), b = ctx2(base);
  let drawn = '';
  if (map) {
    // The print sits on the paper: the engraving is stored as plain ink on white, so here its ink turns a printer's sepia
    // and only that darkens the sheet; its margin is a little inside the torn edge.
    const ink = canvas(W, H), ig = ctx2(ink);
    ig.imageSmoothingQuality = 'high';
    ig.drawImage(map, 30, 26, W - 60, H - 52);
    ig.globalCompositeOperation = 'lighten'; ig.fillStyle = '#3c2612'; ig.fillRect(0, 0, W, H);
    b.save(); b.globalCompositeOperation = 'multiply'; b.globalAlpha = 0.9;
    b.drawImage(ink, 0, 0);
    b.restore();
    b.save(); b.globalCompositeOperation = 'multiply';
    const v = b.createRadialGradient(W / 2, H / 2, H * 0.4, W / 2, H / 2, W * 0.62); v.addColorStop(0, 'rgba(255,255,255,1)'); v.addColorStop(1, 'rgba(170,130,80,1)');
    b.fillStyle = v; b.fillRect(0, 0, W, H); b.restore();
  }
  const south = ['spanish', 'portuguese'].includes(nation), path = [...(south ? FROM_SOUTH : FROM_NORTH), ...(TO[nation] ?? TO.english)];
  const route: [number, number][] = [];
  for (let i = 0; i < path.length - 1; i++) for (let j = 0; j < 24; j++) {
    const k = j / 24, p0 = path[Math.max(0, i - 1)], p1 = path[i], p2 = path[i + 1], p3 = path[Math.min(path.length - 1, i + 2)];
    const cr = (a: number, b2: number, c2: number, d: number) => 0.5 * (2 * b2 + (-a + c2) * k + (2 * a - 5 * b2 + 4 * c2 - d) * k * k + (-a + 3 * b2 - 3 * c2 + d) * k * k * k);
    route.push([cr(p0[0], p1[0], p2[0], p3[0]), cr(p0[1], p1[1], p2[1], p3[1])]);
  }
  route.push(path[path.length - 1]);
  // The token waits in port while the shot fades in, sails, and is at anchor in time to be seen arriving.
  const sail = (k: number) => clamp((k - 0.14) / 0.68);
  const head = (k: number) => { const f = ease(sail(k)) * (route.length - 1), i = Math.min(route.length - 2, Math.floor(f)), r = f - i; return [lerp(route[i][0], route[i + 1][0], r), lerp(route[i][1], route[i + 1][1], r), i] as const; };
  return {
    canvas: c,
    at: (k) => { const [x, y] = head(k); return [x / W, y / H]; },
    draw(k) {
      // in port and at anchor, with the flag planted, nothing moves
      const [hx, hy, n] = head(k), key = `${hx.toFixed(1)}:${hy.toFixed(1)}:${ease((sail(k) - 0.97) / 0.03).toFixed(3)}`;
      if (key === drawn) return false;
      drawn = key;
      g.drawImage(base, 0, 0);
      // the route in red ink, its dashes drawn by a pen
      g.save(); g.strokeStyle = 'rgba(140,22,12,.88)'; g.lineWidth = 5.5; g.lineCap = 'round'; g.setLineDash([16, 12]);
      g.beginPath(); for (let i = 0; i <= n; i++) (i ? g.lineTo(route[i][0], route[i][1]) : g.moveTo(route[i][0], route[i][1])); g.lineTo(hx, hy); g.stroke();
      g.restore();
      // the port of departure: a ring with an anchor in it
      const [sx, sy] = route[0], [ex, ey] = route[route.length - 1];
      g.save(); g.strokeStyle = 'rgba(140,22,12,.9)'; g.fillStyle = 'rgba(140,22,12,.9)'; g.lineWidth = 3.5; g.lineCap = 'round';
      g.beginPath(); g.arc(sx, sy, 24, 0, 7); g.stroke();
      g.beginPath(); g.moveTo(sx, sy - 13); g.lineTo(sx, sy + 12); g.moveTo(sx - 7, sy - 7); g.lineTo(sx + 7, sy - 7); g.stroke();
      g.beginPath(); g.arc(sx, sy + 3, 10, 0.25, Math.PI - 0.25); g.stroke();
      g.beginPath(); g.arc(sx, sy - 15, 3, 0, 7); g.fill();
      // the landfall to come: a dashed ring, and once the ship is there, a flag in the nation's colour
      g.lineWidth = 3.5; g.setLineDash([9, 7]); g.beginPath(); g.arc(ex, ey, 30, 0, 7); g.stroke(); g.setLineDash([]);
      g.restore();
      // the ship on the chart, a lead token, its flag in the player's colour
      g.save(); g.translate(hx, hy); g.shadowColor = 'rgba(20,8,0,.55)'; g.shadowBlur = 18; g.shadowOffsetX = 14; g.shadowOffsetY = 16;
      const tk = g.createRadialGradient(-8, -8, 2, 0, 0, 34); tk.addColorStop(0, '#d8b46a'); tk.addColorStop(0.6, '#a07a32'); tk.addColorStop(1, '#5a3e12');
      g.fillStyle = tk; g.beginPath(); g.arc(0, 0, 32, 0, 7); g.fill(); g.shadowColor = 'transparent';
      g.strokeStyle = '#3a2408'; g.lineWidth = 2.5; g.beginPath(); g.arc(0, 0, 26, 0, 7); g.stroke();
      g.fillStyle = '#3a2408'; g.beginPath(); g.moveTo(-18, 6); g.lineTo(18, 6); g.lineTo(12, 14); g.lineTo(-13, 14); g.fill(); g.fillRect(-1.5, -20, 3, 26);
      g.beginPath(); g.moveTo(-12, -16); g.quadraticCurveTo(-4, -6, -12, 3); g.lineTo(10, 3); g.quadraticCurveTo(14, -6, 10, -16); g.fill();
      g.fillStyle = color; g.fillRect(1, -27, 12, 7);
      g.restore();
      // on arrival, the nation's flag planted on the far shore, beside the ship
      const plant = ease((sail(k) - 0.97) / 0.03);
      if (plant > 0) {
        const fx = ex + 44, fy = ey + 8, hgt = 70 * plant;
        g.save(); g.globalAlpha = plant; g.shadowColor = 'rgba(20,8,0,.5)'; g.shadowBlur = 8; g.shadowOffsetX = 6; g.shadowOffsetY = 6;
        g.strokeStyle = '#2a1608'; g.lineWidth = 3.5; g.beginPath(); g.moveTo(fx, fy); g.lineTo(fx, fy - hgt); g.stroke();
        g.fillStyle = color; g.beginPath(); g.moveTo(fx, fy - hgt); g.quadraticCurveTo(fx + 20, fy - hgt + 4, fx + 40, fy - hgt + 2); g.lineTo(fx + 40, fy - hgt + 24); g.quadraticCurveTo(fx + 20, fy - hgt + 26, fx, fy - hgt + 22); g.fill();
        g.restore();
      }
      return true;
    },
  };
}
