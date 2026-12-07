/**
 * The board game, ready to print at home on A4, built from the rules: `pnpm print [ru|en] [component…] [--no-gallery] [--only-gallery] [--hi] [--force]`.
 * A component is named by any part of its id (`buildings`, `08`, `coins`). Only what changed is made again: each PDF and picture is
 * stamped with its page and every local file the page loads (styles, art, pictures), and skipped while the stamp holds; `--force`
 * makes everything again.
 * Writes print/dist/<lang>/: one PDF per component, or per run of components cut alike (A4 sheets with crop marks, backs mirrored
 * for duplex, one component running on from the last on the same sheet), gallery/ (a picture of
 * each component: every different piece and back, cut and rounded, on white) and README.md (what is in the box, sizes,
 * paper, counts, how to print).
 * Everything is made from rules/ and the art: change a card or a rule, run it again.
 */
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { agents, buildings, events, fathers, pois, tactics, tribes } from "./cards.ts";
import { Chrome, type Page } from "./chrome.ts";
import { gallery, home, printFiles, type Component } from "./layout.ts";
import { type Lang, ROOT } from "./model.ts";
import { doc } from "./page.ts";
import { readme } from "./readme.ts";
import { tiles } from "./tiles.ts";
import { tokens } from "./tokens.ts";
import { aids } from "./aids.ts";
import { bundleArt } from "./web/bundle.ts";
import { boards } from "./boards.ts";

const args = process.argv.slice(2);
const flags = new Set(args.filter(a => a.startsWith("--")));
const words = args.filter(a => !a.startsWith("--"));
const langs = (words.filter(w => w === "ru" || w === "en") as Lang[]).length ? (words.filter(w => w === "ru" || w === "en") as Lang[]) : (["ru", "en"] as Lang[]);
const only = words.filter(w => w !== "ru" && w !== "en");
const galleryOnly = flags.has("--only-gallery");
const wantGallery = galleryOnly || !flags.has("--no-gallery");
const force = flags.has("--force");
const scale = flags.has("--hi") ? 4 : 2;

export const components = (l: Lang): Component[] => [
  tiles(),
  ...boards(l),
  agents(l),
  buildings(l),
  fathers(l),
  events(l),
  pois("ruin", l),
  pois("wreck", l),
  tribes(l),
  tactics(l),
  aids(l),
  ...tokens(l)
];

const DIST = `${ROOT}/print/dist`,
  BUILD = `${DIST}/.build`,
  STAMPS = `${BUILD}/stamps`;
mkdirSync(STAMPS, { recursive: true });

/** What a page is made of: its HTML and every local file it names, styles and scripts by content, pictures by size and date. */
function stamp(html: string, extra: string) {
  const h = createHash("sha1").update(html).update(extra);
  for (const url of new Set(html.match(/file:\/\/[^"'\s)<>]+/g) ?? [])) {
    const f = decodeURI(url.slice(7));
    if (!existsSync(f)) h.update(`${f}:none`);
    else if (/\.(css|js)$/.test(f)) h.update(readFileSync(f));
    else {
      const st = statSync(f);
      h.update(`${f}:${st.size}:${st.mtimeMs}`);
    }
  }
  return h.digest("hex");
}
await bundleArt(`${BUILD}/art.js`);
const chrome = await Chrome.open();
const problems: string[] = [];
try {
  for (const l of langs) {
    const out = `${DIST}/${l}`;
    mkdirSync(`${out}/gallery`, { recursive: true });
    const all = components(l).sort((a, b) => a.id.localeCompare(b.id));
    const chosen = all.filter(c => !only.length || only.some(o => c.id.includes(o)));
    if (!chosen.length) throw new Error(`no component matches ${only.join(", ")}: ${all.map(c => c.id).join(", ")}`);
    const files = printFiles(all);
    // a full build clears what no component makes any more
    if (!only.length) {
      const ids = { ".pdf": new Set(files.map(f => f.file.id)), ".png": new Set(all.map(c => c.id)) };
      for (const [dir, ext] of [[out, ".pdf"], [`${out}/gallery`, ".png"]] as const)
        for (const f of readdirSync(dir)) if (f.endsWith(ext) && !ids[ext].has(f.slice(0, -ext.length))) rmSync(`${dir}/${f}`);
    }
    const sheets = Object.fromEntries(files.map(f => [f.file.id, home(f.file, l).sheets]));
    // each component's gallery picture, then each print file that holds a chosen component
    const jobs = [
      ...(wantGallery ? chosen.map(c => ({ c, kind: "gallery" as const })) : []),
      ...files.filter(f => f.parts.some(p => chosen.includes(p))).map(f => ({ c: f.file, kind: "home" as const }))
    ];
    for (const { c, kind: which } of jobs) {
      const t0 = Date.now();
      let page: Page | null = null;
      const made: string[] = [];
      /** Makes one output from one page, unless its stamp says nothing changed since it was made. */
      const job = async (kind: string, d: { css: string; body: string }, w: number, target: string, make: (p: Page) => Promise<void>) => {
        const html = doc({ lang: l, css: d.css, body: d.body, script: c.script, title: `${c.title[l]} · ${kind}` });
        const key = stamp(html, `${w}:${kind === "gallery" ? scale : ""}`),
          sf = `${STAMPS}/${l}-${c.id}-${kind}.json`;
        const old = existsSync(sf) ? (JSON.parse(readFileSync(sf, "utf8")) as { key: string; fit: [string, number][] }) : null;
        let fit = old?.fit ?? [];
        if (force || old?.key !== key || !existsSync(target)) {
          const file = `${BUILD}/${l}-${c.id}-${kind}.html`;
          writeFileSync(file, html);
          page ??= await chrome.page();
          fit = ((await page.load(file, w, 1000)) as { fit?: [string, number][] }).fit ?? [];
          await make(page);
          writeFileSync(sf, JSON.stringify({ key, fit }));
          made.push(kind);
        }
        for (const [id, z] of fit) if (z < 0.86) problems.push(`${l} ${c.id} ${id}: text set at ${Math.round(z * 100)}%`);
      };
      if (which === "gallery")
        await job("gallery", gallery(c), 1600, `${out}/gallery/${c.id}.png`, async p => {
          const [w, h] = (await p.eval(`(r => [r.width, r.height])(document.querySelector('.gallery').getBoundingClientRect())`)) as [number, number];
          await p.png(`${out}/gallery/${c.id}.png`, { x: 0, y: 0, width: Math.ceil(w), height: Math.ceil(h) }, scale);
        });
      if (which === "home") {
        if (!galleryOnly) await job("home", home(c, l), 1400, `${out}/${c.id}.pdf`, p => p.pdf(`${out}/${c.id}.pdf`));
      }
      await (page as Page | null)?.close();
      if (made.length) console.log(`${l} ${c.id}: ${made.join(" + ")}, ${((Date.now() - t0) / 1000).toFixed(1)} s`);
    }
    console.log(`${l}: ${chosen.length} components checked`);
    if (!only.length) writeFileSync(`${out}/README.md`, readme(files, sheets, l));
  }
} finally {
  await chrome.close();
}
if (problems.length) console.log(`\nText made smaller to fit (check these):\n${[...new Set(problems)].join("\n")}`);
