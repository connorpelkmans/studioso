// node tests/gifted-set.e2e.js (Playwright + Chromium): the Gifted Set (98-acc-vip.js) is hidden from everyone the owner hasn't
// given it to (supabase-vip-accessories.sql). Putting a piece in the synced settings (sc.own, or the wear list) doesn't show it;
// only the server's owned items (SBCREDITS.owns("acc", id)) do. Once owned, the pieces appear in the Wardrobe and can be worn.
const http = require("http"), fs = require("fs"), path = require("path"), assert = require("assert");
const {chromium, executablePath} = require("./pw");
const root = path.join(__dirname, "..");
const MIME = {".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".png": "image/png", ".css": "text/css", ".svg": "image/svg+xml", ".webp": "image/webp", ".woff2": "font/woff2"};
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, "http://x").pathname); if (p === "/") p = "/index.html";
  const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end("no"); return; }
  res.writeHead(200, {"content-type": MIME[path.extname(f)] || "application/octet-stream"}); fs.createReadStream(f).pipe(res);
});
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
const VIP = ["earmuffs", "headband", "dupatta", "bandanahead", "durag", "glitterlocks", "medusa", "mustache", "beard"];
(async () => {
  await new Promise(r => server.listen(0, r)); const base = "http://localhost:" + server.address().port + "/index.html";
  const browser = await chromium.launch({executablePath});
  try {
    const ctx = await browser.newContext({serviceWorkers: "block", viewport: {width: 1280, height: 900}});
    // a hacked device: every gifted piece "owned" in the synced settings, and Medusa Locks in the wear list
    await ctx.addInitScript(vip => { window.__SB_TEST = true; try { localStorage.setItem("studioso:sb", '"local"'); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studyboard:tour", "done"); localStorage.setItem("studioso:welcomed", "1");
      const own = {}; vip.forEach(id => { own[id] = 0; });
      localStorage.setItem("coursework:v2", JSON.stringify({v: 2, updated: 1, tasks: [], files: [], notes: [], events: [], decks: [], courses: [], settings: {sc: {own}, comp: {on: true, wear: {"plain-mochi": ["medusa"]}}}})); } catch (e) {} }, VIP);
    const page = await ctx.newPage(); const errs = []; page.on("pageerror", e => errs.push(e.message));
    await page.goto(base); await page.waitForFunction(() => window.__sbApp && window.SBCOMP && window.__sbComp, null, {timeout: 40000}); await page.waitForTimeout(800);
    ok((await page.evaluate(() => window.__sbComp.vip().length)) === 9, "the set has nine pieces");
    const openWardrobe = async () => { await page.evaluate(() => { document.querySelectorAll("dialog[open]").forEach(d => d.close()); window.__sbApp.ui.tab = "companion"; window.__sbApp.render(); });
      await page.click('[data-act="cpt-tab"][data-id="wardrobe"]'); await page.waitForSelector(".cp-acc-tabs"); };
    await openWardrobe();
    const seen = () => page.evaluate(vip => ({tiles: [...document.querySelectorAll(".cp-acc-tile")].map(t => t.dataset.acc).filter(id => vip.includes(id)), tabs: [...document.querySelectorAll(".cp-acc-tab")].map(t => t.textContent.trim()),
      worn: !!document.querySelector(".cp-acc-medusa"), names: SBCOMP.accessoryNames(), info: SBCOMP.earnInfo("medusa locks")}), VIP);
    const s0 = await seen();
    ok(!s0.tiles.length, "not given: no gifted piece in the Wardrobe, even with sc.own hacked: " + s0.tiles.join(","));
    ok(!s0.tabs.some(t => /hair/i.test(t)), "not given: no Hair tab: " + s0.tabs.join(","));
    ok(!s0.worn, "not given: Medusa Locks in the wear list isn't drawn");
    ok(!s0.names.some(x => /medusa|dupatta|glitter/i.test(x)) && s0.info === null, "not given: the AI doesn't know their names");
    // the server says this account owns the set
    await page.evaluate(vip => { const o = SBCREDITS.owns; SBCREDITS.owns = (k, id) => (k === "acc" && vip.includes(id)) || o(k, id); window.__sbApp.render(); }, VIP);
    await page.waitForTimeout(400); await openWardrobe();
    const s1 = await seen();
    ok(VIP.every(id => s1.tiles.includes(id)), "given: every piece is in the Wardrobe: " + s1.tiles.join(","));
    ok(s1.tabs.some(t => /hair/i.test(t)), "given: a Hair tab");
    ok(s1.worn, "given: the saved Medusa Locks show on the companion");
    ok(s1.names.includes("Medusa Locks") && /already have/.test(s1.info || ""), "given: the AI knows them");
    const r = await page.evaluate(() => SBCOMP.wearId("glitterlocks")); await page.waitForTimeout(300);
    ok(r !== false && await page.evaluate(() => !!document.querySelector(".cp-acc-glitterlocks") && !document.querySelector(".cp-acc-medusa")), "given: Glitter Locks put on, in place of Medusa Locks (one hair at a time)");
    ok(await page.evaluate(() => SBCOMP.wearId("beard") !== false), "given: facial hair worn with hair");
    await page.waitForTimeout(300);
    ok(await page.evaluate(() => !!document.querySelector(".cp-acc-beard") && !!document.querySelector(".cp-acc-glitterlocks")), "beard and hair together");
    ok(!errs.length, "no page errors " + errs.join(" | "));
    await ctx.close();
  } finally { await browser.close(); server.close(); }
  console.log(`\n${n} checks passed`);
})().catch(e => { console.error(e); process.exit(1); });
