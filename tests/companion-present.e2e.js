// node tests/companion-present.e2e.js (Playwright + Chromium): a holiday present (98-companion.js) never opens over work in progress:
// cards or a quiz with some still to go, a running focus session, a class being recorded. It comes as soon as that's over.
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
const NOW = +new Date("2026-12-25T15:00:00-05:00");
const seed = {v: 2, updated: 1, tasks: [], files: [], notes: [], events: [], courses: [{id: "c1", name: "Biology", code: "BIOL 1200", color: "#1E9E74"}],
  decks: [{id: "d1", name: "Cells", courseId: "c1", created: 1, quizzes: [], cards: [1, 2].map(i => ({id: "k" + i, front: "Term " + i, back: "Meaning " + i, box: 0, due: "", seen: 0, right: 0, wrong: 0}))}],
  settings: {comp: {on: true}}};
const act = (p, a, id) => p.evaluate(([a, id]) => { const b = document.createElement("button"); b.dataset.act = a; if (id) b.dataset.id = id; b.hidden = true; document.body.appendChild(b); b.click(); b.remove(); }, [a, id || ""]);
const gift = p => p.evaluate(() => !!document.querySelector(".cpu-gift"));
(async () => {
  await new Promise(r => server.listen(0, r)); const base = "http://localhost:" + server.address().port + "/index.html";
  const browser = await chromium.launch({executablePath});
  // before: what the student starts as soon as the app is up; after: how it ends
  const run = async (name, before, after) => {
    const ctx = await browser.newContext({serviceWorkers: "block", viewport: {width: 1280, height: 900}, timezoneId: "America/New_York", locale: "en-US"});
    await ctx.addInitScript(([seed, now]) => { window.__SB_TEST = true; try { localStorage.setItem("studioso:sb", '"local"'); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studyboard:tour", "done"); localStorage.setItem("studyboard:gift-test", "1");
      if (!localStorage.getItem("coursework:v2")) localStorage.setItem("coursework:v2", JSON.stringify(seed)); } catch (e) {}
      const RD = Date, off = now - RD.now(); class FD extends RD { constructor(...a) { if (a.length) super(...a); else super(RD.now() + off); } static now() { return RD.now() + off; } } window.Date = FD; }, [seed, NOW]);
    const page = await ctx.newPage(); const errs = []; page.on("pageerror", e => errs.push(e.message));
    await page.goto(base); await page.waitForFunction(() => window.__sbApp && window.SBCOMP, null, {timeout: 40000});
    if (before) {
      await before(page); await page.waitForTimeout(9000);   // it would have come 4.5 seconds after the app opened
      ok(!(await gift(page)), `${name}: no present while it's going on`);
      await after(page);
    }
    await page.waitForSelector(".cpu-gift", {timeout: 12000});
    ok(true, before ? `${name}: the present comes once it's over` : name);
    ok(!errs.length, `${name}: no page errors ${errs.join(" | ")}`); await ctx.close();
  };
  try {
    await Promise.all([
      run("nothing going on: the present opens by itself"),
      run("studying cards", async p => { await act(p, "fc-study", "d1"); await p.waitForSelector('[data-act="fc-flip"]'); },
        async p => { for (let i = 0; i < 8 && await p.locator('[data-act="fc-flip"]').count(); i++) { await p.locator('[data-act="fc-flip"]').first().click(); await p.waitForTimeout(150); await p.locator(".rate-btn").last().click(); await p.waitForTimeout(500); } ok(!(await p.locator('[data-act="fc-flip"]').count()), "studying cards: every card done"); await p.keyboard.press("Escape"); await p.evaluate(() => { document.querySelectorAll(".scr-rw").forEach(e => e.remove()); }); }),
      run("focus session", async p => { await act(p, "pomo-start"); await p.waitForTimeout(300); ok(await p.evaluate(() => window.__sbAvail.pomo().running), "focus session: running"); await p.evaluate(() => document.querySelectorAll("dialog[open]").forEach(d => d.close())); },
        async p => { await act(p, "pomo-pause"); await p.waitForTimeout(200); await p.evaluate(() => document.querySelectorAll("dialog[open]").forEach(d => d.close())); }),
      run("recording a class", p => p.evaluate(() => { window.__live = SBLEC.live; SBLEC.live = () => ({cid: "c1"}); }), p => p.evaluate(() => { SBLEC.live = window.__live; }))
    ]);
  } finally { await browser.close(); server.close(); }
  console.log(`\ncompanion-present.e2e: ${n} checks passed`);
})().catch(e => { console.error(e); process.exit(1); });
