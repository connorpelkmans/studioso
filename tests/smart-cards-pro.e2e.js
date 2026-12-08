// node tests/smart-cards-pro.e2e.js
// Smart Review is Pro only: smart scheduling (FSRS) runs only with Pro, on every deck by default. A free account reviews on the Classic
// steps; Review Timing in Settings shows a PRO badge and choosing Smart opens the Pro sheet instead of switching
const http = require("http"), fs = require("fs"), path = require("path"), assert = require("assert");
const {chromium, executablePath} = require("./pw");
const root = path.join(__dirname, "..");
const server = http.createServer((req, res) => { const u = new URL(req.url, "http://x"); let p = decodeURIComponent(u.pathname); if (p === "/") p = "/index.html"; const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end("no"); return; } res.writeHead(200, {"content-type": {".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json"}[path.extname(f)] || "application/octet-stream"}); fs.createReadStream(f).pipe(res); });
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
const SEED = {v: 2, updated: 1, tasks: [], notes: [], files: [], settings: {}, courses: [{id: "c1", name: "Biology", code: "BIO101", color: "#3B6FE0"}],
  decks: [{id: "d1", name: "Cell Biology", courseId: "c1", created: 1, quizzes: [], cards: [{id: "k1", front: "Powerhouse of the cell?", back: "Mitochondria", box: 2, seen: 3, right: 2, due: "2020-01-01"}]}]};
(async () => {
  await new Promise(r => server.listen(0, r)); const base = "http://localhost:" + server.address().port + "/";
  const browser = await chromium.launch({executablePath});
  try {
    for (const free of [true, false]) {
      const who = free ? "free" : "Pro";
      const ctx = await browser.newContext({viewport: {width: 1200, height: 900}, serviceWorkers: "block"});
      await ctx.addInitScript(([seed, free]) => {
        window.__SB_TEST = true;
        localStorage.setItem("coursework:v2", JSON.stringify(seed)); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studioso:welcomed", "1"); localStorage.setItem("studioso:sb", JSON.stringify("local")); localStorage.setItem("studyboard:tour", "done");
        if (free) localStorage.setItem("studyboard:paywall-test", "1");
      }, [SEED, free]);
      const page = await ctx.newPage(); const errs = []; page.on("pageerror", e => errs.push(e.message));
      await page.goto(base); await page.waitForFunction(() => window.__sbSync && window.SBPRO && SBPRO.cardPreview); await page.waitForTimeout(800);
      // this build enforces Pro, so a local test account is free; for the Pro run, Pro stands in for a real entitlement
      if (!free) await page.evaluate(() => { SBPRO.locked = () => false; SBPRO.isPro = () => true; });
      const prev = await page.evaluate(() => { const d = window.__sbSync.state.decks.d1; return SBPRO.cardPreview(d, d.cards[0], "good"); });
      ok(free ? prev === "" : /^\d{4}-\d{2}-\d{2}$/.test(prev), `${who}: smart scheduling ${free ? "doesn't run (Classic steps)" : "runs"}: ${JSON.stringify(prev)}`);
      // Review Timing is one setting (Settings, Study Plan, Flashcards), not a switch on each deck; a deck's stats link to it
      await page.evaluate(() => { const b = document.createElement("button"); b.dataset.act = "pro-dk-timing"; b.hidden = true; document.body.appendChild(b); b.click(); b.remove(); });
      await page.waitForSelector('select[data-act="fc-timing"]', {state: "attached"});
      const sel = await page.evaluate(() => { const s = document.querySelector('select[data-act="fc-timing"]'), r = s.closest("[data-us-key]"); return {v: s.value, badge: !!(r && r.querySelector(".pro-badge"))}; });
      ok(free ? sel.v === "classic" && sel.badge : sel.v === "smart" && !sel.badge, `${who}: Settings' Review Timing reads ${free ? "Classic, with a PRO badge" : "Smart, the default"}: ` + JSON.stringify(sel));
      await page.evaluate(v => { const s = document.querySelector('select[data-act="fc-timing"]'); s.value = v; s.dispatchEvent(new Event("change", {bubbles: true})); }, free ? "smart" : "classic"); await page.waitForTimeout(400);
      if (free) {
        const after = await page.evaluate(() => ({t: window.__sbProStudy.state().settings.reviewTiming || "", plan: !!document.querySelector("dialog[open] .plan-sheet")}));
        ok(after.t !== "smart" && after.plan, "free: choosing Smart opens the Pro sheet and changes nothing: " + JSON.stringify(after));
      } else {
        const off = await page.evaluate(() => { const d = window.__sbSync.state.decks.d1; return {t: window.__sbProStudy.state().settings.reviewTiming, prev: SBPRO.cardPreview(d, d.cards[0], "good")}; });
        ok(off.t === "classic" && off.prev === "", "Pro: Classic in Settings turns Smart off for every deck: " + JSON.stringify(off));
      }
      ok(!errs.length, `${who}: no page errors: ` + errs.join(" | "));
      await ctx.close();
    }
  } finally { await browser.close(); server.close(); }
  console.log(`\nsmart-cards-pro.e2e: ${n} checks passed`);
})().catch(e => { console.error(e); process.exit(1); });
