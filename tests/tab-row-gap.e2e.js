// node tests/tab-row-gap.e2e.js: on a phone the buttons under the tab selector start the same distance below it on every page (Concept
// Maps' were twice as far down as Flashcards')
const http = require("http"), fs = require("fs"), path = require("path"), assert = require("assert");
const {chromium, executablePath} = require("./pw");
const root = path.join(__dirname, "..");
const server = http.createServer((req, res) => { const u = new URL(req.url, "http://x"); let p = decodeURIComponent(u.pathname); if (p === "/") p = "/index.html"; const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; } const mime = {".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json"}; res.writeHead(200, {"content-type": mime[path.extname(f)] || "application/octet-stream"}); fs.createReadStream(f).pipe(res); });
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
(async () => {
  await new Promise(r => server.listen(0, r));
  const b = await chromium.launch({executablePath});
  try {
    const ctx = await b.newContext({viewport: {width: 402, height: 874}, isMobile: true, hasTouch: true, deviceScaleFactor: process.env.SHOT ? 2 : 1});
    const map = (id, name) => ({id, name, auto: false, created: 1, at: Date.now() - 2 * 864e5, nodes: [{id: "a", t: "Light", x: 0, y: 0}, {id: "b", t: "Sugar", x: 160, y: 80}], links: [{id: "l", a: "a", b: "b"}]});
    const seed = {v: 2, updated: 1, settings: {}, tasks: [], notes: [], courses: [{id: "c1", name: "Biology", code: "BIO 101", color: "#2F6FE4", maps: [map("m1", "Photosynthesis"), map("m2", "Cells")]}, {id: "c2", name: "OCHEM", code: "CHEM 211", color: "#5A9632"}],
      decks: [{id: "d1", name: "Cells", courseId: "c1", created: 1, cards: [{id: "k1", f: "Q", b: "A"}, {id: "k2", f: "Q2", b: "A2"}]}, {id: "d2", name: "Acids", courseId: "c2", created: 1, cards: [{id: "k3", f: "Q", b: "A"}]}],
      trash: {t1: {id: "t1", kind: "cmap", label: "Old", detail: "", deletedAt: Date.now() - 1000, items: [{kind: "cmap", id: "m9", parent: {id: "c1"}, data: {id: "m9", name: "Old", nodes: [], links: []}}]}}};
    await ctx.addInitScript(s => { window.__SB_TEST = true; try { if (!localStorage.getItem("coursework:v2")) { localStorage.setItem("coursework:v2", JSON.stringify(s)); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studioso:welcomed", "1"); localStorage.setItem("studioso:sb", JSON.stringify("local")); localStorage.setItem("studyboard:tour", "done"); } } catch (e) {} }, seed);
    const page = await ctx.newPage(); const errs = []; page.on("pageerror", e => errs.push(e.message));
    await page.goto("http://localhost:" + server.address().port + "/"); await page.waitForFunction(() => window.__sbSync, null, {timeout: 30000}); await page.waitForTimeout(600);
    const gap = async (tab, key, val) => { await page.evaluate(([tab, key, val]) => { const S = window.__sbSync; S.ui.tab = tab; S.ui[key] = val; S.render(); scrollTo(0, 0); }, [tab, key, val]); await page.waitForTimeout(450);
      return page.evaluate(() => { const t = document.querySelector("#view > .pview-tabs"); if (!t) return null; const b = t.getBoundingClientRect().bottom, kids = [...document.querySelectorAll("#view .btn, #view .cf-pick, #view .empty, #view .tile, #view [class*=card]")].filter(e => !t.contains(e) && e.getClientRects().length && getComputedStyle(e).visibility !== "hidden").map(e => e.getBoundingClientRect()).filter(r => r.height > 8 && r.top >= b - 2);
        return Math.round(Math.min(...kids.map(r => r.top)) - b); }); };
    const g = {};
    for (const [tab, key, val] of [["flashcards", "rvView", "cards"], ["flashcards", "rvView", "quizzes"], ["flashcards", "rvView", "maps"], ["flashcards", "rvView", "present"], ["courses", "courseTab", ""], ["courses", "courseTab", "grades"], ["courses", "courseTab", "writing"], ["files", "fview", ""], ["timeline", "planView", "schedule"]]) {
      g[tab + ":" + val] = await gap(tab, key, val); if (process.env.SHOT) await page.screenshot({path: process.env.SHOT + val + ".png", clip: {x: 0, y: 0, width: 402, height: 330}}); }
    ok(g["flashcards:maps"] === g["flashcards:cards"], `Concept Maps' buttons start as far under the tabs as Flashcards' (${g["flashcards:maps"]}px, ${g["flashcards:cards"]}px)`);
    ok(Object.values(g).every(x => x === g["flashcards:cards"]), "and so does every other page with a tab selector: " + JSON.stringify(g));
    ok(!errs.length, "no page errors " + errs.join(" | "));
    console.log("\ntab-row-gap.e2e: " + n + " checks passed");
  } finally { await b.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
