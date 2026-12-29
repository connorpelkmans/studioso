// node tools/capture-ios-screens.js [outDir] [only...]          iPhone 6.9" (1320 x 2868)
// IPAD=1 node tools/capture-ios-screens.js [outDir] [only...]   iPad 13" (2064 x 2752)
// App Store screenshots for iPhone (6.9", 1320x2868): app screens captured at iPhone size with the app tour's sample semester
// (the same one tools/capture-store-screens.js uses), then framed with a headline on Studyboard's navy (tools/ios-frame.html).
const http = require("http"), fs = require("fs"), path = require("path");
const {chromium, executablePath} = require("../tests/pw");
const root = path.join(__dirname, ".."), OUT = process.argv[2] || path.join(root, "build-resources/ios-listing/screenshots");
const IPAD = process.env.IPAD === "1";
// the animated themes' scenes are Pro packs the server hands out: answered here from theme-packs/ (made from the source), as the tests do
const PS = require("../tests/pack-server"), ENT = require("../tests/ent-token-fixture");
// (its grants are signed with a test key, so the app is served with that key in place of the real one)
// the screen size in points, the status bar's height, the home indicator's room at the bottom, the scale, and the frame page
const DEV = IPAD ? {w: 1032, h: 1376, bar: 24, home: 20, scale: 2, frame: "/tools/ios-frame.html?ipad", ua: "Mozilla/5.0 (iPad; CPU OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148"}
  : {w: 440, h: 956, bar: 54, home: 34, scale: 3, frame: "/tools/ios-frame.html", ua: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148"};
fs.mkdirSync(path.join(OUT, "raw"), {recursive: true});
// the sample semester, taken from the Microsoft Store script so both stay the same
const src = fs.readFileSync(path.join(__dirname, "capture-store-screens.js"), "utf8");
const {SEED, NOW, WS_SRC, WS_DRAFT, DOI_CSL} = new Function(src.slice(src.indexOf("const NOW"), src.indexOf("/* Concept map")) + "\nreturn {SEED, NOW, WS_SRC, WS_DRAFT, DOI_CSL};")();
const MIME = {".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".png": "image/png", ".css": "text/css", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".webp": "image/webp", ".jpg": "image/jpeg"};
const server = http.createServer((q, r) => { let p = decodeURIComponent(new URL(q.url, "http://x").pathname); if (p === "/") p = "/index.html"; const f = path.join(root, p);
  if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
  if (p === "/index.html" && /[?&]pro=off\b/.test(q.url)) { r.writeHead(200, {"content-type": "text/html"}); r.end(require("../scripts/csp").apply(ENT.patchApp(require("../scripts/app-files").source().replace("const PRO_ENFORCED = true", "const PRO_ENFORCED = false")))); return; }
  if (/\.m?js$/.test(f)) { r.writeHead(200, {"content-type": "text/javascript"}); r.end(ENT.patchApp(fs.readFileSync(f, "utf8"))); return; }
  r.writeHead(200, {"content-type": MIME[path.extname(f)] || "application/octet-stream"}); fs.createReadStream(f).pipe(r); });

// The companion shot: Mochi dressed up, and a chat about tonight that matches the sample semester (Tuesday, Oct 20)
const MOCHI_WEAR = (process.env.WEAR || "beanie,glasses,scarf").split(",");
const CHAT = [{id: "demo-chat", title: "What should I work on today?", at: NOW.getTime() - 60e3, msgs: [
  {q: "What should I work on today?", at: NOW.getTime() - 5 * 60e3, a: {answer: "Start with 45 minutes for your Chapter 6 Quiz in Intro to Psychology: it's due tomorrow at 11:00 PM. Then 2h 15m on your Anatomy & Physiology midterm, which is Friday at 1:30 PM."}},
  {q: "How am I doing in Calculus?", at: NOW.getTime() - 3 * 60e3, a: {answer: "84.4% so far: 18/20 on Problem Set 5 and 8/10 on the Limits quiz. Your midterm is next Thursday, so starting review this weekend keeps it calm."}}]}];

// A hidden button for an act, clicked: opens what the app's own buttons open
const act = (a, id, extra) => async page => page.evaluate(([a, id, extra]) => { const b = document.createElement("button"); b.dataset.act = a; if (id) b.dataset.id = id;
  Object.assign(b.dataset, extra || {}); b.hidden = true; (document.getElementById("view") || document.body).appendChild(b); b.click(); b.remove(); }, [a, id, extra]);
// speech recognition, stood in for while rehearsing (as tests/rehearse.e2e.js does)
const SR = () => { window.SpeechRecognition = class { start() { const me = this; me.iv = setInterval(() => { me.onresult && me.onresult({resultIndex: 0, results: [{0: {transcript: "deep sleep replays what you learned"}, isFinal: true, length: 1}]}); }, 1500); } stop() { clearInterval(this.iv); this.onend && this.onend(); } }; };

// name, headline, theme, light/dark, tab, then buttons inside the page by label (or a function run on the page), then optional
// extras: settings (merged into the sample's settings), ls (more saved app data), seed (changes the sample), keep (leave the sheet
// open), init (run in the page before the app) and route (answers for the network)
const SHOTS = [
  ["01-today", "Your day, planned for you", "sakura", "light", "board", ["Today's Plan"]],
  ["02-board", "Every assignment at a glance", "forest", "light", "board", ["Task Board"]],
  ["03-due", "Never miss a deadline", "sunset", "light", "plan", ["Due Dates", async page => page.evaluate(() => {
    // the day the essay draft is due (Thursday the 22nd), so the list under the month has something in it
    const d = document.querySelector('[data-act="pick-day"][data-id="2026-10-22"]');
    if (d) d.click(); })]],
  ["04-focus", "A focus timer that keeps you going", "mint", "light", "board", [async page => page.evaluate(() => { const b = document.getElementById("pomoBtn"); if (b) b.click(); })], {keep: true}],
  ["05-grades", "Know where your grades stand", "arctic", "light", "courses", ["Grades"]],
  // a review under way: the second card of Heart Terms, its answer showing and the ratings under it
  ["06-cards", "Flashcards that help it stick", "ocean", "light", "flashcards", [act("fc-study", "demo-d1"), act("fc-flip"), async page => page.evaluate(() => {
    const b = document.querySelector('[data-act="fc-rate"][data-id="good"]'); if (b) b.click(); }), act("fc-flip")], {keep: true}],
  ["07-companion", "A study buddy that cheers you on", "bokeh", "light", "companion", ["Chat", act("cpt-open", "demo-chat"),
    // the sample chat, without the "Chat needs AI" note: the picture shows chat set up
    async page => page.addStyleTag({content: ".cpt-gate{display:none!important}"}),
    // the chat from its first question
    async page => page.evaluate(() => { const q = [...document.querySelectorAll("*")].find(e => e.children.length === 0 && /^What should I work on today\?$/.test(e.textContent.trim()));
      if (q) q.scrollIntoView({block: "start"}); window.scrollTo(0, 0); })],
    {settings: {comp: {wear: {"plain-mochi": MOCHI_WEAR}, tint: {beanie: "#5A95FF", scarf: "#5A95FF"}}, sc: {own: Object.fromEntries(MOCHI_WEAR.map(id => [id, 0]))}}, ls: {"studyboard:comp:chats": JSON.stringify(CHAT)}}],
  ["08-schedule", "Your whole month in one view", "galaxy", "light", "plan", ["Schedule", async page => page.evaluate(() => {
    // Schedule > Month, on the day of the study group (Thursday the 22nd), so its events show below
    const b = document.querySelector('[data-act="sch-mode"][data-id="month"]'); if (b) b.click(); }), async page => page.evaluate(() => {
    const d = document.querySelector('[data-act="sch-mpick"][data-id="2026-10-22"]'); if (d) d.click(); })]],
  // rehearsing the group presentation with its slides and speaker notes (tools/store-fixtures/sleep-deck.pptx), on slide 3 at 1:34
  ["09-present", "Rehearse your presentation", "lavenderfields", "light", "board", [act("pr-rehearse", "demo-t7"), async page => {
    await page.setInputFiles("#prFile", path.join(__dirname, "store-fixtures/sleep-deck.pptx")); await page.waitForSelector(".pr-picked", {timeout: 20000});
    await page.click('[data-act="pr-create"]'); await page.waitForSelector("#prStage .pr-play", {timeout: 20000}); await page.waitForTimeout(800);
    await page.click('#prStage [data-act="pr-play"]'); await page.waitForTimeout(600); await page.clock.fastForward(24000);
    await page.click('#prStage .pr-th[data-i="1"]').catch(() => {}); await page.clock.fastForward(41000); await page.waitForTimeout(500);
    await page.click('#prStage .pr-th[data-i="2"]').catch(() => {}); await page.clock.fastForward(28000); await page.waitForTimeout(1500); }],
    {keep: true, init: SR, clock: "run", seed: s => { const t = s.tasks.find(x => x.id === "demo-t7"); t.title = "Group Presentation: How Sleep Shapes Memory"; t.notes = "5 to 7 minutes, then questions."; }}],
  // the research essay checked: its sources, the references list built from them, the one it found by DOI
  ["10-writing", "Citations and references, handled", "volcano", "light", "board", [act("ws-open", "demo-t1", {wsTo: "check"}), async page => {
    await page.waitForSelector("#dlg[open] .ws-tab", {timeout: 15000}); await page.waitForTimeout(1500);
    await page.click("#dlg[open] [data-ws-check]"); await page.waitForSelector("#dlg[open] .ws-diff", {timeout: 15000}).catch(() => console.warn("  the check didn't run"));
    await page.waitForTimeout(2500);
    await page.evaluate(() => { const m = [...document.querySelectorAll("#dlg[open] .ws-body *")].find(e => /^Added \d+ source/.test(e.textContent.trim()) && e.children.length < 3); if (m) m.scrollIntoView({block: "start"}); }); }],
    {keep: true, seed: s => { const t = s.tasks.find(x => x.id === "demo-t1"); t.title = "Research Essay: Screens and Sleep"; t.notes = "APA 7th edition. 1,200–1,500 words, at least 5 peer-reviewed sources.";
      t.ws = {style: "apa", src: WS_SRC, q: [], out: [], draft: {t: WS_DRAFT, from: "Pasted", at: NOW.getTime() - 3 * 3600e3}}; },
    route: async ctx => ctx.route(/doi\.org\/10\.2147/, r => r.fulfill({status: 200, contentType: "application/json", headers: {"access-control-allow-origin": "*"}, body: JSON.stringify(DOI_CSL)}))}]];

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
async function shoot(browser, [name, , skin, scheme, tab, steps, opt]) {
  // iPhone 6.9" (440 x 956 points at 3x = 1320 x 2868)
  const ctx = await browser.newContext({viewport: {width: DEV.w, height: DEV.h - DEV.bar}, deviceScaleFactor: DEV.scale, isMobile: true, hasTouch: true, colorScheme: scheme, serviceWorkers: "block", userAgent: DEV.ua});
  // a clock that runs (and can jump ahead) where the shot shows time passing; otherwise held at NOW
  if (opt && opt.clock === "run") await ctx.clock.install({time: NOW}); else await ctx.clock.setFixedTime(NOW);
  const seed = JSON.parse(JSON.stringify(SEED)); seed.settings.style = {skin}; seed.settings.owned = ["skin:" + skin];
  if (opt && opt.settings) Object.assign(seed.settings, opt.settings);
  if (opt && opt.seed) opt.seed(seed);
  if (opt && opt.init) { await ctx.grantPermissions(["microphone"]); await ctx.addInitScript(opt.init); }
  if (opt && opt.route) await opt.route(ctx);
  await PS.route(ctx, () => ({kind: "session", ttl: 3600}));
  await ctx.addInitScript(([seed, scheme, ls]) => { try { if (!localStorage.getItem("coursework:v2")) { Object.entries(ls).forEach(([k, v]) => localStorage.setItem(k, v));
    localStorage.setItem("coursework:v2", JSON.stringify(seed)); localStorage.setItem("studioso:sb", '"local"'); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studyboard:tour", "1");
    localStorage.setItem("studioso:welcomed", "1"); localStorage.setItem("studioso:theme", scheme); } } catch (e) {} }, [seed, scheme, (opt && opt.ls) || {}]);
  const page = await ctx.newPage();
  await homeRoom(ctx, page);
  await page.goto("http://localhost:" + server.address().port + "/?pro=off"); await page.waitForSelector("#view", {state: "attached"}); await page.waitForTimeout(3000);
  // no toasts or companion greetings, and no Heads Up block in Today's Plan (a wall of text in a picture)
  await page.addStyleTag({content: ".toast,#toast,.plan-notes,.cp-bubble{display:none!important}"});
  await page.waitForFunction(() => !document.querySelector(".sl-spin") || ![...document.querySelectorAll(".sl-spin")].some(e => e.parentElement.classList.contains("show")), null, {timeout: 30000}); // the theme has loaded
  await dismiss(page);
  await page.evaluate(t => { const b = document.querySelector(`nav.tabs [data-tab="${t}"]`); if (b) b.click(); }, tab); await page.waitForTimeout(1500);
  for (const s of steps) await press(page, s);
  if (!(opt && opt.keep)) await dismiss(page);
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
  const ctx = await browser.newContext({viewport: {width: MEDIUM.w, height: MEDIUM.h}}), page = await ctx.newPage();
  const big = "data:image/png;base64," + fs.readFileSync(path.join(OUT, s[0] + ".png")).toString("base64");
  // (a screenshot of it, not the canvas's own PNG: that one has an alpha channel, which the App Store doesn't take)
  await page.evaluate(async ([src, w, h]) => { const i = new Image(); i.src = src; await i.decode();
    const c = document.createElement("canvas"); c.width = w; c.height = h; const x = c.getContext("2d"); x.imageSmoothingQuality = "high";
    x.drawImage(i, 0, 0, w, h); c.style.cssText = "position:fixed;left:0;top:0"; document.body.appendChild(c); }, [big, MEDIUM.w, MEDIUM.h]);
  await page.screenshot({path: path.join(MEDIUM.dir, s[0] + ".png")}); console.log("framed", s[0], "(1206 x 2622)");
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

// For each Bucks pack's Review Information (App Store Connect, In-App Purchases): the Bucks sheet as the store app outside the US
// shows it, with the App Store's prices and "You'll pay with your Apple Account", that pack picked out. Plain, no frame.
const BUCKS_PRICES = {credits_100: "CA$1.79", credits_300: "CA$3.99", credits_600: "CA$6.99", credits_1300: "CA$13.99"};
async function reviewBucks(browser) {
  const dir = path.join(root, "build-resources/ios-listing/review"); fs.mkdirSync(dir, {recursive: true});
  const ctx = await browser.newContext({viewport: {width: DEV.w, height: DEV.h}, deviceScaleFactor: DEV.scale, isMobile: true, hasTouch: true, colorScheme: "light", serviceWorkers: "block", userAgent: DEV.ua});
  await ctx.clock.setFixedTime(NOW);
  const seed = JSON.parse(JSON.stringify(SEED)); seed.settings.style = {skin: "classic"};
  const cfg = {rows: {paywall: true, item_purchases: true}, at: NOW.getTime()};
  await ctx.addInitScript(([seed, cfg, prices]) => { window.__SB_TEST = true; try { if (!localStorage.getItem("coursework:v2")) {
    localStorage.setItem("coursework:v2", JSON.stringify(seed)); localStorage.setItem("studioso:sb", '"local"'); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studyboard:tour", "1");
    localStorage.setItem("studioso:welcomed", "1"); localStorage.setItem("studioso:theme", "light"); localStorage.setItem("studyboard:paywall-test", "1"); }
    localStorage.setItem("studyboard:plancfg", JSON.stringify(cfg)); } catch (e) {}
    // the store app outside the US (Canada): Bucks bought with in-app purchase, at the App Store's prices
    window.StudyboardNative = {platform: "ios", purchasesAvailable: true, externalPurchase: false, storefront: "CAN",
      bucks: {prices: async () => prices, buy: async () => ({status: "cancelled"})}}; }, [seed, cfg, BUCKS_PRICES]);
  const page = await ctx.newPage();
  await homeRoom(ctx, page);
  await page.goto("http://localhost:" + server.address().port + "/"); await page.waitForSelector("#view", {state: "attached"});
  await page.waitForFunction(() => window.SBCREDITS && window.SBCREDITS.fake, null, {timeout: 40000}); await page.waitForTimeout(2000);
  await page.addStyleTag({content: ".toast,#toast{display:none!important}"});
  await dismiss(page);
  // a signed-in student with a few Bucks, and the packs as the server lists them
  await page.evaluate(() => { const me = {on: true, balance: 120, owned: [], prices: {skin: 300, sticker: 100, card: 100, pin: 50, note: 100}, packs: [
    {id: "credits_100", credits: 100, cents: 129, currency: "usd"}, {id: "credits_300", credits: 300, cents: 299, currency: "usd"},
    {id: "credits_600", credits: 600, cents: 499, currency: "usd", badge: "20% Bonus"}, {id: "credits_1300", credits: 1300, cents: 999, currency: "usd", badge: "Best Value"}]};
    window.SBCREDITS.fake({rpc: async fn => fn === "studyboard_credits_me" ? {data: me, error: null} : {data: null, error: {message: "no"}}}, {id: "11111111-2222-4333-8444-555555555555", email: "student@example.com"}); });
  await page.waitForFunction(() => window.SBCREDITS.balance() === 120, null, {timeout: 10000});
  await page.evaluate(() => window.SBCREDITS.packsSheet());
  await page.waitForFunction(() => /CA\$13\.99/.test((document.querySelector(".sbc-packs") || {}).textContent || ""), null, {timeout: 10000}); await page.waitForTimeout(800);
  await page.screenshot({path: path.join(dir, "review-bucks.png")}); console.log("captured review-bucks");
  for (const id of Object.keys(BUCKS_PRICES)) {
    await page.evaluate(id => { document.querySelectorAll(".sbc-pack").forEach(b => { b.style.outline = b.dataset.id === id ? "4px solid var(--accent, #3b6cf6)" : ""; b.style.outlineOffset = "3px"; }); }, id);
    await page.waitForTimeout(200);
    await page.screenshot({path: path.join(dir, "review-bucks-" + id.split("_")[1] + ".png")}); console.log("captured review-bucks", id);
  }
  await ctx.close();
}

(async () => {
  await new Promise(r => server.listen(0, r)); const browser = await chromium.launch({executablePath, args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream"]});
  const only = process.argv.slice(3);
  try {
    for (const s of SHOTS) if (!only.length || only.includes(s[0])) { await shoot(browser, s); await frame(browser, s); }
    if (!only.length || only.includes("review")) await review(browser);
    if (!IPAD && (!only.length || only.includes("review-bucks"))) await reviewBucks(browser);
  }
  finally { await browser.close(); server.close(); }
  console.log("done:", OUT);
})().catch(e => { console.error(e); process.exit(1); });
