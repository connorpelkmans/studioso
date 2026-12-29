// node tests/no-live-backend.e2e.js: a test's browser can't reach the live Supabase project (tests/pw.js), while a test's own stand-in for it still answers
const http = require("http"), assert = require("assert");
const {chromium, executablePath} = require("./pw");
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
(async () => {
  const server = http.createServer((q, r) => { r.writeHead(200, {"content-type": "text/html"}); r.end("<p>hi</p>"); }); await new Promise(r => server.listen(0, r));
  const browser = await chromium.launch({executablePath});
  try {
    const page = await browser.newPage(); await page.goto("http://localhost:" + server.address().port + "/");
    const HOST = "pivcmrqcjseycjkbocmc.supabase.co", get = () => page.evaluate(h => fetch("https://" + h + "/rest/v1/app_flags", {mode: "no-cors"}).then(r => r.type === "opaque" ? "reached" : r.text(), () => "blocked"), HOST);
    ok(await get() === "blocked", "a request to the live project fails");
    ok(await page.evaluate(h => new Promise(r => { const w = new WebSocket("wss://" + h + "/realtime/v1/websocket"); w.onopen = () => r("open"); w.onerror = () => r("blocked"); }), HOST) === "blocked", "so does a live channel");
    await page.route("https://" + HOST + "/**", r => r.fulfill({status: 200, body: "mine", headers: {"access-control-allow-origin": "*"}}));
    ok(await page.evaluate(h => fetch("https://" + h + "/rest/v1/app_flags").then(r => r.text()), HOST) === "mine", "a test's own answer for it still works");
    console.log("no-live-backend.e2e: " + n + " checks passed");
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
