// An example workflow for tests/workflow-sim (not used by any student). Copy it to start a new one.
// See tests/workflow-sim/core.js for everything on S.
module.exports = {
  id: "_example",
  // change what's in the app on day 0 (before the first load)
  seed(seed, S) { seed.settings.example = true; },
  // once, after the first load
  async init(S) {
    const made = await S.quickAdd("read chapter 3 pp. 40-70 for " + S.p.courses[0].nick + " friday", "_example");
    S.metric("_example", "quickAddMade", made.length, "set");
    if (!made.length) S.finding("_example", "bug", 2, "quick add made nothing", "read chapter 3 ...");
    else S.journal("_example", `Added "${made[0].title}" (${made[0].pages || "?"} pages, ${made[0].hours || "?"}h)`);
  },
  // every open
  async day(S) {
    const n = await S.app(A => Object.keys(A.state.tasks).length);
    S.metric("_example", "tasksSeen", n, "max");
    if (S.d === 1) {
      // an AI call through the fake Gemini: the answer is shaped like the request's responseSchema
      const r = await S.page.evaluate(async () => {
        try {
          const x = await window.__sbDevAI.call({system: "Make cards", parts: [{text: "Mitosis notes"}], schema: {type: "OBJECT", properties: {cards: {type: "ARRAY", items: {type: "OBJECT", properties: {front: {type: "STRING"}, back: {type: "STRING"}}}}}}, task: "cards"});
          return JSON.stringify(x.data);
        } catch (e) { return "ERR " + String(e.message || e); }
      });
      S.metric("_example", "aiProbe", String(r).slice(0, 80), "set");
    }
  },
  summary(S) { return {aiCalls: S.log.ai.calls}; },
};
