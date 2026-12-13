// node tests/credits-kb-ipad.e2e.js: in the iPad app (real native bridge, a stand-in keyboard plugin), tapping from one credit box
// to the next in Course Credits leaves the sheet where it is: no fold to half height for a keyboard that is floating (iOS gives it
// no height, or doesn't report it), and a docked keyboard still lifts the sheet above it
const assert = require("assert"); let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
const http = require("http"), fs = require("fs"), path = require("path");
const {chromium, executablePath} = require("./pw");
const root = path.join(__dirname, "..");
const MIME = {".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".css": "text/css"};
const server = http.createServer((req, res) => { let p = decodeURIComponent(new URL(req.url, "http://x").pathname); if (p === "/") p = "/index.html"; const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; } res.writeHead(200, {"content-type": MIME[path.extname(f)] || "application/octet-stream"}); fs.createReadStream(f).pipe(res); });
const BRIDGE = fs.readFileSync(path.join(root, "ios-wrapper", "native-bridge.js"), "utf8");
const courses = [1, 2, 3, 4, 5, 6].map(i => ({id: "c" + i, name: "Course " + i, code: "BSNC 10" + i + "0", color: "#C2603A"}));
const SEED = {v: 2, courses, tasks: [], files: [], events: [], settings: {}, updated: 1, notes: [], decks: []};
(async () => {
  await new Promise(r => server.listen(0, r));
  const b = await chromium.launch({executablePath});
  try {
    for (const [w, h] of [[1180, 820], [820, 1180]]) {
      const ctx = await b.newContext({viewport: {width: w, height: h}, isMobile: true, hasTouch: true});
      await ctx.addInitScript(seed => { window.__SB_TEST = true; try { localStorage.setItem("studioso:welcomed", "1"); localStorage.setItem("studioso:sb", JSON.stringify("local")); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studyboard:tour", "1"); if (!localStorage.getItem("coursework:v2")) localStorage.setItem("coursework:v2", JSON.stringify(seed)); } catch (e) {}
        window.StudyboardDevice = Object.freeze({idiom: "pad"});
        window.Capacitor = {isNativePlatform: () => true, getPlatform: () => "ios", Plugins: {ScreenOrientation: {lock: () => Promise.resolve(), unlock: () => Promise.resolve()}, Keyboard: {setScroll: () => Promise.resolve(), setAccessoryBarVisible: () => Promise.resolve(), addListener: (ev, fn) => { (window.__kbL = window.__kbL || {})[ev] = fn; return Promise.resolve({remove(){}}); }}}}; }, SEED);
      await ctx.addInitScript(BRIDGE);
      const page = await ctx.newPage(); const errs = []; page.on("pageerror", e => errs.push(e.message));
      await page.goto("http://localhost:" + server.address().port + "/"); await page.waitForTimeout(1200);
      await page.evaluate(() => document.querySelectorAll("dialog[open]").forEach(d => d.close()));
      // a docked keyboard has been up once, so its height is known
      await page.evaluate(() => { window.__kbL.keyboardWillShow({keyboardHeight: 336}); window.__kbL.keyboardWillHide(); }); await page.waitForTimeout(300);
      await page.evaluate(() => { const x = document.createElement("button"); x.dataset.act = "gp-credits"; x.hidden = true; document.body.appendChild(x); x.click(); x.remove(); });
      await page.waitForSelector('dialog[open] input[name="cr-c1"]'); await page.waitForTimeout(900);
      const rect = () => page.evaluate(() => { const d = document.querySelector("dialog[open]"), r = d.getBoundingClientRect(); return {top: Math.round(r.top), h: Math.round(r.height), kb: document.documentElement.classList.contains("kb-open")}; });
      const r0 = await rect();
      // floating keyboard: tap box after box; iOS tells the page nothing, or a keyboard with no height
      const seen = []; let kb = false;
      for (const [i, how] of [[1, "none"], [2, "zero"], [3, "none"], [4, "zero"]]) {
        await page.tap(`input[name="cr-c${i}"]`);
        if (how === "zero") await page.evaluate(() => { window.__kbL.keyboardWillHide(); window.__kbL.keyboardWillShow({keyboardHeight: 0}); });
        for (let k = 0; k < 12; k++) { const r = await rect(); seen.push(r.h); kb = kb || r.kb; await page.waitForTimeout(90); }
      }
      ok(!kb && seen.every(v => Math.abs(v - r0.h) <= 2), `${w}x${h}: floating keyboard, moving between credit boxes: the sheet keeps its size (${r0.h}): ` + [...new Set(seen)].join(","));
      // a docked keyboard: the sheet sits above it, and moving to the next box (iOS: close then open at once) doesn't move it
      await page.evaluate(() => window.__kbL.keyboardWillShow({keyboardHeight: 336})); await page.waitForTimeout(700);
      const up = await rect();
      ok(up.kb && up.top + up.h <= h - 336 + 2, `${w}x${h}: docked keyboard: the sheet sits above it: ` + JSON.stringify(up));
      const s2 = [];
      await page.tap('input[name="cr-c5"]').catch(() => page.focus('input[name="cr-c5"]'));
      await page.evaluate(() => { window.__kbL.keyboardWillHide(); window.__kbL.keyboardWillShow({keyboardHeight: 336}); });
      for (let k = 0; k < 10; k++) { const r = await rect(); s2.push(r.top + r.h); await page.waitForTimeout(60); }
      ok(s2.every(v => Math.abs(v - (up.top + up.h)) <= 2), `${w}x${h}: docked keyboard, next box: the sheet stays put: ` + [...new Set(s2)].join(","));
      ok(!errs.length, `${w}x${h}: no page errors: ` + errs.join(" | "));
      await ctx.close();
    }
    console.log(`credits-kb-ipad.e2e: ${n} checks passed`);
  } catch (e) { console.error(e); process.exitCode = 1; }
  finally { await b.close(); server.close(); }
})();
