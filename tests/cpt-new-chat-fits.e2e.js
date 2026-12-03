// node tests/cpt-new-chat-fits.e2e.js (Playwright + Chromium): on phones, the New Chat link in the line under the chat box shows in full,
// even when that line wraps onto a third line (it used to be cut off by the line's height limit); and a long note link never makes the chat
// wider than its box (it used to slide sideways, looking zoomed in)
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
const CHATS = [{id: "c1", title: "What is mitosis", at: Date.now(), msgs: [{q: "What is mitosis", at: 1, a: {answer: "Mitosis is cell division that makes two identical cells.", sources: ["Note: Group meeting Sunday 4pm on Discord with the whole biology lab team"], show: [{label: "Group meeting Sunday 4pm on Discord with the whole biology lab team"}], followUps: [], actions: []}}]}];
(async () => {
  await new Promise(r => server.listen(0, r)); const base = "http://localhost:" + server.address().port + "/index.html";
  const browser = await chromium.launch({executablePath});
  try {
    for (const [w, h] of [[360, 760], [390, 844], [430, 932]]) {
      const ctx = await browser.newContext({serviceWorkers: "block", viewport: {width: w, height: h}, hasTouch: true, isMobile: true});
      await ctx.addInitScript(c => { window.__SB_TEST = true; try { localStorage.setItem("studioso:sb", '"local"'); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studyboard:tour", "done"); localStorage.setItem("studioso:welcomed", "1");
        localStorage.setItem("studyboard:aiKeys", JSON.stringify({gemini: "AIzaTESTTESTTESTTESTTESTTEST12345"})); localStorage.setItem("studyboard:aiConsent", JSON.stringify({gemini: {v: 1, at: 1}})); localStorage.setItem("studyboard:comp:chats", JSON.stringify(c)); } catch (e) {} }, CHATS);
      const page = await ctx.newPage(); const errs = []; page.on("pageerror", e => errs.push(e.message));
      await page.goto(base); await page.waitForFunction(() => window.SBCOMPTAB, null, {timeout: 40000}); await page.waitForTimeout(600);
      await page.evaluate(() => { document.querySelectorAll("dialog[open]").forEach(d => d.close()); SBCOMPTAB.open(); });
      await page.waitForSelector('[data-act="cpt-tab"][data-id="history"]'); await page.click('[data-act="cpt-tab"][data-id="history"]');
      await page.waitForSelector('[data-act="cpt-open"]'); await page.click('[data-act="cpt-open"]');
      await page.waitForSelector('[data-act="cpt-new"]'); await page.waitForTimeout(700);
      const r = await page.evaluate(() => { const g = document.createRange(); g.selectNodeContents(document.querySelector('[data-act="cpt-new"]')); const b = g.getClientRects(), last = b[b.length - 1], p = document.querySelector(".cpt-priv").getBoundingClientRect(), nav = document.querySelector("nav.tabs").getBoundingClientRect(); return {b: last.bottom, t: last.top, p: p.bottom, nav: nav.top}; });
      ok(r.b <= r.p + 0.5 && r.b <= r.nav, `${w}px: New Chat shows in full, above the tab bar (${Math.round(r.t)}-${Math.round(r.b)}, line ends ${Math.round(r.p)}, tab bar ${Math.round(r.nav)})`);
      const wd = await page.evaluate(() => { const d = document.querySelector(".cpt-srcd"); if (d) d.open = true; const l = document.querySelector(".cpt-log"); return {sw: l.scrollWidth, cw: l.clientWidth}; });
      ok(wd.sw <= wd.cw, `${w}px: a long note link or source doesn't make the chat wider than its box (${wd.sw} vs ${wd.cw}), so it never slides sideways`);
      ok(!errs.length, "no page errors " + errs.join(" | "));
      await ctx.close();
    }
  } finally { await browser.close(); server.close(); }
  console.log(`cpt-new-chat-fits.e2e.js: ${n} checks passed`);
})().catch(e => { console.error(e); process.exit(1); });
