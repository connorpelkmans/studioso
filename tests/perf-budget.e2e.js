// node tests/perf-budget.e2e.js (Playwright + Chromium): the app's speed budgets, with the sample planner at a school Chromebook's
// speed (the processor slowed 4x).
//
// Counted checks can't vary with the machine, so they are exact:
//   - starting up never builds the same page twice in a row
//   - a tab click builds the page once
//   - changing one class on one button restyles a handful of elements, not the page
//   - the Style Shop's Companions tab measures its accessory icons in one pass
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
const LIMIT = STRICT ? {open: 2500, tab: 600, companions: 2000} : {open: 9000, tab: 2500, companions: 6000};
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
const sample = JSON.parse(fs.readFileSync(path.join(root, "sample-data/studyboard-backup-sample.json"), "utf8"));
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
    const ip = await ipad.newPage(); ip.on("pageerror", e => errs.push("iPad: " + e.message)); await ip.goto(base); await ip.waitForTimeout(14000);
    const pics = await ip.evaluate(() => window.__pics); ok(pics < 40, `an iPad left alone makes ${pics} pictures in the background, not hundreds`);
    ok(await ip.evaluate(() => new Promise(r => { requestIdleCallback(d => r(d.timeRemaining() > 0)); setTimeout(() => r(false), 5000); })), "and quiet moments still come, for work that waits for one");
    await ipad.close();
    ok(errs.length === 0, "no page errors: " + errs.slice(0, 2).join(" | "));
    console.log(`perf-budget: ${n} checks passed`);
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
