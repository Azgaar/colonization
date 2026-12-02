import { seedRandom } from './random.ts';
import { PERSONALITIES, type Personality } from './weights.ts';

/**
 * How often a bot of each nation follows each strategy when its strategy is left to chance (weights, not percentages).
 * They follow the nation's own agent: Spain's Conquistador, England's Puritan, the Dutch Negotiant and so on.
 */
export const NATION_STRATEGIES: Record<string, Partial<Record<Personality, number>>> = {
  french: { native_friend: 3, trader: 3, expansionist: 2, explorer: 1, revolutionary: 1, preacher: 1 },
  dutch: { trader: 5, expansionist: 2, deckbuilder: 2, loyalist: 2, builder: 1, native_friend: 1 },
  english: { revolutionary: 4, preacher: 4, expansionist: 2, educator: 1 },
  portuguese: { explorer: 4, trader: 3, expansionist: 3, conquistador: 1, deckbuilder: 1 },
  spanish: { conquistador: 5, expansionist: 3, loyalist: 2, preacher: 1, explorer: 1 },
  swedish: { builder: 4, expansionist: 4, educator: 2, revolutionary: 1, native_friend: 1 },
  danish: { trader: 4, builder: 2, loyalist: 2, expansionist: 2, deckbuilder: 1 },
  russian: { expansionist: 5, conquistador: 2, loyalist: 2, trader: 2, explorer: 1 },
  curonian: { deckbuilder: 5, expansionist: 3, explorer: 2, trader: 1, conquistador: 1 },
  scottish: { expansionist: 5, educator: 3, revolutionary: 2, conquistador: 1, builder: 1 },
};
/** A seat's strategy as chosen at setup: one of the strategies, or `random`, drawn from the nation's list. */
export type StrategyChoice = Personality | 'random';
export const STRATEGY_CHOICES: StrategyChoice[] = ['random', ...(Object.keys(PERSONALITIES) as Personality[])];
export const isStrategyChoice = (x: unknown): x is StrategyChoice => typeof x === 'string' && (STRATEGY_CHOICES as string[]).includes(x);

/** The strategy a bot plays: the one chosen, or for `random` a draw from its nation's list, the same for the same seed. Unknown choices play balanced. */
/** Strategies that were merged into others: old saved setups play their successor. */
const MERGED: Record<string, Personality> = { colonialist: 'expansionist', raider: 'expansionist' };
export function strategyFor(choice: string | undefined, nation: string, seed: string): Personality {
  if (choice && choice !== 'random') return choice in PERSONALITIES ? (choice as Personality) : MERGED[choice] ?? 'balanced';
  return nationStrategy(nation, seedRandom(`${seed}-strategy`)());
}
/** A draw from a nation's strategies by their weights, `u` in [0, 1): the new game screen shows it as the rival's strategy. */
export function nationStrategy(nation: string, u: number): Personality {
  const list = Object.entries(NATION_STRATEGIES[nation] ?? {}) as [Personality, number][];
  const sum = list.reduce((n, [, w]) => n + w, 0);
  if (!sum) return 'balanced';
  let r = u * sum;
  for (const [k, w] of list) if ((r -= w) < 0) return k;
  return list[list.length - 1][0];
}
