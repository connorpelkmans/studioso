// Cloudflare wiring for Studyboard AI
import { DurableObject } from "cloudflare:workers";
import Anthropic from "@anthropic-ai/sdk";
import { FreeAllowance, FIRST_DECK_MODEL } from "./first-deck.js";
import { Meter, Totals, Seen, Starter, handle, verifyUser, dayOf, planOf, trialEndOf, ageOf, studentCapOf, setupOf, starterKeyOf, takeRunOf, starterCohort, WHISPER_MODEL, EMBED_MODEL, YT } from "./pro.js";
import { AttestStore, attestRoute, attestDeps, withAttestCors } from "./attest.js";
import { callRoute, checkCap } from "./calls.js";

// One per student, named by their Supabase user id
export class StudentMeter extends DurableObject {
  constructor(ctx, env) { super(ctx, env); this.m = new Meter(ctx.storage); this.st = new Starter(ctx.storage); }
  // Starter AI's ledger, in the same storage (key "starter"; Delete My Account's "gone" closes it too)
  starterReserve(cost, bucket, lim) { return this.st.reserve(cost, bucket, lim); }
  starterSettle(id, actual) { return this.st.settle(id, actual); }
  starterStatus(lim) { return this.st.status(lim); }
  starterTouch(lim) { return this.st.touch(lim); }
  starterBonus() { return this.st.hasBonus(); }
  starterBorn(created) { return this.st.bornAt(created); }
  starterClaimed() { return this.st.isClaimed(); }
  starterSetClaimed() { return this.st.setClaimed(); }
  starterFacts() { return this.st.facts(); }
  starterPaid() { return this.st.paid(); }
  // the window's end (set at the first spend): the student is counted, once, in the owner's conversion figures (counts only)
  async alarm() { const c = await this.st.ended(); if (c) await starterCohort(deps0(this.env), c, "ended"); }
  reserve(cost, lim) { return this.m.reserve(cost, lim); }
  settle(id, actual) { return this.m.settle(id, actual); }
  status(lim) { return this.m.status(lim); }
  touch(lim) { return this.m.touch(lim); }
  forget() { return this.m.forget(); }
  take(name, max) { return this.m.take(name, max); }
  give(name) { return this.m.give(name); }
  used(name) { return this.m.used(name); }
  summary(lim) { return this.m.summary(lim); }
}

// One per UTC day: the owner's usage totals (counts only). Under the name "s:<day>", that day's seen-students hashes instead (Seen),
// which delete themselves two days later (alarm), leaving only the counts in the day's totals.
// The owner's Starter AI figures go to the day's totals and, with SUPABASE_SERVICE_KEY set, to studyboard_starter_daily
// (supabase-starter-analytics.sql) through studyboard_starter_add, which only the service role may call
const starterDb = env => env.SUPABASE_SERVICE_KEY ? async rows => { await fetch(String(env.SUPABASE_URL).replace(/\/+$/, "") + "/rest/v1/rpc/studyboard_starter_add",
  { method: "POST", headers: { apikey: env.SUPABASE_SERVICE_KEY, Authorization: "Bearer " + env.SUPABASE_SERVICE_KEY, "Content-Type": "application/json" }, body: JSON.stringify({ p_rows: rows }) }).catch(() => {}); } : null;
const deps0 = env => ({ totals: day => env.TOTALS.getByName("t:" + day), starterDb: starterDb(env), now: () => Date.now() });
export class DayTotals extends DurableObject {
  constructor(ctx, env) { super(ctx, env); this.t = new Totals(ctx.storage); this.a = new FreeAllowance(ctx.storage, () => this.t.read()); this.seenSet = new Seen(ctx.storage); }
  add(kind, task, usage, cost, group, platform) { return this.t.add(kind, task, usage, cost, group, platform); }
  starter(kind, key, n, cost) { return this.t.starter(kind, key, n, cost); }
  tally(group, field, platform) { return this.t.tally(group, field, platform); }
  apple(group, platform, task, engine, saved) { return this.t.apple(group, platform, task, engine, saved); }
  mark(group, h, platform) { return this.seenSet.mark(group, h, platform); }
  read() { return this.t.read(); }
  // The day's Workers AI ledger (and, by other names, the free first deck's per-device and per-network limits): see first-deck.js
  hold(id, n) { return this.a.hold(id, n); }
  release(id) { return this.a.release(id); }
  tryFree(id, n, cap) { return this.a.tryFree(id, n, cap); }
  view() { return this.a.view(); }
  once() { return this.a.once(); }
  undoOnce() { return this.a.undoOnce(); }
  // a network's daily count (the only thing count is used for) is deleted two days later
  async count(max) { const r = await this.a.count(max); try { if (!(await this.ctx.storage.getAlarm())) await this.ctx.storage.setAlarm(Date.now() + 2 * 86400000); } catch (e) {} return r; }
  async alarm() { await this.ctx.storage.deleteAll(); }
}

// The app check (attest.js): one per student ("u:<id>": App Attest keys, one-time challenges) and one per UTC day ("log:<day>": counts only)
export class AttestKeys extends DurableObject {
  constructor(ctx, env) { super(ctx, env); this.a = new AttestStore(ctx.storage); }
  newChallenge(now) { return this.a.newChallenge(now); }
  takeChallenge(c, now) { return this.a.takeChallenge(c, now); }
  attempt(day, max) { return this.a.attempt(day, max); }
  getKey(id) { return this.a.getKey(id); }
  putKey(id, rec) { return this.a.putKey(id, rec); }
  bump(id, counter) { return this.a.bump(id, counter); }
  forget() { return this.a.forget(); }
  count(kind, platform, reason) { return this.a.count(kind, platform, reason); }
  read() { return this.a.read(); }
}

const b64 = bytes => { let s = ""; for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000)); return btoa(s); };
// AI Gateway, paid with Cloudflare's Unified Billing: Cloudflare's own provider keys, billed to this Cloudflare account's
// credits. The request carries only the gateway token: with no x-api-key, the gateway uses Unified Billing.
const gatewayBase = env => env.AI_GATEWAY_BASE || `https://gateway.ai.cloudflare.com/v1/${env.CF_ACCOUNT_ID}/${env.AI_GATEWAY_ID}`;

export default {
  // Every 5 minutes (wrangler.jsonc, triggers): keep calls free (calls.js, checkCap). With no database settings it does nothing.
  async scheduled(event, env, ctx) { ctx.waitUntil(checkCap(env).catch(() => {})); },
  async fetch(request, env, ctx) {
    try {
      // The app check's own endpoints (/v1/attest/*, /v1/owner/attest); null for everything else
      const att = await attestRoute(request, env, attestDeps(env, { user: token => verifyUser(token, env), defer: p => ctx.waitUntil(p.catch(() => {})) }));
      if (att) return att;
      const on = env.CF_ACCOUNT_ID && env.AI_GATEWAY_ID && env.CF_AIG_TOKEN;
      // No retries inside the SDK: a retried request could be billed twice without being charged twice
      const client = on ? new Anthropic({ apiKey: "unified-billing", baseURL: `${gatewayBase(env)}/anthropic`, maxRetries: 0, timeout: 170000,
        defaultHeaders: { "cf-aig-authorization": `Bearer ${env.CF_AIG_TOKEN}`, "x-api-key": null, Authorization: null } }) : null;
      // Speech to text (Whisper on Workers AI): lecture recordings and Call Notes
      const whisper = env.AI ? (bytes, o) => env.AI.run(WHISPER_MODEL, { audio: b64(bytes), task: "transcribe", vad_filter: true, ...(o && o.language ? { language: o.language } : {}) }) : null;
      // Group voice calls (calls.js): the SFU's requests, Call Notes and the recap; null for everything else
      const call = await callRoute(request, env, {
        user: token => verifyUser(token, env),
        whisper,
        claude: client ? { create: req => client.messages.create(req) } : null,
        // the owner's usage summary counts calls under their own group ("calls")
        record: (kind, task, usage, cost) => ctx.waitUntil(env.TOTALS.getByName("t:" + dayOf(Date.now())).add(kind, task, usage, cost, "calls", "unknown").catch(() => {}))
      });
      if (call) return withAttestCors(call);
      return withAttestCors(await handle(request, env, {
        user: token => verifyUser(token, env),
        plan: (token, uid) => planOf(token, uid, env),
        trialEnd: async token => trialEndOf(token),
        age: token => ageOf(token, env),
        cap: token => studentCapOf(token, env),
        meter: id => env.STUDENT.getByName("u:" + id),
        // Starter AI's ledger: one a person, in its own meter named by the key studyboard_starter_claim gives (the account's
        // first email, hashed), not the account's: Delete My Account closes the account's meter, and the person's budget stays spent
        starter: key => { const s = env.STUDENT.getByName("s:" + key); return { reserve: (c, b, l) => s.starterReserve(c, b, l), settle: (i, a) => s.starterSettle(i, a), status: l => s.starterStatus(l),
          touch: l => s.starterTouch(l), hasBonus: () => s.starterBonus(), bornAt: c => s.starterBorn(c), isClaimed: () => s.starterClaimed(), setClaimed: () => s.starterSetClaimed(), facts: () => s.starterFacts(), paid: () => s.starterPaid() }; },
        setup: token => setupOf(token, env),
        claim: (token, uid, peek) => starterKeyOf(token, uid, env, fetch, Date.now(), !!peek),
        takeRun: (token, uid, kind, o) => takeRunOf(env, token, uid, kind, o || {}),
        starterDb: starterDb(env),
        totals: day => env.TOTALS.getByName("t:" + day),
        seen: day => env.TOTALS.getByName("s:" + day),
        allowance: name => env.TOTALS.getByName(name),
        ai: env.AI ? input => env.AI.run(FIRST_DECK_MODEL, input) : null,
        claude: {
          // Web fetch is a beta tool on Haiku-class models
          create: req => client.messages.create(req, (req.tools || []).some(t => t.name === "web_fetch") ? { headers: { "anthropic-beta": "web-fetch-2025-09-10" } } : undefined),
          count: async req => { const { max_tokens, ...rest } = req; void max_tokens; return (await client.messages.countTokens(rest)).input_tokens; }
        },
        // YouTube links: Google's Gemini API, also through AI Gateway with Unified Billing
        gemini: on ? async body => { const res = await fetch(`${gatewayBase(env)}/google-ai-studio/v1beta/models/${YT.model}:generateContent`, { method: "POST", headers: { "Content-Type": "application/json", "cf-aig-authorization": `Bearer ${env.CF_AIG_TOKEN}` }, body: JSON.stringify(body) }); return { status: res.status, json: await res.json().catch(() => null) }; } : null,
        embed: env.AI ? texts => env.AI.run(EMBED_MODEL, { text: texts }) : null,
        whisper,
        // The owner's alerts (the free weeks' monthly ceiling): a Discord or Slack webhook in ALERT_WEBHOOK_URL; none without it
        alert: /^https:\/\/[^\s]+$/.test(String(env.ALERT_WEBHOOK_URL || "")) ? async text => { await fetch(env.ALERT_WEBHOOK_URL, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ content: text, text }) }).catch(() => {}); } : null,
        // Cloudflare Turnstile: is this token from a real person on Studyboard's page (human.html on studyboardapp.com)?
        human: env.TURNSTILE_SECRET ? async (token, ip) => {
          const f = new FormData(); f.append("secret", env.TURNSTILE_SECRET); f.append("response", String(token).slice(0, 2048)); if (ip) f.append("remoteip", ip);
          try { const r = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", body: f }); const j = await r.json(); return !!j.success && (!j.action || j.action === "free-ai") && (!j.hostname || /(^|\.)studyboardapp\.com$/.test(j.hostname) || j.hostname === "localhost"); } catch (e) { return false; }
        } : null,
        defer: p => ctx.waitUntil(p.catch(() => {}))
      }));
    } catch (e) {
      return new Response(JSON.stringify({ error: "server" }), { status: 500, headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" } });
    }
  }
};
