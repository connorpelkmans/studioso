// node tests/ai-quality.test.js (extracts the AI-QUALITY block from index.html and tests it)
const fs = require("fs"), path = require("path"), assert = require("assert");
const src = require("../scripts/app-files").source();
const block = src.slice(src.indexOf("/* AI-QUALITY-START"), src.indexOf("/* AI-QUALITY-END */"));
const api = new Function(block + "; return {aiRepairJson, aiTidyText, aiGateCards, aiGateQuestions, aiGateSyllabus, aiCleanCites, aiCorpus, aiGroundNote, qaConfident, aiCopyIndex, aiCopied, aiCopiedCardsIndex, aiDropCopiedQs};")();
let n = 0; const t = (name, fn) => { fn(); n++; console.log("ok -", name); };

t("vague 'what do the notes say' fronts and the same question reworded are dropped; different questions on one subject stay", () => {
  const g = api.aiGateCards([
    {front: "What is the cell?", back: "The basic unit of life."},
    {front: "What is the nucleus?", back: "The organelle that directs the cell's functions."},
    {front: "What does the notes state about life?", back: "Life relies on a cellular framework."},
    {front: "What is the nucleus responsible for?", back: "It directs the cell's functional decisions."},
    {front: "What do mitochondria make?", back: "ATP, the cell's energy."},
    {front: "What are mitochondria?", back: "Organelles that make ATP through cellular respiration."},
    {front: "Where are mitochondria found?", back: "In the cytoplasm of eukaryotic cells."}]);
  assert.deepStrictEqual(g.cards.map(c => c.front), ["What is the cell?", "What is the nucleus?", "What do mitochondria make?", "What are mitochondria?", "Where are mitochondria found?"], JSON.stringify(g.cards.map(c => c.front)));
  assert.strictEqual(g.dropped.vague, 1); assert.strictEqual(g.dropped.dup, 1);
});
t("repairs cut-off JSON, keeping complete cards", () => {
  const r = api.aiRepairJson('{"deckTitle":"Cells","cards":[{"front":"A","back":"a"},{"front":"B","back":"b"},{"front":"C","ba');
  assert.deepStrictEqual(r.cards.map(c => c.front), ["A", "B"]);
});
t("repairs fenced and prefixed JSON; braces inside strings are safe", () => {
  const r = api.aiRepairJson('Here you go:\n```json\n{"cards":[{"front":"What is {x}?","back":"a \\"quote\\" ]"},{"front":"B"');
  assert.strictEqual(r.cards.length, 1); assert.strictEqual(r.cards[0].front, "What is {x}?");
});
t("returns null when nothing is complete", () => assert.strictEqual(api.aiRepairJson('{"cards":[{"front":"A'), null));
t("tidy strips markdown, html, latex and writes sub/superscripts", () => {
  assert.strictEqual(api.aiTidyText("**ATP** is made by <b>glycolysis</b>"), "ATP is made by glycolysis");
  assert.strictEqual(api.aiTidyText("6CO_2 + 6H_2O \\rightarrow C_6H_{12}O_6"), "6CO₂ + 6H₂O → C₆H₁₂O₆");
  assert.strictEqual(api.aiTidyText("$E = mc^2$ and $\\Delta G < 0$"), "E = mc² and ΔG < 0");
  assert.strictEqual(api.aiTidyText("costs $5 and $10"), "costs $5 and $10");
  // math plain text can say is written plainly; the rest stays as TeX between dollar signs, which the app draws
  assert.strictEqual(api.aiTidyText("Evaluate $\\int 2x\\cos(x^2)\\,dx$ using u-substitution."), "Evaluate ∫ 2x cos(x²) dx using u-substitution.");
  assert.strictEqual(api.aiTidyText("$-\\ln|\\cos x| + C$"), "-ln|cos x| + C");
  assert.strictEqual(api.aiTidyText("$\\int_1^{\\infty} \\frac{1}{x^p}\\,dx$ converges"), "$\\int_1^{\\infty} \\frac{1}{x^p}\\,dx$ converges");
  assert.strictEqual(api.aiTidyText("$\\ce{C6H12O6 + 6O2 -> 6CO2 + 6H2O}$"), "$\\ce{C6H12O6 + 6O2 -> 6CO2 + 6H2O}$");
  assert.strictEqual(api.aiTidyText("\\(a^2+b^2=c^2\\)"), "a²+b²=c²");
  assert.strictEqual(api.aiTidyText("Na^+ and Ca^{2+}"), "Na⁺ and Ca²⁺");
  assert.strictEqual(api.aiTidyText("## Heading\nline<br>two"), "Heading\nline\ntwo");
  assert.strictEqual(api.aiTidyText("\\frac{a}{b}"), "a/b");
  assert.strictEqual(api.aiTidyText("snake_case_name stays"), "snake_case_name stays");
});
t("card gate: dedupes, drops trivial/long/incomplete, caps count", () => {
  const long = "x".repeat(800);
  const g = api.aiGateCards([
    {front: "What is osmosis?", back: "Water moves across a membrane toward higher solute concentration."},
    {front: "Define osmosis", back: "Movement of water across a semipermeable membrane."},
    {front: "Osmosis?", back: "Water moves across a membrane toward higher solute concentration."},
    {front: "What is diffusion?", back: "Net movement of particles from high to low concentration."},
    {front: "Mitochondria", back: "Mitochondria"},
    {front: "Too long", back: long}, {front: "", back: "x"}, null,
    {front: "Where is ATP made?", back: "**Mitochondria**", source: "Slide 4"}], {max: 3});
  assert.deepStrictEqual(g.cards.map(c => c.front), ["What is osmosis?", "What is diffusion?", "Where is ATP made?"].map(String).slice(0, 3).map(x => x));
  assert.strictEqual(g.cards[2].back, "Mitochondria");
  assert.strictEqual(g.dropped.long, 1); assert.ok(g.dropped.dup >= 1); assert.ok(g.dropped.empty >= 2);
});
t("grounding check flags invented numbers and off-topic cards, passes real ones", () => {
  const corpus = api.aiCorpus(["Photosynthesis takes place in the chloroplast. The light reactions produce ATP and NADPH in the thylakoid membranes. The Calvin cycle fixes carbon dioxide. Optimal temperature is 25 degrees."]);
  assert.strictEqual(api.aiGroundNote("Where does the Calvin cycle fix carbon dioxide? In the stroma of the chloroplast", corpus), "");
  assert.match(api.aiGroundNote("Optimal temperature? 37 degrees", corpus), /37/);
  assert.strictEqual(api.aiGroundNote("Optimal temperature? 25 degrees", corpus), "");
  assert.match(api.aiGroundNote("Which hormone regulates glucose uptake? Insulin from pancreatic cells", corpus), /material/);
  assert.strictEqual(api.aiGroundNote("anything", null), "");
  const g = api.aiGateCards([{front: "Optimal temperature", back: "37 degrees"}], {corpus});
  assert.ok(g.cards[0].check);
});
t("question gate: repeated stems, repeated options, cap", () => {
  const q = (stem, options, extra) => Object.assign({type: "single", stem, options, correct: [0], answer: ""}, extra);
  const g = api.aiGateQuestions([q("Which organelle makes ATP?", ["Mitochondria", "Golgi", "Ribosome", "Nucleus"]), q("Which organelle makes ATP in cells?", ["Mitochondria", "Golgi", "Ribosome", "Nucleus"]),
    q("Where does the Calvin cycle fix CO₂?", ["Stroma", "Thylakoid"]), q("Where does the Calvin cycle fix carbon dioxide?", ["Stroma", "Thylakoid"]), q("Where is DNA stored?", ["Nucleus", "nucleus", "Golgi"]), q("What does the Golgi do?", ["Packages proteins", "Makes ATP"]), q("What do ribosomes make?", ["Protein", "Lipid"])], {max: 3});
  assert.strictEqual(g.questions.length, 3); assert.strictEqual(g.dropped.dup, 2); assert.strictEqual(g.dropped.bad, 1);
});
t("syllabus gate: repeats merged, outlier years blanked", () => {
  const it = (title, due, extra) => Object.assign({title, due, start: "", source: "ai"}, extra);
  const r = api.aiGateSyllabus([it("Homework 1", "2026-10-09"), it("Homework 1", "2026-10-09"), it("Midterm", "2026-11-12"), it("Final", "2025-12-10"), it("HW 2", "2026-10-16", {start: "2026-10-20"}), it("Project", "2026-12-01")], "2026-10-03");
  assert.strictEqual(r.dups, 1); assert.strictEqual(r.fixed, 1);
  assert.strictEqual(r.items.find(i => i.title === "Final").due, ""); assert.strictEqual(r.items.find(i => i.title === "Final").source, "ai-low");
  assert.strictEqual(r.items.find(i => i.title === "HW 2").start, "");
  assert.strictEqual(r.items.find(i => i.title === "Midterm").due, "2026-11-12");
});
t("citations to missing sources are removed", () => {
  assert.strictEqual(api.aiCleanCites("Cell walls are cellulose [2]. Also chitin [7].", 3), "Cell walls are cellulose [2]. Also chitin.");
});
t("quick add confidence", () => {
  const ok = (text, title, type) => api.qaConfident(text, {title, type: type || "Assignment"});
  assert.ok(ok("bio lab report fri 5pm 3h", "Lab report", "Lab"));
  assert.ok(ok("homework 3 due tomorrow", "Homework 3"));
  assert.ok(ok("chem quiz 2 monday", "Quiz 2", "Quiz"));
  assert.ok(!ok("read ch 4 next week", "Read ch 4 next week"));
  assert.ok(!ok("hw 3 due fri; lab 2 due mon", "Hw 3 due fri; lab 2 due mon"));
  assert.ok(!ok("essay due end of the month", "Essay end of the month"));
  assert.ok(!ok("x".repeat(200), "x"));
  assert.ok(!ok("", ""));
  assert.ok(!ok("exam 2027 dec 5", "Exam 2027", "Exam"), "a stray year is not sure");
  assert.ok(ok("homework 2.5 fri", "Homework 2.5"), "a section number is fine");
  assert.ok(!api.qaConfident("essay due 11:59 fri", {title: "Essay", type: "Assignment", flags: ["ampm"]}), "a parser flag is not sure");
});
t("the copy check is off: cards and questions in the material's own wording are kept", () => {
  const src = "The sinoatrial node is the natural pacemaker of the heart and sets the rhythm of every heartbeat in a healthy adult.";
  const copy = api.aiCopyIndex([src]);
  assert.strictEqual(copy, null, "no copy index");
  assert.ok(!api.aiCopied("The sinoatrial node is the natural pacemaker of the heart and sets the rhythm", copy));
  const g = api.aiGateCards([{front: "What is the SA node?", back: "The sinoatrial node is the natural pacemaker of the heart and sets the rhythm"}], {copy});
  assert.strictEqual(g.cards.length, 1); assert.strictEqual(g.dropped.copied, 0);
  const q = api.aiGateQuestions([{type: "single", stem: "The sinoatrial node is the natural pacemaker of the heart and sets what?", options: ["Rhythm", "Pressure"], correct: [0], rationale: "", answer: "", notes: []}], {copy});
  assert.strictEqual(q.questions.length, 1);
  assert.strictEqual(api.aiCopiedCardsIndex([{front: "a", back: "The sinoatrial node is the natural pacemaker of the heart", copied: true}]), null, "no copied-card index either");
});
/* aiCleanQuestions, aiQuizBySection and aiSaveCfg, cut out of the app with stand-ins for what they call */
const cut = (from, to) => { const i = src.indexOf(from), j = src.indexOf(to, i); assert.ok(i >= 0 && j > i, "found " + from); return src.slice(i, j); };
const clean = (() => { let k = 0; return new Function("uid", "aiTidyText", cut("function aiCleanQuestions(", "\nconst AI_RULES") + "; return aiCleanQuestions;")(() => "id" + (++k), api.aiTidyText); })();
t("a true/false question written as False, True keeps its right answer and its notes", () => {
  const q = (options, correct, more) => clean([Object.assign({type: "truefalse", stem: "The earth is flat", options, correct, rationale: "r"}, more)])[0];
  for (const [opts, correct] of [[["False", "True"], [0]], [["True", "False"], [1]], [["false", "true"], ["0"]], [["F", "T"], [0]]]) {
    const x = q(opts, correct); assert.deepStrictEqual([x.options, x.correct], [["True", "False"], [1]], JSON.stringify(opts));
  }
  assert.deepStrictEqual(q(["False", "True"], [1]).correct, [0], "true stays true");
  assert.deepStrictEqual(q(["False", "True"], [0], {optionNotes: ["It's round.", "No."]}).notes, ["No.", "It's round."]);
  assert.deepStrictEqual(q(["Fact", "Opinion"], [0]).correct, [0], "only False or F first is turned round");
  assert.deepStrictEqual(q([], [], {answer: "False"}).correct, [1], "no options, only the answer");
  assert.strictEqual(q(["False", "True"], []), undefined, "no right answer: left out, as before");
});
const later = (async () => {
  // a quiz made part by part
  const sata = {type: "multiple", stem: "Which findings suggest hypoxia? Select all that apply.", options: ["Cyanosis", "Restlessness", "Bradycardia at rest", "Warm dry skin"], correct: [0, 1], rationale: "Both are signs of low oxygen."};
  const one = {type: "single", stem: "What carries oxygen in the **blood**?", options: ["Haemoglobin", "Albumin", "Insulin", "Fibrin"], correct: [0], rationale: "It binds oxygen."};
  const bad = {type: "single", stem: "What is missing its answer?", options: ["One", "Two", "Three", "Four"], correct: [], rationale: ""};
  const by = new Function("aiOnDevice", "SBSECT", "aiRetry", "aiCall", "QUIZ_SCHEMA", "AI_QUIZ_SYSTEM", "AI_GROUND", "AI_PART", "aiFigParts", "aiFigAsk", "aiPool", "aiCorpus", "aiGateQuestions", "aiCleanQuestions", "DEV_STEPS", "aiErr",
    cut("async function aiQuizBySection(", "\n// A PDF read on this device") + "; return aiQuizBySection;")(() => false, {plan: () => [{count: 3, section: {text: "Hypoxia: cyanosis and restlessness. Haemoglobin carries oxygen."}}]}, f => f(), async () => ({data: {questions: [sata, one, bad], title: "Oxygen"}}),
    {}, "", "", () => "", () => [], () => "", async (list, k, fn) => Promise.all(list.map(fn)), api.aiCorpus, api.aiGateQuestions, clean, {}, (c, m) => new Error(m));
  const r = await by({secs: [], n: 3, kind: "quiz", ctx: ""});
  assert.deepStrictEqual(r.data.questions.map(q => q.stem), [sata.stem, one.stem], "the usable questions, as the AI wrote them");
  n++; console.log("ok - a quiz made part by part keeps its Select All That Apply questions");
})();
t("choosing another model in an AI sheet leaves the Automatic AI settings alone", () => {
  const run = (ai, patch) => { const state = {settings: {ai, other: 1}}; new Function("state", "aiCfg", "AI_PROVIDERS", "saveSettings", cut("function aiSaveCfg(", "\nfunction aiParseJson") + "; return aiSaveCfg;")(state, () => ({provider: "gemini", model: "auto"}), {anthropic: {models: [["studyboard"]]}}, () => {})(patch); assert.strictEqual(state.settings.other, 1); return state.settings.ai; };
  assert.deepStrictEqual(run({provider: "gemini", model: "auto", keys: {}, auto: false, autoModel: "default", autoPaidOk: "gemini|pro"}, {provider: "gemini", model: "flash"}), {provider: "gemini", model: "flash", keys: {}, auto: false, autoModel: "default", autoPaidOk: "gemini|pro"});
  assert.deepStrictEqual(run({provider: "gemini", keys: {}, ownKey: true, key: "old"}, {ownKey: false}), {provider: "gemini", model: "auto", keys: {}}, "ownKey can still be turned off");
  assert.strictEqual(run({keys: {}, ownKey: true}, {model: "x"}).ownKey, true);
});
later.then(() => console.log(n + " tests passed"), e => { console.error(e); process.exit(1); });
