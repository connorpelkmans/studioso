// node tests/pro-sheet-back.e2e.js (Playwright + Chromium): the Pro sheet opened over another sheet (here a concept map) goes back to
// that sheet when closed (Maybe Later, ✕, Escape, a tap outside); opened on its own it just closes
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
const act = (p, a, data) => p.evaluate(([a, data]) => { const b = document.createElement("button"); b.dataset.act = a; Object.assign(b.dataset, data || {}); b.hidden = true; document.body.appendChild(b); b.click(); b.remove(); }, [a, data]);
(async () => {
  await new Promise(r => server.listen(0, r)); const base = "http://localhost:" + server.address().port + "/index.html";
  const browser = await chromium.launch({executablePath});
  try {
    const ctx = await browser.newContext({serviceWorkers: "block", viewport: {width: 390, height: 844}, hasTouch: true});
    await ctx.addInitScript(() => { window.__SB_TEST = true; try { localStorage.setItem("studioso:sb", '"local"'); localStorage.setItem("studyboard:paywall-test", "1"); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studyboard:tour", "done"); localStorage.setItem("studioso:welcomed", "1");
      if (!localStorage.getItem("coursework:v2")) localStorage.setItem("coursework:v2", JSON.stringify({v: 2, updated: 1, tasks: [], files: [], notes: [], events: [], decks: [], settings: {}, courses: []})); } catch (e) {} });
    const page = await ctx.newPage(); const errs = []; page.on("pageerror", e => errs.push(e.message));
    await page.goto(base); await page.waitForFunction(() => window.__sbSync && window.SBCMAP && window.StudyboardPlan, null, {timeout: 40000}); await page.waitForTimeout(600);
    await page.evaluate(() => { document.querySelectorAll("dialog[open]").forEach(d => d.close()); const S = window.__sbSync; S.ui.tab = "flashcards"; S.ui.rvView = "maps"; S.render(); }); await page.waitForTimeout(300);
    await act(page, "cm-new"); await page.waitForSelector("#dlg[open] .cm-new-sheet");
    await page.fill("#cmName", "Cells"); await page.click("#dlg [data-submit]"); await page.waitForSelector("#dlg[open] .cm-sheet"); await page.waitForTimeout(700);
    const mapNode = await page.evaluate(() => { window.__cmEl = document.querySelector("#dlg .cm-sheet"); return !!window.__cmEl; });
    ok(mapNode, "the concept map is open");
    const pro = () => page.evaluate(() => window.StudyboardPlan.openSheet("Colour by Knowledge is part of Studyboard Pro")).then(() => page.waitForSelector("#dlg[open] .plan-sheet"));
    const back = async how => {
      await page.waitForTimeout(250);
      const s = await page.evaluate(() => ({open: document.querySelector("#dlg").open, same: document.querySelector("#dlg .cm-sheet") === window.__cmEl, plan: !!document.querySelector("#dlg .plan-sheet")}));
      ok(s.open && s.same && !s.plan, `${how} on the Pro sheet goes back to the same concept map`);
    };
    await pro(); await page.click('#dlg .plan-sheet .sheet-foot [data-act="close"]'); await back("Maybe Later");
    await pro(); await page.click('#dlg .plan-sheet .sheet-head [data-act="close"]'); await back("✕");
    await pro(); await page.keyboard.press("Escape"); await back("Escape");
    await pro(); await page.mouse.click(5, 5); await back("A tap outside");
    await page.click("#dlg .cm-sheet .cm-node, #dlg .cm-sheet canvas, #dlg .cm-sheet").catch(() => {});
    ok(await page.evaluate(() => window.SBCMAP.shown()), "the map still works after coming back");
    await page.evaluate(() => document.querySelector("#dlg").close()); await page.waitForTimeout(300);
    await pro(); await page.click('#dlg .plan-sheet .sheet-foot [data-act="close"]'); await page.waitForTimeout(300);
    ok(!(await page.evaluate(() => document.querySelector("#dlg").open)), "opened on its own, Maybe Later just closes the Pro sheet");
    ok(!errs.length, "no page errors " + errs.join(" | "));
  } finally { await browser.close(); server.close(); }
  console.log(`pro-sheet-back.e2e.js: ${n} checks passed`);
})().catch(e => { console.error(e); process.exit(1); });
