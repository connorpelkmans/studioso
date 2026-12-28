// Browser test: leaving the Companion page, the companion sets off for its spot at once (not half a second later)
// Run: node tests/companion-leave-tab.e2e.js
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
(async () => {
  await new Promise(r => server.listen(0, r));
  const browser = await chromium.launch({executablePath});
  try {
    for (const vp of [{name: "desktop", width: 1300, height: 900}, {name: "phone", width: 390, height: 844, mobile: true}]) {
      const ctx = await browser.newContext({viewport: {width: vp.width, height: vp.height}, isMobile: !!vp.mobile, hasTouch: !!vp.mobile});
      await ctx.addInitScript(() => { try { localStorage.setItem("studioso:sb", '"local"'); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studyboard:tour", "1"); localStorage.setItem("coursework:v2", JSON.stringify({v: 2, courses: [], tasks: [], decks: [], notes: [], files: [], events: [], settings: {}, updated: 1})); } catch (e) {} });
      const page = await ctx.newPage(), errs = []; page.on("pageerror", e => errs.push(e.message));
      await page.goto("http://localhost:" + server.address().port + "/"); await page.waitForFunction(() => window.SBCOMP); await page.waitForTimeout(1800);
      await page.click('nav.tabs [data-tab="companion"]', {force: true}); await page.waitForTimeout(2500);   // (on a phone the docked companion stands on this button: a tap there opens the tab)
      ok(await page.evaluate(() => (document.querySelector("[data-spot]") || {dataset: {}}).dataset.spot === "slot"), `${vp.name}: on the Companion page it sits in its ring`);
      // watch where it's drawn, frame by frame, from the click away
      await page.evaluate(() => { window.__s = []; const t0 = performance.now(), box = document.querySelector("[data-spot]"); const tick = () => { const r = box.getBoundingClientRect(); window.__s.push([performance.now() - t0, Math.round(r.left), Math.round(r.top), Math.round(r.width)]); if (performance.now() - t0 < 2500) requestAnimationFrame(tick); }; requestAnimationFrame(tick); });
      await page.click('nav.tabs [data-tab="board"]');
      await page.waitForTimeout(2800);
      const s = await page.evaluate(() => window.__s), a = s[0], moved = s.find(x => x[1] !== a[1] || x[2] !== a[2] || x[3] !== a[3]);
      ok(moved && moved[0] < 250, `${vp.name}: it sets off within a moment of clicking away (${moved ? Math.round(moved[0]) : "never"} ms)`);
      ok(await page.evaluate(() => (document.querySelector("[data-spot]") || {dataset: {}}).dataset.spot !== "slot"), `${vp.name}: and ends up in its spot off the Companion page`);
      // on its way nothing of it is drawn again: its breathing holds still, and its bubble slides along instead of being placed again on every frame
      const trip = await page.evaluate(async () => {
        const wait = ms => new Promise(r => setTimeout(r, ms)), el = SBCOMP.el(), rg = SBCOMP.range(), far = parseFloat(el.dataset.x) > (rg.L + rg.R) / 2 ? rg.L : rg.R, rig = () => getComputedStyle(el.querySelector(".cp-breathe>.cp-svg>.cp-rig")).animationPlayState;
        SBCOMP.say("Off we go!"); await wait(700);
        const b = document.querySelector(".cp-front .cp-bubble"), c = e => { const r = e.getBoundingClientRect(); return r.left + r.width / 2; }, x0 = c(b), shown = b.classList.contains("on"); let sets = 0;
        SBCOMP.trip(far, rg.B, "glide"); const mo = new MutationObserver(l => { sets += l.length; }); mo.observe(b, {attributes: true, attributeFilter: ["style"]});
        await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); const start = Math.abs(c(b) - x0), mid = rig(), fly = el.classList.contains("cp-fly");
        await wait(300); const during = sets; while (el.dataset.travel) await wait(50); await wait(200); mo.disconnect();
        const bw = b.getBoundingClientRect(), r = el.getBoundingClientRect(); return {shown, start, mid, fly, during, after: rig(), left: el.classList.contains("cp-fly"), gone: !b.classList.contains("on"), near: bw.left < r.right + 6 && bw.right > r.left - 6}; });
      ok(trip.fly && trip.mid === "paused" && !trip.left && trip.after === "running", `${vp.name}: on its way its breathing holds still, and goes on once it's there (${JSON.stringify(trip)})`);
      ok(trip.shown && trip.start < 60 && trip.during < 20 && (trip.gone || trip.near), `${vp.name}: its bubble starts where it was, goes along without being placed again on every frame, and ends beside it`);
      ok(!errs.length, `${vp.name}: no page errors ${errs.join(" | ")}`);
      await ctx.close();
    }
    console.log(`companion-leave-tab.e2e: ${n} checks passed`);
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
