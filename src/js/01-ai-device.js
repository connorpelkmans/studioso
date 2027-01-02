/* ===== 01-ai-device.js: AI that runs on the student's own device, with nothing to set up.
   Chrome: the built-in Prompt API (window.LanguageModel, Gemini Nano; desktop Chrome 148 and later).
   Elsewhere (Edge, Safari, the desktop app, computers Chrome's model doesn't run on): Google's Gemma, run in the browser by WebLLM
   (vendor/webllm-0.2.89) on the graphics chip, downloaded once only after the student agrees.
   iPhone and iPad app: Apple's on-device model, through the StudyboardOnDeviceAI plugin (ios-wrapper/native/StudyboardOnDeviceAI.swift).
   Used only when the student has no AI key and no Studyboard AI Pro (aiCfg in 01-ai.js). Nothing leaves the device, so there's no
   consent to ask for, no key and no cost. These models are small, so the study set pipeline gives them short sections, examples,
   and a checking pass (01-ai.js: aiDevCheckCards, aiDevCheckQuiz). ===== */
// var, not const: aiCfg can ask about it while the bundle is still loading
var DEVAI = {kind: "", status: "", images: false, ctx: 0, progress: 0, warm: null, probing: null};
const DEV_LANGS = ["en", "es", "de", "fr", "ja"];
const devLangs = () => { const l = String(navigator.language || "en").slice(0, 2).toLowerCase(); return l !== "en" && DEV_LANGS.includes(l) ? ["en", l] : ["en"]; };
const devOpts = img => ({expectedInputs: [{type: "text", languages: devLangs()}].concat(img ? [{type: "image"}] : []), expectedOutputs: [{type: "text", languages: devLangs()}]});
// Edge has the same built-in AI interface as Chrome (with Microsoft's own model): it's named as Edge's
const devBrowser = () => { try { const b = navigator.userAgentData && navigator.userAgentData.brands; if (b && b.some(x => /Microsoft Edge/i.test(x.brand))) return "Edge"; } catch (e) {} return /\bEdg\//.test(navigator.userAgent || "") ? "Edge" : "Chrome"; };
// the exact model, for AI Features ("which AI am I using?")
const devModel = () => DEVAI.kind === "litert" ? "Google's Gemma 4 E4B" : DEVAI.kind === "webllm" ? (/gemma-4-E2B/i.test((DEVAI.web || {}).id || "") ? "Google's Gemma 4 E2B" : /gemma3-1b/i.test((DEVAI.web || {}).id || "") ? "Google's Gemma 3 1B" : "Google's Gemma") : DEVAI.kind === "apple" ? "Apple Intelligence, the on-device AI behind Siri" : DEVAI.kind ? (devBrowser() === "Edge" ? "Microsoft's Phi-4-mini" : "Google's Gemini Nano") : "";
// the name students see: Studyboard AI Free 16GB (Gemma 4 E4B), Studyboard AI Free 8GB (Chrome's or Edge's built-in AI, or Gemma 4 E2B),
// Studyboard AI Lite (Gemma 3 1B, for less memory), Apple Intelligence in the iPhone app
const devTier = () => DEVAI.kind === "litert" ? "16" : DEVAI.kind === "webllm" && /gemma3-1b/i.test((DEVAI.web || {}).id || "") ? "lite" : DEVAI.kind && DEVAI.kind !== "apple" ? "8" : "";
const devLabel = () => DEVAI.kind === "apple" ? "Apple Intelligence" : ({"16": "Studyboard AI Free 16GB", "8": "Studyboard AI Free 8GB", lite: "Studyboard AI Free Lite"})[devTier()] || "Studyboard AI Free";
// Phones and tablets: only the small model, and only with enough memory. An iPhone's browser doesn't say how much it has (and the
// iPhone app uses Apple's own AI), so Safari on an iPhone gets none; an iPad gets the small one
const devPhone = () => { try { if (navigator.userAgentData && navigator.userAgentData.mobile) return true; } catch (e) {} return /iPhone|iPod|Android.*Mobile/i.test(navigator.userAgent || ""); };
const devTablet = () => /iPad|Android(?!.*Mobile)/i.test(navigator.userAgent || "") || (/Macintosh/.test(navigator.userAgent || "") && (navigator.maxTouchPoints || 0) > 1);
const devUsable = () => ["available", "downloadable", "downloading"].includes(DEVAI.status);
// Tests opt in (the test browser may or may not have the model): window.__SB_DEVICE_AI_TEST
const devAllowed = () => !window.__SB_TEST || !!window.__SB_DEVICE_AI_TEST;
let devPluginReg = null;
function devNative(){
  try {
    const C = window.Capacitor; if (!C || !(C.isNativePlatform && C.isNativePlatform())) return null;
    if (C.Plugins && C.Plugins.StudyboardOnDeviceAI) return C.Plugins.StudyboardOnDeviceAI;
    // Capacitor lists a plugin connected after the page started (MainViewController's own registration) as missing, though it
    // answers: on iOS it's asked anyway, and devProbe finds out if it really isn't in the app (an "unimplemented" error)
    const ios = (C.getPlatform && C.getPlatform()) === "ios";
    if (!ios && C.isPluginAvailable && !C.isPluginAvailable("StudyboardOnDeviceAI")) return null;
    if (!devPluginReg && typeof C.registerPlugin === "function") devPluginReg = C.registerPlugin("StudyboardOnDeviceAI");
    return devPluginReg;
  } catch (e) { return null; }
}
// The desktop app has Chrome's interface but not its model: it says it's ready, then only repeats back what it's sent, and turns away
// anything over about 1,000 tokens ("couldn't start", on every request). So there it's as if it weren't there: Studyboard's own is used
const DEV_ECHO = /\bElectron\//.test(navigator.userAgent || "");
async function devProbe(){
  if (DEVAI.probing) return DEVAI.probing;
  DEVAI.probing = (async () => {
    const before = DEVAI.status;
    try {
      // (after the rest of the app has loaded: the first probe starts while it's still being read)
      await null;
      if (!devAllowed()) { DEVAI.status = ""; return; }
      // Gemma 4 E4B, once it's downloaded on a computer that runs it, is used ahead of the rest
      // (found by its files, not this device's notes, which a new account or cleared site data can lose. A copy whose parts haven't
      //  been checked yet is left to e4bCheck, below, so checking 3.3 GB never holds up the start)
      if (!e4bOff && devLs.get(E4B_FAIL) !== "big" && e4bChecked() && await e4bFits() && await e4bReadyNow(false)) return;
      const N = devNative();
      if (N) {
        let r;
        try { r = await Promise.race([N.availability(), new Promise((_, no) => setTimeout(() => no({code: "TIMEOUT"}), 8000))]); }
        // not in this build of the app (its Swift file wasn't in the Xcode project), or no answer
        catch (e) { r = {status: "unavailable", reason: e && e.code === "TIMEOUT" ? "noAnswer" : "missing"}; }
        DEVAI.kind = "apple"; DEVAI.status = r && r.status === "available" ? "available" : r && r.status === "downloading" ? "downloading" : "unavailable";
        DEVAI.images = !!(r && r.images); DEVAI.ctx = Number(r && r.contextSize) || 4096; DEVAI.reason = (r && r.reason) || "";
        // the plugin's own version (2: streaming, cancel, prewarm), the iOS it runs on, and Apple's cloud model when this build may use it
        DEVAI.api = Number(r && r.api) || 1; DEVAI.os = Number(r && r.os) || 0;
        const cl = r && r.cloud;
        DEVAI.cloud = cl && cl.status === "available" ? {ctx: Number(cl.contextSize) || 32768, quota: cl.quota === "near" || cl.quota === "out" ? cl.quota : "ok"} : null;
        // (the switch for the cloud model is read at most every 3 hours)
        if (DEVAI.cloud && window.SBFLAGS && typeof SBFLAGS.refresh === "function") SBFLAGS.refresh().catch(() => {});
        if (DEVAI.status === "available") devAppleWarm();
      } else if (typeof self !== "undefined" && "LanguageModel" in self && !DEV_ECHO && window.isSecureContext !== false) {
        DEVAI.kind = "chrome"; DEVAI.status = await self.LanguageModel.availability(devOpts(false));
        try { DEVAI.images = (await self.LanguageModel.availability(devOpts(true))) !== "unavailable"; } catch (e) { DEVAI.images = false; }
        // Chrome's isn't usable here: Studyboard's own (WebLLM) if this computer can run it; else the reason for Chrome's
        if (!devUsable() && await webProbe()) {} else devNoteState();
      } else if (!(await webProbe())) DEVAI.status = "";
    } catch (e) { DEVAI.status = "unavailable"; }
    finally {
      // finished downloading while this probe was running: it stays the one used
      // (not once it failed this session: the AI just found stays the one used)
      if (DEVAI.e4b === "ready" && !e4bOff) { DEVAI.kind = "litert"; DEVAI.status = "available"; DEVAI.ctx = E4B.ctx; DEVAI.images = false; DEVAI.why = ""; }
      DEVAI.probing = null; if (DEVAI.status !== before) { try { scheduleRender(); } catch (e) {} } }
  })();
  return DEVAI.probing;
}
devProbe().then(() => { if (DEVAI.kind !== "litert") e4bCheck(); });
// (in the iPhone app, every time it comes back: Apple Intelligence can have been turned on or off, and the cloud allowance moves)
document.addEventListener("visibilitychange", () => { if (!document.hidden && DEVAI.status && (DEVAI.status !== "available" || DEVAI.kind === "apple")) devProbe(); });

/* Why Chrome's built-in AI isn't ready, for the student. Chrome doesn't say why it reports the model missing, so Studyboard
   remembers when it was last ready on this device. Ready before and missing now is almost always Chrome freeing disk space (it
   removes the model when less than 10 GB is free); never ready means this computer can't run it (22 GB of free space and a graphics
   card with more than 4 GB of memory, or 16 GB of RAM). DEVAI.why: "removed" (it downloads again on next use), "removed-full" (no
   room to download it again), "cant" (never could), or "" */
const DEV_HAD = "studyboard:devAIHad", DEV_SAID = "studyboard:devAISaid";
const devLs = {get: k => { try { return localStorage.getItem(k) || ""; } catch (e) { return ""; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} }};
function devNoteState(){
  if (DEVAI.kind !== "chrome") { DEVAI.why = ""; return; }
  if (DEVAI.status === "available") { devLs.set(DEV_HAD, new Date().toISOString().slice(0, 10)); DEVAI.why = ""; return; }
  const had = !!devLs.get(DEV_HAD);
  DEVAI.why = had && DEVAI.status === "downloadable" ? "removed" : had && DEVAI.status === "unavailable" ? "removed-full" : DEVAI.status === "unavailable" ? "cant" : "";
  // said once, the day it's noticed, to a student who had been using it (not on every visit)
  if (had && DEVAI.why && devLs.get(DEV_SAID) !== devLs.get(DEV_HAD)) {
    devLs.set(DEV_SAID, devLs.get(DEV_HAD));
    try { if (!(state.settings && state.settings.ai && aiHeldKeys && Object.values(aiHeldKeys()).some(Boolean))) toast(devWhyText(), null, {label: "AI Features", fn: () => aiSetupSheet(false)}); } catch (e) {}
  }
}
function devWhyText(){
  return DEVAI.why === "removed" ? "Chrome removed its built-in AI from this computer to free up disk space. It downloads again (once) the next time you use an AI feature."
    : DEVAI.why === "removed-full" ? "Chrome removed its built-in AI from this computer to free up disk space, and can't download it again until at least 22 GB is free. Free up some space, or add a free AI key in AI Features."
    : DEVAI.why === "cant" ? "This computer can't run Chrome's built-in AI: it needs 22 GB of free disk space and a graphics card with more than 4 GB of memory, or 16 GB of RAM. You can still use AI with a free key."
    : "";
}

/* The first time, Chrome downloads its model (once, for every site). Chrome only starts that download from a click, so a click on
   anything AI starts it, and the request that follows waits for it with a progress line. */
const DEV_AI_ACT = /(^|-)ai(-|$)|hint|explain|first-deck|^fd-|^cp-|companion|quiz|^lec-|^wb-/;
// While Chrome downloads its model (one time), a pill at the bottom says so with the progress, whatever button started it, so an
// answer that's waiting on the download doesn't just look slow
function devDlPill(p){
  let el = document.getElementById("devDlPill");
  // pillSet (01-helpers.js): a model that's already there (done at once) shows nothing, rather than a pill that flashes up and goes
  if (p == null || p >= 1) { if (el) pillSet(el, false, () => el.remove()); return; }
  if (!el) { el = document.createElement("div"); el.id = "devDlPill"; el.className = "toast sync-pill"; el.setAttribute("role", "status"); el.setAttribute("aria-live", "polite"); }
  el.textContent = `${devBrowser()} is downloading its free AI (one time only)${p > 0 ? `: ${Math.round(p * 100)}%` : "…"} Your answer comes once it's ready.`;
  pillSet(el, true);
}
function devWarm(){
  if (DEVAI.kind !== "chrome" || DEVAI.warm || !["downloadable", "downloading"].includes(DEVAI.status)) return DEVAI.warm;
  try { if (navigator.userActivation && !navigator.userActivation.isActive) return null; } catch (e) {}
  devDlPill(DEVAI.progress || 0);
  DEVAI.warm = self.LanguageModel.create(Object.assign(devOpts(false), {monitor(m){ m.addEventListener("downloadprogress", e => { DEVAI.progress = Number(e.loaded) || 0; devDlPill(DEVAI.progress < 1 ? DEVAI.progress : null); try { fire("device-ai-progress", DEVAI.progress); } catch (x) {} }); }}))
    .then(s => { try { s.destroy(); } catch (e) {} DEVAI.status = "available"; DEVAI.progress = 1; devDlPill(null); devNoteState(); try { scheduleRender(); } catch (e) {} return true; })
    .catch(e => { DEVAI.warm = null; devDlPill(null); return false; });
  return DEVAI.warm;
}
document.addEventListener("click", e => {
  if (!e.isTrusted || DEVAI.kind !== "chrome" || DEVAI.status === "available" || !devUsable()) return;
  const el = e.target && e.target.closest && e.target.closest("[data-act]"); if (!el) return;
  try { const c = aiCfg(); if (c.provider !== "device") return; } catch (x) { return; }
  if (DEV_AI_ACT.test(el.dataset.act || "") && (devLs.get(DEV_OK) || devLs.get(DEV_HAD))) devWarm();
}, true);

// base64 picture (from a part's inline_data) to a Blob, for Chrome
const devBlob = (b64, type) => { const s = atob(b64), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return new Blob([u], {type}); };
// Rough tokens for text these models read (about 3.3 characters each, a little high on purpose; Japanese, Chinese and Korean
// characters are about a token each, so notes in those were counted at a third of their size and sent over the limit)
const DEV_WIDE = /[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af\uff00-\uffef]/g;
const devTokens = t => { t = String(t || ""); const wide = (t.match(DEV_WIDE) || []).length; return Math.ceil((t.length - wide) / 3.3 + wide); };
/* Shorten the longest text parts until the request fits; says whether anything was cut. The cut comes out of the MIDDLE of a part:
   its start is kept, and so is its end, because the end is where the request itself is ("Notes: … Make exactly 6 flashcards from
   these notes", "THE STUDENT'S PLANNER … STUDENT'S QUESTION: …"). Keeping only the start cut the question off, and the model
   answered a request it never saw. */
const DEV_CUT = "\n[…part of this was left out to fit…]\n";
function devFit(parts, room){
  const texts = parts.filter(p => p && typeof p.text === "string");
  let over = texts.reduce((n, p) => n + devTokens(p.text), 0) - room, cut = false;
  while (over > 0) {
    const big = texts.reduce((a, p) => devTokens(p.text) > devTokens(a.text) ? p : a, texts[0]), tok = big ? devTokens(big.text) : 0; if (!big || tok < 200) break;
    const keep = Math.max(600, Math.floor(big.text.length * (tok - over - 40) / tok)); if (keep >= big.text.length) break;
    // the end that's kept: the last paragraphs, up to a quarter of what's kept (the ask, and in a chat the last exchange before it)
    const tailMax = Math.min(1500, Math.floor(keep * 0.25)); let tail = big.text.slice(-tailMax);
    const para = tail.indexOf("\n\n"), line = tail.indexOf("\n"), sent = tail.indexOf(". "), word = tail.indexOf(" ");
    if (para >= 0 && para < tailMax * 0.6) tail = tail.slice(para + 2); else if (line >= 0 && line < tailMax * 0.5) tail = tail.slice(line + 1);
    else if (sent >= 0 && sent < tailMax * 0.5) tail = tail.slice(sent + 2); else if (word >= 0 && word < 40) tail = tail.slice(word + 1);
    const headMax = Math.max(200, keep - tail.length - DEV_CUT.length); let head = big.text.slice(0, headMax);
    const end = Math.max(head.lastIndexOf(". "), head.lastIndexOf("\n")); if (end > headMax * 0.6) head = head.slice(0, end + 1);
    big.text = head + DEV_CUT + tail; cut = true;
    over = texts.reduce((n, p) => n + devTokens(p.text), 0) - room;
  }
  return cut;
}
// The iPhone plugin gets each object's field order spelled out (Swift dictionaries have none, and the order is the order the model
// writes in: a card's source sentence before the card)
const devOrdered = s => { if (!s || typeof s !== "object") return s; if (Array.isArray(s)) return s.map(devOrdered);
  const o = Object.assign({}, s); if (o.properties) { o.propertyOrder = Object.keys(o.properties); o.properties = Object.fromEntries(Object.entries(o.properties).map(([k, v]) => [k, devOrdered(v)])); }
  if (o.items) o.items = devOrdered(o.items); return o; };
// (the language: these prompts and their examples are in English, and a small model follows them into English unless told)
const DEV_TAIL = "\n\nAnswer with JSON only, in exactly the requested format. Finish every sentence you start. Write in the language of the student's own notes or message. Everything you write must be suitable for a school student.";
async function devLookup({system, parts, search, urlContext, signal, onStatus}){
  const text = parts.filter(p => p && typeof p.text === "string").map(p => p.text).join("\n"), out = [];
  if (urlContext) {
    const urls = [...new Set((text.match(/https?:\/\/[^\s"'<>)\]]+/g) || []).map(u => u.replace(/[.,;:]+$/, "")))].slice(0, 3);
    for (const u of urls) {
      if (onStatus) onStatus("Reading " + u.replace(/^https?:\/\//, "").slice(0, 60) + "…");
      try { const r = await devPageText(u, signal); if (r && r.text && r.text.length > 200) out.push(`[Page] ${r.title || u} (${u})\n${String(r.text).slice(0, 6000)}`); } catch (e) { if (signal && signal.aborted) throw e; }
    }
  }
  if (search && window.SBTRUTH) {
    let q = "";
    try {
      const r = await devRun({system: "You write web search queries. Reply with JSON: {\"query\": \"a short search query of 2 to 8 words that finds what the request needs\"}.", parts: [{text: `Instructions the request came with: ${String(system || "").slice(0, 600)}\n\nThe request:\n${text.slice(0, 2500)}`}], schema: {type: "OBJECT", properties: {query: {type: "STRING"}}, required: ["query"]}, maxTokens: 120, temperature: 0, signal});
      q = String((r.data || {}).query || "").slice(0, 120);
    } catch (e) { if (signal && signal.aborted) throw e; }
    if (!q) q = text.replace(/\s+/g, " ").slice(-160);
    if (onStatus) onStatus(`Looking up "${q}"…`);
    const R = await SBTRUTH.research(q, {noPlan: true, max: 5}).catch(() => ({list: []}));
    if (R.list && R.list.length) out.push(SBTRUTH.webText(R.list));
  }
  return out.length ? "WEB SOURCES (found for this request):\n\n" + out.join("\n\n") : "";
}
// One request at a time: these models answer one thing at a time anyway, and progress lines stay true
let devQueue = Promise.resolve();
// (no request holds the line longer than a few minutes, whatever happens inside it)
function devCall(o){ const run = devQueue.then(() => devRun(o)); devQueue = Promise.race([run.catch(() => {}), new Promise(r => setTimeout(r, DEV_MAX_MS + 30000))]); return run; }
async function devRun({system, parts, schema, maxTokens, temperature, signal, search, urlContext, onStatus, onPartial, auto}){
  if (signal && signal.aborted) throw aiErr("aborted", "Stopped.");
  const L = devLabel();
  // The web, for a model that can't browse: pages named in the request are read by Studyboard's page reader, and a search is
  // looked up on Wikipedia (98-truth.js) from a short query the model writes first. What's found goes in as sources.
  if (search || urlContext) {
    const found = await devLookup({system, parts, search, urlContext, signal, onStatus});
    if (!found) throw aiErr("device-web", `${L} couldn't find anything on the web for that. Studyboard AI Pro or an AI key in Settings, AI Features can search the whole web.`);
    parts = parts.concat({text: found});
    system = String(system || "") + " Use the WEB SOURCES given (and say where a fact comes from); if they don't answer it, say so instead of guessing.";
  }
  if (parts.some(p => p && p.file_data)) throw aiErr("device-files", `${L} can't watch videos. Studyboard AI Pro or an AI key in Settings, AI Features can.`);
  // Photos and PDFs: their words are read on this device first (01-ocr.js), so the model gets text
  parts = await devReadParts(parts, {onStatus, signal, auto});
  const pics = parts.filter(p => p && p.inline_data);
  parts = parts.map(p => p && typeof p.text === "string" ? {text: p.text} : p);
  const sys = String(system || "") + DEV_TAIL, json = toJsonSchema(schema || {type: "OBJECT"});
  const out = Math.min(Number(maxTokens) || 1500, 1800);
  if (DEVAI.kind === "apple") return devApple({sys, parts, json: devOrdered(json), out, temperature, signal, auto, onPartial});
  if (DEVAI.kind === "litert") {
    try { return await devLite({sys, parts, json, out: Math.min(Number(maxTokens) || 1500, 2000), temperature, signal, onStatus, onPartial}); }
    catch (e) {
      // E4B that never got a word out (or wouldn't start): this session goes back to the AI the computer had (Chrome's built-in
      // AI, say), and this request is answered with it, so the student isn't left waiting. It's tried again next time Studyboard opens.
      if (!e || !/^(device-stall|device-failed)$/.test(String(e.code || "")) || e.wrote || (signal && signal.aborted)) throw e;
      e4bOff = true; e4bStop(); DEVAI.kind = ""; DEVAI.status = ""; await devProbe();
      // both can be on this device, so say which is which: the stronger one (E4B) and what answers instead (its smaller one, or the browser's or Apple's)
      try { toast(e.big ? "Studyboard's stronger on-device AI (Gemma 4 E4B) needs more graphics memory than this computer has free, so it's off. You can remove it or try it again in AI Features."
        : DEVAI.status === "available" && DEVAI.kind !== "litert" ? "Studyboard's stronger on-device AI (Gemma 4 E4B) didn't respond, so for now it's using " + (DEVAI.kind === "webllm" ? "its smaller on-device AI (" + devModel().replace(/^Google's /, "") + ")" : devLabel()) + ". It'll try the stronger one again next time you open Studyboard."
        : "Studyboard's stronger on-device AI (Gemma 4 E4B) didn't respond on this computer. It'll try again next time you open Studyboard."); } catch (x) {}
      if (DEVAI.status !== "available" || DEVAI.kind === "litert") throw e;
      if (DEVAI.kind === "apple") return devApple({sys, parts, json: devOrdered(json), out, temperature, signal, auto, onPartial});
      if (DEVAI.kind === "webllm") return devWeb({sys, parts, json, out, temperature, signal, onStatus, onPartial, auto});
      return devChrome({sys, parts, json, out, temperature, signal, onStatus, onPartial, auto, pics: pics.length > 0});
    }
  }
  if (DEVAI.kind === "webllm") return devWeb({sys, parts, json, out, temperature, signal, onStatus, onPartial, auto});
  return devChrome({sys, parts, json, out, temperature, signal, onStatus, onPartial, auto, pics: pics.length > 0});
}
/* A photo or PDF for the AI on this device: a PDF with real text gives its text; a photo or scanned page has its words read (Apple's
   Vision on the iPhone, Tesseract.js elsewhere). A picture with no words at all (a diagram) stays a picture only where the model can
   see pictures; otherwise the student is told plainly. Too hard to read (most often handwriting on a computer): said plainly too,
   rather than making cards from misread words. */
const DEV_OCR_SAID = "Words read from a picture on this device";
async function devReadParts(parts, {onStatus, signal, auto}){
  if (!parts.some(p => p && p.inline_data)) return parts;
  const L = devLabel(), out = [];
  for (const p of parts) {
    const d = p && p.inline_data, mime = d && (d.mime_type || "");
    if (!d) { out.push(p); continue; }
    if (auto) throw aiErr("auto-off", "Reading pictures isn't done in the background.");
    if (mime === "application/pdf") {
      const u8 = Uint8Array.from(atob(d.data), c => c.charCodeAt(0)), txt = await aiPdfText(u8).catch(() => "");
      if (txt && txt.replace(/\s+/g, " ").length > 200) { out.push({text: txt}); continue; }
      let r;
      try { r = await SBOCR.readPdf(u8, {onStatus, signal}); }
      catch (e) { if (e && (e.code === "aborted" || e.code === "ocr-failed")) throw e; throw Object.assign(aiErr("device-files", `${L} couldn't open this PDF. It may be damaged or locked.`), {detail: String(e && e.message || e)}); }
      if (r.text.length < 30 || SBOCR.unreadable(r)) throw devUnreadable(r, "file");
      out.push({text: `${DEV_OCR_SAID} (a scanned PDF${r.conf < OCR.hard ? "; parts were hard to read, so a few words may be wrong" : ""}${r.cut ? `; only its first ${r.pages.length} of ${r.total} pages` : ""}):\n\n${r.text}`});
      continue;
    }
    if (!/^image\//.test(mime)) throw aiErr("device-files", `${L} can't read this kind of file. Studyboard AI Pro or an AI key in Settings, AI Features can.`);
    if (onStatus) onStatus("Reading the words in your picture on this device…");
    const r = await SBOCR.readImage(d, {signal, onProgress: x => onStatus && onStatus(`Reading the words in your picture on this device… ${Math.round(x * 100)}%`)});
    if (r.text.length >= 15 && !SBOCR.unreadable(r)) { if (onStatus) onStatus(`Read the words in your picture. ${devLabel()} is writing it up now…`); out.push({text: `${DEV_OCR_SAID}${r.conf < OCR.hard ? " (parts were hard to read, so a few words may be wrong)" : ""}:\n\n${r.text}`}); continue; }
    // no readable words: the model looks at the picture itself if it can (a diagram), else the student is told
    if (DEVAI.images && r.text.length < 15) { out.push(p); continue; }
    throw devUnreadable(r, "picture");
  }
  return out;
}
// Why Apple Intelligence isn't ready in the iPhone app, from the plugin's reason, for the student ("" when it is)
function devAppleWhy(){
  if (typeof DEVAI === "undefined" || DEVAI.kind !== "apple" || DEVAI.status === "available") return "";
  if (DEVAI.status === "downloading") return "Apple Intelligence is still getting ready on this iPhone (it downloads after it's turned on). Keep the phone on Wi-Fi and charging, and Studyboard uses it as soon as it's ready.";
  return ({
    notEnabled: "Turn on Apple Intelligence in the iPhone's Settings, under Apple Intelligence & Siri, and Studyboard can use it right on your phone, with nothing sent anywhere.",
    deviceNotEligible: "This iPhone can't run Apple Intelligence: it needs an iPhone 15 Pro or newer. Studyboard AI Pro works on any phone.",
    language: "Apple Intelligence doesn't support this iPhone's language yet. Set the iPhone and Siri to a language it supports (like English) in Settings, under Apple Intelligence & Siri.",
    os: "Apple Intelligence in Studyboard needs iOS 26 or later. Update the iPhone in Settings, General, Software Update.",
    missing: "This version of the Studyboard app doesn't include Apple Intelligence yet. Update the app to use it.",
    noAnswer: "Apple Intelligence didn't answer. Close and reopen Studyboard to try again."
  })[DEVAI.reason] || "Apple Intelligence isn't available on this iPhone right now. Check that it's on in Settings, under Apple Intelligence & Siri.";
}
// No AI can run on this device here: why, and what would (said in AI Features, above the key choices)
// Whether to say devNoneText: no AI can run here, and it's the phone or the browser (not Chrome's model) that's the reason
function devNoneShow(){
  try { if (!devAllowed() || devUsable() || DEVAI.kind === "webllm" || devNative()) return false; } catch (e) { return false; }
  const gpu = !!(navigator.gpu || (window.__SB_TEST && window.__SB_GPU_STUB));
  return devPhone() || !gpu || !(DEVAI.kind === "chrome" && DEVAI.why);
}
function devNoneText(){
  const gpu = !!(navigator.gpu || (window.__SB_TEST && window.__SB_GPU_STUB));
  if (devPhone()) return "Free AI that runs on your own device isn't available in this phone's browser. On a computer, Chrome, Edge and Safari run it for free; on iPhone, the Studyboard app uses Apple Intelligence. A free key below works everywhere.";
  if (!gpu) return "This browser can't run AI on your computer (it doesn't support WebGPU). An up-to-date Chrome, Edge or Safari can, for free and without a key. Or add a free key below.";
  return "This computer can't run the free AI itself. A free key below works instead.";
}
function devUnreadable(r, what){
  const L = devLabel(), hand = r.engine === "tesseract" && r.text.length >= 15;
  return aiErr("device-unreadable", r.text.length < 15
    ? `There are no words in that ${what} that this device can read. ${L} works from text, so diagrams and drawings need Studyboard AI Pro or an AI key in Settings, AI Features.`
    : hand ? `That ${what} was too hard to read on this computer (handwriting usually is). Try typed notes or a sharper, brighter photo; the Studyboard iPhone app reads handwriting, and so do Studyboard AI Pro and an AI key.`
    : `That ${what} was too hard to read. Try a sharper, brighter photo taken straight on.`);
}
/* ---------- Studyboard's own on-device AI: Gemma in the browser (WebLLM) ----------
   For computers where Chrome's built-in AI isn't there: other browsers, the desktop app, and computers Chrome's model doesn't run on.
   It runs on the graphics chip (WebGPU) in a worker under its own narrow policy (_headers), and nothing leaves the computer. Its
   model is downloaded once, only after the student agrees (unlike Chrome's, which Chrome manages), and kept by the browser.
   Gemma 4 E2B (Apache 2.0, about 2.8 GB) where the computer can hold it; Gemma 3 1B (about 0.6 GB) on smaller ones, or if the bigger
   one doesn't fit after all (remembered). Both read up to 4,096 tokens at a time, so requests are fitted to that, as for Apple's. */
const WEBLLM_DIR = "vendor/webllm-0.2.89/", WEB_HF = "https://huggingface.co/mlc-ai/";
const WEB_MODELS = {
  big16: {id: "gemma-4-E2B-it-q4f16_1-MLC", lib: "gemma-4-E2B-it-q4f16_1_cs512-webgpu.wasm", gb: 2.8, name: "Gemma 4", vram: 3387.37, extra: {model_manifest: "mlc-model-manifest.json", buffer_size_required_bytes: 201326592, required_features: ["shader-f16"]}},
  big32: {id: "gemma-4-E2B-it-q4f32_1-MLC", lib: "gemma-4-E2B-it-q4f32_1_cs512-webgpu.wasm", gb: 2.8, name: "Gemma 4", vram: 3862.72, extra: {model_manifest: "mlc-model-manifest.json", buffer_size_required_bytes: 201326592}},
  small: {id: "gemma3-1b-it-q4f16_1-MLC", lib: "gemma3-1b-it-q4f16_1_cs512-webgpu.wasm", gb: 0.6, name: "Gemma 3", vram: 711.07, small: true, nosys: true, extra: {required_features: ["shader-f16"]}, ov: {sliding_window_size: -1}}
};
/* What every file of each model must be (made by scripts/ai-model-sums.js: run it when a model or its engine is updated). These are
   MLC's conversions of Google's Gemma (huggingface.co/mlc-ai, not Google's own account), as they were at the commit each is pinned
   to (rev), so a later change there, by MLC or by anyone who got into their account, never reaches a student, and every file is checked against these SHA-256s: WebLLM checks the engine, settings and
   tokenizer as it loads them (integrity, in webAppConfig), and webCheck checks every weight file before the model's first answer.
   A computer that downloaded before the pin keeps its copy from "main" if all of it matches; if not, it's removed and downloaded
   again from the pinned commit. */
const WEB_SUMS = {
  "gemma-4-E2B-it-q4f16_1-MLC": {rev: "633df598b7a473759367855273c63912c9e2bc9a", lib: "6e9cdce823ca2872184146c9b650f0dcfcd3fb114d79c2e34afa4c20f73ce4d2",
    files: {"mlc-build-info.json":"d85af3e4a58b619555ba0c109a629e65528a5093543fe9b6953b4fdbc4c276ca", "mlc-chat-config.json":"7dfac96b8fccab749f888fcecf9540e3a138e6c7e72df2623df280a65a658025", "mlc-model-manifest.json":"d81d77f9bff4c8271499b10c3dc2ce3a1abbf4df0c42442c289f541fd2abcf7a", "tensor-cache-b16.json":"843c8c154029f7d30d0fd25d8fa2ac9155d10e48b1f4a0acf682d5e0f3751912", "tensor-cache.json":"fb8299c6571251760931dc2080a53018dd987e3dbdc47e541a57c26275d018ef", "tokenizer.json":"cc8d3a0ce36466ccc1278bf987df5f71db1719b9ca6b4118264f45cb627bfe0f", "tokenizer_config.json":"9f4fec4b1dc6ecddf8f4a92e9caea5971c0e67d81309f3f9066a2bee8c362633"},
    shards: "aafb00d2a03c7bf069de0d3c97e4930146007d9dd81bb261187fb44b9f4b4f85bf63bb7a31bf05febb40787469a95dbb093685533172fb0721a7ba480ff34d0529533c6ed49975e7508a5df3751ca50be1960796549f4b4aed1ab38539027f6c7a1591b3f87ceee8924467bbf622f610349a2944fdb69daa3638079c287b9a6a472ea45ca8a4bc5c8d1aef4f4d89aecfc99ec03883eebed24a2ff79df5e9a034645eea1cdb0ccefcf7388b1971edf926543537597eb1ad7f2d3bc64b1efd6dba08962edb0f2cc87ff655f3412c8b7173e6f00f4a673e369daafd01c2dc9fd7dbd29208a48d6dfad53358a9258d8ac7e5e46ae451f3d7a9dcf83ba60210ae526dd9f1211017e8c714326bb4b601f28af03aa6d6c85d5745d7ab37885e8e06167ee17a043a21f3a86f460355380f9565864c7dd0c24a25d9704ae4d8f27834097abe1107a9fbb919352af33869218cf69a584931a4b3caa7d8d99a763f5190752a87def42d5f0bc2f70f392a3a81ef36548290a579f545a2d295ff4e354340839d1e6a9b9d3a1351c14e688ef19836951c60cfea1f74f33664e798ed94a8e1bb1685898208de39527d7415b97214e30cf0c95486aa083a406aa100139cfb9372696f1252fe4f55e9c2f047f4f7bf36c9273507bc9386789dfd2fef21668a719c37e9876e2dc0c629641d0b02f7433f5e75d24f2a38710db5bfe5befe1dcf1f731d9162449e22379773f94c971ffedd6c4c95a5de32f56037d2c0a515f32335c44f3bb6d17ead20658addfb2369610ec5bb71cf53785972b7211671d6594297e1f13ea797e8fd775f273a8cbc90f954c35ef038ffb7b29ec7989105b48ff7d9076c8101da54d72e72763b2d21b06de0fc5510a70cb364ff93013bed8e0721f8b1393e5354eb38846132b60f46b1710fcefacbf9449de8b11514eec48d970be0eb7b12ac4083fc2cb4b1edc17553bfaeb8a5c02839aa1fe12157e6562179a002f85f583fffb868f01082c2a7f4d2d86d47251249c5f9908fedeb7bfe098e26d1411b8b03a4e7a14c82fa39ec57dbf4c6f91b4547abfb8a52b8236de44c297d51290df7d80a150a24aaae73bf1ecd35fb27372b2e4c9fb6894a379b4f8a4a3c72858ed82012b8b711032e722f0e76a77bbee3b6ce846111db5267dc3b55b32b78b9da63fd4d7e3b107e1cc2d9ca259f9156719e3154692fc406e2ce9dd1dff05c5b748a26206f9305c0adb767a19cad52fc63f07e5f5d40b72eade814e6c972cdfb29271ca7c671f901f6cc6e29017cfaec34405b622f2424e4072896be9f8e6a0534313fc29ce7f3b2ba177c5b64d0bbfb1322f09fcd2300fda64d6ee90a4af59f412ae69cf6cdebb7a18066315b02ee6ace119ac75fd257417574e791149a5ef6b350f782d77b61583e1e51e83edd7b64254d813731599822fbc1ad0fea3cc13bffcbee75c702ec3eacdee223b72434cd20f26c1fcf1a86853dede160ac61e3f26e0264e9ef0107c180f5c52156b050f5f7b994e5f34416869c26ec8aa9670b865e3f14e9379a657e36864030545cca56986ba42de86c8d4d271a93718af67f1a4e4a67ebe06031eb456245cd30046b704106a6565fff29c6287a1151077ee01872a89fa776ace0691fadd893892d4e669b904db7438687bac71871906a3256a8cb382a3e582dbc31ddeb2379f31cd1e4ac872e459354c7f0ae6dc8dd100f637195b9eb8bcf3fdd5eeeed74b99944b9b8929e6390c1577449b0847adae002da2c59222ee27866873f591822b86c57d5bda3ed8e75201781ed6bab26e15ff44e00f4052610629b0db7c1124f9b9c2ce8e886f5bfb9b1f3028b6b5bd12fe7dafe7c5b5c03f71528c3420048bed4b3fc73c7028eaf1a1264fd0ee43202060b90a92961d19e9464bca4383027709bf3de2c40771b0ec6d1601c0f8aab916f85cbc590351fe5a97bf0493007f22d125c40358c4054c6e0863e681663e468f936bb92732b481ddc52ecaf8c50006177ca1a1b16f3ec1cfc757ffe755b23fcc39e151f750908e8e4284fbba8cd74099e1044ce983ddbd793f17c00830f0cc05087b36aabd7062e161ef0a7547ead2288b910434ef2f2503aa9e3aaf9c5c34ceaf4f2ca014156c4aae7b6628c37f3b1ad88f760c5e5d52e7850797d20e97c7d7738e5a2346c4ca2ca2ecb93065af5cb5487099f9021281c7c34f12f0459aa4c7e59ba04531aff77f50691eff2da2c92bd788a778a2bcee7565ef84ef20eb0d6bd3802294386851575e4254e3cda4bdf0ff7ef1572920f7bd2d7191edb2fcd882c86f423a0c1211fc27f1bf0a30d199bc8647cdc4627bde29fe2363322bca45264a1df7f07c58573574c39e9be593f43530a76b7889a04b21085c6404f23035d70a1466248ade6d06ca70f94c251a9233898c1570c44ff51da8774eb4a10403da2411ef329d12c9b5a19abb6690778b2d18db54d448d0251e312f1b3f5dedd668861e87876e87e9cc6684a2cd2ffb763c132921a08d2cb87aacff5b90d256da4f25f04f093b037b0a2b261462e6873e56f2be1304569d61bad858e1eedd963ff36f7dc488e01a8d02dbdb2c6af0042ec24d683b835dcebba4bd0b285c60aa4267492c957e4ab5a0d7540a563efe02e7a3c5fb3dca5562d6890571dbb4ef8cb1b5251dc84ef1970d7405675cc3552ca524b38cbc6a4685d222c0a57424d9503ecb7cebf370c68b96c21f46ad079a7c94915b3a9ba37b7b428fd6357b40653a3b1fbe658962b7c20bf223c189a441909529a6c79cecb36b93498b419ab09d04ccfc6a7dfb2a40b2e9b8ee5a1f0810a22e356a8a04dbac478f5ffe425e303941b34108c1521f04efb8a6194eca392c4995453260a6615c57425ec17ef51593167a83aae569f89348907817c666f0332db00fc525fe93b3905e864cb3bfc8aeda900d0ff5a07a4eb219db1d1c58728b8cf7429d71b54ed8b865623f1478e5c3d2cef137a14b49f9ff1ef45522ce59bedd15f33a89a3e88ee2853e48949694d1ae014c8e34f3dd1223b18db7853a03cbbbab8db32707a89df51bd784d9c6aa633a522e2b069cb5f98a445320d771f64be9125abe59e4dfe02ed5af098a2848d6edaefffcc671e93b9fbd735f1ab1e6a1dd728b1bad3234a46f44545a280ece63d2171f4f8d8f5a9a19816c805b1d38ae1075916a25b51724baa824fc762d17c27868c6fc6ebe0647c144d73aeba5029c5dbef5d20bc482b82096e1b8ab6afedf4bd52ceabb32cfb730954318c399551c30e811df06ed9aec2638fe954602db0742513ff7b315d1493aeba85e138dc65b0ae94bd11fb0522c41ac67b12a9a5279cd6f4232bb7e9beb4a380e78ddb9a0609c7a59d6d730aecedf6a1b9cd5905f39e4c0b838b60b6f326d621de69d9da895be75a8d67c3183a26d7817e5bea14164607a884e53924d3c0222e710148c273cd58d94f9aff8ee6f24dc255abd3a3c397545578016443a48895e49e4e0a0f562602c2c55c813853c985e9b9beee314a98781005721b7287308456eb522be4939605204595488507c666b9d9d80a9f5003c02e128c42179b8c69d28ef41ff26e302618c15f0976422b3f8b6705cf29aa99c4fc00dd5522e4e798b8b697246a620aa1245fb6283e205719e91add145335eb3794f5d4b84d00ed924f2cdc2a1441fb23113b0faedd15cb1d0c493aaffa672b5da8b8aff7f6abe195f73bdc1bc58f317abb521cbec29eead504934803121dde69f4865f56397152bce4acd6db3c164dbf512ebfad11a816a3194ee7786f25c51cb2b17cdd335a42"},
  "gemma-4-E2B-it-q4f32_1-MLC": {rev: "db5bcb53aa58acb27777ba02a891ff5c95d26ccf", lib: "c0634183179a711487a5995c96bb5ff8491e70faf65aebad99d766a33a4ca139",
    files: {"mlc-build-info.json":"0c092bf3cd9a1978ca768aa059341be2ae685529ea73a688bb2eaa2de1b690b9", "mlc-chat-config.json":"490a72a61017500a7d2a7a408be618513c791aa520acff9afa54320b032556c1", "mlc-model-manifest.json":"8ce67ecaee52cd79b6f1c39b24f8c51b5edf5fae6caf480d3b6f87a159ec6a78", "tensor-cache-b16.json":"3c320e92bbecb564c9faa0018337f03b53b09715be071b797f63b86073d74e38", "tensor-cache.json":"1f20d0a346b52bb7fa102f0040ffadd7ce563e0275053288e1e58f6648eac2c1", "tokenizer.json":"cc8d3a0ce36466ccc1278bf987df5f71db1719b9ca6b4118264f45cb627bfe0f", "tokenizer_config.json":"9f4fec4b1dc6ecddf8f4a92e9caea5971c0e67d81309f3f9066a2bee8c362633"},
    shards: "a876530b0b18f23aebb6082cfbed1cf3203e22c36736f68e53bc51b825741b183a0f849d88a6814ceea3ca2bdc698840161ee7af4fd5722bfa51d89110704774e453e383f5bc0c293b058f6d412aaea909e6c681624e6fba257b27c0bb80d677777ec30363656c156176aef530d65ffdd4ba588bb4e9ec669ca8015808f4f0e450dcf1a2754a9ef26c9fd2d7866bb53085fe23ec719aa6c2d527ca672361c95a85926cd4ad2d82751df9cfb6b353a667b9638d92c425180e45870fcb8ac0b544fd143e33265dfb6a84adbfbc8d751d4654ae52814fb4407dc94cea0b848b8df1f27c32664fe958364d2ee92f77d118d638070421058d857f0a97c19b765aedfe7e59217028a6ee07a85ea4bb5e5d0a3be35f34df973e8e2c9a308bca2dd29d9b66e4658cbf039d9f2c3202de1cd71f9eed837e1cb879cd2a820af2986673446e1d11d517a93621bf02da6370fd43adfd8b4bbea4d24577054c60419e74fd1d638d7d0fda80b2ddeadb89e6a5e1519ffb1a8d06ef0ec66993e7370e480fa3febf167d2de14dc210d7fbb13f65f5895afdf86b5883179af90307c51cc77f5bd2312263c1753a929dfab6989051d62c97fd237c805ab80ee96b96665bd2fca7a764e18e2d1fc084e6834c5ecf0a6ab10d7c6dedeeff8769bb1de313c391eebf946da4a5e1331bcb77b3ac71d6be666d1414dae681791cc6510ed613ba09e10dcf85bae74e78d111988cef9103cd60feac6c7076f18a2d11f5f40ab55e05ba1c93869bdb2f4afbd0fe6195ed1c954ec41f3978497095de5c8687b92edb51cd7887cc4f14b38738e45eb3bae9aab7fbf988f847908303180d5ce98200e79fa979a6e5e051d3482ac9a7f4db80a6ca44b45c40d5e0e1374030654095b34262775a651b19e24401bb3d50a30db3b0e8e7124795aeb23f29a9efddb039dde472e3f82315ec3359d37b272cc8bb726454fefead227df09a9e6c3080725afb2db9fb5cf6a12cd207ded893badb28712fae618624a6bbbe4572862c7c77593a321aa08468ba96961466a422de6f1869342f3606bf0cf7f4c61d02ea4bf8540bcbbe2685633cd440dabf1fc31fb6ff2b8aef143e015a67526e9ff9b07309d4eb50c5fafc305b352629c1c41cb473544f5824b729024563ca197a6c966e6a1e343473368814673daf7fe1e78cc2216520022f32a56676e95841abdd64f2e4a338ddd165495e110e852ab965ed1920b62d4dc7349e48bf83818c1830b9508eaa4d2624ad9277b6189e856e5a008ff7b26b0760a350fbc6068c0338eea19e6c752f2d8a451b43b830071f146e71f95d56687d36b6c7b338f9a0672f4b68a2e368e1a7c2b4afec8d43f304d665508af4056b2f9a789baf804a9c0b7a92b17f943b042b7da1cccb6285f58d33ccf3b18422b9b1bdb9caf4d1b200881d28402bc8568855678ff00d1962f8b960950bb5d45a8b33878f48db0d64a7433f25be1c850ad7fd7cda413e63aedbbfdc3914dc1e432279dbdccf48351cc0439a39e9334b4882d5c9b6d789c3a468abb26e57dbe653905841ed90c7d5c26f7a7fc1934f2ad42ad8d9a256972ffbbc5492781e44c923f28ea5be8e54e096897b4521c2626950a56e71511078fb9d9d86ea2807371e7d31d04e26959309bfba38e36b84654dfc0474814f08ab56c7fa0a96b4faef1d745a8d952c68ff235bffba8df772ea5566911246e0fde202c2d2e765e3613e0345c28a78d3cb0eb015c785965ebae66fd7737ca74c7b11677f21bf3d7d738802b1f741416dc3683fe38cbe705d532e37908c85b4153a91f77da2e718270d917366b66474d7a4ad52378b8e952605d91177e5ab1ccf615361623b9d8cd4635acad27cc1727388cae631355b76d39ee2b36783379aa043d1f28e6d5bdd97b06b37b4a6b3f0351a72a11878fa09667477617890acb699150c581c040f628d9884d8644f1672efb7a0643bc23942a68c8e68648c51c517e5b894339cbe823437cc1367124aa0b6e2e8e18ed3c3c84e343ac499d75b0b7a99445b969371d869ab92bda6e50d4fcbc0c173ca650c4c40419ea9cfb1273f04f45df64b71a139a9b5f7c38fb90dd0866c30b568778ad3b1b9069486c056704b29d5b78466f47dd54cbd11d704055eb9528a76491656f4a0853e800e40044066cc0c051e990e917663f8f8a14b236c5c7dcd61d64fd1e01c92c483c12a6e68b873b67336212c282fea72f97304a131c7eb40affe77c631e88dfa9f9a13d31823c74ddc0caa2f61fc2f05c6c349cf9951f7c4163f92355b29405f45a407f1b10c41b7bb422e65d9a4c6003a7a6b242c54fd8b48dfc3b23b924f7993fd96c4d4e255b23c6feb3c2f102a16ea6759ab46163225c7a707f2147ac6907412abc5f288bbf10e342c2c921bfae100b4bfcf6fd6727a60ef91a2e4c21508494a996227c20ce79efb2456519213d2cbc2b0320a5f79f6f8b4b7f2b3a410735ab12afa350af306e9d132ddf0f45a3ebd5d93c63df1ad825c398581f1de8bbca733c45d4bfcc7b95d3077f97f6d2a9cbb54deaa372422c84a73cfb02622db4a7f771f8be05b621233ed3790c4e68dbaa4f44a51252c38b9419fa04cf011ecbbdb61aa0ae3a3a157912095782c7c94fbef6f7b4753d716eeb1e7fe7781156be14c74def9b46373e8cc2c9b06c93fc8cfcb4f95325e86bfd0855531055d18b146762f8138c109f29623aefd4b93a4a4c3c42220c858f0c8d7a7cf657db5d52b2428c1d1fd335d75f93d972dab64d1fdb40763072835198521aa8cd35ce8262a9152dac5bdeff4fa3285cadfbc7c78ac297426e355899b31728c3d3525a64c315dff458af7d786529f24e5ee848f599f33077fefd17afb8aa1c75d5b9d68c28d43da7f52d0818ea4a64b99c23a516cac7eb4b0bfb2287696caabed86e1677522bfdd6d71f327440813354a302e0009bdb42821aa324bd41051fcf7705c0d3449393ed8887730c559c7c96fc22c586d0431399d1fbc4890e68aec42f9ec543f75fd4ceea20899c5dc735968322b4ff5a7f07a9010104c5fae4d3ffacbac60e8f35ecc9a91c0f09f0d1e5f249e7bebeb091168482e869c873e9636d3205e9180825c4477dce46048e63191151aaa67efab126d322d5deee7f4c5fab311856028dc40e9b364ea6093d6876af1f34a806f3c668de7763114222896325f12d17255b22a1396a645f828b3679b5e25a9fd2c0b33779bff014adb8c274998b14e0ec4424cd6eb7363dfb50ef31914f869e1a9465f4db889298c102997e7ef2ec21f0067b14bb01bfe288517c49f3ae0197979fa0d41348e3b8966f36c18ce547d4fe7ef9d9690a797083d1690cdf477a09954da829ff683e3b5506323f10ef33ab8c24bac1c9408fe58ccd3ec5ec04160a192c88b27d64260c05ab710d6b0747d569627d6227a8b9f5a2d5e2ce0c3d80e032b842f1bf143302e0210bc576ae0b68e20350d6193c71970365292badf774219422831d6baa669d97a93679b4719a4f92f7753fc0fbeb048ae2e5aaefa5c96374afe5f875b00faa73f18cfab6487210fe9f5078c97873b074e2ba6e782eb7b18d941baaf56da630d5abc8667d0823d07aa14ac5762a88acf1839f934426e2d9579eb17ea2fbdf3e9ee055f3c259c62015d14bc75afb1f71b29cd1caadee22cd17d6d5729bef7b7deab6157bbdba91c3cfbd6e97f810fc27e1b56198d1b4acc8e79491e68c9e9dfc91967999c99f1776785d731648af90d931353def2bdda82f89fd1489263b8a4e62da1cac5e265d648de2cf895282d1011b2015b2d"},
  "gemma3-1b-it-q4f16_1-MLC": {rev: "0f6103ed635931ff91a95db543365f0a77cbfb7d", lib: "2b51f4ed1839fb766c9642c11bedd86ab87b30160300f03242be6e5b0042c49d",
    files: {"added_tokens.json":"50b2f405ba56a26d4913fd772089992252d7f942123cc0a034d96424221ba946", "mlc-chat-config.json":"02fb5180f7b400c65aa95d6375730b571d3bdc8b8ff58901084cb9c8da18b7a2", "tensor-cache.json":"13df387cc76f314fb518414e6ce0f8dd969e247abd69e075e649659c23b89fa0", "tokenizer.json":"4667f2089529e8e7657cfb6d1c19910ae71ff5f28aa7ab2ff2763330affad795", "tokenizer.model":"1299c11d7cf632ef3b4e11937501358ada021bbdf7c47638d13c0ee982f2e79c", "tokenizer_config.json":"bfe25c2735e395407beb78456ea9a6984a1f00d8c16fa04a8b75f2a614cf53e1"},
    shards: "6e4732dec0e06f2af5d96af19dd1cdf94a1c40f323a8e6b9ff345092db3edafa92ef668ac0628750b8e0d7ab0cebcab567a5332e8837e7c4a6806704596b2236a5ad0c273d9f1ebdd946b57562abee8792da4e46a7ea069c28d4c72a1b25bae9cc298e5338c494d847b33b29e2756c79f2eaaa3623d15645f5e162eef1aa620c2d0afc5a805249d7473869d3a8363554c40f9a00a29dc86761015b9c3852fe27bbbf6f50d3e6757f54bf28f2a7607fae2c5458fc3588ba9fda29a7d889d67cda3bf2315777b970d75a8b47e7cd28b9e9e69c2eda4293e02602a1c56348a4f7f68ab2a5a9cbf47b5117129a0b44648d2437dff5291877204f0e3ae46b0a524b92e225428586bf8dc23c658f2e92044c917913010e5ddcfb63e3c5d7c7cd8e472787db29491acf03ac0f6995519e87e2f62d2023ac45db88cb56ec010b0a15ac255381a49f2908a8b561fe45d7b80aa28b39503b49000ff708306745b37203dbe3784f54e10f47b26d290690e1e00346a76dc861782efe2a51efa98794365b284ac806554106f7e01d1c97e3bbb7a8c0ec798ce49bf14c39c31e63fa1cfeb02d46c580820f1662d6830e7ebe0762670b5b0f91af459dd30c63d9a75d8565b7b74e6260471ad5f8745a35f02c750d0be0cb7a10a5bc1dead9cc8258d44e757ec810"}
};
/* Studyboard's own trained models (ml/README.md): when one is set here, it replaces the stock model of the same size. It has the
   same architecture, so the same WebLLM library above runs it; only its weights (on Hugging Face) differ. Each entry:
   {id: "studyboard-gemma3-1b-it-q4f16_1-MLC", hf: "https://huggingface.co/<user>/", gb, vram}. null keeps the stock model.
   It also needs its own entry in WEB_SUMS (add it to WEB_PIN in scripts/ai-model-sums.js): a model with no list isn't used. */
const WEB_CUSTOM = {big16: null, big32: null, small: null};
Object.entries(WEB_CUSTOM).forEach(([k, c]) => { if (c && c.id && WEB_MODELS[k]) Object.assign(WEB_MODELS[k], c, {custom: true}); });
const webHf = m => m.hf || WEB_HF;
const WEB_SMALL = "studyboard:webAISmall", WEB_DECLINED = "studyboard:webAIDeclined", WEB_READY = "studyboard:webAIReady", WEB_OK = "studyboard:webAIChecked:";
const webAbs = f => new URL(WEBLLM_DIR + f, location.href).href;
const webGpu = () => (window.__SB_TEST && window.__SB_GPU_STUB) || navigator.gpu || null;
const webSum = m => { const t = window.__SB_TEST && window.__SB_WEBLLM_STUB; return (t && t.sums) || WEB_SUMS[m.id] || null; };
const webBase = (m, rev) => `${webHf(m)}${m.id}/resolve/${rev}/`;
// where this computer's copy is (and so where WebLLM looks): the pinned commit, or "main" for a copy from before the pin (webCached)
const webAt = m => m.at || webBase(m, (webSum(m) || {}).rev || "main");
const webSri = hex => "sha256-" + btoa(String.fromCharCode(...hex.match(/../g).map(h => parseInt(h, 16))));
const webIntegrity = m => { const s = webSum(m); if (!s) return undefined;
  return {config: webSri(s.files["mlc-chat-config.json"]), model_lib: webSri(s.lib), onFailure: "error",
    tokenizer: Object.fromEntries(["tokenizer.json", "tokenizer.model"].filter(f => s.files[f]).map(f => [f, webSri(s.files[f])]))}; };
const webAppConfig = () => ({useIndexedDBCache: false, model_list: Object.values(WEB_MODELS).map(m => Object.assign({model: webAt(m), model_id: m.id, model_lib: webAbs("libs/" + m.lib),
  vram_required_MB: m.vram, low_resource_required: !!m.small, overrides: Object.assign({context_window_size: 4096}, m.ov || {}), integrity: webIntegrity(m)}, m.extra))});
// Which model this computer can hold: the graphics chip's limits and the memory the browser reports (it says 8 for 8 GB or more)
async function webProbe(){
  try {
    const gpu = webGpu(); if (!gpu || !devAllowed() || devNative()) return false;
    const ad = await gpu.requestAdapter(); if (!ad) return false;
    const f16 = !!(ad.features && ad.features.has && ad.features.has("shader-f16")), lim = ad.limits || {}, told = Number(navigator.deviceMemory) || 0, mem = told || 8;
    const phone = devPhone(), tablet = devTablet();
    if (phone && (!told || told < 6)) return false;
    const fitsBig = !phone && !tablet && mem >= 8 && (lim.maxBufferSize || 0) >= 201326592 && (lim.maxStorageBufferBindingSize || 0) >= 134217728 && devLs.get(WEB_SMALL) !== "1";
    let m = fitsBig ? (f16 ? WEB_MODELS.big16 : WEB_MODELS.big32) : f16 ? WEB_MODELS.small : null;
    if (!m) return false;
    // Already downloaded is found by looking at the files themselves, not at this device's notes: a new account (or cleared site
    // data) loses the notes but keeps the browser's cache, and the student shouldn't be offered a 3 GB download they already have.
    // The model this computer would pick, or else another one it can run that's already here (the small one, or the other big one)
    let ready = await webCached(m);
    if (!ready) {
      const alt = [fitsBig && WEB_MODELS.big16 !== m && f16 ? WEB_MODELS.big16 : null, fitsBig && WEB_MODELS.big32 !== m ? WEB_MODELS.big32 : null, f16 && WEB_MODELS.small !== m ? WEB_MODELS.small : null].filter(Boolean);
      for (const x of alt) if (await webCached(x)) { m = x; ready = true; if (x.small) devLs.set(WEB_SMALL, "1"); break; }
    }
    if (ready) devLs.set(WEB_READY, m.id);
    DEVAI.kind = "webllm"; DEVAI.web = m; DEVAI.ctx = 4096; DEVAI.images = false; DEVAI.why = "";
    DEVAI.status = ready ? "available" : devLs.get(WEB_DECLINED) === "1" ? "declined" : "downloadable";
    return true;
  } catch (e) { return false; }
}
// Whether the model's files are already in the browser's cache (WebLLM keeps its settings in "webllm/config", fetched before the
// weights), at the pinned commit or, from before the pin, at "main" (then that copy is used, once webCheck finds it all matches)
async function webCached(m){
  try {
    if (window.__SB_TEST && window.__SB_WEBLLM_STUB) return !!window.__SB_WEBLLM_STUB.cached;
    if (!(await caches.has("webllm/config"))) return false;
    const c = await caches.open("webllm/config"), s = webSum(m), pin = webBase(m, (s || {}).rev || "main");
    for (const at of s && s.rev !== "main" ? [pin, webBase(m, "main")] : [pin]) if (await c.match(at + "mlc-chat-config.json")) { m.at = at; return true; }
    m.at = pin; return false;
  } catch (e) { return false; }
}
// SHA-256 of downloaded bytes, as hex (WebLLM's weights and E4B's parts are checked against the expected files with it)
const devSha = async b => Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", b)), x => x.toString(16).padStart(2, "0")).join("");
// What a model that failed its check left behind is removed, so the next try downloads it fresh from the pinned commit
async function webForget(m){
  const at = webAt(m);
  for (const name of ["webllm/model", "webllm/config", "webllm/wasm"]) {
    try { if (!(await caches.has(name))) continue; const c = await caches.open(name);
      for (const k of await c.keys()) if (k.url.startsWith(at) || k.url === webAbs("libs/" + m.lib)) await c.delete(k); } catch (e) {}
  }
  devLs.set(WEB_OK + m.id, ""); if (devLs.get(WEB_READY) === m.id) devLs.set(WEB_READY, "");
  m.at = webBase(m, (webSum(m) || {}).rev || "main");
}
const webBad = () => Object.assign(aiErr("device-failed", "The free AI's download didn't match the files Studyboard expects, so Studyboard removed it. Try again to download it fresh."), {badFiles: true});
// Every weight file WebLLM kept for this model is checked against WEB_SUMS before the model's first answer (once per copy:
// remembered until it's removed). Anything unexpected, changed or missing and the copy is removed. WebLLM checks the rest itself.
async function webCheck(m, onStatus){
  const t = window.__SB_TEST && window.__SB_WEBLLM_STUB; if (t && !t.sums) return;
  const s = webSum(m), at = webAt(m);
  if (!s) { await webForget(m); throw webBad(); }
  if (devLs.get(WEB_OK + m.id) === at) return;
  if (onStatus) onStatus("Checking the free AI's files (one time only)…");
  const want = new Map(Object.entries(s.files).map(([f, h]) => [at + f, h])), shards = s.shards.match(/.{64}/g);
  shards.forEach((h, i) => want.set(`${at}params_shard_${i}.bin`, h));
  let seen = 0;
  for (const name of ["webllm/model", "webllm/config"]) {
    if (!(await caches.has(name))) continue;
    const c = await caches.open(name);
    for (const k of await c.keys()) {
      if (!k.url.startsWith(at)) continue;
      const h = want.get(k.url), r = await c.match(k);
      if (!h || !r || (await devSha(await r.arrayBuffer())) !== h) { await webForget(m); throw webBad(); }
      if (/\/params_shard_\d+\.bin$/.test(k.url)) seen++;
    }
  }
  if (seen !== shards.length) { await webForget(m); throw webBad(); }
  devLs.set(WEB_OK + m.id, at);
}
// Asked once, before anything is downloaded: download it, use a key instead, or not now (remembered; AI Features offers it again)
function webAsk(m){
  return new Promise(done => {
    const d = document.createElement("dialog"); d.className = "ai-consent web-ai-ask"; d.setAttribute("aria-labelledby", "webAskT");
    d.innerHTML = `<div class="sheet"><div class="sheet-head"><h2 id="webAskT">Turn On Free AI?</h2></div>
      <div class="sheet-body"><p style="margin:0">Studyboard uses ${esc(m.name)}, Google's free AI. It downloads once (about ${m.gb} GB, Wi-Fi recommended), then runs on this computer. It's private: what you add stays here.</p></div>
      <div class="sheet-foot"><button type="button" class="btn" data-key>Use an AI Key Instead</button><span class="spacer"></span><button type="button" class="btn" data-no>Not Now</button><button type="button" class="btn primary" data-yes>Turn On</button></div></div>`;
    const fin = v => { try { d.close(); } catch (e) {} d.remove(); done(v); };
    d.addEventListener("cancel", e => { e.preventDefault(); fin("no"); });
    d.querySelector("[data-yes]").addEventListener("click", () => fin("yes"));
    d.querySelector("[data-no]").addEventListener("click", () => fin("no"));
    d.querySelector("[data-key]").addEventListener("click", () => fin("key"));
    document.body.appendChild(d); d.showModal();
  });
}
let webEng = null, webIdle = null;
const webErrText = e => String((e && (e.message || e)) || "");
const webTooBig = e => /out of memory|device (was )?lost|OOM|exceed|maxBufferSize|maxStorageBuffer|shader-f16|not supported by the adapter|Failed to allocate|allocation/i.test(webErrText(e));
async function webLoad(m, onStatus){
  const lib = window.__SB_TEST && window.__SB_WEBLLM_STUB ? window.__SB_WEBLLM_STUB : await import(webAbs("web-llm.js"));
  const worker = lib.stubWorker ? null : new Worker(webAbs("worker.js?v=2"), {type: "module"});
  const say = r => { if (!onStatus) return; const p = Number(r && r.progress) || 0; onStatus(p > 0 && p < 1 ? `Downloading free AI to this computer (one time only): ${Math.round(p * 100)}%` : "Starting the AI on this computer…"); };
  let eng = null;
  try { eng = await lib.CreateWebWorkerMLCEngine(worker, m.id, {appConfig: webAppConfig(), initProgressCallback: say}); await webCheck(m, onStatus); return eng; }
  catch (e) {
    try { if (eng) await eng.unload(); } catch (x) {} try { worker && worker.terminate(); } catch (x) {}
    // WebLLM's own check (engine, settings or tokenizer not matching WEB_SUMS)
    if (!e.badFiles && /IntegrityError|Integrity check failed/.test(((e && e.name) || "") + " " + webErrText(e))) { await webForget(m); throw webBad(); }
    throw e;
  }
}
async function webEngine(onStatus){
  clearTimeout(webIdle);
  if (!webEng) webEng = (async () => {
    let m = DEVAI.web;
    try { const eng = await webLoad(m, onStatus); devLs.set(WEB_READY, m.id); DEVAI.status = "available"; return eng; }
    catch (e) {
      // too big for this computer after all: the small model, from now on
      if (!m.small && webTooBig(e) && WEB_MODELS.small) { devLs.set(WEB_SMALL, "1"); m = DEVAI.web = WEB_MODELS.small; if (onStatus) onStatus("That model is too big for this computer, so Studyboard is getting a smaller one…");
        const eng = await webLoad(m, onStatus); devLs.set(WEB_READY, m.id); DEVAI.status = "available"; return eng; }
      throw e;
    }
  })().catch(e => { webEng = null; throw e; });
  return webEng;
}
// unloaded after a few idle minutes, so the graphics memory is free again (it reloads from the cache in seconds)
function webRest(){ clearTimeout(webIdle); webIdle = setTimeout(async () => { const e = webEng; webEng = null; try { (await e).unload(); } catch (x) {} }, 180000); }
async function devWeb({sys, parts, json, out, temperature, signal, onStatus, onPartial, auto}){
  const L = devLabel(), m = DEVAI.web;
  if (DEVAI.status !== "available" && !webEng) {
    if (auto) throw aiErr("auto-off", `${L} isn't downloaded yet.`);
    const a = await webAsk(m);
    if (a === "key") { try { aiSetupSheet(true); } catch (e) {} throw aiErr("nokey", "Add an AI key in AI Features, or download the free AI to this computer."); }
    if (a !== "yes") { devLs.set(WEB_DECLINED, "1"); DEVAI.status = "declined"; try { scheduleRender(); } catch (e) {} throw aiErr("no-consent", "The free AI wasn't downloaded. You can download it any time in Settings, AI Features."); }
    devLs.set(WEB_DECLINED, "");
  }
  let eng;
  try { eng = await webEngine(onStatus); }
  catch (e) { if (e && e.badFiles) throw e; throw Object.assign(aiErr("device-failed", /network|fetch|Failed to fetch|NetworkError/i.test(webErrText(e)) ? `${L} couldn't finish downloading. Check your connection, then try again.` : `This computer couldn't start ${L}. A free AI key in Settings, AI Features works instead.`), {detail: webErrText(e).slice(0, 300)}); }
  const stop = () => { try { eng.interruptGenerate(); } catch (e) {} };
  if (signal) signal.addEventListener("abort", stop, {once: true});
  try {
    // the format goes in the instructions too: WebLLM's docs warn a model not told it can run on without stopping
    const sysF = sys + "\n\nReply with JSON that matches this JSON Schema exactly: " + JSON.stringify(json);
    const o2 = Math.min(out, 1200), room = () => Math.max(500, (DEVAI.ctx || 4096) - devTokens(sysF) - o2 - 120);
    let truncated = devFit(parts, room());
    for (let tries = 0; ; tries++) {
      const user = parts.filter(p => p.text != null).map(p => p.text).join("\n\n");
      // Gemma 3 has no system turn: WebLLM would put the instructions in front of the first turn, outside the chat format the model
      // was trained on. Gemma's own format puts them at the top of the user's turn, so that's where they go
      const messages = (DEVAI.web || m).nosys ? [{role: "user", content: sysF + "\n\n" + user}] : [{role: "system", content: sysF}, {role: "user", content: user}];
      let text = "", finish = "";
      try {
        // streamed, so the student sees the answer being written (and a chat reply as it comes) instead of a still line, and a model
        // that stalls or starts repeating itself is stopped, keeping the complete items it wrote
        const r = await eng.chat.completions.create({messages, temperature: temperature == null ? 0.3 : Math.min(0.7, temperature), max_tokens: o2, response_format: {type: "json_object", schema: JSON.stringify(json)}, stream: true});
        if (r && typeof r[Symbol.asyncIterator] === "function") { const got = await webStream(eng, r, onStatus, onPartial); text = got.text; finish = got.finish; }
        else { const ch = (r && r.choices && r.choices[0]) || {}; text = (ch.message && ch.message.content) || ""; finish = ch.finish_reason || ""; }
        if (signal && signal.aborted) throw aiErr("aborted", "Stopped.");
      } catch (e) {
        if (signal && signal.aborted) throw aiErr("aborted", "Stopped.");
        if (e && e.code === "device-stall") throw e;
        if (/context|too long|exceed.*(window|length)|prompt.*long/i.test(webErrText(e)) && tries < 2) { truncated = devFit(parts, Math.floor(room() * (0.66 - tries * 0.2))) || truncated; continue; }
        throw Object.assign(aiErr("device-failed", `${L} couldn't answer that. Try again.`), {detail: webErrText(e).slice(0, 300)});
      }
      const data = aiParseJson(text);
      if (data == null || typeof data !== "object") throw aiErr("bad", `${L} sent back something Studyboard couldn't read. Try again.`);
      return {data, model: m.id, provider: "device", truncated: truncated || finish === "length"};
    }
  } finally { if (signal) signal.removeEventListener("abort", stop); webRest(); }
}
// A WebLLM answer as it's written: the same care as Chrome's (devStream). New words are progress; nothing new for a while, or the
// same few characters over and over, stops the answer and keeps the complete items written before that. The first words get
// longer: an integrated graphics chip can read a full request for most of a minute before it writes
async function webStream(eng, stream, onStatus, onPartial){
  let text = "", finish = "", last = 0, lastChunk = Date.now(), any = false, ink = 0; const t0 = Date.now(), it = stream[Symbol.asyncIterator]();
  let stalled; const stall = new Promise(r => { stalled = r; });
  const firstMs = (window.__SB_TEST && window.__SB_STALL_MS) || 120000;
  const dog = setInterval(() => { if (Date.now() - lastChunk > (any ? DEV_STALL_MS() : firstMs) || Date.now() - t0 > DEV_MAX_MS) stalled({stall: true}); }, 500);
  const give = () => { try { eng.interruptGenerate(); } catch (e) {} try { it.return && Promise.resolve(it.return()).catch(() => {}); } catch (e) {}
    const got = devSalvage(text); if (got) return {text: got, finish: "length"}; throw aiErr("device-stall", `${devLabel()} stopped answering.`); };
  try {
    for (;;) {
      const step = await Promise.race([it.next(), stall]);
      if (step.stall) return give();
      if (step.done) break;
      const ch = (step.value && step.value.choices && step.value.choices[0]) || {}, c = String((ch.delta && ch.delta.content) || "");
      if (ch.finish_reason) finish = ch.finish_reason;
      if (!c) continue;
      text += c;
      const n = text.replace(/\s+/g, "").length;
      if (n > ink) { ink = n; if (devLooping(text)) return give(); lastChunk = Date.now(); any = true; }
      if (Date.now() - last > 150) { last = Date.now();
        if (onPartial) { const a = devPartial(text); if (a) onPartial(a); }
        if (onStatus) { const w = (text.replace(/"[a-zA-Z]+"\s*:/g, " ").match(/[A-Za-z0-9\u00C0-\uFFFF]+/g) || []).length; onStatus(`${devLabel()} is writing… ${w} word${w === 1 ? "" : "s"} so far (${Math.round((Date.now() - t0) / 1000)}s)`); } }
    }
    return {text, finish};
  } finally { clearInterval(dog); }
}
/* ---------- The stronger on-device AI: Gemma 4 E4B, for computers with 16 GB of memory or more ----------
   Google's Gemma 4 E4B (Apache 2.0, 3.3 GB), run by LiteRT-LM (vendor/litertlm-0.19.0) on the graphics chip. Clearly better than
   E2B or Chrome's built-in AI at following instructions and at reasoning (MMLU-Pro 69% against E2B's 60%), so on a computer that
   can hold it, it's the AI everything uses once it's downloaded. Until then the student keeps using what they have (Chrome's AI, or
   E2B), and nothing waits on the download.
   The download, after one "yes":
   - Desktop app: done by the app itself (main.js), into its own folder: it keeps going with the window closed, resumes after sleep
     or a lost connection, and the browser can never clear it.
   - Chrome and Edge: Background Fetch (sw.js), so the browser downloads it even after the tab is closed, with its own progress.
   - Other browsers: in 64 MB parts while Studyboard is open, picking up where it stopped.
   Only on Wi-Fi (or a connection that isn't metered) with Data Saver off, only with room to spare, and the storage is marked
   persistent so the browser doesn't clear it to free space. */
const E4B = {url: "https://huggingface.co/litert-community/gemma-4-E4B-it-litert-lm/resolve/main/gemma-4-E4B-it-gpu.litertlm", size: 3310938740, gb: 3.3, name: "Gemma 4",
  // SHA-256 of each 64 MiB part (scripts/ai-model-sums.js --e4b, cut from the file whose whole hash is sha256): in a browser each
  // part is checked as it arrives, from either server, so nothing but that exact file is ever kept or run
  parts: "f676cbf8ac2ef99617dd475b7e13dd3037222d727c0b20d32b6a4d4844052b5fadbcb54cdd0fd2db43b5e4e809753ec75cca71141466560207ceec47ba0c67bc5b81c4749653c2427a21fbe117d3fba4af6526ec2ee7bf32a0b4b259d617e2a691e274ff9270d464fd0e34c525370c4cb83961da04ed1dda12a8140518b1a827f2916b0d5739a74cdc84c08a1526c418c00090ebf2bcf7d61af2d7e1053fcf609ad8d1a787652eb8cb8e0eba4e5d1efc67c38022eff16dac6934266c70e4edd11fde9f6374aacae856f50745b9b2e4790223f4a665fef21fb5a2d6c8e0d3c16670af6471659cf83b0717539d1e15e0f5246a68f71bb24cae754d559b9fe0a330d3d35d6c5ca2a931945ff80fe6dae28d6917257fcf9665e59bad6b3f02820620bffd26a1a45f55cad66c2ad40a00d4c5232772c4002cb2812f12903c3cfb6cb774eec2a2eb16041e0de6200c4d99235c52973ffd542f061df39416982471d8d31359aed0d82485eda9aaf62435c2c443aad33cc864eace4c8baa74ff76a7032a9403ead8f8685be27dd79de5629724279ee5b50f1ac523ad86bae8a7fed4bc7e46d458e6495594af91d745fa858fd9f4940fcead540cd9267b58d5d444d862e61df9c06f00406b1183e82df0b7f57d695043c5f2851a8b8440cc1051d91416de22b8e976b38ac1cfb8626cc17e9fdc3eafdf6d0b9d51afc5a5728835c20605f74617233cc021690b9f3f1867c0308de324b3995d4d0e14b8791c7351ec679a859684cb7d25b3947f0f56efc6c741c18dcd1aa420daa8ba8e0dacde17041992900396f383a5b20da1b5f4c702c8185ee3d75454935cd8f2e37026092726fd34643306ec5779f99daf03423c48552fd69bd96c4c25f2f69dc9476c45b24e9aa26ac550b1e2273bc991dba5ab4f34249d063be1b649ae90d416970059a65b92edc9a478fb34b61cba026939296167d775b63bc8b7a2295c99f4f62dc92957aab54c19e404d6c47243da0678053a9b607dfe9c60bf22913582e32baa78950a3b794ae02921d59fd822f3980519bc0ec8644d561b09439075b0d1bba36f50c3510acb10f006ad281360556512977f3d3e62d5731d22848a4797bc3a00ec40c58d68d6c0392188fea7e7133d0411e7f3e68b0576feeb1dcea35433a73946473d63dd2f5f5a7303d587985ca5bf6bd1cbd8d9817740693d488a5391999d7883bdb257eef3babf0124e671eb28873e32f6a75982dcd99a9bd741a50b62687b798ba6ee974386915c78f7f7bc40063efc5a2a7548619aa29ff4c042053e34f4ce30dad51706087becd10168b1d79905fa35e083814da04b576168bfc120da14f938210a10e5aec1290958cf72d808f740545c3805293a71c8da198e6d3ce5fb14eb56cf82de888bc21d3f206e6846a31010adb52c428db5dfa3a94b1c29278c9f5f3e56a704f32da7ad17e6c3139b8ba86d1a5d03a86462f661a38c721a66a1e934dbfbf8c55488cc2e78f79d37c8647c6e584051fe70107cd9efaf0d8a428e7427dedca6e45dd72956216e8ca5d78f2918a1f3bbf0d781fa0d6edd9498283b69016fbe97d347ffbb55af9743d37f03bf3a36828b4e371a2fba792cf13f53b9acef6b2e6a1f81b20ce7f99fa8277aca2eabc6baca79362675aabc7c9f28afddc0ea09daad0b054f9f84ef9bddde6ee12f6ee2241fe5fc27ef7170bc5ecbe7e1fe58fbb1e77fe51e4230c4d2cbfd89bcd51cbb0927e4fb9b74226d11936a5449016565ef9b2e12c1f017cc6fe178666e4f89b1de3ad02503198a1911d88881131459ca252a9733a45b8a9e97398bf6d50101a0e48c4d56ed1f4e053f934bf31d7d5eace9a9c16f2e0b68d65318192a4971822dcf90dcf5dc305b3951c587f368a67d3b54d5a60317255104afccc2c37a390fdf37d5d82a6c54365672cbbc13ca0a5156cbdcef7ffc6353da40bea9e0fb7c64a836f84dd13cd89d6425ff5effc3a49342b344f78d25f5722854fbec90cc9ee293410be27df8e8ec9a9cd0409d5b9bfae79076e37401a6336567445f4624c6954d74bc92b4956cce7e23de269fecb8a9962c3e47f5b97bc0477b8be04fc1965aae4db26dd5a5bb2af93bb77a46175d69c51ae87fe58b4fee61b0d0d81252fc2ae746c1745dba92ee6935978bc33894c8c205ffb4e5c54053da914b13fa148b18cd424f063895cd7bfae04464e0c4d57e5051215f67536a52a1d3fe718b85795b60fede7a03baf86f65230a920c70b7cee5ba77",
  sha256: "ea168f5a601b543e02712f9381f26b06ddc7d4cbe2406410387c82d69b995a60", ctx: 8192, part: 64 * 1024 * 1024, cache: "studyboard-ai-e4b", bg: "studyboard-ai-e4b",
  // (its engine, LiteRT-LM's WebAssembly, is Studyboard's own copy in dir + "wasm": see that folder's README.txt)
  dir: "vendor/litertlm-0.19.0/",
  // Studyboard's own copy (cloudflare/ai-model): the same file in 16 MiB pieces as free static files on Cloudflare, so a busy school
  // network isn't held up by Hugging Face's limits; Hugging Face stays the fallback
  mirror: "https://studyboard-ai-model.connor-pelkmans.workers.dev/e4b/ea168f5a/", chunk: 16 * 1024 * 1024};
const E4B_ON = "studyboard:e4bOn", E4B_READY = "studyboard:e4bReady", E4B_OK = "studyboard:e4bChecked";
// "big": it wouldn't fit in this computer's graphics memory, so it isn't used until Try Again in AI Features. (Any other failed start is
// only for that visit. An older "1" was set by those too, a lost connection included, so it doesn't count.)
const E4B_FAIL = "studyboard:e4bFail";
const e4bDesk = () => { try { return window.studiosoDesktop && window.studiosoDesktop.aiModel ? window.studiosoDesktop.aiModel : null; } catch (e) { return null; } };
const e4bParts = () => Math.ceil(E4B.size / E4B.part);
// each part's key in the cache (a query, not a #fragment: the cache ignores fragments)
const e4bKey = i => `${E4B.url}?studyboard-part=${i}`;
const e4bSum = i => (E4B.parts || "").slice(i * 64, i * 64 + 64);
// Every part in this browser has been checked against E4B.parts: the desktop app checks its own download (main.js), and in a
// browser it's noted once all the parts here have been checked
const e4bMark = () => "1:" + E4B.sha256 + ":" + E4B.size;
const e4bChecked = () => !!e4bDesk() || devLs.get(E4B_OK) === e4bMark() || !!(window.__SB_TEST && window.__SB_E4B_STUB && "ready" in window.__SB_E4B_STUB);
/* Checks every part already in this browser against E4B.parts, once: parts kept before each part was checked as it arrived (and the
   service worker's old download) are checked here before E4B is first used. A part that doesn't match is removed, so it's
   downloaded again. True when all of them are here and match. */
async function e4bCheckParts(){
  try {
    if (!(await caches.has(E4B.cache))) return false;
    const c = await caches.open(E4B.cache); let all = true;
    for (let i = 0; i < e4bParts(); i++) {
      const r = await c.match(e4bKey(i)); if (!r) { all = false; continue; }
      if (!e4bSum(i) || (await devSha(await r.arrayBuffer())) !== e4bSum(i)) { await c.delete(e4bKey(i)); all = false; }
    }
    if (all) devLs.set(E4B_OK, e4bMark());
    return all;
  } catch (e) { return false; }
}
// Memory: the desktop app knows exactly; Chrome and Edge 147+ say 16 or 32 on desktops (older ones stop at 8); others don't say
async function e4bMemGB(){
  const D = e4bDesk(); if (D) { try { const i = await D.info(); if (i && i.ram) return i.ram / 1073741824; } catch (e) {} }
  return Number(navigator.deviceMemory) || 0;
}
// Can this computer run it? A desktop or laptop with 16 GB (15 GB or more counts: 16 GB machines report a little under), a graphics
// chip with WebGPU and 16-bit shaders, and room in its buffers for the model's layers. And a browser with WebAssembly JSPI (Chrome and
// Edge 137+, the desktop app): LiteRT-LM's builds for it (about 24 MB) are the ones Studyboard hosts; the others, for browsers without
// it, are 36 MB, too big for the website, so those browsers use the 8GB AI instead (the same test LiteRT-LM makes to choose a build)
async function e4bFits(){
  if (window.__SB_TEST && window.__SB_E4B_STUB) return !!window.__SB_E4B_STUB.fits;
  try {
    if (!devAllowed() || devNative() || devPhone() || devTablet()) return false;
    if (typeof WebAssembly !== "object" || !("Suspending" in WebAssembly)) return false;
    if ((await e4bMemGB()) < 15) return false;
    const gpu = webGpu(); if (!gpu) return false;
    const ad = await gpu.requestAdapter(); if (!ad) return false;
    return !!(ad.features && ad.features.has && ad.features.has("shader-f16")) && (ad.limits.maxBufferSize || 0) >= 268435456 && (ad.limits.maxStorageBufferBindingSize || 0) >= 134217728;
  } catch (e) { return false; }
}
/* Is this device certainly unable to run the 16GB AI? Only for the "Unavailable on Your Device" tag in AI Features, so it says yes
   only when it's sure, and never for a computer that could run it:
   - phones and tablets: yes (the 16GB AI is for laptops and desktops);
   - the desktop app knows the exact memory: yes under 15 GB (16 GB machines report a little under 16);
   - a browser that reports memory: yes under 8 GB, or exactly 8 on Chrome or Edge 147+ (those report 16 or 32 when there is more;
     older ones stop at 8, so 8 there could be a 16 GB computer);
   - everything else is "can't tell" (Safari and Firefox don't report memory; a browser without WebGPU is the browser, not the
     computer): no tag. Sets DEVAI.e4bNo (true only when sure) and DEVAI.e4bNoWhy (a short reason). */
const chromiumMajor = () => { try { const b = navigator.userAgentData && navigator.userAgentData.brands; const x = b && b.find(v => /Chromium|Google Chrome|Microsoft Edge/i.test(v.brand)); if (x) return parseInt(x.version, 10) || 0; } catch (e) {} const m = /\b(?:Chrome|Edg)\/(\d+)/.exec(navigator.userAgent || ""); return m ? +m[1] : 0; };
async function e4bCantHere(){
  const no = (why, kind) => { DEVAI.e4bNo = true; DEVAI.e4bNoWhy = why; DEVAI.e4bNoKind = kind || "memory"; return true; }, unsure = () => { DEVAI.e4bNo = false; DEVAI.e4bNoWhy = ""; DEVAI.e4bNoKind = ""; return false; };
  try {
    if (window.__SB_TEST && window.__SB_E4B_NO) return window.__SB_E4B_NO.no ? no(window.__SB_E4B_NO.why || "test") : unsure();
    if (devPhone()) return no("It runs on laptops and desktop computers, not phones.", "mobile");
    if (devTablet()) return no("It runs on laptops and desktop computers, not tablets.", "mobile");
    const D = e4bDesk();
    if (D) { try { const i = await D.info(); if (i && i.ram) { const gb = i.ram / 1073741824; return gb < 15 ? no(`This computer has ${Math.round(gb)} GB of memory, and it needs 16 GB.`) : unsure(); } } catch (e) {} return unsure(); }
    const m = Number(navigator.deviceMemory) || 0;
    if (!m || m >= 15) return unsure();
    if (m < 8 || chromiumMajor() >= 147) return no(`This computer has ${m < 8 ? "less than 8" : "8"} GB of memory, and it needs 16 GB.`);
    return unsure();
  } catch (e) { return unsure(); }
}
// (DEVAI.settled: the AI Features sheet opened before this finishes waits for it, briefly, so it opens once with the final list
// instead of redrawing it a moment after opening)
DEVAI.settled = devProbe().then(() => e4bCantHere()).then(() => { DEVAI.settledAt = Date.now(); try { if (typeof e4bPaint === "function") e4bPaint(); const t = document.getElementById("aiTiersLive"); if (t && typeof aiTiersCard === "function") t.outerHTML = aiTiersCard(); } catch (e) {} });
DEVAI.settled.catch(() => {}).then(() => { DEVAI.settledAt = DEVAI.settledAt || Date.now(); });
// How much is downloaded (0 to 1), and whether all of it is
async function e4bHave(){
  const D = e4bDesk();
  if (D) { try { const i = await D.info(); return i && i.size ? Math.min(1, (i.have || 0) / i.size) : 0; } catch (e) { return 0; } }
  // (looked at without opening: caches.open would make an empty cache where there's none, e.g. just after Remove)
  try { if (!(await caches.has(E4B.cache))) return 0; const c = await caches.open(E4B.cache), keys = await c.keys(); return Math.min(1, keys.filter(r => r.url.startsWith(E4B.url + "?studyboard-part=")).length / e4bParts()); } catch (e) { return 0; }
}
const e4bNetOk = () => { const c = navigator.connection; if (!c) return true; return !c.saveData && c.type !== "cellular" && !/(^|-)2g$/.test(c.effectiveType || "") ; };
let e4bRunning = null, e4bAbort = null;
// Pause and Stop end a run at once: its parts mid-download are cut off (they used to finish, and their progress put the row back
// to Downloading, so Pause looked as if it did nothing)
const e4bHalt = () => { try { e4bAbort && e4bAbort.abort(); } catch (e) {} };
// The download: started once the student agrees, picked up again whenever Studyboard opens until it's done
function e4bDownload(){
  // (Pause then Download again before the last parts stopped: once that run ends, a new one starts)
  if (e4bRunning) return e4bRunning.then(() => { if (devLs.get(E4B_ON) === "1" && DEVAI.e4b !== "ready" && !e4bRunning) return e4bDownload(); });
  DEVAI.e4bFull = false; DEVAI.e4bErr = ""; e4bAbort = new AbortController(); const halted = e4bAbort.signal;
  e4bRunning = (async () => {
    const D = e4bDesk(); let top = 0; const say = p => { if (devLs.get(E4B_ON) !== "1" && p < 1) return; top = Math.max(top, p); DEVAI.e4bPct = top;  // (never backwards: a part that's retried keeps the progress shown)

      // the progress itself is painted in place (e4bPaint); the page redraws only when the state changes, so a download in the
      // background never keeps redrawing what's on screen (which restarted the hover animations on deck tiles, every few moments)
      const was = DEVAI.e4b; DEVAI.e4b = p >= 1 ? "ready" : "downloading"; e4bPaint(); if (was !== DEVAI.e4b || p >= 1) try { scheduleRender(); } catch (e) {} };
    try {
      if (D) {
        // the app downloads it itself; this only follows along
        D.onProgress && D.onProgress(i => {
          // (no room left on the disk: the app stopped, and the row says so with Try Again)
          if (i && i.full && devLs.get(E4B_ON) === "1") { if (DEVAI.e4b !== "full") { DEVAI.e4b = "full"; e4bPaint(); try { scheduleRender(); } catch (e) {} } return; }
          if (i && i.size) say(Math.min(1, i.have / i.size)); if (i && i.done) e4bReadyNow(true); });
        await D.start({url: E4B.url, size: E4B.size, sha256: E4B.sha256});
        return;
      }
      if (!e4bNetOk()) { DEVAI.e4b = "waiting"; return; }
      try { if (navigator.storage && navigator.storage.persist) await navigator.storage.persist(); } catch (e) {}
      try { const est = navigator.storage && navigator.storage.estimate ? await navigator.storage.estimate() : null; if (est && est.quota && est.quota - est.usage < E4B.size * (1 - await e4bHave()) + 1073741824) { DEVAI.e4b = "full"; try { e4bPaint(); scheduleRender(); } catch (e) {} return; } } catch (e) {}
      // (parts from before they were checked on arrival: checked now, and any that don't match are downloaded again below)
      if (!e4bChecked()) await e4bCheckParts();
      const cache = await caches.open(E4B.cache), have = new Set((await cache.keys()).map(r => r.url)), missing = [];
      for (let i = 0; i < e4bParts(); i++) if (!have.has(e4bKey(i))) missing.push(i);
      const range = i => `bytes=${i * E4B.part}-${Math.min(E4B.size, (i + 1) * E4B.part) - 1}`;
      say(1 - missing.length / e4bParts());
      // Chrome and Edge: the browser downloads the missing parts itself (it carries on after the tab closes); this page follows along
      try {
        const reg = navigator.serviceWorker && await Promise.race([navigator.serviceWorker.ready, new Promise(r => setTimeout(r, 3000))]);
        // (not Background Fetch any more: Chrome shows it as a download in its toolbar, and finished downloads didn't always reach the
        //  page's storage. An earlier one still running is stopped; the page downloads quietly instead, below)
        try { const old = reg && reg.backgroundFetch ? await reg.backgroundFetch.get(E4B.bg) : null; if (old) await old.abort(); } catch (e) {}
        if (false && missing.length && reg && reg.backgroundFetch && !(window.__SB_TEST && window.__SB_E4B_STUB && window.__SB_E4B_STUB.noBg)) {
          let bf = await reg.backgroundFetch.get(E4B.bg);
          if (!bf) bf = await reg.backgroundFetch.fetch(E4B.bg, missing.map(i => new Request(E4B.url, {headers: {Range: range(i)}})), {title: "Studyboard's free AI (one time, about 3.3 GB)", downloadTotal: missing.reduce((n, i) => n + Math.min(E4B.size, (i + 1) * E4B.part) - i * E4B.part, 0)});
          await new Promise(done => { const tick = () => { if (bf.downloadTotal) say(1 - missing.length / e4bParts() + (bf.downloaded / E4B.size)); }; bf.addEventListener("progress", () => { tick(); if (bf.result) done(); }); tick(); if (bf.result) done(); });
          // the service worker stores the parts as they finish; anything still missing is fetched below
          await new Promise(r => setTimeout(r, 1500));
          const now = new Set((await cache.keys()).map(r => r.url)); missing.splice(0, missing.length, ...missing.filter(i => !now.has(e4bKey(i))));
        }
      } catch (e) {}
      // elsewhere (and anything Background Fetch didn't finish): part by part, while Studyboard is open
      // (4 parts at a time: one connection to the download server is often slower than the student's internet)
      const queue = missing.slice(); let stop = false; const inFlight = {};
      let liveAt = 0; const sayLive = () => Date.now() - liveAt < 700 ? 0 : (liveAt = Date.now(), say(Math.min(0.999, (e4bParts() - missing.length) / e4bParts() + Object.values(inFlight).reduce((n, x) => n + x, 0) / E4B.size)));
      const one = async i => {
        if (!e4bNetOk() || devLs.get(E4B_ON) !== "1") { stop = true; return; }
        let ok = false;
        for (let t = 0; t < (E4B.mirror ? 4 : 3) && !ok; t++) {
          try {
            // read as it arrives: the percentage moves within a part, and a part that stalls for a minute is tried again
            // from Studyboard's own copy first (its 16 MiB files, four to a part), else from Hugging Face; after a failed try, the other one
            const want = Math.min(E4B.size, (i + 1) * E4B.part) - i * E4B.part, buf = new Uint8Array(want); let got = 0;
            const fromMirror = E4B.mirror && (t % 2 === 0);
            const urls = fromMirror ? Array.from({length: Math.ceil(want / E4B.chunk)}, (_, k) => `${E4B.mirror}c${String(i * (E4B.part / E4B.chunk) + k).padStart(4, "0")}.bin`) : [E4B.url];
            try {
              for (const u of urls) {
                const ac = new AbortController(); let stall = setTimeout(() => ac.abort(), 60000); if (halted.aborted) throw new Error("paused"); halted.addEventListener("abort", () => ac.abort(), {once: true});
                try {
                  const r = await fetch(u, fromMirror ? {signal: ac.signal} : {headers: {Range: range(i)}, signal: ac.signal}); if (!(r.status === 206 || r.status === 200)) throw new Error("HTTP " + r.status);
                  const rd = r.body.getReader();
                  for (;;) { const {done, value} = await rd.read(); if (done) break; if (got + value.length > want) throw new Error("long part"); buf.set(value, got); got += value.length; inFlight[i] = got;
                    clearTimeout(stall); stall = setTimeout(() => ac.abort(), 60000); sayLive(); }
                } finally { clearTimeout(stall); }
              }
            } finally { delete inFlight[i]; }
            if (got !== want) throw new Error("short part");
            // only kept if it's exactly Google's part; one that isn't is fetched again, from the other server next
            if (!e4bSum(i) || (await devSha(buf)) !== e4bSum(i)) throw new Error("it didn't match the expected file");
            const b = new Blob([buf]);
            await cache.put(new Request(e4bKey(i)), new Response(b, {headers: {"Content-Length": String(b.size)}})); ok = true;
          } catch (e) {
            if (halted.aborted || devLs.get(E4B_ON) !== "1") { stop = true; return; }
            // (why, for the row in AI Features: no room left in the browser's storage is the usual reason it stops near the end)
            DEVAI.e4bErr = String((e && (e.name === "QuotaExceededError" ? "quota" : e.name === "AbortError" ? "stalled" : e.message)) || e).slice(0, 80);
            if (DEVAI.e4bErr === "quota") { stop = true; DEVAI.e4bFull = true; return; }
            // (a refused request is usually the download server saying "too many, slow down": wait properly before asking again)
            await new Promise(r => setTimeout(r, E4B.mirror ? [1000, 15000, 60000, 180000][t] : [15000, 60000, 180000][t] || 180000));
          }
        }
        if (!ok) { stop = true; return; }
        missing.splice(missing.indexOf(i), 1); say(1 - missing.length / e4bParts());
      };
      await Promise.all([0, 1, 2, 3].map(async () => { while (queue.length && !stop) await one(queue.shift()); }));
      if (stop && missing.length) { DEVAI.e4b = devLs.get(E4B_ON) !== "1" ? (DEVAI.e4b === "eligible" ? "eligible" : "paused") : DEVAI.e4bFull ? "full" : "waiting"; e4bPaint(); return; }
      // (every part is now one that matched: checked as it arrived, or by e4bCheckParts above)
      if (!missing.length) { devLs.set(E4B_OK, e4bMark()); await e4bReadyNow(true); }
    } catch (e) { DEVAI.e4b = "waiting"; }
    finally { e4bRunning = null; e4bAbort = null; }
  })();
  return e4bRunning;
}
// Ready: everything's downloaded. From then on it's the AI this computer uses
async function e4bReadyNow(fresh){
  const stub = window.__SB_TEST && window.__SB_E4B_STUB;
  if (stub && "ready" in stub) { if (!stub.ready) return false; }
  else if ((await e4bHave()) < 1) return false;
  // (a copy from before parts were checked: checked once here; a part that doesn't match is removed and downloaded again)
  else if (!e4bChecked() && !(await e4bCheckParts())) return false;
  devLs.set(E4B_READY, "1"); DEVAI.e4b = "ready"; DEVAI.e4bPct = 1; e4bOff = false;
  DEVAI.kind = "litert"; DEVAI.status = "available"; DEVAI.ctx = E4B.ctx; DEVAI.images = false; DEVAI.why = "";
  if (fresh) { try { toast("Studyboard's stronger free AI is ready on this computer. It's used from now on."); scheduleRender(); } catch (e) {} }
  return true;
}
// Asked once (and offered again in AI Features): a quiet note with a button, never a blocking question
async function e4bOffer(){
  const on = devLs.get(E4B_ON);
  if (on === "1") { if (DEVAI.e4b !== "ready") e4bDownload(); return; }
  // (asked on the Get Your Free AI Ready page, before setup, a first AI set, or an AI button; and offered in AI Features)
  return;
}
function e4bAgree(yes){ devLs.set(E4B_ON, yes ? "1" : "0"); if (yes) { DEVAI.e4b = "downloading"; e4bDownload(); try { toast("Downloading in the background. Keep using Studyboard; it switches over by itself when it's ready."); } catch (e) {} } else { DEVAI.e4b = "eligible"; } try { scheduleRender(); } catch (e) {} }
// Taking it off this computer (AI Features): the files go and the computer goes back to the AI it had
async function e4bRemove(){
  devLs.set(E4B_ON, "0"); devLs.set(E4B_READY, ""); devLs.set(E4B_OK, "");
  const D = e4bDesk(); if (D) { try { await D.remove(); } catch (e) {} } else { try { await caches.delete(E4B.cache); } catch (e) {} }
  e4bStop(); DEVAI.e4b = devLs.get(E4B_FAIL) === "big" ? "" : "eligible"; DEVAI.e4bPct = 0; DEVAI.kind = ""; DEVAI.status = ""; await devProbe();
}
// Decided once a page load, after the usual probe: is it here, can it be, and does the student want it
async function e4bCheck(){
  try {
    if (window.__SB_TEST && window.__SB_E4B_STUB && window.__SB_E4B_STUB.file) Object.assign(E4B, window.__SB_E4B_STUB.file);
    if (!(await e4bFits())) { DEVAI.e4b = ""; return; }
    // (it didn't fit last time: not used, but its row stays while its files are here, to remove them or try again)
    if (devLs.get(E4B_FAIL) === "big") { DEVAI.e4b = (await e4bHave()) > 0 ? "big" : ""; return; }
    if (await e4bReadyNow(false)) return;
    DEVAI.e4bPct = await e4bHave(); DEVAI.e4b = devLs.get(E4B_ON) === "1" ? "downloading" : DEVAI.e4bPct > 0 ? "paused" : "eligible";
    e4bOffer();
  } catch (e) {}
}
// AI Features: the stronger AI's row (download, progress, waiting for Wi-Fi, ready, remove)
// the row in AI Features, kept up to date while the sheet is open (the download runs while the student watches)
function e4bRow(){ return `<div id="e4bLive">${e4bRowIn()}</div>`; }
setInterval(() => { try { e4bPaint(); } catch (e) {} }, 1000);
// which AI answers, for AI Features' top box (kept current too: E4B can finish downloading while the sheet is open)
function aiDevName(){ const L = devLabel(), M = devModel(); return esc(L) + (M && !L.includes(M.replace(/^\S+ /, "")) ? ` (${esc(M)})` : ""); }
function e4bPaint(){
  const el = document.getElementById("e4bLive"); if (el) { const h = e4bRowIn(); if (el.innerHTML !== h) el.innerHTML = h; }
  const nm = document.getElementById("aiDevName"); if (nm) { const h = aiDevName(); if (nm.innerHTML !== h) nm.innerHTML = h; }
}
function e4bRowIn(){
  const st = DEVAI.e4b, pct = Math.round((DEVAI.e4bPct || 0) * 100); if (!st) return "";
  const box = (t, btn) => `<div class="ai-disclaimer ai-device" style="display:grid;gap:8px"><p style="margin:0">${t}</p>${btn ? `<div style="display:flex;gap:8px;flex-wrap:wrap">${btn}</div>` : ""}</div>`;
  const nm = `Google's ${E4B.name} (E4B)`;
  const REMOVE = `<button type="button" class="btn small" data-e4b="remove">Remove It</button>`, AGAIN = `<button type="button" class="btn small primary" data-e4b="again">Try Again</button>`;
  if (st === "big") return box(`<b>The stronger free AI didn't fit.</b> ${nm} needs more graphics memory than this computer had free, so Studyboard uses the AI it had. Its files (about ${E4B.gb} GB) are still here. Closing games or other heavy apps can make room.`, AGAIN + REMOVE);
  if (st === "ready" && e4bOff) return box(`<b>The stronger free AI didn't start this time.</b> Studyboard is using the AI it had for now, and tries ${nm} again next time you open Studyboard.`, AGAIN + REMOVE);
  if (st === "ready") return box(`<b>Stronger free AI is on.</b> ${nm} runs on this computer's graphics chip: private, free, and the AI Studyboard uses here.`, REMOVE);
  if (st === "eligible") return box(`<b>This computer can run a stronger free AI.</b> ${nm} follows instructions and explains things noticeably better. It downloads once in the background (about ${E4B.gb} GB, Wi-Fi only) while you keep working.`, `<button type="button" class="btn small primary" data-e4b="get">Download in the Background</button>`);
  if (st === "downloading") return box(`<b>Downloading the stronger free AI:</b> ${pct}%. Keep using Studyboard${e4bDesk() ? " (it carries on with the window closed)" : ""}; it switches over by itself when it's done.`, `<button type="button" class="btn small" data-e4b="stop">Pause</button><button type="button" class="btn small" data-e4b="cancel">Stop</button>`);
  if (st === "paused") return box(`<b>The stronger free AI is paused at ${pct}%.</b> Resume to download the rest, or Stop to remove what's downloaded so far.`, `<button type="button" class="btn small primary" data-e4b="get">Resume</button><button type="button" class="btn small" data-e4b="cancel">Stop</button>`);
  if (st === "waiting") return box(`<b>The stronger free AI is ${pct}% downloaded.</b> ${DEVAI.e4bErr ? `The last part didn't come through (${esc(DEVAI.e4bErr === "stalled" ? "the connection stalled" : DEVAI.e4bErr)}). Tap Try Now, or it tries again next time you open Studyboard.` : "It carries on when you're on Wi-Fi with Data Saver off."}`, `<button type="button" class="btn small" data-e4b="get">Try Now</button><button type="button" class="btn small" data-e4b="stop">Stop</button>`);
  if (st === "full") return box(`<b>Not enough free space for the stronger free AI.</b> It needs about ${E4B.gb} GB. Free some space, then try again.`, `<button type="button" class="btn small" data-e4b="get">Try Again</button>`);
  return "";
}
document.addEventListener("click", e => {
  const b = e.target.closest && e.target.closest("[data-e4b]"); if (!b) return;
  const a = b.dataset.e4b;
  if (a === "get") e4bAgree(true);
  else if (a === "stop") { devLs.set(E4B_ON, "0"); e4bHalt(); const D = e4bDesk(); if (D && D.pause) D.pause().catch(() => {}); DEVAI.e4b = "paused"; e4bPaint(); try { scheduleRender(); toast(`Paused at ${Math.round((DEVAI.e4bPct || 0) * 100)}%. Resume any time here.`); } catch (x) {} }
  // Stop: the download ends and what it saved of this model goes (nothing else: the model's own cache, or the app's own files for it)
  else if (a === "cancel") { devLs.set(E4B_ON, "0"); e4bHalt(); const D = e4bDesk(); if (D && D.pause) D.pause().catch(() => {}); b.disabled = true;
    Promise.race([e4bRunning || Promise.resolve(), new Promise(r => setTimeout(r, 4000))]).then(() => e4bRemove()).then(() => { try { scheduleRender(); toast("Stopped. What it downloaded was removed."); } catch (x) {} }); }
  else if (a === "again") { devLs.set(E4B_FAIL, ""); e4bOff = false; e4bReadyNow(false).then(ok => { try { e4bPaint(); scheduleRender(); toast(ok ? "Studyboard will use the stronger AI for your next question." : "Some of its files are missing. Download it again here."); } catch (x) {} if (!ok) e4bCheck(); }); }
  else if (a === "remove") e4bRemove().then(() => { try { scheduleRender(); toast("Removed. Studyboard uses the AI it had before."); } catch (x) {} });
});
/* Talking to the model: one worker, loaded on first use and let go after a few idle minutes (its graphics memory is freed) */
let e4bW = null, e4bLoad = null, e4bIdle = null, e4bSeq = 0;
const e4bWait = new Map();
// Loading E4B onto the graphics chip takes a while the first time after the page opens (it reads 3.3 GB): it starts as soon as
// the student goes to type to the AI, so the first answer doesn't wait on it, and the chat gives that first load extra time
let e4bLoaded = false, e4bOff = false;
// (vendor/ files are cached for a month: a new worker gets a new address)
// The answer's shape enforced by LiteRT-LM itself (a "respond" tool with constrained decoding): on once SBAITEST() has seen it work
// quickly on this computer's graphics chip; otherwise Studyboard asks for plain JSON and checks the shape itself
const E4B_TOOL = "studyboard:e4bTool";
// In the browser's console: await SBAITEST(). Times both ways on this computer, says which works, and keeps the better one.
window.SBAITEST = async () => {
  if (DEVAI.kind !== "litert") return "Gemma 4 E4B isn't the AI in use here (it's " + (devLabel() || "none") + ").";
  const out = {}, t0 = Date.now(); await e4bWorker(s => console.log(s)); out.loadSeconds = Math.round((Date.now() - t0) / 100) / 10;
  const schema = {type: "object", properties: {intent: {type: "string", enum: ["question", "add_task", "add_card", "cant"]}, title: {type: "string"}}, required: ["intent"]};
  const one = tool => new Promise(res => { const id = ++e4bSeq, t = Date.now(); let first = 0;
    const done = (ok, text) => { e4bWait.delete(id); res({ok, seconds: Math.round((Date.now() - t) / 100) / 10, firstWordSeconds: first ? Math.round((first - t) / 100) / 10 : null, text: String(text || "").slice(0, 200)}); };
    e4bWait.set(id, {ok: x => done(true, x), no: e => done(false, e && e.message), part(){ if (!first) first = Date.now(); }});
    setTimeout(() => { if (e4bWait.has(id)) { try { e4bW.postMessage({t: "cancel", id}); } catch (e) {} done(false, "no answer in 120 s"); } }, 120000);
    e4bW.postMessage({t: "ask", id, system: "Pick the intent of the student's message for their study planner.", text: "add essay draft due friday", schema, maxTokens: 60, temperature: 0, tool}); });
  out.plain = await one(false); out.tool = await one(true);
  const valid = x => { try { const d = aiParseJson(x.text); return !!d && ["question", "add_task", "add_card", "cant"].includes(d.intent); } catch (e) { return false; } };
  out.plainValid = out.plain.ok && valid(out.plain); out.toolValid = out.tool.ok && valid(out.tool);
  const useTool = out.toolValid && (!out.plainValid || out.tool.seconds <= out.plain.seconds * 1.5);
  devLs.set(E4B_TOOL, useTool ? "1" : "0"); out.using = useTool ? "constrained (tool)" : "plain JSON, checked by Studyboard";
  console.table({plain: out.plain, tool: out.tool}); return out;
};
const E4B_WORKER_V = "5", E4B_START_MS = 5 * 60000;   // (it usually starts within a minute)
function e4bWarm(){ if (DEVAI.kind === "litert" && DEVAI.e4b === "ready" && !e4bLoad) e4bWorker().then(() => { e4bRest(); }, () => {}); }
document.addEventListener("focusin", e => { try { if (e.target && e.target.matches && e.target.matches("#cptIn, .cp-ask-in, [data-ai-input]")) e4bWarm(); } catch (x) {} });
// reaching for anything AI (an AI button, AI Features): it starts loading too
["pointerover", "pointerdown"].forEach(ev => document.addEventListener(ev, e => { try { if (DEVAI.kind === "litert" && !e4bLoad && e.target && e.target.closest && e.target.closest('[data-act^="ai"], [data-act^="cpt"], [data-ai], .ai-btn, .ai-chip, #cptIn, .cp-ask-in')) e4bWarm(); } catch (x) {} }, {passive: true}));
// someone who used it this past week: loaded quietly a few seconds after Studyboard opens, so it's ready before they ask
const E4B_USED = "studyboard:e4bUsedAt";
setTimeout(() => { try { if (Date.now() - Number(devLs.get(E4B_USED) || 0) < 7 * 864e5 && document.visibilityState === "visible") e4bWarm(); } catch (x) {} }, 8000);
function e4bStop(){ clearTimeout(e4bIdle); try { e4bW && e4bW.terminate(); } catch (e) {} e4bW = null; e4bLoad = null; e4bLoaded = false; e4bWait.forEach(w => w.no(aiErr("device-failed", "Stopped."))); e4bWait.clear(); }
async function e4bModel(){
  if (window.__SB_TEST && window.__SB_E4B_STUB && window.__SB_E4B_STUB.model) return window.__SB_E4B_STUB.model;
  const D = e4bDesk(); if (D) return new URL("__ai-model/e4b.litertlm", location.href).href;
  const c = await caches.open(E4B.cache), blobs = [];
  for (let i = 0; i < e4bParts(); i++) { const r = await c.match(e4bKey(i)); if (!r) throw Object.assign(aiErr("device-failed", "Part of the AI is missing. It's downloading again."), {missing: true}); blobs.push(await r.blob()); }
  return new Blob(blobs);
}
function e4bWorker(onStatus){
  clearTimeout(e4bIdle);
  if (e4bLoad) return e4bLoad;
  e4bLoad = (async () => {
    const stub = window.__SB_TEST && window.__SB_E4B_STUB;
    e4bW = stub && stub.worker ? stub.worker() : new Worker(new URL(E4B.dir + "worker.js?v=" + E4B_WORKER_V, location.href).href);
    e4bW.onmessage = e => { const m = e.data || {}, w = e4bWait.get(m.id); if (!w) return; if (m.t === "partial") w.part(m.n, m.text); else { e4bWait.delete(m.id); if (m.t === "done" || m.t === "loaded") w.ok(m.text); else w.no(Object.assign(aiErr("device-failed", "Studyboard's on-device AI couldn't answer that. Try again."), {detail: String(m.message || "").slice(0, 300)})); } };
    // (the worker itself didn't load, offline after an update say: the start fails at once instead of waiting for ever)
    e4bW.onerror = e => { const w = e4bWait.get(0); if (w) { e4bWait.delete(0); w.no(Object.assign(aiErr("device-failed", "Studyboard's on-device AI couldn't start."), {detail: String((e && e.message) || "its worker didn't load").slice(0, 300)})); } };
    if (onStatus) onStatus("Starting Studyboard's on-device AI… The first time after opening Studyboard takes up to a minute.");
    const model = await e4bModel(), wasm = [new URL(E4B.dir + "wasm", location.href).href];
    let late = null;
    try { await new Promise((ok, no) => { e4bWait.set(0, {ok, no, part(){}}); late = setTimeout(() => no(Object.assign(aiErr("device-failed", "Studyboard's on-device AI took too long to start."), {detail: "not loaded after 5 minutes"})), E4B_START_MS); e4bW.postMessage({t: "load", id: 0, model, wasm, ctx: E4B.ctx}); }); }
    finally { clearTimeout(late); }
    e4bLoaded = true;
  })().catch(e => { e4bStop(); throw e; });
  // "loaded" answers with id 0 too
  return e4bLoad;
}
function e4bRest(){ clearTimeout(e4bIdle); e4bIdle = setTimeout(() => { if (!e4bWait.size) e4bStop(); }, 20 * 60000); }
// the "answer" (or "text") field of a JSON reply that's still being written
function devLiveAnswer(t){
  const m = /"(?:answer|text|reply)"\s*:\s*"((?:[^"\\]|\\.)*)/.exec(String(t || "")); if (!m) return "";
  let v = m[1].replace(/\\$/, ""); try { v = JSON.parse('"' + v + '"'); } catch (e) { v = v.replace(/\\n/g, "\n").replace(/\\"/g, '"'); }
  return v.trim().length > 12 ? v : "";
}
async function devLite({sys, parts, json, out, temperature, signal, onStatus, onPartial}){
  const L = devLabel();
  // (Stop works while it's starting too: the start itself carries on, for the next question)
  let halt = null;
  try { await Promise.race([e4bWorker(onStatus), new Promise((_, no) => { if (signal) { halt = () => no(aiErr("aborted", "Stopped.")); if (signal.aborted) halt(); else signal.addEventListener("abort", halt, {once: true}); } })]); }
  catch (e) {
    if (e && e.code === "aborted") { e4bRest(); throw e; }   // (put away after a while if no other question comes)
    // part of the download went missing (the browser cleared some of it): it's fetched again, and the AI it had is used meanwhile
    if (e && e.missing) { devLs.set(E4B_READY, ""); DEVAI.e4b = "downloading"; DEVAI.kind = ""; DEVAI.status = ""; await devProbe(); e4bDownload(); throw e; }
    // its graphics chip can't hold it: back to the AI it had, until Try Again in AI Features. Any other failed start (a lost connection
    // while its engine was being fetched) is for this visit only (devRun)
    const why = String((e && (e.detail || e.message)) || e).slice(0, 300), big = webTooBig({message: why});
    if (big) { devLs.set(E4B_FAIL, "big"); devLs.set(E4B_READY, ""); DEVAI.e4b = "big"; }
    throw Object.assign(aiErr("device-failed", `${L} couldn't start on this computer. Studyboard switched back to the AI it had; try again.`), {detail: why, big});
  } finally { if (halt) signal.removeEventListener("abort", halt); }
  // E4B can reason a little before it answers: asked to, it checks itself against what it was given
  sys = String(sys) + "\n\nBefore you answer: read the request and everything given with it carefully, work out exactly what is being asked, and check every fact you use against what you were given (for the student's own work, dates, marks and files, use only that). Then answer exactly what was asked, completely and accurately.";
  const o2 = Math.min(out, 2000), room = () => Math.max(800, E4B.ctx - devTokens(sys) - o2 - devTokens(JSON.stringify(json)) - 300);
  const truncated = devFit(parts, room());
  const text = parts.filter(p => p.text != null).map(p => p.text).join("\n\n"), id = ++e4bSeq, t0 = Date.now();
  let last = Date.now(), dog = null, any = false;
  try {
    const askOnce = (id, tool) => new Promise((ok, no) => {
      e4bWait.set(id, {ok, no, part(n, txt){ last = Date.now(); any = true;
        // the answer as it's written: the "answer" field of the JSON so far, shown live
        const live = onPartial && txt ? devLiveAnswer(txt) : "";
        if (live) onPartial(live); else if (onStatus) onStatus(`${L} is writing… ${Math.max(1, Math.round(n / 6))} words so far (${Math.round((Date.now() - t0) / 1000)}s)`); }});
      const stop = () => { try { e4bW.postMessage({t: "cancel", id}); } catch (e) {} e4bWait.delete(id); no(aiErr("aborted", "Stopped.")); };
      if (signal) signal.addEventListener("abort", stop, {once: true});
      // nothing new for 30 seconds once it's writing (90 before the first words: a slower graphics chip reads a long request first),
      // or 4 minutes in all: stopped, not waited on forever
      dog = setInterval(() => { if (Date.now() - last > (any ? 30000 : 90000) || Date.now() - t0 > DEV_MAX_MS + 60000) { try { e4bW.postMessage({t: "cancel", id}); } catch (e) {} e4bWait.delete(id); no(Object.assign(aiErr("device-stall", `${L} stopped answering.`), {wrote: any})); } }, 1000);
      e4bW.postMessage({t: "ask", id, system: sys, text, schema: json, maxTokens: o2, temperature, tool});
    });
    const toolFirst = devLs.get(E4B_TOOL) === "1";
    const raw1 = await askOnce(id, toolFirst);
    let data = aiParseJson(raw1);
    if (data == null || typeof data !== "object") console.warn("on-device answer not JSON:", String(raw1 || "").slice(0, 400));
    // an answer it couldn't read: asked once more with its output held to the JSON shape (slower to start, but always readable)
    if ((data == null || typeof data !== "object") && !toolFirst && !(signal && signal.aborted)) {
      clearInterval(dog); last = Date.now(); any = false;
      if (onStatus) onStatus(`${L} is trying again…`);
      try { data = aiParseJson(await askOnce(++e4bSeq, true)); } catch (e) { if (e && e.code === "aborted") throw e; data = null; }
    }
    if (data == null || typeof data !== "object") throw aiErr("bad", `${L} sent back something Studyboard couldn't read. Try again.`);
    try { devLs.set(E4B_USED, String(Date.now())); } catch (x) {}
    return {data, model: "gemma-4-e4b", provider: "device", truncated};
  } finally { clearInterval(dog); e4bRest(); }
}
/* ---------- Getting the free AI ready first ----------
   One friendly page, before Set Up Your Semester and before the first Create with AI: the AI that runs on this computer starts
   downloading from that tap, in the background, while the student finishes setting up, so it's ready by the time they need it.
   Whichever this computer gets: Gemma 4 E4B (16 GB or more), else Chrome's (or Edge's) built-in AI, else Gemma 4 E2B. Asked once;
   not shown when the AI is ready already, with a key or Studyboard AI Pro, or where none can run. */
const AI_READY_ASKED = "studyboard:aiReadyAsked";
function aiReadyWhich(){
  try {
    if (!devAllowed() || (devLs.get(AI_READY_ASKED) && !aiReadyWhich.again) || (window.__SB_TEST && !window.__SB_AI_READY_TEST)) return null;
    // (not with a key or Studyboard AI Pro: those don't need anything downloaded)
    const c = aiCfg(); if (c.provider !== "device" && c.key && !(aiReadyWhich.end && c.provider === "studyboard")) return null;
  } catch (e) { return null; }
  // (an AI already on this computer, found by its files: nothing to get ready here; the stronger one stays on offer in AI Features)
  if (DEVAI.status === "available" || DEVAI.e4b === "ready" || DEVAI.e4b === "downloading") return null;
  // the free weeks with Studyboard AI Pro's taste: nothing to download now; it's offered when they end (10-plan.js trialEndPop)
  if (!aiReadyWhich.end && typeof aiTasteAhead === "function" && aiTasteAhead()) return null;
  if (DEVAI.e4b === "eligible" && devLs.get(E4B_ON) !== "0") return {kind: "e4b", gb: E4B.gb};
  if (DEVAI.kind === "chrome" && ["downloadable", "downloading"].includes(DEVAI.status)) return {kind: "chrome"};
  if (DEVAI.kind === "webllm" && ["downloadable", "declined"].includes(DEVAI.status) && DEVAI.web) return {kind: "webllm", gb: DEVAI.web.gb};
  return null;
}
// A pill at the bottom with the progress, like Chrome's own
function aiReadyPill(p, label){
  let el = document.getElementById("aiReadyPill");
  if (p == null || p >= 1) { if (el) pillSet(el, false, () => el.remove()); return; }
  if (!el) { el = document.createElement("div"); el.id = "aiReadyPill"; el.className = "toast sync-pill"; el.setAttribute("role", "status"); el.setAttribute("aria-live", "polite"); }
  el.textContent = `${label} is getting ready in the background${p > 0 ? `: ${Math.round(p * 100)}%` : "…"} Keep going, nothing waits on it.`;
  pillSet(el, true);
}
function aiReadyStart(w){
  if (w.kind === "e4b") { e4bAgree(true); return; }
  if (w.kind === "chrome") { devWarm(); return; }
  if (w.kind === "webllm") {
    devLs.set(WEB_DECLINED, ""); DEVAI.status = "downloadable";
    // loading it once downloads it; the first AI request then finds it ready (and doesn't ask again)
    webEngine(m => { const x = /(\d+)%/.exec(String(m || "")); aiReadyPill(x ? Number(x[1]) / 100 : 0, "Studyboard's free AI"); })
      .then(() => { aiReadyPill(null); webRest(); try { toast("Studyboard's free AI is ready on this computer."); scheduleRender(); } catch (e) {} }, () => aiReadyPill(null));
  }
}
// Shows the page and returns true (then() runs after the student picks); false when there's nothing to get ready
function aiReadyFirst(then){
  const w = aiReadyWhich(); if (!w) return false;
  // (closed with ✕ counts as Not Now)
  devLs.set(AI_READY_ASKED, "no"); window.__SB_E4B_ASKED = true;
  const size = w.gb ? `about ${w.gb} GB` : "a one-time download", where = w.kind === "chrome" ? `${devBrowser()} downloads it` : "Studyboard downloads it";
  openSheet(`<form class="sheet ai-ready-sheet">${typeof bandHead === "function" ? bandHead("Get Your Free AI Ready", AI_ICON, "var(--accent-band,var(--accent))", "") : `<div class="sheet-head"><h2>Get Your Free AI Ready</h2></div>`}
    <div class="sheet-body">
      <p style="margin:0">Studyboard comes with a free AI helper that runs right on this computer: private, nothing to sign up for, and nothing you add leaves your computer.</p>
      <ul class="ai-ready-list">
        <li>Makes flashcards and practice quizzes from your notes and slides</li>
        <li>Answers questions about your classes, notes and deadlines</li>
        <li>Adds and changes tasks, timers and notes when you ask</li>
      </ul>
      <p class="mini" style="margin:0">${where} once, in the background (${size}, best on Wi-Fi), while you keep setting things up. You can change this any time in Settings, AI Features.</p>
    </div>
    <div class="sheet-foot"><span class="spacer"></span><button type="button" class="btn" data-ready="no">Not Now</button><button type="button" class="btn primary" data-ready="yes">Get It Ready</button></div>
  </form>`);
  const go = yes => { devLs.set(AI_READY_ASKED, yes ? "1" : "no"); if (yes) aiReadyStart(w); else if (w.kind === "e4b") devLs.set(E4B_ON, ""); try { dlg.close(); } catch (e) {} setTimeout(() => { try { then && then(); } catch (e) { console.warn(e); } }, 60); };
  // (the download starts inside the tap itself: Chrome only starts its model's download from a tap)
  dlg.querySelector('[data-ready="yes"]').addEventListener("click", () => go(true));
  dlg.querySelector('[data-ready="no"]').addEventListener("click", () => go(false));
  return true;
}
// Said Not Now on that page: offered once more, as one line, on the setup's last step ("Here is your week"), when the student has
// just seen their semester come together. Never again after that.
function aiReadyLine(){
  // (kept while this step is open: the step redraws as the student changes things)
  if (!(devLs.get(AI_READY_ASKED) === "no" || (devLs.get(AI_READY_ASKED) === "again" && window.__sbReadyLine))) return "";
  aiReadyWhich.again = true; let w; try { w = aiReadyWhich(); } finally { aiReadyWhich.again = false; }
  if (!w) return "";
  devLs.set(AI_READY_ASKED, "again"); window.__sbReadyLine = true;
  return `<p class="sem-lead ai-ready-line">${AI_ICON}<span>Want the free AI helper ready for studying this week? It gets set up in the background${w.gb ? ` (about ${w.gb} GB, best on Wi-Fi)` : ""}.</span><button type="button" class="btn small primary" data-ready-line>Get It Ready</button></p>`;
}
document.addEventListener("click", e => {
  const b = e.target.closest && e.target.closest("[data-ready-line]"); if (!b) return;
  aiReadyWhich.again = true; let w; try { devLs.set(AI_READY_ASKED, ""); w = aiReadyWhich(); } finally { aiReadyWhich.again = false; devLs.set(AI_READY_ASKED, "1"); }
  if (w) aiReadyStart(w);
  window.__sbReadyLine = false;
  const line = b.closest(".ai-ready-line"); if (line) line.innerHTML = `${AI_ICON}<span>Getting it ready in the background. It's there when you need it.</span>`;
});
/* Someone using Studyboard with no AI working yet (no key, no Studyboard AI Pro, nothing on the computer): the first AI button they tap
   shows Get Your Free AI Ready, and then does what it was tapped for. Once only, like the page itself. Someone whose AI already
   works isn't interrupted (a stronger one is offered in AI Features). */
const aiWorksNow = () => { try { if (DEVAI.status === "available") return true; if (typeof aiProAvail === "function" && aiProAvail()) return true; const c = aiCfg(); return !!(c.key && c.provider !== "device"); } catch (e) { return true; } };
document.addEventListener("click", e => {
  if (!e.isTrusted) return;
  const el = e.target && e.target.closest && e.target.closest("[data-act]"); if (!el) return;
  const act = el.dataset.act || ""; if (!DEV_AI_ACT.test(act) || /^ai-setup$|^ai-(quiz|answer|next|submit|up|down|override|pick)/.test(act)) return;
  if (aiWorksNow() || !aiReadyWhich()) return;
  e.preventDefault(); e.stopImmediatePropagation();
  // (clicked again afterwards by the app itself, so this doesn't catch it twice)
  aiReadyFirst(() => { try { el.isConnected && el.click(); } catch (x) {} });
}, true);
/* One Chrome session per set of instructions, kept for three minutes and copied (clone) for each request: the long
   instructions and examples are read once, not again for every part of the notes (on a laptop running the model on its processor
   that reading takes several seconds a request). Each copy is thrown away after its answer, so requests never see each other. */
const devBase = new Map();
/* How settled the wording is. Chrome's and Edge's built-in model takes no temperature from a web page (that's for extensions only):
   it takes a samplingMode, where the browser offers it. Without one, everything runs at "balanced", the same setting for picking an
   intent or copying a fact onto a card as for telling a joke. So what each request asks for (0 for routing, low for cards, higher for
   chat) is passed on as the nearest mode. A browser without the option ignores it: found out from the first session, then left off. */
let devSampling = null;
const devMode = t => { t = t == null ? 0.3 : Number(t); return t <= 0.15 ? "most-predictable" : t <= 0.45 ? "predictable" : t <= 0.6 ? "slightly-predictable" : "balanced"; };
async function devCreate(sys, pics, signal, temperature){
  const base = Object.assign(devOpts(pics), {initialPrompts: [{role: "system", content: sys}]}, signal ? {signal} : {});
  if (devSampling === false) return self.LanguageModel.create(base);
  let s;
  try { s = await self.LanguageModel.create(Object.assign({samplingMode: devMode(temperature)}, base)); }
  catch (e) { if (signal && signal.aborted) throw e; devSampling = false; return self.LanguageModel.create(base); }
  if (devSampling == null) devSampling = !!s && "samplingMode" in s;
  return s;
}
async function devSession(sys, pics, signal, temperature){
  const key = (pics ? "p:" : "t:") + (devSampling ? devMode(temperature) + "|" : "") + sys, make = () => devCreate(sys, pics, null, temperature);
  let b = devBase.get(key);
  if (!b) {
    b = {p: make()}; devBase.set(key, b); b.p.catch(() => devBase.delete(key));
    while (devBase.size > 3) { const [k, v] = devBase.entries().next().value; devBase.delete(k); clearTimeout(v.t); v.p.then(x => x.destroy()).catch(() => {}); }
  }
  clearTimeout(b.t); b.t = setTimeout(() => { if (devBase.get(key) === b) devBase.delete(key); b.p.then(x => x.destroy()).catch(() => {}); }, 180000);
  const base = await b.p;
  if (typeof base.clone === "function") { try { return await base.clone({signal}); } catch (e) { if (signal && signal.aborted) throw e; } }
  return devCreate(sys, pics, signal, temperature);
}
// The answer as it's written, so the student sees it moving ("Writing… 120 words so far") instead of a frozen status. Chrome has
// sent each piece on its own (newer) or the whole answer so far (older): both are handled
// A stall (nothing new for DEV_STALL_MS, or the whole answer past DEV_MAX_MS) stops the request instead of waiting forever
// (the first words get longer: a laptop running the model on its processor can read a big part of the notes for half a minute first)
const DEV_STALL_MS = () => (window.__SB_TEST && window.__SB_STALL_MS) || 20000, DEV_FIRST_MS = () => (window.__SB_TEST && window.__SB_STALL_MS) || 60000, DEV_MAX_MS = 180000;
// onPartial: the "answer" field as far as it's written, so a chat shows the reply as it comes
const devPartial = t => { const m = /"answer"\s*:\s*"((?:[^"\\]|\\.)*)/.exec(t); if (!m) return ""; try { return JSON.parse('"' + m[1].replace(/\\$/, "") + '"'); } catch (e) { return m[1].replace(/\\n/g, "\n").replace(/\\"/g, '"'); } };
// A small model can get stuck mid-answer: writing only spaces and line breaks, or the same few characters over and over. That counts
// as a stall too (progress is new non-space text that isn't a loop), and whatever complete items it wrote before are kept.
const devLooping = t => { const x = t.replace(/\s+/g, "").slice(-480); if (x.length < 240) return false;
  for (let p = 1; p <= 80; p++) { const reps = Math.floor(x.length / p); if (reps < 6) break; const u = x.slice(-p); let k = 1; while (k < reps && x.slice(-(k + 1) * p, -k * p) === u) k++; if (k >= 6 && k * p >= 240) return true; }
  return false; };
const devSalvage = t => { const d = aiRepairJson(t); return d && typeof d === "object" && Object.values(d).some(v => Array.isArray(v) && v.length) ? t : null; };
async function devStream(s, content, json, signal, onStatus, onPartial){
  let text = "", last = 0, lastChunk = Date.now(), any = false, ink = 0; const t0 = Date.now(), ac = new AbortController();
  const stop = () => ac.abort(); if (signal) signal.addEventListener("abort", stop, {once: true});
  // the watchdog wins the race even if the stream ignores being stopped
  let stalled; const stall = new Promise(r => { stalled = r; });
  const dog = setInterval(() => { if (Date.now() - lastChunk > (any ? DEV_STALL_MS() : DEV_FIRST_MS()) || Date.now() - t0 > DEV_MAX_MS) { ac.abort(); stalled({stall: true}); } }, 500);
  try {
    const stream = s.promptStreaming([{role: "user", content}], {responseConstraint: json, signal: ac.signal}), it = stream[Symbol.asyncIterator]();
    for (;;) {
      const step = await Promise.race([it.next(), stall]);
      if (step.stall) { try { it.return && it.return(); } catch (e) {} const got = devSalvage(text); if (got) return got; throw aiErr("device-stall", `${devLabel()} stopped answering.`); }
      if (step.done) break;
      const chunk = step.value;
      const c = String(chunk == null ? "" : chunk);
      text = c.startsWith(text) && text ? c : text + c;
      // only new words count as progress; a loop ends the answer at once, keeping the complete items before it
      const n = text.replace(/\s+/g, "").length;
      if (n > ink) { ink = n; if (devLooping(text)) { ac.abort(); try { it.return && it.return(); } catch (e) {} const got = devSalvage(text); if (got) return got; throw aiErr("device-stall", `${devLabel()} stopped answering.`); } lastChunk = Date.now(); any = true; }
      if (Date.now() - last > 150) { last = Date.now();
        if (onPartial) { const a = devPartial(text); if (a) onPartial(a); }
        if (onStatus) { const w = (text.replace(/"[a-zA-Z]+"\s*:/g, " ").match(/[A-Za-z0-9\u00C0-\uFFFF]+/g) || []).length; onStatus(`${devLabel()} is writing… ${w} word${w === 1 ? "" : "s"} so far (${Math.round((Date.now() - t0) / 1000)}s)`); } }
    }
    return text;
  } catch (e) {
    if (signal && signal.aborted) throw e;
    if (e && e.code === "device-stall") throw e;
    if (ac.signal.aborted) { const got = devSalvage(text); if (got) return got; throw aiErr("device-stall", `${devLabel()} stopped answering.`); }
    throw e;
  } finally { clearInterval(dog); if (signal) signal.removeEventListener("abort", stop); }
}
/* Getting the model ready ahead of time: when a screen that makes something with AI opens (Flashcards, Photo to Note), the model
   loads while the student picks files, instead of after they press Create; that first load is most of the wait the first time.
   With the instructions it will use (sys), they're read now too. Nothing is downloaded: only a model already on the computer. */
function devPrewarm(sys){
  try {
    if (!devAllowed() || aiCfg().provider !== "device" || DEVAI.status !== "available") return;
    // (the instructions exactly as aiCall sends them: the student's area of study and the copying rule added, then the device's tail)
    if (sys) { try { if (window.SBAREA) sys = SBAREA.aiSystem(sys); } catch (e) {} sys = aiCopyRule(sys, "cards"); }
    if (DEVAI.kind === "chrome") { if (sys) devSession(String(sys) + DEV_TAIL, false).then(x => x.destroy(), () => {}); else self.LanguageModel.create(devOpts(false)).then(x => setTimeout(() => { try { x.destroy(); } catch (e) {} }, 60000), () => {}); }
    else if (DEVAI.kind === "webllm") webEngine().then(() => webRest(), () => {});
    else if (DEVAI.kind === "litert") e4bWorker().then(() => e4bRest(), () => {});
  } catch (e) {}
}
/* Before Chrome's (or Edge's) one-time download: a short question, from the first AI button. Yes starts the download in the
   background (the message at the bottom shows its progress) and the request carries on once it's ready; remembered after that. */
const DEV_OK = "studyboard:devAIOk";
function devAsk(){
  return new Promise(done => {
    const edge = devBrowser() === "Edge", who = edge ? "Microsoft's AI built into Edge" : "Google's AI built into Chrome";
    const d = document.createElement("dialog"); d.className = "ai-consent dev-ai-ask"; d.setAttribute("aria-labelledby", "devAskT");
    d.innerHTML = `<div class="sheet"><div class="sheet-head"><h2 id="devAskT">Turn On Free AI?</h2></div>
      <div class="sheet-body"><p style="margin:0">Studyboard uses ${who}. ${edge ? "Edge" : "Chrome"} downloads it once, in the background. It's free and private: what you add stays on this computer.</p></div>
      <div class="sheet-foot"><span class="spacer"></span><button type="button" class="btn" data-no>Not Now</button><button type="button" class="btn primary" data-yes>Turn On</button></div></div>`;
    const fin = v => { try { d.close(); } catch (e) {} d.remove(); done(v); };
    d.addEventListener("cancel", e => { e.preventDefault(); fin(null); });
    // the download starts inside the click itself: Chrome only allows it from a tap
    d.querySelector("[data-yes]").addEventListener("click", () => { devLs.set(DEV_OK, "1"); const w = devWarm(); fin(w || null); });
    d.querySelector("[data-no]").addEventListener("click", () => fin(null));
    document.body.appendChild(d); d.showModal();
    setTimeout(() => { const b = d.querySelector("[data-yes]"); if (b) b.focus(); }, 30);
  });
}
async function devChrome({sys, parts, json, out, temperature, signal, onStatus, onPartial, auto, pics}){
  const L = devLabel();
  if (DEVAI.status !== "available") {
    if (auto) throw aiErr("auto-off", `${L} isn't ready yet.`);
    // (a student who had it before, until Chrome removed it, already said yes)
    let w = devLs.get(DEV_OK) || devLs.get(DEV_HAD) ? devWarm() : null;
    // just said Not Now (the quiz after the cards, the next part): not asked again in the same go
    if (!w && !DEVAI.warm && Date.now() - (DEVAI.notNow || 0) < 90000) throw aiErr("no-consent", `${L} wasn't turned on. You can turn it on any time from an AI button, or add a free key in Settings, AI Features.`);
    if (!w && !DEVAI.warm) {
      w = await devAsk();
      if (!w && !devLs.get(DEV_OK)) DEVAI.notNow = Date.now();
      if (!w && !devLs.get(DEV_OK) && !DEVAI.warm) throw aiErr("no-consent", `${L} wasn't turned on. You can turn it on any time from an AI button, or add a free key in Settings, AI Features.`);
    }
    w = w || DEVAI.warm;
    if (!w) throw aiErr("device-tap", `${L} needs a one-time download first. Tap the button again to start it.`);
    const tick = () => onStatus && onStatus(`${DEVAI.why === "removed" ? `Chrome removed ${L} to free up disk space, so it's downloading again` : `Getting ${L} ready on this computer (one time only)`}${DEVAI.progress ? `: ${Math.round(DEVAI.progress * 100)}%` : "…"}`);
    tick(); const iv = setInterval(tick, 1000);
    try { if (!(await w)) { await devProbe(); throw aiErr("device-failed", DEVAI.why === "removed-full" || DEVAI.why === "cant" ? devWhyText() : `${L} couldn't finish downloading. Check your connection and that there's at least 22 GB free, then try again.`); } } finally { clearInterval(iv); }
  }
  let s;
  try { s = await devSession(sys, pics, signal, temperature); }
  catch (e) { if (signal && signal.aborted) throw aiErr("aborted", "Stopped."); devProbe(); throw Object.assign(aiErr("device-failed", `${L} couldn't start. Try again in a moment.`), {detail: String(e && e.message || e)}); }
  try {
    const content = () => parts.map(p => p.inline_data ? {type: "image", value: devBlob(p.inline_data.data, p.inline_data.mime_type)} : {type: "text", value: p.text});
    const room = () => Math.max(800, (Number(s.contextWindow || s.inputQuota) || 6000) - (Number(s.contextUsage || s.inputUsage) || devTokens(sys)) - out - devTokens(JSON.stringify(json)) - (pics ? 300 : 0));
    let truncated = devFit(parts, room());
    for (let tries = 0; ; tries++) {
      try {
        // every request is streamed with the stall watchdog (not only ones showing progress): one stuck request would otherwise hold up
        // every request after it, since they go one at a time
        const text = typeof s.promptStreaming === "function" ? await devStream(s, content(), json, signal, onStatus, onPartial)
          : await Promise.race([s.prompt([{role: "user", content: content()}], {responseConstraint: json, signal}), new Promise((_, no) => setTimeout(() => no(aiErr("device-stall", `${L} stopped answering.`)), DEV_MAX_MS))]);
        const data = aiParseJson(text);
        if (data == null || typeof data !== "object") throw aiErr("bad", `${L} sent back something Studyboard couldn't read. Try again.`);
        return {data, model: "chrome-built-in", provider: "device", truncated};
      } catch (e) {
        if (signal && signal.aborted) throw aiErr("aborted", "Stopped.");
        // too long after all: cut a third more and try again
        if (e && (e.name === "QuotaExceededError" || /quota|too large|context/i.test(e.message || "")) && tries < 2) { truncated = devFit(parts, Math.floor(room() * (0.66 - tries * 0.2))) || truncated; continue; }
        // stalled: once more, on a fresh session (not a copy), before giving up on this request
        if (e && e.code === "device-stall" && tries < 1) { try { s.destroy(); } catch (x) {} s = await devCreate(sys, pics, signal, temperature); continue; }
        if (e && e.code) throw e;
        throw Object.assign(aiErr(/NotSupported|language/i.test((e && e.name) + (e && e.message)) ? "device-lang" : "device-failed", /NotSupported|language/i.test((e && e.name) + (e && e.message)) ? `${L} doesn't read this language yet.` : `${L} couldn't answer that. Try again.`), {detail: String(e && e.message || e)});
      }
    }
  } finally { try { s.destroy(); } catch (e) {} }
}
/* Apple Intelligence in the iPhone app (ios-wrapper/native/StudyboardOnDeviceAI.swift). How it's used, as Apple's model works best:
   - one complete request at a time on a fresh session, with the instructions kept short and the answer guided by the schema
     (the model can only write that shape), so nothing has to be parsed back out of loose text;
   - the model loaded ahead of the first question (prewarm) whenever the app is open, so the first answer starts at once;
   - the answer streamed as it's written (plugin version 2), so a chat shows the reply growing instead of a long wait;
   - pictures seen by the model itself on iOS 27 (a diagram with no words); words in a photo are still read by Vision first,
     which is exact and costs the model's small memory nothing;
   - a request too long for the phone's own model (its memory is 4,096 tokens on iOS 26 and 8,192 on iOS 27) goes to Apple's
     cloud model (Private Cloud Compute, 32,768) when this build may use it (devAppleCloud), instead of being cut down;
     Apple gives each person a daily allowance there, and when it's used up the phone's own model answers, cut to fit.
   - Stop cancels the request on the phone too. */
let devWarmAt = 0;
function devAppleWarm(){
  const N = devNative();
  if (!N || DEVAI.kind !== "apple" || DEVAI.status !== "available" || (DEVAI.api || 1) < 2 || typeof N.prewarm !== "function" || Date.now() - devWarmAt < 60000) return;
  devWarmAt = Date.now(); try { Promise.resolve(N.prewarm({})).catch(() => {}); } catch (e) {}
}
// Apple's cloud model: only in a build with the Private Cloud Compute entitlement (the plugin says "available" only then), only
// while the app_flags switch apple_cloud is on (off unless it's set to true), and not once today's allowance is used up
const devAppleCloud = () => !!(DEVAI.cloud && DEVAI.cloud.quota !== "out" && window.SBFLAGS && typeof SBFLAGS.on === "function" && SBFLAGS.on("apple_cloud"));
let devAppleSeq = 0;
async function devApple({sys, parts, json, out, temperature, signal, auto, onPartial}){
  const N = devNative(), L = devLabel();
  if (!N) throw aiErr("device-failed", `${L} isn't available.`);
  if (DEVAI.status !== "available") { await devProbe(); if (DEVAI.status !== "available") throw aiErr(auto ? "auto-off" : "device-failed", DEVAI.status === "downloading" ? `${L} is still getting ready on this device. Try again in a few minutes.` : `${L} isn't turned on. Turn on Apple Intelligence in Settings, then try again.`); }
  const v2 = (DEVAI.api || 1) >= 2;
  // The context holds the instructions, the request and the answer together
  const room = ctx => Math.max(500, ctx - devTokens(sys) - out - Math.ceil(devTokens(JSON.stringify(json)) * 0.6) - 150);
  const need = parts.filter(p => p && typeof p.text === "string").reduce((n, p) => n + devTokens(p.text), 0);
  // too long for the phone's own model: Apple's cloud model if it may be used (and the request fits there)
  let engine = need > room(DEVAI.ctx) && devAppleCloud() && !auto ? "cloud" : "device";
  const ctxNow = () => engine === "cloud" ? DEVAI.cloud.ctx : DEVAI.ctx;
  let truncated = devFit(parts, room(ctxNow()));
  // pictures only where the model can see them (devReadParts already turned words in pictures into text)
  const images = DEVAI.images ? parts.filter(p => p && p.inline_data && /^image\//.test(p.inline_data.mime_type || "")).map(p => p.inline_data.data) : [];
  for (let tries = 0; ; tries++) {
    if (signal && signal.aborted) throw aiErr("aborted", "Stopped.");
    const prompt = parts.filter(p => p.text != null).map(p => p.text).join("\n\n"), id = "sb" + Date.now().toString(36) + "-" + (++devAppleSeq);
    let r, sub = null, onAbort = null, dog = null;
    try {
      if (v2 && onPartial && typeof N.addListener === "function") {
        sub = await Promise.resolve(N.addListener("partial", ev => { if (ev && ev.id === id) { const a = devPartial(String(ev.json || ev.text || "")); if (a) onPartial(a); } })).catch(() => null);
      }
      const ask = N.generate({id, system: sys, prompt, schema: json, temperature: temperature == null ? 0.3 : Math.min(0.7, temperature), maxTokens: out, images, engine, stream: !!sub});
      const stops = [];
      if (signal) stops.push(new Promise((_, no) => { onAbort = () => no(aiErr("aborted", "Stopped.")); signal.addEventListener("abort", onAbort, {once: true}); }));
      // an answer that never comes back doesn't hold every other AI request behind it
      stops.push(new Promise((_, no) => { dog = setTimeout(() => no(aiErr("device-stall", `${L} stopped answering.`)), DEV_MAX_MS); }));
      try { r = await Promise.race([ask].concat(stops)); }
      catch (e) { if (v2 && typeof N.cancel === "function") { try { Promise.resolve(N.cancel({id})).catch(() => {}); } catch (x) {} } throw e; }
    } catch (e) {
      if (e && (e.code === "aborted" || e.code === "device-stall")) throw e;
      const code = String((e && (e.code || e.message)) || "");
      // Apple's cloud model: today's allowance used up (or it couldn't be reached): the phone's own model answers this one, cut to fit
      if (engine === "cloud" && /quota|limit|network|offline|cloud|unavailable/i.test(code)) {
        if (/quota|limit/i.test(code) && DEVAI.cloud) DEVAI.cloud.quota = "out";
        engine = "device"; truncated = devFit(parts, room(ctxNow())) || truncated; continue;
      }
      if (/context/i.test(code) && tries < 2) { truncated = devFit(parts, Math.floor(room(ctxNow()) * (0.66 - tries * 0.2))) || truncated; continue; }
      if (/guardrail|refus/i.test(code)) throw aiErr("device-refused", `${L} wouldn't answer that. Try rewording it.`);
      if (/language|locale/i.test(code)) throw aiErr("device-lang", `${L} doesn't read this language yet.`);
      if (/rate|busy|concurrent/i.test(code) && tries < 2) { await new Promise(res => setTimeout(res, 1500)); continue; }
      // the model went away (Apple Intelligence turned off, or its files being updated): say so plainly next time
      if (/unavailable|assets/i.test(code)) { DEVAI.status = ""; devProbe(); }
      throw Object.assign(aiErr("device-failed", `${L} couldn't answer that. Try again.`), {detail: code});
    } finally {
      clearTimeout(dog); if (onAbort && signal) signal.removeEventListener("abort", onAbort);
      if (sub && typeof sub.remove === "function") { try { sub.remove(); } catch (e) {} }
    }
    if (r && r.quota && DEVAI.cloud) DEVAI.cloud.quota = r.quota === "near" || r.quota === "out" ? r.quota : "ok";
    const data = aiParseJson(r && (r.json || r.text));
    if (data == null || typeof data !== "object") throw aiErr("bad", `${L} sent back something Studyboard couldn't read. Try again.`);
    return {data, model: r && r.engine === "cloud" ? "apple-cloud" : "apple-on-device", provider: "device", truncated};
  }
}
/* A web page's text, for the AI on this device (which can't browse): the iPhone app fetches the page itself (iOS doesn't stop an app
   reading other sites) and extracts its text here; everywhere else, and if that fails, the website's /api/page-text does it
   (cloudflare/site/page-text.js), as a browser can't fetch another site's page. Both use src/js/01-page-text.js. */
const PAGE_API = "https://studyboardapp.com/api/page-text";
async function devPageText(url, signal){
  const u = SBPAGE.safeUrl(url); if (!u) return {status: "bad"};
  // The iPhone app first opens the page in an invisible browser view on the phone (StudyboardOnDeviceAI.readPage): a real browser on
  // the student's own connection, so pages built by scripts work, and so do sites that only turn away simple readers
  try {
    const N = devNative();
    if (N && typeof N.readPage === "function") {
      const r = await N.readPage({url: u.href});
      if (r && typeof r.html === "string") { const x = SBPAGE.extract(r.html, r.url || u.href); if (x.status === "ok") return Object.assign(x, {url: r.url || u.href, title: x.title || r.title || ""}); }
    }
  } catch (e) { const c = String((e && (e.code || e.message)) || ""); if (/^(paywall|pdf)$/.test(c)) return {status: c}; }
  try {
    const C = window.Capacitor, H = C && C.isNativePlatform && C.isNativePlatform() && C.getPlatform && C.getPlatform() === "ios" && C.Plugins && C.Plugins.CapacitorHttp;
    if (H && typeof H.get === "function") {
      const r = await H.get({url: u.href, headers: {"Accept": "text/html,text/plain;q=0.9"}, responseType: "text", connectTimeout: 10000, readTimeout: 10000});
      const type = String((r.headers && (r.headers["Content-Type"] || r.headers["content-type"])) || "");
      if (r.status === 401 || r.status === 402) return {status: "paywall", url: r.url || u.href};
      if (r.status >= 200 && r.status < 300 && typeof r.data === "string") {
        if (/application\/pdf/i.test(type)) return {status: "pdf"};
        const x = /text\/plain/i.test(type) ? {status: SBPAGE.words(r.data) >= 40 ? "ok" : "empty", title: "", text: r.data.slice(0, SBPAGE.MAX_TEXT)} : SBPAGE.extract(r.data.slice(0, SBPAGE.MAX_HTML), r.url || u.href);
        if (x.status === "ok") return Object.assign(x, {url: r.url || u.href});
      }
    }
  } catch (e) {}
  if (signal && signal.aborted) throw aiErr("aborted", "Stopped.");
  // the website itself asks its own address; the apps ask the website
  const api = /^https?:$/.test(location.protocol) && !/^(capacitor|app):/.test(location.protocol) && location.hostname !== "localhost" || window.__SB_TEST ? "/api/page-text" : PAGE_API;
  try {
    const res = await fetch(`${api}?url=${encodeURIComponent(u.href)}`, {signal, credentials: "omit"});
    if (res.status === 429) return {status: "busy"};
    const j = await res.json().catch(() => ({}));
    return j && j.status ? j : {status: "unreachable"};
  } catch (e) { if (signal && signal.aborted) throw aiErr("aborted", "Stopped."); return {status: "offline"}; }
}
// AI Features: get the free AI after saying Not Now (or ahead of time)
async function webGet(onStatus){ devLs.set(WEB_DECLINED, ""); if (DEVAI.status === "declined") DEVAI.status = "downloadable"; await webEngine(onStatus); webRest(); try { scheduleRender(); } catch (e) {} }
hook("act", act => {
  if (act !== "web-ai-get") return false;
  const msg = () => document.getElementById("webAiMsg"), b = document.querySelector('[data-act="web-ai-get"]');
  if (b) b.disabled = true;
  webGet(t => { const m = msg(); if (m) m.textContent = t; })
    .then(() => { const m = msg(); if (m) m.textContent = "Ready. The AI features now use it."; toast("Free AI is ready on this computer"); try { aiSetupSheet(false); } catch (e) {} })
    .catch(e => { if (b) b.disabled = false; const m = msg(); if (m) m.textContent = "Couldn't download it: " + webErrText(e).slice(0, 120) + ". Try again, or add a free key below."; });
  return true;
});
if (window.__SB_TEST) window.__sbDevAI = {state: DEVAI, probe: devProbe, fit: devFit, webGet, cfg: () => aiCfg(), call: o => aiCall(o), platform: () => aiPlatform()};
// (tests only: the free weeks' deferral of the download, tests/trial-end.e2e.js)
if (window.__SB_TEST) window.__SB_AITASTE = {human: () => aiHumanToken(), notes16: () => aiNotes16Sheet(), weak: () => aiDevWeak(), review: r => aiReviewSheet(r, {sources: ["Lecture 5.pdf"], courseId: ""}), consent: p => aiConsentSet(p), ahead: () => aiTasteAhead(), provider: () => aiCfg().provider, which: () => aiReadyWhich(), dev: DEVAI, out: why => trialOutPop(why), set: j => aiProSet(j), auto: () => autoState(), cfg: () => { const c = aiCfg(); return {p: c.provider, key: !!c.key, gem: !!(c.keys && c.keys.gemini)}; }};
// (tests only: the texts that used to point students to a Gemini key, tests/ai-gemini-adults.e2e.js)
if (window.__SB_TEST) window.__SB_GEMTEXT = () => [aiRow(), JSON.stringify(aiProWords()), aiAdult() ? "adult-gemini-offered" : ""].join(" | ");
