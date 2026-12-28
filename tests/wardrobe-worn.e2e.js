// node tests/wardrobe-worn.e2e.js (Playwright + Chromium): the companion beside the wardrobe shows only what it's wearing (owned and on),
// never one tried on: tapping or pointing at one they don't own leaves it as it is (a preview looked like theirs). Each piece worn is
// listed by name with a dot in its rarity's colour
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
(async () => {
  await new Promise(r => server.listen(0, r)); const base = "http://localhost:" + server.address().port + "/index.html";
  const browser = await chromium.launch({executablePath});
  try {
    for (const touch of [true, false]) {
      const ctx = await browser.newContext(touch ? {serviceWorkers: "block", viewport: {width: 390, height: 844}, hasTouch: true, isMobile: true} : {serviceWorkers: "block", viewport: {width: 1280, height: 900}});
      await ctx.addInitScript(() => { window.__SB_TEST = true; try { localStorage.setItem("studioso:sb", '"local"'); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studyboard:tour", "done"); localStorage.setItem("studioso:welcomed", "1");
        localStorage.setItem("coursework:v2", JSON.stringify({v: 2, updated: 1, tasks: [], files: [], notes: [], events: [], decks: [], courses: [], settings: {sc: {own: {hat: 0}}, comp: {on: true, wear: {"plain-mochi": ["hat"]}}}})); } catch (e) {} });
      const page = await ctx.newPage(); const errs = []; page.on("pageerror", e => errs.push(e.message));
      await page.goto(base); await page.waitForFunction(() => window.__sbApp && window.SBCOMP, null, {timeout: 40000}); await page.waitForTimeout(800);
      await page.evaluate(() => { document.querySelectorAll("dialog[open]").forEach(d => d.close()); window.__sbApp.ui.tab = "companion"; window.__sbApp.render(); });
      await page.click('[data-act="cpt-tab"][data-id="wardrobe"]'); await page.waitForSelector(".cp-acc-tabs");
      await page.click('.cp-acc-tab[data-acc-tab="1"]'); await page.waitForTimeout(250);
      // an accessory they don't have yet (opens its sheet to buy)
      const tile = page.locator(".cp-acc-panel:not([hidden]) .cp-acc-tile.off").first();
      const id = await tile.getAttribute("data-acc");
      const prev = () => page.evaluate(() => { const b = document.querySelector(".cp-acc-prev"); return {art: b.querySelector(".cp-acc-prev-art").innerHTML.length, txt: b.innerText, items: [...b.querySelectorAll(".cp-acc-worn li")].map(li => ({name: li.innerText.trim(), dot: getComputedStyle(li.querySelector(".cp-rdot")).backgroundColor, w: li.querySelector(".cp-rdot").getBoundingClientRect().width}))}; });
      const hatName = await page.evaluate(() => { const t = document.querySelector('.cp-acc-tile[data-acc="hat"] .cp-acc-n'); return t ? t.textContent : ""; });
      const p0 = await prev();
      ok(p0.items.length === 1 && p0.items[0].name.startsWith(hatName) && p0.items[0].w >= 8 && p0.items[0].dot !== "rgba(0, 0, 0, 0)", `${touch ? "phone" : "computer"}: the worn piece is listed with its rarity dot: ${JSON.stringify(p0.items)}`);
      ok(!/try it on|\(\d[\d,]* (credits|bucks)\)/i.test(p0.txt), "no try-on prompt and no price in it: " + p0.txt.replace(/\n/g, " | "));
      if (touch) { await tile.tap(); await page.waitForTimeout(500); await page.evaluate(() => document.querySelectorAll("dialog[open]").forEach(d => d.close())); await page.waitForTimeout(300); }
      else { await tile.hover(); await page.waitForTimeout(300); }
      const p1 = await prev();
      ok(JSON.stringify(p1.items) === JSON.stringify(p0.items) && !p1.txt.includes(await tile.locator(".cp-acc-n").textContent()), `${touch ? "tapping" : "pointing at"} ${id}, not owned, doesn't put it on the companion`);
      // the light that breathes around a piece is for the few that would give one off themselves, not for every piece that moves
      const glow = await page.evaluate(() => { const all = window.SB_COMP_SETS.flatMap(s => s.pieces).concat("flamecrown", "pinwheel", "hypno", "hat"), lit = all.filter(id => /cp-legend/.test(SBCOMP.rigSvg("plain-mochi", {wear: [id]}))); return {all: all.length, lit}; });
      ok(glow.all > 100 && glow.lit.length > 0 && glow.lit.length <= 14 && glow.lit.includes("set-rabbitlantern") && glow.lit.includes("flamecrown") && !["pinwheel", "hypno", "hat", "set-metronome", "set-mixtape"].some(x => glow.lit.includes(x)), "only the few pieces that give off light glow: " + JSON.stringify(glow));
      ok(!errs.length, "no page errors " + errs.join(" | "));
      await ctx.close();
    }
  } finally { await browser.close(); server.close(); }
  console.log(`wardrobe-worn.e2e.js: ${n} checks passed`);
})().catch(e => { console.error(e); process.exit(1); });
