/* ===== module: 01-ai-apple.js: Studyboard AI on Apple's own models ===== */
/* Studyboard AI (paid Pro and Starter AI) on Apple's models, in the app where they're available: the iPhone and iPad app with Apple
   Intelligence (ios-wrapper/native/StudyboardOnDeviceAI.swift, DEVAI.kind "apple"), and any other app that answers the same calls.
   Apple's models cost Studyboard nothing, so a job they do well goes to them first, and Claude Haiku 5.5 (the Worker) answers the rest:
   - APPLE_TASKS: which jobs. Light ones run on the model on the device (free, and none of Apple's daily allowance); everyday ones
     (chat, summaries, cards, quizzes, plans) on Apple's cloud model (Private Cloud Compute). Marking, rubric checks, solving and
     teaching back, maths, long documents, pictures and anything on the web always stay on Claude: that's where Apple's models
     are most likely to fall short.
   - A job goes to Apple only if it fits whole (it's never cut down to fit: it goes to Claude instead), the student has Apple's
     allowance left today (when it's nearly used, only big jobs, where it saves the most), and the switch for the tier is on
     (app_flags apple_pro, apple_starter: off unless set to true).
   - Apple's answer is checked: an error, a refusal, or an answer with a required part missing or empty goes to Claude instead, with
     nothing said to the student (they just get Claude's answer).
   - It's charged to the student's own allowance at what Claude would have cost (the Worker's /v1/apple: begin holds it, end
     settles it), so everyone has the same amount of AI on every device; what Apple covers is Studyboard's saving. A job the
     Worker wouldn't run (a limit, a Starter AI rule) isn't run on Apple either: it goes to /v1/ai, which says why.
   - Under 18, or no birthday on record: the same safety rules the Worker adds go first (SBPOLICY.MINOR_SAFETY).
   - Free uses (a photo's notes, the week's plan, a lecture) stay on the Worker, which takes and gives them back itself. */
const APPLE_TASKS = {
  device: new Set(["quickadd", "classify", "tag", "rewrite", "triage", "annintel", "news", "school", "title", "describe", "ping", "remote"]),
  cloud: new Set(["chat", "assist", "summary", "explain", "topics", "cards", "cards-light", "quiz", "quiz-light", "capture", "linknotes",
    "plan", "examplan", "weekly", "groupplan", "breakdown", "estimate", "tune", "coach", "outline"])
};
// When Apple says today's allowance is nearly used: only jobs at least this big (tokens in) go to its cloud model
const APPLE_NEAR_MIN = 3000;
// The most an answer may be (tokens): the cloud model's, and the model on the device's
const APPLE_OUT = {cloud: 8000, device: 1800};
// A job Starter AI counts as a free use (the Worker's starterRunKind): never run on Apple's models
const appleRunKind = (tool, task) => task === "transcript" || task === "photo" || tool === "week" || (tool === "capture" && task === "photo");
// The switch for this tier (app_flags; off unless it's true)
const appleTierOn = cfg => { try { const F = window.SBFLAGS; return !!(F && typeof F.on === "function" && F.on(cfg.starter ? "apple_starter" : "apple_pro")); } catch (e) { return false; } };
// Apple's models are ready in this app (the plugin's second version: cancel and streaming)
const appleReady = () => { try { return typeof DEVAI !== "undefined" && DEVAI.kind === "apple" && DEVAI.status === "available" && (DEVAI.api || 1) >= 2 && !!devNative(); } catch (e) { return false; } };
// Whether Apple's models may answer Studyboard AI jobs in this app (said in the consent prompt, 01-ai.js aiConsentAsk)
const appleMayAnswer = () => { try { return typeof DEVAI !== "undefined" && DEVAI.kind === "apple" && DEVAI.status === "available"; } catch (e) { return false; } };
const appleAdult = () => { try { return !!window.__SB_ADULT || !!(typeof sbUser !== "undefined" && sbUser && aiAge.uid === sbUser.id && aiAge.age != null && aiAge.age >= 18); } catch (e) { return false; } };

/* Where this job would go: "cloud", "device" or "" (Claude). o: {cfg, task, tool, parts, schema, system, maxTokens, search, urlContext, auto} */
function appleRoute(o){
  const {cfg, task} = o;
  if (!cfg || cfg.provider !== "studyboard" || cfg.backup || !appleReady() || !appleTierOn(cfg)) return null;
  const light = APPLE_TASKS.device.has(task), every = APPLE_TASKS.cloud.has(task);
  if (!light && !every) return null;
  if (o.search || o.urlContext) return null;
  // pictures, PDFs and videos: Claude (it reads them itself; on Apple's they'd be read on the device first)
  if ((o.parts || []).some(p => !p || typeof p.text !== "string")) return null;
  if (cfg.starter && appleRunKind(cfg.starter, task)) return null;
  const sys = appleSystem(o.system), json = devOrdered(toJsonSchema(o.schema || {type: "OBJECT"}));
  const inTok = devTokens(sys) + (o.parts || []).reduce((n, p) => n + devTokens(p.text), 0) + Math.ceil(devTokens(JSON.stringify(json)) * 0.6) + 150;
  const want = Number(o.maxTokens) || 4000;
  // whole, or not at all: room for the request and the answer, with a tenth to spare (devTokens already counts high)
  const fits = (ctx, out) => ctx > 0 && inTok + out <= ctx * 0.9;
  const devOut = Math.min(want, APPLE_OUT.device), cloudOut = Math.min(want, APPLE_OUT.cloud);
  const onDevice = fits(DEVAI.ctx, devOut);
  const cl = DEVAI.cloud, cloudOk = !!cl && cl.quota !== "out" && fits(cl.ctx, cloudOut);
  const base = {sys, json, inTok, prompt: (o.parts || []).map(p => p.text).join("\n\n")};
  // light jobs: the model on the device; the cloud model only if it doesn't fit there
  if (light && onDevice) return Object.assign(base, {engine: "device", out: devOut});
  // automatic jobs never use Apple's daily allowance (it's the student's own, for what they ask for)
  if (o.auto) return null;
  if (light) return cloudOk ? Object.assign(base, {engine: "cloud", out: cloudOut}) : null;
  if (!cloudOk) return null;
  // nearly used for today: only the big jobs go to the cloud model; a short chat goes to the model on the device if it fits
  if (cl.quota === "near" && inTok < APPLE_NEAR_MIN) return task === "chat" && onDevice ? Object.assign(base, {engine: "device", out: devOut}) : null;
  return Object.assign(base, {engine: "cloud", out: cloudOut});
}
function appleSystem(system){
  const s = String(system || "") + (typeof DEV_TAIL === "string" ? DEV_TAIL : "");
  return appleAdult() ? s : SBPOLICY.MINOR_SAFETY + "\n\n" + s;
}

/* Is Apple's answer good enough to use? Every required part there, and none of them empty (an empty list, blank text). Otherwise
   Claude answers instead. */
function appleGood(data, schema){
  if (data == null || typeof data !== "object") return false;
  const ok = (v, s) => {
    if (v == null) return false;
    const t = String((s && s.type) || "").toLowerCase();
    if (t === "string") return typeof v === "string" && v.trim().length > 0;
    if (t === "array") return Array.isArray(v) && v.length > 0;
    if (t === "object") { if (typeof v !== "object" || Array.isArray(v)) return false; return (s.required || []).every(k => ok(v[k], (s.properties || {})[k])); }
    return true;
  };
  return ok(data, Object.assign({type: "object"}, schema || {}));
}

// The Worker's /v1/apple (begin, end): the same headers as a Claude job, so it checks and charges exactly as /v1/ai would
async function appleWorker(phase, body, starter, signal){
  const tok = await aiSessionToken(); if (!tok) return null;
  const att = window.SBATTEST ? await SBATTEST.header().catch(() => ({})) : {};
  const send = async human => {
    const res = await fetchT(`${AI_PRO}/v1/apple`, {method: "POST", headers: Object.assign({"Content-Type": "application/json", "X-Studyboard-Apple": phase}, aiProHeaders(tok), att,
      starter ? aiStarterHeaders(starter) : {}, human ? {"X-Studyboard-Human": human} : {}), body: JSON.stringify(Object.assign({phase}, body))}, 15000, phase === "end" ? undefined : signal);
    return {res, j: await res.json().catch(() => ({}))};
  };
  let r = await send("");
  // the free tiers: once a day the AI server asks for proof of a real person (as for /v1/ai)
  if (phase === "begin" && r.res.status === 403 && r.j.error === "human") { const h = await aiHumanToken(signal); if (!h) return null; r = await send(h); }
  return r;
}

/* Run a Studyboard AI job on Apple's models when appleRoute says so. Answers like proCall ({data, model, provider, truncated}), or
   null: then the job goes to Claude (/v1/ai) as before. Throws only when the student stopped it. */
let appleSeq = 0;
async function appleTry(o){
  let route; try { route = appleRoute(o); } catch (e) { route = null; }
  if (!route) return null;
  const {cfg, task, signal, onPartial, temperature} = o, starter = cfg.starter ? {tool: cfg.starter, item: o.item, itemDue: o.itemDue} : null;
  const stopped = () => !!(signal && signal.aborted);
  // the hold, before Apple runs: refused (a limit, a Starter AI rule) or no answer: Claude's path, which says why
  let b; try { b = await appleWorker("begin", {task, auto: !!o.auto, inTok: route.inTok, outCap: route.out}, starter, signal); } catch (e) { b = null; }
  if (stopped()) throw aiErr("cancelled", "Canceled.");
  if (!b || !b.res.ok || !b.j.hold) return null;
  const hold = b.j.hold;
  let data = null, outTok = 0, engine = route.engine;
  try { const r = await appleGenerate(route, {signal, onPartial, temperature}); data = r.data; engine = r.engine; outTok = devTokens(JSON.stringify(data || "")); }
  catch (e) { data = null; if (stopped()) { appleEnd(hold, false, route, 0, engine, starter, task); throw aiErr("cancelled", "Canceled."); } }
  const good = appleGood(data, toJsonSchema(o.schema || {type: "OBJECT"}));
  appleEnd(hold, good, route, outTok, engine, starter, task);
  if (!good) return null;
  return {data, model: "Studyboard AI Pro", provider: "studyboard", truncated: false, engine: engine === "cloud" ? "apple-cloud" : "apple-on-device"};
}
// The end: settles the hold at what Claude would have cost (or nothing, when Apple's answer wasn't used). Not waited for.
function appleEnd(hold, ok, route, outTok, engine, starter, task){
  appleWorker("end", {task, hold, ok, inTok: route.inTok, outTok, engine}, starter).then(r => { if (r && r.res.ok && ok) { try { aiProSet(r.j); scheduleRender(); } catch (e) {} } }).catch(() => {});
}

// One request to Apple's model, whole (never cut), on the engine chosen; the model on the device if the cloud allowance runs out mid-day
// and the job fits there. Throws on anything else, and the job goes to Claude.
async function appleGenerate(route, {signal, onPartial, temperature}){
  const N = devNative();
  let engine = route.engine;
  for (let tries = 0; tries < 2; tries++) {
    const id = "sba" + Date.now().toString(36) + "-" + (++appleSeq);
    let sub = null, onAbort = null, dog = null;
    try {
      if (onPartial && typeof N.addListener === "function") sub = await Promise.resolve(N.addListener("partial", ev => { if (ev && ev.id === id) { const a = devPartial(String(ev.json || ev.text || "")); if (a) onPartial(a); } })).catch(() => null);
      const ask = N.generate({id, system: route.sys, prompt: route.prompt, schema: route.json, temperature: temperature == null ? 0.3 : Math.min(0.7, temperature), maxTokens: engine === "cloud" ? APPLE_OUT.cloud : APPLE_OUT.device, images: [], engine, stream: !!sub});
      const stops = [new Promise((_, no) => { dog = setTimeout(() => no(aiErr("device-stall", "Apple's model stopped answering.")), DEV_MAX_MS); })];
      if (signal) stops.push(new Promise((_, no) => { onAbort = () => no(aiErr("aborted", "Stopped.")); signal.addEventListener("abort", onAbort, {once: true}); }));
      let r;
      try { r = await Promise.race([ask].concat(stops)); }
      catch (e) { if (typeof N.cancel === "function") { try { Promise.resolve(N.cancel({id})).catch(() => {}); } catch (x) {} } throw e; }
      if (r && r.quota && DEVAI.cloud) DEVAI.cloud.quota = r.quota === "near" || r.quota === "out" ? r.quota : "ok";
      return {data: aiParseJson(r && (r.json || r.text)), engine: r && r.engine === "cloud" ? "cloud" : engine};
    } catch (e) {
      const code = String((e && (e.code || e.message)) || "");
      if (engine === "cloud" && /quota|limit/i.test(code)) {
        if (DEVAI.cloud) DEVAI.cloud.quota = "out";
        // (the hold was for this job's size: the model on the device only if the whole job fits there)
        if (route.inTok + Math.min(route.out, APPLE_OUT.device) <= (DEVAI.ctx || 0) * 0.9 && !(signal && signal.aborted)) { engine = "device"; continue; }
      }
      throw e;
    } finally {
      clearTimeout(dog); if (onAbort && signal) signal.removeEventListener("abort", onAbort);
      if (sub && typeof sub.remove === "function") { try { sub.remove(); } catch (e) {} }
    }
  }
  throw aiErr("device-failed", "Apple's model couldn't answer.");
}
