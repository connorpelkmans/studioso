// node tests/timeline-wheel.e2e.js: a mouse wheel over the Due Dates timeline's dates moves it sideways; over the task names, at its end, or with a
// trackpad, the page scrolls as usual
const http = require("http"), fs = require("fs"), path = require("path"), assert = require("assert");
const {chromium, executablePath} = require("./pw");
const root = path.join(__dirname, "..");
const MIME = {".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".png": "image/png", ".css": "text/css", ".svg": "image/svg+xml", ".woff2": "font/woff2"};
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, "http://x").pathname); if (p === "/") p = "/index.html";
  const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end("no"); return; }
  res.writeHead(200, {"content-type": MIME[path.extname(f)] || "application/octet-stream"}); fs.createReadStream(f).pipe(res);
});
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
(async () => {
  await new Promise(r => server.listen(0, r)); const browser = await chromium.launch({executablePath}), errs = [];
  try {
    const page = await (await browser.newContext({viewport: {width: 1280, height: 700}})).newPage(); page.on("pageerror", e => errs.push(e.message));
    await page.addInitScript(() => { window.__SB_TEST = true; for (const k of [["studioso:welcomed", "1"], ["studioso:sb", '"local"'], ["sb:onboarded", "1"], ["studyboard:tour", "1"]]) localStorage.setItem(k[0], k[1]);
      const day = n => { const d = new Date(Date.now() + n * 864e5); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
      if (!localStorage.getItem("coursework:v2")) localStorage.setItem("coursework:v2", JSON.stringify({v: 2, courses: [{id: "c1", code: "BIOL 1200", name: "Anatomy", color: "#17805a"}], decks: [], notes: [], files: [], events: [], settings: {}, updated: 1,
        tasks: Array.from({length: 24}, (_, i) => ({id: "t" + i, title: "Task " + i, courseId: "c1", type: "Assignment", status: "todo", due: day(i * 5), created: 1, updated: 1}))})); });
    await page.goto("http://localhost:" + server.address().port + "/"); await page.waitForSelector("#view", {state: "attached"}); await page.waitForTimeout(1200);
    await page.evaluate(() => { document.querySelectorAll("dialog[open]").forEach(d => d.close()); const S = window.__sbSync; S.ui.tab = "timeline"; S.render(); });
    await page.waitForSelector(".tl-scroll .tl-row:not(.tl-group) .tl-track"); await page.waitForTimeout(600);
    const at = () => page.evaluate(() => { const s = document.querySelector(".tl-scroll"), l = s.querySelector(".tl-label").getBoundingClientRect(), r = s.getBoundingClientRect(); return {x: Math.round(s.scrollLeft), max: s.scrollWidth - s.clientWidth, y: Math.round(scrollY), dates: [l.right + 200, Math.min(innerHeight - 90, r.top + 200)], names: [l.left + 60, Math.min(innerHeight - 90, r.top + 200)]}; });
    const rest = () => page.waitForTimeout(700);
    await page.evaluate(() => { document.querySelector(".tl-scroll").scrollLeft = 0; }); const a = await at(); ok(a.max > 300, "the timeline runs past the screen (" + a.max + " px)");
    await page.mouse.move(...a.dates); await page.mouse.wheel(0, 120); await rest(); let b = await at();
    ok(b.x === 120 && b.y === a.y, `the wheel over the dates moves the timeline sideways, not the page: ${b.x} px`);
    for (let i = 0; i < 3; i++) await page.mouse.wheel(0, 120); await rest(); b = await at(); ok(b.x === Math.min(480, b.max), "three quick turns add up: " + b.x);
    await page.mouse.wheel(0, -240); await rest(); const c = await at(); ok(c.x === b.x - 240 && c.y === a.y, "and back the other way: " + c.x);
    await page.mouse.move(...c.names); await page.mouse.wheel(0, 120); await rest(); let d = await at(); ok(d.x === c.x && d.y > c.y, `over the task names the page scrolls (${c.y} to ${d.y})`);
    await page.evaluate(() => scrollTo(0, 0)); await rest(); await page.mouse.move(...a.dates); await page.evaluate(() => { document.querySelector(".tl-scroll").scrollLeft = 1e6; }); await rest();
    await page.mouse.wheel(0, 120); await rest(); d = await at(); ok(d.x === d.max && d.y > 0, "at the timeline's end the page scrolls again");
    // a trackpad: fine steps, sometimes a little sideways
    await page.evaluate(() => { scrollTo(0, 0); document.querySelector(".tl-scroll").scrollLeft = 100; }); await rest();
    const free = await page.evaluate(async ([x, y]) => { const el = document.elementFromPoint(x, y), out = []; for (const [dx, dy] of [[0, 1], [1, 7], [0, 22], [0, 40]]) { const e = new WheelEvent("wheel", {deltaX: dx, deltaY: dy, bubbles: true, cancelable: true, clientX: x, clientY: y}); el.dispatchEvent(e); out.push(e.defaultPrevented); await new Promise(r => setTimeout(r, 16)); } return out; }, a.dates);
    ok(free.every(v => !v) && (await at()).x === 100, "two fingers on a trackpad scroll the page as before");
    ok(!errs.length, "no page errors " + errs.join(" | ")); console.log("timeline-wheel.e2e: " + n + " checks passed");
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
