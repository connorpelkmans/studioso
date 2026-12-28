// Unit tests for Rehearse's pure code (between REHEARSE-START and REHEARSE-END in src/js/99-present.js): the time limit a task's
// notes give a talk, and the two days a rehearsal is booked on before it's due.
// Run: node tests/rehearse.test.js
const fs = require("fs"), path = require("path"), assert = require("assert");
const s = fs.readFileSync(path.join(__dirname, "..", "src", "js", "99-present.js"), "utf8");
const addDays = (iso, n) => { const d = new Date(iso + "T12:00:00"); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
const X = new Function("addDays", s.slice(s.indexOf("/*REHEARSE-START*/"), s.indexOf("/*REHEARSE-END*/")) + ";return {talkLimit, bookDays, plainParts, plainPdf, rushed, heardAt};")(addDays);
let n = 0; const ok = (c, m) => { n++; assert(c, m); }, eq = (a, b, m) => { n++; assert.deepStrictEqual(a, b, m); };

// a range: aim for the middle (to the nearest 15 seconds)
eq(X.talkLimit("Group presentation, 5 to 7 minutes, with slides"), {lo: 300, hi: 420, target: 360, txt: "5 to 7 minutes"}, "5 to 7 minutes: aim for 6:00");
eq(X.talkLimit("Talk: 8-10 min").target, 540, "8-10 min: aim for 9:00");
eq(X.talkLimit("between 4 and 5 minutes").target, 270, "between 4 and 5 minutes: aim for 4:30");
eq(X.talkLimit("Speech (five to seven minutes)").txt, "5 to 7 minutes", "number words count");
eq(X.talkLimit("pitch 90-120 seconds"), {lo: 90, hi: 120, target: 105, txt: "90 to 120 seconds"}, "seconds too");
eq(X.talkLimit("presentation 5–7 minutes").hi, 420, "an en dash is a range");
// a most: a little under it
const most = X.talkLimit("no more than 10 minutes, including questions");
ok(most && most.lo === 0 && most.hi === 600 && most.target === 540 && most.txt === "up to 10 minutes", "no more than 10 minutes: aim for 9:00, said as up to 10 minutes: " + JSON.stringify(most));
ok(X.talkLimit("max 8 min").target === 435 && X.talkLimit("under 3 minutes").hi === 180 && X.talkLimit("at most 12 mins").hi === 720, "max, under, at most");
// one length: that length
const one = X.talkLimit("a 10-minute presentation on your project");
ok(one && one.target === 600 && one.txt === "10 minutes" && one.one, "a 10-minute presentation: aim for 10:00");
eq(X.talkLimit("1 minute elevator pitch").txt, "1 minute", "one minute reads as a minute");
eq(X.talkLimit("2.5 minute talk").target, 150, "a decimal length");
// nothing usable
ok(X.talkLimit("Final presentation") === null && X.talkLimit("") === null && X.talkLimit(null) === null, "no time given: null");
ok(X.talkLimit("presentation in room 5 at 2pm") === null, "numbers that aren't a length don't count");
ok(X.talkLimit("5 seconds") === null && X.talkLimit("300 minutes") === null, "too short or too long to be a talk: null");
ok(X.talkLimit("7 to 5 minutes") === null || X.talkLimit("7 to 5 minutes").lo === 0, "a backwards range isn't read as a range");

// the booked days
eq(X.bookDays("2026-12-01", "2026-12-08"), ["2026-12-05", "2026-12-07"], "a week away: 3 days before and the day before");
eq(X.bookDays("2026-12-05", "2026-12-08"), ["2026-12-06", "2026-12-07"], "3 days away: tomorrow and the day before");
eq(X.bookDays("2026-12-06", "2026-12-08"), ["2026-12-06", "2026-12-07"], "2 days away: today and tomorrow");
eq(X.bookDays("2026-12-07", "2026-12-08"), ["2026-12-07"], "due tomorrow: today only");
eq(X.bookDays("2026-12-08", "2026-12-08"), [], "due today: nothing to book");
eq(X.bookDays("2026-12-09", "2026-12-08"), [], "past due: nothing");
eq(X.bookDays("2026-12-01", ""), [], "no due date: nothing");
ok(X.bookDays("2026-11-20", "2026-12-08").every(d => d < "2026-12-08" && d >= "2026-11-20"), "never on or after the due day, never before today");

// a talk with no slides: plain pages, made here
eq(X.plainParts(2), ["Opening", "Point 1", "Point 2", "Closing"], "a page for the opening, each point and the closing");
eq([X.plainParts(1).length, X.plainParts(99).length, X.plainParts("x").length], [3, 12, 5], "1 to 10 points, 3 when it isn't said");
{
  const b = X.plainPdf(["Opening", "Point (1)"]), t = String.fromCharCode(...b), at = Number(/startxref\n(\d+)/.exec(t)[1]);
  ok(b instanceof Uint8Array && t.startsWith("%PDF-1.4") && /\/Count 2 /.test(t) && t.includes("(Point \\(1\\)) Tj") && t.slice(at, at + 4) === "xref", "an ordinary PDF, one page each");
  const offs = [...t.slice(at).matchAll(/^(\d{10}) 00000 n /gm)].map(m => Number(m[1])); ok(offs.length === 7 && offs.every((o, i) => t.slice(o).startsWith(`${i + 1} 0 obj`)), "with every part where its table says");
}
// a rushed slide
ok(X.rushed(17000, 30000) && !X.rushed(18000, 30000) && !X.rushed(0, 30000) && !X.rushed(2000, 10000), "rushed: under 60% of its time, not a skipped slide or one planned for a few seconds");

// where a moment of a run is in its recording: a skipped video's length is on the run's clock but was never recorded
{
  const run = {vskip: [[0, 20000, 1500], [2, 5000, 30000]]};   // skipped at 0:01.5 (20 s) and at 0:30 (5 s)
  eq([0, 1500, 10000, 21500, 25000, 30000, 33000, 40000].map(t => X.heardAt(run, t)), [0, 1500, 1500, 1500, 5000, 10000, 10000, 15000], "after a skip, the recording is that much further back");
  eq([X.heardAt({vskip: [[0, 20000]]}, 25000), X.heardAt({vskip: null}, 9)], [25000, 9], "runs from before this was kept, and runs without a skip, as they were");
}

// a PowerPoint's notes go with the slides in the order they're shown (files are numbered in the order slides and notes were made)
(async () => {
  const {DOMParser} = require("@xmldom/xmldom"), ai = fs.readFileSync(path.join(__dirname, "..", "src", "js", "01-ai.js"), "utf8"), cut = (t, a, b) => { const i = t.indexOf(a), j = t.indexOf(b, i); assert(i >= 0 && j > i, a); return t.slice(i, j); };
  const R = 'xmlns:r="r" xmlns:p="p" xmlns:a="a"', rels = l => `<Relationships>${l.map(([id, t]) => `<Relationship Id="${id}" Type="x" Target="${t}"/>`).join("")}</Relationships>`, txt = t => `<a:p><a:r><a:t>${t}</a:t></a:r></a:p>`;
  const files = {"ppt/presentation.xml": `<p:presentation ${R}><p:sldIdLst><p:sldId id="256" r:id="rId2"/><p:sldId id="258" r:id="rId4"/><p:sldId id="257" r:id="rId3"/></p:sldIdLst></p:presentation>`,
    "ppt/_rels/presentation.xml.rels": rels([["rId2", "slides/slide1.xml"], ["rId3", "slides/slide2.xml"], ["rId4", "slides/slide3.xml"]]),
    "ppt/slides/slide1.xml": txt("Intro"), "ppt/slides/slide2.xml": txt("Results"), "ppt/slides/slide3.xml": txt("Method"),
    "ppt/slides/_rels/slide1.xml.rels": rels([["rId1", "../slideLayouts/slideLayout1.xml"]]), "ppt/slides/_rels/slide3.xml.rels": rels([["rId1", "../slideLayouts/slideLayout1.xml"], ["rId2", "../notesSlides/notesSlide1.xml"]]), "ppt/slides/_rels/slide2.xml.rels": rels([["rId2", "../notesSlides/notesSlide2.xml"]]),
    "ppt/notesSlides/notesSlide1.xml": txt("How we did it") + txt("2"), "ppt/notesSlides/notesSlide2.xml": txt("What we found")};
  const pptxNotes = new Function("DOMParser", "unzipText", "xmlDecode", cut(ai, "const paraText =", "async function pptxText") + cut(s, "const xmlDoc =", "// a PowerPoint's clicks, animations") + cut(s, "async function pptxNotes", "const GAPI") + ";return pptxNotes;")(DOMParser, async (b, want) => Object.fromEntries(Object.entries(files).filter(([k]) => want(k))), x => x);
  eq(await pptxNotes(new Uint8Array(1)), ["", "How we did it", "What we found"], "notes follow a moved slide, and a slide without notes has none");
  console.log(`rehearse.test.js: ${n} checks passed`);
})().catch(e => { console.error("FAIL:", e); process.exit(1); });
