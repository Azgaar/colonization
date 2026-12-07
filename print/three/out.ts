/**
 * Where the 3D builds write. Everything to print, every build's ready plates, goes in one folder, print/dist/3d, named
 * `<build>-<plate>.3mf`, with a picture of each part beside them (`<build>-<name>.png`) and one README: the plates and each
 * build's own instructions. Every part's STL goes in print/three/models/, named `<build>-<part>.stl` (the models the builds
 * start from have no such prefix). Each build replaces only its own files.
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { ROOT } from "../model.ts";

export const DIST_3D = `${ROOT}/print/dist/3d`;
const MODELS = `${ROOT}/print/three/models`;

const BUILDS = [
  { dir: "tokens", cmd: "pnpm print:3d", what: "Tokens: ships, infantry and colonies by player colour, settlements, coins, ruin and wreck markers, round and first-player markers" },
  { dir: "nations", cmd: "pnpm print:3d:nations", what: "Nation tokens: two-colour squares with one filament swap" },
  { dir: "boards", cmd: "pnpm print:3d:boards", what: "Board overlays: rings on the Europe and nation boards that hold cubes, tiles and the round marker in place" },
  { dir: "map", cmd: "pnpm print:3d:map", what: "Map: the map board's frame and the map tiles' carriers" },
  { dir: "rig", cmd: "pnpm print:3d:rig", what: "Gluing rig for the map tiles" },
  { dir: "paint", cmd: "pnpm print:3d:paint", what: "Painting frame for the cubes" }
] as const;

export type Build = (typeof BUILDS)[number]["dir"];

/** A build's scratch folder, where it writes its README for the index. */
export const outDir = (b: Build) => `${ROOT}/print/dist/.build/3d-${b}`;

/** A plate's file name, without .3mf: the build's name first. */
export const plateName = (b: Build, name: string) => (name.startsWith(`${b}-`) ? name : `${b}-${name}`);
export const plateFile = (b: Build, name: string) => `${DIST_3D}/${plateName(b, name)}.3mf`;
export const previewFile = (b: Build, name: string) => `${DIST_3D}/${plateName(b, name)}.png`;
export const stlFile = (b: Build, name: string) => `${MODELS}/${plateName(b, name)}.stl`;

const filesOf = (dir: string, b: Build, ext: RegExp) => (existsSync(dir) ? readdirSync(dir).filter(f => f.startsWith(`${b}-`) && ext.test(f)).sort() : []);
const platesOf = (b: Build) => filesOf(DIST_3D, b, /\.3mf$/);

/** Removes a build's old plates, pictures and STLs, before it writes its new ones. */
export function clearPlates(b: Build) {
  mkdirSync(DIST_3D, { recursive: true });
  for (const f of filesOf(DIST_3D, b, /\.(3mf|png)$/)) rmSync(`${DIST_3D}/${f}`);
  for (const f of filesOf(MODELS, b, /\.stl$/)) rmSync(`${MODELS}/${f}`);
}

/** A build's own README, its title dropped and its headings a level down. */
const instructions = (b: Build) => {
  const f = `${outDir(b)}/README.md`;
  if (!existsSync(f)) return "";
  return readFileSync(f, "utf8")
    .replace(/^# .*\n+/, "")
    .replace(/^(#+) /gm, "#$1 ")
    .trim();
};

/** The README beside the plates: for each build its plates, then its own instructions. */
export function writeIndex() {
  mkdirSync(DIST_3D, { recursive: true });
  const parts = BUILDS.map(b => {
    const fs = platesOf(b.dir);
    if (!fs.length) return `## ${b.what}\n\nNot built yet: \`${b.cmd}\`.`;
    return `## ${b.what}

${fs.map(f => `- \`${f}\``).join("\n")}

Made by \`${b.cmd}\`.

${instructions(b.dir)}`;
  });
  writeFileSync(
    `${DIST_3D}/README.md`,
    `# Colonization — 3D-printed parts

Every plate to print, ready for the slicer, and how to print each; the pictures (\`*.png\`) show the parts. Each part's STL is in \`print/three/models/\`.

${BUILDS.map(b => `- [${b.what.split(":")[0]}](#${slug(b.what)})`).join("\n")}

${parts.join("\n\n")}
`
  );
}

/** A heading's anchor, as GitHub makes it. */
const slug = (h: string) =>
  h
    .toLowerCase()
    .replace(/[^\p{L}\p{N} -]/gu, "")
    .replace(/ /g, "-");
