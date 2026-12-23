/* ===== module: 01-ai-starter.js: Starter AI, the app side ===== */
/* Starter AI: a new student's first 2 months include some Studyboard AI for the AI steps of the Pro tools (the AI server says tier
   "starter"; cloudflare/ai-pro/src/pro.js holds and enforces every limit, so nothing here can raise one). The app only:
   - routes a Pro tool's AI step there (aiCall's `tool`), with the tool, its item and the item's due date, and the term's start
     (X-Studyboard-Tool, -Item, -Item-Due, -Term-Start), while that tool's share has room; otherwise the student's own key or the AI
     on this device takes over, as for Pro (aiCfg in 01-ai.js);
   - shows how much is used, in whole percentages only (never money), in one place: the Starter AI card in AI Features;
   - in a tool, a short line only when its share is low (25% or less), or right after a job takes it there (once a week a share);
   - the limit moments as calm offers: this week's share used (a popup at most once a week, and not within a day of another offer),
     all used or the 2 months over, and 7 days before they end. How much more Pro gives is AI_PRO_X (01-ai.js).
   Students see percentages and words, never cents. Everything they made with it stays theirs when it ends. */
// The owner's decisions (the AI server holds the real amounts): 2 months; a share is "low" at 25% left
const STARTER_MONTHS = 2, STARTER_LOW_PCT = 25;
const AI_PRO_X_LINE = "about " + AI_PRO_X + "x as much AI";
const AI_PRO_X_HTML = "about <b>" + AI_PRO_X + "x</b> as much AI";
// Offers pace themselves: no offer popup within a day of another one or of a Pro sheet (studyboard:proShownAt, as 99-offers.js), and
// within the app's own pacing for suggestions it makes by itself (window.SBPACE, 99-pro-pace.js: at most 1 a day, 3 a week)
const STPACE = {
  ok(){ try { const n = k => Number(localStorage.getItem(k)) || 0, now = Date.now(); return now - n("studyboard:proShownAt") >= 864e5 && now - n("studyboard:offerPopAt") >= 864e5 && now >= n("studyboard:reviewQuietUntil") && !(window.SBPACE && SBPACE.ok && !SBPACE.ok("starter")); } catch (e) { return true; } },
  mark(){ try { localStorage.setItem("studyboard:offerPopAt", String(Date.now())); if (window.SBPACE && SBPACE.seen) SBPACE.seen("starter"); } catch (e) {} }
};
// This student's Starter AI, as the server last said ({totalUsed, sharedLeft, weekLeft, examLeft, ...}), or null
function aiStarter(){ try { const t = aiProGet(); return t && t.on && t.tier === "starter" && !(sbUser && sbUser.is_anonymous) ? (t.st || {}) : null; } catch (e) { return null; } }
const aiProStarter = () => !!aiStarter();
// The share a tool draws from: Mock Exam and the Prep Plan the exam's, Rubric Check the paper's, everything else the shared part
const aiStarterBucket = tool => tool === "exam" || tool === "paper" ? tool : "shared";
// Room in that share now (the shared part needs this week's room too; a saved share falls back to the shared part)
function aiStarterRoom(tool){
  const s = aiStarter(); if (!s || !tool) return false;
  const shared = !s.ended && (s.sharedLeft == null || s.sharedLeft > 0) && (s.weekLeft == null || s.weekLeft > 0);
  // chat and everyday AI: only during the free weeks, while its own small share (and the shared part's week) has room
  if (tool === "everyday") return !!s.freeWeeks && shared && (s.everydayLeft == null || s.everydayLeft > 0);
  const b = aiStarterBucket(tool);
  return b === "shared" ? shared : ((b === "exam" ? s.examLeft : s.paperLeft) == null || (b === "exam" ? s.examLeft : s.paperLeft) > 0 || shared);
}
// A free use of the free plan (a photo's notes, a lecture) whose AI step runs on Starter AI is taken by the AI server itself, before
// the model runs, and given back only by it if the job fails: the app doesn't take it as well (it would count twice)
function aiStarterTakes(tool){ try { return !!tool && aiCfg(tool).starter === tool; } catch (e) { return false; } }
// The start of term the app knows: the earliest First Class date of the student's courses ("" when none: the server uses the first use)
function aiStarterTermStart(){
  try { const ds = coursesArr().map(c => c.classDates && c.classDates.from).filter(d => /^\d{4}-\d{2}-\d{2}$/.test(String(d || ""))).sort(); return ds[0] || ""; } catch (e) { return ""; }
}
// The headers a Starter job carries ({tool, item, itemDue} from aiCall): only choices among what the server allows
function aiStarterHeaders(o){
  const h = {"X-Studyboard-Tool": String(o.tool || "").slice(0, 20)}, ts = aiStarterTermStart();
  if (o.item && /^[A-Za-z0-9_-]{1,64}$/.test(String(o.item))) h["X-Studyboard-Item"] = String(o.item);
  if (o.itemDue && /^\d{4}-\d{2}-\d{2}/.test(String(o.itemDue))) h["X-Studyboard-Item-Due"] = String(o.itemDue).slice(0, 10);
  if (ts) h["X-Studyboard-Term-Start"] = ts;
  return h;
}
const aiStarterDay = iso => { try { return new Date(iso).toLocaleDateString(undefined, {weekday: "long"}); } catch (e) { return ""; } };
const aiStarterDate = iso => { try { return new Date(iso).toLocaleDateString(undefined, {month: "short", day: "numeric"}); } catch (e) { return ""; } };
// What the student did with it, counted on this device from their own jobs (never sent anywhere): {"exam:quiz": 2, ...}
const ST_LS = "studyboard:starter";
function stMem(){ try { const all = JSON.parse(localStorage.getItem(ST_LS) || "{}"), id = sbUser ? sbUser.id : ""; return Object.assign({made: {}, seen: {}}, all[id] || {}); } catch (e) { return {made: {}, seen: {}}; } }
function stMemSet(fn){ try { const all = JSON.parse(localStorage.getItem(ST_LS) || "{}"), id = sbUser ? sbUser.id : ""; const m = Object.assign({made: {}, seen: {}}, all[id] || {}); fn(m); all[id] = m; localStorage.setItem(ST_LS, JSON.stringify(all)); } catch (e) {} }
const ST_WORDS = [["exam:quiz", "Mock Exam", "Mock Exams", "made"], ["exam:grade", "Mock Exam", "Mock Exams", "had marked"], ["exam:examplan", "exam plan", "exam plans", "wrote"], ["exam:topics", "exam plan", "exam plans", "wrote"],
  ["paper:rubric", "paper", "papers", "checked"], ["capture:summary", "class", "classes", "summarised"], ["capture:cards", "deck of cards", "decks of cards", "made"], ["photo:photo", "photo", "photos", "turned into notes"],
  ["present:present-coach", "rehearsal", "rehearsals", "were coached on"], ["solve:tutor", "problem", "problems", "solved"], ["teach:tutor", "explanation", "explanations", "checked"], ["quiz:quiz", "quiz", "quizzes", "made"]];
function aiStarterMadeLine(){
  const m = stMem().made, seen = new Set(), parts = [];
  ST_WORDS.forEach(([k, one, many, verb]) => { const n = m[k] || 0; if (!n || seen.has(one)) return; seen.add(one); parts.push(`${verb} ${n} ${n === 1 ? one : many}`); });
  if (!parts.length) return "";
  const list = parts.length > 1 ? parts.slice(0, -1).join(", ") + " and " + parts[parts.length - 1] : parts[0];
  return `With your AI for Pro tools you ${list}.`;
}
// The student's next exam, for what Pro adds there
function aiStarterNextExam(){ try { const t = todayISO(); return tasksArr().filter(x => MILESTONE(x.type) && x.status !== "done" && x.due && x.due >= t).sort((a, b) => a.due < b.due ? -1 : 1)[0] || null; } catch (e) { return null; } }
const aiStarterPerMonth = () => { try { return typeof PLAN !== "undefined" && PLAN && PLAN.yearlyPerMonth ? PLAN.yearlyPerMonth() : ""; } catch (e) { return ""; } };
function aiStarterSeePro(){ try { PLAN.openSheetPick("Pro gives you " + AI_PRO_X_LINE + ", and no limits on Pro tools.", "yearly"); } catch (e) {} }
function aiStarterSeeAi(){ try { aiSetupSheet(false); setTimeout(() => { const el = document.getElementById("stCard"); if (el) el.scrollIntoView({block: "nearest"}); }, 200); } catch (e) {} }

/* The Starter AI card (AI Features): one bar for the whole budget, then the shared part (and this week's), and each saved share */
// Offline, or figures over an hour old: when they're from (the server's last word), and that it needs a connection
function aiStarterAsOf(){
  const off = navigator.onLine === false, at = Number((aiProGet() || {}).at) || 0;
  if (!off && !(at && Date.now() - at > 3600e3)) return "";
  const when = at ? new Date(at).toLocaleString(undefined, {month: "short", day: "numeric", hour: "numeric", minute: "2-digit"}) : "";
  return `<p class="sbai-note st-asof" role="note">${off ? "You're offline. Starter AI works again once you're connected" + (when ? `; these figures are as of ${esc(when)}.` : ".") : `As of ${esc(when)}.`}</p>`;
}
function aiStarterCard(){
  const s = aiStarter(); if (!s) return "";
  const p = v => Math.max(0, Math.min(100, Math.round(Number(v) || 0)));
  const total = p(s.totalUsed), ends = s.windowEnds ? aiStarterDate(s.windowEnds) : "";
  const head = s.started ? `Ends ${esc(ends)}` : "Starts when your term does, or when you first use a Pro tool";
  // what Starter AI is: the same Studyboard AI Pro that comes with Pro, a smaller share of it, free for the first months
  const what = `<p class="sbai-note st-what">Starter AI is <b>Studyboard AI Pro</b>, free for your first ${STARTER_MONTHS} months.</p>`;
  const tone = used => used >= 100 ? " out" : used >= 100 - STARTER_LOW_PCT ? " warn" : "";
  // each part: what it's for, how much of it is used, and (sub) the one thing to know about it
  const row = (cls, name, used, sub) => `<div class="st-row ${cls}"><span class="st-lab"><b>${name}</b>: ${used}% used</span><span class="sbai-bar st-thin${tone(used)}" role="img" aria-label="${esc(name)}: ${used}% used"><i style="width:${used}%"></i></span>${sub ? `<span class="st-sub">${sub}</span>` : ""}</div>`;
  const exam = aiStarterNextExam();
  // a saved share is hidden once it's used and its exam or paper is over
  const showExam = !(p(s.examUsed) >= 100 && !exam), showPaper = p(s.paperUsed) < 100;
  // the shared part has a weekly limit, so it lasts the 2 months
  const weekLine = s.ended ? "" : `${p(s.weekLeft)}% of this week's left${s.weekResets ? ` · more ${esc(aiStarterDay(s.weekResets))}` : ""}`;
  const saved = s.started && ends ? ` · kept past ${esc(ends)}` : "";
  // the free weeks: chat and everyday AI, a small part of the shared part
  const chatRow = s.freeWeeks ? row("st-chat", "Chat in your free weeks", p(s.everydayUsed), "A small part of Any Pro tool, so the Pro tools keep the rest") : "";
  return `<div class="sbai-use st-card" id="stCard">
    <div class="sbai-head"><span class="sbai-ic">${typeof SBAI_STAR !== "undefined" ? SBAI_STAR : ""}</span><b>Starter AI</b><span class="sbai-chip">${total}% used</span></div>
    ${what}<p class="sbai-note st-when">${head}</p>${aiStarterAsOf()}
    <div class="sbai-num">${total}%<small>used in total</small></div>
    <span class="sbai-bar st-main${tone(total)}" role="img" aria-label="Starter AI: ${total}% used in total"><i style="width:${total}%"></i></span>
    <div class="st-rows">${row("st-shared", "Any Pro tool", p(s.sharedUsed), weekLine)}${chatRow}${showExam ? row("st-exam", "Saved for one exam", p(s.examUsed), "Mock Exam and Prep Plan" + saved) : ""}${showPaper ? row("st-paper", "Saved for one paper", p(s.paperUsed), "Rubric Check" + saved) : ""}</div>
    ${s.bonus ? "" : `<p class="sbai-note st-bonus">Add your courses or sync your school for more.</p>`}
    ${s.ended ? `<p class="sbai-note st-end">Your first ${STARTER_MONTHS} months of AI for Pro tools have ended. Everything you made stays yours.</p>` : ""}
    <p class="sbai-note st-pro">Pro gives you about <b>${AI_PRO_X}x</b> as much Studyboard AI Pro, and no limits on Pro tools.</p>
    <p class="sbai-note st-pro-btn"><button type="button" class="link-btn" data-st-pro>See Pro</button></p></div>`;
}
document.addEventListener("click", e => { const b = e.target.closest && e.target.closest("[data-st-pro]"); if (b) { e.preventDefault(); aiStarterSeePro(); } });

/* A tool's line, only when it matters: its share at 25% or less ("This week's AI for Pro tools: 15% left"), or on the free exam's
   Mock Exam and Prep Plan while the exam's share has some ("AI saved for this exam: 40% left"). "" otherwise, and always "" for
   paid Pro, guests, and students whose AI here isn't Starter AI (their own key, or the AI on this device). */
function aiStarterLine(tool){
  const s = aiStarter(); if (!s || !tool) return "";
  try { if (aiCfg(tool).provider !== "studyboard") return ""; } catch (e) { return ""; }
  const p = v => Math.max(0, Math.min(100, Math.round(Number(v) || 0)));
  if (tool === "exam" && p(s.examLeft) > 0) return `AI saved for this exam: ${p(s.examLeft)}% left`;
  if (tool === "paper" && p(s.paperLeft) > 0) return p(s.paperLeft) <= STARTER_LOW_PCT ? `AI saved for this paper: ${p(s.paperLeft)}% left` : "";
  const w = p(s.weekLeft);
  return !s.ended && w <= STARTER_LOW_PCT ? `This week's AI for Pro tools: ${w}% left` : "";
}
// The AI Features row in Settings: Starter AI runs the Pro tools while it has room, next to whatever runs the rest ("" otherwise)
function aiStarterRowLine(){
  const s = aiStarter(); if (!s || s.ended) return "";
  const p = v => Math.max(0, Math.min(100, Math.round(Number(v) || 0)));
  if (!aiStarterRoom("shared") && !aiStarterRoom("exam") && !aiStarterRoom("paper")) return "";
  return ` Pro tools use your Starter AI${s.weekLeft != null && aiStarterRoom("shared") ? ` (${p(s.weekLeft)}% left this week)` : ""}.`;
}
const aiStarterLineHtml = tool => { const l = aiStarterLine(tool); return l ? `<p class="mini st-line" style="margin:0">${esc(l)}</p>` : ""; };

/* After each Starter job: count what was made (on this device), say once that the 2 months have begun, and say once a week a share
   that it just went to 25% or less */
function aiStarterDone(o, task, before){
  const s = aiStarter(); if (!s || o.tool === "everyday") return;
  if (!o.check) stMemSet(m => { const k = o.tool + ":" + task; m.made[k] = (m.made[k] || 0) + 1; });
  const mem = stMem();
  if (!mem.seen.first) { stMemSet(m => { m.seen.first = Date.now(); }); setTimeout(() => { try { toast(`You have AI for Pro tools for your first ${STARTER_MONTHS} months. See how much is left in AI Features.`, null, {label: "See", fn: aiStarterSeeAi}); } catch (e) {} }, 700); return; }
  const b = aiStarterBucket(o.tool), key = b === "shared" ? "weekLeft" : b + "Left", was = Number((before || {})[key]), now = Number(s[key]);
  if (was > STARTER_LOW_PCT && now <= STARTER_LOW_PCT && now > 0) {
    const wk = "low:" + b + ":" + (s.weekResets || "").slice(0, 10);
    if (!mem.seen[wk]) { stMemSet(m => { m.seen[wk] = Date.now(); }); setTimeout(() => { try { toast(b === "shared" ? `This week's AI for Pro tools: ${now}% left` : `AI saved for this ${b}: ${now}% left`, null, {label: "See Your AI", fn: aiStarterSeeAi}); } catch (e) {} }, 700); }
  }
}
// The setup bonus, said once when it comes in
function aiStarterChanged(prev, next){
  if (!next || !prev || !sbUser) return;
  if (next.bonus && prev.bonus === false && !stMem().seen.bonus) { stMemSet(m => { m.seen.bonus = Date.now(); }); setTimeout(() => { try { toast("Your setup bonus added more AI.", null, {label: "See Your AI", fn: aiStarterSeeAi}); } catch (e) {} }, 400); }
  aiStarterSoon();
}

/* The limit moments. why: week, used_up, reserve, ended, device, pool. quiet: the student's own key or this device's AI takes
   over (nothing to say). The words also go back as the tool's error line. */
function aiStarterWords(){
  const s = aiStarter() || {}, day = s.weekResets ? aiStarterDay(s.weekResets) : "";
  const gone = "Everything you made stays yours.";
  return {
    week: {title: "That's This Week's AI for Pro Tools", err: `That's this week's AI for Pro tools. More ${day ? "on " + day : "next week"}, or get Pro for much more.`},
    used_up: {title: "You've Used Your AI for Pro Tools", err: `You've used the AI your first ${STARTER_MONTHS} months include. Get Pro to keep using it. ${gone}`},
    ended: {title: `Your First ${STARTER_MONTHS} Months Have Ended`, err: `Your first ${STARTER_MONTHS} months of AI for Pro tools have ended. Get Pro to keep using it. ${gone}`},
    reserve: {title: "You've Used the AI Saved for This", err: `You've used the AI saved for this. Get Pro to keep using it. ${gone}`},
    device: {title: "This Device's AI for Pro Tools Is Used", err: "This device has used its AI for Pro tools this month. Get Pro for much more."},
    pool: {title: "AI for Pro Tools Is Taking a Break", err: "AI for Pro tools is taking a break. It's back soon, and Pro always has it."},
    runs: {title: "That's This One's Free Use for Now", err: "You've used this tool's free uses for now. Get Pro for no limits on Pro tools."},
    too_long: {title: "That's Too Much in One Go", err: "That's too much for one go. Use fewer or shorter files."},
    everyday: {title: "That's Your Free Weeks' Chat AI", err: "You've used your free weeks' Studyboard AI Pro for chat. Your Pro tools still have theirs."}
  };
}
// Chat and everyday AI on the free weeks is used: one note, once (the device's AI or the student's key carries on when there is one)
function aiStarterEverydayOut(quiet){
  const mem = stMem(); if (mem.seen.everyday) return;
  stMemSet(m => { m.seen.everyday = Date.now(); });
  toast(quiet ? "You've used your free weeks' Studyboard AI Pro for chat, so chat uses this device's AI now. Your Pro tools still have theirs." : aiStarterWords().everyday.err, null, {label: "See Pro", fn: aiStarterSeePro});
}
function aiStarterOut(why, quiet){
  if (quiet || !aiStarter()) return;
  const s = aiStarter();
  if (why === "week") {
    // once a week, and not within a day of another offer; after that, only the tool's line
    const wk = "week:" + (s.weekResets || "").slice(0, 10), mem = stMem();
    if (mem.seen[wk] || !STPACE.ok()) return;
    stMemSet(m => { m.seen[wk] = Date.now(); });
    aiStarterPop({kind: "week", eyebrow: "AI for Pro Tools", title: "That's This Week's AI for Pro Tools",
      lead: `It comes back ${s.weekResets ? esc(aiStarterDay(s.weekResets)) : "next week"}. Your saved AI for your exam and paper is still there.`});
    return;
  }
  if (why === "used_up" || why === "ended" || why === "reserve") {
    const k = "out:" + why, mem = stMem(); if (mem.seen[k] || !STPACE.ok()) return;
    stMemSet(m => { m.seen[k] = Date.now(); });
    aiStarterPop({kind: "all", eyebrow: "AI for Pro Tools", title: why === "ended" ? `Your First ${STARTER_MONTHS} Months Have Ended` : "You've Used 100% of Your AI for Pro Tools",
      lead: `${why === "ended" ? `Your first ${STARTER_MONTHS} months of AI for Pro tools have ended.` : why === "reserve" ? "You've used 100% of the AI saved for this." : `You've used 100% of the AI your first ${STARTER_MONTHS} months include.`} Everything you made stays yours.`});
  }
}
// 7 days before the 2 months end: once
function aiStarterSoon(){
  const s = aiStarter(); if (!s || !s.started || s.ended || !s.windowEnds) return;
  const left = Date.parse(s.windowEnds) - Date.now(); if (!(left > 0 && left <= 7 * 864e5)) return;
  const mem = stMem(); if (mem.seen.soon || !STPACE.ok() || document.getElementById("qod")) return;
  stMemSet(m => { m.seen.soon = Date.now(); });
  aiStarterPop({kind: "soon", eyebrow: "AI for Pro Tools", title: `Your First ${STARTER_MONTHS} Months End ${esc(aiStarterDate(s.windowEnds))}`,
    lead: `Your AI for Pro tools is there until ${esc(aiStarterDate(s.windowEnds))}, and you've used ${Math.round(Number(s.totalUsed) || 0)}% of it. Everything you make stays yours.`});
}
function aiStarterPop(o){
  if (typeof qodPop !== "function") return;
  const made = aiStarterMadeLine(), ex = aiStarterNextExam(), pm = aiStarterPerMonth();
  STPACE.mark();
  qodPop(`<div class="qod-eyebrow">${esc(o.eyebrow)}</div><h2 id="qodT">${o.title}</h2>
    <p class="te-lead">${o.lead}</p>
    ${made ? `<p class="te-lead st-made">${esc(made)}</p>` : ""}
    ${ex && o.kind !== "week" ? `<p class="te-lead st-next">For ${esc(ex.title)} on ${esc(fmtDate(ex.due))}, Pro gives you a Mock Exam and a Prep Plan with no limits.</p>` : ""}
    <p class="te-lead st-x">With Pro you get ${AI_PRO_X_HTML} every week, and no limits on Pro tools.</p>
    ${pm && o.kind !== "week" ? `<p class="te-lead st-price">Pro Yearly works out to ${esc(pm)} a month.</p>` : ""}
    <p class="te-lead"><button type="button" class="link-btn" data-qod-close data-st="ai">See Your AI</button></p>
    <div class="qod-foot"><button type="button" class="btn" data-qod-close data-st="no">Not Now</button><button type="button" class="btn primary" data-qod-close data-st="pro">See Pro</button></div>`, "reward te-pop to-pop qod-plain st-pop st-" + o.kind);
  const pop = document.getElementById("qod"); if (!pop) return;
  pop.addEventListener("click", ev => { const b = ev.target.closest && ev.target.closest("[data-st]"); if (!b) return;
    if (b.dataset.st === "pro") setTimeout(aiStarterSeePro, 280); else if (b.dataset.st === "ai") setTimeout(aiStarterSeeAi, 280); });
}
if (window.__SB_TEST) window.__SB_STARTER = {get: () => aiStarter(), card: () => aiStarterCard(), line: t => aiStarterLine(t), out: w => aiStarterOut(w), soon: () => aiStarterSoon(), made: () => aiStarterMadeLine(), headers: o => aiStarterHeaders(o), room: t => aiStarterRoom(t), pace: STPACE,
  on: () => aiProStarter(), avail: () => aiProAvail(), cfg: t => aiCfg(t), refresh: () => aiProRefresh(), pro: () => aiProGet(), call: o => aiCall(o), words: () => aiStarterWords(), toast: (...a) => toast(...a)};
