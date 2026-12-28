// Group voice calls (VOICE-CALLS-PLAN.md): the Worker's part.
// - Audio goes between the apps through Cloudflare Realtime's SFU. Its app secret stays here: the app asks this Worker, which checks
//   (with supabase-calls.sql, as the service role) that the person is in the call and only touches their own session, then passes the
//   request on. A mic is always published as "mic-<user id>", and only someone in the same call can pull it.
// - Call Notes: each app sends only its own student's voice, in parts. A part is transcribed (Whisper on Workers AI) only when the
//   student is in the call, notes are on and they said Include Me; then the line is saved with their name. Audio is never kept.
// - The recap (summary, decisions, open questions, tasks with the words they came from) is written by Claude from the transcript and
//   the group's open tasks, checked here (cleanRecap), and saved for the whole group.
// Settings (wrangler secrets/vars): CALLS_APP_ID, CALLS_APP_SECRET; optional CALLS_TURN_KEY_ID, CALLS_TURN_KEY_TOKEN (TURN over 443,
// for school networks that block UDP); SUPABASE_URL, SUPABASE_SERVICE_KEY; CALLS_OFF="1" turns every call route off.
// - Calls never cost anything (checkCap, every 5 minutes): Cloudflare Realtime is free for the first 1,000 GB it sends out a month.
//   Past CALLS_CAP_GB (950) of Cloudflare's own count no new call starts and nobody new joins (calls going on carry on); 40 GB later
//   calls going on end too. Cloudflare's count is read with CALLS_USAGE_TOKEN (an API token with Account Analytics: Read) and
//   CF_ACCOUNT_ID; without it, or if it can't be read, the apps' own count (supabase-calls.sql, call_usage) is used, from
//   CALLS_CAP_COUNT_GB (850). Both over the last 31 days, so whichever day Cloudflare's month starts on, it stays under.
import { json, MODEL, costOf, audioCost, MAX_AUDIO_BYTES, timedSegs } from "./pro.js";

export const SFU_BASE = "https://rtc.live.cloudflare.com/v1";
export const STUN = [{ urls: ["stun:stun.cloudflare.com:3478"] }];
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SESSION = /^[A-Za-z0-9_-]{8,128}$/;
const MID = /^[A-Za-z0-9_-]{1,16}$/;
const MAX_SDP = 200 * 1024;
const MAX_PULL = 24;
// a part of someone's voice: at least half a second, at most 2 minutes
const PART_MIN_MS = 500, PART_MAX_MS = 120000;
const RECAP_MAX_TOKENS = 4000, CATCHUP_MAX_TOKENS = 400, LIVE_EVERY_MS = 20000, ASK_MAX_TOKENS = 700;
// at most this much of the group's past calls goes to Claude for one Ask Our Calls question (recaps first, then transcripts)
const MAX_ASK_CHARS = 60000;
// at most this much transcript goes to Claude (the most recent part of a very long call)
const MAX_TRANSCRIPT_CHARS = 120000;

export const callsConfig = env => ({
  on: String(env.CALLS_OFF || "") !== "1" && !!env.CALLS_APP_ID && !!env.CALLS_APP_SECRET && !!env.SUPABASE_URL && !!env.SUPABASE_SERVICE_KEY,
  appId: String(env.CALLS_APP_ID || ""), secret: String(env.CALLS_APP_SECRET || ""),
  turnId: String(env.CALLS_TURN_KEY_ID || ""), turnToken: String(env.CALLS_TURN_KEY_TOKEN || ""),
  base: String(env.CALLS_SFU_BASE || SFU_BASE).replace(/\/+$/, ""),
  db: String(env.SUPABASE_URL || "").replace(/\/+$/, ""), service: String(env.SUPABASE_SERVICE_KEY || ""),
  // Ask Our Calls reads only the database, so it works without the SFU settings (past calls stay searchable)
  ask: String(env.CALLS_OFF || "") !== "1" && !!env.SUPABASE_URL && !!env.SUPABASE_SERVICE_KEY
});
export const micName = uid => "mic-" + String(uid).toLowerCase();
const bearer = request => (request.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");

/* ---------- The SFU requests the app may make, checked (pure) ---------- */
const desc = (d, type) => d && typeof d === "object" && d.type === type && typeof d.sdp === "string" && d.sdp.length > 0 && d.sdp.length <= MAX_SDP ? { type, sdp: d.sdp } : null;
// push: publish your own mic (one audio track, named for you)
export function checkPush(body, uid) {
  const sd = desc(body && body.sessionDescription, "offer"), t = body && Array.isArray(body.tracks) ? body.tracks : null;
  if (!sd || !t || t.length !== 1) return null;
  const tr = t[0];
  if (!tr || tr.location !== "local" || !MID.test(String(tr.mid || "")) || tr.trackName !== micName(uid)) return null;
  return { sessionDescription: sd, tracks: [{ location: "local", mid: String(tr.mid), trackName: tr.trackName }] };
}
// pull: other people's mics in the same call (owners are checked against the database after this)
export function checkPull(body) {
  const t = body && Array.isArray(body.tracks) ? body.tracks : null;
  if (!t || !t.length || t.length > MAX_PULL) return null;
  const out = [];
  for (const tr of t) {
    if (!tr || tr.location !== "remote" || !SESSION.test(String(tr.sessionId || "")) || !/^mic-[0-9a-f-]{36}$/.test(String(tr.trackName || ""))) return null;
    out.push({ location: "remote", sessionId: String(tr.sessionId), trackName: String(tr.trackName) });
  }
  return { tracks: out };
}
export function checkRenegotiate(body) { const sd = desc(body && body.sessionDescription, "answer"); return sd ? { sessionDescription: sd } : null; }
export function checkClose(body) {
  const t = body && Array.isArray(body.tracks) ? body.tracks : null;
  if (!t || !t.length || t.length > MAX_PULL + 1 || !t.every(x => x && MID.test(String(x.mid || "")))) return null;
  const force = body.force === true, sd = force ? null : desc(body.sessionDescription, "offer");
  if (!force && !sd) return null;
  return { tracks: t.map(x => ({ mid: String(x.mid) })), force, ...(sd ? { sessionDescription: sd } : {}) };
}

/* ---------- The recap: the prompt and the check of what comes back (pure) ---------- */
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const WD = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const clip = (s, n) => String(s == null ? "" : s).replace(/\s+/g, " ").trim().slice(0, n);
const mmss = ms => { const s = Math.max(0, Math.round(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };
// Words to compare, in any language: letters (with their accents), numbers and apostrophes
const norm = s => String(s || "").normalize("NFKC").toLowerCase().replace(/[\u2018\u2019]/g, "'").replace(/[^\p{L}\p{M}\p{N}' ]+/gu, " ").replace(/\s+/g, " ").trim();
// Too short to say where it came from: under 4 letters, or under 2 in a script where a few characters are a sentence
const tooShort = n => n.length < (/[a-z]/.test(n) ? 4 : 2);
// What an item's key is made from. (Text with a-z keeps the older way, without accents, so items in recaps already saved keep theirs.)
const keyText = s => { const a = String(s || "").toLowerCase().replace(/[\u2018\u2019]/g, "'").replace(/[^a-z0-9' ]+/g, " ").replace(/\s+/g, " ").trim(); return a.length >= 4 && /[a-z]/.test(a) ? a : norm(s); };
export function transcriptText(input, max = MAX_TRANSCRIPT_CHARS) {
  const lines = (input.segments || []).map(s => `[${mmss(s.start)}] ${clip(s.name, 40) || "Someone"}: ${clip(s.text, 4000)}`);
  let text = lines.join("\n");
  if (text.length > max) text = "…\n" + text.slice(text.length - max);
  return text;
}
// Whisper's segments, without the ones it made up: on a part that's mostly a breath, a cough or a chair, it writes words anyway
// (often in another language). Each segment says how sure it is: likely no speech and unsure of the words, very unsure, or words
// repeated over and over (compression_ratio) are dropped. Null when Whisper gave no segments (its text is used as it is).
export function heardSegments(segments) {
  if (!Array.isArray(segments) || !segments.length) return null;
  const num = (x, d) => { const v = Number(x); return Number.isFinite(v) ? v : d; };
  return segments.filter(s => {
    if (!s || typeof s !== "object") return false;
    const ns = num(s.no_speech_prob, 0), lp = num(s.avg_logprob, 0), cr = num(s.compression_ratio, 1);
    return !(ns > 0.6 && lp < -0.7) && lp >= -1.2 && cr <= 2.4;
  });
}
export function recapPrompt(input, today) {
  const day = DAY.test(String(today || "")) ? today : new Date().toISOString().slice(0, 10);
  const wd = WD[new Date(day + "T12:00:00Z").getUTCDay()];
  const g = input.group || {};
  const members = (input.members || []).map(m => `- ${clip(m.name, 40)} (id ${m.id})`).join("\n");
  const notIn = (input.people || []).filter(p => !p.included).map(p => clip(p.name, 40));
  const tasks = (input.tasks || []).slice(0, 80).map(t => `- id ${t.id}: ${clip(t.title, 120)}${t.assignee ? `, assigned to ${t.assignee}` : ""}${t.due ? `, due ${String(t.due).slice(0, 10)}` : ""}`).join("\n") || "(none)";
  const system = `You write the notes for a student study group's voice call. Today is ${wd}, ${day}. Be accurate and brief, write for students, and use only what the transcript says.
Return ONLY one JSON object, no other text:
{"summary": "3-6 sentences", "decisions": ["..."], "openQuestions": ["..."],
 "actionItems": [{"title": "short task, starting with a verb", "assignee": "member id or null", "due": "YYYY-MM-DD or null", "evidence": "the exact words from the transcript", "atMs": number, "matchesTask": "open task id or null", "confidence": 0.0-1.0}],
 "studyNotes": "markdown study notes (what was explained, worked examples, mistakes made) or empty string if the call wasn't about studying content",
 "topics": ["course topics discussed"]}
Rules for actionItems:
- Only real commitments: someone says they'll do something ("I'll...", "I can do..."), or agrees when asked ("Can you...?" "Yes"), or the group agrees someone does it. Ideas, maybes and questions go in openQuestions instead.
- evidence must be copied word for word from one transcript line (at most 200 characters); atMs is that line's time in milliseconds.
- assignee is the id of the member who committed (from the member list), or null if unclear. Someone asked by name ("Maya, can you...") who agrees is the assignee; "I'll do it" means the speaker.${input.group && input.group.kind === "project" ? `
- This is a project group: also list work the group agrees must get done even when nobody took it yet, with assignee null.` : ""}
- Resolve dates against today ("by Thursday" is the next Thursday). If the day is unclear, due is null. Never guess.
- If an open task already covers it, set matchesTask to that task's id instead of making a duplicate.
At most 15 actionItems, 10 decisions, 10 openQuestions, 12 topics.`;
  const user = `Group: ${clip(g.name, 80)}${g.course ? ` (${clip(g.course, 80)})` : ""}, a ${g.kind === "project" ? "project group" : "study group"}${g.projectDue ? `, project due ${g.projectDue}` : ""}.
Members:
${members || "(none)"}
${notIn.length ? `In the call but not in the notes (their words aren't in the transcript): ${notIn.join(", ")}\n` : ""}Open group tasks:
${tasks}

Transcript (time, speaker, words):
${transcriptText(input)}`;
  return { system, messages: [{ role: "user", content: user }] };
}
// the first {...} in the model's text, parsed; null when there isn't one
// A short name for an item that stays the same when the list is made again during the call: from the words it came from (and its
// title, when two items came from the same words). People's choices (added, set aside) follow it from one list to the next.
export function itemKey(evidence, title, used) {
  const h = s => { let x = 0x811c9dc5; for (let i = 0; i < s.length; i++) { x ^= s.charCodeAt(i); x = Math.imul(x, 0x01000193) >>> 0; } return x.toString(36); };
  let k = "k" + h(keyText(evidence));
  if (used && used.has(k)) k = "k" + h(keyText(evidence) + "|" + keyText(title));
  for (let n = 2; used && used.has(k); n++) k = "k" + h(keyText(evidence) + "|" + keyText(title) + "|" + n);
  if (used) used.add(k);
  return k;
}
export function firstJson(text) {
  const s = String(text || ""), a = s.indexOf("{");
  if (a < 0) return null;
  for (let b = s.lastIndexOf("}"); b > a; b = s.lastIndexOf("}", b - 1)) { try { return JSON.parse(s.slice(a, b + 1)); } catch (e) {} }
  return null;
}
const strList = (v, n, len) => (Array.isArray(v) ? v : []).map(x => clip(x, len)).filter(Boolean).slice(0, n);
// Keeps only what the transcript backs: an item without words that are really in it is dropped; assignees must be members; due dates
// must be real days near the call; a matched task must be one of the group's open tasks
// the speaker taking something on themselves: "I'll...", "I will...", "I can do...", "I'm going to...", "let me...", "I've got it"
const SELF_PROMISE = /^\W*(?:(?:ok(?:ay)?|yeah|yes|sure|fine|alright|so|and|then|um+|uh+)\W+)*(?:i(?:'|’)?ll|i will|i can|i could|i(?:'|’)?m going to|i am going to|i(?:'|’)?m gonna|i(?:'|’)?ll take|let me|i(?:'|’)?ve got|i got)\b/i;
export function cleanRecap(raw, input, today) {
  if (!raw || typeof raw !== "object") return null;
  const ids = new Set((input.members || []).map(m => String(m.id).toLowerCase()));
  const open = new Set((input.tasks || []).map(t => String(t.id).toLowerCase()));
  const segs = (input.segments || []).map(s => ({ n: norm(s.text), start: Number(s.start) || 0, user: String(s.user || "").toLowerCase() }));
  const day = DAY.test(String(today || "")) ? today : new Date().toISOString().slice(0, 10), t0 = Date.parse(day + "T00:00:00Z");
  const items = [], used = new Set();
  for (const it of (Array.isArray(raw.actionItems) ? raw.actionItems : []).slice(0, 15)) {
    if (!it || typeof it !== "object") continue;
    const title = clip(it.title, 200), ev = clip(it.evidence, 200), nev = norm(ev);
    if (!title || tooShort(nev)) continue;
    const seg = segs.find(s => s.n.includes(nev));
    if (!seg) continue;
    let assignee = it.assignee == null ? null : String(it.assignee).toLowerCase();
    if (assignee && !ids.has(assignee)) assignee = null;
    // "I'll do it" is the speaker's own promise: theirs, when the AI left it unclear
    if (!assignee && seg.user && ids.has(seg.user) && SELF_PROMISE.test(ev)) assignee = seg.user;
    let due = typeof it.due === "string" && DAY.test(it.due) ? it.due : null;
    if (due) { const t = Date.parse(due + "T00:00:00Z"); if (!Number.isFinite(t) || t < t0 - 86400000 || t > t0 + 366 * 86400000 || new Date(t).toISOString().slice(0, 10) !== due) due = null; }
    const m = it.matchesTask == null ? null : String(it.matchesTask).toLowerCase();
    const conf = Number(it.confidence);
    items.push({ key: itemKey(ev, title, used), title, assignee, due, evidence: ev, atMs: seg.start, speaker: seg.user || null, matchesTask: m && open.has(m) ? m : null, confidence: Number.isFinite(conf) ? Math.min(1, Math.max(0, Math.round(conf * 100) / 100)) : 0.5 });
  }
  return {
    summary: clip(raw.summary, 1500),
    decisions: strList(raw.decisions, 10, 300),
    openQuestions: strList(raw.openQuestions, 10, 300),
    actionItems: items,
    studyNotes: String(raw.studyNotes == null ? "" : raw.studyNotes).slice(0, 20000).trim(),
    topics: strList(raw.topics, 12, 80),
    lines: segs.length, madeAt: new Date().toISOString(), model: "claude"
  };
}

/* ---------- Ask Our Calls: a question about the group's past calls, answered from them (pure) ---------- */
// The calls as text, newest first, each with a label (C1, C2...) the answer cites. Every recap fits before any transcript does.
export function askCorpus(input, max = MAX_ASK_CHARS) {
  const calls = (input && Array.isArray(input.calls) ? input.calls : []).slice(0, 40).map((c, i) => {
    const r = c.recap && typeof c.recap === "object" ? c.recap : {}, day = String(c.startedAt || "").slice(0, 10);
    const lines = [`### C${i + 1}: call on ${day}`];
    if (r.summary) lines.push("Summary: " + clip(r.summary, 1500));
    if ((r.decisions || []).length) lines.push("Decided: " + r.decisions.slice(0, 10).map(x => clip(x, 300)).join(" | "));
    if ((r.openQuestions || []).length) lines.push("Still open: " + r.openQuestions.slice(0, 10).map(x => clip(x, 300)).join(" | "));
    (r.actionItems || []).slice(0, 15).forEach(t => t && !t.dismissed && lines.push(`Task: ${clip(t.title, 200)}${t.evidence ? ` ("${clip(t.evidence, 200)}")` : ""}`));
    if (r.studyNotes) lines.push("Study notes: " + clip(r.studyNotes, 3000));
    if ((r.topics || []).length) lines.push("Topics: " + r.topics.slice(0, 12).map(x => clip(x, 80)).join(", "));
    const tr = (Array.isArray(c.lines) ? c.lines : []).map(l => `[${mmss(l.start)}] ${clip(l.name, 40) || "Someone"}: ${clip(l.text, 4000)}`);
    return { id: String(c.id || ""), startedAt: c.startedAt || null, label: "C" + (i + 1), head: lines.join("\n"), tr, lines: Array.isArray(c.lines) ? c.lines : [] };
  });
  let used = calls.reduce((n, c) => n + c.head.length + 2, 0), text = "";
  const kept = new Map();
  for (const c of calls) {   // transcripts, newest call first, while there's room
    const out = [];
    for (const l of c.tr) { if (used + l.length + 1 > max) break; out.push(l); used += l.length + 1; }
    kept.set(c.label, out);
  }
  text = calls.map(c => c.head + (kept.get(c.label).length ? "\nTranscript:\n" + kept.get(c.label).join("\n") : "")).join("\n\n");
  if (text.length > max) text = text.slice(0, max);
  return { text, calls };
}
export function askPrompt(input, question, corpus) {
  const g = (input && input.group) || {};
  const system = `You answer a student's question about their ${g.kind === "project" ? "project group" : "study group"}'s past voice calls, using only the call notes below (recaps and transcripts). Be brief and direct: 1-4 sentences. If the notes don't answer it, say so plainly and don't guess.
Return ONLY one JSON object, no other text:
{"found": true or false, "answer": "your answer", "sources": [{"call": "C1", "quote": "words copied exactly from that call's notes, at most 200 characters"}]}
Give at most 3 sources, the lines that back the answer. Quotes must be copied word for word.`;
  const user = `Group: ${clip(g.name, 80)}${g.course ? ` (${clip(g.course, 80)})` : ""}

Call notes, newest first:
${corpus.text}

Question: ${clip(question, 300)}`;
  return { system, messages: [{ role: "user", content: user }] };
}
// Keeps only sources whose words really are in that call's notes; a quote from a transcript line gets that line's time
export function cleanAnswer(raw, corpus) {
  if (!raw || typeof raw !== "object") return null;
  const answer = clip(raw.answer, 1200);
  if (!answer) return null;
  const by = new Map(corpus.calls.map(c => [c.label, c])), seen = new Set(), sources = [];
  for (const s of (Array.isArray(raw.sources) ? raw.sources : []).slice(0, 6)) {
    const c = s && by.get(String(s.call || "").toUpperCase()), q = clip(s && s.quote, 200), nq = norm(q);
    if (!c || tooShort(nq) || seen.has(c.label + nq)) continue;
    const line = c.lines.find(l => norm(l.text).includes(nq));
    if (!line && !norm(c.head).includes(nq)) continue;
    seen.add(c.label + nq);
    sources.push({ call: c.id, startedAt: c.startedAt, quote: q, atMs: line ? Number(line.start) || 0 : null, who: line ? clip(line.name, 40) : "" });
    if (sources.length >= 3) break;
  }
  return { found: raw.found !== false && (sources.length > 0 || raw.found === true), answer, sources };
}

/* ---------- Calls never cost anything: the pause (pure) ---------- */
const GB = 1e9, MS_DAY = 86400000, WINDOW_DAYS = 31;
const num = (v, d) => { const x = Number(v); return v === undefined || v === null || v === "" || !Number.isFinite(x) ? d : x; };
export const capConfig = env => {
  const meterGb = Math.min(num(env.CALLS_CAP_GB, 950), 990), countGb = Math.min(num(env.CALLS_CAP_COUNT_GB, 850), 990), end = Math.max(0, num(env.CALLS_CAP_END_GB, 40));
  return { meterGb, meterEndGb: Math.min(meterGb + end, 1000), countGb, countEndGb: Math.min(countGb + end, 1000),
    account: String(env.CF_ACCOUNT_ID || ""), token: String(env.CALLS_USAGE_TOKEN || ""), turn: !!(env.CALLS_TURN_KEY_ID && env.CALLS_TURN_KEY_TOKEN) };
};
export const dayStr = t => new Date(t).toISOString().slice(0, 10);
// Days as [{day: "YYYY-MM-DD", bytes}] -> one total a day, only the last 31 days (today and the 30 before, UTC)
export function windowDays(days, now) {
  const first = dayStr(now - (WINDOW_DAYS - 1) * MS_DAY), last = dayStr(now), out = new Map();
  for (const d of Array.isArray(days) ? days : []) {
    const day = String(d && d.day || "").slice(0, 10), b = Number(d && d.bytes);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || day < first || day > last || !Number.isFinite(b) || b <= 0) continue;
    out.set(day, (out.get(day) || 0) + b);
  }
  return out;
}
// What to do: 'none', 'new' (no new calls) or 'all' (calls going on end too), and until when (the first day the last 31 days
// are back under 95% of the line, the days to come counting as nothing)
export function capDecision(days, now, soft, hard) {
  const w = windowDays(days, now); let total = 0; for (const b of w.values()) total += b;
  const gb = Math.round(total / GB * 10) / 10;
  const level = total >= hard * GB ? "all" : total >= soft * GB ? "new" : "none";
  if (level === "none") return { level, until: null, gb };
  const today = Date.parse(dayStr(now) + "T00:00:00Z");
  for (let k = 1; k <= WINDOW_DAYS; k++) {
    const from = dayStr(today + (k - WINDOW_DAYS + 1) * MS_DAY); let left = 0;
    for (const [day, b] of w) if (day >= from) left += b;
    if (left < soft * GB * 0.95) return { level, until: new Date(today + k * MS_DAY).toISOString(), gb };
  }
  return { level, until: new Date(today + WINDOW_DAYS * MS_DAY).toISOString(), gb };
}
// Cloudflare's count is used only when it sees the calls: at least half what the apps counted (they count phones generously)
export function meterTrusted(meter, count, now) {
  const sum = m => { let t = 0; for (const b of windowDays(m, now).values()) t += b; return t; };
  const c = sum(count); return c < 5 * GB || sum(meter) >= c / 2;
}

/* ---------- Wiring ---------- */
function dbRpc(cfg, fetchFn) {
  return async (name, args) => {
    let res;
    try { res = await fetchFn(`${cfg.db}/rest/v1/rpc/${name}`, { method: "POST", headers: { apikey: cfg.service, Authorization: "Bearer " + cfg.service, "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify(args) }); }
    catch (e) { throw Object.assign(new Error("db"), { status: 503 }); }
    if (!res.ok) throw Object.assign(new Error("db"), { status: 503 });
    return res.json().catch(() => null);
  };
}
function sfuApi(cfg, fetchFn) {
  return async (method, path, body) => {
    let res;
    try { res = await fetchFn(`${cfg.base}/apps/${encodeURIComponent(cfg.appId)}/${path}`, { method, headers: { Authorization: "Bearer " + cfg.secret, "Content-Type": "application/json" }, ...(body === undefined ? {} : { body: JSON.stringify(body) }) }); }
    catch (e) { return { status: 502, body: { error: "sfu" } }; }
    const j = await res.json().catch(() => ({}));
    return { status: res.status, body: j };
  };
}
async function iceServers(cfg, fetchFn) {
  if (!cfg.turnId || !cfg.turnToken) return STUN;
  try {
    const res = await fetchFn(`${SFU_BASE}/turn/keys/${encodeURIComponent(cfg.turnId)}/credentials/generate-ice-servers`, { method: "POST", headers: { Authorization: "Bearer " + cfg.turnToken, "Content-Type": "application/json" }, body: JSON.stringify({ ttl: 4 * 3600 }) });
    const j = await res.json().catch(() => null);
    if (res.ok && j && Array.isArray(j.iceServers) && j.iceServers.length) return j.iceServers.slice(0, 6);
  } catch (e) {}
  return STUN;
}
// Cloudflare's own count of what Realtime sent out each day (its SFU and, with TURN keys, its TURN), from the GraphQL Analytics API
export const GRAPHQL = "https://api.cloudflare.com/client/v4/graphql";
async function meterDays(cap, fetchFn, now) {
  const from = dayStr(now - (WINDOW_DAYS - 1) * MS_DAY), to = dayStr(now);
  const ask = async ds => {
    const query = `query { viewer { accounts(filter: {accountTag: ${JSON.stringify(cap.account)}}) { ${ds}(limit: 100, filter: {date_geq: "${from}", date_leq: "${to}"}) { dimensions { date } sum { egressBytes } } } } }`;
    const res = await fetchFn(GRAPHQL, { method: "POST", headers: { Authorization: "Bearer " + cap.token, "Content-Type": "application/json" }, body: JSON.stringify({ query }) });
    const j = await res.json().catch(() => null), acc = j && j.data && j.data.viewer && Array.isArray(j.data.viewer.accounts) ? j.data.viewer.accounts[0] : null;
    if (!res.ok || !j || (Array.isArray(j.errors) && j.errors.length) || !acc || !Array.isArray(acc[ds])) throw new Error("meter");
    return acc[ds].map(r => ({ day: r && r.dimensions && r.dimensions.date, bytes: Number(r && r.sum && r.sum.egressBytes) || 0 }));
  };
  const sfu = await ask("callsUsageAdaptiveGroups");
  // without TURN keys the calls don't use TURN: its count is added if there is one
  const turn = await ask("callsTurnUsageAdaptiveGroups").catch(e => { if (cap.turn) throw e; return []; });
  return sfu.concat(turn);
}
// Every 5 minutes (the Worker's cron): count, decide, and set the pause the database checks (call_pause_set)
// deps: {fetch?, now()?}. Returns the decision (and where its count came from), or null without the database.
export async function checkCap(env, deps = {}) {
  const cfg = callsConfig(env), cap = capConfig(env), fetchFn = deps.fetch || fetch, now = deps.now ? deps.now() : Date.now();
  if (!cfg.db || !cfg.service) return null;
  const rpc = dbRpc(cfg, fetchFn);
  const rows = await rpc("call_usage_days", { p_days: WINDOW_DAYS });
  const count = (Array.isArray(rows) ? rows : []).map(r => ({ day: r && r.day, bytes: Number(r && r.bytes) || 0 }));
  let meter = null, why = "";
  if (cap.account && cap.token) {
    try { meter = await meterDays(cap, fetchFn, now); if (!meterTrusted(meter, count, now)) { why = "meter_low"; meter = null; } }
    catch (e) { why = "meter_unreadable"; meter = null; }
  } else why = "no_meter";
  const d = meter ? capDecision(meter, now, cap.meterGb, cap.meterEndGb) : capDecision(count, now, cap.countGb, cap.countEndGb);
  const source = meter ? "meter" : "count";
  await rpc("call_pause_set", { p_level: d.level, p_until: d.until, p_source: source + (why ? ":" + why : ""), p_gb: d.gb });
  return { ...d, source, why };
}
const first = r => (Array.isArray(r) ? r[0] : r) || null;
async function readJson(request, max = 300 * 1024) {
  const raw = await request.text();
  if (raw.length > max) throw Object.assign(new Error("too_long"), { status: 413 });
  try { return JSON.parse(raw); } catch (e) { throw Object.assign(new Error("bad"), { status: 400 }); }
}

// Ask Our Calls: POST /v1/call/ask?group=<id> {q}. Any member of the group; each question counts toward a daily limit.
async function askRoute(request, url, cfg, fetchFn, deps) {
  if (!cfg.ask || !deps.claude) return json({ error: "off" }, 503);
  if (request.method !== "POST") return json({ error: "method" }, 405);
  const user = await deps.user(bearer(request));
  if (!user || user.anonymous) return json({ error: "auth" }, 401);
  const gid = String(url.searchParams.get("group") || "");
  if (!UUID.test(gid)) return json({ error: "bad" }, 400);
  try {
    const body = await readJson(request, 8 * 1024), q = clip(body && body.q, 300);
    if (q.length < 3) return json({ error: "bad" }, 400);
    const rpc = dbRpc(cfg, fetchFn), input = await rpc("call_ask_input", { p_group: gid, p_user: user.id });
    if (!input) return json({ error: "not_member" }, 403);
    if (input.error === "blocked") return json({ error: "blocked" }, 403);
    if (input.error === "limit") return json({ error: "limit", limit: input.limit }, 429);
    const corpus = askCorpus(input);
    if (!corpus.calls.length) return json({ error: "empty" }, 409);
    const p = askPrompt(input, q, corpus);
    const res = await deps.claude.create({ model: MODEL, max_tokens: ASK_MAX_TOKENS, system: p.system, messages: p.messages });
    if (deps.record && res && res.usage) deps.record("claude", "call-ask", res.usage, costOf(res.usage));
    const out = cleanAnswer(firstJson((res && res.content || []).filter(c => c.type === "text").map(c => c.text).join("")), corpus);
    return out ? json(out) : json({ error: "ai_failed" }, 502);
  } catch (e) {
    const st = e && e.status;
    return json({ error: st === 413 ? "too_long" : st === 400 ? "bad" : "busy" }, st === 413 || st === 400 ? st : 503);
  }
}

// deps: {user(token), fetch, whisper(bytes)?, claude: {create(req)}?, record(kind, task, usage, cost)?, now()?}
// Returns a Response for /v1/call/*, null for everything else
export async function callRoute(request, env, deps) {
  const url = new URL(request.url), path = url.pathname;
  if (!path.startsWith("/v1/call/")) return null;
  if (request.method === "OPTIONS") return null;   // pro.js answers every preflight the same way
  const cfg = callsConfig(env), fetchFn = deps.fetch || fetch;
  if (path === "/v1/call/status") return json({ on: cfg.on, notes: cfg.on && !!deps.whisper, recap: cfg.on && !!deps.claude, ask: cfg.ask && !!deps.claude });
  if (path === "/v1/call/ask") return askRoute(request, url, cfg, fetchFn, deps);
  if (!cfg.on) return json({ error: "off" }, 503);
  if (request.method !== "POST") return json({ error: "method" }, 405);
  const user = await deps.user(bearer(request));
  if (!user || user.anonymous) return json({ error: "auth" }, 401);
  const rpc = dbRpc(cfg, fetchFn), sfu = sfuApi(cfg, fetchFn), now = deps.now ? deps.now() : Date.now();
  try {
    const callId = String(url.searchParams.get("call") || "");
    if (!UUID.test(callId)) return json({ error: "bad" }, 400);
    const me = first(await rpc("call_auth", { p_call: callId, p_user: user.id }));
    // not in this group (or no such call)
    if (!me) return json({ error: "not_member" }, 403);
    if (me.shut_out) return json({ error: "blocked" }, 403);
    const inCall = me.live && me.here && !me.removed;
    // At most n of this person's requests of a kind an hour (studyboard_rate_hit, supabase-lean.sql). If the count can't be
    // kept (the database didn't answer), the request waits: these cost money each, so they never run uncounted.
    const underLimit = async (kind, n) => { try { return (await rpc("studyboard_rate_hit", { p_key: `call-${kind}:${user.id}`, p_max: n, p_window: 3600 })) !== false; } catch (e) { return false; } };

    // A new SFU session for this person in this call, and the servers to reach it
    if (path === "/v1/call/session") {
      if (!inCall) return json({ error: me.removed ? "removed" : "not_in_call" }, 403);
      const r = await sfu("POST", "sessions/new");
      const sid = r.body && r.body.sessionId;
      if (r.status >= 300 || !SESSION.test(String(sid || ""))) return json({ error: "sfu", detail: r.body && r.body.errorCode }, 502);
      if (!(await rpc("call_attach_session", { p_call: callId, p_user: user.id, p_session: sid }))) return json({ error: "not_in_call" }, 403);
      return json({ sessionId: sid, trackName: micName(user.id), iceServers: await iceServers(cfg, fetchFn) });
    }

    // Whose mics to listen to: everyone else in the call who has a session
    if (path === "/v1/call/peers") {
      if (!inCall) return json({ error: me.removed ? "removed" : "not_in_call" }, 403);
      const rows = await rpc("call_sessions", { p_call: callId, p_except: user.id });
      return json({ peers: (Array.isArray(rows) ? rows : []).filter(r => r && SESSION.test(String(r.session || ""))).slice(0, 100).map(r => ({ user: r.user_id, sessionId: r.session, trackName: micName(r.user_id) })) });
    }

    // The SFU requests, on your own session only
    if (path === "/v1/call/sfu") {
      if (!inCall) return json({ error: me.removed ? "removed" : "not_in_call" }, 403);
      if (!SESSION.test(String(me.session || ""))) return json({ error: "no_session" }, 409);
      // the same account joined on another device since: that device's session is the one in the call now
      const asked = url.searchParams.get("sid");
      if (asked && asked !== me.session) return json({ error: "moved" }, 409);
      const body = await readJson(request), op = String(url.searchParams.get("op") || ""), sid = encodeURIComponent(me.session);
      let out, r;
      if (op === "push") {
        if (!(out = checkPush(body, user.id))) return json({ error: "bad" }, 400);
        r = await sfu("POST", `sessions/${sid}/tracks/new`, out);
      } else if (op === "pull") {
        if (!(out = checkPull(body))) return json({ error: "bad" }, 400);
        // each mic has to belong to someone in this call right now, and be theirs by name
        for (const t of out.tracks) {
          const owner = await rpc("call_session_owner", { p_call: callId, p_session: t.sessionId });
          if (!owner || micName(owner) !== t.trackName) return json({ error: "not_in_call", track: t.trackName }, 403);
        }
        r = await sfu("POST", `sessions/${sid}/tracks/new`, out);
      } else if (op === "renegotiate") {
        if (!(out = checkRenegotiate(body))) return json({ error: "bad" }, 400);
        r = await sfu("PUT", `sessions/${sid}/renegotiate`, out);
      } else if (op === "close") {
        if (!(out = checkClose(body))) return json({ error: "bad" }, 400);
        r = await sfu("PUT", `sessions/${sid}/tracks/close`, out);
      } else return json({ error: "bad" }, 400);
      return json(r.body || {}, r.status >= 200 && r.status < 300 ? 200 : r.status === 502 ? 502 : 400);
    }

    // Call Notes: one part of your own voice
    if (path === "/v1/call/transcribe") {
      if (!deps.whisper) return json({ error: "off" }, 503);
      if (!inCall) return json({ error: "not_in_call" }, 403);
      if (!me.notes_on) return json({ error: "notes_off" }, 409);
      if (!me.included) return json({ error: "not_included" }, 409);
      // one person talking all hour sends a part every 4 to 15 seconds
      if (!(await underLimit("transcribe", 1000))) return json({ error: "rate" }, 429);
      const at = Math.round(Number(url.searchParams.get("at"))), ms = Math.round(Number(url.searchParams.get("ms")));
      if (!Number.isFinite(at) || at < 0 || at > 86400000 || !Number.isFinite(ms) || ms < PART_MIN_MS || ms > PART_MAX_MS) return json({ error: "bad" }, 400);
      const type = String(request.headers.get("Content-Type") || "").split(";")[0].trim().toLowerCase();
      if (!/^audio\/[a-z0-9.+-]{1,40}$/.test(type)) return json({ error: "bad" }, 400);
      if (Number(request.headers.get("Content-Length") || 0) > MAX_AUDIO_BYTES) return json({ error: "too_long" }, 413);
      const bytes = new Uint8Array(await request.arrayBuffer());
      if (!bytes.length) return json({ error: "bad" }, 400);
      if (bytes.length > MAX_AUDIO_BYTES) return json({ error: "too_long" }, 413);
      // the language the student's device is set to: Whisper left to guess hears a cough or a breath as a word in some other language
      const lang = /^[a-z]{2}$/.test(String(url.searchParams.get("lang") || "")) ? url.searchParams.get("lang") : null;
      const out = await deps.whisper(bytes, lang ? { language: lang } : {});
      const secs = Number(out && out.transcription_info && out.transcription_info.duration);
      if (deps.record) deps.record("whisper", "call", Number.isFinite(secs) ? { audio_seconds: secs } : null, audioCost(Number.isFinite(secs) ? secs : ms / 1000));
      const kept = heardSegments(out && out.segments);
      const text = clip(kept ? kept.map(x => String(x.text || "").trim()).filter(Boolean).join(" ") : out && out.text, 4000);
      // silence, or Whisper's usual words for it
      if (!text || /^(\[?(blank_audio|silence|music)\]?|you\.?|thank you\.?)$/i.test(text)) return json({ text: "" });
      const segs = timedSegs(kept || (out && out.segments)), end = at + Math.min(ms, Number.isFinite(secs) ? Math.round(secs * 1000) : ms);
      const id = await rpc("call_add_segment", { p_call: callId, p_user: user.id, p_start: at, p_end: Math.max(at, end), p_text: text });
      // notes were turned off, or the person said Not Me, while this part was on its way: nothing was kept
      if (id == null) return json({ text: "", dropped: true });
      return json({ id, text, at, end: Math.max(at, end), ...(segs.length ? { segs } : {}) });
    }

    // The recap, for the whole group (any member can make it, during or after the call)
    if (path === "/v1/call/recap" || path === "/v1/call/catchup") {
      if (!deps.claude) return json({ error: "off" }, 503);
      const input = await rpc("call_recap_input", { p_call: callId });
      if (!input || !Array.isArray(input.segments) || !input.segments.length) return json({ error: "empty" }, 409);
      const isCatchup = path === "/v1/call/catchup", livePrev = input.recap && typeof input.recap === "object" ? input.recap : null;
      const cachedLive = !isCatchup && url.searchParams.get("live") === "1" && livePrev && (livePrev.lines >= input.segments.length || now - (Date.parse(livePrev.madeAt) || 0) < LIVE_EVERY_MS);
      // each of these asks Claude: Tasks Heard asks at most every 20 seconds, and only after new words
      if (!cachedLive && !(await underLimit(isCatchup ? "catchup" : "recap", isCatchup ? 12 : 150))) return json({ error: "rate" }, 429);
      // "Tomorrow" means the day after the call, where the student is: the day the call started, in their time zone (tz: minutes
      // behind UTC, sent by the app; an app from before that sends none, and gets the call's day in UTC)
      const tz = Math.max(-900, Math.min(900, Number(url.searchParams.get("tz")) || 0)), t0 = Date.parse(input.call && input.call.startedAt) || now;
      const today = new Date(t0 - tz * 60000).toISOString().slice(0, 10);
      if (path === "/v1/call/catchup") {
        const res = await deps.claude.create({ model: MODEL, max_tokens: CATCHUP_MAX_TOKENS,
          system: "Someone just joined a student study group's call late. In at most 3 short sentences, say what the group has talked about and decided so far, from the transcript only. Plain text, no lists.",
          messages: [{ role: "user", content: transcriptText(input, 30000) }] });
        const text = clip((res && res.content || []).filter(c => c.type === "text").map(c => c.text).join(" "), 600);
        if (deps.record && res && res.usage) deps.record("claude", "call-catchup", res.usage, costOf(res.usage));
        return text ? json({ text }) : json({ error: "ai_failed" }, 502);
      }
      // While the call goes on, the list of tasks heard is made again now and then: the last one is given back unless there's
      // something new to read and it's been a little while
      const prev = input.recap && typeof input.recap === "object" ? input.recap : null;
      if (url.searchParams.get("live") === "1" && prev && (prev.lines >= input.segments.length || now - (Date.parse(prev.madeAt) || 0) < LIVE_EVERY_MS))
        return json({ recap: prev, cached: true });
      const p = recapPrompt(input, today);
      const res = await deps.claude.create({ model: MODEL, max_tokens: RECAP_MAX_TOKENS, system: p.system, messages: p.messages });
      if (deps.record && res && res.usage) deps.record("claude", "call-recap", res.usage, costOf(res.usage));
      const raw = firstJson((res && res.content || []).filter(c => c.type === "text").map(c => c.text).join(""));
      const recap = cleanRecap(raw, input, today);
      if (!recap) return json({ error: "ai_failed" }, 502);
      recap.madeAt = new Date(now).toISOString();
      await rpc("call_recap_save", { p_call: callId, p_recap: recap, p_by: user.id });
      return json({ recap });
    }
    return json({ error: "not_found" }, 404);
  } catch (e) {
    const s = e && e.status;
    return json({ error: s === 413 ? "too_long" : s === 400 ? "bad" : "busy" }, s === 413 || s === 400 ? s : 503);
  }
}
