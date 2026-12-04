// node tests/group-band-phone.e2e.js (Playwright + Chromium): on a phone, a group's coloured band keeps its buttons on the right, on one
// line beside the "Study Group" / "Group Project" label (a project's two buttons used to drop below it), and the label sits level with
// them rather than pinned to the top of the band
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
(async () => {
  await new Promise(r => server.listen(0, r)); const base = "http://localhost:" + server.address().port + "/index.html";
  const browser = await chromium.launch({executablePath});
  try {
    for (const W of [390, 360]) {
      const ctx = await browser.newContext({serviceWorkers: "block", viewport: {width: W, height: 844}, hasTouch: true, isMobile: true});
      await ctx.addInitScript(() => { window.__SB_TEST = true; try { localStorage.setItem("studioso:sb", '"local"'); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studyboard:tour", "done"); localStorage.setItem("studioso:welcomed", "1"); } catch (e) {} });
      const page = await ctx.newPage(); const errs = []; page.on("pageerror", e => errs.push(e.message));
      await page.goto(base); await page.waitForFunction(() => window.__sbSync, null, {timeout: 40000}); await page.waitForTimeout(600);
      // the band's markup as the group page draws it
      await page.evaluate(() => {
        document.querySelectorAll("dialog[open]").forEach(d => d.close());
        const head = (kind, kick, acts) => `<div class="deck-head grp-head g2-head k-${kind}" style="--c:#3F5FBF"><div class="g2-band"><span class="g2-kick">${kick}</span><div class="row-actions" data-ra="1">${acts}</div></div><div class="g2-low"><span class="g2-ring"></span><div class="g2-txt"><h2>Biology Poster</h2><div class="g2-meta"><span>3 Members</span></div></div></div></div>`;
        document.querySelector("#view").innerHTML =
          head("study", "Study Group", `<button class="btn primary">Invite Classmates</button><details class="g2-mm ra-more"><summary class="btn">More ▾</summary></details>`) +
          head("project", "Group Project", `<button class="btn primary">Invite Teammates</button><button class="btn">Leave</button>`);
      });
      await page.waitForTimeout(200);
      const bands = await page.evaluate(() => [...document.querySelectorAll(".g2-band")].map(b => {
        const r = b.getBoundingClientRect(), k = b.querySelector(".g2-kick").getBoundingClientRect();
        const btns = [...b.querySelectorAll(".row-actions > *")].map(x => { const q = x.getBoundingClientRect(); return {top: q.top, bottom: q.bottom, left: q.left, right: q.right, h: q.height, lines: Math.round(q.height / parseFloat(getComputedStyle(x).lineHeight || 20))}; });
        return {r: {left: r.left, right: r.right}, k: {top: k.top, bottom: k.bottom, right: k.right}, btns, pr: parseFloat(getComputedStyle(b).paddingRight)};
      }));
      for (const [i, b] of bands.entries()) {
        const name = (i ? "a project" : "a study group") + " at " + W + "px";
        const tops = b.btns.map(x => Math.round(x.top));
        ok(Math.max(...tops) - Math.min(...tops) <= 2, `${name}: its buttons share one line`);
        ok(b.btns.every(x => x.left >= b.k.right - 1), `${name}: the buttons sit beside the label, not under it`);
        ok(Math.abs(b.btns[b.btns.length - 1].right - (b.r.right - b.pr)) <= 2 && b.btns.every(x => x.right <= b.r.right), `${name}: the buttons sit at the band's right edge, inside it`);
        const kMid = (b.k.top + b.k.bottom) / 2, bMid = (b.btns[0].top + b.btns[0].bottom) / 2;
        ok(Math.abs(kMid - bMid) <= 3, `${name}: the label sits level with the buttons (${Math.round(kMid - bMid)}px off)`);
      }
      ok(!errs.length, "no page errors at " + W + "px" + (errs.length ? ": " + errs.join("; ") : ""));
      await ctx.close();
    }
    console.log(`group-band-phone.e2e.js: ${n} checks passed`);
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
