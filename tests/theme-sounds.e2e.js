// node tests/theme-sounds.e2e.js: finishing a task is heard with its animation (01-sfx.js, 01-style-shop.js celebrate, 01-events.js
// fireworks). On a plain theme each firework is heard going up and bursting, and a card dragged to Done gets the confetti sound;
// a theme with its own animation plays its own sound (pack-src/sounds/theme/<id>.mp3, in the theme's pack from the server since Pro
// content ships as server packs, THEME-PACKS.md), there as soon as the theme is. The other good
// moments that reuse the animation (a good grade, a quiz) stay silent, and every theme in the Style Shop that has an animation has
// a sound that ships.
const {chromium, executablePath} = require("./pw");
const PS = require("./pack-server"), ENT = require("./ent-token-fixture");
const path = require("path"), fs = require("fs"), http = require("http");
const ROOT = path.join(__dirname, "..");
const MIME = {".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".css": "text/css", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".png": "image/png", ".mp3": "audio/mpeg"};
const server = http.createServer((req, res) => {
  let f; try { f = path.join(ROOT, decodeURIComponent(new URL(req.url, "http://x").pathname)); } catch (e) { res.writeHead(400); res.end(); return; }
  if (!f.startsWith(ROOT + path.sep) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, {"content-type": MIME[path.extname(f)] || "application/octet-stream"});
  // the packs' grants are signed with the tests' key (tests/ent-token-fixture.js), put in the app in place of the real one
  if (f === path.join(ROOT, "bundle", "app.js")) { res.end(ENT.patchApp(fs.readFileSync(f, "utf8"))); return; }
  fs.createReadStream(f).pipe(res);
});
let fails = 0, n = 0; const ok = (c, m) => { n++; console.log((c ? "ok   " : "FAIL ") + m); if (!c) fails++; };
const d = new Date(), iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const SEED = {v: 2, updated: 1, files: [], notes: [], events: [], decks: [], settings: {capacity: 15}, courses: [{id: "c1", name: "Calculus", code: "MATH 101", color: "#E5484D"}],
  tasks: ["t1", "t2", "t3"].map((id, i) => ({id, title: "Problem set " + (i + 1), courseId: "c1", type: "Assignment", due: iso, time: "16:05", status: "todo", hours: 1}))};
(async () => {
  await new Promise(r => server.listen(0, "127.0.0.1", r));
  const b = await chromium.launch({executablePath});
  try {
    const ctx = await b.newContext({viewport: {width: 1100, height: 900}, serviceWorkers: "block"});
    await ctx.addInitScript(s => { window.__SB_TEST = true; localStorage.setItem("coursework:v2", JSON.stringify(s)); localStorage.setItem("studioso:welcomed", "1"); localStorage.setItem("studioso:sb", '"local"'); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studyboard:tour", "done"); localStorage.setItem("studyboard:whatsNew", JSON.stringify({v: "9.9.9"})); }, SEED);
    // the theme-pack server (tests/pack-server.js): this test's student may have every pack
    const asked = await PS.route(ctx, () => ({kind: "session", ttl: 3600}));
    const p = await ctx.newPage(); const errs = []; p.on("pageerror", e => errs.push(e.message));
    const loaded = []; p.on("request", r => { const m = r.url().match(/sounds\/(.+)\.mp3/); if (m) loaded.push(m[1]); });
    await p.goto(`http://127.0.0.1:${server.address().port}/index.html`);
    await p.waitForFunction(() => window.SBSFX && window.__sbSync && window.SBCOMP, null, {timeout: 30000}); await p.waitForTimeout(1500);
    await p.evaluate(() => document.querySelectorAll("dialog[open]").forEach(d => d.close()));
    const log = () => p.evaluate(() => window.__sfxLog || []);
    const done = id => p.evaluate(id => { window.__sfxLog = []; const el = document.querySelector(`[data-act="toggle"][data-id="${id}"]`); el.click(); }, id);
    // a plain theme: fireworks, each heard going up (the first three) and bursting
    await done("t1"); await p.waitForTimeout(3200);
    let L = await log();
    ok(L.filter(x => x === "fwLaunch").length >= 1 && L.filter(x => x === "fwLaunch").length <= 3 && L.filter(x => x === "fwPop").length >= 2, "a task done on Classic: the fireworks go up and burst with sound: " + JSON.stringify(L));
    ok(L[0] === "fwLaunch", "the first sound is the first rocket going up, not a burst ahead of it");
    // a good grade reuses the animation but stays silent (01-style-shop.js GRADE_CHEER, a mark of 80% or more)
    await p.evaluate(() => { window.__sfxLog = []; const S = window.__sbSync, t = S.clone(S.state.tasks.t3); t.mark = {got: 9, outOf: 10}; S.applyChanges([{kind: "task", id: "t3", after: t}], "mark"); });
    await p.waitForFunction(() => document.querySelector("canvas.confetti"), null, {timeout: 8000}).catch(() => {});
    ok(await p.evaluate(() => !!document.querySelector("canvas.confetti")), "a good grade gets the same fireworks");
    await p.waitForTimeout(2500);
    ok(!(await log()).length, "but makes no sound: " + JSON.stringify(await log()));
    // an account's old grades arriving on a new device, which opened empty, aren't new ones ("12 new grades of 80% or more. Great work!")
    { const c2 = await b.newContext({viewport: {width: 1100, height: 800}, serviceWorkers: "block"}); await c2.addInitScript(() => { window.__SB_TEST = true; localStorage.setItem("studioso:sb", '"local"'); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studyboard:tour", "done"); localStorage.setItem("studioso:welcomed", "1"); });
      const q = await c2.newPage(); await q.goto(p.url()); await q.waitForFunction(() => window.__sbSync, null, {timeout: 30000}); await q.waitForTimeout(2500);
      await q.evaluate(due => { const S = window.__sbSync; S.applyChanges(Array.from({length: 5}, (_, i) => ({kind: "task", id: "g" + i, after: {id: "g" + i, title: "Quiz " + i, type: "Quiz", due, status: "done", doneAt: Date.now() - 864e5, mark: {got: 18, outOf: 20}}})), null); }, iso);
      await q.waitForTimeout(1600); ok(await q.evaluate(() => !document.querySelector("canvas.confetti") && !/Great work/.test((document.querySelector("#toast, .toast") || {}).textContent || "")), "old grades arriving on a new device aren't celebrated");
      await q.evaluate(() => { const S = window.__sbSync, t = S.clone(S.state.tasks.g1); t.mark = {got: 20, outOf: 20}; S.applyChanges([{kind: "task", id: "g1", after: t}], "mark"); });
      ok(await q.waitForFunction(() => /100% on Quiz 1\. Great work/.test((document.querySelector("#toast, .toast") || {}).textContent || ""), null, {timeout: 6000}).then(() => true, () => false), "a new one there still is"); await c2.close(); }
    // a theme with its own animation: its sound is loaded as soon as it's worn, and plays when a task is done
    await p.evaluate(() => { window.__sbPlanObj().isPro = () => true; SBCOMP.setSkin("ocean"); });
    await p.waitForFunction(() => SBPACKS.ready("ocean"), null, {timeout: 15000}); await p.waitForTimeout(300);
    ok(await p.evaluate(() => document.documentElement.dataset.skin) === "ocean", "(Ocean is on, from its pack)");
    await p.evaluate(() => SBSFX.ready(["theme"])); await p.waitForTimeout(800);
    ok(await p.evaluate(() => !!(SBPACKS.rec("ocean").files || {})["theme/ocean.mp3"]) && !loaded.some(x => x.startsWith("theme/")), "wearing Ocean brings its completion sound in its pack (nothing fetched from sounds/)");
    ok(!asked.some(c => c.id !== "ocean" && c.id !== "sfx"), "and no other theme's: " + asked.map(c => c.id).join(", "));
    await done("t2"); await p.waitForTimeout(400);
    ok(JSON.stringify(await log()) === JSON.stringify(["theme:ocean"]), "a task done on Ocean plays Ocean's sound once: " + JSON.stringify(await log()));
    // and its animation's own moments are heard on their frames: Film's popcorn bursts half a second in (frame 30), even though
    // Ocean's animation from the task before is still finishing
    await p.evaluate(() => { SBCOMP.setSkin("film"); }); await p.waitForFunction(() => SBPACKS.ready("film") && SBPACKS.ready("sfx"), null, {timeout: 15000}); await p.waitForTimeout(3500);
    await p.evaluate(() => { const f = SBSFX.play; window.__evAt = []; SBSFX.play = (n, o) => { window.__evAt.push([n === "ev" ? o.n : n, performance.now()]); return f(n, o); }; window.__t0 = performance.now(); });
    await done("t3"); await p.waitForTimeout(200);
    await p.waitForTimeout(1000);
    const ev = await p.evaluate(() => window.__evAt.map(([n, t]) => [n, Math.round(t - window.__t0)]));
    const pop = ev.find(e => e[0] === "popcorn"), th = ev.find(e => e[0] === "theme");
    ok(th && pop && pop[1] - th[1] > 400 && pop[1] - th[1] < 700, "Film: the theme's sound at once, the popcorn on the frame it bursts: " + JSON.stringify(ev));
    const packOf = id => { const m = PS.manifest().packs[id]; return JSON.parse(fs.readFileSync(path.join(ROOT, "theme-packs", id, m.sha + ".json"), "utf8")); };
    ok(Object.keys(packOf("sfx").files).filter(f => f.startsWith("ev/")).length > 100 && !fs.existsSync(path.join(ROOT, "sounds", "ev")), "the animations' event sounds come in the sfx pack (not in sounds/)");
    // every theme listed as having its own sound ships it
    const ids = (fs.readFileSync(path.join(ROOT, "src", "js", "01-sfx.js"), "utf8").match(/const THEMES = \(([^;]+)\)\.split/) || ["", ""])[1].replace(/["+\s]+/g, " ").trim().split(" ");
    ok(ids.length > 60 && ids.every(id => { const f = (packOf(id).files || {})["theme/" + id + ".mp3"]; return !!f && Buffer.from(f, "base64").length > 8000; }) && !fs.existsSync(path.join(ROOT, "sounds", "theme")), `every theme with its own sound has it in its pack (${ids.length} themes)`);
    ok(await p.evaluate(ids => ids.every(id => SBSFX.hasTheme(id)) && !SBSFX.hasTheme("classic"), ids), "and the app knows them (and Classic keeps its fireworks)");
    ok(["fw-launch1", "fw-launch2", "fw-pop1", "fw-pop2", "fw-pop3", "confetti"].every(f => fs.statSync(path.join(ROOT, "sounds", f + ".mp3")).size > 3000), "and the plain themes' fireworks and confetti ship");
    ok(/fw-pop3/.test(fs.readFileSync(path.join(ROOT, "sw.js"), "utf8")), "and work offline (sw.js)");
    ok(!errs.length, "no page errors: " + errs.join(" | "));
  } finally { await b.close(); server.close(); }
  console.log(fails ? `theme-sounds: ${fails} of ${n} checks FAILED` : `theme-sounds: ${n} of ${n} checks passed`);
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
