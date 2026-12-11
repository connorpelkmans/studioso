// node tests/listen-fit.e2e.js
// A long card in Listen never runs under the player: the card grows with its text, the text shrinks to fit above the
// controls, and past the smallest readable size the card scrolls on its own (with a fade showing there is more).
const http = require("http"), fs = require("fs"), path = require("path");
const assert = require("assert");
const root = path.join(__dirname, "..");
const {chromium, executablePath} = require("./pw");
const csp = require("../scripts/csp");
const server = http.createServer((req, res) => {
  const u = new URL(req.url, "http://x"); let p = decodeURIComponent(u.pathname); if (p === "/") p = "/index.html";
  const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end("no"); return; }
  const ext = path.extname(f), mime = {".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".css": "text/css", ".webmanifest": "application/manifest+json"};
  res.writeHead(200, {"content-type": mime[ext] || "application/octet-stream"});
  if (p === "/index.html" || /^\/bundle\/[^/]+\.js$/.test(p)) { res.end((/\.html$/.test(p) ? csp.apply : String)(fs.readFileSync(f, "utf8").replace("const PRO_ENFORCED = true;", "const PRO_ENFORCED = false;"))); return; }
  fs.createReadStream(f).pipe(res);
});
const LONG_A = "Change in quantity demanded vs change in demand";
const LONG_B = "A change in the good's own price moves along the demand curve (change in quantity demanded). A change in income, tastes, related prices, expectations or number of buyers shifts the whole curve (change in demand).";
const HUGE_B = LONG_B + " " + LONG_B + " Remember: price is on the axis, so it can never shift the curve itself; everything else that changes what buyers want shifts it.";
const card = (id, f, b) => ({id, front: f, back: b, box: 0, due: "", seen: 0, right: 0, wrong: 0});
const SEED = {v: 2, updated: 1, notes: [], tasks: [], files: [], settings: {capacity: 15}, courses: [{id: "c1", name: "Econ", code: "ECON101", color: "#3B6FE0"}],
  decks: [{id: "d1", name: "Demand", courseId: "c1", created: 1, quizzes: [], cards: [card("k1", LONG_A, LONG_B), card("k2", LONG_A, HUGE_B), card("k3", "ATP", "Energy")]}]};
(async () => {
  await new Promise(r => server.listen(0, r)); const base = "http://localhost:" + server.address().port + "/";
  const browser = await chromium.launch({executablePath});
  let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
  const sizes = ["390x844", "375x667", "320x568"];
  for (const sz of sizes) {
    const [w, h] = sz.split("x").map(Number);
    const ctx = await browser.newContext({viewport: {width: w, height: h}, serviceWorkers: "block", locale: "en-US", deviceScaleFactor: 1});
    await ctx.addInitScript(([seed]) => {
      window.__SB_TEST = true;
      try { if (!localStorage.getItem("coursework:v2")) { localStorage.setItem("coursework:v2", JSON.stringify(seed)); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studioso:welcomed", "1"); localStorage.setItem("studioso:sb", JSON.stringify("local")); localStorage.setItem("studyboard:tour", "done"); localStorage.setItem("studyboard:listen", JSON.stringify({gap: 2})); } } catch (e) {}
      const fake = {speaking: false, pending: false, paused: false, cancel(){}, pause(){}, resume(){}, getVoices: () => [],
        speak(u){ if (/demand\)\.|shifts it/.test(u.text)) return; setTimeout(() => u.onend && u.onend(), 5); }};
      Object.defineProperty(window, "speechSynthesis", {value: fake, configurable: true});
      window.SpeechSynthesisUtterance = function(t){ this.text = t; };
    }, [SEED]);
    const page = await ctx.newPage(); const errs = [];
    page.on("pageerror", e => errs.push(e.message));
    await page.goto(base); await page.waitForFunction(() => window.__sbSync); await page.waitForTimeout(500);
    await page.evaluate(() => { const b = document.createElement("button"); b.dataset.act = "ls-open"; b.dataset.id = "d1"; document.body.appendChild(b); b.click(); b.remove(); });
    await page.waitForSelector(".ls-card");
    for (const k of [0, 1]) {
      if (k) { await page.click('[data-act="ls-play"]'); await page.click('[data-act="ls-step"][data-id="1"]'); await page.waitForTimeout(200); }
      await page.click('[data-act="ls-play"]'); await page.waitForTimeout(2800);
      const m = await page.evaluate(() => {
        const c = document.querySelector(".ls-card"), ps = [...c.querySelectorAll("p")], ctl = document.querySelector(".ls-ctl");
        const cr = c.getBoundingClientRect(), last = ps[ps.length - 1].getBoundingClientRect(), body = document.querySelector(".ls-body");
        const br = body.getBoundingClientRect(), ub = (document.querySelector(".ls-uw") || ctl).getBoundingClientRect();
        return {answer: /ls-b on/.test(ps.map(p => p.className).join("|")), cardBottom: cr.bottom, ctlTop: ctl.getBoundingClientRect().top,
          scrolls: c.classList.contains("ls-scroll"), fits: c.scrollHeight <= c.clientHeight + 1, more: c.classList.contains("ls-more"),
          ctlShown: ub.bottom <= br.bottom + 1, font: parseFloat(getComputedStyle(ps[ps.length - 1]).fontSize)};
      });
      const what = `${sz} card ${k + 1}`;
      ok(m.answer, `${what}: the answer is showing`);
      ok(m.cardBottom <= m.ctlTop, `${what}: the card ends above the player (${Math.round(m.cardBottom)} <= ${Math.round(m.ctlTop)})`);
      ok(m.ctlShown, `${what}: the player and I Wasn't Sure stay on screen without scrolling the sheet`);
      ok(m.fits || (m.scrolls && m.more), `${what}: the whole answer fits${m.scrolls ? ", or the card scrolls with a fade" : ""} (text ${m.font}px)`);
      ok(m.font >= 12.5, `${what}: the text stays readable (${m.font}px)`);
    }
    ok(errs.length === 0, `${sz}: no page errors ${errs.join(" | ")}`);
    await ctx.close();
  }
  await browser.close(); server.close();
  console.log(`listen-fit.e2e.js: ${n} checks passed`);
})().catch(e => { console.error(e); process.exit(1); });
