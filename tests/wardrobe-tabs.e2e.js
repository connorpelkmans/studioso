// node tests/wardrobe-tabs.e2e.js (Playwright + Chromium): the wardrobe shows one accessory group at a time behind tabs,
// with the colour and pattern of what's worn from a tab at the top of that tab, on phone and desktop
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
    for (const [w, h] of [[390, 844], [1280, 900]]) {
      const ctx = await browser.newContext({serviceWorkers: "block", viewport: {width: w, height: h}});
      await ctx.addInitScript(() => { window.__SB_TEST = true; try { localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studyboard:tour", "done"); localStorage.setItem("studioso:welcomed", "1");
        localStorage.setItem("coursework:v2", JSON.stringify({v: 2, updated: 1, tasks: [], files: [], notes: [], events: [], decks: [], courses: [], settings: {sc: {own: {scarf: 0, hat: 0}}, comp: {on: true, wear: {"plain-mochi": ["scarf", "hat"]}}}})); } catch (e) {} });
      const page = await ctx.newPage(); const errs = []; page.on("pageerror", e => errs.push(e.message));
      await page.goto(base); await page.waitForFunction(() => window.__sbApp && window.SBCOMP, null, {timeout: 40000}); await page.waitForTimeout(800);
      await page.evaluate(() => { document.querySelectorAll("dialog[open]").forEach(d => d.close()); window.__sbApp.ui.tab = "companion"; window.__sbApp.render(); });
      await page.click('[data-act="cpt-tab"][data-id="wardrobe"]'); await page.waitForSelector(".cp-acc-tabs");
      const s = await page.evaluate(() => {
        const tabs = [...document.querySelectorAll(".cp-acc-tab")], vis = document.querySelectorAll(".cp-acc-panel:not([hidden])");
        const col = document.querySelector(".cp-acc-panel:not([hidden]) .cp-tints"), allCust = [...document.querySelectorAll(".cp-acc-cust")].filter(x => x.offsetParent);
        const bar = document.querySelector(".cp-acc-tabs"), r = bar.getBoundingClientRect(), last = tabs[tabs.length - 1].getBoundingClientRect();
        return {tabs: tabs.length, vis: vis.length, sel: tabs.filter(t => t.getAttribute("aria-selected") === "true").length,
          colorsBelow: !!col && !!(bar.compareDocumentPosition(col) & Node.DOCUMENT_POSITION_FOLLOWING), names: allCust.map(x => [...x.querySelectorAll(".cp-tint-n")].map(n => n.textContent).join("+")), fits: last.right <= r.right + 1, dots: document.querySelectorAll(".cp-acc-tab i").length};
      });
      ok(s.tabs >= 4 && s.vis === 1 && s.sel === 1, `${w}px: ${s.tabs} category tabs, one panel shown at a time`);
      ok(s.colorsBelow && s.names.length === 1 && /Hat/.test(s.names[0]) && !/Scarf/.test(s.names[0]), `${w}px: under the tabs, the Hats tab shows only the hat's colour: ` + JSON.stringify(s.names));
      ok(s.fits, `${w}px: every tab fits without scrolling the tab row`);
      ok(s.dots === 0, `${w}px: no dots on the tabs (a dot reads as "new", and wearing something there is not news)`);
      await page.click('.cp-acc-tab[data-acc-tab="2"]'); await page.waitForTimeout(200);
      const t2 = await page.evaluate(() => [document.querySelector('.cp-acc-tab[data-acc-tab="2"]').getAttribute("aria-selected"), document.querySelectorAll(".cp-acc-panel:not([hidden])").length, document.querySelector(".cp-acc-panel:not([hidden])").id]);
      ok(t2[0] === "true" && t2[1] === 1 && t2[2] === "cpap-2", `${w}px: tapping a tab switches to that group`);
      const n2 = await page.evaluate(() => [...document.querySelectorAll(".cp-acc-panel:not([hidden]) .cp-acc-cust .cp-tint-n")].map(n => n.textContent));
      ok(n2.length >= 1 && n2.every(t => /Scarf/.test(t)), `${w}px: the Neckwear tab shows only the scarf's colour and pattern: ` + n2.join(", "));
      await page.click('.cp-acc-tab[data-acc-tab="1"]'); await page.waitForTimeout(200);
      ok(await page.evaluate(() => !document.querySelector(".cp-acc-panel:not([hidden]) .cp-acc-cust")), `${w}px: a tab with nothing worn has no colour pickers`);
      if (process.env.SHOT) await (await page.$(".cp-acc-prev")).screenshot({path: process.env.SHOT + "-" + w + ".png"});
      ok(await page.locator('.cp-acc-prev .cp-acc-off[data-act="comp-wear"]').count() === 1, `${w}px: Take Off All shows while wearing something, in the preview box beside what's worn`);
      if (w === 390) {
        // the paragraph on wearing and prices shows the first 3 times the accessories are opened (this was the 1st), then not again
        const intro = () => page.evaluate(() => !!document.querySelector(".cp-acc-intro"));
        ok(await intro(), "1st opening: the accessories paragraph shows");
        const reopen = async () => { await page.click('[data-act="cpt-tab"][data-id="chat"]'); await page.waitForTimeout(250); await page.click('[data-act="cpt-tab"][data-id="wardrobe"]'); await page.waitForSelector(".cp-acc-tabs"); await page.waitForTimeout(250); };
        await reopen(); ok(await intro(), "2nd opening: it still shows");
        await reopen(); ok(await intro(), "3rd opening: it still shows");
        await page.click('.cp-acc-tab[data-acc-tab="0"]'); await page.click('.cp-acc-panel:not([hidden]) [data-act="comp-tint"]'); await page.waitForTimeout(250);
        ok(await intro(), "picking a colour on the 3rd opening doesn't take it away while you're there");
        await reopen(); ok(!(await intro()), "4th opening: the paragraph is gone");
      }
      // the companion's own sheet (held down, or Wardrobe from a credits screen): its tabs keep their full height, the accessories below them
      await page.evaluate(() => SBCOMP.open()); await page.waitForSelector(".cp-pickbody .cp-acc-tabs");
      const sh = await page.evaluate(() => { const t = document.querySelector(".cp-pickbody .cp-acc-tabs").getBoundingClientRect(), p = document.querySelector(".cp-pickbody .cp-acc-panel:not([hidden])").getBoundingClientRect(); return {h: Math.round(t.height), gap: Math.round(p.top - t.bottom)}; });
      ok(sh.h >= 40 && sh.gap >= 0, `${w}px: in the companion's sheet the category tabs are full height, not covered by the accessories: ` + JSON.stringify(sh));
      await page.keyboard.press("Escape"); await page.waitForTimeout(300);
      ok(!errs.length, `${w}px: no page errors ` + errs.join(" | "));
      await ctx.close();
    }
  } finally { await browser.close(); server.close(); }
  console.log(`wardrobe-tabs.e2e.js: ${n} checks passed`);
})().catch(e => { console.error(e); process.exit(1); });
