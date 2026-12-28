// node tests/perf-budget.e2e.js (Playwright + Chromium): the app's speed budgets, with the sample planner at a school Chromebook's
// speed (the processor slowed 4x).
//
// Counted checks can't vary with the machine, so they are exact:
//   - starting up never builds the same page twice in a row
//   - a tab click builds the page once
//   - changing one class on one button restyles a handful of elements, not the page
//   - the Style Shop's Companions tab measures its accessory icons in one pass
//   - few style rules have to be tried on every element (their last part names nothing the browser can look up)
//   - moving between tabs with nothing changed doesn't work Today's Plan out again
//   - an iPad or a small computer left alone doesn't make the shop's sticker pictures in the background
// Then a big planner (the end of a full year: 600 tasks, 2,400 flashcards) is held to the same loose time limits.
// Timed checks do vary (a busy test machine is slower), so their limits are loose: they catch a change that makes the app
// several times slower, not a small one. The measured times are printed either way. SB_PERF_STRICT=1 holds them to the tight
// targets instead (repeat open 2.5 s, tab switch 0.6 s), for a quiet machine.
const http = require("http"), fs = require("fs"), path = require("path"), assert = require("assert"), zlib = require("zlib");
const {chromium, executablePath} = require("./pw");
const root = path.join(__dirname, "..");
const MIME = {".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".png": "image/png", ".css": "text/css", ".svg": "image/svg+xml", ".webp": "image/webp", ".woff2": "font/woff2"};
const mem = new Map();
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, "http://x").pathname); if (p === "/") p = "/index.html";
  const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end("no"); return; }
  const text = /\.(html|js|css|json|svg)$/.test(f);
  if (!mem.has(f)) { const b = fs.readFileSync(f); mem.set(f, text ? zlib.gzipSync(b) : b); }
  res.writeHead(200, Object.assign({"content-type": MIME[path.extname(f)] || "application/octet-stream", "cache-control": "max-age=600"}, text ? {"content-encoding": "gzip"} : {})); res.end(mem.get(f));
});
const STRICT = process.env.SB_PERF_STRICT === "1", CPU = 4;
const LIMIT = STRICT ? {open: 2500, tab: 600, companions: 2000, big: 900} : {open: 9000, tab: 2500, companions: 6000, big: 4000};
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
const sample = JSON.parse(fs.readFileSync(path.join(root, "sample-data/studyboard-backup-sample.json"), "utf8"));
// A planner at the end of a full year (made up, the same each time)
function year(){
  let q = 7; const R = () => (q = (q * 16807) % 2147483647) / 2147483647, pick = a => a[Math.floor(R() * a.length)], now = Date.now(), DAY = 864e5;
  const W = "cell membrane theory analysis enzyme market reaction history climate vector matrix ethics culture energy narrative policy orbit protein signal network language memory study review report essay".split(" "), words = k => Array.from({length: k}, () => pick(W)).join(" ");
  const day = n => { const d = new Date(now + n * DAY); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
  const types = ["Lab", "Assignment", "Essay", "Quiz", "Exam", "Reading", "Project"];
  const courses = Array.from({length: 10}, (_, i) => ({id: "y-c" + i, name: "Course " + words(2), code: "SUBJ " + (1000 + i * 111), color: ["#1E9E74", "#2F6BA6", "#B8483A", "#8A5BC0", "#D98A1E"][i % 5], meetings: [], created: now - 200 * DAY}));
  const tasks = Array.from({length: 600}, (_, i) => { const off = Math.round(-200 + i * 0.42), done = off < -3 || R() < 0.15, type = pick(types); return {id: "y-t" + i, title: `${type} ${i}: ${words(3)}`, courseId: "y-c" + (i % 10), type, due: day(off), time: "", status: done ? "done" : "todo", est: 2, weight: 5, notes: words(10), created: now - 210 * DAY, doneAt: done ? now + off * DAY : 0, score: done ? 70 + Math.floor(R() * 30) : null}; });
  const decks = Array.from({length: 40}, (_, i) => ({id: "y-d" + i, name: "Deck " + words(3), courseId: "y-c" + (i % 10), created: now - i * 2 * DAY, quizzes: [], cards: Array.from({length: 60}, (_, k) => ({id: `y-k${i}-${k}`, front: words(4) + "?", back: words(8), box: Math.floor(R() * 6), seen: Math.floor(R() * 5), due: day(Math.floor(R() * 20) - 6), last: day(-Math.floor(R() * 12) - 1)}))}));
  const notes = Array.from({length: 120}, (_, i) => ({id: "y-n" + i, text: words(25), courseId: "y-c" + (i % 10), color: pick(["yellow", "pink", "blue", "green"]), created: now - i * DAY}));
  return {app: "studyboard", v: 2, courses, tasks, files: [], notes, decks, events: [], trash: [], settings: {capacity: 18, dailyHours: 4}, updated: now};
}
(async () => {
  await new Promise(r => server.listen(0, r)); const base = "http://localhost:" + server.address().port + "/";
  const browser = await chromium.launch({executablePath});
  try {
    const ctx = await browser.newContext({serviceWorkers: "block", viewport: {width: 1366, height: 768}});
    await ctx.addInitScript(seed => {
      try { if (!localStorage.getItem("coursework:v2")) { localStorage.setItem("coursework:v2", JSON.stringify(seed)); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studioso:welcomed", "1"); localStorage.setItem("studioso:sb", JSON.stringify("local")); localStorage.setItem("studyboard:tour", "done"); } } catch (e) {}
      // when the launch screen goes away
      window.__SB_LAUNCH = 1; let v; Object.defineProperty(window, "SBLaunch", {configurable: true, get: () => v, set: x => { v = x; const d = x.done; x.done = function () { if (!window.__sbDone) window.__sbDone = performance.now(); return d.apply(this, arguments); }; }});
      // every time the page (#view) is built, and whether it is the very markup that was there already
      window.__builds = []; const d = Object.getOwnPropertyDescriptor(Element.prototype, "innerHTML");
      Object.defineProperty(Element.prototype, "innerHTML", {configurable: true, get: d.get, set(h) { if (this.id === "view") { window.__builds.push({t: Math.round(performance.now()), same: window.__lastView === h}); window.__lastView = h; } d.set.call(this, h); }});
    }, sample);
    const page = await ctx.newPage(), cdp = await ctx.newCDPSession(page); const errs = []; page.on("pageerror", e => errs.push(e.message));
    // first visit at full speed (fills the browser's cache), then the measured repeat visit at a Chromebook's speed
    await page.goto(base, {waitUntil: "load"}); await page.waitForFunction(() => window.__sbDone, null, {timeout: 60000}); await page.waitForTimeout(2500);
    await cdp.send("Emulation.setCPUThrottlingRate", {rate: CPU});
    await page.reload({waitUntil: "load", timeout: 120000}); await page.waitForFunction(() => window.__sbDone, null, {timeout: 120000}); await page.waitForTimeout(6000);
    const boot = await page.evaluate(() => ({ready: Math.round(window.__sbDone), builds: window.__builds.slice()}));
    console.log(`   repeat open: ${boot.ready} ms; page built ${boot.builds.length} time(s) while starting`);
    ok(boot.builds.length >= 1 && !boot.builds.some(b => b.same), `starting up never builds the same page twice in a row (${boot.builds.map(b => b.same ? "same" : "new").join(", ")})`);
    ok(boot.builds.length <= 3, `starting up builds the page at most 3 times (${boot.builds.length})`);
    ok(boot.ready < LIMIT.open, `a repeat open is ready in under ${LIMIT.open} ms at a Chromebook's speed (${boot.ready} ms)`);

    // Tab switches: one build each, and the next frame within the limit
    const tabs = await page.evaluate(() => [...document.querySelectorAll("#navTabs [data-tab]")].filter(e => e.offsetParent).map(e => e.dataset.tab));
    ok(tabs.length >= 4, `found the tabs (${tabs.join(", ")})`);
    const times = {};
    for (const t of tabs.concat(tabs[0])) {
      const r = await page.evaluate(async t => {
        const el = [...document.querySelectorAll("#navTabs [data-tab]")].find(e => e.dataset.tab === t), b0 = window.__builds.length, t0 = performance.now(); el.click();
        await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); const ms = Math.round(performance.now() - t0);
        await new Promise(r => setTimeout(r, 1200));
        return {ms, builds: window.__builds.length - b0, dialog: !!document.querySelector("dialog[open]")};
      }, t);
      if (r.dialog) { await page.evaluate(() => document.querySelectorAll("dialog[open]").forEach(d => d.close())); await page.waitForTimeout(300); continue; }   // a tab that opens a sheet
      times[t] = r.ms;
      ok(r.builds <= 1, `the ${t} tab builds the page once (${r.builds})`);
      ok(r.ms < LIMIT.tab, `the ${t} tab shows in under ${LIMIT.tab} ms (${r.ms} ms)`);
    }
    console.log("   tab switches (ms): " + JSON.stringify(times));

    // One class changed on one button restyles that button, not the page. (The browser's own count of restyled elements.)
    const restyled = async fn => {
      const events = []; const on = e => events.push(...e.value); cdp.on("Tracing.dataCollected", on);
      await cdp.send("Tracing.start", {categories: "devtools.timeline,disabled-by-default-devtools.timeline", transferMode: "ReportEvents"});
      await page.evaluate(fn);
      const done = new Promise(r => cdp.once("Tracing.tracingComplete", r)); await cdp.send("Tracing.end"); await done; cdp.off("Tracing.dataCollected", on);
      return Math.max(0, ...events.filter(e => e.name === "UpdateLayoutTree" && e.args && typeof e.args.elementCount === "number").map(e => e.args.elementCount));
    };
    const all = await page.evaluate(() => document.querySelectorAll("*").length);
    const cls = await restyled(() => { const b = document.querySelector("#view button") || document.querySelector("#navTabs button"); document.body.offsetWidth; b.classList.add("zz-perf-probe"); document.body.offsetWidth; b.classList.remove("zz-perf-probe"); document.body.offsetWidth; });
    ok(all > 500, `the page is a real one (${all} elements)`);
    ok(cls < Math.max(60, all / 10), `a class changed on one button restyles ${cls} of ${all} elements, not the page`);

    // Something added to the page restyles what's near it, not the page: a stylesheet asking html:has(...) or body:has(...) made every
    // addition anywhere restyle everything (00-core.js keeps those answers as classes)
    const css = ["app.css", "app.js", "tp.css"].map(f => fs.readFileSync(path.join(root, "bundle", f), "utf8")).join("\n").replace(/\/\*[\s\S]*?\*\//g, "");
    const bad = css.match(/(?<![\w-])(?:html|body|:root)(?:[.\[][^\s{},>+~:]*)*:has\([^{}\n]{0,60}/g) || [];
    ok(!bad.length, "no rule asks html:has() or body:has() " + bad.slice(0, 2).join(" | "));
    // Rules every element is tried against. Browsers find the rules for an element by the class, id, tag or attribute named in a rule's
    // last part; one that ends in :is(.a,.b) names none of them, so it's tried on everything, each time anything is styled. Write the
    // list out instead (.x .a,.x .b), with :not(_) (a tag) or :not(._) (a class) added where a part needs :is()'s higher rank
    const slowRules = await page.evaluate(() => {
      const split = (t, at) => { const out = []; let d = 0, q = "", s = 0; for (let i = 0; i < t.length; i++) { const c = t[i]; if (q) { if (c === q && t[i - 1] !== "\\") q = ""; } else if (c === '"' || c === "'") q = c; else if ("([".includes(c)) d++; else if (")]".includes(c)) d--; else if (!d && at.includes(c)) { out.push(t.slice(s, i)); s = i + 1; } } out.push(t.slice(s)); return out.map(x => x.trim()).filter(Boolean); };
      const lists = [], all = []; const walk = rs => { for (const r of rs) { if (r.selectorText) for (const sel of split(r.selectorText, ",")) {
        const last = split(sel, " >+~").pop(), bare = last.replace(/\((?:[^()]|\((?:[^()]|\((?:[^()]|\([^()]*\))*\))*\))*\)/g, "()");
        if (/[.#\[]/.test(bare) || /^[a-z]/i.test(bare)) continue;
        all.push(sel); const m = /:(?:is|where)\((.*)\)/.exec(last); if (m && split(m[1], ",").length > 1) lists.push(sel); } if (r.cssRules) walk(r.cssRules); } };
      for (const l of document.styleSheets) if (/bundle\/app\.css/.test(l.href || "")) walk(l.cssRules);
      return {all: all.length, lists};
    });
    console.log(`   style rules tried on every element: ${slowRules.all}, ${slowRules.lists.length} of them ending in a list`);
    ok(slowRules.all > 50 && slowRules.all <= 280, `few style rules are tried on every element (${slowRules.all})`);
    ok(slowRules.lists.length <= 14, `and few end in :is(.a,.b), which is what makes one (${slowRules.lists.length}) ` + slowRules.lists.slice(-3).join(" | ").slice(0, 300));
    // (three goes, the least counts: the page's own timers can restyle something else while one is being recorded; a page-wide rule shows in all three)
    const goes = []; for (let k = 0; k < 3; k++) { goes.push(await restyled(() => { document.body.offsetWidth; const i = document.createElement("i"); i.className = "sess-x"; document.querySelector("#view").firstElementChild.append(i); document.body.offsetWidth; i.remove(); document.body.offsetWidth; })); await page.waitForTimeout(400); }
    const add = Math.min(...goes);
    ok(add < Math.max(60, all / 10), `one thing added to the page restyles ${add} of ${all} elements, not the page (${goes.join(", ")})`);
    const flags = await page.evaluate(async () => { const t = () => new Promise(r => setTimeout(r, 0)), has = c => document.body.classList.contains(c), out = []; const d = document.createElement("div"); d.id = "callBar"; document.body.append(d); await t(); out.push(has("f-call")); d.remove(); await t(); out.push(!has("f-call"));
      const g = document.getElementById("dlg"); g.showModal(); await t(); out.push(has("f-dlg")); g.close(); await t(); out.push(!has("f-dlg")); const w = document.createElement("div"); w.id = "wbHost"; document.body.append(w); await t(); out.push(document.documentElement.classList.contains("f-wb")); w.remove(); await t(); out.push(!document.documentElement.classList.contains("f-wb")); return out; });
    ok(flags.every(Boolean), "the classes that took their place come and go with what they stand for " + JSON.stringify(flags));

    // Style Shop, Companions: the first opening measures every accessory icon; in one pass, not one layout each
    const opened = await page.evaluate(async () => {
      const b = document.createElement("button"); b.dataset.act = "shop"; b.hidden = true; document.body.appendChild(b); b.click(); b.remove();
      for (let i = 0; i < 80 && !document.querySelector('dialog[open] [data-act="shop-tab"][data-id="companions"]'); i++) await new Promise(r => setTimeout(r, 100));
      return !!document.querySelector('dialog[open] [data-act="shop-tab"][data-id="companions"]');
    });
    if (!opened) console.log("   (no Companions tab in this build's Style Shop: skipped)");
    else {
      await page.waitForTimeout(1500);
      const events = []; const on = e => events.push(...e.value); cdp.on("Tracing.dataCollected", on);
      await cdp.send("Tracing.start", {categories: "devtools.timeline,disabled-by-default-devtools.timeline", transferMode: "ReportEvents"});
      const c = await page.evaluate(async () => { const t0 = performance.now(); document.querySelector('dialog[open] [data-act="shop-tab"][data-id="companions"]').click(); const ms = Math.round(performance.now() - t0); await new Promise(r => setTimeout(r, 300)); return {ms, icons: document.querySelectorAll("dialog[open] .cp-acc-tile").length}; });
      const done = new Promise(r => cdp.once("Tracing.tracingComplete", r)); await cdp.send("Tracing.end"); await done; cdp.off("Tracing.dataCollected", on);
      const click = events.find(e => e.name === "EventDispatch" && e.args && e.args.data && e.args.data.type === "click"), end = click ? click.ts + (click.dur || 0) : 0;
      const layouts = click ? events.filter(e => e.name === "Layout" && e.ph === "X" && e.ts >= click.ts && e.ts <= end).length : -1;
      console.log(`   Companions tab, first opening: ${c.ms} ms, ${c.icons} accessory icons, ${layouts} layouts`);
      ok(c.icons > 20, `the wardrobe's accessories are drawn (${c.icons})`);
      ok(layouts >= 0 && layouts < Math.max(30, c.icons / 3), `their icons are measured together: ${layouts} layouts for ${c.icons} icons`);
      ok(c.ms < LIMIT.companions, `the Companions tab opens in under ${LIMIT.companions} ms (${c.ms} ms)`);
    }
    // An iPad (Safari has no idle callback): left alone, it isn't making the shop's hundreds of sticker pictures in the background
    const ipad = await browser.newContext({serviceWorkers: "block", viewport: {width: 1194, height: 834}, isMobile: true, hasTouch: true});
    await ipad.addInitScript(seed => { delete window.requestIdleCallback; delete window.cancelIdleCallback; try { localStorage.setItem("coursework:v2", JSON.stringify(seed)); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studioso:welcomed", "1"); localStorage.setItem("studioso:sb", JSON.stringify("local")); localStorage.setItem("studyboard:tour", "done"); } catch (e) {}
      window.__pics = 0; const o = HTMLCanvasElement.prototype.toBlob; HTMLCanvasElement.prototype.toBlob = function () { window.__pics++; return o.apply(this, arguments); }; }, sample);
    // (a school Chromebook, 4 cores, is left alone at the same time, to save the wait)
    const small = await browser.newContext({serviceWorkers: "block", viewport: {width: 1366, height: 768}});
    await small.addInitScript(seed => { Object.defineProperty(Navigator.prototype, "hardwareConcurrency", {get: () => 4}); try { localStorage.setItem("coursework:v2", JSON.stringify(seed)); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studioso:welcomed", "1"); localStorage.setItem("studioso:sb", JSON.stringify("local")); localStorage.setItem("studyboard:tour", "done"); } catch (e) {}
      window.__pics = 0; const o = HTMLCanvasElement.prototype.toBlob; HTMLCanvasElement.prototype.toBlob = function () { window.__pics++; return o.apply(this, arguments); }; }, sample);
    const cb = await small.newPage(); cb.on("pageerror", e => errs.push("Chromebook: " + e.message)); await cb.goto(base);
    const ip = await ipad.newPage(); ip.on("pageerror", e => errs.push("iPad: " + e.message)); await ip.goto(base); await ip.waitForTimeout(14000);
    const pics = await ip.evaluate(() => window.__pics); ok(pics < 40, `an iPad left alone makes ${pics} pictures in the background, not hundreds`);
    ok(await ip.evaluate(() => new Promise(r => { requestIdleCallback(d => r(d.timeRemaining() > 0)); setTimeout(() => r(false), 5000); })), "and quiet moments still come, for work that waits for one");
    const cbPics = await cb.evaluate(() => window.__pics); ok(cbPics < 40, `a small computer left alone makes ${cbPics} pictures in the background, not hundreds`);
    await ipad.close(); await small.close();

    // The end of a full year: the pages that work through everything still show in good time
    const big = await browser.newContext({serviceWorkers: "block", viewport: {width: 1366, height: 768}});
    await big.addInitScript(seed => { try { localStorage.setItem("coursework:v2", JSON.stringify(seed)); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studioso:welcomed", "1"); localStorage.setItem("studioso:sb", JSON.stringify("local")); localStorage.setItem("studyboard:tour", "done"); } catch (e) {} }, year());
    const bp = await big.newPage(), bc = await big.newCDPSession(bp); bp.on("pageerror", e => errs.push("big planner: " + e.message));
    await bp.goto(base, {waitUntil: "load"}); await bp.waitForFunction(() => document.querySelectorAll("#view .card").length > 5, null, {timeout: 60000}); await bp.waitForTimeout(3000);
    await bc.send("Emulation.setCPUThrottlingRate", {rate: CPU});
    const bt = await bp.evaluate(async () => {
      const out = {}, next = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))), rest = ms => new Promise(r => setTimeout(r, ms));
      for (const t of ["flashcards", "notes", "courses", "board"]) { const el = [...document.querySelectorAll("#navTabs [data-tab]")].find(e => e.dataset.tab === t), t0 = performance.now(); el.click(); await next(); out[t] = Math.round(performance.now() - t0); await rest(900); }
      const c = document.querySelector("#view .check"), t0 = performance.now(); c.click(); await next(); out["check off a task"] = Math.round(performance.now() - t0); return out;
    });
    console.log("   a year's planner (ms): " + JSON.stringify(bt));
    for (const [k, ms] of Object.entries(bt)) ok(ms < LIMIT.big, `with a year's worth of work, ${k} takes under ${LIMIT.big} ms (${ms} ms)`);
    // moving between tabs reads the plan that's there: finding out when each exam's reading starts goes through every card, so it's what shows
    // the plan being made again. (Counted by the profiler, so nothing in the app has to report it.)
    await bc.send("Emulation.setCPUThrottlingRate", {rate: 1}); await bp.waitForTimeout(1500);
    const plans = async fn => { await bc.send("Profiler.enable"); await bc.send("Profiler.startPreciseCoverage", {callCount: true, detailed: false}); await bp.evaluate(fn); const {result} = await bc.send("Profiler.takePreciseCoverage"); await bc.send("Profiler.stopPreciseCoverage"); await bc.send("Profiler.disable"); return Math.max(0, ...result.flatMap(s => s.functions).filter(f => f.functionName === "computeFocusNow").map(f => f.ranges[0].count)); };
    const go = async () => { for (const t of ["notes", "courses", "notes", "courses", "notes", "courses"]) { [...document.querySelectorAll("#navTabs [data-tab]")].find(e => e.dataset.tab === t).click(); await new Promise(r => setTimeout(r, 250)); } };
    await bp.evaluate(go); const remade = await plans(go);
    ok(remade <= 2, `six moves between tabs work Today's Plan out ${remade} time(s), not six`);   // (once more when the minute turns)
    const once = await plans(async () => { [...document.querySelectorAll("#navTabs [data-tab]")].find(e => e.dataset.tab === "board").click(); await new Promise(r => setTimeout(r, 400)); document.querySelector("#view .check").click(); await new Promise(r => setTimeout(r, 900)); });
    ok(once >= 1, `and checking a task off does (${once})`);   // (so the count above really counts)
    await big.close();
    ok(errs.length === 0, "no page errors: " + errs.slice(0, 2).join(" | "));
    console.log(`perf-budget: ${n} checks passed`);
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
