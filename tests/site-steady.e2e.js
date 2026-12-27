// node tests/site-steady.e2e.js: the home page's headline, blue button and app picture are drawn once, in their final places, on a first
// visit and on a refresh. The button used to start smaller and be swapped for the real one by a script at the end of the page, which also
// added buttons under it and pushed the picture down; a late font re-wrapped the text. Nothing from the next section shows until you scroll. Files arrive slowly here, as on a real connection.
const http = require("http"), fs = require("fs"), path = require("path"), assert = require("assert"); const {chromium, executablePath} = require("./pw");
const ROOT = path.join(__dirname, "..");
const M = {html: "text/html", js: "text/javascript", css: "text/css", webp: "image/webp", png: "image/png", woff2: "font/woff2", svg: "image/svg+xml"}, LAG = {css: 30, js: 200, woff2: 350, webp: 300, png: 300, svg: 300};
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
const MAC = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Safari/537.36", WIN = MAC.replace("Macintosh; Intel Mac OS X 10_15_7", "Windows NT 10.0; Win64; x64");
const IOS = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1";

// every place each part is painted, frame by frame
function watch(){
  const P = window.__places = {title: [], button: [], picture: []}, Q = {title: ".hero h1", button: ".hero .dl.primary", picture: ".hero .shot"};
  const f = () => { for (const k in Q) { const e = document.querySelector(Q[k]); if (!e) continue; const r = e.getBoundingClientRect(), v = [r.x, r.y, r.width, r.height].map(Math.round), l = P[k][P[k].length - 1]; if (!l || l.some((x, i) => Math.abs(x - v[i]) > 0)) P[k].push(v); } requestAnimationFrame(f); };
  requestAnimationFrame(f);
}

(async () => {
  const server = http.createServer((q, r) => {
    let p = path.join(ROOT, decodeURIComponent(new URL(q.url, "http://x").pathname)); if (p.endsWith("/")) p += "index.html"; const e = path.extname(p).slice(1);
    setTimeout(() => fs.readFile(p, (er, d) => { r.writeHead(er ? 404 : 200, {"content-type": M[e] || "application/octet-stream", "cache-control": "max-age=600"}); r.end(d || ""); }), LAG[e] || 0);
  });
  await new Promise(r => server.listen(0, r)); const url = "http://localhost:" + server.address().port + "/website/";
  const b = await chromium.launch({executablePath});
  const one = async ([os, userAgent, width, height]) => {
    const phone = os === "iPhone", c = await b.newContext({viewport: {width, height}, userAgent, isMobile: phone, hasTouch: phone}), p = await c.newPage(), errs = []; p.on("pageerror", e => errs.push(e.message));
    await p.addInitScript(watch);
    for (const [when, go] of [["first visit", () => p.goto(url)], ["refresh", () => p.reload()]]) {
      await go(); await p.waitForTimeout(1300); const P = await p.evaluate(() => window.__places);
      // 3px: the button is as wide as its words, which the stand-in font matches to within a pixel or two
      for (const k in P) { const a = P[k], far = Math.max(0, ...a.flatMap(v => v.map((x, i) => Math.abs(x - a[a.length - 1][i])))); ok(a.length && far <= 3, `${os} ${width}px, ${when}: the ${k} stays where it's first drawn (${a.map(v => v.join()).join(" -> ")})`); }
    }
    // the first screen is the headline, buttons and picture alone: the next card, and the shadow above it, wait for a scroll
    const f = await p.evaluate(() => ({next: document.querySelector("#top + section .sync").getBoundingClientRect().top - innerHeight, pic: document.querySelector(".hero .shot").getBoundingClientRect().bottom - innerHeight}));
    ok(f.next >= 23.5, `${os} ${width}x${height}: nothing from the next section shows before scrolling (it starts ${Math.round(f.next)}px below the window)`);
    if (!phone && height >= 789) ok(f.pic < (width === 700 ? 90 : 0), `${os} ${width}x${height}: the app picture still shows on the first screen (${Math.round(f.pic)})`);
    ok(await p.evaluate(() => document.querySelectorAll("#allDownloads .plat").length > 3 && document.querySelectorAll("#heroDownloads .dl.primary svg").length === 1), `${os} ${width}px: the download lists are filled in`);
    ok(!errs.length, `${os} ${width}px: no page errors (${errs})`); await c.close();
  };
  try { await Promise.all([["Mac", MAC, 1440, 900], ["Mac", MAC, 1100, 800], ["Mac", MAC, 820, 1100], ["Mac", MAC, 1024, 1292], ["Windows", WIN, 1920, 1000], ["Windows", WIN, 1280, 640], ["Windows", WIN, 700, 900], ["iPhone", IOS, 390, 844]].map(one)); console.log(n + " passed"); }
  finally { await b.close(); server.close(); }
})().catch(e => { console.error(String(e.message).slice(0, 600)); process.exit(1); });
