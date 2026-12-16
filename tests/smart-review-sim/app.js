// Loads Smart Review's real scheduling code out of src/ (or SR_SRC: another copy of src/js, to compare with an older version) into a sandbox with a fake clock and state, so a simulated term runs the
// exact code the app ships: FSRS and cardRated/rememberOn (99-pro.js), and the exam pull-in, rating-day spread, Classic steps,
// study order and % known (01-flashcards.js). Only the DOM and saving are left out.
"use strict";
const fs = require("fs"), path = require("path");
const SRC = process.env.SR_SRC || path.join(__dirname, "..", "..", "src", "js");
const read = f => fs.readFileSync(path.join(SRC, f), "utf8");
const cut = (s, a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i + 1); if (i < 0 || j < 0) throw new Error("marker not found: " + a + " / " + b); return s.slice(i, j); };

function load(rand){
  const fc = read("01-flashcards.js"), pro = read("99-pro.js");
  const body = [
    cut(fc, "const BOX_DAYS", "const FC_ICON"),
    cut(fc, "const EXAM_WIN", "/*DR-END*/"), "/*DR-END*/",
    cut(fc, "const STUDY_MAX", "function studyCounts"),
    cut(fc, "const EXAM_SOON", "/* Study (flip cards"),
    cut(fc, "const nextDue", "// A Study or Quiz session starts"),
    cut(fc, "function shuffle", "\n") + "\n",
    cut(pro, "/*FSRS-START*/", "/* Deck stats */"),
    cut(pro, "function rememberOn", "  const pl = ")
  ].join("\n");
  const prelude = `
    const iso = d => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
    const parse = s => { const [y,m,d] = s.split("-").map(Number); return new Date(y, m-1, d); };
    const todayISO = () => CLOCK.today;
    const dayDiff = (a, b) => Math.round((parse(b) - parse(a)) / 864e5);
    const addDays = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return iso(d); };
    const isDate = s => typeof s === "string" && /^\\d{4}-\\d{2}-\\d{2}$/.test(s);
    const weightOf = t => Number(t.weight) || 0;
    const P = {locked: () => !!CLOCK.free};
    const window = {SBPRO: {}}; const SBPRO = window.SBPRO;
    const Date_now = () => parse(CLOCK.today).getTime();
  `;
  const tail = `
    window.SBPRO.cardPreview = cardPreview; window.SBPRO.cardRated = cardRated; if (typeof examSafe === "function" && !CLOCK.off.safe) window.SBPRO.examSafe = examSafe; if (typeof fsK === "function") window.SBPRO.fsK = fsK;
    return {FSRS, DR, cardRated, cardPreview, rateDues, cardDue, cardNew, cardDueOn, fcPulls, fcExams, nextDue, boxAfter, studyOrder, rememberOn, fcTopicExam, fsK: typeof fsK === "function" ? fsK : () => 1, topicCap: typeof topicCap === "function" ? topicCap : null, STUDY_MAX, STUDY_NEW, seedOf, target};
  `;
  // SR_OFF=safe,k,pin: turn single changes off, to measure what each one does alone (safe: skipping cards sure to be remembered on
  // exam day; k: the student's own forgetting speed; pin: put back the old pinning of a Prep Plan exam's cards to the day before it)
  const off = {}; String(process.env.SR_OFF || "").split(",").filter(Boolean).forEach(k => { off[k] = true; });
  const CLOCK = {today: "2027-01-11", free: false, off};
  const state = {decks: {}, tasks: {}, settings: {}, updated: 1};
  const M = Object.create(Math); M.random = rand;
  // Date.now() in seedOf means "now": the sim's day
  const code = prelude + body.replace(/Date\.now\(\)/g, "Date_now()") + tail;
  const api = new Function("CLOCK", "state", "Math", code)(CLOCK, state, M);
  // rateCard's date logic (01-flashcards.js rateCard), without the session and the save
  api.rate = (d, c, rating) => {
    const shown = (() => { try { return api.rateDues(d, c)[rating]; } catch (e) { return null; } })();
    const sm = api.cardRated(d, c, rating);
    c.box = api.boxAfter(c, rating);
    c.seen++; c.last = CLOCK.today; c.rate = rating;
    if (rating === "again") c.wrong++; else c.right++;
    c.due = api.nextDue(c.box, rating);
    if (sm) { c.box = sm.box; c.due = sm.due; }
    if (shown && shown.spread) c.due = shown.due;
    if (api.topicCap) c.due = api.topicCap(c.due, d.id);   // the code before this review pinned a linked exam's cards here
    else if (CLOCK.off.pin) { const ex = api.fcTopicExam(d.id); if (ex) { const [y, m, dd] = ex.due.split("-").map(Number), e = new Date(y, m - 1, dd - 1), last = e.getFullYear() + "-" + String(e.getMonth() + 1).padStart(2, "0") + "-" + String(e.getDate()).padStart(2, "0"); if (c.due && last > CLOCK.today && c.due > last) c.due = last; } }
    if (CLOCK.off.k) state.settings.fsK = 1;
    state.updated++;
  };
  api.CLOCK = CLOCK; api.state = state;
  return api;
}
module.exports = {load};
