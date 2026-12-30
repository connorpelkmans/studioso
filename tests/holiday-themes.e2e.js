// node tests/holiday-themes.e2e.js (Playwright + Chromium) Free plan
// A holiday theme on its free days: anyone can wear it, the shop says until when, and the theme from before comes back after
const http = require("http"), fs = require("fs"), path = require("path"), assert = require("assert");
const {chromium, executablePath} = require("./pw");
const PS = require("./pack-server"), ENT = require("./ent-token-fixture");
const root = path.join(__dirname, "..");
const MIME = {".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".webmanifest": "application/manifest+json", ".png": "image/png", ".css": "text/css", ".svg": "image/svg+xml", ".woff2": "font/woff2"};
const server = http.createServer((req, res) => {
  const u = new URL(req.url, "http://x"); let p = decodeURIComponent(u.pathname); if (p === "/") p = "/index.html";
  const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end("no"); return; }
  res.writeHead(200, {"content-type": MIME[path.extname(f)] || "application/octet-stream"});
  // a Pro collection's theme comes as a server pack (THEME-PACKS.md); its grant is signed with the tests' key (tests/ent-token-fixture.js)
  if (f === path.join(root, "bundle", "app.js")) { res.end(ENT.patchApp(fs.readFileSync(f, "utf8"))); return; }
  fs.createReadStream(f).pipe(res);
});
let hol = true; const policy = c => hol && !c.preview && (c.id === "xmas" || c.id === "sfx") ? {kind: "holiday", ttl: 86400} : {status: 403, why: "pro"};
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
(async () => {
  await new Promise(r => server.listen(0, r));
  const browser = await chromium.launch({executablePath});
  try {
    const ctx = await browser.newContext({serviceWorkers: "block"}); await PS.route(ctx, policy);
    await ctx.addInitScript(() => { window.__SB_TEST = true; try { localStorage.setItem("studyboard:paywall-test", "1"); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studioso:welcomed", "1"); localStorage.setItem("studioso:sb", '"local"'); } catch (e) {} });
    const page = await ctx.newPage(); const errs = []; page.on("pageerror", e => errs.push(e.message));
    await page.goto("http://localhost:" + server.address().port + "/"); await page.waitForFunction(() => window.__sbCollPreview && window.__sbCollPreview.state && window.__sbCollPreview.state.settings && window.PLAN !== null, null, {timeout: 40000});
    const day = d => page.evaluate(d => { if (d) localStorage.setItem("studyboard:holiday-test", d); else localStorage.removeItem("studyboard:holiday-test"); window.__sbCollPreview.tick(); }, d);
    const own = (k, id) => page.evaluate(([k, id]) => window.__sbCollPreview.owns(k, id), [k, id]);
    const shown = () => page.evaluate(() => document.documentElement.dataset.skin || "classic");
    const act = (a, d) => page.evaluate(([a, d]) => { const b = document.createElement("button"); b.type = "button"; b.dataset.act = a; Object.assign(b.dataset, d); document.body.appendChild(b); b.click(); b.remove(); }, [a, d]);
    const use = async id => { await act("shop-use", {kind: "skin", id}); await page.waitForTimeout(900); };
    await day("2027-12-23"); ok(!(await own("skin", "xmas")), "two days before, Christmas is Pro");
    await use("blush"); const before = await shown();
    await day("2027-12-24"); ok(await own("skin", "xmas"), "the day before, it's free");
    ok(!(await own("skin", "ocean")) && !(await own("skin", "easter")), "no other Pro theme is");
    const it = await page.evaluate(() => window.__sbCollPreview.items("xmas")); ok(await own("sticker", it.sticker[0]) && await own("pin", it.pin[0]), "its stickers and pins come with it");
    await act("shop", {}); await page.waitForSelector("#dlg .sbh-row-h"); await act("sbh-go", {id: "collections"}); await page.waitForSelector('.ui-col[data-theme="xmas"]');
    const tile = page.locator('.ui-col[data-theme="xmas"]'), txt = await tile.textContent(); const label = /Free Through Dec 25/.test(txt) && !/Unlock|Preview 5/.test(txt);
    if (process.argv[2]) { await tile.scrollIntoViewIfNeeded(); await page.waitForTimeout(700); await page.screenshot({path: process.argv[2]}); }
    await page.evaluate(() => document.querySelectorAll("dialog[open]").forEach(d => d.close())); ok(label, "the shop says until when");
    await use("xmas"); ok(await shown() === "xmas", "it's worn");
    await day("2027-12-25"); await page.waitForTimeout(300); ok(await shown() === "xmas", "and stays on for the holiday");
    await page.reload(); await page.waitForFunction(() => document.documentElement.dataset.skin === "xmas" && window.__sbCollPreview, null, {timeout: 20000}); ok(true, "a reload keeps it");
    await page.waitForFunction(() => window.PLAN ? PLAN.settled() : true, null, {timeout: 20000}).catch(() => {});
    hol = false; await day("2027-12-26"); await page.waitForTimeout(1500);
    ok(await shown() === before && before === "blush", "the day after, the theme from before is back"); ok(!(await own("skin", "xmas")), "and Christmas is Pro again");
    ok(await page.evaluate(() => !window.__sbCollPreview.state.settings.holidayStyle && window.__sbCollPreview.left() === 3), "no preview was used up");
    await day("2027-12-24"); hol = true; await use("xmas"); await use("teal"); await day("2027-12-26"); await page.waitForTimeout(500); ok(await shown() === "teal", "a theme picked since stays");
    // the popups
    const up = async sel => { await page.waitForSelector(sel, {timeout: 25000}); await page.waitForTimeout(600); return page.locator(sel).innerText(); };
    const click = b => page.click(`.hp [data-hp="${b}"]`), shots = process.argv[3] || "";
    const fresh = async (d, size) => { await page.evaluate(() => { localStorage.removeItem("studyboard:holiday-test"); document.querySelectorAll("dialog[open]").forEach(d => d.close()); const b = document.querySelector('.hp [data-hp="no"]'); if (b) b.click(); }); await page.waitForTimeout(400); await page.setViewportSize(size); await page.evaluate(d => { localStorage.setItem("studyboard:holiday-test", d); const st = window.__sbCollPreview.state; st.settings = Object.assign({}, st.settings, {holidaySeen: {}, holidayOver: null}); }, d); };
    for (const [d, id, size, name] of [["2026-12-31", "newyear", {width: 393, height: 852}, "phone"], ["2027-10-31", "halloween", {width: 1200, height: 800}, "desk"], ["2027-12-24", "xmas", {width: 393, height: 852}, "phone2"]]) {
      await fresh(d, size); const t = await up(".hp-start"), two = id !== "halloween";
      ok(two ? /for 2 Days/.test(t) && /today and tomorrow/.test(t) : /Is Free Today/.test(t), "a popup says it's free: " + t.split("\n").slice(0, 2).join(" "));
      if (shots) await page.screenshot({path: `${shots}-start-${name}.png`});
      ok(await page.evaluate(() => { const r = document.querySelector(".hp-start .hp-card").getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight; }), "it fits the screen");
      await click(id === "xmas" ? "use" : "no"); await page.waitForTimeout(900); ok(!(await page.$(".hp")), "it closes");
      ok(await page.evaluate(id => !!window.__sbCollPreview.state.settings.holidaySeen[id], id), "and is remembered");
      await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
    }
    ok(await shown() === "xmas", "Use It Free puts it on");
    hol = false; await day("2027-12-26"); let t = await up(".hp-end"); ok(/Christmas theme has ended/.test(t) && / \d\d+ other animated themes/.test(t), "when it's over a small popup says so: " + t.replace(/\n+/g, " "));
    ok(await shown() === "teal", "with the theme from before back");
    const b = await page.evaluate(() => { const q = x => document.querySelector(`.hp-end [data-hp="${x}"]`), p = q("pro").getBoundingClientRect(), n = q("no").getBoundingClientRect(); return {right: n.left >= p.right, row: Math.abs(n.top - p.top) < 1, grad: /gradient/.test(getComputedStyle(q("pro")).backgroundImage), plain: !/gradient/.test(getComputedStyle(q("no")).backgroundImage)}; });
    ok(b.right && b.row && b.grad && b.plain, "Get Pro in the Pro colors, Not Now plain to its right");
    if (shots) { await page.screenshot({path: `${shots}-end-phone.png`}); await page.setViewportSize({width: 1200, height: 800}); await page.waitForTimeout(500); await page.screenshot({path: `${shots}-end-desk.png`}); }
    await click("pro"); await page.waitForSelector("dialog[open] .plan-sheet", {timeout: 8000}); ok(true, "Get Pro opens the plans");
    await page.evaluate(() => document.querySelectorAll("dialog[open]").forEach(d => d.close()));
    ok(await page.evaluate(() => !window.__sbCollPreview.state.settings.holidayOver), "it isn't shown again");
    ok(await page.evaluate(() => { const l = window.__sbCollPreview.state.settings.holidayLog || {}, h = [...(l["xmas-2027"] || "")].sort().join(""); return h === "epsw" && l["newyear-2027"] === "s" && l["halloween-2027"] === "s"; }), "kept for the owner's totals: shown, worn, ended, Get Pro");
    // the less widely kept holidays: a small one at the bottom, never the big one
    for (const [d, id, size, words] of [["2027-02-06", "lunarnewyear", {width: 393, height: 852}, /free today and tomorrow/], ["2027-10-29", "diwali", {width: 1200, height: 800}, /free today,/]]) {
      hol = true; await fresh(d, size); t = await up(".hp-begin"); ok(words.test(t) && !(await page.$(".hp-start")), "a small popup: " + t.replace(/\n+/g, " "));
      ok(await page.evaluate(() => { const r = document.querySelector(".hp-begin .hp-card").getBoundingClientRect(); return r.top > innerHeight / 2 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth; }), "at the bottom");
      if (shots) await page.screenshot({path: `${shots}-small-${id}.png`});
      await click("no"); await page.waitForTimeout(500); ok(await page.evaluate(id => !document.querySelector(".hp") && !!window.__sbCollPreview.state.settings.holidaySeen[id], id), "Not Now closes it for good"); await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
    }
    await page.setViewportSize({width: 1200, height: 800});
    // the shop's featured Collection: the holiday's, from a week before
    const feat = async d => { await day(d); await act("shop", {}); await page.waitForSelector("#dlg .sbh-hero-t b"); const x = await page.locator("#dlg .sbh-hero-t > b").first().innerText(); await page.evaluate(() => document.querySelectorAll("dialog[open]").forEach(d => d.close())); return x; };
    await page.evaluate(() => { const st = window.__sbCollPreview.state; st.settings = Object.assign({}, st.settings, {holidaySeen: {halloween: "2026-10-31"}}); });
    const f = []; for (const d of ["2026-10-23", "2026-10-24", "2026-10-31", "2027-10-24", "2027-10-30", "2026-12-29"]) f.push(await feat(d));
    ok(f[0] !== "Halloween" && f[1] === "Halloween" && f[2] === "Halloween", "the shop features the holiday's Collection from a week before to the day, not earlier");
    ok(f[3] === "Diwali" && f[4] === "Halloween", "of two in a week, the next one"); ok(f[5] === "New Year's Eve", "New Year's across the year's end");
    ok(!errs.length, "no errors " + errs.join(" | "));
    console.log("holiday-themes.e2e: " + n + " checks passed");
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
