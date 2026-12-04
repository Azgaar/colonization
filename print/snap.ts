/** Close-up of pieces from a built page, for checking by eye: node print/snap.ts <html> <out.png> [first piece index] [count] [scale] */
import { Chrome } from "./chrome.ts";
const [file, out, i0 = "0", n = "1", sc = "4"] = process.argv.slice(2);
const c = await Chrome.open();
try {
  const p = await c.page();
  const rep = await p.load(file!, 1600, 1000);
  const r = (await p.eval(`(() => { const ps = [...document.querySelectorAll('.pc')].slice(${i0}, ${+i0! + +n!}); const rs = ps.map(e => e.getBoundingClientRect()); const x = Math.min(...rs.map(r => r.left)), y = Math.min(...rs.map(r => r.top)); return { x, y, width: Math.max(...rs.map(r => r.right)) - x, height: Math.max(...rs.map(r => r.bottom)) - y }; })()`)) as any;
  await p.png(out!, r, +sc!);
  console.log(JSON.stringify(rep));
} finally {
  await c.close();
}
