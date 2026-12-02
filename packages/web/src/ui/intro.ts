/* The opening film of a new game, rendered live on the GPU (src/film): the departure from an Old World port at dawn, the royal charter
 * written and sealed by candlelight, the chart of the crossing, the storm, landfall, and the first colony at dusk; then the nation's card.
 * The galleon flies the player's colours and arms. Enter, Esc, Space or the Skip button end it; a click moves on.
 * Without WebGL2 the film is skipped and the card is shown. */
import { $, art, D, msg, pick, t, type Text } from '../data.ts';
import { Places } from '../places.ts';
import { Film } from '../film/gl.ts';
import { finish, project, SHOTS, uniforms } from '../film/shots.ts';
import { lin, norm, type V3 } from '../film/math.ts';
import { chart, charter, type Chart, type Charter } from '../film/paper.ts';

const LINES: Record<string, Text> = {
  harbour: msg('intro.1620_ports'), charter: msg('intro.crown_grants'), chart: msg('intro.weeks_sea'),
  storm: msg('intro.storms_test'), landfall: msg('intro.land_ahead'), colony: msg('intro.found_colonies'),
};
const CARD_S = 5, FADE_IN = 0.9, FADE_OUT = 0.8;

let raf = 0, finish_: (() => void) | null = null, at = 0, started = 0, card = false;
let film: Film | null = null, paper: { charter: Charter; chart: Chart } | null = null, color: V3 = [1, 1, 1], others: V3[] = [];
/** The canvas and the words, found once; the canvas's aspect, measured again only when it is resized. */
let cv: HTMLCanvasElement | null = null, sub: HTMLElement | null = null, aspect = 16 / 9, sized: ResizeObserver | null = null;
/** The shared budget: each shot's resolution is its own share (q) of a base, times this, which falls when frames are slow and rises when they are quick. */
let slow = 0, lastFrame = 0, checked = 0, budget = 1, base = 1, vsync = 16.7;
const idle: number[] = [];
const quality = () => { if (film && at < SHOTS.length) film.quality = Math.max(0.3, Math.min(1, SHOTS[at].q * base * budget)); };

/** Fit the canvas to its box on the screen, at the screen's own pixels; the scene itself is drawn at film.quality of that. */
function fit(c: HTMLCanvasElement) {
  const r = c.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2);
  const w = Math.min(3840, Math.round(r.width * dpr)), h = Math.round((w * r.height) / Math.max(1, r.width));
  if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
  aspect = w / h;
}
/** Draw the scene smaller when frames take too long, so that the film stays smooth. */
function pace(now: number) {
  const dt = now - lastFrame; lastFrame = now;
  if (!film || dt > 250) return;
  // Best: the GPU's own timer says how long frames take, at whatever pace the screen or a hidden tab keeps.
  const g = film.gpuMs;
  if (g !== null) {
    if (now - started < 250 || now - checked < (now - started < 2000 ? 300 : 700)) return;
    // Film's own pace, some twenty-five frames a second, at the most pixels that allows: sharpness first.
    if (g > 44 && budget > 0.45) { budget = Math.max(0.45, budget * Math.min(0.93, Math.sqrt(38 / g))); checked = now; quality(); }
    else if (g < 30 && budget < 1.4) { budget = Math.min(1.4, budget * Math.min(1.1, Math.sqrt(36 / g))); checked = now; quality(); }
    return;
  }
  // The first moments of a shot (its fade-in, uploads, the game still settling behind) say nothing about the GPU.
  if (now - started < 1200) return;
  slow = slow * 0.92 + dt * 0.08;
  if (now - checked < 900) return;
  // Sharpness comes first: on a slow machine the film may run at fewer frames rather than turn soft.
  if (slow > Math.max(34, vsync * 2) && budget > 0.65) { budget *= 0.9; checked = now; quality(); }
  else if (slow < vsync * 1.1 && budget < 1.25) { budget = Math.min(1.25, budget * 1.1); checked = now; quality(); }
}

function frame(now: number) {
  raf = requestAnimationFrame(frame);
  const time = (now - started) / 1000;
  if (card) { if (time > CARD_S) end(); return; }
  // While nothing is drawn yet, the frames come at the display's own pace (a screen or a browser may hold them to 30 a second):
  // only frames slower than that are the film's fault.
  if (!film || !paper || !cv || !sub || idle.length < 6) {
    const dt = now - lastFrame; lastFrame = now;
    if (dt > 4 && dt < 200) idle.push(dt);
    if (idle.length >= 3) vsync = [...idle].sort((a, b) => a - b)[Math.floor(idle.length / 2)];
    started = now;
    return;
  }
  const s = SHOTS[at];
  // A shot whose shader is still being built waits in the dark.
  const state = film.sceneState(at);
  if (state === 'failed') { go(at + 1); return; }
  if (state === 'building') { started = now; return; }
  if (time > s.s) { go(at + 1); return; }
  pace(now);
  const k = time / s.s;
  const v = s.view(time, k, { color, others, aspect, chartAt: paper.chart.at });
  if (s.tex) { const p = paper[s.tex]; if (p.draw(k, time)) film.upload('uTex', p.canvas); }
  const f = finish(v.finish ?? {});
  const [sx, sy, front] = project(v.cam, norm(v.env.sun), aspect);
  const onScreen = front * Math.max(0, 1 - Math.max(Math.abs(sx - 0.5), Math.abs(sy - 0.5)) * 1.2);
  f.sun = [sx, sy]; f.shafts *= onScreen;
  const fade = Math.max(time < FADE_IN ? 1 - time / FADE_IN : 0, time > s.s - FADE_OUT ? (time - (s.s - FADE_OUT)) / FADE_OUT : 0);
  f.fade = Math.max(f.fade, fade * fade * (3 - 2 * fade));
  film.render(at, uniforms(v, time, color), f, now / 1000);
  // The words leave with their picture.
  sub.style.opacity = (1 - (time > s.s - FADE_OUT ? (time - (s.s - FADE_OUT)) / FADE_OUT : 0)).toFixed(2);
}
/** Move to shot `i`; its words appear word by word. After the last shot, the nation's card. */
function go(i: number) {
  const el = $('intro');
  at = i; started = performance.now();
  el.querySelectorAll('.dots i').forEach((d, j) => d.classList.toggle('on', j <= i));
  if (i >= SHOTS.length || !film) { card = true; el.classList.add('carded'); el.querySelector<HTMLElement>('.sub')!.style.opacity = '0'; return; }
  quality(); film.cut();
  el.querySelector('.sub')!.innerHTML = `<p>${pick(LINES[SHOTS[i].key]).split(' ').map((w, j) => `<span style="--d:${(0.5 + j * 0.06).toFixed(2)}s">${w}</span>`).join(' ')}</p>`;
}
/** Fade out, then hand over to the game. */
function end() {
  if (!finish_) return;
  const el = $('intro'), done = finish_;
  finish_ = null; cancelAnimationFrame(raf);
  el.classList.add('out');
  sized?.disconnect(); sized = null;
  setTimeout(() => { film?.dispose(); film = null; paper = null; cv = null; sub = null; el.hidden = true; el.classList.remove('out', 'carded', 'rolling'); el.innerHTML = ''; done(); }, 900);
}
const image = (src: string) => new Promise<HTMLImageElement | null>((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });

/** Play the opening film for the player's nation; `done` runs when it ends or is skipped. */
export function playIntro(nation: string, done: () => void) {
  const el = $('intro');
  ahead = false; finish_ = done; card = false; at = 0; slow = 16; lastFrame = 0; idle.length = 0; vsync = 16.7;
  const hex = D.players[0]?.color ?? '#3366aa';
  color = lin(hex); others = [1, 2].map((i) => lin(D.players[i]?.color ?? ['#8a2a2a', '#2a6a4a'][i - 1]));
  // The film fills the screen (cut at the edges rather than framed in black); the bars, words and the last card sit on the screen itself.
  el.innerHTML = `<div class="screen"><canvas class="film"></canvas></div><div class="bars"><i></i><i></i></div><div class="sub"></div>
<section class="finale"><div class="crest">${Places.em(0, 132)}</div><h1>${pick(D.names.nations[nation])}</h1><p class="when">1620</p><p class="sub2">${t('intro.charter_begins')}</p></section>
<div class="dots">${Array.from({ length: SHOTS.length + 1 }, () => '<i></i>').join('')}</div><button class="skip" data-intro-skip>${t('word.skip')}</button>`;
  el.hidden = false;
  cv = el.querySelector<HTMLCanvasElement>('canvas.film')!; sub = el.querySelector<HTMLElement>('.sub')!;
  fit(cv);
  const c = cv;
  sized = new ResizeObserver(() => fit(c)); sized.observe(c);
  film = Film.create(cv);
  if (!film) { go(SHOTS.length); raf = requestAnimationFrame(frame); return; }
  try { for (const s of SHOTS) film.addScene(s.frag); } catch { film.dispose(); film = null; go(SHOTS.length); raf = requestAnimationFrame(frame); return; }
  base = Math.min(1, 2880 / cv.width); budget = 1;
  started = performance.now();
  // Fonts for the charter, the old map for the chart, and the nation's arms, before the first picture.
  void Promise.all([image(art.emblem(nation)), image('art/chart.webp'), document.fonts?.load('700 80px "Cormorant SC"').catch(() => null), document.fonts?.load('italic 600 34px "Cormorant Garamond"').catch(() => null)]).then(([emblem, map]) => {
    if (!film || !finish_) return;
    const e = document.createElement('canvas'); e.width = e.height = 512;
    if (emblem) e.getContext('2d')!.drawImage(emblem, 0, 0, 512, 512);
    film.upload('uEmblem', e);
    paper = {
      charter: charter(t('intro.royal_charter'), hex, emblem),
      chart: chart(map, nation, hex),
    };
    film.upload('uTex', paper.charter.canvas);
    el.classList.add('rolling');
    go(0);
  });
  raf = requestAnimationFrame(frame);
}
/** A new game's film is on its way: its map is being painted first. */
let ahead = false;
export const introAhead = () => { ahead = true; };
export const introPlaying = () => ahead || finish_ !== null;

// While the film plays, these keys end it and do nothing else.
document.addEventListener('keydown', (e) => {
  if (!finish_ || !['Enter', 'Escape', ' ', 'Spacebar'].includes(e.key)) return;
  e.preventDefault(); e.stopImmediatePropagation(); end();
}, true);
document.addEventListener('click', (e) => {
  if (!finish_) return;
  const tg = e.target as HTMLElement;
  if (tg.closest('[data-intro-skip]')) end();
  else if (tg.closest('#intro')) { if (card) end(); else if (paper) go(at + 1); }
}, true);
