// node tests/wb-fold.e2e.js: on an iPad (and a computer) the whiteboard's side panel folds away into a small round button in the
// board's corner that shows the tool in use, as Notes does, and the button brings it back. Smoothly: the panel leaves the layout
// where it stands (no jump), the board widens in one step (its drawing surfaces are sized once, not on every animation frame), the
// drawing doesn't move, and the choice is kept. Where the tools are a bar (an iPad held upright, phones) nothing changes.
const http = require("http"), fs = require("fs"), path = require("path"), assert = require("assert");
const {chromium, executablePath} = require("./pw");
const root = path.join(__dirname, "..");
const MIME = {".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".css": "text/css", ".png": "image/png", ".svg": "image/svg+xml", ".woff2": "font/woff2"};
const server = http.createServer((req, res) => { let p = decodeURIComponent(new URL(req.url, "http://x").pathname); if (p === "/") p = "/index.html"; const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; } res.writeHead(200, {"content-type": MIME[path.extname(f)] || "application/octet-stream"}); fs.createReadStream(f).pipe(res); });
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
const SHOTS = process.env.SHOTS || "";
const SEED = {v: 2, courses: [], tasks: [], decks: [], files: [], events: [], settings: {}, updated: 1, notes: [{id: "w1", text: "Board", wb: {v: 1}, courseId: "", board: "", created: 1, updated: 1}]};
const init = seed => { window.__SB_TEST = true; try { localStorage.setItem("studioso:welcomed", "1"); localStorage.setItem("studioso:sb", JSON.stringify("local")); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studyboard:tour", "1"); localStorage.setItem("studyboard:notesView", "wb"); localStorage.setItem("studyboard:wbCur", "w1"); if (!localStorage.getItem("coursework:v2")) localStorage.setItem("coursework:v2", JSON.stringify(seed)); } catch (e) {} };
(async () => {
  await new Promise(r => server.listen(0, r));
  const b = await chromium.launch({executablePath});
  const base = "http://localhost:" + server.address().port + "/";
  const open = async page => {
    await page.goto(base); await page.waitForSelector("#view", {state: "attached"}); await page.waitForTimeout(1200);
    await page.evaluate(() => document.querySelectorAll("dialog[open]").forEach(d => d.close()));
    await page.evaluate(() => document.querySelector('nav.tabs [data-tab="notes"]').click()); await page.waitForSelector(".wb-stage .wb-frame"); await page.waitForTimeout(700);
  };
  const shown = (page, sel) => page.evaluate(s => { const e = document.querySelector(s); if (!e) return false; const cs = getComputedStyle(e); return cs.display !== "none" && cs.visibility !== "hidden" && Number(cs.opacity) > 0.5 && e.getBoundingClientRect().width > 0; }, sel);
  try {
    // an iPad held sideways
    const ctx = await b.newContext({viewport: {width: 1194, height: 834}, isMobile: true, hasTouch: true, deviceScaleFactor: 2});
    await ctx.addInitScript(init, SEED);
    const page = await ctx.newPage(); const errs = []; page.on("pageerror", e => errs.push(e.message));
    await open(page);
    // a stroke on the board, to see that the drawing stays put
    const fr0 = await page.evaluate(() => { const r = document.querySelector(".wb-frame").getBoundingClientRect(); return {x: r.x, y: r.y, w: r.width, h: r.height}; });
    await page.evaluate(() => document.querySelector('.wb-tray [data-wb="tool"][data-id="pen"]').click());
    await page.mouse.move(fr0.x + 100, fr0.y + 120); await page.mouse.down(); for (let i = 1; i <= 12; i++) await page.mouse.move(fr0.x + 100 + i * 20, fr0.y + 120 + i * 6); await page.mouse.up(); await page.waitForTimeout(300);
    ok(await shown(page, ".wb-tray .wb-fold"), "the side panel has a Hide Tools button in its head");
    ok(!(await shown(page, ".wb-mini")), "the round tool button is hidden while the panel is open");
    const tr0 = await page.evaluate(() => { const r = document.querySelector(".wb-tray").getBoundingClientRect(); return [r.top, r.right, r.bottom, r.width].map(Math.round); });
    const tf0 = await page.evaluate(() => document.querySelector(".wb-back").style.transform);
    // watch every frame of the fold: the board's width, the panel's box, and every resize of a drawing surface
    await page.evaluate(() => {
      window.__alloc = 0; document.querySelectorAll(".wb-cv").forEach(c => { const d = Object.getOwnPropertyDescriptor(HTMLCanvasElement.prototype, "width"); Object.defineProperty(c, "width", {configurable: true, get(){ return d.get.call(this); }, set(v){ window.__alloc++; d.set.call(this, v); }}); });
      window.__fw = []; window.__tr = []; const f = document.querySelector(".wb-frame"), t = document.querySelector(".wb-tray"), t0 = performance.now();
      (function tick(){ window.__fw.push(Math.round(f.getBoundingClientRect().width)); const r = t.getBoundingClientRect(); window.__tr.push([r.top, r.right, r.bottom].map(Math.round)); if (performance.now() - t0 < 900) requestAnimationFrame(tick); })();
    });
    await page.tap(".wb-tray .wb-fold");
    if (SHOTS) { await page.waitForTimeout(120); await page.screenshot({path: SHOTS + "/wb-fold-mid.png"}); }
    await page.waitForTimeout(1000);
    const fw = await page.evaluate(() => window.__fw), steps = fw.filter((v, i) => i && v !== fw[i - 1]).length;
    ok(steps <= 1 && fw[fw.length - 1] > fr0.w + 150, `the board widens in one step, not frame by frame (${fw[0]} -> ${fw[fw.length - 1]}px, ${steps} change)`);
    ok(await page.evaluate(() => window.__alloc) <= 3, "its drawing surfaces are resized at most once (" + await page.evaluate(() => window.__alloc) + " canvas sizes set)");
    // the panel's box right after it leaves the layout: the scale shrinks toward its bottom-right corner, so that corner never moves
    const tr = await page.evaluate(() => window.__tr);
    ok(tr.every(r => Math.abs(r[1] - tr0[1]) <= 1 && Math.abs(r[2] - tr0[2]) <= 1), "the panel folds into its own corner without jumping (its right and bottom edges hold at " + tr0[1] + ", " + tr0[2] + ")");
    ok(await page.evaluate(() => document.querySelector(".wb-back").style.transform) === tf0, "the drawing doesn't move: " + tf0);
    ok(!(await shown(page, ".wb-tray")) && await page.evaluate(() => getComputedStyle(document.querySelector(".wb-tray")).visibility === "hidden"), "the panel is gone (and out of the tab order)");
    ok(await shown(page, ".wb-mini"), "the round tool button shows in the corner");
    const mini = await page.evaluate(() => { const m = document.querySelector(".wb-mini"), r = m.getBoundingClientRect(), f = document.querySelector(".wb-frame").getBoundingClientRect(); return {right: Math.round(f.right - r.right), bottom: Math.round(f.bottom - r.bottom), w: Math.round(r.width), label: m.getAttribute("aria-label"), ink: !!m.querySelector(".wb-mini-ink"), focus: document.activeElement === m}; });
    ok(mini.right >= 6 && mini.right <= 16 && mini.bottom >= 6 && mini.bottom <= 16 && mini.w >= 44, "it sits in the board's bottom-right corner, big enough to tap: " + JSON.stringify(mini));
    ok(/Marker/.test(mini.label) && mini.ink, "it shows the Marker, with a dot of its ink: " + mini.label);
    // the shortcut keys still change tools, and the button follows
    await page.evaluate(() => document.querySelector(".wb-frame").focus()); await page.keyboard.press("e"); await page.waitForTimeout(150);
    ok(await page.evaluate(() => /Eraser/.test(document.querySelector(".wb-mini").getAttribute("aria-label")) && !document.querySelector(".wb-mini .wb-mini-ink")), "switching to the Eraser with its key shows the Eraser (no ink dot)");
    await page.keyboard.press("p"); await page.waitForTimeout(150);
    if (SHOTS) await page.screenshot({path: SHOTS + "/wb-folded.png"});
    // drawing right where the panel was
    await page.mouse.move(fr0.x + fr0.w + 40, fr0.y + 200); await page.mouse.down(); for (let i = 1; i <= 8; i++) await page.mouse.move(fr0.x + fr0.w + 40 + i * 10, fr0.y + 200 + i * 8); await page.mouse.up(); await page.waitForTimeout(200);
    ok(await page.evaluate(() => { const c = document.querySelector(".wb-ink"), f = document.querySelector(".wb-frame").getBoundingClientRect(); return c.getBoundingClientRect().width >= f.width - 1; }), "the drawing surfaces cover the wider board, so you can draw where the panel was");
    // and back
    await page.evaluate(() => { window.__fw = []; window.__alloc = 0; const f = document.querySelector(".wb-frame"), t0 = performance.now(); (function tick(){ window.__fw.push(Math.round(f.getBoundingClientRect().width)); if (performance.now() - t0 < 900) requestAnimationFrame(tick); })(); });
    await page.tap(".wb-mini");
    if (SHOTS) { await page.waitForTimeout(120); await page.screenshot({path: SHOTS + "/wb-unfold-mid.png"}); }
    await page.waitForTimeout(1000);
    const fw2 = await page.evaluate(() => window.__fw), steps2 = fw2.filter((v, i) => i && v !== fw2[i - 1]).length;
    ok(steps2 <= 1 && Math.abs(fw2[fw2.length - 1] - fr0.w) <= 1, "tapping it brings the panel back, the board narrowing in one step (" + steps2 + " change)");
    ok(await page.evaluate(() => window.__alloc) === 0, "going back to the narrower board doesn't resize the drawing surfaces");
    ok(await shown(page, ".wb-tray") && !(await shown(page, ".wb-mini")), "the panel is open and the round button is gone");
    const tr1 = await page.evaluate(() => { const r = document.querySelector(".wb-tray").getBoundingClientRect(); return [r.top, r.right, r.bottom, r.width].map(Math.round); });
    ok(JSON.stringify(tr1) === JSON.stringify(tr0), "the panel is back exactly where it was: " + tr1);
    ok(await page.evaluate(() => document.querySelector(".wb-back").style.transform) === tf0, "the drawing still hasn't moved");
    // kept for next time
    await page.tap(".wb-tray .wb-fold"); await page.waitForTimeout(500);
    await open(page);
    ok(await page.evaluate(() => document.querySelector(".wb-stage").classList.contains("wb-folded")) && await shown(page, ".wb-mini") && !(await shown(page, ".wb-tray")), "folded stays folded the next time the board opens");
    // full screen: the panel still folds into its own place
    ok(!errs.length, "no page errors " + errs.join(" | "));
    // an iPad held upright: the tools are a bar along the top, which doesn't fold; the board keeps them even if folded before
    await page.setViewportSize({width: 834, height: 1194}); await page.waitForTimeout(700);
    ok(await shown(page, ".wb-tray") && !(await shown(page, ".wb-mini")) && !(await shown(page, ".wb-tray .wb-fold")), "held upright, the tool bar shows as always, with no fold button or round button");
    await page.setViewportSize({width: 1194, height: 834}); await page.waitForTimeout(700);
    ok(await shown(page, ".wb-mini") && !(await shown(page, ".wb-tray")), "turned back sideways, it's folded as you left it");
    await page.tap(".wb-mini"); await page.waitForTimeout(600);
    await ctx.close();
    // a phone: no change
    const pc = await b.newContext({viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true, deviceScaleFactor: 2});
    await pc.addInitScript(init, SEED); await pc.addInitScript(() => { try { localStorage.setItem("studyboard:wbTools", JSON.stringify({tool: "pen", fold: true})); } catch (e) {} });
    const pp = await pc.newPage(); await open(pp);
    ok(await shown(pp, ".wb-tray") && !(await shown(pp, ".wb-mini")) && !(await shown(pp, ".wb-tray .wb-fold")), "on a phone the tool bar is unchanged");
    await pc.close();
    console.log("\nwb-fold.e2e: " + n + " checks passed");
  } finally { await b.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
