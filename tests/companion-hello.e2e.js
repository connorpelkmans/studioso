// Browser test: the companion says hello the first time the app opens each day: "Happy Monday, Sam!" (a few ways for each day of
// the week), and on a holiday its own greeting instead ("Merry Christmas, Sam!")
// Run: node tests/companion-hello.e2e.js
const http = require("http"), fs = require("fs"), path = require("path"), assert = require("assert");
const {chromium, executablePath} = require("./pw");
const root = path.join(__dirname, "..");
const MIME = {".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".json": "application/json", ".woff2": "font/woff2"};
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, "http://x").pathname); if (p === "/") p = "/index.html";
  const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end("no"); return; }
  res.writeHead(200, {"content-type": MIME[path.extname(f)] || "application/octet-stream"}); fs.createReadStream(f).pipe(res);
});
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
const seed = () => { localStorage.setItem("studioso:sb", '"local"'); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studyboard:tour", "1"); localStorage.setItem("studioso:welcomed", "1");
  localStorage.setItem("studyboard:comp:uname", "Sam"); };
(async () => {
  await new Promise(r => server.listen(0, r)); const url = "http://localhost:" + server.address().port + "/";
  const browser = await chromium.launch({executablePath});
  try {
    const open = async (when, tz) => {
      const ctx = await browser.newContext({viewport: {width: 1300, height: 900}, timezoneId: tz || "America/New_York"});
      await ctx.route(/supabase\.co|workers\.dev|googleapis\.com/, r => r.fulfill({status: 503, body: ""}));
      await ctx.addInitScript(seed);
      const page = await ctx.newPage(); page.errs = []; page.on("pageerror", e => page.errs.push(e.message));
      if (when) await page.clock.install({time: when});
      await page.goto(url); await page.waitForFunction(() => window.SBCOMP && SBCOMP.hello);
      return {ctx, page};
    };
    // 1. the lines for each kind of day
    { const {ctx, page} = await open();
      const L = (iso, n) => page.evaluate(([iso, n]) => SBCOMP.hello(iso, n), [iso, n]);
      const days = {"2027-01-11": "Monday", "2027-01-12": "Tuesday", "2027-01-13": "Wednesday|hump day", "2027-01-14": "Thursday", "2027-01-15": "Friday", "2027-01-16": "Saturday", "2027-01-17": "Sunday"};
      for (const [iso, d] of Object.entries(days)) {
        const g = await L(iso, "Sam");
        ok(!g.holiday && g.lines.length >= 5 && g.lines.every(l => new RegExp("[Hh]appy (" + d + ")").test(l) && /Sam/.test(l)), `${iso}: every line is a happy ${d.split("|")[0]} for Sam (${g.lines.length} ways): ${g.lines[0]}`);
      }
      const hol = {"2026-12-25": [/^Merry Christmas, Sam!/, "xmas"], "2026-12-24": [/^Merry Christmas Eve, Sam!/, "xmaseve"], "2027-01-01": [/^Happy New Year, Sam!/, "newyear"], "2026-12-31": [/^Happy New Year's Eve, Sam!/, "nye"],
        "2027-02-14": [/Valentine's Day, Sam/, "valentines"], "2027-03-17": [/St\. Patrick's|St\. Paddy's/, "stpatricks"], "2027-03-28": [/Happy Easter, Sam/, "easter"], "2027-07-04": [/Fourth of July|4th|Independence Day/, "july4"],
        "2027-10-31": [/Halloween, Sam/, "halloween"], "2027-11-25": [/Happy Thanksgiving, Sam/, "thanksgiving"], "2027-02-06": [/Lunar New Year, Sam/, "lunar"], "2027-10-29": [/Happy Diwali, Sam/, "diwali"],
        "2026-12-05": [/Hanukkah/, "hanukkah"], "2027-03-10": [/Eid Mubarak, Sam/, "eid"], "2027-03-22": [/Happy Holi, Sam/, "holi"], "2027-09-15": [/Mid-Autumn|Moon Festival/, "midautumn"],
        "2027-02-08": [/Ramadan Mubarak, Sam/, "ramadan"], "2027-11-02": [/Día de Muertos, Sam/, "muertos"]};
      for (const [iso, [re, id]] of Object.entries(hol)) {
        const g = await L(iso, "Sam");
        ok(g.holiday === id && g.lines.length >= 2 && g.lines.every(l => re.test(l)), `${iso}: ${id} (${g.lines.length} ways): ${g.lines.join(" / ")}`);
      }
      ok((await L("2027-12-25", "Sam")).holiday === "xmas" && (await L("2026-12-13", "Sam")).holiday === "" && (await L("2026-12-06", "Sam")).holiday === "" && (await L("2026-12-10", "Sam")).holiday === "" && (await L("2026-12-12", "Sam")).holiday === "", "Christmas wins on the day it shares with Hanukkah; Hanukkah is greeted on its first day only, not the other 7");
      ok((await L("2027-12-26", "Sam")).holiday === "hanukkah" && (await L("2027-12-27", "Sam")).holiday === "", "when Hanukkah starts on Christmas Day, it's greeted the day after, once");
      const bare = await L("2026-12-25", "");
      ok(bare.lines.every(l => /^Merry Christmas[!.]/.test(l) && !/,\s*[!.]|\s[!.]/.test(l)), "without a name, the same lines read cleanly: " + bare.lines.join(" / "));
      const bareDay = await L("2027-01-11", "");
      ok(bareDay.lines.includes("Hey, happy Monday!") && bareDay.lines.includes("Happy Monday! Fresh week, fresh start."), "a weekday without a name too: " + bareDay.lines.slice(0, 3).join(" / "));
      ok(!page.errs.length, "no page errors: " + page.errs.join(" | "));
      await ctx.close(); }
    // 2. Canada: Canada Day and October's Thanksgiving; no Fourth of July
    { const {ctx, page} = await open(null, "America/Toronto");
      const L = iso => page.evaluate(iso => SBCOMP.hello(iso, "Sam").holiday, iso);
      ok(await L("2027-07-01") === "canada" && await L("2027-07-04") === "" && await L("2027-10-11") === "thanksgiving" && await L("2027-11-25") === "", "in Canada: Canada Day and Thanksgiving in October; not the Fourth of July or US Thanksgiving");
      await ctx.close(); }
    // 3. it's said in the bubble the first time the app opens on a new day, once
    { const {ctx, page} = await open(new Date("2026-12-25T09:30:00-05:00"));
      await page.waitForFunction(() => { const b = document.querySelector(".cp-bubble.on"); return b && /Merry Christmas/.test(b.textContent); }, null, {timeout: 15000}).catch(() => {});
      const t = await page.evaluate(() => (document.querySelector(".cp-bubble") || {}).textContent || "");
      ok(/Merry Christmas.*Sam/.test(t), "opening the app on Christmas morning: " + t);
      ok(await page.evaluate(() => localStorage.getItem("studyboard:comp:helloDay")) === "2026-12-25", "it's remembered for the day");
      await ctx.close(); }
    { const {ctx, page} = await open(new Date("2027-01-15T16:00:00-05:00"));
      await page.waitForFunction(() => { const b = document.querySelector(".cp-bubble.on"); return b && /Friday/.test(b.textContent); }, null, {timeout: 15000}).catch(() => {});
      const t = await page.evaluate(() => (document.querySelector(".cp-bubble") || {}).textContent || "");
      ok(/Friday.*Sam|Sam.*Friday/.test(t), "opening the app on a Friday: " + t);
      await page.evaluate(() => { const b = document.querySelector(".cp-bubble"); b.classList.remove("on"); b.textContent = ""; });
      await page.reload(); await page.waitForFunction(() => window.SBCOMP); await page.waitForTimeout(5000);
      ok(!/Friday/.test(await page.evaluate(() => (document.querySelector(".cp-bubble.on") || {}).textContent || "")), "opening it again the same day doesn't say it again");
      ok(!page.errs.length, "no page errors: " + page.errs.join(" | "));
      await ctx.close(); }
    // 4. the hello gives way: a toast coming up hides it, so does scrolling, and with a toast up it waits for it to go
    { const {ctx, page} = await open(new Date("2027-01-15T16:00:00-05:00"));
      const up = () => page.evaluate(() => !!document.querySelector(".cp-bubble.on.cp-ambient"));
      await page.waitForFunction(() => document.querySelector(".cp-bubble.on.cp-ambient"), null, {timeout: 15000}).catch(() => {});
      ok(await up(), "the hello is up");
      await page.evaluate(() => { document.getElementById("toast").classList.add("show"); document.dispatchEvent(new Event("sb-toast")); });
      await page.waitForTimeout(100);
      ok(!(await up()), "a toast coming up hides it");
      await page.evaluate(() => localStorage.removeItem("studyboard:comp:helloDay")); await page.reload(); await page.waitForFunction(() => window.SBCOMP);
      await page.waitForFunction(() => document.querySelector(".cp-bubble.on.cp-ambient"), null, {timeout: 15000}).catch(() => {});
      await page.mouse.move(400, 400); await page.mouse.wheel(0, 200); await page.waitForTimeout(100);
      ok(!(await up()), "scrolling the page hides it");
      await page.evaluate(() => localStorage.removeItem("studyboard:comp:helloDay"));
      await page.addInitScript(() => { const t = () => { const el = document.getElementById("toast"); if (el) el.classList.add("show"); else setTimeout(t, 20); }; t(); window.__toastOff = () => document.getElementById("toast").classList.remove("show"); });
      await page.reload(); await page.waitForFunction(() => window.SBCOMP); await page.waitForTimeout(6000);
      ok(!(await up()) && !(await page.evaluate(() => localStorage.getItem("studyboard:comp:helloDay"))), "with a toast up, the hello waits");
      await page.evaluate(() => window.__toastOff());
      await page.waitForFunction(() => document.querySelector(".cp-bubble.on.cp-ambient"), null, {timeout: 15000}).catch(() => {});
      ok(await up(), "and says it once the toast has gone");
      ok(!page.errs.length, "no page errors: " + page.errs.join(" | "));
      await ctx.close(); }
  } finally { await browser.close(); server.close(); }
  console.log(`companion-hello: ${n} checks passed`);
})().catch(e => { console.error(e); process.exit(1); });
