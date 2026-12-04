/** Engraved ornaments drawn as vectors: the compass rose of the backs and the boards, corner flourishes, the north arrow. */
const n = (v: number) => +v.toFixed(2);

/** A compass rose `r` units in radius, centred on 0 0: rings with degree ticks, a 32-point star in two tones, the lily of the north. */
export function rose(r: number, c = { light: "#f3dc97", dark: "#8e6a22", ink: "#3a2a12", ring: "#d1a94f" }, opts = { lily: true, ticks: true }) {
  const out: string[] = [];
  out.push(`<circle r="${n(r * 0.96)}" fill="none" stroke="${c.ring}" stroke-width="${n(r * 0.018)}"/>`);
  out.push(`<circle r="${n(r * 0.9)}" fill="none" stroke="${c.ring}" stroke-width="${n(r * 0.008)}"/>`);
  out.push(`<circle r="${n(r * 0.62)}" fill="none" stroke="${c.ring}" stroke-width="${n(r * 0.01)}" stroke-dasharray="${n(r * 0.02)} ${n(r * 0.02)}"/>`);
  if (opts.ticks)
    for (let i = 0; i < 128; i++) {
      const a = (i / 128) * Math.PI * 2,
        l = i % 16 === 0 ? 0.08 : i % 4 === 0 ? 0.05 : 0.03,
        r0 = r * 0.9,
        r1 = r * (0.9 + l * 0.75);
      out.push(`<path d="M${n(Math.sin(a) * r0)} ${n(-Math.cos(a) * r0)}L${n(Math.sin(a) * r1)} ${n(-Math.cos(a) * r1)}" stroke="${c.ring}" stroke-width="${n(r * (i % 16 === 0 ? 0.012 : 0.006))}"/>`);
    }
  // points: 8 long (cardinal and half), 8 short, 16 very short; each a two-tone kite
  const kite = (deg: number, len: number, wid: number) => {
    const a = (deg * Math.PI) / 180,
      s = Math.sin(a),
      co = -Math.cos(a),
      px = Math.cos(a),
      py = Math.sin(a);
    const tip = [s * len, co * len],
      l = [px * -wid, py * -wid],
      rr = [px * wid, py * wid];
    return `<path d="M0 0L${n(l[0]!)} ${n(l[1]!)}L${n(tip[0]!)} ${n(tip[1]!)}Z" fill="${c.light}"/><path d="M0 0L${n(rr[0]!)} ${n(rr[1]!)}L${n(tip[0]!)} ${n(tip[1]!)}Z" fill="${c.dark}"/><path d="M${n(l[0]!)} ${n(l[1]!)}L${n(tip[0]!)} ${n(tip[1]!)}L${n(rr[0]!)} ${n(rr[1]!)}" fill="none" stroke="${c.ink}" stroke-width="${n(r * 0.006)}" stroke-linejoin="round"/>`;
  };
  for (let i = 0; i < 32; i++) if (i % 2) out.push(kite(i * 11.25, r * 0.42, r * 0.025));
  for (let i = 0; i < 16; i += 2) if (i % 4) out.push(kite(i * 22.5, r * 0.58, r * 0.05));
  for (let i = 0; i < 16; i += 4) out.push(kite(i * 22.5 + 45, r * 0.66, r * 0.07));
  for (let i = 0; i < 4; i++) out.push(kite(i * 90, r * 0.86, r * 0.1));
  out.push(`<circle r="${n(r * 0.07)}" fill="${c.dark}" stroke="${c.light}" stroke-width="${n(r * 0.015)}"/><circle r="${n(r * 0.025)}" fill="${c.light}"/>`);
  if (opts.lily) {
    // the fleur-de-lis over north
    const y = -r * 0.97,
      k = r * 0.0017;
    out.push(
      `<g transform="translate(0 ${n(y)}) scale(${n(k)})"><path d="M0-60C14-40 16-20 6 0H-6C-16-20-14-40 0-60Z" fill="${c.light}" stroke="${c.ink}" stroke-width="3"/><path d="M6 0C20-6 40-12 44-30 46-42 36-46 30-38 38-34 34-20 14-14L6 0ZM-6 0C-20-6-40-12-44-30-46-42-36-46-30-38-38-34-34-20-14-14L-6 0Z" fill="${c.light}" stroke="${c.ink}" stroke-width="3"/><path d="M-22 4H22V12H-22Z" fill="${c.dark}" stroke="${c.ink}" stroke-width="3"/></g>`
    );
  }
  return out.join("");
}

/** A rose as an inline SVG element of `mm` millimetres. */
export const roseSvg = (mm: number, colors?: Parameters<typeof rose>[1], cls = "rose", style = "") =>
  `<svg class="${cls}" viewBox="-100 -100 200 200" style="width:${mm}mm;height:${mm}mm;${style}">${rose(100, colors)}</svg>`;

/** A north arrow with its N, `mm` tall, pointing up. */
export const north = (mm: number, fill = "#f3dc97", ink = "#2a1d0c") =>
  `<svg viewBox="-10 -14 20 28" style="width:${n(mm * 0.72)}mm;height:${mm}mm"><path d="M0-13 7 9 0 4-7 9Z" fill="${fill}" stroke="${ink}" stroke-width="1.1" stroke-linejoin="round"/><path d="M0-13V4L-7 9Z" fill="${ink}" fill-opacity=".35"/><text y="13.6" text-anchor="middle" font-family="Alegreya SC" font-weight="800" font-size="7" fill="${fill}" stroke="${ink}" stroke-width=".5" paint-order="stroke">N</text></svg>`;

/** Engraved corner scroll for frames, in a 20 × 20 box (top-left corner; mirror for the others). */
export const flourish = (stroke: string) =>
  `<path d="M1 19C1 9 9 1 19 1M4 19C4 11 11 4 19 4" fill="none" stroke="${stroke}" stroke-width=".7"/><path d="M7 7c3-1 5 1 4 3s-4 1-3-1M19 1c-3 3-1 6 2 5M1 19c3-3 6-1 5 2" fill="none" stroke="${stroke}" stroke-width=".7" stroke-linecap="round"/><circle cx="7" cy="7" r="1.1" fill="${stroke}"/>`;
export const corners = (mm: number, stroke: string, inset: number) =>
  ["", "scale(-1 1)", "scale(1 -1)", "scale(-1 -1)"]
    .map(
      (t, i) =>
        `<svg viewBox="0 0 20 20" style="position:absolute;width:${mm}mm;height:${mm}mm;${i % 2 ? "right" : "left"}:${inset}mm;${i > 1 ? "bottom" : "top"}:${inset}mm;transform:${t.replace(/(-?\d) (-?\d)/, "$1,$2") || "none"};z-index:8"> ${flourish(stroke)}</svg>`
    )
    .join("");
