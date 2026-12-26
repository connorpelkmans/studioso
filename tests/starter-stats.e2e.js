// Browser test for the stats page's Starter AI section (website/stats/): node tests/starter-stats.e2e.js
// The page against a stand-in Supabase client: the launch figures, then studyboard_starter_stats with fixture data (counts under 5
// as "<5", a rate hidden for a small group), and without the function (it says to run supabase-starter-analytics.sql).
// Screenshots of the section (desktop 1280x900 and phone 390x844, at 2x) go to SHOTS (default: the system temp folder).
const path = require("path"), fs = require("fs"), os = require("os"), assert = require("assert");
const {chromium, executablePath} = require("./pw");
const ROOT = path.join(__dirname, ".."), SITE = "https://site.test", SHOTS = process.env.SHOTS || path.join(os.tmpdir(), "starter-ai-shots");
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
const TYPES = {".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".webp": "image/webp", ".png": "image/png", ".woff2": "font/woff2", ".svg": "image/svg+xml"};
const day = k => new Date(Date.now() - k * 864e5).toISOString().slice(0, 10);
const LAUNCH = {today: {active_accounts: 40, signups: 6}, days: [0, 1, 2].map(k => ({day: day(3 - k), active_accounts: 30 + k, signups: 5})), cohorts: [], totals: {accounts: 120}, versions: {}};
const STARTER = {days: 30, students_now: 214, avg_used_pct: 38, bonus_pct: 61,
  tools: [{tool: "exam", jobs: 412, cost: 2.184, share_pct: 47}, {tool: "capture", jobs: 300, cost: 1.402, share_pct: 30}, {tool: "paper", jobs: 96, cost: 0.71, share_pct: 15}, {tool: "photo", jobs: "<5", cost: null, share_pct: null}],
  moments: [{tool: "exam", week: 0, total: 7, reserve: 22, ended: "<5", refused: 0}, {tool: "capture", week: 41, total: 12, reserve: 0, ended: 9, refused: 6}],
  bands: {b0: 30, b2: 64, b4: 51, b6: 33, b8: 21, b10: "<5"}, starts: {term: 120, first: 94}, rolled: 18,
  conversion: [{group: "all", ended: 88, paid: 11, rate_pct: 12.5}, {group: "bonus:yes", ended: 52, paid: 9, rate_pct: 17}, {group: "bonus:no", ended: 36, paid: "<5", rate_pct: null}, {group: "exam:yes", ended: 40, paid: 8, rate_pct: 20}, {group: "paper:yes", ended: "<5", paid: "<5", rate_pct: null}]};
const STUB = `window.supabase = {createClient: () => ({
  auth: {getSession: async () => ({data: {session: {user: {email: "owner@example.com"}}}})},
  rpc: async fn => fn === "studyboard_launch_stats" ? {data: window.__LAUNCH, error: null}
    : window.__STARTER === "missing" ? {data: null, error: {code: "PGRST202", message: "Could not find the function public.studyboard_starter_stats"}} : {data: window.__STARTER, error: null}
})};`;

(async () => {
  fs.mkdirSync(SHOTS, {recursive: true});
  const browser = await chromium.launch({executablePath});
  const open = async (w, h, starter) => {
    const ctx = await browser.newContext({viewport: {width: w, height: h}, deviceScaleFactor: 2});
    await ctx.addInitScript({content: `window.__LAUNCH = ${JSON.stringify(LAUNCH)}; window.__STARTER = ${JSON.stringify(starter)};`});
    await ctx.route(`${SITE}/**`, route => {
      const p = decodeURIComponent(new URL(route.request().url()).pathname);
      if (/\/vendor\/supabase-js/.test(p)) return route.fulfill({status: 200, contentType: "text/javascript", body: STUB});
      if (p === "/website/config.js") return route.fulfill({status: 200, contentType: "text/javascript", body: 'window.STUDYBOARD_SITE = {SUPABASE_URL: "https://sb.test", SUPABASE_ANON_KEY: "anon"};'});
      const f = path.join(ROOT, p.endsWith("/") ? p + "index.html" : p); if (!f.startsWith(ROOT) || !fs.existsSync(f)) return route.fulfill({status: 404, body: ""});
      route.fulfill({status: 200, contentType: TYPES[path.extname(f)] || "application/octet-stream", body: fs.readFileSync(f)});
    });
    const page = await ctx.newPage(); page.errs = []; page.on("pageerror", e => page.errs.push(e.message));
    // the page's integrity check would refuse the stand-in client: drop it for this test
    await ctx.route(`${SITE}/website/stats/`, async route => { const html = fs.readFileSync(path.join(ROOT, "website/stats/index.html"), "utf8").replace(/ integrity="[^"]+"/, ""); route.fulfill({status: 200, contentType: "text/html", body: html}); });
    await page.goto(`${SITE}/website/stats/#plans`);   // Starter AI is in the Plans tab
    await page.evaluate(() => { const h = document.querySelector("header.top"); if (h) h.style.position = "static"; });
    await page.waitForFunction(() => !/Loading/.test((document.getElementById("st-starter-body") || {}).textContent || "Loading"), null, {timeout: 10000});
    return {ctx, page};
  };
  try {
    let {ctx, page} = await open(1280, 900, STARTER);
    const t = await page.evaluate(() => document.getElementById("st-starter").innerText.replace(/\s+/g, " "));
    ok(await page.evaluate(() => { const s = document.getElementById("st-starter"), h = [...document.querySelectorAll("#st-p-plans h2.st-h")].map(x => x.textContent); return !!s && h[h.length - 1] === "Starter AI"; }), "a Starter AI section, last in the Plans tab");
    ok(/Students on Starter AI Now 214/.test(t) && /Average Budget Used 38%/.test(t) && /Earned the Setup Bonus 61%/.test(t) && /Went Pro Within 14 Days 13%/.test(t) && /11 of 88 whose 2 months ended/.test(t), "tiles: students now, average used, bonus, conversion within 14 days: " + t.slice(0, 260));
    ok(/Mock Exam and Prep Plan 412 \$2\.18 47%/.test(t) && /Photo to Note <5 – –/.test(t), "use and cost by tool, with its share of the spend; a tool used under 5 times is <5, its cost hidden");
    ok(/Capture This Class 41 12 0 9 6/.test(t) && /Mock Exam and Prep Plan 0 7 22 <5 0/.test(t), "limit moments by tool: week used, all used, saved share used, 2 months over, refused");
    ok(/Under 2¢ 64/.test(t) && /8 to 10¢ <5/.test(t) && /started at the term \(120\) or at their first use \(94\)/.test(t), "spend bands, and why each window started");
    ok(/Earned the setup bonus 52 9 17%/.test(t) && /No setup bonus 36 <5 –/.test(t) && /Used the paper's saved share <5 <5 –/.test(t), "conversion by bonus and by saved share, small groups hidden with no rate");
    ok(/Totals only\. No prompts, no course names, no individual students\. Groups under 5 are hidden\./.test(t), "the note on what's kept");
    ok(page.errs.length === 0, "no page errors: " + page.errs.join(" | "));
    await (await page.$("#st-starter")).screenshot({path: path.join(SHOTS, "stats-starter-desktop.png")}); console.log("  shot:", path.join(SHOTS, "stats-starter-desktop.png"));
    await ctx.close();
    ({ctx, page} = await open(390, 844, STARTER));
    ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), "fits a phone (wide tables scroll in their own box)");
    await (await page.$("#st-starter")).screenshot({path: path.join(SHOTS, "stats-starter-phone.png")}); console.log("  shot:", path.join(SHOTS, "stats-starter-phone.png"));
    await ctx.close();
    ({ctx, page} = await open(1280, 900, "missing"));
    ok(/Run supabase-starter-analytics\.sql to see this\./.test(await page.textContent("#st-starter-body")), "without the function: run supabase-starter-analytics.sql to see this");
    ok(/Accounts Active/.test(await page.textContent("#st-today")), "and the launch figures still show");
    await ctx.close();
    // no Starter AI use yet: what the function answers with no rows
    ({ctx, page} = await open(1280, 900, {students_now: 0, avg_used_pct: null, bonus_pct: null, tools: [], moments: [], bands: {}, starts: {}, conversion: []}));
    const none = await page.textContent("#st-starter-body");
    ok(/Students on Starter AI Now/.test(none) && !/NaN|undefined|null/.test(none) && page.errs.length === 0, "with no data yet: the section shows zeros and dashes, no errors: " + none.replace(/\s+/g, " ").slice(0, 160));
    await ctx.close();
  } finally { await browser.close(); }
  console.log(`\nstarter-stats: ${n} checks passed`);
})().catch(e => { console.error(e); process.exit(1); });
