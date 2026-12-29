// node tests/search-open.e2e.js
// Search on a phone fades in where it stays (it used to slide up behind the keyboard and then be suddenly there), its box has the focus at once,
// and its first list doesn't wait for the index of every card and note: typing right away still finds them
const path = require("path"), assert = require("assert");
const {chromium, executablePath} = require("./pw");
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
const SEED = {v: 2, updated: 1, settings: {}, notes: [], files: [], events: [], tasks: [], courses: [{id: "c1", name: "Physics", code: "PHYS 1", color: "#3B6FE0"}],
  decks: [{id: "d1", name: "Thermodynamics", courseId: "c1", created: 1, cards: [{id: "k1", front: "Entropy", back: "Disorder", box: 0, seen: 0, right: 0, wrong: 0}]}]};
(async () => {
  const browser = await chromium.launch({executablePath}), errs = [];
  try {
    const open = async (reducedMotion) => {
      const ctx = await browser.newContext({viewport: {width: 402, height: 874}, isMobile: true, hasTouch: true, reducedMotion});
      await ctx.addInitScript(seed => { for (const k of [["studioso:sb", '"local"'], ["sb:onboarded", "1"], ["studyboard:tour", "1"], ["studioso:welcomed", "1"], ["studioso:tour", "done"], ["coursework:v2", JSON.stringify(seed)]]) localStorage.setItem(k[0], k[1]); }, SEED);
      const page = await ctx.newPage(); page.on("pageerror", e => errs.push(e.message));
      await page.goto("file://" + path.join(__dirname, "..", "index.html")); await page.waitForTimeout(1500);
      const at = await page.evaluate(() => { [...document.querySelectorAll('[data-act="search"]')].find(b => b.offsetParent).click();
        const d = document.querySelector("#sxDlg"), c = getComputedStyle(d);
        return {anim: c.animationName, top: d.getBoundingClientRect().top, focus: document.activeElement.id, rows: [...d.querySelectorAll("#sxList [role=option]")].map(r => r.textContent.trim())}; });
      return {ctx, page, at};
    };
    let {ctx, page, at} = await open("no-preference");
    ok(at.anim === "sm-search" && at.top < 40, `it starts in place, not below the screen: ${at.anim}, ${at.top}px from the top`);
    ok(at.focus === "sxQ", "its box has the focus as it opens");
    // (Upload Files is a sixth, for someone signed in)
    ok(at.rows.length === 5 && /^Add a Task/.test(at.rows[0]) && /^Add an Event/.test(at.rows[4]), "the suggested actions are there from the start: " + at.rows.length);
    await page.keyboard.type("entropy"); await page.waitForFunction(() => /Entropy/.test(document.querySelector("#sxList").textContent), null, {timeout: 5000}); ok(true, "typing right away finds a card");
    await page.waitForTimeout(900); ok(await page.evaluate(() => { const d = document.querySelector("#sxDlg"), c = getComputedStyle(d); return d.open && c.opacity === "1" && c.transform === "none"; }), "and it settles fully shown");
    await ctx.close();
    // The iPhone app (html.kb-native): the keyboard is asked for only once Search has faded in, and closing slides a copy that has been drawn first
    ({ctx, page} = await open("no-preference"));
    const app = await page.evaluate(async () => {
      const wait = ms => new Promise(r => setTimeout(r, ms)), d = document.querySelector("#sxDlg"), inp = document.querySelector("#sxQ");
      d.close(); await wait(1300); document.documentElement.classList.add("kb-native");
      let atFocus = null; inp.addEventListener("focus", () => { atFocus = getComputedStyle(d).opacity; }, {once: true});
      [...document.querySelectorAll('[data-act="search"]')].find(b => b.offsetParent).click();
      const first = document.activeElement.id, disabled = inp.disabled; await wait(1500);
      const r = {first, disabled, atFocus, end: document.activeElement.id, covered: !SBMotion.live()};
      d.close(); const tops = []; const t0 = performance.now(); while (performance.now() - t0 < 900) { const g = document.querySelector(".sm-ghost-sheet"); if (g) tops.push(g.getBoundingClientRect().top); await new Promise(q => requestAnimationFrame(q)); }
      // closed again before the keyboard was asked for: it isn't
      [...document.querySelectorAll('[data-act="search"]')].find(b => b.offsetParent).click(); d.close(); await wait(700);
      return Object.assign(r, {start: tops[0], steps: new Set(tops.map(Math.round)).size, late: document.activeElement.id});
    });
    ok(app.first === "sxDlg" && !app.disabled && +app.atFocus > 0.98 && app.end === "sxQ", "in the iPhone app the box takes focus once Search is fully shown: " + JSON.stringify(app));
    ok(app.covered, "the theme behind it rests while Search covers the screen");
    ok(app.start < 2 && app.steps >= 4, "closing slides from where it was, in steps: " + app.steps);
    ok(app.late !== "sxQ", "closed straight away, the keyboard never comes");
    await ctx.close();
    ({ctx, page, at} = await open("reduce"));
    ok(at.anim === "none", "with less motion asked for, it's simply there: " + at.anim);
    await page.click('#sxList [role="option"]'); await page.waitForTimeout(500);
    ok(await page.evaluate(() => !document.querySelector("#sxDlg").open && !!document.querySelector("dialog[open] form.sheet")), "a suggested action still does its job (Add a Task)");
    await ctx.close();
    ok(!errs.length, "no page errors " + errs.join(" | ")); console.log("search-open.e2e: " + n + " checks passed");
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
