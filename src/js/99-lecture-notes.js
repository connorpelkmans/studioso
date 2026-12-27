/* ===== module: 99-lecture-notes.js ===== */
/* Take Notes while a lecture records: a notes page (On a Blank Page), and the slides to write on (On the Slides, in 99-pro.js).
   The notes page is a blank page with a word processor's basics and a student's extras: styles (title, heading, subheading, quote,
   code), bold, italic, underline, strikethrough, text colour and highlight, bulleted, numbered and check lists, indent, links, tables,
   a divider, callouts (Key Idea, Definition, Exam Hint, Question), drawing boxes (pen, highlighter, line, arrow, box, circle,
   eraser), photos (the board), and ★ marks at the moment of the recording. Typing "# ", "## ", "- ", "1. " or "[] " at the start of
   a line makes a heading or a list. Each paragraph keeps when it was written, so the saved lecture plays that moment from it; the
   paragraphs are the recording's typed notes (REC.typed), so all that typed notes do (Replay with this note, notes matched to the
   transcript) works with them. Saved with the lecture as a note whose doc holds the page, and opened again from it to edit.
   The page is kept as HTML that is cleaned on the way in (allowed tags, classes and colours only), since a synced note can come
   from another device. */
var SBLNOTES = null;
(() => {
  const P = window.SBPRO;
  const clk = ms => { ms = Math.max(0, Math.round(Number(ms) || 0) / 1000); const h = Math.floor(ms / 3600), m = Math.floor(ms / 60) % 60, s = Math.floor(ms % 60); return (h ? h + ":" + String(m).padStart(2, "0") : m) + ":" + String(s).padStart(2, "0"); };
  const ico = d => `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const IC = {
    undo: '<path d="M9 14L4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>', redo: '<path d="M15 14l5-5-5-5"/><path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H13"/>',
    b: '<path d="M7 5h6a3.5 3.5 0 0 1 0 7H7zM7 12h7a3.5 3.5 0 0 1 0 7H7z"/>', i: '<path d="M14 5h-4M14 19h-4M14 5l-4 14"/>', u: '<path d="M7 4v7a5 5 0 0 0 10 0V4M5 20h14"/>', s: '<path d="M5 12h14M16 6.5A4 3 0 0 0 12 5c-2.5 0-4 1.3-4 3 0 4 8 3 8 7 0 1.8-1.7 3-4 3a4.5 3.5 0 0 1-4.3-2"/>',
    color: '<path d="M5 19L12 4l7 15M8 13h8"/>', hl: '<path d="M9 15l-4 4h6M8 14l7-9 4 4-9 7z"/>',
    ul: '<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1"/><circle cx="4.5" cy="12" r="1"/><circle cx="4.5" cy="18" r="1"/>', ol: '<path d="M10 6h10M10 12h10M10 18h10M4 5l1.5-1V9M3.5 15.5a1.5 1.5 0 0 1 3 0c0 1-3 2-3 3.5h3"/>',
    todo: '<rect x="3.5" y="4" width="6" height="6" rx="1.5"/><path d="M5 7l1 1 2-2M13 7h8M3.5 14h6v6h-6zM13 17h8"/>', out: '<path d="M11 6h9M11 12h9M11 18h9M7 9l-3 3 3 3"/>', in: '<path d="M11 6h9M11 12h9M11 18h9M4 9l3 3-3 3"/>',
    link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>', table: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M3 15h18M9 4v16M15 4v16"/>',
    hr: '<path d="M4 12h16"/>', draw: '<path d="M4 20c4-1 5-4 8-8s5-6 8-8"/><path d="M15 5l4 4"/>', photo: '<rect x="3" y="6" width="18" height="14" rx="2"/><path d="M8 6l1.5-2h5L16 6"/><circle cx="12" cy="13" r="3.5"/>',
    star: '<path d="M12 4l2.4 5 5.6.6-4.2 3.8 1.2 5.6L12 16.3 7 19l1.2-5.6L4 9.6 9.6 9z"/>', clear: '<path d="M6 19h8M9 5l6 14M5 5h14M17 15l4 4M21 15l-4 4"/>', callout: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M7 10h10M7 14h6"/>',
    pen: '<path d="M4 20l4-1 11-11-3-3L5 16z"/>', marker: '<path d="M9 15l-4 4h6M8 14l7-9 4 4-9 7z"/>', line: '<path d="M5 19L19 5"/>', arrow: '<path d="M5 19L19 5M10 5h9v9"/>', box: '<rect x="4" y="6" width="16" height="12" rx="1"/>', oval: '<ellipse cx="12" cy="12" rx="8" ry="6"/>',
    erase: '<path d="M8 20h12M5 15l8-8 6 6-5 5H9z"/>', trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>', mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>', pause: '<path d="M8 5v14M16 5v14"/>', play: '<path d="M7 5l12 7-12 7z"/>'
  };
  const COLORS = [["", "Automatic", ""], ["red", "Red", "#C62828"], ["orange", "Orange", "#C25E00"], ["green", "Green", "#1E7D44"], ["blue", "Blue", "#1F5FC4"], ["purple", "Purple", "#7440B8"], ["gray", "Gray", "#6B7280"]];
  const HLS = [["", "None", ""], ["yellow", "Yellow", "#FFF0A0"], ["green", "Green", "#C8F2CF"], ["blue", "Blue", "#CFE6FF"], ["pink", "Pink", "#FFD6E7"], ["orange", "Orange", "#FFE0BF"]];
  const CALLOUTS = [["key", "Key Idea", "💡"], ["def", "Definition", "📘"], ["exam", "Exam Hint", "🎯"], ["q", "Question", "❓"]];
  const STYLES = [["p", "Normal Text"], ["h1", "Title"], ["h2", "Heading"], ["h3", "Subheading"], ["blockquote", "Quote"], ["pre", "Code"]];
  const PENS = [["#1F2328", "Black"], ["#1F5FC4", "Blue"], ["#C62828", "Red"], ["#1E7D44", "Green"], ["#C25E00", "Orange"]];

  /* Cleaning a page that comes in (a synced note can be from anywhere): only these tags, classes, attributes and colours */
  const TAGS = new Set(["P", "DIV", "BR", "H1", "H2", "H3", "BLOCKQUOTE", "PRE", "CODE", "B", "STRONG", "I", "EM", "U", "S", "STRIKE", "SPAN", "FONT", "UL", "OL", "LI", "A", "TABLE", "THEAD", "TBODY", "TR", "TD", "TH", "HR", "FIGURE", "FIGCAPTION", "IMG", "SVG", "PATH", "LINE", "RECT", "ELLIPSE", "POLYLINE", "G", "MARK", "SUB", "SUP"]);
  const CLS = /^(ln-[a-z0-9-]+)$/;
  const SAFE_COLOR = /^(#[0-9a-f]{3,8}|rgba?\(\s*[\d.]+\s*,\s*[\d.]+\s*,\s*[\d.]+\s*(,\s*[\d.]+\s*)?\)|transparent)$/i;
  function clean(html){
    // (parsed as a document of its own, where nothing loads or runs, then cleaned)
    // (event handler attributes are taken out before parsing too: the browser reports any it parses, though none run)
    let src = String(html || "").slice(0, 300000);
    for (let i = 0; i < 50; i++) { const nx = src.replace(/(<[^>]*?)\s+on[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]*)/gi, "$1"); if (nx === src) break; src = nx; }
    const box = document.implementation.createHTMLDocument("").body; box.innerHTML = src;
    const walk = el => {
      [...el.childNodes].forEach(n => {
        if (n.nodeType === 3) return;
        if (n.nodeType !== 1 || !TAGS.has(n.nodeName.toUpperCase())) { if (n.nodeType === 1 && !/^(SCRIPT|STYLE|IFRAME|OBJECT|EMBED|LINK|META)$/i.test(n.nodeName)) { walk(n); n.replaceWith(...n.childNodes); } else n.remove(); return; }
        const tag = n.nodeName.toUpperCase();
        [...n.attributes].forEach(a => {
          const k = a.name.toLowerCase(), v = a.value;
          if (k === "class") { const c = v.split(/\s+/).filter(x => CLS.test(x)); if (c.length) n.setAttribute("class", c.join(" ")); else n.removeAttribute("class"); return; }
          if (k === "data-t" || k === "data-done" || k === "data-file" || k === "data-k") { if (!/^[\w.:-]{0,40}$/.test(v)) n.removeAttribute(k); return; }
          if (k === "href" && tag === "A") { if (!/^https?:\/\//i.test(v)) n.removeAttribute(k); else { n.setAttribute("target", "_blank"); n.setAttribute("rel", "noopener noreferrer"); } return; }
          if (k === "target" || k === "rel") return;
          if (k === "color" && tag === "FONT") { if (!SAFE_COLOR.test(v.trim())) n.removeAttribute(k); return; }
          if (k === "style") { const keep = []; v.split(";").forEach(d => { const [p, ...r] = d.split(":"), val = r.join(":").trim(), prop = (p || "").trim().toLowerCase();
            if ((prop === "color" || prop === "background-color") && SAFE_COLOR.test(val)) keep.push(prop + ":" + val); else if ((prop === "text-decoration-line" || prop === "text-decoration") && /^(underline|line-through|underline line-through|none)$/.test(val)) keep.push(prop + ":" + val);
            else if (prop === "font-weight" && /^(bold|bolder|[5-9]00|normal)$/.test(val)) keep.push(prop + ":" + val); else if (prop === "font-style" && /^(italic|normal)$/.test(val)) keep.push(prop + ":" + val); });
            if (keep.length) n.setAttribute("style", keep.join(";")); else n.removeAttribute("style"); return; }
          if (tag === "SVG" && (k === "viewbox" || k === "preserveaspectratio")) return;
          if (/^(PATH|LINE|RECT|ELLIPSE|POLYLINE)$/.test(tag) && /^(d|points|x|y|x1|y1|x2|y2|cx|cy|rx|ry|width|height|stroke-width|stroke-linecap|stroke-linejoin|fill|stroke|opacity|marker-end)$/.test(k)) {
            if ((k === "stroke" || k === "fill") && !(SAFE_COLOR.test(v) || v === "none")) n.removeAttribute(k); else if (k === "marker-end" && v !== "url(#lnArrow)") n.removeAttribute(k); else if (k !== "stroke" && k !== "fill" && k !== "marker-end" && !/^[\d\s.,MLQCZmlqcz-]*$/.test(v)) n.removeAttribute(k); return; }
          if ((k === "colspan" || k === "rowspan") && /^\d{1,2}$/.test(v)) return;
          if (k === "contenteditable" && (tag === "FIGURE")) return;
          n.removeAttribute(a.name);
        });
        if (tag === "IMG") n.removeAttribute("src");
        walk(n);
      });
    };
    walk(box);
    return box.innerHTML;
  }

  /* The page's paragraphs: what's on each line (as plain text, for the note and the transcript match) and when it was written */
  const BLOCK = "p,h1,h2,h3,blockquote,pre,li,div.ln-callout,figure,tr";
  function blocks(doc){
    const out = [];
    doc.querySelectorAll(BLOCK).forEach(el => {
      if (el.matches("li") && el.querySelector("li")) return;
      if (el.parentElement && el.parentElement.closest("li, .ln-callout, figure") && !el.matches("li")) return;
      if (el.matches("p, div") && el.closest("li")) return;
      // (the browser can leave a list or table inside a paragraph: the paragraph's own lines are those)
      if (el.matches("p, div:not(.ln-callout)") && el.querySelector("ul, ol, table, h1, h2, h3, blockquote, pre, figure, p, div")) return;
      out.push(el);
    });
    return out;
  }
  function lineOf(el){
    const t = (el.matches("figure") ? (el.querySelector("figcaption") || {}).textContent || (el.classList.contains("ln-photo") ? "Photo" : "Drawing") : el.matches("tr") ? ([...el.children].some(c => c.textContent.trim()) ? [...el.children].map(c => c.textContent.trim()).join(" | ") : "") : el.textContent).replace(/\s+/g, " ").trim();
    if (!t) return "";
    const tag = el.nodeName;
    if (tag === "H1" || tag === "H2") return "## " + t;
    if (tag === "H3") return "### " + t;
    if (tag === "LI") { const ol = el.parentElement && el.parentElement.nodeName === "OL", todo = el.parentElement && el.parentElement.classList.contains("ln-todo"); return (todo ? (el.dataset.done === "1" ? "☑ " : "☐ ") : ol ? ([...el.parentElement.children].indexOf(el) + 1) + ". " : "• ") + t; }
    if (el.classList.contains("ln-callout")) { const c = CALLOUTS.find(x => el.classList.contains("ln-c-" + x[0])); return (c ? c[2] + " " + c[1] + ": " : "") + t; }
    if (tag === "FIGURE") return "[" + t + "]";
    return t;
  }

  /* The page */
  const PG = {on: false, api: null, saveT: 0, tool: "pen", pen: PENS[0][0], my: 0};
  const $d = s => dlg.querySelector(s);
  function barHtml(){
    const tb = (act, id, icon, label, extra) => `<button type="button" class="icon-btn ln-t" data-act="${act}"${id ? ` data-id="${id}"` : ""} title="${label}" aria-label="${label}"${extra || ""}>${ico(icon)}</button>`;
    const menu = (label, icon, body, cls) => `<details class="ln-menu${cls ? " " + cls : ""}"><summary class="icon-btn ln-t" title="${label}" aria-label="${label}">${ico(icon)}</summary><div class="ln-pop" role="menu">${body}</div></details>`;
    return `<div class="ln-bar" role="toolbar" aria-label="Formatting">
      <span class="ln-g">${tb("ln-cmd", "undo", IC.undo, "Undo")}${tb("ln-cmd", "redo", IC.redo, "Redo")}</span>
      <span class="ln-g"><select id="lnStyle" class="ln-style" aria-label="Text style">${STYLES.map(([k, l]) => `<option value="${k}">${l}</option>`).join("")}</select></span>
      <span class="ln-g">${tb("ln-cmd", "bold", IC.b, "Bold (Ctrl+B)")}${tb("ln-cmd", "italic", IC.i, "Italic (Ctrl+I)")}${tb("ln-cmd", "underline", IC.u, "Underline (Ctrl+U)")}${tb("ln-cmd", "strikeThrough", IC.s, "Strikethrough")}
        ${menu("Text color", IC.color, COLORS.map(([k, l, hex]) => `<button type="button" role="menuitem" class="ln-sw" data-act="ln-color" data-id="${k}" style="--c:${hex || "var(--ink)"}"><i></i>${l}</button>`).join(""))}
        ${menu("Highlight", IC.hl, HLS.map(([k, l, hex]) => `<button type="button" role="menuitem" class="ln-sw" data-act="ln-hl" data-id="${k}" style="--c:${hex || "transparent"}"><i></i>${l}</button>`).join(""))}</span>
      <span class="ln-g">${tb("ln-cmd", "insertUnorderedList", IC.ul, "Bulleted list")}${tb("ln-cmd", "insertOrderedList", IC.ol, "Numbered list")}${tb("ln-todo", "", IC.todo, "Checklist")}${tb("ln-cmd", "outdent", IC.out, "Less indent")}${tb("ln-cmd", "indent", IC.in, "More indent")}</span>
      <span class="ln-g">${tb("ln-link", "", IC.link, "Link")}${tb("ln-table", "", IC.table, "Table")}${tb("ln-cmd", "insertHorizontalRule", IC.hr, "Divider")}
        ${menu("Callout", IC.callout, CALLOUTS.map(([k, l, e]) => `<button type="button" role="menuitem" class="ln-mi" data-act="ln-callout" data-id="${k}"><span aria-hidden="true">${e}</span>${l}</button>`).join(""))}
        ${tb("ln-draw", "", IC.draw, "Drawing")}<label class="icon-btn ln-t" title="Photo (of the board, a handout)" aria-label="Photo">${ico(IC.photo)}<input type="file" id="lnPhoto" accept="image/*" capture="environment" class="sr"></label>
        ${tb("ln-cmd", "removeFormat", IC.clear, "Clear formatting")}</span>
    </div>`;
  }
  function recHtml(){
    const A = PG.api; if (!A || (A.live && !A.live())) return "";
    return `<div class="ln-rec" role="group" aria-label="Recording"><span class="ln-dot${A.paused() ? " paused" : ""}" aria-hidden="true"></span><b id="lnClock">${clk(A.elapsed())}</b><span class="mini" id="lnRecSt">${A.paused() ? "Paused" : "Recording"}</span>
      <span class="spacer"></span><button type="button" class="btn small ln-mkbtn" data-act="ln-mark" aria-label="Mark this moment" title="Mark this moment of the lecture">${ico(IC.star)}<span>Mark</span></button><button type="button" class="btn small" data-act="ln-pause" aria-label="${A.paused() ? "Resume recording" : "Pause recording"}" title="${A.paused() ? "Resume" : "Pause"}">${ico(A.paused() ? IC.play : IC.pause)}<span>${A.paused() ? "Resume" : "Pause"}</span></button><button type="button" class="btn small" data-act="ln-back" aria-label="Back to the recorder" title="Back to the recorder">${ico(IC.mic)}<span>Recorder</span></button></div>`;
  }
  /* o: {api (the recording: elapsed, paused, mark, pause, back), html, title, noteId (a saved page, edited again), newIn (a new page
     with no recording, for this course id or "": its note is made the first time it has something written on it)} */
  function open(o){
    o = o || {}; PG.api = o.api || null; PG.noteId = o.noteId || ""; PG.newIn = !PG.api && !PG.noteId && o.newIn != null ? String(o.newIn) : null; PG.on = true; PG.my++;
    PG.page = {api: PG.api, noteId: PG.noteId};   // the page that's open, for a photo still uploading when it's left (addPhoto)
    const n = PG.noteId && state.notes[PG.noteId], html = clean(o.html != null ? o.html : n ? n.doc : "");
    const title = o.title || (n ? String(n.text || "").split("\n")[0] : "Notes");
    openSheet(`<div class="sheet ln-sheet">
      <div class="sheet-head"><input type="text" id="lnTitle" class="ln-title" value="${esc(title)}" maxlength="120" aria-label="Title"><span class="mini ln-saved" id="lnSaved"></span><button type="button" class="btn primary small" data-act="ln-done">Done</button></div>
      ${recHtml()}${barHtml()}
      <div class="ln-scroll"><div class="ln-paper"><div class="ln-doc" id="lnDoc" contenteditable="true" spellcheck="true" role="textbox" aria-multiline="true" aria-label="Your notes">${html || "<p><br></p>"}</div></div>
        <p class="mini ln-hint">${PG.api && (!PG.api.live || PG.api.live()) ? "Each paragraph keeps the moment of the lecture you wrote it, so you can play it back later." : "Type # for a heading, - for a list, [] for a checklist."}</p></div>
    </div>`);
    const doc = $d("#lnDoc"); if (!doc) return;
    try { document.execCommand("styleWithCSS", false, true); document.execCommand("defaultParagraphSeparator", false, "p"); } catch (e) {}
    figTools(doc); paintTimes(); loadPics();
    doc.addEventListener("input", onInput);
    doc.addEventListener("keydown", onKey);
    doc.addEventListener("click", onClick);
    doc.addEventListener("paste", onPaste);
    doc.addEventListener("pointerdown", drawDown);
    document.addEventListener("selectionchange", syncStyle);
    const ph = $d("#lnPhoto"); if (ph) ph.addEventListener("change", () => { const f = ph.files && ph.files[0]; ph.value = ""; if (f) addPhoto(f); });
    const st = $d("#lnStyle"); if (st) st.addEventListener("change", () => { doc.focus(); restoreSel(); document.execCommand("formatBlock", false, "<" + st.value + ">"); changed(); });
    const ti = $d("#lnTitle"); if (ti) ti.addEventListener("input", () => changed());
    dlg.querySelectorAll(".ln-bar button, .ln-bar summary, .ln-bar select, .ln-rec button").forEach(b => b.addEventListener("mousedown", e => { if (!b.matches("select")) e.preventDefault(); keepSel(); }));
    const my = PG.my, tick = setInterval(() => { if (PG.my !== my || !PG.on || !dlg.open || !$d(".ln-sheet")) { clearInterval(tick); return; } const c = $d("#lnClock"); if (c && PG.api) c.textContent = clk(PG.api.elapsed()); }, 500);
    setTimeout(() => { doc.focus(); placeEnd(doc); }, 60);
  }
  let SEL = null;
  const keepSel = () => { const s = window.getSelection(); if (s && s.rangeCount && $d("#lnDoc") && $d("#lnDoc").contains(s.anchorNode)) SEL = s.getRangeAt(0).cloneRange(); };
  const restoreSel = () => { if (!SEL) return; const s = window.getSelection(); s.removeAllRanges(); s.addRange(SEL); };
  const placeEnd = el => { const r = document.createRange(); r.selectNodeContents(el); r.collapse(false); const s = window.getSelection(); s.removeAllRanges(); s.addRange(r); };
  function syncStyle(){
    const doc = $d("#lnDoc"), st = $d("#lnStyle"); if (!doc || !st || !PG.on) return;
    const s = window.getSelection(); if (!s || !s.anchorNode || !doc.contains(s.anchorNode)) return;
    keepSel();
    const el = (s.anchorNode.nodeType === 1 ? s.anchorNode : s.anchorNode.parentElement).closest("h1,h2,h3,blockquote,pre,p,li");
    const k = el ? el.nodeName.toLowerCase() : "p"; st.value = STYLES.some(x => x[0] === k) ? k : "p";
  }
  // each paragraph's time: the moment its first words were typed while recording
  function stamp(){
    const doc = $d("#lnDoc"); if (!doc || !PG.api || PG.api.paused()) return;
    const now = Math.round(PG.api.elapsed());
    blocks(doc).forEach(el => { if (!el.dataset.t && lineOf(el)) el.dataset.t = String(now); });
  }
  function paintTimes(){
    const doc = $d("#lnDoc"); if (!doc) return;
    // (only the lines get a time: a list keeps no time of its own, and a table shows its first timed row's time, since a label
    // on a row would become a cell of its own)
    doc.querySelectorAll("[data-tc]").forEach(el => el.removeAttribute("data-tc"));
    blocks(doc).forEach(el => { const t = Number(el.dataset.t); if (!el.dataset.t || !Number.isFinite(t)) return;
      const at = el.matches("tr") ? el.closest("table") : el; if (at && !at.hasAttribute("data-tc")) at.setAttribute("data-tc", clk(t)); });
    // the margin for the times only when there are times
    const pp = $d(".ln-paper"); if (pp) pp.classList.toggle("ln-timed", !!(PG.api || doc.querySelector("[data-tc]")));
  }
  function onInput(){ stamp(); paintTimes(); changed(); }
  // markdown-style starts: "# " title... at the start of a paragraph
  function onKey(e){
    if (e.key === "Tab") { e.preventDefault(); document.execCommand(e.shiftKey ? "outdent" : "indent"); return; }
    if (e.key !== " ") return;
    const s = window.getSelection(); if (!s || !s.isCollapsed || !s.anchorNode) return;
    const el = (s.anchorNode.nodeType === 1 ? s.anchorNode : s.anchorNode.parentElement).closest("p,div.ln-doc > div"); if (!el) return;
    const t = el.textContent, at = s.anchorOffset;
    const rules = [[/^#$/, () => document.execCommand("formatBlock", false, "<h1>")], [/^##$/, () => document.execCommand("formatBlock", false, "<h2>")], [/^###$/, () => document.execCommand("formatBlock", false, "<h3>")],
      [/^[-*•]$/, () => document.execCommand("insertUnorderedList")], [/^1[.)]$/, () => document.execCommand("insertOrderedList")], [/^\[\s?\]$/, () => todo()], [/^>$/, () => document.execCommand("formatBlock", false, "<blockquote>")]];
    const r = rules.find(([re]) => re.test(t) && at === t.length); if (!r) return;
    e.preventDefault(); el.textContent = ""; el.appendChild(document.createElement("br")); const rg = document.createRange(); rg.setStart(el, 0); rg.collapse(true); s.removeAllRanges(); s.addRange(rg); r[1](); changed();
  }
  function onClick(e){
    const li = e.target.closest && e.target.closest(".ln-todo > li");
    if (li) { const r = li.getBoundingClientRect(); if (e.clientX - r.left < 26) { li.dataset.done = li.dataset.done === "1" ? "0" : "1"; changed(); e.preventDefault(); } }
    const a = e.target.closest && e.target.closest("a[href]"); if (a && (e.ctrlKey || e.metaKey)) window.open(a.href, "_blank", "noopener");
    const x = e.target.closest && e.target.closest(".ln-fig-x"); if (x) { const f = x.closest("figure"); if (f) { f.remove(); changed(); } }
    const fig = e.target.closest && e.target.closest("figure.ln-sketch"); dlg.querySelectorAll("figure.ln-sketch.on").forEach(f => { if (f !== fig) f.classList.remove("on"); }); if (fig) fig.classList.add("on");
  }
  function onPaste(e){
    const html = e.clipboardData && e.clipboardData.getData("text/html"), text = e.clipboardData && e.clipboardData.getData("text/plain");
    if (!html && !text) return; e.preventDefault();
    if (html) document.execCommand("insertHTML", false, clean(html).replace(/ data-t="[^"]*"/g, "")); else document.execCommand("insertText", false, text);
    changed();
  }
  function todo(){
    document.execCommand("insertUnorderedList");
    const s = window.getSelection(), li = s && s.anchorNode && (s.anchorNode.nodeType === 1 ? s.anchorNode : s.anchorNode.parentElement).closest("li");
    if (!li || !li.parentElement) return;
    let ul = li.parentElement;
    // (a bulleted list just above is joined on by the browser: the checklist starts a list of its own)
    if (!ul.classList.contains("ln-todo") && li.previousElementSibling) { const nu = document.createElement("ul"); ul.after(nu); let x = li; while (x) { const nx = x.nextElementSibling; nu.appendChild(x); x = nx; } ul = nu; caretIn(li); }
    ul.classList.add("ln-todo"); [...ul.children].forEach(x => { if (!x.dataset.done) x.dataset.done = "0"; });
  }
  const caretIn = el => { const r = document.createRange(); r.selectNodeContents(el); r.collapse(true); const s = window.getSelection(); s.removeAllRanges(); s.addRange(r); };
  // inserting a block where the cursor is (or at the end)
  function insertBlock(html){
    const doc = $d("#lnDoc"); doc.focus(); restoreSel();
    const s = window.getSelection(); if (!s.rangeCount || !doc.contains(s.anchorNode)) placeEnd(doc);
    // a block goes on its own line: after the table, list, callout or drawing the cursor is in, not inside it
    { let top = s.anchorNode && (s.anchorNode.nodeType === 1 ? s.anchorNode : s.anchorNode.parentElement); while (top && top.parentElement && top.parentElement !== doc) top = top.parentElement;
      if (top && top !== doc && !(top.matches("p") && !top.textContent.trim())) { const p = document.createElement("p"); p.appendChild(document.createElement("br")); top.after(p); caretIn(p); } }
    document.execCommand("insertHTML", false, html.replace(/^<(\w+)/, '<$1 data-k="new"') + "<p><br></p>");
    // the cursor goes into what was put in (a callout's text, a table's first cell)
    const el = doc.querySelector('[data-k="new"]');
    if (el) { el.removeAttribute("data-k"); const at = el.matches("table") ? el.querySelector("th, td") : el.matches(".ln-callout") ? el : null; if (at) caretIn(at); }
    changed();
  }
  const FIG_X = '<button type="button" class="ln-fig-x" aria-label="Remove">×</button>';
  const sketchHtml = () => `<figure class="ln-sketch on" contenteditable="false"><svg viewBox="0 0 800 360" preserveAspectRatio="none"></svg><figcaption contenteditable="true"></figcaption>${FIG_X}</figure>`;
  function drawBar(){
    const tb = (k, icon, label) => `<button type="button" class="icon-btn" data-act="ln-pen" data-id="${k}" aria-pressed="${PG.tool === k}" title="${label}" aria-label="${label}">${ico(icon)}</button>`;
    return `<div class="ln-dbar" role="toolbar" aria-label="Drawing tools">${tb("pen", IC.pen, "Pen")}${tb("marker", IC.marker, "Highlighter")}${tb("line", IC.line, "Line")}${tb("arrow", IC.arrow, "Arrow")}${tb("box", IC.box, "Box")}${tb("oval", IC.oval, "Circle")}${tb("erase", IC.erase, "Eraser")}
      <span class="ln-dsep"></span>${PENS.map(([c, l]) => `<button type="button" class="ln-dcol" data-act="ln-pencol" data-id="${c}" style="--c:${c}" aria-pressed="${PG.pen === c}" aria-label="${l}"></button>`).join("")}</div>`;
  }
  function paintDrawBars(){ dlg.querySelectorAll("figure.ln-sketch").forEach(f => { let b = f.querySelector(".ln-dbar"); if (!b) { f.insertAdjacentHTML("afterbegin", drawBar()); } else b.outerHTML = drawBar(); }); }
  // drawings and photos on a page opened again: their tools, Remove and caption aren't kept with the page, so they're put back
  function figTools(doc){
    doc.querySelectorAll("figure.ln-sketch, figure.ln-photo").forEach(f => {
      f.setAttribute("contenteditable", "false"); const c = f.querySelector("figcaption"); if (c) c.setAttribute("contenteditable", "true");
      if (!f.querySelector(".ln-fig-x")) f.insertAdjacentHTML("beforeend", FIG_X); });
    paintDrawBars();
  }
  // drawing in a drawing box: pen and highlighter strokes, lines, arrows, boxes and circles, and the eraser
  let DR = null;
  function drawDown(e){
    const svg = e.target.closest && e.target.closest("figure.ln-sketch > svg"); if (!svg || e.button > 0) return;
    e.preventDefault(); const fig = svg.closest("figure"); fig.classList.add("on");
    const r = svg.getBoundingClientRect(), cl = (v, m) => Math.max(0, Math.min(m, Math.round(v))), pt = ev => [cl((ev.clientX - r.left) / r.width * 800, 800), cl((ev.clientY - r.top) / r.height * 360, 360)];
    const NS = "http://www.w3.org/2000/svg", p0 = pt(e), tool = PG.tool;
    if (tool === "erase") { const hit = ev => { const el = document.elementFromPoint(ev.clientX, ev.clientY); if (el && el.parentNode === svg && el !== svg) { el.remove(); changed(); } }; hit(e); DR = {hit}; }
    else {
      const el = document.createElementNS(NS, tool === "box" ? "rect" : tool === "oval" ? "ellipse" : tool === "line" ? "line" : "path");
      el.setAttribute("fill", "none"); el.setAttribute("stroke", tool === "marker" ? "#FFD84D" : PG.pen); el.setAttribute("stroke-width", tool === "marker" ? "18" : "3"); el.setAttribute("stroke-linecap", "round"); el.setAttribute("stroke-linejoin", "round");
      if (tool === "marker") el.setAttribute("opacity", "0.45");
      if (tool === "arrow") el.setAttribute("class", "ln-arw");
      svg.appendChild(el); DR = {el, tool, p0, pts: [p0]};
    }
    try { svg.setPointerCapture(e.pointerId); } catch (x) {}
    const move = ev => { if (!DR) return; if (DR.hit) { DR.hit(ev); return; } const p = pt(ev), D = DR, el = D.el;
      if (D.tool === "pen" || D.tool === "marker") { const l = D.pts[D.pts.length - 1]; if (Math.hypot(p[0] - l[0], p[1] - l[1]) < 2) return; D.pts.push(p); el.setAttribute("d", "M" + D.pts.map(q => q.join(" ")).join("L")); }
      // an arrow is one path, its head drawn in (so it shows the same wherever the page is opened)
      else if (D.tool === "arrow") { const [x0, y0] = D.p0, a = Math.atan2(p[1] - y0, p[0] - x0), L = Math.min(18, Math.hypot(p[0] - x0, p[1] - y0) / 2), h = d => [Math.round(p[0] - L * Math.cos(a + d)), Math.round(p[1] - L * Math.sin(a + d))].join(" ");
        if (Math.hypot(p[0] - x0, p[1] - y0) >= 4) el.setAttribute("d", `M${x0} ${y0}L${p[0]} ${p[1]}M${h(0.5)}L${p[0]} ${p[1]}L${h(-0.5)}`); }
      else if (D.tool === "line") { el.setAttribute("x1", D.p0[0]); el.setAttribute("y1", D.p0[1]); el.setAttribute("x2", p[0]); el.setAttribute("y2", p[1]); }
      else if (D.tool === "box") { el.setAttribute("x", Math.min(p[0], D.p0[0])); el.setAttribute("y", Math.min(p[1], D.p0[1])); el.setAttribute("width", Math.abs(p[0] - D.p0[0])); el.setAttribute("height", Math.abs(p[1] - D.p0[1])); }
      else if (D.tool === "oval") { el.setAttribute("cx", (p[0] + D.p0[0]) / 2); el.setAttribute("cy", (p[1] + D.p0[1]) / 2); el.setAttribute("rx", Math.abs(p[0] - D.p0[0]) / 2); el.setAttribute("ry", Math.abs(p[1] - D.p0[1]) / 2); } };
    const up = () => { svg.removeEventListener("pointermove", move); svg.removeEventListener("pointerup", up); svg.removeEventListener("pointercancel", up);
      if (DR && DR.el && DR.tool !== "pen" && DR.tool !== "marker" && !DR.el.getAttribute("x2") && !DR.el.getAttribute("d") && !DR.el.getAttribute("width") && !DR.el.getAttribute("rx")) DR.el.remove();
      if (DR && DR.el && (DR.tool === "pen" || DR.tool === "marker") && DR.pts.length === 1) DR.el.setAttribute("d", `M${DR.p0.join(" ")}L${DR.p0[0] + 0.5} ${DR.p0[1]}`);
      DR = null; stamp(); changed();
      // a stroke that ends outside the box makes a click on what's around it (the sheet's backdrop would close it): not a click
      const swallow = ev => { if (ev.target === dlg) { ev.stopPropagation(); ev.preventDefault(); } }; window.addEventListener("click", swallow, true); setTimeout(() => window.removeEventListener("click", swallow, true), 300); };
    svg.addEventListener("pointermove", move); svg.addEventListener("pointerup", up); svg.addEventListener("pointercancel", up);
  }
  // a photo: made smaller (1600 px), kept as a file of the course, shown from there
  const URLS = new Map();
  async function addPhoto(file){
    if (!/^image\//.test(file.type || "")) { toast("That isn't a photo."); return; }
    let blob = file;
    try { const bm = await createImageBitmap(file), k = Math.min(1, 1600 / Math.max(bm.width, bm.height)), cv = document.createElement("canvas"); cv.width = Math.round(bm.width * k); cv.height = Math.round(bm.height * k); const x = cv.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, cv.width, cv.height); x.drawImage(bm, 0, 0, cv.width, cv.height); /* (white first: a see-through picture would turn black as a JPEG) */ blob = await new Promise(r => cv.toBlob(r, "image/jpeg", 0.82)) || file; } catch (e) {}
    const page = PG.page, A = PG.api, cid = A && A.cid ? A.cid() : PG.newIn != null && !PG.noteId ? PG.newIn : (state.notes[PG.noteId] || {}).courseId || "";
    let made = [];
    try { made = await uploadFiles([new File([blob], `Board photo ${new Date().toLocaleTimeString([], {hour: "numeric", minute: "2-digit"})}.jpg`, {type: "image/jpeg"})], {courseId: cid, folderId: "notes", cloud: true}) || []; } catch (e) {}
    const f = made[0];
    if (!f) { toast("The photo couldn't be kept. Sign in to keep photos with your notes."); return; }
    URLS.set(f.id, URL.createObjectURL(blob));
    const fig = tools => `<figure class="ln-photo" contenteditable="false"><img data-file="${esc(f.id)}" alt="">${tools ? `<figcaption contenteditable="true"></figcaption>${FIG_X}` : "<figcaption></figcaption>"}</figure>`;
    // it goes where the cursor is while its own page is open. A page that was left while the photo uploaded gets it at the end
    const now = PG.on && dlg.open && $d("#lnDoc") ? PG.page : null, noteOf = p => p.noteId || (p.api && p.api.rec && p.api.rec.noteId) || "";
    const same = now && (now === page || (now.api && page.api ? now.api.rec === page.api.rec : !!noteOf(now) && noteOf(now) === noteOf(page)));
    if (same) { insertBlock(fig(true)); loadPics(); return; }
    if (PG.page === page) { clearTimeout(PG.saveT); save(); }   // what was typed just before it closed goes in first
    const n = state.notes[page.noteId];
    if (page.api ? page.api.add(fig()) : n) {
      if (!page.api) applyChanges([{kind: "note", id: n.id, after: Object.assign(clone(n), {doc: String(n.doc || "") + fig(), updated: Date.now()})}], "");
      toast("Your photo was added at the end of your notes.");
    } else toast("Your photo is in Files. You left the notes before it was added to them.");
  }
  async function loadPics(){
    const doc = $d("#lnDoc"); if (!doc) return;
    for (const img of doc.querySelectorAll("img[data-file]")) {
      if (img.getAttribute("src")) continue;
      const id = img.dataset.file; let u = URLS.get(id);
      // (kept in Studyboard, or in Google Drive or OneDrive when uploads go there)
      if (!u) { const f = state.files[id]; if (!f || !((f.revs || []).length || f.cloud)) continue;
        try { const b = await fileBytes(f); u = URL.createObjectURL(new Blob([b], {type: fileTypeOf(f) || "image/jpeg"})); URLS.set(id, u); } catch (e) { continue; } }
      img.src = u;
    }
  }
  /* Keeping it: into the recording as it goes (and its draft), or into the saved note */
  function changed(){
    const el = $d("#lnSaved"); if (el) el.textContent = "Saving…";
    clearTimeout(PG.saveT); PG.saveT = setTimeout(save, 500);
  }
  function snapshot(){
    const doc = $d("#lnDoc"); if (!doc) return null;
    const copy = doc.cloneNode(true);
    copy.querySelectorAll(".ln-dbar, .ln-fig-x").forEach(x => x.remove()); copy.querySelectorAll("img[src]").forEach(i => i.removeAttribute("src")); copy.querySelectorAll("[data-tc]").forEach(x => x.removeAttribute("data-tc"));
    copy.querySelectorAll("figure.on").forEach(x => x.classList.remove("on"));
    const lines = blocks(doc).map(el => ({s: lineOf(el), t: el.dataset.t ? Number(el.dataset.t) : null})).filter(l => l.s);
    const title = (($d("#lnTitle") || {}).value || "").trim().slice(0, 120) || "Notes";
    return {html: clean(copy.innerHTML), lines, title};
  }
  function save(){
    const S = snapshot(); if (!S) return;
    if (PG.api) PG.api.saveDoc(S);
    else if (!PG.noteId && PG.newIn != null) {
      if (!S.lines.some(l => l.s.trim()) || !window.SBREPLAY || !SBREPLAY.pageNote) return;
      const n = SBREPLAY.pageNote(PG.newIn, S); PG.noteId = PG.page.noteId = n.id; PG.newIn = null;
      applyChanges([{kind: "note", id: n.id, after: n}], savedMsg(n.courseId));
    }
    else if (PG.noteId && state.notes[PG.noteId]) {
      const n = state.notes[PG.noteId], text = [S.title].concat(S.lines.map(l => l.s)).join("\n").slice(0, 8000);
      if (n.doc !== S.html || n.text !== text) applyChanges([{kind: "note", id: n.id, after: Object.assign(clone(n), {doc: S.html, text, updated: Date.now()})}], "");
    }
    const el = $d("#lnSaved"); if (el) el.textContent = "Saved";
  }
  // where a page written without a recording went: the course's notes, said plainly
  const savedMsg = cid => { const c = courseOf(cid); return `Saved to ${c ? courseLabel(c) + " " : ""}Notes`; };
  function close(){
    if (!PG.on) return; clearTimeout(PG.saveT); save(); PG.on = false; document.removeEventListener("selectionchange", syncStyle);
  }
  dlg.addEventListener("close", () => { if (PG.on && !$d(".ln-sheet")) { PG.on = false; document.removeEventListener("selectionchange", syncStyle); } });
  // (the sheet's content is replaced when something else opens in it: keep what was written first)
  const mo = new MutationObserver(() => { if (PG.on && !$d(".ln-sheet")) { PG.on = false; document.removeEventListener("selectionchange", syncStyle); } });
  mo.observe(dlg, {childList: true});

  hook("act", (act, el, id) => {
    if (!/^ln-/.test(act)) return false;
    const doc = $d("#lnDoc"); if (!doc && act !== "ln-open") return true;
    const menuClose = () => dlg.querySelectorAll(".ln-menu[open]").forEach(d => d.removeAttribute("open"));
    switch (act) {
      case "ln-open": open({noteId: id}); break;
      case "ln-cmd": doc.focus(); restoreSel(); document.execCommand(id); if (id === "insertHorizontalRule") document.execCommand("insertHTML", false, "<p><br></p>"); changed(); break;
      case "ln-color": doc.focus(); restoreSel(); document.execCommand("foreColor", false, (COLORS.find(c => c[0] === id) || COLORS[0])[2] || getComputedStyle(doc).color); menuClose(); changed(); break;
      case "ln-hl": doc.focus(); restoreSel(); document.execCommand("hiliteColor", false, (HLS.find(c => c[0] === id) || HLS[0])[2] || "transparent"); menuClose(); changed(); break;
      case "ln-todo": doc.focus(); restoreSel(); todo(); changed(); break;
      case "ln-link": { doc.focus(); restoreSel(); const s = window.getSelection(), had = s && !s.isCollapsed ? s.toString() : "";
        askBox({title: "Add a Link", input: {label: "Web address", value: "https://", max: 500}, yes: "Add Link", no: "Cancel"}).then(v => { if (!v || typeof v !== "string") return; const url = /^https?:\/\//i.test(v) ? v : "https://" + v; doc.focus(); restoreSel();
          if (had) document.execCommand("createLink", false, url); else document.execCommand("insertHTML", false, `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(url)}</a>&nbsp;`); changed(); });
        break; }
      case "ln-table": insertBlock(`<table class="ln-tbl"><tbody>${[0, 1, 2].map(r => `<tr>${[0, 1, 2].map(() => r ? "<td><br></td>" : "<th><br></th>").join("")}</tr>`).join("")}</tbody></table>`); break;
      case "ln-callout": { const c = CALLOUTS.find(x => x[0] === id) || CALLOUTS[0]; menuClose(); doc.focus(); restoreSel(); const s = window.getSelection(), t = s && !s.isCollapsed ? s.toString() : "";
        insertBlock(`<div class="ln-callout ln-c-${c[0]}">${t ? esc(t) : "<br>"}</div>`); break; }
      case "ln-draw": insertBlock(sketchHtml()); paintDrawBars(); break;
      case "ln-pen": PG.tool = id; paintDrawBars(); break;
      case "ln-pencol": PG.pen = id; if (PG.tool === "erase" || PG.tool === "marker") PG.tool = "pen"; paintDrawBars(); break;
      case "ln-mark": { if (!PG.api) break; const t = PG.api.mark(); doc.focus(); restoreSel(); document.execCommand("insertHTML", false, `<span class="ln-mk">★ ${clk(t)}</span>&nbsp;`); stamp(); paintTimes(); changed(); break; }
      case "ln-pause": if (PG.api) { PG.api.pause(); const r = $d(".ln-rec"); if (r) r.outerHTML = recHtml(); } break;
      case "ln-back": close(); if (PG.api) PG.api.back(); break;
      case "ln-done": { close(); if (PG.api) { PG.api.back(); break; } const nid = PG.noteId; dlg.close();
        if (nid && state.notes[nid]) toast(savedMsg(state.notes[nid].courseId), null, {label: "Open", fn: () => open({noteId: nid})}); break; }
      default: return false;
    }
    return true;
  });

  // the buttons for what the caret is in show as on (bold, a list...), and the style box shows its style
  const ON_CMDS = ["bold", "italic", "underline", "strikeThrough", "insertUnorderedList", "insertOrderedList"];
  document.addEventListener("selectionchange", () => {
    const doc = PG.on && $d("#lnDoc"), sel = getSelection(); if (!doc || !sel.rangeCount || !doc.contains(sel.anchorNode)) return;
    ON_CMDS.forEach(c => { const b = $d(`.ln-bar [data-act="ln-cmd"][data-id="${c}"]`); let on = false; try { on = document.queryCommandState(c); } catch (e) {} if (b) b.setAttribute("aria-pressed", String(!!on)); });
    const st = $d("#lnStyle"); if (st && document.activeElement !== st) { let b = sel.anchorNode; b = b && (b.nodeType === 1 ? b : b.parentElement); const blk = b && b.closest("h1,h2,h3,blockquote,pre,p,li"); const k = blk && doc.contains(blk) ? blk.tagName.toLowerCase() : "p"; if ([...st.options].some(o => o.value === k)) st.value = k; }
  });
  const css = document.createElement("style");
  css.textContent = `
dialog:has(.ln-sheet){width:min(1000px,calc(100% - 24px));max-width:none;height:min(94vh,1100px);max-height:94vh}
.ln-sheet{width:100%;height:100%;display:flex;flex-direction:column;padding:0}
.ln-sheet .sheet-head{display:flex;align-items:center;gap:10px;padding:10px 14px 10px 18px}
.ln-sheet .sheet-head .ln-title{flex:1;min-width:0;border:0;box-shadow:none;background:transparent;font:800 1.2rem/1.2 var(--display);color:inherit;padding:6px 8px;margin-left:-8px;border-radius:8px;text-overflow:ellipsis}
.ln-sheet .sheet-head .ln-title:hover{background:rgba(255,255,255,.1)}
.ln-sheet .sheet-head .ln-title:focus{outline:0;background:rgba(255,255,255,.16);box-shadow:inset 0 -2px 0 rgba(255,255,255,.7)}
.ln-saved{white-space:nowrap;color:inherit;opacity:.75}
.ln-rec{display:flex;align-items:center;gap:8px;padding:5px 14px 5px 18px;background:color-mix(in srgb,#D0342C 6%,var(--surface));border-bottom:1px solid var(--line);font-size:.9rem}
.ln-rec .spacer{flex:1}
.ln-rec .btn{display:inline-flex;align-items:center;gap:6px;min-height:32px;padding:0 12px;box-shadow:none}
.ln-rec .ln-mkbtn svg{color:#C98A00}
.ln-rec b{font-variant-numeric:tabular-nums}
.ln-dot{width:10px;height:10px;border-radius:50%;background:#D0342C;animation:lnPulse 1.4s infinite}.ln-dot.paused{background:#9AA0A6;animation:none}
@keyframes lnPulse{50%{opacity:.35}}
@media (prefers-reduced-motion:reduce){.ln-dot{animation:none}}
.ln-rec .btn svg{width:15px;height:15px}
.ln-bar{display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:4px 0;padding:6px 12px;border-bottom:1px solid var(--line);background:var(--surface);position:sticky;top:0;z-index:2}
.ln-g{display:flex;align-items:center;gap:2px;padding:0 8px}
.ln-g + .ln-g{border-left:1px solid var(--line)}
.ln-bar .ln-t{width:34px;height:34px;min-width:0;border:0;border-radius:8px;background:none;box-shadow:none;color:color-mix(in srgb,var(--ink) 80%,transparent);cursor:pointer}
.ln-bar .ln-t svg{width:18px;height:18px}
.ln-bar .ln-t:hover,.ln-menu[open]>summary.ln-t{background:var(--soft);color:var(--ink)}
.ln-bar .ln-t[aria-pressed="true"]{background:color-mix(in srgb,var(--accent) 14%,transparent);color:var(--accent)}
.ln-bar .ln-t:focus-visible{outline:2px solid var(--accent);outline-offset:1px}
.ln-style{flex:none;min-width:132px;height:34px;border-radius:8px;border:0;background:var(--soft);color:var(--ink);font:inherit;font-weight:600;font-size:.88rem;padding:0 8px;cursor:pointer}
.ln-menu{position:relative}.ln-menu>summary{list-style:none;display:grid;place-items:center;cursor:pointer}.ln-menu>summary::-webkit-details-marker{display:none}
.ln-pop{position:absolute;top:38px;left:0;z-index:5;min-width:160px;display:grid;padding:6px;border:1px solid var(--line);border-radius:12px;background:var(--surface);box-shadow:0 8px 24px rgba(0,0,0,.14)}
.ln-sw,.ln-mi{display:flex;align-items:center;gap:8px;border:0;background:none;padding:7px 8px;border-radius:8px;font:inherit;color:var(--ink);cursor:pointer;text-align:left}
.ln-sw:hover,.ln-mi:hover{background:var(--soft)}
.ln-sw i{width:16px;height:16px;border-radius:4px;background:var(--c);border:1px solid var(--line)}
.ln-scroll{flex:1;overflow:auto;background:color-mix(in srgb,var(--ink) 5%,var(--bg,#f4f5f7));padding:24px 16px 40px}
.ln-paper{max-width:816px;margin:0 auto;background:#fff;color:#1F2328;border-radius:4px;box-shadow:0 0 0 1px rgba(0,0,0,.05),0 2px 8px rgba(0,0,0,.06),0 12px 32px rgba(0,0,0,.05);min-height:900px;padding:56px 72px 56px 84px}
.ln-doc{outline:none;font:400 1rem/1.6 var(--body,system-ui),system-ui,sans-serif;min-height:780px;color:#1F2328;caret-color:#1F2328}
.ln-doc>*,.ln-doc li{position:relative}
.ln-doc [data-tc]::before{content:attr(data-tc);position:absolute;left:-62px;top:.2em;width:48px;text-align:right;font:600 .7rem/1.6 var(--body,system-ui),sans-serif;color:#9AA0A6;font-variant-numeric:tabular-nums;pointer-events:none}
.ln-doc li[data-tc]::before{left:-86px}.ln-doc .ln-todo>li[data-tc]::before{left:-65px}
.ln-doc h1{font:800 1.9rem/1.2 var(--display,inherit);margin:.4em 0 .3em}.ln-doc h2{font:800 1.4rem/1.25 var(--display,inherit);margin:.8em 0 .3em}.ln-doc h3{font:700 1.12rem/1.3 var(--display,inherit);margin:.7em 0 .2em}
.ln-doc p{margin:0 0 .4em}.ln-doc blockquote{margin:.4em 0;padding:4px 14px;border-left:4px solid #C9CED6;color:#4B5563}
.ln-doc pre{background:#F3F4F6;border-radius:8px;padding:10px 12px;font:.9rem/1.5 ui-monospace,Menlo,Consolas,monospace;white-space:pre-wrap}
.ln-doc ul,.ln-doc ol{margin:.2em 0 .5em;padding-left:1.6em}
.ln-doc .ln-todo{list-style:none;padding-left:.2em}.ln-doc .ln-todo>li{padding-left:28px;position:relative}
.ln-doc .ln-todo>li::after{content:"";position:absolute;left:2px;top:.3em;width:15px;height:15px;border:2px solid #9AA0A6;border-radius:4px;cursor:pointer}
.ln-doc .ln-todo>li[data-done="1"]{color:#9AA0A6;text-decoration:line-through}
.ln-doc .ln-todo>li[data-done="1"]::after{background:#2F6FDB;border-color:#2F6FDB;box-shadow:inset 0 0 0 2px #fff}
.ln-doc a{color:#1F5FC4;text-decoration:underline}
.ln-doc hr{border:0;border-top:2px solid #E5E7EB;margin:1em 0}
.ln-doc .ln-tbl{border-collapse:collapse;width:100%;margin:.5em 0}.ln-doc .ln-tbl td,.ln-doc .ln-tbl th{border:1px solid #D1D5DB;padding:6px 8px;vertical-align:top;min-width:60px}.ln-doc .ln-tbl th{background:#F3F4F6;font-weight:700;text-align:left}
.ln-doc .ln-callout{margin:.5em 0;padding:10px 12px 10px 40px;border-radius:10px;background:#F1F5FF}
.ln-doc .ln-callout::after{position:absolute;left:12px;top:9px;font-size:1rem}
.ln-doc .ln-c-key{background:#FFF7D6}.ln-doc .ln-c-key::after{content:"💡"}.ln-doc .ln-c-def{background:#E8F1FF}.ln-doc .ln-c-def::after{content:"📘"}
.ln-doc .ln-c-exam{background:#FFE9E6}.ln-doc .ln-c-exam::after{content:"🎯"}.ln-doc .ln-c-q{background:#EEE9FF}.ln-doc .ln-c-q::after{content:"❓"}
.ln-doc .ln-mk{display:inline-block;padding:0 6px;border-radius:6px;background:#FFF0A0;font-weight:700;font-size:.85em}
.ln-doc figure{margin:.6em 0;position:relative;border:1px solid #E5E7EB;border-radius:10px;padding:6px;user-select:none}
.ln-doc figure img{display:block;max-width:100%;max-height:520px;margin:0 auto;border-radius:6px}
.ln-doc figure figcaption{font-size:.85rem;color:#6B7280;padding:4px 2px 0;min-height:1.2em;outline:none;user-select:text}
.ln-doc figure figcaption:empty::before{content:"Add a caption";color:#B0B5BD}
.ln-doc > p:only-child:has(> br:only-child)::before{content:"Start typing your notes. Headings, lists and checklists are in the toolbar.";color:#9AA1AC;pointer-events:none;position:absolute}
.ln-doc .ln-sketch svg{display:block;width:100%;aspect-ratio:800/360;background:repeating-linear-gradient(0deg,transparent 0 23px,#EEF0F3 23px 24px);border-radius:6px;touch-action:none;cursor:crosshair}
.ln-fig-x{position:absolute;top:6px;right:6px;width:26px;height:26px;border-radius:50%;border:1px solid #E5E7EB;background:#fff;color:#6B7280;cursor:pointer;opacity:0;transition:opacity .15s}
.ln-doc figure:hover .ln-fig-x,.ln-doc figure.on .ln-fig-x{opacity:1}
.ln-dbar{display:none;flex-wrap:wrap;align-items:center;gap:2px;padding:0 0 6px;margin-right:30px;border-bottom:1px solid #EEF0F3;margin-bottom:6px}
.ln-doc figure.on .ln-dbar{display:flex}
.ln-dbar .icon-btn{width:32px;height:32px;min-width:0;border:0;box-shadow:none;background:none;border-radius:8px;color:#374151}.ln-dbar .icon-btn:hover{background:#F3F4F6}.ln-dbar .icon-btn[aria-pressed="true"]{background:#E8EEFB;color:#1F5FC4}
.ln-dsep{width:1px;height:20px;background:#E5E7EB;margin:0 6px}
.ln-dcol{width:22px;height:22px;border-radius:50%;border:2px solid #fff;box-shadow:0 0 0 1px #D1D5DB;background:var(--c);cursor:pointer;margin:0 2px}.ln-dcol[aria-pressed="true"]{box-shadow:0 0 0 2px #1F5FC4}
.ln-paper:not(.ln-timed){padding-left:72px}
.ln-hint{max-width:816px;margin:12px auto 0;text-align:center;color:var(--muted)}
/* a phone on its side: everything above the page on one line each, so the page keeps the height */
@media (orientation:landscape) and (max-height:460px){
  dialog:has(.ln-sheet){width:100%;height:100%;max-height:100%;margin:0;border-radius:0}
  .ln-sheet .sheet-head{padding:4px 10px 4px 16px}
  .ln-sheet .sheet-head .ln-title{font-size:1rem;padding:4px 8px}
  .ln-sheet .sheet-head .btn{min-height:34px}
  .ln-rec{padding:2px 8px 2px 14px}.ln-rec .btn{min-height:32px}
  .ln-bar{flex-wrap:nowrap;justify-content:flex-start;overflow-x:auto;padding:2px 28px 2px 6px;scrollbar-width:none;-webkit-mask-image:linear-gradient(90deg,#000 calc(100% - 30px),transparent);mask-image:linear-gradient(90deg,#000 calc(100% - 30px),transparent)}
  .ln-bar > .ln-g{flex:none}
  .ln-scroll{padding:10px 12px 24px}.ln-paper{padding-top:24px;min-height:0}
  .ln-hint{display:none}
}
@media (max-width:760px){
  .ln-sheet .sheet-head{padding:8px 10px 8px 16px}
  .ln-sheet .sheet-head .ln-title{font-size:1.05rem}
  .ln-bar{padding:4px 28px 4px 6px;-webkit-mask-image:linear-gradient(90deg,#000 calc(100% - 30px),transparent);mask-image:linear-gradient(90deg,#000 calc(100% - 30px),transparent);scrollbar-width:none}
  .ln-bar::-webkit-scrollbar{display:none}
  .ln-bar > .ln-g{flex:none;padding:0 6px}
  .ln-bar .ln-t{width:40px;height:40px}
  .ln-style{height:40px}
  .ln-rec{padding:4px 8px 4px 14px}
  .ln-rec .btn{min-height:36px}
  .ln-rec .btn:not(.ln-mkbtn){width:40px;padding:0;justify-content:center}
  .ln-paper:not(.ln-timed){padding-left:18px}
  .ln-dbar{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;-webkit-mask-image:linear-gradient(90deg,#000 calc(100% - 20px),transparent);mask-image:linear-gradient(90deg,#000 calc(100% - 20px),transparent);padding-right:18px}
  .ln-dbar > *{flex:none}
  .ln-dbar .icon-btn{width:34px;height:34px}
  .ln-dcol{width:22px;height:22px}
  .ln-hint{padding:0 16px 8px}
}
@media (max-width:760px){dialog:has(.ln-sheet){width:100%;height:100%;max-height:100%;margin:0;border-radius:0}.ln-scroll{padding:0}.ln-paper{border-radius:0;box-shadow:none;padding:32px 18px 24px 46px;min-height:70vh}.ln-bar{justify-content:flex-start}.ln-rec .btn span{display:none}.ln-rec .ln-mkbtn span{display:inline}.ln-doc [data-tc]::before{left:-44px;width:38px;font-size:.62rem}.ln-doc li[data-tc]::before{left:-66px}.ln-doc .ln-todo>li[data-tc]::before{left:-47px}.ln-bar{flex-wrap:nowrap;overflow-x:auto}.ln-sheet{height:100dvh}}
`;
  document.head.appendChild(css);
  // the arrowhead the drawings' arrows use
  const defs = document.createElementNS("http://www.w3.org/2000/svg", "svg"); defs.setAttribute("width", "0"); defs.setAttribute("height", "0"); defs.style.position = "absolute";
  defs.innerHTML = '<defs><marker id="lnArrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="context-stroke"/></marker></defs>';
  document.body.appendChild(defs);

  // a note that is a notes page opens as one
  const baseBar = P && P.noteBar;
  if (P) P.noteBar = n => (n && n.doc ? `<div class="np-bar"><button type="button" class="btn small" data-act="ln-open" data-id="${esc(n.id)}">${ico(IC.callout)}Open Notes Page</button></div>` : "") + (baseBar ? baseBar(n) : "");
  SBLNOTES = window.SBLNOTES = {open, close, isOpen: () => PG.on && !!$d(".ln-sheet"), clean, snapshot: () => snapshot()};
})();
