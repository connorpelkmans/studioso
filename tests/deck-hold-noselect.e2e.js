// node tests/deck-hold-noselect.e2e.js (Playwright + Chromium): holding a deck or quiz tile to drag it on a phone doesn't start
// selecting its text (iOS showed its magnifier over the tile)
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
const card = (i, f, b) => ({id: "k" + i, front: f, back: b, due: 0, interval: 0, ease: 2.5, reps: 0});
const SEED = {v: 2, updated: 1, tasks: [], files: [], notes: [], events: [], settings: {}, courses: [{id: "c1", name: "Biology", code: "BIOL 1200", color: "#2F9E6E", meetings: []}],
  decks: [{id: "d1", name: "Nervous System Terms", courseId: "c1", cards: [card(1, "Neuron", "A nerve cell"), card(2, "Synapse", "A junction")]}, {id: "d2", name: "Bones of the Skeleton", courseId: "c1", cards: [card(3, "Femur", "Thigh bone")]}]};
(async () => {
  await new Promise(r => server.listen(0, r)); const base = "http://localhost:" + server.address().port + "/index.html";
  const browser = await chromium.launch({executablePath});
  try {
    const ctx = await browser.newContext({serviceWorkers: "block", viewport: {width: 390, height: 844}, hasTouch: true, isMobile: true});
    await ctx.addInitScript(s => { window.__SB_TEST = true; try { localStorage.setItem("studioso:sb", '"local"'); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studyboard:tour", "done"); localStorage.setItem("studioso:welcomed", "1"); if (!localStorage.getItem("coursework:v2")) localStorage.setItem("coursework:v2", JSON.stringify(s)); } catch (e) {} }, SEED);
    const page = await ctx.newPage(); const errs = []; page.on("pageerror", e => errs.push(e.message));
    await page.goto(base); await page.waitForFunction(() => window.__sbSync, null, {timeout: 40000}); await page.waitForTimeout(700);
    await page.evaluate(() => { document.querySelectorAll("dialog[open]").forEach(d => d.close()); const S = window.__sbSync; S.ui.tab = "flashcards"; S.render(); });
    await page.waitForSelector(".rv-grid > .rv-card");
    const r = await page.evaluate(() => { const t = document.querySelector(".rv-grid > .rv-card"), inner = [...t.querySelectorAll("*")].find(x => x.textContent.trim() === "Nervous System Terms") || t;
      const st = e => { const c = getComputedStyle(e); return [c.userSelect || c.webkitUserSelect, c.webkitUserSelect, c.webkitTouchCallout]; };
      return {tile: st(t), title: st(inner)}; });
    ok(r.tile[0] === "none" && r.title[0] === "none", "a deck tile and its title can't be selected (no magnifier on a long press): " + JSON.stringify(r));
        ok(!errs.length, "no page errors " + errs.join(" | "));
  } finally { await browser.close(); server.close(); }
  console.log(`deck-hold-noselect.e2e.js: ${n} checks passed`);
})().catch(e => { console.error(e); process.exit(1); });
