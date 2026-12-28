/* ===== module: 97-badge-cut.js ===== */
/* A red count on a tab's icon (Review, Courses, Groups, More, the bell, a course's grade ring) cuts into the icon: the icon is clipped
   to leave a thin gap in the count's own shape, so whatever is behind shows through it. It was a ring painted in the sidebar's plain
   colour, which showed as a dark outline on a theme or an open tab. */
(function(){
  "use strict";
  const BADGES = "nav.tabs .fc-navdue,nav.tabs .grp-dot,nav.tabs .nm-dot,.ann-btn > .ann-n,.gp-main > .nm-ringpip";
  const iconOf = b => { const p = b.parentElement; return p && (p.querySelector(":scope > svg") || p.querySelector("svg")); };
  const CUT = new Map();   // icon -> the shape it has now
  const n1 = v => Math.round(v * 10) / 10;
  function cut(){
    // measured first, all together, then changed
    const want = new Map(), gap = innerWidth < 640 ? 1.5 : 2;
    document.querySelectorAll(BADGES).forEach(b => {
      const svg = iconOf(b); if (!svg) return;
      const r = b.getBoundingClientRect(), s = svg.getBoundingClientRect(); if (!r.width || !s.width) return;
      // in the icon's own pixels (the open tab's icon is drawn a little bigger)
      const w = parseFloat(getComputedStyle(svg).width) || s.width, k = w / s.width, g = gap * k;
      const x = (r.left - s.left) * k - g, y = (r.top - s.top) * k - g, W = r.width * k + 2 * g, H = r.height * k + 2 * g, h = s.height * k;
      if (x >= w || y >= h || x + W <= 0 || y + H <= 0) return;   // beside it
      const q = n1(Math.min(W, H) / 2), a = `a${q} ${q} 0 0 1 `;
      want.set(svg, `path(evenodd,"M-20 -20H${n1(w + 20)}V${n1(h + 20)}H-20Z M${n1(x + q)} ${n1(y)}H${n1(x + W - q)}${a}${q} ${q}V${n1(y + H - q)}${a}${-q} ${q}H${n1(x + q)}${a}${-q} ${-q}V${n1(y + q)}${a}${q} ${-q}Z")`);
    });
    CUT.forEach((v, svg) => { if (!want.has(svg)) { svg.style.clipPath = ""; CUT.delete(svg); } });
    want.forEach((v, svg) => { if (CUT.get(svg) !== v) { svg.style.clipPath = v; CUT.set(svg, v); } });
  }
  let raf = 0;
  const soon = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; cut(); }); };
  hook("render", soon);
  addEventListener("resize", soon);
  const nav = document.querySelector("nav.tabs");
  if (nav) {
    // (the focus timer's own ticking moves nothing here)
    new MutationObserver(rs => { if (rs.some(r => { const e = r.target.nodeType === 1 ? r.target : r.target.parentElement; return e && !e.closest(".nav-focus,#navPomo"); })) soon(); })
      .observe(nav, {childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ["aria-current", "data-fit", "hidden"]});
    ["transitionend", "animationend"].forEach(t => nav.addEventListener(t, soon));
    if (window.ResizeObserver) new ResizeObserver(soon).observe(nav);
  }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(soon);
  soon();
})();
