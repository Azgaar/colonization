/* The map: a tilted plane of fixed pictures, with everything that stands on it as separate upright elements. */
import { map, type Move } from '@col/engine';
import { $, ACT, art, at, cap, CELL, colonyAt, colonyName, column, D, lang, me, P, pick, RES, settlementAt, SIZE, syncWidth, t, tokenAt, W } from '../data.ts';
import { DEFS, roundel } from '../emblem.ts';
import { icon, shape } from '../icons.ts';
import { Bonus } from './bonus.ts';
import { stage, type Pitch, type Stage } from './camera.ts';
import { Sprite } from './sprites.ts';
import { drawClouds } from './clouds.ts';
import { drawRich, drawSea, isKept } from './terrain.ts';
import { paint } from '../paint.ts';
import { keepOptions, Options, VIEW } from '../options.ts';
import { Places, type Spaces, type Way } from '../places.ts';
import { S, X } from '../state.ts';
import { Sim, type Opt } from '../sim.ts';
import type { Snapshot } from '../view.ts';
import { plate } from '../ui/war.ts';
type Colony = Snapshot['colonies'][number];
type Village = Snapshot['settlements'][number];
const terrain = document.querySelector<HTMLCanvasElement>('canvas.terrain')!;
/* ---- the view: tilt, perspective and shift, remembered in the browser ---- */
const view: View = Options.view;
/** A lean for the moment, in place of the person's (the title screen's flatter view): never stored. */
let lean: number | null = null;
const most = () => lean ?? view.most;
/** How the map is seen: the tilt and the most of it when it follows the zoom (`auto`), the perspective, the shift up or down. */
export type View = typeof VIEW;
const lens = () => 3600 * (900 / 3600) ** (view.depth / 100), up = () => 1 / Math.cos(((view.auto ? most() * 0.6 : view.tilt) * Math.PI) / 180);
/** As in strategy games: straight down when zoomed far out, leaning more the closer one gets. The lean grows fast at first and levels off near the ground (ease-out over the logarithm of the zoom). */
const pitch: Pitch = (z, min, max) => { const u = Math.min(1, Math.max(0, Math.log(z / min) / Math.log(max / min))); return most() * (1 - (1 - u) ** 2); };
const haze = () => document.body.style.setProperty('--haze', ((B.stage.angle() / 45) ** 1.3 * 0.34).toFixed(2));
/** Farthest zoom: the whole board just fits between the top line and the hand, seen from above. Never 0 or less, even in a window
 *  shorter than the top line and the hand (or one not laid out yet), or the tilt (`pitch`) and every point on the map become NaN. */
/** Height taken by the top line and the hand: less on a phone, where both are smaller, and the layout of phone.css: a phone, or a tablet held upright (FR-U-22). */
const PHONE = matchMedia('(max-width:499px),(max-height:499px),(orientation:portrait) and (max-width:1100px)'), ui = (desk: number) => (PHONE.matches ? Math.round(desk * 0.55) : desk);
const whole = () => (PHONE.matches ? onPhone().z : Math.max(0.05, Math.min((innerWidth - 24) / SIZE(), (innerHeight - ui(220)) / SIZE())));
/** On a phone the whole board, its edge of Europe too, fits the room left between the top line and what stands under the map:
 *  phone.css gives that room as `--map-top`, `--map-bottom` and, beside a panel, `--map-left` and `--map-right`, read here through a probe so that the numbers live in one place (FR-U-22). */
let probe: HTMLElement | null = null, roomFor = '', room: [number, number, number, number] = [0, 0, 0, 0];
function onPhone() {
  const key = `${innerWidth} ${innerHeight}`;
  if (key !== roomFor) {
    if (!probe) { probe = document.createElement('div'); probe.style.cssText = 'position:fixed;left:0;top:0;width:0;visibility:hidden;pointer-events:none'; document.body.append(probe); }
    const px = (v: string) => { probe!.style.height = `var(${v},0px)`; return probe!.offsetHeight; };
    room = [px('--map-left'), px('--map-top'), innerWidth - px('--map-right'), innerHeight - px('--map-bottom')]; roomFor = key;
  }
  const [l, a, r, b] = room, S = SIZE(), z = Math.max(0.05, Math.min((r - l - 8) / S, (b - a - 8) / S));
  return { z, x: (l + r - S * z) / 2, y: (a + b - S * z) / 2 };
}
function look() { B.stage.tilt(view.tilt, lens(), (view.shift / 100) * innerHeight, view.auto ? pitch : null); haze(); }
/* ---- what stands on the map ---- */
let fid = 0;
const face = (x: number, y: number, card: string, r = 15) => { const id = `f${fid++}`; return `<clipPath id="${id}"><circle cx="${x}" cy="${y}" r="${r - 2}"/></clipPath><circle cx="${x}" cy="${y}" r="${r}" fill="#f7f1e1"/><image href="${art.agent(card)}" x="${x - r}" y="${y - r + 1}" width="${r * 2}" height="${r * 2.9}" preserveAspectRatio="xMidYMin slice" clip-path="url(#${id})"/>`; };
const SVG = (x: number, y: number, s: number, body: string) => `<svg x="${x}" y="${y}" width="${s}" height="${s}" viewBox="0 0 64 64">${body}</svg>`;
/** The player's own ship or pawn, with an agent in hand: a click on its picture is a click on its cell, not on the cell behind it that it stands up into (its sails, its flag). */
const tok = (mine: boolean, cell: number, body: string) => (mine && S.card ? `<g class="tok" data-space="cell:${cell}">${body}</g>` : body);
const pill = (x: number, y: number, text: string) => { const w = text.length * 8.2 + 18; return `<rect x="${x - w / 2}" y="${y - 10}" width="${w}" height="22" rx="11" fill="#f7f1e1"/><text x="${x}" y="${y + 6}" text-anchor="middle" font-size="15" font-weight="800" fill="#1c2a2a">${text}</text>`; };
/** A colony in the war: the attack against its defence as far as the player knows them (`?` while cards hide part), and once its cards are turned over, whether it held. */
function warPlate(c: Colony, x: number, y: number) {
  const sieges = D.war?.sieges ?? [], i = sieges.findIndex((z) => z.cell === c.cell); if (i < 0) return null;
  const q = sieges[i]!, k = plate(i), w = 112, more = '<tspan font-size="11" fill="#edb443">?</tspan>';
  const says = (v: Omit<typeof k, 'late' | 'before'>) => `<text x="47" y="16" font-size="15" font-weight="800" fill="#93e09c" text-anchor="end">${v.def}${v.hidD ? more : ''}</text><text x="67" y="16" font-size="15" font-weight="800" fill="#ff8f78">${v.atk}${v.hidA ? more : ''}</text>`
    + (v.fell === undefined ? '' : v.fell ? '<path d="M96 7l8 8m0-8l-8 8" stroke="#ff8f78" stroke-width="3" stroke-linecap="round"/>' : '<path d="M95 11l4 4 7-8" stroke="#8fe09a" stroke-width="3" fill="none" stroke-linecap="round"/>');
  // While its cards are turning, the plate keeps what was known, then shows what they showed.
  const body = k.before ? `<g class="sold" style="--late:${k.late}">${says(k.before)}</g><g class="wmk" style="--late:${k.late}">${says(k)}</g>` : says(k);
  return `<g transform="translate(${x + 32 - w / 2} ${y + 54})" data-war="${i}" style="cursor:pointer">${i === S.war ? `<rect x="-4" y="-4" width="${w + 8}" height="30" rx="15" fill="#fff08a"/>` : ''}<rect width="${w}" height="22" rx="11" fill="#0f3436f2"/>${roundel(-6, -3, q.owner, 28)}<svg x="50" y="4" width="14" height="14" viewBox="0 0 24 24" color="#f7f1e1" opacity=".7">${shape('power')}</svg>${body}</g>`;
}
/** A settlement: how many live there and how alarmed they are. */
function count(v: Village, x: number, y: number) {
  const hot = v.hostility >= 4, w = 66, ic = (n: string, cx: number) => `<svg x="${cx}" y="2" width="14" height="14" viewBox="0 0 24 24" color="#f7f1e1">${shape(n)}</svg>`, num = (n: number, cx: number, c = '#f7f1e1') => `<text x="${cx}" y="14" font-size="14.500" font-weight="800" fill="${c}">${n}</text>`;
  return `<g transform="translate(${x - w / 2} ${y - 1})"><rect width="${w}" height="18" rx="9" fill="#0f3436e6"/>${ic('population', 7)}${num(v.pop, 23)}${ic('hostility', 36)}${num(v.hostility, 53, hot ? '#ff8f78' : '#f7f1e1')}</g>`;
}
/** At the foot of a village hostile enough to raid: the bare hostility sign, small, with a white stroke, seen without pointing at it. */
const alarm = (x: number, y: number) => `<svg x="${x - 4.500}" y="${y - 4.500}" width="9" height="9" viewBox="-2 -2 28 28"><g stroke="#fff" stroke-width="4" stroke-linejoin="round" paint-order="stroke">${shape('hostility')}</g></svg>`;
/** A ship under the pointer: what is in its hold, and the infantry if it is aboard; nothing when it carries nothing. */
function cargoPlate(i: number, x: number, y: number) {
  const p = D.players[i], hold: Record<string, number> = p.hold, l = RES.filter((r) => hold[r]).map((r): [string, number] => [r, hold[r]]);
  if (p.inf === 'ship') l.push(['pawn', 1]);
  if (!l.length) return '';
  const w = l.length * 34 + 10, item = ([k, n]: [string, number], j: number) => `<svg x="${7 + j * 34}" y="2" width="15" height="15" viewBox="0 0 24 24" color="#f7f1e1">${shape(k)}</svg><text x="${24 + j * 34}" y="15" font-size="14.500" font-weight="800" fill="#f7f1e1">${n}</text>`;
  return `<g transform="translate(${x - w / 2} ${y})"><rect width="${w}" height="19" rx="9.500" fill="#0f3436e6"/>${l.map(item).join('')}</g>`;
}
/** How wide a line of the map's plates is, in map units. */
let pen: CanvasRenderingContext2D | null = null;
function wide(s: string, px: number) {
  if (!pen) { pen = document.createElement('canvas').getContext('2d')!; pen.font = `800 ${px}px ${getComputedStyle(document.body).getPropertyValue('--ui') || 'sans-serif'}`; }
  return pen.measureText(s).width;
}
/** A colony under the pointer: its name. */
function colonyPlate(c: Colony, x: number, y: number) {
  const mine = c.owner === me, name = colonyName(c), w = 28 + Math.ceil(wide(name, 13.5)) + 10;
  return `<g transform="translate(${x - w / 2} ${y})"><rect width="${w}" height="20" rx="10" fill="${mine ? D.players[me].color : '#0f3436e6'}" ${mine ? 'stroke="#fff" stroke-width="2"' : ''}/>${roundel(-4, -3, c.owner, 26)}<text x="28" y="14" font-size="13.500" font-weight="800" fill="#f7f1e1">${name}</text></g>`;
}
/** Something that stands on the map: where (map units), how high in the stack, whether it takes the pointer, and its picture. */
interface Thing { id: string; x: number; y: number; z: number; hit: boolean; html: string }
/** Puts a thing on cell `c`: its point there (dx, dy), its picture from the cell's corner, how high in the stack, whether it takes the pointer. */
type Put = (id: string, c: number, dx: number, dy: number, html: (x: number, y: number) => string, z?: number, hit?: boolean) => void;
/* ---- the overview: zoomed far out, everything on the map is a simple sign, to see at a glance what is where ---- */
/** Zoomed out to within this much of the farthest, the map shows its overview. */
const FAR = 1.25;
let far = false;
/** A round sign: a disc with a pictogram (24-unit box) in it. */
const dot = (x: number, y: number, r: number, fill: string, glyph: string, rim = '#fff', w = 2.5, ink = '#fff') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${rim}" stroke-width="${w}"/><svg x="${x - r * 0.64}" y="${y - r * 0.64}" width="${r * 1.28}" height="${r * 1.28}" viewBox="0 0 24 24" color="${ink}">${glyph}</svg>`;
/** A square sign `a` units across, for a colony or a settlement, in the middle of its cell (x, y the cell's corner). */
const square = (x: number, y: number, a: number, fill: string, glyph: string, rim = '#fff', ink = '#fff') => { const o = 32 - a / 2, g = a * 0.68; return `<rect x="${x + o}" y="${y + o}" width="${a}" height="${a}" rx="${a * 0.23}" fill="${fill}" stroke="${rim}" stroke-width="3"/><svg x="${x + 32 - g / 2}" y="${y + 32 - g / 2}" width="${g}" height="${g}" viewBox="0 0 24 24" color="${ink}">${glyph}</svg>`; };
/** A hexagonal sign, for a ruin or a wreck: what is left behind. */
const hex = (x: number, y: number, r: number, glyph: string) => `<path d="M${[0, 1, 2, 3, 4, 5].map((i) => `${(x + r * Math.cos((i * Math.PI) / 3)).toFixed(1)} ${(y + r * Math.sin((i * Math.PI) / 3)).toFixed(1)}`).join('L')}Z" fill="${LEFT}" stroke="#fff" stroke-width="2" stroke-linejoin="round"/><svg x="${x - r * 0.6}" y="${y - r * 0.6}" width="${r * 1.2}" height="${r * 1.2}" viewBox="0 0 24 24" color="#fff">${glyph}</svg>`;
/** The colours of the overview: the natives' brown, a settlement alarmed enough to attack, what is left behind (ruins and wrecks). */
const NATIVE = '#7a4f2a', ALARM = '#ff6a52', LEFT = '#3a3f44';
/** The pictogram of the good each bonus resource gives, as in the warehouse. */
const BONUS: Record<string, string> = { food: 'food', crops: 'crops', timber: 'timber', silver: 'silver' };
/** What stands on the map, each as one sign in the middle of its cell. Squares are places: a colony in its nation's colour, a smaller settlement in the natives' brown. Discs are units in their nation's colour.
 * All of these have a white rim, but a settlement alarmed enough to attack (hostility 4 or more) has a red one. Ruins and wrecks are dark grey hexagons. A bonus resource is the bare pictogram of its good, thinly outlined, in the bottom right corner of its cell. */
function overview(sp: Spaces, at: Put, near: (c: number) => boolean) {
  // Signs have their own elements, so that they fade in as the pictures fade out (see `draw`).
  const put: Put = (id, ...r) => at(`~${id}`, ...r);
  const halo = (x: number, y: number, r: number) => `<circle cx="${x}" cy="${y}" r="${r + 6}" fill="#fff08a" fill-opacity=".25" stroke="#fff08a" stroke-width="4"/>`;
  for (const [c, k] of Object.entries(D.poi)) put(`p${c}`, +c, 32, 32, (x, y) => hex(x + 32, y + 32, 14, shape(k)));
  D.bonus.forEach((b, c) => { const n = b ? BONUS[b] : undefined; if (n && !colonyAt(c) && !settlementAt(c)) put(`b${c}`, c, 32, 32, (x, y) => `<g filter="url(#halo)"><svg x="${x + 41}" y="${y + 41}" width="22" height="22" viewBox="0 0 24 24">${shape(n)}</svg></g>`, 1); });
  for (const v of D.settlements) if (v.alive) {
    const s = sp[`cell:${v.cell}`], on = s?.village || s?.attack, acts = on ? [...new Set((s.options ?? []).map((q) => pick(ACT[q.a] || ['', ''])))].join(' / ') : '';
    put(`v${v.cell}`, v.cell, 32, 32, (x, y) => (on ? halo(x + 32, y + 32, 17) : '') + square(x, y, 34, NATIVE, shape('natives'), v.hostility >= 4 ? ALARM : '#fff', '#f4e2bc') + (v.ally !== null ? roundel(x + 38, y + 10, v.ally, 16) : '') + (on ? pill(x + 32, y + 62, acts) : ''));
    if (!on && near(v.cell)) put(`h${v.cell}`, v.cell, 32, 32, (x, y) => count(v, x + 32, y + 50), 3000);
  }
  for (const c of D.colonies) {
    const s = sp[`cell:${c.cell}`], war = warPlate(c, 0, 0);
    put(`c${c.cell}`, c.cell, 32, 32, (x, y) => (s?.attack ? halo(x + 32, y + 32, 22) : '') + square(x, y, 44, D.players[c.owner]!.color, shape('colony')) + (warPlate(c, x, y + 4) ?? '') + (s?.attack ? pill(x + 32, y + 2, pick(ACT.attack)) : ''), 0, !!D.war);
    if (near(c.cell) && !war) put(`h${c.cell}`, c.cell, 32, 32, (x, y) => colonyPlate(c, x + 32, y + 54), 3000);
  }
  const ships = new Map<number, number>();
  D.players.forEach((p, i) => {
    const mine = i === me;
    if (p.ship >= 0) {
      const s = sp[`cell:${p.ship}`], hit = s?.attack && !mine, k = ships.get(p.ship) ?? 0, d = k * 12; ships.set(p.ship, k + 1);
      put(`s${i}`, p.ship, 32 + d, 32 + d, (x, y) => (hit ? halo(x + 32, y + 32, 16) : '') + dot(x + 32 + d, y + 32 + d, 16, p.color, shape('ship')) + (p.damage ? `<text x="${x + 46 + d}" y="${y + 24 + d}" font-size="15" font-weight="800" fill="#ff6a52" stroke="#1c2a2a" stroke-width="3" paint-order="stroke">−${p.damage}</text>` : '') + (hit ? pill(x + 32, y + 62, pick(ACT.attack)) : ''), 5);
      if (near(p.ship) && !hit && !(S.card && mine)) put(`hs${i}`, p.ship, 32, 32, (x, y) => cargoPlate(i, x + 32, y + 50), 3000);
    }
    // Infantry in a colony sits on the corner of its square.
    if (typeof p.inf === 'number') { const c = colonyAt(p.inf), s = sp[`cell:${p.inf}`], hit = s?.attack && !mine && !c, a = c ? 10 : 32, b = c ? 54 : 32; put(`i${i}`, p.inf, 32, 32, (x, y) => (hit ? halo(x + a, y + b, 12) : '') + dot(x + a, y + b, 12, p.color, shape('pawn')) + (hit ? pill(x + 32, y + 60, pick(ACT.attack)) : ''), 6); }
  });
}
/* ---- The Royal Army: when the war begins it lands colony by colony, a ship off the coast and one soldier at a time on the land around ---- */
type Landing = { siege: number; cell: number; ship: boolean };
const ARMY: { key: string; plan: Landing[]; shown: number; timer: number } = { key: '', plan: [], shown: 0, timer: 0 };
/** The cells around `c`, clockwise from the top left, that are on the map. */
const around = (c: number) => { const x = c % W, y = Math.floor(c / W), h = D.terrain.length / W; return [[-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0]].filter(([a, b]) => x + a! >= 0 && x + a! < W && y + b! >= 0 && y + b! < h).map(([a, b]) => c + a! + b! * W); };
/** Where each ship and soldier goes, in the order they land: for each besieged colony its ship, then its soldiers round the free land next to it. */
function landings(): Landing[] {
  const plan: Landing[] = [], busy = (c: number) => colonyAt(c) || settlementAt(c);
  D.war!.sieges.forEach((x, siege) => {
    const near = around(x.cell), land = near.filter((c) => D.terrain[c] && D.terrain[c] !== 'ocean'), free = land.filter((c) => !busy(c)), sea = near.find((c) => D.terrain[c] === 'ocean');
    const ring = free.length ? free : land.length ? land : [x.cell];
    if (sea !== undefined && x.cubes) plan.push({ siege, cell: sea, ship: true });
    for (let k = 0; k < x.cubes; k++) plan.push({ siege, cell: ring[k % ring.length]!, ship: false });
  });
  return plan;
}
/** Starts the landing when the war is new and the map is in view; once the game is over (or loaded at war) it is all there at once. */
function muster() {
  // No war (a new game, or Undo back before it): no army on the map.
  const w = D.war; if (!w) { clearTimeout(ARMY.timer); Object.assign(ARMY, { key: '', plan: [], shown: 0, timer: 0 }); return; }
  const key = `${Sim.s.seed} ${w.tactic} ${w.pool} ${w.sieges.length}`;
  if (key !== ARMY.key) { ARMY.key = key; ARMY.plan = landings(); ARMY.shown = D.over || Sim.replay ? ARMY.plan.length : 0; clearTimeout(ARMY.timer); ARMY.timer = 0; }
  if (ARMY.shown >= ARMY.plan.length || ARMY.timer || X.reports.length || S.view !== 'map' || document.body.classList.contains('titled')) return;
  const step = () => {
    const next = ARMY.plan[ARMY.shown], prev = ARMY.plan[ARMY.shown - 1];
    // A new colony: the camera goes there first.
    if (next && next.siege !== prev?.siege) B.stage.look(D.war!.sieges[next.siege]!.cell + W);
    ARMY.shown++; draw();
    const after = ARMY.plan[ARMY.shown], cubes = D.war!.sieges[next?.siege ?? 0]?.cubes ?? 1;
    ARMY.timer = after ? window.setTimeout(step, after.siege !== next?.siege ? 650 : Math.max(35, Math.min(140, 1800 / cubes))) : 0;
  };
  ARMY.timer = window.setTimeout(step, 500);
}
/** A click or Esc while the army lands puts the rest down at once. */
const allAshore = () => { if (!ARMY.timer) return; clearTimeout(ARMY.timer); ARMY.timer = 0; ARMY.shown = ARMY.plan.length; draw(); };
addEventListener('pointerdown', allAshore, true); addEventListener('keydown', (e) => { if (e.key === 'Escape') allAshore(); }, true);
/** The soldiers on one cell, back rows first; the one that just landed drops in. */
function squad(n: number, x: number, y: number, fresh: boolean) {
  const rows = Math.ceil(n / 3), gap = Math.min(8, 30 / rows), out: string[] = [];
  for (let j = 0; j < n; j++) { const row = Math.floor(j / 3), col = j % 3, cx = x + 14 + col * 18 + (row % 2 ? 6 : 0), fy = y + 24 + row * gap; out.push(`<g${fresh && j === n - 1 ? ' class="landing"' : ''}>${SVG(cx - 16, fy - 28, 32, REDCOAT)}</g>`); }
  return out.join('');
}
const REDCOAT = Sprite.redcoat(), REFSHIP = Sprite.refShip();
/** Everything that stands on the map now. */
function things(sp: Spaces) {
  const o: Thing[] = [], lift = !!S.card;
  const glow = (x: number, y: number) => `<ellipse cx="${x}" cy="${y}" rx="33" ry="13" fill="#fff08a" fill-opacity=".25" stroke="#fff08a" stroke-width="4"/>`, own = (x: number, y: number, r = 25, on = false) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 0.36}" fill="none" stroke="${on ? '#fff08a' : '#fff'}" stroke-width="${on ? 4.500 : 3.400}"/>`;
  // In a move, or picked with an agent in hand, the piece to move has a yellow ring.
  const moving = D.move?.player === me && D.pending?.kind === 'move' && !Sim.busy ? B.moving().actor : S.card ? S.actor : null;
  const put = (id: string, c: number, dx: number, dy: number, html: (x: number, y: number) => string, z = 0, hit = false) => { if (shown && shown[c] === '0') return; const [x, y] = at(c); o.push({ id, x: x + dx, y: y + dy, z: Math.round(y + dy + z), hit, html: html(x, y) }); };
  // What lies on land that is still being painted waits for it.
  const near = (c: number) => S.hov === c || S.look === c || S.over === `cell:${c}`;
  if (far) overview(sp, put, near); else {
  // A wreck is drawn smaller than a ruin, with the same centre and bottom.
  // Its overview sign, small, at the bottom of the cell: what is left behind is a place to visit, not scenery.
  for (const [c, k] of Object.entries(D.poi)) put(`p${c}`, +c, 32, 50, (x, y) => (k === 'ruin' ? SVG(x + 4, y + 2, 56, Sprite.ruin(+c)) : SVG(x + 10, y + 14, 44, Sprite.wreck(+c))) + hex(x + 32, y + 56, 7, shape(k)));
  // Plates with numbers only for the cell under the pointer or the clicked one; at rest a colony shows whose it is.
  // A village grows with its people: 5 is a little larger than a cell's picture, 1 about two thirds of it. Its ally is told in its note and in the overview.
  for (const v of D.settlements) if (v.alive) { const k = 0.58 + 0.1 * v.pop, s = sp[`cell:${v.cell}`], on = s?.village || s?.attack, acts = on ? [...new Set((s.options ?? []).map((q) => pick(ACT[q.a] || ['', ''])))].join(' / ') : ''; put(`v${v.cell}`, v.cell, 32, 56, (x, y) => (on ? glow(x + 32, y + 50) : '') + SVG(x + 32 - 32 * k, y + 53 - 57 * k, 64 * k, Sprite.village(v)) + (v.hostility >= D.settings.activation.raidMinHostility ? alarm(x + 32 + 16 * k, y + 53 - 3 * k) : '') + (on ? pill(x + 32, y + 64, acts) : '')); if (!on && near(v.cell)) put(`h${v.cell}`, v.cell, 32, 56, (x, y) => count(v, x + 32, y + 57), 3000); }
  for (const c of D.colonies) { const s = sp[`cell:${c.cell}`]; put(`c${c.cell}`, c.cell, 32, 56, (x, y) => (s?.attack ? glow(x + 32, y + 50) : '') + SVG(x - 2, y - 6, 68, Sprite.colony(c)) + (warPlate(c, 0, 0) ? '' : roundel(x + 20, y + 52, c.owner, 24)) + (s?.attack ? pill(x + 32, y - 12, pick(ACT.attack)) : '')); /* In the war its plate stands over the soldiers around it. */ if (warPlate(c, 0, 0)) put(`w${c.cell}`, c.cell, 32, 56, (x, y) => warPlate(c, x, y)!, 2500, true); if (near(c.cell) && !warPlate(c, 0, 0)) put(`h${c.cell}`, c.cell, 32, 56, (x, y) => colonyPlate(c, x + 32, y + 57), 3000); }
  D.players.forEach((p, i) => {
    const mine = i === me;
    if (p.ship >= 0) { const s = sp[`cell:${p.ship}`], hit = s?.attack && !mine; put(`s${i}`, p.ship, 32, 54, (x, y) => (hit ? glow(x + 32, y + 52) : mine ? own(x + 32, y + 54, 30, moving === 'ship') : '') + tok(mine, p.ship, SVG(x, y - 3, 64, Sprite.ship(i))) + (p.damage ? `<text x="${x + 10}" y="${y + 14}" font-size="17" font-weight="800" fill="#ff6a52" stroke="#1c2a2a" stroke-width="3" paint-order="stroke">−${p.damage}</text>` : '') + (hit ? pill(x + 32, y + 66, pick(ACT.attack)) : '')); if (near(p.ship) && !hit && !(S.card && mine)) put(`hs${i}`, p.ship, 32, 54, (x, y) => cargoPlate(i, x + 32, y + 58), 3000); }
    // With an agent in hand the player's own ship shows no cargo plate under the pointer: it would cover the move chip.
    // Infantry is drawn a little smaller than its 64-unit picture, with its feet where they were.
    if (typeof p.inf === 'number') { const at = p.inf, c = colonyAt(at), s = sp[`cell:${at}`], hit = s?.attack && !mine && !c; put(`i${i}`, at, c ? 6 : 32, 58, (x, y) => (hit ? glow(x + 32, y + 54) : mine ? own(x + (c ? 6 : 32), y + (c ? 52 : 57), c ? 14 : 16, moving === 'infantry') : '') + tok(mine, at, SVG(x + (c ? -18 : 5), y + 9, c ? 48 : 54, Sprite.infantry(i))) + (hit ? pill(x + 32, y + 68, pick(ACT.attack)) : ''), 2); }
  });
  muster();
  const men = new Map<number, number>(), last = ARMY.plan[ARMY.shown - 1];
  for (const l of ARMY.plan.slice(0, ARMY.shown)) { if (l.ship) put(`R${l.siege}`, l.cell, 32, 54, (x, y) => SVG(x, y - 3, 64, REFSHIP), 5); else men.set(l.cell, (men.get(l.cell) ?? 0) + 1); }
  for (const [c, n] of men) put(`r${c}`, c, 32, 60, (x, y) => squad(n, x, y, !!ARMY.timer && last?.cell === c && !last.ship), 1);
  }
  if (lift) for (const [id, s] of Object.entries(sp)) {
    const c = +id.slice(5);
    // What a cell gives to gather: a chip for each good, side by side, each a button of its own (`gc:`); the one under the pointer is lit.
    if (s.gather) { const best = s.gather, dy = tokenAt(c) || colonyAt(c) ? 14 : 34, cw = 38, gap = 3, w = best.length * cw + (best.length - 1) * gap; put(`g${c}`, c, 32, dy, (x, y) => best.map((b, i) => { const gid = `gc:${c}:${b.icon}`, x0 = x + 32 - w / 2 + i * (cw + gap); return `<g class="gchip" data-space="${gid}"><rect x="${x0}" y="${y + dy - 13}" width="${cw}" height="27" rx="13.500" fill="${S.over === gid ? '#fff08a' : '#f7f1e1'}"/><svg x="${x0 + 4}" y="${y + dy - 9}" width="17" height="17" viewBox="0 0 24 24">${shape(Places.ico(b.icon))}</svg><text x="${x0 + 23}" y="${y + dy + 6}" font-size="16" font-weight="800" fill="#1c2a2a">${b.n}</text></g>`; }).join(''), 2000); }
    // The Found label is a button of its own: a click on it founds, whatever cell it is drawn over.
    else if (s.found) put(`g${c}`, c, 32, 14, (x, y) => `<g class="gchip" data-space="found">${pill(x + 32, y + 6, t('act.found'))}</g>`, 2000);
    // The ship and the pawn carry a move chip, with the agent's points, until one is picked: then its ways are the chips. A click on the chip picks the piece, as one on the piece does.
    if (s.own && !S.actor) { const n = Places.points(S.card!), dy = 66; put(`m${c}${s.own}`, c, 32, dy, (x, y) => `<g class="gchip" data-space="${id}"><rect x="${x + 32 - 24}" y="${y + dy - 13}" width="48" height="27" rx="13.500" fill="${S.over === id ? '#fff08a' : '#f7f1e1'}"/><svg x="${x + 32 - 19}" y="${y + dy - 9}" width="17" height="17" viewBox="0 0 24 24" color="#1c2a2a">${shape('move')}</svg><text x="${x + 32 + 1}" y="${y + dy + 6}" font-size="16" font-weight="800" fill="#1c2a2a">${n}</text></g>`, 2000); }
  }
  // The advisor's suggestions, numbered as in its list, on the cells they are about (two on one cell side by side).
  S.advised.forEach((c, i) => { if (c < 0) return; const k = S.advised.slice(0, i).filter((x) => x === c).length, cx = 16 + k * 26; put(`ad${i}`, c, cx, 14, (x, y) => `<circle cx="${x + cx}" cy="${y + 14}" r="12" fill="#e8c35a" stroke="#1c2a2a" stroke-width="2.500"/><text x="${x + cx}" y="${y + 20}" text-anchor="middle" font-size="16" font-weight="800" fill="#1c2a2a">${i + 1}</text>`, 3500); });
  // Agents stay where they were placed until the round ends.
  const home = Places.homes()[0]?.cell; fid = 0;
  if (home !== undefined) Sim.placed.filter((p) => p.space?.startsWith('lot:') || p.space?.startsWith('build:') || p.space === `cell:${home}`).forEach((p, i) => put(`a${p.card}`, home, 60 + i * 27, 18, (x, y) => face(x + 60 + i * 27, y + 4, p.card, 14), 1000));
  for (const p of Sim.placed) if (p.space?.startsWith('cell:') && p.space !== `cell:${home}`) put(`a${p.card}`, +p.space.slice(5), 50, 60, (x, y) => face(x + 50, y + 50, p.card, 14), 1000);
  return o;
}
/** A thin pale outline, so that a bare pictogram reads on water and on land alike. */
/** Where a colony can be founded: a stake in the ground with a waving swallowtail pennant in the player's colour, its shadow at the foot. */
const siteFlag = (x: number, y: number, faint = false) => {
  const c = D.players[me]?.color ?? '#c9a43a';
  return `<g class="site${faint ? ' far' : ''}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)})"><ellipse cx="0" cy="12" rx="5" ry="1.800" fill="#0005"/>`
    + `<path d="M0 12V-10" stroke="#2b1a0c" stroke-width="2.400" stroke-linecap="round"/><path d="M0 12V-10" stroke="#8a5a2b" stroke-width="1" stroke-linecap="round"/>`
    + `<path d="M1-9.500q4-2 7.500 0t7 0l-2.800 4.300 2.800 4.300q-3.500 2-7 0t-7.500 0Z" fill="${c}" stroke="#fff" stroke-width="1.100" stroke-linejoin="round"/>`
    + `<path d="M1-9.500q4-2 7.500 0t7 0l-2.800 4.300 2.800 4.300q-3.500 2-7 0t-7.500 0Z" fill="url(#billow)" opacity=".6"/>`
    + `<circle cx="0" cy="-10.600" r="1.600" fill="#e8c35a" stroke="#2b1a0c" stroke-width=".7"/></g>`;
};
const HALO = '<defs><filter id="halo" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur in="SourceAlpha" stdDeviation=".65"/><feComponentTransfer result="d"><feFuncA type="linear" slope="60" intercept="-1.36"/></feComponentTransfer><feFlood flood-color="#f7f1e1" flood-opacity=".9"/><feComposite in2="d" operator="in"/><feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>';
$('defs').innerHTML = DEFS + HALO;
/** An element on the map and the thing it last showed. */
interface Shown { el: HTMLDivElement; q?: Thing; gone?: number }
const layer = document.querySelector<HTMLElement>('.sprites')!, paths = document.querySelector<SVGSVGElement>('svg.paths')!, above = document.querySelector<SVGSVGElement>('svg.paths.high')!, sprites = new Map<string, Shown>();
/** Keeps the elements in step with the game. Only what changed is drawn again. */
function draw(fade = false) {
  resize();
  // A new map: nothing stands on it until its terrain is painted (see `land`).
  if (`${Sim.s.seed} ${W}` !== painted) bare(true);
  const now = new Set<string>();
  for (const q of things(Places.spaces(S.card))) {
    now.add(q.id);
    let e = sprites.get(q.id);
    if (!e) { e = { el: document.createElement('div') }; e.el.className = fade ? 'sp in' : 'sp'; e.el.dataset.thing = q.id.replace('~', ''); layer.append(e.el); sprites.set(q.id, e); }
    else if (e.gone) { clearTimeout(e.gone); e.gone = undefined; e.el.classList.remove('out'); }
    const was = e.q;
    if (was?.html !== q.html || was.x !== q.x || was.y !== q.y) e.el.innerHTML = `<svg viewBox="${q.x - 50} ${q.y - 66} 100 100" width="200" height="200">${q.html}</svg>`;
    if (was?.z !== q.z) e.el.style.zIndex = String(q.z);
    if (was?.hit !== q.hit) e.el.style.pointerEvents = q.hit ? 'auto' : 'none';
    e.q = q;
  }
  // Between the overview and the pictures, what leaves fades out (still following the map) while what comes fades in.
  for (const [id, e] of sprites) if (!now.has(id) && !e.gone) { if (fade) { e.el.classList.add('out'); e.gone = window.setTimeout(() => { e.el.remove(); sprites.delete(id); }, 400); } else { e.el.remove(); sprites.delete(id); } }
  place();
}
/** Puts every element where its point of the map is on the screen now. */
function place() {
  if (!cam) return;
  // Zoomed far out or back in: everything is drawn again, as signs or as pictures.
  const f = cam.get()[2] < whole() * FAR;
  if (f !== far) { far = f; document.querySelector('.map-stage')!.classList.toggle('far', far); draw(true); return; }
  haze();
  for (const { el, q } of sprites.values()) if (q) { const [x, y, s] = cam.point(q.x, q.y); el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) scale(${(s / 2).toFixed(4)})`; }
  reach(); bubble();
}
/** Decisions answered by clicking a cell of the map. */
export const PICK = new Set(['startCell', 'freeColony', 'colonyWater', 'refuge']);
/** Every cell where the player could found a colony, wherever it is: worked out once for each moment of the game, as the sea passage is a search. */
let allSites = { key: '', cells: [] as number[] };
function everySite(): number[] {
  const key = `${Sim.s.log.length}:${me}`;
  if (allSites.key !== key) {
    const can = P.inf !== 'europe' && D.colonies.filter((c) => c.owner === me).length < D.settings.colony.max;
    allSites = { key, cells: can ? D.open.flatMap((o, c) => (o && !map.colonyProblem(Sim.s, c) ? [c] : [])) : [] };
  }
  return allSites.cells;
}
/* Where the ship (white, on water) and the infantry (warm, on land) can go, and the closed land to explore. */
function reach() {
  const mv = D.pending?.kind === 'move' && !Sim.busy ? B.moving() : null;
  // A decision that is answered by a cell on the map (where the ship starts, a free colony, a refuge): its cells are marked.
  const pick = PICK.has(Sim.kind() ?? '') ? new Set(Sim.legal().map((c) => c.cell).filter((c): c is number => typeof c === 'number')) : null;
  if (!S.card && !mv && !pick) { if (paths.innerHTML) paths.innerHTML = ''; if (above.innerHTML) above.innerHTML = ''; return; }
  // Until the map is laid out (a game opened straight into a move), its points are not known yet: drawn on the next frame that has them.
  if (!Number.isFinite(B.stage.point(0, 0)[0])) return;
  const sp = S.card ? Places.spaces(S.card) : {}, pt = (x: number, y: number) => B.stage.point(x, y).slice(0, 2).map((v) => v.toFixed(1)).join(' '), quad = (c: number, q = 0) => { const [x, y] = at(c); return `M${pt(x + q, y + q)}L${pt(x + 64 - q, y + q)}L${pt(x + 64 - q, y + 64 - q)}L${pt(x + q, y + 64 - q)}Z`; };
  const sea = new Set<number>(), foot = new Set<number>(), closed = new Set<number>();
  if (pick) for (const c of pick) sea.add(c);
  else if (mv) { for (const [c, n] of mv.ways) (n.foot ? foot : sea).add(c); for (const f of mv.frags) D.frag.forEach((x, c) => { if (x === f) closed.add(c); }); }
  else for (const [id, s] of Object.entries(sp)) if (id.startsWith('cell:')) { if (s.foot) foot.add(+id.slice(5)); else if (s.sea) sea.add(+id.slice(5)); if (s.options?.some((q) => q.frag !== undefined)) closed.add(+id.slice(5)); }
  const area = (set: Set<number>, cls: string) => { if (!set.size) return ''; let d = ''; const line = (a: number, b: number, c: number, e: number) => `M${pt(a, b)}L${pt(c, e)}`; for (const c of set) { const [x, y] = at(c); if (!set.has(c - W)) d += line(x, y, x + 64, y); if (!set.has(c + W)) d += line(x, y + 64, x + 64, y + 64); if (c % W === 0 || !set.has(c - 1)) d += line(x, y, x, y + 64); if (c % W === W - 1 || !set.has(c + 1)) d += line(x + 64, y, x + 64, y + 64); } return `<path class="${cls} area" d="${[...set].map((c) => quad(c)).join('')}"/><path class="${cls} rim" d="${d}"/>`; };
  // The cell under the pointer: the way there, or the closed land it would explore.
  const over = S.over ?? '', h = over.startsWith('cell:') ? +over.slice(5) : null, way = h === null ? undefined : mv?.ways.get(h);
  const o: Partial<Opt>[] | null | undefined = h === null ? null : pick ? (pick.has(h) ? [{}] : null) : mv ? (way ? [{ path: way.path }] : closed.has(h) ? [{}] : null) : sp[over]?.options;
  const go = o?.find((q) => q.path?.length), inf = typeof P.inf === 'number' ? P.inf : P.ship, from = mv ? (mv.actor === 'ship' ? P.ship : inf) : go?.a === 'moveInfantry' ? inf : P.ship;
  const sites = mv ? (D.colonies.filter((c) => c.owner === me).length < D.settings.colony.max ? [...mv.ways].filter(([c, n]) => n.foot && !map.colonyProblem(Sim.s, c)).map(([c]) => c) : []) : Object.entries(sp).filter(([id, s]) => id.startsWith('cell:') && s.site).map(([id]) => +id.slice(5)), flag = (c: number, faint = false) => { const [x, y] = at(c), [a, b2] = B.stage.point(x + 50, y + 16); return siteFlag(a, b2, faint); };
  // The closed land to explore is marked over the clouds, a tile at a time, each with a spyglass; the tile under the pointer is lit whole.
  const tile = h !== null && closed.has(h) ? D.frag[h] : null, hit = o?.length && h !== null && tile === null && !sp[over]?.own ? `<path class="aim" d="${quad(h, 4)}"/>` : '', up = h !== null && !D.open[h];
  const tiles = (mv?.frags ?? [...new Set([...closed].map((c) => D.frag[c]))]).map((f) => { const cells = new Set<number>(); D.frag.forEach((x, c) => { if (x === f) cells.add(c); }); return { f, cells }; });
  const glass = ({ f, cells }: { f: number; cells: Set<number> }) => { let sx = 0, sy = 0; for (const c of cells) { const [x, y] = at(c); sx += x + 32; sy += y + 32; } const [a, b] = B.stage.point(sx / cells.size, sy / cells.size), on = f === tile, r = on ? 17 : 14, k = D.settings.move.explore;
    // Each spyglass is a button named Explore; on the tile under the pointer it also shows what exploring costs.
    return `<g class="glass${on ? ' on' : ''}" transform="translate(${a.toFixed(1)} ${b.toFixed(1)})"><circle r="${r}"/><svg x="${-r * 0.6}" y="${-r * 0.6}" width="${r * 1.2}" height="${r * 1.2}" viewBox="0 0 24 24">${shape('explore')}</svg>${on ? `<g class="due" transform="translate(${r * 0.78} ${-r * 0.78})"><circle r="8.500"/><text y="3.800">${k}</text></g>` : ''}${tag(t('board.explore'), r + 13)}</g>`; };
  above.innerHTML = tiles.map(({ f, cells }) => area(cells, f === tile ? 'closed on' : 'closed')).join('') + tiles.map(glass).join('') + (up ? hit : '');
  // The way: a line from the piece to the cell, with each step's points on the cells it passes; on the cell it ends, what it costs in all and the points left after.
  const w = mv ? way : go ? Places.wayOf(go as Opt) : undefined, line = go?.path ? [from, ...go.path].map((c: number) => { const [x, y] = at(c); return pt(x + 32, y + 32); }) : null;
  const end = line && w ? `<g class="goal" transform="translate(${line[line.length - 1]})"><circle r="13"/><text y="5">${w.costs.reduce((n, k) => n + k, 0)}</text>${rest(w.left, 26)}</g>` : '';
  // Where the ship starts: the cell under the pointer is lit and named.
  const start = pick && h !== null && pick.has(h) && Sim.kind() === 'startCell' ? (() => { const [x, y] = at(h), [a, b2] = B.stage.point(x + 32, y + 32); return `<path class="aim start" d="${quad(h, 2)}"/><g transform="translate(${a.toFixed(1)} ${b2.toFixed(1)})">${tag(t('board.start_here'), 0)}</g>`; })() : '';
  // In any move, or with a piece picked to move, every place for a colony is flagged: those this move reaches bright, the rest faint.
  const near = new Set(sites), far = mv || S.actor ? everySite().filter((c) => !near.has(c)) : [];
  // Europe, where the ship sells, hires and is repaired, is lit apart from the open sea, and named under the pointer: the map's last row is not it.
  const eu = new Set([...sea].filter((c) => D.zone[c] === 'europe')), open = new Set([...sea].filter((c) => !eu.has(c)));
  const europe = !start && h !== null && eu.has(h) && !pick ? (() => { const [x, y] = at(h), [a, b2] = B.stage.point(x + 32, y - 2); return `<g transform="translate(${a.toFixed(1)} ${b2.toFixed(1)})">${tag(t('places.europe_here'), 0)}</g>`; })() : '';
  paths.innerHTML = area(open, 'sea') + area(eu, 'sea eu') + area(foot, 'foot') +(start || (up ? '' : hit)) + europe + far.map((c) => flag(c, true)).join('') + sites.map((c) => flag(c)).join('') + (line ? `<polyline points="${line.join(',')}" class="way-under"/><polyline points="${line.join(',')}" class="way"/>` : '') + cost(w) + end;
}
/* What the way costs: each step's points in a small circle in the middle of the cell it passes; the cell it ends on shows the whole cost instead. */
function cost(w: Way | undefined) {
  if (!w?.path.length) return '';
  const spot = (c: number) => { const [x, y] = at(c), [a, b] = B.stage.point(x + 32, y + 32); return `translate(${a.toFixed(1)} ${b.toFixed(1)})`; };
  return w.path.slice(0, -1).map((c, i) => `<g class="pace" transform="${spot(c)}"><circle r="8"/><text y="3.800">${w.costs[i]}</text></g>`).join('');
}
/** A small tag `dy` below a mark on the map: the points left after a move, or what the mark does. */
const tag = (s: string, dy: number) => { const w = s.length * 6.4 + 16; return `<g class="rest" transform="translate(0 ${dy})"><rect x="${-w / 2}" y="-9" width="${w}" height="18" rx="9"/><text y="4">${s}</text></g>`; };
const rest = (n: number, dy: number) => tag(t('board.left', { n }), dy);
/** What the pointer over cell `c` would do in a move, said in the bubble by it: the points it costs of those left, or null. */
function tip(c: number): string | null {
  const m = B.moving(), w = m.ways.get(c), ship = m.actor === 'ship';
  // The points are on the cell itself; the bubble only names what is not plain going there, and the land the pawn steps on.
  const tr = D.open[c] ? D.terrain[c] : undefined, ter = tr ? cap(pick(D.names.terrain[tr])) : '';
  if (w) return w.foot && ship ? `<b>${t('places.land_infantry')}</b> ${ter}${siteYields(c)}` : !ship && ter ? `<b>${ter}</b>${siteYields(c)}` : null;
  const other = ship ? (typeof P.inf === 'number' ? P.inf : null) : P.ship;
  if (other === c && B.canPick(ship ? 'infantry' : 'ship')) return `<b>${t(ship ? 'board.use_pawn' : 'board.use_ship')}</b>`;
  // A flag out of this move's reach still tells what its land would give.
  return everySite().includes(c) ? `<b>${ter}</b>${siteYields(c)}` : null;
}
/** What a colony at `c` could gather, as a line for the bubble: for each resource the most one gathering takes from its cell or the open cells around it,
 * before talents (cells are not used up, so the best cell is what counts); a place with no timber says so, as buildings need it. Empty where no colony can stand. */
function siteYields(c: number): string {
  if (!everySite().includes(c)) return '';
  const def = Sim.s.def, cells = [c, ...map.nb(Sim.s, c)].filter((x) => D.open[x] && D.zone[x] === 'map' && (x === c || (!colonyAt(x) && !settlementAt(x))));
  const best = (r: string) => Math.max(0, ...cells.map((x) => { const tr = D.terrain[x]; return (tr && def.terrain[tr].yields.includes(r as never) ? 1 : 0) + (D.bonus[x] === r ? 1 : 0); }));
  const got = (['food', 'timber', 'crops', 'silver'] as const).map((r) => [r, best(r)] as const);
  // Settlements angry enough to raid that would have this colony as their nearest: their raids (and war parties) would come here.
  const raiders = [...new Set(D.settlements.filter((v) => v.alive && v.hostility >= D.settings.activation.raidMinHostility && D.colonies.every((k) => map.distance(Sim.s, v.cell, c) < map.distance(Sim.s, v.cell, k.cell))).map((v) => pick(D.names.tribes[v.tribe])))];
  return `<span class="sy">${got.map(([r, n]) => `<span class="${n ? '' : 'no'}">${icon(r, 18)}${n || '–'}</span>`).join('')}</span>${got[1][1] ? '' : `<small class="st">${t('board.site_no_timber')}</small>`}${raiders.length ? `<small class="st">${icon('hostility', 14)}${t('scenes.raids_by', { tribes: raiders.join(', ') })}</small>` : ''}`;
}
/* Bonus resources lie on the ground: painted once into their own layer of the map. */
let grounded = '';
function ground() {
  resize();
  const key = D.open.map((x, c) => (x && D.bonus[c] ? `${c}${colonyAt(c) || settlementAt(c) ? 'x' : ''}` : '')).join(''); if (grounded === key) return; grounded = key;
  const img = new Image(), c = document.querySelector<HTMLCanvasElement>('canvas.ground')!;
  img.onload = () => { c.width = c.height = SIZE() * 2; c.getContext('2d')!.drawImage(img, 0, 0); URL.revokeObjectURL(img.src); };
  img.src = URL.createObjectURL(new Blob([Bonus.picture(D, at, SIZE())], { type: 'image/svg+xml' }));
}
/** The grid shows while the advisor's suggestions are open too: they name cells by it. */
const gridShown = () => B.grid || S.advised.some((c) => c >= 0);
/* The outer ring of cells is Europe: fine hatching that fades into the open sea, with a thin line on the inner side. Painted once. */
let edged = '';
async function edge() {
  resize();
  const grid = gridShown();
  const key = `${lang()} ${grid} ${W}`; if (edged === key) return; edged = key;
  await document.fonts.load('700 24px "Alegreya SC"', t('europe'));
  const c = document.querySelector<HTMLCanvasElement>('canvas.edge')!, k = 2, S = SIZE(); c.width = c.height = S * k;
  const g = c.getContext('2d')!, h = document.createElement('canvas'), q = h.getContext('2d')!; g.scale(k, k); h.width = 8; h.height = 13 * k;
  q.fillStyle = '#f6e2ae'; q.fillRect(0, 5.8 * k, 8, 1.35 * k);
  const p = g.createPattern(h, 'repeat')!; p.setTransform(new DOMMatrix().rotate(38).scale(1 / k));
  const ring = (a: number, r: number, w: number, style: string | CanvasPattern, alpha: number) => { g.globalAlpha = alpha; g.strokeStyle = style; g.lineWidth = w; g.beginPath(); g.roundRect(a, a, S - a * 2, S - a * 2, r); g.stroke(); };
  // The one cell grid, in the plane above the clouds, so that everything on the map (land, clouds, marks) is seen against the same lines.
  const l = document.querySelector<HTMLCanvasElement>('canvas.grid')!; l.width = l.height = grid ? S * k : 0;
  if (grid) { const e = l.getContext('2d')!; e.scale(k, k); e.globalAlpha = 0.2; e.strokeStyle = '#fff'; e.beginPath(); for (let i = 64; i < S; i += 64) { e.moveTo(i, 0); e.lineTo(i, S); e.moveTo(0, i); e.lineTo(S, i); } e.stroke(); }
  for (let i = 0; i < 30; i++) { const a = 62 - i * 2, m = (1 - i / 30) ** 0.9; ring(a, 29 + i, 2.1, p, 0.46 * m); ring(a, 29 + i, 2.1, '#bfe3ea', 0.06 * m); }
  ring(64, 28, 1.7, '#f6dfa4', 0.72);
  g.globalAlpha = 0.72; g.font = '700 24px "Alegreya SC"'; g.letterSpacing = '6px'; g.textAlign = 'center'; g.fillStyle = '#fbeecb'; g.lineJoin = 'round'; g.lineWidth = 8; g.strokeStyle = '#124468';
  const word = (x: number, y: number, a: number) => { g.save(); g.translate(x, y); g.rotate(a); g.strokeText(t('europe'), 0, 0); g.fillText(t('europe'), 0, 0); g.restore(); };
  word(S / 2, S - 21, 0); word(40, S / 2, -Math.PI / 2); word(S - 40, S / 2, Math.PI / 2);
  // With the grid, the names of columns (letters) and rows (numbers) on all four sides, in the outer part of Europe's ring, as cells are named elsewhere:
  // the ring is counted too, as the ship stands on its cells, so its top left corner is A1.
  if (grid) {
    // Quiet: small and faint, to be found when looked for, not to draw the eye.
    g.globalAlpha = 0.45; g.font = '700 14px "Alegreya SC"'; g.letterSpacing = '0px'; g.textBaseline = 'middle';
    for (let i = 0; i < W; i++) {
      const a = column(i), n = String(i + 1), m = (i + 0.5) * 64;
      g.fillText(a, m, 11); g.fillText(a, m, S - 11); g.fillText(n, 11, m); g.fillText(n, S - 11, m);
    }
  }
}
/** The box about the clicked cell follows it on the screen. */
function bubble() { const c = S.look; if ($('look').hidden || c === null) return; const [x, y] = B.stage.point(((c % W) + 0.5) * 64, (Math.floor(c / W) + 0.1) * 64); $('look').style.left = `${Math.min(innerWidth - 130, Math.max(130, x))}px`; $('look').style.top = `${Math.max(200, y)}px`; }
/** The open sea around the map, a wide square centred on it. */
const SEA = 4608;
function sea() {
  const c = document.querySelector<HTMLCanvasElement>('canvas.sea')!, o = `${-(SEA - SIZE()) / 2}px`;
  c.style.left = c.style.top = o;
  void drawSea(c, SEA, 2 / 3).then((bg) => { document.querySelector<HTMLElement>('.map-stage')!.style.background = bg; });
}
/** Fit the board to the width of the game now loaded: the plane, the sea around it, and the pictures drawn for its size. Cheap when nothing changed. */
function resize(first = false) {
  if (!syncWidth() && !first) return;
  for (const p of document.querySelectorAll<HTMLElement>('.map-inner,.map-over')) p.style.width = p.style.height = `${SIZE()}px`;
  sea();
  // Drawn again for the new size the next time they are asked for.
  if (!first) { grounded = '!'; edged = ''; }
}
resize(true);
/* The land is painted at full quality in one go: never a rough picture first. It holds the page for about a second on a new map (measured: 0.8–1.2 s, 1.7 s on Retina), which is the fastest way to the finished map. */
const SHARP = devicePixelRatio > 1 ? 2.2 : 1.6, plan = (k: number) => ({ K: k, tall: up(), seen: D.open.map((x) => (x ? 1 : 0)).join('') });
let drawing: Promise<unknown> = Promise.resolve(), drawn = '', shown: string | null = null;
/** The map whose terrain is painted (seed and width). Until a new map's terrain is fully painted, what stands on it is hidden, then fades in. */
let painted = '', hidden = false;
/** The loading screen (in index.html): it shows while a whole picture of the map is painted, since that holds the page for a moment. */
function loading(on: boolean) {
  // Only faded in and out, never removed, so that its swing keeps running on its own (see index.html).
  $('loading').classList.toggle('done', !on);
  if (!on) document.body.classList.remove('loading');
}
/** A new map: what stands on it waits, hidden, until its terrain is painted. */
const bare = (on: boolean) => { hidden = on; document.querySelector('.map-stage')!.classList.toggle('bare', on); if (on) loading(true); };
/** The whole picture being painted now, and when it is done: whoever asks for the same one again waits for it. */
let painting = '', painted$: Promise<void> = Promise.resolve();
const frame = () => new Promise((r) => requestAnimationFrame(() => setTimeout(r)));
/** Paint the land as the game now is. The whole map is painted once, explored or not, under the clouds: exploring (or closing again by Undo or a replay)
 * only redraws the clouds, at once. A new map, other trees, or `whole` paints the land again, in one go, behind the loading screen. */
async function land(whole = false) {
  resize();
  const map = `${Sim.s.seed} ${W}`;
  if (map !== painted) { painted = map; whole = true; bare(true); }
  const now = plan(SHARP), pic = `${map} ${now.tall}`;
  if (drawn === pic && !whole) { if (shown !== now.seen && !hidden) { shown = now.seen; clouds(); draw(); if (S.view === 'colony') paint(); } return; }
  drawn = pic;
  const key = pic;
  if (painting === key) return painted$; // already on its way
  painting = key;
  let done = () => {};
  painted$ = new Promise<void>((r) => { done = r; });
  await drawing;
  // A whole new picture holds the page for about a second: the loading screen shows first, unless the picture is at hand.
  if (drawn === pic && !isKept(now.K, pic)) { loading(true); await frame(); }
  if (drawn !== pic) { if (painting === key) painting = ''; done(); return; } // something newer is waiting
  if (S.view === 'colony') paint();
  const { terrain: t, poi } = Sim.s.map;
  drawing = drawRich(terrain, { ...now, seen: pic, truth: { terrain: t, poi } }); await drawing; shown = plan(SHARP).seen; clouds(); draw();
  if (painting === key) painting = '';
  if (drawn === pic) { bare(false); loading(false); }
  done();
  if (S.view === 'colony') paint();
}
/** Clouds over the closed cells, a little sharper than the land: drawn again only when what is open changes, and then only around the cells that changed. */
let clouded = '';
function clouds() {
  const now = shown ?? '', was = clouded; if (was === now) return; clouded = now;
  const changed = was.length === now.length ? [...now].map((v, c) => (v !== was[c] ? c : -1)).filter((c) => c >= 0) : [];
  const xs = changed.map((c) => c % W), ys = changed.map((c) => Math.floor(c / W));
  // Clouds thin out over less than a cell around the unknown.
  const box: [number, number, number, number] | null = changed.length ? [(Math.min(...xs) - 1) * 64, (Math.min(...ys) - 1) * 64, (Math.max(...xs) + 2) * 64, (Math.max(...ys) + 2) * 64] : null;
  drawClouds(document.querySelector<HTMLCanvasElement>('canvas.clouds')!, devicePixelRatio > 1 ? 2.6 : 2, box);
}
/** The piece picked to move (`actor`, the engine's token unless the other was picked): where it can still go, the closed fragments it could explore, and the legal choices; kept for the move, the piece and the length of the log. */
interface Moving { move: Move; n: number; actor: 'ship' | 'infantry'; ways: Map<number, Way>; frags: number[]; legal: Opt[] }
let moved: Moving | null = null, cam: Stage | null = null;
const B = {
  ground, view, VIEW, look,
  /** Lean as far as this while the tilt follows the zoom, whatever the person chose; null gives their choice back. */
  lean(x: number | null) { lean = x; if (cam) look(); }, draw, edge, land, bubble, terrain, tip, siteYields,
  /** The cell grid, with the names of columns and rows. */
  get grid() { return Options.grid; }, set grid(v: boolean) { Options.grid = v; keepOptions(); },
  /** Pan, zoom and tilt of the map, once it is open. */
  get stage(): Stage { if (!cam) throw new Error('the map is not open yet'); return cam; },
  /** Where the token on the move can still go, and what it could uncover. Only asked during a move, which always has its token and points. */
  moving(): Moving {
    const move = D.move!, actor = S.actor && B.canPick(S.actor) ? S.actor : move.token;
    if (moved?.move === move && moved.n === Sim.s.log.length && moved.actor === actor) return moved;
    const l: Opt[] = Sim.legal(), from = actor === 'ship' ? P.ship : P.inf;
    // The other piece explores as the engine would let it once it takes over the points.
    const frags = actor === move.token ? l.filter((c) => c.c === 'explore').map((c): number => c.frag) : move.points >= D.settings.move.explore && typeof from === 'number' ? map.explorable(Sim.s, from) : [];
    moved = { move, n: Sim.s.log.length, actor, ways: Places.ways(actor, move.points), frags, legal: l }; return moved;
  },
  /** Whether this piece may be picked to move now: the engine's token always, the other when it may take over the points. */
  canPick(k: 'ship' | 'infantry') { return D.move?.token === k || (k === 'infantry' ? typeof P.inf === 'number' : true) && Sim.legal().some((c) => c.c === 'switch'); },
  fit() { resize(); const a = view.auto ? 0 : view.tilt, S = SIZE(); B.stage.frame(0, 0, S, S, [ui(70) - a, 0, ui(150) - a * 3, 0]); },
  /** Brings a cell into the open part of the screen when the list of a picked agent's actions (left), the tutorial's tips (right) or the hand (bottom) hides it. */
  show(c: number) {
    const [mx, my] = at(c), fw = $('fw'), coach = $('coach'), top = ui(70), bottom = innerHeight - ui(150);
    const left = fw.innerHTML ? fw.getBoundingClientRect().right : 0, right = !coach.hidden && coach.classList.contains('east') ? coach.getBoundingClientRect().left : innerWidth;
    const where = () => B.stage.point(mx + CELL / 2, my + CELL / 2);
    let [px, py] = where();
    if (px > left + 40 && px < right - 40 && py > top && py < bottom) return;
    // The tilt bends the screen, so the map is moved a few times, each nearer.
    for (let k = 0; k < 4; k++) { const [x, y, z] = B.stage.get(); B.stage.set([x + (left + right) / 2 - px, y + (top + bottom) / 2 - py, z]); [px, py] = where(); }
  },
  /** The whole inner map between the top line and the hand. */
  /** A phone's screen (FR-U-22): the layout of phone.css. */
  phone: () => PHONE.matches,
  home() {
    resize();
    // A phone: the whole board in its room, seen from straight above (the far zoom has no tilt); the view's shift moves the plane, so it is taken back.
    if (PHONE.matches) { const f = onPhone(); B.stage.set([f.x, f.y - (view.shift / 100) * innerHeight, f.z]); return; }
    const z = Math.max(0.05, Math.min(innerWidth / 900, (innerHeight - ui(200)) / 715)), m = SIZE() / 2;
    B.stage.frame(m - innerWidth / 2 / z, m - innerHeight / 2 / z, m + innerWidth / 2 / z, m + innerHeight / 2 / z); const [x, , k] = B.stage.get(); B.stage.set([x, innerHeight / 2 - (m + 8) * k - 4, k]);
  },
  /** Opens the map. A window turned on its side or back frames the map again, and so does any new size on a phone, where the whole map is kept in view (FR-U-22). */
  open(onCell: (c: number | null, x: number, y: number) => void) { cam = stage(document.querySelector<HTMLElement>('.map-stage')!, { onMove: place, onCell, min: whole, max: 2.8, zoom: 1, center: 0 }); look(); B.home(); let wide = innerWidth > innerHeight; addEventListener('resize', () => { look(); if (wide !== innerWidth > innerHeight || PHONE.matches) { wide = innerWidth > innerHeight; B.home(); } }); },
};
export { B as Board };
