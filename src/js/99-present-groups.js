/* ===== module: 99-present-groups.js ===== */
/* Presentation practice with a study group or a group project (99-present.js does the practicing).
   - Share With a Group: the presentation goes to the group (group_items, kind "pres"), with its plan and a speaker for each
     slide, chosen from the group's members. In a Pro group the slides go too (the group's own uploads); otherwise each member
     adds their own copy of the same slides, and gets the plan and speakers from the group.
   - Everyone sees the team's progress: each member's latest practice of their own section against their target ("presrun").
   - Rehearse Together: one person leads a live rehearsal ("preslive", with a secret only the group can read) and the others
     follow on their own devices; the run goes into everyone's history.
   - Today's Plan suggests practicing before a linked task is due; a task's
     sheet offers its presentation. */
(() => {
  const PS = window.SBPRESENT; if (!PS || !PS.px) return;
  const X = PS.px;
  const G = () => (window.SBGROUPS && SBGROUPS.share) || null;
  const online = () => { try { const g = G(); return !!(g && g.online()); } catch (e) { return false; } };
  const cli = () => G().cli();
  const me = () => { try { return G().myId(); } catch (e) { return ""; } };
  const q = async p => { const r = await p; if (r && r.error) throw r.error; return r ? r.data : null; };
  const str = (v, n) => String(v == null ? "" : v).slice(0, n);
  const SP_COLORS = ["#7A4FD6", "#E07A2E", "#1E9E74", "#2F6FE4", "#D9467A", "#B8860B"];
  const okColor = c => /^#[0-9A-F]{6}$/i.test(String(c || "")) ? c : "";
  const b64u = u8 => btoa(String.fromCharCode.apply(null, Array.from(u8))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  const ago = t => { const m = Math.round((Date.now() - t) / 60000); return m < 2 ? "just now" : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} d ago`; };

  /* ---------- what the groups hold: their presentations, each member's progress, live rehearsals ---------- */
  const C = {at: 0, busy: null, groups: [], items: [], sig: ""};
  const pres = () => C.items.filter(i => i.kind === "pres" && i.data && typeof i.data === "object");
  const runsOf = iid => C.items.filter(i => i.kind === "presrun" && i.ref_id === iid);
  const LIVE_MS = 3 * 3600000;
  const liveOf = iid => C.items.filter(i => i.kind === "preslive" && i.ref_id === iid && i.data && !i.data.ended && Date.now() - (Number(i.data.at) || 0) < LIVE_MS).sort((a, b) => (b.data.at || 0) - (a.data.at || 0))[0] || null;
  const gname = gid => (C.groups.find(g => g.id === gid) || {}).name || "your group";
  const localOf = iid => X.all().find(p => p.share && p.share.iid === iid);
  async function load(force){
    if (!online()) return false;
    if (C.busy) return C.busy;
    if (!force && Date.now() - C.at < 20000) return false;
    C.busy = (async () => {
      try {
        C.groups = (await q(cli().from("study_groups").select("id,name,kind"))) || [];
        if (!C.groups.length) { C.items = []; return; }
        C.items = ((await q(cli().from("group_items").select("id,group_id,user_id,author_name,kind,ref_id,title,data,updated_at,created_at").in("kind", ["pres", "presrun", "preslive"]).order("updated_at", {ascending: false}).limit(600))) || []).filter(i => C.groups.some(g => g.id === i.group_id));
        syncLinked();
      } catch (e) { C.err = /check constraint|kind_check/i.test(String(e && e.message)) ? "Group presentations need the newest supabase-groups.sql on the server." : ""; }
      finally { C.at = Date.now(); }
    })();
    try { await C.busy; } finally { C.busy = null; }
    const sig = C.items.map(i => i.id + i.updated_at).join("|");
    const changed = sig !== C.sig; C.sig = sig;
    if (changed) { X.rerenderList(); X.refreshReady(); }
    fillSecs();   // always: the group's Shared tab says "Loading…" until the first load ends, even when it found nothing
    return changed;
  }
  // a linked copy follows the group's plan, speakers and name. Anyone in the group can change the plan (sbg_pres_plan), so the
  // person who shared it follows the others' changes too; the slides themselves are still theirs.
  function syncLinked(){
    let any = false;
    X.all().forEach(p => {
      const s = p.share; if (!s) return;
      const it = pres().find(i => i.id === s.iid); if (!it) return;
      const ver = String(it.updated_at || ""); if (!ver || ver === s.ver) return;
      if (s.own) { const d = it.data || {}; planOf(p, d); }
      else applyItem(p, it);
      s.ver = ver; any = true;
      // the practice screen is open on it (not started): it shows who presents each slide now
      const S = X.stage(); if (S && S.p === p && !S.started) X.refreshPlan(true);
    });
    if (any) X.save();
  }
  // the plan alone (the target, the speakers and who presents each slide), for the copy that shared it
  function planOf(p, d){
    const n = p.slides;
    if (d.plan && typeof d.plan === "object") { const T = Number(d.plan.target); if (T >= 30 && T <= 7200) p.target = Math.round(T); p.split = d.plan.split === "notes" ? "notes" : d.plan.split === "custom" ? "custom" : "even"; p.custom = Array.isArray(d.plan.custom) && d.plan.custom.length === n ? d.plan.custom.map(x => Math.max(5, Math.min(1800, Math.round(Number(x) || 60)))) : null; if (p.split === "custom" && !p.custom) p.split = "even"; }
    const sp = (Array.isArray(d.sp) ? d.sp : []).slice(0, 6).map((x, k) => ({id: str(x.id, 60), name: str(x.name, 40) || "Speaker " + (k + 1), c: okColor(x.c) || SP_COLORS[k % 6]})).filter(x => x.id);
    const by = (Array.isArray(d.by) ? d.by : []).slice(0, n).map(x => str(x, 60));
    if (sp.length && by.length === n) p.group = {on: true, sp, by: by.map(id => sp.some(s2 => s2.id === id) ? id : sp[0].id)};
  }
  function applyItem(p, it){
    const d = it.data, n = p.slides;
    p.name = str(d.name || it.title, 120) || p.name;
    if (d.plan && typeof d.plan === "object") {
      const T = Number(d.plan.target); if (T >= 30 && T <= 7200) p.target = Math.round(T);
      p.split = d.plan.split === "notes" ? "notes" : d.plan.split === "custom" ? "custom" : "even";
      p.custom = Array.isArray(d.plan.custom) && d.plan.custom.length === n ? d.plan.custom.map(x => Math.max(5, Math.min(1800, Math.round(Number(x) || 60)))) : null;
      if (p.split === "custom" && !p.custom) p.split = "even";
    }
    const sp = (Array.isArray(d.sp) ? d.sp : []).slice(0, 6).map((x, k) => ({id: str(x.id, 60), name: str(x.name, 40) || "Speaker " + (k + 1), c: okColor(x.c) || SP_COLORS[k % 6]})).filter(x => x.id);
    if (sp.length) {
      const by = (Array.isArray(d.by) ? d.by : []).slice(0, n).map(x => str(x, 60)).map(id => sp.some(s => s.id === id) ? id : sp[0].id);
      p.group = {on: true, sp, by: by.length === n ? by : null};
      if (!p.group.by) X.splitEvenly(p);
    }
    if (d.due && /^\d{4}-\d{2}-\d{2}$/.test(d.due)) p.due = d.due;
    if (Array.isArray(d.steps) && d.steps.length === n) p.steps = d.steps.map(x => Math.max(0, Math.min(60, Math.round(Number(x) || 0))));
    if (d.vids && typeof d.vids === "object") p.vids = cleanVids(d.vids);
    if (!p.taskId && d.taskTitle) { const t = tasksArr().find(x => x.status !== "done" && String(x.title).trim().toLowerCase() === String(d.taskTitle).trim().toLowerCase()); if (t) { if (PS.relink) PS.relink(p.id, t.id); else p.taskId = t.id; } }   // (a claimed free talk isn't moved: SBPRESENT.relink)
  }
  const itemData = p => {
    const c = courseOf(p.courseId), t = p.taskId && state.tasks[p.taskId], g = X.grp(p);
    return {v: 1, name: p.name, title: p.title || "", slides: p.slides, kind: p.kind, path: (p.share && p.share.path) || "", notes: p.kind === "pdf" && Array.isArray(p.notesArr) ? p.notesArr.map(x => str(x, 3000)) : null,
      plan: {target: p.target, split: p.split || "even", custom: Array.isArray(p.custom) ? p.custom : null}, sp: g ? g.sp : [], by: g ? (g.by || []) : [],
      due: (t && t.due) || p.due || "", taskTitle: t ? str(t.title, 200) : "", course: c ? {code: str(c.code, 40), name: str(c.name, 120)} : null, secret: (p.share && p.share.secret) || "",
      steps: Array.isArray(p.steps) ? p.steps.slice(0, 500) : null, pages: Array.isArray(p.pages) ? p.pages.slice(0, 500) : null, vids: cleanVids(p.vids)};
  };

  /* ---------- Share With a Group ---------- */
  let SH = null;
  async function shareSheet(pid, gid0){
    const p = X.byId(pid); if (!p) return;
    if (!online()) { toast("Sign in to share with a study group or group project.", null, window.SBGUEST && SBGUEST.signUp ? {label: "Sign In", fn: () => SBGUEST.signUp()} : undefined); return; }
    SH = {pid, gid: "", members: [], picked: new Set(), busy: "", err: "", file: true, size: 0, vsize: 0};
    try { const b = await X.get("deck:" + p.id); SH.size = b ? b.byteLength : 0; if (b && p.kind === "pptx") SH.vsize = await mediaBytes(b); } catch (e) {}
    openSheet(`<div class="sheet">${head("Share With a Group")}<div class="sheet-body"><p class="mini" role="status">Loading your groups…</p></div></div>`);
    // closed: nothing still loading opens it again (while it's sharing, what went wrong still shows)
    const S0 = SH; dlg.addEventListener("close", () => { if (SH === S0 && !S0.busy) SH = null; }, {once: true});
    try { C.groups = (await q(cli().from("study_groups").select("id,name,kind"))) || []; } catch (e) { SH.err = "Couldn't load your groups. Check your connection."; }
    if (!SH || SH.pid !== pid) return;
    SH.gid = (gid0 && C.groups.find(g => g.id === gid0) ? gid0 : "") || (C.groups.find(g => g.kind === "project") || C.groups[0] || {}).id || "";
    await pickGroup(SH.gid);
  }
  async function pickGroup(gid){
    const S = SH; if (!S) return; S.gid = gid; S.members = [];
    if (gid) { try { await G().loadMembers(gid); } catch (e) {}
      if (SH !== S || S.gid !== gid) return;   // another group was picked meanwhile, or the sheet was closed
      S.members = (G().members(gid) || []).slice(0, 30); S.picked = new Set(S.members.slice(0, 6).map(m => m.id)); }
    drawShare();
  }
  function drawShare(){
    const S = SH; if (!S) return; const p = X.byId(S.pid); if (!p) return;
    if (!C.groups.length) {
      openSheet(`<div class="sheet">${head("Share With a Group")}<div class="sheet-body"><p style="margin:0">${S.err ? esc(S.err) : "Join or start a study group or a group project first. Then everyone in it can practice their part, see the team's progress and rehearse together."}</p></div>
        <div class="sheet-foot"><span class="spacer"></span><button type="button" class="btn" data-act="close">Not Now</button><button type="button" class="btn primary" data-act="prg-groups">Groups</button></div></div>`);
      return;
    }
    const av = m => { let h = ""; try { h = G().avatar(S.gid, m.id, m.name); } catch (e) {} return h ? `<span class="prg-face">${h}</span>` : `<span class="prg-av" style="--c:${esc(okColor(m.color) || "#7A8494")}">${esc((m.name || "?").charAt(0).toUpperCase())}</span>`; };
    openSheet(`<form class="sheet prg-sheet">${head("Share With a Group")}<div class="sheet-body">
      <p style="margin:0">Everyone in the group gets “${esc(p.name)}” with its plan, and each speaker gets their own slides and target. You'll all see each other's progress and can rehearse together.</p>
      <label class="f">Group<select id="prgGroup">${C.groups.map(g => `<option value="${esc(g.id)}" ${g.id === S.gid ? "selected" : ""}>${esc(g.name)}${g.kind === "project" ? " (group project)" : ""}</option>`).join("")}</select></label>
      <fieldset class="prg-spk"><legend>Speakers <span class="hint">up to 6, in the order they present</span></legend>
        ${S.members.length ? S.members.map(m => `<label class="mi-check prg-m">${av(m)}<input type="checkbox" value="${esc(m.id)}" ${S.picked.has(m.id) ? "checked" : ""}> ${esc(m.id === me() ? (m.name || "You") + " (you)" : m.name || "A member")}</label>`).join("") : `<p class="mini">Loading members…</p>`}
      </fieldset>
      <p class="mini" style="margin:0">The slides are split evenly between the speakers to start with. Change who presents which slide in the Plan. ${p.taskId && state.tasks[p.taskId] ? `It's for “${esc(state.tasks[p.taskId].title)}”, due ${esc(fmtShort(state.tasks[p.taskId].due))}.` : ""}</p>
      ${S.size ? `<label class="mi-check prg-file"><input type="checkbox" id="prgFile" ${S.file ? "checked" : ""}> <span>Share the slides too <b>(${esc(mb(S.size - S.vsize))})</b>: they count in your own file storage.${S.vsize ? ` Their videos stay on your device (they'd take ${esc(mb(S.vsize))}): everyone else gets each video's length, and can skip it.` : ""}</span></label>` : ""}
      <p class="mini" style="margin:0">${S.file && S.size ? "Members open the slides straight away." : "Each member adds their own copy of the same slides."} Recordings are never shared.</p>
      ${S.err ? `<p class="pr-err">${esc(S.err)}</p>` : ""}${S.busy ? `<p class="pr-busy"><span class="ai-spin" aria-hidden="true"></span>${esc(S.busy)}</p>` : ""}</div>
      <div class="sheet-foot"><span class="spacer"></span><button type="button" class="btn" data-act="close">Cancel</button><button type="button" class="btn primary" data-act="prg-share-go" ${S.busy ? "disabled" : ""}>Share</button></div></form>`);
    const sel = dlg.querySelector("#prgGroup"); if (sel) sel.addEventListener("change", () => pickGroup(sel.value));
    const fl = dlg.querySelector("#prgFile"); if (fl) fl.addEventListener("change", () => { S.file = fl.checked; drawShare(); });
    dlg.querySelectorAll(".prg-spk input").forEach(cb => cb.addEventListener("change", () => { if (cb.checked) { if (S.picked.size >= 6) { cb.checked = false; toast("Up to 6 speakers."); return; } S.picked.add(cb.value); } else S.picked.delete(cb.value); }));
  }
  async function shareGo(){
    const S = SH; if (!S || S.busy) return; const p = X.byId(S.pid); if (!p || !S.gid) return;
    const chosen = S.members.filter(m => S.picked.has(m.id));
    if (!chosen.length) { S.err = "Pick at least one speaker."; drawShare(); return; }
    S.busy = "Sharing…"; S.err = ""; drawShare();
    const ext = p.kind === "pdf" ? "pdf" : "pptx", type = p.kind === "pdf" ? "application/pdf" : "application/vnd.openxmlformats-officedocument.presentationml.presentation";
    let path = "", note = "";
    if (S.file) try {
      let bytes = await X.get("deck:" + p.id);
      if (bytes && p.kind === "pptx" && S.vsize) { S.busy = "Leaving out the videos…"; drawShare(); const sl = await slimPptx(bytes); if (sl && sl.byteLength < bytes.byteLength) bytes = sl; }
      if (bytes && bytes.byteLength > 50 * 1048576) throw new Error("SB_TOO_BIG");
      if (bytes && cli().storage) {
        S.busy = `Uploading the slides (${mb(bytes.byteLength)})…`; drawShare();
        const pth = `${me()}/g/${S.gid}/pres-${p.id}.${ext}`;
        const {error} = await cli().storage.from(SB_BUCKET).upload(pth, new Blob([bytes], {type}), {contentType: type, upsert: true});
        if (error) throw error; path = pth;
      }
    } catch (e) { const m = String((e && e.message) || e); note = /SB_STORAGE_LIMIT/.test(m) ? "Your file storage is full, so the slides weren't shared: each member adds their own copy." : /SB_TOO_BIG/.test(m) ? "The slides are over 50 MB, so each member adds their own copy." : /SB_GROUP_PRO/.test(m) ? "Sharing slides with this group needs the newest supabase-plans.sql on the server, so each member adds their own copy." : /SB_GROUP_STORAGE/.test(m) ? "The group's uploads are full (2 GB), so each member adds their own copy of the slides." : "The slides couldn't be uploaded, so each member adds their own copy."; }
    const sp = chosen.slice(0, 6).map((m, k) => ({id: m.id, name: str(m.name || (m.id === me() ? "You" : "Member"), 40), c: okColor(m.color) || SP_COLORS[k % 6]}));
    const was = {share: p.share || null, group: p.group};   // a group it's shared with already keeps it if this doesn't work
    p.group = {on: true, sp, by: null}; X.splitEvenly(p);
    const secret = b64u(crypto.getRandomValues(new Uint8Array(18)));
    p.share = {gid: S.gid, gname: gname(S.gid), iid: "", own: true, path, secret, ver: ""};
    try {
      const row = await q(cli().from("group_items").insert({group_id: S.gid, kind: "pres", ref_id: p.id, title: str(p.name, 300) || "Presentation", data: itemData(p)}).select().single());
      p.share.iid = row.id; p.share.ver = String(row.updated_at || ""); C.items.unshift(row);
    } catch (e) {
      p.share = was.share; p.group = was.group; S.busy = "";
      S.err = /check constraint|kind_check/i.test(String(e && e.message)) ? "Group presentations need the newest supabase-groups.sql on the server." : String((e && e.message) || "Couldn't share it. Try again.").replace(/^SB_[A-Z_]+:\s*/, "").slice(0, 200);
      drawShare(); return;
    }
    X.save(); SH = null; if (dlg.open) dlg.close();
    toast(`Shared with ${gname(S.gid)}.${note ? " " + note : ""}`);
    X.refreshReady(); X.rerenderList();
  }
  // videos, as the group gets them: lengths and where they are (never anyone's file)
  function cleanVids(v){
    const out = {}; let n = 0;
    Object.keys(v || {}).forEach(k => { if (!/^\d{1,3}$/.test(k)) return; const list = (Array.isArray(v[k]) ? v[k] : []).slice(0, 6).map(x => ({id: str(x.id, 40) || uid(), kind: /^(file|link|manual)$/.test(x.kind) ? x.kind : "manual", dur: Math.max(0, Math.min(7200, Math.round(Number(x.dur) || 0))), spid: /^\d{1,9}$/.test(String(x.spid || "")) ? String(x.spid) : "", path: /^ppt\/media\/[\w.\-]{1,120}$/.test(String(x.path || "")) ? x.path : "", url: /^https:\/\//i.test(String(x.url || "")) ? str(x.url, 500) : "", name: str(x.name, 80), audio: !!x.audio, play: !!x.play, pg: Number.isInteger(x.pg) ? x.pg : undefined})); if (list.length && n++ < 200) out[k] = list; });
    return out;
  }
  // the owner's plan changes reach the group (a moment after the last one)
  const upT = {};   // by presentation, so changing another one doesn't stop this one's going out
  // anyone else's plan changes (who presents which slide, the target) reach the group too, through sbg_pres_plan (only the plan
  // changes: the slides, notes and name stay the sharer's)
  hook("pr-plan-changed", p => {
    if (!p || !p.share || !p.share.iid || !online()) return;
    clearTimeout(upT[p.id]); upT[p.id] = setTimeout(async () => {
      try {
        if (p.share.own) { const row = await q(cli().from("group_items").update({title: str(p.name, 300) || "Presentation", data: itemData(p)}).eq("id", p.share.iid).select().single()); if (row) { p.share.ver = String(row.updated_at || ""); const k = C.items.findIndex(i => i.id === row.id); if (k >= 0) C.items[k] = row; X.save(); } return; }
        const d = itemData(p), it0 = C.items.find(i => i.id === p.share.iid), cur = it0 && it0.data;
        if (cur && JSON.stringify([cur.plan, cur.sp, cur.by]) === JSON.stringify([d.plan, d.sp, d.by])) return;   // nothing of the plan changed
        const at = await q(cli().rpc("sbg_pres_plan", {p_item: p.share.iid, p_plan: d.plan, p_sp: d.sp, p_by: d.by}));
        if (at) { p.share.ver = String(at); const it = C.items.find(i => i.id === p.share.iid); if (it) { it.data = Object.assign({}, it.data, {plan: d.plan, sp: d.sp, by: d.by}); it.updated_at = String(at); } X.save(); }
      } catch (e) { if (/sbg_pres_plan|function|schema cache/i.test(String(e && e.message))) toast("Only the person who shared this presentation can change its speakers until the server is updated."); }
    }, 1500);
  });
  // (the newest plan first, but a slow connection never keeps the slides from opening)
  hook("pr-open", p => { if (p && p.share && online()) return Promise.race([load(true).catch(() => {}), new Promise(r => setTimeout(r, 4000))]); });
  // its slides aren't on this device any more (the browser cleared them): the group's copy again
  hook("pr-bytes", async p => {
    if (!p || !p.share || !online()) return null;
    const it = pres().find(i => i.id === p.share.iid), path = (it && it.data.path) || p.share.path; if (!path) return null;
    try { return new Uint8Array(await (await sbDownload(path, cli())).arrayBuffer()); } catch (e) { return null; }
  });

  // a PowerPoint's video and sound files (they can be big); the slides shared without them
  const MEDIA_RX = /^ppt\/media\/[^/]+\.(mp4|m4v|mov|webm|ogv|mpg|mpeg|wmv|avi|mkv|mp3|m4a|wav|wma|aac|ogg)$/i;
  const mb = n => n >= 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`;
  async function mediaBytes(u8){
    const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength); let eocd = -1;
    for (let i = u8.length - 22; i >= Math.max(0, u8.length - 65557); i--) if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
    if (eocd < 0) return 0;
    let p = dv.getUint32(eocd + 16, true), sum = 0; const n = dv.getUint16(eocd + 10, true), dec = new TextDecoder();
    for (let k = 0; k < n && p + 46 <= u8.length; k++) {
      if (dv.getUint32(p, true) !== 0x02014b50) break;
      const cs = dv.getUint32(p + 20, true), nl = dv.getUint16(p + 28, true), xl = dv.getUint16(p + 30, true), cl = dv.getUint16(p + 32, true);
      if (MEDIA_RX.test(dec.decode(u8.subarray(p + 46, p + 46 + nl)))) sum += cs;
      p += 46 + nl + xl + cl;
    }
    return sum;
  }
  async function slimPptx(u8){
    try {
      let cut = 0; const all = await unzipBytes(new Blob([u8]), n => { if (MEDIA_RX.test(n)) { cut++; return false; } return true; }, {max: 100 * 1048576});
      if (!cut) return null;
      return new Uint8Array(await (await TB.zipBlob(Object.keys(all).map(name => ({name, data: all[name]})))).arrayBuffer());
    } catch (e) { return null; }
  }

  /* ---------- adding a group's presentation ---------- */
  const ADDING = new Map();   // being added now: a second tap waits for the same copy
  function addFromGroup(iid, then){
    if (ADDING.has(iid)) return ADDING.get(iid);
    const a = addNow(iid, then).finally(() => ADDING.delete(iid)); ADDING.set(iid, a); return a;
  }
  async function addNow(iid, then){
    const it = pres().find(i => i.id === iid); if (!it) { toast("That presentation isn't in your groups any more."); return null; }
    const have = localOf(iid); if (have) { if (then) then(have); return have; }
    const d = it.data, matchC = G() && G().matchCourse ? G().matchCourse(d.course) : "";
    const link = {iid, gid: it.group_id, gname: gname(it.group_id), title: str(d.name || it.title, 120), plan: d.plan, kind: d.kind, path: d.path, then};
    if (d.path) {
      toast("Getting the slides…");
      try {
        const blob = await sbDownload(d.path, cli()), bytes = new Uint8Array(await blob.arrayBuffer());
        const p = await X.createFrom(bytes, d.kind === "pdf" ? "pdf" : "pptx", {name: link.title, courseId: matchC || "", pages: Array.isArray(d.pages) ? d.pages : null}, Array.isArray(d.notes) ? d.notes : null);
        linkTo(p, it); X.save(); X.rerenderList(); fillSecs(); toast(`Added ${p.name}`);   // (the group's card says Practice at once, not Add until its next refresh)
        if (then) then(p);
        return p;
      } catch (e) { toast("Couldn't get the group's slides. Add your own copy instead."); }
    }
    X.newSheet(matchC || "", {link});
    return null;
  }
  function linkTo(p, it){
    p.share = {gid: it.group_id, gname: gname(it.group_id), iid: it.id, own: it.user_id === me(), path: (it.data && it.data.path) || "", secret: str(it.data && it.data.secret, 60), ver: ""};
    if (p.slides !== Number(it.data.slides) && Number(it.data.slides)) toast(`Your copy has ${p.slides} slides and the group's has ${it.data.slides}, so some slide times may not line up.`);
    applyItem(p, it); p.share.ver = String(it.updated_at || "");
  }
  hook("pr-linked", (p, link) => { const it = pres().find(i => i.id === link.iid); if (!it) return; linkTo(p, it); X.save(); if (link.then) setTimeout(() => link.then(p), 0); });

  /* ---------- each member's progress ---------- */
  function mine(p, run){
    const g = X.grp(p), my = g && g.sp.find(s => s.id === me());
    const idx = run.times.map((_, i) => i).filter(i => (!run.sec || (i >= run.sec[0] && i <= run.sec[1])) && (!my || ((g.by || [])[i] || g.sp[0].id) === my.id));
    return {t: idx.reduce((a, i) => a + run.times[i], 0), b: idx.reduce((a, i) => a + run.budgets[i], 0), n: idx.length};
  }
  hook("pr-finish", async (p, run) => {
    if (!p || !p.share || !p.share.iid || !online()) return;
    const m = mine(p, run); if (!m.n) return;   // practicing only someone else's slides leaves your own result as it is
    const data = {v: 1, t: Math.round(m.t), b: Math.round(m.b), n: m.n, total: run.total, target: run.target, full: !run.sec, live: !!run.live, at: run.at};
    try {
      const old = runsOf(p.share.iid).find(i => i.user_id === me());
      const row = old ? await q(cli().from("group_items").update({data, title: str(p.name, 300) || "Presentation"}).eq("id", old.id).select().single())
        : await q(cli().from("group_items").insert({group_id: p.share.gid, kind: "presrun", ref_id: p.share.iid, title: str(p.name, 300) || "Presentation", data}).select().single());
      if (row) { C.items = [row].concat(C.items.filter(i => i.id !== row.id)); }
    } catch (e) {}
  });
  /* ---------- Rehearse Together recordings: each device shares the recording it made with the group, so everyone can play back
     every slide in its own speaker's voice. Stored in the uploader's own folder for the group (<uid>/g/<gid>/), which every member
     can read, as rec-<presentation>-<run start>: the audio, then a little JSON (its start in the rehearsal and the transcript). ---------- */
  const recBase = (uidx, gid, iid, at) => `${uidx}/g/${gid}/rec-${iid}-${Math.round(Number(at) || 0)}`;
  hook("pr-finish", async (p, run) => {
    if (!run || !run.live || !run.audio || !p || !p.share || !p.share.iid || !p.share.gid || !online() || !me()) return;
    try {
      const c = cli(); if (!c || !c.storage) return;
      const blob = await X.get("audio:" + run.id); if (!blob || blob.size > 60 * 1048576) return;
      const ro = Math.max(0, Math.round(Number(run.recOff) || 0)), off = ro + Math.max(0, Math.round(Number(run.aOff) || 0)), type = blob.type || run.mime || "audio/webm", base = recBase(me(), p.share.gid, p.share.iid, run.at);
      // off: where the audio starts in the rehearsal's time; the transcript in the rehearsal's time too (this device's run times
      // start when its recording did, recOff; a phone's recording starts a moment into that, aOff)
      const meta = {v: 1, off, mime: type, tr: (run.tr || []).slice(0, 4000).map(t => ({t: Math.round(Number(t.t) + ro), e: Math.round(Number(t.e) + ro), s: str(t.s, 400)}))};
      let r = await c.storage.from(SB_BUCKET).upload(base + ".audio", blob, {contentType: type, upsert: true}); if (r.error) throw r.error;
      r = await c.storage.from(SB_BUCKET).upload(base + ".json", new Blob([JSON.stringify(meta)], {type: "application/json"}), {contentType: "application/json", upsert: true}); if (r.error) throw r.error;
      run.shared = true; X.save();
    } catch (e) {
      const m = String((e && e.message) || e);
      if (/SB_STORAGE_LIMIT|SB_GROUP_STORAGE/.test(m)) toast("Your recording wasn't shared with the group: there's no room left in your storage. It's still on this device.");
    }
  });
  // deleting the run from your history takes your shared recording of it away from the group too
  hook("pr-run-del", (p, run) => {
    if (!run || !run.shared || !p || !p.share || !p.share.gid || !p.share.iid || !online() || !me()) return;
    const base = recBase(me(), p.share.gid, p.share.iid, run.at);
    try { cli().storage.from(SB_BUCKET).remove([base + ".audio", base + ".json"]).catch(() => {}); } catch (e) {}
  });
  // everyone else's shared recordings of a run (99-present.js plays each slide from its speaker's)
  const clipCache = new Map();
  hook("pr-clips", async (p, run) => {
    if (!run || !run.live || !run.sp || !p || !p.share || !p.share.gid || !p.share.iid || !online()) return [];
    const c = cli(); if (!c || !c.storage) return [];
    const ids = [...new Set(run.sp.sp.map(x => x.id).concat(run.ledId ? [run.ledId] : []))].filter(id => id && id !== me());
    const out = await Promise.all(ids.map(async id => {
      const base = recBase(id, p.share.gid, p.share.iid, run.at);
      if (clipCache.has(base)) return clipCache.get(base);
      try {
        const j = await c.storage.from(SB_BUCKET).download(base + ".json"); if (j.error || !j.data) return null;
        const meta = JSON.parse(await j.data.text());
        const a = await c.storage.from(SB_BUCKET).download(base + ".audio"); if (a.error || !a.data) return null;
        const clip = {id, off: Math.max(0, Number(meta.off) || 0), tr: Array.isArray(meta.tr) ? meta.tr.slice(0, 4000) : [], blob: a.data};
        if (clipCache.size > 12) clipCache.delete(clipCache.keys().next().value);
        clipCache.set(base, clip); return clip;
      } catch (e) { return null; }
    }));
    return out.filter(Boolean);
  });
  function teamRows(p, gid){
    const iid = p.share ? p.share.iid : "", g = X.grp(p); if (!g) return [];
    const runs = runsOf(iid), live = liveOf(iid);
    return g.sp.map(s => {
      const r = runs.find(x => x.user_id === s.id), d = r && r.data, ok = d && d.b ? d.t <= d.b * 1.1 + 3000 : false;
      return {s, d, ok, txt: d ? `${X.fmt(d.t)} of ${X.fmt(d.b)} · ${ago(Number(d.at) || Date.parse(r.updated_at))}${d.live ? " · together" : ""}` : "Not practiced yet", live};
    });
  }
  /* ---------- speakers from the group: members who joined later, and Add a Speaker ---------- */
  // the group's members who aren't presenting yet (the list is asked for again now and then: people join)
  const memAsked = {};
  function freshMembers(gid){ if (!gid || !online() || Date.now() - (memAsked[gid] || 0) < 30000) return; memAsked[gid] = Date.now(); G().loadMembers(gid, true).then(ch => { if (ch) { X.refreshReady(); X.refreshPlan(true); if (X.review()) X.rerenderReview && X.rerenderReview(); } }).catch(() => {}); }
  function nonSpeakers(p){
    const gid = p.share && p.share.gid; if (!gid) return [];
    let ms = []; try { ms = G().members(gid) || []; } catch (e) {}
    const g = X.grp(p), ids = new Set(g ? g.sp.map(s => s.id) : []);
    return ms.filter(m => m && m.id && !ids.has(m.id));
  }
  const freeColor = g => SP_COLORS.find(c => !g.sp.some(s => s.c === c)) || SP_COLORS[g.sp.length % 6];
  function addSpeaker(p, m){
    p.group = p.group && p.group.sp ? p.group : {on: true, sp: [], by: null}; const g = p.group; g.on = true;
    if (g.sp.length >= 6) { toast("Up to 6 speakers."); return; }
    g.sp.push(m ? {id: m.id, name: str(m.name || "Member", 40), c: okColor(m.color) && !g.sp.some(s => s.c === m.color) ? m.color : freeColor(g)} : {id: uid(), name: "Speaker " + (g.sp.length + 1), c: freeColor(g)});
    X.splitEvenly(p); X.save(); X.refreshPlan(); X.refreshReady();
    toast(m ? `${str(m.name || "They", 40)} is a speaker now. The slides were split evenly again: change them in the Plan.` : "Added a speaker. Name them in the Plan.");
  }
  // Add a Speaker, on a presentation shared with a group: someone in the group, or an extra speaker who isn't
  hook("pr-sp-add", p => {
    if (!p || !p.share || !p.share.gid || !online()) return false;
    (async () => {
      try { await G().loadMembers(p.share.gid, true); memAsked[p.share.gid] = Date.now(); } catch (e) {}
      const list = nonSpeakers(p), gname = p.share.gname || gname0(p.share.gid);
      const av = m => { let h = ""; try { h = G().avatar(p.share.gid, m.id, m.name); } catch (e) {} return h ? `<span class="prg-face">${h}</span>` : `<span class="prg-av" style="--c:${esc(okColor(m.color) || "#7A8494")}">${esc((m.name || "?").charAt(0).toUpperCase())}</span>`; };
      openSheet(`<div class="sheet">${head("Add a Speaker")}<div class="sheet-body">
        ${list.length ? `<p class="mini" style="margin:0">From ${esc(gname)}:</p><div class="prg-pick">${list.map(m => `<button type="button" class="prg-pick-i prg-pick-m" data-act="prg-sp-mem" data-id="${esc(m.id)}" data-pid="${esc(p.id)}">${av(m)}<span><b>${esc(m.id === me() ? (m.name || "You") + " (you)" : m.name || "A member")}</b><span class="mini">Gets their slides and target, and their practice shows in the team</span></span></button>`).join("")}</div>`
          : `<p class="mini" style="margin:0">Everyone in ${esc(gname)} is already a speaker.</p>`}
        <button type="button" class="prg-pick-i" data-act="prg-sp-extra" data-pid="${esc(p.id)}"><b>An Extra Speaker</b><span class="mini">Someone who isn't in the group, like a guest. You name them.</span></button>
        </div><div class="sheet-foot"><span class="spacer"></span><button type="button" class="btn" data-act="close">Cancel</button></div></div>`);
    })();
    return true;
  });
  const gname0 = gid => (C.groups.find(g => g.id === gid) || {}).name || "the group";
  function teamHtml(p, compact){
    if (p && p.share) freshMembers(p.share.gid);
    const rows = teamRows(p); if (!rows.length) return "";
    const gid = p.share && p.share.gid, ready = rows.filter(r => r.ok).length;
    const av = s => { let h = ""; try { h = gid ? G().avatar(gid, s.id, s.name) : ""; } catch (e) {} return h ? `<span class="prg-face">${h}</span>` : `<span class="prg-av" style="--c:${esc(s.c)}">${esc((s.name || "?").charAt(0).toUpperCase())}</span>`; };
    return `<div class="prg-team${compact ? " sm" : ""}"><div class="prg-team-h"><b>The Team</b><span class="mini">${ready} of ${rows.length} on target</span></div>
      <ul>${rows.map(r => `<li style="--sp:${esc(r.s.c)}">${av(r.s)}<span class="prg-tn">${esc(r.s.id === me() ? r.s.name + " (you)" : r.s.name)}</span><span class="prg-tt ${r.d ? (r.ok ? "ok" : "warn") : "none"}">${r.d ? (r.ok ? "✓ " : "") : ""}${esc(r.txt)}</span></li>`).join("")}
      ${nonSpeakers(p).slice(0, 8).map(m => `<li class="prg-ns" style="--sp:transparent">${av({id: m.id, name: m.name || "?", c: okColor(m.color) || "#7A8494"})}<span class="prg-tn">${esc(m.id === me() ? (m.name || "You") + " (you)" : m.name || "A member")}</span>${p.share && p.share.own && !compact ? "" : `<span class="prg-tt none">Not presenting yet</span>`}${p.share && p.share.own ? `<button type="button" class="btn small prg-ns-add" data-act="prg-sp-mem" data-id="${esc(m.id)}" data-pid="${esc(p.id)}">Add as Speaker</button>` : ""}</li>`).join("")}</ul></div>`;
  }

  /* ---------- in presentation practice: the Ready card, the review, the cards and the list ---------- */
  hook("pr-ready-extra", (p, S) => {
    if (!p) return "";
    if (!p.share) return online() ? `<button type="button" class="btn small pr-plan-btn" data-act="prg-share" data-id="${esc(p.id)}">${X.IC.users} Share With a Group or Project</button>` : "";
    load().catch(() => {});
    const live = liveOf(p.share.iid), mineLive = live && live.user_id === me();
    const owner = p.share.own ? "" : `<p class="mini pr-card-note">Shared in ${esc(p.share.gname || gname(p.share.gid))}. The plan and speakers come from the group.</p>`;
    const btn = S && S.lv ? `<p class="mini pr-card-note">${X.IC.users} Rehearsing together: everyone in the group can join now.</p>`
      : live && !mineLive ? `<button type="button" class="btn small pr-plan-btn prg-joinbtn pr-hero" data-act="prg-join" data-id="${esc(live.id)}">Join ${esc(live.author_name || "the group")}'s Live Rehearsal</button>`
      : `<button type="button" class="btn small pr-plan-btn pr-hero" data-act="prg-live" data-id="${esc(p.id)}">${X.IC.users} Rehearse Together</button>`;
    return owner + teamHtml(p, true) + btn;
  });
  hook("pr-review-extra", p => p && p.share ? teamHtml(p) : "");
  hook("pr-card-badge", p => {
    if (!p || !p.share) return "";
    const live = liveOf(p.share.iid);
    const t = (live ? "Live rehearsal now in " : "Shared with ") + (p.share.gname || gname(p.share.gid));
    return `<span class="prg-badge prg-cbadge${live ? " live" : ""}" title="${esc(t)}">${X.IC.users}<span class="sr">${esc(t)}</span></span>`;
  });
  hook("pr-list-extra", () => {
    if (!online()) return "";
    load().catch(() => {});
    const lives = pres().map(it => ({it, live: liveOf(it.id)})).filter(x => x.live && x.live.user_id !== me());
    const fresh = pres().filter(it => !localOf(it.id) && it.user_id !== me());
    if (!lives.length && !fresh.length) return C.err ? `<p class="mini pr-err">${esc(C.err)}</p>` : "";
    return `${lives.map(x => `<div class="prg-livebar" role="status"><span class="prg-dot" aria-hidden="true"></span><span><b>${esc(x.live.author_name || "Someone")}</b> is leading a live rehearsal of <b>${esc(x.it.title)}</b> in ${esc(gname(x.it.group_id))}</span><button type="button" class="btn small primary" data-act="prg-join" data-id="${esc(x.live.id)}">Join</button></div>`).join("")}
      ${fresh.length ? `<section class="prg-new"><h3 class="fsec">From Your Groups</h3><div class="prg-new-list">${fresh.map(it => `<div class="prg-new-i"><span class="prg-new-t"><b>${esc(it.title)}</b><span class="mini">${esc(gname(it.group_id))} · shared by ${esc(it.author_name || "a member")} · ${Number(it.data.slides) || "?"} slides${(it.data.sp || []).length ? ` · ${(it.data.sp || []).length} speakers` : ""}${it.data.due ? ` · due ${esc(fmtShort(it.data.due))}` : ""}</span></span><button type="button" class="btn small primary" data-act="prg-add" data-id="${esc(it.id)}">${it.data.path ? "Add" : "Add My Copy"}</button></div>`).join("")}</div></section>` : ""}`;
  });

  /* ---------- live rehearsals ---------- */
  async function liveStart(pid){
    const p = X.byId(pid); if (!p || !p.share) return;
    const S = X.stage(); if (!S || S.p.id !== pid || S.started) return;
    let secret = p.share.secret;
    if (!secret) { const it = pres().find(i => i.id === p.share.iid); secret = it && it.data && it.data.secret; }
    if (!secret) { toast("This shared presentation is from an older version. Share it again to rehearse together."); return; }
    // everyone in the group presents: members who aren't speakers yet are added (up to 6), and the slides split evenly between them
    try {
      await G().loadMembers(p.share.gid, true);
      const add = nonSpeakers(p).slice(0, Math.max(0, 6 - ((X.grp(p) || {sp: []}).sp.length)));
      if (add.length) {
        p.group = p.group && p.group.sp ? p.group : {on: true, sp: [], by: null}; p.group.on = true;
        if (!p.group.sp.length) p.group.sp.push({id: me(), name: str((G().myName && G().myName()) || "Me", 40), c: SP_COLORS[0]});
        add.forEach(m => { const g = p.group; if (g.sp.length < 6 && !g.sp.some(s => s.id === m.id)) g.sp.push({id: m.id, name: str(m.name || "Member", 40), c: okColor(m.color) && !g.sp.some(s => s.c === m.color) ? m.color : freeColor(g)}); });
        X.splitEvenly(p); X.save(); X.refreshPlan(); X.refreshReady();
        toast(`${add.map(m => str(m.name || "Member", 40).split(" ")[0]).join(", ")} ${add.length === 1 ? "is" : "are"} presenting too: the slides were split evenly. Change them in the Plan.`);
      }
    } catch (e) {}
    let row = null;
    try { row = await q(cli().from("group_items").insert({group_id: p.share.gid, kind: "preslive", ref_id: p.share.iid, title: str(p.name, 300) || "Presentation", data: {v: 1, at: Date.now(), ended: false}}).select().single()); C.items.unshift(row); }
    catch (e) { toast(/check constraint|kind_check/i.test(String(e && e.message)) ? "Rehearsing together needs the newest supabase-groups.sql on the server." : "Couldn't start the rehearsal. Check your connection."); return; }
    await X.liveHost(secret, {liveId: row.id});
    toast(`Everyone in ${p.share.gname || "the group"} can join now. Press play when you're all ready.`);
  }
  hook("pr-live-end", async (p, meta) => {
    if (!meta || !meta.liveId || !online()) return;
    try { await q(cli().from("group_items").update({data: {v: 1, at: Date.now(), ended: true}}).eq("id", meta.liveId)); const it = C.items.find(i => i.id === meta.liveId); if (it) it.data = {v: 1, ended: true}; } catch (e) {}
  });
  async function join(liveId){
    await load(true).catch(() => {});
    const lv = C.items.find(i => i.id === liveId && i.kind === "preslive");
    if (!lv || !lv.data || lv.data.ended) { toast("That rehearsal has ended."); return; }
    const it = pres().find(i => i.id === lv.ref_id); if (!it) return;
    const go = p => { const secret = (p.share && p.share.secret) || (it.data && it.data.secret); if (!secret) { toast("This presentation needs to be shared again to rehearse together."); return; } X.follow(p.id, secret, lv.author_name || ""); };
    const have = localOf(it.id);
    if (have) { go(have); return; }
    const p = await addFromGroup(it.id, go);
    if (!p && !it.data.path) toast("Add your copy of the slides, then you'll join the rehearsal.");
  }

  /* ---------- a group project's Shared tab: its presentations, beside Whiteboards and Concept Maps ---------- */
  const isProject = g => !!g && (g.kind === "project" || (C.groups.find(x => x.id === g.id) || {}).kind === "project");
  hook("grp-boards", g => {
    if (!g || !g.id || !isProject(g)) return "";
    load().catch(() => {});
    return `<section class="card grp-sec prg-gsec" data-prg="${esc(g.id)}"><div class="grp-wbs-head"><h3 class="fsec">Presentations</h3><button type="button" class="btn small" data-act="prg-share-pick" data-id="${esc(g.id)}">Share a Presentation</button></div>
      <p class="mini" style="margin:0 0 10px">Presentations shared here come with their plan and speakers: add one to practice your part, see the team's progress and rehearse together.</p><div class="prg-gbody">${secBody(g.id)}</div></section>`;
  });
  function secBody(gid){
    if (!online()) return `<p class="empty mini">Sign in to share presentations with your group.</p>`;
    if (!C.at) return `<p class="empty mini" role="status">Loading the group's presentations…</p>`;
    if (C.err && !pres().length) return `<p class="empty mini">${esc(C.err)}</p>`;
    const list = pres().filter(it => it.group_id === gid);
    if (!list.length) return `<p class="empty mini">No presentations here yet. Share one, and everyone in the group gets its plan and speakers, can practice their part and rehearse together.</p>`;
    return `<div class="rv-grid pr-grid prg-ggrid">${list.map(it => {
      const p = localOf(it.id), live = liveOf(it.id), d = it.data || {}, sp = Array.isArray(d.sp) ? d.sp : [], n = Math.max(1, Number(d.slides) || 1);
      const cid = G() && G().matchCourse ? G().matchCourse(d.course) : "", c = cid ? courseOf(cid) : null;
      const runOf = s2 => { const r = runsOf(it.id).find(x => x.user_id === s2.id); return r && r.data; };
      const okOf = rd => !!(rd && rd.b && rd.t <= rd.b * 1.1 + 3000);
      const ready = sp.filter(s2 => okOf(runOf(s2))).length;
      // the strip: who presents each slide, in their colour (faded until they've practiced)
      const by = Array.isArray(d.by) ? d.by : [], strip = Array.from({length: Math.min(n, 40)}, (_, i) => { const s2 = sp.find(x => x.id === by[i]) || sp[0]; return s2 ? `<i style="background:${esc(okColor(s2.c) || "#7A8494")};opacity:${runOf(s2) ? 1 : .35}" title="${esc(s2.name)}"></i>` : "<i></i>"; }).join("");
      const prog = sp.map(s2 => { const rd = runOf(s2), ok = okOf(rd);
        return `<span class="prg-chip ${rd ? (ok ? "ok" : "warn") : ""}" style="--sp:${esc(okColor(s2.c) || "#7A8494")}" title="${esc(rd ? `${s2.name}: ${X.fmt(rd.t)} of ${X.fmt(rd.b)}` : `${s2.name}: not practiced yet`)}"><i></i>${esc(str(s2.name, 16))}${rd ? (ok ? " ✓" : " " + X.fmt(rd.t)) : ""}</span>`; }).join("");
      const go = live && live.user_id !== me() ? {act: "prg-join", id: live.id, label: "Join Live"} : p ? {act: "pr-practice", id: p.id, label: "Practice"} : {act: "prg-add", id: it.id, label: d.path ? "Add" : "Add My Copy"};
      const meta = [`target ${X.fmt((Number(d.plan && d.plan.target) || 0) * 1000)}`, d.due ? `due ${fmtShort(d.due)}` : "", it.user_id === me() ? "shared by you" : `shared by ${it.author_name || "a member"}`].filter(Boolean).join(" · ");
      const nm = esc(it.title || "Presentation");
      return `<article class="rv-card rv-pres prg-gcard" style="--c:${esc(colorOf(cid || ""))}">
        <button class="rv-peek pr-peek" data-act="${go.act}" data-id="${esc(go.id)}" aria-label="${esc(go.label)}: ${nm}">
          <span class="pr-scr" aria-hidden="true"><span class="pr-rod"></span><span class="pr-pane"><b>${esc(d.title || it.title || "")}</b><i></i><i></i></span></span>
          ${sp.length ? `<span class="pr-tl" aria-hidden="true">${strip}</span>` : ""}
          <span class="rv-chip"><span class="fc-ic" aria-hidden="true">${c ? courseRingHtml(c) : GENERAL_ICON}</span>${esc(c ? courseLabel(c) : "General")}</span>
          <span class="rv-count">${n} slide${n === 1 ? "" : "s"}</span>
          ${live ? `<span class="prg-badge prg-cbadge live" title="Live rehearsal now">${X.IC.users}<span class="sr">Live rehearsal now</span></span>` : ""}
          ${sp.length ? `<span class="rv-stamp pr-stamp${ready === sp.length ? " good" : ""}" aria-hidden="true" title="${ready} of ${sp.length} on target">${ready}/${sp.length}</span>` : ""}
        </button>
        <div class="rv-foot"><button class="rv-info" data-act="${go.act}" data-id="${esc(go.id)}"><b class="rv-title">${nm}</b></button>
          ${prog ? `<span class="prg-chips">${prog}</span>` : ""}
          <div class="rv-row"><span class="mini rv-sub">${esc(meta)}</span><div class="rv-cacts"><button class="btn small primary rv-go" data-act="${go.act}" data-id="${esc(go.id)}">${esc(go.label)}</button></div></div></div>
      </article>`;
    }).join("")}</div>`;
  }
  const courseColorOf = d => { const id = G() && G().matchCourse ? G().matchCourse(d.course) : ""; return colorOf(id || ""); };
  function fillSecs(){ document.querySelectorAll(".prg-gsec[data-prg]").forEach(el => { const b = el.querySelector(".prg-gbody"); if (!b) return; const h = secBody(el.dataset.prg); if (b.innerHTML !== h) b.innerHTML = h; }); }
  // Share a Presentation, from the group: pick one of yours
  function sharePick(gid){
    const mine = X.all().slice().sort((a, b) => (b.updated || 0) - (a.updated || 0));
    if (!mine.length) { toast("Add a presentation first (Review, Presentations), then share it here."); return; }
    const gn = (C.groups.find(g => g.id === gid) || {}).name || "the group";
    openSheet(`<div class="sheet">${head("Share a Presentation")}<div class="sheet-body"><p class="mini" style="margin:0">Pick one of yours to share with ${esc(gn)}.</p>
      <div class="prg-pick">${mine.map(p => { const here = p.share && p.share.gid === gid; return `<button type="button" class="prg-pick-i" data-act="${here ? "pr-practice" : "prg-share-to"}" data-id="${esc(p.id)}" data-g="${esc(gid)}"><b>${esc(p.name)}</b><span class="mini">${p.slides} slides · target ${X.fmt(p.target * 1000)}${here ? " · already shared here" : p.share ? ` · shared with ${esc(p.share.gname || "another group")}` : ""}</span></button>`; }).join("")}</div></div>
      <div class="sheet-foot"><span class="spacer"></span><button type="button" class="btn" data-act="close">Cancel</button></div></div>`);
  }
  // the Shared tab: whatever has something shared goes on top (Whiteboards, Concept Maps, Presentations otherwise keep their order)
  const filled = sec => !!sec.querySelector(".wbg-card, .rv-card, .cm-mapcard");
  function orderShared(pane){
    const secs = [...pane.querySelectorAll(":scope > section.grp-sec")]; if (secs.length < 2) return;
    secs.forEach((x, i) => { if (!x.dataset.ord) x.dataset.ord = String(i); });
    const want = secs.slice().sort((a, b) => (filled(b) - filled(a)) || (Number(a.dataset.ord) - Number(b.dataset.ord)));
    if (want.every((x, i) => x === secs[i])) return;
    const anchor = secs[secs.length - 1].nextSibling;
    want.forEach(x => pane.insertBefore(x, anchor));
  }
  let ordQ = 0;
  new MutationObserver(() => { if (ordQ || ui.tab !== "groups") return; ordQ = requestAnimationFrame(() => { ordQ = 0; document.querySelectorAll('.grp-pane[data-pane="boards"]').forEach(orderShared); }); })
    .observe(document.body, {childList: true, subtree: true});

  /* ---------- Today's Plan and tasks ---------- */
  const dueOf = p => { const t = p.taskId && state.tasks[p.taskId]; return t && t.status !== "done" ? t.due : p.due || ""; };
  hook("pr-today", () => {
    const today = todayISO(), soon = addDays(today, 7);
    // a talk with a booked rehearsal still to do has its own Rehearse row in the plan (99-present.js)
    const booked = p => p.taskId && tasksArr().some(x => x.rehFor === p.taskId && x.status !== "done");
    const rows = X.all().map(p => ({p, due: dueOf(p)})).filter(x => x.due && x.due >= today && x.due <= soon && !booked(x.p)).filter(x => { const last = (x.p.runs || [])[0]; return !last || Date.now() - last.at > 36 * 3600000 || x.due <= addDays(today, 1); }).sort((a, b) => a.due.localeCompare(b.due)).slice(0, 3);
    return rows.map(({p, due}) => { const runs = (p.runs || []).filter(r => !r.sec), best = runs.length ? Math.min(...runs.map(r => r.total)) : null;
      return `<div class="pp-today-row prg-today"><span class="pp-today-t">${X.IC.present}<span>Rehearse <b>${esc(p.name)}</b>, due ${esc(due === today ? "today" : due === addDays(today, 1) ? "tomorrow" : fmtShort(due))}${best != null ? ` · best ${X.fmt(best)} of ${X.fmt(p.target * 1000)}` : " · not rehearsed yet"}</span></span><span class="pp-today-a"><button type="button" class="btn small primary" data-act="pr-practice" data-id="${esc(p.id)}">Rehearse</button></span></div>`; }).join("");
  });
  const PRES_RX = /present|talk|speech|pitch|slides|defen[cs]e|seminar|poster/i;
  hook("pr-task", t => {
    if (!t || !t.id) return "";
    const p = X.all().find(x => x.taskId === t.id);
    if (p) { const runs = (p.runs || []).filter(r => !r.sec), best = runs.length ? Math.min(...runs.map(r => r.total)) : null;
      return `<div class="pp-form prg-task"><div><b>Rehearse</b><span class="mini"> ${esc(p.name)} · ${best != null ? `best ${X.fmt(best)} of ${X.fmt(p.target * 1000)}` : "not practiced yet"}${p.share ? ` · shared with ${esc(p.share.gname || "your group")}` : ""}</span></div><button type="button" class="btn small primary" data-act="pr-practice" data-id="${esc(p.id)}">Rehearse</button></div>`; }
    if (t.status === "done" || !PRES_RX.test(t.title || "")) return "";
    return `<div class="pp-form prg-task"><div><b>Rehearse</b><span class="mini"> Add your slides to time yourself, slide by slide, before it's due.</span></div><button type="button" class="btn small" data-act="pr-rehearse" data-id="${esc(t.id)}">Rehearse It</button></div>`;
  });

  /* ---------- actions; refreshing while it matters ---------- */
  hook("act", (act, el, id) => {
    switch (act) {
      case "prg-share": shareSheet(id); return true;
      case "prg-share-pick": sharePick(id); return true;
      case "prg-sp-mem": { const p = X.byId(el.dataset.pid), m = p && nonSpeakers(p).find(x => x.id === id); if (dlg.open) dlg.close(); if (p && m) addSpeaker(p, m); return true; }
      case "prg-sp-extra": { const p = X.byId(el.dataset.pid); if (dlg.open) dlg.close(); if (p) addSpeaker(p, null); return true; }
      case "prg-share-to": shareSheet(id, el.dataset.g || ""); return true;
      case "prg-share-go": shareGo(); return true;
      case "prg-groups": if (dlg.open) dlg.close(); ui.tab = "groups"; render(); window.scrollTo(0, 0); return true;
      // added, it opens: the card said Add for up to 20 seconds more, and pressing it again did nothing
      case "prg-add": { const tab = ui.tab; addFromGroup(id, p => { if (ui.tab === tab && !dlg.open && !X.stage()) X.stageOpen(p.id); }); return true; }
      case "prg-live": liveStart(id); return true;
      case "prg-join": join(id); return true;
      case "prg-task-new": if (dlg.open) dlg.close(); X.newSheet("", {taskId: id}); return true;
    }
    return false;
  });
  /* ---------- someone starts a live rehearsal: everyone else in the group is asked to join, wherever they are in the app ---------- */
  const LVSEEN = "studyboard:prgLiveSeen";
  const seenLv = (() => { try { return new Set(JSON.parse(sessionStorage.getItem(LVSEEN) || "[]")); } catch (e) { return new Set(); } })();
  const keepSeen = () => { try { sessionStorage.setItem(LVSEEN, JSON.stringify([...seenLv].slice(-40))); } catch (e) {} };
  let inGroups = {at: 0, yes: null}, watching = false;
  async function hasGroups(){
    const k = window.SBGROUPS && SBGROUPS.known ? SBGROUPS.known() : null;
    if (k != null) return k > 0;
    if (C.at) return C.groups.length > 0;
    if (Date.now() - inGroups.at < 600000) return !!inGroups.yes;
    try { inGroups = {at: Date.now(), yes: ((await q(cli().from("study_groups").select("id").limit(1))) || []).length > 0}; } catch (e) { inGroups = {at: Date.now(), yes: false}; }
    return inGroups.yes;
  }
  async function liveWatch(){
    if (watching || document.hidden || !online()) return;
    const S = X.stage(); if (S && (S.lv || S.started)) return;   // rehearsing already, or practicing: not now
    watching = true;
    try {
      if (!(await hasGroups())) return;
      const rows = (await q(cli().from("group_items").select("id,group_id,user_id,author_name,kind,ref_id,title,data,updated_at,created_at").eq("kind", "preslive").gte("created_at", new Date(Date.now() - LIVE_MS).toISOString()).order("created_at", {ascending: false}).limit(5))) || [];
      rows.forEach(r => { const k = C.items.findIndex(i => i.id === r.id); if (k >= 0) C.items[k] = r; else C.items.unshift(r); });
      const lv = rows.find(r => r.user_id !== me() && r.data && !r.data.ended && Date.now() - (Number(r.data.at) || 0) < 20 * 60000 && !seenLv.has(r.id));
      if (!lv) return;
      seenLv.add(lv.id); keepSeen();
      livePop(lv);
    } catch (e) {} finally { watching = false; }
  }
  function livePop(lv){
    const old = document.getElementById("prgLivePop"); if (old) old.remove();
    const groups = (G() && G().groups ? G().groups() : []).concat(C.groups), gn = (groups.find(g => g.id === lv.group_id) || {}).name || "your group";
    const box = document.createElement("div"); box.id = "prgLivePop"; box.className = "prg-livepop"; box.setAttribute("role", "alertdialog"); box.setAttribute("aria-labelledby", "prgLivePopT");
    box.innerHTML = `<span class="prg-dot" aria-hidden="true"></span><div class="prg-lp-t"><b id="prgLivePopT">${esc(lv.author_name || "Someone")} started a live rehearsal</b><span class="mini">${esc(lv.title || "A presentation")} · ${esc(gn)}</span></div>
      <div class="prg-lp-a"><button type="button" class="btn small" data-lp="no">Not Now</button><button type="button" class="btn small primary" data-lp="go">Join</button></div>`;
    document.body.appendChild(box);
    try { if (navigator.vibrate) navigator.vibrate([60, 40, 60]); } catch (e) {}
    const close = () => { clearTimeout(box._t); box.remove(); };
    box.addEventListener("click", e => { const b = e.target.closest("[data-lp]"); if (!b) return; close(); if (b.dataset.lp === "go") join(lv.id); });
    box._t = setTimeout(close, 120000);
    setTimeout(() => { const b = box.querySelector('[data-lp="go"]'); if (b && !(document.activeElement && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName))) b.focus({preventScroll: true}); }, 50);
  }
  setInterval(liveWatch, 30000);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) setTimeout(liveWatch, 800); });
  setTimeout(liveWatch, 8000);

  if (window.__SB_TEST) PS._groups = {secBody, orderShared, load, items: () => C.items, slimPptx, mediaBytes, liveWatch, livePop};
  setInterval(() => {
    if (document.hidden || !online()) return;
    const onList = ui.tab === "flashcards" && ui.rvView === "present", onGroups = ui.tab === "groups" && !!document.querySelector(".prg-gsec"), ready = X.stage() && !X.stage().started && X.stage().p.share;
    if (onList || onGroups || ready) load(true).catch(() => {});
  }, 20000);
})();
