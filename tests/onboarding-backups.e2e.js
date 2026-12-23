// node tests/onboarding-backups.e2e.js
const http = require("http"), fs = require("fs"), path = require("path"), assert = require("assert");
const {chromium, executablePath} = require("./pw");
const root = path.join(__dirname, "..");
const MIME = {".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".webmanifest": "application/manifest+json", ".png": "image/png", ".css": "text/css", ".svg": "image/svg+xml", ".webp": "image/webp"};
const server = http.createServer((req, res) => {
  const u = new URL(req.url, "http://x"); let p = decodeURIComponent(u.pathname); if (p === "/") p = "/index.html";
  const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end("no"); return; }
  res.writeHead(200, {"content-type": MIME[path.extname(f)] || "application/octet-stream"}); fs.createReadStream(f).pipe(res);
});
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
// a new student's welcome spin: spin it and collect the prize, so the rest of the app can be clicked
const spinAway = async pg => { await pg.waitForSelector(".scr-wh .wh-go", {timeout: 8000}); await pg.click(".scr-wh .wh-go"); await pg.waitForSelector('.scr-wh [data-wh="done"]', {timeout: 15000}); await pg.click('.scr-wh [data-wh="done"]'); await pg.waitForTimeout(600); };
(async () => {
  await new Promise(r => server.listen(0, r)); const base = "http://localhost:" + server.address().port + "/";
  const browser = await chromium.launch({executablePath});
  const errs = [];
  const open = async noPicker => {
    const ctx = await browser.newContext({viewport: {width: 1280, height: 900}});
    await ctx.addInitScript(noPicker => {
      try { localStorage.setItem("studioso:welcomed", "1"); localStorage.setItem("studioso:sb", JSON.stringify("local")); } catch (e) {}
      if (noPicker) { try { delete window.showDirectoryPicker; } catch (e) {} window.showDirectoryPicker = undefined; }
      else window.showDirectoryPicker = async () => { window.__picked = (window.__picked || 0) + 1; const r = await navigator.storage.getDirectory(); return r.getDirectoryHandle("My Drive", {create: true}); };
    }, noPicker);
    const page = await ctx.newPage(); page.on("pageerror", e => errs.push(e.message));
    await page.goto(base); await page.waitForSelector(".sheet.ob", {timeout: 15000});
    return {ctx, page};
  };
  try {
    const {ctx, page} = await open(false);
    const first = [];
    for (let i = 0; i < 12; i++) {
      const s = await page.getAttribute(".sheet.ob", "data-step"); first.push(s); if (s === "done") break;
      if (s === "courses") { await page.fill("#obCode", "BIOL 101"); await page.fill("#obName", "Biology"); }
      await page.click('[data-ob="next"]'); await page.waitForTimeout(120);
    }
    ok(first.join() === "area,courses,done", "the first-run setup is two steps and the plan, with no study hours, theme, reminders, AI, app, backups or Pro: " + first.join(", "));
    ok(await page.evaluate(() => Object.values(SBLMS.st().courses).some(c => c.code === "BIOL 101")), "a course typed but not added yet comes along on Next");
    await page.click('.sheet.ob .ob-go'); await page.waitForTimeout(300);
    // a new student's welcome spin on the prize wheel comes once the setup is done: spin it and collect the prize
    await page.waitForSelector(".scr-wh .wh-go", {timeout: 8000}); ok(/Welcome to Studyboard/.test(await page.textContent(".scr-wh .scr-head")), "the welcome setup ends with a free welcome spin on the prize wheel");
    await spinAway(page);
    ok(await page.locator(".ob-more-b").count() === 0 && await page.locator(".sem-card-b").count() === 0 && await page.locator(".ob-bk-b").count() === 0, "nothing more is pushed on the same day: no A Few More Things card, no backups card and no second setup card");
    ok(await page.locator(".gs-card").count() === 1 && /1 of [34] done/.test(await page.textContent(".gs-card")) && (await page.evaluate(() => SBGS.items().find(i => i.id === "courses").done)), "the Getting Started checklist is on the Board, with the course already ticked");
    const setAt = (pg, days) => pg.evaluate(d => { const k = "sb:onboarded:more", m = JSON.parse(localStorage.getItem(k) || "{}"); m.at = Date.now() - d * 864e5; localStorage.setItem(k, JSON.stringify(m)); }, days);
    const board = async pg => { await pg.click('nav.tabs [data-tab="courses"]'); await pg.waitForTimeout(150); await pg.click('nav.tabs [data-tab="board"]'); await pg.waitForTimeout(250); };
    const later = async (pg, keepList) => { await pg.waitForTimeout(1600); if (await pg.evaluate(() => window.SBTOUR && SBTOUR.active())) { await pg.keyboard.press("Escape"); await pg.waitForTimeout(300); }
      await setAt(pg, 2); await board(pg);
      if (await pg.locator('.sem-card-b [data-act="sem-hide"]').count()) { await pg.click('.sem-card-b [data-act="sem-hide"]'); await pg.waitForTimeout(250); }
      if (!keepList && await pg.locator('.gs-card [data-act="gs-hide"]').count()) { await pg.click('.gs-card [data-act="gs-hide"]'); await pg.waitForTimeout(250); } };
    await later(page, true);
    ok(await page.locator(".gs-card").count() === 1 && await page.locator(".ob-more-b").count() === 0, "a day later the checklist is still there, and A Few More Things waits for it (one card at a time)");
    await page.click('.gs-card [data-act="gs-hide"]'); await page.waitForTimeout(250);
    ok(await page.locator('.ob-more-b [data-act="ob-more"]').count() === 1 && /Your study hours, reminders, the app and a theme/.test(await page.textContent(".ob-more-b")), "once it's hidden, a small card offers the rest, without backups");
    await page.click('.ob-more-b [data-act="ob-more"]'); await page.waitForSelector(".sheet.ob");
    const extras = [];
    for (let i = 0; i < 12; i++) { const s = await page.getAttribute(".sheet.ob", "data-step"); extras.push(s); if (s === "done") break; await page.click('[data-ob="next"]'); await page.waitForTimeout(120); }
    ok(!extras.includes("backups"), "the day-2 extras don't ask about backups: " + extras.join(", "));
    await page.click('.sheet.ob .ob-go'); await page.waitForTimeout(300);
    ok(await page.locator(".ob-bk-b").count() === 0, "two days in, backups still aren't asked about");
    // due two weeks or more out, whatever day the test runs: a deadline within 48 hours brings the reminders card first
    // ("Get a Heads-Up Before It's Due"), which takes the backups card's place on the Board (40-onboarding.js)
    const inDays = d => { const x = new Date(Date.now() + d * 864e5); return x.toLocaleDateString("en-US", {month: "short", day: "numeric"}); };
    for (const t of [`Essay draft due ${inDays(14)}`, `Bio quiz ${inDays(17)}`]) { await page.fill("#qaIn", t); await page.press("#qaIn", "Enter"); await page.waitForTimeout(400); if (await page.evaluate(() => document.querySelector("#dlg").open)) { await page.keyboard.press("Escape"); await page.waitForTimeout(200); } }
    await setAt(page, 5); await board(page);
    ok(await page.locator(".ob-bk-b").count() === 0, "five days in, backups still wait");
    await setAt(page, 8); await board(page);
    ok(await page.locator('.ob-bk-b [data-act="ob-backup"]').count() === 1 && /Keep Your Work Safe/.test(await page.textContent(".ob-bk-b")), "about a week in, with work worth keeping, a card asks about backups on its own");
    await page.click('.ob-bk-b [data-act="ob-backup"]'); await page.waitForSelector(".sheet.ob");
    ok(await page.getAttribute(".sheet.ob", "data-step") === "backups" && !/Step 1 of 1/.test(await page.textContent(".sheet.ob")), "it opens straight on the Backups step");
    const bk = await page.textContent(".sheet.ob");
    ok(await page.locator('[data-ob="backup-folder"]').count() === 2 && await page.locator('[data-ob="backup-folder"][data-id="other"]').count() === 0 && /straight to your Google Drive or OneDrive/.test(bk) && !/Allow on every visit|folder on this computer/.test(bk), "it offers only Google Drive and OneDrive, with no computer folder");
    ok(/Make a free account, then connect your Google Drive/.test(bk), "without an account, it says a free account comes first");
    await page.click('[data-ob="backup-folder"][data-id="gdrive"]');
    await page.waitForFunction(() => /Create Your Account/.test((document.querySelector("dialog[open]") || {}).textContent || ""), null, {timeout: 15000});
    ok(await page.evaluate(() => !window.__picked), "choosing Google Drive without an account opens the sign-up form, not a folder picker");
    await ctx.close();
    const b = await open(true);
    for (let i = 0; i < 8 && (await b.page.getAttribute(".sheet.ob", "data-step")) !== "done"; i++) { await b.page.click('[data-ob="next"]'); await b.page.waitForTimeout(120); }
    ok(await b.page.evaluate(() => window.SBOB.pending()), "while the setup is open, the free week's welcome waits for it");
    ok(!/(is|are) on us/.test(await b.page.textContent(".sheet.ob")) && await b.page.locator(".ob-gift").count() === 0, "no free week, no gift card");
    await b.page.evaluate(() => { window.__said = 0; SBOB.T.plan = {welcomeWeek: () => ({until: "2026-10-27T12:00:00Z", date: "Oct 27, 2026"}), welcomeSaid: () => { window.__said++; }};
      const segs = document.querySelectorAll(".ob-seg"); segs[segs.length - 1].click(); });
    await b.page.waitForTimeout(250); await b.page.click(".sheet.ob .ob-go"); await b.page.waitForTimeout(250);
    const last = await b.page.textContent(".sheet.ob");
    ok(/Your first two weeks of Pro are on us, until Oct 27, 2026\./.test(last) && await b.page.locator(".ob-gift, .ob-pro").count() === 0 && !/No card needed|Record a Lecture|Writing Studio/.test(last), "the last page mentions the free weeks in one line, with no Pro pitch: " + last.replace(/\s+/g, " ").slice(0, 300));
    ok(await b.page.evaluate(() => window.__said > 0), "and marks the welcome as said, so it doesn't also pop up");
    ok(await b.page.locator("#toast.show, .toast.show").count() === 0, "no bottom pop-up about it");
    await b.page.click('.sheet.ob .ob-go'); await b.page.waitForTimeout(300); await spinAway(b.page);
    await b.page.evaluate(() => { SBOB.T.plan = null; });
    await later(b.page);
    await b.page.click('.ob-more-b [data-act="ob-more"]'); await b.page.waitForSelector(".sheet.ob");
    const more = [];
    for (let i = 0; i < 12; i++) { const s = await b.page.getAttribute(".sheet.ob", "data-step"); more.push(s); if (s === "done") break; await b.page.click('[data-ob="next"]'); await b.page.waitForTimeout(120); }
    ok(more.join() === "theme,hours,reminders,ai,app,done", "the day-2 extras have the study hours that left the first run, and don't ask about backups or Pro: " + more.join(", "));
    const moreEnd = await b.page.textContent(".sheet.ob");
    ok(!moreEnd.includes("Backing up to") && /hours of study a day/.test(moreEnd), "and the last page lists the study hours, not backups");
    await b.page.click('.sheet.ob .ob-go'); await b.page.waitForTimeout(300);
    // the Pro page is still in Replay Welcome Setup (Settings)
    await b.page.evaluate(() => { SBOB.T.plan = {paywall: () => true, welcomeWeek: () => ({until: "2026-10-27T12:00:00Z", date: "Oct 27, 2026"}), welcomeSaid: () => {}, isPro: () => false}; const x = document.createElement("button"); x.dataset.act = "ob-replay"; document.querySelector("#view").appendChild(x); x.click(); });
    await b.page.waitForSelector(".sheet.ob");
    const all = await b.page.$$eval(".ob-seg", s => s.map(x => x.getAttribute("aria-label")).join(" | "));
    ok(/Study Hours/.test(all) && /Reminders/.test(all) && /Pick a Theme/.test(all), "Replay Welcome Setup still has every step: " + all);
    await b.page.evaluate(() => { SBOB.T.plan = null; });
    await b.ctx.close();
    ok(!errs.length, "no page errors: " + errs.join(" | "));
  } finally { await browser.close(); server.close(); }
  console.log(`\nonboarding-backups.e2e: ${n} checks passed`);
})().catch(e => { console.error(e); process.exit(1); });
