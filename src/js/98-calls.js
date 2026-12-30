/* ===== module: 98-calls.js ===== */
/* Group voice calls (VOICE-CALLS-PLAN.md). Talk with your group while you work, in any group (study or project), with things Discord
   can't do because it doesn't know your schoolwork:
   - Call Notes: off until someone asks, then each person says Include Me or Not Me for themselves. Each app sends only its own
     student's voice, in parts, to the Worker (cloudflare/ai-pro/src/calls.js), which transcribes it (never keeping the audio) and
     saves the line with their name. Live captions come from the same lines.
   - The recap: a summary, decisions, open questions and tasks, each task with the words it came from. "Add Tasks" puts them in the
     group's task lists (add_group_task), and each assignee answers Accept or Not Mine (call_task_answer). A study call's notes can
     become a note in the course, then cards (the Capture This Class chain, 99-lecture-chain.js).
   - Focus Together: while you're in Study Together in the same group (98-rooms.js), your mic mutes for the focus and opens on the break.
   - Catch Me Up: someone joining late gets a 3-line summary of the call so far.
   Audio: one Cloudflare Realtime SFU session a person, set up and checked by the Worker (calls.js), each mic published as
   "mic-<user id>" and pulled by everyone else in the call. On the web and the computer apps it's the browser's RTCPeerConnection; in
   the iPhone and Android apps it's the native call plugin (StudyboardNative.call, native-bridge.js section 14), which keeps talking with
   the screen locked and shows the call on the Lock Screen. Server: supabase-calls.sql. The pure part is between CALLS-START and
   CALLS-END and is unit tested in tests/calls.test.js. */
(() => {
  /* Connection (same as the groups module) */
  const stub = () => window.__sbGroupsStub || null;
  const cli = () => { const s = stub(); return s ? s.client : (sbActive() ? sb : null); };
  const me = () => { const s = stub(); return s ? s.user : sbUser; };
  const online = () => !!cli() && !!me();
  const myId = () => (me() || {}).id || "";
  const worker = () => window.__sbCallsWorker || AI_PRO;
  const token = async () => { const s = stub(); return s ? (s.token || "tok-" + myId()) : aiSessionToken(); };
  const native = () => window.StudyboardNative && window.StudyboardNative.call ? window.StudyboardNative.call : null;

/*CALLS-START*/
const CALLS = (() => {
  const WD = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], MO = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const at = ms => { const s = Math.max(0, Math.round((Number(ms) || 0) / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };
  const day = iso => { const d = new Date(iso); return isNaN(d) ? "" : `${WD[d.getDay()]}, ${MO[d.getMonth()]} ${d.getDate()}`; };
  const len = (a, b) => { const m = Math.max(1, Math.round((Date.parse(b) - Date.parse(a)) / 60000)); return isFinite(m) ? (m >= 60 ? `${Math.floor(m / 60)} hr ${m % 60 ? (m % 60) + " min" : ""}`.trim() : `${m} min`) : ""; };
  // Where you stand on a call's notes: "off" (notes are off), "ask" (on, and you haven't answered), "in" (Include Me), "out" (Not Me)
  function consent(call, consents, uid){
    if (!call || !call.notes_on) return "off";
    const c = (consents || []).find(x => x.user_id === uid);
    return !c ? "ask" : c.included ? "in" : "out";
  }
  // When to cut your voice into the next part for transcribing: after 4 s at a pause of 0.6 s, or at 15 s whatever (so captions and Tasks Heard follow soon after)
  const cutNow = (elapsedMs, quietMs) => elapsedMs >= 15000 || (elapsedMs >= 4000 && quietMs >= 600);
  // A part worth sending: someone spoke in it (some loud moments), not just room noise
  const voiced = (loudMs, partMs) => loudMs >= 400 && partMs >= 500;
  // Focus Together: "focus" while you're in Study Together in this group, "break" during its short break, else "none"
  function focus(rooms, gid, now){
    const m = rooms && rooms.mine;
    if (!m || m.gid !== gid) return "none";
    if (!m.done && now < m.endsAt) return "focus";
    if (m.moment && now < m.moment.endAt + 5 * 60000) return "break";
    return "none";
  }
  // The recap's tasks, ready for the Add Tasks sheet: ticked when sure enough and not already a task
  function taskRows(recap, members){
    const ids = new Set((members || []).map(m => m.id));
    return ((recap && recap.actionItems) || []).map((it, i) => ({i, key: String(it.key || ""), dismissed: !!it.dismissed, title: String(it.title || "").slice(0, 200), assignee: it.assignee && ids.has(it.assignee) ? it.assignee : "",
      due: /^\d{4}-\d{2}-\d{2}$/.test(it.due || "") ? it.due : "", evidence: String(it.evidence || ""), atMs: Number(it.atMs) || 0, matches: it.matchesTask || "",
      linked: it.taskId || "", answer: it.answer || "", on: !it.taskId && !it.matchesTask && !it.dismissed && (it.confidence == null || it.confidence >= 0.6)}));
  }
  // Who makes the list of tasks heard again while a project call goes on, so it's asked for once, not by everyone: whoever turned
  // on notes, while they're in the call; otherwise the person in the call whose id sorts first
  function driver(call, people){
    const ids = (people || []).filter(p => p.here && !p.removed).map(p => p.user_id).sort();
    if (!call || !ids.length) return "";
    return call.notes_by && ids.includes(call.notes_by) ? call.notes_by : ids[0];
  }
  // Time to make the list again: 2 new lines and a minute since the last one, or a last line on its own after two minutes
  // Tasks Heard checks again: soon after a line that sounds like a task ("I'll...", "can you...", "we need to..."), else about once a
  // minute while people talk (each check reads the whole call so far, so not after every line)
  const liveDue = (newLines, sinceMs, everyMs, cue) => { const e = everyMs || 60000; return (cue && newLines >= 1 && sinceMs >= e / 3) || (newLines >= 2 && sinceMs >= e) || (newLines >= 1 && sinceMs >= 2 * e); };
  const TASK_CUE = /\b(i(?:'|’)?ll|i will|i can|i could|i(?:'|’)?m (?:going to|gonna)|let me|can you|could you|will you|would you|we (?:need|have|should|must|gotta)|needs? to|has to|have to|by (?:monday|tuesday|wednesday|thursday|friday|saturday|sunday|tomorrow|tonight|next week)|due)\b/i;
  const taskCue = text => TASK_CUE.test(String(text || ""));
  // The tasks heard so far in a project call, for the panel: the ones still to decide first, set-aside ones left out
  function heard(recap, members){
    return taskRows(recap, members).filter(t => !t.dismissed && t.key).sort((a, b) => (a.linked ? 1 : 0) - (b.linked ? 1 : 0) || a.atMs - b.atMs);
  }
  // Where a project call's tasks go: the list picked last time, else the project's first list; "" when it has none yet
  function pickList(lists, saved){
    const open = (lists || []).filter(l => !l.archived);
    const l = open.find(x => x.id === saved) || open[0];
    return l ? l.id : "";
  }
  // What a task added from a call carries in its notes: where it came from, in the words that were said
  const taskNote = (row, started, speaker) => `From the call on ${day(started)}${speaker ? `, ${speaker}` : ""} at ${at(row.atMs)}${row.evidence ? `: “${String(row.evidence).slice(0, 200)}”` : ""}`;
  // The recap, as one group message (messages are at most 2000 characters)
  function chatText(recap, started, nTasks){
    const parts = [`📝 Notes from the call on ${day(started)}`];
    if (recap.summary) parts.push(recap.summary);
    if ((recap.decisions || []).length) parts.push("Decided: " + recap.decisions.slice(0, 5).join("; "));
    if ((recap.openQuestions || []).length) parts.push("Still open: " + recap.openQuestions.slice(0, 5).join("; "));
    if (nTasks) parts.push(`${nTasks} task${nTasks === 1 ? "" : "s"} added to the group's tasks.`);
    let t = parts.join("\n\n");
    if (t.length > 2000) t = t.slice(0, 1999) + "…";
    return t;
  }
  // Tasks from calls waiting for you to answer
  function waiting(recaps, uid){
    const out = [];
    (recaps || []).forEach(r => ((r.recap && r.recap.actionItems) || []).forEach((it, i) => {
      if (it.taskId && it.assignee === uid && it.answer === "waiting") out.push({call: r.call_id, i, task: it.taskId, title: it.title, due: it.due || "", started: r.started_at, evidence: it.evidence || ""});
    }));
    return out;
  }
  /* Quiz Together */
  const txt = (v, n) => String(v == null ? "" : v).replace(/\s+/g, " ").trim().slice(0, n);
  const mix = (a, rand) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  // The questions a group's shared deck or quiz can give: a card asks its front, with its back and up to 3 other cards' backs to pick
  // from; a quiz gives its one-answer questions (single choice, true or false) as they are
  function quizPool(item){
    const d = (item && item.data) || {};
    if (item && item.kind === "deck") {
      const cards = (Array.isArray(d.cards) ? d.cards : []).filter(c => c && !c.img && txt(c.front, 1000) && txt(c.back, 300));
      if (new Set(cards.map(c => txt(c.back, 300).toLowerCase())).size < 2) return [];
      return cards.map(c => ({id: String(c.id || "").slice(0, 60), kind: "card", stem: txt(c.front, 1000), answer: txt(c.back, 300), others: cards.filter(x => txt(x.back, 300).toLowerCase() !== txt(c.back, 300).toLowerCase()).map(x => txt(x.back, 300))}));
    }
    if (item && item.kind === "quiz") {
      return ((d.quiz && Array.isArray(d.quiz.questions)) ? d.quiz.questions : []).filter(q => q && (q.type === "single" || q.type === "truefalse") && Array.isArray(q.options) && q.options.length >= 2 && q.options.length <= 6
        && Array.isArray(q.correct) && q.correct.length === 1 && q.options[q.correct[0]] != null && txt(q.stem, 1000) && q.options.every(o => txt(o, 300)))
        .map(q => ({id: String(q.id || "").slice(0, 60), kind: "question", stem: txt(q.stem, 1000), options: q.options.map(o => txt(o, 300)), correct: q.correct[0], tf: q.type === "truefalse"}));
    }
    return [];
  }
  // n questions from the pool, shuffled; a card's answers are its own and up to 3 others, in a shuffled order
  function quizBuild(item, n, rand){
    rand = rand || Math.random;
    return mix(quizPool(item), rand).slice(0, Math.max(1, Math.min(20, n || 10))).map(q => {
      if (q.kind === "question") {
        if (q.tf) return {id: q.id, kind: q.kind, stem: q.stem, options: q.options, correct: q.correct, answer: q.options[q.correct]};
        const order = mix(q.options.map((_, i) => i), rand);
        return {id: q.id, kind: q.kind, stem: q.stem, options: order.map(i => q.options[i]), correct: order.indexOf(q.correct), answer: q.options[q.correct]};
      }
      const seen = new Set(), others = q.others.filter(o => !seen.has(o.toLowerCase()) && seen.add(o.toLowerCase()));
      const wrong = mix(others, rand).slice(0, 3), opts = mix([q.answer].concat(wrong), rand);
      return {id: q.id, kind: q.kind, stem: q.stem, options: opts, correct: opts.indexOf(q.answer), answer: q.answer};
    });
  }
  // How many of a quiz's questions were asked: ended early, the rest never were (at: the last one shown)
  const quizAsked = st => { const all = st && (st.total || (st.questions || []).length) || 0; return st && Number.isInteger(st.at) ? Math.min(all, st.at + 1) : all; };
  // What you missed in a finished quiz: the questions you got wrong or didn't answer, of the ones that were asked
  function quizMissed(st){
    if (!st || st.phase !== "done" || !Array.isArray(st.questions)) return [];
    const mine = new Map((st.mine || []).map(a => [a.q, a])), asked = quizAsked(Object.assign({}, st, {total: st.questions.length}));
    return st.questions.map((q, i) => Object.assign({i}, q)).filter(q => { const a = mine.get(q.i); return q.i < asked && (!a || a.correct === false); });
  }
  /* Quiet calls: while you're quiet, your mic sends (almost) nothing, and no word is cut off.
     Opus codes your mic every 20 ms as always; the app picks which of those frames go out (an RTCRtpScriptTransform on your mic's
     sender). A voice detector in the audio thread (an AudioWorklet) looks at each 10 ms of your mic, after the browser's noise
     suppression, against the quietest your room has been in the last 2 s: 9 dB over that, or louder than -45 dBFS, is a voice. So a
     soft "s", a whisper or a word fading out all count (Opus's own silence detection, DTX, cut up to 140 ms off quiet starts in tests,
     which is why it isn't used). Frames go out while there was a voice in the last 0.6 s, so a pause between words never stops them,
     and the 2 frames before a voice starts go out with it, so the listener's decoder has settled by its first sound. In a long quiet,
     one frame every 0.5 s keeps the connection warm. And it fails open, never shut: when the detector hasn't been heard from for 1 s
     (it stopped, or the page's audio was suspended), every frame goes out. Tested end to end in tests/calls-dtx.e2e.js. */
  const QUIET = {hang: 600, pre: 2, beat: 500, stale: 1000, warm: 1500, margin: 9, loud: -45, least: -80, floorMs: 2000};
  // The voice detector: each 10 ms loudness (dBFS) in, voice (true) or not out. For its first 'warm' ms it learns the room (voice).
  function voice(opts){
    const o = Object.assign({}, QUIET, opts), n = Math.round(o.floorMs / 100), mins = [];
    let cur = Infinity, k = 0, t = 0;
    return db => {
      t += 10;
      // the room: the quietest 10 ms in each 100 ms, over the last floorMs
      cur = Math.min(cur, db);
      if (++k === 10) { mins.push(cur); if (mins.length > n) mins.shift(); cur = Infinity; k = 0; }
      const floor = Math.min(cur, ...mins);
      return t <= o.warm || db > o.loud || (db > o.least && db > floor + o.margin);
    };
  }
  // The gate: what the detector said (hear) and each frame Opus made (frame), to the frames to send now, in order
  function gate(opts){
    const o = Object.assign({}, QUIET, opts), held = [];
    let said = -Infinity, heard = -Infinity, beat = -Infinity, start = null;
    return {
      hear(now, v){ heard = now; if (v) said = now; },
      frame(now, f){
        if (start == null) start = now;
        if (now - start < o.warm || now - heard > o.stale || now - said < o.hang) { const out = held.splice(0, held.length); out.push(f); beat = now; return out; }
        held.push(f); if (held.length > o.pre) held.shift();
        if (now - beat >= o.beat) { beat = now; held.length = 0; return [f]; }
        return [];
      }
    };
  }
  // In the AudioWorklet (with QUIET and voice() put before it): your mic's loudness every 10 ms, to the gate's worker as 1 (voice) or
  // 0 (none: sent every 100 ms, so the worker knows the detector is still going)
  function voiceProc(){
    registerProcessor("sb-voice", class extends AudioWorkletProcessor {
      constructor(o){ super(); this.n = Math.round(sampleRate / 100); this.s = 0; this.k = 0; this.b = 0; this.sent = -99; this.v = voice(o.processorOptions); this.out = null;
        this.port.onmessage = e => { if (e.data && e.data.port) this.out = e.data.port; }; }
      process(ins){
        const ch = ins[0] && ins[0][0]; if (!ch) return true;
        for (let i = 0; i < ch.length; i++) {
          this.s += ch[i] * ch[i];
          if (++this.k < this.n) continue;
          const v = this.v(10 * Math.log10(this.s / this.n + 1e-13)); this.s = 0; this.k = 0; this.b++;
          if (this.out && (v || this.b - this.sent >= 10)) { this.sent = this.b; this.out.postMessage(v ? 1 : 0); }
        }
        return true;
      }
    });
  }
  // In the gate's worker (with QUIET and gate() put before it): each frame of your mic, sent or held back. A mistake sends the frame.
  function gateProc(){
    self.onrtctransform = e => {
      const t = e.transformer, o = t.options || {}, g = gate(o.quiet);
      if (o.port) o.port.onmessage = m => g.hear(performance.now(), m.data === 1);
      t.readable.pipeThrough(new TransformStream({transform(f, c){
        let out; try { out = g.frame(performance.now(), f); } catch(err) { out = [f]; }
        for (const x of out) c.enqueue(x);
      }})).pipeTo(t.writable).catch(() => {});
    };
  }
  // Get the gate ready for your mic (the browser's call; the phones' native calls send every frame): the detector running, the worker
  // loaded. Then attach(sender) puts it on your mic's sender, straight after the sender is made (Chrome ignores a transform put on an
  // audio sender later than that), and returns what takes it off again. Null where this browser can't: every frame goes out, as before.
  const LIVE_GATES = new Set();
  async function quietGate(stream, ctx, opts){
    if (!stream || !ctx || !ctx.audioWorklet || typeof RTCRtpScriptTransform === "undefined" || typeof AudioWorkletNode === "undefined") return null;
    const q = Object.assign({}, QUIET, opts);
    const head = `const QUIET = ${JSON.stringify(q)};\nconst voice = ${voice};\nconst gate = ${gate};\n`;
    const urls = [voiceProc, gateProc].map(f => URL.createObjectURL(new Blob([head + `(${f})();\n`], {type: "text/javascript"})));
    // the gate holds on to its parts while it's on (else the browser may collect them, and the gate would fail open)
    const parts = {}; LIVE_GATES.add(parts);
    const off = () => {
      LIVE_GATES.delete(parts);
      try { if (parts.sender) parts.sender.transform = null; } catch(e) {}
      try { parts.src && parts.src.disconnect(); } catch(e) {} try { parts.node && parts.node.port.close(); } catch(e) {} try { parts.worker && parts.worker.terminate(); } catch(e) {}
    };
    try {
      await ctx.audioWorklet.addModule(urls[0]);
      parts.node = new AudioWorkletNode(ctx, "sb-voice", {numberOfInputs: 1, numberOfOutputs: 0, processorOptions: q});
      parts.src = ctx.createMediaStreamSource(stream); parts.src.connect(parts.node);
      parts.worker = new Worker(urls[1]);
      parts.ch = new MessageChannel();
      parts.node.port.postMessage({port: parts.ch.port1}, [parts.ch.port1]);
    } catch(e) { off(); return null; }
    finally { setTimeout(() => urls.forEach(u => URL.revokeObjectURL(u)), 30000); }
    return {
      attach(sender){
        try { sender.transform = new RTCRtpScriptTransform(parts.worker, {port: parts.ch.port2, quiet: q}, [parts.ch.port2]); parts.sender = sender; return off; }
        catch(e) { off(); return null; }
      },
      off
    };
  }
  /* Feedback (the screech): two phones or computers in the same call close together, or a loudspeaker turned right up, and each
     mic picks up the other's speaker until the sound goes round and round as a howl. Echo cancelling only takes out a device's own
     speaker, so nothing else stops it. A howl is one note, louder and louder: nearly all of the mic's sound in one narrow band,
     staying on the same pitch. Speech spreads over many harmonics and moves, so it never looks like that for a whole second.
     howl() takes the mic's spectrum (an AnalyserNode's getFloatFrequencyData: dB per bin, 0 to half the sample rate) a few times a
     second and says true once it has looked like a howl for 'reads' looks in a row. */
  // the language a part is in, for the speech-to-text: the device's (two letters), English when it isn't one
  const langOf = l => { const m = /^([a-z]{2})(?:[-_]|$)/i.exec(String(l || "")); return m ? m[1].toLowerCase() : "en"; };
  const HOWL = {reads: 4, share: 0.8, loud: -45, lo: 200, hi: 8000, drift: 2};
  function howl(opts){
    const o = Object.assign({}, HOWL, opts);
    let run = 0, last = -99;
    return (db, rate) => {
      const N = db.length, hz = rate / 2 / N, a = Math.max(1, Math.floor(o.lo / hz)), b = Math.min(N - 1, Math.ceil(o.hi / hz));
      let tot = 0, k = -1, top = -Infinity; const p = new Float64Array(N);
      for (let i = a; i <= b; i++) { const x = db[i]; p[i] = x > -200 && isFinite(x) ? Math.pow(10, x / 10) : 0; tot += p[i]; if (x > top) { top = x; k = i; } }
      let near = 0; for (let i = Math.max(a, k - 2); i <= Math.min(b, k + 2); i++) near += p[i];
      const tone = k >= 0 && top > o.loud && tot > 0 && near / tot >= o.share;
      run = tone && (run === 0 || Math.abs(k - last) <= o.drift) ? run + 1 : tone ? 1 : 0; last = k;
      return run >= o.reads;
    };
  }
  return {at, day, len, consent, cutNow, voiced, focus, taskRows, taskNote, chatText, waiting, driver, liveDue, heard, pickList, quizPool, quizBuild, quizMissed, quizAsked, QUIET, voice, gate, quietGate, HOWL, howl, langOf, taskCue};
})();
/*CALLS-END*/

  const ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 14v-2a8 8 0 0 1 16 0v2"/><rect x="3" y="14" width="4.5" height="6" rx="1.6"/><rect x="16.5" y="14" width="4.5" height="6" rx="1.6"/></svg>';
  const MIC = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/></svg>';
  const MICOFF = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 9.3V6a3 3 0 0 0-5.7-1.3M9 9v2a3 3 0 0 0 4.6 2.5M18.5 11a6.5 6.5 0 0 1-1 3.4M5.5 11a6.5 6.5 0 0 0 10 5.5M12 17.5V21M3 3l18 18"/></svg>';
  const LEAVE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 13.5c4.7-4.7 12.3-4.7 17 0l-2.3 2.3a1 1 0 0 1-1.3.1l-2-1.5a1 1 0 0 1-.4-.8v-2a11 11 0 0 0-5 0v2a1 1 0 0 1-.4.8l-2 1.5a1 1 0 0 1-1.3-.1z"/></svg>';
  const NOTE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M8 13h8M8 17h5"/></svg>';
  const QUIZ = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M9.6 9.3a2.5 2.5 0 0 1 4.8.9c0 1.6-2.4 2.1-2.4 3.6M12 17.2h.01"/></svg>';
  const ASK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/></svg>';
  const BOARD = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="13" rx="2"/><path d="M12 17v3M8 21h8M7 13l3-3 2 2 4-4"/></svg>';
  const CC = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="M10.5 10.2a2.2 2.2 0 1 0 0 3.6M17 10.2a2.2 2.2 0 1 0 0 3.6"/></svg>';

  function cErr(e){
    const m = String((e && (e.message || e.error_description || e.details)) || e || ""), code = String((e && e.code) || "");
    if (/fetch|network|Load failed|timed? ?out/i.test(m)) return new Error("Couldn't reach Studyboard. Check your internet connection and try again.");
    if (["42P01", "42883", "PGRST202", "PGRST205", "PGRST200"].includes(code) || /does not exist|Could not find the (function|table)|schema cache/i.test(m))
      return Object.assign(new Error(srvSetup("Group calls", "calls.sql")), {setup: true});
    const k = m.match(/SB_CALL_([A-Z_]+):\s*([\s\S]*)$/);
    if (k) return Object.assign(new Error(k[2].trim()), {kind: k[1]});
    if (/Sign in first|JWT|not authenticated/i.test(m)) return new Error("Sign in to Studyboard first, then try again.");
    if (code === "42501" || /row-level security|permission denied/i.test(m)) return new Error("You don't have permission to do that in this group.");
    return new Error(m.replace(/^SB_[A-Z0-9_]+:\s*/, "").slice(0, 160) || "Something went wrong. Try again.");
  }
  const q = async p => { let r; try { r = await p; } catch(e) { throw cErr(e); } if (r && r.error) throw cErr(r.error); return r ? r.data : null; };
  let noRx = false;
  const withRx = (rx, go) => rx == null || noRx ? go(null) : go(rx).catch(e => { if (!e.setup) throw e; noRx = true; return go(null); });
  const api = {
    live: gid => q(cli().from("group_calls").select("*").eq("group_id", gid).eq("status", "live").maybeSingle()),
    call: id => q(cli().from("group_calls").select("*").eq("id", id).maybeSingle()),
    people: id => q(cli().from("call_people").select("user_id,display_name,here,muted,removed,joined_at").eq("call_id", id)),
    consents: id => q(cli().from("call_consents").select("user_id,included").eq("call_id", id)),
    recaps: gid => q(cli().from("call_recaps").select("*").eq("group_id", gid).order("started_at", {ascending: false}).limit(6)),
    recap: id => q(cli().from("call_recaps").select("*").eq("call_id", id).maybeSingle()),
    info: gid => q(cli().rpc("call_group_info", {p_group: gid})),
    noted: gid => q(cli().from("group_calls").select("id,started_at,ended_at,status,notes_at").eq("group_id", gid).eq("status", "ended").order("started_at", {ascending: false}).limit(6)),
    lines: id => q(cli().from("call_segments").select("user_id,speaker_name,start_ms,end_ms,text").eq("call_id", id).order("start_ms", {ascending: true})),
    start: gid => q(cli().rpc("call_start", {p_group: gid})),
    join: id => q(cli().rpc("call_join", {p_call: id})),
    // rx: call data received since the last ping (an older database without it: asked without it, from then on)
    leave: (id, rx) => withRx(rx, r => q(cli().rpc("call_leave", r == null ? {p_call: id} : {p_call: id, p_rx: r}))),
    ping: (id, muted, rx) => withRx(rx, r => q(cli().rpc("call_ping", r == null ? {p_call: id, p_muted: muted} : {p_call: id, p_muted: muted, p_rx: r}))),
    end: id => q(cli().rpc("call_end", {p_call: id})),
    remove: (id, who) => q(cli().rpc("call_remove", {p_call: id, p_user: who})),
    notes: (id, on) => q(cli().rpc("call_set_notes", {p_call: id, p_on: on})),
    consent: (id, inc) => q(cli().rpc("call_consent", {p_call: id, p_included: inc})),
    dropLines: id => q(cli().rpc("call_delete_my_lines", {p_call: id})),
    blocked: id => q(cli().rpc("call_blocked_here", {p_call: id})),
    answer: (id, task, yes) => q(cli().rpc("call_task_answer", {p_call: id, p_task: task, p_accept: yes})),
    link: (id, key, task) => q(cli().rpc("call_task_link", {p_call: id, p_key: key, p_task: task})),
    dismiss: (id, key, yes) => q(cli().rpc("call_task_dismiss", {p_call: id, p_key: key, p_dismissed: yes})),
    lists: gid => q(cli().from("group_task_lists").select("id,title,archived,created_at").eq("group_id", gid).order("created_at", {ascending: true})),
    newList: (gid, title, course) => q(cli().rpc("create_task_list", {p_group: gid, p_title: title, p_course: course})),
    addTask: (list, title, who, due, notes) => q(cli().rpc("add_group_task", {p_list: list, p_title: title, p_assignee: who || null, p_due: due || null, p_notes: notes, p_priority: null})),
    updTask: (id, patch) => q(cli().rpc("update_group_task", {p_task: id, p_patch: patch})),
    quizState: id => q(cli().rpc("call_quiz_state", {p_call: id})),
    quizStart: (id, item, title, qs) => q(cli().rpc("call_quiz_start", {p_call: id, p_item: item, p_title: title, p_questions: qs})),
    quizAnswer: (z, i, c) => q(cli().rpc("call_quiz_answer", {p_quiz: z, p_q: i, p_choice: c})),
    quizStep: (z, at, step) => q(cli().rpc("call_quiz_step", {p_quiz: z, p_at: at, p_step: step})),
    share: (id, kind, bid) => q(cli().rpc("call_share", {p_call: id, p_kind: kind, p_id: bid})),
    items: gid => q(cli().from("group_items").select("id,kind,title,data,user_id,ref_id").eq("group_id", gid)),
    item: id => q(cli().from("group_items").select("id,kind,title,user_id,ref_id").eq("id", id).maybeSingle()),
    post: (gid, body) => q(cli().from("group_messages").insert({group_id: gid, body}).select().single())
  };
  // Your time zone, so "tomorrow" said in an evening call is worked out from your day (the Worker's clock is in UTC)
  const tzQ = () => "&tz=" + new Date().getTimezoneOffset();
  // The Worker's call routes
  async function wk(path, callId, body, extra){
    const tok = await token();
    if (!tok) throw new Error("Sign in to Studyboard first, then try again.");
    const sep = path.includes("?") ? "&" : "?";
    const opts = {method: "POST", headers: Object.assign({Authorization: "Bearer " + tok}, body instanceof Blob ? {"Content-Type": (body.type || "audio/webm").split(";")[0]} : {"Content-Type": "application/json"}),
      body: body instanceof Blob ? body : JSON.stringify(body || {}), cache: "no-store"};
    let res;
    try { res = await fetchT(`${worker()}/v1/call/${path}${callId === null ? "" : `${sep}call=${encodeURIComponent(callId)}`}${extra || ""}`, opts, body instanceof Blob ? 90000 : 30000); }
    catch(e) { throw new Error("Couldn't reach Studyboard. Check your internet connection and try again."); }
    const j = await res.json().catch(() => ({}));
    if (!res.ok) {
      const msg = {off: "Group calls aren't switched on yet.", removed: "You were removed from this call.", not_in_call: "You're not in this call anymore.", not_member: "That call isn't in one of your groups.",
        blocked: "You can't join calls in this group.", moved: "You joined this call on another device.", rate: "That's a lot for one hour. Try again a little later.", empty: "Nobody's words are in the notes yet.", auth: "Sign in to Studyboard first, then try again.", notes_off: "Notes are off.", not_included: "You said Not Me for this call's notes.",
        limit: "You've asked your calls as many questions as you can today. Try again tomorrow."}[j.error];
      throw Object.assign(new Error(msg || "Studyboard's call server is busy. Try again in a minute."), {code: j.error || "busy", status: res.status});
    }
    return j;
  }

  /* ---------- State ---------- */
  const C = {uid: undefined, pageGid: null, calls: {}, people: {}, consents: {}, recaps: {}, noted: {}, info: {}, loaded: {}, loading: {}, err: {}, setup: false,
    cur: null, busy: false, caps: [], pick: {}, lists: {}, listPick: {}, quiz: {}, quizHide: {}, capsOn: true, speaking: new Set(), focusMuted: false, ch: null, chGid: null, tickT: 0, pingT: 0, levelT: 0};
  const ts = x => { const t = Date.parse(x || ""); return isNaN(t) ? 0 : t; };
  const ls = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch(e) {} return null; };
  const inCall = gid => !!C.cur && (!gid || C.cur.gid === gid);
  const groupName = gid => { try { const g = (window.SBGROUPS && SBGROUPS.share && SBGROUPS.share.groups ? SBGROUPS.share.groups() : []).find(x => x.id === gid); return g ? g.name : ""; } catch(e) { return ""; } };
  const members = gid => { try { return window.SBGROUPS ? SBGROUPS.share.members(gid) : []; } catch(e) { return []; } };
  const nameOf = (gid, id) => { const p = (C.people[C.calls[gid] && C.calls[gid].id] || []).find(x => x.user_id === id); if (p && p.display_name) return p.display_name; const m = members(gid).find(x => x.id === id); return m ? m.name : "Someone"; };
  const face = (gid, id, name, px) => { try { if (window.SBGROUPS && SBGROUPS.share.avatar) return `<span class="vcall-face" style="--px:${px}px">${SBGROUPS.share.avatar(gid, id, name)}</span>`; } catch(e) {} return `<span class="vcall-face vcall-ini" style="--px:${px}px">${esc((name || "?").slice(0, 1).toUpperCase())}</span>`; };
  const groupOf = gid => { try { return (window.SBGROUPS && SBGROUPS.share && SBGROUPS.share.groups ? SBGROUPS.share.groups() : []).find(x => x.id === gid) || null; } catch(e) { return null; } };
  const isProject = gid => { const g = groupOf(gid); return !!g && g.kind === "project"; };
  const here = gid => { const c = C.calls[gid]; return c ? (C.people[c.id] || []).filter(p => p.here && !p.removed) : []; };

  // Are calls switched on (the Worker has its SFU settings)? Until it says so, the group page offers no Start a Call.
  // Unknown (offline) counts as on: the error then says what's wrong.
  function checkService(){
    if (C.svc !== undefined || C.svcAsk) return;
    C.svcAsk = true;
    fetchT(worker() + "/v1/call/status", {cache: "no-store"}, 8000).then(r => r.json()).then(j => { C.svc = !!(j && j.on); C.ask = !!(j && j.ask); draw(); }).catch(() => {}).then(() => { C.svcAsk = false; });
  }
  async function loadGroup(gid, force){
    checkService();
    if (!online() || !gid || (C.loading[gid] && !force)) return;
    C.loading[gid] = true;
    try {
      const call = await api.live(gid);
      C.calls[gid] = call || null;
      if (call) { const [ps, cs] = await Promise.all([api.people(call.id), api.consents(call.id)]); C.people[call.id] = ps || []; C.consents[call.id] = cs || []; }
      const [rs, ns, inf] = await Promise.all([api.recaps(gid).catch(() => []), api.noted(gid).catch(() => []), api.info(gid).catch(() => null)]);
      C.recaps[gid] = rs || []; C.noted[gid] = (ns || []).filter(c => c.notes_at);
      if (inf) C.info[gid] = inf;
      C.err[gid] = ""; C.loaded[gid] = true; C.setup = false;
      if (inCall(gid)) { syncMine(); if (call) loadQuiz(call.id); }
    } catch(e) { if (e.setup) C.setup = true; else C.err[gid] = e.message; C.loaded[gid] = true; }
    C.loading[gid] = false;
    draw();
  }
  // Calls paused (the Worker keeps them free: supabase-calls.sql call_pause): 'new' (no new calls or joins) or 'all'
  const pausedOf = gid => { const i = C.info[gid]; return i && (i.paused === "new" || i.paused === "all") ? i.paused : ""; };
  const pausedText = gid => { const u = C.info[gid] && Date.parse(C.info[gid].paused_until || "");
    return "This month's free call time is used up." + (u ? ` Calls are back on ${new Date(u).toLocaleDateString(undefined, {month: "long", day: "numeric"})}.` : " They'll be back soon."); };
  const overLimit = m => { const i = C.info[m.gid]; return !!(i && i.max_minutes && m.startedAt && Date.now() - ts(m.startedAt) >= i.max_minutes * 60000 - 60000); };
  // What the server says about the call you're in: ended, removed, notes turned on
  function syncMine(){
    const m = C.cur; if (!m) return;
    const call = C.calls[m.gid];
    if (!call || call.id !== m.id) { if (call === null || (call && call.id !== m.id)) hangUp(pausedOf(m.gid) === "all" ? "Calls are paused for now. " + pausedText(m.gid) : overLimit(m) ? `The call reached its ${Math.round(C.info[m.gid].max_minutes / 60)}-hour limit. Start a new one any time.` : groupOf(m.gid) ? "The call has ended." : "You're no longer in this group, so you've left its call.", true); return; }
    const mine = (C.people[call.id] || []).find(p => p.user_id === myId());
    if (mine && mine.removed) { hangUp("You were removed from the call.", true); return; }
    // after 2 minutes without a ping (the phone slept, the network dropped) the server takes you out: others can't hear you now
    if ((!mine || !mine.here) && Date.now() - m.joinedAt > 20000) { dropped("You were disconnected from the call."); return; }
    if (call.notes_on && !m.notesOn) { m.notesOn = true; if (CALLS.consent(call, C.consents[call.id], myId()) === "ask") consentSheet(); }
    if (!call.notes_on && m.notesOn) { m.notesOn = false; }
    noticeShown(m.gid, call);
    applyNotes();
    T && T.pullAll();
  }

  /* ---------- The call's live channel: nudges to read again, and captions ---------- */
  function connect(gid){
    const c = cli(); if (!c || C.chGid === gid) return;
    disconnect();
    try {
      const ch = c.channel("sbcall:" + gid, {config: {private: true, broadcast: {self: false, ack: false}}});
      ch.on("broadcast", {event: "nudge"}, () => { if (C.ch === ch) loadSoon(gid); });
      ch.on("broadcast", {event: "cap"}, m => { if (C.ch === ch) addCap(m && m.payload); });
      ch.on("broadcast", {event: "quiz"}, () => { if (C.ch === ch && C.cur) loadQuiz(C.cur.id); });
      // connected, or connected again after a drop: a call may have started or ended while nobody was telling this device
      ch.subscribe && ch.subscribe(st => { if (st === "SUBSCRIBED" && C.ch === ch) peek(gid); });
      C.ch = ch; C.chGid = gid;
    } catch(e) { C.ch = null; C.chGid = null; }
  }
  function disconnect(){ if (C.ch) { try { cli() && cli().removeChannel(C.ch); } catch(e) {} } C.ch = null; C.chGid = null; }
  function send(event, payload){ try { if (C.ch && C.ch.send) C.ch.send({type: "broadcast", event, payload: payload || {}}); } catch(e) {} }
  const nudge = () => send("nudge", {by: myId()});
  // One small question first, so opening a group with no call going on doesn't read everything twice
  async function peek(gid){
    if (!online() || !gid) return;
    try { const call = await api.live(gid); if (call || C.calls[gid]) loadGroup(gid, true); } catch(e) {}
  }
  let loadT = 0;
  function loadSoon(gid){ clearTimeout(loadT); loadT = setTimeout(() => loadGroup(gid, true), 250); }

  /* ---------- Audio: the peer (the browser's, or the phone's native one) and the SFU ---------- */
  function browserPeer(){
    let pc = null, stream = null, track = null, tx = null, ctx = null, an = null, buf = null, spec = null, shut = false, gateOff = null; const howls = CALLS.howl(); const rxSeen = new Map(); let rxAll = 0;
    const audios = new Map(), handlers = [];
    const box = () => { let b = $("#vcallAudio"); if (!b) { b = document.createElement("div"); b.id = "vcallAudio"; b.hidden = true; document.body.appendChild(b); } return b; };
    return {
      kind: "browser",
      onEvent: fn => handlers.push(fn),
      async open(ice){
        try { stream = await navigator.mediaDevices.getUserMedia({audio: {echoCancellation: true, noiseSuppression: true, autoGainControl: true}}); }
        catch(e) { return false; }
        // left while the browser asked for the mic: let it go again
        if (shut) { try { stream.getTracks().forEach(t => t.stop()); } catch(e) {} stream = null; return false; }
        track = stream.getAudioTracks()[0];
        pc = new RTCPeerConnection({iceServers: ice, bundlePolicy: "max-bundle"});
        if (window.__SB_TEST) window.__sbCallPc = pc;
        pc.ontrack = e => {
          const mid = e.transceiver && e.transceiver.mid; if (!mid) return;
          let a = audios.get(mid);
          if (!a) { const el = document.createElement("audio"); el.autoplay = true; el.dataset.mid = mid; box().appendChild(el); a = {el}; audios.set(mid, a); }
          a.el.srcObject = new MediaStream([e.track]); const p = a.el.play(); if (p && p.catch) p.catch(() => {});
        };
        pc.onconnectionstatechange = () => handlers.forEach(f => f({type: "state", state: pc.connectionState}));
        try { ctx = new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state === "suspended" && ctx.resume) ctx.resume().catch(() => {}); an = ctx.createAnalyser(); an.fftSize = 1024; an.smoothingTimeConstant = 0; ctx.createMediaStreamSource(stream).connect(an); buf = new Float32Array(an.fftSize); spec = new Float32Array(an.frequencyBinCount); } catch(e) { an = null; }
        return true;
      },
      async addMic(){
        // quiet calls: while you're quiet, (almost) nothing is sent (CALLS.quietGate). Where it can't run, every frame goes out.
        let g = null;
        if (ctx) { try { g = await CALLS.quietGate(stream, ctx, window.__SB_TEST && window.__sbQuiet); } catch(e) { g = null; } }
        if (shut || !pc) { if (g) g.off(); return false; }
        tx = pc.addTransceiver(track, {direction: "sendonly"});
        gateOff = g ? g.attach(tx.sender) : null;
        if (window.__SB_TEST) window.__sbCallGate = !!gateOff;
        return true;
      },
      createOffer: async () => { const d = await pc.createOffer(); return {type: d.type, sdp: d.sdp}; },
      createAnswer: async () => { const d = await pc.createAnswer(); return {type: d.type, sdp: d.sdp}; },
      setLocal: async d => { await pc.setLocalDescription(d); return true; },
      setRemote: async d => { await pc.setRemoteDescription(d); return true; },
      micMid: async () => tx ? tx.mid : null,
      mute: async on => { if (track) track.enabled = !on; return true; },
      volume: async (mid, v) => { const a = audios.get(mid); if (a) a.el.volume = Math.max(0, Math.min(1, v)); return true; },
      async levels(){
        const out = {me: 0, mids: {}};
        if (an && track && track.enabled) { an.getFloatTimeDomainData(buf); let s = 0; for (let i = 0; i < buf.length; i++) s += buf[i] * buf[i]; out.me = Math.min(1, Math.sqrt(s / buf.length) * 4);
          an.getFloatFrequencyData(spec); out.howl = howls(spec, ctx.sampleRate) || !!(window.__SB_TEST && window.__sbHowl); }
        // and all the call data received so far (what Cloudflare bills for: calls stay free, supabase-calls.sql call_usage): every
        // connection's bytes plus 48 bytes of IP and UDP headers a packet, added up as they grow (a connection gone keeps its count)
        try { (await pc.getStats()).forEach(r => {
          if (r.type === "inbound-rtp" && r.kind === "audio" && r.mid != null && typeof r.audioLevel === "number") out.mids[r.mid] = r.audioLevel;
          if (r.type === "candidate-pair" && typeof r.bytesReceived === "number") { const v = r.bytesReceived + 48 * (r.packetsReceived || 0), was = rxSeen.get(r.id) || 0; if (v > was) { rxAll += v - was; rxSeen.set(r.id, v); } }
        }); out.rx = rxAll; } catch(e) {}
        return out;
      },
      micTrack: () => track,
      dropMid: async mid => { const a = audios.get(mid); if (a) { try { a.el.srcObject = null; a.el.remove(); } catch(e) {} audios.delete(mid); } return true; },
      notes: async () => false,   // the browser records the notes itself (Recorder below)
      status: async () => true,
      async close(){ shut = true; try { gateOff && gateOff(); } catch(e) {} gateOff = null; try { pc && pc.close(); } catch(e) {} try { stream && stream.getTracks().forEach(t => t.stop()); } catch(e) {} try { ctx && ctx.close(); } catch(e) {} audios.forEach(a => { try { a.el.remove(); } catch(e) {} }); audios.clear(); pc = null; return true; }
    };
  }
  // the plugin's events reach whichever call is going on (one listener for the app's life: each call would add another)
  let nativeTo = null, nativeHooked = false;
  function nativePeer(N){
    if (!nativeHooked) { nativeHooked = true; N.onEvent(e => { if (nativeTo) nativeTo(e); }); }
    return {
      kind: "native",
      onEvent: fn => { nativeTo = fn; },
      open: (ice, title) => N.open({iceServers: ice, title: title || ""}),
      addMic: () => N.addMic(), createOffer: () => N.createOffer(), createAnswer: () => N.createAnswer(),
      setLocal: d => N.setLocal(d), setRemote: d => N.setRemote(d), micMid: () => N.micMid(),
      mute: on => N.mute(!!on), volume: (mid, v) => N.volume({mid, v}),
      levels: async () => (await N.levels()) || {me: 0, mids: {}},
      micTrack: () => null,
      dropMid: mid => N.volume({mid, v: 0}),
      notes: on => N.notes(!!on), status: s => N.status(s), close: () => N.close()
    };
  }
  // One SFU session for you in this call. Every change to it waits for the one before (the SFU wants them one at a time).
  function transport(call, peer){
    let chain = Promise.resolve(), session = null, trackName = "", closed = false, ready = false;   // ready: your mic is published
    const mids = new Map();   // mid -> user id (the mics you listen to)
    const byUser = new Map(); // user id -> {sid, mid}
    const failed = new Map(); // user id -> when to try again
    const one = fn => (chain = chain.then(() => closed ? null : fn()).catch(e => { if (closed) return; if (e && e.code === "moved") { closed = true; hangUp(e.message, true); return; } console.warn("call:", e && e.message); }));
    const sfu = (op, body) => wk("sfu?op=" + op + (session ? "&sid=" + encodeURIComponent(session) : ""), call.id, body);
    async function settle(r){
      // the SFU made an offer (it adds or takes away a track): answer it
      if (r && r.requiresImmediateRenegotiation && r.sessionDescription && r.sessionDescription.type === "offer") {
        if (!(await peer.setRemote(r.sessionDescription))) throw new Error("setRemote");
        const ans = await peer.createAnswer(); if (!ans || !(await peer.setLocal(ans))) throw new Error("answer");
        await sfu("renegotiate", {sessionDescription: ans});
      }
    }
    const api = {
      async start(title){
        const s = await wk("session", call.id, {});
        session = s.sessionId; trackName = s.trackName;
        if (!(await peer.open(s.iceServers || [], title))) throw Object.assign(new Error("Studyboard needs the microphone for calls. Allow it in your settings, then try again."), {code: "mic"});
        // publishing your mic is the join itself: if it fails, the join fails (and says so) instead of leaving you in a call nobody hears
        const pub = (async () => {
          await peer.addMic();
          const offer = await peer.createOffer(); if (!offer || !(await peer.setLocal(offer))) throw new Error("offer");
          const mid = await peer.micMid();
          const r = await sfu("push", {sessionDescription: offer, tracks: [{location: "local", mid, trackName}]});
          if (!r.sessionDescription || !(await peer.setRemote(r.sessionDescription))) throw new Error("answer");
        })();
        chain = pub.catch(() => {});
        try { await pub; ready = true; }
        catch(e) { throw e && e.code ? e : Object.assign(new Error("Couldn't connect your microphone to the call. Try joining again."), {code: "publish"}); }
        return api;
      },
      // listen to everyone in the call you aren't listening to yet; stop listening to anyone who left
      // (not while the browser still asks for the mic: there's no connection yet, and joinCall does this once there is)
      pullAll: () => one(async () => {
        if (!session || !ready) return;
        const j = await wk("peers", call.id, {});
        const peers = (j.peers || []).filter(p => p.user !== myId());
        const want = new Map(peers.map(p => [p.user, p]));
        const gone = [...byUser.keys()].filter(u => !want.has(u) || want.get(u).sessionId !== byUser.get(u).sid);
        if (gone.length) {
          const tracks = gone.map(u => ({mid: byUser.get(u).mid}));
          gone.forEach(u => { const x = byUser.get(u); mids.delete(x.mid); byUser.delete(u); peer.dropMid(x.mid); });
          await settle(await sfu("close", {tracks, force: true}).catch(() => null));
        }
        const now = Date.now();
        const add = peers.filter(p => !byUser.has(p.user) && !(failed.get(p.user) > now));
        if (!add.length) return;
        const r = await sfu("pull", {tracks: add.map(p => ({location: "remote", sessionId: p.sessionId, trackName: p.trackName}))});
        await settle(r);
        (r.tracks || []).forEach(t => {
          const p = add.find(x => x.sessionId === t.sessionId && x.trackName === t.trackName); if (!p) return;
          // not published yet (they're still joining): try again shortly
          if (t.errorCode || !t.mid) { failed.set(p.user, now + 2500); setTimeout(() => api.pullAll(), 2600); return; }
          mids.set(String(t.mid), p.user); byUser.set(p.user, {sid: p.sessionId, mid: String(t.mid)}); failed.delete(p.user);
        });
      }),
      who: mid => mids.get(String(mid)),
      listening: () => [...byUser.keys()],
      close(){ closed = true; return peer.close(); }
    };
    return api;
  }

  /* ---------- Call Notes: your own voice, in parts (the browser; the phones send parts from the native plugin) ---------- */
  function recorder(call, getTrack, level){
    let rec = null, chunks = [], partAt = 0, loud = 0, quiet = 0, lastT = 0, t = 0, stopped = true;
    const type = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus"].find(x => window.MediaRecorder && MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(x)) || "";
    function begin(){
      const track = getTrack(); if (!track || stopped) return;
      try { rec = new MediaRecorder(new MediaStream([track]), type ? {mimeType: type, audioBitsPerSecond: 32000} : undefined); } catch(e) { rec = null; return; }
      chunks = []; partAt = Date.now(); loud = 0; quiet = 0; lastT = Date.now();
      const startedAt = partAt;
      rec.ondataavailable = e => { if (e.data && e.data.size) chunks.push(e.data); };
      rec.onstop = () => {
        const ms = Date.now() - startedAt, blob = new Blob(chunks, {type: (type || "audio/webm").split(";")[0]}), wasLoud = loud;
        if (!stopped) begin();
        const sent = CALLS.voiced(wasLoud, ms) && blob.size > 600 ? sendPart(call, blob, startedAt, ms) : null;
        if (stopped && C.cur && C.cur.partCut) C.cur.partCut(sent);
      };
      rec.start();
    }
    return {
      start(){ if (!stopped || !window.MediaRecorder) return; stopped = false; begin(); t = setInterval(() => {
        if (!rec || rec.state !== "recording") return;
        const now = Date.now(), dt = now - lastT; lastT = now;
        if (level() > 0.06) { loud += dt; quiet = 0; } else quiet += dt;
        const cut = window.__SB_TEST && window.__sbCallCut;   // tests: shorter parts
        if (cut ? now - partAt >= cut : CALLS.cutNow(now - partAt, quiet)) { try { rec.stop(); } catch(e) {} }
      }, 100); },
      stop(){ if (stopped) return; stopped = true; clearInterval(t); try { rec && rec.state === "recording" && rec.stop(); } catch(e) {} rec = null; }
    };
  }
  async function sendPart(call, blob, startedAt, ms){
    const m = C.cur; if (!m || m.id !== call.id || !m.notesOn) return;
    const at = Math.max(0, startedAt - ts(call.started_at));
    try {
      const j = await wk("transcribe", call.id, blob, `&at=${at}&ms=${Math.round(ms)}&lang=${CALLS.langOf(navigator.language || document.documentElement.lang)}`);
      if (j && j.text) { const cap = {uid: myId(), name: myFirst(), text: j.text, at}; addCap(cap); send("cap", cap); }
    } catch(e) { if (e.code === "not_included" || e.code === "notes_off") applyNotes(); }
  }
  const myFirst = () => { try { return (window.SBGROUPS && SBGROUPS.myName()) || "You"; } catch(e) { return "You"; } };
  function addCap(c){
    if (!c || !C.cur || typeof c.text !== "string") return;
    // anyone in the group can send on its channel: show only lines from someone in this call, under the name the call has for them
    const uid = String(c.uid || "");
    if (uid !== myId() && !here(C.cur.gid).some(p => p.user_id === uid)) return;
    C.caps.push({uid, name: uid === myId() ? String(c.name || "").slice(0, 40) : nameOf(C.cur.gid, uid), text: c.text.slice(0, 400), at: Number(c.at) || 0, t: Date.now()});
    C.caps = C.caps.slice(-6);
    C.newLines = (C.newLines || 0) + 1;
    if (CALLS.taskCue(c.text)) { C.liveCue = true; liveTick(); }
    paintCaps();
  }
  // Notes recording follows: notes on, you said Include Me, you're not muted (a muted mic is silent, so nothing is sent anyway)
  function applyNotes(){
    const m = C.cur; if (!m || !T) return;
    const call = C.calls[m.gid], st = CALLS.consent(call, C.consents[call && call.id], myId());
    const want = !!(call && call.notes_on && st === "in");
    if (want === m.recording) return;
    m.recording = want;
    if (P.kind === "native") P.notes(want);
    else if (want) { R = R || recorder(call, () => P.micTrack(), () => C.myLevel || 0); R.start(); }
    else if (R) R.stop();
  }

  /* ---------- Joining and leaving ---------- */
  // This tab is in the call, for as long as it holds this lock: Studyboard opened in a second tab sees that (boot, below) and
  // doesn't take you out of it
  function holdCall(id){ freeCall(); try { if (navigator.locks) navigator.locks.request("sbcall:" + id, () => new Promise(res => { if (C.lockId === id) C.unlock = res; else res(); })).catch(() => {}); C.lockId = id; } catch(e) {} }
  function freeCall(){ C.lockId = ""; if (C.unlock) { C.unlock(); C.unlock = null; } }
  const heldCall = id => { try { return navigator.locks ? navigator.locks.query().then(q => (q.held || []).some(l => l.name === "sbcall:" + id), () => false) : Promise.resolve(false); } catch(e) { return Promise.resolve(false); } };
  let T = null, P = null, R = null;
  async function joinCall(gid, startNew, btn){
    if (C.busy || !online()) return;
    if (inCall() && C.cur.gid !== gid) { toast("You're already in a call in " + (groupName(C.cur.gid) || "another group") + ". Leave it first."); return; }
    if (!window.RTCPeerConnection && !native()) { toast("This browser can't make calls. Try Chrome, Edge, Safari or the Studyboard app."); return; }
    C.busy = true; if (btn) btn.disabled = true; draw();
    let cur = null;
    try {
      // still leaving the last one: that finishes first, so it can't take you out of this one
      if (C.out) await C.out.done;
      const existing = C.calls[gid];
      if (!startNew && existing) {
        const n = await api.blocked(existing.id).catch(() => 0);
        if (n > 0 && !(await askYesNo("Someone You Blocked Is in This Call", "You can still join. You'll hear each other while you're both in it. You can leave any time.", "Join Anyway"))) { C.busy = false; draw(); return; }
      }
      const row = startNew || !existing ? await api.start(gid) : await api.join(existing.id);
      const call = Object.assign({}, row); delete call.limits;
      C.calls[gid] = call;
      const N = native() && await native().available() ? native() : null;
      P = N ? nativePeer(N) : browserPeer();
      C.rxNow = null; C.rxBase = 0; C.rxOwed = 0;
      P.onEvent(onPeerEvent);
      cur = C.cur = {id: call.id, gid, startedAt: call.started_at, joinedAt: Date.now(), muted: false, notesOn: !!call.notes_on, recording: false, wasCaught: false};
      const stillJoining = () => { if (C.cur !== cur) throw Object.assign(new Error("left"), {code: "left"}); };
      connect(gid);
      T = transport(call, P);
      await T.start(groupName(gid) || "Group Call");
      stillJoining();
      ls("sb:call:" + myId(), JSON.stringify({id: call.id, gid})); holdCall(call.id);
      nudge();
      await loadGroup(gid, true);
      stillJoining();
      await T.pullAll();
      stillJoining();
      startTimers();
      try { fire("call", {type: "join", gid}); } catch(e) {}
      try { sbHaptic && sbHaptic("success"); } catch(e) {}
      if (call.notes_on && CALLS.consent(call, C.consents[call.id], myId()) === "ask") consentSheet();
      // joined a call that already has notes: offer a short summary of what was said before you came
      if (call.notes_at && !startNew && existing) C.cur.catchUp = true;
    } catch(e) {
      // you pressed Leave while it was joining: leaving already tidied up
      if (e.code === "left" || (cur && C.cur !== cur)) { C.busy = false; if (btn) btn.disabled = false; draw(); return; }
      // the server has you in the call by now: take you out again, so nobody waits for someone who isn't there
      const m = C.cur;
      await cleanup();
      if (m) api.leave(m.id, rxTake()).catch(() => {}).then(() => { nudge(); loadSoon(gid); offCall(m); });
      const err = cErr(e);
      if (err.setup) C.setup = true;
      // calls were just paused (kept free): the page shows it, and until when
      if (err.kind === "PAUSED") loadGroup(gid, true);
      toast(e.code === "mic" || e.code === "publish" ? e.message : err.message);
    }
    C.busy = false; if (btn) btn.disabled = false; draw();
  }
  function onPeerEvent(e){
    if (!e) return;
    if (e.type === "action") { if (e.action === "mute") setMute(true); else if (e.action === "unmute") setMute(false); else if (e.action === "leave") leaveCall(); }
    else if (e.type === "chunk" && C.cur && C.cur.recording && typeof e.b64 === "string") {
      try { const bin = atob(e.b64), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
        const sent = sendPart(C.calls[C.cur.gid], new Blob([u], {type: String(e.mime || "audio/mp4")}), Number(e.at) || Date.now(), Number(e.ms) || 20000);
        if (C.cur.partCut) C.cur.partCut(sent); } catch(x) {}
    }
    else if (e.type === "state" && (e.state === "failed")) dropped("The call's connection dropped.");
    else if (e.type === "interrupted") setMute(true, true);
  }
  async function cleanup(){
    stopTimers();
    if (R) { R.stop(); R = null; }
    nativeTo = null;
    try { if (T) await T.close(); else if (P) await P.close(); } catch(e) {}
    T = null; P = null;
    const m = C.cur; C.cur = null; C.caps = []; C.speaking = new Set(); C.focusMuted = false;
    ls("sb:call:" + myId(), null);
    freeCall();
    try { fire("call", {type: "leave"}); } catch(e) {}
    return m;
  }
  // Off the call's channel, once everyone has been told you left (the group on screen keeps its own)
  function offCall(m){ if (C.cur || !m || m.gid === C.pageGid) return; if (C.pageGid) connect(C.pageGid); else disconnect(); }
  // What you were saying when you pressed Leave still goes in the notes: that part ends here, before the mic closes, and you leave
  // the call on the server once it's sent. Gives {sent: the upload}.
  async function lastPart(m){
    if (!m.recording || m.muted || !P) return null;
    const cut = new Promise(res => { m.partCut = sent => res({sent}); setTimeout(() => res(null), 1000); });
    // (a phone hands its last part over when it's muted)
    try { if (P.kind === "native") await P.mute(true); else if (R) R.stop(); else return null; } catch(e) {}
    return cut;
  }
  async function leaveCall(quiet){
    const m = C.cur; if (!m || m.leaving) return;
    m.leaving = true;
    const call = C.calls[m.gid], part = await lastPart(m);
    let left; const out = C.out = {gid: m.gid, done: new Promise(res => { left = res; })};
    try {
      await cleanup(); draw();
      if (part && part.sent) await Promise.race([part.sent, new Promise(res => setTimeout(res, 4000))]);
      try { await api.leave(m.id, rxTake()); } catch(e) {}
      nudge();
    } finally { if (C.out === out) C.out = null; left(); }
    if (!quiet) toast("You left the call.");
    await loadGroup(m.gid, true);
    offCall(m);
    // the last one out makes the notes, when there are some
    const ended = !C.calls[m.gid] || C.calls[m.gid].id !== m.id;
    if (ended && call && call.notes_at) makeRecap(m.gid, m.id, true);
    draw();
  }
  // You're no longer connected (the connection failed, or the server stopped counting you after the app was asleep): leave cleanly
  // and offer to come back
  function dropped(msg){
    const m = C.cur; if (!m) return;
    cleanup().then(() => {
      api.leave(m.id, rxTake()).catch(() => {}).then(() => { nudge(); loadSoon(m.gid); offCall(m); });
      toast(msg, null, {label: "Rejoin", fn: () => { if (C.pageGid !== m.gid) { ui.tab = "groups"; ui.grp = m.gid; render(); window.scrollTo(0, 0); } joinCall(m.gid, false); }});
      draw();
    });
  }
  function hangUp(msg, keep){ const m = C.cur; cleanup().then(() => { if (msg) toast(msg); if (m && !keep) api.leave(m.id, rxTake()).catch(() => {}).then(() => { nudge(); offCall(m); }); else offCall(m); draw(); }); }
  async function setMute(on, quiet){
    const m = C.cur; if (!m || !P) return;
    const was = m.muted;
    m.muted = !!on; if (!on) C.focusMuted = false;
    // unmuting yourself during Study Together's focus means talk anyway (or the next tick would mute you again)
    if (!on && !quiet && m.focus === "focus") m.talkAnyway = true;
    let okMute = false; try { okMute = await P.mute(m.muted); } catch(e) {}
    if (okMute === false && C.cur === m) { m.muted = was; draw(); toast(on ? "Couldn't mute your microphone. Try again." : "Couldn't turn your microphone back on. Try again."); return; }
    pingNow(m).catch(() => {});
    nudge(); statusOut(); draw();
    if (!quiet) try { sbHaptic && sbHaptic("light"); } catch(e) {}
  }

  /* ---------- The clock: pings, levels (who's talking), Focus Together ---------- */
  // The call data received since the last ping that got through (null on a phone: the server counts the time instead)
  function rxTake(){ const now = C.rxNow; if (typeof now !== "number") return null; const d = Math.max(0, now - (C.rxBase || 0)) + (C.rxOwed || 0); C.rxBase = now; C.rxOwed = 0; return Math.round(d); }
  function pingNow(m){ const d = rxTake(); return api.ping(m.id, m.muted, d).catch(e => { if (d) C.rxOwed = (C.rxOwed || 0) + d; throw e; }); }
  function startTimers(){
    stopTimers();
    C.pingT = setInterval(() => { const m = C.cur; if (m) { pingNow(m).then(ok => { if (ok === false) loadGroup(m.gid, true); }).catch(() => {}); loadGroup(m.gid, true); } }, 15000);
    C.levelT = setInterval(levels, 250);
    C.tickT = setInterval(tick, 1000);
    C.liveAt = Date.now(); C.newLines = 0; C.lastVoice = Date.now();
  }
  function stopTimers(){ clearInterval(C.pingT); clearInterval(C.levelT); clearInterval(C.tickT); C.pingT = C.levelT = C.tickT = 0; }
  async function levels(){
    if (!P || !T || !C.cur) return;
    let l; try { l = await P.levels(); } catch(e) { return; }
    if (!C.cur || !l) return;   // left the call while the levels were read
    const s = new Set();
    C.myLevel = l.me || 0;
    if (typeof l.rx === "number") C.rxNow = l.rx;
    // a screech (feedback between devices close together): mute this mic at once, which breaks the loop, and say why
    if (l.howl && !C.cur.muted && Date.now() - (C.howlAt || 0) > 3000) {
      C.howlAt = Date.now(); setMute(true, true);
      toast("Your mic was muted because it picked up a screech (feedback). Is another phone or computer in this call near you? Use headphones, or keep just one of them in the call, then turn your mic back on.");
    }
    if (!C.cur.muted && C.myLevel > 0.08) s.add(myId());
    Object.entries(l.mids || {}).forEach(([mid, v]) => { const u = T.who(mid); if (u && v > 0.02) s.add(u); });
    if (s.size) C.lastVoice = Date.now();
    const sig = [...s].sort().join();
    if (sig !== [...C.speaking].sort().join()) { C.speaking = s; paintTalk(); statusOut(); }
  }
  function tick(){
    const m = C.cur; if (!m) return;
    // Focus Together: muted for the focus, open again on the break
    let rooms = null; try { rooms = window.SBROOMS ? SBROOMS.state() : null; } catch(e) {}
    const f = CALLS.focus(rooms, m.gid, Date.now() + ((rooms && rooms.offset) || 0));
    if (f === "focus" && !m.muted && !m.talkAnyway) { C.focusMuted = true; setMute(true, true); toast("Muted for Study Together. You'll be heard again on the break."); }
    if (f !== "focus" && C.focusMuted) { C.focusMuted = false; m.talkAnyway = false; setMute(false, true); if (f === "break") toast("Break time: your mic is on again."); }
    if (f !== "focus") m.talkAnyway = false;
    m.focus = f;
    // the group's longest call: a warning 10 minutes before (then the server ends it, and a new one can start straight away)
    const lim = (C.info[m.gid] || {}).max_minutes, call = C.calls[m.gid];
    if (lim && call) {
      const left = lim * 60000 - (Date.now() - ts(call.started_at));
      if (left > 0 && left <= 10 * 60000 && !m.endWarned) { m.endWarned = true;
        toast(`This call ends in ${Math.max(1, Math.round(left / 60000))} min (calls last up to ${Math.round(lim / 60)} hours${isProGroup(m.gid) ? "" : " in free groups"}). Start a new one right after.`, null, upsell(m.gid, "Pro groups' calls last up to 8 hours.")); }
    }
    // nobody has said anything for a long while: a phone left in a call, or everyone gone quiet
    const idleMs = (window.__SB_TEST && window.__sbCallIdleMs) || 90 * 60000;
    if (!m.idleAsk && f !== "focus" && Date.now() - (C.lastVoice || Date.now()) > idleMs) stillHere(m, idleMs);
    liveTick();
    paintClock();
    updateBar();
  }
  function stillHere(m, idleMs){
    const tok = m.idleAsk = Date.now(), grace = (window.__SB_TEST && window.__sbCallIdleGrace) || 120000;
    const t = setTimeout(() => {
      if (C.cur !== m || m.idleAsk !== tok) return;
      m.idleAsk = 0; if (dlg.open) dlg.close();
      leaveCall(true).then(() => toast("You left the call: nobody had said anything for a while."));
    }, grace);
    askYesNo("Still in the Call?", `Nobody has said anything for ${Math.round(idleMs / 60000)} minutes. Stay in it, or leave so it doesn't keep running.`, "Stay").then(stay => {
      if (C.cur !== m || m.idleAsk !== tok) return;
      clearTimeout(t); m.idleAsk = 0;
      if (stay) C.lastVoice = Date.now(); else leaveCall();
    });
  }
  function paintClock(){ const m = C.cur, el = $("#vcallElapsed"); if (m && el) el.textContent = fmtClock(Math.max(0, Date.now() - ts(C.calls[m.gid] && C.calls[m.gid].started_at))); }
  function statusOut(){
    const m = C.cur; if (!m || !P) return;
    const ps = here(m.gid), talking = [...C.speaking].filter(u => u !== myId()).map(u => nameOf(m.gid, u)).slice(0, 2).join(", ");
    P.status({title: groupName(m.gid) || "Group Call", sub: `${ps.length} in the call${m.recording ? " · Notes on" : ""}`, muted: !!m.muted, talking, count: ps.length});
  }

  /* ---------- Free and Pro groups: what a group's calls get (call_group_info), and how to get more ---------- */
  const paywallOn = () => { if (window.__SB_TEST && window.__sbCallPaywall) return true; try { return typeof PLAN !== "undefined" && !!PLAN && !!PLAN.paywall(); } catch(e) { return false; } };
  const proOf = gid => { try { return window.SBGROUPS && SBGROUPS.share.groupPro ? SBGROUPS.share.groupPro(gid) : null; } catch(e) { return null; } };
  const isProGroup = gid => { const i = C.info[gid]; if (i) return !!i.pro; const p = proOf(gid); return !p || !!p.on; };
  const hrs = min => `${Math.round(min / 60)}-hour`;
  // what makes this group Pro: Make It a Pro Group (you have Pro to give it) or Go Pro
  function proBtn(gid, why){
    const p = proOf(gid); if (!p || !p.act || p.act === "full") return "";
    return p.act === "assign" ? `<button type="button" class="link-btn" data-act="call-pro" data-id="assign">Make It a Pro Group</button>`
      : `<button type="button" class="link-btn" data-act="call-pro" data-id="upgrade" data-r="${esc(why || "")}">Go Pro</button>`;
  }
  function proGo(gid, how, why){
    if (how === "assign") { try { SBGROUPS.share.proSheet(gid); } catch(e) {} return; }
    try { PLAN.openSheet(why || "Pro groups get notes in every call, 25 people and 8-hour calls."); } catch(e) {}
  }
  // the same, as a toast's button (only where it's free and something can be done)
  function upsell(gid, why){
    const p = proOf(gid); if (!paywallOn() || isProGroup(gid) || !p || !p.act || p.act === "full") return null;
    return {label: p.act === "assign" ? "Make It Pro" : "Go Pro", fn: () => proGo(gid, p.act, why)};
  }
  // one quiet line: what this group's calls get
  function planLine(gid){
    const i = C.info[gid]; if (!i || !paywallOn()) return "";
    if (i.pro) { const p = proOf(gid);
      const li = t => `<li><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>${esc(t)}</li>`;
      return `<div class="vcall-plan is-pro"><p class="vcall-pt"><b>Extras in This Group</b><span class="pro-badge">Pro</span>${p && p.byName ? `<span class="vcall-by">Thanks to ${esc(p.byName)}</span>` : ""}</p>
        <ul class="vcall-perks">${li("Notes in every call")}${li(`Up to ${i.max_people} people`)}${li(`${hrs(i.max_minutes)} calls`)}${li("Every recap kept")}</ul></div>`; }
    const left = Math.max(0, (i.free_note_calls | 0) - (i.note_calls_used | 0));
    return `<p class="vcall-plan"><span>Calls are free and unlimited. ${left} of ${esc(i.free_note_calls)} calls with notes left this month.</span> ${proBtn(gid, "Pro groups take notes in every call.")}</p>`;
  }

  /* ---------- Drawing: the call card on a group's page ---------- */
  function ensureSection(gid){
    const head = $("#grpHead"); if (!head) return null;
    let sec = $("#callSec");
    if (sec && sec.dataset.gid !== gid) { sec.remove(); sec = null; }
    if (!sec) { sec = document.createElement("section"); sec.id = "callSec"; sec.className = "vcall-sec"; sec.dataset.gid = gid; sec.setAttribute("aria-label", "Group Call");
      // what you chose in Tasks Heard stays chosen when the card is drawn again
      sec.addEventListener("change", e => { const el = e.target, m = C.cur;
        if (el.classList.contains("vcall-who") && m) C.pick[m.id + "|" + el.dataset.key] = el.value;
        if (el.classList.contains("vcall-list-pick")) { C.listPick[gid] = el.value; ls("sb:calllist:" + gid, el.value); } });
      sec.addEventListener("keydown", e => { if (e.key === "Enter" && e.target.classList.contains("vcall-ask-in")) { e.preventDefault(); askCalls(sec.dataset.gid, e.target.value); } }); }
    // the call lives in the group's Chat tab, at its top (no Chat tab, no call card: the bar below still shows a call you're in)
    const pane = $("#grpPane-chat");
    if (!pane) { sec.remove(); return null; }
    if (pane.firstElementChild !== sec) pane.insertAdjacentElement("afterbegin", sec);
    return sec;
  }
  function draw(){
    const gid = C.pageGid;
    const sec = gid ? ensureSection(gid) : null;
    updateBar();
    if (!sec) return;
    const html = sectionHtml(gid);
    if (sec._sig === html) return;
    // a person's ⋯ menu that's open stays open when the card is drawn again (someone mutes, joins or leaves)
    const open = [...sec.querySelectorAll(".vcall-more[open]")].map(d => d.closest(".vcall-person").dataset.uid);
    // what you're typing in Ask Your Calls stays when the card is drawn again
    const ai = sec.querySelector(".vcall-ask-in"), aVal = ai ? ai.value : "", aFocus = ai && document.activeElement === ai;
    sec._sig = html; sec.innerHTML = html;
    const ai2 = sec.querySelector(".vcall-ask-in"); if (ai2 && aVal) { ai2.value = aVal; } if (ai2 && aFocus) ai2.focus();
    open.forEach(u => { const d = sec.querySelector(`.vcall-person[data-uid="${CSS.escape(u)}"] .vcall-more`); if (d) d.open = true; });
    paintClock(); paintTalk(); paintCaps();
  }
  const peopleRow = (gid, list, big) => `<ul class="vcall-people${big ? " big" : ""}">${list.map(p => {
    const mine = p.user_id === myId(), muted = mine ? C.cur && C.cur.muted : p.muted;
    const host = big && inCall(gid) && !mine && canHost(gid);
    return `<li class="vcall-person" data-uid="${esc(p.user_id)}"${big ? "" : ` aria-label="${esc(mine ? "You" : p.display_name || "Member")}${muted ? ", muted" : ""}"`}>${face(gid, p.user_id, p.display_name, big ? 56 : 30)}${muted ? `<span class="vcall-muted" role="img" aria-label="Muted">${MICOFF}</span>` : ""}
      ${big ? `<span class="vcall-pn">${esc(mine ? "You" : p.display_name || "Member")}</span>` : ""}${host ? `<details class="vcall-more"><summary aria-label="More for ${esc(p.display_name)}">⋯</summary><div class="grp-menu"><button class="btn" data-act="call-remove" data-id="${esc(p.user_id)}">Remove From Call</button></div></details>` : ""}</li>`;
  }).join("")}</ul>`;
  // whoever started the call or the group's owner (the server checks again: sbc_can_host)
  const canHost = gid => { const c = C.calls[gid]; if (!c) return false; if (c.started_by === myId()) return true; return members(gid).some(m => m.id === myId() && m.role === "owner"); };
  function sectionHtml(gid){
    const blocks = [];
    if (C.setup) return `<div class="vcall-card"><div class="vcall-idle"><span class="vcall-ic">${ICON}</span><div class="vcall-txt"><b>Group Call</b><span class="mini">${esc(srvSetup("Group calls", "calls.sql"))}</span></div></div></div>`;
    const call = C.calls[gid];
    if (!C.loaded[gid] && call === undefined) blocks.push(`<div class="vcall-card"><div class="vcall-idle"><span class="vcall-ic">${ICON}</span><div class="vcall-txt"><b>Group Call</b><span class="mini"><span class="ai-spin" aria-hidden="true"></span> Checking for a call…</span></div></div></div>`);
    else if (C.svc === false && !inCall(gid)) blocks.push("");   // calls aren't switched on: only past notes and tasks to answer
    else if (call && inCall(gid)) blocks.push(inCallHtml(gid, call));
    else if (call) blocks.push(liveHtml(gid, call));
    else if (pausedOf(gid)) blocks.push(`<div class="vcall-card" data-state="paused"><div class="vcall-idle"><span class="vcall-ic">${ICON}</span>
      <div class="vcall-txt"><b>Calls Are Paused for Now</b><span class="mini">${esc(pausedText(gid))}</span></div></div></div>`);
    else blocks.push(`<div class="vcall-card" data-state="idle"><div class="vcall-idle"><span class="vcall-ic">${ICON}</span>
      <div class="vcall-txt"><b>Group Call</b><span class="mini">Talk while you work. Turn on notes and the call's tasks land in everyone's planner.</span></div>
      <button class="btn primary small" data-act="call-start" ${C.busy ? "disabled" : ""}>${C.busy ? "Starting…" : "Start a Call"}</button></div>${planLine(gid)}${C.err[gid] ? `<p class="vcall-err" role="alert">${esc(C.err[gid])} <button class="link-btn" data-act="call-retry">Try Again</button></p>` : ""}</div>`);
    const wait = CALLS.waiting(C.recaps[gid], myId());
    if (wait.length) blocks.push(`<div class="vcall-card vcall-wait">${wait.slice(0, 3).map(w => `<div class="vcall-wrow"><div class="vcall-wtxt"><span class="mini">From the call on ${esc(CALLS.day(w.started))}</span><b>${esc(w.title)}</b>${w.due ? `<span class="mini">Due ${esc(fmtShort(w.due))}</span>` : ""}${w.evidence ? `<q>${esc(w.evidence)}</q>` : ""}</div>
      <div class="vcall-wbtn"><button class="btn small primary" data-act="call-accept" data-id="${esc(w.call + "|" + w.task)}">Accept</button><button class="btn small" data-act="call-notmine" data-id="${esc(w.call + "|" + w.task)}">Not Mine</button></div></div>`).join("")}</div>`);
    const past = pastHtml(gid); if (past) blocks.push(past);
    return blocks.join("");
  }
  function liveHtml(gid, call){
    const ps = here(gid);
    return `<div class="vcall-card is-live" data-state="live"><div class="vcall-top"><span class="vcall-dot" aria-hidden="true"></span><b>Call Going On</b>
      <span class="mini">${esc(CALLS.len(call.started_at, new Date().toISOString()))} · started by ${call.started_by === myId() ? "you" : esc(call.starter_name || "a classmate")}</span>${call.notes_on ? `<span class="vcall-badge">${NOTE} Notes On</span>` : ""}</div>
      ${ps.length ? peopleRow(gid, ps, false) : `<p class="mini">Nobody's talking right now.</p>`}
      ${pausedOf(gid) && !ps.some(p => p.user_id === myId()) ? `<p class="vcall-paused mini" role="status"><b>Calls are paused for now.</b> ${esc(pausedText(gid))}</p>`
        : `<div class="vcall-join"><button class="btn primary" data-act="call-join" ${C.busy ? "disabled" : ""}>${ICON}<span>${C.busy ? "Joining…" : "Join Call"}</span></button><span class="mini">${ps.length} in the call · room for ${esc(call.max_people || 8)}</span></div>`}</div>`;
  }
  function inCallHtml(gid, call){
    const m = C.cur, ps = here(gid), st = CALLS.consent(call, C.consents[call.id], myId());
    const inc = (C.consents[call.id] || []).filter(c => c.included).map(c => nameOf(gid, c.user_id));
    const notes = call.notes_on
      ? `<div class="vcall-notes"><span class="vcall-badge on">${NOTE} Notes On</span><span class="mini">${inc.length ? "In the notes: " + esc(inc.join(", ")) : "Nobody has said Include Me yet."}${st === "out" ? " You said Not Me." : ""}</span>
        ${st === "ask" ? `<button class="btn small primary" data-act="call-consent">Answer</button>` : `<button class="link-btn" data-act="call-consent">${st === "in" ? "Leave Me Out" : "Include Me"}</button>`}</div>`
      : `<div class="vcall-notes"><span class="mini">Notes are off. Turn them on and everyone is asked first.</span></div>`;
    const focusBan = m.focus === "focus" ? `<div class="vcall-focus" role="status">🎯 <span>Muted for <b>Study Together</b>. Your mic opens on the break.</span>${m.muted ? `<button class="link-btn" data-act="call-talk">Talk Anyway</button>` : ""}</div>` : m.focus === "break" ? `<div class="vcall-focus is-break" role="status">☕ <span>Break time. Mics are open.</span></div>` : "";
    return `<div class="vcall-card is-in" data-state="in">
      <div class="vcall-top"><span class="vcall-dot" aria-hidden="true"></span><b>In the Call</b><span class="mini" id="vcallElapsed"></span><span class="spacer"></span>
        ${m.catchUp && call.notes_on ? `<button class="btn small" data-act="call-catchup">Catch Me Up</button>` : ""}</div>
      ${focusBan}
      ${peopleRow(gid, ps, true)}
      ${showHtml(gid)}
      ${quizHtml(gid, call)}
      <div class="vcall-caps" id="vcallCaps" aria-live="polite" ${C.capsOn && call.notes_on ? "" : "hidden"}></div>
      ${notes}
      ${isProject(gid) && call.notes_on ? heardHtml(gid, call) : ""}
      <div class="vcall-ctrls" role="group" aria-label="Call controls">
        <button class="vcall-btn${m.muted ? " is-off" : ""}" data-act="call-mute">${m.muted ? MICOFF : MIC}<span>${m.muted ? "Unmute" : "Mute"}</span></button>
        <button class="vcall-btn${call.notes_on ? " is-on" : ""}" data-act="call-notes" aria-pressed="${call.notes_on ? "true" : "false"}">${NOTE}<span>${call.notes_on ? "Notes On" : "Take Notes"}</span></button>
        <button class="vcall-btn${C.capsOn ? " is-on" : ""}" data-act="call-caps" aria-pressed="${C.capsOn ? "true" : "false"}"${call.notes_on ? "" : ' aria-disabled="true"'}>${CC}<span>Captions</span></button>
        <button class="vcall-btn${sharedOf(gid) ? " is-on" : ""}" data-act="call-board">${BOARD}<span>Board</span></button>
        <button class="vcall-btn" data-act="call-quiz" ${quizGoing(call.id) ? "disabled" : ""}>${QUIZ}<span>Quiz</span></button>
        ${call.notes_at ? `<button class="vcall-btn" data-act="call-recap-now">${NOTE}<span>Notes So Far</span></button>` : ""}
        <button class="vcall-btn vcall-leave" data-act="call-leave">${LEAVE}<span>Leave</span></button>
      </div>
      ${canHost(gid) ? `<p class="mini vcall-host"><button class="link-btn" data-act="call-end">End Call for Everyone</button></p>` : ""}
      ${planLine(gid)}
    </div>`;
  }
  // A project call's Tasks Heard: what people took on (or the group said needs doing), each ready to add to the project's tasks
  function heardHtml(gid, call){
    const r = (C.recaps[gid] || []).find(x => x.call_id === call.id), ms = members(gid), rows = CALLS.heard(r && r.recap, ms);
    if (C.lists[gid] === undefined) setTimeout(() => loadLists(gid), 0);
    const lists = (C.lists[gid] || []).filter(l => !l.archived), listId = CALLS.pickList(lists, C.listPick[gid]);
    const who = (t) => { const sel = C.pick[call.id + "|" + t.key] !== undefined ? C.pick[call.id + "|" + t.key] : t.assignee;
      return `<select class="vcall-who" data-key="${esc(t.key)}" aria-label="Who does it">${t.assignee ? "" : `<option value="" ${sel ? "" : "selected"}>Choose who…</option>`}${ms.map(mm => `<option value="${esc(mm.id)}" ${mm.id === sel ? "selected" : ""}>${esc(mm.id === myId() ? mm.name + " (You)" : mm.name)}</option>`).join("")}${t.assignee ? `<option value="" ${sel ? "" : "selected"}>Nobody yet</option>` : ""}</select>`; };
    const item = t => {
      const speaker = nameOf(gid, ((r.recap.actionItems || [])[t.i] || {}).speaker || "");
      if (t.linked) return `<li class="vcall-heard-i is-added" data-key="${esc(t.key)}"><span class="vcall-done" aria-hidden="true">✓</span><div class="vcall-tbody"><b>${esc(t.title)}</b>
        <span class="mini">${t.assignee ? `Added for ${esc(t.assignee === myId() ? "you" : nameOf(gid, t.assignee))}${t.answer === "accepted" ? " · accepted" : t.answer === "not_mine" ? " · not theirs, so it's open" : ""}` : "Added · open for anyone to take"}</span></div></li>`;
      return `<li class="vcall-heard-i" data-key="${esc(t.key)}"><div class="vcall-tbody"><b>${esc(t.title)}</b>
        ${t.evidence ? `<q>${esc(t.evidence)}</q>` : ""}<span class="mini vcall-when">${esc(speaker)} at ${esc(CALLS.at(t.atMs))}${t.due ? ` · due ${esc(fmtShort(t.due))}` : ""}${t.matches ? " · already a project task: updates it" : ""}</span>
        ${t.assignee ? "" : `<span class="mini vcall-open">Nobody was named. Choose who, or add it open.</span>`}
        <div class="vcall-heard-b">${who(t)}<button type="button" class="btn small primary" data-act="call-heard-add" data-id="${esc(t.key)}">Add to Project</button><button type="button" class="link-btn" data-act="call-heard-no" data-id="${esc(t.key)}">Not a Task</button></div></div></li>`;
    };
    const ago = r && r.recap && r.recap.madeAt ? Math.max(0, Date.now() - ts(r.recap.madeAt)) : -1;
    return `<div class="vcall-heard" id="vcallHeard"><div class="vcall-heard-h"><b>Tasks Heard</b><span class="mini">${C.liveBusy ? `<span class="ai-spin" aria-hidden="true"></span> Listening for tasks…` : ago >= 0 ? `Checked ${ago < 60000 ? "just now" : Math.round(ago / 60000) + " min ago"}` : "Tasks people take on show here."}</span><span class="spacer"></span>
      ${call.notes_at && !C.liveBusy ? `<button type="button" class="link-btn" data-act="call-heard-check">Check Now</button>` : ""}</div>
      ${lists.length > 1 ? `<label class="vcall-heard-l mini">Add to <select class="vcall-list-pick" aria-label="Task list">${lists.map(l => `<option value="${esc(l.id)}" ${l.id === listId ? "selected" : ""}>${esc(l.title)}</option>`).join("")}</select></label>` : ""}
      ${rows.length ? `<ul class="vcall-heard-ul">${rows.map(item).join("")}</ul>` : `<p class="mini vcall-heard-e">When someone says "I'll do…" or the group agrees something needs doing, it shows here, ready to add to the project.</p>`}</div>`;
  }
  // Ask for the list of tasks heard again (one person in the call does it, then nudges the others)
  async function liveCheck(force){
    const m = C.cur; if (!m || C.liveBusy) return;
    const call = C.calls[m.gid]; if (!call || !call.notes_on) return;
    C.liveBusy = true; C.liveAt = Date.now(); C.newLines = 0; C.liveCue = false; draw();
    // Check Now always says what it found (the list itself may not change)
    const keysOf = () => { const r = (C.recaps[m.gid] || []).find(x => x.call_id === m.id); return new Set(CALLS.heard(r && r.recap, members(m.gid)).map(t => t.key)); };
    const before = force ? keysOf() : null;
    try {
      await wk("recap", m.id, {}, (force ? "" : "&live=1") + tzQ()); const fresh = await api.recap(m.id);
      if (fresh) { C.recaps[m.gid] = [fresh].concat((C.recaps[m.gid] || []).filter(x => x.call_id !== m.id)); nudge(); }
      if (force) { const n = [...keysOf()].filter(k => !before.has(k)).length;
        toast(n ? `Found ${n} new task${n === 1 ? "" : "s"}.` : "No new tasks yet. Words reach the notes a few seconds after they're said."); }
    }
    catch(e) { if (force && e.code !== "empty") toast(e.message); else if (force) toast("Nobody's words are in the notes yet. They arrive a few seconds after someone talks."); }
    C.liveBusy = false; draw();
  }
  function liveTick(){
    const m = C.cur; if (!m || !isProject(m.gid)) return;
    const call = C.calls[m.gid]; if (!call || !call.notes_on || CALLS.driver(call, C.people[call.id]) !== myId()) return;
    if (C.lists[m.gid] === undefined) loadLists(m.gid);
    if (CALLS.liveDue(C.newLines || 0, Date.now() - (C.liveAt || 0), window.__SB_TEST && window.__sbCallLiveMs, C.liveCue)) liveCheck(false);
  }
  async function loadLists(gid){
    C.lists[gid] = C.lists[gid] || [];
    try { C.lists[gid] = await api.lists(gid) || []; if (!C.listPick[gid]) C.listPick[gid] = ls("sb:calllist:" + gid) || ""; draw(); } catch(e) {}
  }
  // The list a call's tasks go in: a project's own list (the one picked, else its first; one named after it when it has none),
  // a study group's "From Calls" list
  async function targetList(gid){
    const lists = (await api.lists(gid) || []).filter(l => !l.archived); C.lists[gid] = lists;
    if (isProject(gid)) {
      const id = CALLS.pickList(lists, C.listPick[gid] || ls("sb:calllist:" + gid));
      if (id) return lists.find(l => l.id === id);
      const g = groupOf(gid); return await api.newList(gid, (g && g.name) || "Project Tasks", (g && g.course) || "");
    }
    return lists.find(l => l.title === "From Calls") || await api.newList(gid, "From Calls", "");
  }
  async function heardAdd(gid, key, btn){
    const m = C.cur, call = m && C.calls[gid]; if (!call) return;
    const r = (C.recaps[gid] || []).find(x => x.call_id === call.id); if (!r) return;
    const t = CALLS.taskRows(r.recap, members(gid)).find(x => x.key === key); if (!t || t.linked) return;
    const li = btn && btn.closest(".vcall-heard-i"), sel = li && li.querySelector(".vcall-who");
    const who = sel ? sel.value : t.assignee;
    if (btn) { btn.disabled = true; btn.textContent = "Adding…"; }
    const n = await addTasks(gid, r, [Object.assign({}, t, {assignee: who})], true);
    if (n) { delete C.pick[call.id + "|" + key]; toast(who === myId() ? "Added to the project for you." : who ? `Added to the project for ${nameOf(gid, who)}. They're asked to accept it.` : "Added to the project, open for anyone to take."); }
    else if (btn) { btn.disabled = false; btn.textContent = "Add to Project"; }
  }
  async function heardNo(gid, key){
    const m = C.cur; if (!m) return;
    try { if (!(await api.dismiss(m.id, key, true))) { loadGroup(gid, true); return; } const fresh = await api.recap(m.id); if (fresh) C.recaps[gid] = [fresh].concat((C.recaps[gid] || []).filter(x => x.call_id !== m.id)); nudge(); draw();
      toast("Set aside. It won't be suggested again in this call.", () => { api.dismiss(m.id, key, false).then(() => loadGroup(gid, true)).then(nudge).catch(e => toast(e.message)); }); }
    catch(e) { toast(e.message); }
  }
  /* ---------- Show a Board: one of the group's live whiteboards or concept maps, for everyone in the call ---------- */
  // The boards are the group's own live boards (99-whiteboard-share, 99-concept-map-groups): what people draw stays on them afterwards.
  const BOARD_MODS = {board: () => window.SBWB && window.SBWB.share, map: () => window.SBCMAPG};
  const KIND_NAME = {board: "Whiteboard", map: "Concept Map"};
  async function boardRows(gid){
    const mods = Object.entries(BOARD_MODS).map(([k, f]) => [k, f()]).filter(([, s]) => s && s.rows);
    await Promise.all(mods.map(([, s]) => Promise.resolve(s.discover(gid)).catch(() => {})));
    // a load that was already going finishes on its own: wait for it a little
    for (let i = 0; i < 30 && mods.some(([, s]) => !s.rows(gid)); i++) await new Promise(r => setTimeout(r, 100));
    return mods.flatMap(([kind, s]) => (s.rows(gid) || []).map(r => ({kind, id: r.id, name: r.name || KIND_NAME[kind], pic: (() => { try { return s.pic(r, gid) || ""; } catch(e) { return ""; } })()})));
  }
  const sharedOf = gid => { const c = C.calls[gid]; return c && c.status === "live" && c.shared && c.shared.id ? c.shared : null; };
  const showKey = sh => sh ? sh.kind + "|" + sh.id + "|" + sh.at : "";
  async function boardPicker(gid){
    const m = C.cur; if (!m) return;
    loadingSheet("Finding the group's whiteboards and concept maps…", "Show a Board");
    let rows; try { rows = await boardRows(gid); } catch(e) { rows = []; }
    if (!C.cur || C.cur.gid !== gid) { if (dlg.open) dlg.close(); return; }
    const sh = sharedOf(gid);
    const item = (r, i) => `<label class="vcall-bitem"><input type="radio" name="b" value="${esc(r.kind + "|" + r.id)}" ${(sh ? sh.id === r.id : !i) ? "checked" : ""}>
      <span class="vcall-bpic" aria-hidden="true">${r.pic || `<span class="vcall-bph">${r.kind === "map" ? "Map" : "Board"}</span>`}</span><span class="vcall-btxt"><b>${esc(r.name)}</b><span class="mini">${KIND_NAME[r.kind]}</span></span></label>`;
    const body = rows.length ? `<p class="mini" style="margin:0 0 10px">Everyone in the call gets it on their screen and can draw on it with you, live. It stays with the group afterwards.</p>
      <div class="vcall-bpick" role="radiogroup" aria-label="Board to show">${rows.map(item).join("")}</div>`
      : `<p style="margin:0">This group has no shared whiteboards or concept maps yet. Share one, then show it here.</p>`;
    const share = `<button type="button" class="btn" data-act="grp-wb-share" data-id="${esc(gid)}">Share a Whiteboard</button>${BOARD_MODS.map() ? `<button type="button" class="btn" data-act="grp-cm-share" data-id="${esc(gid)}">Share a Concept Map</button>` : ""}`;
    openSheet(`<form class="sheet vcall-boards">${head("Show a Board")}<div class="sheet-body">${body}</div><div class="sheet-foot">${rows.length ? `<button type="button" class="link-btn" data-act="grp-wb-share" data-id="${esc(gid)}">Share a Whiteboard</button>` : share}<span class="spacer"></span>
      <button type="button" class="btn" data-act="close">Cancel</button>${rows.length ? `<button type="submit" class="btn primary" data-submit id="vcallShowGo">Show Everyone</button>` : ""}</div></form>`, fd => {
      const [kind, id] = String(fd.get("b") || "").split("|"); if (!kind || !id) { toast("Pick a board."); return false; }
      showBoard(gid, kind, id);
      return true;
    });
  }
  async function showBoard(gid, kind, id){
    const m = C.cur; if (!m) return;
    try { const row = await api.share(m.id, kind, id); if (row) { C.calls[gid] = Object.assign({}, C.calls[gid], row); m.shown = showKey(row.shared); } nudge(); draw(); openShown(gid); }
    catch(e) { toast(e.message); }
  }
  async function stopShow(gid){
    const m = C.cur; if (!m) return;
    try { const row = await api.share(m.id, null, null); if (row) { C.calls[gid] = Object.assign({}, C.calls[gid], row); m.shown = ""; } nudge(); draw(); toast("Stopped showing the board. It's still in the group's Shared tab."); }
    catch(e) { toast(e.message); }
  }
  // open what's showing: your own copy of the group's board (added the first time), live with everyone
  async function openShown(gid){
    const sh = sharedOf(gid), f = sh && BOARD_MODS[sh.kind], s = f && f();
    if (!sh) return;
    if (!s || !s.open) { toast("Update Studyboard to open boards from a call."); return; }
    if (!(s.rows(gid) || []).some(r => r.id === sh.id)) await boardRows(gid);
    if (!(s.rows(gid) || []).some(r => r.id === sh.id)) { toast("That board isn't in the group anymore."); return; }
    try { sbHaptic("tap"); } catch(e) {}
    await s.open(sh.id, gid);
  }
  // someone else put a board up (or took it down): say so, with Open
  function noticeShown(gid, call){
    const m = C.cur; if (!m) return;
    const sh = sharedOf(gid), k = showKey(sh);
    if (m.shown === undefined) { m.shown = k; if (!sh || sh.by === myId()) return; }
    else if (m.shown === k) return;
    m.shown = k;
    if (!sh || sh.by === myId()) return;
    toast(`${sh.byName || nameOf(gid, sh.by)} is showing “${String(sh.name || KIND_NAME[sh.kind]).slice(0, 40)}”.`, null, {label: "Open", fn: () => openShown(gid)});
  }
  function showHtml(gid){
    const sh = sharedOf(gid); if (!sh) return "";
    const who = sh.by === myId() ? "You're" : esc(sh.byName || nameOf(gid, sh.by)) + " is";
    return `<div class="vcall-show" id="vcallShow" data-kind="${esc(sh.kind)}"><span class="vcall-show-ic" aria-hidden="true">${BOARD}</span><div class="vcall-show-t"><span class="mini">${who} showing a ${esc(String(KIND_NAME[sh.kind] || "board").toLowerCase())}</span><b>${esc(sh.name || "Board")}</b></div>
      <span class="spacer"></span><button type="button" class="btn small primary" data-act="call-show-open">Open</button><button type="button" class="link-btn" data-act="call-show-stop">Stop</button></div>`;
  }
  /* ---------- Quiz Together ---------- */
  const quizGoing = callId => { const st = C.quiz[callId]; return !!st && st.phase !== "done"; };
  async function loadQuiz(callId){
    let st; try { st = await api.quizState(callId); } catch(e) { return; }
    const was = C.quiz[callId];
    C.quiz[callId] = st || null;
    // a new question or an answer shown: a tap on phones
    if (st && was && (was.id !== st.id || was.at !== st.at || was.phase !== st.phase) && st.phase !== "done") { try { sbHaptic("tick"); } catch(e) {} }
    draw();
  }
  function quizHtml(gid, call){
    const st = C.quiz[call.id];
    if (!st || (st.phase === "done" && C.quizHide[st.id])) return "";
    const ps = here(gid), q = st.q || {}, mine = (st.mine || []).find(a => a.q === st.at), me = myId();
    const top = `<div class="vcall-qtop"><span class="vcall-qic">${QUIZ}</span><b>Quiz Together</b><span class="mini">${esc(st.title || "Group quiz")}${st.phase === "done" ? "" : ` · Question ${st.at + 1} of ${st.total}`}</span><span class="spacer"></span>
      ${st.phase !== "done" && (st.startedBy === me || canHost(gid)) ? `<button type="button" class="link-btn" data-act="call-quiz-step" data-id="end">End Quiz</button>` : ""}</div>`;
    if (st.phase === "done") {
      const total = CALLS.quizAsked(st), missed = CALLS.quizMissed(st).length;
      const rows = (st.scores || []).map((r, i) => `<li class="vcall-qrow${r.user === me ? " is-me" : ""}"><span class="vcall-qrank">${i + 1}</span>${face(gid, r.user, r.name, 28)}<b>${esc(r.user === me ? "You" : r.name || nameOf(gid, r.user))}</b><span class="spacer"></span><span class="vcall-qscore">${r.right} of ${total}</span></li>`).join("");
      return `<div class="vcall-quiz is-done" id="vcallQuiz">${top}
        ${rows ? `<ol class="vcall-qboard">${rows}</ol>` : `<p class="mini">Nobody answered this one.</p>`}
        <div class="vcall-qfoot">${missed ? `<button type="button" class="btn small primary" data-act="call-quiz-review">Review the ${missed} You Missed</button>` : `<span class="mini">You got every one right.</span>`}<span class="spacer"></span>
          <button type="button" class="link-btn" data-act="call-quiz-hide" data-id="${esc(st.id)}">Close</button><button type="button" class="btn small" data-act="call-quiz">New Quiz</button></div></div>`;
    }
    const picks = st.picks || [], answered = new Set(st.answered || []);
    const opts = (q.options || []).map((o, i) => {
      const right = st.phase === "reveal" && i === q.correct, wrong = st.phase === "reveal" && mine && mine.choice === i && i !== q.correct, who = picks.filter(p => p.choice === i);
      return `<li><button type="button" class="vcall-qopt${mine && mine.choice === i ? " is-picked" : ""}${right ? " is-right" : ""}${wrong ? " is-wrong" : ""}" data-act="call-quiz-pick" data-id="${i}" ${mine || st.phase !== "ask" ? "disabled" : ""}>
        <span class="vcall-qletter">${"ABCDEF"[i]}</span><span class="vcall-qtext">${esc(o)}</span>${who.length ? `<span class="vcall-qwho">${who.slice(0, 5).map(p => face(gid, p.user, nameOf(gid, p.user), 22)).join("")}</span>` : ""}</button></li>`;
    }).join("");
    let foot;
    if (st.phase === "ask") {
      const waiting = ps.filter(p => !answered.has(p.user_id)).map(p => p.user_id === me ? "you" : p.display_name || "someone");
      foot = `<span class="mini" role="status">${answered.size} of ${ps.length} answered${waiting.length && waiting.length <= 3 ? ` · waiting for ${esc(waiting.join(", "))}` : ""}</span><span class="spacer"></span><button type="button" class="link-btn" data-act="call-quiz-step" data-id="reveal">Show Answer</button>`;
    } else {
      const res = !mine ? "You didn't answer this one." : mine.correct ? "You got it." : "Not this time.";
      const nRight = picks.filter(p => p.correct).length;
      foot = `<span class="vcall-qres${mine && mine.correct ? " ok" : ""}" role="status">${res} <span class="mini">${nRight} of ${picks.length} got it right.</span></span><span class="spacer"></span>
        <button type="button" class="btn small primary" data-act="call-quiz-step" data-id="next">${st.at + 1 < st.total ? "Next Question" : "See Results"}</button>`;
    }
    return `<div class="vcall-quiz" id="vcallQuiz" data-phase="${esc(st.phase)}">${top}<p class="vcall-qstem">${esc(q.stem || "")}</p><ul class="vcall-qopts">${opts}</ul>
      <div class="vcall-qfoot">${foot}</div></div>`;
  }
  async function quizPicker(gid){
    const m = C.cur; if (!m) return;
    loadingSheet("Finding the group's decks and quizzes…", "Quiz Together");
    let items;
    try { items = (await api.items(gid) || []).filter(it => (it.kind === "deck" || it.kind === "quiz") && CALLS.quizPool(it).length); }
    catch(e) { if (dlg.open) dlg.close(); toast(e.message); return; }
    if (!C.cur) { if (dlg.open) dlg.close(); return; }
    C.items = C.items || {}; C.items[gid] = items;
    const body = items.length ? `<p class="mini" style="margin:0 0 10px">Everyone in the call answers on their own screen, one question at a time. What you miss goes into your review.</p>
      <div class="vcall-qpick" role="radiogroup" aria-label="Deck or quiz">${items.map((it, i) => { const n = CALLS.quizPool(it).length;
        return `<label class="vcall-qitem"><input type="radio" name="item" value="${esc(it.id)}" ${i ? "" : "checked"}><span><b>${esc(it.title || (it.kind === "deck" ? "Deck" : "Quiz"))}</b><span class="mini">${it.kind === "deck" ? "Deck" : "Quiz"} · ${n} question${n === 1 ? "" : "s"}</span></span></label>`; }).join("")}</div>
      <label class="vcall-qn">Questions <select name="n"><option value="5">5</option><option value="10" selected>10</option><option value="20">20</option></select></label>`
      : `<p style="margin:0">Share a deck or a quiz with the group first. Then everyone in the call can answer its questions together.</p>`;
    // sharing one from here: the group's own Share a Quiz and Share a Deck (the call stays on); then Quiz Together again
    const share = items.length ? `<button type="button" class="link-btn" data-act="grp-share-quiz" data-id="${esc(gid)}">Share a Quiz</button>`
      : `<button type="button" class="btn" data-act="grp-share-deck" data-id="${esc(gid)}">Share a Deck</button><button type="button" class="btn primary" data-act="grp-share-quiz" data-id="${esc(gid)}">Share a Quiz</button>`;
    openSheet(`<form class="sheet">${head("Quiz Together")}<div class="sheet-body">${body}</div><div class="sheet-foot">${items.length ? share : ""}<span class="spacer"></span>${items.length ? `<button type="button" class="btn" data-act="close">Cancel</button><button type="button" class="btn primary" data-submit id="vcallQuizGo">Start Quiz</button>` : share}</div></form>`, fd => {
      const it = items.find(x => x.id === fd.get("item")); if (!it) { toast("Pick a deck or a quiz."); return false; }
      startQuiz(gid, it, Number(fd.get("n")) || 10);
      return true;
    });
  }
  async function startQuiz(gid, it, n){
    const m = C.cur; if (!m) return;
    try { await api.quizStart(m.id, it.id, String(it.title || "").slice(0, 300), CALLS.quizBuild(it, n)); C.quizHide = {}; send("quiz"); await loadQuiz(m.id); const el = $("#vcallQuiz"); el && el.scrollIntoView && el.scrollIntoView({block: "nearest", behavior: "smooth"}); }
    catch(e) { toast(e.message); loadQuiz(m.id); }
  }
  async function quizPick(i){
    const m = C.cur, st = m && C.quiz[m.id]; if (!st || st.phase !== "ask") return;
    if ((st.mine || []).some(a => a.q === st.at)) return;
    st.mine = (st.mine || []).concat([{q: st.at, choice: i, correct: null}]); st.answered = (st.answered || []).concat([myId()]); draw();
    try { await api.quizAnswer(st.id, st.at, i); send("quiz"); } catch(e) { toast(e.message); }
    loadQuiz(m.id);
  }
  async function quizStep(step){
    const m = C.cur, st = m && C.quiz[m.id]; if (!st) return;
    const go = async () => { try { await api.quizStep(st.id, st.at, step); send("quiz"); } catch(e) { toast(e.message); } loadQuiz(m.id); };
    if (step === "end") confirmSheet("End the Quiz?", "It stops for everyone in the call. The scores so far stay.", "End Quiz", go); else go();
  }
  const courseFor = gid => { try { const g = (window.SBGROUPS && SBGROUPS.share && SBGROUPS.share.groups ? SBGROUPS.share.groups() : []).find(x => x.id === gid); const c = g && SBGROUPS.share.matchCourse ? SBGROUPS.share.matchCourse(g.course || g.name) : null; const id = c ? (c.id || c) : ""; return typeof id === "string" ? id : ""; } catch(e) { return ""; } };
  // What you missed goes into your own review: a card from a deck you have (yours, or your copy of the group's) is due today; anything
  // else becomes a card in your "Missed in <group> Quizzes" deck, due today
  async function quizReview(gid){
    const m = C.cur, st = m && C.quiz[m.id]; if (!st) return;
    const missed = CALLS.quizMissed(st); if (!missed.length) return;
    let item = null; if (st.itemId) { try { item = await api.item(st.itemId); } catch(e) {} }
    const today = todayISO(), changed = new Map();
    let deck = null;
    if (item && item.kind === "deck") deck = item.user_id === myId() ? state.decks[item.ref_id] : decksArr().find(d => d.sharedFrom && d.sharedFrom.i === item.id);
    let moved = 0, added = 0;
    for (const q of missed) {
      const card = deck && q.kind === "card" ? deck.cards.find(c => (item.user_id === myId() ? c.id : c.sid) === q.id) : null;
      if (card) {
        const d = changed.get(deck.id) || clone(deck), c = d.cards.find(x => x.id === card.id);
        Object.assign(c, {due: today, seen: Math.max(1, c.seen | 0), wrong: (c.wrong | 0) + 1, box: 0}); changed.set(deck.id, d); moved++;
        continue;
      }
      let md = [...changed.values()].find(d => d.callMiss === gid) || decksArr().find(d => d.callMiss === gid);
      md = md ? (changed.get(md.id) || clone(md)) : normDeck({id: uid(), created: Date.now(), name: `Missed in ${groupName(gid) || "Group"} Quizzes`.slice(0, 120), courseId: courseFor(gid), cards: [], callMiss: gid});
      const front = String(q.stem || "").slice(0, 5000), back = String(q.answer || (q.options || [])[q.correct] || "").slice(0, 5000);
      const ex = md.cards.find(c => c.front === front);
      if (ex) Object.assign(ex, {due: today, seen: Math.max(1, ex.seen | 0), wrong: (ex.wrong | 0) + 1, box: 0});
      else md.cards.push({id: uid(), front, back, box: 0, due: today, seen: 1, right: 0, wrong: 1});
      changed.set(md.id, md); added++;
    }
    changed.forEach(d => saveDeck(d, null));
    C.quizHide[st.id] = true; draw();
    const n = moved + added;
    toast(`${n} card${n === 1 ? " is" : "s are"} in your review for today.`, null, {label: "Review", fn: () => { ui.tab = "flashcards"; ui.fc = null; render(); window.scrollTo(0, 0); }});
  }

  /* ---------- Ask Your Calls ---------- */
  async function askCalls(gid, q){
    q = String(q || "").trim();
    if (q.length < 3) { toast("Type a question first."); const i = $("#callSec .vcall-ask-in"); i && i.focus(); return; }
    loadingSheet("Reading your group's calls…", "Ask Your Calls");
    let j;
    try { j = await wk("ask", null, {q}, `?group=${encodeURIComponent(gid)}`); }
    catch(e) {
      if (dlg.open) dlg.close();
      const per = (C.info[gid] || {}).asks_per_day;
      if (e.code === "limit" && per && !isProGroup(gid)) { toast(`You've asked today's ${per} questions. Pro groups get 40 a day.`, null, upsell(gid, "Pro groups ask their calls 40 questions a day.")); return; }
      toast(e.code === "empty" ? "Your group has no notes from calls yet." : e.message); return;
    }
    if (!dlg.open && C.pageGid !== gid) return;
    const src = (j.sources || []).map(x => `<li><button type="button" class="vcall-src" data-act="call-src" data-id="${esc(x.call)}"><span class="mini">${esc(CALLS.day(x.startedAt))}${x.atMs != null ? ` · ${esc(x.who || "Someone")} at ${esc(CALLS.at(x.atMs))}` : " · recap"}</span><q>${esc(x.quote)}</q></button></li>`).join("");
    openSheet(`<div class="sheet vcall-asks">${head("Ask Your Calls")}<div class="sheet-body"><p class="vcall-askq">${esc(q)}</p><p class="vcall-askans${j.found ? "" : " is-none"}">${esc(j.answer)}</p>
      ${src ? `<p class="vcall-h">From Your Calls</p><ul class="vcall-srcs">${src}</ul>` : ""}<p class="mini" style="margin:12px 0 0">AI answers from your calls' recaps and transcripts. Check the quotes.</p></div>
      <div class="sheet-foot"><span class="spacer"></span><button type="button" class="btn" data-act="close">Close</button><button type="button" class="btn primary" data-act="call-ask-again">Ask Another</button></div></div>`);
    const i = $("#callSec .vcall-ask-in"); if (i) i.value = "";
  }
  async function openSource(gid, callId){
    if (!(C.recaps[gid] || []).some(r => r.call_id === callId)) {
      const r = await api.recap(callId).catch(() => null);
      if (!r) { toast("That call's notes aren't there anymore."); return; }
      C.recaps[gid] = (C.recaps[gid] || []).concat([r]);
    }
    recapSheet(gid, callId);
  }

  function pastHtml(gid){
    const live = C.calls[gid] && C.calls[gid].id;
    const rs = (C.recaps[gid] || []).filter(r => !inCall(gid) || r.call_id !== live), have = new Set(rs.map(r => r.call_id));
    const rows = rs.slice(0, 4).map(r => { const n = ((r.recap && r.recap.actionItems) || []).length;
      return `<li><button class="vcall-past" data-act="call-open-recap" data-id="${esc(r.call_id)}"><span class="vcall-pic">${NOTE}</span><span class="vcall-ptxt"><b>${esc(CALLS.day(r.started_at))}</b><span class="mini">${esc(String(r.recap && r.recap.summary || "").slice(0, 90))}${r.recap && r.recap.summary && r.recap.summary.length > 90 ? "…" : ""}</span></span><span class="vcall-pn2">${n ? `${n} task${n === 1 ? "" : "s"}` : ""}${r.stale ? " · changed" : ""}</span></button></li>`; });
    const hd = (C.info[gid] || {}).history_days | 0, hid = (C.info[gid] || {}).hidden_recaps | 0;
    const todo = (C.noted[gid] || []).filter(c => !have.has(c.id) && (!hd || Date.now() - ts(c.started_at) < hd * 86400000)).slice(0, 2).map(c => `<li><div class="vcall-past is-todo"><span class="vcall-pic">${NOTE}</span><span class="vcall-ptxt"><b>${esc(CALLS.day(c.started_at))}</b><span class="mini">This call had notes. Make them into a recap with tasks.</span></span><button class="btn small" data-act="call-make" data-id="${esc(c.id)}">Make Notes</button></div></li>`);
    const older = hid && paywallOn() && !isProGroup(gid) ? `<p class="mini vcall-older">${hid} older call ${hid === 1 ? "recap is" : "recaps are"} saved for your group. Free groups see the last ${hd} days; Pro groups see them all. ${proBtn(gid, "Pro groups see every call's notes.")}</p>` : "";
    if (!rows.length && !todo.length) return older ? `<div class="vcall-card vcall-pastc"><p class="vcall-h">Notes From Calls</p>${older}</div>` : "";
    const askBox = C.ask && rows.length ? `<div class="vcall-ask"><span class="vcall-ask-ic">${ASK}</span><input type="search" class="vcall-ask-in" maxlength="300" enterkeyhint="search" placeholder="Ask your calls: what did we decide about…?" aria-label="Ask your group's calls a question"><button type="button" class="btn small" data-act="call-ask">Ask</button></div>` : "";
    return `<div class="vcall-card vcall-pastc"><p class="vcall-h">Notes From Calls</p>${askBox}<ul class="vcall-list">${todo.join("")}${rows.join("")}</ul>${older}</div>`;
  }
  function paintTalk(){ $$("#callSec .vcall-person, #callBar .vcall-person").forEach(li => li.classList.toggle("is-talking", C.speaking.has(li.dataset.uid))); }
  function paintCaps(){
    const box = $("#vcallCaps"); if (!box) return;
    const now = Date.now(), list = C.caps.filter(c => now - c.t < 60000).slice(-3);
    box.innerHTML = list.length ? list.map(c => `<p><b>${esc(c.uid === myId() ? "You" : c.name || "Someone")}</b> ${esc(c.text)}</p>`).join("") : `<p class="mini">Captions show here as people talk.</p>`;
  }

  /* The bar that follows you to other tabs while you're in a call (and to the group's other tabs: the call card is in Chat) */
  document.addEventListener("click", e => { if (C.cur && e.target.closest && e.target.closest('[data-act="grp-tab"]')) setTimeout(updateBar, 0); });
  function updateBar(){
    const sec = $("#callSec"), m = C.cur, show = !!m && !(ui.tab === "groups" && ui.grp === m.gid && sec && sec.dataset.gid === m.gid && !sec.closest("[hidden]"));
    let bar = $("#callBar");
    if (!show) { if (bar) bar.remove(); return; }
    if (!bar) { bar = document.createElement("div"); bar.id = "callBar"; bar.className = "vcall-bar"; bar.setAttribute("role", "region"); bar.setAttribute("aria-label", "Group call"); document.body.appendChild(bar); }
    const ps = here(m.gid);
    const html = `<button class="vcall-bopen" data-act="call-open"><span class="vcall-dot" aria-hidden="true"></span><span class="vcall-bt"><b>${esc(groupName(m.gid) || "Group Call")}</b><span class="mini">${ps.length} in the call${m.recording ? " · Notes on" : ""}${m.focus === "focus" ? " · Focusing" : ""}</span></span></button>
      <ul class="vcall-people">${ps.slice(0, 4).map(p => `<li class="vcall-person" data-uid="${esc(p.user_id)}">${face(m.gid, p.user_id, p.display_name, 26)}</li>`).join("")}</ul>
      ${(sh => sh ? `<button class="vcall-btn sm vcall-bshow" data-act="call-show-open" aria-label="Open ${esc(sh.name || "the board")}, showing in the call">${BOARD}</button>` : "")(sharedOf(m.gid))}
      <button class="vcall-btn sm${m.muted ? " is-off" : ""}" data-act="call-mute" aria-label="${m.muted ? "Unmute" : "Mute"}">${m.muted ? MICOFF : MIC}</button>
      <button class="vcall-btn sm vcall-leave" data-act="call-leave" aria-label="Leave the call">${LEAVE}</button>`;
    if (bar._sig !== html) { bar._sig = html; bar.innerHTML = html; paintTalk(); }
  }

  /* ---------- Sheets ---------- */
  function askYesNo(title, text, yes){ return new Promise(res => { let done = false; confirmSheet(title, text, yes, () => { done = true; res(true); }); const d = dlg; const h = () => { d.removeEventListener("close", h); setTimeout(() => res(done), 0); }; d.addEventListener("close", h); }); }
  function consentSheet(){
    const m = C.cur; if (!m) return;
    const call = C.calls[m.gid]; if (!call || !call.notes_on) return;
    openSheet(`<form class="sheet vcall-consent">${head("Take Notes on This Call?")}<div class="sheet-body">
      <p style="margin:0">${esc(call.notes_by === myId() ? "You turned on notes." : nameOf(m.gid, call.notes_by) + " turned on notes.")} If you say <b>Include Me</b>, what you say is turned into text for the group's notes, with your name.</p>
      <ul class="vcall-facts"><li>Audio is never saved. Only the words are.</li><li>Each person decides for themselves. If you say <b>Not Me</b>, your voice is never turned into text.</li><li>You can change your mind any time, and delete your lines afterwards.</li><li>The transcript is deleted after 30 days. The recap stays with the group.</li></ul>
    </div><div class="sheet-foot"><span class="spacer"></span><button type="button" class="btn" data-act="call-consent-no">Not Me</button><button type="button" class="btn primary" data-act="call-consent-yes">Include Me</button></div></form>`);
  }
  async function answerConsent(yes){
    const m = C.cur; if (!m) return;
    if (dlg.open) dlg.close();
    try { await api.consent(m.id, yes); const cs = C.consents[m.id] = (C.consents[m.id] || []).filter(c => c.user_id !== myId()); cs.push({user_id: myId(), included: yes}); nudge(); applyNotes(); statusOut(); draw();
      toast(yes ? "You're in the notes. Your words show with your name." : "You're not in the notes. Your voice won't be turned into text."); }
    catch(e) { toast(e.message); }
  }
  async function toggleNotes(){
    const m = C.cur; if (!m) return;
    const call = C.calls[m.gid];
    if (call && call.notes_on) {
      confirmSheet("Turn Off Notes?", "Nobody's words are added to the notes after this. What's in them already stays.", "Turn Off", async () => {
        try { await api.notes(m.id, false); call.notes_on = false; m.notesOn = false; applyNotes(); nudge(); draw(); } catch(e) { toast(e.message); }
      });
      return;
    }
    openSheet(`<form class="sheet">${head("Take Notes on This Call?")}<div class="sheet-body">
      <p style="margin:0">Everyone in the call is asked first. Only the people who say <b>Include Me</b> are in the notes. Audio is never saved.</p>
      <p class="mini" style="margin:0">When the call ends you get a recap: what was decided, what's still open, and the tasks people took on, ready to add to the group's tasks.</p>
    </div><div class="sheet-foot"><span class="spacer"></span><button type="button" class="btn" data-act="close">Cancel</button><button type="button" class="btn primary" data-submit>Ask Everyone</button></div></form>`, () => {
      (async () => {
        try { const r = await api.notes(m.id, true); const c = Object.assign({}, r); delete c.limits; C.calls[m.gid] = c; m.notesOn = true; nudge(); draw(); consentSheet(); loadGroup(m.gid, true); }
        catch(e) { toast(e.message, null, e.kind === "NOTES_LIMIT" ? upsell(m.gid, "Pro groups take notes in every call.") : null); }
      })();
      return true;
    });
  }
  async function catchUp(){
    const m = C.cur; if (!m) return;
    const b = $('[data-act="call-catchup"]'); if (b) { b.disabled = true; b.textContent = "Catching up…"; }
    try { const j = await wk("catchup", m.id, {}); m.catchUp = false; draw();
      openSheet(`<div class="sheet">${head("What You Missed")}<div class="sheet-body"><p style="margin:0">${esc(j.text)}</p></div><div class="sheet-foot"><span class="spacer"></span><button type="button" class="btn primary" data-act="close">Got It</button></div></div>`); }
    catch(e) { toast(e.message); if (b) { b.disabled = false; b.textContent = "Catch Me Up"; } }
  }

  /* The recap */
  async function makeRecap(gid, callId, quiet){
    if (!quiet) loadingSheet("Making the notes…");
    try {
      const j = await wk("recap", callId, {}, tzQ());
      C.recaps[gid] = [{call_id: callId, group_id: gid, started_at: (C.noted[gid] || []).concat(C.calls[gid] ? [C.calls[gid]] : []).find(c => c.id === callId)?.started_at || new Date().toISOString(), recap: j.recap, stale: false}]
        .concat((C.recaps[gid] || []).filter(r => r.call_id !== callId));
      draw();
      const fresh = await api.recap(callId).catch(() => null);
      if (fresh) C.recaps[gid] = [fresh].concat((C.recaps[gid] || []).filter(r => r.call_id !== callId));
      if (quiet && ui.tab === "groups" && ui.grp === gid && !dlg.open) recapSheet(gid, callId);
      else if (!quiet) recapSheet(gid, callId);
      else toast("The notes from your call are ready.", null, {label: "Open", fn: () => { ui.tab = "groups"; ui.grp = gid; render(); setTimeout(() => recapSheet(gid, callId), 300); }});
    } catch(e) { if (dlg.open && !quiet) dlg.close(); if (!quiet || e.code !== "empty") toast(e.code === "empty" ? "Nobody's words are in the notes yet, so there's nothing to recap." : e.message); }
  }
  function loadingSheet(t, title){ openSheet(`<div class="sheet">${head(title || "Notes From the Call")}<div class="sheet-body"><p class="mini" style="margin:0"><span class="ai-spin" aria-hidden="true"></span> ${esc(t)}</p></div></div>`); }
  function recapSheet(gid, callId){
    const r = (C.recaps[gid] || []).find(x => x.call_id === callId); if (!r) return;
    const rc = r.recap || {}, ms = members(gid), rows = CALLS.taskRows(rc, ms).filter(t => !t.dismissed), proj = isProject(gid);
    const opts = sel => `<option value="">${sel || !proj ? "Nobody yet" : "Choose who… (or leave open)"}</option>${ms.map(mm => `<option value="${esc(mm.id)}" ${mm.id === sel ? "selected" : ""}>${esc(mm.id === myId() ? mm.name + " (You)" : mm.name)}</option>`).join("")}`;
    const list = (title, xs) => xs && xs.length ? `<section class="vcall-rs"><h3>${esc(title)}</h3><ul>${xs.map(x => `<li>${esc(x)}</li>`).join("")}</ul></section>` : "";
    const taskHtml = rows.length ? `<section class="vcall-rs"><h3>${proj ? "Tasks for the Project" : "Tasks From the Call"}</h3><ul class="vcall-tasks">${rows.map(t => `<li class="vcall-task${t.linked ? " is-added" : ""}" data-i="${t.i}">
        <label class="vcall-tick">${t.linked ? `<span class="vcall-done" aria-label="Added">✓</span>` : `<input type="checkbox" name="on${t.i}" ${t.on ? "checked" : ""} aria-label="Add this task">`}</label>
        <div class="vcall-tbody"><input type="text" name="t${t.i}" value="${esc(t.title)}" maxlength="200" aria-label="Task" ${t.linked ? "disabled" : ""}>
          <div class="vcall-tmeta"><select name="a${t.i}" aria-label="Who" ${t.linked ? "disabled" : ""}>${opts(t.assignee)}</select><input type="date" name="d${t.i}" value="${esc(t.due)}" aria-label="Due" ${t.linked ? "disabled" : ""}>
          ${t.linked ? `<span class="mini vcall-ans">${t.answer === "accepted" ? "Added · accepted" : t.answer === "not_mine" ? "Added · not theirs, so unassigned" : t.assignee ? "Added · waiting for them to accept" : "Added"}</span>` : t.matches ? `<span class="mini">Already a group task: updates it</span>` : ""}</div>
          ${t.evidence ? `<q>${esc(t.evidence)}</q>` : ""}<span class="mini vcall-when">${esc(nameOf(gid, (rc.actionItems[t.i] || {}).speaker || ""))} at ${esc(CALLS.at(t.atMs))}</span></div></li>`).join("")}</ul></section>` : "";
    const todo = rows.filter(t => !t.linked).length;
    openSheet(`<form class="sheet vcall-recap">${head("Notes From the Call")}<div class="sheet-body">
      <p class="mini vcall-rmeta">${esc(CALLS.day(r.started_at))}${r.ended_at ? " · " + esc(CALLS.len(r.started_at, r.ended_at)) : ""}${(r.people || []).length ? " · " + esc(r.people.map(p => p.name).join(", ")) : ""}${r.stale ? ` · <b>Someone deleted their lines since.</b> <button type="button" class="link-btn" data-act="call-make" data-id="${esc(callId)}">Make Again</button>` : ""}</p>
      ${rc.summary ? `<p class="vcall-sum">${esc(rc.summary)}</p>` : ""}
      ${list("Decided", rc.decisions)}${list("Still Open", rc.openQuestions)}${taskHtml}
      ${rc.studyNotes ? `<section class="vcall-rs"><h3>Study Notes</h3><div class="vcall-study">${esc(rc.studyNotes).replace(/\n/g, "<br>")}</div><button type="button" class="btn small" data-act="call-study" data-id="${esc(callId)}">Save as a Note and Make Cards</button></section>` : ""}
      <details class="vcall-tr" data-id="${esc(callId)}"><summary>Transcript</summary><div class="vcall-trb"><p class="mini">Loading…</p></div></details>
    </div><div class="sheet-foot"><button type="button" class="btn" data-act="call-post" data-id="${esc(callId)}">Post to Group Chat</button><span class="spacer"></span><button type="button" class="btn" data-act="close">Close</button>${todo ? `<button type="button" class="btn primary" data-submit id="vcallAdd">${proj ? "Add to Project" : "Add Tasks"}</button>` : ""}</div></form>`, fd => {
      const pick = rows.filter(t => !t.linked && fd.get("on" + t.i)).map(t => Object.assign({}, t, {title: String(fd.get("t" + t.i) || "").trim().slice(0, 200), assignee: String(fd.get("a" + t.i) || ""), due: String(fd.get("d" + t.i) || "")})).filter(t => t.title);
      if (!pick.length) { toast("Tick the tasks to add."); return false; }
      addTasks(gid, r, pick);
      return false;
    });
    const f = $("form.vcall-recap", dlg);
    const count = () => { const n = $$('.vcall-tasks input[type="checkbox"]:checked', f).length, b = $("#vcallAdd"); if (b) b.textContent = n ? `Add ${n} Task${n === 1 ? "" : "s"}${proj ? " to Project" : ""}` : proj ? "Add to Project" : "Add Tasks"; };
    if (f) { f.addEventListener("change", count); count();
      const tr = $(".vcall-tr", f); tr && tr.addEventListener("toggle", () => { if (tr.open && !tr._loaded) { tr._loaded = true; transcript(gid, callId, $(".vcall-trb", tr)); } }); }
  }
  async function transcript(gid, callId, box){
    try {
      const ls2 = await api.lines(callId) || [];
      const mine = ls2.some(l => l.user_id === myId());
      box.innerHTML = (ls2.length ? ls2.map(l => `<p><span class="mini">${esc(CALLS.at(l.start_ms))}</span> <b>${esc(l.user_id === myId() ? "You" : l.speaker_name || "Someone")}</b> ${esc(l.text)}</p>`).join("") : `<p class="mini">The transcript is deleted after 30 days. The recap above stays.</p>`)
        + (mine ? `<p><button type="button" class="link-btn" data-act="call-droplines" data-id="${esc(callId)}">Delete My Lines</button></p>` : "");
    } catch(e) { box.innerHTML = `<p class="mini">${esc(e.message)}</p>`; }
  }
  async function addTasks(gid, r, pick, quiet){
    const b = quiet ? null : $("#vcallAdd"); if (b) { b.disabled = true; b.textContent = "Adding…"; }
    try {
      const list = pick.some(t => !t.matches) ? await targetList(gid) : null;
      // One that's refused (someone else's task, say) doesn't stop the rest
      let n = 0, why = "";
      for (const t of pick) try {
        const speaker = nameOf(gid, ((r.recap.actionItems || [])[t.i] || {}).speaker || "");
        let task;
        if (t.matches) task = await api.updTask(t.matches, Object.assign({}, t.assignee ? {assignee_id: t.assignee} : {}, t.due ? {due_at: t.due} : {}));
        else task = await api.addTask(list.id, t.title, t.assignee, t.due, CALLS.taskNote(t, r.started_at, speaker));
        const id = (task && task.id) || t.matches;
        if (id) { if (t.key) await api.link(r.call_id, t.key, id).catch(() => {}); n++; }
      } catch(e) { why = cErr(e).message; }
      if (!n && why) throw new Error(why);
      const fresh = await api.recap(r.call_id).catch(() => null);
      if (fresh) C.recaps[gid] = [fresh].concat((C.recaps[gid] || []).filter(x => x.call_id !== r.call_id));
      nudge(); draw();
      if (quiet) return n;
      toast(`Added ${n} task${n === 1 ? "" : "s"} to ${isProject(gid) ? `the project${list ? ` (${list.title})` : ""}` : "the group's tasks"}. Everyone with a task is asked to accept it.${n < pick.length && why ? ` ${pick.length - n === 1 ? "One" : pick.length - n} couldn't be added: ${why}` : ""}`);
      // drawn again from the group's own copy, so what was added is ticked off and can't be added twice
      recapSheet(gid, r.call_id);
      return n;
    } catch(e) { toast(cErr(e).message); if (b) { b.disabled = false; b.textContent = "Add Tasks"; } return 0; }
  }
  async function postRecap(gid, callId, btn){
    const r = (C.recaps[gid] || []).find(x => x.call_id === callId); if (!r) return;
    const n = ((r.recap.actionItems || []).filter(x => x.taskId)).length;
    if (btn) btn.disabled = true;
    try { await api.post(gid, CALLS.chatText(r.recap, r.started_at, n)); toast("Posted the notes to the group chat."); }
    catch(e) { toast(e.message); if (btn) btn.disabled = false; }
  }
  function saveStudy(gid, callId){
    const r = (C.recaps[gid] || []).find(x => x.call_id === callId); if (!r || !r.recap.studyNotes) return;
    let cid = "";
    try { const g = (window.SBGROUPS && SBGROUPS.share && SBGROUPS.share.groups ? SBGROUPS.share.groups() : []).find(x => x.id === gid); const c = g && SBGROUPS.share.matchCourse ? SBGROUPS.share.matchCourse(g.course || g.name) : null; cid = c ? (c.id || c) : ""; } catch(e) {}
    if (typeof cid !== "string") cid = "";
    const text = `Study call: ${groupName(gid)} (${CALLS.day(r.started_at)})\n\n${r.recap.studyNotes}`.slice(0, 20000);
    const n = typeof addNoteText === "function" ? addNoteText(text, cid, "blue", {lecAt: iso(new Date(r.started_at))}) : null;
    if (dlg.open) dlg.close();
    if (!n) { toast("Couldn't save the note."); return; }
    toast("Saved as a note in your Notes.", null, window.SBLC ? {label: "Make Cards", fn: () => SBLC.makeCards(n.id)} : null);
  }

  /* ---------- Actions ---------- */
  hook("act", (act, el, id) => {
    if (!act.startsWith("call-")) return false;
    const gid = C.pageGid;
    switch (act) {
      case "call-start": if (gid) joinCall(gid, true, el); return true;
      case "call-join": if (gid) joinCall(gid, false, el); return true;
      case "call-leave": leaveCall(); return true;
      case "call-mute": if (C.cur) { if (!C.cur.muted && C.focusMuted) C.focusMuted = false; setMute(!C.cur.muted); } return true;
      case "call-talk": if (C.cur) { C.cur.talkAnyway = true; C.focusMuted = false; setMute(false); } return true;
      case "call-notes": toggleNotes(); return true;
      case "call-consent": consentSheet(); return true;
      case "call-consent-yes": answerConsent(true); return true;
      case "call-consent-no": answerConsent(false); return true;
      case "call-pro": { const g2 = gid || (C.cur && C.cur.gid); if (g2) proGo(g2, id, el.dataset.r); return true; }
      case "call-caps": {
        // captions come from the notes: with notes off, say so instead of a dead button
        const cg = C.cur && C.calls[C.cur.gid];
        if (cg && !cg.notes_on) { toast("Captions come from the call's notes. Tap Take Notes to turn them on."); return true; }
        C.capsOn = !C.capsOn; draw(); return true;
      }
      case "call-catchup": catchUp(); return true;
      case "call-recap-now": if (C.cur) makeRecap(C.cur.gid, C.cur.id, false); return true;
      case "call-make": if (gid) makeRecap(gid, id, false); return true;
      case "call-open-recap": if (gid) recapSheet(gid, id); return true;
      case "call-heard-add": if (gid) heardAdd(gid, id, el); return true;
      case "call-heard-no": if (gid) heardNo(gid, id); return true;
      case "call-heard-check": liveCheck(true); return true;
      case "call-board": if (C.cur) boardPicker(C.cur.gid); return true;
      case "call-show-open": if (C.cur) openShown(C.cur.gid); return true;
      case "call-show-stop": if (C.cur) stopShow(C.cur.gid); return true;
      case "call-quiz": if (C.cur) quizPicker(C.cur.gid); return true;
      case "call-quiz-pick": quizPick(Number(id)); return true;
      case "call-quiz-step": quizStep(id); return true;
      case "call-quiz-review": if (C.cur) quizReview(C.cur.gid); return true;
      case "call-quiz-hide": C.quizHide[id] = true; draw(); return true;
      case "call-ask": { const i = $("#callSec .vcall-ask-in"); if (gid) askCalls(gid, i ? i.value : ""); return true; }
      case "call-ask-again": { if (dlg.open) dlg.close(); const i = $("#callSec .vcall-ask-in"); if (i) { i.scrollIntoView && i.scrollIntoView({block: "center"}); i.focus(); } return true; }
      case "call-src": if (gid) openSource(gid, id); return true;
      case "call-post": if (gid) postRecap(gid, id, el); return true;
      case "call-study": if (gid) saveStudy(gid, id); return true;
      case "call-droplines": confirmSheet("Delete Your Lines?", "Everything you said is removed from this call's transcript. The recap is marked so the group can make it again.", "Delete My Lines", async () => {
        try { const n = await api.dropLines(id); toast(n ? `Deleted ${n} line${n === 1 ? "" : "s"}.` : "You had no lines in this call."); if (gid) loadGroup(gid, true); } catch(e) { toast(e.message); } }); return true;
      case "call-accept": case "call-notmine": { const [cid, task] = String(id).split("|"); el.disabled = true;
        api.answer(cid, task, act === "call-accept").then(() => { toast(act === "call-accept" ? "It's yours. It's in your group's tasks." : "Got it. The task is unassigned for the group."); if (gid) loadGroup(gid, true); nudge(); }).catch(e => { el.disabled = false; toast(e.message); });
        return true; }
      case "call-remove": { const m = C.cur; if (!m) return true; const who = nameOf(m.gid, id);
        confirmSheet(`Remove ${who}?`, `${who} leaves the call and can't come back into this one. They stay in the group.`, "Remove", async () => {
          try { await api.remove(m.id, id); nudge(); loadGroup(m.gid, true); } catch(e) { toast(e.message); } }); return true; }
      case "call-end": { const m = C.cur; if (!m) return true;
        confirmSheet("End the Call for Everyone?", "Everyone leaves the call now. If notes were on, you can make the recap afterwards.", "End Call", async () => {
          try { await api.end(m.id); nudge(); await leaveCall(true); toast("The call has ended."); } catch(e) { toast(e.message); } }); return true; }
      case "call-open": if (C.cur) { if (dlg.open) dlg.close(); ui.tab = "groups"; ui.grp = C.cur.gid; render(); window.scrollTo(0, 0); } return true;
      case "call-retry": if (gid) { C.err[gid] = ""; C.loaded[gid] = false; draw(); loadGroup(gid, true); } return true;
    }
    return false;
  });

  /* ---------- Hooks ---------- */
  function checkUser(){
    const id = online() ? myId() : null;
    if (C.uid === id) return;
    if (C.cur) cleanup();
    disconnect();
    Object.assign(C, {uid: id, calls: {}, people: {}, consents: {}, recaps: {}, noted: {}, info: {}, loaded: {}, loading: {}, err: {}, setup: false, pick: {}, lists: {}, listPick: {}, quiz: {}, quizHide: {}});
  }
  hook("render", tab => {
    checkUser();
    const gid = tab === "groups" && ui.grp && online() && $("#grpDetail") ? ui.grp : null;
    // coming back to a group reads it again: nothing told this page about its calls while you were elsewhere
    const back = gid !== C.pageGid; C.pageGid = gid;
    if (gid) {
      if ((!C.loaded[gid] || back) && !C.loading[gid]) loadGroup(gid);
      connect(C.cur ? C.cur.gid : C.out ? C.out.gid : gid);
      draw();
    } else if (!C.cur && !C.out) disconnect();
    updateBar();
  });
  // A call you were in when the page closed: say so (the audio can't carry on through a reload)
  hook("boot", () => {
    setTimeout(async () => { try { const s = JSON.parse(ls("sb:call:" + myId()) || "null"); if (s && s.id && !C.cur && online() && !(await heldCall(s.id)) && !C.cur) { ls("sb:call:" + myId(), null); api.leave(s.id).catch(() => {});
      toast("You left your group call when Studyboard closed.", null, {label: "Rejoin", fn: () => { ui.tab = "groups"; ui.grp = s.gid; render(); setTimeout(() => joinCall(s.gid, false), 600); }}); } } catch(e) {} }, 2500);
  });
  // back from another tab or app: the live channel may have slept
  document.addEventListener("visibilitychange", () => { if (!document.hidden && C.pageGid && C.loaded[C.pageGid]) peek(C.pageGid); });
  window.addEventListener("pagehide", () => { const m = C.cur; if (m) { try { api.leave(m.id, rxTake()); } catch(e) {} } });

  window.SBCALLS = {CALLS,
    state: () => ({cur: C.cur ? Object.assign({}, C.cur) : null, speaking: [...C.speaking], caps: C.caps.slice(), listening: T ? T.listening() : [], calls: Object.assign({}, C.calls), recaps: Object.assign({}, C.recaps), info: Object.assign({}, C.info), focusMuted: C.focusMuted}),
    inCall: () => !!C.cur,
    // fetch a group's calls, notes and Free/Pro limits again (after Pro is given to or taken from it)
    refresh: gid => loadGroup(gid || C.pageGid, true).then(draw)};
})();
