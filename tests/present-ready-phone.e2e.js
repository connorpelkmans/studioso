// node tests/present-ready-phone.e2e.js (Playwright + Chromium): on a phone, the "Ready When You Are" card before a rehearsal has a
// way out (a close button: the bar with End is under it), starts below the top (the Dynamic Island cut its title off), and
// a card taller than the screen scrolls from its own top; its close X is centred in its circle; the card scrolls inside itself so
// nothing shows under the play bar; and in light mode the stage is light (it was always dark)
const http = require("http"), fs = require("fs"), path = require("path"), assert = require("assert");
const {chromium, executablePath} = require("./pw");
const root = path.join(__dirname, ".."), FX = path.join(__dirname, "fixtures");
const MIME = {".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".png": "image/png", ".css": "text/css", ".svg": "image/svg+xml", ".webp": "image/webp", ".woff2": "font/woff2", ".mjs": "text/javascript", ".wasm": "application/wasm"};
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, "http://x").pathname); if (p === "/") p = "/index.html";
  const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end("no"); return; }
  res.writeHead(200, {"content-type": MIME[path.extname(f)] || "application/octet-stream"}); fs.createReadStream(f).pipe(res);
});
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
const SEED = {v: 2, updated: 1, tasks: [], files: [], notes: [], events: [], decks: [], settings: {}, courses: [{id: "c1", name: "Composition", code: "ENGL 102", color: "#7A4FD6"}]};
(async () => {
  await new Promise(r => server.listen(0, r));
  const b = await chromium.launch({executablePath});
  try {
    const ctx = await b.newContext({viewport: {width: 390, height: 664}, hasTouch: true, isMobile: true, serviceWorkers: "block"});
    await ctx.addInitScript(s => { window.__SB_TEST = true; localStorage.setItem("studioso:sb", '"local"'); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studyboard:tour", "done"); localStorage.setItem("studioso:welcomed", "1"); if (!localStorage.getItem("coursework:v2")) localStorage.setItem("coursework:v2", JSON.stringify(s)); }, SEED);
    const p = await ctx.newPage(); const errs = []; p.on("pageerror", e => errs.push(e.message));
    await p.goto("http://127.0.0.1:" + server.address().port + "/index.html");
    await p.waitForFunction(() => window.__sbSync && window.SBPRESENT && document.readyState === "complete", null, {timeout: 30000}); await p.waitForTimeout(800);
    await p.evaluate(() => { const S = window.__sbSync; document.querySelectorAll("dialog[open]").forEach(d => d.close()); S.ui.tab = "flashcards"; S.render(); });
    await p.waitForTimeout(500);
    await p.click('.rv-tabs [data-id="present"]'); await p.waitForTimeout(500);
    await p.click('#view [data-act="pr-new"]'); await p.waitForSelector("#prFile", {state: "attached"});
    await p.setInputFiles("#prFile", FX + "/present-deck.pptx");
    await p.waitForSelector(".pr-picked", {timeout: 15000});
    await p.click('[data-act="pr-create"]'); await p.waitForSelector("#prStage .pr-play", {timeout: 15000}); await p.waitForTimeout(600);
    const r = await p.evaluate(() => { const box = document.querySelector("#prReady"), h = box.querySelector(".pr-card-h"), x = box.querySelector(".pr-ready-x"); box.scrollTop = 0;
      const xr = x && x.getBoundingClientRect(), hr = h.getBoundingClientRect(), hit = xr && document.elementFromPoint(xr.left + xr.width / 2, xr.top + xr.height / 2);
      const css = [...document.styleSheets].flatMap(sh => { try { return [...sh.cssRules]; } catch (e) { return []; } }).filter(r => r.selectorText === ".pr-ready").map(r => r.cssText).join(" ");
      return {x: !!x, xOnTop: !!(hit && hit.closest(".pr-ready-x")), xTop: xr && xr.top, titleTop: hr.top, safe: /safe-area-inset-top/.test(css), scroll: box.scrollHeight > box.clientHeight};
    });
    ok(r.x && r.xOnTop, "there's a close button on the card, on top and tappable");
    ok(r.titleTop >= 20, `the card's title sits below the top of the screen (${Math.round(r.titleTop)}px), not under the status bar`);
    ok(r.safe, "the card's padding keeps clear of the Dynamic Island (safe area)");
    ok(await p.evaluate(() => [document.querySelector("#prReady"), document.querySelector(".pr-card")].every(el => { const c = getComputedStyle(el); return c.overflowX === "hidden" && /pan-y/.test(c.touchAction) && !/pan-x|auto/.test(c.touchAction) && el.scrollWidth <= el.clientWidth + 1; })),
      "the card scrolls up and down only: a sideways drag can't slide its content left and right, and nothing is cut off");
    // the X is drawn, centred in its circle (a "×" letter sat off to one side)
    const xc = await p.evaluate(() => { const b = document.querySelector("#prReady .pr-ready-x").getBoundingClientRect(), g = document.querySelector("#prReady .pr-ready-x svg"); if (!g) return null; const r = g.getBoundingClientRect(); return {dx: (r.left + r.width / 2) - (b.left + b.width / 2), dy: (r.top + r.height / 2) - (b.top + b.height / 2)}; });
    ok(xc && Math.abs(xc.dx) <= 1 && Math.abs(xc.dy) <= 1, "the X is centred in its button: " + JSON.stringify(xc));
    // the card scrolls inside itself: partway down, play's bar is the card's bottom edge, with nothing of the card under it
    const sc = await p.evaluate(async () => { const c = document.querySelector("#prReady .pr-card"); c.scrollTop = Math.round((c.scrollHeight - c.clientHeight) / 2); await new Promise(r => setTimeout(r, 120));
      const cr = c.getBoundingClientRect(), g = c.querySelector(".pr-card-go").getBoundingClientRect(); return {scrolls: c.scrollHeight > c.clientHeight + 4, gap: Math.round(cr.bottom - g.bottom), inView: cr.bottom <= innerHeight + 1}; });
    ok(sc.scrolls && Math.abs(sc.gap) <= 1 && sc.inView, "on a phone the card scrolls inside itself and play's bar is its bottom edge, on screen: " + JSON.stringify(sc));
    await p.screenshot({path: path.join(require("os").tmpdir(), "pr-ready-light.png")});
    // light mode: a light stage and card; dark mode: dark
    const look = () => p.evaluate(() => { const st = document.getElementById("prStage"), c = st.querySelector(".pr-card"); return {day: st.classList.contains("pr-day"), stage: getComputedStyle(st).backgroundColor, card: getComputedStyle(c).backgroundColor}; });
    const lum = c => { const m = c.match(/[\d.]+/g).map(Number); return (m[0] * .3 + m[1] * .59 + m[2] * .11); };
    await p.evaluate(() => { document.documentElement.dataset.theme = "light"; try { localStorage.setItem("studioso:theme", "light"); } catch (e) {} }); await p.waitForTimeout(200);
    let L = await look();
    ok(L.day && lum(L.stage) > 180 && lum(L.card) > 180, "light mode: the stage and the card are light: " + JSON.stringify(L));
    await p.evaluate(() => { try { localStorage.setItem("studioso:theme", "dark"); } catch (e) {} document.documentElement.dataset.theme = "dark"; }); await p.waitForTimeout(200);
    L = await look();
    ok(!L.day && lum(L.stage) < 60 && lum(L.card) < 70, "dark mode: dark as before: " + JSON.stringify(L));
    await p.tap("#prReady .pr-ready-x"); await p.waitForTimeout(500);
    ok(await p.evaluate(() => !document.getElementById("prStage")), "tapping it closes the rehearsal");
    ok(!errs.length, "no page errors " + errs.join(" | "));
  } finally { await b.close(); server.close(); }
  console.log(`present-ready-phone.e2e.js: ${n} checks passed`);
})().catch(e => { console.error(e); process.exit(1); });
