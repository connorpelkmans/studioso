// Browser checks for Animations (reduced motion / low power), text size
const path = require("path"), assert = require("assert"), http = require("http"), fs = require("fs");
const {chromium, executablePath} = require("./pw");
// Ocean's scene comes as a server pack (THEME-PACKS.md): the page is served over http with the tests' signing key in the app, and
// the pack from the test pack server, as in scene-keyboard.e2e.js (from a file:// page with no pack the scene never showed, and the
// frame counts below were the companion's)
const PS = require("./pack-server"), ENT = require("./ent-token-fixture");
const root = path.join(__dirname, ".."), INDEX = path.resolve(process.argv[2] || path.join(root, "index.html"));
const MIME = {".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".woff2": "font/woff2", ".svg": "image/svg+xml", ".png": "image/png"};
const server = http.createServer((req, res) => { let p = decodeURIComponent(new URL(req.url, "http://x").pathname); const f = p === "/" ? INDEX : path.join(root, p);
  if (!f.startsWith(root) && f !== INDEX || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end("no"); return; }
  res.writeHead(200, {"content-type": MIME[path.extname(f)] || "application/octet-stream"});
  if (f === path.join(root, "bundle", "app.js")) { res.end(ENT.patchApp(fs.readFileSync(f, "utf8"))); return; }
  fs.createReadStream(f).pipe(res); });
let F = "";
let n = 0; const ok = (c, m) => { assert(c, m); n++; console.log("ok -", m); };
const seed = skin => ({courses: [{id: "c1", name: "Biology 101", code: "BIO 101", color: "#2C55D6"}], tasks: [
  {id: "t1", title: "Lab report", courseId: "c1", due: "2026-11-01", time: "23:59", status: "todo", type: "Assignment", created: 1},
  {id: "t2", title: "Essay draft", courseId: "c1", due: "2026-11-02", time: "23:59", status: "todo", type: "Assignment", created: 1}], settings: {capacity: 15, style: {skin},
  collPreview: {used: [skin], active: {id: skin, until: Date.now() + 5 * 60000, prev: {}}}}, updated: 1});
async function mk(b, opts, skin, init) {
  const ctx = await b.newContext(Object.assign({viewport: {width: 1280, height: 800}, serviceWorkers: "block"}, opts));
  // a free account with a 5-minute preview of the scene running (settings.collPreview): the server hands the pack out as a preview
  await PS.route(ctx, c => c.preview ? {kind: "preview", ttl: 300, left: 2} : {status: 403, why: "pro"});
  await ctx.addInitScript(([s, i]) => { window.__SB_TEST = true; try { localStorage.setItem("coursework:v2", JSON.stringify(s)); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studyboard:tour", "done"); localStorage.setItem("studioso:welcomed", "1"); localStorage.setItem("studioso:sb", JSON.stringify("local")); } catch (e) {}
    // Count the scene loop's own frames (its tick), wherever it runs. Scenes draw in a worker (20-scenes.js, WK) when the browser has
    // OffscreenCanvas, else on the page; counting every requestAnimationFrame on the page measured the companion's motion watch instead
    window.__raf = 0; const o = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = cb => o(t => { if (cb && cb.name === "tick") window.__raf++; cb(t); });
    const B = window.Blob, Wk = window.Worker, wks = [];
    const TAP = "{const r=self.requestAnimationFrame.bind(self);let n=0;self.requestAnimationFrame=cb=>r(t=>{if(cb&&cb.name===\"tick\")n++;cb(t);});self.addEventListener(\"message\",e=>{if(e.data&&e.data.t===\"__frames\")postMessage({t:\"__frames\",id:e.data.id,n});});}\n";
    if (B) { window.Blob = function (parts, o2) { if (Array.isArray(parts) && typeof parts[0] === "string" && parts[0].startsWith("self.SBPACK_REG")) parts = [TAP].concat(parts); return new B(parts, o2); }; window.Blob.prototype = B.prototype; }
    if (Wk) { window.Worker = function (u, o2) { const w = new Wk(u, o2); const me = {w, n: 0}; wks.push(me); w.addEventListener("message", e => { if (e.data && e.data.t === "__frames") { me.n = e.data.n; const f = me.wait && me.wait[e.data.id]; if (f) f(); } }); return w; }; window.Worker.prototype = Wk.prototype; }
    // frames so far: the page's, plus each scene worker's (asked for now; a worker that has gone keeps its last count)
    let q = 0; window.__frames = () => Promise.all(wks.map(me => new Promise(res => { const id = ++q; (me.wait = me.wait || {})[id] = res; try { me.w.postMessage({t: "__frames", id}); } catch (e) { res(); } setTimeout(res, 300); }))).then(() => wks.reduce((a, me) => a + me.n, window.__raf));
    if (i) try { eval(i); } catch (e) {} }, [seed(skin), init || ""]);
  const p = await ctx.newPage(); p.errs = []; p.on("pageerror", e => p.errs.push(e.message)); return {ctx, p};
}
(async () => {
  await new Promise(r => server.listen(0, r)); F = "http://localhost:" + server.address().port + "/";
  const b = await chromium.launch({executablePath});
  const count = async p => { const a = await p.evaluate(() => window.__frames()); await p.waitForTimeout(2500); return (await p.evaluate(() => window.__frames())) - a; };
  const batt = l => `navigator.getBattery=()=>Promise.resolve(Object.assign(new EventTarget(),{level:${l},charging:false}));`;
  const res = {};
  for (const [name, opts, init] of [["auto", {}, ""], ["reduced-media", {reducedMotion: "reduce"}, ""], ["off", {}, "localStorage.setItem('studyboard:anim','off')"], ["calm", {}, "localStorage.setItem('studyboard:anim','calm')"], ["battery15", {}, batt(0.15)], ["battery5", {}, batt(0.05)]]) {
    const {ctx, p} = await mk(b, opts, "ocean", init); await p.goto(F); await p.waitForTimeout(2200);
    res[name] = {c: await count(p), lvl: await p.evaluate(() => SBMotion.level()), ms: await p.evaluate(() => SBMotion.frameMs()), stored: await p.evaluate(() => localStorage.getItem("studyboard:anim"))}; ok(p.errs.length === 0, name + " loads without errors"); await ctx.close();
  }
  ok(res.auto.c > 25 && res.auto.lvl === "full", "Auto plays the scene at full level");
  ok(res["reduced-media"].c <= 2 && res["reduced-media"].lvl === "static", "system Reduce Motion stops the loop");
  // Animations are On or Off (99-motion-a11y-tz.js): nothing lowers them on its own, so a low battery keeps full motion
  // and an older "calm" choice is dropped back to following the device
  ok(res.off.c <= 2 && res.off.lvl === "static", "Off stops the loop");
  ok(res.battery5.lvl === "full" && res.battery15.lvl === "full" && res.battery5.c > 25 && res.battery15.c > 25 && res.battery5.ms === res.auto.ms, "a low battery doesn't lower the scene (On means scenes always play)");
  ok(res.calm.lvl === "full" && res.calm.c > 25 && res.calm.stored === null, "an older Calm choice becomes no choice (follows the device: full)");
  // Full-screen scenes redrawn at 120 Hz made phones hot: a touch screen draws them at most 60 times a second
  ok(res.auto.ms === 4, "a computer draws scenes on every screen refresh");
  { const {ctx, p} = await mk(b, {viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true}, "ocean"); await p.goto(F); await p.waitForTimeout(1500);
    ok(await p.evaluate(() => SBMotion.frameMs()) === 10 && await p.evaluate(() => SBMotion.level()) === "full", "a phone draws scenes on every refresh up to 60 a second, still at full level"); await ctx.close(); }
  // At an iPhone's 3 pixels a point a scene was over twice the drawing for no visible difference, and made phones hot; the companion's breathing is drawn in small steps
  { const {ctx, p} = await mk(b, {viewport: {width: 402, height: 874}, deviceScaleFactor: 3, isMobile: true, hasTouch: true}, "ocean"); await p.goto(F); await p.waitForTimeout(2000);
    const w = await p.evaluate(() => { const c = document.querySelector("#sceneArt .sc-a"); return c ? c.width / c.clientWidth : 0; }); ok(w > 0 && w <= 2.01, "a phone draws a scene at 2 pixels a point at most: " + w);
const nm = await p.evaluate(() => { const r = document.querySelector(".cp-front .cp-breathe>.cp-svg>.cp-rig"); return r ? getComputedStyle(r).animationName : "none shown"; }); ok(/^cp(Breathe|Float)T$/.test(nm), "the companion's idle movement is drawn in steps on a phone: " + nm); await ctx.close(); }
  { const {ctx, p} = await mk(b, {}, "ocean"); await p.goto(F); await p.waitForTimeout(2000);
    await p.emulateMedia({reducedMotion: "reduce"}); await p.waitForTimeout(300); ok((await count(p)) <= 2, "reduce toggles live (stops)");
    await p.emulateMedia({reducedMotion: "no-preference"}); await p.waitForTimeout(300); ok((await count(p)) > 20, "and back (resumes)");
    await p.evaluate(() => window.dispatchEvent(new Event("blur"))); await p.waitForTimeout(300); ok((await count(p)) <= 2, "blur pauses");
    await ctx.close(); }
  { const {ctx, p} = await mk(b, {}, "classic", "localStorage.setItem('studyboard:anim','off');localStorage.setItem('studyboard:textsize','xl')"); await p.goto(F); await p.waitForTimeout(1500);
    ok(await p.evaluate(() => getComputedStyle(document.documentElement).fontSize === "20px"), "Extra Large text is a 20px root");
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), "no horizontal overflow at Extra Large"); await ctx.close(); }
  { const {ctx, p} = await mk(b, {timezoneId: "Asia/Tokyo"}, "classic", "localStorage.setItem('studyboard:anim','off');if(!localStorage.getItem('studyboard:tz'))localStorage.setItem('studyboard:tz','America/Los_Angeles')");
    await p.clock.install({time: new Date("2026-10-31T20:00:00-07:00")}); await p.goto(F); await p.clock.runFor(2500);
    ok(await p.locator("#tzNote").count() === 1, "time zone notice appears after travel");
    ok(await p.evaluate(() => /11:59 PM/.test(document.querySelector("#view").innerText)), "due times still read 11:59 PM");
    await p.locator('[data-act="tz-keep"]').click(); ok(await p.locator("#tzNote").count() === 0, "Keep my times dismisses it"); await ctx.close(); }
  // the device moves to another zone with the app open: dates are written in the new one, not a day early
  { const {ctx, p} = await mk(b, {}, "classic", "localStorage.setItem('studyboard:anim','off')");
    const cdp = await ctx.newCDPSession(p), zone = id => cdp.send("Emulation.setTimezoneOverride", {timezoneId: id}); await zone("America/Vancouver"); await p.goto(F); await p.waitForTimeout(1200);
    const say = () => p.evaluate(() => new Date(2027, 0, 5).toLocaleDateString("en-US", {weekday: "long", month: "long", day: "numeric"})), west = await say();
    await zone(""); await zone("America/Toronto");
    ok(west === "Tuesday, January 5" && await say() === west && await p.evaluate(() => new Date(2027, 0, 5).getTimezoneOffset()) === 300, "a date is the same day after moving east: " + await say()); await ctx.close(); }
  for (const skin of ["spring", "gardening", "writing"]) for (const scheme of ["light", "dark"]) {
    const {ctx, p} = await mk(b, {colorScheme: scheme, reducedMotion: "reduce"}, skin, "localStorage.setItem('studyboard:anim','off')"); await p.goto(F); await p.waitForTimeout(1500);
    const worst = await p.evaluate(() => { const v = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim(); return {muted: v("--muted"), paper: v("--paper"), surface: v("--surface")}; });
    const lum = h => { const c = [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16) / 255).map(x => x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
    const cr = (a, c) => (Math.max(lum(a), lum(c)) + 0.05) / (Math.min(lum(a), lum(c)) + 0.05);
    ok(cr(worst.muted, worst.paper) >= 4.5 && cr(worst.muted, worst.surface) >= 4.5, `${skin} ${scheme}: muted text >= 4.5:1`); await ctx.close();
  }
  await b.close(); server.close(); console.log(`${n} browser checks passed`);
})().catch(e => { console.error(e); process.exit(1); });
