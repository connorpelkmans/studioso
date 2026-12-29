/* ===== module: 99-scene-hold.js ===== */
// On every page with an animated theme (not the plain color themes, and not with animations turned off): a round pause button in the top
// corner, left of the school sync circle when that shows, that holds the background scene and the companion still, and plays them again.
// On a phone it shows only in a flashcard or quiz session, and leaving the session plays them again.
// Only for this visit; changing to a color theme plays them again, as the button leaves with the scene.
(function sceneHold(){
  const PAUSE = '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><rect x="6.5" y="5" width="3.8" height="14" rx="1.2"/><rect x="13.7" y="5" width="3.8" height="14" rx="1.2"/></svg>';
  const PLAY = '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M8 5.6v12.8c0 .8.9 1.3 1.6.9l10-6.4c.6-.4.6-1.3 0-1.7l-10-6.4C8.9 4.3 8 4.8 8 5.6z"/></svg>';
  const M = () => window.SBMotion;
  const SEL = "#sceneArt, #compLayer, #compFront";
  const b = document.createElement("button");
  b.type = "button"; b.className = "mo-hold";
  // animations the page started by script (the companion's bounces and walks) pause and play with it
  const anims = on => { try { document.getAnimations().forEach(a => { const t = a.effect && a.effect.target; if (t && t.closest && t.closest(SEL)) on ? a.pause() : a.play(); }); } catch (e) {} };
  const sync = () => {
    const on = !!(M() && M().held && M().held());
    b.innerHTML = on ? PLAY : PAUSE; b.setAttribute("aria-pressed", String(on));
    const l = on ? "Play the background and companion again" : "Pause the background and companion";
    b.setAttribute("aria-label", l); b.title = l;
  };
  const set = on => { if (!M() || !M().hold) return; M().hold(on); anims(on); sync(); };
  b.addEventListener("click", () => set(!(M().held && M().held())));
  // there's a scene to hold (nothing may stay held with no button to play it again)
  const useful = () => !!document.getElementById("sceneArt") && document.documentElement.dataset.motion !== "static" && (innerWidth >= 640 || !!document.querySelector("#view .sess-head"));
  // where the sync circle goes, it goes: in the header's buttons when those show (phones), else the top corner
  const place = () => {
    const ha = document.querySelector(".head-actions"), inHead = !!ha && ha.getBoundingClientRect().width > 0 && getComputedStyle(ha).display !== "none";
    b.className = inHead ? "icon-btn mo-hold mo-head" : "mo-hold";
    if (inHead) { const sy = document.getElementById("lmsSyncIco"), ref = sy && sy.parentElement === ha ? sy : ha.firstChild; if (b.parentElement !== ha || b.nextSibling !== ref) ha.insertBefore(b, ref); }
    else if (b.parentElement !== document.body) document.body.appendChild(b);
  };
  const check = () => { if (useful()) place(); else if (M() && M().held && M().held()) set(false); };
  const start = () => {
    place(); sync();
    hook("render", check);
    window.addEventListener("resize", check); window.addEventListener("sb-motion", check);
  };
  if (document.body) start(); else document.addEventListener("DOMContentLoaded", start);
})();
