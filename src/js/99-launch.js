/* ===== module: 99-launch.js ===== */
/* Launch tools (the server side is supabase-launch.sql; see LAUNCH-STATS.md):
   1. The daily check-in. Once a day the app asks the server whether this version is still OK. The server adds one to a daily total
      for this kind of device (web, desktop, iPhone…) and whether it's signed in, and keeps nothing else: no account id, no device
      id, no IP address. The same answer carries the version rule (app_flags 'version_policy'), checked again every 6 hours.
   2. The update switch. A version older than "min", or listed in "bad", pauses syncing (changes stay on the device, in the outbox,
      and sync after the update) and asks to update; older than "nudge" gets a gentle, dismissible "An update is ready".
   3. Invite rewards. Your invite links carry your code (?ref=); a new account that opens one records who invited it. Each friend who
      joins and comes back on another day = two weeks of Pro's features for both of you (no Studyboard AI Pro, the free plan's
      storage; the rule, studyboard_ref_rule in supabase-launch.sql, says how many friends and days), up to 6 rewards a year.
   4. What's New: after an update, one short card of the 2 or 3 biggest changes, once, when the student isn't busy.
   5. Anonymous usage totals (Settings, Share Anonymous Usage Totals; off with Do Not Track or Global Privacy Control). During the day
      the device notes which parts of Studyboard were used (a list of names like "flashcards" or "focus", no counts per part), how
      many focus minutes and how many flashcard reviews, and how long the day's first opening took (a range, like "1 to 2 seconds"). The next day it sends that once, with the browser's language (two letters),
      and forgets it. The server adds each to that day's totals. On a device's very first day the list also has the kind of place it came
      from ("from_tiktok", "from_search"; see cameFrom, below). No account id, device id, content, times or IP address is sent or kept. */
(() => {
  const DAY_KEY = "studyboard:checkinDay", POL_KEY = "studyboard:versionPolicy", REF_KEY = "studyboard:ref", MYREF_KEY = "studyboard:myRef",
    REW_KEY = "studyboard:refRewards", FREW_KEY = "studyboard:refFriendReward", NEW_KEY = "studyboard:whatsNew", NUDGE_KEY = "studyboard:nudgeSeen";
  const EVERY = 6 * 36e5, SITE = "https://studyboardapp.com/";
  // this device's id (the same one Settings > Devices uses); the server keeps only a scrambled form of it, with invites
  const devId = () => { let id = ls.get("studyboard:deviceId"); if (!id) { id = crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(36).slice(2); ls.set("studyboard:deviceId", id); } return id; };
  const plural = (k, w) => `${k} ${w}${k === 1 ? "" : "s"}`;
  const ls = {get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} },
    del: k => { try { localStorage.removeItem(k); } catch (e) {} }, json: k => { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch (e) { return null; } }};
  // the iPhone and iPad app's own version (set by scripts/ios-stage.js from "iosVersion"); "" anywhere else
  const iosVer = () => native() === "ios" && typeof window.SB_IOS_VERSION === "string" ? window.SB_IOS_VERSION : "";
  const ver = () => { try { return typeof APP_VERSION === "string" ? APP_VERSION : ""; } catch (e) { return ""; } };
  // "1.15.8" < "1.16.0"; anything that isn't a version compares as equal (never pauses by mistake)
  const cmp = (a, b) => {
    const p = v => /^\d+(\.\d+){0,3}$/.test(String(v || "").trim()) ? String(v).trim().split(".").map(Number) : null, x = p(a), y = p(b);
    if (!x || !y) return 0;
    for (let i = 0; i < Math.max(x.length, y.length); i++) { const d = (x[i] || 0) - (y[i] || 0); if (d) return d < 0 ? -1 : 1; }
    return 0;
  };
  const native = () => { try { const c = window.Capacitor; return c && c.isNativePlatform && c.isNativePlatform() ? c.getPlatform() : ""; } catch (e) { return ""; } };
  const platform = () => {
    if (typeof DESK !== "undefined" && DESK) return "desktop";
    const n = native(); if (n === "ios" || n === "android") return n;
    const standalone = !!(window.matchMedia && matchMedia("(display-mode: standalone)").matches) || navigator.standalone === true;
    return standalone ? "app" : "web";
  };
  const cfg = () => { try { return SB_HOSTED ? SB_DEFAULT : (typeof sbConfig === "function" ? sbConfig() : null); } catch (e) { return null; } };
  const signedIn = () => { try { return !!(sb && sbUser); } catch (e) { return false; } };
  // tests and the design previews never phone home, unless a test asks to
  // (automated browsers too: tests and crawlers aren't students, and shouldn't be counted)
  const quiet = () => ((window.__SB_TEST || navigator.webdriver) && !window.__SB_LAUNCH_TEST) || (typeof inPreview === "function" && inPreview());

  /* ---------- the update switch ---------- */
  function verdict(pol){
    const v = ver(), p = pol && typeof pol === "object" ? pol : {};
    const bad = Array.isArray(p.bad) && p.bad.map(String).includes(v);
    const old = p.min && cmp(v, p.min) < 0;
    return {pause: !!(v && (bad || old)), nudge: !!(v && !(bad || old) && p.nudge && cmp(v, p.nudge) < 0 && ls.get(NUDGE_KEY) !== String(p.nudge)),
      message: typeof p.message === "string" ? p.message.slice(0, 240) : "", nudgeTo: String(p.nudge || "")};
  }
  function updateLink(){
    const n = native(), d = typeof DESK !== "undefined" ? DESK : null;
    if (n === "ios") return "https://apps.apple.com/app/id6828721365";
    if (n === "android") return "https://play.google.com/store/apps/details?id=com.studyboardapp.studyboard";
    if (d && d.store === "msstore") return "ms-windows-store://pdp/?productid=9N8PHL54N3SN";
    if (d) return SITE + "website/#download";
    return "";
  }
  function doUpdate(){
    const u = updateLink();
    if (!u) { // the website: the newest version is one reload away (the service worker fetches it)
      try { if (navigator.serviceWorker && navigator.serviceWorker.getRegistration) navigator.serviceWorker.getRegistration().then(r => r && r.update()).catch(() => {}); } catch (e) {}
      setTimeout(() => location.reload(), 300); return;
    }
    if (/^ms-windows-store:/.test(u)) { try { window.open(u); } catch (e) {} return; }
    if (typeof openOutside === "function") openOutside(u); else window.open(u, "_blank", "noopener");
  }
  function setPaused(on, message){
    const was = !!window.__sbSyncPaused;
    window.__sbSyncPaused = !!on;
    let el = document.getElementById("sbUpd");
    if (on) {
      if (!el) { el = document.createElement("div"); el.id = "sbUpd"; el.className = "sb-upd"; el.setAttribute("role", "status"); document.body.appendChild(el); }
      el.innerHTML = `<div class="sb-upd-t"><b>Update Studyboard to Keep Syncing</b><span>${esc(message || "This version has a problem with syncing, so syncing is paused to keep your work safe. Your changes are saved on this device and sync as soon as you update.")}</span></div>
        <button type="button" class="btn primary small" data-act="sb-update">${native() || (typeof DESK !== "undefined" && DESK) ? "Update" : "Reload"}</button>`;
    } else if (el) el.remove();
    if (was && !on) { try { syncRetryNow(); } catch (e) {} }
    if (was !== !!on) { try { syncLabel(); } catch (e) {} }
  }
  function applyPolicy(pol, fresh){
    const v = verdict(pol);
    setPaused(v.pause, v.message);
    if (fresh && v.nudge) {
      ls.set(NUDGE_KEY, v.nudgeTo);
      setTimeout(() => toast(`An update to Studyboard is ready${v.message ? ": " + v.message : "."}`, null, {label: native() || (typeof DESK !== "undefined" && DESK) ? "Update" : "Reload", fn: doUpdate}), 2500);
    }
  }
  // the last rule heard applies from the start, before the network answers (a paused version stays paused offline)
  applyPolicy(ls.json(POL_KEY), false);

  /* ---------- the daily check-in ---------- */
  let lastAt = 0, busy = false;
  async function checkin(force){
    if (quiet() || busy || document.hidden) return;
    const c = cfg(); if (!c || !c.url || !c.key) return;
    const today = todayISO(), count = ls.get(DAY_KEY) !== today;
    // the server doesn't have the check-in yet (supabase-launch.sql not run): asked again tomorrow, not every half hour
    if (ls.get(DAY_KEY + ":missing") === today && !force) return;
    if (!force && !count && Date.now() - lastAt < EVERY) return;
    busy = true;
    try {
      const args = {p_version: ver(), p_platform: platform(), p_count: count};
      let res = null;
      if (signedIn()) { const {data, error} = await sb.rpc("studyboard_checkin", args); if (!error) res = data; else if (/PGRST202|not find the function|404/i.test(String(error.code || "") + " " + String(error.message || ""))) ls.set(DAY_KEY + ":missing", today); }
      else {
        const r = await fetch(c.url.replace(/\/$/, "") + "/rest/v1/rpc/studyboard_checkin", {method: "POST", cache: "no-store",
          headers: {apikey: c.key, Authorization: "Bearer " + c.key, "Content-Type": "application/json"}, body: JSON.stringify(args)});
        if (r.ok) res = await r.json(); else if (r.status === 404) ls.set(DAY_KEY + ":missing", today);
      }
      if (res && typeof res === "object") {
        lastAt = Date.now();
        if (count) ls.set(DAY_KEY, today);
        const pol = res.policy && typeof res.policy === "object" ? res.policy : {};
        ls.set(POL_KEY, JSON.stringify(pol)); applyPolicy(pol, true);
        if (typeof res.rewards === "number") gotRewards(res.rewards, res.reward_days);
        if (res.friend_rewards > 0) gotFriendReward(res.friend_days);
      }
    } catch (e) {} finally { busy = false; }
    claim();
    sendUsage();
  }
  setTimeout(() => checkin(), 3000);
  setInterval(() => checkin(), 30 * 60000);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) checkin(); });

  /* ---------- anonymous usage totals ---------- */
  const USE_KEY = "studyboard:usage", USE_SEND = "studyboard:usageSend", USE_PREF = "studyboard:usageTotals";
  const useOn = () => {
    const s = ls.get(USE_PREF); if (s === "on") return true; if (s === "off") return false;
    try { if (navigator.globalPrivacyControl === true || navigator.doNotTrack === "1" || navigator.doNotTrack === "yes" || window.doNotTrack === "1" || navigator.msDoNotTrack === "1") return false; } catch (e) {}
    return true;
  };
  const useKey = k => String(k || "").toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 24);
  // the day's tally; a tally from an earlier day waits in USE_SEND (only the newest one) until it's sent
  function tally(){
    const today = todayISO(); let t = ls.json(USE_KEY);
    if (t && t.day !== today) { if (/^\d{4}-\d{2}-\d{2}$/.test(t.day) && Object.keys(t.f || {}).length) ls.set(USE_SEND, JSON.stringify(t)); t = null; }
    return t && typeof t === "object" ? t : {day: today, f: {}, focus: 0, cards: 0};
  }
  function mark(key, more){
    if (!useOn() || quiet()) return;
    const k = useKey(key); if (!k) return;
    const t = tally(); let changed = !t.f[k];
    t.f[k] = 1;
    if (more && more.focus > 0) { t.focus = Math.min(1440, (Number(t.focus) || 0) + Math.round(more.focus)); changed = true; }
    if (more && more.cards > 0) { t.cards = Math.min(20000, (Number(t.cards) || 0) + more.cards); changed = true; }
    if (changed || ls.get(USE_KEY) === null) ls.set(USE_KEY, JSON.stringify(t));
  }
  let sending = false;
  async function sendUsage(){
    if (sending || quiet()) return;
    tally();   // a finished day moves to the outbox
    const t = ls.json(USE_SEND); if (!t) return;
    if (!useOn() || !(Date.parse(todayISO()) - Date.parse(t.day) <= 3 * 864e5)) { ls.del(USE_SEND); return; }   // too old: dropped, not sent late
    const c = cfg(); if (!c || !c.url || !c.key) return;
    const lang = String((navigator.languages && navigator.languages[0]) || navigator.language || "").toLowerCase().split("-")[0];
    const args = {p_day: t.day, p_features: Object.keys(t.f || {}).slice(0, 40), p_lang: /^[a-z]{2,3}$/.test(lang) ? lang : "", p_focus: Number(t.focus) || 0, p_cards: Number(t.cards) || 0, p_load: typeof t.load === "string" ? t.load : ""};
    sending = true;
    try {
      let okd = false;
      if (signedIn()) { const {error} = await sb.rpc("studyboard_usage_report", args); okd = !error || /PGRST202|not find the function|404/i.test(String(error.code || "") + " " + String(error.message || "")); }
      else {
        const r = await fetch(c.url.replace(/\/$/, "") + "/rest/v1/rpc/studyboard_usage_report", {method: "POST", cache: "no-store",
          headers: {apikey: c.key, Authorization: "Bearer " + c.key, "Content-Type": "application/json"}, body: JSON.stringify(args)});
        okd = r.ok || r.status === 404;
      }
      if (okd) ls.del(USE_SEND);   // sent (or the server doesn't take reports yet): either way, never sent twice
    } catch (e) {} finally { sending = false; }
  }
  // Where a brand-new device came from, noted once, on its first day, as one more name in the day's list ("from_instagram"). It's the
  // word in a link you post (studyboardapp.com/?src=reel_exam), else the kind of site the visit came from, by name for the ones below
  // and "other" for the rest (never its address). Taken out of the address bar straight away. The phone and desktop apps can't tell.
  const SITES = [["tiktok", /(^|\.)tiktok\.com$/], ["instagram", /(^|\.)instagram\.com$/], ["youtube", /(^|\.)(youtube\.com|youtu\.be)$/], ["reddit", /(^|\.)reddit\.com$/],
    ["discord", /(^|\.)discord\.com$/], ["x", /(^|\.)(x\.com|twitter\.com|t\.co)$/], ["facebook", /(^|\.)(facebook\.com|fb\.com)$/], ["threads", /(^|\.)threads\.(net|com)$/],
    ["pinterest", /(^|\.)(pinterest\.[a-z.]+|pin\.it)$/], ["linkedin", /(^|\.)(linkedin\.com|lnkd\.in)$/], ["producthunt", /(^|\.)producthunt\.com$/],
    ["ai_chat", /(^|\.)(chatgpt\.com|openai\.com|claude\.ai|perplexity\.ai|gemini\.google\.com|copilot\.microsoft\.com)$/],
    ["search", /^(www\.)?google\.[a-z.]+$|(^|\.)(bing\.com|duckduckgo\.com|ecosia\.org|yahoo\.com|search\.brave\.com|startpage\.com)$/]];
  function cameFrom(href, referrer){
    const u = new URL(href), q = k => u.searchParams.get(k);
    const tag = String(q("src") || "").toLowerCase(); if (/^[a-z0-9][a-z0-9_-]{1,17}$/.test(tag)) return "from_" + tag.replace(/-/g, "_");
    if (q("ref") || q("group") || q("deck") || q("map") || q("shared") || q("hub")) return "from_friend";
    let host = ""; try { host = referrer ? new URL(referrer).hostname.toLowerCase() : ""; } catch (e) {}
    if (!host) return "from_direct";
    if (host === u.hostname) return "from_website";   // the website's own pages, when they couldn't tell either
    const hit = SITES.find(x => x[1].test(host)); return "from_" + (hit ? hit[0] : "other");
  }
  let source = "";
  try {
    // brand new: this device has never checked in or kept a day's note
    if (!ls.get(DAY_KEY) && !ls.get(USE_KEY) && !ls.get(USE_SEND) && ["web", "app"].includes(platform())) source = cameFrom(location.href, document.referrer);
    const u = new URL(location.href);
    if (u.searchParams.has("src")) { u.searchParams.delete("src"); history.replaceState(history.state, "", u.pathname + (u.search || "") + u.hash); }
  } catch (e) {}
  // what counts as using a part of Studyboard: opening its tab, or one of its buttons (by the start of the button's action name)
  hook("render", tab => { if (typeof tab === "string" && tab) mark("tab_" + tab); if (source) { mark(source); source = ""; } noteLoad(); });
  // how long the app took to open, the day's first opening, as a range (a tab opened in the background is slow for its own reasons)
  const shownAtStart = document.visibilityState === "visible";
  let loadNoted = false;
  function noteLoad(){
    if (loadNoted) return; loadNoted = true;
    if (!shownAtStart || !useOn() || quiet()) return;
    try {
      const t = tally(); if (t.load) return;
      const ms = performance.now();
      t.load = ms < 1000 ? "under_1s" : ms < 2000 ? "1_2s" : ms < 4000 ? "2_4s" : ms < 8000 ? "4_8s" : "over_8s";
      ls.set(USE_KEY, JSON.stringify(t));
    } catch (e) {}
  }
  hook("lms-connect", () => { mark("school_sync"); });
  hook("fc-rated", () => mark("study_cards", {cards: 1}));
  hook("stats-focus", e => { if (e && e.minutes > 0) mark("focus", {focus: Number(e.minutes) || 0}); });
  hook("room", e => { if (e && e.type === "join") mark("study_room"); });
  const ACTS = [[/^lrn-/, "learn"], [/^mt-/, "match"], [/^(exam-|prep-)/, "exam_prep"], [/^ws-/, "writing_studio"], [/^cm-/, "concept_map"],
    [/^wb-/, "whiteboard"], [/^pr-/, "presentations"], [/^bd-/, "breakdown"], [/^xs-/, "exam_sheet"], [/^tb-/, "teach_back"], [/^pdt-/, "pdf_tools"],
    [/^invite-friends$/, "invites"], [/^import-syllabus$/, "syllabus_import"], [/^(lec|rp)-/, "class_recordings"], [/^call-/, "calls"], [/^ls-open$/, "listen"],
    [/^csy-/, "calendar_sync"], [/^mk-/, "make_cards"], [/^pub-/, "shared_library"], [/^ap-apply$/, "autopilot"], [/^wrap-(done|now)$/, "wrap_up"]];
  document.addEventListener("click", e => {
    try { const a = e.target && e.target.closest && e.target.closest("[data-act]"), act = a && a.getAttribute("data-act"); if (!act) return;
      const hit = ACTS.find(x => x[0].test(act)); if (hit) mark(hit[1]); } catch (x) {}
  }, true);
  try { if (typeof aiCall === "function") { const orig = aiCall; aiCall = async function(o){ const r = await orig.apply(this, arguments); try { if (!(o && o.auto)) mark("ai"); } catch (e) {} return r; }; } } catch (e) {}
  hook("menu", () => {
    const on = useOn();
    return `<button data-act="usage-toggle" data-group="app" role="switch" aria-checked="${on}"><span>Share Anonymous Usage Totals<span class="sub">${on ? "Once a day, adds one to the totals for the parts of Studyboard you used (like Flashcards or Focus), with no account, device or content." : "Nothing about how you use Studyboard is sent. Turning it on helps us see what to improve."}</span></span></button>`;
  });

  /* ---------- invite rewards ---------- */
  // ?ref=CODE on the link someone shared: kept for 14 days, until there's an account to record it on
  try {
    const u = new URL(location.href), r = String(u.searchParams.get("ref") || "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 8);
    if (r.length === 8) {
      const via = u.searchParams.get("group") ? "group" : u.searchParams.get("deck") ? "deck" : u.searchParams.get("map") ? "map" : "link";
      if (r !== ls.get(MYREF_KEY)) ls.set(REF_KEY, JSON.stringify({code: r, via, at: Date.now()}));
      u.searchParams.delete("ref"); history.replaceState(history.state, "", u.pathname + (u.search || "") + u.hash);
    }
  } catch (e) {}
  let claiming = false;
  async function claim(){
    const p = ls.json(REF_KEY);
    if (!p || claiming || !signedIn() || quiet()) return;
    if (!(Date.now() - Number(p.at) < 14 * 864e5)) { ls.del(REF_KEY); return; }
    claiming = true;
    try { const {error} = await sb.rpc("studyboard_claim_invite", {p_code: p.code, p_via: p.via || "link", p_device: devId()}); if (!error) ls.del(REF_KEY); } catch (e) {}
    claiming = false;
  }
  // How long a reward is, in words: 14 days = "two weeks", 30 = "a month"
  const span = d => { d = Number(d) || 30; return d === 7 ? "a week" : d === 14 ? "two weeks" : d === 30 || d === 31 ? "a month" : d % 7 === 0 ? `${d / 7} weeks` : `${d} days`; };
  const spanN = d => { d = Number(d) || 0; return d % 7 === 0 ? plural(d / 7, "free week") : plural(d, "free day"); };
  // The friend's side: joining from someone's link gave this account its own reward (said once per account on this device)
  function gotFriendReward(days){
    let uid = ""; try { uid = (sbUser && sbUser.id) || ""; } catch (e) {}
    const seen = ls.json(FREW_KEY) || {};
    if (!uid || seen[uid]) return;
    seen[uid] = 1; ls.set(FREW_KEY, JSON.stringify(seen));
    try { if (window.StudyboardPlan && StudyboardPlan.refresh) StudyboardPlan.refresh(); } catch (e) {}
    setTimeout(() => { toast(`You joined from a friend's invite, so you both get ${span(days)} of Pro free. Enjoy!`, null, {label: "Invite a Friend", fn: inviteSheet}); try { celebrate("check"); } catch (e) {} }, 1500);
  }
  function gotRewards(n, days){
    // only a reward that came since this device last checked: the first check on a device (or after its storage was cleared) just
    // learns the count, so rewards from long ago aren't announced again
    const prev = ls.get(REW_KEY), had = Number(prev);
    ls.set(REW_KEY, String(n));
    if (prev !== null && Number.isFinite(had) && n > had) {
      try { if (window.StudyboardPlan && StudyboardPlan.refresh) StudyboardPlan.refresh(); } catch (e) {}
      setTimeout(() => { toast(`A friend joined Studyboard from your invite, so you've earned ${span(days)} of Pro free. Thanks for sharing!`, null, {label: "See Invites", fn: inviteSheet}); try { celebrate("check"); } catch (e) {} }, 1500);
    }
  }
  const inviteLink = code => {
    const base = /^https?:$/.test(location.protocol) && !/^(localhost|127\.)/.test(location.hostname) ? location.origin + "/" : SITE;
    return `${base}?ref=${encodeURIComponent(code)}`;
  };
  const myFirst = () => { try { const n = String((window.SBGROUPS && SBGROUPS.myName && SBGROUPS.myName()) || ""); return n.trim().split(/\s+/)[0] || ""; } catch (e) { return ""; } };
  const dots = (n, need) => Array.from({length: need}, (_, i) => `<span class="inv-dot${i < n ? " on" : ""}" aria-hidden="true"></span>`).join("");
  async function inviteSheet(){
    if (!signedIn()) {
      openSheet(`<form class="sheet inv-sheet">${head("Invite Friends, Get Pro Free")}<div class="sheet-body">
        <p>Invite a friend to Studyboard. When they join from your link, you <b>both get two weeks of Pro free</b>.</p>
        <p class="mini">Your invite link needs a free account, so we know who to thank.</p></div>
        <div class="sheet-foot"><span class="spacer"></span><button type="button" class="btn primary" data-act="sb-signin">Sign In or Create Account</button></div></form>`);
      return;
    }
    openSheet(`<form class="sheet inv-sheet">${head("Invite Friends, Get Pro Free")}<div class="sheet-body"><p class="mini">Loading your invite link…</p></div></form>`);
    let d = null;
    try { const {data, error} = await sb.rpc("studyboard_my_invites", {p_device: devId()}); if (!error) d = data; } catch (e) {}
    const body = dlg.querySelector(".inv-sheet .sheet-body"); if (!body) return;
    if (!d || !d.code) { body.innerHTML = `<p>Invites aren't available right now. Check your connection and try again.</p>`; return; }
    ls.set(MYREF_KEY, d.code);
    const need = Number(d.need) || 1, toward = Math.min(need, Number(d.toward) || 0), waiting = Number(d.waiting) || 0, got = Number(d.rewards) || 0,
      capped = Number(d.year) >= (Number(d.cap) || 6), link = inviteLink(d.code), days = Number(d.days) || 30, fdays = Number(d.friendDays) || 0;
    const until = d.promo_until ? new Date(d.promo_until) : null, both = fdays > 0;
    const who = need === 1 ? "a friend joins" : `${need} friends join`, they = need === 1 ? "comes" : "come";
    const prize = both && fdays === days ? `you <b>both get ${span(days)} of Pro free</b>` : both ? `you get <b>${span(days)} of Pro free</b> and ${need === 1 ? "they get" : "they each get"} ${span(fdays)}` : `you get <b>${span(days)} of Pro free</b>`;
    // one friend makes a reward: the count of friends who've joined says more than a row of dots
    const hero = need === 1 ? `<div class="inv-hero"><p class="inv-count"><b>${got}</b> ${got === 1 ? "friend has" : "friends have"} joined from your link</p></div>`
      : `<div class="inv-hero"><div class="inv-dots" role="img" aria-label="${toward} of ${need} friends">${dots(toward, need)}</div>
        <p class="inv-count"><b>${toward} of ${need}</b> friends toward your next reward</p></div>`;
    body.innerHTML = `
      ${hero}
      <p>Share your link. Each time ${who} Studyboard from it and ${they} back another day, ${prize}. It happens on its own: no code to type.</p>
      <ul class="inv-facts">
        ${waiting ? `<li>${plural(waiting, "friend")} joined and ${waiting === 1 ? "counts" : "count"} once they come back on another day.</li>` : ""}
        ${got ? `<li>You've earned ${spanN(Number(d.earned_days) || got * days)} so far${until && until > new Date() ? `. Pro is on until ${esc(until.toLocaleDateString(undefined, {month: "long", day: "numeric"}))}` : ""}.</li>` : ""}
        ${capped ? `<li>You've reached the most invite rewards for this year (${Number(d.cap) || 6}). Thanks for sharing so much!</li>` : ""}
        <li class="mini">The free ${days % 7 === 0 ? "weeks have" : "time has"} Pro's themes and features. Studyboard AI Pro and extra storage aren't included. Friends need their own account, made on their own device, and need to really use Studyboard.</li>
      </ul>
      <label class="f"><span class="lbl">Your Link</span><input id="invLink" readonly value="${esc(link)}"></label>`;
    const foot = document.createElement("div"); foot.className = "sheet-foot";
    foot.innerHTML = `<button type="button" class="btn" id="invCopy">Copy Link</button><span class="spacer"></span><button type="button" class="btn primary" id="invShare">Share Link</button>`;
    body.after(foot);
    const text = `${myFirst() ? myFirst() + " invited you to" : "Join me on"} Studyboard, the free student planner with flashcards, quizzes and study groups. It keeps your deadlines, grades and studying in one place.`;
    foot.querySelector("#invCopy").onclick = async () => { try { await navigator.clipboard.writeText(link); toast("Link Copied"); } catch (e) { const i = $("#invLink"); if (i) { i.select(); document.execCommand && document.execCommand("copy"); toast("Link Copied"); } } };
    foot.querySelector("#invShare").onclick = async () => {
      if (navigator.share) { try { await navigator.share({title: "Studyboard", text, url: link}); return; } catch (e) { if (e && e.name === "AbortError") return; } }
      try { await navigator.clipboard.writeText(text + " " + link); toast("Invite Copied"); } catch (e) {}
    };
  }
  // links other parts of the app share (group invites, decks) carry your code once you've opened Invite Friends
  window.SBINVITE = {open: inviteSheet, myCode: () => ls.get(MYREF_KEY) || "", checkin: () => checkin(true), claim, verdict, cmp};
  window.SBUSE = {mark, on: useOn, send: sendUsage, tally: () => ls.json(USE_KEY), cameFrom};
  // fetch your code quietly once signed in, so the first group invite already carries it
  setTimeout(async () => { if (!ls.get(MYREF_KEY) && signedIn() && !quiet()) { try { const {data} = await sb.rpc("studyboard_my_invites", {p_device: devId()}); if (data && data.code) ls.set(MYREF_KEY, data.code); } catch (e) {} } }, 8000);

  hook("menu", () => `<button data-act="invite-friends" data-group="app"><span>Invite Friends, Get Pro Free<span class="sub">A friend joins from your link and you both get two weeks of Pro</span></span></button>`);

  /* ---------- What's New ---------- */
  // Newest first. Each: [title, one sentence, optional {label, act}]. Add an entry under the new version when you release.
  const NOTES = {
    "1.15.11": [
      ["Redrawn Themes", "The illustrated themes have new artwork, each with a calculator to match, in the Style Shop."],
      ["Holiday Themes, Free", "Everyone can wear a holiday's theme for free around the day itself."],
      ["Study Due or Study All", "Choose each time you study: just the cards that are due, or the whole deck."]
    ],
    "1.15.10": [
      ["Signature Sets", "Matching accessory sets for your companion, for holidays, seasons, nature and more, in the Style Shop."],
      ["Meet Rubi", "A squishy eraser who says mistakes are just practice joins the free companions."],
      ["A Better PDF Editor", "Edits keep your PDF's own fonts and spacing, and Shrink to Fit makes longer text fit its line."]
    ],
    "1.15.9": [
      ["Learn and Match Earn Credits", "Every card you learn and every pair you match earns credits for your companion's wardrobe."],
      ["Patterns for More Outfits", "Stripes, dots, plaid and stars on 46 accessories, Legendary and Epic ones included."],
      ["New Companions to Buy", "Hilo, Sum and Packy are now yours to buy with credits."]
    ],
    "1.15.8": [
      ["Invite Friends, Get Pro Free", "Share your link: when 3 friends join, you get a month of Pro.", {label: "Invite Friends", act: "invite-friends"}],
      ["Quizzes That Fit Your Field", "Exam styles for your major (USMLE, NCLEX, CPA, the Bar and more), and several question formats at once."],
      ["Your Own Order", "Drag Concept Maps, Presentations and Writing cards into the order you like."]
    ]
  };
  // The iPhone and iPad app has its own version number and its own notes: under "iosVersion" in package.json. A version with no
  // notes here shows nothing, rather than the website's notes from an earlier release.
  const NOTES_IOS = {
    "1.4": [
      ["Faster on iPhone and iPad", "The Style Shop, the wardrobe and every tab open in about half the time."],
      ["Focus Timer Dial", "See your session count down on the Lock Screen and in the Dynamic Island."],
      ["Set Cards Aside", "Suspend a flashcard to keep it out of reviews, and bring it back whenever you like."]
    ]
  };
  const newVer = () => iosVer() || ver();
  // (a brand-new install counts for its first two days, even once the welcome setup has added courses and tasks)
  const freshInstall = () => { try { const e = window.SBESS && SBESS.state(); return !!e && e.why === "new" && Date.now() - (e.at || 0) < 2 * 864e5; } catch (e) { return false; } };
  const isNewcomer = () => { try { return freshInstall() || (!tasksArr().length && !decksArr().length); } catch (e) { return true; } };
  function whatsNewDue(){
    const v = newVer(), seen = ls.json(NEW_KEY) || {}, notes = native() === "ios" ? NOTES_IOS[iosVer()] : NOTES[v];
    if (!notes || seen.v === v) return null;
    if (!seen.v && isNewcomer()) { ls.set(NEW_KEY, JSON.stringify({v})); return null; }   // a brand-new student has nothing to compare with
    return notes;
  }
  function whatsNew(notes){
    ls.set(NEW_KEY, JSON.stringify({v: newVer()})); window.__sbWhatsNewShown = true;   // one card a visit: the survey (99-pmf.js) waits
    openSheet(`<form class="sheet wn-sheet">${head("What's New in Studyboard")}<div class="sheet-body"><ul class="wn-list">${notes.map(n => `<li><b>${esc(n[0])}</b><span>${esc(n[1])}</span>${n[2] ? `<button type="button" class="link-btn" data-act="${esc(n[2].act)}">${esc(n[2].label)}</button>` : ""}</li>`).join("")}</ul>
      <p class="mini">Version ${esc(newVer())}</p></div><div class="sheet-foot"><span class="spacer"></span><button type="button" class="btn primary" data-act="close">Got It</button></div></form>`);
    const done = () => { dlg.removeEventListener("close", done); setTimeout(() => fire("good-moment", "whats-new"), 600); };
    dlg.addEventListener("close", done);
  }
  // when nothing else is on screen: no open sheet, no onboarding, the page visible; tried for up to a minute
  let tries = 0;
  function maybeWhatsNew(){
    // tests and the design previews never get it (a browser driven by a test says so in navigator.webdriver), unless a test asks
    if ((quiet() || navigator.webdriver) && !window.__SB_WHATSNEW_TEST) return;
    const notes = whatsNewDue(); if (!notes) return;
    const busyNow = document.hidden || document.querySelector("dialog[open]") || document.querySelector(".ob-wrap, .tour-pop, #sbUpd");
    if (busyNow) { if (++tries < 12) setTimeout(maybeWhatsNew, 5000); return; }
    whatsNew(notes);
  }
  setTimeout(maybeWhatsNew, 4000);
  if (window.__SB_TEST) window.__sbLaunch = {whatsNewDue, maybeWhatsNew, applyPolicy, NOTES, NOTES_IOS};

  hook("act", act => {
    if (act === "sb-update") { doUpdate(); return true; }
    if (act === "usage-toggle") {
      const on = !useOn(); ls.set(USE_PREF, on ? "on" : "off");
      if (!on) { ls.del(USE_KEY); ls.del(USE_SEND); }
      toast(on ? "Anonymous usage totals are on" : "Anonymous usage totals are off");
      setTimeout(menuSheet, 40); return true;
    }
    if (act === "invite-friends") { const go = () => inviteSheet(); if (dlg.open) { dlg.close(); setTimeout(go, 40); } else go(); return true; }
    return false;
  });
})();
