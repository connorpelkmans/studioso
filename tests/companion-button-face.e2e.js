// node tests/companion-button-face.e2e.js
// The companion's face in an AI button (Photo to Note) always fills its place. A Pro companion is drawn from a stand-in picture until
// its theme's pack comes: the picture's empty margins were counted as part of the drawing, so the face was about half its size, and it
// stayed that way after the pack came. Watched every frame here, with a slow pack: never small, and the real drawing once it's here.
// Also: a note keeps its exact colour while it's dragged (it went slightly see-through), and a carried companion is drawn sharp:
// its lean and size are inside its SVG, and it slides on whole pixels without its place (left/top) changing.
const path = require("path"), fs = require("fs"), http = require("http"), assert = require("assert");
const {chromium, executablePath} = require("./pw");
const csp = require("../scripts/csp"), ENT = require("./ent-token-fixture"), PS = require("./pack-server");
const root = path.join(__dirname, "..");
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, "http://x").pathname); if (p === "/") p = "/index.html";
  const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end("no"); return; }
  res.writeHead(200, {"content-type": {".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".webp": "image/webp"}[path.extname(f)] || "application/octet-stream"});
  if (p === "/index.html" || p === "/bundle/app.js") { res.end((p === "/index.html" ? csp.apply : ENT.patchApp)(fs.readFileSync(f, "utf8").replace("const PRO_ENFORCED = true;", "const PRO_ENFORCED = false;"))); return; }
  fs.createReadStream(f).pipe(res);
});
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
(async () => {
  await new Promise(r => server.listen(0, r));
  const browser = await chromium.launch({executablePath}), errs = [];
  try {
    const ctx = await browser.newContext({serviceWorkers: "block", viewport: {width: 1300, height: 900}});
    let open; const gate = new Promise(r => { open = r; });
    await PS.route(ctx, async () => { await gate; return {kind: "session", ttl: 3600}; });
    const page = await ctx.newPage(); page.on("pageerror", e => errs.push(e.message));
    await page.addInitScript(() => {
      window.__SB_TEST = true; localStorage.setItem("studioso:sb", '"local"'); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studioso:welcomed", "1"); localStorage.setItem("studyboard:tour", "1");
      if (!localStorage.getItem("coursework:v2")) localStorage.setItem("coursework:v2", JSON.stringify({v: 2, courses: [], tasks: [], decks: [], files: [], events: [], settings: {style: {skin: "arctic", skinAt: 1}, comp: {pick: {arctic: 1}, on: true}}, updated: 1, notes: [{id: "n0", text: "Office hours moved", color: "yellow", x: 60, y: 60, z: 1}]}));
    });
    await page.goto("http://localhost:" + server.address().port + "/"); await page.waitForFunction(() => window.SBCOMP && SBCOMP.el() && window.__sbComp, null, {timeout: 20000}); await page.waitForTimeout(1000);
    await page.evaluate(() => document.querySelectorAll("dialog[open]").forEach(d => d.close()));
    await page.click('nav.tabs [data-tab="notes"]'); await page.waitForTimeout(600);
    // how much of its place the drawing fills (its longer side), every frame
    const art = "arctic-seal", ALPHA = {w: 114 / 208 * 156};   // the seal's drawn width in its stand-in picture (stills/comp/arctic-seal.webp)
    await page.evaluate(([art, ALPHA]) => {
      window.__seen = [];
      const look = () => {
        const s = document.querySelector(".nb-photo .cp-ai-face > svg.cp-svg");
        if (s && SBCOMP.current() === art) {
          const v = s.viewBox.baseVal, still = s.querySelector("image"), b = s.querySelector(".cp-rig").getBBox();
          const here = !!still || __sbComp.stub(art) === false;
          if (here) window.__seen.push({still: !!still, fill: (still ? ALPHA.w : Math.max(b.width, b.height)) / v.width});
        }
        requestAnimationFrame(look);
      };
      requestAnimationFrame(look);
      // the theme from last time is held on screen while its pack loads (20-packs.js usable), its companion from its stand-in picture
      const u = SBPACKS.usable; SBPACKS.usable = id => u(id) || id === "arctic";
      SBCOMP.setSkin("arctic"); SBCOMP.refresh();
    }, [art, ALPHA]);
    await page.waitForTimeout(1500);
    const st = await page.evaluate(art => ({cur: SBCOMP.current(), stub: __sbComp.stub(art), last: window.__seen.slice(-1)[0], min: Math.min(...window.__seen.map(x => x.fill))}), art);
    ok(st.cur === art && st.stub, "the seal is out, its theme's pack still on the way");
    ok(st.last && st.last.still && st.last.fill > 0.85, "its stand-in picture fills the button's icon: " + JSON.stringify(st.last));
    open(); await page.waitForFunction(art => !__sbComp.stub(art), art, {timeout: 15000}); await page.waitForTimeout(1500);
    const full = await page.evaluate(() => ({last: window.__seen.slice(-1)[0], min: Math.min(...window.__seen.map(x => x.fill)), n: window.__seen.length}));
    ok(!full.last.still && full.last.fill > 0.85, "the pack came: the icon is the real drawing, full size: " + JSON.stringify(full.last));
    ok(full.min > 0.85, `it was never small on the way (smallest ${full.min.toFixed(2)} over ${full.n} frames)`);

    // a note's colour while it's dragged
    const nb = await (await page.$(".note[data-note]")).boundingBox();
    await page.mouse.move(nb.x + nb.width / 2, nb.y + nb.height - 20); await page.mouse.down(); await page.mouse.move(nb.x + nb.width / 2 + 60, nb.y + nb.height + 20, {steps: 8}); await page.waitForTimeout(400);
    const nd = await page.evaluate(() => { const e = document.querySelector(".note.dragging"); return e && getComputedStyle(e).opacity; });
    await page.mouse.up(); ok(nd === "1", "a dragged note isn't see-through, so its colour stays the same (opacity " + nd + ")");

    // the companion while it's carried
    await page.waitForTimeout(800);
    const h = await (await page.$(".cp-front .cp-hit")).boundingBox(), at = () => page.evaluate(() => SBCOMP.el().style.left + "," + SBCOMP.el().style.top);
    await page.mouse.move(h.x + h.width / 2, h.y + h.height / 2); await page.mouse.down(); await page.mouse.move(h.x + h.width / 2 - 14, h.y + h.height / 2 - 14); await page.waitForTimeout(100);
    const a0 = await at(); await page.mouse.move(700, 400, {steps: 12}); await page.waitForTimeout(300);
    const c = await page.evaluate(() => { const b = SBCOMP.el(), s = getComputedStyle(b), r = getComputedStyle(b.querySelector(".cp-breathe>.cp-svg>.cp-rig")), q = b.getBoundingClientRect(); return {drag: b.classList.contains("cp-drag"), box: [s.scale, s.rotate, s.transform].join(), rig: [r.scale, r.rotate], x: q.x, y: q.y}; });
    ok(c.drag && c.box === "none,none,none" && c.rig[0] === "1.06" && c.rig[1] !== "none", "carried, its lean and size are drawn inside its SVG, not on a picture of it: " + JSON.stringify(c));
    ok(Math.abs(c.x - Math.round(c.x)) < 0.02 && Math.abs(c.y - Math.round(c.y)) < 0.02, `and it sits on whole pixels (${c.x}, ${c.y})`);
    ok(await at() === a0, "and it slides without laying the page out again (left/top unchanged)");
    await page.mouse.up(); await page.waitForTimeout(1500);
    const e = await page.evaluate(() => { const b = SBCOMP.el(); return {t: b.style.translate, r: b.querySelector(".cp-rig").style.rotate, d: b.classList.contains("cp-drag")}; });
    ok(!e.t && !e.r && !e.d, "let go, it stands straight again " + JSON.stringify(e));
    ok(!errs.length, "no page errors " + errs.join(" | "));
    console.log(`companion-button-face.e2e: ${n} checks passed`);
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
