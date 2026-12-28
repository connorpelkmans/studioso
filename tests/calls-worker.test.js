// Unit tests for the Worker's group-call routes (cloudflare/ai-pro/src/calls.js): only people in a call reach the SFU, and only
// for their own session and mic; Call Notes keep a line only with notes on and Include Me; the recap keeps only what the transcript backs.
// The database (supabase-calls.sql's Worker functions) and Cloudflare's SFU are in-memory stand-ins here.
const path = require("path"), assert = require("assert"), {pathToFileURL} = require("url");
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
const eq = (a, b, m) => { n++; assert.deepStrictEqual(a, b, m); console.log("ok -", m); };

const ANN = "aaaaaaaa-0000-4000-8000-000000000001", BOB = "bbbbbbbb-0000-4000-8000-000000000002", CAT = "cccccccc-0000-4000-8000-000000000003";
const CALL = "99999999-0000-4000-8000-000000000009", GROUP = "88888888-0000-4000-8000-000000000008";
const ENV = {CALLS_APP_ID: "app1", CALLS_APP_SECRET: "sek", SUPABASE_URL: "https://db.example", SUPABASE_SERVICE_KEY: "svc"};

function world(){
  const W = {rates: [], 
    people: {[ANN]: {here: true, removed: false, included: true, session: null, name: "Ann"}, [BOB]: {here: true, removed: false, included: false, session: null, name: "Bob"}},
    members: [ANN, BOB], live: true, notes: true, segments: [], recap: null, sfu: [], sessions: 0, saved: [], asks: [], askErr: "",
    past: [
      {id: "c0000002-0000-4000-8000-000000000002", startedAt: "2026-12-14T18:00:00Z", recap: {summary: "We picked APA for citations and split the poster.", decisions: ["Use APA citations"], actionItems: [{title: "Write methods", evidence: "I'll take the methods section"}], model: "claude"},
        lines: [{name: "Ann", start: 65000, text: "Let's just use APA, the rubric says so."}, {name: "Bob", start: 70000, text: "Fine by me."}]},
      {id: "c0000001-0000-4000-8000-000000000001", startedAt: "2026-12-01T18:00:00Z", recap: {summary: "Reviewed glycolysis for the midterm.", studyNotes: "Glycolysis makes 2 net ATP."}, lines: []}],
    tasks: [{id: "11111111-0000-4000-8000-0000000000aa", title: "Make the poster", assignee: null, due: null, status: "todo"}]
  };
  const rpcs = {
    call_auth: a => { if (a.p_call !== CALL || !W.members.includes(a.p_user)) return []; const p = W.people[a.p_user] || {};
      return [{group_id: GROUP, live: W.live, here: !!p.here, removed: !!p.removed, notes_on: W.notes, included: !!p.included, session: p.session || null, pro: true, shut_out: false}]; },
    call_attach_session: a => { const p = W.people[a.p_user]; if (!p || !p.here || p.removed) return false; p.session = a.p_session; return true; },
    call_sessions: a => Object.keys(W.people).filter(k => k !== a.p_except && W.people[k].session && W.people[k].here && !W.people[k].removed).map(k => ({user_id: k, session: W.people[k].session})),
    call_session_owner: a => { const id = Object.keys(W.people).find(k => W.people[k].session === a.p_session && W.people[k].here && !W.people[k].removed); return id || null; },
    call_add_segment: a => { const p = W.people[a.p_user]; if (!W.notes || !p.included || !p.here) return null; W.segments.push({user: a.p_user, name: p.name, start: a.p_start, end: a.p_end, text: a.p_text}); return W.segments.length; },
    call_recap_input: () => ({call: {id: CALL, startedAt: W.startedAt || "2026-12-15T17:30:00Z"}, group: {id: GROUP, name: "Bio Squad", course: "BIOL 201", kind: "project"}, members: W.members.map(id => ({id, name: W.people[id].name})),
      people: Object.keys(W.people).map(id => ({id, name: W.people[id].name, included: W.people[id].included})), segments: W.segments, tasks: W.tasks, recap: W.recap}),
    call_ask_input: a => { W.asks.push(a); if (!W.members.includes(a.p_user)) return null; if (W.askErr) return {error: W.askErr, limit: 10};
      return {group: {id: GROUP, name: "Bio Squad", kind: "study"}, calls: W.past}; },
    call_recap_save: a => { W.recap = a.p_recap; W.saved.push(a.p_by); return true; },
    studyboard_rate_hit: a => { W.rates.push(a.p_key); return W.rateOk !== false; }
  };
  W.fetch = async (url, init) => {
    const u = String(url), body = init && init.body ? JSON.parse(init.body) : undefined;
    const res = (status, j) => ({ok: status < 300, status, json: async () => j});
    if (u.startsWith("https://db.example/rest/v1/rpc/")) {
      assert.strictEqual(init.headers.Authorization, "Bearer svc", "the database is asked as the service role");
      const fn = rpcs[u.split("/").pop()]; return fn ? res(200, fn(body)) : res(404, {});
    }
    if (u.startsWith("https://rtc.live.cloudflare.com/v1/apps/app1/")) {
      assert.strictEqual(init.headers.Authorization, "Bearer sek", "the SFU gets the app secret");
      W.sfu.push({method: init.method, path: u.slice("https://rtc.live.cloudflare.com/v1/apps/app1/".length), body});
      if (u.endsWith("/sessions/new")) return res(201, {sessionId: "sess" + (++W.sessions) + "abcdef"});
      if (u.endsWith("/tracks/new")) return res(200, body.sessionDescription ? {requiresImmediateRenegotiation: false, sessionDescription: {type: "answer", sdp: "v=0 answer"}, tracks: body.tracks}
        : {requiresImmediateRenegotiation: true, sessionDescription: {type: "offer", sdp: "v=0 offer"}, tracks: body.tracks.map((t, i) => Object.assign({mid: String(i + 1)}, t))});
      return res(200, {});
    }
    if (u.includes("/turn/keys/")) return res(201, {iceServers: [{urls: ["stun:stun.cloudflare.com:3478", "turn:turn.cloudflare.com:443?transport=tcp"], username: "u", credential: "c"}]});
    throw new Error("unexpected fetch " + u);
  };
  return W;
}
const req = (pathq, opts = {}) => new Request("https://ai.studyboardapp.com" + pathq, Object.assign({method: "POST", headers: Object.assign({Authorization: "Bearer tok-" + (opts.who || ANN)}, opts.headers || {})}, opts.body !== undefined ? {body: typeof opts.body === "string" || opts.body instanceof Uint8Array ? opts.body : JSON.stringify(opts.body)} : {}, opts.method ? {method: opts.method} : {}));
const users = {["tok-" + ANN]: {id: ANN}, ["tok-" + BOB]: {id: BOB}, ["tok-" + CAT]: {id: CAT}, "tok-anon": {id: CAT, anonymous: true}};

(async () => {
  const C = await import(pathToFileURL(path.join(__dirname, "..", "cloudflare", "ai-pro", "src", "calls.js")).href);
  let W = world(), whisperOut = {text: "I'll do the intro slides by Thursday.", transcription_info: {duration: 3.2}, segments: [{start: 0, text: "I'll do the intro slides by Thursday."}]};
  let claudeText = "", claudeReqs = [], whisperOpts = [];
  const deps = () => ({user: async t => users[t] || null, fetch: W.fetch, whisper: async (b, o) => { whisperOpts.push(o || {}); return whisperOut; },
    claude: {create: async r => { claudeReqs.push(r); return {content: [{type: "text", text: claudeText}], usage: {input_tokens: 1000, output_tokens: 200}}; }},
    record: () => {}, now: () => Date.parse("2026-12-15T18:00:00Z")});
  const go = async (p, o, env = ENV) => { const r = await C.callRoute(req(p, o), env, deps()); return r ? {status: r.status, j: await r.json()} : null; };

  /* Settings and who may ask */
  eq(await C.callRoute(req("/v1/ai"), ENV, deps()), null, "other paths are left to the rest of the Worker");
  eq((await go("/v1/call/status", {method: "GET"}, {})).j.on, false, "off without the SFU and database settings");
  eq((await go("/v1/call/status", {method: "GET"})).j, {on: true, notes: true, recap: true, ask: true}, "on with them");
  eq((await go("/v1/call/status", {method: "GET"}, Object.assign({}, ENV, {CALLS_OFF: "1"}))).j.on, false, "CALLS_OFF turns calls off");
  eq((await go("/v1/call/session?call=" + CALL, {}, {})).status, 503, "a call route says off when calls are off");
  eq((await go("/v1/call/session?call=" + CALL, {who: "nobody"})).status, 401, "signed out: refused");
  eq((await go("/v1/call/session?call=" + CALL, {who: "anon"})).status, 401, "an anonymous session: refused");
  eq((await go("/v1/call/session?call=not-a-call")).status, 400, "a made-up call id: refused");
  eq((await go("/v1/call/session?call=" + CALL, {who: CAT})).j.error, "not_member", "someone outside the group: refused");

  /* Sessions */
  let r = await go("/v1/call/session?call=" + CALL);
  ok(r.status === 200 && /^sess1/.test(r.j.sessionId) && r.j.trackName === "mic-" + ANN, "Ann gets a session and her mic's name");
  eq(W.people[ANN].session, r.j.sessionId, "... attached to her in the database");
  ok(Array.isArray(r.j.iceServers) && /^stun:/.test(r.j.iceServers[0].urls[0]), "... with Cloudflare's STUN server");
  eq(W.sfu[0], {method: "POST", path: "sessions/new", body: undefined}, "a new session is asked for with no body, as the SFU wants");
  r = await go("/v1/call/session?call=" + CALL, {}, Object.assign({}, ENV, {CALLS_TURN_KEY_ID: "k1", CALLS_TURN_KEY_TOKEN: "t1"}));
  ok(r.j.iceServers.some(s => s.urls.some(u => /^turn:.*443/.test(u))), "with a TURN key: TURN over 443 too");
  await go("/v1/call/session?call=" + CALL, {who: BOB});
  W.people[BOB].here = false;
  eq((await go("/v1/call/session?call=" + CALL, {who: BOB})).j.error, "not_in_call", "someone who left gets no session");
  W.people[BOB].here = true;

  r = await go("/v1/call/peers?call=" + CALL);
  eq(r.j.peers, [{user: BOB, sessionId: W.people[BOB].session, trackName: "mic-" + BOB}], "Ann is told Bob's session and mic, not her own");
  eq((await go("/v1/call/peers?call=" + CALL, {who: CAT})).status, 403, "someone outside the group isn't told anyone's");

  /* Publishing: one audio track, named for you */
  const offer = {type: "offer", sdp: "v=0 offer"};
  W.sfu = [];
  r = await go("/v1/call/sfu?op=push&call=" + CALL, {body: {sessionDescription: offer, tracks: [{location: "local", mid: "0", trackName: "mic-" + ANN}]}});
  ok(r.status === 200 && r.j.sessionDescription.type === "answer", "Ann publishes her mic and gets the SFU's answer");
  eq(W.sfu[0].path, "sessions/" + W.people[ANN].session + "/tracks/new", "... on her own session");
  eq((await go("/v1/call/sfu?op=push&call=" + CALL, {body: {sessionDescription: offer, tracks: [{location: "local", mid: "0", trackName: "mic-" + BOB}]}})).status, 400, "Ann can't publish as Bob");
  eq((await go("/v1/call/sfu?op=push&call=" + CALL, {body: {sessionDescription: offer, tracks: [{location: "local", mid: "0", trackName: "mic-" + ANN}, {location: "local", mid: "1", trackName: "mic-" + ANN}]}})).status, 400, "only one mic a person");
  eq((await go("/v1/call/sfu?op=push&call=" + CALL, {body: {sessionDescription: {type: "answer", sdp: "x"}, tracks: [{location: "local", mid: "0", trackName: "mic-" + ANN}]}})).status, 400, "publishing needs an offer");
  eq((await go("/v1/call/sfu?op=push&call=" + CALL, {body: {sessionDescription: {type: "offer", sdp: "x".repeat(400000)}, tracks: [{location: "local", mid: "0", trackName: "mic-" + ANN}]}})).status, 413, "a huge offer is refused");

  /* Pulling: only mics of people in this call */
  W.sfu = [];
  r = await go("/v1/call/sfu?op=pull&call=" + CALL, {body: {tracks: [{location: "remote", sessionId: W.people[BOB].session, trackName: "mic-" + BOB}]}});
  ok(r.status === 200 && r.j.requiresImmediateRenegotiation && r.j.sessionDescription.type === "offer", "Ann pulls Bob's mic; the SFU makes an offer");
  ok(!W.sfu[0].body.sessionDescription, "... and no offer is sent with a pull");
  eq((await go("/v1/call/sfu?op=pull&call=" + CALL, {body: {tracks: [{location: "remote", sessionId: W.people[BOB].session, trackName: "mic-" + ANN}]}})).status, 403, "a session's mic must be its owner's");
  eq((await go("/v1/call/sfu?op=pull&call=" + CALL, {body: {tracks: [{location: "remote", sessionId: "sessUnknown1", trackName: "mic-" + BOB}]}})).status, 403, "a session from outside the call can't be pulled");
  eq((await go("/v1/call/sfu?op=renegotiate&call=" + CALL, {body: {sessionDescription: {type: "answer", sdp: "v=0 a"}}})).status, 200, "Ann answers with renegotiate");
  eq(W.sfu[W.sfu.length - 1].method + " " + W.sfu[W.sfu.length - 1].path, "PUT sessions/" + W.people[ANN].session + "/renegotiate", "... a PUT on her session");
  eq((await go("/v1/call/sfu?op=renegotiate&call=" + CALL, {body: {sessionDescription: offer}})).status, 400, "renegotiate needs an answer");
  eq((await go("/v1/call/sfu?op=close&call=" + CALL, {body: {tracks: [{mid: "1"}], sessionDescription: offer}})).status, 200, "Ann closes a track");
  eq((await go("/v1/call/sfu?op=close&call=" + CALL, {body: {tracks: [{mid: "1"}]}})).status, 400, "closing without force needs an offer");
  eq((await go("/v1/call/sfu?op=close&call=" + CALL, {body: {tracks: [{mid: "1"}], force: true}})).status, 200, "... or force");
  eq((await go("/v1/call/sfu?op=steal&call=" + CALL, {body: {}})).status, 400, "an unknown request is refused");

  /* Removed: nothing more from the SFU */
  W.people[BOB].removed = true; W.people[BOB].here = false;
  eq((await go("/v1/call/sfu?op=push&call=" + CALL, {who: BOB, body: {sessionDescription: offer, tracks: [{location: "local", mid: "0", trackName: "mic-" + BOB}]}})).j.error, "removed", "someone removed can't publish");
  eq((await go("/v1/call/sfu?op=pull&call=" + CALL, {body: {tracks: [{location: "remote", sessionId: W.people[BOB].session, trackName: "mic-" + BOB}]}})).status, 403, "... and nobody can pull them");
  W.people[BOB].removed = false; W.people[BOB].here = true;

  /* Call Notes */
  const audio = new Uint8Array(4000).fill(7), aud = {headers: {"Content-Type": "audio/webm"}, body: audio};
  r = await go(`/v1/call/transcribe?call=${CALL}&at=120000&ms=4000`, aud);
  ok(r.status === 200 && /intro slides/.test(r.j.text) && r.j.at === 120000 && r.j.end === 123200, "Ann's part is transcribed with its time");
  eq(W.segments[0], {user: ANN, name: "Ann", start: 120000, end: 123200, text: "I'll do the intro slides by Thursday."}, "... and saved as her line");
  eq((await go(`/v1/call/transcribe?call=${CALL}&at=0&ms=4000`, Object.assign({who: BOB}, aud))).j.error, "not_included", "Bob said Not Me: his part isn't transcribed");
  W.notes = false;
  eq((await go(`/v1/call/transcribe?call=${CALL}&at=0&ms=4000`, aud)).j.error, "notes_off", "notes off: nothing is transcribed");
  W.notes = true;
  eq((await go(`/v1/call/transcribe?call=${CALL}&at=0&ms=100`, aud)).status, 400, "a part shorter than half a second is refused");
  eq((await go(`/v1/call/transcribe?call=${CALL}&at=0&ms=4000`, {headers: {"Content-Type": "text/plain"}, body: "hi"})).status, 400, "only audio is transcribed");
  whisperOut = {text: " [BLANK_AUDIO] ", transcription_info: {duration: 2}};
  eq((await go(`/v1/call/transcribe?call=${CALL}&at=5000&ms=4000`, aud)).j.text, "", "silence saves nothing");
  eq(W.segments.length, 1, "... no line for it");
  // a breath or a cough: Whisper makes up a word, in some other language, and says it's likely not speech
  whisperOut = {text: " Время.", transcription_info: {duration: 2}, segments: [{start: 0, end: 1, text: " Время.", no_speech_prob: 0.82, avg_logprob: -0.95, compression_ratio: 0.6}]};
  eq((await go(`/v1/call/transcribe?call=${CALL}&at=8000&ms=4000&lang=en`, aud)).j.text, "", "a word Whisper made up out of a breath (likely no speech, unsure) saves nothing");
  eq(W.segments.length, 1, "... no line for it");
  eq(whisperOpts.pop(), {language: "en"}, "the part's language (the device's) goes to Whisper, so it doesn't guess another one");
  // a part with real words and a made-up tail (unsure, words repeated): only the real words are kept
  whisperOut = {text: "Can you do the methods, Bob? Thank you. Thank you. Thank you. Thank you.", transcription_info: {duration: 2},
    segments: [{start: 0, end: 1.6, text: " Can you do the methods, Bob?", no_speech_prob: 0.02, avg_logprob: -0.21, compression_ratio: 1.1},
               {start: 1.6, end: 2, text: " Thank you. Thank you. Thank you. Thank you.", no_speech_prob: 0.3, avg_logprob: -0.6, compression_ratio: 3.1}]};
  eq((await go(`/v1/call/transcribe?call=${CALL}&at=130000&ms=2000&lang=xx1`, aud)).j.text, "Can you do the methods, Bob?", "a made-up tail (the same words over and over) is left out, the real words kept");
  eq(whisperOpts.pop(), {}, "a language that isn't two letters isn't passed on (Whisper picks)");
  eq(C.heardSegments([{no_speech_prob: 0.9, avg_logprob: -0.3, text: "a quiet but sure word"}, {avg_logprob: -1.5, text: "?"}]).map(x => x.text), ["a quiet but sure word"], "a word Whisper is sure of is kept even when the part was mostly quiet; a very unsure one isn't");
  eq(C.heardSegments([]), null, "no segments: Whisper's text is used as it is");
  // Bob says Include Me now, then speaks
  W.people[BOB].included = true;
  whisperOut = {text: "Yes, I'll take the methods section by Friday.", transcription_info: {duration: 3}};
  await go(`/v1/call/transcribe?call=${CALL}&at=133000&ms=3000`, Object.assign({who: BOB}, aud));
  eq(W.segments.length, 3, "three lines in the transcript");

  /* The recap */
  const tasks0 = W.tasks[0].id;
  claudeText = "```json\n" + JSON.stringify({summary: "Planned the poster.", decisions: ["Use APA"], openQuestions: ["Abstract?"], topics: ["Krebs cycle"], studyNotes: "",
    actionItems: [
      {title: "Draft the intro slides", assignee: ANN, due: "2026-12-17", evidence: "I'll do the intro slides by Thursday", atMs: 0, matchesTask: null, confidence: 0.9},
      {title: "Write the methods section", assignee: BOB, due: "2026-12-18", evidence: "I'll take the methods section by Friday.", matchesTask: tasks0, confidence: 0.8},
      {title: "Book a room", assignee: BOB, due: null, evidence: "I'll book the library room", confidence: 0.9},
      {title: "Print it", assignee: CAT, due: "2027-13-40", evidence: "intro slides by Thursday", matchesTask: "11111111-0000-4000-8000-0000000000ff"}
    ]}) + "\n```";
  r = await go("/v1/call/recap?call=" + CALL);
  ok(r.status === 200, "a member makes the recap");
  const ai = r.j.recap.actionItems;
  eq(ai.length, 3, "an item whose words aren't in the transcript is dropped");
  eq([ai[0].assignee, ai[0].due, ai[0].atMs, ai[0].speaker], [ANN, "2026-12-17", 120000, ANN], "the first item keeps Ann, Thursday, and the moment she said it");
  eq(ai[1].matchesTask, tasks0, "an item can update an open task instead of adding one");
  eq([ai[2].assignee, ai[2].due, ai[2].matchesTask], [null, null, null], "someone outside the group, a made-up date and an unknown task are all dropped");
  eq(W.recap, r.j.recap, "the recap is saved for the group");
  eq(W.saved[0], ANN, "... as made by Ann");
  ok(ai.every(i => /^k[0-9a-z]+$/.test(i.key)) && new Set(ai.map(i => i.key)).size === 3, "every item has its own key");
  eq(C.itemKey("I'll do the intro slides by Thursday", "Other title"), ai[0].key, "the key comes from the words, so it stays the same when the list is made again");
  const used = new Set(); const k1 = C.itemKey("I'll do slides and the poster", "Do slides", used), k2 = C.itemKey("I'll do slides and the poster", "Do the poster", used);
  ok(k1 !== k2, "two tasks from the same words get different keys");
  {
    // "I'll do it" is the speaker's: when the AI leaves the person out, the one who said it is used
    const inp = {members: [{id: ANN, name: "Ann Lee"}, {id: BOB, name: "Bob"}], segments: [
      {user: ANN, start: 5000, text: "I'll do our homework for us."}, {user: BOB, start: 9000, text: "Okay, I can make the poster tonight."},
      {user: BOB, start: 12000, text: "Someone needs to book the room."}, {user: ANN, start: 15000, text: "We should ask the teacher. Maybe Bob will."}]};
    const rc = C.cleanRecap({actionItems: [
      {title: "Do the homework", assignee: null, evidence: "I'll do our homework for us."},
      {title: "Make the poster", assignee: "Bob", evidence: "Okay, I can make the poster tonight."},
      {title: "Book the room", assignee: null, evidence: "Someone needs to book the room."},
      {title: "Ask the teacher", assignee: null, evidence: "We should ask the teacher."}]}, inp, "2026-12-15");
    eq(rc.actionItems.map(i => i.assignee), [ANN, BOB, null, null], "a task someone took on themselves (\"I'll...\", \"Okay, I can...\") is theirs even when the AI didn't say who; work nobody took stays open");
  }
  ok(/This is a project group: also list work/.test(claudeReqs[claudeReqs.length - 1].system), "a project group's tasks nobody took yet are asked for too");
  ok(/asked by name/.test(claudeReqs[claudeReqs.length - 1].system), "... and who was asked by name");
  /* While the call goes on */
  let asked = claudeReqs.length;
  r = await go("/v1/call/recap?live=1&call=" + CALL);
  eq([r.j.cached, claudeReqs.length], [true, asked], "live: nothing new said, the last list is given back without asking Claude");
  W.segments.push({user: ANN, name: "Ann", start: 140000, end: 142000, text: "Bob, can you print the poster?"});
  r = await go("/v1/call/recap?live=1&call=" + CALL);
  eq([r.j.cached, claudeReqs.length], [true, asked], "live: something new, but too soon after the last list");
  W.recap = Object.assign({}, W.recap, {madeAt: "2026-12-15T17:58:00Z"});
  r = await go("/v1/call/recap?live=1&call=" + CALL);
  eq([!!r.j.cached, claudeReqs.length], [false, asked + 1], "live: something new and a minute later, the list is made again");
  eq(W.recap.madeAt, "2026-12-15T18:00:00.000Z", "... with when it was made");
  r = await go("/v1/call/recap?call=" + CALL);
  eq(claudeReqs.length, asked + 2, "a recap asked for by hand is always made");
  const sys = claudeReqs[claudeReqs.length - 1].system, msg = claudeReqs[claudeReqs.length - 1].messages[0].content;
  ok(/Tuesday, 2026-12-15/.test(sys), "Claude is told today's day and date, to resolve 'by Thursday'");
  ok(msg.includes("[2:00] Ann: I'll do the intro slides by Thursday.") && msg.includes("Make the poster"), "Claude gets the timed transcript and the open tasks");
  ok(msg.includes("id " + ANN), "... and the members' ids");
  {
    // "Tomorrow" in an evening call: 7 pm on the 15th in New York (UTC-5) is already the 16th in UTC
    const at0 = W.startedAt; W.startedAt = "2026-12-16T00:00:00Z";
    await go("/v1/call/recap?tz=300&call=" + CALL);
    ok(/Tuesday, 2026-12-15/.test(claudeReqs[claudeReqs.length - 1].system), "Claude is told the call's day where the student is, not the server's");
    await go("/v1/call/recap?call=" + CALL);
    ok(/Wednesday, 2026-12-16/.test(claudeReqs[claudeReqs.length - 1].system), "... and an app from before that sends no time zone still gets a recap (the day in UTC)");
    W.startedAt = at0;
  }
  {
    // Any language: words with accents and words without a-z are found in the transcript too
    const inp = {members: [{id: ANN, name: "Ann Lee"}], segments: [{user: ANN, start: 0, text: "\u042f \u0441\u0434\u0435\u043b\u0430\u044e \u0441\u043b\u0430\u0439\u0434\u044b."}, {user: ANN, start: 1000, text: "\u6211\u6765\u505a\u5e7b\u706f\u7247\u3002"}, {user: ANN, start: 2000, text: "Yo har\u00e9 la presentaci\u00f3n."}]};
    const rc = C.cleanRecap({actionItems: [{title: "Slides", evidence: "\u042f \u0441\u0434\u0435\u043b\u0430\u044e \u0441\u043b\u0430\u0439\u0434\u044b"}, {title: "Slides 2", evidence: "\u6211\u6765\u505a"}, {title: "Talk", evidence: "har\u00e9 la presentaci\u00f3n"},
      {title: "Made up", evidence: "\u041a\u0443\u043f\u0438\u0442\u044c \u0445\u043b\u0435\u0431"}]}, inp, "2026-12-15");
    eq(rc.actionItems.map(i => i.title), ["Slides", "Slides 2", "Talk"], "tasks said in Russian, Chinese or Spanish are kept; words nobody said still aren't");
    eq(new Set(rc.actionItems.map(i => i.key)).size, 3, "... each with its own key");
    eq(C.itemKey("I'll do the caf\u00e9 poster", "x"), C.itemKey("I'll do the caf poster", "x"), "... and an item saved before keeps the key it has");
  }
  claudeText = "Sorry, I can't.";
  eq((await go("/v1/call/recap?call=" + CALL)).status, 502, "an answer that isn't JSON fails cleanly");
  W.segments = [];
  eq((await go("/v1/call/recap?call=" + CALL)).j.error, "empty", "no transcript: no recap");

  /* Ask Our Calls */
  const ask = (q, o = {}) => go("/v1/call/ask?group=" + (o.group || GROUP), Object.assign({body: {q}}, o));
  claudeText = JSON.stringify({found: true, answer: "APA. Ann said the rubric asks for it.", sources: [
    {call: "C1", quote: "use APA, the rubric says so"}, {call: "C1", quote: "Use APA citations"}, {call: "C2", quote: "words nobody said"}, {call: "C9", quote: "Glycolysis makes"}]});
  r = await ask("Which citation style did we pick?");
  eq(r.status, 200, "a member asks the group's calls a question");
  eq(r.j.answer, "APA. Ann said the rubric asks for it.", "... and gets the answer");
  eq(r.j.sources.map(x => [x.call, x.atMs, x.who]), [["c0000002-0000-4000-8000-000000000002", 65000, "Ann"], ["c0000002-0000-4000-8000-000000000002", null, ""]], "sources keep only words really in that call: a transcript line with its time and who said it, a recap line; made-up words and calls are dropped");
  const ap = claudeReqs[claudeReqs.length - 1];
  ok(/### C1: call on 2026-12-14/.test(ap.messages[0].content) && /\[1:05\] Ann: Let's just use APA/.test(ap.messages[0].content) && /Glycolysis makes 2 net ATP/.test(ap.messages[0].content) && /Question: Which citation style/.test(ap.messages[0].content), "Claude gets the recaps and transcripts, newest first, and the question");
  eq(W.asks[W.asks.length - 1], {p_group: GROUP, p_user: ANN}, "the database checks the asker is in the group (and counts the question)");
  const big = C.askCorpus({calls: [{id: "x", startedAt: "2026-12-14", recap: {summary: "S".repeat(500)}, lines: Array.from({length: 400}, (_, i) => ({name: "Ann", start: i * 1000, text: "line " + i + " " + "w".repeat(100)}))}]}, 5000);
  ok(big.text.length <= 5000 && /S{100}/.test(big.text) && /line 0 /.test(big.text) && !/line 399 /.test(big.text), "a long history is cut to fit, recaps first");
  claudeText = JSON.stringify({found: false, answer: "Your calls don't say when the exam is.", sources: []});
  r = await ask("When is the exam?");
  eq([r.j.found, r.j.sources.length], [false, 0], "when the calls don't say, the answer says so");
  eq((await ask("hi", {who: CAT})).status, 400, "a question needs at least a few letters");
  eq((await ask("What did we decide?", {who: CAT})).j.error, "not_member", "someone outside the group gets nothing");
  eq((await ask("What did we decide?", {group: "nope"})).status, 400, "a group that isn't an id is refused");
  eq((await ask("What did we decide?", {who: "anon", headers: {Authorization: "Bearer tok-anon"}})).status, 401, "signed out, no answers");
  W.askErr = "limit"; r = await ask("What did we decide?"); eq([r.status, r.j.error], [429, "limit"], "past the day's questions, it says so"); W.askErr = "";
  const was = W.past; W.past = []; eq((await ask("What did we decide?")).j.error, "empty", "a group with no notes from calls has nothing to search"); W.past = was;
  claudeText = "nope"; eq((await ask("What did we decide?")).status, 502, "an answer that isn't JSON fails cleanly");
  ok((await go("/v1/call/ask?group=" + GROUP, {body: {q: "What did we decide?"}}, {SUPABASE_URL: "https://db.example", SUPABASE_SERVICE_KEY: "svc"})).status !== 503, "Ask Our Calls works without the SFU settings (past calls stay searchable)");
  eq((await go("/v1/call/ask?group=" + GROUP, {body: {q: "What did we decide?"}}, Object.assign({}, ENV, {CALLS_OFF: "1"}))).j.error, "off", "CALLS_OFF turns it off too");

  /* Catch Me Up */
  W.segments = [{user: ANN, name: "Ann", start: 0, end: 1000, text: "We picked APA."}];
  claudeText = "The group picked APA for citations.";
  r = await go("/v1/call/catchup?call=" + CALL, {who: BOB});
  eq(r.j.text, "The group picked APA for citations.", "Catch Me Up gives a short summary");
  eq(claudeReqs[claudeReqs.length - 1].max_tokens, 400, "... kept short");

  /* Limits: each kind of request that costs something, per person per hour */
  W.rateOk = false;
  r = await go("/v1/call/catchup?call=" + CALL, {who: BOB});
  eq([r.status, r.j.error], [429, "rate"], "past the hour's Catch Me Ups, it says so (and Claude isn't asked)");
  ok(W.rates.includes("call-catchup:" + BOB), "... counted for that person");
  r = await go("/v1/call/recap?call=" + CALL, {who: BOB});
  eq(r.j.error, "rate", "the recap has a limit too");
  W.rateOk = true;
  eq((await go("/v1/call/catchup?call=" + CALL, {who: BOB})).status, 200, "under the limit, it works");

  /* Two devices on one account: requests for the older session are refused */
  r = await go("/v1/call/sfu?op=close&sid=sessOLDabcdef&call=" + CALL, {body: {tracks: [{mid: "1"}], force: true}});
  eq([r.status, r.j.error], [409, "moved"], "the other device's session isn't touched");
  r = await go(`/v1/call/sfu?op=close&sid=${encodeURIComponent(W.people[ANN].session)}&call=` + CALL, {body: {tracks: [{mid: "1"}], force: true}});
  eq(r.status, 200, "... and the current one works");

  /* Pure helpers */
  eq(C.firstJson('Here: {"a": 1} done'), {a: 1}, "firstJson finds the object in text");
  eq(C.firstJson("nothing"), null, "... and null when there's none");
  eq(C.checkPull({tracks: [{location: "remote", sessionId: "short", trackName: "mic-" + BOB}]}), null, "a malformed session id is refused before the database is asked");
  eq(C.checkClose({tracks: Array.from({length: 40}, (_, i) => ({mid: String(i)})), force: true}), null, "closing at most 25 tracks at once");

  /* Calls never cost anything: the pause */
  {
    const NOW = Date.parse("2026-12-18T15:00:00Z"), GBb = 1e9, d = k => new Date(NOW - k * 86400000).toISOString().slice(0, 10);
    const even = (gb, n = 31) => Array.from({length: n}, (_, k) => ({day: d(k), bytes: gb / n * GBb}));
    eq(C.capConfig({}), {meterGb: 950, meterEndGb: 990, countGb: 850, countEndGb: 890, account: "", token: "", turn: false}, "the pause: 950 GB by Cloudflare's count, 850 by the apps' own, and calls going on end 40 GB later");
    eq(C.capConfig({CALLS_CAP_GB: "2000", CALLS_CAP_COUNT_GB: "995", CALLS_CAP_END_GB: "100"}).meterEndGb, 1000, "... never set past the free 1,000 GB");
    const w = C.windowDays([{day: d(0), bytes: 5}, {day: d(30), bytes: 7}, {day: d(31), bytes: 100}, {day: d(-1), bytes: 100}, {day: "junk", bytes: 1}, {day: d(0), bytes: 2}], NOW);
    eq([...w.entries()].sort(), [[d(0), 7], [d(30), 7]].sort(), "only the last 31 days count (today and the 30 before), a day's rows added up");
    eq(C.capDecision(even(900), NOW, 950, 990), {level: "none", until: null, gb: 900}, "under the line: calls are on");
    const nw = C.capDecision(even(960), NOW, 950, 990);
    ok(nw.level === "new" && nw.gb === 960 && nw.until && Date.parse(nw.until) > NOW, "past 950: no new calls, until a day to come");
    // 960 GB spread evenly: back under 95% of 950 (902.5) once 2 days have rolled off (960 - 2 * 30.97 = 898)
    eq(nw.until, "2026-12-20T00:00:00.000Z", "... the first day the last 31 days are back under the line, with room to spare");
    eq(C.capDecision(even(995), NOW, 950, 990).level, "all", "past 990: calls going on end too");
    eq(C.capDecision([{day: d(0), bytes: 980 * GBb}], NOW, 950, 990).until, new Date(Date.parse(d(-31) + "T00:00:00Z")).toISOString(), "all of it today: back when today rolls off, 31 days on");
    ok(C.meterTrusted([], [{day: d(1), bytes: 2 * GBb}], NOW) && !C.meterTrusted([{day: d(1), bytes: 1 * GBb}], [{day: d(1), bytes: 40 * GBb}], NOW) && C.meterTrusted([{day: d(1), bytes: 30 * GBb}], [{day: d(1), bytes: 40 * GBb}], NOW),
      "Cloudflare's count is trusted unless it sees far less than the apps counted");

    // checkCap: the database's count, Cloudflare's, and the pause it sets
    const cw = opts => { const W = {set: [], gql: []};
      W.fetch = async (url, init) => { const u = String(url), body = JSON.parse(init.body), res = (status, j) => ({ok: status < 300, status, json: async () => j});
        if (u === "https://db.example/rest/v1/rpc/call_usage_days") return res(200, opts.count || []);
        if (u === "https://db.example/rest/v1/rpc/call_pause_set") { W.set.push(body); return res(200, true); }
        if (u === C.GRAPHQL) { W.gql.push(body.query); assert.strictEqual(init.headers.Authorization, "Bearer an-token", "Cloudflare's count is read with the analytics token");
          const ds = /(callsTurnUsageAdaptiveGroups|callsUsageAdaptiveGroups)/.exec(body.query)[1], r = opts[ds];
          if (r === "error") return res(200, {data: null, errors: [{message: "unknown field"}]});
          return res(200, {data: {viewer: {accounts: [{[ds]: (r || []).map(x => ({dimensions: {date: x.day}, sum: {egressBytes: x.bytes}}))}]}}, errors: null}); }
        throw new Error("unexpected fetch " + u); };
      return W; };
    const env2 = Object.assign({}, ENV, {CF_ACCOUNT_ID: "acc1", CALLS_USAGE_TOKEN: "an-token"});
    let W2 = cw({count: [{day: d(1), bytes: 500 * GBb}], callsUsageAdaptiveGroups: [{day: d(1), bytes: 960 * GBb}]});
    let r2 = await C.checkCap(env2, {fetch: W2.fetch, now: () => NOW});
    ok(r2.source === "meter" && r2.level === "new" && W2.set[0].p_level === "new" && /^meter/.test(W2.set[0].p_source) && W2.set[0].p_gb === 960, "Cloudflare's count past 950 GB: new calls are paused in the database");
    ok(/accountTag: "acc1"/.test(W2.gql[0]) && /date_geq: "2026-11-18", date_leq: "2026-12-18"/.test(W2.gql[0]), "... reading the account's last 31 days");
    W2 = cw({count: [{day: d(1), bytes: 860 * GBb}], callsUsageAdaptiveGroups: "error"});
    r2 = await C.checkCap(env2, {fetch: W2.fetch, now: () => NOW});
    ok(r2.source === "count" && r2.why === "meter_unreadable" && r2.level === "new" && W2.set[0].p_source === "count:meter_unreadable", "Cloudflare's count can't be read: the apps' own, paused from 850 GB");
    W2 = cw({count: [{day: d(1), bytes: 860 * GBb}], callsUsageAdaptiveGroups: [{day: d(1), bytes: 10 * GBb}]});
    r2 = await C.checkCap(env2, {fetch: W2.fetch, now: () => NOW});
    ok(r2.source === "count" && r2.why === "meter_low" && r2.level === "new", "Cloudflare's count sees far less than the apps did: the apps' own is used");
    W2 = cw({count: [{day: d(1), bytes: 100 * GBb}], callsUsageAdaptiveGroups: [{day: d(1), bytes: 400 * GBb}], callsTurnUsageAdaptiveGroups: [{day: d(1), bytes: 560 * GBb}]});
    r2 = await C.checkCap(env2, {fetch: W2.fetch, now: () => NOW});
    ok(r2.level === "new" && r2.gb === 960, "TURN's count is added to the SFU's (they share the free 1,000 GB)");
    W2 = cw({count: [], callsUsageAdaptiveGroups: [{day: d(1), bytes: 10 * GBb}], callsTurnUsageAdaptiveGroups: "error"});
    ok((await C.checkCap(env2, {fetch: W2.fetch, now: () => NOW})).source === "meter", "... and without TURN keys, TURN's count not being there doesn't matter");
    W2 = cw({count: [], callsUsageAdaptiveGroups: [{day: d(1), bytes: 10 * GBb}], callsTurnUsageAdaptiveGroups: "error"});
    ok((await C.checkCap(Object.assign({}, env2, {CALLS_TURN_KEY_ID: "k", CALLS_TURN_KEY_TOKEN: "t"}), {fetch: W2.fetch, now: () => NOW})).source === "count", "... but with TURN keys it does (the apps' own count instead)");
    W2 = cw({count: [{day: d(2), bytes: 100 * GBb}]});
    r2 = await C.checkCap(ENV, {fetch: W2.fetch, now: () => NOW});
    ok(r2.source === "count" && r2.why === "no_meter" && r2.level === "none" && W2.set[0].p_level === "none" && W2.set[0].p_until === null && W2.gql.length === 0, "without the analytics token: the apps' own count, and calls stay on under the line");
    eq(await C.checkCap({}, {fetch: W2.fetch}), null, "without the database it does nothing");
  }

  console.log(`calls-worker.test: ${n} checks passed`);
})().catch(e => { console.error(e); process.exit(1); });
