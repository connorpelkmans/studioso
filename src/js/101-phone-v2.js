/* ===== module: 101-phone-v2.js ===== */
/* Phones: the page's name in the top bar (with the date over the Board) */
(() => {
  const mqPhone = window.matchMedia ? matchMedia("(max-width:639px)") : null;
  const isPhone = () => mqPhone ? mqPhone.matches : innerWidth < 640;
  const navBtn = t => document.querySelector(`nav.tabs .in [data-tab="${t}"]`);
  const label = t => { const b = navBtn(t); return b ? b.textContent.trim() : ""; };
  const norm = x => String(x || "").replace(/\s+/g, " ").trim().toLowerCase();
  function titleBox(){
    let el = document.getElementById("phTitle");
    if (!el) {
      const host = document.querySelector("header.top .top-row > div:first-child"); if (!host) return null;
      el = document.createElement("div"); el.id = "phTitle"; el.className = "ph-title"; el.setAttribute("aria-hidden", "true");
      el.innerHTML = `<span class="ph-k"></span><span class="ph-t"></span>`;
      host.appendChild(el);
    }
    return el;
  }
  function update(){
    try {
      const el = titleBox(); if (!el) return;
      const tab = (typeof ui !== "undefined" && ui.tab) || "board";
      const cur = document.querySelector('nav.tabs .in [aria-current="page"]');
      // the tab's name without its count badge
      const navName = b => { const c = b.cloneNode(true); c.querySelectorAll(".grp-dot,.fc-navdue,.nm-dot").forEach(x => x.remove()); return c.textContent.trim(); };
      const t = tab === "archive" ? "Archive" : (cur && navName(cur)) || label(tab) || (tab.charAt(0).toUpperCase() + tab.slice(1));
      const k = tab === "board" ? (document.getElementById("todayLabel") || {}).textContent || "" : "";
      el.querySelector(".ph-t").textContent = t;
      el.classList.toggle("ph-long", t.length > 8);
      el.querySelector(".ph-k").textContent = k.trim();
      el.querySelector(".ph-k").hidden = !k.trim();
      const view = document.getElementById("view"); if (!view) return;
      // (Groups has no views to switch between, so its list keeps a plain page title, with Friends and Profile beside it)
      if (isPhone() && tab === "notes" && !view.querySelector(":scope > .pview-tabs")) {
        // drawn as the other tabs' switch with its one choice picked (a real tab button, so every theme styles it the same way);
        // to screen readers it's just the page's heading
        const pill = document.createElement("div"); pill.className = "pview-tabs pg-tabs ph-solo"; pill.setAttribute("role", "heading"); pill.setAttribute("aria-level", "2"); pill.setAttribute("aria-label", t);
        pill.innerHTML = `<button type="button" class="ph-solo-t" aria-selected="true" aria-hidden="true" tabindex="-1"></button>`; pill.firstChild.textContent = t;
        view.insertBefore(pill, view.firstChild);
      }
      const sel = view.querySelector(":scope > .pview-tabs [aria-selected=true], :scope > .pview-tabs.ph-solo > .ph-solo-t");
      const selT = sel ? norm(sel.textContent) : "";
      const same = new Set([norm(t), sel ? norm(sel.textContent) : "", tab === "courses" ? "your courses" : "", tab === "flashcards" ? "your decks" : "", tab === "flashcards" ? "your quizzes" : "", tab === "flashcards" && /maps$/.test(selT) ? "concept maps" : "", /(writing|studio)$/.test(selT) ? "writing studio" : "", tab === "flashcards" && /^present/.test(selT) ? "presentations" : "", "study " + norm(t)].filter(Boolean));
      view.querySelectorAll(":scope > .view-head > h2, :scope > .tl-controls > h2, :scope > * > .view-head > h2").forEach(h => { const x = norm(h.textContent); h.classList.toggle("ph-dup", (same.has(x) && tab !== "groups") || (!!selT && x.startsWith(selT + " "))); });
      view.querySelectorAll(":scope > .view-head, :scope > section > .view-head").forEach(v => { const h = v.querySelector(":scope > h2.ph-dup"), rest = [...v.children].filter(c => c !== h); v.classList.toggle("ph-btns", !!h && rest.length > 0 && rest.length <= 3 && rest.every(c => c.matches("button.btn"))); });
      const row = view.querySelector(":scope > .cf-row");
      if (row && isPhone()) view.querySelectorAll(":scope > .view-head.ph-btns").forEach(v => {
        const box = document.createElement("div"); box.className = "cf-acts";
        [...v.children].filter(c => c.matches("button.btn")).forEach(b => box.appendChild(b));
        row.appendChild(box); v.classList.remove("ph-btns"); v.classList.add("ph-moved");
      });
      const nav = view.querySelector(":scope > .view-head .sch-nav");
      if (nav && isPhone() && nav.closest(".due-head")) nav.closest(".due-head").classList.add("ph-sch");   // (Due Dates: the same row, its one button left out in the open)
      else if (nav && isPhone() && !nav.querySelector(".ph-more")) {
        const btns = [...nav.children].filter(c => c.matches(".btn"));
        if (btns.length) {
          const n = btns.reduce((k, b) => k + (Number((b.querySelector(".sch-ntc-n") || {}).textContent) || 0), 0);
          const d = document.createElement("details"); d.className = "ph-more";
          d.innerHTML = `<summary class="btn small" aria-label="Options${n ? `, ${n} notice${n === 1 ? "" : "s"}` : ""}"><span>Options</span>${n ? `<span class="bn-n" aria-hidden="true">${n}</span>` : ""}<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></summary><div class="ph-menu" role="menu"></div>`;
          const m = d.querySelector(".ph-menu"); btns.forEach(b => { b.setAttribute("role", "menuitem"); m.appendChild(b); });
          nav.appendChild(d); nav.closest(".view-head").classList.add("ph-sch");
        }
      }
      const tree = view.querySelector(":scope > .fwrap > .ftree"), ft = view.querySelector(":scope > .tl-controls.f-title");
      if (tree && isPhone() && !view.querySelector(":scope > .f-row")) {
        const nodes = [...tree.querySelectorAll(".fnode")], cur = tree.querySelector(".fnode.on") || nodes[0];
        const nm = b => ((b.querySelector(".fn-name") || b).textContent || "").trim(), cnt = b => ((b.querySelector(".n") || {}).textContent || "").trim();
        const depth = b => { const g = b.closest(".fgroup"); return g && g.querySelector(".fnode") !== b ? 1 : 0; };
        const row = document.createElement("div"); row.className = "cf-row f-row";
        row.innerHTML = `<label class="cf-pick on"><span class="cf-l"></span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg><select data-f-pick aria-label="Folder"></select></label>`;
        row.querySelector(".cf-l").textContent = cur ? nm(cur) : "All Files";
        const sel = row.querySelector("select");
        nodes.forEach((b, i) => { const o = document.createElement("option"); o.value = String(i); o.textContent = "\u2003".repeat(depth(b)) + nm(b) + (cnt(b) ? ` (${cnt(b)})` : ""); if (b.dataset.c && b.dataset.c !== "all") o.dataset.course = b.dataset.c; if (b === cur) o.selected = true; sel.appendChild(o); });
        sel.addEventListener("change", () => { const b = nodes[Number(sel.value)]; if (b) b.click(); });
        // Scan to PDF and Convert don't fit beside the folder and sort on one line: with Cloud and Recently Deleted they go in a ⋯ More menu
        const extra = ft ? [...ft.children].filter(c => c.matches(".pde-scan-btn, [data-act='pdt-tools'], [data-act='pdt-convert'], [data-act='pdt-batch']")) : [];
        if (ft) [...ft.children].filter(c => c.matches(".cl-btn, [data-act='trash-open'], .trash-btn")).forEach(c => {
          if (extra.length) { if (c.matches(".trash-btn")) { const l = document.createElement("span"); l.textContent = "Recently Deleted"; c.insertBefore(l, c.querySelector("span")); } extra.push(c); return; }
          c.classList.add("ph-ic"); row.appendChild(c);
        });
        if (extra.length) {
          const d = document.createElement("details"); d.className = "ph-more f-more";
          d.innerHTML = `<summary class="btn small" aria-label="More file actions" title="More"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg></summary><div class="ph-menu" role="menu"></div>`;
          const m = d.querySelector(".ph-menu"); extra.forEach(b => { b.setAttribute("role", "menuitem"); m.appendChild(b); });
          row.appendChild(d);
        }
        const sort = ft && ft.querySelector(":scope > .segb"); if (sort) row.appendChild(sort);
        view.insertBefore(row, view.querySelector(":scope > .fwrap"));
        if (ft) ft.classList.add("ph-moved");
        tree.classList.add("ph-moved");
      }
      const rvh = view.querySelector(":scope > .view-head"), rcf = view.querySelector(":scope > .cf-row");
      if (rvh && rcf && isPhone() && !rcf.querySelector(".cf-acts")) {
        const tbs = [...rvh.children].filter(c => c.matches(".trash-btn"));
        if (tbs.length) {
          const box = document.createElement("div"); box.className = "cf-acts";
          const rest = [...rvh.children].filter(c => !c.matches("h2, .trash-btn") && c.getClientRects().length);
          // every button joins the course row (Concept Maps has Sort and Import too); with more than one besides the bin they go icon-only
          if (rvh.matches("[data-cm-list]")) { rest.forEach(b => box.appendChild(b)); if (rest.length > 1) box.classList.add("ph-many"); }
          else if (rest.length === 1) box.appendChild(rest[0]);
          tbs.forEach(b => box.appendChild(b)); rcf.appendChild(box);
          rvh.classList.add("ph-fill");
          if (![...rvh.children].some(c => !c.matches("h2") && c.getClientRects().length)) rvh.classList.add("ph-moved");
        }
      }
      const nbr = view.querySelector(":scope > .nb-row"), ntc = view.querySelector(":scope > .tl-controls");
      if (nbr && ntc && isPhone() && !nbr.querySelector(".cf-acts")) {
        const box = document.createElement("div"); box.className = "cf-acts cf-acts-wide";
        [...ntc.children].filter(c => !c.matches("h2")).forEach(c => box.appendChild(c));
        if (box.children.length) { nbr.appendChild(box); ntc.classList.add("ph-moved"); }
      }
      const tc = view.querySelector(":scope > .tl-controls:has(> .segb)");
      if (row && tc && isPhone() && !row.querySelector(".cf-acts")) {
        const box = document.createElement("div"); box.className = "cf-acts cf-acts-wide";
        [...tc.children].filter(c => !c.matches("h2, .segb")).forEach(c => box.appendChild(c));
        if (box.children.length) row.appendChild(box);
      }
    } catch (e) {}
  }
  // The nav shape and the bar colour only change with the layout, theme or skin: measured once per frame, and only when one of those changed
  let raf = 0, seatSig = "", tintSig = "";
  const sig = () => { const r = document.documentElement; return [isPhone(), r.dataset.theme || "", r.dataset.skin || "", r.dataset.hc || "", r.dataset.ts || "", (document.getElementById("skinCss") || {textContent: ""}).textContent.length].join("|"); };
  function later(force){
    if (force) { seatSig = ""; tintSig = ""; }
    if (raf) return;
    raf = requestAnimationFrame(() => {
      raf = 0;
      arrangeBar();
      const s = sig(), nav = document.querySelector("nav.tabs");
      const seat = s + "|" + (nav ? nav.dataset.fit || "" : "") + "|" + ((document.querySelector('nav.tabs .in [data-tab="companion"]') || {}).offsetWidth ? 1 : 0);
      if (seat !== seatSig) { seatSig = seat; seatCut(); }
      // checked every time (cheap): a theme's colours can land a moment after the switch, which left the strip stale
      tintSig = s; barTint();
    });
  }
  hook("render", () => { update(); fitChat(); later(false); });
  // Phones: iOS paints the strip behind the clock and battery in the page's theme colour
  function barTint(){
    const m = document.querySelector('meta[name="theme-color"]'); if (!m) return;
    // one probe kept in the page (hidden, out of the layout): adding and removing one each time made the browser lay the page out again
    let probe = barTint.probe; if (!probe || !probe.isConnected) { probe = barTint.probe = document.createElement("i"); probe.setAttribute("aria-hidden", "true"); probe.style.cssText = "position:fixed;left:0;top:0;width:0;height:0;visibility:hidden;pointer-events:none;contain:strict"; document.body.appendChild(probe); }
    const want = "var(" + (isPhone() ? "--paper" : "--spine") + ")"; if (probe.style.color !== want) probe.style.color = want;
    const c = getComputedStyle(probe).color;
    if (c && m.getAttribute("content") !== c) m.setAttribute("content", c);
  }
  // Course pickers: a small flat coloured dot and just the course code, in a menu of our own (the phone's own picker
  // can't colour anything). Each course dropdown keeps working as a normal one underneath.
  const optCourse = o => state.courses && (state.courses[o.dataset.course || o.value] || null);
  function courseDots(root){
    if (!root || !root.querySelectorAll) return;
    root.querySelectorAll("select").forEach(sel => {
      if (sel.dataset.cs) return;
      const opts = [...sel.options]; if (!opts.some(optCourse)) return;
      sel.dataset.cs = "1"; sel.classList.add("cs-custom");
      opts.forEach(o => { const c = optCourse(o); if (c && !o.dataset.course) o.textContent = courseLabel(c); });
      csDot(sel);
      sel.addEventListener("change", () => csDot(sel));
    });
  }
  function csDot(sel){
    const o = sel.options[sel.selectedIndex], c = o && optCourse(o);
    if (c) { sel.style.setProperty("--cs-dot", c.color); sel.classList.add("has-dot"); } else { sel.style.removeProperty("--cs-dot"); sel.classList.remove("has-dot"); }
  }
  let csOpen = null, csKeyAt = 0;
  // Keys: Esc closes (back to the dropdown), the arrows, Home and End move between the choices, Enter or Space picks one
  const csKey = e => {
    if (!csOpen) return;
    csKeyAt = Date.now();
    if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); const s = csOpen.sel; csClose(); try { s.focus({preventScroll: true}); } catch (x) {} return; }
    const bs = [...csOpen.menu.querySelectorAll("button")], i = bs.indexOf(document.activeElement);
    const to = {ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: bs.length - 1}[e.key];
    if (to === undefined || !bs.length) { if (e.key === "Tab") { e.preventDefault(); const s = csOpen.sel; csClose(); try { s.focus({preventScroll: true}); } catch (x) {} } return; }
    e.preventDefault(); e.stopPropagation(); bs[Math.max(0, Math.min(bs.length - 1, i < 0 && to < 0 ? 0 : to))].focus();
  };
  function csClose(){ if (!csOpen) return; csOpen.back.remove(); csOpen.menu.remove(); document.removeEventListener("keydown", csKey, true); csOpen = null; }
  function csShow(sel){
    csClose();
    const host = sel.closest("dialog[open]") || document.body, menu = document.createElement("div"), back = document.createElement("div");
    menu.className = "cs-menu"; menu.setAttribute("role", "listbox"); back.className = "cs-back";
    { const lb = sel.getAttribute("aria-label") || (sel.labels && sel.labels[0] && sel.labels[0].textContent.trim()) || ""; if (lb) menu.setAttribute("aria-label", lb); }
    [...sel.options].filter(o => !o.disabled && !o.hidden).forEach(o => {
      const c = optCourse(o), b = document.createElement("button");
      b.type = "button"; b.setAttribute("role", "option"); b.setAttribute("aria-selected", String(o.selected));
      const ab = !c && window.SBAllDot ? SBAllDot(sel, o) : "", d = document.createElement("i"); d.className = c || ab ? "cs-dot" : "cs-gap"; if (c) d.style.setProperty("--c", c.color); else if (ab) d.style.background = ab; b.appendChild(d);
      const t = document.createElement("span"); t.textContent = o.textContent; b.appendChild(t);
      if (o.selected) { const k = document.createElement("span"); k.className = "cs-tick"; k.setAttribute("aria-hidden", "true"); k.textContent = "\u2713"; b.appendChild(k); }
      b.addEventListener("click", e => {
        e.preventDefault(); e.stopPropagation(); csClose();
        if (sel.value !== o.value) { sel.value = o.value; csDot(sel); sel.dispatchEvent(new Event("input", {bubbles: true})); sel.dispatchEvent(new Event("change", {bubbles: true})); }
        // back to the dropdown only for a pick made with the keyboard: on iPad and iPhone, focusing a dropdown during a tap opens the
        // system's own picker on top, a second course selector. A key pressed in the last moment isn't enough on its own (a tap
        // right after a keyboard pick counted as one): the click must also come from a key, which gives it no click count
        if (e.detail === 0 && Date.now() - csKeyAt < 600) try { sel.focus({preventScroll: true}); } catch (err) {}
      });
      menu.appendChild(b);
    });
    back.addEventListener("click", e => { e.preventDefault(); e.stopPropagation(); csClose(); });
    host.appendChild(back); host.appendChild(menu);
    if (innerWidth < 640) menu.classList.add("cs-sheet");
    else {
      const r = sel.getBoundingClientRect(), w = Math.max(r.width, 220);
      menu.style.width = w + "px"; menu.style.left = Math.max(8, Math.min(r.left, innerWidth - w - 8)) + "px"; menu.style.maxHeight = Math.min(innerHeight * 0.5, 360) + "px";
      const h = menu.offsetHeight; menu.style.top = (r.bottom + 6 + h <= innerHeight - 8 ? r.bottom + 6 : Math.max(8, r.top - h - 6)) + "px";
    }
    csOpen = {menu, back, sel}; document.addEventListener("keydown", csKey, true);
    // the chosen one has focus, so VoiceOver and the keyboard start there
    const cur = menu.querySelector('[aria-selected="true"]') || menu.querySelector("button"); if (cur && cur.scrollIntoView) cur.scrollIntoView({block: "center"});
    if (cur) try { cur.focus({preventScroll: true}); } catch (e) {}
  }
  // Take over the tap on a course dropdown (a mouse click, or a touch that did not scroll)
  // (on a mouse or trackpad the app's own dropdown already handles selects, and shows the dots too)
  const csFine = () => !!(window.matchMedia && matchMedia("(pointer:fine)").matches);
  const csIs = el => el && el.tagName === "SELECT" && el.classList.contains("cs-custom") && !el.disabled && !csFine();
  let csT = null;
  // On a touch screen the dropdown itself ignores touches (CSS), so the phone's own picker can never open; a tap
  // that lands on one (found by where it fell) opens our menu instead
  const csAt = e => {
    if (csFine() || !e.target || !e.target.closest || e.target.closest("button, a, input, textarea, .cs-menu, .cs-back")) return null;
    for (const sel of document.querySelectorAll("select.cs-custom")) {
      if (sel.disabled || !sel.offsetParent && getComputedStyle(sel).position !== "fixed") continue;
      const r = sel.getBoundingClientRect();
      if (e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom && (sel.parentElement || sel).contains(e.target)) return sel;
    }
    return null;
  };
  document.addEventListener("click", e => { const sel = csAt(e); if (sel) { e.preventDefault(); e.stopPropagation(); csShow(sel); } }, true);
  document.addEventListener("mousedown", e => { if (csIs(e.target) && e.button === 0) e.preventDefault(); }, true);
  document.addEventListener("click", e => { if (csIs(e.target)) { e.preventDefault(); e.stopPropagation(); csShow(e.target); } }, true);
  document.addEventListener("touchstart", e => { const t = e.touches[0]; csT = csIs(e.target) && t ? {x: t.clientX, y: t.clientY, el: e.target} : null; }, {capture: true, passive: true});
  document.addEventListener("touchend", e => {
    if (!csT || e.target !== csT.el) { csT = null; return; }
    const t = e.changedTouches[0]; const moved = t ? Math.hypot(t.clientX - csT.x, t.clientY - csT.y) : 99, sel = csT.el; csT = null;
    if (moved < 10) { e.preventDefault(); csShow(sel); }
  }, {capture: true, passive: false});
  try { new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(n => { if (n.nodeType === 1) courseDots(n.parentNode && n.tagName === "OPTION" ? n.parentNode : n); }))).observe(document.body, {childList: true, subtree: true}); } catch (e) {}
  hook("render", () => courseDots(document));
  window.SBBARTINT = barTint;
  try { const mq = matchMedia("(prefers-color-scheme: dark)"); (mq.addEventListener ? mq.addEventListener("change", () => setTimeout(barTint, 50)) : mq.addListener(() => setTimeout(barTint, 50))); } catch (e) {}
  /* The bottom bar on phones: the companion's seat is always there, in the exact middle, and the other tabs share the space
     either side of it. Board, Calendar and Review stay on the left (where thumbs expect them); everything else (Notes, Courses,
     Groups, Essentials' More, and anything added later) goes on the right. Each side gets half of the bar, so the seat stays
     centred whether a side has 2, 3 or 4 tabs; tabs on one side share their half equally. */
  const LEFT = ["board", "plan", "flashcards"];
  const RANK = {board: 1, plan: 2, flashcards: 3, notes: 5, courses: 6, groups: 7};
  const shown = el => { if (!el || el.hidden) return false; const cs = getComputedStyle(el); return cs.display !== "none" && cs.visibility !== "hidden"; };
  const rankOf = el => el.dataset.tab ? (RANK[el.dataset.tab] || 8) : el.classList.contains("ess-more") ? 9 : 10;
  let barSig = "";
  function arrangeBar(){
    const inn = document.querySelector("nav.tabs .in"); if (!inn) return;
    const comp = inn.querySelector(':scope > [data-tab="companion"]');
    const kids = [...inn.children];
    if (!isPhone() || !comp || !shown(comp)) {
      if (barSig) { barSig = ""; inn.style.removeProperty("grid-template-columns"); kids.forEach(k => { k.style.removeProperty("grid-column"); k.style.removeProperty("grid-row"); k.classList.remove("ph-nl", "ph-nr"); }); }
      return;
    }
    const rest = kids.filter(k => k !== comp && shown(k)).sort((a, b) => rankOf(a) - rankOf(b));
    let left = rest.filter(k => LEFT.includes(k.dataset.tab)), right = rest.filter(k => !left.includes(k));
    // a side with nothing on it (shouldn't happen: Board, Calendar and Review always show) splits the rest evenly instead
    if (!left.length || !right.length) { const h = Math.ceil(rest.length / 2); left = rest.slice(0, h); right = rest.slice(h); }
    const L = left.length, R = right.length;
    const sig = rest.map(k => k.dataset.tab || k.className).join(",") + "|" + L;
    if (sig === barSig) return;
    barSig = sig;
    // L tracks of R fr on the left and R tracks of L fr on the right: both sides add up to L*R fr, so the seat sits in the middle
    // (important: the phone stylesheet sets the bar's columns with !important, which an ordinary inline style can't beat)
    const put = (el, col) => { el.style.setProperty("grid-column", String(col), "important"); el.style.setProperty("grid-row", "1", "important"); };
    inn.style.setProperty("grid-template-columns", `${L ? `repeat(${L},minmax(0,${R || 1}fr)) ` : ""}var(--ph-seat-w,58px)${R ? ` repeat(${R},minmax(0,${L || 1}fr))` : ""}`, "important");
    kids.forEach(k => { k.style.removeProperty("grid-column"); k.style.removeProperty("grid-row"); k.classList.remove("ph-nl", "ph-nr"); });
    left.forEach((k, i) => put(k, i + 1));
    put(comp, L + 1);
    right.forEach((k, i) => put(k, L + 2 + i));
    // the tabs either side of the seat get its cut-out when they're the page you're on
    if (L) left[L - 1].classList.add("ph-nl");
    if (R) right[0].classList.add("ph-nr");
    seatSig = "";   // the neighbours (and their sizes) changed: redraw the cut-outs
  }
  // Tabs come and go (Essentials unlocks, Show Everything, Groups after signing in): re-arrange when the bar's buttons change
  // (arrangeBar only re-applies when the set of shown tabs differs, so its own neighbour classes don't loop back here)
  try { const inn0 = () => document.querySelector("nav.tabs .in"); const mo = new MutationObserver(() => later(false));
    const watch = () => { const i = inn0(); if (i) mo.observe(i, {childList: true, subtree: true, attributes: true, attributeFilter: ["class", "hidden"]}); else setTimeout(watch, 300); }; watch(); } catch (e) {}
  if (mqPhone) { try { (mqPhone.addEventListener ? mqPhone.addEventListener("change", () => later(true)) : mqPhone.addListener(() => later(true))); } catch (e) {} }
  window.addEventListener("sb:essentials", () => { barSig = ""; later(true); });
  // The tabs either side of the companion's seat
  function seatCut(){
    const nav = document.querySelector("nav.tabs"), comp = document.querySelector('nav.tabs .in [data-tab="companion"]'); if (!nav) return;
    const fresh = [];
    [[".ph-nl", "--ph-selm-l"], [".ph-nr", "--ph-selm-r"]].forEach(([q, k]) => {
      const b = document.querySelector(`nav.tabs .in > ${q}`); if (!b || !isPhone() || !comp) return;
      const br = b.getBoundingClientRect(), cr = comp.getBoundingClientRect(); if (!br.width || !cr.width) return;
      const w = br.width, h = br.height, right = cr.left > br.left;
      const cx = right ? cr.left + cr.width / 2 - br.left : br.right - (cr.left + cr.width / 2), cy = cr.top - 16 + 28 - br.top;
      const R = 36, f = 6, r = 14, n = v => Math.round(v * 100) / 100;
      const x1 = cx - Math.sqrt((R + f) ** 2 - (cy - f) ** 2);
      const y2 = cy + Math.sqrt(Math.max(0, (R + f) ** 2 - (w - f - cx) ** 2));
      if (!(x1 > r) || !(y2 < h - 2)) return;
      const on = (px, py) => [cx + (px - cx) * R / (R + f), cy + (py - cy) * R / (R + f)];
      const [t1x, t1y] = on(x1, f), [t2x, t2y] = on(w - f, y2), r2 = Math.min(r, h - y2);
      const d = `M${r} 0H${n(x1)}A${f} ${f} 0 0 1 ${n(t1x)} ${n(t1y)}A${R} ${R} 0 0 0 ${n(t2x)} ${n(t2y)}A${f} ${f} 0 0 1 ${n(w)} ${n(y2)}V${n(h - r2)}A${n(r2)} ${n(r2)} 0 0 1 ${n(w - r2)} ${n(h)}H${r}A${r} ${r} 0 0 1 0 ${n(h - r)}V${r}A${r} ${r} 0 0 1 ${r} 0Z`;
      const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${n(w)} ${n(h)}' preserveAspectRatio='none'><path d='${d}'${right ? "" : ` transform='translate(${n(w)} 0) scale(-1 1)'`}/></svg>`;
      fresh.push([k, `url("data:image/svg+xml,${encodeURIComponent(svg)}")`]);
    });
    if (fresh.length === 2) { fresh.forEach(([k, v]) => { if (nav.style.getPropertyValue(k) !== v) nav.style.setProperty(k, v); }); nav.classList.add("ph-seatcut"); }
    else nav.classList.remove("ph-seatcut");
  }
  hook("boot", () => setTimeout(() => { update(); fitChat(); later(true); }, 0));
  // Companion chat on a phone
  function fitChat(){
    const root = document.documentElement, view = document.getElementById("view");
    const on = !!view && isPhone() && typeof ui !== "undefined" && ui.tab === "companion" && !!view.querySelector(".cpt-log");
    root.classList.toggle("ph-lock", on);
    if (!on) { if (view && view.style.height) view.style.height = ""; return; }
    if (scrollY) scrollTo(0, 0);
    const vv = window.visualViewport, vh = typeof window.sbVisibleH === "function" ? window.sbVisibleH() : vv ? vv.height : innerHeight, nav = document.querySelector("nav.tabs");
    const nr = nav && getComputedStyle(nav).display !== "none" ? nav.getBoundingClientRect() : null, navTop = nr && nr.height ? nr.top : innerHeight;
    const bottom = Math.min(navTop - 12, vh - 8), top = view.getBoundingClientRect().top;
    const log = document.getElementById("cptLog"), pin = !!log && root.classList.contains("cpt-typing") && log.scrollHeight - log.scrollTop - log.clientHeight < 60;
    view.style.height = Math.max(200, Math.floor(bottom - top)) + "px";
    if (pin) log.scrollTop = log.scrollHeight;
  }
  addEventListener("sb-kb-cover", fitChat);
  if (window.visualViewport) { visualViewport.addEventListener("resize", fitChat); visualViewport.addEventListener("scroll", () => { if (root().classList.contains("ph-lock") && scrollY) scrollTo(0, 0); }); }
  const root = () => document.documentElement;
  // Typing in the companion chat: the profile card folds away (CSS, html.cpt-typing) and comes back when you're done.
  // The live companion is drawn on its own layer, so it is walked along with its circle while the card moves, and the
  // newest message stays in view as the chat grows and shrinks.
  let typeT = 0, typeRaf = 0;
  function follow(pin){
    cancelAnimationFrame(typeRaf); const t0 = performance.now(), log = document.getElementById("cptLog");
    const step = () => { dispatchEvent(new Event("scroll")); if (pin && log) log.scrollTop = log.scrollHeight; if (performance.now() - t0 < 520) typeRaf = requestAnimationFrame(step); };
    typeRaf = requestAnimationFrame(step);
  }
  // The card's motion: the iOS sheet curve, about as long as the keyboard takes. The small face in the title bar flies
  // from the big circle on the way in and back to it on the way out, so it reads as one companion moving, not a swap.
  const MORPH = 440, EASE = "cubic-bezier(.32,.72,0,1)";
  // opening back out is gentler and a little longer (a soft ease in and out), so nothing snaps into place
  const UNFOLD = 520, UNFOLD_EASE = "cubic-bezier(.45,0,.2,1)";
  function fly(head, toRing){
    const face = head.querySelector(".cpt3-mini > :first-child"), ring = head.querySelector(".cpt3-ring");
    if (!face || !ring || !face.animate) return;
    const f = face.getBoundingClientRect(), g = ring.getBoundingClientRect(); if (!f.width || !g.width) return;
    const at = `translate(${Math.round(g.left + g.width / 2 - (f.left + f.width / 2))}px,${Math.round(g.top + g.height / 2 - (f.top + f.height / 2))}px) scale(${(g.width * 0.86 / f.width).toFixed(3)})`;
    face.animate(toRing ? [{transform: "none"}, {transform: at}] : [{transform: at}, {transform: "none"}], {duration: MORPH, easing: EASE});
  }
  function typing(on){
    const r = root(); if (r.classList.contains("cpt-typing") === on) return;
    const log = document.getElementById("cptLog"), pin = !!log && log.scrollHeight - log.scrollTop - log.clientHeight < 60;
    const head = document.querySelector("#view .cpt-head.cpt3"), still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!head || still || !r.classList.contains("ph-lock")) { r.classList.toggle("cpt-typing", on); follow(pin); return; }
    clearTimeout(head._t); r.classList.add("cpt-morph");
    if (on) {
      const ringBefore = head.querySelector(".cpt3-ring").getBoundingClientRect();
      head.style.height = head.offsetHeight + "px"; void head.offsetHeight; r.classList.add("cpt-typing"); head.style.height = "";
      const face = head.querySelector(".cpt3-mini > :first-child"), ring = head.querySelector(".cpt3-ring");
      if (face && face.animate) { const f = face.getBoundingClientRect(); if (f.width) face.animate([{transform: `translate(${Math.round(ringBefore.left + ringBefore.width / 2 - (f.left + f.width / 2))}px,${Math.round(ringBefore.top + ringBefore.height / 2 - (f.top + f.height / 2))}px) scale(${(ringBefore.width * 0.86 / f.width).toFixed(3)})`}, {transform: "none"}], {duration: MORPH, easing: EASE}); }
      if (ring) ring.style.opacity = "";
    } else {
      // the reverse of folding: the card opens back out while the small face grows back down into the big circle
      const face = head.querySelector(".cpt3-mini > :first-child"), from = face ? face.getBoundingClientRect() : null;
      r.classList.add("cpt-unfold");
      head.style.height = head.offsetHeight + "px"; r.classList.remove("cpt-typing");
      const full = head.scrollHeight; void head.offsetHeight; head.style.height = full + "px";
      const ring = head.querySelector(".cpt3-ring"), slot = ring && ring.querySelector(".cpt-face-slot");
      if (ring && ring.animate && from && from.width) {
        const to = ring.getBoundingClientRect(), k = (from.width / 0.86) / to.width;
        // the circle carries a copy of the face on the way (the live companion fades back in once it has landed)
        let copy = null;
        // the circle carries a copy of the live companion as it is right now (its eyes, outfit and pose), hovering in step with
        // it, so when they swap nothing changes: no eyes popping open, no hover starting from still
        const live = document.querySelector(".cp-front .cp");
        if (slot && (live || face.firstElementChild)) {
          copy = document.createElement("span"); copy.className = "cpt3-fly";
          if (live) {
            const c = live.cloneNode(true); c.removeAttribute("style"); c.classList.add("cp-copy"); c.querySelectorAll(".cp-hit, .cp-fx, .cp-shadow").forEach(e => e.remove());
            copy.appendChild(c); slot.appendChild(copy);
            const lb = live.querySelector(".cp-breathe .cp-rig"), cb = c.querySelector(".cp-breathe .cp-rig");
            const la = lb && lb.getAnimations()[0], ca = cb && cb.getAnimations()[0];
            // share the live hover's start time rather than copying its current time: the copy's animation is still waiting for
            // its first frame here (after a redraw that can be several frames), and a copied time would stand still until then
            if (la && ca) try { if (la.startTime != null) ca.startTime = la.startTime; else ca.currentTime = la.currentTime; } catch (e) {}
            head._sync = () => { const a1 = lb && lb.getAnimations()[0], a2 = cb && cb.getAnimations()[0]; if (a1 && a2) try { a1.currentTime = a2.currentTime; } catch (e) {} };
          } else { copy.innerHTML = face.innerHTML; slot.appendChild(copy); }
        }
        ring.style.opacity = "1"; ring.style.transition = "none";
        const a = ring.animate([{transform: `translate(${Math.round(from.left + from.width / 2 - (to.left + to.width / 2))}px,${Math.round(from.top + from.height / 2 - (to.top + to.height / 2))}px) scale(${k.toFixed(3)})`}, {transform: "none"}], {duration: UNFOLD, easing: UNFOLD_EASE});
        // the copy stays until the live companion (the same size, in the same spot) has faded in over it, then fades away:
        // never two companions, never one of a different size
        // the copy and the live companion (the same size, in the same spot) swap in a single frame once it has landed: never two
        const done = () => { ring.style.opacity = ""; ring.style.transition = ""; };
        a.finished.then(done, done);
        head._copy = copy; head._ringA = a;
      }
    }
    const ms = on ? MORPH : UNFOLD, ringA = on ? null : head._ringA, gen = head._gen = (head._gen || 0) + 1; head._ringA = null;
    const settle = () => { if (head._gen !== gen) return; head.style.height = ""; if (head._sync) { head._sync(); head._sync = null; } r.classList.remove("cpt-morph", "cpt-unfold"); if (head._copy) { head._copy.remove(); head._copy = null; } follow(false); };
    // the swap back to the live companion waits for the circle to land: its animation only starts on the next frame, which
    // after a redraw (or on a slow phone) can be a good while after this, and swapping early shows a smaller copy pop to full size
    head._t = setTimeout(() => { if (ringA && ringA.playState === "running") ringA.finished.then(settle, settle); else settle(); }, ms + 20);
    follow(pin);
  }
  document.addEventListener("focusin", e => { if (e.target && e.target.id === "cptIn" && isPhone()) { clearTimeout(typeT); typing(true); } });
  // the card opens back up together with the keyboard sliding away, not a beat after it
  { let wasKb = false; new MutationObserver(() => { const kb = root().classList.contains("kb-open"); if (wasKb && !kb && root().classList.contains("cpt-typing")) { clearTimeout(typeT); typing(false); } wasKb = kb; }).observe(document.documentElement, {attributes: true, attributeFilter: ["class"]}); }
  document.addEventListener("focusout", e => { if (!e.target || e.target.id !== "cptIn") return; clearTimeout(typeT); typeT = setTimeout(() => { const a = document.activeElement; if (!(a && a.id === "cptIn")) typing(false); }, 180); });
  // a page redraw while folded (often from the keyboard closing) opens the card with the same animation, never in one jump
  hook("render", () => { const a = document.activeElement; if (!(a && a.id === "cptIn")) { if (root().classList.contains("cpt-typing")) { clearTimeout(typeT); typing(false); } } else if (isPhone()) root().classList.add("cpt-typing"); });
  // An Options menu closes after a choice, or a tap anywhere else
  document.addEventListener("click", e => {
    document.querySelectorAll("details.ph-more[open]").forEach(d => { if (!d.contains(e.target) || e.target.closest(".ph-menu .btn")) d.open = false; });
  });
  // once a menu closes, its ⋯ button doesn't stay highlighted (it kept the focus from the tap); someone moving with a keyboard
  // keeps their place
  document.addEventListener("toggle", e => {
    const d = e.target; if (!(d instanceof HTMLDetailsElement) || d.open || !d.classList.contains("ph-more")) return;
    const s = d.querySelector(":scope > summary"), a = document.activeElement; if (!s || !(a === s || d.contains(a))) return;
    let kb = false; try { kb = s.matches(":focus-visible"); } catch (x) {}
    if (!kb) a.blur();
  }, true);
  // The phone course filter (see chipsHtml)
  document.addEventListener("change", e => { const s = e.target; if (!s || !s.matches || !s.matches("select[data-course-filter]")) return; ui.filter = s.value || "all"; render(); });
  // The phone note board dropdown
  document.addEventListener("change", e => {
    const s = e.target; if (!s || !s.matches || !s.matches("select[data-nb-pick]")) return;
    const b = s.value === "__new" ? document.querySelector('.nb-boards [data-act="nb-new"]') : [...document.querySelectorAll('.nb-boards [data-act="nb-pick"]')].find(x => (x.dataset.id || "") === s.value);
    s.blur();
    if (b) b.click();
    if (s.value === "__new") setTimeout(() => { try { render(); } catch (x) {} }, 0);
  });
  let wasPhone = isPhone();
  addEventListener("resize", () => { if (isPhone() !== wasPhone) { wasPhone = isPhone(); scheduleRender(); } else update(); fitChat(); later(true); });

})();

