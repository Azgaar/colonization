/* Stands in for the interface's data.ts when the print pages draw the game's own sprites (ships, infantry, settlements, colonies, ruins, wrecks):
 * the sprites ask only for the players' nations and colours and where the emblems are. The print page fills `D.players` before each drawing. */
export const D: { players: { nation: string; color: string; buildings: string[] }[]; nations: Record<string, { color: string }> } = {
  players: [],
  nations: {}
};
export const CELL = 64;
export const W = 18;
export const art = { emblem: (id: string) => `${(globalThis as any).EMBLEMS}/${id}.svg` };
export const colonyAt = () => null;
export const settlementAt = () => null;
