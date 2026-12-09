// node tests/ai-turn-on.e2e.js
// Turn On AI: while no AI is on, the AI button opens a first-use sheet with one recommended way in plain words (no percentages,
// no memory sizes, no hardware specs), the other ways as plain buttons, and AI Settings (keys, models, Automatic AI, Report an AI
// Response) behind Advanced. Automatic AI stays hidden until an AI is on. On a phone's browser it says plainly that free AI isn't
// available there. The Pro list no longer claims "Right ~60 to 75%" or "~99% of the time".
const assert = require("assert");
const {chromium, executablePath} = require("./pw");
const F = require("./exam-study-fixture");
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1";
const sheet = page => page.evaluate(() => { const d = document.querySelector("dialog[open]"); if (!d) return null;
  return {h: (d.querySelector(".sheet-head h2") || {}).textContent || "", text: d.querySelector(".sheet-body").textContent.replace(/\s+/g, " "),
    rec: (d.querySelector(".ai-on-rec .ai-on-t") || {}).textContent || "", primaries: d.querySelectorAll(".btn.primary").length,
    recBtn: (d.querySelector(".ai-on-rec .btn.primary") || {}).textContent || "", others: [...d.querySelectorAll(".ai-on-list li b")].map(b => b.textContent),
    foot: [...d.querySelectorAll(".sheet-foot .btn")].map(b => b.textContent.trim()), none: (d.querySelector(".ai-on-none") || {}).textContent || ""}; });

(async () => {
  const browser = await chromium.launch({executablePath});
  const nc = browser.newContext.bind(browser);
  try {
    /* A free student on a computer that can't run the free AI itself */
    {
      const {ctx, page} = await F.mk(browser, 1280, 900, {free: true});
      await F.act(page, "ai-setup"); await page.waitForSelector("dialog[open] .ai-on-sheet");
      const s = await sheet(page);
      ok(s.h === "Turn On AI", "with no AI on, the AI button opens Turn On AI");
      ok(s.rec === "Studyboard AI Pro, any device" && s.recBtn === "Get Studyboard AI Pro" && s.primaries === 1, "one recommended way, Studyboard AI Pro, with the sheet's one primary button: " + JSON.stringify(s));
      ok(s.others.includes("Sign in for a free key"), "signing in for a free key is the other way: " + JSON.stringify(s.others));
      ok(!/\d+\s*%/.test(s.text) && !/\b\d+\s?GB\b/.test(s.text) && !/graphics|RAM|memory/i.test(s.text), "no percentages, memory sizes or hardware specs: " + s.text);
      ok(s.foot.join("|") === "Advanced|Not Now", "Advanced and Not Now in the footer");
      await page.click('dialog[open] .sheet-foot [data-ai-adv]'); await page.waitForSelector("dialog[open] .ai-set-sheet");
      const a = await page.evaluate(() => { const d = document.querySelector("dialog[open]"); return {h: d.querySelector(".sheet-head h2").textContent, report: !!d.querySelector("[data-ai-report]"), auto: !!d.querySelector(".ai-auto") && d.querySelector(".ai-auto").hidden, pct: /~\d+%|\d+% of/.test(d.textContent)}; });
      ok(a.h === "AI Settings" && a.report, "Advanced opens AI Settings, with Report an AI Response: " + JSON.stringify(a));
      ok(a.auto, "Automatic AI is hidden while no AI is on");
      ok(!a.pct, "AI Settings has no accuracy percentages either");
      await page.evaluate(() => document.querySelector("dialog[open]").close());
      // opened from a feature: its name in the title, and the way without AI stays
      await F.act(page, "note-photo"); await page.waitForTimeout(600);
      const f = await sheet(page);
      ok(f && f.h === "Turn On AI to Use Photo to Note", "from a feature (Photo to Note): the title names it: " + (f && f.h));
      await page.evaluate(() => { const d = document.querySelector("dialog[open]"); if (d) d.close(); });
      // the Pro list's AI row: a plain comparison, no accuracy claims
      const rows = await page.evaluate(() => JSON.stringify(window.SBPRO.compareRows ? window.SBPRO.compareRows() : []) + (window.SBPRO.sheetHtml(false, "") || ""));
      ok(!/Right ~|~99%|60 to 75%/.test(rows), "the Pro list makes no accuracy claims");
      ok(page.errs.length === 0, "no errors: " + page.errs.join(" | "));
      await ctx.close();
    }
    /* A phone's browser */
    {
      browser.newContext = o => nc(Object.assign({}, o, {userAgent: IPHONE, isMobile: true, hasTouch: true}));
      const {ctx, page} = await F.mk(browser, 390, 844, {free: true});
      browser.newContext = nc;
      await F.act(page, "ai-setup"); await page.waitForSelector("dialog[open] .ai-on-sheet"); await page.waitForTimeout(500);
      const s = await sheet(page);
      ok(/Free AI isn't available in a phone's browser/.test(s.none) && !/runs on (your|this) (laptop|computer)/i.test(s.text), "390px phone browser: it says plainly that free AI isn't available here (and never that it runs on your laptop): " + s.none);
      const fit = await page.evaluate(() => { const b = document.querySelector("dialog[open] .ai-on-rec .btn.primary").getBoundingClientRect(); return document.documentElement.scrollWidth <= innerWidth + 1 && b.bottom <= innerHeight && b.right <= innerWidth; });
      ok(fit, "390px: nothing scrolls sideways and the recommended button is on screen");
      ok(page.errs.length === 0, "no errors (phone): " + page.errs.join(" | "));
      await ctx.close();
    }
    console.log(`\nai-turn-on e2e: ${n} checks passed`);
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
