/* ===== module: 99-early.js ===== */
/* Founders and Early Supporters (PRO-PLANS-GUIDE.md, "Founders and Early Supporters") */
var SBEARLY = null;
(() => {
  const K = "studyboard:early", K_SEEN = "studyboard:earlySeen";
  const read = k => { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch (e) { return null; } };
  const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const S = () => state.settings || {};
  const uidNow = () => (typeof sbUser !== "undefined" && sbUser ? sbUser.id : null);
  const paywall = () => typeof PLAN !== "undefined" && !!PLAN && PLAN.paywall();
  const paid = () => typeof PLAN !== "undefined" && !!PLAN && PLAN.paywall() && PLAN.isPro();
  const dateStr = v => { const t = Date.parse(v || ""); return isNaN(t) ? "" : new Date(t).toLocaleDateString(undefined, {month: "short", day: "numeric", year: "numeric"}); };
  const errText = e => String((e && e.message) || "").replace(/^SB_\w+:\s*/, "").slice(0, 160);

  // The last answer, per account (so badges and kept themes work offline)
  let E = (() => { const c = read(K); return c && c.d && typeof c.d === "object" ? c : {uid: null, d: null, at: 0}; })();
  // (until the sign-in is back after a start, the account from last time stands in: its themes don't blink off and on)
  const who = () => { const u = uidNow(); if (u) return u; try { return typeof PLAN !== "undefined" && PLAN && PLAN.standIn ? PLAN.standIn() || null : null; } catch (e) { return null; } };
  const mine = () => (E.d && E.d.member && E.uid && E.uid === who()) ? E.d : null;
  const status = () => E.d || {on: false};
  // Honorary (studyboard_early_honor): the Founder and Early Supporter themes without a place, so no number, badge or codes
  const hon = () => !!(E.d && !E.d.member && E.d.honorary && E.uid && E.uid === who());
  const kind = () => { const d = mine(); return d ? (d.founder ? "founder" : "early") : null; };
  // (a theme of theirs: the one picked from a Founder's suggestions, or a Founder or Early Supporter theme; 20-packs.js keeps its pack)
  const keeps = id => { const d = mine(); if (!d) return hon() && !!(typeof FOUNDER_EXCLUSIVE !== "undefined" && FOUNDER_EXCLUSIVE[id]); const ex = typeof FOUNDER_EXCLUSIVE !== "undefined" ? FOUNDER_EXCLUSIVE[id] : ""; return (!!ex && has(ex)) || (Array.isArray(d.keep) && d.keep.includes(id)); };
  // The Founder and Early Supporter themes (20-scenes-maj-founders.js): "founder" is City of Gold's, the first 10 on Yearly;
  // "early" is Dragon's Peak's and Atlantis's, every Founder and Early Supporter
  const has = k => { const d = mine(); if (!d) return hon() && (k === "early" || k === "founder"); return k === "early" ? true : k === "founder" ? !!d.founder : false; };
  // The number in a theme's scene: a Founder's number (of 10) in all three, an Early Supporter's (of 100) in theirs
  const plaque = id => {
    const d = mine(), ex = typeof FOUNDER_EXCLUSIVE !== "undefined" ? FOUNDER_EXCLUSIVE[id] : "";
    if (ex && !d && hon()) return {kind: ex === "founder" ? "founder" : "early", no: "-"};   // "- of 10", "- of 100"
    if (!d || !ex) return null;
    if (d.founder && d.founderNumber) return {kind: "founder", no: d.founderNumber};
    if (ex === "early" && d.number) return {kind: "early", no: d.number};
    return null;
  };
  const ready = () => !!E.d && E.uid === uidNow();

  let loading = false, lastLoad = 0;
  async function load(force){
    if (loading || typeof sb === "undefined" || !sb || !sb.rpc) return;
    if (!force && Date.now() - lastLoad < 10 * 60000) return;
    if (typeof inPreview === "function" && inPreview()) return;
    loading = true; lastLoad = Date.now();
    const before = JSON.stringify([kind(), hon(), (mine() || {}).keep, status().foundersLeft, status().supportersLeft, (mine() || {}).codes, (mine() || {}).themes]);
    try {
      const uid = uidNow();
      const {data, error} = await sb.rpc(uid ? "studyboard_my_early" : "studyboard_early_status");
      if (error) {
        if (/could not find|does not exist|schema cache/i.test(String(error.message || "")) || error.code === "PGRST202") E = {uid, d: {on: false}, at: Date.now()};
        return;
      }
      E = {uid, d: data && typeof data === "object" ? data : {on: false}, at: Date.now()};
      write(K, E);
    } catch (e) { return; }
    finally { loading = false; }
    if (JSON.stringify([kind(), hon(), (mine() || {}).keep, status().foundersLeft, status().supportersLeft, (mine() || {}).codes, (mine() || {}).themes]) !== before) {
      fire("early-changed", kind());
      // (a theme with the number in it is drawn again with the right number: 20-scenes.js's sigOf)
      try { if (typeof applySkin === "function") applySkin(); } catch (e) {}
      try { if (typeof renderSkinArt === "function") renderSkinArt(); } catch (e) {}
      if (dlg.open && dlg.querySelector(".plan-sheet") && typeof PLAN !== "undefined" && PLAN) PLAN.openSheet("");
      scheduleRender();
    }
    welcome();
  }

  /* Pictures */
  const ROSETTE = (px = 30) => `<svg viewBox="0 0 24 24" width="${px}" height="${px}" aria-hidden="true"><path d="M8.2 15.5 6 23l3.4-1.6L11 24l1-7.6z" fill="#7C4DDB"/><path d="M15.8 15.5 18 23l-3.4-1.6L13 24l-1-7.6z" fill="#9B6BF0"/><path d="M12 .8l2 1.6 2.6-.4 1 2.4 2.4 1-.4 2.6 1.6 2-1.6 2 .4 2.6-2.4 1-1 2.4-2.6-.4-2 1.6-2-1.6-2.6.4-1-2.4-2.4-1 .4-2.6-1.6-2 1.6-2-.4-2.6 2.4-1 1-2.4 2.6.4z" fill="#F5B82E" stroke="#C98A0B" stroke-width=".8"/><circle cx="12" cy="10" r="5.6" fill="none" stroke="#FFF3CF" stroke-width=".9" opacity=".9"/><path d="M12 5.9l1.1 2.8 3 .2-2.3 1.9.7 2.9-2.5-1.6-2.5 1.6.7-2.9-2.3-1.9 3-.2z" fill="#fff"/></svg>`;
  const SEEDLING = (px = 28) => `<svg viewBox="0 0 24 24" width="${px}" height="${px}" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#1FA58F"/><path d="M12 19v-7" stroke="#fff" stroke-width="2" stroke-linecap="round"/><path d="M12 13c0-3.4-2.3-5.6-5.8-5.6 0 3.4 2.3 5.6 5.8 5.6z" fill="#D9FFF6"/><path d="M12 11.2c0-3 2-5 5.2-5 0 3-2 5-5.2 5z" fill="#fff"/></svg>`;
  const sw = (act, on, label) => `<button type="button" class="pro-sw" role="switch" aria-checked="${!!on}" data-act="${act}" aria-label="${esc(label)}"><i></i></button>`;

  /* Settings > Studyboard Pro */
  function themeLine(d){
    const t = Array.isArray(d.themes) ? d.themes : [];
    const picked = t.find(x => x.status === "picked");
    if (picked) {
      const live = picked.themeId && typeof SKINS !== "undefined" && SKINS.some(s => s.id === picked.themeId);
      return `<p class="mini" style="margin:0"><b>${esc(picked.name)}</b> was picked! ${live ? "It's in the Style Shop under Founder Themes, and it's yours to keep." : "It's being made now. When it's ready it appears in the Style Shop, and it's yours to keep, with or without Pro."}</p>`;
    }
    return `<p class="mini" style="margin:0">${t.length ? `You've suggested ${t.length} of 3. One will be built into Studyboard for every Pro user, and it's yours to keep, with or without Pro.` : "Suggest up to 3 themes. One will be built into Studyboard for every Pro user, and it's yours to keep, with or without Pro."}</p>`;
  }
  function codesHtml(d){
    const c = Array.isArray(d.codes) ? d.codes : [];
    if (!c.length) return "";
    const until = c.find(x => x.until) ? ` Each one works once, until ${esc(dateStr(c.find(x => x.until).until))}.` : "";
    return `<div class="ec-sec"><b>Pro for Your Friends</b><p class="mini" style="margin:0">Give each code to a friend for a month of Pro. Your friend's month doesn't include Studyboard AI Pro or extra storage; a paid plan like yours does. They redeem it in Studyboard Pro, Redeem a Code.${until}</p>
      <ul class="ec-codes">${c.map(x => `<li><code>${esc(x.code)}</code>${x.used ? `<span class="pill">Used</span>` : x.off ? `<span class="pill">Stopped</span>` : `<button type="button" class="btn small" data-act="early-copy" data-id="${esc(x.code)}">Copy</button>${navigator.share ? `<button type="button" class="btn small" data-act="early-share" data-id="${esc(x.code)}">Share</button>` : ""}`}</li>`).join("")}</ul></div>`;
  }
  function sheetHtml(){
    const d = mine(), st = status();
    if (d) {
      const f = !!d.founder;
      return `<section class="early-card ${f ? "founder" : "early"}">
        <div class="ec-top">${f ? ROSETTE() : SEEDLING()}<div><b>${f ? `Founder #${esc(d.founderNumber || "")}` : `Early Supporter #${esc(d.number || "")}`}</b><span class="mini">${f ? "One of the first 10 people on a Yearly plan. Thank you for helping build Studyboard!" : "One of Studyboard's first 100 Pro members. Thank you!"}</span></div></div>
        <div class="ec-row"><span><b>Show My ${f ? "Founder" : "Early Supporter"} Badge in Groups</b><span class="mini">Beside your name in study groups. It stays even if your Pro ends.</span></span>${sw("pro-badge", S().badge, "Show my badge in groups")}</div>
        ${f ? `<div class="ec-sec"><b>Your Founder Theme</b>${themeLine(d)}<button type="button" class="btn small" data-act="early-themes">${(d.themes || []).length ? "See Your Suggestions" : "Suggest Themes"}</button></div>` : ""}
        ${codesHtml(d)}
      </section>`;
    }
    if (!st.on || !paywall() || paid()) return "";
    const fl = +st.foundersLeft || 0, sl = +st.supportersLeft || 0;
    // (while Founder places are left, the Claim Founder ticket under the prices tells it: ticketHtml)
    if (fl || sl) return "";
    return `<section class="early-offer">${fl ? ROSETTE(34) : SEEDLING(30)}<div>
      ${fl ? `<b>Become a Founder</b><span>The first ${esc(st.founders)} people on a Yearly plan get a Founder badge in groups and suggest a theme that's built into Studyboard, theirs to keep. <b>${fl} of ${esc(st.founders)} places left.</b></span>` : ""}
      ${sl ? `<span>${fl ? "Then the" : "The"} first ${esc(st.supporters)} on any plan get an Early Supporter badge and a month of Pro (without Studyboard AI Pro or extra storage) for ${(st.friendCodes || 3) === 1 ? "a friend" : "friends"}. <b>${sl} left.</b></span>` : ""}
    </div></section>`;
  }

  /* Founder theme suggestions */
  function themesSheet(){
    const d = mine();
    if (!d || !d.founder) { toast("Theme suggestions are for Studyboard's Founders."); return; }
    const t = Array.isArray(d.themes) ? d.themes : [], at = n => t.find(x => x.slot === n) || {};
    const locked = t.some(x => x.status === "picked");
    openSheet(`<form class="sheet" id="earlyThemes">${head("Your Founder Themes")}<div class="sheet-body">
      <p style="margin:0">${locked ? "One of your themes was picked. Thank you! Your suggestions are final now." : "Describe up to 3 themes you'd love to study with: colors, a scene, a mood. We'll build one of them into Studyboard for every Pro user, and it's yours to keep for good."}</p>
      ${[1, 2, 3].map(n => { const x = at(n), p = x.status === "picked"; return `<fieldset class="ec-theme${p ? " picked" : ""}"><legend>${p ? "Picked: " : ""}Theme ${n}</legend>
        <label class="f">Name<input type="text" name="n${n}" maxlength="40" value="${esc(x.name || "")}" placeholder="${["Ocean Glass", "Library at Night", "Cherry Blossom Rain"][n - 1]}"${locked ? " disabled" : ""}></label>
        <label class="f">Description<textarea name="d${n}" maxlength="500" rows="3" placeholder="What it looks like, and how it should feel"${locked ? " disabled" : ""}>${esc(x.description || "")}</textarea></label></fieldset>`; }).join("")}
      <p class="mini" id="ecMsg" aria-live="polite" style="margin:0"></p>
    </div><div class="sheet-foot"><button type="button" class="btn" data-act="plan-open">Back</button><span class="spacer"></span>${locked ? `<button type="button" class="btn primary" data-act="close">Done</button>` : `<button type="submit" class="btn primary" id="ecSave">Save</button>`}</div></form>`);
    const f = $("#earlyThemes"); if (!f || locked) return;
    f.addEventListener("submit", async e => {
      e.preventDefault();
      const msg = $("#ecMsg"), go = $("#ecSave"); go.disabled = true; msg.textContent = "Saving…";
      // Check every suggestion first, then send only what changed since the last save
      const saved = n => (((mine() || {}).themes || []).find(x => x.slot === n)) || {};
      const rows = [1, 2, 3].map(n => ({n, name: f.elements["n" + n].value.trim(), desc: f.elements["d" + n].value.trim()}));
      const bad = rows.find(r => r.name && !r.desc);
      if (bad) { go.disabled = false; msg.textContent = `Add a short description for theme ${bad.n}.`; return; }
      try {
        for (const r of rows) {
          const x = saved(r.n);
          if (r.name === (x.name || "") && (r.desc === (x.description || "") || !r.name)) continue;
          const {error} = await sb.rpc("founder_theme_save", {p_slot: r.n, p_name: r.name, p_description: r.desc});
          if (error) throw error;
        }
      } catch (err) { go.disabled = false; msg.textContent = errText(err) || "Couldn't save. Check your connection and try again."; load(true); return; }
      await load(true);
      toast("Your theme suggestions are saved. Thank you!");
      if (dlg.open && dlg.querySelector("#earlyThemes")) dlg.close();
    });
  }

  /* A one-time hello when someone gets a place: the Founder's gates and letter, or the Early Supporter's two themes (99-welcome.js).
     Seen once per account and place (":2", the popups with the themes: shown again to members who saw the first, plainer one) */
  let welcomeT = 0;
  function welcome(){
    const d = mine(), uid = uidNow();
    if (!d || !uid || !window.SBWELCOME) return;
    const seen = read(K_SEEN) || {}, key = uid + ":" + (d.founder ? "founder" : "early") + ":2";
    if (seen[key]) return;
    if ((typeof inPreview === "function" && inPreview()) || dlg.open || document.getElementById("qod") || document.hidden || (window.SBOB && SBOB.pending && SBOB.pending())) { clearTimeout(welcomeT); welcomeT = setTimeout(welcome, 4000); return; }
    seen[key] = Date.now(); if (d.founder) seen[uid + ":early:2"] = Date.now(); write(K_SEEN, seen);
    clearTimeout(welcomeT); welcomeT = setTimeout(() => { if (mine()) SBWELCOME.member(mine()); }, 900);
  }
  // Put On (the popups' button): the theme goes on, and its pack is fetched if it isn't here yet
  function wear(id){
    if (!id || !(typeof owns === "function" && owns("skin", id))) return;
    try { saveStyle({skin: id}); applySkin(); } catch (e) {}
    try { if (window.SBSCENE && SBSCENE.load) Promise.resolve(SBSCENE.load(id)).then(ok => { if (ok && styleCfg().skin === id) applySkin(); }); } catch (e) {}
  }

  /* Claim Founder: a gold ticket with a view of City of Gold, just under the Pro prices, while Founder places are left.
     It names the next Founder's number, and tapping it picks Yearly (the plan a Founder place comes with). */
  const SUN = `<svg class="fc-sun" viewBox="-20 -20 40 40" width="40" height="40" aria-hidden="true">${[...Array(12)].map((_, i) => { const a = i * Math.PI / 6, p = (r, d) => `${(Math.cos(a + d) * r).toFixed(1)} ${(Math.sin(a + d) * r).toFixed(1)}`; return `<path d="M${p(10, -.14)}L${p(18, 0)}L${p(10, .14)}Z" fill="#E0A93A"/>`; }).join("")}<circle r="10.5" fill="#FFE58A"/><circle r="7.5" fill="#E0A93A"/><circle r="3.6" fill="#2FBF8A"/><circle cx="-1.2" cy="-1.4" r="1.2" fill="#fff" opacity=".85"/></svg>`;
  const TICK = '<svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 8.6l3.2 3.2L13 4.8"/></svg>';
  function ticketHtml(){
    if (mine()) return "";
    const st = status();
    if (!st.on || !paywall() || paid()) return "";
    const of = +st.founders || 0, left = +st.foundersLeft || 0;
    if (!of || left <= 0) return supporterTicket(st);
    const n = Math.max(1, of - left + 1), fc = +st.friendCodes || 3;
    // the rest of what a Founder gets, in a few words each: two short rows, so Get Pro stays in view on a phone
    const more = ["We build your theme idea", "Founder badge", fc === 1 ? "A free month for a friend*" : `${fc} free months for friends*`, "2 more themes"];
    return `<button type="button" class="founder-claim" data-act="early-claim" aria-label="With Yearly, claim Founder number ${n}, and the exclusive City of Gold theme plus extras. ${left} of ${of} left.">
      <span class="fc-t" aria-hidden="true">${SUN}<span><span class="fc-eb">With Yearly</span><span class="fc-ti">Claim Founder #${n}</span><span class="fc-sub">and the exclusive <span class="fc-br">City of Gold theme <span class="fc-br2">+ extras</span></span></span></span></span>
      <span class="fc-stub" aria-hidden="true"><b>${left}</b>of ${of}<br>left</span></button>
      <ul class="fc-more" aria-label="Founders also get">${more.map(t => `<li>${TICK}${esc(t)}</li>`).join("")}</ul>
      <p class="fc-note">*Yearly includes AI Pro + extra storage. Friends' free months don't.</p>`;
  }
  /* Once every Founder place is taken: the Early Supporter ticket, in jade, with a view of its two themes (Dragon's Peak and
     Atlantis), for any plan, so tapping it picks nothing and only points at Get Pro */
  function supporterTicket(st){
    const of = +st.supporters || 0, left = +st.supportersLeft || 0;
    if (!of || left <= 0) return "";
    const n = Math.max(1, of - left + 1);
    return `<button type="button" class="founder-claim es" data-act="early-claim" data-id="any" aria-label="On any plan, claim Early Supporter number ${n}, and the exclusive Dragon's Peak and Atlantis themes plus extras. ${left} of ${of} left.">
      <span class="fc-t" aria-hidden="true">${SEEDLING(40).replace("<svg ", '<svg class="fc-sun" ')}<span><span class="fc-eb">On Any Plan</span><span class="fc-ti">Claim Early Supporter #${n}</span><span class="fc-sub">and the exclusive <span class="fc-br">Dragon's Peak &amp; Atlantis <span class="fc-br2">themes + extras</span></span></span></span></span>
      <span class="fc-pic" aria-hidden="true"><i></i><span class="fc-at"><i></i></span></span>
      <span class="fc-stub" aria-hidden="true"><b>${left}</b>of ${of}<br>left</span></button>`;
  }
  function claim(el){
    const box = el.closest(".plan-sheet") || document;
    const y = box.querySelector('[data-act="plan-pick"][data-id="yearly"]');
    if (y && el.dataset.id !== "any" && y.getAttribute("aria-checked") !== "true") y.click();
    const go = box.querySelector(".plan-go");
    if (go) { go.focus(); go.classList.remove("fc-nudge"); void go.offsetWidth; go.classList.add("fc-nudge"); }
  }

  async function copy(code){
    try { await navigator.clipboard.writeText(code); toast("Code copied. Send it to a friend!"); }
    catch (e) { toast(code); }
  }
  hook("act", (act, el, id) => {
    switch (act) {
      case "early-claim": claim(el); return true;
      case "early-copy": copy(id); return true;
      case "early-share": navigator.share({title: "A month of Studyboard Pro", text: `Here's a month of Studyboard Pro on me (Studyboard AI Pro and extra storage aren't included). In Studyboard, open Settings, Studyboard Pro, Redeem a Code, and type ${id}`}).catch(() => {}); return true;
      case "early-themes": themesSheet(); return true;
      case "early-wear": wear(id); return true;
      case "early-badge-on": if (!S().badge) { state.settings = Object.assign({}, state.settings, {badge: true}); saveSettings(); fire("pro-badge", true); } toast("Your badge shows in your groups."); return true;
    }
    return false;
  });
  let lastUid;
  hook("render", () => { const u = uidNow(); if (u !== lastUid) { lastUid = u; load(true); } });
  hook("plan-changed", () => load(false));
  hook("boot", () => {
    load(true);
    setInterval(() => load(false), 6 * 3600000);
    document.addEventListener("visibilitychange", () => { if (!document.hidden) load(false); });
  });

  const css = document.createElement("style");
  css.textContent = `
.early-card{display:grid;gap:12px;border-radius:4px 14px 14px 14px;padding:14px;border:1px solid var(--line);background:var(--surface)}
.early-card.founder{background:linear-gradient(135deg,color-mix(in srgb,#F5B82E 16%,var(--surface)),color-mix(in srgb,#8B5CF6 12%,var(--surface)));border-color:color-mix(in srgb,#C9971E 40%,var(--line))}
.early-card.early{background:color-mix(in srgb,#1FA58F 10%,var(--surface));border-color:color-mix(in srgb,#1FA58F 35%,var(--line))}
.ec-top{display:flex;gap:12px;align-items:center}
.ec-top>div{display:grid;gap:2px}
.ec-top b{font:600 1.1rem var(--display)}
.ec-row{display:flex;gap:12px;align-items:center;justify-content:space-between}
.ec-row>span{display:grid;gap:2px}
.ec-sec{display:grid;gap:6px;justify-items:start}
.ec-codes{list-style:none;margin:0;padding:0;display:grid;gap:6px;width:100%}
.ec-codes li{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
.ec-codes code{font:600 .95rem ui-monospace,SFMono-Regular,Menlo,monospace;letter-spacing:.04em;background:var(--soft);border-radius:6px;padding:3px 8px;flex:1;min-width:0}
.founder-claim{position:relative;display:flex;align-items:center;width:100%;margin:12px 0 2px;padding:0;min-height:92px;text-align:left;font:inherit;color:inherit;cursor:pointer;border-radius:14px;overflow:hidden;border:1.5px solid #E0B04A;
  background:#FFF6DE url(stills/scene/cityofgold-l.webp) right 78px top 46%/auto 140% no-repeat;box-shadow:0 1px 0 #fff inset,0 6px 16px rgba(168,112,26,.18);
  -webkit-mask:radial-gradient(circle 9px at 0 50%,#0000 98%,#000) left/51% 100% no-repeat,radial-gradient(circle 9px at 100% 50%,#0000 98%,#000) right/51% 100% no-repeat;
  mask:radial-gradient(circle 9px at 0 50%,#0000 98%,#000) left/51% 100% no-repeat,radial-gradient(circle 9px at 100% 50%,#0000 98%,#000) right/51% 100% no-repeat}
.founder-claim::before{content:"";position:absolute;inset:0;background:linear-gradient(90deg,#FFF6DE 0%,#FFF6DE 49%,rgba(255,246,222,.6) 52%,rgba(255,246,222,0) 56%)}
.founder-claim::after{content:"";position:absolute;inset:0;background:linear-gradient(105deg,transparent 35%,rgba(255,255,255,.6) 48%,transparent 60%);transform:translateX(-100%);animation:fcSheen 4.5s ease-in-out infinite;pointer-events:none}
@keyframes fcSheen{0%,55%{transform:translateX(-100%)}80%,100%{transform:translateX(100%)}}
.founder-claim:hover{box-shadow:0 1px 0 #fff inset,0 8px 20px rgba(168,112,26,.28)}
.founder-claim:focus-visible{outline:none;border-color:#A06A08;box-shadow:0 0 0 3px color-mix(in srgb,#E0A93A 55%,transparent)}
.fc-t{position:relative;display:flex;align-items:center;gap:12px;padding:12px 14px 12px 20px;flex:1;min-width:0}
.fc-sun{flex:none}
.fc-t>span{display:grid;gap:4px;min-width:0}
.fc-eb{font:800 .66rem/1 system-ui,sans-serif;letter-spacing:.16em;text-transform:uppercase;color:#8E5A06}
.fc-ti{font:800 1.35rem/1.1 Georgia,"Times New Roman",serif;color:#4A2E06}
.fc-sub{font:600 .76rem/1.3 system-ui,sans-serif;color:#6E4E14}
.fc-br{display:block}
.fc-stub{position:relative;align-self:stretch;flex:none;display:flex;flex-direction:column;align-items:center;justify-content:center;width:78px;box-sizing:border-box;padding:0 4px 0 0;border-left:2px dashed rgba(255,236,170,.9);
  background:linear-gradient(180deg,#9A6A10,#5E3F07);color:#FFE58A;text-align:center;font:700 .7rem/1.2 system-ui,sans-serif}
.fc-stub b{display:block;font:800 1.5rem/1 Georgia,serif;color:#FFF2C4}
:root[data-theme="dark"] .founder-claim{background-color:#2A1E0A;background-image:url(stills/scene/cityofgold-d.webp);border-color:#9A7024;box-shadow:0 6px 16px rgba(0,0,0,.35)}
:root[data-theme="dark"] .founder-claim::before{background:linear-gradient(90deg,#2A1E0A 0%,#2A1E0A 49%,rgba(42,30,10,.6) 52%,rgba(42,30,10,0) 56%)}
:root[data-theme="dark"] .founder-claim::after{background:linear-gradient(105deg,transparent 35%,rgba(255,228,150,.18) 48%,transparent 60%)}
:root[data-theme="dark"] .fc-stub{background:linear-gradient(180deg,#4A3410,#1E1506)}
:root[data-theme="dark"] .fc-eb{color:#F2C14E}
:root[data-theme="dark"] .fc-ti{color:#FFE9B0}
:root[data-theme="dark"] .fc-sub{color:#E8CF94}
@media (max-width:480px){.founder-claim{min-height:100px;background-position:left 190px top 50%;background-size:auto 122%}
  .fc-sun{width:26px;height:26px}.fc-t{flex:0 0 auto;gap:7px;padding:12px 6px 12px 14px}.fc-t>span{gap:4px}
  .fc-eb{font-size:.6rem}.fc-ti{font-size:.95rem}.fc-sub{font-size:.7rem;line-height:1.25}.fc-br2{display:block}
  .fc-stub{width:58px;margin-left:auto;font-size:.66rem}.fc-stub b{font-size:1.35rem}
  .founder-claim::before{background:linear-gradient(90deg,#FFF6DE 0,#FFF6DE 198px,rgba(255,246,222,.6) 207px,rgba(255,246,222,0) 216px)}
  :root[data-theme="dark"] .founder-claim::before{background:linear-gradient(90deg,#2A1E0A 0,#2A1E0A 198px,rgba(42,30,10,.6) 207px,rgba(42,30,10,0) 216px)}}
@media (max-width:370px){.es .fc-sub{font-size:.6rem}.es .fc-t{gap:6px;padding-left:12px}.founder-claim{background-position:left 176px top 50%}
  .founder-claim::before{background:linear-gradient(90deg,#FFF6DE 0,#FFF6DE 186px,rgba(255,246,222,.6) 194px,rgba(255,246,222,0) 202px)}
  :root[data-theme="dark"] .founder-claim::before{background:linear-gradient(90deg,#2A1E0A 0,#2A1E0A 186px,rgba(42,30,10,.6) 194px,rgba(42,30,10,0) 202px)}}
.fc-more{list-style:none;margin:-4px 0;padding:0;display:grid;grid-template-columns:auto auto;justify-content:center;gap:4px 24px;font-size:.82rem;line-height:1.3;font-weight:600;color:var(--ink)}
@media (min-width:481px){.fc-more{gap:5px 40px;font-size:.88rem}}@media (max-width:370px){.fc-more{gap:4px 14px;font-size:.78rem}}
.fc-note{margin:-7px 0 -5px;text-align:center;font-size:.72rem;line-height:1.3;color:var(--muted)}
.fc-more li{display:flex;align-items:flex-start;gap:6px;min-width:0}.fc-more svg{flex:none;margin-top:.15em;color:#9A6206}
:root[data-theme="dark"] .fc-more svg{color:#F2C14E}
.founder-claim.es{background:#EAF7F2;border-color:#5DBFA8;box-shadow:0 1px 0 #fff inset,0 6px 16px rgba(20,110,95,.16)}
.founder-claim.es::before{display:none}
.es .fc-pic{position:relative;align-self:stretch;flex:1;min-width:90px;overflow:hidden}
.es .fc-pic i{position:absolute;top:0;bottom:0;left:0;width:62%;background:url(stills/scene/dragonpeak-l.webp) 52% 22%/cover no-repeat}
.es .fc-at{position:absolute;inset:0;filter:drop-shadow(-2px 0 0 rgba(255,255,255,.95))}
.es .fc-at i{left:auto;right:0;background-image:url(stills/scene/atlantis-l.webp);background-position:50% 40%;clip-path:polygon(29% 0,100% 0,100% 100%,10% 100%)}
.es .fc-pic::after{content:"";position:absolute;inset:0 auto 0 0;width:44px;background:linear-gradient(90deg,#EAF7F2,rgba(234,247,242,0))}
.es .fc-t{flex:0 0 auto;padding-right:8px}.es .fc-br{display:block}
.es .fc-eb{color:#12806E}.es .fc-ti{color:#0E3B35;font-size:1.2rem;white-space:nowrap}.es .fc-sub{color:#2F6B60}
.es .fc-stub{border-left-color:rgba(214,255,243,.9);background:linear-gradient(180deg,#1FA58F,#0E6B5E);color:#D6FFF3}
.es .fc-stub b{color:#F0FFFA}
:root[data-theme="dark"] .founder-claim.es{background:#0F2A27;border-color:#2F8F7E;box-shadow:0 6px 16px rgba(0,0,0,.35)}
:root[data-theme="dark"] .es .fc-pic>i{background-image:url(stills/scene/dragonpeak-d.webp)}
:root[data-theme="dark"] .es .fc-at i{background-image:url(stills/scene/atlantis-d.webp)}
:root[data-theme="dark"] .es .fc-pic::after{background:linear-gradient(90deg,#0F2A27,rgba(15,42,39,0))}
:root[data-theme="dark"] .es .fc-eb{color:#5FD6BE}:root[data-theme="dark"] .es .fc-ti{color:#CFF5EC}:root[data-theme="dark"] .es .fc-sub{color:#9FD8CC}
:root[data-theme="dark"] .es .fc-stub{background:linear-gradient(180deg,#167A6A,#0A2E29)}
@media (max-width:480px){.es .fc-pic{min-width:70px}.es .fc-ti{font-size:.95rem;white-space:normal}.es .fc-t{max-width:min(196px,calc(100% - 136px))}.es .fc-pic{min-width:64px}.es .fc-sub{font-size:.66rem}.es .fc-br2{display:block}.es .fc-pic::after{width:24px}.es .fc-stub{width:66px;font-size:.62rem}}
.plan-go.fc-nudge{animation:fcNudge .5s ease}
@keyframes fcNudge{40%{transform:scale(1.03)}}
@media (prefers-reduced-motion:reduce){.founder-claim::after{animation:none;display:none}.plan-go.fc-nudge{animation:none}}
.early-offer{display:flex;gap:12px;align-items:flex-start;border-radius:12px;padding:12px 14px;margin:0;background:linear-gradient(135deg,color-mix(in srgb,#F5B82E 14%,var(--surface)),color-mix(in srgb,#8B5CF6 10%,var(--surface)));border:1px solid color-mix(in srgb,#C9971E 35%,var(--line))}
.early-offer svg{flex:none}
.early-offer>div{display:grid;gap:4px;font-size:.92rem;line-height:1.4}
.ec-theme{border:1px solid var(--line);border-radius:10px;padding:8px 12px 10px;margin:0;display:grid;gap:8px}
.ec-theme legend{font-weight:700;padding:0 4px}
.ec-theme.picked{border-color:#C9971E;background:color-mix(in srgb,#F5B82E 10%,var(--surface))}
`;
  document.head.appendChild(css);

  SBEARLY = {kind, keeps, has, plaque, ready, status, mine, sheetHtml, ticketHtml, themesSheet, refresh: () => load(true)};
  window.SBEARLY = SBEARLY;
})();
