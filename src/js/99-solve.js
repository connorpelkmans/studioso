/* ===== module: 99-solve.js ===== */
/* Stuck? (was Solve a Problem; Studyboard Pro, a few free every two weeks with any AI set up, PLAN.runsLeft("solve")).
   Its doorway is the problem it's for: "Stuck?" on a problem set or homework task's sheet and its row in Today's Plan
   (99-pro-moments.js), as well as the companion's chat and Search.
   A student photographs or types one homework question, in any subject, and gets it worked the way a good tutor would:
   - The question, as the AI read it, so a misread photo is caught before the working is trusted.
   - How to think about it: what the question is really asking and the one idea or method that unlocks it.
   - The steps, each doing one thing: what the step does, the working, and why (so the method can be reused). They open one at a
     time by default (Show Next Step), so the student can try the next move first; Show All Steps opens the rest at once.
     Any step can be explained again more simply, in place.
   - The answer, a quick way to check it, and the mistake most often made on this kind of question.
   - Try a Similar One: a new question of the same kind, with a hint and its answer to open when ready.
   This follows what the research on worked examples supports: a worked example with the reason for each step, then a similar
   problem to do yourself (the worked-example effect and fading; Sweller and Cooper 1985, Renkl 2014), and a self-check.
   Numbers: each arithmetic calculation is written by the AI as [[expression]] and worked out by the app (SBMATHAI.fill), so the
   arithmetic is exact whatever the model.
   The result can be saved as a note under a course. With a course that has an exam coming up, the question and its answer go to
   that exam's practice pool (SBPREP.poolAdd, src "solve"), and so does the similar one once the student says whether they could
   do it (marked missed when they couldn't), so Quick Check asks them again and readiness counts them. The photo is not kept.
   The pure part (the note's text, cleaning the AI's reply) is between SOLVE-START and SOLVE-END and unit tested in tests/solve.test.js. */
(() => {
/*SOLVE-START*/
const SOLVE = (() => {
  const str = v => String(v == null ? "" : v).trim();
  const KINDS = ["calculation", "concept", "choice", "writing", "other"];
  // the AI's reply, made safe to draw: strings trimmed, 1 to 8 steps that each have working, an answer
  function clean(d, fill){
    d = d && typeof d === "object" ? d : {};
    const f = s => { s = str(s); try { return fill ? str(fill(s)) : s; } catch (e) { return s; } };
    const steps = (Array.isArray(d.steps) ? d.steps : []).map(s => ({title: str(s && s.title), work: f(s && s.work), why: str(s && s.why)})).filter(s => s.work || s.title).slice(0, 8);
    const sim = d.similar && typeof d.similar === "object" ? {question: f(d.similar.question), hint: str(d.similar.hint), answer: f(d.similar.answer)} : null;
    return {readable: d.readable !== false, subject: str(d.subject).slice(0, 40), question: str(d.question), kind: KINDS.includes(d.kind) ? d.kind : "other", idea: str(d.idea), steps,
      answer: f(d.answer), check: f(d.check), mistake: str(d.mistake), similar: sim && sim.question && sim.answer ? sim : null, note: str(d.note)};
  }
  const ok = r => !!r && r.readable && r.steps.length > 0 && !!r.answer;
  // the worked solution as a note's text
  function noteText(r){
    const L = [`Solved: ${r.question}`];
    if (r.idea) L.push("", "How to think about it", r.idea);
    L.push("", "Steps");
    r.steps.forEach((s, i) => { L.push(`${i + 1}. ${s.title || "Step " + (i + 1)}`); if (s.work) L.push(s.work); if (s.why) L.push(`Why: ${s.why}`); });
    L.push("", `Answer: ${r.answer}`);
    if (r.check) L.push(`Check: ${r.check}`);
    if (r.mistake) L.push(`Watch out: ${r.mistake}`);
    if (r.similar) L.push("", `Try a similar one: ${r.similar.question}`, `Answer: ${r.similar.answer}`);
    return L.join("\n").slice(0, 7900);
  }
  /* A worked question kept on its task (t.solved, the last 5), to read again: short, as the task is synced. Text is cut at a word (never inside
     a formula), and one still long after that loses its extras first: the similar question, the mistake, the check, then each step's why. */
  const KEEP = 5, MAX = 3200;
  const cut = (s, n) => { s = str(s); if (s.length <= n) return s; let c = s.slice(0, n - 1); const sp = c.lastIndexOf(" "); if (sp > n * 0.6) c = c.slice(0, sp); if ((c.match(/(^|[^\\])\$/g) || []).length % 2) c = c.slice(0, c.lastIndexOf("$")); return c.trim() + "…"; };
  function pack(r, at){
    const x = {at, s: r.subject || undefined, q: cut(r.question, 500), i: cut(r.idea, 260) || undefined, st: r.steps.map(s => ({t: cut(s.title, 90), w: cut(s.work, 420), y: cut(s.why, 160) || undefined})), a: cut(r.answer, 500), c: cut(r.check, 200) || undefined, m: cut(r.mistake, 200) || undefined,
      sim: r.similar ? {q: cut(r.similar.question, 300), h: cut(r.similar.hint, 160) || undefined, a: cut(r.similar.answer, 300)} : undefined};
    const big = () => JSON.stringify(x).length > MAX;
    ["sim", "m", "c"].forEach(k => { if (big()) delete x[k]; });
    if (big()) x.st.forEach(s => { delete s.y; });
    if (big()) x.st.forEach(s => { s.w = cut(s.w, 240); });
    return x;
  }
  const unpack = x => clean({readable: true, subject: x.s, question: x.q, idea: x.i, steps: (Array.isArray(x.st) ? x.st : []).map(s => ({title: s && s.t, work: s && s.w, why: s && s.y})), answer: x.a, check: x.c, mistake: x.m, similar: x.sim ? {question: x.sim.q, hint: x.sim.h, answer: x.sim.a} : null});
  const kept = list => (Array.isArray(list) ? list : []).filter(x => x && x.q && x.a && Array.isArray(x.st) && x.st.length && Number(x.at) > 0);
  // the same question worked again takes the place of the one before
  const keep = (list, x) => kept(list).filter(y => y.q !== x.q).concat([x]).slice(-KEEP);
  return {clean, ok, noteText, cut, pack, unpack, kept, keep, KINDS};
})();
/*SOLVE-END*/

const locked = () => { try { return !!(window.SBPRO && SBPRO.locked()); } catch (e) { return false; } };
const left = () => { try { return PLAN.runsLeft("solve"); } catch (e) { return 0; } };
// why the AI couldn't solve it, in a sentence or two at most (the full note shows only with a worked solution)
const shortNote = t => { t = String(t || "").replace(/\s+/g, " ").trim(); if (t.length <= 160) return t; const cut = t.slice(0, 160), at = cut.lastIndexOf(" "); return (at > 80 ? cut.slice(0, at) : cut) + "…"; };
const WHY = "Stuck? Photograph or type any homework question and get it worked step by step, with the reason for each step and a similar one to try.";
const SCHEMA = {type: "OBJECT", properties: {
  readable: {type: "BOOLEAN", description: "false when the question can't be read or isn't a question"},
  subject: {type: "STRING", description: "The subject in one or two words, like Biology or Algebra"},
  question: {type: "STRING", description: "The one question you are answering, written out in full as you read it"},
  kind: {type: "STRING", enum: SOLVE.KINDS},
  idea: {type: "STRING", description: "How to think about it: what the question is really asking and the one idea or method that unlocks it. One or two plain sentences."},
  steps: {type: "ARRAY", items: {type: "OBJECT", properties: {
    title: {type: "STRING", description: "What this step does, as an action in a few words"},
    work: {type: "STRING", description: "The working or reasoning for this step"},
    why: {type: "STRING", description: "Why this step, in one short sentence"}}, required: ["title", "work", "why"]}},
  answer: {type: "STRING", description: "The final answer. For a written question, a model answer of the length its marks suggest."},
  check: {type: "STRING", description: "One quick way to check the answer or see that it makes sense"},
  mistake: {type: "STRING", description: "The mistake students most often make on this kind of question"},
  similar: {type: "OBJECT", properties: {question: {type: "STRING"}, hint: {type: "STRING"}, answer: {type: "STRING"}}, required: ["question", "hint", "answer"]},
  note: {type: "STRING", description: "Only when needed: which question you did out of several, what couldn't be read, or what is missing"}},
  required: ["readable", "question", "steps", "answer"]};
const SYSTEM = `You are a patient tutor helping a student who is stuck on one homework question. It can be any subject: maths, physics, chemistry, biology, economics, history, geography, languages, literature, computing. Teach it so they could do the next one alone.

How to teach it:
- "idea": first say what the question is really asking and the one idea or method that unlocks it, in one or two plain sentences. For a written question, say what its command word (explain, compare, describe, evaluate, discuss) is asking for.
- "steps": 3 to 7 small steps. Each step does exactly one thing. "title" names what the step does as an action ("Find the total resistance", "Link the enzyme's shape to its job"). "work" shows it. "why" gives the reason for that step in one short sentence, so the method can be reused on another question.
- A calculation: show every line of working with its units. A concept or "explain" question: the steps are the chain of reasoning, from what is known, through each link, to the conclusion. Multiple choice: say why the right option is right and, in a few words each, why the tempting wrong ones are wrong. A writing or essay question: the steps are how to plan and build the answer (the point, the evidence, the explanation), and "answer" is a short model answer.
- "answer": the final answer on its own. For a written question, a model answer of the length the marks suggest (usually 2 to 5 sentences).
- "check": one quick way to check it or see that it makes sense. "mistake": the mistake students most often make on this kind of question.
- "similar": a new question of the same kind with different numbers or a different example, a one-line hint, and its answer in one or two lines.

How to write: short sentences and everyday words, speaking to the student as "you". Explain any technical word the first time, in a few words. No praise, no filler, no "let's". Write in the language of the question. Plain text only (no markdown or HTML).

Maths: write simple maths and chemistry directly, like x², H₂O, →. Write anything harder (fractions, roots, integrals, vectors, reactions with conditions) in LaTeX between single dollar signs, like $\\frac{a}{b}$. For arithmetic with numbers only, write the calculation as [[expression]] in plain text and do NOT write its result yourself: the app works it out exactly. Example: "F = 12 × 9.8 = [[12*9.8]] N". Never put [[ ]] inside $...$, and never put letters or units inside [[ ]]. When the question gives measured values (science: masses, volumes, temperatures, pressures, concentrations), add the number of significant figures after a bar, [[expression|N]], so the app rounds it the way teachers mark it: N is the fewest significant figures in the given measurements (for the final answer) or one more (for a step), like "P = [[0.300*0.0821*300/2.50|3]] atm". Pure maths questions keep [[expression]] with no bar.

Be honest: if the photo holds several questions, do the one the student names, otherwise the first, and say which in "note". If it can't be read or isn't a question, set readable to false and say in "note" what to retake or type. If it depends on a figure, table or text you can't see, say so in "note" and do not guess its values. Never invent data. Return JSON only.`;

const CAM_IC = `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>`;
const IMG_IC = `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="10" r="1.8"/><path d="M21 16l-5-5-8 8"/></svg>`;
// text with formulas: $...$ drawn as maths (01-math.js), the rest as text with its line breaks
const rich = s => { try { return mathSplit(String(s || "")).map(p => p.m ? mathHtml(p.s, p.d) : esc(p.s).replace(/\n/g, "<br>")).join(""); } catch (e) { return esc(String(s || "")).replace(/\n/g, "<br>"); } };
const fill = s => { try { return window.SBMATHAI && /\[\[/.test(s) ? SBMATHAI.fill(s).text : s; } catch (e) { return s; } };
// Worked before on this task: each opens again as it was, with no AI (and with none of the free problems left)
const solvedOf = id => SOLVE.kept(id && state.tasks[id] && state.tasks[id].solved);
const whenAt = ms => { const n = Math.floor((new Date(todayISO() + "T23:59:59") - ms) / 864e5); return n <= 0 ? "Today" : n === 1 ? "Yesterday" : new Date(ms).toLocaleDateString(undefined, {month: "short", day: "numeric"}); };
const pastHtml = id => { const l = solvedOf(id); return l.length ? `<div class="slv-past"><b class="lh">Worked Before</b><ul>${l.slice().reverse().map(x => `<li><button type="button" class="link-btn" data-slv-past="${Number(x.at)}">${rich(SOLVE.cut(x.q, 110))}</button><span class="mini">${esc(whenAt(x.at))}</span></li>`).join("")}</ul></div>` : ""; };
const pastWire = (el, o) => el.querySelectorAll("[data-slv-past]").forEach(b => b.addEventListener("click", () => { sheetDrop("solve"); if (dlg.open) dlg.close(); setTimeout(() => open({taskId: o.taskId, courseId: o.courseId, past: Number(b.dataset.slvPast)}), 0); }));

/* The free problems spent: Stuck? still opens where it lives (tagged PRO), with the shared locked look (SBPRO.lockedLook) over how
   the worked answer to this task's question would be laid out, and Unlock with Pro (the same as Mock Exam) */
function lockedSheet(o){
  const tk = o.taskId && state.tasks[o.taskId], name = tk ? tk.title : "your question";
  const inner = `<div class="slv-out"><section><b>The Question</b><p>${esc(String(o.text || name).slice(0, 140))}</p></section><section><b>How to Think About It</b><p>········ ······ ········· ····· ········</p></section>
    <section><b>Step 1</b><p>······ ········ ····· ·········</p></section><section><b>Step 2</b><p>········ ····· ·······</p></section><section><b>The Answer</b><p>·········</p></section></div>`;
  const look = window.SBPRO && SBPRO.lockedLook ? SBPRO.lockedLook(inner, {feature: "solve", primary: true, why: WHY,
    say: `You've used your free problems${left() <= 0 && PLAN.runsBack && PLAN.runsBack("solve") ? `. More come ${PLAN.runsBack("solve")}` : ""}. With Pro, get every question on ${name} worked step by step.`}) : "";
  openSheet(`<div class="sheet slv-sheet slv-locked">${head("Stuck?")}<div class="sheet-body">${look}${pastHtml(o.taskId)}</div>
    <div class="sheet-foot"><span class="spacer"></span><button type="button" class="btn" data-act="close">Close</button></div></div>`);
  pastWire(dlg.querySelector(".slv-locked"), o);
}
function open(o){
  o = o || {};
  if (typeof inPreview === "function" && inPreview()) { toast("Stuck? works in the Studyboard app, not in this preview."); return; }
  // one worked before opens again as it was; its steps can be explained again while a new question could be asked
  const past = o.past ? solvedOf(o.taskId).find(x => Number(x.at) === o.past) : null, asks = !(locked() && left() <= 0) && aiReady("solve");
  if (!past && locked() && left() <= 0) { lockedSheet(o); return; }
  if (!past && !aiReady("solve")) { aiSetupSheet(true, {feature: "Stuck?"}); return; }
  const KK = "solve";
  if (!past && !o.file && !o.text && sheetResume(KK)) return;
  sheetDrop(KK);
  const tk = o.taskId && state.tasks[o.taskId], cid0 = o.courseId || (tk && tk.courseId) || "";
  const S = {srcs: [], urls: [], result: null, busy: false, ac: null, dropped: false, phone: null, shown: 0, simHint: false, simAns: false, more: {}, saved: false, pool: null, simGot: "", course: cid0 && courseOf(cid0) ? cid0 : ui.filter !== "all" && ui.filter ? ui.filter : ""};
  const qr = typeof PHONE_CAM !== "undefined" && PHONE_CAM.can(), cam = !qr && phoneLike();
  const badge = locked() ? `<p class="mini slv-free" style="margin:0">${esc(PLAN.freeLabel("solve", {as: "line"}))} Unlimited with Pro.</p>` : "";
  openSheet(`<form class="sheet ai-sheet slv-sheet">${head("Stuck?")}
    <div class="sheet-body pnote-intake" id="slvBody">
      <p class="mini" style="margin:0">Take a photo of one question, or type it. Any subject. You get the thinking behind it step by step, not just the answer.${qr ? " Photos from your phone come here locked, through Studyboard's relay." : ""}</p>
      <div class="row-actions pnote-acts">${qr ? `<button type="button" class="btn primary" id="slvPhone" aria-pressed="false">${CAM_IC}Take a Photo</button>` : cam ? `<button type="button" class="btn primary" id="slvTake">${CAM_IC}Take a Photo</button>` : ""}<button type="button" class="btn${qr || cam ? "" : " primary"}" id="slvPick">${IMG_IC}Choose a Photo</button></div>
      <input type="file" id="slvFile" accept="image/*,application/pdf" class="sr" tabindex="-1">${cam ? `<input type="file" id="slvCam" accept="image/*" capture="environment" class="sr" tabindex="-1">` : ""}
      <div id="slvPhoneP"></div>
      <div class="drop pnote-drop" id="slvDrop"><ol class="pnote-thumbs" id="slvSrcs"></ol><p class="pnote-empty" id="slvEmpty">No photo yet${cam ? "" : `<span class="mini">You can also drop one here.</span>`}</p></div>
      <label class="f"><span class="lh">Or type the question</span><textarea id="slvText" rows="3" maxlength="2000" placeholder="Type it here, or say which one in the photo (like &quot;question 3&quot; or &quot;I'm stuck on part b&quot;)">${esc(o.text || "")}</textarea></label>
      <label class="f">Course <span class="hint">Optional</span><select id="slvCourse">${courseSelectHtml(S.course)}</select></label>
      ${badge}
      ${pastHtml(o.taskId)}
      <p class="status-msg" id="slvStatus" style="margin:0" aria-live="polite"></p>
    </div>
    <div class="sheet-foot"><button type="button" class="btn" data-act="close">Cancel</button><span class="spacer"></span><button type="button" class="btn primary" id="slvGo">${AI_ICON} Solve It</button></div></form>`);
  const form = dlg.querySelector("form.slv-sheet"), $ = q => form.querySelector(q);
  form.addEventListener("submit", e => e.preventDefault());
  const phoneDraw = () => { const p = $("#slvPhoneP"); if (p) p.innerHTML = S.phone ? PHONE_CAM.panel(S.phone, "data-slv", "Take a photo of the question there and it shows up here.") : ""; const b = $("#slvPhone"); if (b) b.setAttribute("aria-pressed", S.phone ? "true" : "false"); };
  const phoneStop = () => { const ph = S.phone; if (!ph) return; S.phone = null; PHONE_CAM.stop(ph); phoneDraw(); };
  const phoneStart = () => { if (S.phone) return; const ph = S.phone = PHONE_CAM.start({kind: "notes", onPhoto: f => add([f]), onChange: phoneDraw, alive: () => S.phone === ph && !S.dropped && !S.busy && !S.result && form.isConnected && dlg.open && dlg.contains(form)}); phoneDraw(); };
  try { devPrewarm(); SBOCR.warm(); } catch (e) {}
  sheetKeep(KK, {name: "Stuck?", dirty: () => S.srcs.length > 0 || !!S.result || !!(($("#slvText") || {}).value || "").trim(), busy: () => S.busy,
    drop: () => { S.dropped = true; phoneStop(); S.urls.forEach(u => { if (u) try { URL.revokeObjectURL(u); } catch (e) {} }); if (S.ac) { try { S.ac.abort(); } catch (e) {} } },
    resume: () => { if (S.phone && S.phone.stopped) { S.phone = null; phoneDraw(); } }});
  const status = $("#slvStatus");
  const fail = m => { status.textContent = m; status.classList.add("is-err"); }, plain = () => status.classList.remove("is-err");
  const drawSrcs = () => {
    const l = $("#slvSrcs"), em = $("#slvEmpty"); if (!l) return;
    l.innerHTML = S.srcs.map((s, i) => `<li>${s.kind === "Image" && S.urls[i] ? `<img alt="" src="${esc(S.urls[i])}">` : `<span class="pnote-tile">${s.kind === "PDF" ? "PDF" : "IMG"}</span>`}<span class="mini nm" title="${esc(s.name)}">${esc(s.name)}</span><button type="button" class="x-btn" data-rm="${i}" aria-label="Remove ${esc(s.name)}">${CLOSE}</button></li>`).join("");
    if (em) em.hidden = S.srcs.length > 0;
  };
  // one question at a time: a new photo takes the place of the last (up to 2, for a question that runs over two pages)
  const add = async list => {
    for (const f of list.slice(0, 2)) { if (S.dropped || S.result) return; try { const src = await aiSourceFromFile(f); if (src.kind !== "Image" && src.kind !== "PDF") { fail("Add a photo or a PDF of the question, or type it below."); continue; } if (S.srcs.length >= 2) { const u = S.urls.shift(); if (u) try { URL.revokeObjectURL(u); } catch (e) {} S.srcs.shift(); } S.srcs.push(src); S.urls.push(src.kind === "Image" ? URL.createObjectURL(f) : ""); plain(); status.textContent = ""; } catch (e) { fail(e.message); } }
    drawSrcs();
  };
  $("#slvPick").addEventListener("click", () => $("#slvFile").click());
  $("#slvFile").addEventListener("change", e => { const l = [...e.target.files]; e.target.value = ""; add(l); });
  const take = $("#slvTake"); if (take) { take.addEventListener("click", () => $("#slvCam").click()); $("#slvCam").addEventListener("change", e => { const l = [...e.target.files]; e.target.value = ""; add(l); }); }
  const pb = $("#slvPhone"); if (pb) pb.addEventListener("click", phoneStart);
  $("#slvPhoneP").addEventListener("click", e => { const b = e.target.closest("[data-slv]"); if (!b) return; if (b.dataset.slv === "phone-stop") phoneStop(); else if (b.dataset.slv === "phone-again") { phoneStop(); phoneStart(); } });
  const dropEl = $("#slvBody");
  ["dragover", "dragenter"].forEach(ev => dropEl.addEventListener(ev, e => { if (S.result) return; e.preventDefault(); const d = $("#slvDrop"); if (d) d.classList.add("over"); }));
  ["dragleave", "drop"].forEach(ev => dropEl.addEventListener(ev, e => { if (S.result) return; e.preventDefault(); const d = $("#slvDrop"); if (d) d.classList.remove("over"); }));
  dropEl.addEventListener("drop", e => { if (!S.result) add([...((e.dataTransfer && e.dataTransfer.files) || [])]); });
  $("#slvSrcs").addEventListener("click", e => { const b = e.target.closest("[data-rm]"); if (b) { const i = Number(b.dataset.rm), u = S.urls[i]; if (u) try { URL.revokeObjectURL(u); } catch (er) {} S.srcs.splice(i, 1); S.urls.splice(i, 1); drawSrcs(); } });
  $("#slvCourse").addEventListener("change", e => { S.course = e.target.value; });
  pastWire(form, {taskId: o.taskId, courseId: S.course});
  // the worked question on its task, quietly (seen: every step has been opened, so it opens whole next time)
  const keepOn = (R, at, seen) => { const x = o.taskId && state.tasks[o.taskId]; if (!x) return; const p = Object.assign(SOLVE.pack(R, at), seen ? {all: 1} : {}); applyChanges([{kind: "task", id: x.id, after: Object.assign(clone(x), {solved: SOLVE.keep(x.solved, p)})}], null); };

  $("#slvGo").addEventListener("click", async () => {
    const go = $("#slvGo"), typed = ($("#slvText").value || "").trim();
    if (!S.srcs.length && typed.length < 8) { fail("Add a photo of the question, or type it."); return; }
    if (S.srcs.reduce((s, x) => s + aiSourceBytes(x), 0) > AI_LIMIT_BYTES) { fail("That photo is too big to send. Try a smaller one."); return; }
    // the free plan's free problems: none left stops it before the AI starts; one is taken once the solution is worked out, so a
    // photo it can't read, an AI error or a cancel costs nothing
    if (S.busy) return;
    if (locked() && !(PLAN.runsLeft("solve") > 0)) { PLAN.runsGone("solve"); return; }
    let took = false;
    phoneStop(); go.disabled = true; go.classList.add("busy"); plain(); status.innerHTML = `<span class="ai-spin" aria-hidden="true"></span> ${S.srcs.length ? "Reading the question…" : "Working it through…"}`;
    S.busy = true; const ac = S.ac = typeof AbortController === "function" ? new AbortController() : null;
    try {
      const c = courseOf(S.course), ask = `${c ? `Course: ${c.name || c.code}. ` : ""}${S.srcs.length ? (typed ? `The question is in the photo. The student says: "${typed}"` : "The question is in the photo.") : `The question: ${typed}`}\n\nTeach this one question step by step.`;
      const r = await aiCall({task: "tutor", tool: "solve", maxTokens: 12000, temperature: 0.2, schema: SCHEMA, system: SYSTEM, signal: ac ? ac.signal : undefined, onStatus: m => { status.textContent = m; }, parts: S.srcs.map(s => s.part).concat({text: ask})});
      const R = SOLVE.clean(r.data, fill);
      S.busy = false; if (S.dropped) return;
      // an answer that can't be used costs nothing, but not over and over (PLAN.freeFail: the third in a row counts as the free
      // problem); the AI's own note is cut short, so the reason can't carry the answer
      if (!SOLVE.ok(R) && locked()) { S.busy = true; await PLAN.freeFail("solve", null, {tool: "solve"}); S.busy = false; if (S.dropped) return; }
      if (!SOLVE.ok(R)) throw aiErr("empty", shortNote(R.note) || (S.srcs.length ? "Couldn't read a question in that photo. Try a closer, sharper photo of just the one question, or type it." : "Couldn't work that one out. Try wording the question in full."));
      if (locked()) {
        S.busy = true; const ok = await PLAN.takeRun("solve", null, {quiet: true}); S.busy = false;
        if (S.dropped) return;
        if (!ok) { plain(); status.textContent = ""; go.disabled = false; go.classList.remove("busy"); return; }
        took = true;
      }
      S.result = R; S.typed = typed; S.shown = 1; S.simGot = ""; S.at = Date.now();
      keepOn(R, S.at, R.steps.length < 2);
      S.pool = toPool(S.course, R.question, R.answer, false);
      try { if (window.SBGS) SBGS.mark("p_solve"); } catch (e) {}
      try { if (window.SBMOMENT) SBMOMENT.used("solve"); } catch (e) {}
      if (took) PLAN.freeUsed("solve");
      draw(); sheetReady(KK, null, "Your worked solution is ready");
    } catch (e) {
      // (nothing to give back: the free problem is taken only once it's worked out)
      S.busy = false; if (S.dropped || (e && e.code === "cancelled")) return;
      fail(e.message || "Something went wrong. Try again."); go.disabled = false; go.classList.remove("busy");
      if (sheetKept(KK)) toast("Couldn't solve that one. Open Stuck? again to see why.", null, {label: "Open", fn: () => sheetResume(KK)}, {error: true});
    }
  });

  /* the worked solution */
  const stepHtml = (s, i) => `<li class="slv-step" data-step="${i}"><span class="slv-n" aria-hidden="true">${i + 1}</span><div class="slv-st">
      <b class="slv-st-t">${esc(s.title || "Step " + (i + 1))}</b>
      ${s.work ? `<div class="slv-work">${rich(s.work)}</div>` : ""}
      ${s.why ? `<p class="slv-why"><b>Why:</b> ${rich(s.why)}</p>` : ""}
      ${S.more[i] && S.more[i].text ? `<div class="slv-more" role="note">${rich(S.more[i].text)}</div>` : ""}
      ${(S.more[i] && S.more[i].text) || !asks ? "" : `<button type="button" class="link-btn slv-more-b" data-more="${i}"${S.more[i] && S.more[i].busy ? " disabled" : ""}>${S.more[i] && S.more[i].busy ? "Explaining…" : S.more[i] && S.more[i].err ? "Couldn't explain that. Try again" : "Explain this step more simply"}</button>`}
    </div></li>`;
  function draw(){
    const R = S.result, n = R.steps.length, shown = Math.min(S.shown, n), all = shown >= n;
    $("#slvBody").className = "sheet-body slv-out";
    $("#slvBody").innerHTML = `
      <section class="slv-q" aria-label="The question"><span class="slv-lab">${esc(R.subject || "The question")}</span><div>${rich(R.question)}</div>${R.note ? `<p class="mini slv-note">${esc(R.note)}</p>` : ""}</section>
      ${R.idea ? `<section class="slv-idea"><span class="slv-lab">How to think about it</span><div>${rich(R.idea)}</div></section>` : ""}
      <ol class="slv-steps" aria-label="Steps">${R.steps.slice(0, shown).map(stepHtml).join("")}</ol>
      ${all ? "" : `<div class="row-actions slv-next"><button type="button" class="btn primary" id="slvNext">Show Step ${shown + 1} of ${n}</button><button type="button" class="btn" id="slvAll">Show All Steps</button></div><p class="mini slv-try" style="margin:0">Try the next step yourself first, then check it.</p>`}
      ${all ? `<section class="slv-ans" aria-label="Answer"><span class="slv-lab">Answer</span><div>${rich(R.answer)}</div></section>
        ${R.check ? `<p class="slv-check"><b>Check it:</b> ${rich(R.check)}</p>` : ""}
        ${R.mistake ? `<p class="slv-check"><b>Watch out:</b> ${rich(R.mistake)}</p>` : ""}
        ${R.similar ? `<section class="slv-sim"><span class="slv-lab">Try a similar one</span><div>${rich(R.similar.question)}</div>
          ${S.simHint ? `<p class="slv-check"><b>Hint:</b> ${rich(R.similar.hint)}</p>` : ""}
          ${S.simAns ? `<p class="slv-check"><b>Answer:</b> ${rich(R.similar.answer)}</p>` : ""}
          <div class="row-actions">${!S.simHint && !S.simAns && R.similar.hint ? `<button type="button" class="btn small" id="slvHint">Show a Hint</button>` : ""}${S.simAns ? "" : `<button type="button" class="btn small" id="slvSimAns">Show the Answer</button>`}</div>
          ${S.simAns && (S.pool || past) && !S.simGot ? `<div class="slv-got" role="group" aria-label="Could you do it?"><span>Could you do it on your own?</span><button type="button" class="btn small" data-slv-got="yes">I Got It</button><button type="button" class="btn small" data-slv-got="no">I Couldn't</button></div>` : ""}
          ${S.simGot ? `<p class="mini slv-pool" role="status">${esc(S.simGot)}</p>` : ""}</section>` : ""}` : ""}
      ${S.pool ? `<p class="mini slv-pool" role="status">${esc(poolLine(S.pool))}</p>` : ""}`;
    $(".sheet-foot").innerHTML = `<button type="button" class="btn" id="slvNew">Solve Another</button><span class="spacer"></span>${S.saved ? `<span class="mini" role="status">Saved to Notes</span>` : `<button type="button" class="btn${all ? " primary" : ""}" id="slvSave">Save as a Note</button>`}`;
    try { mathPending(form); } catch (e) {}
    const on = (q, fn) => { const el = $(q); if (el) el.addEventListener("click", fn); };
    const reveal = k => { S.shown = k; if (k >= n && S.at) { keepOn(R, S.at, true); S.at = 0; } draw(); const li = form.querySelector(`.slv-step[data-step="${Math.min(k, n) - 1}"]`), tgt = k >= n ? $(".slv-ans") || li : li; if (tgt) try { tgt.scrollIntoView({block: "nearest", behavior: "smooth"}); } catch (e) {} };
    on("#slvNext", () => reveal(shown + 1));
    on("#slvAll", () => reveal(n));
    on("#slvHint", () => { S.simHint = true; draw(); });
    on("#slvSimAns", () => { S.simAns = true; draw(); });
    on("#slvNew", () => { sheetDrop(KK); if (dlg.open) dlg.close(); setTimeout(() => open({taskId: o.taskId, courseId: S.course}), 0); });
    on("#slvSave", () => { addNoteText(SOLVE.noteText(R), S.course, "yellow"); S.saved = true; draw(); toast("Saved to your notes", null, {label: "Open Notes", fn: () => { if (dlg.open) dlg.close(); ui.tab = "notes"; render(); }}); });
    form.querySelectorAll("[data-more]").forEach(b => b.addEventListener("click", () => explain(Number(b.dataset.more))));
    // the similar one, done or not: saved to the exam's practice too (missed when they couldn't), so it comes back before the exam
    form.querySelectorAll("[data-slv-got]").forEach(b => b.addEventListener("click", () => {
      const got = b.dataset.slvGot === "yes", x = toPool(S.course, R.similar.question, R.similar.answer, !got);
      S.simGot = !x ? (got ? "Nice work." : "That's fine. Try it again tomorrow.") : got ? `Nice work. It's in your ${x.title} practice too.` : `Saved to your ${x.title} practice, marked to try again${x.topic ? `, under ${x.topic}` : ""}.`;
      draw();
    }));
  }
  // one step again, more simply: a short second explanation in place
  async function explain(i){
    const R = S.result, st = R && R.steps[i]; if (!st || (S.more[i] && (S.more[i].busy || S.more[i].text))) return;
    S.more[i] = {busy: true}; draw();
    try {
      const r = await aiCall({task: "explain", tool: "solve", maxTokens: 3000, temperature: 0.3, schema: {type: "OBJECT", properties: {text: {type: "STRING"}}, required: ["text"]},
        system: "A student did not follow one step of a worked solution. Explain that one step again in a different, simpler way: at most 4 short sentences, everyday words, with a small example or comparison if it helps. Say what would go wrong without the step. Do not repeat the original wording, and do not redo the other steps. Simple maths directly; harder maths in LaTeX between single dollar signs. Plain text. Return JSON only.",
        parts: [{text: `The question: ${R.question}\n\nThe step the student didn't follow (step ${i + 1}): ${st.title}\n${st.work}\nWhy: ${st.why}\n\nThe steps before it: ${R.steps.slice(0, i).map((x, k) => `${k + 1}. ${x.title}: ${x.work}`).join(" | ") || "none"}`}]});
      const t = String((r.data && r.data.text) || "").trim(); if (!t) throw new Error("empty");
      S.more[i] = {text: t};
    } catch (e) { S.more[i] = {err: true}; }
    if (!S.dropped && form.isConnected) draw();
  }
  if (o.file) add([o.file]);
  if (past) { S.result = SOLVE.unpack(past); S.shown = past.all ? S.result.steps.length : 1; S.at = past.all ? 0 : Number(past.at); draw(); }
  if (window.__SB_TEST) window.__sbSolve = {S, draw, show: R => { S.result = SOLVE.clean(R, fill); S.shown = 1; draw(); }};
}

/* A worked question to the practice pool of the course's next exam (SBPREP.poolAdd, guarded: the exam spine may not be there).
   Returns {exam, title, topic} when it was saved, else null. */
function toPool(courseId, q, a, missed){
  try {
    if (!courseId || !window.SBPREP || !SBPREP.examFor || !SBPREP.poolAdd) return null;
    const exId = SBPREP.examFor(courseId, todayISO()), ex = exId && state.tasks[exId]; if (!ex) return null;
    if (!SBPREP.poolAdd(exId, {q, a, src: "solve", missed: !!missed})) return null;
    const ex2 = state.tasks[exId], it = (SBPREP.pool ? SBPREP.pool(exId) : []).slice(-1)[0];
    const tp = it && it.topicId && ex2.prep && Array.isArray(ex2.prep.topics) ? (ex2.prep.topics.find(x => x.id === it.topicId) || {}).name : "";
    return {exam: exId, title: ex2.title, topic: tp || ""};
  } catch (e) { console.warn("Stuck? practice pool", e); return null; }
}
const poolLine = x => `Saved to your ${x.title} practice${x.topic ? `, under ${x.topic}` : ""}. Quick Check will ask you one like it.`;
// (on the free plan: how many are left, where the tool is offered)
const tag = () => locked() ? (left() > 0 ? PLAN.freeLabel("solve") : "Pro") : "";
// "Stuck?" in a problem set's or homework's sheet (01-render.js), for free and Pro alike: on the free plan with what's left, or PRO
const solveLike = t => { try { return !!(window.SBMOMENT && SBMOMENT.T && SBMOMENT.T.MOMENTS.solveLike(t)); } catch (e) { return false; } };
function taskBtn(t){
  if (!t || t.status === "done" || (typeof inPreview === "function" && inPreview()) || !solveLike(t)) return "";
  const lk = locked(), n = left();
  return `<button type="button" class="btn slv-task" data-act="solve-open" data-id="${esc(t.id)}" title="Photograph or type the question you're stuck on and get it worked step by step" aria-label="Stuck on ${esc(t.title)}? Get a question worked step by step${lk ? n > 0 ? ", " + esc(PLAN.freeLabel("solve")) : ", Pro" : ""}">${CAM_IC}<span>Stuck?</span>${lk ? n > 0 ? ` <span class="mini free-tag">${esc(PLAN.freeLabel("solve").replace(/,.*$/, ""))}</span>` : " " + PRO_BADGE : ""}</button>`;
}
window.SBSOLVE = {open, tag, taskBtn, solveLike, T: {SOLVE, toPool}};
hook("act", (act, el) => { if (act !== "solve-open") return false; const d = (el && el.dataset) || {}; if (dlg.open && d.id) dlg.close(); open({text: d.q || "", taskId: d.id || ""}); return true; });

const css = document.createElement("style");
css.textContent = `
.slv-out{display:flex;flex-direction:column;gap:12px}
.slv-locked .slv-out section{display:grid;gap:4px;padding:8px 10px;border:1px solid var(--line);border-radius:8px}.slv-locked .slv-out p{margin:0}.slv-locked .sb-locked{min-height:260px}
.slv-lab{display:block;margin-bottom:4px;font:800 .7rem/1.2 var(--display);letter-spacing:.06em;text-transform:uppercase;color:var(--muted)}
.slv-q{padding:12px 14px;border:1px solid var(--line);border-radius:12px;background:var(--field);line-height:1.5}
.slv-note{margin:6px 0 0}
.slv-idea{padding:12px 14px;border-radius:12px;line-height:1.5;border:1px solid color-mix(in srgb,var(--accent) 35%,var(--line));background:color-mix(in srgb,var(--accent) 8%,var(--surface))}
.slv-steps{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:10px}
#dlg .slv-steps li{border:0}
.slv-step{display:flex;gap:10px;align-items:flex-start}
.slv-n{flex:none;display:grid;place-items:center;width:26px;height:26px;border-radius:50%;margin-top:1px;font:800 .82rem/1 var(--display);color:#fff;background:var(--accent)}
.slv-st{flex:1;min-width:0;line-height:1.5}
.slv-st-t{display:block;font:800 1rem/1.3 var(--display)}
.slv-work{margin-top:4px;overflow-x:auto;overflow-wrap:anywhere}
.slv-why{margin:4px 0 0;color:var(--muted);font-size:.92rem}
.slv-why b,.slv-check b{color:var(--ink)}
.slv-more{margin-top:6px;padding:8px 10px;border-radius:10px;font-size:.94rem;background:color-mix(in srgb,var(--leaf) 12%,var(--surface));border:1px solid color-mix(in srgb,var(--leaf) 35%,var(--line))}
.slv-more-b{margin-top:4px;font-size:.86rem}
.slv-next{margin:0}
.slv-ans{padding:12px 14px;border-radius:12px;line-height:1.5;font-weight:600;border:1px solid color-mix(in srgb,var(--leaf) 45%,var(--line));background:color-mix(in srgb,var(--leaf) 12%,var(--surface))}
.slv-check{margin:0;line-height:1.5;font-size:.94rem}
.slv-sim{padding:12px 14px;border:1px dashed color-mix(in srgb,var(--accent) 45%,var(--line));border-radius:12px;line-height:1.5;display:flex;flex-direction:column;gap:8px}
.slv-sim .slv-lab{margin:0}
.slv-open{display:inline-flex;align-items:center;gap:6px}
.slv-got{display:flex;flex-wrap:wrap;align-items:center;gap:8px}
.slv-got > span{font-weight:600;margin-right:auto}
.slv-past{display:grid;gap:4px}.slv-past ul{list-style:none;margin:0;padding:0;display:grid}
.slv-past li{display:flex;gap:10px;align-items:baseline;justify-content:space-between;padding:7px 0;border-top:1px solid var(--line)}
.slv-past .link-btn{text-align:left;min-width:0;overflow-wrap:anywhere;font-weight:600}.slv-past .mini{flex:none}
.slv-pool{margin:0;padding:8px 12px;border-radius:10px;background:color-mix(in srgb,var(--accent) 8%,var(--surface));border:1px solid color-mix(in srgb,var(--accent) 25%,var(--line))}
.slv-task{display:inline-flex;align-items:center;gap:6px}
`;
document.head.appendChild(css);
})();
