/* ===== module: 01-ai-policy.js: the app's core, Studyboard AI Pro's rules ===== */
/* Studyboard AI Pro's rules: one copy, used in two places.
   - cloudflare/ai-pro (the Worker that runs Studyboard AI Pro for paid Pro students) imports this file.
   - The app uses it when a student runs their own Claude key in Studyboard AI Pro mode (Settings, AI Features).
   So both pick the same model, the same thinking for each job, the same output caps, the same prices and the same limits.
   Plain script, no imports: it works in the app's bundle and as a module the Worker imports (both read globalThis.SBPOLICY). */
const SBPOLICY = (() => {
  const MODEL = "claude-haiku-5-5";
  // Dollars per token on Haiku 5.5's normal rate card (prompts up to 100K tokens); over that, every rate times 5
  const PRICE = {in: 0.10e-6, cacheWrite: 0.125e-6, cacheRead: 0.01e-6, out: 0.50e-6};
  const LONG_PROMPT = 100000, LONG_MULT = 5;
  // A stronger model for the one step of a job where it pays (the mock exam's plan), with its own rates and no long-prompt rate.
  // Such a step always has its input counted by Anthropic and a cap on it (maxIn), so its worst case stays small.
  const MODELS = {haiku: {id: MODEL, price: PRICE, long: true}, sonnet: {id: "claude-sonnet-5-5", price: {in: 2e-6, cacheWrite: 2.5e-6, cacheRead: 0.10e-6, out: 10e-6}, long: false}};
  const modelOf = k => MODELS[k] || MODELS.haiku;
  // Requests are capped below the long rate card
  const MAX_INPUT_TOKENS = 90000;
  // Fixed cost of a request's framing and the structured-output instructions, in tokens (added to every text estimate)
  const FRAME_TOKENS = 3000;
  const MAX_SCHEMA_CHARS = 20000, MAX_BLOCKS = 40, MAX_SYSTEM_BYTES = 60000;
  // Web lookups (Anthropic's web search and web fetch tools): a search costs $0.01; fetched pages and results are read as input.
  // These keep every round of the tool loop, all rounds together, under the 100K tokens where the price goes up 5 times:
  // (input + frame + one search + one page) x 3 rounds = (8,000 + 3,000 + 10,000 + 12,000) x 3 = 99,000.
  const WEB = {searchUses: 1, fetchUses: 1, fetchTokens: 12000, searchTokens: 10000, maxInput: 8000, perSearch: 0.01};
  // When a file can't be counted by Anthropic: the most an image can take, and a PDF page (its text plus its picture)
  const IMAGE_TOKENS = 6000, PDF_PAGE_TOKENS = 5000;

  // Thinking per job. none = thinking off. out = the most tokens one answer may use (thinking included).
  // routine: past the soft limit these drop to low thinking; hard jobs keep their level until the hard limit.
  const TASKS = {
    // Hard jobs, where answer quality matters most
    grade: {effort: "high", out: 6000}, tutor: {effort: "high", out: 12000}, rubric: {effort: "high", out: 12000},
    syllabus: {effort: "high", out: 32000}, cards: {effort: "high", out: 24000}, quiz: {effort: "high", out: 32000},
    cases: {effort: "high", out: 24000}, breakdown: {effort: "high", out: 8000}, practice: {effort: "high", out: 24000},
    // The mock exam's plan (what each question tests, its kind and the multi-part problems' scenarios), on Sonnet: the step where the
    // stronger model made the paper most like the real exam. Haiku then writes the questions from it and checks the paper. Its caps keep
    // the whole mock at $0.15 or less: plan at most 21,000 x $2.50 + 5,800 x $10 per million = $0.111, each Haiku step at most $0.019 (32,000 tokens out)
    "mock-plan": {effort: "medium", out: 5800, model: "sonnet", maxIn: 21000},
    // Conversation and middle-weight jobs
    chat: {effort: "medium", out: 6000, routine: true}, ask: {effort: "medium", out: 6000, routine: true},
    examplan: {effort: "medium", out: 8000, routine: true}, topics: {effort: "medium", out: 6000, routine: true},
    explain: {effort: "medium", out: 4000, routine: true}, summary: {effort: "medium", out: 12000, routine: true},
    photo: {effort: "medium", out: 10000, routine: true}, linknotes: {effort: "medium", out: 10000, routine: true},
    transcript: {effort: "medium", out: 16000, routine: true}, groupplan: {effort: "medium", out: 6000, routine: true},
    // The companion's Ask: answers, finds things in the app and proposes changes the student confirms
    assist: {effort: "medium", out: 6000, routine: true},
    // The Companion tab with Claude: one step that reads the message against the whole planner, answers it and says what to change
    // (the app checks and makes each change). Medium thinking, as for the chat: at low it scheduled study after a due date and answered
    // "ask me what happens in systole" itself
    agent: {effort: "medium", out: 8000, routine: true},
    // The automatic plan: medium, to match what free Gemini users get today (it drops to low past the soft limit)
    plan: {effort: "medium", out: 6000, routine: true},
    // Routine: ranks and words what the app has already worked out
    tune: {effort: "low", out: 4000, routine: true},
    estimate: {effort: "low", out: 3000, routine: true}, capture: {effort: "low", out: 4000, routine: true},
    weekly: {effort: "low", out: 2000, routine: true}, coach: {effort: "low", out: 3000, routine: true},
    // The presentation review's notes check: which of each slide's note points the speaker made, in any words
    "present-notes": {effort: "low", out: 3000, routine: true},
    "cards-light": {effort: "low", out: 10000, routine: true}, "quiz-light": {effort: "low", out: 10000, routine: true},
    "cases-light": {effort: "low", out: 10000, routine: true}, rewrite: {effort: "low", out: 9000, routine: true},
    // Reading an equation the student selected on screen, for the calculator
    mathread: {effort: "low", out: 3000, routine: true},
    // Yes/no and tiny lookups: no thinking
    remote: {effort: "none", out: 800, routine: true}, quickadd: {effort: "none", out: 3000, routine: true},
    news: {effort: "none", out: 4000, routine: true}, annintel: {effort: "none", out: 2000, routine: true},
    classify: {effort: "none", out: 2000, routine: true}, triage: {effort: "none", out: 2500, routine: true},
    tag: {effort: "none", out: 1000, routine: true}, line: {effort: "none", out: 2000, routine: true},
    // Lecture slides the free word match was unsure of: where in the transcript each starts (a sentence number)
    slidemap: {effort: "low", out: 3000, routine: true},
    // A short description of a whiteboard picture or drawing, so Ask can find it
    describe: {effort: "none", out: 1200, routine: true},
    ping: {effort: "none", out: 400, routine: true}
  };
  // A job the app doesn't name
  const DEFAULT_TASK = {effort: "medium", out: 8000, routine: true};
  const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  function taskOf(name, soft){
    const t = own(TASKS, name) ? TASKS[name] : DEFAULT_TASK;
    // Past the soft limit, routine jobs think less (never more)
    const effort = soft && t.routine && (t.effort === "medium" || t.effort === "high") ? "low" : t.effort;
    // Past the soft limit, a step on the stronger model runs on Haiku
    const model = t.model && !soft ? t.model : "haiku";
    return Object.assign({name: own(TASKS, name) ? name : "other", effort, out: t.out, model}, t.maxIn ? {maxIn: t.maxIn} : {});
  }

  // Limits per student, each clamped to a range settings can't widen. env: the Worker's settings ({} gives the defaults).
  // (the allowance runs by the week now: monthUsd and monthMicro keep their old names but hold the week's)
  const HARD = {monthUsd: 3, dayUsd: 3, perMinute: 60, inflight: 8};
  const num = (v, d, lo, hi) => { const n = Number(v); return v != null && String(v).trim() !== "" && Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : d; };
  // Money is kept in whole micro-dollars (integers), always rounded up
  const micro = usd => Math.max(0, Math.ceil(usd * 1e6 - 1e-6));
  function limits(env){
    env = env || {};
    // Over the last 7 days (rolling, by UTC day): $0.52 hard keeps a student near the old $2.25 a month of AI (about $2.50 a
    // month with Washington sales tax, about 10%); past $0.40 everyday jobs think less.
    // Claude is paid with Studyboard's own Anthropic key in the gateway, so there's no 5% credit fee on it.
    const hard = num(env.WEEKLY_HARD_USD, 0.52, 0, HARD.monthUsd), soft = Math.min(hard, num(env.WEEKLY_SOFT_USD, 0.4, 0, HARD.monthUsd));
    // No daily limit unless DAILY_USD is set: a day may use the whole week's allowance
    const day = String(env.DAILY_USD == null ? "" : env.DAILY_USD).trim() === "" ? hard : Math.min(hard, num(env.DAILY_USD, hard, 0.05, HARD.dayUsd));
    // And a cap per calendar month (UTC), so a month never costs more than it was designed to: $0.52 a week could otherwise
    // reach $2.60 in a 31-day month (a full allowance on days 1, 8, 15, 22 and 29)
    const cap = num(env.MONTHLY_CAP_USD, 2.25, 0, 10);
    return {softUsd: soft, hardUsd: hard, dayUsd: day, capUsd: cap, monthMicro: micro(hard), softMicro: micro(soft), dayMicro: micro(day), capMicro: micro(cap),
      perMinute: Math.floor(num(env.PER_MINUTE, 20, 1, HARD.perMinute)), inflight: Math.floor(num(env.MAX_INFLIGHT, 4, 1, HARD.inflight))};
  }
  const monthOf = now => new Date(now).toISOString().slice(0, 7);
  const dayOf = now => new Date(now).toISOString().slice(0, 10);
  const nextMonth = now => { const d = new Date(now); return Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1); };
  // The allowance's week: from Monday 00:00 UTC (its key is that Monday's date)
  const weekStart = now => { const d = new Date(now); return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - (d.getUTCDay() + 6) % 7); };
  const weekOf = now => new Date(weekStart(now)).toISOString().slice(0, 10);
  const nextWeek = now => weekStart(now) + 7 * 864e5;

  // What a finished request cost, from Anthropic's usage report
  function costOf(u, model){
    const n = k => Math.max(0, Number(u && u[k]) || 0), M = modelOf(model), PRICE = M.price;
    const inT = n("input_tokens"), cw = n("cache_creation_input_tokens"), cr = n("cache_read_input_tokens"), out = n("output_tokens");
    const mult = M.long && inT + cw + cr > LONG_PROMPT ? LONG_MULT : 1;
    const searches = Math.max(0, Number(u && u.server_tool_use && u.server_tool_use.web_search_requests) || 0);
    return micro(mult * (inT * PRICE.in + cw * PRICE.cacheWrite + cr * PRICE.cacheRead + out * PRICE.out) + searches * WEB.perSearch);
  }
  // The worst a request can cost: every input token written to the cache, and the whole output cap used
  const worstCost = (inTok, outCap, model) => { const M = modelOf(model); return micro((M.long && inTok > LONG_PROMPT ? LONG_MULT : 1) * (inTok * M.price.cacheWrite + outCap * M.price.out)); };
  // The worst a web lookup can cost: every round of the tool loop reads the prompt plus everything fetched so far
  function webWorst(inTok, outCap, web){
    const uses = (web.search ? WEB.searchUses : 0) + (web.fetch ? WEB.fetchUses : 0);
    const perRound = inTok + (web.search ? WEB.searchUses * WEB.searchTokens : 0) + (web.fetch ? WEB.fetchUses * WEB.fetchTokens : 0);
    return micro((uses + 1) * perRound * PRICE.cacheWrite * (perRound > LONG_PROMPT ? LONG_MULT : 1) + outCap * PRICE.out + (web.search ? WEB.searchUses * WEB.perSearch : 0));
  }
  // A UTF-8 byte is never split across two tokens, so a text's byte count is never below its token count
  const textBytes = s => new TextEncoder().encode(String(s || "")).length;

  // One call at a time, in order of arrival
  const serial = () => { let q = Promise.resolve(); return fn => { const run = q.then(fn, fn); q = run.catch(() => {}); return run; }; };
  /* One student's allowance. storage: {get(k), put(k, v) or put({k: v}), deleteAll()}, all async (a Durable Object's storage on
     the Worker; the device's storage for a student's own key). Each call reads and writes with nothing in between, one at a time,
     so two jobs can never both pass a check that only one fits. lock: optional, wraps each call (the app uses a cross-tab lock). */
  const backAt = r => { const from = dayOf((r.now || Date.now()) - 6 * 864e5), ks = Object.keys(r.days || {}).filter(k => r.days[k] > 0 && k >= from).sort(); return ks.length ? Date.parse(ks[0] + "T00:00:00Z") + 7 * 864e5 : null; };
  class Meter {
    // o (on a device only): {sid: this page's id, alive: sid => is that page still open}. A job started by a page that has
    // closed or reloaded can't still be running, so it stops counting as in flight at once (its charge stays).
    constructor(storage, now = () => Date.now(), lock = null, o = null){ this.s = storage; this.now = now; this.o = o || {}; const one = serial(); this.one = lock ? fn => one(() => lock(fn)) : one; }
    async read(){
      const keys = ["gone", "days", "flying", "hits", "total"], v = await Promise.all(keys.map(k => this.s.get(k)));
      const [gone, days0, flying, hits, total0] = v, now = this.now(), d = dayOf(now), from = dayOf(now - 6 * 864e5), mon = monthOf(now);
      // spending per UTC day, kept for the last 7 days and this calendar month: the allowance is what the last 7 days add up
      // to (rolling), and the month's total has its own cap
      const days = {}; Object.keys(days0 && typeof days0 === "object" ? days0 : {}).forEach(k => { const n = Number(days0[k]); if ((k >= from || k.slice(0, 7) === mon) && k <= d && n > 0) days[k] = n; });
      const sum = f => Object.keys(days).filter(f).reduce((a, k) => a + days[k], 0);
      const spent = sum(k => k >= from), monthSpent = sum(k => k.slice(0, 7) === mon);
      // total: everything ever charged to this meter, never reset (lim.totalMicro: a lifetime limit, such as the free weeks' 9 cents)
      return {gone: !!gone, now, month: from + ".." + d, days, spent, monthSpent, mon, day: d, daySpent: days[d] || 0, total: Math.max(0, Number(total0) || 0),
        // A job that never settled (its Worker or tab stopped) stays charged; after 15 minutes it stops counting as in flight
        flying: (flying || []).filter(f => now - f.at < 15 * 60000 && (!this.o.alive || this.o.alive(f.sid))), hits: (hits || []).filter(t => now - t < 60000)};
    }
    reserve(cost, lim){ return this.one(() => this._reserve(cost, lim)); }
    settle(id, actual){ return this.one(() => this._settle(id, actual)); }
    status(lim){ return this.one(() => this._status(lim)); }
    touch(lim){ return this.one(() => this._touch(lim)); }
    forget(){ return this.one(() => this._forget()); }
    // A count per calendar month (UTC), such as YouTube videos: take one if fewer than max are used, give it back if the job failed
    take(name, max){ return this.one(() => this._take(name, max)); }
    give(name){ return this.one(() => this._give(name)); }
    used(name){ return this.one(async () => { const c = await this._counts(); return c.n[name] || 0; }); }
    async _counts(){ const c = (await this.s.get("counts")) || {}, m = monthOf(this.now()); return c.month === m ? {month: m, n: c.n || {}} : {month: m, n: {}}; }
    async _take(name, max){
      if ((await this.s.get("gone"))) return false;
      const c = await this._counts(); if ((c.n[name] || 0) >= max) return false;
      c.n[name] = (c.n[name] || 0) + 1; await this.s.put("counts", c); return true;
    }
    // For the owner: this student's month so far, in micro-dollars and counts (never anything they sent)
    summary(lim){ return this.one(async () => { const r = await this.read(), c = await this._counts(); return {gone: r.gone, month: r.month, spent: r.spent, day: r.day, daySpent: r.daySpent, inFlight: r.flying.length, counts: c.n, ...this.view(r, lim)}; }); }
    async _give(name){ const c = await this._counts(); if (c.n[name] > 0) { c.n[name]--; await this.s.put("counts", c); } return true; }
    // A free call made for the student (Anthropic's token count) still counts toward their requests a minute
    async _touch(lim){
      const r = await this.read();
      if (r.gone || r.hits.length >= lim.perMinute) return false;
      r.hits.push(r.now); await this.s.put("hits", r.hits);
      return true;
    }
    async _reserve(cost, lim){
      if (!Number.isFinite(cost) || cost < 0) return {ok: false, reason: "bad"};
      const r = await this.read();
      if (r.gone) return {ok: false, reason: "gone"};
      if (r.hits.length >= lim.perMinute || r.flying.length >= lim.inflight) return {ok: false, reason: "rate"};
      if (r.spent + cost > lim.monthMicro || (lim.capMicro != null && r.monthSpent + cost > lim.capMicro) || (lim.totalMicro != null && r.total + cost > lim.totalMicro)) return {ok: false, reason: "used_up", ...this.view(r, lim)};
      if (r.daySpent + cost > lim.dayMicro) return {ok: false, reason: "today", ...this.view(r, lim)};
      const id = crypto.randomUUID();
      // (under a lifetime limit the job is never charged more than this reservation, its worst case: the limit can't be passed)
      r.flying.push(Object.assign({id, at: r.now, cost, month: r.month, day: r.day}, lim.totalMicro != null ? {capped: true} : {}, this.o.sid ? {sid: this.o.sid} : {})); r.hits.push(r.now);
      r.days[r.day] = (r.days[r.day] || 0) + cost;
      await this.s.put({days: r.days, flying: r.flying, hits: r.hits, total: r.total + cost});
      return {ok: true, id};
    }
    // Replace a reservation with what the job really cost (never more than 4 times the reservation; a garbled amount keeps it)
    async _settle(id, actual){
      const r = await this.read(), all = (await this.s.get("flying")) || [], f = all.find(x => x.id === id);
      if (!f || r.gone) return false;
      const real = Number.isFinite(actual) ? Math.max(0, Math.min(Math.ceil(actual), f.capped ? f.cost : f.cost * 4)) : f.cost, delta = real - f.cost;
      const upd = {flying: r.flying.filter(x => x.id !== id), total: Math.max(0, r.total + delta)};
      // the change lands on the day the job started (if that day is still in the last 7)
      if (r.days[f.day] != null) { r.days[f.day] = Math.max(0, r.days[f.day] + delta); upd.days = r.days; }
      await this.s.put(upd);
      return true;
    }
    view(r, lim){ const capPct = lim.capMicro > 0 ? Math.round((r.monthSpent || 0) / lim.capMicro * 100) : lim.capMicro === 0 ? 100 : 0, wkPct = lim.monthMicro > 0 ? Math.round(r.spent / lim.monthMicro * 100) : 100,
        totPct = lim.totalMicro > 0 ? Math.round((r.total || 0) / lim.totalMicro * 100) : lim.totalMicro === 0 ? 100 : 0;
      return {usedPct: Math.min(100, Math.max(wkPct, capPct, totPct)), dayPct: lim.dayMicro >= lim.monthMicro ? undefined : lim.dayMicro > 0 ? Math.min(100, Math.round(r.daySpent / lim.dayMicro * 100)) : 100, soft: r.spent >= lim.softMicro, resets: capPct >= 100 && wkPct < 100 ? nextMonth(r.now) : backAt(r)}; }
    // Rolling: some of the allowance comes back when the oldest day with spending drops out of the last 7 (UTC midnight)
    // (null when nothing has been spent)
    async _status(lim){ const r = await this.read(); return r.gone ? {usedPct: 100, soft: false, resets: null, gone: true} : this.view(r, lim); }
    // Delete My Account: the id is closed for good, so deleting can't be used to reset an allowance
    async _forget(){ await this.s.deleteAll(); await this.s.put("gone", true); }
  }

  // The app's answer shapes, made strict for structured outputs: only the keywords the API supports, every object closed
  const KEEP = new Set(["type", "properties", "items", "required", "enum", "description"]);
  function strictSchema(s, depth = 0){
    if (depth > 12) throw new Error("schema_deep");
    if (!s || typeof s !== "object" || Array.isArray(s)) throw new Error("schema_bad");
    const o = {};
    for (const [k, v] of Object.entries(s)) {
      if (!KEEP.has(k)) continue;
      if (k === "type") { const t = String(v).toLowerCase(); if (!["object", "array", "string", "integer", "number", "boolean"].includes(t)) throw new Error("schema_bad"); o.type = t; }
      else if (k === "properties") { if (!v || typeof v !== "object" || Array.isArray(v)) throw new Error("schema_bad"); o.properties = {}; for (const [pk, pv] of Object.entries(v)) o.properties[String(pk).slice(0, 64)] = strictSchema(pv, depth + 1); }
      else if (k === "items") o.items = strictSchema(v, depth + 1);
      else if (k === "required") o.required = Array.isArray(v) ? v.filter(x => typeof x === "string").slice(0, 64) : undefined;
      else if (k === "enum") o.enum = Array.isArray(v) ? v.filter(x => typeof x === "string" || typeof x === "number").slice(0, 100) : undefined;
      else if (k === "description") o.description = String(v).slice(0, 500);
    }
    if (!o.type) o.type = o.properties ? "object" : "string";
    if (o.type === "object") { o.properties = o.properties || {}; o.additionalProperties = false; if (o.required) o.required = o.required.filter(r => own(o.properties, r)); }
    if (o.type === "array" && !o.items) o.items = {type: "string"};
    Object.keys(o).forEach(k => o[k] === undefined && delete o[k]);
    return o;
  }

  // The content a job may send: text, images and PDFs, nothing else (no tools, URLs, files by id or server-side fetches)
  const IMG = /^image\/(png|jpeg|gif|webp)$/, B64 = /^[A-Za-z0-9+/]*={0,2}$/;
  function readBlocks(blocks){
    if (!Array.isArray(blocks) || !blocks.length || blocks.length > MAX_BLOCKS) throw new Error("bad");
    let text = 0, media = 0, guess = 0;
    const out = blocks.map(b => {
      if (!b || typeof b !== "object") throw new Error("bad");
      if (b.type === "text" && typeof b.text === "string") { text += textBytes(b.text); return {type: "text", text: b.text}; }
      const src = b.source || {};
      if (src.type !== "base64" || typeof src.data !== "string" || !src.data || src.data.length % 4 !== 0 || !B64.test(src.data)) throw new Error("bad");
      if (b.type === "image" && IMG.test(src.media_type)) { media++; guess += IMAGE_TOKENS; return {type: "image", source: {type: "base64", media_type: src.media_type, data: src.data}}; }
      if (b.type === "document" && src.media_type === "application/pdf") { media++; guess += pdfPages(src.data) * PDF_PAGE_TOKENS; return {type: "document", source: {type: "base64", media_type: "application/pdf", data: src.data}}; }
      throw new Error("bad");
    });
    if (!out.some(b => b.type === "text" ? b.text.trim() : true)) throw new Error("bad");
    return {blocks: out, textBytes: text, media, mediaGuess: guess};
  }
  // Pages in a PDF, counted from its "/Type /Page" entries (at least 1); used only when Anthropic can't count the file
  function pdfPages(b64){
    let s = ""; try { s = atob(b64); } catch (e) { return 1000; }
    const m = s.match(/\/Type\s*\/Page(?![a-zA-Z])/g);
    return Math.max(1, m ? m.length : 1);
  }

  // Optional fields in a shape, nested ones included (those make structured outputs slow to compile)
  const OPT_MAX = 8;
  function optionalCount(s){ if (!s || typeof s !== "object") return 0; let n = 0;
    if (s.properties) { const req = new Set(s.required || []); for (const [k, v] of Object.entries(s.properties)) { if (!req.has(k)) n++; n += optionalCount(v); } }
    if (s.items) n += optionalCount(s.items);
    return n; }
  // The request sent to Anthropic. Only this builds it, from the choices above.
  function buildRequest({system, blocks, schema, task, cacheMedia, web}){
    let sys = String(system || "").trim();
    // Web tools answer in text, so the answer shape goes into the instructions
    if (web && (web.search || web.fetch) && schema) { sys = `${sys}\n\nReply with one JSON object only, no other text. It must match this JSON Schema:\n${JSON.stringify(schema)}`.trim(); schema = null; }
    const req = {model: modelOf(task.model).id, max_tokens: task.out, messages: [{role: "user", content: blocks.map(b => Object.assign({}, b))}]};
    // Prompt caching: system prompts are the same for every student, so they stay warm. Under 2,000 characters they're
    // shorter than the minimum that can be cached, so they're sent plain.
    if (sys) req.system = sys.length >= 2000 ? [{type: "text", text: sys, cache_control: {type: "ephemeral"}}] : sys;
    // Follow-up questions about the same files reuse them from the cache
    if (cacheMedia) { const c = req.messages[0].content; let last = -1; c.forEach((b, i) => { if (b.type !== "text") last = i; }); if (last >= 0) c[last] = Object.assign({}, c[last], {cache_control: {type: "ephemeral"}}); }
    if (task.effort === "none") { req.thinking = {type: "disabled"}; req.output_config = {effort: "low"}; }
    else { req.thinking = {type: "adaptive"}; req.output_config = {effort: task.effort}; }
    // A shape with many optional fields (the chat's intent: about 30) is described in the instructions instead of enforced:
    // structured outputs compile each shape first, and compiling that one took about 3 minutes a request (an 11-token answer
    // came back after 181 seconds). Shapes with few optional fields (cards, quiz questions) stay enforced. readAnswer reads both.
    if (schema && optionalCount(schema) > OPT_MAX) { req.system = [{type: "text", text: `${sys}\n\nReply with one JSON object only, no other text. It must match this JSON Schema:\n${JSON.stringify(schema)}`.trim()}]; if (req.system[0].text.length >= 2000) req.system[0].cache_control = {type: "ephemeral"}; else req.system = req.system[0].text; }
    else if (schema) req.output_config.format = {type: "json_schema", schema};
    if (web && (web.search || web.fetch)) {
      req.tools = [];
      if (web.search) req.tools.push({type: "web_search_20250305", name: "web_search", max_uses: WEB.searchUses});
      if (web.fetch) req.tools.push({type: "web_fetch_20250910", name: "web_fetch", max_uses: WEB.fetchUses, max_content_tokens: WEB.fetchTokens});
    }
    return req;
  }
  // The answer: JSON from the text blocks (thinking blocks are skipped)
  function readAnswer(msg){
    const t = ((msg && msg.content) || []).filter(b => b && b.type === "text").map(b => b.text || "").join("").trim().replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/i, "").trim();
    try { const d = JSON.parse(t); if (d && typeof d === "object") return d; } catch (e) { }
    const a = t.indexOf("{"), b = t.lastIndexOf("}");
    if (a >= 0 && b > a) { try { const d = JSON.parse(t.slice(a, b + 1)); if (d && typeof d === "object") return d; } catch (e) { } }
    return null;
  }
  // An error with an HTTP status was refused before any work, so nothing was billed. Anything else
  // (a timeout, a dropped connection) may have been billed, so its reservation is kept.
  const refusedEarly = e => !!e && Number.isInteger(e.status) && e.status >= 400;

  /* Totals for the owner: one day's usage, added up from the providers' usage reports. Counts only, never content.
     storage: like Meter's. Each add happens on its own, one at a time. */
  const platRow = (x, platform) => { const ps = x.platforms || (x.platforms = {}), p = String(platform).slice(0, 12); return ps[p] || (ps[p] = {jobs: 0, cost: 0, students: 0, limitHits: 0, poolFull: 0}); };
  class Totals {
    constructor(storage){ this.s = storage; this.one = serial(); }
    // group: who the job was for ("paid", "trial"), for the owner's view by group (jobs, cost and jobs by task)
    // platform: the kind of device the job came from ("iphone-ai", "web-mac"...: see the Worker's PLATFORMS), kept within its group
    add(kind, task, usage, cost, group, platform){ return this.one(() => this._add(kind, task, usage, cost, group, platform)); }
    // a count for a group: students (distinct, once a day), limitHits, poolFull. With platform: that count for the group's
    // platform row only (the caller counts the group itself separately)
    tally(group, field, platform){ return this.one(async () => {
      if (!["students", "limitHits", "poolFull"].includes(field)) return false;
      const t = (await this.s.get("t")) || {jobs: 0, cost: 0, kinds: {}, tasks: {}}, gs = t.groups || (t.groups = {}), g = String(group || "other").slice(0, 12);
      const x0 = gs[g] || (gs[g] = {jobs: 0, cost: 0, students: 0, limitHits: 0, poolFull: 0, tasks: {}}), x = platform ? platRow(x0, platform) : x0;
      x[field] = (x[field] || 0) + 1; await this.s.put("t", t); return true;
    }); }
    // Starter AI's counts (the Worker's starterNote): t.starter[kind][key] = {n, cost}. Counts and cost only, never content or ids
    starter(kind, key, n = 1, cost = 0){ return this.one(async () => {
      if (!["job", "event", "students", "pct", "cohort"].includes(kind)) return false;
      const t = (await this.s.get("t")) || {jobs: 0, cost: 0, kinds: {}, tasks: {}}, st = t.starter || (t.starter = {}), g = st[kind] || (st[kind] = {}), k = String(key).slice(0, 40);
      const x = g[k] || (g[k] = {n: 0, cost: 0}); x.n += Math.max(0, Number(n) || 0); x.cost += Math.max(0, Number(cost) || 0);
      await this.s.put("t", t); return true;
    }); }
    async _add(kind, task, usage, cost, group, platform){
      const t = (await this.s.get("t")) || {jobs: 0, cost: 0, kinds: {}, tasks: {}};
      const n = k => Math.max(0, Number(usage && usage[k]) || 0);
      const k = t.kinds[kind] || (t.kinds[kind] = {jobs: 0, cost: 0, unreported: 0, input: 0, cacheWrite: 0, cacheRead: 0, output: 0, searches: 0});
      k.jobs++; k.cost += Math.max(0, cost || 0); t.jobs++; t.cost += Math.max(0, cost || 0);
      if (!usage) k.unreported++;
      else { k.input += n("input_tokens"); k.cacheWrite += n("cache_creation_input_tokens"); k.cacheRead += n("cache_read_input_tokens"); k.output += n("output_tokens");
        k.searches += Math.max(0, Number(usage.server_tool_use && usage.server_tool_use.web_search_requests) || 0);
        if (usage.audio_seconds != null) k.audioSeconds = (k.audioSeconds || 0) + n("audio_seconds"); }
      if (task) { const tk = String(task).slice(0, 24), x = t.tasks[tk] || (t.tasks[tk] = {jobs: 0, cost: 0}); x.jobs++; x.cost += Math.max(0, cost || 0); }
      if (group) {
        const gs = t.groups || (t.groups = {}), g = String(group).slice(0, 12), x = gs[g] || (gs[g] = {jobs: 0, cost: 0, students: 0, limitHits: 0, poolFull: 0, tasks: {}});
        x.jobs++; x.cost += Math.max(0, cost || 0);
        if (task) { const tk = String(task).slice(0, 24), y = x.tasks[tk] || (x.tasks[tk] = {jobs: 0, cost: 0}); y.jobs++; y.cost += Math.max(0, cost || 0); }
        if (platform) { const y = platRow(x, platform); y.jobs++; y.cost += Math.max(0, cost || 0); }
      }
      await this.s.put("t", t);
      return true;
    }
    /* A job Apple's models answered instead of Claude (the Worker's /v1/apple): it cost Studyboard nothing, so it's kept apart
       from jobs and cost. saved: what Claude would have cost for it (micro-dollars, estimated from the request's size and the
       answer's). t.apple = {jobs, saved, engines: {cloud, device}, tasks: {task: {jobs, saved}}, groups: {group: {jobs, saved,
       platforms: {kind: {jobs, saved}}}}}. Counts and amounts only. */
    apple(group, platform, task, engine, saved){ return this.one(async () => {
      const t = (await this.s.get("t")) || {jobs: 0, cost: 0, kinds: {}, tasks: {}}, a = t.apple || (t.apple = {jobs: 0, saved: 0, engines: {}, tasks: {}, groups: {}});
      const s = Math.max(0, Number(saved) || 0), bump = x => { x.jobs = (x.jobs || 0) + 1; x.saved = (x.saved || 0) + s; return x; };
      bump(a); const e = engine === "device" ? "device" : "cloud"; a.engines[e] = (a.engines[e] || 0) + 1;
      if (task) bump(a.tasks[String(task).slice(0, 24)] || (a.tasks[String(task).slice(0, 24)] = {jobs: 0, saved: 0}));
      const g = String(group || "other").slice(0, 12), x = bump(a.groups[g] || (a.groups[g] = {jobs: 0, saved: 0, platforms: {}}));
      if (platform) { const p = String(platform).slice(0, 12); bump(x.platforms[p] || (x.platforms[p] = {jobs: 0, saved: 0})); }
      await this.s.put("t", t); return true;
    }); }
    async read(){ return (await this.s.get("t")) || {jobs: 0, cost: 0, kinds: {}, tasks: {}}; }
  }

  /* One Claude job, start to finish: check it, pick the model and thinking, count it, charge its worst case, run it, settle.
     job: what the app sends ({task, system, content, schema, search, urlContext}).
     ctx: {meter, lim, claude: {create(req), count(req)}, defer(promise)?, refundErrors? (a failed call costs the student nothing,
     Starter AI)}. Returns {status, body}: the Worker sends it as is,
     and the app reads it the same way for a student's own key. */
  async function runJob(job, ctx){
    const {meter, lim, claude} = ctx, view = async () => meter.status(lim);
    if (!job || typeof job !== "object") return {status: 400, body: {error: "bad"}};
    // Background jobs always leave one job slot and 5 requests a minute for what the student asks for themselves
    const limJob = job.auto === true ? Object.assign({}, lim, {perMinute: Math.max(1, lim.perMinute - 5), inflight: Math.max(1, lim.inflight - 1)}) : lim;
    let read, schema = null;
    try { read = readBlocks(job.content); } catch (e) { return {status: 400, body: {error: "bad"}}; }
    if (job.schema != null) {
      if (JSON.stringify(job.schema).length > MAX_SCHEMA_CHARS) return {status: 413, body: {error: "too_long"}};
      try { schema = strictSchema(job.schema); } catch (e) { return {status: 400, body: {error: "bad"}}; }
    }
    const system0 = typeof job.system === "string" ? job.system : "";
    if (textBytes(system0) > MAX_SYSTEM_BYTES) return {status: 413, body: {error: "too_long"}};
    // The server's own rules for this student (the under-18 safety rules), always first; the app can't add or remove them
    const system = typeof ctx.safety === "string" && ctx.safety ? ctx.safety + (system0 ? "\n\n" + system0 : "") : system0;
    const soft = (await view()).soft;
    let task = taskOf(String(job.task || "").slice(0, 40), soft);
    // Automatic jobs (the ones the app runs in the background) can be given more thinking than their usual level
    // (the Worker raises them to medium for paid Pro), never past the soft limit, and never less than they had
    const RANK = {none: 0, low: 1, medium: 2, high: 3};
    if (job.auto === true && ctx.autoEffort && RANK[ctx.autoEffort] != null && !soft && RANK[ctx.autoEffort] > RANK[task.effort]) task = Object.assign({}, task, {effort: ctx.autoEffort, out: Math.max(task.out, 4000)});
    const cacheMedia = (task.name === "tutor" || task.name === "chat") && read.media > 0;
    const web = {search: job.search === true, fetch: job.urlContext === true}, onWeb = web.search || web.fetch;
    const req = buildRequest({system, blocks: read.blocks, schema, task, cacheMedia, web});
    // Input tokens: an upper bound from the bytes for plain text; Anthropic's own count when files are attached or the text is
    // long (so a long prompt isn't refused on an estimate). If the count can't be had, a generous estimate for the files.
    const bound = textBytes(system) + read.textBytes + (schema ? JSON.stringify(schema).length : 0) + FRAME_TOKENS;
    let inTok = bound;
    const dear = task.model !== "haiku";
    if (read.media || bound > MAX_INPUT_TOKENS || dear) {
      if (!(await meter.touch(limJob))) return {status: 429, body: Object.assign({error: "rate"}, await view())};
      let counted = NaN;
      try { counted = await claude.count(req); } catch (e) { counted = NaN; }
      inTok = Number.isFinite(counted) && counted > 0 ? counted + 200 : bound + read.mediaGuess;
    }
    if (inTok > MAX_INPUT_TOKENS || (onWeb && inTok > WEB.maxInput + FRAME_TOKENS)) return {status: 413, body: {error: "too_long", tokens: inTok}};
    // a step on the stronger model has its own cap (the app sends less and asks again)
    if (task.maxIn && inTok > task.maxIn) return {status: 413, body: {error: "too_long", tokens: inTok, max: task.maxIn}};
    // Charge the worst case first
    const reserve = onWeb ? webWorst(inTok, task.out, web) : worstCost(inTok, task.out, task.model);
    const got = await meter.reserve(reserve, limJob);
    if (!got.ok) return {status: got.reason === "rate" ? 429 : 402, body: Object.assign({error: got.reason}, await view())};
    // The model runs on its own promise, kept alive if the app hangs up, so the charge is always corrected
    let spent = null;
    const work = (async () => {
      let msg = null, cost = reserve;
      try { msg = await claude.create(req); cost = msg && msg.usage ? costOf(msg.usage, task.model) : reserve; }
      catch (e) {
        cost = refusedEarly(e) || ctx.refundErrors ? 0 : reserve; msg = {error: e};
        // An answer shape the API won't compile: once more, with the shape written into the instructions instead
        if (!onWeb && e && e.status === 400 && schema) {
          const plain = buildRequest({system: `${system}\n\nReply with one JSON object only, no other text. It must match this JSON Schema:\n${JSON.stringify(schema)}`, blocks: read.blocks, schema: null, task, cacheMedia});
          try { msg = await claude.create(plain); cost = msg && msg.usage ? costOf(msg.usage, task.model) : reserve; }
          catch (e2) { cost = refusedEarly(e2) || ctx.refundErrors ? 0 : reserve; msg = {error: e2}; }
        }
      }
      await meter.settle(got.id, cost);
      spent = {task: task.name, usage: msg && msg.usage ? msg.usage : null, cost};
      return msg;
    })();
    if (ctx.defer) ctx.defer(work);
    const msg = await work, after = await view(), done = r => Object.assign(r, {spent});
    if (msg.error) { const s = msg.error && msg.error.status; return done({status: s === 400 ? 400 : s === 401 || s === 403 ? 401 : 503, body: Object.assign({error: s === 429 || s === 529 || (s >= 500 && s < 600) ? "busy" : s === 400 ? "bad" : s === 401 || s === 403 ? "key" : "ai_failed"}, after)}); }
    if (msg.stop_reason === "refusal") return done({status: 422, body: Object.assign({error: "refused"}, after)});
    let data = readAnswer(msg);
    // a reply in plain words where an answer shape was asked for ({answer, ...}): those words are the answer (Claude now and then
    // writes the reply itself instead of the JSON around it, and it was thrown away as a failure)
    if (!data && schema && schema.properties && schema.properties.answer && msg.stop_reason !== "max_tokens") { const t = ((msg && msg.content) || []).filter(b => b && b.type === "text").map(b => b.text || "").join("").trim(); if (t && !/^\s*[{[]/.test(t)) data = {answer: t}; }
    if (!data) return done({status: 502, body: Object.assign({error: "ai_failed", truncated: msg.stop_reason === "max_tokens"}, after)});
    // spent: what this job really used and cost (for the owner's totals), never sent to the student
    return done({status: 200, body: Object.assign({data, model: "Studyboard AI Pro", truncated: msg.stop_reason === "max_tokens"}, after)});
  }

  // Under 18 (or no birthday on record): the safety rules that go first in every Studyboard AI request. The Worker adds them to
  // Claude's (cloudflare/ai-pro/src/pro.js, handle); the app adds them to a job Apple's models answer (01-ai-apple.js)
  const MINOR_SAFETY = "Safety rules for this student, who may be under 18. These come before anything else below. " +
  "Keep everything age-appropriate. Never produce sexual content, and never describe violence, injury or drug use in graphic or glorifying detail. " +
  "School topics (reproduction and health, history, literature, medicine, chemistry) are fine when taught as a teacher would teach them. " +
  "Never give instructions that could cause serious harm: self-harm, weapons, dangerous chemicals or drugs, or getting around safety rules. " +
  "If the student mentions self-harm, suicide, abuse or being in danger, stop the task, respond with care, encourage them to talk to a trusted adult, " +
  "and point them to a crisis line (in the US, call or text 988; elsewhere, local emergency services). " +
  "Don't ask for personal information such as their address, phone number or photos of themselves. Don't flirt or role-play romance. " +
  "If asked to do something against these rules, say kindly that you can't help with that and offer help with their studies instead.";
  return {MODEL, PRICE, MODELS, LONG_PROMPT, LONG_MULT, MAX_INPUT_TOKENS, FRAME_TOKENS, MAX_SCHEMA_CHARS, MAX_BLOCKS, WEB, IMAGE_TOKENS, PDF_PAGE_TOKENS,
    TASKS, DEFAULT_TASK, HARD, taskOf, limits, micro, monthOf, dayOf, nextMonth, weekOf, nextWeek, costOf, worstCost, webWorst, textBytes, Meter, Totals,
    strictSchema, readBlocks, pdfPages, buildRequest, readAnswer, refusedEarly, runJob, MINOR_SAFETY};
})();
globalThis.SBPOLICY = SBPOLICY;
