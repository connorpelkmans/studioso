// node tests/whiteboard.e2e.js (Playwright + Chromium; no network) Notes > Whiteboard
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
const SEED = {v: 2, courses: [{id: "c1", name: "Biology", code: "BIO 101", color: "#2E9A5A"}], tasks: [], decks: [], files: [], events: [], settings: {}, updated: 1,
  notes: [{id: "n1", text: "A sticky note", color: "yellow", x: 40, y: 40, z: 1, rot: 0, courseId: "", board: "", created: 1, stickers: []}]};
(async () => {
  await new Promise(r => server.listen(0, r)); const base = "http://localhost:" + server.address().port + "/";
  const browser = await chromium.launch({executablePath});
  const errs = [];
  const ctx = await browser.newContext({viewport: {width: 1280, height: 1000}, acceptDownloads: true});
  await ctx.addInitScript(seed => {
    try { localStorage.setItem("studioso:welcomed", "1"); localStorage.setItem("studioso:sb", JSON.stringify("local")); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studyboard:tour", "1");
      if (!localStorage.getItem("coursework:v2")) localStorage.setItem("coursework:v2", JSON.stringify(seed)); } catch (e) {}
  }, SEED);
  const page = await ctx.newPage(); page.on("pageerror", e => errs.push(e.message));
  const act = (a, id) => page.evaluate(([a, id]) => { const b = document.createElement("button"); b.dataset.act = a; if (id) b.dataset.id = id; b.hidden = true; document.body.appendChild(b); b.click(); b.remove(); }, [a, id]);
  const wb = (a, id) => page.evaluate(([a, id]) => { const b = document.querySelector(`.wb-stage [data-wb="${a}"]${id != null ? `[data-id="${id}"]` : ""}`); b.click(); }, [a, id]);
  const saved = () => page.evaluate(() => { const s = JSON.parse(localStorage.getItem("coursework:v2")); const a = Array.isArray(s.notes) ? s.notes : Object.values(s.notes); return a.filter(x => x.wb); });
  const live = () => page.evaluate(() => SBWB.board());
  const flush = () => page.evaluate(() => SBWB.flush());
  let F;
  const frameBox = async () => (F = await page.evaluate(() => { const r = document.querySelector(".wb-frame").getBoundingClientRect(); return {x: r.left, y: r.top, w: r.width, h: r.height}; }));
  const toScreen = (wx, wy) => page.evaluate(([wx, wy]) => { const c = SBWB.cam(), r = document.querySelector(".wb-frame").getBoundingClientRect(); return [r.left + wx * c.z + c.x, r.top + wy * c.z + c.y]; }, [wx, wy]);
  const stroke = async (pts, hold) => { await page.mouse.move(pts[0][0], pts[0][1]); await page.mouse.down(); for (const p of pts.slice(1)) await page.mouse.move(p[0], p[1], {steps: 2}); if (hold) await page.waitForTimeout(800); await page.mouse.up(); await page.waitForTimeout(60); };
  const decode = d => page.evaluate(d => { const AL = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_"; const nums = []; let v = 0, m = 1; for (const ch of d) { const k = AL.indexOf(ch); if (k >= 32) { v += (k - 32) * m; m *= 32; } else { v += k * m; nums.push(v & 1 ? -(v + 1) / 2 : v / 2); v = 0; m = 1; } } const out = []; let x = 0, y = 0; for (let i = 0; i + 1 < nums.length; i += 2) { x += nums[i]; y += nums[i + 1]; out.push([x / 4, y / 4]); } return out; }, d);
  try {
    await page.goto(base); await page.waitForSelector("#view", {state: "attached"}); await page.waitForTimeout(1500);
    await page.evaluate(() => document.querySelectorAll("dialog[open]").forEach(d => d.close()));
    await page.evaluate(() => { const b = document.querySelector('nav.tabs [data-tab="notes"]'); b && b.click(); });
    await page.waitForSelector(".nv-tabs");
    ok(await page.locator('.nv-tabs [data-id="board"][aria-selected=true]').count() === 1 && await page.locator("#nbBoard .note").count() === 1, "Notes opens on the sticky notes, with a Notes | Whiteboard switch");
    await page.click('.nv-tabs [data-id="wb"]'); await page.waitForTimeout(300);
    ok(await page.locator('.wb-empty [data-act="wb-quick"][data-id="blank"]').count() === 1 && await page.locator(".wb-empty .wb-tile").count() === 9 && /New Whiteboard/.test(await page.locator("#fab").textContent()) && await page.locator("#fab").isVisible(), "with no boards yet, the Whiteboard offers a Blank Board or one of 9 templates, and the + button is New Whiteboard");

    await act("wb-new"); await page.waitForSelector("dialog[open] .wb-start");
    await page.fill('dialog[open] input[name="name"]', "Cell Biology");
    ok(await page.isChecked('dialog[open] input[name="start"][value="blank"]') && await page.locator("dialog[open] .wb-tpl-pick").isHidden(), "New Whiteboard asks: Blank Board (picked) or A Template (templates hidden until chosen)");
    await page.click('dialog[open] .wb-start label:has(input[value="tpl"])');
    ok(await page.locator("dialog[open] .wb-tpl-pick").isVisible() && await page.locator("dialog[open] .wb-tpl-pick .wb-tile").count() === 9, "choosing A Template shows the 9 templates");
    await page.click('dialog[open] .wb-tile:has(input[value="grid"])');
    await page.selectOption('dialog[open] select[name="courseId"]', "c1");
    await page.click("dialog[open] [data-submit]"); await page.waitForSelector(".wb-stage .wb-frame"); await page.waitForTimeout(400);
    let b = await saved();
    ok(b.length === 1 && b[0].text === "Cell Biology" && b[0].wb.tpl === "grid" && b[0].courseId === "c1", "Create Whiteboard saves the board with its name, template and course");
    ok(await page.locator(".wb-tplbox pattern").count() === 1 && await page.locator("#nbBoard .note").count() === 0, "the board shows its grid; sticky notes aren't on it");
    await page.click('.nv-tabs [data-id="board"]'); await page.waitForTimeout(250);
    ok(await page.locator("#nbBoard .note").count() === 1 && !(await page.locator("#nbBoard").textContent()).includes("Cell Biology"), "the board never shows up as a sticky note");
    await page.click('.nv-tabs [data-id="wb"]'); await page.waitForTimeout(300);
    await frameBox();
    const lay = await page.evaluate(() => { const f = document.querySelector(".wb-frame").getBoundingClientRect(), t = document.querySelector(".wb-tray").getBoundingClientRect(), h = document.getElementById("wbHost").getBoundingClientRect(); return {f: [f.left, f.right, f.top, f.bottom], t: [t.left, t.right, t.top, t.bottom], h: [h.top, h.bottom], sx: document.documentElement.scrollWidth > innerWidth}; });
    ok(lay.t[0] >= lay.f[1] && Math.abs(lay.t[2] - lay.f[2]) < 2 && Math.abs(lay.t[3] - lay.f[3]) < 2 && lay.f[3] - lay.f[2] > (lay.h[1] - lay.h[0]) - 30 && !lay.sx, "on a wide screen the tools stand in a panel right of the board, which keeps its full height: " + JSON.stringify(lay));
    const z0 = (await page.evaluate(() => SBWB.cam())).z;
    ok(z0 < 0.4, "a new board opens showing the whole board: " + z0);
    const bg = () => page.evaluate(() => getComputedStyle(document.querySelector(".wb-back")).backgroundColor);
    const light0 = await bg();
    await page.click('.wb-zoom [data-wb="theme"]'); await page.waitForTimeout(150);
    ok(await page.evaluate(() => document.querySelector(".wb-stage").classList.contains("wb-dk")) && await bg() !== light0 && !(await page.evaluate(() => document.documentElement.getAttribute("data-theme") === "dark")), "the moon button makes the board dark while the app stays light");
    await page.click('.wb-zoom [data-wb="theme"]'); await page.waitForTimeout(150);
    ok(!(await page.evaluate(() => document.querySelector(".wb-stage").classList.contains("wb-dk"))) && await bg() === light0, "the sun button puts the light board back");
    await act("wb-opts"); await page.waitForSelector('dialog[open] input[name="tpl"]');
    ok(await page.locator('dialog[open] input[name="wbTheme"]').count() === 0, "Options has no Board Color (the sun/moon on the board sets it)");
    await page.click('dialog[open] .wb-tile:has(input[value="cornell"])'); await page.waitForTimeout(80);
    ok(await page.evaluate(() => document.querySelector(".wb-tplbox").textContent.includes("Summary")), "picking Cornell Notes shows it on the board right away");
    await page.click('dialog[open] [data-act="close"]'); await page.waitForTimeout(150);
    ok(await page.locator(".wb-tplbox pattern").count() === 1 && !(await page.evaluate(() => document.querySelector(".wb-tplbox").textContent.includes("Summary"))), "Cancel puts the board's own grid back");
    await page.click('.wb-zoom [data-wb="zoom-reset"]'); await page.waitForTimeout(100);
    // 100% is the board's home view (the whole page on screen), not the drawing's actual size
    ok((await page.evaluate(() => SBWB.cam())).z < 1 && /^100%$/.test((await page.locator(".wbz-pct").textContent()).trim()), "100% goes back to the whole page");
    // the drawing checks below measure strokes at actual size
    await page.evaluate(() => SBWB.zoomTo(1)); await page.waitForTimeout(100);

    await wb("tool", "pen"); await wb("pen", "blue"); await wb("pw", 1);
    const p1 = []; for (let i = 0; i <= 30; i++) p1.push([F.x + 100 + i * 10, F.y + 120 + Math.sin(i / 3) * 40]);
    await stroke(p1);
    let L = await live();
    ok(L.strokes.length === 1 && L.strokes[0].t === "pen" && L.strokes[0].c === "blue" && L.strokes[0].w === 70, "the marker draws a blue Medium stroke: " + JSON.stringify(L.strokes[0] && {c: L.strokes[0].c, w: L.strokes[0].w}));
    const px = await page.evaluate(([x, y]) => { const c = document.querySelector(".wb-ink"), d = c.getContext("2d").getImageData(Math.round(x * devicePixelRatio), Math.round(y * devicePixelRatio), 1, 1).data; return [...d]; }, [p1[15][0] - F.x, p1[15][1] - F.y]);
    ok(px[3] > 0 && px[2] > px[0], "and it's on the ink canvas, in blue: " + px);
    await page.waitForTimeout(1300);
    b = await saved();
    ok((b[0].wbInk || []).length === 1, "a moment after drawing, the stroke is saved with the board");

    await wb("tool", "hl"); await stroke([[F.x + 100, F.y + 260], [F.x + 400, F.y + 262]]);
    await wb("tool", "shape"); await wb("shape", "ellipse"); await stroke([[F.x + 500, F.y + 100], [F.x + 700, F.y + 220]]);
    await wb("tool", "pen");
    // inside the board frame (on a wide screen the tools take a panel to its right, so the frame is about 740px wide)
    const tri = [[F.x + 450, F.y + 360], [F.x + 550, F.y + 240], [F.x + 650, F.y + 360], [F.x + 452, F.y + 358]];
    ok(tri.every(p => p[0] < F.x + F.w - 20 && p[1] < F.y + F.h - 20), "the triangle is drawn on the board");
    const dense = []; for (let i = 1; i < tri.length; i++) for (let k = 0; k < 12; k++) dense.push([tri[i - 1][0] + (tri[i][0] - tri[i - 1][0]) * k / 12 + (k % 3) * 2, tri[i - 1][1] + (tri[i][1] - tri[i - 1][1]) * k / 12 + (k % 2) * 3]);
    dense.push(tri[3]);
    await stroke(dense, true);
    L = await live();
    const kinds = L.strokes.map(s => s.t);
    ok(kinds.filter(t => t === "hl").length === 1, "the highlighter makes a highlighter stroke");
    const ell = await decode(L.strokes[2].d), trip = await decode(L.strokes[3].d);
    ok(ell.length >= 60, "the Shapes tool draws an ellipse: " + ell.length + " points");
    ok(trip.length === 4, "a wobbly triangle held still at the end becomes a neat triangle: " + trip.length + " points");
    const sl = [[F.x + 120, F.y + 400]]; for (let i = 1; i <= 20; i++) sl.push([F.x + 120 + i * 20, F.y + 400 + (i % 2 ? 4 : -3)]);
    await stroke(sl, true);
    L = await live(); const line = await decode(L.strokes[L.strokes.length - 1].d);
    ok(line.length === 2 && Math.abs(line[0][1] - line[1][1]) < 1, "a shaky line held still becomes straight (and level): " + JSON.stringify(line));

    await page.keyboard.press("Control+z"); await page.waitForTimeout(60);
    ok((await live()).strokes.length === 4, "Ctrl+Z takes the last stroke away");
    await wb("redo"); ok((await live()).strokes.length === 5, "Redo puts it back");

    await wb("tool", "text"); await wb("pen", "red");
    await page.mouse.click(F.x + 150, F.y + 520); await page.waitForTimeout(80);
    ok(await page.locator(".wb-ta").count() === 1, "the Text tool opens a text box where you click");
    await page.keyboard.type("Mitosis\nPMAT"); await page.keyboard.press("Escape"); await page.waitForTimeout(100);
    L = await live();
    const t = L.items.find(i => i.k === "t");
    ok(t && t.s === "Mitosis\nPMAT" && t.c === "red" && t.f === 46, "Escape saves the text, in red, Medium size: " + JSON.stringify(t));
    const ff = await page.evaluate(() => getComputedStyle(document.querySelector(".wb-t")).fontFamily);
    ok(t.ff === "neat" && /Patrick Hand/.test(ff) && await page.evaluate(() => document.fonts.check("40px 'Patrick Hand'")), "typed text is in the Neat style by default (served from vendor/fonts): " + ff);
    await page.mouse.dblclick(F.x + 170, F.y + 525); await page.waitForTimeout(80);
    ok(await page.locator(".wb-ta").inputValue() === "Mitosis\nPMAT", "double-clicking text opens it for editing");
    await page.keyboard.press("End"); await page.keyboard.type("!"); await page.keyboard.press("Escape"); await page.waitForTimeout(80);
    ok((await live()).items[0].s === "Mitosis\nPMAT!", "and the edit is kept");

    await page.keyboard.press("Escape");
    await page.click('.wb-tray .wb-fontpick[data-id="font"]'); await page.waitForSelector('.wb-fontmenu', {timeout: 3000}).catch(() => {}); await page.waitForTimeout(60);
    const fmN = await page.locator('.wb-fontmenu [data-wb="font"]').count(), fmX = await page.locator('.wb-tray .wb-fontpick[data-id="font"][aria-expanded=true]').count();
    ok(fmN === 5 && fmX === 1, `the Text tool's writing style dropdown lists 5 styles (${fmN}, ${fmX})`);
    await page.keyboard.press("Escape"); await page.waitForTimeout(40);
    ok(await page.locator(".wb-fontmenu").count() === 0, "Escape closes it");
    await page.evaluate(() => SBWB.select([SBWB.board().items[0]].map(i => "i" + i.id)));
    await page.click('.wb-tray .wb-fontpick[data-id="font"]'); await page.click('.wb-fontmenu [data-id="marker"]'); await page.waitForTimeout(80);
    ok(/Marker/.test(await page.locator('.wb-tray .wb-fontpick[data-id="font"]').textContent()) && await page.locator(".wb-fontmenu").count() === 0, "picking from the dropdown closes it and shows the choice");
    const ff1 = await page.evaluate(() => [SBWB.board().items[0].ff, getComputedStyle(document.querySelector(".wb-t")).fontFamily]);
    ok(ff1[0] === "marker" && /Permanent Marker/.test(ff1[1]) && await page.evaluate(() => document.fonts.check('40px "Permanent Marker"')), "picking Marker changes the selected text to it (font served from vendor/fonts): " + ff1.join(" / "));
    await page.mouse.click(F.x + 600, F.y + 120); await page.waitForSelector(".wb-ta", {timeout: 3000}).catch(() => {});
    // (typed keys go to whatever has the focus: wait for the new box to have it)
    await page.waitForFunction(() => document.activeElement && document.activeElement.id === "wbTa", null, {timeout: 5000}).catch(() => {}); await page.keyboard.type("Quick"); await page.keyboard.press("Escape"); await page.waitForTimeout(60);
    ok((await live()).items.some(i => i.s === "Quick" && i.ff === "marker"), "new text is written in the chosen style");
    await page.evaluate(() => { const it = SBWB.board().items.find(i => i.s === "Quick"); SBWB.change(set => set("i", it.id, null)); });
    await page.evaluate(() => SBWB.select([SBWB.board().items[0]].map(i => "i" + i.id))); await page.click('.wb-tray .wb-fontpick[data-id="font"]'); await page.click('.wb-fontmenu [data-id="neat"]'); await page.waitForTimeout(60);
    ok((await live()).items[0].ff === "neat", "and Neat puts it back");
    await page.evaluate(() => SBWB.select([SBWB.board().items[0]].map(i => "i" + i.id)));
    const f0 = (await live()).items[0].f;
    await page.click('.wb-tray .wb-fontpick[data-id="size"]'); await page.waitForTimeout(40);
    ok(await page.locator('.wb-fontmenu [data-wb="tsize"]').count() === 4, "the text size dropdown has Small, Medium, Large and Huge");
    await page.click('.wb-fontmenu [data-wb="tsize"][data-id="3"]'); await page.waitForTimeout(80);
    const f1 = (await live()).items[0].f;
    ok(f1 > f0 * 1.8 && /Huge/.test(await page.locator('.wb-tray .wb-fontpick[data-id="size"]').textContent()), "Huge makes the selected text bigger: " + f0 + " to " + f1);
    await page.evaluate(() => SBWB.undo()); await page.click('.wb-tray .wb-fontpick[data-id="size"]'); await page.click('.wb-fontmenu [data-wb="tsize"][data-id="1"]'); await page.evaluate(() => SBWB.undo()); await page.waitForTimeout(40);
    ok(await page.locator('.wb-tray [data-wb="pen-any"] .wb-pro').count() === 0, "the rainbow (any color) marker has no Pro badge: drawing is free");
    await page.click('.wb-tray [data-wb="pen-any"]'); await page.waitForTimeout(250);
    ok(await page.locator(".wb-cpick").count() === 1 && !(await page.evaluate(() => !!document.querySelector(".plan-sheet"))), "and opens the color picker, not the Pro sheet");
    await page.evaluate(() => { const c = document.querySelector(".wb-cpick"); if (c) c.remove(); });
    await page.evaluate(() => document.querySelectorAll("dialog[open]").forEach(d => d.close()));
    await page.keyboard.press("Escape"); await page.waitForTimeout(40);
    await page.evaluate(() => SBWB.select([SBWB.board().items[0]].map(i => "i" + i.id)));

    const tBB = () => page.evaluate(() => { const it = SBWB.board().items[0], b = SBWB.itemBB(it), c = SBWB.cam(), r = document.querySelector(".wb-frame").getBoundingClientRect(); return {x: r.left + (b[0] + b[2]) / 2 * c.z + c.x, y: r.top + (b[1] + b[3]) / 2 * c.z + c.y, ix: it.x, iy: it.y}; });
    ok(await page.locator(".wb-selbar:not([hidden])").count() === 1, "text you've just written stays picked up (its box shows), ready to drag");
    let tb = await tBB();
    await page.mouse.move(tb.x, tb.y); await page.mouse.down(); await page.mouse.move(tb.x + 40, tb.y + 20, {steps: 4}); await page.mouse.move(tb.x + 80, tb.y + 40, {steps: 4}); await page.mouse.up(); await page.waitForTimeout(80);
    let tb2 = await tBB();
    ok(Math.abs(tb2.ix - tb.ix - 80) < 2 && Math.abs(tb2.iy - tb.iy - 40) < 2 && await page.evaluate(() => SBWB.tool()) === "text" && await page.locator(".wb-ta").count() === 0, "with the Text tool, dragging text moves it (no switching tools)");
    await page.keyboard.press("Escape"); await page.waitForTimeout(40);
    tb = await tBB();
    await page.mouse.move(tb.x, tb.y); await page.mouse.down(); await page.mouse.move(tb.x + 60, tb.y, {steps: 5}); await page.mouse.up(); await page.waitForTimeout(80);
    tb2 = await tBB();
    ok(Math.abs(tb2.ix - tb.ix - 60) < 2, "and so does dragging text that isn't picked up yet");
    await page.keyboard.press("Escape"); await page.mouse.click(tb2.x + 60, tb2.y); await page.waitForTimeout(700);
    ok(await page.locator(".wb-ta").count() === 0 && await page.locator(".wb-selbar:not([hidden])").count() === 1 && /Edit Text/.test(await page.locator(".wb-selbar").textContent()), "a first tap on text picks it up and its menu stays open");
    await page.mouse.click(tb2.x + 60, tb2.y); await page.waitForTimeout(120);
    ok(await page.locator(".wb-ta").count() === 1 && await page.locator(".wb-ta").inputValue() === "Mitosis\nPMAT!", "a second tap opens it for editing");
    { const tr = await page.evaluate(() => { const r = document.querySelector(".wb-ta").getBoundingClientRect(); return {x: r.left + 12, y: r.top + 10}; });
      await page.mouse.dblclick(tr.x, tr.y); await page.waitForTimeout(400);
      const sel = await page.evaluate(() => { const t = document.querySelector(".wb-ta"); return t && document.activeElement === t ? t.value.slice(t.selectionStart, t.selectionEnd) : null; });
      ok(sel === "Mitosis", "double-clicking a word in the open text selects it, and it stays selected: " + JSON.stringify(sel)); }
    await page.keyboard.press("Escape"); await page.keyboard.press("Escape"); await page.waitForTimeout(60);
    await wb("tool", "pen");
    const nS0 = (await live()).strokes.length, s1 = (await live()).strokes[0], p1d = await decode(s1.d);
    const [hx, hy] = await toScreen(p1d[5][0], p1d[5][1]);
    await page.mouse.move(hx, hy); await page.mouse.down(); await page.waitForTimeout(650);
    await page.mouse.move(hx + 30, hy + 30, {steps: 4}); await page.mouse.move(hx + 50, hy + 70, {steps: 4}); await page.mouse.up(); await page.waitForTimeout(80);
    const L2 = await live(), m1 = await decode(L2.strokes.find(x => x.id === s1.id).d), z2 = (await page.evaluate(() => SBWB.cam())).z;
    ok(L2.strokes.length === nS0 && Math.abs((m1[0][0] - p1d[0][0]) * z2 - 50) < 2 && Math.abs((m1[0][1] - p1d[0][1]) * z2 - 70) < 2 && await page.evaluate(() => SBWB.tool()) === "pen",
      "with the marker, pressing and holding on a stroke picks it up and moves it (no new stroke drawn)");
    await page.keyboard.press("Escape");
    await page.mouse.move(hx, hy + 160); await page.mouse.down(); await page.mouse.move(hx + 80, hy + 170, {steps: 5}); await page.mouse.up(); await page.waitForTimeout(60);
    ok((await live()).strokes.length === nS0 + 1, "drawing straight away (no hold) still just draws");
    await page.keyboard.press("Control+z");

    await wb("tool", "select");
    const s0 = (await live()).strokes[0], before = await decode(s0.d);
    const [sx, sy] = await toScreen(before[8][0], before[8][1]);
    await page.mouse.click(sx, sy); await page.waitForTimeout(60);
    ok(await page.locator(".wb-selbar:not([hidden])").count() === 1, "clicking a stroke with Select picks it (and shows its menu)");
    await page.mouse.move(sx, sy); await page.mouse.down(); await page.mouse.move(sx + 50, sy + 30, {steps: 5}); await page.mouse.move(sx + 100, sy + 60, {steps: 5}); await page.mouse.up(); await page.waitForTimeout(80);
    const moved = await decode((await live()).strokes.find(s => s.id === s0.id).d);
    ok(Math.abs(moved[0][0] - before[0][0] - 100) < 1.5 && Math.abs(moved[0][1] - before[0][1] - 60) < 1.5, "dragging moves it 100 by 60 at 100% (same stroke id, so sync keeps it one stroke)");
    await page.evaluate(() => document.querySelector('.wb-selbar [data-wb="sel-color"][data-id="green"]').click());
    ok((await live()).strokes.find(s => s.id === s0.id).c === "green", "a colour in the selection menu recolours it");
    await page.keyboard.press("Delete"); await page.waitForTimeout(60);
    ok(!(await live()).strokes.some(s => s.id === s0.id), "Delete removes the selection");
    await page.keyboard.press("Control+z");
    ok((await live()).strokes.some(s => s.id === s0.id), "and Undo brings it back");
    await page.keyboard.press("Control+a"); await page.waitForTimeout(40);
    const cnt = (await live()).strokes.length + (await live()).items.length;
    await page.keyboard.press("Control+d"); await page.waitForTimeout(60);
    L = await live();
    ok(L.strokes.length + L.items.length === cnt * 2, "Ctrl+A then Ctrl+D duplicates everything: " + cnt + " to " + (L.strokes.length + L.items.length));
    await page.keyboard.press("Control+z"); await page.keyboard.press("Escape");

    // the board's edges: what's selected stops there (ink used to be squashed flat onto the edge, and text left where it can't be reached)
    {
      const all0 = await live(), one = all0.strokes.find(s => s.id === s0.id), txt = all0.items.find(i => i.k === "t"), p0 = await decode(one.d), size = await page.evaluate(() => SBWB.size);
      const span = p => [Math.max(...p.map(q => q[0])) - Math.min(...p.map(q => q[0])), Math.max(...p.map(q => q[1])) - Math.min(...p.map(q => q[1]))];
      const cam0 = await page.evaluate(() => SBWB.cam());
      await page.evaluate(() => { const b = document.querySelector('.wb-stage [data-wb="fit"]'); if (b) b.click(); }); await page.waitForTimeout(400);
      await page.evaluate(ids => SBWB.select(ids), ["s" + one.id, "i" + txt.id]); await page.waitForTimeout(60);
      const [gx, gy] = await toScreen(p0[8][0], p0[8][1]), fr = await page.evaluate(() => { const r = document.querySelector(".wb-frame").getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; });
      await page.mouse.move(gx, gy); await page.mouse.down(); await page.mouse.move(gx - 40, gy - 30, {steps: 4}); await page.mouse.move(gx - (fr[2] - fr[0]) * 2, gy - (fr[3] - fr[1]) * 2, {steps: 6}); await page.mouse.up(); await page.waitForTimeout(80);
      const L4 = await live(), p1 = await decode(L4.strokes.find(s => s.id === one.id).d), t1 = L4.items.find(i => i.id === txt.id), a = span(p0), b = span(p1);
      ok(Math.abs(a[0] - b[0]) < 1.5 && Math.abs(a[1] - b[1]) < 1.5 && t1.x >= 0 && t1.y >= 0 && Math.min(...p1.map(q => q[0])) >= 0, "dragged past the board's edge, ink and text stop at the edge, in shape: " + JSON.stringify([a, b, t1.x, t1.y]));
      ok(Math.abs((t1.x - txt.x) - (p1[0][0] - p0[0][0])) < 2 && Math.abs((t1.y - txt.y) - (p1[0][1] - p0[0][1])) < 2, "and stay together");
      await page.keyboard.press("Control+z"); await page.keyboard.press("Escape");
      // a duplicate by the far corner goes up and to the left of it
      await page.evaluate(([w, h]) => { SBWB.set("i", "edge1", {id: "edge1", k: "i", x: w - 210, y: h - 160, w: 200, h: 150, at: 1}); SBWB.select(["iedge1"]); document.querySelector('.wb-selbar [data-wb="sel-copy"]').click(); }, [size.w, size.h]); await page.waitForTimeout(60);
      const dup = (await live()).items.find(i => i.k === "i" && i.id !== "edge1");
      ok(dup && dup.x === size.w - 250 && dup.y === size.h - 200, "Duplicate next to the board's edge keeps the copy on the board: " + JSON.stringify(dup && [dup.x, dup.y]));
      await page.keyboard.press("Control+z"); await page.keyboard.press("Control+z"); await page.keyboard.press("Escape");
      // a highlighter stroke has no marker colors to offer
      const hl = await page.evaluate(() => { const o = SBWB.board().strokes.find(s => s.t === "pen"); SBWB.set("s", "hl1", Object.assign({}, o, {id: "hl1", t: "hl", c: "yellow"})); SBWB.select(["shl1"]); const k = document.querySelectorAll('.wb-selbar [data-wb="sel-color"]').length; SBWB.undo(); return k; });
      ok(hl === 0, "a selected highlighter stroke doesn't show marker colors that would do nothing");
      // with the Select tool: a text size picked while the text is open goes to it
      const fT = (await live()).items.find(i => i.id === txt.id).f;
      const [qx, qy] = await toScreen(txt.x + 10, txt.y + 10);
      await page.mouse.dblclick(qx, qy); await page.waitForTimeout(150);
      const wasOpen = await page.locator(".wb-ta").count();
      await page.click('.wb-tray .wb-fontpick[data-id="size"]'); await page.waitForSelector(".wb-fontmenu"); await page.waitForTimeout(80);
      await page.click('.wb-fontmenu [data-wb="tsize"][data-id="3"]'); await page.waitForTimeout(100);
      ok(wasOpen === 1 && (await live()).items.find(i => i.id === txt.id).f > fT, "Select tool: picking a text size while editing changes that text: " + fT + " to " + (await live()).items.find(i => i.id === txt.id).f);
      await page.keyboard.press("Control+z"); await page.keyboard.press("Escape"); await page.keyboard.press("Escape");
      await page.evaluate(([c]) => { SBWB.zoomTo(c.z); }, [cam0]);
    }

    await wb("tool", "pen"); await wb("pw", 2);
    await stroke([[F.x + 300, F.y + 450], [F.x + 700, F.y + 450]]);
    L = await live(); const longId = L.strokes[L.strokes.length - 1].id, nS = L.strokes.length;
    await wb("tool", "eraser"); await wb("erase", "part"); await wb("ew", 1);
    await stroke([[F.x + 500, F.y + 400], [F.x + 500, F.y + 500]]);
    L = await live();
    const longW = 120, cut = L.strokes.filter(s => s.w === longW && !s.x === false && s.x.some(e => e[1] > 1520));
    ok(!L.strokes.some(s => s.id === longId) && cut.length === 2, "Erase Parts cuts a line through the middle into two strokes");
    const mid = await page.evaluate(([x, y]) => SBWB.toWorld(x, y), [F.x + 500, F.y + 450]);
    const ends = await Promise.all(cut.map(s => decode(s.d)));
    ok(cut.every(s => Array.isArray(s.x) && s.x.some(e => Math.hypot(e[0] - mid[0], e[1] - mid[1]) < 3 && e[3] === 1)) && ends.every(e => e.every(p => Math.abs(p[0] - mid[0]) > 4)), "each piece is cut along the eraser's edge (it keeps the rubbed circle)");
    // (read once the board has painted its next frame)
    const inkAt = ([x, y]) => page.evaluate(async ([x, y]) => { await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); const c = document.querySelector(".wb-ink"), r = c.getBoundingClientRect(), k = c.width / r.width; return c.getContext("2d").getImageData(Math.round((x - r.left) * k), Math.round((y - r.top) * k), 1, 1).data[3]; }, [x, y]);
    const rubbed = await inkAt([F.x + 500, F.y + 450]), beside = await inkAt([F.x + 560, F.y + 450]);
    ok(rubbed === 0 && beside > 200, `nothing shows where it was rubbed, and the line is still there beside it (${rubbed}, ${beside})`);
    await wb("erase", "whole");
    const [ex, ey] = [F.x + 400, F.y + 450], nW = (await live()).strokes.length;
    await stroke([[ex, ey - 30], [ex, ey + 30]]);
    ok((await live()).strokes.length === nW - 1, "Whole Strokes removes the whole piece it touches");
    await page.keyboard.press("Control+z"); await page.keyboard.press("Control+z");
    ok((await live()).strokes.some(s => s.id === longId), "two undos bring the uncut line back");
    await wb("erase", "part"); await wb("eh", 0);
    ok(await page.locator('.wb-tray [data-wb="eh"]').count() === 3, "Erase Parts has Soft, Medium and Hard");
    const nS2 = (await live()).strokes.length;
    await stroke([[F.x + 600, F.y + 400], [F.x + 600, F.y + 500]]);
    const soft = (await live()).strokes.find(s => s.id === longId);
    ok((await live()).strokes.length === nS2 && soft && soft.x && soft.x.every(e => e[3] < 1), "the soft eraser keeps the line whole and fades it where it's rubbed");
    const a0 = await inkAt([F.x + 600, F.y + 450]);
    ok(a0 > 110 && a0 < 215 && await inkAt([F.x + 380, F.y + 450]) > 200, "one soft pass only fades it (most of the ink stays): " + a0);
    await stroke([[F.x + 600, F.y + 400], [F.x + 600, F.y + 500]]);
    const a1 = await inkAt([F.x + 600, F.y + 450]);
    ok(a1 < a0 - 30 && a1 > 20, "a second pass takes more: " + a0 + " then " + a1);
    await page.keyboard.press("Control+z"); await page.keyboard.press("Control+z"); await wb("eh", 1);
    await stroke([[F.x + 600, F.y + 400], [F.x + 600, F.y + 500]]);
    const am = await inkAt([F.x + 600, F.y + 450]);
    ok(am < a0 - 40 && am > 20, "medium takes more than soft, but not all of it: " + am);
    await page.keyboard.press("Control+z"); await wb("eh", 2);
    // On a slow computer the keys come while the click is still being handled: they're the text, not the tools' shortcuts (P, E, S)
    await wb("tool", "text"); await page.mouse.move(F.x + 150, F.y + 330);
    await Promise.all([page.mouse.down(), page.mouse.up(), page.keyboard.type("PQES quick")]); await page.keyboard.press("Escape"); await page.waitForTimeout(60);
    ok((await live()).items.some(i => i.s === "PQES quick") && await page.evaluate(() => SBWB.tool()) === "text", "letters typed straight after the click all land in the new text, and the tool stays Text");
    await page.keyboard.press("Escape"); await page.keyboard.press("Control+z");
    ok(!(await live()).items.some(i => i.s === "PQES quick"), "and one Undo takes that text away");
    await wb("tool", "text"); await page.mouse.click(F.x + 150, F.y + 330); await page.waitForSelector(".wb-ta", {timeout: 3000}).catch(() => {});
    await page.keyboard.type("ABCDEFGH"); await page.keyboard.press("Escape"); await page.keyboard.press("Escape"); await page.waitForTimeout(60);
    const tx = (await live()).items.find(i => i.s === "ABCDEFGH");
    const tm = await page.evaluate(id => { const it = SBWB.board().items.find(i => i.id === id), b = SBWB.itemBB(it), c = SBWB.cam(), r = document.querySelector(".wb-frame").getBoundingClientRect(); return {x: r.left + (b[0] + b[2]) / 2 * c.z + c.x, y: r.top + (b[1] + b[3]) / 2 * c.z + c.y, top: r.top + b[1] * c.z + c.y, bot: r.top + b[3] * c.z + c.y}; }, tx.id);
    await wb("tool", "eraser"); await wb("erase", "part"); await wb("ew", 0);
    await stroke([[tm.x, tm.top - 10], [tm.x, tm.bot + 10]]);
    const parts = (await live()).items.filter(i => i.k === "t" && /^[A-H]+$/.test(i.s)).sort((a, b) => a.x - b.x);
    ok(!(await live()).items.some(i => i.id === tx.id) && parts.length === 2 && (parts[0].s + parts[1].s).length >= 5 && (parts[0].s + parts[1].s).length < 8 && "ABCDEFGH".startsWith(parts[0].s) && "ABCDEFGH".endsWith(parts[1].s) && parts[0].x === tx.x,
      "Erase Parts cuts letters out of typed text, and the rest stays in place: " + parts.map(p => p.s + "@" + p.x).join(", "));
    await page.keyboard.press("Control+z");
    ok((await live()).items.some(i => i.s === "ABCDEFGH"), "Undo puts the whole text back");
    await page.evaluate(id => SBWB.change(set => set("i", id, null)), tx.id);

    await page.mouse.move(F.x + 400, F.y + 300);
    const wBefore = await page.evaluate(([x, y]) => SBWB.toWorld(x, y), [F.x + 400, F.y + 300]);
    await page.keyboard.down("Control"); await page.mouse.wheel(0, 300); await page.keyboard.up("Control"); await page.waitForTimeout(100);
    const zc = (await page.evaluate(() => SBWB.cam())).z, wAfter = await page.evaluate(([x, y]) => SBWB.toWorld(x, y), [F.x + 400, F.y + 300]);
    ok(zc < 1 && Math.abs(wAfter[0] - wBefore[0]) < 3 && Math.abs(wAfter[1] - wBefore[1]) < 3, "Ctrl + scroll zooms out around the pointer: " + zc);
    const strokeW = async () => { await wb("tool", "pen"); await stroke([[F.x + 200, F.y + 560], [F.x + 260, F.y + 560]]); const l = await live(); return l.strokes[l.strokes.length - 1].w; };
    await wb("tool", "pen"); await wb("pw", 1);
    const wz = await strokeW();
    ok(Math.abs(wz - Math.round(70 / zc)) <= 1, "zoomed out, a Medium marker is still Medium on screen (thicker on the board): " + wz);
    await page.keyboard.press("Control+z");

    await flush(); await page.waitForTimeout(200);
    const keep = (await live());
    await page.reload(); await page.waitForTimeout(1500);
    await page.evaluate(() => document.querySelectorAll("dialog[open]").forEach(d => d.close()));
    await page.evaluate(() => { const b = document.querySelector('nav.tabs [data-tab="notes"]'); b && b.click(); });
    await page.waitForSelector(".wb-stage"); await page.waitForTimeout(300);
    L = await live();
    ok(L.strokes.length === keep.strokes.length && L.items.length === 1 && Math.abs((await page.evaluate(() => SBWB.cam())).z - zc) < 0.01, "after a reload the Whiteboard view, the board, its drawing and its zoom are all back");
    await act("wb-quick", "kanban"); await page.waitForTimeout(400);
    ok((await saved()).length === 2 && await page.locator('.wb-boards [data-act="wb-go"]').count() === 2 && await page.locator('.wb-boards [data-act="wb-go"]:last-child.on').count() === 1 && await page.locator('.wb-boards > .nb-tlist + [data-act="wb-opts"]').count() === 1 && (await live()).strokes.length === 0, "a second board starts empty, both show as tabs (the new one last and open), and the ⋯ follows the tab list (f0fc29a: a steady tab order you can drag)");
    await page.click(`.wb-boards [data-act="wb-go"][data-id="${(await saved()).find(x => x.text === "Cell Biology").id}"]`); await page.waitForTimeout(300);
    ok((await live()).strokes.length === keep.strokes.length, "picking the first board in the dropdown opens it again");

    const [dl] = await Promise.all([page.waitForEvent("download"), (async () => { await act("wb-export"); await page.click('dialog[open] [data-wbx="png"]'); })()]);
    const file = await dl.path(), buf = fs.readFileSync(file);
    ok(dl.suggestedFilename() === "Cell Biology.png" && buf.slice(1, 4).toString() === "PNG" && buf.length > 5000, "Export > Save as Picture downloads a PNG of the board: " + buf.length + " bytes");
    await act("wb-all"); await page.waitForSelector("dialog[open] .wb-card img");
    ok(await page.locator("dialog[open] .wb-card[data-wbopen]").count() === 2, "All Boards shows both boards with pictures of them");
    await page.keyboard.press("Escape");

    await act("wb-opts"); await page.click('dialog[open] [data-wbo="del"]'); await page.click("dialog[open] [data-submit]"); await page.waitForTimeout(400);
    await page.waitForTimeout(300); await act("trash-open"); await page.waitForSelector("dialog[open]"); await page.waitForTimeout(400);
    ok((await saved()).length === 1 && (await page.locator("dialog[open]").textContent()).includes("Whiteboard: Cell Biology"), "Delete Board sends it to Recently Deleted as “Whiteboard: Cell Biology”");
    await page.keyboard.press("Escape"); await page.waitForTimeout(150);
    await act("wb-opts"); await page.click('dialog[open] [data-wbo="del"]'); await page.click("dialog[open] [data-submit]"); await page.waitForTimeout(500);
    ok((await saved()).length === 0 && await page.locator(".wb-empty").count() === 1 && /Start a Whiteboard/.test(await page.locator(".wb-empty").textContent()), "with every board deleted, the Start a Whiteboard screen comes back");
    await page.click('.nv-tabs [data-id="board"]'); await page.waitForTimeout(200); await page.click('.nv-tabs [data-id="wb"]'); await page.waitForTimeout(300);
    ok(!(await page.locator("dialog[open]").count()) && await page.locator(".wb-empty .wb-blank-go").count() === 1, "and opening Whiteboard again shows the start screen, no sheet pops up");
    ok(!errs.length, "no page errors: " + errs.join(" | "));
    await ctx.close();
    console.log(`whiteboard.e2e: ${n} checks passed`);
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
