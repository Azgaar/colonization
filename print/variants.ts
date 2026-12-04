/**
 * Design variants side by side: `pnpm print:variants [cards|badges|boards] [theme…] [en]`.
 * Draws a sample of every card theme (each kind of card, front and back), every badge theme (over the cream panel, on the cards
 * hardest to read them on)
 * and every board theme (each board) to print/dist/variants/<kind>/<theme>.jpg, and print/dist/variants/index.html to compare
 * them; pick one in theme.json.
 * `--index` only rewrites the page from the pictures already drawn.
 */
import { existsSync, mkdirSync, readdirSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { agents, buildings, events, fathers, pois, tactics, tribes } from "./cards.ts";
import { Chrome } from "./chrome.ts";
import { type Component, piece } from "./layout.ts";
import { type Lang, R, ROOT } from "./model.ts";
import { doc } from "./page.ts";
import { boardTheme, cssAbout, type Kind, list, theme } from "./theme.ts";
import { bundleArt } from "./web/bundle.ts";

const args = process.argv.slice(2).filter(a => !a.startsWith("--"));
const l: Lang = args.includes("en") ? "en" : "ru";
const indexOnly = process.argv.includes("--index");
const KINDS = ["cards", "badges", "boards"] as const;
const kinds = KINDS.filter(k => !args.some(a => (KINDS as readonly string[]).includes(a)) || args.includes(k));
const names = args.filter(a => ![...KINDS, "en", "ru"].includes(a));
const OUT = `${ROOT}/print/dist/variants`,
  BUILD = `${ROOT}/print/dist/.build`;
mkdirSync(BUILD, { recursive: true });
if (!existsSync(`${BUILD}/art.js`)) await bundleArt(`${BUILD}/art.js`);

/** The card sample: a nation's agent, a hired agent, a war card, a Father, an event, a ruin, a tribe, a tactic, two buildings, and two backs. */
function cardSample(): string {
  const pick = (c: Component, f: (id: string) => boolean = () => true) => ({ c, p: c.pieces.find(p => f(p.id)) ?? c.pieces[0]! });
  const own = Object.values(R.agents).find(a => a.nation)!.id,
    hired = Object.values(R.agents).find(a => !a.nation && a.price != null && a.edu === 2)?.id ?? "";
  const A = agents(l),
    B = buildings(l);
  const fronts = [
    pick(A, id => id === `agent-${own}`),
    pick(A, id => id === `agent-${hired}`),
    pick(A, id => id === "war-mercenary"),
    pick(fathers(l)),
    pick(events(l)),
    pick(pois("ruin", l)),
    pick(tribes(l)),
    pick(tactics(l)),
    pick(B, id => id.includes("school") || id.includes("church")),
    pick(B, id => id.includes("docks"))
  ];
  const card = (c: Component, html: string, id: string) =>
    `<div class="vs-pc" style="border-radius:${c.radius ?? 3}mm">${piece(c, html, id, 0)}</div>`;
  const F = fathers(l);
  return `<div class="vs">${fronts.map(({ c, p }) => card(c, p.front, p.id)).join("")}${card(A, A.pieces[0]!.back!, "back-agent")}${card(F, F.pieces[0]!.back!, "back-father")}</div>`;
}
/** The badge test: the cards whose top corners are hardest to read on (dark or busy pictures, pale icons), and one easy card. */
function badgeSample(): string {
  const want: [Component, string[]][] = [
    [agents(l), ["agent-scout", "agent-lumberjack", "agent-sailor", "war-mercenary"]],
    [fathers(l), ["father-bartolome_de_las_casas", "father-john_smith", "father-eli_whitney", "father-jakob_fugger", "father-benjamin_franklin"]],
    [tribes(l), ["tribe-inca", "tribe-aztec", "tribe-cherokee"]],
    [buildings(l), ["building-warehouse", "building-workshop", "building-factory", "building-docks"]]
  ];
  const card = (c: Component, html: string, id: string) => `<div class="vs-pc" style="border-radius:${c.radius ?? 3}mm">${piece(c, html, id, 0)}</div>`;
  return `<div class="vs">${want.flatMap(([c, ids]) => ids.map(id => c.pieces.find(p => p.id === id)!).map(p => card(c, p.front, p.id))).join("")}</div>`;
}
const SHEET_CSS = `body{background:#9a9da1} .vs{display:flex;flex-wrap:wrap;gap:5mm;padding:6mm;width:340mm;align-items:flex-start} .vs-pc{overflow:hidden;box-shadow:0 .6mm 2mm #0005} .vs-board{display:flex;flex-direction:column;gap:6mm;padding:6mm;width:max-content}`;

const chrome = await Chrome.open();
const shot = async (kind: string, name: string, body: string, script?: string) => {
  mkdirSync(`${OUT}/${kind}`, { recursive: true });
  const file = `${BUILD}/variant-${kind}-${name}.html`;
  writeFileSync(file, doc({ lang: l, css: SHEET_CSS, body, script, title: `${kind} ${name}` }));
  const page = await chrome.page();
  await page.load(file, 1800, 1000);
  const r = (await page.eval(`(() => { const b = document.body.firstElementChild.nextElementSibling.nextElementSibling.getBoundingClientRect(); return { x: 0, y: 0, width: Math.ceil(b.right), height: Math.ceil(b.bottom) }; })()`)) as { x: number; y: number; width: number; height: number };
  const png = `${OUT}/${kind}/${name}.png`;
  await page.png(png, r, kind === "boards" ? 1 : 2);
  await page.close();
  // JPEG for the gallery: sips is on every Mac
  execFileSync("sips", ["-s", "format", "jpeg", "-s", "formatOptions", "82", png, "--out", png.replace(/\.png$/, ".jpg")], { stdio: "ignore" });
  console.log(`${kind} ${name}`);
};
try {
  for (const kind of indexOnly ? [] : kinds) {
    for (const name of list(kind).filter(n => !names.length || names.some(x => n.includes(x)))) {
      if (kind === "cards") {
        theme.cards = name;
        await shot("cards", name, cardSample());
      } else if (kind === "badges") {
        const keep = theme.cards;
        theme.cards = "01-cream-panel";
        theme.badges = name;
        await shot("badges", name, badgeSample());
        theme.cards = keep;
      } else {
        const t = await boardTheme(name);
        const cs = t.boards(l);
        const script = cs.map(c => c.script ?? "").join("\n");
        await shot("boards", name, `<div class="vs-board">${cs.map(c => piece(c, c.pieces[0]!.front, c.pieces[0]!.id, 0)).join("")}</div>`, script);
      }
    }
  }
} finally {
  await chrome.close();
}

/* the gallery */
const boardAbout: Record<string, string> = {};
for (const n of list("boards")) boardAbout[n] = (await boardTheme(n)).about;
const section = (kind: Kind) => {
  const have = existsSync(`${OUT}/${kind}`) ? readdirSync(`${OUT}/${kind}`).filter(f => f.endsWith(".jpg")).map(f => f.slice(0, -4)) : [];
  const items = list(kind).filter(n => have.includes(n));
  return `<h2>${{ cards: "Cards", badges: "Card badges (over the cream panel)", boards: "Boards" }[kind]} <small>${items.length} variants · set "${kind}" in print/theme.json</small></h2>${items
    .map(n => {
      const about = (kind === "boards" ? boardAbout[n]! : cssAbout(kind, n)).replace(/^[^—]*—\s*/, "");
      return `<figure id="${kind}-${n}"><figcaption><b>${n}</b> ${about ? `— ${about}` : ""}</figcaption><a href="${kind}/${n}.png"><img src="${kind}/${n}.jpg" loading="lazy"></a></figure>`;
    })
    .join("")}`;
};
writeFileSync(
  `${OUT}/index.html`,
  `<!doctype html><meta charset="utf-8"><title>Colonization — design variants</title><style>body{font:15px/1.4 system-ui;margin:0;padding:24px;background:#1c1f23;color:#e8e2d4}h2{margin:32px 0 12px}h2 small{font-weight:400;color:#9a9;font-size:13px;margin-left:8px}figure{margin:0 0 28px}figcaption{margin-bottom:8px;color:#cfc8b8}figcaption b{color:#fff;font-size:17px}img{max-width:100%;border-radius:6px;display:block}</style><h1>Colonization — design variants</h1>${section("cards")}${section("badges")}${section("boards")}`
);
console.log(`${OUT}/index.html`);
