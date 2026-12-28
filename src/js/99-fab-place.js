/* ===== module: 99-fab-place.js ===== */
// The round add button (103-phone-design.css) sits just right of the page on a computer, in the margin beside it, rather than over
// the page's own corner. Measured from where the page really ends, so it follows any width, the side menu and its collapse.
// (Its sizes are set on the button and the page themselves, never on the whole document: a changed variable there makes the browser
// work out the style of everything on the page again)
(function fabPlace(){
  const root = document.documentElement, GAP = 36, MIN_GAP = 24, BIG = 60, SMALL = 48, MAX_ROOM = 64;
  const set = on => { if (root.classList.contains("fab-gutter") !== on) root.classList.toggle("fab-gutter", on); };
  // Where the page's content really ends: cards, glows and wide boards can reach past the page's own box, so its children and their
  // children are measured too (anything fixed, like the companion, isn't part of the page)
  const edges = v => {
    const r = v.getBoundingClientRect(); let left = r.left, right = r.right;
    // clip: the box of a scrolling parent, whose overflow (a wide timeline scrolled sideways) is out of sight and isn't the page's edge
    const look = (el, clip) => { const b = el.getBoundingClientRect(); if (!b.width || !b.height) return null; const st = getComputedStyle(el); if (st.position === "fixed" || st.visibility === "hidden" || st.display === "none") return null;
      const l = clip ? Math.max(b.left, clip.left) : b.left, r = clip ? Math.min(b.right, clip.right) : b.right; if (r <= l) return null;
      left = Math.min(left, l); right = Math.max(right, r);
      return st.overflowX !== "visible" ? {left: l, right: r} : clip || null; };
    for (const c of v.children) { const clip = look(c); for (const g of c.children) look(g, clip); }
    return {left: Math.max(0, left), right: Math.min(innerWidth, right)};
  };
  const place = () => {
    const f = document.getElementById("fab"), v = document.getElementById("view");
    if (!f || !v || innerWidth < 980) { set(false); if (v) v.style.removeProperty("--fab-room"); return; }
    const rtl = getComputedStyle(root).direction === "rtl", r = edges(v);
    // the margin as it is without any room this already made (--fab-room narrows the page, 103-phone-design.css)
    const had = parseFloat(v.style.getPropertyValue("--fab-room")) || 0;
    let room = (rtl ? r.left : innerWidth - r.right) - had;
    // a margin a little too narrow for the full button with clear space either side: the page gives up the difference (at most
    // MAX_ROOM), so the button never squeezes in next to the cards
    const need = BIG + GAP * 2, extra = room < need && room + MAX_ROOM >= need ? need - room : 0;
    if (Math.abs(extra - had) >= 1) v.style.setProperty("--fab-room", extra + "px");
    room += extra;
    // only when the margin can hold it with clear space on both sides; a narrow margin takes a slightly smaller button, centred in it,
    // so it never sits tight against the page's cards; otherwise it keeps its corner
    const size = room >= BIG + GAP * 2 ? BIG : room >= SMALL + MIN_GAP * 2 ? SMALL : 0;
    if (!size) { set(false); v.style.removeProperty("--fab-room"); moved(); return; }
    const gap = size === BIG ? GAP : Math.floor((room - size) / 2);
    if (f.style.getPropertyValue("--fab-size") !== size + "px") f.style.setProperty("--fab-size", size + "px");
    // where it should start (just past the page) against where it is now; the difference is what to move it by (its fixed box can be
    // offset from the window by the page's own layout, so the distance is measured, not assumed)
    set(true);
    const want = rtl ? r.left - gap - size : r.right + gap, fr = f.getBoundingClientRect(), now = parseFloat(f.style.getPropertyValue("--fab-end")) || parseFloat(getComputedStyle(f).insetInlineEnd) || 0;
    const shift = rtl ? fr.left - want : want - fr.left;
    if (Math.abs(shift) >= 1) f.style.setProperty("--fab-end", Math.round(now - shift) + "px");
    moved();
  };
  // the companion keeps clear of this button (98-companion.js): once it moves or changes size, it checks where it stands again
  let last = "", movedT = 0;
  const moved = () => { const f = document.getElementById("fab"), r = f && f.getBoundingClientRect(), k = r ? [r.left, r.top, r.width].map(Math.round).join() : "";
    if (k === last) return; last = k; clearTimeout(movedT); movedT = setTimeout(() => { try { if (window.SBCOMP && SBCOMP.place) SBCOMP.place(false); } catch (e) {} }, 60); };
  let raf = 0; const soon = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(place); };
  const start = () => {
    place(); addEventListener("resize", soon);
    const v = document.getElementById("view");
    if (v && window.ResizeObserver) new ResizeObserver(soon).observe(v);
    // the side menu folding away (99-rail-toggle.js) moves the page
    new MutationObserver(soon).observe(root, {attributes: true, attributeFilter: ["class"]});
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
