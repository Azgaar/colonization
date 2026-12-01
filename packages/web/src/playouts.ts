/* Search playouts on Web Workers: the Hard and Expert bots think on every core while the page stays free. */
import { playout, type Playout, type PlayoutRunner } from '@col/bots';
import type { PlayoutIn, PlayoutOut } from '@col/bots';

/** One core is left for the page. */
const size = Math.max(1, Math.min(8, (navigator.hardwareConcurrency || 4) - 1));
let pool: { w: Worker; def: unknown }[] | null = null, broken = false, next = 0;
const here = (jobs: Playout[]) => jobs.map((x) => { try { return playout(x); } catch { return undefined; } });

function start() {
  try { pool = Array.from({ length: size }, (_, i) => ({ w: new Worker('dist/playout-worker.js', { type: 'module', name: `playout-${i}` }), def: null })); } catch { broken = true; }
}
/** Spread a batch over the workers and gather the results in order; without workers, play it here. */
export const runPlayouts: PlayoutRunner = async (jobs) => {
  if (!jobs.length) return [];
  if (!pool && !broken) start();
  if (broken || !pool) return here(jobs);
  const def = jobs[0].truth.def, out: (number | undefined)[] = new Array(jobs.length);
  const parts = pool.map(() => [] as number[]);
  jobs.forEach((_, i) => parts[i % pool!.length].push(i));
  try {
    await Promise.all(pool.map((slot, k) => new Promise<void>((ok, no) => {
      const idx = parts[k];
      if (!idx.length) { ok(); return; }
      const id = ++next;
      // The rules are the same for every playout of a game: sent once per worker, not with each truth.
      const msg: PlayoutIn = { id, jobs: idx.map((i) => ({ ...jobs[i], truth: { ...jobs[i].truth, def: undefined as never } })) };
      if (slot.def !== def) { msg.def = def; slot.def = def; }
      slot.w.onmessage = ({ data: m }: MessageEvent<PlayoutOut>) => { if (m.id !== id) return; m.out.forEach((x, j) => { out[idx[j]] = x ?? undefined; }); ok(); };
      slot.w.onerror = () => no(new Error('playout worker failed'));
      slot.w.onmessageerror = () => no(new Error('playout worker reply unreadable'));
      slot.w.postMessage(msg);
    })));
    return out;
  } catch {
    // A worker that cannot load or run: play here from now on.
    broken = true; pool.forEach((x) => x.w.terminate()); pool = null;
    return here(jobs);
  }
};
