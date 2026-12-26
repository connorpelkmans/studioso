// The credit run's rules with no network in them: prompts, checks on what comes back, prices. Tested by tests/credit-run.test.js.
"use strict";
const {SHARE, AREAS, POPULAR, SCHOOLS} = require("./plan.js");
const {ICONS, COLORS} = require("../gen-seed-sets.js");

const MODEL = "claude-opus-5-6", HUNT_MODEL = "claude-fable-5-2";
// US dollars a million tokens, first-party API; batches are half. Searches are $10 a thousand either way.
const PRICES = {"claude-opus-5-6": {in: 4, out: 20, read: 0.2, w5: 5, w1h: 8}, "claude-opus-4-8": {in: 5, out: 25, read: 0.5, w5: 6.25, w1h: 10}};
function costOf(u, model, batch) {
  if (!u) return 0;
  const p = PRICES[model] || PRICES["claude-opus-4-8"], cc = u.cache_creation || {}, w1h = cc.ephemeral_1h_input_tokens || 0, w5 = (u.cache_creation_input_tokens || 0) - w1h;
  const tokens = ((u.input_tokens || 0) * p.in + (u.output_tokens || 0) * p.out + (u.cache_read_input_tokens || 0) * p.read + w5 * p.w5 + w1h * p.w1h) / 1e6;
  return tokens * (batch ? 0.5 : 1) + ((u.server_tool_use && u.server_tool_use.web_search_requests) || 0) * 0.01;
}

const slug = s => String(s).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const courseId = c => slug(c.school_key) + ":" + slug(c.course_code);
const school = key => SCHOOLS.find(s => s[0] === key);
const domainsOf = key => { const s = school(key); return s ? [s[0], ...s.slice(2)] : [key]; };
const onDomain = (url, key) => { try { const u = new URL(url); return /^https?:$/.test(u.protocol) && domainsOf(key).some(d => u.hostname === d || u.hostname.endsWith("." + d)); } catch (e) { return false; } };
const normUrl = u => { try { const x = new URL(u); return (x.hostname.replace(/^www\./, "") + x.pathname.replace(/\/+$/, "") + x.search).toLowerCase(); } catch (e) { return ""; } };

const S = {type: "string"}, obj = props => ({type: "object", properties: props, required: Object.keys(props), additionalProperties: false}), arr = items => ({type: "array", items});
const SCHEMAS = {
  courses: obj({courses: arr(obj({course_code: S, course_name: S, source_url: S, topics: arr(S)}))}),
  set: obj({name: S, icon: {type: "string", enum: ICONS}, cards: arr(obj({front: S, back: S}))}),
  check: obj({cards_checked: {type: "integer"}, problems: arr(obj({card: {type: "integer"}, kind: {type: "string", enum: ["wrong", "misleading", "ambiguous", "outdated", "duplicate", "off_topic"]}, why: S}))}),
  fix: obj({cards_checked: {type: "integer"}, problems: arr(obj({card: {type: "integer"}, kind: {type: "string", enum: ["wrong", "misleading", "ambiguous", "outdated", "duplicate"]}, why: S, new_front: S, new_back: S}))}),
};
const params = (prompt, schema, effort, max, extra) => ({model: MODEL, max_tokens: max, output_config: {effort, format: {type: "json_schema", schema: SCHEMAS[schema]}}, messages: [{role: "user", content: prompt}], ...extra});

/* ---- finding real courses ---- */
function discoverReq(key, focus, n, have) {
  const [, name] = school(key);
  return params(`Find ${n} undergraduate courses at ${name} that many students take, for a free library of revision flashcards.

What to look for: ${focus}

Use web search, which is limited to the university's own websites. Course numbers suggested above may be out of date or renumbered, so rely on what you find, not on memory. For each course give:
- course_code: as students write it, with a space, such as "PSYC 101". Leave out campus suffixes such as "_V".
- course_name: the official title.
- source_url: the exact address of a page from your search results that shows this course (a catalogue or calendar entry, a department page or a syllabus). Copy it unchanged.
- topics: 8 to 14 specific topics the course covers, following its description or outline. Where the page gives only a short description, fill in the standard topics of a course with that title and level, and nothing beyond its scope.

Choose courses with facts, terms, concepts or methods that can be learned from flashcards; leave out seminars, thesis, project, studio and pure writing courses. Prefer first and second year and the largest enrolments. Return fewer than ${n} rather than include a course you couldn't find on the university's pages.${have.length ? `\n\nThe library already has these courses from this university, so leave them out: ${have.join(", ")}.` : ""}`,
  "courses", "medium", 24000, {tools: [{type: "web_search_20260318", name: "web_search", max_uses: 8, allowed_domains: domainsOf(key), allowed_callers: ["direct"]}]});
}
// Every address the searches returned: a course is kept only if its page is one of them
function searchedUrls(message) {
  const out = new Set();
  for (const b of (message && message.content) || []) if (b.type === "web_search_tool_result" && Array.isArray(b.content)) for (const r of b.content) if (r && r.url) out.add(normUrl(r.url));
  return out;
}
const SHARING = /quizlet|coursehero|studocu|chegg|brainscape|cram\.com|scribd|slideshare|docsity|oneclass|knowt|studylib|pdfcoffee|testbank/i;
function keepCourses(key, out, urls, taken) {
  const kept = [];
  for (const c of (out && out.courses) || []) {
    const x = {school_key: key, course_code: String(c.course_code || "").replace(/_[VO]\b/g, "").replace(/\s+/g, " ").trim(), course_name: String(c.course_name || "").trim(), source_url: String(c.source_url || "").trim(), topics: (c.topics || []).map(String).filter(Boolean).slice(0, 16)};
    if (!/\d/.test(x.course_code) || x.course_code.length > 24 || !x.course_name || x.topics.length < 5) continue;
    if (!onDomain(x.source_url, key) || SHARING.test(x.source_url) || !urls.has(normUrl(x.source_url))) continue;
    const id = courseId(x); if (taken.has(id)) continue;
    taken.add(id); kept.push(x);
  }
  return kept;
}

/* ---- writing and checking ---- */
const STYLE = `Style: plain text only, no Markdown, HTML or LaTeX. Write math and chemistry with Unicode (x², √, ∫, →, ΔG, H₂O, Na⁺). Don't use em dashes.`;
function writeReq(c) {
  const [, name] = school(c.school_key);
  return params(`Write a set of 36 revision flashcards for ${c.course_code}, ${c.course_name}, at ${name}. Students will use it to study for real exams, so every card has to be correct.

Topics, from the course's published description: ${c.topics.join("; ")}

What makes a good card here:
- The front asks one clear question that has one answer, and makes sense on its own without the rest of the set.
- The back answers it in one to three sentences: the answer first, then the reason or a short example where it helps someone understand rather than just memorize.
- Spread the cards across the topics, weighted to what exams in such a course usually test. Mix definitions with why and how questions, comparisons, commonly confused pairs, and, in quantitative courses, short worked problems whose numbers you have checked.
- Pitch it at the level of this course, not an easier one.
- Use established, textbook knowledge. Where conventions or figures vary between sources, say which one the card uses, or choose another card. Don't state anything about this university, its instructors or its exams.
- Write everything in your own words.

name: "${c.course_code} Review: " followed by three or four main topics, under 110 characters. icon: the closest match to the subject.

${STYLE}`, "set", "medium", 24000);
}
const numbered = cards => cards.map((c, i) => `<card n="${i + 1}">\n<front>${c.front}</front>\n<back>${c.back}</back>\n</card>`).join("\n");
function checkReq(c, cards) {
  return params(`You are the last check before these flashcards for ${c.course_code}, ${c.course_name} (university level) are published to students. Someone else wrote them.

${numbered(cards)}

Work through every card. Answer each front yourself before comparing with its back, and redo every calculation. List a card as a problem if:
- wrong: the back is incorrect, or any part of it is, including numbers, units, names, dates and formulas
- misleading: technically defensible but likely to teach a student something false
- ambiguous: the front has more than one reasonable answer, or can't be understood on its own
- outdated: superseded by current knowledge or guidelines
- duplicate: tests the same thing as an earlier card (list the later one)
- off_topic: not part of a course like this

Cards you list are removed, so list any card whose correctness you doubt, but not ones you would only have worded differently. In why, say what is wrong in one sentence. cards_checked is how many cards you checked, which should be ${cards.length}.`, "check", "high", 32000);
}
function fixReq(c, cards) {
  return params(`These flashcards for ${c.course_code}, ${c.course_name} (university level) are already published to students. Find the ones that need correcting.

${numbered(cards)}

Work through every card. Answer each front yourself before comparing with its back, and redo every calculation. List a card only if it is wrong in any part, misleading, ambiguous (its front has more than one reasonable answer), outdated, or a duplicate of an earlier card. Leave alone cards you would only have worded differently: most cards should be fine.

For each one listed, give the corrected card in new_front and new_back, changing as little as possible. For a duplicate, write a different card on the same topic. In why, say what was wrong in one sentence. cards_checked is how many cards you checked, which should be ${cards.length}.

${STYLE}`, "fix", "high", 32000);
}

const HTML = /<\/?(b|i|p|br|div|span|script|style|a|img|strong|em|ul|ol|li|h[1-6]|table|iframe)\b[^>]*>/i, CLAIMS = /\bactual exam\b|\breal exam\b|leaked|answer key/i;
const tidy = s => String(s == null ? "" : s).replace(/\s*—\s*/g, ", ").replace(/\s+/g, " ").trim();
const cardOk = c => !!c.front && !!c.back && c.front.length <= 600 && c.back.length <= 1200 && !HTML.test(c.front + " " + c.back) && !CLAIMS.test(c.front + " " + c.back) && !/\\(frac|int|sum|sqrt|cdot|text)\b|\$\$/.test(c.front + c.back);
const cleanCards = cards => { const seen = new Set(); return (cards || []).map(c => ({front: tidy(c.front), back: tidy(c.back)})).filter(c => { const k = c.front.toLowerCase(); if (!cardOk(c) || seen.has(k)) return false; seen.add(k); return true; }).slice(0, 60); };
const checkedAll = (out, n) => !!out && out.cards_checked === n && out.problems.every(p => p.card >= 1 && p.card <= n);
const MIN_CARDS = 24;
function finishSet(c, written, check) {
  const bad = new Set(check.problems.map(p => p.card)), cards = written.cards.filter((x, i) => !bad.has(i + 1));
  if (cards.length < MIN_CARDS) return null;
  let h = 0; for (const ch of courseId(c)) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  let name = tidy(written.name); if (!name || CLAIMS.test(name)) name = `${c.course_code} Review: ${c.course_name}`;
  return {school_key: c.school_key, course_code: c.course_code, course_name: c.course_name, source_url: c.source_url, name: name.slice(0, 120), look: {color: COLORS[h % COLORS.length], icon: ICONS.includes(written.icon) ? written.icon : "note"}, cards};
}

/* ---- planning ---- */
const groupOf = (key, second) => key === "ubc.ca" ? "ubc" : key === second ? "second" : "other";
function searches(n, second, have) {
  const want = {}, out = [];
  for (const g of Object.keys(SHARE)) want[g] = Math.ceil(n * SHARE[g] * 1.15);
  for (const [g, key] of [["ubc", "ubc.ca"], ["second", second]]) {
    const areas = AREAS[key], each = Math.min(9, Math.max(3, Math.ceil(want[g] / areas.length)));
    areas.forEach((a, i) => out.push({id: `find-${slug(key)}-${i}`, key, focus: a, n: each}));
  }
  const others = SCHOOLS.filter(s => s[0] !== "ubc.ca" && s[0] !== second), each = Math.min(6, Math.max(2, Math.ceil(want.other / others.length)));
  others.forEach((s, i) => {
    const pick = []; for (let k = 0; k < 9; k++) pick.push(POPULAR[(i * 7 + k * 11) % POPULAR.length]);
    out.push({id: `find-${slug(s[0])}`, key: s[0], focus: `the most popular courses there, ideally from these subjects: ${pick.join("; ")}`, n: each});
  });
  return out.map(x => ({...x, have: have.filter(h => h.school_key === x.key).map(h => h.course_code)}));
}
// The next n courses to write, keeping each group at its share of everything written so far; a group that runs out leaves its places to the others
function pickCourses(pool, done, n, second) {
  const g = c => groupOf(c.school_key, second), left = {ubc: [], second: [], other: []}, count = {ubc: 0, second: 0, other: 0}, out = [], used = new Set(done.map(courseId));
  done.forEach(c => count[g(c)]++);
  const bySchool = {}; pool.filter(c => !used.has(courseId(c))).forEach(c => (bySchool[c.from || c.school_key] = bySchool[c.from || c.school_key] || []).push(c));
  // one from each search in turn, so stopping early still leaves a spread of subjects and schools
  for (let i = 0, any = true; any; i++) { any = false; for (const l of Object.values(bySchool)) if (l[i]) { any = true; left[g(l[i])].push(l[i]); } }
  while (out.length < n) {
    const open = Object.keys(left).filter(k => left[k].length); if (!open.length) break;
    const k = open.sort((a, b) => count[a] / SHARE[a] - count[b] / SHARE[b])[0];
    count[k]++; out.push(left[k].shift());
  }
  return out;
}

function parseOut(message) {
  if (!message || message.stop_reason !== "end_turn") return null;
  const t = message.content.filter(b => b.type === "text").pop();
  try { return JSON.parse(t.text); } catch (e) { return null; }
}

module.exports = {MODEL, HUNT_MODEL, costOf, courseId, normUrl, onDomain, SCHEMAS, discoverReq, searchedUrls, keepCourses, writeReq, checkReq, fixReq, cleanCards, cardOk, tidy, checkedAll, finishSet, searches, pickCourses, groupOf, parseOut, MIN_CARDS};
