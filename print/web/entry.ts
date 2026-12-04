/* The game's drawings for the print pages, bundled for the browser (see print/build.ts): window.ART. */
import { D } from "./shim.ts";
import { Sprite } from "../../packages/web/src/map/sprites.ts";
import { emblemDisc, emblemArt, sealDisc, DEFS } from "../../packages/web/src/emblem.ts";

const as = (nation: string, color: string, buildings: string[] = []) => {
  D.players = [{ nation, color, buildings }];
  return 0;
};
(globalThis as any).ART = {
  DEFS,
  ship: (nation: string, color: string) => Sprite.ship(as(nation, color)),
  infantry: (nation: string, color: string) => Sprite.infantry(as(nation, color)),
  colony: (nation: string, color: string, buildings: string[] = []) => Sprite.colony({ owner: as(nation, color, buildings) } as never),
  village: (tribe: string, pop: number) => Sprite.village({ tribe, pop, alive: true } as never),
  ruin: (i: number) => Sprite.ruin(i),
  wreck: (i: number) => Sprite.wreck(i),
  redcoat: () => Sprite.redcoat(),
  emblemDisc: (n: string, x: number, y: number, s: number, color: string) => {
    D.nations[n] = { color };
    return emblemDisc(n, x, y, s, color);
  },
  emblemArt,
  sealDisc
};
