/**
 * Imposition: every component on A4 sheets with crop marks, printed at home; backs on the next sheet, mirrored for
 * double-sided printing (flip on the long edge). Boards larger than a sheet are cut into parts that butt together.
 * Pieces are written in trim coordinates (millimetres from the trim's top left); anything with class `bleed` reaches into the bleed.
 */
export interface Piece {
  id: string;
  front: string;
  back?: string;
  copies?: number;
  /** The component it comes from, when it shares a print file with others (named in the sheet's foot). */
  from?: { en: string; ru: string };
}
export interface Component {
  /** File name: ordered, e.g. "07-agents". */
  id: string;
  title: { en: string; ru: string };
  /** Trim size, mm. */
  w: number;
  h: number;
  round?: boolean;
  /** Corner radius of the die cut, mm (for the print shop's notes and the home cut guide). */
  radius?: number;
  pieces: Piece[];
  /** Stock and finish, for the notes. */
  stock: { en: string; ru: string };
  /** Gap between pieces on the sheet (each piece keeps half of it as bleed). */
  gap?: number;
  /** Too big for one sheet: printed in parts. */
  split?: boolean;
  /** Script run in the page before printing (e.g. painting the map tiles). */
  script?: string;
  /** Punch marks on every sheet, front and back alike (mm from the sheet's top left): where a gluing rig's pins go through. */
  punch?: readonly (readonly [number, number])[];
}
export const BLEED = 3;
export const A4 = [210, 297] as const;
/** The least white edge a home printer leaves, and room for the crop marks. */
const MARGIN = 6;

/** The print files: components cut alike (size, shape, gap, stock, backs) share one, their pieces running on from one to the next
 *  without starting a new sheet, so no sheet is left part empty between them. Boards in parts, painted pages and punched sheets
 *  keep their own. */
export function printFiles(all: Component[]): { file: Component; parts: Component[] }[] {
  const groups = new Map<string, Component[]>();
  for (const c of all) {
    const key = c.split || c.script || c.punch ? c.id : JSON.stringify([c.w, c.h, !!c.round, c.radius ?? 0, c.gap ?? 2, c.stock.en, hasBacks(c)]);
    groups.set(key, [...(groups.get(key) ?? []), c]);
  }
  return [...groups.values()].map(parts => {
    const [c] = parts as [Component, ...Component[]];
    if (parts.length === 1) return { file: c, parts };
    const size = c.round ? `${c.w}mm` : `${c.w}x${c.h}`;
    return {
      parts,
      file: {
        ...c,
        id: `${c.id.split("-")[0]}-${c.round ? "tokens" : "cards"}-${size}`,
        title: { en: parts.map(p => p.title.en).join(", "), ru: parts.map(p => p.title.ru).join(", ") },
        pieces: parts.flatMap(p => p.pieces.map(x => ({ ...x, from: p.title })))
      }
    };
  });
}

const f = (n: number) => `${+n.toFixed(3)}mm`;
const expand = (c: Component) => c.pieces.flatMap(p => Array.from({ length: p.copies ?? 1 }, () => p));
export const total = (c: Component) => c.pieces.reduce((n, p) => n + (p.copies ?? 1), 0);
const hasBacks = (c: Component) => c.pieces.some(p => p.back);

/** A piece in its box of trim plus `b` of bleed. */
export const piece = (c: Component, html: string, id: string, b = BLEED) =>
  `<div class="pc${c.round ? " round" : ""}" data-id="${id}" style="width:${f(c.w + 2 * b)};height:${f(c.h + 2 * b)};--b:${f(b)}"><div class="trim" style="width:${f(c.w)};height:${f(c.h)}">${html}</div></div>`;

export interface Grid {
  pw: number;
  ph: number;
  cols: number;
  rows: number;
  x0: number;
  y0: number;
}
/** Where the pieces lie on a sheet: as many as fit, the block centred; portrait only when the backs are printed. */
export function grid(c: Pick<Component, "w" | "h" | "gap">, portraitOnly: boolean): Grid {
  const g = c.gap ?? 2,
    [a, b] = A4;
  const fit = (pw: number, ph: number) => {
    const cols = Math.floor((pw - 2 * MARGIN + g) / (c.w + g)),
      rows = Math.floor((ph - 2 * MARGIN + g) / (c.h + g));
    return { pw, ph, cols, rows, x0: (pw - cols * c.w - (cols - 1) * g) / 2, y0: (ph - rows * c.h - (rows - 1) * g) / 2 };
  };
  const p = fit(a, b),
    l = fit(b, a);
  return portraitOnly || p.cols * p.rows >= l.cols * l.rows ? p : l;
}

/** Crop marks in the margins: short lines on every cut, outside the pieces, as long as the margin allows. */
function marks(xs: number[], ys: number[], box: [number, number, number, number], pw: number, ph: number) {
  const [l, t, r, b] = box,
    o = 1,
    len = Math.max(1.5, Math.min(5, l - o - 1, t - o - 1, pw - r - o - 1, ph - b - o - 1)),
    out: string[] = [];
  for (const x of xs) out.push(`M${x} ${t - o}v${-len}M${x} ${b + o}v${len}`);
  for (const y of ys) out.push(`M${l - o} ${y}h${-len}M${r + o} ${y}h${len}`);
  return out.join("");
}
/** A punch mark: a small ring with a cross through it, its centre where the needle goes; small enough to clear the crop marks. */
const punchMark = ([x, y]: readonly [number, number]) => `<circle cx="${x}" cy="${y}" r=".7"/><path d="M${x - 1} ${y}h2M${x} ${y - 1}v2"/>`;
const svgPage = (pw: number, ph: number, d: string, punch: Component["punch"] = []) =>
  `<svg class="marks" viewBox="0 0 ${pw} ${ph}" style="width:${f(pw)};height:${f(ph)}"><path d="${d}" stroke="#000" stroke-width=".18" fill="none"/><g stroke="#000" stroke-width=".12" fill="none">${punch.map(punchMark).join("")}</g></svg>`;

/** The home document: sheets of pieces with crop marks, each sheet of fronts followed by its backs. */
export function home(c: Component, l: "en" | "ru") {
  if (c.split) return homeSplit(c, l);
  const backs = hasBacks(c),
    G = grid(c, backs),
    g = c.gap ?? 2,
    hb = Math.min(BLEED, g / 2),
    per = G.cols * G.rows,
    all = expand(c),
    pages: string[] = [];
  if (!per) throw new Error(`${c.id}: does not fit on A4`);
  const pos = (i: number, mirror: boolean) => {
    const r = Math.floor(i / G.cols),
      k = i % G.cols,
      col = mirror ? G.cols - 1 - k : k;
    return [G.x0 + col * (c.w + g), G.y0 + r * (c.h + g)] as const;
  };
  for (let s = 0; s * per < all.length; s++) {
    const items = all.slice(s * per, (s + 1) * per),
      rows = Math.ceil(items.length / G.cols);
    const xs = [...Array(G.cols).keys()].flatMap(k => [G.x0 + k * (c.w + g), G.x0 + k * (c.w + g) + c.w]),
      ys = [...Array(rows).keys()].flatMap(r => [G.y0 + r * (c.h + g), G.y0 + r * (c.h + g) + c.h]);
    const box: [number, number, number, number] = [G.x0, G.y0, G.pw - G.x0, G.y0 + rows * (c.h + g) - g];
    const sheet = (side: "front" | "back") =>
      `<section class="page sheet" style="width:${f(G.pw)};height:${f(G.ph)}">${items
        .map((p, i) => {
          const [x, y] = pos(i, side === "back"),
            html = side === "front" ? p.front : (p.back ?? "");
          return `<div class="slot" style="left:${f(x - hb)};top:${f(y - hb)};width:${f(c.w + 2 * hb)};height:${f(c.h + 2 * hb)}"><div style="position:absolute;left:${f(hb - BLEED)};top:${f(hb - BLEED)}">${piece(c, html, side === "front" ? p.id : `${p.id}-back`)}</div>${c.round ? `<div class="cutline round" style="left:${f(hb)};top:${f(hb)};width:${f(c.w)};height:${f(c.h)}"></div>` : ""}</div>`;
        })
        .join("")}${c.round ? "" : svgPage(G.pw, G.ph, side === "back" ? marks(xs.map(x => G.pw - x), ys, [G.pw - box[2], box[1], G.pw - box[0], box[3]], G.pw, G.ph) : marks(xs, ys, box, G.pw, G.ph), c.punch)}<div class="foot" style="top:${f(G.ph - 6)}">${[...new Set(items.map(p => (p.from ?? c.title)[l]))].join(", ")} · ${side === "front" ? (l === "ru" ? "лицо" : "front") : l === "ru" ? "оборот" : "back"} · ${s + 1}/${Math.ceil(all.length / per)}</div></section>`;
    pages.push(sheet("front"));
    if (backs) pages.push(sheet("back"));
  }
  return { css: `@page { size: ${f(G.pw)} ${f(G.ph)}; margin: 0 }`, body: pages.join(""), sheets: pages.length };
}

/** A board too big for one sheet: cut into equal parts that butt together, each with a little of its neighbours beyond its cut lines. */
function homeSplit(c: Component, l: "en" | "ru") {
  const [a, b] = A4,
    hb = 2;
  const plan = (pw: number, ph: number) => {
    const nx = Math.ceil(c.w / (pw - 2 * MARGIN - 2 * hb)),
      ny = Math.ceil(c.h / (ph - 2 * MARGIN - 2 * hb));
    return { pw, ph, nx, ny };
  };
  const p = plan(a, b),
    q = plan(b, a),
    P = p.nx * p.ny <= q.nx * q.ny ? p : q;
  const cw = c.w / P.nx,
    ch = c.h / P.ny,
    pages: string[] = [];
  for (const front of c.pieces)
  for (let j = 0; j < P.ny; j++)
    for (let i = 0; i < P.nx; i++) {
      const x0 = (P.pw - cw) / 2,
        y0 = (P.ph - ch) / 2;
      const d = marks([x0, x0 + cw], [y0, y0 + ch], [x0, y0, x0 + cw, y0 + ch], P.pw, P.ph);
      pages.push(
        `<section class="page sheet" style="width:${f(P.pw)};height:${f(P.ph)}"><div class="slot" style="left:${f(x0 - hb)};top:${f(y0 - hb)};width:${f(cw + 2 * hb)};height:${f(ch + 2 * hb)}"><div style="position:absolute;left:${f(hb - BLEED - i * cw)};top:${f(hb - BLEED - j * ch)}">${piece(c, front.front, front.id)}</div></div>${svgPage(P.pw, P.ph, d)}<div class="foot" style="top:${f(P.ph - 6)}">${c.title[l]}${c.pieces.length > 1 ? ` · ${front.id}` : ""} · ${l === "ru" ? "часть" : "part"} ${j * P.nx + i + 1}/${P.nx * P.ny} · ${l === "ru" ? "ряд" : "row"} ${j + 1}, ${l === "ru" ? "столбец" : "column"} ${i + 1}</div></section>`
      );
    }
  return { css: `@page { size: ${f(P.pw)} ${f(P.ph)}; margin: 0 }`, body: pages.join(""), sheets: pages.length, parts: [P.nx, P.ny] as const };
}

/** The gallery: one picture of a component, every different piece once and each different back once, cut to its trim with its
 * corners rounded, on white. */
export function gallery(c: Component) {
  const backs = [...new Set(c.pieces.map(p => p.back).filter((b): b is string => !!b))];
  const items = [...c.pieces.map(p => ({ id: p.id, html: p.front })), ...backs.map((html, i) => ({ id: `back-${i + 1}`, html }))];
  const r = c.round ? "50%" : f(c.radius ?? 0),
    cols = Math.max(1, Math.min(items.length, Math.floor(416 / (c.w + 4)))); // as many as fit 420 mm, 4 mm apart and round
  return {
    css: `html, body { background: #fff; } .gallery .pc { border-radius: ${r}; }`,
    body: `<div class="gallery" style="width:${f(cols * (c.w + 4) + 4)}">${items.map(i => piece(c, i.html, i.id, 0)).join("")}</div>`
  };
}
