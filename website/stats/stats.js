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

    $("st-charts").innerHTML =
      chart("Accounts Active", "active_accounts", rows, "Opened Studyboard or saved something") +
      chart("Devices Without an Account", "devices_no_account", rows, "Counted once a day per device, nothing kept") +
      chart("New Accounts", "signups", rows, "Accounts made that day") +
      chart("Decks Studied", "decks_studied", rows, "Decks with a card reviewed that day") +
      chart("Quizzes Taken", "quizzes", rows, "Quizzes finished that day") +
      chart("Joined From an Invite", "invite_joins", rows, "New accounts that opened a friend's link");
    wireTips(rows);

    var cr = Object.keys(size).sort().reverse();
    $("st-cohorts").innerHTML = "<thead><tr><th>Day</th><th>New Accounts</th><th>After 1 Day</th><th>After 7 Days</th><th>After 30 Days</th></tr></thead><tbody>" +
      (cr.length ? cr.map(function (d) { var a = act[d] || {}, cell = function (k) { return Date.parse(d) + k * 864e5 < Date.parse(today) ? pct(a[k] || 0, size[d]) : '<span class="st-dim">…</span>'; };
        return "<tr><td>" + esc(dayName(d, true)) + "</td><td>" + fmt(size[d]) + "</td><td>" + cell(1) + "</td><td>" + cell(7) + "</td><td>" + cell(30) + "</td></tr>"; }).join("")
        : '<tr><td colspan="5" class="st-dim">No finished days yet.</td></tr>') + "</tbody>";

    var cols = [["active_accounts", "Accounts Active"], ["devices_no_account", "Devices, No Account"], ["devices_account", "Devices, Signed In"], ["signups", "New Accounts"],
      ["people_studied", "People Who Studied"], ["decks_studied", "Decks Studied"], ["quizzes", "Quizzes"], ["group_joins", "Group Joins"], ["deck_adds", "Decks Added"], ["invite_joins", "From Invites"]];
    $("st-days-table").innerHTML = "<thead><tr><th>Day</th>" + cols.map(function (c) { return "<th>" + c[1] + "</th>"; }).join("") + "</tr></thead><tbody>" +
      rows.slice().reverse().map(function (r) { return "<tr><td>" + esc(dayName(r.day, true)) + "</td>" + cols.map(function (c) { return "<td>" + fmt(r[c[0]]) + "</td>"; }).join("") + "</tr>"; }).join("") + "</tbody>";

    var tot = data.totals || {}, pol = data.versions || {};
    $("st-foot").innerHTML = fmt(tot.accounts) + " accounts in all · " + fmt(tot.invite_rewards) + " free months earned from invites · Update rule: " +
      (pol && Object.keys(pol).length ? "<code>" + esc(JSON.stringify(pol)) + "</code>" : "none (every version syncs)") + ". Days are UTC; today's numbers are so far.";
    $("st-sub").textContent = "Totals only, the last " + days + " days. No one is tracked.";
    loadStarter(days);
  }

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
