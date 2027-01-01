/* ===== module: 01-syllabus.js: the app's core, syllabus parsing and import ===== */
/* Syllabus parsing (rule-based, no AI) */
const SY = (() => {
  const MONTH_RE = "(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\\.?";
  const MIDX = m => ["jan","feb","mar","apr","may","jun","jul","aug","sep","oct","nov","dec"].indexOf(m.toLowerCase().slice(0, 3));
  const ORD = "(?:st|nd|rd|th)?";
  const WEEKDAY_RE = /\b(mon(?:day)?|tues?(?:day)?|wed(?:nesday)?|thu(?:rs?(?:day)?)?|fri(?:day)?|sat(?:urday)?|sun(?:day)?)\b\.?,?/gi;
  const pad2 = n => String(n).padStart(2, "0");
  const isoOf = (y, m, d) => { const dt = new Date(y, m, d); return (dt.getMonth() === m && dt.getDate() === d) ? `${y}-${pad2(m + 1)}-${pad2(d)}` : ""; };

  function termInfo(text){
    let m = text.match(/\b(fall|autumn|spring|summer|winter)\s*(?:semester|quarter|term|session)?\s*[,'’]?\s*(20\d{2})\b/i) || text.match(/\b(20\d{2})\s*(fall|autumn|spring|summer|winter)\b/i);
    if (!m) {
      const s2 = text.match(/\b(fall|autumn|spring|summer|winter)\s*(?:semester|quarter|term)?\s*['’](\d{2})\b/i) || text.match(/\b(FA|FL|AU|SP|SU|SM|WI|WN)\s?-?(\d{2})\b/);
      if (!s2) return null;
      const map = {fa:"fall", fl:"fall", au:"fall", sp:"spring", su:"summer", sm:"summer", wi:"winter", wn:"winter"};
      const season = map[s2[1].toLowerCase()] || s2[1].toLowerCase();
      return {season: season === "autumn" ? "fall" : season, year: 2000 + Number(s2[2]), label: s2[0]};
    }
    const season = (isNaN(m[1]) ? m[1] : m[2]).toLowerCase(), year = Number(isNaN(m[1]) ? m[2] : m[1]);
    return {season: season === "autumn" ? "fall" : season, year, label: m[0]};
  }
  function makeYearFor(term, today){
    return (mo) => {
      if (term) {
        if (term.season === "fall" && mo <= 1) return term.year + 1;
        if (term.season === "winter" && mo >= 10) return term.year - 1;
        return term.year;
      }
      const t = new Date(today + "T00:00:00");
      let y = t.getFullYear();
      const d = new Date(y, mo, 15);
      if ((t - d) / 864e5 > 120) y += 1;
      else if ((d - t) / 864e5 > 240) y -= 1;
      return y;
    };
  }

  // Find all dates in a line
  let DAY_FIRST = false;
  const WDAY = "(?:mon|tue|tues|wed|weds|thu|thur|thurs|fri|sat|sun)(?:day|sday|nesday|rsday|urday)?\\.?";
  const YR = "(?:,?\\s*(?:(20\\d{2})|['’](\\d{2})))";
  const RANGE = "\\s*(?:-|–|—|to|through|thru|until|till)\\s*";
  const y2 = (full, short) => full ? Number(full) : short ? 2000 + Number(short) : null;
  const yNum = s => s ? (s.length === 2 ? 2000 + Number(s) : Number(s)) : null;
  function findDates(line, yearFor){
    const out = [], used = [];
    const overlap = (a, b) => used.some(([x, y]) => a < y && b > x);
    const push = (idx, end, iso, isoEnd) => { if (!iso || overlap(idx, end)) return false; used.push([idx, end]); out.push({index: idx, end, iso, isoEnd: isoEnd || ""}); return true; };
    const md = (a, b) => {
      a = Number(a); b = Number(b);
      if (a > 12 && b <= 12) return [b - 1, a];
      if (DAY_FIRST && b <= 12) return [b - 1, a];
      return [a - 1, b];
    };
    let m;
    const reISO = /\b(20\d{2})([-/.])(\d{1,2})\2(\d{1,2})\b/g;
    while ((m = reISO.exec(line))) push(m.index, m.index + m[0].length, isoOf(Number(m[1]), Number(m[3]) - 1, Number(m[4])));
    const reDMY = new RegExp("\\b(\\d{1,2})[-/.]" + MONTH_RE + "[-/.](20\\d{2}|\\d{2})(?![\\d:])", "gi");
    while ((m = reDMY.exec(line))) push(m.index, m.index + m[0].length, isoOf(yNum(m[3]), MIDX(m[2]), Number(m[1])));
    const reA = new RegExp("\\b" + MONTH_RE + "(?:\\s*[-/]\\s*|\\s+the\\s+|\\s*)(\\d{1,2})" + ORD + "(?!\\d)(?!:\\d)" + YR + "?(?:" + RANGE + "(?:" + MONTH_RE + "\\s*[-/]?\\s*)?(\\d{1,2})" + ORD + "(?!\\d)(?!:\\d)(?!\\s*(?:am|pm|a\\.m|p\\.m))" + YR + "?)?", "gi");
    while ((m = reA.exec(line))) {
      const mo = MIDX(m[1]), d = Number(m[2]);
      if (d < 1 || d > 31) continue;
      if (/^(may|mar)$/.test(m[1])) continue;
      const y = y2(m[3], m[4]) || yearFor(mo);
      let isoEnd = "";
      if (m[6]) { const mo2 = m[5] ? MIDX(m[5]) : mo; const yy = y2(m[7], m[8]) || (mo2 < mo ? y + 1 : y); isoEnd = isoOf(yy, mo2, Number(m[6])); }
      if (push(m.index, m.index + m[0].length, isoOf(y, mo, d), isoEnd)) {
        const rest = line.slice(m.index + m[0].length);
        // "Oct 14 & 16", "Sept 9, 11": a second, later day. The "6-8 PM" of "October 14, 6-8 PM" and the "5 pages" of "Nov 3, 5 pages" aren't:
        // after a comma the number has to end there, go on as a list, or have the item's name next
        const more = /^(\s*(&|and|,|\/)\s*(\d{1,2})(?:st|nd|rd|th)?)(?![\d:%]|\s*(?:-|–|—|to)\s*\d|\s*(?:am|pm|a\.m|p\.m|points?|pts|pages?|pp|problems?|questions?|students?|people|minutes?|mins?|hours?|hrs?|%))/i.exec(rest);
        const listed = more && (more[2] !== "," || /^(?:\s*(?:$|[,;.)&\/|@:]|(?:and|due|at|by|in class)\b)|\s+[A-Z])/.test(rest.slice(more[0].length)));
        if (listed && Number(more[3]) > d && Number(more[3]) <= 31) push(m.index + m[0].length, m.index + m[0].length + more[1].length, isoOf(y, mo, Number(more[3])));
      }
    }
    const reB = new RegExp("\\b(\\d{1,2})" + ORD + "(?:" + RANGE + "(\\d{1,2})" + ORD + ")?(?:\\s+of\\s+|\\s*[-/.]\\s*|\\s+)" + MONTH_RE + "(?:\\s*[-/]\\s*(\\d{2}|20\\d{2})(?![\\d:])|,?\\s+(20\\d{2})(?![\\d:]))?", "gi");
    while ((m = reB.exec(line))) {
      const mo = MIDX(m[3]), d = Number(m[1]);
      if (d < 1 || d > 31) continue;
      const y = yNum(m[4]) || yNum(m[5]) || yearFor(mo);
      push(m.index, m.index + m[0].length, isoOf(y, mo, d), m[2] ? isoOf(y, mo, Number(m[2])) : "");
    }
    const reN = /(^|[^\d.\-/])(\d{1,2})([-.])(\d{1,2})\3(20\d{2}|\d{2})(?![\d.\-/])/g;
    while ((m = reN.exec(line))) {
      const [mo, d] = md(m[2], m[4]);
      if (mo < 0 || mo > 11 || d < 1 || d > 31) continue;
      push(m.index + m[1].length, m.index + m[0].length, isoOf(yNum(m[5]), mo, d));
    }
    const reG = new RegExp("\\b" + WDAY + ",?\\s*\\(?\\s*(\\d{1,2})[-.](\\d{1,2})\\)?(?![\\d.:])(?!\\s*(?:(?:-|–|—|to)\\s*\\d{1,2}(?:[:.]\\d{2})?\\s*)?(?:[ap]\\.?m\\b|[ap](?![a-z.])))", "gi");   // (not the hours of "Tuesday 7-9pm")
    while ((m = reG.exec(line))) {
      const [mo, d] = md(m[1], m[2]);
      if (mo >= 0 && mo < 12) push(m.index, m.index + m[0].length, isoOf(yearFor(mo), mo, d));
    }
    const reC = /(^|[^\d/.])(\d{1,2})\/(\d{1,2})(?:\/(\d{4}|\d{2}))?(?:\s*(?:-|–|—|to|through|thru)\s*(\d{1,2})(?:\/(\d{1,2}))?(?:\/(\d{4}|\d{2}))?(?![\d:])(?!\s*(?:am|pm|a\.m|p\.m)))?(?![\d/])(?!\s*(?:of\b|pts?\b|points?\b|%|marks?\b))/g;
    while ((m = reC.exec(line))) {
      const [mo, d] = md(m[2], m[3]);
      if (mo < 0 || mo > 11 || d < 1 || d > 31) continue;
      const y = yNum(m[4]) || yearFor(mo);
      let isoEnd = "";
      if (m[5]) {
        if (m[6]) { const [mo2, d2] = md(m[5], m[6]); isoEnd = isoOf(yNum(m[7]) || (mo2 < mo ? y + 1 : y), mo2, d2); }
        else if (Number(m[5]) > d && Number(m[5]) <= 31) isoEnd = isoOf(y, mo, Number(m[5]));
      }
      push(m.index + m[1].length, m.index + m[0].length, isoOf(y, mo, d), isoEnd);
    }
    return out.sort((a, b) => a.index - b.index);
  }

  // Due times: 11:59 pm, 11:59pm, 11:59 PM, 11:59p, 5pm, 5 p.m., 11.59pm, 23:59, noon
  function findTime(s, preferStart){
    const AP = "(a\\.?m\\.?|p\\.?m\\.?|(?<=\\d)[ap](?![a-z]))";
    let r = s.match(new RegExp("\\b(\\d{1,2})(?:[:.](\\d{2}))?\\s*" + AP + "?\\s*(?:-|–|—|to)\\s*(\\d{1,2})(?:[:.](\\d{2}))?\\s*" + AP + "(?![a-z])", "i"));
    if (r) {
      const endPm = /p/i.test(r[6]);
      const eh = Number(r[4]) % 12 + (endPm ? 12 : 0);
      let sh = Number(r[1]) % 12;
      if (r[3]) sh += /p/i.test(r[3]) ? 12 : 0;
      else if (endPm && !(Number(r[1]) > Number(r[4]) && Number(r[4]) !== 12)) sh += 12;
      if (sh < 24 && eh < 24) return preferStart ? pad2(sh) + ":" + pad2(r[2] ? Number(r[2]) : 0) : pad2(eh) + ":" + pad2(r[5] ? Number(r[5]) : 0);
    }
    let m = s.match(new RegExp("\\b(\\d{1,2})(?:[:.](\\d{2}))?\\s*" + AP + "(?![a-z])", "i"));
    if (m) {
      let h = Number(m[1]) % 12; if (/p/i.test(m[3])) h += 12;
      const mm = m[2] ? Number(m[2]) : 0;
      if (Number(m[1]) <= 12 && mm < 60) return pad2(h) + ":" + pad2(mm);
    }
    if (/\bmidnight\b|\bend of (?:the )?day\b|\beod\b/i.test(s)) return "23:59";
    if (/\bnoon\b|\bmidday\b/i.test(s)) return "12:00";
    m = s.match(/\b([01]?\d|2[0-3])[:h]([0-5]\d)\b/);
    if (m && /\b(due|by|at|exam|quiz|test|final|before|starts?|begins?)\b|@/i.test(s)) return pad2(m[1]) + ":" + m[2];
    return "";
  }

  const SKIP_LINE = /\b(no class(?:es)?|holiday|spring break|fall break|winter break|thanksgiving|recess|last day to|withdraw|add\/drop|drop deadline|office hours?|classes (?:begin|start|end)|first day of class|last day of class|reading day|study day|grades? (?:are |will be )?(?:posted|due))\b/i;
  // ...but a holiday on the line doesn't hide the week's own work ("No class Monday. Quiz 1 Friday")
  const HOLIDAY = /\b(no class(?:es)?|holiday|(?:spring|fall|winter|thanksgiving) break|thanksgiving|recess|last day of class)\b/i, NOT_WORK = /\b(office hours?|withdraw|add\/drop|drop deadline|last day to)\b/i;
  const NUMBERED = /(?<!\b(?:no|for|review)\s+)\b(?:(?:homework|hw|problem set|pset|quiz|exam|midterm|lab|project|essay|paper|assignment)\s*#?\s*\d|project presentations?\b|final (?:project|paper)\b|final exam\W{0,3}(?:on\s+)?(?:[a-z]{3,9}\.?,?\s+)?(?:(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s*|\d{1,2}\/)\d)/i;
  const POLICY = /(\d+\s*%|\bpercent\b|\bpoints?\b|\bworth\b|\bweight(?:ed)?\b|\bpolic(?:y|ies)\b|\blate (?:work|submissions?|penalt)|\bmake-?ups?\b|\bwill be\b|\bmust\b|\bshould\b|\beach\b|\bevery\b|\ball (?:homework|assignments|quizzes|exams)\b|\bdrop(?:ped)? the lowest\b|\bcount(?:s)? (?:for|toward)\b|\bgrad(?:e|ing)\b|\b(?:mon|tues|wednes|thurs|fri|satur|sun)days\b|\ball\s+\w+(?:\s+\w+)?\s+(?:are|will)\b)/i;
  const ASSIGNED = /\b(assigned|released|posted|handed out|available|out|begins?|starts?|opens?|kicks? off)\b/i;

  function classify(s){
    if (/\b(project|proposal|presentation|poster|milestone|capstone)\b/i.test(s)) return "Project";
    if (/\b(mid-?terms?|exams?|examination)\b/i.test(s) || /\btest\s*#?\s*\d/i.test(s)) return "Exam";
    if (/\bquiz(?:zes)?\b/i.test(s)) return "Quiz";
    if (/\blab(?:oratory)?\s*(?:#?\s*\d|reports?|write-?ups?|assignments?)\b/i.test(s) || /\bpre-?labs?\b/i.test(s)) return "Lab";
    if (/\b(homework|hw\s*#?\s*\d*|problem sets?|psets?|ps\s*#?\s*\d|assignments?|essays?|papers?|reports?|worksheets?|write-?ups?|reflections?|responses?|journals?|drafts?|deliverables?|case stud(?:y|ies))\b/i.test(s)) return "Assignment";
    if (/\b(read|reading|readings)\b/i.test(s)) return "Reading";
    if (/\bfinal\b/i.test(s)) return "Exam";
    if (/\bdue\b/i.test(s)) return "Assignment";
    return "";
  }

  const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
  function stripNoise(s){
    return s.replace(/\b(?:week|wk)\.?\s*#?\s*(?:\d{1,2}|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen)\b|^\s*W\d{1,2}\b|\b(?:class|lecture|lec|session|meeting)\s*#?\s*\d{1,2}\b/gi, " ")
      .replace(WEEKDAY_RE, " ")
      .replace(/\b\d{1,2}(?::\d{2})?\s*(?:a\.?m\.?|p\.?m\.?)(?![a-z])/gi, " ")
      .replace(/\b(?:midnight|noon)\b/gi, " ")
      .replace(/\b(?:is |are )?due\b|\bsubmit(?:ted)?\b|\bturn in\b|\bby\b(?=\s|$)|\bat\b(?=\s|$)|\bon\s+(?:canvas|blackboard|gradescope|moodle|d2l|brightspace)\b|\bvia\s+\w+\b|\bin class\b|\bbeginning of class\b|\bend of day\b|\beod\b|\(tentative\)/gi, " ")
      .replace(/\s*[|•·;]\s*/g, " ")
      .replace(/\(\s*\d{1,3}(?:\.\d+)?\s*%[^)]*\)/g, " ")
      .replace(/\(\s*\)/g, " ")
      .replace(/\s+/g, " ").replace(/ ([:,;])/g, "$1")
      .replace(/^[\s,:;.\-–—@#*]+|[\s,:;\-–—@#*]+$/g, "")
      .trim();
  }
  function canonicalTitle(seg, type, yearFor){
    const ds = findDates(seg, yearFor);
    for (let i = ds.length - 1; i >= 0; i--) seg = seg.slice(0, ds[i].index) + " " + seg.slice(ds[i].end);
    // its time isn't its number ("Midterm Oct 14 7-9pm" is Midterm, not Midterm 7); the number in "Homework 2 - 11:59 PM" is
    seg = seg.replace(/((?:[a-z]{2,}|#)\s*#?\s*)?\b(\d{1,2}(?:[:.]\d{2})?(?:\s*(?:a\.?m\.?|p\.?m\.?))?)(\s*(?:-|–|—|to)\s*)\d{1,2}([:.]\d{2})?\s*(?:a\.?m\.?|p\.?m\.?)(?![a-z])/gi,
      (all, w, a, sep, mm) => w && /^\d+$/.test(a.trim()) && (/^\s.*\s$/.test(sep) || /59/.test(mm || "")) && !new RegExp("^" + WDAY + "\\b", "i").test(w) ? w + a + " " : (w || "") + " ")
      .replace(/\b\d{1,2}(?:[:.]\d{2})?\s*(?:a\.?m\.?|p\.?m\.?)(?![a-z])|\b\d{1,2}:\d{2}\b/gi, " ");
    let m;
    const n = x => x ? " " + x : "";
    if ((m = seg.match(/\b(?:homework|hw)\s*#?\s*(\d+[a-z]?)\b/i))) return "Homework " + m[1];
    if ((m = seg.match(/\b(?:problem set|pset|ps)\s*#?\s*(\d+)\b/i))) return "Problem Set " + m[1];
    if (type === "Quiz" && (m = seg.match(/\bquiz\s*#?\s*(\d+)?/i))) return "Quiz" + n(m[1]);
    if (type === "Exam") {
      if ((m = seg.match(/\bmid-?term(?:\s*exam)?\s*#?\s*(\d+)?/i))) return "Midterm" + n(m[1]);
      if (/\bfinal\b/i.test(seg)) return "Final Exam";
      if ((m = seg.match(/\b(?:exam|examination|test)\s*#?\s*(\d+)/i))) return "Exam " + m[1];
    }
    if (type === "Lab" && (m = seg.match(/\b(pre-?)?lab(?:oratory)?\s*(reports?|write-?ups?)?\s*#?\s*(\d+)?\s*(reports?|write-?ups?)?/i))) return (m[1] ? "Prelab" : "Lab") + n(m[3]) + ((m[2] || m[4]) ? " report" : "");
    if (type === "Project" && (m = seg.match(/\bproject\s*#?\s*(\d+)?\s*[:\-–]?\s*(proposal|presentation|report|milestone\s*\d*|draft|final report|poster)?/i)) && (m[1] || m[2])) return "Project" + n(m[1]) + (m[2] ? " " + m[2].toLowerCase() : "");
    if ((m = seg.match(/\b(assignment|essay|paper|report|worksheet|reflection|journal)\s*#?\s*(\d+)\b/i))) {
      const sfx = seg.match(/\b(final draft|rough draft|draft|final|revision|outline|proposal)\b/i);
      return cap(m[1].toLowerCase()) + " " + m[2] + (sfx ? " " + sfx[1].toLowerCase() : "");
    }
    if (type === "Reading" && (m = seg.match(/\b(?:read(?:ing)?s?)\b\s*:?\s*(.*)$/i))) {
      const rest = stripNoise(m[1]).slice(0, 60) || stripNoise(seg.slice(0, m.index)).slice(0, 60);
      return rest ? "Read " + rest : "Reading";
    }
    let t = stripNoise(seg);
    if (t.length > 70) t = t.slice(0, 70).replace(/\s+\S*$/, "") + "…";
    return t ? cap(t) : type;
  }

  // Split a row into item segments on strong separators, then on keyword starts
  const KW_START = /\b(?=(?:homework|hw\s*#?\s*\d|problem set|pset|quiz|mid-?term|exam|final exam|test\s*#?\s*\d|lab\s*(?:#?\s*\d|report)|pre-?lab|project|proposal|presentation|essay|paper|assignment|read(?:ing)?s?\b)(?![a-z]))/gi;
  function segments(line){
    const parts = line.split(/\t|\s[|•·]\s|;\s*/).map(s => s.trim()).filter(Boolean);
    const out = [];
    parts.forEach(p => {
      const idx = []; let m;
      KW_START.lastIndex = 0;
      while ((m = KW_START.exec(p))) { idx.push(m.index); KW_START.lastIndex = m.index + 1; }
      if (idx.length <= 1) { out.push(p); return; }
      const cuts = [0, ...idx.filter(i => i > 0 && /(?:[,&+\/]|\band|\bdue(?:\s+\S+)?|\d(?:am|pm)?|\))$/i.test(p.slice(0, i).trimEnd())), p.length];
      const uniq = [...new Set(cuts)].sort((a, b) => a - b);
      for (let i = 0; i < uniq.length - 1; i++) { const s = p.slice(uniq[i], uniq[i + 1]).replace(/^[\s,&+]+|[\s,&+]+$/g, "").replace(/\s+(?:and|&)$/i, ""); if (s) out.push(s); }
    });
    return out;
  }

  function courseInfo(lines, text){
    const top = lines.slice(0, 60);
    const info = {name:"", code:"", instructor:"", schedule:"", room:"", office:"", links:[]};
    const counts = {};
    const codeRe = /\b([A-Z]{2,5})\s?-?\s?(\d{3,4}[A-Z]?)\b/g;
    let m;
    lines.forEach((l, i) => { codeRe.lastIndex = 0; while ((m = codeRe.exec(l))) { if (/^(ROOM|RM|FALL|SPRING|SUMMER|WINTER|PAGE|WEEK|CH|HW|PS|LAB|UTC|PST|EST)$/.test(m[1])) continue; const k = m[1] + " " + m[2]; counts[k] = (counts[k] || 0) + (i < 15 ? 3 : 1); } });
    const best = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
    if (best) info.code = best[0];
    const field = (re) => { for (const l of top) { const x = l.match(re); if (x && x[x.length - 1].trim()) return x[x.length - 1].trim(); } return ""; };
    const clean = s => s.replace(/\S+@\S+/g, "").replace(/\(?\d{3}\)?[\s.-]\d{3}[\s.-]\d{4}/g, "").replace(/\s{2,}/g, " ").replace(/^[\s,:;\-–]+|[\s,:;\-–|]+$/g, "").trim().slice(0, 120);
    info.instructor = clean(field(/^\s*(?:course\s+)?(?:instructors?|professors?|lecturers?|faculty|taught by|teacher)\s*(?:name)?\s*[:\-–]\s*(.+)/i)).split(/[;,]/)[0].trim();
    if (!info.instructor) {
      const hi = top.findIndex(l => /^(?:course\s+)?(?:instructors?|professors?|teaching staff|faculty)\b/i.test(l) && l.length < 60);
      if (hi >= 0 && top[hi + 1]) { const nm = top[hi + 1].split(/[;,(]|\s[-–]\s|\S+@\S+/)[0].trim(); if (/^[A-Z][A-Za-z.'’\- ]{2,50}$/.test(nm) && nm.split(/\s+/).length <= 6) info.instructor = nm; }
    }
    if (!info.instructor) { for (const l of top) { const x = l.match(/\b((?:Dr|Prof|Professor)\.?\s+[A-Z][a-zA-Z'’\-]+(?:\s+[A-Z]\.)?(?:\s+[A-Z][a-zA-Z'’\-]+)?)/); if (x) { info.instructor = x[1]; break; } } }
    info.office = clean(field(/(?:^|[;,.]\s*)(?:instructor\s+|student\s+)?(?:office|drop-?in|student|help)\s+hours?\s*[:\-–]?\s*(.+)/i)).split(";")[0].trim();
    info.room = clean(field(/^\s*(?:class\s*room|room|location|lecture location|classroom|where|place)\s*[:\-–]\s*(.+)/i));
    let sched = field(/^\s*(?:class|lecture|meeting|course)?\s*(?:times?|schedule|meets|meetings?|meeting times?|days?\s*(?:\/|and|&)?\s*times?|lectures?)\s*[:\-–]\s*(.+)/i);
    const DT = "(?:Monday|Tuesday|Wednesday|Thursday|Friday|MWF|MW|TTh|TR|TuTh|Mon|Tues|Tue|Wed|Thurs|Thur|Thu|Fri|Th|Tu|M|T|W|R|F)";
    const dayTime = new RegExp("\\b(" + DT + "(?:[\\/,&\\s-]+(?:" + DT + "|and))*(?:days?)?)\\s*,?\\s*" + /(\d{1,2}(?::\d{2})?\s*(?:am|pm|a\.m\.|p\.m\.)?\s*(?:-|–|to)\s*\d{1,2}(?::\d{2})?\s*(?:am|pm|a\.m\.|p\.m\.)?)/.source, "i");
    const hasDays = x => /\b(mon|tue|wed|thu|fri|sat|sun)[a-z]*\b|\b(MWF|MW|TTh|TR|TuTh|WF|MTWRF)\b/i.test(x || "");
    if (!sched || !(dayTime.test(sched) || hasDays(sched))) { sched = ""; for (const l of top) { if (/office|drop-?in|help hours|student hours/i.test(l)) continue; const x = l.match(dayTime); if (x) { sched = x[0]; break; } } }
    info.schedule = clean(sched || "");
    if (!info.room && info.schedule) { const l = top.find(x => x.includes(info.schedule)); const rest = l ? l.slice(l.indexOf(info.schedule) + info.schedule.length).replace(/^[\s,;:\-–]+(?:in\s+)?/i, "").trim() : "";
      if (/^[A-Z][\w .'’-]{1,40}$/.test(rest) && !/\b(office|hours?|email|phone|instructor|professor)\b/i.test(rest)) info.room = rest; }
    if (!info.room) { const x = (info.schedule + " " + top.join(" ")).match(/\b(?:in|room|rm\.?)\s+([A-Z][A-Za-z]*\s*\d{1,4}[A-Z]?)\b/); if (x) info.room = x[1]; }
    const skipName = /syllabus|course (outline|information|description)|^(fall|spring|summer|winter)|university|college|department|school of|instructor|professor|office|email|phone|room|location|page \d/i;
    if (info.code) {
      const [pre, num] = info.code.split(" ");
      for (const l of lines.slice(0, 30)) {
        const x = l.match(new RegExp(pre + "\\s?-?\\s?" + num + "\\s*[:\\-–—,.]?\\s*(.+)", "i"));
        if (x) { const nm = x[1].replace(/\b(course\s+)?syllabus\b/i, "").replace(/\b(fall|spring|summer|winter|autumn)\s*(?:semester|quarter|term)?\s*20\d{2}\b/i, "").replace(/\(.*?\)/g, "").replace(/[\s,:;\-–—|]+$/g, "").trim(); if (nm.length >= 3 && nm.length <= 80 && /[a-z]/i.test(nm) && !/^\d/.test(nm)) { info.name = nm; break; } }
      }
    }
    if (!info.name) {
      for (const l of lines.slice(0, 12)) {
        const t = l.replace(/\b(course\s+)?syllabus\b/i, "").trim();
        if (t.length >= 4 && t.length <= 70 && !skipName.test(t) && !/\d{2,}/.test(t) && /^[A-Z]/.test(t) && t.split(/\s+/).length <= 9) { info.name = t.replace(/[\s:,\-–]+$/, ""); break; }
      }
    }
    const urlRe = /\b((?:https?:\/\/|www\.)[^\s<>()"']+[^\s<>()"'.,;:!?])/gi;
    const found = [];
    while ((m = urlRe.exec(text))) { let u = m[1]; if (!/^https?:/i.test(u)) u = "https://" + u; try { found.push({u, host: new URL(u).hostname.replace(/^www\./, "")}); } catch(e) {} }
    const hostCount = {}; found.forEach(f => { hostCount[f.host] = (hostCount[f.host] || 0) + 1; });
    const TOOLS = /canvas|instructure|blackboard|gradescope|piazza|edstem|zoom|moodle|brightspace|d2l|docs\.google|drive\.google|skyepack|pearson|mheducation|cengage|wileyplus|mastering|webassign|perusall|github|kaltura|panopto|youtube|teams\.microsoft|sharepoint|onedrive/i;
    const labelOf = h => /canvas|instructure/.test(h) ? "Canvas" : /blackboard/.test(h) ? "Blackboard" : /gradescope/.test(h) ? "Gradescope" : /piazza/.test(h) ? "Piazza" : /edstem/.test(h) ? "Ed Discussion" : /zoom/.test(h) ? "Zoom" : /moodle/.test(h) ? "Moodle" : /docs\.google|drive\.google/.test(h) ? "Google Drive" : (n => n.length <= 4 ? n.toUpperCase() : n.replace(/^./, c => c.toUpperCase()))(h.split(".").slice(-2, -1)[0] || h);
    const hosts = new Set();
    found.forEach(f => {
      if (hosts.has(f.host) || info.links.length >= 6) return;
      if (!TOOLS.test(f.host) && hostCount[f.host] < 2) return;
      hosts.add(f.host);
      info.links.push({label: labelOf(f.host), url: /skyepack|canvas|instructure|blackboard|gradescope|piazza|edstem|moodle/.test(f.host) ? f.u.replace(/^(https?:\/\/[^/]+).*$/, "$1") : f.u});
    });
    return info;
  }

  const WEEK_WORDS = {one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10,eleven:11,twelve:12,thirteen:13,fourteen:14,fifteen:15,sixteen:16,seventeen:17,eighteen:18};
  function weekOf(line){
    let m = line.match(/\b(?:week|wk)\.?\s*#?\s*(\d{1,2})\b/i) || line.match(/^\s*W(\d{1,2})\b/);
    if (m) return {n: Number(m[1]), index: m.index, end: m.index + m[0].length};
    m = line.match(/\bweek\s+(one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen)\b/i);
    if (m) return {n: WEEK_WORDS[m[1].toLowerCase()], index: m.index, end: m.index + m[0].length};
    return null;
  }
  // Which weekdays a class meets, from text like "MWF 10:30", "TTh", "TuTh", "Mon/Wed"
  function meetingDays(sched){
    let s = String(sched || "");
    const days = new Set(), NAMES = ["sun","mon","tue","wed","thu","fri","sat"];
    const span = (a, b) => { if (a < 0 || b < 0 || a === b) return; for (let d = a; ; d = (d + 1) % 7) { days.add(d); if (d === b) break; } };
    s = s.replace(/\b(mon|tue|wed|thu|fri|sat|sun)[a-z]*\.?\s*(?:-|–|—|to|through|thru)\s*(mon|tue|wed|thu|fri|sat|sun)[a-z]*\.?/gi, (all, a, b) => { span(NAMES.indexOf(a.toLowerCase()), NAMES.indexOf(b.toLowerCase())); return " "; });
    s = s.replace(/\b(M|Tu|W|Th|F)\s*(?:-|–|—)\s*(Tu|W|Th|R|F)\b(?=\s*[\d(,]|\s*$)/g, (all, a, b) => { const C = {M: 1, Tu: 2, W: 3, Th: 4, R: 4, F: 5}; span(C[a], C[b]); return " "; });
    const words = s.match(/\b(mon|tue|wed|thu|fri|sat|sun)[a-z]*/gi);
    if (words) words.forEach(w => days.add(NAMES.indexOf(w.slice(0, 3).toLowerCase())));
    else if (!days.size) {
      // "T/R", "M W F", "Tu & Th", "MW F" -> one code ("TR", "MWF", ...)
      const join = /\b((?:M|Tu|Th|T|W|R|F|Sa|Su)+)(?:\s*(?:[/,&+]|\band\b)\s*|\s+)(?=(?:M|Tu|Th|T|W|R|F|Sa|Su)+\b)/g;
      for (let k = 0; k < 6 && join.test(s); k++) { join.lastIndex = 0; s = s.replace(join, "$1"); }
      const code = (s.match(/\b([MTWRFSU]|Th|Tu|Sa|Su){2,5}\b/) || s.match(/\b(Th|Tu|Sa|Su|[MWRF])\b(?=\s*\d)/) || [""])[0];
      code.replace(/Th|Tu|Sa|Su|[MTWRFSU]/g, t => { days.add({M:1, T:2, Tu:2, W:3, R:4, Th:4, F:5, S:6, Sa:6, Su:0, U:0}[t]); return t; });
    }
    days.delete(-1); days.delete(undefined);
    return [...days].sort();
  }

  function gradeWeights(lines){
    const out = {};
    let total = 0;
    for (const l of lines) { const m = l.match(/^(?:grand\s+)?total(?:\s+points)?\b[^\d%]*(\d{2,4})(?:\s*(?:pts|points))?\s*$/i); if (m) { total = Number(m[1]); break; } }
    const CATS = [[/^(?:the\s+)?final(?:\s+exam(?:ination)?)?\b/i, "Final"], [/^(?:mid-?terms?|exams?|examinations?|tests?)(?:\s+(?:exams?|tests?))?\b/i, "Exam"],
      [/^(?:pop\s+|in-class\s+|weekly\s+)?quiz(?:zes)?\b/i, "Quiz"], [/^(?:homework|hw|home\s*works?|assignments?|problem\s+sets?|psets?|written\s+assignments?|reading\s+responses?|response\s+papers?|reflections?|discussion\s+posts?|journals?)\b/i, "Assignment"],
      [/^(?:labs?|lab\s+reports?|laboratory(?:\s+work)?)\b/i, "Lab"], [/^(?:(?:term|group|final|class)\s+)?projects?\b/i, "Project"], [/^readings?\b/i, "Reading"]];
    const WORDN = {one:1, two:2, three:3, four:4, five:5, six:6, seven:7, eight:8, nine:9, ten:10, twelve:12};
    // "Quizzes 20%, Homework 20%, Midterm 30%" on one line: each part is its own entry
    const isCat = p => CATS.some(([re]) => re.test(p.replace(/^[\s•\-*·]+/, "").trim()));
    lines = lines.flatMap(l => { const ps = l.split(/\s*[,;]\s*|\t|\s[|•·]\s/); return ps.filter(p => isCat(p) && /\d\s*%/.test(p)).length >= 2 ? ps : [l]; });
    lines.forEach(l => {
      const t = l.replace(/^[\s•\-*·]+/, "").trim();
      if (t.length > 110) return;
      const c = CATS.find(([re]) => re.test(t));
      if (!c) return;
      let type = c[1];
      if (type === "Final" && /project/i.test(t)) type = "Project";
      const rest = t.replace(c[0], " ");
      const nth = rest.match(/^\s*(?:#|no\.?\s*)?(\d{1,2})\b(?!\s*(?:%|x\b|×))/i), own = rest.match(/(\d{1,3}(?:\.\d+)?)\s*%/);
      if (nth && own && !/each/i.test(rest) && !/s$/i.test(t.match(c[0])[0].trim())) { (out.items = out.items || []).push({type, n: Number(nth[1]), pct: Number(own[1])}); return; }
      if (out[type]) return;
      const each = rest.match(/(\d{1,3}(?:\.\d+)?)\s*%\s*each/i);
      const pct = rest.match(/(\d{1,3}(?:\.\d+)?)\s*%/);
      // "lowest two dropped" is a grading rule (gradeRules), not how many there are
      const cnt = rest.replace(/\b(?:\d{1,2}|one|two|three|four|five)\s+lowest\b|\b(?:lowest|drop(?:s|ped|ping)?)\b[^,;)]*/gi, " ").match(/\((\d{1,2})\)|\b(\d{1,2})\s*[x×]\b|\b(one|two|three|four|five|six|seven|eight|nine|ten|twelve)\b/i);
      const count = cnt ? Number(cnt[1] || cnt[2]) || WORDN[(cnt[3] || "").toLowerCase()] : 0;
      // the line's own name ("Weekly Quizzes"), to say where a weight came from
      const label = t.replace(/[\s:=–—-]*[(\d].*$/, "").trim().slice(0, 60);
      if (each) { out[type] = {each: Number(each[1]), label}; return; }
      if (pct) { out[type] = {pct: Number(pct[1]), count, label}; return; }
      if (total) {
        const nums = (rest.match(/\b\d+(?:\.\d+)?\b/g) || []).map(Number);
        if (nums.length >= 3 && Math.abs(nums[0] * nums[1] - nums[2]) < 0.5) out[type] = {each: nums[1] / total * 100};
        else if (nums.length === 2 && nums[0] <= 20 && nums[1] > nums[0]) out[type] = {each: nums[1] / nums[0] / total * 100};
        else if (nums.length === 1 && nums[0] < total) out[type] = {pct: nums[0] / total * 100, count};
      }
    });
    return out;
  }

  // Grading rules: "the lowest quiz is dropped", "we drop your two lowest homework scores", "up to 2% extra credit on the final grade"
  // -> {drops: [{cat, n, src}], bonus: {pts, got, src} or null}, or null when there are none
  /*SYRULES-START*/
  function gradeRules(text){
    const NUM = {one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, single: 1};
    const CAT = [[/\bquiz(?:zes)?\b/i, "Quiz"], [/\b(?:homeworks?|hw|assignments?|problem\s+sets?|psets?|worksheets?)\b/i, "Assignment"], [/\blabs?\b/i, "Lab"],
      [/\b(?:mid-?terms?|tests?|exams?)\b/i, "Exam"], [/\breadings?\b|\breading\s+responses?\b/i, "Reading"], [/\bprojects?\b/i, "Project"]];
    // Sentences, and lines that start a new entry (a capital, a number or a bullet); a line that wraps mid-sentence stays joined
    const sents = String(text || "").replace(/\r/g, "").split(/[.!?;](?=\s|$)|\n(?=[ \t]*(?:[-•*·]|\d|[A-Z]))/).map(x => x.replace(/\s+/g, " ").trim()).filter(x => x && x.length < 320);
    const drops = [], seen = new Set();
    let bonus = 0;
    sents.forEach(sn => {
      const isDrop = /\blowest\b/i.test(sn) && /\b(?:drop(?:s|ped|ping)?|not\s+(?:be\s+)?count(?:ed)?|won't\s+count|excluded|thrown\s+out)\b/i.test(sn) && !/\breplace/i.test(sn) && !/\badd\s*\/\s*drop\b/i.test(sn);
      if (isDrop) {
        // Each "lowest" goes with the type closest to it (one after it wins a tie), and the count right by it
        const hits = [];
        CAT.forEach(([re, cat]) => { for (const m of sn.matchAll(new RegExp(re.source, "gi"))) hits.push([cat, m.index]); });
        for (const lm of sn.matchAll(/\blowest\b/gi)) {
          const li = lm.index;
          let best = null;
          hits.forEach(([cat, i]) => { const d = i > li ? i - li : (li - i) * 1.5; if (!best || d < best[1]) best = [cat, d]; });
          if (!best || best[1] > 70 || seen.has(best[0])) continue;
          const m = sn.slice(li).match(/^lowest\s+(\d{1,2}|one|two|three|four|five|six)\b/i) || sn.slice(0, li).match(/\b(\d{1,2}|one|two|three|four|five|six|single)\s+$/i);
          const n = m ? Number(m[1]) || NUM[m[1].toLowerCase()] : 1;
          if (!(n >= 1 && n <= 10)) continue;
          seen.add(best[0]); drops.push({cat: best[0], n, src: "syllabus"});
        }
      }
      if (/\b(?:extra[\s-]+credit|bonus)\b/i.test(sn) && (/\b(?:final|course|overall|total)\s+(?:course\s+)?(?:grade|mark)\b/i.test(sn) || /^(?:extra[\s-]+credit|bonus(?:\s+points?)?)\b/i.test(sn))) {
        const m = sn.match(/(\d{1,2}(?:\.\d+)?)\s*(?:%|percent(?:age)?(?:\s+points?)?)/i), v = m ? Number(m[1]) : 0;
        if (v > 0 && v <= 10) bonus = Math.max(bonus, v);
      }
    });
    return drops.length || bonus ? {drops, bonus: bonus ? {pts: bonus, got: 0, src: "syllabus"} : null} : null;
  }
  /*SYRULES-END*/
  // A sentence saying the course is curved ("Final grades may be curved", "the exam average will be curved to a B"), kept as a hint
  // for Grade Settings: a syllabus rarely says how much, so it's never applied on its own. -> the sentence, or ""
  function curveHint(text){
    const sents = String(text || "").replace(/\r/g, "").split(/[.!?;](?=\s|$)|\n(?=[ \t]*(?:[-•*·]|\d|[A-Z]))/).map(x => x.replace(/\s+/g, " ").trim()).filter(x => x && x.length < 320);
    const hit = sents.find(sn => /\bcurv(?:e|ed|es|ing)\b/i.test(sn) && !/\blearning\s+curve|\bcurved?\s+(?:line|surface|mirror|arrow|space|path)|\bcurve\s+(?:fitting|sketching)|\b(?:demand|supply|cost|indifference|bell|titration|growth|dose|response|standard|calibration|power|light)\s+curves?/i.test(sn) && /\b(?:grades?|graded|grading|scores?|exams?|marks?|average|final|midterm|class|course)\b/i.test(sn));
    return hit ? hit.slice(0, 240) : "";
  }

  // Main entry: text -> {course, items, term}
  function parse(text, today){
    text = String(text || "").replace(/\r/g, "").replace(/\u00a0/g, " ");
    let lines = text.split("\n").map(l => l.replace(/[ \u2002\u2003\u2009]+/g, " ").replace(/ *\t */g, "\t").trim()).filter(l => l.length);
    const freq = {};
    lines.forEach(l => { freq[l] = (freq[l] || 0) + 1; });
    const firstIdx = {};
    lines = lines.filter((l, i) => {
      if (/^(?:page\s*)?\d{1,3}\s*(?:of|\/)\s*\d{1,3}$/i.test(l) || /^page\s+\d{1,3}$/i.test(l) || /^[-–]?\s*\d{1,3}\s*[-–]?$/.test(l)) return false;
      if (freq[l] >= 3 && l.length < 120) { if (firstIdx[l] === undefined) { firstIdx[l] = i; return true; } return false; }
      return true;
    });
    const term = termInfo(text);
    const yearFor = makeYearFor(term, today);
    DAY_FIRST = false;
    { let df = 0, mf = 0, mm; const re = /(?:^|[^\d/.\-])(\d{1,2})[/.\-](\d{1,2})(?:[/.\-](?:20\d{2}|\d{2}))?(?![\d/.\-])/g;
      while ((mm = re.exec(text))) { const a = Number(mm[1]), b = Number(mm[2]); if (a > 12 && a <= 31 && b <= 12) df++; else if (b > 12 && b <= 31 && a <= 12) mf++; }
      DAY_FIRST = df > 0 && df > mf; }
    const course = courseInfo(lines, text);

    const weekMon = {};
    const monday = iso => { const d = new Date(iso + "T00:00:00"); const wd = (d.getDay() + 6) % 7; d.setDate(d.getDate() - wd); return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`; };
    const addD = (iso, n) => { const d = new Date(iso + "T00:00:00"); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`; };
    lines.forEach(l => {
      const w = weekOf(l);
      if (!w) return;
      const ds = findDates(l, yearFor);
      const after = w.end;
      if (ds.length && ds[0].index >= after && ds[0].index - after <= 16 && !classify(l.slice(after, ds[0].index))) weekMon[w.n] = monday(ds[0].iso);
      else if (ds.length && ds[0].end <= w.index && w.index - ds[0].end <= 6) weekMon[w.n] = monday(ds[0].iso);
    });
    let week1 = null;
    for (const l of lines) { if (/\b(classes|instruction|semester|quarter|term|class)\s+(begins?|starts?)|first day of (class|classes|instruction)/i.test(l)) { const ds = findDates(l, yearFor); if (ds.length) { week1 = monday(ds[0].iso); break; } } }
    const known = Object.keys(weekMon).map(Number).sort((a, b) => a - b);
    if (!week1 && known.length) week1 = addD(weekMon[known[0]], -7 * (known[0] - 1));
    const weekDue = n => weekMon[n] ? addD(weekMon[n], 4) : week1 ? addD(week1, 7 * (n - 1) + 4) : "";
    const mdays = meetingDays(course.schedule);
    const sessionDate = n => {
      if (!week1 || !mdays.length || n < 1 || n > 80) return "";
      let d = week1, count = 0;
      for (let i = 0; i < 200; i++) { const wd = new Date(d + "T00:00:00").getDay(); if (mdays.includes(wd)) { count++; if (count === n) return d; } d = addD(d, 1); }
      return "";
    };

    // The day an entry names for itself in a row about a week: "Week 4 (Sep 21 - 25): Quiz 2 on Thursday" is that week's Thursday.
    // d is the row's date; one date on its own only gives way to "due Tuesday", or to a day named in a week's row or another column
    const DOW = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"], dowOf = iso => (new Date(iso + "T00:00:00").getDay() + 6) % 7;
    const ownDay = (seg, d, inWeek) => {
      const own = findDates(seg, yearFor); let rest = seg, named = false;
      for (let i = own.length - 1; i >= 0; i--) {   // (the weekday said with a date goes with it: "Fri Oct 16", "Oct 16 (Fri)")
        const a = rest.slice(0, own[i].index), b = rest.slice(own[i].end), a2 = a.replace(new RegExp("\\b" + WDAY + "[\\s,(]*$", "i"), " "), b2 = b.replace(new RegExp("^[\\s,(]*" + WDAY + "\\b\\)?", "i"), " ");
        if (a2 !== a || b2 !== b) named = true; rest = a2 + " " + b2;
      }
      rest = rest.replace(new RegExp("\\bno class(?:es)?\\s+(?:on\\s+)?" + WDAY + "\\b", "gi"), m => " ".repeat(m.length));
      const days = [...rest.matchAll(new RegExp("\\b" + WDAY + "\\b", "gi"))].filter(w => !/^SAT$/.test(w[0]) && !(/^(?:sun|sat|mon|wed)$/i.test(w[0]) && /\bthe\s+$/i.test(rest.slice(0, w.index))));
      const isDue = w => /\bdue\s+(?:(?:on|by)\s+)?$/i.test(rest.slice(0, w.index)), at = Math.max(0, rest.search(/\b(?:mid-?term|final|exam|test|quiz|homework|hw|problem set|pset|project|essay|paper|lab|assignment|report|presentation)(?:s|zes)?(?![a-z])/i));
      const w = days.find(isDue) || days.sort((a, b) => Math.abs(a.index - at) - Math.abs(b.index - at))[0]; if (!w) return "";
      const byDue = isDue(w); if (!d.isoEnd && !byDue && (named || (!inWeek && own.length))) return "";
      const x = addD(d.iso, (DOW.indexOf(w[0].slice(0, 3).toLowerCase()) - dowOf(d.iso) + 7) % 7);
      const last = d.isoEnd || addD(d.iso, byDue || dowOf(d.iso) === 6 ? 6 : 6 - dowOf(d.iso));
      return x <= last && last <= addD(d.iso, 6) ? x : "";
    };

    const items = [], assigned = {};
    const timeCol = x => { const ds = findDates(x, yearFor); for (let i = ds.length - 1; i >= 0; i--) x = x.slice(0, ds[i].index) + " " + x.slice(ds[i].end); return x.replace(/\b\d{1,2}(?:[:.]\d{2})?\s*(?:a\.?m\.?|p\.?m\.?|[ap](?![a-z]))|\b\d{1,2}[:.]\d{2}\b/gi, " ").replace(WEEKDAY_RE, " ").replace(/\b(?:due|by|at|until|before|noon|midnight|eod|end of (?:the )?day)\b/gi, " "); };
    let ctxMonth = -1, ctxMonthAge = 99;
    let ctxDate = null, ctxAge = 99, ctxWeek = null, ctxWeekAge = 99;
    const MONTH_ONLY = new RegExp("^\\s*" + MONTH_RE + "(?:\\s+20\\d{2})?\\s*[:\\-–—]?\\s*$", "i");
    const DAY_LEAD = new RegExp("^\\s*(?:" + WDAY + ",?\\s*)?(\\d{1,2})(?:st|nd|rd|th)?(?:\\s*\\(?" + WDAY + "\\)?)?(?=[\\s\\t:.)\\-–—]|$)(?!:\\d)(?!\\.\\d)(?![\\s\\t]*[\\/%])(?!\\s*(?:of|pts?|points?|am|pm|a\\.m|p\\.m|hours?|hrs?|min)\\b)", "i");
    lines.forEach(line => {
      const mh = line.match(MONTH_ONLY);
      if (mh) { ctxMonth = MIDX(mh[1]); ctxMonthAge = 0; return; }
      ctxMonthAge++;
      let dates = findDates(line, yearFor);
      if (!dates.length && ctxMonth >= 0 && ctxMonthAge <= 40) {
        const dl = line.match(DAY_LEAD);
        if (dl && Number(dl[1]) >= 1 && Number(dl[1]) <= 31) { const iso = isoOf(yearFor(ctxMonth), ctxMonth, Number(dl[1])); if (iso) dates = [{index: 0, end: dl[0].length, iso, isoEnd: ""}]; }
      }
      const wk = weekOf(line);
      if (!dates.length) {
        const sm = line.match(/\b(?:class|lecture|lec|session|meeting|day)\s*#?\s*(\d{1,2})\b/i);
        if (sm) { const iso = sessionDate(Number(sm[1])); if (iso) { dates = [{index: sm.index, end: sm.index + sm[0].length, iso, isoEnd: "", session: true}]; } }
      }
      if (dates.length && !SKIP_LINE.test(line)) { ctxDate = dates; ctxAge = 0; } else ctxAge++;
      if (wk) { ctxWeek = wk.n; ctxWeekAge = 0; } else ctxWeekAge++;
      if (SKIP_LINE.test(line) && !/\b(homework|hw\s*\d|quiz|exam|midterm|project|lab\s*\d|essay|paper)\b.*\bdue\b/i.test(line) && !(HOLIDAY.test(line) && !NOT_WORK.test(line) && NUMBERED.test(line))) return;
      const segs = segments(line);
      segs.forEach(seg => {
        const type = classify(seg);
        if (!type) return;
        let ds = findDates(seg, yearFor);
        let source = "date";
        if (!ds.length && dates.length) { ds = dates.length === 1 ? dates : [dates[Math.min(dates.length - 1, segs.indexOf(seg))] || dates[0]]; if (ds[0].session) source = "session"; }
        const itemLine = line.length < 100 && /\b(due|begins?|starts?|assigned|released|opens?|posted|submit|turn in)\b/i.test(line);
        const bare = line.replace(/\b\d{1,2}(?:[:.]\d{2})?\s*(?:a\.?m\.?|p\.?m\.?)|\b\d{1,2}:\d{2}\b/gi, " ").replace(/\b(?:homework|hw|problem set|pset|ps|quiz|exam|midterm|test|lab|project|assignment|essay|paper|report|chapter|ch|module|unit|part)\s*#?\s*\d+[a-z]?\b/gi, " ").match(/\b\d+(?:\.\d+)?\b/g) || [];
        if (!ds.length && !wk && ctxDate && ctxAge >= 1 && ctxAge <= (itemLine ? 7 : 2) && line.length < 100 && !POLICY.test(seg) && bare.length === 0) { ds = [ctxDate[ctxDate.length - 1]]; source = "context"; }
        let due = "", start = "";
        if (ds.length) {
          const d = ds[ds.length - 1];
          if (ds.length >= 2 && /(assigned|out|released).*(due)/i.test(seg)) { start = ds[0].iso; due = ds[ds.length - 1].iso; }
          else if (d.isoEnd && (type === "Project" || /through|thru|window|open/i.test(seg))) { start = d.iso; due = d.isoEnd; }
          else due = d.isoEnd && /due/i.test(seg) ? d.isoEnd : d.iso;
          due = ownDay(seg, d, !!wk) || due;
        } else if (ctxWeek && ctxWeekAge <= 8) {
          due = weekDue(ctxWeek); source = due ? "week" : "none";
          const wd = seg.match(/\b(mon|tue|wed|thu|fri|sat|sun)[a-z]*\b/i);
          if (due && wd) due = addD(due, ["mon","tue","wed","thu","fri","sat","sun"].indexOf(wd[1].toLowerCase()) - 4);
        }
        else source = "none";
        if (POLICY.test(seg) && source !== "date") return;
        if (POLICY.test(line) && source === "date" && !findDates(seg, yearFor).length && !segs.some(x => x !== seg && findDates(x, yearFor).length) && /\b(all|each|every)\b/i.test(line)) return;
        if (POLICY.test(seg) && !/\bdue\b/i.test(seg) && seg.length > 60) return;
        if (source === "none") {
          if (!/\b(homework|hw\s*\d|quiz\s*\d|exam|midterm|final exam|project|lab\s*\d)\b/i.test(seg)) return;
          if (POLICY.test(line) || /\t/.test(line) || bare.length >= 1) return;
          if (!/\d/.test(canonicalTitle(seg, type, yearFor)) && !/\b(final|midterm)\b/i.test(seg)) return;
          if (seg.length > 45 || /[.!?]\s+[A-Z]|\b(is|are|will|may|can|must|should|there|if|when|however|available|allowed|policy)\b/i.test(line)) return;
        }
        const title = canonicalTitle(seg, type, yearFor);
        if (!title || title.length < 2) return;
        if (ASSIGNED.test(seg) && !/\bdue\b/i.test(seg) && due && type !== "Exam" && type !== "Quiz") { assigned[title.toLowerCase()] = due; return; }
        const pS = type === "Exam" || type === "Quiz";
        // a time elsewhere on the row counts only from a date/time column, not from another entry ("Lecture 10:00 am; Homework 3 due")
        const tSeg = ds.length && dates.length === 1 && source !== "context" ? segs.find(x => x !== seg && findTime(x, pS) && !/[a-z]/i.test(timeCol(x))) : null;
        const time = findTime(seg, pS) || (tSeg ? findTime(tSeg, pS) : "");
        // its own weight on the same entry: "Quiz 7 (5%)"
        const iw = seg.match(/\(\s*(\d{1,3}(?:\.\d+)?)\s*%[^)]*\)/);
        items.push({title, type, due, start, time, source, note: line.slice(0, 300), hasDue: /\bdue\b/i.test(seg), iw: iw ? Number(iw[1]) : null});
      });
    });

    const out = [];
    const byKey = {};
    items.forEach(it => {
      const k = it.title.toLowerCase() + "|" + it.due;
      if (byKey[k]) { if (!byKey[k].time && it.time) byKey[k].time = it.time; return; }
      byKey[k] = it; out.push(it);
    });
    const numbered = {};
    out.forEach(it => { if (/\d/.test(it.title)) (numbered[it.title.toLowerCase()] = numbered[it.title.toLowerCase()] || []).push(it); });
    const drop = new Set();
    Object.values(numbered).forEach(g => {
      if (g.length < 2) return;
      const dated = g.filter(x => x.source === "date");
      const keep = (dated.filter(x => x.hasDue)[0]) || dated[0] || g[0];
      g.forEach(x => { if (x !== keep) drop.add(x); });
    });
    const final = out.filter(x => !drop.has(x)).map(x => {
      if (!x.start && assigned[x.title.toLowerCase()] && assigned[x.title.toLowerCase()] <= x.due) x.start = assigned[x.title.toLowerCase()];
      return x;
    });
    final.sort((a, b) => (a.due || "9999") < (b.due || "9999") ? -1 : (a.due || "9999") > (b.due || "9999") ? 1 : 0);
    const weights = gradeWeights(lines), own = weights.items || [];
    delete weights.items;
    // Numbered lines in the breakdown go to the item with that number
    const ownOf = x => own.find(w => (w.type === x.type || (w.type === "Exam" && x.type === "Exam")) && new RegExp("(^|\\D)" + w.n + "(\\D|$)").test(x.title) && !(w.type !== "Final" && /final/i.test(x.title)));
    final.forEach(x => { const w = ownOf(x); if (x.iw > 0 && x.iw <= 100) { x.weight = x.iw; x.ownW = true; } else if (w && w.pct > 0 && w.pct <= 100) { x.weight = w.pct; x.ownW = true; } delete x.iw; });
    // A breakdown line naming one item ("Research Paper 15%") is that item's weight, when exactly one item has that name
    breakdown(text).forEach(b => { const k = normTitle(b.t); if (k.length < 4 || /^(home ?work|hw|quiz|exam|midterm|test|lab|assignment|project|reading|essay|paper|report|presentation|discussion|problem set|worksheet)$/i.test(b.t.trim())) return; const hit = final.filter(x => x.weight == null && normTitle(x.title).includes(k)); if (hit.length === 1) { hit[0].weight = b.w; hit[0].ownW = true; } });
    const countOf = type => final.filter(x => x.type === type && !x.ownW && !(type === "Exam" && /final/i.test(x.title) && weights.Final)).length;
    // A category with no count ("Weekly Quizzes 20%") is split over the items found, which may be only some of them: said in the review
    const splits = {};
    final.forEach(x => {
      if (x.ownW) { delete x.ownW; return; }
      const key = x.type === "Exam" && /final/i.test(x.title) && weights.Final ? "Final" : x.type;
      const w = weights[key];
      if (!w) return;
      const v = w.each != null ? w.each : w.pct / Math.max(1, w.count || (key === "Final" ? 1 : countOf(x.type)));
      // (to the hundredth: 25% over 4 labs is 6.25% each, so the weights still add up to 100)
      if (v > 0 && v <= 100) x.weight = Math.round(v * 100) / 100;
      if (w.each == null && !w.count && key !== "Final" && x.weight != null) splits[key] = {label: w.label || x.type, pct: w.pct, n: countOf(x.type), each: x.weight};
    });
    // A breakdown line for one item with nothing dated to carry it ("Midterm Exam 20%"): an undated item, so its weight isn't lost
    Object.keys(weights).forEach(key => {
      const w = weights[key], label = w && w.label;
      if (!w || !(w.pct > 0 && w.pct <= 100) || w.each != null || !label) return;
      const kind = key === "Final" ? "Exam" : key, fin = x => /final/i.test(x.title);
      if (final.some(x => x.type === kind && (key === "Final" ? fin(x) : !(kind === "Exam" && weights.Final && fin(x))))) return;
      if (!(w.count === 1 || (!w.count && !/s$/i.test(label)))) return;
      final.push({title: label, type: kind, due: "", start: "", time: "", source: "breakdown", note: label + " " + w.pct + "%", weight: w.pct, ph: true});
    });
    return {course, items: final, term, lineCount: lines.length, weightsFound: final.some(x => x.weight != null), byType: weights, rules: gradeRules(text), curveHint: curveHint(text), splits: Object.values(splits)};
  }
  // Every "Name  NN%" line of a grading breakdown, by its name: [{t, w}] ("Lab Report 15%", "Term Essay: 20%"). Category lines
  // ("Quizzes 20%") are left out: they're shared over several items, which gradeWeights does.
  const PLURAL_CAT = /\b(quizzes|assignments|homeworks|labs|lab reports|exams|tests|midterms|projects|readings|essays|papers|reports|presentations|discussions|problem sets|worksheets|responses)\b/i;
  function breakdown(text){
    const out = [], seen = new Set();
    String(text || "").split(/\r?\n/).flatMap(l => { const ps = l.split(/\s*[,;]\s*|\t|\s[|•·]\s/); return ps.filter(p => /\d\s*%/.test(p)).length >= 2 ? ps : [l]; }).forEach(l => {
      const m = l.replace(/^[\s•\-*·]+/, "").trim().match(/^([A-Za-z][A-Za-z0-9&'’ /-]{1,60}?)\s*(?:[:=–—-]|\.{2,})?\s*(\d{1,3}(?:\.\d+)?)\s*%$/);
      if (!m) return;
      const t = m[1].trim(), w = Number(m[2]), k = t.toLowerCase();
      if (!(w > 0 && w <= 100) || PLURAL_CAT.test(t) || /^(total|grand total|late|penalty|attendance|bonus|extra credit)\b/i.test(t) || seen.has(k)) return;
      seen.add(k); out.push({t, w});
    });
    return out;
  }
  // "HW 3", "Homework #03" and "homework 3" are the same task
  const normTitle = t => String(t || "").toLowerCase().replace(/\b(?:hw|home\s*work)\s*#?\s*(?=\d)/g, "homework ").replace(/\b(?:ps|pset|problem\s+set)\s*#?\s*(?=\d)/g, "problemset ")
    .replace(/\b(mid-?term|final)\s+exam(?:ination)?\b/g, "$1").replace(/\bmid-term\b/g, "midterm").replace(/#|\bno\.\s*(?=\d)/g, " ").replace(/\b0+(?=\d)/g, "").replace(/[^a-z0-9]/g, "");
  // The AI ran out of room: the last date it got to, and the dated items this device's reading found from there on that the AI hasn't got
  function fillCut(ai, local){
    const its = (ai && ai.items) || [], last = its.map(i => i.due).filter(Boolean).sort().pop() || "";
    const have = new Set(its.map(i => normTitle(i.title) + "|" + i.due)), haveN = new Set(its.filter(i => /\d/.test(i.title)).map(i => normTitle(i.title)));
    const added = ((local && local.items) || []).filter(i => i.due && i.due >= last && !have.has(normTitle(i.title) + "|" + i.due) && !(/\d/.test(i.title) && haveN.has(normTitle(i.title))) && !its.some(a => a.due === i.due && a.type === i.type))
      .map(i => Object.assign({}, i, {source: "cut"}));
    return {last, added};
  }
  return {parse, findDates, termInfo, findTime, meetingDays, gradeRules, curveHint, normTitle, fillCut, breakdown};
})();

/* Syllabus import (PDF or text, parsed on this device) */
const PDFJS_URL = "vendor/pdfjs/pdf.min.mjs";
const PDFW_URL = "vendor/pdfjs/pdf.worker.min.mjs";
function loadScript(src, integrity){
  return new Promise((res, rej) => { const s = document.createElement("script"); s.src = src; if (integrity) { s.integrity = integrity; s.crossOrigin = "anonymous"; } s.onload = res; s.onerror = () => rej(new Error("Couldn't load " + src)); document.head.appendChild(s); });
}
// The same-origin vendored copy, checked against the pinned hash. There's no CDN fallback: the page's policy blocks scripts from
// any CDN, so trying one only raised a policy violation
async function loadSupabaseLib(){
  const src = SBJS_LOCAL;
  try { await loadScript(src, SBJS_SRI); } catch(e) { throw new Error("Couldn't load the sign-in library (" + src + "). Offline, blocked by a network filter, or the file failed its integrity check."); }
  if (!window.supabase) throw new Error("Couldn't load the sign-in library (" + src + " loaded but no client).");
}
// One set of options for every PDF opened
const PDF_OPTS = {isEvalSupported: false, disableFontFace: true, enableXfa: false, useWasm: false, useSystemFonts: false, stopAtErrors: false, maxImageSize: 16777216, verbosity: 0};
let pdfReady = null;
function loadPdfJs(){
  if (!pdfReady) pdfReady = (async () => {
    const mod = await import(new URL(PDFJS_URL, document.baseURI).href);
    mod.GlobalWorkerOptions.workerSrc = new URL(PDFW_URL, document.baseURI).href;
    // (this PDF.js closes a PDF through the task that opened it; the app closes the PDF itself, in many places)
    const closes = d => { const D = Object.getPrototypeOf(d); if (typeof d.destroy !== "function") D.destroy = function(){ return this.loadingTask.destroy(); }; };
    window.pdfjsLib = Object.assign({}, mod, {getDocument: o => { const t = mod.getDocument(o); t.promise.then(closes, () => {}); return t; }});
  })().catch(e => { pdfReady = null; throw e; });
  return pdfReady;
}
async function pdfText(buf, onPage){
  await loadPdfJs();
  const doc = await window.pdfjsLib.getDocument({data: buf, ...PDF_OPTS}).promise;
  const n = Math.min(doc.numPages, 40), out = [];
  try {
  for (let p = 1; p <= n; p++) {
    if (onPage) onPage(p, n);
    const page = await doc.getPage(p);
    const tc = await page.getTextContent();
    try { page.cleanup(); } catch(e) {}
    const items = tc.items.filter(i => typeof i.str === "string" && i.str.trim() !== "")
      .map(i => ({s: i.str, x: i.transform[4], y: i.transform[5], w: i.width, h: Math.abs(i.transform[3]) || i.height || 10}));
    items.sort((a, b) => b.y - a.y || a.x - b.x);
    const rows = [];
    for (const it of items) {
      const r = rows.find(r => Math.abs(r.y - it.y) <= Math.max(2, Math.min(r.h, it.h) * 0.45));
      if (r) r.items.push(it); else rows.push({y: it.y, h: it.h, items: [it]});
    }
    rows.sort((a, b) => b.y - a.y);
    for (const r of rows) {
      r.items.sort((a, b) => a.x - b.x);
      let line = "", end = null;
      for (const it of r.items) {
        if (end !== null) {
          const gap = it.x - end;
          if (gap > it.h * 1.2) line += "\t";
          else if (gap > it.h * 0.12 && !/\s$/.test(line) && !/^\s/.test(it.s)) line += " ";
        }
        line += it.s; end = it.x + it.w;
      }
      out.push(line);
    }
    out.push("");
  }
  return {text: out.join("\n"), pages: doc.numPages, read: n};
  } finally { try { doc.destroy(); } catch(e) {} }
}

function importSheet(courseId, file){
  // tapping away keeps a syllabus being read (or read and waiting to be checked); Cancel or Add clears it. A file handed in starts fresh.
  const KK = "syllabus:" + (courseId || "");
  if (file) sheetDrop(KK); else if (sheetResume(KK)) return;
  openSheet(`<form class="sheet">${head("Import a Syllabus")}
    <div class="sheet-body" id="impBody">
      <div class="drop" id="impDrop">
        <p style="margin:0 0 10px"><strong>Choose your syllabus as a PDF or Word file.</strong><br><span class="mini">The course details and dated assignments, exams, quizzes, labs, projects and readings are pulled out for you to review.</span></p>
        <button type="button" class="btn primary" id="impPick">Choose a File</button>
        <input type="file" id="impFile" accept=".pdf,.docx,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain,image/*" class="sr" tabindex="-1">
      </div>
      ${aiReady() ? `<label class="mi-check ai-toggle"><input type="checkbox" id="impAI" checked> ${AI_ICON}<span><b>Read with AI</b><span class="mini" style="display:block">Smarter at dates, weights and class times, and reads scanned PDFs and photos. Uses ${esc(aiModelName(aiCfg().provider, aiCfg().model))}; turn off to read it only on this device.</span></span></label>` : inPreview() ? "" : `<p class="mini" style="margin:0">${AI_ICON} Want smarter reading that also handles scanned PDFs? <button type="button" class="link-btn" data-act="ai-setup">Turn on AI Features</button></p>`}
      <details id="impPaste"><summary>Or Paste the Text Instead</summary>
        <textarea id="impText" style="min-height:150px;margin-top:8px" placeholder="Paste the syllabus or just its schedule…" data-noenter></textarea>
        <button type="button" class="btn small" id="impRead" style="margin-top:8px">Read Pasted Text</button>
      </details>
      <p class="status-msg" id="impStatus" style="margin:0" aria-live="polite"></p>
      <div id="impResult"></div>
    </div>
    <div class="sheet-foot"><span class="spacer"></span><button type="button" class="btn" data-act="close">Cancel</button><button type="button" class="btn primary" id="impAdd" hidden>Add</button></div>
  </form>`);
  // queries stay inside this sheet, so a read that finishes while it's set aside fills in the right one
  const root = dlg.querySelector(".sheet"), $ = q => root.querySelector(q);
  const status = $("#impStatus"), fileIn = $("#impFile");
  let result = null, srcFile = null, reading = 0, dropped = false, ac = null;
  sheetKeep(KK, {name: "Import a Syllabus", busy: () => aiBusy || reading > 0, dirty: () => !!result || !!$("#impText").value.trim(),
    drop: () => { dropped = true; if (ac) { try { ac.abort(); } catch (e) {} } }});
  const finish = () => {
    if (dropped) return;
    if (result) sheetReady(KK, null, "Your syllabus has been read. Check what was found, then add it.");
    else if (sheetKept(KK) && status.textContent) toast("Couldn't read that syllabus. Open Import a Syllabus again to see why.", null, {label: "Open", fn: () => sheetResume(KK)}, {error: true});
  };
  function readFile(f){ reading++; result = null; return readFile0(f).finally(() => { reading--; finish(); }); }
  if (file) setTimeout(() => readFile(file), 0);
  $("#impPick").addEventListener("click", () => fileIn.click());
  fileIn.addEventListener("change", () => { const f = fileIn.files && fileIn.files[0]; fileIn.value = ""; if (f) readFile(f); });
  const drop = $("#impDrop");
  ["dragover", "dragenter"].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.add("over"); }));
  ["dragleave", "drop"].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.remove("over"); }));
  drop.addEventListener("drop", e => { const f = e.dataTransfer && e.dataTransfer.files[0]; if (f) readFile(f); });
  const useAI = () => { const b = $("#impAI"); return !!(b && b.checked && aiReady()); };
  $("#impRead").addEventListener("click", async () => {
    const t = $("#impText").value.trim();
    if (t.length < 20) { status.textContent = "Paste a bit more of the syllabus first."; return; }
    if (useAI()) { srcFile = null; result = null; await aiShow([{text: "Syllabus text:\n\n" + t}], t, "pasted text"); finish(); return; }
    show(t, "pasted text");
  });
  let aiBusy = false, aiFail = null;
  // Read on this device after the AI failed: what happened, in one sentence, and that it was read here instead
  const fellBack = e => e && e.code === "offline" ? "Couldn't reach the AI, so this was read on this device. "
    : `${String((e && e.code && e.message) || "The AI couldn't read it.").split(/(?<=\.)\s/)[0]} So this was read on this device instead. `;
  async function aiShow(parts, text, from){
    if (aiBusy) return true;
    aiBusy = true; $("#impResult").innerHTML = ""; $("#impAdd").hidden = true;
    status.innerHTML = `<span class="ai-spin" aria-hidden="true"></span> ${esc(aiModelName(aiCfg().provider, aiCfg().model))} is reading ${esc(from)}. This usually takes 10 to 40 seconds…`;
    ac = typeof AbortController === "function" ? new AbortController() : null;
    try {
      const r = await aiReadSyllabus(parts, m => { status.textContent = m; }, ac ? ac.signal : undefined);
      if (r.truncated && !dropped) await fillCut(r, text);
      aiBusy = false; if (dropped) return true; show(text, from, r); return true;
    }
    catch(e) {
      aiBusy = false; if (dropped || (e && e.code === "cancelled")) return true;
      console.warn(e);
      const why = e.code ? e.message : "The AI couldn't read it.";
      aiFail = e;
      if (text) { show(text, from, null, fellBack(e)); return true; }
      status.textContent = why; return false;
    }
  }

  // The AI's answer was cut off: say from when items may be missing, and add the later ones this device can read
  async function fillCut(r, text){
    let t = text;
    if (!t && srcFile && (/\.pdf$/i.test(srcFile.name) || srcFile.type === "application/pdf")) {
      status.textContent = "Checking the end of the PDF on this device…";
      try { t = (await pdfText(await srcFile.arrayBuffer())).text; } catch (e) { t = ""; }
    }
    let f = {last: "", added: []};
    try { f = SY.fillCut(r, t ? SY.parse(t, todayISO()) : null); } catch (e) { console.warn(e); }
    if (f.added.length) r.items = r.items.concat(f.added).sort((a, b) => (a.due || "9999") < (b.due || "9999") ? -1 : (a.due || "9999") > (b.due || "9999") ? 1 : 0);
    const n = f.added.length;
    r.gateNote = [r.gateNote, (f.last ? `The AI ran out of room, so items after ${fmtDate(f.last)} may be missing.` : "The AI ran out of room, so some items may be missing.") +
      (n ? ` ${n} later item${n === 1 ? " was" : "s were"} found on this device and added; check ${n === 1 ? "it" : "them"}.` : t ? "" : " Check the end of the syllabus yourself.")].filter(Boolean).join(" ");
  }

  async function readFile0(f){
    $("#impResult").innerHTML = ""; $("#impAdd").hidden = true;
    try {
      srcFile = null; let aiNote = "";
      if (f.size > 60 * 1024 * 1024) { status.textContent = "That file is too big to read here (over 60 MB)."; return; }
      if (/\.txt$/i.test(f.name) || f.type === "text/plain") { const t = (await f.text()).slice(0, 2e6); if (useAI()) { await aiShow([{text: "Syllabus text:\n\n" + t}], t, f.name); return; } show(t, f.name); return; }
      if (/\.docx$/i.test(f.name) || f.type === "application/vnd.openxmlformats-officedocument.wordprocessingml.document") {
        status.textContent = "Opening the Word file…";
        const t = (await docxText(await f.arrayBuffer())).slice(0, 2e6);
        if (t.replace(/\s/g, "").length < 150) { status.textContent = "Couldn't find much text in that Word file. Save it as a PDF and try again, or paste the text instead."; $("#impPaste").open = true; return; }
        srcFile = f;
        if (useAI()) { await aiShow([{text: "Syllabus text:\n\n" + t}], t, f.name); return; }
        show(t, f.name); return;
      }
      const isImg = /^image\//.test(f.type) || /\.(png|jpe?g|webp|heic|heif)$/i.test(f.name);
      if (isImg && useAI()) {
        if (f.size > AI_LIMIT_BYTES) { status.textContent = "That photo is too large. Try a smaller one."; return; }
        const src = await aiSourceFromFile(f); await aiShow([src.part], "", f.name); return;
      }
      if (!/\.pdf$/i.test(f.name) && f.type !== "application/pdf") { status.textContent = isImg ? "Photos of a syllabus can only be read with AI Features on. Choose a PDF, or paste the text instead." : /\.doc$/i.test(f.name) ? "Older Word files (.doc) can't be read here. Save it as .docx or PDF, or paste the text instead." : "That file isn't a PDF or Word file. Choose one of those, or paste the text instead."; return; }
      if (useAI() && f.size <= AI_LIMIT_BYTES) {
        srcFile = f;
        if (await aiShow([{inline_data: {mime_type: "application/pdf", data: bytesToB64(new Uint8Array(await f.arrayBuffer()))}}], "", f.name)) return;
        srcFile = null;
        aiNote = fellBack(aiFail);
        status.textContent = aiNote; await sleep(600);
      }
      if (f.size > 25 * 1024 * 1024) { status.textContent = "That PDF is larger than 25 MB. Try exporting a smaller copy, or paste the text instead."; return; }
      status.textContent = "Opening the PDF…";
      const r = await pdfText(await f.arrayBuffer(), (p, n) => { status.textContent = `Reading page ${p} of ${n}…`; });
      if (r.text.replace(/\s/g, "").length < 150) {
        status.textContent = "This PDF has almost no selectable text, so it's probably a scanned image. Try a text-based copy of the syllabus, or paste the text instead.";
        $("#impPaste").open = true; return;
      }
      srcFile = f;
      show(r.text, f.name + (r.pages > r.read ? ` (first ${r.read} of ${r.pages} pages)` : ""), null, aiNote);
    } catch(e) {
      console.warn(e);
      status.textContent = /password/i.test(String(e && e.message)) ? "This PDF is password-protected. Remove the password or paste the text instead."
        : /load|import|fetch/i.test(String(e && e.message)) ? "Couldn't load the PDF reader. Reload the page and try again, or paste the text instead."
        : "Couldn't read that PDF. Try another copy, or paste the text instead.";
    }
  }

  function show(text, from, pre, lead){
    const r = pre || SY.parse(text, todayISO());
    if (!r.rules && text) r.rules = SY.gradeRules(text);
    if (!r.curveHint && text) r.curveHint = SY.curveHint(text);
    // what the syllabus says about time: credits, hours a week, hours per assignment (estimates for the course use it)
    if (!r.workload && text && typeof parseWorkload === "function") r.workload = parseWorkload(text);
    result = r;
    const cs = coursesArr();
    const norm = s => String(s || "").toLowerCase().replace(/[^a-z0-9]/g, "");
    const byText = cs.find(c => (r.course.code && norm(c.code) === norm(r.course.code)) || (r.course.name && norm(c.name) === norm(r.course.name)));
    // Opened from a course page, but the syllabus names a different course code: don't pour it into this course
    const here = courseId ? courseOf(courseId) : null;
    const clash = !!(here && r.course.code && here.code && norm(here.code) !== norm(r.course.code));
    const match = clash ? byText : (here || byText);
    // "HW 3" and "Homework 3" are the same task; a numbered one is the same whatever its date
    const nt = SY.normTitle;
    const existingKeys = new Set();
    tasksArr().forEach(t => { existingKeys.add(nt(t.title) + "|" + t.due + "|" + t.courseId); if (/\d/.test(t.title)) existingKeys.add(nt(t.title) + "|#|" + t.courseId); });
    // a breakdown line with no date is the course's item of that name, whatever its date
    // A task you named your own way is the same one too: "Quiz 5" is your "Psych Quiz 5 (Ch. 12-13)" (same kind and number), and an
    // exam or quiz is the one of that type already on that day ("Final Exam" and "Psych Final (online)" on Dec 16)
    const kindNo = s => { const m = String(s || "").toLowerCase().match(/\b(quiz|exam|midterm|test|lab|homework|hw|problem set|assignment|essay|paper|project|reading response|response)\s*#?\s*(\d+)\b/); return m ? m[1].replace(/^hw$/, "homework") + " " + Number(m[2]) : ""; };
    const sameOne = (i, cid) => allTasks().some(t => t.courseId === cid && !t.prepFor && t.type === i.type && ((kindNo(i.title) && kindNo(t.title) === kindNo(i.title)) || (!!i.due && t.due === i.due && /^(Exam|Quiz)$/.test(i.type))));
    const isDup = (i, cid) => !!cid && cid !== "new" && ((i.ph && allTasks().some(t => t.courseId === cid && nt(t.title) === nt(i.title))) ||existingKeys.has(nt(i.title) + "|" + i.due + "|" + cid) || (/\d/.test(i.title) && existingKeys.has(nt(i.title) + "|#|" + cid)) || sameOne(i, cid));
    const dated = r.items.filter(i => i.due).length;
    status.textContent = (lead || "") + (r.ai ? "Read by AI. " : "") + (r.gateNote ? r.gateNote + " " : "") + (r.items.length ? `Found ${r.items.length} item${r.items.length === 1 ? "" : "s"} in ${from}${dated < r.items.length ? `, ${r.items.length - dated} without a date` : ""}.${r.weightsFound ? (wN => wN < r.items.length ? ` Grade weights were found for ${wN} of ${r.items.length} items.` : " Grade weights were taken from the grading breakdown.")(r.items.filter(i => i.weight != null).length) : ""} Check them over, then add.` : `No dated assignments or exams were found in ${from}. You can still create the course, then add tasks yourself.`);
    const c = r.course;
    const flag = i => i.ph ? "From the grading breakdown, with no date in the syllabus. Add the date when you know it" : i.source === "cut" ? "Found on this device after the AI ran out of room, so check it" : i.source === "ai-low" ? (i.due ? "The AI worked out this date, so double-check it" : "No date found") : i.source === "week" ? "Date estimated from the week number" : i.source === "session" ? "Date estimated from the class number" : i.source === "context" ? "Date taken from the schedule entry above" : !i.due ? "No date found" : "";
    const typeSel = (i, n) => `<select data-f="type" data-n="${n}" aria-label="Type">${TYPES.map(x => `<option ${x === i.type ? "selected" : ""}>${x}</option>`).join("")}</select>`;
    const today = todayISO(), past = i => !!i.due && i.due < today;
    const rowOf = (i, n, cid) => {
      const dup = isDup(i, cid);
      const checked = (i.due || i.ph) && !dup && !past(i);
      const f = dup ? "Already in your planner" : flag(i);
      return `<li class="imp-row ${checked ? "" : "off"}"><input type="checkbox" data-n="${n}" ${checked ? "checked" : ""} aria-label="Include ${esc(i.title)}">
        <div class="imp-fields"><input type="text" data-f="title" data-n="${n}" value="${esc(i.title)}" aria-label="Title">
          <div class="imp-sub">${typeSel(i, n)}<input type="date" data-f="due" data-n="${n}" value="${esc(i.due)}" aria-label="Due date"><input type="time" data-f="time" data-n="${n}" value="${esc(i.time)}" aria-label="Due time"><label class="imp-w"><input type="number" data-f="weight" data-n="${n}" min="0" max="100" step="0.5" value="${i.weight != null ? esc(i.weight) : ""}" placeholder="—" aria-label="Grade weight, percent"><span>% of grade</span></label></div>
          ${f ? `<span class="imp-flag ${dup ? "" : "warn"}">${esc(f)}</span>` : ""}
          ${window.SBBREAK && i.due && !dup && SBBREAK.big(i) ? `<label class="imp-bd"><input type="checkbox" data-bd="${n}" ${i.bd ? "checked" : ""}> Break down into milestones</label>` : ""}
          <span class="imp-src" title="${esc(i.note)}">${esc(i.note.replace(/\t/g, "  "))}</span></div></li>`;
    };
    const idx = r.items.map((it, n) => n);
    const undated = idx.filter(n => !r.items[n].due), gone = idx.filter(n => past(r.items[n]));
    const rowsFor = cid => `<ul class="imp-list">${idx.filter(n => r.items[n].due && !past(r.items[n])).map(n => rowOf(r.items[n], n, cid)).join("")}</ul>` + (gone.length ? `<details class="imp-group"><summary>Already Past (${gone.length})</summary><p class="mini" style="margin:0 0 8px">These dates have passed, so they're left out. Tick any you want in your planner, for example to add a mark. They're added as done.</p><ul class="imp-list">${gone.map(n => rowOf(r.items[n], n, cid)).join("")}</ul></details>` : "") + (undated.length ? `<details class="imp-group"${undated.some(n => r.items[n].ph) ? " open" : ""}><summary>No Date Found (${undated.length})</summary><p class="mini" style="margin:0 0 8px">These were mentioned without a date. Check any you want and add the date yourself.</p><ul class="imp-list">${undated.map(n => rowOf(r.items[n], n, cid)).join("")}</ul></details>` : "");
    const rows = rowsFor(match ? match.id : "new");
    $("#impDrop").hidden = true; $("#impPaste").hidden = true; $$(".ai-toggle", root).forEach(x => { x.hidden = true; });
    $("#impResult").innerHTML = `
      <p style="margin:0"><button type="button" class="link-btn" id="impAgain">${from === "pasted text" ? "Paste Different Text" : "Choose a Different File"}</button></p>
      <fieldset class="imp-course"><legend>Course</legend>
        <label class="f">Add To<select id="impTarget"><option value="new">A new course</option>${cs.map(x => `<option value="${esc(x.id)}" ${match && match.id === x.id ? "selected" : ""}>${esc(x.name)}</option>`).join("")}</select></label>
        ${clash ? `<p class="mini" style="margin:0">This syllabus looks like <b>${esc(r.course.code)}</b>, not ${esc(courseLabel(here))}, so it isn't added to ${esc(courseLabel(here))} unless you pick it above.</p>` : ""}
        <div id="impNew" class="imp-grid">
          <label class="f"><span class="lh">Course Name ${REQ}</span><input type="text" id="icName" value="${esc(c.name)}" placeholder="Course Name"></label>
          <label class="f">Code<input type="text" id="icCode" value="${esc(c.code)}"></label>
          <label class="f">Instructor<input type="text" id="icInstr" value="${esc(c.instructor)}"></label>
          <label class="f">Meets<input type="text" id="icSched" value="${esc(c.schedule)}"></label>
          <label class="f">Room<input type="text" id="icRoom" value="${esc(c.room)}"></label>
          <label class="f">Office Hours<input type="text" id="icOffice" value="${esc(c.office)}"></label>
          ${c.links.length ? `<p class="mini" style="grid-column:1/-1;margin:0">Links found: ${c.links.map(l => esc(l.label)).join(", ")}</p>` : ""}
        </div>
        <label class="mi-check" id="impFillWrap"><input type="checkbox" id="impFill" checked> Fill in missing course details from the syllabus</label>
        ${srcFile && caps.assets ? `<label class="mi-check"><input type="checkbox" id="impSave" checked> Save the PDF in the course's Syllabus folder</label>` : ""}
        ${r.rules && window.SBGRADES && SBGRADES.rulesText ? `<label class="mi-check imp-rules"><input type="checkbox" id="impRules" checked><span><b>Grading rules found:</b> ${esc(SBGRADES.rulesText(r.rules))}. <span class="mini">Count them in this course's grade. You can change them later in Grade Settings.</span></span></label>` : ""}
      </fieldset>
      ${r.items.length ? `<div class="imp-head"><strong>Tasks</strong><span class="spacer"></span><button type="button" class="link-btn" id="impAll">Select All</button><button type="button" class="link-btn" id="impNone">Select None</button></div><p class="mini imp-wsum" id="impWSum" role="status"></p>${(r.splits || []).filter(x => x.n >= 1).map(x => `<p class="mini imp-split">${esc(`${x.label} ${x.pct}%: ${x.n} found, so each is set to ${x.each}%. If there are more, change the weights to match.`)}</p>`).join("")}<div id="impLists">${rows}</div>` : ""}`;
    $("#impAgain").addEventListener("click", () => { result = null; $("#impResult").innerHTML = ""; $("#impAdd").hidden = true; status.textContent = ""; $("#impDrop").hidden = false; $("#impPaste").hidden = false; $$(".ai-toggle", root).forEach(x => { x.hidden = false; }); if (from === "pasted text") { $("#impPaste").open = true; $("#impText").focus(); } });

    const target = $("#impTarget");
    const syncTarget = () => { const isNew = target.value === "new"; $("#impNew").hidden = !isNew; $("#impFillWrap").hidden = isNew; updateAdd(); };
    const list = $("#impLists");
    // A different course has different tasks already: redo the "Already in your planner" marks, keeping the other ticks
    let shownFor = match ? match.id : "new";
    target.addEventListener("change", () => {
      if (list && target.value !== shownFor) {
        const was = shownFor, ticks = {}, open = $$("details", list).map(d => d.open);
        $$("input[type=checkbox][data-n]", list).forEach(b => { ticks[b.dataset.n] = b.checked; });
        list.innerHTML = rowsFor(shownFor = target.value);
        $$("details", list).forEach((d, k) => { d.open = !!open[k]; });
        $$("input[type=checkbox][data-n]", list).forEach(b => {
          const i = r.items[Number(b.dataset.n)];
          if (isDup(i, was) !== isDup(i, shownFor) || !(b.dataset.n in ticks)) return;
          b.checked = ticks[b.dataset.n]; b.closest("li").classList.toggle("off", !b.checked);
        });
      }
      syncTarget();
    });
    if (list) {
      list.addEventListener("change", e => {
        const n = e.target.dataset.n; if (n == null) return;
        const it = r.items[Number(n)];
        if (e.target.type === "checkbox") e.target.closest("li").classList.toggle("off", !e.target.checked);
        else if (e.target.dataset.f) it[e.target.dataset.f] = e.target.value;
        updateAdd();
      });
      list.addEventListener("input", e => { const n = e.target.dataset.n; if (n != null && e.target.dataset.f === "title") r.items[Number(n)].title = e.target.value; });
      list.addEventListener("change", e => { const n = e.target.dataset.bd; if (n != null) r.items[Number(n)].bd = e.target.checked; });
      $("#impAll").addEventListener("click", () => { $$("input[type=checkbox][data-n]", list).forEach(b => { b.checked = true; b.closest("li").classList.remove("off"); }); updateAdd(); });
      $("#impNone").addEventListener("click", () => { $$("input[type=checkbox][data-n]", list).forEach(b => { b.checked = false; b.closest("li").classList.add("off"); }); updateAdd(); });
    }
    syncTarget();
  }
  function aiMeetings(schedSame, officeSame, room){
    const ms = result && result.ai && result.course.meetings || [];
    if (!ms.length || !schedSame) return null;
    const out = ms.filter(m => officeSame || m.kind !== "Office Hours").map(m => Object.assign({}, m, {id: uid(), where: m.where || (m.kind !== "Office Hours" ? room || "" : "")}));
    return out.length ? out : null;
  }
  function picked(){ const list = $("#impLists"); return list ? $$("input[type=checkbox][data-n]:checked", list).map(b => result.items[Number(b.dataset.n)]) : []; }
  // The grade weights of what's ticked, so a misread breakdown stands out
  function weightSum(){
    const el = $("#impWSum"); if (!el) return;
    const ws = picked().map(i => Number(i.weight)).filter(v => isNum(v) && v > 0), sum = Math.round(ws.reduce((a, v) => a + v, 0) * 10) / 10;
    el.classList.toggle("imp-over", sum > 100.5);
    el.textContent = !ws.length ? "" : sum > 100.5 ? `Grade weights add up to ${sum}%, more than 100%. Check them against the grading breakdown.` : `Grade weights add up to ${sum}%.`;
  }
  function updateAdd(){
    const btn = $("#impAdd"); if (!result) return;
    weightSum();
    const n = picked().length, isNew = $("#impTarget").value === "new";
    btn.hidden = false;
    btn.textContent = isNew ? (n ? `Add Course and ${n} Task${n === 1 ? "" : "s"}` : "Add Course") : `Add ${n} Task${n === 1 ? "" : "s"}`;
    btn.disabled = !isNew && !n;
  }
  $("#impAdd").addEventListener("click", () => {
    if (!result) return;
    const changes = [];
    let cid = $("#impTarget").value;
    const rules = result.rules && $("#impRules") && $("#impRules").checked ? result.rules : null;
    const val = id => $("#" + id).value.trim();
    if (cid === "new") {
      const name = val("icName") || val("icCode");
      if (!name) { toast("Give the course a name first"); $("#icName").focus(); return; }
      const used = coursesArr().map(x => x.color);
      const nc = {id: uid(), created: Date.now(), name, code: val("icCode"), instructor: val("icInstr"), schedule: val("icSched"), room: val("icRoom"), office: val("icOffice"), meetings: aiMeetings(val("icSched") === result.course.schedule, val("icOffice") === result.course.office, val("icRoom")) || parseMeetings(val("icSched"), "Lecture", val("icRoom")).concat(parseMeetings(val("icOffice"), "Office Hours")),
        color: COLORS.find(x => !used.includes(x)) || COLORS[used.length % COLORS.length], notes: "", links: result.course.links.slice(0, 8)};
      if (rules) nc.grading = {rules};
      if (result.workload && Object.keys(result.workload).length) nc.workload = Object.assign({src: "syllabus"}, result.workload);
      cid = nc.id;
      changes.push({kind:"course", id: nc.id, after: nc});
    } else if ($("#impFill").checked) {
      const ex = clone(state.courses[cid]), c = result.course;
      let changed = false;
      [["instructor","instructor"],["schedule","schedule"],["room","room"],["office","office"],["code","code"]].forEach(([k, s]) => { if (!ex[k] && c[s]) { ex[k] = c[s]; changed = true; } });
      if (!ex.workload && result.workload && Object.keys(result.workload).length) { ex.workload = Object.assign({src: "syllabus"}, result.workload); changed = true; }
      if (!(ex.meetings || []).length) { const ms = aiMeetings(true, true, ex.room || c.room) || parseMeetings(c.schedule, "Lecture", ex.room || c.room).concat(parseMeetings(c.office, "Office Hours")); if (ms.length) { ex.meetings = ms; changed = true; } }
      const have = new Set((ex.links || []).map(l => l.url));
      const add = c.links.filter(l => !have.has(l.url));
      if (add.length) { ex.links = (ex.links || []).concat(add).slice(0, 12); changed = true; }
      if (changed) changes.push({kind:"course", id: cid, after: ex});
    }
    // Rules found in the syllabus join the course's own; ones the student set stay
    if (rules && state.courses[cid]) {
      let ch = changes.find(x => x.kind === "course" && x.id === cid);
      if (!ch) { ch = {kind: "course", id: cid, after: clone(state.courses[cid])}; changes.push(ch); }
      const g = ch.after.grading = Object.assign({}, ch.after.grading || {}), old = g.rules || {}, od = Array.isArray(old.drops) ? old.drops : [], ob = old.bonus;
      const mine = d => d && d.src !== "syllabus";
      const drops = od.filter(d => mine(d) || !rules.drops.some(x => x.cat === d.cat)).concat(rules.drops.filter(x => !od.some(d => mine(d) && d.cat === x.cat)));
      const bonus = ob && mine(ob) && Number(ob.pts) > 0 ? ob : rules.bonus ? Object.assign({}, rules.bonus, {got: ob ? Number(ob.got) || 0 : 0}) : ob || null;
      g.rules = {drops, bonus};
    }
    // a syllabus that says the course is curved: Grade Settings shows the sentence, and the student sets the curve
    if (result.curveHint && (state.courses[cid] || changes.some(x => x.kind === "course" && x.id === cid))) {
      let ch = changes.find(x => x.kind === "course" && x.id === cid);
      if (!ch) { ch = {kind: "course", id: cid, after: clone(state.courses[cid])}; changes.push(ch); }
      const g = ch.after.grading = Object.assign({}, ch.after.grading || {});
      if (!g.curve) g.curveHint = result.curveHint;
    }
    // The breakdown by type ("Quizzes 20%"), kept on the course for Grade Settings to offer as category weights
    const sylCats = window.SBGRADES && SBGRADES.catsFrom ? SBGRADES.catsFrom(result.byType) : null;
    if (sylCats && (state.courses[cid] || changes.some(x => x.kind === "course" && x.id === cid))) {
      let ch = changes.find(x => x.kind === "course" && x.id === cid);
      if (!ch) { ch = {kind: "course", id: cid, after: clone(state.courses[cid])}; changes.push(ch); }
      ch.after.grading = Object.assign({}, ch.after.grading || {}, {sylCats});
    }
    let order = nextOrder("todo");
    picked().forEach(i => {
      const title = String(i.title || "").trim(); if (!title) return;
      const due = isDate(i.due) ? i.due : "";
      let start = i.start && isDate(i.start) ? i.start : due ? addDays(due, -(SPAN[i.type] ?? 3)) : todayISO();
      if (due && start > due) start = due;
      const gone = !!due && due < todayISO();
      let t = normTask({id: uid(), created: Date.now(), order, title, type: TYPES.includes(i.type) ? i.type : "Other", due, time: i.time || "", start, courseId: cid,
        status: gone ? "done" : "todo", pct: gone ? 100 : 0, priority: i.type === "Exam" ? "high" : "med", weight: isNum(i.weight) && Number(i.weight) > 0 ? Number(i.weight) : null, location: i.location || "", reading: i.reading || "", hours: !MILESTONE(i.type) && isNum(i.hours) && Number(i.hours) > 0 ? Number(i.hours) : null, notes: "From syllabus: " + String(i.note || "").replace(/\t+/g, " | ")});
      order += 10;
      let kids = [];
      if (i.bd && window.SBBREAK) { const x = SBBREAK.expandNew(t); if (x) { t = x.parent; kids = x.kids; } }
      changes.push({kind:"task", id: t.id, after: t});
      kids.forEach(k => changes.push({kind:"task", id: k.id, after: k}));
    });
    const nTasks = changes.filter(c => c.kind === "task").length;
    const saveIt = srcFile && $("#impSave") && $("#impSave").checked;
    dlg.close();
    ui.tab = "courses"; ui.courseId = cid;
    applyChanges(changes, nTasks ? `Added ${nTasks} task${nTasks === 1 ? "" : "s"} from the syllabus` : "Course added");
    if (saveIt) { const f = srcFile; setTimeout(() => uploadFiles([f], {courseId: cid, folderId: "syllabus", quiet: true}), 1500); }
  });
}

