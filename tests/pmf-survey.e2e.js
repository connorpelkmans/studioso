// node tests/pmf-survey.e2e.js (Playwright + Chromium; no network)
// The "would you miss it?" survey (src/js/99-pmf.js): only for signed-in accounts at least 14 days old that opened Studyboard on
// 3 or more days; the answer goes to studyboard_pmf_submit; "Not Now" asks once more a week later, then never; an account that
// answered on another device isn't asked.
const http = require("http"), fs = require("fs"), path = require("path"), assert = require("assert");
const {chromium, executablePath} = require("./pw");
const root = path.join(__dirname, "..");
const MIME = {".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".webmanifest": "application/manifest+json", ".png": "image/png", ".css": "text/css", ".svg": "image/svg+xml", ".webp": "image/webp", ".woff2": "font/woff2"};
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, "http://x").pathname); if (p === "/") p = "/index.html";
  const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end("no"); return; }
  res.writeHead(200, {"content-type": MIME[path.extname(f)] || "application/octet-stream"}); fs.createReadStream(f).pipe(res);
});
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
const UID = "00000000-0000-4000-8000-0000000000a1", DAY = 864e5;
(async () => {
  await new Promise(r => server.listen(0, r)); const base = "http://localhost:" + server.address().port + "/";
  const browser = await chromium.launch({executablePath});
  // ageDays: how old the account is; days: the days Studyboard was opened on this device; doneElsewhere: the server's answer
  const open = async ({ageDays, days, doneElsewhere = false}) => {
    const ctx = await browser.newContext({serviceWorkers: "block", viewport: {width: 390, height: 844}, locale: "en-US"});
    const calls = [];
    await ctx.routeWebSocket(/supabase\.co/, ws => ws.close());
    await ctx.route(/supabase\.co|ai\.studyboardapp\.com/, r => {
      const u = r.request().url(), m = /\/rpc\/(studyboard_pmf_(?:submit|done))/.exec(u);
      if (!m) return r.abort();
      calls.push({fn: m[1], body: JSON.parse(r.request().postData() || "{}")});
      r.fulfill({status: 200, contentType: "application/json", body: JSON.stringify(m[1] === "studyboard_pmf_done" ? doneElsewhere : "ok")});
    });
    await ctx.addInitScript(([UID, ageDays, days]) => { window.__SB_TEST = true; window.__SB_PMF_TEST = true; try { if (sessionStorage.getItem("seeded")) return; sessionStorage.setItem("seeded", "1");
      localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studioso:welcomed", "1");
      localStorage.setItem("studioso-auth", JSON.stringify({access_token: "x.y.z", refresh_token: "r", token_type: "bearer", expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 3600,
        user: {id: UID, aud: "authenticated", role: "authenticated", email: "student@example.com", created_at: new Date(Date.now() - ageDays * 864e5).toISOString()}}));
      if (days) localStorage.setItem("studyboard:pmf", JSON.stringify({days}));
    } catch (e) {} }, [UID, ageDays, days]);
    const page = await ctx.newPage(); page.errs = []; page.on("pageerror", e => page.errs.push(e.message));
    await page.goto(base);
    await page.waitForFunction(() => window.__sbPmf && window.__sbApp, null, {timeout: 40000});
    await page.waitForTimeout(800);
    await page.evaluate(() => document.querySelectorAll("dialog[open]").forEach(d => d.close()));
    return {ctx, page, calls};
  };
  const state = page => page.evaluate(() => JSON.parse(localStorage.getItem(window.__sbPmf.KEY) || "{}"));
  const due = (page, later = 0) => page.evaluate(ms => window.__sbPmf.due(Date.now() + ms), later);
  try {
    {
      const {ctx, page} = await open({ageDays: 5, days: ["2026-01-01", "2026-01-02", "2026-01-03"]});
      ok(!(await due(page)), "an account under 14 days old isn't asked");
      await ctx.close();
    }
    {
      const {ctx, page} = await open({ageDays: 30, days: null});
      ok((await state(page)).days.length === 1, "opening Studyboard notes today as a day it was used");
      ok(!(await due(page)), "an older account used on only 1 day isn't asked");
      await ctx.close();
    }
    /* Asked, answered, sent */
    {
      const {ctx, page, calls} = await open({ageDays: 30, days: ["2026-01-01", "2026-01-02"]});
      ok(await due(page), "an account 14+ days old, used on 3 days (today included), is due");
      await page.evaluate(() => { window.__sbPmf.reset(); return window.__sbPmf.maybe(); });
      await page.waitForSelector("dialog[open] .pmf-sheet");
      ok(calls.some(c => c.fn === "studyboard_pmf_done"), "before asking, the app checks it wasn't answered on another device");
      ok(/How would you feel if you could no longer use Studyboard\?/.test(await page.textContent(".pmf-sheet")), "the sheet asks the question");
      ok(await page.locator('.pmf-sheet input[name="answer"]').count() === 4, "with four answers");
      await page.click('.pmf-sheet [data-submit]'); await page.waitForTimeout(300);
      ok(await page.locator("dialog[open] .pmf-sheet").count() === 1 && !calls.some(c => c.fn === "studyboard_pmf_submit"), "Send without an answer sends nothing");
      await page.check('.pmf-sheet input[value="very"]');
      await page.fill('.pmf-sheet textarea[name="benefit"]', "  Knowing what to do tonight ");
      await page.check('.pmf-sheet input[name="call"]');
      await page.click('.pmf-sheet [data-submit]');
      await page.waitForFunction(() => !document.querySelector("dialog[open] .pmf-sheet"));
      await page.waitForTimeout(300);
      const sent = calls.find(c => c.fn === "studyboard_pmf_submit");
      ok(sent && sent.body.p_answer === "very" && sent.body.p_benefit === "Knowing what to do tonight" && sent.body.p_missing === null && sent.body.p_call === true, "the answer, the benefit and the call opt-in are sent: " + JSON.stringify(sent && sent.body));
      ok((await state(page)).done === true && !(await due(page, 60 * DAY)), "once answered, it's never asked again");
      ok(!page.errs.length, "no page errors: " + page.errs.join(" | "));
      await ctx.close();
    }
    /* Not Now: once more a week later, then never */
    {
      const {ctx, page, calls} = await open({ageDays: 30, days: ["2026-01-01", "2026-01-02"]});
      await page.evaluate(() => window.__sbPmf.ask());
      await page.waitForSelector("dialog[open] .pmf-sheet");
      await page.click('.pmf-sheet [data-act="close"]');
      ok(!calls.some(c => c.fn === "studyboard_pmf_submit"), "Not Now sends nothing");
      ok(!(await due(page)) && !(await due(page, 6 * DAY)), "after Not Now, not asked again within a week");
      ok(await due(page, 8 * DAY), "a week later, it's due once more");
      await page.evaluate(() => window.__sbPmf.ask()); await page.waitForSelector("dialog[open] .pmf-sheet"); await page.click('.pmf-sheet [data-act="close"]');
      ok(!(await due(page, 30 * DAY)), "after a second Not Now, never again");
      await ctx.close();
    }
    /* Answered on another device */
    {
      const {ctx, page} = await open({ageDays: 30, days: ["2026-01-01", "2026-01-02"], doneElsewhere: true});
      await page.evaluate(() => { window.__sbPmf.reset(); return window.__sbPmf.maybe(); });
      await page.waitForTimeout(500);
      ok(await page.locator("dialog[open] .pmf-sheet").count() === 0 && (await state(page)).done === true, "answered on another device: not asked, and remembered");
      await ctx.close();
    }
    console.log("\npmf-survey: " + n + " checks passed");
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
