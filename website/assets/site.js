// Shared by every page
(function () {
  "use strict";
  var KEY = "studyboard-site-theme";
  function read() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function write(v) { try { localStorage.setItem(KEY, v); } catch (e) { } }
  var root = document.documentElement;
  var saved = read();
  if (saved === "light" || saved === "dark") root.setAttribute("data-theme", saved);

  function isDark() {
    var t = root.getAttribute("data-theme");
    if (t) return t === "dark";
    return !!(window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches);
  }
  var btn = document.getElementById("theme-toggle");
  if (btn) {
    var sync = function () { btn.setAttribute("aria-pressed", String(isDark())); btn.setAttribute("aria-label", isDark() ? "Switch to light theme" : "Switch to dark theme"); };
    btn.addEventListener("click", function () { var next = isDark() ? "light" : "dark"; root.setAttribute("data-theme", next); write(next); sync(); });
    sync();
  }

  // Phone menu for the top bar's links
  var menu = document.getElementById("menu-toggle"), top = document.querySelector("header.top");
  if (menu && top) {
    var setOpen = function (on) { top.classList.toggle("menu-open", on); menu.setAttribute("aria-expanded", String(on)); menu.setAttribute("aria-label", on ? "Close menu" : "Menu"); };
    menu.addEventListener("click", function () { setOpen(!top.classList.contains("menu-open")); });
    top.addEventListener("click", function (e) { if (e.target.closest && e.target.closest(".navlinks a")) setOpen(false); });
    document.addEventListener("click", function (e) { if (!top.contains(e.target)) setOpen(false); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && top.classList.contains("menu-open")) { setOpen(false); menu.focus(); } });
  }

  // Put the owner's support address (config.js) into every .support-email element
  var cfg = window.STUDYBOARD_SITE || {};
  var mail = typeof cfg.SUPPORT_EMAIL === "string" && /^[^\s@<>"]+@[^\s@<>"]+$/.test(cfg.SUPPORT_EMAIL) ? cfg.SUPPORT_EMAIL : "support@studyboardapp.com";
  var els = document.querySelectorAll(".support-email");
  for (var i = 0; i < els.length; i++) {
    els[i].textContent = mail;
    if (els[i].tagName === "A") els[i].setAttribute("href", "mailto:" + mail);
  }
  // The year and the app version in the footer and the hero
  var yr = document.querySelectorAll("[data-year]");
  for (var y = 0; y < yr.length; y++) yr[y].textContent = String(new Date().getFullYear());
  var vers = document.querySelectorAll("[data-version]");
  for (var z = 0; z < vers.length; z++) if (typeof cfg.VERSION === "string" && /^[0-9][0-9A-Za-z.\-]*$/.test(cfg.VERSION)) vers[z].textContent = cfg.VERSION;
  var app = document.querySelectorAll("a.app-link");
  for (var j = 0; j < app.length; j++) {
    try { var u = new URL(cfg.APP_URL); if (u.protocol === "https:" && !/YOUR-APP/.test(u.hostname)) app[j].setAttribute("href", u.href); } catch (e) { }
  }
  // Where this visit came from, carried along in the links to the app and the site's other pages (?src=), so the app's anonymous totals
  // can count it (src/js/99-launch.js, cameFrom). The word in the link that was opened, else the kind of site, never its address.
  // Nothing is stored or sent from here; not with Do Not Track or Global Privacy Control.
  try {
    var own = String(new URLSearchParams(location.search).get("src") || "").toLowerCase(), ref = "";
    if (!/^[a-z0-9][a-z0-9_-]{1,17}$/.test(own)) own = "";
    try { ref = document.referrer ? new URL(document.referrer).hostname.toLowerCase() : ""; } catch (e) { }
    var KINDS = [["tiktok", /(^|\.)tiktok\.com$/], ["instagram", /(^|\.)instagram\.com$/], ["youtube", /(^|\.)(youtube\.com|youtu\.be)$/], ["reddit", /(^|\.)reddit\.com$/],
      ["discord", /(^|\.)discord\.com$/], ["x", /(^|\.)(x\.com|twitter\.com|t\.co)$/], ["facebook", /(^|\.)(facebook\.com|fb\.com)$/], ["threads", /(^|\.)threads\.(net|com)$/],
      ["pinterest", /(^|\.)(pinterest\.[a-z.]+|pin\.it)$/], ["linkedin", /(^|\.)(linkedin\.com|lnkd\.in)$/], ["producthunt", /(^|\.)producthunt\.com$/],
      ["ai_chat", /(^|\.)(chatgpt\.com|openai\.com|claude\.ai|perplexity\.ai|gemini\.google\.com|copilot\.microsoft\.com)$/],
      ["search", /^(www\.)?google\.[a-z.]+$|(^|\.)(bing\.com|duckduckgo\.com|ecosia\.org|yahoo\.com|search\.brave\.com|startpage\.com)$/]];
    var kind = own; if (!kind && ref && ref !== location.hostname) { kind = "other"; KINDS.some(function (k) { if (k[1].test(ref)) { kind = k[0]; return true; } return false; }); }
    var off = navigator.globalPrivacyControl === true || navigator.doNotTrack === "1" || navigator.doNotTrack === "yes" || window.doNotTrack === "1";
    if (kind && !off) document.addEventListener("click", function (e) {
      var a = e.target && e.target.closest && e.target.closest("a[href]"); if (!a) return;
      var u; try { u = new URL(a.href); } catch (x) { return; }
      if (u.origin !== location.origin || a.hasAttribute("download") || (u.pathname === location.pathname && u.hash) || u.searchParams.has("src")) return;
      u.searchParams.set("src", kind); a.href = u.href;
    }, true);
  } catch (e) { }
  // The thank-you page after buying Studyboard Bucks (create-checkout adds kind=credits, the server's name for them)
  try {
    if (new URLSearchParams(location.search).get("kind") === "credits" && document.getElementById("credits-done")) {
      document.getElementById("credits-done").hidden = false;
      var pd = document.getElementById("pro-done"); if (pd) pd.hidden = true;
    }
  } catch (e) { }
})();
