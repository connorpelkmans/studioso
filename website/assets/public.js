// Public flashcard pages: flip through a set, say which cards you knew, and keep the ones you missed. The link at the end carries each
// card's mark in the page's order (1 knew it, 0 missed it, - not marked); src/js/97-course-setup.js reads it.
(function () {
  "use strict";
  var panel = document.getElementById("study"), list = document.querySelectorAll(".pub-terms li[data-front]");
  var start = document.querySelector("[data-pub-study]");
  if (!panel || !list.length || !start) return;
  // each side shows as the list does (with its math drawn), the plain text is for the reader's label
  var cards = Array.prototype.map.call(list, function (li) { return {f: li.getAttribute("data-front") || "", b: li.getAttribute("data-back") || "", fe: li.querySelector(".t"), be: li.querySelector(".d")}; });
  var all = cards.map(function (c, i) { return i; }), order = all.slice(), i = 0, back = false;
  // first: what they said the first time (what's kept: a card just looked up isn't learned yet); now: this time round
  var first = {}, now = {}, round = 1;
  var q = function (s) { return panel.querySelector(s); };
  var card = q("[data-pub-card]"), pos = q("[data-pub-pos]"), run = q("[data-pub-run]"), end = q("[data-pub-end]"), again = q("[data-pub-again]");
  var prev = q("[data-pub-prev]"), next = q("[data-pub-next]"), shuf = q("[data-pub-shuffle]"), rates = panel.querySelectorAll("[data-pub-rate]");
  var code = panel.getAttribute("data-code") || "", course = panel.getAttribute("data-course") || "";
  function draw() {
    var c = cards[order[i]];
    card.className = "pub-card" + (back ? " is-back" : "");
    card.textContent = "";
    var s = document.createElement("small"); s.textContent = back ? "Definition" : "Term";
    var t = document.createElement("span"), src = back ? c.be : c.fe;
    if (src) Array.prototype.forEach.call(src.childNodes, function (n) { t.appendChild(n.cloneNode(true)); }); else t.textContent = back ? c.b : c.f;
    card.appendChild(s); card.appendChild(t);
    card.setAttribute("aria-label", (back ? "Definition: " : "Term: ") + (back ? c.b : c.f) + ". Card " + (i + 1) + " of " + order.length + ". Press to flip.");
    pos.textContent = (i + 1) + " of " + order.length;
    prev.disabled = i === 0; next.disabled = i >= order.length - 1 && !Object.keys(now).length;
    Array.prototype.forEach.call(rates, function (b) { b.setAttribute("aria-pressed", String(now[order[i]] === Number(b.getAttribute("data-pub-rate")))); });
  }
  function count(o, v) { return Object.keys(o).filter(function (k) { return o[k] === v; }).length; }
  function finish() {
    var got = count(now, 1), n = got + count(now, 0), miss = count(first, 0), them = miss === 1 ? "it" : "them", it = miss === 1 ? "the 1 you missed" : "the " + miss + " you missed";
    q("[data-pub-score]").textContent = "You knew " + got + " of " + n + (round > 1 ? " this time" : n < order.length ? " you marked" : "") + ".";
    q("[data-pub-offer]").textContent = miss ? "Save " + it + " and we'll bring " + them + " back before you forget."
      : "Save this set and we'll check you still know it before you forget.";
    var save = q("[data-pub-save]");
    save.textContent = miss ? "Save " + it.replace("you missed", "I Missed") : "Save This Set";
    save.href = "/?keep=" + encodeURIComponent(code) + "&r=" + all.map(function (k) { return first[k] === undefined ? "-" : first[k]; }).join("");
    if (course) save.setAttribute("aria-label", save.textContent + ", in " + course);
    again.hidden = !miss; again.textContent = miss === 1 ? "Go Over It Again" : "Go Over Them Again";
    run.hidden = true; end.hidden = false; end.focus({preventScroll: true});
    end.scrollIntoView({block: "nearest", behavior: "smooth"});
  }
  function go(d) {
    if (d > 0 && i >= order.length - 1) { if (Object.keys(now).length) finish(); return; }
    var j = Math.max(0, i + d); if (j !== i) { i = j; back = false; draw(); }
  }
  function rate(v) { var k = order[i]; now[k] = v; if (round === 1) first[k] = v; go(1); }
  function begin(which, r) { order = which; round = r; now = {}; if (r === 1) first = {}; i = 0; back = false; end.hidden = true; run.hidden = false; draw(); card.focus({preventScroll: true}); }
  start.addEventListener("click", function (e) {
    e.preventDefault(); panel.hidden = false;
    // one thing to press at a time: the phone's bar stays away while they study here
    var bar = document.querySelector(".pub-stick"); if (bar) bar.hidden = true;
    if (end.hidden) { draw(); card.focus({preventScroll: true}); }
    panel.scrollIntoView({block: "center", behavior: "smooth"});
  });
  card.addEventListener("click", function () { back = !back; draw(); });
  prev.addEventListener("click", function () { go(-1); });
  next.addEventListener("click", function () { go(1); });
  Array.prototype.forEach.call(rates, function (b) { b.addEventListener("click", function () { rate(Number(b.getAttribute("data-pub-rate"))); }); });
  again.addEventListener("click", function () { begin(all.filter(function (k) { return first[k] === 0; }), round + 1); });
  q("[data-pub-over]").addEventListener("click", function () { begin(all.slice(), 1); });
  // (cards already marked stay marked: only the order changes)
  shuf.addEventListener("click", function () { for (var k = order.length - 1; k > 0; k--) { var r = Math.floor(Math.random() * (k + 1)), x = order[k]; order[k] = order[r]; order[r] = x; } i = 0; back = false; draw(); });
  panel.addEventListener("keydown", function (e) {
    if (run.hidden || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === "ArrowRight") { go(1); e.preventDefault(); }
    else if (e.key === "ArrowLeft") { go(-1); e.preventDefault(); }
    else if (e.key === "1" || e.key === "2") { rate(e.key === "2" ? 1 : 0); e.preventDefault(); }
  });
})();

// Search filters (school, size, sort)
(function () {
  "use strict";
  var box = document.querySelector("[data-pub-filters]");
  if (!box) return;
  box.addEventListener("change", function (e) {
    var f = e.target && e.target.form; if (!f) return;
    Array.prototype.forEach.call(f.querySelectorAll("select"), function (s) { s.disabled = !s.value; });
    f.submit();
  });
  // back from the results page (the browser's cache keeps the page as it was): the empty filters were switched off to submit
  window.addEventListener("pageshow", function () { Array.prototype.forEach.call(box.querySelectorAll("select"), function (s) { s.disabled = false; }); });
})();

// Math and chemistry in cards and questions: the page has a readable version; KaTeX (the app's copy) draws it properly
(function () {
  "use strict";
  var els = document.querySelectorAll(".pm[data-tex]");
  if (!els.length) return;
  var DIR = "/vendor/katex-0.18.11/";
  function load(src) { return new Promise(function (ok, no) { var s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = no; document.head.appendChild(s); }); }
  var l = document.createElement("link"); l.rel = "stylesheet"; l.href = DIR + "katex.min.css"; document.head.appendChild(l);
  load(DIR + "katex.min.js").then(function () { return load(DIR + "contrib/mhchem.min.js").catch(function () {}); }).then(function () {
    if (!window.katex) return;
    Array.prototype.forEach.call(els, function (el) {
      var tex = el.getAttribute("data-tex"), plain = el.textContent;
      try { window.katex.render(tex, el, {throwOnError: true, displayMode: el.classList.contains("pm-d"), output: "htmlAndMathml"}); el.classList.add("pm-on"); el.setAttribute("aria-label", plain); }
      catch (e) { el.textContent = plain; }
    });
  }).catch(function () {});
})();
// Share: the phone's share sheet where there is one, else the link copied (the button says so for a moment)
(function () {
  "use strict";
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-pub-share]"); if (!b) return;
    e.preventDefault();
    var url = b.getAttribute("data-url") || location.href, title = b.getAttribute("data-title") || document.title;
    var text = "Study " + title + " free on Studyboard";
    var said = function (t) { var s = b.querySelector("span"); if (!s) return; var was = s.getAttribute("data-was") || s.textContent; s.setAttribute("data-was", was); s.textContent = t; setTimeout(function () { s.textContent = was; }, 1800); };
    if (navigator.share) { navigator.share({title: title, text: text, url: url}).catch(function () {}); return; }
    var copy = function () { var a = document.createElement("textarea"); a.value = url; a.style.position = "fixed"; a.style.opacity = "0"; document.body.appendChild(a); a.select(); var ok = false; try { ok = document.execCommand("copy"); } catch (x) { } said(ok ? "Link Copied" : "Copy the address bar"); a.remove(); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(function () { said("Link Copied"); }, copy); else copy();
  });
})();
// The phone bar with the set's main button: in view once the set's own buttons have scrolled away
(function () {
  "use strict";
  var bar = document.querySelector(".pub-stick"), acts = document.querySelector(".pdh-acts");
  if (!bar) return;
  if (!acts || !("IntersectionObserver" in window)) { bar.classList.add("on"); return; }
  new IntersectionObserver(function (es) { es.forEach(function (e) { bar.classList.toggle("on", !e.isIntersecting && e.boundingClientRect.top < 0); }); }).observe(acts);
})();
