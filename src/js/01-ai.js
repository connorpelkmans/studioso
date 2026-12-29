/* ===== module: 01-ai.js: the app's core, AI: providers, keys, consent, study sets, quizzes, syllabus reading, settings ===== */
/* AI: the free AI on this device, or Studyboard AI Pro; a Gemini or Claude key of their own only for accounts Studyboard allows */
const AI_ICON = '<svg class="ai-ic" viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M11 2.5l1.6 4.4a3 3 0 0 0 1.8 1.8L18.8 10.3l-4.4 1.6a3 3 0 0 0-1.8 1.8L11 18.1l-1.6-4.4a3 3 0 0 0-1.8-1.8L3.2 10.3l4.4-1.6a3 3 0 0 0 1.8-1.8z"/><path d="M18.5 14.5l.8 2.1a1.5 1.5 0 0 0 .9.9l2.1.8-2.1.8a1.5 1.5 0 0 0-.9.9l-.8 2.1-.8-2.1a1.5 1.5 0 0 0-.9-.9l-2.1-.8 2.1-.8a1.5 1.5 0 0 0 .9-.9z"/></svg>';
// 1.11.1: with a study companion out, AI work is presented as the companion's
const aiWho = (fb) => { try { const n = window.SBCOMP && SBCOMP.aiName ? SBCOMP.aiName() : ""; return n || fb || ""; } catch(e) { return fb || ""; } };
// Free Gemini models, best first
const AI_MODELS = ["gemini-3.8-flash", "gemini-3.7-flash", "gemini-3.6-flash", "gemini-3.5-flash", "gemini-3.5-flash-lite", "gemini-3.1-flash-lite"];
// Paid Gemini models (billing needed)
const AI_PRO_MODELS = ["gemini-3.1-pro-preview"];
/* Task routing: every AI call names its job and the job decides which models are tried */
const AI_TIERS = {
  reason: ["gemini-3.8-flash", "gemini-3.7-flash", "gemini-3.6-flash", "gemini-3.5-flash", "gemini-3.5-flash-lite", "gemini-3.1-flash-lite"],
  mid: ["gemini-3.7-flash", "gemini-3.6-flash", "gemini-3.5-flash", "gemini-3.8-flash", "gemini-3.5-flash-lite", "gemini-3.1-flash-lite"],
  lite: ["gemini-3.5-flash-lite", "gemini-3.1-flash-lite", "gemini-3.5-flash", "gemini-3.6-flash", "gemini-3.7-flash", "gemini-3.8-flash"]
};
const AI_TASKS = {
  ask: ["reason", "high"], tutor: ["reason", "medium"], cards: ["reason", "medium"], quiz: ["reason", "medium"], cases: ["reason", "medium"],
  syllabus: ["reason", "medium"], examplan: ["reason", "medium"], plan: ["mid", "medium"], practice: ["reason", "medium"], rubric: ["reason", "medium"],
  transcribe: ["lite", "low"], ocr: ["lite", "low"],
  topics: ["mid", "medium"], explain: ["mid", "medium"], summary: ["mid", "medium"], chat: ["mid", "medium"], linknotes: ["mid", "low"], "cards-light": ["mid", "low"], "quiz-light": ["mid", "low"], "cases-light": ["mid", "low"], photo: ["mid", "medium"], capture: ["mid", "low"], tune: ["mid", "low"], estimate: ["mid", "low"], breakdown: ["mid", "high"],
  school: ["mid", "low"], quickadd: ["lite", "low"], grade: ["lite", "low"], news: ["lite", "low"], triage: ["lite", "low"], annintel: ["lite", "low"], coach: ["mid", "low"], weekly: ["mid", "low"], remote: ["lite", "low"], classify: ["lite", "low"], tag: ["lite", "low"], rewrite: ["lite", "low"], ping: ["lite", "low"],
  assist: ["mid", "medium"], mathread: ["mid", "low"], describe: ["lite", "low"]
};
const aiTask = (task, fast) => { const t = AI_TASKS[task]; return t ? {tier: t[0], think: t[1], task} : fast ? {tier: "lite", think: "low", task: ""} : {tier: "mid", think: "medium", task: ""}; };
const AI_PROVIDERS = {
  gemini: {label: "Google Gemini", short: "Gemini", keyLabel: "Gemini API Key", keyUrl: "https://aistudio.google.com/apikey", keyHint: "Free from Google AI Studio",
    models: [["auto", "Gemini Auto (free, recommended)", "free"], ["gemini-3.8-flash", "Gemini 3.8 Flash (free)", "free"], ["gemini-3.7-flash", "Gemini 3.7 Flash (free)", "free"], ["gemini-3.6-flash", "Gemini 3.6 Flash (free)", "free"], ["gemini-3.5-flash", "Gemini 3.5 Flash (free)", "free"], ["gemini-3.5-flash-lite", "Gemini 3.5 Flash-Lite (free, fastest)", "free"], ["gemini-3.1-pro-preview", "Gemini 3.1 Pro (paid, needs billing)", "paid"], ["auto-pro", "Gemini, Smartest First (Pro for hard jobs, paid, needs billing)", "paid"]]},
  anthropic: {label: "Anthropic Claude", short: "Claude", keyLabel: "Claude API Key", keyUrl: "https://console.anthropic.com/settings/keys", keyHint: "Paid, billed per use by Anthropic",
    // Claude runs only as Studyboard AI Pro does: Haiku 5.5, thinking matched to each job, with its limits (src/js/01-ai-policy.js)
    models: [["studyboard", "Claude Haiku 5.5, Studyboard AI Pro Mode (paid)", "paid"]]},
  openai: {label: "OpenAI ChatGPT", short: "ChatGPT", keyLabel: "OpenAI API Key", keyUrl: "https://platform.openai.com/api-keys", keyHint: "Paid, billed per use by OpenAI",
    models: [["gpt-6-sol", "GPT-6 Sol (paid)", "paid"], ["gpt-6-luna", "GPT-6 Luna (paid, cheapest)", "paid"], ["gpt-6-astra", "GPT-6 Astra (paid, most capable)", "paid"]]}
};
const AI_LIMIT_BYTES = 18 * 1024 * 1024;
/* Where AI keys are kept On this device only, never in the settings that sync to the account */
const AI_KEYS_LS = "studyboard:aiKeys", AI_SECRET = "ai-keys";
let aiLocalKeys = (() => { try { const k = JSON.parse(localStorage.getItem(AI_KEYS_LS) || "null"); return k && typeof k === "object" && !Array.isArray(k) ? k : {}; } catch(e) { return {}; } })();
let aiKeychain = false;
// The system keychain
const AI_SECRETS = (DESK && DESK.secrets) || window.StudyboardSecrets || null;
// Other device-only secrets (a Canvas access token)
const DEVSECRET = (() => {
  const DB = "studyboard-secrets", NAME = /^[a-z0-9-]{1,40}$/;
  let chain = null;
  const useChain = () => chain || (chain = (async () => { try { return !!(AI_SECRETS && await AI_SECRETS.available()); } catch (e) { return false; } })());
  const db = () => new Promise((res, rej) => { try { const r = indexedDB.open(DB, 1); r.onupgradeneeded = () => r.result.createObjectStore("s"); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); } catch (e) { rej(e); } });
  const tx = async (mode, fn) => { const d = await db(); try { return await new Promise((res, rej) => { const t = d.transaction("s", mode), st = t.objectStore("s"), out = fn(st); t.oncomplete = () => res(out && "result" in out ? out.result : undefined); t.onerror = t.onabort = () => rej(t.error); }); } finally { d.close(); } };
  async function key(){
    let k = await tx("readonly", st => st.get("_key"));
    if (!k) { k = await crypto.subtle.generateKey({name: "AES-GCM", length: 256}, false, ["encrypt", "decrypt"]); await tx("readwrite", st => st.put(k, "_key")); k = await tx("readonly", st => st.get("_key")); }
    return k;
  }
  const enc = new TextEncoder(), dec = new TextDecoder();
  return {
    async get(name){
      if (!NAME.test(name)) return null;
      if (await useChain()) { try { return (await AI_SECRETS.get(name)) || null; } catch (e) { return null; } }
      try { const box = await tx("readonly", st => st.get(name)); if (!box || !box.iv || !box.ct) return null; return dec.decode(await crypto.subtle.decrypt({name: "AES-GCM", iv: box.iv}, await key(), box.ct)); } catch (e) { return null; }
    },
    async set(name, value){
      if (!NAME.test(name)) return false;
      if (await useChain()) { try { if (await AI_SECRETS.set(name, String(value))) return true; } catch (e) {} }
      try { const iv = crypto.getRandomValues(new Uint8Array(12)), ct = new Uint8Array(await crypto.subtle.encrypt({name: "AES-GCM", iv}, await key(), enc.encode(String(value)))); await tx("readwrite", st => st.put({iv, ct, at: Date.now()}, name)); return true; } catch (e) { return false; }
    },
    async remove(name){
      if (!NAME.test(name)) return;
      try { if (AI_SECRETS) await AI_SECRETS.remove(name); } catch (e) {}
      try { await tx("readwrite", st => st.delete(name)); } catch (e) {}
    },
    async wipe(names){ for (const n of names || []) await this.remove(n); try { await new Promise(ok => { const r = indexedDB.deleteDatabase(DB); r.onsuccess = r.onerror = r.onblocked = () => ok(); }); } catch (e) {} }
  };
})();
function aiKeysPersist(){
  const has = Object.values(aiLocalKeys).some(Boolean);
  if (aiKeychain && AI_SECRETS) {
    Promise.resolve(AI_SECRETS[has ? "set" : "remove"](AI_SECRET, JSON.stringify(aiLocalKeys))).catch(() => {});
    try { localStorage.removeItem(AI_KEYS_LS); } catch(e) {}
  } else { try { if (has) localStorage.setItem(AI_KEYS_LS, JSON.stringify(aiLocalKeys)); else localStorage.removeItem(AI_KEYS_LS); } catch(e) {} }
}
function aiKeysSetLocal(keys){ aiLocalKeys = {}; Object.entries(keys || {}).forEach(([p, k]) => { if (k && AI_PROVIDERS[p]) aiLocalKeys[p] = String(k); }); aiKeysPersist(); }
// Sign-out, "Turn Off" and switching servers
const AI_PREFS_LS = "studyboard:aiPrefs";
function aiWipeLocal(keepKeys){
  if (keepKeys) {
    try {
      const ai = state.settings && state.settings.ai;
      if (ai && typeof ai === "object") { const p = Object.assign({}, ai); delete p.keys; delete p.key; localStorage.setItem(AI_PREFS_LS, JSON.stringify(p)); }
      localStorage.removeItem(AI_MEM);
    } catch(e) {}
    return;
  }
  try { localStorage.removeItem(AI_PREFS_LS); } catch(e) {}
  aiLocalKeys = {};
  try { localStorage.removeItem(AI_KEYS_LS); localStorage.removeItem(AI_CONSENT_LS); localStorage.removeItem(AI_MEM); } catch(e) {}
  try { if (AI_SECRETS) Promise.resolve(AI_SECRETS.remove(AI_SECRET)).catch(() => {}); } catch(e) {}
}
if (AI_SECRETS) (async () => {
  try {
    if (!(await AI_SECRETS.available())) return;
    aiKeychain = true;
    const raw = await AI_SECRETS.get(AI_SECRET);
    if (raw) aiLocalKeys = Object.assign({}, JSON.parse(raw), aiLocalKeys);
    if (localStorage.getItem(AI_KEYS_LS)) aiKeysPersist();
    scheduleRender();
  } catch(e) {}
})();

/*QR-START*/
/* QR codes */
const QR = (() => {
  const M = [null, [10, 1, 16, 0, 0], [16, 1, 28, 0, 0], [26, 1, 44, 0, 0], [18, 2, 32, 0, 0], [24, 2, 43, 0, 0], [16, 4, 27, 0, 0], [18, 4, 31, 0, 0],
    [22, 2, 38, 2, 39], [22, 3, 36, 2, 37], [26, 4, 43, 1, 44]];
  const ALIGN = [null, [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50]];
  const gmul = (x, y) => { let z = 0; for (let i = 7; i >= 0; i--) { z = (z << 1) ^ ((z >>> 7) * 0x11D); z ^= ((y >>> i) & 1) * x; } return z & 255; };
  function rsDivisor(deg){ const r = new Array(deg).fill(0); r[deg - 1] = 1; let root = 1;
    for (let i = 0; i < deg; i++) { for (let j = 0; j < deg; j++) { r[j] = gmul(r[j], root); if (j + 1 < deg) r[j] ^= r[j + 1]; } root = gmul(root, 2); } return r; }
  function rsRemainder(data, div){ const r = new Array(div.length).fill(0);
    for (const b of data) { const f = b ^ r.shift(); r.push(0); div.forEach((c, i) => { r[i] ^= gmul(c, f); }); } return r; }
  const dataCap = v => { const t = M[v]; return t[1] * t[2] + t[3] * t[4]; };
  function encode(text, forceMask){
    const bytes = [...new TextEncoder().encode(String(text))];
    let v = 1; while (v <= 10 && 4 + (v < 10 ? 8 : 16) + bytes.length * 8 > dataCap(v) * 8) v++;
    if (v > 10) return null;
    const bits = [], put = (val, n) => { for (let i = n - 1; i >= 0; i--) bits.push((val >>> i) & 1); };
    put(4, 4); put(bytes.length, v < 10 ? 8 : 16); bytes.forEach(b => put(b, 8));
    const capBits = dataCap(v) * 8;
    put(0, Math.min(4, capBits - bits.length)); put(0, (8 - bits.length % 8) % 8);
    for (let p = 0xEC; bits.length < capBits; p ^= 0xEC ^ 0x11) put(p, 8);
    const data = []; for (let i = 0; i < bits.length; i += 8) data.push(parseInt(bits.slice(i, i + 8).join(""), 2));
    const [ecLen, n1, d1, n2, d2] = M[v], div = rsDivisor(ecLen), blocks = [];
    let k = 0; for (let b = 0; b < n1 + n2; b++) { const len = b < n1 ? d1 : d2, d = data.slice(k, k + len); k += len; blocks.push({d, e: rsRemainder(d, div)}); }
    const all = [];
    for (let i = 0; i < Math.max(d1, d2); i++) blocks.forEach(b => { if (i < b.d.length) all.push(b.d[i]); });
    for (let i = 0; i < ecLen; i++) blocks.forEach(b => all.push(b.e[i]));
    const size = v * 4 + 17, mod = [], fn = [];
    for (let y = 0; y < size; y++) { mod.push(new Array(size).fill(false)); fn.push(new Array(size).fill(false)); }
    const setF = (x, y, d) => { mod[y][x] = d; fn[y][x] = true; };
    for (let i = 0; i < size; i++) { setF(6, i, i % 2 === 0); setF(i, 6, i % 2 === 0); }
    [[3, 3], [size - 4, 3], [3, size - 4]].forEach(([cx, cy]) => { for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) {
      const x = cx + dx, y = cy + dy, dist = Math.max(Math.abs(dx), Math.abs(dy)); if (x >= 0 && x < size && y >= 0 && y < size) setF(x, y, dist !== 2 && dist !== 4); } });
    const al = ALIGN[v], last = al.length - 1;
    al.forEach((ay, i) => al.forEach((ax, j) => { if ((i === 0 && j === 0) || (i === 0 && j === last) || (i === last && j === 0)) return;
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) setF(ax + dx, ay + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1); }));
    const format = mask => { const d = mask; let r = d; for (let i = 0; i < 10; i++) r = (r << 1) ^ ((r >>> 9) * 0x537); const f = ((d << 10) | r) ^ 0x5412, bit = i => ((f >>> i) & 1) === 1;
      for (let i = 0; i <= 5; i++) setF(8, i, bit(i));
      setF(8, 7, bit(6)); setF(8, 8, bit(7)); setF(7, 8, bit(8));
      for (let i = 9; i < 15; i++) setF(14 - i, 8, bit(i));
      for (let i = 0; i < 8; i++) setF(size - 1 - i, 8, bit(i));
      for (let i = 8; i < 15; i++) setF(8, size - 15 + i, bit(i));
      setF(8, size - 8, true); };
    format(0);
    if (v >= 7) { let r = v; for (let i = 0; i < 12; i++) r = (r << 1) ^ ((r >>> 11) * 0x1F25); const f = (v << 12) | r;
      for (let i = 0; i < 18; i++) { const d = ((f >>> i) & 1) === 1, a = size - 11 + i % 3, b = Math.floor(i / 3); setF(a, b, d); setF(b, a, d); } }
    let i = 0;
    for (let right = size - 1; right >= 1; right -= 2) { if (right === 6) right = 5;
      for (let vert = 0; vert < size; vert++) for (let j = 0; j < 2; j++) { const x = right - j, up = ((right + 1) & 2) === 0, y = up ? size - 1 - vert : vert;
        if (!fn[y][x] && i < all.length * 8) { mod[y][x] = ((all[i >>> 3] >>> (7 - (i & 7))) & 1) === 1; i++; } } }
    const MASKS = [(x, y) => (x + y) % 2 === 0, (x, y) => y % 2 === 0, x => x % 3 === 0, (x, y) => (x + y) % 3 === 0, (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0,
      (x, y) => x * y % 2 + x * y % 3 === 0, (x, y) => (x * y % 2 + x * y % 3) % 2 === 0, (x, y) => ((x + y) % 2 + x * y % 3) % 2 === 0];
    const apply = m => { for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (!fn[y][x] && MASKS[m](x, y)) mod[y][x] = !mod[y][x]; };
    const penalty = () => {
      let p = 0, dark = 0;
      const line = get => { let run = 1; for (let a = 1; a <= size; a++) { if (a < size && get(a) === get(a - 1)) run++; else { if (run >= 5) p += run - 2; run = 1; } }
        for (let a = 0; a + 10 < size; a++) { const s = []; for (let b = 0; b < 11; b++) s.push(get(a + b) ? 1 : 0); const t = s.join("");
          if (t === "10111010000" || t === "00001011101") p += 40; } };
      for (let y = 0; y < size; y++) line(x => mod[y][x]);
      for (let x = 0; x < size; x++) line(y => mod[y][x]);
      for (let y = 0; y + 1 < size; y++) for (let x = 0; x + 1 < size; x++) { const c = mod[y][x]; if (c === mod[y][x + 1] && c === mod[y + 1][x] && c === mod[y + 1][x + 1]) p += 3; }
      for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (mod[y][x]) dark++;
      return p + Math.floor(Math.abs(dark * 20 - size * size * 10) / (size * size)) * 10;
    };
    let mask = forceMask;
    if (!(mask >= 0 && mask <= 7)) { let best = Infinity; for (let m = 0; m < 8; m++) { apply(m); format(m); const pn = penalty(); if (pn < best) { best = pn; mask = m; } apply(m); } }
    apply(mask); format(mask);
    return {size, version: v, mask, dark: (x, y) => mod[y][x]};
  }
  function svg(text, label){
    const q = encode(text); if (!q) return "";
    const n = q.size + 8; let d = "";
    for (let y = 0; y < q.size; y++) for (let x = 0; x < q.size; x++) if (q.dark(x, y)) d += `M${x + 4} ${y + 4}h1v1h-1z`;
    return `<svg class="qr" viewBox="0 0 ${n} ${n}" role="img" aria-label="${String(label || "QR code").replace(/[<>&"]/g, "")}" shape-rendering="crispEdges"><rect width="${n}" height="${n}" fill="#fff"/><path d="${d}" fill="#000"/></svg>`;
  }
  return {encode, svg};
})();
/*QR-END*/
/*KEYHO-START*/
/* Moving AI keys to another device */
const KEYHO = (() => {
  const ABC = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
  const fmt = c => c.slice(0, 4) + "-" + c.slice(4, 8) + "-" + c.slice(8, 12);
  const newCode = rand => fmt([...rand(12)].map(b => ABC[b & 31]).join(""));
  function normCode(s){
    const c = String(s || "").toUpperCase().replace(/[\s-]/g, "").replace(/O/g, "0").replace(/[IL]/g, "1");
    return c.length === 12 && [...c].every(ch => ABC.includes(ch)) ? fmt(c) : "";
  }
  const GEMINI_RE = /AIza[0-9A-Za-z_-]{35}(?![0-9A-Za-z_-])/;
  const geminiKeyIn = text => { const m = String(text || "").match(GEMINI_RE); return m ? m[0] : ""; };
  function codeIn(text){
    const t = String(text || "").trim().slice(0, 600);
    const m = t.match(/[#&?]sbkey=([0-9A-Za-z-]{12,16})/); if (m) return normCode(m[1]);
    return /^[0-9A-Za-z]{4}[\s-]?[0-9A-Za-z]{4}[\s-]?[0-9A-Za-z]{4}$/.test(t) ? normCode(t) : "";
  }
  const KEY_RE = {gemini: /^[\w.-]{20,300}$/, anthropic: /^sk-ant-[\w-]{20,300}$/, openai: /^sk-[\w-]{20,300}$/};
  function cleanKeys(o){ const out = {}; if (o && typeof o === "object") Object.keys(KEY_RE).forEach(p => { const k = typeof o[p] === "string" ? o[p].trim() : ""; if (k && KEY_RE[p].test(k)) out[p] = k; }); return out; }
  const b64u = u8 => { let s = ""; u8.forEach(b => { s += String.fromCharCode(b); }); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); };
  const unb64u = s => Uint8Array.from(atob(String(s).replace(/-/g, "+").replace(/_/g, "/")), ch => ch.charCodeAt(0));
  const hex = u8 => [...u8].map(b => b.toString(16).padStart(2, "0")).join("");
  const ITER = 150000, SALT = "studyboard-key-handoff-v1";
  async function derive(code, subtle){
    const c = normCode(code); if (!c) throw new Error("bad code");
    const te = new TextEncoder(), base = await subtle.importKey("raw", te.encode(c), "PBKDF2", false, ["deriveBits"]);
    const bits = new Uint8Array(await subtle.deriveBits({name: "PBKDF2", hash: "SHA-256", salt: te.encode(SALT), iterations: ITER}, base, 512));
    return {id: hex(bits.slice(32)), key: await subtle.importKey("raw", bits.slice(0, 32), "AES-GCM", false, ["encrypt", "decrypt"])};
  }
  async function seal(key, payload, subtle, rand){
    const iv = rand(12), ct = new Uint8Array(await subtle.encrypt({name: "AES-GCM", iv}, key, new TextEncoder().encode(JSON.stringify(payload))));
    const out = new Uint8Array(12 + ct.length); out.set(iv); out.set(ct, 12); return b64u(out);
  }
  async function open(key, box, subtle){
    const u8 = unb64u(box); if (u8.length < 29) throw new Error("bad box");
    return JSON.parse(new TextDecoder().decode(await subtle.decrypt({name: "AES-GCM", iv: u8.slice(0, 12)}, key, u8.slice(12))));
  }
  return {newCode, normCode, geminiKeyIn, codeIn, cleanKeys, derive, seal, open, TTL_MIN: 10};
})();
/*KEYHO-END*/
// The key relay
const KEY_RELAY = "https://studyboard-key-relay.connor-pelkmans.workers.dev";
// Email to Studyboard (Pro)
const CAPTURE_EMAIL_DOMAIN = "";
// The signed-in student's access token, for Studyboard's own AI server
async function aiSessionToken(){ try { const {data} = await sb.auth.getSession(); return (data && data.session && data.session.access_token) || ""; } catch(e) { return ""; } }
/* Studyboard AI Pro, included with Pro: cloudflare/ai-pro, a Worker that holds Studyboard's Anthropic key (Claude Haiku 5.5).
   The server checks the plan and keeps each student's allowance; this only shows what it last said. Until the Worker is deployed
   (cloudflare/ai-pro/README.md) the address doesn't answer and the app carries on without it; "" switches it off in the app. */
const AI_PRO = "https://ai.studyboardapp.com";
const AI_PRO_LS = "studyboard:aiPro";
function aiProGet(){ try { const t = JSON.parse(localStorage.getItem(AI_PRO_LS) || "null"); return t && sbUser && t.uid === sbUser.id ? t : null; } catch(e) { return null; } }
function aiProSet(j){
  if (!sbUser || !j || typeof j !== "object") return;
  const prev = aiProGet() || {}, today = new Date().toISOString().slice(0, 10);
  const on = j.on === false ? false : j.on === true ? true : !!prev.on;
  // (off now: no tier, so the free weeks' words don't linger after they end; tasted: this account had the free weeks' taste)
  const next = {uid: sbUser.id, on, tier: on ? j.tier || prev.tier || "" : "", tasted: j.tier === "trial" || !!prev.tasted, usedPct: typeof j.usedPct === "number" ? j.usedPct : prev.usedPct || 0, soft: typeof j.soft === "boolean" ? j.soft : !!prev.soft,
    resets: j.resets !== undefined ? j.resets : prev.resets || null, transcribe: typeof j.transcribe === "boolean" ? j.transcribe : !!prev.transcribe, youtube: typeof j.youtube === "boolean" ? j.youtube : !!prev.youtube, at: Date.now(),
    // today's share, as a percentage (the server's day is UTC); kept only for the day it was read
    dayPct: typeof j.dayPct === "number" ? j.dayPct : prev.dayDay === today ? prev.dayPct : undefined, dayDay: typeof j.dayPct === "number" ? today : prev.dayDay === today ? today : "",
    youtubeLeft: typeof j.youtubeLeft === "number" ? j.youtubeLeft : prev.youtubeLeft, youtubeMonthly: typeof j.youtubeMonthly === "number" ? j.youtubeMonthly : prev.youtubeMonthly,
    // Out of today's allowance: the student's own key covers the rest of the day
    outDay: j.error === "today" ? today : prev.outDay === today ? today : "",
    // Starter AI (01-ai-starter.js): the server's percentages, only while the tier is starter
    st: on && (j.tier || prev.tier) === "starter" ? Object.assign({}, prev.st || {}, (j.tier || prev.tier) === "starter" && typeof j.totalUsed === "number" ? aiStarterPick(j) : {}) : undefined};
  // Starter AI: a limit moment the server named (this week's share, all of it, the 2 months over) shows until the next status
  if (next.st && j.starter) { if (j.starter === "week") next.st.weekLeft = 0; if (j.starter === "used_up") next.st.sharedLeft = 0; if (j.starter === "ended") next.st.ended = true; }
  // the free weeks' whole allowance (the account's, or this device's): used up until they end
  if (j.error === "used_up" || j.error === "device") next.usedPct = 100;
  try { localStorage.setItem(AI_PRO_LS, JSON.stringify(next)); } catch(e) {}
  if (next.st && prev.st) { try { aiStarterChanged(prev.st, next.st); } catch(e) {} }
}
// The Starter AI fields of a status answer: whole percentages and dates only
const AI_STARTER_KEYS = ["started", "windowStarts", "windowEnds", "ended", "bonus", "totalUsed", "totalLeft", "sharedUsed", "sharedLeft", "weekLeft", "weekResets", "examUsed", "examLeft", "paperUsed", "paperLeft", "freeWeeks", "everydayUsed", "everydayLeft"];
function aiStarterPick(j){ const o = {}; AI_STARTER_KEYS.forEach(k => { if (j[k] !== undefined) o[k] = j[k]; }); return o; }
// This install's device id (the same one Your Devices uses), sent to Studyboard AI as X-Studyboard-Device: on the free weeks the
// allowance is kept per device as well as per account, so a second account on the same device shares it. The server keeps only a hash.
function aiDeviceId(){
  let id = null; try { id = localStorage.getItem("studyboard:deviceId"); } catch(e) {}
  if (!id) { id = crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2); try { localStorage.setItem("studyboard:deviceId", id); } catch(e) {} }
  return id;
}
/* The kind of device, sent as X-Studyboard-Platform, so the owner's usage summary shows how much of the AI (the free weeks' above
   all) comes from iPhones that could use Apple's own models: "iphone-ai" is iOS 27 or later with Apple Intelligence on. Only a
   label for the totals: it changes nothing about limits or what runs. Before the Apple model check has answered (just after
   launch), the last answer this install got. */
const AI_PLAT_LS = "studyboard:aiPlatform";
function aiPlatform(){
  try {
    const C = window.Capacitor, nat = !!(C && C.isNativePlatform && C.isNativePlatform()), os = nat && C.getPlatform ? C.getPlatform() : "";
    const ua = navigator.userAgent || "", touch = (navigator.maxTouchPoints || 0) > 1, wide = Math.min(screen.width || 0, screen.height || 0) >= 600;
    if (os === "ios") {
      const dev = wide ? "ipad" : "iphone", D = typeof DEVAI !== "undefined" ? DEVAI : null;
      if (!D || D.kind !== "apple" || !D.status) { const last = localStorage.getItem(AI_PLAT_LS); return last && last.indexOf(dev) === 0 ? last : dev; }
      const p = D.status === "available" ? (D.os >= 27 ? dev + "-ai" : dev + "-ai26") : dev;
      try { localStorage.setItem(AI_PLAT_LS, p); } catch(e) {}
      return p;
    }
    if (os === "android") return "android";
    const desk = window.studiosoDesktop;
    if (desk && desk.platform) return desk.platform === "darwin" ? "mac-app" : desk.platform === "win32" ? "win-app" : "linux-app";
    if (/Android/i.test(ua)) return "web-android";
    if (/iPhone|iPod/.test(ua)) return "web-iphone";
    if (/iPad/.test(ua) || (/Macintosh/.test(ua) && touch)) return "web-ipad";
    if (/Macintosh|Mac OS X/.test(ua)) return "web-mac";
    if (/Windows/.test(ua)) return "web-windows";
    return "web-other";
  } catch(e) { return "web-other"; }
}
const aiProHeaders = tok => ({Authorization: "Bearer " + tok, "X-Studyboard-Device": aiDeviceId(), "X-Studyboard-Platform": aiPlatform()});
// On the free weeks' taste of Studyboard AI (the server says tier "trial")
const aiProTrial = () => { try { return (aiProGet() || {}).tier === "trial"; } catch(e) { return false; } };
// On a free tier of Studyboard AI (Starter AI, or the free weeks' taste): a small allowance, so features keep their jobs small there
const aiProFreeTier = () => { try { const t = aiProGet(); return !!(t && t.on && (t.tier === "starter" || t.tier === "trial")); } catch(e) { return false; } };
/* The free weeks with the taste of Studyboard AI Pro: nothing to download yet. The on-device AI is offered when the free weeks
   end (10-plan.js, trialEndPop), not on sign-up. True while the account is on its free weeks and the AI server hasn't said the taste
   is off (before its first answer too, so a new account isn't asked in its first seconds); with TRIAL_AI off the server answers
   on: false and the download is offered as before. */
function aiTasteAhead(){
  try {
    if (typeof PLAN === "undefined" || !PLAN || !PLAN.paywall() || !sbUser || sbUser.is_anonymous) return false;
    const e = PLAN.entitlement(); if (!e || e.source !== "welcome" || e.plan !== "free" || !e.trial_until || Date.parse(e.trial_until) <= Date.now()) return false;
    const t = aiProGet(); return !(t && !t.on && !t.tasted);
  } catch (x) { return false; }
}
// How much more AI Pro gives: Pro's monthly AI allowance compared with the starter budget's monthly average, rounded
const AI_PRO_X = 40;
// The free AI on this computer is ready now (downloaded; nothing more to fetch)
const aiDevReady = () => { try { return typeof DEVAI !== "undefined" && DEVAI.status === "available" && devAllowed(); } catch (e) { return false; } };
/* Proof of a real person for the free weeks' AI: Cloudflare Turnstile, invisible, on a small page of the Studyboard website
   (human.html), loaded hidden in the app. The page sends back a one-time token, only to Studyboard's own app and site, and only
   once a day does the AI server ask. Resolves to the token, or "" (no site key set, offline, or it didn't answer in 20 seconds). */
const AI_HUMAN_PAGE = "https://studyboardapp.com/human.html";
function aiHumanToken(signal){
  if (window.__SB_TEST && window.__SB_HUMAN_TOKEN != null) return Promise.resolve(String(window.__SB_HUMAN_TOKEN));
  let key = ""; try { key = typeof PLAN !== "undefined" && PLAN && PLAN.turnstileKey ? PLAN.turnstileKey() : ""; } catch (e) {}
  if (!key) return Promise.resolve("");
  return new Promise(done => {
    const f = document.createElement("iframe"); let over = false;
    const end = t => { if (over) return; over = true; window.removeEventListener("message", got); clearTimeout(timer); try { f.remove(); } catch (e) {} done(t || ""); };
    const got = e => { if (e.origin !== "https://studyboardapp.com" || e.source !== f.contentWindow) return; const d = e.data || {}; if (d.type === "sb-human") end(typeof d.token === "string" && d.token.length < 4096 ? d.token : ""); };
    const timer = setTimeout(() => end(""), 20000);
    if (signal) signal.addEventListener("abort", () => end(""), {once: true});
    window.addEventListener("message", got);
    f.src = AI_HUMAN_PAGE + "?k=" + encodeURIComponent(key); f.title = "Connection check"; f.setAttribute("aria-hidden", "true"); f.tabIndex = -1;
    f.style.cssText = "position:fixed;width:1px;height:1px;left:-10px;bottom:-10px;border:0;opacity:0;pointer-events:none";
    document.body.appendChild(f);
  });
}
const aiProUsedUp = () => { const t = aiProGet(); return !!t && (t.usedPct >= 100 || t.outDay === new Date().toISOString().slice(0, 10)); };
// The student's own key to fall back on when Studyboard AI Pro runs out: Gemini first, then any other key they added
const aiProBackup = keys => keys.gemini ? "gemini" : keys.anthropic ? "anthropic" : keys.openai ? "openai" : "";
// The student turned it off to use their own key instead (Settings, AI Features)
const aiProDeclined = () => { try { return !!((state.settings && state.settings.ai) || {}).ownKey; } catch(e) { return false; } };
let aiProChecking = null, aiProTried = 0, aiTasteEndAsked = 0;
function aiProAvail(){
  if (!AI_PRO || !sbUser || sbUser.is_anonymous || inPreview()) return false;
  let t = aiProGet();
  // the free weeks' taste ends with the free weeks (the app knows the moment; the server says so on its next check). If the server
  // still says "trial" (its plan and this device's disagree, e.g. the plan hasn't loaded), its answer stands for 10 minutes: asking
  // again on every render called it many times a second and redrew the page without end
  if (t && t.on && t.tier === "trial" && !aiTasteAhead() && Date.now() - aiTasteEndAsked > 10 * 60000) { aiTasteEndAsked = Date.now(); aiProSet({on: false}); t = aiProGet(); if (!aiProChecking) aiProRefresh().then(() => { try { scheduleRender(); } catch(e) {} }); }
  // Checked again in the background every half hour, so a new or ended plan shows up; when it doesn't answer, tried again after 10 minutes
  if ((!t || Date.now() - (t.at || 0) > 30 * 60000) && !aiProChecking && Date.now() - aiProTried > 10 * 60000) aiProRefresh().then(() => { try { scheduleRender(); } catch(e) {} });
  // (Starter AI is only for the Pro tools' AI steps: aiCfg(tool))
  return !!(t && t.on && t.tier !== "starter");
}
// A Pro student: everything Studyboard AI Pro runs (the built-in AI, or their own Claude key in its mode) is shown only as "Studyboard AI Pro" (a paid plan only counts with the paywall on: with it off, PLAN.isPro() is true for everyone)
function aiProUser(){ try { return aiProAvail() || (typeof PLAN !== "undefined" && !!PLAN && PLAN.paywall() && PLAN.isPro() && !(PLAN.plusNow && PLAN.plusNow())); } catch(e) { return false; } }
// What to call a Claude key's AI on screen: "Studyboard AI Pro" for Pro students, "Claude" otherwise
const aiClaudeName = () => aiProUser() ? "Studyboard AI Pro" : "Claude";
async function aiProRefresh(){
  if (!AI_PRO || !sbUser || sbUser.is_anonymous || navigator.onLine === false) return null;
  if (aiProChecking) return aiProChecking;
  aiProTried = Date.now();
  aiProChecking = (async () => {
    const tok = await aiSessionToken(); if (!tok) return null;
    try { const res = await fetchT(`${AI_PRO}/v1/status`, {headers: aiProHeaders(tok), cache: "no-store"}, 15000); if (!res.ok && res.status !== 200) return null; const j = await res.json(); aiProSet(j); return j; } catch(e) { return null; }
  })();
  try { return await aiProChecking; } finally { aiProChecking = null; }
}
// Delete My Account
async function aiProForget(){
  if (!AI_PRO || !sbUser) return;
  const tok = await aiSessionToken(); if (!tok) return;
  try { await fetchT(`${AI_PRO}/v1/me`, {method: "DELETE", headers: {Authorization: "Bearer " + tok}, cache: "no-store"}, 8000); } catch(e) {}
  try { localStorage.removeItem(AI_PRO_LS); } catch(e) {}
}
/* Your own paid API key (Claude, ChatGPT): only for accounts Studyboard has allowed (supabase-own-keys.sql). Everyone else uses a free
   Gemini key or Studyboard AI Pro with Pro. Read when signed in and remembered on this device, so it holds offline; signed out or not
   allowed means no paid key of their own. A paid key saved before stays on the device but is never used. */
const AI_PAID_OWN = ["anthropic", "openai"];
/* Keys of their own are off for everyone: only accounts Studyboard allows (studyboard_grant_own_keys in supabase-own-keys.sql) may add a
   free Gemini key or a Claude key. ChatGPT keys are never used, for anyone. */
const AI_NEVER_OWN = ["openai"];
const AI_OWNKEYS = (() => {
  const KEY = "studyboard:ownKeyAccess";
  let uid = null, checkedAt = 0, fake = null;
  const client = () => fake ? fake.sb : sb, user = () => fake ? fake.user : sbUser;
  const saved = () => { try { return JSON.parse(localStorage.getItem(KEY) || "null"); } catch (e) { return null; } };
  const save = v => { try { if (v) localStorage.setItem(KEY, JSON.stringify(v)); else localStorage.removeItem(KEY); } catch (e) {} };
  function ok(){
    if (window.__SB_TEST && window.__SB_OWN_KEYS) return true;
    const u = user(); if (!u || u.is_anonymous) return false;
    const s = saved(); return !!(s && s.on && s.uid === u.id);
  }
  async function check(){
    const c = client(), u = user();
    if (!c || !u || u.is_anonymous) return;
    const id = u.id, was = ok(); checkedAt = Date.now();
    try {
      const {data, error} = await c.from("studyboard_own_key_access").select("allowed").eq("user_id", id).maybeSingle();
      // offline or not set up yet: the last answer on this device stands
      if (error || !user() || user().id !== id) return;
      save(data && data.allowed === true ? {uid: id, on: true} : null);
      if (ok() !== was) { try { scheduleRender(); } catch (e) {} }
    } catch (e) {}
  }
  hook("render", () => {
    const id = user() ? user().id : null;
    if (id === uid) return;
    uid = id;
    if (id) { const s = saved(); if (s && s.uid !== id) save(null); check(); }
  });
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && uid && Date.now() - checkedAt > 10 * 60e3) check(); });
  const api = {ok, check};
  if (window.__SB_TEST) api.fake = (c, u) => { fake = {sb: c, user: u}; uid = null; try { scheduleRender(); } catch (e) {} };
  return api;
})();
const aiOwnPaidOk = () => AI_OWNKEYS.ok();
// Every key saved on this device, the unused paid ones included (for keeping them, Turn Off and moving them to another device)
function aiHeldKeys(){
  const raw = (state.settings && state.settings.ai) || {};
  const k = Object.assign({gemini: "", anthropic: "", openai: ""}, raw.keys || {}, aiLocalKeys);
  if (raw.key && !k.gemini) k.gemini = raw.key;
  // a Gemini key only for students who were already using Studyboard (aiGemAllowed): for anyone new it's ignored, wherever it came from
  if (k.gemini && !aiGemAllowed()) k.gemini = "";
  return k;
}
/* A free Gemini key: only for accounts Studyboard allows (the same grant as a Claude key, studyboard_grant_own_keys), and only for
   adults (aiAdult). Everyone else, students who added one before included, uses the AI that runs on their computer, the free trial,
   or Studyboard AI Pro; a Gemini key that reaches them (saved before, another device, the key sync) is ignored. Signed out: none. */
function aiGemAllowed(){
  try {
    if (typeof sbUser !== "undefined" && sbUser && !sbUser.is_anonymous) return aiOwnPaidOk();
    // (tests only: a signed-out test page's "adult" stands for an allowed account, as in the tests written before this rule)
    return !!(window.__SB_TEST && window.__SB_ADULT);
  } catch (e) { return false; }
}
// Paid keys saved on this device that this account may not use
function aiBlockedKeys(){ const k = aiHeldKeys(), out = {}; AI_PAID_OWN.forEach(p => { if (k[p] && (!aiOwnPaidOk() || AI_NEVER_OWN.includes(p))) out[p] = k[p]; }); return out; }
// The one line that says why a saved key of their own (Gemini, Claude, ChatGPT) isn't used any more
function aiOwnGoneLine(){
  const b = Object.keys(aiBlockedKeys());
  // a Gemini key saved before keys needed Studyboard's go-ahead (aiHeldKeys leaves it out): say so too
  try { const raw = (state.settings && state.settings.ai) || {}; if (!aiGemAllowed() && (aiLocalKeys.gemini || (raw.keys && raw.keys.gemini) || raw.key)) b.unshift("gemini"); } catch (e) {}
  if (!b.length) return "";
  const names = b.map(p => AI_PROVIDERS[p].short).join(" and "), paywall = (() => { try { return typeof PLAN !== "undefined" && !!PLAN && PLAN.paywall(); } catch (e) { return false; } })();
  return `<p class="ai-disclaimer mini" id="aiOwnGone" style="margin:0">Studyboard no longer uses your own ${esc(names)} key${b.length > 1 ? "s" : ""} (still saved on this device, and nothing more is charged to ${b.length > 1 ? "them" : "it"}). AI now works with the free AI that runs on your computer, or with Studyboard AI Pro in ${paywall ? `<button type="button" class="link-btn" data-act="plan-open" data-reason="Get Studyboard AI Pro with Pro">Pro</button>` : "Pro"}.</p>`;
}
// Test handle (only when a test page sets window.__SB_TEST)
if (window.__SB_TEST) window.__sbAi = {cfg: () => aiCfg(), ownKeys: AI_OWNKEYS, proRefresh: () => aiProRefresh(), proGet: () => aiProGet(), useOwnMode: () => aiSaveCfg({provider: "anthropic", model: "studyboard"})};
// Studyboard AI Pro's rules (src/js/01-ai-policy.js): the built-in AI, or a student's own Claude key in Studyboard AI Pro Mode
const aiSbMode = c => !!c && (c.provider === "studyboard" || (c.provider === "anthropic" && c.model === "studyboard"));
/* A student's own Claude key in Studyboard AI Pro Mode: the same rules as the built-in AI (SBPOLICY.runJob: model, thinking per job,
   output caps, the same 7-day and monthly, daily, per-minute and at-once limits), run on this device and paid by their key. The allowance
   is kept on this device, one change at a time across tabs. */
const AI_OWN_LS = "studyboard:ownAI";
const ownStore = {
  all(){ try { const o = JSON.parse(localStorage.getItem(AI_OWN_LS) || "{}"); return o && typeof o === "object" ? o : {}; } catch(e) { return {}; } },
  async get(k){ return this.all()[k]; },
  async put(k, v){ const o = this.all(); if (k && typeof k === "object") Object.assign(o, k); else o[k] = v; try { localStorage.setItem(AI_OWN_LS, JSON.stringify(o)); } catch(e) {} },
  async deleteAll(){ try { localStorage.removeItem(AI_OWN_LS); } catch(e) {} }
};
const ownLock = typeof navigator !== "undefined" && navigator.locks && navigator.locks.request ? fn => navigator.locks.request("studyboard-own-ai", () => fn()) : null;
let OWN_METER = null;
// Jobs in flight belong to this page; each open page checks in every 20 seconds, so jobs left behind by a page that was
// closed or reloaded stop counting as in flight straight away (they used to block new ones for 15 minutes)
const OWN_SID = Math.random().toString(36).slice(2, 12), OWN_LIVE = "studyboard:aiOwnLive";
const ownBeats = () => { try { const o = JSON.parse(localStorage.getItem(OWN_LIVE) || "{}"); return o && typeof o === "object" ? o : {}; } catch(e) { return {}; } };
function ownBeat(){ try { const o = ownBeats(), now = Date.now(); o[OWN_SID] = now; Object.keys(o).forEach(k => { if (now - o[k] > 120000) delete o[k]; }); localStorage.setItem(OWN_LIVE, JSON.stringify(o)); } catch(e) {} }
const ownAlive = sid => sid === OWN_SID || (!!sid && Date.now() - (ownBeats()[sid] || 0) < 60000);
const ownMeter = () => { if (!OWN_METER) { ownBeat(); setInterval(ownBeat, 20000); OWN_METER = new SBPOLICY.Meter(ownStore, () => Date.now(), ownLock, {sid: OWN_SID, alive: ownAlive}); } return OWN_METER; };
const ownLimits = () => SBPOLICY.limits({});
// Claude straight from this device with the student's key, in the shape SBPOLICY.runJob expects (errors carry their status)
function ownClaude(key, signal, ms){
  const call = async (path, body, beta) => {
    const hdr = {"content-type": "application/json", "x-api-key": key, "anthropic-version": "2023-06-01", "anthropic-dangerous-direct-browser-access": "true"};
    if (beta) hdr["anthropic-beta"] = beta;
    let res;
    try { res = await fetchT("https://api.anthropic.com" + path, {method: "POST", headers: hdr, body: JSON.stringify(body)}, ms, signal); }
    catch (e) { throw Object.assign(new Error(signal && signal.aborted ? "cancelled" : "offline"), {net: true, aborted: !!(signal && signal.aborted)}); }
    const j = await res.json().catch(() => ({}));
    if (!res.ok) throw Object.assign(new Error((j && j.error && j.error.message) || "error " + res.status), {status: res.status});
    return j;
  };
  return {
    create: req => call("/v1/messages", req, (req.tools || []).some(t => t.name === "web_fetch") ? "web-fetch-2025-09-10" : ""),
    count: async req => { const rest = Object.assign({}, req); delete rest.max_tokens; return (await call("/v1/messages/count_tokens", rest)).input_tokens; }
  };
}
// this device's own-key allowance, read the same way as Studyboard AI Pro's (the last 7 days, and this month's cap)
const ownView = () => { try { const now = Date.now(), d = SBPOLICY.dayOf(now), from = SBPOLICY.dayOf(now - 6 * 864e5), mon = SBPOLICY.monthOf(now), raw = (ownStore.all() || {}).days || {}, days = {};
  Object.keys(raw).forEach(k => { const n = Number(raw[k]); if ((k >= from || k.slice(0, 7) === mon) && k <= d && n > 0) days[k] = n; });
  const sum = f => Object.keys(days).filter(f).reduce((a, k) => a + days[k], 0);
  return SBPOLICY.Meter.prototype.view({now, days, spent: sum(k => k >= from), monthSpent: sum(k => k.slice(0, 7) === mon), daySpent: days[d] || 0}, ownLimits()); } catch(e) { return {usedPct: 0, soft: false, resets: null}; } };
// "Resets on December 1"
const aiProResets = () => { const t = aiProGet(); if (!t || !t.resets) return ""; try { return new Date(t.resets).toLocaleDateString(undefined, {month: "long", day: "numeric", timeZone: "UTC"}); } catch(e) { return ""; } };
// A scanned code opens the app as <app>#sbkey=XXXX-XXXX-XXXX
const KEYHO_LINK = (() => {
  try {
    const m = location.hash.match(/(?:^#|&)sbkey=([0-9A-Za-z-]{12,16})/); if (!m) return "";
    history.replaceState(null, "", location.pathname + location.search);
    return KEYHO.normCode(m[1]);
  } catch (e) { return ""; }
})();

/* Consent before anything is sent to an AI company */
const AI_CONSENT_LS = "studyboard:aiConsent", AI_CONSENT_V = 1;
const AI_WHO = {
  gemini: {company: "Google", product: "Gemini", host: "generativelanguage.googleapis.com", policy: "https://policies.google.com/privacy"},
  anthropic: {company: "Anthropic", product: "Claude", host: "api.anthropic.com", policy: "https://www.anthropic.com/legal/privacy"},
  openai: {company: "OpenAI", product: "ChatGPT", host: "api.openai.com", policy: "https://openai.com/policies/privacy-policy"},
  studyboard: {company: "Anthropic", product: "Studyboard AI Pro", host: (() => { try { return new URL(AI_PRO).host; } catch(e) { return "Studyboard's AI server"; } })(), policy: "https://www.anthropic.com/legal/privacy"},
};
Object.defineProperty(AI_WHO, "device", {enumerable: false, get: () => ({company: devLabel(), product: "on this device", host: "this device", policy: ""})});
const aiConsentMap = () => { try { const m = JSON.parse(localStorage.getItem(AI_CONSENT_LS) || "{}"); return m && typeof m === "object" && !Array.isArray(m) ? m : {}; } catch(e) { return {}; } };
const aiConsented = provider => provider === "device" || ((aiConsentMap()[provider] || {}).v || 0) >= AI_CONSENT_V;
function aiConsentSet(provider){ try { const m = aiConsentMap(); m[provider] = {v: AI_CONSENT_V, at: Date.now()}; localStorage.setItem(AI_CONSENT_LS, JSON.stringify(m)); } catch(e) {} }
let aiAsking = null;
function aiConsentAsk(provider){
  const W = AI_WHO[provider]; if (!W) return Promise.resolve(false);
  if (aiConsented(provider)) return Promise.resolve(true);
  if (aiAsking && aiAsking.provider === provider) return aiAsking.promise;
  // Studyboard's own AI without Pro is Starter AI (a new account's first months): Studyboard AI Pro, free for those months
  let pro = true; try { pro = provider !== "studyboard" || aiProAvail(); } catch(e) {}
  const product = W.product;
  const d = document.createElement("dialog"); d.className = "ai-consent"; d.setAttribute("aria-labelledby", "aiConsentTitle");
  d.innerHTML = `<div class="sheet"><div class="sheet-head"><h2 id="aiConsentTitle">Send Your Content to ${esc(W.company)}?</h2></div>
    <div class="sheet-body">
      ${provider === "studyboard" ? `<p style="margin:0">${pro ? "Studyboard AI Pro comes with your Pro plan." : "Starter AI is Studyboard AI Pro, free for your first months on Studyboard, so you can try the Pro tools without Pro or a key of your own."} It runs on <b>Anthropic's Claude</b>. To answer, the content of each request goes from this device to Studyboard's AI server (<b>${esc(W.host)}</b>, run on Cloudflare), which passes it to Anthropic and sends the answer back. Studyboard's server doesn't store what you send or keep logs of it, and Anthropic doesn't use it to train its models.</p>`
        : `<p style="margin:0">Studyboard's AI features use <b>${esc(W.company)} ${esc(W.product)}</b> with the API key you added. To answer, they send the content of each request directly from this device to <b>${esc(W.host)}</b>. Studyboard's own servers are not involved.</p>`}
      ${provider === "studyboard" && typeof appleMayAnswer === "function" && appleMayAnswer() ? `<p style="margin:0">In this app, some requests may instead be answered by <b>Apple's own models</b>: Apple Intelligence on this device, or Apple's Private Cloud Compute, which Apple says keeps nothing and no one can read, Apple included. Those go straight to Apple, not to Studyboard's AI server or Anthropic.</p>` : ""}
      <p style="margin:0"><b>What is sent:</b> what you type into an AI window, plus the material for that job, such as the task, note, flashcards, file, slides or photo you choose, and your course names, deadlines and progress when you ask about your schedule or plan. If Automatic AI is on, short summaries of your tasks and deadlines are also sent in the background.</p>
      <p style="margin:0"><b>What is not sent:</b> your Studyboard password, your email address, or anything when you aren't using an AI feature.</p>
      <p class="mini" style="margin:0">${esc(W.company)} handles it under its own terms and <a href="${esc(W.policy)}" target="_blank" rel="noopener noreferrer">privacy policy</a>${provider === "gemini" ? ". On Google's free tier, Google may use what you send to improve its products" : ""}. Don't send anything private, such as health records or other people's personal details. You can turn AI off at any time in Settings, AI Features.</p>
    </div>
    <div class="sheet-foot"><span class="spacer"></span><button type="button" class="btn" data-no>Not Now</button><button type="button" class="btn primary" data-yes>I Agree, Use ${esc(product)}</button></div></div>`;
  let done;
  const promise = new Promise(res => { done = res; });
  const finish = ok => { if (!aiAsking || aiAsking.d !== d) return; if (ok) aiConsentSet(provider); aiAsking = null; try { d.close(); } catch(e) {} d.remove(); done(ok); if (ok) { try { scheduleRender(); } catch(e) {} } };
  d.addEventListener("cancel", e => { e.preventDefault(); finish(false); });
  d.querySelector("[data-yes]").addEventListener("click", () => finish(true));
  d.querySelector("[data-no]").addEventListener("click", () => finish(false));
  aiAsking = {provider, promise, d};
  document.body.appendChild(d); d.showModal();
  return promise;
}
// Keys an older version kept inside the settings
function aiAdoptLegacyKeys(){
  const raw = state.settings && state.settings.ai;
  if (!raw || typeof raw !== "object" || !((raw.keys && Object.values(raw.keys).some(Boolean)) || raw.key)) return;
  const legacy = Object.assign({}, raw.key ? {gemini: raw.key} : {}, raw.keys || {});
  aiKeysSetLocal(Object.assign({}, legacy, aiLocalKeys));
  const next = Object.assign({}, raw, {keys: {}}); delete next.key;
  state.settings = Object.assign({}, state.settings, {ai: next}); saveLocal();
}
// Keys are masked text boxes, not password fields, so browsers don't offer to save or update a password for them
const KEY_MASK = (() => { try { return CSS.supports("-webkit-text-security", "disc"); } catch (e) { return false; } })();
function aiCfg(tool){
  aiAdoptLegacyKeys();
  const raw = (state.settings && state.settings.ai) || {};
  // A paid key of their own (Claude, ChatGPT) only for allowed accounts: otherwise it stays saved but is never used
  const keys = aiHeldKeys();
  AI_PAID_OWN.forEach(p => { if (!aiOwnPaidOk() || AI_NEVER_OWN.includes(p)) keys[p] = ""; });
  let provider = AI_PROVIDERS[raw.provider] ? raw.provider : "gemini";
  let model = raw.model || (provider === "gemini" ? "auto" : AI_PROVIDERS[provider].models[0][0]);
  if (!keys[provider]) { const p = ["gemini", "anthropic", "openai"].find(x => keys[x]); if (p) { provider = p; model = p === "gemini" ? "auto" : AI_PROVIDERS[p].models[0][0]; } }
  if (provider === "anthropic") model = "studyboard";
  // Studyboard AI Pro (Pro) unless the student chose their own key; once it's used up, their own key takes over if they have one
  // Paid Pro: Studyboard AI Pro first, always. The student's own key (Gemini first) only once the allowance (or today's, if there's a daily limit) is used up.
  if (aiProAvail() && !raw.ownKey) {
    if (!aiProUsedUp()) return {provider: "studyboard", model: "studyboard", keys, key: "studyboard"};
    const b = aiProBackup(keys);
    if (b) return {provider: b, model: b === "gemini" ? (raw.provider === "gemini" && raw.model ? raw.model : "auto") : AI_PROVIDERS[b].models[0][0], keys, key: keys[b], backup: true};
    // then the free AI on this computer, once it's ready (downloaded from the "today's free AI" popup, or before)
    if (aiDevReady()) return {provider: "device", model: DEVAI.kind, keys, key: "device", backup: true};
    return {provider: "studyboard", model: "studyboard", keys, key: "studyboard"};
  }
  // Starter AI (a new account's first 2 months): a Pro tool's AI step, while its share has room; during the free weeks also chat and
  // everyday AI (no tool: "everyday", its own small share); then the student's own key or the AI on this device, as below, and so
  // offline too (the server keeps the real limits: this only picks where the job goes). Automatic AI never runs on it (autoState)
  const stTool = tool || "everyday";
  if (!raw.ownKey && navigator.onLine !== false && aiStarterRoom(stTool)) return {provider: "studyboard", model: "studyboard", keys, key: "studyboard", starter: stTool};
  // No key and no Studyboard AI Pro: the AI built into this device (Chrome, or Apple's in the iPhone app), when it has one (01-ai-device.js)
  if (!keys[provider] && devUsable()) return {provider: "device", model: DEVAI.kind, keys, key: "device"};
  return {provider, model, keys, key: keys[provider]};
}
const aiReady = tool => !inPreview() && !!aiCfg(tool).key;
const aiErr = (code, message) => Object.assign(new Error(message), {code});
// The technical part of an AI error (the provider's own words), folded away under the friendly message
const aiDetailHtml = e => e && e.detail ? `<details class="cl-diag ai-detail"><summary>Details</summary><p class="mini" style="margin:0">${esc(e.detail)}</p></details>` : "";
function aiModelName(provider, model){
  if (provider === "studyboard" || (provider === "anthropic" && aiProUser())) return "Studyboard AI Pro";
  if (provider === "device") return devLabel();
  const P = AI_PROVIDERS[provider]; if (!P) return model;
  const m = P.models.find(x => x[0] === model);
  return m ? m[1].replace(/ \(.*$/, "").replace(/, Auto$/, "") : model;
}
// Who is working, in progress lines: "Gemini", not a picker label like "Gemini Auto"
const aiBrandName = () => { const c = aiCfg(), p = c.provider; return p === "device" ? devLabel() : p === "studyboard" || (p === "anthropic" && aiProUser()) ? "Studyboard AI Pro" : (AI_WHO[p] || {}).product || aiModelName(p, c.model); };
// One model's label in a picker: a Claude key runs as Studyboard AI Pro does, so for Pro students it's just "Studyboard AI Pro"
const aiOptLabel = (p, m, l) => p === "anthropic" && m === "studyboard" && aiProUser() ? "Studyboard AI Pro" : l;
/* The model choices for the keys given, grouped by company. For Pro students the Claude key's choice stands on its own as
   "Studyboard AI Pro", with no company group around it. sel: the chosen "provider|model"; extra(p, P): more options for a group */
function aiModelOpts(keys, sel, extra){
  const pro = aiProUser();
  return Object.entries(AI_PROVIDERS).filter(([p]) => keys[p]).map(([p, P]) => {
    const opts = P.models.map(([m, l]) => `<option value="${p}|${esc(m)}" ${`${p}|${m}` === sel ? "selected" : ""}>${esc(aiOptLabel(p, m, l))}</option>`).join("") + (extra ? extra(p, P) : "");
    return p === "anthropic" && pro ? opts : `<optgroup label="${esc(P.label)}">${opts}</optgroup>`;
  }).join("");
}
function aiSaveCfg(patch){
  const c = aiCfg(), raw = (state.settings && state.settings.ai) || {};
  // (everything else that's saved stays: Automatic AI on or off, its model, and the paid model it was allowed to use)
  const next = Object.assign({}, raw, {provider: patch.provider || c.provider, model: patch.model || c.model, keys: Object.assign({}, raw.keys || {}, patch.keys || {})}); delete next.key; delete next.ownKey;
  if (next.provider === "studyboard" || next.provider === "device") { next.provider = raw.provider || "gemini"; next.model = raw.model || "auto"; }
  const own = patch.ownKey !== undefined ? patch.ownKey : raw.ownKey; if (own) next.ownKey = true;
  if (patch.provider && !patch.model) next.model = patch.provider === "gemini" ? "auto" : AI_PROVIDERS[patch.provider].models[0][0];
  state.settings = Object.assign({}, state.settings, {ai: next}); saveSettings();
}
function aiParseJson(text){
  if (!text) return null;
  let t = String(text).trim().replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/i, "").trim();
  try { return JSON.parse(t); } catch(e) {}
  const a = t.indexOf("{"), b = t.lastIndexOf("}");
  if (a >= 0 && b > a) { try { return JSON.parse(t.slice(a, b + 1)); } catch(e) {} }
  // a small on-device model can write a few words, a note or the schema again around its answer: each whole {...} in the
  // reply is tried, the last one first (the answer comes after any thinking)
  const objs = aiJsonObjects(t);
  for (let k = objs.length - 1; k >= 0; k--) { try { const o = JSON.parse(objs[k]); if (o && typeof o === "object" && !Array.isArray(o) && !(o.type && o.properties)) return o; } catch(e) {} }
  return aiRepairJson(t) || aiCutAnswer(t);
}
// every balanced top-level {...} in a piece of text, strings respected
function aiJsonObjects(t){
  const out = []; let depth = 0, start = -1, inStr = false, esc = false;
  for (let i = 0; i < t.length; i++) {
    const ch = t[i];
    if (inStr) { if (esc) esc = false; else if (ch === "\\") esc = true; else if (ch === '"') inStr = false; continue; }
    if (ch === '"' && depth > 0) inStr = true;
    else if (ch === "{") { if (!depth) start = i; depth++; }
    else if (ch === "}" && depth > 0) { depth--; if (!depth && start >= 0) { out.push(t.slice(start, i + 1)); start = -1; } }
  }
  return out;
}
// A written answer the AI ran out of room in the middle of ({"answer": "…cut off): what it wrote, up to its last full sentence
function aiCutAnswer(t){
  const m = /^\s*(\{[\s\S]*?"(?:answer|reply|text|summary|explanation)"\s*:\s*")((?:[^"\\]|\\.)*)\\?$/.exec(String(t || ""));
  if (!m) return null;
  let v = m[2], s = v.search(/[.!?)](?=[^.!?)]*$)/);
  if (s > 40) v = v.slice(0, s + 1);
  try { const o = JSON.parse(m[1] + v + '"}'); return o && typeof o === "object" ? o : null; } catch(e) { return null; }
}
/* AI-QUALITY-START: pure helpers (no app globals) that check and repair what the AI sends back. Unit-tested in tests/ai-quality.test.js. */
// Cut-off or slightly broken JSON
function aiRepairJson(text){
  let t = String(text || "").trim().replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/i, "");
  const st = t.search(/[\[{]/); if (st < 0) return null; t = t.slice(st);
  const stack = [], cuts = []; let inStr = false, esc = false;
  for (let i = 0; i < t.length; i++) {
    const ch = t[i];
    if (inStr) { if (esc) esc = false; else if (ch === "\\") esc = true; else if (ch === '"') inStr = false; continue; }
    if (ch === '"') inStr = true;
    else if (ch === "{" || ch === "[") stack.push(ch);
    else if (ch === "}" || ch === "]") { stack.pop(); if (stack.length) cuts.push([i + 1, stack.slice()]); }
  }
  for (let k = cuts.length - 1; k >= Math.max(0, cuts.length - 60); k--) {
    const [pos, s] = cuts[k];
    try { return JSON.parse(t.slice(0, pos) + s.slice().reverse().map(c => c === "{" ? "}" : "]").join("")); } catch(e) {}
  }
  return null;
}
const AI_SUP = {"0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹", "+": "⁺", "-": "⁻", "n": "ⁿ"};
const AI_SUB = {"0": "₀", "1": "₁", "2": "₂", "3": "₃", "4": "₄", "5": "₅", "6": "₆", "7": "₇", "8": "₈", "9": "₉", "+": "₊", "-": "₋"};
const AI_TEX = {rightarrow: "→", to: "→", leftarrow: "←", leftrightarrow: "↔", rightleftharpoons: "⇌", Rightarrow: "⇒", implies: "⇒", iff: "⇔", times: "×", cdot: "·", div: "÷", pm: "±", mp: "∓", leq: "≤", geq: "≥", le: "≤", ge: "≥", neq: "≠", ne: "≠", approx: "≈", equiv: "≡", sim: "∼", degree: "°", circ: "°", Delta: "Δ", delta: "δ", alpha: "α", beta: "β", gamma: "γ", Gamma: "Γ", epsilon: "ε", varepsilon: "ε", eta: "η", kappa: "κ", mu: "μ", nu: "ν", lambda: "λ", Lambda: "Λ", sigma: "σ", Sigma: "Σ", pi: "π", Pi: "Π", theta: "θ", Theta: "Θ", phi: "φ", varphi: "φ", Phi: "Φ", psi: "ψ", Psi: "Ψ", chi: "χ", xi: "ξ", zeta: "ζ", omega: "ω", Omega: "Ω", rho: "ρ", tau: "τ", infty: "∞", sum: "Σ", prod: "Π", int: "∫", partial: "∂", nabla: "∇", propto: "∝", uparrow: "↑", downarrow: "↓", in: "∈", notin: "∉", subset: "⊂", subseteq: "⊆", cup: "∪", cap: "∩", forall: "∀", exists: "∃", angle: "∠", perp: "⊥", parallel: "∥", cdots: "…", ldots: "…", dots: "…", ell: "ℓ", hbar: "ℏ", quad: " ", qquad: " ", left: "", right: "", displaystyle: "", limits: ""};
const AI_TEX_FN = /^(sin|cos|tan|sec|csc|cot|ln|log|exp|lim|max|min|arcsin|arccos|arctan|sinh|cosh|tanh|det|gcd|deg|dim)$/;
const AI_TEX_GLUE = /^(Delta|delta|alpha|beta|gamma|Gamma|epsilon|varepsilon|eta|kappa|mu|nu|lambda|Lambda|sigma|Sigma|pi|Pi|theta|Theta|phi|varphi|Phi|psi|Psi|chi|xi|zeta|omega|Omega|rho|tau|partial|nabla|left|right|displaystyle|limits|ell|hbar)$/;
// TeX written as plain text, as far as plain text can say it (x², H₂O, a/b, →); what it can't say is left as TeX
function aiTexPlain(s){
  s = s.replace(/\\[dt]frac/g, "\\frac").replace(/\\[,;:! ]/g, " ").replace(/\\(?:left|right)\s*\./g, "");
  for (let k = 0; k < 3; k++) s = s.replace(/\\(?:text|mathrm|mathbf|mathit|textbf|textit|operatorname|mathbb|mathcal|boldsymbol)\{([^{}]*)\}/g, "$1").replace(/\\frac\{([^{}]*)\}\{([^{}]*)\}/g, (m, a, b) => (/^[\w.]+$/.test(a) ? a : "(" + a + ")") + "/" + (/^[\w.]+$/.test(b) ? b : "(" + b + ")")).replace(/\\sqrt\{([^{}]*)\}/g, "√($1)");
  s = s.replace(/([A-Za-z0-9)])?\\([A-Za-z]+)(\s?)/g, (m, pre, w, sp) => AI_TEX_FN.test(w) ? (pre ? pre + " " : "") + w + sp : AI_TEX[w] == null ? m : (pre || "") + AI_TEX[w] + (AI_TEX_GLUE.test(w) ? "" : sp)).replace(/\\%/g, "%").replace(/\\([{}_&#$|])/g, "$1");
  const map = (t, M) => { let o = ""; for (const c of t) { if (!M[c]) return null; o += M[c]; } return o; };
  return s.replace(/\^(?:\{([0-9+\-n]{1,4})\}|(-?[0-9]{1,3}|n(?![A-Za-z])|[+\-](?![\w(\\])))/g, (m, x, y) => map(x || y, AI_SUP) || m).replace(/([A-Za-z)\]])_(?:\{([0-9+\-]{1,4})\}|([0-9]{1,3}))/g, (m, a, x, y) => a + (map(x || y, AI_SUB) || "_" + (x || y)));
}
// Cards and questions are shown as text with their math drawn (01-math.js), so strip markdown and tidy the math:
// simple math becomes plain text (x², ΔG), and math plain text can't say (fractions of powers, integrals with
// limits) stays as TeX between dollar signs, which every place a card or question is shown draws properly.
function aiTidyText(s){
  s = String(s == null ? "" : s);
  s = s.replace(/<br\s*\/?>/gi, "\n").replace(/<\/?(?:p|div|span|b|i|u|em|strong|li|ul|ol|sup|sub|code|pre|h[1-6]|table|tr|td|th)\b[^>]*>/gi, "");
  const fmt = t => t.replace(/```[a-z]*\n?/gi, "").replace(/\*\*([^*\n]+)\*\*/g, "$1").replace(/__([^_\n]+)__/g, "$1").replace(/`([^`\n]+)`/g, "$1").replace(/^\s{0,3}#{1,6}\s+/gm, "");
  const math = (x, d) => { if (/\\ce\{/.test(x)) return (d ? "$$" : "$") + x.trim() + (d ? "$$" : "$"); const p = aiTexPlain(x); return /[\\^_{}]/.test(p) || (x.match(/\\[dt]?frac/g) || []).length > 1 ? (d ? "$$" : "$") + x.trim() + (d ? "$$" : "$") : p; };
  const MATH = /\$\$([^$]{1,600}?)\$\$|\$([^$\n]{1,400}?)\$|\\\(([^\n]{1,400}?)\\\)|\\\[([\s\S]{1,600}?)\\\]/g;
  // TeX written without dollar signs (an answer option that is only a formula): its run is marked as math when plain text can't say it
  const bare = t => { const p = aiTexPlain(fmt(t)); if (!/\\[A-Za-z]+|[\^_]\{/.test(p)) return p;
    return fmt(t).replace(/(?:[A-Za-z0-9()|=+\-*/.,]*\\[A-Za-z]+(?:\{[^{}]*(?:\{[^{}]*\}[^{}]*)*\})*(?:[\^_](?:\{[^{}]*\}|\w))*[A-Za-z0-9()|=+\-*/^_{}]*\s?)+/g, r => { const x = r.trim(), q = aiTexPlain(x); return (/[\\^_{}]/.test(q) ? "$" + x + "$" : q) + (/\s$/.test(r) ? " " : ""); }); };
  let out = "", last = 0, m;
  while ((m = MATH.exec(s))) {
    const x = m[1] != null ? m[1] : m[2] != null ? m[2] : m[3] != null ? m[3] : m[4], dollars = m[1] != null || m[2] != null;
    if (dollars && !/[\\^_{]/.test(x)) { MATH.lastIndex = m.index + 1; continue; }
    out += bare(s.slice(last, m.index)) + math(x, m[1] != null || m[4] != null); last = MATH.lastIndex;
  }
  out += bare(s.slice(last));
  return out.replace(/[ \t]{2,}/g, " ").replace(/\n{3,}/g, "\n\n").trim();
}
const AI_FILLER = new Set("what which who whom whose is are was were the a an of to in on for and or does do did define definition explain describe state name list give how why when this that these those with by as at from be it its into".split(" "));
function aiKeyTokens(s){ return [...new Set(String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9%.]+/g, " ").split(" ").map(w => w.replace(/^\.+|\.+$/g, "")).filter(w => w && !AI_FILLER.has(w)).map(w => w.length > 4 ? w.replace(/(ies|es|s)$/, "") : w))]; }
function aiJaccard(a, b){ if (!a.length || !b.length) return 0; const B = new Set(b); let n = 0; a.forEach(x => { if (B.has(x)) n++; }); return n / (a.length + b.length - n); }
// What the student's own material contains
function aiCorpus(texts){
  const t = texts.join("\n").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  return {words: new Set(t.match(/[a-z]{5,}/g) || []), nums: new Set((t.replace(/(\d),(\d{3})/g, "$1$2").match(/\d+(?:\.\d+)?/g) || []))};
}
// A short reason when a card says something the material doesn't
const AI_GROUND_SKIP = new Set("which where there their about would should could these those while becomes become gives given giving using called means example between because question answer following first second third value values result results apply applied state stated write written evaluate calculate determine explain describe compare identify choose correct incorrect statement statements best describes happens after before during under above below other another every always never often most least likely common commonly formula method steps order shows shown".split(" "));
function aiGroundNote(text, corpus){
  if (!corpus) return "";
  const t = String(text || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  const nums = (t.replace(/(\d),(\d{3})/g, "$1$2").match(/\d+(?:\.\d+)?/g) || []).filter(n => n.length >= 2 || n.includes("."));
  const miss = nums.find(n => !corpus.nums.has(n));
  if (miss) return `The number ${miss} isn't in your material`;
  // (the words any question is made of say nothing about where its facts came from)
  const words = [...new Set(t.match(/[a-z]{5,}/g) || [])].filter(w => !AI_GROUND_SKIP.has(w));
  if (words.length >= 4 && words.filter(w => corpus.words.has(w) || corpus.words.has(w.replace(/(ies|es|s|ed|ing)$/, ""))).length / words.length < 0.4) return "Mostly not in your material";
  return "";
}
// Copy check: an item that repeats 8 or more words in a row from the student's material. Off: study items keep the material's own
// wording now (AI_COPY), so nothing is left out or marked for it; aiCopyIndex gives no index and aiCopied is never true
const AI_COPY_RUN = 8, AI_COPY_CHECK = false;
const aiCopyWords = t => String(t || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[\u2018\u2019']/g, "").split(/[^\p{L}\p{N}]+/u).filter(Boolean);
function aiCopyIndex(texts){
  if (!AI_COPY_CHECK) return null;
  const idx = new Set();
  (Array.isArray(texts) ? texts : [texts]).forEach(t => { const w = aiCopyWords(t); for (let i = 0; i + AI_COPY_RUN <= w.length; i++) idx.add(w.slice(i, i + AI_COPY_RUN).join(" ")); });
  return idx.size ? idx : null;
}
function aiCopied(text, idx){
  if (!idx) return false;
  const w = aiCopyWords(text);
  for (let i = 0; i + AI_COPY_RUN <= w.length; i++) if (idx.has(w.slice(i, i + AI_COPY_RUN).join(" "))) return true;
  return false;
}
// Cards copied word for word from a file (c.copied): AI writing from a deck must not repeat them either
const aiCopiedCardsIndex = cards => aiCopyIndex((cards || []).filter(c => c && c.copied).map(c => `${c.front || ""}\n${c.back || ""}`));
const aiDropCopiedQs = (qs, idx) => idx ? qs.filter(q => ![q.stem, q.answer, q.rationale].concat(q.options || [], q.notes || []).some(t => aiCopied(t, idx))) : qs;
// Flashcard quality gate
// A back that sends the student to the material instead of answering ("The notes explain this", "See slide 4", "As described in
// the reading"): not a flashcard. Only a back that is mostly that pointer is caught; a real answer that also names its source stays.
const AI_DEFERS = [/\b(see|refer to|check|consult|look at|review)\b.{0,30}\b(notes?|slides?|material|lecture|textbook|reading|page|section|part|chapter)\b/i,
  /\b(the|your|these|this|that)\s+(notes?|slides?|material|lecture|reading|textbook|section|part|chapter)\b.{0,40}\b(explains?|describes?|covers?|says|discuss(es)?|mentions?|lists?|shows?|outlines?|details?)\b/i,
  /\bas (described|explained|shown|discussed|mentioned|covered|outlined) (in|on|by|above|below|earlier)\b/i, /\b(described|explained|covered) (above|below|earlier|elsewhere)\b/i];
function aiDefers(back){
  const t = String(back || "").trim(); if (!t || !AI_DEFERS.some(r => r.test(t))) return false;
  // what's left once the pointer is taken out: a real answer leaves several content words
  const rest = AI_DEFERS.reduce((x, r) => x.replace(new RegExp(r.source, "gi"), " "), t).replace(/\b(the|a|an|of|for|this|that|it|is|in|on|and|to|stage|step|part|section|notes?|slides?|material|respiration)\b/gi, " ");
  return (rest.match(/[\p{L}\p{N}]{3,}/gu) || []).length < 4;
}
const AI_VAGUE_FRONT = /^what (?:does|do|did) (?:the |these |this |your )?(?:notes?|text|material|passage|lecture|reading|slides?|document)\b/i;
// a text's longer words cut to their first 5 letters, so "functions" and "functional" match
const aiStems = t => [...new Set((String(t || "").toLowerCase().match(/[a-z]{4,}/g) || []).filter(w => !/^(that|this|with|from|they|their|them|which|what|where|when|into|also|than|then|have|does|about|cell's)$/.test(w)).map(w => w.slice(0, 5)))];
function aiGateCards(list, opts){
  opts = opts || {}; const max = opts.max > 0 ? opts.max : 60, seen = [], keys = new Set(), out = [], dropped = {dup: 0, long: 0, empty: 0, copied: 0, vague: 0};
  (Array.isArray(list) ? list : []).forEach(c => {
    if (!c || typeof c !== "object") { dropped.empty++; return; }
    const front = aiTidyText(c.front), back = aiTidyText(c.back), source = aiTidyText(c.source).slice(0, 60);
    const ft = aiKeyTokens(front), same = aiKeyTokens(front).join(" ") === aiKeyTokens(back).join(" ");
    if (front.length < 3 || !back || same) { dropped.empty++; return; }
    if (front.length > 300 || back.length > 700) { dropped.long++; return; }
    if (aiDefers(back)) { dropped.vague++; return; }
    if (aiCopied(front, opts.copy) || aiCopied(back, opts.copy)) { dropped.copied++; return; }
    // "What does the notes state about life?": asks about the notes, not a fact
    if (AI_VAGUE_FRONT.test(front)) { dropped.vague++; return; }
    const key = ft.slice().sort().join(" "), bs = aiStems(back);
    // "What is the nucleus?" and "What is the nucleus responsible for?" with the same answer reworded: one card, not two
    if (ft.length && seen.some(x => x.ft.length && (ft.every(t => x.ft.includes(t)) || x.ft.every(t => ft.includes(t))) && aiJaccard(bs, x.bs) >= 0.5)) { dropped.dup++; return; }
    if (keys.has(key) || seen.some(x => aiJaccard(ft, x.ft) >= 0.8 || (x.back === back.toLowerCase() && aiJaccard(ft, x.ft) >= 0.3))) { dropped.dup++; return; }
    keys.add(key); seen.push({ft, bs, back: back.toLowerCase()});
    const hint = aiTidyText(c.hint || "").slice(0, 300);
    out.push({front, back, source, hint, check: typeof c.check === "string" && c.check ? c.check : opts.corpus ? aiGroundNote(front + " " + back, opts.corpus) : ""});
  });
  return {cards: out.slice(0, max), dropped};
}
// Question gate (after aiCleanQuestions)
function aiGateQuestions(qs, opts){
  opts = opts || {}; const max = opts.max > 0 ? opts.max : 60, seen = [], out = []; let dup = 0, bad = 0, copied = 0;
  qs.forEach(q => {
    if ([q.stem, q.answer, q.rationale].concat(q.options || [], q.notes || []).some(t => aiCopied(t, opts.copy))) { copied++; return; }
    const st = aiKeyTokens(q.stem);
    const on = (q.options || []).map(o => aiKeyTokens(o).join(" ") || String(o).toLowerCase()), same = on.slice().sort().join("|") + "#" + (q.type === "short" ? aiKeyTokens(q.answer).join(" ") : q.correct.map(i => on[i]).sort().join(","));
    if (seen.some(x => aiJaccard(st, x.st) >= 0.75 || (same.length > 3 && x.same === same && aiJaccard(st, x.st) >= 0.45))) { dup++; return; }
    // (two options are the same only if their symbols match too: "x ln x - x" and "x ln x + x" are different answers)
    const exact = (q.options || []).map(o => String(o).toLowerCase().replace(/\s+/g, ""));
    if (q.type !== "truefalse" && new Set(exact).size !== exact.length) { bad++; return; }
    seen.push({st, same});
    q.check = opts.corpus ? aiGroundNote(q.stem + " " + (q.type === "short" ? q.answer : q.correct.map(i => q.options[i]).join(" ")), opts.corpus) : "";
    out.push(q);
  });
  return {questions: out.slice(0, max), dropped: {dup, bad, copied}};
}
const aiDayNum = s => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ""); return m ? Date.UTC(+m[1], +m[2] - 1, +m[3]) / 864e5 : NaN; };
// Syllabus items
function aiGateSyllabus(items, today){
  const seen = new Set(), out = []; let dups = 0, fixed = 0;
  items.forEach(i => { const k = String(i.title).toLowerCase().replace(/[^a-z0-9]/g, "") + "|" + i.due; if (seen.has(k)) { dups++; return; } seen.add(k); out.push(i); });
  const days = out.map(i => aiDayNum(i.due)).filter(x => !isNaN(x)).sort((a, b) => a - b), now = aiDayNum(today);
  const med = days.length ? days[Math.floor(days.length / 2)] : now;
  out.forEach(i => {
    const d = aiDayNum(i.due);
    if (!isNaN(d) && (Math.abs(d - med) > 240 || d < now - 366 || d > now + 800)) { i.due = ""; i.source = "ai-low"; fixed++; }
    if (i.start && (isNaN(aiDayNum(i.start)) || (i.due && i.start > i.due))) i.start = "";
  });
  return {items: out, dups, fixed};
}
// Answers cite sources like [2]
function aiCleanCites(text, n){ return aiNoFieldEcho(String(text || "").replace(/\s?\[(\d{1,2})\]/g, (m, k) => Number(k) >= 1 && Number(k) <= n ? m : "")).trim(); }
// A small model sometimes writes another field of its answer into the text ("Found: false. There are no notes..."): taken out
const aiNoFieldEcho = t => String(t || "").replace(/^\s*(found|answer|response|reply|status)\s*[:=]\s*(true|false|yes|no|ok)?\s*[.,;:-]?\s*/i, "");
// A small model's answer that stops mid-phrase ("I found your sticky note about being grumpy on the"): trimmed back to the last
// whole thought and ended properly ("...about being grumpy."). Left alone when there's too little left to make sense.
const AI_DANGLE = /[\s,;:\u2013\u2014-]*\b(the|a|an|on|of|to|and|or|but|with|about|your|my|for|in|at|by|from|into|onto|that|this|these|those|is|are|was|were|be|as|than|so|if|when|because|their|its|our|his|her|which|who|like|over|under|after|before|during|between)\s*$/i;
function aiWholeSentence(text){
  const t = String(text == null ? "" : text).trim();
  if (!t || /[.!?\u2026)"'\u201d\u2019\]:]$/.test(t)) return t;
  if (!AI_DANGLE.test(t)) return t;
  let s = t;
  for (let i = 0; i < 5 && AI_DANGLE.test(s); i++) s = s.replace(AI_DANGLE, "");
  s = s.replace(/[\s,;:\u2013\u2014-]+$/, "");
  if (s.split(/\s+/).length < 3) return t;
  return s + ".";
}
// Quick add: true when reading the sentence on this device is enough
function qaConfident(text, t){
  const s = String(text || "");
  if (s.length > 140 || /[;\n]|\balso\b|\bthen\b|\band\b.*\b(due|by|on)\b/i.test(s)) return false;
  if (!t || !t.title || !/[a-z]{2}/i.test(t.title) || t.title === t.type) return false;
  if ((t.flags || []).length) return false;
  const left = String(t.title);
  if (/\b20\d\d\b/.test(left)) return false;
  if (/\b(next|this|end of|eom|eow|week|weekend|month|after|before|until|till|semester|term|morning|evening|afternoon|night|noon|midnight|monday|tuesday|wednesday|thursday|friday|saturday|sunday|mon|tue|tues|wed|thu|thur|thurs|fri|sat|sun|jan|feb|mar|apr|jun|jul|aug|sep|sept|oct|nov|dec|january|february|march|april|june|july|august|september|october|november|december|today|tomorrow|tonight|days?|hrs?|hours?|mins?|minutes?)\b|\d/i.test(left.replace(/\b(?:lab|quiz|exam|test|project|chapter|ch|homework|hw|assignment|problem set|pset|week|module|unit|part|lecture|report|essay|paper|midterm|final|reading|read|worksheet|discussion|post|presentation|draft|set)\s*\d+(?:\.\d+)?\b/gi, " "))) return false;
  return true;
}
/* AI-QUALITY-END */
// Schemas are written in Gemini's format; Claude and ChatGPT take standard JSON Schema
function toJsonSchema(s){
  if (Array.isArray(s)) return s.map(toJsonSchema);
  if (!s || typeof s !== "object") return s;
  const o = {};
  Object.entries(s).forEach(([k, v]) => {
    if (k === "type") o.type = String(v).toLowerCase();
    else if (k === "properties") { o.properties = {}; Object.entries(v).forEach(([pk, pv]) => { o.properties[pk] = toJsonSchema(pv); }); }
    else if (k === "items") o.items = toJsonSchema(v);
    else if (["required", "enum", "description"].includes(k)) o[k] = v;
  });
  return o;
}
// Remembers which free model answered last and which ones were busy
const AI_MEM = "studyboard:aiModels";
function aiMem(){ try { return JSON.parse(localStorage.getItem(AI_MEM) || "{}") || {}; } catch(e) { return {}; } }
function aiMemSet(fn){ try { const m = aiMem(); fn(m); localStorage.setItem(AI_MEM, JSON.stringify(m)); } catch(e) {} }
// Models to try, in order, for a job
function geminiOrder(pinned, tier = "reason"){
  const m = aiMem(), now = Date.now();
  const cool = x => (m.cool && m.cool[x] || 0) > now;
  const slow = x => (m.slow && m.slow[x] || 0) > now;
  const free = (AI_TIERS[tier] || AI_MODELS).slice().sort((a, b) => (cool(a) - cool(b)) || (slow(a) - slow(b)));
  if (!pinned || pinned === "auto") return free;
  if (pinned === "auto-pro") { const pro = AI_PRO_MODELS.filter(x => !cool(x)); return tier === "reason" ? pro.concat(free) : free; }
  const rest = free.filter(x => x !== pinned);
  return tier === "lite" ? rest.concat(pinned) : [pinned].concat(rest);
}
function fetchT(url, opts, ms, signal){
  const ac = typeof AbortController === "function" ? new AbortController() : null;
  const t = ac ? setTimeout(() => ac.abort(), ms) : null;
  if (ac && signal) { if (signal.aborted) ac.abort(); else signal.addEventListener("abort", () => ac.abort(), {once: true}); }
  return fetch(url, Object.assign({}, opts, ac ? {signal: ac.signal} : {})).finally(() => clearTimeout(t));
}
const offlineErr = who => aiErr("offline", navigator.onLine === false ? "You're offline. AI features need an internet connection." : `Couldn't reach ${who}. Check your connection and try again.`);
async function errMsg(res){ try { const e = await res.json(); return (e.error && (e.error.message || e.error.type)) || e.message || ""; } catch(e) { return ""; } }

// Study material follows the student's material's own wording (terms, definitions, phrasing), so what they study matches what they're
// tested on: a small model that rewords loses the specifics ("fuel" for ATP)
const AI_COPY = "Wording rule: what you make is for studying this exact material, so use the material's own wording. Keep its terms, definitions, phrasing and key sentences as written, and answer with the words the material uses; don't paraphrase a definition or fact into different words. Questions may be worded as questions, but their answers use the material's wording.";
const AI_COPY_TASKS = new Set(["cards", "quiz", "quiz-light", "cases", "practice", "summary", "topics"]);
const aiCopyRule = (system, task) => AI_COPY_TASKS.has(task) && typeof system === "string" && !system.includes(AI_COPY) ? system + " " + AI_COPY : system;
/* One call, any provider */
// How many AI requests the student is waiting on right now; the companion listens for "sb-ai-wait"
let AI_WAITING = 0;
// A job that got answers from the AI but still failed (the AI couldn't watch the video, nothing usable came back): the companion says so instead of "done"
function aiJobFailed(){ try { document.dispatchEvent(new CustomEvent("sb-ai-job", {detail: {ok: false}})); } catch (e) {} }
// The status line of a sheet scrolls into view when it changes, so a message is never hidden below the fold
function aiShowStatus(el){ try { if (el && el.textContent.trim() && el.isConnected) el.scrollIntoView({block: "nearest", behavior: "smooth"}); } catch (e) {} }
function aiWaiting(d){ AI_WAITING = Math.max(0, AI_WAITING + d); try { document.dispatchEvent(new CustomEvent("sb-ai-wait", {detail: AI_WAITING})); } catch (e) {} }
// On the device, work that copies from the student's material (cards, quizzes, summaries, reading a photo, sorting, picking an
// intent) is written at a low temperature unless the caller sets one: a small model at 0.4 rewords and drifts more than a big one
// does, and these answers are checked against the material's own wording. Talk and explanations keep 0.4.
const DEV_EXACT_TASK = /^(cards|cards-light|quiz|cases|topics|summary|classify|ocr|transcribe|transcript|photo|capture|syllabus|title|linknotes|outline|check|grade|rubric|ask-pdf|quickadd|task|triage|mathread|estimate)$/;
async function aiCall({system, parts, schema, maxTokens = 24000, temperature, onStatus, onPartial, fast = false, timeout, auto = false, task = "", signal, search = false, urlContext = false, tool = "", item = "", itemDue = "", quiet = false, check = false}){
  const arguments0 = arguments[0];
  // tool: the Pro tool this AI step belongs to ("exam", "paper", ...), for Starter AI; item and itemDue: the exam or paper it's for
  // check: a second look at something just made (the Mock Exam's review), so Starter AI doesn't count it as one more thing made
  let cfg = aiCfg(auto ? "" : tool);
  try { if (window.SBAREA) system = SBAREA.aiSystem(system); } catch (e) {}
  const devTemp = temperature == null ? (DEV_EXACT_TASK.test(task) ? 0.2 : 0.4) : temperature; if (temperature == null) temperature = 0.4;
  system = aiCopyRule(system, task);
  if (auto) { const a = autoState(); if (!a.on) throw aiErr("auto-off", "Automatic AI is off."); cfg = a.cfg; }
  if (inPreview()) throw aiErr("preview", "AI features work in the Studyboard app and on your website, not in this preview.");
  if (!cfg.key) throw aiErr("nokey", "Set up AI in Settings first.");
  if (aiSbMode(cfg)) {
    // Studyboard AI Pro reads text, photos and PDFs, and can look things up on the web; video (YouTube) needs a Gemini key
    const why = parts.some(x => x && x.text == null && !/^(image\/(png|jpeg|gif|webp)|application\/pdf)$/.test(((x.inline_data || {}).mime_type) || "")) ? "files" : "";
    if (why) { if (!auto) aiProPrompt(why); throw aiErr("pro-" + why, aiProWords()[why].err); }
  }
  if (!aiConsented(cfg.provider)) {
    if (auto) throw aiErr("no-consent", "Automatic AI is waiting for your OK.");
    if (!(await aiConsentAsk(cfg.provider))) throw aiErr("no-consent", `AI is off until you agree to send content to ${(AI_WHO[cfg.provider] || {}).company || "the AI company"}. You can agree the next time you use an AI feature.`);
  }
  const ms = timeout || (fast ? 60000 : 180000);
  const hasFiles = parts.some(x => x && x.text == null);
  const slow = onStatus ? setTimeout(() => onStatus(fast ? "Still thinking…" : hasFiles ? "Still working. Big files can take up to a minute…" : "Still thinking…"), fast ? 9000 : 20000) : null;
  // a request the student is waiting on (not background work): the companion shows it's thinking
  if (!auto) aiWaiting(1);
  try {
    if (cfg.provider === "studyboard") {
      const backup = aiProBackup(cfg.keys || {}) || (aiDevReady() ? "device" : "");
      const st = cfg.starter ? {tool: cfg.starter, item, itemDue, check} : null, before = st ? Object.assign({}, aiStarter() || {}) : null;
      // Apple's own models first, for the jobs they do well, where they're available (01-ai-apple.js); otherwise, or if their answer
      // isn't good enough, Claude as always
      if (typeof appleTry === "function") {
        const ap = await appleTry({cfg, task, tool: cfg.starter || tool, item, itemDue, system, parts, schema, maxTokens, temperature: devTemp, search, urlContext, auto, signal, onPartial});
        if (ap) { if (st) { try { aiStarterDone(st, task, before); } catch (x) {} } return ap; }
      }
      try { const r = await proCall({system, parts, schema, ms, task, signal, auto, search, urlContext, hasBackup: !!backup, starter: st, quiet}); if (st) { try { aiStarterDone(st, task, before); } catch (x) {} } return r; }
      catch (e) {
        // Starter AI turned it away: the student's own key or this device's AI takes over when there is one
        if (e && e.starter && !(signal && signal.aborted) && aiCfg(tool).provider !== "studyboard" && aiCfg(tool).key) { if (!auto) aiWaiting(-1); clearTimeout(slow); try { return await aiCall(arguments0); } finally { if (!auto) aiWaiting(1); } }
        if (e && e.out && backup && !(signal && signal.aborted) && aiProUsedUp()) { if (!auto) aiWaiting(-1); clearTimeout(slow); try { return await aiCall(arguments0); } finally { if (!auto) aiWaiting(1); } } throw e; }
    }
    // The AI on this device: nothing is sent anywhere (01-ai-device.js)
    if (cfg.provider === "device") return await devCall({system, parts, schema, maxTokens, temperature: devTemp, signal, search, urlContext, onStatus, onPartial, auto});
    // Claude only ever runs as Studyboard AI Pro does (Haiku 5.5, thinking per job, its limits), whatever model was saved
    if (cfg.provider === "anthropic") return await proCall({system, parts, schema, ms, task, signal, auto, search, urlContext, own: cfg.key, quiet});
    if (cfg.provider === "openai") return await openaiCall(cfg, {system, parts, schema, maxTokens, ms, signal, search, urlContext});
    return await geminiCall(cfg, {system, parts, schema, maxTokens, temperature, fast, ms, task, signal, search, urlContext});
  } finally { clearTimeout(slow); if (!auto) aiWaiting(-1); }
}
// urlContext (opt-in): the model may open the web pages named in the request (Gemini url_context, Claude web fetch, ChatGPT web search).
// Like search, it answers in plain text (JSON is parsed from it), and r.fetched lists the pages it tried: [{url, ok, status}]
const GEM_MAX_OUT = 65536;
async function geminiCall(cfg, {system, parts, schema, maxTokens, temperature, fast, ms, task, signal, search, urlContext}){
  const T = aiTask(task, fast), models = geminiOrder(cfg.model, T.tier);
  // A short text request that hasn't answered in 25 seconds is stuck (an overloaded free model), so the next model gets a turn instead of waiting minutes
  const light = !search && !urlContext && parts.every(p => p && p.text != null) && parts.reduce((n, p) => n + String(p.text).length, 0) + String(system || "").length < 40000 && maxTokens <= 16000;
  const media = parts.some(p => p && (p.file_data || p.inline_data));
  const msEach = light ? Math.min(ms, (window.__SB_TEST && window.__SB_AI_STALL) || 25000) : ms;
  // Hedging: when a model is slow, the next one starts on the same request too (two at most) and the first good answer wins,
  // so a stalled or overloaded free model costs a short wait instead of minutes, and a slow but working one isn't thrown away
  // Chat is a conversation: a second model starts after 10 seconds, not 20, so a stalled free model doesn't keep the student waiting
  const hedgeMs = (window.__SB_TEST && window.__SB_AI_HEDGE) || (light ? (task === "chat" ? 10000 : 20000) : media ? 90000 : search || urlContext ? 45000 : 60000);
  const url = m => `https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent`;
  const cool = (m, ms2) => aiMemSet(x => { x.cool = x.cool || {}; x.cool[m] = Date.now() + ms2; });
  let settled = false;
  const ctrls = new Set();
  // One model's attempt: {ok, r} on success; {err, fatal} when it fails (fatal: no other model will do better); {quiet} when it lost the race
  async function attempt(m, last){
    let thinking = true, roomy = false;
    for (let tries = 0; tries < 4; tries++) {
      const bodyFor = () => {
        // a retry after running out of room: twice the room, and less of it spent thinking
        // Gemini's Flash models write at most 65,536 tokens in one answer
        const gc = {temperature, maxOutputTokens: roomy ? Math.min(GEM_MAX_OUT, Math.max(maxTokens, maxTokens * 2)) : Math.min(GEM_MAX_OUT, maxTokens)};
        if (!search && !urlContext) { gc.responseMimeType = "application/json"; if (schema) gc.responseSchema = schema; }
        if (parts.some(p => p && p.file_data)) gc.mediaResolution = "MEDIA_RESOLUTION_LOW";
        if (thinking) gc.thinkingConfig = {thinkingLevel: roomy ? "low" : T.think};
        const body = {contents: [{role: "user", parts}], systemInstruction: {parts: [{text: system}]}, generationConfig: gc};
        if (search) body.tools = [{google_search: {}}];
        if (urlContext) body.tools = (body.tools || []).concat({url_context: {}});
        return JSON.stringify(body);
      };
      const ac = typeof AbortController === "function" ? new AbortController() : null;
      if (ac) { ctrls.add(ac); if (signal) { if (signal.aborted) ac.abort(); else signal.addEventListener("abort", () => ac.abort(), {once: true}); } }
      const t0 = Date.now();
      let res;
      try { res = await fetchT(url(m), {method: "POST", headers: {"Content-Type": "application/json", "x-goog-api-key": cfg.key}, body: bodyFor()}, last ? ms : msEach, ac ? ac.signal : signal); }
      catch (e) {
        if (signal && signal.aborted) return {err: aiErr("cancelled", "Canceled."), fatal: true};
        if (settled) return {quiet: true};
        if (e && e.name === "AbortError") { aiMemSet(x => { x.cool = x.cool || {}; x.cool[m] = Date.now() + 5 * 60000; x.slow = x.slow || {}; x.slow[m] = Date.now() + 30 * 60000; }); return {err: aiErr("slow", "The AI took too long to answer. Try again, or use fewer files.")}; }
        return {err: offlineErr("Google's AI service"), fatal: true};
      } finally { if (ac) ctrls.delete(ac); }
      if (settled) return {quiet: true};
      if (res.ok) {
        const j = await res.json().catch(() => ({}));
        const cand = j.candidates && j.candidates[0];
        if (!cand) { const br = j.promptFeedback && j.promptFeedback.blockReason; return {err: aiErr("blocked", br ? `Gemini wouldn't process this material (${String(br).toLowerCase()}).` : "The AI didn't send anything back. Try again."), fatal: true}; }
        const text = ((cand.content && cand.content.parts) || []).filter(p => !p.thought).map(p => p.text || "").join("");
        const data = aiParseJson(text);
        if (data) {
          // how long a light answer took: models that answer slowly go to the back of the line for a while
          const took = Date.now() - t0;
          aiMemSet(x => { x.good = m; if (x.cool) delete x.cool[m]; if (light) { x.slow = x.slow || {}; if (took > 25000) x.slow[m] = Date.now() + 30 * 60000; else delete x.slow[m]; } });
          const sources = search ? (((cand.groundingMetadata || {}).groundingChunks) || []).map(c => c && c.web ? {url: String(c.web.uri || ""), title: String(c.web.title || "")} : null).filter(Boolean) : undefined;
          const fetched = urlContext ? (((cand.urlContextMetadata || cand.url_context_metadata || {}).urlMetadata || (cand.urlContextMetadata || cand.url_context_metadata || {}).url_metadata) || []).map(u => { const st = String(u.urlRetrievalStatus || u.url_retrieval_status || ""); return {url: String(u.retrievedUrl || u.retrieved_url || ""), ok: /SUCCESS/.test(st), status: st.replace(/^URL_RETRIEVAL_STATUS_/, "").toLowerCase()}; }) : undefined;
          return {ok: true, r: {data, model: m, provider: "gemini", truncated: cand.finishReason === "MAX_TOKENS", sources, fetched, usage: j.usageMetadata || null}};
        }
        // Out of room with nothing usable: thinking or a stuck, repeating answer can do this even on small jobs, so retry before giving up
        if (cand.finishReason === "MAX_TOKENS") {
          if (!roomy && maxTokens < GEM_MAX_OUT) { roomy = true; continue; }
          // a video or file that ran out of room twice won't do better on another model, and each try costs a full pass over it
          return {err: aiErr("long", task === "photo" ? "Couldn't finish reading that. Try again, or use fewer photos at once." : "That was too much to make in one go. Ask for fewer cards or questions, or use fewer files."), fatal: media};
        }
        return {err: aiErr("bad", "The AI's answer came back garbled. Try again.")};
      }
      const msg = await errMsg(res);
      if (res.status === 400 && thinking && /thinking/i.test(msg)) { thinking = false; continue; }
      if (AI_PRO_MODELS.includes(m) && !last && res.status !== 401 && !/api[ _-]?key/i.test(msg)) { cool(m, 30 * 60000); return {err: aiErr("model", `The model ${m} isn't available on your key.`), weak: true}; }
      if (res.status === 401 || res.status === 403 || (res.status === 400 && /api[ _-]?key/i.test(msg))) return {err: aiErr("key", "Google didn't accept your Gemini key. Check it in Settings, then AI Features."), fatal: true};
      if (res.status === 413 || /too large|payload size|exceeds.*(size|limit)/i.test(msg)) return {err: aiErr("big", "Those files are too big to send at once. Try fewer or smaller files (PDF works best)."), fatal: true};
      if (res.status === 404 || (res.status === 400 && /model/i.test(msg) && !/token|size|large/i.test(msg))) return {err: aiErr("model", `The model ${m} isn't available on your key.`), weak: true};
      // Google's own words (and the model) go behind Details: noise to a student. daily: Google said it's the day's limit
      if (res.status === 429) { const daily = /day|daily|per ?day/i.test(msg); if (!search && !urlContext) cool(m, daily ? 6 * 3600000 : 70000); return {err: Object.assign(aiErr("limit", daily ? "You've used up today's free Gemini requests. They reset tomorrow." : "You've used up the free AI requests for now. Wait a minute and try again (if it's the daily limit, it resets tomorrow)."), {daily, detail: msg ? `Google said (${m}${search ? ", web search" : ""}): ${String(msg).replace(/\s+/g, " ").slice(0, 200)}` : ""})}; }
      // a video or file that Google's servers choke on isn't the model's fault: no bench, and Google's own words go with the error
      if (res.status >= 500) { if (!media) cool(m, 3 * 60000); return {err: Object.assign(aiErr("busy", "Google's AI is very busy right now. Try again in a minute."), {status: res.status, gmsg: String(msg || "").slice(0, 300), detail: msg ? `Google said (${m}): ${String(msg).replace(/\s+/g, " ").slice(0, 160)}` : ""})}; }
      return {err: aiErr("http", msg ? "The AI couldn't do that: " + msg.slice(0, 180) : "The AI couldn't do that right now (error " + res.status + ")."), fatal: true};
    }
    return {err: aiErr("http", "The AI couldn't do that right now.")};
  }
  return new Promise((resolve, reject) => {
    let next = 0, running = 0, hedgeT = 0, lastErr = null, limits = 0;
    const finish = (fn, v) => { if (settled) return; settled = true; clearTimeout(hedgeT); ctrls.forEach(c => { try { c.abort(); } catch (e) {} }); fn(v); };
    const launch = () => {
      if (settled || next >= models.length) return false;
      const m = models[next], last = next === models.length - 1; next++; running++;
      clearTimeout(hedgeT);
      if (!last) hedgeT = setTimeout(() => { if (!settled && running < 2) launch(); }, hedgeMs);
      attempt(m, last).then(o => {
        running--;
        if (settled || o.quiet) return;
        if (o.ok) { finish(resolve, o.r); return; }
        if (o.fatal) { finish(reject, o.err); return; }
        // a second model out of free requests too: it's the key's quota, so the rest won't do better (and each try uses it up further)
        if (o.err && o.err.code === "limit" && ++limits >= 2) { finish(reject, o.err); return; }
        // the first real reason is the one worth showing (a missing model is only a reason when nothing else went wrong)
        if (!lastErr || (lastErr.code === "model" && !o.weak)) lastErr = o.err;
        if (!launch() && running === 0) finish(reject, lastErr || aiErr("http", "The AI couldn't do that right now."));
      }, e => { running--; if (!settled && running === 0 && !launch()) finish(reject, e); });
      return true;
    };
    launch();
  });
}
// Studyboard AI Pro (AI_PRO)
// (a Gemini key is suggested only to adults: Google's Gemini API terms are 18 and older; others are pointed to the free AI on
// their computer, or another way to do it)
const AI_PRO_KID = {
  used_up: {title: "You've Used Your Studyboard AI Pro for Now", body: "Studyboard AI Pro comes back as your recent use rolls off. Until then, the free AI on your computer keeps working.", err: "You've used this month's Studyboard AI Pro. The free AI on your computer keeps going until it resets."},
  today: {title: "You've Used Today's Studyboard AI Pro", body: "Studyboard AI Pro has a daily share so your allowance lasts. It's back tomorrow, and the free AI on your computer works in the meantime.", err: "That's today's Studyboard AI Pro. More tomorrow; the free AI on your computer works meanwhile."},
  files: {title: "Videos Can't Be Watched Here", body: "Studyboard AI Pro reads text, photos and PDFs, but not videos. Paste the video's transcript instead, and it makes notes and cards from that.", err: "Videos can't be watched here. Paste the video's transcript instead."},
  search: {title: "Web Lookups Use Wikipedia Here", body: "Searching the whole web isn't available with this AI, so Studyboard looks things up on Wikipedia instead.", err: "Searching the whole web isn't available here."},
  too_long: {title: "That's Too Much in One Go", body: "Studyboard AI Pro handles up to about 250 pages of text at once. Use fewer or shorter files.", err: "That's too much for one go. Use fewer or shorter files."}
};
const aiProWords = () => aiProTrial() ? AI_TRIAL_WORDS : typeof aiAdult === "function" && aiAdult() ? AI_PRO_WORDS : AI_PRO_KID;
// The free weeks' taste of Studyboard AI: when it runs out, the way on is Pro (the on-device AI or a key still work as before)
const AI_TRIAL_WORDS = {
  today: {title: "That's Today's Free AI", body: "Your free weeks include a little Studyboard AI Pro each day, and today's is used. More comes tomorrow, or get Pro for much more every day.", err: "That's today's free AI. More tomorrow, or get Pro.", pro: true},
  used_up: {title: "You've Used Your Free Weeks' AI", body: "That's all the Studyboard AI Pro your free weeks include. Pro gives you much more every day, and everything else in Studyboard keeps working.", err: "That's your free weeks' AI. Get Pro for much more.", pro: true},
  device: {title: "This Device's Free AI Is Used", body: "Each device gets one free weeks' worth of Studyboard AI Pro, and this one has had its share. Pro gives you much more every day.", err: "This device's free AI is used. Get Pro for much more.", pro: true},
  pool: {title: "The Free AI Is Taking a Break", body: "So many students are trying Studyboard AI Pro that the free weeks' share is used for now. It's back soon, and Pro always has it.", err: "The free AI is taking a break. Pro always has it.", pro: true},
  too_long: {title: "That's Too Much in One Go", body: "Studyboard AI Pro handles up to about 250 pages of text at once. Use fewer or shorter files.", err: "That's too much for one go. Use fewer or shorter files."}
};
const AI_PRO_WORDS = {
  used_up: {title: "You've Used Your Studyboard AI Pro for Now", body: "Studyboard AI Pro comes back as your recent use rolls off. Until then, AI keeps working with your own free Google Gemini key, which takes about a minute to set up.", err: "You've used this month's Studyboard AI Pro. Add your free Gemini key to keep going, or wait for it to reset."},
  today: {title: "You've Used Today's Studyboard AI Pro", body: "Studyboard AI Pro has a daily share so your allowance lasts. It's back tomorrow. Your own free Google Gemini key works right away, if you'd like to keep going today.", err: "That's today's Studyboard AI Pro. More tomorrow, or add your free Gemini key."},
  files: {title: "This Needs a Gemini Key", body: "Studyboard AI Pro reads text, photos and PDFs. Videos need Google's Gemini, the only AI that can watch them. A free Gemini key takes about a minute to set up.", err: "Videos need a free Gemini key."},
  search: {title: "This Needs Your Own Key", body: "Looking things up on the web needs your own free Google Gemini key, which takes about a minute.", err: "This needs your own free Gemini key."},
  too_long: {title: "That's Too Much in One Go", body: "Studyboard AI Pro handles up to about 250 pages of text at once. Use fewer or shorter files, or add your own free Google Gemini key for very big jobs.", err: "That's too much for one go. Use fewer or shorter files."}
};
// own: the student's own Claude key in Studyboard AI Pro Mode (the same job, run on this device), otherwise the built-in AI
const AI_OWN_WORDS_PRO = {
  used_up: {title: "Your Own Key's Limit Is Reached", body: "Studyboard AI Pro keeps your own key to the same limits as Studyboard AI Pro (over the last 7 days, and each month), so AI pauses until it resets. Choose another model in Settings, AI Features to keep going.", err: "Your own key's Studyboard AI Pro limit for this month is reached."},
  today: {title: "That's Today's Limit on Your Own Key", body: "Studyboard AI Pro keeps your own key to its daily limit. It's back tomorrow, or choose another model in Settings, AI Features.", err: "That's today's Studyboard AI Pro limit on your own key. More tomorrow."}
};
const aiOwnWords = () => aiProUser() ? AI_OWN_WORDS_PRO : AI_OWN_WORDS;
const AI_OWN_WORDS = {
  used_up: {title: "Your Claude Key's Limit Is Reached", body: "Studyboard AI Pro Mode keeps your Claude key to the same limits as Studyboard AI Pro, so AI pauses until it resets. Choose another Claude model in Settings, AI Features to keep going without the limit.", err: "Your Claude key's Studyboard AI Pro Mode limit for this month is reached."},
  today: {title: "That's Today's Limit on Your Claude Key", body: "Studyboard AI Pro Mode keeps your Claude key to the same daily limit as Studyboard AI Pro. It's back tomorrow, or choose another Claude model in Settings, AI Features.", err: "That's today's Studyboard AI Pro Mode limit on your Claude key. More tomorrow."}
};
// A request the student made that meets "too many at once" waits a moment and tries again (up to 3 times) instead of failing
async function proCall(o){
  // one request id for this job and its retries (Starter AI: the server runs one job at a time for an id, so nothing is charged twice)
  o = Object.assign({}, o, {rq: o.rq || (() => { try { return crypto.randomUUID().replace(/-/g, ""); } catch (e) { return Date.now().toString(36) + Math.random().toString(36).slice(2, 12); } })()});
  for (let i = 0; ; i++) {
    try { return await proCallOnce(o); }
    catch(e) {
      if (!(e && e.rate) || o.auto || i >= 3 || (o.signal && o.signal.aborted)) throw e;
      await new Promise(r => setTimeout(r, 2500 * (i + 1)));
    }
  }
}
// quiet: an optional step (the mock exam's plan): when it can't run, no limit or upgrade prompts, just the error (too_long carries tokens and max)
async function proCallOnce({system, parts, schema, ms, task, signal, auto, search, urlContext, own, hasBackup, starter, rq, quiet}){
  const content = claudeBlocks(parts), job = {task, system, content, schema: schema ? toJsonSchema(schema) : null, search: !!search, urlContext: !!urlContext, auto: !!auto};
  let res, j;
  if (own) {
    let r;
    try { r = await SBPOLICY.runJob(job, {meter: ownMeter(), lim: ownLimits(), claude: ownClaude(own, signal, Math.min(ms, 180000))}); }
    catch(e) { if (signal && signal.aborted) throw aiErr("cancelled", "Canceled."); throw offlineErr("Anthropic"); }
    if (signal && signal.aborted) throw aiErr("cancelled", "Canceled.");
    res = {status: r.status, ok: r.status === 200}; j = r.body || {};
    if (j.error === "key") throw aiErr("key", "Anthropic didn't accept your Claude key. Check it in Settings, then AI Features.");
    if (r.status === 503 && j.error === "ai_failed") throw offlineErr("Anthropic");
  } else {
    const tok = await aiSessionToken();
    if (!tok) throw aiErr("nokey", "Sign in again to use Studyboard AI Pro.");
    const send = async human => {
      const att = window.SBATTEST ? await SBATTEST.header().catch(() => ({})) : {};
      try { res = await fetchT(`${AI_PRO}/v1/ai`, {method: "POST", headers: Object.assign({"Content-Type": "application/json"}, aiProHeaders(tok), att, starter ? Object.assign(aiStarterHeaders(starter), rq ? {"X-Studyboard-Request": rq} : {}) : {}, human ? {"X-Studyboard-Human": human} : {}), body: JSON.stringify(job)}, Math.min(ms, 180000), signal); }
      catch(e) {
        if (signal && signal.aborted) throw aiErr("cancelled", "Canceled.");
        if (e && e.name === "AbortError") throw aiErr("slow", "The AI took too long to answer. Try again.");
        throw offlineErr("Studyboard AI Pro");
      }
      j = await res.json().catch(() => ({}));
    };
    await send("");
    // The app check (01-attest.js): a session the server didn't take is renewed once; refused again, the student is told why
    if (res.status === 403 && j.error === "attest" && window.SBATTEST) {
      await SBATTEST.renew().catch(() => {});
      await send("");
      if (res.status === 403 && j.error === "attest") throw aiErr("attest", SBATTEST.note(j.reason));
    }
    // The free weeks: once a day the AI server asks for proof of a real person (Cloudflare Turnstile, invisible); then it's sent again
    if (res.status === 403 && j.error === "human") {
      const h = await aiHumanToken(signal);
      if (!h) throw aiErr("human", "Couldn't check the connection for the free AI. Check your internet and try again.");
      await send(h);
      if (res.status === 403 && j.error === "human") throw aiErr("human", "Couldn't check the connection for the free AI. Try again in a minute.");
    }
    // (a background job turned away for the day doesn't mark the student's own day as used: what they ask may still fit)
    aiProSet(auto && j.error === "today" ? Object.assign({}, j, {error: ""}) : j);
  }
  if (res.ok && j.data && typeof j.data === "object") {
    if (!auto && !own) { try { if (window.SBGS) SBGS.mark("p_ai"); } catch(e) {} }
    if (j.soft && !own && !(aiProGet() || {}).softTold) { try { const t = aiProGet(); t.softTold = true; localStorage.setItem(AI_PRO_LS, JSON.stringify(t)); } catch(e) {} if (!auto) setTimeout(() => toast("You've used most of your Studyboard AI Pro for now. Everyday jobs now think a little less so the rest lasts."), 600); }
    return {data: j.data, model: own ? aiModelName("anthropic", "studyboard") : "Studyboard AI Pro", provider: own ? "anthropic" : "studyboard", truncated: !!j.truncated};
  }
  // Starter AI turned this job away (this week's share, all of it, a saved share, the 2 months over, this device, the pool): the
  // student's own key or this device's AI takes over when there is one (aiCall), otherwise the limit moment (01-ai-starter.js)
  if (starter && !own && (res.status === 402 || res.status === 413 || j.starter || (res.status === 403 && j.error === "not_pro" && j.on))) {
    // not_pro here: Starter AI doesn't run this job (an AI server older than the app): nothing is used up, nothing to offer
    const sw = j.starter || (["week", "used_up", "reserve", "ended", "device", "pool", "runs", "everyday"].includes(j.error) ? j.error : j.error === "not_pro" ? "task" : j.error === "today" ? "week" : res.status === 413 ? "too_long" : "used_up");
    const W = aiStarterWords()[sw] || aiStarterWords().used_up;
    // chat and everyday AI (the free weeks only): whatever the reason, it's done for now; the student's own key or this device's
    // AI takes over (aiCall), and a short note says so once. The Pro tools' offers are only for the Pro tools.
    if (starter.tool === "everyday" && sw !== "too_long") {
      const s = aiStarter(); if (s) { s.everydayLeft = 0; if (sw === "task") s.freeWeeks = false; try { const t = aiProGet(); t.st = s; localStorage.setItem(AI_PRO_LS, JSON.stringify(t)); } catch(e) {} }
      const quiet = !!aiProBackup(aiHeldKeys()) || aiDevReady() || (typeof devUsable === "function" && devUsable());
      if (!auto) { try { aiStarterEverydayOut(quiet); } catch(e) {} }
      try { scheduleRender(); } catch(e) {}
      throw Object.assign(aiErr("limit", aiStarterWords().everyday.err), {starter: sw});
    }
    if (sw !== "too_long" && sw !== "runs" && sw !== "task") { const s = aiStarter(); if (s) { if (sw === "week") s.weekLeft = 0; else if (sw === "reserve") s[(starter.tool === "paper" ? "paper" : "exam") + "Left"] = 0; else if (sw === "ended") s.ended = true; else if (sw === "used_up") s.sharedLeft = 0; else if (sw === "everyday") s.everydayLeft = 0; try { const t = aiProGet(); t.st = s; localStorage.setItem(AI_PRO_LS, JSON.stringify(t)); } catch(e) {} } }
    const quiet = !!aiProBackup(aiHeldKeys()) || aiDevReady() || (typeof devUsable === "function" && devUsable());
    if (!auto && sw !== "too_long" && sw !== "runs" && sw !== "task") aiStarterOut(sw, quiet);
    try { scheduleRender(); } catch(e) {}
    throw Object.assign(aiErr(sw === "too_long" ? "pro-too_long" : "limit", sw === "task" ? "Your free AI for Pro tools doesn't cover this yet." : W.err), {starter: sw});
  }
  const why = res.status === 413 ? "too_long" : aiProWords()[j.error] && j.error !== "files" && j.error !== "search" ? j.error : "";
  const out = why === "used_up" || why === "today" || why === "device" || why === "pool";
  // Out of allowance with the student's own key to fall back on: no message, the job just moves to their key
  // the free weeks: the first time it runs out, the friendly popup (trialOutPop); every time after, only a note at the bottom
  if (why && quiet) throw Object.assign(aiErr(out ? "limit" : "pro-" + why, (own && aiOwnWords()[why] || aiProWords()[why]).err), {out: out && !own, tokens: j.tokens, max: j.max});
  if (why) { if (!auto && !(out && hasBackup)) { if (!own && out && aiProTrial()) { if (!(why !== "pool" && trialOutPop(why))) trialOutNote(why); } else aiProPrompt(why, !!own); } try { scheduleRender(); } catch(e) {} throw Object.assign(aiErr(out ? "limit" : "pro-" + why, (own && aiOwnWords()[why] || aiProWords()[why]).err), {out: out && !own}); }
  if (j.error === "not_pro" || j.error === "off" || j.error === "unconfirmed") { if (!(j.on && j.tier === "starter")) aiProSet({on: false}); try { scheduleRender(); } catch(e) {} throw aiErr("nokey", j.error === "unconfirmed" ? "Confirm your email to use Studyboard AI Pro." : "Studyboard AI Pro comes with Pro. Add your own free Gemini key in Settings to use AI without it."); }
  if (res.status === 429 && j.error === "paused") throw Object.assign(aiErr("limit", "Studyboard AI is paused on this account for an hour or two, after several requests in a row that it couldn't answer. Try again later."), {rate: true});
  if (res.status === 409 && j.error === "dup") throw aiErr("busy", "That one is still running. Give it a moment.");
  if (res.status === 401) throw aiErr("nokey", "Sign in again to use Studyboard AI Pro.");
  if (res.status === 429) throw Object.assign(aiErr("limit", "Studyboard AI Pro is handling a few requests already. Try again in a minute."), {rate: true});
  if (j.error === "refused") throw aiErr("blocked", "The AI wouldn't help with this one. Try asking another way.");
  if (res.status === 502) throw aiErr("bad", "The AI's answer came back garbled. Try again.");
  if (res.status === 400) throw aiErr("bad", "The AI couldn't read that. Try again, or with a different file.");
  throw aiErr("busy", "Studyboard AI Pro is very busy right now. Try again in a minute.");
}
// Speech to text for lecture recordings (Whisper on Cloudflare), for Pro students on Studyboard AI Pro
// out (optional): gets out.segs, Whisper's timings ([[start seconds, text], ...], the texts joined by spaces make the text)
async function proTranscribe(blob, signal, ms, out){
  const tok = await aiSessionToken();
  if (!tok) throw aiErr("nokey", "Sign in again to use Studyboard AI Pro.");
  const type = String(blob.type || "audio/webm").split(";")[0] || "audio/webm";
  let res;
  try { res = await fetchT(`${AI_PRO}/v1/transcribe`, {method: "POST", headers: {"Content-Type": /^(audio|video)\//.test(type) ? type : "audio/webm", Authorization: "Bearer " + tok}, body: blob}, ms || 120000, signal); }
  catch(e) { if (signal && signal.aborted) throw aiErr("cancelled", "Canceled."); if (e && e.name === "AbortError") throw aiErr("slow", "The AI took too long on part of the recording."); throw offlineErr("Studyboard AI Pro"); }
  const j = await res.json().catch(() => ({}));
  aiProSet(j);
  if (res.ok && typeof j.text === "string") {
    if (out && Array.isArray(j.segs)) out.segs = j.segs.filter(x => Array.isArray(x) && Number.isFinite(Number(x[0])) && typeof x[1] === "string" && x[1].trim()).map(x => [Number(x[0]), x[1].trim()]);
    return j.text;
  }
  if (j.error === "used_up" || j.error === "today") { aiProPrompt(j.error); throw aiErr("limit", aiProWords()[j.error].err); }
  if (res.status === 413) throw aiErr("long", "That part of the recording is too big. Split the recording into shorter parts.");
  if (res.status === 429) throw aiErr("limit", "Studyboard AI Pro is handling a few requests already. Try again in a minute.");
  throw aiErr("busy", "Couldn't transcribe that part right now. Try again in a minute.");
}
// Search by meaning on Studyboard AI Pro: texts in, vectors out (one batch of up to 100)
async function proEmbed(texts, isQuery){
  const tok = await aiSessionToken();
  if (!tok) throw aiErr("nokey", "Sign in again to use Studyboard AI Pro.");
  let res;
  try { res = await fetchT(`${AI_PRO}/v1/embed`, {method: "POST", headers: {"Content-Type": "application/json", Authorization: "Bearer " + tok}, body: JSON.stringify({texts: texts.map(t => String(t || " ").slice(0, 8000) || " ")})}, isQuery ? 20000 : 60000); }
  catch(e) { throw offlineErr("Studyboard AI Pro"); }
  const j = await res.json().catch(() => ({}));
  aiProSet(j);
  if (res.ok && Array.isArray(j.vectors)) return j.vectors;
  if (res.status === 429 || j.error === "used_up" || j.error === "today") throw aiErr("limit", "Search by meaning is resting for now. It picks up again later.");
  throw aiErr("busy", "Studyboard AI Pro is very busy right now. Try again in a minute.");
}
// A YouTube video's transcript and on-screen text, from Studyboard AI Pro (Google's Gemini watches it on the server)
const aiProYoutube = () => { try { return aiCfg().provider === "studyboard" && !!(aiProGet() || {}).youtube; } catch(e) { return false; } };
async function proYoutube(url, signal){
  const tok = await aiSessionToken();
  if (!tok) throw aiErr("nokey", "Sign in again to use Studyboard AI Pro.");
  let res;
  try { res = await fetchT(`${AI_PRO}/v1/youtube`, {method: "POST", headers: {"Content-Type": "application/json", Authorization: "Bearer " + tok}, body: JSON.stringify({url})}, 300000, signal); }
  catch(e) { if (signal && signal.aborted) throw aiErr("cancelled", "Canceled."); if (e && e.name === "AbortError") throw aiErr("slow", "Watching the video took too long. Try a shorter one."); throw offlineErr("Studyboard AI Pro"); }
  const j = await res.json().catch(() => ({}));
  aiProSet(j);
  if (res.ok && typeof j.transcript === "string" && j.transcript) return j;
  if (j.error === "used_up" || j.error === "today") { aiProPrompt(j.error); throw aiErr("limit", aiProWords()[j.error].err); }
  if (j.error === "video_limit") throw aiErr("video_limit", `You've used this month's ${j.youtubeMonthly || ""} YouTube videos with Studyboard AI Pro.${(n => ` More on ${new Date(n).toLocaleDateString(undefined, {month: "long", day: "numeric", timeZone: "UTC"})}.`)(SBPOLICY.nextMonth(Date.now()))} Paste the video's transcript instead (on YouTube, open the description and choose Show Transcript), or add your own free Gemini key.`.replace("month's  ", "month's "));
  if (j.error === "video") throw aiErr("video", "That video couldn't be watched. It may be private, unlisted, age-restricted, members-only or removed.");
  if (res.status === 429) throw aiErr("limit", "Studyboard AI Pro is handling a few requests already. Try again in a minute.");
  throw aiErr("busy", "Studyboard AI Pro couldn't watch that video right now. Try again in a minute.");
}
const aiProAudio = () => { try { return aiCfg().provider === "studyboard" && !!(aiProGet() || {}).transcribe; } catch(e) { return false; } };
// Why Studyboard AI Pro stopped, with the way on
let aiProAsking = null;
/* The first time the free weeks' Studyboard AI Pro runs out (today's share, or all of it): one friendly popup, once per account
   on this device, with the two ways to keep going: Pro (about 40 times as much, from now), or the free AI that runs on this computer (16GB or 8GB, whichever it can run; not on phones), which then takes
   over whenever Studyboard AI Pro is used up (aiCfg). Later times: the short note (aiProPrompt). Not for "pool" (the shared
   ceiling: not the student's doing). Returns true when it showed. */
const AI_TRIAL_OUT = "studyboard:trialOutSeen";
function trialOutPop(why){
  if (aiProAsking || typeof qodPop !== "function" || !sbUser) return false;
  try { const s = JSON.parse(localStorage.getItem(AI_TRIAL_OUT) || "{}"); if (s[sbUser.id]) return false; s[sbUser.id] = Date.now(); localStorage.setItem(AI_TRIAL_OUT, JSON.stringify(s)); } catch (e) { return false; }
  let w = null; try { aiReadyWhich.again = aiReadyWhich.end = true; w = aiReadyWhich(); } catch (e) {} finally { aiReadyWhich.again = aiReadyWhich.end = false; }
  const today = why === "today", gb = w ? (w.kind === "e4b" ? "16GB" : "8GB") : "";
  const x = AI_PRO_X;
  qodPop(`<div class="qod-eyebrow">Studyboard AI Pro</div><h2 id="qodT">${today ? "That's Today's Free AI" : "You've Used Your Free Weeks' AI"}</h2>
    <p class="te-lead">${today ? "You've used today's share of Studyboard AI Pro. More comes tomorrow." : "You've used all the Studyboard AI Pro your free weeks include."} If you'd like to keep going${today ? " today" : ""}:</p>
    <div class="to-opts">
      <button type="button" class="to-opt pro" data-qod-close data-to="pro"><span class="to-ic">${'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z"/></svg>'}</span><span class="to-t"><b>Get Pro</b><span>About <b>${x}x</b> as much Studyboard AI Pro every week, on any device, starting right away.</span></span></button>
      ${w ? `<button type="button" class="to-opt" data-qod-close data-to="dev"><span class="to-ic dev">${'<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/></svg>'}</span><span class="to-t"><b>Studyboard AI Free ${esc(gb)}</b><span>Download it to run on this computer, free and private. ${w.gb ? `About ${esc(w.gb)} GB, ready in a few minutes on Wi-Fi.` : "Ready in a few minutes."}</span></span></button>` : ""}
    </div>
    <div class="qod-foot"><button type="button" class="btn" data-qod-close data-to="no">${today ? "Wait for Tomorrow" : "Not Now"}</button></div>`, "reward te-pop to-pop qod-plain");
  const pop = document.getElementById("qod"); if (!pop) return true;
  try { const q = pop.querySelector(".qod"); q.tabIndex = -1; q.focus({preventScroll: true}); } catch (e) {}
  pop.addEventListener("click", ev => {
    const b = ev.target.closest && ev.target.closest("[data-to]"); if (!b) return;
    const t = b.dataset.to;
    if (t === "pro") setTimeout(() => { try { PLAN.openSheetPick("Pro gives you about " + x + "x as much Studyboard AI Pro every week.", "yearly"); } catch (e) {} }, 280);
    if (t === "dev" && w) { try { devLs.set(AI_READY_ASKED, "1"); aiReadyStart(w); toast(`Studyboard AI Free ${gb} is downloading in the background. Once it's ready, it takes over when your free Studyboard AI Pro runs out.`); } catch (e) {} }
  });
  return true;
}
function trialOutNote(why){
  const W = AI_TRIAL_WORDS[why] || AI_TRIAL_WORDS.today;
  try { toast(W.err, null, {label: "See Pro", fn: () => { try { PLAN.openSheetPick("Pro gives you about " + (AI_PRO_X) + "x as much Studyboard AI Pro every week.", "yearly"); } catch (e) {} }}); } catch (e) {}
}
if (window.__SB_TEST) window.__SB_TRIALNOTE = why => { trialOutNote(why); };
function aiProPrompt(why, own){
  const W = (own && aiOwnWords()[why]) || aiProWords()[why]; if (!W || aiProAsking) return;
  const d = document.createElement("dialog"); d.className = "ai-consent"; d.setAttribute("aria-labelledby", "aiProTitle");
  const when = why === "used_up" ? (own ? (r => { try { return new Date(r).toLocaleDateString(undefined, {month: "long", day: "numeric", timeZone: "UTC"}); } catch(e) { return ""; } })(ownView().resets) : aiProResets()) : "";
  d.innerHTML = `<div class="sheet"><div class="sheet-head"><h2 id="aiProTitle">${esc(W.title)}</h2></div>
    <div class="sheet-body"><p style="margin:0">${esc(W.body)}</p>${when ? `<p class="mini" style="margin:0">More of your Studyboard AI Pro comes back on ${esc(when)}.</p>` : ""}</div>
    <div class="sheet-foot"><span class="spacer"></span><button type="button" class="btn" data-no>Not Now</button><button type="button" class="btn primary" data-yes>${W.pro ? "See Pro" : own || !aiAdult() ? "AI Settings" : "Add My Free Gemini Key"}</button></div></div>`;
  const finish = go => { aiProAsking = null; try { d.close(); } catch(e) {} d.remove(); if (!go) return;
    // the free weeks: the way on is Pro
    if (W.pro) { try { if (typeof PLAN !== "undefined" && PLAN) PLAN.openSheet("Pro gives you much more Studyboard AI Pro, every day."); } catch(e) {} return; }
    aiSetupSheet(true); if (!own && aiAdult()) try { window.open("https://aistudio.google.com/apikey", "_blank", "noopener"); } catch(e) {} };
  d.addEventListener("cancel", e => { e.preventDefault(); finish(false); });
  d.querySelector("[data-yes]").addEventListener("click", () => finish(true));
  d.querySelector("[data-no]").addEventListener("click", () => finish(false));
  aiProAsking = d;
  document.body.appendChild(d); d.showModal();
}
function claudeBlocks(parts){
  return parts.map(p => {
    if (p.text != null) return {type: "text", text: p.text};
    const d = p.inline_data || {};
    if (d.mime_type === "application/pdf") return {type: "document", source: {type: "base64", media_type: "application/pdf", data: d.data}};
    if (/^image\/(png|jpeg|gif|webp)$/.test(d.mime_type)) return {type: "image", source: {type: "base64", media_type: d.mime_type, data: d.data}};
    throw aiErr("type", aiClaudeName() + " can't read HEIC photos. Save the photo as JPG or PNG, or switch to Gemini.");
  });
}
function openaiContent(parts){
  let n = 0;
  return parts.map(p => {
    if (p.text != null) return {type: "input_text", text: p.text};
    const d = p.inline_data || {};
    if (d.mime_type === "application/pdf") return {type: "input_file", filename: `file${++n}.pdf`, file_data: `data:application/pdf;base64,${d.data}`};
    if (/^image\/(png|jpeg|gif|webp)$/.test(d.mime_type)) return {type: "input_image", image_url: `data:${d.mime_type};base64,${d.data}`};
    throw aiErr("type", "ChatGPT can't read HEIC photos. Save the photo as JPG or PNG, or switch to Gemini.");
  });
}
async function openaiCall(cfg, {system, parts, schema, maxTokens, ms, signal, search, urlContext}){
  const body = {model: cfg.model, instructions: system, input: [{role: "user", content: openaiContent(parts)}], max_output_tokens: Math.max(1024, maxTokens), store: false};
  if (schema && !search && !urlContext) body.text = {format: {type: "json_schema", name: "answer", schema: toJsonSchema(schema), strict: false}};
  if (search || urlContext) body.tools = [{type: "web_search"}];
  for (let attempt = 0; attempt < 2; attempt++) {
    let res;
    try { res = await fetchT("https://api.openai.com/v1/responses", {method: "POST", headers: {"Content-Type": "application/json", "Authorization": "Bearer " + cfg.key}, body: JSON.stringify(body)}, ms, signal); }
    catch(e) { if (signal && signal.aborted) throw aiErr("cancelled", "Canceled."); if (e && e.name === "AbortError") throw aiErr("slow", "ChatGPT took too long to answer. Try again, or use fewer files."); throw offlineErr("OpenAI"); }
    if (res.ok) {
      const j = await res.json().catch(() => ({}));
      const text = j.output_text || (j.output || []).filter(o => o.type === "message").flatMap(o => o.content || []).filter(c => c.type === "output_text").map(c => c.text).join("");
      const data = aiParseJson(text);
      if (data) {
        const sources = search ? (j.output || []).filter(o => o.type === "message").flatMap(o => o.content || []).flatMap(c => c.annotations || []).filter(a => a && a.type === "url_citation" && a.url).map(a => ({url: String(a.url), title: String(a.title || "")})) : undefined;
        return {data, model: cfg.model, provider: "openai", truncated: j.status === "incomplete", sources};
      }
      if (j.status === "incomplete") throw aiErr("long", "That was too much to make in one go. Ask for fewer cards or questions, or use fewer files.");
      throw aiErr("bad", "ChatGPT's answer came back garbled. Try again.");
    }
    const msg = await errMsg(res);
    if (res.status === 401 || res.status === 403) throw aiErr("key", "OpenAI didn't accept your key. Check it in Settings, then AI Features.");
    if (/quota|billing|insufficient/i.test(msg)) throw aiErr("credit", "Your OpenAI account is out of credit. Add credit on the OpenAI platform, or switch back to free Gemini.");
    if (res.status === 404 || /model/i.test(msg) && res.status === 400) throw aiErr("model", `The model ${cfg.model} isn't available on your OpenAI account.`);
    if (res.status === 429) throw aiErr("limit", "Your OpenAI account's rate limit was reached. Wait a minute and try again.");
    if (res.status >= 500 && attempt === 0) { await sleep(1500); continue; }
    if (res.status >= 500) throw aiErr("busy", "ChatGPT is very busy right now. Try again in a minute.");
    throw aiErr("http", msg ? "ChatGPT couldn't do that: " + msg.slice(0, 180) : "ChatGPT couldn't do that right now (error " + res.status + ").");
  }
}
// The model picker shown in every AI sheet
function aiModelBar(){
  const c = aiCfg();
  // The AI on this computer: no menu (there's nothing to pick), just what it is, and where to add a model of their own
  if (c.provider === "device") return `<div class="ai-model-bar">${AI_ICON}<span class="mini">${esc(devLabel())}, runs on your computer</span><button type="button" class="link-btn" data-act="ai-setup">Add Models</button></div>`;
  if (c.provider === "studyboard") { const t = aiProGet() || {}; return `<label class="ai-model-bar">${AI_ICON}<span class="mini">Studyboard AI Pro${t.usedPct ? `: ${t.usedPct}% used, last 7 days` : ""}</span><button type="button" class="link-btn" data-act="ai-setup">Settings</button></label>`; }
  const groups = aiModelOpts(c.keys, `${c.provider}|${c.model}`, (p, P) => p === c.provider && !P.models.some(x => x[0] === c.model) ? `<option value="${p}|${esc(c.model)}" selected>${esc(aiModelName(p, c.model))}</option>` : "");
  return `<label class="ai-model-bar">${AI_ICON}<span class="mini">Model</span><select data-ai-model aria-label="AI model">${groups}</select><button type="button" class="link-btn" data-act="ai-setup">Add Models</button></label>`;
}
document.addEventListener("change", e => {
  const s = e.target.closest && e.target.closest("[data-ai-model]"); if (!s) return;
  const [p, m] = s.value.split("|"); aiSaveCfg({provider: p, model: m});
  const ast = autoState();
  toast(`Using ${aiModelName(p, m)}${AI_PROVIDERS[p].models.some(x => x[0] === m && x[2] === "paid") ? ". This one is billed to your account." : ""}${ast.reason === "confirm" ? " Automatic AI is paused until you confirm paid use in Settings." : ""}`);
  scheduleRender();
});

/* Reading files for the AI */
function bytesToB64(u8){ let s = ""; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); }
const xmlDecode = s => s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#(\d+);/g, (m, n) => String.fromCharCode(Number(n))).replace(/&#x([0-9a-f]+);/gi, (m, n) => String.fromCharCode(parseInt(n, 16))).replace(/&amp;/g, "&");
// Reading a PowerPoint or Word file is limited so a booby-trapped file
const ZIP_MAX_IN = 60 * 1024 * 1024, ZIP_MAX_ENTRIES = 5000, ZIP_MAX_OUT = 40 * 1024 * 1024;
async function inflateBytes(data, max){
  const rd = new Blob([data]).stream().pipeThrough(new DecompressionStream("deflate-raw")).getReader(), parts = []; let n = 0;
  for (;;) {
    const {done, value} = await rd.read(); if (done) break;
    n += value.length;
    if (n > max) { try { await rd.cancel(); } catch(e) {} throw aiErr("big", "That file unpacks to far more than a normal document. Studyboard won't open it."); }
    parts.push(value);
  }
  return new Uint8Array(await new Blob(parts).arrayBuffer());
}
// The parts of a zip whose names want() accepts, as bytes
async function unzipBytes(src, want, opts){
  opts = opts || {};
  const max = opts.max || ZIP_MAX_OUT, blob = src instanceof Blob ? src : new Blob([src]), size = blob.size;
  const read = async (a, b) => new Uint8Array(await blob.slice(a, b).arrayBuffer());
  const tail = await read(Math.max(0, size - 65557), size), tv = new DataView(tail.buffer);
  let eocd = -1;
  for (let i = tail.length - 22; i >= 0; i--) if (tv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
  if (eocd < 0) throw new Error("not a zip");
  const n = Math.min(tv.getUint16(eocd + 10, true), opts.entries || ZIP_MAX_ENTRIES), cdLen = tv.getUint32(eocd + 12, true), cdOff = tv.getUint32(eocd + 16, true);
  if (cdOff + cdLen > size) throw new Error("not a zip");
  const u = await read(cdOff, cdOff + cdLen), dv = new DataView(u.buffer), dec = new TextDecoder(), out = {};
  for (let k = 0, p = 0; k < n && p + 46 <= u.length; k++) {
    if (dv.getUint32(p, true) !== 0x02014b50) break;
    const flags = dv.getUint16(p + 8, true), method = dv.getUint16(p + 10, true), csize = dv.getUint32(p + 20, true), usize = dv.getUint32(p + 24, true);
    const nl = dv.getUint16(p + 28, true), xl = dv.getUint16(p + 30, true), cl = dv.getUint16(p + 32, true), off = dv.getUint32(p + 42, true);
    const name = dec.decode(u.subarray(p + 46, p + 46 + nl)); p += 46 + nl + xl + cl;
    if (!want(name) || (flags & 1)) continue;
    if (usize > max || (method === 0 && csize > max)) { if (Array.isArray(opts.big)) opts.big.push(name); continue; }
    if (off + 30 > size) continue;
    const lh = await read(off, off + 30), lv = new DataView(lh.buffer);
    if (lv.getUint32(0, true) !== 0x04034b50) continue;
    const start = off + 30 + lv.getUint16(26, true) + lv.getUint16(28, true);
    if (start + csize > size) continue;
    if (method === 0) out[name] = await read(start, start + csize);
    else if (method === 8 && typeof DecompressionStream === "function") out[name] = await inflateBytes(await read(start, start + csize), max);
  }
  return out;
}
async function unzipText(buf, want){
  if (buf.byteLength > ZIP_MAX_IN) throw aiErr("big", "That file is too big to read here. Export it as a PDF instead.");
  const raw = await unzipBytes(buf, want), dec = new TextDecoder(), out = {};
  Object.keys(raw).forEach(k => { out[k] = dec.decode(raw[k]); });
  return out;
}
// Each paragraph's text. A tab, a line break and Word's non-breaking hyphen are elements of their own between the pieces of text: left out,
// "Oct 20<tab>25%" would read "Oct 2025%". (A tab stop in a paragraph's settings, <w:tab w:val=...>, isn't one.)
const paraText = (xml, pTag, tTag) => xml.split(new RegExp(`</${pTag}>`)).map(p => (p.match(new RegExp(`<${tTag}(?: [^>]*)?>[^<]*</${tTag}>|<w:tab\\s*/>|<w:ptab [^>]*/>|<w:noBreakHyphen\\s*/>|<(?:w:br|w:cr|a:br)(?: [^>]*)?/?>`, "g")) || [])
  .map(t => /^<w:p?tab/.test(t) ? "\t" : /^<w:noBreak/.test(t) ? "-" : /^<(?:w:br|w:cr|a:br)/.test(t) ? "\n" : xmlDecode(t.replace(/<[^>]+>/g, ""))).join("")).map(s => s.trim()).filter(Boolean);
// A deck's slides, in the order they're shown, and each one's speaker notes. The numbers in the files' names don't say either: a slide
// keeps its number when it's moved, and notes are numbered on their own (slide 3's can be notesSlide1.xml when it's the first slide with
// any), so the deck's own list gives the order and a slide's links say which notes are its own.
async function pptxSlides(buf){
  const files = await unzipText(buf, n => /^ppt\/(?:(?:slides\/slide|notesSlides\/notesSlide)\d+\.xml|slides\/_rels\/slide\d+\.xml\.rels|presentation\.xml|_rels\/presentation\.xml\.rels)$/.test(n));
  const num = n => Number((/(\d+)\.xml$/.exec(n) || [0, 0])[1]), at = {};
  for (const [t] of (files["ppt/_rels/presentation.xml.rels"] || "").matchAll(/<Relationship\b[^>]*>/g)) { const id = /\bId="([^"]+)"/.exec(t), to = /\bTarget="(?:\/ppt\/)?(slides\/slide\d+\.xml)"/.exec(t); if (id && to) at[id[1]] = "ppt/" + to[1]; }
  const shown = [...(files["ppt/presentation.xml"] || "").matchAll(/<p:sldId\b[^>]*\br:id="([^"]+)"/g)].map(m => at[m[1]]).filter(n => n && files[n]);
  return (shown.length ? shown : Object.keys(files).filter(n => n.startsWith("ppt/slides/slide")).sort((a, b) => num(a) - num(b))).map((n, i) => {
    const rel = /notesSlides\/notesSlide\d+\.xml/.exec(files[`ppt/slides/_rels/slide${num(n)}.xml.rels`] || ""), nt = rel && files["ppt/" + rel[0]];
    return {n: shown.length ? i + 1 : num(n), xml: files[n], notes: nt ? paraText(nt, "a:p", "a:t").filter(s => !/^\d+$/.test(s)).join(" ") : ""};
  });
}
async function pptxText(buf){
  return (await pptxSlides(buf)).map(s => `Slide ${s.n}:\n${paraText(s.xml, "a:p", "a:t").join("\n")}${s.notes ? `\nSpeaker notes: ${s.notes}` : ""}`).join("\n\n");
}
async function docxText(buf){
  const files = await unzipText(buf, n => n === "word/document.xml"), xml = files["word/document.xml"];
  if (!xml) return "";
  // headings stay headings ("# Title", "## Heading 1", ...), so long documents can be read in sections
  const paras = xml.match(/<w:p[ >][\s\S]*?<\/w:p>/g) || [];
  if (!paras.length) return paraText(xml, "w:p", "w:t").join("\n");
  return paras.map(p => {
    const t = paraText(p, "w:p", "w:t").join(" ").trim(); if (!t) return "";
    const st = (/<w:pStyle w:val="([^"]+)"/.exec(p) || [])[1] || "", m = /^Heading([1-6])$/i.exec(st);
    const line = t.replace(/\s*\n\s*/g, " ");   // a heading is one line
    return /^Title$/i.test(st) ? "# " + line : m ? "#".repeat(Math.min(6, Number(m[1]) + 1)) + " " + line : t;
  }).filter(Boolean).join("\n");
}
const AI_IMG = {png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", webp: "image/webp", heic: "image/heic", heif: "image/heif"};
// Returns {name, kind, size, part} where part is a Gemini content part
// The plain text of a PDF, kept on this device only (for the copy check, which is off: AI_COPY_CHECK)
async function aiPdfText(u8){
  try {
    if (typeof loadPdfJs !== "function") return "";
    await loadPdfJs();
    const doc = await window.pdfjsLib.getDocument({data: u8.slice(), ...PDF_OPTS}).promise;
    let out = "";
    for (let i = 1; i <= Math.min(doc.numPages, 300) && out.length < 400000; i++) { const tc = await (await doc.getPage(i)).getTextContent(); out += tc.items.map(x => x.str || "").join(" ") + "\n"; }
    try { doc.destroy(); } catch (e) {}
    return out;
  } catch (e) { return ""; }
}
async function aiSourceFromFile(file){
  const ext = (file.name.split(".").pop() || "").toLowerCase();
  if (file.size > 100 * 1024 * 1024) throw aiErr("big", `${file.name} is too big (over 100 MB).`);
  const buf = await file.arrayBuffer();
  if (ext === "pdf" || file.type === "application/pdf") { const u8 = new Uint8Array(buf); return {name: file.name, kind: "PDF", size: buf.byteLength, part: {inline_data: {mime_type: "application/pdf", data: bytesToB64(u8)}}, pdfBytes: u8}; }
  if (AI_IMG[ext] || /^image\//.test(file.type)) return {name: file.name, kind: "Image", size: buf.byteLength, part: {inline_data: {mime_type: AI_IMG[ext] || file.type, data: bytesToB64(new Uint8Array(buf))}}};
  let text = "";
  if (ext === "pptx") text = await pptxText(buf);
  else if (ext === "docx") text = await docxText(buf);
  else if (ext === "xlsx" && typeof OFFICE !== "undefined") text = await OFFICE.text(new Uint8Array(buf), file.name);
  else if (/^(txt|md|markdown|csv|tsv|rtf|html?)$/.test(ext) || /^text\//.test(file.type)) text = new TextDecoder().decode(buf.byteLength > 20e6 ? buf.slice(0, 20e6) : buf);
  else throw aiErr("type", `${file.name}: this file type can't be read. Use PDF, PowerPoint (.pptx), Word (.docx), Excel (.xlsx), images or text. Older .ppt/.doc/.xls files can be saved as PDF first.`);
  text = text.trim();
  if (!text) throw aiErr("empty", `${file.name} has no readable text. If it's mostly pictures, export it as a PDF instead.`);
  if (text.length > 400000) text = text.slice(0, 400000);
  return {name: file.name, kind: ext === "pptx" ? "Slides" : ext === "docx" ? "Document" : ext === "xlsx" ? "Spreadsheet" : "Text", size: text.length, part: {text: `Source file: ${file.name}\n\n${text}`}};
}
const aiSourceBytes = s => s.part.inline_data ? s.part.inline_data.data.length : s.part.text.length;

/* Study sets: flashcards and quizzes from your material */
/* Style picks, suited to the student's field (Area of Study, or the course's name): Question Formats (any number), one Focus, and
   one Exam Style (general ones, then the exams of that field only). Each pick adds its instruction to what the student typed. */
const AI_FORMATS = [
  ["mc", "Multiple Choice", "Single best answer multiple choice, 4 options each, with plausible distractors built from common mistakes. No 'all of the above' or 'none of the above'."],
  ["tf", "True / False", "True or false statements, half true and half false. For each false statement the rationale gives the corrected true statement. Avoid trick wording and absolutes like 'always' and 'never'."],
  ["sata", "Select All That Apply", "Select-all-that-apply questions: 5 or 6 options, 2 to 4 correct, no 'all of the above'. Each option stands alone, and the rationale covers every option."],
  ["blank", "Fill in the Blank", "Cloze-style: flashcard fronts are sentences with a ____ gap, and quiz questions are short-answer questions where the student types the missing term. Blank out the key term, never a trivial word."],
  ["short", "Short Answer", "Short-answer questions that need a 1 to 3 sentence explanation. The expected answer lists the key points a good answer must include."],
  ["order", "Put in Order", "Put-the-steps-in-order questions for processes, procedures and sequences (4 to 6 steps), plus some single-answer questions about why the order matters."],
  ["why", "Conceptual (Why / How)", "Conceptual questions: why something happens, how it works, what would change if a variable changed, compare and contrast, and predict the effect. Avoid pure recall. Rationales explain the reasoning."],
  ["calc", "Calculations", "Numerical problem-solving: give all the values in the stem, make the student calculate (short answer with the number and its units), vary the numbers, and show the worked steps in the rationale."],
  ["case", "Scenario-Based", "Each question starts with a short realistic scenario from the course's field, then asks for the best next step, the most likely cause or the key risk. Test application of the material, not recall."]
];
const AI_FOCUS_ALL = [
  ["defs", "Definitions", "Short term-and-definition flashcards and straightforward recall questions."],
  ["mistakes", "Common Mistakes", "Target common misconceptions and look-alike concepts: write distractors from the mistakes students really make, and explain each misconception in the rationale."],
  ["applied", "Harder, Applied", "Application and analysis level questions that require combining ideas from different parts of the material, not just recall."]
];
// Field id -> its own focuses and exams. Fields: health, stem, eng, cs, business, social, humanities, arts, education, law, other
const AI_FIELD = {
  health: {name: "Health and Nursing",
    focus: [["pharm", "Pharmacology (Drugs)", "Focus on drug class, mechanism of action, indications, key side effects and adverse effects, contraindications, monitoring and patient counseling. Compare drugs within a class and flag high-alert medications."],
      ["patho", "Pathophysiology", "Focus on disease mechanisms: what goes wrong in the body, how it causes the signs and symptoms, and how findings and treatments follow from it."],
      ["labs", "Labs and Vital Signs", "Focus on normal ranges, what abnormal lab values and vital signs mean, and what to do about them."]],
    exams: [["nclex", "NCLEX-RN", "NCLEX-RN style: client-centered stems about what the nurse should do, with prioritization (first, priority, most important, next), safety, delegation, infection control and therapeutic communication. Use NCLEX wording and include select-all-that-apply items. Every option plausible, and rationales explain why each option is right or wrong.", "nurse"],
      ["ngn", "NCLEX Case Study (NGN)", "Next Generation NCLEX unfolding case study style: start each question with a short client scenario that includes chart data (age, history, vital signs, lab values, nurses' notes), then ask what the nurse should do, following the clinical judgment model: recognize cues, analyze cues, prioritize hypotheses, generate solutions, take action and evaluate outcomes.", "nurse"],
      ["hesi", "HESI / ATI", "HESI or ATI nursing exam style: application-level, single best answer questions with 4 options on priority actions, delegation, safe medication administration and patient teaching, mixed with some select-all-that-apply items and short dosage calculations.", "nurse"],
      ["step1", "USMLE Step 1", "USMLE Step 1 style: a 3 to 6 sentence clinical vignette (age, sex, presentation, vital signs, exam and lab findings), then a question on the underlying mechanism, pathophysiology, pharmacology or microbiology. One best answer from 5 plausible options; rationales explain each option."],
      ["step2", "USMLE Step 2 CK", "USMLE Step 2 CK style: a clinical vignette, then a question on the most likely diagnosis, the best next step in management, the most appropriate test or treatment, or prevention. One best answer from 5 plausible options; rationales explain each option."],
      ["comlex", "COMLEX", "COMLEX-USA style: clinical vignettes like USMLE, with one best answer from 5 options, plus some questions that bring in osteopathic principles and manipulative treatment where the material covers them."],
      ["mcat", "MCAT", "MCAT style: begin each question with a science passage of about 200 to 300 words (an experiment with its methods and results described in words, or a research summary), then a question that needs reasoning from the passage plus the course concepts, with exactly 4 options. Include data interpretation, experimental design and questions that test the concepts behind the passage."],
      ["naplex", "NAPLEX (Pharmacy)", "NAPLEX style: patient-based pharmacy questions on drug therapy, dosing and calculations, interactions, adverse effects, monitoring and counseling, with 4 or 5 options and some select-all-that-apply items."],
      ["dat", "DAT (Dental)", "DAT style: biology, general chemistry and organic chemistry questions with 5 options, concise stems and rationales that explain the concept tested."]]},
  stem: {name: "Science and Math",
    focus: [["exp", "Experiments and Data", "Focus on experimental design, controls and variables, and interpreting results and graphs described in words."], ["proofs", "Problem Solving", "Focus on solving problems step by step: set up the problem, apply the right formula or theorem, and check the answer."]],
    exams: [["ap", "AP Exam", "AP exam style: stimulus-based multiple choice with 4 options (a short source, data description or scenario, then the question), plus a few free-response prompts as short-answer questions whose expected answer reads like a scoring guide."],
      ["mcat", "MCAT", "MCAT style: begin each question with a science passage of about 200 to 300 words (an experiment with its methods and results described in words, or a research summary), then a question that needs reasoning from the passage plus the course concepts, with exactly 4 options. Include data interpretation, experimental design and questions that test the concepts behind the passage."],
      ["gre", "GRE Subject Test", "GRE Subject Test style: challenging multiple choice with 5 options covering the breadth of an undergraduate course, with concise stems and rationales."]]},
  eng: {name: "Engineering",
    focus: [["units", "Problem Solving with Units", "Focus on worked engineering problems with given values, standard formulas, unit conversions and sanity checks; rationales flag common unit and sign errors."], ["design", "Design Trade-Offs", "Focus on design decisions: constraints, safety factors, materials and the trade-offs between options."]],
    exams: [["fe", "FE Exam", "FE (Fundamentals of Engineering) exam style: concise problem-solving questions with 4 options, numerical answers with units, standard formulas and reference-handbook style data given in the stem. Rationales show the worked solution and common unit or sign errors."],
      ["pe", "PE Exam", "PE (Principles and Practice of Engineering) exam style: longer applied problems from professional practice, with the data in the stem, 4 options, and rationales that show the full worked solution."],
      ["ap", "AP Exam", "AP exam style: stimulus-based multiple choice with 4 options, plus a few free-response prompts as short-answer questions whose expected answer reads like a scoring guide."]]},
  cs: {name: "Computer Science",
    focus: [["trace", "Code Tracing", "Focus on reading code: give a short code snippet and ask what it prints, returns or how a variable changes. Keep snippets under 15 lines and language-appropriate."], ["debug", "Debugging", "Focus on finding and fixing bugs: give short code with a mistake and ask what goes wrong and how to fix it."], ["bigo", "Complexity (Big-O)", "Focus on time and space complexity: ask for the Big-O of algorithms and code, and compare approaches."]],
    exams: [["interview", "Coding Interview", "Technical interview style: problem-solving questions on data structures and algorithms, asking for the best approach, its complexity, edge cases and what a short code snippet does."],
      ["apcs", "AP Computer Science A", "AP Computer Science A style: Java code-reading multiple choice (what the code prints or returns, which change fixes it, which code segment works) plus free-response style short answers about writing a method."],
      ["cert", "IT Certification", "IT certification exam style (like CompTIA or AWS): scenario-based multiple choice and select-all-that-apply questions on concepts, tools and best practices, with 4 options."]]},
  business: {name: "Business and Economics",
    focus: [["fin", "Financial Calculations", "Focus on calculations: ratios, present and future value, break-even, margins and similar, with the numbers in the stem and worked steps in the rationale."], ["graphs", "Graphs and Models", "Focus on economic models and graphs described in words: shifts, equilibria and what changes when a variable changes."]],
    exams: [["cpa", "CPA Exam", "CPA exam style: multiple-choice questions with 4 options on accounting, auditing, tax and business concepts, plus task-based simulations expressed as short-answer calculations or journal-entry questions with the numbers in the stem. Rationales show the worked steps."],
      ["cfa", "CFA Level I", "CFA Level I style: concise multiple choice with 3 options on ethics, financial reporting, quantitative methods, economics, corporate finance and investments, with calculations where they fit."],
      ["gmat", "GMAT", "GMAT style: quantitative reasoning and data insights questions with 5 options, plus critical reasoning questions on business arguments."]]},
  social: {name: "Psychology and Social Sciences",
    focus: [["methods", "Research Methods", "Focus on research methods: study designs, variables, sampling, validity, ethics and interpreting results."], ["theories", "Theories and Thinkers", "Focus on the main theories and who proposed them, how they differ, and how each explains real examples."]],
    exams: [["ap", "AP Exam", "AP exam style (Psychology, Government, Human Geography and similar): stimulus-based multiple choice with 4 options, plus free-response prompts as short-answer questions whose expected answer reads like a scoring guide."],
      ["mcatps", "MCAT Psych/Soc", "MCAT Psychological, Social and Biological Foundations of Behavior style: a short passage on a study or scenario, then a question that applies psychology and sociology concepts, with 4 options."],
      ["gre", "GRE Psychology", "GRE Psychology Subject Test style: multiple choice with 5 options across the breadth of psychology, with concise stems and rationales."]]},
  humanities: {name: "Humanities and Writing",
    focus: [["reading", "Close Reading", "Focus on close reading: give a short passage or quotation and ask about meaning, tone, technique and the author's purpose."], ["context", "Context and Themes", "Focus on historical and cultural context, main themes and how works and events connect."]],
    exams: [["ap", "AP Exam", "AP exam style (Literature, Language, History and similar): stimulus-based multiple choice with 4 options from a short passage or source, plus free-response prompts as short-answer questions whose expected answer reads like a scoring guide."],
      ["dbq", "Document-Based Question", "Document-based question style: give short source excerpts, then ask the student to analyze, compare and use them as evidence for an argument; expected answers list the points a strong answer makes."]]},
  arts: {name: "Arts and Design",
    focus: [["works", "Works and Artists", "Focus on identifying works, artists, periods and movements, and what makes each recognizable."], ["technique", "Techniques and Terms", "Focus on techniques, materials and the vocabulary of the field, and when each is used."]],
    exams: [["ap", "AP Exam", "AP exam style (Art History, Music Theory and similar): stimulus-based multiple choice with 4 options from a described work or excerpt, plus short free-response prompts whose expected answer reads like a scoring guide."]]},
  education: {name: "Education",
    focus: [["classroom", "Classroom Scenarios", "Focus on classroom scenarios: a teaching situation, then the best response, strategy or next step, grounded in the course's theories."], ["theory", "Learning Theories", "Focus on learning and development theories, who proposed them, and how they apply in the classroom."]],
    exams: [["praxis", "Praxis", "Praxis exam style: selected-response questions with 4 options on content and teaching practice, plus scenario-based questions about instruction, assessment and classroom management."]]},
  law: {name: "Law and Public Policy",
    focus: [["rules", "Rules and Elements", "Focus on black-letter rules: the elements of each claim or defense, exceptions, and how they apply to short facts."], ["cases", "Key Cases", "Focus on the leading cases: their facts, holdings and reasoning, and how they apply to new facts."]],
    exams: [["bar", "Bar Exam (MBE)", "Bar exam style: a short fact pattern (a paragraph), then a question applying the rule of law: which party prevails, which claim or defense is strongest, or what the court is most likely to hold. Multiple choice with 4 options of plausible legal conclusions, rationales that state the rule."],
      ["lsat", "LSAT", "LSAT style: logical reasoning questions on short arguments (assumptions, flaws, strengthen and weaken) with 5 options, using the course's material as the content."],
      ["mpre", "MPRE", "MPRE style: professional responsibility questions about what a lawyer may or must do in a short scenario, with 4 options and rationales that state the rule."]]},
  custom: {name: "General", focus: [], exams: []},
  other: {name: "Standardized Tests", focus: [],
    exams: [["sat", "SAT", "SAT style (digital SAT): single best answer multiple choice with exactly 4 options and one correct answer. Reading and Writing questions each use a short passage of 25 to 150 words; Math questions are concise and some ask the student to type the answer."],
      ["act", "ACT", "ACT style: single best answer multiple choice with exactly 4 options per question (the app adds the letters, so never type letters in the option text), covering English, Math, Reading and Science reasoning with short passages and data."],
      ["ap", "AP Exam", "AP exam style: stimulus-based multiple choice with 4 options (a short source, data description or scenario, then the question), plus a few free-response prompts as short-answer questions whose expected answer reads like a scoring guide."],
      ["gre", "GRE", "GRE General style: verbal reasoning (text completion and reading comprehension) and quantitative reasoning questions using the course's material."]]}
};
const AI_GENERAL_EXAMS = [
  ["midterm", "University Midterm", "A typical university midterm: a balanced mix of multiple choice, true/false, a few select-all-that-apply and short-answer questions, ordered from straightforward recall to application."],
  ["final", "Cumulative Final", "A cumulative final exam: questions across the whole material, weighted toward the main ideas, with more application and questions that connect topics."]
];
// The student's field: their Area of Study, or what their own typed field (or the course's name) points to
const AI_FIELD_RX = [["health", /\b(nurs|nclex|bsn|lpn|rn|pre-?med|medic|pharm|health|dental|dentist|physio|therap|kinesi|paramedic|midwi|clinical|anatom|physiolog|patho)/i],
  ["law", /\b(law|legal|paralegal|criminal|justice|policy|politic|government)/i], ["business", /\b(business|account|financ|market|econ|manag|commerce|mba)/i],
  ["cs", /\b(comput|software|programm|coding|data science|information tech|cyber|\bit\b)/i], ["eng", /\bengineer/i],
  ["stem", /\b(bio|chem|physic|math|calc|stat|science|geolog|astro|ecolog)/i], ["social", /\b(psych|sociolog|anthropolog|social)/i],
  ["education", /\b(educat|teach|pedagog)/i], ["arts", /\b(art|music|design|film|architect|theat|danc|photograph)/i],
  ["humanities", /\b(history|english|literat|philosoph|languag|writing|classics|religio)/i]];
function aiField(courseName){
  const a = window.SBAREA && SBAREA.get ? SBAREA.get() : null, id = a && a.id && a.id !== "other" ? a.id : "";
  if (id && AI_FIELD[id]) return id;
  // a field the student typed themselves gets the general options only (no field's exams or focuses are assumed)
  if (a && (a.text || "").trim()) return "custom";
  const t = [(a && a.text) || "", courseName || ""].join(" ");
  const hit = AI_FIELD_RX.find(([, rx]) => rx.test(t));
  return hit ? hit[0] : "other";
}
// Nursing exams only for nursing: the typed field or the course name says so, or the Health area with nothing typed (it covers nursing)
const AI_NURSE_RX = /\b(nurs|nclex|hesi|bsn|lpn|med[- ]?surg)|\b(rn|ati)\b/i;
function aiFieldOpts(courseName){
  const f = aiField(courseName), F = AI_FIELD[f] || AI_FIELD.other, a = window.SBAREA && SBAREA.get ? SBAREA.get() : null;
  const txt = [(a && a.text) || "", courseName || ""].join(" "), nurse = f !== "custom" && (AI_NURSE_RX.test(txt) || (f === "health" && !(a && a.text)));
  const exams = F.exams.filter(x => x[3] !== "nurse" || nurse);
  return {field: f, name: F.name, focus: AI_FOCUS_ALL.concat(F.focus || []), exams};
}
// Builds the style text sent to the AI from the picks: {formats: [ids], focus: id, exam: id}
function aiComposeStyle(custom, picks){
  custom = String(custom || "").trim();
  picks = picks || {};
  const all = [].concat(AI_FORMATS, AI_FOCUS_ALL, AI_GENERAL_EXAMS, ...Object.values(AI_FIELD).map(F => (F.focus || []).concat(F.exams))), find = id => all.find(x => x[0] === id);
  const fm = (picks.formats || []).map(id => AI_FORMATS.find(x => x[0] === id)).filter(Boolean);
  const ex = picks.exam ? find(picks.exam) : null, fo = picks.focus ? find(picks.focus) : null;
  const fmText = fm.length > 1 ? `Use a mix of these question formats: ${fm.map(x => x[1]).join(", ")}. ` + fm.map(x => x[2]).join(" ") : fm.length ? fm[0][2] : "";
  const style = [custom, ex && ex[2], fmText, fo && fo[2]].filter(Boolean).join(" ");
  const name = custom ? custom.split(/[.:;\n]/)[0].trim().slice(0, 60) : [ex && ex[1], fm.length === 1 ? fm[0][1] : fm.length > 1 ? "Mixed Formats" : "", fo && fo[1]].filter(Boolean).slice(0, 2).join(" and ");
  return {style, name};
}
// Custom styles the student typed before, newest first, to reuse next time
const AI_STYLE_MEM = "studyboard:aiStyles";
function aiRecentStyles(){ try { const l = JSON.parse(localStorage.getItem(AI_STYLE_MEM) || "[]"); return Array.isArray(l) ? l.filter(x => typeof x === "string" && x.trim()).slice(0, 8) : []; } catch(e) { return []; } }
function aiRememberStyle(text){
  text = String(text || "").trim(); if (text.length < 4) return;
  try { localStorage.setItem(AI_STYLE_MEM, JSON.stringify([text].concat(aiRecentStyles().filter(x => x !== text)).slice(0, 8))); } catch(e) {}
}
function aiForgetStyle(text){ try { localStorage.setItem(AI_STYLE_MEM, JSON.stringify(aiRecentStyles().filter(x => x !== text))); } catch(e) {} }
const CARD_SCHEMA = {type: "OBJECT", properties: {
  deckTitle: {type: "STRING", description: "Short name for this set of cards, 2 to 6 words"},
  cards: {type: "ARRAY", items: {type: "OBJECT", properties: {
    front: {type: "STRING"}, back: {type: "STRING"}, source: {type: "STRING", description: "Slide or page reference, like 'Slides 4-5' or 'p. 12'"},
    hint: {type: "STRING", description: "A one-sentence nudge about the idea (what it does, what it's part of, a comparison) that helps recall the back without using any of its words"}}, required: ["front", "back"]}}},
  required: ["cards"]};
const QUIZ_SCHEMA = {type: "OBJECT", properties: {
  title: {type: "STRING", description: "Short quiz title"},
  questions: {type: "ARRAY", items: {type: "OBJECT", properties: {
    type: {type: "STRING", enum: ["single", "multiple", "order", "truefalse", "short"]},
    stem: {type: "STRING"},
    options: {type: "ARRAY", items: {type: "STRING"}},
    correct: {type: "ARRAY", items: {type: "INTEGER"}, description: "Zero-based indexes of correct options. For order questions, the option indexes in the correct order."},
    answer: {type: "STRING", description: "The expected answer for short questions"},
    rationale: {type: "STRING"},
    optionNotes: {type: "ARRAY", items: {type: "STRING"}, description: "One short note per option saying why it is right or wrong"},
    topic: {type: "STRING"},
    hint: {type: "STRING", description: "A one-sentence nudge about the idea behind the question that helps without giving the answer away, using none of its words and ruling out no option"},
    source: {type: "STRING"}}, required: ["type", "stem", "rationale"]}}},
  required: ["questions"]};
// tidy: how each piece of text is cleaned (questions made from your own cards keep their text, math included)
function aiCleanQuestions(list, tidy){
  if (typeof tidy !== "function") tidy = aiTidyText;
  const out = [];
  (Array.isArray(list) ? list : []).forEach(q => {
    const type = ["single", "multiple", "order", "truefalse", "short"].includes(q.type) ? q.type : "single";
    // written as ["False", "True"]: turned round to the order below, with its right answer and notes
    if (type === "truefalse" && Array.isArray(q.options) && q.options.length === 2 && /^\s*f(?:alse)?\W*$/i.test(String(q.options[0]))) q = Object.assign({}, q, {options: [q.options[1], q.options[0]], correct: (Array.isArray(q.correct) ? q.correct : []).map(i => 1 - Number(i))},
      Array.isArray(q.optionNotes) && q.optionNotes.length === 2 ? {optionNotes: [q.optionNotes[1], q.optionNotes[0]]} : {});
    // the app shows "Select all that apply" over such a question, so the stem doesn't say it again
    const stem = type === "multiple" ? (tidy(q.stem).replace(/^\s*\(?select all that apply[.:)]*\s*/i, "").replace(/\s*\(?\bselect all that apply[.)]*\s*$/i, "").trim() || tidy(q.stem)) : tidy(q.stem); if (!stem) return;
    let options = (Array.isArray(q.options) ? q.options : []).map(o => tidy(o)).filter(Boolean);
    if (type === "truefalse") options = ["True", "False"];
    let correct = (Array.isArray(q.correct) ? q.correct : []).map(Number).filter(i => Number.isInteger(i) && i >= 0 && i < options.length);
    if (type === "truefalse" && !correct.length && q.answer) correct = [/^t/i.test(q.answer) ? 0 : 1];
    const answer = tidy(q.answer);
    if (type === "short") { if (!answer && !(correct.length && options[correct[0]])) return; }
    else if (options.length < 2) return;
    if ((type === "single" || type === "truefalse") && correct.length !== 1) return;
    if (type === "multiple" && !correct.length) return;
    if (type === "order" && (correct.length !== options.length || new Set(correct).size !== options.length)) return;
    const notes = Array.isArray(q.optionNotes) && q.optionNotes.length === options.length ? q.optionNotes.map(s => tidy(s)) : [];
    out.push({id: uid(), type, stem, options: type === "short" ? [] : options, correct: type === "short" ? [] : (type === "multiple" ? [...new Set(correct)].sort((a, b) => a - b) : correct),
      answer: type === "short" ? (answer || options[correct[0]]) : "", rationale: tidy(q.rationale), notes, topic: String(q.topic || "").trim(), source: String(q.source || "").trim(), update: String(q.update || "").trim(), hint: tidy(q.hint || "").slice(0, 300)});
  });
  aiSpreadKey(out);
  return out;
}
/* A model tends to put the right answer in the same place every time (always the first option, or always B), and a student
   soon notices. When most one-answer questions of a set share their answer's place, the options of the choice questions are
   put in a random order, with the key and the per-option notes moved along. Options that name places ("all of the above",
   "both A and C") stay as written. */
function aiSpreadKey(qs){
  const one = qs.filter(q => q.type === "single" && q.options.length >= 3); if (one.length < 3) return;
  const at = {}; one.forEach(q => { at[q.correct[0]] = (at[q.correct[0]] || 0) + 1; });
  if (Math.max(...Object.values(at)) / one.length < 0.6) return;
  const PLACE = /\b(all|none|any|both|neither|either|each|two|three) of (the|these) (above|below|options|answers|choices|statements)\b|\b(both|neither|only) [a-f]\b|\b[a-f] (and|or|&) [a-f]\b|\b(above|preceding|previous) (answers?|options?|choices?)\b/i;
  qs.forEach(q => {
    if ((q.type !== "single" && q.type !== "multiple") || q.options.some(o => PLACE.test(o))) return;
    const idx = q.options.map((_, i) => i);
    for (let i = idx.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [idx[i], idx[j]] = [idx[j], idx[i]]; }
    const was = new Set(q.correct);
    q.options = idx.map(i => q.options[i]); if (q.notes.length === idx.length) q.notes = idx.map(i => q.notes[i]);
    q.correct = idx.map((i, k) => was.has(i) ? k : -1).filter(k => k >= 0);
  });
}
const AI_RULES = "Use only the provided course material (and standard facts that agree with it). Write everything in the language the material is written in, unless the student's instructions name another language. If the material is thin on a topic, skip it rather than invent details. Match the student's requested style exactly. Write clearly for a university student. Return JSON only.";
const AI_QUIZ_SYSTEM = "You write high-quality practice exam questions. Question types: 'single' (one best answer, usually 4 options), 'multiple' (select all that apply: 5 or 6 options, 2 or more correct; the app itself shows 'Select all that apply', so never write that in the stem), 'order' (4 to 6 steps listed in scrambled order; 'correct' lists the option indexes in the right order), 'truefalse' (options exactly ['True','False']), and 'short' (a brief typed answer in 'answer'). 'correct' holds zero-based option indexes. Every question gets a rationale explaining why the answer is right and why the others are wrong, and 'optionNotes' with one short note per option. In the rationale, hints and notes, name an option by what it says, never by its index, number or letter (the app shuffles the options). Ask about the subject itself, never about 'the notes', 'the sheet', 'the slides' or 'the material'. The student's style instructions decide the mix of question types, the stem length and format (passages, vignettes, case data, calculations) and the difficulty, so follow them exactly, including a custom format they describe in their own words. If they name an exam (AP, MCAT, USMLE, NCLEX, HESI, bar exam, CPA, FE, a professor's midterm and so on), follow that exam's format and conventions; for example, NCLEX style uses client-centered stems about what the nurse should do, with priority, first-action, safety and delegation questions and select-all-that-apply items. When no style is given, mix types sensibly. Avoid trivia and 'all of the above' or 'none of the above'. Spread questions across the whole material. Write the questions, answers and rationales with the material's own terms, definitions and phrasing, so they read like the student's notes and slides. Put the slide or page in 'source'. " + AI_RULES;
// One more try when the answer came back garbled or cut off to nothing
async function aiRetry(fn){ try { return await fn(); } catch(e) { if (e && (e.code === "bad" || e.code === "long")) return await fn(); throw e; } }
const AI_GROUND = "Ground every item in the facts of the material above, in the material's own wording: keep its terms, definitions and phrasing as written. Never add a fact, number, date, example or definition that is not in the material, and skip a topic rather than guess. Write in the same language as the material. Plain text only (no markdown or HTML). Write simple chemistry and math directly, like H₂O, CO₂, x², Δ, →; write anything harder (fractions, roots, integrals, sums, limits, vectors, matrices, reactions with conditions) in LaTeX between single dollar signs, like $\\frac{a}{b}$, $\\int_0^1 x\\,dx$ or $\\ce{2H2 + O2 -> 2H2O}$, because the app draws it as math. The 'source' field is required: the slide number or page (like 'Slide 12' or 'p. 4'), or the section heading when the material has no pages.";
/* The study set pipeline (with 01-ai-sections.js). Material read on this device is split into sections; each section is its own
   short request ("make 3 cards from this part"), at most 3 at a time; every card goes through the same gates as before
   (aiGateCards / aiGateQuestions: copied, repeated, incomplete, unsupported by the section); a section that comes back thin is
   asked once more. Then everything is gated once more together, which removes repeats across sections. */
// Sections of the material, or null when it should go as one request: short material, or anything this device can't read as
// text (photos, scanned PDFs), which the AI reads itself, as before
async function aiSectionsOf(sources, kind){
  if (!window.SBSECT || !sources.length) return null;
  const list = [];
  for (const s of sources) {
    // a scan read on this device (aiDevReadSources): its pages, with line heights for font sizes
    if (s.ocrPages) { const base = list.length * 1000; list.push({name: s.name, pdf: s.ocrPages.map(p => Object.assign({}, p, {n: base + p.n}))}); continue; }
    if (s.part && typeof s.part.text === "string") { list.push({name: s.name, text: s.part.text}); continue; }
    if (s.pdfBytes) { const pages = s.pdfPages && kind === "small" ? s.pdfPages : await aiPdfPages(s.pdfBytes, {figures: kind !== "small"}); const w = pages.reduce((n, p) => n + p.lines.reduce((m, l) => m + SBSECT.words(l.text), 0), 0);
      // a scanned PDF (little or no text layer) is read by the AI itself
      if (!pages.length || w < pages.length * 25) return null;
      // page numbers made unique across files (file k's page n is k * 1000 + n), so each figure finds its own section
      const base = list.length * 1000; list.push({name: s.name, pdf: pages.map(p => Object.assign({}, p, {n: base + p.n}))}); continue; }
    return null;
  }
  const secs = SBSECT.fromSources(list, kind), total = secs.reduce((n, x) => n + x.words, 0);
  // a small engine checks its work part by part, so short material with one part goes this way too
  if (!SBSECT.worth(secs, total, kind) && !(kind === "small" && secs.length === 1)) return null;
  // each figure page goes with its section (the clearest few per section), in page order
  const figs = {}; list.forEach(src => (src.pdf || []).forEach(p => { if (p.figure && p.img) figs[p.n] = p; }));
  SBSECT.figuresTo(secs, Object.keys(figs).map(Number)).forEach(([pg, k]) => { (secs[k].figs = secs[k].figs || []).push(figs[pg]); });
  secs.forEach(x => { if (x.figs) x.figs = x.figs.sort((a, b) => b.score - a.score).slice(0, AI_FIG.perSection).sort((a, b) => a.n - b.n); });
  return secs;
}
// Run jobs a few at a time, in order; a job that fails gives null (the others carry on); an abort stops what hasn't started
async function aiPool(items, width, fn, signal){
  const out = new Array(items.length).fill(null); let next = 0;
  const lane = async () => { while (next < items.length) { const i = next++; if (signal && signal.aborted) return; try { out[i] = await fn(items[i], i); } catch (e) { if (e && (e.name === "AbortError" || e.code === "aborted")) throw e; out[i] = {error: e}; } } };
  await Promise.all(Array.from({length: Math.min(width, items.length)}, lane));
  return out;
}
const AI_PART = (x, i, n) => `Part ${i + 1} of ${n} of the material${SBSECT.label(x.section) ? `: ${SBSECT.label(x.section)}` : ""}\n\n${x.section.text}`;
// The pictures of a section's figure pages, each named by its page, and a line asking the AI to use them
const aiFigParts = x => (x.section.figs || []).flatMap(p => [{text: `Page ${p.n % 1000} of the material (a figure in this part):`}, {inline_data: {mime_type: "image/jpeg", data: p.img}}]);
const aiFigAsk = x => (x.section.figs || []).length ? " Pictures of this part's pages with figures are attached: where they matter, include what the figures show (labels, parts, steps, trends), described in words so each card works without the picture." : "";
/* (The example's backs use its notes' own words, as the instructions ask: a small model copies what the example DOES over what the
   instructions say, and an example whose backs reworded their notes taught it to reword: "a membrane that lets only some substances
   pass" for "selectively permeable membrane".) */
/* Small on-device models (01-ai-device.js) write noticeably better cards with: a worked example to copy, short sections, the
   sentence each card comes from written first (so the card stays tied to the notes, and a made-up one can be caught), and a second
   pass where the model checks its own cards against the notes as a strict teacher. Quizzes: the model takes its own quiz from the
   notes, and a question whose answer key it disagrees with is left out. */
// Which extra steps small models get. check (a second pass judging each card) is off: on the stand-in model it called every card
// "drop", good ones included, and cost a third of the time
// facts: cards in two easy steps (list the facts, then one card per fact) instead of one hard one (aiDevFactCards)
const DEV_STEPS = {check: false, solve: true, facts: true};
const aiOnDevice = () => { try { return aiCfg().provider === "device"; } catch (e) { return false; } };
const DEV_CARD_SCHEMA = {type: "OBJECT", properties: {
  deckTitle: {type: "STRING", description: "Short name for these cards, 2 to 6 words"},
  cards: {type: "ARRAY", items: {type: "OBJECT", properties: {
    basis: {type: "STRING", description: "The sentence in the notes this card is based on, copied exactly"},
    front: {type: "STRING"}, back: {type: "STRING"},
    hint: {type: "STRING", description: "A one-sentence nudge that helps recall the back without using its words"}}, required: ["basis", "front", "back"]}}},
  required: ["cards"]};
// A small model's own instructions: short and concrete. The cloud models' longer ones (exam styles, formats, priorities) made the
// stand-in model write fewer, vaguer cards
/* The key terms in a part of the notes, found by plain code (no AI), so a small model can't leave the vocabulary out: a slide's short
   term line followed by its definition ("Preconscious" / "Contains material that..."), "Term: definition" and "Term - definition"
   lines, **bold** words, and "X is a/an/the..." sentences. The model is told to name each one on a card; any it skipped gets one
   short follow-up request. The definitions come from the notes, in their own wording. */
const AI_TERM_SKIP = /^(objectives?|overview|summary|introduction|conclusion|review|questions?|case study|audience response questions?|implications?( for \w+)?|focus on|notes?|slide \d+|chapter \d+|example|examples|(the )?(cont\.?|continued)|key (points|terms)|learning outcomes?|agenda|references|foundations?|prioriti[sz]ing|best candidates?|(newer|older|main|other|more|new) [\w -]+)$/i;
function aiKeyTerms(text, max){
  const out = [], seen = new Set(), lines = String(text || "").split(/\n+/).map(l => l.replace(/^[\s•▪●◦*\-–—>]+/, "").trim()).filter(Boolean);
  const add = t => { t = String(t || "").replace(/\*\*/g, "").replace(/\s*\((cont\.?|continued)\)\s*$/i, "").replace(/[.:;,]+$/, "").trim(); const k = t.toLowerCase();
    if (/^(operate|operates|use|uses|using|focus|focuses|deny|ward|increased|decreased|have|has|are|is|include|includes|make|makes|help|helps|provide|provides|identify|recognize|reduce|lowering|emphasis|how|why|what|when|where)\b/i.test(t)) return;
    if (t.length < 2 || t.length > 48 || t.split(/\s+/).length > 5 || AI_TERM_SKIP.test(t) || /^\d/.test(t) || seen.has(k)) return; seen.add(k); out.push(t); };
  (String(text || "").match(/\*\*([^*\n]{3,48})\*\*/g) || []).forEach(m => add(m.slice(2, -2)));
  lines.forEach((l, i) => {
    let m;
    if ((m = /^([A-Z][\w'’ -]{1,40}?)\s*[:–—-]\s+(.{12,})$/.exec(l)) && m[1].split(/\s+/).length <= 5) add(m[1]);
    else if ((m = /^((?:(?:The|An?) )?[A-Z][\w'’-]*(?: [\w'’-]+){0,3}) (?:is|are|refers to|means|describes|measures|explains|shows) (?:a|an|the|when|how|any|all|what|whether|why)\b/.exec(l))) add(m[1].replace(/^(The|An?) /, ""));
    else { const nx = lines[i + 1] || ""; if (/^[A-Z][\w'’ -]{1,40}$/.test(l) && l.split(/\s+/).length <= 4 && nx.split(/\s+/).length >= 5 && !/[.!?]$/.test(l)) add(l);
      // a one-word term over two or more short points (slides: "Ego" / "Problem solver" / "Reality tester")
      else if (/^[A-Z][a-z][\w'’-]{0,24}$/.test(l) && nx && nx.split(/\s+/).length <= 4 && (lines[i + 2] || "").split(/\s+/).length <= 4 && !/^\S+$/.test(nx)) add(l); }
  });
  return out.slice(0, max || 12);
}
const DEV_CARD_SYSTEM = "You make flashcards from a student's notes. Each card tests one fact from the notes. front: a short, specific question about that fact (at most 15 words) that names the term, theory or person it's about (\"What is the preconscious?\", not \"What information can be brought to mind?\"), never a vague one like 'What does the text say about X?'. Skip case-study details such as a patient's name or length of stay. back: only the answer, in one short sentence, using the notes' own wording: their terms, names, numbers and phrasing exactly as written (say 'ATP', not 'fuel'). Every card is about a different fact: go through the notes in order and cover all of their facts. Use only facts that are in the notes.";
const DEV_CARD_EXAMPLE = `

Example. Notes: "Osmosis is the diffusion of water across a selectively permeable membrane. Water moves toward the side with the higher solute concentration. A red blood cell placed in a hypotonic solution gains water and can burst."
Good cards:
{"basis":"Osmosis is the diffusion of water across a selectively permeable membrane.","front":"What is osmosis?","back":"The diffusion of water across a selectively permeable membrane.","hint":"It's diffusion, but only of one very common molecule."}
{"basis":"Water moves toward the side with the higher solute concentration.","front":"In osmosis, which way does water move?","back":"Toward the side with the higher solute concentration.","hint":"Water flows to dilute the more crowded side."}
{"basis":"A red blood cell placed in a hypotonic solution gains water and can burst.","front":"What happens to a red blood cell placed in a hypotonic solution?","back":"It gains water and can burst.","hint":"Hypo- means less solute outside the cell than inside it."}
Bad cards (never write these): front "What does the text say about osmosis?" (vague); back "See the notes" (no answer); back "Water goes to the crowded side" (reworded: it lost the notes' term, solute concentration); a front that already contains its answer; a card about the lecture title, date or instructor.`;
// Is the card's "basis" really in the notes? (most of its longer words are, in a run of at least 3 that matches the notes' wording)
// Is a fact (or a card's source sentence) really from the notes? Small models reword what they restate ("ended slavery" for
// "abolished slavery"), so word overlap alone throws out true facts (on the stand-in model it dropped a third of them). What gives
// an invented fact away is a new specific: a number, or a name, that the notes don't have. So: every number must be in the notes,
// every name too (a capitalized word mid-sentence, matched on its first five letters), and at least a third of the longer words
// must be (matched the same way, so "sharecropping" finds "sharecroppers").
function aiBasisOk(basis, text){
  const norm = s2 => String(s2 || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const b = norm(basis), t = norm(text).toLowerCase(), stem = w => w.toLowerCase().slice(0, 5);
  const nums = s2 => (s2.replace(/(\d),(\d{3})/g, "$1$2").match(/\d+(?:\.\d+)?/g) || []);
  const tn = new Set(nums(t)); if (nums(b).some(n => !tn.has(n))) return false;
  const tw = new Set((t.match(/[\p{L}\p{N}]{4,}/gu) || []).map(stem));
  const names = (b.match(/(?<=[a-z,;:] )[A-Z][\p{L}'-]{3,}/gu) || []); if (names.some(n => !tw.has(stem(n)))) return false;
  const bw = (b.match(/[\p{L}\p{N}]{4,}/gu) || []).map(stem); if (!bw.length) return false;
  return bw.filter(x => tw.has(x)).length / bw.length >= (bw.length < 4 ? 0.67 : 0.34);
}
const DEV_CHECK_SCHEMA = {type: "OBJECT", properties: {checks: {type: "ARRAY", items: {type: "OBJECT", properties: {
  n: {type: "INTEGER"}, verdict: {type: "STRING", enum: ["keep", "fix", "drop"]}, back: {type: "STRING", description: "The corrected answer, only when the verdict is fix"}}, required: ["n", "verdict"]}}}, required: ["checks"]};
// The second pass for cards: keep, fix (a better answer from the notes) or drop. It may not drop more than half (a model that
// rejects most of its own cards is more likely wrong about them than they are)
async function aiDevCheckCards(section, cards, signal){
  if (!cards.length) return {cards, fixed: 0, dropped: 0};
  try {
    const r = await aiCall({task: "check", signal, maxTokens: 1500, schema: DEV_CHECK_SCHEMA,
      system: "You are a strict, fair teacher checking a student's flashcards against their notes. Judge only by the notes.",
      parts: [{text: `Notes:\n${section.text}\n\nFlashcards:\n${cards.map((c, i) => `${i + 1}. Front: ${c.front}\n   Back: ${c.back}`).join("\n")}\n\nGive one verdict per card, by its number. keep: the back correctly and completely answers the front, according to the notes. fix: the back is wrong, incomplete or unclear; write the corrected back, 1 or 2 sentences in the notes' own wording. drop: trivia, not answerable from the notes, or the front gives its own answer away.`}]});
    const by = new Map((r.data.checks || []).map(x => [Number(x.n), x])), drops = cards.filter((c, i) => (by.get(i + 1) || {}).verdict === "drop").length, mayDrop = drops <= Math.floor(cards.length / 2);
    let fixed = 0, dropped = 0;
    const out = cards.flatMap((c, i) => { const v = by.get(i + 1); if (!v) return [c];
      if (v.verdict === "drop" && mayDrop) { dropped++; return []; }
      const nb = aiTidyText(v.back || "");
      if (v.verdict === "fix" && nb.length > 2 && nb.length <= 700 && !aiDefers(nb) && aiKeyTokens(nb).join(" ") !== aiKeyTokens(c.front).join(" ")) { fixed++; return [Object.assign({}, c, {back: nb})]; }
      return [c]; });
    return {cards: out, fixed, dropped};
  } catch (e) { if (e && (e.name === "AbortError" || e.code === "aborted")) throw e; return {cards, fixed: 0, dropped: 0}; }
}
const DEV_SOLVE_SCHEMA = {type: "OBJECT", properties: {answers: {type: "ARRAY", items: {type: "OBJECT", properties: {
  n: {type: "INTEGER"}, letters: {type: "ARRAY", items: {type: "STRING"}, description: "The letters of the correct options"}}, required: ["n", "letters"]}}}, required: ["answers"]};
// The second pass for quizzes: the model answers its own questions from the notes, without the answer key; a question it answers
// differently is ambiguous or keyed wrong, so it's left out (again, never more than half)
async function aiDevCheckQuiz(section, qs, signal){
  const L = "ABCDEFGH", test = qs.map((q, i) => ({q, i})).filter(x => ["single", "multiple", "truefalse"].includes(x.q.type) && x.q.options.length <= L.length);
  if (!test.length) return {questions: qs, dropped: 0};
  try {
    const r = await aiCall({task: "check", signal, maxTokens: 1200, schema: DEV_SOLVE_SCHEMA,
      system: "You are a careful student taking a quiz. Answer only from the notes given.",
      parts: [{text: `Notes:\n${section.text}\n\nQuestions:\n${test.map((x, k) => `${k + 1}. ${x.q.stem}${x.q.type === "multiple" ? " (choose all that apply)" : ""}\n${x.q.options.map((o, j) => `   ${L[j]}. ${o}`).join("\n")}`).join("\n")}\n\nFor each question, by its number, give the letter of the correct option (or every correct letter, where it says choose all that apply).`}]});
    const by = new Map((r.data.answers || []).map(a => [Number(a.n), (a.letters || []).map(l => L.indexOf(String(l).trim().toUpperCase().charAt(0))).filter(j => j >= 0).sort((a2, b2) => a2 - b2)]));
    const bad = new Set(test.filter((x, k) => { const got = by.get(k + 1); return got && got.length && got.join(",") !== x.q.correct.slice().sort((a2, b2) => a2 - b2).join(","); }).map(x => x.i));
    if (bad.size > Math.floor(test.length / 2)) return {questions: qs, dropped: 0};
    return {questions: qs.filter((q, i) => !bad.has(i)), dropped: bad.size};
  } catch (e) { if (e && (e.name === "AbortError" || e.code === "aborted")) throw e; return {questions: qs, dropped: 0}; }
}
/* Cards for a small model in two easy steps. 1) List the part's facts, one short standalone sentence each: small models extract well,
   and every fact is checked against the notes (an invented one is dropped). 2) One card per fact: turning a given sentence into a
   question and answer is nearly mechanical. Before this, asking a small model for "N cards" in one go covered about half of the key
   facts on the stand-in model. */
const DEV_FACTS_SCHEMA = {type: "OBJECT", properties: {facts: {type: "ARRAY", items: {type: "STRING"}}}, required: ["facts"]};
const DEV_FACT_CARDS_SCHEMA = {type: "OBJECT", properties: {deckTitle: {type: "STRING", description: "Short name for these cards, 2 to 6 words"}, cards: {type: "ARRAY", items: {type: "OBJECT", properties: {
  n: {type: "INTEGER"}, front: {type: "STRING"}, back: {type: "STRING"}, hint: {type: "STRING", description: "A one-sentence nudge that helps recall the back without using its words"}}, required: ["n", "front", "back"]}}}, required: ["cards"]};
const DEV_FACTS_SYSTEM = "You list the facts in a student's notes. Each fact is one short, complete sentence that makes sense on its own, in the notes' own wording (their terms and phrasing as written): name what it is about (never start with 'it' or 'this'). Include definitions, numbers, names, dates, causes and effects, steps, comparisons and examples. Keep the notes' order. Leave out filler such as titles, page numbers and 'in this lecture'. Use only what the notes say.";
const DEV_FACT_CARDS_SYSTEM = "You turn facts into flashcards. For each numbered fact, write one card with the same number. front: a specific question that the fact answers, at most 15 words, that doesn't contain the answer. back: just the answer, short, using the fact's own wording: its terms, names, numbers and phrasing exactly as written (say 'ATP', not 'fuel'; 'holds the DNA', not 'manages the cell'). Example: fact \"Glycolysis takes place in the cytoplasm and does not need oxygen.\" gives front \"Where in the cell does glycolysis take place?\" and back \"In the cytoplasm (it does not need oxygen).\"";
// The facts in one part of the notes, checked against it, without repeats, spread across the part. Listed once per part and
// shared by its cards and its quiz questions
function aiDevFacts(x, o, cap){
  // (the request is shared: cards and quiz for the same part wait for the same list)
  if (!x.section.factsP) x.section.factsP = (async () => {
    const label = SBSECT.label(x.section);
    const a = await aiRetry(() => aiCall({task: o.light ? "cards-light" : "cards", signal: o.signal, maxTokens: 1500, schema: DEV_FACTS_SCHEMA, system: DEV_FACTS_SYSTEM,
      parts: [{text: `Notes${label ? ` (${label})` : ""}:\n${x.section.text}\n\nList the facts in these notes, at most ${SBSECT.SIZES.small.perSection + 7}.`}]}));
    let unsup = 0; const seen = [];
    const facts = (a.data.facts || []).map(f => aiTidyText(f)).filter(f => f.length > 12 && f.length < 400).filter(f => { if (!aiBasisOk(f, x.section.text)) { unsup++; return false; } const t = aiKeyTokens(f); if (seen.some(s2 => aiJaccard(t, s2) >= 0.7)) return false; seen.push(t); return true; });
    return {facts, unsup, truncated: a.truncated};
  })().catch(e => { x.section.factsP = null; throw e; });
  // as many as asked for, spread across the part (for "Auto", all of them up to the cap)
  return x.section.factsP.then(F => { let facts = F.facts; if (facts.length > cap) { const k = facts.length / cap; facts = Array.from({length: cap}, (_, i) => facts[Math.floor(i * k)]); } return Object.assign({}, F, {facts}); });
}
async function aiDevFactCards(x, o, corpus){
  // "Auto": every fact the part has (keeping 10 of 14 dropped core facts on the stand-in model); a set number: that many, spread out
  const label = SBSECT.label(x.section), auto = !o.n, cap = auto ? SBSECT.SIZES.small.perSection + 7 : Math.max(x.count, 1);
  const F = await aiDevFacts(x, o, cap), facts = F.facts, unsup = F.unsup, a = {truncated: F.truncated};
  if (!facts.length) return null;
  const b = await aiRetry(() => aiCall({task: o.light ? "cards-light" : "cards", signal: o.signal, maxTokens: 2500, schema: DEV_FACT_CARDS_SCHEMA, system: DEV_FACT_CARDS_SYSTEM,
    parts: [{text: `${o.devCtx || ""}\nTopic: ${label || x.section.title || "the notes"}\nFacts:\n${facts.map((f, i) => `${i + 1}. ${f}`).join("\n")}\n\nWrite one card for each of the ${facts.length} facts, numbered the same.`}]}));
  const list = (b.data.cards || []).filter(c => c && Number(c.n) >= 1 && Number(c.n) <= facts.length);
  const g = aiGateCards(list, {max: cap + 2, corpus, copy: o.copy});
  // Each card comes from a fact already checked against the notes, so only a new number or name is worth a "Check" mark: the word
  // overlap test marked correct, reworded cards (14 of 29 on the stand-in model)
  g.cards.forEach(c => { c.check = aiBasisOk(c.front + " " + c.back, x.section.text + " " + facts.join(" ")) || !/\d|(?<=[a-z,;:] )[A-Z]/.test(c.front + " " + c.back) ? "" : (aiGroundNote(c.front + " " + c.back, corpus) || "Check this against your material"); });
  return {cards: g.cards, title: b.data.deckTitle, truncated: a.truncated || b.truncated, vague: g.dropped.vague, unsup};
}
/* Quiz questions for a small model, from the same facts: it writes the question, the right answer, three wrong ones and why; Studyboard
   shuffles the options and records which one is right, so the answer key can't come out wrong (small models often mix up option
   numbers). Then the model takes its own quiz (aiDevCheckQuiz) as before. */
const DEV_FACT_QUIZ_SCHEMA = {type: "OBJECT", properties: {title: {type: "STRING"}, questions: {type: "ARRAY", items: {type: "OBJECT", properties: {
  n: {type: "INTEGER"}, stem: {type: "STRING"}, answer: {type: "STRING"}, wrong: {type: "ARRAY", items: {type: "STRING"}}, why: {type: "STRING"}}, required: ["n", "stem", "answer", "wrong", "why"]}}}, required: ["questions"]};
const DEV_FACT_QUIZ_SYSTEM = "You write multiple-choice practice questions from facts. For each numbered fact, write one question with the same number. stem: a clear question that the fact answers, using the fact's own terms, without giving the answer away. answer: the correct answer, short, in the fact's own words. wrong: three wrong answers that a student who hasn't studied could believe: the same kind of thing and about the same length as the answer, but clearly wrong according to the facts. why: one sentence on why the answer is right. Example: fact \"Glycolysis takes place in the cytoplasm.\" gives stem \"Where in the cell does glycolysis take place?\", answer \"The cytoplasm\", wrong [\"The mitochondrial matrix\", \"The nucleus\", \"The inner mitochondrial membrane\"], why \"Glycolysis happens in the cytoplasm, before anything enters the mitochondria.\"";
async function aiDevFactQuiz(x, o){
  const F = await aiDevFacts(x, o, Math.max(x.count, 1)), facts = F.facts.slice(0, Math.max(x.count, 1));
  if (!facts.length) return null;
  const label = SBSECT.label(x.section);
  if (o.onStep) o.onStep(`writing ${facts.length} question${facts.length === 1 ? "" : "s"}…`);
  const b = await aiRetry(() => aiCall({task: o.light ? "quiz-light" : "quiz", signal: o.signal, maxTokens: 2500, schema: DEV_FACT_QUIZ_SCHEMA, system: DEV_FACT_QUIZ_SYSTEM,
    parts: [{text: `${o.devCtx || ""}\nTopic: ${label || x.section.title || "the notes"}\nFacts:\n${facts.map((f, i) => `${i + 1}. ${f}`).join("\n")}\n\nWrite one question for each of the ${facts.length} facts, numbered the same.`}]}));
  const key = t => aiKeyTokens(t).join(" ") || String(t).toLowerCase().trim();
  const out = (b.data.questions || []).map(q => {
    const n = Number(q.n), answer = aiTidyText(q.answer || ""), stem = aiTidyText(q.stem || "");
    if (!stem || !answer || !(n >= 1 && n <= facts.length)) return null;
    const wrong = []; (Array.isArray(q.wrong) ? q.wrong : []).map(w => aiTidyText(w || "")).forEach(w => { if (w && key(w) !== key(answer) && !wrong.some(v => key(v) === key(w))) wrong.push(w); });
    if (wrong.length < 2) return null;
    // the right answer's place, from the stem (stable, and different from question to question)
    const options = wrong.slice(0, 3), at = [...stem].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) % (options.length + 1);
    options.splice(at, 0, answer);
    return {type: "single", stem, options, correct: [at], rationale: aiTidyText(q.why || "") || facts[n - 1], source: x.section.title.slice(0, 60)};
  }).filter(Boolean);
  return {questions: out, title: b.data.title, truncated: F.truncated || b.truncated};
}
/* How fast the AI on THIS computer is, learned from the sets it made: seconds per card (or question) and per part, averaged over
   the last few sets. It's what the "On this computer: about 2 minutes" estimate is made from. Kept on this device only. */
const AI_SPEED_KEY = "studyboard:devSpeed";
function aiDevSpeed(){ try { return JSON.parse(localStorage.getItem(AI_SPEED_KEY) || "{}") || {}; } catch (e) { return {}; } }
function aiDevSpeedNote(kind, secs, items, parts){
  try { const S = aiDevSpeed(), per = Math.max(0.3, (secs - parts * 2) / items), old = S[kind];
    S[kind] = {per: old ? old.per * 0.6 + per * 0.4 : per, part: 2, n: (old ? old.n : 0) + 1, engine: (DEVAI && DEVAI.kind) || ""};
    localStorage.setItem(AI_SPEED_KEY, JSON.stringify(S)); } catch (e) {}
}
// Seconds for n cards and q questions on this computer, or null before it has made a set
function aiDevEstimate(n, q, parts){
  const S = aiDevSpeed(); if (!S.card && !S.question) return null;
  const c = S.card ? S.card.per : S.question.per * 0.8, qq = S.question ? S.question.per : c * 1.6;
  return Math.round((n || 0) * c + (q || 0) * qq + (parts || 4) * 2 * ((n ? 1 : 0) + (q ? 1 : 0)));
}
const aiDur = s => s < 50 ? `${Math.max(10, Math.round(s / 10) * 10)} seconds` : s < 90 ? "about a minute" : s < 150 ? "about 2 minutes" : `about ${Math.round(s / 60)} minutes`;
async function aiCardsBySection(o){
  const plan = SBSECT.plan(o.secs, o.n, o.kind), n = plan.length, dev = aiOnDevice(); let done = 0, made = 0;
  // On the device, "Auto" aims for the whole set in about a minute: after each part, the parts still to do get as many cards as
  // the time left allows at the speed so far (at least 2 each, so every part is still covered)
  const t0 = Date.now(), BUDGET = 60000;
  const fit = x => { if (!dev || o.n || !made || !done) return x; const per = (Date.now() - t0) / made, left = n - done, room = Math.max(0, BUDGET - (Date.now() - t0));
    return Object.assign({}, x, {count: Math.max(Math.min(2, x.count), Math.min(x.count, Math.floor(room / per / left)))}); };
  const tell = () => { if (o.onStatus) o.onStatus(`Making flashcards: ${made} card${made === 1 ? "" : "s"} so far, part ${Math.min(done + 1, n)} of ${n}`); };
  // on the device, the answer being written shows in the status line too
  const live = dev && o.onStatus ? m => { const w = /writing… (\d+) words?/.exec(m); if (w) o.onStatus(`Making flashcards: ${made} card${made === 1 ? "" : "s"} so far, part ${Math.min(done + 1, n)} of ${n} (writing ${w[1]} words)`); } : undefined;
  const ask = (x, i, again) => aiRetry(() => aiCall({task: o.light ? "cards-light" : "cards", signal: o.signal, onStatus: live, maxTokens: 6000, schema: dev ? DEV_CARD_SCHEMA : CARD_SCHEMA, system: dev ? DEV_CARD_SYSTEM + DEV_CARD_EXAMPLE : o.system,
    parts: dev ? [{text: `${o.devCtx || o.ctx}\n\nNotes${SBSECT.label(x.section) ? ` (${SBSECT.label(x.section)})` : ""}:\n${x.section.text}\n\nMake exactly ${x.count} flashcard${x.count === 1 ? "" : "s"} from these notes, each about a different fact: the most important ones, spread across all of these notes.${(x.terms || []).length ? ` Key terms here (name each one on the front of a card): ${x.terms.join("; ")}.` : ""}${again ? " Your last answer had too few usable cards: give each card a real question and a complete answer." : ""}`}]
      : [{text: `${o.ctx}\n\n${AI_PART(x, i, n)}`}].concat(aiFigParts(x), {text: `Make exactly ${x.count} flashcard${x.count === 1 ? "" : "s"} from this part only: its most important ideas, one idea per card. Other parts of the material are covered separately, so stay within this one.${aiFigAsk(x)}${again ? " Your last answer had too few usable cards: write complete cards, each testing one fact from this part in its own wording." : ""}`})}));
  const res = await aiPool(plan, dev ? 1 : 3, async (x0, i) => {
    let unsup = 0;
    const x = fit(x0), corpus = aiCorpus([x.section.text]);
    if (dev) x.terms = aiKeyTerms(x.section.text, Math.max(1, x.count));
    if (dev && i === 0) tell();
    if (dev && DEV_STEPS.facts && o.facts) { const f = await aiDevFactCards(x, o, corpus).catch(e => { if (e && (e.name === "AbortError" || e.code === "aborted")) throw e; return null; });
      if (f && f.cards.length >= Math.min(2, x.count)) { done++; made += f.cards.length; if (dev) tell(); else if (o.onStatus) o.onStatus(`Making flashcards: ${done} of ${n} parts done`); f.cards.forEach(c => { c.source = c.source || x.section.title.slice(0, 60); }); if (o.onCards) try { o.onCards(f.cards); } catch (e) {} return f; } }
    // on the device each card's basis is checked against the notes first, so the word-overlap test (which marks reworded but true
    // cards "Mostly not in your material") is left out: only a number or name that isn't in the notes earns a Check mark
    const devCheck = c => aiBasisOk(c.front + " " + c.back, x.section.text) || !/\d|(?<=[a-z,;:] )[A-Z]/.test(c.front + " " + c.back) ? "" : (aiGroundNote(c.front + " " + c.back, corpus) || "Check this against your material");
    const gate = r => { const list = (r.data.cards || []).filter(c => !dev || (c && aiBasisOk(c.basis, x.section.text)) || (unsup++, false)); const g0 = aiGateCards(list, {max: x.count + 2, corpus: dev ? null : corpus, copy: o.copy}); if (dev) g0.cards.forEach(c => { c.check = devCheck(c); }); return g0; };
    let r = await ask(x, i), g = gate(r);
    if (g.cards.length < Math.ceil(x.count / 2) && x.count >= 2) { try { unsup = 0; const r2 = await ask(x, i, true), g2 = gate(r2); if (g2.cards.length > g.cards.length) { r = r2; g = g2; } } catch (e) {} }
    let cards = g.cards, checked = {fixed: 0, dropped: 0};
    // key terms the cards left out: one short request for just those (while the minute allows)
    if (dev && (x.terms || []).length && Date.now() - t0 < BUDGET) {
      const has = t => cards.some(c => (c.front + " " + c.back).toLowerCase().includes(t.toLowerCase()));
      const miss = x.terms.filter(t => !has(t)).slice(0, 4);
      if (miss.length) { try {
        const r3 = await aiRetry(() => aiCall({task: o.light ? "cards-light" : "cards", signal: o.signal, onStatus: live, maxTokens: 2000, schema: DEV_CARD_SCHEMA, system: DEV_CARD_SYSTEM + DEV_CARD_EXAMPLE,
          parts: [{text: `${o.devCtx || o.ctx}\n\nNotes${SBSECT.label(x.section) ? ` (${SBSECT.label(x.section)})` : ""}:\n${x.section.text}\n\nMake exactly ${miss.length} flashcard${miss.length === 1 ? "" : "s"}, one for each of these terms from the notes, naming the term on the front: ${miss.join("; ")}.`}]}));
        const g3 = gate(r3), more = g3.cards.filter(c => !cards.some(k => aiJaccard(aiKeyTokens(k.front), aiKeyTokens(c.front)) >= 0.7));
        cards = cards.concat(more);
      } catch (e) { if (e && (e.name === "AbortError" || e.code === "aborted")) throw e; } }
    }
    if (dev && DEV_STEPS.check && cards.length) { checked = await aiDevCheckCards(x.section, cards, o.signal); cards = checked.cards.map(c => Object.assign(c, {check: aiGroundNote(c.front + " " + c.back, corpus)})); }
    done++; made += cards.length;
    if (dev) tell(); else if (o.onStatus) o.onStatus(`Making flashcards: ${done} of ${n} parts done`);
    cards.forEach(c => { c.source = c.source || x.section.title.slice(0, 60); });
    if (o.onCards && cards.length) try { o.onCards(cards); } catch (e) {}
    return {cards, title: r.data.deckTitle, truncated: r.truncated, vague: g.dropped.vague, unsup: unsup + checked.dropped, fixed: checked.fixed};
  }, o.signal);
  const ok = res.filter(x => x && !x.error);
  if (!ok.length) throw (res.find(x => x && x.error) || {}).error || aiErr("empty", "Couldn't make cards from that. Try again.");
  if (dev && made >= 4) aiDevSpeedNote("card", (Date.now() - t0) / 1000, made, n);
  const missed = res.length - ok.length;
  return {data: {cards: ok.flatMap(x => x.cards), deckTitle: (ok.find(x => x.title) || {}).title || ""}, truncated: ok.some(x => x.truncated), parts: n, missed, vague: ok.reduce((m, x) => m + (x.vague || 0), 0), unsup: ok.reduce((m, x) => m + (x.unsup || 0), 0), fixed: ok.reduce((m, x) => m + (x.fixed || 0), 0)};
}
// On the device, a quiz in fewer, bigger parts: each part is three requests (facts, questions, check) and each re-reads its text
// first, so 10 questions over 8 parts of a slide deck was 24 requests and minutes before the first question. Neighbouring parts
// are joined until a part asks about 4 questions or its text would crowd the model's memory (E4B's is twice the smaller ones').
function aiQuizJoin(plan){
  const room = Math.max(700, Math.floor(((typeof DEVAI !== "undefined" && DEVAI.ctx) || 4096) * 0.28)), out = [];
  plan.forEach(x => { const l = out[out.length - 1], w = s => s.words || SBSECT.words(s.text || "");
    if (l && l.count + x.count <= 4 && w(l.section) + w(x.section) <= room) {
      const a = l.section, b = x.section;
      l.section = {title: a.title && b.title && a.title !== b.title ? `${a.title} · ${b.title}`.slice(0, 120) : (a.title || b.title), path: a.path, text: a.text + "\n\n" + (b.title && b.title !== a.title ? b.title + "\n" : "") + b.text,
        words: w(a) + w(b), pages: (a.pages || []).concat(b.pages || []), figs: (a.figs || []).concat(b.figs || [])};
      l.count += x.count;
    } else out.push({section: x.section, count: x.count}); });
  return out;
}
window.__sbQuizJoin = aiQuizJoin;
async function aiQuizBySection(o){
  const dev = aiOnDevice(), plan0 = SBSECT.plan(o.secs, o.n, o.kind), plan = dev && o.quizOnly ? aiQuizJoin(plan0) : plan0, n = plan.length, qt0 = Date.now(); let done = 0;
  const ask = (x, i, again) => aiRetry(() => aiCall({task: o.light ? "quiz-light" : "quiz", signal: o.signal, maxTokens: 9000, schema: QUIZ_SCHEMA, system: AI_QUIZ_SYSTEM + " " + AI_GROUND,
    parts: [{text: `${o.ctx}\n\n${AI_PART(x, i, n)}`}].concat(aiFigParts(x), {text: `Write exactly ${x.count} practice question${x.count === 1 ? "" : "s"} from this part only. Every question must be answerable from this part, and its rationale must say where.${aiFigAsk(x)}${again ? " Your last answer had too few usable questions: write complete questions with their options, correct answers and rationales." : ""}`})}));
  const res = await aiPool(plan, dev ? 1 : 3, async (x, i) => {
    const corpus = aiCorpus([x.section.text]), gate = r => aiGateQuestions(aiCleanQuestions(r.data.questions), {max: x.count + 1, corpus, copy: o.copy});
    let r = null, g = null;
    // a small model: the facts, then one question per fact (aiDevFactQuiz); the usual way if that gives too few
    // say which step it's on: a small model takes minutes per part, and one unchanging line looks stuck
    const step = t => { if (o.onStatus) o.onStatus(n > 1 ? `Writing the quiz, part ${i + 1} of ${n}: ${t}` : `Writing the quiz: ${t}`); };
    if (dev && DEV_STEPS.facts) { step("finding the key facts…"); const f = await aiDevFactQuiz(x, Object.assign({}, o, {onStep: step})).catch(e => { if (e && (e.name === "AbortError" || e.code === "aborted")) throw e; return null; });
      if (f) { const fr = {data: {questions: f.questions, title: f.title}, truncated: f.truncated}, fg = gate(fr); if (fg.questions.length >= Math.min(2, x.count)) { r = fr; g = fg; } } }
    if (!r) { if (dev) step("writing the questions…"); r = await ask(x, i); g = gate(r); }
    if (g.questions.length < Math.ceil(x.count / 2) && x.count >= 2 && !(dev && DEV_STEPS.facts)) { try { const r2 = await ask(x, i, true), g2 = gate(r2); if (g2.questions.length > g.questions.length) { r = r2; g = g2; } } catch (e) {} }
    let keep = g.questions, wrong = 0;
    if (dev && DEV_STEPS.solve && keep.length) { step("checking the answers…"); const c = await aiDevCheckQuiz(x.section, keep, o.signal); keep = c.questions; wrong = c.dropped; }
    if (o.onStatus) o.onStatus(`Writing the quiz: ${++done} of ${n} parts done`);
    if (o.onQuestions && keep.length) try { o.onQuestions(keep); } catch (e) {}
    // the questions as the AI wrote them, for the ones kept (matched by the cleaned question: cleaning takes "Select all that apply" off it)
    const kept = new Set(keep.map(k => k.stem));
    return {questions: (r.data.questions || []).filter(q => { const c = aiCleanQuestions([q])[0]; return !!c && kept.has(c.stem); }), title: r.data.title, truncated: r.truncated, wrong};
  }, o.signal);
  const ok = res.filter(x => x && !x.error);
  if (!ok.length) throw (res.find(x => x && x.error) || {}).error || aiErr("empty", "Couldn't write a quiz from that. Try again.");
  if (dev) { const nq = ok.reduce((m, x) => m + (x.questions || []).length, 0); if (nq >= 3) aiDevSpeedNote("question", (Date.now() - qt0) / 1000, nq, n); }
  return {data: {questions: ok.flatMap(x => x.questions), title: (ok.find(x => x.title) || {}).title || ""}, truncated: ok.some(x => x.truncated), parts: n, missed: res.length - ok.length, wrong: ok.reduce((m, x) => m + (x.wrong || 0), 0)};
}
// A PDF read on this device, page by page: each page's lines with their font size (headings are bigger), and, when figures are
// wanted (an engine that can see pictures), which pages hold a real figure (a diagram, chart or labelled picture), rendered as a
// picture to send with that page's section. Only those pages are sent as pictures: text pages stay text.
//   A figure: images covering 12%+ of the page (a picture-only page: 5%+), or a dense vector drawing (120+ shapes). Not a
//   figure: a logo or background that sits in the same place on half the pages or more, or a small icon.
const AI_FIG = {area: 0.12, areaBare: 0.05, paths: 120, perPdf: 16, perSection: 4, px: 1100, quality: 0.8};
async function aiPdfPages(u8, opts){
  opts = opts || {};
  try {
    if (typeof loadPdfJs !== "function") return [];
    await loadPdfJs();
    const lib = window.pdfjsLib, OPS = lib.OPS || {}, doc = await lib.getDocument({data: u8.slice(), ...PDF_OPTS}).promise, pages = [];
    const mul = (m, t) => [t[0] * m[0] + t[1] * m[2], t[0] * m[1] + t[1] * m[3], t[2] * m[0] + t[3] * m[2], t[2] * m[1] + t[3] * m[3], t[4] * m[0] + t[5] * m[2] + m[4], t[4] * m[1] + t[5] * m[3] + m[5]];
    const IMG = new Set([OPS.paintImageXObject, OPS.paintInlineImageXObject, OPS.paintImageMaskXObject, OPS.paintImageXObjectRepeat].filter(x => x != null));
    for (let i = 1; i <= Math.min(doc.numPages, 300); i++) {
      const page = await doc.getPage(i), tc = await page.getTextContent(), lines = [];
      let cur = null;
      tc.items.forEach(it => {
        const str = it.str || "", y = it.transform ? it.transform[5] : 0, size = it.transform ? Math.hypot(it.transform[2], it.transform[3]) || it.height || 0 : it.height || 0;
        if (!cur || Math.abs(y - cur.y) > Math.max(2, size * 0.5)) { if (cur && cur.text.trim()) lines.push({text: cur.text.replace(/\s+/g, " ").trim(), size: cur.size}); cur = {y, text: "", size: 0}; }
        cur.text += (cur.text && !/\s$/.test(cur.text) && str && !/^\s/.test(str) ? " " : "") + str;
        if (str.trim()) cur.size = Math.max(cur.size, size);
        if (it.hasEOL) { if (cur.text.trim()) lines.push({text: cur.text.replace(/\s+/g, " ").trim(), size: cur.size}); cur = null; }
      });
      if (cur && cur.text.trim()) lines.push({text: cur.text.replace(/\s+/g, " ").trim(), size: cur.size});
      const pg = {n: i, lines, imgs: [], paths: 0};
      if (opts.figures) {
        // where each image lands on the page: the transform in force when it's painted, applied to the image's unit square
        try {
          const ol = await page.getOperatorList(), v = page.view || [0, 0, 612, 792], area = Math.abs((v[2] - v[0]) * (v[3] - v[1])) || 1;
          let m = [1, 0, 0, 1, 0, 0]; const stack = [];
          for (let k = 0; k < ol.fnArray.length; k++) {
            const fn = ol.fnArray[k], a = ol.argsArray[k];
            if (fn === OPS.save) stack.push(m);
            else if (fn === OPS.restore) m = stack.pop() || m;
            else if (fn === OPS.transform && a) m = mul(m, a);
            else if (fn === OPS.paintFormXObjectBegin) { stack.push(m); if (a && Array.isArray(a[0]) && a[0].length === 6) m = mul(m, a[0]); }
            else if (fn === OPS.paintFormXObjectEnd) m = stack.pop() || m;
            else if (fn === OPS.constructPath) pg.paths++;
            else if (IMG.has(fn)) { const f = Math.abs(m[0] * m[3] - m[1] * m[2]) / area; if (f > 0.002) pg.imgs.push({f: Math.min(1, f), at: Math.round(m[4] / 20) + "," + Math.round(m[5] / 20) + ":" + Math.round(f * 50)}); }
          }
        } catch (e) {}
      }
      pages.push(pg);
      try { page.cleanup && page.cleanup(); } catch (e) {}
    }
    if (opts.figures) {
      // the same picture in the same place on half the pages or more: a logo or a slide background, never a figure
      const seen = {}; pages.forEach(p => new Set(p.imgs.map(x => x.at)).forEach(k => { seen[k] = (seen[k] || 0) + 1; }));
      const rep = k => pages.length >= 3 && seen[k] >= pages.length * 0.5;
      pages.forEach(p => {
        const f = Math.min(1, p.imgs.filter(x => !rep(x.at)).reduce((n, x) => n + x.f, 0)), bare = p.lines.reduce((n, l) => n + SBSECT.words(l.text), 0) < 15;
        p.score = f + Math.min(0.5, p.paths / 400);
        p.figure = f >= AI_FIG.area || (bare && f >= AI_FIG.areaBare) || p.paths >= AI_FIG.paths;
      });
      // the clearest figures first, at most perPdf of them, rendered on this device
      const pick = pages.filter(p => p.figure).sort((a, b) => b.score - a.score).slice(0, AI_FIG.perPdf);
      for (const p of pick) {
        try {
          const page = await doc.getPage(p.n), v0 = page.getViewport({scale: 1}), sc = AI_FIG.px / Math.max(v0.width, v0.height), vp = page.getViewport({scale: sc});
          const cv = document.createElement("canvas"); cv.width = Math.round(vp.width); cv.height = Math.round(vp.height);
          const cx = cv.getContext("2d"); cx.fillStyle = "#fff"; cx.fillRect(0, 0, cv.width, cv.height);
          await page.render({canvasContext: cx, viewport: vp}).promise;
          p.img = cv.toDataURL("image/jpeg", AI_FIG.quality).split(",")[1] || "";
          cv.width = cv.height = 0;
        } catch (e) { p.img = ""; }
      }
    }
    try { doc.destroy(); } catch (e) {}
    return pages.map(p => ({n: p.n, lines: p.lines, figure: !!p.figure, score: p.score || 0, img: p.img || ""}));
  } catch (e) { return []; }
}
if (window.__SB_TEST) window.__sbPdfPages = aiPdfPages;
/* The AI on this device reads text only, so photos and scanned PDFs have their words read on the device first (01-ocr.js): a photo
   becomes a text source; a scanned PDF keeps its pages, with each line's height standing in for its font size, so its headings
   still split it into sections. A PDF with real text is left as it is. Returns notes for the review screen. */
async function aiDevReadSources(sources, onStatus, signal){
  const notes = [];
  for (const s of sources) {
    const d = s.part && s.part.inline_data, mime = d && (d.mime_type || "");
    if (d && /^image\//.test(mime)) {
      if (onStatus) onStatus(`Reading the words in ${s.name || "your picture"} on this device…`);
      const r = await SBOCR.readImage(d, {signal, onProgress: x => onStatus && onStatus(`Reading the words in ${s.name || "your picture"} on this device… ${Math.round(x * 100)}%`)});
      if (r.text.length < 15 || SBOCR.unreadable(r)) throw devUnreadable(r, "picture");
      s.part = {text: `${s.name ? s.name + " (a photo)" : "A photo"}:\n\n${r.text}`}; s.copyText = r.text;
      if (r.conf < OCR.hard) notes.push(`Parts of ${s.name || "your photo"} were hard to read, so check the cards against it.`);
      continue;
    }
    if (s.pdfBytes) {
      const pages = s.pdfPages = await aiPdfPages(s.pdfBytes, {});
      const words = pages.reduce((n, p) => n + p.lines.reduce((m, l) => m + SBSECT.words(l.text), 0), 0);
      if (pages.length && words >= pages.length * 25) continue;
      const r = await SBOCR.readPdf(s.pdfBytes, {onStatus, signal, name: s.name});
      if (r.text.length < 30 || SBOCR.unreadable(r)) throw devUnreadable(r, "file");
      s.ocrPages = r.pages; s.part = {text: r.text}; s.copyText = r.text;
      if (r.cut) notes.push(`${s.name || "Your PDF"} is long, so only its first ${r.pages.length} of ${r.total} pages were read on this device.`);
      if (r.conf < OCR.hard) notes.push(`Parts of ${s.name || "your scan"} were hard to read, so check the cards against it.`);
    }
  }
  return notes;
}
/* Flashcards, quizzes and case studies from notes are what the free on-device AI does least well (about half right on the 8GB one,
   about two thirds on the 16GB one; Studyboard AI Pro about 99%). So the 8GB (and Lite) AI doesn't make them: the student is told
   why, and Pro is the way to them (a new student's free first deck, made in the cloud, still comes). The 16GB AI makes them,
   marked as made by Studyboard AI Free, to look over, with a line that Pro makes them at about 99%. */
// (tests of the on-device pipeline: window.__SB_DEV16 has the test AI stand in for the 16GB one)
const aiDevWeak = () => { try { if (window.__SB_TEST && window.__SB_DEV16) return false; return aiOnDevice() && typeof devTier === "function" && ["8", "lite"].includes(devTier()); } catch (e) { return false; } };
const AI_NOTES16_MSG = "Flashcards and quizzes from your notes need Studyboard AI Pro on this computer: Studyboard AI Free 8GB gets too many of them wrong.";
// (named for the AI that made them: "Free AI Draft" read like a free sample of Pro)
// (said for what was made: a quiz says questions, never cards)
const aiDraftHtml = kind => { const w = kind === "quiz" ? ["some questions wrong", "higher-quality quizzes"] : kind === "both" ? ["some cards and questions wrong", "higher-quality flashcards and quizzes"] : ["some cards wrong", "higher-quality flashcards"];
  return `<div class="ai-draft"><span class="ai-draft-tag">Made by Studyboard AI Free</span><span class="ai-draft-t"><b>Look ${kind === "quiz" ? "this quiz" : "these"} over before you study:</b> <span>the free AI gets ${w[0]}. Studyboard AI Pro makes ${w[1]}.</span> <button type="button" class="link-btn" data-act="plan-open" data-reason="Studyboard AI Pro makes ${w[1]} from your notes.">See Pro</button></span></div>`; };
if (window.__SB_TEST) window.__aiDraftHtml = aiDraftHtml;
function aiNotes16Sheet(){
  openSheet(`<form class="sheet ai-n16">${head("Cards From Your Notes")}
    <div class="sheet-body">
      <p style="margin:0">Making flashcards and quizzes from notes is the hardest job for an AI. <b>Studyboard AI Free 8GB</b> gets too many of them wrong, so it doesn't make them here: we'd rather you study from cards you can trust.</p>
      <div class="ai-n16-pro"><span class="ai-draft-tag">Pro</span><span><b>Studyboard AI Pro</b> makes high-quality ones from your notes, slides and readings, on any device.</span></div>
      <p class="mini" style="margin:0">Studyboard AI Free still helps with your planner and quick questions, and you can always make a deck yourself or quiz yourself from one you have.</p>
    </div>
    <div class="sheet-foot"><span class="spacer"></span><button type="button" class="btn" data-act="close">Not Now</button><button type="button" class="btn ai-tier-get" data-act="plan-open" data-reason="Studyboard AI Pro makes higher-quality flashcards and quizzes from your notes.">See Pro</button></div>
  </form>`);
}
async function aiMakeStudySet(opts, onStatus){
  const {sources, style, difficulty, cards, quiz, cases, caseCount, caseStyle, cardCount, quizCount, courseName, signal} = opts;
  // (the 8GB AI doesn't make study material from notes; a new student's free first deck, made in the cloud, still comes)
  if (aiDevWeak() && (cards || quiz || cases) && !(cards && opts.first && typeof aiFirstDeckOk === "function" && aiFirstDeckOk())) throw Object.assign(aiErr("needs-pro", AI_NOTES16_MSG), {notes16: true});
  const readNotes = aiOnDevice() ? await aiDevReadSources(sources, onStatus, signal) : [];
  const diff = difficulty === "easier" ? "Keep it approachable: core facts and main ideas." : difficulty === "harder" ? "Make it challenging: application, analysis and tricky distinctions." : "Mix easier recall with harder application.";
  const ctx = `Course: ${courseName || "not given"}. Student's style and instructions (follow them exactly; if they name an exam or describe a professor's format, match its structure and difficulty, using the material's own wording; where they conflict with your defaults, they win): ${style || "Clear, exam-focused study material."} Difficulty: ${diff}`;
  // the AI on this device gets only what changes its cards: the course, and the student's own style and difficulty if they set them
  const devCtx = `Course: ${courseName || "not given"}.${style && style !== "Clear, exam-focused study material." ? ` The student asked for: ${String(style).slice(0, 400)}` : ""}${difficulty === "easier" ? " Keep it approachable." : difficulty === "harder" ? " Make it challenging: include how and why, not only what." : ""}`;
  const parts = sources.map(s => s.part);
  const corpus = sources.every(s => s.part && typeof s.part.text === "string") ? aiCorpus(sources.map(s => s.part.text)) : null;
  // The words of the material, to catch anything copied instead of restated (a PDF's text is read on this device)
  await Promise.all(sources.map(async s => { if (s.copyText == null && s.pdfBytes) s.copyText = await aiPdfText(s.pdfBytes); }));
  const copy = aiCopyIndex(sources.map(s => (s.part && typeof s.part.text === "string" ? s.part.text : "") || s.copyText || "").filter(Boolean));
  const nCards = cardCount === "auto" ? 0 : Number(cardCount) || 0, nQuiz = Number(quizCount) || 10;
  const jobs = [];
  const CARD_SYSTEM = "You write excellent flashcards for students. Each card tests exactly one idea. Fronts are short (a term, a question of at most 20 words, or a sentence with ____ for a cloze). Backs are accurate and concise (1 to 2 sentences). Favor high-yield, exam-relevant content: definitions, mechanisms, comparisons, steps, normal values, and key priorities where relevant. Every card must be answerable from the material alone. No two cards may ask the same thing, and skip trivia such as the lecture title, agenda, instructor names and logistics. " + AI_GROUND + " " + AI_RULES;
  // Long material, read on this device: one section at a time (the pipeline, 01-ai-sections.js); short material: one request, as before
  // a small engine (the AI on this device) always works in short sections
  const kind = opts.engine === "small" || aiOnDevice() ? "small" : "cloud";
  const secs = (cards || quiz) ? await aiSectionsOf(sources, kind) : null;
  if (secs) onStatus && onStatus(secs.length === 1 ? "Reading your material…" : `Reading your material in ${secs.length} parts…`);
  // A new student's first set: made free by Studyboard's cloud AI (01-ai-first.js); the device makes it if that isn't available
  const cardsJob = () => secs ? aiCardsBySection({secs, kind: kind, n: nCards, ctx, devCtx, signal, light: opts.light, system: CARD_SYSTEM, copy, onStatus, facts: !!quiz, onCards: opts.onCards}) : null;
  let fromCloud = false;
  if (cards && opts.first && !(style && style !== "Clear, exam-focused study material.") && aiOnDevice() && aiFirstDeckOk()) jobs.push(aiFirstDeck({sources, courseName, count: nCards, signal, onStatus}).then(f => { if (!f) return cardsJob() || cardsOne(); fromCloud = true; return {data: {cards: f.cards, deckTitle: f.deckTitle}, truncated: false}; }));
  else if (cards && secs) jobs.push(cardsJob());
  else if (cards) jobs.push(cardsOne());
  function cardsOne(){ return aiRetry(() => aiCall({task: opts.light ? "cards-light" : "cards", signal, maxTokens: 24000, onStatus, parts: parts.concat({text: `${ctx}\n\nMake ${nCards ? "exactly " + nCards + " flashcards (a few more is fine if the material truly needs them)" : "as many flashcards as the material supports well: roughly one per key idea, usually 15 to 40, at most 60"} from the material above. Spread them across all of its topics in proportion to how much it says about each.`}),
    schema: aiOnDevice() ? DEV_CARD_SCHEMA : CARD_SCHEMA, system: aiOnDevice() ? CARD_SYSTEM + DEV_CARD_EXAMPLE : CARD_SYSTEM})); }
  if (quiz && secs) jobs.push(aiQuizBySection({secs, kind: kind, n: nQuiz, quizOnly: !cards, ctx, devCtx, signal, light: opts.light, copy, onStatus, onQuestions: opts.onQuestions}));
  else if (quiz) jobs.push(aiRetry(() => aiCall({task: opts.light ? "quiz-light" : "quiz", signal, maxTokens: 32000, onStatus, schema: QUIZ_SCHEMA, parts: parts.concat({text: `${ctx}\n\nWrite exactly ${quizCount} practice questions from the material above, spread across all of its topics. Every question must be answerable from the material, and its rationale must say where.`}),
    system: AI_QUIZ_SYSTEM + " " + AI_GROUND})));
  if (cases) jobs.push(aiRetry(() => aiCall({task: opts.light ? "cases-light" : "cases", signal, maxTokens: 24000, onStatus, schema: CASE_SCHEMA, parts: parts.concat({text: `${ctx}\n${aiCaseStyleText(caseStyle, courseName)}\n\nWrite ${caseCount || 1} case stud${Number(caseCount) === 1 ? "y" : "ies"} from the material above.`}), system: CASE_SYSTEM})));
  const settled = await Promise.allSettled(jobs);
  const failed = settled.filter(x => x.status === "rejected");
  if (failed.length === settled.length) throw failed[0].reason;
  const res = settled.map(x => x.status === "fulfilled" ? x.value : {data: {}, truncated: false});
  let k = 0, out = {cards: [], questions: [], cases: [], title: "", quizTitle: "", truncated: false, partial: failed.length ? failed[0].reason.message : "", notes: readNotes.slice()};
  const missedParts = res.reduce((m, r) => m + (r && r.missed ? r.missed : 0), 0);
  if (fromCloud) out.notes.push("Your flashcards were made free by Studyboard's cloud AI, as a first set. From now on, the AI on your computer makes them.");
  // made by the free AI on this computer: a draft to look over (aiDraftHtml)
  out.draft = aiOnDevice() && !fromCloud;
  if (missedParts) out.notes.push(`${missedParts} part${missedParts === 1 ? "" : "s"} of your material couldn't be turned into cards or questions this time.`);
  if (cards) { const r = res[k++], g = aiGateCards(r.data.cards, {max: nCards ? nCards : 60, corpus, copy}); out.cards = g.cards; out.title = aiTidyText(r.data.deckTitle); out.truncated = out.truncated || r.truncated;
    const dr = []; if (g.dropped.dup) dr.push(g.dropped.dup + " repeated"); if (g.dropped.long) dr.push(g.dropped.long + " too long for one card"); if (g.dropped.empty) dr.push(g.dropped.empty + " incomplete"); if (dr.length) out.notes.push("Left out " + dr.join(", ") + " flashcard" + (g.dropped.dup + g.dropped.long + g.dropped.empty === 1 ? "" : "s") + ".");
    const vague = g.dropped.vague + (r.vague || 0);
    if (vague) out.notes.push(`Left out ${vague} flashcard${vague === 1 ? "" : "s"} that pointed to your notes instead of giving the answer.`);
    if (r.unsup) out.notes.push(`Left out ${r.unsup} flashcard${r.unsup === 1 ? "" : "s"} that didn't hold up when checked against your material.`);
    if (r.fixed) out.notes.push(`Corrected ${r.fixed} answer${r.fixed === 1 ? "" : "s"} after checking them against your material.`);
    if (g.dropped.copied) out.notes.push(`Left out ${g.dropped.copied} flashcard${g.dropped.copied === 1 ? "" : "s"} that copied your material word for word instead of restating it.`); }
  if (quiz) { const r = res[k++], g = aiGateQuestions(aiCleanQuestions(r.data.questions), {max: nQuiz, corpus, copy}); out.questions = g.questions; out.quizTitle = aiTidyText(r.data.title); out.truncated = out.truncated || r.truncated;
    if (r.wrong) out.notes.push(`Left out ${r.wrong} question${r.wrong === 1 ? "" : "s"} whose answer didn't hold up when checked against your material.`);
    if (g.dropped.dup + g.dropped.bad) out.notes.push(`Left out ${g.dropped.dup + g.dropped.bad} repeated or malformed question${g.dropped.dup + g.dropped.bad === 1 ? "" : "s"}.`);
    if (g.dropped.copied) out.notes.push(`Left out ${g.dropped.copied} question${g.dropped.copied === 1 ? "" : "s"} that copied your material word for word instead of restating it.`); }
  if (cases) { const r = res[k++]; out.cases = aiCleanCases(r.data.cases).filter(c => !aiCopied(c.scenario, copy) && !(c.questions || []).some(q => [q.stem, q.answer, q.rationale].concat(q.options || []).some(t => aiCopied(t, copy)))); out.truncated = out.truncated || r.truncated; }
  return out;
}

// Question Formats (any number, as chips), then one Exam Style and one Focus, suited to the student's field
function aiStylePickHtml(courseName, keep){
  const o = aiFieldOpts(courseName), k = keep || {formats: [], exam: "", focus: ""};
  const opt = (x, cur) => `<option value="${x[0]}"${x[0] === cur ? " selected" : ""} title="${esc(x[2])}">${esc(x[1])}</option>`;
  const exams = o.exams.length ? `<optgroup label="${esc(o.name)}">${o.exams.map(x => opt(x, k.exam)).join("")}</optgroup>` : "";
  return `<div class="f ai-fmts-f"><span class="lh">Question Formats <span class="hint">pick any, or none for a mix</span></span>
      <div class="ai-fmts" role="group" aria-label="Question formats">${AI_FORMATS.map(x => `<button type="button" class="ai-fmt" data-fmt="${x[0]}" aria-pressed="${k.formats.includes(x[0])}" title="${esc(x[2])}">${esc(x[1])}</button>`).join("")}</div></div>
    <div class="two ai-style-two"><label class="f"><span class="lbl">Exam Style</span><select id="aiExam"><option value="">None</option><optgroup label="General">${AI_GENERAL_EXAMS.map(x => opt(x, k.exam)).join("")}</optgroup>${exams}</select></label>
      <label class="f"><span class="lbl">Focus</span><select id="aiFocus"><option value="">None</option>${o.focus.map(x => opt(x, k.focus)).join("")}</select></label></div>
    <p class="mini" style="margin:0">${o.field === "custom" ? "General styles and focuses, for any field."
      : o.field === "other" ? "Set your Area of Study (in the menu) and the exam styles and focuses suit your field." : `Exam styles and focuses for ${esc(o.name)}, from your ${window.SBAREA && SBAREA.get && SBAREA.get() ? "Area of Study" : "course"}.`} They add to what you wrote.</p>`;
}
const aiStylePicks = root => ({formats: [...root.querySelectorAll(".ai-fmt[aria-pressed=true]")].map(b => b.dataset.fmt), exam: (root.querySelector("#aiExam") || {}).value || "", focus: (root.querySelector("#aiFocus") || {}).value || ""});
document.addEventListener("click", e => { const b = e.target.closest && e.target.closest(".ai-fmt"); if (b) b.setAttribute("aria-pressed", String(b.getAttribute("aria-pressed") !== "true")); });
document.addEventListener("change", e => {
  if (!e.target || e.target.id !== "aiCourse") return;
  const box = document.getElementById("aiStylePick"); if (!box) return;
  box.innerHTML = aiStylePickHtml((courseOf(e.target.value) || {}).name || "", aiStylePicks(box));
  const cs = document.getElementById("aiCaseStyle"); if (cs) { const v = cs.value, t = document.createElement("div"); t.innerHTML = caseStyleSelect("aiCaseStyle", (courseOf(e.target.value) || {}).name || ""); const n = t.firstElementChild; if ([...n.options].some(o => o.value === v)) n.value = v; cs.replaceWith(n); }
});
/* Make Cards (was Create with AI): where it comes from (Files, Paste, Link, Photo), what it's for (the course and, when it has an exam
   coming, that exam with its topics as chips: 99-make-cards.js), what to make, and Customise (counts, formats, exam style, difficulty,
   model) folded away. One primary button. ctx (SBCARDS.make): {courseId, examId, topicId, text, fileId, noteId, title} fills it in. */
function aiStudySheet(deckId, mode, ctx){
  if (inPreview()) { toast("AI features work in the Studyboard app and on your website, not in this preview"); return; }
  if (typeof aiReadyFirst === "function" && aiReadyFirst(() => aiStudySheet(deckId, mode, ctx))) return;
  ctx = ctx && typeof ctx === "object" ? ctx : null;
  const keyK = "ai-create:" + (deckId || "") + (ctx ? ":" + (ctx.fileId || ctx.noteId || ctx.topicId || ctx.courseId || "") : "");
  // one AI creation per deck (or none) at a time: an open one, still working or with your material in it, comes back as you left it
  if (sheetResume(keyK)) return;
  if (aiDevWeak() && !(typeof aiFirstDeckOk === "function" && aiFirstDeckOk())) { aiNotes16Sheet(); return; }
  if (!aiCfg().key) {
    const d0 = deckId ? state.decks[deckId] : null;
    aiSetupSheet(true, mode === "quiz" ? {feature: "Quiz From Slides or Notes", alt: {text: "make a practice quiz from one of your decks.", label: "Quiz From a Deck", act: "qz-from-deck"}}
      : {feature: "Make Cards", alt: d0 ? {text: "add cards to this deck yourself, or paste a list.", label: "Edit Deck", act: "fc-edit", id: d0.id} : {text: "make a deck and add cards yourself, or paste a list.", label: "New Deck", act: "fc-new"}});
    return;
  }
  const deck = deckId ? state.decks[deckId] : null;
  const job = {sources: [], busy: false, key: keyK, ctx};
  // the course: the deck's, else the one it was opened for, else the course page or filter it was opened from
  const courseId = deck ? deck.courseId || "" : ctx && ctx.courseId && courseOf(ctx.courseId) ? ctx.courseId : (ui.tab === "courses" && ui.courseId && courseOf(ui.courseId) ? ui.courseId : ui.filter && ui.filter !== "all" && courseOf(ui.filter) ? ui.filter : "");
  const storedFiles = Object.values(state.files).filter(readableFile);
  const MKC = window.SBCARDS && SBCARDS.forHtml ? SBCARDS : null;
  const tab = (id, label, extra) => `<button type="button" class="mk-tab" role="tab" id="mkTab-${id}" data-mk-tab="${id}" aria-controls="mkPane-${id}" aria-selected="${id === "files"}" tabindex="${id === "files" ? 0 : -1}">${label}${extra || ""}</button>`;
  const linkOn = !!(window.SBLINKCARDS && mode !== "quiz") && !inPreview();
  const title = mode === "quiz" ? "Make a Practice Quiz" : deck ? `Make Cards: ${deck.name}` : "Make Cards";
  openSheet(`<form class="sheet ai-sheet mk-sheet">${head(title)}
    <div class="sheet-body" id="aiBody">
      <div class="mk-tabs" role="tablist" aria-label="Where it comes from">${tab("files", "Files")}${tab("paste", "Paste")}${linkOn ? tab("link", "Link", SBLINKCARDS.badge ? SBLINKCARDS.badge() : "") : ""}${tab("photo", "Photo")}</div>
      <div class="mk-pane" id="mkPane-files" role="tabpanel" aria-labelledby="mkTab-files" data-mk-pane="files">
      <div class="drop" id="aiDrop">
        <p style="margin:0 0 10px"><strong>Add your lecture slides, notes or readings.</strong><br><span class="mini">PDF works best (slides and diagrams are read too), but PowerPoint, Word, images and text work as well. You can add several.</span></p>
        <div class="row-actions" style="justify-content:center"><button type="button" class="btn" id="aiPick">Choose Files</button>${storedFiles.length ? `<select id="aiFromFiles" aria-label="Add a file from your Files"><option value="">Add from your Files…</option>${storedFiles.sort((a, b) => a.name.localeCompare(b.name)).map(f => { const c = courseOf(f.courseId); return `<option value="${esc(f.id)}">${esc(f.name)}${c ? " (" + esc(courseLabel(c)) + ")" : ""}</option>`; }).join("")}</select>` : ""}</div>
        <input type="file" id="aiFile" multiple accept=".pdf,.pptx,.docx,.xlsx,.csv,.txt,.md,.png,.jpg,.jpeg,.webp,.heic,application/pdf,image/*,text/plain" class="sr" tabindex="-1">
      </div></div>
      <div class="mk-pane" id="mkPane-paste" role="tabpanel" aria-labelledby="mkTab-paste" data-mk-pane="paste" hidden>
        <label class="f" id="aiPasteD"><span class="lh">Notes or Text</span><textarea id="aiPaste" style="min-height:130px" placeholder="Paste lecture notes, a study guide or a chapter summary…" data-noenter></textarea></label></div>
      ${linkOn ? `<div class="mk-pane" id="mkPane-link" role="tabpanel" aria-labelledby="mkTab-link" data-mk-pane="link" hidden>${(b => b ? `<p class="mk-pane-badge">${b}</p>` : "")(SBLINKCARDS.badge ? SBLINKCARDS.badge() : "")}${SBLINKCARDS.html()}</div>` : ""}
      <div class="mk-pane" id="mkPane-photo" role="tabpanel" aria-labelledby="mkTab-photo" data-mk-pane="photo" hidden>
        <div class="drop"><p style="margin:0 0 10px"><strong>Photos of your notes, slides or the board.</strong><br><span class="mini">Each photo is read like a page, handwriting too. Take one now or pick from your photos.</span></p>
        <div class="row-actions" style="justify-content:center"><button type="button" class="btn" id="mkPhotoPick">Take or Choose Photos</button></div>
        <input type="file" id="mkPhoto" multiple accept="image/*" class="sr" tabindex="-1"></div></div>
      <ul class="ai-srcs" id="aiSrcs" aria-label="Your material"></ul>
      ${mode === "quiz" ? (deck ? "" : `<label class="f">Course<select id="aiCourse">${courseSelectHtml(courseId)}</select></label>`) : `<fieldset class="mk-for"><legend>What's It For?</legend>
        ${deck ? `<p class="mini" style="margin:0">Adding to <b>${esc(deck.name)}</b>${courseOf(deck.courseId) ? ` in ${esc(courseLabel(courseOf(deck.courseId)))}` : ""}.</p>` : `<label class="f"><span class="lh">Course</span><select id="aiCourse">${courseSelectHtml(courseId)}</select></label>`}
        <div id="mkFor">${MKC ? MKC.forHtml(courseId, ctx, deck) : ""}</div></fieldset>`}
      <fieldset class="mk-what"><legend>Make</legend>
        <div class="mk-kinds" role="group" aria-label="What to make">
          <label class="mk-kind"><input type="checkbox" id="aiCards" checked><span>Flashcards</span></label>
          <label class="mk-kind"><input type="checkbox" id="aiQuiz" checked><span>Practice Quiz</span></label>
          <label class="mk-kind"><input type="checkbox" id="aiCase"><span>Case Study</span></label></div>
      <p class="mini ai-est" id="aiEst" aria-live="polite" hidden></p>
      </fieldset>
      <details class="mk-cust" id="mkCust"><summary>Customise <span class="mini">How many, question style, difficulty</span></summary>
        <div class="mk-cust-b">
        <div class="ai-make" data-mkc="cards"><span class="lh">Flashcards</span>${seg("aiCardN", [["auto", "Auto"], ["10", "10"], ["20", "20"], ["30", "30"], ["50", "50"]], "auto")}</div>
        <div class="ai-make" data-mkc="quiz"><span class="lh">Quiz Questions</span>${seg("aiQuizN", [["5", "5"], ["10", "10"], ["20", "20"], ["30", "30"]], "10")}</div>
        <div class="ai-make" data-mkc="case"><span class="lh">Case Studies</span>${seg("aiCaseN", [["1", "1"], ["2", "2"], ["3", "3"]], "1")}${caseStyleSelect("aiCaseStyle", (courseOf(courseId) || {}).name || "")}<span class="mini">Realistic scenarios from your field that unfold step by step and test how you apply the material.</span></div>
        <label class="f"><span class="lh">Your Own Style or Exam Format <span class="hint">optional, comes first</span></span><textarea id="aiStyle" rows="2" maxlength="1500" placeholder="e.g. AP-style multiple choice with rationales, or my professor's short case-study questions, or 60-minute midterm with 20 multiple choice and 5 short answers" data-noenter></textarea></label>
        <div class="chips ai-recent" id="aiRecent" role="group" aria-label="Your recent styles"></div>
        <div id="aiStylePick">${aiStylePickHtml((courseOf(courseId) || {}).name || "")}</div>
        <div class="f"><span class="lh">Difficulty</span>${seg("aiDiff", [["mixed", "Mixed"], ["easier", "Easier"], ["harder", "Harder"]], "mixed")}</div>
        ${aiModelBar()}
        </div></details>
      ${aiFirstDeckNote()}
      <p class="mini" style="margin:0">${aiCfg().provider === "gemini" ? "On Gemini's free tier, Google may use what you upload to improve its products, so leave out private or sensitive information. " : ""}AI can make mistakes: ${mode === "quiz" ? "your quiz opens as it's written" : "new cards arrive as drafts for you to approve"}, so you can check, edit or delete anything.</p>
      <p class="status-msg" id="aiStatus" style="margin:0" aria-live="polite"></p>
    </div>
    <div class="sheet-foot"><span class="spacer"></span><button type="button" class="btn" data-act="close">Cancel</button><button type="button" class="btn primary" id="aiGo">${AI_ICON} ${mode === "quiz" ? "Make Quiz" : "Make Cards"}</button></div>
  </form>`);
  const sheetEl = dlg.querySelector(".ai-sheet"), inS = q => sheetEl.querySelector(q);
  // the AI on this computer loads (and reads its card instructions) while the student adds their material
  devPrewarm(DEV_CARD_SYSTEM + DEV_CARD_EXAMPLE);
  // On this computer: how long the set will take, from the speed of the sets it made before
  const est = () => {
    const el = inS("#aiEst"); if (!el) return;
    if (!aiOnDevice()) { el.hidden = true; return; }
    const pick = n => (sheetEl.querySelector(`input[name=${n}]:checked`) || {}).value;
    const wc = inS("#aiCards") && inS("#aiCards").checked, wq = inS("#aiQuiz") && inS("#aiQuiz").checked, cv = pick("aiCardN") || "auto";
    const nc = wc ? (cv === "auto" ? 30 : Number(cv) || 30) : 0, nq = wq ? Number(pick("aiQuizN")) || 10 : 0;
    if (!nc && !nq) { el.hidden = true; return; }
    let secs = aiDevEstimate(nc, nq, Math.max(2, Math.ceil(Math.max(nc, nq) / 8)));
    if (secs == null) { el.hidden = false; el.textContent = "Your first set shows how fast the AI on this computer is, so Studyboard can tell you how long the next ones take."; return; }
    if (wc && cv === "auto") secs = Math.min(secs, (wq ? secs - aiDevEstimate(nc, 0, 4) : 0) + 75);
    const what = [nc && (cv === "auto" ? "Auto flashcards" : `${nc} flashcards`), nq && `${nq} quiz questions`].filter(Boolean).join(" and ");
    el.hidden = false;
    el.innerHTML = `On this computer: <b>${aiDur(secs)}</b> for ${esc(what)}.` + (secs > 180 ? ` That's a long wait here${wc && cv !== "auto" ? ": Auto (about 30 cards) is quicker" : ""}. You can tap outside this window and keep using Studyboard while it works; you'll be told when it's ready.` : "");
  };
  // only what's being made shows its count, and Question Formats only when a quiz or a case study is being made
  const kinds = () => {
    const on = {cards: inS("#aiCards").checked, quiz: inS("#aiQuiz").checked, case: inS("#aiCase").checked};
    sheetEl.querySelectorAll("[data-mkc]").forEach(r => { r.hidden = !on[r.dataset.mkc]; });
    const f = inS(".ai-fmts-f"); if (f) f.hidden = !on.quiz && !on.case;
    sheetEl.querySelectorAll(".mk-kind").forEach(l => l.classList.toggle("on", l.querySelector("input").checked));
    const go = inS("#aiGo"); if (go && !job.busy) go.innerHTML = `${AI_ICON} ${on.cards ? "Make Cards" : on.quiz && !on.case ? "Make Quiz" : on.case && !on.quiz ? "Make Case Study" : "Make Cards"}`;
  };
  sheetEl.addEventListener("change", e => { if (/^(aiCardN|aiQuizN)$/.test(e.target.name || "") || /^(aiCards|aiQuiz)$/.test(e.target.id || "")) est(); if (/^(aiCards|aiQuiz|aiCase|aiCourse)$/.test(e.target.id || "")) setTimeout(kinds, 0); });
  est();
  // the source tabs: Files, Paste, Link, Photo (everything added on any of them counts; a tab only changes what's shown)
  const tabTo = (id, focus) => {
    if (id === "link") { const d = inS("#aiLinkD"); if (d && !d.open) { d.open = true; setTimeout(() => { if (d.open) tabTo("link", focus); }, 0); return; } }
    sheetEl.querySelectorAll("[data-mk-tab]").forEach(b => { const on = b.dataset.mkTab === id; b.setAttribute("aria-selected", String(on)); b.tabIndex = on ? 0 : -1; if (on && focus) b.focus(); });
    sheetEl.querySelectorAll("[data-mk-pane]").forEach(p => { p.hidden = p.dataset.mkPane !== id; });
    const wide = window.matchMedia("(min-width:601px)").matches;
    if (wide && !focus && (id === "paste" || id === "link")) setTimeout(() => { const t = inS(id === "paste" ? "#aiPaste" : "#aiLink"); if (t && !t.closest("[hidden]")) t.focus(); }, 0);
  };
  sheetEl.addEventListener("click", e => { const b = e.target.closest && e.target.closest("[data-mk-tab]"); if (b) tabTo(b.dataset.mkTab); });
  sheetEl.querySelector(".mk-tabs").addEventListener("keydown", e => {
    if (!/^(ArrowLeft|ArrowRight|Home|End)$/.test(e.key)) return;
    const ts = [...sheetEl.querySelectorAll("[data-mk-tab]")], i = ts.findIndex(b => b.getAttribute("aria-selected") === "true");
    const j = e.key === "Home" ? 0 : e.key === "End" ? ts.length - 1 : (i + (e.key === "ArrowRight" ? 1 : -1) + ts.length) % ts.length;
    e.preventDefault(); tabTo(ts[j].dataset.mkTab, true);
  });
  // a link put in from elsewhere (a shared video) shows its tab
  { const d = inS("#aiLinkD"); if (d) d.addEventListener("toggle", () => { const p = inS("#mkPane-link"); if (d.open && p && p.hidden) tabTo("link"); }); }
  job.tabTo = tabTo;
  sheetKeep(keyK, {name: aiWho("AI"), busy: () => job.busy, drop: () => { job.dropped = true; if (job.ac) try { job.ac.abort(); } catch (e) {} },
    dirty: () => job.busy || job.sources.length > 0 || !!(inS("#aiPaste") && inS("#aiPaste").value.trim()) || !!(inS("#aiLink") && inS("#aiLink").value.trim()) || !!(inS("#aiStyle") && inS("#aiStyle").value.trim() && !(deck && inS("#aiStyle").value.trim() === String(deck.aiStyle || "").trim()))});
  if (mode === "cards" || mode === "quiz") {
    const kind = id => $(id) && $(id).closest(".mk-kind");
    if (mode === "cards") { $("#aiQuiz").checked = false; $("#aiCase").checked = false; }
    else { const r = kind("#aiCards"); if (r) r.hidden = true; $("#aiCards").checked = false; $("#aiQuiz").checked = true; }
  }
  kinds();
  const status = $("#aiStatus"), srcList = $("#aiSrcs");
  const drawSrcs = () => {
    const total = job.sources.reduce((s, x) => s + aiSourceBytes(x), 0);
    srcList.innerHTML = job.sources.map((s, i) => `<li><span class="ficon k-${s.kind === "PDF" ? "pdf" : s.kind === "Image" ? "image" : "text"}" aria-hidden="true">${esc(s.kind === "Slides" ? "PPT" : s.kind === "Document" ? "DOC" : s.kind === "Image" ? "IMG" : s.kind === "PDF" ? "PDF" : "TXT")}</span><span class="nm">${esc(s.name)}</span><span class="mini">${s.part.text ? Math.round(s.size / 1000) + "k characters" : fmtSize(s.size)}</span><button type="button" class="x-btn" data-rm="${i}" aria-label="Remove ${esc(s.name)}">${CLOSE}</button></li>`).join("");
    if (total > AI_LIMIT_BYTES) status.textContent = "That's more than can be sent at once (about 13 MB of files). Remove some, or split big PDFs.";
    matchFor();
  };
  // once there's material, the exam topics it's about are ticked (until the student picks for themselves)
  let matchT = 0;
  const matchFor = () => { clearTimeout(matchT); matchT = setTimeout(() => { if (!sheetEl.isConnected || !window.SBCARDS || !SBCARDS.forMatch) return;
    const p = inS("#aiPaste"); SBCARDS.forMatch(sheetEl, job.sources.map(x => x.name + " " + String((x.part && x.part.text) || "").slice(0, 3000)).join("\n") + " " + (p ? p.value.slice(0, 3000) : "")); }, 250); };
  sheetEl.addEventListener("input", e => { if (e.target && e.target.id === "aiPaste") matchFor(); });
  const addFiles = async list => {
    for (const f of list) {
      status.textContent = `Reading ${f.name}…`;
      try { job.sources.push(await aiSourceFromFile(f)); status.textContent = ""; }
      catch(e) { status.textContent = e.code ? e.message : `Couldn't read ${f.name}.`; }
      drawSrcs();
    }
  };
  $("#aiPick").addEventListener("click", () => $("#aiFile").click());
  $("#mkPhotoPick").addEventListener("click", () => $("#mkPhoto").click());
  $("#mkPhoto").addEventListener("change", e => { const l = [...(e.target.files || [])]; e.target.value = ""; addFiles(l); });
  $("#aiFile").addEventListener("change", e => { const l = [...(e.target.files || [])]; e.target.value = ""; addFiles(l); });
  const drop = $("#aiDrop");
  ["dragover", "dragenter"].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.add("over"); }));
  ["dragleave", "drop"].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.remove("over"); }));
  drop.addEventListener("drop", e => { const l = [...((e.dataTransfer && e.dataTransfer.files) || [])]; if (l.length) addFiles(l); });
  const fromFiles = $("#aiFromFiles");
  if (fromFiles) fromFiles.addEventListener("change", async () => {
    const f = state.files[fromFiles.value]; fromFiles.value = ""; if (!f) return;
    status.textContent = `Getting ${f.name}…`;
    try { const bytes = await fileBytes(f), n0 = job.sources.length; await addFiles([new File([bytes], fileNameOf(f), {type: fileTypeOf(f)})]); if (job.sources.length > n0) job.sources[job.sources.length - 1].origin = {k: "file", id: f.id}; }
    catch(e) { status.textContent = `Couldn't get ${f.name}${navigator.onLine === false ? " while offline" : ""}.`; }
  });
  srcList.addEventListener("click", e => { const b = e.target.closest("[data-rm]"); if (b) { job.sources.splice(Number(b.dataset.rm), 1); drawSrcs(); status.textContent = ""; } });
  const drawRecent = () => {
    const r = aiRecentStyles(), box = $("#aiRecent");
    box.innerHTML = r.length ? `<span class="mini" style="align-self:center">Recent:</span>` + r.map((t, i) => `<span class="chip" style="display:inline-flex;gap:4px;align-items:center"><button type="button" data-recent="${i}" style="all:unset;cursor:pointer" title="${esc(t)}">${esc(t.length > 44 ? t.slice(0, 43) + "…" : t)}</button><button type="button" data-forget="${i}" style="all:unset;cursor:pointer;opacity:.6" aria-label="Forget this style">×</button></span>`).join("") : "";
  };
  drawRecent();
  $("#aiRecent").addEventListener("click", e => {
    const r = aiRecentStyles(), u = e.target.closest("[data-recent]"), f = e.target.closest("[data-forget]");
    if (u && r[Number(u.dataset.recent)]) { $("#aiStyle").value = r[Number(u.dataset.recent)]; $("#aiStyle").focus(); }
    if (f && r[Number(f.dataset.forget)]) { aiForgetStyle(r[Number(f.dataset.forget)]); drawRecent(); }
  });
  if (deck && deck.aiStyle) $("#aiStyle").value = deck.aiStyle;
  // opened for something (SBCARDS.make): its text, note or file is the material, ready to go
  if (ctx) {
    const named = String(ctx.title || "").replace(/\.[^.\s]{2,5}$/, "").slice(0, 70);
    const origin = ctx.fileId && state.files[ctx.fileId] ? {k: "file", id: ctx.fileId} : ctx.noteId && state.notes[ctx.noteId] ? {k: "note", id: ctx.noteId} : null;
    const nt = ctx.noteId && state.notes[ctx.noteId];
    const text = String(ctx.text || (nt ? nt.text : "") || "").trim().slice(0, 60000);
    if (text) { job.sources.push(Object.assign({name: ctx.fileId && ctx.text ? `Highlights from ${named || "your reading"}` : named || (nt ? String(nt.text).split("\n")[0].slice(0, 60) : "Your text"), kind: "Text", size: text.length, part: {text: (named ? named + ":\n\n" : "") + text}}, origin ? {origin} : {})); drawSrcs(); }
    else if (ctx.fileId && state.files[ctx.fileId] && readableFile(state.files[ctx.fileId])) {
      const f = state.files[ctx.fileId]; status.textContent = `Getting ${f.name}…`;
      fileBytes(f).then(async bytes => { const n0 = job.sources.length; await addFiles([new File([bytes], fileNameOf(f), {type: fileTypeOf(f)})]); if (job.sources.length > n0) job.sources[job.sources.length - 1].origin = {k: "file", id: f.id}; })
        .catch(() => { status.textContent = `Couldn't get ${f.name}${navigator.onLine === false ? " while offline" : ""}. Add it again from Files.`; });
    }
  }
  // Cancel while it's still making the set throws that work away: ask first (✕ or a tap outside sets it aside and it keeps going)
  { const cx = dlg.querySelector('.ai-sheet .sheet-foot [data-act="close"]'); if (cx) cx.addEventListener("click", e => { if (!job.busy) return; e.stopPropagation(); e.preventDefault();
    askBox({title: "Stop Creating?", text: "It's still being made. Stop now and it's thrown away, or keep it going: tap outside this window and it finishes in the background.", yes: "Stop and Discard", no: "Keep Going", danger: true}).then(ok => { if (ok && dlg.open && dlg.contains(cx)) dlg.close(); }); }); }
  $("#aiGo").addEventListener("click", async () => {
    if (job.busy) return;
    const pasted = $("#aiPaste").value.trim();
    const sources = job.sources.slice(), viaLink = !!(window.SBLINKCARDS && mode !== "quiz" && SBLINKCARDS.claims(dlg));
    if (pasted) sources.push({name: "Pasted notes", kind: "Text", size: pasted.length, part: {text: "Pasted notes:\n\n" + pasted}});
    if (!sources.length && !viaLink) { status.textContent = "Add at least one file, or paste some notes."; return; }
    if (sources.reduce((s, x) => s + aiSourceBytes(x), 0) > AI_LIMIT_BYTES) { status.textContent = "That's more than can be sent at once. Remove some files, or split big PDFs."; return; }
    const wantCards = $("#aiCards").checked, wantQuiz = $("#aiQuiz").checked, wantCase = $("#aiCase").checked;
    if (!wantCards && !wantQuiz && !wantCase) { status.textContent = "Pick flashcards, a quiz, case studies, or a mix."; return; }
    const val = n => (dlg.querySelector(`input[name=${n}]:checked`) || {}).value;
    const custom = $("#aiStyle").value.trim(), picks = aiStylePicks(dlg);
    const {style, name: styleName} = aiComposeStyle(custom, picks), cId = deck ? deck.courseId : ($("#aiCourse") ? $("#aiCourse").value : "");
    // What it's for: the exam topics ticked (their links get the new cards, so readiness counts them)
    const MK = window.SBCARDS && SBCARDS.forRead ? SBCARDS : null, forP = MK && mode !== "quiz" ? MK.forRead(sheetEl) : null;
    if (viaLink) { SBLINKCARDS.run({deck, courseId: cId, mode, job, keepKey: keyK, files: job.sources.slice(), pasted, style, styleName, custom, difficulty: val("aiDiff"), cards: wantCards, quiz: wantQuiz, cases: wantCase, caseCount: val("aiCaseN") || "1", caseStyle: $("#aiCaseStyle") ? $("#aiCaseStyle").value : "auto", cardCount: val("aiCardN") || "auto", quizCount: val("aiQuizN") || "10"}); return; }
    job.busy = true; const go = $("#aiGo"), goWas = go.innerHTML; go.disabled = true; go.classList.add("busy", "ai-going");
    // the button itself says it's working, with a clock, so a long wait never looks like nothing happened
    const t0 = Date.now(), goClock = () => { const sec = Math.floor((Date.now() - t0) / 1000); go.innerHTML = `<span class="ai-spin" aria-hidden="true"></span> Making… ${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`; };
    goClock(); const goTick = setInterval(() => { if (!job.busy || !go.isConnected) clearInterval(goTick); else goClock(); }, 1000);
    const goBack = () => { clearInterval(goTick); go.innerHTML = goWas; go.classList.remove("ai-going"); };
    const ac = typeof AbortController === "function" ? new AbortController() : null;
    job.ac = ac;
    const brand = aiBrandName();
    status.innerHTML = `<span class="ai-spin" aria-hidden="true"></span> ${esc(brand)} is reading your material and writing ${[wantCards && "flashcards", wantQuiz && "a quiz", wantCase && "case studies"].filter(Boolean).join(", ").replace(/, ([^,]*)$/, " and $1")}. This usually takes 20 to 60 seconds…`;
    aiShowStatus(status);
    // The set is built where it will live: its deck (or quiz) opens now and fills in as each part is finished
    // One destination: cards for a course go to its main deck ("<Course> cards" is made when it has none)
    const main = !deck && wantCards && cId && MK && MK.mainDeck ? MK.mainDeck(cId) : null, into = deck || main;
    const quizOnly = !into && !wantCards, isNew = !into;
    const firstName = (sources[0] && sources[0].name && sources[0].name !== "Pasted notes" ? String(sources[0].name).replace(/\.[^.]+$/, "") : "") || (quizOnly ? "Practice Quiz" : "AI Study Set");
    const keepName = !into && wantCards && !!cId && !!MK && !!MK.newDeckName;
    const d0 = into ? clone(state.decks[into.id]) : normDeck(Object.assign({id: uid(), created: Date.now(), name: (keepName ? MK.newDeckName(cId) : firstName).slice(0, 80), courseId: cId || ""}, quizOnly ? {quizOnly: true} : {}));
    const qzId = wantQuiz ? uid() : "";
    if (wantQuiz) d0.aiQuizzes = (d0.aiQuizzes || []).concat({id: qzId, title: uniqueQuizTitle(styleName || "Practice Quiz"), style: style || "", created: Date.now(), sources: sources.map(x => x.name), questions: [], results: []});
    d0.updated = Date.now();
    applyChanges([{kind: "deck", id: d0.id, after: d0}], null);
    const L = aiLiveStart({deckId: d0.id, quizId: qzId, ac, isNew, keepName, drafts: wantCards && !!MK, link: forP, name: d0.name, quizTitle: wantQuiz ? d0.aiQuizzes[d0.aiQuizzes.length - 1].title : "", maxCards: Number(val("aiCardN")) > 0 ? Math.ceil(Number(val("aiCardN")) * 1.2) : 60,
      what: [wantCards && "flashcards", wantQuiz && "quiz questions", wantCase && "case studies"].filter(Boolean).join(", ").replace(/, ([^,]*)$/, " and $1")});
    // the sheet is done with: it closes, and the job carries on here
    // (set aside with its files, not cleared: if nothing can be made, Try Again brings it back as it was, with the reason)
    job.ac = null; job.busy = false; goBack(); go.disabled = false; go.classList.remove("busy"); status.textContent = ""; if (dlg.open) dlg.close();
    ui.tab = "flashcards"; ui.fc = null; ui.qzOpen = null;
    if (wantCards) { ui.deckId = d0.id; rvSet("cards"); } else { ui.deckId = null; rvSet("quizzes"); if (wantQuiz) ui.qzOpen = d0.id + ":" + qzId; }
    render(); window.scrollTo(0, 0);
    if (!wantCards && !wantQuiz) toast(`${aiWho("AI")} is writing your case studies. They'll appear in Quizzes when they're ready.`);
    let r = null, err = null;
    try {
      r = await aiMakeStudySet({onCards: wantCards ? list => aiLiveCards(L, list) : null, onQuestions: wantQuiz ? list => aiLiveQuestions(L, list) : null, sources, style, difficulty: val("aiDiff"), cards: wantCards, quiz: wantQuiz, cases: wantCase, caseCount: val("aiCaseN") || "1", caseStyle: $("#aiCaseStyle") ? $("#aiCaseStyle").value : "auto", cardCount: val("aiCardN") || "auto", quizCount: val("aiQuizN") || "10", courseName: courseOf(cId) ? courseOf(cId).name : "", signal: ac && ac.signal, first: true}, m => aiLiveStatus(L, m));
    } catch (e) { err = e; if (!(e && e.code === "cancelled") && !L.stopped) console.warn(e); }
    aiLiveFinish(L, r, err, {style, custom, origins: sources.map(x => x.origin).filter(Boolean), kept: () => sheetDrop(keyK),
      failed: e => { status.innerHTML = esc(e && e.code ? e.message : "Something went wrong. Try again.") + aiDetailHtml(e); aiShowStatus(status); return () => { if (!sheetResume(keyK)) aiStudySheet(deck ? deck.id : null, mode); }; }});
  });
}

/* Building a study set in place: the deck (or quiz) page shows a bar while the AI works, and each part's cards and questions are
   added as soon as they're checked. Stop keeps what's made so far. Nothing here is saved twice: every batch is one quiet save. */
const AI_LIVE = {}, AI_FRESH = new Map();
// just added (the last second and a half): drawn with a short pop-in
const aiFresh = id => { const t = AI_FRESH.get(id); if (t && Date.now() - t < 1500) return true; if (t) AI_FRESH.delete(id); return false; };
const aiLiveOn = id => !!(AI_LIVE[id] && !AI_LIVE[id].done);
function aiLiveStart(o){ const L = Object.assign({n: 0, nq: 0, status: "", ids: [], notes: [], t0: Date.now()}, o); AI_LIVE[o.deckId] = L; return L; }
function aiLiveBar(id){
  const L = AI_LIVE[id]; if (!L) return "";
  if (L.done) { const left = L.toApprove && state.decks[id] ? L.ids.filter(k => { const c = state.decks[id].cards.find(x => x.id === k); return c && c.draft; }).length : 0;
    return `<section class="ai-live-bar done" data-live-id="${esc(id)}"><div class="ai-callout">${AI_ICON}<span><b>${esc(L.summary)}</b>${L.notes.length ? " " + esc(L.notes.join(" ")) : ""}</span><button type="button" class="x-btn" data-live-ok="${esc(id)}" aria-label="Dismiss">${CLOSE}</button></div>${left ? `<div class="mk-approve-row"><button type="button" class="btn small primary" data-act="mk-approve" data-id="${esc(id)}" data-ids="${esc(L.ids.join(","))}">Approve All ${left}</button><button type="button" class="btn small" data-act="mk-review" data-id="${esc(id)}">Review</button></div>` : ""}${L.draft ? aiDraftHtml(L.n ? (L.nq ? "both" : "cards") : "quiz") : ""}</section>`; }
  return `<section class="ai-live-bar" data-live-id="${esc(id)}" role="status"><div class="ai-callout"><span class="ai-spin" aria-hidden="true"></span><span><b>${esc(aiWho("AI"))} is writing ${esc(L.what)}.</b> <span class="ai-live-msg">${esc(aiLiveCount(L) || L.status || "Reading your material…")}</span> They appear here as each part is done; you can study or edit them right away.</span><button type="button" class="btn small" data-live-stop="${esc(id)}">Stop</button></div></section>`;
}
const aiLiveCount = L => [L.n && `${L.n} card${L.n === 1 ? "" : "s"}`, L.nq && `${L.nq} question${L.nq === 1 ? "" : "s"}`].filter(Boolean).join(" and ") + (L.n || L.nq ? " so far." + (L.status ? " " + L.status.replace(/^Making flashcards: \d+ cards? so far, /, "").replace(/^./, c => c.toUpperCase()) : "") : "");
function aiLiveStatus(L, m){ L.status = String(m || ""); const el = document.querySelector(`[data-live-id="${CSS.escape(L.deckId)}"] .ai-live-msg`); if (el) el.textContent = aiLiveCount(L) || L.status; }
// the deck was deleted while it was being made: stop
const aiLiveDeck = L => { const d = state.decks[L.deckId]; if (!d && L.ac && !L.stopped) { L.stopped = L.gone = true; try { L.ac.abort(); } catch (e) {} } return d; };
function aiLiveCards(L, list){
  const cur = aiLiveDeck(L); if (!cur || L.done) return 0;
  const d = clone(cur), have = d.cards.map(c => aiKeyTokens(c.front)), add = [];
  (list || []).forEach(c => {
    if (!c || L.n + add.length >= L.maxCards) return;
    const front = aiTidyText(c.front), back = aiTidyText(c.back), ft = aiKeyTokens(front);
    if (front.length < 3 || !back || have.some(h => aiJaccard(h, ft) >= 0.8)) return;
    have.push(ft);
    const card = {id: uid(), front, back, box: 0, due: "", seen: 0, right: 0, wrong: 0, ai: true, src: aiTidyText(c.source || "").slice(0, 60)};
    // Make Cards: new cards are drafts, out of reviews until approved (Approve All or Review on the deck)
    if (L.drafts) card.draft = true;
    if (c.hint && !hintLeaks(c.hint, back)) card.hints = [aiTidyText(c.hint).slice(0, 300)];
    if (typeof c.check === "string" && c.check) card.check = c.check;
    add.push(card);
  });
  if (!add.length) return 0;
  d.cards = d.cards.concat(add); d.updated = Date.now(); L.n += add.length; L.ids.push(...add.map(c => c.id)); const t = Date.now(); add.forEach(c => AI_FRESH.set(c.id, t));
  applyChanges([{kind: "deck", id: d.id, after: d}], null); aiLiveStatus(L, L.status);
  return add.length;
}
function aiLiveQuestions(L, list){
  const cur = aiLiveDeck(L); if (!cur || L.done) return 0;
  const d = clone(cur), qz = (d.aiQuizzes || []).find(x => x.id === L.quizId); if (!qz) return 0;
  const have = qz.questions.map(q => aiKeyTokens(q.stem)), add = [];
  (list || []).forEach(q => { if (!q || !q.stem) return; const st = aiKeyTokens(q.stem); if (have.some(h => aiJaccard(h, st) >= 0.75)) return; have.push(st); add.push(Object.assign({}, q, {id: q.id || uid()})); });
  if (!add.length) return 0;
  qz.questions = qz.questions.concat(add); d.updated = Date.now(); L.nq += add.length; { const t = Date.now(); add.forEach(q => AI_FRESH.set(q.id, t)); }
  applyChanges([{kind: "deck", id: d.id, after: d}], null); aiLiveStatus(L, L.status);
  return add.length;
}
function aiLiveFinish(L, r, err, o){
  // whatever came back all at once (one request, or the free first deck) goes in now; parts already added aren't added twice
  if (r) { aiLiveCards(L, r.cards); aiLiveQuestions(L, r.questions); }
  L.done = true;
  const cur = state.decks[L.deckId];
  if (!cur) { o.kept(); delete AI_LIVE[L.deckId]; render(); return; }
  const d = clone(cur), qz = L.quizId ? (d.aiQuizzes || []).find(x => x.id === L.quizId) : null;
  const cases = r ? (r.cases || []) : [];
  cases.forEach(c => { d.aiQuizzes = (d.aiQuizzes || []).concat(Object.assign({id: uid(), style: o.style || "", created: Date.now(), sources: qz ? qz.sources : [], results: [], kind: "case"}, c)); });
  if (r && r.title && L.isNew && !L.keepName && d.name === L.name && L.n) d.name = aiTidyText(r.title).slice(0, 120) || d.name;
  if (qz && r && r.quizTitle && qz.title === L.quizTitle) qz.title = uniqueQuizTitle(aiTidyText(r.quizTitle).slice(0, 120));
  if (qz && !qz.questions.length) d.aiQuizzes = d.aiQuizzes.filter(x => x.id !== qz.id);
  if (o.style) d.aiStyle = o.style;
  const made = L.n || L.nq || cases.length;
  if (made && window.SBLINKED && o.origins && o.origins.length && L.ids.length) SBLINKED.stamp(d, o.origins.map(x => SBLINKED.origin(x.k, x.id)), d.cards.filter(c => L.ids.includes(c.id)));
  if (L.isNew && !d.cards.length && !(d.aiQuizzes || []).some(x => x.questions && x.questions.length)) {
    // nothing was made: the empty deck goes too
    applyChanges([{kind: "deck", id: d.id, after: null}], null);
    if (ui.deckId === d.id) ui.deckId = null; if (String(ui.qzOpen || "").startsWith(d.id + ":")) ui.qzOpen = null;
  } else { d.updated = Date.now(); applyChanges([{kind: "deck", id: d.id, after: d}], null); }
  // the exam topics it was made for link the new cards, so readiness counts them
  if (L.n && L.link && L.link.examId && (L.link.topicIds || []).length && window.SBCARDS && SBCARDS.linkTopics) { try { L.linked = SBCARDS.linkTopics(L.link.examId, L.link.topicIds, L.deckId, L.ids); } catch (e) { console.warn("make cards: link", e); } }
  if (qz && !qz.questions.length && ui.qzOpen === L.deckId + ":" + L.quizId) { ui.qzOpen = null; if (made && L.n) ui.deckId = L.deckId; }
  const bits = [L.n && `${L.n} flashcard${L.n === 1 ? "" : "s"}`, L.nq && `${L.nq} quiz question${L.nq === 1 ? "" : "s"}`, cases.length && `${cases.length} case stud${cases.length === 1 ? "y" : "ies"}`].filter(Boolean).join(" and ");
  const open = () => { ui.tab = "flashcards"; ui.fc = null; if (L.n) { ui.deckId = L.deckId; ui.qzOpen = null; rvSet("cards"); } else { ui.deckId = null; rvSet("quizzes"); ui.qzOpen = L.quizId && state.decks[L.deckId] && (state.decks[L.deckId].aiQuizzes || []).some(x => x.id === L.quizId) ? L.deckId + ":" + L.quizId : null; } render(); window.scrollTo(0, 0); };
  const here = ui.tab === "flashcards" && (ui.deckId === L.deckId || String(ui.qzOpen || "").startsWith(L.deckId + ":"));
  if (L.gone) { o.kept(); delete AI_LIVE[L.deckId]; render(); return; }
  if (!made) {
    delete AI_LIVE[L.deckId]; render();
    if (L.stopped) { o.kept(); toast("Stopped. Nothing was made yet."); return; }
    aiJobFailed();
    toast(err && err.code ? err.message : "Something went wrong making that set. Try again.", null, {label: "Try Again", fn: o.failed(err)}, {error: true});
    return;
  }
  o.kept(); if (r) aiRememberStyle(o.custom);
  const checks = d.cards.filter(c => L.ids.includes(c.id) && c.check).length + (qz ? qz.questions.filter(q => q.check).length : 0);
  L.draft = !!(r && r.draft);
  L.toApprove = L.drafts ? L.ids.filter(id => { const c = (state.decks[L.deckId] || {cards: []}).cards.find(x => x.id === id); return c && c.draft; }).length : 0;
  L.summary = L.stopped ? `Stopped. Kept ${bits}.` : err ? `Made ${bits}, but part of it couldn't be made${err.code ? ": " + err.message : "."}` : `Done: ${bits}.`;
  L.notes = (L.toApprove ? [`The cards are drafts: they join your reviews once you approve them.${L.linked ? ` They count toward ${L.linked}.` : ""}`] : []).concat(r && r.notes ? r.notes.slice() : [], r && r.partial ? [`Part of it couldn't be made: ${r.partial}`] : [], r && r.truncated ? ["The AI ran out of room, so the last few may be missing."] : [],
    checks ? [`${checks} item${checks === 1 ? " is" : "s are"} marked Check: verify ${checks === 1 ? "it" : "them"} against your notes, and edit or delete as you like.`] : L.toApprove ? [] : ["Edit or delete anything you like."]);
  render();
  if (!here) toast(`Your ${bits} ${/^1 /.test(bits) && !/ and /.test(bits) ? "is" : "are"} ready`, null, {label: "Open", fn: open});
}
document.addEventListener("click", e => {
  const s = e.target.closest && e.target.closest("[data-live-stop]");
  if (s) { const L = AI_LIVE[s.dataset.liveStop]; if (L && !L.done) { L.stopped = true; s.disabled = true; s.textContent = "Stopping…"; try { L.ac && L.ac.abort(); } catch (x) {} } return; }
  const k = e.target.closest && e.target.closest("[data-live-ok]");
  if (k) { const L = AI_LIVE[k.dataset.liveOk]; if (L && L.done) { delete AI_LIVE[k.dataset.liveOk]; render(); } }
});
// What a finished set is called in the toast when its sheet was set aside
function aiReadyMsg(r){
  const n = (r.cards || []).length, q = (r.questions || []).length, c = (r.cases || []).length;
  const bits = [n && `${n} flashcard${n === 1 ? "" : "s"}`, q && `${q} quiz question${q === 1 ? "" : "s"}`, c && `${c} case stud${c === 1 ? "y" : "ies"}`].filter(Boolean);
  return `Your ${bits.join(" and ") || "study set"} ${bits.length === 1 && /^1 /.test(bits[0]) ? "is" : "are"} ready to review`;
}
function aiReviewSheet(r, ctx){
  const cards = r.cards.slice(), qs = r.questions.slice(), cs = (r.cases || []).slice();
  const decks = deckListArr();
  const quizOnly = !ctx.deck && !cards.length;
  const defName = ctx.deck ? ctx.deck.name : (r.title || (ctx.sources[0] || "AI Study Set").replace(/\.[^.]+$/, "")).slice(0, 80);
  const typeLabel = {single: "One answer", multiple: "Select all that apply", order: "Put in order", truefalse: "True or false", short: "Short answer"};
  const nCheck = cards.filter(c => c.check).length + qs.filter(q => q.check).length;
  const chk = x => x.check ? `<span class="pill ar-chk" title="${esc(x.check)}">Check: ${esc(x.check)}</span>` : "";
  openSheet(`<form class="sheet ai-sheet">${head("Review Before Saving")}
    <div class="sheet-body">${r.draft ? aiDraftHtml(cards.length ? (qs.length || cs.length ? "both" : "cards") : "quiz") : ""}
      <p style="margin:0">${cards.length ? `<b>${cards.length}</b> flashcard${cards.length === 1 ? "" : "s"}` : ""}${cards.length && qs.length ? " and " : ""}${qs.length ? `<b>${qs.length}</b> quiz question${qs.length === 1 ? "" : "s"}` : ""}${(cards.length || qs.length) && cs.length ? " and " : ""}${cs.length ? `<b>${cs.length}</b> case stud${cs.length === 1 ? "y" : "ies"}` : ""} ready. Edit or remove anything, then save.${r.truncated ? " (The AI ran out of room, so the last few may be missing. Everything complete was kept.)" : ""}${r.partial ? ` Part of it couldn't be made: ${esc(r.partial)}` : ""}${(r.notes || []).length ? " " + esc(r.notes.join(" ")) : ""}</p>
      ${nCheck ? `<p class="mini ar-check-note" style="margin:0"><b>${nCheck}</b> item${nCheck === 1 ? "" : "s"} marked <b>Check</b>: ${nCheck === 1 ? "it says" : "they say"} something that doesn't clearly appear in your material, so verify against your notes. <button type="button" class="link-btn" id="arDropChk">Remove ${nCheck === 1 ? "it" : "them"}</button></p>` : ""}
      ${ctx.deck ? `<p class="mini" style="margin:0">Saving to <b>${esc(ctx.deck.name)}</b>.</p>` : quizOnly ? `<label class="f"><span class="lh">Course</span><select id="arQzCourse">${courseSelectHtml(ctx.courseId || "")}</select></label>` : `<div class="two"><label class="f"><span class="lh">Save To</span><select id="arDeck"><option value="">A new deck</option>${decks.map(d => `<option value="${esc(d.id)}">${esc(d.name)}</option>`).join("")}</select></label><label class="f" id="arNameL"><span class="lh">New Deck Name ${REQ}</span><input type="text" id="arName" maxlength="120" value="${esc(defName)}"></label></div>`}
      ${ctx.withSave ? `<label class="mi-check ar-qon"><input type="checkbox" id="arNoteOn"><span>Save a Summary Note Too<span class="sub">A note on your board with the main points and a link to the source.</span></span></label>` : ""}
      ${qs.length && cards.length ? `<label class="mi-check ar-qon"><input type="checkbox" id="arQuizOn" checked><span>Save the Practice Quiz Too<span class="sub">${qs.length} question${qs.length === 1 ? "" : "s"} with your cards. Turn off to save just the flashcards.</span></span></label>` : ""}
      ${qs.length ? `<label class="f ar-quiz"><span class="lh">Quiz Name</span><input type="text" id="arQuizName" maxlength="120" value="${esc(r.quizTitle || ctx.styleName || (ctx.style ? ctx.style.split(/[.:,]/)[0].slice(0, 60) : "Practice Quiz"))}"></label>` : ""}
      ${cards.length ? `<h3 class="fsec">Flashcards<span class="n" id="arCardN">${cards.length}</span></h3><ul class="ar-cards" id="arCards">${cards.map((c, i) => `<li data-i="${i}"><textarea data-f="front" rows="2" aria-label="Front">${esc(c.front)}</textarea><textarea data-f="back" rows="2" aria-label="Back">${esc(c.back)}</textarea><button type="button" class="x-btn" data-rmc="${i}" aria-label="Remove card">${CLOSE}</button>${c.source || c.check ? `<span class="mini src">${esc(c.source)} ${chk(c)}</span>` : ""}</li>`).join("")}</ul>` : ""}
      ${qs.length ? `<h3 class="fsec ar-quiz">Quiz Questions<span class="n" id="arQN">${qs.length}</span></h3><ol class="ar-qs ar-quiz" id="arQs">${qs.map((q, i) => `<li data-i="${i}"><div class="ar-q-head"><span class="pill">${typeLabel[q.type]}</span>${q.source ? `<span class="mini">${esc(q.source)}</span>` : ""}${chk(q)}<span class="spacer"></span><button type="button" class="x-btn" data-rmq="${i}" aria-label="Remove question">${CLOSE}</button></div>
          <p class="ar-stem">${esc(q.stem)}</p>
          ${q.type === "short" ? `<p class="mini">Answer: <b>${esc(q.answer)}</b></p>` : `<ul class="ar-opts">${(q.type === "order" ? q.correct.map(ix => q.options[ix]) : q.options).map((o, k) => `<li class="${q.type !== "order" && q.correct.includes(k) ? "ok" : ""}">${q.type === "order" ? `<b>${k + 1}.</b> ` : ""}${esc(o)}</li>`).join("")}</ul>`}
          ${q.rationale ? `<details><summary>Rationale</summary><p>${esc(q.rationale)}</p></details>` : ""}</li>`).join("")}</ol>` : ""}
      ${cs.length ? `<h3 class="fsec">Case Studies<span class="n" id="arCsN">${cs.length}</span></h3><ul class="ar-cases" id="arCases">${cs.map((c, i) => `<li><div class="ar-q-head"><b>${esc(c.title)}</b><span class="mini">${c.questions.length} questions</span><span class="spacer"></span><button type="button" class="x-btn" data-rmcs="${i}" aria-label="Remove case">${CLOSE}</button></div><p class="mini" style="margin:4px 0 0">${esc(c.scenario)}</p></li>`).join("")}</ul>` : ""}
    </div>
    <div class="sheet-foot"><button type="button" class="btn" id="arBack">Start Over</button><span class="spacer"></span><button type="button" class="btn" data-act="close">Cancel</button><button type="button" class="btn primary" id="arSave">Save</button></div>
  </form>`);
  const rmC = new Set(), rmQ = new Set(), rmCs = new Set();
  const csl = $("#arCases"); if (csl) csl.addEventListener("click", e => { const b = e.target.closest("[data-rmcs]"); if (b) { rmCs.add(Number(b.dataset.rmcs)); b.closest("li").remove(); $("#arCsN").textContent = cs.length - rmCs.size; } });
  const cl = $("#arCards"), ql = $("#arQs");
  { const qo = $("#arQuizOn"); if (qo) qo.addEventListener("change", () => { dlg.querySelectorAll(".ar-quiz").forEach(x => { x.hidden = !qo.checked; }); }); }
  if (cl) { cl.addEventListener("input", e => { const li = e.target.closest("li"); if (li && e.target.dataset.f) cards[Number(li.dataset.i)][e.target.dataset.f] = e.target.value; });
    cl.addEventListener("click", e => { const b = e.target.closest("[data-rmc]"); if (b) { rmC.add(Number(b.dataset.rmc)); b.closest("li").remove(); $("#arCardN").textContent = cards.length - rmC.size; } }); }
  if (ql) ql.addEventListener("click", e => { const b = e.target.closest("[data-rmq]"); if (b) { rmQ.add(Number(b.dataset.rmq)); b.closest("li").remove(); $("#arQN").textContent = qs.length - rmQ.size; } });
  const sel = $("#arDeck"); if (sel) sel.addEventListener("change", () => { $("#arNameL").hidden = !!sel.value; });
  const dc = $("#arDropChk"); if (dc) dc.addEventListener("click", () => {
    cards.forEach((c, i) => { if (c.check && !rmC.has(i)) { rmC.add(i); const li = $(`#arCards li[data-i="${i}"]`); if (li) li.remove(); } });
    qs.forEach((q, i) => { if (q.check && !rmQ.has(i)) { rmQ.add(i); const li = $(`#arQs li[data-i="${i}"]`); if (li) li.remove(); } });
    if ($("#arCardN")) $("#arCardN").textContent = cards.length - rmC.size; if ($("#arQN")) $("#arQN").textContent = qs.length - rmQ.size;
    dc.closest("p").remove();
  });
  // set aside like the sheet it came from: a tap outside keeps these drafts, Cancel or Save clears them
  const rvKey = ctx.keepKey || "ai-create:" + (ctx.deck ? ctx.deck.id : "");
  sheetKeep(rvKey, {name: "Review", dirty: () => true});
  $("#arBack").addEventListener("click", () => { sheetDrop(rvKey); if (ctx.fromCards) quizSheet(ctx.fromCards); else aiStudySheet(ctx.deck ? ctx.deck.id : null, ctx.mode); });
  $("#arSave").addEventListener("click", () => {
    const qOn = !$("#arQuizOn") || $("#arQuizOn").checked;
    const keepC = cards.filter((c, i) => !rmC.has(i) && c.front.trim() && c.back.trim()), keepQ = qOn ? qs.filter((q, i) => !rmQ.has(i)) : [], keepCs = cs.filter((c, i) => !rmCs.has(i));
    if (!keepC.length && !keepQ.length && !keepCs.length) { toast("Nothing left to save"); return; }
    let d;
    if (ctx.deck || (sel && sel.value)) d = clone(state.decks[ctx.deck ? ctx.deck.id : sel.value]);
    else if (quizOnly) { const qc = $("#arQzCourse"); d = normDeck({id: uid(), created: Date.now(), quizOnly: true, name: (($("#arQuizName") && $("#arQuizName").value.trim()) || (keepCs[0] && keepCs[0].title) || "Practice Quiz").slice(0, 120), courseId: qc ? qc.value : ctx.courseId || ""}); }
    else { const nm = $("#arName").value.trim(); if (!nm) { toast("Give the new deck a name"); $("#arName").focus(); return; } d = normDeck({id: uid(), created: Date.now(), name: nm, courseId: ctx.courseId || ""}); }
    if (!d) return;
    d.cards = d.cards.concat(keepC.map(c => ({id: uid(), front: c.front.trim(), back: c.back.trim(), box: 0, due: "", seen: 0, right: 0, wrong: 0, ai: true, src: c.source || "", hints: c.hint && !hintLeaks(c.hint, c.back) ? [c.hint] : undefined})));
    const qzId = uid();
    if (keepQ.length) d.aiQuizzes = (d.aiQuizzes || []).concat(Object.assign({id: qzId, title: uniqueQuizTitle(($("#arQuizName") && $("#arQuizName").value.trim()) || "Practice Quiz"), style: ctx.style || "", created: Date.now(), sources: ctx.sources, questions: keepQ, results: []}, ctx.fromCards ? {fromCards: true} : {}));
    keepCs.forEach(c => { d.aiQuizzes = (d.aiQuizzes || []).concat(Object.assign({id: uid(), style: ctx.style || "", created: Date.now(), sources: ctx.sources, results: [], kind: "case"}, c)); });
    if (ctx.style) d.aiStyle = ctx.style;
    if (window.SBLINKED && ctx.origins && ctx.origins.length) SBLINKED.stamp(d, ctx.origins.map(o => SBLINKED.origin(o.k, o.id)), d.cards.slice(d.cards.length - keepC.length));
    d.updated = Date.now();
    sheetDrop(rvKey); dlg.close(); ui.tab = "flashcards"; ui.fc = null;
    if (!keepC.length) { ui.deckId = null; rvSet("quizzes"); } else { ui.deckId = d.id; rvSet("cards"); }
    (ctx.withSave && $("#arNoteOn") && $("#arNoteOn").checked ? (x, l) => applyChanges([{kind: "deck", id: x.id, after: x}].concat(ctx.withSave(x) || []), l) : saveDeck)(d, `Saved ${keepC.length ? keepC.length + " card" + (keepC.length === 1 ? "" : "s") : ""}${keepC.length && keepQ.length ? " and " : ""}${keepQ.length ? "a " + keepQ.length + "-question quiz" : ""}${(keepC.length || keepQ.length) && keepCs.length ? " and " : ""}${keepCs.length ? keepCs.length + " case stud" + (keepCs.length === 1 ? "y" : "ies") : ""} to ${d.name}`);
    if (ctx.fromCards && keepQ.length && !keepC.length) { startAiQuiz(d.id, qzId); return; }
    window.scrollTo(0, 0);
  });
}

// An answer being typed stays in its box when the page is drawn again (a change synced from another device)
const typedAnswer = f => f && f.typed && f.typed.i === f.i ? f.typed.v : "";
document.addEventListener("input", e => { const t = e.target; if (t && (t.id === "aiWritten" || t.id === "qWritten") && ui.fc) ui.fc.typed = {i: ui.fc.i, v: t.value}; });
/* A quiz under way is kept on this device after each answer, so a reload (or a phone closing the app) at question 25 of 30
   doesn't mean starting over: opening the same quiz again goes on from there */
const QUIZ_RUN = "studyboard:quiz:run";
function quizRunSave(){
  const f = ui.fc; if (!f || f.mode !== "aiquiz" || f.part || f.done) return;
  try { localStorage.setItem(QUIZ_RUN, JSON.stringify({d: f.deckId, q: f.quizId, ids: f.qs.map(x => x.id), ans: f.ans, aiFb: f.aiFb || null, at: Date.now()})); } catch (e) {}
}
const quizRunDrop = () => { try { localStorage.removeItem(QUIZ_RUN); } catch (e) {} };
function quizRunOf(deckId, qz){
  try {
    const r = JSON.parse(localStorage.getItem(QUIZ_RUN) || "null");
    if (!r || r.d !== deckId || r.q !== qz.id || !Array.isArray(r.ids) || !Array.isArray(r.ans) || Date.now() - r.at > 7 * 864e5) return null;
    const by = new Map(qz.questions.map(x => [x.id, x])), done = r.ans.findIndex(x => !x), i = done < 0 ? r.ans.length : done;
    // (a quiz edited since starts over)
    return i > 0 && r.ids.length === by.size && r.ids.every(x => by.has(x)) ? {qs: r.ids.map(x => Object.assign({}, by.get(x))), ans: r.ans.slice(0, i), i: Math.min(i, r.ids.length - 1), aiFb: r.aiFb} : null;
  } catch (e) { return null; }
}
/* Taking an AI quiz */
function startAiQuiz(deckId, quizId, onlyIds, over){
  const d = state.decks[deckId], qz = d && (d.aiQuizzes || []).find(x => x.id === quizId); if (!qz) return;
  let qs = qz.questions.filter(q => !onlyIds || onlyIds.includes(q.id)).map(q => Object.assign({}, q));
  if (qz.kind !== "case") qs = shuffle(qs);
  ui.explain = null;
  try { if (window.SBSFX && SBSFX.ready) SBSFX.ready(["correct", "wrong", "reward", "coin", "coinLand", "chest"]); } catch (e) {}
  ui.tab = "flashcards"; rvSet("quizzes"); ui.fc = {mode: "aiquiz", deckIds: [deckId], deckId, quizId, qs, i: 0, ans: [], pick: [], order: null, part: !!onlyIds};
  const run = !onlyIds && !over ? quizRunOf(deckId, qz) : null;
  if (run) { Object.assign(ui.fc, run); setTimeout(() => toast(`Picked up at question ${run.i + 1} of ${run.qs.length}`, null, {label: "Start Over", fn: () => startAiQuiz(deckId, quizId, null, true)}), 300); }
  renderKept(); window.scrollTo(0, 0);
  setTimeout(() => { const w = $("#aiWritten"); if (w) w.focus(); }, 30);
}
function aiAnswer(given, pre){
  const f = ui.fc, q = f.qs[f.i]; if (!q || f.ans[f.i]) return;
  let correct = false, partial = null;
  if (q.type === "single" || q.type === "truefalse") correct = given[0] === q.correct[0];
  else if (q.type === "multiple") { const g = new Set(given); correct = g.size === q.correct.length && q.correct.every(i => g.has(i)); partial = {hit: q.correct.filter(i => g.has(i)).length, of: q.correct.length, extra: given.filter(i => !q.correct.includes(i)).length}; }
  else if (q.type === "order") correct = given.length === q.correct.length && given.every((v, k) => v === q.correct[k]);
  else { const r = pre || gradeWritten(given, q.answer); correct = r.correct; partial = r.close ? {close: true} : r.partly ? {partly: true} : null; if (r.ai) f.aiFb = Object.assign(f.aiFb || {}, {[f.i]: r.ai}); }
  f.ans[f.i] = {given, correct, partial}; f.typed = null; quizRunSave(); goalBump(1);
  // a right answer can turn up a chest, opened at the quiz's end (98-0study-credits.js)
  if (correct) { try { if (typeof SBSC !== "undefined" && SBSC) SBSC.rollChest("quiz"); } catch (e) {} }
  // a right answer is heard too: two soft kalimba notes (01-sfx.js, when Sound Effects are on)
  // (a wrong one gets a quieter, muted pair of notes: noticed, never scolded)
  try { if (window.SBSFX) SBSFX.play(correct ? "correct" : "wrong"); } catch (e) {}
  // right or wrong, felt (a written answer graded a moment later by AI still gets it when the result comes back)
  sbHaptic(correct ? "tap" : "error", {force: !!pre});
  render();
  // Keyboard goes to Next Question so Enter moves on, even after a mouse-picked answer (the click left focus on Quit)
  setTimeout(() => { const n = $("#aiNext"); if (n) n.focus(); }, 30);
}
function aiFinish(){
  const f = ui.fc; f.done = true; if (!f.part) quizRunDrop();
  const d = clone(state.decks[f.deckId]); if (!d) return;
  const right = f.ans.filter(a => a && a.correct).length, total = f.qs.length;
  const qz = (d.aiQuizzes || []).find(x => x.id === f.quizId);
  if (qz) {
    qz.results = (qz.results || []).concat({at: Date.now(), score: right, total, qz: qz.id}).slice(-20);
    f.qs.forEach((q, i) => { const o = qz.questions.find(x => x.id === q.id); const a = f.ans[i]; if (o && a) { o.tries = (o.tries || 0) + 1; if (!a.correct) o.miss = (o.miss || 0) + 1; } });
  }
  d.quizzes = d.quizzes.concat(Object.assign({at: Date.now(), score: right, total, ai: true}, qz ? {qz: qz.id} : {})).slice(-20);
  saveDeck(d, null);
  if (total > 0 && right / total >= 0.8) { try { celebrate("check"); } catch (e) {} }
  sbHaptic(total > 0 && right / total >= 0.8 ? "success" : "tap");
  if (quizPasses(right, total) && !(!qz || f.qs.length !== qz.questions.length)) earnBump("q");
  // passing a whole quiz (5+ questions, 80%+) is a good moment to ask for a review (99-review-ask.js decides whether)
  if (quizPasses(right, total)) fire("good-moment", "quiz");
  fire("ai-quiz-done", {deckId: f.deckId, quizId: f.quizId, right, total, partial: !qz || f.qs.length !== qz.questions.length});
  setTimeout(() => { try { if (typeof SBSC !== "undefined" && SBSC) SBSC.quizDone(right, total, "ai-" + (f.quizId || f.deckId)); } catch (e) {} }, 350);
  // what you missed becomes cards in this deck, so the quiz ends with a next step (Undo on the results)
  try { quizMissedToCards(f); } catch (e) { console.warn("missed to cards", e); }
}
function viewAiQuiz(){
  const f = ui.fc, q = f.qs[f.i], a = f.ans[f.i], d = state.decks[f.deckId];
  const qz = d && (d.aiQuizzes || []).find(x => x.id === f.quizId);
  if (!q) {
    if (!f.done) aiFinish();
    const right = f.ans.filter(x => x && x.correct).length, total = f.qs.length, pct = total ? Math.round(right / total * 100) : 0;
    const missed = f.qs.map((x, i) => ({x, a: f.ans[i]})).filter(y => !(y.a && y.a.correct));
    // a quiz made from flashcards has no rationales, so the advice points at the answers the list below does show
    const why = missed.some(y => y.x.rationale) ? "rationales" : "answers";
    const msg = pct >= 90 ? "Excellent. You know this material." : pct >= 75 ? `Solid. Read the ${why} for the ones you missed.` : pct >= 50 ? `Getting there. Review the ${why}, then retry the missed questions.` : `Keep going. Study the material and the ${why} below, then try again.`;
    const ansText = x => x.type === "short" ? x.answer : x.type === "order" ? x.correct.map((ix, k) => `${k + 1}. ${x.options[ix]}`).join("  ") : x.correct.map(i => x.options[i]).join("; ");
    return `<div class="qz-res${missed.length ? "" : " solo"}"><div class="view-head"><h2>${esc(qz ? qz.title : "Quiz")} Results</h2></div>
      <section class="done-card">
        <p class="big-num">${right}<span> / ${total} correct, ${pct}%</span></p>
        <div class="score-bar"><i style="width:${pct}%"></i></div>
        <p>${msg}</p>
        ${quizAddedHtml(f)}
        <div class="row-actions">${missed.length ? `<button class="btn primary" data-act="ai-retry-missed">Retry the ${missed.length} Missed</button>` : ""}<button class="btn ${missed.length ? "" : "primary"}" data-act="ai-retake">Retake Whole Quiz</button><button class="btn" data-act="fc-exit">Done</button></div>
      </section></div>
      ${/* named as on a flashcard quiz's results (01-flashcards.js): "Review" read as the Review tab */ ""}${missed.length ? `<h3 class="fsec">Missed Questions</h3><ul class="miss-list">${missed.map(y => `<li><span class="q">${esc(y.x.stem)}</span><span class="a">Answer: <b>${esc(ansText(y.x))}</b></span>${y.x.rationale ? `<span class="mini">${esc(y.x.rationale)}</span>` : ""}</li>`).join("")}</ul>` : ""}`;
  }
  const letters = "ABCDEFGH";
  let body = "";
  if (q.type === "single" || q.type === "truefalse") {
    body = `<div class="mc ${q.type === "truefalse" ? "two-col" : ""}">${q.options.map((o, i) => {
      const cls = a ? (q.correct.includes(i) ? "right" : a.given.includes(i) ? "wrong" : "") : "";
      return `<button class="opt ${cls}" data-act="ai-pick" data-i="${i}" ${a ? "disabled" : ""}><span class="key">${q.type === "truefalse" && /^(true|false)$/i.test(String(o).trim()) ? String(o).trim()[0].toUpperCase() : letters[i]}</span><span>${esc(o)}${a && q.notes[i] ? `<small class="opt-note">${esc(q.notes[i])}</small>` : ""}</span></button>`; }).join("")}</div>`;
  } else if (q.type === "multiple") {
    const pick = a ? a.given : f.pick;
    body = `<div class="mc sata">${q.options.map((o, i) => {
      const on = pick.includes(i), isC = q.correct.includes(i);
      const cls = a ? (isC && on ? "right" : isC ? "missed" : on ? "wrong" : "") : on ? "on" : "";
      return `<button class="opt sa ${cls}" data-act="ai-toggle" data-i="${i}" aria-pressed="${on}" ${a ? "disabled" : ""}><span class="sa-box" aria-hidden="true"></span><span>${esc(o)}${a && q.notes[i] ? `<small class="opt-note">${esc(q.notes[i])}</small>` : ""}</span></button>`; }).join("")}</div>
      ${a ? "" : `<div class="row-actions"><button class="btn primary" data-act="ai-submit" ${pick.length ? "" : "disabled"}>Submit Answer</button></div>`}`;
  } else if (q.type === "order") {
    if (!f.order) f.order = q.options.map((o, i) => i);
    const seq = a ? a.given : f.order;
    body = `<ol class="order-list">${seq.map((ix, k) => {
      const cls = a ? (q.correct[k] === ix ? "right" : "wrong") : "";
      return `<li class="${cls}"><span class="num">${k + 1}</span><span class="txt">${esc(q.options[ix])}</span>${a ? "" : `<span class="mv"><button type="button" class="icon-btn sm" data-act="ai-up" data-i="${k}" aria-label="Move up" ${k === 0 ? "disabled" : ""}>↑</button><button type="button" class="icon-btn sm" data-act="ai-down" data-i="${k}" aria-label="Move down" ${k === seq.length - 1 ? "disabled" : ""}>↓</button></span>`}</li>`; }).join("")}</ol>
      ${a ? `<p class="mini">Correct order: ${q.correct.map((ix, k) => `${k + 1}. ${esc(q.options[ix])}`).join("  ")}</p>` : `<div class="row-actions"><button class="btn primary" data-act="ai-submit">Submit Order</button></div>`}`;
  } else {
    body = `<form class="written" id="aiForm"><label class="f">Your answer<input type="text" id="aiWritten" autocomplete="off" ${a ? `value="${esc(a.given)}" disabled` : `value="${esc(typedAnswer(f))}"`} data-noenter></label>${a ? "" : `<button type="submit" class="btn primary${aiReady() ? " ai-btn" : ""}">${aiReady() ? AI_ICON + " " : ""}Check</button>`}</form>`;
  }
  const verdict = a ? (a.correct ? (a.partial && a.partial.close ? "Close enough, counted as correct." : "Correct.") : q.type === "multiple" && a.partial ? `Not quite. You found ${a.partial.hit} of ${a.partial.of} correct answers${a.partial.extra ? ` and picked ${a.partial.extra} wrong one${a.partial.extra === 1 ? "" : "s"}` : ""}.` : "Not quite.") : "";
  const aiFb = f.aiFb && f.aiFb[f.i];
  const fb = a ? `<div class="feedback ${a.correct ? "ok" : "no"}" role="status"><b>${a.partial && a.partial.partly ? "Partly right." : verdict}</b>${q.type === "short" && !a.correct ? ` The answer is <span class="ans">${esc(String(q.answer).replace(/[.\s]+$/, ""))}</span>. <button class="link-btn" data-act="ai-override">I Was Right</button>` : ""}${aiFb ? `<p class="ai-fb">${AI_ICON}${esc(aiFb)}</p>` : ""}</div>
      ${q.rationale ? `<div class="rationale"><span class="face-label">Rationale</span><p>${esc(q.rationale)}</p>${q.source ? `<span class="mini">From ${esc(q.source)}</span>` : ""}</div>` : ""}
      ${explainHtml(`q|${f.deckId}|${f.quizId}|${q.id}`, q.type === "short" ? a.given : "")}
      <div class="row-actions"><button class="btn primary" data-act="ai-next" id="aiNext">${f.i + 1 < f.qs.length ? "Next Question" : "See Results"}</button></div>` : "";
  const label = {single: "Choose the best answer", truefalse: "True or false", multiple: "Select all that apply", order: "Put these in the correct order", short: "Type your answer"}[q.type];
  // Studyboard Credits so far: one per right answer (passing adds more at the end)
  const crLive = (() => { try { if (typeof SBSC === "undefined" || !SBSC) return ""; return SBSC.liveHtml(SBSC.quizTriesLeft("ai-" + (f.quizId || f.deckId)) ? f.ans.filter(x => x && x.correct).length : 0); } catch (e) { return ""; } })();
  return `${sessHead(qz && qz.kind === "case" ? "Case Study" : "Quiz", qz ? qz.title : "Quiz", `<span class="mini">Question ${f.i + 1} of ${f.qs.length}</span>${crLive}<button class="btn small" data-act="fc-exit">Quit</button>`)}
    <div class="progress"><i style="width:${Math.round(f.i / f.qs.length * 100)}%"></i></div>
    <section class="q-card ai-q" style="--c:${esc(colorOf(d ? d.courseId : ""))}">
      <span class="face-label">${label}${q.topic ? ` · ${esc(q.topic)}` : ""}</span>
      ${qz && qz.kind === "case" ? `<details class="case-box" ${f.i === 0 ? "open" : ""}><summary>${esc(qz.title)}</summary><p>${esc(qz.scenario)}</p>${f.qs.slice(0, f.i).filter(x => x.update).map(x => `<p class="case-prev">${esc(x.update)}</p>`).join("")}</details>` : ""}
      ${q.scen && !(qz && qz.kind === "case") ? `<div class="case-box mock-scen-q"><p>${esc(q.scen)}</p></div>` : ""}
      ${q.update ? `<div class="case-update"><span class="face-label">New Information</span><p>${esc(q.update)}</p></div>` : ""}
      <p class="q-prompt">${esc(q.stem)}</p>
      ${f.grading ? `<p class="status-msg"><span class="ai-spin" aria-hidden="true"></span> Checking your answer…</p>` : ""}
      ${body}${a ? "" : aiQuizHintHtml(f, q)}${fb}
    </section>`;
}
function aiQuizAction(act, el){
  const f = ui.fc;
  switch (act) {
    case "fc-ai": aiStudySheet(el.dataset.id || null); return true;
    case "ai-quiz-start": startAiQuiz(el.dataset.deck, el.dataset.id); return true;
    case "ai-quiz-del": {
      const d = clone(state.decks[el.dataset.deck]); if (!d) return true;
      const qz = (d.aiQuizzes || []).find(x => x.id === el.dataset.id);
      d.aiQuizzes = (d.aiQuizzes || []).filter(x => x.id !== el.dataset.id);
      if (ui.qzOpen === d.id + ":" + el.dataset.id) ui.qzOpen = null;
      saveDeck(d, `Deleted ${qz ? qz.title : "quiz"}`); return true;
    }
  }
  if (!f || f.mode !== "aiquiz") return false;
  const q = f.qs[f.i];
  switch (act) {
    case "ai-pick": aiAnswer([Number(el.dataset.i)]); return true;
    case "ai-toggle": { const i = Number(el.dataset.i); f.pick = f.pick.includes(i) ? f.pick.filter(x => x !== i) : f.pick.concat(i); render(); return true; }
    case "ai-up": case "ai-down": { const k = Number(el.dataset.i), j = act === "ai-up" ? k - 1 : k + 1; if (j >= 0 && j < f.order.length) { [f.order[k], f.order[j]] = [f.order[j], f.order[k]]; } render(); setTimeout(() => { const b = $(`[data-act="${act}"][data-i="${j}"]`); if (b && !b.disabled) b.focus(); }, 10); return true; }
    case "ai-submit": if (q.type === "multiple") { if (f.pick.length) aiAnswer(f.pick.slice()); } else if (q.type === "order") aiAnswer(f.order.slice()); return true;
    case "ai-next": f.i++; f.pick = []; f.order = null; render(); setTimeout(() => { const w = $("#aiWritten"); if (w) w.focus(); }, 20); return true;
    case "ai-override": { const a = f.ans[f.i]; if (a) { a.correct = true; a.partial = {close: true}; render(); } return true; }
    case "ai-retry-missed": { const ids = f.qs.filter((x, i) => !(f.ans[i] && f.ans[i].correct)).map(x => x.id); startAiQuiz(f.deckId, f.quizId, ids); return true; }
    case "ai-retake": startAiQuiz(f.deckId, f.quizId); return true;
  }
  return false;
}
document.addEventListener("submit", e => {
  if (e.target.id !== "aiForm") return;
  e.preventDefault(); const v = $("#aiWritten").value; if (!v.trim()) { $("#aiWritten").focus(); return; }
  const f = ui.fc, q = f && f.qs[f.i]; if (!q || f.grading) return;
  f.grading = true; render();
  smartGrade(q.stem, q.answer, v).then(r => { f.grading = false; if (ui.fc === f) { aiAnswer(v, r); setTimeout(() => { const n = $("#aiNext"); if (n) n.focus(); }, 30); } });
});
document.addEventListener("keydown", e => {
  if (ui.tab !== "flashcards" || !ui.fc || ui.fc.mode !== "aiquiz" || dlg.open || (e.target.closest && e.target.closest("input,textarea,select"))) return;
  const f = ui.fc, q = f.qs[f.i]; if (!q) return;
  // Ctrl, Cmd and Alt shortcuts belong to the browser; Enter on a focused button presses that button
  if (e.ctrlKey || e.metaKey || e.altKey || (e.key === "Enter" && e.target.closest && e.target.closest("button,a,[role=button],summary") && !e.target.closest("#aiNext"))) return;
  if (f.ans[f.i] && e.key === "Enter") { e.preventDefault(); e.stopPropagation(); aiQuizAction("ai-next", {dataset: {}}); return; }
  if (f.ans[f.i]) return;
  if (q.type === "truefalse" && /^[tf]$/i.test(e.key)) {
    const want = e.key.toLowerCase() === "t" ? /^true$/i : /^false$/i, i = q.options.findIndex(o => want.test(String(o).trim()));
    if (i >= 0) { e.preventDefault(); e.stopPropagation(); aiAnswer([i]); return; }
  }
  const k = "123456".indexOf(e.key) >= 0 ? Number(e.key) - 1 : "abcdef".indexOf(e.key.toLowerCase());
  if (k >= 0 && k < q.options.length && (q.type === "single" || q.type === "truefalse")) { e.preventDefault(); e.stopPropagation(); aiAnswer([k]); }
  else if (k >= 0 && k < q.options.length && q.type === "multiple") { e.preventDefault(); e.stopPropagation(); aiQuizAction("ai-toggle", {dataset: {i: String(k)}}); }
}, true);
// A deck's page
function deckAiBar(d){
  const w = weakSpots([d.id]), nq = (d.aiQuizzes || []).filter(q => q && q.questions && q.questions.length).length;
  if (inPreview() && !w.n && !nq) return "";
  // Weak Spots is a study action, so it gets its own row above the AI offer rather than sitting inside it
  // (only where the deck's Progress panel doesn't list them already: questions kept missing with no card to go with them)
  const weak = w.n && !(w.cards.length && window.SBPRO && SBPRO.deckPanel) ? `<div class="ws-row"><span class="ws-ic" aria-hidden="true"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/></svg></span><span class="ws-t"><b>${w.n === 1 ? "1 weak spot" : `${w.n} weak spots`}</b><span class="mini">Cards and questions you keep missing</span></span><button class="btn small primary" data-act="fc-weak" data-id="${esc(d.id)}">Practice</button></div>` : "";
  const btns = inPreview() ? "" : `<span class="aiq-btns"><button class="btn small ai-btn" data-act="fc-ai-cards" data-id="${esc(d.id)}">${AI_ICON} Make Cards</button></span>`;
  const callout = inPreview() && !nq ? "" : `<div class="ai-callout">${AI_ICON}<span>${inPreview() ? "" : `Upload lecture slides or notes and let ${esc(aiWho("AI"))} write flashcards for this deck.`}${nq ? ` ${nq === 1 ? "Its quiz is" : `Its ${nq} quizzes are`} in <button class="link-btn" data-act="rv-view" data-id="quizzes">Quizzes</button>.` : ""}</span>${btns}</div>`;
  return weak || callout ? `<section class="aiq-sec">${weak}${callout}</section>` : "";
}
function aiQuizzesHtml(d){
  const list = d.aiQuizzes || [];
  const w = weakSpots([d.id]);
  const btn = `<span class="aiq-btns">${w.n ? `<button class="btn small" data-act="fc-weak" data-id="${esc(d.id)}">Weak Spots <span class="n-badge">${w.n}</span></button>` : ""}${d.cards.length >= 3 && !inPreview() ? `<button class="btn small ai-btn" data-act="fc-case" data-id="${esc(d.id)}">${AI_ICON} Case Study from Cards</button>` : ""}<button class="btn small ai-btn" data-act="fc-ai" data-id="${esc(d.id)}">${AI_ICON} Make Cards</button></span>`;
  if (!list.length) return `<div class="ai-callout">${AI_ICON}<span>Upload lecture slides or notes and let ${esc(aiWho("AI"))} write flashcards and practice questions in the style you want, like an AP exam or your professor's midterm, with rationales.</span>${btn}</div>`;
  return `<h3 class="fsec">${AI_ICON}Practice Quizzes<span class="n">${list.length}</span><span class="spacer"></span>${btn}</h3>
    <ul class="aiq-list">${list.slice().reverse().map(qz => { const last = (qz.results || [])[qz.results.length - 1];
      return `<li class="${qz.kind === "case" ? "is-case" : ""}"><div class="aiq-main"><b>${qz.kind === "case" ? `<span class="pill">Case Study</span> ` : ""}${esc(qz.title)}</b><span class="mini">${qz.questions.length} questions${qz.style ? " · " + esc(qz.style.slice(0, 80)) + (qz.style.length > 80 ? "…" : "") : ""}${last ? ` · last score ${last.score}/${last.total}` : ""}</span></div>
        <button class="btn small primary" data-act="ai-quiz-start" data-deck="${esc(d.id)}" data-id="${esc(qz.id)}">Start</button><button class="x-btn" data-act="ai-quiz-del" data-deck="${esc(d.id)}" data-id="${esc(qz.id)}" aria-label="Delete ${esc(qz.title)}">${CLOSE}</button></li>`; }).join("")}</ul>`;
}

/* AI syllabus reading */
const SYL_SCHEMA = {type: "OBJECT", properties: {
  course: {type: "OBJECT", properties: {
    name: {type: "STRING"}, code: {type: "STRING"}, instructor: {type: "STRING"}, term: {type: "STRING"},
    room: {type: "STRING"}, officeHours: {type: "STRING"},
    meetings: {type: "ARRAY", items: {type: "OBJECT", properties: {
      kind: {type: "STRING", enum: ["Lecture", "Lab", "Discussion", "Tutorial", "Office Hours", "Other"]},
      days: {type: "ARRAY", items: {type: "INTEGER"}, description: "0=Sunday, 1=Monday ... 6=Saturday"},
      start: {type: "STRING", description: "24-hour HH:MM"}, end: {type: "STRING", description: "24-hour HH:MM"}, where: {type: "STRING"}}, required: ["kind", "days", "start", "end"]}},
    links: {type: "ARRAY", items: {type: "OBJECT", properties: {label: {type: "STRING"}, url: {type: "STRING"}}, required: ["url"]}}}, required: ["name"]},
  items: {type: "ARRAY", items: {type: "OBJECT", properties: {
    title: {type: "STRING"}, type: {type: "STRING", enum: ["Assignment", "Exam", "Quiz", "Reading", "Project", "Lab", "Other"]},
    due: {type: "STRING", description: "YYYY-MM-DD, or empty if the syllabus gives no date"}, time: {type: "STRING", description: "24-hour HH:MM, or empty"},
    start: {type: "STRING", description: "YYYY-MM-DD when the work is assigned or opens, or empty"},
    weight: {type: "NUMBER", description: "Percent of the final course grade this single item is worth, or 0 if unknown"},
    hours: {type: "NUMBER", description: "Realistic hours of work for a typical student (0 for exams, quizzes and items without work)"},
    location: {type: "STRING"}, reading: {type: "STRING", description: "For readings: what to read"},
    note: {type: "STRING", description: "The syllabus line this came from, shortened"},
    sure: {type: "BOOLEAN", description: "false if the date or details had to be guessed"}}, required: ["title", "type", "due"]}},
  rules: {type: "OBJECT", properties: {
    drops: {type: "ARRAY", items: {type: "OBJECT", properties: {category: {type: "STRING", enum: ["Assignment", "Exam", "Quiz", "Reading", "Project", "Lab", "Other"]}, count: {type: "INTEGER", description: "How many of the lowest are dropped"}}, required: ["category", "count"]}},
    bonus: {type: "NUMBER", description: "The most extra credit, in percentage points, that can be added to the final course grade, or 0"}}}},
  required: ["course", "items"]};
// The AI's grading rules -> the Grades page's form, or null
function aiSylRules(r){
  r = r && typeof r === "object" ? r : {};
  const seen = new Set(), drops = (Array.isArray(r.drops) ? r.drops : []).map(d => ({cat: String((d && d.category) || ""), n: Math.floor(Number(d && d.count)), src: "syllabus"}))
    .filter(d => TYPES.includes(d.cat) && d.cat !== "Study" && d.n >= 1 && d.n <= 10 && !seen.has(d.cat) && seen.add(d.cat));
  const b = Number(r.bonus), bonus = b > 0 && b <= 10 ? {pts: Math.round(b * 100) / 100, got: 0, src: "syllabus"} : null;
  return drops.length || bonus ? {drops, bonus} : null;
}
/* A small model reading a syllabus invents weights and works dates out wrongly (on the stand-in model: "next week" a week late, a
   10% weight that wasn't there). On the device, every weight must be in the syllabus, or follow from one there ("Quizzes 20%"
   over 10 quizzes is 2%), else it's left blank; every date not written in the syllabus is marked to double-check. */
function aiDevCheckSyllabus(items, text){
  if (!text || text.length < 40) return;
  // the syllabus's percentages ("20%", "25 percent"), not every number in it ("10 quizzes" isn't a weight)
  const t = text.toLowerCase(), nums = [...t.matchAll(/(\d+(?:\.\d+)?)\s*(?:%|percent\b|pct\b)/g)].map(m => Number(m[1]));
  const pct = new Set(nums);
  // a category's share split over a count the syllabus gives ("Quizzes 20% (10 quizzes)" is 2% each)
  const counts = [...t.matchAll(/\b(\d{1,2})\b(?!\s*(?:%|percent|pct|\.\d|[/:-]\d))/g)].map(m => Number(m[1])).filter(k => k >= 2 && k <= 40);
  const weightOk = w => pct.has(w) || nums.some(p => p > w && p <= 100 && counts.some(k => Math.abs(p / k - w) < 0.15));
  const MON = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];
  const dateIn = iso => { const [y, m, d] = iso.split("-").map(Number); if (!m || !d) return false; const mn = MON[m - 1], ab = mn.slice(0, 3);
    return new RegExp(`\\b(${mn}|${ab}\\.?)\\s+${d}(st|nd|rd|th)?\\b|\\b${d}(st|nd|rd|th)?\\s+(of\\s+)?(${mn}|${ab})\\b|\\b0?${m}[/.-]0?${d}\\b|\\b${y}-0?${m}-0?${d}\\b`, "i").test(t); };
  items.forEach(i => {
    if (i.weight != null && !weightOk(i.weight)) i.weight = null;
    if (i.due && !dateIn(i.due) && i.source !== "ai-low") i.source = "ai-low";
  });
}
async function aiReadSyllabus(parts, onStatus, signal){
  const today = todayISO();
  const res = await aiCall({task: "syllabus", maxTokens: 32000, temperature: 0.1, onStatus, signal, schema: SYL_SCHEMA, parts: parts.concat({text: `Today is ${today}. Read this course syllabus and extract the course details and every dated deliverable.`}),
    system: `You extract structured data from college course syllabi for a student planner. Be precise and complete.
Rules:
- One item per graded deliverable or required reading with a date: each homework, problem set, quiz, exam (midterms and the final), lab or lab report, project milestone, paper, presentation, and each dated reading assignment. Do not list holidays, "no class" days, add/drop deadlines, office hours, or policy text as items.
- Resolve every date to YYYY-MM-DD. Use the term and year stated in the syllabus; if none, use the school term that contains or follows ${today}. Resolve "Week 5 Friday", "Class 12", or dates in schedule tables using the course calendar and meeting days.
- Titles are short and specific, like "Homework 3", "Midterm 1", "Lab 4 Report", "Read Ch. 5".
- time: due time or exam start time in 24-hour HH:MM if given. For exams held in class, use the class start time.
- weight: the percent of the final grade for that single item. If a category is worth a total, divide it evenly across every item in it, counting any that will be dropped (e.g. "Quizzes 20%, 10 quizzes, lowest 2 dropped" is 2% each). Use 0 if unknown.
- rules: the grading policy's rules. drops: each "lowest N dropped" rule, with the category it applies to and how many are dropped (use Exam only when midterms or tests are dropped). Leave out rules where a later mark replaces an earlier one. bonus: the most extra credit, in percentage points, that can be added to the final course grade; 0 if there is none or it only counts inside one assignment or exam.
- meetings: every regular class meeting (lecture, lab, discussion, tutorial) and the instructor's office hours, with days as numbers (0=Sunday) and 24-hour times.
- sure=false when you had to infer the date.
Return JSON only.`});
  const d = res.data || {}, c = d.course || {};
  // a real calendar day: "2026-02-30" is left blank, not saved
  const isDate = s => /^\d{4}-\d{2}-\d{2}$/.test(s || "") && !isNaN(Date.parse(s + "T00:00:00Z")) && new Date(s + "T00:00:00Z").toISOString().slice(0, 10) === s, isTime = s => /^([01]\d|2[0-3]):[0-5]\d$/.test(s || "");
  const meetings = (Array.isArray(c.meetings) ? c.meetings : []).map(m => ({id: uid(), kind: MEET_KINDS.includes(m.kind) ? m.kind : "Other", days: [...new Set((m.days || []).map(Number).filter(x => x >= 0 && x <= 6))].sort(), start: isTime(m.start) ? m.start : "", end: isTime(m.end) ? m.end : "", where: String(m.where || "").trim()})).filter(m => m.days.length && m.start && m.end && m.end > m.start);
  const course = {name: String(c.name || "").trim(), code: String(c.code || "").trim(), instructor: String(c.instructor || "").trim(), room: String(c.room || "").trim(), office: String(c.officeHours || "").trim(),
    schedule: meetingsSummary(meetings), meetings, links: (Array.isArray(c.links) ? c.links : []).map(l => ({label: String(l.label || "Link").trim() || "Link", url: String(l.url || "").trim()})).filter(l => safeUrl(l.url)).slice(0, 8)};
  const items = (Array.isArray(d.items) ? d.items : []).map(i => ({title: String(i.title || "").trim(), type: TYPES.includes(i.type) ? i.type : "Other", due: isDate(i.due) ? i.due : "", start: isDate(i.start) ? i.start : "", time: isTime(i.time) ? i.time : "",
    weight: Number(i.weight) > 0 && Number(i.weight) <= 100 ? Math.round(Number(i.weight) * 10) / 10 : null, hours: Number(i.hours) > 0 && Number(i.hours) < 200 ? Math.round(Number(i.hours) * 4) / 4 : null, source: i.sure === false ? "ai-low" : "ai", note: String(i.note || i.title || "").slice(0, 300), hasDue: true,
    location: String(i.location || "").trim(), reading: String(i.reading || "").trim()})).filter(i => i.title);
  if (aiOnDevice()) aiDevCheckSyllabus(items, parts.filter(p => p && typeof p.text === "string").map(p => p.text).join("\n"));
  const gate = aiGateSyllabus(items, today); items.length = 0; gate.items.forEach(i => items.push(i));
  items.sort((a, b) => (a.due || "9999") < (b.due || "9999") ? -1 : (a.due || "9999") > (b.due || "9999") ? 1 : 0);
  const gateNote = [gate.fixed ? `${gate.fixed} date${gate.fixed === 1 ? " looked" : "s looked"} wrong (far from the rest) and ${gate.fixed === 1 ? "was" : "were"} left blank for you to fill in.` : "", gate.dups ? `${gate.dups} repeated item${gate.dups === 1 ? " was" : "s were"} merged.` : ""].filter(Boolean).join(" ");
  return {course, items, term: c.term ? {label: String(c.term)} : null, weightsFound: items.some(i => i.weight != null), ai: true, gateNote, rules: aiSylRules(d.rules), truncated: !!res.truncated};
}

/* Settings: turning AI on and choosing a model */
// What Studyboard AI Pro says about the last 7 days, for Settings
function aiProLine(){
  const t = aiProGet() || {}, when = aiProResets();
  return `Included with Pro${t.usedPct ? `: ${t.usedPct}% used over the last 7 days` : ""}${when && t.usedPct >= 100 ? `, more back ${when}` : ""}.${t.soft && t.usedPct < 100 ? " Everyday jobs think a little less now, so the rest lasts." : ""}`;
}
/* The AI menu's usage card: the last 7 days as a percentage, and today's share, with no amounts or costs. The chip in its header
   always says where things stand; amber once everyday answers get shorter, orange when the allowance or the day is used up. */
const SBAI_STAR = '<svg viewBox="0 0 24 24" width="21" height="21" fill="currentColor" aria-hidden="true"><path d="M12 4.5l1.9 5.6 5.6 1.9-5.6 1.9L12 19.5l-1.9-5.6-5.6-1.9 5.6-1.9z"/></svg>';
function aiUseCard(){
  const t = aiProGet() || {}, today = new Date().toISOString().slice(0, 10), when = aiProResets();
  const m = Math.max(0, Math.min(100, Math.round(Number(t.usedPct) || 0)));
  const dayOut = t.outDay === today, d = dayOut ? 100 : t.dayDay === today && typeof t.dayPct === "number" ? Math.max(0, Math.min(100, Math.round(t.dayPct))) : null;
  const monthOut = m >= 100, low = !monthOut && !!t.soft;
  // the server's day ends at midnight UTC: said in this person's own time
  const dayEndAt = (() => { const n = new Date(); return new Date(Date.UTC(n.getUTCFullYear(), n.getUTCMonth(), n.getUTCDate() + 1)); })();
  const dayEnds = (() => { try { return dayEndAt.toLocaleTimeString(undefined, {hour: "numeric", minute: "2-digit"}); } catch(e) { return ""; } })();
  // later today where they live (west of UTC), or tomorrow
  const backToday = dayEndAt.toDateString() === new Date().toDateString(), back = backToday && dayEnds ? `back at ${dayEnds}` : "back tomorrow";
  const st = monthOut ? "out" : dayOut ? "day" : low ? "warn" : "";
  const ringCls = monthOut || dayOut ? "out" : low ? "warn" : "", ringPct = monthOut || dayOut ? 100 : m;
  const chip = monthOut ? "Used up" : dayOut ? back.replace(/^b/, "B") : `${m}%`;
  const bar = (label, pct, cls, extra) => `<div class="sbai-row${extra ? " " + extra : ""}"><span>${label}</span><span class="sbai-bar${cls ? " " + cls : ""}" role="img" aria-label="${pct}% of ${label === "Today" ? "today's share" : "the last 7 days"} used"><i style="width:${pct}%"></i></span><span>${pct}%</span></div>`;
  const note = monthOut ? `Back ${when ? `<b>${esc(when)}</b>` : "soon"}. Until then, AI keeps working with your backup key below.`
    : dayOut ? `You've used today's share of Studyboard AI Pro. It's ${esc(back)}, or keep going with your backup key below.`
    // the allowance is the last 7 days, rolling: what was used a week ago comes back day by day, so there's no single date to wait for
    : low ? `Everyday answers are a little shorter now, so the rest lasts. Big jobs work as usual. Use from over a week ago keeps coming back each day.`
    // the free weeks' taste: a little each day, no 7-day rollover to explain
    : aiProTrial() ? `Your free weeks include a little Studyboard AI Pro each day, more on your first and last days. Get Pro for much more, every day.`
    : `Included with Pro. Counts the last 7 days, so use from over a week ago comes back each day${d != null && dayEnds ? `; today's share resets at ${esc(dayEnds)}.` : "."}`;
  return `<div class="sbai-use${st ? " is-" + st : ""}" id="sbaiUse">
    <div class="sbai-head"><span class="sbai-ic">${SBAI_STAR}</span><b>Studyboard AI Pro</b><span class="sbai-chip"><svg class="sbai-ring" viewBox="0 0 24 24" aria-hidden="true"><circle class="t" cx="12" cy="12" r="9"/><circle class="v${ringCls ? " " + ringCls : ""}" cx="12" cy="12" r="9" stroke-dasharray="56.5" stroke-dashoffset="${(56.5 * (1 - ringPct / 100)).toFixed(1)}"/></svg>${esc(chip)}</span></div>
    <div class="sbai-num">${m}%<small>used, last 7 days</small></div>
    <div class="sbai-rows">${bar("Last 7 days", m, monthOut ? "out" : low ? "warn" : "")}${d != null ? bar("Today", d, dayOut ? "out" : "", "today") : ""}</div>
    <p class="sbai-note">${note}</p></div>`;
}
/* The two kinds of AI, side by side in AI Settings and in the popup when the free weeks end: the free AI that runs on the student's
   own computer (or, on iPhone, Apple Intelligence in the Studyboard app) and Studyboard AI Pro, which runs in the cloud on any
   device. A plain comparison: what each is, where it runs and where what you send goes, with a rating tag (Fair, Good, Excellent)
   instead of accuracy figures. No memory sizes in the names (which free model a computer gets is said inside, under Model). */
const aiOnPhone = () => (typeof DEVAI !== "undefined" && DEVAI.kind === "apple") || (typeof devPhone === "function" && devPhone());
const AI_LEVEL_PRO = {id: "pro", name: "Studyboard AI Pro", where: "With Pro, on any device, with nothing to set up. Stronger with long files, photos and PDFs."};
const aiLevels = () => [aiOnPhone()
  ? {id: "free", name: "Free AI", where: typeof DEVAI !== "undefined" && DEVAI.kind === "apple" ? "Free, runs on your phone with Apple Intelligence, the AI behind Siri." : "Free in the Studyboard iPhone app, with Apple Intelligence. Not in a phone's browser."}
  : {id: "free", name: "Free AI", where: "Free and private: it runs on this computer, where it can."}, AI_LEVEL_PRO];
// the free AI's model on this browser: Chrome's or Edge's own built-in AI, otherwise Google's Gemma 4 E2B
function aiLevel8Model(){
  const ua = navigator.userAgent || "", edge = typeof devBrowser === "function" && devBrowser() === "Edge";
  if (typeof DEVAI !== "undefined" && DEVAI.kind === "litert") return "Google's Gemma 4 E4B";
  if (typeof DEVAI !== "undefined" && DEVAI.kind === "webllm") return "Google's Gemma 4 E2B";
  if (edge) return "Edge's built-in AI (Microsoft's Phi-4-mini)";
  if (/Chrome\//.test(ua) && !/OPR\/|Firefox|FxiOS|CriOS|SamsungBrowser/.test(ua) && !navigator.brave) return "Chrome's built-in AI (Google's Gemini Nano)";
  return "Google's Gemma 4 E2B";
}
// How good each AI is, as a tag on its row: the free AI on a phone (Apple Intelligence) and Studyboard AI Free 8GB (or Lite) are
// Fair, Studyboard AI Free 16GB is Good, Studyboard AI Pro is Excellent
function aiLevelRating(id){
  if (id === "pro") return "excellent";
  if (aiOnPhone()) return "fair";
  return typeof devTier === "function" && devTier() === "16" ? "good" : "fair";
}
const AI_RATING_WORD = {fair: "Fair", good: "Good", excellent: "Excellent"};
// what each rating means in practice, shown first when its row is opened
const aiRatingText = id => {
  const r = aiLevelRating(id);
  if (r === "excellent") return "The most accurate. Flashcards, quizzes, mock exams and explanations you can rely on, and it reads long files, photos and PDFs well.";
  if (r === "good") return "Handles most everyday jobs well, including flashcards and quizzes from your notes. Long files and tricky questions can still trip it up, so look over what it makes.";
  if (aiOnPhone()) return "Fine for quick questions, short summaries and simple study help. It gets some facts wrong and has trouble with long notes and files, so check what it makes.";
  return "Fine for quick questions, short summaries and planning help. It gets some facts wrong, and more of its flashcards and quizzes need fixing, so look them over before you study.";
};
const aiRatingTag = id => { const r = aiLevelRating(id); return `<span class="ai-tier-rate r-${r}" title="How good its answers are: ${AI_RATING_WORD[r]}">${AI_RATING_WORD[r]}</span>`; };
// o.trial: the free weeks just ended (trialEndPop): no buttons inside, and with o.mine (they had its taste) Studyboard AI Pro is
// marked as what they used
function aiTiersCard(o){
  o = o || {};
  const c = aiCfg(), now = o.trial ? (o.mine ? "pro" : "") : c.provider === "studyboard" || (c.provider === "anthropic" && c.model === "studyboard") ? "pro" : c.provider === "device" ? "free" : "";
  const fact = (h, t) => `<div class="ai-tier-fact"><b>${h}</b><span>${t}</span></div>`;
  const hasPro = (typeof aiProAvail === "function" && aiProAvail()) || (typeof aiProUser === "function" && aiProUser());
  const onPro = (() => { try { return typeof PLAN !== "undefined" && !!PLAN && PLAN.isPro(); } catch (e) { return false; } })();
  const apple = typeof DEVAI !== "undefined" && DEVAI.kind === "apple";
  // the free AI can't run here: a phone's browser, an iPhone without Apple Intelligence on, or a computer that can't (devNoneShow)
  const naFree = now !== "free" && (aiOnPhone() ? !(apple && ["available", "downloading"].includes(DEVAI.status)) : typeof devNoneShow === "function" && devNoneShow());
  const naWhy = !naFree ? "" : aiOnPhone() ? (apple && typeof devAppleWhy === "function" && devAppleWhy()) || "It runs in the Studyboard app on an iPhone with Apple Intelligence, or on a computer." : String(typeof devNoneText === "function" ? devNoneText() : "").replace(/\s*(A free key below works(?: instead| everywhere)?|Or add a free key below)\./g, "");
  const more = t => fact("How Well It Works", `<span class="ai-tier-rate r-${aiLevelRating(t.id)} in-text">${AI_RATING_WORD[aiLevelRating(t.id)]}</span> ${aiRatingText(t.id)}`) + moreFacts(t);
  const moreFacts = t => {
    if (t.id === "free" && aiOnPhone()) return (naFree ? fact("On This Device", esc(naWhy) + " Studyboard AI Pro works on any device.") : "")
      + fact("Model", "Apple Intelligence, the on-device AI behind Siri. It's built into the iPhone, so there's nothing to download.")
      + fact("Private", "It runs entirely on your phone. Your questions, notes and files stay on this device: nothing is sent to Studyboard or anyone else.")
      + (naFree && apple ? "" : fact("Setup", "Turn on Apple Intelligence in the iPhone's Settings, under Apple Intelligence &amp; Siri. It needs an iPhone 15 Pro or newer on iOS 26 or later."));
    if (t.id === "free") return (naFree ? fact("On This Device", esc(naWhy) + " Studyboard AI Pro works on any device.") : "")
      + fact("Model", `${esc(aiLevel8Model())}. Chrome uses its built-in AI, Edge uses its own, and other browsers use Google's Gemma.`)
      + fact("Private", "It runs entirely on your computer. Your questions, notes and files stay on this device: nothing is sent to Studyboard or anyone else. If Look Things Up on the Web is on, only the search words go to Wikipedia, Wiktionary or OpenAlex.")
      + fact("Setup", "Nothing to set up in Chrome or Edge, which download their own AI. Other browsers download Gemma once (about 2.8 GB), then it also works offline.");
    return fact("Model", "Claude, by Anthropic. It reads long files, photos and PDFs, and can search the web.")
      + fact("Where Your Data Goes", "Each request (what you type, plus the material for that job, like a note, file or your deadlines) goes over an encrypted connection to Studyboard's AI server on Cloudflare, which passes it to Anthropic and sends the answer back. Studyboard's server doesn't store it or keep logs of it.")
      + fact("Not Used for Training", `Studyboard pays for Claude through Anthropic's API, and Anthropic doesn't use what's sent through its paid API to train its models. See <a href="https://www.anthropic.com/legal/privacy" target="_blank" rel="noopener noreferrer">Anthropic's privacy policy</a>.`)
      + fact("Works Everywhere", "Phones, tablets and laptops, with nothing to download.")
      + (o.trial ? "" : hasPro ? `<p class="ai-tier-incl">Included with your Pro plan.</p>` : onPro && typeof PLAN !== "undefined" && PLAN && PLAN.aiPending && PLAN.aiPending() ? `<p class="ai-tier-incl">Starts ${esc(new Date(PLAN.aiPending()).toLocaleDateString(undefined, {month: "short", day: "numeric"}))}, with your first payment.</p>` : onPro ? `<p class="ai-tier-incl">Your Pro plan doesn't include it. Subscribe to add it.</p><button type="button" class="btn ai-tier-get" data-act="plan-open" data-reason="Subscribe to Pro to get Studyboard AI Pro">Get Studyboard AI Pro</button>` : typeof PLAN !== "undefined" && PLAN && PLAN.openSheetPick ? `<button type="button" class="btn ai-tier-get" data-act="ai-level-pro">Get Pro</button>` : "");
  };
  const hid = o.trial ? "aiTiersEndH" : "aiTiersH";
  return `<div class="ai-tiers${o.trial ? " ai-tiers-end" : ""}"${o.trial ? "" : ` id="aiTiersLive"`} role="group" aria-labelledby="${hid}"><p class="ai-tiers-h" id="${hid}">Free AI and Studyboard AI Pro</p>
    ${aiLevels().map(t => `<details class="ai-tier${t.id === now ? " on" : ""}${t.id === "pro" ? " pro" : ""}"><summary><div class="ai-tier-top"><b>${t.name}</b>${t.id === "pro" ? `<span class="pro-badge">Pro</span>` : ""}${(t.id === "free" && naFree) || t.id === now ? `<span class="ai-tier-tags">${t.id === "free" && naFree ? `<span class="ai-tier-na">${aiOnPhone() && !apple ? "In the iPhone App" : "Not on This Device"}</span>` : ""}${t.id === now ? `<span class="ai-tier-chip">${o.trial ? "Your Free Weeks" : "In Use"}</span>` : ""}</span>` : ""}${aiRatingTag(t.id)}<svg class="ai-tier-chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></div>
      <span class="mini ai-tier-where">${t.where}</span></summary>
      <div class="ai-tier-more">${more(t)}</div></details>`).join("")}</div>`;
}
document.addEventListener("click", e => { const b = e.target.closest && e.target.closest('[data-act="ai-level-pro"]'); if (!b || typeof PLAN === "undefined" || !PLAN || !PLAN.openSheetPick) return;
  e.preventDefault(); const d = b.closest("dialog"); try { if (d) d.close(); } catch (x) {} PLAN.openSheetPick("Studyboard AI Pro gives more accurate, higher-quality answers, on any device."); });
function aiRow(){
  const on = aiReady(), c = aiCfg();
  if (on && c.provider === "anthropic" && c.model === "studyboard") { const v = ownView(); return `<div class="cap-row" style="flex-wrap:wrap"><span style="flex:1;min-width:200px;font-weight:600">${AI_ICON} AI Features<span class="sub">${aiProUser() ? "On, using Studyboard AI Pro with your own key, matched to each job." : "On, using your Claude key in Studyboard AI Pro Mode: Claude Haiku 5.5, matched to each job."}${v.usedPct ? ` ${v.usedPct}% of the limit used over the last 7 days.` : ""}${(a => a.on ? " Automatic AI is on." : a.reason === "trial" ? " During your free weeks, Today's Plan uses Studyboard's own planning, so all of your free AI is kept for what you ask. Automatic AI starts with Pro." : " Automatic AI is off.")(autoState())}</span></span><button class="btn small" data-act="ai-setup">Manage</button></div>`; }
  if (on && c.provider === "studyboard") return `<div class="cap-row" style="flex-wrap:wrap"><span style="flex:1;min-width:200px;font-weight:600">${AI_ICON} AI Features<span class="sub">On, using Studyboard AI Pro. ${esc(aiProLine())}${(a => a.on ? " Automatic AI is on." : a.reason === "trial" ? " During your free weeks, Today's Plan uses Studyboard's own planning, so all of your free AI is kept for what you ask. Automatic AI starts with Pro." : " Automatic AI is off.")(autoState())}</span></span><button class="btn small" data-act="ai-setup">Manage</button></div>`;
  return `<div class="cap-row" style="flex-wrap:wrap"><span style="flex:1;min-width:200px;font-weight:600">${AI_ICON} AI Features<span class="sub">${inPreview() ? "Available in the Studyboard app and on your website." : on ? c.provider === "device" ? `On, using ${typeof aiDevName === "function" ? aiDevName() : esc(aiModelName(c.provider, c.model))}: free, and it runs on this computer.${esc(aiStarterRowLine())}` : `On, using ${esc(aiModelName(c.provider, c.model))}${c.provider === "gemini" && c.model !== "gemini-3.1-pro-preview" ? " (free)" : " (paid)"}.${esc(aiStarterRowLine())}` : Object.keys(aiBlockedKeys()).length ? `Off. Studyboard no longer uses your own ${esc(Object.keys(aiBlockedKeys()).map(p => AI_PROVIDERS[p].short).join(" and "))} key. ${aiGemAllowed() ? "Add a free Gemini key, or get" : "Use the free AI on your computer, or get"} Studyboard AI Pro with Pro.` : aiGemAllowed() ? "Off. Free with a Google Gemini key: study sets from your slides, quick add, explanations, exam plans and more." : "Off. Use the free AI on your computer, or Studyboard AI Pro with Pro: study sets from your slides, quick add, explanations, exam plans and more."}${on && c.provider !== "device" ? (a => a.on ? " Automatic AI is on." : a.reason === "confirm" ? " Automatic AI is paused until you confirm paid use." : " Automatic AI is off.")(autoState()) : ""}</span></span>${inPreview() ? "" : `<button class="btn small ${on ? "" : "primary"}" data-act="ai-setup">${on ? "Manage" : "Set Up"}</button>`}</div>`;
}
// Which company a pasted key is from, by its format (Claude keys also start with sk-, so they're checked first)
const aiKeyKind = k => /^sk-ant-/.test(k) ? "anthropic" : /^sk-/.test(k) ? "openai" : /^AIza/.test(k) ? "gemini" : "";
// opts.code: a code from another device (a scanned link) to offer at the top
/* A Gemini API key is for adults only: Google's Gemini API terms require users to be 18 or older. The option shows only for a
   signed-in student whose birthday (asked at sign-up) makes them 18 or older, read from the server with their own sign-in
   (my_age, supabase-usernames.sql); nobody else sees it, and the free AI on their computer is what they use. */
const GEMINI_TERMS = "https://ai.google.dev/gemini-api/terms";
let aiAge = {uid: "", age: null, at: 0};
// (and only for students already using Studyboard: aiGemAllowed. Everything that offers a Gemini key asks this)
const aiAdult = () => aiGemAllowed() && (!!(typeof sbUser !== "undefined" && sbUser && aiAge.uid === sbUser.id && aiAge.age != null && aiAge.age >= 18) || !!window.__SB_ADULT);
async function aiAgeCheck(){
  try {
    if (typeof sbUser === "undefined" || !sbUser || typeof sb === "undefined" || !sb) return false;
    if (aiAge.uid === sbUser.id && Date.now() - aiAge.at < 3600000) return false;
    const {data, error} = await sb.rpc("my_age"); if (error) return false;
    const before = aiAdult(); aiAge = {uid: sbUser.id, age: Number.isInteger(data) ? data : null, at: Date.now()};
    return aiAdult() !== before;
  } catch (e) { return false; }
}
/* Whether there's AI here without paying for it: AI already on (Studyboard AI Pro included), a free AI this device runs or can
   download (or is fetching), or a key of the student's own. False on a phone's browser with no AI on, for example, where Turn On AI
   can only recommend Studyboard AI Pro: features that need AI aren't offered to a free student there as if they were free. */
function aiFreeWay(){
  try {
    if (aiReady() || (typeof aiProAvail === "function" && aiProAvail())) return true;
    const D = typeof DEVAI !== "undefined" ? DEVAI : {};
    if (D.kind && D.status && D.status !== "unavailable") return true;
    if (D.e4b === "downloading" || D.warm) return true;
    return aiAdult();
  } catch (e) { return true; }
}
/* Turn On AI: the first sheet while no AI is on. One recommended way, in plain words: the free AI on this computer when it can run
   it, else Studyboard AI Pro (any device), else signing in for a free key. Each other way that works here is a plain button below
   it. Keys, models, Automatic AI, a backup key and Report an AI Response are in AI Settings, behind Advanced (aiSetupSheet with
   opts.advanced). Opened from a feature, the title names it and opts.alt (the way to do it without AI) stays. */
function aiTurnOnSheet(fromFeature, opts){
  opts = opts || {};
  const D = typeof DEVAI !== "undefined" ? DEVAI : {}, apple = D.kind === "apple";
  const phoneWeb = !apple && typeof devPhone === "function" && devPhone();
  const webFree = D.kind === "webllm" && D.status === "declined";
  const signedIn = typeof sbUser !== "undefined" && !!sbUser && !sbUser.is_anonymous;
  const plan = typeof PLAN !== "undefined" && PLAN ? PLAN : null;
  const isPro = (() => { try { return !!(plan && plan.isPro && plan.isPro()); } catch (e) { return false; } })();
  const pending = plan && plan.aiPending ? plan.aiPending() : 0;
  const proBtn = cls => isPro ? `<button type="button" class="btn${cls}" data-act="plan-open" data-reason="Subscribe to Pro to get Studyboard AI Pro">Get Studyboard AI Pro</button>`
    : plan && plan.openSheetPick ? `<button type="button" class="btn${cls}" data-act="ai-level-pro">Get Studyboard AI Pro</button>`
    : `<button type="button" class="btn${cls}" data-act="plan-open" data-reason="Studyboard AI Pro: AI on any device, with nothing to set up">Get Studyboard AI Pro</button>`;
  const ways = [];
  if (webFree) ways.push({id: "free", t: "Free AI on This Computer", s: `It runs right here, so it's private: nothing you give it leaves this computer. A one-time download of about ${D.web ? D.web.gb : 3} GB (Wi-Fi is best), then it works offline too.`,
    b: c => `<button type="button" class="btn${c}" data-act="web-ai-get">Download Free AI</button><span class="mini" id="webAiMsg" aria-live="polite"></span>`});
  if (apple && typeof devAppleWhy === "function" && devAppleWhy()) ways.push({id: "free", t: "Free AI on This Phone", s: devAppleWhy(), b: () => ""});
  if (plan && !pending) ways.push({id: "pro", t: "Studyboard AI Pro, Any Device", s: "Comes with Pro. It works on phones, tablets and laptops with nothing to set up or download, and it's stronger with long files, photos and PDFs.", b: proBtn});
  if (!signedIn || aiAdult()) ways.push({id: "key", t: signedIn ? "Your Own Free Key from Google" : "Sign In for a Free Key",
    s: signedIn ? "Paste a free Gemini key from Google AI Studio. It's for students 18 and older, and what you send goes to Google." : "Free keys are for students 18 and older, and your free Studyboard account is how Studyboard checks.",
    b: c => signedIn ? `<button type="button" class="btn${c}" data-ai-adv="1">Add a Key</button>` : `<button type="button" class="btn${c}" data-act="${SB_HOSTED ? "sb-signin" : "sb-connect"}">${SB_HOSTED ? "Sign In" : "Set Up Sync"}</button>`});
  // why the free AI isn't the first choice here, said plainly
  const none = webFree || apple ? "" : phoneWeb ? "Free AI isn't available in a phone's browser. It runs on a computer, in Chrome, Edge or Safari, and on iPhone in the Studyboard app."
    : typeof devNoneShow === "function" && devNoneShow() ? String(devNoneText()).replace(/\s*(A free key below works(?: instead| everywhere)?|Or add a free key below)\./g, "") : "";
  const rec = ways[0], others = ways.slice(1);
  const alt = opts.alt ? `<p class="ai-alt mini" style="margin:0;display:flex;gap:8px;align-items:center;flex-wrap:wrap"><span style="flex:1;min-width:12rem"><b>Without AI:</b> ${esc(opts.alt.text)}</span><button type="button" class="btn small" data-act="${esc(opts.alt.act)}"${opts.alt.id ? ` data-id="${esc(opts.alt.id)}"` : ""}>${esc(opts.alt.label)}</button></p>` : "";
  openSheet(`<div class="sheet ai-on-sheet">${head(opts.feature ? "Turn On AI to Use " + opts.feature : "Turn On AI")}
    <div class="sheet-body">
      ${none ? `<p class="mini ai-on-none" style="margin:0">${esc(none)}</p>` : ""}
      ${pending ? `<p class="mini ai-upai" style="margin:0"><b>Studyboard AI Pro starts ${esc(new Date(pending).toLocaleDateString(undefined, {month: "short", day: "numeric"}))}</b>, with your first payment.</p>` : ""}
      ${rec ? `<div class="ai-on-rec" data-way="${rec.id}"><span class="ai-on-eyebrow">Recommended</span><b class="ai-on-t">${esc(rec.t)}</b><p class="ai-on-s">${esc(rec.s)}</p><div class="ai-on-act">${rec.b(" primary")}</div></div>` : `<p style="margin:0">Open Advanced for every way to add AI here.</p>`}
      ${others.length ? `<p class="ai-on-or">Other ways</p><ul class="ai-on-list">${others.map(w => `<li data-way="${w.id}"><span class="ai-on-txt"><b>${esc(w.t)}</b><span class="mini">${esc(w.s)}</span></span>${w.b(" small")}</li>`).join("")}</ul>` : ""}
      ${alt}
    </div>
    <div class="sheet-foot"><button type="button" class="btn" data-ai-adv="1" title="AI Settings: keys, models, Automatic AI, a backup key and reporting a response">Advanced</button><span class="spacer"></span><button type="button" class="btn" data-act="close">Not Now</button></div>
  </div>`);
  let toAdv = false;
  $$("[data-ai-adv]", dlg).forEach(b => b.addEventListener("click", () => { toAdv = true; aiSetupSheet(fromFeature, Object.assign({}, opts, {advanced: true})); }));
  if (typeof opts.back === "function") { const back = opts.back; dlg.addEventListener("close", () => { if (!toAdv) setTimeout(() => { if (!dlg.open) { try { back(); } catch (e) { console.warn("ai turn on back", e); } } }, 0); }, {once: true}); }
}
function aiSetupSheet(fromFeature, opts){
  opts = opts || {};
  // the first time, the check of which free AI this computer can run may still be going: wait for it (at most about a second) so
  // the sheet opens once, final, rather than redrawing its list of AIs a moment after it opens
  if (typeof DEVAI !== "undefined" && DEVAI.settled && !DEVAI.settledAt && !opts._waited) {
    let go = false; const open = () => { if (go) return; go = true; aiSetupSheet(fromFeature, Object.assign({}, opts, {_waited: true})); };
    DEVAI.settled.then(open, open); setTimeout(open, 1000); return;
  }
  // the free AI is on its way (downloading in the background): no setup to ask for, just where it's at
  if (fromFeature && typeof DEVAI !== "undefined" && (DEVAI.e4b === "downloading" || DEVAI.warm) && !aiCfg().key && !aiProAvail()) {
    const pct = Math.round(((DEVAI.e4b === "downloading" ? DEVAI.e4bPct : DEVAI.progress) || 0) * 100);
    toast(`Your free AI is still getting ready${pct ? ` (${pct}%)` : ""}. It switches on by itself when it's done, so try again in a little while.`); return;
  }
  // no AI on yet: the Turn On AI sheet, with AI Settings behind its Advanced (a code from another device goes straight to AI Settings)
  if (!opts.advanced && !opts.code && !aiReady() && !aiProAvail() && !aiProStarter() && !inPreview()) { aiTurnOnSheet(fromFeature, opts); return; }
  const c = aiCfg(), held = aiHeldKeys(), hasKey = !!(held.gemini || held.anthropic || held.openai), pro = aiProAvail();
  // Claude and ChatGPT keys of their own only for allowed accounts (supabase-own-keys.sql); everyone else: a free Gemini key, or Pro
  // a Gemini key: adults only (aiAdult); a key someone already saved stays visible so it can be removed
  const gemOk = aiAdult() || !!(c.keys && c.keys.gemini);
  // without a key box on this sheet, the lines about this device's free AI don't point at "a free key below"
  const keyTxt = s => gemOk ? s : String(s || "").replace(/\s*(You can still use AI with a free key|A free key below works(?: instead| everywhere)?|Or add a free key below)\./g, "");
  // no key of any kind can be added here (not an adult, no Claude or OpenAI): nothing about choosing models or keys is shown
  const noKeys = !gemOk && !aiOwnPaidOk() && !aiProAvail() && !(c.keys && (c.keys.anthropic || c.keys.openai));
  // (the age is checked in the background the first time: an adult's option appears once it's known)
  if (!gemOk && typeof sbUser !== "undefined" && sbUser) aiAgeCheck().then(ch => { if (ch && aiAdult() && dlg.open && dlg.querySelector(".ai-steps") == null && dlg.querySelector("#aiDefault")) { try { dlg.close(); } catch (e) {} aiSetupSheet(fromFeature, opts); } });
  const paidOk = aiOwnPaidOk(), kindOk = p => !!p && !AI_NEVER_OWN.includes(p) && (p === "gemini" ? gemOk : paidOk), kindsSaid = paidOk ? "a Gemini or Claude key" : "a Gemini key";
  // Pro: one box for a backup key from any company, saved into the same per-company keys the separate boxes use
  const backupHint = () => (aiProDeclined() ? "Used while Studyboard AI Pro is off. " : "Used if your Studyboard AI Pro runs out. ") + (paidOk ? "Paste your own AI API key." : "Paste a free Gemini API key.");
  const backupRow = () => { const b = aiProBackup(c.keys); return `<div class="ai-key" id="aiBackup">
      <label class="f"><span class="lh">Backup API Key <span class="hint" id="aiBackupHint">${esc(backupHint())}</span></span><span class="key-row"><input type="${KEY_MASK ? "text" : "password"}" class="${KEY_MASK ? "key-mask" : ""}" name="sb-ai-key-backup" id="aiBackupKey" value="${esc(b ? c.keys[b] : "")}" placeholder="Paste your key" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" data-1p-ignore data-lpignore="true" data-bwignore data-form-type="other" data-noenter><button type="button" class="btn small" id="aiBackupShow">Show</button><button type="button" class="btn small" id="aiBackupTest">Test</button></span></label>
      <p class="mini" id="aiBackupKind" aria-live="polite" style="margin:0"></p>
      <p class="mini ai-test-msg" id="aiBackupMsg" aria-live="polite" style="margin:0"></p>
      ${Object.keys(AI_PROVIDERS).map(p => `<input type="hidden" data-key="${p}" value="${esc(c.keys[p])}">`).join("")}</div>`; };
  const keyRow = (p) => { const P = AI_PROVIDERS[p]; return `<div class="ai-key" data-p="${p}">
      <label class="f"><span class="lh">${esc(P.keyLabel)}${p === "gemini" ? ` ${REQ}` : ""} <span class="hint">${esc(P.keyHint)}</span></span><span class="key-row"><input type="${KEY_MASK ? "text" : "password"}" class="${KEY_MASK ? "key-mask" : ""}" name="sb-ai-key-${p}" data-key="${p}" value="${esc(c.keys[p])}" placeholder="Paste your key" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" data-1p-ignore data-lpignore="true" data-bwignore data-form-type="other" data-noenter><button type="button" class="btn small" data-show="${p}">Show</button><button type="button" class="btn small" data-test="${p}">Test</button></span></label>
      <p class="mini ai-test-msg" data-msg="${p}" aria-live="polite" style="margin:0"></p></div>`; };
  const modelOpts = live => { const keys = live ? {} : Object.assign({}, c.keys); if (live) $$("[data-key]", dlg).forEach(i => { keys[i.dataset.key] = i.value.trim(); });
    return aiModelOpts(keys, `${c.provider}|${c.model}`) || `<option value="">Add a key first</option>`; };
  // opened from a feature that needs AI (opts.feature, e.g. "Photo to Note"), the title says what it's for
  // and opts.alt ({text, label, act, id}) is the way to do it without AI, so the sheet isn't a dead end
  const alt = opts.alt && !aiReady() ? `<p class="ai-alt mini" style="margin:0;display:flex;gap:8px;align-items:center;flex-wrap:wrap"><span style="flex:1;min-width:12rem"><b>Without AI:</b> ${esc(opts.alt.text)}</span><button type="button" class="btn small" data-act="${esc(opts.alt.act)}"${opts.alt.id ? ` data-id="${esc(opts.alt.id)}"` : ""}>${esc(opts.alt.label)}</button></p>` : "";
  // opened from a feature by a free student with no AI ready here: the no-setup way comes first (Studyboard AI Pro runs it on any
  // device), then the free ways to set it up. This is the moment they want the feature, so it's where Pro is worth saying.
  const proFirst = opts.feature && !pro && !aiReady() && !inPreview() && typeof PLAN !== "undefined" && PLAN && PLAN.paywall && PLAN.paywall() && !(PLAN.isPro && PLAN.isPro())
    ? `<div class="ai-disclaimer ai-pro-first" style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><p style="margin:0;flex:1;min-width:12rem"><b>Use ${esc(opts.feature)} now, no setup.</b> Studyboard AI Pro runs it on any device, along with every other AI feature.</p><button type="button" class="btn small primary" data-act="plan-open" data-reason="${esc(opts.feature + " with no setup: Studyboard AI Pro runs every AI feature on any device.")}">See Pro</button></div><p class="mini" style="margin:0">Or set up free AI below.</p>` : "";
  openSheet(`<form class="sheet ai-set-sheet">${head(opts.feature ? "AI Settings for " + opts.feature : "AI Settings")}
    <div class="sheet-body">${alt}${proFirst}
      ${aiStarterCard()}
      ${aiProAvail() ? `<div class="ai-disclaimer" style="display:grid;gap:10px">${aiUseCard()}<p style="margin:0"><b>Studyboard AI Pro is included with your Pro plan.</b> Nothing to set up: it works in every AI feature${c.provider === "studyboard" ? "" : " when it's on"}.</p>
        <p class="mini" style="margin:0">Studyboard AI Pro runs on Anthropic's Claude, through Studyboard's server on Cloudflare. Recordings are transcribed on Cloudflare.</p>
        <label class="anim-tog" style="justify-self:start"><input type="checkbox" id="aiUsePro" ${aiProDeclined() ? "" : "checked"}> Use Studyboard AI Pro</label>
        <p class="mini" style="margin:0">Turn it off to use your backup key below instead. ${aiProUsedUp() ? "It's used up for now, so your backup key is used until it resets." : "If Studyboard AI Pro runs out, your backup key takes over until it resets."}</p></div>` : ""}
      ${!pro && typeof PLAN !== "undefined" && PLAN && PLAN.aiPending && PLAN.aiPending() ? `<p class="mini ai-upai" style="margin:0"><b>Studyboard AI Pro starts ${esc(new Date(PLAN.aiPending()).toLocaleDateString(undefined, {month: "short", day: "numeric"}))}</b>, with your first payment.</p>` : ""}
      ${!pro && typeof PLAN !== "undefined" && PLAN && PLAN.paywall() && PLAN.isPro() && PLAN.aiIncluded && !PLAN.aiIncluded() && !(PLAN.aiPending && PLAN.aiPending()) ? `<div class="ai-upai" style="display:flex;align-items:center;gap:10px;flex-wrap:wrap"><p class="mini" style="margin:0;flex:1;min-width:12rem"><b>Studyboard AI Pro comes with paid Pro.</b> Your Pro doesn't include it. Subscribe to add it, no key needed.</p><button type="button" class="btn small primary" data-act="plan-open" data-reason="Subscribe to Pro to get Studyboard AI Pro">Get Studyboard AI Pro</button></div>` : ""}
      ${!pro && c.provider === "device" ? `<div class="ai-disclaimer ai-device" style="display:grid;gap:6px"><p style="margin:0"><b>AI is ready on this ${DEVAI.kind === "apple" ? "device" : "computer"}, no setup needed.</b> <span id="aiDevName">${aiDevName()}</span> runs right here: it's private, and nothing you give it leaves this ${DEVAI.kind === "apple" ? "device" : "computer"}.${DEVAI.status === "available" ? "" : DEVAI.kind === "webllm" ? ` The first time you use it, Studyboard asks before downloading it once (about ${DEVAI.web ? DEVAI.web.gb : 3} GB).` : ` The first time you use it, ${devBrowser()} downloads it once.`}</p>
        <label class="mi-check" style="margin:0"><input type="checkbox" id="aiWebLookup" ${(() => { try { return localStorage.getItem("studyboard:webLookupOff") === "1" ? "" : "checked"; } catch (e) { return "checked"; } })()}><span>Look Things Up on the Web<span class="sub">For general questions, and features that need the web: Wikipedia, Wiktionary and research papers (OpenAlex). Only the search words leave this device.</span></span></label>
        <p class="mini" style="margin:0">A key below is optional: it's stronger with long files and photos, and can search the whole web.</p></div>` : ""}
      ${!pro && typeof e4bRow === "function" ? e4bRow() : ""}
      ${inPreview() ? "" : aiTiersCard()}
      ${!pro && DEVAI.kind === "webllm" && DEVAI.status === "declined" ? `<div class="ai-disclaimer ai-device" style="display:grid;gap:8px"><p style="margin:0"><b>Free AI on this computer.</b> Studyboard can download Google's free ${esc(DEVAI.web ? DEVAI.web.name : "Gemma")} AI to run right here: private, with nothing to set up. It's a one-time download of about ${DEVAI.web ? DEVAI.web.gb : 3} GB (Wi-Fi recommended).</p>
        <div class="row" style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><button type="button" class="btn small primary" data-act="web-ai-get">Download Free AI</button><span class="mini" id="webAiMsg" aria-live="polite"></span></div></div>` : ""}
      ${!pro && DEVAI.kind === "chrome" && DEVAI.why && !devNoneShow() ? `<p class="mini ai-device-why" style="margin:0">${esc(keyTxt(devWhyText()))}</p>` : ""}
      ${!pro && c.provider !== "device" && !c.key && devNoneShow() ? `<p class="mini ai-device-why" style="margin:0">${esc(keyTxt(devNoneText()))}</p>` : ""}
      ${!pro && c.provider !== "device" && DEVAI.kind === "apple" && devAppleWhy() ? `<p class="mini ai-device-off" style="margin:0"><b>Free AI with no setup:</b> ${esc(devAppleWhy())}</p>` : ""}
      ${!pro && !gemOk && c.provider !== "device" && !(DEVAI.e4b && DEVAI.e4b !== "") && !aiOnPhone() ? `<p class="mini" style="margin:0">Studyboard's free AI runs on your own computer where it can (Chrome's built-in AI or Google's Gemma). Studyboard AI Pro comes with Pro and works everywhere.</p>` : ""}
      ${!pro && !gemOk && !inPreview() && !(typeof sbUser !== "undefined" && sbUser) ? `<div class="ai-disclaimer ai-signin" style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><p class="mini" style="margin:0;flex:1;min-width:12rem"><b>Want AI with a free key?</b> Sign in to your free Studyboard account first. Free keys are for students 18 and older, and your account is how Studyboard checks.</p><button type="button" class="btn small primary" data-act="${SB_HOSTED ? "sb-signin" : "sb-connect"}">${SB_HOSTED ? "Sign In" : "Set Up Sync"}</button></div>` : ""}
      ${pro || !gemOk ? "" : `<details class="ai-gem-adv" ${c.keys.gemini || c.provider !== "device" ? "open" : ""}><summary>Use Your Own Gemini API Key (Advanced)</summary><div class="ai-paid-body">
      <p class="mini ai-disclaimer ai-gem-18" style="margin:0"><b>You must be 18 or older to use a Gemini API key.</b> It's your own agreement with Google, under the <a href="${GEMINI_TERMS}" target="_blank" rel="noopener noreferrer">Gemini API Terms of Service</a>, and what you send goes to Google.</p>
      <ol class="ai-steps">
        <li>Open <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener noreferrer">Google AI Studio</a></li>
        <li>Click <b>Create API Key</b> (keep billing off)</li>
        <li>Copy the key and paste below</li>
      </ol>`}
      ${opts.code && KEY_RELAY ? `<div class="ai-disclaimer" id="aiHoAsk" style="display:grid;gap:8px"><p style="margin:0"><b>Add AI from your other device?</b> This adds the AI keys you set up there to this device, using code <b>${esc(opts.code)}</b>.</p><div class="row" style="display:flex;gap:8px"><button type="button" class="btn primary small" id="aiHoYes">Add Keys</button><button type="button" class="btn small" id="aiHoNo">Not Now</button></div></div>` : ""}
      <p class="mini" id="aiPasteMsg" aria-live="polite" style="margin:0" hidden></p>
      ${pro ? (gemOk || paidOk ? backupRow() : "") : gemOk ? keyRow("gemini") + "</div></details>" : `<input type="hidden" data-key="gemini" value=""><p data-msg="gemini" hidden></p>`}
      ${aiOwnGoneLine()}
      ${KEY_RELAY && !noKeys ? `<details class="ai-paid" id="aiHoIn" ${opts.code ? "open" : ""}><summary>Already Set Up on Another Device?</summary>
        <div class="ai-handoff-in"><p class="mini" style="margin:0">On that device, open <b>Settings</b>, <b>AI Features</b> and tap <b>Add AI to Another Device</b>. Scan the code it shows with this device's camera, or type the code here.</p>
          <span class="key-row"><input type="text" class="ai-code-in" id="aiHoCode" value="${esc(opts.code || "")}" placeholder="XXXX-XXXX-XXXX" maxlength="16" autocomplete="off" autocapitalize="characters" spellcheck="false" aria-label="Code from your other device" data-noenter><button type="button" class="btn small" id="aiHoGet">Add Keys</button></span>
          <p class="mini" id="aiHoMsg" aria-live="polite" style="margin:0"></p></div></details>` : ""}
      ${pro || !paidOk ? "" : `<details class="ai-paid" ${c.keys.anthropic || c.keys.openai ? "open" : ""}><summary>Use a Paid Model Instead (Optional)</summary>
        <div class="ai-paid-body">
          <p class="mini ai-disclaimer" style="margin:0"><b>These cost money.</b> You can use a paid Gemini model by turning on billing for your key in Google AI Studio, or use Claude with an API key from <a href="https://console.anthropic.com/settings/keys" target="_blank" rel="noopener noreferrer">Anthropic</a>. These usually do not use what you send to train their models.</p>
          ${keyRow("anthropic")}
        </div></details>`}
      <label class="f"${noKeys ? " hidden" : ""}><span class="lh">Default Model <span class="hint">you can also switch in any AI window</span></span><select id="aiDefault">${modelOpts()}</select></label>
      <fieldset class="ai-auto"${aiReady() || pro ? "" : " hidden"}><legend>Automatic AI</legend>
        <label class="mi-check"><input type="checkbox" id="aiAuto" ${(ai => ai.auto !== undefined ? ai.auto : isAutoFree(c.provider, c.model))((state.settings && state.settings.ai) || {}) ? "checked" : ""}> Improve Today's Plan and study sessions automatically</label>
        <p class="mini" style="margin:0">AI helps in the background, like tuning study sessions and flagging important announcements, and picks <b>Do This Next</b> when you tap Ask AI. It never changes anything without a tap. Choose the parts in <button type="button" class="link-btn" data-act="auto-panel">What Each Part Does</button>.</p>
        <label class="f"${noKeys ? " hidden" : ""}><span class="lh">Model for Automatic AI</span><select id="aiAutoModel"><option value="free" ${((state.settings.ai || {}).autoModel || "free") === "free" ? "selected" : ""}>Free Gemini (no cost)</option><option value="default" ${(state.settings.ai || {}).autoModel === "default" ? "selected" : ""}>My default model</option></select></label>
        <p class="ai-disclaimer mini" id="aiAutoWarn" hidden style="margin:0"></p>
        <button type="button" class="btn small" data-act="auto-panel">What Automatic AI Is Doing</button>
      </fieldset>
      ${KEY_RELAY && hasKey ? `<div class="ai-paste"><button type="button" class="btn" id="aiHoSend">Add AI to Another Device</button><p class="mini">Shows a code to scan on your phone or other computer, so you don't have to paste the key there.</p></div>` : ""}
      <p class="mini" style="margin:0"${noKeys ? " hidden" : ""}>Your keys stay on this device${DESK ? " (in your system keychain)" : ""}, never in your account or backups. AI requests go to the company you chose. Google's free tier may use them to improve its products, so avoid private info.</p>
      <div class="ai-paste"><button type="button" class="btn" data-ai-report="settings" data-ai-text="">Report an AI Response</button><p class="mini">AI can be wrong. Tell us if a response was wrong or harmful.</p></div>
    </div>
    <div class="sheet-foot">${hasKey ? `<button type="button" class="btn danger" id="aiRemove">Turn Off</button>` : ""}<span class="spacer"></span><button type="button" class="btn" data-act="close">Cancel</button><button type="button" class="btn primary" id="aiSave">Save</button></div>
  </form>`);
  // opened from a feature (Teach It Back, Concept Map, Rubric Check): Save or Cancel goes back to it
  if (typeof opts.back === "function") { const back = opts.back; dlg.addEventListener("close", () => { if (dlg.querySelector("#aiSave")) setTimeout(() => { if (!dlg.open) { try { back(); } catch (e) { console.warn("ai setup back", e); } } }, 0); }, {once: true}); }
  const keysNow = () => { const k = {}; $$("[data-key]", dlg).forEach(i => { k[i.dataset.key] = i.value.trim(); }); return k; };
  const autoEngine = () => { const k = keysNow(), [p, m] = ($("#aiDefault").value || "gemini|auto").split("|"); return $("#aiAutoModel").value === "free" && k.gemini ? {provider: "gemini", model: "auto"} : {provider: k[p] ? p : "gemini", model: k[p] ? m : "auto"}; };
  // Without a Gemini key there's no free model for Automatic AI: the choice says so, and the paid one is named below
  const autoFreeLabel = () => { const o = $("#aiAutoModel") && $("#aiAutoModel").querySelector('option[value="free"]'); if (o) o.textContent = keysNow().gemini || pro ? "Free Gemini (no cost)" : "Free Gemini (needs a Gemini key)"; };
  const autoWarn = () => { if (!$("#aiAutoWarn") || !$("#aiDefault")) return; autoFreeLabel(); const w = $("#aiAutoWarn"), e = autoEngine(), paid = !isAutoFree(e.provider, e.model); w.hidden = !($("#aiAuto").checked && paid);
    w.innerHTML = `<b>This would use a paid model (${esc(aiModelName(e.provider, e.model))}) in the background and may cost money.</b> You'll be asked to confirm before it's turned on.${keysNow().gemini || pro ? "" : " Add a free Gemini key to run it at no cost."}`; };
  let autoTouched = ((state.settings && state.settings.ai) || {}).auto !== undefined;
  $("#aiAuto").addEventListener("change", () => { autoTouched = true; });
  const autoDefault = () => { if (autoTouched || !$("#aiDefault") || !$("#aiAuto")) return; const [p, m] = ($("#aiDefault").value || "gemini|auto").split("|"); $("#aiAuto").checked = !!keysNow()[p] && isAutoFree(p, m); };
  $("#aiDefault").addEventListener("change", autoDefault); $$("[data-key]", dlg).forEach(i => i.addEventListener("change", () => setTimeout(() => { autoDefault(); autoWarn(); }, 0)));
  ["#aiAuto", "#aiAutoModel", "#aiDefault"].forEach(id => $(id).addEventListener("change", autoWarn));
  $$("[data-key]", dlg).forEach(i => i.addEventListener("change", autoWarn));
  autoWarn();
  // A Claude key added here becomes the default (it would otherwise sit unused behind Gemini); the student can switch back
  const hadClaude = !!c.keys.anthropic;
  const refreshModels = () => { const sel = $("#aiDefault"), v = sel.value; sel.innerHTML = modelOpts(true); if ([...sel.options].some(o => o.value === v)) sel.value = v;
    if (!hadClaude && keysNow().anthropic && /^gemini\|/.test(v) && [...sel.options].some(o => o.value === "anthropic|studyboard")) { sel.value = "anthropic|studyboard"; try { sel.dispatchEvent(new Event("change")); } catch(e) {} } };
  $$("[data-key]", dlg).forEach(i => i.addEventListener("change", refreshModels));
  $$("[data-show]", dlg).forEach(b => b.addEventListener("click", () => { const i = dlg.querySelector(`[data-key="${b.dataset.show}"]`), hid = KEY_MASK ? i.classList.toggle("key-mask") : (i.type = i.type === "password" ? "text" : "password") === "password"; b.textContent = hid ? "Show" : "Hide"; }));
  const testKey = async (p, key) => {
    const sel = $("#aiDefault").value.split("|");
    const model = sel[0] === p ? sel[1] : (p === "gemini" ? "auto" : AI_PROVIDERS[p].models[0][0]);
    const prev = state.settings.ai, prevKeys = aiLocalKeys;
    aiLocalKeys = Object.assign({}, aiCfg().keys, {[p]: key});
    state.settings = Object.assign({}, state.settings, {ai: {provider: p, model, keys: {}, ownKey: true}}); // ownKey: test the key itself, not Studyboard AI Pro
    let out;
    try { const r = await aiCall({task: "ping", fast: true, maxTokens: 400, temperature: 0, parts: [{text: "Reply with {\"ok\": true}"}], system: "Reply with JSON only.", schema: {type: "OBJECT", properties: {ok: {type: "BOOLEAN"}}, required: ["ok"]}}); out = {ok: true, model: r.model}; }
    catch(e) { out = {ok: false, err: e.message}; }
    aiLocalKeys = prevKeys; state.settings = Object.assign({}, state.settings, {ai: prev});
    return out;
  };
  $$("[data-test]", dlg).forEach(b => b.addEventListener("click", async () => {
    const p = b.dataset.test, key = keysNow()[p], msg = dlg.querySelector(`[data-msg="${p}"]`);
    if (!key) { msg.textContent = "Paste the key first."; return; }
    // the same format check Save makes, before anything is sent (or consent asked): a key in the wrong box can move to the right one
    const kind = aiKeyKind(key), into = kind && kind !== p ? dlg.querySelector(`[data-key="${kind}"]`) : null, nm = x => x === "anthropic" ? "Claude" : x === "openai" ? "OpenAI" : "Gemini";
    const bad = kind && kind !== p ? `That's ${kind === "openai" ? "an" : "a"} ${nm(kind)} key, not ${p === "openai" ? "an" : "a"} ${nm(p)} key.`
      : p === "gemini" ? (!/^[\w.-]{30,}$/.test(key) || /^(sk-|sb_)/.test(key) ? "That doesn't look like a Gemini key. Gemini keys come from Google AI Studio." : "")
      : p === "anthropic" ? (/^sk-ant-/.test(key) ? "" : "Claude API keys start with sk-ant-.") : (/^sk-/.test(key) ? "" : "OpenAI keys start with sk-.");
    if (bad) {
      msg.textContent = bad + (into ? " " : "");
      if (into) { const mv = document.createElement("button"); mv.type = "button"; mv.className = "link-btn"; mv.textContent = `Move It to the ${nm(kind)} Box`; msg.appendChild(mv);
        mv.addEventListener("click", () => { const from = dlg.querySelector(`[data-key="${p}"]`), det = into.closest("details"); if (det) det.open = true; into.value = key; from.value = ""; [into, from].forEach(i => i.dispatchEvent(new Event("change")));
          msg.textContent = ""; const m2 = dlg.querySelector(`[data-msg="${kind}"]`); if (m2) m2.textContent = `Moved here. Press Test to check it.`; into.focus(); }); }
      return;
    }
    msg.textContent = "Testing…"; b.disabled = true;
    const r = await testKey(p, key);
    msg.textContent = r.ok ? `It works. Connected to ${r.model}.` : r.err; b.disabled = false;
  }));
  // Pro's one backup box: the key's format says which company it's from; it replaces any saved keys, and an empty box removes them
  const bx = $("#aiBackupKey"), bxKind = $("#aiBackupKind"), bxMsg = $("#aiBackupMsg");
  const bxSay = () => { if (!bx) return; const v = bx.value.trim(), p = aiKeyKind(v), k = keysNow(), saved = aiProBackup(c.keys), others = Object.keys(AI_PROVIDERS).filter(x => x !== p && k[x]);
    bxKind.textContent = !v ? "No backup key." : !kindOk(p) ? `That doesn't look like ${kindsSaid}.` : `${v === c.keys[p] && p === saved ? "Saved" : "New"}: ${AI_PROVIDERS[p].label} key${others.length ? ` (also ${others.map(x => AI_PROVIDERS[x].short).join(" and ")})` : ""}.`; };
  const bxSet = () => { const v = bx.value.trim(), p = kindOk(aiKeyKind(v)) ? aiKeyKind(v) : "", hid = dlg.querySelector('[data-key="gemini"]');
    $$("[data-key]", dlg).forEach(i => { i.value = p === i.dataset.key ? v : ""; });
    bxMsg.textContent = ""; bxSay(); hid.dispatchEvent(new Event("change")); };
  if (bx) {
    bxSay();
    bx.addEventListener("input", bxSet);
    bx.addEventListener("paste", e => { const t = e.clipboardData ? e.clipboardData.getData("text") : "", code = KEY_RELAY && !aiKeyKind(t.trim()) ? KEYHO.codeIn(t) : ""; if (code) { e.preventDefault(); getKeys(code); } });
    $("#aiBackupShow").addEventListener("click", e => { const hid = KEY_MASK ? bx.classList.toggle("key-mask") : (bx.type = bx.type === "password" ? "text" : "password") === "password"; e.currentTarget.textContent = hid ? "Show" : "Hide"; });
    $("#aiBackupTest").addEventListener("click", async e => { const b = e.currentTarget, v = bx.value.trim(), p = aiKeyKind(v);
      if (!v) { bxMsg.textContent = "Paste the key first."; return; }
      if (!kindOk(p)) { bxMsg.textContent = `That doesn't look like ${kindsSaid}.`; return; }
      bxMsg.textContent = "Testing…"; b.disabled = true;
      const r = await testKey(p, v);
      bxMsg.textContent = r.ok ? `It works. Connected to ${r.model}.` : r.err; b.disabled = false; });
  }
  const save = okMsg => {
    const k = keysNow(), bx = $("#aiBackupKey");
    if (bx) { const v = bx.value.trim(); if (v && !kindOk(aiKeyKind(v))) { $("#aiBackupMsg").textContent = `That doesn't look like ${kindsSaid}.`; bx.focus(); return; } }
    // no key at all (the free on-device AI, or Studyboard AI Pro): the rest of the settings are saved, the AI in use stays, and any key
    // whose box was emptied is deleted from this device (keys from another device with no box here, and blocked paid keys, stay)
    if (!bx && !k.gemini && !k.anthropic && !k.openai) {
      aiKeysSetLocal(Object.assign({}, k, recv, aiBlockedKeys()));
      const prev0 = state.settings.ai || {}, au = $("#aiAuto"), am = $("#aiAutoModel");
      state.settings = Object.assign({}, state.settings, {ai: Object.assign({}, prev0, au ? {auto: au.checked} : {}, am ? {autoModel: am.value} : {})}); saveSettings(); autoSave();
      if (dlg.open) dlg.close(); toast(okMsg || "AI settings saved"); scheduleRender(); return;
    }
    if (k.gemini && /^(sk-|sb_)/.test(k.gemini)) { dlg.querySelector('[data-msg="gemini"]').textContent = "That doesn't look like a Gemini key. Gemini keys come from Google AI Studio."; return; }
    if (k.anthropic && !/^sk-ant-/.test(k.anthropic)) { dlg.querySelector('[data-msg="anthropic"]').textContent = "Claude API keys start with sk-ant-."; return; }
    const [p, m] = ($("#aiDefault").value || "gemini|auto").split("|");
    const prev = state.settings.ai || {};
    const next = {provider: k[p] ? p : "gemini", model: k[p] ? m : "auto", keys: {}, auto: $("#aiAuto").checked, autoModel: $("#aiAutoModel").value, autoPaidOk: prev.autoPaidOk || ""};
    if (prev.ownKey) next.ownKey = true;
    const e = autoEngine(), paid = !isAutoFree(e.provider, e.model), tag = `${e.provider}|${e.model}`;
    const keep = Object.assign({}, recv, aiBlockedKeys()); Object.keys(keep).forEach(p => { if (!k[p]) k[p] = keep[p]; });
    const finish = msg => { aiKeysSetLocal(k); state.settings = Object.assign({}, state.settings, {ai: next}); saveSettings(); AUTO.planAt = 0; autoErr = null; autoSave(); if (dlg.open) dlg.close(); toast(msg); scheduleRender();
      const pv = next.provider; if (k[pv] && !aiConsented(pv)) setTimeout(() => aiConsentAsk(pv), 300); };
    if (next.auto && paid && next.autoPaidOk !== tag) {
      autoPaidConfirmSheet(e, ok => { if (ok) { next.autoPaidOk = tag; finish("AI settings saved. Automatic AI will use your paid model."); } else { next.auto = false; finish("AI settings saved. Automatic AI is off."); } });
      return;
    }
    if (!next.auto) next.autoPaidOk = "";
    finish(okMsg || "AI settings saved");
  };
  $("#aiSave").addEventListener("click", () => save());
  // A Gemini key on the clipboard
  const pasteMsg = $("#aiPasteMsg"), gIn = dlg.querySelector('[data-key="gemini"]'), sheetEl = dlg.querySelector("form.sheet");
  const pasteSay = t => { if (pasteMsg) { pasteMsg.hidden = !t; pasteMsg.textContent = t; } };
  const live = () => dlg.open && sheetEl.isConnected;
  let lastTried = "", hoBusy = false;
  const recv = {}; // keys from another device that have no box on this sheet
  const useKey = async key => {
    if (!live() || key === lastTried) return;
    lastTried = key;
    gIn.value = key; gIn.dispatchEvent(new Event("change"));
    pasteSay("Found your key. Checking it…");
    const r = await testKey("gemini", key);
    if (!live()) return;
    if (r.ok) { pasteSay(`It works. Connected to ${r.model}.`); save(`AI is on. Connected to ${r.model}.`); }
    else pasteSay(`${r.err} Check that you copied the whole key, then paste it again.`);
  };
  const getKeys = async code => {
    if (hoBusy || !live()) return;
    hoBusy = true;
    const det = $("#aiHoIn"), ci = $("#aiHoCode"), m = $("#aiHoMsg") || pasteMsg;
    if (det) det.open = true;
    if (ci) ci.value = code;
    m.textContent = "Getting your keys from your other device…";
    let keys = null, err = "";
    try { keys = await keyHandoffFetch(code); } catch (e) { err = e.message; }
    hoBusy = false;
    if (!live()) return;
    if (!keys) { m.textContent = err; return; }
    lastTried = keys.gemini || "";
    Object.entries(keys).forEach(([p, k]) => { const i = dlg.querySelector(`[data-key="${p}"]`); if (i && kindOk(p)) { i.value = k; i.dispatchEvent(new Event("change")); } else recv[p] = k; });
    if (keys.anthropic || keys.openai) { const d = dlg.querySelector("details.ai-paid:not(#aiHoIn)"); if (d) d.open = true; }
    if (bx) { const p = aiProBackup(keysNow()); bx.value = p ? keysNow()[p] : ""; bxSay(); }
    const n = Object.keys(keys).length;
    m.textContent = n === 1 ? "Got your key." : `Got ${n} keys.`;
    setTimeout(() => { if (live()) save(`AI is on. ${n === 1 ? "Your key" : "Your keys"} came from your other device.`); }, 0);
  };
  const useText = text => {
    const k = KEYHO.geminiKeyIn(text); if (k) { useKey(k); return true; }
    const code = KEY_RELAY ? KEYHO.codeIn(text) : ""; if (code) { getKeys(code); return true; }
    return false;
  };
  const readClip = async () => DESK && DESK.aiClipboard ? String(await DESK.aiClipboard() || "") : navigator.clipboard && navigator.clipboard.readText ? await navigator.clipboard.readText() : null;
  const pasteBtn = $("#aiPaste"); if (pasteBtn) pasteBtn.addEventListener("click", async () => {
    let t = null;
    try { t = await readClip(); } catch (e) { t = null; }
    if (t === null) { pasteSay("Studyboard wasn't allowed to read the clipboard here. Paste the key into the box below instead."); gIn.focus(); return; }
    lastTried = "";
    if (!useText(t)) pasteSay("There's no Gemini key on the clipboard yet. In Google AI Studio, click Copy next to your key, then paste it again.");
  });
  if (gIn) gIn.addEventListener("paste", e => {
    const t = e.clipboardData ? e.clipboardData.getData("text") : "", k = KEYHO.geminiKeyIn(t), code = KEY_RELAY && !k ? KEYHO.codeIn(t) : "";
    if (k) setTimeout(() => { lastTried = ""; useKey(k); }, 0);
    else if (code) { e.preventDefault(); getKeys(code); }
  });
  // Watching the clipboard for a free Gemini key is for the Gemini set-up; Pro has the one backup box instead
  if (!pro && DESK && DESK.aiClipboard) {
    let timer = 0;
    const poll = async () => {
      if (!live()) { clearInterval(timer); window.removeEventListener("focus", poll); return; }
      if (!document.hasFocus() || gIn.value.trim()) return;
      try { const k = KEYHO.geminiKeyIn(String(await DESK.aiClipboard() || "")); if (k) useKey(k); } catch (e) {}
    };
    timer = setInterval(poll, 1500); window.addEventListener("focus", poll);
  } else if (!pro && navigator.permissions && navigator.clipboard && navigator.clipboard.readText) {
    const onFocus = async () => {
      if (!live()) { window.removeEventListener("focus", onFocus); return; }
      if (gIn.value.trim()) return;
      try { if ((await navigator.permissions.query({name: "clipboard-read"})).state !== "granted") return; const k = KEYHO.geminiKeyIn(await navigator.clipboard.readText()); if (k) useKey(k); } catch (e) {}
    };
    window.addEventListener("focus", onFocus);
  }
  // Keys from another device
  const yes = $("#aiHoYes");
  if (yes) { yes.addEventListener("click", () => { $("#aiHoAsk").remove(); getKeys(opts.code); }); $("#aiHoNo").addEventListener("click", () => $("#aiHoAsk").remove()); }
  const hoGet = $("#aiHoGet");
  if (hoGet) {
    hoGet.addEventListener("click", () => { const code = KEYHO.normCode($("#aiHoCode").value); if (!code) { $("#aiHoMsg").textContent = "Codes have 12 letters and numbers, like K7Q2-9XMD-4TRP."; return; } getKeys(code); });
    $("#aiHoCode").addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); hoGet.click(); } });
  }
  const hoSend = $("#aiHoSend"); if (hoSend) hoSend.addEventListener("click", () => keyHandoffSend(aiHeldKeys()));
  // the usage card shows what was last read; read it again now and redraw it in place
  if (aiProAvail() && AI_PRO && sbUser) aiProRefresh().then(j => { const el = j && dlg.open ? dlg.querySelector("#sbaiUse") : null; if (el) el.outerHTML = aiUseCard(); });
  else if (aiProStarter() && AI_PRO) aiProRefresh().then(j => { const el = j && dlg.open ? dlg.querySelector("#stCard") : null; if (el) el.outerHTML = aiStarterCard(); });
  const usePro = $("#aiUsePro");
  if (usePro) usePro.addEventListener("change", () => {
    const raw = Object.assign({}, (state.settings && state.settings.ai) || {});
    if (usePro.checked) delete raw.ownKey; else raw.ownKey = true;
    state.settings = Object.assign({}, state.settings, {ai: raw}); saveSettings();
    const bh = $("#aiBackupHint"); if (bh) bh.textContent = backupHint();
    toast(usePro.checked ? "Studyboard AI Pro is on." : "Using your own key. Turn Studyboard AI Pro back on here any time."); try { scheduleRender(); } catch(e) {}
  });
  if (AI_PRO && sbUser) aiProRefresh().then(j => { if (j) try { scheduleRender(); } catch(e) {} });
  const rm = $("#aiRemove"); if (rm) rm.addEventListener("click", () => { aiWipeLocal(); state.settings = Object.assign({}, state.settings, {ai: null}); saveSettings(); dlg.close(); toast("AI features turned off. Your keys were removed."); scheduleRender(); });
}
/* Add AI to Another Device This device locks its saved keys with a new code */
const khoUrl = (id, tail) => `${KEY_RELAY}/v1/h/${id}${tail || ""}`;
async function keyHandoffFetch(code){
  if (!window.crypto || !crypto.subtle) throw new Error("This browser can't unlock the keys here. Open Studyboard from its https address and try again.");
  const {id, key} = await KEYHO.derive(code, crypto.subtle);
  let res;
  try { res = await fetchT(khoUrl(id), {method: "GET", cache: "no-store"}, 15000); } catch (e) { throw new Error("Couldn't reach Studyboard. Check your internet connection and try again."); }
  if (res.status === 404) throw new Error("That code didn't work. It may have been used already or be more than 10 minutes old. Check it, or make a new one on your other device.");
  if (!res.ok) throw new Error("Studyboard couldn't get your keys just now. Try again in a minute.");
  let keys;
  try { const j = await res.json(); keys = KEYHO.cleanKeys((await KEYHO.open(key, j.box, crypto.subtle)).keys); }
  catch (e) { throw new Error("That code didn't unlock your keys. Make a new one on your other device and try again."); }
  if (!Object.keys(keys).length) throw new Error("No AI keys came with that code. Set up AI on your other device first.");
  return keys;
}
function keyHandoffSend(keys){
  keys = KEYHO.cleanKeys(keys);
  if (!KEY_RELAY || !Object.keys(keys).length) { toast("Set up AI on this device first."); return; }
  openSheet(`<div class="sheet">${head("Add AI to Another Device")}<div class="sheet-body"><div class="kho" id="kho"><p role="status" style="margin:0">Making a code…</p></div></div>
    <div class="sheet-foot"><span class="spacer"></span><button type="button" class="btn" data-act="close">Done</button></div></div>`);
  const box = $("#kho"), live = () => dlg.open && box.isConnected, rand = n => crypto.getRandomValues(new Uint8Array(n));
  let id = "", timer = 0;
  const stop = () => { clearInterval(timer); if (id) fetch(khoUrl(id), {method: "DELETE", keepalive: true}).catch(() => {}); id = ""; };
  dlg.addEventListener("close", stop, {once: true});
  const again = msg => { box.innerHTML = `<p role="status" style="margin:0">${msg}</p><button type="button" class="btn primary" id="khoAgain">Make a New Code</button>`; $("#khoAgain").addEventListener("click", () => keyHandoffSend(keys)); };
  (async () => {
    try {
      const code = KEYHO.newCode(rand), d = await KEYHO.derive(code, crypto.subtle);
      const sealed = await KEYHO.seal(d.key, {v: 1, keys}, crypto.subtle, rand);
      const res = await fetchT(khoUrl(d.id), {method: "POST", headers: {"Content-Type": "application/json"}, body: JSON.stringify({box: sealed})}, 15000);
      if (!res.ok) throw new Error("relay " + res.status);
      id = d.id;
      if (!live()) { stop(); return; }
      const names = Object.keys(keys).map(p => AI_PROVIDERS[p].short), until = Date.now() + KEYHO.TTL_MIN * 60000;
      box.innerHTML = `${QR.svg(`${KEY_RELAY}/k#${code}`, "QR code for adding AI to your other device")}
        <div class="kho-code" aria-label="Code: ${esc(code.replace(/-/g, "").split("").join(" "))}">${esc(code)}</div>
        <p style="margin:0">On your other device, scan this with the camera. Or open Studyboard there, go to <b>Settings</b>, <b>AI Features</b>, <b>Already Set Up on Another Device?</b> and type the code.</p>
        <p class="mini" style="margin:0">Sends your ${esc(names.join(" and "))} key${names.length === 1 ? "" : "s"}, locked with this code. It works once, for 10 minutes. Don't share it: whoever has it gets your key.</p>
        <p class="mini" id="khoState" role="status" style="margin:0">Waiting for your other device…</p>`;
      timer = setInterval(async () => {
        if (!live()) { stop(); return; }
        if (Date.now() > until) { stop(); again("This code has expired."); return; }
        try {
          const j = await (await fetchT(khoUrl(id, "/status"), {cache: "no-store"}, 10000)).json();
          if (j.state === "taken" && live()) { clearInterval(timer); id = ""; box.innerHTML = `<p role="status" style="margin:0"><b>Done.</b> Your other device has your AI keys now.</p>`; }
          else if (j.state === "none" && live()) { stop(); again("This code isn't working any more."); }
        } catch (e) {}
      }, 5000);
    } catch (e) { if (live()) again("Couldn't make a code just now. Check your internet connection and try again."); }
  })();
}
// A scanned code opened the app (KEYHO_LINK)
if (KEYHO_LINK && KEY_RELAY) {
  let tries = 0;
  const offer = () => { if (inPreview()) return; if (dlg.open && tries++ < 120) { setTimeout(offer, 1000); return; } aiSetupSheet(false, {code: KEYHO_LINK}); };
  setTimeout(offer, 1200);
}
// Exported backup files never include your AI keys
function exportArrays(){ const a = clone(toArrays()); if (a.settings && a.settings.ai) delete a.settings.ai; if (a.settings) dropFeeds(a.settings); return a; }

// The planner's own facts for AI answers: every mark, course standings and Today's Plan in the app's own order, so questions like
// "my best assignment mark" or "what's after today's plan" are lookups, not guesses
// Which parts of the planner a question needs, so only those are sent. prev is the question before it, so a follow-up
// ("and the lowest?") keeps its topic. Course names and codes count as asking about that course's work.
const AI_NEED_RX = {
  grades: /\b(grades?|marks?|marked|scores?|scored|gpa|percent(age)?|averages?|best|worst|highest|lowest|top|pass(ing|ed)?|fail(ing|ed)?|goals?|targets?|how am i doing|how i'm doing|standing|letter grade|results?|feedback|what (?:did|do) i (?:get|got|score)|what i got|how (?:did|do) i do|how did (?:it|that|i) go|did i (?:pass|do (?:ok|well|good|bad))|(?:need|have) to get|out of)\b|%|\b\d+\s*\/\s*\d+\b/i,
  plan: /\b(next|today|tonight|right now|plan|planned|should i|after (that|this|i finish|everything)|priorit(y|ies|i[sz]e)|first|focus|work on|start on|study time|free time|time left|how much time|busy|behind|catch up|rough week|crunch|on track|workload|my week|weekend|overwhelmed|stressed)\b/i,
  tasks: /\b(due|deadlines?|to-?dos?|homework|overdue|late|submit(ted)?|this week|next week|tomorrow|monday|tuesday|wednesday|thursday|friday|saturday|sunday|left|remaining|coming up|upcoming|finished|done|completed)\b/i,
  work: /\b(assignments?|tasks?|essays?|papers?|projects?|labs?|readings?|reflections?|portfolio|discussions?|posts?|exams?|quiz(zes)?|midterms?|finals?|tests?)\b/i,
  schedule: /\b(class(es)?|lectures?|seminars?|clinicals?|placements?|tutorials?|when is|where is|what times?|what days?|when (?:does|do) [^?]{0,40}\bmeet|meets?|meeting times?|class times?|timetable|rooms?|office hours|instructors?|professors?|profs?|teach(es|er)?|calendar|schedule|events?|study group|orientation|what do i have|what(?:'s| is) on|free|busy|my day|look like|tomorrow|tmrw|tonight|today|monday|tuesday|wednesday|thursday|friday|saturday|sunday|this week|next week|weekend)\b/i,
  cards: /\b(flash ?cards?|decks?|cards?|review|quiz me|memori[sz]e|spaced)\b/i,
  notes: /\b(notes?|wrote|jotted|sticky|boards?)\b/i,
  files: /\b(files?|pdfs?|slides?|syllabus|documents?|chapters?|uploads?)\b/i
};
const AI_SMALLTALK = /^\s*(hi|hey|hello|yo|sup|thanks|thank you|thx|ty|ok(ay)?|cool|nice|lol|haha|good (morning|afternoon|evening|night)|how are you|how's it going|what's up|bye|goodnight)\b[\s!.?]*$/i;
function aiNeeds(q, prev){
  const o = {grades: false, plan: false, tasks: false, work: false, schedule: false, cards: false, notes: false, files: false, course: [], small: false};
  q = String(q || ""); prev = String(prev || "");
  if (AI_SMALLTALK.test(q)) { o.small = true; return o; }
  // the question's own topics; a follow-up with none of its own ("and the lowest?") takes the previous question's
  const topics = t => Object.keys(AI_NEED_RX).filter(k => AI_NEED_RX[k].test(t));
  let own = topics(q);
  const follow = !!prev && !own.length && (/^\s*(and|also|what about|how about|which|why|so|ok|then|same)\b/i.test(q) || /\b(it|that|those|them|these|this one|that one)\b/i.test(q) || q.trim().split(/\s+/).length <= 2);
  const s = follow ? q + "\n" + prev : q;
  if (follow) own = topics(s);
  Object.keys(AI_NEED_RX).forEach(k => { o[k] = own.includes(k); });
  const low = s.toLowerCase();
  o.course = coursesArr().filter(c => [c.code, c.name].some(x => { x = String(x || "").toLowerCase().trim(); return x.length >= 3 && (low.includes(x) || low.replace(/\s+/g, "").includes(x.replace(/\s+/g, ""))); })).map(c => c.id);
  // a question about a course with nothing else named: its work and grades
  if (o.course.length && !Object.keys(AI_NEED_RX).some(k => o[k])) { o.tasks = true; o.grades = true; }
  // what to do next depends on what's due
  // naming a kind of work ("assignment", "exam") asks about tasks, unless it's a question about their marks
  if (o.work && !o.grades) o.tasks = true;
  if (o.plan) o.tasks = true;
  return o;
}
const aiNeedsAny = n => !!n && !n.small && (n.grades || n.plan || n.tasks || n.schedule || n.cards || n.notes || n.files || n.course.length > 0);
// Said with grades data that holds estimated weights, so advice built on one says it's an estimate
const EST_W_NOTE = "NOTE ON WEIGHTS: a weight marked as estimated from points (or a course graded by points) is a guess, not a weight from the school or syllabus. When advice depends on one, say it's an estimate and suggest checking the syllabus.";
function aiPlannerFacts(need){
  need = need || {grades: true, plan: true};
  const L = [];
  if (need.grades) try {
    const G = window.SBGRADES;
    const lines = G ? G.lines() : []; if (lines.length) L.push("COURSE GRADES:\n" + lines.map(x => "- " + x).join("\n"));
    const it = G && G.items ? G.items() : [];
    if (it.length) {
      const row = x => `- ${x.title} (${[x.course, x.type, x.weight != null ? (x.weightEst ? "worth about " + x.weight + "% of the course (estimated from points, not from the school)" : "worth " + x.weight + "% of the course") : "", x.due ? "due " + x.due : ""].filter(Boolean).join(", ")}): ${x.mark}${/%$/.test(x.mark) ? "" : " = " + x.pct + "%"}${x.letter ? " (" + x.letter + ")" : ""}`;
      L.push(`MARKED WORK (every item with a mark, ${it.length} in all, highest first):\n` + it.slice().sort((a, b) => b.pct - a.pct).slice(0, 80).map(row).join("\n"));
    } else if (lines.length) L.push("MARKED WORK: no marks have been entered for individual items yet.");
    if (it.some(x => x.weightEst) || lines.some(x => /ESTIMATES|estimates from points/.test(x))) L.push(EST_W_NOTE);
    const w = G && G.waiting ? G.waiting() : [];
    if (w.length) L.push("FINISHED, STILL WAITING FOR A MARK: " + w.slice(0, 20).map(x => `${x.title}${x.course || x.ago ? " (" + [x.course, x.ago].filter(Boolean).join(", ") + ")" : ""}`).join("; "));
  } catch (e) {}
  if (need.plan) try {
    // laid out exactly as Today's Plan shows it: Do This Next, the rest of today's planned work, then what comes after, in order
    const F = computeFocus(), cl = t => { const c = courseOf(t.courseId); return c ? courseLabel(c) : ""; };
    let n = null; try { n = dayIsOff(todayISO()) ? null : nextUp(F); } catch (e) { n = null; }
    const heroId = n ? n.x.t.id : "", work = F.ranked.filter(x => !x.fixed && !x.dead && x.t.status !== "done");
    const slot = x => { const sl = (F.slotsBy || {})[x.t.id]; try { return sl && sl.length ? availSlotText(sl) : ""; } catch (e) { return ""; } };
    const desc = x => `${x.t.title} (${[cl(x.t), x.t.type, x.t.due ? "due " + x.t.due + (x.t.time ? " " + x.t.time : "") : "", x.R > 0 ? "about " + fmtHM(x.R) + " of work left" : ""].filter(Boolean).join(", ")})`;
    const today = work.filter(x => x.alloc > 0 && x.t.id !== heroId), after = work.filter(x => !(x.alloc > 0) && x.t.id !== heroId);
    const P = ["TODAY'S PLAN (exactly what the student sees on Today's Plan, top to bottom):"];
    P.push(n ? `DO THIS NEXT (the task to work on right now): ${desc(n.x)}${slot(n.x) ? ", scheduled " + slot(n.x) : ""}${n.x.alloc > 0 ? ", " + fmtHM(n.x.alloc) + " planned today" : ""}` : "DO THIS NEXT: nothing right now.");
    P.push("ALSO PLANNED FOR TODAY: " + (today.length ? "\n" + today.map(x => `- ${desc(x)}: ${fmtHM(x.alloc)} today${slot(x) ? ", " + slot(x) : ""}`).join("\n") : "nothing else."));
    // the whole ranking after today, as Full Ranking shows it: open work in order, then work that starts later or waits on something
    // ("About 1h15 short of time before this is due" was read by the small on-device models as the task being "1 hour 15 minutes short
    // of the deadline", and repeated in unrelated replies: said plainly instead)
    const rest = after.map(x => ({x, note: x.reasons && x.reasons[0] ? String(x.reasons[0]).replace(/^About .+? short of time before this is due.*$/, "tight on time, start it soon") : ""}))
      .concat((F.later || []).filter(x => x.t.status !== "done").map(x => ({x, note: x.t.start ? "starts " + x.t.start : "starts later"})))
      .concat((F.blocked || []).filter(x => x.t.status !== "done").map(x => ({x, note: "waiting on " + (blockers(x.t) || []).map(y => y.title).join(", ")})));
    P.push(`THEN, AFTER TODAY'S PLAN IS DONE (the full ranking in this exact order: item 1 is what to do once everything above is finished, item 2 comes after item 1, and so on):${rest.length ? "\n" + rest.slice(0, 40).map((r, i) => `${i + 1}. ${desc(r.x)}${r.note ? ": " + r.note : ""}`).join("\n") : " nothing else is open."}`);
    P.push(`Study time: ${fmtHM(Math.max(0, F.doneToday || 0))} done today, ${fmtHM(Math.max(0, F.th))} left today.`);
    L.push(P.join("\n"));
  } catch (e) {}
  return L.join("\n\n");
}
// Tests and ml/ (the custom model's data generator and scorer) use the app's own quality checks, never a copy of them
if (window.__SB_TEST) window.__sbAIGates = {parse: aiParseJson, corpus: aiCorpus, copyIndex: aiCopyIndex, copied: aiCopied, basis: aiBasisOk, defers: aiDefers,
  cards: (list, o) => aiGateCards(list, o), questions: (list, o) => aiGateQuestions(aiCleanQuestions(list), o), cleanQuestions: aiCleanQuestions};

document.addEventListener("change", e => { if (e.target && e.target.id === "aiWebLookup") { try { localStorage.setItem("studyboard:webLookupOff", e.target.checked ? "" : "1"); } catch (x) {} } });
