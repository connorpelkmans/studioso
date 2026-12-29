// node tests/wb-thickness.e2e.js
// Each thickness of the whiteboard's pen, highlighter and shapes draws a line of its own thickness, the one shown on the button, with the whole
// board in view and zoomed in, on a computer and a phone; it is kept after the page is loaded again. On a phone, options swiped sideways stay
// there when one is picked
const http = require("http"), fs = require("fs"), path = require("path"), assert = require("assert");
const {chromium, executablePath} = require("./pw");
const root = path.join(__dirname, "..");
const MIME = {".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".png": "image/png", ".css": "text/css", ".svg": "image/svg+xml", ".woff2": "font/woff2"};
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, "http://x").pathname); if (p === "/") p = "/index.html";
  const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end("no"); return; }
  res.writeHead(200, {"content-type": MIME[path.extname(f)] || "application/octet-stream"}); fs.createReadStream(f).pipe(res);
});
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
const SEED = {v: 2, courses: [], tasks: [], decks: [], files: [], events: [], settings: {}, updated: 1, notes: [{id: "w1", text: "Lecture 4", wb: {v: 1, tpl: "blank"}, courseId: "", board: "", created: 1, updated: 1}]};
(async () => {
  await new Promise(r => server.listen(0, r)); const base = "http://localhost:" + server.address().port + "/";
  const browser = await chromium.launch({executablePath}), errs = [];
  try {
    for (const [where, opts] of [["computer", {viewport: {width: 1280, height: 860}}], ["phone", {viewport: {width: 402, height: 874}, isMobile: true, hasTouch: true}]]) {
      const ctx = await browser.newContext(opts);
      await ctx.addInitScript(seed => { window.__SB_TEST = true; for (const k of [["studioso:welcomed", "1"], ["studioso:sb", '"local"'], ["sb:onboarded", "1"], ["studyboard:tour", "1"], ["studyboard:notesView", "wb"], ["studyboard:wbCur", "w1"]]) localStorage.setItem(k[0], k[1]); if (!localStorage.getItem("coursework:v2")) localStorage.setItem("coursework:v2", JSON.stringify(seed)); }, SEED);
      const page = await ctx.newPage(); page.on("pageerror", e => errs.push(e.message));
      const open = async () => { await page.waitForSelector("#view", {state: "attached"}); await page.waitForTimeout(1200); await page.evaluate(() => { document.querySelectorAll("dialog[open]").forEach(d => d.close()); document.querySelector('nav.tabs [data-tab="notes"]').click(); }); await page.waitForSelector(".wb-stage .wb-frame"); await page.waitForTimeout(500); };
      await page.goto(base); await open();
      const wb = (a, id) => page.evaluate(([a, id]) => document.querySelector(`.wb-stage [data-wb="${a}"]${id != null ? `[data-id="${id}"]` : ""}`).click(), [a, id]);
      const z = () => page.evaluate(() => SBWB.cam().z);
      // a line across the board at share y of the frame; how thick it is on the screen, by counting the drawn pixels down its middle: being drawn, then done
      const thick = () => page.evaluate(() => { const f = document.querySelector(".wb-frame").getBoundingClientRect(); return Math.max(...[...document.querySelectorAll(".wb-frame canvas")].map(c => { const k = c.width / c.getBoundingClientRect().width, x = Math.round((f.left + f.width * .5 - c.getBoundingClientRect().left) * k), d = c.getContext("2d").getImageData(x, 0, 1, c.height).data; let m = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 60) m++; return m / k; })); });
      const line = async y => {
        const [x0, x1, yy] = await page.evaluate(y => { const f = document.querySelector(".wb-frame").getBoundingClientRect(); return [f.left + f.width * .35, f.left + f.width * .65, f.top + f.height * y]; }, y);
        const ev = (t, x) => page.evaluate(([t, x, y, touch]) => document.querySelector(".wb-frame").dispatchEvent(new PointerEvent(t, {pointerId: 1, pointerType: touch ? "pen" : "mouse", isPrimary: true, clientX: x, clientY: y, bubbles: true, cancelable: true, buttons: t === "pointerup" ? 0 : 1, button: t === "pointermove" ? -1 : 0, pressure: .5})), [t, x, yy, where === "phone"]);
        await ev("pointerdown", x0); for (let i = 1; i <= 6; i++) await ev("pointermove", x0 + (x1 - x0) * i / 6); await page.waitForTimeout(60);
        const a = await thick(); await ev("pointerup", x1); await page.waitForTimeout(120); const b = await thick();
        await wb("undo"); await page.waitForTimeout(80); return [a, b];
      };
      const near = (got, want) => got.every((g, i) => g.every(v => Math.abs(v - want[i]) <= Math.max(2, want[i] * .12)));
      const all = async at => {
        await wb("tool", "pen"); const p = []; for (let i = 0; i < 4; i++) { await wb("pw", i); p.push(await line(.4)); }
        ok(near(p, [2, 7, 16, 36]), `${where}, ${at} (${(await z()).toFixed(2)}): the pen draws 2, 7, 16 and 36 px: ${JSON.stringify(p)}`);
        await wb("tool", "hl"); const h = []; for (let i = 0; i < 3; i++) { await wb("hw", i); h.push(await line(.4)); }
        await wb("tool", "shape"); await wb("shape", "line"); const s = []; for (let i = 0; i < 4; i++) { await wb("pw", i); s.push(await line(.4)); }
        ok(near(s, [2, 7, 16, 36]), `${where}, ${at}: a shape is drawn 2, 7, 16 and 36 px thick: ${JSON.stringify(s)}`);
        ok(near(h, [14, 40, 90]), `${where}, ${at}: the highlighter draws 14, 40 and 90 px: ${JSON.stringify(h)}`);
      };
      await all("whole board in view");
      for (let i = 0; i < 6; i++) await page.evaluate(() => { const b = document.querySelector('.wb-stage [data-wb="zoom-in"]'); if (b) b.click(); }); await page.waitForTimeout(500);
      await all("zoomed in");
      if (where === "phone") {
        const sc = v => page.evaluate(v => { const o = document.querySelector(".wb-opts"); if (v != null) o.scrollLeft = v; return o.scrollLeft; }, v);
        const settle = async () => { await page.waitForTimeout(250); return sc(); };
        await wb("tool", "eraser"); await page.waitForTimeout(800);   // touches right after the pen are taken for a palm
        await wb("erase", "part"); const far = await sc(9999); await page.waitForTimeout(1200);   // (the drawing above is saved, which draws the page again)
        ok(await sc() === far, "phone: a save leaves the row alone"); ok(far > 40, "phone: the eraser's options run past the screen (" + far + " px)");
        for (const i of [0, 2, 1]) { const bb = await page.locator(`.wb-opts [data-wb="eh"][data-id="${i}"]`).boundingBox(); await page.touchscreen.tap(bb.x + bb.width / 2, bb.y + bb.height / 2); const at = await settle(); ok(at === far && await page.locator(`.wb-opts [data-wb="eh"][data-id="${i}"][aria-pressed=true]`).count() === 1, `phone: picking eraser hardness ${i} leaves the row where it was swiped to (${at})`); }
        await page.evaluate(() => window.__sbSync.render()); ok(await settle() === far, "phone: the row stays there when the page is drawn again");
        await sc(20); await wb("erase", "part"); ok(await settle() === 20, "phone: and part of the way across");
        await wb("tool", "pen"); ok(await settle() === 0, "phone: another tool's options start at their beginning");
        const pf = await sc(9999); if (pf > 0) { await wb("pw", 3); ok(await settle() === pf, "phone: picking a pen thickness keeps the row still (" + pf + ")"); }
      }
      if (where === "computer") {
        await page.evaluate(() => document.querySelector('.wb-stage [data-wb="zoom-reset"]').click()); await page.waitForTimeout(500);
        // kept: saved, and the same after a reload
        await wb("tool", "hl"); await wb("hw", 2);
        const f = await page.evaluate(() => { const r = document.querySelector(".wb-frame").getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; });
        await page.mouse.move(f[0] + f[2] * .35, f[1] + f[3] * .4); await page.mouse.down(); await page.mouse.move(f[0] + f[2] * .65, f[1] + f[3] * .4, {steps: 6}); await page.mouse.up(); await page.waitForTimeout(200);
        const t0 = await thick(); await page.evaluate(() => SBWB.flush()); await page.waitForTimeout(700); await page.reload(); await open(); const t1 = await thick();
        ok(Math.abs(t0 - 90) < 5 && Math.abs(t1 - t0) < 2, `a wide highlight is as wide after a reload (${t0} -> ${t1})`);
      }
      await ctx.close();
    }
    ok(!errs.length, "no page errors " + errs.join(" | ")); console.log("wb-thickness.e2e: " + n + " checks passed");
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
