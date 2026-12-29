// node tests/phone-study-header.e2e.js
// On a phone: the header stands still (the logo as the focus timer counts down, everything when a sheet opens in a session); a deck's Study
// asks Study Due or Study All; a rating past the end of the course says "never"; a tap while the page is busy still opens the deck
// (Chromium hands the finger's lift over before timers, so it passed before holdTimer too: the lost taps were on iPhones)
const path = require("path"), assert = require("assert");
const {chromium, executablePath} = require("./pw");
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
const day = k => { const d = new Date(); d.setDate(d.getDate() + k); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
const card = (i, o) => Object.assign({id: "k" + i, front: "Term " + i, back: "Meaning " + i, box: 0, seen: 0, right: 0, wrong: 0}, o);
const known = {box: 5, seen: 6, right: 6, last: day(-60), rate: "good"};
const cards = [...Array(70)].map((_, i) => card(i, i < 3 ? Object.assign({}, known, {due: day(0)}) : Object.assign({}, known, {last: day(-2), due: day(28)})));
const SEED = {v: 2, updated: 1, settings: {}, notes: [], files: [], events: [], tasks: [],
  courses: [{id: "c1", name: "Psychology", code: "PSYC 1010", color: "#3B6FE0", classDates: {from: day(-60), until: day(20)}}, {id: "c2", name: "Biology", code: "BIOL 1", color: "#1E9E74", classDates: {from: day(-200), until: day(-20)}}],
  decks: [{id: "d1", name: "Key Terms", courseId: "c1", created: 1, cards}, {id: "d2", name: "Old Course", courseId: "c2", created: 1, cards: cards.slice(0, 3).map(c => Object.assign({}, c, {id: "o" + c.id}))}]};
(async () => {
  const browser = await chromium.launch({executablePath}), errs = [];
  try {
    const ctx = await browser.newContext({viewport: {width: 402, height: 874}, isMobile: true, hasTouch: true});
    await ctx.addInitScript(seed => { try { if (!localStorage.getItem("coursework:v2")) { for (const k of [["studioso:sb", '"local"'], ["sb:onboarded", "1"], ["studyboard:tour", "1"], ["studioso:welcomed", "1"], ["studioso:tour", "done"], ["coursework:v2", JSON.stringify(seed)]]) localStorage.setItem(k[0], k[1]); } } catch (e) {} }, SEED);
    const page = await ctx.newPage(); page.on("pageerror", e => errs.push(e.message));
    await page.goto("file://" + path.join(__dirname, "..", "index.html")); await page.waitForTimeout(1500);
    await page.evaluate(() => { document.querySelectorAll("dialog[open]").forEach(d => d.close()); const d = document.createElement("div"); d.id = "sceneArt"; document.body.prepend(d); });
    const act = (a, id) => page.evaluate(([a, id]) => { const b = document.createElement("button"); b.dataset.act = a; if (id) b.dataset.id = id; b.hidden = true; document.body.appendChild(b); b.click(); b.remove(); }, [a, id]);
    const decks = async () => { await page.evaluate(() => document.querySelector('nav.tabs [data-tab="flashcards"]').click()); await page.waitForTimeout(500); };
    const opts = () => page.evaluate(() => [...document.querySelectorAll("#dlg[open] .st-pick .menu-list button")].map(b => b.innerText.replace(/\s+/g, " ").trim()));
    const count = () => page.evaluate(() => document.querySelector("#view .sess-meta .mini").textContent);

    // Study: due or all
    await decks(); await act("fc-study", "d1"); await page.waitForSelector("#dlg[open] .st-pick");
    let o = await opts(); ok(o.length === 2 && /^Study Due 3 cards due$/.test(o[0]) && /^Study All .*70 cards$/.test(o[1]), "Study asks: " + o.join(" | "));
    await page.click('[data-act="fc-study-all"]'); await page.waitForSelector("#view .sess-head"); ok(await count() === "1 of 70", "Study All takes every card, past a session's usual 60: " + await count());
    await decks(); await act("fc-study", "d1"); await page.waitForSelector("#dlg[open] .st-pick"); await page.click('[data-act="fc-study-due"]'); await page.waitForSelector("#view .sess-head"); ok(await count() === "1 of 3", "Study Due takes the due ones: " + await count());

    // the rating buttons
    const rates = () => page.evaluate(() => [...document.querySelectorAll(".rate-btn")].map(b => b.innerText.replace(/\s+/g, " ").trim()));
    await act("fc-flip"); await page.waitForSelector(".rate-btn"); let r = await rates();
    const days = r.map(x => +(x.match(/(\d+) day/) || [])[1] || 0);
    ok(!r.some(x => /never/.test(x)) && days.every(d => d <= 20), "20 days of the course left: reviews are pulled in before it ends: " + r.join(" | "));
    // (a card Smart Review expects to be remembered at the end anyway keeps its own long gap)
    const safe = async f => { await page.evaluate(f); await act("fc-flip"); await act("fc-flip"); await page.waitForTimeout(150); return rates(); };
    r = await safe(() => { window.__safe = SBPRO.examSafe; SBPRO.examSafe = () => true; });
    ok(/today/.test(r[0]) && /never/.test(r[3]) && !r.some(x => (+(x.match(/(\d+) day/) || [])[1] || 0) > 20), "a gap that goes past the end says never: " + r.join(" | "));

    await page.evaluate(() => { SBPRO.examSafe = window.__safe; });
    // the header, in a session: the same with a sheet open
    const head = () => page.evaluate(() => ["header.top .logo", "#pomoBtn", '.head-actions [data-act="menu"], .head-actions .icon-btn:last-child'].map(s => { const e = document.querySelector(s).getBoundingClientRect(); return [e.left, e.top, e.width].map(v => Math.round(v * 10) / 10).join(","); }).join(" / "));
    const h0 = await head(); await act("menu"); await page.waitForSelector("#dlg[open]"); await page.waitForTimeout(400); const h1 = await head();
    ok(await page.evaluate(() => { const b = document.querySelector(".mo-hold"); return b.classList.contains("mo-head") && getComputedStyle(b).visibility === "hidden"; }) && h0 === h1, `Settings open: the logo and buttons haven't moved (${h0} -> ${h1})`);
    await page.evaluate(() => document.querySelectorAll("dialog[open]").forEach(d => d.close())); await page.waitForTimeout(300);

    // a course that's over: its cards are being kept up, so their days show
    await decks(); await act("fc-study", "d2"); await page.waitForSelector("#view .sess-head"); ok(!(await opts()).length, "every card due: no question, it just starts");
    await act("fc-flip"); await page.waitForSelector(".rate-btn"); r = await rates(); ok(!r.some(x => /never/.test(x)), "a course that has ended: " + r.join(" | "));

    // a finger's tap on a deck with the page busy for half a second in the middle of it (the hold to move a deck used to win)
    await decks();
    const tile = await page.evaluate(() => { const e = document.querySelector('[data-rv="d1"] [data-act="fc-open"]'); e.scrollIntoView({block: "center"}); const q = e.getBoundingClientRect(); return [q.left + q.width / 2, q.top + q.height / 2]; });
    const cdp = await ctx.newCDPSession(page);
    await page.evaluate(() => { window.__drag = 0; new MutationObserver(() => { if (document.body.classList.contains("rv-dragging")) window.__drag++; }).observe(document.body, {attributes: true, attributeFilter: ["class"]}); document.addEventListener("pointerdown", () => setTimeout(() => { const t = performance.now(); while (performance.now() - t < 550); }, 0), {once: true}); });
    await cdp.send("Input.dispatchTouchEvent", {type: "touchStart", touchPoints: [{x: tile[0], y: tile[1]}]});
    await cdp.send("Input.dispatchTouchEvent", {type: "touchEnd", touchPoints: []});
    await page.waitForTimeout(900); ok(await page.evaluate(() => !!document.querySelector(".deck-head") && !window.__drag), "one tap opens the deck even while the page is busy");
    // held for real, it still lifts
    await decks(); await cdp.send("Input.dispatchTouchEvent", {type: "touchStart", touchPoints: [{x: tile[0], y: tile[1]}]}); await page.waitForTimeout(700);
    ok(await page.evaluate(() => document.body.classList.contains("rv-dragging")), "a held deck still lifts to be moved"); await cdp.send("Input.dispatchTouchEvent", {type: "touchEnd", touchPoints: []}); await page.waitForTimeout(500);

    // the logo as the timer counts down through its narrowest and widest times
    // (planted as the page loads: the page being left saves its own timer over one put there before)
    await ctx.addInitScript(() => { const l = Date.now(); localStorage.setItem("studioso:pomo", JSON.stringify(Object.assign(JSON.parse(localStorage.getItem("studioso:pomo") || "{}"), {mode: "focus", running: true, len: 25 * 60000, left: 0, endAt: l + 20 * 60000}))); });
    for (const width of [320, 375, 402]) {
      await page.setViewportSize({width, height: 874}); await page.evaluate(() => { document.querySelector("#sceneArt") && document.querySelector("#sceneArt").remove(); });
      await page.reload(); await page.waitForFunction(() => { const t = document.querySelector("#pomoBtnTime"); return t && !t.hidden && /:/.test(t.textContent); }, null, {timeout: 15000}); await page.evaluate(() => document.fonts.ready.then(() => 1)); await page.waitForTimeout(1500); await page.evaluate(() => document.querySelectorAll("dialog[open]").forEach(d => d.close()));
      const w = await page.evaluate(() => { const t = document.querySelector("#pomoBtnTime"), g = document.querySelector("header.top .logo"); return {on: !t.hidden, w: ["25:00", "20:00", "11:11", "10:00", "9:59", "4:47", "1:11", "0:01"].map(c => { t.textContent = c; return [Math.round(g.getBoundingClientRect().width * 10) / 10, t.scrollWidth <= t.clientWidth + 1]; }), over: document.documentElement.scrollWidth > innerWidth}; });
      ok(w.on && new Set(w.w.map(x => x[0])).size === 1 && w.w.every(x => x[1]) && !w.over, `${width}px: the logo is ${w.w[0][0]}px whatever the timer says: ${JSON.stringify(w)}`);
    }
    ok(!errs.length, "no page errors " + errs.join(" | ")); console.log("phone-study-header.e2e: " + n + " checks passed");
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
