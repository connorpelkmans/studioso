// node tests/pomo-routines-phone.e2e.js
// The Focus timer's routine picker on a phone looks as it does on a computer: two columns in a rounded (not pill) track, each
// routine's times in words, New Routine (with its name) in the last place. Nothing scrolls or is cut, on small phones, with extra
// large text or with routines of your own.
const assert = require("assert"), path = require("path");
const {chromium, executablePath} = require("./pw");
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
const own = [1, 2, 3, 4].map(i => ({id: "own" + i, name: "Mine " + i, focus: 30 + i, short: 5, long: 15, every: 4}));
const seed = routines => ({v: 2, updated: 1, settings: routines ? {routines} : {}, tasks: [], notes: [], files: [], events: [], courses: [], decks: []});
(async () => {
  const browser = await chromium.launch({executablePath}), errs = [];
  try {
    for (const [w, ts, routines] of [[402, "", null], [320, "", null], [320, "xl", null], [390, "", own]]) {
      const label = `${w}px${ts ? " " + ts + " text" : ""}${routines ? " + 4 own routines" : ""}`;
      const ctx = await browser.newContext({viewport: {width: w, height: 844}, isMobile: true, hasTouch: true});
      await ctx.addInitScript(([s]) => { try { if (!localStorage.getItem("coursework:v2")) { localStorage.setItem("studioso:sb", '"local"'); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studyboard:tour", "1"); localStorage.setItem("studioso:welcomed", "1"); localStorage.setItem("studioso:tour", "done"); localStorage.setItem("studyboard:paywall-test", "1"); localStorage.setItem("coursework:v2", JSON.stringify(s)); } } catch (e) {} }, [seed(routines)]);
      const page = await ctx.newPage(); page.on("pageerror", e => errs.push(e.message));
      await page.goto("file://" + path.join(__dirname, "..", "index.html")); await page.waitForTimeout(1500);
      if (ts) await page.evaluate(t => { document.documentElement.dataset.ts = t; }, ts);
      await page.evaluate(() => document.querySelectorAll("dialog[open]").forEach(d => d.close()));
      await page.evaluate(() => { const b = document.createElement("button"); b.dataset.act = "pomo-open"; b.hidden = true; document.body.appendChild(b); b.click(); b.remove(); });
      await page.waitForSelector("#pomoDlg .pr-chips"); await page.waitForTimeout(500);
      const g = await page.evaluate(() => {
        const t = document.querySelector("#pomoDlg .pr-chips"), kids = [...t.children], tops = kids.map(k => Math.round(k.getBoundingClientRect().top));
        const clipped = [...t.querySelectorAll(".rt-chip b, .rt-chip > span")].filter(e => e.scrollWidth > e.clientWidth + 1).map(e => e.textContent);
        const words = [...t.querySelectorAll(".rt-chip:not(.pr-new)")].map(e => [...e.querySelectorAll(":scope > span")].map(x => x.textContent).join(", "));
        return {n: kids.length, rows: new Set(tops).size, words, add: t.lastElementChild.matches(".pr-new") ? t.lastElementChild.innerText.replace(/\s+/g, " ").trim() : "", radius: getComputedStyle(t).borderRadius, scrolls: t.scrollWidth > t.clientWidth + 1, sw: t.scrollWidth, cw: t.clientWidth, clipped};
      });
      ok(g.rows === Math.ceil(g.n / 2), `${label}: all ${g.n} chips sit two to a row (${g.rows})`);
      ok(g.words[0] === "25 min focus, 5 min break, 4 rounds" && g.words.every(x => /^\d+ min focus, \d+ min break, \d+ rounds$/.test(x)), `${label}: times are in words: ${g.words.join(" | ")}`);
      ok(g.radius === "16px", `${label}: the track is a rounded rectangle like on a computer (${g.radius})`);
      ok(/^\+ ?New Routine/.test(g.add), `${label}: New Routine is last, with its name (${g.add})`);
      ok(!g.scrolls && !g.clipped.length, `${label}: nothing scrolls (sw ${g.sw}/${g.cw}) and every name and time shows whole${g.clipped.length ? " (cut: " + g.clipped.join(", ") + ")" : ""}`);
      await ctx.close();
    }
    ok(!errs.length, "no page errors" + (errs.length ? ": " + errs.join(" | ") : ""));
    console.log("pomo-routines-phone.e2e: " + n + " checks passed");
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
