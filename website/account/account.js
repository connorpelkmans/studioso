// Studyboard account page
(function () {
  "use strict";
  var cfg = window.STUDYBOARD_SITE || {};
  var PLACEHOLDER = /YOUR-/;
  var $ = function (id) { return document.getElementById(id); };
  var views = ["v-loading", "v-config", "v-auth", "v-account"];
  var forms = ["form-signin", "form-signup", "form-reset", "form-code", "form-newpass"];
  var state = { sb: null, session: null, recovering: false, codeMode: null, codeEmail: "", autoTimer: null, busy: false };
  var GRACE_DAYS = 3;

  function show(v) { views.forEach(function (x) { $(x).hidden = x !== v; }); }
  function showForm(f) {
    forms.forEach(function (x) { $(x).hidden = x !== f; });
    var tabs = { "form-signin": "tab-signin", "form-signup": "tab-signup", "form-reset": "tab-reset" };
    ["tab-signin", "tab-signup", "tab-reset"].forEach(function (t) {
      var on = tabs[f] === t; $(t).setAttribute("aria-selected", String(on));
      // the tab row stays reachable by keyboard while the code form (no tab of its own) is showing
      $(t).tabIndex = on || (!tabs[f] && t === "tab-signin") ? 0 : -1;
    });
    $("auth-msg").hidden = true; $("link-expired").hidden = true;
    if ($("oauth")) $("oauth").hidden = !(f === "form-signin" || f === "form-signup");
  }
  function msg(el, text, kind) {
    el.textContent = text || ""; el.hidden = !text;
    el.className = "msg" + (kind ? " " + kind : "");
  }
  function validHttps(u) { try { var x = new URL(u); return x.protocol === "https:" ? x : null; } catch (e) { return null; } }
  function configured() {
    var u = validHttps(cfg.SUPABASE_URL);
    return !!(u && !PLACEHOLDER.test(cfg.SUPABASE_URL) && typeof cfg.SUPABASE_ANON_KEY === "string" && cfg.SUPABASE_ANON_KEY.length > 20 && !PLACEHOLDER.test(cfg.SUPABASE_ANON_KEY) && window.supabase);
  }

  // What the link asked for (checked, never trusted)
  var qs = new URLSearchParams(location.search);
  var PLANS = ["monthly", "quarterly", "yearly", "plus"];
  // ?plan=semester (old links: the semester plan became the quarterly plan) starts the quarterly checkout
  var qPlan = qs.get("plan") === "semester" ? "quarterly" : qs.get("plan");
  var wantPlan = PLANS.indexOf(qPlan) >= 0 ? qPlan : null;
  var wantCancel = qs.get("cancel") === "1";   // ?cancel=1 (from the app): point at Cancel subscription once signed in
  var fromApp = qs.get("src") === "app";
  function allowedReturn(candidate) {
    var x = validHttps(candidate); if (!x || x.username || x.password) return null;
    var ok = [];
    var app = validHttps(cfg.APP_URL); if (app && !PLACEHOLDER.test(cfg.APP_URL)) ok.push(app.origin);
    (Array.isArray(cfg.RETURN_ALLOWLIST) ? cfg.RETURN_ALLOWLIST : []).forEach(function (o) { var y = validHttps(o); if (y) ok.push(y.origin); });
    return ok.indexOf(x.origin) >= 0 ? x.href : null;
  }
  var backUrl = allowedReturn(qs.get("return")) || (function () { var a = validHttps(cfg.APP_URL); return a && !PLACEHOLDER.test(cfg.APP_URL) ? a.href : null; })();

  // Friendly words for errors (the app uses the same wording)
  function words(error, fallback) {
    var m = String((error && (error.message || error.error_description)) || error || ""), st = Number(error && error.status) || 0;
    if (/email not confirmed/i.test(m)) return "Please confirm your email first. We sent you a code.";
    if (/invalid login credentials/i.test(m)) return "That email and password don't match. Try again, or reset your password.";
    if (/already registered|already exists/i.test(m)) return "There's already an account with that email. Sign in instead.";
    if (/rate limit|too many|security purposes/i.test(m) || st === 429) return "Too many tries just now. Wait a minute or two, then try again.";
    if (/expired|invalid.*(token|otp|code)|token.*(invalid|expired)/i.test(m)) return "That code didn't work or has expired. Check it, or send a new one.";
    if (/password.*(at least|short|weak|characters)|weak password/i.test(m)) return "Choose a stronger password: at least 8 characters, not easy to guess.";
    if (/invalid.*email|email.*invalid|unable to validate email/i.test(m)) return "That email address doesn't look right.";
    if (/signups? not allowed|signup.*disabled/i.test(m)) return "New accounts can't be made right now. Please try again later.";
    if (/fetch|network|timed? ?out|Load failed/i.test(m)) return "Couldn't reach Studyboard. Check your internet connection and try again.";
    return fallback || "Something went wrong. Please try again.";
  }

  // Sign-in rate-limit messaging
  var fails = [], lockUntil = 0, lockTimer = null;
  function noteFail() {
    var now = Date.now(); fails = fails.filter(function (t) { return now - t < 600000; }); fails.push(now);
    if (fails.length >= 5) { lockUntil = now + 60000; fails = []; tickLock(); }
  }
  function tickLock() {
    var btn = $("form-signin").querySelector("button[type=submit]");
    var left = Math.ceil((lockUntil - Date.now()) / 1000);
    if (left > 0) {
      btn.disabled = true; btn.textContent = "Wait " + left + "s";
      msg($("auth-msg"), "Too many wrong tries. For safety, please wait " + left + " seconds, or reset your password.", "error");
      clearTimeout(lockTimer); lockTimer = setTimeout(tickLock, 1000);
    } else { btn.disabled = false; btn.textContent = "Sign in"; msg($("auth-msg"), ""); }
  }

  // Plan display
  function fmt(iso) { try { return new Date(iso).toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" }); } catch (e) { return ""; } }
  function describe(e) {
    var now = Date.now(), res = { tag: "Free", pro: false, detail: "You're on the free plan. Pro adds unlimited devices, more storage and every theme.", subscribed: false, manage: false };
    if (!e) return res;
    var until = e.pro_until ? Date.parse(e.pro_until) : null;
    var paid = e.plan === "pro" && (until === null || until > now);
    var trial = e.trial_until && Date.parse(e.trial_until) > now;
    // A gift from us, or a code or an invite reward (promo_until): whichever runs longer. The free weeks win when they run longer still.
    var gift = Math.max(Date.parse(e.grant_until || "") || 0, Date.parse(e.promo_until || "") || 0);
    var grant = gift > now && !(trial && Date.parse(e.trial_until) > gift);
    // A plan's own free trial ends with the time on the plan (plus the few days' grace). Someone who paid during the two free weeks
    // has much longer than that: they're on the plan they paid for, though trial_until is still ahead.
    var planTrial = trial && (until === null || until <= Date.parse(e.trial_until) + (GRACE_DAYS + 1) * 86400000);
    res.manage = e.source === "stripe";
    res.cancel = e.source === "stripe" && e.plan !== "lifetime" && !e.grant_lifetime && e.will_renew !== false && e.plan === "pro" && (until === null || until > now);
    if (e.plan === "lifetime" || e.grant_lifetime) return Object.assign(res, { tag: "Pro for good", pro: true, subscribed: true, detail: "You have Studyboard Pro with no end date." });
    if (paid && planTrial) return Object.assign(res, { tag: "Pro trial", pro: true, subscribed: true, detail: "Your free trial ends on " + fmt(e.trial_until) + (e.will_renew ? ", then your plan renews." : ". It will not renew.") });
    if (paid) {
      var end = until === null ? null : fmt(new Date(until - GRACE_DAYS * 86400000).toISOString());
      return Object.assign(res, { tag: "Pro", pro: true, subscribed: true, detail: end ? (e.will_renew ? "Your plan renews around " + end + "." : "Your plan ends on " + end + " and will not renew.") : "Your plan is active." });
    }
    // (a lifetime code: Pro's features for good; a plan can still be bought, for Studyboard AI Pro and more storage)
    if (e.promo_lifetime) return Object.assign(res, { tag: "Pro for good", pro: true, detail: "Studyboard Pro is on for your account with no end date, from a code." });
    if (grant) return Object.assign(res, { tag: "Pro (gift)", pro: true, detail: "Studyboard Pro is on for your account until " + fmt(new Date(gift).toISOString()) + "." });
    if (trial && e.source === "welcome") return Object.assign(res, { tag: "Two free weeks of Pro", pro: true, detail: "Your two free weeks of Pro end on " + fmt(e.trial_until) + ". No card needed: after that you're on the free plan unless you choose a plan below." });
    if (trial) return Object.assign(res, { tag: "Pro trial", pro: true, detail: "Your free trial ends on " + fmt(e.trial_until) + "." });
    return res;
  }

  // Calling the Edge Functions (the user's own sign-in token; only a plan name goes out)
  function fn(name, body) {
    var base = String(cfg.SUPABASE_URL).replace(/\/+$/, "");
    return fetch(base + "/functions/v1/" + encodeURIComponent(name), {
      method: "POST", credentials: "omit", cache: "no-store",
      headers: { "Content-Type": "application/json", apikey: cfg.SUPABASE_ANON_KEY, Authorization: "Bearer " + state.session.access_token },
      body: JSON.stringify(body)
    }).then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { status: r.status, body: j }; }); });
  }
  function stripeUrl(u, host) { var x = validHttps(u); return x && x.hostname === host ? x.href : null; }
  var functions = cfg.FUNCTIONS || {};

  function startCheckout(plan) {
    if (state.busy || !state.session) return;
    state.busy = true; setBuyDisabled(true); msg($("acct-msg"), "Taking you to checkout...", "");
    var body = { plan: plan, success_url: new URL("../success.html", location.href).href, cancel_url: new URL("../cancel.html", location.href).href };
    if (fromApp) body.src = "app";
    fn(functions.checkout || "create-checkout", body).then(function (r) {
      var url = r.status === 200 ? stripeUrl(r.body && r.body.url, "checkout.stripe.com") : null;
      if (url) { location.assign(url); return; }
      var text = r.body && typeof r.body.message === "string" ? r.body.message : r.status === 401 ? "Please sign in again." : "Something went wrong starting checkout. Please try again.";
      msg($("acct-msg"), text, "error");
      state.busy = false; setBuyDisabled(false);
    }).catch(function () { msg($("acct-msg"), "Couldn't reach Studyboard. Check your connection and try again.", "error"); state.busy = false; setBuyDisabled(false); });
  }
  function setBuyDisabled(d) { ["buy-monthly", "buy-quarterly", "buy-yearly", "buy-plus", "btn-manage", "btn-cancel"].forEach(function (id) { if ($(id)) $(id).disabled = d; }); }
  function openPortal() {
    if (state.busy) return; state.busy = true; setBuyDisabled(true); msg($("acct-msg"), "Opening billing...", "");
    fn(functions.portal || "create-portal-session", { return_url: location.origin + location.pathname }).then(function (r) {
      var url = r.status === 200 ? stripeUrl(r.body && r.body.url, "billing.stripe.com") : null;
      if (url) { location.assign(url); return; }
      msg($("acct-msg"), r.status === 404 ? "There's no card subscription on this account yet. Choose a plan above." : (r.body && r.body.message) || "Something went wrong opening billing.", "error");
      state.busy = false; setBuyDisabled(false);
    }).catch(function () { msg($("acct-msg"), "Couldn't reach Studyboard. Check your connection and try again.", "error"); state.busy = false; setBuyDisabled(false); });
  }

  // Easy cancel: stops renewal only. Pro stays until the end of the time already paid for, and nothing is refunded.
  // The first click asks to confirm (the button changes), the second cancels.
  var cancelArmed = false;
  function openCancel() {
    if (state.busy) return;
    var b = $("btn-cancel");
    if (!cancelArmed) {
      cancelArmed = true; b.textContent = "Yes, cancel subscription";
      msg($("acct-msg"), "Your plan will stop renewing, so you won't be charged again. You keep Pro until the end of the time you've paid for. Payments already made aren't refunded.", "");
      return;
    }
    state.busy = true; setBuyDisabled(true); msg($("acct-msg"), "Canceling...", "");
    fn(functions.portal || "create-portal-session", { flow: "cancel" }).then(function (r) {
      state.busy = false; setBuyDisabled(false); cancelArmed = false; b.textContent = "Cancel subscription";
      var body = r.body || {}, end = body.ends_at ? fmt(body.ends_at) : "";
      if (r.status === 200 && body.canceled) {
        b.hidden = true;
        msg($("acct-msg"), "Canceled. You won't be charged again" + (end ? ", and you keep Pro until " + end : "") + ".", "ok");
        setTimeout(renderPlanOnly, 4000);
        return;
      }
      if (body.error === "already_canceled") { b.hidden = true; return msg($("acct-msg"), "Your plan is already canceled" + (end ? ". You keep Pro until " + end : "") + ".", "ok"); }
      msg($("acct-msg"), body.error === "no_subscription" || r.status === 404 ? "There's no card subscription on this account to cancel." : typeof body.message === "string" ? body.message : "Couldn't cancel just now. Please try again.", "error");
    }).catch(function () { state.busy = false; setBuyDisabled(false); msg($("acct-msg"), "Couldn't reach Studyboard. Check your connection and try again.", "error"); });
  }
  // This person's plan. (A database from before codes has no promo_ columns: asked again without them.)
  function readPlan() {
    var cols = "plan,pro_until,trial_until,source,will_renew,grant_until,grant_lifetime";
    var ask = function (c) { return state.sb.from("studyboard_entitlements").select(c).eq("user_id", state.session.user.id).maybeSingle(); };
    return ask(cols + ",promo_until,promo_lifetime").then(function (r) { return r && r.error && /promo_|column/i.test(String(r.error.message || "")) ? ask(cols) : r; });
  }
  // Read the plan again (after a cancel, once the webhook has recorded it) without clearing the message
  function renderPlanOnly() {
    readPlan()
      .then(function (r) { var d = describe(r && r.data); $("plan-tag").textContent = d.tag; $("plan-detail").textContent = d.detail; if ($("btn-cancel")) $("btn-cancel").hidden = !d.cancel; }, function () {});
  }

  // Signed-in view
  function renderAccount() {
    show("v-account");
    $("acct-email").textContent = (state.session.user && state.session.user.email) || "";
    msg($("acct-msg"), "");
    $("back-app").hidden = !(fromApp && backUrl);
    if (backUrl) $("back-link").setAttribute("href", backUrl);
    readPlan()
      .then(function (r) {
        var d = describe(r && r.data);
        $("plan-tag").textContent = d.tag; $("plan-tag").className = "tag" + (d.pro ? " pro" : "");
        $("plan-detail").textContent = d.detail;
        $("buy-panel").hidden = d.subscribed;
        state.sb.from("studyboard_config").select("value").eq("key", "plus_plan").maybeSingle().then(function (c) { if ($("plus-card")) $("plus-card").hidden = !(c && c.data && c.data.value === true); }, function () {});
        $("manage-panel").hidden = !d.manage;
        if ($("btn-cancel")) $("btn-cancel").hidden = !d.cancel;
        if (wantCancel && d.cancel && $("btn-cancel")) { wantCancel = false; $("btn-cancel").focus(); msg($("acct-msg"), "To cancel, choose Cancel subscription. Your plan stops renewing; you keep Pro until the end of the time you paid for, and payments already made aren't refunded.", ""); }
        maybeAutoCheckout(d);
      }, function () { $("plan-detail").textContent = "Couldn't load your plan right now."; maybeAutoCheckout({ subscribed: false }); });
  }
  // A link like ?plan=yearly starts checkout once the person is signed in
  function maybeAutoCheckout(d) {
    if (!wantPlan || d.subscribed) { wantPlan = null; return; }
    var plan = wantPlan; wantPlan = null;
    try { var last = Number(sessionStorage.getItem("sb-autoco") || 0); if (Date.now() - last < 600000) return; sessionStorage.setItem("sb-autoco", String(Date.now())); } catch (e) { }
    var u = new URL(location.href); u.searchParams.delete("plan"); history.replaceState(null, "", u.pathname + u.search);
    var box = $("acct-msg"); box.hidden = false; box.className = "msg";
    box.textContent = "Starting your " + plan + " checkout... ";
    var cancel = document.createElement("button"); cancel.type = "button"; cancel.className = "linklike"; cancel.textContent = "Cancel";
    cancel.addEventListener("click", function () { clearTimeout(state.autoTimer); msg(box, ""); });
    box.appendChild(cancel);
    state.autoTimer = setTimeout(function () { startCheckout(plan); }, 1500);
  }

  // Forms
  function emailOk(v) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) && v.length <= 254; }
  function field(form, name) { return form.elements[name].value; }
  function busy(form, on) { var b = form.querySelector("button[type=submit]"); if (b) b.disabled = on; }
  function redirectBack() {
    var q = new URLSearchParams(); if (PLANS.indexOf(qPlan) >= 0) q.set("plan", qPlan); if (fromApp) q.set("src", "app");
    return location.origin + location.pathname + (q.toString() ? "?" + q.toString() : "");
  }
  // (remembers that this browser asked for an email, so its link coming back may carry on to a checkout)
  function mailBack() { try { localStorage.setItem("studyboard-site-mail", String(Date.now())); } catch (e) {} return redirectBack(); }
  function toCode(mode, email, intro) {
    state.codeMode = mode; state.codeEmail = email; resendAt = Date.now() + 30000; tickResend(); $("code-intro").textContent = intro; showForm("form-code"); $("form-code").elements.code.value = ""; $("form-code").elements.code.focus();
  }

  // Password strength and the "send a new code" cooldown (30 s, shown on the button)
  function strength(pw) {
    var n = 0;
    if (pw.length >= 8) n++; if (pw.length >= 12) n++;
    if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) n++;
    if ((/\d/.test(pw) && /[^A-Za-z0-9]/.test(pw)) || (/\d/.test(pw) && /[A-Za-z]/.test(pw) && pw.length >= 10)) n++;
    if (/^(password|12345678|qwertyui|letmein|iloveyou)/i.test(pw) || /^(.)\1+$/.test(pw)) n = 0;
    return { label: pw.length < 8 ? "Too short" : n <= 1 ? "Weak" : n === 2 ? "Okay" : n === 3 ? "Good" : "Strong", ok: pw.length >= 8 && n >= 2 };
  }
  var resendAt = 0, resendTimer = null;
  function tickResend() {
    var b = $("code-resend"), left = Math.ceil((resendAt - Date.now()) / 1000);
    if (left > 0) { b.disabled = true; b.textContent = "Send again in " + left + "s"; clearTimeout(resendTimer); resendTimer = setTimeout(tickResend, 1000); }
    else { b.disabled = false; b.textContent = "Send a new code"; }
  }

  function wire() {
    $("code-resend").addEventListener("click", function () {
      if (Date.now() < resendAt || !state.codeEmail) return;
      resendAt = Date.now() + 30000; tickResend();
      var p = state.codeMode === "recovery"
        ? state.sb.auth.resetPasswordForEmail(state.codeEmail, { redirectTo: location.origin + location.pathname })
        : state.sb.auth.resend({ type: "signup", email: state.codeEmail, options: { emailRedirectTo: mailBack() } });
      p.then(function (r) {
        if (r && r.error) msg($("auth-msg"), words(r.error), "error");
        else msg($("auth-msg"), "Sent. Check your email (and your junk folder).", "ok");
      }, function (e) { msg($("auth-msg"), words(e), "error"); });
    });
    $("expired-new").addEventListener("click", function () { $("link-expired").hidden = true; showForm("form-reset"); });
    $("form-newpass").elements.password.addEventListener("input", function (ev) { $("np-strength").textContent = ev.target.value ? "Strength: " + strength(ev.target.value).label : ""; });
    $("form-delete").addEventListener("submit", function (ev) {
      ev.preventDefault(); var f = ev.target;
      if (state.busy) return;
      if (field(f, "confirm").trim().toUpperCase() !== "DELETE") return msg($("acct-msg"), "Type DELETE to confirm.", "error");
      state.busy = true; busy(f, true); msg($("acct-msg"), "Deleting your account...", "");
      fn("delete-account", { confirm: "DELETE", password: field(f, "password") || undefined, ack_store_subscription: false }).then(function (r) {
        state.busy = false; busy(f, false);
        if (r.status === 200 && r.body && r.body.ok) {
          f.reset();
          // after sign-out settles: its SIGNED_OUT event resets the form, which would hide this message
          return state.sb.auth.signOut({ scope: "local" }).catch(function () {}).then(function () {
            show("v-auth"); showForm("form-signin");
            msg($("auth-msg"), "Your account and its online data were deleted. Payment records stay with Stripe or Apple as the law requires, and encrypted backups clear within 30 days.", "ok");
          });
        }
        var b = r.body || {};
        msg($("acct-msg"), r.status === 404 ? "Account deletion isn't switched on yet. Use the app (Settings, Account, Delete My Account and Data) or email support." : typeof b.message === "string" ? b.message : "Something went wrong. Please try again.", "error");
      }, function () { state.busy = false; busy(f, false); msg($("acct-msg"), "Couldn't reach Studyboard. Check your connection and try again.", "error"); });
    });
    $("tab-signin").addEventListener("click", function () { showForm("form-signin"); });
    $("tab-signup").addEventListener("click", function () { showForm("form-signup"); });
    $("tab-reset").addEventListener("click", function () { showForm("form-reset"); });
    // Arrow keys, Home and End move between the tabs (the standard tab pattern)
    var tabIds = ["tab-signin", "tab-signup", "tab-reset"];
    tabIds.forEach(function (t, i) {
      $(t).addEventListener("keydown", function (e) {
        var j = e.key === "ArrowRight" ? i + 1 : e.key === "ArrowLeft" ? i - 1 : e.key === "Home" ? 0 : e.key === "End" ? tabIds.length - 1 : null;
        if (j === null) return;
        e.preventDefault();
        var next = tabIds[(j + tabIds.length) % tabIds.length];
        showForm(next.replace("tab-", "form-")); $(next).focus();
      });
    });
    $("code-back").addEventListener("click", function () { showForm("form-signin"); });
    $("btn-signout").addEventListener("click", function () { state.sb.auth.signOut().then(function () { state.session = null; show("v-auth"); showForm("form-signin"); }); });
    $("buy-monthly").addEventListener("click", function () { startCheckout("monthly"); });
    $("buy-yearly").addEventListener("click", function () { startCheckout("yearly"); });
    // Studyboard Plus (Pro without Studyboard AI): shown once studyboard_config.plus_plan is true
    if ($("buy-plus")) $("buy-plus").addEventListener("click", function () { startCheckout("plus"); });
    if ($("buy-quarterly")) $("buy-quarterly").addEventListener("click", function () { startCheckout("quarterly"); });
    $("btn-manage").addEventListener("click", openPortal);
    if ($("btn-cancel")) $("btn-cancel").addEventListener("click", openCancel);

    // Sign in with Apple, Google or Microsoft in every browser, like the app: the provider's page, then back here signed in
    // (an account made with Apple on the iPhone signs in on any computer)
    if ($("oa-apple")) $("oa-apple").hidden = false;
    document.querySelectorAll("[data-oauth]").forEach(function (b) {
      b.addEventListener("click", function () {
        var provider = b.getAttribute("data-oauth"); b.disabled = true;
        // Microsoft is "azure" in Supabase, must be asked for the email, and (like Google) lets the student pick the account
        var opts = { redirectTo: redirectBack() };
        if (provider === "google") opts.queryParams = { prompt: "select_account" };
        if (provider === "azure") { opts.scopes = "openid profile email offline_access"; opts.queryParams = { prompt: "select_account" }; }
        var name = { apple: "Apple", google: "Google", azure: "Microsoft" }[provider] || "that";
        try { localStorage.setItem("studyboard-site-oauth", JSON.stringify({ p: provider, at: Date.now() })); } catch (e) {}
        // Microsoft through Studyboard's own step (ms-signin) once it's deployed, so school and work accounts work too
        if (provider === "azure") {
          msReady().then(function (ok) {
            if (!ok) return builtIn();
            var bind = randId(); try { localStorage.setItem("studyboard-site-msbind", bind); } catch (e) {}
            location.assign(fnBase() + "/ms-signin/start?" + new URLSearchParams({ return: redirectBack(), bind: bind }).toString());
          });
          return;
        }
        builtIn();
        function builtIn() { state.sb.auth.signInWithOAuth({ provider: provider, options: opts }).then(function (r) {
          if (r && r.error) { b.disabled = false; msg($("auth-msg"), /not enabled|unsupported provider/i.test(r.error.message || "") ? "Signing in with " + name + " isn't turned on yet. Use your email for now." : words(r.error), "error"); }
        }, function (e) { b.disabled = false; msg($("auth-msg"), words(e), "error"); }); }
      });
    });

    $("form-signin").addEventListener("submit", function (ev) {
      ev.preventDefault(); var f = ev.target, email = field(f, "email").trim(), pw = field(f, "password");
      if (Date.now() < lockUntil) return;
      if (!emailOk(email) || !pw) return msg($("auth-msg"), "Enter your email and password.", "error");
      busy(f, true);
      state.sb.auth.signInWithPassword({ email: email, password: pw }).then(function (r) {
        busy(f, false);
        if (r.error) {
          if (/email not confirmed/i.test(r.error.message || "")) {
            state.sb.auth.resend({ type: "signup", email: email, options: { emailRedirectTo: mailBack() } }).catch(function () {});
            return toCode("signup", email, "Please confirm your email first. We sent a 6-digit code to " + email + ".");
          }
          msg($("auth-msg"), words(r.error), "error");
          if (/invalid login/i.test(r.error.message || "")) noteFail();
          return;
        }
        f.reset();
      }, function (e) { busy(f, false); msg($("auth-msg"), words(e), "error"); });
    });

    $("form-signup").addEventListener("submit", function (ev) {
      ev.preventDefault(); var f = ev.target, email = field(f, "email").trim(), pw = field(f, "password");
      if (!emailOk(email)) return msg($("auth-msg"), "That email address doesn't look right.", "error");
      if (pw.length < 8) return msg($("auth-msg"), "Choose a password of at least 8 characters.", "error");
      busy(f, true);
      state.sb.auth.signUp({ email: email, password: pw, options: { emailRedirectTo: mailBack() } }).then(function (r) {
        busy(f, false);
        if (r.error) return msg($("auth-msg"), words(r.error), "error");
        f.reset();
        if (r.data && r.data.session) return;
        toCode("signup", email, "If that address can be used, we sent a 6-digit code to " + email + ". Type it here, or tap the button in the email.");
      }, function (e) { busy(f, false); msg($("auth-msg"), words(e), "error"); });
    });

    $("form-reset").addEventListener("submit", function (ev) {
      ev.preventDefault(); var f = ev.target, email = field(f, "email").trim();
      if (!emailOk(email)) return msg($("auth-msg"), "That email address doesn't look right.", "error");
      busy(f, true);
      state.sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname }).then(function (r) {
        busy(f, false);
        if (r.error && /rate|too many|security/i.test(r.error.message || "")) return msg($("auth-msg"), words(r.error), "error");
        f.reset();
        toCode("recovery", email, "If an account uses " + email + ", we sent a 6-digit code and a link. Type the code here, or tap the link in the email.");
      }, function (e) { busy(f, false); msg($("auth-msg"), words(e), "error"); });
    });

    $("form-code").addEventListener("submit", function (ev) {
      ev.preventDefault(); var f = ev.target, code = field(f, "code").replace(/\s+/g, "");
      if (!/^\d{6,8}$/.test(code)) return msg($("auth-msg"), "Type the 6-digit code from your email.", "error");
      busy(f, true);
      if (state.codeMode === "recovery") state.recovering = true;
      state.sb.auth.verifyOtp({ email: state.codeEmail, token: code, type: state.codeMode === "recovery" ? "recovery" : "signup" }).then(function (r) {
        busy(f, false);
        if (r.error) { state.recovering = false; return msg($("auth-msg"), words(r.error), "error"); }
        if (state.codeMode === "recovery") { showForm("form-newpass"); }
      }, function (e) { busy(f, false); state.recovering = false; msg($("auth-msg"), words(e), "error"); });
    });

    $("form-newpass").addEventListener("submit", function (ev) {
      ev.preventDefault(); var f = ev.target, pw = field(f, "password");
      if (pw.length < 8) return msg($("auth-msg"), "Choose a password of at least 8 characters.", "error");
      if (!strength(pw).ok) return msg($("auth-msg"), "That password is too easy to guess. Add more characters or mix in capitals, numbers or symbols.", "error");
      if (pw !== field(f, "confirm")) return msg($("auth-msg"), "The two passwords don't match.", "error");
      busy(f, true);
      state.sb.auth.updateUser({ password: pw }).then(function (r) {
        busy(f, false);
        if (r.error) return msg($("auth-msg"), words(r.error), "error");
        f.reset(); $("np-strength").textContent = ""; state.recovering = false;
        history.replaceState(null, "", location.pathname + location.search);
        renderAccount(); msg($("acct-msg"), "Your password is changed.", "ok");
      }, function (e) { busy(f, false); msg($("auth-msg"), words(e), "error"); });
    });
  }

  // Studyboard's own Microsoft sign-in (the ms-signin function): is it deployed, and its address
  function fnBase() { return String(cfg.SUPABASE_URL).replace(/\/+$/, "") + "/functions/v1"; }
  function msReady() {
    var ac = new AbortController(), t = setTimeout(function () { ac.abort(); }, 2500);
    return fetch(fnBase() + "/ms-signin/ready", { headers: { apikey: cfg.SUPABASE_ANON_KEY }, signal: ac.signal }).then(function (r) { clearTimeout(t); return r.ok ? r.json() : {}; }).then(function (j) { return !!(j && j.ok); }, function () { return false; });
  }
  function randId() { var b = crypto.getRandomValues(new Uint8Array(24)), s = ""; for (var i = 0; i < b.length; i++) s += String.fromCharCode(b[i]); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }

  // A provider sign-in that came back with an error, in plain words (the same as the app's sbOAuthWords)
  function oauthWords(d, provider) {
    var name = { apple: "Apple", google: "Google", azure: "Microsoft" }[provider] || "that account";
    if (/provider is not enabled|unsupported provider/i.test(d)) return "Signing in with " + name + " isn't turned on yet. Use your email for now.";
    if (/getting user email|email.*(missing|not (found|provided|available))|no email/i.test(d)) return name + " didn't share your email address, which Studyboard needs for your account.";
    if (/exchange external code|invalid_client|AADSTS7000215|AADSTS7000218|client secret|unauthorized_client/i.test(d)) return name + " didn't accept Studyboard's sign-in settings, so the sign-in couldn't finish. Try again later, or use your email.";
    if (/AADSTS65001|AADSTS90094|admin approval|admin consent/i.test(d)) return "Your school or work account needs its IT admin to allow Studyboard first. Try a personal account, Google, or your email instead.";
    if (/access_denied|cancel+ed|user denied|consent/i.test(d)) return "The sign-in with " + name + " was canceled. Try again whenever you're ready.";
    if (/already (registered|exists)|identity.*already/i.test(d)) return "There's already a Studyboard account with that email. Sign in with your email and password first.";
    return "Signing in with " + name + " didn't finish: " + d.slice(0, 200) + ". Try again, or use your email.";
  }

  function init() {
    if (!configured()) { show("v-config"); return; }
    var back = new URLSearchParams(location.hash.replace(/^#/, "") + "&" + location.search.replace(/^\?/, ""));
    var hashErr = back.get("error_description") || (back.get("error") ? back.get("error") : "");
    // a sign-in with Google, Apple or Microsoft that came back with an error (not an email link)
    var tried = null; try { tried = JSON.parse(localStorage.getItem("studyboard-site-oauth") || "null"); localStorage.removeItem("studyboard-site-oauth"); } catch (e) {}
    // A session carried by the link itself (someone else's account, if a stranger sent the link) never starts a checkout by
    // itself: only when this browser asked for it (a sign-in with Google/Apple/Microsoft just now, or an email in the last day)
    var mailed = 0; try { mailed = Number(localStorage.getItem("studyboard-site-mail") || 0); } catch (e) {}
    if (/(^|[#&])access_token=/.test(location.hash) && !(tried && Date.now() - tried.at < 30 * 60000) && !(Date.now() - mailed < 24 * 3600000)) wantPlan = null;
    var oauthErr = hashErr && tried && Date.now() - tried.at < 30 * 60000 && !/otp_expired|email link|link is invalid/i.test((back.get("error_code") || "") + " " + hashErr) ? oauthWords(hashErr.replace(/\+/g, " "), tried.p) : "";
    state.sb = window.supabase.createClient(String(cfg.SUPABASE_URL).replace(/\/+$/, ""), cfg.SUPABASE_ANON_KEY, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, storageKey: "studyboard-site-auth" }
    });
    wire();
    var isRecoveryLink = /type=recovery/.test(location.hash);
    if (isRecoveryLink) state.recovering = true;
    state.sb.auth.onAuthStateChange(function (event, session) {
      state.session = session;
      if (event === "PASSWORD_RECOVERY") { state.recovering = true; show("v-auth"); showForm("form-newpass"); return; }
      if (event === "SIGNED_OUT") { show("v-auth"); showForm("form-signin"); return; }
      if (session && !state.recovering && (event === "SIGNED_IN" || event === "INITIAL_SESSION" || event === "USER_UPDATED")) {
        if (location.hash) history.replaceState(null, "", location.pathname + location.search);
        setTimeout(renderAccount, 0);
      }
    });
    // back from Studyboard's Microsoft sign-in with its one-time token (only on the browser that began it)
    var msBack = new URLSearchParams(location.hash.replace(/^#/, "")), msTok = msBack.get("sb_ms"), msWait = Promise.resolve();
    if (msTok) {
      var bind = ""; try { bind = localStorage.getItem("studyboard-site-msbind") || ""; localStorage.removeItem("studyboard-site-msbind"); localStorage.removeItem("studyboard-site-oauth"); } catch (e) {}
      history.replaceState(null, "", location.pathname + location.search);
      msWait = bind && msBack.get("sb_ms_bind") === bind
        ? state.sb.auth.verifyOtp({ token_hash: msTok, type: "magiclink" }).then(function (r) { if (r && r.error) oauthErr = oauthWords(r.error.message || "", "azure"); }, function (e) { oauthErr = oauthWords(String(e && e.message || ""), "azure"); })
        : Promise.resolve().then(function () { oauthErr = "That sign-in was started in another browser. Choose Sign in with Microsoft again."; });
    }
    msWait.then(function () { return state.sb.auth.getSession(); }).then(function (r) {
      state.session = r.data && r.data.session;
      if (!state.session && !state.recovering) {
        show("v-auth"); showForm("form-signin");
        if (oauthErr) msg($("auth-msg"), oauthErr, "error");
        else if (hashErr) { msg($("auth-msg"), "That link has expired or was already used. Links in Studyboard emails work once, for 1 hour.", "error"); $("link-expired").hidden = false; }
        if (wantPlan) { var b = $("plan-intent"); b.hidden = false; b.textContent = "Sign in or create a free account to start your " + (wantPlan === "plus" ? "Studyboard Plus" : "Studyboard Pro " + wantPlan) + " plan. Every new account starts with two free weeks of Pro, no card needed."; }
      }
    });
  }
  init();
})();
