// node tests/credit-shot.e2e.js: Course Credits from a screenshot with no AI set up (src/js/90-credit-shot.js): the words are read
// on this device (Tesseract.js, vendor/), each course is found by its code, and its credits fill in its box, marked to check
const http = require("http"), fs = require("fs"), path = require("path"), assert = require("assert");
const {chromium, executablePath} = require("./pw");
const root = path.join(__dirname, "..");
const server = http.createServer((req, res) => {
  const u = new URL(req.url, "http://x"); let p = decodeURIComponent(u.pathname); if (p === "/") p = "/index.html";
  const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end("no"); return; }
  const ext = path.extname(f), mime = {".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".css": "text/css", ".wasm": "application/wasm"};
  res.writeHead(200, {"content-type": mime[ext] || "application/octet-stream"}); fs.createReadStream(f).pipe(res);
});
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
const SEED = {v: 2, updated: 1, settings: {}, tasks: [], courses: [
  {id: "c1", name: "Statistics", code: "STA101", color: "#3B6FE0"}, {id: "c2", name: "Art History", code: "ART100", color: "#C79A12", credits: 2},
  {id: "c3", name: "Biology", code: "BIO210", color: "#1E9E74"}, {id: "c4", name: "French", code: "FRE120", color: "#7A4FD6"}]};
(async () => {
  await new Promise(r => server.listen(0, r)); const base = "http://localhost:" + server.address().port + "/";
  const browser = await chromium.launch({executablePath});
  const ctx = await browser.newContext({viewport: {width: 1200, height: 900}, serviceWorkers: "block"});
  await ctx.addInitScript(seed => { try { if (!localStorage.getItem("coursework:v2")) { localStorage.setItem("coursework:v2", JSON.stringify(seed)); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studioso:welcomed", "1"); localStorage.setItem("studioso:sb", JSON.stringify("local")); localStorage.setItem("studioso:tour", "done"); } window.__SB_TEST = true; } catch (e) {} }, SEED);
  const page = await ctx.newPage(); const errs = [];
  page.on("pageerror", e => errs.push(e.message));
  try {
    await page.goto(base); await page.waitForSelector("#view", {state: "attached"}); await page.waitForTimeout(900);
    await page.evaluate(() => document.querySelectorAll("dialog[open]").forEach(d => d.close()));
    await page.evaluate(() => { const b = document.createElement("button"); b.dataset.act = "gp-credits"; document.body.appendChild(b); b.click(); b.remove(); });
    await page.waitForSelector("dialog[open] [data-cr-shot]");
    ok(/read on this device/.test(await page.textContent("#gpCrShotMsg")), "with no AI set up, it says the picture is read on this device");
    // a registration page, as a screenshot
    await page.evaluate(async () => {
      const c = document.createElement("canvas"); c.width = 1100; c.height = 300; const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.fillStyle = "#111"; x.font = "28px Arial";
      [["Course", "Title", "Days", "Time", "Credits"], ["STA 101", "Statistics", "MWF", "9:00-9:50", "4.00"], ["BIO 210", "Biology", "TR", "10:30-11:45", "3.00"], ["ART 100", "Art History", "W", "2:00-4:50", "1.50"]]
        .forEach((r, i) => { [20, 200, 520, 650, 900].forEach((px, j) => x.fillText(r[j], px, 60 + i * 60)); });
      const b = await new Promise(r => c.toBlob(r, "image/png")); const dt = new DataTransfer(); dt.items.add(new File([b], "schedule.png", {type: "image/png"}));
      document.querySelector("dialog[open] form.sheet").dispatchEvent(new ClipboardEvent("paste", {clipboardData: dt, bubbles: true, cancelable: true}));
    });
    await page.waitForFunction(() => /Filled in|No credits|couldn't/.test((document.querySelector("#gpCrShotMsg") || {}).textContent || ""), null, {timeout: 120000});
    const r = await page.evaluate(() => ({c1: document.querySelector('input[name="cr-c1"]').value, c2: document.querySelector('input[name="cr-c2"]').value, c3: document.querySelector('input[name="cr-c3"]').value, c4: document.querySelector('input[name="cr-c4"]').value, auto: [...document.querySelectorAll("input.gp-cr-auto")].map(i => i.name).sort().join(), msg: document.querySelector("#gpCrShotMsg").textContent}));
    ok(r.c1 === "4" && r.c3 === "3" && r.c2 === "1.5" && r.c4 === "" && r.auto === "cr-c1,cr-c2,cr-c3", "the words read on the device fill in each course's credits; a course not shown stays empty: " + JSON.stringify(r));
    ok(/Filled in 3 of 4/.test(r.msg) && /read on this device/.test(r.msg) && /One course wasn't found/.test(r.msg), "it says how many were filled in, and to check them: " + r.msg);
    await page.screenshot({path: require("os").tmpdir() + "/credit-shot.png"});
    ok(!errs.length, "no page errors: " + errs.join(" | "));
  } finally { await browser.close(); server.close(); }
  console.log(`credit-shot.e2e.js: ${n} checks passed`);
})().catch(e => { console.error(e); process.exit(1); });
