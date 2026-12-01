import type { State, View } from '@col/engine';
import { applyInPlace, clone, legal, seedRng } from '@col/engine';
import { goalBot, type GoalBot } from './goal.ts';
import { collections, determinize, margin } from './search.ts';
import { NATION_STRATEGIES, strategyFor } from './strategies.ts';
import { PERSONALITIES, type Personality, type Weights } from './weights.ts';

/** How a bot picks its strategy from the game in front of it ("the game decides", DD-175). */
export interface AdaptOptions {
  /** Strategies to choose from; default: the nation's list and Balanced. */
  pool?: Personality[];
  /** Sampled hidden truths each strategy is played on (the same truths for all, so luck mostly cancels). */
  samples?: number;
  /** Rounds each playout runs before the forecast scores it. */
  horizon?: number;
  /** Rounds at whose start the strategy is chosen again. */
  rounds?: number[];
}
export const ADAPT_DEFAULTS: Required<Omit<AdaptOptions, 'pool'>> = { samples: 8, horizon: 3, rounds: [1, 4, 7] };

/** The strategies a seat considers: its nation's list, and Balanced. */
export const poolFor = (nation: string): Personality[] => ['balanced', ...(Object.keys(NATION_STRATEGIES[nation] ?? {}) as Personality[])];

/**
 * Plays each strategy from this position on the same sampled truths, rivals playing a strategy drawn from their nation's list
 * (public: the nation is known, its draw is not), and returns the one with the best mean margin over the best rival.
 */
export function chooseStrategy(v: View, pool: Personality[], seed: string, o: AdaptOptions = {}, extra: Partial<Weights> = {}): { pick: Personality; mean: Record<string, number> } {
  const samples = o.samples ?? ADAPT_DEFAULTS.samples, horizon = o.horizon ?? ADAPT_DEFAULTS.horizon;
  const me = v.player, round = v.state.round, rng = seedRng(`adapt-${seed}-${round}`);
  const truths: State[] = [];
  for (let j = 0; j < samples; j++) { try { truths.push(determinize(v, rng)); } catch { /* a truth the engine cannot build is skipped */ } }
  const rivals = truths.map((t, j) => t.players.map((pl, p) => strategyFor('random', pl.nation, `${seed}:${round}:${j}:${p}`)));
  const mean: Record<string, number> = {};
  for (const k of pool) {
    let sum = 0, n = 0;
    truths.forEach((t, j) => {
      try {
        const s = clone(t);
        // The same bot seeds for every strategy: only my strategy differs between the playouts of one truth.
        const bots = s.players.map((_, p) => goalBot(`${seed}:${round}:${j}:${p}`, p === me ? { ...PERSONALITIES[k], ...extra } : PERSONALITIES[rivals[j][p]]));
        for (let steps = 0; !s.over && s.round - round < horizon && steps < 20000; steps++) {
          const p = s.pending!.player;
          applyInPlace(s, bots[p].choose({ player: p, state: s, legal: legal(s), collections: collections(s) }), true);
        }
        sum += margin(s, me); n++;
      } catch { /* skipped */ }
    });
    mean[k] = n ? sum / n : -Infinity;
  }
  const pick = pool.reduce((b, k) => (mean[k] > mean[b] ? k : b), pool[0]);
  return { pick, mean };
}

/** A goal bot that chooses its strategy from the game at the start of chosen rounds. */
export function adaptiveBot(seed: string, o: AdaptOptions & { extra?: Partial<Weights>; name?: string } = {}): GoalBot & { strategy: Personality; picks: Personality[] } {
  const rounds = o.rounds ?? ADAPT_DEFAULTS.rounds;
  let guide = goalBot(seed, o.extra), chosenAt = 0;
  const bot = {
    name: o.name ?? 'adaptive', last: guide.last, strategy: 'balanced' as Personality, picks: [] as Personality[],
    choose(v: View) {
      const r = v.state.round;
      if (rounds.includes(r) && chosenAt !== r && !v.state.war) {
        chosenAt = r;
        const pool = o.pool ?? poolFor(v.state.players[v.player].nation);
        const { pick } = chooseStrategy(v, pool, `${seed}-${r}`, o, o.extra);
        if (pick !== bot.strategy || !bot.picks.length) { bot.strategy = pick; guide = goalBot(`${seed}-${pick}`, { ...PERSONALITIES[pick], ...o.extra }); }
        bot.picks.push(pick);
      }
      const c = guide.choose(v);
      bot.last = guide.last;
      return c;
    },
  };
  return bot;
}
