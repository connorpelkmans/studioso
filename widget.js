// Studyboard Today widget
(() => {
  "use strict";
  const W = window.studyboardWidget;
  const $ = id => document.getElementById(id);
  const CHECK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  const PLAY = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.6v12.8a1 1 0 0 0 1.5.86l10.6-6.4a1 1 0 0 0 0-1.72L9.5 4.74A1 1 0 0 0 8 5.6z"/></svg>';
  const FLAME = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M13 2c.6 3.6-1 5.3-2.7 7.2-.5-.9-.8-1.6-.8-2.6C6.8 8.7 5 11.5 5 14.5 5 18.6 8.1 22 12 22s7-3.3 7-7.400C19 9.3 15.8 5 13 2zm-.9 17.700c-1.8 0-3.1-1.3-3.1-3.1 0-1.8 1.3-2.8 2.5-4.6 1.9 1.3 3.7 2.7 3.7 4.7 0 1.8-1.3 3-3.1 3z"/></svg>';
  let data = null, pinned = false;
  const flipped = new Map();

  function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function svg(markup) { const t = document.createElement("template"); t.innerHTML = markup; return t.content.firstChild; }

  function applyTheme(t) {
    const r = document.documentElement.style;
    const map = { bg: "--bg", surface: "--surface", ink: "--ink", muted: "--muted", line: "--line", soft: "--soft", accent: "--accent", accentInk: "--accent-ink", late: "--late", tomato: "--tomato" };
    for (const k in map) { if (t && t[k]) r.setProperty(map[k], t[k]); else r.removeProperty(map[k]); }
    if (t && t.font) r.setProperty("--body", t.font); else r.removeProperty("--body");
    if (t && t.display) r.setProperty("--display", t.display); else r.removeProperty("--display");
    document.documentElement.dataset.theme = t && t.dark ? "dark" : "light";
    applyHero(t);
  }

  // The top of the widget is in the theme's sidebar colour (deep blue unless the theme has its own). What's drawn on it is moved
  // towards white, or towards the theme's own sidebar text on a light sidebar, until it stands out (WCAG contrast).
  const hexRgb = c => { const m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(String(c || "").trim()); if (!m) return null; const h = m[1].length === 3 ? m[1].replace(/./g, "$&$&") : m[1]; return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)); };
  const lum = c => { const [r, g, b] = c.map(v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }); return .2126 * r + .7152 * g + .0722 * b; };
  const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
  let heroBg = [14, 42, 86], heroInk = [255, 255, 255];
  function onHero(c, min) {
    let x = hexRgb(c) || heroInk;
    for (let i = 0; i < 14 && contrast(x, heroBg) < min; i++) x = x.map((v, k) => v + (heroInk[k] - v) * .14);
    return `rgb(${x.map(Math.round).join(",")})`;
  }
  function applyHero(t) {
    const r = document.documentElement.style, dark = [10, 16, 32];
    heroBg = hexRgb(t && t.spine) || [14, 42, 86];
    const own = hexRgb(t && t.spineInk);
    heroInk = contrast([255, 255, 255], heroBg) >= 4.5 ? [255, 255, 255] : own && contrast(own, heroBg) >= 4.5 ? own : dark;
    const go = hexRgb("#FF6B55"), set = (k, v) => r.setProperty(k, typeof v === "string" ? v : `rgb(${v.join(",")})`);
    set("--hero", heroBg); set("--hero-ink", heroInk);
    set("--hero-done", onHero("#3CC794", 3));
    set("--flame", onHero("#FF9F5A", 3));
    // the Focus button: tomato where it stands out, else the hero's own text colour
    const goOk = contrast(go, heroBg) >= 3;
    set("--go", goOk ? go : heroInk); set("--go-ink", goOk ? dark : heroBg);
  }

  // How much of the day is done, as a ring with the number left (or a tick) in it
  function ring(done, total) {
    const NS = "http://www.w3.org/2000/svg", R = 20, len = 2 * Math.PI * R, part = total ? done / total : 0, all = total > 0 && done >= total;
    const box = el("div", "w-ring" + (all ? " is-all" : ""));
    box.setAttribute("role", "img"); box.setAttribute("aria-label", `${done} of ${total} done`);
    const s = document.createElementNS(NS, "svg"); s.setAttribute("viewBox", "0 0 48 48");
    for (const cls of part > 0 ? ["w-ring-track", "w-ring-fill"] : ["w-ring-track"]) {
      const c = document.createElementNS(NS, "circle");
      c.setAttribute("class", cls); c.setAttribute("cx", 24); c.setAttribute("cy", 24); c.setAttribute("r", R);
      if (cls === "w-ring-fill" && !all) c.setAttribute("stroke-dasharray", `${len * part} ${len}`);
      s.appendChild(c);
    }
    const mid = el("span", "w-ring-mid");
    if (all) mid.appendChild(svg(CHECK)); else mid.append(el("strong", "", String(total - done)), el("small", "", "left"));
    box.append(s, mid);
    return box;
  }

  function row(t) {
    const done = flipped.has(t.id) ? flipped.get(t.id) : t.done;
    const li = el("li", "w-row" + (done ? " is-done" : "") + (t.late && !done ? " is-late" : ""));
    if (t.color) li.style.setProperty("--c", t.color);
    const ck = el("button", "w-check");
    ck.setAttribute("role", "checkbox"); ck.setAttribute("aria-checked", String(done));
    ck.setAttribute("aria-label", (done ? "Mark not done: " : "Mark done: ") + t.title);
    ck.appendChild(svg(CHECK));
    ck.addEventListener("click", () => { flipped.set(t.id, !done); W.toggle(t.id); render(); });
    const main = el("button", "w-main");
    main.title = "Open in Studyboard";
    main.appendChild(el("span", "w-title", t.title));
    const meta = [t.course, t.meta].filter(Boolean).join(" · ");
    if (meta) main.appendChild(el("span", "w-meta", meta));
    main.addEventListener("click", () => W.open("task", t.id));
    li.append(ck, main);
    return li;
  }

  function render() {
    const hero = $("hero"), body = $("body"), foot = $("foot");
    hero.textContent = ""; body.textContent = ""; foot.textContent = "";
    $("date").textContent = data && data.dateLabel ? data.dateLabel : new Date().toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" });
    const st = $("streak");
    st.setAttribute("role", "img");
    st.hidden = !(data && data.streak && data.streak.cur);
    if (!st.hidden) { st.textContent = ""; st.append(svg(FLAME), el("span", "", String(data.streak.cur))); st.title = data.streak.cur + "-day streak" + (data.streak.today ? "" : ". Make progress today to keep it."); st.setAttribute("aria-label", st.title); st.classList.toggle("dim", !data.streak.today); }
    $("pin").setAttribute("aria-pressed", String(pinned));
    if (!data) {
      const e = el("div", "w-empty");
      e.append(el("strong", "", "Open Studyboard to Fill This In"), el("span", "", "Your day shows up here once Studyboard has started."));
      const b = el("button", "w-btn primary", "Open Studyboard"); b.addEventListener("click", () => W.open("app")); e.appendChild(b);
      body.appendChild(e); return;
    }
    const n = data.next && !flipped.get(data.next.id) ? data.next : null;
    const tasks = data.tasks || [], isDone = t => flipped.has(t.id) ? flipped.get(t.id) : t.done;
    // (what didn't fit in the list counts too)
    const total = tasks.length + (data.more || 0), done = tasks.filter(isDone).length + Math.min(data.more || 0, data.moreDone || 0), left = total - done;
    if (n) {
      const card = el("section", "w-next"), top = el("div", "w-next-top"), text = el("div", "w-next-text");
      card.style.setProperty("--c", onHero(n.color, 3));
      text.appendChild(el("span", "w-lbl", "Do This Next"));
      const t = el("button", "w-next-title", n.title); t.title = "Open in Studyboard"; t.addEventListener("click", () => W.open("task", n.id));
      text.appendChild(t);
      const why = [n.course, n.why].filter(Boolean).join(" · ");
      if (why) text.appendChild(el("span", "w-meta w-dot", why));
      top.appendChild(text);
      if (total) top.appendChild(ring(done, total));
      card.appendChild(top);
      const go = el("button", "w-btn go"); go.append(svg(PLAY), el("span", "", n.mins ? `Start a ${n.mins}m Focus` : "Start a Focus Session"));
      go.addEventListener("click", () => W.open("focus-task", n.id));
      card.appendChild(go);
      hero.appendChild(card);
    } else if (total && !left) {
      const card = el("section", "w-next w-alldone"), text = el("div", "w-next-text");
      text.append(el("strong", "w-next-title", "All Done for Today"), el("span", "w-meta", `${total} task${total === 1 ? "" : "s"} finished. Nice work!`));
      card.append(ring(done, total), text);
      hero.appendChild(card);
    }
    const h = el("h2", "w-h", "Today's List");
    if (total) h.appendChild(el("span", "", `${done} of ${total} done`));
    body.appendChild(h);
    if (tasks.length) {
      const ul = el("ul", "w-list");
      tasks.forEach(t => ul.appendChild(row(t)));
      body.appendChild(ul);
      if (data.more) { const m = el("button", "w-more", `${data.more} more in Studyboard`); m.addEventListener("click", () => W.open("today")); body.appendChild(m); }
    } else {
      const e = el("div", "w-empty small");
      e.append(el("span", "", "Nothing planned for today."));
      const b = el("button", "w-btn", "Add a Task"); b.addEventListener("click", () => W.open("quickadd")); e.appendChild(b);
      body.appendChild(e);
    }
    if (data.cards) {
      const fc = el("button", "w-chip");
      fc.appendChild(svg('<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="6" width="14" height="12" rx="2"/><path d="M7 3h12a2 2 0 0 1 2 2v10"/></svg>'));
      fc.appendChild(el("span", "", `${data.cards} flashcard${data.cards === 1 ? "" : "s"} due`));
      fc.addEventListener("click", () => W.open("flashcards"));
      foot.appendChild(fc);
    }
    const add = el("button", "w-chip", "+ Quick Add"); add.addEventListener("click", () => W.open("quickadd"));
    foot.appendChild(add);
  }

  W.onData(d => {
    data = d && typeof d === "object" ? d : null;
    if (data) for (const [id, done] of flipped) { const t = (data.tasks || []).find(x => x.id === id); if (!t || t.done === done) flipped.delete(id); }
    applyTheme(data && data.theme);
    render();
  });
  W.onPinned(on => { pinned = on; render(); });
  $("openApp").addEventListener("click", () => W.open("app"));
  $("pin").addEventListener("click", () => { pinned = !pinned; W.pin(pinned); render(); });
  $("close").addEventListener("click", () => W.hide());
  document.documentElement.dataset.platform = W.platform;
  // A new day starts
  setInterval(() => { if (data && data.day && data.day !== new Date().toLocaleDateString("en-CA")) { data.dateLabel = ""; render(); } }, 60000);
  render();
  W.ready();
})();
