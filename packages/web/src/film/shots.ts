/* The six shots of the opening film. Each is a scene shader with its camera, light, sea and grade worked out here per frame:
 * the departure at dawn, the charter on a candlelit desk, the chart of the crossing, the storm, landfall, and the first colony at dusk. */
import type { Finish, Uniforms } from './gl.ts';
import { add, cross, dir, dot, ease, lerp, lin, mix3, mul, norm, sub, turn, type V3 } from './math.ts';
import { COLONY, DESK, HARBOUR, LANDFALL, STORM } from './scenes.ts';

export interface Cam { pos: V3; at: V3; fov: number; roll?: number }
export interface ShipPose { pos: V3; rot: number[]; furl: number; scale: number; lamps: number; color: V3 }
export interface View { cam: Cam; env: Env; ships?: ShipPose[]; u?: Uniforms; finish?: Partial<Finish> }
export interface Env { sun: V3; sunCol: V3; zen: V3; hor: V3; fog: V3; sky: [number, number, number, number]; sea: [number, number, number, number]; deep: V3; sss: V3; density: number }

/** The camera's frame as a matrix (columns: right, up, forward). */
function camMatrix(c: Cam) {
  const f = norm(sub(c.at, c.pos));
  let r = norm(cross(f, [0, 1, 0])), u = cross(r, f);
  if (c.roll) { r = turn(r, f, c.roll); u = turn(u, f, c.roll); }
  return { r, u, f, m: [...r, ...u, ...f] };
}
/** Where a direction falls on the screen (0..1), and whether it is in front. */
export function project(c: Cam, d: V3, aspect: number): [number, number, number] {
  const { r, u, f } = camMatrix(c), z = dot(d, f), t = Math.tan((c.fov * Math.PI) / 360);
  if (z <= 0.01) return [0.5, 0.5, 0];
  return [0.5 + dot(d, r) / z / (2 * t) / aspect, 0.5 + dot(d, u) / z / (2 * t), 1];
}

/** The dust in the lamp's light, as the desk shader takes it: where each mote falls on the screen, how wide it is blurred out of focus,
 * and how bright it is (dimmer away from the lamp). */
function motes(cam: Cam, lamp: V3, focus: number, aperture: number, t: number): Uniforms {
  const { r, u, f } = camMatrix(cam), tf = Math.tan((cam.fov * Math.PI) / 360), out: Uniforms = {};
  for (let i = 0; i < 26; i++) {
    const h = (k: number) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
    const m = add(add(lamp, [(h(1) - 0.5) * 0.7, (h(2) - 0.5) * 0.35, (h(3) - 0.5) * 0.5]), mul([Math.sin(t * 0.3 + i), Math.sin(t * 0.21 + i * 2) - t * 0.004, Math.cos(t * 0.25 + i)], 0.03));
    const v = sub(m, cam.pos), z = dot(v, f), rad = 0.0012 + Math.abs(z - focus) * aperture * 0.9, dl = sub(m, lamp);
    out[`uMote[${i}]`] = z < 0.05 ? [0, 0, 0, 0] : [dot(v, r) / z / (2 * tf), dot(v, u) / z / (2 * tf), rad, 0.0000045 / (rad * rad) / (1 + dot(dl, dl) * 30)];
  }
  return out;
}

/* ---------- the sea's height, the same as the shader's, to float the ships ---------- */
function seaHeight(x: number, z: number, time: number, sea: Env['sea'], n = 9) {
  let ang = 0.4, f = 1, w = 1, s = 0, ws = 0; const tm = time * sea[2];
  x *= sea[1]; z *= sea[1];
  for (let i = 0; i < n; i++) {
    const dx = Math.sin(ang), dz = Math.cos(ang), a = (dx * x + dz * z) * f + tm * Math.sqrt(f), e = Math.exp(Math.sin(a) - 1);
    s += e * w; ws += w; const c = e * Math.cos(a) * w * sea[3]; x -= dx * c; z -= dz * c;
    w *= 0.81; f *= 1.19; ang += 1232.3999;
  }
  return (s / ws - 0.45) * sea[0];
}
/** A ship at (x, z) heading along `bearing`, lifted and tilted by the waves under its bow, stern and sides, then heeled by the wind. */
function float(x: number, z: number, bearing: number, time: number, sea: Env['sea'], o: { heel?: number; damp?: number; furl?: number; scale?: number; lamps?: number; color: V3; sink?: number }): ShipPose {
  const s = o.scale ?? 1, fw = dir(bearing, 0), side = cross(fw, [0, 1, 0]), d = o.damp ?? 0.8;
  const h = (dx: number, dz: number) => seaHeight(x + dx, z + dz, time, sea, 7);
  const hb = h(fw[0] * 17 * s, fw[2] * 17 * s), hs = h(-fw[0] * 17 * s, -fw[2] * 17 * s), hp = h(side[0] * 5 * s, side[2] * 5 * s), hn = h(-side[0] * 5 * s, -side[2] * 5 * s), hc = h(0, 0);
  const pitch = Math.atan2(hb - hs, 34 * s) * d, roll = Math.atan2(hp - hn, 10 * s) * d * 0.7 + (o.heel ?? 0);
  let f = fw, u: V3 = [0, 1, 0], sd = side;
  f = turn(f, sd, pitch); u = turn(u, sd, pitch);
  u = turn(u, f, roll); sd = turn(sd, f, roll);
  const y = ((hb + hs + hp + hn) * 0.15 + hc * 0.4) * d - (o.sink ?? 0.6) * s;
  return { pos: [x, y, z], rot: [...f, ...u, ...sd], furl: o.furl ?? 0, scale: s, lamps: o.lamps ?? 0, color: o.color };
}

/* ---------- the shots ---------- */
/** A shot: its key, length, scene shader, the paper it lays on its desk, how much of the screen's resolution it can afford (q), and its view at each moment. */
export interface ShotDef { key: string; s: number; frag: string; q: number; tex?: 'charter' | 'chart'; view(t: number, k: number, ctx: Ctx): View }
export interface Ctx { color: V3; others: V3[]; aspect: number; chartAt(k: number): [number, number] }

const BASE: Finish = { exposure: 1, bloom: 0.6, threshold: 1.2, sun: [0.5, 0.5], shafts: 0, shaftColor: [1, 0.8, 0.6], lift: [0, 0, 0], gain: [1, 1, 1], saturation: 1, contrast: 1, vignette: 0.35, grain: 0.035, aberration: 0.6, fade: 0, flash: 0, fresh: 0.3 };
export const finish = (f: Partial<Finish>): Finish => ({ ...BASE, ...f });

const dawn = (k: number): Env => ({
  sun: dir(-14, lerp(2.2, 4.6, k)), sunCol: lin('#ffb878', 5), zen: lin('#24306e', 0.85), hor: lin('#e88a68', 1.05), fog: lin('#c08078', 0.9),
  sky: [1, 5, 0.63, 0.9], sea: [0.9, 1 / 9, 1.2, 0.28], deep: lin('#0a2232', 0.6), sss: lin('#1e7070', 0.4), density: 0.00042,
});

export const SHOTS: ShotDef[] = [
  {
    key: 'harbour', s: 8.5, q: 0.7, frag: HARBOUR,
    view(t, k, c) {
      const env = dawn(k), sea = env.sea;
      const hd = dir(205, 0), sx = hd[0] * t * 2.4, sz = -34 + hd[2] * t * 2.4;
      const hero = float(sx, sz, 205, t, sea, { color: c.color, furl: lerp(0.85, 0, ease((t - 0.6) / 4.5)), heel: 0.03, lamps: 0.6 });
      const a1 = float(-330, -620, 120, t, sea, { color: c.others[0], furl: 1, lamps: 0.8 });
      const a2 = float(180, -760, 70, t + 3, sea, { color: c.others[1], furl: 1, lamps: 0.8 });
      const cam: Cam = { pos: [lerp(44, 36, ease(k)), lerp(3.4, 6.5, ease(k)), lerp(66, 58, ease(k))], at: [sx - 6, lerp(13, 15, k), sz - 10], fov: lerp(44, 40, k), roll: Math.sin(t * 0.7) * 0.006 };
      return { cam, env, ships: [hero, a1, a2], u: { uP: [lerp(0.2, 0.8, k), 0, 0, 0] }, finish: { exposure: 0.9, bloom: 0.35, threshold: 2.5, shafts: 0.45, shaftColor: [1, 0.75, 0.5], lift: [0, 0.025, 0.055], gain: [1.04, 0.97, 0.93], saturation: 1.12, contrast: 1.12 } };
    },
  },
  {
    key: 'charter', s: 9, q: 1, frag: DESK(true), tex: 'charter',
    view(t, k) {
      const seal: V3 = [-0.11, 0, 0.23], sign: V3 = [0.1, 0, 0.21], mid: V3 = [-0.04, 0, -0.08];
      const at = mix3(mix3(mid, sign, ease((k - 0.22) / 0.24)), seal, ease((k - 0.64) / 0.14));
      const cam: Cam = { pos: [lerp(0.1, 0.02, ease(k)) + Math.sin(t * 0.4) * 0.004, lerp(0.86, 0.55, ease(k)), lerp(0.66, 0.5, ease(k))], at, fov: 40 };
      const focus = Math.hypot(cam.pos[0] - at[0], cam.pos[1] - at[1], cam.pos[2] - at[2]);
      const unroll = (40 + ease(k / 0.24) * (1580 - 40)) / 1580, lamp: V3 = [-0.38, 0.235, -0.01];
      return { cam, env: dawn(0), u: { uRect: [-0.25, -0.33, 0.25, 0.33], uLamp: lamp, uDesk: [1.6, focus, 0.02, unroll], ...motes(cam, lamp, focus, 0.02, t) }, finish: { exposure: 1.25, bloom: 0.9, threshold: 0.9, lift: [0.02, 0.012, 0.005], gain: [1.05, 0.97, 0.86], saturation: 1.05, contrast: 1.08, vignette: 0.6 } };
    },
  },
  {
    key: 'chart', s: 7.5, q: 1, frag: DESK(false), tex: 'chart',
    view(t, k, c) {
      const [u, v] = c.chartAt(k), head: V3 = [-0.55 + u * 1.1, 0, -0.35 + v * 0.7];
      const off: V3 = [lerp(0.16, 0.2, k), lerp(0.42, 0.2, ease(k)), lerp(0.36, 0.3, k)];
      const cam: Cam = { pos: add(head, off), at: add(head, [-0.06, 0, -0.02]), fov: 42, roll: Math.sin(t * 0.9) * 0.025 };
      const focus = Math.hypot(off[0] + 0.06, off[1], off[2] + 0.02);
      const lamp: V3 = [head[0] + 0.12 + Math.sin(t * 0.9) * 0.14, 0.46, head[2] - 0.12 + Math.cos(t * 0.9) * 0.05];
      return { cam, env: dawn(0), u: { uRect: [-0.55, -0.35, 0.55, 0.35], uLamp: lamp, uDesk: [2.4, focus, 0.005, 1], ...motes(cam, lamp, focus, 0.005, t) }, finish: { exposure: 1.2, bloom: 0.7, threshold: 1, lift: [0.015, 0.012, 0.01], gain: [1.04, 0.98, 0.88], saturation: 1, contrast: 1.08, vignette: 0.7 } };
    },
  },
  {
    key: 'storm', s: 7.5, q: 0.8, frag: STORM,
    view(t, k, c) {
      const strikes = [1.3, 1.42, 3.6, 5.4, 5.5];
      const flash = Math.max(0, ...strikes.map((s) => (t > s ? Math.exp(-(t - s) * 9) * (t - s < 0.05 ? 1 : 0.8) : 0)));
      const fdir = norm(dir(t < 3 ? 14 : t < 5 ? 52 : 24, 15));
      const env: Env = {
        sun: flash > 0.05 ? fdir : dir(150, 24), sunCol: add(lin('#7a8cab', 1.1), mul(lin('#c8d8ff'), flash * 5)), zen: lin('#0a1018', 0.8), hor: lin('#3a4a5c', 1), fog: lin('#202a36', 0.9),
        sky: [0.2, 0, 0.3, 0.6], sea: [15, 1 / 30, 1.1, 0.22], deep: lin('#061018', 0.7), sss: lin('#2a6a78', 1.6), density: 0.0016,
      };
      const hero = float(0, 0, 240, t, env.sea, { color: c.color, furl: 0.55, heel: 0.12, damp: 1.05, lamps: 1, sink: 1 });
      const sh = 0.25 + flash * 0.6;
      const cam: Cam = { pos: [lerp(-42, -50, k) + Math.sin(t * 13) * 0.06 * sh, 9 + seaHeight(-46, 70, t, env.sea, 5) * 0.6 + Math.sin(t * 1.3) * 0.8, lerp(76, 68, k)], at: [hero.pos[0] + 2, 13 + hero.pos[1] * 0.5, 0], fov: 50, roll: Math.sin(t * 0.9) * 0.08 + Math.sin(t * 17) * 0.004 * sh };
      return { cam, env, ships: [hero], u: { uP: [flash, Math.floor(t / 2) * 7.3 + 1, 1, 0], uQ: [...fdir, flash > 0.1 ? 1 : 0] }, finish: { exposure: 1.4, bloom: 0.8, threshold: 1, lift: [0.01, 0.025, 0.04], gain: [0.9, 0.98, 1.08], saturation: 0.75, contrast: 1.12, vignette: 0.65, grain: 0.05, flash: flash * 0.12, fresh: 0.55 } };
    },
  },
  {
    key: 'landfall', s: 8.5, q: 0.55, frag: LANDFALL,
    view(t, k, c) {
      const env: Env = {
        sun: dir(58, 24), sunCol: lin('#fff0d8', 4.2), zen: lin('#3d78c0', 0.9), hor: lin('#c6dcea', 1.25), fog: lin('#c4d4dc', 1.1),
        sky: [0.9, 8, 0.58, 0.9], sea: [1.1, 1 / 11, 1.1, 0.28], deep: lin('#0a3a52', 0.6), sss: lin('#2a9a8a', 0.45), density: 0.0001,
      };
      const hero = float(lerp(-20, -24, k), lerp(-10, -80, k), 2, t, env.sea, { color: c.color, heel: 0.04 });
      const cam: Cam = { pos: [lerp(-60, -52, ease(k)), lerp(30, 20, ease(k)), lerp(95, 40, ease(k))], at: [lerp(-10, 30, k), lerp(24, 40, k), -700], fov: lerp(44, 48, k), roll: 0.01 };
      return { cam, env, ships: [hero], u: { uP: [0.9, 0, 0, 0] }, finish: { exposure: 1, bloom: 0.55, threshold: 2, shafts: 0.35, shaftColor: [1, 0.95, 0.85], lift: [0.01, 0.02, 0.03], gain: [1.02, 1, 0.96], saturation: 1.1, contrast: 1.05 } };
    },
  },
  {
    key: 'colony', s: 9.5, q: 0.55, frag: COLONY,
    view(t, k, c) {
      const night = ease((k - 0.45) / 0.5);
      const env: Env = {
        sun: dir(-96, lerp(3.5, -1.5, k)), sunCol: mix3(lin('#ffb070', 6), lin('#ff7040', 1.4), night), zen: mix3(lin('#2a3a70'), lin('#0a1430', 0.9), night), hor: mix3(lin('#f09060', 1.3), lin('#8a4a48', 0.75), night), fog: mix3(lin('#c08070'), lin('#2a2038', 0.6), night),
        sky: [lerp(0.8, 0.45, night), 2.2, 0.55, 0.6], sea: [0.5, 1 / 8, 1, 0.25], deep: lin('#0a1a2a', 0.5), sss: lin('#30506a', 0.3), density: 0.0006,
      };
      const ship = float(-240, -40, 0, t, env.sea, { color: c.color, furl: 1, lamps: 0.6 + night, sink: 3.8 });
      const a = lerp(0.5, 0.2, ease(k)), r = lerp(48, 38, ease(k));
      const cam: Cam = { pos: [Math.cos(a) * r, lerp(13, 9, ease(k)), Math.sin(a) * r], at: [-3, lerp(3, 5.5, ease(k)), 0], fov: 46 };
      // the grade cools with the night: warm sunset first, then the blue hour with the fire and windows the only warm light
      const gain = mix3([1.05, 0.97, 0.9], [0.94, 0.97, 1.06], night), lift = mix3([0.03, 0.02, 0.05], [0.01, 0.02, 0.05], night);
      return { cam, env, ships: [ship], u: { uP: [1, ease((k - 0.18) / 0.55), night, 0.4 + night * 0.8] }, finish: { exposure: lerp(0.95, 1.4, night), bloom: lerp(0.3, 0.45, night), threshold: lerp(2.5, 1.6, night), shafts: 0.3 * (1 - night), shaftColor: [1, 0.7, 0.45], lift, gain, saturation: lerp(1.08, 0.95, night), contrast: 1.06 } };
    },
  },
];

/** Everything a shot's frame needs, as uniforms. */
export function uniforms(v: View, t: number, flag: V3): Uniforms {
  const m = camMatrix(v.cam), e = v.env;
  const u: Uniforms = {
    uTime: t, uCamPos: v.cam.pos, uCam: m.m, uFov: Math.tan((v.cam.fov * Math.PI) / 360),
    uSun: norm(e.sun), uSunCol: e.sunCol, uZen: e.zen, uHor: e.hor, uFogC: e.fog, uSky: e.sky, uSea: e.sea, uDeep: e.deep, uSss: e.sss, uFog: e.density, uFlag: flag,
    uP: [0, 0, 0, 0], uQ: [0, 0, 0, 0],
  };
  for (let i = 0; i < 3; i++) {
    const s = v.ships?.[i];
    u[`uShipP[${i}]`] = s ? s.pos : [0, -100, 0];
    u[`uShipR[${i}]`] = s ? s.rot : [1, 0, 0, 0, 1, 0, 0, 0, 1];
    u[`uShipI[${i}]`] = s ? [s.furl, s.scale, s.lamps, 1] : [0, 1, 0, 0];
    u[`uShipC[${i}]`] = s ? s.color : [1, 1, 1];
  }
  return { ...u, ...v.u };
}
