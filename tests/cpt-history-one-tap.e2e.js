// node tests/cpt-history-one-tap.e2e.js (Playwright + Chromium): on a touch phone a chat in the chats sidebar opens with one tap. Hovering a
// row must change nothing there, because on an iPhone a hover that reveals something (the delete button) turns the first tap into a hover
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
const CHATS = ["What is mitosis", "Plan my week", "Krebs cycle"].map((t, i) => ({id: "c" + i, title: t, at: Date.now() - i * 3600e3, msgs: [{q: t, at: 1, a: {answer: "Answer to " + t, sources: [], followUps: [], actions: []}}]}));
(async () => {
  await new Promise(r => server.listen(0, r)); const base = "http://localhost:" + server.address().port + "/index.html";
  const browser = await chromium.launch({executablePath});
  try {
    const ctx = await browser.newContext({serviceWorkers: "block", viewport: {width: 390, height: 844}, hasTouch: true, isMobile: true});
    await ctx.addInitScript(c => { window.__SB_TEST = true; localStorage.setItem("studioso:sb", '"local"'); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studyboard:tour", "done"); localStorage.setItem("studioso:welcomed", "1");
      localStorage.setItem("studyboard:aiKeys", JSON.stringify({gemini: "AIzaTESTTESTTESTTESTTESTTEST12345"})); localStorage.setItem("studyboard:aiConsent", JSON.stringify({gemini: {v: 1, at: 1}})); localStorage.setItem("studyboard:comp:chats", JSON.stringify(c)); }, CHATS);
    const page = await ctx.newPage(); const errs = []; page.on("pageerror", e => errs.push(e.message));
    await page.goto(base); await page.waitForFunction(() => window.SBCOMPTAB, null, {timeout: 40000}); await page.waitForTimeout(600);
    await page.evaluate(() => { document.querySelectorAll("dialog[open]").forEach(d => d.close()); SBCOMPTAB.open(); }); await page.waitForSelector(".cpt-menubtn");
    await page.tap(".cpt-menubtn"); await page.waitForTimeout(500);
    ok(await page.evaluate(() => !!document.querySelector(".cpt-side.open")), "the chats button opens the sidebar");
    const row = page.locator(".cpt-h").nth(2), look = () => row.evaluate(li => [getComputedStyle(li.querySelector(".cpt-hdel")).opacity, getComputedStyle(li.querySelector(".cpt-hmain")).paddingRight, getComputedStyle(li).backgroundColor].join("/"));
    const before = await look(); await row.locator(".cpt-hmain").hover(); await page.waitForTimeout(200); const after = await look();
    ok(before === after, `hovering a chat changes nothing on a touch screen (${before} vs ${after}), so the first tap isn't taken as a hover`);
    await row.locator(".cpt-hmain").tap(); await page.waitForTimeout(600);
    const r = await page.evaluate(() => ({log: document.querySelector(".cpt-log").textContent.includes("Answer to Krebs cycle"), open: !!document.querySelector(".cpt-side.open")}));
    ok(r.log && !r.open, "one tap opens the chat and closes the sidebar");
    ok(!errs.length, "no page errors " + errs.join(" | "));
  } finally { await browser.close(); server.close(); }
  console.log(`cpt-history-one-tap.e2e.js: ${n} checks passed`);
})().catch(e => { console.error(e); process.exit(1); });
