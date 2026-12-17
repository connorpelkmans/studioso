// Browser test for Studyboard AI on Apple's own models (src/js/01-ai-apple.js): the iPhone app (its StudyboardOnDeviceAI plugin
// stood in for, with Apple's cloud model available), a paid Pro student, against the real Worker logic (cloudflare/ai-pro/src/pro.js)
// with Anthropic faked. The jobs Apple does well go to Apple and are charged at what Claude would have cost; the rest go to Claude.
const path = require("path"), fs = require("fs"), assert = require("assert"), {pathToFileURL} = require("url");
const {chromium, executablePath} = require("./pw");
const ROOT = path.join(__dirname, ".."), APP = "https://app.test", PRO = "https://pro.test";
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
const TYPES = {".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".json": "application/json", ".png": "image/png", ".woff2": "font/woff2", ".webmanifest": "application/manifest+json"};
const UID = "0b6f2a1c-1d2e-4f50-8a9b-0c1d2e3f4a5b";
const SEED = {v: 2, courses: [{id: "c1", name: "Marine Biology", code: "BIO210", color: "#3B6FE0"}], settings: {capacity: 15, dailyHours: 3}, updated: 1, tasks: [], notes: []};
const STUB = () => {
  const empty = () => { const b = new Proxy(function () {}, {get(_, m) { if (m === "then") return (ok) => Promise.resolve({data: [], error: null, count: 0}).then(ok); return () => b; }, apply() { return b; }}); return b; };
  const user = {id: "0b6f2a1c-1d2e-4f50-8a9b-0c1d2e3f4a5b", email: "student@example.com", email_confirmed_at: "2026-10-01T00:00:00Z"};
  window.supabase = {createClient: () => ({
    auth: {getSession: async () => ({data: {session: {user, access_token: "t"}}}), onAuthStateChange: () => ({data: {subscription: {unsubscribe() {}}}}),
      signOut: async () => ({}), getUser: async () => ({data: {user}}), refreshSession: async () => ({data: {session: {user, access_token: "t"}}})},
    from: () => empty(), rpc: async fn => ({data: fn === "my_age" ? 20 : null, error: null}),
    channel: () => { const ch = {on() { return ch; }, subscribe() { return ch; }}; return ch; }, removeChannel() {},
    storage: {from: () => ({upload: async () => ({error: {message: "no storage"}}), remove: async () => ({}), download: async () => ({error: {message: "no storage"}})})},
    functions: {invoke: async () => ({data: null, error: {message: "none"}})}
  })};
  // The iPhone app on iOS 27 with Apple Intelligence on, in a build that may use Apple's cloud model
  const log = window.__appleLog = {calls: []};
  window.__appleReply = o => ({json: JSON.stringify({answer: "from Apple " + o.engine}), engine: o.engine, quota: "ok"});
  const plugin = {availability: async () => ({status: "available", contextSize: 8192, images: false, api: 2, os: 27, cloud: {status: "available", contextSize: 32768, quota: "ok"}}),
    prewarm: async () => {}, cancel: async () => {}, addListener: async () => ({remove() {}}),
    generate: async o => { log.calls.push(o); return window.__appleReply(o); }};
  window.Capacitor = {isNativePlatform: () => true, getPlatform: () => "ios", isPluginAvailable: n => n === "StudyboardOnDeviceAI", Plugins: {StudyboardOnDeviceAI: plugin}, registerPlugin: () => ({})};
};

(async () => {
  const P = await import(pathToFileURL(path.join(ROOT, "cloudflare", "ai-pro", "src", "pro.js")).href);
  const mem = () => { const m = new Map(); return {get: async k => m.get(k), put: async (k, v) => { if (typeof k === "object") Object.entries(k).forEach(([x, y]) => m.set(x, y)); else m.set(k, v); },
    deleteAll: async () => m.clear(), getAlarm: async () => null, setAlarm: async () => {}}; };
  const env = {CF_ACCOUNT_ID: "acct", AI_GATEWAY_ID: "gw", CF_AIG_TOKEN: "cf", SUPABASE_URL: "https://sb.test", SUPABASE_KEY: "k"};
  const W = {meters: new Map(), totals: new Map(), claude: 0, paths: []};
  const deps = {
    user: async tok => tok === "t" ? {id: UID, confirmed: true, anonymous: false} : null,
    plan: async () => "paid", trialEnd: async () => "", age: async () => 20,
    meter: id => { if (!W.meters.has(id)) W.meters.set(id, new P.Meter(mem())); return W.meters.get(id); },
    totals: d => { if (!W.totals.has(d)) W.totals.set(d, new P.Totals(mem())); return W.totals.get(d); },
    claude: {create: async () => { W.claude++; return {content: [{type: "text", text: JSON.stringify({answer: "from Claude"})}], stop_reason: "end_turn", usage: {input_tokens: 1200, output_tokens: 300}}; }, count: async () => 4000}
  };
  const html = require("../scripts/csp").apply(require("../scripts/app-files").source().replace('const AI_PRO = "https://ai.studyboardapp.com";', `const AI_PRO = "${PRO}";`));
  ok(html.includes(`const AI_PRO = "${PRO}";`), "test copy of the app points at the test Studyboard AI server");
  const browser = await chromium.launch({executablePath});
  const ctx = await browser.newContext({viewport: {width: 390, height: 844}, serviceWorkers: "block"});
  await ctx.addInitScript({content: `
    window.__SB_ADULT = true; window.__SB_DEVICE_AI_TEST = true;
    try { if (!sessionStorage.getItem("seeded")) { sessionStorage.setItem("seeded", "1");
      localStorage.setItem("coursework:v2", ${JSON.stringify(JSON.stringify(SEED))}); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studioso:welcomed", "1"); localStorage.setItem("studyboard:tour", "done"); localStorage.setItem("studioso:tour", "done"); localStorage.setItem("studyboard:uname:${UID}", "student"); localStorage.setItem("studyboard:aiConsent", JSON.stringify({studyboard: {v: 1, at: Date.now()}})); } } catch (e) {}
    window.__SB_TEST = true; (${STUB.toString()})();`});
  await ctx.route(`${APP}/**`, route => {
    const p = decodeURIComponent(new URL(route.request().url()).pathname);
    if (p === "/" || p === "/index.html") return route.fulfill({status: 200, contentType: "text/html", body: html});
    const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) return route.fulfill({status: 404, body: ""});
    route.fulfill({status: 200, contentType: TYPES[path.extname(f)] || "application/octet-stream", body: fs.readFileSync(f)});
  });
  await ctx.route(`${PRO}/**`, async route => {
    const r = route.request(), u = new URL(r.url()), body = r.postDataBuffer();
    W.paths.push(u.pathname + (u.pathname === "/v1/apple" && body ? ":" + JSON.parse(body.toString()).phase : ""));
    const res = await P.handle(new Request(r.url(), {method: r.method(), headers: r.headers(), body: ["GET", "OPTIONS", "DELETE"].includes(r.method()) ? undefined : body}), env, deps);
    route.fulfill({status: res.status, headers: Object.fromEntries(res.headers), body: res.status === 204 ? "" : Buffer.from(await res.arrayBuffer())});
  });
  const page = await ctx.newPage(); const errs = []; page.on("pageerror", e => errs.push(e.message));
  try {
    await page.goto(APP + "/");
    await page.waitForFunction(() => { try { return window.__sbDevAI && window.__sbDevAI.cfg().provider === "studyboard" && window.__sbDevAI.state.status === "available" && !!window.__sbDevAI.state.cloud; } catch (e) { return false; } }, null, {timeout: 20000});
    ok(true, "a paid Pro student in the iPhone app, with Apple Intelligence and Apple's cloud model available");
    ok(await page.evaluate(() => window.__sbDevAI.platform()) === "iphone-ai", "labelled iphone-ai for the owner's figures");
    const flags = on => page.evaluate(o => { window.SBFLAGS = {on: k => !!o[k], get: () => null, refresh: async () => {}, load: async () => {}}; }, on);
    const ask = (task, extra = {}) => page.evaluate(([t, x]) => window.__sbDevAI.call(Object.assign({task: t, system: "Help the student.", parts: [{text: "What should I study tonight for Marine Biology?"}], schema: {type: "OBJECT", properties: {answer: {type: "STRING"}}, required: ["answer"]}}, x)).then(r => ({answer: r.data && r.data.answer, provider: r.provider, engine: r.engine || ""}), e => ({err: e.code || e.message})), [task, extra]);
    const spent = () => deps.meter(UID).read().then(r => r.spent);
    const settle = () => page.waitForTimeout(300);

    // the switch off: everything as before, on Claude
    await flags({});
    let r = await ask("chat");
    ok(r.answer === "from Claude" && W.claude === 1 && !W.paths.some(p => p.startsWith("/v1/apple")), "with app_flags apple_pro off, a chat goes to Claude as before");

    // on: a chat goes to Apple's cloud model, charged at what Claude would have cost, and Claude is never called
    await flags({apple_pro: true}); W.paths.length = 0; const before = await spent();
    r = await ask("chat"); await settle();
    ok(r.answer === "from Apple cloud" && r.provider === "studyboard" && r.engine === "apple-cloud", "apple_pro on: the chat is answered by Apple's cloud model, shown as Studyboard AI");
    ok(W.claude === 1, "Claude wasn't called");
    ok(JSON.stringify(W.paths) === JSON.stringify(["/v1/apple:begin", "/v1/apple:end"]), "the Worker held it, then settled it: " + W.paths.join(", "));
    const charged = (await spent()) - before;
    ok(charged > 0 && charged < P.appleCost(2000, 2000), "charged to the student's allowance at Claude's price for its size: " + charged + " micro-dollars");
    const call0 = await page.evaluate(() => window.__appleLog.calls.slice(-1)[0]);
    ok(call0.engine === "cloud" && /What should I study tonight/.test(call0.prompt) && call0.schema.properties.answer, "sent whole to the cloud engine, with the answer's shape");
    const day = new Date().toISOString().slice(0, 10), t = await deps.totals(day).read();
    ok(t.apple && t.apple.jobs === 1 && t.apple.groups.paid.platforms["iphone-ai"].jobs === 1, "the owner's figures count it as Apple's, from an iphone-ai device");

    // a light job: the model on the device
    r = await ask("classify"); await settle();
    ok(r.engine === "apple-on-device", "a light job runs on the model on the device");

    // jobs Apple is likely to do worse stay on Claude
    for (const task of ["grade", "rubric", "tutor"]) { const c = W.claude; r = await ask(task); ok(r.answer === "from Claude" && W.claude === c + 1, task + " stays on Claude"); }
    { const c = W.claude; r = await ask("chat", {search: true}); ok(W.claude === c + 1, "a job that searches the web stays on Claude"); }

    // Apple's answer not good enough: Claude answers instead, with nothing said, and the Apple hold is settled at nothing
    await page.evaluate(() => { window.__appleReply = o => ({json: JSON.stringify({answer: "  "}), engine: o.engine}); });
    { const c = W.claude, s0 = await spent(); r = await ask("summary"); await settle();
      ok(r.answer === "from Claude" && W.claude === c + 1, "an empty answer from Apple: Claude answers instead");
      ok((await spent()) - s0 === P.costOf({input_tokens: 1200, output_tokens: 300}), "and only Claude's job is charged"); }
    // Apple's cloud allowance used up for the day: Claude for jobs too big for the device's model
    await page.evaluate(() => { window.__appleReply = o => { if (o.engine === "cloud") throw Object.assign(new Error("quota"), {code: "quota"}); return {json: JSON.stringify({answer: "from Apple device"}), engine: "device"}; }; });
    { const c = W.claude; r = await ask("summary", {parts: [{text: "Notes. ".repeat(6000)}]}); ok(r.answer === "from Claude" && W.claude === c + 1, "the cloud allowance out and too big for the device: Claude"); }
    ok(!errs.length, "no page errors: " + errs.join(" | "));
    console.log(`ai-apple e2e: ${n} checks passed`);
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
