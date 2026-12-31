// node tests/newyear-hat.e2e.js
// The New Year's Hat: "Happy" and "New Year" stay inside the black cone whichever font the device draws them in (the r of Year was cut off)
const fs = require("fs"), path = require("path"), http = require("http"), assert = require("assert");
const {chromium, executablePath} = require("./pw"), PS = require("./pack-server"), ENT = require("./ent-token-fixture");
const root = path.join(__dirname, ".."); let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
(async () => {
  const server = http.createServer((q, r) => {
    let p = decodeURIComponent(q.url.split("?")[0]); if (p === "/") p = "/index.html";
    const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
    r.writeHead(200, {"content-type": {".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml"}[path.extname(f)] || "application/octet-stream"});
    if (p === "/bundle/app.js") return r.end(ENT.patchApp(fs.readFileSync(f, "utf8")));
    if (p === "/index.html") return r.end(require("../scripts/csp").apply(require("../scripts/app-files").stamp(fs.readFileSync(f, "utf8"))));
    r.end(fs.readFileSync(f));
  });
  await new Promise(r => server.listen(0, "127.0.0.1", r));
  const browser = await chromium.launch({executablePath});
  try {
    const ctx = await browser.newContext({viewport: {width: 1600, height: 820}, deviceScaleFactor: process.env.SHOT ? 5 : 1}); await ctx.addInitScript(() => { window.__SB_TEST = true; [["studioso:sb", '"local"'], ["sb:onboarded", "1"], ["studioso:welcomed", "1"]].forEach(k => localStorage.setItem(k[0], k[1])); });
    await ctx.route(/supabase\.co\/(?!functions\/v1\/theme-pack|storage)/, r => r.abort()); await PS.route(ctx, () => ({kind: "session", ttl: 3600}));
    const page = await ctx.newPage(); await page.goto(`http://localhost:${server.address().port}/`);
    await page.waitForFunction(() => window.SBPACKS && window.__sbComp, null, {timeout: 30000});
    const r = await page.evaluate(async () => {
      await document.fonts.ready; const box = document.createElement("div"); box.id = "nyBox"; box.style.cssText = "position:fixed;inset:0;z-index:2147483647;background:#fff8e6;display:flex;flex-wrap:wrap;align-content:start"; document.body.appendChild(box);
      const out = [];
      for (const font of ["", "Kalam", "Caveat", "Gochi Hand", "cursive", "serif", "monospace"]) {
        try { if (font) await document.fonts.load(`700 40px "${font}"`); } catch (e) {}
        const d = document.createElement("div"); d.innerHTML = SBCOMP.rigSvg(SBCOMP.all()[0].id, {wear: ["newyearhat"]}); d.style.cssText = "width:400px;height:400px;position:relative"; box.append(d);
        const g = d.querySelector(".cp-acc-newyearhat"), cone = [...g.querySelectorAll("path")].find(p => !p.closest("clipPath") && p.getAttribute("d").startsWith("M-14 3L0 -37")), svg = cone.ownerSVGElement;
        const words = [...g.querySelectorAll("text")].filter(t => /Happy|New Year/.test(t.textContent));
        const inv = cone.getScreenCTM().inverse();
        for (const t of words) { if (font) t.setAttribute("font-family", font);
          const len = t.getComputedTextLength(), sz = +t.getAttribute("font-size"), x = +t.getAttribute("x"), y = +t.getAttribute("y"), m = inv.multiply(t.getScreenCTM());
          // the corners of the word's ink (capitals are about .7 of the size tall), 1.2 in from the cone's edge for its outline
          const room = [[-1, 0], [1, 0], [-1, -.7], [1, -.7]].map(([s, h]) => { const p = new DOMPoint(x + s * len / 2, y + h * sz).matrixTransform(m); return 14 * (p.y + 37) / 40 - 1.2 - Math.abs(p.x); });
          out.push({font: font || "as drawn", word: t.textContent, room: Math.min(...room), clipped: !!t.closest("[clip-path]")}); }
      }
      return out;
    });
    if (process.env.SHOT) await page.screenshot({path: process.env.SHOT, clip: {x: 100, y: 375, width: 200, height: 200}});
    ok(r.length === 14, "both lines are on the hat");
    for (const w of r) ok(w.room > 0 && !w.clipped, `${w.word} fits inside the cone (${w.font}), ${w.room.toFixed(2)} to spare`);
    console.log("newyear-hat.e2e: " + n + " checks passed");
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
