/* Bundles print/web/entry.ts for the print pages: the game's sprites, with data.ts swapped for print/web/shim.ts. */
import { rolldown } from "rolldown";
import { fileURLToPath } from "node:url";
const here = (p: string) => fileURLToPath(new URL(p, import.meta.url));
export async function bundleArt(out: string) {
  const shim = here("shim.ts");
  const b = await rolldown({
    input: here("entry.ts"),
    logLevel: "silent",
    plugins: [{ name: "print-shim", resolveId: (src: string, imp?: string) => (/(^|\/)data\.ts$/.test(src) && imp && !imp.includes("/print/web/") ? shim : null) }]
  });
  await b.write({ file: out, format: "iife", minify: true });
  await b.close();
}
