/**
 * Web Worker entry for search playouts: bundled on its own (the web build serves it as dist/playout-worker.js).
 * In: { id, def?, jobs } with each truth sent without its rules (`def`), which come once per worker. Out: { id, out } in order, null for a truth that could not be played.
 */
import type { GameDef } from '@col/data';
import { playout, type Playout } from './search.ts';

export type PlayoutIn = { id: number; def?: GameDef; jobs: Playout[] };
export type PlayoutOut = { id: number; out: (number | null)[] };
// Typed by hand so the file also checks against the Node library, which has no worker scope.
const scope = globalThis as unknown as { onmessage: ((e: { data: PlayoutIn }) => void) | null; postMessage(m: PlayoutOut): void };
let rules: GameDef | null = null;
scope.onmessage = ({ data: m }) => {
  if (m.def) rules = m.def;
  scope.postMessage({ id: m.id, out: m.jobs.map((x) => { try { x.truth.def = rules!; return playout(x); } catch { return null; } }) });
};
