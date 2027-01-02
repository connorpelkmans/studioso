// node tests/ai-pro-cap.test.js: a student's own AI limit (my_ai_cap) on the AI server. Without one, the server's usual limits
// apply, never $0.
const assert = require("assert"), path = require("path"), {pathToFileURL} = require("url");
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
(async () => {
  const P = await import(pathToFileURL(path.join(__dirname, "../cloudflare/ai-pro/src/pro.js")).href), SP = globalThis.SBPOLICY || require("../src/js/01-ai-policy.js");
  const env = {SUPABASE_URL: "https://db.test", SUPABASE_KEY: "k"}; const usual = SP.limits({}).capUsd; let t = 0;
  const cap = (body, status = 200) => P.studentCapOf("token" + ++t, env, async () => new Response(body, {status}));
  const meter = () => { const m = new Map(); return new SP.Meter({get: async k => m.get(k), put: async (k, v) => { if (typeof k === "object") Object.entries(k).forEach(([a, b]) => m.set(a, b)); else m.set(k, v); }, deleteAll: async () => m.clear()}); };
  for (const [what, body, status] of [["no limit of their own: null", "null"], ["an empty answer", ""], ["an empty string", '""'], ["a garbled answer", "{oops"], ["an error", '{"message":"x"}', 500]]) {
    const c = await cap(body, status), lim = P.withCap(SP.limits({}), c), M = meter();
    ok(c === null && lim.capUsd === usual && (await M.status(lim)).usedPct === 0 && (await M.reserve(10000, lim)).ok, what + ": the usual limits, 0% used, and a job runs");
  }
  const y = P.withCap(SP.limits({}), await cap("1")); ok(y.capUsd === 1 && (await meter().reserve(10000, y)).ok, "a lower limit of their own still holds");
  ok((await cap("0")) === 0 && !(await meter().reserve(10000, P.withCap(SP.limits({}), 0))).ok, "a limit really set to 0 still means none");
  ok(P.withCap(SP.limits({}), await cap("9")).capUsd === usual, "and one can only lower the usual limit");
  console.log(`\nai-pro-cap: ${n} checks passed`);
})().catch(e => { console.error(e); process.exit(1); });
