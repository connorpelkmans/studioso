/* ===== module: 99-rail-toggle.js ===== */
/* In a flashcard or quiz session on a wide screen, a small round handle on the side menu's edge (the app's own back chevron,
   pointing left) tucks the menu away so the session has the whole screen; the same handle, now at the screen's left edge and
   pointing right, brings it back. The choice is remembered for the next session. Only the CSS (103-phone-design.css) decides
   when it shows: in a session (#view has .sess-head), with the side menu on screen. */
(function railToggle(){
  const KEY = "sb:rail-off";
  const CHEV = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>';
  let off = false; try { off = localStorage.getItem(KEY) === "1"; } catch (e) {}
  const root = document.documentElement;
  const b = document.createElement("button");
  b.type = "button"; b.className = "rail-tog"; b.innerHTML = CHEV;
  const sync = () => {
    root.classList.toggle("rail-off", off);
    b.setAttribute("aria-label", off ? "Show the menu" : "Hide the menu for a full screen session");
    b.title = off ? "Show the menu" : "Hide the menu";
    b.setAttribute("aria-expanded", String(!off));
  };
  // the handle sits on the menu's right edge, wherever the menu's width (text size, theme) puts it
  const place = () => { const n = document.querySelector("nav.tabs"); if (!n) return; root.style.setProperty("--rail-edge", Math.round(n.getBoundingClientRect().width) + "px"); };
  // coming back, the menu slides in over a quarter second: the theme's mirror in its strip (103-phone-design.css) stays until
  // the menu covers it, so the bare page behind never flashes
  let back = 0;
  b.addEventListener("click", () => { off = !off; try { localStorage.setItem(KEY, off ? "1" : "0"); } catch (e) {}
    clearTimeout(back); root.classList.toggle("rail-back", !off); if (!off) back = setTimeout(() => root.classList.remove("rail-back"), 400);
    sync(); });
  const start = () => {
    document.body.append(b); sync(); place();
    const n = document.querySelector("nav.tabs");
    if (n && window.ResizeObserver) new ResizeObserver(place).observe(n); else window.addEventListener("resize", place);
  };
  if (document.body) start(); else document.addEventListener("DOMContentLoaded", start);
})();
