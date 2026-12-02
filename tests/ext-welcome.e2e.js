// node tests/ext-welcome.e2e.js (Playwright + Chromium) On the website
// Just after the School Sync extension is installed (it opens Studyboard with ?schoolsync=1), or the first time Studyboard sees it with
// nothing connected: three short steps for connecting a school site, once. Not when a school is connected, and not without the extension.
// A school's Connect sheet shows the same steps while the extension is installed but not connected.
const http = require("http"), fs = require("fs"), path = require("path"), assert = require("assert");
const {chromium, executablePath} = require("./pw");
const root = path.join(__dirname, "..");
const MIME = {".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".webmanifest": "application/manifest+json", ".png": "image/png", ".css": "text/css", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".webp": "image/webp"};
const server = http.createServer((req, res) => {
  const u = new URL(req.url, "http://x"); let p = decodeURIComponent(u.pathname); if (p === "/") p = "/index.html";
  const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end("no"); return; }
  res.writeHead(200, {"content-type": MIME[path.extname(f)] || "application/octet-stream"}); fs.createReadStream(f).pipe(res);
});
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
const SHOTS = process.env.EXT_WELCOME_SHOTS || "";

(async () => {
  await new Promise(r => server.listen(0, r)); const base = "http://localhost:" + server.address().port + "/";
  const browser = await chromium.launch({executablePath});
  // ext: the schools the extension reports (null: no extension); host: a Brightspace address Studyboard already knows
  const context = async (ext, host, viewport) => {
    const ctx = await browser.newContext({serviceWorkers: "block", viewport: viewport || {width: 1280, height: 820}});
    await ctx.routeWebSocket(/supabase\.co/, ws => ws.close()); await ctx.route(/supabase\.co/, r => r.abort());
    await ctx.addInitScript(() => { window.__SB_EXT_HERE = true; });
    await ctx.addInitScript(host => { try { if (!localStorage.getItem("coursework:v2")) localStorage.setItem("coursework:v2", JSON.stringify({v: 2, updated: 1, courses: [{id: "c1", name: "Biology", code: "BIOL 1200", color: "#1E9E74"}], tasks: [], settings: host ? {brightspace: {host}} : {}})); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studioso:welcomed", "1"); localStorage.setItem("studioso:sb", '"local"'); localStorage.setItem("studyboard:tour", "done"); } catch (e) {} }, host || "");
    if (ext) await ctx.addInitScript(ids => { window.addEventListener("message", ev => { const d = ev.data; if (!d || d.source !== "studyboard-app") return;
      if (d.type === "hello") window.postMessage({source: "studyboard-ext", type: "ready", version: "1.0.12"}, location.origin);
      if (d.type === "get") window.postMessage({source: "studyboard-ext", type: "data", version: "1.0.12", schools: ids.map(id => ({id, origin: "https://learn.example.edu", state: "ok", at: Date.now()})), list: []}, location.origin); }); }, ext);
    return ctx;
  };
  const visit = async (ctx, q) => {
    const page = await ctx.newPage(); const errs = []; page.on("pageerror", e => errs.push(e.message));
    await page.goto(base + (q || "")); await page.waitForFunction(() => window.SBEXT && window.SBLMS, null, {timeout: 40000}); await page.waitForTimeout(1800);
    const r = await page.evaluate(() => { const s = document.querySelector("dialog[open] .xw-sheet"); return {shown: !!s, text: s ? s.innerText.replace(/\s+/g, " ") : "", steps: s ? s.querySelectorAll(".xw-steps li").length : 0, open: s && s.querySelector("[data-xw-open]") ? s.querySelector("[data-xw-open]").getAttribute("href") : "", url: location.search}; });
    return {page, errs, r};
  };
  try {
    // 1. just installed: the extension opens Studyboard with ?schoolsync=1
    let ctx = await context([]);
    let v = await visit(ctx, "?schoolsync=1");
    ok(v.r.shown && v.r.steps === 3, "just installed, with nothing connected: Connect Your School Site, in three steps");
    ok(/Studyboard School Sync is installed/.test(v.r.text) && /Click the Studyboard button/.test(v.r.text) && /puzzle piece/.test(v.r.text) && /Agree, Allow and Connect/.test(v.r.text), "the steps: open the school site, click the button (under the puzzle piece), Agree, Allow and Connect: " + v.r.text.slice(0, 160));
    ok(v.r.url === "", "the ?schoolsync=1 is taken out of the address");
    ok(!v.r.open, "with no school site known yet, no Open button");
    if (SHOTS) { const b = await v.page.locator("dialog[open] .sheet").boundingBox(); await v.page.screenshot({path: SHOTS + "-welcome.png", clip: b}); }
    await v.page.click('dialog[open] [data-act="close"]'); await v.page.waitForTimeout(300);
    ok(!(await v.page.$("dialog[open]")), "Got It closes it");
    ok(!v.errs.length, "no page errors: " + v.errs.join(" | "));
    // 2. it's shown once
    v = await visit(ctx);
    ok(!v.r.shown, "the next visit doesn't show it again");
    await ctx.close();
    // 3. the extension turns up with nothing connected (without the install link): once
    ctx = await context([], "https://learn.example.edu");
    v = await visit(ctx);
    ok(v.r.shown && /Open learn\.example\.edu/.test(v.r.text), "the first time Studyboard sees the extension with nothing connected, it shows the steps too, naming the site it knows");
    ok(v.r.open === "https://learn.example.edu/" && /Open Brightspace/.test(v.r.text), "with an Open Brightspace button");
    // the Connect sheet, installed but not connected: the same steps
    await v.page.evaluate(() => { const d = document.getElementById("dlg"); if (d.open) d.close(); SBLMS.brightspace.connectSheet && SBLMS.brightspace.connectSheet(); }); await v.page.waitForTimeout(500);
    const cs = await v.page.evaluate(() => { const s = document.querySelector("dialog[open] .bs-way.rec"); return s ? {steps: s.querySelectorAll(".xw-steps li").length, text: s.innerText.replace(/\s+/g, " ")} : null; });
    if (cs) ok(cs.steps === 3 && /Installed/.test(cs.text), "a school's Connect sheet shows the same steps while the extension is installed but not connected");
    if (SHOTS && cs) { const b = await v.page.locator("dialog[open] .bs-way.rec").boundingBox(); await v.page.screenshot({path: SHOTS + "-connect.png", clip: b}); }
    v.page.on("dialog", d => d.dismiss());
    await ctx.close();
    // 4. a school already connected: nothing
    ctx = await context(["canvas"]);
    v = await visit(ctx, "?schoolsync=1");
    ok(!v.r.shown, "with a school already connected in the extension, nothing shows");
    await ctx.close();
    // 5. no extension: nothing
    ctx = await context(null);
    v = await visit(ctx, "?schoolsync=1");
    ok(!v.r.shown && !v.errs.length, "without the extension, nothing shows");
    await ctx.close();
    // 6. a phone-width window: the card still fits
    ctx = await context([], "", {width: 390, height: 844});
    v = await visit(ctx, "?schoolsync=1");
    ok(v.r.shown && await v.page.evaluate(() => { const s = document.querySelector("dialog[open] .sheet").getBoundingClientRect(); return s.right <= innerWidth + 1 && s.left >= -1; }), "it fits a narrow window");
    if (SHOTS) { const b = await v.page.locator("dialog[open] .sheet").boundingBox(); await v.page.screenshot({path: SHOTS + "-narrow.png", clip: b}); }
    await ctx.close();
  } finally { await browser.close(); server.close(); }
  console.log(`\next-welcome.e2e: ${n} checks passed`);
})().catch(e => { console.error(e); process.exit(1); });
