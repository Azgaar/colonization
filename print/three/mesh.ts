/** Meshes in and out: OpenSCAD's ASCII STL read into shared vertices; binary STL and 3MF (a zip of XML, written here) out. */
import { crc32, deflateRawSync } from "node:zlib";

export interface Mesh {
  v: number[]; // x, y, z, x, y, z …
  t: number[]; // vertex indices, three a triangle
}

export function parseStl(text: string): Mesh {
  const v: number[] = [],
    t: number[] = [],
    seen = new Map<string, number>();
  // vertices as OpenSCAD wrote them: the same text is the same point (rounding further would weld distinct points)
  for (const m of text.matchAll(/vertex\s+(\S+)\s+(\S+)\s+(\S+)/g)) {
    const k = `${m[1]} ${m[2]} ${m[3]}`;
    let i = seen.get(k);
    if (i === undefined) {
      i = v.length / 3;
      seen.set(k, i);
      v.push(+m[1]!, +m[2]!, +m[3]!);
    }
    t.push(i);
  }
  // drop triangles that collapsed to a line
  const keep: number[] = [];
  for (let i = 0; i < t.length; i += 3) if (t[i] !== t[i + 1] && t[i + 1] !== t[i + 2] && t[i] !== t[i + 2]) keep.push(t[i]!, t[i + 1]!, t[i + 2]!);
  return { v, t: keep };
}

export function bounds(m: Mesh) {
  const lo = [Infinity, Infinity, Infinity],
    hi = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < m.v.length; i++) {
    lo[i % 3] = Math.min(lo[i % 3]!, m.v[i]!);
    hi[i % 3] = Math.max(hi[i % 3]!, m.v[i]!);
  }
  return { lo, hi, size: hi.map((h, i) => h - lo[i]!) };
}

export function binaryStl(m: Mesh, name = "colonization"): Buffer {
  const n = m.t.length / 3,
    b = Buffer.alloc(84 + n * 50);
  b.write(name.slice(0, 79), 0, "ascii");
  b.writeUInt32LE(n, 80);
  for (let i = 0; i < n; i++) {
    const o = 84 + i * 50,
      p = [0, 1, 2].map(k => [0, 1, 2].map(c => m.v[m.t[i * 3 + k]! * 3 + c]!));
    const [a, c, d] = p as [number[], number[], number[]];
    const u = [c[0]! - a[0]!, c[1]! - a[1]!, c[2]! - a[2]!],
      w = [d[0]! - a[0]!, d[1]! - a[1]!, d[2]! - a[2]!];
    const nx = u[1]! * w[2]! - u[2]! * w[1]!,
      ny = u[2]! * w[0]! - u[0]! * w[2]!,
      nz = u[0]! * w[1]! - u[1]! * w[0]!,
      l = Math.hypot(nx, ny, nz) || 1;
    [nx / l, ny / l, nz / l, ...a, ...c, ...d].forEach((x, j) => b.writeFloatLE(x, o + j * 4));
  }
  return b;
}

/* ---- 3MF ---- */
export interface Part {
  name: string;
  mesh: Mesh;
  color: string; // #rrggbb
}
export interface Obj {
  name: string;
  parts: Part[];
}
/** A 3MF: every object with its parts as components, a part per filament, and each part's filament in Bambu Studio's
 *  model settings (checked by slicing with Bambu Studio's command line: the parts keep their filaments);
 *  `items` places objects on the plate (x, y in mm); without items each object is placed once, in a row. */
export function threeMf(objects: Obj[], items?: { obj: number; x: number; y: number }[], title = "Colonization"): Buffer {
  const colors = [...new Set(objects.flatMap(o => o.parts.map(p => p.color.toUpperCase())))];
  const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
  const res: string[] = [`<basematerials id="1">${colors.map(c => `<base name="${c}" displaycolor="${c}FF"/>`).join("")}</basematerials>`];
  const ext = (c: string) => colors.indexOf(c.toUpperCase()) + 1;
  let id = 2;
  const top: number[] = [],
    settings: string[] = [];
  for (const o of objects) {
    const ids: number[] = [];
    for (const p of o.parts) {
      const vs: string[] = [],
        ts: string[] = [];
      for (let i = 0; i < p.mesh.v.length; i += 3) vs.push(`<vertex x="${+p.mesh.v[i]!.toFixed(4)}" y="${+p.mesh.v[i + 1]!.toFixed(4)}" z="${+p.mesh.v[i + 2]!.toFixed(4)}"/>`);
      for (let i = 0; i < p.mesh.t.length; i += 3) ts.push(`<triangle v1="${p.mesh.t[i]}" v2="${p.mesh.t[i + 1]}" v3="${p.mesh.t[i + 2]}"/>`);
      res.push(`<object id="${id}" type="model" name="${esc(`${o.name} ${p.name}`)}" pid="1" pindex="${colors.indexOf(p.color.toUpperCase())}"><mesh><vertices>${vs.join("")}</vertices><triangles>${ts.join("")}</triangles></mesh></object>`);
      ids.push(id++);
    }
    res.push(`<object id="${id}" type="model" name="${esc(o.name)}"><components>${ids.map(i => `<component objectid="${i}"/>`).join("")}</components></object>`);
    settings.push(
      `<object id="${id}"><metadata key="name" value="${esc(o.name)}"/><metadata key="extruder" value="${ext(o.parts[0]!.color)}"/>${o.parts
        .map((p, k) => `<part id="${ids[k]}" subtype="normal_part"><metadata key="name" value="${esc(`${o.name} ${p.name}`)}"/><metadata key="extruder" value="${ext(p.color)}"/></part>`)
        .join("")}</object>`
    );
    top.push(id++);
  }
  const place = items ?? objects.map((_, i) => ({ obj: i, x: 20 + (i % 8) * 30, y: 20 + Math.floor(i / 8) * 30 }));
  const build = place.map(it => `<item objectid="${top[it.obj]}" transform="1 0 0 0 1 0 0 0 1 ${+it.x.toFixed(3)} ${+it.y.toFixed(3)} 0"/>`).join("");
  const model = `<?xml version="1.0" encoding="UTF-8"?>
<model unit="millimeter" xml:lang="en-US" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02">
<metadata name="Title">${esc(title)}</metadata>
<metadata name="Application">Colonization print/three</metadata>
<resources>${res.join("\n")}</resources>
<build>${build}</build>
</model>`;
  return zip([
    [
      "[Content_Types].xml",
      `<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="model" ContentType="application/vnd.ms-package.3dmanufacturing-3dmodel+xml"/></Types>`
    ],
    [
      "_rels/.rels",
      `<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Target="/3D/3dmodel.model" Id="rel0" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel"/></Relationships>`
    ],
    ["3D/3dmodel.model", model],
    ["Metadata/model_settings.config", `<?xml version="1.0" encoding="UTF-8"?>\n<config>\n${settings.join("\n")}\n</config>`]
  ]);
}

/** A zip archive, deflated, as 3MF packages are. */
function zip(files: [string, string][]): Buffer {
  const chunks: Buffer[] = [],
    central: Buffer[] = [];
  let off = 0;
  for (const [name, text] of files) {
    const data = Buffer.from(text, "utf8"),
      z = deflateRawSync(data, { level: 9 }),
      n = Buffer.from(name, "utf8"),
      crc = crc32(data);
    const h = Buffer.alloc(30);
    h.writeUInt32LE(0x04034b50, 0);
    h.writeUInt16LE(20, 4);
    h.writeUInt16LE(0, 6);
    h.writeUInt16LE(8, 8);
    h.writeUInt32LE(0, 10); // time, date
    h.writeUInt32LE(crc, 14);
    h.writeUInt32LE(z.length, 18);
    h.writeUInt32LE(data.length, 22);
    h.writeUInt16LE(n.length, 26);
    h.writeUInt16LE(0, 28);
    const c = Buffer.alloc(46);
    c.writeUInt32LE(0x02014b50, 0);
    c.writeUInt16LE(20, 4);
    c.writeUInt16LE(20, 6);
    c.writeUInt16LE(0, 8);
    c.writeUInt16LE(8, 10);
    c.writeUInt32LE(0, 12);
    c.writeUInt32LE(crc, 16);
    c.writeUInt32LE(z.length, 20);
    c.writeUInt32LE(data.length, 24);
    c.writeUInt16LE(n.length, 28);
    c.writeUInt32LE(off, 42);
    chunks.push(h, n, z);
    central.push(c, n);
    off += 30 + n.length + z.length;
  }
  const cd = Buffer.concat(central),
    e = Buffer.alloc(22);
  e.writeUInt32LE(0x06054b50, 0);
  e.writeUInt16LE(files.length, 8);
  e.writeUInt16LE(files.length, 10);
  e.writeUInt32LE(cd.length, 12);
  e.writeUInt32LE(off, 16);
  return Buffer.concat([...chunks, cd, e]);
}
