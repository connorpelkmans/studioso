#!/usr/bin/env node
// node scripts/theme-stills.js
// The still pictures the app shows of Pro content it doesn't carry (THEME-PACKS.md): each Pro theme's scene, light and dark
// (stills/scene/<theme>-l.webp, -d.webp, in the Style Shop), and each Pro companion (stills/comp/<id>.webp, in the lists and in
// place of a companion whose theme's pack isn't here). Made from the packs themselves (scripts/theme-packs.js) by the app's own
// drawing code, in a browser (Playwright, as the tests use). Run it after changing a scene or a companion, and commit stills/.
"use strict";
/* global window, document, Image, SBPACKS, SBSCENE, __sbComp */   // page.evaluate code runs in the browser
const fs = require("fs"), path = require("path"), http = require("http");
const root = path.join(__dirname, "..");
const {chromium, executablePath} = require("../tests/pw");
const ENT = require("../tests/ent-token-fixture"), PS = require("../tests/pack-server");
require("./app-files").build();
const OUT = path.join(root, "stills");
// how many seconds into a scene its picture is taken, where two isn't the best moment (fireworks need to be up)
const AT = {newyear: 3.2, lunarnewyear: 3.8, july4: 5};
const MIME = {".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".css": "text/css", ".png": "image/png", ".svg": "image/svg+xml", ".webp": "image/webp", ".woff2": "font/woff2"};

(async () => {
  const server = http.createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url, "http://x").pathname); if (p === "/") p = "/index.html";
    const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end("no"); return; }
    res.writeHead(200, {"content-type": MIME[path.extname(f)] || "application/octet-stream"});
    if (p === "/bundle/app.js") { res.end(ENT.patchApp(fs.readFileSync(f, "utf8"))); return; }
    if (p === "/index.html") { res.end(require("./csp").apply(require("./app-files").stamp(fs.readFileSync(f, "utf8")))); return; }
    fs.createReadStream(f).pipe(res);
  });
  await new Promise(r => server.listen(0, r));
  const browser = await chromium.launch({executablePath});
  let scenes = 0, comps = 0;
  try {
    // (the scenes are photographed on a page of their own, at more than twice the size they're shown, then scaled down: crisp edges)
    const open = async deviceScaleFactor => {
    const ctx = await browser.newContext({viewport: {width: 1200, height: 800}, deviceScaleFactor});
    await ctx.addInitScript(() => { window.__SB_TEST = true; try { localStorage.setItem("studyboard:early", JSON.stringify({uid: null, d: {member: true, founder: true}, at: 0})); localStorage.setItem("studioso:welcomed", "1"); localStorage.setItem("studioso:sb", '"local"'); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studyboard:tour", "done"); localStorage.setItem("studyboard:theme-access", JSON.stringify({on: true})); } catch (e) {} });
    await ctx.route(/supabase\.co\/(?!functions\/v1\/theme-pack|storage)/, r => r.abort());
    await PS.route(ctx, () => ({kind: "session", ttl: 3600}));
    // (the Founder and Early Supporter themes are in the app only for their members: this page is shown them, as one,
    // with their sample numbers in the scenes, 20-scenes-visible.js)
    const page = await ctx.newPage();
    await page.goto(`http://localhost:${server.address().port}/`);
    await page.waitForFunction(() => window.SBPACKS && window.SBSCENE && SBSCENE.liveStep && window.__sbComp, null, {timeout: 30000});
    return page;
    };
    const page = await open(1), shot = await open(2.4);
    // The scene as it plays, two seconds in, everything its animation draws included (Birthday's cake, Civics' crowd), as the
    // moving previews start (scripts/theme-loops.js)
    await page.exposeFunction("shootScene", async (id, dk) => {
      // (New Year's billboard counts down by the device's clock: the picture shows it celebrating, as the moving preview does)
      if (id === "newyear") await shot.clock.setFixedTime(new Date(new Date().getFullYear() + 1, 0, 1, 12));
      await shot.evaluate(async ([id, dk, at]) => {
        await SBPACKS.want(id); document.querySelectorAll("dialog[open]").forEach(d => d.close());
        let b = document.getElementById("stillBox"); if (!b) { b = document.createElement("div"); b.id = "stillBox"; document.body.appendChild(b); }
        b.style.cssText = "position:fixed;left:0;top:0;width:960px;height:600px;overflow:hidden;z-index:2147483647;background:#000"; b.innerHTML = "";
        SBSCENE.liveStop(); SBSCENE.live(b, id, !!dk, {manual: true});
        for (let i = 0; i < at * 24; i++) SBSCENE.liveStep(1 / 24);
        await Promise.all([...b.querySelectorAll("img")].map(im => im.decode().catch(() => {})));
      }, [id, dk, +process.env.AT || AT[id] || 2]);
      return "data:image/png;base64," + (await shot.screenshot({clip: {x: 0, y: 0, width: 960, height: 600}})).toString("base64");
    });
    const ids = Object.keys(PS.manifest().packs).filter(id => id !== "sfx" && (!process.env.ONLY || process.env.ONLY.split(",").includes(id)));
    ids.sort((a, b) => (a === "newyear") - (b === "newyear"));   // (last: its page's clock stays fixed after)
    fs.mkdirSync(path.join(OUT, "scene"), {recursive: true}); fs.mkdirSync(path.join(OUT, "comp"), {recursive: true}); fs.mkdirSync(path.join(OUT, "scene-big"), {recursive: true}); fs.mkdirSync(path.join(OUT, "comp-big"), {recursive: true});
    for (const id of ids) {
      const got = await page.evaluate(async id => {
        if (!(await SBPACKS.want(id))) return {err: "no pack"};
        // an SVG (data URL or text) drawn on a canvas, as WebP
        const pic = async (src, w, h) => { const im = new Image(); im.src = src; await im.decode(); const cv = document.createElement("canvas"); cv.width = w; cv.height = h; const g = cv.getContext("2d"); g.imageSmoothingQuality = "high"; g.drawImage(im, 0, 0, w, h); return cv.toDataURL("image/webp", 0.82); };
        const out = {scene: {}, big: {}, comp: {}, compBig: {}};
        if (SBSCENE.has(id)) for (const dk of [0, 1]) {
          if (!SBSCENE.svg(id, !!dk, 960, 600)) return {err: "no scene"};
          // from the scene as it plays (below), and a large one for the preview drawn big (Build Your Look), sharp on a phone's or a laptop's screen
          const url = await window.shootScene(id, dk), k = id + "-" + (dk ? "d" : "l"); out.scene[k] = await pic(url, 480, 300); out.big[k] = await pic(url, 1152, 720);
        }
        await new Promise(r => setTimeout(r, 50));   // the companions are drawn in full once their pack is here
        const t = __sbComp.themes().find(x => x.theme === id);
        if (t) for (const c of t.ids) { if (__sbComp.stub(c)) return {err: "still a stub: " + c}; out.comp[c] = await pic(__sbComp.still(c), 208, 208);
          // and a large one for Build Your Look, where the companion is drawn big (stills/comp-big)
          out.compBig[c] = await pic(__sbComp.still(c), 560, 560); }
        return out;
      }, id);
      if (got.err) throw new Error(id + ": " + got.err);
      for (const [k, v] of Object.entries(got.scene)) { fs.writeFileSync(path.join(OUT, "scene", k + ".webp"), Buffer.from(v.split(",")[1], "base64")); scenes++; }
      for (const [k, v] of Object.entries(got.big)) fs.writeFileSync(path.join(OUT, "scene-big", k + ".webp"), Buffer.from(v.split(",")[1], "base64"));
      for (const [k, v] of Object.entries(got.compBig)) fs.writeFileSync(path.join(OUT, "comp-big", k + ".webp"), Buffer.from(v.split(",")[1], "base64"));
      for (const [k, v] of Object.entries(got.comp)) { fs.writeFileSync(path.join(OUT, "comp", k + ".webp"), Buffer.from(v.split(",")[1], "base64")); comps++; }
    }
    console.log(`theme-stills: wrote ${scenes} scene pictures and ${comps} companion pictures to stills/`);
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
