/* ===== module: 01-next-up.js: the app's core, time estimates and Next Up ===== */
/* Time estimates */
const median = a => { const s = a.slice().sort((x, y) => x - y), n = s.length; return n ? (n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2) : 0; };
let LEARN = null, LEARN_AT = 0;
const accOf = () => (typeof SBACC !== "undefined" ? SBACC : null);
function learned(){
  if (LEARN && Date.now() - LEARN_AT < 5000) return LEARN;
  const mins = t => Math.max(Number(t.focusMin) || 0, Number(t.actualMin) || 0);
  const done = allTasks().filter(t => t.status === "done" && mins(t) >= 15 && !MILESTONE(t.type));
  const byType = {}, ratios = [];
  done.forEach(t => { const h = mins(t) / 60; (byType[t.type] = byType[t.type] || []).push({h, c: t.courseId, d: t.difficulty, z: sizeOf(t)}); if (isNum(t.hours) && Number(t.hours) > 0 && (!t.checklist.length || t.checklist.every(i => i.done))) ratios.push(h / Number(t.hours)); });
  let r = ratios.length >= 3 ? Math.min(1.8, Math.max(0.7, median(ratios))) : 1, nR = ratios.length;
  const A = accOf(); if (A) { try { const g = A.global(); r = g.r; nR = g.n; } catch(e) { console.warn(e); } }
  LEARN = {byType, ratio: r, nRatio: nR}; LEARN_AT = Date.now();
  return LEARN;
}
// Reading pace: minutes a page in a course. The student's own setting on the course page, moved by what their finished readings
// with pages took (92-accuracy.js); 3 minutes a page until then
const PACE_DEFAULT = 3;
function readPace(cid){
  const A = accOf(); if (A && A.paceFor) { try { const p = A.paceFor(cid).mpp; if (p > 0) return p; } catch (e) { console.warn(e); } }
  const c = cid ? courseOf(cid) : null; return c && Number(c.readPace) > 0 ? Number(c.readPace) : PACE_DEFAULT;
}
const fmtPace = n => String(Math.round(Number(n) * 10) / 10);
// Hours a reading with pages takes at the course's pace (15-minute steps)
const pageHours = t => Math.max(0.25, Math.round(Number(t.pages) * readPace(t.courseId) / 60 * 4) / 4);
// "30 pages · about 1h 30m" (or the hours the student set: "30 pages · 2h"; once finished, the time it took: "30 pages · 1h 20m")
function pagesText(t){
  const n = Number(t && t.pages); if (!(n >= 1)) return "";
  const took = t.status === "done" ? Math.max(Number(t.focusMin) || 0, Number(t.actualMin) || 0) : 0;
  if (took > 0) return `${n} page${n === 1 ? "" : "s"} · ${fmtMins(took)}`;
  const own = isNum(t.hours) && Number(t.hours) > 0;
  return `${n} page${n === 1 ? "" : "s"} · ${own ? fmtHM(Number(t.hours)) : "about " + fmtHM(pageHours(t))}`;
}
/* The starting estimate: what kind of work this is (from its title, else its notes), the typical time an average student needs
   for that kind at its usual grade weight, scaled by this one's weight, and its stated length when it has one. Learned pace
   (92-accuracy.js) multiplies it. Kinds, first match wins: {k, g the group pace is learned in, h hours at weight w, a label,
   write: formal writing (words and pages count at a writing pace), chat: informal writing (a quicker pace)} */
const KINDS = [
  // (a paper's topic proposal is a paragraph or a page on what it will be about, not the paper: "Research Paper: Topic Proposal")
  {k: "topic", rx: /\btopic\s+(proposal|approval|selection|statement)\b|\bthesis\s+statement\b/i, g: "write", h: 2.5, w: 10, label: "a topic proposal", write: true},
  {k: "annbib", rx: /annotated\s+bib/i, g: "write", h: 5, w: 10, label: "an annotated bibliography", write: true},
  {k: "litrev", rx: /\blit(erature)?\.?\s+review\b/i, g: "write", h: 12, w: 15, label: "a literature review", write: true, research: true},
  {k: "research", rx: /\bresearch\s+(paper|essay|report)\b|\bterm\s+paper\b/i, g: "write", h: 14, w: 20, label: "a research paper", write: true, research: true},
  // (a thesis's literature review is sized as one, above; its slides or defense as a presentation, below)
  {k: "thesis", rx: /^(?!.*\b(slides|presentation|defen[cs]e|poster)\b).*\b(thesis|dissertation)\b/i, g: "write", h: 30, w: 10, label: "a thesis chapter", write: true, x: 1.3},
  // (a portfolio collects and revises the term's work, with its reflection: not a short response)
  {k: "portfolio", rx: /\bportfolio\b/i, g: "project", h: 6, w: 15, label: "a portfolio", write: true},
  {k: "replies", rx: /\brepl(y|ies)\b|\brespond(ing)?\s+to\s+(peers|classmates)\b/i, g: "chat", h: 0.5, w: 1, label: "discussion replies", chat: true},
  {k: "discuss", rx: /\bdiscussion\b|\bforum\b|\bpost\b/i, g: "chat", h: 0.75, w: 1, label: "a discussion post", chat: true},
  {k: "respond", rx: /\brespon[sc]e\b|\breflect(ion|ive)?\b|\bjournal\b|\bblog\b|\bsummary\b/i, g: "chat", h: 1.1, w: 2, label: "a short response", chat: true},
  {k: "peer", rx: /\bpeer[- ]?(review|edit|feedback)\b/i, g: "chat", h: 1.1, w: 2, label: "a peer review", chat: true},
  {k: "letter", rx: /\bcover\s+letter\b|\br[ée]sum[ée]\b|\bmemo\b/i, g: "write", h: 2, w: 5, label: "a letter or résumé", write: true},
  {k: "notebook", rx: /\b(notebook|lab\s+book)\s+check\b|\bpre-?lab\b/i, g: "lab", h: 0.5, w: 1, label: "a pre-lab or notebook check"},
  {k: "labrep", rx: /\blab\b.*\breport\b|\breport\b.*\blab\b|\blab\s*write-?up\b/i, g: "lab", h: 3, w: 3, label: "a lab report"},
  {k: "mp", rx: /\bMP\s?\d|\bmachine\s+problem\b|\bprogramming\s+(assignment|project|homework)\b|\bcoding\s+(assignment|project)\b|\bPA\s?\d+\b/i, g: "code", h: 14, w: 8, label: "a programming assignment"},
  {k: "final", rx: /\bfinal\s+project\b|\bcapstone\b|\bterm\s+project\b/i, g: "project", h: 20, w: 25, label: "a final project"},
  {k: "present", rx: /\bpresentation\b|\bposter\b|\bspeech\b|\bpitch\b|\bslide\s?deck\b|\b(?!(lecture|class|chapter|ch|week|wk|unit|review|notes?|ppt|module|lesson)\b)[a-z]+\s+slides\b|\b(thesis|oral|dissertation|proposal)\s+defen[cs]e\b/i, g: "project", h: 6, w: 10, label: "a presentation"},
  // (an online platform's "problem set" is its online homework)
  {k: "onlinehw", rx: /\b(connect|mastering|aleks|achieve|wileyplus|sapling|aplia|mindtap|knewton|launchpad)\b/i, g: "problems", h: 1.75, w: 1.5, label: "an online homework set"},
  {k: "pset", rx: /\bproblem\s*sets?\b|\bp-?sets?\b|\bPS\s?\d+\b/i, g: "problems", h: 4.5, w: 3, label: "a problem set"},
  {k: "sheet", rx: /\bwork(sheet|book)\b|\blearn\s?smart\b|\bsmart\s?book\b|\bzy\s?books?\b|\bpacket\b|\bvocab(ulary)?\b/i, g: "problems", h: 0.75, w: 1, label: "a worksheet"},
  {k: "hw", rx: /\b(hw|homework|webassign|mymathlab|my\s?math\s?lab|exercises?|practice\s+problems?)\b/i, g: "problems", h: 1, w: 1.5, label: "a homework set"},
  {k: "guide", rx: /\bstudy\s+guide\b|\boutline\b|\bconcept\s+map\b|\bflash\s?cards?\b/i, g: "other", h: 2, w: 2, label: "a study guide"},
  {k: "essay", rx: /\bessay\b|\bpaper\b|\b(dbq|leq|saq)\b|\bcase\s+(study|analysis)\b|\banalysis\b|\bbook\s+report\b|\breport\b|\bcritique\b|\bargument\b|\bnarrative\b|\bop-?ed\b|\bcomposition\b/i, g: "write", h: 5, w: 10, label: "an essay", write: true}
];
// When no kind matches: the type's own (a field of study can change it, 39-area.js), at the type's usual weight
const KIND_BASE = {Assignment: {h: 2.5, w: 5}, Project: {h: 8, w: 15}, Lab: {h: 2.5, w: 3}, Reading: {h: 1.5, w: 1}, Study: {h: 1, w: 2}, Other: {h: 1.5, w: 2}};
const TYPE_BASE_H = {Assignment: 3, Project: 10, Lab: 4, Reading: 1.5, Exam: 8, Quiz: 2, Study: 1, Other: 1.5};
const KIND_GROUP = {Assignment: "other", Project: "project", Lab: "lab", Reading: "read", Study: "other", Other: "other"};
const courseText = cid => { const c = cid && typeof courseOf === "function" ? courseOf(cid) : null; return c ? `${c.code || ""} ${c.name || ""}` : ""; };
const CODE_COURSE = cid => /\b(cs|cse|csc|csci|cpsc|csse|cis|cisc|cos|comp|eecs|ece|info)\s*[-/]?\s*\d*[a-z]?\b|\bcomp(uter)?\s?sci|\bcomputer|\bprogramming|\bsoftware|\bcoding/i.test(courseText(cid));
// An upper-level college course (numbered 300 and up, or 3000 and up): its homework and problem sets run longer
const UPPER_COURSE = cid => { const m = courseText(cid).match(/\b[a-z/&]{2,8}\s*[-]?\s*(\d{3,4})[a-z]?\b/i); if (!m) return false; const n = m[1]; return Number(n[0]) >= 3 && Number(n[0]) <= 8; };
function kindOf(t){
  const ti = String(t.title || ""), no = String(t.notes || "");
  if (t.type === "Reading" && /^\s*read\b/i.test(ti)) return null;
  // a project or numbered assignment in a programming course is programming
  // (homework that's a list of problems or proofs stays a problem set)
  if ((t.type === "Project" || t.type === "Assignment") && /^\s*(project|assignment|assign|asst|program|lab|homework|hw|pa|mp)\s*#?\s*\d+/i.test(ti) && !/\b(problems?|proofs?|exercises?)\b/i.test(no) && CODE_COURSE(t.courseId)) return KINDS.find(k => k.k === "mp");
  // the notes only name a kind for the work itself: "analysis + 5-page report" (or "+ a reflection") in a project's notes is
  // part of the project
  return KINDS.find(k => k.rx.test(ti)) || (t.type === "Reading" || t.type === "Study" ? null : KINDS.find(k => k.rx.test(no) && !((k.g === "write" || k.g === "chat") && (t.type === "Project" || t.type === "Lab")))) || null;
}
// The group a task's pace is learned in (writing, problems, code, projects, labs, readings, other)
const paceGroup = t => { const k = kindOf(t); return k ? k.g : KIND_GROUP[t.type] || "other"; };
// ...and the kind within it (a lab report, a coding lab: "t:Lab")
const paceKind = t => { const k = kindOf(t); return k ? k.k : "t:" + (t.type || "Other"); };
// The grade weight to size it by: the one shown (typed, school site, category share or points), else none
function weightFor(t){
  let w = 0; try { const sw = typeof shownWeight === "function" ? shownWeight(t) : null; w = sw ? Number(sw.w) || 0 : 0; } catch (e) { w = 0; }
  if (!w) w = isNum(t.weight) && Number(t.weight) > 0 ? Number(t.weight) : (t.id && PTS_W[t.id]) || 0;
  return w;
}
// Hours a stated length implies: words or pages to write, a talk to prepare, sources to find and read
const rangeMid = (a, b) => b ? (Number(a) + Number(b)) / 2 : Number(a);
function lengthHours(t, k){
  const n = String(t.notes || "") + " " + String(t.title || ""), chat = k && k.chat;
  const words = n.match(/(\d[\d,]{1,5})\s*(?:(?:-|to|–)\s*(\d[\d,]{1,5})\s*)?words?\b/i), pages = n.match(/(\d{1,2})\s*(?:(?:-|to|–)\s*(\d{1,2})\s*)?(?:(?:double|single)[- ]spaced\s*)?(?:pages?|pp)\b(?!\.?\s*\d)/i), mins = n.match(/(\d{1,2})\s*-?\s*min(?:ute)?s?\s+(?:presentation|talk|video|speech)/i);
  let h = 0, basis = "";
  // a lab report's pages and words are mostly method, data, tables and figures: about twice the pace of an essay
  const lab = k && k.k === "labrep";
  if (words) { const w2 = rangeMid(words[1].replace(/,/g, ""), words[2] && words[2].replace(/,/g, "")); if (w2 >= 100 && w2 <= 20000) { h = chat ? w2 / 500 + 0.25 : lab ? w2 / 500 + 1 : w2 / 250 + 1; basis += `, for about ${Math.round(w2).toLocaleString()} words`; } }
  else if (pages && !/\bread(ing)?\b/i.test(n)) { const p2 = rangeMid(pages[1], pages[2]); if (p2 >= 1 && p2 <= 40) { h = chat ? p2 * 0.6 + 0.3 : lab ? p2 * 0.5 + 1 : p2 * 1.2 + 1; basis += `, for about ${Math.round(p2 * 10) / 10} page${p2 === 1 ? "" : "s"}`; } }
  if (mins) { const m2 = Number(mins[1]); if (m2 >= 3 && m2 <= 60) { h = Math.max(h, m2 * 0.35 + 2); basis += `, for a ${m2}-minute talk`; } }
  if (h && k && k.x) h *= k.x;
  // finding and reading sources: about 35 minutes each when a number is given, else an hour for "references" or "research"
  const src = n.match(/(\d{1,2})\s+(?:[\w-]+\s+){0,2}(?:sources?|references?|citations?|articles?)\b/i), ns = src ? Number(src[1]) : 0;
  let sh = 0;
  if (ns >= 1 && ns <= 30) { sh = ns * (lab ? 0.3 : 0.6); basis += `, with ${ns} sources to find and read`; }
  else if (h && !(k && k.research) && /\b(apa|mla|references?|peer[- ]reviewed|sources?|citations?|research)\b/i.test(n)) sh = 1;
  return {h, sh, basis};
}
/* Course workload, from the syllabus or the student: credits, the time out of class a week, and time per item when the syllabus
   states it ("expect 10-20 hours per assignment"). {credits, perWeek: {lo, hi}, perItem: {lo, hi, what}, quote}
   A course's stated time per item is the best first guess for its items of that kind; a heavier week than usual (about 2 hours
   out of class per credit, US college norm) scales its homework, problem sets, programming, projects, labs and papers. */
const WL_WHAT = {"assignment": "assign", "assignments": "assign", "homework": "hw", "homeworks": "hw", "homework assignment": "hw", "homework assignments": "hw", "problem set": "pset", "problem sets": "pset", "pset": "pset", "psets": "pset", "p-set": "pset", "p-sets": "pset", "project": "project", "projects": "project", "lab": "lab", "labs": "lab", "lab report": "lab", "lab reports": "lab", "essay": "write", "essays": "write", "paper": "write", "papers": "write", "programming assignment": "code", "programming assignments": "code", "program": "code", "programs": "code", "machine problem": "code", "machine problems": "code", "reading": "read", "readings": "read"};
const WL_WHAT_RX = "(programming assignments?|homework assignments?|machine problems?|problem sets?|lab reports?|p-?sets?|assignments?|homeworks?|projects?|labs?|essays?|papers?|programs?|readings?)";
function parseWorkload(text){
  const s = String(text || "").replace(/\s+/g, " "), out = {};
  const num = x => Number(String(x).replace(/[^\d.]/g, "")), N = "(\\d{1,2}(?:\\.\\d)?)", R = `(?:between\\s+)?${N}\\s*(?:-|–|—|to|and)\\s*${N}`;
  const quoteOf = i => { const a = Math.max(0, s.lastIndexOf(".", i) + 1), b = s.indexOf(".", i); return s.slice(a, b < 0 ? Math.min(s.length, i + 160) : b + 1).trim().slice(0, 200); };
  // MIT's "3-2-7 units": hours a week in class, in lab, and out of class; 3 units make a credit
  const mu = s.match(/\b(\d{1,2})-(\d{1,2})-(\d{1,2})\s*units?\b/i);
  if (mu) { const a = num(mu[1]), b = num(mu[2]), c = num(mu[3]); if (a + b + c >= 3 && a + b + c <= 30 && c >= 1) { out.credits = Math.round((a + b + c) / 3 * 2) / 2; out.perWeek = {lo: c, hi: c}; out.quote = quoteOf(mu.index); } }
  // credits: "Credits: 3", "3 credit hours", "(4 credits)", "Units: 5", "4-unit course" (not "extra credit", "credit/no credit")
  const cr = s.match(/\b(?:credits?|credit\s+hours?|units?|semester\s+hours?)\s*[:=]\s*(\d(?:\.\d)?)\b/i) || s.match(/\b(\d(?:\.\d)?)\s*[- ]?(?:credit(?:\s+|-)?hours?|credits?|semester\s+hours?|units?)\b(?!\s*(?:of|in)\b)(?![^.]{0,20}\bextra\b)/i);
  if (cr && !mu && !/\bextra\s+credit/i.test(s.slice(Math.max(0, cr.index - 12), cr.index + cr[0].length))) { const c = num(cr[1]); if (c >= 0.5 && c <= 8) out.credits = c; }
  // time per item: "10-20 hours per assignment", "each problem set takes about 8 hours", "problem sets typically take 8-12 hours"
  const per = [
    new RegExp(`(?:${R}|${N})\\s*(?:hours?|hrs?)\\s+(?:per|on\\s+each|for\\s+each|on\\s+every|each|on\\s+an?|for\\s+an?|on\\s+the\\s+average)\\s+(?:typical\\s+|weekly\\s+|(?!(?:weeks?|days?|months?|terms?|class)\\b)[A-Z][A-Za-z+#]{0,5}\\s+)?${WL_WHAT_RX}\\b`, "i"),
    new RegExp(`\\b(?:each|every|the|most|typical|your)?\\s*(?:weekly\\s+)?${WL_WHAT_RX}\\s+(?:(?:will|should|can|may|typically|usually|generally|often|tend\\s+to)\\s+)*(?:take|takes|require|requires|need|needs)\\s+(?:you\\s+)?(?:(?:about|around|approximately|roughly|up\\s+to|between|at\\s+least)\\s+)?(?:${R}|${N})\\s*(?:hours?|hrs?)\\b`, "i")];
  for (const rx of per) {
    const m = s.match(rx); if (!m) continue;
    const g = m.slice(1).filter(x => x != null), words = g.filter(x => /[a-z]/i.test(x)), nums = g.filter(x => /^\d/.test(x)).map(num);
    const what = WL_WHAT[String(words[0] || "").toLowerCase().replace(/\s+/g, " ")];
    if (!what || !nums.length) continue;
    const lo = Math.min(...nums), hi = Math.max(...nums);
    if (lo >= 0.25 && hi <= 60) { out.perItem = {lo, hi, what}; out.quote = quoteOf(m.index); break; }
  }
  // time out of class a week: "expect to spend 6-9 hours per week outside of class", "about 12 hours/week", "2 hours for every credit hour"
  const wk = s.match(new RegExp(`(?:${R}|${N})\\s*(?:\\+\\s*)?(?:hours?|hrs?)\\s*(?:per|a|each|every|\\/)\\s*week\\b`, "i"));
  if (wk && !out.perWeek) { const nums = wk.slice(1).filter(x => x != null).map(num), lo = Math.min(...nums), hi = Math.max(...nums), ctx = s.slice(Math.max(0, wk.index - 120), wk.index + wk[0].length + 80);
    // (class time itself, "meets 3 hours per week", isn't out-of-class work)
    if (lo >= 1 && hi <= 40 && !/\b(meets?|lectures?|class\s+meets|in[- ]class|contact|office\s+hours|lab\s+meets)\b[^.]{0,40}$/i.test(s.slice(Math.max(0, wk.index - 50), wk.index))) { out.perWeek = {lo, hi}; if (!out.quote) out.quote = quoteOf(wk.index); }
    void ctx; }
  if (!out.perWeek) { const pc = s.match(/\b(\d(?:\.\d)?)\s*(?:hours?|hrs?)\b[^.]{0,60}\b(?:for\s+)?(?:every|each|per)\s+(?:credit|unit|semester)\s*(?:hour)?\b/i) || s.match(/\b(?:for\s+)?(?:every|each|per)\s+(?:credit|unit|semester)\s*(?:hour)?\b[^.]{0,60}?\b(\d(?:\.\d)?)\s*(?:hours?|hrs?)\b/i);
    if (pc && out.credits) { const r = num(pc[1]); if (r >= 1 && r <= 4) { out.perWeek = {lo: r * out.credits, hi: r * out.credits}; if (!out.quote) out.quote = quoteOf(pc.index); } } }
  return out;
}
// The course's workload as the estimate uses it: the student's own setting first, then the syllabus's
function courseLoad(cid){
  const c = cid && typeof courseOf === "function" ? courseOf(cid) : null; if (!c) return null;
  const w = c.workload || {}, credits = Number(c.credits) > 0 ? Number(c.credits) : Number(w.credits) > 0 ? Number(w.credits) : 0;
  const pw = Number(c.weekHours) > 0 ? {lo: Number(c.weekHours), hi: Number(c.weekHours), own: true} : w.perWeek && Number(w.perWeek.lo) > 0 ? w.perWeek : null;
  const pi = w.perItem && Number(w.perItem.lo) > 0 && WL_GROUPS[w.perItem.what] ? w.perItem : null;
  return pw || pi ? {credits, perWeek: pw, perItem: pi} : null;
}
// which kinds of work a stated time per item covers ("assignment" in a programming course is its programs)
const WL_GROUPS = {assign: ["hw", "pset", "mp", "t:Assignment"], hw: ["hw", "pset", "onlinehw"], pset: ["pset", "hw"], project: ["final", "mp", "t:Project"], lab: ["labrep", "t:Lab"], write: ["essay", "research"], code: ["mp"], read: ["t:Reading"]};
const WL_WORD = {assign: "assignment", hw: "homework", pset: "problem set", project: "project", lab: "lab", write: "paper", code: "programming assignment", read: "reading"};
const WL_SCALED = ["problems", "code", "project", "lab", "write"];
const gmean = (a, b) => Math.sqrt(Number(a) * Number(b));
// The starting estimate before any learning: {h, basis, k kind or null, g pace group}
function priorEstimate(t){
  const k = kindOf(t), dm = DIFF_M[t.difficulty] || 1, W = weightFor(t);
  let base, label;
  if (k) { base = k; label = k.label; }
  else {
    const b = KIND_BASE[t.type] || KIND_BASE.Other, area = TYPE_DEFAULTS[t.type] && TYPE_BASE_H[t.type] ? TYPE_DEFAULTS[t.type].h / TYPE_BASE_H[t.type] : 1;
    base = {h: b.h * area, w: b.w}; label = `${/^[AEIOU]/.test(t.type) ? "an" : "a"} ${t.type === "Other" ? "task" : t.type.toLowerCase()}`;
  }
  let h = base.h, basis = `Typical for ${label}${t.difficulty && t.difficulty !== "med" ? ` marked ${DIFF_LABEL[t.difficulty].toLowerCase()}` : ""}`;
  if (W) h *= Math.min(2.2, Math.max(0.5, Math.pow(W / base.w, 0.4)));
  // a reading given as a page range (pp. 112-140): the pages at the course's reading pace
  const pr = !k && t.type === "Reading" ? String(t.title || "").match(/\b(?:pp?|pages?)\.?\s*(\d{1,4})\s*(?:-|–|to)\s*(\d{1,4})\b/i) : null;
  if (pr && Number(pr[2]) > Number(pr[1]) && Number(pr[2]) - Number(pr[1]) < 300) { const np = Number(pr[2]) - Number(pr[1]) + 1; return {h: np * readPace(t.courseId) / 60 * dm, basis: `${np} pages at ${fmtPace(readPace(t.courseId))} min a page`, k: null, g: "read", kk: "t:Reading"}; }
  // a reading of several chapters
  if (!k && t.type === "Reading") { const ch = String(t.title || "").match(/\bch(?:apters?|s?\.)?\s*(\d{1,2})\s*(?:-|–|&|and|to)\s*(\d{1,2})\b/i); if (ch && Number(ch[2]) > Number(ch[1]) && Number(ch[2]) - Number(ch[1]) < 6) { h = 1.1 * (Number(ch[2]) - Number(ch[1]) + 1); basis = `Typical for ${Number(ch[2]) - Number(ch[1]) + 1} chapters of reading`; } }
  const hLevel = h, basisLevel = basis;
  // homework and problem sets in an upper-level course (not worksheets or online platforms)
  if (k && (k.k === "hw" || k.k === "pset" || k.k === "mp") && UPPER_COURSE(t.courseId)) { h *= 1.35; basis += " in an upper-level course"; }
  if (k && k.k === "hw" && UPPER_COURSE(t.courseId) && !/\bexercises?\b/i.test(String(t.title || ""))) { h = Math.max(h, 4.5 * 1.35 * (W ? Math.min(2.2, Math.max(0.5, Math.pow(W / 3, 0.4))) : 1)); basis = basis.replace("a homework set", "a homework set (problem-set size)"); }
  // a reading with its pages in the title or notes ("20 pages of textbook"), at the course's reading pace; notes to take on it
  // (graded notes, an outline) roughly double it
  if (!k && t.type === "Reading") {
    const pm = (String(t.title || "") + " " + String(t.notes || "")).match(/\b(\d{1,3})\s*(?:-|to|–)?\s*(\d{1,3})?\s*pages?\b/i);
    if (pm) { const np = rangeMid(pm[1], pm[2]); if (np >= 2 && np <= 300) { const notes = /\bnotes?\b|\boutline\b|\bannotat/i.test(String(t.notes || "") + " " + String(t.title || "")); h = np * readPace(t.courseId) / 60 * (notes ? 1.75 : 1); basis = `${Math.round(np)} pages at ${fmtPace(readPace(t.courseId))} min a page${notes ? ", with notes to take" : ""}`; } }
  }
  // the course's own workload (courseLoad): a stated time per item of this kind is the guess; a heavier or lighter week than
  // usual scales the work done out of class (in place of the upper-level rule, which only guesses at the same thing). A syllabus's
  // hours a week are a rough figure, so they count only when far from the usual 2 hours a credit; the student's own count sooner
  const L = courseLoad(t.courseId), kk0 = k ? k.k : "t:" + (t.type || "Other"), g0 = k ? k.g : KIND_GROUP[t.type] || "other";
  if (L && L.perItem && WL_GROUPS[L.perItem.what].includes(kk0)) {
    const pi = L.perItem; h = gmean(pi.lo, pi.hi);
    basis = `Your syllabus says ${pi.lo === pi.hi ? fmtHM(pi.lo) : `${fmtHM(pi.lo)} to ${fmtHM(pi.hi)}`} per ${WL_WORD[pi.what] || "item"}`;
  } else if (L && L.perWeek && WL_SCALED.includes(g0)) {
    const wk = gmean(L.perWeek.lo, L.perWeek.hi), f = Math.min(2.2, Math.max(0.6, Math.pow(wk / (2 * (L.credits || 3)), 0.6)));
    if (Math.abs(f - 1) >= (L.perWeek.own ? 0.1 : 0.2)) { h = hLevel * f; basis = basisLevel + `, in a course that ${L.perWeek.own ? "takes you" : "asks for"} about ${fmtHM(Math.round(wk * 2) / 2)} a week out of class`; }
  }
  const len = lengthHours(t, k);
  if (len.h) {
    // a stated length says more than the kind; a project's write-up comes on top of the project itself
    h = (k ? k.g === "project" && k.k !== "present" : t.type === "Project") ? h * 0.6 + len.h : Math.max(h * 0.6, len.h);
    h += len.sh; basis += len.basis;
  } else if (len.sh) {
    h = k && k.k === "annbib" ? Math.max(h, len.sh + 0.5) : h + len.sh * 0.5; basis += len.basis;
  }
  // how long this very assignment took classmates (Class Times, off unless turned on): the class's median, pulled a little toward
  // the guess above; the student's own pace is applied on top of it as on any other guess
  const ct = typeof window !== "undefined" && window.SBCT ? window.SBCT.classTime(t) : null;
  if (ct) { h = window.SBCT.blend(h, ct); basis = `${ct.n} classmates took about ${fmtHM(ct.p50)}${ct.p75 > ct.p25 ? ` (most ${fmtHM(ct.p25)} to ${fmtHM(ct.p75)})` : ""}`; }
  return {h: h * dm, basis, k, g: k ? k.g : KIND_GROUP[t.type] || "other", kk: k ? k.k : "t:" + (t.type || "Other")};
}
if (window.__SB_TEST) window.__sbPrior = {priorEstimate: t => priorEstimate(t), localEstimate: t => localEstimate(t), parseWorkload: s => parseWorkload(s)};
const roundEst = h => h < 2 ? Math.max(0.25, Math.round(h * 4) / 4) : Math.round(h * 2) / 2;
// Kept for the history list in the AI prompt and older callers: how size compares with a typical task of its type
function sizeOf(t){
  const d = TYPE_DEFAULTS[t.type] || TYPE_DEFAULTS.Other, w = weightFor(t);
  return w > 0 ? Math.min(2.5, Math.max(0.6, Math.sqrt(w / d.w))) : 1;
}
function localEstimate(t){
  if (Number(t.pages) >= 1 && !MILESTONE(t.type)) return {hours: pageHours(t), basis: `${t.pages} page${Number(t.pages) === 1 ? "" : "s"} at ${fmtPace(readPace(t.courseId))} min a page`};
  const P = priorEstimate(t), A = accOf();
  let f = {f: 1, n: 0}; if (A && A.paceFactor) { try { f = A.paceFactor(t); } catch (e) { console.warn(e); } }
  let basis = P.basis;
  if (f.n >= 2 && Math.abs(f.f - 1) >= 0.12) basis += `, and you usually take about ${f.f.toFixed(1)}x that${f.level !== "global" ? ` on ${PACE_WORD[P.g] || "work like this"}` : ""}`;
  return {hours: roundEst(P.h * f.f), basis, prior: P.h, factor: f.f};
}
const PACE_WORD = {write: "writing", chat: "short writing", problems: "problem sets and homework", code: "programming", project: "projects", lab: "labs", read: "readings", other: "work like this"};
const EST_SCHEMA = {type: "OBJECT", properties: {hours: {type: "NUMBER"}, low: {type: "NUMBER"}, high: {type: "NUMBER"}, why: {type: "STRING", description: "One sentence"}, steps: {type: "ARRAY", items: {type: "STRING"}, description: "3 to 6 concrete steps, each under 60 characters"}}, required: ["hours", "why"]};
async function aiEstimate(t){
  const L = learned(), c = courseOf(t.courseId);
  const hist = Object.entries(L.byType).map(([k, v]) => `${k}: ${v.length} done, typical ${fmtHM(median(v.map(x => x.h)))}`).join("; ") || "no history yet";
  const r = await aiCall({task: "estimate", fast: true, maxTokens: 1500, temperature: 0.2, schema: EST_SCHEMA, parts: [{text: `Task: ${t.title}\nType: ${t.type}\nCourse: ${c ? c.name : "none"}\nDifficulty: ${DIFF_LABEL[t.difficulty] || "Medium"}\nGrade weight: ${weightForAi(t) || "unknown"}\nNotes: ${t.notes || "none"}\nChecklist: ${(t.checklist || []).map(i => i.text).join("; ") || "none"}\nThis student's history (focused time actually spent): ${hist}. They take about ${L.ratio.toFixed(2)}x their own estimates.`}],
    system: "Estimate how many hours of focused work this task will take this particular student. Use their history when it's relevant, otherwise typical times for a college student. Give a best guess plus a low-high range, a one-sentence reason, and a few concrete steps to do it. Return JSON only."});
  const h = Number(r.data.hours);
  if (!(h > 0)) throw aiErr("bad", "The AI couldn't estimate that. Try adding a few notes about the task.");
  return {hours: Math.max(0.25, Math.round(h * 4) / 4), low: Number(r.data.low) || null, high: Number(r.data.high) || null, why: String(r.data.why || ""), steps: (r.data.steps || []).map(s => String(s).trim()).filter(Boolean).slice(0, 8)};
}
function tfSnapshot(){
  const f = dlg.querySelector("form"); if (!f) return null;
  const g = n => { const el = f.querySelector(`[name="${n}"]`); return el ? (el.type === "radio" ? (f.querySelector(`[name="${n}"]:checked`) || {}).value : el.value) : ""; };
  return {title: g("title"), type: g("type"), courseId: g("courseId"), notes: g("notes"), weight: g("weight"), difficulty: g("difficulty") || "med", checklist: $$("#clList input[type=text]", f).map(i => ({text: i.value, done: false}))};
}
async function tfEstimate(btn){
  const t = tfSnapshot(); if (!t) return;
  const out = $("#estHint"), hi = dlg.querySelector('[name="hours"]');
  out.hidden = false;
  if (!aiReady()) { const e = localEstimate(t); hi.value = e.hours; out.innerHTML = `About <b>${fmtHM(e.hours)}</b>. ${esc(e.basis)}.${learned().nRatio >= 3 && Math.abs(learned().ratio - 1) > 0.15 ? ` You usually take ${learned().ratio.toFixed(1)}× your own estimates, and Today's Plan allows for that.` : ""}`; hi.dispatchEvent(new Event("input", {bubbles: true})); return; }
  btn.disabled = true; out.innerHTML = `<span class="ai-spin" aria-hidden="true"></span> Estimating…`;
  try {
    const e = await aiEstimate(t);
    hi.value = e.hours; hi.dispatchEvent(new Event("input", {bubbles: true}));
    out.innerHTML = `${AI_ICON} ${aiWho() ? esc(aiWho()) + " estimates about" : "About"} <b>${fmtHM(e.hours)}</b>${e.low && e.high ? ` (${fmtHM(e.low)} to ${fmtHM(e.high)})` : ""}. ${esc(e.why)}${e.steps.length && !t.checklist.length ? ` <button type="button" class="link-btn" id="estSteps">Add ${e.steps.length} Steps to the Checklist</button>` : ""}`;
    const sb = $("#estSteps");
    if (sb) sb.addEventListener("click", () => { const inp = $("#clNew"), add = $("#clAdd"); e.steps.forEach(s => { inp.value = s; add.click(); }); sb.remove(); });
  } catch(err) { const l = localEstimate(t); hi.value = l.hours; out.textContent = `${err.message} Used your usual time instead: about ${fmtHM(l.hours)}.`; }
  btn.disabled = false;
}

/* Next Up feedback */
const NUFB_LS = "studyboard:nextFb";
const nufbLoad = () => { try { const a = JSON.parse(localStorage.getItem(NUFB_LS) || "[]"); return Array.isArray(a) ? a : []; } catch(e) { return []; } };
function nufbAdd(kind, t){
  if (!t) return;
  try { const a = nufbLoad().filter(e => Date.now() - e.at < 30 * 864e5); a.push({k: kind, id: t.id, ty: t.type || "", c: t.courseId || "", at: Date.now()}); localStorage.setItem(NUFB_LS, JSON.stringify(a.slice(-200))); } catch(e) {}
}
function nufbDrop(kind, id){
  try { const a = nufbLoad(), i = a.map(e => e.k === kind && e.id === id).lastIndexOf(true); if (i >= 0) { a.splice(i, 1); localStorage.setItem(NUFB_LS, JSON.stringify(a)); } } catch(e) {}
}
// One skip usually means "not right now", so skips only count against a whole type or course once they come on two or more days
function nufbWeights(ev, now){
  const w = {type: {}, course: {}, task: {}}, days = {type: {}, course: {}};
  const live = (ev || []).filter(e => { const age = (now - e.at) / 864e5; return age >= 0 && age <= 30; });
  const dayOf = at => new Date(at).toDateString();
  live.forEach(e => { if (e.k !== "skip") return; if (e.ty) (days.type[e.ty] = days.type[e.ty] || new Set()).add(dayOf(e.at)); if (e.c) (days.course[e.c] = days.course[e.c] || new Set()).add(dayOf(e.at)); });
  live.forEach(e => {
    if (e.k !== "skip" && e.k !== "accept") return;
    const age = (now - e.at) / 864e5, skip = e.k === "skip", v = (skip ? -1 : 1) * Math.pow(0.5, age / 10);
    if (e.ty && (!skip || days.type[e.ty].size >= 2)) w.type[e.ty] = (w.type[e.ty] || 0) + v;
    if (e.c && (!skip || days.course[e.c].size >= 2)) w.course[e.c] = (w.course[e.c] || 0) + v;
    if (skip && e.id) w.task[e.id] = (w.task[e.id] || 0) + Math.pow(0.5, age / 3);
  });
  return w;
}
function nufbMult(w, type, course, id, dl){
  if (dl <= 0) return 1;
  let f = 1 + Math.max(-0.15, Math.min(0.1, 0.04 * ((w.type[type] || 0) + (w.course[course] || 0))));
  f *= Math.max(0.8, 1 - 0.07 * (w.task[id] || 0));
  return Math.max(0.7, Math.min(1.1, f));
}
// Time of day buckets, and when this student actually studies
const dayPartOf = h => h < 5 ? "night" : h < 12 ? "morning" : h < 17 ? "afternoon" : h < 21 ? "evening" : "night";
function peakStudyHours(hist, now){
  const bins = new Array(24).fill(0);
  (hist || []).forEach(h => { const m = /^Focus session:? (\d+)m/.exec(h.text || ""); if (m && now - h.at < 30 * 864e5) bins[new Date(h.at).getHours()] += Number(m[1]); });
  const ex = accOf() ? accOf().extraBins(now) : null; if (ex) ex.forEach((v, i) => { bins[i] += v; });
  const total = bins.reduce((a, b) => a + b, 0); if (total < 90) return "";
  let best = 0, bi = 0;
  for (let i = 0; i < 24; i++) { const s = bins[i] + bins[(i + 1) % 24] + bins[(i + 2) % 24]; if (s > best) { best = s; bi = i; } }
  return `${pad(bi)}:00 to ${pad((bi + 3) % 24)}:00`;
}
// Keep only picks that are real, open, unblocked and doable now
function autoCleanNext(raw, back, ok, textOf){
  const seen = new Set(), out = [];
  (Array.isArray(raw) ? raw : []).forEach(x => {
    const id = x && back[String(x.ref || "").trim()];
    if (!id || seen.has(id) || !ok(id)) return;
    seen.add(id);
    const tt = textOf ? textOf(id, x.why, x.step) : {why: String(x.why || ""), step: String(x.step || "")};
    out.push({id, why: tt.why, step: tt.step, min: Math.max(10, Math.min(180, Number(x.minutes) || 0)) || null});
  });
  return out.slice(0, 5);
}

/* Time worked on a task, day by day: focus sessions and time you typed in.
   Kept on the task as workLog [{id, d: "YYYY-MM-DD", m: minutes, k: "focus" | "log", at}], so it syncs and lasts.
   A task from before the log existed reads its history lines instead */
const CLOCK_IC = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>';
const WORK_RX = /^(Focus session|Logged time):? (\d+)m/;
const isoDay = ms => { const x = new Date(ms); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`; };
function workEntries(t){
  if (!t) return [];
  if (Array.isArray(t.workLog)) return t.workLog.filter(e => e && Number(e.m) > 0 && /^\d{4}-\d{2}-\d{2}$/.test(e.d || "")).map(e => ({id: e.id || "", d: e.d, min: Number(e.m), kind: e.k === "log" ? "logged" : "focus", at: Number(e.at) || new Date(e.d + "T12:00").getTime()}));
  return (t.history || []).map(h => { const m = h && typeof h.text === "string" && Number.isFinite(Number(h.at)) ? WORK_RX.exec(h.text) : null; return m ? {id: "", d: isoDay(Number(h.at)), min: Number(m[2]), kind: m[1] === "Logged time" ? "logged" : "focus", at: Number(h.at)} : null; }).filter(Boolean);
}
// Adds time to a copy of a task (n): its total, its day-by-day log and a history line. day defaults to today
function addWork(n, min, kind, day, at){
  min = Math.round(Number(min) || 0); if (!(min > 0)) return n;
  day = /^\d{4}-\d{2}-\d{2}$/.test(day || "") ? day : todayISO();
  at = Number(at) || (day === todayISO() ? Date.now() : new Date(day + "T12:00").getTime());
  if (!Array.isArray(n.workLog)) n.workLog = workEntries(n).map(e => ({id: uid(), d: e.d, m: e.min, k: e.kind === "logged" ? "log" : "focus", at: e.at}));
  n.workLog = n.workLog.concat({id: uid(), d: day, m: min, k: kind === "log" ? "log" : "focus", at}).slice(-500);
  n.focusMin = (Number(n.focusMin) || 0) + min;
  n.history = (n.history || []).concat({at, text: kind === "log" ? `Logged time: ${min}m` : `Focus session: ${min}m`}).slice(-30);
  return n;
}
/* "About how long did it take?": work marked done with no time logged gets a small bar with one-tap answers, so the plan learns how
   long things really take without asking anyone to time themselves. It goes by itself after 12 seconds or with the X, never for exams
   or study sessions, and not again for the same task. The answer is logged time for today (addWork). */
const TIME_OPTS = [15, 30, 60, 120, 240];
function askTimeTaken(id){
  const t = state.tasks[id];
  if (!t || t.status !== "done" || MILESTONE(t.type) || t.prepFor || t.xs || t.gt || workEntries(t).length || (Number(t.focusMin) || 0) > 0) return;
  // the accuracy chip (92-accuracy.js) is already asking how long it took: one question at a time
  { const ac = document.getElementById("accChip"); if (ac && !ac.hidden && ac.innerHTML) return; }
  let bar = document.getElementById("timeAsk");
  if (!bar) { bar = document.createElement("div"); bar.id = "timeAsk"; bar.setAttribute("role", "group"); document.body.appendChild(bar); }
  clearTimeout(bar._t);
  const lbl = m => m < 60 ? `${m}m` : m === 240 ? "4h+" : `${m / 60}h`;
  bar.setAttribute("aria-label", "How long it took");
  bar.innerHTML = `<span class="ta-q">About how long did <b>${esc(t.title)}</b> take?</span><span class="ta-opts">${TIME_OPTS.map(m => `<button type="button" class="btn small" data-ta="${m}">${lbl(m)}</button>`).join("")}</span><button type="button" class="ta-x" data-ta="x" aria-label="Not Now">\u00D7</button>`;
  bar.dataset.id = id; bar.hidden = false;
  // the "Completed …" toast with Undo is usually still up: stand just above it and centred on it, rather than sitting on top of it
  const tr = document.querySelector("#toast.show")?.getBoundingClientRect();
  bar.style.bottom = tr && tr.height ? Math.round(innerHeight - tr.top + 8) + "px" : "";
  bar.style.left = tr && tr.width ? Math.round(tr.left + tr.width / 2) + "px" : "";
  bar.onclick = e => {
    const b = e.target.closest("[data-ta]"); if (!b) return;
    bar.hidden = true; clearTimeout(bar._t);
    const m = Number(b.dataset.ta), x = state.tasks[bar.dataset.id]; if (!(m > 0) || !x) return;
    // the same as Log Time, so it counts toward the day's study time too (92-accuracy.js logTime)
    SBACC.logTime(x.id, m, "log", `Logged ${lbl(m).replace("+", "")} on ${x.title}`);
  };
  bar._t = setTimeout(() => { bar.hidden = true; }, 12000);
  // any tap elsewhere puts it away, so it never sits over the work under it
  if (!bar._away) { bar._away = true; document.addEventListener("pointerdown", e => { if (!bar.hidden && !bar.contains(e.target)) { bar.hidden = true; clearTimeout(bar._t); } }, true); }
}
// Minutes per day for one task, newest day first: [{d, min, focus, logged, items}]
function workByDay(t){
  const by = {};
  workEntries(t).forEach(e => { const r = by[e.d] || (by[e.d] = {d: e.d, min: 0, focus: 0, logged: 0, items: []}); r.min += e.min; r[e.kind === "logged" ? "logged" : "focus"] += e.min; r.items.push(e); });
  return Object.values(by).sort((a, b) => a.d < b.d ? 1 : -1);
}
/* "Enough for today": a task you've worked for the time the plan gave it, or that you said was enough, steps aside
   for the rest of the day even though it isn't finished. It is recorded in the task's own history, so it syncs. */
const dayStartMs = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d.getTime(); };
const workedToday = t => { const d = todayISO(); return workEntries(t).reduce((m, e) => e.d === d ? m + e.min : m, 0); };
// "Enough for today" lasts until 4 AM, so pressing it just after midnight doesn't carry over into the next day
const enoughSinceMs = () => { const d = new Date(); if (d.getHours() < 4) d.setDate(d.getDate() - 1); d.setHours(4, 0, 0, 0); return d.getTime(); };
const markedEnough = t => { const ds = enoughSinceMs(); return (t.history || []).some(h => h.text === "Enough for today" && h.at >= ds); };
const enoughToday = (t, x) => {
  if (!t) return false; if ((x && x.enough) || markedEnough(t)) return true;
  const target = x && x.alloc > 0 ? Math.max(10, Math.round(x.alloc * 60)) : 0;
  // the plan already counts time worked today (less left on the task, less of today left), so when today's time covers all
  // that's left, the plan means "finish it today": 30m logged on an overdue 1h task leaves 30m today, not "enough"
  if (target > 0 && x.R > 0 && x.alloc + 0.125 >= x.R) return false;
  return target > 0 && workedToday(t) >= target;
};
/* Next Up: the one thing to do right now */
// Suggestions set aside stay aside for the rest of the day, even after a reload
const NUSKIP_LS = "studyboard:nextSkip";
function nuSkips(){
  const today = todayISO();
  if (!ui.skipLoaded) {
    ui.skipLoaded = true;
    try { const s = JSON.parse(localStorage.getItem(NUSKIP_LS) || "null"); if (s && s.day === today && Array.isArray(s.ids)) ui.skipNext = {day: today, ids: s.ids.filter(x => typeof x === "string").slice(-50)}; } catch(e) {}
  }
  if (!ui.skipNext || ui.skipNext.day !== today) ui.skipNext = {day: today, ids: []};
  return ui.skipNext;
}
function nuSkipSave(){ try { if (ui.skipNext) localStorage.setItem(NUSKIP_LS, JSON.stringify(ui.skipNext)); } catch(e) {} }
// Work with nothing left that isn't marked done yet: it only needs checking over and handing in
const nuSubmit = x => !(x.R > 0) && x.dl > 0 && !x.fixed && !MILESTONE(x.t.type);
// Work due now ranks in bands of its own: kept to save the most marks today (2), then the rest due now (1), then everything
// else (0). The nudges below never move a task across bands, and inside band 2 they change nothing, so the order that
// saves the most marks (earliest cut-off first) holds.
const NU_TIER = 1e5;
const nuBand = x => x.tier ? (x.tierSkip ? 1 : 2) : x.score >= 1000 ? 1 : 0;
// The part of a score that is the band's own offset (computeFocus scores due-now work 2000 or 3000 plus its place)
const nuOff = x => x.tier ? (x.tierSkip ? 2000 : 3000) : x.score >= 1000 ? 1000 : 0;
// The task already shown stays first unless another beats it by this much, so Do This Next doesn't flip as the clock moves
const NU_STICK = 1.15;
const nuSig = () => (typeof state !== "undefined" && state ? state.updated || 0 : 0) + "|" + todayISO();
function nuStick(scored){
  const L = ui.nuLast;
  if (!L || L.sig !== nuSig() || Date.now() - L.at > 3 * 36e5 || scored.length < 2) return;
  const i = scored.findIndex(y => y.x.t.id === L.id); if (i <= 0) return;
  const y = scored[i], top = scored[0], own = z => z.s - z.tier * NU_TIER;
  if (y.tier !== top.tier || y.tier === 2 || y.x.guarded) return;
  if (own(y) * NU_STICK >= own(top)) { scored.splice(i, 1); scored.unshift(y); }
}
// Scores what can be done now for this moment: the time of day, the next class, what you just worked on and your feedback
function nuScore(F){
  const sk = nuSkips(), now = new Date(), hr = now.getHours(), hm = pad(hr) + ":" + pad(now.getMinutes());
  const recent = t => (t.history || []).some(h => /^Focus session/.test(h.text) && Date.now() - h.at < 3 * 3600000);
  const pool = F.ranked.filter(x => inFilter(x.t) && canDoNow(x.t) && !x.dead && !sk.ids.includes(x.t.id) && (x.R > 0 || x.dl <= 0 || nuSubmit(x)) && !enoughToday(x.t, x));
  const focusLen = Number(pomoCfg().focus) || 25;
  let gapMin = null, gapWhat = "";
  if (!pool.length) return {pool, scored: [], gapMin, gapWhat, focusLen, now};
  try {
    const nowMin = hr * 60 + now.getMinutes();
    const nx = schOccurrences(todayISO(), todayISO()).filter(o => !o.skipped && o.start && !(o.type === "meet" && o.m && o.m.kind === "Office Hours") && !(o.type === "avail" && (o.avail.kind === "protected" || o.avail.seg === "tail"))).map(o => ({o, m: Number(o.start.slice(0, 2)) * 60 + Number(o.start.slice(3, 5))})).filter(y => y.m > nowMin).sort((a, b) => a.m - b.m)[0];
    if (nx && nx.m - nowMin <= 75) { gapMin = nx.m - nowMin; gapWhat = nx.o.label || nx.o.title || "your class"; }
  } catch(e) {}
  const courseMin = {}, dayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  tasksArr().forEach(t => (t.history || []).forEach(h => { const mm = /^Focus session:? (\d+)m/.exec(h.text || ""); if (mm && h.at >= dayStart && t.courseId) courseMin[t.courseId] = (courseMin[t.courseId] || 0) + Number(mm[1]); }));
  const fbW = nufbWeights(nufbLoad(), Date.now());
  const pk = accOf() ? accOf().peak(Date.now()) : null;
  const scored = pool.map(x => {
    const t = x.t, why = [], tier = nuBand(x), base = x.score - nuOff(x), submit = !(x.R > 0) && x.dl > 0;
    let m = x.alloc > 0 ? 1 : 0.8;
    const sessionH = Math.min(x.alloc > 0 ? x.alloc : x.R, focusLen * 2 / 60);
    if (submit) { m *= 0.5; why.push("Nothing left to do but check it over and hand it in"); }
    if (x.dl === 0 && t.time && t.time > hm) { m *= 1.25; why.push(`Due at ${fmtTime(t.time)} today`); }
    if (recent(t)) { m *= 1.15; why.push("You were just working on this, so it's quick to pick back up"); }
    if ((pk ? pk.hours.includes(hr) : hr < 12) && diffOf(t) === "hard") { m *= 1.1; why.push(pk ? tr("acc.peakHard", "Hard, and this is when you usually do your best work") : "Hard, so it's best done now while you're fresh"); }
    if (hr >= 21) { if (diffOf(t) === "hard" && x.dl > 1 && !(pk && pk.hours.includes(hr))) m *= 0.8; if ((x.R > 0 ? x.R : sessionH) <= 0.75) { m *= 1.1; why.push("Short enough to finish tonight"); } }
    // Before a class: finishing it in the gap counts most, but a big task whose session for today fits isn't held back
    if (gapMin != null && gapMin >= 15 && !submit) {
      if (x.R * 60 <= gapMin + 5) { m *= 1.3; why.push(`Fits in the ${gapMin} minutes before ${gapWhat}`); }
      else if (x.alloc > 0 && sessionH * 60 <= gapMin + 5) { m *= 1.1; why.push(`A session fits in the ${gapMin} minutes before ${gapWhat}`); }
      else if (diffOf(t) === "hard") m *= 0.85;
    }
    if (t.prepFor && !t.xs) why.push("Part of your exam study plan");
    if (accOf() && !t.xs) { const ub = accOf().underBoost(t); if (ub > 1 && x.dl > 0) { m *= ub; why.push(tr("acc.underWhy", "These usually take you longer than you estimate")); } }
    if (x.dl > 0 && t.courseId && (courseMin[t.courseId] || 0) >= 120) m *= 0.92;
    m *= nufbMult(fbW, t.type, t.courseId, t.id, x.dl);
    const s = tier * NU_TIER + Math.min(tier === 2 ? base : base * m, NU_TIER - 1);
    return {x, s, why, sessionH, tier};
  });
  deadlineGuard(scored, y => y.x, "s");
  scored.sort((a, b) => b.s - a.s);
  nuStick(scored);
  return {pool, scored, gapMin, gapWhat, focusLen, now};
}
// The AI's pick from the student's last Ask AI, while the task list is unchanged, if it's still open and doesn't jump something more pressing
function nuAiPick(scored, exm){
  let ai = !exm && nuAiFresh() ? (AUTO.next.list || []).find(x => scored.some(y => y.x.t.id === x.id)) : null;
  if (ai) {
    const idx = scored.findIndex(y => y.x.t.id === ai.id), y = scored[idx], top = scored[0];
    const urgent = top.x.dl <= 0 && top.x.R > 0 && (top.x.behind > 0 || top.x.rho >= 0.9) && y.x.dl > 0;
    const leap = scored.slice(0, idx).some(z => z.x.dl >= 0 && z.x.dl <= 3 && z.x.R > 0 && y.x.dl >= z.x.dl + 7 && (y.x.own || 0) < 0.75);
    if (urgent || leap || y.tier < top.tier || (idx > 5 && y.s < top.s * 0.6)) ai = null;
  }
  return ai;
}
// What Do This Next would choose before the timeline is laid out. Today's free-time timeline puts it first, so the two agree
function nuLead(F){
  const keep = ui.nextShown;
  try {
    const r = nuScore(F); if (!r.scored.length) return "";
    // the task chosen in Wrap Up Today as this day's first leads the timeline too
    const first = typeof wrapFirst === "function" ? r.scored.find(y => wrapFirst(y.x.t)) : null; if (first) return first.x.t.id;
    const exm = typeof SBEXAM !== "undefined" ? SBEXAM.rankNext(F, r.scored, r.pool, r.focusLen) : null;
    if (exm && exm.study) return "";
    // Today's Plan decides what gets time today; right now picks among that
    const today = r.scored.filter(y => y.x.alloc > 0), list = today.length ? today : r.scored, ai = nuAiPick(list, exm);
    return ai ? ai.id : list[0].x.t.id;
  } catch(e) { console.warn("next up lead", e); return ""; } finally { ui.nextShown = keep; }
}
function nextUp(F){
  const {pool, scored, gapMin, focusLen, now} = nuScore(F), hr = now.getHours();
  // Wrap Up Today's choice of this day's first task comes first, until a focus session on it (01-wrap-up.js)
  const first = typeof wrapFirst === "function" ? scored.find(y => wrapFirst(y.x.t)) || null : null;
  if (!pool.length) { const em = typeof SBEXAM !== "undefined" ? SBEXAM.rankNext(F, [], pool, focusLen) : null; return (em && em.study) || nextUpStudy(F, null, pool, focusLen); }
  const exm = first ? null : typeof SBEXAM !== "undefined" ? SBEXAM.rankNext(F, scored, pool, focusLen) : null;
  if (exm && exm.study) return exm.study;
  let aiPick = first ? null : nuAiPick(scored, exm);
  // Do This Next is whatever the day's timeline has scheduled now, or next: the two always agree
  const nowM = hr * 60 + now.getMinutes(), sb = F.slotsBy || {};
  const planned = first ? null : scored.map(y => { const l = (sb[y.x.t.id] || []).filter(sl => sl && sl.e > nowM); return {y, at: l.length ? Math.min(...l.map(sl => Math.max(sl.s, nowM))) : null}; }).filter(o => o.at != null).sort((a, b) => a.at - b.at)[0];
  if (planned && !(aiPick && aiPick.id === planned.y.x.t.id)) aiPick = null;
  const pick = first ? first : planned ? planned.y : aiPick ? scored.find(y => y.x.t.id === aiPick.id) : scored[0];
  ui.nextShown = pick.x.t.xs ? pick.x.t.xs.id : pick.x.t.id;
  const L = ui.nuLast, sig = nuSig();
  ui.nuLast = {id: pick.x.t.id, sig, at: L && L.id === pick.x.t.id && L.sig === sig ? L.at : Date.now()};
  const submit = !(pick.x.R > 0) && pick.x.dl > 0;
  const cl = (pick.x.t.checklist || []).find(i => !i.done);
  const step = aiPick && aiPick.step ? {text: aiPick.step} : cl || (submit ? {text: "Check it over, then hand it in and mark it done"} : null);
  // Your chosen timer length, shortened only when this task's time today is less than that
  const cap = aiPick && aiPick.min ? Math.round(aiPick.min / 5) * 5 : pick.x.alloc > 0 ? Math.round(pick.x.alloc * 60 / 5) * 5 : 0;
  let mins = cap >= 5 && cap < focusLen ? cap : focusLen;
  if (submit) mins = Math.min(mins, 15);
  if (gapMin != null && gapMin >= 15) mins = Math.max(10, Math.min(mins, Math.floor((gapMin - 5) / 5) * 5));
  // ("comes after the rest" is the plan's reason for ranking it low: not one to give for doing it next)
  const why = (aiPick && aiPick.why ? [aiPick.why] : (first ? ["You chose it to start your day"] : []).concat(pick.why, pick.x.reasons)).filter((r, i, a) => a.indexOf(r) === i && !(r === "Due today" && a.some(y => /^Due at .* today$/.test(y))) && !/so it comes after the rest$/.test(r)).slice(0, aiPick ? 1 : 3);
  // Studying for an in-person exam: the study card, with this plan's time for it
  if (pick.x.t.xs) {
    const t = pick.x.t, ex = state.tasks[t.xs.id] || {title: t.title.replace(/^Study for /, "")};
    const w2 = aiPick && aiPick.why ? [aiPick.why] : (first ? ["You chose it to start your day"] : []).concat(pick.why, pick.x.reasons).filter((r, i, a) => a.indexOf(r) === i && !a.some(o => o !== r && o.startsWith(r))).slice(0, 3);
    return {x: pick.x, why: w2, step: null, mins, left: pool.length - 1, ai: !!aiPick, study: true, xs: true, hasPlan: false, label: "Study for " + ex.title};
  }
  // Exam study only steps in when no timeline is deciding, so the card and the timeline never disagree
  return (exm || planned || first ? null : nextUpStudy(F, pick, pool, focusLen)) || {x: pick.x, why, step, mins, left: pool.length - 1, ai: !!aiPick};
}
// An in-person exam or quiz can't be done now, but studying for it can
function nextUpStudy(F, top, pool, focusLen){
  const dayStart = new Date(); dayStart.setHours(0, 0, 0, 0);
  const studiedToday = t => (t.history || []).reduce((m, h) => { const mm = /^Focus session:? (\d+)m/.exec(h.text || ""); return mm && h.at >= dayStart.getTime() ? m + Number(mm[1]) : m; }, 0);
  const ex = Object.values(F.info || {}).filter(x => x.fixed && inFilter(x.t) && x.t.status !== "done" && x.dl >= 1 && x.dl <= 5 && !ui.skipNext.ids.includes("study:" + x.t.id)
    && !pool.some(y => y.t.prepFor === x.t.id) && studiedToday(x.t) < 50).sort((a, b) => a.dl - b.dl || dueDate(a.t) - dueDate(b.t))[0];
  if (!ex) return null;
  if (top) {
    const tx = top.x;
    if (tx.t.prepFor || tx.dl <= 0) return null;
    if (tx.dl <= ex.dl) return null;
  }
  const t = ex.t, hasPlan = planSessions(t.id).length > 0;
  const why = [`${t.type} ${ex.dl === 1 ? "tomorrow" : "in " + ex.dl + " days"}${t.time ? " at " + fmtTime(t.time) : ""}`, hasPlan ? "Extra review before it" : "No study plan yet"];
  ui.nextShown = "study:" + t.id;
  return {x: ex, why, step: null, mins: ex.dl <= 1 ? Math.min(focusLen, 30) : focusLen, left: pool.length, ai: false, study: true, hasPlan, label: "Study for " + t.title};
}
// Heads Up: things the AI noticed that are easy to miss, from the student's last Ask AI on Do This Next
const HEADS_HIDE = "studyboard:heads:hide";
const headKey = h => h.id ? "t:" + h.id : "x:" + String(h.text || "").toLowerCase().replace(/[^a-z]+/g, " ").trim().slice(0, 40);
function headsHtml(){
  if (!AUTO.heads || !AUTO.heads.asked || AUTO.heads.day !== todayISO() || !autoFeatOn("plan")) return "";
  let hid = {}; try { hid = JSON.parse(localStorage.getItem(HEADS_HIDE) || "{}") || {}; } catch(e) {}
  const list = (AUTO.heads.list || []).filter(h => !(Date.now() - (hid[headKey(h)] || 0) < 7 * 864e5) && (!h.id || (state.tasks[h.id] && state.tasks[h.id].status !== "done")));
  if (!list.length) return "";
  return `<div class="plan-heads" role="note"><span class="ph-label">Heads Up</span><ul>${list.map(h => `<li><span>${esc(h.text)}</span>${h.id ? `<button class="link-btn" data-act="edit-task" data-id="${esc(h.id)}">Open</button>` : ""}<button class="icon-btn sm ph-x" data-act="heads-hide" data-id="${esc(headKey(h))}" aria-label="Dismiss">${CLOSE}</button></li>`).join("")}</ul></div>`;
}
// Ask AI: the only way the AI picks Do This Next (nuAskAi, 01-ai-auto.js); until then it's the app's own ranking
const nuAiBtn = () => nuAiBusy ? ` <span class="nu-who" role="status"><span class="ai-spin" aria-hidden="true"></span><span class="nu-who-t">Asking<span class="nu-who-n">${aiWho() ? " " + esc(aiWho()) : " the AI"}</span>…</span></span>` : nuAiOffer() ? ` <button type="button" class="link-btn nu-who nu-ask" data-act="nu-ai" title="Ask the AI to pick what to do now. Uses one AI request.">${AI_ICON} Ask AI</button>` : "";
const nuBackBtn = () => ui.skipNext && ui.skipNext.day === todayISO() && ui.skipNext.ids.length ? `<button class="btn small" data-act="nu-back" title="Back to the suggestion before this one">Go Back</button>` : "";
// On phones the reasons and next step sit behind a Details toggle so the card stays short
const NU_CHEV = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
// The card's time chip uses the time strip's rule: one task's sessions split by a short break (15 minutes or less) read as one
// range, so the card and the strip show the same times ("11:40 AM–2:50 PM", the exact sessions in its tooltip)
function nuSlotRanges(sl){
  const out = [];
  (sl || []).slice().sort((a, b) => a.s - b.s).forEach(x => { const g = out[out.length - 1]; if (g && !g.pin && !x.pin && x.s - g.e <= 15) g.e = Math.max(g.e, x.e); else out.push({s: x.s, e: x.e, pin: !!x.pin}); });
  return out;
}
const nuOpenCls = () => ui.nuMore ? " nu-open" : "";
const NU_HOME = '<svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/></svg>';
// Under the title: the course, a take-home exam's tag and Details, side by side on one line (phones; on wider screens the course
// and Take-home sit on the title's own line, nu-ctag and nu-rx-in)
const nuMeta = (c, extra) => `<span class="nu-meta">${c ? `<span class="tag nu-tag-out">${esc(courseLabel(c))}</span>` : ""}${extra || ""}${nuMoreBtn()}</span>`;
const nuMoreBtn = () => `<button type="button" class="nu-more" data-act="nu-more" aria-expanded="${!!ui.nuMore}">Details${NU_CHEV}</button>`;
// While the timer is on this very task, its button says so (and opens the timer) instead of offering to start another session
function nuFocusBtn(t, mins, label, study){
  // (on a phone in a shorter form, "Focus 24:59", so it fits half the row)
  if (pomo.taskId === t.id && (pomo.running || pomo.left > 0)) { const st = pomo.running ? (pomo.mode === "focus" ? ["Focusing", "Focus"] : ["On a Break", "Break"]) : ["Paused", "Paused"];
    return `<button class="btn primary small nu-focusing" data-act="pomo-open">${TOMATO}<span class="nu-long">${st[0]} · </span><span class="nu-short">${st[1]} </span><span data-pomo-time>${fmtClock(pomoLeft())}</span></button>`; }
  // on a phone the button shares its row, so "Start a 25m Focus" reads "25m Focus" there (CSS shows one of the two)
  const lbl = /^Start a \d+m Focus$/.test(label) ? `<span class="nu-long">${label}</span><span class="nu-short">${mins}m Focus</span>` : label;
  return `<button class="btn primary small" data-act="pomo-task"${study ? ` data-study="1"` : ""} data-id="${esc(t.id)}" data-mins="${mins}">${TOMATO}${lbl}</button>`;
}
// the timer started, stopped or changed task: redraw Do This Next if it shows a focus button
// (only when the button would change: which task the timer is on, and whether it's on at all; not at boot)
let nuFocusSig = null;
hook("focus-state", () => { const sig = (pomo.running || pomo.left > 0) ? pomo.taskId + "|" + pomo.running + "|" + pomo.mode : "";
  const was = nuFocusSig; nuFocusSig = sig; if (was === null || was === sig) return;
  if ($(".next-up [data-act=pomo-task], .next-up .nu-focusing")) render(); });
function nextUpHtml(F, pre){
  const n = arguments.length > 1 ? pre : nextUp(F); if (!n) return "";
  const t0 = n.x.t, t = n.xs && t0.xs ? state.tasks[t0.xs.id] || t0 : t0, c = courseOf(t.courseId);
  // on the exam's own day there are no days before it left to spread prep over: Plan My Prep would only say so in a toast
  const examDay = n.study && t.due && t.due <= todayISO();
  if (n.study) return `<div class="next-up nu-nochk${nuOpenCls()}" style="--c:${esc(colorOf(t.courseId))}">
    <div class="nu-top"><span class="nu-label">Do This Next</span>${n.xs && n.x.alloc > 0 ? `<span class="nu-alloc" title="Suggested study time today">${fmtHM(n.x.alloc)}<span class="nu-td"> today</span></span>` : ""}</div>
    <div class="nu-row">
      <div class="nu-body">
        <button class="nu-title" data-act="edit-task" data-id="${esc(t.id)}"><span class="nu-tt">Study for ${esc(t.title)}</span>${c ? ` <span class="tag nu-ctag">${esc(courseLabel(c))}</span>` : ""}</button>${nuMeta(c)}
        <span class="nu-why">${n.why.map(r => r.length <= 28 ? `<span class="nu-chip${/tomorrow/.test(r) ? " soon" : ""}">${esc(r)}</span>` : `<span class="nu-note">${esc(r)}</span>`).join('<span class="nu-sep" aria-hidden="true"> · </span>')}</span>
        <span class="nu-step">${n.x.cramEve ? "The day before, and you're behind: test yourself on what's most likely to come up (practice questions or flashcards), not rereading. Then stop in time to sleep." : n.x.dl === 1 || n.x.lightEve ? "The day before: light review only. Skim your summary or a few flashcards, then stop early and sleep." : n.hasPlan || examDay ? "Test yourself on your weakest topics: flashcards or practice questions, not rereading." : "Test yourself (flashcards or practice questions), or let Plan My Prep spread short sessions over the days before it."}</span>
      </div>
      <div class="nu-acts">${nuFocusBtn(t, n.mins, `Study for ${n.mins}m`, true)}${t.courseId && deckListArr().some(x => x.courseId === t.courseId && x.cards.some(c => !c.draft && !c.suspended)) ? `<button class="btn small" data-act="fc-study-course" data-course="${esc(t.courseId)}">${FC_ICON}Test Yourself</button>` : ""}${n.hasPlan || examDay ? "" : `<button class="btn small" data-act="exam-plan" data-id="${esc(t.id)}">Plan My Prep</button>`}${nuBackBtn()}</div>
    </div>
  </div>`;
  return `<div class="next-up${nuOpenCls()}" style="--c:${esc(colorOf(t.courseId))}">
    <div class="nu-top"><span class="nu-label">Do This Next${n.ai ? ` <span class="nu-who">${AI_ICON} ${aiWho() ? esc(aiWho()) + "'s pick" : "AI pick"}</span>` : nuAiBtn()}</span>${n.x.alloc > 0 ? `<span class="nu-alloc" title="Suggested time today">${fmtHM(n.x.alloc)}<span class="nu-td"> today</span></span>` : ""}</div>
    <div class="nu-row">
      ${t.gt ? `<span class="check gt-dot" aria-hidden="true"></span>` : `<button class="check" data-act="toggle" data-id="${esc(t.id)}" aria-label="Mark complete: ${esc(t.title)}">${CHECK}</button>`}
      <div class="nu-body">
        <button class="nu-title" ${gtOpenAttrs(t)}><span class="nu-tt">${esc(t.title)}</span>${t.gt ? ` <span class="tag gt-chip" style="--c:${esc(t.gt.color)}" title="Group project: ${esc(t.gt.name)}">${GROUP_CARD_ICON()}<span>${esc(t.gt.name)}</span></span>` : ""}${c ? ` <span class="tag nu-ctag">${esc(courseLabel(c))}</span>` : ""}${MILESTONE(t.type) ? ` <span class="tag rx-tag nu-rx-in" title="${esc(remoteOf(t).why || "Can be taken from home")}">${NU_HOME}Take-Home</span>` : ""}</button>${nuMeta(c, MILESTONE(t.type) ? `<span class="tag rx-tag nu-rx-out" title="${esc(remoteOf(t).why || "Can be taken from home")}">${NU_HOME}Take-Home</span>` : "")}
        <span class="nu-why">${n.why.map(r => r.length <= 28 ? `<span class="nu-chip${/^Overdue/.test(r) ? " late" : /^Due (today|at)/.test(r) ? " soon" : ""}">${esc(r)}</span>` : `<span class="nu-note">${esc(r)}</span>`).join('<span class="nu-sep" aria-hidden="true"> · </span>')}${(sl => sl && sl.length ? `<span class="nu-chip nu-slot" title="${esc(availSlotText(sl))} in your free time"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>${nuSlotRanges(sl).map(g => esc(availRange(g.s, g.e))).join(" · ")}<span class="pt-sr"> in your free time</span></span>` : "")(F.slotsBy ? F.slotsBy[t.id] : null)}</span>
        ${n.step ? `<span class="nu-step">Next step: ${esc(n.step.text)}</span>` : ""}${(w => w ? `<span class="nu-ws">${w}</span>` : "")(window.SBWRITE ? SBWRITE.chip(t, {stage: true}) : "")}${window.SBSMART && SBSMART.chipHtml ? SBSMART.chipHtml(t) : ""}${window.SBLEDGER ? SBLEDGER.stuckHtml(t0) : ""}
      </div>
      ${lmsGoBtn(t)}
      <div class="nu-acts">${(rb => rb ? rb + nuFocusBtn(t, n.mins, `Start a ${n.mins}m Focus`).replace('class="btn primary small"', 'class="btn small"') : nuFocusBtn(t, n.mins, `Start a ${n.mins}m Focus`))((window.SBPRO && SBPRO.readBtn ? SBPRO.readBtn(t, "row") : "") || (window.SBPRESENT && SBPRESENT.rowBtn ? SBPRESENT.rowBtn(t) : ""))}${window.SBPREP ? SBPREP.matBtn(t) : ""}${window.SBMOMENT ? SBMOMENT.rowBtn(t) : ""}${t.type === "Study" && (t.studyDecks || []).length && !t.matKind ? `<button class="btn small" data-act="fc-study-plan" data-id="${esc(t.id)}">Study Cards</button>` : ""}${t.gt ? "" : `<button class="btn small" data-act="log-time" data-id="${esc(t.id)}" title="Type in time you worked on this">Log Time</button><button class="btn small" data-act="nu-enough" data-id="${esc(t.id)}" title="You have done enough on this today, so move on. It stays on your list.">Enough for Today</button>`}${nuBackBtn()}</div>
    </div>
  </div>`;
}

// The course's sticker in a ring on Do This Next and the plan rows
// When nothing in the plan can be started now, Do This Next still points somewhere
function nextUpSpare(F, inView){
  const ex = Object.values(F.info || {}).filter(x => x.fixed && inView(x) && x.t.status !== "done" && x.dl >= 1 && x.dl <= 14 && !planSessions(x.t.id).length).sort((a, b) => dueDate(a.t) - dueDate(b.t))[0];
  if (ex) {
    const t = ex.t, c = courseOf(t.courseId);
    return `<div class="next-up nu-nochk${nuOpenCls()}" style="--c:${esc(colorOf(t.courseId))}">
    <div class="nu-top"><span class="nu-label">Do This Next</span></div>
    <div class="nu-row">
      <div class="nu-body">
        <button class="nu-title" data-act="edit-task" data-id="${esc(t.id)}"><span class="nu-tt">Study for ${esc(t.title)}</span>${c ? ` <span class="tag nu-ctag">${esc(courseLabel(c))}</span>` : ""}</button>${nuMeta(c)}
        <span class="nu-why">${esc(`${t.type} ${ex.dl === 1 ? "tomorrow" : "in " + ex.dl + " days"}${t.time ? " at " + fmtTime(t.time) : ""}`)} · No study sessions planned yet</span>
        <span class="nu-step">Plan My Prep spreads short review sessions over the days before it, and they show up here.</span>
      </div>
      <div class="nu-acts"><button class="btn primary small" data-act="exam-plan" data-id="${esc(t.id)}">Plan My Prep</button></div>
    </div>
  </div>`;
  }
  const today = todayISO(), p = {urgent: 0, high: 1, med: 2, low: 3};
  const t = tasksArr().filter(t => t.status !== "done" && !t.due && !MILESTONE(t.type) && canDoNow(t) && !blockers(t).length && !(t.start && t.start > today) && inView({t}))
    .sort((a, b) => (b.status === "doing") - (a.status === "doing") || (p[a.priority] ?? 2) - (p[b.priority] ?? 2) || (a.created || 0) - (b.created || 0))[0];
  if (!t) return "";
  const c = courseOf(t.courseId), cl = (t.checklist || []).find(i => !i.done), mins = Number(pomoCfg().focus) || 25;
  return `<div class="next-up${nuOpenCls()}" style="--c:${esc(colorOf(t.courseId))}">
    <div class="nu-top"><span class="nu-label">Do This Next</span></div>
    <div class="nu-row">
      <button class="check" data-act="toggle" data-id="${esc(t.id)}" aria-label="Mark complete: ${esc(t.title)}">${CHECK}</button>
      <div class="nu-body">
        <button class="nu-title" data-act="edit-task" data-id="${esc(t.id)}"><span class="nu-tt">${esc(t.title)}</span>${c ? ` <span class="tag nu-ctag">${esc(courseLabel(c))}</span>` : ""}</button>${nuMeta(c)}
        <span class="nu-why">${t.status === "doing" ? "Already in progress · " : ""}Nothing has a due date yet, so this is a good place to start. Add a due date to plan it properly.</span>
        ${cl ? `<span class="nu-step">Next step: ${esc(cl.text)}</span>` : ""}
      </div>
      ${lmsGoBtn(t)}
      <div class="nu-acts">${nuFocusBtn(t, mins, `Start a ${mins}m Focus`)}</div>
    </div>
  </div>`;
}


