/**
 * The rulebook's chapters for the game's Compendium: packages/web/src/generated/rulebook.json, from rulebook/src/<lang>.html.
 * The values stay as `<rv p="…">`: the game fills them from the rules being played. Left out: the cover, contents and components,
 * setting up (the table's, done by the game) and the card references (the Compendium lists the cards from the rules themselves).
 * Run by `pnpm web:build`; usage: node rulebook/web.ts
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const at = (p: string) => fileURLToPath(new URL(p, import.meta.url));
/** A chapter as the sources have it: `part` is the part of the book it opens or continues (Learn to play, Strategy). */
interface Chapter { title: string; lead: string; img: string; part: string; html: string }
const squeeze = (s: string) => s.replace(/\s+/g, ' ').replace(/> </g, '><').trim();

function read(l: 'en' | 'ru') {
  // the game shows its own map, so what is said only for the printed book (`book-only`) stays out
  const src = readFileSync(at(`src/${l}.html`), 'utf8').replace(/\.\.\/\.\.\/packages\/web\/art\//g, 'art/').replace(/<span class="book-only">[\s\S]*?<\/span>/g, '');
  const chapters: Chapter[] = [];
  let glossary: [string, string][] = [], part = '';
  /** The card references' introductions and subheadings, by the table they introduce. */
  const refs: Record<string, { lead?: string; head?: string }> = {};
  for (const m of src.matchAll(/<section class="chapter([^"]*)"([^>]*)>([\s\S]*?)<\/section>/g)) {
    const [, cls, attrs, body] = m;
    part = /data-part="([^"]+)"/.exec(attrs!)?.[1] ?? part;
    if (body!.includes('of="map"') || body!.includes('of="symbols"')) continue;
    const head = /<header>([\s\S]*?)<\/header>/.exec(body!)?.[1] ?? '';
    const title = /<h2>([\s\S]*?)<\/h2>/.exec(head)?.[1]?.trim() ?? '';
    const rest = body!.slice(body!.indexOf('</header>') + 9);
    if (rest.includes('class="glossary"')) {
      glossary = [...rest.matchAll(/<dt>([\s\S]*?)<\/dt>\s*<dd>([\s\S]*?)<\/dd>/g)].map((x) => [squeeze(x[1]!), squeeze(x[2]!)]);
      continue;
    }
    if (cls!.includes('ref')) {
      const tables = [...rest.matchAll(/(?:<h3>([^<]*)<\/h3>[^]*?)?<rv-table of="(\w+)"/g)];
      tables.forEach((x, i) => (refs[x[2]!] = { ...(i ? {} : { lead: squeeze(/<p>([\s\S]*?)<\/p>/.exec(head)?.[1] ?? '') }), ...(x[1] ? { head: x[1].trim() } : {}) }));
      continue;
    }
    chapters.push({ title, lead: squeeze(/<p>([\s\S]*?)<\/p>/.exec(head)?.[1] ?? ''), img: /<img src="([^"]+)"/.exec(head)?.[1] ?? '', part, html: squeeze(rest) });
  }
  return { chapters, glossary, refs };
}
const en = read('en'), ru = read('ru');
if (en.chapters.length !== ru.chapters.length || en.glossary.length !== ru.glossary.length)
  throw new Error(`rulebook: the languages differ (chapters ${en.chapters.length}/${ru.chapters.length}, glossary ${en.glossary.length}/${ru.glossary.length})`);
const out = at('../packages/web/src/generated/rulebook.json');
writeFileSync(out, `${JSON.stringify({ en, ru })}\n`);
console.log(`${out.slice(at('..').length)}: ${en.chapters.length} chapters, ${en.glossary.length} glossary terms`);
