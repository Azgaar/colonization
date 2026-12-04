/**
 * Headless Chrome over the DevTools protocol, with nothing to install: the print build opens its pages here,
 * waits for fonts, pictures and text fitting, and saves each page as a PDF (vector text, pictures at full resolution) or a PNG preview.
 */
import { spawn, type ChildProcess } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const CANDIDATES = [
  process.env.CHROME_PATH,
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/Applications/Chromium.app/Contents/MacOS/Chromium",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe"
].filter(Boolean) as string[];

type Pending = { ok: (v: any) => void; no: (e: Error) => void };

export class Chrome {
  private ws!: WebSocket;
  private id = 0;
  private pending = new Map<number, Pending>();
  private listeners: ((m: any) => void)[] = [];
  private proc!: ChildProcess;
  private dir = mkdtempSync(join(tmpdir(), "col-print-"));

  static async open(): Promise<Chrome> {
    const c = new Chrome();
    await c.start();
    return c;
  }

  private async start() {
    const { existsSync } = await import("node:fs");
    const bin = CANDIDATES.find(p => existsSync(p));
    if (!bin) throw new Error("Chrome not found: set CHROME_PATH");
    this.proc = spawn(
      bin,
      [
        "--headless=new",
        "--remote-debugging-port=0",
        `--user-data-dir=${this.dir}`,
        "--no-first-run",
        "--no-default-browser-check",
        "--allow-file-access-from-files",
        "--hide-scrollbars",
        "--font-render-hinting=none",
        "about:blank"
      ],
      { stdio: ["ignore", "ignore", "pipe"] }
    );
    const url = await new Promise<string>((ok, no) => {
      let buf = "";
      const t = setTimeout(() => no(new Error("Chrome did not start")), 20000);
      this.proc.stderr!.on("data", (d: Buffer) => {
        buf += d.toString();
        const m = /DevTools listening on (ws:\/\/\S+)/.exec(buf);
        if (m) {
          clearTimeout(t);
          ok(m[1]!);
        }
      });
    });
    this.ws = new WebSocket(url);
    await new Promise<void>((ok, no) => {
      this.ws.onopen = () => ok();
      this.ws.onerror = () => no(new Error("DevTools socket failed"));
    });
    this.ws.onmessage = ev => {
      const m = JSON.parse(String(ev.data));
      if (m.id && this.pending.has(m.id)) {
        const p = this.pending.get(m.id)!;
        this.pending.delete(m.id);
        if (m.error) p.no(new Error(`${m.error.message} ${m.error.data ?? ""}`));
        else p.ok(m.result);
      } else for (const l of this.listeners) l(m);
    };
  }

  send(method: string, params: Record<string, unknown> = {}, sessionId?: string): Promise<any> {
    const id = ++this.id;
    this.ws.send(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) }));
    return new Promise((ok, no) => this.pending.set(id, { ok, no }));
  }

  /** A new tab; `load` opens a file in it and waits until it is ready to print. */
  async page(): Promise<Page> {
    const { targetId } = await this.send("Target.createTarget", { url: "about:blank" });
    const { sessionId } = await this.send("Target.attachToTarget", { targetId, flatten: true });
    const p = new Page(this, sessionId, targetId);
    await p.call("Page.enable");
    await p.call("Runtime.enable");
    return p;
  }

  on(f: (m: any) => void) {
    this.listeners.push(f);
    return () => (this.listeners = this.listeners.filter(x => x !== f));
  }

  async close() {
    try {
      await this.send("Browser.close");
    } catch {}
    this.proc.kill();
    try {
      rmSync(this.dir, { recursive: true, force: true });
    } catch {}
  }
}

export class Page {
  private c: Chrome;
  private session: string;
  private target: string;
  constructor(c: Chrome, session: string, target: string) {
    this.c = c;
    this.session = session;
    this.target = target;
  }
  call(method: string, params: Record<string, unknown> = {}) {
    return this.c.send(method, params, this.session);
  }

  /** Opens an HTML file and waits for its load, its fonts, every picture and the page's own `window.ready` promise (text fitting). */
  async load(file: string, width = 1200, height = 900) {
    await this.call("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: false });
    const loaded = new Promise<void>(ok => {
      const off = this.c.on(m => {
        if (m.sessionId === this.session && m.method === "Page.loadEventFired") {
          off();
          ok();
        }
      });
    });
    await this.call("Page.navigate", { url: pathToFileURL(file).href });
    await loaded;
    const r = await this.eval(
      `(async () => { await document.fonts.ready; await Promise.all([...document.images].map(i => i.complete ? 0 : new Promise(r => { i.onload = i.onerror = r; }))); if (window.ready) await window.ready; return JSON.stringify(window.report || {}); })()`
    );
    return JSON.parse(r as string) as Record<string, unknown>;
  }

  async eval(expression: string) {
    const r = await this.call("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error(`page: ${r.exceptionDetails.exception?.description ?? r.exceptionDetails.text}`);
    return r.result.value;
  }

  /** The page as a PDF, its paper as the CSS @page sizes say. */
  async pdf(out: string) {
    const { stream } = await this.call("Page.printToPDF", {
      printBackground: true,
      preferCSSPageSize: true,
      displayHeaderFooter: false,
      margin: 0,
      marginTop: 0,
      marginBottom: 0,
      marginLeft: 0,
      marginRight: 0,
      transferMode: "ReturnAsStream"
    });
    const chunks: Buffer[] = [];
    for (;;) {
      const r = await this.call("IO.read", { handle: stream, size: 8 << 20 });
      chunks.push(Buffer.from(r.data, r.base64Encoded ? "base64" : "utf8"));
      if (r.eof) break;
    }
    await this.call("IO.close", { handle: stream });
    writeFileSync(out, Buffer.concat(chunks));
  }

  /** A PNG of a region of the page (CSS pixels), at `scale` device pixels per CSS pixel. */
  async png(out: string, clip: { x: number; y: number; width: number; height: number }, scale = 1) {
    const r = await this.call("Page.captureScreenshot", {
      format: "png",
      clip: { ...clip, scale },
      captureBeyondViewport: true,
      fromSurface: true
    });
    writeFileSync(out, Buffer.from(r.data, "base64"));
  }

  async close() {
    await this.c.send("Target.closeTarget", { targetId: this.target });
  }
}
