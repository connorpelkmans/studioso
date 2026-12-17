// node tests/lms-relog.e2e.js
const http = require("http"), fs = require("fs"), path = require("path"), assert = require("assert"), Module = require("module");
const {chromium, executablePath} = require("./pw");
const root = path.join(__dirname, ".."), SHOTS = process.env.SHOTS || path.join(require("os").tmpdir(), "relog-shots");
fs.mkdirSync(SHOTS, {recursive: true});
const MIME = {".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".webmanifest": "application/manifest+json", ".png": "image/png", ".css": "text/css", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".webp": "image/webp"};
const server = http.createServer((req, res) => {
  const u = new URL(req.url, "http://x"); let p = decodeURIComponent(u.pathname); if (p === "/") p = "/index.html";
  const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end("no"); return; }
  res.writeHead(200, {"content-type": MIME[path.extname(f)] || "application/octet-stream"}); fs.createReadStream(f).pipe(res);
});
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
(async () => {
  /* lms.js follows the school's own sign-in lifetime */
  {
    const load = Module._load;
    Module._load = function (req) { if (req === "electron") return {app: {isPackaged: true, userAgentFallback: "", on() {}}, BrowserWindow: function () {}, ipcMain: {handle() {}}, net: {}, session: {}}; return load.apply(this, arguments); };
    const L = require("../lms.js"); Module._load = load;
    ok(!("keepCookies" in L) && !/expirationDate:\s*Math\.floor/.test(fs.readFileSync(path.join(root, "lms.js"), "utf8")), "session cookies are no longer stretched to 30 days");
    ok(typeof L.ping === "function", "lms.js has the sign-in check");
    const app = fs.readFileSync(path.join(root, "src", "js", "95-lms.js"), "utf8");
    ok(!/setInterval\(keepAlive/.test(app), "the sign-in check never runs on a timer (a school's idle time-out still applies)");
  }
  await new Promise(r => server.listen(0, r)); const base = "http://localhost:" + server.address().port + "/";
  const browser = await chromium.launch({executablePath});
  try {
    const ctx = await browser.newContext({serviceWorkers: "block", viewport: {width: 1280, height: 800}}); await ctx.addInitScript(require("./consent-ok")); await ctx.routeWebSocket(/supabase\.co/, ws => ws.close()); await ctx.route(/supabase\.co/, r => r.abort());
    await ctx.addInitScript(() => {
      localStorage.setItem("coursework:v2", JSON.stringify({v: 2, updated: 1, courses: [{id: "c1", name: "Biology", code: "BIOL 1200", color: "#1E9E74"}], tasks: [], settings: {}}));
      localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studioso:welcomed", "1"); localStorage.setItem("studioso:sb", '"local"'); localStorage.setItem("studyboard:tour", "done");
      const H = {ok: true, origin: "https://learn.example.edu", me: {name: "Anna"}, all: [], errors: [], items: [], completions: [], courses: [{ou: "7", code: "BIOL1200", name: "BIOL 1200 - Biology", folders: [], quizzes: [], grades: [], news: [], events: [], discussions: [], staff: []}]};
      window.__pings = []; window.__pingR = {ok: true}; window.__connects = 0;
      window.studiosoLms = {
        connect: async () => { window.__connects++; return {ok: true, origin: "https://learn.example.edu", name: "Anna"}; },
        sync: async () => JSON.parse(JSON.stringify(H)),
        ping: async (id, host) => { window.__pings.push([id, host]); return window.__pingR; },
        signOut: async () => true, file: async () => ({error: "x"}), feed: async () => ({error: "x"})
      };
    });
    const page = await ctx.newPage(); const errs = []; page.on("pageerror", e => errs.push(e.message));
    await page.goto(base); await page.waitForFunction(() => window.SBLMS && SBLMS.brightspace && window.__sbRelog, null, {timeout: 40000});
    await page.evaluate(() => { SBLMS.brightspace.save({mode: "api", auto: false, host: "learn.example.edu", map: {"7": "c1"}, last: Date.now()}); /* no automatic sync: a successful one clears the sign-in prompt this test checks */ });
    const pill = () => page.evaluate(() => { const e = document.querySelector("#lmsRelog"); if (!e) return null; const r = e.getBoundingClientRect(); return {t: e.textContent.replace(/\s+/g, " ").trim(), cx: r.left + r.width / 2, mid: parseFloat(getComputedStyle(document.getElementById("toast")).left), tb: parseFloat(getComputedStyle(document.getElementById("toast")).bottom), bottom: innerHeight - r.bottom, shown: getComputedStyle(e).display !== "none" && getComputedStyle(e).visibility !== "hidden"}; });
    await page.evaluate(() => window.__sbRelog.keepAlive()); await page.waitForTimeout(200);
    ok(await page.evaluate(() => window.__pings.some(p => p[0] === "brightspace" && p[1] === "learn.example.edu")), "the check asks the desktop app about the connected school");
    ok(!(await pill()), "no button while the sign-in is good");
    await page.evaluate(() => { window.__pingR = {needLogin: true}; return window.__sbRelog.keepAlive(); }); await page.waitForTimeout(300);
    let p = await pill();
    ok(p && /Brightspace signed you out/.test(p.t) && /Sign In Again/.test(p.t), "a signed-out school gets the button: " + (p && p.t));
    await page.waitForTimeout(450); p = await pill();
    ok(p && Math.abs(p.cx - p.mid) < 10 && Math.abs(p.bottom - p.tb) < 4, "it sits where the app's other notices do, centred beside the side menu at the bottom " + JSON.stringify(p));
    await page.screenshot({path: path.join(SHOTS, "relog.png")});
    await page.evaluate(() => SBLMS.brightspace.bsSheet()); await page.waitForTimeout(150);
    ok(!(await pill()).shown, "it steps aside while a sheet is open");
    await page.evaluate(() => document.querySelector("#dlg").close()); await page.waitForTimeout(100);
    await page.click("#lmsRelog .lr-x"); await page.waitForTimeout(100);
    ok(!(await pill()), "× hides it");
    await page.evaluate(() => { const T = window.__sbNotecards; T.render(); }); await page.waitForTimeout(100);
    ok(!(await pill()), "and it stays hidden across redraws");
    // the sync icon at the top right stays while signed out, even with the message hidden
    const ico = () => page.evaluate(() => { const e = document.querySelector("#lmsSyncIco"); if (!e) return null; const r = e.getBoundingClientRect(); return {right: innerWidth - r.right, top: r.top, label: e.getAttribute("aria-label")}; });
    { const i = await ico(); ok(i && i.right < 60 && i.top < 70 && /Brightspace signed you out/.test(i.label), "a sync icon stays at the top right while signed out: " + JSON.stringify(i)); }
    await page.evaluate(() => { window.__pingR = {ok: true}; return window.__sbRelog.keepAlive(); }); await page.waitForTimeout(200);
    ok(!(await page.evaluate(() => SBLMS.brightspace.local().needLogin)), "a check that finds the sign-in good again clears it");
    await page.evaluate(() => { window.__pingR = {needLogin: true}; return window.__sbRelog.keepAlive(); }); await page.waitForTimeout(300);
    ok(!!(await pill()), "the next sign-out shows it again");
    await page.click("#lmsRelog .lr-go");
    await page.waitForFunction(() => !document.querySelector("#lmsRelog"), null, {timeout: 8000});
    ok(await page.evaluate(() => window.__connects === 1 && !SBLMS.brightspace.local().needLogin), "Sign In Again opens the sign-in and the button goes away");
    ok(!(await ico()), "the sync icon goes once signed in again");
    await page.evaluate(() => { window.__pingR = {needLogin: true}; return window.__sbRelog.keepAlive(); }); await page.waitForTimeout(300);
    await page.click("#lmsSyncIco");
    await page.waitForFunction(() => !document.querySelector("#lmsSyncIco"), null, {timeout: 8000}).catch(() => {});
    ok(await page.evaluate(() => window.__connects === 2 && !SBLMS.brightspace.local().needLogin && !document.querySelector("#lmsSyncIco")), "pressing the sync icon signs in again");
    ok(!errs.length, "no page errors: " + errs.join(" | "));

    // Through the browser extension (no desktop app): the extension reports the site as "login", and the sync icon shows, but only
    // for a site you've synced before and haven't disconnected; pressing it opens the school site to sign in there
    { const c2 = await browser.newContext({serviceWorkers: "block", viewport: {width: 1280, height: 800}}); await c2.addInitScript(require("./consent-ok")); await c2.routeWebSocket(/supabase\.co/, ws => ws.close()); await c2.route(/supabase\.co/, r => r.abort());
      await c2.addInitScript(() => {
        localStorage.setItem("coursework:v2", JSON.stringify({v: 2, updated: 1, courses: [], tasks: [], settings: {}}));
        localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studioso:welcomed", "1"); localStorage.setItem("studioso:sb", '"local"'); localStorage.setItem("studyboard:tour", "done");
        window.__opened = []; window.open = u => { window.__opened.push(String(u)); return null; };
      });
      const q = await c2.newPage(); const e2 = []; q.on("pageerror", e => e2.push(e.message));
      await q.goto(base); await q.waitForFunction(() => window.SBLMS && SBLMS.brightspace && window.__sbRelog, null, {timeout: 40000});
      const ext = st => q.evaluate(st => window.postMessage({source: "studyboard-ext", type: "data", version: "1.0.11", schools: [{id: "brightspace", origin: "https://learn.example.edu", state: st, at: Date.now() - 864e5, tried: Date.now()}], list: []}, location.origin), st);
      const ico = () => q.evaluate(() => !!document.querySelector("#lmsSyncIco"));
      await ext("login"); await q.waitForTimeout(300);
      ok(!(await ico()), "extension: no icon for a school site you never connected");
      await q.evaluate(() => SBLMS.brightspace.save({mode: "api", host: "learn.example.edu", lastSrc: "grab", last: Date.now() - 3600e3})); await ext("login"); await q.waitForTimeout(300);
      ok(await ico(), "extension: a site you synced before that signed you out shows the sync icon");
      await ext("ok"); await q.waitForTimeout(300);
      ok(!(await ico()), "extension: it goes once the extension reads the site again");
      await ext("login"); await q.waitForTimeout(300); await q.click("#lmsSyncIco"); await q.waitForTimeout(200);
      ok(await q.evaluate(() => window.__opened.some(u => /learn\.example\.edu/.test(u))), "extension: pressing it opens the school site to sign in");
      // not synced for days, with nothing to say why (on a site the extension doesn't run on, it can't be heard from): the icon shows too
      await q.evaluate(() => { SBLMS.brightspace.save({last: Date.now() - 4 * 864e5}); window.__opened = []; }); await ext("ok"); await q.waitForTimeout(300);
      { const lab = await q.evaluate(() => { const e = document.querySelector("#lmsSyncIco"); return e && e.getAttribute("aria-label"); });
        ok(/Brightspace hasn't synced in 4 days/.test(lab || ""), "out of sync for days: the sync icon says so: " + lab); }
      await q.click("#lmsSyncIco"); await q.waitForTimeout(200);
      ok(await q.evaluate(() => window.__opened.some(u => /^https:\/\/learn\.example\.edu/.test(u))), "and pressing it opens the school site to sign in");
      await q.evaluate(() => SBLMS.brightspace.save({mode: "", host: "", last: 0, lastSrc: ""})); await ext("login"); await q.waitForTimeout(300);
      ok(!(await ico()), "extension: no icon once you've disconnected the site");
      ok(!e2.length, "extension: no page errors: " + e2.join(" | "));
      await c2.close(); }
  } finally { await browser.close(); server.close(); }
  console.log(`\nlms-relog.e2e: ${n} checks passed`);
})().catch(e => { console.error(e); process.exit(1); });
