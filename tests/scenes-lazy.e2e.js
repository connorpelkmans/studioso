// A Pro theme's scene comes in its pack from the server, and only when it's worn (THEME-PACKS.md, src/js/20-packs.js); the Style
// Shop shows still pictures (stills/scene/) and never needs a pack
"use strict";
const fs = require("fs"), path = require("path"), http = require("http"), assert = require("assert");
const {chromium, executablePath} = require("./pw");
const csp = require("../scripts/csp"), AF = require("../scripts/app-files"), ENT = require("./ent-token-fixture"), PS = require("./pack-server");
const root = path.join(__dirname, "..");
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };

const asked = [];
const server = http.createServer((req, res) => {
  const u = new URL(req.url, "http://x"); let p = decodeURIComponent(u.pathname); if (p === "/") p = "/index.html";
  asked.push(p);
  const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end("no"); return; }
  const mime = {".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".css": "text/css", ".png": "image/png", ".webp": "image/webp", ".woff2": "font/woff2"}[path.extname(f)];
  res.writeHead(200, {"content-type": mime || "application/octet-stream"});
  if (p === "/index.html") { res.end(csp.apply(fs.readFileSync(f, "utf8").replace("const PRO_ENFORCED = true;", "const PRO_ENFORCED = false;"))); return; }
  if (p === "/bundle/app.js") { res.end(ENT.patchApp(fs.readFileSync(f, "utf8").replace("const PRO_ENFORCED = true;", "const PRO_ENFORCED = false;"))); return; }
  fs.createReadStream(f).pipe(res);
});

(async () => {
  const html = fs.readFileSync(path.join(root, "index.html"), "utf8"), listed = (/\/\*SCENE-IDS\*\/"([^"]*)"/.exec(html) || [])[1] || "";
  const ids = listed.split(" ").map(e => e.split(".")[0]);
  ok(ids.includes("ocean") && ids.includes("lavenderfields") && ids.includes("sfx") && listed === AF.sceneIds(), "index.html lists every pack by name and SHA-256 (the theme ids that draw one under another name too)");
  ok(listed.split(" ").every(e => /^[a-z0-9-]+\.[0-9a-f]{64}\.([A-Za-z0-9+/=]{44})?$/.test(e)), "each as id.sha256.scriptHash (no script hash for the sounds-only pack)");
  ok(!/SCN20_LIB|function buildSceneAt/.test(fs.readFileSync(path.join(root, "bundle", "app.js"), "utf8")), "the app's code doesn't carry the scene library");

  await new Promise(r => server.listen(0, r)); const base = "http://localhost:" + server.address().port + "/";
  const browser = await chromium.launch({executablePath});
  try {
    const ctx = await browser.newContext({viewport: {width: 1280, height: 800}, serviceWorkers: "block"});
    const calls = await PS.route(ctx, () => ({kind: "session", ttl: 3600}));
    await ctx.addInitScript(() => {
      try { if (!sessionStorage.getItem("seeded")) { localStorage.setItem("studioso:sb", '"local"'); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studioso:tour", "done"); sessionStorage.setItem("seeded", "1"); } } catch (e) {}
    });
    const page = await ctx.newPage();
    const errors = []; page.on("pageerror", e => errors.push(String(e && e.message || e)));
    const act = (a, data) => page.evaluate(([a, data]) => { const b = document.createElement("button"); b.dataset.act = a; Object.assign(b.dataset, data || {}); document.body.appendChild(b); b.click(); b.remove(); }, [a, data]);

    await page.goto(base); await page.waitForTimeout(2500);
    ok(await page.locator("[data-tab]").count() > 3, "the app opens");
    ok(calls.length === 0, "with a plain theme, no pack is asked for");

    await act("shop"); await page.waitForSelector("dialog[open] .sheet.shop");
    await act("shop-tab", {id: "themes"}); await page.waitForSelector("dialog[open] .sheet.shop .sbh-back");
    await page.waitForFunction(() => document.querySelectorAll(".sc-thumb img").length > 10, null, {timeout: 30000});
    ok(await page.evaluate(() => [...document.querySelectorAll(".sc-thumb img")].every(i => /^stills\/scene\/[a-z0-9-]+-[ld]\.webp$/.test(i.getAttribute("src") || ""))), "every scene preview in the Style Shop is a still picture");
    await page.evaluate(() => [...document.querySelectorAll(".sc-thumb img")].slice(0, 6).forEach(i => { i.loading = "eager"; }));
    await page.waitForFunction(() => [...document.querySelectorAll(".sc-thumb img")].slice(0, 6).every(i => i.complete && i.naturalWidth > 0), null, {timeout: 15000});
    ok(true, "and they load");
    ok(calls.length === 0, "opening the Style Shop asks for no pack");
    await page.keyboard.press("Escape"); await page.waitForTimeout(200);

    await act("shop-use", {kind: "skin", id: "ocean"});
    await page.waitForFunction(() => document.documentElement.dataset.skin === "ocean" && document.querySelector("#sceneArt svg"), null, {timeout: 15000});
    ok(calls.filter(c => c.id === "ocean").length === 1, "picking a scene theme asks for its pack once, and draws its scene");

    calls.length = 0;
    await page.reload();
    await page.waitForFunction(() => document.documentElement.dataset.skin === "ocean" && document.querySelector("#sceneArt svg"), null, {timeout: 20000});
    ok(calls.filter(c => c.id === "ocean").length === 1, "with a scene theme saved, the next open asks for it again (nothing is kept without an account) and draws it");
    ok(!errors.length, "no page errors: " + errors.slice(0, 3).join(" | "));
  } finally { await browser.close(); server.close(); }
  console.log(`\nscenes-lazy: ${n} checks passed`);
})().catch(e => { console.error(e); process.exit(1); });
