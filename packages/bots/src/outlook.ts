import type { State } from '@col/engine';
import { buildingDefence, findLoyalist, hasLoyalist, rebelOrder, scorePlayer, util, warParties } from '@col/engine';
import { holdChance } from './war.ts';

export interface Change { strength?: number; ref?: number; gold?: number; /** Defence of one more colony. */ colony?: number; /** Building defence added to every colony. */ defence?: number;
  /** War-path: a tribe's hostility or a settlement's population as if changed, by a gift, a preaching or an attack. */
  natives?: Parameters<typeof warParties>[2] }
export interface Forecast {
  points: number; qualifies: number;
  /** How far the easiest colony is from being safe, 0 to 1. Building a defence pays off only at the end. */
  progress: number;
}

export function cardPower(s: State, card: string) {
  let inf = 0, ship = 0;
  if (card === '?') return 0.6;
  for (const m of s.def.agents[card].mods) if (m.mod === 'combat' && !m.vs && !m.terrain) { if (m.token === 'infantry') inf += m.add; else ship += m.add; }
  return Math.max(inf, ship);
}

/** Who would side with the King, seen from a player that does or does not want to. */
export function expectedLoyalist(s: State, me: number, wants: boolean): number | null {
  if (!hasLoyalist(s)) return null;
  const l = findLoyalist(s);
  if (wants) return me;
  if (l === me && s.round < 7) return rebelOrder(s).at(-2)!;
  return l;
}

const NOISE = [-4, -2, 0, 2, 4];
/**
 * Points a player can expect from colonies in the war, and the chance to keep at least one.
 * `rounds` is how many more rounds are expected before the war.
 */
export function outlook(s: State, collections: string[][], p: number, loyalist: number | null, rounds: number, o: Change = {}): Forecast {
  const set = s.def.settings, pl = s.players[p], n = s.players.length;
  const mine = s.colonies.filter((c) => c.owner === p);
  const rate = Math.max(n * 0.7, s.ref / Math.max(1, s.round));
  const hostile = set.war.nativeWarPath ? 0 : s.settlements.reduce((k, z) => k + (z.alive && s.hostility[z.tribe] >= set.war.hostileFrom ? set.war.hostileCubes : 0), 0);
  const pool = Math.max(0, s.ref + hostile + (o.ref ?? 0) + rate * rounds);
  const targets = s.colonies.filter((c) => c.owner !== loyalist).length + (o.colony !== undefined && p !== loyalist ? 1 : 0);
  const power = (q: number) => (collections[q] ?? []).reduce((k, c) => k + cardPower(s, c), 0);
  const cubes = pool / Math.max(1, targets);
  const gold = Math.max(0, pl.gold + (o.gold ?? 0));

  if (p === loyalist) {
    // Braves fight for the loyalist too (DD-123).
    const army = power(p) + s.settlements.filter((z) => z.alive && z.ally === p).length * set.war.allyCubes + (o.strength ?? 0) + rounds;
    const taken = targets ? Math.min(targets, army / Math.max(1, cubes * set.war.refStrength)) * 0.6 : 0;
    const own = mine.length + (o.colony !== undefined ? 1 : 0);
    // The patriots may spare about a third of their strength against the loyalist's colonies.
    const spare = s.players.reduce((k, _, q) => k + (q === p ? 0 : power(q)), 0) * 0.3;
    const each = set.war.baseDefence + 1 + buildingDefence(s, p).reduce((k, b) => k + b.value, 0);
    const kept = own ? own * holdChance(spare / own - each) : 0;
    return { points: set.score.loyalistColony * (kept + taken), qualifies: own > 0 ? 1 : Math.min(1, taken), progress: own > 0 ? 1 : 0 };
  }
  const per = set.score.patriotColony + util.mods(s, p, 'pointsPerPatriotColony').reduce((k, m) => k + m.value, 0);
  const foe = loyalist === null ? 0 : power(loyalist) * 0.6;
  const build = buildingDefence(s, p).reduce((k, b) => k + b.value, 0) + (o.defence ?? 0);
  const base = mine.map((c) => set.war.baseDefence + s.def.terrain[s.map.terrain[c.cell]!].defence + build);
  if (o.colony !== undefined) base.push(set.war.baseDefence + build + o.colony);
  // War-path: the warriors of hostile settlements come on top at the colony nearest to them.
  const parties = set.war.nativeWarPath ? warParties(s, loyalist, o.natives) : null;
  const party = mine.map((c) => (parties?.get(c.cell) ?? 0) * set.war.refStrength);
  if (o.colony !== undefined) party.push(0);
  if (!base.length) return { points: 0, qualifies: 0, progress: 0 };
  const civ = (collections[p] ?? []).filter((c) => c !== '?' && !util.isMilitary(s, c)).length;
  const allies = s.settlements.filter((z) => z.alive && z.ally === p).length * set.war.allyCubes;
  // Only the strength a player has now: counting on more to come made bots wait for an army they never raised (2.5 🗡️ at the war, on average, against about 7 cubes a colony).
  const free = power(p) + allies + util.mods(s, p, 'freeMilitia').reduce((k, m) => k + m.value, 0) + (o.strength ?? 0) + 1;
  const paid = Math.floor(gold / set.war.mercenaryGold) + Math.min(civ, pl.bells) * 0.6;
  let points = 0, qualifies = 0;
  // One clear colony to save: the sum of what it has against what comes.
  const strongest = Math.max(...base), threat = Math.max(1, cubes * set.war.refStrength + (foe / Math.max(1, targets)) * 1.5 + 0.7);
  const progress = Math.min(1, (strongest + free + paid) / threat);
  for (const e of NOISE) {
    const attack = cubes * set.war.refStrength + foe / Math.max(1, targets) * 1.5 + 0.7 + e * (0.4 + cubes * 0.12);
    const needs = base.map((b, i) => Math.max(0, attack + party[i] - b)).sort((a, b) => a - b);
    let best = -1, bq = 0;
    for (let h = 0; h <= needs.length; h++) {
      // Defend the h easiest colonies; the rest are left to luck.
      let left = free + paid, v = 0, lose = 1;
      needs.forEach((q, i) => {
        const use = i < h ? Math.min(left, q) : 0;
        left -= use;
        const c = holdChance(q - use);
        v += per * c;
        lose *= 1 - c;
      });
      const total = v + 6 * (1 - lose);
      if (total > best) { best = total; bq = 1 - lose; }
      if (h === needs.length) { points += best - 6 * bq; qualifies += bq; }
    }
  }
  // A share of the loyalist's colonies, taken with what this player can spare, split with the other patriots.
  let raid = 0;
  if (loyalist !== null) {
    const theirs = s.colonies.filter((c) => c.owner === loyalist).length, each = set.war.baseDefence + 1 + buildingDefence(s, loyalist).reduce((k, b) => k + b.value, 0);
    raid = theirs * (1 - holdChance(power(p) * 0.4 - each)) * per / Math.max(1, n - 2);
  }
  return { points: points / NOISE.length + raid * 0.5, qualifies: qualifies / NOISE.length, progress };
}

/** Expected final score of everybody, and how likely each may win at all. */
export function forecast(s: State, collections: string[][], loyalist: number | null, rounds: number): Forecast[] {
  return s.players.map((_, p) => {
    const f = outlook(s, collections, p, loyalist, rounds);
    const rest = scorePlayer(s, p).parts.filter((x) => x.label !== 'colonies' && x.label !== 'simon_bolivar' && !(p === loyalist && x.label === 'bells')).reduce((n, x) => n + x.value, 0);
    // A nation that loses every colony scores nothing, so its other points count only as far as it keeps one.
    return { ...f, points: (s.def.settings.score.destroyedScoresZero ? f.qualifies : 1) * rest + f.points };
  });
}
