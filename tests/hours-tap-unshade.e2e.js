// node tests/hours-tap-unshade.e2e.js (Playwright + Chromium): on a phone, tapping + or − on today's study time doesn't leave the button
// shaded until the next tap somewhere else (its hover shade stuck on touch screens); with a mouse it still shades under the pointer
const http = require("http"), fs = require("fs"), path = require("path"), assert = require("assert");
const {chromium, executablePath} = require("./pw");
const root = path.join(__dirname, "..");
const MIME = {".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".png": "image/png", ".css": "text/css", ".svg": "image/svg+xml", ".webp": "image/webp", ".woff2": "font/woff2"};
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, "http://x").pathname); if (p === "/") p = "/index.html";
  const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end("no"); return; }
  res.writeHead(200, {"content-type": MIME[path.extname(f)] || "application/octet-stream"}); fs.createReadStream(f).pipe(res);
});
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
const day = d => { const x = new Date(); x.setDate(x.getDate() + d); return x.toISOString().slice(0, 10); };
const SEED = {v: 2, updated: 1, files: [], notes: [], events: [], decks: [], settings: {}, courses: [{id: "c1", name: "Biology", code: "BIO 101", color: "#3B6FE0", meetings: []}],
  tasks: [{id: "t1", title: "Lab Report", due: day(2), courseId: "c1", type: "assignment", status: "todo", hours: 3}]};
(async () => {
  await new Promise(r => server.listen(0, r)); const base = "http://localhost:" + server.address().port + "/index.html";
  const browser = await chromium.launch({executablePath});
  try {
    for (const touch of [true, false]) {
      const ctx = await browser.newContext(touch ? {serviceWorkers: "block", viewport: {width: 390, height: 844}, hasTouch: true, isMobile: true} : {serviceWorkers: "block", viewport: {width: 1280, height: 900}});
      await ctx.addInitScript(s => { window.__SB_TEST = true; try { localStorage.setItem("studioso:sb", '"local"'); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studyboard:tour", "done"); localStorage.setItem("studioso:welcomed", "1"); if (!localStorage.getItem("coursework:v2")) localStorage.setItem("coursework:v2", JSON.stringify(s)); } catch (e) {} }, SEED);
      const page = await ctx.newPage(); const errs = []; page.on("pageerror", e => errs.push(e.message));
      await page.goto(base); await page.waitForFunction(() => window.__sbSync, null, {timeout: 40000}); await page.waitForTimeout(600);
      await page.evaluate(() => { document.querySelectorAll("dialog[open]").forEach(d => d.close()); const S = window.__sbSync; S.ui.tab = "board"; S.render(); });
      const sel = '.hours-ctl [data-act="today-h"][data-id="0.5"]';
      await page.waitForSelector(sel, {state: "attached"}); await page.waitForFunction(s => [...document.querySelectorAll(s)].some(x => x.getBoundingClientRect().width), sel, {timeout: 10000});
      const bg = () => page.evaluate(s => { const b = [...document.querySelectorAll(s)].find(x => x.getBoundingClientRect().width); return b ? getComputedStyle(b).backgroundColor : "none"; }, sel);
      const clear = c => c === "none" || c === "transparent" || /rgba\(.*,\s*0\)$/.test(c);
      if (touch) {
        await page.locator(sel).filter({visible: true}).first().tap(); await page.waitForTimeout(400);
        ok(clear(await bg()), "phone: after a tap, + isn't left shaded: " + (await bg()));
        // (iOS keeps a tapped button's hover look until the next tap; Chromium doesn't, so the rule itself is checked: its hover shade
        // only applies with a mouse)
        const loose = await page.evaluate(() => { const out = [], walk = (rules, inHover) => { for (const r of rules) { if (r.cssRules && r.media) walk(r.cssRules, inHover || /hover:\s*hover/.test(r.media.mediaText)); else if (r.cssRules && !r.selectorText) walk(r.cssRules, inHover); else if (r.selectorText && /hours-ctl \.icon-btn\.sm:hover/.test(r.selectorText) && !inHover) out.push(r.selectorText); } };
          for (const sh of document.styleSheets) { try { walk(sh.cssRules, false); } catch (e) {} } return out; });
        ok(!loose.length, "phone: the time buttons' hover shade only applies with a mouse " + loose.join(" | "));
      } else {
        await page.locator(sel).filter({visible: true}).first().hover(); await page.waitForTimeout(250);
        ok(!clear(await bg()), "computer: + still shades under the mouse: " + (await bg()));
      }
      ok(!errs.length, "no page errors " + errs.join(" | "));
      await ctx.close();
    }
  } finally { await browser.close(); server.close(); }
  console.log(`hours-tap-unshade.e2e.js: ${n} checks passed`);
})().catch(e => { console.error(e); process.exit(1); });
