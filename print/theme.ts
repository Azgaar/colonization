/**
 * Design variants. A card theme is a stylesheet in themes/cards/ laid over design.css (the cards' markup stays the same);
 * a badge theme (themes/badges/) draws the cards' badges and places them; a board theme is a module in themes/boards/ that draws
 * the boards (`export const boards`, `export const about`).
 * theme.json picks the ones `pnpm print` uses; `--cards=`, `--badges=` and `--boards=<name>` override it for one build;
 * `pnpm print:variants` draws every theme side by side to choose from.
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import type { Component } from "./layout.ts";
import { type Lang, ROOT } from "./model.ts";

export const THEMES = `${ROOT}/print/themes`;
const chosen = JSON.parse(readFileSync(`${ROOT}/print/theme.json`, "utf8")) as { cards: string; badges: string; boards: string };
const flag = (k: string) => process.argv.find(a => a.startsWith(`--${k}=`))?.slice(k.length + 3);
/** The themes in use; variants.ts changes them while it draws. */
export const theme = { cards: flag("cards") ?? chosen.cards, badges: flag("badges") ?? chosen.badges, boards: flag("boards") ?? chosen.boards };

export type Kind = "cards" | "badges" | "boards";
export const list = (kind: Kind) =>
  readdirSync(`${THEMES}/${kind}`)
    .filter(f => (kind === "boards" ? f.endsWith(".ts") : f.endsWith(".css")))
    .map(f => f.replace(/\.(css|ts)$/, ""))
    .sort();

/** The card and badge themes' stylesheets, as links for the page head. */
export function cardCss() {
  return (["cards", "badges"] as const)
    .map(k => {
      const f = `${THEMES}/${k}/${theme[k]}.css`;
      if (!existsSync(f)) throw new Error(`no ${k} theme ${theme[k]}: ${list(k).join(", ")}`);
      return `<link rel="stylesheet" href="file://${f}">`;
    })
    .join("\n");
}
/** What a card or badge theme says it is: the first comment of its stylesheet. */
export const cssAbout = (kind: "cards" | "badges", name: string) => /\/\*\s*([\s\S]*?)\*\//.exec(readFileSync(`${THEMES}/${kind}/${name}.css`, "utf8"))?.[1]!.replace(/\s*\n\s*\*?\s*/g, " ").trim() ?? "";

export interface BoardTheme {
  boards: (l: Lang) => Component[];
  about: string;
}
export async function boardTheme(name = theme.boards): Promise<BoardTheme> {
  const f = `${THEMES}/boards/${name}.ts`;
  if (!existsSync(f)) throw new Error(`no board theme ${name}: ${list("boards").join(", ")}`);
  return (await import(f)) as BoardTheme;
}
