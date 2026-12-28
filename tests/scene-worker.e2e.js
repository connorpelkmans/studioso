// node tests/scene-worker.e2e.js (Playwright + Chromium): every living theme draws off the page's own thread.
// A scene's data is copied to the drawing worker (src/js/20-scenes.js). Six themes held a function in theirs, which can't be copied:
// they were drawn on the page instead, unnoticed, and the whole app ran at 14 to 39 frames a second while they were worn. The worker now
// makes such data itself, which is only right if a scene comes out the same there. Checks, for every theme's pack, by day and night, on
// a computer, a tablet and a phone:
//   - the scene made in a worker is the very scene made on the page
//   - its engine draws there without an error
// and, in the app, that a theme whose data can't be copied is worn with no drawing on the page.
"use strict";
const http = require("http"), fs = require("fs"), path = require("path"), assert = require("assert");
const {chromium, executablePath} = require("./pw");
const PS = require("./pack-server"), ENT = require("./ent-token-fixture"), root = path.join(__dirname, "..");
const SCENES_JS = fs.readFileSync(path.join(root, "src/js/20-scenes.js"), "utf8");
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
const MIME = {".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".css": "text/css", ".png": "image/png", ".svg": "image/svg+xml", ".webp": "image/webp", ".woff2": "font/woff2"};
const server = http.createServer((q, r) => { let p = decodeURIComponent(new URL(q.url, "http://x").pathname); if (p === "/") p = "/index.html"; const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end("no"); return; } r.writeHead(200, {"content-type": MIME[path.extname(f)] || "application/octet-stream"}); if (p === "/bundle/app.js") { r.end(ENT.patchApp(fs.readFileSync(f, "utf8"))); return; } fs.createReadStream(f).pipe(r); });   // (the app checks the stand-in server's signatures)

// (runs on the page and, as text, in the worker)
function makeAll(L, scs, draw){
  const text = o => JSON.stringify(o, (k, x) => typeof x === "function" ? "function " + x : x), out = {};
  for (const sc of scs) for (const dk of [false, true]) for (const [W, H, desk] of [[1240, 800, true], [820, 1100, true], [390, 780, false]]) {
    const o = out[`${sc} ${dk ? "night" : "day"} ${W}`] = {};
    try {
      const A = {}; L.setAnim(A); const v = L.buildSceneAt(sc, dk, W, H, desk); L.setAnim(null); o.t = text([A, v]);
      if (!draw) { try { structuredClone([A, v]); } catch (e) { o.own = true; } continue; }
      const e = L.ENGINES[sc](A, v, dk), c = [0, 1].map(() => new OffscreenCanvas(W, H).getContext("2d")), f = {s: 1, a: 1};
      e.step(1 / 30, 0, f); e.draw(c[0], c[1], 1 / 30, f); o.drew = true;
    } catch (e) { L.setAnim(null); o.err = String(e && e.message || e); }
  }
  return out;
}

(async () => {
  await new Promise(r => server.listen(0, r)); const base = "http://localhost:" + server.address().port + "/";
  const browser = await chromium.launch({executablePath});
  try {
    const packs = PS.manifest().packs, ids = Object.keys(packs), wrong = [], own = new Set(); let scenes = 0, checked = 0;
    // four pages share the packs out
    await Promise.all([0, 1, 2, 3].map(async k => {
      const p = await browser.newPage();
      for (const id of ids.filter((x, i) => i % 4 === k)) {
        const js = JSON.parse(fs.readFileSync(path.join(root, "theme-packs", id, packs[id].sha + ".json"), "utf8")).js; if (!js) continue;
        const r = await p.evaluate(async ([js, src]) => {
          let L = null, make; window.SBPACK_REG = (id, f) => { make = f; L = f(); }; (0, eval)(js); if (!L || !L.ENGINES) return null;
          const all = (0, eval)("(" + src + ")");
          // (a pack can carry the engine of a theme it borrows from, without that theme's scene)
          const scs = Object.keys(L.ENGINES).filter(s => { try { L.setAnim({}); L.buildSceneAt(s, false, 1240, 800, true); return true; } catch (e) { return !/is not a function/.test(e.message); } finally { L.setAnim(null); } });
          const u = URL.createObjectURL(new Blob(["self.window=self;self.document={createElement:()=>new OffscreenCanvas(1,1)};self.devicePixelRatio=1;self.SBPACK_REG=(id,f)=>{self.LIB=f()};\n", js, "\n;const all=" + src + ";onmessage=e=>postMessage(all(self.LIB,e.data,true))"]));
          const w = new Worker(u), there = await new Promise((y, no) => { w.onmessage = e => y(e.data); w.onerror = e => no(new Error(e.message)); w.postMessage(scs); }); w.terminate(); URL.revokeObjectURL(u);
          // (a new library, and the count of libraries started over, as in the worker: clip shapes are named after both)
          self.SBqn = 0; const here = all(make(), scs, false);
          return {scs, rows: Object.keys(here).map(k => ({k, err: here[k].err || there[k].err || "", same: here[k].t === there[k].t, drew: !!there[k].drew, own: !!here[k].own}))};
        }, [js, makeAll.toString()]);
        if (!r) continue; scenes += r.scs.length;
        for (const x of r.rows) { checked++; if (x.own) own.add(x.k.split(" ")[0]); if (x.err || !x.same || !x.drew) wrong.push(`${id}: ${x.k} ${x.err || (x.same ? "not drawn" : "comes out differently")}`); }
      }
      await p.close();
    }));
    ok(scenes > 90, `found the living themes (${scenes})`);
    ok(!wrong.length, `each is the same scene in the worker, and draws there (${checked} views) ` + wrong.slice(0, 5).join(" | "));
    console.log("   made by the worker itself, not copied: " + [...own].join(", "));
    ok(/pageOnly\.has\(sc\)/.test(SCENES_JS), "a scene the worker can't make is still drawn on the page");

    // In the app: a guest previews a theme whose data can't be copied, and one whose can (each in a browser profile of its own)
    const errs = [], wear = async id => {
      const ctx = await browser.newContext({viewport: {width: 1280, height: 800}, serviceWorkers: "block"});
      await ctx.routeWebSocket(/supabase\.co/, ws => ws.close()); await ctx.route(/supabase\.co|ai\.studyboardapp\.com/, r => r.abort());
      await PS.route(ctx, () => ({kind: "preview", ttl: 300, left: 2}));
      await ctx.addInitScript(() => {
        window.__SB_TEST = true; try { localStorage.setItem("studyboard:paywall-test", "1"); localStorage.setItem("studioso:welcomed", "1"); localStorage.setItem("studioso:sb", '"local"'); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studyboard:tour", "done"); } catch (e) {}
        // how often the page itself draws on one of the scene's canvases
        window.__here = 0; const f = CanvasRenderingContext2D.prototype.clearRect; CanvasRenderingContext2D.prototype.clearRect = function () { if (this.canvas.classList && this.canvas.classList.contains("sc-cv")) window.__here++; return f.apply(this, arguments); };
      });
      const page = await ctx.newPage(); page.on("pageerror", e => errs.push(id + ": " + e.message)); await page.goto(base);
      await page.waitForFunction(() => window.SBPACKS && window.__sbPlanObj && window.__sbPlanObj(), null, {timeout: 30000}); await page.waitForTimeout(2500);
      await page.evaluate(id => { document.querySelectorAll("dialog[open]").forEach(d => d.close()); const b = document.createElement("button"); b.dataset.act = "cp-start"; b.dataset.id = id; document.body.append(b); b.click(); b.remove(); }, id);
      await page.waitForFunction(id => document.documentElement.dataset.skin === id && document.querySelector("#sceneArt canvas") && getComputedStyle(document.querySelector("#sceneArt")).visibility !== "hidden", id, {timeout: 20000});
      await page.waitForTimeout(800); await page.evaluate(() => { document.querySelectorAll("dialog[open]").forEach(d => d.close()); window.__here = 0; });
      const shot = () => page.screenshot({clip: {x: 0, y: 0, width: 1280, height: 800}}), a = await shot(); await page.waitForTimeout(1200);
      const r = {id, moves: !a.equals(await shot()), here: await page.evaluate(() => window.__here)}; await ctx.close(); return r;
    };
    for (const r of await Promise.all(["brazil", "ocean"].map(wear))) { ok(r.moves, `${r.id}: worn, and it moves`); ok(r.here === 0, `${r.id}: none of it is drawn on the page's own thread (${r.here} drawings)`); }
    ok(!errs.length, "no page errors: " + errs.slice(0, 2).join(" | "));
    console.log(`scene-worker: ${n} checks passed`);
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
