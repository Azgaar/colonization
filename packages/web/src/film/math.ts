/* Small maths for the film: numbers, 3-vectors, directions and colours. */

export type V3 = [number, number, number];

export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
export const clamp = (k: number) => Math.max(0, Math.min(1, k));
/** Smoothstep from 0 to 1 over k. */
export const ease = (k: number) => { k = clamp(k); return k * k * (3 - 2 * k); };
export const mix3 = (a: V3, b: V3, k: number): V3 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
export const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul = (a: V3, s: number): V3 => [a[0] * s, a[1] * s, a[2] * s];
export const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const norm = (a: V3): V3 => mul(a, 1 / (Math.hypot(a[0], a[1], a[2]) || 1));
/** Turn v about the unit axis a by angle r. */
export const turn = (v: V3, a: V3, r: number): V3 => { const c = Math.cos(r), s = Math.sin(r); return add(add(mul(v, c), mul(cross(a, v), s)), mul(a, dot(a, v) * (1 - c))); };
/** A direction from its compass bearing (degrees, 0 = -z, 90 = +x) and its height above the horizon. */
export const dir = (bearing: number, elev: number): V3 => { const b = (bearing * Math.PI) / 180, e = (elev * Math.PI) / 180; return [Math.sin(b) * Math.cos(e), Math.sin(e), -Math.cos(b) * Math.cos(e)]; };
/** An sRGB colour as linear light, times m. */
export const lin = (hex: string, m = 1): V3 => { const n = parseInt(hex.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => (v / 255) ** 2.2 * m) as V3; };
