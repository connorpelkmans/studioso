// node tests/calls.e2e.js            (CALL_SHOTS=dir to save screenshots)
// Group voice calls end to end, with real audio: three members in three browsers talk through a stand-in for Cloudflare's SFU (a fourth
// page that relays each person's WebRTC mic to the others, as the SFU does), and every request goes through the real Worker code
// (cloudflare/ai-pro/src/calls.js) to a server kept here in Node with the rules of supabase-calls.sql.
// Connor and Maya are on computers (the browser's own WebRTC); Jo is on a phone, where the call runs in the native plugin: here a
// stand-in for StudyboardNative.call with the bridge's exact contract (native-bridge.js section 14), built on the browser's WebRTC.
// Covers: start and join, hearing each other (audio levels arrive through the SFU), mute, Call Notes with each person's consent,
// captions, Focus Together (muted while studying together, open on the break), the docked bar on other tabs, a late joiner's
// Catch Me Up, the Lock Screen's Mute button, the recap with tasks (each with the words it came from) added to the group's tasks,
// Accept and Not Mine, Post to Chat, removing someone, and the call ending when the last person leaves.
"use strict";
const http = require("http"), fs = require("fs"), path = require("path"), assert = require("assert"), crypto = require("crypto"), {pathToFileURL} = require("url");
const {chromium, executablePath} = require("./pw");
const csp = require("../scripts/csp");
const root = path.join(__dirname, "..");
const SHOTS = process.env.CALL_SHOTS || "";
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };

const server = http.createServer((req, res) => {
  const u = new URL(req.url, "http://x"); let p = decodeURIComponent(u.pathname); if (p === "/") p = "/index.html";
  const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end("no"); return; }
  const ext = path.extname(f), mime = {".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".css": "text/css", ".png": "image/png", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".webmanifest": "application/manifest+json", ".webp": "image/webp"};
  res.writeHead(200, {"content-type": mime[ext] || "application/octet-stream"});
  if (p === "/index.html" || /^\/bundle\/[^/]+\.js$/.test(p)) { res.end((/\.html$/.test(p) ? csp.apply : String)(fs.readFileSync(f, "utf8").replace("const PRO_ENFORCED = true;", "const PRO_ENFORCED = false;"))); return; }
  fs.createReadStream(f).pipe(res);
});

const chatGaps = pg => pg.evaluate(() => { const p = document.getElementById("grpPane-chat"), vis = e => e.getBoundingClientRect().height > 0;
      const boxes = [...p.children].flatMap(c => c.id === "callSec" ? [...c.children] : [c]).filter(vis).map(e => e.getBoundingClientRect());
      return boxes.slice(1).map((b, i) => Math.round(b.top - boxes[i].bottom)); });

/* ---------- The server: the group, its tasks and chat, and the calls (supabase-calls.sql's rules) ---------- */
const NAMES = {"aaaaaaaa-0000-4000-8000-00000000c001": "Connor", "bbbbbbbb-0000-4000-8000-00000000c002": "Maya", "cccccccc-0000-4000-8000-00000000c003": "Jo"};
const PAUSED_MSG = "SB_CALL_PAUSED: Calls are paused for now (this month's free call time is used up). They're back on January 3.";
const DB = {
  // what each app said it received at its pings (calls stay free: supabase-calls.sql call_usage), and the Worker's pause
  rx: [], paused: null,
  study_groups: [{id: "f1f1f1f1-0000-4000-8000-0000000000f1", name: "Bio Squad", owner_id: "aaaaaaaa-0000-4000-8000-00000000c001", invite_code: "ABCD-EFGH", course: "BIO 101", kind: "study", created_at: "2026-01-01T00:00:00Z"},
    {id: "f2f2f2f2-0000-4000-8000-0000000000f2", name: "Enzyme Poster", owner_id: "aaaaaaaa-0000-4000-8000-00000000c001", invite_code: "PROJ-ECTS", course: "BIO 101", kind: "project", project_due: "2027-01-15", created_at: "2026-01-02T00:00:00Z"}],
  group_members: Object.keys(NAMES).map((u, i) => ({group_id: "f1f1f1f1-0000-4000-8000-0000000000f1", user_id: u, role: u === "aaaaaaaa-0000-4000-8000-00000000c001" ? "owner" : "member", display_name: NAMES[u], joined_at: `2026-01-0${i + 1}T00:00:00Z`}))
    .concat(["aaaaaaaa-0000-4000-8000-00000000c001", "bbbbbbbb-0000-4000-8000-00000000c002"].map((u, i) => ({group_id: "f2f2f2f2-0000-4000-8000-0000000000f2", user_id: u, role: i ? "member" : "owner", display_name: NAMES[u], joined_at: "2026-01-02T00:00:00Z"}))),
  study_profiles: Object.keys(NAMES).map(u => ({user_id: u, display_name: NAMES[u]})),
  group_messages: [], group_tasks: [],
  group_task_lists: [{id: "pl1", group_id: "f2f2f2f2-0000-4000-8000-0000000000f2", title: "Poster Tasks", course_code: "BIO 101", created_by: "aaaaaaaa-0000-4000-8000-00000000c001", created_at: "2026-01-02T00:00:00Z", archived: false},
    {id: "pl2", group_id: "f2f2f2f2-0000-4000-8000-0000000000f2", title: "Presentation", course_code: "BIO 101", created_by: "aaaaaaaa-0000-4000-8000-00000000c001", created_at: "2026-01-03T00:00:00Z", archived: false}],
  group_calls: [], call_people: [], call_consents: [], call_segments: [], call_recaps: [], call_quizzes: [], call_quiz_answers: [],
  // the group's live whiteboards and concept maps (Show a Board puts one up in the call); the deleted one isn't offered
  group_boards: [{id: "b0a1d000-0000-4000-8000-0000000000b1", group_id: "f1f1f1f1-0000-4000-8000-0000000000f1", created_by: "aaaaaaaa-0000-4000-8000-00000000c001", name: "Cell Diagram", tpl: "blank", deleted: false, preview: null, updated_at: "2026-01-06T00:00:00Z"},
    {id: "b0a1d000-0000-4000-8000-0000000000b2", group_id: "f1f1f1f1-0000-4000-8000-0000000000f1", created_by: "aaaaaaaa-0000-4000-8000-00000000c001", name: "Old Board", tpl: "blank", deleted: true, preview: null, updated_at: "2026-01-04T00:00:00Z"}],
  group_maps: [{id: "c0a1d000-0000-4000-8000-0000000000c3", group_id: "f1f1f1f1-0000-4000-8000-0000000000f1", created_by: "aaaaaaaa-0000-4000-8000-00000000c001", name: "Krebs Cycle", course: "BIO 101", deleted: false, updated_at: "2026-01-06T00:00:00Z",
    preview: {n: [{id: "root", l: "Krebs Cycle", r: 1}, {id: "n1", l: "Citrate"}, {id: "n2", l: "Isocitrate"}, {id: "n3", l: "Succinyl-CoA"}, {id: "n4", l: "Fumarate"}, {id: "n5", l: "Oxaloacetate"}],
      e: [["root", "n1"], ["n1", "n2"], ["n2", "n3"], ["n3", "n4"], ["n4", "n5"], ["n5", "n1"]], p: {root: [0, 0], n1: [0, -150], n2: [150, -60], n3: [130, 110], n4: [-130, 110], n5: [-150, -60]}}}],
  group_board_people: [], group_map_people: [], group_board_ops: [], group_map_ops: [],
  // a deck Connor shared with the study group (Quiz Together asks its cards)
  group_items: [{id: "it-cell", group_id: "f1f1f1f1-0000-4000-8000-0000000000f1", user_id: "aaaaaaaa-0000-4000-8000-00000000c001", author_name: "Connor", kind: "deck", ref_id: "d-cell", title: "Cell Bio",
    data: {v: 1, app: "studyboard", type: "deck", name: "Cell Bio", course: null, quizzes: [], hash: "h1", cards: [
      {id: "cb1", front: "Powerhouse of the cell?", back: "Mitochondria"}, {id: "cb2", front: "Where are proteins made?", back: "Ribosome"}, {id: "cb3", front: "What holds the DNA?", back: "Nucleus"}]},
    created_at: "2026-01-05T00:00:00Z", updated_at: "2026-01-05T00:00:00Z"}]
};
const member = (gid, u) => DB.group_members.some(m => m.group_id === gid && m.user_id === u);
const now = () => new Date().toISOString();
const GROUPED = new Set(["group_members", "group_messages", "group_task_lists", "group_tasks", "group_calls", "call_people", "call_consents", "call_segments", "call_recaps", "group_items", "group_boards", "group_maps", "group_board_people", "group_map_people", "group_board_ops", "group_map_ops"]);
function serve(me, req){
  const t = req.t, rows0 = DB[t] || [];
  const pass = r => (req.f || []).every(([k, c, v]) => k === "eq" ? r[c] === v : k === "neq" ? r[c] !== v : k === "in" ? v.includes(r[c]) : true);
  const visible = r => t === "study_groups" ? member(r.id, me) : GROUPED.has(t) ? member(r.group_id, me) : true;
  if (req.op === "insert") {
    if (t !== "group_messages") return {error: {code: "42501", message: "permission denied"}};
    const out = [].concat(req.rows).map(r => Object.assign({id: crypto.randomUUID(), user_id: me, author_name: NAMES[me], created_at: now()}, r));
    if (out.some(r => !member(r.group_id, me))) return {error: {code: "42501", message: "row-level security"}};
    DB.group_messages.push(...out); return {data: req.one ? out[0] : out};
  }
  // who has a group board or map (99-whiteboard-share, 99-concept-map-groups add themselves)
  if (req.op === "upsert" && /^group_(board|map)_people$/.test(t)) { [].concat(req.rows).forEach(r => { if (member(r.group_id, me) && !DB[t].some(x => x.user_id === me && (x.board_id || x.map_id) === (r.board_id || r.map_id))) DB[t].push(Object.assign({user_id: me, added_at: now()}, r)); }); return {data: null}; }
  if (req.op !== "select") return {data: null};
  let rows = rows0.filter(r => visible(r) && pass(r));
  if (req.order) rows = rows.slice().sort((a, b) => (a[req.order[0]] > b[req.order[0]] ? 1 : a[req.order[0]] < b[req.order[0]] ? -1 : 0) * (req.order[1] ? 1 : -1));
  if (req.lim) rows = rows.slice(0, req.lim);
  rows = JSON.parse(JSON.stringify(rows));
  if (t === "call_people") rows.forEach(r => delete r.sfu_session);   // members can't read anyone's SFU session (column grants)
  return {data: req.one ? rows[0] || null : rows};
}
const E = m => ({error: {message: m}});
const callOf = id => DB.group_calls.find(c => c.id === id);
const personOf = (id, u) => DB.call_people.find(p => p.call_id === id && p.user_id === u);
const row = c => Object.assign(JSON.parse(JSON.stringify(c)), {limits: {pro: true, max_people: 25}});
const canHost = (c, me) => c.started_by === me || DB.study_groups.some(g => g.id === c.group_id && g.owner_id === me);
const inCallNow = (id, u) => { const c = callOf(id), p = personOf(id, u); return !!c && c.status === "live" && !!p && p.here && !p.removed; };
const RPC = {
  // Show a Board, as supabase-calls.sql does it
  call_share(me, a){
    const c = callOf(a.p_call); if (!c || !inCallNow(c.id, me)) return E("SB_CALL_MEMBER: Join the call first.");
    if (a.p_kind == null) { c.shared = null; return {data: row(c)}; }
    const t = a.p_kind === "board" ? DB.group_boards : a.p_kind === "map" ? DB.group_maps : null; if (!t) return E("SB_CALL_SHARE: Pick a whiteboard or a concept map.");
    const b = t.find(x => x.id === a.p_id && x.group_id === c.group_id && !x.deleted); if (!b) return E("SB_CALL_SHARE: That isn't one of this group's boards anymore.");
    c.shared = {kind: a.p_kind, id: b.id, name: b.name, by: me, byName: NAMES[me], at: now()}; return {data: row(c)};
  },
  // Quiz Together, as supabase-calls.sql does it
  call_quiz_start(me, a){
    const c = callOf(a.p_call); if (!c || !inCallNow(c.id, me)) return E("SB_CALL_MEMBER: Join the call first.");
    if (DB.call_quizzes.some(z => z.call_id === c.id && z.phase !== "done")) return E("SB_CALL_QUIZ: A quiz is already going in this call.");
    const qs = a.p_questions; if (!Array.isArray(qs) || !qs.length || qs.length > 20 || qs.some(q => !q.stem || !Array.isArray(q.options) || q.options.length < 2 || q.options.length > 6 || !(q.correct >= 0 && q.correct < q.options.length))) return E("SB_CALL_QUIZ: One of the questions can't be used.");
    const z = {id: crypto.randomUUID(), call_id: c.id, group_id: c.group_id, item_id: a.p_item, title: a.p_title || "", started_by: me, started_at: now(), questions: JSON.parse(JSON.stringify(qs)).map(q => Object.assign(q, {answer: q.answer || q.options[q.correct]})), at: 0, phase: "ask"};
    DB.call_quizzes.push(z); return {data: z.id};
  },
  call_quiz_answer(me, a){
    const z = DB.call_quizzes.find(x => x.id === a.p_quiz); if (!z || !inCallNow(z.call_id, me)) return E("SB_CALL_MEMBER: Join the call first.");
    if (z.phase !== "ask" || z.at !== a.p_q || DB.call_quiz_answers.some(x => x.quiz_id === z.id && x.q === z.at && x.user_id === me)) return {data: false};
    DB.call_quiz_answers.push({quiz_id: z.id, user_id: me, q: z.at, choice: a.p_choice, correct: a.p_choice === z.questions[z.at].correct});
    if (DB.call_people.filter(p => p.call_id === z.call_id && p.here && !p.removed).every(p => DB.call_quiz_answers.some(x => x.quiz_id === z.id && x.q === z.at && x.user_id === p.user_id))) z.phase = "reveal";
    return {data: true};
  },
  call_quiz_step(me, a){
    const z = DB.call_quizzes.find(x => x.id === a.p_quiz); if (!z || !inCallNow(z.call_id, me)) return E("SB_CALL_MEMBER: Join the call first.");
    if (z.phase === "done" || z.at !== a.p_at) return {data: false};
    if (a.p_step === "reveal" && z.phase === "ask") z.phase = "reveal";
    else if (a.p_step === "next" && z.phase === "reveal") { if (z.at + 1 >= z.questions.length) z.phase = "done"; else { z.at++; z.phase = "ask"; } }
    else if (a.p_step === "end") z.phase = "done";
    else return {data: false};
    return {data: true};
  },
  call_quiz_state(me, a){
    const c = callOf(a.p_call); if (!c || !member(c.group_id, me)) return E("SB_CALL_MEMBER: That call isn't in one of your groups.");
    const z = DB.call_quizzes.filter(x => x.call_id === c.id).sort((x, y) => (x.phase === "done") - (y.phase === "done") || (y.started_at > x.started_at ? 1 : -1))[0];
    if (!z) return {data: null};
    const ph = c.status !== "live" ? "done" : z.phase, shown = ph === "ask" ? z.at : z.at + 1, ans = DB.call_quiz_answers.filter(x => x.quiz_id === z.id), q = Object.assign({}, z.questions[z.at]);
    if (ph === "ask") { delete q.correct; delete q.answer; }
    const by = {}; ans.filter(x => x.q < shown).forEach(x => { const b = by[x.user_id] = by[x.user_id] || {user: x.user_id, name: (personOf(c.id, x.user_id) || {}).display_name || "", right: 0, answered: 0}; b.answered++; if (x.correct) b.right++; });
    return {data: {id: z.id, itemId: z.item_id, title: z.title, startedBy: z.started_by, at: z.at, phase: ph, total: z.questions.length, q,
      answered: ans.filter(x => x.q === z.at).map(x => x.user_id),
      picks: ph === "ask" ? [] : ans.filter(x => x.q === z.at).map(x => ({user: x.user_id, choice: x.choice, correct: x.correct})),
      scores: Object.values(by).sort((x, y) => y.right - x.right || x.name.localeCompare(y.name)),
      mine: ans.filter(x => x.user_id === me).sort((x, y) => x.q - y.q).map(x => ({q: x.q, choice: x.choice, correct: x.q < shown ? x.correct : null})),
      questions: ph === "done" ? z.questions : null}};
  },
  call_group_info(me, a){
    if (!member(a.p_group, me)) return E("SB_CALL_MEMBER: That call isn't in one of your groups.");
    const pro = !!DB.proGroup;
    return {data: {pro, max_people: 25, free_note_calls: 2, note_calls_used: pro ? 0 : 1, note_hours: 20, note_ms_used: 0, max_minutes: pro ? 480 : 240, history_days: pro ? 0 : 60, asks_per_day: pro ? 40 : 5, hidden_recaps: pro ? 0 : 3,
      paused: DB.paused ? DB.paused.level : "none", paused_until: DB.paused ? DB.paused.until : null}};
  },
  call_start(me, a){
    if (!member(a.p_group, me)) return E("SB_CALL_MEMBER: That call isn't in one of your groups.");
    const live = DB.group_calls.find(c => c.group_id === a.p_group && c.status === "live");
    if (live) return RPC.call_join(me, {p_call: live.id});
    if (DB.paused) return E(PAUSED_MSG);
    const c = {id: crypto.randomUUID(), group_id: a.p_group, started_by: me, starter_name: NAMES[me], started_at: now(), ended_at: null, status: "live", max_people: 25, notes_on: false, notes_by: null, notes_at: null};
    DB.group_calls.push(c); return RPC.call_join(me, {p_call: c.id});
  },
  call_join(me, a){
    const c = callOf(a.p_call); if (!c || !member(c.group_id, me)) return E("SB_CALL_MEMBER: That call isn't in one of your groups.");
    if (c.status !== "live") return E("SB_CALL_OVER: That call has ended.");
    let p = personOf(c.id, me);
    if (p && p.removed) return E("SB_CALL_REMOVED: You were removed from this call.");
    if (DB.paused && !(p && p.here)) return E(PAUSED_MSG);
    if (!p) { p = {call_id: c.id, group_id: c.group_id, user_id: me}; DB.call_people.push(p); }
    Object.assign(p, {display_name: NAMES[me], sfu_session: p.here ? p.sfu_session : null, here: true, muted: false, removed: false, joined_at: now(), seen_at: now(), left_at: null});
    return {data: row(c)};
  },
  call_ping(me, a){ DB.rx.push({me, rx: a.p_rx, kind: "ping"}); const c = callOf(a.p_call); if (!c || c.status !== "live") return {data: false}; const p = personOf(a.p_call, me); if (p && p.here && !p.removed) { p.seen_at = now(); p.muted = !!a.p_muted; } return {data: !!p}; },
  call_leave(me, a){
    DB.rx.push({me, rx: a.p_rx, kind: "leave"});
    const p = personOf(a.p_call, me); if (p) Object.assign(p, {here: false, left_at: now(), sfu_session: null});
    const c = callOf(a.p_call); if (c && c.status === "live" && !DB.call_people.some(x => x.call_id === c.id && x.here)) Object.assign(c, {status: "ended", ended_at: now()});
    return {data: true};
  },
  call_end(me, a){ const c = callOf(a.p_call); if (!c || !canHost(c, me)) return E("SB_CALL_HOST: Only whoever started the call or the group's owner can end it for everyone.");
    DB.call_people.filter(p => p.call_id === c.id && p.here).forEach(p => Object.assign(p, {here: false, left_at: now(), sfu_session: null})); Object.assign(c, {status: "ended", ended_at: now()}); return {data: true}; },
  call_remove(me, a){ const c = callOf(a.p_call); if (!c || !canHost(c, me)) return E("SB_CALL_HOST: Only whoever started the call or the group's owner can remove someone.");
    const p = personOf(c.id, a.p_user); if (p) Object.assign(p, {removed: true, here: false, left_at: now(), sfu_session: null}); return {data: !!p}; },
  call_set_notes(me, a){
    const c = callOf(a.p_call); const p = c && personOf(c.id, me);
    if (!c || !p || !p.here || p.removed) return E("SB_CALL_MEMBER: Join the call first.");
    if (a.p_on && !c.notes_on) Object.assign(c, {notes_on: true, notes_by: me, notes_at: c.notes_at || now()}); else if (!a.p_on) c.notes_on = false;
    return {data: row(c)};
  },
  call_consent(me, a){ const c = callOf(a.p_call); if (!c || !member(c.group_id, me)) return E("SB_CALL_MEMBER: Join the call first.");
    DB.call_consents = DB.call_consents.filter(x => !(x.call_id === c.id && x.user_id === me)); DB.call_consents.push({call_id: c.id, group_id: c.group_id, user_id: me, included: !!a.p_included, at: now()}); return {data: true}; },
  call_delete_my_lines(me, a){ const k = DB.call_segments.length; DB.call_segments = DB.call_segments.filter(s => !(s.call_id === a.p_call && s.user_id === me)); const d = k - DB.call_segments.length;
    if (d) DB.call_recaps.filter(r => r.call_id === a.p_call).forEach(r => { r.stale = true; }); return {data: d}; },
  call_blocked_here(){ return {data: 0}; },
  call_task_answer(me, a){
    const r = DB.call_recaps.find(x => x.call_id === a.p_call); if (!r) return E("SB_CALL_NO_RECAP: No notes for that call.");
    const it = (r.recap.actionItems || []).find(x => x.taskId === a.p_task && x.assignee === me); if (!it) return E("SB_CALL_NOT_YOURS: That task isn't yours to answer.");
    it.answer = a.p_accept ? "accepted" : "not_mine";
    if (!a.p_accept) { const t = DB.group_tasks.find(x => x.id === a.p_task); if (t && t.assignee_id === me) t.assignee_id = null; }
    return {data: true};
  },
  call_task_link(me, a){
    const r = DB.call_recaps.find(x => x.call_id === a.p_call), t = DB.group_tasks.find(x => x.id === a.p_task);
    if (!r || !t || t.group_id !== r.group_id || !member(r.group_id, me)) return E("SB_CALL_NO_RECAP: No notes for that call.");
    const it = (r.recap.actionItems || []).find(x => x.key === a.p_key); if (!it) return {data: false};
    delete it.dismissed; Object.assign(it, {taskId: t.id, assignee: t.assignee_id, answer: t.assignee_id ? "waiting" : "open"}); return {data: true};
  },
  call_task_dismiss(me, a){
    const r = DB.call_recaps.find(x => x.call_id === a.p_call); if (!r || !member(r.group_id, me)) return E("SB_CALL_MEMBER: You're not in that group.");
    const it = (r.recap.actionItems || []).find(x => x.key === a.p_key); if (!it || it.taskId) return {data: false};
    if (a.p_dismissed) it.dismissed = true; else delete it.dismissed; return {data: true};
  },
  create_task_list(me, a){ if (!member(a.p_group, me)) return E("You're not in that group"); const l = {id: crypto.randomUUID(), group_id: a.p_group, title: a.p_title, course_code: a.p_course || "", created_by: me, created_at: now(), archived: false}; DB.group_task_lists.push(l); return {data: l}; },
  add_group_task(me, a){ if (DB.refuse && DB.refuse.test(a.p_title)) return E("You can only assign a task to someone in the group."); const l = DB.group_task_lists.find(x => x.id === a.p_list); if (!l || !member(l.group_id, me)) return E("That list isn't in one of your groups");
    if (a.p_assignee && !member(l.group_id, a.p_assignee)) return E("You can only assign a task to someone in the group.");
    const t = {id: crypto.randomUUID(), list_id: l.id, group_id: l.group_id, title: a.p_title, notes: a.p_notes || "", status: "todo", assignee_id: a.p_assignee || null, due_at: a.p_due || null, priority: null, created_by: me, created_at: now(), deleted: false};
    DB.group_tasks.push(t); return {data: t}; },
  update_group_task(me, a){ const t = DB.group_tasks.find(x => x.id === a.p_task); if (!t) return E("That task isn't in one of your groups"); Object.assign(t, a.p_patch); return {data: t}; },
  my_username(me){ return {data: NAMES[me].toLowerCase()}; }, my_age(){ return {data: 20}; }
};
const rpc = (me, fn, a) => { if (!/^(group_stats|my_|sbg_)/.test(fn)) DB.rpcLog = (DB.rpcLog || []).concat([[me, fn]]); return RPC[fn] ? RPC[fn](me, a || {}) : {data: null}; };

// The Worker's own database calls (service role)
const SERVICE = {
  // the Worker's hourly limits (supabase-lean.sql): counted per key and hour. The Worker refuses what it can't count (5c3309e)
  studyboard_rate_hit: a => { const b = Math.floor(Date.now() / 1000 / Math.max(a.p_window, 1)), k = a.p_key + "|" + b; DB.rates = DB.rates || {}; DB.rates[k] = (DB.rates[k] || 0) + 1; return DB.rates[k] <= a.p_max; },
  call_ask_input: a => { if (!member(a.p_group, a.p_user)) return null; const g = DB.study_groups.find(x => x.id === a.p_group);
    return {group: {id: g.id, name: g.name, course: g.course, kind: g.kind},
      calls: DB.group_calls.filter(c => c.group_id === g.id && (DB.call_recaps.some(r => r.call_id === c.id) || DB.call_segments.some(s => s.call_id === c.id))).sort((x, y) => (y.started_at > x.started_at ? 1 : -1))
        .map(c => ({id: c.id, startedAt: c.started_at, endedAt: c.ended_at, recap: (DB.call_recaps.find(r => r.call_id === c.id) || {}).recap || null,
          lines: DB.call_segments.filter(s => s.call_id === c.id).sort((x, y) => x.start_ms - y.start_ms).map(s => ({name: s.speaker_name, start: s.start_ms, text: s.text}))}))}; },
  call_auth: a => { const c = callOf(a.p_call); if (!c || !member(c.group_id, a.p_user)) return [];
    const p = personOf(c.id, a.p_user) || {}, k = DB.call_consents.find(x => x.call_id === c.id && x.user_id === a.p_user);
    return [{group_id: c.group_id, live: c.status === "live", here: !!p.here, removed: !!p.removed, notes_on: c.notes_on, included: !!(k && k.included), session: p.sfu_session || null, pro: true, shut_out: false}]; },
  call_attach_session: a => { const p = personOf(a.p_call, a.p_user); if (!p || !p.here || p.removed) return false; p.sfu_session = a.p_session; return true; },
  call_session_owner: a => { const p = DB.call_people.find(x => x.call_id === a.p_call && x.sfu_session === a.p_session && x.here && !x.removed); return p ? p.user_id : null; },
  call_sessions: a => DB.call_people.filter(x => x.call_id === a.p_call && x.user_id !== a.p_except && x.here && !x.removed && x.sfu_session).map(x => ({user_id: x.user_id, session: x.sfu_session})),
  call_add_segment: a => { const c = callOf(a.p_call), p = personOf(a.p_call, a.p_user), k = DB.call_consents.find(x => x.call_id === a.p_call && x.user_id === a.p_user);
    if (!c || !c.notes_on || !p || !p.here || !k || !k.included) return null;
    DB.call_segments.push({id: DB.call_segments.length + 1, call_id: c.id, group_id: c.group_id, user_id: a.p_user, speaker_name: NAMES[a.p_user], start_ms: a.p_start, end_ms: a.p_end, text: a.p_text}); return DB.call_segments.length; },
  call_recap_input: a => { const c = callOf(a.p_call); if (!c) return null; const g = DB.study_groups.find(x => x.id === c.group_id);
    return {call: {id: c.id, startedAt: c.started_at}, group: {id: g.id, name: g.name, course: g.course, kind: g.kind},
      members: DB.group_members.filter(m => m.group_id === g.id).map(m => ({id: m.user_id, name: m.display_name})),
      people: DB.call_people.filter(p => p.call_id === c.id).map(p => ({id: p.user_id, name: p.display_name, included: DB.call_consents.some(k => k.call_id === c.id && k.user_id === p.user_id && k.included)})),
      segments: DB.call_segments.filter(s => s.call_id === c.id).sort((x, y) => x.start_ms - y.start_ms).map(s => ({user: s.user_id, name: s.speaker_name, start: s.start_ms, end: s.end_ms, text: s.text})),
      tasks: DB.group_tasks.filter(t => t.group_id === g.id && !t.deleted && t.status !== "done").map(t => ({id: t.id, title: t.title, assignee: t.assignee_id, due: t.due_at, status: t.status})),
      recap: (DB.call_recaps.find(r => r.call_id === c.id) || {}).recap || null}; },
  call_recap_save: a => { const c = callOf(a.p_call);
    // what people did with the last list (added, set aside) carries over, by key, as in supabase-calls.sql
    const old = ((DB.call_recaps.find(r => r.call_id === c.id) || {}).recap || {}).actionItems || [], items = a.p_recap.actionItems || [];
    items.forEach(it => { const o = old.find(x => x.key === it.key); if (o && o.taskId) Object.assign(it, {taskId: o.taskId, answer: o.answer, assignee: o.assignee, title: o.title, due: o.due}); else if (o && o.dismissed) it.dismissed = true; });
    old.filter(o => (o.taskId || o.dismissed) && !items.some(x => x.key === o.key)).forEach(o => items.push(o));
    DB.call_recaps = DB.call_recaps.filter(r => r.call_id !== c.id);
    DB.call_recaps.push({call_id: c.id, group_id: c.group_id, started_at: c.started_at, ended_at: c.ended_at, people: DB.call_people.filter(p => p.call_id === c.id && !p.removed).map(p => ({id: p.user_id, name: p.display_name})), recap: a.p_recap, made_by: a.p_by, stale: false, created_at: now(), updated_at: now()});
    return true; }
};

/* ---------- What people say (the stand-in for Whisper), and the recap (the stand-in for Claude) ---------- */
const LINES = {
  "aaaaaaaa-0000-4000-8000-00000000c001": ["Okay, the poster is due Friday, so let's split it up.", "I'll write the methods section by Wednesday."],
  "bbbbbbbb-0000-4000-8000-00000000c002": ["I can make the graphs for the results tonight.", "Should we print it in color or black and white?"],
  "cccccccc-0000-4000-8000-00000000c003": ["Sorry I'm late. I'll proofread everything on Thursday."]
};
const said = {"aaaaaaaa-0000-4000-8000-00000000c001": 0, "bbbbbbbb-0000-4000-8000-00000000c002": 0, "cccccccc-0000-4000-8000-00000000c003": 0};
const iso = d => d.toISOString().slice(0, 10);
const next = wd => { const d = new Date(); d.setUTCHours(12, 0, 0, 0); do d.setUTCDate(d.getUTCDate() + 1); while (d.getUTCDay() !== wd); return iso(d); };
// A project call: Maya is asked by name and agrees; the printer is agreed on but nobody takes it; snacks aren't project work
const PLINES = {
  "aaaaaaaa-0000-4000-8000-00000000c001": ["Maya, can you build the results graphs by Friday?", "Someone still has to book the printer for Thursday."],
  "bbbbbbbb-0000-4000-8000-00000000c002": ["Sure, I'll build the results graphs.", "And I'll bring snacks to the next meeting."]
};
const PRECAP = () => JSON.stringify({summary: "The group planned the enzyme poster's results and printing.", decisions: [], openQuestions: [], topics: [], studyNotes: "",
  actionItems: [
    {title: "Build the results graphs", assignee: "bbbbbbbb-0000-4000-8000-00000000c002", due: next(5), evidence: "Sure, I'll build the results graphs.", atMs: 0, matchesTask: null, confidence: 0.9},
    {title: "Book the printer for Thursday", assignee: null, due: next(4), evidence: "Someone still has to book the printer for Thursday.", atMs: 0, matchesTask: null, confidence: 0.8},
    {title: "Bring snacks", assignee: "bbbbbbbb-0000-4000-8000-00000000c002", due: null, evidence: "I'll bring snacks to the next meeting.", atMs: 0, matchesTask: null, confidence: 0.7}
  ].filter(it => DB.call_segments.some(s => s.text.toLowerCase().includes(it.evidence.toLowerCase().slice(0, 20))))});
const RECAP = () => JSON.stringify({
  summary: "The group split up the BIO 101 poster, which is due Friday. Connor is writing the methods, Maya is making the results graphs tonight, and Jo will proofread on Thursday.",
  decisions: ["The poster is split into methods, results graphs and proofreading.", "Everything is ready by Thursday so Friday is free for printing."],
  openQuestions: ["Print the poster in color or black and white?"],
  actionItems: [
    {title: "Write the methods section", assignee: "aaaaaaaa-0000-4000-8000-00000000c001", due: next(3), evidence: "I'll write the methods section by Wednesday.", atMs: 0, matchesTask: null, confidence: 0.95},
    {title: "Make the graphs for the results", assignee: "bbbbbbbb-0000-4000-8000-00000000c002", due: iso(new Date()), evidence: "I can make the graphs for the results tonight.", atMs: 0, matchesTask: null, confidence: 0.9},
    {title: "Proofread the poster", assignee: "cccccccc-0000-4000-8000-00000000c003", due: next(4), evidence: "I'll proofread everything on Thursday.", atMs: 0, matchesTask: null, confidence: 0.85},
    {title: "Book the printer", assignee: null, due: null, evidence: "nobody said this", atMs: 0, matchesTask: null, confidence: 0.9}
  ],
  studyNotes: "", topics: ["Poster methods", "Results graphs"]
});

/* ---------- The SFU stand-in: one page relaying each published mic to everyone who pulls it ---------- */
function sfuInit(){
  const S = {}, T = {}; let k = 0;
  const gather = pc => new Promise(r => { if (pc.iceGatheringState === "complete") return r(); const h = () => { if (pc.iceGatheringState === "complete") { pc.removeEventListener("icegatheringstatechange", h); r(); } }; pc.addEventListener("icegatheringstatechange", h); setTimeout(r, 3000); });
  window.SFU = {log: [], async handle(method, p, body){
    window.SFU.log.push(method + " " + p.replace(/sessions\/(?!new$)[^/]+/, "sessions/:id"));
    if (p === "sessions/new") { const id = "sfusess" + (++k) + Math.random().toString(36).slice(2, 8); S[id] = new RTCPeerConnection(); return {status: 201, body: {sessionId: id}}; }
    const parts = p.split("/"), pc = S[parts[1]], op = parts.slice(2).join("/");
    if (!pc) return {status: 404, body: {errorCode: "session_not_found"}};
    if (op === "tracks/new" && body.sessionDescription) {   // publish
      await pc.setRemoteDescription(body.sessionDescription);
      // (Chrome decodes a remote track only while something plays it: here, silently, so it can be relayed)
      body.tracks.forEach(t => { const tr = pc.getTransceivers().find(x => x.mid === t.mid); if (!tr) return; T[parts[1] + "/" + t.trackName] = tr.receiver.track;
        const a = new Audio(); a.srcObject = new MediaStream([tr.receiver.track]); a.volume = 0; a.play().catch(() => {}); });
      await pc.setLocalDescription(await pc.createAnswer()); await gather(pc);
      return {status: 200, body: {requiresImmediateRenegotiation: false, sessionDescription: {type: "answer", sdp: pc.localDescription.sdp}, tracks: body.tracks.map(t => ({mid: t.mid, trackName: t.trackName}))}};
    }
    if (op === "tracks/new") {   // pull
      const out = [], added = [];
      for (const t of body.tracks) { const src = T[t.sessionId + "/" + t.trackName]; if (!src) { out.push({sessionId: t.sessionId, trackName: t.trackName, errorCode: "not_found"}); continue; } added.push([pc.addTransceiver(src, {direction: "sendonly"}), t]); }
      if (!added.length) return {status: 200, body: {requiresImmediateRenegotiation: false, tracks: out}};
      await pc.setLocalDescription(await pc.createOffer()); await gather(pc);
      added.forEach(([tr, t]) => out.push({mid: tr.mid, sessionId: t.sessionId, trackName: t.trackName}));
      return {status: 200, body: {requiresImmediateRenegotiation: true, sessionDescription: {type: "offer", sdp: pc.localDescription.sdp}, tracks: out}};
    }
    if (op === "renegotiate") { await pc.setRemoteDescription(body.sessionDescription); return {status: 200, body: {}}; }
    if (op === "tracks/close") { for (const t of body.tracks) { const tr = pc.getTransceivers().find(x => x.mid === t.mid); if (tr) try { await tr.sender.replaceTrack(null); } catch (e) {} } return {status: 200, body: {requiresImmediateRenegotiation: false}}; }
    return {status: 404, body: {errorCode: "bad_path"}};
  }};
}

/* ---------- In each app page: a Supabase client that asks the server above, and (for Jo) the phone's call plugin ---------- */
function fake(o){
  const me = o.me;
  window.__chans = [];
  const mk = t => {
    const st = {t, f: [], op: "select", rows: null, one: false, lim: 0, order: null};
    const run = async () => { const r = await window.__sbq(st); return r.error ? {data: null, error: r.error} : {data: r.data, error: null}; };
    const api = {select() { return api; }, eq(c, v) { st.f.push(["eq", c, v]); return api; }, neq(c, v) { st.f.push(["neq", c, v]); return api; }, in(c, v) { st.f.push(["in", c, v]); return api; },
      gt() { return api; }, gte() { return api; }, lte() { return api; }, or() { return api; }, is() { return api; }, not() { return api; }, ilike() { return api; }, range() { return api; },
      order(c, x) { st.order = [c, !(x && x.ascending === false)]; return api; }, limit(k) { st.lim = k; return api; }, maybeSingle() { st.one = true; return api; }, single() { st.one = true; return api; },
      insert(r) { st.op = "insert"; st.rows = r; return api; }, upsert(r) { st.op = "upsert"; st.rows = r; return api; }, update() { st.op = "update"; return api; }, delete() { st.op = "delete"; return api; },
      then(res, rej) { return run().then(res, rej); }};
    return api;
  };
  const client = {from: mk, rpc: (fn, a) => window.__sbrpc(fn, a || {}), removeChannel(c) { c.closed = true; },
    channel: name => { const c = {name, subs: [], on(type, f, cb) { c.subs.push({type, f, cb}); return c; }, subscribe(cb) { c.cb = cb; if (cb) setTimeout(() => cb("SUBSCRIBED"), 0); return c; },
      send(m) { if (!c.closed) window.__chsend(name, m); return Promise.resolve("ok"); }, track() { return Promise.resolve(); }, presenceState() { return {}; }}; window.__chans.push(c); return c; }};
  window.__deliver = (name, m) => window.__chans.filter(c => !c.closed && c.name === name).forEach(c => c.subs.forEach(s => { if (s.type === "broadcast" && s.f && s.f.event === m.event) s.cb({payload: m.payload}); }));
  window.__sbGroupsStub = {user: {id: me, email: me + "@x.com"}, client};
  window.__sbShareStub = async fn => fn === "my_age" ? 20 : null;
  window.__SB_TEST = true; window.__sbCallCut = 3000;
  try {
    localStorage.setItem("sb:grpName:" + me, o.name); localStorage.setItem("studioso:sb", JSON.stringify("local")); localStorage.setItem("studyboard:tour", "done");
    localStorage.setItem("coursework:v2", JSON.stringify({v: 2, updated: 1, settings: {}, tasks: [], decks: [], files: [], events: [], notes: [], courses: [{id: "c1", name: "Biology", code: "BIO 101", color: "#2E9A5A"}]}));
    localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studioso:welcomed", "1");
  } catch (e) {}
  if (!o.phone) return;
  // The phone's call plugin, as native-bridge.js gives it to the page: every method resolves, false or null when it didn't work
  let pc = null, stream = null, tx = null, fn = null, notesT = 0, ctx = null, an = null;
  const audios = {};
  window.__native = {statuses: [], calls: [], fire: e => fn && fn(e)};
  const log = (m, a) => { window.__native.calls.push(m); return a; };
  window.StudyboardNative = {call: {
    available: async () => true,
    open: async o2 => { log("open"); try { stream = await navigator.mediaDevices.getUserMedia({audio: true}); } catch (e) { return false; }
      pc = new RTCPeerConnection({iceServers: (o2.iceServers || []).filter(s => [].concat(s.urls).every(u => /^(stun|turn|turns):/.test(u)))});
      pc.ontrack = e => { const a = document.createElement("audio"); a.autoplay = true; a.srcObject = new MediaStream([e.track]); a.dataset.native = e.transceiver.mid; document.body.appendChild(a); audios[e.transceiver.mid] = a; };
      ctx = new AudioContext(); an = ctx.createAnalyser(); ctx.createMediaStreamSource(stream).connect(an); fn && fn({type: "state", state: "connected"}); return true; },
    addMic: async () => { tx = pc.addTransceiver(stream.getAudioTracks()[0], {direction: "sendonly"}); return log("addMic", true); },
    createOffer: async () => { const d = await pc.createOffer(); return {type: d.type, sdp: d.sdp}; },
    createAnswer: async () => { const d = await pc.createAnswer(); return {type: d.type, sdp: d.sdp}; },
    setLocal: async d => { await pc.setLocalDescription(d); return true; },
    setRemote: async d => { try { await pc.setRemoteDescription(d); return true; } catch (e) { return false; } },
    micMid: async () => tx ? tx.mid : null,
    mute: async on => { log(on ? "mute" : "unmute"); stream.getAudioTracks()[0].enabled = !on; return true; },
    volume: async o2 => { const a = audios[o2.mid]; if (a) a.volume = o2.v; return true; },
    levels: async () => { const b = new Float32Array(512); an.getFloatTimeDomainData(b); let s = 0; b.forEach(x => { s += x * x; }); const mids = {};
      (await pc.getStats()).forEach(r => { if (r.type === "inbound-rtp" && r.kind === "audio" && r.mid != null) mids[r.mid] = r.audioLevel || 0; });
      return {me: stream.getAudioTracks()[0].enabled ? Math.min(1, Math.sqrt(s / 512) * 4) : 0, mids}; },
    // notes: the plugin hands the page its own voice in parts (m4a on the phones)
    notes: async on => { log(on ? "notes on" : "notes off"); clearInterval(notesT);
      if (on) notesT = setInterval(() => { if (!stream.getAudioTracks()[0].enabled) return; const b = new Uint8Array(3000); crypto.getRandomValues(b); let s = ""; b.forEach(x => { s += String.fromCharCode(x); });
        fn && fn({type: "chunk", b64: btoa(s), mime: "audio/mp4", at: Date.now() - 3000, ms: 3000}); }, 3000);
      return true; },
    status: async s => { window.__native.statuses.push(s); return true; },
    close: async () => { log("close"); clearInterval(notesT); try { pc.close(); stream.getTracks().forEach(t => t.stop()); ctx.close(); } catch (e) {} Object.values(audios).forEach(a => a.remove()); return true; },
    onEvent: f => { fn = f; }
  }};
}

(async () => {
  await new Promise(r => server.listen(0, r)); const base = "http://localhost:" + server.address().port + "/";
  const C = await import(pathToFileURL(path.join(root, "cloudflare", "ai-pro", "src", "calls.js")).href);
  // everyone's mic plays a voice-like sound (a hum that rises and falls in syllables, with short pauses), not Chrome's short beeps
  const wav = path.join(require("os").tmpdir(), "sb-call-voice.wav");
  { const rate = 16000, secs = 6, N = rate * secs, b = Buffer.alloc(44 + N * 2);
    b.write("RIFF", 0); b.writeUInt32LE(36 + N * 2, 4); b.write("WAVEfmt ", 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(rate, 24); b.writeUInt32LE(rate * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write("data", 36); b.writeUInt32LE(N * 2, 40);
    for (let i = 0; i < N; i++) { const t = i / rate, syl = Math.max(0, Math.sin(2 * Math.PI * 3 * t)), pause = (t % 2) > 1.6 ? 0 : 1, f = 160 + 40 * Math.sin(2 * Math.PI * 0.5 * t);
      b.writeInt16LE(Math.round(12000 * syl * pause * (0.7 * Math.sin(2 * Math.PI * f * t) + 0.3 * Math.sin(2 * Math.PI * 2 * f * t))), 44 + i * 2); }
    fs.writeFileSync(wav, b); }
  const browser = await chromium.launch({executablePath, args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream", "--use-file-for-fake-audio-capture=" + wav, "--autoplay-policy=no-user-gesture-required"]});
  // (with the mic allowed, Chrome gives this page's real addresses rather than mDNS names, as a server's are)
  const sfuPage = await (await browser.newContext({permissions: ["microphone"]})).newPage();
  await sfuPage.route(base + "sfu", r => r.fulfill({status: 200, contentType: "text/html", body: "<!doctype html><title>SFU</title>"}));
  await sfuPage.goto(base + "sfu"); await sfuPage.evaluate(sfuInit);
  await sfuPage.evaluate(() => navigator.mediaDevices.getUserMedia({audio: true}).then(s => { window.__keep = s; }));
  // the group whiteboard's picture, as the app saves it: a sketch of a cell
  DB.group_boards[0].preview = await sfuPage.evaluate(() => { const c = document.createElement("canvas"); c.width = 480; c.height = 300; const x = c.getContext("2d");
    x.fillStyle = "#fff"; x.fillRect(0, 0, 480, 300); x.lineWidth = 4; x.strokeStyle = "#2F6FE4"; x.beginPath(); x.ellipse(240, 150, 190, 115, 0, 0, Math.PI * 2); x.stroke();
    x.fillStyle = "#E8EEFF"; x.strokeStyle = "#7C5CFF"; x.beginPath(); x.arc(250, 150, 42, 0, Math.PI * 2); x.fill(); x.stroke();
    x.strokeStyle = "#E4572E"; x.beginPath(); x.ellipse(140, 110, 34, 16, 0.4, 0, Math.PI * 2); x.stroke(); x.beginPath(); x.ellipse(340, 200, 34, 16, -0.3, 0, Math.PI * 2); x.stroke();
    x.fillStyle = "#1C2433"; x.font = "bold 18px sans-serif"; x.fillText("Nucleus", 214, 214); x.fillText("Mitochondria", 60, 160); return c.toDataURL("image/png"); });
  const pages = {};
  const ENV = {CALLS_APP_ID: "app1", CALLS_APP_SECRET: "sek", SUPABASE_URL: "https://db.test", SUPABASE_SERVICE_KEY: "svc"};
  // the Worker's outside world: the database (service role) and Cloudflare's SFU
  const wfetch = async (url, init) => {
    const u = String(url), body = init && init.body ? JSON.parse(init.body) : undefined, res = (status, j) => ({ok: status < 300, status, json: async () => j});
    if (u.startsWith("https://db.test/rest/v1/rpc/")) { assert.strictEqual(init.headers.Authorization, "Bearer svc"); const f = SERVICE[u.split("/").pop()]; return f ? res(200, f(body)) : res(404, {}); }
    const pre = "https://rtc.live.cloudflare.com/v1/apps/app1/";
    if (u.startsWith(pre)) { assert.strictEqual(init.headers.Authorization, "Bearer sek"); const r = await sfuPage.evaluate(([m, p, b]) => window.SFU.handle(m, p, b), [init.method, u.slice(pre.length), body]); return res(r.status, r.body); }
    throw new Error("unexpected fetch " + u);
  };
  const workerCalls = []; let OFF = false, PROJECT = false, skew = 0;
  async function worker(route){
    const rq = route.request(), cors = {"access-control-allow-origin": "*", "access-control-allow-headers": "authorization, content-type", "access-control-allow-methods": "GET, POST, OPTIONS"};
    if (rq.method() === "OPTIONS") return route.fulfill({status: 204, headers: cors});
    const hdr = rq.headers(), tok = (hdr.authorization || "").replace(/^Bearer /, ""), who = tok.replace(/^tok-/, "");
    const body = rq.postDataBuffer();
    const req = new Request(rq.url(), {method: rq.method(), headers: {Authorization: hdr.authorization || "", "Content-Type": hdr["content-type"] || "application/json"}, body: rq.method() === "POST" && body ? body : undefined});
    workerCalls.push([who, new URL(rq.url()).pathname + (new URL(rq.url()).searchParams.get("op") ? "?op=" + new URL(rq.url()).searchParams.get("op") : "")]);
    // (in the project call the Worker's clock runs fast, so it makes the live list again without waiting its 20 seconds)
    const deps = {now: () => Date.now() + (PROJECT ? 50000 * (++skew) : 0), user: async t => /^tok-[0-9a-f-]{36}$/.test(t) ? {id: t.slice(4)} : null, fetch: wfetch, record: () => {},
      whisper: async () => { const l = (PROJECT ? PLINES : LINES)[who] || [], t = l[said[who]++] || ""; return {text: t, transcription_info: {duration: 3}, segments: t ? [{start: 0, end: 3, text: t}] : []}; },
      claude: {create: async r => ({content: [{type: "text", text: /past voice calls/.test(r.system || "") ? JSON.stringify({found: true, answer: "Connor is writing the methods section, due Wednesday. Maya has the results graphs.",
        sources: [{call: "C1", quote: "I'll write the methods section by Wednesday."}, {call: "C1", quote: "words that were never said"}]}) : r.max_tokens <= 400 ? "The group is splitting up the poster due Friday: Connor has the methods, and Maya is making the results graphs tonight. They haven't picked color or black and white printing yet." : /a project group/.test(r.messages[0].content) ? PRECAP() : RECAP()}], usage: {input_tokens: 900, output_tokens: 300}})}};
    let r; try { r = await C.callRoute(req, OFF ? Object.assign({}, ENV, {CALLS_OFF: "1"}) : ENV, deps); } catch (e) { console.error("worker threw", e); return route.fulfill({status: 500, headers: cors, body: "{}"}); }
    if (!r) return route.fulfill({status: 404, headers: cors, body: "{}"});
    return route.fulfill({status: r.status, headers: Object.assign({"content-type": "application/json"}, cors), body: await r.text()});
  }
  // each message sent on a group's channel, and whether its sender was in a call then
  const told = []; let slowLeave = 0;
  async function relay(from, name, m){ told.push({from, event: m.event, here: DB.call_people.some(p => p.user_id === from && p.here)}); for (const [who, p] of Object.entries(pages)) if (who !== from) await p.evaluate(([nm, mm]) => window.__deliver && window.__deliver(nm, mm), [name, m]).catch(() => {}); }
  const boot = async (me, vp) => {
    const ctx = await browser.newContext({viewport: vp, deviceScaleFactor: SHOTS ? 2 : 1, serviceWorkers: "block", permissions: ["microphone"]});
    await ctx.routeWebSocket(/supabase\.co/, ws => ws.close());
    await ctx.route(/supabase\.co|googleapis\.com/, r => r.abort());
    await ctx.route(/^https:\/\/ai\.studyboardapp\.com\/v1\/call\//, worker);
    await ctx.exposeFunction("__sbq", req => serve(me, req));
    await ctx.exposeFunction("__sbrpc", async (fn, a) => { if (fn === "call_leave" && slowLeave) await new Promise(r => setTimeout(r, slowLeave)); return rpc(me, fn, a); });
    await ctx.exposeFunction("__chsend", (name, m) => { relay(me, name, m); });
    await ctx.addInitScript(fake, {me, name: NAMES[me], phone: me === "cccccccc-0000-4000-8000-00000000c003"});
    const page = await ctx.newPage(); page.errs = [];
    page.on("pageerror", e => { page.errs.push(e.message); if (process.env.CALL_DEBUG) console.log("PAGEERR", me, e.stack); });
    await page.goto(base); await page.waitForFunction(() => window.SBCALLS && window.SBGROUPS && SBGROUPS.share);
    await page.waitForTimeout(600); await page.evaluate(() => document.querySelectorAll("dialog[open]").forEach(d => d.close()));
    await act(page, "grp-page"); await page.waitForSelector('[data-act="grp-open"][data-id="f1f1f1f1-0000-4000-8000-0000000000f1"]'); await page.click('[data-act="grp-open"][data-id="f1f1f1f1-0000-4000-8000-0000000000f1"]');
    await toChat(page);
    await page.waitForSelector(OFF ? "#callSec" : "#callSec .vcall-card", {state: "attached"});
    pages[me] = page; return page;
  };
  // the call card is in the group's Chat tab
  const toChat = async page => { await page.waitForSelector('#grpDetail [data-act="grp-tab"][data-t="chat"]'); await page.click('#grpDetail [data-act="grp-tab"][data-t="chat"]'); };
  const act = (page, a, id) => page.evaluate(([a, id]) => { const b = document.createElement("button"); b.dataset.act = a; if (id) b.dataset.id = id; b.hidden = true; document.body.appendChild(b); b.click(); b.remove(); }, [a, id || ""]);
  const st = page => page.evaluate(() => window.SBCALLS.state());
  const until = async (page, fn, arg, ms) => page.waitForFunction(fn, arg, {timeout: ms || 15000, polling: 100});
  const untilNode = async (fn, ms) => { const t0 = Date.now(); while (!fn()) { if (Date.now() - t0 > (ms || 15000)) throw new Error("timed out waiting"); await new Promise(r => setTimeout(r, 100)); } };
  const shot = async (page, name, sel) => { if (!SHOTS) return; await page.waitForTimeout(250); if (sel) await page.locator(sel).first().screenshot({path: path.join(SHOTS, name + ".png")}); else await page.screenshot({path: path.join(SHOTS, name + ".png")}); console.log("  shot", name); };
  // someone else is heard: their audio level, carried through the SFU, shows them speaking
  const hears = (page, who) => until(page, w => window.SBCALLS.state().speaking.includes(w), who, 20000);
  if (SHOTS) fs.mkdirSync(SHOTS, {recursive: true});
  let A, B, J;
  try {
    A = await boot("aaaaaaaa-0000-4000-8000-00000000c001", {width: 1180, height: 900});
    B = await boot("bbbbbbbb-0000-4000-8000-00000000c002", {width: 1180, height: 900});
    ok(/Start a Call/.test(await A.locator("#callSec").innerText()), "a group with no call offers Start a Call");
    ok(await A.evaluate(() => { const s = document.getElementById("callSec"), p = document.getElementById("grpPane-chat"); return !!s && !!p && p.firstElementChild === s && !s.closest("[hidden]"); }), "the call card sits at the top of the group's Chat tab");
    await shot(A, "01-idle", "#callSec");
    ok((await chatGaps(A)).every(g => Math.abs(g - 16) <= 1), "the Chat tab's modules (the call card, its notes and the chat) are spaced evenly");

    /* Connor starts a call; Maya sees it and joins */
    await A.click('#callSec [data-act="call-start"]');
    await until(A, () => !!window.SBCALLS.state().cur && !!document.querySelector('#callSec .vcall-card.is-in'));
    ok((await chatGaps(A)).every(g => Math.abs(g - 16) <= 1), "and stay evenly spaced in a call");
    const callId = (await st(A)).cur.id;
    ok(DB.group_calls.length === 1 && DB.group_calls[0].status === "live" && DB.group_calls[0].started_by === "aaaaaaaa-0000-4000-8000-00000000c001", "starting makes one live call");
    ok(personOf(callId, "aaaaaaaa-0000-4000-8000-00000000c001").sfu_session && /^sfusess/.test(personOf(callId, "aaaaaaaa-0000-4000-8000-00000000c001").sfu_session), "the Worker made Connor's SFU session and saved it");
    ok(workerCalls.some(([w, p]) => w === "aaaaaaaa-0000-4000-8000-00000000c001" && p === "/v1/call/sfu?op=push"), "Connor's mic is published through the Worker");
    await until(B, () => !!document.querySelector('#callSec .vcall-card.is-live'));
    ok(/Call Going On/.test(await B.locator("#callSec").innerText()) && /Connor/.test(await B.locator("#callSec").innerHTML()), "Maya sees the live call (told by Connor's nudge on the group's channel) with who's in it");
    await shot(B, "02-call-going-on", "#callSec");
    await B.click('#callSec [data-act="call-join"]');
    await until(B, () => !!window.SBCALLS.state().cur);
    await until(A, () => window.SBCALLS.state().listening.includes("bbbbbbbb-0000-4000-8000-00000000c002"));
    await until(B, () => window.SBCALLS.state().listening.includes("aaaaaaaa-0000-4000-8000-00000000c001"));
    ok(true, "each pulls the other's mic from the SFU (pull, then renegotiate)");
    await hears(A, "bbbbbbbb-0000-4000-8000-00000000c002"); await hears(B, "aaaaaaaa-0000-4000-8000-00000000c001");
    ok(true, "real audio arrives both ways: Connor hears Maya and Maya hears Connor (their levels light up the speaking ring)");
    ok(await A.evaluate(() => window.__sbCallGate === true) && await B.evaluate(() => window.__sbCallGate === true), "both computers send through the quiet gate (nothing sent while it's quiet), and are still heard");
    await untilNode(() => ["aaaaaaaa-0000-4000-8000-00000000c001", "bbbbbbbb-0000-4000-8000-00000000c002"].every(u => DB.rx.some(r => r.me === u && r.kind === "ping" && r.rx > 2000)), 40000);
    const rxA = DB.rx.filter(r => r.me === "aaaaaaaa-0000-4000-8000-00000000c001" && r.rx > 0);
    ok(rxA.every(r => Number.isInteger(r.rx) && r.rx < 15 * 16000 * 3), `each computer's ping says how much call data it received since the last one (${rxA.map(r => r.rx).join(", ")} bytes), so the month's free call time is counted`);
    const audioEls = await A.evaluate(() => [...document.querySelectorAll("#vcallAudio audio")].map(a => a.srcObject && a.srcObject.getAudioTracks()[0].readyState));
    ok(audioEls.length === 1 && audioEls[0] === "live", "Connor's page plays one live audio track (Maya's)");
    await until(A, () => document.querySelectorAll("#callSec .vcall-people.big .vcall-person").length === 2);
    await until(A, () => !!document.querySelector('#callSec .vcall-person.is-talking'));
    await shot(A, "03-in-call", "#callSec");
    {
      const other = await A.evaluate(() => { const b = [...document.querySelectorAll('#grpDetail [data-act="grp-tab"]')].find(x => x.dataset.t !== "chat"); return b ? b.dataset.t : ""; });
      await A.click(`#grpDetail [data-act="grp-tab"][data-t="${other}"]`);
      await until(A, () => !!document.getElementById("callBar"));
      ok(await A.evaluate(() => !!document.getElementById("callSec").closest("[hidden]")), `on the group's ${other} tab there's no call card, only the call bar (the card is in Chat)`);
      await toChat(A);
      await until(A, () => !document.getElementById("callBar"));
      ok(true, "... and back in Chat the card is there and the bar goes");
    }

    /* Mute */
    await B.click('#callSec [data-act="call-mute"]');
    await until(B, () => window.SBCALLS.state().cur.muted);
    await until(A, () => !!document.querySelector('#callSec .vcall-person[data-uid="bbbbbbbb-0000-4000-8000-00000000c002"] .vcall-muted'));
    ok(true, "Maya mutes and Connor sees her muted");
    await A.waitForTimeout(800);
    let heard = false; for (let i = 0; i < 12; i++) { if ((await st(A)).speaking.includes("bbbbbbbb-0000-4000-8000-00000000c002")) heard = true; await A.waitForTimeout(150); }
    ok(!heard, "while muted, Connor hears nothing from Maya");
    await B.click('#callSec [data-act="call-mute"]');
    await hears(A, "bbbbbbbb-0000-4000-8000-00000000c002");
    ok(true, "unmuted, Maya is heard again");

    /* Feedback: a screech on Maya's mic (CALLS.howl, tested on real audio in calls-howl.e2e.js) mutes her at once, and says why */
    await B.evaluate(() => { window.__sbHowl = true; });
    await until(B, () => window.SBCALLS.state().cur.muted);
    await B.evaluate(() => { window.__sbHowl = false; });
    ok(/picked up a screech \(feedback\)/.test(await B.locator("#toast").innerText()), "a screech on Maya's mic mutes her straight away, and she's told why and what to do");
    await until(A, () => !!document.querySelector('#callSec .vcall-person[data-uid="bbbbbbbb-0000-4000-8000-00000000c002"] .vcall-muted'));
    ok(true, "... and Connor sees her muted");
    await B.click('#callSec [data-act="call-mute"]');
    await hears(A, "bbbbbbbb-0000-4000-8000-00000000c002");
    ok(true, "she turns her mic back on and is heard again");

    /* Call Notes: Connor asks, everyone answers for themselves */
    await A.click('#callSec [data-act="call-notes"]');
    await A.waitForSelector('dialog[open] [data-submit]');
    ok(/Everyone in the call is asked first/.test(await A.locator("dialog[open]").innerText()), "turning on notes says everyone is asked first");
    await A.click("dialog[open] [data-submit]");
    await A.waitForSelector('dialog[open] [data-act="call-consent-yes"]');
    await shot(A, "04-consent", "dialog[open] .sheet");
    ok(/Audio is never saved/.test(await A.locator("dialog[open]").innerText()), "the consent sheet says audio is never saved");
    await A.click('dialog[open] [data-act="call-consent-yes"]');
    await B.waitForSelector('dialog[open] [data-act="call-consent-yes"]', {timeout: 10000});
    ok(/Connor turned on notes/.test(await B.locator("dialog[open]").innerText()), "Maya is asked too, and told who turned notes on");
    await B.click('dialog[open] [data-act="call-consent-yes"]');
    await untilNode(() => DB.call_segments.some(s => s.user_id === "aaaaaaaa-0000-4000-8000-00000000c001") && DB.call_segments.some(s => s.user_id === "bbbbbbbb-0000-4000-8000-00000000c002"), 25000);
    ok(true, "each app sends only its own voice; the Worker transcribes it and saves the line with the speaker's name");
    ok(DB.call_segments.every(s => s.speaker_name === NAMES[s.user_id]) && DB.call_segments.every(s => s.start_ms >= 0), "every line is under the right name, with its time in the call");
    await until(A, () => /Maya/.test((document.getElementById("vcallCaps") || {}).textContent || ""), null, 15000);
    ok(/I can make the graphs|Should we print/.test(await A.locator("#vcallCaps").innerText()), "Connor sees Maya's words as captions");
    await until(A, () => document.querySelectorAll("#vcallCaps p").length >= 2, null, 15000).catch(() => {});
    await shot(A, "05-notes-captions", "#callSec");

    /* Focus Together: Maya starts studying together in this group, so her mic mutes, then opens on the break */
    await B.evaluate(() => { const o = window.SBROOMS; window.__roomsOrig = o; window.SBROOMS = Object.assign({}, o, {state: () => Object.assign(o.state(), {mine: {gid: "f1f1f1f1-0000-4000-8000-0000000000f1", rid: "r1", done: false, endsAt: Date.now() + 25 * 60000}, offset: 0})}); });
    await until(B, () => window.SBCALLS.state().cur.muted && window.SBCALLS.state().focusMuted);
    ok(/Muted for Study Together/.test(await B.locator("#callSec").innerText()), "in Study Together Maya is muted, with a banner that says why");
    await shot(B, "06-focus-together", "#callSec");
    await B.evaluate(() => { const o = window.__roomsOrig; window.SBROOMS = Object.assign({}, o, {state: () => Object.assign(o.state(), {mine: {gid: "f1f1f1f1-0000-4000-8000-0000000000f1", rid: "r1", done: true, endsAt: Date.now() - 1000, moment: {endAt: Date.now()}}, offset: 0})}); });
    await until(B, () => !window.SBCALLS.state().cur.muted);
    ok(/Break time/.test(await B.locator("#callSec").innerText()), "on the break her mic opens again");
    await B.evaluate(() => { window.SBROOMS = window.__roomsOrig; });

    /* The call follows Maya to other tabs */
    await B.click('nav.tabs button[data-tab="board"]');
    await B.waitForSelector("#callBar");
    ok(/Bio Squad/.test(await B.locator("#callBar").innerText()), "on another tab a bar shows the call, with mute and leave");
    await shot(B, "07-call-bar");
    await B.click('#callBar [data-act="call-open"]');
    await B.waitForSelector("#callSec .vcall-card.is-in");
    ok(!(await B.$("#callBar")), "the bar opens the group and steps aside there");

    /* Jo joins late, on a phone */
    J = await boot("cccccccc-0000-4000-8000-00000000c003", {width: 390, height: 844});
    await J.click('#callSec [data-act="call-join"]');
    await J.waitForSelector('dialog[open] [data-act="call-consent-yes"]');
    ok((await J.evaluate(() => window.__native.calls)).includes("open"), "on the phone the call runs in the native plugin");
    await J.click('dialog[open] [data-act="call-consent-yes"]');
    await until(J, () => window.SBCALLS.state().listening.length === 2, null, 20000);
    await hears(J, "aaaaaaaa-0000-4000-8000-00000000c001"); await hears(A, "cccccccc-0000-4000-8000-00000000c003");
    ok(true, "the phone's native peer hears Connor, and Connor hears Jo");
    const jo0 = DB.rx.length; await untilNode(() => DB.rx.slice(jo0).some(r => r.me === "cccccccc-0000-4000-8000-00000000c003" && r.kind === "ping"), 25000);
    ok(DB.rx.slice(jo0).filter(r => r.me === "cccccccc-0000-4000-8000-00000000c003").every(r => r.rx == null), "the phone's pings say nothing about data received (the server counts its time in the call instead)");
    await J.waitForSelector('#callSec [data-act="call-catchup"]');
    await J.click('#callSec [data-act="call-catchup"]');
    await J.waitForSelector("dialog[open] .sheet");
    ok(/What You Missed/.test(await J.locator("dialog[open]").innerText()) && /methods/.test(await J.locator("dialog[open]").innerText()), "Catch Me Up tells a late joiner what was said");
    await shot(J, "08-phone-catch-me-up");
    await J.click('dialog[open] [data-act="close"]');
    await shot(J, "09-phone-in-call");
    await untilNode(() => DB.call_segments.some(s => s.user_id === "cccccccc-0000-4000-8000-00000000c003"), 20000);
    ok(true, "the phone's own voice parts (from the plugin) are transcribed too");
    const lastStatus = (await J.evaluate(() => window.__native.statuses)).pop();
    ok(lastStatus && lastStatus.title === "Bio Squad" && lastStatus.count === 3 && /Notes on/.test(lastStatus.sub), "the Lock Screen card shows the group, 3 people and Notes on");
    await J.evaluate(() => window.__native.fire({type: "action", action: "mute"}));
    await until(J, () => window.SBCALLS.state().cur.muted);
    ok((await J.evaluate(() => window.__native.statuses)).pop().muted, "Mute on the Lock Screen mutes the call and the card says so");
    await J.evaluate(() => window.__native.fire({type: "action", action: "unmute"}));
    await J.click('nav.tabs button[data-tab="board"]');
    await J.waitForSelector("#callBar");
    ok(await J.evaluate(() => { const b = document.getElementById("callBar").getBoundingClientRect(), n = document.querySelector("nav.tabs").getBoundingClientRect(); return b.bottom <= n.top + 1; }), "on the phone the call bar sits above the tab bar, not over it");
    await shot(J, "10-phone-call-bar");
    await J.click('#callBar [data-act="call-open"]');
    await J.waitForSelector("#callSec .vcall-card.is-in");

    /* The recap: Connor makes the notes so far */
    await A.waitForSelector('#callSec [data-act="call-recap-now"]');
    await A.click('#callSec [data-act="call-recap-now"]');
    await A.waitForSelector("dialog[open] form.vcall-recap", {timeout: 15000});
    const recapTxt = await A.locator("dialog[open]").innerText();
    ok(/poster/.test(recapTxt) && /Decided/i.test(recapTxt) && /Still Open/i.test(recapTxt), "the recap has a summary, decisions and open questions");
    ok(await A.locator("dialog[open] .vcall-task").count() === 3, "three tasks: the one nobody said (no words behind it) was dropped by the Worker");
    ok(/I'll write the methods section by Wednesday/.test(recapTxt), "each task shows the words it came from");
    ok(await A.locator('dialog[open] select[name="a0"]').inputValue() === "aaaaaaaa-0000-4000-8000-00000000c001" && await A.locator('dialog[open] select[name="a1"]').inputValue() === "bbbbbbbb-0000-4000-8000-00000000c002", "each task is assigned to whoever said they'd do it");
    ok(await A.locator('dialog[open] input[name="d0"]').inputValue() === next(3), "\"by Wednesday\" became next Wednesday's date");
    ok(/Add 3 Tasks/.test(await A.locator("#vcallAdd").innerText()), "Add Tasks counts the ticked tasks");
    await shot(A, "11-recap", "dialog[open] .sheet");
    // one the server refuses doesn't stop the others, and says why; the added ones are ticked off, so it's all that's left to add
    DB.refuse = /graphs/i;
    await A.click("#vcallAdd");
    await until(A, () => document.querySelectorAll("dialog[open] .vcall-task.is-added").length === 2);
    ok(DB.group_tasks.length === 2 && /Added 2 tasks[\s\S]*One couldn't be added: You can only assign a task to someone in the group/.test(await A.locator("#toast").innerText()), "a task the server refuses doesn't stop the others: " + await A.locator("#toast").innerText());
    ok(/Add 1 Task/.test(await A.locator("#vcallAdd").innerText()), "... and only that one is left to add");
    DB.refuse = null;
    await A.click("#vcallAdd");
    await untilNode(() => DB.group_tasks.length === 3);
    const list = DB.group_task_lists.find(l => l.title === "From Calls");
    ok(list && DB.group_tasks.every(t => t.list_id === list.id), "the tasks go in the group's From Calls list");
    const methods = DB.group_tasks.find(t => /methods/.test(t.title));
    ok(methods.assignee_id === "aaaaaaaa-0000-4000-8000-00000000c001" && methods.due_at === next(3) && /From the call on .*: “I'll write the methods section by Wednesday\.”/.test(methods.notes), "a task keeps its assignee, due date, and the quote it came from in its notes");
    await until(A, () => document.querySelectorAll("dialog[open] .vcall-task.is-added").length === 3);
    ok(DB.call_recaps[0].recap.actionItems.filter(i => i.taskId && i.answer === "waiting").length === 3, "the recap remembers which task each became, waiting for its person");
    await shot(A, "12-tasks-added", "dialog[open] .sheet");
    await A.click('dialog[open] [data-act="call-post"]');
    await untilNode(() => DB.group_messages.length === 1);
    ok(/Notes from the call/.test(DB.group_messages[0].body) && /3 tasks added/.test(DB.group_messages[0].body) && DB.group_messages[0].body.length <= 2000, "Post to Group Chat posts the recap as one message");
    await A.click('dialog[open] [data-act="close"]');
    ok((await chatGaps(A)).every(g => Math.abs(g - 16) <= 1), "with the call's notes showing, the Chat tab's modules are still spaced evenly");
    await shot(A, "11b-chat-tab", "#grpPane-chat");

    /* Maya accepts hers; Jo says Not Mine */
    await until(B, () => !!document.querySelector('#callSec .vcall-wait [data-act="call-accept"]'), null, 20000);
    ok(/Make the graphs for the results/.test(await B.locator("#callSec .vcall-wait").innerText()), "Maya is asked about the task she took on, with her words");
    await shot(B, "13-accept", "#callSec .vcall-wait");
    await B.click('#callSec .vcall-wait [data-act="call-accept"]');
    await untilNode(() => DB.call_recaps[0].recap.actionItems.some(i => i.assignee === "bbbbbbbb-0000-4000-8000-00000000c002" && i.answer === "accepted"));
    ok(true, "Accept is saved");
    await until(J, () => !!document.querySelector('#callSec .vcall-wait [data-act="call-notmine"]'), null, 20000);
    await J.click('#callSec .vcall-wait [data-act="call-notmine"]');
    await untilNode(() => DB.group_tasks.find(t => /Proofread/.test(t.title)).assignee_id === null);
    ok(true, "Not Mine unassigns the task for the group");

    /* Quiz Together: Connor starts a quiz from the group's Cell Bio deck; everyone answers on their own screen */
    // Maya has her own copy of the deck (missed cards come due there); Connor doesn't (his misses get a new deck)
    await B.evaluate(() => window.__sbHaptic.apply([{kind: "deck", id: "dMaya", after: {id: "dMaya", name: "Cell Bio", courseId: "", created: Date.now(), quizzes: [], aiQuizzes: [], sharedFrom: {g: "f1f1f1f1-0000-4000-8000-0000000000f1", i: "it-cell", v: "2026-01-05T00:00:00Z"},
      cards: [["mc1", "cb1", "Powerhouse of the cell?", "Mitochondria"], ["mc2", "cb2", "Where are proteins made?", "Ribosome"], ["mc3", "cb3", "What holds the DNA?", "Nucleus"]].map(([id, sid, front, back]) => ({id, sid, front, back, box: 3, due: "2099-01-01", seen: 4, right: 4, wrong: 0}))}}]));
    await A.click('#callSec [data-act="call-quiz"]');
    await A.waitForSelector("dialog[open] #vcallQuizGo");
    ok(/Cell Bio/.test(await A.locator("dialog[open]").innerText()) && /3 questions/.test(await A.locator("dialog[open]").innerText()), "Quiz lists the decks shared with the group, with how many questions each can ask");
    await shot(A, "18-quiz-pick", "dialog[open] .sheet");
    // sharing another quiz from here opens the group's own Share a Quiz
    await A.click('dialog[open] [data-act="grp-share-quiz"]');
    // (Connor has no quizzes of his own here, so it tells him how to make one; with one, the group's Share a Quiz sheet opens)
    await until(A, () => (/Share a Quiz/.test((document.querySelector("dialog[open] .sheet") || {}).innerText || "") && !document.querySelector("dialog[open] #vcallQuizGo")) || /You have no quizzes yet/.test((document.querySelector("#toast") || {}).innerText || ""));
    ok(true, "Quiz Together has Share a Quiz, which goes to the group's Share a Quiz");
    await A.evaluate(() => document.querySelectorAll("dialog[open]").forEach(d => d.close()));
    await A.click('#callSec [data-act="call-quiz"]');
    await A.waitForSelector("dialog[open] #vcallQuizGo");
    await A.click("#vcallQuizGo");
    for (const p of [A, B, J]) await until(p, () => !!document.querySelector('#vcallQuiz[data-phase="ask"] .vcall-qopt'), null, 15000);
    ok(true, "the quiz shows up for everyone in the call, the phone too");
    const qz = () => DB.call_quizzes[DB.call_quizzes.length - 1], right = () => qz().questions[qz().at].correct, wrongOf = () => (right() + 1) % qz().questions[qz().at].options.length;
    ok(qz().questions.length === 3 && qz().questions.every(q => q.options.length === 3 && q.options[q.correct] === q.answer), "three questions, each card's answer among the deck's other answers");
    ok(!(await B.evaluate(() => JSON.stringify(window.SBCALLS.state()))).includes('"correct":' + right() + ',"answer"'), "while a question is asked, the app isn't told its answer");
    const pick = async (p, i) => { await p.click(`#vcallQuiz .vcall-qopt[data-id="${i}"]`); };
    await pick(A, right()); await pick(B, wrongOf());
    await until(J, () => /2 of 3 answered/.test(document.getElementById("vcallQuiz").innerText), null, 15000);
    ok(/waiting for you/.test(await J.locator("#vcallQuiz").innerText()), "Jo sees 2 of 3 have answered and that they're waiting for her");
    await shot(J, "19-phone-quiz");
    await pick(J, right());
    for (const p of [A, B, J]) await until(p, () => !!document.querySelector('#vcallQuiz[data-phase="reveal"]'), null, 15000);
    ok(true, "once everyone has answered, the answer shows");
    ok(/You got it/.test(await A.locator("#vcallQuiz").innerText()) && /Not this time/.test(await B.locator("#vcallQuiz").innerText()) && /2 of 3 got it right/.test(await B.locator("#vcallQuiz").innerText()), "each sees whether they got it, and how the group did");
    ok(await B.locator("#vcallQuiz .vcall-qopt.is-wrong").count() === 1 && await B.locator("#vcallQuiz .vcall-qopt.is-right .vcall-qwho .vcall-face").count() === 2, "the right answer is marked with who picked it, and Maya's wrong pick is marked");
    await shot(A, "20-quiz-reveal", "#callSec");
    await J.click('#vcallQuiz [data-act="call-quiz-step"][data-id="next"]');
    for (const p of [A, B]) await until(p, () => /Question 2 of 3/.test(document.getElementById("vcallQuiz").innerText) && !!document.querySelector('#vcallQuiz[data-phase="ask"]'), null, 15000);
    ok(true, "Next (from Jo's phone) moves everyone on");
    await pick(A, right());
    await A.click('#vcallQuiz [data-act="call-quiz-step"][data-id="reveal"]');
    await until(B, () => !!document.querySelector('#vcallQuiz[data-phase="reveal"]'), null, 15000);
    ok(/You didn't answer/.test(await B.locator("#vcallQuiz").innerText()), "Show Answer doesn't wait for everyone");
    await A.click('#vcallQuiz [data-act="call-quiz-step"][data-id="next"]');
    await until(B, () => /Question 3 of 3/.test(document.getElementById("vcallQuiz").innerText), null, 15000);
    await pick(A, wrongOf()); await pick(B, right()); await pick(J, right());
    await until(B, () => /See Results/.test(document.getElementById("vcallQuiz").innerText), null, 15000);
    await B.click('#vcallQuiz [data-act="call-quiz-step"][data-id="next"]');
    for (const p of [A, B, J]) await until(p, () => !!document.querySelector("#vcallQuiz.is-done .vcall-qboard"), null, 15000);
    const board = await A.locator("#vcallQuiz .vcall-qboard").innerText();
    ok(/You[\s\S]*2 of 3/.test(board) && /Jo[\s\S]*2 of 3/.test(board) && /Maya[\s\S]*1 of 3/.test(board) && board.indexOf("Maya") > board.indexOf("Jo"), "the results rank everyone by how many they got right");
    await shot(A, "21-quiz-results", "#callSec");
    // Maya missed two: both come due today in her own copy of the deck
    await B.click('#vcallQuiz [data-act="call-quiz-review"]');
    const today = await B.evaluate(() => window.__sbHaptic.today());
    await until(B, t => window.__sbApp.state.decks.dMaya.cards.filter(c => c.due === t).length === 2, today, 10000);
    const mc = await B.evaluate(() => window.__sbApp.state.decks.dMaya.cards);
    const missedB = qz().questions.filter((q, i) => i !== 2).map(q => q.id).sort();
    ok(JSON.stringify(mc.filter(c => c.due === today).map(c => c.sid).sort()) === JSON.stringify(missedB) && mc.filter(c => c.due === today).every(c => c.wrong === 1 && c.box === 0), "Maya's two misses come due today in her copy of the deck");
    ok(/2 cards are in your review/.test(await B.locator("#toast").innerText()), "... and she's told");
    await A.click('#vcallQuiz [data-act="call-quiz-review"]');
    await until(A, () => Object.values(window.__sbApp.state.decks).some(d => d.callMiss === "f1f1f1f1-0000-4000-8000-0000000000f1"), null, 10000);
    const md = await A.evaluate(() => Object.values(window.__sbApp.state.decks).find(d => d.callMiss === "f1f1f1f1-0000-4000-8000-0000000000f1"));
    ok(md.name === "Missed in Bio Squad Quizzes" && md.cards.length === 1 && md.cards[0].front === qz().questions[2].stem && md.cards[0].back === qz().questions[2].answer && md.cards[0].due === today, "Connor has no copy of the deck, so his miss becomes a card due today in a Missed in Bio Squad Quizzes deck");
    ok(!(await A.$("#vcallQuiz")), "reviewed, the results close");

    /* Show a Board: Connor puts the group's whiteboard up for everyone in the call, then its concept map */
    await A.click('#callSec [data-act="call-board"]');
    await A.waitForSelector("dialog[open] #vcallShowGo");
    const pickTxt = await A.locator("dialog[open]").innerText();
    ok(/Cell Diagram/.test(pickTxt) && /Krebs Cycle/.test(pickTxt) && !/Old Board/.test(pickTxt), "Board lists the group's whiteboards and concept maps (not deleted ones)");
    ok(await A.locator("dialog[open] .vcall-bitem .vcall-bpic img").count() === 1 && await A.locator("dialog[open] .vcall-bitem .vcall-bpic svg").count() === 1, "... each with its picture");
    await shot(A, "23-board-pick", "dialog[open] .sheet");
    await A.check('dialog[open] input[name="b"][value="board|b0a1d000-0000-4000-8000-0000000000b1"]', {force: true});
    await A.click("#vcallShowGo");
    await untilNode(() => DB.group_calls[0].shared && DB.group_calls[0].shared.id === "b0a1d000-0000-4000-8000-0000000000b1", 10000);
    ok(DB.group_calls[0].shared.by === "aaaaaaaa-0000-4000-8000-00000000c001" && DB.group_calls[0].shared.name === "Cell Diagram", "the call says Connor is showing Cell Diagram");
    const onBoard = () => { const id = window.SBWB.curId && window.SBWB.curId(), n = id && window.__sbApp.state.notes[id]; return !!(n && n.wb && n.wb.g && n.wb.g.bid === "b0a1d000-0000-4000-8000-0000000000b1"); };
    await until(A, onBoard, null, 15000);
    ok(true, "... and it opens for him, as his live copy of the group's board");
    for (const p of [B, J]) await until(p, () => /Connor is showing a whiteboard/.test((document.getElementById("vcallShow") || {}).innerText || "") && /Cell Diagram/.test(document.getElementById("vcallShow").innerText), null, 15000);
    ok(true, "Maya and Jo see what Connor is showing in the call card");
    ok(/Connor is showing “Cell Diagram”/.test(await B.locator("#toast").innerText()), "... and are told, with Open");
    await shot(B, "24-board-showing", "#callSec");
    await B.click('#vcallShow [data-act="call-show-open"]');
    await until(B, onBoard, null, 15000);
    ok(DB.group_board_people.some(r => r.board_id === "b0a1d000-0000-4000-8000-0000000000b1" && r.user_id === "bbbbbbbb-0000-4000-8000-00000000c002"), "Open adds Maya's copy of the group's board and opens it");
    ok(await B.locator("#callBar .vcall-bshow").count() === 1, "on the board, the call bar keeps the call and a button back to what's showing");
    await shot(B, "25-board-open-with-call-bar");
    // back to the group: Connor switches to the concept map, then stops
    await act(A, "call-open"); await A.waitForSelector("#callSec .vcall-card.is-in");
    await act(B, "call-open"); await B.waitForSelector("#callSec .vcall-card.is-in");
    await A.click('#callSec [data-act="call-board"]'); await A.waitForSelector("dialog[open] #vcallShowGo");
    await A.check('dialog[open] input[name="b"][value="map|c0a1d000-0000-4000-8000-0000000000c3"]', {force: true});
    await A.click("#vcallShowGo");
    await until(B, () => /Krebs Cycle/.test((document.getElementById("vcallShow") || {}).innerText || "") && /concept map/.test(document.getElementById("vcallShow").innerText), null, 15000);
    ok(true, "switching to the concept map shows it to everyone");
    await B.click('#vcallShow [data-act="call-show-open"]');
    await until(B, () => !!document.querySelector("dialog[open] .cm-sheet"), null, 15000);
    ok(/Krebs Cycle/.test(await B.locator("dialog[open] .cm-sheet").innerText()), "Open adds Maya's copy of the group's concept map and opens it");
    await shot(B, "26-map-open");
    for (const p of [A, B]) await p.evaluate(() => document.querySelectorAll("dialog[open]").forEach(d => d.close()));
    await J.click('#vcallShow [data-act="call-show-stop"]');
    for (const p of [A, B]) await until(p, () => !document.getElementById("vcallShow"), null, 15000);
    ok(DB.group_calls[0].shared === null, "anyone in the call (Jo, on her phone) can stop showing it");

    /* Connor (who started it) removes Jo */
    await A.waitForSelector('#callSec .vcall-person[data-uid="cccccccc-0000-4000-8000-00000000c003"] summary');
    await A.click('#callSec .vcall-person[data-uid="cccccccc-0000-4000-8000-00000000c003"] summary');
    await shot(A, "14-host-menu", "#callSec");
    await A.click('#callSec [data-act="call-remove"][data-id="cccccccc-0000-4000-8000-00000000c003"]');
    await A.click("dialog[open] [data-submit]");
    await until(J, () => !window.SBCALLS.state().cur, null, 20000);
    ok((await J.evaluate(() => window.__native.calls)).includes("close"), "removed, Jo's call closes on the phone");
    ok(personOf(callId, "cccccccc-0000-4000-8000-00000000c003").removed && !personOf(callId, "cccccccc-0000-4000-8000-00000000c003").sfu_session, "the server keeps Jo out of this call");
    await until(A, () => !window.SBCALLS.state().listening.includes("cccccccc-0000-4000-8000-00000000c003"), null, 20000);
    ok(true, "Connor stops listening to Jo's mic");

    /* Everyone leaves: the call ends */
    await B.click('#callSec [data-act="call-leave"]');
    await until(B, () => !window.SBCALLS.state().cur);
    await A.click('#callSec [data-act="call-leave"]');
    await until(A, () => !window.SBCALLS.state().cur);
    ok(DB.group_calls[0].status === "ended", "the last one out ends the call");
    await until(A, () => !!document.querySelector('#callSec [data-act="call-start"]') && !!document.querySelector('#callSec .vcall-pastc'), null, 15000);
    ok(/Notes From Calls/i.test(await A.locator("#callSec").innerText()), "the group page lists the call's notes afterwards");
    if (await A.$("dialog[open]")) await A.click('dialog[open] [data-act="close"]').catch(() => {});
    await shot(A, "15-after", "#callSec");

    /* Ask Your Calls: a question about the group's calls, answered from them, with the words it came from */
    await A.waitForSelector("#callSec .vcall-ask-in");
    await A.fill("#callSec .vcall-ask-in", "Who is writing the methods section?");
    await A.press("#callSec .vcall-ask-in", "Enter");
    await A.waitForSelector("dialog[open] .vcall-asks", {timeout: 15000});
    const askTxt = await A.locator("dialog[open]").innerText();
    ok(/Connor is writing the methods section/.test(askTxt), "Ask Your Calls answers from the group's calls");
    ok(await A.locator("dialog[open] .vcall-src").count() === 1 && /I'll write the methods section by Wednesday/.test(askTxt), "... with the quote it came from (a made-up quote is dropped)");
    ok(workerCalls.some(([w, p]) => w === "aaaaaaaa-0000-4000-8000-00000000c001" && p === "/v1/call/ask"), "... asked through the Worker");
    await shot(A, "22-ask-calls", "dialog[open] .sheet");
    await A.click("dialog[open] .vcall-src");
    await A.waitForSelector("dialog[open] form.vcall-recap");
    ok(true, "the quote opens that call's notes");
    await A.click('dialog[open] [data-act="close"]');
    const sfuLog = await sfuPage.evaluate(() => window.SFU.log);

    /* A project call: Tasks Heard while you talk, each added to the project's own list; who does it is chosen when nobody was named */
    PROJECT = true; Object.keys(said).forEach(k => { said[k] = 0; });
    const nTasks0 = DB.group_tasks.length;
    for (const p of [A, B]) {
      await p.evaluate(() => { window.__sbCallLiveMs = 2500; });
      await act(p, "grp-page"); await p.waitForSelector('[data-act="grp-open"][data-id="f2f2f2f2-0000-4000-8000-0000000000f2"]'); await p.click('[data-act="grp-open"][data-id="f2f2f2f2-0000-4000-8000-0000000000f2"]'); await toChat(p);
      await p.waitForSelector('#callSec [data-act="call-start"]');
    }
    await A.click('#callSec [data-act="call-start"]');
    await until(A, () => !!window.SBCALLS.state().cur && window.SBCALLS.state().cur.gid === "f2f2f2f2-0000-4000-8000-0000000000f2");
    const pCall = (await st(A)).cur.id;
    await until(B, () => !!document.querySelector('#callSec [data-act="call-join"]'));
    await B.click('#callSec [data-act="call-join"]');
    await until(B, () => !!window.SBCALLS.state().cur);
    await A.click('#callSec [data-act="call-notes"]'); await A.waitForSelector('dialog[open] [data-submit]'); await A.click("dialog[open] [data-submit]");
    await A.waitForSelector('dialog[open] [data-act="call-consent-yes"]'); await A.click('dialog[open] [data-act="call-consent-yes"]');
    await B.waitForSelector('dialog[open] [data-act="call-consent-yes"]', {timeout: 10000}); await B.click('dialog[open] [data-act="call-consent-yes"]');
    ok(/Tasks Heard/.test(await A.locator("#callSec").innerText()), "a project call with notes on shows Tasks Heard");
    await untilNode(() => DB.call_segments.filter(s => s.call_id === pCall).length >= 4, 40000);
    await until(A, () => document.querySelectorAll("#vcallHeard .vcall-heard-i").length === 3, null, 30000);
    ok(true, "while the call goes on, the tasks people take on show up in Tasks Heard (no need to end the call)");
    const recapsBy = who => workerCalls.filter(([w, p]) => w === who && p === "/v1/call/recap").length;
    ok(recapsBy("aaaaaaaa-0000-4000-8000-00000000c001") >= 1 && recapsBy("bbbbbbbb-0000-4000-8000-00000000c002") === 0, "only one person's app (whoever turned on notes) asks for the list; the others are nudged");
    await until(B, () => document.querySelectorAll("#vcallHeard .vcall-heard-i").length === 3, null, 15000);
    ok(true, "Maya sees the same Tasks Heard");
    await until(A, () => !!document.querySelector('#vcallHeard [data-act="call-heard-check"]'), null, 15000);
    await A.click('#vcallHeard [data-act="call-heard-check"]');
    await until(A, () => /No new tasks yet|Found \d+ new task/.test((document.querySelector("#toast") || {}).innerText || ""), null, 15000);
    ok(true, "Check Now always says what it found, even when nothing is new");
    ok(await A.locator("#vcallHeard .vcall-heard-i").count() === 3, "... and the tasks already heard stay in the list");
    const heardTxt = await A.locator("#vcallHeard").innerText();
    ok(/Book the printer/.test(heardTxt) && /Nobody was named/.test(heardTxt), "a task nobody took says so");
    const keyOf = t => DB.call_recaps.find(r => r.call_id === pCall).recap.actionItems.find(i => i.title === t).key;
    const [kGraphs, kPrinter, kSnacks] = ["Build the results graphs", "Book the printer for Thursday", "Bring snacks"].map(keyOf);
    ok(await A.locator(`#vcallHeard .vcall-heard-i[data-key="${kGraphs}"] select`).inputValue() === "bbbbbbbb-0000-4000-8000-00000000c002", "Maya was asked by name and said yes, so the graphs are hers");
    ok(await A.locator(`#vcallHeard .vcall-heard-i[data-key="${kPrinter}"] select`).inputValue() === "" && /Choose who/.test(await A.locator(`#vcallHeard .vcall-heard-i[data-key="${kPrinter}"] select`).innerText()), "the printer is left open: Choose who…");
    ok(await A.locator("#vcallHeard .vcall-list-pick").inputValue() === "pl1", "a project with two lists offers both, starting with its first");
    await shot(A, "16-project-tasks-heard", "#callSec");
    await A.click(`#vcallHeard .vcall-heard-i[data-key="${kGraphs}"] [data-act="call-heard-add"]`);
    await untilNode(() => DB.group_tasks.length === nTasks0 + 1);
    const gt = DB.group_tasks[DB.group_tasks.length - 1];
    ok(gt.list_id === "pl1" && gt.group_id === "f2f2f2f2-0000-4000-8000-0000000000f2" && gt.assignee_id === "bbbbbbbb-0000-4000-8000-00000000c002" && gt.due_at === next(5) && /Sure, I'll build the results graphs/.test(gt.notes), "Add to Project puts it in the project's list, for Maya, with its due date and her words");
    ok(!DB.group_task_lists.some(l => l.group_id === "f2f2f2f2-0000-4000-8000-0000000000f2" && l.title === "From Calls"), "... not in a From Calls list");
    await until(A, () => !!document.querySelector("#vcallHeard .vcall-heard-i.is-added"));
    // Maya chooses who books the printer (nobody was named): Connor, in the Presentation list
    await until(B, () => !!document.querySelector("#vcallHeard .vcall-heard-i.is-added"), null, 15000);
    await B.selectOption("#vcallHeard .vcall-list-pick", "pl2");
    await B.selectOption(`#vcallHeard .vcall-heard-i[data-key="${kPrinter}"] select`, "aaaaaaaa-0000-4000-8000-00000000c001");
    await B.click(`#vcallHeard .vcall-heard-i[data-key="${kPrinter}"] [data-act="call-heard-add"]`);
    await untilNode(() => DB.group_tasks.length === nTasks0 + 2);
    const pt = DB.group_tasks[DB.group_tasks.length - 1];
    ok(/printer/.test(pt.title) && pt.assignee_id === "aaaaaaaa-0000-4000-8000-00000000c001" && pt.list_id === "pl2", "Maya chose Connor for the printer, and the list she picked");
    await until(A, () => !!document.querySelector('#callSec .vcall-wait [data-act="call-accept"]'), null, 15000);
    ok(/Book the printer/.test(await A.locator("#callSec .vcall-wait").innerText()), "Connor is asked to accept the task Maya gave him");
    await A.click(`#vcallHeard .vcall-heard-i[data-key="${kSnacks}"] [data-act="call-heard-no"]`);
    await untilNode(() => DB.call_recaps.find(r => r.call_id === pCall).recap.actionItems.find(i => i.key === kSnacks).dismissed);
    await until(A, k => !document.querySelector(`#vcallHeard .vcall-heard-i[data-key="${k}"]`), kSnacks);
    ok(true, "Not a Task sets it aside");
    await shot(A, "17-project-tasks-added", "#callSec");
    // the list is made again: what was added stays added, what was set aside stays aside
    await A.click('#vcallHeard [data-act="call-heard-check"]');
    await untilNode(() => DB.call_recaps.find(r => r.call_id === pCall).made_by && workerCalls.filter(([w, p]) => p === "/v1/call/recap").length >= 2);
    await A.waitForTimeout(800);
    const its = DB.call_recaps.find(r => r.call_id === pCall).recap.actionItems;
    ok(its.length === 3 && its.filter(i => i.taskId).length === 2 && its.find(i => i.key === kSnacks).dismissed, "made again, the list keeps the added tasks and the one set aside");
    ok(DB.group_tasks.length === nTasks0 + 2, "... and nothing is added twice");
    /* Leaving from another page: what she's saying as she leaves still goes in the notes, and Connor is told straight away */
    const MB = "bbbbbbbb-0000-4000-8000-00000000c002", LAST = "One last thing, I can bring the tape.";
    await B.evaluate(() => { window.__sbCallCut = 60000; }); await B.waitForTimeout(5000);   // (the part being recorded ends when she leaves, not before)
    PLINES[MB][said[MB]] = LAST;
    await B.evaluate(() => { const S = window.__sbSync; S.ui.tab = "tasks"; S.render(); }); await B.waitForSelector("#callBar");
    const n0 = told.length;
    await act(B, "call-leave"); await until(B, () => !window.SBCALLS.state().cur);
    await untilNode(() => !personOf(pCall, MB).here, 8000);
    ok(DB.call_segments.some(s => s.user_id === MB && s.text === LAST), "what Maya was saying when she pressed Leave is in the notes");
    await untilNode(() => told.slice(n0).some(x => x.from === MB && x.event === "nudge" && !x.here), 5000);
    ok(true, "she left from another page, and everyone in the call is told");
    /* Joining while the browser asks for the microphone, with a nudge from Connor meanwhile */
    await act(B, "grp-page"); await B.waitForSelector('[data-act="grp-open"][data-id="f2f2f2f2-0000-4000-8000-0000000000f2"]'); await B.click('[data-act="grp-open"][data-id="f2f2f2f2-0000-4000-8000-0000000000f2"]'); await toChat(B);
    await B.waitForSelector('#callSec [data-act="call-join"]');
    await B.evaluate(() => { const d = navigator.mediaDevices, g = d.getUserMedia.bind(d); window.__asked = 0; d.getUserMedia = async c => { window.__asked++; await new Promise(r => setTimeout(r, 3000)); d.getUserMedia = g; return g(c); }; });
    await B.click('#callSec [data-act="call-join"]'); await until(B, () => window.__asked > 0);
    await A.click('#callSec [data-act="call-mute"]'); await A.waitForTimeout(400); await A.click('#callSec [data-act="call-mute"]');
    await until(B, () => !!window.SBCALLS.state().cur && window.SBCALLS.state().listening.includes("aaaaaaaa-0000-4000-8000-00000000c001"), null, 20000);
    await until(A, () => window.SBCALLS.state().listening.includes("bbbbbbbb-0000-4000-8000-00000000c002"), null, 20000);
    ok(true, "Connor muting while Maya's browser still asks for her microphone doesn't break her joining: they hear each other");
    /* Leaving and joining again straight away, with a slow connection */
    slowLeave = 2500;
    await B.click('#callSec [data-act="call-leave"]'); await B.waitForSelector('#callSec [data-act="call-join"]', {timeout: 2000}); await B.click('#callSec [data-act="call-join"]');
    await until(B, () => !!window.SBCALLS.state().cur, null, 20000); await B.waitForTimeout(3000); slowLeave = 0;
    ok(personOf(pCall, MB).here && !!(await st(B)).cur, "joining again while the last leave is still going out keeps her in the call");
    /* Studyboard opened in a second tab doesn't take her out of the call she's in; closed without leaving, the next open does */
    const leaves = () => (DB.rpcLog || []).filter(([w, f]) => w === MB && f === "call_leave").length, l0 = leaves();
    const tab2 = await B.context().newPage(); await tab2.goto(base); await tab2.waitForFunction(() => window.SBCALLS && window.SBGROUPS && SBGROUPS.share); await tab2.waitForTimeout(6000);
    ok(leaves() === l0 && personOf(pCall, MB).here && !!(await st(B)).cur, "a second tab leaves the call in the first one alone");
    await tab2.close();
    await B.click('#callSec [data-act="call-leave"]'); await until(B, () => !window.SBCALLS.state().cur);
    await A.click('#callSec [data-act="call-leave"]'); await until(A, () => !window.SBCALLS.state().cur);
    await untilNode(() => callOf(pCall).status === "ended", 10000);
    PROJECT = false;
    ok(sfuLog.filter(x => x === "POST sessions/new").length === 3 && sfuLog.some(x => x === "PUT sessions/:id/renegotiate") && sfuLog.some(x => x === "PUT sessions/:id/tracks/close"), "the SFU saw 3 sessions, renegotiations and a closed track");
    /* Calls not switched on (the Worker has no SFU settings): no Start a Call, and a call that can't connect leaves no one behind */
    OFF = true;
    const B2 = await boot("bbbbbbbb-0000-4000-8000-00000000c002", {width: 1180, height: 900});
    await B2.waitForTimeout(800);
    ok(!(await B2.$('#callSec [data-act="call-start"]')) && /Notes From Calls/i.test(await B2.locator("#callSec").innerText()), "with calls off, the group page offers no call, but still shows the notes from calls");
    await act(B2, "call-start");
    await untilNode(() => DB.group_calls.length === 3 && DB.group_calls[2].status === "ended", 10000);
    ok(!(await st(B2)).cur && /switched on/.test(await B2.locator("#toast").innerText()), "a call the Worker refuses says so, and the app leaves it on the server (no one left behind in it)");
    /* Free and Pro groups: the call card says what this group's calls get, and how to get more */
    OFF = false;
    const planOf = async () => { await A.evaluate(() => { const d = document.querySelector("dialog[open]"); if (d) d.close(); }); await A.evaluate(() => { window.__sbCallPaywall = true; return window.SBCALLS.refresh(); }); await A.waitForTimeout(400); const l = await A.$("#callSec .vcall-plan"); return l ? l.innerText() : ""; };
    const free = await planOf();
    ok(/free and unlimited/.test(free) && /1 of 2 calls with notes left/.test(free), "a free group's call card: calls are unlimited, and how many calls with notes are left this month");
    ok(/3 older call recaps are saved/.test(await A.locator("#callSec").innerText()), "... and says older recaps are kept, not lost");
    await shot(A, "18-free-group-plan", "#callSec");
    DB.proGroup = true;
    const pro = await planOf();
    ok(/\bPro\b/i.test(pro) && /8-hour calls/.test(pro) && /every recap kept/i.test(pro) && !(await A.$("#callSec .vcall-older")), "a Pro group's call card lists its perks, with no older-recaps line");
    await shot(A, "19-pro-group-plan", "#callSec");
    /* This month's free call time used up: the Worker paused calls. No Start a Call, and when they're back */
    DB.paused = {level: "new", until: "2027-01-03T00:00:00Z"};
    await A.evaluate(() => window.SBCALLS.refresh()); await A.waitForTimeout(500);
    const pTxt = await A.locator("#callSec").innerText();
    ok(/Calls Are Paused for Now/i.test(pTxt) && /free call time is used up/.test(pTxt) && /January 3/.test(pTxt) && !(await A.$('#callSec [data-act="call-start"]')), "calls paused: the group page says so and when they're back, with no Start a Call");
    await shot(A, "20-calls-paused", "#callSec");
    DB.paused = null;
    await A.evaluate(() => window.SBCALLS.refresh()); await A.waitForTimeout(500);
    ok(!!(await A.$('#callSec [data-act="call-start"]')), "... and Start a Call is back once they are");
    /* The live channel dropped for a while (asleep, no signal): connected again, the page catches up by itself */
    await A.evaluate(() => { const d = document.querySelector("dialog[open]"); if (d) d.close(); });
    const lost = RPC.call_start("bbbbbbbb-0000-4000-8000-00000000c002", {p_group: "f2f2f2f2-0000-4000-8000-0000000000f2"}).data;   // (nobody tells Connor's page)
    await A.waitForTimeout(600); ok(!!(await A.$('#callSec [data-act="call-start"]')), "a call started while the channel was down isn't known yet");
    await A.evaluate(() => window.__chans.filter(c => !c.closed && c.cb).forEach(c => c.cb("SUBSCRIBED")));
    await until(A, () => !!document.querySelector('#callSec [data-act="call-join"]'), null, 8000); ok(true, "connected again, the call shows");
    RPC.call_leave("bbbbbbbb-0000-4000-8000-00000000c002", {p_call: lost.id});
    await A.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
    await until(A, () => !!document.querySelector('#callSec [data-act="call-start"]'), null, 8000); ok(true, "back from another app, a call that ended meanwhile is gone");
    for (const [who, p] of Object.entries(pages)) ok(!p.errs.length, `${NAMES[who]}'s page had no errors${p.errs.length ? ": " + p.errs.join(" | ") : ""}`);
    console.log(`calls e2e: ${n} checks passed`);
  } finally {
    await browser.close(); server.close();
  }
})().catch(e => { console.error(e); process.exit(1); });
