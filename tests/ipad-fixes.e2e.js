// node tests/ipad-fixes.e2e.js: things that went wrong on a real iPad. A home bar's space is simulated (20px), as is touch.
// The companion stands at one height on every page (with and without the + button); the wardrobe's tiles are still pictures, made once;
// a course's small cards go across the page under its two columns; a holiday's name in the week view isn't cut; "Out of class" is one line;
// a link or file picker dressed as a button centres its words; the companion sits a little low in its circle, lower under a tall hat.
const http = require("http"), fs = require("fs"), path = require("path"), assert = require("assert");
const {chromium, executablePath} = require("./pw");
const root = path.join(__dirname, "..");
const MIME = {".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".css": "text/css", ".woff2": "font/woff2", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp"};
const server = http.createServer((q, r) => {
  let p = decodeURIComponent(new URL(q.url, "http://x").pathname); if (p === "/") p = "/index.html";
  const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
  r.writeHead(200, {"content-type": MIME[path.extname(f)] || "application/octet-stream"});
  if (/\/app\.(css|js)$|index\.html$/.test(p)) r.end(fs.readFileSync(f, "utf8").replace(/env\(safe-area-inset-bottom(,[^()]*)?\)/g, "20px").replace(/integrity="[^"]*"/g, "")); else fs.createReadStream(f).pipe(r);
});
let n = 0; const ok = (c, m) => { n++; assert(c, m); };
(async () => {
  await new Promise(r => server.listen(0, r));
  const b = await chromium.launch({executablePath});
  try {
    const ctx = await b.newContext({viewport: {width: 1194, height: 834}, isMobile: true, hasTouch: true, serviceWorkers: "block"});
    const seed = JSON.parse(fs.readFileSync(path.join(root, "sample-data/studyboard-backup-sample.json"), "utf8"));
    seed.settings = Object.assign({}, seed.settings, {school: {off: [{name: "Christmas Day", from: "2026-12-25", to: "2026-12-25"}, {name: "Reading Week", from: "2026-12-21", to: "2026-12-22"}]}});
    await ctx.addInitScript(s => { window.__SB_TEST = true; try { if (!localStorage.getItem("coursework:v2")) { localStorage.setItem("coursework:v2", JSON.stringify(Object.assign({v: 2, updated: 1}, s))); localStorage.setItem("studioso:sb", '"local"'); localStorage.setItem("studioso:onboarded", "1"); } } catch (e) {} }, seed);
    const p = await ctx.newPage(), errs = []; p.on("pageerror", e => errs.push(e.message));
    await p.clock.setFixedTime(new Date(2026, 11, 24, 10, 0));
    await p.goto("http://localhost:" + server.address().port + "/"); await p.waitForFunction(() => window.__sbSync && window.SBCOMP); await p.waitForTimeout(2500);
    await p.evaluate(() => document.querySelectorAll("dialog[open]").forEach(d => d.close()));
    const nav = async t => { await p.evaluate(t => document.querySelector(`#navTabs [data-tab="${t}"]`).click(), t); await p.waitForTimeout(1200); };
    const act = async (a, d) => { await p.evaluate(([a, d]) => { const b = document.createElement("button"); b.dataset.act = a; Object.assign(b.dataset, d || {}); document.body.appendChild(b); b.click(); b.remove(); }, [a, d]); await p.waitForTimeout(1200); };
    const at = () => p.evaluate(() => { const e = [...document.querySelectorAll("[data-spot]")].find(x => x.dataset.x), f = document.getElementById("fab"); return e ? {y: +e.dataset.y, spot: e.dataset.spot, fab: !!(f && f.getClientRects().length)} : null; });

    // the companion's height
    const ys = []; for (const t of ["board", "notes", "courses", "groups", "courses"]) { await nav(t); ys.push(Object.assign({t}, await at())); }
    const ground = ys.filter(y => y.spot === "ground");
    ok(ground.some(y => y.fab) && ground.some(y => !y.fab), "seen with and without the + button: " + JSON.stringify(ys));
    ok(new Set(ground.map(y => y.y)).size === 1, "the companion stands at one height on every page: " + JSON.stringify(ys));

    // a course page
    await act("open-course", {id: "s-bio"});
    const co = await p.evaluate(() => { const r = document.querySelector(".c2-rest"), q = s => { const e = document.querySelector(s); return e && e.getBoundingClientRect(); };
      const cols = q(".c2-cols"), l = document.querySelector(".c2-pace-l[class]"), row = [...document.querySelectorAll(".c2-pace-row")].pop();
      return {cards: r ? r.querySelectorAll("section,.c2-card2").length : 0, w: r ? r.getBoundingClientRect().width / cols.width : 0, side: q(".c2-side").height, main: q(".c2-main").height, rowH: row ? row.getBoundingClientRect().height : 0}; });
    ok(co.cards >= 3 && co.w > .98, "the small cards that ran past the left column go across the page: " + JSON.stringify(co));
    ok(co.rowH > 0 && co.rowH < 50, "hours out of class are on one line: " + JSON.stringify(co));

    // the space under the header is the same on every tab
    const gaps = []; for (const w of [1194, 834, 390]) { await p.setViewportSize({width: w, height: 834}); for (const t of ["info", "grades", "lectures"]) {
      await p.evaluate(t => { const b = document.querySelector(`#view .cd-tabs [data-id="${t}"]`); if (b) b.click(); }, t); await p.waitForTimeout(500);
      gaps.push(await p.evaluate(() => { const h = document.querySelector("#view .c2-head"), n = h.nextElementSibling, c = n.matches(".c2-cols") ? n.querySelector(".c2-main > *") : n; return Math.round(c.getBoundingClientRect().top - h.getBoundingClientRect().bottom); })); } }
    await p.setViewportSize({width: 1194, height: 834});
    ok(gaps.every(g => g === 14), "a course's first card starts at the same height on every tab: " + gaps);

    // phones: the content starts the same distance under the buttons on every Review tab
    await p.setViewportSize({width: 390, height: 844}); await nav("flashcards"); const rv = [];
    for (const [k, sel] of [[0, ".rv-hero"], [2, ".cm-mapcard"]]) {
      await p.evaluate(k => document.querySelectorAll("#view .pg-tabs button")[k].click(), k); await p.waitForTimeout(700);
      rv.push(await p.evaluate(sel => { const t = document.querySelector("#view " + sel).getBoundingClientRect().top, b = [...document.querySelectorAll("#view .btn,#view .cf-pick")].map(e => e.getBoundingClientRect()).filter(r => r.height && r.bottom <= t + 1).map(r => r.bottom); return Math.round(t - Math.max(...b)); }, sel)); }
    ok(rv.every(g => g === 12), "content starts the same distance under the buttons on Review's tabs: " + rv);
    // New Whiteboard's Start With: the chosen half has the same corners and height as in every other selector
    await p.evaluate(() => { const b = document.createElement("button"); b.dataset.act = "wb-new"; document.body.append(b); b.click(); b.remove(); }); await p.waitForSelector("#dlg .wb-start"); await p.waitForTimeout(400);
    const seg = await p.evaluate(() => { const t = document.querySelector("#dlg .wb-start"), s = t.querySelector("input:checked + span"), a = t.getBoundingClientRect(), b = s.getBoundingClientRect(); return {in: [b.top - a.top, a.bottom - b.bottom].map(Math.round), r: parseFloat(getComputedStyle(s).borderTopLeftRadius), tr: parseFloat(getComputedStyle(t).borderTopLeftRadius)}; });
    ok(seg.in[0] >= 2 && seg.in[0] === seg.in[1] && seg.r <= seg.tr, "Start With's chosen half sits inside its track with matching corners: " + JSON.stringify(seg));
    if (process.env.SHOT) await p.screenshot({path: process.env.SHOT});
    await p.keyboard.press("Escape"); await p.waitForTimeout(300);
    // the Companion's Chat and Wardrobe: the panel never goes see-through on a tap
    await nav("companion"); await p.waitForTimeout(900); const dim = [];
    for (const t of ["Wardrobe", "Chat", "Wardrobe"]) {
      await p.evaluate(() => { window.__min = 1; const t0 = performance.now(), tick = () => { document.querySelectorAll("#view *").forEach(e => { if (e.getAnimations().some(a => a.id === "feel-fade")) window.__min = Math.min(window.__min, +getComputedStyle(e).opacity); }); if (performance.now() - t0 < 350) requestAnimationFrame(tick); }; requestAnimationFrame(tick); });
      await p.locator("#view [role=tab]", {hasText: t}).first().click(); await p.waitForTimeout(450); dim.push(await p.evaluate(() => window.__min)); }
    ok(dim.every(x => x === 1), "Chat and Wardrobe switch without the panel fading out: " + dim);
    await p.setViewportSize({width: 1194, height: 834});

    // the week view's holidays
    await nav("plan"); await p.evaluate(() => { const b = [...document.querySelectorAll("#view [role=tab],#view button")].find(b => /^Schedule/.test(b.textContent.trim())); if (b) b.click(); }); await p.waitForTimeout(900);
    const hol = await p.evaluate(() => [...document.querySelectorAll(".sch-sd")].map(e => [e.textContent, e.scrollWidth <= e.clientWidth + 1 && e.scrollHeight <= e.clientHeight + 2, Math.round(e.getBoundingClientRect().top)]));
    ok(hol.some(h => h[0] === "Christmas Day") && hol.every(h => h[1]), "a holiday's name shows whole: " + JSON.stringify(hol));
    ok(new Set(hol.map(h => h[2])).size === 1, "each at the same height: " + JSON.stringify(hol));

    // the words of a label or link button are in its middle
    const mid = await p.evaluate(() => ["label", "a"].map(t => { const e = document.createElement(t); e.className = "btn small"; e.textContent = "Attach a Screenshot"; e.style.minHeight = "48px"; document.getElementById("view").appendChild(e); const r = document.createRange(); r.selectNodeContents(e); const a = r.getBoundingClientRect(), b = e.getBoundingClientRect(); e.remove(); return Math.abs((a.top + a.bottom) / 2 - (b.top + b.bottom) / 2); }));
    ok(mid.every(d => d < 2.5), "a label or link button centres its words: " + mid);

    // the wardrobe
    await nav("companion"); await p.evaluate(() => document.querySelector('[data-act="cpt-tab"][data-id="wardrobe"]').click());
    await p.waitForFunction(() => { const i = [...document.querySelectorAll("img.cp-ic")]; return i.length > 100 && i.every(x => x.getAttribute("src")); }, null, {timeout: 30000, polling: 200});
    const wd = await p.evaluate(() => { const T = ".cp-acc-tile,.cp-set-tile"; return {svg: document.querySelectorAll(".cp-acc-ic svg").length, anim: document.getAnimations().filter(a => a.effect && a.effect.target && a.effect.target.closest(".cp-acc-ic")).length, bad: [...document.querySelectorAll("img.cp-ic")].filter(i => i.complete && !i.naturalWidth && i.getClientRects().length).length}; });
    ok(wd.svg === 0 && wd.anim === 0 && wd.bad === 0, "the wardrobe's tiles are still pictures: " + JSON.stringify(wd));
    const again = await p.evaluate(async () => { const was = [...document.querySelectorAll("img.cp-ic")].map(i => i.src).sort().join(); window.__sbSync.render(); await new Promise(r => setTimeout(r, 600)); const i = [...document.querySelectorAll("img.cp-ic")]; return {n: i.length, same: i.map(x => x.src).sort().join() === was}; });
    ok(again.n > 100 && again.same, "a redraw uses the pictures it already made");

    // in its circle
    const seat = await p.evaluate(() => { const id = SBCOMP.current(); return {bare: SBCOMP.seat(id, 104, []), hat: SBCOMP.seat(id, 104, ["wizard"])}; });
    ok(seat.bare.drop >= 1 && seat.bare.drop <= 4 && seat.hat.drop > seat.bare.drop && seat.hat.drop <= 8, "a little low in its circle, lower with a tall hat: " + JSON.stringify(seat));
    ok(!errs.length, "no errors: " + errs.join("; "));
    console.log("ipad-fixes: " + n + " checks passed");
  } finally { await b.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
