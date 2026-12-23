// node tests/shop-back.e2e.js
// The Style Shop opened from Settings shows Back to Settings at the left and keeps its X at the right, like other sheets opened
// from Settings (the two used to sit on top of each other);
// opened any other way, it keeps the X
const http = require("http"), fs = require("fs"), path = require("path");
const assert = require("assert");
const root = path.join(__dirname, "..");
const {chromium, executablePath} = require("./pw");
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
const MIME = {".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".png": "image/png", ".css": "text/css", ".svg": "image/svg+xml", ".webp": "image/webp", ".woff2": "font/woff2"};
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, "http://x").pathname); if (p === "/") p = "/index.html";
  const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end("no"); return; }
  res.writeHead(200, {"content-type": MIME[path.extname(f)] || "application/octet-stream"}); fs.createReadStream(f).pipe(res);
});
(async () => {
  await new Promise(r => server.listen(0, r)); const base = "http://localhost:" + server.address().port + "/index.html";
  const browser = await chromium.launch({executablePath});
  const ctx = await browser.newContext({serviceWorkers: "block", viewport: {width: 390, height: 844}, hasTouch: true, isMobile: true, deviceScaleFactor: 2});
  await ctx.addInitScript(() => { window.__SB_TEST = true; try { localStorage.setItem("studyboard:paywall-test", "1"); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studyboard:tour", "done"); localStorage.setItem("studioso:welcomed", "1"); } catch (e) {} });
  const page = await ctx.newPage(); const errs = []; page.on("pageerror", e => errs.push(e.message));
  await page.goto(base); await page.waitForFunction(() => window.__sbApp, null, {timeout: 40000}); await page.waitForTimeout(800);
  await page.evaluate(() => { document.querySelectorAll("dialog[open]").forEach(d => d.close()); const b = document.createElement("button"); b.dataset.act = "menu"; document.body.appendChild(b); b.click(); b.remove(); });
  await page.waitForTimeout(800);
  ok(!!(await page.$('#dlg .us-pane [data-act="shop"]')), "Settings has a Style Shop row");
  await page.evaluate(() => { const r = document.querySelector('#dlg [data-act="shop"]'); r.scrollIntoView(); });
  await page.evaluate(() => document.querySelector('#dlg [data-act="shop"]').click());
  await page.waitForTimeout(1800);
  const r = await page.evaluate(() => [...document.querySelectorAll("#dlg .sheet-head > .icon-btn")].map(b => ({cls: b.className, act: b.dataset.act || "", shown: !!b.offsetParent, x: Math.round(b.getBoundingClientRect().x), y: Math.round(b.getBoundingClientRect().y)})));
  const shown = r.filter(b => b.shown);
  const ret = shown.find(b => /us-ret/.test(b.cls)), x = shown.find(b => b.act === "close");
  ok(shown.length === 2 && ret && x && ret.x < 100 && x.x > ret.x + 100, "opened from Settings, the shop's header has Back to Settings at the left and its X at the right, never on top of each other: " + JSON.stringify(r));
  await page.click("#dlg .us-ret"); await page.waitForTimeout(1000);
  ok(await page.evaluate(() => !!document.querySelector("#dlg .us")), "Back goes to Settings");
  await page.evaluate(() => { document.querySelectorAll("dialog[open]").forEach(d => d.close()); const b = document.createElement("button"); b.dataset.act = "sbh-go"; b.dataset.id = "home"; document.body.appendChild(b); b.click(); b.remove(); });
  await page.waitForTimeout(1500);
  const r2 = await page.evaluate(() => [...document.querySelectorAll("#dlg .sheet-head > .icon-btn")].filter(b => b.offsetParent).map(b => b.className + ":" + (b.dataset.act || "")));
  ok(r2.length === 1 && r2[0] === "icon-btn:close", "opened on its own, the shop keeps its X: " + JSON.stringify(r2));
  ok(errs.length === 0, "no page errors " + errs.join(" | "));
  console.log(`shop-back.e2e.js: ${n} checks passed`);
  await browser.close(); server.close();
})().catch(e => { console.error(e); process.exit(1); });
