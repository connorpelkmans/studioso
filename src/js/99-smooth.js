/* ===== module: 99-smooth.js ===== */
/* Smooth reveals: tabs, sheets, menus and opened sections ease in (opacity and movement only, so they stay fast) */
(function(){
  const root = document.documentElement;
  const on = () => root.dataset.motion !== "static" && styleCfg().motion !== false && !(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);
  let userAt = 0;
  // (the page is laid out again to restart the animation only when it is still running from last time; a fresh one just starts)
  // sm-in's fade-up animates transform, which stands in for the element's own while it runs: anything placed with a transform (a toast or
  // pill centred with translateX(-50%)) showed off to one side, then jumped back when it ended, so those are left alone,
  // and so are notices (.toast), which have their own fade and only move between the page and a pop-up as the screen changes.
  // Something with its own entrance (the Shop's sticker peek) is left alone too: taking this one off afterwards started its own
  // over, so it faded in, vanished and faded in again.
  const play = (el, cls) => { if (!el || !on()) return; if (cls === "sm-in" && !el.classList.contains(cls) && (el.matches(".toast") || (cs => cs.transform !== "none" || cs.animationName !== "none")(getComputedStyle(el)))) return; if (el.classList.contains(cls)) { el.classList.remove(cls); void el.offsetWidth; } el.classList.add(cls); setTimeout(() => el.classList.remove(cls), 420); };

  // A pop-up opens with nothing highlighted: the browser would otherwise put focus (and its ring) on the first button, the close X
  const showModal0 = HTMLDialogElement.prototype.showModal;
  // On a phone no sheet raises the keyboard by itself: the person taps the box they want to type in
  const phoneW = () => matchMedia("(max-width:639px)").matches;
  const quiet = d => {
    // Search is opened to type in, so its box keeps the focus (and the keyboard comes up)
    if (d && d.id === "sxDlg") return;
    try {
      const a = document.activeElement;
      // A heading the sheet focused on purpose stays focused, so screen readers start there
      if (a && a !== d && d.open && d.contains(a) && !/^H[1-6]$/.test(a.tagName) && (phoneW() || !d.querySelector("[autofocus]")) && (phoneW() || !/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) && !a.isContentEditable) {
        // the sheet's heading takes focus (screen readers start at its name, Tab goes on from the top); with no heading, the sheet itself
        const h = [...d.querySelectorAll("h1,h2,h3,[role=heading]")].find(x => x.getClientRects().length) || d;
        if (!h.hasAttribute("tabindex")) { h.tabIndex = -1; h.classList.add("sm-focus-h"); }
        h.focus({preventScroll: true});
      }
    } catch (e) {}
  };
  // As it opens and again a frame later; a button the opener focused on purpose once it was open keeps the focus
  // (a typing box still doesn't on a phone)
  const quietOpen = d => {
    quiet(d); const was = document.activeElement;
    requestAnimationFrame(() => { const a = document.activeElement; if (a && a !== was && a.tagName === "BUTTON" && d.contains(a)) return; quiet(d); });
  };
  // Tab from that heading goes on from the top of the sheet: a sheet whose title sits under a colour band reaches the band's
  // Close (X) first, as it's seen, rather than last after the whole sheet
  document.addEventListener("keydown", e => {
    if (e.key !== "Tab" || e.shiftKey || e.altKey || e.ctrlKey || e.metaKey || e.defaultPrevented) return;
    const h = e.target, d = h && h.classList && h.classList.contains("sm-focus-h") ? h.closest("dialog[open]") : null; if (!d) return;
    const first = [...d.querySelectorAll('a[href],button:not([disabled]),input:not([disabled]):not([type="hidden"]),select:not([disabled]),textarea:not([disabled]),summary,[tabindex]:not([tabindex="-1"])')]
      .find(x => x.getClientRects().length && !x.closest("[inert],[hidden]") && (x.compareDocumentPosition(h) & Node.DOCUMENT_POSITION_FOLLOWING));
    if (first) { e.preventDefault(); first.focus(); }
  }, true);
  // the dialog itself would focus an [autofocus] box as it opens, which on a phone pops the keyboard up for a moment
  // (the sheet shrinks above it, then stretches back down as it drops), so on a phone nothing is marked to take focus
  const noAuto = d => { try { if (phoneW()) d.querySelectorAll("[autofocus]").forEach(x => x.removeAttribute("autofocus")); } catch (e) {} };
  // A pop-up's entrance waits for its first drawn frame. Opening one also builds it and redraws the page behind, which can take a
  // few hundred milliseconds on a phone; the slide-up's clock used to run through that, so by the first frame anyone saw it was
  // nearly over and the sheet seemed to pop into place. It's held at its start (still off the bottom, or see-through) until the
  // sheet has been drawn once, then plays in full.
  // (phones only: on computers pop-ups open as they always have)
  const hold = el => { if (!el || !on() || !phoneW()) return; el.classList.add("sm-hold"); requestAnimationFrame(() => requestAnimationFrame(() => el.classList.remove("sm-hold"))); };
  window.SBSMOOTH = Object.assign(window.SBSMOOTH || {}, {hold});
  HTMLDialogElement.prototype.showModal = function(){
    noAuto(this);
    dropGhost(this);
    const r = showModal0.apply(this, arguments);
    hold(this);
    quietOpen(this);
    return r;
  };
  // A sheet slides back down when it closes (phones); a pop-up on a computer fades and settles a little, quicker than it
  // opened. The sheet itself closes at once (nothing in the app waits on it); a still copy of how it looked plays over the page, then goes.
  const close0 = HTMLDialogElement.prototype.close;
  const reduced = () => !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);
  function dropGhost(d){ const g = d.__smGhost; if (g) { d.__smGhost = null; g.remove(); } }
  function sheetGhost(d){
    try {
      const phone = phoneW();
      if (!d.open || !on() || reduced() || !d.matches(":modal") || d.classList.contains("tour") || !document.body.showPopover) return null;
      const r = d.getBoundingClientRect(); if (r.height < 40 || r.top >= innerHeight) return null;
      const dim = getComputedStyle(d, "::backdrop").backgroundColor;
      const host = document.createElement("div"); host.className = "sm-ghost sm-skip"; host.setAttribute("aria-hidden", "true"); host.inert = true; host.setAttribute("popover", "manual");
      const c = d.cloneNode(true);
      // what was typed isn't copied with the elements, so carry it over
      const src = d.querySelectorAll("input,textarea,select"), dst = c.querySelectorAll("input,textarea,select");
      src.forEach((el, i) => { const t = dst[i]; if (!t) return; if (el.type === "checkbox" || el.type === "radio") t.checked = el.checked; else try { t.value = el.value; } catch (e) {} });
      // a closed dialog shown by hand, so nothing looking for an open sheet ever finds it; it wears the sheet's own box
      c.removeAttribute("open"); c.classList.add("sm-ghost-sheet");
      // a toast shown in the sheet stays behind on the page (a copy here would share its id)
      c.querySelectorAll("#toast").forEach(x => x.remove());
      // its drawings get ids of their own: a copy sharing them points its gradients at the closed (hidden) sheet's, which don't paint,
      // so a companion went black and white for the moment the sheet faded
      const idm = new Map(); c.querySelectorAll("[id]").forEach(e => { const n = e.id + "-smg"; idm.set(e.id, n); e.id = n; });
      if (idm.size) c.querySelectorAll("*").forEach(e => { for (const a of [...e.attributes]) { const v = a.value; if (v.indexOf("#") < 0) continue;
        const w = v.replace(/url\(\s*['"]?#([^)'"\s]+)['"]?\s*\)/g, (m, id) => idm.has(id) ? `url(#${idm.get(id)})` : m).replace(/^#(.+)$/, (m, id) => (a.name === "href" || a.name === "xlink:href") && idm.has(id) ? "#" + idm.get(id) : m);
        if (w !== v) e.setAttribute(a.name, w); } });
      const cs = getComputedStyle(d), box = {};
      ["display", "flexDirection", "background", "backgroundColor", "color", "border", "borderRadius", "padding", "boxShadow", "overflow", "fontFamily", "fontSize", "boxSizing"].forEach(k => { box[k] = cs[k]; });
      Object.assign(c.style, box, {position: "fixed", left: r.left + "px", top: r.top + "px", right: "auto", bottom: "auto", width: r.width + "px", height: r.height + "px", margin: "0", maxHeight: "none", maxWidth: "none", transform: "none", animation: "none"});
      const sc = d.querySelector(".sheet-body, .sheet"), sc2 = sc && c.querySelector(sc.classList.contains("sheet-body") ? ".sheet-body" : ".sheet"), st = sc ? sc.scrollTop : 0;
      // the copy's scroll area keeps the real one's height, so it still scrolls and keeps its scrollbar (on Windows that bar takes room:
      // without it the text got wider and re-wrapped the moment X was pressed)
      if (sc && sc2) { const sb = getComputedStyle(sc); Object.assign(sc2.style, {height: sc.getBoundingClientRect().height + "px", flex: "none", minHeight: "0", maxHeight: "none", overflowY: sb.overflowY, scrollbarGutter: sb.scrollbarGutter}); }
      host.innerHTML = `<div class="sm-ghost-dim" style="background:${dim && dim !== "rgba(0, 0, 0, 0)" ? dim : "rgba(10,14,22,.45)"}"></div>`;
      host.appendChild(c);
      return () => {
        document.body.appendChild(host); try { host.showPopover(); } catch (e) {}
        // on a computer the fading copy goes the moment the same sheet opens again with something new (see dropGhost)
        if (!phone) d.__smGhost = host;
        if (sc2) sc2.scrollTop = st;   // where it was scrolled to
        // it starts moving once it has been drawn where the sheet was, after the page's own work on closing (saving, redrawing the list): on a
        // phone that first drawing takes long enough that a slide already running was nearly over, or all over (Search), when it was first seen
        const done = () => host.remove(); setTimeout(done, 1200);
        const drawn = f => requestAnimationFrame(() => phone ? requestAnimationFrame(f) : f());
        drawn(() => {
          const ease = phone ? {duration: 300, easing: "cubic-bezier(.4,0,.6,1)", fill: "forwards"} : {duration: 150, easing: "cubic-bezier(.4,0,1,1)", fill: "forwards"};
          const a = phone ? c.animate([{transform: "translateY(0)"}, {transform: "translateY(" + Math.max(r.height, innerHeight - r.top) + "px)"}], ease)
            : c.animate([{opacity: 1, transform: "none"}, {opacity: 0, transform: "translateY(8px)"}], ease);
          host.firstChild.animate([{opacity: 1}, {opacity: 0}], ease);
          a.finished.then(done, done);
        });
      };
    } catch (e) { return null; }
  }
  let escGhost = null;
  HTMLDialogElement.prototype.close = function(){
    escGhost = null;
    const ghost = sheetGhost(this);
    const r = close0.apply(this, arguments);
    if (ghost) ghost();
    return r;
  };
  // Esc closes a pop-up through the browser, not close(): a stand-in is made as Esc is pressed and plays only if the pop-up
  // really closes (a sheet that asks "Discard changes?" first stops the Esc, and then nothing plays)
  document.addEventListener("cancel", e => { const d = e.target; escGhost = d instanceof HTMLDialogElement ? {d, run: sheetGhost(d)} : null; }, true);
  document.addEventListener("close", e => { const g = escGhost; escGhost = null; if (g && g.d === e.target && g.run && !e.target.open) g.run(); }, true);
  // The main sheets carry their own showModal (99-release.js), so wrap those too
  document.querySelectorAll("dialog").forEach(d => {
    if (!Object.prototype.hasOwnProperty.call(d, "showModal")) return;
    const f = d.showModal;
    d.showModal = function(){ noAuto(this); dropGhost(this); const r = f.apply(this, arguments); hold(this); quietOpen(this); return r; };
  });

  // A tab (or course / plan view) changing: the new page is there at once and its contents ease in over 150 ms (99-feel.js)

  // Tab bar: the tapped tab shows as selected at once, so the highlight fades in with the tap instead of after the page is drawn
  document.addEventListener("pointerup", e => {
    const b = e.target.closest && e.target.closest("nav.tabs button[data-tab]"); if (!b || !on()) return;
    b.parentNode.querySelectorAll('button[aria-current="page"]').forEach(o => { if (o !== b) o.setAttribute("aria-current", "false"); });
    b.setAttribute("aria-current", "page");
  }, true);

  // Anything the person taps may open something: for a moment after, new or revealed content eases in
  // The watcher only runs for that moment, so it costs nothing while scenes and the companion animate
  let stopT = 0;
  const mark = () => { userAt = performance.now(); if (!stopT) watch(); clearTimeout(stopT); stopT = setTimeout(() => { stopT = 0; mo.disconnect(); }, 700); };
  ["pointerdown", "keydown", "click"].forEach(t => document.addEventListener(t, mark, true));
  const recent = () => performance.now() - userAt < 600;
  const view = () => document.getElementById("view");
  // When the whole page is redrawn (a tab tapped, even the one already open), the pieces other parts of the app add to it straight
  // after (Today's Plan's Free Time and Flashcards menus, My Group Tasks...) are part of that page, not something just opened:
  // they show at once with it, rather than blinking out and fading back in
  let viewAt = -1e9;
  const inFreshView = t => performance.now() - viewAt < 700 && t instanceof Element && !!t.closest("#view");
  const mo = new MutationObserver(list => {
    if (list.some(m => m.type === "childList" && m.target.id === "view")) viewAt = performance.now();
    if (!recent() || !on()) return;
    let n = 0;
    for (const m of list) {
      if (n > 6) break;
      const t = m.target;
      if (m.type === "attributes") {
        if (!(t instanceof Element) || t.id === "view" || t.closest(".sm-skip") || inFreshView(t)) continue;
        const a = m.attributeName;
        // a page's own section tabs (a group's Chat, Members...) switch at once, like the app's tabs: no fade-up each time
        if (a === "hidden" && t.matches("#view [role=tabpanel]")) continue;
        // hidden taken off, or open/expanded flags turned on, or a "shut" class removed
        if ((a === "hidden" && !t.hidden) || (a === "open" && t.hasAttribute("open"))) { play(t, "sm-in"); n++; }
        else if (a === "class") {
          const was = (m.oldValue || "").split(/\s+/), now = [...t.classList];
          if ((was.includes("shut") && !now.includes("shut")) || (was.includes("collapsed") && !now.includes("collapsed"))) { const b = t.querySelector(":scope > .ui-sec-b, :scope > .body, :scope > .sec-b") || t; play(b, "sm-in"); n++; }
          else if (!was.includes("open") && now.includes("open") && /\b(ui-col|acc|drop|more|panel)/.test(t.className)) { play(t, "sm-in"); n++; }
        }
      } else if (m.type === "childList" && t !== view() && t.id !== "view" && !inFreshView(t)) {
        // a small piece of the page filled in (an opened section, a menu list); whole-page redraws land on #view and are skipped
        // A piece redrawn in place (swapped for a fresh copy of itself: same id, or same tag and kind) is already on screen, so it stays still:
        // fading it in again would blank it out and back each time fresh data arrives (opening a group used to flicker twice)
        // The companion's face on an AI icon (98-companion swapFaces) stands in for an icon that was already there, so it never
        // eases in by itself: Ask redraws its callout on every keystroke, and the face blinked out and back each key
        const was = new Set(); for (const r of m.removedNodes) if (r.nodeType === 1) was.add(r.id ? "#" + r.id : r.tagName + "." + (r.classList[0] || ""));
        for (const a of m.addedNodes) if (a.nodeType === 1 && !a.classList.contains("sm-in") && !(was.size && was.has(a.id ? "#" + a.id : a.tagName + "." + (a.classList[0] || ""))) && n < 6 && !a.closest(".sm-skip, .g2-band, .detail-head, .view-head, .cf-row, .qa-bar, nav, header") && !a.matches(".ra-more, .ph-more, .ph-menu, .cp-ai-face") && !/^(SCRIPT|STYLE|CANVAS)$/.test(a.tagName)) { if (t.tagName === "DIALOG") continue; play(a, "sm-in"); n++; }   // a sheet redrawn whole (a button pressed in it) stays still
      }
    }
  });
  const watch = () => mo.observe(document.body, {subtree: true, childList: true, attributes: true, attributeOldValue: true, attributeFilter: ["hidden", "open", "class"]});
})();
