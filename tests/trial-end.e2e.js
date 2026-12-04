// node tests/trial-end.e2e.js (Playwright + Chromium): the popup when the two free weeks of Pro end (10-plan.js trialEndPop).
// It says they were on Studyboard AI Pro (when they had its taste), how much more Pro gives a week, shows the AI levels card with
// Studyboard AI Pro marked as theirs, what goes back to Pro and what stays, and three buttons: Continue Without AI, the on-device
// AI (desktop only), Get Pro. In a back-to-school window it shows the discount too, and that offer's own popup doesn't show after.
// During the free weeks, the on-device AI isn't offered (aiTasteAhead), unless the AI server says the taste is off.
// SHOTS=dir saves screenshots.
const http = require("http"), fs = require("fs"), path = require("path"), assert = require("assert");
const {chromium, executablePath} = require("./pw");
const root = path.join(__dirname, "..");
const MIME = {".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".webmanifest": "application/manifest+json", ".png": "image/png", ".css": "text/css", ".svg": "image/svg+xml", ".woff2": "font/woff2"};
const server = http.createServer((req, res) => {
  const u = new URL(req.url, "http://x"); let p = decodeURIComponent(u.pathname); if (p === "/") p = "/index.html";
  const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end("no"); return; }
  res.writeHead(200, {"content-type": MIME[path.extname(f)] || "application/octet-stream"}); fs.createReadStream(f).pipe(res);
});
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
const md = ms => { const d = new Date(ms); return String(d.getUTCMonth() + 1).padStart(2, "0") + "-" + String(d.getUTCDate()).padStart(2, "0"); };
const NOW_WIN = `${md(Date.now() - 3 * 864e5)}..${md(Date.now() + 3 * 864e5)}`, FAR_WIN = `${md(Date.now() + 100 * 864e5)}..${md(Date.now() + 110 * 864e5)}`;
const cfgWith = prices => ({rows: {paywall: true, prices: Object.assign({monthly: "$4.99", quarterly: "$11.99", yearly: "$44.99", currency: "USD", trialDays: 14, yearlyIntro: "$39.99"}, prices)}, at: Date.now()});
const UID = "00000000-0000-4000-8000-000000000001", SHOTS = process.env.SHOTS;

(async () => {
  await new Promise(r => server.listen(0, r)); const base = "http://localhost:" + server.address().port + "/";
  const browser = await chromium.launch({executablePath});
  const open = async ({cfg, W, H, dark, trialUntil, ai, mobile}) => {
    const ctx = await browser.newContext({serviceWorkers: "block", viewport: {width: W, height: H || 900}, locale: "en-US", colorScheme: dark ? "dark" : "light",
      userAgent: mobile ? "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1" : undefined});
    await ctx.routeWebSocket(/supabase\.co/, ws => ws.close()); await ctx.route(/supabase\.co|ai\.studyboardapp\.com/, r => r.abort());
    await ctx.addInitScript(([cfg, UID, trialUntil, ai]) => { window.__SB_TEST = true; try { if (sessionStorage.getItem("seeded")) return; sessionStorage.setItem("seeded", "1"); localStorage.setItem("studyboard:paywall-test", "1"); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studioso:welcomed", "1"); localStorage.setItem("studyboard:plancfg", JSON.stringify(cfg));
      localStorage.setItem("studioso-auth", JSON.stringify({access_token: "x.y.z", refresh_token: "r", token_type: "bearer", expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 3600, user: {id: UID, aud: "authenticated", role: "authenticated"}}));
      localStorage.setItem("studyboard:plan", JSON.stringify({uid: UID, ent: {plan: "free", source: "welcome", trial_until: new Date(trialUntil).toISOString()}, at: Date.now()}));
      if (ai) localStorage.setItem("studyboard:aiPro", JSON.stringify(Object.assign({uid: UID, at: Date.now()}, ai))); } catch (e) {} }, [cfg, UID, trialUntil, ai]);
    const page = await ctx.newPage(); page.errs = []; page.on("pageerror", e => page.errs.push(e.message));
    await page.goto(base); await page.waitForFunction(() => window.StudyboardPlan && window.StudyboardPlan.trialEnded, null, {timeout: 40000});
    await page.evaluate(() => { document.querySelectorAll("dialog[open]").forEach(d => d.close()); const q = document.getElementById("qod"); if (q) q.remove(); });
    return {ctx, page};
  };
  // every element matching sel is one line and inside its box (the popup, the card or the sheet)
  const oneLine = (page, sel) => page.evaluate(sel => [...document.querySelectorAll(sel)].filter(e => e.offsetParent).map(e => {
    const r = e.getBoundingClientRect(), cs = getComputedStyle(e), lh = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.35;
    const box = e.closest(".qod, .ai-tiers, .sheet, .to-opt, .te-dev") || document.body, b = box.getBoundingClientRect();
    return {t: e.textContent.trim(), ok: r.height <= lh * 1.5 && r.right <= b.right + 1 && r.left >= b.left - 1};
  }), sel);
  const popText = page => page.evaluate(() => { const q = document.querySelector("#qod.te-pop"); return q ? q.innerText.replace(/\s+/g, " ") : ""; });
  try {
    // ended 2 days ago, had the taste, outside a window
    for (const [W, H, dark, mobile] of [[1280, 900, false, false], [1280, 900, true, false], [390, 844, false, true], [390, 844, true, true]]) {
      const {ctx, page} = await open({cfg: cfgWith({yearlyIntroWindows: [FAR_WIN]}), W, H, dark, mobile, trialUntil: Date.now() - 2 * 864e5, ai: {on: false, tier: "", tasted: true}});
      if (!mobile) await page.evaluate(() => { window.__SB_AI_READY_TEST = window.__SB_DEVICE_AI_TEST = true; __SB_AITASTE.dev.e4b = "eligible"; });
      await page.evaluate(() => StudyboardPlan.trialEnded()); await page.waitForSelector("#qod.te-pop.in"); await page.waitForTimeout(400);
      const t = await popText(page);
      ok(/Your Free Weeks of Pro Have Ended/.test(t) && /using Studyboard AI Pro/.test(t) && /about 10× as much every week/.test(t), `${W}px${dark ? " dark" : ""}: says it ended, that they used Studyboard AI Pro, and 10×`);
      ok((mobile ? await page.locator("#qod .te-bar").count() === 2 && /~65%/.test(t) && !/~60%/.test(t) : await page.locator("#qod .te-bar").count() === 3 && /~60%/.test(t) && /~75%/.test(t)) && /~99%/.test(t) && await page.locator("#qod .te-bar.pro .te-used").count() === 1, (mobile ? "phone: the free AI and AI Pro compared" : "the three AIs compared") + ", Studyboard AI Pro marked You used this");
      ok(/Everything you made stays, and your planner stays free/.test(t), "that nothing is lost");
      ok(await page.locator("#qod .te-perks li").count() === 6 && /Best flashcards and quizzes/.test(t) && /Lecture transcripts/.test(t) && /Animated themes/.test(t) && /Autopilot/.test(t), "six short Pro features");
      ok(await page.evaluate(() => { const q = document.querySelector("#qod .qod"); return q.scrollHeight <= innerHeight - 30 || innerWidth < 500; }), "it fits on the screen without scrolling (desktop)");
      ok(!/Back to School/i.test(t), "outside a window: no discount");
      const btns = await page.$$eval("#qod .te-foot .btn b", b => b.map(x => x.textContent));
      ok(btns.join("|") === "Continue Without Pro|Get Pro", "two buttons: " + btns.join(" | "));
      ok((await page.textContent("#qod .te-pro-btn")).includes("$4.99/month or $44.99/year"), "Get Pro says the monthly price too");
      ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), "nothing scrolls sideways");
      { const L = await oneLine(page, "#qod .te-name"); ok(L.every(x => x.ok) && (mobile ? L.length === 2 && L[0].t === "Studyboard AI Free" : L.length === 3 && L[0].t.startsWith("Studyboard AI Free 8GB") && L[1].t.startsWith("Studyboard AI Free 16GB")), `${W}px: the AI names (Studyboard AI Free 8GB, Free 16GB, Pro) are each on one line: ` + JSON.stringify(L)); }
      if (SHOTS) {
        await page.screenshot({path: path.join(SHOTS, `trial-end-${W}${dark ? "-dark" : ""}.png`)});
        await page.evaluate(() => { const q = document.querySelector("#qod .qod"); q.scrollTop = q.scrollHeight; }); await page.waitForTimeout(150);
        await page.screenshot({path: path.join(SHOTS, `trial-end-${W}${dark ? "-dark" : ""}-bottom.png`)});
      }
      // Continue Without Pro: on a laptop that can run it, the free AI next (16GB here); on a phone, nothing more
      await page.click('#qod [data-te="none"]'); await page.waitForTimeout(900);
      const t2 = await page.evaluate(() => { const q = document.querySelector("#qod.te-pop2"); return q ? q.innerText.replace(/\s+/g, " ") : ""; });
      if (mobile) ok(!t2 && await page.locator("#qod").count() === 0, "on a phone: Continue Without Pro just closes");
      else {
        const b2 = await page.$$eval("#qod .te-foot .btn b", b => b.map(x => x.textContent));
        ok(/Want Free AI on This Computer\?/.test(t2) && /~75%/.test(t2) && b2.join("|") === "Continue Without AI|Download It", "then: the free AI on this computer, or no AI: " + b2.join(" | "));
        { const L = await oneLine(page, "#qod .te-dev-top > b, #qod .te-foot .btn b"); ok(L.length >= 3 && L.every(x => x.ok) && L[0].t === "Studyboard AI Free 16GB", "the free AI's name and the buttons are each on one line: " + JSON.stringify(L)); }
        if (SHOTS) await page.screenshot({path: path.join(SHOTS, `trial-end-ai-${W}${dark ? "-dark" : ""}.png`)});
        await page.click('#qod [data-te2="none"]'); await page.waitForTimeout(400);
        ok(await page.locator("#qod").count() === 0 && await page.evaluate(() => localStorage.getItem("studyboard:aiReadyAsked") === "no"), "Continue Without AI closes it, and the first AI button won't ask again");
      }
      ok(page.errs.length === 0, "no page errors: " + page.errs.join(" | "));
      await ctx.close();
    }
    // in a back-to-school window: the discount, Get Pro opens the yearly plan, and the window's own popup doesn't follow
    {
      const {ctx, page} = await open({cfg: cfgWith({yearlyIntroWindows: [NOW_WIN]}), W: 1280, trialUntil: Date.now() - 864e5, ai: {on: true, tier: "trial", tasted: true}});
      ok(await page.evaluate(() => __SB_AITASTE.provider() !== "studyboard"), "the taste's saved 'on' doesn't outlast the free weeks");
      await page.evaluate(() => { window.__SB_AI_READY_TEST = window.__SB_DEVICE_AI_TEST = true; const d = __SB_AITASTE.dev; d.e4b = ""; d.kind = "chrome"; d.status = "downloadable"; });
      await page.evaluate(() => StudyboardPlan.trialEnded()); await page.waitForSelector("#qod.te-pop.in"); await page.waitForTimeout(400);
      const t = await popText(page);
      ok(/Back to School/i.test(t) && /\$44\.99 \$39\.99 your first year, until /.test(t), "in a window: the discount: " + t.slice(0, 400));
      ok(await page.locator("#qod .te-pro-btn").textContent() === "Get Pro$39.99 first year, or $4.99/month", "Get Pro says the first-year price, and monthly");
      if (SHOTS) await page.screenshot({path: path.join(SHOTS, "trial-end-1280-school.png")});
      await page.click("#qod .te-pro-btn"); await page.waitForSelector(".plan-sheet .plan-prices");
      ok(await page.locator('.plan-price[data-id="yearly"][aria-checked="true"]').count() === 1, "Get Pro opens the Pro sheet with Yearly picked");
      await page.evaluate(() => document.querySelectorAll("dialog[open]").forEach(d => d.close()));
      await page.evaluate(() => { localStorage.removeItem("studyboard:proShownAt"); StudyboardPlan.backToSchool(); }); await page.waitForTimeout(400);
      ok(await page.locator("#qod.bts-pop").count() === 0, "the back-to-school popup doesn't show as well");
      ok(page.errs.length === 0, "no page errors: " + page.errs.join(" | "));
      await ctx.close();
    }
    // no taste (TRIAL_AI off): it doesn't say they used Studyboard AI Pro
    {
      const {ctx, page} = await open({cfg: cfgWith({yearlyIntroWindows: [FAR_WIN]}), W: 1280, trialUntil: Date.now() - 864e5, ai: {on: false, tier: ""}});
      await page.evaluate(() => StudyboardPlan.trialEnded()); await page.waitForSelector("#qod.te-pop.in");
      const t = await popText(page);
      ok(/Pro includes Studyboard AI Pro/.test(t) && !/using/.test(t) && !/×/.test(t) && await page.locator("#qod .te-used").count() === 0, "without the taste: no claim they used Studyboard AI Pro, no comparison, nothing marked as theirs");
      await page.click('#qod [data-te="none"]'); await page.waitForTimeout(700);
      ok(await page.locator("#qod").count() === 0, "Continue Without Pro, on a computer with no free AI to offer: it just closes");
      await ctx.close();
    }
    // during the free weeks: nothing to download is offered while the taste is on (or not yet known); offered when the server says it's off
    {
      const {ctx, page} = await open({cfg: cfgWith({yearlyIntroWindows: [FAR_WIN]}), W: 1280, trialUntil: Date.now() + 7 * 864e5, ai: null});
      await page.evaluate(() => { window.__SB_AI_READY_TEST = window.__SB_DEVICE_AI_TEST = true; __SB_AITASTE.dev.e4b = "eligible"; });
      ok(await page.evaluate(() => __SB_AITASTE.ahead() && !__SB_AITASTE.which()), "on the free weeks, before the AI server answers: the taste is ahead (no download prompt)");
      await page.evaluate(UID => localStorage.setItem("studyboard:aiPro", JSON.stringify({uid: UID, at: Date.now(), on: true, tier: "trial", tasted: true})), UID);
      ok(await page.evaluate(() => __SB_AITASTE.ahead() && __SB_AITASTE.provider() === "studyboard" && !__SB_AITASTE.which()), "with the taste on: Studyboard AI Pro, nothing to download");
      ok(await page.evaluate(() => { __SB_AITASTE.consent("studyboard"); const a = __SB_AITASTE.auto(); return !a.on && a.reason === "trial"; }), "the free weeks: no automatic AI; Today's Plan uses the app's own ranking");
      await page.evaluate(UID => localStorage.setItem("studyboard:aiPro", JSON.stringify({uid: UID, at: Date.now(), on: false, tier: ""})), UID);
      ok(await page.evaluate(() => !__SB_AITASTE.ahead() && (__SB_AITASTE.which() || {}).kind === "e4b"), "with the taste off on the server: the download is offered as before");
      await ctx.close();
    }
    // buying Pro during the free weeks: it starts, and its payment, right away (no "charged later")
    {
      const {ctx, page} = await open({cfg: cfgWith({yearlyIntroWindows: [FAR_WIN]}), W: 390, trialUntil: Date.now() + 6 * 864e5, ai: null});
      await page.evaluate(() => StudyboardPlan.openSheet("")); await page.waitForSelector(".plan-sheet .plan-prices");
      const s1 = await page.evaluate(() => ({keep: !!document.querySelector(".plan-keep"), go: document.querySelector(".plan-go").textContent, legal: document.querySelector("#planLegal").textContent}));
      ok(!s1.keep && !/charged/.test(s1.go) && !/first charged/.test(s1.legal), "on the free weeks: the Pro sheet doesn't defer the payment: " + s1.go);
      ok(page.errs.length === 0, "no page errors: " + page.errs.join(" | "));
      await ctx.close();
    }
    // the free weeks' AI runs out for the first time: one friendly popup with Pro or the free AI here; once only
    for (const [W, H, dark, mobile] of [[1280, 900, false, false], [390, 844, false, true], [390, 844, true, true]]) {
      const until = Date.now() + 6 * 864e5, day = new Date(until).toLocaleDateString("en-US", {month: "short", day: "numeric"});
      const {ctx, page} = await open({cfg: cfgWith({yearlyIntroWindows: [FAR_WIN]}), W, H, dark, mobile, trialUntil: until, ai: {on: true, tier: "trial", tasted: true}});
      if (!mobile) await page.evaluate(() => { window.__SB_AI_READY_TEST = window.__SB_DEVICE_AI_TEST = true; __SB_AITASTE.dev.e4b = "eligible"; });
      ok(await page.evaluate(() => __SB_AITASTE.out("today")), `${W}px: the first time today's free AI runs out, the popup shows`);
      await page.waitForSelector("#qod.to-pop.in"); await page.waitForTimeout(300);
      const t = await page.evaluate(() => document.querySelector("#qod").innerText.replace(/\s+/g, " "));
      ok(/That's Today's Free AI/.test(t) && /More comes tomorrow/.test(t) && /About 10× as much Studyboard AI Pro every week/.test(t) && /starting right away/.test(t) && !/payment/.test(t), "it says more comes tomorrow, and Pro's 10× with nothing to pay until the free weeks end: " + t);
      ok(mobile ? !/Studyboard AI Free/.test(t) : /Studyboard AI Free 16GB/.test(t) && /~75%/.test(t), mobile ? "on a phone: no download" : "on a laptop that can run it: the 16GB download");
      ok(/Wait for Tomorrow/.test(t), "and a gentle way out");
      { const L = await oneLine(page, "#qod .to-t > b"); ok(L.length >= 1 && L.every(x => x.ok), `${W}px: the option titles are each on one line: ` + JSON.stringify(L)); }
      if (SHOTS) await page.screenshot({path: path.join(SHOTS, `trial-out-${W}${dark ? "-dark" : ""}.png`)});
      await page.click('#qod [data-to="no"]'); await page.waitForTimeout(400);
      ok(!(await page.evaluate(() => __SB_AITASTE.out("today"))), "only the first time");
      await page.evaluate(() => __SB_TRIALNOTE("today")); await page.waitForTimeout(300);
      const note = await page.evaluate(() => { const t = document.querySelector(".toast.show, #toast.show"); return t ? t.innerText.replace(/\s+/g, " ") : ""; });
      ok(/That's today's free AI/.test(note) && /See Pro/.test(note) && await page.locator("#qod").count() === 0, "after that: just a note at the bottom, with See Pro: " + note);
      if (SHOTS && mobile && !dark) await page.screenshot({path: path.join(SHOTS, "trial-out-note-390.png")});
      if (!mobile) {
        // once the free AI here is ready, it takes over while Studyboard AI Pro is out for the day
        await page.evaluate(() => { __SB_AITASTE.set({error: "today"}); __SB_AITASTE.dev.status = "available"; __SB_AITASTE.dev.kind = "chrome"; });
        ok(await page.evaluate(() => __SB_AITASTE.provider()) === "device", "used up today, with the free AI here ready: it takes over");
        // the next day (UTC, as the server counts): Studyboard AI Pro again, until that day's share runs out
        await page.evaluate(() => { const k = "studyboard:aiPro", t = JSON.parse(localStorage.getItem(k)); t.outDay = new Date(Date.now() - 864e5).toISOString().slice(0, 10); localStorage.setItem(k, JSON.stringify(t)); });
        ok(await page.evaluate(() => __SB_AITASTE.provider()) === "studyboard", "the next day: Studyboard AI Pro again");
      }
      ok(page.errs.length === 0, "no page errors: " + page.errs.join(" | "));
      await ctx.close();
    }
    // not on the first days either (automatic AI starts with Pro)
    {
      const {ctx, page} = await open({cfg: cfgWith({yearlyIntroWindows: [FAR_WIN]}), W: 390, trialUntil: Date.now() + 13.5 * 864e5, ai: {on: true, tier: "trial", tasted: true}});
      ok(await page.evaluate(() => { __SB_AITASTE.consent("studyboard"); const a = __SB_AITASTE.auto(); return !a.on && a.reason === "trial"; }), "day 1: no automatic AI either");
      await ctx.close();
    }
    // the AI levels card in AI Features, and the trial-end popup, on the smallest phones too
    for (const [W, mobile] of [[320, true], [390, true], [1280, false]]) {
      const {ctx, page} = await open({cfg: cfgWith({yearlyIntroWindows: [FAR_WIN]}), W, H: 800, mobile, trialUntil: Date.now() - 864e5, ai: {on: false, tier: "", tasted: true}});
      await page.evaluate(() => { const d = __SB_AITASTE.dev; d.e4bNo = true; d.e4bNoWhy = "This device can't run it."; });
      await page.evaluate(() => { const x = document.createElement("button"); x.dataset.act = "ai-setup"; document.body.appendChild(x); x.click(); x.remove(); }); await page.waitForTimeout(600);
      const L = await oneLine(page, "dialog[open] .ai-tier-top > b");
      ok(L.every(x => x.ok) && (W < 640 ? L.length === 2 && L[0].t === "Studyboard AI Free" : L.length === 3 && L[0].t === "Studyboard AI Free 8GB" && L[1].t === "Studyboard AI Free 16GB"), `${W}px AI Features: each AI's name on one line, even with a tag: ` + JSON.stringify(L));
      ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${W}px AI Features: nothing scrolls sideways`);
      ok(await page.evaluate(() => [...document.querySelectorAll("dialog[open] .ai-tier-top")].every(top => { const b = top.querySelector(":scope > b").getBoundingClientRect(), p = top.querySelector(".ai-tier-pct").getBoundingClientRect(); return Math.abs((b.top + b.bottom) / 2 - (p.top + p.bottom) / 2) < 8; })), `${W}px AI Features: each percentage sits on its name's line`);
      if (SHOTS) { await page.evaluate(() => { const c = document.querySelector("dialog[open] .ai-tiers"); if (c) c.scrollIntoView({block: "center"}); }); await page.waitForTimeout(150); await page.screenshot({path: path.join(SHOTS, `ai-levels-${W}.png`)}); }
      await page.evaluate(() => document.querySelectorAll("dialog[open]").forEach(d => d.close()));
      if (W === 320) {
        await page.evaluate(() => StudyboardPlan.trialEnded()); await page.waitForSelector("#qod.te-pop.in"); await page.waitForTimeout(400);
        const B = await oneLine(page, "#qod .te-name");
        ok(B.length === 2 && B.every(x => x.ok), "320px trial-end popup: the AI names are each on one line: " + JSON.stringify(B));
        ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), "320px trial-end popup: nothing scrolls sideways");
        if (SHOTS) await page.screenshot({path: path.join(SHOTS, "trial-end-320.png")});
      }
      ok(page.errs.length === 0, "no page errors: " + page.errs.join(" | "));
      await ctx.close();
    }
    // Cards from notes on the free AI: not on the 8GB one (it says why, and Pro is the way); the 16GB one's say they were made by Studyboard AI Free
    for (const [W, mobile, dark] of [[1280, false, false], [390, true, false], [390, true, true]]) {
      const {ctx, page} = await open({cfg: cfgWith({yearlyIntroWindows: [FAR_WIN]}), W, H: 844, mobile, dark, trialUntil: Date.now() - 30 * 864e5, ai: {on: false, tier: ""}});
      await page.evaluate(() => { window.__SB_DEVICE_AI_TEST = true; const d = __SB_AITASTE.dev; d.kind = "chrome"; d.status = "available"; });
      ok(await page.evaluate(() => __SB_AITASTE.weak()), `${W}px: on Studyboard AI Free 8GB`);
      await page.evaluate(() => { const b = document.createElement("button"); b.dataset.act = "fc-ai"; document.body.appendChild(b); b.click(); b.remove(); }); await page.waitForTimeout(500);
      const t = await page.evaluate(() => (document.querySelector("dialog[open] .ai-n16") || {}).innerText || "");
      ok(/Cards From Your Notes/i.test(t) && /gets too many of them wrong/.test(t) && /makes high-quality ones/.test(t) && !/\d+ in every 100|about half/.test(t) && !/Choose Files/.test(t), `${W}px: making cards from notes on the 8GB AI explains why, and offers Pro: ` + t.slice(0, 160));
      ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${W}px: nothing scrolls sideways`);
      if (SHOTS) await page.screenshot({path: path.join(SHOTS, `notes16-${W}${dark ? "-dark" : ""}.png`)});
      await page.evaluate(() => document.querySelectorAll("dialog[open]").forEach(d => d.close()));
      // the 16GB AI: allowed, and what it made says it was made by Studyboard AI Free
      await page.evaluate(() => { const d = __SB_AITASTE.dev; d.kind = "litert"; });
      ok(await page.evaluate(() => !__SB_AITASTE.weak()), `${W}px: Studyboard AI Free 16GB makes them`);
      await page.evaluate(() => __SB_AITASTE.review({cards: [{front: "What does mitochondria produce?", back: "ATP, the cell's energy, through cellular respiration."}, {front: "Where does glycolysis happen?", back: "In the cytoplasm."}], questions: [], cases: [], draft: true, notes: []})); await page.waitForTimeout(400);
      const d = await page.evaluate(() => (document.querySelector("dialog[open] .ai-draft") || {}).innerText || "");
      ok(/Made by Studyboard AI Free/i.test(d) && !/Free AI Draft/i.test(d) && /Look these over before you study/.test(d) && /Studyboard AI Pro makes higher-quality flashcards/.test(d) && !/\d+ in every 100/.test(d) && /See Pro/.test(d), `${W}px: the 16GB AI's cards say they were made by Studyboard AI Free (not "Free AI Draft", which read like a free sample of Pro), with Pro's 99%: ` + d);
      if (SHOTS) await page.screenshot({path: path.join(SHOTS, `draft-${W}${dark ? "-dark" : ""}.png`)});
      ok(page.errs.length === 0, "no page errors: " + page.errs.join(" | "));
      await ctx.close();
    }
    console.log(`\ntrial-end.e2e: ${n} checks passed`);
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
