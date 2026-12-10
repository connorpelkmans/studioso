/* ===== module: 99-feel.js: how the app feels to use (list motion, page fades, gestures, menus, touch slop, ticks) ===== */
/* Everything here is opacity and transform only, so nothing is laid out again to animate. Each part switches itself off when
   Animations are off (Settings) or the device asks for reduced motion. */
(function(){
  const root = document.documentElement;
  const MO = {fast: 100, quick: 150, base: 200, slow: 300, slower: 400, ease: "cubic-bezier(.2,0,0,1)", emph: "cubic-bezier(.2,.8,.2,1)"};
  const mq = q => !!(window.matchMedia && matchMedia(q).matches);
  const still = () => root.dataset.motion === "static" || (typeof styleCfg === "function" && styleCfg().motion === false) || mq("(prefers-reduced-motion: reduce)");
  const phoneW = () => mq("(max-width:639px)");
  const coarse = () => mq("(pointer: coarse)");
  const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const nativeApp = () => { try { const C = window.Capacitor; return !!(C && C.isNativePlatform && C.isNativePlatform()); } catch (e) { return false; } };
  const standalone = () => mq("(display-mode: standalone)") || navigator.standalone === true;
  const modalOpen = () => !!document.querySelector("dialog[open]");
  const buzz = k => { try { if (typeof sbHaptic === "function") sbHaptic(k); } catch (e) {} };
  const view = () => document.getElementById("view");

  /* ---------- Lists: rows slide to their new place after a redraw, and new rows fade in ----------
     The page is redrawn whole (01-render.js), so this measures the rows before, and again after, and plays the difference
     (the same way the Task Board's cards move, 01-events.js bfPlay; those keep their own and are left out here). */
  const ROWS = "li.plan-row, li.task, .nu-row, .card[data-id], [data-sort-id], .deck[data-id], .qz-card, .course-card";
  const rowKey = el => {
    const d = el.dataset, own = d.sortId || d.id;
    if (own) return (el.classList[0] || el.tagName) + ":" + own;
    const c = el.querySelector(".check[data-id], [data-id]");
    return c ? (el.classList[0] || el.tagName) + ":" + c.dataset.id : "";
  };
  const rowsIn = v => [...v.querySelectorAll(ROWS)].filter(el => !el.closest(".board") && !el.classList.contains("ghost"));
  const pageSig = () => [ui.tab, ui.courseId || "", ui.courseTab || "", ui.deckId || "", ui.grp || "", ui.boardView || "", ui.fc && ui.fc.mode || ""].join("|");
  function before(v){
    try {
      if (!v || still() || document.hidden || document.body.classList.contains("sorting")) return null;
      const m = new Map(), H = innerHeight;
      for (const el of rowsIn(v)) { const k = rowKey(el); if (!k || m.has(k)) continue; const r = el.getBoundingClientRect(); if (!r.width || r.bottom < -H || r.top > 2 * H) continue; m.set(k, r); if (m.size > 160) break; }
      return {m, sig: pageSig(), y: window.scrollY};
    } catch (e) { return null; }
  }
  function after(v, B){
    try {
      const fade = fadeDue(); if (fade) { pageFade(v, fade); return; }
      if (!B || !B.m.size || B.sig !== pageSig() || still()) return;
      const rows = rowsIn(v), H = innerHeight, moves = [], fresh = []; let kept = 0;
      for (const el of rows) {
        const k = rowKey(el); if (!k) continue; const a = B.m.get(k), b = el.getBoundingClientRect(); if (!b.width) continue;
        if (!a) { if (b.bottom > 0 && b.top < H) fresh.push(el); continue; }
        kept++;
        const dx = a.left - b.left, dy = a.top - b.top;
        if ((Math.abs(dx) < 1 && Math.abs(dy) < 1) || Math.abs(dy) > H || Math.abs(dx) > innerWidth) continue;
        if (b.bottom < 0 && a.bottom < 0 || b.top > H && a.top > H) continue;
        moves.push([el, dx, dy]);
      }
      // a different list under the same page (a filter, a new sort): nothing in common, so nothing to slide
      if (!kept || kept < B.m.size / 3) return;
      for (const [el, dx, dy] of moves) { if (!el.animate) continue; el.getAnimations().forEach(x => { if (x.id === "feel-flip") x.cancel(); }); el.animate([{transform: `translate(${dx}px,${dy}px)`}, {transform: "none"}], {duration: MO.slow, easing: MO.emph}).id = "feel-flip"; }
      if (fresh.length <= 4) for (const el of fresh) if (el.animate) el.animate([{opacity: 0, transform: "translateY(6px)"}, {opacity: 1, transform: "none"}], {duration: MO.base, easing: MO.emph}).id = "feel-new";
    } catch (e) {}
  }

  /* ---------- Pages: a tab or a page's own tab switched by hand fades its content in ----------
     The new page is drawn at once (nothing waits on the fade); only what's under the tab strip fades, so the strip a tap
     landed on never blinks. */
  let fadeAsk = null;
  const fadeDue = () => { const f = fadeAsk; fadeAsk = null; return f && performance.now() - f.at < 400 && !still() ? f : null; };
  const STRIPS = ".pg-tabs, [role=tablist]";
  // Which tab strip a tap landed on, found again in the new page by its place among the page's strips (and its label)
  const stripKey = el => { const v = document.getElementById("view"), all = v ? [...v.querySelectorAll(STRIPS)] : []; return {i: all.indexOf(el), label: el.getAttribute("aria-label") || ""}; };
  function pageFade(v, f){
    if (!v || !v.animate) return;
    const kind = f.kind;
    let kids;
    if (kind === "sub") {
      // only what comes after the tapped strip fades: the page's header, the Quick Add bar or a course's top bar above it (or
      // around it) stays still
      const all = [...v.querySelectorAll(STRIPS)], k = f.key || {};
      let strip = all[k.i] && (all[k.i].getAttribute("aria-label") || "") === k.label ? all[k.i] : all.find(x => k.label && x.getAttribute("aria-label") === k.label);
      if (strip) {
        kids = [];
        for (let el = strip; el && el !== v; el = el.parentElement) { let n = el.nextElementSibling; while (n) { kids.push(n); n = n.nextElementSibling; } }
      }
    }
    if (!kids) kids = [...v.children].filter(c => kind === "tab" || !(c.matches(".pg-tabs, .pview-tabs, [role=tablist]") || c.querySelector(":scope > .pg-tabs, :scope > [role=tablist]")));
    for (const c of kids.slice(0, 24)) c.animate([{opacity: 0}, {opacity: 1}], {duration: MO.quick, easing: "ease-out"}).id = "feel-fade";
  }
  // asked for by the tab bar (01-events.js tabSwap) and by a tap on a page's own tabs
  const askFade = (kind, key) => { fadeAsk = {kind, key, at: performance.now()}; };
  document.addEventListener("click", e => {
    if (!e.isTrusted || !e.target.closest) return;
    const b = e.target.closest("#view .pg-tabs > button, #view [role=tablist] > [role=tab]");
    if (b && b.getAttribute("aria-selected") !== "true" && !b.closest("dialog")) askFade("sub", stripKey(b.closest(STRIPS)));
  }, true);

  /* ---------- Ticks: a light tap under the finger when a choice changes ---------- */
  document.addEventListener("click", e => {
    if (!e.isTrusted || !e.target.closest) return;
    const b = e.target.closest(".pg-tabs > button, .segb > button, [role=tab], .seg > button, .cp-acc-tab");
    if (b && b.getAttribute("aria-selected") !== "true" && b.getAttribute("aria-pressed") !== "true" && !b.classList.contains("on")) buzz("tick");
  }, true);
  document.addEventListener("change", e => {
    const t = e.target; if (!e.isTrusted || !t || t.tagName !== "INPUT") return;
    if (t.type === "checkbox" || t.type === "radio") buzz("tick");
  }, true);

  /* ---------- A small menu at the pointer or the finger (right-click on a computer, touch and hold on a phone) ---------- */
  let menu = null;
  function closeMenu(){ if (!menu) return; const m = menu; menu = null; m.el.remove(); document.removeEventListener("pointerdown", m.away, true); document.removeEventListener("keydown", m.key, true); removeEventListener("scroll", closeMenu, true); removeEventListener("resize", closeMenu); removeEventListener("blur", closeMenu); if (m.back && m.back.isConnected) try { m.back.focus({preventScroll: true}); } catch (e) {} }
  function openMenu(x, y, items, o){
    closeMenu();
    const el = document.createElement("div"); el.className = "sb-dd feel-menu sm-skip"; el.setAttribute("role", "menu"); if (o && o.label) el.setAttribute("aria-label", o.label);
    el.innerHTML = items.map((it, i) => it === "-" ? `<div class="feel-menu-sep" role="separator"></div>` : `<button type="button" role="menuitem" class="sb-dd-opt${it.danger ? " feel-danger" : ""}" data-i="${i}"><span>${esc(it.label)}</span></button>`).join("");
    el.style.cssText = "position:fixed;left:0;top:0;visibility:hidden";
    (document.querySelector("dialog[open]:modal") || document.body).appendChild(el);
    const r = el.getBoundingClientRect(), pad = 8;
    el.style.left = Math.max(pad, Math.min(x, innerWidth - r.width - pad)) + "px";
    el.style.top = Math.max(pad, Math.min(y, innerHeight - r.height - pad)) + "px";
    el.style.visibility = "";
    const pick = i => { const it = items[i]; closeMenu(); if (it && it.run) try { it.run(); } catch (e) { console.warn("menu", e); } };
    el.addEventListener("click", e => { const b = e.target.closest("[data-i]"); if (b) pick(+b.dataset.i); });
    const away = e => { if (menu && !menu.el.contains(e.target)) closeMenu(); };
    const key = e => {
      if (!menu) return;
      const all = [...el.querySelectorAll("[data-i]")], i = all.indexOf(document.activeElement);
      if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); closeMenu(); }
      else if (e.key === "ArrowDown") { e.preventDefault(); (all[i + 1] || all[0]).focus(); }
      else if (e.key === "ArrowUp") { e.preventDefault(); (all[i - 1] || all[all.length - 1]).focus(); }
      else if (e.key === "Tab") { e.preventDefault(); closeMenu(); }
    };
    menu = {el, away, key, back: o && o.keys ? document.activeElement : null};
    // on the next turn, so the press that opened it doesn't also close it
    setTimeout(() => { if (!menu || menu.el !== el) return; document.addEventListener("pointerdown", away, true); document.addEventListener("keydown", key, true); addEventListener("scroll", closeMenu, true); addEventListener("resize", closeMenu); addEventListener("blur", closeMenu); }, 0);
    if (o && o.keys) { const f = el.querySelector("[data-i]"); if (f) f.focus({preventScroll: true}); }
    return el;
  }
  // The task a press landed on: a Task Board card, or a row in Today's Plan or a course's list
  const TASK_ROWS = ".card[data-id][data-act='edit-task'], li.plan-row, li.task, .nu-row";
  function taskAt(target){
    const row = target && target.closest && target.closest(TASK_ROWS); if (!row || !row.closest("#view")) return null;
    // a study session's row has no tick of its own: it opens the exam it's for, and that's all its menu offers
    const ck = row.matches(".card") ? row : row.querySelector(".check[data-id]"), any = ck || row.querySelector("[data-act='edit-task'][data-id]");
    const id = any && any.dataset.id, t = id && state.tasks && state.tasks[id]; return t ? {row, id, t, own: !!ck} : null;
  }
  const actClick = (act, id) => { const b = document.createElement("button"); b.type = "button"; b.hidden = true; b.dataset.act = act; b.dataset.id = id; document.body.appendChild(b); try { b.click(); } finally { b.remove(); } };
  function taskMenu(hit, x, y, keys){
    const {id, t, row} = hit, done = t.status === "done";
    if (!hit.own) return openMenu(x, y, [{label: "Open", run: () => actClick("edit-task", id)}], {label: t.title, keys});
    return openMenu(x, y, [
      {label: "Open", run: () => actClick("edit-task", id)},
      {label: done ? "Mark Not Done" : "Mark Done", run: () => toggleTask(id, (row.isConnected && row.querySelector(".check")) || document.body)},
      "-",
      {label: "Delete", danger: true, run: () => deleteTask(id)}
    ], {label: t.title, keys});
  }
  document.addEventListener("contextmenu", e => {
    if (e.defaultPrevented || e.target.closest("input, textarea, select, [contenteditable], a[href]")) return;
    const hit = taskAt(e.target); if (!hit) return;
    e.preventDefault();
    // a touch-and-hold that the browser turned into this event: one menu, whichever of the two gets there first
    if (holdDone && performance.now() - holdDone < 800) return;
    if (hold) { clearTimeout(hold.timer); hold = null; holdDone = performance.now(); swClear(); suppressNextClick(); }
    taskMenu(hit, e.clientX, e.clientY, e.detail === 0 || (e.clientX === 0 && e.clientY === 0));
  });
  // Shift+F10 and the Menu key open it for the focused task, as right-click does
  document.addEventListener("keydown", e => {
    if (!((e.key === "F10" && e.shiftKey) || e.key === "ContextMenu")) return;
    const hit = taskAt(document.activeElement); if (!hit) return;
    e.preventDefault(); const r = hit.row.getBoundingClientRect(); taskMenu(hit, r.left + 24, r.top + Math.min(r.height, 40), true);
  });

  /* ---------- Phones: touch and hold a task for its menu; swipe a task right to finish it, left to delete it ----------
     Rows only (Today's Plan, a course's list): a Task Board card is picked up by holding it, and its column swipes sideways. */
  let hold = null, holdDone = 0, sw = null;
  const SWIPE_ROWS = "li.plan-row, li.task";
  const sidewaysScroller = el => { for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) { if (p.scrollWidth > p.clientWidth + 4) { const o = getComputedStyle(p).overflowX; if (o === "auto" || o === "scroll") return true; } } return false; };
  const swClear = () => { if (!sw) return; const s = sw; sw = null; if (s.badge) s.badge.remove(); };
  function swBadge(s){
    if (s.badge) return s.badge;
    const b = document.createElement("div"); b.className = "feel-swipe sm-skip"; b.setAttribute("aria-hidden", "true");
    b.innerHTML = `<span class="feel-swipe-done"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></span><span class="feel-swipe-del"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg></span>`;
    document.body.appendChild(b); s.badge = b; return b;
  }
  document.addEventListener("pointerdown", e => {
    if (e.pointerType !== "touch" || !e.isPrimary || modalOpen() || menu) { if (menu && e.pointerType === "touch" && !menu.el.contains(e.target)) closeMenu(); return; }
    const hit = taskAt(e.target); if (!hit || hit.row.matches(".card") && hit.row.closest(".board")) return;
    // (most of a row is one big button that opens the task, so a swipe may start on it; a swipe that happens is never also a press)
    const onControl = !!e.target.closest("input, select, textarea, .check");
    clearTimeout(hold && hold.timer);
    hold = {x: e.clientX, y: e.clientY, hit, timer: setTimeout(() => {
      const h = hold; hold = null; if (!h || !h.hit.row.isConnected || sw && sw.locked) return;
      holdDone = performance.now(); swClear(); buzz("lift"); suppressNextClick();
      taskMenu(h.hit, h.x, h.y - 8, false);
    }, 500)};
    if (!onControl && hit.own && hit.row.matches(SWIPE_ROWS) && phoneW() && !sidewaysScroller(hit.row)) sw = {hit, x: e.clientX, y: e.clientY, t: performance.now(), dx: 0, locked: false, pid: e.pointerId, vx: 0, lx: e.clientX, lt: performance.now()};
  }, {capture: true, passive: true});
  document.addEventListener("pointermove", e => {
    if (hold && Math.hypot(e.clientX - hold.x, e.clientY - hold.y) > 10) { clearTimeout(hold.timer); hold = null; }
    const s = sw; if (!s || e.pointerId !== s.pid) return;
    const dx = e.clientX - s.x, dy = e.clientY - s.y, row = s.hit.row;
    if (!s.locked) {
      if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) { swClear(); return; }
      if (Math.abs(dx) < 12 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
      s.locked = true; s.r = row.getBoundingClientRect(); row.classList.add("feel-swiping"); try { row.setPointerCapture(s.pid); } catch (err) {}
    }
    const now = performance.now(); if (now - s.lt > 8) { s.vx = (e.clientX - s.lx) / (now - s.lt); s.lx = e.clientX; s.lt = now; }
    s.dx = dx; row.style.transform = `translateX(${dx}px)`;
    const b = swBadge(s), w = Math.abs(dx), far = w > Math.min(120, s.r.width * .35);
    b.dataset.side = dx > 0 ? "done" : "del"; b.classList.toggle("far", far);
    if (far !== s.far) { s.far = far; if (far) buzz("tick"); }
    b.style.cssText = `top:${s.r.top}px;height:${s.r.height}px;left:${dx > 0 ? s.r.left : s.r.right - w}px;width:${w}px`;
  }, {capture: true, passive: true});
  const swEnd = e => {
    if (hold) { clearTimeout(hold.timer); hold = null; }
    // lifting the finger after a hold opened the menu isn't a tap on the row
    if (menu && holdDone && performance.now() - holdDone < 8000 && e.pointerType === "touch") suppressNextClick();
    const s = sw; if (!s || (e.pointerId != null && e.pointerId !== s.pid)) return;
    if (!s.locked) { swClear(); return; }
    const row = s.hit.row, w = Math.abs(s.dx), dir = s.dx > 0 ? 1 : -1;
    const go = e.type === "pointerup" && (w > Math.min(120, s.r.width * .35) || (w > 40 && s.vx * dir > .5));
    suppressNextClick();
    row.classList.remove("feel-swiping");
    const done = () => { row.style.transform = ""; swClear(); };
    if (!go || !row.isConnected) { if (row.animate && !still()) { row.animate([{transform: `translateX(${s.dx}px)`}, {transform: "none"}], {duration: MO.base, easing: MO.emph}); } row.style.transform = ""; if (s.badge) s.badge.remove(); sw = null; return; }
    const act = () => { done(); if (dir > 0) toggleTask(s.hit.id, row.querySelector(".check") || document.body); else deleteTask(s.hit.id); };
    buzz(dir > 0 ? "tap" : "warning");
    if (row.animate && !still()) { const a = row.animate([{transform: `translateX(${s.dx}px)`, opacity: 1}, {transform: `translateX(${dir * (s.r.width + 24)}px)`, opacity: .4}], {duration: MO.quick, easing: "ease-in", fill: "forwards"}); if (s.badge) s.badge.style.opacity = "0"; const fin = () => { a.cancel(); act(); }; a.finished.then(fin, fin); }
    else act();
  };
  document.addEventListener("pointerup", swEnd, true);
  document.addEventListener("pointercancel", swEnd, true);
  // the tap that ends a hold or a swipe isn't also a press on the row under it
  let eatUntil = 0;
  const suppressNextClick = () => { eatUntil = performance.now() + 450; };
  document.addEventListener("click", e => { if (eatUntil && performance.now() < eatUntil && e.isTrusted && !(menu && menu.el.contains(e.target))) { eatUntil = 0; e.preventDefault(); e.stopPropagation(); } }, true);

  /* ---------- Phones: any sheet is pulled down by its top bar to close it (far enough, or with a flick) ---------- */
  let sd = null;
  const topSheet = t => { const d = t.closest && t.closest("dialog[open]"); try { return d && d.matches(":modal") && !d.classList.contains("tour") ? d : null; } catch (e) { return null; } };
  document.addEventListener("pointerdown", e => {
    if (!phoneW() || e.button > 0 || !e.isPrimary || sd) return;
    const grip = e.target.closest && e.target.closest(".sheet-head"), d = grip && topSheet(grip);
    if (!d || e.target.closest("button, input, a, select, textarea, [role=button]")) return;
    sd = {d, grip, y0: e.clientY, dy: 0, pid: e.pointerId, ly: e.clientY, lt: performance.now(), vy: 0, on: false};
    try { grip.setPointerCapture(e.pointerId); } catch (err) {}
  }, true);
  document.addEventListener("pointermove", e => {
    const s = sd; if (!s || e.pointerId !== s.pid) return;
    const dy = Math.max(0, e.clientY - s.y0), now = performance.now();
    if (now - s.lt > 8) { s.vy = (e.clientY - s.ly) / (now - s.lt); s.ly = e.clientY; s.lt = now; }
    if (!s.on) { if (dy < 6) return; s.on = true; s.h = s.d.getBoundingClientRect().height || innerHeight; s.d.classList.add("feel-dragging"); }
    s.dy = dy; s.d.style.transform = dy ? `translateY(${dy}px)` : "";
    s.d.style.setProperty("--feel-dim", String(Math.max(.25, 1 - dy / s.h)));
  }, true);
  const sdEnd = e => {
    const s = sd; if (!s || (e.pointerId != null && e.pointerId !== s.pid)) return; sd = null;
    if (!s.on) return;
    const d = s.d, far = e.type === "pointerup" && d.open && (s.dy > Math.min(140, s.h * .28) || (s.dy > 24 && s.vy > .5));
    const reset = () => { d.classList.remove("feel-dragging"); d.style.transform = ""; d.style.removeProperty("--feel-dim"); };
    let shut = false;
    if (far) { const ev = new Event("cancel", {cancelable: true}); d.dispatchEvent(ev); if (!ev.defaultPrevented) { buzz("tap"); try { d.close(); } catch (err) { d.removeAttribute("open"); } shut = true; } }
    if (shut) { setTimeout(reset, 350); return; }
    // not far enough (or the sheet asked to stay): it settles back
    if (d.animate && !still()) d.animate([{transform: `translateY(${s.dy}px)`}, {transform: "none"}], {duration: MO.slow, easing: MO.emph});
    reset();
  };
  document.addEventListener("pointerup", sdEnd, true);
  document.addEventListener("pointercancel", sdEnd, true);

  /* ---------- iPhone and iPad app: swipe in from the left edge to go back ----------
     Only in the installed app (Safari has its own edge swipe), and only when there is somewhere to go back to. */
  let eb = null;
  const canBack = () => { try { return modalOpen() || (window.SBROUTE && SBROUTE.depth() > 0) || ui.tab !== "board" || !!ui.courseId; } catch (e) { return false; } };
  const edgeOn = () => ios && (nativeApp() || standalone() || window.__SB_TEST_EDGE);
  function ebChip(){ const c = document.createElement("div"); c.className = "feel-back sm-skip"; c.setAttribute("aria-hidden", "true"); c.innerHTML = `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 5.5L8 12l6.5 6.5"/></svg>`; (document.querySelector("dialog[open]:modal") || document.body).appendChild(c); return c; }
  document.addEventListener("touchstart", e => {
    eb = null;
    if (!edgeOn() || e.touches.length !== 1) return;
    const p = e.touches[0]; if (p.clientX > 22 || !canBack()) return;
    if (e.target.closest && e.target.closest("canvas, #nbBoard, #wbHost, [contenteditable], input, textarea, .cm-stage, .pde-page")) return;
    eb = {x: p.clientX, y: p.clientY, t: performance.now(), dx: 0, on: false, chip: null};
  }, {passive: true});
  document.addEventListener("touchmove", e => {
    const s = eb; if (!s) return; const p = e.touches[0], dx = p.clientX - s.x, dy = p.clientY - s.y;
    if (!s.on) { if (Math.abs(dy) > 14 && Math.abs(dy) > Math.abs(dx)) { eb = null; return; } if (dx < 10) return; s.on = true; s.chip = ebChip(); }
    s.dx = dx; const k = Math.max(0, Math.min(1, dx / 90));
    s.chip.style.cssText = `top:${Math.max(60, Math.min(innerHeight - 80, p.clientY)) - 22}px;transform:translateX(${-44 + k * 56}px) scale(${.7 + k * .3});opacity:${k}`;
    const ready = dx > 80; if (ready !== s.ready) { s.ready = ready; s.chip.classList.toggle("far", ready); if (ready) buzz("tick"); }
  }, {passive: true});
  const ebEnd = e => {
    const s = eb; eb = null; if (!s || !s.on) return;
    const v = s.dx / Math.max(1, performance.now() - s.t), go = e.type === "touchend" && (s.dx > 80 || (s.dx > 30 && v > .5));
    const chip = s.chip; if (chip) { chip.style.transition = "transform .2s ease, opacity .2s ease"; chip.style.opacity = "0"; chip.style.transform = "translateX(-44px) scale(.7)"; setTimeout(() => chip.remove(), 240); }
    if (go) { suppressNextClick(); buzz("tap"); try { window.SBBACK && SBBACK.handle(); } catch (err) {} }
  };
  document.addEventListener("touchend", ebEnd, {passive: true});
  document.addEventListener("touchcancel", ebEnd, {passive: true});

  /* ---------- iPhone and iPad: the page gives a little past its top and bottom, then settles back ----------
     The page itself never over-scrolls (the header and tab bar would be dragged with it), so only the page's content moves. */
  let rb = null;
  const innerScrolls = t => { for (let p = t; p && p !== document.body && p.nodeType === 1; p = p.parentElement) { if (p.scrollHeight > p.clientHeight + 2) { const o = getComputedStyle(p).overflowY; if (o === "auto" || o === "scroll") return true; } } return false; };
  const rubber = (d, H) => (1 - 1 / (d * .55 / H + 1)) * H;
  document.addEventListener("touchstart", e => {
    rb = null;
    if (!ios || !coarse() || still() || e.touches.length !== 1 || modalOpen() || document.body.classList.contains("sorting") || root.classList.contains("board-max")) return;
    const v = view(); if (!v || !v.contains(e.target)) return;
    if (e.target.closest("canvas, #nbBoard, #nbScroll, #wbHost, .board, [contenteditable], textarea, .note.editing, .cm-stage, .sch-grid, .tl-scroll") || innerScrolls(e.target)) return;
    rb = {v, y: e.touches[0].clientY, base: null, off: 0};
  }, {passive: true});
  document.addEventListener("touchmove", e => {
    const s = rb; if (!s) return; if (e.touches.length !== 1 || sw && sw.locked || eb && eb.on) { rbBack(); return; }
    const y = e.touches[0].clientY, se = document.scrollingElement, top = se.scrollTop <= 0, bot = se.scrollTop + innerHeight >= se.scrollHeight - 1;
    if (s.base == null) { const dy = y - s.y; if ((top && dy > 2) || (bot && !top && dy < -2) || (top && bot && Math.abs(dy) > 2)) { s.base = y; s.dir = dy > 0 ? 1 : -1; } else { s.y = y; return; } }
    const d = (y - s.base) * s.dir;
    if (d <= 0 || (s.dir > 0 ? !top : !bot)) { if (s.off) { s.v.style.transform = ""; s.off = 0; } s.base = null; s.y = y; return; }
    s.off = s.dir * rubber(d, innerHeight); s.v.style.transform = `translate3d(0,${s.off.toFixed(1)}px,0)`;
  }, {passive: true});
  function rbBack(){
    const s = rb; rb = null; if (!s || !s.off) return;
    s.v.style.transform = "";
    if (s.v.animate) s.v.animate([{transform: `translate3d(0,${s.off.toFixed(1)}px,0)`}, {transform: "none"}], {duration: MO.slower, easing: "cubic-bezier(.25,1,.5,1)"});
  }
  document.addEventListener("touchend", rbBack, {passive: true});
  document.addEventListener("touchcancel", rbBack, {passive: true});

  /* ---------- Touch: a tap that lands just outside a small button still presses it ----------
     Buttons keep the size they're drawn at; a finger that misses one by a few points (inside the 44 point square the
     platforms ask for) is given to it, as phones' own controls do. */
  const HIT = "button:not([disabled]), a[href], [role=button], [role=tab], summary, input[type=checkbox], input[type=radio], label, select, [data-act]";
  const MIN = 44;
  document.addEventListener("click", e => {
    if (!e.isTrusted || !coarse() || e.detail === 0 || menu) return;
    const t = e.target; if (!t || !t.closest || t.closest(HIT) || t.closest("canvas, [contenteditable], textarea, input, #nbBoard, #wbHost, .note, .cm-stage, .sch-grid, .feel-menu")) return;
    if (t.tagName === "DIALOG") return;   // the dimmed page around a sheet: a tap there closes the sheet
    const x = e.clientX, y = e.clientY, scope = t.closest("dialog[open]") || document;
    let best = null, bd = 1e9;
    const seen = new Set();
    for (const [ox, oy] of [[0, -10], [0, 10], [-10, 0], [10, 0], [-8, -8], [8, -8], [-8, 8], [8, 8], [0, -5], [0, 5], [-5, 0], [5, 0]]) {
      const el = document.elementFromPoint(x + ox, y + oy), c = el && el.closest && el.closest(HIT);
      if (!c || seen.has(c) || !scope.contains(c) || c.closest("[inert]")) continue; seen.add(c);
      const r = c.getBoundingClientRect(); if (r.width >= MIN && r.height >= MIN) continue;
      // the square it would have had: its own box grown evenly to 44 points
      const gx = Math.max(0, (MIN - r.width) / 2), gy = Math.max(0, (MIN - r.height) / 2);
      if (x < r.left - gx || x > r.right + gx || y < r.top - gy || y > r.bottom + gy) continue;
      const d = Math.hypot(Math.max(r.left - x, 0, x - r.right), Math.max(r.top - y, 0, y - r.bottom));
      if (d < bd) { bd = d; best = c; }
    }
    if (!best) return;
    e.preventDefault(); e.stopPropagation();
    if (best.tagName === "SELECT" || best.tagName === "INPUT") { try { best.focus(); best.click(); } catch (err) {} } else best.click();
  }, true);

  /* ---------- In-between window sizes: the strip of page under the floating tab bar is softened (99-feel.css) ---------- */
  try { const sc = document.createElement("div"); sc.className = "feel-scrim sm-skip"; sc.setAttribute("aria-hidden", "true"); (document.body || root).appendChild(sc); } catch (e) {}

  window.SBFEEL = {before, after, askFade, menu: openMenu, closeMenu, MO};
})();
