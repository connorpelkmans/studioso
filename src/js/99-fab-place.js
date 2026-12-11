/* ===== module: 99-fab-place.js ===== */
// The round add button (103-phone-design.css) sits just right of the page on a computer, in the margin beside it, rather than over
// the page's own corner. Measured from where the page really ends, so it follows any width, the side menu and its collapse.
(function fabPlace(){
  const root = document.documentElement, GAP = 16;
  const set = on => { if (root.classList.contains("fab-gutter") !== on) root.classList.toggle("fab-gutter", on); };
  const place = () => {
    const f = document.getElementById("fab"), v = document.getElementById("view");
    if (!f || !v || innerWidth < 980) { set(false); return; }
    const r = v.getBoundingClientRect(), size = f.offsetWidth || 60, rtl = getComputedStyle(root).direction === "rtl";
    const room = rtl ? r.left : innerWidth - r.right;
    // only when the margin can hold it with space on both sides; otherwise it keeps its corner
    if (room < size + GAP * 2) { set(false); return; }
    // where it should start (just past the page) against where it is now; the difference is what to move it by (its fixed box can be
    // offset from the window by the page's own layout, so the distance is measured, not assumed)
    set(true);
    const want = rtl ? r.left - GAP - size : r.right + GAP, fr = f.getBoundingClientRect(), now = parseFloat(root.style.getPropertyValue("--fab-end")) || parseFloat(getComputedStyle(f).insetInlineEnd) || 0;
    const shift = rtl ? fr.left - want : want - fr.left;
    if (Math.abs(shift) >= 1) root.style.setProperty("--fab-end", Math.round(now - shift) + "px");
  };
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
