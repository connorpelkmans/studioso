// The website's moving theme pictures (website/assets/scenes.js): each draws its whole scene, the finished-SVG art most scenes come as
// included (it was skipped once, leaving birds and lanterns floating on a bare colour), under the site's own Content-Security-Policy,
// and no two pictures share an id (each scene numbers its gradients from 1, so one tile's colours would turn up in another)
"use strict";
const fs = require("fs"), path = require("path"), http = require("http"), assert = require("assert");
const {chromium, executablePath} = require("./pw");
const root = path.join(__dirname, "..");
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
const MIME = {".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".webp": "image/webp", ".svg": "image/svg+xml", ".woff2": "font/woff2"};
const CSP = /Content-Security-Policy: (.+)/.exec(fs.readFileSync(path.join(root, "website/_headers"), "utf8"))[1].replace("; upgrade-insecure-requests", "");
const server = http.createServer((req, res) => {
  let f = path.join(root, decodeURIComponent(new URL(req.url, "http://x").pathname)); if (f.endsWith(path.sep)) f += "index.html";
  if (!f.startsWith(root + path.sep) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, {"content-type": MIME[path.extname(f)] || "application/octet-stream", "content-security-policy": CSP}); fs.createReadStream(f).pipe(res);
});
(async () => {
  await new Promise(r => server.listen(0, r)); const base = "http://localhost:" + server.address().port + "/website/";
  const browser = await chromium.launch({executablePath});
  try {
    await Promise.all(["light", "dark"].map(async mode => {
      const page = await (await browser.newContext({viewport: {width: 1400, height: 1000}, colorScheme: mode})).newPage(), errors = [];
      page.on("pageerror", e => errors.push(String(e && e.message || e))); page.on("console", m => { if (/Content Security Policy/.test(m.text())) errors.push(m.text().slice(0, 160)); });
      await page.goto(base); await page.evaluate(() => document.querySelector(".tile[data-scene]").scrollIntoView());
      await page.waitForFunction(() => { const t = [...document.querySelectorAll(".tile[data-scene]")]; return t.length && t.every(x => x.classList.contains("scn-on")); }, null, {timeout: 30000});
      const r = await page.evaluate(() => {
        const dk = matchMedia("(prefers-color-scheme: dark)").matches, tiles = [...document.querySelectorAll(".tile[data-scene]")], ids = [...document.querySelectorAll(".scn-l [id]")].map(e => e.id), bad = [];
        tiles.forEach(t => {
          const id = t.dataset.scene, g = window.SB_TILE_GEO.themes[id][dk ? "dark" : "light"], k = Math.max(0.8, Math.min(3, Math.min(g.s[2] / 1200, g.s[3] / 800)));
          SCN20.setAnim({});   // (as the page does: what moves is left to the animation)
          const v = SCN20.buildSceneAt(id, dk, Math.round(g.s[2] / k), Math.round(g.s[3] / k), g.s[2] / g.s[3] >= 0.9); SCN20.setAnim(null); const want = ["far", "refl", "mid", "near"].reduce((n, L) => n + ((v[L].raw || "").match(/<(path|circle|ellipse|rect|use)\b/g) || []).length, 0);
          const have = t.querySelectorAll(".scn-l g path,.scn-l g circle,.scn-l g ellipse,.scn-l g rect,.scn-l g use").length; if (want && have < want * 0.95) bad.push([id, have, want]);
          t.querySelectorAll(".scn-l [fill^='url(#']").forEach(e => { const q = e.getAttribute("fill").slice(5, -1); if (!t.querySelector("#" + CSS.escape(q))) bad.push([id, "no " + q]); });
        });
        return {n: tiles.length, bad: bad.slice(0, 6), ids: ids.length, dup: ids.length - new Set(ids).size};
      });
      ok(r.n >= 9 && !r.bad.length, `${mode}: every theme picture draws its whole scene: ` + JSON.stringify(r));
      ok(r.ids > 0 && r.dup === 0, `${mode}: no two pictures share a gradient or clip id`);
      const still = await page.evaluate(() => document.querySelector('.tile[data-scene="ocean"] canvas').toDataURL()); await page.waitForTimeout(700);
      ok(still !== await page.evaluate(() => document.querySelector('.tile[data-scene="ocean"] canvas').toDataURL()), `${mode}: and they move`);
      ok(!errors.length, `${mode}: no page errors ` + errors.join(" | "));
    }));
  } finally { await browser.close(); server.close(); }
  console.log(`site-tiles.e2e.js: ${n} checks passed`);
})().catch(e => { console.error(e); process.exit(1); });
