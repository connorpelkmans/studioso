// node tests/phone-keyboard.e2e.js: typing on a phone. With the on-screen keyboard up (simulated by shrinking the visual
// viewport like iOS does), sheets sit above it and the bottom bars step aside; in the companion chat the profile card slides
// up into a slim title bar while you type (the live companion fades out) and slides back when you're done.
const http = require("http"), fs = require("fs"), path = require("path"), assert = require("assert");
const {chromium, executablePath} = require("./pw");
const root = path.join(__dirname, ".."), KB = 336;
const server = http.createServer((req, res) => { const u = new URL(req.url, "http://x"); let p = decodeURIComponent(u.pathname); if (p === "/") p = "/index.html"; const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; } const mime = {".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json"}; res.writeHead(200, {"content-type": mime[path.extname(f)] || "application/octet-stream"}); fs.createReadStream(f).pipe(res); });
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
(async () => {
  await new Promise(r => server.listen(0, r));
  const b = await chromium.launch({executablePath});
  try {
    const ctx = await b.newContext({viewport: {width: 402, height: 874}, isMobile: true, hasTouch: true});
    const seed = {v: 2, updated: 1, settings: {}, courses: [], tasks: [], notes: []};
    await ctx.addInitScript(s => { window.__SB_TEST = true; window.__SB_ADULT = true; try { if (!localStorage.getItem("coursework:v2")) { localStorage.setItem("coursework:v2", JSON.stringify(s)); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studioso:welcomed", "1"); localStorage.setItem("studioso:sb", JSON.stringify("local")); localStorage.setItem("studyboard:tour", "done"); localStorage.setItem("studyboard:aiKeys", JSON.stringify({gemini: "AIzaTESTTESTTESTTESTTESTTEST12345"})); localStorage.setItem("studyboard:aiConsent", JSON.stringify({gemini: {v: 1, at: 1}})); localStorage.setItem("studyboard:comp:chats", JSON.stringify([{id: "ch1", title: "Grades", at: Date.now(), msgs: [{q: "How am I doing?", at: 1, a: {answer: Array.from({length: 30}, (_, i) => "Line " + (i + 1) + " of a long answer.").join("\\n\\n"), sources: ["Course Grades: BSNC 1055", "Notes"], followUps: [], actions: []}}]}])); } } catch (e) {} }, seed);
    await ctx.addInitScript(KB => { let open = false; const vv = window.visualViewport; Object.defineProperty(vv, "height", {configurable: true, get: () => innerHeight - (open ? KB : 0)}); window.__kb = on => { open = on; vv.dispatchEvent(new Event("resize")); }; }, KB);
    const page = await ctx.newPage(); const errs = []; page.on("pageerror", e => errs.push(e.message));
    await page.goto("http://localhost:" + server.address().port + "/"); await page.waitForFunction(() => window.__sbSync); await page.waitForTimeout(500);
    const vis = sel => page.evaluate(sel => { const e = document.querySelector(sel); return !!e && getComputedStyle(e).visibility !== "hidden"; }, sel);

    // a sheet with the keyboard up
    await page.evaluate(() => { window.__sbSync.ui.tab = "tasks"; window.__sbSync.render(); });
    await page.click("#fab"); await page.waitForSelector("dialog#dlg[open] input");
    await page.evaluate(() => { document.querySelector("dialog#dlg[open] input").focus(); window.__kb(true); }); await page.waitForTimeout(700);
    const d = await page.evaluate(() => { const r = document.getElementById("dlg").getBoundingClientRect(); return {top: r.top, bottom: r.bottom, vh: visualViewport.height}; });
    ok(d.bottom <= d.vh + 1 && d.top >= 0, "the New Task sheet sits fully above the keyboard: " + JSON.stringify(d));
    ok(!(await vis("nav.tabs")) && !(await vis("#fab")), "the tab bar and the add button step aside while the keyboard is up");
    await page.evaluate(() => { window.__kb(false); document.getElementById("dlg").close(); }); await page.waitForTimeout(200);
    ok(await vis("nav.tabs"), "and come back when it closes");

    // the companion chat: opening its tab never flashes the small title-bar face (the page's fade-in used to show it briefly)
    await page.evaluate(() => { window.__miniSeen = 0; const t0 = performance.now(), look = () => { const f = document.querySelector(".cpt3-mini > :first-child"); if (f && !document.documentElement.classList.contains("cpt-typing")) window.__miniSeen = Math.max(window.__miniSeen, Number(getComputedStyle(f).opacity)); if (performance.now() - t0 < 900) requestAnimationFrame(look); }; requestAnimationFrame(look); });
    // on a phone the companion sits in the tab bar in the Companion tab's place (body.cp-docked): tapping it opens the tab
    await page.tap(await page.evaluate(() => document.body.classList.contains("cp-docked")) ? "#compFront .cp-hit" : 'nav.tabs [data-tab="companion"]'); await page.waitForSelector("#cptIn"); await page.waitForTimeout(900);
    ok(await page.evaluate(() => window.__miniSeen) === 0, "opening the Companion tab, the small title-bar face stays hidden (" + await page.evaluate(() => window.__miniSeen) + ")");
    const card = () => page.evaluate(() => { const h = document.querySelector(".cpt-head.cpt3"), f = document.querySelector(".cpt-face-slot").getBoundingClientRect(), log = document.getElementById("cptLog");
      const sp = [...document.querySelectorAll("[data-px]")].map(e => e.getBoundingClientRect()).find(r => r.width > 30);
      const fr = document.querySelector(".cp-front"); return {h: Math.round(h.getBoundingClientRect().height), mini: getComputedStyle(document.querySelector(".cpt3-mini b")).opacity, sprite: fr ? getComputedStyle(fr).opacity : "1", log: Math.round(log.getBoundingClientRect().height), tabs: getComputedStyle(document.querySelector(".cpt3-tabs")).opacity, off: sp ? Math.round(Math.hypot(sp.left + sp.width / 2 - (f.left + f.width / 2), sp.top + sp.height / 2 - (f.top + f.height / 2))) : null}; });
    await page.evaluate(() => { window.__sbSync.ui.cpt.id = "ch1"; window.__sbSync.render(); }); await page.waitForTimeout(400);
    const top = await page.evaluate(() => { const log = document.getElementById("cptLog"), q = [...log.querySelectorAll(".cpt-q")].pop(); return {d: Math.round(q.getBoundingClientRect().top - log.getBoundingClientRect().top), st: log.scrollTop, max: log.scrollHeight - log.clientHeight}; });
    ok(top.d >= 0 && top.d < 40 && top.st < top.max - 100, "a long answer opens at its start, its question at the top of the chat: " + JSON.stringify(top));
    const src = await page.evaluate(() => { const d = document.querySelector(".cpt-a details.cpt-srcd"); return d ? {open: d.open, label: d.querySelector("summary").textContent.trim(), chips: d.querySelectorAll(".chip").length} : null; });
    ok(src && !src.open && src.label === "Looked at 2 things" && src.chips === 2, "what it looked at sits in a closed dropdown: " + JSON.stringify(src));
    await page.evaluate(() => { window.__sbSync.ui.cpt.id = null; window.__sbSync.render(); }); await page.waitForTimeout(500);
    const before = await card();
    await page.focus("#cptIn"); await page.evaluate(() => window.__kb(true)); await page.waitForTimeout(600);
    const typing = await card();
    ok(await page.evaluate(() => document.documentElement.classList.contains("cpt-typing")), "typing in the chat box folds the profile card");
    ok(typing.h <= 60 && typing.tabs === "0" && typing.mini === "1", "the card becomes a slim title bar with the companion's face and name: " + before.h + "px -> " + typing.h + "px");
    ok(typing.sprite === "0", "the big live companion fades out meanwhile");
    const ib = await page.evaluate(() => document.getElementById("cptIn").getBoundingClientRect().bottom);
    ok(ib <= 874 - KB, "the chat box is above the keyboard (" + Math.round(ib) + " <= " + (874 - KB) + ")");
    await page.evaluate(() => { document.getElementById("cptIn").blur(); window.__kb(false); }); await page.waitForTimeout(1100);
    const after = await card();
    ok(!(await page.evaluate(() => document.documentElement.classList.contains("cpt-typing"))) && Math.abs(after.h - before.h) <= 2, "done typing, the card unfolds again (" + after.h + "px)");
    ok(after.off !== null && after.off <= 8 && after.sprite === "1" && after.mini === "0", "with the companion back in its circle (" + after.off + "px off)");
    // a page redraw right as the keyboard closes still opens the card smoothly, with the circle growing back down into place
    await page.focus("#cptIn"); await page.evaluate(() => window.__kb(true)); await page.waitForTimeout(700);
    // The unfold is a soft ease-in-out over 520ms (UNFOLD in 101-phone-v2.js), so 150ms in, after a heavy redraw, the card has
    // only just started to move. Watch it frame by frame instead: it must not be open yet at 150ms, and it must pass through
    // the middle on its way (a jump straight to full height never would)
    const mid = await page.evaluate(full => new Promise(res => { const out = {frames: []}, t0 = performance.now(); let left = 2; const fin = () => { if (!--left) res(out); };
      document.getElementById("cptIn").blur(); window.__kb(false); window.__sbSync.render();
      const look = () => { const h = Math.round(document.querySelector(".cpt-head.cpt3").getBoundingClientRect().height); out.frames.push(h); if (h < full - 2 && performance.now() - t0 < 3000) requestAnimationFrame(look); else fin(); }; requestAnimationFrame(look);
      setTimeout(() => { const h = document.querySelector(".cpt-head.cpt3"), ring = document.querySelector(".cpt3-ring"); Object.assign(out, {h: Math.round(h.getBoundingClientRect().height), heightMoving: h.getAnimations().some(a => a.transitionProperty === "height"), ringMoving: ring.getAnimations().length > 0, fly: !!document.querySelector(".cpt3-fly")}); fin(); }, 150); }), before.h);
    const between = mid.frames.filter(h => h > 70 && h < before.h - 20);
    ok(mid.h < before.h - 20 && mid.heightMoving && between.length > 0, "after a redraw the card is still opening, not popped open (" + mid.h + "px of " + before.h + " at 150ms; frames " + mid.frames.join(",") + ")");
    ok(mid.ringMoving && mid.fly, "and the circle, carrying the face, is on its way back down from the title bar");
    await page.waitForTimeout(700);
    ok(await page.evaluate(() => !document.querySelector(".cpt3-fly")), "the face copy is gone once it lands");
    // unfolding again, watched frame by frame: the copy matches the live companion's size, and the two are never both fully shown
    await page.focus("#cptIn"); await page.evaluate(() => window.__kb(true)); await page.waitForTimeout(700);
    const w = await page.evaluate(() => new Promise(res => { const out = {both: 0, sizes: []}; document.getElementById("cptIn").blur(); window.__kb(false); const t0 = performance.now(), look = () => {
      const c = document.querySelector(".cpt3-fly"), f = document.querySelector(".cp-front"), sp = document.querySelector(".cp-front .cp");
      const co = c ? +getComputedStyle(c).opacity : 0, fo = f ? +getComputedStyle(f).opacity : 0;
      if (co > 0.6 && fo > 0.6) out.both++;
      // "just before": the last 140ms of the circle's 520ms trip, counted on its own clock (it starts on the first frame after
      // the keyboard closes, which on a slow machine is well after t0), or after it has landed while the copy is still up
      const rg = document.querySelector(".cpt3-ring"), ra = rg && rg.getAnimations().find(x => !("transitionProperty" in x) && !("animationName" in x));
      if (c && sp && (ra ? ra.currentTime > 380 : performance.now() - t0 > 380)) { const a = c.getBoundingClientRect(), b = sp.getBoundingClientRect(); out.sizes.push(Math.round(a.width - b.width) + "/" + Math.round((a.top + a.height / 2) - (b.top + b.height / 2))); }
      if (performance.now() - t0 < 1100) requestAnimationFrame(look); else res(out); }; requestAnimationFrame(look); }));
    // the copy is the live companion as it is (same eyes and pose), hovering in step with it
    await page.focus("#cptIn"); await page.evaluate(() => window.__kb(true)); await page.waitForTimeout(700);
    const same = await page.evaluate(() => new Promise(res => { document.getElementById("cptIn").blur(); window.__kb(false); setTimeout(() => {
      const c = document.querySelector(".cpt3-fly .cp-copy"), l = document.querySelector(".cp-front .cp"); if (!c || !l) { res(null); return; }
      const sv = e => e.querySelector("svg"), a1 = l.querySelector(".cp-breathe .cp-rig").getAnimations()[0], a2 = c.querySelector(".cp-breathe .cp-rig").getAnimations()[0];
      res({eyes: sv(c).getAttribute("data-e") === sv(l).getAttribute("data-e"), pose: c.className.replace(" cp-copy", "") === l.className, phase: a1 && a2 ? Math.round(Math.abs(a1.currentTime - a2.currentTime)) : -1});
    }, 200); }));
    ok(same && same.eyes && same.pose, "the circle carries the live companion as it is (same eyes and pose): " + JSON.stringify(same));
    ok(same && same.phase >= 0 && same.phase < 60, "and it hovers in step with it, so the swap doesn't restart the hover (" + (same && same.phase) + " ms apart)");
    await page.waitForTimeout(700);
    ok(w.both <= 2, "the live companion and the face copy are never both fully shown (" + w.both + " frames)");
    ok(w.sizes.length && w.sizes.every(d => d.split("/").every(v => Math.abs(+v) <= 8)), "just before they swap, the copy is the live companion's size and in its spot (size/offset): " + w.sizes.join(","));
    // a short screen: the starter questions stay stacked, not a sideways row
    await page.evaluate(() => { window.__sbSync.ui.cpt.id = null; window.__sbSync.render(); }); await page.setViewportSize({width: 402, height: 640}); await page.waitForTimeout(400);
    ok(await page.evaluate(() => { const c = document.querySelector(".cpt-empty .cpt-chips"); return !c || getComputedStyle(c).flexWrap !== "nowrap"; }), "on a short screen the suggestions still stack");
    await page.setViewportSize({width: 402, height: 874}); await page.waitForTimeout(300);
    ok(await page.evaluate(() => getComputedStyle(document.getElementById("view")).transitionProperty.includes("height")), "the chat area resizes on the same curve as the card");
    ok(!errs.length, "no page errors " + errs.join(" | "));
    await ctx.close();
    console.log("\nphone-keyboard.e2e: " + n + " checks passed");
  } finally { await b.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
