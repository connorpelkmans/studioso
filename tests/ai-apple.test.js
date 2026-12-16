// node tests/ai-apple.test.js: Studyboard AI on Apple's own models (src/js/01-ai-apple.js, the app's routing) and the Worker's
// /v1/apple (cloudflare/ai-pro/src/pro.js), which charges those jobs to the student's own allowance at what Claude would have cost
const fs = require("fs"), path = require("path"), assert = require("assert"), {pathToFileURL} = require("url");
let n = 0; const ok = (c, m) => { n++; assert(c, m); };
const eq = (a, b, m) => { n++; assert.deepStrictEqual(a, b, m); };

(async () => {
  const P = await import(pathToFileURL(path.join(__dirname, "..", "cloudflare", "ai-pro", "src", "pro.js")).href);
  const POLICY = globalThis.SBPOLICY;

  /* ---------- The app's routing ---------- */
  const src = fs.readFileSync(path.join(__dirname, "..", "src", "js", "01-ai-apple.js"), "utf8");
  const devSrc = fs.readFileSync(path.join(__dirname, "..", "src", "js", "01-ai-device.js"), "utf8");
  const line = (s, start) => { const i = s.indexOf(start); assert(i >= 0, start); return s.slice(i, s.indexOf("\n", i)); };
  // the real helpers it uses from 01-ai-device.js (token counting, the schema's field order, the JSON-only tail)
  const devHelpers = ["const DEV_WIDE", "const devTokens", "const DEV_TAIL"].map(x => line(devSrc, x)).join("\n");
  const ordered = (() => { const i = devSrc.indexOf("const devOrdered"), j = devSrc.indexOf("return o; };", i); assert(i >= 0 && j > i, "devOrdered"); return devSrc.slice(i, j + 12); })();
  const W = {};
  const make = new Function("W", "SBPOLICY", `
    let DEVAI = {}, sbUser = {id: "u1"}, aiAge = {uid: "", age: null};
    const window = {SBFLAGS: {on: k => !!W.flags[k]}};
    const toJsonSchema = s => s, aiParseJson = t => { try { return typeof t === "string" ? JSON.parse(t) : t; } catch (e) { return null; } };
    const devNative = () => W.native, devPartial = t => t, DEV_MAX_MS = 5000;
    const aiErr = (code, message) => Object.assign(new Error(message), {code});
    const aiSessionToken = async () => "tok", aiProHeaders = () => ({}), aiStarterHeaders = s => ({"X-Studyboard-Tool": s.tool}), aiHumanToken = async () => "h";
    const AI_PRO = "https://ai.example", aiProSet = j => { W.proSet = j; }, scheduleRender = () => {};
    const fetchT = async (url, opts) => { const body = JSON.parse(opts.body); W.sent.push({url, body, headers: opts.headers}); const r = W.worker(body); return {ok: r.s === 200, status: r.s, json: async () => r.j}; };
    ${devHelpers}
    ${ordered}
    ${src}
    return {appleRoute, appleGood, appleTry, appleSystem, APPLE_TASKS, setDev: d => { DEVAI = d; }, setAge: a => { aiAge = a; }};`);
  const A = make(W, POLICY);
  const reset = () => { W.flags = {apple_pro: true, apple_starter: true}; W.sent = []; W.proSet = null; W.native = {generate: async () => ({json: JSON.stringify({ok: 1}), engine: "cloud", quota: "ok"}), cancel: async () => {}};
    W.worker = b => b.phase === "begin" ? {s: 200, j: {hold: "hold-0000-1111"}} : {s: 200, j: {ok: true, usedPct: 3}};
    A.setDev({kind: "apple", status: "available", api: 2, ctx: 8192, cloud: {ctx: 32768, quota: "ok"}}); A.setAge({uid: "", age: null}); };
  reset();
  const PAID = {provider: "studyboard", key: "studyboard"}, STARTER = Object.assign({}, PAID, {starter: "exam"});
  const txt = k => ({text: "x".repeat(Math.round(k * 3.3))});
  const R = (task, o = {}) => A.appleRoute(Object.assign({cfg: PAID, task, parts: [txt(500)], schema: {type: "OBJECT"}, system: "Help.", maxTokens: 4000}, o));
  const eng = r => r ? r.engine : "";

  eq(eng(R("chat")), "cloud", "paid Pro: a chat goes to Apple's cloud model");
  eq(eng(R("cards")), "cloud", "cards too");
  eq(eng(R("quickadd")), "device", "a light job runs on the model on the device (free, and none of Apple's allowance)");
  for (const t of ["grade", "rubric", "tutor", "practice", "mathread", "ask", "syllabus", "photo", "transcribe", "proofread", "check", "hint", "cases"]) eq(R(t), null, "always Claude: " + t);
  eq(R("chat", {search: true}), null, "a web search: Claude");
  eq(R("chat", {urlContext: true}), null, "reading a link: Claude");
  eq(R("summary", {parts: [{text: "a"}, {inline_data: {mime_type: "image/png", data: "x"}}]}), null, "a picture or PDF: Claude");
  eq(R("summary", {parts: [txt(31000)]}), null, "too long to fit Apple's cloud model whole: Claude (never cut down)");
  eq(eng(R("quickadd", {parts: [txt(9000)]})), "cloud", "a light job too long for the device's model: the cloud model");
  W.flags = {}; eq(R("chat"), null, "the switch off (app_flags apple_pro): Claude"); reset();
  W.flags = {apple_pro: true}; eq(A.appleRoute({cfg: STARTER, task: "summary", parts: [txt(500)], system: ""}), null, "Starter AI has its own switch (apple_starter)"); reset();
  eq(eng(A.appleRoute({cfg: STARTER, task: "summary", parts: [txt(500)], system: ""})), "cloud", "Starter AI with its switch on");
  eq(A.appleRoute({cfg: {provider: "studyboard", starter: "week"}, task: "weekly", parts: [txt(500)], system: ""}), null, "a Starter free use (the week's plan) stays on the Worker");
  eq(A.appleRoute({cfg: {provider: "gemini", key: "k"}, task: "chat", parts: [txt(50)], system: ""}), null, "a student's own key: not this");
  eq(A.appleRoute({cfg: Object.assign({backup: true}, PAID), task: "chat", parts: [txt(50)], system: ""}), null, "nor a backup");
  A.setDev({kind: "apple", status: "unavailable", api: 2, ctx: 0, cloud: null}); eq(R("chat"), null, "Apple Intelligence off: Claude"); reset();
  A.setDev({kind: "apple", status: "available", api: 2, ctx: 8192, cloud: null}); eq(R("chat"), null, "no cloud model in this build: chat goes to Claude");
  eq(eng(R("quickadd")), "device", "and light jobs still run on the device"); reset();
  A.setDev({kind: "chrome", status: "available", api: 2, ctx: 8192, cloud: {ctx: 32768, quota: "ok"}}); eq(R("chat"), null, "not Chrome's model"); reset();
  // Apple's daily allowance
  A.setDev({kind: "apple", status: "available", api: 2, ctx: 8192, cloud: {ctx: 32768, quota: "out"}});
  eq(R("cards"), null, "allowance used up: Claude"); eq(eng(R("quickadd")), "device", "light jobs carry on, on the device"); reset();
  A.setDev({kind: "apple", status: "available", api: 2, ctx: 8192, cloud: {ctx: 32768, quota: "near"}});
  eq(eng(R("cards", {parts: [txt(6000)]})), "cloud", "nearly used: a big job still goes to the cloud model (it saves the most)");
  eq(R("cards", {parts: [txt(500)]}), null, "but a small one goes to Claude");
  eq(eng(R("chat", {parts: [txt(500)], maxTokens: 1000})), "device", "and a short chat to the model on the device");
  reset();
  eq(R("chat", {auto: true}), null, "automatic jobs never use Apple's allowance");
  eq(eng(R("classify", {auto: true})), "device", "but a light automatic job runs on the device");
  // the safety rules
  ok(A.appleSystem("Help.").startsWith(POLICY.MINOR_SAFETY), "no birthday on record: the under-18 safety rules go first, the Worker's own");
  A.setAge({uid: "u1", age: 15}); ok(A.appleSystem("Help.").startsWith(POLICY.MINOR_SAFETY), "under 18: the same");
  A.setAge({uid: "u1", age: 19}); ok(!A.appleSystem("Help.").includes("Safety rules"), "an adult's instructions are as the app wrote them"); reset();
  eq(P.MINOR_SAFETY, POLICY.MINOR_SAFETY, "one copy of the rules, shared by the Worker and the app");
  // is the answer good enough?
  const S = {type: "OBJECT", properties: {cards: {type: "ARRAY", items: {type: "OBJECT"}}, title: {type: "STRING"}}, required: ["cards", "title"]};
  ok(A.appleGood({cards: [{}], title: "T"}, S), "every required part there: used");
  ok(!A.appleGood({cards: [], title: "T"}, S), "an empty list: Claude instead");
  ok(!A.appleGood({cards: [{}], title: "  "}, S), "blank text: Claude instead");
  ok(!A.appleGood({title: "T"}, S), "a part missing: Claude instead");
  ok(!A.appleGood(null, S) && !A.appleGood("text", S), "nothing readable: Claude instead");

  // The whole job: hold, Apple's answer, settle
  const T = (task, o = {}) => A.appleTry(Object.assign({cfg: PAID, task, parts: [txt(500)], schema: {type: "OBJECT", properties: {ok: {type: "INTEGER"}}, required: ["ok"]}, system: "Help.", maxTokens: 4000}, o));
  let r = await T("chat"); await new Promise(res => setTimeout(res, 0));
  eq([r && r.data, r && r.provider, r && r.engine], [{ok: 1}, "studyboard", "apple-cloud"], "answered by Apple's cloud model, shown as Studyboard AI as always");
  eq(W.sent.map(s => s.body.phase), ["begin", "end"], "held first, settled after");
  ok(W.sent[0].body.inTok > 0 && W.sent[0].body.outCap > 0 && W.sent[1].body.ok === true && W.sent[1].body.outTok > 0, "with the job's size, and the answer's");
  eq(W.proSet, {ok: true, usedPct: 3}, "the allowance shown is the server's, after the charge");
  reset(); W.worker = b => ({s: 402, j: {error: "used_up"}}); r = await T("chat");
  eq([r, W.sent.length], [null, 1], "the allowance used up: not run on Apple; Claude's path says why");
  reset(); W.native.generate = async () => ({json: JSON.stringify({}), engine: "cloud"}); r = await T("chat"); await new Promise(res => setTimeout(res, 0));
  eq([r, W.sent[1].body.ok], [null, false], "Apple's answer not good enough: Claude answers, and the hold is settled at nothing");
  reset(); W.native.generate = async () => { throw Object.assign(new Error("guardrail"), {code: "guardrail"}); }; r = await T("chat");
  eq(r, null, "Apple wouldn't answer: Claude does");
  reset(); let calls = 0; W.native.generate = async o => { calls++; if (o.engine === "cloud") throw Object.assign(new Error("quota"), {code: "quota"}); return {json: JSON.stringify({ok: 2}), engine: "device"}; };
  r = await T("chat", {parts: [txt(300)], maxTokens: 1000});
  eq([r && r.data, r && r.engine, calls], [{ok: 2}, "apple-on-device", 2], "the cloud allowance ran out mid-day: the model on the device answers a job that fits there");
  reset(); const ac = new AbortController(); W.native.generate = () => new Promise(() => {}); const p = T("chat", {signal: ac.signal}); setTimeout(() => ac.abort(), 10);
  let code = ""; try { await p; } catch (e) { code = e.code; } eq(code, "cancelled", "Stop stops it (and the hold is settled at nothing)");
  reset(); r = await T("grade"); eq([r, W.sent.length], [null, 0], "a job that stays on Claude never touches /v1/apple");

  /* ---------- The Worker's /v1/apple ---------- */
  const tick = () => new Promise(r2 => setTimeout(r2, 0));
  const mem = () => { const m = new Map(); return {m, get: async k => { await tick(); return m.get(k); }, put: async (k, v) => { await tick(); if (typeof k === "object") Object.entries(k).forEach(([x, y]) => m.set(x, y)); else m.set(k, v); }, deleteAll: async () => { m.clear(); }, getAlarm: async () => null, setAlarm: async () => {}}; };
  const ENV = {CF_ACCOUNT_ID: "acct", AI_GATEWAY_ID: "gw", CF_AIG_TOKEN: "cf-token", SUPABASE_URL: "https://x.supabase.co", SUPABASE_KEY: "pk"};
  let clock = Date.UTC(2027, 2, 10, 12);
  function harness(over = {}){
    const meters = new Map(), totals = new Map(), ledgers = new Map();
    const H = Object.assign({tier: "paid", user: {id: "0b6f2a1c-1d2e-4f50-8a9b-0c1d2e3f4a5b", confirmed: true, anonymous: false, created: clock - 5 * 864e5, email: true}, age: 20, claude: 0}, over);
    H.deps = {user: async t => t === "good" ? H.user : null, plan: async () => H.tier, trialEnd: async () => "", age: async () => H.age,
      meter: id => { if (!meters.has(id)) meters.set(id, new P.Meter(mem(), () => clock)); return meters.get(id); },
      totals: d => { if (!totals.has(d)) totals.set(d, new P.Totals(mem())); return totals.get(d); },
      starter: id => { if (!ledgers.has(id)) ledgers.set(id, new P.Starter(mem(), () => clock)); return ledgers.get(id); }, setup: async () => false,
      claude: {create: async () => { H.claude++; return {content: [{type: "text", text: "{}"}], usage: {input_tokens: 1, output_tokens: 1}}; }, count: async () => 1},
      now: () => clock};
    H.meterOf = () => H.deps.meter(H.user.id);
    return H;
  }
  const DEV = {"X-Studyboard-Device": "device-abcdefghijklmnop"};
  const call = (H, body, o = {}) => P.handle(new Request("https://w.example" + (o.path || "/v1/apple"), {method: "POST", headers: Object.assign({Authorization: "Bearer good", "Content-Type": "application/json", "X-Studyboard-Platform": "iphone-ai"}, o.headers || {}), body: JSON.stringify(body)}), o.env || ENV, H.deps).then(async res => ({s: res.status, j: await res.json()}));

  let H = harness(), x = await call(H, {phase: "begin", task: "chat", inTok: 2000, outCap: 4000});
  ok(x.s === 200 && typeof x.j.hold === "string", "paid Pro: a hold");
  const held = (await H.meterOf().read()).spent;
  eq(held, P.appleCost(2000, 4000), "held at the worst Claude would have cost");
  x = await call(H, {phase: "end", task: "chat", hold: x.j.hold, ok: true, inTok: 2000, outTok: 600, engine: "cloud"});
  eq([x.s, x.j.ok], [200, true], "settled");
  eq((await H.meterOf().read()).spent, P.appleCost(2000, 600), "charged to the student's own allowance at what Claude would have cost");
  eq(H.claude, 0, "and Claude was never called (Studyboard paid nothing)");
  const day = new Date(clock).toISOString().slice(0, 10), t = await H.deps.totals(day).read();
  eq([t.jobs, t.cost, t.apple.jobs, t.apple.saved, t.apple.engines.cloud, t.apple.groups.paid.platforms["iphone-ai"].jobs], [0, 0, 1, P.appleCost(2000, 600), 1, 1], "the owner's figures: kept apart from Claude's jobs and cost, with what it saved");
  x = await call(H, {phase: "end", task: "chat", hold: "made-up-hold-1234", ok: true, inTok: 40000, outTok: 16000});
  eq((await H.meterOf().read()).spent, P.appleCost(2000, 600), "a made-up hold settles nothing");
  x = await call(H, {phase: "begin", task: "chat", inTok: 2000, outCap: 4000}); await call(H, {phase: "end", task: "chat", hold: x.j.hold, ok: false, inTok: 2000, outTok: 0});
  eq((await H.meterOf().read()).spent, P.appleCost(2000, 600), "Apple's answer not used: nothing charged (Claude's job is charged as usual)");
  x = await call(H, {phase: "begin", task: "chat", inTok: 1e9, outCap: 1e9}); const big = (await H.meterOf().read()).spent - P.appleCost(2000, 600);
  eq(big, P.appleCost(P.APPLE_MAX_IN, P.APPLE_MAX_OUT), "sizes past the most a job can be are held at that most");
  await call(H, {phase: "end", task: "chat", hold: x.j.hold, ok: false});
  // limits: refused exactly as /v1/ai would be
  H = harness(); { const m = H.meterOf(), lim = P.limits({}); const g = await m.reserve(lim.monthMicro, {...lim, dayMicro: lim.monthMicro}); await m.settle(g.id, lim.monthMicro); }
  x = await call(H, {phase: "begin", task: "chat", inTok: 2000, outCap: 4000}); eq([x.s, x.j.error], [402, "used_up"], "the week's allowance used: refused (the app sends it to /v1/ai, which says why)");
  H = harness({tier: "none"}); x = await call(H, {phase: "begin", task: "chat", inTok: 10, outCap: 10}); eq([x.s, x.j.error], [403, "not_pro"], "a free account: refused");
  H = harness(); x = await call(H, {phase: "begin", task: "", inTok: 10, outCap: 10}); eq(x.s, 400, "no task: refused");
  x = await call(H, {phase: "begin", task: "chat", inTok: 0, outCap: 10}); eq(x.s, 400, "no size: refused");
  x = await call(H, {phase: "other", task: "chat"}); eq(x.s, 400, "an unknown phase: refused");
  // Starter AI
  const SE = {...ENV, STARTER_AI: "1"};
  H = harness({tier: "none"});
  x = await call(H, {phase: "begin", task: "summary", inTok: 2000, outCap: 2000}, {env: SE, headers: Object.assign({"X-Studyboard-Tool": "capture"}, DEV)});
  ok(x.s === 200 && x.j.hold, "Starter AI: a Pro tool's job is held on the Starter ledger");
  await call(H, {phase: "end", task: "summary", hold: x.j.hold, ok: true, inTok: 2000, outTok: 500}, {env: SE, headers: Object.assign({"X-Studyboard-Tool": "capture"}, DEV)});
  const led = H.deps.starter("u:" + H.user.id), sl = P.starterLimits(P.starterConfig(SE), H.user.created);
  ok((await led.status(sl)).sharedUsed > 0, "and charged to it, so Starter AI lasts the same on every device");
  x = await call(H, {phase: "begin", task: "chat", inTok: 100, outCap: 100}, {env: SE, headers: Object.assign({"X-Studyboard-Tool": "capture"}, DEV)});
  eq([x.s, x.j.error], [403, "not_pro"], "a job Starter AI doesn't run isn't run on Apple's either");
  x = await call(H, {phase: "begin", task: "weekly", inTok: 100, outCap: 100}, {env: SE, headers: Object.assign({"X-Studyboard-Tool": "week"}, DEV)});
  ok(x.s === 403, "a free use (the week's plan) stays on the Worker");
  x = await call(H, {phase: "begin", task: "summary", inTok: 100, outCap: 100}, {env: SE, headers: {"X-Studyboard-Tool": "capture"}});
  eq(x.j.error, "not_pro", "Starter AI without the app's device id: none, as for /v1/ai");
  // the owner's summary
  H = harness(); x = await call(H, {phase: "begin", task: "cards", inTok: 5000, outCap: 3000}); await call(H, {phase: "end", task: "cards", hold: x.j.hold, ok: true, inTok: 5000, outTok: 2000, engine: "cloud"});
  const O = "o".repeat(30), u = await P.handle(new Request("https://w.example/v1/owner/usage?days=3", {headers: {Authorization: "Bearer " + O}}), {...ENV, OWNER_TOKEN: O}, H.deps).then(res => res.json());
  eq([u.total.apple.jobs, u.total.apple.tasks.cards.jobs, u.total.apple.groups.paid.platforms["iphone-ai"].jobs, u.total.jobs], [1, 1, 1, 0], "the owner's summary shows Apple's jobs and what they saved, apart from Claude's");
  ok(typeof u.total.apple.saved === "number" && u.total.apple.saved > 0, "in dollars");

  console.log(`ai-apple: ${n} checks passed`);
})().catch(e => { console.error(e); process.exit(1); });
