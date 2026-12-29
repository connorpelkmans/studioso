// node tests/companion-blink-still.e2e.js
// When the companion blinks, looks about or moves an arm, only that part changes: what's drawn over it (a crown, glasses) keeps every pixel.
// (A transform animated inside the drawing gave the part its own layer while it ran, and all that's drawn after it was redrawn on another one:
// a crown and glasses flickered with every blink)
const http = require("http"), fs = require("fs"), path = require("path"), assert = require("assert"), zlib = require("zlib");
const {chromium, executablePath} = require("./pw");
const root = path.join(__dirname, "..");
const MIME = {".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".json": "application/json", ".woff2": "font/woff2"};
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, "http://x").pathname); if (p === "/") p = "/index.html";
  const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end("no"); return; }
  res.writeHead(200, {"content-type": MIME[path.extname(f)] || "application/octet-stream"}); fs.createReadStream(f).pipe(res);
});
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
const seed = () => { localStorage.setItem("studioso:sb", '"local"'); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studyboard:tour", "1"); localStorage.setItem("coursework:v2", JSON.stringify({v: 2, courses: [], tasks: [], decks: [], notes: [], files: [], events: [], settings: {}, updated: 1})); };
// a screenshot's pixels (8-bit RGB or RGBA, not interlaced)
const pixels = b => {
  const w = b.readUInt32BE(16), h = b.readUInt32BE(20), bpp = b[25] === 6 ? 4 : 3, idat = []; let o = 8;
  while (o < b.length) { const l = b.readUInt32BE(o); if (b.toString("latin1", o + 4, o + 8) === "IDAT") idat.push(b.subarray(o + 8, o + 8 + l)); o += 12 + l; }
  const raw = zlib.inflateSync(Buffer.concat(idat)), st = w * bpp, out = Buffer.alloc(st * h);
  for (let y = 0; y < h; y++) { const f = raw[y * (st + 1)]; for (let i = 0; i < st; i++) {
    const x = raw[y * (st + 1) + 1 + i], a = i >= bpp ? out[y * st + i - bpp] : 0, u = y ? out[(y - 1) * st + i] : 0, c = i >= bpp && y ? out[(y - 1) * st + i - bpp] : 0;
    const p = a + u - c, pa = Math.abs(p - a), pu = Math.abs(p - u), pc = Math.abs(p - c);
    out[y * st + i] = x + (f === 0 ? 0 : f === 1 ? a : f === 2 ? u : f === 3 ? (a + u) >> 1 : pa <= pu && pa <= pc ? a : pu <= pc ? u : c); } }
  return {w, h, bpp, d: out};
};
const changed = (a, b) => { let k = 0; for (let i = 0; i < a.d.length; i += a.bpp) if (Math.max(Math.abs(a.d[i] - b.d[i]), Math.abs(a.d[i + 1] - b.d[i + 1]), Math.abs(a.d[i + 2] - b.d[i + 2])) > 2) k++; return k; };
(async () => {
  await new Promise(r => server.listen(0, r)); const url = "http://localhost:" + server.address().port + "/";
  const browser = await chromium.launch({executablePath});
  try {
    const ctx = await browser.newContext({viewport: {width: 1300, height: 900}, deviceScaleFactor: 2}); await ctx.addInitScript(seed);
    const page = await ctx.newPage(); const errs = []; page.on("pageerror", e => errs.push(e.message));
    await page.goto(url); await page.waitForFunction(() => window.SBCOMP && SBCOMP.el && SBCOMP.el() && SBCOMP.el().querySelector(".cp-eye")); await page.waitForTimeout(1500);
    const id = await page.evaluate(() => {
      document.querySelectorAll("dialog[open]").forEach(d => d.close());
      // the companion as the page draws it (its glow, its size), standing still on its own, with a crown and glasses drawn over it like worn ones
      const f = document.createElement("div"); f.className = "cp-front cp-still"; f.id = "bt"; f.style.cssText = "z-index:99999;background:#6f86c8";
      const b = SBCOMP.el().cloneNode(true); b.removeAttribute("id"); b.style.cssText = "position:absolute;left:300.3px;top:300.4px;width:171px;height:171px"; f.appendChild(b); document.body.appendChild(f);
      const g = document.createElementNS("http://www.w3.org/2000/svg", "g"); g.id = "btWear";
      g.innerHTML = '<path d="M28.3 22.4l4.1-13 5.2 8.2 9.7-15.3 8.9 15.3 6.3-8.6 3.2 13.4z" fill="#7cc8f0" stroke="#2b2030" stroke-width="1.7"/><path d="M30 24h35" stroke="#fff" stroke-width="2.3" stroke-dasharray="1.7 1.3"/>';
      const h = b.querySelector(".cp-headg"); h.appendChild(g);
      const c = SBCOMP.current ? SBCOMP.current() : null; const id = (c && c.id) || b.dataset.id || (b.querySelector("[data-id]") || {dataset: {}}).dataset.id || ""; return id;
    });
    const made = await page.evaluate(id => { const el = document.querySelector("#bt .cp"); window.__a = SBCOMP._actor(id || "x", el); window.__a.eyes("open"); window.__a.prop(""); return !!window.__a; }, id);
    ok(made, "an actor on the drawing: " + id); await page.waitForTimeout(500);
    const clip = await page.evaluate(() => { const r = document.querySelector("#btWear").getBoundingClientRect(); return {x: Math.floor(r.left) - 2, y: Math.floor(r.top) - 2, width: Math.ceil(r.width) + 4, height: Math.ceil(r.height) + 4}; });
    const all = {x: 280, y: 270, width: 220, height: 220};
    const shot = async c => pixels(await page.screenshot({clip: c}));
    const a0 = await shot(clip), w0 = await shot(all);
    ok(changed(a0, await shot(clip)) === 0, "standing still, nothing changes");
    // each move is held halfway through
    const half = async what => {
      const k = await page.evaluate(what => { const A = window.__a; if (what === "a blink") A.blink(); else if (what === "an arm waving") A.motion("wave"); else A.look(1, 0); const l = document.querySelector("#bt").getAnimations({subtree: true}); l.forEach(a => { a.pause(); a.currentTime = a.effect.getComputedTiming().duration * 0.45; }); return l.length; }, what);
      await page.waitForTimeout(120); const a = await shot(clip), w = await shot(all), d = changed(a0, a), m = changed(w0, w);
      if (process.env.SHOTS) await page.screenshot({clip: all, path: path.join(process.env.SHOTS, what.replace(/\W+/g, "-") + ".png")});
      ok(k > 0 && m > 30, `${what}: it moves (${k} animations, ${m} pixels)`); ok(d === 0, `${what}: the crown over it keeps every pixel (${d} changed)`);
      await page.evaluate(() => document.querySelector("#bt").getAnimations({subtree: true}).forEach(a => a.cancel())); await page.waitForTimeout(120);
    };
    await half("a blink");
    await half("an arm waving");
    await half("a look to the side");
    ok(!errs.length, "no page errors " + errs.join(" | ")); console.log("companion-blink-still.e2e: " + n + " checks passed");
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
