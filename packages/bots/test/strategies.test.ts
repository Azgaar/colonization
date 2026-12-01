import { describe, expect, it } from 'vitest';
import { NATION_STRATEGIES, PERSONALITIES, strategyFor } from '../src/index.ts';

describe('strategies', () => {
  it('draws a random strategy from the nation list, the same for the same seed', () => {
    const drawn = Array.from({ length: 200 }, (_, i) => strategyFor('random', 'spanish', `s${i}`));
    expect(drawn.every((k) => k in NATION_STRATEGIES.spanish)).toBe(true);
    expect(drawn.filter((k) => k === 'conquistador').length).toBeGreaterThan(drawn.filter((k) => k === 'explorer').length);
    expect(strategyFor('random', 'spanish', 'x')).toBe(strategyFor('random', 'spanish', 'x'));
  });
  it('keeps a chosen strategy and plays balanced for an unknown one', () => {
    expect(strategyFor('builder', 'dutch', 'x')).toBe('builder');
    expect(strategyFor('rebel', 'dutch', 'x')).toBe('balanced');
    expect(strategyFor('raider', 'dutch', 'x')).toBe('expansionist');
  });
  it('lists only known strategies for every nation', () => {
    for (const list of Object.values(NATION_STRATEGIES)) for (const k of Object.keys(list)) expect(k in PERSONALITIES).toBe(true);
  });
});
