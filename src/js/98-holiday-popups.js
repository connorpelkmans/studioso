/* ===== module: 98-holiday-popups.js ===== */
/* A holiday theme's free days (01-holiday-themes.js), said twice, in that holiday's own colors, scene and stickers:
   - when they begin (or the next time the app is opened): a popup that it's free, with Use It Free (a small one at the
     bottom for HOLIDAY_THEMES.quiet holidays). Once for each holiday and account
   - when they're over, for whoever was wearing it: a small one at the bottom, with Get Pro and Not Now
   Neither is for someone who has the theme anyway (Pro, the free weeks, bought). Both wait for a calm moment. */
(() => {
  if (typeof HOLIDAY_THEMES === "undefined") return;
  const HI = {newyear: "Happy New Year!", lunarnewyear: "Happy Lunar New Year!", valentines: "Happy Valentine's Day!", ramadan: "Ramadan Mubarak!", holi: "Happy Holi!", stpatricks: "Happy St. Patrick's Day!", easter: "Happy Easter!", july4: "Happy Fourth of July!",
    midautumn: "Happy Mid-Autumn Festival!", halloween: "Happy Halloween!", diadelosmuertos: "Feliz Día de Muertos!", diwali: "Happy Diwali!", thanksgiving: "Happy Thanksgiving!", hanukkah: "Happy Hanukkah!", xmas: "Merry Christmas!"};
  let el = null, busyAt = 0, later = "";
  const set = p => { state.settings = Object.assign({}, state.settings, p); saveSettings(); };
  const seen = () => (state.settings && state.settings.holidaySeen) || {};
  const settled = () => typeof PLAN === "undefined" || !PLAN || !PLAN.settled || PLAN.settled();
  const pic = id => `stills/scene/${id}-${typeof isDark === "function" && isDark() ? "d" : "l"}.webp`;
  // up to n of the holiday's own stickers
  const stickers = (id, n) => { try { const r = window.SBTP && SBTP.rec(id), p = r && STICKER_PACKS.find(x => x.id === r.pack); return p ? Object.keys(p.items).slice(0, n).map((k, i) => `<i class="hp-s hp-s${i}">${stickerSvg(k)}</i>`).join("") : ""; } catch (e) { return ""; } };
  const colors = id => { const s = skinOf(id); return s && s.light ? skinVars(s, isDark()) : ""; };
  // how many animated themes Pro has besides this one
  const others = () => SKINS.filter(s => s.tier === "pro" && !s.exclusive && !s.photo && SBPACKS.has(s.id)).length - 1;
  function calm(){
    if (el || document.hidden || !state || !state.settings || !settled()) return false;
    let b = !!document.querySelector("dialog[open], .cpu, .scr-rw") || !!(window.SBTOUR && SBTOUR.active());
    try { b = b || (window.SBCOMP && SBCOMP.busy ? SBCOMP.busy() : false); } catch (e) {}
    if (b) { busyAt = Date.now(); return false; }
    // (not right on the heels of a holiday present)
    return Date.now() - busyAt > 6000;
  }
  function gone(now){ const o = el; if (!o) return; el = null; o.classList.add("hp-out"); setTimeout(() => { try { if (o.matches(":popover-open")) o.hidePopover(); } catch (e) {} o.remove(); }, now ? 0 : 260); }
  function make(cls, html){
    el = document.createElement("div"); el.className = "hp " + cls; el.innerHTML = html;
    if (el.showPopover) el.setAttribute("popover", "manual");
    document.body.appendChild(el); try { if (el.showPopover) el.showPopover(); } catch (e) {}
    return el;
  }
  const mark = id => set({holidaySeen: Object.assign({}, seen(), {[id]: HOLIDAY_THEMES.last(id)})});
  const wear = id => { if (HOLIDAY_THEMES.has(id)) { saveStyle({skin: id}); try { applySkin(); render(); } catch (e) { console.warn(e); } } };
  const small = (id, cls, title, text, acts) => { const o = make("hp-small " + cls, `<div class="hp-card" style="${esc(colors(id))}"><div class="hp-pic" aria-hidden="true" style="background-image:url(${pic(id)})">${stickers(id, 2)}</div>
      <div class="hp-t"><b>${title}</b><p>${text}</p><div class="hp-acts">${acts}</div></div></div>`);
    o.setAttribute("role", "region"); o.setAttribute("aria-label", "Holiday theme"); o.querySelector(".hp-t").setAttribute("role", "status"); return o; };
  function beginSmall(id){
    const last = HOLIDAY_THEMES.lastDay(id), o = small(id, "hp-begin", esc(HI[id] || "Happy Holidays!"), `The ${esc(skinOf(id).name)} theme is free ${last ? "today" : "today and tomorrow"}, with its companions and stickers.`,
      `<button type="button" class="btn primary" data-hp="use">Use It Free</button><button type="button" class="btn" data-hp="no">Not Now</button>`);
    o.dataset.id = id; HOLIDAY_THEMES.log(HOLIDAY_THEMES.keyOf(id), "s");
    o.addEventListener("click", e => { const b = e.target.closest("[data-hp]"); if (!b || el !== o) return; mark(id); later = id; gone(); if (b.dataset.hp === "use") wear(id); });
  }
  function begin(id, src){
    const s = skinOf(id), last = HOLIDAY_THEMES.lastDay(id), back = document.activeElement;
    const o = make("hp-start", `<div class="hp-dim"></div><div class="hp-card" style="${esc(colors(id))}"><div class="hp-pic" aria-hidden="true" style="background-image:url(${src || pic(id)})">${stickers(id, 5)}</div>
      <div class="hp-t"><span class="hp-hi">${esc(HI[id] || "Happy Holidays!")}</span><h2 id="hpT">The ${esc(s.name)} Theme Is Free ${last ? "Today" : "for 2 Days"}</h2>
      <p>${last ? "Wear it all day today" : "Wear it today and tomorrow"}, on us. Its companions, stickers, pins and flashcard style come with it.</p></div>
      <div class="hp-acts"><button type="button" class="btn" data-hp="no">Not Now</button><button type="button" class="btn primary" data-hp="use">Use It Free</button></div></div>`);
    o.setAttribute("role", "dialog"); o.setAttribute("aria-modal", "true"); o.setAttribute("aria-labelledby", "hpT");
    mark(id); HOLIDAY_THEMES.log(HOLIDAY_THEMES.keyOf(id), "s");
    try { sbHaptic("success"); } catch (e) {}
    const close = use => {
      if (el !== o) return; gone();
      try { if (back && back.isConnected && back.focus) back.focus({preventScroll: true}); } catch (e) {}
      if (use) wear(id);
      later = id;
    };
    setTimeout(() => { const b = o.querySelector('[data-hp="use"]'); if (b) try { b.focus({preventScroll: true}); } catch (e) {} }, 60);
    o.addEventListener("click", e => { const b = e.target.closest("[data-hp]"); if (b) close(b.dataset.hp === "use"); else if (e.target.closest(".hp-dim")) close(false); });
    o.addEventListener("keydown", e => {
      if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); close(false); }
      else if (e.key === "Tab") { e.preventDefault(); const bs = [...o.querySelectorAll("[data-hp]")]; bs[(bs.indexOf(document.activeElement) + 1) % bs.length].focus(); }
    });
  }
  function over(id){
    const s = skinOf(id), n = others(), key = state.settings.holidayOverKey || "";
    if (key) HOLIDAY_THEMES.log(key, "e");
    const o = small(id, "hp-end", `Your free ${esc(s.name)} theme has ended`, `Get Pro to keep wearing it, along with ${n > 1 ? `${n} other` : "all the other"} animated themes.`,
      `<button type="button" class="btn te-pro-btn" data-hp="pro">Get Pro</button><button type="button" class="btn" data-hp="no">Not Now</button>`);
    o.addEventListener("click", e => {
      const b = e.target.closest("[data-hp]"); if (!b || el !== o) return;
      if (key && b.dataset.hp === "pro") HOLIDAY_THEMES.log(key, "p");
      set({holidayOver: null}); gone(b.dataset.hp === "pro");
      if (b.dataset.hp === "pro") PLAN.openSheet(`Keep the ${s.name} theme and every other animated theme with Studyboard Pro.`);
    });
  }
  function check(){
    try {
      // (the small one doesn't stay over a sheet that opens; it's back once that closes)
      if (el && el.classList.contains("hp-small") && (document.querySelector("dialog[open]") || (el.dataset.id && !holOnly(el.dataset.id)))) { gone(true); return; }
      if (!calm()) return;
      const was = state.settings.holidayOver;
      if (was) { if (skinOf(was) && !owns("skin", was)) over(was); else set({holidayOver: null}); return; }
      const id = HOLIDAY_THEMES.ids().find(x => skinOf(x) && holOnly(x) && seen()[x] !== HOLIDAY_THEMES.last(x) && x !== later);
      // (one a visit: on a day two holidays share, the other's comes the next time the app is opened)
      if (!id || later) return;
      if (styleCfg().skin === id) { mark(id); return; }
      if (HOLIDAY_THEMES.quiet(id)) { beginSmall(id); return; }
      // (its picture first, so the popup never opens on an empty box)
      later = id;   // (the large one, or the small one where that isn't there)
      const im = new Image(), big = pic(id).replace("scene/", "scene-big/"), go = src => { later = ""; if (calm() && holOnly(id)) begin(id, src); }; im.onload = () => go(big); im.onerror = () => go(""); im.src = big;
    } catch (e) { console.warn("holiday", e); }
  }
  setTimeout(() => { check(); setInterval(check, 2000); }, 6500);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) { later = ""; busyAt = Date.now(); } });
  if (window.__SB_TEST) window.__sbHoliday = {check, get up(){ return el; }};
})();
