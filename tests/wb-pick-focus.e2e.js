// node tests/wb-pick-focus.e2e.js: switching boards on a phone leaves no focus ring on the All button, and a focus ring in the
// board's header row isn't cut off. Switching re-drew the header and focus went from the picker to the next button (All); the
// phone header row scrolled sideways with 2px of room, so the ring was clipped.
const http = require("http"), fs = require("fs"), path = require("path"), assert = require("assert");
const {chromium, executablePath} = require("./pw");
const root = path.join(__dirname, "..");
const MIME = {".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".png": "image/png", ".css": "text/css", ".svg": "image/svg+xml", ".woff2": "font/woff2"};
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, "http://x").pathname); if (p === "/") p = "/index.html";
  const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end("no"); return; }
  res.writeHead(200, {"content-type": MIME[path.extname(f)] || "application/octet-stream"}); fs.createReadStream(f).pipe(res);
});
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
const SEED = {v: 2, courses: [], tasks: [], decks: [], files: [], events: [], settings: {}, updated: 1,
  notes: [{id: "w1", text: "Cold War Timeline", wb: {v: 1, tpl: "blank", pa: 1.6}, courseId: "", board: "", created: 1, updated: 1},
    {id: "w2", text: "Cell Diagram", wb: {v: 1, tpl: "blank", pa: 1.6}, courseId: "", board: "", created: 2, updated: 2}]};
(async () => {
  await new Promise(r => server.listen(0, r)); const base = "http://localhost:" + server.address().port + "/";
  const browser = await chromium.launch({executablePath});
  try {
    const ctx = await browser.newContext({viewport: {width: 390, height: 844}, hasTouch: true, isMobile: true});
    await ctx.addInitScript(seed => { window.__SB_TEST = true;
      localStorage.setItem("studioso:welcomed", "1"); localStorage.setItem("studioso:sb", JSON.stringify("local")); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studyboard:tour", "1"); localStorage.setItem("studyboard:notesView", "wb"); localStorage.setItem("studyboard:wbCur", "w1");
      if (!localStorage.getItem("coursework:v2")) localStorage.setItem("coursework:v2", JSON.stringify(seed)); }, SEED);
    const page = await ctx.newPage(); const errs = []; page.on("pageerror", e => errs.push(e.message));
    await page.goto(base); await page.waitForSelector("#view", {state: "attached"}); await page.waitForTimeout(1200);
    await page.evaluate(() => document.querySelectorAll("dialog[open]").forEach(d => d.close()));
    await page.evaluate(() => { const b = document.querySelector('[data-tab="notes"]'); b && b.click(); });
    await page.waitForSelector("[data-wb-pick]"); await page.waitForTimeout(400);
    await page.focus("[data-wb-pick]"); await page.selectOption("[data-wb-pick]", "w2"); await page.waitForTimeout(600);
    const st = await page.evaluate(() => { const a = document.activeElement, all = document.querySelector('[data-act="wb-all"]');
      return {cur: window.__sbSync.ui.wbCur, act: a ? (a.dataset.act || a.tagName) : "", ring: all ? getComputedStyle(all).outlineStyle !== "none" && all.matches(":focus-visible") : false,
        ov: getComputedStyle(document.querySelector(".tl-controls.wb-head")).overflowY}; });
    ok(st.cur === "w2", "the picker switches the board");
    ok(st.act !== "wb-all" && !st.ring, "All doesn't get focus or a ring after switching: " + st.act);
    ok(st.ov === "visible", "the header row doesn't clip a focus ring: overflow " + st.ov);
    ok(!errs.length, "no page errors" + (errs.length ? ": " + errs.join("; ") : ""));
    console.log(`wb-pick-focus.e2e.js: ${n} checks passed`);
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
