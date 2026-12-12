/* ===== module: 99-fc-fit.js ===== */
/* Flashcard text fits its card: a long front or back steps its font size down until it fits between the face's label and hint
   (and inside the face), down to a floor; only past that floor does it scroll. Runs on every flashcard face (study, review,
   the flashcard style gallery), not on the small one-line demos in the Style Shop. */
(() => {
  const MIN = 12, SEL = ".flip .face-text";
  const skip = el => !!el.closest(".cs-demo, .rv-f");
  function fits(el){
    if (el.scrollHeight > el.clientHeight + 1 || el.scrollWidth > el.clientWidth + 1) return false;
    const face = el.closest(".face"); if (!face) return true;
    const r = el.getBoundingClientRect(), f = face.getBoundingClientRect();
    if (r.top < f.top - .5 || r.bottom > f.bottom + .5) return false;
    const lab = face.querySelector(":scope > .face-label"), hint = face.querySelector(":scope > .face-hint");
    if (lab && lab.offsetParent && lab.getBoundingClientRect().bottom > r.top + 1) return false;
    if (hint && hint.offsetParent && hint.textContent.trim() && hint.getBoundingClientRect().top < r.bottom - 1) return false;
    return true;
  }
  function fit(el){
    if (skip(el) || !el.isConnected) return;
    const key = el.textContent + "|" + el.clientWidth + "|" + (el.closest(".face") || el).clientHeight;
    if (el.dataset.fitKey === key) return;
    el.style.fontSize = "";
    const base = parseFloat(getComputedStyle(el).fontSize) || 16;
    if (!fits(el)) {
      // the largest size from base down to MIN that fits, found by halving
      let lo = MIN, hi = base;
      el.style.fontSize = lo + "px";
      if (fits(el)) {
        while (hi - lo > .5) { const mid = (lo + hi) / 2; el.style.fontSize = mid + "px"; if (fits(el)) lo = mid; else hi = mid; }
        el.style.fontSize = Math.floor(lo * 2) / 2 + "px";
      }
    }
    el.dataset.fitKey = el.textContent + "|" + el.clientWidth + "|" + (el.closest(".face") || el).clientHeight;
  }
  let queued = false;
  function fitAll(force){
    if (queued && !force) return; queued = true;
    requestAnimationFrame(() => { queued = false; document.querySelectorAll(SEL).forEach(el => { if (force) delete el.dataset.fitKey; try { fit(el); } catch (e) {} }); });
  }
  hook("render", () => fitAll());
  const origSheet = typeof openSheet === "function" ? openSheet : null;
  if (origSheet) openSheet = function(){ const r = origSheet.apply(this, arguments); fitAll(); return r; };
  let rt = 0; addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(() => fitAll(true), 120); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => fitAll(true));
  // a card drawn outside a render (the flashcard style gallery, previews)
  new MutationObserver(ms => { if (ms.some(m => [...m.addedNodes].some(n => n.nodeType === 1 && (n.matches(SEL) || n.querySelector(SEL))))) fitAll(); }).observe(document.documentElement, {childList: true, subtree: true});
  window.SBFCFIT = {fit, fitAll};
})();
/* end of module 99-fc-fit.js */
