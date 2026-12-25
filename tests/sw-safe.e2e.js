// node tests/sw-safe.e2e.js
// A network that answers with its own web page (a school filter, a Wi-Fi sign-in), or drops halfway through an update, never leaves
// the saved copy of the app unable to open
const http = require("http"), fs = require("fs"), path = require("path"), os = require("os"), assert = require("assert");
const {chromium, executablePath} = require("./pw"), AF = require("../scripts/app-files");
const ROOT = path.join(__dirname, "..");
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
const MIME = {".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".webmanifest": "application/manifest+json", ".png": "image/png"};
const site = async browser => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "sb-sws-")), S = {mode: null, tmp};
  for (const f of ["index.html", "sw.js", "manifest.webmanifest"]) fs.copyFileSync(path.join(ROOT, f), path.join(tmp, f));
  fs.cpSync(path.join(ROOT, "bundle"), path.join(tmp, "bundle"), {recursive: true});
  const server = http.createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url, "http://x").pathname); if (p === "/") p = "/index.html";
    if (S.mode && S.mode(p, res)) return;
    const f = path.join(tmp, p); if (!f.startsWith(tmp) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end("no"); return; }
    res.writeHead(200, {"content-type": MIME[path.extname(f)] || "application/octet-stream", "cache-control": "no-cache"}); fs.createReadStream(f).pipe(res);
  });
  await new Promise(r => server.listen(0, r));
  S.ctx = await browser.newContext({viewport: {width: 1100, height: 800}});
  await S.ctx.addInitScript(() => { try { localStorage.setItem("studioso:sb", '"local"'); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studioso:tour", "done"); localStorage.setItem("studyboard:tour", "done"); } catch (e) {} });
  S.page = await S.ctx.newPage(); await S.page.goto("http://localhost:" + server.address().port + "/");
  await S.page.waitForFunction(() => navigator.serviceWorker.controller, null, {timeout: 40000}); await S.page.waitForTimeout(1500);
  S.release = k => { fs.appendFileSync(path.join(tmp, "bundle/app.js"), `\nwindow.__rel = ${k};\n`); fs.writeFileSync(path.join(tmp, "index.html"), AF.stamp(fs.readFileSync(path.join(tmp, "index.html"), "utf8"), p => fs.readFileSync(path.join(tmp, p), "utf8"))); };
  S.opens = async () => { await S.page.reload(); await S.page.waitForTimeout(3500); return S.page.evaluate(() => ({view: (document.querySelector("#view") || {innerText: ""}).innerText.length > 50, stuck: !!document.getElementById("bootFail"), rel: window.__rel || 1})); };
  S.close = async () => { await S.ctx.close(); server.close(); fs.rmSync(tmp, {recursive: true, force: true}); };
  return S;
};
const html = (res, t) => { res.writeHead(200, {"content-type": "text/html"}); res.end(t); return true; };
(async () => {
  const browser = await chromium.launch({executablePath});
  try {
    { const S = await site(browser); S.release(2);
      S.mode = (p, res) => p === "/bundle/app.js" ? html(res, "<html><body>Scanning this file</body></html>") : false;
      await S.opens(); S.mode = null;
      const a = await S.opens(), b = await S.opens();
      ok(a.view && !a.stuck && b.view && b.rel === 2, "a filter's page sent in place of the app's code isn't kept, and the update arrives once it's gone: " + JSON.stringify([a, b]));
      await S.close(); }
    { const S = await site(browser);
      S.mode = (p, res) => html(res, "<html><title>Blocked</title><body>Please sign in to the Wi-Fi</body></html>");
      const a = await S.opens(); await S.ctx.setOffline(true); const b = await S.opens();
      ok(a.view && b.view && !b.stuck, "a Wi-Fi sign-in page isn't kept as the app: " + JSON.stringify([a, b]));
      await S.close(); }
    { const S = await site(browser); S.release(2); fs.appendFileSync(path.join(S.tmp, "sw.js"), "\n// changed\n");
      S.mode = (p, res) => { if (p !== "/bundle/app.js") return false; res.writeHead(200, {"content-type": "text/javascript", "content-length": "15000000"}); res.write("//"); setTimeout(() => res.destroy(), 300); return true; };
      await S.page.evaluate(() => navigator.serviceWorker.getRegistration().then(r => r.update()).catch(() => {})); await S.page.waitForTimeout(3000);
      await S.ctx.setOffline(true); const a = await S.opens();
      ok(a.view && !a.stuck && a.rel === 1, "an update cut off halfway leaves the version that was there, offline too: " + JSON.stringify(a));
      await S.close(); }
  } finally { await browser.close(); }
  console.log(`\nsw-safe.e2e: ${n} checks passed`);
})().catch(e => { console.error(e); process.exit(1); });
