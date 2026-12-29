// node tests/timer-open-no-ring.e2e.js: the focus timer opens with nothing picked out: no focus, and no ring, on the play button; Tab still reaches it
const http = require("http"), fs = require("fs"), path = require("path"), assert = require("assert");
const {chromium, executablePath} = require("./pw");
const root = path.join(__dirname, "..");
const MIME = {".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".png": "image/png", ".css": "text/css", ".svg": "image/svg+xml", ".woff2": "font/woff2"};
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, "http://x").pathname); if (p === "/") p = "/index.html";
  const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end("no"); return; }
  res.writeHead(200, {"content-type": MIME[path.extname(f)] || "application/octet-stream"}); fs.createReadStream(f).pipe(res);
});
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
(async () => {
  await new Promise(r => server.listen(0, r)); const browser = await chromium.launch({executablePath}), errs = [];
  try {
    for (const [where, opts] of [["phone", {viewport: {width: 402, height: 874}, isMobile: true, hasTouch: true}], ["computer", {viewport: {width: 1280, height: 860}}]]) {
      const ctx = await browser.newContext(opts);
      await ctx.addInitScript(() => { for (const k of [["studioso:welcomed", "1"], ["studioso:sb", '"local"'], ["sb:onboarded", "1"], ["studyboard:tour", "1"]]) localStorage.setItem(k[0], k[1]); window.__SB_TEST = true; });
      const page = await ctx.newPage(); page.on("pageerror", e => errs.push(e.message));
      await page.goto("http://localhost:" + server.address().port + "/"); await page.waitForSelector("#view", {state: "attached"}); await page.waitForTimeout(1200);
      await page.evaluate(() => document.querySelectorAll("dialog[open]").forEach(d => d.close()));
      // the last thing pressed was a key, when browsers draw the ring
      await page.keyboard.press("Tab"); await page.evaluate(() => { const b = document.createElement("button"); b.dataset.act = "pomo-open"; b.hidden = true; document.body.appendChild(b); b.click(); b.remove(); }); await page.waitForTimeout(700);
      const s = await page.evaluate(() => { const d = document.querySelector("#pomoDlg"), a = document.activeElement; return {open: d.open, inside: d.contains(a), at: a.tagName + "." + a.className, ring: [d, ...d.querySelectorAll("*")].filter(x => x.matches(":focus-visible") && getComputedStyle(x).outlineStyle !== "none").length}; });
      ok(s.open && s.inside && !s.at.startsWith("BUTTON"), `${where}: the timer opens with no button picked: ${JSON.stringify(s)}`); ok(s.ring === 0, `${where}: and no ring anywhere on it`);
      let hit = false; for (let i = 0; i < 25 && !hit; i++) { await page.keyboard.press("Tab"); hit = await page.evaluate(() => document.activeElement.matches(".pomo-ctl .btn.primary") && getComputedStyle(document.activeElement).outlineStyle !== "none"); }
      ok(hit, `${where}: Tab still reaches Play, and shows its ring then`);
      await ctx.close();
    }
    ok(!errs.length, "no page errors " + errs.join(" | ")); console.log("timer-open-no-ring.e2e: " + n + " checks passed");
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
