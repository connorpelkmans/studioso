// Public flashcard pages
(function () {
  "use strict";
  var panel = document.getElementById("study"), list = document.querySelectorAll(".pub-terms li[data-front]");
  var start = document.querySelector("[data-pub-study]");
  if (!panel || !list.length || !start) return;
  // each side shows as the list does (with its math drawn), the plain text is for the reader's label
  var cards = Array.prototype.map.call(list, function (li) { return {f: li.getAttribute("data-front") || "", b: li.getAttribute("data-back") || "", fe: li.querySelector(".t"), be: li.querySelector(".d")}; });
  var order = cards.map(function (c, i) { return i; }), i = 0, back = false;
  var card = panel.querySelector("[data-pub-card]"), pos = panel.querySelector("[data-pub-pos]");
  var prev = panel.querySelector("[data-pub-prev]"), next = panel.querySelector("[data-pub-next]"), shuf = panel.querySelector("[data-pub-shuffle]");
  function draw() {
    var c = cards[order[i]];
    card.className = "pub-card" + (back ? " is-back" : "");
    card.textContent = "";
    var s = document.createElement("small"); s.textContent = back ? "Definition" : "Term";
    var t = document.createElement("span"), src = back ? c.be : c.fe;
    if (src) Array.prototype.forEach.call(src.childNodes, function (n) { t.appendChild(n.cloneNode(true)); }); else t.textContent = back ? c.b : c.f;
    card.appendChild(s); card.appendChild(t);
    card.setAttribute("aria-label", (back ? "Definition: " : "Term: ") + (back ? c.b : c.f) + ". Card " + (i + 1) + " of " + cards.length + ". Press to flip.");
    pos.textContent = (i + 1) + " of " + cards.length;
    prev.disabled = i === 0; next.disabled = i >= cards.length - 1;
  }
  function go(d) { var j = Math.max(0, Math.min(cards.length - 1, i + d)); if (j !== i) { i = j; back = false; draw(); } }
  start.addEventListener("click", function (e) { e.preventDefault(); panel.hidden = false; draw(); card.focus(); panel.scrollIntoView({block: "center", behavior: "smooth"}); });
  card.addEventListener("click", function () { back = !back; draw(); });
  prev.addEventListener("click", function () { go(-1); });
  next.addEventListener("click", function () { go(1); });
  shuf.addEventListener("click", function () { for (var k = order.length - 1; k > 0; k--) { var r = Math.floor(Math.random() * (k + 1)), x = order[k]; order[k] = order[r]; order[r] = x; } i = 0; back = false; draw(); });
  panel.addEventListener("keydown", function (e) {
    if (e.key === "ArrowRight") { go(1); e.preventDefault(); }
    else if (e.key === "ArrowLeft") { go(-1); e.preventDefault(); }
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
