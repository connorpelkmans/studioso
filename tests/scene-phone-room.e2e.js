// node tests/scene-phone-room.e2e.js: on a phone a theme's scene is drawn right down to the screen's edge, behind the floating tab
// bar, with what matters in it (Christmas's snowman, Easter's basket) standing above the bar; and a scene with something hanging
// at the top (lanterns, lights) starts just under the header. SHOT=<folder> saves a picture of each.
const http = require("http"), fs = require("fs"), path = require("path"), assert = require("assert");
const {chromium, executablePath} = require("./pw");
const PS = require("./pack-server"), ENT = require("./ent-token-fixture");
const root = path.join(__dirname, "..");
const MIME = {".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".png": "image/png", ".css": "text/css", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".webp": "image/webp", ".jpg": "image/jpeg"};
const server = http.createServer((req, res) => { let p = decodeURIComponent(new URL(req.url, "http://x").pathname); if (p === "/") p = "/index.html"; const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end("no"); return; } res.writeHead(200, {"content-type": MIME[path.extname(f)] || "application/octet-stream"}); if (f === path.join(root, "bundle", "app.js")) { res.end(ENT.patchApp(fs.readFileSync(f, "utf8"))); return; } fs.createReadStream(f).pipe(res); });
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
(async () => {
  await new Promise(r => server.listen(0, r));
  const b = await chromium.launch({executablePath});
  try {
    const ctx = await b.newContext({viewport: {width: 402, height: 874}, isMobile: true, hasTouch: true, serviceWorkers: "block"});
    // The scenes come as a server pack (THEME-PACKS.md), from the test pack server; their grants are signed with the tests' key
    await PS.route(ctx, () => ({kind: "session", ttl: 3600}));
    await ctx.addInitScript(() => { window.__SB_TEST = true; try { if (!localStorage.getItem("coursework:v2")) { localStorage.setItem("studioso:sb", '"local"'); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studioso:welcomed", "1"); localStorage.setItem("studyboard:tour", "done"); localStorage.setItem("coursework:v2", JSON.stringify({v: 2, updated: 1, settings: {}, courses: [], tasks: [], notes: []})); } } catch (e) {} });
    const page = await ctx.newPage(); const errs = []; page.on("pageerror", e => errs.push(e.message));
    await page.goto("http://localhost:" + server.address().port + "/"); await page.waitForFunction(() => window.__sbSync); await page.waitForTimeout(800);
    const wear = async (id, dark) => {
      await page.evaluate(([id, dark]) => { const st = window.__sbSync.state; st.settings.style = Object.assign({}, st.settings.style || {}, {skin: id}); st.settings.theme = dark ? "dark" : "light"; localStorage.setItem("studyboard:skin", id); localStorage.setItem("coursework:v2", JSON.stringify(st)); }, [id, dark]);
      await page.reload(); await page.waitForFunction(() => window.__sbSync && window.__sbPlanObj);
      // the iPhone's status bar, which this browser doesn't have
      await page.addStyleTag({content: ":root{--sc-sat:59px}header.top{padding-top:53px!important}"});
      await page.evaluate(() => { document.querySelectorAll("#sceneArt").forEach(x => x.remove()); window.__sbPlanObj().isPro = () => true; window.__sbSync.render(); window.dispatchEvent(new Event("resize")); });
      await page.waitForFunction(() => document.querySelector("#sceneArt .sc-in svg"), null, {timeout: 30000}); await page.waitForTimeout(1500);
      if (process.env.SHOT) await page.screenshot({path: path.join(process.env.SHOT, id + (dark ? "-dark" : "") + ".png")});
      return page.evaluate(() => {
        const box = s => { const e = document.querySelector(s); return e && e.getBoundingClientRect(); }, a = document.getElementById("sceneArt"), R = a.getBoundingClientRect(), i = box("#sceneArt .sc-in");
        // the near layer is exactly the scene's own size: where it ends is where the scene ends
        const near = [...a.querySelectorAll(".sc-in > svg")].pop().getBoundingClientRect(), c = box("#sceneArt canvas");
        return {fade: getComputedStyle(document.documentElement).getPropertyValue("--sb-top-c").trim(), full: R.top === 0 && R.height === innerHeight, top: i.top, bottom: near.bottom, canvas: c ? c.bottom : innerHeight, nav: box("nav.tabs").top, head: box("header.top").bottom, h: innerHeight};
      });
    };
    for (const [id, hangs] of (process.env.IDS ? process.env.IDS.split(",").map(x => [x, null]) : [["xmas", true], ["lunarnewyear", true], ["easter", false]])) {
      const g = await wear(id); if (hangs === null) { console.log(id, JSON.stringify(g)); continue; }
      ok(g.full && Math.abs(g.canvas - g.h) < 1, id + ": the scene still fills the whole screen " + JSON.stringify(g));
      ok(Math.abs(g.bottom - g.h) < 2, id + ": its own artwork reaches the bottom of the screen, behind the tab bar");
      ok(hangs ? g.top > g.head - 20 && g.top <= g.head : g.top === 0, id + (hangs ? ": it starts just under the header, so what hangs there shows" : ": nothing hangs in it, so it starts at the top"));
      if (id === "easter") ok(/^rgb\((\d+), (\d+), (\d+)\)$/.test(g.fade) && +RegExp.$3 > +RegExp.$2, "the fade behind the status bar is the sky's colour, not the ground's: " + g.fade);
    }
    ok(!errs.length, "no page errors " + errs.join(" | "));
    console.log("\nscene-phone-room.e2e: " + n + " checks passed");
  } finally { await b.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
