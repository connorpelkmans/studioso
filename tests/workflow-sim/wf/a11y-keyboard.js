// Elena: dyslexic, keyboard only, wants a readable font, larger text and less motion. Everything here is done with the keyboard
// (Tab / Shift+Tab / arrows / Enter / Space / Escape and the app's shortcuts), and each step records how many key presses it took,
// whether focus could be seen, whether sheets trap and return focus, and whether controls have names.
"use strict";
const WF = "a11y-keyboard";

// what has focus now: a short description, whether it's inside an open dialog, and whether a focus indicator is drawn
const focusInfo = S => S.page.evaluate(() => {
  const a = document.activeElement; if (!a || a === document.body) return {none: true};
  const hasRing = e => { const cs = getComputedStyle(e); return (cs.outlineStyle !== "none" && parseFloat(cs.outlineWidth) > 0) || (cs.boxShadow && cs.boxShadow !== "none"); };
  const ring = hasRing(a) || [a.parentElement, a.parentElement && a.parentElement.parentElement].some(p => p && p.matches(":focus-within") && hasRing(p));
  const name = (a.getAttribute("aria-label") || a.innerText || a.value || a.getAttribute("title") || a.getAttribute("placeholder") || "").replace(/\s+/g, " ").trim().slice(0, 50);
  const r = a.getBoundingClientRect();
  return {tag: a.tagName, act: a.dataset.act || "", id: a.id || "", cls: String(a.className || "").slice(0, 40), name, ring: !!ring, inDialog: !!a.closest("dialog[open]"), vis: r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < innerHeight};
});
// Tab until pred(info) or max presses; returns {n, info} (n = -1 when not reached)
async function tabTo(S, pred, max, back){
  for (let i = 1; i <= (max || 80); i++) {
    await S.page.keyboard.press(back ? "Shift+Tab" : "Tab");
    const f = await focusInfo(S);
    if (pred(f)) return {n: i, info: f};
  }
  return {n: -1, info: await focusInfo(S)};
}
const fresh = async S => { await S.page.evaluate(() => { document.activeElement && document.activeElement.blur && document.activeElement.blur(); window.scrollTo(0, 0); }); await S.page.mouse.move(0, 0); };

// WCAG contrast of text against what's behind it
const contrastOf = (S, sel) => S.page.evaluate(sel => {
  const lum = c => { const m = c.match(/[\d.]+/g); if (!m) return 1; const [r, g, b] = m.slice(0, 3).map(Number).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const bgOf = el => { for (let e = el; e; e = e.parentElement) { const c = getComputedStyle(e).backgroundColor; const m = c.match(/[\d.]+/g); if (m && (m.length < 4 || Number(m[3]) > 0.5)) return c; } return "rgb(255,255,255)"; };
  const out = [];
  [...document.querySelectorAll(sel)].filter(e => e.offsetParent && e.innerText.trim()).slice(0, 40).forEach(e => { const L1 = lum(getComputedStyle(e).color), L2 = lum(bgOf(e)); out.push({t: e.innerText.trim().slice(0, 30), r: Math.round((Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05) * 100) / 100, fs: getComputedStyle(e).fontSize}); });
  return out.sort((a, b) => a.r - b.r).slice(0, 5);
}, sel);

module.exports = {
  id: WF,
  async init(S){
    const st = S.store(WF); st.noRing = {}; st.unnamed = {};
    // 1. Settings with the keyboard: Ctrl+, then the Accessibility tab with the arrow keys
    await fresh(S);
    await S.page.keyboard.press("Control+Comma"); await S.sleep(450);
    const open = (await S.dialogs()).length > 0;
    if (!open) { S.finding(WF, "a11y", 2, "Ctrl+, didn't open Settings", ""); await S.act("menu"); await S.sleep(400); }
    const t = await tabTo(S, f => f.cls.includes("us-cat"), 25);
    let pressed = t.n;
    for (let i = 0; i < 8; i++) { const f = await focusInfo(S); if (/Accessibility/i.test(f.name)) break; await S.page.keyboard.press("ArrowDown"); pressed++; await S.sleep(120); }
    await S.page.keyboard.press("Enter"); await S.sleep(250);
    const pane = await S.page.evaluate(() => { const p = document.querySelector('dialog[open] .us-pane[data-us="access"]'); return p ? p.innerText.replace(/\s+/g, " ").slice(0, 600) : ""; });
    S.metric(WF, "keysToAccessibility", pressed, "set");
    const hasFont = /font|typeface|dyslex|readable/i.test(pane);
    S.metric(WF, "readableFontOption", hasFont ? 1 : 0, "set");
    if (!hasFont) S.finding(WF, "missing", 2, "No readable or dyslexia-friendly font option in Settings > Accessibility",
      `Accessibility offers: "${pane.slice(0, 200)}". There's Text Size and High Contrast, but no font choice (a dyslexia-friendly or simpler typeface), no letter/line spacing, and nothing under Appearance either; 99-motion-a11y-tz.js's "Text size and contrast" block only sets data-ts and data-hc.`);
    // Text Size: Tab to the Large button and press Enter
    const ts = await tabTo(S, f => f.act === "text-size" || /^Large$/i.test(f.name), 30);
    if (ts.n > 0) {
      // arrow / tab to "Large"
      for (let i = 0; i < 4; i++) { const f = await focusInfo(S); if (/^Large$/i.test(f.name)) break; await S.page.keyboard.press("Tab"); }
      await S.page.keyboard.press("Enter"); await S.sleep(200);
    }
    const tsNow = await S.page.evaluate(() => document.documentElement.getAttribute("data-ts"));
    S.metric(WF, "textSize", tsNow, "set");
    if (tsNow !== "l") S.finding(WF, "a11y", 2, "Text Size couldn't be set to Large with the keyboard", `focus reached text-size after ${ts.n} Tabs; data-ts = ${tsNow}`);
    // Less motion: she looks in Accessibility first; Animations are under Appearance
    const motionInAccess = /animation|motion/i.test(pane);
    S.metric(WF, "motionInAccessibility", motionInAccess ? 1 : 0, "set");
    await S.page.keyboard.press("Escape"); await S.sleep(250);
    await S.page.keyboard.press("Control+Comma"); await S.sleep(400);
    await tabTo(S, f => f.cls.includes("us-cat"), 25);
    for (let i = 0; i < 8; i++) { const f = await focusInfo(S); if (/Appearance/i.test(f.name)) break; await S.page.keyboard.press("ArrowUp"); await S.sleep(100); }
    await S.page.keyboard.press("Enter"); await S.sleep(200);
    const an = await tabTo(S, f => f.act === "anim-mode" && /off/i.test(f.name), 60);
    if (an.n > 0) { await S.page.keyboard.press("Enter"); await S.sleep(200); }
    const motion = await S.page.evaluate(() => document.documentElement.dataset.motion);
    S.metric(WF, "motion", {level: motion, tabs: an.n}, "set");
    if (!motionInAccess) S.finding(WF, "ux", 1, "Reduce motion isn't in Settings > Accessibility",
      `Animations On/Off lives under Appearance > Motion and Extras (${an.n} Tabs in); Accessibility (Reading, Language) doesn't mention motion. A student who needs less motion looks under Accessibility first. 97-ui.js SUBS: access = text-size, a11y-contrast, lang-set, spell-set.`);
    await S.page.keyboard.press("Escape"); await S.sleep(250);
    S.journal(WF, `Set up with the keyboard: text size ${tsNow}, animations ${motion}. ${hasFont ? "" : "There's no dyslexia-friendly font, so I'm living with the default one."}`);
    await S.reopen();
    const ts2 = await S.page.evaluate(() => document.documentElement.getAttribute("data-ts"));
    if (ts2 !== tsNow) S.finding(WF, "bug", 2, "Text size didn't stick after reopening", `${tsNow} -> ${ts2}`);
  },
  async day(S){
    const st = S.store(WF);
    if (S.d % 7 !== 1 && S.d !== 0) return;   // once a week she does the whole loop with the keyboard and notes what was hard
    await S.app(A => { A.ui.tab = "board"; A.ui.courseId = null; A.render(); }); await S.sleep(250);
    await fresh(S);
    // 1. Tab through the Board: focus visible? names?
    const stops = [];
    for (let i = 0; i < 45; i++) { await S.page.keyboard.press("Tab"); stops.push(await focusInfo(S)); }
    const noRing = stops.filter(f => !f.none && !f.ring), unnamed = stops.filter(f => !f.none && !f.name), offscreen = stops.filter(f => !f.none && !f.vis);
    noRing.forEach(f => { st.noRing[f.act || f.id || f.cls || f.tag] = f.name || "?"; });
    unnamed.forEach(f => { st.unnamed[f.act || f.id || f.cls || f.tag] = 1; });
    S.metric(WF, "boardStopsNoRing", noRing.length, "max"); S.metric(WF, "boardStopsUnnamed", unnamed.length, "max"); S.metric(WF, "boardStopsOffscreen", offscreen.length, "max");
    // 2. Quick add: how many Tabs from the top to the quick-add box?
    await fresh(S);
    const qa = await tabTo(S, f => f.id === "qaIn", 60);
    S.metric(WF, "tabsToQuickAdd", qa.n, "max");
    // 3. Tick a task done with the keyboard (then Ctrl+Z, so the term's truth isn't changed)
    await fresh(S);
    const ck = await tabTo(S, f => f.act === "toggle", 80);
    S.metric(WF, "tabsToFirstTick", ck.n, "max");
    if (ck.n > 0) {
      const id = await S.page.evaluate(() => document.activeElement.dataset.id);
      const b0 = await S.app((A, id) => (A.state.tasks[id] || {}).status, id);
      await S.page.keyboard.press("Space"); await S.sleep(350);
      const b1 = await S.app((A, id) => (A.state.tasks[id] || {}).status, id);
      await S.clear("tick");
      const f = await focusInfo(S);
      S.metric(WF, "focusAfterTick", f.none ? "lost to body" : (f.act || f.id || f.tag), "push");
      if (b0 === b1) S.finding(WF, "a11y", 2, "Space on a task's check button didn't tick it", `task ${id}`);
      else { await fresh(S); await S.page.keyboard.press("Control+z"); await S.sleep(300); await S.clear("undo"); }
      if (f.none) S.metric(WF, "focusLostAfterTick", 1);
    }
    // 4. New task with N: does focus land in the sheet, stay in it, and come back after Escape?
    await fresh(S);
    await S.page.keyboard.press("n"); await S.sleep(400);
    const f0 = await focusInfo(S);
    let escaped = 0;
    for (let i = 0; i < 40; i++) { await S.page.keyboard.press("Tab"); const f = await focusInfo(S); if (!f.none && !f.inDialog) { escaped++; break; } }   // (body = the browser UI between cycles of a modal dialog: not an escape)
    const nr = await S.page.evaluate(() => [...document.querySelectorAll("dialog[open] input, dialog[open] select, dialog[open] textarea")].filter(e => e.offsetParent && e.type !== "hidden").filter(e => { const id = e.id, l = (id && document.querySelector(`label[for="${CSS.escape(id)}"]`)) || e.closest("label"); return !(l && l.textContent.trim()) && !e.getAttribute("aria-label") && !e.getAttribute("aria-labelledby"); }).map(e => e.name || e.id || e.type).slice(0, 6));
    await S.page.keyboard.press("Escape"); await S.sleep(300);
    const fAfter = await focusInfo(S), still = (await S.dialogs()).length;
    S.metric(WF, "newTaskSheet", {firstFocus: f0.name || f0.tag, inDialog: f0.inDialog, trapEscaped: escaped, unlabeled: nr, escClosed: !still, focusBack: fAfter.none ? "body" : (fAfter.act || fAfter.id || fAfter.tag)}, "push");
    if (escaped) S.finding(WF, "a11y", 2, "Tab leaves the New Task sheet", "focus moved out of the open dialog");
    if (nr.length) S.finding(WF, "a11y", 1, "Fields in the New Task sheet have no label", nr.join(", "));
    await S.clear("new task");
    // 5. Contrast of the small grey text at her text size, default theme
    if (!st.contrast) {
      st.contrast = 1;
      const low = await contrastOf(S, "#view .mini, #view .sub, #view .hint");
      S.metric(WF, "lowestContrast", low, "set");
      if (low.length && low[0].r < 4.5) S.finding(WF, "a11y", 2, "Small text on the Board is below WCAG AA contrast", JSON.stringify(low.slice(0, 3)));
    }
  },
  async end(S){
    const st = S.store(WF);
    const nr = Object.entries(st.noRing || {});
    if (nr.length) S.finding(WF, "a11y", 2, "Some Board controls show no focus indicator when tabbed to",
      `${nr.length} kinds of tab stop had no outline or box-shadow while focused (keyboard Tab, :focus-visible): ${nr.slice(0, 8).map(([k, v]) => k + " (" + v + ")").join(", ")}`);
    const un = Object.keys(st.unnamed || {});
    if (un.length) S.finding(WF, "a11y", 1, "Some Board controls have no accessible name", un.slice(0, 8).join(", "));
  },
};
