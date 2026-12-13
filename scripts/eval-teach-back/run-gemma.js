// Runs every prompt through Gemma 4 E2B (llama-server on :8088) the way Studyboard's on-device path (devRun/devWeb) does:
// system + DEV_TAIL, JSON constrained to the schema, temperature 0.4 (or the run's own, 0.2 for grading), at most 1800 output tokens.
const fs = require("fs"), path = require("path");
const P = require("./results/" + (process.argv[3] || "prompts-v2.json"));
(async () => {
  for (const r of P.runs) {
    const out = path.join(__dirname, "results", process.argv[2] || "gemma2", r.id + ".json");
    if (fs.existsSync(out)) continue;
    const t0 = Date.now();
    const res = await fetch("http://127.0.0.1:8088/v1/chat/completions", {method: "POST", headers: {"content-type": "application/json"},
      body: JSON.stringify({messages: [{role: "system", content: (r.systemDev || r.system) + P.devTail}, {role: "user", content: r.user}], chat_template_kwargs: {enable_thinking: false}, temperature: r.temperature == null ? 0.4 : r.temperature, max_tokens: Math.min(r.maxTokens, 1800),
        response_format: {type: "json_schema", json_schema: {name: "answer", schema: r.schemaDev || r.schema}}})});
    const j = await res.json();
    const text = j.choices && j.choices[0] && j.choices[0].message ? j.choices[0].message.content : JSON.stringify(j);
    let data; try { data = JSON.parse(text); } catch (e) { data = {raw: text}; }
    fs.writeFileSync(out, JSON.stringify({...data, _secs: Math.round((Date.now() - t0) / 1000), _usage: j.usage}, null, 1));
    console.log(r.id, Math.round((Date.now() - t0) / 1000) + "s", data.questions ? data.questions.length + " qs" : JSON.stringify(data).slice(0, 80));
  }
})();
