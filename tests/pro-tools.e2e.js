// node tests/pro-tools.e2e.js (Playwright + Chromium): every Pro tool can be found. Search finds each one by its name and by what a
// student would call it, the Pro sheet says what each one does and where it lives, and every Open button opens something.
const http = require("http"), fs = require("fs"), path = require("path"), assert = require("assert");
const {chromium, executablePath} = require("./pw");
const root = path.join(__dirname, "..");
const csp = require("../scripts/csp");
const {SEED, NOW, TZ} = require("./coach-seed");
const MIME = {".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".png": "image/png", ".css": "text/css", ".svg": "image/svg+xml", ".webp": "image/webp", ".woff2": "font/woff2"};
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, "http://x").pathname); if (p === "/") p = "/index.html";
  const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end("no"); return; }
  res.writeHead(200, {"content-type": MIME[path.extname(f)] || "application/octet-stream"});
  // Pro on for everyone here; the free pass turns the paywall on with studyboard:paywall-test (as coach.e2e.js does)
  if (p === "/index.html" || /^\/bundle\/[^/]+\.js$/.test(p)) { res.end((/\.html$/.test(p) ? csp.apply : String)(fs.readFileSync(f, "utf8").replace("const PRO_ENFORCED = true;", "const PRO_ENFORCED = false;"))); return; }
  fs.createReadStream(f).pipe(res);
});
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
const act = (p, a, id) => p.evaluate(([a, id]) => { const b = document.createElement("button"); b.dataset.act = a; if (id) b.dataset.id = id; b.hidden = true; document.body.appendChild(b); b.click(); b.remove(); }, [a, id || ""]);
// what a student types -> the tool that should come up
const ASK = {"autopilot": "Autopilot", "podcast": "Listen", "text to speech": "Listen", "record lecture": "Capture This Class", "feynman": "Teach It Back", "cheat sheet": "Last Look", "merge pdf": "PDF Tools", "version history": "Earlier Versions",
  "block websites": "Focus Routines and Site Blocking", "study time": "Focus History", "raise my grade": "Fix This Grade", "mind map": "Concept Maps", "spaced repetition": "Smart Review", "youtube": "Cards From a Link", "homework help": "Stuck?", "practice exam": "Mock Exam"};
(async () => {
  await new Promise(r => server.listen(0, r)); const base = "http://localhost:" + server.address().port + "/index.html";
  const browser = await chromium.launch({executablePath});
  const open = async (free, w, h) => {
    const ctx = await browser.newContext({serviceWorkers: "block", viewport: {width: w, height: h}, timezoneId: TZ, locale: "en-US"});
    await ctx.addInitScript(([seed, free, t]) => { window.__SB_TEST = true; try { localStorage.setItem("studioso:sb", '"local"'); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studyboard:tour", "done"); localStorage.setItem("studyboard:level", '"full"');
      if (free) localStorage.setItem("studyboard:paywall-test", "1"); if (!localStorage.getItem("coursework:v2")) localStorage.setItem("coursework:v2", JSON.stringify(seed)); } catch (e) {}
      const RD = Date, off = t - RD.now(); class FD extends RD { constructor(...a) { if (a.length) super(...a); else super(RD.now() + off); } static now() { return RD.now() + off; } } window.Date = FD; }, [SEED(), !!free, +new Date(NOW)]);
    const page = await ctx.newPage(); page.errs = []; page.on("pageerror", e => page.errs.push(e.message));
    await page.goto(base); await page.waitForFunction(() => window.__sbSync && window.SBPRO && window.SBPRO.tools && window.StudyboardPlan, null, {timeout: 40000}); await page.waitForTimeout(700);
    await page.evaluate(() => document.querySelectorAll("dialog[open]").forEach(d => d.close()));
    return {ctx, page};
  };
  try {
    {
      const {ctx, page} = await open(false, 1280, 900);
      const names = await page.evaluate(() => window.SBPRO.tools().map(t => t.name));
      ok(names.length >= 25 && new Set(names).size === names.length, `the Pro tools are listed once each: ${names.length}`);
      await act(page, "search"); await page.waitForSelector("#sxQ");
      const hits = async q => { await page.fill("#sxQ", q); await page.waitForTimeout(350); return page.evaluate(() => [...document.querySelectorAll('#sxDlg [role="option"]')].slice(0, 6).map(e => e.innerText.replace(/\s+/g, " "))); };
      const lost = [], askLost = [];
      for (const nm of names) { const r = await hits(nm); if (!r.some(x => x.toLowerCase().includes(nm.toLowerCase().replace(/\?$/, "")))) lost.push(nm + " -> " + r.slice(0, 2).join(" | ")); }
      ok(!lost.length, "search finds every Pro tool by its name" + (lost.length ? ": " + lost.join("; ") : ""));
      for (const [q, nm] of Object.entries(ASK)) { const r = await hits(q); if (!r.some(x => x.includes(nm.replace(/\?$/, "")))) askLost.push(`${q} -> ${r.slice(0, 3).join(" | ")}`); }
      ok(!askLost.length, "...and by what a student would call it" + (askLost.length ? ": " + askLost.join("; ") : ""));
      await page.keyboard.press("Escape"); await page.waitForTimeout(200); await page.evaluate(() => document.querySelectorAll("dialog[open]").forEach(d => d.close()));
      // the Pro sheet: each product's tools, with Open
      await page.evaluate(() => window.StudyboardPlan.openSheet("")); await page.waitForSelector("#dlg[open] .pt-fold");
      const listed = await page.evaluate(() => [...document.querySelectorAll("#dlg .pt-list li")].map(li => ({n: li.querySelector("b").textContent, d: li.querySelector(".mini").textContent, b: !!li.querySelector('[data-act="pro-tool"]')})));
      ok(names.every(x => listed.some(l => l.n === x && l.d.length > 20 && l.b)), "the Pro sheet has every tool, what it does, and Open" + names.filter(x => !listed.some(l => l.n === x && l.d.length > 20 && l.b)).join(", "));
      // every Open does something: a sheet, a tab, or a line saying what is needed first
      const dead = [];
      for (const nm of names) {
        await page.evaluate(() => { document.querySelectorAll("dialog[open]").forEach(d => d.close()); const S = window.__sbSync; S.ui.tab = "board"; S.render(); const m = document.getElementById("toastMsg"); if (m) m.textContent = ""; });
        await act(page, "pro-tool", nm); await page.waitForTimeout(450);
        const got = await page.evaluate(() => !!document.querySelector("dialog[open]") || window.__sbSync.ui.tab !== "board" || !!(document.getElementById("toastMsg") || {textContent: ""}).textContent.trim());
        if (!got) dead.push(nm);
      }
      ok(!dead.length, "every Open opens something" + (dead.length ? ", not: " + dead.join(", ") : ""));
      ok(!page.errs.length, "no page errors: " + page.errs.join(" | "));
      await ctx.close();
    }
    {
      const {ctx, page} = await open(true, 390, 844);
      await page.evaluate(() => window.StudyboardPlan.openSheet("")); await page.waitForSelector("#dlg[open] .pt-fold");
      const f = await page.evaluate(() => ({folds: document.querySelectorAll("#dlg .pt-fold").length, open: document.querySelectorAll("#dlg .pt-fold[open]").length, btn: document.querySelectorAll('#dlg .pt-fold [data-act="pro-tool"]').length}));
      ok(f.folds >= 4 && f.open === 0 && f.btn === 0, "free: What Each One Does under each product, closed, with no Open buttons: " + JSON.stringify(f));
      await page.click("#dlg .pt-fold summary"); await page.waitForTimeout(150);
      ok(await page.evaluate(() => { const b = document.querySelector("#dlg .sheet-body"); return b.scrollWidth <= b.clientWidth; }), "phone: no sideways scroll with a list open");
      ok(!page.errs.length, "free: no page errors: " + page.errs.join(" | "));
      await ctx.close();
    }
  } finally { await browser.close(); server.close(); }
  console.log(`\npro-tools.e2e: ${n} checks passed`);
})().catch(e => { console.error(e); process.exit(1); });
