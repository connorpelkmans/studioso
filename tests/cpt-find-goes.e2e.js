// node tests/cpt-find-goes.e2e.js (Playwright + Chromium; the AI call is stubbed): asking the chat to find something takes you there and
// picks it out, on a phone as on a computer, even when the answer came from the quick note search (it used to only list a link to tap)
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
const notes = []; for (let i = 0; i < 10; i++) notes.push({id: "n" + i, text: i === 7 ? "Group meeting Sunday 4pm on Discord" : ["Buy groceries", "Call mom", "Library books due", "Gym at 6", "Pay rent", "Dentist Friday", "Laundry", "Water plants", "Fix bike", "Read chapter 3"][i], x: 40 + (i % 4) * 260, y: 40 + Math.floor(i / 4) * 220, color: "yellow"});
const SEED = {v: 2, updated: 1, courses: [], tasks: [], files: [], events: [], decks: [], settings: {}, notes};
(async () => {
  await new Promise(r => server.listen(0, r)); const base = "http://localhost:" + server.address().port + "/index.html";
  const browser = await chromium.launch({executablePath});
  try {
    for (const [w, h, label] of [[390, 844, "phone"], [1280, 900, "computer"]]) {
      const ctx = await browser.newContext(w < 700 ? {serviceWorkers: "block", viewport: {width: w, height: h}, hasTouch: true, isMobile: true} : {serviceWorkers: "block", viewport: {width: w, height: h}});
      await ctx.addInitScript(s => { window.__SB_TEST = true; window.__SB_ADULT = true; try { localStorage.setItem("studioso:sb", '"local"'); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studyboard:tour", "done"); localStorage.setItem("studioso:welcomed", "1");
        if (!localStorage.getItem("coursework:v2")) localStorage.setItem("coursework:v2", JSON.stringify(s));
        localStorage.setItem("studyboard:aiKeys", JSON.stringify({gemini: "AIzaTESTTESTTESTTESTTESTTEST12345"})); localStorage.setItem("studyboard:aiConsent", JSON.stringify({gemini: {v: 1, at: 1}})); } catch (e) {} }, SEED);
      await ctx.route(/generativelanguage\.googleapis\.com/, route => route.fulfill({status: 200, contentType: "application/json", body: JSON.stringify({candidates: [{content: {parts: [{text: JSON.stringify({intent: "find_notes", topic: "group meeting on discord", answer: "Here it is."})}]}, finishReason: "STOP"}]})}));
      const page = await ctx.newPage(); const errs = []; page.on("pageerror", e => errs.push(e.message));
      await page.goto(base); await page.waitForFunction(() => window.SBCOMPTAB && window.__sbSync, null, {timeout: 40000}); await page.waitForTimeout(600);
      await page.evaluate(() => { document.querySelectorAll("dialog[open]").forEach(d => d.close()); SBCOMPTAB.open(); });
      await page.waitForSelector("#cptIn"); await page.fill("#cptIn", "Find my note about group meeting on discord"); await page.click("#cptGo");
      await page.waitForFunction(() => window.__sbSync.ui.tab === "notes", null, {timeout: 20000}).catch(() => {});
      ok(await page.evaluate(() => window.__sbSync.ui.tab) === "notes", `${label}: asking to find a note takes you to Notes`);
      await page.waitForSelector('.note[data-note="n7"].nb-found', {timeout: 5000}).catch(() => {});
      const r = await page.evaluate(() => { const e = document.querySelector('.note[data-note="n7"]'); const b = e && e.getBoundingClientRect(); return {on: !!(e && e.classList.contains("nb-found")), b: b && {l: b.left, r: b.right, t: b.top, bt: b.bottom}, w: innerWidth, h: innerHeight}; });
      ok(r.on, `${label}: the note is picked out`);
      ok(r.b && r.b.l >= 0 && r.b.r <= r.w && r.b.t >= 0 && r.b.bt <= r.h, `${label}: and it's on screen`);
      ok(!errs.length, "no page errors " + errs.join(" | "));
      await ctx.close();
    }
  } finally { await browser.close(); server.close(); }
  console.log(`cpt-find-goes.e2e.js: ${n} checks passed`);
})().catch(e => { console.error(e); process.exit(1); });
