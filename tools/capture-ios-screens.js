// node tools/capture-ios-screens.js [outDir] [only...]          iPhone 6.9" (1320 x 2868)
// IPAD=1 node tools/capture-ios-screens.js [outDir] [only...]   iPad 13" (2064 x 2752)
// App Store screenshots for iPhone (6.9", 1320x2868): app screens captured at iPhone size with the app tour's sample semester
// (the same one tools/capture-store-screens.js uses), then framed with a headline on Studyboard's navy (tools/ios-frame.html).
const http = require("http"), fs = require("fs"), path = require("path");
const {chromium, executablePath} = require("../tests/pw");
const root = path.join(__dirname, ".."), OUT = process.argv[2] || path.join(root, "build-resources/ios-listing/screenshots");
const IPAD = process.env.IPAD === "1";
// the screen size in points, the status bar's height, the home indicator's room at the bottom, the scale, and the frame page
const DEV = IPAD ? {w: 1032, h: 1376, bar: 24, home: 20, scale: 2, frame: "/tools/ios-frame.html?ipad", ua: "Mozilla/5.0 (iPad; CPU OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148"}
  : {w: 440, h: 956, bar: 54, home: 34, scale: 3, frame: "/tools/ios-frame.html", ua: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148"};
fs.mkdirSync(path.join(OUT, "raw"), {recursive: true});
// the sample semester, taken from the Microsoft Store script so both stay the same
const src = fs.readFileSync(path.join(__dirname, "capture-store-screens.js"), "utf8");
const {SEED, NOW} = new Function(src.slice(src.indexOf("const NOW"), src.indexOf("// what doi.org answers")) + "\nreturn {SEED, NOW};")();
const MIME = {".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".png": "image/png", ".css": "text/css", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".webp": "image/webp", ".jpg": "image/jpeg"};
const server = http.createServer((q, r) => { let p = decodeURIComponent(new URL(q.url, "http://x").pathname); if (p === "/") p = "/index.html"; const f = path.join(root, p);
  if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
  if (p === "/index.html" && /[?&]pro=off\b/.test(q.url)) { r.writeHead(200, {"content-type": "text/html"}); r.end(require("../scripts/csp").apply(require("../scripts/app-files").source().replace("const PRO_ENFORCED = true", "const PRO_ENFORCED = false"))); return; }
  r.writeHead(200, {"content-type": MIME[path.extname(f)] || "application/octet-stream"}); fs.createReadStream(f).pipe(r); });

// name, headline, theme, light/dark, tab, then buttons inside the page by label (or a function run on the page)
const SHOTS = [
  ["01-today", "Your day, planned for you", "classic", "light", "board", ["Today's Plan"]],
  ["02-board", "Every assignment at a glance", "sakura", "light", "board", ["Task Board"]],
  ["03-due", "Never miss a deadline", "ocean", "light", "plan", ["Due Dates", async page => page.evaluate(() => {
    // the day the essay draft is due (Thursday the 22nd), so the list under the month has something in it
    const d = document.querySelector('[data-act="pick-day"][data-id="2026-10-22"]');
    if (d) d.click(); })]],
  ["04-focus", "A focus timer that keeps you going", "galaxy", "dark", "board", [async page => page.evaluate(() => { const b = document.getElementById("pomoBtn"); if (b) b.click(); })]],
  ["05-grades", "Know where your grades stand", "arcade", "dark", "courses", ["Grades"]],
  ["06-cards", "Flashcards that help it stick", "spring", "light", "flashcards", []],
  ["07-companion", "A study buddy that cheers you on", "forest", "light", "companion", ["Wardrobe"]],
  ["08-schedule", "Your whole month in one view", "lavender", "light", "plan", ["Schedule", async page => page.evaluate(() => {
    // Schedule > Month, on the day of the study group (Thursday the 22nd), so its events show below
    const b = document.querySelector('[data-act="sch-mode"][data-id="month"]'); if (b) b.click(); }), async page => page.evaluate(() => {
    const d = document.querySelector('[data-act="sch-mpick"][data-id="2026-10-22"]'); if (d) d.click(); })]]];

const dismiss = async page => {
  for (let i = 0; i < 4; i++) {
    await page.evaluate(() => {
      [...document.querySelectorAll("button")].filter(b => /^(Not now|No Thanks|Dismiss|Later|Not This Week|Skip|Got It|Maybe Later)$/i.test(b.textContent.trim()) && b.offsetParent).forEach(b => b.click());
      document.querySelectorAll("dialog[open]").forEach(d => { if (!d.querySelector(".pomo-sheet")) d.close(); });
    });
    await page.waitForTimeout(250);
  }
};
const press = async (page, label) => {
  if (typeof label === "function") { await label(page); await page.waitForTimeout(1200); return; }
  const ok = await page.evaluate(l => { const b = [...document.querySelectorAll("button, [role=tab], a")].find(e => e.offsetParent && e.textContent.trim().replace(/\s*\d+$/, "") === l && !e.closest("nav.tabs")); if (b) b.click(); return !!b; }, label);
  if (!ok) console.warn("  no button:", label);
  await page.waitForTimeout(1200);
};

// The room the iPhone keeps clear for the home indicator (env(safe-area-inset-bottom)), so the tab bar sits where it does on
// the phone instead of on the bottom edge
const homeRoom = async (ctx, page) => {
  const s = await ctx.newCDPSession(page);
  await s.send("Emulation.setSafeAreaInsetsOverride", {insets: {top: 0, left: 0, right: 0, bottom: DEV.home}});
};
async function shoot(browser, [name, , skin, scheme, tab, steps]) {
  // iPhone 6.9" (440 x 956 points at 3x = 1320 x 2868)
  const ctx = await browser.newContext({viewport: {width: DEV.w, height: DEV.h - DEV.bar}, deviceScaleFactor: DEV.scale, isMobile: true, hasTouch: true, colorScheme: scheme, serviceWorkers: "block", userAgent: DEV.ua});
  await ctx.clock.setFixedTime(NOW);
  const seed = JSON.parse(JSON.stringify(SEED)); seed.settings.style = {skin}; seed.settings.owned = ["skin:" + skin];
  await ctx.addInitScript(([seed, scheme]) => { try { if (!localStorage.getItem("coursework:v2")) {
    localStorage.setItem("coursework:v2", JSON.stringify(seed)); localStorage.setItem("studioso:sb", '"local"'); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studyboard:tour", "1");
    localStorage.setItem("studioso:welcomed", "1"); localStorage.setItem("studioso:theme", scheme); } } catch (e) {} }, [seed, scheme]);
  const page = await ctx.newPage();
  await homeRoom(ctx, page);
  await page.goto("http://localhost:" + server.address().port + "/?pro=off"); await page.waitForSelector("#view", {state: "attached"}); await page.waitForTimeout(3000);
  // no toasts, and no Heads Up block in Today's Plan (a wall of text in a picture)
  await page.addStyleTag({content: ".toast,#toast,.plan-notes{display:none!important}"});
  await dismiss(page);
  await page.evaluate(t => { const b = document.querySelector(`nav.tabs [data-tab="${t}"]`); if (b) b.click(); }, tab); await page.waitForTimeout(1500);
  for (const s of steps) await press(page, s);
  if (name !== "04-focus") await dismiss(page);
  await page.evaluate(() => document.querySelectorAll(".cp-bubble.on").forEach(x => x.classList.remove("on")));
  await page.waitForTimeout(1500);
  await page.screenshot({path: path.join(OUT, "raw", name + ".png")}); console.log("captured", name);
  await ctx.close();
}
// The frame: headline over the screen, on Studyboard navy, at exactly 1320 x 2868
// App Store Connect's required iPhone set is "iPhone with Dynamic Island (medium display)", 1206 x 2622; the 1320 x 2868 set
// goes in the optional large display slot. The medium set is the same picture, drawn smaller (the shapes differ by 0.07%).
const MEDIUM = {w: 1206, h: 2622, dir: OUT + "-6.3"};
async function frame(browser, s) {
  await frameAt(browser, s, DEV.scale, OUT);
  if (IPAD) return;
  fs.mkdirSync(MEDIUM.dir, {recursive: true});
  const ctx = await browser.newContext({viewport: {width: 400, height: 400}}), page = await ctx.newPage();
  const big = "data:image/png;base64," + fs.readFileSync(path.join(OUT, s[0] + ".png")).toString("base64");
  const small = await page.evaluate(async ([src, w, h]) => { const i = new Image(); i.src = src; await i.decode();
    const c = document.createElement("canvas"); c.width = w; c.height = h; const x = c.getContext("2d"); x.imageSmoothingQuality = "high";
    x.drawImage(i, 0, 0, w, h); return c.toDataURL("image/png"); }, [big, MEDIUM.w, MEDIUM.h]);
  fs.writeFileSync(path.join(MEDIUM.dir, s[0] + ".png"), Buffer.from(small.split(",")[1], "base64")); console.log("framed", s[0], "(1206 x 2622)");
  await ctx.close();
}
async function frameAt(browser, [name, headline], scale, dir) {
  const ctx = await browser.newContext({viewport: {width: DEV.w, height: DEV.h}, deviceScaleFactor: scale});
  const page = await ctx.newPage(); await page.goto("http://localhost:" + server.address().port + DEV.frame);
  const shot = "data:image/png;base64," + fs.readFileSync(path.join(OUT, "raw", name + ".png")).toString("base64");
  await page.evaluate(([shot, headline]) => window.setShot(shot, headline), [shot, headline]);
  await page.evaluate(() => Promise.all([document.fonts.ready, document.getElementById("shot").decode()])); await page.waitForTimeout(300);
  await page.screenshot({path: path.join(dir, name + ".png")}); console.log("framed", name);
  await ctx.close();
}

// For App Store Connect's subscription Review Information: the Pro sheet as the store app shows it, plain (no frame)
async function review(browser) {
  const ctx = await browser.newContext({viewport: {width: DEV.w, height: DEV.h}, deviceScaleFactor: DEV.scale, isMobile: true, hasTouch: true, colorScheme: "light", serviceWorkers: "block", userAgent: DEV.ua});
  await ctx.clock.setFixedTime(NOW);
  const seed = JSON.parse(JSON.stringify(SEED)); seed.settings.style = {skin: "classic"};
  await ctx.addInitScript(seed => { try { if (!localStorage.getItem("coursework:v2")) {
    localStorage.setItem("coursework:v2", JSON.stringify(seed)); localStorage.setItem("studioso:sb", '"local"'); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studyboard:tour", "1");
    localStorage.setItem("studioso:welcomed", "1"); localStorage.setItem("studioso:theme", "light"); localStorage.setItem("studyboard:paywall-test", "1"); } } catch (e) {}
    // the store app outside the US: in-app purchase, Apple's renewal terms
    window.StudyboardNative = {platform: "ios", purchasesAvailable: true, externalPurchase: false, storefront: "CAN"}; }, seed);
  const page = await ctx.newPage();
  await homeRoom(ctx, page);
  await page.goto("http://localhost:" + server.address().port + "/"); await page.waitForSelector("#view", {state: "attached"}); await page.waitForTimeout(3000);
  await page.addStyleTag({content: ".toast,#toast{display:none!important}"});
  await dismiss(page);
  await page.evaluate(() => window.__sbPlanObj && window.__sbPlanObj().openSheet()); await page.waitForTimeout(1500);
  await page.screenshot({path: path.join(OUT, "review-pro-sheet.png")}); console.log("captured review-pro-sheet");
  await ctx.close();
}

(async () => {
  await new Promise(r => server.listen(0, r)); const browser = await chromium.launch({executablePath});
  const only = process.argv.slice(3);
  try {
    for (const s of SHOTS) if (!only.length || only.includes(s[0])) { await shoot(browser, s); await frame(browser, s); }
    if (!only.length || only.includes("review")) await review(browser);
  }
  finally { await browser.close(); server.close(); }
  console.log("done:", OUT);
})().catch(e => { console.error(e); process.exit(1); });
