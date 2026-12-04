// node tests/wardrobe-tap-try.e2e.js (Playwright + Chromium): on a phone, tapping an accessory tries it on and it stays on, while its
// sheet is open and after it's closed (the sheet taking focus put the companion back in what it was wearing, so it flashed on and off);
// with a mouse it still tries on while pointed at and goes back when the pointer leaves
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
      const prev = () => page.evaluate(() => { const b = document.querySelector(".cp-acc-prev"); return {k: b.dataset.k || "", t: b.querySelector(".cp-acc-prev-t").textContent}; });
      if (touch) {
        ok(/^Tap an accessory/.test((await prev()).t), "phone: the preview says to tap, not point: " + (await prev()).t);
        await tile.tap(); await page.waitForTimeout(500);
        const a = await prev();
        ok(a.k.includes(id), `phone: tapping ${id} puts it on the companion above the list: ${a.k} / ${a.t}`);
        const sheet = await page.evaluate(() => !!document.querySelector("dialog[open]"));
        if (sheet) { await page.waitForTimeout(600); ok((await prev()).k.includes(id), "phone: it stays on while the item's sheet is open");
          await page.evaluate(() => document.querySelectorAll("dialog[open]").forEach(d => d.close())); await page.waitForTimeout(400); }
        ok((await prev()).k.includes(id), "phone: and it's still on after the sheet closes");
      } else {
        ok(/^Point at an accessory/.test((await prev()).t), "computer: the preview says to point at one");
        await tile.hover(); await page.waitForTimeout(250);
        ok((await prev()).k.includes(id), `computer: pointing at ${id} tries it on`);
        await page.mouse.move(5, 5); await page.waitForTimeout(250);
        ok(!(await prev()).k.includes(id), "computer: moving away goes back to what's worn");
      }
      ok(!errs.length, "no page errors " + errs.join(" | "));
      await ctx.close();
    }
  } finally { await browser.close(); server.close(); }
  console.log(`wardrobe-tap-try.e2e.js: ${n} checks passed`);
})().catch(e => { console.error(e); process.exit(1); });
