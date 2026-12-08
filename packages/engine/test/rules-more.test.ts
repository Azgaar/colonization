import { describe, expect, it } from 'vitest';
import { map, attackOptions, buildingDefence, cardStrength, cellYield, cellYields, combatStrength, deployTargets, findLoyalist, legal, settlementDefence, warParties, rebelOrder, scorePlayer, siegeStrength, viewFor, workableCells } from '../src/index.ts';
import { push, run } from '../src/core.ts';
import { act, at, boardWith, build, canPlay, colony, def, defWith, event, father, game, opt, P, play, poi, rig, runTasks, settle, stock, total, turn, world } from './h.ts';

/** Infantry of both players next to each other on grassland. */
function duel(n = 2, d?: ReturnType<typeof defWith>) {
  const s = d ? game(n, d) : game(n);
  world(s, { [at(5, 5)]: 'grassland', [at(5, 6)]: 'grassland', [at(5, 7)]: 'forest' });
  P(s).inf = at(5, 5);
  P(s, 1).inf = at(5, 6);
  Object.assign(P(s, 1), { hand: [], deck: [], discard: [] });
  return s;
}

describe('Combat', () => {
  it('[C-1] adjacent target and the right kind of agent', () => {
    const s = duel();
    expect(attackOptions(s, 0, 'colonist')).toEqual([]);
    expect(attackOptions(s, 0, 'corsair')).toEqual([]);
    expect(attackOptions(s, 0, 'soldier')).toEqual([{ card: 'soldier', token: 'infantry', mode: 'land', cell: at(5, 6) }]);
    P(s, 1).inf = at(5, 7);
    expect(attackOptions(s, 0, 'soldier')).toEqual([]);
    P(s).ship = at(8, 8);
    P(s, 1).ship = at(8, 9);
    expect(attackOptions(s, 0, 'corsair').map((o) => o.mode)).toEqual(['naval']);
    expect(attackOptions(s, 0, 'captain').map((o) => o.mode)).toEqual(['naval']);
  });
  it('a bonus per card counts every card on its side, itself included', () => {
    const per = boardWith({ 'agents.captain.mods': [{ mod: 'combat', token: 'infantry', add: 1, perCard: true }, { mod: 'combat', token: 'ship', add: 1, perCard: true }] });
    const s = duel(2, per);
    const part = (a: string[], d: string[], side: 'attack' | 'defence') =>
      combatStrength(s, { attacker: 0, defender: 1, token: 'infantry', mode: 'land', target: 'infantry', from: at(5, 5), cell: at(5, 6), bombard: false, card: a[0], a: a.slice(1), d, top: null } as never)[side].parts.find((x) => x.label === 'captain')?.value;
    expect(part(['captain'], [], 'attack')).toBe(1);
    expect(part(['captain', 'colonist', 'soldier'], [], 'attack')).toBe(3);
    expect(part(['soldier'], ['captain', 'colonist'], 'defence')).toBe(2);
    expect(attackOptions(s, 0, 'captain').map((o) => o.mode)).toEqual(['land']);
  });
  it('[C-2] both sides add cards secretly, the defender may add the unseen top card', () => {
    const s = duel();
    Object.assign(P(s, 1), { hand: ['colonist'], deck: ['soldier'], discard: [] });
    turn(s, 0, 'soldier', 'colonist', 'farmer', 'sailor');
    play(s, 'soldier', 'attack');
    expect(s.pending).toMatchObject({ kind: 'commit', player: 0 });
    act(s, { c: 'add', card: 'colonist' }, { c: 'add', card: 'farmer' }, { c: 'done' });
    expect(s.pending).toMatchObject({ kind: 'commit', player: 1 });
    act(s, { c: 'add', card: 'colonist' }, { c: 'top' });
    expect(P(s, 1).discard.sort()).toEqual(['colonist', 'soldier']);
  });
  it('[C-3] strength counts cards, bonuses, terrain', () => {
    const s = duel();
    const c = { attacker: 0, defender: 1, token: 'infantry', mode: 'land', target: 'infantry', from: at(5, 5), cell: at(5, 7), bombard: false, card: 'soldier', a: ['dragoon', 'colonist'], d: ['soldier'], top: null } as const;
    const r = combatStrength(s, c as never);
    expect(r.attack.total).toBe(3 + 2 + 3);
    expect(r.defence.total).toBe(1 + 2 + 1);
    const no = duel(2, defWith({ 'settings.combat.countPlayedCard': false }));
    expect(combatStrength(no, c as never).attack.total).toBe(7);
  });
  it('[C-4] each side uses its own token kind', () => {
    const s = game(2);
    expect(cardStrength(s, 'corsair', 'ship', false, at(5, 5))).toBe(2);
    expect(cardStrength(s, 'corsair', 'infantry', false, at(5, 5))).toBe(0);
    expect(cardStrength(s, 'cannoneer', 'best', false, at(5, 5))).toBe(1);
    const c = { attacker: 0, defender: 1, token: 'infantry', mode: 'shore', target: 'ship', from: at(5, 5), cell: at(4, 5), bombard: false, card: 'soldier', a: [], d: ['corsair', 'soldier'], top: null };
    expect(combatStrength(s, c as never).defence.total).toBe(2 + 2);
  });
  it('[C-5] only a stronger attacker rolls, 5 and 6 succeed', () => {
    const s = duel();
    Object.assign(P(s, 1), { hand: ['soldier'] });
    turn(s, 0, 'soldier', 'soldier');
    play(s, 'soldier', 'attack');
    act(s, { c: 'done' }, { c: 'add', card: 'soldier' });
    expect(P(s, 1).inf).toBe(at(5, 6)); // 3 against 3
    for (const [d, won] of [[4, false], [3, false], [5, true], [6, true]] as const) {
      const t = duel();
      turn(t, 0, 'soldier', 'farmer');
      P(t).hand = ['soldier', 'farmer'];
      play(t, 'soldier', 'attack');
      P(t, 1).hand = [];
      rig(t, d, 1, 1);
      act(t, { c: 'done' });
      expect(P(t, 1).inf === 'ship').toBe(won); // a beaten pawn goes aboard its ship
    }
    const cap = defWith({ 'settings.combat.diceCap': 1 });
    const t = duel(2, cap);
    t.logging = true;
    turn(t, 0, 'soldier', 'farmer');
    play(t, 'soldier', 'attack');
    act(t, { c: 'done' });
    expect((t.log.find((e) => e.e === 'combat')!.dice as number[]).length).toBe(1);
  });
  it('[C-6] a beaten pawn goes back aboard its ship', () => {
    const s = duel();
    turn(s, 0, 'dragoon', 'farmer');
    play(s, 'dragoon', 'attack');
    rig(s, 5, 5, 5, 5);
    act(s, { c: 'done' });
    expect(P(s, 1).inf).toBe('ship');
    expect(P(s).inf).toBe(at(5, 5));
  });
  it('[C-7] ship battles: damage, looting, retreat', () => {
    const s = game(2);
    P(s).ship = at(5, 5);
    P(s).inf = 'europe';
    P(s, 1).ship = at(5, 6);
    P(s, 1).hold = stock({ silver: 2, goods: 1 });
    P(s, 1).hand = [];
    P(s, 1).deck = [];
    P(s, 1).discard = [];
    P(s).hold = stock({ food: 2 });
    turn(s, 0, 'captain', 'farmer');
    play(s, 'captain', 'attack', { mode: 'naval' });
    rig(s, 5, 5, 1, 1);
    act(s, { c: 'done' }, { c: 'take', r: 'silver' }, { c: 'take', r: 'silver' });
    act(s, { c: 'leave' });
    expect(P(s).hold).toMatchObject({ silver: 2, food: 2 });
    expect([P(s, 1).damage, s.map.zone[P(s, 1).ship], P(s, 1).hold.goods]).toEqual([2, 'europe', 1]);
    expect(P(s).bells).toBe(s.def.settings.combat.victoryBells);
    // Cargo beyond the damaged hold is lost. Infantry takes no cargo.
    const t = duel();
    P(t, 1).inf = 'europe';
    P(t, 1).ship = at(4, 5);
    P(t, 1).hold = stock({ silver: 4 });
    turn(t, 0, 'dragoon', 'farmer');
    play(t, 'dragoon', 'attack', { mode: 'shore' });
    rig(t, 5, 5, 1);
    act(t, { c: 'done' });
    expect([P(t, 1).damage, P(t, 1).hold.silver, total(P(t).hold)]).toEqual([2, 2, 0]);
    // Never more than four.
    runTasks(t, { t: 'damage', p: 1, amount: 9 });
    expect(P(t, 1).damage).toBe(4);
  });
  it('[C-8] attacking a colony', () => {
    const s = duel();
    P(s, 1).inf = 'europe';
    colony(s, 1, at(5, 6));
    colony(s, 0, at(9, 9));
    s.map.terrain[at(9, 9)] = 'grassland';
    build(s, 1, 'stockade', 'docks');
    P(s, 1).wh = stock({ silver: 1 });
    expect(buildingDefence(s, 1).map((x) => x.value)).toEqual([1]);
    build(s, 1, 'fort');
    expect(buildingDefence(s, 1).map((x) => x.value)).toEqual([1, 2]);
    turn(s, 0, 'dragoon', 'dragoon', 'dragoon');
    play(s, 'dragoon', 'attack');
    rig(s, 5, 5, 1, 1, 1);
    act(s, { c: 'add', card: 'dragoon' }, { c: 'add', card: 'dragoon' });
    expect(s.pending).toMatchObject({ kind: 'plunder', player: 0 });
    // Cheapest first: docks cost 1. The stockade is protected by the fort.
    expect(legal(s).map((c) => c.b ?? c.r)).toEqual(['silver', 'docks']);
    act(s, { c: 'take', r: 'silver' });
    expect(P(s).wh.silver).toBe(1);
    expect(P(s, 1).buildings).not.toContain('docks'); // the only thing left, taken without asking
    expect([s.buildingsLeft.docks, P(s).inf]).toEqual([5, at(9, 9)]);
    // Infantry inside is not a separate target.
    P(s).inf = at(5, 5);
    P(s, 1).inf = at(5, 6);
    expect(attackOptions(s, 0, 'soldier').length).toBe(1);
    turn(s, 0, 'soldier', 'farmer');
    play(s, 'soldier', 'attack');
    expect(s.combat!.target).toBe('colony');
  });
  it('[C-8] a bombarding ship stays where it is', () => {
    const s = duel();
    P(s, 1).inf = 'europe';
    colony(s, 1, at(5, 6));
    P(s).ship = at(4, 6);
    P(s, 1).wh = stock({ silver: 1 });
    turn(s, 0, 'cannoneer', 'dragoon');
    play(s, 'cannoneer', 'attack', { mode: 'bombard' });
    rig(s, 5, 1, 1, 1);
    act(s, { c: 'add', card: 'dragoon' });
    expect([P(s).ship, P(s).inf, P(s).wh.silver]).toEqual([at(4, 6), at(5, 5), 1]);
  });
  it('[C-9] landing and shore penalties', () => {
    const s = duel();
    P(s).inf = 'ship';
    P(s).ship = at(4, 6);
    const base = { attacker: 0, defender: 1, token: 'infantry', target: 'infantry', from: at(4, 6), cell: at(5, 6), bombard: false, card: 'soldier', a: [], d: [], top: null };
    expect(attackOptions(s, 0, 'soldier').map((o) => o.mode)).toEqual(['landing']);
    expect(combatStrength(s, { ...base, mode: 'landing' } as never).attack.total).toBe(2);
    expect(combatStrength(s, { ...base, mode: 'shore', target: 'ship' } as never).attack.total).toBe(2);
  });
  it('[C-10] bombardment', () => {
    const s = duel();
    P(s).ship = at(4, 6);
    expect(attackOptions(s, 0, 'cannoneer').map((o) => `${o.token} ${o.mode}`)).toEqual(['ship bombard']);
    P(s, 1).ship = at(4, 5);
    expect(attackOptions(s, 0, 'cannoneer').map((o) => `${o.token} ${o.mode}`)).toContain('infantry bombard');
    expect(attackOptions(s, 0, 'corsair').some((o) => o.mode === 'bombard')).toBe(false);
    father(s, 0, 'michiel_de_ruyter');
    expect(attackOptions(s, 0, 'corsair').some((o) => o.token === 'ship' && o.mode === 'bombard')).toBe(true);
    expect(attackOptions(s, 0, 'soldier').some((o) => o.token === 'infantry' && o.mode === 'bombard')).toBe(false);
  });
  it('[C-11] a victory gives its bells once, whatever the damage', () => {
    const s = duel();
    turn(s, 0, 'dragoon', 'farmer');
    play(s, 'dragoon', 'attack');
    rig(s, 5, 5, 5, 5);
    act(s, { c: 'done' });
    expect(P(s).bells).toBe(s.def.settings.combat.victoryBells);
  });
  it('[C-12] tokens in Europe are safe', () => {
    const s = game(2);
    P(s).ship = at(1, 2);
    expect(attackOptions(s, 0, 'captain')).toEqual([]);
    const t = game(2, defWith({ 'settings.europe.safe': false }));
    P(t).ship = at(1, 2);
    expect(attackOptions(t, 0, 'captain').length).toBe(1);
  });
  it('[C-13] committed cards go to the discards', () => {
    const s = duel();
    Object.assign(P(s, 1), { hand: ['miner'] });
    P(s).discard = [];
    turn(s, 0, 'soldier', 'farmer', 'sailor');
    play(s, 'soldier', 'attack');
    act(s, { c: 'add', card: 'farmer' }, { c: 'done' }, { c: 'add', card: 'miner' });
    expect(P(s).discard.sort()).toEqual(['farmer', 'soldier']);
    expect(P(s, 1).discard).toEqual(['miner']);
  });
});

describe('Colony actions', () => {
  function farm(land: Parameters<typeof world>[1] = {}) {
    const s = game(1);
    world(s, { [at(5, 5)]: 'grassland', ...land });
    colony(s, 0, at(5, 5));
    P(s).ship = at(0, 0);
    return s;
  }
  it('[R-1] the colony cell and its empty neighbours', () => {
    const s = game(2);
    world(s, { [at(5, 5)]: 'grassland', [at(5, 6)]: 'forest', [at(5, 7)]: 'forest', [at(6, 6)]: 'grassland' });
    colony(s, 0, at(5, 5));
    expect(workableCells(s, 0).length).toBe(9);
    expect(workableCells(s, 0)).not.toContain(at(5, 7));
    P(s, 1).inf = at(5, 6);
    P(s).inf = at(6, 6);
    settle(s, 'sioux', at(4, 4));
    expect(workableCells(s, 0).length).toBe(6);
    const t = game(1, defWith({ 'settings.production.emptyMeans': 'noForeignToken' }));
    world(t, { [at(5, 5)]: 'grassland', [at(6, 6)]: 'grassland' });
    colony(t, 0, at(5, 5));
    P(t).inf = at(6, 6);
    expect(workableCells(t, 0).length).toBe(9);
  });
  it('[R-1] no work on unexplored cells', () => {
    const s = farm({ [at(4, 4)]: 'forest', [at(5, 4)]: 'forest' });
    build(s, 0, 'docks');
    const shut = [s.map.frag[at(4, 5)]!, s.map.frag[at(5, 4)]!];
    for (const f of shut) s.revealed[f] = false;
    const closed = workableCells(s, 0).filter((c) => !map.isOpen(s, c));
    expect(closed).toEqual([]);
    expect(workableCells(s, 0)).not.toContain(at(4, 5));
    turn(s, 0, 'colonist');
    const cells = legal(s).filter((o) => o.a === 'produce' || o.a === 'docks').map((o) => o.cell as number);
    expect(cells.length).toBeGreaterThan(0);
    expect(cells.every((c) => map.isOpen(s, c))).toBe(true);
    expect(cells.some((c) => shut.includes(s.map.frag[c]!))).toBe(false);
  });
  it('[R-2] terrain yields', () => {
    const s = farm({ [at(5, 6)]: 'forest', [at(6, 5)]: 'mountains', [at(6, 6)]: 'desert', [at(4, 4)]: 'tundra' });
    const y = (cell: number) => cellYields(s, 0, 'colonist').filter((x) => x.cell === cell).map((x) => `${x.icon}${x.total}`);
    expect(y(at(5, 5))).toEqual(['crops1']); // DD-63: grassland gives crops only
    expect(y(at(5, 6))).toEqual(['timber1']);
    expect(y(at(6, 5))).toEqual(['silver1']);
    expect(y(at(6, 6))).toEqual([]);
    expect(y(at(4, 4))).toEqual([]);
    expect(y(at(4, 5))).toEqual(['food1']);
  });
  it('[R-2] forest gives fur only with its bonus (DD-56)', () => {
    const s = farm({ [at(5, 6)]: 'forest' });
    s.map.bonus[at(5, 6)] = 'crops';
    expect(cellYields(s, 0, 'colonist').filter((x) => x.cell === at(5, 6)).map((x) => `${x.icon}${x.total}`)).toEqual(['timber1', 'crops1']);
  });
  it('[R-3] ocean gives 1, through docks 2, with fish 3, with a fisherman 4', () => {
    const s = farm();
    const fish = (card: string, a: string) => { turn(s, 0, card, card); P(s).wh = stock({}); play(s, card, a, a === 'docks' ? {} : { icon: 'food' }); return P(s).wh.food; };
    expect(fish('colonist', 'produce')).toBe(1);
    expect(canPlay(s, 'colonist', 'docks')).toBe(false);
    build(s, 0, 'docks');
    turn(s, 0, 'colonist', 'colonist');
    expect(fish('colonist', 'docks')).toBe(2);
    expect(fish('criminal', 'docks')).toBe(2);
    s.map.bonus[at(4, 4)] = 'food';
    turn(s, 0, 'fisherman', 'fisherman');
    const best = legal(s).filter((c) => c.a === 'docks').map((c) => c.cell as number);
    expect(best).toContain(at(4, 4));
    P(s).wh = stock({});
    play(s, 'fisherman', 'docks', { cell: at(4, 4) });
    expect(P(s).wh.food).toBe(4);
  });
  it('[R-4] bonus icons add one, or allow one where the terrain yields nothing', () => {
    const s = farm({ [at(5, 5)]: { t: 'grassland', bonus: 'crops' }, [at(5, 6)]: { t: 'mountains', bonus: 'crops' } });
    expect(cellYield(s, 0, 'colonist', at(5, 5), 'crops')!.total).toBe(2);
    expect(cellYield(s, 0, 'colonist', at(5, 5), 'food')).toBe(null);
    expect(cellYield(s, 0, 'colonist', at(5, 6), 'crops')!.total).toBe(1);
    expect(cellYield(s, 0, 'farmer', at(5, 6), 'crops')!.total).toBe(2);
  });
  it('[R-5] the cossack works empty tundra', () => {
    const s = farm({ [at(5, 6)]: 'tundra', [at(6, 5)]: 'forest' });
    expect(cellYield(s, 0, 'cossack_russian', at(5, 6), 'crops')!.total).toBe(2);
    expect(cellYield(s, 0, 'colonist', at(5, 6), 'crops')).toBe(null);
    expect(cellYield(s, 0, 'slave', at(5, 6), 'crops')).toBe(null);
    expect(cellYield(s, 0, 'trapper_french', at(6, 5), 'crops')!.total).toBe(2);
  });
  it('[R-6] the cane planter makes 2 more crops on grassland, nothing elsewhere', () => {
    const s = farm({ [at(5, 6)]: 'grassland', [at(6, 5)]: 'desert' });
    expect(cellYield(s, 0, 'planter_danish', at(5, 6), 'crops')!.total).toBe(3);
    expect(cellYield(s, 0, 'planter_danish', at(6, 5), 'crops')).toBe(null);
  });
  it('[R-7] buildings need education and can be worked repeatedly', () => {
    const s = farm();
    build(s, 0, 'town_hall', 'newspaper');
    turn(s, 0, 'criminal', 'colonist', 'politician', 'politician');
    expect(canPlay(s, 'criminal', 'work')).toBe(false);
    expect(canPlay(s, 'colonist', 'work', { building: 'newspaper' })).toBe(false);
    play(s, 'colonist', 'work', { building: 'town_hall' });
    play(s, 'politician', 'work', { building: 'newspaper' });
    play(s, 'politician', 'work', { building: 'newspaper' });
    expect(P(s).bells).toBe(1 + 3 + 3);
  });
  it('[R-8] workshop and factory', () => {
    const s = farm();
    build(s, 0, 'workshop', 'factory');
    P(s).wh = stock({ crops: 2 });
    turn(s, 0, 'craftsman', 'craftsman', 'craftsman', 'craftsman');
    play(s, 'craftsman', 'work', { building: 'workshop' });
    expect([P(s).wh.goods, P(s).wh.crops]).toEqual([2, 1]);
    play(s, 'craftsman', 'work', { building: 'factory' });
    expect([P(s).wh.goods, P(s).wh.crops]).toEqual([5, 0]);
    expect(canPlay(s, 'craftsman', 'work')).toBe(false);
  });
  it('[R-9] building limits', () => {
    const s = farm();
    P(s).wh = stock({ timber: 4 });
    turn(s, 0, 'colonist', 'colonist', 'builder', 'builder');
    expect(canPlay(s, 'colonist', 'build', { building: 'fort' })).toBe(false);
    play(s, 'colonist', 'build', { building: 'stockade' });
    expect(canPlay(s, 'colonist', 'build', { building: 'stockade' })).toBe(false);
    play(s, 'builder', 'build', { building: 'fort' });
    expect([P(s).wh.timber, P(s).buildings, s.buildingsLeft.fort]).toEqual([0, ['stockade', 'fort'], 0]);
    build(s, 0, 'docks', 'warehouse', 'chapel', 'school');
    P(s).wh = stock({ timber: 6 });
    turn(s, 0, 'colonist', 'colonist');
    expect(canPlay(s, 'colonist', 'build')).toBe(false);
  });
  it('[R-10] schooling: the agent played becomes any profession the school teaches, from the deck, the discard or the pier (DD-73)', () => {
    const s = farm();
    build(s, 0, 'school');
    s.agentDeck.push('soldier');
    turn(s, 0, 'criminal', 'farmer');
    P(s).discard = [];
    // A school takes anyone, a criminal too, and teaches 📖 professions only.
    expect(canPlay(s, 'criminal', 'teach', { target: 'soldier' })).toBe(true);
    expect(canPlay(s, 'criminal', 'teach', { target: 'priest' })).toBe(false);
    play(s, 'criminal', 'teach', { target: 'soldier' });
    expect(P(s).discard).toEqual(['soldier']);
    expect(s.agentDiscard).toContain('criminal');
    expect(P(s).hand).toEqual(['farmer']);
    // A university takes agents with 📖 or more and teaches 🎓 professions; a nation's agent leaves the game; the copy may come from the pier.
    build(s, 0, 'university');
    s.agentDeck = s.agentDeck.filter((c) => c !== 'dragoon');
    s.agentDiscard = s.agentDiscard.filter((c) => c !== 'dragoon');
    s.pier[0] = ['dragoon'];
    turn(s, 0, 'puritan_english', 'criminal');
    expect(canPlay(s, 'criminal', 'teach', { target: 'dragoon' })).toBe(false);
    play(s, 'puritan_english', 'teach', { target: 'dragoon' });
    expect(P(s).discard).toContain('dragoon');
    expect([...P(s).hand, ...P(s).deck, ...P(s).discard]).not.toContain('puritan_english');
    expect(s.agentDiscard).not.toContain('puritan_english');
    expect(s.pier.some((st) => st[0] === 'dragoon')).toBe(false);
  });
  it('[R-11] custom house', () => {
    const s = farm();
    build(s, 0, 'warehouse', 'custom_house');
    P(s).wh = stock({ goods: 2, timber: 3 });
    turn(s, 0, 'negotiant_dutch', 'smuggler');
    expect(canPlay(s, 'smuggler', 'customs')).toBe(false);
    play(s, 'negotiant_dutch', 'customs');
    // As in Europe (DD-100): any resources and amounts from the warehouse, at the price before the sale, the demand counted after it.
    act(s, { c: 'sell', r: 'goods', n: 2 }, { c: 'sell', r: 'timber', n: 1 });
    expect([P(s).gold, s.price.goods, P(s).wh.timber]).toEqual([2 * 8 + 2, 5, 2]); // DD-174: goods 7 + 1
  });
  it('[R-12] supply', () => {
    const s = farm();
    P(s).wh = stock({ food: 1 });
    P(s).deck = ['miner'];
    turn(s, 0, 'colonist', 'sailor');
    play(s, 'colonist', 'supply');
    expect([P(s).hand, P(s).wh.food]).toEqual([['sailor', 'miner'], 0]);
  });
  it('[R-14] smuggling', () => {
    const s = farm();
    P(s).wh = stock({ silver: 2 });
    turn(s, 0, 'smuggler', 'colonist');
    expect(canPlay(s, 'colonist', 'smuggle')).toBe(false);
    play(s, 'smuggler', 'smuggle', { r: 'silver' });
    expect([P(s).gold, s.price.silver, s.demand.silver]).toEqual([4, 5, 0]);
  });
  it('[R-15] crosses are capped, bells are not', () => {
    const s = farm();
    build(s, 0, 'chapel', 'town_hall');
    P(s).crosses = 15;
    P(s).bells = 30;
    turn(s, 0, 'colonist', 'colonist', 'colonist');
    play(s, 'colonist', 'work', { building: 'chapel' });
    play(s, 'colonist', 'work', { building: 'town_hall' });
    expect([P(s).crosses, P(s).bells]).toEqual([15, 31]);
  });
});

describe('Natives', () => {
  function village(o: Parameters<typeof settle>[3] = {}, n = 1) {
    const s = game(n);
    world(s, { [at(5, 5)]: 'grassland', [at(5, 6)]: 'grassland', [at(5, 9)]: 'grassland', [at(9, 9)]: 'mountains' });
    P(s).inf = at(5, 5);
    settle(s, 'sioux', at(5, 6), o);
    return s;
  }
  it('[N-1] a village belongs to its printed tribe, while its cards last; six settlements at most', () => {
    const s = game(1);
    const land: Parameters<typeof world>[1] = {}, forest = ['arawak', 'arawak', 'arawak', 'caribs', 'iroquois', 'tupi', 'tupi', 'tupi', 'iroquois'];
    for (let i = 0; i < 9; i++) land[at(2 + Math.floor(i / 3), 2 + (i % 3))] = { t: 'forest', poi: 'village', tribe: forest[i] };
    world(s, land);
    s.revealed[0] = false;
    runReveal(s, 0);
    // the third Arawak village has no card left and stays plain land; the limit stops at the sixth
    expect(s.settlements.map((x) => x.tribe)).toEqual(['arawak', 'arawak', 'caribs', 'iroquois', 'tupi', 'tupi']);
    expect(s.settlements.every((x) => s.map.tribe[x.cell] === x.tribe)).toBe(true);
    const t = game(1);
    world(t, { [at(2, 2)]: { t: 'tundra', poi: 'village' } });
    t.tribeDeck = t.tribeDeck.filter((x) => x !== 'inuit');
    t.revealed[0] = false;
    runReveal(t, 0);
    expect(t.settlements.length).toBe(0);
  });
  it('[N-2] settlements are numbered in order of appearance', () => {
    const s = village();
    settle(s, 'inca', at(9, 9));
    expect(s.settlements.map((x) => x.n)).toEqual([1, 2]);
  });
  it('[N-3] hostility is shared by the tribe and limited', () => {
    const s = village({ hostility: 2 });
    settle(s, 'sioux', at(5, 9));
    P(s).wh = stock({ goods: 1 });
    turn(s, 0, 'colonist', 'colonist');
    rig(s, 5, 5, 5);
    play(s, 'colonist', 'gift');
    expect(s.hostility.sioux).toBe(0);
    // A gift that brings the hostility to 0 allies that settlement with the giver (DD-194).
    expect(s.settlements.map((x) => x.ally)).toEqual([0, null]);
  });
  it('[N-4] a token must be adjacent', () => {
    const s = village({ hostility: 0 });
    P(s).crosses = 5;
    turn(s, 0, 'colonist', 'colonist');
    expect(canPlay(s, 'colonist', 'preach')).toBe(true);
    P(s).inf = at(5, 9);
    expect(canPlay(s, 'colonist', 'preach')).toBe(false);
    P(s).ship = at(4, 6);
    expect(canPlay(s, 'colonist', 'preach')).toBe(true);
  });
  it('[N-5] gift', () => {
    const s = village({ hostility: 5 });
    P(s).wh = stock({ goods: 1, food: 1 });
    s.price.goods = 4;
    turn(s, 0, 'colonist', 'colonist');
    // No dice: hostility falls by the Europe price of what is given (DD-101).
    play(s, 'colonist', 'gift', { r: 'food' });
    expect(s.hostility.sioux).toBe(5 - s.price.food);
    play(s, 'colonist', 'gift', { r: 'goods' });
    expect([s.hostility.sioux, P(s).wh.goods]).toEqual([Math.max(0, 5 - s.price.food - 4), 0]);
  });
  it('[N-6] preach', () => {
    const s = village({ hostility: 3, pop: 1 });
    P(s).crosses = 3;
    turn(s, 0, 'colonist', 'colonist');
    play(s, 'colonist', 'preach');
    expect([P(s).crosses, s.hostility.sioux, s.settlements[0].alive, P(s).discard.includes('indian'), s.nativesLeft, P(s).wh.crops]).toEqual([0, 4, false, true, 3, 0]);
    const min = game(1, defWith({ 'settings.natives.preachMin': 1 }));
    world(min, { [at(5, 5)]: 'grassland', [at(5, 6)]: 'grassland' });
    P(min).inf = at(5, 5);
    settle(min, 'sioux', at(5, 6), { hostility: 0 });
    turn(min, 0, 'colonist', 'colonist');
    expect(canPlay(min, 'colonist', 'preach')).toBe(false);
  });
  it('[N-7] a settlement defends with its population, or with a fixed value instead', () => {
    const s = village({ hostility: 2 });
    expect(settlementDefence(s, 3)).toBe(1); // DD-160
    s.def = { ...s.def, settings: { ...s.def.settings, natives: { ...s.def.settings.natives, settlementDefence: 0, populationDefends: true } } };
    expect(settlementDefence(s, 3)).toBe(3);
  });
  it('[N-7] attack', () => {
    const s = village({ hostility: 1, pop: 1 });
    turn(s, 0, 'soldier', 'colonist');
    play(s, 'soldier', 'attack');
    rig(s, 1, 1);
    act(s, { c: 'done' });
    expect([s.hostility.sioux, s.settlements[0].pop]).toEqual([5, 1]); // lost, still angry
    turn(s, 0, 'soldier', 'colonist');
    play(s, 'soldier', 'attack');
    rig(s, 5, 5);
    act(s, { c: 'done' }, { c: 'yes' });
    expect([s.settlements[0].alive, P(s).bells, P(s).discard.includes('indian'), P(s).wh.crops]).toEqual([false, s.def.settings.combat.victoryBells, true, 3]);
    const m = village({ pop: 2 });
    s.settlements = [];
    settle(m, 'inca', at(9, 9), { pop: 4 });
    const c = { attacker: 0, defender: null, token: 'infantry', mode: 'land', target: 'settlement', from: at(5, 5), cell: at(9, 9), bombard: false, card: 'soldier', a: [], d: [], top: null };
    expect(combatStrength(m, c as never).defence.total).toBe(3); // mountains 2 + 1, not the population of 4 (DD-160)
  });
  it('[N-8] loot goes to the player and the warehouse', () => {
    const s = village();
    settle(s, 'inca', at(5, 9), { pop: 1 });
    s.map.terrain[at(5, 8)] = 'grassland';
    P(s).inf = at(5, 8);
    turn(s, 0, 'dragoon', 'dragoon');
    play(s, 'dragoon', 'attack');
    rig(s, 5, 5, 5);
    act(s, { c: 'done' }, { c: 'no' });
    expect(P(s).gold).toBe(25);
    expect(P(s).discard).not.toContain('indian');
  });
  it('[N-9] alliance', () => {
    const s = village({ hostility: 1 });
    turn(s, 0, 'colonist', 'politician', 'scout');
    // Any agent (DD-195).
    expect([canPlay(s, 'colonist', 'alliance'), canPlay(s, 'politician', 'alliance'), canPlay(s, 'scout', 'alliance')]).toEqual([true, true, true]);
    s.hostility.sioux = 2;
    expect(canPlay(s, 'scout', 'alliance')).toBe(false);
    s.hostility.sioux = 1;
    play(s, 'scout', 'alliance');
    expect(s.settlements[0].ally).toBe(0);
    turn(s, 0, 'scout', 'colonist');
    expect(canPlay(s, 'scout', 'alliance')).toBe(false);
    runTasks(s, { t: 'node', node: { n: 'hostilityAll', add: 3 }, p: 0 });
    expect(s.settlements[0].ally).toBe(null);
  });
  it('[N-10] native agents are limited', () => {
    const s = village({ hostility: 0 });
    s.nativesLeft = 0;
    turn(s, 0, 'colonist', 'colonist');
    expect(canPlay(s, 'colonist', 'preach')).toBe(false);
  });
  it('[N-11] activation', () => {
    const s = village({ hostility: 2 }, 2);
    runTasks(s, { t: 'activate', n: 1 });
    expect(P(s).wh.food).toBe(0); // no colony
    colony(s, 1, at(9, 9));
    colony(s, 0, at(5, 9));
    for (const [h, food] of [[0, 1], [1, 2], [2, 3], [3, 3]]) { s.hostility.sioux = h; runTasks(s, { t: 'activate', n: 1 }); expect(P(s).wh.food).toBe(food); }
    s.hostility.sioux = 4;
    runTasks(s, { t: 'activate', n: 1 });
    expect([P(s).wh.food, P(s, 1).wh.food]).toEqual([1, 0]);
    runTasks(s, { t: 'activate', n: 6 });
    s.settlements[0].alive = false;
    s.hostility.sioux = 0;
    runTasks(s, { t: 'activate', n: 1 });
    expect(P(s).wh.food).toBe(1);
  });
  it('[N-12] raid', () => {
    const s = village({ hostility: 5 });
    colony(s, 0, at(5, 9));
    P(s).wh = stock({ silver: 3 });
    build(s, 0, 'docks', 'shipyard');
    runTasks(s, { t: 'raid', n: 1 });
    expect(legal(s)).toEqual([{ c: 'resources' }, { c: 'destroy', b: 'docks' }, { c: 'destroy', b: 'shipyard' }]); // the docks may go though the shipyard stands
    act(s, { c: 'resources' });
    expect(P(s).wh.silver).toBe(1);
    runTasks(s, { t: 'raid', n: 1 });
    expect(legal(s)).toEqual([{ c: 'destroy', b: 'docks' }, { c: 'destroy', b: 'shipyard' }]); // one resource is not enough
    act(s, { c: 'destroy', b: 'docks' });
    expect(P(s).buildings).toEqual(['shipyard']);
    P(s).buildings = [];
    runTasks(s, { t: 'raid', n: 1 });
    expect(P(s).wh.silver).toBe(0);
    P(s).wh = stock({ silver: 3 });
    build(s, 0, 'stockade', 'fort');
    s.logging = true;
    runTasks(s, { t: 'raid', n: 1 });
    expect(P(s).wh.silver).toBe(3);
    expect(s.log.filter((e) => e.e === 'raid').at(-1)).toMatchObject({ stopped: true }); // the table is told the stockade held
  });
  it('[N-12] with keptBy the stockade stops no raid but saves the buildings', () => {
    const s = village({ hostility: 5 });
    s.def = { ...s.def, settings: { ...s.def.settings, raid: { ...s.def.settings.raid, keptBy: 'stockade', stoppedBy: 'fort' } } };
    colony(s, 0, at(5, 9));
    P(s).wh = stock({ silver: 3 });
    build(s, 0, 'stockade', 'docks');
    runTasks(s, { t: 'raid', n: 1 });
    expect([P(s).wh.silver, P(s).buildings]).toEqual([1, ['stockade', 'docks']]); // resources only, the one choice left
  });
  it('[W-5] war-path: a hostile settlement sends its population to the nearest patriot colony', () => {
    const s = village({ hostility: 4 }, 2);
    colony(s, 0, at(5, 9));
    colony(s, 1, at(9, 9));
    const pop = s.settlements[0].pop;
    expect([...warParties(s, null)]).toEqual([[at(5, 9), pop]]);
    expect([...warParties(s, 0)]).toEqual([[at(9, 9), pop]]); // never the loyalist's colony
    expect([...warParties(s, null, { hostility: () => 3 })]).toEqual([]);
  });
  it('[N-13] Pocahontas lowers hostility for her owner only', () => {
    const s = village({ hostility: 4 }, 2);
    colony(s, 0, at(5, 9));
    P(s).wh = stock({ silver: 3 });
    father(s, 0, 'pocahontas');
    runTasks(s, { t: 'activate', n: 1 });
    expect([P(s).wh.silver, s.hostility.sioux]).toEqual([3, 4]);
  });
  it('[N-13] with Pocahontas a gift that leaves the hostility at 1 makes the alliance', () => {
    const s = village({ hostility: 2 });
    father(s, 0, 'pocahontas');
    P(s).wh = stock({ food: 1 });
    s.price.food = 1;
    turn(s, 0, 'colonist', 'colonist');
    play(s, 'colonist', 'gift', { r: 'food' });
    expect([s.hostility.sioux, s.settlements[0].ally]).toEqual([1, 0]);
  });
  it('[N-14] a settlement may appear next to a colony', () => {
    const s = game(1);
    world(s, { [at(5, 4)]: { t: 'grassland', poi: 'village' }, [at(5, 5)]: 'grassland' });
    colony(s, 0, at(5, 5));
    s.revealed[4] = false;
    runReveal(s, 4);
    expect(s.settlements.length).toBe(1);
  });
  it('[M-6] a ruin with no marker left in the box is not placed', () => {
    const s = game(1);
    world(s, { [at(5, 4)]: { t: 'grassland', poi: 'ruin' }, [at(5, 5)]: { t: 'grassland', poi: 'ruin' } });
    for (let i = 0; i < s.def.settings.markers.ruin - 1; i++) s.poi[at(9, i)] = 'ruin';
    s.revealed[4] = false;
    runReveal(s, 4);
    expect([s.poi[at(5, 4)], s.poi[at(5, 5)]]).toEqual(['ruin', undefined]);
  });
});
const runReveal = (s: ReturnType<typeof game>, f: number) => map.reveal(s, f, 0);

describe('Founding Father rules', () => {
  it('[B-1] limit of four, six with Jefferson', () => {
    const s = game(1);
    s.salon = ['thomas_jefferson', 'squanto', 'peter_minuit', 'john_rolfe', 'pocahontas'];
    P(s).fathers = ['francis_drake', 'jakob_fugger', 'pedro_cabral'];
    s.fatherDeck = s.fatherDeck.filter((f) => !P(s).fathers.includes(f));
    P(s).bells = 12;
    turn(s, 0, 'colonist', 'colonist');
    play(s, 'colonist', 'propaganda');
    // Jefferson brings the cheapest (DD-178), chosen among equals; the action's second Father then reaches the limit of six, so the action ends.
    act(s, { c: 'take', father: 'thomas_jefferson' }, { c: 'take', father: 'peter_minuit' }, { c: 'take', father: 'pocahontas' });
    expect(P(s).fathers).toContain('pocahontas');
    expect(P(s).fathers.length).toBe(6);
    expect(s.pending?.kind).not.toBe('propaganda');
    expect(s.salon.length).toBe(5);
  });
  const gain = (s: ReturnType<typeof game>, f: string) => {
    s.salon = [f, ...s.salon.filter((x) => x !== f)].slice(0, 5);
    return runTasks(s, { t: 'node', node: { n: 'cheapestFather' }, p: 0 });
  };
  const onGain = (s: ReturnType<typeof game>, f: string) => runTasks(s, { t: 'nodes', nodes: s.def.fathers[f].onGain, p: 0 });
  it('[B-2] Sepulveda gives two slaves, or as many as there are', () => {
    const s = game(1);
    s.agentDeck = s.agentDeck.filter((c) => c !== 'slave');
    s.agentDeck.unshift('slave');
    s.agentDiscard = ['slave'];
    onGain(s, 'juan_de_sepulveda');
    expect(P(s).discard.filter((c) => c === 'slave').length).toBe(2);
    onGain(s, 'juan_de_sepulveda');
    expect(P(s).discard.filter((c) => c === 'slave').length).toBe(2);
  });
  it('[B-3] Equiano replaces every slave, +1 🔔 each, while the agent deck lasts', () => {
    const s = game(1);
    P(s).bells = 0;
    Object.assign(P(s), { hand: ['slave'], deck: ['slave'], discard: ['colonist', 'colonist', 'colonist'] });
    s.agentDeck = ['miner', 'farmer'];
    onGain(s, 'olaudah_equiano');
    expect([...P(s).hand, ...P(s).deck, ...P(s).discard].sort()).toEqual(['colonist', 'colonist', 'colonist', 'farmer', 'miner']);
    expect(s.agentDiscard).toContain('slave');
    expect(P(s).bells).toBe(2);
    Object.assign(P(s), { hand: ['slave', 'slave'], deck: [], discard: ['colonist', 'colonist'] });
    s.agentDeck = ['farmer'];
    s.agentDiscard = [];
    onGain(s, 'olaudah_equiano');
    expect([...P(s).hand, ...P(s).discard].sort()).toEqual(['colonist', 'colonist', 'farmer', 'slave']);
  });
  it('[B-4] Las Casas: no attacks on natives', () => {
    const s = game(1);
    world(s, { [at(5, 5)]: 'grassland', [at(5, 6)]: 'grassland' });
    P(s).inf = at(5, 5);
    settle(s, 'sioux', at(5, 6), { hostility: 5 });
    father(s, 0, 'bartolome_de_las_casas');
    expect(attackOptions(s, 0, 'dragoon')).toEqual([]);
  });
  it('[B-5] production Fathers count their icon only', () => {
    const s = game(1);
    world(s, { [at(5, 5)]: 'grassland', [at(5, 6)]: 'forest' });
    colony(s, 0, at(5, 5));
    father(s, 0, 'eli_whitney');
    const y = (cell: number, icon: 'crops' | 'food') => cellYield(s, 0, 'colonist', cell, icon)!.total;
    // Whitney adds to goods only.
    expect([y(at(5, 5), 'crops'), y(at(4, 4), 'food')]).toEqual([1, 1]);
  });
  it('[B-6] Champlain founds anywhere legal, within the limit', () => {
    const s = game(2);
    world(s, { [at(5, 5)]: 'grassland', [at(5, 9)]: 'grassland', [at(9, 9)]: 'grassland', [at(2, 5)]: 'grassland' });
    P(s, 1).inf = at(5, 9);
    s.poi[at(9, 9)] = 'ruin';
    onGain(s, 'samuel_de_champlain');
    expect(legal(s).map((c) => c.cell ?? c.c)).toEqual([at(2, 5), at(5, 5), at(9, 9), 'skip']);
    // On a ruin: the colony takes its cube away, and no ruin card is drawn.
    const ruins = s.ruinDeck.length;
    act(s, { c: 'cell', cell: at(9, 9) });
    expect([s.poi[at(9, 9)], s.ruinDeck.length, s.colonies.at(-1)]).toEqual([undefined, ruins, { cell: at(9, 9), owner: 0 }]);
    for (const c of [at(5, 5), at(7, 7)]) colony(s, 0, c);
    onGain(s, 'samuel_de_champlain');
    expect(s.pending!.kind).toBe('stop');
  });
  it('[B-7] Jefferson brings the cheapest Father, chosen on ties', () => {
    const s = game(1);
    s.salon = ['squanto', 'peter_minuit', 'pocahontas'];
    gain(s, 'squanto');
    expect(legal(s).map((c) => c.father).sort()).toEqual(['peter_minuit', 'pocahontas']);
  });
  it('[B-8] Kosciuszko adds +1 for the stockade and +1 more for the fort', () => {
    const s = game(1);
    father(s, 0, 'thaddeus_kosciuszko');
    const d = () => buildingDefence(s, 0).reduce((n, x) => n + x.value, 0);
    build(s, 0, 'stockade');
    expect(d()).toBe(2);
    build(s, 0, 'fort');
    expect(d()).toBe(5);
  });
  it('[B-9] Arnold acts only for the loyalist', () => {
    const s = game(2);
    world(s, { [at(5, 5)]: 'grassland' });
    colony(s, 0, at(5, 5));
    father(s, 0, 'benedict_arnold');
    Object.assign(P(s), { bells: 9, hand: [], deck: [], discard: ['colonist'] });
    Object.assign(P(s, 1), { hand: [], deck: [], discard: [] });
    s.ref = 2;
    s.pending = null;
    s.stack = [];
    push(s, { t: 'warStart', reason: 'bells' });
    run(s);
    while (!s.over) { expect(s.pending!.kind).not.toBe('betray'); act(s, legal(s).find((c) => c.n === 0 || c.c === 'pass')!); }
  });
  it('[B-10] removed cards go where they belong', () => {
    const s = game(1);
    Object.assign(P(s), { hand: [], deck: ['colonist', 'indian', 'puritan_english', 'miner', 'miner', 'miner', 'miner'].reverse(), discard: [] });
    s.agentDiscard = [];
    s.nativesLeft = 3;
    event(s, 'seven_years_war');
    act(s, { c: 'remove' }, { c: 'remove' }, { c: 'remove' });
    expect(s.agentDiscard.filter((c) => c === 'colonist').length).toBe(1);
    expect(s.nativesLeft).toBe(4);
    expect(s.agentDiscard).not.toContain('puritan_english');
  });
});

describe('Event rules', () => {
  it('[V-1] one event per round without reshuffle', () => {
    const s = game(1);
    expect(s.eventDeck.length).toBe(22);
    s.eventDeck = [];
    P(s, 0).gold = 1;
    runTasks(s, { t: 'eventPhase' });
    act(s, { c: 'pay' });
    expect(s.round).toBe(2);
  });
  it('[V-2] effects in printed order, players from the first player', () => {
    const s = game(3);
    s.first = 1;
    for (const p of s.players) p.wh = stock({ crops: 1 });
    event(s, 'sugar_act');
    expect(s.pending).toMatchObject({ kind: 'sellOff', player: 1 });
    act(s, { c: 'sell', n: 1 });
    expect(P(s, 1).gold).toBe(2); // the price fell first
    expect(s.pending).toMatchObject({ player: 2 });
  });
  it('[V-3] a tie for the most picks nobody (DD-224); nobody if all have none', () => {
    const s = game(3);
    for (const p of s.players) { p.gold = 9; p.wh = stock({ goods: 2 }); }
    P(s, 2).wh = stock({ goods: 2 });
    P(s, 0).wh = stock({ goods: 1 });
    event(s, 'industrial_boom');
    expect([s.ref, s.pending?.kind]).toEqual([0, 'stop']); // nobody was asked to pay
    const t = game(3);
    event(t, 'industrial_boom');
    expect(t.ref).toBe(0);
    P(s, 1).wh = stock({ goods: 3 });
    event(s, 'industrial_boom');
    expect(s.pending).toMatchObject({ kind: 'payOrRef', player: 1 });
  });
  it('[V-4] stock is the warehouse, not the hold', () => {
    const s = game(1);
    P(s).hold = stock({ crops: 3 });
    event(s, 'sugar_act');
    expect(P(s).bells).toBe(0);
  });
  it('[V-5] price changes keep the demand track', () => {
    const s = game(2);
    s.demand.goods = 1;
    s.price.goods = 0;
    event(s, 'black_market');
    expect([s.price.goods, s.demand.goods]).toEqual([0, 1]);
  });
  it('[V-6] joint offers are secret', () => {
    const s = game(2);
    P(s).crosses = 3;
    P(s, 1).crosses = 5;
    s.ref = 5;
    event(s, 'the_great_awakening');
    act(s, { c: 'give', n: 3 });
    expect(P(s).crosses).toBe(3); // taken only when all have chosen
    act(s, { c: 'give', n: 5 });
    expect([P(s).crosses, P(s, 1).crosses, s.ref]).toEqual([0, 0, 3]);
  });
  it('[V-7] activation comes last', () => {
    const s = game(1);
    for (const e of Object.values(s.def.events)) {
      const i = e.do.findIndex((n) => n.n === 'activate');
      expect(i === -1 || i === e.do.length - 1).toBe(true);
    }
  });
  it('[V-8] REF per player counts all players', () => {
    const s = game(5);
    event(s, 'el_dorado_rumors');
    while (s.pending!.kind === 'sellAgents') act(s, { c: 'stop' });
    expect(s.ref).toBe(10);
  });
  it('[V-9] offered agents come from the deck or common discard', () => {
    const s = game(1);
    s.agentDeck = s.agentDeck.filter((c) => c !== 'corsair');
    s.agentDiscard = ['corsair'];
    P(s).gold = 5;
    event(s, 'silver_fleet');
    act(s, { c: 'yes' });
    expect([P(s).gold, P(s).discard.includes('corsair'), s.agentDiscard]).toEqual([0, true, []]);
    P(s).gold = 5;
    event(s, 'silver_fleet');
    expect(s.pending!.kind).toBe('stop');
  });
  it('[V-10] chapel and church together, one bell for town hall and newspaper, forest falls back to buildings', () => {
    const s = game(2);
    build(s, 0, 'chapel', 'church', 'town_hall', 'newspaper');
    event(s, 'the_great_awakening');
    expect(P(s).crosses).toBe(6);
    event(s, 'stamp_act');
    expect(P(s).bells).toBe(1);
    P(s).gold = 5;
    event(s, 'sacred_forest');
    expect(s.pending).toMatchObject({ kind: 'sacredForest', player: 0 });
    P(s, 1).wh = stock({ timber: 1 });
    P(s, 1).gold = 5;
    event(s, 'sacred_forest');
    expect(s.pending).toMatchObject({ player: 1 });
  });
  it('[V-11] smuggling uses the market price without bonuses or demand', () => {
    const s = game(1);
    P(s).wh = stock({ silver: 2 });
    event(s, 'black_market');
    act(s, { c: 'sell', r: 'silver', n: 2 });
    expect([P(s).gold, s.price.silver, s.ref]).toEqual([8, 5, 2]);
  });
});

describe('Ruin and wreck rules', () => {
  it('[X-1] infantry meets ruins, ships meet wrecks', () => {
    const s = game(1);
    world(s, { [at(5, 5)]: 'grassland', [at(5, 6)]: 'grassland' });
    s.poi[at(5, 6)] = 'ruin';
    s.ruinDeck.push('hidden_granaries');
    P(s).inf = at(5, 5);
    turn(s, 0, 'colonist', 'colonist');
    play(s, 'colonist', 'moveInfantry');
    act(s, { c: 'step', cell: at(5, 6) });
    expect([P(s).wh.food, s.poi[at(5, 6)], s.ruinDiscard]).toEqual([5, undefined, ['hidden_granaries']]);
  });
  it('[X-2] used cards are reshuffled when the deck is empty', () => {
    const s = game(1);
    s.wreckDeck = [];
    s.wreckDiscard = ['calm_seas'];
    s.move = { player: 0, token: 'ship', points: 2, ended: false, scout: false, card: 'colonist' };
    runTasks(s, { t: 'poi', p: 0, deck: 'wreck' });
    expect(s.wreckDiscard).toEqual(['calm_seas']);
    expect(s.move!.ended).toBe(true);
  });
  it('[X-3] only affordable options are offered', () => {
    const s = game(1);
    P(s).hand = [];
    poi(s, 'ruin', 'guide');
    expect(legal(s).map((c) => c.id)).toEqual(['threaten', 'leave']);
  });
  it('[X-4] the played agent qualifies, or one is discarded from hand', () => {
    const s = game(1);
    P(s).hand = ['dragoon', 'colonist'];
    P(s).discard = [];
    poi(s, 'ruin', 'predators_lair');
    opt(s, 'fight', { card: 'dragoon' });
    expect([P(s).gold, P(s).discard]).toEqual([5, ['dragoon']]);
    poi(s, 'ruin', 'predators_lair', 'soldier');
    expect(legal(s)[0]).toEqual({ c: 'option', id: 'fight' });
    P(s).hand = ['colonist'];
    poi(s, 'ruin', 'predators_lair');
    expect(legal(s).map((c) => c.id)).toEqual(['flee']);
  });
  it('[X-5] a scout ignores skulls', () => {
    const s = game(1);
    P(s).hand = [];
    P(s).deck = ['colonist', 'colonist', 'farmer', 'farmer', 'fisherman'];
    const owned = () => P(s).deck.length + P(s).discard.length, n = owned();
    poi(s, 'ruin', 'natives_ambush', 'scout');
    opt(s, 'flee');
    expect(owned()).toBe(n);
    poi(s, 'ruin', 'natives_ambush');
    opt(s, 'flee');
    expect(owned()).toBe(n - 1);
    poi(s, 'wreck', 'pirate_ambush', 'scout');
    opt(s, 'surrender');
    expect(P(s).damage).toBe(0);
  });
  it('[X-6] nearest settlement, chosen on ties, skipped if none', () => {
    const s = game(1);
    poi(s, 'ruin', 'desecrated_burial');
    opt(s, 'take');
    expect(P(s).gold).toBe(5);
    s.map.terrain[at(6, 8)] = 'grassland';
    s.map.terrain[at(6, 4)] = 'forest';
    settle(s, 'sioux', at(6, 8), { hostility: 1 });
    settle(s, 'tupi', at(6, 4), { hostility: 1 });
    poi(s, 'ruin', 'desecrated_burial');
    opt(s, 'take');
    act(s, { c: 'settlement', settlement: 2 });
    expect(s.hostility).toMatchObject({ sioux: 1, tupi: 2 });
  });
  it('[X-7] losses stop at zero, bell prices must be affordable', () => {
    const s = game(1);
    P(s).crosses = 1;
    poi(s, 'wreck', 'man_overboard');
    opt(s, 'abandon');
    expect(P(s).crosses).toBe(0);
    poi(s, 'wreck', 'message_in_a_bottle_2');
    expect(legal(s).map((c) => c.id)).toEqual(['spread']);
  });
});

describe('War', () => {
  /** `board` with a loyalist at 2 players, as printed, so a two-player game tests the loyalist's steps. */
  const TWO = boardWith({ 'settings.war.loyalistFrom': 2 });
  /** Two players with one colony each on grassland, player 0 more rebellious. */
  function eve(n = 2, tactic = 'gentlemans_war', d = TWO) {
    const s = game(n, d);
    world(s, { [at(5, 5)]: 'grassland', [at(9, 9)]: 'grassland', [at(5, 9)]: 'grassland' });
    colony(s, 0, at(5, 5));
    if (n > 1) colony(s, 1, at(9, 9));
    s.players.forEach((p, i) => { p.bells = 10 - i; Object.assign(p, { hand: [], deck: [], discard: ['colonist', 'colonist', 'soldier', 'captain'], inf: 'europe' }); });
    s.tacticDeck = [tactic];
    return s;
  }
  function start(s: ReturnType<typeof game>) { s.pending = null; s.stack = []; s.over = null; push(s, { t: 'warStart', reason: 'bells' }); run(s); return s; }
  /** Buy no militia and no mercenaries, up to the placing of cards. */
  const noBuys = (s: ReturnType<typeof game>) => { while (s.pending?.kind === 'militia' || s.pending?.kind === 'mercenaries') act(s, { c: s.pending.kind, n: 0 }); return s; };
  const passAll = (s: ReturnType<typeof game>) => {
    let n = 0;
    while (!s.over && n++ < 200) { const o = legal(s); act(s, o.find((c) => c.c === 'pass' || c.c === 'done' || c.c === 'skip' || c.n === 0) ?? o[0]); }
    return s;
  };
  it('[W-1] starts at 20 bells or after round 10', () => {
    const s = eve();
    P(s).bells = s.def.settings.war.bells;
    s.pending = null;
    s.stack = [];
    push(s, { t: 'roundEnd' });
    run(s);
    expect(s.war).not.toBe(null);
    const t = eve();
    runTasks(t, { t: 'roundEnd' });
    expect(t.war).toBe(null);
    const u = eve();
    u.round = 10;
    u.pending = null;
    u.stack = [];
    push(u, { t: 'roundEnd' });
    run(u);
    expect(u.war).not.toBe(null);
  });
  it('[W-2] the loyalist: the fewest bells', () => {
    const s = eve(3);
    expect(findLoyalist(s)).toBe(2);
    P(s, 0).bells = 7;
    expect(findLoyalist(s)).toBe(0);
    s.players.forEach((p, k) => { p.bells = s.def.settings.war.bells + 2 - k; });
    expect(findLoyalist(s)).toBe(2); // the fewest, even with 20 or more (DD-225)
    expect(findLoyalist(eve(1))).toBe(null);
  });
  it('[W-2] no loyalist when the fewest bells tie, whatever the crosses and gold (DD-179)', () => {
    const s = eve(3);
    P(s, 2).bells = P(s, 1).bells;
    expect(findLoyalist(s)).toBe(null);
    P(s, 1).gold = 1;
    P(s, 1).crosses = 2;
    expect(findLoyalist(s)).toBe(null);
    P(s, 1).crosses = 0;
    s.def = { ...s.def, settings: { ...s.def.settings, war: { ...s.def.settings.war, noLoyalistOnTie: false } } };
    P(s, 1).gold = 0;
    expect(findLoyalist(s)).toBe(2);
  });
  it('[W-2] no loyalist with 2 players (DD-58): the King attacks both colonies, the most rebellious plays first', () => {
    const s = start(eve(2, 'gentlemans_war', def));
    expect([s.war!.loyalist, s.war!.turn]).toEqual([null, [0, 1]]);
    expect(s.war!.sieges.map((x) => x.owner)).toEqual([0, 1]);
    expect(findLoyalist(eve(3, 'gentlemans_war', def))).toBe(2);
  });
  it('[W-3] one tactic is drawn', () => {
    const s = start(eve());
    expect([s.war!.tactic, s.tacticDeck.length]).toEqual(['gentlemans_war', 0]);
  });
  it('[W-4] the pool', () => {
    const s = eve(2, 'hessian_mercenaries');
    s.ref = 3;
    settle(s, 'sioux', at(5, 9), { hostility: 4 });
    start(s);
    // War-path (DD-158): the hostile settlement's people join the pool, all on the colony nearest it.
    const pop = s.settlements.at(-1)!.pop;
    expect(s.war!.pool).toBe(3 + 4 * 2 + pop);
  });
  it('[W-5] cubes are shared out evenly, the rest from the most rebellious, colony 1 first', () => {
    const s = eve(3);
    colony(s, 0, at(5, 9));
    s.ref = 5;
    start(s);
    expect(s.war!.sieges.map((x) => [x.owner, x.slot, x.cubes])).toEqual([[0, 1, 2], [0, 2, 2], [1, 1, 1]]);
    expect([rebelOrder(s), s.war!.turn, s.first]).toEqual([[0, 1, 2], [2, 0, 1], 2]); // the loyalist holds the first-player marker (DD-227)
    // Equal 🔔: the player nearer the first player comes first; ✝️ and 🟡 do not count (DD-226).
    s.first = 0;
    P(s, 0).bells = P(s, 1).bells;
    P(s, 1).crosses = 9;
    expect(rebelOrder(s).slice(0, 2)).toEqual([0, 1]);
  });
  it('[W-6] raising troops: the whole pool in hand, braves for everyone, militia for patriots, mercenaries for anyone', () => {
    const s = eve(2);
    s.ref = 1;
    P(s).gold = 11;
    P(s, 1).gold = 5;
    settle(s, 'sioux', at(5, 9), { hostility: 0, ally: 0 });
    settle(s, 'aztec', at(9, 5), { hostility: 0, ally: 1 });
    start(s);
    // The loyalist first: a brave, then mercenaries; no militia.
    expect(s.pending).toMatchObject({ kind: 'mercenaries', player: 1 });
    act(s, { c: 'mercenaries', n: 1 });
    expect(s.war!.gained[1]).toEqual(['brave', 'mercenary']);
    expect(s.pending).toMatchObject({ kind: 'militia', player: 0 });
    expect(legal(s).length).toBe(3); // two agents without 🗡️
    act(s, { c: 'militia', n: 2 }, { c: 'mercenaries', n: 2 });
    expect(s.war!.hands[0]).toEqual(['captain', 'soldier', 'brave', 'militia', 'militia', 'mercenary', 'mercenary']);
    expect([s.war!.swapped[0], P(s).bells, P(s).gold, s.war!.supply]).toEqual([['colonist', 'colonist'], 8, 1, { militia: 16, mercenary: 15 }]);
    // War cards and swapped agents all count as agents (DD-123).
    expect(scorePlayer(s, 0).parts).toContainEqual({ label: 'agents', value: Math.floor((4 + 5) / s.def.settings.score.agentsPerPoint) });
  });
  it('[W-7] placing: several cards on one slot a turn, clockwise from the loyalist, face down, until all pass', () => {
    const s = noBuys(start(eve(2)));
    s.ref = 1;
    expect(s.pending).toMatchObject({ kind: 'deploy', player: 1 });
    expect(legal(s).filter((c) => c.c === 'place' && c.card === 'captain').map((c) => c.siege)).toEqual([0, 1]);
    act(s, { c: 'place', card: 'captain', siege: 0 });
    // The same turn goes on at the same slot only.
    expect(legal(s).map((c) => c.siege ?? c.c)).toEqual([0, 0, 'done']);
    act(s, { c: 'place', card: 'colonist', siege: 0 }, { c: 'done' });
    expect(s.pending).toMatchObject({ kind: 'deploy', player: 0 });
    act(s, { c: 'place', card: 'soldier', siege: 1 }, { c: 'done' });
    const v = viewFor(s, 0).state.war!;
    expect([v.sieges[0].stacks[1], v.sieges[1].stacks[0], v.hands[1]]).toEqual([['?', '?'], ['soldier'], ['?', '?']]);
    act(s, { c: 'pass' }, { c: 'pass' });
    expect([s.war!.sieges[0].stacks, s.war!.sieges[1].stacks]).toEqual([{ 1: ['captain', 'colonist'] }, { 0: ['soldier'] }]);
    // A patriot never places on another patriot's colony.
    const t = eve(3);
    colony(t, 2, at(5, 9));
    start(t);
    expect(deployTargets(t, 0).map((i) => t.war!.sieges[i].owner)).toEqual([0, 2]);
    // A new stack on an enemy's slot takes a nation token; allies hold theirs: with none left, only slots already attacked.
    const u = eve(3);
    colony(u, 2, at(5, 9));
    colony(u, 2, at(7, 9));
    start(u);
    u.def = { ...u.def, settings: { ...u.def.settings, players: { ...u.def.settings.players, nationTokens: 2 } } };
    const enemy = deployTargets(u, 0).filter((i) => u.war!.sieges[i].owner === 2);
    expect(enemy).toHaveLength(2);
    u.war!.sieges[enemy[0]].stacks[0] = ['soldier'];
    u.settlements.push({ ...u.settlements[0], n: 99, alive: true, ally: 0 });
    expect(deployTargets(u, 0).filter((i) => u.war!.sieges[i].owner === 2)).toEqual([enemy[0]]);
  });
  it('[W-8] Washington and Revere', () => {
    const s = eve(2);
    s.ref = 1;
    father(s, 0, 'george_washington', 'paul_revere');
    P(s).discard = Array(8).fill('colonist');
    start(s);
    // Revere's 4 swaps are free, then Washington's are 2 for each bell.
    expect(legal(s).map((c) => c.bells)).toEqual([0, 0, 0, 0, 0, 1, 1, 2, 2]);
  });
  it('[W-9] attack strength', () => {
    const s = eve(2);
    s.ref = 3;
    start(s);
    s.war!.sieges[0].stacks = { 1: ['captain', 'colonist', 'corsair', 'brave', 'militia', 'mercenary'] };
    expect(siegeStrength(s, s.war!.sieges[0]).attack.total).toBe(3 + 6 + 2 + s.def.settings.war.allyCubes + 1 + 1); // the Captain: 1 for each of the 6 cards in its stack
  });
  it('[W-10] defence strength', () => {
    const s = eve(2);
    s.map.terrain[at(5, 5)] = 'forest';
    build(s, 0, 'stockade');
    P(s).inf = at(5, 5);
    P(s).ship = at(4, 4);
    s.ref = 1;
    start(s);
    s.war!.sieges[0].stacks = { 0: ['soldier', 'cannoneer', 'militia'] };
    // The pawn in the colony and the ship next to it add nothing (DD-219).
    expect(siegeStrength(s, s.war!.sieges[0]).defence.total).toBe(7);
  });
  it('[W-11] colonies not attacked are kept', () => {
    const s = passAll(start(eve(2)));
    expect(s.war!.sieges[0].fell).toBe(false);
    expect(s.war!.sieges[0].dice).toBeUndefined();
  });
  it('[W-12] dice decide when the attack is stronger', () => {
    const run2 = (dice: number[], ref: number) => { const s = eve(1); s.ref = ref; start(s); while (!s.over) { rig(s, ...dice); const o = legal(s); act(s, o.find((c) => c.c === 'pass' || c.n === 0) ?? o[0]); } return s.war!.sieges[0]; };
    expect(run2([1, 2, 3], 4)).toMatchObject({ attack: 4, defence: 1, fell: false });
    expect(run2([1, 2, 5], 4)).toMatchObject({ fell: true });
    expect(run2([], 20).dice!.length).toBe(19); // one die per point, however many (DD-231)
    const s = noBuys(start(Object.assign(eve(1), { ref: 1 })));
    act(s, { c: 'place', card: 'captain', siege: 0 }, { c: 'done' }, { c: 'pass' });
    expect(s.war!.sieges[0]).toMatchObject({ dice: [], fell: false });
  });
  it('[W-13] a fallen colony: the loyalist takes it if stronger than the King; a tie is a die each; else it is lost', () => {
    const fall = (card: string, ...tie: number[]) => {
      const s = eve(2);
      s.ref = 2;
      P(s, 1).discard = [card];
      P(s).discard = ['colonist', 'colonist'];
      noBuys(start(s));
      act(s, { c: 'place', card, siege: 0 });
      const gap = siegeStrength(s, s.war!.sieges[0]).attack.total - 1;
      while (!s.over) { rig(s, ...Array(gap).fill(5), ...tie); act(s, legal(s).find((c) => c.c === 'pass' || c.c === 'done' || c.n === 0)!); }
      expect(s.war!.sieges[0].fell).toBe(true);
      return s.war!.sieges[0].takenBy;
    };
    expect(fall('dragoon')).toBe(1);
    expect(fall('soldier', 6, 2)).toBe(1);
    expect(fall('soldier', 2, 6)).toBe(null);
    expect(fall('colonist')).toBe(null);
    // A colony the King takes scores for nobody.
    const s = passAll(start(Object.assign(eve(2), { ref: 0 })));
    s.war!.sieges[0].fell = true;
    expect([scorePlayer(s, 0).colonies, scorePlayer(s, 1).colonies]).toEqual([0, 1]);
  });
  it('[W-14] loyalist militia needs a loyalist', () => {
    const s = eve(2, 'loyalist_militia');
    P(s, 1).crosses = 4;
    start(s);
    expect([s.war!.gained[1].length, s.war!.supply.militia]).toEqual([4, s.def.settings.war.militiaCards - 4]);
    const solo = eve(1, 'loyalist_militia');
    P(solo).crosses = 4;
    expect(start(solo).war!.gained[0]).toEqual([]);
  });
  it('[W-15] cubes go to the most rebellious first; the order of the sieges changes no result', () => {
    const s = eve(3);
    P(s, 1).bells = 14;
    s.ref = 3;
    passAll(start(s));
    expect(s.war!.sieges.map((x) => [x.owner, x.cubes])).toEqual([[1, 2], [0, 1]]);
  });
  it('[W-20] colonies and bells by side', () => {
    const s = eve(2);
    passAll(start(s));
    expect(scorePlayer(s, 0).parts).toEqual(expect.arrayContaining([{ label: 'colonies', value: s.def.settings.score.patriotColony }, { label: 'bells', value: Math.floor(10 / s.def.settings.score.bellsPerPoint) }]));
    expect(scorePlayer(s, 1).parts).toEqual([{ label: 'colonies', value: s.def.settings.score.loyalistColony }]); // DD-104, DD-149
    s.war!.sieges[0].fell = true;
    s.war!.sieges[0].takenBy = 1;
    expect(scorePlayer(s, 0).colonies).toBe(0);
    expect(scorePlayer(s, 1).parts[0].value).toBe(2 * s.def.settings.score.loyalistColony);
  });
  it('[W-21] points for everything else, rounded down', () => {
    const s = game(1);
    Object.assign(P(s), { gold: 12, crosses: 7, deck: Array(9).fill('colonist'), hand: [], discard: [] });
    build(s, 0, 'docks', 'chapel');
    father(s, 0, 'squanto');
    // 4 🟡 a point; DD-176: 3 ✝️ a point
    expect(scorePlayer(s, 0).parts).toEqual([{ label: 'agents', value: 1 }, { label: 'crosses', value: 2 }, { label: 'gold', value: 3 }, { label: 'buildings', value: 2 }, { label: 'fathers', value: 1 }]);
    P(s).fathers = ['jakob_fugger'];
    expect(scorePlayer(s, 0).parts).toContainEqual({ label: 'gold', value: 4 });
  });
  it('[W-22] the winner holds a colony; ties go by gold, then crosses, then agents', () => {
    const s = eve(2);
    s.colonies = s.colonies.filter((c) => c.owner === 1);
    P(s).gold = 30;
    passAll(start(s));
    expect(s.over!.winners).toEqual([1]);
    // A nation with no colony is destroyed: nothing scores, not even its gold (DD-147).
    expect(s.over!.players[0]).toMatchObject({ score: 0, parts: [], qualifies: false });
    const t = eve(3);
    for (const p of t.players) p.bells = t.def.settings.war.bells;
    colony(t, 2, at(5, 9));
    P(t, 1).gold = 4;
    passAll(start(t));
    expect(t.over!.winners).toEqual([1]);
    const u = eve(3);
    for (const p of u.players) p.bells = u.def.settings.war.bells;
    colony(u, 2, at(5, 9));
    expect(passAll(start(u)).over!.winners).toEqual([0, 1, 2]);
    // Equal points and gold: more ✝️ wins (DD-229); 2 ✝️ score nothing.
    const w = eve(3);
    for (const p of w.players) p.bells = w.def.settings.war.bells;
    colony(w, 2, at(5, 9));
    P(w, 2).crosses = 2;
    expect(passAll(start(w)).over!.winners).toEqual([2]);
  });
  it('[W-23] nobody with a colony means nobody wins', () => {
    const s = eve(1);
    s.colonies = [];
    expect(passAll(start(s)).over!.winners).toEqual([]);
    expect(passAll(start(eve(1))).over!.winners).toEqual([0]);
  });
  it('[W-24] patriots may take a loyalist colony: the strongest there, a tie by a die each', () => {
    const s = noBuys(start(eve(2)));
    act(s, { c: 'place', card: 'colonist', siege: 1 }, { c: 'done' });
    act(s, { c: 'place', card: 'captain', siege: 1 }, { c: 'place', card: 'soldier', siege: 1 }, { c: 'done' });
    rig(s, 5, 5, 5, 5);
    passAll(s);
    expect([s.war!.sieges[1].fell, s.war!.sieges[1].takenBy]).toEqual([true, 0]);
    expect([scorePlayer(s, 0).colonies, scorePlayer(s, 1).colonies]).toEqual([2, 0]);
    const t = eve(3);
    colony(t, 2, at(5, 9));
    P(t, 2).discard = [];
    noBuys(start(t));
    act(t, { c: 'place', card: 'soldier', siege: 2 }, { c: 'done' }, { c: 'place', card: 'soldier', siege: 2 }, { c: 'done' });
    rig(t, 5, 5, 5, 2, 6);
    passAll(t);
    expect([t.war!.sieges[2].owner, t.war!.sieges[2].takenBy]).toEqual([2, 1]);
  });
});

describe('settings without a rule of their own', () => {
  it('activation thresholds and gift', () => {
    const s = game(1, defWith({ 'settings.activation.giftMaxHostility': 1, 'settings.activation.raidMinHostility': 3, 'settings.activation.gift': 2 }));
    world(s, { [at(5, 5)]: 'grassland', [at(5, 8)]: 'grassland' });
    colony(s, 0, at(5, 5));
    settle(s, 'sioux', at(5, 8), { hostility: 1 });
    runTasks(s, { t: 'activate', n: 1 });
    expect(P(s).wh.food).toBe(2);
    s.hostility.sioux = 2;
    runTasks(s, { t: 'activate', n: 1 });
    expect(P(s).wh.food).toBe(2);
    s.hostility.sioux = 3;
    runTasks(s, { t: 'activate', n: 1 });
    expect(P(s).wh.food).toBe(0);
  });
  it('price cap, hire and propaganda limits', () => {
    const s = game(1, defWith({ 'settings.market.maxPrice': 7, 'settings.propaganda.maxFathers': 1, 'settings.hire.max': 1 }));
    event(s, 'stamp_act');
    expect(s.price.goods).toBe(7); // goods start at the cap (DD-174)
    P(s).bells = 20;
    P(s).gold = 50;
    turn(s, 0, 'colonist', 'colonist', 'colonist');
    play(s, 'colonist', 'hire');
    act(s, { c: 'buy' });
    expect(s.pending!.kind).toBe('turn');
    s.salon = ['squanto', 'john_rolfe', 'pocahontas'];
    play(s, 'colonist', 'propaganda');
    act(s, { father: 'squanto' });
    expect(s.pending!.kind).toBe('turn');
  });
  it('REF strength with or without the tactic', () => {
    const ref = (d?: ReturnType<typeof defWith>) => {
      const s = d ? game(1, d) : game(1);
      s.war = { loyalist: null, tactic: 'ships_of_the_line', pool: 2, order: [0], turn: [0], sieges: [], hands: {}, gained: {}, swapped: {}, supply: { militia: 0, mercenary: 0 } };
      return siegeStrength(s, { owner: 0, cell: at(5, 5), slot: 1, cubes: 2, stacks: {}, betrayed: 0 }).ref;
    };
    // 2 cubes at strength 1 (DD-49): 2 without the tactic, 10 with Ships of the Line's bonus.
    expect([ref(), ref(defWith({ 'settings.war.refStrengthIncludesTactic': false }))]).toEqual([10, 2]);
  });
});
