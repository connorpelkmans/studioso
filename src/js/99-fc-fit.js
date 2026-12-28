/* ===== module: 99-fc-fit.js ===== */
/* Flashcard text fits its card: a long front or back steps its font size down until it fits between the face's label and hint
   (and inside the face), down to a floor; only past that floor does it scroll. Runs on every flashcard face (study, review,
   the flashcard style gallery), not on the small one-line demos in the Style Shop.
   On the ruled index card each line of text also sits on a line: the lines are a text line apart (--rl), a longer text brings them
   closer as it shrinks, the text moves up or down to the nearest one, and the ruling stops above the hint. */
(() => {
  const MIN = 12, SEL = ".flip .face-text";
  const R0 = 39; // a ruled card's lines are at 39px + n x --rl, under the red line (107-polish-courses.css)
  const ruled = el => el.closest(".flip.cs-index") ? el.closest(".face") : null;
  const rlOf = face => parseFloat(getComputedStyle(face).getPropertyValue("--rl")) || 28;
  const linesOf = (face, rl) => Math.max(1, Math.floor((face.clientHeight - R0 - 31) / rl));
  const skip = el => !!el.closest(".cs-demo, .rv-f");
  function fits(el){
    if (el.scrollHeight > el.clientHeight + 1 || el.scrollWidth > el.clientWidth + 1) return false;
    const face = el.closest(".face"); if (!face) return true;
    if (ruled(el)) { const rl = rlOf(face); if (el.offsetHeight > linesOf(face, rl) * rl + 1) return false; }
    const r = el.getBoundingClientRect(), f = face.getBoundingClientRect();
    if (r.top < f.top - .5 || r.bottom > f.bottom + .5) return false;
    const lab = face.querySelector(":scope > .face-label"), hint = face.querySelector(":scope > .face-hint");
    if (lab && lab.offsetParent && lab.getBoundingClientRect().bottom > r.top + 1) return false;
    if (hint && hint.offsetParent && hint.textContent.trim() && hint.getBoundingClientRect().top < r.bottom - 1) return false;
    return true;
  }
  // a size for the text; on a ruled card the lines follow it
  function size(el, px){
    el.style.fontSize = px ? px + "px" : "";
    const face = ruled(el); if (!face) return;
    if (px) face.style.setProperty("--rl", Math.max(17, Math.round(px * 1.35)) + "px"); else face.style.removeProperty("--rl");
  }
  // the text moves to the nearest place where its lines sit on the card's (left alone when something in it isn't a plain line)
  function onLines(el){
    const face = ruled(el); if (!face) return;
    const rl = rlOf(face), n = linesOf(face, rl), k = el.offsetHeight / rl; face.style.setProperty("--rh", n * rl + "px");
    if (Math.abs(k - Math.round(k)) > .06 || el.scrollHeight > el.clientHeight + 1) return;
    const at = (el.offsetTop + fcBase(el) + 2 - R0) / rl, to = Math.max(1, Math.min(n - Math.round(k) + 1, Math.round(at)));
    el.style.translate = `0 ${((to - at) * rl).toFixed(1)}px`;
  }
  function fit(el){
    if (skip(el) || !el.isConnected) return;
    const key = el.textContent + "|" + el.clientWidth + "|" + (el.closest(".face") || el).clientHeight;
    if (el.dataset.fitKey === key) return;
    size(el, 0); el.style.translate = "";
    const base = parseFloat(getComputedStyle(el).fontSize) || 16;
    if (!fits(el)) {
      // the largest size from base down to MIN that fits, found by halving
      let lo = MIN, hi = base;
      size(el, lo);
      if (fits(el)) {
        while (hi - lo > .5) { const mid = (lo + hi) / 2; size(el, mid); if (fits(el)) lo = mid; else hi = mid; }
        size(el, Math.floor(lo * 2) / 2);
      }
    }
    onLines(el);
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
