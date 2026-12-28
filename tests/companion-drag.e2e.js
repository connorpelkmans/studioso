// Browser test: the companion can be dragged and dropped. It follows the pointer, plops down where it's let go, stays there
// on other pages, and is never carried over the side menu
// Run: node tests/companion-drag.e2e.js
const http = require("http"), fs = require("fs"), path = require("path"), assert = require("assert");
const {chromium, executablePath} = require("./pw");
const root = path.join(__dirname, "..");
const MIME = {".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".json": "application/json", ".woff2": "font/woff2"};
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, "http://x").pathname); if (p === "/") p = "/index.html";
  const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end("no"); return; }
  res.writeHead(200, {"content-type": MIME[path.extname(f)] || "application/octet-stream"}); fs.createReadStream(f).pipe(res);
});
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
const seed = () => { localStorage.setItem("studioso:sb", '"local"'); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studyboard:tour", "1"); localStorage.setItem("coursework:v2", JSON.stringify({v: 2, courses: [], tasks: [], decks: [], notes: [], files: [], events: [], settings: {}, updated: 1})); };
(async () => {
  await new Promise(r => server.listen(0, r)); const url = "http://localhost:" + server.address().port + "/";
  const browser = await chromium.launch({executablePath});
  try {
    const ctx = await browser.newContext({viewport: {width: 1300, height: 900}});
    await ctx.addInitScript(seed);
    const page = await ctx.newPage(); const errs = []; page.on("pageerror", e => errs.push(e.message));
    await page.goto(url); await page.waitForFunction(() => window.SBCOMP); await page.waitForTimeout(4500);
    const hitBox = async () => (await page.$(".cp-front .cp-hit")).boundingBox();
    const boxR = () => page.evaluate(() => SBCOMP.el().getBoundingClientRect().toJSON());
    const drag = async (tx, ty, steps) => {
      const h = await hitBox(), sx = h.x + h.width / 2, sy = h.y + h.height / 2;
      await page.mouse.move(sx, sy); await page.mouse.down();
      await page.mouse.move(sx + 6, sy + 6); await page.mouse.move(tx, ty, {steps: steps || 12}); await page.waitForTimeout(250);
      return {sx, sy};
    };
    // 1. carried: it follows the pointer, lifted
    const r0 = await boxR();
    const g0 = await drag(700, 300), offX = r0.x + r0.width / 2 - g0.sx, offY = r0.y + r0.height / 2 - g0.sy;
    const mid = await page.evaluate(() => ({drag: SBCOMP.el().classList.contains("cp-drag"), grab: document.documentElement.classList.contains("cp-grabbing"), r: SBCOMP.el().getBoundingClientRect().toJSON()}));
    ok(mid.drag && mid.grab, "while carried it is lifted and the cursor is a closed hand");
    ok(Math.abs(mid.r.x + mid.r.width / 2 - (700 + offX)) < 40 && Math.abs(mid.r.y + mid.r.height / 2 - (300 + offY)) < 60, `it follows the pointer (from ${Math.round(r0.x)},${Math.round(r0.y)} to ${Math.round(mid.r.x)},${Math.round(mid.r.y)})`);
    // 2. let go: it falls all the way down to its usual floor (level with where it stood before), where it was let go across
    const floor0 = r0.y;
    await page.mouse.up(); await page.waitForTimeout(80);
    ok(await page.evaluate(() => SBCOMP.el().classList.contains("cp-plop") || !!SBCOMP.el().getAnimations().length), "it falls and plops down when let go");
    await page.waitForTimeout(1400);
    const dropped = await page.evaluate(() => ({spot: SBCOMP.el().dataset.spot, x: +SBCOMP.el().dataset.x, y: +SBCOMP.el().dataset.y, r: SBCOMP.el().getBoundingClientRect().toJSON(), drag: SBCOMP.el().classList.contains("cp-drag"), bubble: !!document.querySelector(".cp-bubble.on")}));
    ok(!dropped.drag && Math.abs(dropped.r.y - floor0) < 3, `it lands on the floor, not in mid-air (top ${Math.round(dropped.r.y)}, floor ${Math.round(floor0)})`);
    ok(Math.abs(dropped.r.x + dropped.r.width / 2 - (700 + offX)) < 40, "... right under where it was let go");
    ok(!dropped.bubble, "a drag isn't a tap: no speech bubble");
    // 3. it stays where it landed on this page, even with something there now; a new page moves it only if it would cover something
    const block = r => page.evaluate(r => { let d = document.getElementById("blocker"); if (!d) { d = document.createElement("div"); d.id = "blocker"; document.getElementById("view").appendChild(d); } d.className = "card"; d.style.cssText = `position:fixed;left:${r.x - 60}px;top:${r.y - 20}px;width:${r.width + 120}px;height:${r.height + 40}px;background:#eee;z-index:1`; d.textContent = "Lots of words in a card right where the companion stood ".repeat(4); }, r);
    await block(dropped.r);
    await page.evaluate(() => SBCOMP.place(false)); await page.waitForTimeout(1500);
    const kept = await page.evaluate(() => ({x: +SBCOMP.el().dataset.x, y: +SBCOMP.el().dataset.y}));
    ok(kept.x === dropped.x && kept.y === dropped.y, "on the same page it stays where it was dropped, without hopping back");
    await page.evaluate(r => { const b = document.querySelector('nav.tabs [data-tab="notes"]'); if (b) b.click();
      const d = document.createElement("div"); d.id = "blocker"; d.className = "card"; d.style.cssText = `position:fixed;left:${r.x - 60}px;top:${r.y - 20}px;width:${r.width + 120}px;height:${r.height + 40}px;background:#eee;z-index:1`; d.textContent = "Lots of words in a card right where the companion stood ".repeat(4); document.getElementById("view").appendChild(d); }, dropped.r);
    await page.waitForTimeout(2200);
    const moved = await page.evaluate(() => ({x: +SBCOMP.el().dataset.x, y: +SBCOMP.el().dataset.y}));
    ok(Math.hypot(moved.x - dropped.x, moved.y - dropped.y) > 20, `on a new page, content where it stood moves it out of the way, as before (${dropped.x},${dropped.y} -> ${moved.x},${moved.y})`);
    await page.evaluate(() => { const d = document.getElementById("blocker"); if (d) d.remove(); });
    await page.evaluate(() => { const b = document.querySelector('nav.tabs [data-tab="board"]'); if (b) b.click(); }); await page.waitForTimeout(1500);
    // 3b. thrown: let go while moving fast, it flies on, lands on the floor further along, and stays on screen
    { const h = await hitBox(), sx = h.x + h.width / 2, sy = h.y + h.height / 2;
      await page.mouse.move(sx, sy); await page.mouse.down(); await page.mouse.move(sx - 8, sy - 8);
      await page.mouse.move(500, 300, {steps: 10}); await page.waitForTimeout(60);
      await page.evaluate(() => { window.__up = 0; window.__fr = []; const el = SBCOMP.el(); const st = () => { const r = el.querySelector(".cp-rig").getBoundingClientRect(); window.__fr.push([r.left + r.width / 2, r.top + r.height / 2, window.__up]); if (window.__fr.length < 90) requestAnimationFrame(st); }; requestAnimationFrame(st); });
      for (let k = 1; k <= 4; k++) { await page.mouse.move(500 + k * 45, 300 - k * 10); await page.waitForTimeout(16); }
      await page.evaluate(() => { window.__up = 1; }); await page.mouse.up();
      const flying = await page.evaluate(() => !!SBCOMP.el().getAnimations().length);
      // in the air it's only moved, never drawn again: its breathing holds still, and nothing the graphics card can't move is animated
      const air = await page.evaluate(() => { const b = SBCOMP.el(), a = b.getAnimations().find(x => x.effect.getKeyframes().length > 20), rig = b.querySelector(".cp-breathe>.cp-svg>.cp-rig");
        return {breath: getComputedStyle(rig).animationPlayState, will: getComputedStyle(b).willChange, props: a ? Object.keys(a.effect.getKeyframes()[1]).filter(k => !/offset|easing|composite/i.test(k)).join() : "none"}; });
      ok(air.breath === "paused" && air.will === "transform" && air.props === "transform", "flying, its picture is only moved, not drawn again each frame: " + JSON.stringify(air));
      const S = await page.evaluate(() => SBCOMP.safe()), nav2 = await page.evaluate(() => document.querySelector("nav.tabs").getBoundingClientRect().right);
      let out = 0; for (let t = 0; t < 40; t++) { const v = await page.evaluate(() => SBCOMP.bounds().visual); if (v && (v.left < nav2 - 12 || v.right > S.r + 12 || v.top < S.t - 12 || v.bottom > S.b + 12)) out++; await page.waitForTimeout(40); }
      await page.waitForTimeout(1500);
      const th = await page.evaluate(() => ({x: +SBCOMP.el().dataset.x, r: SBCOMP.el().getBoundingClientRect().toJSON()}));
      ok(flying, "a fast let-go throws it");
      { const fr = await page.evaluate(() => window.__fr), i = fr.findIndex(f => f[2]), first = i > 0 ? Math.hypot(fr[i][0] - fr[i - 1][0], fr[i][1] - fr[i - 1][1]) : -1;
        ok(first >= 0 && first < 20, `it doesn't jump the moment it's let go (moved ${first.toFixed(1)}px in that frame)`); }
      ok(await page.evaluate(() => !SBCOMP.el().classList.contains("cp-fly") && getComputedStyle(SBCOMP.el().querySelector(".cp-breathe>.cp-svg>.cp-rig")).animationPlayState === "running"), "landed, it breathes again");
      ok(th.r.x + th.r.width / 2 > 720, `it carries on the way it was thrown (lands at ${Math.round(th.r.x + th.r.width / 2)}, let go at ~680)`);
      ok(Math.abs(th.r.y - floor0) < 3, "and comes down on the floor");
      ok(!out, `it stays on screen and off the side menu the whole way (${out} frames out)`);
      // thrown hard at the side menu: it bounces off and stays clear of it
      const h2 = await hitBox(), x2 = h2.x + h2.width / 2, y2 = h2.y + h2.height / 2;
      await page.mouse.move(x2, y2); await page.mouse.down(); await page.mouse.move(x2 - 8, y2);
      for (let k = 1; k <= 6; k++) { await page.mouse.move(x2 - 8 - k * 90, y2 - k * 20); await page.waitForTimeout(16); }
      await page.mouse.up();
      let over = 0; for (let t = 0; t < 40; t++) { const v = await page.evaluate(() => SBCOMP.el().querySelector(".cp-rig").getBoundingClientRect().toJSON()); if (v && v.left < nav2 - 4) over++; await page.waitForTimeout(40); }
      await page.waitForTimeout(1500);
      const v3 = await page.evaluate(() => SBCOMP.bounds().visual);
      ok(!over && v3.left >= nav2 - 12, `thrown at the side menu it bounces off it (${over} frames over it, ends at ${Math.round(v3.left)})`); }
    // 3c. picked up while on its way somewhere: it's lifted from where it's drawn, not where it's headed
    { await page.evaluate(() => SBCOMP.trip(1100, 760, "walk")); await page.waitForTimeout(450);
      const drawn = await boxR(); await page.mouse.move(drawn.x + drawn.width / 2, drawn.y + drawn.height * 0.6); await page.mouse.down();
      await page.mouse.move(drawn.x + drawn.width / 2 + 12, drawn.y + drawn.height * 0.6 - 12, {steps: 3}); await page.waitForTimeout(120);
      const got = await boxR(); await page.mouse.up(); await page.waitForTimeout(1500);
      ok(Math.abs(got.x - drawn.x) < 80 && Math.abs(got.y - drawn.y) < 60 && Math.abs(got.x - 1100) > 200, `caught mid-move, it doesn't jump (drawn at ${Math.round(drawn.x)}, held at ${Math.round(got.x)})`); }
    // 4. never over the side menu
    const nav = await page.evaluate(() => document.querySelector("nav.tabs").getBoundingClientRect().toJSON());
    await drag(Math.max(5, nav.left + 20), 400, 20);
    const art = await page.evaluate(() => SBCOMP.el().querySelector(".cp-rig").getBoundingClientRect().toJSON());
    ok(art.left >= nav.right - 4, `carried toward the side menu it stops at its edge (art ${Math.round(art.left)}, menu ends ${Math.round(nav.right)})`);
    await page.mouse.up(); await page.waitForTimeout(900);
    const art2 = await page.evaluate(() => SBCOMP.el().querySelector(".cp-rig").getBoundingClientRect().toJSON());
    ok(art2.left >= nav.right - 1, "and it lands beside the menu, not on it");
    // 4b. dropped by hand with a button under it: the companion is still the one tapped and picked up
    await drag(760, 400); await page.mouse.up(); await page.waitForTimeout(1600);
    const spot = await page.evaluate(() => SBCOMP.el().getBoundingClientRect().toJSON());
    await page.evaluate(r => { const b = document.createElement("button"); b.id = "under"; b.className = "btn"; b.textContent = "Behind"; b.style.cssText = `position:fixed;left:${r.x + r.width * 0.2}px;top:${r.y + r.height * 0.3}px;width:${r.width * 0.6}px;height:${r.height * 0.5}px;z-index:2`; b.onclick = () => { window.__under = (window.__under || 0) + 1; }; document.getElementById("view").appendChild(b); }, spot);
    await page.waitForTimeout(2600);
    const hit2 = await page.evaluate(() => { const h = SBCOMP.el().querySelector(".cp-hit"); return {off: h.classList.contains("cp-hit-off"), r: h.getBoundingClientRect().toJSON()}; });
    ok(!hit2.off && hit2.r.width > spot.width * 0.6, "where it was dropped, a button under it doesn't take away its tap area");
    await page.mouse.click(spot.x + spot.width / 2, spot.y + spot.height * 0.55); await page.waitForTimeout(600);
    ok(!(await page.evaluate(() => window.__under)) && await page.evaluate(() => !!document.querySelector(".cp-bubble.on")), "a tap on it says hi; the button behind isn't pressed");
    await page.evaluate(() => { const b = document.querySelector(".cp-bubble.on"); if (b) b.classList.remove("on"); });
    const before4 = await boxR(); await drag(500, 300); const mid4 = await boxR(); await page.mouse.up(); await page.waitForTimeout(1600);
    ok(Math.abs(mid4.x - before4.x) > 100 && !(await page.evaluate(() => window.__under)), "and it can be picked up again from in front of the button");
    await page.evaluate(() => document.getElementById("under").remove());
    // 5. a tap still says hi
    await page.waitForTimeout(400);
    const h = await hitBox(); await page.mouse.click(h.x + h.width / 2, h.y + h.height / 2);
    await page.waitForTimeout(600);
    ok(await page.evaluate(() => !!document.querySelector(".cp-bubble.on")), "a tap (no drag) still says hi");
    ok(!errs.length, "no page errors " + errs.join(" | "));
    await ctx.close();
    // 6. a wide window, where its own spot is in the gap between the side menu and the page: it can be carried all the way there
    { const ctx2 = await browser.newContext({viewport: {width: 1900, height: 950}}); await ctx2.addInitScript(seed);
      const p2 = await ctx2.newPage(); const errs2 = []; p2.on("pageerror", e => errs2.push(e.message));
      await p2.goto(url); await p2.waitForFunction(() => window.SBCOMP); await p2.waitForTimeout(4500);
      const want = await p2.evaluate(() => { const nav = document.querySelector("nav.tabs").getBoundingClientRect(), v = document.getElementById("view").getBoundingClientRect(), b = SBCOMP.bounds(), px = +SBCOMP.el().dataset.px, e = b.ext || {l: .04, r: .96}; return {gap: v.left - nav.right, x: Math.round((nav.right + v.left) / 2 - px * (e.l + e.r) / 2), artW: px * (e.r - e.l)}; });
      ok(want.gap >= want.artW + 8, `the gap beside the menu holds it at this width (${Math.round(want.gap)}px)`);
      const h = await (await p2.$(".cp-front .cp-hit")).boundingBox();
      await p2.mouse.move(h.x + h.width / 2, h.y + h.height / 2); await p2.mouse.down(); await p2.mouse.move(h.x + h.width / 2 - 8, h.y + h.height / 2);
      await p2.mouse.move(5, 500, {steps: 25}); await p2.waitForTimeout(250); await p2.mouse.up(); await p2.waitForTimeout(1800);
      const got = await p2.evaluate(() => +SBCOMP.el().dataset.x);
      ok(Math.abs(got - want.x) <= 1, `carried left, it stops at its own spot in the gap (x ${got}, its spot ${want.x})`);
      ok(!errs2.length, "no page errors (wide) " + errs2.join(" | "));
      await ctx2.close(); }
  } finally { await browser.close(); server.close(); }
  console.log(`\n${n} checks passed`);
})().catch(e => { console.error(e); process.exit(1); });
