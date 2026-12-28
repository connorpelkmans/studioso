// Build Your Look's big preview (src/js/99-shop-home.js stageHtml; its companion: 98-companion.js stageHtml): a scene theme shows a large, sharp still (stills/scene-big/)
// for everyone, and the theme's own animation (SBSCENE.live, src/js/20-scenes.js) once its pack is here; the animation rests
// when the preview is gone
"use strict";
const fs = require("fs"), path = require("path"), http = require("http"), assert = require("assert");
const {chromium, executablePath} = require("./pw");
const csp = require("../scripts/csp"), ENT = require("./ent-token-fixture"), PS = require("./pack-server");
const root = path.join(__dirname, "..");
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };

const server = http.createServer((req, res) => {
  const u = new URL(req.url, "http://x"); let p = decodeURIComponent(u.pathname); if (p === "/") p = "/index.html";
  const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end("no"); return; }
  const mime = {".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".css": "text/css", ".png": "image/png", ".webp": "image/webp", ".woff2": "font/woff2"}[path.extname(f)];
  res.writeHead(200, {"content-type": mime || "application/octet-stream"});
  if (p === "/index.html") { res.end(csp.apply(fs.readFileSync(f, "utf8").replace("const PRO_ENFORCED = true;", "const PRO_ENFORCED = false;"))); return; }
  if (p === "/bundle/app.js") { res.end(ENT.patchApp(fs.readFileSync(f, "utf8").replace("const PRO_ENFORCED = true;", "const PRO_ENFORCED = false;"))); return; }
  fs.createReadStream(f).pipe(res);
});

(async () => {
  await new Promise(r => server.listen(0, r)); const base = "http://localhost:" + server.address().port + "/";
  const browser = await chromium.launch({executablePath});
  try {
    const ctx = await browser.newContext({viewport: {width: 1280, height: 800}, deviceScaleFactor: 2, serviceWorkers: "block"});
    await PS.route(ctx, () => ({kind: "session", ttl: 3600}));
    await ctx.addInitScript(() => {
      try { if (!sessionStorage.getItem("seeded")) { localStorage.setItem("studioso:sb", '"local"'); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studioso:tour", "done"); localStorage.setItem("studioso:welcomed", "1"); sessionStorage.setItem("seeded", "1"); } } catch (e) {}
    });
    const page = await ctx.newPage();
    const errors = []; page.on("pageerror", e => errors.push(String(e && e.message || e)));
    const act = (a, data) => page.evaluate(([a, data]) => { const b = document.createElement("button"); b.dataset.act = a; Object.assign(b.dataset, data || {}); document.body.appendChild(b); b.click(); b.remove(); }, [a, data]);
    await page.goto(base); await page.waitForTimeout(2500);
    await page.evaluate(() => document.querySelectorAll("dialog[open]").forEach(d => d.close()));
    await act("shop"); await page.waitForSelector("dialog[open] .sheet.shop");
    await act("sbh-try", {kind: "skin", id: "ocean"}); await page.waitForSelector(".sbh-stage");

    const still = await page.evaluate(() => { const im = document.querySelector(".sbh-stage .sp-art img"); return im ? im.getAttribute("src") : ""; });
    ok(/^stills\/scene-big\/ocean-[ld]\.webp$/.test(still), "the big preview's still is the large picture: " + still);
    ok(fs.existsSync(path.join(root, still)), "and it's there");

    await page.waitForSelector(".sbh-stage .sc-live canvas", {timeout: 15000});
    const pix = () => page.evaluate(() => { const c = document.querySelector(".sbh-stage .sc-live .sc-a") || document.querySelector(".sbh-stage .sc-live canvas"); return c.toDataURL().length + ":" + c.width; });
    const st = await page.evaluate(() => { const box = document.querySelector(".sbh-stage .sp-art"), el = box.querySelector(".sc-live"), c = el.querySelector("canvas"), r = el.getBoundingClientRect(), b = box.getBoundingClientRect();
      return {cw: c.width, shownW: r.width, covers: r.left <= b.left + 1 && r.right >= b.right - 1 && r.top <= b.top + 1 && r.bottom >= b.bottom - 1, svg: el.querySelectorAll("svg.sc-l").length}; });
    ok(st.svg > 0 && st.covers, "the theme's own scene covers the preview, drawn as shapes: " + JSON.stringify(st));
    ok(st.cw >= st.shownW * 1.9, "its animation is drawn at the screen's pixels (sharp), not stretched: " + JSON.stringify(st));
    const a = await pix(); await page.waitForTimeout(700); const b = await pix();
    ok(a !== b, "and it moves");
    ok(await page.evaluate(() => SBSCENE.previewing()), "while it runs, the board's own scene waits under the Shop (one scene drawn at a time)");

    // a pick redrawn in place keeps the same running scene
    const same = await page.evaluate(() => { window.__lv = document.querySelector(".sbh-stage .sc-live"); return !!window.__lv; });
    await act("sbh-slot", {id: "card"}); await page.waitForTimeout(400);
    ok(same && await page.evaluate(() => { const e = document.querySelector(".sbh-stage .sc-live"); return !e || e === window.__lv; }), "opening a slot doesn't build the scene again");
    // picking a flashcard style or another companion keeps the scene running where it was (it isn't sent back to its start)
    await page.evaluate(() => { const b = [...document.querySelectorAll('.sbh-opt[data-act="sbh-pick"][data-slot="card"]')].find(x => !x.classList.contains("on")); if (b) b.click(); }); await page.waitForTimeout(500);
    await act("sbh-slot", {id: "comp"}); await page.waitForTimeout(300);
    const picked = await page.evaluate(() => { const b = [...document.querySelectorAll('.sbh-opt[data-act="sbh-pick"][data-slot="comp"]')].find(x => !x.classList.contains("on")); if (b) b.click(); return !!b; }); await page.waitForTimeout(500);
    ok(picked && await page.evaluate(() => document.querySelector(".sbh-stage .sc-live") === window.__lv && window.__lv.isConnected), "picking a flashcard style and a companion keeps the same running scene");

    // the recorded loop playing when the pack arrives: the live scene fades in over it (run on as far as the recording), no hard cut
    const sw = await page.evaluate(async () => {
      const box = document.querySelector(".sbh-stage .sp-art"); SBSCENE.liveStop(); box.querySelectorAll(".sc-live").forEach(x => x.remove());
      const v = document.createElement("video"); v.className = "sc-loop on"; Object.defineProperty(v, "paused", {get: () => false}); box.appendChild(v);
      const dk = document.documentElement.dataset.theme === "dark" || matchMedia("(prefers-color-scheme: dark)").matches;
      SBSCENE.live(box, "ocean", dk);
      const el = box.querySelector(".sc-live"), o0 = el && el.style.opacity, v0 = v.isConnected;
      // the whole fade is watched, however late a busy computer starts it: part way through at some moment, the recording still under it
      let mid = 0, vMid = false; const t0 = performance.now(), op = () => +getComputedStyle(el).opacity;
      while (performance.now() - t0 < 6000 && op() < 1) { const o = op(); if (!mid && o > 0 && o < 1) { mid = o; vMid = v.isConnected; } await new Promise(r => requestAnimationFrame(r)); }
      while (performance.now() - t0 < 8000 && v.isConnected) await new Promise(r => setTimeout(r, 50));
      return {o0, v0, mid, vMid, end: getComputedStyle(el).opacity, vEnd: v.isConnected};
    });
    ok(sw.o0 === "0" && sw.v0 && sw.vMid && sw.mid > 0 && sw.mid < 1, "taking over from the recorded loop, the live scene fades in over it: " + JSON.stringify(sw));
    ok(sw.end === "1" && !sw.vEnd, "then the recording is gone: " + JSON.stringify(sw));

    // its companion: drawn big and alive, sharp (its own drawing once the pack is here, else the large still)
    await act("sbh-try", {kind: "comp", id: "ocean-otter"}); await page.waitForTimeout(800);
    const cp = await page.evaluate(() => { const c = document.querySelector(".sbh-st-comp"); if (!c) return null; const b = c.querySelector(".cp-breathe .cp-rig") || c.querySelector(".cp-breathe"), im = c.querySelector("img");
      return {svg: !!c.querySelector("svg.cp-stage-svg"), img: im ? im.getAttribute("src") : "", anim: getComputedStyle(b).animationName, blink: (getComputedStyle(c.querySelector(".cp-eye") || b).animationName || ""), w: c.getBoundingClientRect().width}; });
    ok(cp && cp.w > 60 && (cp.svg || /^stills\/comp-big\//.test(cp.img)), "Build Your Look's companion is its drawing or the large still: " + JSON.stringify(cp));
    ok(cp.anim === "cpBreathe" || cp.anim === "cpFloat", "and it breathes or floats: " + cp.anim);
    ok(!cp.svg || cp.blink === "cpa-blink", "and a drawing blinks: " + cp.blink);
    const smalls = fs.readdirSync(path.join(root, "stills/comp")), bigs = new Set(fs.readdirSync(path.join(root, "stills/comp-big")));
    ok(smalls.length && smalls.every(f => bigs.has(f)), "every companion still has a large one (scripts/theme-stills.js)");
    // gone with the preview
    await act("sbh-go", {id: "home"}); await page.waitForTimeout(600);
    ok(await page.evaluate(() => !document.querySelector(".sc-live") && !SBSCENE.previewing()), "leaving Build Your Look stops the preview's scene, and the board's goes on");
    // on a phone (where any sheet pauses the board's scene) the preview still moves
    const ph = await browser.newContext({viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true, deviceScaleFactor: 3, serviceWorkers: "block"});
    await PS.route(ph, () => ({kind: "session", ttl: 3600}));
    await ph.addInitScript(() => { try { localStorage.setItem("studioso:sb", '"local"'); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studioso:tour", "done"); localStorage.setItem("studioso:welcomed", "1"); } catch (e) {} });
    const pp = await ph.newPage(); pp.on("pageerror", e => errors.push(String(e && e.message || e)));
    await pp.goto(base); await pp.waitForTimeout(2500);
    await pp.evaluate(() => { document.querySelectorAll("dialog[open]").forEach(d => d.close()); const b = document.createElement("button"); b.dataset.act = "sbh-try"; b.dataset.kind = "skin"; b.dataset.id = "ocean"; document.body.appendChild(b); const s = document.createElement("button"); s.dataset.act = "shop"; document.body.appendChild(s); s.click(); b.click(); });
    await pp.waitForSelector(".sbh-stage .sc-live canvas", {timeout: 15000});
    const pa = await pp.evaluate(() => document.querySelector(".sbh-stage .sc-live canvas").toDataURL().length); await pp.waitForTimeout(700);
    ok(pa !== await pp.evaluate(() => document.querySelector(".sbh-stage .sc-live canvas").toDataURL().length), "phone: the preview's scene moves under the Shop's sheet");
    await ph.close();
    // a theme this account can't have: its recorded loop plays over the still (stills/loop/, scripts/theme-loops.js)
    const nc = await browser.newContext({viewport: {width: 1280, height: 800}, serviceWorkers: "block"});
    await PS.route(nc, () => ({status: 403, why: "pro"}));
    await nc.addInitScript(() => { window.__SB_TEST = true; try { localStorage.setItem("studioso:sb", '"local"'); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studioso:tour", "done"); localStorage.setItem("studioso:welcomed", "1"); } catch (e) {} });
    const np = await nc.newPage(); np.on("pageerror", e => errors.push(String(e && e.message || e)));
    await np.goto(base); await np.waitForTimeout(2500);
    const open = id => np.evaluate(id => { document.querySelectorAll("dialog[open]").forEach(d => d.close()); const s = document.createElement("button"); s.dataset.act = "shop"; document.body.appendChild(s); s.click(); s.remove(); const b = document.createElement("button"); b.dataset.act = "sbh-try"; b.dataset.kind = "skin"; b.dataset.id = id; document.body.appendChild(b); b.click(); b.remove(); }, id);
    // the recordings are H.264 MP4s (High profile, level 3.1). Chrome, Edge and Safari play them; Playwright's own Chromium (the browser
    // in CI) has no H.264, like some Linux builds of Chromium, and there the video fails to load, is taken away, and the still stays
    const h264 = await np.evaluate(() => !!document.createElement("video").canPlayType('video/mp4; codecs="avc1.64001F"'));
    await np.evaluate(() => { window.__vSeen = 0; new MutationObserver(m => m.forEach(r => r.addedNodes.forEach(x => { if (x.nodeName === "VIDEO") window.__vSeen++; }))).observe(document.body, {childList: true, subtree: true}); });
    await open("ocean");
    if (h264) {
      await np.waitForSelector(".sbh-stage video.sc-loop.on", {timeout: 15000});
      const v1 = await np.evaluate(() => { const v = document.querySelector(".sbh-stage video.sc-loop"); return {src: v.getAttribute("src"), t: v.currentTime, muted: v.muted, loop: v.loop, live: !!document.querySelector(".sbh-stage .sc-live")}; });
      await np.waitForTimeout(800);
      const t2 = await np.evaluate(() => document.querySelector(".sbh-stage video.sc-loop").currentTime);
      ok(/^stills\/loop\/ocean-[ld]\.mp4$/.test(v1.src) && v1.muted && v1.loop && !v1.live && t2 > v1.t, "without the theme's pack, its recorded loop plays (muted, looping): " + JSON.stringify(v1));
      await np.evaluate(() => { window.__v = document.querySelector(".sbh-stage video.sc-loop"); const b = document.createElement("button"); b.dataset.act = "sbh-slot"; b.dataset.id = "card"; document.body.appendChild(b); b.click(); b.remove(); }); await np.waitForTimeout(400);
      ok(await np.evaluate(() => document.querySelector(".sbh-stage video.sc-loop") === window.__v && !window.__v.paused), "a pick redrawing the preview keeps the same video playing");
    } else {
      console.log("# this browser can't play H.264, so the recorded loop can't play here: checking that the still stays instead");
      await np.waitForFunction(() => window.__vSeen > 0 && !!document.querySelector(".sbh-stage .sp-art") && !document.querySelector(".sbh-stage video"), null, {timeout: 15000});
      await np.waitForTimeout(400);
      ok(await np.evaluate(() => !document.querySelector(".sbh-stage video") && !document.querySelector(".sbh-stage .sc-live") && !!document.querySelector(".sbh-stage .sp-art img")), "without the theme's pack, in a browser that can't play the recording it's tried, taken away, and the still stays");
    }
    // with animations off, the still alone
    await np.evaluate(() => { const b = document.createElement("button"); b.dataset.act = "sbh-go"; b.dataset.id = "home"; document.body.appendChild(b); b.click(); b.remove(); });
    await np.evaluate(() => { window.__sbSync.state.settings.style = Object.assign({}, window.__sbSync.state.settings.style, {motion: false}); });
    await open("ocean"); await np.waitForTimeout(1200);
    ok(await np.evaluate(() => !document.querySelector(".sbh-stage video.sc-loop") && !!document.querySelector(".sbh-stage .sp-art img")), "with Background Animations off it's the still");
    await nc.close();
    ok(!errors.length, "no page errors " + errors.join(" | "));
  } finally { await browser.close(); server.close(); }
  console.log(`look-live.e2e.js: ${n} checks passed`);
})().catch(e => { console.error(e); process.exit(1); });
