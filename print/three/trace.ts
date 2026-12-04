/**
 * A black-and-white picture to outlines: the edges between filled and empty pixels, chained into closed loops,
 * then thinned out (Douglas–Peucker) so a loop keeps its shape with a fraction of the points.
 * The loops are filled even–odd, as OpenSCAD's polygon() fills several paths.
 */

/** Closed loops in pixel units (x right, y down), from a mask of `w × h` pixels (true = filled). */
export function trace(mask: Uint8Array, w: number, h: number, eps = 0.9): [number, number][][] {
  const on = (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h && mask[y * w + x] === 1;
  const W = w + 1;
  // Each boundary edge runs clockwise round its filled pixel (screen coordinates): from[i] → to[i].
  const from: number[] = [],
    to: number[] = [];
  const out = new Map<number, number[]>();
  const add = (ax: number, ay: number, bx: number, by: number) => {
    const a = ay * W + ax;
    from.push(a);
    to.push(by * W + bx);
    const l = out.get(a);
    if (l) l.push(from.length - 1);
    else out.set(a, [from.length - 1]);
  };
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      if (!on(x, y)) continue;
      if (!on(x, y - 1)) add(x, y, x + 1, y);
      if (!on(x + 1, y)) add(x + 1, y, x + 1, y + 1);
      if (!on(x, y + 1)) add(x + 1, y + 1, x, y + 1);
      if (!on(x - 1, y)) add(x, y + 1, x, y);
    }
  const used = new Uint8Array(from.length);
  const loops: [number, number][][] = [];
  for (let s = 0; s < from.length; s++) {
    if (used[s]) continue;
    const pts: [number, number][] = [];
    let e = s;
    while (!used[e]) {
      used[e] = 1;
      const a = from[e]!;
      pts.push([a % W, Math.floor(a / W)]);
      const v = to[e]!;
      const next = (out.get(v) ?? []).filter(i => !used[i]);
      if (!next.length) break;
      if (next.length === 1) e = next[0]!;
      else {
        // a corner where two pixels touch diagonally: turn right, so the two shapes stay apart
        const dx = (v % W) - (a % W),
          dy = Math.floor(v / W) - Math.floor(a / W);
        e = next.find(i => {
          const b = to[i]!;
          const ex = (b % W) - (v % W),
            ey = Math.floor(b / W) - Math.floor(v / W);
          return dx * ey - dy * ex > 0;
        }) ?? next[0]!;
      }
    }
    const simple = simplify(straight(pts), eps);
    if (simple.length >= 3 && Math.abs(area(simple)) > 4) loops.push(simple);
  }
  return loops;
}

/** Drops the points in the middle of straight runs. */
function straight(p: [number, number][]) {
  const n = p.length;
  return p.filter((c, i) => {
    const a = p[(i + n - 1) % n]!,
      b = p[(i + 1) % n]!;
    return (c[0] - a[0]) * (b[1] - c[1]) - (c[1] - a[1]) * (b[0] - c[0]) !== 0;
  });
}

export const area = (p: [number, number][]) => p.reduce((s, a, i) => {
  const b = p[(i + 1) % p.length]!;
  return s + a[0] * b[1] - b[0] * a[1];
}, 0) / 2;

/** Douglas–Peucker on a closed loop: split at the point farthest from the first, simplify both halves. */
function simplify(p: [number, number][], eps: number): [number, number][] {
  if (p.length < 8) return p;
  let far = 0,
    best = -1;
  for (let i = 1; i < p.length; i++) {
    const d = (p[i]![0] - p[0]![0]) ** 2 + (p[i]![1] - p[0]![1]) ** 2;
    if (d > best) (best = d), (far = i);
  }
  const a = dp(p.slice(0, far + 1), eps),
    b = dp([...p.slice(far), p[0]!], eps);
  return [...a.slice(0, -1), ...b.slice(0, -1)];
}

function dp(p: [number, number][], eps: number): [number, number][] {
  if (p.length < 3) return p;
  const [ax, ay] = p[0]!,
    [bx, by] = p[p.length - 1]!;
  const L = Math.hypot(bx - ax, by - ay) || 1e-9;
  let idx = 0,
    max = 0;
  for (let i = 1; i < p.length - 1; i++) {
    const d = Math.abs((bx - ax) * (ay - p[i]![1]) - (ax - p[i]![0]) * (by - ay)) / L;
    if (d > max) (max = d), (idx = i);
  }
  if (max <= eps) return [p[0]!, p[p.length - 1]!];
  const l = dp(p.slice(0, idx + 1), eps),
    r = dp(p.slice(idx), eps);
  return [...l.slice(0, -1), ...r];
}
