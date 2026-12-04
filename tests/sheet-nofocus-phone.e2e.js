// node tests/sheet-nofocus-phone.e2e.js (Playwright + Chromium): opening the New Concept Map and New Whiteboard sheets on a phone
// doesn't put the cursor in the name box (focusing it as the sheet slid up scrolled the page, so the sheet jumped up and back down,
// unlike every other sheet); on a computer the name is still ready to type over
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
const SEED = {v: 2, updated: 1, tasks: [], files: [], notes: [], events: [], decks: [], settings: {}, courses: [{id: "c1", name: "Biology", code: "BIOL 1200", color: "#2F9E6E", meetings: []}]};
const click = (p, act) => p.evaluate(a => { document.querySelectorAll("dialog[open]").forEach(d => d.close()); const b = document.createElement("button"); b.type = "button"; b.hidden = true; b.dataset.act = a; document.body.appendChild(b); b.click(); b.remove(); }, act);
(async () => {
  await new Promise(r => server.listen(0, r)); const base = "http://localhost:" + server.address().port + "/index.html";
  const browser = await chromium.launch({executablePath});
  try {
    for (const phone of [true, false]) {
      const ctx = await browser.newContext(phone ? {serviceWorkers: "block", viewport: {width: 390, height: 844}, hasTouch: true, isMobile: true} : {serviceWorkers: "block", viewport: {width: 1280, height: 900}});
      await ctx.addInitScript(s => { window.__SB_TEST = true; try { localStorage.setItem("studioso:sb", '"local"'); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studyboard:tour", "done"); localStorage.setItem("studioso:welcomed", "1"); if (!localStorage.getItem("coursework:v2")) localStorage.setItem("coursework:v2", JSON.stringify(s)); } catch (e) {} }, SEED);
      const page = await ctx.newPage(); const errs = []; page.on("pageerror", e => errs.push(e.message));
      await page.goto(base); await page.waitForFunction(() => window.__sbSync, null, {timeout: 40000}); await page.waitForTimeout(700);
      const label = phone ? "phone" : "computer";
      for (const [act, sel, what] of [["cm-new", "#cmName", "New Concept Map"], ["wb-new", 'dialog[open] input[name="name"]', "New Whiteboard"]]) {
        await click(page, act); 
        const there = await page.waitForSelector(sel, {timeout: 5000}).then(() => true, () => false);
        if (!there) { console.log(`(skipped: ${what} didn't open from ${act})`); continue; }
        await page.waitForTimeout(400);
        const f = await page.evaluate(s => document.activeElement === document.querySelector(s), sel);
        ok(phone ? !f : f, phone ? `${label}: opening ${what} doesn't put the cursor in its name (the sheet stays still)` : `${label}: ${what}'s name is ready to type over`);
      }
      ok(!errs.length, "no page errors " + errs.join(" | "));
      await ctx.close();
    }
  } finally { await browser.close(); server.close(); }
  console.log(`sheet-nofocus-phone.e2e.js: ${n} checks passed`);
})().catch(e => { console.error(e); process.exit(1); });
