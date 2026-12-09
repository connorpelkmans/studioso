// node tests/theme-hold.e2e.js (Playwright + Chromium) On a reload
const http = require("http"), fs = require("fs"), path = require("path"), assert = require("assert");
const {chromium, executablePath} = require("./pw");
const PS = require("./pack-server"), ENT = require("./ent-token-fixture");
const root = path.join(__dirname, "..");
const MIME = {".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".webmanifest": "application/manifest+json", ".png": "image/png", ".css": "text/css", ".svg": "image/svg+xml", ".woff2": "font/woff2"};
const server = http.createServer((req, res) => {
  const u = new URL(req.url, "http://x"); let p = decodeURIComponent(u.pathname); if (p === "/") p = "/index.html";
  const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end("no"); return; }
  res.writeHead(200, {"content-type": MIME[path.extname(f)] || "application/octet-stream"});
  // a Pro theme comes as a server pack (THEME-PACKS.md); its grant is signed with the tests' key (tests/ent-token-fixture.js)
  if (f === path.join(root, "bundle", "app.js")) { res.end(ENT.patchApp(fs.readFileSync(f, "utf8"))); return; }
  fs.createReadStream(f).pipe(res);
});
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
const booted = page => page.waitForFunction(() => window.__sbCollPreview && window.__sbCollPreview.state && window.__sbCollPreview.state.settings, null, {timeout: 40000});
// a saved sign-in whose token names the account (the theme-pack server signs each pack's grant for it)
const TOKEN = "e30." + Buffer.from(JSON.stringify({sub: "00000000-0000-4000-8000-000000000001", role: "authenticated"})).toString("base64url") + ".x";
const skinNow = page => page.evaluate(() => document.documentElement.dataset.skin || "classic");

(async () => {
  await new Promise(r => server.listen(0, r)); const base = "http://localhost:" + server.address().port + "/";
  const browser = await chromium.launch({executablePath});
  try {
    const open = async signedIn => {
      const ctx = await browser.newContext({serviceWorkers: "block"});
      await ctx.routeWebSocket(/supabase\.co/, ws => ws.close());   // route() does not cover WebSockets: keep the fake token off the real Realtime server
      await ctx.route(/supabase\.co/, r => r.abort());
      // the theme-pack server: on the first visit it hands over Ocean's pack, which this account keeps on the device; after that
      // the network is gone, as when the plan can't be confirmed
      let online = true; await PS.route(ctx, () => online ? {kind: "full", ttl: 86400} : "offline");
      await ctx.addInitScript(() => { window.__SB_TEST = true; });
      await ctx.addInitScript(([signedIn, tok]) => {
        try {
          if (sessionStorage.getItem("seeded")) return; sessionStorage.setItem("seeded", "1");
          localStorage.setItem("sb:onboarded", "1");
          localStorage.setItem("coursework:v2", JSON.stringify({settings: {capacity: 15, style: {skin: "ocean"}}, updated: 1}));
          localStorage.setItem("studyboard:skin", "ocean"); localStorage.setItem("studyboard:skincss", ":root[data-skin=\"ocean\"]{}");
          // a complete saved sign-in (a bare user id is thrown away as broken, which now counts as signed out)
          if (signedIn) localStorage.setItem("studioso-auth", JSON.stringify({access_token: tok, refresh_token: "r", token_type: "bearer", expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 3600, user: {id: "00000000-0000-4000-8000-000000000001", aud: "authenticated", role: "authenticated"}}));
        } catch (e) {}
      }, [signedIn, TOKEN]);
      const page = await ctx.newPage(); const errs = []; page.on("pageerror", e => errs.push(e.message));
      await page.goto(base); await booted(page);
      if (signedIn) {
        await page.evaluate(() => SBPACKS.want("ocean")); await page.waitForFunction(() => SBPACKS.kept("ocean"), null, {timeout: 15000});
        online = false; await page.reload(); await booted(page);
      }
      return {ctx, page, errs};
    };

    const a = await open(true);
    ok(await skinNow(a.page) === "ocean", "signed in, plan not confirmed yet: the theme from last time stays on screen (its pack kept on this device)");
    await a.page.waitForTimeout(11000);
    ok(await skinNow(a.page) === "classic", "after 10 seconds with no confirmed Pro plan it switches to Classic");
    ok(!a.errs.length, "no page errors (" + a.errs.join("; ") + ")");
    await a.ctx.close();

    const b = await open(false);
    ok(await skinNow(b.page) === "classic", "no account on this device: nothing to wait for, a Pro theme is not shown");
    ok(!b.errs.length, "no page errors (" + b.errs.join("; ") + ")");
    await b.ctx.close();
    console.log(`\n${n} checks passed`);
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
