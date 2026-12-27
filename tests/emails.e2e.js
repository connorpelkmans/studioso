// node tests/emails.e2e.js
const http = require("http"), fs = require("fs"), path = require("path"), assert = require("assert");
const {chromium, executablePath} = require("./pw");
const root = path.join(__dirname, "..");
const server = http.createServer((req, res) => {
  const u = new URL(req.url, "http://x"); let p = decodeURIComponent(u.pathname); if (p === "/") p = "/index.html";
  const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end("no"); return; }
  res.writeHead(200, {"content-type": p.endsWith(".js") ? "text/javascript" : p.endsWith(".html") ? "text/html" : p.endsWith(".css") ? "text/css" : "application/octet-stream"}); fs.createReadStream(f).pipe(res);
});
const SEED = {v: 2, courses: [{id: "c1", name: "Intro Biology", code: "BIO101", color: "#3B6FE0"}], tasks: [], settings: {capacity: 15, canvas: {mode: "api", host: "https://school.instructure.com"}}, updated: 1};
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
(async () => {
  await new Promise(r => server.listen(0, r)); const base = "http://localhost:" + server.address().port + "/";
  const browser = await chromium.launch({executablePath});
  const ctx = await browser.newContext({viewport: {width: 1280, height: 800}});
  await ctx.addInitScript(seed => {
    try { if (!localStorage.getItem("coursework:v2")) { localStorage.setItem("coursework:v2", JSON.stringify(seed)); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studioso:welcomed", "1"); localStorage.setItem("studioso:sb", JSON.stringify("local")); localStorage.setItem("studyboard:tour", "done"); } } catch (e) {}
    window.__sent = [];
    window.studiosoDesktop = {platform: "win32", version: "test", store: "direct", lms: {mail: async (id, host, spec) => {
      if (spec.op === "list") return {ok: true, items: [{id: "11", subject: "Lab 3 question", preview: "Can you resend the rubric?", at: new Date().toISOString(), count: 2, unread: true, course: "BIO101", names: ["Dr. Reyes"]},
        {id: "22", subject: "Group project", preview: "Friday?", at: new Date().toISOString(), count: 1, unread: true, course: "BIO101", names: ["Sam Lee"]}]};
      const slow = window.__slow || {}; if (slow[spec.op + spec.id]) await new Promise(r => setTimeout(r, slow[spec.op + spec.id]));
      if (spec.op === "get" && spec.id === "22") return {ok: true, subject: "Group project", course: "BIO101", names: ["Sam Lee"], messages: [{id: "2", from: "Sam Lee", mine: false, at: new Date().toISOString(), body: "Are we meeting on Friday?", files: 0}]};
      if (spec.op === "get") return {ok: true, subject: "Lab 3 question", course: "BIO101", names: ["Dr. Reyes"], messages: [{id: "1", from: "Dr. Reyes", mine: false, at: new Date().toISOString(), body: "Can you resend the rubric?", files: 0}]};
      if (spec.op === "send") { window.__sent.push(spec); return {ok: true}; }
      return {error: "bad"}; }}};
    window.confirm = () => true;
  }, SEED);
  const page = await ctx.newPage(); const errs = []; page.on("pageerror", e => { if (!/DESK\./.test(e.message)) errs.push(e.message); });
  await page.goto(base); await page.waitForSelector('[data-tab="courses"]');
  await page.evaluate(() => [...document.querySelectorAll('[data-tab="courses"]')].find(e => e.offsetParent).click());
  await page.waitForSelector(".cf-tabs");
  const labels = await page.$$eval(".cf-tabs button", b => b.map(x => x.innerText.trim()));
  ok(labels.join(",") === "Courses,Grades,Emails,Writing Studio,Files", "tab order is " + labels.join(", "));
  const box = async () => page.$eval(".cf-tabs", e => { const r = e.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top), Math.round(r.width)].join(","); });
  const b1 = await box();
  await page.click('.cf-tabs [data-id="grades"]'); await page.waitForSelector(".cf-tabs");
  ok(await box() === b1, "tab bar doesn't move on Grades");
  await page.click('.cf-tabs [data-id="files"]'); await page.waitForSelector(".cf-tabs");
  ok(await box() === b1, "tab bar doesn't move on Files");
  await page.click('.cf-tabs [data-id="emails"]'); await page.waitForSelector(".em-item");
  ok(await box() === b1, "tab bar doesn't move on Emails");
  ok((await page.textContent(".em-item")).includes("Lab 3 question"), "the inbox lists the message");
  await page.click(".em-item"); await page.waitForSelector("#emDraft");
  ok((await page.textContent(".em-thread")).includes("resend the rubric"), "the thread opens");
  await page.fill("#emDraft", "Sure, sending it now."); await page.click('[data-act="em-send"]');
  await page.waitForFunction(() => window.__sent.length === 1);
  ok(await page.evaluate(() => __sent[0].body === "Sure, sending it now." && __sent[0].id === "11"), "the reply was sent through the bridge");
  // a slow conversation answers after another one was opened, and a reply is still going out when you move on
  const go = id => page.evaluate(i => document.querySelector(`.em-item[data-id="${i}"]`).click(), id), back = () => page.click('[data-act="em-back"]'), seen2 = () => page.textContent("#view");
  await page.waitForTimeout(400); await back(); await page.waitForSelector(".em-item");
  await page.evaluate(() => { window.__slow = {get11: 1200, send22: 1200}; });
  await go("11"); await back(); await go("22"); await page.waitForSelector("#emDraft"); await page.waitForTimeout(1500);
  ok(/Are we meeting on Friday/.test(await seen2()) && !/resend the rubric/.test(await seen2()), "a slow answer for another conversation doesn't take this one's place");
  await page.fill("#emDraft", "Yes, 3 pm."); await page.click('[data-act="em-send"]'); await back(); await page.waitForSelector(".em-item");
  await page.evaluate(() => { window.__slow = {}; }); await go("11"); await page.waitForSelector("#emDraft"); await page.fill("#emDraft", "Typing to Dr. Reyes");
  await page.waitForFunction(() => window.__sent.length === 2); await page.waitForTimeout(400);
  ok(await page.evaluate(() => __sent[1].id === "22" && __sent[1].body === "Yes, 3 pm."), "the reply went to the conversation it was written in");
  ok(/resend the rubric/.test(await seen2()) && await page.inputValue("#emDraft") === "Typing to Dr. Reyes", "and what's being typed in the next one stays");
  ok(errs.length === 0, "no page errors: " + errs.join("; "));
  const web = await browser.newContext({viewport: {width: 1280, height: 800}});
  await web.addInitScript(seed => { try { if (!localStorage.getItem("coursework:v2")) { localStorage.setItem("coursework:v2", JSON.stringify(Object.assign({}, seed, {settings: {capacity: 15, canvas: {mode: "feed", feed: "https://school.instructure.com/feeds/calendars/user_x.ics"}}}))); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studyboard:tour", "done"); localStorage.setItem("studioso:sb", '"local"');
    localStorage.setItem("studyboard:cvmail", JSON.stringify({host: "https://school.instructure.com", token: "tok123"})); } } catch (e) {} }, SEED);
  const seen = [];
  await web.route("https://school.instructure.com/**", route => { seen.push(route.request().url()); route.fulfill({status: 404, body: ""}); });
  const wp = await web.newPage(); const werrs = []; wp.on("pageerror", e => werrs.push(e.message));
  await wp.goto(base); await wp.waitForSelector('[data-tab="courses"]'); await wp.waitForTimeout(800);
  ok(await wp.evaluate(() => localStorage.getItem("studyboard:cvmail")) === null, "a Canvas access token an older version saved is erased");
  await wp.evaluate(() => SBLMS.canvas.bsSheet());
  ok(!/Access Token/i.test(await wp.textContent("dialog")), "the Canvas sheet no longer offers an access token");
  await wp.click('dialog [data-act="cf-view"][data-id="emails"]'); await wp.waitForSelector(".em-empty");
  ok(!(await wp.$("[data-em-conn]")) && !/access token/i.test(await wp.textContent(".em-empty")), "Emails has no token form");
  ok(/desktop app/i.test(await wp.textContent(".em-empty")), "it says how to bring the inbox in instead");
  ok(!seen.some(u => /\/api\/v1\//.test(u)), "the website makes no Canvas API calls");
  ok(werrs.length === 0, "no page errors on the website: " + werrs.join("; "));
  await browser.close(); server.close(); console.log(n + " checks passed");
})().catch(e => { console.error(e); process.exit(1); });
