// node tests/human-check.e2e.js: the free weeks' AI asks for proof of a real person once a day (Cloudflare Turnstile, invisible).
// The app loads human.html (on studyboardapp.com) hidden; it runs Turnstile with the site key from studyboard_config and sends the
// one-time token back to the app. Here Cloudflare's script is a stand-in that answers with a token, and studyboardapp.com is served
// from this checkout. Without a site key nothing is loaded and no token comes back; a page that isn't Studyboard's gets nothing.
const fs = require("fs"), path = require("path"), assert = require("assert");
const {chromium, executablePath} = require("./pw");
const root = path.join(__dirname, "..");
const MIME = {".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".css": "text/css", ".png": "image/png", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".webmanifest": "application/manifest+json"};
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
const FAKE_TS = `window.turnstile = {render: function(el, o){ window.__rendered = o; setTimeout(function(){ o.callback(o.sitekey === "0x4AAAAAAABADKEYBADKEY" ? "" : "tok-" + o.sitekey + "-" + o.action); }, 50); }};
  setTimeout(function(){ var m = /onload=([\\w$]+)/.exec(document.currentScript ? document.currentScript.src : "") ; window.sbHumanReady && window.sbHumanReady(); }, 10);`;
(async () => {
  const browser = await chromium.launch({executablePath});
  const page0 = async key => {
    const ctx = await browser.newContext({serviceWorkers: "block", viewport: {width: 900, height: 800}});
    await ctx.routeWebSocket(/supabase\.co/, ws => ws.close()); await ctx.route(/supabase\.co|ai\.studyboardapp\.com/, r => r.abort());
    await ctx.route("https://challenges.cloudflare.com/**", r => r.fulfill({status: 200, contentType: "text/javascript", body: FAKE_TS}));
    await ctx.route("https://studyboardapp.com/**", r => {
      let p = decodeURIComponent(new URL(r.request().url()).pathname); if (p === "/") p = "/index.html";
      const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) return r.fulfill({status: 404, body: ""});
      return r.fulfill({status: 200, contentType: MIME[path.extname(f)] || "application/octet-stream", body: fs.readFileSync(f)});
    });
    await ctx.addInitScript(key => { window.__SB_TEST = true; try { if (sessionStorage.getItem("seeded")) return; sessionStorage.setItem("seeded", "1"); localStorage.setItem("studyboard:paywall-test", "1"); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studioso:welcomed", "1"); localStorage.setItem("studioso:sb", '"local"');
      localStorage.setItem("studyboard:plancfg", JSON.stringify({rows: Object.assign({paywall: true}, key ? {turnstile_sitekey: key} : {}), at: Date.now()})); } catch (e) {} }, key);
    const page = await ctx.newPage(); page.errs = []; page.on("pageerror", e => page.errs.push(e.message));
    await page.goto("https://studyboardapp.com/index.html"); await page.waitForFunction(() => window.__SB_AITASTE && window.StudyboardPlan, null, {timeout: 40000});
    return {ctx, page};
  };
  try {
    { const {ctx, page} = await page0("0x4AAAAAAATESTKEY123");
      const t = await page.evaluate(() => __SB_AITASTE.human());
      ok(t === "tok-0x4AAAAAAATESTKEY123-free-ai", "with a site key: the hidden page runs Turnstile and the app gets its token: " + t);
      ok(await page.evaluate(() => !document.querySelector('iframe[src*="human.html"]')), "and the hidden page is removed after");
      ok(page.errs.length === 0, "no page errors: " + page.errs.join(" | "));
      await ctx.close(); }
    { const {ctx, page} = await page0("");
      const t = await page.evaluate(() => __SB_AITASTE.human());
      ok(t === "" && await page.evaluate(() => !document.querySelector('iframe[src*="human.html"]')), "without a site key: nothing is loaded, no token");
      await ctx.close(); }
    { const {ctx, page} = await page0("0x4AAAAAAABADKEYBADKEY");
      const t = await page.evaluate(() => __SB_AITASTE.human());
      ok(t === "", "when Turnstile gives no token: the app gets none (and the AI server keeps asking)");
      await ctx.close(); }
    // a page that isn't Studyboard's can't collect tokens: human.js only sends to Studyboard's own app and site
    { const ctx = await browser.newContext({serviceWorkers: "block"});
      await ctx.route("https://challenges.cloudflare.com/**", r => r.fulfill({status: 200, contentType: "text/javascript", body: FAKE_TS}));
      await ctx.route("https://studyboardapp.com/**", r => { const p = new URL(r.request().url()).pathname, f = path.join(root, p); return fs.existsSync(f) ? r.fulfill({status: 200, contentType: MIME[path.extname(f)] || "text/html", body: fs.readFileSync(f)}) : r.fulfill({status: 404, body: ""}); });
      await ctx.route("https://evil.example/**", r => r.fulfill({status: 200, contentType: "text/html", body: `<script>window.got=[];addEventListener("message",e=>got.push(e.data));</script><iframe src="https://studyboardapp.com/human.html?k=0x4AAAAAAATESTKEY123"></iframe>`}));
      const p = await ctx.newPage(); await p.goto("https://evil.example/"); await p.waitForTimeout(1500);
      ok((await p.evaluate(() => window.got.length)) === 0, "a page that isn't Studyboard's gets no token");
      await ctx.close(); }
    console.log(`\nhuman-check.e2e: ${n} checks passed`);
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
