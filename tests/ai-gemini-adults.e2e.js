// node tests/ai-gemini-adults.e2e.js: a Gemini API key is for adults only (Google's Gemini API terms: 18 or older). AI Features
// shows the option only to a signed-in student whose birthday makes them 18 or older, under Advanced, with that rule and a link to
// the terms; everyone else never sees it, and saving AI Features still works for them. And only for students already using Studyboard
// (an account made before Dec 1, 2026, or a key already saved on the device while signed out): for a new account it's gone entirely,
// and a Gemini key that reaches it anyway is ignored.
// Now: a key of their own only for accounts Studyboard allows (studyboard_grant_own_keys), whenever the account was made; for
// everyone else a saved key is kept on the device but not used, and AI Features says so.
const {chromium, executablePath} = require("./pw");
const path = require("path"), fs = require("fs"), http = require("http");
const ROOT = path.join(__dirname, "..");
const MIME = {".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".woff2": "font/woff2"};
const server = http.createServer((req, res) => { let f; try { f = path.join(ROOT, decodeURIComponent(new URL(req.url, "http://x").pathname)); } catch (e) { res.writeHead(400); res.end(); return; }
  if (!f.startsWith(ROOT + path.sep) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; } res.writeHead(200, {"content-type": MIME[path.extname(f)] || "application/octet-stream"}); fs.createReadStream(f).pipe(res); });
let fails = 0, n = 0; const ok = (c, m) => { n++; console.log((c ? "ok   " : "FAIL ") + m); if (!c) fails++; };
(async () => {
  await new Promise(r => server.listen(0, "127.0.0.1", r));
  const b = await chromium.launch({executablePath});
  const open = async (adult, key, made, own) => {
    const ctx = await b.newContext({viewport: {width: 1100, height: 900}, serviceWorkers: "block"});
    if (made) { await ctx.routeWebSocket(/supabase\.co/, ws => ws.close()); await ctx.route(/supabase\.co|ai\.studyboardapp\.com/, r => r.abort()); }
    await ctx.addInitScript(([adult, key, made, own]) => { window.__SB_TEST = true; if (adult) window.__SB_ADULT = true; if (own) window.__SB_OWN_KEYS = true;
      if (made) localStorage.setItem("studioso-auth", JSON.stringify({access_token: "x.y.z", refresh_token: "r", token_type: "bearer", expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 3600, user: {id: "00000000-0000-4000-8000-0000000000a1", aud: "authenticated", role: "authenticated", created_at: made}}));
      else localStorage.setItem("studioso:sb", '"local"'); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studyboard:tour", "done"); localStorage.setItem("studioso:welcomed", "1"); localStorage.setItem("studyboard:whatsNew", JSON.stringify({v: "9.9.9"}));
      if (key) { localStorage.setItem("studyboard:aiKeys", JSON.stringify({gemini: "AIzaTESTTESTTESTTESTTESTTEST12345"})); localStorage.setItem("studyboard:aiConsent", JSON.stringify({gemini: {v: 1, at: 1}})); } }, [adult, key, made, own]);
    const p = await ctx.newPage(); p.errs = []; p.on("pageerror", e => p.errs.push(e.message));
    await p.goto(`http://127.0.0.1:${server.address().port}/index.html`); await p.waitForFunction(() => window.__sbSync, null, {timeout: 30000}); await p.waitForTimeout(made ? 1500 : 500);
    await p.evaluate(() => { const x = document.createElement("button"); x.dataset.act = "ai-settings"; document.body.appendChild(x); x.click(); x.remove(); }); await p.waitForTimeout(500);
    return {ctx, p};
  };
  // 1. Not known to be 18 or older (not signed in, under 18, or no birthday): no Gemini key anywhere
  { const R = await open(false), t = await R.p.evaluate(() => (document.querySelector("dialog[open]") || {}).innerText || "");
    ok(!/Gemini API Key|Google AI Studio|Create API Key/.test(t), "no Gemini key option or steps for someone not known to be 18 or older");
    ok(!/uses Google Gemini by default/.test(t), "and Gemini isn't presented as the default");
    await R.p.evaluate(() => { const s = [...document.querySelectorAll("dialog[open] button")].find(x => /^Save$/.test(x.textContent.trim())); if (s) s.click(); }); await R.p.waitForTimeout(500);
    ok(!R.p.errs.length, "saving AI Features still works: " + R.p.errs.join(" | "));
    await R.ctx.close(); }
  // 2. An adult on an account Studyboard allows: under Advanced, with the 18+ rule and Google's terms
  { const R = await open(true, false, "2026-06-01T12:00:00Z", true), info = await R.p.evaluate(() => { const d = document.querySelector("dialog[open] .ai-gem-adv"); return d ? {sum: d.querySelector("summary").textContent, note: (d.querySelector(".ai-gem-18") || {}).textContent || "", link: (d.querySelector('.ai-gem-18 a') || {}).href || "", input: !!d.querySelector('[data-key="gemini"]'), open: d.open} : null; });
    ok(info && /Use Your Own Gemini API Key \(Advanced\)/.test(info.sum), "an adult has it, under Advanced (open only when there's no free AI on the computer): " + JSON.stringify(info && info.sum));
    ok(info && /You must be 18 or older to use a Gemini API key/.test(info.note) && /Gemini API Terms of Service/.test(info.note), "with the 18+ rule right where the key goes");
    ok(info && info.link === "https://ai.google.dev/gemini-api/terms", "linking Google's Gemini API terms");
    ok(info && info.input, "and the key box inside it");
    ok(!R.p.errs.length, "no page errors: " + R.p.errs.join(" | "));
    await R.ctx.close(); }
  // 3. Someone with a key saved before this, not allowed: no key box, and one line says the key isn't used any more
  { const R = await open(false, true), t = await R.p.evaluate(() => (document.querySelector("dialog[open] #aiOwnGone") || {}).textContent || "");
    ok(/no longer uses your own Gemini key/.test(t) && await R.p.evaluate(() => !document.querySelector('dialog[open] .ai-gem-adv [data-key="gemini"]')), "a key saved before isn't used, and AI Features says so: " + t);
    await R.ctx.close(); }
  // 4. A new account (made since Dec 1, 2026), even an adult with a Gemini key already on the device: no option anywhere, and the key is ignored
  { const R = await open(true, true, "2026-12-02T12:00:00Z"), t = await R.p.evaluate(() => (document.querySelector("dialog[open]") || {}).innerText || "");
    ok(!/Gemini API Key|Google AI Studio|Create API Key/.test(t), "a new account: AI Features offers no Gemini key: " + t.slice(0, 200));
    ok(await R.p.evaluate(() => !document.querySelector('dialog[open] [data-key="gemini"]:not([type="hidden"])')), "and has no Gemini key box");
    ok(await R.p.evaluate(() => { const c = __SB_AITASTE.cfg(); return !c.gem && !(c.p === "gemini" && c.key); }), "a Gemini key on the device is ignored: it isn't used for anything");
    await R.p.evaluate(() => document.querySelectorAll("dialog[open]").forEach(d => d.close()));
    // nothing else in the app points a new student to one: Settings' AI row, search's Set Up AI, the companion's chat, onboarding's AI step
    const rows = await R.p.evaluate(() => { const out = []; try { out.push(__SB_GEMTEXT()); } catch (e) { out.push("hook missing: " + e.message); } return out.join(" | "); });
    ok(!/Gemini/.test(rows), "Settings, search, chat and onboarding don't mention a Gemini key: " + rows.slice(0, 300));
    ok(!R.p.errs.length, "no page errors: " + R.p.errs.join(" | "));
    await R.ctx.close(); }
  // 5. An adult on an account from before, not allowed: the key isn't used any more
  { const R = await open(true, true, "2026-11-20T12:00:00Z");
    ok(await R.p.evaluate(() => { const c = __SB_AITASTE.cfg(); return !c.gem && !(c.p === "gemini" && c.key); }), "an account from before, not allowed: its Gemini key isn't used");
    await R.ctx.close(); }
  // 6. The same adult once Studyboard allows the account: the key works
  { const R = await open(true, true, "2026-11-20T12:00:00Z", true);
    ok(await R.p.evaluate(() => { const c = __SB_AITASTE.cfg(); return c.gem && c.p === "gemini" && c.key; }), "allowed: its Gemini key is used");
    await R.ctx.close(); }
  await b.close(); server.close();
  console.log(`\n${n - fails}/${n} passed`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
