// The credit run's own rules (scripts/credit-run/lib.js): which courses and cards are kept, the split between schools, and what things cost
const assert = require("assert"), L = require("../scripts/credit-run/lib.js"), P = require("../scripts/credit-run/plan.js");
let n = 0; const ok = (c, m) => { n++; assert(c, m); };
const course = (code, url, key = "ubc.ca") => ({school_key: key, course_code: code, course_name: "A course", source_url: url, topics: ["a", "b", "c", "d", "e"]});

// Only courses whose page a search really returned, on the school's own site, once each
const url = "https://vancouver.calendar.ubc.ca/course/psyc-102", urls = L.searchedUrls({content: [{type: "web_search_tool_result", content: [{url: url + "/"}, {url: "https://quizlet.com/ubc"}]}]});
const taken = new Set([L.courseId(course("BIOL 112"))]);
const kept = L.keepCourses("ubc.ca", {courses: [course("PSYC_V 102", url), course("PSYC 102", url), course("BIOL 112", url), course("MATH 101", "https://vancouver.calendar.ubc.ca/made-up"), course("ECON 102", "https://quizlet.com/ubc"), course("Seminar", url)]}, urls, taken);
ok(kept.length === 1 && kept[0].course_code === "PSYC 102", "one real, new course is kept");
ok(!L.onDomain("https://notubc.ca/x", "ubc.ca") && L.onDomain("https://catalog.illinois.edu/x", "uiuc.edu"), "a school's own domains only");

// Cards
const cards = L.cleanCards([{front: "Q — one?", back: "A"}, {front: "Q, one?", back: "B"}, {front: "Tag?", back: "<div>x</div>"}, {front: "Math?", back: "\\frac{1}{2}"}, {front: "", back: "A"}]);
ok(cards.length === 1 && cards[0].front === "Q, one?", "repeats, HTML, LaTeX and empty cards are dropped");
const thirty = Array.from({length: 30}, (_, i) => ({front: "Q" + i, back: "A" + i})), c = course("PSYC 102", url);
ok(!L.checkedAll({cards_checked: 29, problems: []}, 30) && !L.checkedAll({cards_checked: 30, problems: [{card: 31}]}, 30) && L.checkedAll({cards_checked: 30, problems: []}, 30), "a check that skipped cards doesn't count");
const set = L.finishSet(c, {name: "PSYC 102 Review", icon: "psych", cards: thirty}, {problems: [{card: 1}, {card: 30}]});
ok(set.cards.length === 28 && set.cards[0].front === "Q1" && set.cards[27].front === "Q28", "exactly the cards listed as problems are removed");
ok(L.finishSet(c, {name: "x", icon: "psych", cards: thirty}, {problems: Array.from({length: 10}, (_, i) => ({card: i + 1}))}) === null, "a set with too few good cards isn't used");
ok(L.parseOut({stop_reason: "schema_enforcement_failed", content: [{type: "text", text: "{}"}]}) === null, "an answer that didn't finish isn't read");

// The split: 45% UBC, 20% the second school, the rest elsewhere; a school that runs out leaves its places to the others
const many = (key, k) => Array.from({length: k}, (_, i) => course("X " + (100 + i), url, key)), pool = [...many("ubc.ca", 200), ...many("uw.edu", 200), ...many("asu.edu", 100), ...many("nyu.edu", 100)];
const count = (l, key) => l.filter(x => x.school_key === key).length, first = L.pickCourses(pool, [], 100, "uw.edu");
ok(Math.abs(count(first, "ubc.ca") - 45) <= 1 && Math.abs(count(first, "uw.edu") - 20) <= 1, "split by share");
const more = L.pickCourses(pool, first, 100, "uw.edu"); ok(new Set(first.concat(more).map(L.courseId)).size === 200, "never the same course twice");
ok(L.pickCourses(many("asu.edu", 5), [], 50, "uw.edu").length === 5, "stops when the courses run out");
for (const second of ["uw.edu", "uwaterloo.ca"]) { const q = L.searches(300, second, []); ok(new Set(q.map(x => x.id)).size === q.length && q.every(x => P.SCHOOLS.some(s => s[0] === x.key)), "every search is its own, for a school in the plan"); }

// Money
const near = (a, b) => Math.abs(a - b) < 1e-9;
ok(near(L.costOf({input_tokens: 1e6, output_tokens: 1e6, server_tool_use: {web_search_requests: 10}}, L.MODEL, true), 12.1), "batches are half price, searches aren't");
ok(near(L.costOf({input_tokens: 0, output_tokens: 1e6}, L.MODEL, false), 20), "full price otherwise");
console.log(`credit-run.test: ${n} checks passed`);
