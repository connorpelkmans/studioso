/* ===== module: 99-peer-review.js ===== */
/* Peer Review: send your own paper, slides or other files to friends; they mark them up (comments, highlights, pen, boxes, arrows,
   text, stamps) and send a review back with a word on each thing you asked about. See PEER-REVIEW-PLAN.md and supabase-peer-review.sql. */
var SBPEER = null;
/*PR-START*/
const PR_KINDS = ["note", "hl", "ul", "so", "ink", "box", "arrow", "text", "stamp"];
// Stamps: what shows on the page, and how a downloaded PDF writes it (its fonts can't draw ✓ or ★)
const PR_STAMPS = {good: ["✓ Good", "Good"], no: ["✗", "X"], q: ["?", "?"], star: ["★ Strong", "Strong"], cite: ["Cite?", "Cite?"], unclear: ["Unclear", "Unclear"], expand: ["Expand", "Expand"], cut: ["Cut?", "Cut?"], nice: ["Nice!", "Nice!"]};
const PR_COLORS = {red: "#E5484D", orange: "#F28C28", yellow: "#F5C518", green: "#2FA36B", blue: "#2F6FDB", purple: "#8E4EC6", ink: "#1D1D1F"};
// the starter focus areas for each kind of work
const PR_FOCUS = {
  paper: ["Thesis", "Evidence", "Structure", "Clarity", "Grammar", "Citations"],
  slides: ["Story", "Slide Design", "Clarity", "Visuals", "Timing"],
  other: ["Clarity", "Accuracy", "Layout"]
};
const PR_RATE = {work: "Needs Work", okay: "Okay", strong: "Strong"};
// a person's colour in a review, by their place in it (the writer is always the first)
const PR_PEOPLE_COLORS = ["#2F6FDB", "#E5484D", "#2FA36B", "#8E4EC6", "#F28C28", "#0EA5A5", "#C2417A", "#6B7A2A", "#5B5BD6", "#B7791F", "#3A8DDE"];

// Ink points ([[x, y, p]] as 0..1 of the page) packed the same way as 99-ink.js, so strokes look and travel the same
const PR_AL = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
const prC01 = v => Math.max(0, Math.min(1, v));
function prEncode(pts){
  let s = "", px = 0, py = 0, pp = 0;
  const put = v => { v = v < 0 ? -v * 2 - 1 : v * 2; while (v >= 32) { s += PR_AL[32 + (v % 32)]; v = Math.floor(v / 32); } s += PR_AL[v]; };
  pts.forEach(([x, y, p]) => { const X = Math.round(prC01(x) * 10000), Y = Math.round(prC01(y) * 10000), Q = Math.round(prC01(p == null ? 0.5 : p) * 31); put(X - px); put(Y - py); put(Q - pp); px = X; py = Y; pp = Q; });
  return s;
}
function prDecode(d){
  const nums = []; let v = 0, mul = 1;
  for (let i = 0; i < d.length; i++) {
    const k = PR_AL.indexOf(d[i]); if (k < 0) return [];
    if (k >= 32) { v += (k - 32) * mul; mul *= 32; } else { v += k * mul; nums.push(v % 2 ? -(v + 1) / 2 : v / 2); v = 0; mul = 1; }
  }
  const out = []; let x = 0, y = 0, p = 0;
  for (let i = 0; i + 2 < nums.length; i += 3) { x += nums[i]; y += nums[i + 1]; p += nums[i + 2]; out.push([x / 10000, y / 10000, p / 31]); }
  return out;
}

// One mark, checked the same way on every device (the server checks it again)
function prNorm(x){
  if (!x || typeof x !== "object") return null;
  const id = String(x.id || ""), rid = String(x.rid || ""), fid = String(x.fid || ""), uid0 = String(x.uid || "");
  if (!/^[\w-]{6,64}$/.test(id) || !/^[\w-]{1,64}$/.test(rid) || !/^[\w-]{1,64}$/.test(fid) || !/^[\w-]{1,64}$/.test(uid0)) return null;
  const k = PR_KINDS.includes(x.k) ? x.k : null; if (!k) return null;
  const p = Math.round(Number(x.p)); if (!(p >= 1 && p <= 9999)) return null;
  const num = v => { v = Number(v); return Number.isFinite(v) ? Math.max(0, Math.min(1, Math.round(v * 10000) / 10000)) : null; };
  const out = {id, rid, fid, uid: uid0, name: String(x.name || "").slice(0, 60), k, p, upd: Math.max(0, Math.round(Number(x.upd) || 0)), at: Math.max(0, Math.round(Number(x.at) || 0))};
  if (x.res) out.res = true;
  if (x.del) { out.del = true; return out; }   // a tombstone: removed, kept so the removal reaches every device
  if (k === "ink") { if (typeof x.d !== "string" || !/^[A-Za-z0-9_-]{3,24000}$/.test(x.d)) return null; out.d = x.d; out.w = Math.max(1, Math.min(12, Math.round(Number(x.w) || 3))); }
  else if (k === "arrow") { const a = Array.isArray(x.a) && x.a.length === 4 ? x.a.map(num) : null; if (!a || a.some(v => v == null)) return null; out.a = a; }
  else if (k === "note" || k === "text" || k === "stamp") { const a = Array.isArray(x.r) && x.r[0]; if (!a) return null; const r = [num(a[0]), num(a[1]), 0, 0]; if (r.some(v => v == null)) return null; out.r = [r]; }
  else { const rs = (Array.isArray(x.r) ? x.r : []).slice(0, 60).map(r => Array.isArray(r) && r.length === 4 ? r.map(num) : null).filter(r => r && r.every(v => v != null) && r[2] > 0 && r[3] > 0); if (!rs.length) return null; out.r = rs; }
  if (k === "text") { const t = String(x.tx || "").trim().slice(0, 500); if (!t) return null; out.tx = t; }
  if (k === "stamp") { if (!PR_STAMPS[x.st]) return null; out.st = x.st; }
  if (typeof x.cm === "string" && x.cm.trim()) out.cm = x.cm.trim().slice(0, 2000);
  if (typeof x.c === "string" && PR_COLORS[x.c]) out.c = x.c;
  if (typeof x.tag === "string" && x.tag.trim()) out.tag = x.tag.trim().slice(0, 40);
  if (typeof x.re === "string" && /^[\w-]{6,64}$/.test(x.re)) out.re = x.re;   // a reply to another mark's comment
  if (k === "note" && !out.cm && !out.re) return null;   // a comment pin is its comment
  return out;
}
// Two copies of the same marks: the newer change of each wins; removals travel as tombstones
function prMerge(a, b){
  const m = new Map();
  [...(a || []), ...(b || [])].map(prNorm).filter(Boolean).forEach(x => { const y = m.get(x.id); if (!y || x.upd > y.upd || (x.upd === y.upd && x.del && !y.del)) m.set(x.id, x); });
  return [...m.values()].sort((x, y) => x.p - y.p || x.at - y.at);
}
// Who may do what. ctx: {me, owner (the writer's id), open (still taking marks)}
function prCan(action, item, ctx){
  if (!ctx || !ctx.me) return false;
  const writer = ctx.me === ctx.owner;
  if (action === "add" || action === "reply") return !!ctx.open;
  if (action === "edit" || action === "move") return !!ctx.open && !!item && item.uid === ctx.me;
  if (action === "remove") return !!ctx.open && !!item && (item.uid === ctx.me || writer);
  if (action === "resolve") return !!item && writer;
  if (action === "finish") return !!ctx.open && !writer;
  return false;
}
// The top of a mark (for sorting comments down a page)
const prTop = m => m.a ? Math.min(m.a[1], m.a[3]) : m.r ? m.r[0][1] : m.d ? (prDecode(m.d)[0] || [0, 0])[1] : 0;
// Comments as threads: each commented mark with its replies, in file, page and top-to-bottom order. files: the review's file ids in order
function prThreads(marks, files){
  const live = (marks || []).filter(m => m && !m.del), order = new Map((files || []).map((f, i) => [f, i]));
  const kids = new Map();
  live.filter(m => m.re).forEach(m => { const l = kids.get(m.re) || []; l.push(m); kids.set(m.re, l); });
  return live.filter(m => !m.re && (m.cm || kids.has(m.id) || m.k === "stamp" || m.k === "text"))
    .sort((a, b) => (order.get(a.fid) ?? 99) - (order.get(b.fid) ?? 99) || a.p - b.p || prTop(a) - prTop(b) || a.at - b.at)
    .map((m, i) => ({n: i + 1, mark: m, replies: (kids.get(m.id) || []).sort((x, y) => x.at - y.at)}));
}
// How the reviewers rated each focus area: {area: {work, okay, strong}}
function prTally(people, focus){
  const out = {};
  (focus || []).forEach(f => { out[f] = {work: 0, okay: 0, strong: 0}; });
  (people || []).filter(p => p && p.status === "done").forEach(p => Object.entries(p.ratings || {}).forEach(([k, v]) => { if (out[k] && PR_RATE[v]) out[k][v]++; }));
  return out;
}
// To-dos from the open comments: one per comment that isn't ticked Done and isn't the writer's own reply
function prTodos(marks, review, files){
  const fname = id => { const f = (review.files || []).find(x => x.id === id); return f ? f.name : "the file"; };
  return prThreads(marks, files).filter(t => !t.mark.res && t.mark.uid !== review.owner_id && (t.mark.cm || t.mark.k === "stamp"))
    .map(t => {
      const m = t.mark, what = m.cm || (PR_STAMPS[m.st] || [""])[1];
      return {title: `${m.tag ? m.tag + ": " : ""}${what.replace(/\s+/g, " ").slice(0, 90)}${what.length > 90 ? "…" : ""}`, notes: `${fname(m.fid)}, page ${m.p}. From ${m.name || "a reviewer"}: ${what}`, id: m.id};
    });
}
const prFocusFor = kind => (PR_FOCUS[kind] || PR_FOCUS.other).slice();
// What kind of file it is, for drawing it: pdf, office (Word or PowerPoint) or image
function prFileKind(name, mime){
  const n = String(name || "").toLowerCase(), t = String(mime || "").toLowerCase();
  if (t === "application/pdf" || /\.pdf$/.test(n)) return "pdf";
  if (/\.(docx|pptx)$/.test(n) || /wordprocessingml|presentationml/.test(t)) return "office";
  if (/^image\/(png|jpe?g|gif|webp)$/.test(t) || /\.(png|jpe?g|gif|webp)$/.test(n)) return "image";
  return "";
}
// A string the PDF's built-in fonts can write
const prPdfSafe = s => String(s || "").replace(/[“”]/g, '"').replace(/[‘’]/g, "'").replace(/[–—]/g, "-").replace(/…/g, "...").replace(/[^\x20-\x7e\xa0-\xff\n]/g, "?");
/*PR-END*/

/* Off for now: no Files buttons, no invites, nothing loads. Turn on by setting this to true (the database file
   supabase-peer-review.sql must be run first). Tests switch it on with window.__SB_PEER_REVIEW. */
const PEER_REVIEW_ON = false;

(() => {
  const PR = {norm: prNorm, merge: prMerge, can: prCan, threads: prThreads, tally: prTally, todos: prTodos, focusFor: prFocusFor, fileKind: prFileKind, encode: prEncode, decode: prDecode, pdfSafe: prPdfSafe, STAMPS: PR_STAMPS, COLORS: PR_COLORS, FOCUS: PR_FOCUS, RATE: PR_RATE};
  if (typeof document === "undefined" || typeof hook !== "function") { if (typeof module !== "undefined") module.exports = PR; return; }
  if (!PEER_REVIEW_ON && !window.__SB_PEER_REVIEW) return;

  /* Connection (the Study Groups test stand-in works here too) */
  const stub = () => window.__sbGroupsStub || null;
  const cli = () => { const s = stub(); return s ? s.client : (typeof sbActive === "function" && sbActive() ? sb : null); };
  const me = () => { const s = stub(); return s ? s.user : (typeof sbUser !== "undefined" ? sbUser : null); };
  const myId = () => (me() || {}).id || "";
  const live = () => !(typeof inPreview === "function" && inPreview()) && !!cli() && !!me() && !me().is_anonymous;
  const G = () => (window.SBGROUPS && SBGROUPS.share) || null;
  const myName = () => { try { return (G() && G().myName()) || (window.SBGROUPS && SBGROUPS.myName()) || "Me"; } catch (e) { return "Me"; } };
  const missing = e => { const m = String((e && (e.message || e.details)) || ""), c = String((e && e.code) || ""); return ["42883", "PGRST202", "42P01", "PGRST205"].includes(c) || /Could not find the function|schema cache|does not exist/i.test(m); };
  const words = e => String((e && (e.message || e.details)) || e || "").replace(/^SB_[A-Z0-9_]+:\s*/, "").slice(0, 200) || "Something went wrong. Try again.";
  async function rpc(fn, args){
    const c = cli(); if (!c) throw new Error("Sign in to Studyboard first, then try again.");
    let r; try { r = await c.rpc(fn, args || {}); } catch (e) { throw new Error(/fetch|network|Load failed/i.test(String(e && e.message)) ? "Couldn't reach Studyboard. Check your connection and try again." : words(e)); }
    if (r && r.error) { const err = new Error(missing(r.error) ? srvSetup("Peer review", "peer-review.sql") : words(r.error)); err.setup = missing(r.error); throw err; }
    return r ? r.data : null;
  }
  const IC = {
    review: '<path d="M4 4h11l5 5v11H4z"/><path d="M15 4v5h5"/><path d="M8 13h6M8 17h4"/><circle cx="17.5" cy="17.5" r="3.2" fill="currentColor" stroke="none" opacity=".25"/>',
    select: '<path d="M5 3l14 8-6 1.5L10 19z"/>', note: '<path d="M4 5h16v11H9l-5 4z"/>', hl: '<path d="M9 11l-6 6v3h9l3-3"/><path d="M22 12l-4.6 4.6a2 2 0 0 1-2.8 0l-5.2-5.2a2 2 0 0 1 0-2.8L14 4"/>',
    ul: '<path d="M7 4v7a5 5 0 0 0 10 0V4"/><path d="M5 20h14"/>', so: '<path d="M5 12h14"/><path d="M16 6.5C15 5 13.6 4.5 12 4.5 9.5 4.5 8 6 8 7.7c0 3.8 8 2.6 8 7.3 0 2-1.8 4.5-4.5 4.5-2 0-3.4-.8-4.3-2.2"/>',
    ink: '<path d="M3 20c3-1 4-4 6-7s5-7 8-8 4 1 3 3-5 4-7 7-2 5 1 5"/>', box: '<rect x="4" y="5" width="16" height="14" rx="1.5"/>', arrow: '<path d="M5 19L19 5M10 5h9v9"/>',
    text: '<path d="M5 6V4h14v2M12 4v16M9 20h6"/>', stamp: '<path d="M9 4h6l-1 6h3l1 4H6l1-4h3z"/><path d="M5 18h14v2H5z"/>', erase: '<path d="M16 3l5 5-11 11H5l-2-2z"/><path d="M12 7l5 5"/>',
    undo: '<path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>', redo: '<path d="M15 14l5-5-5-5"/><path d="M20 9H10a6 6 0 0 0 0 12h3"/>',
    zin: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4-4M8 11h6M11 8v6"/>', zout: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4-4M8 11h6"/>',
    down: '<path d="M12 4v12M7 11l5 5 5-5M5 20h14"/>', todo: '<path d="M4 6h2M4 12h2M4 18h2M9 6h11M9 12h11M9 18h11"/>', check: '<path d="M5 12l5 5L20 7"/>', send: '<path d="M4 12l16-8-6 16-2-7z"/>'
  };
  const ico = p => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
  const plural = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;
  const ago = t => { const d = Math.max(0, Date.now() - new Date(t).getTime()), m = Math.round(d / 60000), h = Math.round(d / 3600000), n = Math.round(d / 86400000); return !t || !isFinite(d) ? "" : m < 60 ? (m <= 1 ? "just now" : m + " min ago") : h < 24 ? h + (h === 1 ? " hour ago" : " hours ago") : n === 1 ? "yesterday" : n + " days ago"; };
  const dueText = d => { if (!d) return ""; try { return "Due " + new Date(d + "T12:00:00").toLocaleDateString(undefined, {weekday: "short", month: "short", day: "numeric"}); } catch (e) { return "Due " + d; } };
  const KIND_WORD = {paper: "Paper", slides: "Presentation", other: "Files"};
  const MAXF = 25 * 1048576;

  const S = {rows: [], at: 0, busy: false, setup: false, seen: new Set(), uid: ""};
  const seenKey = id => "studyboard:prSeen:" + id;
  function seenLoad(id){ try { return new Set(JSON.parse(localStorage.getItem(seenKey(id)) || "[]")); } catch (e) { return new Set(); } }
  function seenSave(){ try { if (S.uid) localStorage.setItem(seenKey(S.uid), JSON.stringify([...S.seen].slice(-200))); } catch (e) {} }

  /* ---------- The list: what I asked for, and what I'm asked to review ---------- */
  async function load(){
    const rows = await rpc("my_peer_reviews");
    S.rows = (Array.isArray(rows) ? rows : []).filter(r => r && r.id).map(r => Object.assign({}, r, {focus: Array.isArray(r.focus) ? r.focus : [], people: Array.isArray(r.people) ? r.people : [], files: Array.isArray(r.files) ? r.files : []}));
    S.at = Date.now(); paintBadge();
    return S.rows;
  }
  const waiting = () => S.rows.filter(r => !r.mine && r.status === "open" && (r.my_status === "invited" || r.my_status === "reviewing")).length;
  function paintBadge(){
    const n = S.rows.filter(r => !r.mine && r.my_status === "invited").length;
    document.querySelectorAll('[data-act="prv-hub"]').forEach(b => {
      let d = b.querySelector(".prv-dot");
      if (!n) { if (d) d.remove(); return; }
      if (!d) { d = document.createElement("span"); d.className = "prv-dot"; b.appendChild(d); }
      d.textContent = n > 9 ? "9+" : String(n); d.setAttribute("aria-label", `${n} waiting for your review`);
    });
  }
  async function check(){
    if (!live() || S.busy || S.setup) return;
    const id = myId(); if (S.uid !== id) { S.uid = id; S.seen = seenLoad(id); listen(); }
    S.busy = true;
    try {
      await load();
      const fresh = S.rows.filter(r => !r.mine && r.my_status === "invited" && r.status === "open" && !S.seen.has(r.id));
      if (fresh.length) { const r = fresh[0]; S.seen.add(r.id); seenSave(); if (dlg.open) toast(`${r.owner_name || "A friend"} asked you to review ${r.title}`, null, {label: "View", fn: () => invite(r)}); else invite(r); }
    } catch (e) { if (e.setup) S.setup = true; }
    finally { S.busy = false; }
  }
  let chan = null;
  function listen(){
    const c = cli(); if (chan && c && c.removeChannel) { try { c.removeChannel(chan); } catch (e) {} } chan = null;
    if (!c || !c.channel || !myId()) return;
    try { chan = c.channel("peer-review-" + myId()).on("postgres_changes", {event: "INSERT", schema: "public", table: "peer_review_people", filter: "user_id=eq." + myId()}, () => setTimeout(check, 400)).subscribe(); } catch (e) { chan = null; }
  }

  const av = (id, name) => { const g = G(); try { return g && g.avatar ? g.avatar("", id, name, "") : ""; } catch (e) { return ""; } };
  const statusWord = s => ({invited: "Asked", reviewing: "Reviewing", done: "Sent a review", declined: "Declined"}[s] || s);

  /* An invitation: Start Reviewing, Later (it stays waiting) or Decline (the sender sees it) */
  function invite(r){
    const files = r.files.map(f => `<li>${esc(f.name)}${f.role === "main" ? "" : ' <span class="mini">(extra)</span>'}</li>`).join("");
    openSheet(`<div class="sheet prv-sheet">${head("Review Request")}<div class="sheet-body">
      <div class="prv-from">${av(r.owner_id, r.owner_name)}<div><b>${esc(r.owner_name || "A friend")} asked you to review ${esc(r.title)}</b><span class="mini">${esc([KIND_WORD[r.kind], dueText(r.due), ago(r.created_at)].filter(Boolean).join(" · "))}</span></div></div>
      ${r.ask ? `<blockquote class="prv-ask">${esc(r.ask)}</blockquote>` : ""}
      ${r.focus.length ? `<p class="mini" style="margin:0">They'd like a word on: ${r.focus.map(f => `<span class="prv-chip">${esc(f)}</span>`).join(" ")}</p>` : ""}
      <ul class="prv-files">${files}</ul>
      <p class="mini" style="margin:0">Your marks and comments are shared with ${esc(r.owner_name || "them")}${r.open_marks ? " and the others reviewing it" : ""}. The files are only for this review.</p></div>
      <div class="sheet-foot"><button type="button" class="btn" id="prNo">Decline</button><span class="spacer"></span><button type="button" class="btn" data-act="close">Later</button><button type="button" class="btn primary" id="prYes">Start Reviewing</button></div></div>`);
    $("#prYes").addEventListener("click", async e => { e.currentTarget.disabled = true; try { await rpc("answer_peer_review", {p_review: r.id, p_accept: true}); r.my_status = "reviewing"; paintBadge(); openReview(r.id); } catch (err) { toast(err.message, null, null, {error: true}); } });
    $("#prNo").addEventListener("click", async e => { e.currentTarget.disabled = true; try { await rpc("answer_peer_review", {p_review: r.id, p_accept: false}); r.my_status = "declined"; paintBadge(); if (dlg.open) dlg.close(); toast(`Okay. ${r.owner_name || "They"} will see you declined.`); } catch (err) { toast(err.message, null, null, {error: true}); } });
  }

  /* The hub: Peer Review */
  function cardHtml(r){
    const done = r.people.filter(p => p.status === "done").length, asked = r.people.filter(p => p.status !== "declined").length;
    const ppl = r.people.map(p => `<span class="prv-pp" title="${esc(p.name)}: ${esc(statusWord(p.status))}" data-s="${esc(p.status)}">${av(p.user_id, p.name)}</span>`).join("");
    const line = r.mine ? [KIND_WORD[r.kind], `${done} of ${asked} reviewed`, plural(r.marks || 0, "mark"), dueText(r.due), r.status === "closed" ? "Closed" : ""]
      : [KIND_WORD[r.kind], `from ${r.owner_name || "a friend"}`, statusWord(r.my_status), dueText(r.due)];
    return `<li><button type="button" class="prv-card" data-pr-open="${esc(r.id)}"><span class="prv-ic" data-k="${esc(r.kind)}">${ico(IC.review)}</span><span class="prv-ct"><b>${esc(r.title)}</b><span class="mini">${esc(line.filter(Boolean).join(" · "))}</span></span>${r.mine ? `<span class="prv-pps">${ppl}</span>` : ""}<span class="prv-go" aria-hidden="true">›</span></button></li>`;
  }
  async function hub(){
    if (!live()) { toast("Sign in to ask friends for feedback.", null, window.SBGUEST && SBGUEST.signUp ? {label: "Sign In", fn: () => SBGUEST.signUp()} : undefined); return; }
    openSheet(`<div class="sheet prv-sheet prv-hub">${head("Peer Review")}<div class="sheet-body"><p class="mini" role="status" style="margin:0">Loading…</p></div></div>`);
    try { await load(); } catch (e) { if (dlg.open && dlg.querySelector(".prv-hub")) dlg.querySelector(".sheet-body").innerHTML = `<p role="alert" style="margin:0">${esc(e.message)}</p>`; return; }
    if (!dlg.open || !dlg.querySelector(".prv-hub")) return;
    const forMe = S.rows.filter(r => !r.mine && r.my_status !== "declined"), mine = S.rows.filter(r => r.mine);
    openSheet(`<div class="sheet prv-sheet prv-hub">${head("Peer Review")}<div class="sheet-body">
      <p class="mini" style="margin:0">Send a paper, slides or other files to friends. They mark them up and tell you what works and what to improve.</p>
      <h3 class="prv-h">For You to Review${forMe.length ? ` <span class="prv-n">${forMe.length}</span>` : ""}</h3>
      ${forMe.length ? `<ul class="prv-list">${forMe.map(cardHtml).join("")}</ul>` : `<p class="prv-none">Nothing yet. When a friend asks for your feedback, it shows up here.</p>`}
      <h3 class="prv-h">Sent to Friends${mine.length ? ` <span class="prv-n">${mine.length}</span>` : ""}</h3>
      ${mine.length ? `<ul class="prv-list">${mine.map(cardHtml).join("")}</ul>` : `<p class="prv-none">You haven't asked for feedback yet.</p>`}
      </div><div class="sheet-foot"><span class="spacer"></span><button type="button" class="btn" data-act="close">Close</button><button type="button" class="btn primary" data-act="prv-ask">${ico(IC.send)}Ask for Feedback</button></div></div>`);
    dlg.querySelectorAll("[data-pr-open]").forEach(b => b.addEventListener("click", () => {
      const r = S.rows.find(x => x.id === b.dataset.prOpen); if (!r) return;
      if (!r.mine && r.my_status === "invited") invite(r); else openReview(r.id);
    }));
  }

  /* ---------- Asking: the send sheet ---------- */
  const canSend = f => !!f && f.kind === "file" && !!prFileKind(f.name, (curRev(f) || {}).type);
  async function ask(fid){
    if (!live()) { toast("Sign in to ask friends for feedback.", null, window.SBGUEST && SBGUEST.signUp ? {label: "Sign In", fn: () => SBGUEST.signUp()} : undefined); return; }
    openSheet(`<div class="sheet prv-sheet">${head("Ask for Feedback")}<div class="sheet-body"><p class="mini" role="status" style="margin:0">Loading your friends…</p></div></div>`);
    let rows = null;
    try { rows = window.SBFRIENDS && SBFRIENDS.load ? await SBFRIENDS.load(true) : null; } catch (e) { rows = null; }
    if (!dlg.open || !dlg.querySelector(".prv-sheet")) return;
    const friends = (Array.isArray(rows) ? rows : []).filter(r => r && r.status === "accepted");
    if (!friends.length) {
      openSheet(`<div class="sheet prv-sheet">${head("Ask for Feedback")}<div class="sheet-body"><p style="margin:0">Add a friend first. Then you can send them your paper or slides to mark up.</p></div>
        <div class="sheet-foot"><button type="button" class="btn" data-act="close">Not Now</button><span class="spacer"></span><button type="button" class="btn primary" id="prAddF">Add a Friend</button></div></div>`);
      $("#prAddF").addEventListener("click", () => { dlg.close(); if (window.SBFRIENDS && SBFRIENDS.open) SBFRIENDS.open(); });
      return;
    }
    const files = Object.values(state.files).filter(canSend).sort((a, b) => (b.updated || b.created || 0) - (a.updated || a.created || 0));
    const main = (fid && state.files[fid]) || files[0];
    if (!main) { openSheet(`<div class="sheet prv-sheet">${head("Ask for Feedback")}<div class="sheet-body"><p style="margin:0">Add your paper or slides to Files first (PDF, Word, PowerPoint or a picture). Then ask friends to review it.</p></div><div class="sheet-foot"><span class="spacer"></span><button type="button" class="btn" data-act="close">Okay</button></div></div>`); return; }
    const guess = /\.pptx$/i.test(main.name) || /slide|present|deck|pitch/i.test(main.name) ? "slides" : /\.(pdf|docx)$/i.test(main.name) ? "paper" : "other";
    const F = {kind: guess, focus: prFocusFor(guess), extras: []};
    const opt = f => `<option value="${esc(f.id)}">${esc(f.name)}</option>`;
    openSheet(`<form class="sheet prv-sheet prv-ask-sheet">${head("Ask for Feedback")}<div class="sheet-body">
      <div class="prv-main-file">${fileIcon(main)}<div><b>${esc(main.name)}</b><span class="mini">${esc([courseOf(main.courseId) ? courseLabel(courseOf(main.courseId)) : "", fmtSize((curRev(main) || {}).size)].filter(Boolean).join(" · "))}</span></div></div>
      <fieldset class="prv-seg" role="radiogroup" aria-label="What it is"><legend class="lh">What is it?</legend>
        ${["paper", "slides", "other"].map(k => `<label><input type="radio" name="kind" value="${k}"${k === guess ? " checked" : ""}><span>${{paper: "Paper or Essay", slides: "Presentation", other: "Something Else"}[k]}</span></label>`).join("")}</fieldset>
      <label class="f"><span class="lh">Title</span><input name="title" maxlength="200" value="${esc(main.name.replace(/\.[a-z0-9]+$/i, ""))}" required></label>
      <label class="f"><span class="lh">What do you want feedback on?</span><textarea name="ask" rows="3" maxlength="1500" placeholder="Is my argument in section 2 convincing? Does the intro hook you?"></textarea></label>
      <div class="f"><span class="lh">Ask them for a word on</span><div class="prv-focus" id="prFocus"></div>
        <div class="prv-focus-add"><input id="prFocusIn" maxlength="40" placeholder="Add your own (like Conclusion)" aria-label="Add a focus area" data-noenter><button type="button" class="btn small" id="prFocusGo">Add</button></div></div>
      ${files.length > 1 ? `<div class="f"><span class="lh">More files (optional)</span><p class="mini" style="margin:0 0 6px">The assignment prompt, a rubric or your notes. Up to 4.</p><div class="prv-extras" id="prExtras"></div><select id="prExtraPick" aria-label="Add another file"><option value="">Add a file…</option>${files.filter(f => f.id !== main.id).map(opt).join("")}</select></div>` : ""}
      <label class="f"><span class="lh">By when? (optional)</span><input type="date" name="due" min="${todayISO()}"></label>
      <div class="f"><span class="lh">Who should review it?</span>
        <ul class="fs-list">${friends.map(r => `<li><label class="fs-pick">${av(r.user_id, r.display_name)}<span class="fs-who"><b>${esc(r.display_name || "Friend")}</b>${r.username ? `<span class="mini">@${esc(r.username)}</span>` : ""}</span><input type="checkbox" name="to" value="${esc(r.user_id)}"${friends.length === 1 ? " checked" : ""}></label></li>`).join("")}</ul></div>
      <label class="prv-tog"><input type="checkbox" name="open"><span><b>Reviewers see each other's marks</b><span class="mini">Off: each friend gives their own first take. You always see everyone's.</span></span></label>
      <label class="prv-tog"><input type="checkbox" name="mine" required><span><b>This is my own work, or I have the right to share it</b><span class="mini">The files go only to the friends you pick, for this review.</span></span></label>
      <p class="mini" id="prMsg" role="status" style="margin:0"></p></div>
      <div class="sheet-foot"><button type="button" class="btn" data-act="close">Cancel</button><span class="spacer"></span><button type="submit" class="btn primary" data-submit id="prGo">${ico(IC.send)}Send</button></div></form>`, fd => { send(fd, main, F, friends); return false; });
    const paintFocus = () => { const box = $("#prFocus"); if (box) box.innerHTML = F.focus.map((f, i) => `<span class="prv-chip on">${esc(f)}<button type="button" data-i="${i}" aria-label="Remove ${esc(f)}">×</button></span>`).join("") || `<span class="mini">None: they'll just mark it up.</span>`; };
    const paintExtras = () => { const box = $("#prExtras"); if (box) box.innerHTML = F.extras.map((id, i) => `<span class="prv-chip">${esc((state.files[id] || {}).name || "File")}<button type="button" data-x="${i}" aria-label="Remove">×</button></span>`).join(""); };
    paintFocus(); paintExtras();
    dlg.querySelectorAll('input[name="kind"]').forEach(r => r.addEventListener("change", () => { F.kind = r.value; F.focus = prFocusFor(r.value); paintFocus(); }));
    $("#prFocus").addEventListener("click", e => { const b = e.target.closest("[data-i]"); if (b) { F.focus.splice(Number(b.dataset.i), 1); paintFocus(); } });
    const addFocus = () => { const i = $("#prFocusIn"), v = i.value.trim().slice(0, 40); if (v && !F.focus.some(x => x.toLowerCase() === v.toLowerCase()) && F.focus.length < 8) { F.focus.push(v); paintFocus(); } i.value = ""; i.focus(); };
    $("#prFocusGo").addEventListener("click", addFocus);
    $("#prFocusIn").addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); addFocus(); } });
    const pick = $("#prExtraPick");
    if (pick) pick.addEventListener("change", () => { if (pick.value && !F.extras.includes(pick.value) && F.extras.length < 4) { F.extras.push(pick.value); paintExtras(); } pick.value = ""; });
    const ex = $("#prExtras"); if (ex) ex.addEventListener("click", e => { const b = e.target.closest("[data-x]"); if (b) { F.extras.splice(Number(b.dataset.x), 1); paintExtras(); } });
  }
  async function send(fd, main, F, friends){
    const msg = $("#prMsg"), btn = $("#prGo"), say = (t, bad) => { if (msg) { msg.textContent = t; msg.classList.toggle("bad", !!bad); } };
    const to = fd.getAll("to").map(String).filter(Boolean);
    if (!to.length) { say("Pick at least one friend.", true); return; }
    if (!fd.get("mine")) { say("First tick the box to say it's your own work, or yours to share.", true); return; }
    const list = [main, ...F.extras.map(id => state.files[id]).filter(Boolean)];
    for (const f of list) { const r = curRev(f); if (r && r.size > MAXF) { say(`${f.name} is too big (up to 25 MB a file).`, true); return; } }
    if (btn) btn.disabled = true;
    const c = cli(), rid = (crypto.randomUUID ? crypto.randomUUID() : uuid4()), out = [];
    try {
      for (let i = 0; i < list.length; i++) {
        const f = list[i], r = curRev(f) || {}, fileId = crypto.randomUUID ? crypto.randomUUID() : uuid4();
        say(`Uploading ${f.name}${list.length > 1 ? ` (${i + 1} of ${list.length})` : ""}…`);
        const bytes = await fileBytes(f), type = r.type || "application/octet-stream";
        const path = `${myId()}/pr/${rid}/${fileId}-${String(f.name).replace(/[^\w.\-]+/g, "_").slice(-80)}`;
        const {error} = await c.storage.from(SB_BUCKET).upload(path, new Blob([bytes], {type}), {contentType: type, upsert: true});
        if (error) throw error;
        out.push({id: fileId, name: f.name, mime: type, size: bytes.byteLength || bytes.length || 0, path});
      }
      say("Sending…");
      await rpc("create_peer_review", {p_title: String(fd.get("title") || main.name).trim(), p_kind: F.kind, p_ask: String(fd.get("ask") || ""), p_focus: F.focus, p_due: fd.get("due") || null, p_open: !!fd.get("open"), p_files: out, p_to: to, p_id: rid});
      if (dlg.open) dlg.close();
      const names = friends.filter(r => to.includes(r.user_id)).map(r => r.display_name || "your friend");
      toast(`Sent to ${names.length === 1 ? names[0] : names.length + " friends"}. You'll see their marks as they add them.`, null, {label: "Open", fn: () => openReview(rid)}, {done: true});
      load().catch(() => {});
    } catch (e) {
      if (btn) btn.disabled = false;
      const m = String((e && e.message) || e);
      say(/SB_STORAGE_LIMIT|quota|exceed/i.test(m) ? "Your storage is full. Remove some files first." : words(e), true);
      out.forEach(o => { try { c.storage.from(SB_BUCKET).remove([o.path]); } catch (x) {} });
    }
  }
  const uuid4 = () => "10000000-1000-4000-8000-100000000000".replace(/[018]/g, c => (c ^ crypto.getRandomValues(new Uint8Array(1))[0] & 15 >> c / 4).toString(16));

  /* ---------- Marks: on the server, with a queue for when the connection drops ---------- */
  const STORE = {
    async list(rid){
      const c = cli(); const {data, error} = await c.from("peer_review_marks").select("*").eq("review_id", rid);
      if (error) throw error;
      return (data || []).map(row => prNorm(Object.assign({}, row.body || {}, {id: row.id, rid: row.review_id, fid: row.file_id, uid: row.user_id, name: row.author_name, k: row.kind, p: row.page, res: row.resolved, del: row.deleted, upd: Date.parse(row.updated_at) || 0, at: Date.parse(row.created_at) || 0}))).filter(Boolean);
    },
    async put(m, isNew){
      const c = cli(), body = {};
      ["r", "d", "w", "a", "tx", "st", "cm", "c", "tag", "re"].forEach(k => { if (m[k] != null) body[k] = m[k]; });
      const row = {review_id: m.rid, file_id: m.fid, kind: m.k, page: m.p, body, resolved: !!m.res, deleted: !!m.del};
      const q = isNew ? c.from("peer_review_marks").insert(Object.assign({id: m.id, user_id: m.uid, author_name: m.name}, row)) : c.from("peer_review_marks").update(row).eq("id", m.id);
      const {error} = await q; if (error) throw error;
    },
    watch(rid, fn){
      const c = cli(); if (!c || !c.channel) return () => {};
      let ch = null; try { ch = c.channel("prv-marks-" + rid).on("postgres_changes", {event: "*", schema: "public", table: "peer_review_marks", filter: "review_id=eq." + rid}, () => fn()).on("postgres_changes", {event: "UPDATE", schema: "public", table: "peer_review_people", filter: "review_id=eq." + rid}, () => fn(true)).subscribe(); } catch (e) { ch = null; }
      return () => { try { if (ch && c.removeChannel) c.removeChannel(ch); } catch (e) {} };
    }
  };

  /* ---------- The review workspace ---------- */
  let V = null;
  const ctx = () => V ? {me: myId(), owner: V.r.owner_id, open: V.r.status === "open"} : null;
  const people = () => V ? [{user_id: V.r.owner_id, name: V.r.mine ? myName() : V.r.owner_name}, ...V.r.people] : [];
  const colorFor = uid0 => { const i = people().findIndex(p => p.user_id === uid0); return PR_PEOPLE_COLORS[(i < 0 ? people().length : i) % PR_PEOPLE_COLORS.length]; };
  const nameFor = uid0 => uid0 === myId() ? "You" : ((people().find(p => p.user_id === uid0) || {}).name || "Someone");
  const initials = n => String(n || "?").trim().split(/\s+/).map(w => w[0]).join("").slice(0, 2).toUpperCase();
  const fileOf = id => V && V.r.files.find(f => f.id === id);

  async function openReview(rid){
    let r = S.rows.find(x => x.id === rid);
    if (!r) { try { await load(); } catch (e) {} r = S.rows.find(x => x.id === rid); }
    if (!r) { toast("That review isn't there any more."); return; }
    closeWs();
    V = {r, fid: (r.files[0] || {}).id, marks: [], tool: "select", color: "yellow", stamp: "good", zoom: 1, hide: new Set(), sel: "", undo: [], redo: [], side: "comments", pages: new Map(), docs: new Map(), q: [], saved: new Set(), stop: null, poll: 0, draft: null, filter: ""};
    if (!r.mine) V.tool = "note";
    const isW = r.mine, tools = [["select", "Select", IC.select], ["note", "Comment", IC.note], ["hl", "Highlight", IC.hl], ["ul", "Underline", IC.ul], ["so", "Strike Out", IC.so], ["ink", "Pen", IC.ink], ["box", "Box", IC.box], ["arrow", "Arrow", IC.arrow], ["text", "Text", IC.text], ["stamp", "Stamp", IC.stamp], ["erase", "Eraser", IC.erase]];
    openSheet(`<div class="sheet prv-ws" data-tool="${esc(V.tool)}">${head(r.title)}
      <div class="prv-bar" role="toolbar" aria-label="Markup tools">
        <span class="prv-tools">${tools.map(([k, l, i]) => `<button type="button" class="prv-tool" data-tool="${k}" aria-pressed="${k === V.tool}" title="${l}" aria-label="${l}">${ico(i)}<span class="prv-tl">${l}</span></button>`).join("")}</span>
        <span class="prv-sep"></span>
        <span class="prv-cols" role="group" aria-label="Colour">${Object.entries(PR_COLORS).map(([k, v]) => `<button type="button" class="prv-col" data-col="${k}" style="--c:${v}" aria-pressed="${k === V.color}" aria-label="${k}"></button>`).join("")}</span>
        <select id="prStamp" class="prv-stamp-pick" aria-label="Stamp" hidden>${Object.entries(PR_STAMPS).map(([k, v]) => `<option value="${k}">${esc(v[0])}</option>`).join("")}</select>
        <span class="spacer"></span>
        <button type="button" class="icon-btn" data-pr="undo" aria-label="Undo" title="Undo">${ico(IC.undo)}</button><button type="button" class="icon-btn" data-pr="redo" aria-label="Redo" title="Redo">${ico(IC.redo)}</button>
        <button type="button" class="icon-btn" data-pr="zout" aria-label="Zoom out">${ico(IC.zout)}</button><button type="button" class="icon-btn" data-pr="zin" aria-label="Zoom in">${ico(IC.zin)}</button>
        ${isW ? `<button type="button" class="btn small" data-pr="todos">${ico(IC.todo)}Make To-Dos</button><button type="button" class="btn small" data-pr="pdf">${ico(IC.down)}Download Marked-Up</button>` : ""}
      </div>
      <div class="prv-body">
        <div class="prv-main">
          <div class="prv-tabs" role="tablist" aria-label="Files">${r.files.map(f => `<button type="button" role="tab" class="prv-tab" data-fid="${esc(f.id)}" aria-selected="${f.id === V.fid}">${esc(f.name)}</button>`).join("")}</div>
          <div class="prv-who" id="prWho"></div>
          <div class="prv-pages" id="prPages" tabindex="0" aria-label="Pages"><p class="pdr-wait"><span class="ai-spin" aria-hidden="true"></span> Opening…</p></div>
        </div>
        <aside class="prv-side" aria-label="Review">
          <div class="prv-stabs" role="tablist"><button type="button" role="tab" data-side="asked">Asked</button><button type="button" role="tab" data-side="comments">Comments <b id="prCN">0</b></button><button type="button" role="tab" data-side="finish">${isW ? "Reviews" : "Finish"}</button></div>
          <div class="prv-sbody" id="prSide"></div>
        </aside>
      </div></div>`);
    const ws = dlg.querySelector(".prv-ws");
    ws.addEventListener("click", wsClick);
    $("#prStamp").addEventListener("change", e => { V.stamp = e.target.value; });
    whoPaint(); sidePaint();
    try { const got = await STORE.list(rid); got.forEach(m => V && V.saved.add(m.id)); V.marks = prMerge(got, []); } catch (e) { if (missing(e)) toast(srvSetup("Peer review", "peer-review.sql")); }
    if (!V || V.r.id !== rid) return;
    sidePaint(); whoPaint(); showFile(V.fid);
    V.stop = STORE.watch(rid, people => refresh(people));
    V.poll = setInterval(() => { if (!document.hidden) refresh(); }, 15000);
  }
  function closeWs(){ if (!V) return; try { V.stop && V.stop(); } catch (e) {} clearInterval(V.poll); V.docs.forEach(d => { try { d.destroy && d.destroy(); } catch (e) {} if (d.res && typeof OFFICE !== "undefined") OFFICE.release(d.res); }); V = null; }
  dlg.addEventListener("close", () => { if (V && !dlg.querySelector(".prv-ws")) closeWs(); });
  // someone else's marks (live, or every 15 seconds) and, with people, the finished reviews
  async function refresh(withPeople){
    if (!V) return; const my = V;
    try {
      const got = await STORE.list(my.r.id); if (V !== my) return; got.forEach(m => my.saved.add(m.id));
      my.marks = prMerge(my.marks, got); paintAll(); sidePaint(true); whoPaint();
      if (withPeople || my.side === "finish") { await load(); if (V !== my) return; const r = S.rows.find(x => x.id === my.r.id); if (r) { my.r = r; whoPaint(); sidePaint(true); } }
    } catch (e) {}
  }

  /* Drawing the files as pages */
  async function showFile(fid){
    if (!V) return; V.fid = fid; V.sel = "";
    dlg.querySelectorAll(".prv-tab").forEach(t => t.setAttribute("aria-selected", String(t.dataset.fid === fid)));
    const box = $("#prPages"), f = fileOf(fid); if (!box || !f) return;
    box.innerHTML = `<p class="pdr-wait"><span class="ai-spin" aria-hidden="true"></span> Opening ${esc(f.name)}…</p>`;
    const my = V;
    try {
      let d = V.docs.get(fid);
      if (!d) {
        const blob = await sbDownload(f.path, cli()), bytes = new Uint8Array(await blob.arrayBuffer()), kind = prFileKind(f.name, f.mime);
        if (kind === "pdf") { await loadPdfJs(); const doc = await window.pdfjsLib.getDocument({data: bytes.slice(), ...PDF_OPTS}).promise; d = {kind, doc, n: Math.min(doc.numPages, 200), bytes, sizes: []}; for (let i = 1; i <= d.n; i++) { const pg = await doc.getPage(i), vp = pg.getViewport({scale: 1}); d.sizes.push([vp.width, vp.height]); } }
        else if (kind === "office") { const res = await OFFICE.render(bytes, f.name); d = {kind, res, n: res.pages.length, sizes: res.pages.map(p => [p.w, p.h])}; }
        else if (kind === "image") { const url = URL.createObjectURL(new Blob([bytes], {type: f.mime || "image/png"})); const im = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = url; }); d = {kind, url, n: 1, sizes: [[im.naturalWidth || 800, im.naturalHeight || 600]], destroy(){ URL.revokeObjectURL(url); }}; }
        else throw new Error("Studyboard can't show this kind of file.");
        if (V !== my) return;
        V.docs.set(fid, d);
      }
      layout();
    } catch (e) {
      if (V !== my) return;
      box.innerHTML = `<p class="pdr-wait">${esc(navigator.onLine === false ? "You're offline. Connect to open the file." : /can't show/.test(String(e && e.message)) ? e.message : "Couldn't open the file. Check your connection and try again.")}</p>`;
    }
  }
  function layout(){
    const box = $("#prPages"), d = V && V.docs.get(V.fid); if (!box || !d) return;
    const room = Math.max(260, box.clientWidth - 32), base = Math.min(room, d.kind === "office" && d.res.kind === "pptx" ? 960 : 860), W = Math.round(base * V.zoom);
    V.pages.clear();
    box.innerHTML = d.sizes.map(([w, h], i) => `<div class="prv-page" data-p="${i + 1}" style="width:${W}px;height:${Math.round(W * h / w)}px"><div class="prv-paper"></div><div class="prv-hlz"></div><svg class="prv-svg" viewBox="0 0 1000 ${Math.round(1000 * h / w)}" preserveAspectRatio="none" aria-hidden="true"></svg><div class="prv-pins"></div><div class="prv-hit"></div><span class="prv-pn mini">${d.kind === "office" && d.res.kind === "pptx" ? "Slide" : "Page"} ${i + 1}</span></div>`).join("");
    box.querySelectorAll(".prv-page").forEach(el => { const n = Number(el.dataset.p); V.pages.set(n, {el, n, ar: d.sizes[n - 1][1] / d.sizes[n - 1][0]}); bindPage(el, n); });
    // pages are drawn as they come near the screen
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { io.unobserve(e.target); drawPage(d, Number(e.target.dataset.p), e.target, W); } }), {root: box, rootMargin: "800px 0px"});
    box.querySelectorAll(".prv-page").forEach(el => io.observe(el));
    paintAll();
  }
  async function drawPage(d, n, el, W){
    const paper = el.querySelector(".prv-paper"); if (!paper) return;
    if (d.kind === "pdf") {
      const pg = await d.doc.getPage(n), vp1 = pg.getViewport({scale: 1}), dpr = Math.min(2, window.devicePixelRatio || 1), vp = pg.getViewport({scale: W / vp1.width * dpr});
      const cv = document.createElement("canvas"); cv.width = Math.round(vp.width); cv.height = Math.round(vp.height);
      await pg.render({canvasContext: cv.getContext("2d"), viewport: vp}).promise; paper.appendChild(cv);
    } else if (d.kind === "office") {
      const p = d.res.pages[n - 1], s = W / p.w;
      paper.innerHTML = `<div class="prv-ofc" style="width:${p.w}px;height:${p.h}px;transform:scale(${s.toFixed(4)})">${p.html}</div>`;
    } else paper.innerHTML = `<img src="${esc(d.url)}" alt="">`;
  }

  /* Painting the marks */
  const shown = m => !m.del && m.fid === V.fid && !V.hide.has(m.uid) && (!V.filter || m.tag === V.filter || !!m.re);
  function paintAll(){ if (!V) return; V.pages.forEach(pg => paintPage(pg)); }
  function paintPage(pg){
    const ms = V.marks.filter(m => shown(m) && m.p === pg.n && !m.re), H = 1000 * pg.ar;
    const threads = prThreads(V.marks.filter(m => !V.hide.has(m.uid)), V.r.files.map(f => f.id)), num = new Map(threads.map(t => [t.mark.id, t.n]));
    const replies = new Map(); V.marks.filter(m => !m.del && m.re).forEach(m => replies.set(m.re, (replies.get(m.re) || 0) + 1));
    const col = m => PR_COLORS[m.c] || colorFor(m.uid);
    const sel = m => m.id === V.sel ? " sel" : "";
    let hl = "", svg = "", pins = "";
    ms.forEach(m => {
      const c = col(m);
      if (m.k === "hl" || m.k === "ul" || m.k === "so") hl += m.r.map(r => `<span class="prv-m prv-${m.k}${sel(m)}${m.res ? " res" : ""}" data-id="${esc(m.id)}" style="left:${r[0] * 100}%;top:${r[1] * 100}%;width:${r[2] * 100}%;height:${r[3] * 100}%;--c:${c}"></span>`).join("");
      else if (m.k === "box") svg += m.r.map(r => `<rect class="prv-sv${sel(m)}" data-id="${esc(m.id)}" x="${r[0] * 1000}" y="${r[1] * H}" width="${r[2] * 1000}" height="${r[3] * H}" rx="6" fill="none" stroke="${c}" stroke-width="4"/>`).join("");
      else if (m.k === "arrow") { const [x1, y1, x2, y2] = [m.a[0] * 1000, m.a[1] * H, m.a[2] * 1000, m.a[3] * H], ang = Math.atan2(y2 - y1, x2 - x1), L = 22, h1 = [x2 - L * Math.cos(ang - 0.45), y2 - L * Math.sin(ang - 0.45)], h2 = [x2 - L * Math.cos(ang + 0.45), y2 - L * Math.sin(ang + 0.45)];
        svg += `<g class="prv-sv${sel(m)}" data-id="${esc(m.id)}" stroke="${c}" stroke-width="5" stroke-linecap="round" fill="none"><line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/><path d="M${h1[0]} ${h1[1]}L${x2} ${y2}L${h2[0]} ${h2[1]}"/><line class="prv-fat" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="transparent" stroke-width="24"/></g>`; }
      else if (m.k === "ink") { const pts = prDecode(m.d); if (pts.length) svg += `<g class="prv-sv${sel(m)}" data-id="${esc(m.id)}"><polyline points="${pts.map(p => `${(p[0] * 1000).toFixed(1)},${(p[1] * H).toFixed(1)}`).join(" ")}" fill="none" stroke="${c}" stroke-width="${m.w * 1.6}" stroke-linecap="round" stroke-linejoin="round"/><polyline class="prv-fat" points="${pts.map(p => `${(p[0] * 1000).toFixed(1)},${(p[1] * H).toFixed(1)}`).join(" ")}" fill="none" stroke="transparent" stroke-width="22"/></g>`; }
      else if (m.k === "text") pins += `<span class="prv-txt${sel(m)}" data-id="${esc(m.id)}" style="left:${m.r[0][0] * 100}%;top:${m.r[0][1] * 100}%;--c:${c}">${esc(m.tx)}</span>`;
      else if (m.k === "stamp") pins += `<span class="prv-stamp${sel(m)}" data-id="${esc(m.id)}" data-st="${esc(m.st)}" style="left:${m.r[0][0] * 100}%;top:${m.r[0][1] * 100}%;--c:${c}">${esc(PR_STAMPS[m.st][0])}</span>`;
      // every mark with a comment gets a numbered pin by it
      if (m.cm || m.k === "note" || replies.has(m.id)) {
        const at = m.k === "note" || m.k === "text" || m.k === "stamp" ? m.r[0] : m.k === "arrow" ? [m.a[2], m.a[3]] : m.k === "ink" ? (prDecode(m.d).slice(-1)[0] || [0, 0]) : [m.r[0][0] + m.r[0][2], m.r[0][1]];
        const ac = colorFor(m.uid), off = m.k === "note" ? "" : " prv-pin-off";
        pins += `<button type="button" class="prv-pin${off}${sel(m)}${m.res ? " res" : ""}" data-id="${esc(m.id)}" style="left:${at[0] * 100}%;top:${at[1] * 100}%;--c:${ac}" aria-label="Comment ${num.get(m.id) || ""} by ${esc(nameFor(m.uid))}" title="${esc(nameFor(m.uid))}">${m.res ? ico(IC.check) : esc(String(num.get(m.id) || initials(nameFor(m.uid))))}${replies.has(m.id) ? `<i>${replies.get(m.id)}</i>` : ""}</button>`;
      }
    });
    pg.el.querySelector(".prv-hlz").innerHTML = hl;
    pg.el.querySelector(".prv-svg").innerHTML = svg;
    pg.el.querySelector(".prv-pins").innerHTML = pins;
    if (V.draft && V.draft.p === pg.n) drawDraft(pg);
  }
  function drawDraft(pg){
    const d = V.draft, H = 1000 * pg.ar, svg = pg.el.querySelector(".prv-svg"), c = PR_COLORS[V.color];
    let g = svg.querySelector(".prv-draft"); if (!g) { g = document.createElementNS("http://www.w3.org/2000/svg", "g"); g.setAttribute("class", "prv-draft"); svg.appendChild(g); }
    if (d.k === "ink") g.innerHTML = `<polyline points="${d.pts.map(p => `${p[0] * 1000},${p[1] * H}`).join(" ")}" fill="none" stroke="${c}" stroke-width="${3 * 1.6}" stroke-linecap="round" stroke-linejoin="round"/>`;
    else if (d.k === "arrow") g.innerHTML = `<line x1="${d.x0 * 1000}" y1="${d.y0 * H}" x2="${d.x1 * 1000}" y2="${d.y1 * H}" stroke="${c}" stroke-width="5" stroke-linecap="round"/>`;
    else { const x = Math.min(d.x0, d.x1), y = Math.min(d.y0, d.y1), w = Math.abs(d.x1 - d.x0), h = Math.abs(d.y1 - d.y0); g.innerHTML = `<rect x="${x * 1000}" y="${y * H}" width="${w * 1000}" height="${h * H}" fill="${d.k === "hl" ? c : "none"}" fill-opacity=".3" stroke="${c}" stroke-width="3" stroke-dasharray="${d.k === "box" ? "0" : "8 6"}"/>`; }
  }

  /* Making marks */
  const ptOf = (el, e) => { const b = el.getBoundingClientRect(); return [prC01((e.clientX - b.left) / b.width), prC01((e.clientY - b.top) / b.height)]; };
  function bindPage(el, n){
    const hit = el.querySelector(".prv-hit");
    hit.addEventListener("pointerdown", e => {
      if (!V || e.button > 0) return;
      const t = V.tool; if (t === "select" || t === "erase") return;
      if (!prCan("add", null, ctx())) { toast("This review is closed."); return; }
      const [x, y] = ptOf(el, e);
      if (t === "note") { e.preventDefault(); newMark({k: "note", p: n, r: [[x, y, 0, 0]]}, true); return; }
      if (t === "stamp") { e.preventDefault(); newMark({k: "stamp", p: n, st: V.stamp, r: [[x, y, 0, 0]], c: V.color === "yellow" ? "green" : V.color}, false); return; }
      if (t === "text") { e.preventDefault(); textAt(el, n, x, y); return; }
      e.preventDefault(); hit.setPointerCapture(e.pointerId);
      V.draft = t === "ink" ? {k: t, p: n, pts: [[x, y, e.pressure || 0.5]]} : {k: t, p: n, x0: x, y0: y, x1: x, y1: y};
      const pg = V.pages.get(n);
      const move = ev => { if (!V || !V.draft) return; const [a, b] = ptOf(el, ev); if (V.draft.k === "ink") V.draft.pts.push([a, b, ev.pressure || 0.5]); else { V.draft.x1 = a; V.draft.y1 = b; } drawDraft(pg); };
      const up = () => {
        hit.removeEventListener("pointermove", move); hit.removeEventListener("pointerup", up); hit.removeEventListener("pointercancel", up);
        const d = V && V.draft; if (!d) return; V.draft = null;
        const g = pg.el.querySelector(".prv-draft"); if (g) g.remove();
        if (d.k === "ink") { if (d.pts.length > 1) newMark({k: "ink", p: n, d: prEncode(thin(d.pts)), w: 3, c: V.color}, false); return; }
        if (d.k === "arrow") { if (Math.hypot(d.x1 - d.x0, d.y1 - d.y0) > 0.02) newMark({k: "arrow", p: n, a: [d.x0, d.y0, d.x1, d.y1], c: V.color}, false); return; }
        let x0 = Math.min(d.x0, d.x1), y0 = Math.min(d.y0, d.y1), w = Math.abs(d.x1 - d.x0), h = Math.abs(d.y1 - d.y0);
        if (w < 0.01) return;
        if (d.k === "ul" || d.k === "so") { h = Math.max(h, 0.018); }
        if (h < 0.006) { h = 0.02; y0 = Math.max(0, y0 - 0.01); }
        newMark({k: d.k, p: n, r: [[x0, y0, w, h]], c: V.color}, d.k !== "ul" && d.k !== "so");
      };
      hit.addEventListener("pointermove", move); hit.addEventListener("pointerup", up); hit.addEventListener("pointercancel", up);
    });
  }
  // fewer points for a long stroke (keeps it under the size limit)
  const thin = pts => { if (pts.length < 300) return pts; const k = Math.ceil(pts.length / 300); return pts.filter((p, i) => i % k === 0 || i === pts.length - 1); };
  function base(o){ const now = Date.now(); return Object.assign({id: "m" + uid() + Math.random().toString(36).slice(2, 6), rid: V.r.id, fid: V.fid, uid: myId(), name: myName(), at: now, upd: now}, o); }
  function newMark(o, ask){
    const m = prNorm(base(o.k === "note" ? Object.assign({cm: "-"}, o) : o));
    if (!m) return;
    if (o.k === "note") delete m.cm;
    if (ask) { pop(m, true); return; }
    commit(null, m);
  }
  function textAt(el, n, x, y){
    const pins = el.querySelector(".prv-pins"), box = document.createElement("textarea");
    box.className = "prv-txt-in"; box.rows = 2; box.placeholder = "Type, then click away"; box.style.left = x * 100 + "%"; box.style.top = y * 100 + "%"; box.style.setProperty("--c", PR_COLORS[V.color]);
    pins.appendChild(box); setTimeout(() => box.focus(), 0);
    let done = false;
    const end = keep => { if (done) return; done = true; const t = box.value.trim(); box.remove(); if (keep && t) newMark({k: "text", p: n, tx: t, r: [[x, y, 0, 0]], c: V.color === "yellow" ? "red" : V.color}, false); };
    // the tap that made it can still take the focus away as it ends: take it back for a moment
    const t0 = Date.now();
    box.addEventListener("blur", () => { if (Date.now() - t0 < 400) { setTimeout(() => { if (!done) box.focus(); }, 0); return; } end(true); });
    box.addEventListener("keydown", e => { if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); end(false); } else if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); end(true); } });
  }
  // A change of mine, saved: before → after (either may be null), with undo
  async function commit(before, after, quiet){
    if (!V) return;
    const now = Date.now(), m = after ? Object.assign({}, after, {upd: now}) : Object.assign({}, before, {del: true, upd: now});
    V.marks = prMerge(V.marks, [m]);
    if (!quiet) { V.undo.push({before, after: m}); V.redo = []; }
    paintAll(); sidePaint(true); whoPaint();
    const isNew = !V.saved.has(m.id);
    try { await STORE.put(m, isNew); V.saved.add(m.id); }
    catch (e) {
      // offline: try again shortly, in order
      if (/fetch|network|Load failed/i.test(String(e && e.message))) { V.q.push([m, isNew]); setTimeout(flush, 5000); toast("Saved here. It goes to the others when you're back online."); }
      else toast(words(e), null, null, {error: true});
    }
  }
  async function flush(){ if (!V || !V.q.length) return; const list = V.q.splice(0); for (const [m, isNew] of list) { try { await STORE.put(m, isNew); V.saved.add(m.id); } catch (e) { V.q.push([m, isNew]); } } if (V.q.length) setTimeout(flush, 8000); }
  function undo(redo){
    if (!V) return; const st = redo ? V.redo : V.undo, other = redo ? V.undo : V.redo, step = st.pop(); if (!step) return;
    other.push(step);
    if (redo) commit(step.before, step.after.del ? null : step.after, true);
    else if (step.before) commit(step.after, Object.assign({}, step.before, {del: false}), true);
    else commit(step.after, null, true);
  }

  /* The comment card by a mark: write, reply, tag, tick Done, remove */
  function pop(m, fresh){
    closePop(); if (!V) return;
    const pg = V.pages.get(m.p); if (!pg) return;
    V.sel = m.id; paintPage(pg);
    const mine = m.uid === myId(), c = ctx(), replies = V.marks.filter(x => !x.del && x.re === m.id).sort((a, b) => a.at - b.at);
    const tagSel = V.r.focus.length ? `<select class="prv-tag" aria-label="About"${fresh || mine ? "" : " disabled"}><option value="">About… (optional)</option>${V.r.focus.map(f => `<option${m.tag === f ? " selected" : ""}>${esc(f)}</option>`).join("")}</select>` : "";
    const el = document.createElement("div"); el.className = "prv-pop"; el.setAttribute("role", "dialog"); el.setAttribute("aria-label", "Comment");
    const what = m.k === "note" ? "Comment" : m.k === "stamp" ? PR_STAMPS[m.st][0] : {hl: "Highlight", ul: "Underline", so: "Strike out", ink: "Drawing", box: "Box", arrow: "Arrow", text: "Text"}[m.k];
    el.innerHTML = `<div class="prv-pop-h"><span class="prv-av" style="--c:${colorFor(m.uid)}">${esc(initials(nameFor(m.uid)))}</span><b>${esc(nameFor(m.uid))}</b><span class="mini">${esc(what)}${m.tag ? " · " + esc(m.tag) : ""}${m.res ? " · Done" : ""}</span><span class="spacer"></span><button type="button" class="icon-btn" data-pp="x" aria-label="Close">${CLOSE}</button></div>
      ${fresh || (mine && c.open) ? `<textarea class="prv-cm" rows="3" maxlength="2000" placeholder="${m.k === "note" ? "Write a comment" : "Add a comment (optional)"}">${esc(m.cm || "")}</textarea>${tagSel}` : m.cm ? `<p class="prv-cm-t">${esc(m.cm)}</p>` : ""}
      ${replies.length ? `<ul class="prv-reps">${replies.map(x => `<li><span class="prv-av sm" style="--c:${colorFor(x.uid)}">${esc(initials(nameFor(x.uid)))}</span><div><b>${esc(nameFor(x.uid))}</b> ${esc(x.cm || "")}</div>${prCan("remove", x, c) ? `<button type="button" class="prv-x" data-rm="${esc(x.id)}" aria-label="Remove reply">×</button>` : ""}</li>`).join("")}</ul>` : ""}
      ${!fresh && prCan("reply", m, c) ? `<div class="prv-rep-in"><input placeholder="Reply…" maxlength="2000" aria-label="Reply" class="prv-rep"><button type="button" class="btn small" data-pp="reply">Reply</button></div>` : ""}
      <div class="prv-pop-f">${!fresh && prCan("remove", m, c) ? `<button type="button" class="btn small" data-pp="rm">Remove</button>` : ""}${!fresh && prCan("resolve", m, c) ? `<button type="button" class="btn small" data-pp="res">${m.res ? "Reopen" : ico(IC.check) + "Done"}</button>` : ""}<span class="spacer"></span>${fresh ? `<button type="button" class="btn small" data-pp="${m.k === "note" ? "x" : "skip"}">${m.k === "note" ? "Cancel" : "Skip"}</button><button type="button" class="btn small primary" data-pp="save">Save</button>` : mine && c.open ? `<button type="button" class="btn small primary" data-pp="save">Save</button>` : ""}</div>`;
    pg.el.appendChild(el);
    // beside the mark, kept on the page
    const at = m.r ? m.r[0] : m.a ? [m.a[2], m.a[3]] : (prDecode(m.d || "").slice(-1)[0] || [0.5, 0.5]);
    const pw = pg.el.clientWidth, ph = pg.el.clientHeight, w = Math.min(320, pw - 16);
    el.style.width = w + "px";
    let left = at[0] * pw + (m.r && m.r[0][2] ? m.r[0][2] * pw : 0) + 14; if (left + w > pw - 8) left = Math.max(8, at[0] * pw - w - 14);
    el.style.left = left + "px"; el.style.top = Math.max(8, Math.min(ph - 60, at[1] * ph - 10)) + "px";
    V.popM = {m, fresh, el};
    const ta = el.querySelector(".prv-cm"); if (ta) setTimeout(() => ta.focus(), 0);
    el.addEventListener("pointerdown", e => e.stopPropagation());
    el.addEventListener("keydown", e => { if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); closePop(); } if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) el.querySelector('[data-pp="save"]')?.click(); if (e.key === "Enter" && e.target.classList.contains("prv-rep")) { e.preventDefault(); el.querySelector('[data-pp="reply"]').click(); } });
    el.addEventListener("click", e => {
      const b = e.target.closest("[data-pp],[data-rm]"); if (!b) return;
      const tag = el.querySelector(".prv-tag"), cm = ta ? ta.value.trim() : m.cm;
      if (b.dataset.rm) { const x = V.marks.find(y => y.id === b.dataset.rm); if (x) commit(x, null); pop(V.marks.find(y => y.id === m.id) || m, false); return; }
      const a = b.dataset.pp;
      if (a === "x") { closePop(); return; }
      if (a === "skip") { closePop(false); commit(null, m); return; }
      if (a === "save") {
        if (m.k === "note" && !cm) { ta && ta.focus(); return; }
        const next = Object.assign({}, m, {cm: cm || undefined, tag: tag && tag.value ? tag.value : undefined});
        if (!next.cm) delete next.cm; if (!next.tag) delete next.tag;
        closePop(false); commit(fresh ? null : m, prNorm(next) || next); return;
      }
      if (a === "rm") { closePop(); commit(m, null); return; }
      if (a === "res") { const cur = V.marks.find(y => y.id === m.id) || m; commit(cur, Object.assign({}, cur, {res: !cur.res})); closePop(); return; }
      if (a === "reply") { const i = el.querySelector(".prv-rep"), t = i.value.trim(); if (!t) { i.focus(); return; } const r = prNorm(base({k: "note", p: m.p, fid: m.fid, re: m.id, cm: t, r: [m.r ? m.r[0] : [0.5, 0.5, 0, 0]]})); if (r) { commit(null, r).then(() => { const now = V && V.marks.find(y => y.id === m.id); if (now) pop(now, false); }); } return; }
    });
  }
  // keep: a new highlight, box or arrow whose card closes without Save is kept without a comment (a new comment pin is dropped)
  function closePop(keep){
    if (!V) return; const P0 = V.popM;
    if (P0 && P0.el) P0.el.remove(); V.popM = null;
    if (P0 && P0.fresh && keep !== false && P0.m.k !== "note") { V.sel = ""; commit(null, P0.m); return; } if (V.sel) { const m = V.marks.find(x => x.id === V.sel); V.sel = ""; const pg = m && V.pages.get(m.p); if (pg) paintPage(pg); } }

  /* Clicks in the workspace */
  function wsClick(e){
    if (!V) return;
    const t = e.target.closest("[data-tool],[data-col],[data-pr],[data-fid],[data-side],[data-id],[data-who],[data-goto],[data-filter],[data-rate]");
    // the click that ends a drag or a tap with a drawing tool belongs to that tool (it may have just opened a comment card)
    if (e.target.closest(".prv-hit,.prv-pop,.prv-txt-in")) return;
    if (!t) { closePop(); return; }
    if (t.dataset.tool) { V.tool = t.dataset.tool; dlg.querySelector(".prv-ws").dataset.tool = V.tool; dlg.querySelectorAll(".prv-tool").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.tool === V.tool))); $("#prStamp").hidden = V.tool !== "stamp"; closePop(); return; }
    if (t.dataset.col) { V.color = t.dataset.col; dlg.querySelectorAll(".prv-col").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.col === V.color))); return; }
    if (t.dataset.pr) { const a = t.dataset.pr; if (a === "undo") undo(false); else if (a === "redo") undo(true); else if (a === "zin" || a === "zout") { V.zoom = Math.max(0.5, Math.min(2.5, V.zoom * (a === "zin" ? 1.2 : 1 / 1.2))); layout(); } else if (a === "todos") todos(); else if (a === "pdf") exportPdf(); else if (a === "submit") submit(); else if (a === "close-rv") closeRv(); return; }
    if (t.classList.contains("prv-tab") && t.dataset.fid) { closePop(); showFile(t.dataset.fid); return; }
    if (t.dataset.side) { V.side = t.dataset.side; sidePaint(); if (V.side === "finish") refresh(true); return; }
    if (t.dataset.who) { const u = t.dataset.who; if (V.hide.has(u)) V.hide.delete(u); else V.hide.add(u); whoPaint(); paintAll(); sidePaint(true); return; }
    if (t.dataset.filter != null) { V.filter = V.filter === t.dataset.filter ? "" : t.dataset.filter; sidePaint(true); paintAll(); return; }
    if (t.dataset.goto) { goTo(t.dataset.goto); return; }
    if (t.dataset.rate) return;
    if (t.dataset.id && t.closest(".prv-page")) {
      const m = V.marks.find(x => x.id === t.dataset.id); if (!m) return;
      if (V.tool === "erase") { if (prCan("remove", m, ctx()) && m.uid === myId()) commit(m, null); else toast("You can only erase your own marks."); return; }
      if (V.tool === "select" || t.classList.contains("prv-pin")) { e.stopPropagation(); pop(m, false); }
    }
  }
  function goTo(id){
    const m = V.marks.find(x => x.id === id); if (!m) return;
    const go = () => { const pg = V.pages.get(m.p); if (!pg) return; const at = m.r ? m.r[0][1] : m.a ? m.a[1] : 0; $("#prPages").scrollTo({top: pg.el.offsetTop + at * pg.el.clientHeight - 120, behavior: "smooth"}); setTimeout(() => pop(m, false), 350); };
    if (m.fid !== V.fid) { showFile(m.fid).then(() => setTimeout(go, 200)); } else go();
  }
  // the people chips: show or hide each one's marks
  function whoPaint(){
    const box = $("#prWho"); if (!box || !V) return;
    const ppl = people().filter(p => p.status !== "declined"), cnt = u => V.marks.filter(m => !m.del && m.uid === u).length;
    box.innerHTML = `<span class="mini">Marks by</span>` + ppl.map(p => `<button type="button" class="prv-whochip" data-who="${esc(p.user_id)}" aria-pressed="${!V.hide.has(p.user_id)}" style="--c:${colorFor(p.user_id)}"><span class="prv-av sm">${esc(initials(p.name))}</span>${esc(p.user_id === myId() ? "You" : p.name)}${p.status === "done" ? ` ${ico(IC.check)}` : ""}<i>${cnt(p.user_id)}</i></button>`).join("");
  }

  /* The side panel */
  function sidePaint(soft){
    const box = $("#prSide"); if (!box || !V) return;
    if (soft && V.side === "finish" && box.contains(document.activeElement)) { const n = $("#prCN"); if (n) n.textContent = String(prThreads(V.marks, []).length); return; }
    dlg.querySelectorAll(".prv-stabs [data-side]").forEach(b => b.setAttribute("aria-selected", String(b.dataset.side === V.side)));
    const r = V.r, threads = prThreads(V.marks.filter(m => !V.hide.has(m.uid)), r.files.map(f => f.id)), n = $("#prCN"); if (n) n.textContent = String(threads.length);
    if (V.side === "asked") {
      box.innerHTML = `<div class="prv-from">${av(r.owner_id, r.owner_name)}<div><b>${esc(r.mine ? "You asked" : (r.owner_name || "A friend") + " asked")}</b><span class="mini">${esc([KIND_WORD[r.kind], dueText(r.due), ago(r.created_at)].filter(Boolean).join(" · "))}</span></div></div>
        ${r.ask ? `<blockquote class="prv-ask">${esc(r.ask)}</blockquote>` : `<p class="mini">No note. Mark up anything that stands out.</p>`}
        ${r.focus.length ? `<p class="lh" style="margin:10px 0 4px">A word on</p><div class="prv-focus">${r.focus.map(f => `<span class="prv-chip on">${esc(f)}</span>`).join("")}</div>` : ""}
        <p class="lh" style="margin:12px 0 4px">Files</p><ul class="prv-files">${r.files.map(f => `<li>${esc(f.name)}${f.role === "main" ? "" : ' <span class="mini">(extra)</span>'}</li>`).join("")}</ul>
        <p class="mini">${r.open_marks ? "Everyone reviewing sees each other's marks." : r.mine ? "Each reviewer sees only their own marks and your replies." : "Only " + esc(r.owner_name || "the writer") + " sees your marks."}</p>
        ${r.mine ? `<div class="prv-side-acts"><button type="button" class="btn small" data-pr="close-rv">${r.status === "closed" ? "Reopen Review" : "Close Review"}</button></div>` : ""}`;
      return;
    }
    if (V.side === "comments") {
      const tags = [...new Set(threads.map(t => t.mark.tag).filter(Boolean))];
      const list = threads.filter(t => !V.filter || t.mark.tag === V.filter);
      const open = list.filter(t => !t.mark.res).length;
      box.innerHTML = `${tags.length ? `<div class="prv-filters">${tags.map(t => `<button type="button" class="prv-chip${V.filter === t ? " on" : ""}" data-filter="${esc(t)}">${esc(t)}</button>`).join("")}</div>` : ""}
        ${list.length ? `<p class="mini" style="margin:0 0 6px">${plural(list.length, "comment")}${open < list.length ? `, ${open} open` : ""}. Tap one to go to it.</p><ol class="prv-thr">${list.map(t => { const m = t.mark, f = fileOf(m.fid);
          const lead = m.cm || (m.k === "stamp" ? PR_STAMPS[m.st][0] : m.k === "text" ? `“${m.tx}”` : "");
          return `<li class="${m.res ? "res" : ""}"><button type="button" class="prv-thr-b" data-goto="${esc(m.id)}"><span class="prv-av" style="--c:${colorFor(m.uid)}">${t.n}</span><span class="prv-thr-t"><span class="mini">${esc(nameFor(m.uid))} · ${r.files.length > 1 && f ? esc(f.name.slice(0, 24)) + ", " : ""}p. ${m.p}${m.tag ? " · " + esc(m.tag) : ""}${m.res ? " · Done" : ""}</span><span>${esc(lead)}</span>${t.replies.length ? `<span class="mini prv-thr-r">${plural(t.replies.length, "reply")}: ${esc(t.replies[t.replies.length - 1].cm || "")}</span>` : ""}</span></button></li>`; }).join("")}</ol>`
          : `<p class="prv-none">${r.mine ? "No comments yet. They show up here as your friends add them." : "No comments yet. Pick Comment, then tap the page where you want to say something."}</p>`}`;
      return;
    }
    // Finish (a reviewer) or Reviews (the writer)
    if (r.mine) {
      const done = r.people.filter(p => p.status === "done"), tally = prTally(r.people, r.focus);
      const bar = t => { const tot = t.work + t.okay + t.strong; return tot ? `<span class="prv-tally" aria-label="${t.strong} strong, ${t.okay} okay, ${t.work} needs work">${["strong", "okay", "work"].map(k => t[k] ? `<span data-r="${k}" style="flex:${t[k]}">${t[k]}</span>` : "").join("")}</span>` : `<span class="mini">No ratings yet</span>`; };
      box.innerHTML = `${r.focus.length ? `<p class="lh" style="margin:0 0 6px">How it landed</p><ul class="prv-tallies">${r.focus.map(f => `<li><span>${esc(f)}</span>${bar(tally[f])}</li>`).join("")}</ul><p class="mini prv-key"><span data-r="strong"></span>Strong <span data-r="okay"></span>Okay <span data-r="work"></span>Needs Work</p>` : ""}
        <p class="lh" style="margin:12px 0 6px">Reviews (${done.length} of ${r.people.filter(p => p.status !== "declined").length})</p>
        ${r.people.map(p => `<div class="prv-rv" style="--c:${colorFor(p.user_id)}"><div class="prv-rv-h"><span class="prv-av">${esc(initials(p.name))}</span><b>${esc(p.name)}</b><span class="mini">${esc(statusWord(p.status))}${p.sent_at ? " · " + esc(ago(p.sent_at)) : ""}</span></div>
          ${p.status === "done" ? `${Object.keys(p.ratings || {}).length ? `<div class="prv-rates">${Object.entries(p.ratings).map(([k, v]) => `<span class="prv-rate" data-r="${esc(v)}">${esc(k)}: ${esc(PR_RATE[v] || v)}</span>`).join("")}</div>` : ""}
            ${p.works ? `<p class="prv-rv-p"><b>What works</b>${esc(p.works)}</p>` : ""}${p.improve ? `<p class="prv-rv-p"><b>What to improve</b>${esc(p.improve)}</p>` : ""}` : `<p class="mini" style="margin:4px 0 0">${p.status === "declined" ? "They can't review it this time." : "Their marks show on the pages as they add them."}</p>`}</div>`).join("")}`;
      return;
    }
    const meP = r.people.find(p => p.user_id === myId()) || {}, mineN = V.marks.filter(m => !m.del && m.uid === myId()).length, rt = Object.assign({}, meP.ratings || {}, V.rt || {});
    V.rt = rt;
    box.innerHTML = `${meP.status === "done" ? `<p class="prv-sent">${ico(IC.check)} You sent your review${meP.sent_at ? " " + esc(ago(meP.sent_at)) : ""}. You can still change it.</p>` : `<p class="mini" style="margin:0">You've made ${plural(mineN, "mark")}. When you're done, give a word on each thing ${esc(r.owner_name || "they")} asked about and send it.</p>`}
      ${r.focus.map(f => `<div class="prv-rateq" role="radiogroup" aria-label="${esc(f)}"><span>${esc(f)}</span><span class="prv-seg3">${Object.entries(PR_RATE).map(([k, l]) => `<button type="button" data-rate="${esc(f)}" data-v="${k}" role="radio" aria-checked="${rt[f] === k}" class="prv-r" data-r="${k}">${l}</button>`).join("")}</span></div>`).join("")}
      <label class="f"><span class="lh">What works</span><textarea id="prWorks" rows="3" maxlength="4000" placeholder="The strongest parts, and why">${esc(meP.works || "")}</textarea></label>
      <label class="f"><span class="lh">What to improve</span><textarea id="prImprove" rows="4" maxlength="4000" placeholder="The one or two changes that would help most">${esc(meP.improve || "")}</textarea></label>
      <p class="mini" id="prSubMsg" role="status" style="margin:0"></p>
      <div class="prv-side-acts"><button type="button" class="btn primary" data-pr="submit"${r.status === "open" ? "" : " disabled"}>${ico(IC.send)}${meP.status === "done" ? "Update Review" : "Send Review"}</button></div>`;
    box.querySelectorAll("[data-rate]").forEach(b => b.addEventListener("click", () => { V.rt[b.dataset.rate] = b.dataset.v; box.querySelectorAll(`[data-rate="${CSS.escape(b.dataset.rate)}"]`).forEach(x => x.setAttribute("aria-checked", String(x === b))); }));
  }
  async function submit(){
    if (!V) return; const my = V, works = ($("#prWorks") || {}).value || "", improve = ($("#prImprove") || {}).value || "", msg = $("#prSubMsg");
    const missingR = my.r.focus.filter(f => !my.rt[f]);
    if (missingR.length) { if (msg) { msg.textContent = `Give a word on ${missingR.join(", ")} first.`; msg.classList.add("bad"); } return; }
    if (!works.trim() && !improve.trim() && !my.marks.some(m => !m.del && m.uid === myId())) { if (msg) { msg.textContent = "Add a mark or write a line first."; msg.classList.add("bad"); } return; }
    try {
      await rpc("submit_peer_review", {p_review: my.r.id, p_ratings: my.rt, p_works: works, p_improve: improve});
      const p = my.r.people.find(x => x.user_id === myId()); if (p) Object.assign(p, {status: "done", ratings: Object.assign({}, my.rt), works, improve, sent_at: new Date().toISOString()});
      toast(`Sent to ${my.r.owner_name || "your friend"}. Thanks for the feedback!`, null, null, {done: true});
      whoPaint(); sidePaint();
    } catch (e) { if (msg) { msg.textContent = e.message; msg.classList.add("bad"); } }
  }
  async function closeRv(){
    const r = V.r, close = r.status !== "closed";
    try { await rpc("close_peer_review", {p_review: r.id, p_close: close}); r.status = close ? "closed" : "open"; sidePaint(); toast(close ? "Closed. Reviewers can still see it, but can't add marks." : "Reopened."); } catch (e) { toast(e.message, null, null, {error: true}); }
  }

  /* Using the feedback: to-dos, and a marked-up PDF */
  function todos(){
    if (!V) return; const r = V.r, list = prTodos(V.marks, r, r.files.map(f => f.id));
    if (!list.length) { toast("No open comments to turn into to-dos."); return; }
    const src = Object.values(state.files).find(f => f.name === (r.files[0] || {}).name), cid = src ? src.courseId || "" : "", due = r.due || "";
    openSheet(`<form class="sheet prv-sheet">${head("Make To-Dos")}<div class="sheet-body"><p class="mini" style="margin:0">Each open comment becomes a to-do${cid && courseOf(cid) ? ` in ${esc(courseLabel(courseOf(cid)))}` : ""}. Untick any you'll skip.</p>
      <ul class="prv-todo">${list.map((t, i) => `<li><label><input type="checkbox" name="t" value="${i}" checked><span>${esc(t.title)}<span class="mini">${esc(t.notes)}</span></span></label></li>`).join("")}</ul></div>
      <div class="sheet-foot"><button type="button" class="btn" data-act="close">Cancel</button><span class="spacer"></span><button type="submit" class="btn primary" data-submit>Add To-Dos</button></div></form>`, fd => {
      const pick = fd.getAll("t").map(Number).map(i => list[i]).filter(Boolean); if (!pick.length) return;
      const changes = pick.map(t => { const x = newTask({title: t.title, type: "Assignment", courseId: cid, due: due && due >= todayISO() ? due : "", notes: t.notes}); return {kind: "task", id: x.id, after: x}; });
      applyChanges(changes, `Added ${plural(changes.length, "to-do")} from the review`);
      setTimeout(() => openReview(r.id), 50);
    });
  }
  async function exportPdf(){
    if (!V) return; const f = fileOf(V.fid), d = V.docs.get(V.fid);
    if (!f || !d || d.kind !== "pdf") { toast("Downloading with marks works for PDFs. Open the PDF's tab first."); return; }
    toast("Making the marked-up PDF…");
    try {
      const L = window.SBPDE && SBPDE.lib && SBPDE.lib.loadLib ? await SBPDE.lib.loadLib() : window.PDFLib; if (!L) throw new Error("no pdf-lib");
      const doc = await L.PDFDocument.load(d.bytes, {ignoreEncryption: true}), font = await doc.embedFont(L.StandardFonts.Helvetica), bold = await doc.embedFont(L.StandardFonts.HelveticaBold);
      const rgb = hex => { const v = parseInt(String(hex).slice(1), 16); return L.rgb((v >> 16 & 255) / 255, (v >> 8 & 255) / 255, (v & 255) / 255); };
      const threads = prThreads(V.marks.filter(m => m.fid === f.id && !V.hide.has(m.uid)), [f.id]), num = new Map(threads.map(t => [t.mark.id, t.n]));
      V.marks.filter(m => !m.del && !m.re && m.fid === f.id && !V.hide.has(m.uid)).forEach(m => {
        if (m.p > doc.getPageCount()) return; const pg = doc.getPage(m.p - 1);
        const {width: W, height: H} = pg.getSize(), X = x => x * W, Y = y => H - y * H, c = rgb(PR_COLORS[m.c] || colorFor(m.uid));
        if (m.k === "hl") m.r.forEach(r => pg.drawRectangle({x: X(r[0]), y: Y(r[1] + r[3]), width: r[2] * W, height: r[3] * H, color: c, opacity: 0.32}));
        else if (m.k === "ul" || m.k === "so") m.r.forEach(r => { const y = m.k === "ul" ? Y(r[1] + r[3]) : Y(r[1] + r[3] / 2); pg.drawLine({start: {x: X(r[0]), y}, end: {x: X(r[0] + r[2]), y}, thickness: 1.4, color: c}); });
        else if (m.k === "box") m.r.forEach(r => pg.drawRectangle({x: X(r[0]), y: Y(r[1] + r[3]), width: r[2] * W, height: r[3] * H, borderColor: c, borderWidth: 1.5}));
        else if (m.k === "arrow") { const [a, b, x2, y2] = m.a, ang = Math.atan2(Y(y2) - Y(b), X(x2) - X(a)); pg.drawLine({start: {x: X(a), y: Y(b)}, end: {x: X(x2), y: Y(y2)}, thickness: 1.8, color: c}); [-0.45, 0.45].forEach(o => pg.drawLine({start: {x: X(x2), y: Y(y2)}, end: {x: X(x2) - 9 * Math.cos(ang + o), y: Y(y2) - 9 * Math.sin(ang + o)}, thickness: 1.8, color: c})); }
        else if (m.k === "ink") { const pts = prDecode(m.d); for (let i = 1; i < pts.length; i++) pg.drawLine({start: {x: X(pts[i - 1][0]), y: Y(pts[i - 1][1])}, end: {x: X(pts[i][0]), y: Y(pts[i][1])}, thickness: m.w * 0.5, color: c}); }
        else if (m.k === "text") pg.drawText(prPdfSafe(m.tx), {x: X(m.r[0][0]), y: Y(m.r[0][1]) - 11, size: 11, font, color: c, maxWidth: W - X(m.r[0][0]) - 10, lineHeight: 13});
        else if (m.k === "stamp") { const t = prPdfSafe(PR_STAMPS[m.st][1]), w = bold.widthOfTextAtSize(t, 11) + 10; pg.drawRectangle({x: X(m.r[0][0]) - 4, y: Y(m.r[0][1]) - 15, width: w, height: 17, borderColor: c, borderWidth: 1.2}); pg.drawText(t, {x: X(m.r[0][0]) + 1, y: Y(m.r[0][1]) - 11, size: 11, font: bold, color: c}); }
        if (num.has(m.id)) { const at = m.r ? [m.r[0][0] + (m.k === "note" || m.k === "text" || m.k === "stamp" ? 0 : m.r[0][2]), m.r[0][1]] : m.a ? [m.a[2], m.a[3]] : (prDecode(m.d).slice(-1)[0] || [0, 0]); pg.drawCircle({x: X(at[0]), y: Y(at[1]), size: 7, color: rgb(colorFor(m.uid))}); const s = String(num.get(m.id)); pg.drawText(s, {x: X(at[0]) - bold.widthOfTextAtSize(s, 8) / 2, y: Y(at[1]) - 3, size: 8, font: bold, color: L.rgb(1, 1, 1)}); }
      });
      // the comments, listed at the end
      let page = doc.addPage([612, 792]), y = 740;
      const line = (t, o) => { const size = (o && o.size) || 10, fnt = (o && o.bold) ? bold : font, words = prPdfSafe(t).split(/\s+/), lines = []; let cur = "";
        words.forEach(w => { const nx = cur ? cur + " " + w : w; if (fnt.widthOfTextAtSize(nx, size) > 512 - ((o && o.ind) || 0)) { lines.push(cur); cur = w; } else cur = nx; }); if (cur) lines.push(cur);
        lines.forEach(l => { if (y < 60) { page = doc.addPage([612, 792]); y = 740; } page.drawText(l, {x: 50 + ((o && o.ind) || 0), y, size, font: fnt, color: (o && o.color) || L.rgb(0.1, 0.1, 0.12)}); y -= size + 4; }); };
      line(`Feedback on ${V.r.title}`, {size: 16, bold: true}); y -= 6;
      V.r.people.filter(p => p.status === "done").forEach(p => { line(p.name, {bold: true, size: 11}); Object.entries(p.ratings || {}).forEach(([k, v]) => line(`${k}: ${PR_RATE[v] || v}`, {ind: 12})); if (p.works) line("What works: " + p.works, {ind: 12}); if (p.improve) line("What to improve: " + p.improve, {ind: 12}); y -= 6; });
      line("Comments", {size: 13, bold: true}); y -= 2;
      threads.forEach(t => { const m = t.mark; line(`${t.n}. Page ${m.p}, ${nameFor(m.uid)}${m.tag ? " (" + m.tag + ")" : ""}${m.res ? " - Done" : ""}: ${m.cm || (m.k === "stamp" ? PR_STAMPS[m.st][1] : m.tx || "")}`); t.replies.forEach(x => line(`${nameFor(x.uid)}: ${x.cm || ""}`, {ind: 16, color: L.rgb(0.35, 0.35, 0.4)})); y -= 3; });
      const out = await doc.save();
      saveBlob(f.name.replace(/\.pdf$/i, "") + " (feedback).pdf", out, "application/pdf");
    } catch (e) { console.warn("peer review pdf", e); toast("Couldn't make the PDF. Try again.", null, null, {error: true}); }
  }

  // keys: Escape closes the comment card, Delete removes the selected mark of mine, Ctrl+Z undoes
  document.addEventListener("keydown", e => {
    if (!V || !dlg.open || !dlg.querySelector(".prv-ws") || /^(INPUT|TEXTAREA|SELECT)$/.test((e.target || {}).tagName || "")) return;
    if (e.key === "Escape" && V.popM) { e.preventDefault(); closePop(); return; }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") { e.preventDefault(); undo(e.shiftKey); return; }
    if ((e.key === "Delete" || e.key === "Backspace") && V.sel) { const m = V.marks.find(x => x.id === V.sel); if (m && prCan("remove", m, ctx())) { e.preventDefault(); closePop(); commit(m, null); } }
  }, true);
  let rz = 0; window.addEventListener("resize", () => { if (!V) return; clearTimeout(rz); rz = setTimeout(layout, 250); });

  hook("boot", () => setTimeout(check, 3200));
  document.addEventListener("visibilitychange", () => { if (!document.hidden && Date.now() - S.at > 20000) check(); });
  setInterval(() => { if (!document.hidden && !V && Date.now() - S.at > 90000) check(); }, 30000);
  hook("act", (act, el) => {
    if (act === "prv-hub") { hub(); return true; }
    if (act === "prv-ask") { ask(el && el.dataset.id || ""); return true; }
    if (act === "prv-open") { openReview(el.dataset.id); return true; }
    return false;
  });
  hook("render", () => { if (S.rows.length) requestAnimationFrame(paintBadge); });
  SBPEER = window.SBPEER = {
    hub, ask, openReview, check, load, canSend, waiting,
    // Files: the Peer Review button, and the row menu's item
    filesBtn: () => typeof inPreview === "function" && inPreview() ? "" : `<button type="button" class="btn small prv-files-btn" data-act="prv-hub">${ico(IC.review)}Peer Review</button>`,
    fileItem: f => canSend(f) && !(typeof inPreview === "function" && inPreview()) ? `<button type="button" class="btn" role="menuitem" data-act="prv-ask" data-id="${esc(f.id)}">${ico(IC.review)}Ask Friends to Review</button>` : "",
    T: Object.assign({S, V: () => V, refresh}, PR)
  };
})();
