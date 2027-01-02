/* Launch Stats: the daily totals from supabase-launch.sql (studyboard_launch_stats), for the emails in studyboard_config
   'stats_viewers'. Uses the website's sign-in (the Account page), so signing in there is enough. */
(function () {
  "use strict";
  var cfg = window.STUDYBOARD_SITE || {}, $ = function (id) { return document.getElementById(id); };
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return {"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[c]; }); };
  var fmt = function (n) { return Number(n || 0).toLocaleString(); };
  var pct = function (a, b) { return Number(b) ? Math.round(100 * (Number(a) || 0) / b) + "%" : "–"; };
  var dayName = function (d, long) { var x = new Date(d + "T12:00:00Z"); return x.toLocaleDateString(undefined, long ? {weekday: "short", month: "short", day: "numeric", timeZone: "UTC"} : {month: "short", day: "numeric", timeZone: "UTC"}); };
  function msg(html) { $("st-msg").hidden = false; $("st-msg").innerHTML = html; $("st-body").hidden = true; }

  if (!window.supabase || !cfg.SUPABASE_URL || !cfg.SUPABASE_ANON_KEY || /YOUR-/.test(cfg.SUPABASE_URL + cfg.SUPABASE_ANON_KEY)) { msg("This website isn't connected to the database yet (config.js)."); return; }
  var sb = window.supabase.createClient(String(cfg.SUPABASE_URL).replace(/\/+$/, ""), cfg.SUPABASE_ANON_KEY,
    {auth: {persistSession: true, autoRefreshToken: true, detectSessionInUrl: false, storageKey: "studyboard-site-auth"}});

  var data = null, loads = 0;
  function load() {
    // a newer load (the range changed meanwhile) wins: an older, slower answer is dropped
    var days = Number($("st-days").value) || 30, mine = ++loads;
    sb.auth.getSession().then(function (r) {
      if (mine !== loads) return;
      var s = r && r.data && r.data.session;
      if (!s) { msg('<p><b>Sign in first.</b> Use the <a href="../account/">Account page</a> with the email that\'s on the stats list, then come back here.</p>'); return; }
      return sb.rpc("studyboard_launch_stats", {p_days: days}).then(function (res) {
        if (mine !== loads) return;
        if (res.error) {
          msg(/not allowed|42501/.test(res.error.message + " " + res.error.code)
            ? "<p><b>" + esc(s.user.email) + " isn't on the stats list.</b> Add it in the Supabase SQL editor (see LAUNCH-STATS.md):</p><pre>insert into public.studyboard_config (key, value) values ('stats_viewers', '[\"" + esc(s.user.email) + "\"]')\n  on conflict (key) do update set value = excluded.value, updated_at = now();</pre>"
            : /does not exist|PGRST202/.test(res.error.message + " " + res.error.code) ? "<p>Run <code>supabase-launch.sql</code> in the Supabase SQL editor first.</p>" : "<p>Couldn't load the stats: " + esc(res.error.message) + "</p>");
          return;
        }
        data = res.data; draw(days);
      });
    }).catch(function (e) { if (mine === loads) msg("<p>Couldn't load the stats: " + esc(e && e.message) + "</p>"); });
  }

  function tile(label, value, sub) { return '<div class="st-tile"><span class="st-l">' + esc(label) + '</span><b class="st-v">' + value + "</b>" + (sub ? '<span class="st-s">' + sub + "</span>" : "") + "</div>"; }
  // a ranked list of horizontal bars (one colour; the label names each bar and the value is written beside it)
  function hbars(items, opts) {
    opts = opts || {};
    // keep: in the order given, zeros included (steps and ranges, which a ranked list would scramble)
    if (opts.keep) { if (!items.some(function (x) { return x.v > 0; })) items = []; }
    else items = items.filter(function (x) { return x.v > 0; }).sort(function (a, b) { return b.v - a.v; });
    if (!items.length) return '<p class="st-empty">' + esc(opts.empty || "Nothing yet.") + "</p>";
    var more = items.slice(opts.max || 12), max = items.reduce(function (a, x) { return Math.max(a, x.v); }, 0);
    items = items.slice(0, opts.max || 12);
    if (more.length) items.push({label: "Other (" + more.length + ")", v: more.reduce(function (a, x) { return a + x.v; }, 0), sub: ""});
    return '<ul class="st-hb">' + items.map(function (x) {
      return '<li><span class="st-hl" title="' + esc(x.label) + '">' + esc(x.label) + '</span><span class="st-ht"><span class="st-hf" data-w="' + (x.v ? Math.max(0.5, Math.min(100, 100 * x.v / max)) : 0).toFixed(1) + '"></span></span>' +
        '<span class="st-hv">' + (opts.fmt ? opts.fmt(x.v) : fmt(x.v)) + (x.sub ? "<small>" + esc(x.sub) + "</small>" : "") + "</span></li>";
    }).join("") + "</ul>";
  }
  var FEATURES = {tab_board: "Board", tab_calendar: "Calendar", tab_schedule: "Schedule", tab_timeline: "Timeline", tab_courses: "Courses", tab_flashcards: "Flashcards tab",
    tab_notes: "Notes", tab_groups: "Groups", tab_companion: "Companion", tab_files: "Files", tab_emails: "Emails", tab_scrapbook: "Scrapbook", tab_archive: "Archive", tab_crunch: "Crunch Forecast",
    study_cards: "Reviewed flashcards", focus: "Focus timer", ai: "AI features", study_room: "Study rooms", learn: "Learn mode", match: "Match game", exam_prep: "Exam Prep",
    writing_studio: "Writing Studio", concept_map: "Concept Maps", whiteboard: "Whiteboard", presentations: "Presentations", breakdown: "Task Breakdown",
    exam_sheet: "Exam Sheet", teach_back: "Teach Back", pdf_tools: "PDF Tools", invites: "Invite Friends", school_sync: "School Sync", review_asked: "Asked for a review",
    syllabus_import: "Import Syllabus", class_recordings: "Class recordings", calls: "Study calls", listen: "Listen", calendar_sync: "Calendar sync", make_cards: "Make Cards", shared_library: "Shared Library",
    autopilot: "Autopilot", wrap_up: "Wrap Up"};
  // where a new device came from (src/js/99-launch.js, cameFrom); any other name is a word you put in a link (?src=)
  var SOURCES = {search: "Search engine", tiktok: "TikTok", instagram: "Instagram", youtube: "YouTube", reddit: "Reddit", discord: "Discord", x: "X", facebook: "Facebook", threads: "Threads", pinterest: "Pinterest",
    linkedin: "LinkedIn", producthunt: "Product Hunt", ai_chat: "AI chat", friend: "A friend's link", direct: "Typed in or saved", website: "Typed in, then the website", other: "Another site"};
  var SIGNIN = {google: "Google", apple: "Apple", azure: "Microsoft", email: "Email and password"};
  var CONNECT = {two_devices: "A second device", school_sync: "School Sync", calendar_sync: "Calendar sync", quick_capture: "Quick Capture", friend: "A friend", shared: "Something shared"};
  var SYSTEMS = {canvas: "Canvas", brightspace: "Brightspace", blackboard: "Blackboard", moodle: "Moodle", schoology: "Schoology", classroom: "Google Classroom"};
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
    return '<figure class="st-chart" data-key="' + key + '"><figcaption><b>' + esc(title) + '</b><span>' + (note || "") + (n && rows[0].week ? (AVERAGE[key] ? ", average day each week" : LAST[key] ? ", at the end of each week" : ", each week") : "") + '</span></figcaption>' +
      '<div class="st-plot"><svg viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="' + esc(title) + (n && rows[0].week ? ", weekly, " : ", daily, ") + (AVERAGE[key] || LAST[key] ? "latest " + fmt(rows[n - 1] && rows[n - 1][key]) : fmt(total) + " in all") + '">' + grid + bars + ticks + '</svg><div class="st-tip" hidden></div></div></figure>';
  }

  // over 3 months, the charts show weeks: a week's total, the average day for counts of people, or the week's last count
  var AVERAGE = {active_accounts: 1, devices_no_account: 1}, LAST = {paying: 1, active_7d: 1};
  function weeks(rows) {
    if (rows.length <= 92) return rows;
    var out = [];
    for (var end = rows.length; end - 7 >= 0; end -= 7) {
      var part = rows.slice(end - 7, end), w = {day: part[0].day, week: true};
      Object.keys(part[6]).forEach(function (k) {
        if (k === "day") return;
        var v = part.map(function (r) { return r[k]; }).filter(function (x) { return x != null; }).map(Number), sum = v.reduce(function (a, x) { return a + x; }, 0);
        w[k] = LAST[k] ? v[v.length - 1] : AVERAGE[k] ? Math.round(sum / Math.max(1, v.length)) : sum;
      });
      out.unshift(w);
    }
    return out;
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
    (data.cohorts || []).forEach(function (c) { var age = Math.round((Date.parse(c.day) - Date.parse(c.cohort)) / 864e5); (act[c.cohort] = act[c.cohort] || {})[age] = Number(c.active) || 0; });
    var ret = [1, 7, 30].map(function (k) {
      var made = 0, back = 0;
      Object.keys(size).forEach(function (d) { if (Date.parse(d) + k * 864e5 < Date.parse(today)) { made += size[d]; back += (act[d] && act[d][k]) || 0; } });
      return {k: k, made: made, back: back};
    });
    $("st-ret").innerHTML = ret.map(function (r) { return tile("After " + (r.k === 1 ? "1 Day" : r.k + " Days"), pct(r.back, r.made), r.made ? fmt(r.back) + " of " + fmt(r.made) + " new accounts" : "Not enough days yet"); }).join("");

    // getting set up: of the new accounts in the period, the share set up within 24 hours, and coming back 7 and 30 days later,
    // set up or not (cohorts that have reached that age; the 7- and 30-day split starts from the day this was added)
    var su = (data.setup || []).filter(function (x) { return Date.parse(x.cohort) >= Date.parse(today) - days * 864e5; });
    var sum = function (k, f) { return su.reduce(function (a, x) { return a + (f && !f(x) ? 0 : Number(x[k]) || 0); }, 0); };
    var aged = function (k) { return function (x) { return x[k] != null && Date.parse(x.cohort) + (k === "d7_set_up" ? 7 : 30) * 864e5 < Date.parse(today); }; };
    var back = function (k) {
      var f = aged(k + "_set_up"), sMade = sum("set_up", f), oMade = sum("signups", f) - sMade, sBack = sum(k + "_set_up", f), oBack = sum(k + "_other", f);
      return sMade + oMade ? pct(sBack, sMade) + " vs " + pct(oBack, oMade) : "–";
    };
    var backSub = function (k) { var f = aged(k + "_set_up"), m = sum("signups", f); return m ? "Set up vs not, of " + fmt(m) + " new accounts" : "Not enough days yet"; };
    $("st-setup").innerHTML =
      tile("Set Up in 24 Hours", pct(sum("set_up"), sum("signups")), fmt(sum("set_up")) + " of " + fmt(sum("signups")) + " new accounts") +
      tile("Back After 7 Days", back("d7"), backSub("d7")) +
      tile("Back After 30 Days", back("d30"), backSub("d30"));

    var sv = data.survey || {};
    $("st-pmf").innerHTML =
      tile("Very Disappointed", pct(sv.very, sv.answers), fmt(sv.very) + " of " + fmt(sv.answers) + " answers" + (sv.answers && sv.answers < 40 ? " (too few to judge yet)" : "")) +
      tile("Somewhat Disappointed", pct(sv.somewhat, sv.answers), fmt(sv.somewhat) + " answers") +
      tile("Not Disappointed", pct(sv.not, sv.answers), fmt(sv.not) + " answers" + (sv.na ? " · " + fmt(sv.na) + " no longer use it" : ""));
    var label = {very: "Very", somewhat: "Somewhat", not: "Not", na: "No longer uses it"};
    $("st-pmf-more").innerHTML =
      ((sv.benefits || []).length ? '<h3 class="st-h3">What They Said</h3><div class="st-table-wrap"><table class="st-table st-wrap"><thead><tr><th>Day</th><th>Answer</th><th>Main benefit</th><th>What would make it better</th></tr></thead><tbody>' +
        sv.benefits.map(function (b) { return "<tr><td>" + esc(dayName(b.day, true)) + "</td><td>" + esc(label[b.answer] || b.answer) + "</td><td>" + esc(b.benefit || "") + "</td><td>" + esc(b.missing || "") + "</td></tr>"; }).join("") + "</tbody></table></div>" : "") +
      ((sv.calls || []).length ? '<h3 class="st-h3">Happy to Talk (15 Minutes)</h3><div class="st-table-wrap"><table class="st-table"><thead><tr><th>Email</th><th>Answer</th><th>Day</th></tr></thead><tbody>' +
        sv.calls.map(function (c) { return '<tr><td><a href="mailto:' + esc(c.email) + '">' + esc(c.email) + "</a></td><td>" + esc(label[c.answer] || c.answer) + "</td><td>" + esc(dayName(c.day, true)) + "</td></tr>"; }).join("") + "</tbody></table></div>" : "");
    // weekly and monthly actives (saved in the nightly count)
    var wk = rows.filter(function (r) { return r.active_30d != null; }), wl = wk[wk.length - 1] || {};
    $("st-active").innerHTML = tile("Active in the Last 7 Days", wl.day ? fmt(wl.active_7d) : "–", wl.day ? "Up to " + dayName(wl.day) : "Counted from tonight") +
      tile("Active in the Last 30 Days", wl.day ? fmt(wl.active_30d) : "–", wl.day ? "Up to " + dayName(wl.day) : "") +
      tile("Daily ÷ Monthly", wl.day ? pct(wl.active_accounts, wl.active_30d) : "–", wl.day ? "20% or more is healthy for a study app" : "");

    // first day setup: only days the nightly count has measured (new_with_* is empty on days saved before this was added)
    var measured = rows.filter(function (r) { return r.new_with_course != null; }), made = measured.reduce(function (a, r) { return a + (Number(r.signups) || 0); }, 0);
    $("st-firstday").innerHTML = [["new_with_course", "Added a Course"], ["new_with_task", "Added a Task"], ["new_with_deck", "Added a Deck"]].map(function (c) {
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
      {label: "Skipped", v: F.ob_skipped || 0, sub: share(F.ob_skipped || 0, obStart)}], {keep: true, empty: "No setups reported yet."});
    var skips = Object.keys(F).filter(function (k) { return /^ob_skip_at_/.test(k); }), skipAll = skips.reduce(function (a, k) { return a + F[k]; }, 0);
    var STEPS = {welcome: "Welcome", area: "Your Studies", courses: "Courses", theme: "Theme", hours: "Study Hours", reminders: "Reminders", ai: "AI", app: "Get the App", backups: "Backups", pro: "Free Pro Weeks"};
    $("st-ob-skip").innerHTML = hbars(skips.map(function (k) { var id = k.replace(/^ob_skip_at_/, ""); return {label: STEPS[id] || id, v: F[k], sub: share(F[k], skipAll)}; }), {empty: "No skips reported yet."});
    var from = Object.keys(F).filter(function (k) { return /^from_/.test(k); }), fromAll = from.reduce(function (a, k) { return a + F[k]; }, 0);
    $("st-sources").innerHTML = hbars(from.map(function (k) { var id = k.slice(5); return {label: Object.prototype.hasOwnProperty.call(SOURCES, id) ? SOURCES[id] : "Link: " + id.replace(/_/g, " "), v: F[k], sub: share(F[k], fromAll)}; }), {max: 20, empty: "None counted yet. This starts with the app version that has it."});
    $("st-features").innerHTML = hbars(Object.keys(byKind.feature || {}).filter(function (k) { return !/^(ob|from|hol|gift)_/.test(k); }).map(function (k) { return {label: FEATURES[k] || k, v: byKind.feature[k], sub: ""}; }),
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
    $("st-load").innerHTML = hbars(LD.map(function (x) { var v = ld[x[0]] || 0; return {label: x[1], v: v, sub: fmt(v)}; }), {keep: true, fmt: function (v) { return share(v, ldAll); }, empty: "No usage reports yet."});
    var dl = byKind.deleted || {}, dlAll = Object.keys(dl).reduce(function (a, k) { return a + dl[k]; }, 0);
    var DL = {same_day: "The same day", first_week: "In the first week", first_month: "In the first month", older: "Older"};
    $("st-deleted").innerHTML = hbars(Object.keys(dl).map(function (k) { return {label: DL[k] || k, v: dl[k], sub: share(dl[k], dlAll)}; }), {empty: "No accounts deleted in this period."});
    var fb = X.feedback || [], fbAll = fb.reduce(function (a, x) { return a + Number(x.n || 0); }, 0), fbOpen = fb.reduce(function (a, x) { return a + Number(x.open || 0); }, 0);
    $("st-feedback").innerHTML = hbars(fb.map(function (x) { return {label: x.category.charAt(0).toUpperCase() + x.category.slice(1), v: Number(x.n) || 0, sub: x.open ? "(" + fmt(x.open) + ")" : ""}; }), {empty: "No feedback in this period."});
    var signedUp = rows.reduce(function (a, r) { return a + (Number(r.signups) || 0); }, 0), fast = (ld.under_1s || 0) + (ld["1_2s"] || 0);
    var crashes = (X.errors || []).reduce(function (a, x) { return a + Number(x.n || 0); }, 0);
    $("st-health-tiles").innerHTML = tile("Opens in Under 2 Seconds", ldAll ? pct(fast, ldAll) : "–", ldAll ? fmt(ldAll) + " openings measured" : "") +
      tile("Accounts Deleted", fmt(dlAll), signedUp ? "vs " + fmt(signedUp) + " made" : "") +
      tile("Crash Reports", fmt(crashes), "This period, all versions");
    $("st-fb-tiles").innerHTML = tile("Feedback Waiting", fmt(fbOpen), "Still marked new") + tile("Sent This Period", fmt(fbAll), "") +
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

    // days of the week: the average of each, Monday first
    var wd = [1, 2, 3, 4, 5, 6, 0].map(function (d) {
      var on = rows.filter(function (r) { return new Date(r.day + "T12:00:00Z").getUTCDay() === d; });
      return {label: new Date(Date.UTC(2026, 0, 4 + d, 12)).toLocaleDateString(undefined, {weekday: "long", timeZone: "UTC"}), v: on.length ? on.reduce(function (x, r) { return x + (Number(r.active_accounts) || 0); }, 0) / on.length : 0};
    });
    $("st-weekday").innerHTML = hbars(rows.length >= 14 ? wd : [], {keep: true, fmt: function (v) { return (Math.round(v * 10) / 10).toLocaleString(); }, empty: "Shown from 2 weeks of days."});

    // the page's security rules refuse style="" in markup, so the bars' widths are set here
    widths();
    var W = weeks(rows);
    $("st-charts-overview").innerHTML = chart("Accounts Active", "active_accounts", W, "Opened Studyboard or saved something") +
      chart("Devices Without an Account", "devices_no_account", W, "Counted once a day per device, nothing kept");
    $("st-charts-new").innerHTML = chart("New Accounts", "signups", W, "Accounts made") +
      chart("Joined From an Invite", "invite_joins", W, "New accounts that opened a friend's link");
    $("st-charts-back").innerHTML = chart("Active in the Last 7 Days", "active_7d", W, "Accounts that saved something that week");
    $("st-charts-use").innerHTML = chart("Decks Studied", "decks_studied", W, "Decks with a card reviewed that day") +
      chart("Quizzes Taken", "quizzes", W, "Quizzes finished") +
      chart("Focus Minutes", "focus_minutes", W, "From devices that share usage totals") +
      chart("Flashcards Reviewed", "cards_reviewed", W, "From devices that share usage totals");
    $("st-charts-plans").innerHTML = chart("Paying Accounts", "paying", W, "Counted each night") +
      chart("Credits Spent", "credits_spent", W, "In the companion shop");
    wireTips(W);

    // each day's new accounts, or each week's when the period is over a month (a single day is too few to read much into)
    var byWeek = days > 30, groups = [], ds = Object.keys(size).sort();
    if (byWeek) for (var e = ds.length; e > 0; e -= 7) groups.push(ds.slice(Math.max(0, e - 7), e)); else groups = ds.reverse().map(function (d) { return [d]; });
    $("st-coh-h").textContent = byWeek ? "Each Week's New Accounts" : "Each Day's New Accounts";
    var cell = function (g, k) {
      var made = 0, back = 0, done = 0;
      g.forEach(function (d) { if (Date.parse(d) + k * 864e5 < Date.parse(today)) { done++; made += size[d]; back += (act[d] && act[d][k]) || 0; } });
      return done ? pct(back, made) : '<span class="st-dim">…</span>';
    };
    $("st-cohorts").innerHTML = "<thead><tr><th>" + (byWeek ? "Week of" : "Day") + "</th><th>New Accounts</th><th>After 1 Day</th><th>After 7 Days</th><th>After 30 Days</th></tr></thead><tbody>" +
      (groups.length ? groups.map(function (g) { return "<tr><td>" + esc(dayName(g[0], !byWeek)) + "</td><td>" + fmt(g.reduce(function (x, d) { return x + size[d]; }, 0)) + "</td><td>" + cell(g, 1) + "</td><td>" + cell(g, 7) + "</td><td>" + cell(g, 30) + "</td></tr>"; }).join("")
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
    $("st-sub").textContent = "Totals only, the last " + days + " days. No one is tracked. Reports shows what people chose to send.";
    glance(rows, days, null);
    loadStarter(days); loadMore(rows, days, loads); loadHoliday(loads); loadStyle(loads); if (!RP.asked) { RP.asked = true; loadReports(); }
  }
  function widths() { Array.prototype.forEach.call(document.querySelectorAll(".st-hf[data-w]"), function (el) { el.style.width = el.getAttribute("data-w") + "%"; }); }

  // this period in a few numbers, each against the same number of days before it (prev: studyboard_more_stats; null until it answers)
  function glance(rows, days, prev) {
    var sum = function (k) { return rows.reduce(function (a, r) { return a + (Number(r[k]) || 0); }, 0); }, n = Math.max(1, rows.length), acc = Number((data.totals || {}).accounts) || 0;
    var full = prev && rows.length >= days * 0.9 && prev.days >= days * 0.9;   // two whole periods, or the comparison would mislead
    var one = function (v) { return Math.round(v * 10) / 10; };
    var vs = function (now, was) { return !prev ? "" : !full ? "No full period before this one yet" : now === was ? "Same as before" : (now > was ? "Up from " : "Down from ") + was.toLocaleString(); };
    var total = function (label, k) { return tile(label, fmt(sum(k)), vs(sum(k), Number(prev && prev[k]) || 0)); };
    var daily = function (label, k) { var v = one(sum(k) / n); return tile(label, v.toLocaleString(), vs(v, one((Number(prev && prev[k]) || 0) / Math.max(1, (prev || {}).days || 1)))); };
    // the next round number of accounts, and when it comes if new accounts keep arriving at this period's pace
    var goal = [100, 250, 500, 1000, 2500, 5000, 10000, 25000, 50000, 100000, 250000, 500000, 1000000].filter(function (g) { return g > acc; })[0], pace = sum("signups") / n, left = pace && goal ? Math.ceil((goal - acc) / pace) : 0;
    var when = !left ? "No new accounts in this period" : left > 730 ? "Over 2 years away at this pace" : "Around " + new Date(Date.now() + left * 864e5).toLocaleDateString(undefined, {month: "short", day: "numeric", year: "numeric"}) + " at this pace";
    $("st-glance").innerHTML = total("New Accounts", "signups") + daily("Accounts Active a Day", "active_accounts") + daily("People Who Studied a Day", "people_studied") +
      total("Decks Studied", "decks_studied") + total("Quizzes Taken", "quizzes") + (goal ? tile("Next Milestone", fmt(goal), fmt(acc) + " accounts now. " + when) : "");
  }

  /* More figures (supabase-stats-more.sql, studyboard_more_stats): how far new accounts get, how they sign in, how recently accounts were
     active, what happens after the free weeks, the plan mix, connected features and school systems. Totals only. */
  var MORE = ["st-journey", "st-signin", "st-recent", "st-connect", "st-lms", "st-plan-mix", "st-after"];
  function loadMore(rows, days, mine) {
    MORE.forEach(function (id) { $(id).innerHTML = '<p class="st-empty">Loading…</p>'; });
    var fail = function (html) { if (mine === loads) MORE.forEach(function (id) { $(id).innerHTML = '<p class="st-empty">' + html + "</p>"; }); };
    sb.rpc("studyboard_more_stats", {p_days: days}).then(function (res) {
      if (mine !== loads) return;
      if (res.error) {
        fail(/does not exist|PGRST202|42883/.test(res.error.message + " " + res.error.code) ? "Run <code>supabase-stats-more.sql</code> to see this." : "Couldn't load this: " + esc(res.error.message));
        return;
      }
      drawMore(res.data || {}, rows, days);
    }).catch(function (e) { fail("Couldn't load this: " + esc(e && e.message)); });
  }
  function drawMore(m, rows, days) {
    var acc = Number((data.totals || {}).accounts) || 0, num = function (o, k) { return Number(o && o[k]) || 0; };
    glance(rows, days, m.previous || {days: 0});
    var j = m.journey || {}, made = num(j, "signups");
    // the last two steps only count accounts old enough to have got there, so their share is of those
    var step = function (label, k, of) { return {label: label, v: num(j, k), sub: of === 0 ? "too early" : pct(num(j, k), of == null ? made : of)}; };
    $("st-journey").innerHTML = hbars([step("Made an account", "signups"), step("Confirmed email", "confirmed"), step("Added something", "added"), step("Set up in 24 hours", "set_up"),
      step("Here after a week", "week", num(j, "week_of")), step("Here after a month", "month", num(j, "month_of")), step("Paying", "paying")], {keep: true, empty: "No new accounts in this period."}) +
      (made ? '<p class="st-fine">Here = saved something at least that long after signing up, as a share of the accounts old enough (' + fmt(j.week_of) + " and " + fmt(j.month_of) + ").</p>" : "");
    $("st-signin").innerHTML = hbars((m.signin || []).map(function (x) { return {label: SIGNIN[x.provider] || x.provider, v: Number(x.n) || 0, sub: "(" + fmt(x["new"]) + ")"}; }), {empty: "No accounts yet."});

    // last night's totals, and how each changed since the first ones kept in this period
    var now = m.now || {}, then = m.then || {}, since = m.then_day && m.then_day !== m.now_day ? m.then_day : "";
    var diff = function (g, k) { if (!since || !then[g]) return ""; var d = num(now[g], k) - num(then[g], k); return d ? (d > 0 ? "+" : "−") + fmt(Math.abs(d)) : ""; };
    var foot = function () { return since ? '<p class="st-fine">+ and − show the change since ' + esc(dayName(since)) + ".</p>" : ""; };
    $("st-recent").innerHTML = hbars([["week", "This week"], ["month", "1 to 4 weeks ago"], ["quarter", "1 to 3 months ago"], ["older", "Longer ago"], ["never", "Never saved anything"]].map(function (x) {
      return {label: x[1], v: num(now.recent, x[0]), sub: diff("recent", x[0])}; }), {keep: true, empty: "Counted from tonight."}) + foot();
    $("st-connect").innerHTML = hbars(Object.keys(CONNECT).map(function (k) { return {label: CONNECT[k], v: num(now.connect, k), sub: diff("connect", k)}; }), {fmt: function (v) { return share(v, acc); }, empty: "No one yet."}) + foot();
    $("st-lms").innerHTML = hbars(Object.keys(SYSTEMS).map(function (k) { return {label: SYSTEMS[k], v: num(now.lms, k), sub: diff("lms", k)}; }), {empty: "No one syncs a school system yet."});

    var p = m.plan || {}, pay = num(p, "paying");
    var list = function (o) { return o.filter(function (x) { return num(p, x[0]); }).map(function (x) { return x[1] + " " + fmt(p[x[0]]); }).join(" · "); };
    var where = list([["website", "Website"], ["apple", "App Store"], ["google", "Google Play"]]);
    $("st-plan-mix").innerHTML = hbars([["monthly", "Monthly"], ["quarterly", "Quarterly"], ["yearly", "Yearly"], ["lifetime", "Lifetime"], ["no_term", "Length not known"]].map(function (x) { return {label: x[1], v: num(p, x[0]), sub: share(num(p, x[0]), pay)}; }),
      {empty: "No one is paying yet."}) +
      '<ul class="st-facts"><li><b>' + fmt(p.ending) + "</b> set to end (renewal turned off)</li><li><b>" + fmt(p.lapsed) + "</b> used to pay</li><li><b>" + fmt(p.gifted) + "</b> on Pro from a code, an invite or a gift</li>" +
      (num(p, "plus") ? "<li><b>" + fmt(p.plus) + "</b> of those paying are on Plus</li>" : "") + (where ? "<li>Paid through: " + esc(where) + "</li>" : "") + "</ul>";
    var f = m.after || {}, ended = num(f, "ended");
    $("st-after").innerHTML = hbars([["paying", "Paying"], ["gifted", "On gifted Pro"], ["active", "Free, still active"], ["quiet", "Free, gone quiet"]].map(function (x) { return {label: x[1], v: num(f, x[0]), sub: pct(num(f, x[0]), ended)}; }),
      {keep: true, empty: "No free weeks ended in this period."}) + (ended ? '<p class="st-fine">' + fmt(ended) + " in all. Still active = saved something in the last 14 days.</p>" : "");
    widths();
  }

  /* Holiday themes' free days and holiday gifts (supabase-holiday-stats.sql, studyboard_holiday_stats). Totals only, newest first. */
  var HOL = {newyear: "New Year's Eve", lunarnewyear: "Lunar New Year", valentines: "Valentine's Day", ramadan: "Ramadan", holi: "Holi", stpatricks: "St. Patrick's Day", easter: "Easter", july4: "Fourth of July", midautumn: "Mid-Autumn",
    halloween: "Halloween", diadelosmuertos: "Día de los Muertos", diwali: "Diwali", thanksgiving: "Thanksgiving", hanukkah: "Hanukkah", xmas: "Christmas"};
  // the holidays in the order they come round, to sort by
  var HOL_AT = ["newyear", "lunarnewyear", "ramadan", "valentines", "stpatricks", "holi", "easter", "july4", "midautumn", "halloween", "diwali", "diadelosmuertos", "thanksgiving", "hanukkah", "xmas"];
  var GIFTS = {"2026": "Santa Hat (Christmas 2026)", ny2027: "New Year's Hat (2027)", val2027: "Candy Hearts (Valentine's Day 2027, Pro)", stp2027: "Leprechaun Hat (St. Patrick's Day 2027, Pro)", eas2027: "Chick Pin (Easter 2027, Pro)",
    jul2027: "Uncle Sam Hat (Fourth of July 2027, Pro)", hal2027: "Bat Bow Tie (Halloween 2027, Pro)", thx2027: "Leaf Garland (Thanksgiving 2027, Pro)", xm2027: "Tree Hat (Christmas 2027, Pro)"};
  function loadHoliday(mine) {
    var A = $("st-hol-themes"), B = $("st-hol-gifts"), say = function (h) { A.innerHTML = B.innerHTML = '<p class="st-empty">' + h + "</p>"; }; say("Loading…");
    sb.rpc("studyboard_holiday_stats").then(function (res) {
      if (mine !== loads) return;
      if (res.error) { say(/does not exist|PGRST202|42883/.test(res.error.message + " " + res.error.code) ? "Run <code>supabase-holiday-stats.sql</code> to see this." : "Couldn't load this: " + esc(res.error.message)); return; }
      var d = res.data || {}, N = function (x, k) { return Number(x[k]) || 0; };
      var cell = function (v, sub) { return "<td>" + fmt(v) + (sub ? ' <span class="st-dim">+' + fmt(sub) + "</span>" : "") + "</td>"; };
      var split = function (k) { var i = k.lastIndexOf("-"); return [k.slice(0, i), k.slice(i + 1)]; };
      var when = function (t) { var p = split(t.key); return Number(p[1]) * 100 + HOL_AT.indexOf(p[0]); };
      A.innerHTML = table(["Theme", "Saw the Popup", "Wore It", "Of Those Who Saw It", "Saw It End", "Tapped Get Pro", "Paying Now"], (d.themes || []).slice().sort(function (a, b) { return when(b) - when(a); }).map(function (t) {
        var p = split(t.key); return "<tr><td>" + esc((HOL[p[0]] || p[0]) + " " + p[1]) + "</td>" + cell(N(t, "seen"), N(t, "guests_seen")) + cell(N(t, "wore"), N(t, "guests_wore")) +
          "<td>" + (N(t, "seen") ? pct(N(t, "wore"), N(t, "seen")) : "–") + "</td>" + cell(N(t, "ended")) + cell(N(t, "pro"), N(t, "guests_pro")) + cell(N(t, "paying")) + "</tr>"; })) +
        '<p class="st-fine">Wore It includes people who picked it in the Style Shop. Paying Now is those who wore it and pay today.</p>';
      var order = Object.keys(GIFTS), at = function (g) { var i = order.indexOf(g.key); return i < 0 ? 99 : i; };   // (as listed above: oldest first)
      B.innerHTML = table(["Gift", "Opened", "Saw the Present"], (d.gifts || []).slice().sort(function (a, b) { return at(b) - at(a); }).map(function (g) {
        return "<tr><td>" + esc(GIFTS[g.key] || g.key) + "</td>" + cell(N(g, "opened"), N(g, "guests_opened")) + cell(N(g, "seen"), N(g, "guests_seen")) + "</tr>"; })) +
        '<p class="st-fine">Out of ' + fmt(N(d, "accounts")) + " accounts with something saved. Opened counts every gift so far; Saw the Present starts with the update that added this page.</p>";
    }).catch(function (e) { say("Couldn't load this: " + esc(e && e.message)); });
  }

  // Themes and companions in use (supabase-style-stats.sql counts them by id and place; names.js has the names). An account that never
  // picked a companion has its theme's first one
  function loadStyle(mine) {
    var A = $("st-themes"), B = $("st-comps"), say = function (h) { A.innerHTML = B.innerHTML = '<p class="st-empty">' + h + "</p>"; }; say("Loading…");
    sb.rpc("studyboard_style_stats").then(function (res) {
      if (mine !== loads) return;
      if (res.error) { say(/does not exist|PGRST202|42883/.test(res.error.message + " " + res.error.code) ? "Run <code>supabase-style-stats.sql</code> to see this." : "Couldn't load this: " + esc(res.error.message)); return; }
      var d = res.data || {}, T = (window.STYLE_NAMES || {}).themes || {}, C = (window.STYLE_NAMES || {}).companions || {}, N = function (x, k) { return Number(x[k]) || 0; };
      var has = function (o, k) { return Object.prototype.hasOwnProperty.call(o, k); }, all = N(d, "accounts"), off = N(d, "off"), on = all - off;
      var theme = function (k) { return k === "photo" ? "Your Photo" : k === "plain" ? "Plain themes" : has(T, k) ? T[k] : k; };
      var by = function (a, b) { return b.n - a.n || b.active - a.active || (a.name < b.name ? -1 : 1); };
      var used = (d.themes || []).map(function (t) { return {id: t.skin, name: theme(t.skin), n: N(t, "n"), active: N(t, "active"), paying: N(t, "paying"), chose: N(t, "chose")}; }).sort(by);
      var never = used.reduce(function (a, t) { return a + t.n - t.chose; }, 0);
      A.innerHTML = table(["Theme", "Accounts", "Share", "Active in 30 Days", "Paying Now"], used.map(function (t) {
        return "<tr><td>" + esc(t.name) + "</td><td>" + fmt(t.n) + "</td><td>" + pct(t.n, all) + "</td><td>" + fmt(t.active) + "</td><td>" + fmt(t.paying) + "</td></tr>"; })) +
        '<p class="st-fine">Out of ' + fmt(all) + " accounts with something saved. " + fmt(never) + " never picked a theme, so they have Classic. A theme that isn't listed has no one on it. Devices without an account aren't counted.</p>";
      // which companion: the theme's own set, or the plain one for themes without a set (a photo theme's are the person's own choice)
      var sum = {}, who = function (set, slot) {
        var l = has(C, set) ? C[set] : null, nm = l && l[slot], k = nm ? set + ":" + slot : "other";
        return sum[k] || (sum[k] = {name: nm || "Other", theme: nm ? theme(set) : "", n: 0, active: 0, paying: 0, picked: 0}); };
      (d.companions || []).forEach(function (c) {
        var own = Number(c.own), plain = Number(c.plain), mineSet = c.skin !== "plain" && has(C, c.skin);
        var x = c.skin === "photo" && own >= 0 ? who("", 0) : mineSet ? who(c.skin, Math.max(0, own)) : who("plain", Math.max(0, plain));
        x.n += N(c, "n"); x.active += N(c, "active"); x.paying += N(c, "paying"); });
      (d.picked || []).forEach(function (p) { if (has(C, p.theme) && C[p.theme][Number(p.slot)]) who(p.theme, Number(p.slot)).picked += N(p, "n"); });
      B.innerHTML = table(["Companion", "Theme", "Accounts", "Share", "Active in 30 Days", "Paying Now", "Picked by Hand"], Object.keys(sum).map(function (k) { return sum[k]; }).sort(function (a, b) { return by(a, b) || b.picked - a.picked; }).map(function (c) {
        return "<tr><td>" + esc(c.name) + "</td><td>" + (c.theme ? esc(c.theme) : "–") + "</td><td>" + fmt(c.n) + "</td><td>" + pct(c.n, on) + "</td><td>" + fmt(c.active) + "</td><td>" + fmt(c.paying) + "</td><td>" + fmt(c.picked) + "</td></tr>"; })) +
        '<p class="st-fine">' + fmt(off) + " of " + fmt(all) + " accounts turned their companion off; Share is of the rest. Each theme starts with its first companion, so Picked by Hand shows who people chose themselves, in any theme they've used. Other is a photo theme's, or an extra one.</p>";
    }).catch(function (e) { say("Couldn't load this: " + esc(e && e.message)); });
  }

  /* Reports (supabase-report-inbox.sql): what people wrote in Report a Bug or Send Feedback. Everything in one comes from whoever sent it,
     so it's only ever shown as text (esc), and a screenshot only as a picture. */
  var RP = {asked: false, n: 0, list: [], more: false, status: {}, category: {}};
  var RP_STATUS = {"new": "New", seen: "Seen", fixed: "Fixed", wontfix: "Won't Fix"}, RP_KIND = {bug: "Broken", ai: "AI Response", idea: "Idea", confusing: "Confusing", other: "Other"};
  var RP_INFO = {version: "App version", build: "Build", tab: "Page", plan: "Plan", platform: "System", ua: "Browser", screen: "Screen", lang: "Language", theme: "Theme", dark: "Light or dark", standalone: "Installed",
    online: "Online", signedIn: "Signed in", desktop: "Desktop app", iosVersion: "iPhone app", ai: "AI feature", at: "Written", ref: "Reference", trimmed: "Shortened"};
  var rpMissing = function (e) { return /does not exist|PGRST202|42883|42P01/.test(e.message + " " + e.code); };
  function loadReports(more) {
    var mine = ++RP.n, note = $("st-rp-note"), last = more && RP.list[RP.list.length - 1];
    note.textContent = "Loading…"; $("st-rp-more").disabled = true;
    return sb.rpc("studyboard_reports", {p_status: $("st-rp-status").value || null, p_category: $("st-rp-kind").value || null, p_search: $("st-rp-q").value.trim() || null, p_after: last ? last.id : null, p_limit: 25}).then(function (res) {
      if (mine !== RP.n) return;
      $("st-rp-more").disabled = false;
      if (res.error) { note.innerHTML = rpMissing(res.error) ? "Run <code>supabase-bug-reports.sql</code>, then <code>supabase-report-inbox.sql</code>, to see this." : "Couldn't load the reports: " + esc(res.error.message); if (!more) { RP.list = []; $("st-rp-list").innerHTML = ""; $("st-rp-more").hidden = true; } return; }
      var d = res.data || {}, got = d.reports || [], from = more ? RP.list.length : 0;
      RP.list = more ? RP.list.concat(got) : got; RP.more = !!d.more; RP.status = d.status || {}; RP.category = d.category || {};
      var html = got.map(function (r, i) { return reportHtml(r, from + i); }).join("");
      if (more) $("st-rp-list").insertAdjacentHTML("beforeend", html); else $("st-rp-list").innerHTML = html;
      $("st-rp-more").hidden = !RP.more; rpCounts();
      // the keyboard goes on to the first of the new ones (the button may be gone)
      if (more && got.length) { var c = $("st-rp-list").children[from]; if (c) c.focus({preventScroll: true}); }
    }).catch(function (e) { if (mine === RP.n) { $("st-rp-more").disabled = false; note.textContent = "Couldn't load the reports: " + (e && e.message); } });
  }
  function rpCounts() {
    var all = Object.keys(RP.status).reduce(function (a, k) { return a + Number(RP.status[k] || 0); }, 0), fresh = Number(RP.status["new"] || 0), b = $("st-t-reports-n");
    b.hidden = !fresh; b.innerHTML = fresh ? fmt(fresh) + '<span class="st-sr"> new</span>' : "";
    [["st-rp-status", RP.status, RP_STATUS], ["st-rp-kind", RP.category, RP_KIND]].forEach(function (x) {
      Array.prototype.forEach.call($(x[0]).options, function (o) { o.textContent = (o.value ? x[2][o.value] : "All") + " (" + fmt(o.value ? x[1][o.value] : all) + ")"; }); });
    var narrowed = $("st-rp-status").value || $("st-rp-kind").value || $("st-rp-q").value.trim();
    $("st-rp-note").textContent = !all ? "No reports yet." : !RP.list.length ? "No reports match." : "Showing " + fmt(RP.list.length) + (RP.more ? ", with more below" : narrowed ? " that match" : "") + ". " + fmt(fresh) + " of " + fmt(all) + " still new.";
  }
  function reportHtml(r, i) {
    var info = r.info && typeof r.info === "object" ? r.info : {}, errs = Array.isArray(info.errors) ? info.errors : [], when = new Date(r.at);
    var val = function (v) { return v === true ? "Yes" : v === false ? "No" : v && typeof v === "object" ? Object.keys(v).map(function (k) { return v[k]; }).join(" ") : String(v); };
    var keys = Object.keys(info).filter(function (k) { return k !== "errors" && info[k] !== "" && info[k] != null; });
    var order = Object.keys(RP_INFO); keys.sort(function (a, b) { return (order.indexOf(a) + 1 || 99) - (order.indexOf(b) + 1 || 99); });
    var facts = [info.version ? "Version " + info.version : "", info.tab ? "On " + info.tab : "", info.plan ? "Plan: " + info.plan : "", r.account ? "Signed in" : "No account"].filter(Boolean);
    return '<article class="st-card st-rp" tabindex="-1" data-i="' + i + '" data-status="' + esc(r.status) + '" aria-label="' + esc((RP_KIND[r.category] || r.category) + ", " + when.toLocaleDateString()) + '">' +
      '<div class="st-rp-top"><b class="st-rp-kind">' + esc(RP_KIND[r.category] || r.category) + '</b><time datetime="' + esc(r.at) + '">' + esc(when.toLocaleString(undefined, {dateStyle: "medium", timeStyle: "short"})) + "</time>" +
        '<label class="st-rp-mark"><span class="st-sr">Status</span><select data-rp="mark">' + Object.keys(RP_STATUS).map(function (k) { return '<option value="' + k + '"' + (k === r.status ? " selected" : "") + ">" + esc(RP_STATUS[k]) + "</option>"; }).join("") + "</select></label></div>" +
      '<p class="st-rp-text">' + esc(r.message) + "</p>" +
      (r.steps ? '<h3 class="st-rp-h">' + (r.category === "ai" ? "The AI Response" : "Steps to Make It Happen") + '</h3><p class="st-rp-text">' + esc(r.steps) + "</p>" : "") +
      '<p class="st-rp-facts">' + facts.map(esc).join(" · ") + "</p>" +
      (r.email ? '<p class="st-rp-facts">You can email them: <a href="mailto:' + encodeURIComponent(r.email).replace(/%40/g, "@") + '?subject=Your%20Studyboard%20report">' + esc(r.email) + "</a></p>" : "") +
      (r.shot ? '<button type="button" class="btn st-rp-shot" data-rp="shot">Show Screenshot</button>' : "") +
      '<details><summary>Technical Details' + (errs.length ? " (" + fmt(errs.length) + (errs.length === 1 ? " error)" : " errors)") : "") + "</summary>" +
        (errs.length ? '<h3 class="st-rp-h">Recent Errors</h3><ul class="st-rp-errs">' + errs.map(function (e) { e = e && typeof e === "object" ? e : {m: e}; return "<li><code>" + esc(e.m) + "</code>" + (e.ago ? " <small>" + esc(e.ago) + " before</small>" : "") + "</li>"; }).join("") + "</ul>" : "") +
        "<dl>" + keys.map(function (k) { return "<dt>" + esc(RP_INFO[k] || k) + "</dt><dd>" + esc(val(info[k])) + "</dd>"; }).join("") + "<dt>Report ID</dt><dd>" + esc(r.id) + "</dd></dl></details>" +
      '<p class="st-fine st-rp-say" role="status"></p></article>';
  }
  var rpOf = function (el) { var c = el.closest(".st-rp"); return c ? {card: c, r: RP.list[Number(c.getAttribute("data-i"))], say: c.querySelector(".st-rp-say")} : null; };
  // the status: the card stays where it is, even when it no longer matches what's being looked at, so a wrong pick is easy to put back
  $("st-rp-list").addEventListener("change", function (e) {
    if (e.target.getAttribute("data-rp") !== "mark") return;
    var x = rpOf(e.target), sel = e.target, to = sel.value, was = x.r.status; x.say.textContent = ""; sel.disabled = true;
    var back = function (t) { sel.disabled = false; sel.value = was; x.say.textContent = t; };
    sb.rpc("studyboard_report_mark", {p_id: x.r.id, p_status: to}).then(function (res) {
      if (res.error) { back("Couldn't save that: " + res.error.message); return; }
      if (res.data === false) { back("This report was already deleted."); return; }
      sel.disabled = false; x.r.status = to; x.card.setAttribute("data-status", to); x.say.textContent = "Marked " + RP_STATUS[to] + ".";
      RP.status[was] = Math.max(0, Number(RP.status[was] || 0) - 1); RP.status[to] = Number(RP.status[to] || 0) + 1; rpCounts();
    }).catch(function (err) { back("Couldn't save that: " + (err && err.message)); });
  });
  $("st-rp-list").addEventListener("click", function (e) {
    var b = e.target.closest('[data-rp="shot"]'); if (!b) return;
    var x = rpOf(b), img = x.card.querySelector(".st-rp-img");
    if (img) { img.hidden = !img.hidden; b.textContent = img.hidden ? "Show Screenshot" : "Hide Screenshot"; return; }
    b.disabled = true; x.say.textContent = "Loading…";
    sb.rpc("studyboard_report_shot", {p_id: x.r.id}).then(function (res) {
      b.disabled = false;
      if (res.error) { x.say.textContent = "Couldn't load the screenshot: " + res.error.message; return; }
      if (!/^data:image\/(jpeg|png|webp|gif);base64,/.test(res.data || "")) { x.say.textContent = res.data ? "This screenshot isn't a picture that can be shown." : "The screenshot was deleted."; return; }
      var i = document.createElement("img"); i.className = "st-rp-img"; i.alt = "Screenshot sent with this report"; i.src = res.data; b.insertAdjacentElement("afterend", i);
      b.textContent = "Hide Screenshot"; x.say.textContent = "";
    }).catch(function (err) { b.disabled = false; x.say.textContent = "Couldn't load the screenshot: " + (err && err.message); });
  });
  var rpWait = 0;
  $("st-rp-status").addEventListener("change", function () { loadReports(); });
  $("st-rp-kind").addEventListener("change", function () { loadReports(); });
  $("st-rp-q").addEventListener("input", function () { clearTimeout(rpWait); rpWait = setTimeout(loadReports, 300); });
  $("st-rp-bar").addEventListener("submit", function (e) { e.preventDefault(); clearTimeout(rpWait); loadReports(); });
  $("st-rp-more").addEventListener("click", function () { loadReports(true); });

  /* The tabs. The one that's open is in the address (stats/#plans), so a reload or a bookmark comes back to it. */
  var tabs = Array.prototype.slice.call(document.querySelectorAll(".st-tabs [role=tab]"));
  function openTab(id, focus) {
    var t = tabs.filter(function (x) { return x.getAttribute("data-tab") === id; })[0] || tabs[0], bar = t.parentNode, panel;
    tabs.forEach(function (x) {
      var on = x === t; x.setAttribute("aria-selected", String(on)); x.tabIndex = on ? 0 : -1;
      var p = $(x.getAttribute("aria-controls")); p.hidden = !on; if (on) panel = p;
    });
    if (focus) t.focus({preventScroll: true});
    // on a phone the row scrolls sideways: keep the open tab in view
    bar.scrollLeft = Math.max(0, t.offsetLeft - bar.offsetLeft - (bar.clientWidth - t.offsetWidth) / 2);
    // further down the page, a new tab starts at its top, just under the row
    var top = panel.getBoundingClientRect().top, under = bar.getBoundingClientRect().bottom;
    if (top < under) window.scrollBy({top: top - under, behavior: "instant"});
  }
  tabs.forEach(function (t, i) {
    var go = function (k) { var id = tabs[k].getAttribute("data-tab"); try { history.replaceState(history.state, "", "#" + id); } catch (e) {} openTab(id, true); };
    t.addEventListener("click", function () { go(i); });
    t.addEventListener("keydown", function (e) {
      var k = e.key === "ArrowRight" ? (i + 1) % tabs.length : e.key === "ArrowLeft" ? (i + tabs.length - 1) % tabs.length : e.key === "Home" ? 0 : e.key === "End" ? tabs.length - 1 : -1;
      if (k >= 0) { e.preventDefault(); go(k); }
    });
  });
  window.addEventListener("hashchange", function () { openTab(location.hash.slice(1)); });
  openTab(location.hash.slice(1));

  /* Starter AI (supabase-starter-analytics.sql, studyboard_starter_stats): what new accounts' first 2 months of AI for the Pro tools
     cost and lead to. Totals only; a count under 5 comes as "<5" and its rate as null, and is shown that way. Dollars are fine here. */
  function loadStarter(days) {
    var box = $("st-starter-body"); if (!box) return;
    sb.rpc("studyboard_starter_stats", {p_days: days}).then(function (res) {
      if (res.error) {
        box.innerHTML = /does not exist|PGRST202|42883/.test(res.error.message + " " + res.error.code) ? '<p class="st-dim">Run <code>supabase-starter-analytics.sql</code> to see this.</p>'
          : /not allowed|42501/.test(res.error.message + " " + res.error.code) ? '<p class="st-dim">Not on the stats list.</p>' : '<p class="st-dim">Couldn\'t load Starter AI: ' + esc(res.error.message) + "</p>";
        return;
      }
      box.innerHTML = starterHtml(res.data || {});
    }).catch(function (e) { box.innerHTML = '<p class="st-dim">Couldn\'t load Starter AI: ' + esc(e && e.message) + "</p>"; });
  }
  // a count as given: a number, or "<5"
  var cnt = function (v) { return v === "<5" ? '<span class="st-dim" title="Fewer than 5">&lt;5</span>' : v == null ? '<span class="st-dim">–</span>' : fmt(v); };
  var usd = function (v) { return v == null ? '<span class="st-dim">–</span>' : "$" + Number(v).toFixed(Number(v) < 0.1 ? 3 : 2); };
  var pctv = function (v) { return v == null ? '<span class="st-dim">–</span>' : Math.round(Number(v)) + "%"; };
  var TOOL = {exam: "Mock Exam and Prep Plan", paper: "Rubric Check", present: "Rehearse", capture: "Capture This Class", photo: "Photo to Note", tutor: "Tutor", solve: "Solve a Problem", teach: "Teach It Back", quiz: "Quiz Me", cards: "Cards", notes: "Notes", week: "Plan the Week", other: "Other", none: "Not named"};
  var BANDS = [["b0", "Nothing"], ["b2", "Under 2¢"], ["b4", "2 to 4¢"], ["b6", "4 to 6¢"], ["b8", "6 to 8¢"], ["b10", "8 to 10¢"]];
  var GROUP = function (g) {
    var m = /^(\w+):?(.*)$/.exec(String(g || "")) || [], k = m[1], v = m[2];
    if (k === "all") return "Everyone";
    if (k === "band") { var b = BANDS.filter(function (x) { return x[0] === v; })[0]; return "Used " + (b ? b[1].toLowerCase() : v); }
    if (k === "bonus") return v === "yes" ? "Earned the setup bonus" : "No setup bonus";
    if (k === "exam") return v === "yes" ? "Used the exam's saved share" : "Didn't use the exam's share";
    if (k === "paper") return v === "yes" ? "Used the paper's saved share" : "Didn't use the paper's share";
    return g;
  };
  function table(head, rows) { return '<div class="st-table-wrap"><table class="st-table"><thead><tr>' + head.map(function (h) { return "<th>" + h + "</th>"; }).join("") + "</tr></thead><tbody>" +
    (rows.length ? rows.join("") : '<tr><td colspan="' + head.length + '" class="st-dim">Nothing yet.</td></tr>') + "</tbody></table></div>"; }
  function starterHtml(d) {
    var conv = d.conversion || [], all = conv.filter(function (g) { return g.group === "all"; })[0] || {};
    var tools = (d.tools || []).slice().sort(function (a, b) { return (Number(b.cost) || 0) - (Number(a.cost) || 0); });
    var out = '<div class="st-tiles">' +
      tile("Students on Starter AI Now", cnt(d.students_now)) +
      tile("Average Budget Used", pctv(d.avg_used_pct)) +
      tile("Earned the Setup Bonus", pctv(d.bonus_pct)) +
      tile("Went Pro Within 14 Days", pctv(all.rate_pct), all.ended != null ? cnt(all.paid) + " of " + cnt(all.ended) + " whose 2 months ended" : "") + "</div>";
    out += '<h3 class="st-h3">Use and Cost by Tool</h3>' + table(["Tool", "Jobs", "Cost", "Share of Spend"], tools.map(function (t) {
      return "<tr><td>" + esc(TOOL[t.tool] || t.tool) + "</td><td>" + cnt(t.jobs) + "</td><td>" + usd(t.cost) + "</td><td>" + pctv(t.share_pct) + "</td></tr>"; }));
    out += '<h3 class="st-h3">Limit Moments by Tool</h3>' + table(["Tool", "Week Used", "All Used", "Saved Share Used", "2 Months Over", "Refused"], (d.moments || []).map(function (m) {
      return "<tr><td>" + esc(TOOL[m.tool] || m.tool) + "</td><td>" + cnt(m.week) + "</td><td>" + cnt(m.total) + "</td><td>" + cnt(m.reserve) + "</td><td>" + cnt(m.ended) + "</td><td>" + cnt(m.refused) + "</td></tr>"; }));
    var bands = d.bands || {}, starts = d.starts || {};
    out += '<h3 class="st-h3">How Much Each Student Used</h3>' + table(["Spent", "Student-Days"], BANDS.map(function (b) { return "<tr><td>" + b[1] + "</td><td>" + cnt(bands[b[0]] == null ? 0 : bands[b[0]]) + "</td></tr>"; }));
    out += '<p class="st-note">Their 2 months started at the term (' + cnt(starts.term == null ? 0 : starts.term) + ") or at their first use (" + cnt(starts.first == null ? 0 : starts.first) + "). Used a week's rolled-over room: " + cnt(d.rolled == null ? 0 : d.rolled) + ".</p>";
    out += '<h3 class="st-h3">Went Pro Within 14 Days</h3>' + table(["Group", "2 Months Ended", "Went Pro", "Rate"], conv.map(function (g) {
      return "<tr><td>" + esc(GROUP(g.group)) + "</td><td>" + cnt(g.ended) + "</td><td>" + cnt(g.paid) + "</td><td>" + pctv(g.rate_pct) + "</td></tr>"; }));
    return out;
  }
  if (window.__SB_STATS_TEST) window.__SB_STATS_STARTER = starterHtml;

  function wireTips(rows) {
    Array.prototype.forEach.call(document.querySelectorAll(".st-chart"), function (fig) {
      var tip = fig.querySelector(".st-tip"), key = fig.getAttribute("data-key"), plot = fig.querySelector(".st-plot");
      var show = function (g) {
        Array.prototype.forEach.call(fig.querySelectorAll(".st-bar.on"), function (x) { x.classList.remove("on"); });
        if (!g) { tip.hidden = true; return; }
        var r = rows[Number(g.getAttribute("data-i"))]; g.classList.add("on");
        tip.innerHTML = "<span>" + esc((r.week ? "Week of " : "") + dayName(r.day, !r.week)) + "</span><b>" + fmt(r[key]) + "</b>"; tip.hidden = false;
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
