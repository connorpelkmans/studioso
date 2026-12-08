/* Launch Stats: the daily totals from supabase-launch.sql (studyboard_launch_stats), for the emails in studyboard_config
   'stats_viewers'. Uses the website's sign-in (the Account page), so signing in there is enough. */
(function () {
  "use strict";
  var cfg = window.STUDYBOARD_SITE || {}, $ = function (id) { return document.getElementById(id); };
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return {"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[c]; }); };
  var fmt = function (n) { return Number(n || 0).toLocaleString(); };
  var pct = function (a, b) { return b ? Math.round(100 * a / b) + "%" : "–"; };
  var dayName = function (d, long) { var x = new Date(d + "T12:00:00Z"); return x.toLocaleDateString(undefined, long ? {weekday: "short", month: "short", day: "numeric", timeZone: "UTC"} : {month: "short", day: "numeric", timeZone: "UTC"}); };
  function msg(html) { $("st-msg").hidden = false; $("st-msg").innerHTML = html; $("st-body").hidden = true; }

  if (!window.supabase || !cfg.SUPABASE_URL || !cfg.SUPABASE_ANON_KEY) { msg("This website isn't connected to the database yet (config.js)."); return; }
  var sb = window.supabase.createClient(String(cfg.SUPABASE_URL).replace(/\/+$/, ""), cfg.SUPABASE_ANON_KEY,
    {auth: {persistSession: true, autoRefreshToken: true, detectSessionInUrl: false, storageKey: "studyboard-site-auth"}});

  var data = null;
  function load() {
    var days = Number($("st-days").value) || 30;
    sb.auth.getSession().then(function (r) {
      var s = r && r.data && r.data.session;
      if (!s) { msg('<p><b>Sign in first.</b> Use the <a href="../account/">Account page</a> with the email that\'s on the stats list, then come back here.</p>'); return; }
      return sb.rpc("studyboard_launch_stats", {p_days: days}).then(function (res) {
        if (res.error) {
          msg(/not allowed|42501/.test(res.error.message + " " + res.error.code)
            ? "<p><b>" + esc(s.user.email) + " isn't on the stats list.</b> Add it in the Supabase SQL editor (see LAUNCH-STATS.md):</p><pre>insert into public.studyboard_config (key, value) values ('stats_viewers', '[\"" + esc(s.user.email) + "\"]')\n  on conflict (key) do update set value = excluded.value, updated_at = now();</pre>"
            : /does not exist|PGRST202/.test(res.error.message + " " + res.error.code) ? "<p>Run <code>supabase-launch.sql</code> in the Supabase SQL editor first.</p>" : "<p>Couldn't load the stats: " + esc(res.error.message) + "</p>");
          return;
        }
        data = res.data; draw(days);
      });
    }).catch(function (e) { msg("<p>Couldn't load the stats: " + esc(e && e.message) + "</p>"); });
  }

  function tile(label, value, sub) { return '<div class="st-tile"><span class="st-l">' + esc(label) + '</span><b class="st-v">' + value + "</b>" + (sub ? '<span class="st-s">' + sub + "</span>" : "") + "</div>"; }
  // a ranked list of horizontal bars (one colour; the label names each bar and the value is written beside it)
  function hbars(items, opts) {
    opts = opts || {};
    items = items.filter(function (x) { return x.v > 0; }).sort(function (a, b) { return b.v - a.v; });
    if (!items.length) return '<p class="st-empty">' + esc(opts.empty || "Nothing yet.") + "</p>";
    var more = items.slice(opts.max || 12), max = items[0].v;
    items = items.slice(0, opts.max || 12);
    if (more.length) items.push({label: "Other (" + more.length + ")", v: more.reduce(function (a, x) { return a + x.v; }, 0), sub: ""});
    return '<ul class="st-hb">' + items.map(function (x) {
      return '<li><span class="st-hl" title="' + esc(x.label) + '">' + esc(x.label) + '</span><span class="st-ht"><span class="st-hf" data-w="' + Math.max(0.5, Math.min(100, 100 * x.v / max)).toFixed(1) + '"></span></span>' +
        '<span class="st-hv">' + (opts.fmt ? opts.fmt(x.v) : fmt(x.v)) + (x.sub ? "<small>" + esc(x.sub) + "</small>" : "") + "</span></li>";
    }).join("") + "</ul>";
  }
  var FEATURES = {tab_board: "Board", tab_calendar: "Calendar", tab_schedule: "Schedule", tab_timeline: "Timeline", tab_courses: "Courses", tab_flashcards: "Flashcards tab",
    tab_notes: "Notes", tab_groups: "Groups", tab_companion: "Companion", tab_files: "Files", tab_emails: "Emails", tab_scrapbook: "Scrapbook", tab_archive: "Archive",
    study_cards: "Reviewed flashcards", focus: "Focus timer", ai: "AI features", study_room: "Study rooms", learn: "Learn mode", match: "Match game", exam_prep: "Exam Prep",
    writing_studio: "Writing Studio", concept_map: "Concept Maps", whiteboard: "Whiteboard", presentations: "Presentations", breakdown: "Task Breakdown",
    exam_sheet: "Exam Sheet", teach_back: "Teach Back", pdf_tools: "PDF Tools", invites: "Invite Friends", school_sync: "School Sync", review_asked: "Asked for a review"};
  var PLATFORMS = {web: "Website", app: "Installed web app", desktop: "Desktop app", ios: "iPhone and iPad", android: "Android", other: "Other"};
  var LANGS = {en: "English", es: "Spanish", fr: "French", de: "German", pt: "Portuguese", it: "Italian", nl: "Dutch", zh: "Chinese", ja: "Japanese", ko: "Korean",
    ar: "Arabic", hi: "Hindi", ru: "Russian", tr: "Turkish", pl: "Polish", vi: "Vietnamese", id: "Indonesian", th: "Thai", sv: "Swedish", uk: "Ukrainian", unknown: "Not given"};
  var share = function (a, b) { return b ? (a / b * 100 >= 10 ? Math.round(a / b * 100) : Math.round(a / b * 1000) / 10) + "%" : "–"; };

  // a bar chart of one measure (one series, one colour), with the value of the bar under the pointer
  function chart(title, key, rows, note) {
    var W = 640, H = 180, P = {l: 34, r: 6, t: 10, b: 24}, n = rows.length, max = 1;
    rows.forEach(function (r) { max = Math.max(max, Number(r[key]) || 0); });
    var step = Math.pow(10, Math.floor(Math.log10(max))), top = Math.ceil(max / step) * step; if (top / step > 5 && step >= 1) step = step * 2; top = Math.ceil(max / step) * step || 1;
    var bw = (W - P.l - P.r) / Math.max(n, 1), gap = Math.min(2, bw * 0.2), y = function (v) { return P.t + (H - P.t - P.b) * (1 - v / top); };
    var grid = "", bars = "", ticks = "";
    for (var g = 0; g <= top; g += step) grid += '<line x1="' + P.l + '" x2="' + (W - P.r) + '" y1="' + y(g) + '" y2="' + y(g) + '" class="st-grid"/><text x="' + (P.l - 6) + '" y="' + (y(g) + 4) + '" class="st-ax" text-anchor="end">' + fmt(g) + "</text>";
    rows.forEach(function (r, i) {
      var v = Number(r[key]) || 0, x = P.l + i * bw + gap / 2, h = Math.max(0, y(0) - y(v)), w = Math.max(1, bw - gap), rad = Math.min(4, w / 2, h);
      var path = h > 0 ? "M" + x + "," + y(0) + "V" + (y(v) + rad) + "Q" + x + "," + y(v) + " " + (x + rad) + "," + y(v) + "H" + (x + w - rad) + "Q" + (x + w) + "," + y(v) + " " + (x + w) + "," + (y(v) + rad) + "V" + y(0) + "Z" : "";
      bars += '<g class="st-bar" data-i="' + i + '"><rect x="' + (P.l + i * bw) + '" y="' + P.t + '" width="' + bw + '" height="' + (H - P.t - P.b) + '" class="st-hit"/>' + (path ? '<path d="' + path + '"/>' : "") + "</g>";
      if (n <= 16 || i % Math.ceil(n / 8) === 0) ticks += '<text x="' + (P.l + i * bw + bw / 2) + '" y="' + (H - 6) + '" class="st-ax" text-anchor="middle">' + esc(dayName(r.day)) + "</text>";
    });
    var total = rows.reduce(function (a, r) { return a + (Number(r[key]) || 0); }, 0);
    return '<figure class="st-chart" data-key="' + key + '"><figcaption><b>' + esc(title) + '</b><span>' + (note || "") + '</span></figcaption>' +
      '<div class="st-plot"><svg viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="' + esc(title) + ", daily, " + fmt(total) + ' in all">' + grid + bars + ticks + '</svg><div class="st-tip" hidden></div></div></figure>';
  }

  function draw(days) {
    $("st-msg").hidden = true; $("st-body").hidden = false;
    var t = data.today || {}, rows = (data.days || []).slice(), last = rows[rows.length - 1] || {};
    var invites = function (r) { return (Number(r.group_joins) || 0) + (Number(r.deck_adds) || 0); };
    var vs = function (k, f) { var v = f ? f(last) : last[k]; return rows.length ? "Yesterday " + fmt(v) : ""; };
    $("st-today").innerHTML =
      tile("Accounts Active", fmt(t.active_accounts), vs("active_accounts")) +
      tile("Devices Without an Account", fmt(t.devices_no_account), vs("devices_no_account")) +
      tile("New Accounts", fmt(t.signups), vs("signups")) +
      tile("Decks Studied", fmt(t.decks_studied), vs("decks_studied")) +
      tile("Quizzes Taken", fmt(t.quizzes), vs("quizzes")) +
      tile("Joined a Group or Added a Deck", fmt(invites(t)), vs(null, invites)) +
      tile("Joined From an Invite", fmt(t.invite_joins), vs("invite_joins"));

    // coming back: per cohort day, the share active 1, 7 and 30 days later (cohorts that have reached that age)
    var size = {}, act = {}, today = new Date().toISOString().slice(0, 10);
    rows.forEach(function (r) { size[r.day] = Number(r.signups) || 0; });
    (data.cohorts || []).forEach(function (c) { var age = Math.round((Date.parse(c.day) - Date.parse(c.cohort)) / 864e5); (act[c.cohort] = act[c.cohort] || {})[age] = c.active; });
    var ret = [1, 7, 30].map(function (k) {
      var made = 0, back = 0;
      Object.keys(size).forEach(function (d) { if (Date.parse(d) + k * 864e5 < Date.parse(today)) { made += size[d]; back += (act[d] && act[d][k]) || 0; } });
      return {k: k, made: made, back: back};
    });
    $("st-ret").innerHTML = ret.map(function (r) { return tile("After " + (r.k === 1 ? "1 Day" : r.k + " Days"), pct(r.back, r.made), r.made ? fmt(r.back) + " of " + fmt(r.made) + " new accounts" : "Not enough days yet"); }).join("");

    // weekly and monthly actives (saved in the nightly count)
    var wk = rows.filter(function (r) { return r.active_30d != null; }), wl = wk[wk.length - 1] || {};
    $("st-active").innerHTML = tile("Active in the Last 7 Days", wl.day ? fmt(wl.active_7d) : "–", wl.day ? "Up to " + dayName(wl.day) : "Counted from tonight") +
      tile("Active in the Last 30 Days", wl.day ? fmt(wl.active_30d) : "–", wl.day ? "Up to " + dayName(wl.day) : "") +
      tile("Daily ÷ Monthly", wl.day ? pct(wl.active_accounts, wl.active_30d) : "–", wl.day ? "20% or more is healthy for a study app" : "");

    // first day setup: only days the nightly count has measured (new_with_* is empty on days saved before this was added)
    var measured = rows.filter(function (r) { return r.new_with_course != null; }), made = measured.reduce(function (a, r) { return a + (Number(r.signups) || 0); }, 0);
    $("st-setup").innerHTML = [["new_with_course", "Added a Course"], ["new_with_task", "Added a Task"], ["new_with_deck", "Added a Deck"]].map(function (c) {
      var k = measured.reduce(function (a, r) { return a + (Number(r[c[0]]) || 0); }, 0);
      return tile(c[1], pct(k, made), made ? fmt(k) + " of " + fmt(made) + " new accounts" : "Not enough days yet");
    }).join("");

    // plans: the latest night's count, and the change over the period
    var planRows = rows.filter(function (r) { return r.paying != null; }), pl = planRows[planRows.length - 1] || {}, pf = planRows[0] || {};
    var delta = function (k) { if (planRows.length < 2) return ""; var d = (Number(pl[k]) || 0) - (Number(pf[k]) || 0); return (d > 0 ? "+" : "") + fmt(d) + " since " + dayName(pf.day); };
    $("st-plans").innerHTML = tile("Paying Now", fmt(t.paying), delta("paying")) + tile("On a Free Trial", fmt(t.trials), delta("trials")) +
      tile("Paying, of All Accounts", pct(t.paying, (data.totals || {}).accounts), fmt((data.totals || {}).accounts) + " accounts");

    // usage totals: features, focus and flashcards from devices that share them; versions and device kinds from the check-in
    var U = (data.usage && data.usage.rows) || [], since = rows.length ? rows[0].day : "", byKind = {}, perDay = {};
    U.forEach(function (u) { if (since && u.day < since) return; var m = byKind[u.kind] = byKind[u.kind] || {}; m[u.key] = (m[u.key] || 0) + Number(u.n || 0);
      if (u.kind === "sum") (perDay[u.day] = perDay[u.day] || {})[u.key] = Number(u.n || 0); });
    var sums = byKind.sum || {}, reports = sums.reports || 0;
    rows.forEach(function (r) { var p = perDay[r.day] || {}; r.focus_minutes = p.focus_minutes || 0; r.cards_reviewed = p.cards_reviewed || 0; r.reports = p.reports || 0; });
    $("st-use-note").textContent = reports ? "From " + fmt(reports) + " daily reports by devices with Share Anonymous Usage Totals on (" + fmt(Math.round(reports / Math.max(1, Object.keys(perDay).length))) + " a day on average). Each device sends one list a day, so these are devices, not people."
      : "No usage reports yet. They come from versions with Share Anonymous Usage Totals, the day after each device uses Studyboard.";
    $("st-use-tiles").innerHTML = tile("Focus Minutes", fmt(sums.focus_minutes), reports ? fmt(Math.round((sums.focus_minutes || 0) / reports)) + " per reporting device a day" : "") +
      tile("Flashcards Reviewed", fmt(sums.cards_reviewed), reports ? fmt(Math.round((sums.cards_reviewed || 0) / reports)) + " per reporting device a day" : "") +
      tile("Devices Reporting", fmt(reports), "Device-days in this period");
    var F = byKind.feature || {}, obStart = F.ob_started || 0;
    $("st-ob").innerHTML = hbars([{label: "Started", v: obStart, sub: ""}, {label: "Finished", v: F.ob_finished || 0, sub: share(F.ob_finished || 0, obStart)},
      {label: "Skipped", v: F.ob_skipped || 0, sub: share(F.ob_skipped || 0, obStart)}], {empty: "No setups reported yet."});
    var skips = Object.keys(F).filter(function (k) { return /^ob_skip_at_/.test(k); }), skipAll = skips.reduce(function (a, k) { return a + F[k]; }, 0);
    var STEPS = {welcome: "Welcome", area: "Your Studies", courses: "Courses", theme: "Theme", hours: "Study Hours", reminders: "Reminders", ai: "AI", app: "Get the App", backups: "Backups", pro: "Free Pro Weeks"};
    $("st-ob-skip").innerHTML = hbars(skips.map(function (k) { var id = k.replace(/^ob_skip_at_/, ""); return {label: STEPS[id] || id, v: F[k], sub: share(F[k], skipAll)}; }), {empty: "No skips reported yet."});
    $("st-features").innerHTML = hbars(Object.keys(byKind.feature || {}).filter(function (k) { return !/^ob_/.test(k); }).map(function (k) { return {label: FEATURES[k] || k, v: byKind.feature[k], sub: ""}; }),
      {max: 40, fmt: function (v) { return share(v, reports); }, empty: "No usage reports yet."});
    var plat = {};
    (data.platforms || []).forEach(function (c) { if (since && c.day < since) return; plat[c.platform] = (plat[c.platform] || 0) + Number(c.n || 0); });
    var platAll = Object.keys(plat).reduce(function (a, k) { return a + plat[k]; }, 0);
    $("st-platforms").innerHTML = hbars(Object.keys(plat).map(function (k) { return {label: PLATFORMS[k] || k, v: plat[k], sub: share(plat[k], platAll)}; }));
    var vdays = U.filter(function (u) { return u.kind === "version"; }).map(function (u) { return u.day; }).sort(), vday = vdays[vdays.length - 1], vers = {};
    U.forEach(function (u) { if (u.kind === "version" && u.day === vday) vers[u.key] = Number(u.n || 0); });
    var vAll = Object.keys(vers).reduce(function (a, k) { return a + vers[k]; }, 0);
    $("st-ver-note").textContent = vday ? "Devices that checked in on " + dayName(vday, true) + (vday === new Date().toISOString().slice(0, 10) ? " (so far)" : "") : "Devices that checked in on the latest day";
    $("st-versions").innerHTML = hbars(Object.keys(vers).map(function (k) { return {label: k === "other" ? "Unknown" : k, v: vers[k], sub: share(vers[k], vAll)}; }), {empty: "No check-ins with a version yet."});
    var lg = byKind.lang || {}, lAll = Object.keys(lg).reduce(function (a, k) { return a + lg[k]; }, 0);
    $("st-langs").innerHTML = hbars(Object.keys(lg).map(function (k) { return {label: LANGS[k] || k, v: lg[k], sub: share(lg[k], lAll)}; }), {max: 10, empty: "No usage reports yet."});

    // what accounts have, invites, credits and health
    var X = data.usage || {}, lib = X.library || {}, kinds = lib.kinds || {}, acc = (data.totals || {}).accounts || 0, st = lib.storage || {};
    var gb = function (b) { b = Number(b) || 0; return b >= 1e9 ? (b / 1e9).toFixed(1) + " GB" : b >= 1e6 ? Math.round(b / 1e6) + " MB" : Math.round(b / 1e3) + " KB"; };
    $("st-lib-tiles").innerHTML = tile("In a Study Group", fmt(lib.in_groups), pct(lib.in_groups, acc) + " of accounts" + (lib.group_count != null ? ", " + fmt(lib.group_count) + " groups" : "")) +
      (lib.reminders != null ? tile("Reminders On", fmt(lib.reminders), pct(lib.reminders, acc) + " of accounts get push reminders") : "") +
      (lib.storage ? tile("Storage Used", gb((st.data_bytes || 0) + (st.file_bytes || 0) + (st.backup_bytes || 0)), gb(st.file_bytes) + " of files, from " + fmt(st.with_files) + " accounts") : "");
    var KN = {course: "A course", task: "A task", deck: "A flashcard deck", note: "A note", event: "A calendar event"};
    $("st-lib").innerHTML = hbars(Object.keys(KN).map(function (k) { return {label: KN[k], v: Number(kinds[k]) || 0, sub: pct(kinds[k], acc)}; }));
    var iv = X.invites || {};
    $("st-inv").innerHTML = hbars([{label: "Joined", v: Number(iv.joined) || 0, sub: ""}, {label: "Counted", v: Number(iv.counted) || 0, sub: pct(iv.counted, iv.joined)},
      {label: "Still waiting", v: Number(iv.waiting) || 0, sub: pct(iv.waiting, iv.joined)}, {label: "Held (own account)", v: Number(iv.held) || 0, sub: pct(iv.held, iv.joined)}], {empty: "No one joined from an invite in this period."});
    var cr = {earned: 0, bought: 0, spent: 0}, crDay = {};
    (X.credits || []).forEach(function (c) { if (since && c.day < since) return; ["earned", "bought", "spent"].forEach(function (k) { cr[k] += Number(c[k]) || 0; }); crDay[c.day] = Number(c.spent) || 0; });
    rows.forEach(function (r) { r.credits_spent = crDay[r.day] || 0; });
    $("st-credits").innerHTML = tile("Earned by Studying", fmt(cr.earned), "") + tile("Bought", fmt(cr.bought), "") +
      tile("Spent in the Shop", fmt(cr.spent), cr.earned + cr.bought ? pct(cr.spent, cr.earned + cr.bought) + " of what came in" : "");
    var ld = byKind.load || {}, ldAll = Object.keys(ld).reduce(function (a, k) { return a + ld[k]; }, 0);
    var LD = [["under_1s", "Under 1 second"], ["1_2s", "1 to 2 seconds"], ["2_4s", "2 to 4 seconds"], ["4_8s", "4 to 8 seconds"], ["over_8s", "Over 8 seconds"]];
    // in order of speed, not size (a ranked list would scramble the ranges)
    $("st-load").innerHTML = ldAll ? '<ul class="st-hb">' + LD.map(function (x) { var v = ld[x[0]] || 0, m = Math.max.apply(null, LD.map(function (y) { return ld[y[0]] || 0; }));
      return '<li><span class="st-hl">' + x[1] + '</span><span class="st-ht"><span class="st-hf" data-w="' + (v ? Math.max(0.5, 100 * v / m).toFixed(1) : 0) + '"></span></span><span class="st-hv">' + share(v, ldAll) + "<small>" + fmt(v) + "</small></span></li>"; }).join("") + "</ul>"
      : '<p class="st-empty">No usage reports yet.</p>';
    var dl = byKind.deleted || {}, dlAll = Object.keys(dl).reduce(function (a, k) { return a + dl[k]; }, 0);
    var DL = {same_day: "The same day", first_week: "In the first week", first_month: "In the first month", older: "Older"};
    $("st-deleted").innerHTML = hbars(Object.keys(dl).map(function (k) { return {label: DL[k] || k, v: dl[k], sub: share(dl[k], dlAll)}; }), {empty: "No accounts deleted in this period."});
    var fb = X.feedback || [], fbAll = fb.reduce(function (a, x) { return a + Number(x.n || 0); }, 0), fbOpen = fb.reduce(function (a, x) { return a + Number(x.open || 0); }, 0);
    $("st-feedback").innerHTML = hbars(fb.map(function (x) { return {label: x.category.charAt(0).toUpperCase() + x.category.slice(1), v: Number(x.n) || 0, sub: x.open ? "(" + fmt(x.open) + ")" : ""}; }), {empty: "No feedback in this period."});
    var signedUp = rows.reduce(function (a, r) { return a + (Number(r.signups) || 0); }, 0), fast = (ld.under_1s || 0) + (ld["1_2s"] || 0);
    $("st-health-tiles").innerHTML = tile("Opens in Under 2 Seconds", ldAll ? pct(fast, ldAll) : "–", ldAll ? fmt(ldAll) + " openings measured" : "") +
      tile("Accounts Deleted", fmt(dlAll), signedUp ? "vs " + fmt(signedUp) + " made" : "") +
      tile("Feedback Waiting", fmt(fbOpen), fmt(fbAll) + " sent this period") +
      tile("Review Prompts Shown", fmt(F.review_asked), "In the phone and Mac apps");

    // upgrade offers (studyboard_upgrade_stats) and crash reports (client_errors), when set up
    var up = {};
    ((data.usage && data.usage.upgrades) || []).forEach(function (x) { var r = up[x.reason] = up[x.reason] || {shown: 0, note: 0, buy: 0, purchased: 0}; r[x.event] = (r[x.event] || 0) + Number(x.n || 0); });
    var upKeys = Object.keys(up).sort(function (a, b) { return up[b].shown - up[a].shown; }).slice(0, 25);
    $("st-upgrades").innerHTML = "<thead><tr><th>Offer</th><th>Shown</th><th>Price Tapped</th><th>Bought</th><th>Tapped</th></tr></thead><tbody>" +
      (upKeys.length ? upKeys.map(function (k) { var r = up[k]; return '<tr><td class="st-wrap">' + esc(k) + "</td><td>" + fmt(r.shown) + "</td><td>" + fmt(r.buy) + "</td><td>" + fmt(r.purchased) + "</td><td>" + pct(r.buy, r.shown) + "</td></tr>"; }).join("")
        : '<tr><td colspan="5" class="st-dim">No offers counted in this period (or Pro isn\'t on sale).</td></tr>') + "</tbody>";
    var er = {}, verAll = {};
    ((data.usage && data.usage.errors) || []).forEach(function (x) { var r = er[x.release] = er[x.release] || {n: 0, kinds: 0}; r.n += Number(x.n || 0); r.kinds = Math.max(r.kinds, Number(x.kinds || 0)); });
    U.forEach(function (u) { if (u.kind === "version" && (!since || u.day >= since)) verAll[u.key] = (verAll[u.key] || 0) + Number(u.n || 0); });
    var erKeys = Object.keys(er).sort(function (a, b) { return er[b].n - er[a].n; }).slice(0, 15);
    $("st-errors").innerHTML = "<thead><tr><th>Version</th><th>Reports</th><th>Different Bugs (Most in a Day)</th><th>Per 100 Devices</th></tr></thead><tbody>" +
      (erKeys.length ? erKeys.map(function (k) { var dv = verAll[String(k).split("+")[0]] || verAll[k] || 0;
        return "<tr><td>" + esc(k) + "</td><td>" + fmt(er[k].n) + "</td><td>" + fmt(er[k].kinds) + "</td><td>" + (dv ? (Math.round(er[k].n / dv * 1000) / 10).toLocaleString() : "–") + "</td></tr>"; }).join("")
        : '<tr><td colspan="4" class="st-dim">No crash reports in this period.</td></tr>') + "</tbody>";

    // the page's security rules refuse style="" in markup, so the bars' widths are set here
    Array.prototype.forEach.call(document.querySelectorAll(".st-hf[data-w]"), function (el) { el.style.width = el.getAttribute("data-w") + "%"; });

    $("st-charts").innerHTML =
      chart("Accounts Active", "active_accounts", rows, "Opened Studyboard or saved something") +
      chart("Devices Without an Account", "devices_no_account", rows, "Counted once a day per device, nothing kept") +
      chart("New Accounts", "signups", rows, "Accounts made that day") +
      chart("Decks Studied", "decks_studied", rows, "Decks with a card reviewed that day") +
      chart("Quizzes Taken", "quizzes", rows, "Quizzes finished that day") +
      chart("Joined From an Invite", "invite_joins", rows, "New accounts that opened a friend's link") +
      chart("Focus Minutes", "focus_minutes", rows, "From devices that share usage totals") +
      chart("Flashcards Reviewed", "cards_reviewed", rows, "From devices that share usage totals") +
      chart("Paying Accounts", "paying", rows, "Counted each night") +
      chart("Active in the Last 7 Days", "active_7d", rows, "Accounts that saved something that week") +
      chart("Credits Spent", "credits_spent", rows, "In the companion shop");
    wireTips(rows);

    var cr = Object.keys(size).sort().reverse();
    $("st-cohorts").innerHTML = "<thead><tr><th>Day</th><th>New Accounts</th><th>After 1 Day</th><th>After 7 Days</th><th>After 30 Days</th></tr></thead><tbody>" +
      (cr.length ? cr.map(function (d) { var a = act[d] || {}, cell = function (k) { return Date.parse(d) + k * 864e5 < Date.parse(today) ? pct(a[k] || 0, size[d]) : '<span class="st-dim">…</span>'; };
        return "<tr><td>" + esc(dayName(d, true)) + "</td><td>" + fmt(size[d]) + "</td><td>" + cell(1) + "</td><td>" + cell(7) + "</td><td>" + cell(30) + "</td></tr>"; }).join("")
        : '<tr><td colspan="5" class="st-dim">No finished days yet.</td></tr>') + "</tbody>";

    var cols = [["active_accounts", "Accounts Active"], ["devices_no_account", "Devices, No Account"], ["devices_account", "Devices, Signed In"], ["signups", "New Accounts"],
      ["people_studied", "People Who Studied"], ["decks_studied", "Decks Studied"], ["quizzes", "Quizzes"], ["group_joins", "Group Joins"], ["deck_adds", "Decks Added"], ["invite_joins", "From Invites"],
      ["new_with_course", "New, Added a Course"], ["new_with_task", "New, Added a Task"], ["new_with_deck", "New, Added a Deck"], ["paying", "Paying"], ["trials", "On a Trial"],
      ["active_7d", "Active, 7 Days"], ["active_30d", "Active, 30 Days"], ["reports", "Usage Reports"], ["focus_minutes", "Focus Minutes"], ["cards_reviewed", "Cards Reviewed"]];
    $("st-days-table").innerHTML = "<thead><tr><th>Day</th>" + cols.map(function (c) { return "<th>" + c[1] + "</th>"; }).join("") + "</tr></thead><tbody>" +
      rows.slice().reverse().map(function (r) { return "<tr><td>" + esc(dayName(r.day, true)) + "</td>" + cols.map(function (c) { return "<td>" + fmt(r[c[0]]) + "</td>"; }).join("") + "</tr>"; }).join("") + "</tbody>";

    var tot = data.totals || {}, pol = data.versions || {};
    $("st-foot").innerHTML = fmt(tot.accounts) + " accounts in all · " + fmt(tot.invite_rewards) + " free months earned from invites · Update rule: " +
      (pol && Object.keys(pol).length ? "<code>" + esc(JSON.stringify(pol)) + "</code>" : "none (every version syncs)") + ". Days are UTC; today's numbers are so far.";
    $("st-sub").textContent = "Totals only, the last " + days + " days. No one is tracked.";
  }

  function wireTips(rows) {
    Array.prototype.forEach.call(document.querySelectorAll(".st-chart"), function (fig) {
      var tip = fig.querySelector(".st-tip"), key = fig.getAttribute("data-key"), plot = fig.querySelector(".st-plot");
      var show = function (g) {
        Array.prototype.forEach.call(fig.querySelectorAll(".st-bar.on"), function (x) { x.classList.remove("on"); });
        if (!g) { tip.hidden = true; return; }
        var r = rows[Number(g.getAttribute("data-i"))]; g.classList.add("on");
        tip.innerHTML = "<span>" + esc(dayName(r.day, true)) + "</span><b>" + fmt(r[key]) + "</b>"; tip.hidden = false;
        var b = g.getBoundingClientRect(), p = plot.getBoundingClientRect(), x = b.left - p.left + b.width / 2;
        tip.style.left = Math.max(40, Math.min(p.width - 40, x)) + "px";
      };
      plot.addEventListener("pointermove", function (e) { show(e.target.closest ? e.target.closest(".st-bar") : null); });
      plot.addEventListener("pointerleave", function () { show(null); });
    });
  }

  $("st-days").addEventListener("change", load);
  load();
})();
