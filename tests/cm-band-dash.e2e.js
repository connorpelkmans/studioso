// node tests/cm-band-dash.e2e.js
// A map style drawn as a wide band with line strokes of its own (Film & Media's strip and sprocket holes): Dashed or Dotted breaks up
// those strokes and keeps the band whole, so a gap never looks like the line stopping short of its words. A band with no strokes of its own still dashes.
const http = require("http"), fs = require("fs"), path = require("path"), assert = require("assert");
const {chromium, executablePath} = require("./pw");
const csp = require("../scripts/csp"), ENT = require("./ent-token-fixture"), PS = require("./pack-server");
const root = path.join(__dirname, "..");
const server = http.createServer((req, res) => {
  const u = new URL(req.url, "http://x"); let p = decodeURIComponent(u.pathname); if (p === "/") p = "/index.html";
  const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end("no"); return; }
  const ext = path.extname(f), mime = {".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".css": "text/css", ".webmanifest": "application/manifest+json"};
  res.writeHead(200, {"content-type": mime[ext] || "application/octet-stream"});
  if (p === "/index.html" || /^\/bundle\/[^/]+\.js$/.test(p)) { res.end((/\.html$/.test(p) ? csp.apply : ENT.patchApp)(fs.readFileSync(f, "utf8").replace("const PRO_ENFORCED = true;", "const PRO_ENFORCED = false;"))); return; }
  fs.createReadStream(f).pipe(res);
});
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
const day = off => { const d = new Date(); d.setDate(d.getDate() + off); return d.toISOString().slice(0, 10); };
const DAY = 864e5;
function SEED(PACK){
  return {v: 2, updated: 1, settings: {}, courses: [
    // the old single map (c.cmap), from before a course could hold several
    {id: "c1", name: "Environmental Science", code: "ENV 210", color: "#2E9E5B", cmap: {add: [{id: "i1", label: "Albedo"}], links: [{a: "root", b: "idea:i1", label: "explains"}], at: Date.now() - 5 * DAY}},
    {id: "c2", name: "Biology", code: "BIO 101", color: "#7C5CFF", maps: [{id: "m1", name: "Cell respiration", auto: false, created: 1, at: Date.now() - 2 * DAY,
      add: [{id: "a", label: "Glycolysis"}, {id: "b", label: "Krebs cycle"}, {id: "d", label: "ATP"}], pack: PACK, links: [{a: "root", b: "idea:a", label: "Connects to", line: "dashed"}, {a: "idea:a", b: "idea:b", label: "Connects to", line: "dashed", w: 4}, {a: "idea:b", b: "idea:d", label: "Connects to", line: "dotted"}]}]},
    {id: "c3", name: "History", code: "HIS 110", color: "#E8590C"}],
    tasks: [{id: "x1", title: "Midterm Exam", courseId: "c1", type: "Exam", due: day(6), status: "todo", priority: "high", created: 6, prep: {topics: [{id: "tp1", name: "Carbon cycle", conf: "weak", links: [{k: "note", id: "n1"}]}]}}],
    notes: [{id: "n1", text: "Carbon cycle\nSee [[Greenhouse effect]]", courseId: "c1", x: 40, y: 40, z: 1, created: 1}, {id: "n2", text: "Greenhouse effect\nCO2", courseId: "c1", x: 300, y: 40, z: 2, created: 2},
      {id: "n3", text: "Mitochondria\nPowerhouse", courseId: "c2", x: 40, y: 300, z: 3, created: 3}],
    decks: [], files: [], events: []};
}
(async () => {
  await new Promise(r => server.listen(0, r)); const base = "http://localhost:" + server.address().port + "/";
  const browser = await chromium.launch({executablePath});
  // a map control may sit in a toolbar menu (Add, Study, More), the idea panel's Attach menu, or its Style section: open whichever holds it, then click
  const cmClick = async (page, sel) => {
    const shown = () => page.locator(sel).first().isVisible().catch(() => false);
    for (const op of ['.cm-panel [data-cm="style"]', '.cm-tools [data-cm="menu"][data-v="add"]', '.cm-tools [data-cm="menu"][data-v="study"]', '.cm-tools [data-cm="menu"][data-v="more"]', '.cm-panel [data-cm="menu"][data-v="attach"]']) {
      if (await shown()) break;
      if (op.includes('"style"') && await page.locator(".cm-panel .cm-style").count()) continue;
      if (await page.locator(op).count()) { await page.click(op); await page.waitForTimeout(60); }
    }
    await page.click(sel);
  };
  const mkCtx = async (viewport, o) => {
    const ctx = await browser.newContext({viewport: viewport || {width: 1280, height: 860}, serviceWorkers: "block"});
    // theme packs (a map style drawn from a theme uses its pack): the test stand-in for Studyboard's pack server
    await PS.route(ctx, () => ({kind: "session", ttl: 3600}));
    await ctx.addInitScript(([seed, o]) => { window.__SB_TEST = true; window.__SB_ADULT = true; window.__SB_OWN_KEYS = true; /* the seeded Gemini key belongs to an allowed adult account (01-ai.js aiGemAllowed) */ try { if (!localStorage.getItem("coursework:v2")) { localStorage.setItem("coursework:v2", JSON.stringify(seed)); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studioso:welcomed", "1"); localStorage.setItem("studioso:sb", JSON.stringify("local")); localStorage.setItem("studyboard:tour", "done"); } if (o && o.free) localStorage.setItem("studyboard:paywall-test", "1"); localStorage.setItem("studyboard:aiKeys", JSON.stringify({gemini: "AIzaTESTTESTTESTTESTTESTTEST12345"})); localStorage.setItem("studyboard:aiConsent", JSON.stringify({gemini: {v: 1, at: 1}})); } catch (e) {} }, [SEED(), o || {}]);
    ctx.aiCalls = [];
    await ctx.route(/generativelanguage\.googleapis\.com/, route => { ctx.aiCalls.push(route.request().postData() || "");
      route.fulfill({status: 200, contentType: "application/json", body: JSON.stringify({candidates: [{content: {parts: [{text: JSON.stringify(ctx.aiReply || {})}]}, finishReason: "STOP"}]})}); });
    return ctx;
  };
  const open = async ctx => {
    const page = await ctx.newPage(); page.errs = [];
    page.on("pageerror", e => page.errs.push(e.message));
    page.on("console", m => { if (m.type() === "error" && !/Failed to load resource|ERR_FAILED/.test(m.text())) page.errs.push(m.text()); });
    await page.goto(base); await page.waitForFunction(() => window.__sbProStudy && window.SBCMAP); await page.waitForTimeout(600); return page;
  };
  const act = (page, a, id, extra) => page.evaluate(([a, id, extra]) => { const b = document.createElement("button"); b.dataset.act = a; if (id) b.dataset.id = id; Object.assign(b.dataset, extra || {}); b.style.display = "none"; document.body.appendChild(b); b.click(); b.remove(); }, [a, id || "", extra || {}]);
  const course = (page, id) => page.evaluate(id => window.__sbProStudy.state().courses[id], id);
  const titles = page => page.$$eval(".cm-mapcard .cm-ctitle", x => x.map(e => e.textContent.trim()));
  const tap = async (page, id) => { await page.focus(`.cm-node[data-n="${id}"]`); await page.keyboard.press("Enter"); await page.waitForTimeout(300); };
  const run = async PACK => {
    const ctx = await browser.newContext({viewport: {width: 1280, height: 860}, serviceWorkers: "block"}); await PS.route(ctx, () => ({kind: "session", ttl: 3600}));
    await ctx.addInitScript(seed => { window.__SB_TEST = true; window.__SB_ADULT = true; localStorage.setItem("coursework:v2", JSON.stringify(seed)); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studioso:welcomed", "1"); localStorage.setItem("studioso:sb", JSON.stringify("local")); localStorage.setItem("studyboard:tour", "done"); }, SEED(PACK));
    const page = await open(ctx);
    await act(page, "cm-open", "c2", {kind: "course", map: "m1"}); await page.waitForSelector(".cm-edge.ln-dashed"); await page.waitForTimeout(300);
    const r = await page.evaluate(() => [...document.querySelectorAll(".cm-edge.pk-e")].map(g => ({cls: g.getAttribute("class"), band: getComputedStyle(g.querySelector(".cm-line")).strokeDasharray,   // as drawn, so the map's own rule for a dashed line counts too
      strokes: [...g.querySelectorAll('path[fill="none"]')].map(p => p.getAttribute("stroke-dasharray") || "")})));
    await ctx.close(); return {r, errs: page.errs};
  };
  const film = await run("film"), D = film.r.filter(x => /ln-(dashed|dotted)/.test(x.cls));
  ok(D.length === 3, "three dashed or dotted lines in the Film & Media style");
  ok(D.every(x => x.band === "none"), "its band stays whole on every one, thick or thin");
  ok(D.every(x => x.strokes.length === 2 && x.strokes.every(s => s && s !== "2.5 3.5")), "its sprocket holes are what show Dashed or Dotted");
  ok(film.r.filter(x => /ln-solid/.test(x.cls)).every(x => x.strokes.every(s => s === "2.5 3.5")), "a solid line keeps its sprocket holes as drawn");
  const wood = await run("galaxy");
  ok(wood.r.filter(x => /ln-(dashed|dotted)/.test(x.cls)).every(x => x.band !== "none"), "a style with no strokes of its own still dashes its line");
  ok(!film.errs.length && !wood.errs.length, "no page errors: " + film.errs.concat(wood.errs).join(" | "));
  console.log(`cm-band-dash.e2e: ${n} passed`);
  await browser.close(); server.close();
})().catch(e => { console.error(e); process.exit(1); });
