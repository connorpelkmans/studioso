/* ===== 90-credit-shot.js: Course Credits from a screenshot (Grades > Credits, 90-grades.js creditsSheet)
   A screenshot or photo of a schedule, registration page or transcript fills in each course's credits:
   - with AI set up (Studyboard AI Pro, Starter AI, a key of the student's own, or the AI on this device), the picture and the
     course list go to it, and it says which course has how many credits;
   - without AI (or when it can't answer), the words are read on this device (01-ocr.js: Apple's Vision in the iPhone and iPad
     app, Tesseract.js elsewhere), and each course's code or name is found on a line with its credits beside it.
   Nothing is saved until Save: the boxes are filled in, marked, and can be changed first. ===== */
const SBCREDSHOT = (() => {
  const ai = () => { try { return typeof aiReady === "function" && aiReady("") && !(typeof inPreview === "function" && inPreview()); } catch (e) { return false; } };
  const ocr = () => { try { return typeof SBOCR !== "undefined" && SBOCR.supported(); } catch (e) { return false; } };
  const can = () => ai() || ocr();
  const norm = s => String(s || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
  const okCr = v => Number.isFinite(v) && v >= 0 && v <= 30;
  const SCHEMA = {type: "OBJECT", properties: {courses: {type: "ARRAY", items: {type: "OBJECT", properties: {id: {type: "STRING", description: "The id of the student's course, from the list"}, credits: {type: "NUMBER", description: "Its credits (or units, credit hours) as shown in the picture"}}, required: ["id", "credits"]}}}, required: ["courses"]};

  /* ---------- without AI: the words on the picture, a course's code or name, and the number beside it ---------- */
  // numbers that can be credits on a line (not a time, a date, a percentage or part of a longer number)
  const NUM = /(^|[^\d:./-])(\d{1,2}(?:\.\d{1,2})?)(?![\d:/]|\s*%|\.\d)/g;
  const UNIT = /^\s*(?:cr\b|crs\b|credits?\b|cred\b|units?\b|hrs?\b|hours?\b|ch\b|sch\b|ects\b)/i;
  const LABEL = /(?:credits?|units?|credit hours?|cr\.?|hrs?)\s*[:=]?\s*$/i;
  function numsOn(line, drop){
    let t = " " + line + " ";
    // the course's own code ("BIO 101") isn't a credit value
    drop.forEach(d => { if (d) t = t.replace(d, " "); });
    const out = []; let m;
    NUM.lastIndex = 0;
    while ((m = NUM.exec(t))) {
      const v = Number(m[2]), at = m.index + m[1].length, after = t.slice(at + m[2].length), before = t.slice(0, at);
      if (!okCr(v) || v > 12) continue;
      const strong = UNIT.test(after) || LABEL.test(before);
      // "3.00" or "4.5": how credits are usually written in a table; a plain "3" counts for less
      const score = strong ? 3 : /\.\d/.test(m[2]) && v > 0 && Math.abs(v * 4 - Math.round(v * 4)) < 1e-9 ? 2 : Number.isInteger(v) && v >= 1 && v <= 6 ? 1 : 0;
      if (score) out.push({v, score});
    }
    return out;
  }
  // the code as it was written on the line (any spacing), so it can be left out of the numbers
  const codeRx = code => { const k = norm(code); if (k.length < 3) return null; return new RegExp(k.split("").map(ch => ch.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("[\\s._-]*"), "i"); };
  function fromLines(lines, courses){
    const L = lines.map(l => String((l && l.text) != null ? l.text : l || "")).filter(Boolean);
    const NL = L.map(norm), out = {};
    courses.forEach(c => {
      const keys = [norm(c.code), norm(c.name)].filter((k, i) => k && k.length >= (i ? 6 : 4));
      if (!keys.length) return;
      const rx = codeRx(c.code), best = {};
      NL.forEach((nl, i) => {
        if (!keys.some(k => nl.includes(k))) return;
        // the course's own line first, then the next line or two (a table's row can wrap)
        [0, 1, 2].forEach(off => {
          const line = L[i + off]; if (line == null) return;
          if (off && courses.some(o => o !== c && [norm(o.code), norm(o.name)].some((k, j) => k && k.length >= (j ? 6 : 4) && NL[i + off].includes(k)))) return;
          numsOn(line, [rx]).forEach(n => { const s = n.score - off * 0.5; if (!best[n.v] || best[n.v] < s) best[n.v] = s; });
        });
      });
      const ranked = Object.entries(best).map(([v, s]) => ({v: Number(v), s})).sort((a, b) => b.s - a.s);
      if (!ranked.length) return;
      // two different values that look just as likely: not a guess worth filling in
      if (ranked[1] && ranked[1].s === ranked[0].s) return;
      out[c.id] = ranked[0].v;
    });
    return out;
  }

  /* ---------- with AI ---------- */
  async function withAI(part, courses){
    const list = courses.map(c => `${c.id} | ${c.code || ""} | ${c.name || ""}`).join("\n");
    const r = await aiCall({task: "credits", fast: true, maxTokens: 1500, temperature: 0, schema: SCHEMA,
      system: "You read a screenshot or photo of a student's schedule, registration page, degree audit or transcript, and find how many credits (also called units or credit hours) each of the student's courses is worth. Match each course in the picture to the student's list by its code or name. Only give a course whose credits are shown in the picture: never guess a value. Leave out courses you can't find.",
      parts: [part, {text: `The student's courses (id | code | name):\n${list}`}]});
    const ids = new Set(courses.map(c => c.id)), out = {};
    ((r && r.data && r.data.courses) || []).forEach(x => { const v = Number(x && x.credits); if (x && ids.has(String(x.id)) && okCr(v)) out[String(x.id)] = Math.round(v * 100) / 100; });
    return out;
  }
  async function withOCR(blob, onProgress){
    const r = await SBOCR.readImage(blob, {onProgress});
    return r && r.lines ? r.lines : [];
  }

  /* ---------- the sheet ---------- */
  function bind(courses){
    const form = document.querySelector("dialog[open] form.sheet"); if (!form || !form.querySelector(".gp-cr-shot")) return;
    const fileIn = form.querySelector("#gpCrShotFile"), msg = form.querySelector("#gpCrShotMsg"), btn = form.querySelector("[data-cr-shot]");
    let busy = false;
    const say = t => { if (msg) msg.textContent = t; };
    async function run(file){
      if (busy || !file) return;
      if (!/^image\//.test(file.type || "")) { say("That isn't a picture. Choose a screenshot or a photo."); return; }
      busy = true; btn.disabled = true; form.classList.add("gp-cr-busy");
      let got = {}, how = "";
      try {
        if (ai()) {
          say("Reading your screenshot…");
          try { const src = await aiSourceFromFile(file); got = await withAI(src.part, courses); how = "ai"; }
          catch (e) { if (e && /no-consent|aborted/.test(String(e.code || ""))) { say("Nothing was sent. Fill them in yourself, or try again."); return; } got = {}; how = ""; }
        }
        if (!Object.keys(got).length && ocr()) {
          say("Reading the words on this device…");
          const lines = await withOCR(file, p => say(`Reading the words on this device… ${Math.round((p || 0) * 100)}%`));
          got = fromLines(lines, courses); how = "ocr";
        }
      } catch (e) { console.warn("credits screenshot", e); }
      finally { busy = false; btn.disabled = false; form.classList.remove("gp-cr-busy"); }
      if (!form.isConnected) return;
      let n = 0;
      courses.forEach(c => { if (got[c.id] == null) return; const inp = form.querySelector(`input[name="cr-${CSS.escape(c.id)}"]`); if (!inp) return; inp.value = String(got[c.id]); inp.classList.add("gp-cr-auto"); n++; });
      if (!n) { say(how ? "No credits were found for your courses in that picture. Try a clearer screenshot that shows each course's code and its credits, or fill them in yourself." : "That picture couldn't be read here. Fill the credits in yourself."); return; }
      const miss = courses.length - n;
      say(`Filled in ${n} of ${courses.length} from your screenshot${how === "ocr" ? " (read on this device)" : ""}. Check them, then Save.${miss ? ` ${miss === 1 ? "One course wasn't" : miss + " courses weren't"} found.` : ""}`);
      const first = form.querySelector("input.gp-cr-auto"); if (first) try { first.scrollIntoView({block: "nearest"}); } catch (e) {}
    }
    btn.addEventListener("click", () => { fileIn.value = ""; fileIn.click(); });
    fileIn.addEventListener("change", () => run(fileIn.files && fileIn.files[0]));
    form.addEventListener("paste", e => { const it = [...((e.clipboardData && e.clipboardData.items) || [])].find(x => /^image\//.test(x.type)); if (!it) return; e.preventDefault(); run(it.getAsFile()); });
    form.querySelectorAll('input[name^="cr-"]').forEach(i => i.addEventListener("input", () => i.classList.remove("gp-cr-auto")));
  }
  return {can, ai, bind, fromLines};
})();
if (typeof window !== "undefined" && window.__SB_TEST) window.SBCREDSHOT = SBCREDSHOT;
