// Browser test for the stats page's tabs and its figures from supabase-stats-more.sql: node tests/stats-tabs.e2e.js
// The page against a stand-in Supabase client, with made-up totals for a school year from now, then with next to no data, then without the function.
// Screenshots of each tab go to SHOTS (default: the system temp folder).
const path = require("path"), fs = require("fs"), os = require("os"), assert = require("assert");
const {chromium, executablePath} = require("./pw");
const ROOT = path.join(__dirname, ".."), SITE = "https://site.test", SHOTS = process.env.SHOTS || path.join(os.tmpdir(), "stats-tabs-shots");
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
const TYPES = {".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".webp": "image/webp", ".png": "image/png", ".woff2": "font/woff2", ".svg": "image/svg+xml"};
const day = k => new Date(Date.now() - k * 864e5).toISOString().slice(0, 10);
const TABS = ["overview", "new", "back", "use", "plans", "feedback", "reports", "health", "numbers"];
const NEW = ["st-journey", "st-signin", "st-recent", "st-connect", "st-lms", "st-plan-mix", "st-after"];
function launch(days) {
  const rows = [], cohorts = [], usage = [];
  for (let k = days; k >= 1; k--) {
    const w = 1 + 0.4 * Math.sin(k / 1.1), g = 1 + (days - k) / days;
    rows.push({day: day(k), signups: Math.round(6 * w * g), active_accounts: Math.round(80 * w * g), devices_no_account: Math.round(40 * w * g), devices_account: 90, people_studied: Math.round(30 * w), decks_studied: Math.round(55 * w), quizzes: Math.round(14 * w),
      group_joins: 2, deck_adds: 3, invite_joins: Math.round(w), new_with_course: 5, new_with_task: 4, new_with_deck: 2, paying: Math.round(30 * g), trials: 40, active_7d: Math.round(300 * g), active_30d: Math.round(700 * g)});
    [1, 7, 30].forEach(a => { if (k - a >= 1) cohorts.push({day: day(k - a), cohort: day(k), active: a === 1 ? 4 : a === 7 ? 3 : 2}); });
    [["sum", "reports", 60], ["sum", "focus_minutes", 900], ["sum", "cards_reviewed", 2100], ["feature", "tab_board", 55], ["feature", "tab_flashcards", 31], ["feature", "syllabus_import", 6], ["feature", "from_tiktok", 4], ["feature", "from_search", 3],
      ["feature", "from_reel_exam", 2], ["feature", "from_friend", 1], ["feature", "ob_started", 6], ["feature", "ob_finished", 4], ["feature", "ob_skipped", 2], ["feature", "ob_skip_at_area", 2], ["lang", "en", 50], ["lang", "es", 10],
      ["load", "under_1s", 20], ["load", "1_2s", 25], ["load", "4_8s", 3], ["version", "1.16.0", 100], ["deleted", "older", 1]].forEach(([kind, key, c]) => usage.push({day: day(k), kind, key, n: c}));
  }
  return {today: {active_accounts: 121, signups: 9, paying: 58, trials: 41, decks_studied: 60, quizzes: 12}, days: rows, cohorts, setup: [{cohort: day(20), signups: 10, set_up: 4, d7_set_up: 3, d7_other: 2}], survey: {answers: 52, very: 23, somewhat: 20, not: 9, na: 3, benefits: [], calls: []},
    totals: {accounts: 1840, invite_rewards: 60}, versions: {}, platforms: [{day: day(1), platform: "web", n: 60}, {day: day(1), platform: "ios", n: 44}],
    usage: {rows: usage, upgrades: [{reason: "Mock Exam", event: "shown", n: 220}, {reason: "Mock Exam", event: "buy", n: 14}], errors: [{day: day(1), release: "1.16.0", n: 12, kinds: 3}], credits: [{day: day(1), earned: 900, bought: 100, spent: 640}],
      feedback: [{category: "bug", n: 9, open: 4}, {category: "idea", n: 5, open: 1}], library: {kinds: {course: 1200, task: 1300, deck: 600, note: 500, event: 300}, in_groups: 210, group_count: 48, reminders: 420, storage: {data_bytes: 4e8, file_bytes: 6e9, backup_bytes: 1e8, with_files: 300}},
      invites: {joined: 30, counted: 18, waiting: 9, held: 3}}};
}
const more = days => ({days, previous: {days, signups: Math.round(days * 6), active_accounts: days * 70, people_studied: days * 25, decks_studied: days * 60, quizzes: days * 14},
  journey: {signups: 270, confirmed: 251, added: 198, set_up: 92, week_of: 210, week: 96, month_of: 0, month: 0, paying: 11}, signin: [{provider: "google", n: 900, new: 140}, {provider: "apple", n: 420, new: 60}, {provider: "azure", n: 90, new: 11}, {provider: "email", n: 500, new: 70}],
  after: {ended: 190, paying: 12, gifted: 20, active: 61, quiet: 97}, plan: {paying: 58, monthly: 30, quarterly: 8, yearly: 18, lifetime: 2, no_term: 0, plus: 6, website: 40, apple: 14, google: 4, ending: 5, lapsed: 9, gifted: 33},
  now_day: day(1), then_day: day(days), now: {recent: {week: 610, month: 400, quarter: 380, older: 400, never: 50}, connect: {two_devices: 640, school_sync: 700, calendar_sync: 120, quick_capture: 80, friend: 300, shared: 90}, lms: {canvas: 410, brightspace: 130, blackboard: 70, moodle: 60, classroom: 30}},
  then: {recent: {week: 540, month: 420, quarter: 380, older: 350, never: 40}, connect: {two_devices: 500, school_sync: 600}, lms: {canvas: 380}}});
const HOLIDAY = {accounts: 1800, themes: [{key: "halloween-2027", seen: 50, wore: 10, ended: 9, pro: 2, paying: 1}, {key: "newyear-2027", seen: 400, wore: 130, ended: 100, pro: 12, paying: 3, guests_seen: 90, guests_wore: 21, guests_pro: 1}, {key: "newyear-2028", seen: 4, wore: 2}],
  gifts: [{key: "2026", opened: 210, seen: 0}, {key: "ny2027", opened: 300, seen: 420, guests_opened: 33, guests_seen: 40}]};
const STYLE = {accounts: 1800, active: 900, off: 200, themes: [{skin: "classic", n: 900, active: 300, paying: 4, chose: 100}, {skin: "ocean", n: 500, active: 400, paying: 30, chose: 500}, {skin: "photo", n: 300, active: 150, paying: 20, chose: 300}, {skin: "lavender", n: 100, active: 50, paying: 0, chose: 100}],
  companions: [{skin: "classic", own: -1, plain: -1, n: 700, active: 200, paying: 4}, {skin: "lavender", own: -1, plain: 1, n: 100, active: 50, paying: 0}, {skin: "ocean", own: -1, plain: 1, n: 300, active: 260, paying: 10}, {skin: "ocean", own: 1, plain: -1, n: 200, active: 140, paying: 20}, {skin: "photo", own: 2, plain: -1, n: 250, active: 100, paying: 15}, {skin: "photo", own: -1, plain: 0, n: 50, active: 50, paying: 5}],
  picked: [{theme: "ocean", slot: 1, n: 260}, {theme: "plain", slot: 1, n: 180}, {theme: "sakura", slot: 2, n: 12}, {theme: "ph-x", slot: 1, n: 3}]};
const EMPTY = {today: {}, days: [{day: day(1), signups: 0, active_accounts: 0}], cohorts: [], totals: {accounts: 1}, versions: {}};
const EMPTY_MORE = {days: 30, previous: {days: 0, signups: 0}, journey: {signups: 0}, signin: [], after: {ended: 0}, plan: {paying: 0}, now_day: day(1), then_day: day(1), now: {recent: {never: 0}}, then: {}};
// reports people sent: one trying to be HTML, an AI response, and enough for a second page
const PX = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";
const REPORTS = [{id: "r1", category: "bug", status: "new", message: "The timer stops.\n<img src=x onerror=\"window.__HACK=1\"><script>window.__HACK=1</script> " + "verylongword".repeat(30), steps: "1. Start the timer\n2. Lock the phone", email: "student@example.com", account: true, shot: true,
    info: {version: "1.15.11", tab: "focus", plan: "free", ua: "Mozilla/5.0 <b>Safari</b>", online: true, desktop: {platform: "darwin", version: "1.15.11"}, errors: [{ago: "12s", k: "error", m: "TypeError: x is <i>not</i> a function"}]}},
  {id: "r2", category: "ai", status: "seen", message: "This answer was wrong", steps: "Mitochondria make light", email: null, account: false, shot: false, info: {version: "1.15.10", errors: []}}]
  .concat(Array.from({length: 28}, (_, i) => ({id: "o" + i, category: "idea", status: "fixed", message: "Idea number " + i, steps: null, email: null, account: true, shot: false, info: null}))).map((r, i) => Object.assign({at: new Date(Date.now() - i * 36e5).toISOString()}, r));
const INBOX = `(() => { const R = ${JSON.stringify(REPORTS).replace(/<\//g, "<\\/")}; const tally = k => R.reduce((a, r) => (a[r[k]] = (a[r[k]] || 0) + 1, a), {});
  window.__INBOX = (fn, a) => { if (window.__MORE === "missing") return {data: null, error: {code: "PGRST202", message: "Could not find the function"}};
    if (window.__FAIL) return {data: null, error: {message: "no connection"}};
    if (fn === "studyboard_report_shot") return {data: ${JSON.stringify(PX)}, error: null};
    if (fn === "studyboard_report_mark") { const r = R.find(x => x.id === a.p_id); if (r) r.status = a.p_status; return {data: !!r, error: null}; }
    if (window.__LAUNCH.any.totals && window.__LAUNCH.any.totals.accounts === 1) return {data: {reports: [], more: false, status: {}, category: {}}, error: null};
    let l = R.filter(r => (!a.p_status || r.status === a.p_status) && (!a.p_category || r.category === a.p_category) && (!a.p_search || r.message.toLowerCase().includes(a.p_search.toLowerCase())));
    if (a.p_after) l = l.slice(l.findIndex(r => r.id === a.p_after) + 1);
    return {data: {reports: l.slice(0, 25), more: l.length > 25, status: tally("status"), category: tally("category")}, error: null}; }; })();`;
const STUB = INBOX + `window.__CALLS = []; window.supabase = {createClient: () => ({
  auth: {getSession: async () => ({data: {session: {user: {email: "owner@example.com"}}}})},
  rpc: async (fn, a) => { window.__CALLS.push([fn, a && a.p_days]); if (/^studyboard_report/.test(fn)) return JSON.parse(JSON.stringify(window.__INBOX(fn, a))); return fn === "studyboard_launch_stats" ? {data: window.__LAUNCH[a.p_days] || window.__LAUNCH.any, error: null}
    : fn === "studyboard_more_stats" ? (window.__MORE === "missing" ? {data: null, error: {code: "PGRST202", message: "Could not find the function"}} : {data: window.__MORE[a.p_days] || window.__MORE.any, error: null}) : fn === "studyboard_style_stats" ? (window.__MORE === "missing" ? {data: null, error: {code: "PGRST202", message: "Could not find the function"}} : {data: window.__STY, error: null}) : fn === "studyboard_holiday_stats" ? (window.__MORE === "missing" ? {data: null, error: {code: "PGRST202", message: "Could not find the function"}} : {data: window.__HOL, error: null}) : {data: {}, error: null}; }
})};`;
(async () => {
  fs.mkdirSync(SHOTS, {recursive: true});
  const browser = await chromium.launch({executablePath});
  const open = async (w, h, L, M, {hash = "", dark = false} = {}) => {
    const ctx = await browser.newContext({viewport: {width: w, height: h}, colorScheme: dark ? "dark" : "light"});
    await ctx.addInitScript({content: `window.__LAUNCH = ${JSON.stringify(L)}; window.__MORE = ${JSON.stringify(M)}; window.__STY = ${JSON.stringify(L === EMPTY || (L && L.any === EMPTY) ? {} : STYLE)}; window.__HOL = ${JSON.stringify(L === EMPTY || (L && L.any === EMPTY) ? {} : HOLIDAY)};`});
    await ctx.route(`${SITE}/**`, route => {
      const p = decodeURIComponent(new URL(route.request().url()).pathname);
      if (/\/vendor\/supabase-js/.test(p)) return route.fulfill({status: 200, contentType: "text/javascript", body: STUB});
      if (p === "/website/config.js") return route.fulfill({status: 200, contentType: "text/javascript", body: 'window.STUDYBOARD_SITE = {SUPABASE_URL: "https://sb.test", SUPABASE_ANON_KEY: "anon"};'});
      const f = path.join(ROOT, p.endsWith("/") ? p + "index.html" : p); if (!f.startsWith(ROOT) || !fs.existsSync(f)) return route.fulfill({status: 404, body: ""});
      let body = fs.readFileSync(f); if (p === "/website/stats/") body = body.toString().replace(/ integrity="[^"]+"/, "");   // the stand-in client isn't the real file
      route.fulfill({status: 200, contentType: TYPES[path.extname(f)] || "application/octet-stream", body});
    });
    const page = await ctx.newPage(); page.errs = []; page.on("pageerror", e => page.errs.push(e.message)); page.on("console", m => { if (m.type() === "error" && !/404/.test(m.text())) page.errs.push(m.text()); });
    await page.goto(`${SITE}/website/stats/${hash}`);
    await page.waitForFunction(() => { const e = document.getElementById("st-after"); return e && e.textContent && !/Loading/.test(e.textContent); }, null, {timeout: 10000});
    return {ctx, page};
  };
  const shown = page => page.evaluate(() => [...document.querySelectorAll(".st-panel")].filter(p => !p.hidden).map(p => p.id.slice(5)));
  const text = (page, id) => page.evaluate(i => document.getElementById(i).textContent.replace(/\s+/g, " "), id);
  const L = {30: launch(30), 182: launch(182), 364: launch(364), any: launch(30)}, M = {30: more(30), 364: more(364), any: more(30)};
  try {
    let {ctx, page} = await open(1280, 900, L, M);
    ok((await shown(page)).join() === "overview" && (await page.$$eval("[role=tab]", t => t.map(x => x.dataset.tab).join())) === TABS.join(), "9 tabs, starting on Overview, one shown at a time");
    ok(await page.evaluate(() => [...document.querySelectorAll("#st-body [id^=st-]")].every(e => !/^st-(t|p)-/.test(e.id) ? e.closest(".st-panel") : true)), "every figure is in a tab");
    for (const t of TABS) {
      await page.click(`#st-t-${t}`);
      ok((await shown(page)).join() === t && await page.evaluate(x => location.hash === "#" + x && document.querySelectorAll('[role=tab][aria-selected="true"]').length === 1, t), t + ": opens, and is in the address");
      ok(!/NaN|undefined|null|Infinity/.test(await text(page, "st-p-" + t)), t + ": no broken numbers " + ((await text(page, "st-p-" + t)).match(/.{0,60}(NaN|undefined|null|Infinity).{0,30}/) || [""])[0]);
      await page.screenshot({path: path.join(SHOTS, `desktop-${t}.png`), fullPage: true});
    }
    // Reports
    const note = () => text(page, "st-rp-note"), cards = () => page.$$eval(".st-rp", c => c.length), until = (fn, a) => page.waitForFunction(fn, a, {timeout: 5000});
    await page.click("#st-t-feedback"); await page.click('#st-p-feedback a[href="#reports"]'); await until(() => !document.getElementById("st-p-reports").hidden);
    ok(await cards() === 25 && /1 of 30 still new/.test(await note()) && /^1/.test(await text(page, "st-t-reports-n")), "Reports: the newest 25, and how many are new, on the tab too: " + await note());
    const c1 = await page.evaluate(() => document.querySelector(".st-rp").innerText);
    ok(/The timer stops\.\n<img src=x/.test(c1) && /2\. Lock the phone/.test(c1) && /student@example\.com/.test(c1) && /Version 1\.15\.11 · On focus · Plan: free · Signed in/.test(c1), "a report is there in full, with its line breaks");
    ok(await page.evaluate(() => !window.__HACK && !document.querySelector(".st-rp img, .st-rp script, .st-rp i, .st-rp dd b")), "HTML in a report is only ever text");
    await page.click(".st-rp summary"); ok(/TypeError: x is <i>not<\/i> a function/.test(await page.textContent(".st-rp details")) && /Desktop app\s*darwin 1\.15\.11/.test(await page.evaluate(() => document.querySelector(".st-rp details").innerText)), "technical details and recent errors");
    ok(/The AI Response/.test(await page.textContent(".st-rp:nth-child(2)")) && !(await page.locator(".st-rp:nth-child(2) [data-rp=shot]").count()), "a reported AI response is named as one; no screenshot button without a screenshot");
    await page.click("[data-rp=shot]"); await until(() => { const i = document.querySelector(".st-rp-img"); return i && i.complete && i.naturalWidth > 0; }); ok(true, "the screenshot shows, allowed by the page's own security rules");
    await page.click("[data-rp=shot]"); ok(await page.locator(".st-rp-img").isHidden(), "and hides");
    await page.screenshot({path: path.join(SHOTS, "desktop-reports-open.png")});
    await page.click("#st-rp-more"); await until(() => document.querySelectorAll(".st-rp").length === 30);
    ok(await page.locator("#st-rp-more").isHidden() && await page.evaluate(() => document.activeElement === document.querySelectorAll(".st-rp")[25]), "Show More adds the rest, and the keyboard goes on from there");
    await page.evaluate(() => { window.__FAIL = 1; }); await page.selectOption(".st-rp [data-rp=mark]", "fixed"); await until(() => /Couldn't save/.test(document.querySelector(".st-rp-say").textContent));
    ok(await page.inputValue(".st-rp [data-rp=mark]") === "new" && /1 of 30/.test(await note()), "a mark that didn't save goes back and says so"); await page.evaluate(() => { window.__FAIL = 0; });
    await page.selectOption(".st-rp [data-rp=mark]", "fixed"); await until(() => /Marked Fixed/.test(document.querySelector(".st-rp-say").textContent));
    ok(/0 of 30 still new/.test(await note()) && await page.locator("#st-t-reports-n").isHidden(), "Fixed: saved, and the counts follow");
    await page.selectOption("#st-rp-status", "seen"); await until(() => document.querySelectorAll(".st-rp").length === 1); ok(/This answer was wrong/.test(await text(page, "st-rp-list")), "by status");
    await page.selectOption("#st-rp-status", ""); await page.fill("#st-rp-q", "NUMBER 27"); await until(() => document.querySelectorAll(".st-rp").length === 1); ok(/Idea number 27/.test(await text(page, "st-rp-list")), "search");
    await page.fill("#st-rp-q", "nothing like it"); await until(() => /No reports match/.test(document.getElementById("st-rp-note").textContent)); ok(await cards() === 0, "nothing found says so");
    await page.fill("#st-rp-q", ""); await until(() => document.querySelectorAll(".st-rp").length === 25);
    await page.click("#st-t-numbers"); await page.focus("#st-t-numbers"); await page.keyboard.press("ArrowRight");
    ok((await shown(page)).join() === "overview" && await page.evaluate(() => document.activeElement.id === "st-t-overview" && document.activeElement.tabIndex === 0), "arrow keys move between tabs and wrap around");
    await page.keyboard.press("End"); ok((await shown(page)).join() === "numbers", "End goes to the last tab");
    // further down one tab, the next one starts at its top, under the row
    await page.evaluate(() => window.scrollTo(0, 900)); await page.click("#st-t-use"); await page.waitForTimeout(100);
    ok(await page.evaluate(() => { const b = document.querySelector(".st-tabs").getBoundingClientRect(), p = document.getElementById("st-p-use").getBoundingClientRect(); return b.top >= 60 && Math.abs(p.top - b.bottom) < 12; }), "the row stays under the top bar, and a new tab starts at its top");
    ok(await page.evaluate(() => [...document.querySelectorAll("#st-p-use .st-hf")].some(e => e.style.width === "100%")), "bars drawn in a tab that was hidden have their widths");

    const g = await text(page, "st-glance"), sumNew = L[30].days.reduce((a, r) => a + r.signups, 0);
    ok(g.includes(`New Accounts${sumNew}Up from 180`) && /Decks Studied[\d,]+Down from 1,800/.test(g), "this period against the one before: " + g);
    ok(/Next Milestone2,5001,840 accounts now\. Around \w+ \d+, \d{4} at this pace/.test(g), "the next milestone, at this pace");
    ok(/Made an account270100%Confirmed email25193%Added something19873%Set up in 24 hours9234%Here after a week9646%Here after a month0too earlyPaying114%/.test(await text(page, "st-journey")), "the journey, in order; later steps are of the accounts old enough: " + await text(page, "st-journey"));
    ok(/TikTok120/.test(await text(page, "st-sources")) && /Link: reel exam60/.test(await text(page, "st-sources")) && !/from/i.test(await text(page, "st-features")), "where new devices came from, your own link by name, apart from the features");
    ok(/This week610\+70/.test(await text(page, "st-recent")) && /1 to 4 weeks ago400−20/.test(await text(page, "st-recent")), "when accounts were last active, with the change");
    ok(/5 set to end/.test(await text(page, "st-plan-mix")) && /Website 40 · App Store 14 · Google Play 4/.test(await text(page, "st-plan-mix")), "the plan mix");
    ok(/Paying126%On gifted Pro2011%Free, still active6132%Free, gone quiet9751%/.test(await text(page, "st-after")), "after the free weeks");
    ok(/Microsoft90\(11\)/.test(await text(page, "st-signin")) && /Canvas410\+30/.test(await text(page, "st-lms")) && /School Sync38%\+100/.test(await text(page, "st-connect")), "sign-in methods, school systems and connected features");
    ok(/^Monday/.test(await text(page, "st-weekday")) && /Sunday[\d.]+$/.test(await text(page, "st-weekday")), "days of the week, Monday first");
    // a year: weeks, not 364 slivers
    await page.selectOption("#st-days", "364"); await page.waitForFunction(() => document.querySelectorAll("#st-charts-new .st-chart:first-child .st-bar").length === 52);
    ok((await shown(page)).join() === "use", "changing the period keeps the tab");
    const hol = await page.evaluate(() => ["st-hol-themes", "st-hol-gifts"].map(id => [...document.querySelectorAll("#" + id + " tbody tr")].map(r => [...r.children].map(c => c.textContent.trim()).join("|"))));
    ok(hol[0].map(r => r.split("|")[0]).join() === "New Year's Eve 2028,Halloween 2027,New Year's Eve 2027" && /\|400 \+90\|130 \+21\|33%\|100\|12 \+1\|3$/.test(hol[0][2]), "holiday themes, newest first: saw, wore, share, ended, Get Pro, paying " + hol[0][2]);
    ok(hol[1].length === 2 && /^New Year's Hat \(2027\)\|300 \+33\|420 \+40$/.test(hol[1][0]) && /^Santa Hat.*\|210\|0$/.test(hol[1][1]), "holiday gifts: opened, and saw it " + hol[1].join(" / "));
    const sty = await page.evaluate(() => ["st-themes", "st-comps"].map(id => [...document.querySelectorAll("#" + id + " tbody tr")].map(r => [...r.children].map(c => c.textContent.trim()).join("|"))));
    ok(sty[0].join(" / ") === "Classic|900|50%|300|4 / Ocean Waves|500|28%|400|30 / Your Photo|300|17%|150|20 / Lavender|100|6%|50|0", "themes in use, most used first: " + sty[0].join(" / "));
    ok(sty[1][0] === "Mochi|Plain themes|750|47%|250|9|0" && sty[1].includes("Ripple|Ocean Waves|300|19%|260|10|0") && sty[1].includes("Tako|Ocean Waves|200|13%|140|20|260") && sty[1].includes("Rubi|Plain themes|100|6%|50|0|180") && sty[1].includes("Tama|Sakura|0|0%|0|0|12") && sty[1].some(r => /^Other\|–\|250/.test(r)), "companions in use, by name: " + sty[1].join(" / "));
    if (process.env.HOLSHOT) { const e = await page.$("#st-hol-themes"); await e.scrollIntoViewIfNeeded(); await page.screenshot({path: process.env.HOLSHOT}); }
    await page.click("#st-t-new"); await page.hover("#st-charts-new .st-chart:first-child .st-bar:nth-of-type(10) .st-hit", {force: true, timeout: 5000});
    ok(/Week of/.test(await page.textContent("#st-charts-new .st-tip:not([hidden])")), "a year shows 52 weeks, and the pointer names the week");
    ok(/Each Week's New Accounts/.test(await text(page, "st-p-back")) && await page.$$eval("#st-cohorts tbody tr", r => r.length) === 52, "new accounts by week over a year");
    await page.click("#st-t-new"); await page.screenshot({path: path.join(SHOTS, "desktop-new-year.png"), fullPage: true});
    ok(!page.errs.length, "no page errors: " + page.errs.join(" | ")); await ctx.close();

    ({ctx, page} = await open(390, 844, L, M, {hash: "#plans", dark: true}));
    ok((await shown(page)).join() === "plans", "an address with a tab opens on it");
    ok(await page.evaluate(() => { const b = document.querySelector(".st-tabs").getBoundingClientRect(), t = document.getElementById("st-t-health"); t.click(); const r = t.getBoundingClientRect(); return r.left >= b.left - 1 && r.right <= b.right + 1; }), "on a phone the open tab is kept in view");
    for (const t of TABS) { await page.evaluate(x => document.getElementById("st-t-" + x).click(), t); ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), t + ": fits a phone"); await page.screenshot({path: path.join(SHOTS, `phone-${t}.png`), fullPage: true}); }
    ok(!page.errs.length, "no page errors on a phone: " + page.errs.join(" | ")); await ctx.close();

    ({ctx, page} = await open(1280, 900, {any: EMPTY}, {any: EMPTY_MORE}));
    ok(!/NaN|undefined|null|Infinity/.test(await text(page, "st-body")) && /No one is paying yet/.test(await text(page, "st-plan-mix")) && /No reports yet/.test(await text(page, "st-rp-note")) && !page.errs.length, "with next to no data: plain notes, no broken numbers: " + page.errs.join(" | ") + ((await text(page, "st-body")).match(/.{60}(NaN|undefined|null|Infinity).{20}/g) || []).join(" / "));
    await ctx.close();
    ({ctx, page} = await open(1280, 900, L, "missing"));
    ok((await Promise.all(NEW.map(i => text(page, i)))).every(t => /Run supabase-stats-more\.sql to see this/.test(t)) && /New Accounts/.test(await text(page, "st-glance")) && !page.errs.length, "before the SQL is run: those cards say so, the rest works");
    ok(/supabase-report-inbox\.sql/.test(await text(page, "st-rp-note")), "and so does Reports");
    await ctx.close();
    // the website carries where a visit came from in its links to the app, stores nothing, and not with Global Privacy Control
    const link = async (url, referer, gpc) => {
      const c = await browser.newContext(); if (gpc) await c.addInitScript(() => Object.defineProperty(navigator, "globalPrivacyControl", {get: () => true}));
      await c.route(`${SITE}/**`, route => { const f = path.join(ROOT, new URL(route.request().url()).pathname); fs.existsSync(f) && fs.statSync(f).isFile() ? route.fulfill({status: 200, contentType: TYPES[path.extname(f)] || "text/plain", body: fs.readFileSync(f)}) : route.fulfill({status: 404, body: ""}); });
      const p = await c.newPage(); await p.goto(SITE + url, referer ? {referer} : {});
      const r = await p.evaluate(() => { const a = document.querySelector('a[href="/website/account/"]'), m = document.createElement("a"); m.href = "https://example.com/x"; document.body.appendChild(m); document.addEventListener("click", e => e.preventDefault()); a.click(); m.click(); return [new URL(a.href).search, m.href, localStorage.length + document.cookie.length]; });
      await c.close(); return r;
    };
    assert.deepStrictEqual(await link("/website/terms.html", "https://www.tiktok.com/"), ["?src=tiktok", "https://example.com/x", 0]); ok(true, "the website's links carry the kind of site the visit came from; other sites' links don't; nothing is stored");
    ok((await link("/website/terms.html?src=reel_exam", "https://www.tiktok.com/"))[0] === "?src=reel_exam", "your own word in the link wins");
    ok((await link("/website/terms.html", "https://www.tiktok.com/", true))[0] === "" && (await link("/website/terms.html"))[0] === "", "not with Global Privacy Control, and nothing when there's nothing to tell");
  } finally { await browser.close(); }
  console.log(`\nstats-tabs: ${n} checks passed`);
})().catch(e => { console.error(e); process.exit(1); });
