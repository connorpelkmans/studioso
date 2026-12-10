// node tests/wardrobe-pattern-try.e2e.js (Playwright + Chromium): without Pro, tapping a pattern for the companion's clothes tries it
// on the wardrobe's preview only. It's never saved, the companion itself never wears it, and it's gone once the wardrobe isn't
// on screen. With Pro, the pattern is put on and saved.
const http = require("http"), fs = require("fs"), path = require("path"), assert = require("assert");
const {chromium, executablePath} = require("./pw");
const csp = require("../scripts/csp");
const root = path.join(__dirname, "..");
const MIME = {".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".png": "image/png", ".css": "text/css", ".svg": "image/svg+xml", ".webp": "image/webp", ".woff2": "font/woff2"};
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, "http://x").pathname); if (p === "/") p = "/index.html";
  const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end("no"); return; }
  res.writeHead(200, {"content-type": MIME[path.extname(f)] || "application/octet-stream"});
  // Pro enforcement off, as the other Pro tests do: without "studyboard:paywall-test" it's Pro, with it free
  if (p === "/index.html" || /^\/bundle\/[^/]+\.js$/.test(p)) { res.end((/\.html$/.test(p) ? csp.apply : String)(fs.readFileSync(f, "utf8").replace("const PRO_ENFORCED = true;", "const PRO_ENFORCED = false;"))); return; }
  fs.createReadStream(f).pipe(res);
});
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
const SEED = pat => ({v: 2, updated: 1, tasks: [], files: [], notes: [], events: [], decks: [], courses: [], settings: {sc: {own: {ballcap: 0}}, comp: Object.assign({on: true, wear: {"plain-mochi": ["ballcap"]}}, pat ? {pat} : {})}});
(async () => {
  await new Promise(r => server.listen(0, r)); const base = "http://localhost:" + server.address().port + "/index.html";
  const browser = await chromium.launch({executablePath});
  const open = async (free, seedPat) => {
    const ctx = await browser.newContext({serviceWorkers: "block", viewport: {width: 390, height: 844}, hasTouch: true, isMobile: true});
    await ctx.addInitScript(([seed, free]) => { window.__SB_TEST = true; try { if (localStorage.getItem("coursework:v2")) return; localStorage.setItem("studioso:sb", '"local"'); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studyboard:tour", "done"); localStorage.setItem("studioso:welcomed", "1");
      if (free) localStorage.setItem("studyboard:paywall-test", "1"); localStorage.setItem("coursework:v2", JSON.stringify(seed)); } catch (e) {} }, [SEED(seedPat), free]);
    const page = await ctx.newPage(), errs = []; page.on("pageerror", e => errs.push(e.message));
    await page.goto(base); await page.waitForFunction(() => window.__sbApp && window.SBCOMP, null, {timeout: 40000}); await page.waitForTimeout(800);
    return {ctx, page, errs};
  };
  const toWardrobe = async page => {
    await page.evaluate(() => { document.querySelectorAll("dialog[open]").forEach(d => d.close()); window.__sbApp.ui.tab = "companion"; window.__sbApp.render(); });
    await page.click('[data-act="cpt-tab"][data-id="wardrobe"]'); await page.waitForSelector('.cp-pats [data-acc="ballcap"]');
  };
  // what each drawing of the companion has on: a pattern fill or not
  const look = page => page.evaluate(() => {
    const has = sel => [...document.querySelectorAll(sel)].some(e => /<pattern/.test(e.innerHTML));
    const st = JSON.parse(localStorage.getItem("coursework:v2") || "{}"), comp = (st.settings || {}).comp || {};
    return {prev: has(".cp-acc-prev-art"), page: has("#cpLayer, .cp-layer, body > .cp, [data-spot]"), face: has(".cpt-face"), saved: JSON.stringify(comp.pat || {}), note: !!document.querySelector(".cp-pat-try"),
      on: [...document.querySelectorAll('.cp-pats .cp-pat[data-acc="ballcap"].on')].map(b => b.dataset.pat), tried: window.SBCOMP.tab.patTry(), worn: window.SBCOMP.tab.patsNow(), plan: !!document.querySelector("dialog[open] .plan-sheet")};
  });
  try {
    {
      const {ctx, page, errs} = await open(true);
      await toWardrobe(page);
      const k = await page.getAttribute('.cp-pats .cp-pat[data-acc="ballcap"]:not([data-pat=""])', "data-pat");
      ok((await look(page)).on.join() === "", "free: the Baseball Cap has No Pattern chosen");
      const tag = await page.evaluate(() => { const a = document.querySelector(".cp-tint-any"), b = a && a.querySelector(".pro-badge"); if (!b) return null; const r = b.getBoundingClientRect(), q = a.getBoundingClientRect(); return {h: r.height, w: r.width, below: r.top > q.top + q.height / 2}; });
      ok(tag && tag.h < 16 && tag.w > tag.h && tag.below, "free: the any-color swatch's PRO tag is a small one-line tag on its lower corner: " + JSON.stringify(tag));
      await page.click(`.cp-pats .cp-pat[data-acc="ballcap"][data-pat="${k}"]`); await page.waitForTimeout(300);
      let L = await look(page);
      ok(!L.plan, "free: tapping a pattern doesn't throw up the Pro sheet");
      ok(L.prev && L.on.join() === k && L.note, `free: the wardrobe's preview shows ${k}, its swatch is marked, and a note says it's a preview: ` + JSON.stringify(L));
      ok(!L.page && !L.face && L.saved === "{}" && JSON.stringify(L.worn) === "{}", "free: the companion itself doesn't wear it, and nothing is saved");
      if (process.env.SHOT) { await page.evaluate(() => document.querySelector(".cp-acc-prev").scrollIntoView({block: "start"})); await page.waitForTimeout(300); await page.screenshot({path: process.env.SHOT}); }
      await page.click('.cp-pat-try [data-act="comp-pat-pro"]'); await page.waitForTimeout(400);
      ok((await look(page)).plan, "free: Get Pro opens the Pro sheet");
      await page.evaluate(() => document.querySelectorAll("dialog[open]").forEach(d => d.close())); await page.waitForTimeout(300);
      L = await look(page);
      ok(L.prev && L.tried, "free: closing the Pro sheet over the Companion tab's wardrobe keeps the preview");
      // leave the wardrobe: Chat, then another page
      await page.click('[data-act="cpt-tab"][data-id="chat"]'); await page.waitForTimeout(300);
      L = await look(page);
      ok(!L.tried && !L.page && !L.face, "free: switching to Chat drops the try-on, and the companion has no pattern");
      await page.click('[data-act="cpt-tab"][data-id="wardrobe"]'); await page.waitForSelector(".cp-pats"); await page.waitForTimeout(200);
      L = await look(page);
      ok(!L.prev && L.on.join() === "" && !L.note, "free: back in the wardrobe, it's gone");
      await page.click(`.cp-pats .cp-pat[data-acc="ballcap"][data-pat="${k}"]`); await page.waitForTimeout(200);
      await page.evaluate(() => { window.__sbApp.ui.tab = "board"; window.__sbApp.render(); }); await page.waitForTimeout(400);
      L = await look(page);
      ok(!L.tried && !L.page && L.saved === "{}", "free: going to another page drops it too");
      // a pattern saved some other way (from another device, a lapsed Pro) still isn't worn without Pro
      await page.evaluate(k => { window.__sbApp.state.settings.comp = Object.assign({}, window.__sbApp.state.settings.comp, {pat: {ballcap: k}}); window.__sbApp.render(); }, k); await page.waitForTimeout(400);
      L = await look(page);
      ok(!L.page && JSON.stringify(L.worn) === "{}", "free: a pattern in the settings is still not worn without Pro");
      ok(!errs.length, "free: no page errors " + errs.join(" | "));
      await ctx.close();
    }
    {
      const {ctx, page, errs} = await open(false);
      await toWardrobe(page);
      const k = await page.getAttribute('.cp-pats .cp-pat[data-acc="ballcap"]:not([data-pat=""])', "data-pat");
      await page.click(`.cp-pats .cp-pat[data-acc="ballcap"][data-pat="${k}"]`); await page.waitForTimeout(400);
      const L = await look(page);
      ok(L.prev && L.on.join() === k && !L.note && JSON.parse(L.saved).ballcap === k && L.worn.ballcap === k, "Pro: tapping a pattern puts it on and saves it, with no preview note: " + JSON.stringify(L));
      ok(!errs.length, "Pro: no page errors " + errs.join(" | "));
      await ctx.close();
    }
  } finally { await browser.close(); server.close(); }
  console.log(`wardrobe-pattern-try.e2e.js: ${n} checks passed`);
})().catch(e => { console.error(e); process.exit(1); });
