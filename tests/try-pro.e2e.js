// node tests/try-pro.e2e.js (Playwright + Chromium): While Pro Is Free, the Pro things to try in the Getting Started card
// (97-getting-started.js). During the two free weeks the card lists up to four Pro things, each only when the student has what it
// needs, each ticking itself from real use. They live in that card and nowhere else (no popup, no note), hiding the card hides
// them, they never count towards Getting Started, and they go when the free weeks end. The "free weeks have ended" popup names
// what was tried.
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
const UID = "00000000-0000-4000-8000-000000000001";

(async () => {
  await new Promise(r => server.listen(0, r)); const base = "http://localhost:" + server.address().port + "/";
  const browser = await chromium.launch({executablePath});
  // ent: the account's plan row; taste: the free weeks' AI is on; W: the width
  const open = async (ent, o = {}) => {
    const ctx = await browser.newContext({serviceWorkers: "block", viewport: {width: o.W || 390, height: 900}, locale: "en-US"});
    await ctx.routeWebSocket(/supabase\.co/, ws => ws.close()); await ctx.route(/supabase\.co/, r => r.abort()); await ctx.route(/workers\.dev|studyboard-pro-ai/, r => r.abort());
    await ctx.addInitScript(([UID, ent, taste]) => { window.__SB_TEST = true; try { if (sessionStorage.getItem("seeded")) return; sessionStorage.setItem("seeded", "1");
      localStorage.setItem("studyboard:paywall-test", "1"); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studioso:welcomed", "1");
      localStorage.setItem("sb:onboarded:more", JSON.stringify({at: Date.now() - 3600e3})); localStorage.setItem("sb:onboarded:at", String(Date.now() - 3600e3));
      localStorage.setItem("studyboard:plancfg", JSON.stringify({rows: {paywall: true, prices: {monthly: "$4.99", quarterly: "$11.99", yearly: "$44.99", currency: "USD", trialDays: 14}}, at: Date.now()}));
      localStorage.setItem("studioso-auth", JSON.stringify({access_token: "x.y.z", refresh_token: "r", token_type: "bearer", expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 3600, user: {id: UID, aud: "authenticated", role: "authenticated"}}));
      // the welcome popup and its notes have been seen
      localStorage.setItem("studyboard:welcomeWeek", JSON.stringify({[UID]: {start: Date.now(), lastDay: Date.now(), end: Date.now()}}));
      if (taste) localStorage.setItem("studyboard:aiPro", JSON.stringify({uid: UID, on: true, tier: "trial", tasted: true, at: Date.now()}));
      if (ent) localStorage.setItem("studyboard:plan", JSON.stringify({uid: UID, ent, at: Date.now()})); } catch (e) {} }, [UID, ent, !!o.taste]);
    const page = await ctx.newPage(); page.errs = []; page.on("pageerror", e => page.errs.push(e.message));
    await page.goto(base); await page.waitForFunction(() => window.StudyboardPlan && window.SBGS && document.querySelector("#view"), null, {timeout: 40000});
    await page.waitForTimeout(1500); await page.evaluate(() => document.querySelectorAll("dialog[open]").forEach(d => d.close()));
    // one course, so the Board isn't empty (an empty Board shows the semester card first, and Getting Started waits for it)
    await page.evaluate(() => { const st = window.__sbProStudy.state(); st.courses = Object.assign({}, st.courses, {c0: {id: "c0", name: "History", code: "HIS100", color: "#2F6FDB"}}); window.__sbProStudy.render(); }); await page.waitForTimeout(300);
    return {ctx, page};
  };
  const card = page => page.evaluate(() => { const c = document.querySelector(".gs-card"); return c ? {text: c.innerText.replace(/\s+/g, " ").trim(), pro: [...c.querySelectorAll(".gs-pro .gs-row, .gs-pro-only .gs-row")].map(r => ({t: r.querySelector("b").textContent, ok: r.classList.contains("ok"), next: r.classList.contains("next")})), flat: document.documentElement.scrollWidth <= innerWidth + 1} : null; });
  const at = d => new Date(Date.now() + d * 864e5).toISOString(), day = d => new Date(Date.now() + d * 864e5).toLocaleDateString("en-US", {month: "short", day: "numeric"});
  const welcome = {plan: "free", source: "welcome", trial_until: at(13.5), lite: true};
  try {
    // a new account on its free weeks, nothing made yet: only what needs nothing is offered
    {
      const {ctx, page} = await open(welcome);
      let c = await card(page);
      ok(c && /Getting Started/.test(c.text) && /1 of 4 done/.test(c.text) && !/Set up backups|Select a theme/.test(c.text), "the Getting Started card is on the Board, counting its own steps only: " + (c && c.text));
      ok(c.text.toLowerCase().includes(`while pro is free, until ${day(13.5)}`.toLowerCase()) && c.pro.length === 2 && c.pro[0].t === "Capture a class" && c.pro[0].next && c.pro[1].t === "Try a Pro theme", "under them, While Pro Is Free: with a course but no notes, exam or AI yet, Capture a class and the theme: " + JSON.stringify(c.pro));
      ok(/Record your next class, or add photos or slides/.test(c.text) && c.flat, "it says why, and fits a phone");
      ok(await page.evaluate(() => !document.querySelector("dialog[open]") && !document.querySelector(".toast.show, #toast.show")), "no popup and no note come with it");
      // one tap opens the real thing
      await page.click('.gs-pro [data-id="p_theme"]'); await page.waitForSelector("dialog[open] .shop", {timeout: 8000});
      ok(true, "tapping it opens the Style Shop");
      await page.evaluate(() => { document.querySelectorAll("dialog[open]").forEach(d => d.close()); }); await page.click('.gs-pro [data-id="p_lec"]'); await page.waitForSelector("dialog[open] .lcap-body", {timeout: 8000});
      ok(!(await page.evaluate(() => SBGS.proItems().find(i => i.id === "p_lec").done)), "Capture a class opens Lecture Capture (record, or take notes); opening it isn't trying it");
      await page.evaluate(() => { document.querySelectorAll("dialog[open]").forEach(d => d.close()); SBGS.mark("p_lec"); window.__sbProStudy.render(); }); await page.waitForTimeout(200);
      c = await card(page); ok(c.pro[0].ok && !c.pro[1].ok && c.pro[1].next, "a recording started ticks Capture a class; opening the shop isn't trying a theme: it stays unticked");
      // wearing a Pro theme ticks it, and it stays ticked on a plain one
      await page.evaluate(() => { document.querySelectorAll("dialog[open]").forEach(d => d.close()); const st = window.__sbProStudy.state(); st.settings = Object.assign({}, st.settings, {style: Object.assign({}, st.settings.style, {skin: "winter"})}); window.__sbProStudy.render(); });
      await page.waitForTimeout(200); await page.evaluate(() => { const st = window.__sbProStudy.state(); st.settings = Object.assign({}, st.settings, {style: Object.assign({}, st.settings.style, {skin: "classic"})}); window.__sbProStudy.render(); });
      await page.waitForTimeout(200);
      ok(await page.evaluate(() => SBGS.proItems().find(i => i.id === "p_theme").done) && await page.locator(".gs-pro").count() === 0, "wearing a Pro theme ticks it for good; with nothing left to try the Pro list goes");
      ok(page.errs.length === 0, "no page errors: " + page.errs.join(" | "));
      await ctx.close();
    }
    // with the free weeks' AI on, a course with notes and an exam with a plan: all four, each from real use
    {
      const {ctx, page} = await open(welcome, {taste: true, W: 1100});
      await page.evaluate(() => { const st = window.__sbProStudy.state(); st.courses = Object.assign({}, st.courses, {c1: {id: "c1", name: "Biology", code: "BIO101", color: "#2F6FDB"}});
        st.notes = Object.assign({}, st.notes, {n1: {id: "n1", courseId: "c1", text: "Mitosis has four phases. ".repeat(30), createdAt: Date.now(), updatedAt: Date.now()}}); window.__sbProStudy.render(); });
      await page.waitForTimeout(300);
      let c = await card(page);
      // a long list folds: the next two of each part show, the rest are behind Show N More, so the Pro list is never pushed out of sight
      ok(JSON.stringify(c.pro.map(r => r.t)) === JSON.stringify(["Ask Studyboard AI Pro", "Solve a homework problem from a photo"]) && /Show 3 More/.test(await page.evaluate(() => document.querySelector(".gs-pro .gs-more").textContent)), "five Pro things: the next two show, with Show 3 More");
      ok(await page.evaluate(() => { const r = document.querySelectorAll("#gsList .gs-row").length, m = document.querySelector("#gsList .gs-more"); return r <= 3 && (r < 3 ? !!m : true) && !!document.querySelector(".gs-pro .gs-row"); }), "the setup steps fold the same way, and the Pro list stays in view under them");
      await page.click(".gs-pro .gs-more"); await page.waitForTimeout(200);
      ok(await page.evaluate(() => document.querySelector(".gs-pro .gs-more").textContent === "Show Fewer" && document.querySelectorAll("#gsList .gs-row").length === 4), "Show 3 More opens the whole checklist, with Show Fewer to fold it again");
      c = await card(page);
      ok(JSON.stringify(c.pro.map(r => r.t)) === JSON.stringify(["Ask Studyboard AI Pro", "Solve a homework problem from a photo", "Capture a class", "Get quizzed on your notes", "Try a Pro theme"]) && c.pro[0].next && /Quick Check|Stuck on a problem/.test(c.text), "with the free AI and a course with notes: the AI, Solve a Problem, Capture a Class, Quick Check, then the theme: " + JSON.stringify(c.pro.map(r => r.t)));
      await page.setViewportSize({width: 390, height: 900}); await page.waitForTimeout(300); await page.screenshot({path: (process.env.SHOT || "/dev/null").replace(".png", "-full.png")}).catch(() => {}); await page.setViewportSize({width: 1100, height: 900}); await page.waitForTimeout(300);
      ok(/\d of \d done/.test(c.text) && !/of 7 done|of 8 done|of 9 done/.test(c.text) && c.flat, "Getting Started's count leaves them out, and it fits a wide screen");
      await page.click('.gs-pro [data-id="p_ai"]'); await page.waitForTimeout(500);
      ok(await page.evaluate(() => __sbProStudy.ui.tab === "companion") && !(await page.evaluate(() => SBGS.proItems().find(i => i.id === "p_ai").done)), "Ask Studyboard AI Pro opens the companion's chat; opening it isn't using it");
      // the app marks them when they're really used (01-ai.js on an answer, 30-search.js when Quick Check's questions are ready)
      await page.evaluate(() => { SBGS.mark("p_ai"); SBGS.mark("p_solve"); SBGS.mark("p_lec"); SBGS.mark("p_quiz"); __sbProStudy.ui.tab = "board"; window.__sbProStudy.render(); }); await page.waitForTimeout(300);
      c = await card(page);
      ok(c.pro[0].ok && c.pro[1].ok && c.pro[2].ok && c.pro[3].ok && !c.pro[4].ok && c.pro[4].next, "an answer from the AI, a solved problem, a lecture and a Quick Check tick theirs; the theme is next");
      // hiding the card hides all of it, and nothing else brings it back
      await page.click('.gs-card [data-act="gs-hide"]'); await page.waitForTimeout(600);
      ok(await page.locator(".gs-card").count() === 0 && await page.locator(".gs-pro").count() === 0, "hiding Getting Started hides the Pro list with it");
      ok(page.errs.length === 0, "no page errors: " + page.errs.join(" | "));
      await ctx.close();
    }
    // set up already: the card carries on as the Pro things alone, then finishes like before
    {
      const {ctx, page} = await open(welcome, {taste: true});
      await page.evaluate(() => { localStorage.setItem("sb:gs", JSON.stringify({focus: 1})); const st = window.__sbProStudy.state();
        st.courses = {c1: {id: "c1", name: "Biology", code: "BIO101", color: "#2F6FDB"}}; st.tasks = {t1: {id: "t1", title: "Quiz", due: "2030-01-01", status: "todo", type: "assignment", courseId: "c1"}};
        st.notes = {n1: {id: "n1", courseId: "c1", text: "short", createdAt: Date.now(), updatedAt: Date.now()}}; window.__sbProStudy.render(); });
      await page.waitForTimeout(300);
      ok(await page.evaluate(() => SBGS.items().every(i => i.done)), "every setup step is done");
      let c = await card(page);
      ok(c && /While Pro Is Free/.test(c.text) && /0 of 4 tried · free until /.test(c.text) && c.pro.length === 4 && !/Getting Started/.test(c.text), "once set up, the card is While Pro Is Free alone: " + (c && c.text));
      await page.screenshot({path: process.env.SHOT || "/dev/null"}).catch(() => {});
      await page.evaluate(() => { SBGS.mark("p_ai"); SBGS.mark("p_solve"); SBGS.mark("p_lec"); SBGS.mark("p_theme"); window.__sbProStudy.render(); }); await page.waitForTimeout(300);
      c = await card(page); ok(/You're All Set Up/.test(c.text), "with those tried too, it finishes as before");
      await ctx.close();
    }
    // not on the free weeks: nothing of it. A free account, a paying one, and one whose free weeks ended
    for (const [name, ent] of [["free", {plan: "free"}], ["paying", {plan: "pro", source: "stripe", pro_until: at(200)}], ["free weeks over", {plan: "free", source: "welcome", trial_until: at(-2), lite: true}]]) {
      const {ctx, page} = await open(ent, {taste: name !== "paying"});
      ok(await page.locator(".gs-card").count() === 1 && await page.locator(".gs-pro, .gs-pro-only").count() === 0 && await page.evaluate(() => SBGS.proItems().length === 0), `${name}: Getting Started as before, no Pro list`);
      await page.evaluate(() => SBGS.mark("p_quiz"));
      ok(await page.evaluate(() => SBGS.tried().length === 0), `${name}: and nothing is counted as tried`);
      await ctx.close();
    }
    // a plan locked in during the free weeks (first payment ahead): still there, so the free weeks get used before the charge
    {
      const {ctx, page} = await open({plan: "pro", source: "stripe", pro_until: at(9), trial_until: at(9), ai_included: false});
      ok(await page.locator(".gs-pro").count() === 1, "locked in, first payment ahead: the Pro list stays");
      await ctx.close();
    }
    // when the free weeks end, the popup names what was tried
    {
      const {ctx, page} = await open({plan: "free", source: "welcome", trial_until: at(-1), lite: true});
      await page.evaluate(() => { localStorage.setItem("sb:gs", JSON.stringify({p_quiz: 1, p_theme: 1})); localStorage.removeItem("studyboard:proShownAt"); StudyboardPlan.trialEnded(); });
      await page.waitForSelector("#qod.te-pop", {timeout: 8000});
      const t = await page.evaluate(() => document.querySelector("#qod").innerText.replace(/\s+/g, " "));
      ok(t.includes("In your free weeks you used Quick Check and a Pro theme. They're part of Pro."), "the free-weeks-ended popup names what they tried: " + t.slice(0, 400));
      ok(await page.evaluate(() => document.querySelector("#qod").scrollWidth <= innerWidth), "and still fits a phone");
      await ctx.close();
    }
    console.log(`\ntry-pro.e2e: ${n} checks passed`);
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
