/** What a player believes things are worth, in victory points. Tuned by self-play. */
export interface Weights {
  bell: number; gold: number; cross: number; timber: number; food: number; crops: number;
  /** Value of holding one more colony, after the risk of losing it. */
  /** Multipliers on what the war forecast says about colonies, 🗡️ and REF cubes. */
  colony: number; strength: number; ref: number;
  firstColony: number;
  explore: number; poi: number; trade: number; building: number; father: number; hire: number;
  alliance: number; native: number; raid: number; teach: number;
  /** How much of a better use elsewhere counts against spending a card. */
  regret: number;
  /** Leaning towards the King: 0 picks the better side, above 0 prefers loyalist, -1 never. */
  loyal: number;
  /** Cost of a bell to someone who wants to stay the least rebellious. */
  shun: number;
  /** Extra worth of keeping at least one colony, without which nobody can win. */
  qualify: number;
  /** Eagerness to end the game when ahead. */
  rush: number;
  noise: number;
}
export const BASE: Weights = {
  bell: 1, gold: 0.13, cross: 0.12, timber: 1, food: 1, crops: 0.3, colony: 1, firstColony: 8, strength: 1, ref: 1,
  explore: 0.35, poi: 1.2, trade: 1, building: 1, father: 1, hire: 2, alliance: 0.9, native: 0.6, raid: 0.5, teach: 0.6,
  regret: 0.4, loyal: 0, shun: 0.7, qualify: 10, rush: 0.3, noise: 0.02,
};
/** The win strategies a bot can follow (docs/strategies.md, DD-175); balanced follows none. */
export type Personality = 'balanced' | 'revolutionary' | 'trader' | 'expansionist' | 'loyalist' | 'explorer' | 'native_friend' | 'conquistador'
  | 'builder' | 'educator' | 'deckbuilder' | 'preacher';
export const PERSONALITIES: Record<Personality, Partial<Weights>> = {
  balanced: {},
  /** The bell race. */
  revolutionary: { bell: 1.6, rush: 2, ref: 0.4, loyal: -1 },
  /** The gold race; still builds and defends its colonies. */
  trader: { trade: 3, crops: 0.7, strength: 1.5, building: 1.2, qualify: 14 },
  /** Grows and harasses the other players where they are weak (the Colonialist and Raider together, DD-177). */
  expansionist: { colony: 1.4, raid: 3, strength: 1.2 },
  /** Stays low on bells and sides with the King. */
  loyalist: { loyal: 2, strength: 1.3, building: 1.3, gold: 0.2 },
  /** Ruins, wrecks and loot. */
  explorer: { explore: 2, poi: 4, native: 1.5, raid: 0.7, bell: 0.8 },
  /** Gifts and alliances, never raids. */
  native_friend: { alliance: 3, native: 0.3, raid: 0.3, bell: 0.8 },
  /** Eliminates the natives. */
  conquistador: { native: 3, strength: 1.4, hire: 2.8, alliance: 0.3 },
  /** All six buildings. */
  builder: { building: 2.5, timber: 1.4 },
  /** An army from an early school and university. */
  educator: { teach: 2.5, building: 1.3, strength: 1.3 },
  /** Hiring, preaching and crosses. */
  deckbuilder: { hire: 4, cross: 0.3, native: 1.1 },
  /** Gathers crosses. */
  preacher: { cross: 0.6, native: 1.2, bell: 0.8 },
};
