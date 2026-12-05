/* ===== module: 40-onboarding.js ===== */
/* First-run onboarding */
(() => {
  const KEY = "sb:onboarded", QKEY = "studyboard:quoteDay";
  const acctKey = () => sbUser && sbUser.id ? KEY + ":" + sbUser.id : "";
  const newAccount = () => { try { const t = Date.parse((sbUser && sbUser.created_at) || ""); return t > 0 && Date.now() - t < 2 * 86400000; } catch (e) { return false; } };
  // The setup record, in the synced settings (settings.setup) like the area of study and the other account-wide choices, so it
  // follows the account to each device and the first setup can be measured later (nothing is sent anywhere just for this).
  // Only an account that saw this first run gets one (firstRunAt), so students who set up before it are left as they were.
  //   firstRunAt: the first run opened. firstRunDoneAt: it was finished, skipped or closed, so it doesn't come back on another device.
  //   readyAt: the first time there's 1+ course and 3+ real deadlines (not study sessions). planAt: Today's Plan first shown with their work in it.
  const setupGet = () => { const s = state.settings && state.settings.setup; return s && typeof s === "object" ? s : {}; };
  const setupSet = patch => { state.settings = Object.assign({}, state.settings, {setup: Object.assign({}, setupGet(), patch)}); saveSettings(); };
  const isDone = () => { try { if (setupGet().firstRunDoneAt) return true; const a = acctKey(); if (a && localStorage.getItem(a)) return true; if (a && newAccount()) return false; return !!localStorage.getItem(KEY); } catch (e) { return true; } };
  // The time is kept too, so the Board's semester card waits a few days after the welcome setup.
  // fromRun false: work was already there and the first run never showed, so nothing is added to the synced settings
  const markDone = fromRun => { try { if (fromRun !== false && mode === "first" && setupGet().firstRunAt && !setupGet().firstRunDoneAt) setupSet({firstRunDoneAt: Date.now()}); localStorage.setItem(KEY, "1"); const a = acctKey(); if (a) localStorage.setItem(a, "1"); if (!extra()) localStorage.setItem(KEY + ":at", String(Date.now())); if (mode === "first" && !localStorage.getItem(KEY + ":first")) localStorage.setItem(KEY + ":first", String(Date.now())); } catch (e) {} };
  const isEmpty = () => !Object.keys(state.courses || {}).length && !Object.keys(state.tasks || {}).length;
  // The tour is open, or still to come for this account
  window.SBOB = {pending: () => !!document.querySelector("dialog[open] .ob") || (!isDone() && isEmpty()), T: {plan: null}, setupAt: () => 0};

  // The Backups step: Google Drive or OneDrive on the website, or a folder where the browser allows it
  const cbk = () => window.SBCLOUD && SBCLOUD.backup;
  const cloudBkHere = () => !!cbk();
  const backupsHere = () => { try { return !DESK && !inPreview() && ((typeof FSB !== "undefined" && FSB.supported()) || cloudBkHere()); } catch (e) { return false; } };
  const bkOnText = () => { const B = cbk(); return B && B.on() ? `${B.name(B.provider())} › Studyboard › Backups` : FSB.status === "on" ? FSB.where : ""; };
  // First run is short and has one job: get real courses and deadlines in, then show the plan made from them.
  // Mochi's welcome comes before it, and the area step says hello, so there's no welcome step of its own.
  // The rest comes later, each at its own moment: study hours, theme, the AI and the app in A Few More Things (a card a day in);
  // reminders on a card once a deadline is first within 48 hours (and in A Few More Things); backups on a card about a week in;
  // Pro near the end of the free weeks (10-plan.js welcomeNotes) and in While Pro Is Free (97-getting-started.js). All of them
  // stay in Settings and in Replay Welcome Setup.
  const FIRST = ["area", "courses", "done"], MORE = ["hours", "theme", "reminders", "ai", "app", "done"], BACKUP = ["backups", "done"], THEME = ["theme", "done"];
  const ALL_STEPS = [
    {id: "welcome", title: "Welcome"},
    {id: "area", title: "Your Studies"},
    {id: "courses", title: "Your Courses and Deadlines"},
    {id: "theme", title: "Pick a Theme"},
    {id: "hours", title: "Study Hours"},
    {id: "reminders", title: "Reminders"},
    {id: "ai", title: "AI"},
    {id: "app", title: "Get the App"},
    {id: "backups", title: "Backups"},
    {id: "pro", title: "Two Free Weeks of Pro"},
    {id: "done", title: "Done"}
  ];
  let STEPS = ALL_STEPS, mode = "first";
  // "more" (the day-2 extras) and "backup" (asked on its own a few days in) are optional add-ons to the first run
  const extra = () => mode === "more" || mode === "backup" || mode === "theme";
  // The later "A Few More Things" card
  const MKEY = "sb:onboarded:more";
  const moreGet = () => { try { return JSON.parse(localStorage.getItem(MKEY) || "{}") || {}; } catch (e) { return {}; } };
  const moreSet = patch => { try { localStorage.setItem(MKEY, JSON.stringify(Object.assign(moreGet(), patch))); } catch (e) {} };
  const BKEY = "sb:onboarded:backup";
  const bkGet = () => { try { return JSON.parse(localStorage.getItem(BKEY) || "{}") || {}; } catch (e) { return {}; } };
  const bkSet = patch => { try { localStorage.setItem(BKEY, JSON.stringify(Object.assign(bkGet(), patch))); } catch (e) {} };
  // The reminders card (a deadline is first within 48 hours)
  const RKEY = "sb:onboarded:remind";
  const remGet = () => { try { return JSON.parse(localStorage.getItem(RKEY) || "{}") || {}; } catch (e) { return {}; } };
  const remSet = patch => { try { localStorage.setItem(RKEY, JSON.stringify(Object.assign(remGet(), patch))); } catch (e) {} };
  window.SBOB.setupAt = () => Number(moreGet().at) || 0;

  // A real deadline: dated work of the student's own, not a study session, a Break It Down step or an exam's study time
  const realDl = t => !!t && !!t.due && t.type !== "Study" && !t.breakdownOf && !t.prepFor;
  const deadlines = () => tasksArr().filter(realDl);
  const openDl = () => deadlines().filter(t => t.status !== "done");
  const noteEnd = () => { if (mode === "backup") bkSet({done: Date.now()}); else if (mode === "more") moreSet({done: Date.now()}); else if (!moreGet().at) moreSet({at: Date.now()}); };

  // Tour state (lives only while the tour is open)
  let step = 0, cheered = false, dir = 1, away = null, finishing = false, added = [], newColor = null, remindersOk = false, remindersMsg = "", deviceTab = null, hoursTimer = 0;
  // since: when this run started (what was added since then counts as found); skipped: Skip Setup was chosen; queue: syllabi still to read
  let since = 0, skipped = false, queue = [], cMsg = "";
  // lastCourse: the course the last deadline typed here went to, so the next one starts there
  let lastCourse = "";

  /* Icons */
  const svg = (d, extra = "") => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${extra}>${d}</svg>`;
  const IC = {
    board: svg('<rect x="3" y="4" width="5" height="16" rx="1.5"/><rect x="10" y="4" width="5" height="11" rx="1.5"/><rect x="17" y="4" width="4" height="7" rx="1.5"/>'),
    plan: svg('<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>'),
    tools: svg('<rect x="3" y="7" width="14" height="13" rx="2"/><path d="M7 4h12a2 2 0 0 1 2 2v11"/><path d="M7 12h6M7 15.5h4"/>'),
    courses: svg('<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 19V5M8 7h7"/>'),
    theme: svg('<path d="M12 3a9 9 0 1 0 0 18c1.1 0 1.8-.8 1.8-1.7 0-.5-.2-.9-.5-1.2-.3-.3-.5-.7-.5-1.2 0-.9.8-1.7 1.7-1.7H17a4 4 0 0 0 4-4C21 6.6 17 3 12 3z"/><circle cx="7.5" cy="11" r="1.2" fill="currentColor"/><circle cx="10" cy="7.2" r="1.2" fill="currentColor"/><circle cx="14.5" cy="7.2" r="1.2" fill="currentColor"/>'),
    clock: svg('<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 1.5M9 2.5h6"/>'),
    bell: svg('<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>'),
    ai: svg('<path d="M12 3l1.8 4.9a2 2 0 0 0 1.3 1.3L20 11l-4.9 1.8a2 2 0 0 0-1.3 1.3L12 19l-1.8-4.9a2 2 0 0 0-1.3-1.3L4 11l4.9-1.8a2 2 0 0 0 1.3-1.3z"/>'),
    phone: svg('<rect x="6.5" y="2.5" width="11" height="19" rx="2.5"/><path d="M10.5 18.5h3"/>'),
    party: svg('<path d="M4 20l4.5-12L16 15.5z"/><path d="M13 4.5c.6 1.2.4 2.6-.5 3.5M18.5 9.5c-1.2-.4-2.6 0-3.4 1M19 4l-.5 1.5M20.5 13.5l-1.5-.5M9.5 3.5l.5 1.5"/>'),
    check: svg('<path d="M5 12.5l4.5 4.5L19 7.5"/>', 'stroke-width="2.6"'),
    share: svg('<path d="M12 3v12M8 7l4-4 4 4"/><path d="M6 11H5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-1"/>'),
    plusSq: svg('<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M12 8.5v7M8.5 12h7"/>'),
    dots: svg('<circle cx="12" cy="5.5" r="1.3" fill="currentColor"/><circle cx="12" cy="12" r="1.3" fill="currentColor"/><circle cx="12" cy="18.5" r="1.3" fill="currentColor"/>'),
    folder: svg('<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M12 10v5M9.5 12.5L12 15l2.5-2.5"/>'),
    install: svg('<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M12 7.5v6M9.5 11l2.5 2.5 2.5-2.5M8 20.5h8"/>'),
    upload: svg('<path d="M12 15V4M8 8l4-4 4 4"/><path d="M4 15v4a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-4"/>')
  };
  // Where backups go
  const BK_LOGO = {
    gdrive: BRAND_LOGO.gdrive,
    onedrive: BRAND_LOGO.onedrive,
    other: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7.5A1.5 1.5 0 0 1 4.5 6H9l2 2h8.5A1.5 1.5 0 0 1 21 9.5v8a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 17.5z"/></svg>'
  };
  const hero = (ic, cls = "") => `<div class="ob-hero ${cls}" aria-hidden="true">${ic}</div>`;

  /* Device detection for install tips */
  const UA = navigator.userAgent || "";
  const isIOS = () => /iPhone|iPad|iPod/.test(UA) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const isAndroid = () => /Android/i.test(UA);
  const standalone = () => !!(window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) || navigator.standalone === true;
  const deviceKind = () => isIOS() ? "iphone" : isAndroid() ? "android" : "computer";
  const isWindows = () => /Windows/i.test(UA), isMac = () => /Macintosh|Mac OS X/i.test(UA) && !isIOS();
  // On a computer the real apps come first
  const MS_STORE = "https://apps.microsoft.com/detail/9N8PHL54N3SN", MAC_DL = DESK_DL;
  const ext = (href, label) => `<a href="${href}" target="_blank" rel="noopener noreferrer">${label}</a>`;

  /* Steps */
  function welcomeStep(){
    return `<div class="ob-logo" aria-hidden="true"></div>
      <h2 class="ob-h" id="obH" tabindex="-1">Welcome to Studyboard</h2>
      <p class="ob-lead">Your courses, deadlines and study time in one calm place. Setting up takes about a minute, and you can skip anything.</p>
      <ul class="ob-points">
        <li><span class="ob-pi">${IC.board}</span><span><b>Every Deadline in One Place</b><span>See assignments, exams and labs for all your courses on a board, a timeline and a weekly schedule.</span></span></li>
        <li><span class="ob-pi">${IC.plan}</span><span><b>A Plan for Today</b><span>Today's Plan picks what to do next and fits your work into the hours you have.</span></span></li>
        <li><span class="ob-pi">${IC.tools}</span><span><b>Study Tools Built In</b><span>Notes, files, flashcards and a focus timer. It all works offline too.</span></span></li>
      </ul>
      `;
  }

  function areaStep(){
    const a = SBAREA.get() || {id: "", text: ""};
    // First run: this is also the hello, so it says what Studyboard is for
    const hello = STEPS[0] && STEPS[0].id === "area";
    return `${hero(IC.courses)}
      <h2 class="ob-h" id="obH" tabindex="-1">${hello ? "Welcome! What Do You Study?" : "What Do You Study?"}</h2>
      <p class="ob-lead">${hello ? "Studyboard turns your real courses and deadlines into a plan for each day. Pick your area so it can suit task types, typical hours and its AI helpers to it." : "Pick your area so Studyboard can tailor task types, example tasks, typical hours and its AI helpers to it. Change it any time in Settings."}</p>
      ${SBAREA.chips((a.text || "").trim() ? "" : a.id, "data-ob-area", a.text || "", "obAreaText")}`;
  }

  const mineTask = t => t && !t.breakdownOf && !t.prepFor;
  const foundHere = () => tasksArr().filter(t => mineTask(t) && (Number(t.created) || 0) >= since);
  const datesFor = id => tasksArr().filter(t => mineTask(t) && t.courseId === id && t.due).length;
  function coursesStep(){
    const cs = coursesArr(), aiOk = (() => { try { return !!aiReady(); } catch (e) { return false; } })();
    const list = cs.length ? `<ul class="ob-clist" aria-label="Your courses">${cs.map(c => { const d = datesFor(c.id); return `<li style="--c:${esc(c.color || "#8A94A6")}"><span class="ob-cdot" aria-hidden="true"></span><span class="ob-cname">${c.code ? `<b>${esc(c.code)}</b>` : ""}${c.name && c.name !== c.code ? `${c.code ? " " : ""}${esc(c.name)}` : ""}</span>${d ? `<span class="ob-cn mini">${d} date${d === 1 ? "" : "s"}</span>` : ""}${added.includes(c.id) ? `<button type="button" class="x-btn" data-ob="rm-course" data-id="${esc(c.id)}" aria-label="Remove ${esc(c.name)}">${CLOSE}</button>` : ""}</li>`; }).join("")}</ul>` : "";
    const nF = foundHere().length;
    const onL = (() => { try { return Object.values(window.SBLMS || {}).filter(L => L && L.P && typeof L.connected === "function" && L.connected()).map(L => L.P.name); } catch (e) { return []; } })();
    const tally = nF ? `<p class="ob-tally"><span><b>${nF} item${nF === 1 ? "" : "s"} found</b>, ${cs.length} course${cs.length === 1 ? "" : "s"}.</span>${window.SBSEM && SBSEM.review ? `<button type="button" class="link-btn" data-ob="check">Check Them</button>` : ""}</p>` : "";
    const wait = queue.length ? `<p class="ob-queue mini">${queue.length} more syllabus${queue.length === 1 ? " is" : "i are"} waiting. Next: ${esc(queue[0].name)} <button type="button" class="link-btn" data-ob="q-next">Read It Now</button></p>` : "";
    // Canvas and Brightspace lead (most students' schools use one), the one the school uses first when Studyboard knows it
    const known = lmsKnown(), LP = {canvas: ["cv", "Canvas", "Canvas"], brightspace: ["bs", "D2L", "Brightspace"]};
    const order = known === "brightspace" ? ["brightspace", "canvas"] : ["canvas", "brightspace"];
    const lmsBtn = id => { const [k, tag, name] = LP[id]; return `<button type="button" class="ob-lmsb${!known || known === id ? " main" : ""}" data-ob="lms-go" data-id="${id}"><span class="bs-plogo bs-l-${k}${tag.length > 3 ? " long" : ""}" aria-hidden="true">${tag}</span><span class="ob-alt-t"><b>Connect ${name}</b><span class="mini">Every course and due date, kept up to date</span></span></button>`; };
    const school = onL.length ? `<div class="ob-okbox">${IC.check}<span><b>${esc(onL.join(" and "))} Connected</b><span class="mini">Studyboard keeps your courses and due dates up to date. It only reads from your school's site.</span></span><button type="button" class="btn small" data-ob="lms">Connect Another</button></div>`
      : `<section class="ob-lms" aria-labelledby="obLmsH">
        <h3 class="ob-lms-h" id="obLmsH">${known ? `Your School Uses ${LP[known][2]}` : "Does Your School Use Canvas or Brightspace?"}</h3>
        <div class="ob-lms-pick">${order.map(lmsBtn).join("")}</div>
        <div class="ob-feed"><label class="lh" for="obFeed">Or Paste Your Calendar Link</label>
          <span class="ob-feedrow"><input type="url" id="obFeed" placeholder="https://…/feeds/calendars/user_….ics" autocomplete="off" spellcheck="false" inputmode="url" data-noenter><button type="button" class="btn" data-ob="feed">Add</button></span></div>
        <details class="ob-how"><summary>Where to Find Your Calendar Link</summary>
          <p><b>Canvas:</b> open Canvas in a web browser and click <b>Calendar</b> in the left menu. At the bottom of the right-hand column, click <b>Calendar Feed</b>, then copy the link. It ends in <b>.ics</b>.</p>
          <p><b>Brightspace:</b> open Brightspace in a web browser and open <b>Calendar</b> from your homepage, not from inside a course. Click <b>Subscribe</b>, pick <b>All Courses</b>, then copy the link.</p>
          <p class="mini">The phone apps don't show this link, so use a web browser. The link is private to you, so don't share it.</p>
        </details>
        <p class="ob-more-src mini">Blackboard, Moodle or another site? <button type="button" class="link-btn" data-ob="lms">See All School Sites</button></p>
      </section>`;
    const mine = foundHere().filter(realDl);
    const dlist = mine.length ? `<ul class="ob-dlist" aria-label="Deadlines added">${mine.slice(0, 6).map(t => `<li style="--c:${esc(colorOf(t.courseId))}"><span>${esc(t.title)}</span><em>${esc(relDue(t))}</em></li>`).join("")}${mine.length > 6 ? `<li class="ob-dmore"><span>And ${mine.length - 6} more</span></li>` : ""}</ul>` : "";
    return `${hero(IC.courses)}
      <h2 class="ob-h" id="obH" tabindex="-1">Your Courses and Deadlines</h2>
      <p class="ob-lead">Your plan is built from real due dates. Your school's site is the quickest way: every course and deadline at once, kept up to date.</p>
      ${school}
      <p class="ob-or" aria-hidden="true">or add them yourself</p>
      <div class="ob-src" id="obDrop">
        <span class="ob-alt-ic" aria-hidden="true">${IC.upload}</span>
        <span class="ob-alt-t"><b>Syllabus PDFs</b><span class="mini">One per course, or all at once. Read here on your device.</span></span>
        <button type="button" class="btn" data-ob="pdf">Choose PDFs</button>
        <input type="file" id="obPdf" class="sr" tabindex="-1" multiple accept=".pdf,.docx,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain${aiOk ? ",image/*" : ""}" aria-label="Choose syllabus PDFs">
      </div>
      ${wait}
      ${list}
      ${tally}
      <p class="status-msg mini" id="obCMsg" aria-live="polite" style="margin:0">${esc(cMsg)}</p>
      <div class="ob-cadd">
        <div class="ob-cfields">
          <div class="f ob-code"><label for="obCode">Course Code</label><span class="ob-codebox">${colPick()}<input type="text" id="obCode" maxlength="30" placeholder="e.g. ${esc(courseEx()[0])}" autocomplete="off" data-noenter></span></div>
          <label class="f ob-name">Course Name<input type="text" id="obName" maxlength="120" placeholder="e.g. ${esc(courseEx()[1])}" autocomplete="off" data-noenter></label>
          <button type="button" class="btn" data-ob="add-course">Add</button>
        </div>
      </div>
      <div class="ob-cadd ob-dadd">
        <div class="ob-dfields${cs.length ? "" : " no-course"}">
          <label class="f ob-dt">What's Due<input type="text" id="obDTitle" maxlength="200" placeholder="e.g. ${esc(dlEx())}" autocomplete="off" data-noenter></label>
          <label class="f ob-dd">Due Date<input type="date" id="obDDue" min="${todayISO()}"></label>
          ${cs.length ? `<label class="f ob-dc">Course<select id="obDCourse"><option value="">No Course</option>${cs.map(c => `<option value="${esc(c.id)}"${c.id === lastCourse ? " selected" : ""}>${esc(courseLabel(c))}</option>`).join("")}</select></label>` : ""}
          <button type="button" class="btn" data-ob="add-deadline">Add</button>
        </div>
        ${dlist}
      </div>
      <p class="ob-more-src mini"><button type="button" class="link-btn" data-ob="ics">Use a Calendar File (.ics)</button> or <button type="button" class="link-btn" data-ob="paste">Paste Text</button>
        <input type="file" id="obIcs" class="sr" tabindex="-1" accept=".ics,.ical,.icalendar,text/calendar" aria-label="Choose a calendar file"></p>`;
  }

  // Example course for the student's area of study (the quick-add example follows it the same way, through SBAREA.example)
  const COURSE_EX = {stem: ["CHEM 110", "General Chemistry"], eng: ["ENGR 120", "Statics"], cs: ["CS 101", "Intro to Programming"], health: ["NURS 110", "Anatomy and Physiology"],
    business: ["ECON 101", "Microeconomics"], social: ["PSYC 101", "Intro to Psychology"], humanities: ["HIST 101", "World History"], arts: ["ART 110", "Drawing I"],
    education: ["EDUC 101", "Child Development"], law: ["LAW 101", "Contracts"]};
  const courseEx = () => COURSE_EX[(SBAREA.get() || {}).id] || ["BIOL 101", "Biology 101"];
  const DL_EX = {stem: "Lab report 2", eng: "Problem set 4", cs: "Project milestone", health: "Pharm exam", business: "Case study", social: "Paper draft",
    humanities: "Essay outline", arts: "Portfolio critique", education: "Lesson plan", law: "Contracts brief"};
  const dlEx = () => DL_EX[(SBAREA.get() || {}).id] || "Midterm exam";
  // The school's learning site, when Studyboard already knows it: one set up before (its address is saved), or the one found
  // for the school picked in Connect Your School (95-lms.js). Only Canvas and Brightspace change what leads here.
  const lmsKnown = () => {
    try {
      for (const id of ["canvas", "brightspace"]) { const L = window.SBLMS && SBLMS[id]; if (L && L.cfg && L.cfg().host) return id; }
      const pk = window.SBLMS_PICKED; if (pk && (pk.lms === "canvas" || pk.lms === "brightspace")) return pk.lms;
    } catch (e) {}
    return "";
  };

  // Themes are picked in the Style Shop, which has all of them
  function themeStep(){
    const cur = SKINS.find(s => s.id === styleCfg().skin);
    const mode = (() => { try { const t = localStorage.getItem("studioso:theme"); return t === "dark" || t === "light" ? t : "system"; } catch (e) { return "system"; } })();
    return `${hero(IC.theme)}
      <h2 class="ob-h" id="obH" tabindex="-1">Pick a Theme</h2>
      <p class="ob-lead">Make it yours. The Style Shop has all ${SKINS.length} themes${STORE.paywall ? "" : ", free while Studyboard is in early access"}. You can change it any time.</p>
      <div class="ob-mode"><span class="mini">Appearance</span><div class="segb" role="group" aria-label="Appearance">${[["system", "System"], ["light", "Light"], ["dark", "Dark"]].map(([k, l]) => `<button type="button" data-ob="mode" data-id="${k}" aria-pressed="${mode === k}">${l}</button>`).join("")}</div></div>
      <button type="button" class="btn primary ob-big" data-ob="shop">Browse Themes</button>
      ${cur ? `<p class="ob-note mini">Your theme now: <b>${esc(cur.name)}</b></p>` : ""}`;
  }


  function hoursStep(){
    const h = dailyHours();
    const fmt = v => (v % 1 ? v.toFixed(1) : String(v));
    return `${hero(IC.clock)}
      <h2 class="ob-h" id="obH" tabindex="-1">Study Hours per Day</h2>
      <p class="ob-lead">About how many hours can you study on a normal school day, outside of class? Today's Plan fits your work into this.</p>
      <div class="ob-hours">
        <button type="button" class="icon-btn ob-step" data-ob="hours-dec" aria-label="Less time">${svg('<path d="M6 12h12"/>', 'stroke-width="2.6"')}</button>
        <output class="ob-hval" id="obHours" aria-live="polite"><b>${fmt(h)}</b><span>${h === 1 ? "hour" : "hours"} a day</span></output>
        <button type="button" class="icon-btn ob-step" data-ob="hours-inc" aria-label="More time">${svg('<path d="M12 6v12M6 12h12"/>', 'stroke-width="2.6"')}</button>
      </div>
      <div class="ob-chips" role="group" aria-label="Quick picks">${[1, 2, 3, 4, 5, 6].map(v => `<button type="button" class="ob-chip" data-ob="hours-set" data-id="${v}" aria-pressed="${v === h}">${v}h</button>`).join("")}</div>
      <p class="ob-note mini">Change it any time in Settings, or just for today on the Board.</p>`;
  }

  const remindersHooked = () => { try { return !!(HOOK["reminders-setup"] && HOOK["reminders-setup"].length); } catch (e) { return false; } };
  function remindersStep(){
    const hooked = remindersHooked();
    let body;
    if (remindersOk) body = `<div class="ob-okbox">${IC.check}<span><b>Reminders Are Set Up</b><span class="mini">${esc(remindersMsg || "You can change when and how you're reminded any time in Settings.")}</span></span><button type="button" class="btn small" data-ob="reminders">Change</button></div>`;
    else if (hooked) body = `<button type="button" class="btn primary ob-big" data-ob="reminders">Turn On Reminders</button>
        <p class="status-msg mini" id="obRMsg" aria-live="polite">${esc(remindersMsg)}</p>`;
    else body = `<div class="ob-info"><span class="mini">${esc(remindersMsg || "You can turn on reminders later in Settings. Until then, Today's Plan on the Board shows what's due, and Settings can add your deadlines to your phone's calendar with alerts.")}</span></div>`;
    return `${hero(IC.bell)}
      <h2 class="ob-h" id="obH" tabindex="-1">Reminders</h2>
      <p class="ob-lead">Get a heads-up before assignments and exams are due, so nothing sneaks up on you.</p>
      ${body}`;
  }

  function aiStep(){
    let body;
    if (inPreview()) body = `<div class="ob-info"><span class="mini">AI features work in the Studyboard app and on your own Studyboard website. There's nothing to set up here.</span></div>`;
    else if (!aiReady() && typeof aiTasteAhead === "function" && aiTasteAhead()) body = `<div class="ob-okbox">${IC.check}<span><b>AI Is On</b><span class="mini">Your free weeks include Studyboard AI Pro. Nothing to set up.</span></span></div>`;
    else if (aiReady()) { const c = aiCfg(); body = `<div class="ob-okbox">${IC.check}<span><b>AI Is On</b><span class="mini">Using ${esc(aiModelName(c.provider, c.model))}.</span></span><button type="button" class="btn small" data-ob="ai">Change</button></div>`; }
    else body = `<div class="ob-duo"><button type="button" class="btn primary" data-ob="ai">Set Up AI</button><button type="button" class="btn" data-ob="next">Later</button></div>
      <p class="ob-note mini">${typeof aiGemAllowed === "function" && !aiGemAllowed() ? "Use the free AI that runs on your computer, or Studyboard AI Pro with Pro. Everything in Studyboard works without it." : "It takes about a minute with a free Google account. Everything in Studyboard works without it."}</p>`;
    return `${hero(IC.ai, "ai")}
      <h2 class="ob-h" id="obH" tabindex="-1">AI Help <span class="ob-opt">Optional</span></h2>
      <p class="ob-lead">Free AI can read your syllabus, turn notes into flashcards and quizzes, and help plan your study time.</p>
      ${body}`;
  }

  function appTips(kind){
    const li = (ic, html) => `<li><span class="ob-num" aria-hidden="true">${ic}</span><span>${html}</span></li>`;
    if (kind === "iphone") return `<ol class="ob-tips">
        ${li(IC.share, "Open Studyboard in <b>Safari</b> and tap <b>Share</b>.")}
        ${li(IC.plusSq, "Scroll down and tap <b>Add to Home Screen</b>.")}
        ${li(IC.check, "Tap <b>Add</b>. Studyboard opens from its own icon, full screen.")}</ol>`;
    if (kind === "android") return `<ol class="ob-tips">
        ${li(IC.dots, "Open Studyboard in <b>Chrome</b> and tap the <b>menu</b> (three dots).")}
        ${li(IC.plusSq, "Tap <b>Install app</b> or <b>Add to Home screen</b>.")}
        ${li(IC.check, "Tap <b>Install</b>. Studyboard gets its own icon and opens without internet.")}</ol>`;
    return `<ol class="ob-tips">
        ${li(IC.install, `<b>Windows:</b> get Studyboard from the ${ext(MS_STORE, "Microsoft Store")}. It installs in a click and keeps itself up to date.`)}
        ${li(IC.install, `<b>Mac:</b> download the Mac app from the ${ext(MAC_DL, "Studyboard website")}.`)}
        ${li(IC.plusSq, "<b>Chromebook or Linux:</b> in Chrome, open the menu and choose <b>Install Studyboard</b>.")}</ol>`;
  }
  function appStep(){
    let body;
    const here = deviceKind();
    if (inPreview()) body = `<div class="ob-info"><span class="mini">You're using a preview of Studyboard, so there's nothing to install here. Your own Studyboard website can be added to your phone's home screen.</span></div>`;
    else if (DESK) body = `<div class="ob-okbox">${IC.check}<span><b>You're Using the Desktop App</b><span class="mini">It works offline. For your phone, open the Studyboard website there and add it to your home screen.</span></span></div>`;
    else if (standalone() || (() => { try { const C = window.Capacitor; return !!(C && typeof C.isNativePlatform === "function" && C.isNativePlatform()); } catch (e) { return false; } })()) body = `<div class="ob-okbox">${IC.check}<span><b>Studyboard Is Installed</b><span class="mini">You're already using the app on this device. It works offline, too.</span></span></div>`;
    else {
      const tab = deviceTab || here;
      const desktopApp = here === "computer" && tab === "computer" && (isWindows() || isMac());
      const canPrompt = !!installEvt && tab === here && here !== "iphone" && !desktopApp;
      const badge = `<a class="ob-msbadge" href="${MS_STORE}" target="_blank" rel="noopener noreferrer" aria-label="Get it from Microsoft"><img class="on-light" src="website/assets/ms-store-badge-dark.png" alt="" width="161" height="44"><img class="on-dark" src="website/assets/ms-store-badge-light.png" alt="" width="161" height="44"></a>`;
      body = `${desktopApp ? (isWindows() ? badge : `<a class="btn primary ob-big" href="${MAC_DL}" target="_blank" rel="noopener noreferrer">Download for Mac</a>`) : ""}${canPrompt ? `<button type="button" class="btn primary ob-big" data-ob="install">Install Studyboard</button>` : ""}
        <div class="segb ob-dev" role="group" aria-label="Show tips for">${[["iphone", "iPhone"], ["android", "Android"], ["computer", "Computer"]].map(([k, l]) => `<button type="button" data-ob="dev" data-id="${k}" aria-pressed="${tab === k}">${l}${k === here ? `<span class="sr"> (this device)</span>` : ""}</button>`).join("")}</div>
        ${appTips(tab)}
        ${location.protocol !== "https:" ? `<p class="ob-note mini">Installing works when Studyboard is opened from its https web address.</p>` : sbActive() ? `<p class="ob-note mini">Sign in with the same account on each device and everything stays in sync.</p>` : ""}`;
    }
    return `${hero(IC.phone)}
      <h2 class="ob-h" id="obH" tabindex="-1">Get the App</h2>
      <p class="ob-lead">Put Studyboard on your home screen or desktop so it opens like any other app, even without internet.</p>
      ${body}`;
  }

  function backupsStep(){
    const B = cbk(), cloudOn = !!(B && B.on()), pend = B && B.pending(), on = cloudOn || FSB.status === "on", paused = !cloudOn && FSB.status === "paused", folders = FSB.supported();
    const opt = (kind, title, sub) => `<button type="button" class="ob-alt ob-bk" data-ob="backup-folder" data-id="${kind}"><span class="ob-alt-ic bk-ico bk-${kind}" aria-hidden="true">${BK_LOGO[kind] || ""}</span><span class="ob-alt-t"><b>${title}</b><span class="mini">${sub}</span></span></button>`;
    // On the website, backups go straight to Google Drive or OneDrive (they need a free account), never a folder on the computer
    const cloudy = !!B, signed = !!(B && B.ready()), viaCloud = p => !!(B && B.possible(p));
    if (B && !on && signed && !B.loaded()) B.refresh();
    if (B && !on) ["google", "microsoft"].forEach(p => { if (viaCloud(p) && !B.connected(p)) B.connectUrl(p); });
    const sub = name => signed ? `Connect your ${name}. Backups go to Studyboard › Backups in it, with nothing to install.` : `Make a free account, then connect your ${name}. Nothing to install.`;
    const gSub = cloudy ? sub("Google Drive") : "Choose the Google Drive folder (on Windows, the G: drive), then My Drive. Needs Google Drive for desktop.";
    const oSub = cloudy ? sub("OneDrive") : "Choose your OneDrive folder or its Documents folder.";
    const body = on ? `<div class="ob-okbox">${IC.check}<span><b>Automatic Backups Are On</b><span class="mini">Saving to ${esc(bkOnText())} every hour while Studyboard is open.</span></span>${cloudOn ? "" : `<button type="button" class="btn small" data-ob="backup-change">Change</button>`}</div>`
      : pend ? `<div class="ob-info"><span class="mini"><span class="ai-spin" aria-hidden="true"></span> Waiting for ${esc(B.name(pend))} to connect. Allow Studyboard in the page that opened, then come back here.</span></div>`
      : paused ? `<button type="button" class="btn primary ob-big" data-ob="backup-resume">Allow Backups to ${esc(FSB.where)}</button>`
      : `${cloudy || folders ? opt("gdrive", "Google Drive", gSub) : ""}
        ${cloudy || folders ? opt("onedrive", "OneDrive", oSub) : ""}
        ${!cloudy && folders ? opt("other", "Another Folder", "Any folder on this computer or a USB drive.") : ""}`;
    return `${hero(IC.folder)}
      <h2 class="ob-h" id="obH" tabindex="-1">Automatic Backups <span class="ob-opt">Recommended</span></h2>
      <p class="ob-lead">${cloudy ? "Studyboard can back up everything every hour, straight to your Google Drive or OneDrive." : "Back up everything to a folder every hour. Pick a Google Drive or OneDrive folder for a cloud copy too."}</p>
      ${body}
      ${on || pend || !folders || cloudy ? "" : `<p class="ob-note mini">When your browser asks, choose <b>Allow on every visit</b> (or <b>Allow</b>) so backups keep running.</p>`}`;
  }

  // The two free weeks of Pro every new account gets
  const planObj = () => (window.SBOB.T && window.SBOB.T.plan) || (typeof PLAN !== "undefined" ? PLAN : null);
  function proHere(){ try { const P = planObj(); if (!P || !P.paywall || !P.paywall() || inPreview()) return false; return !!(P.welcomeWeek && P.welcomeWeek()) || !(P.isPro && P.isPro()); } catch (e) { return false; } }
  function proStep(){
    const P = planObj(), gift = P && P.welcomeWeek ? P.welcomeWeek() : null;
    const account = typeof sbUser !== "undefined" && !!sbUser && !(window.SBGUEST && SBGUEST.is());
    const li = (t, sub) => `<li class="ok"><span class="ob-ck" aria-hidden="true">${IC.check}</span><span><b>${t}</b>${sub ? ` <span class="mini">${sub}</span>` : ""}</span></li>`;
    return `${hero('<span class="ob-gift-ic">🎁</span>', "pro")}
      <h2 class="ob-h" id="obH" tabindex="-1">${gift ? "Your First Two Weeks of Pro Are On Us" : "Two Free Weeks of Pro"} <span class="pro-badge ob-pro-tag">PRO</span></h2>
      <p class="ob-lead">${gift ? `Try every Pro feature and look until <b>${esc(gift.date)}</b>.` : "Every new Studyboard account gets two weeks to try every Pro feature and look."} No card needed, and nothing you make goes away when the two weeks end.</p>
      <ul class="ob-sum ob-pro">
        ${li("Every Premium Theme and Companion", "plus sticker packs, card styles and 46 Theme Collections")}
        ${li("Record a Lecture", "live captions, then AI study notes and flashcards")}
        ${li("Writing Studio", "sources, citations and a citation check for your papers")}
        ${li("Two-Way Calendar Sync", "with Google Calendar or Outlook")}
        ${li("PDF Reader with Highlights", "and decks read aloud with Listen")}
        ${li("Picture Cards", "and cards made from the diagrams in your PDFs and pictures")}
        ${li("Insights, Term Recap and More Focus Routines")}
      </ul>
      <p class="ob-note mini">${gift ? "" : account ? "It starts as soon as you confirm your email address. " : "It starts when you make your free account. You can do that at the end of setup. "}Storage and backups stay at the Free amounts during the two weeks.</p>`;
  }

  function doneStep(){
    const nC = coursesArr().length, skin = SKINS.find(s => s.id === styleCfg().skin) || SKINS[0], h = dailyHours();
    const row = (ok, t) => `<li class="${ok ? "ok" : ""}"><span class="ob-ck" aria-hidden="true">${ok ? IC.check : ""}</span>${t}</li>`;
    const P = window.SBOB.T.plan || (typeof PLAN !== "undefined" ? PLAN : null);
    const gift = P && P.welcomeWeek ? P.welcomeWeek() : null;
    if (gift) P.welcomeSaid();
    const has = id => STEPS.some(x => x.id === id);
    if (mode === "theme") return `${hero(IC.party, "done")}
      <h2 class="ob-h" id="obH" tabindex="-1">Looking Good</h2>
      <p class="ob-lead">You can change it any time in Settings, or find more in the Style Shop.</p>
      <ul class="ob-sum">${row(true, `Theme: ${esc(skin.name)}`)}</ul>`;
    if (mode === "backup") return `${hero(IC.party, "done")}
      <h2 class="ob-h" id="obH" tabindex="-1">${bkOnText() ? "Your Work Is Backed Up" : "Maybe Later"}</h2>
      <p class="ob-lead">${bkOnText() ? "Studyboard saves a copy every hour while it's open." : "Automatic backups are in Settings whenever you want them."}</p>
      <ul class="ob-sum">${row(!!bkOnText(), bkOnText() ? `Backing up to ${esc(bkOnText())}` : "Automatic backups can be turned on in Settings")}</ul>`;
    if (mode === "more") return `${hero(IC.party, "done")}
      <h2 class="ob-h" id="obH" tabindex="-1">You're All Set!</h2>
      <p class="ob-lead">You can change any of these in Settings.</p>
      <ul class="ob-sum">
        ${row(true, `${h % 1 ? h.toFixed(1) : h} ${h === 1 ? "hour" : "hours"} of study a day`)}
        ${row(true, `Theme: ${esc(skin.name)}`)}
        ${has("reminders") ? row(remindersOk, remindersOk ? "Reminders are on" : "Reminders can be turned on in Settings") : ""}
        ${inPreview() ? "" : row(aiReady(), aiReady() ? "AI is on" : "AI can be turned on in Settings")}
        ${backupsHere() ? row(!!bkOnText(), bkOnText() ? `Backing up to ${esc(bkOnText())}` : "Automatic backups can be turned on in Settings") : ""}
      </ul>`;
    const later = t => `<li class="later"><span class="ob-ck ob-lt" aria-hidden="true">${IC.clock}</span><span class="ob-st">${t}</span><span class="ob-later">Later</span></li>`;
    let mochi = ""; try { mochi = window.SBCOMP ? SBCOMP.rigSvg("plain-mochi", {eyes: "happy", mouth: "smile"}) : ""; } catch (e) {}
    const top = mochi ? `<div class="ob-mochi" aria-hidden="true">${mochi}</div>` : hero(IC.party, "done");
    if (mode === "first") return top + planEnd(nC, later, gift);
    const nT = foundHere().filter(t => t.due).length, soon = window.SBSEM && SBSEM.soon ? SBSEM.soon().slice(0, 5) : [];
    const fmtH = h % 1 ? h.toFixed(1) : h;
    const rows = [
      nC ? row(true, `${nC} course${nC === 1 ? "" : "s"}${nT ? ` and ${nT} date${nT === 1 ? "" : "s"}` : ""} added`) : later("Courses and deadlines"),
      SBAREA.label() ? row(true, `Studying ${esc(SBAREA.label())}`) : later("Your area of study"),
      has("theme") ? row(true, `Theme: ${esc(skin.name)}`) : "",
      skipped ? later(`Study hours (${fmtH} a day for now)`) : row(true, `${fmtH} ${h === 1 ? "hour" : "hours"} of study a day`),
      !has("ai") || inPreview() ? "" : aiReady() ? row(true, "AI is on") : later("AI"),
      has("backups") && backupsHere() ? (bkOnText() ? row(true, `Backing up to ${esc(bkOnText())}`) : later("Automatic backups")) : ""
    ].join("");
    return `${top}
      <h2 class="ob-h" id="obH" tabindex="-1">${skipped ? "No Problem" : gift ? "Welcome to Studyboard!" : "You're All Set!"}</h2>
      <p class="ob-lead">${skipped ? "Studyboard is ready. You can do the rest whenever you like, from Settings or the Courses page." : gift ? "We're so glad you're here. Studyboard is ready for your term." : "Nice work. Studyboard is ready for your term."}</p>
      ${gift && !STEPS.some(x => x.id === "pro") ? `<div class="ob-gift"><span class="ob-gift-ic" aria-hidden="true">🎁</span><span><b>A welcome gift: your first two weeks of Pro are on us</b><span class="mini">Every Pro theme and feature is yours until ${esc(gift.date)}. No card needed, and everything you make stays when the two weeks end.</span></span></div>` : ""}
      <ul class="ob-sum">${rows}</ul>
      ${soon.length ? `<div class="ob-week"><h3 class="ob-h4">Due in the Next 7 Days</h3><ul>${soon.map(t => `<li style="--c:${esc(colorOf(t.courseId))}"><span>${esc(t.title)}</span><em>${esc(relDue(t))}</em></li>`).join("")}</ul></div>`
        : allTasks().length ? "" : `<div class="ob-next">
        <b>Next: Add Your First Task</b>
        <span class="mini">Type it the way you'd say it in the quick-add bar at the top of the Board, and Studyboard fills in the details.</span>
        <span class="ob-qa" aria-hidden="true"><span>+</span>${esc(SBAREA.example() || "bio quiz fri 2pm worth 5%")}</span>
      </div>`}`;
  }

  // The end of the first run is the plan: the next 7 days, made from what was just added, and where Today's Plan starts.
  // With no deadline yet, adding the first one is the next thing to do.
  const plural = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;
  const dayName = d => { const n = dayDiff(todayISO(), d); return n === 0 ? "Today" : n === 1 ? "Tomorrow" : parse(d).toLocaleDateString(undefined, {weekday: "long", month: "short", day: "numeric"}); };
  function planEnd(nC, later, gift){
    const open = openDl(), nD = open.length, t0 = todayISO(), lim = addDays(t0, 6);
    const giftLine = gift ? `<p class="ob-note mini">Your first two weeks of Pro are on us, until ${esc(gift.date)}.</p>` : "";
    const rows = skipped ? `<ul class="ob-sum">${nD ? "" : later("Courses and deadlines")}${SBAREA.label() ? "" : later("Your area of study")}</ul>` : "";
    if (!nD) return `
      <h2 class="ob-h" id="obH" tabindex="-1">${skipped ? "No Problem" : "Add Your First Deadline"}</h2>
      <p class="ob-lead">${nC ? `${plural(nC, "course")} added. ` : ""}Today's Plan is made from your deadlines, so it starts with the first one.</p>
      ${rows}
      <div class="ob-next">
        <b>Type It the Way You'd Say It</b>
        <span class="mini">Use the quick-add bar at the top of the Board, and Studyboard fills in the course, date and type.</span>
        <span class="ob-qa" aria-hidden="true"><span>+</span>${esc(SBAREA.example() || "bio quiz fri 2pm worth 5%")}</span>
      </div>
      ${giftLine}`;
    const week = open.filter(t => t.due >= t0 && t.due <= lim).sort(sortTasks), next = open.filter(t => t.due > lim).sort(sortTasks)[0];
    // where Today's Plan starts today (the same pick as its Do This Next)
    let first = null; try { const F = computeFocus(); first = (F.ranked || []).find(x => x && x.t && !x.fixed && x.alloc > 0) || null; } catch (e) { first = null; }
    const SHOWN = 8; let n = 0;
    const days = [...new Set(week.map(t => t.due))].map(d => {
      const items = week.filter(t => t.due === d).filter(() => n++ < SHOWN); if (!items.length) return "";
      return `<li><h3 class="ob-dayh">${esc(dayName(d))}</h3><ul>${items.map(t => { const c = courseOf(t.courseId);
        return `<li style="--c:${esc(colorOf(t.courseId))}"><span class="ob-dt"><b>${esc(t.title)}</b><span class="mini">${esc([c ? courseLabel(c) : "", t.type || ""].filter(Boolean).join(" · "))}</span></span>${t.time ? `<em>${esc(fmtTime(t.time))}</em>` : ""}</li>`; }).join("")}</ul></li>`;
    }).join("");
    return `
      <h2 class="ob-h" id="obH" tabindex="-1">Your Next 7 Days</h2>
      <p class="ob-lead">${nC ? `${plural(nC, "course")} and ` : ""}${plural(nD, "deadline")} added. ${week.length ? "Here's what's coming up." : "Nothing is due this week."}</p>
      ${rows}
      ${week.length ? `<ol class="ob-days" aria-label="Due in the next 7 days">${days}</ol>${week.length > SHOWN ? `<p class="ob-note mini">And ${week.length - SHOWN} more this week.</p>` : ""}`
        : next ? `<div class="ob-week"><h3 class="ob-h4">Next Up</h3><ul><li style="--c:${esc(colorOf(next.courseId))}"><span>${esc(next.title)}</span><em>${esc(relDue(next))}</em></li></ul></div>` : ""}
      ${first ? `<p class="ob-start">Today's Plan starts you on <b>${esc(first.t.title)}</b>, about ${esc(fmtHM(first.alloc))} today.</p>` : ""}
      ${giftLine}`;
  }

  const VIEW = {welcome: welcomeStep, area: areaStep, courses: coursesStep, theme: themeStep, hours: hoursStep, reminders: remindersStep, ai: aiStep, app: appStep, backups: backupsStep, pro: proStep, done: doneStep};

  /* Sheet */
  function sheetHtml(){
    const s = STEPS[step], last = step === STEPS.length - 1, more = extra();
    // The done page isn't counted as a step
    const real = STEPS.filter(x => x.id !== "done"), n = real.length;
    const bar = real.map((x, i) => `<button type="button" class="ob-seg ${last && !skipped || !last && i < step ? "past" : i === step ? "cur" : ""}" data-ob="goto" data-id="${i}" aria-label="Step ${i + 1}: ${esc(x.title)}${i === step ? " (current)" : ""}"></button>`).join("");
    // the first run ends on the plan when there's a deadline to plan, and on adding the first one when there isn't
    const hasTasks = mode === "first" ? openDl().length > 0 : allTasks().length > 0;
    const primary = STEPS[0].id === "welcome" && step === 0 ? "Get Started" : last ? (more ? "Done" : hasTasks ? "Open Today's Plan" : mode === "first" ? "Add My First Deadline" : "Add My First Task")
      : STEPS[step + 1].id === "done" && !more ? (mode === "first" && hasTasks ? "See My Plan" : "Finish") : "Next";
    const goAct = last ? (more ? "finish" : hasTasks ? "plan" : "first-task") : "next";
    return `<form class="sheet ob" data-step="${s.id}" aria-labelledby="obH">
      <div class="ob-top">
        <span class="ob-count mini">${last ? (skipped ? "Setup skipped" : "All done") : n === 1 ? "" : `Step ${step + 1} of ${n}`}</span>
        <span class="spacer"></span>
        ${last ? "" : `<button type="button" class="link-btn ob-skip" data-ob="skip">${more ? "Not Now" : "Skip Setup"}</button>`}
      </div>
      ${n === 1 ? "" : `<div class="ob-bar" role="group" aria-label="Progress">${bar}</div>`}
      <div class="sheet-body ob-body"><div class="ob-step-in${dir < 0 ? " ob-rev" : ""}">${VIEW[s.id]()}</div></div>
      <div class="sheet-foot ob-foot">
        <button type="button" class="btn ob-back" data-ob="back" ${step === 0 || last ? "hidden" : ""}>Back</button>
        <span class="spacer"></span>
        ${last && !more && window.SBTOUR ? `<button type="button" class="link-btn ob-tourlink" data-ob="apptour">Take the 1-Minute Tour</button>` : ""}
        <button type="button" class="btn primary ob-go" data-ob="${goAct}">${primary}</button>
      </div>
    </form>`;
  }

  function show(n, focusHead){
    step = Math.max(0, Math.min(STEPS.length - 1, n));
    openSheet(sheetHtml());
    const form = dlg.querySelector(".sheet.ob"); if (!form) return;
    const logo = form.querySelector(".ob-logo");
    if (logo) $$(".brand img.logo").forEach(img => { const c = img.cloneNode(true); c.removeAttribute("id"); c.alt = ""; c.sizes = "217px"; logo.appendChild(c); });
    wire(form);
    const id = STEPS[step].id;
    if (id === "done" && !cheered) { cheered = true; celebrateHere(); }
    // (the courses step starts at its heading: connecting the school's site comes first there, before typing anything)
    const target = focusHead ? $("#obH") : form.querySelector(".ob-go");
    if (target) try { target.focus({preventScroll: true}); } catch (e) {}
  }
  // A course or deadline typed but not added yet comes along when moving on
  const flushCourse = () => { if (STEPS[step] && STEPS[step].id === "courses" && dlg.querySelector(".sheet.ob")) { addCourse(true); addDeadline(true); } };
  const go = n => { flushCourse(); cMsg = ""; dir = n >= step ? 1 : -1; show(n, true); };

  function wire(form){
    form.addEventListener("click", onClick);
    form.addEventListener("keydown", e => {
      if (e.key === "Escape" && e.target.closest && e.target.closest(".ob-colwrap")) { const w = e.target.closest(".ob-colwrap"), m = w.querySelector(".ob-colmenu"), pk = w.querySelector(".ob-colpick");
        if (m && !m.hidden) { e.preventDefault(); e.stopPropagation(); m.hidden = true; pk.setAttribute("aria-expanded", "false"); pk.focus({preventScroll: true}); return; } }
      const t = e.target, typing = t.tagName === "INPUT" && !["radio", "checkbox", "button"].includes(t.type) || t.tagName === "TEXTAREA" || t.tagName === "SELECT";
      // Enter in the code goes on to the name; Enter in the name (or Add) adds the course
      if (e.key === "Enter" && t.id === "obCode" && !e.isComposing) { e.preventDefault(); const nm = $("#obName"); if (nm) nm.focus(); return; }
      if (e.key === "Enter" && t.id === "obName" && !e.isComposing) { e.preventDefault(); addCourse(); return; }
      // Enter in any deadline field adds the deadline; Enter in the calendar link adds the link
      if (e.key === "Enter" && ["obDTitle", "obDDue", "obDCourse"].includes(t.id) && !e.isComposing) { e.preventDefault(); addDeadline(); return; }
      if (e.key === "Enter" && t.id === "obFeed" && !e.isComposing) { e.preventDefault(); feedGo(); return; }
      if (typing || e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.key === "Enter" && !(t.closest && t.closest("button,a,label"))) { e.preventDefault(); form.querySelector(".ob-go").click(); }
      else if (e.key === "ArrowRight" && !(t.closest && t.closest(".segb,.swatches,.ob-chips"))) { e.preventDefault(); if (step < STEPS.length - 1) go(step + 1); }
      else if (e.key === "ArrowLeft" && !(t.closest && t.closest(".segb,.swatches,.ob-chips"))) { e.preventDefault(); if (step > 0) go(step - 1); }
    });
    const drop = form.querySelector("#obDrop");
    if (drop) {
      ["dragover", "dragenter"].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.add("over"); }));
      drop.addEventListener("dragleave", () => drop.classList.remove("over"));
      drop.addEventListener("drop", e => { e.preventDefault(); drop.classList.remove("over"); if (e.dataTransfer && e.dataTransfer.files.length) queueFiles(e.dataTransfer.files); });
    }
    form.addEventListener("change", e => {
      if (e.target.id === "obPdf") { const fs = [...(e.target.files || [])]; e.target.value = ""; if (fs.length) queueFiles(fs); return; }
      if (e.target.id === "obIcs") { const f = e.target.files && e.target.files[0]; e.target.value = ""; if (!f) return; if (f.size > 8e6) { say("That calendar file is too big (over 8 MB)."); return; } f.text().then(t => leaveTo(() => icsImportSheet(t, f.name))).catch(() => say("Couldn't read that file.")); return; }
      if (e.target.name === "obColor") { newColor = e.target.value; const d = e.target.closest(".ob-colpick"); if (d) d.style.setProperty("--c", newColor); } if (e.target.id === "obAreaText") {
        // your own field, or one from the list, never both: typing unpicks the field; emptying the box leaves nothing picked
        const a = SBAREA.get(), v = e.target.value;
        if (v.trim()) { SBAREA.set("other", v); dlg.querySelectorAll("[data-ob-area]").forEach(x => { x.classList.remove("on"); x.setAttribute("aria-checked", "false"); }); const o = dlg.querySelector(".area-other"); if (o) o.classList.add("on"); }
        else if (a && a.text) SBAREA.set(null);
      } });
  }

  function onClick(e){
    // a tap anywhere else closes the course colour swatches
    dlg.querySelectorAll(".ob-colmenu:not([hidden])").forEach(m => { if (!m.parentElement.contains(e.target)) { m.hidden = true; const pk = m.parentElement.querySelector(".ob-colpick"); if (pk) pk.setAttribute("aria-expanded", "false"); } });
    const ab = e.target.closest("[data-ob-area]");
    if (ab) { e.preventDefault(); e.stopPropagation(); SBAREA.set(ab.dataset.obArea, ""); show(step); const t = dlg.querySelector(`[data-ob-area="${ab.dataset.obArea}"]`); if (t) t.focus({preventScroll: true}); return; }
    const b = e.target.closest("[data-ob]"); if (!b) return;
    const a = b.dataset.ob, id = b.dataset.id;
    e.preventDefault(); e.stopPropagation();
    switch (a) {
      case "colors": { const m = b.parentElement.querySelector(".ob-colmenu"); if (m) { m.hidden = !m.hidden; b.setAttribute("aria-expanded", String(!m.hidden)); if (!m.hidden) { const on = m.querySelector('[aria-pressed="true"]') || m.querySelector("button"); if (on) on.focus({preventScroll: true}); } } break; }
      case "color": { newColor = id; const w = b.closest(".ob-colwrap"); if (w) { const pk = w.querySelector(".ob-colpick"), m = w.querySelector(".ob-colmenu"), j = COURSE_COLORS.indexOf(id);
        pk.style.setProperty("--c", id); pk.setAttribute("aria-label", "Course colour: " + (COURSE_COLOR_NAMES[j] || "")); pk.setAttribute("aria-expanded", "false");
        m.querySelectorAll(".ob-colsw").forEach(x => x.setAttribute("aria-pressed", String(x === b))); m.hidden = true; pk.focus({preventScroll: true}); } break; }
      case "next": if (step < STEPS.length - 1) go(step + 1); break;
      case "back": if (step > 0) go(step - 1); break;
      case "goto": go(Number(id)); break;
      // Skip Setup ends on the done page, with what was skipped marked Later
      case "skip": if (extra()) finish(false); else { flushCourse(); markDone(); noteEnd(); skipped = true; queue = []; dir = 1; show(STEPS.length - 1, true); } break;
      case "finish": finish(true); break;
      case "plan": finish(true, false, true); break;
      case "first-task": finish(true, true); break;
      case "apptour": tourNext = !!window.SBTOUR; finish(true); if (window.SBTOUR) setTimeout(() => SBTOUR.start(), 350); break;
      case "add-course": addCourse(); break;
      case "pdf": { const f = $("#obPdf"); if (f) f.click(); break; }
      case "ics": { const f = $("#obIcs"); if (f) f.click(); break; }
      case "q-next": nextSyllabus(); break;
      case "check": if (window.SBSEM && SBSEM.review) leaveTo(() => SBSEM.review(since)); break;
      case "lms": leaveTo(() => fire("lms-connect")); break;
      // Canvas or Brightspace: its own Connect sheet (sign-in in the apps, the calendar link, or a free account first on the website)
      case "lms-go": { const L = window.SBLMS && SBLMS[id]; if (L && L.bsSheet) leaveTo(() => L.bsSheet()); else leaveTo(() => fire("lms-connect")); break; }
      case "feed": feedGo(); break;
      case "add-deadline": addDeadline(); break;
      case "backup-folder": {
        const here = () => STEPS[step] && STEPS[step].id === "backups" && dlg.querySelector(".sheet.ob");
        { const B0 = cbk(); if (B0 && !B0.ready()) { toast("Make a free account to back up to Google Drive or OneDrive. Everything you've set up comes with you."); finish(true); setTimeout(() => SBGUEST.signUp("signup"), 350); break; } }
        cloudBackupGo(id).then(() => { if (here()) show(step); });
        const B = cbk(); if (B && B.pending()) { const t0 = Date.now(), iv = setInterval(() => { if (!here() || Date.now() - t0 > 5 * 60000) { clearInterval(iv); return; } if (B.on() || !B.pending()) { clearInterval(iv); show(step); } }, 2000); }
        break;
      }
      case "backup-change": chooseBackupFolder("other").then(() => { if (STEPS[step] && STEPS[step].id === "backups" && dlg.querySelector(".sheet.ob")) show(step); }); break;
      case "backup-resume": resumeFolderBackup().then(() => { if (STEPS[step] && STEPS[step].id === "backups" && dlg.querySelector(".sheet.ob")) show(step); }); break;
      case "rm-course": {
        const c = state.courses[id]; if (!c) break;
        applyChanges([{kind: "course", id, after: null}], "");
        added = added.filter(x => x !== id); show(step);
        break;
      }
      case "paste": leaveTo(() => importSheet("")); break;
      case "shop": leaveTo(() => styleShop("themes")); break;
      case "ai": leaveTo(() => aiSetupSheet(false)); break;
      case "mode": setTheme(id); show(step); break;
      case "hours-dec": setHours(dailyHours() - 0.5); break;
      case "hours-inc": setHours(dailyHours() + 0.5); break;
      case "hours-set": setHours(Number(id)); break;
      case "reminders": setupReminders(); break;
      case "dev": deviceTab = id; show(step); { const t = dlg.querySelector(`[data-ob="dev"][data-id="${id}"]`); if (t) t.focus({preventScroll: true}); } break;
      case "install":
        if (installEvt) { const ev = installEvt; ev.prompt(); ev.userChoice.then(r => { installEvt = null; if (dlg.querySelector(".sheet.ob")) show(step); if (r && r.outcome === "accepted") toast("Studyboard is being installed"); }).catch(() => {}); }
        break;
    }
  }

  function say(t){ cMsg = t; const m = $("#obCMsg"); if (m) m.textContent = t; }
  // Syllabi are read one at a time in the import sheet; the setup comes back between them
  function queueFiles(list){
    const ai = (() => { try { return !!aiReady(); } catch (e) { return false; } })();
    const ok = [...list].filter(f => /\.(pdf|docx|txt)$/i.test(f.name) || f.type === "application/pdf" || f.type === "text/plain" || (ai && /^image\//.test(f.type)));
    if (!ok.length) { say("Those aren't PDF or Word files. Choose a syllabus as a PDF or .docx, or paste its text."); return; }
    queue = queue.concat(ok).slice(0, 12);
    nextSyllabus();
  }
  // The course colour. Any colour on Pro, and in the first run on the two free weeks a new account starts with (also while they're
  // still being confirmed, or the account's plan is still loading): the colours picked here stay when the free weeks end (after
  // them, on the free plan, the course editor offers the standard colours only). Not for an account already past its free weeks,
  // or with no account at all (no free weeks)
  const anyColorHere = () => { if (!anyColorLocked()) return true; if (mode !== "first") return false;
    try { const e = typeof PLAN !== "undefined" && PLAN && PLAN.entitlement ? PLAN.entitlement() : null;
      if (e) return !!e.trial_until && Date.parse(e.trial_until) > Date.now(); } catch (x) { return false; }
    return !!(sbUser && !sbUser.is_anonymous); };
  function colPick(){
    const c = nextColor();
    if (anyColorHere()) return `<span class="ob-colpick" style="--c:${esc(c)}" title="Course colour"><input type="color" name="obColor" value="${esc(c)}" aria-label="Course colour"></span>`;
    const i = COURSE_COLORS.findIndex(x => x.toLowerCase() === c.toLowerCase());
    return `<span class="ob-colwrap"><button type="button" class="ob-colpick" data-ob="colors" style="--c:${esc(c)}" title="Course colour" aria-label="Course colour: ${esc(COURSE_COLOR_NAMES[i] || "")}" aria-expanded="false" aria-haspopup="true"></button>
      <span class="ob-colmenu" role="group" aria-label="Course colour" hidden>${COURSE_COLORS.map((x, j) => `<button type="button" class="ob-colsw" data-ob="color" data-id="${x}" style="--c:${x}" aria-label="${esc(COURSE_COLOR_NAMES[j] || "Colour " + (j + 1))}" aria-pressed="${j === i}" title="${esc(COURSE_COLOR_NAMES[j] || "")}"></button>`).join("")}</span></span>`;
  }
  // the colour the next course gets: the one picked with the dot, else the next unused one
  function nextColor(){ return newColor || autoColor(); }
  function autoColor(){ const used = coursesArr().map(c => c.color); return COLORS.find(x => !used.includes(x)) || COLORS[used.length % COLORS.length]; }
  function nextSyllabus(){ const f = queue.shift(); if (f) leaveTo(() => importSheet("", f)); }
  // quiet: on the way to another step, so nothing is said or redrawn
  function addCourse(quiet){
    const code = ($("#obCode") || {}).value || "", nm = ($("#obName") || {}).value || "", msg = $("#obCMsg");
    const c0 = code.trim(), n0 = nm.trim();
    if (!c0 && !n0) { if (quiet) return; cMsg = "Type a course code or name first."; if (msg) msg.textContent = cMsg; const f = $("#obCode"); if (f) f.focus(); return; }
    const dup = coursesArr().find(c => (c0 && String(c.code || "").toLowerCase() === c0.toLowerCase()) || (!c0 && n0 && String(c.name || "").toLowerCase() === n0.toLowerCase()));
    if (dup) { if (!quiet) { cMsg = `${courseLabel(dup)} is already in your list.`; if (msg) msg.textContent = cMsg; } return; }
    const used = coursesArr().map(c => c.color);
    const nc = {id: uid(), created: Date.now(), name: n0 || c0, code: c0, instructor: "", schedule: "", room: "", office: "", meetings: [], color: newColor || autoColor(), notes: "", links: []};
    applyChanges([{kind: "course", id: nc.id, after: nc}], "");
    added.push(nc.id); newColor = null;
    if (quiet) return;
    cMsg = `Added ${nc.name}. Add another, or a deadline for it below.`;
    show(step);
    const f = $("#obCode"); if (f) try { f.focus({preventScroll: true}); } catch (e) {}
  }

  // A deadline typed by hand. The title is read like the quick-add bar ("bio quiz fri" gives a quiz due Friday); the date picked wins.
  // quiet: on the way to another step, so a half-filled one is left (it needs a date) and nothing is said or redrawn
  function addDeadline(quiet){
    const ti = $("#obDTitle"), di = $("#obDDue"), ci = $("#obDCourse");
    const raw = ((ti || {}).value || "").trim(), picked = (di || {}).value || "";
    if (!raw && !picked) { if (!quiet) { say("Type what's due first."); if (ti) ti.focus(); } return; }
    let d = {}; try { d = window.SBCAPTURE && raw ? SBCAPTURE.line(raw) || {} : {}; } catch (e) { d = {}; }
    const due = isDate(picked) ? picked : isDate(d.due) ? d.due : "";
    if (!raw) { if (!quiet) { say("Type what's due first."); if (ti) ti.focus(); } return; }
    if (!due) { if (!quiet) { say("Pick a due date, or type one, like \"fri\"."); if (di) di.focus(); } return; }
    const type = TYPES.includes(d.type) ? d.type : "Assignment";
    const cid = (ci && ci.value && state.courses[ci.value] ? ci.value : "") || (d.courseId && state.courses[d.courseId] ? d.courseId : "");
    // the words the date came from stay in the title only when the date was picked instead
    const title = (!isDate(picked) && d.title ? d.title : raw).trim().slice(0, 200) || raw;
    let start = due ? addDays(due, -(SPAN[type] ?? 3)) : todayISO(); if (start < todayISO()) start = todayISO();
    const t = newTask({title, type, courseId: cid, due, time: !isDate(picked) && d.time ? d.time : "", start, hours: null, priority: MILESTONE(type) ? "high" : "med", difficulty: "med"});
    applyChanges([{kind: "task", id: t.id, after: t}], "");
    lastCourse = cid;
    if (quiet) return;
    cMsg = `Added ${title}, ${relDue(t).replace(/^Due /, "due ")}.${openDl().length < 3 ? " Add another, or choose " + (STEPS[step + 1] && STEPS[step + 1].id === "done" ? "See My Plan" : "Next") + "." : ""}`;
    show(step);
    const f = $("#obDTitle"); if (f) try { f.focus({preventScroll: true}); } catch (e) {}
  }

  // A calendar link pasted here goes to the school site it's from. Reading it needs a Studyboard account on the website (or the
  // desktop app); without one, that site's Connect sheet explains and comes back to paste it after the free account is made
  function feedGo(){
    const inp = $("#obFeed"), v = ((inp || {}).value || "").trim().replace(/^webcals?:\/\//i, "https://");
    if (!v) { say("Paste your calendar link first. Where to Find Your Calendar Link shows how."); if (inp) inp.focus(); return; }
    let L = null; try { L = ["canvas", "brightspace", "blackboard", "moodle", "schoology"].map(k => window.SBLMS && SBLMS[k]).find(x => x && x.P && x.P.feedRx && x.P.feedRx.test(v)) || null; } catch (e) { L = null; }
    if (!L) { say("That doesn't look like a Canvas or Brightspace calendar link. Check Where to Find Your Calendar Link, then copy it again."); if (inp) inp.focus(); return; }
    let reads = false; try { reads = sbActive() || !!lmsBridge(); } catch (e) { reads = false; }
    if (!reads || !L.feedConnect) { leaveTo(() => L.bsSheet()); return; }
    away = {step};
    say(`Reading your ${L.P.name} calendar…`);
    Promise.resolve(L.feedConnect(v)).then(okd => {
      // it didn't work and nothing opened over the setup: stay here (its own message says why)
      if (!okd && dlg.querySelector(".sheet.ob")) { away = null; say(""); }
      else if (!dlg.open) setTimeout(checkReturn, 250);
    }).catch(e => { console.warn("calendar link", e); if (dlg.querySelector(".sheet.ob")) { away = null; say(`Couldn't read that ${L.P.name} calendar link. Try again in a minute.`); } });
  }

  function setHours(v){
    v = Math.max(0.5, Math.min(16, Math.round(v * 2) / 2));
    state.settings = Object.assign({}, state.settings, {dailyHours: v});
    const out = $("#obHours");
    if (out) out.innerHTML = `<b>${v % 1 ? v.toFixed(1) : v}</b><span>${v === 1 ? "hour" : "hours"} a day</span>`;
    $$('.ob-chip', dlg).forEach(c => c.setAttribute("aria-pressed", String(Number(c.dataset.id) === v)));
    clearTimeout(hoursTimer); hoursTimer = setTimeout(() => { saveSettings(); scheduleRender(); }, 400);
  }

  async function setupReminders(){
    const btn = dlg.querySelector('[data-ob="reminders"]'), msg = $("#obRMsg");
    if (btn) btn.disabled = true;
    if (msg) msg.textContent = "Setting up reminders…";
    away = {step};
    let res = [];
    try { res = fire("reminders-setup").filter(x => x !== undefined && x !== null && x !== false); } catch (e) { res = []; }
    const mine = () => !!dlg.querySelector(".sheet.ob");
    if (!res.length) { away = null; remindersMsg = "Reminders aren't available on this device yet. You can turn them on later in Settings."; if (mine()) show(step); return; }
    if (!mine()) { remindersOk = true; remindersMsg = ""; return; }
    away = null;
    let ok = true, text = "";
    try {
      const vals = await Promise.all(res);
      const v = vals.find(x => x !== true && x);
      ok = vals.some(Boolean);
      if (v && typeof v === "object") { if (v.ok === false) ok = false; text = String(v.message || v.msg || ""); }
      else if (typeof v === "string") text = v;
    } catch (e) { ok = false; text = String((e && e.message) || ""); }
    remindersOk = ok;
    remindersMsg = ok ? text : (text ? text + " " : "Reminders weren't turned on. ") + "You can try again later in Settings.";
    if (mine()) show(step);
  }

  // Open another app sheet (import, AI setup, Style Shop)
  // A school site to go back to after signing in (95-lms.js): opened from the courses step, which it comes back to
  function resumeLms(){
    const L = window.SBLMS; if (!L || !L.resumeTake || !sbUser) return false;
    const id = L.resumeTake(); if (!id) return false;
    const at = STEPS.findIndex(x => x.id === "courses");
    if (at >= 0 && step !== at) { step = at; dir = 1; show(at, true); }
    leaveTo(() => L.resumeOpen(id));
    return true;
  }
  function leaveTo(fn){ away = {step}; fn(); if (!dlg.open) setTimeout(checkReturn, 250); }
  function checkReturn(){
    if (!away) return;
    if (dlg.open) return;
    const s = away.step; away = null;
    // back from making an account to connect a school site: straight to that site's Connect sheet
    if (STEPS[s] && STEPS[s].id === "courses" && resumeLms()) return;
    if (queue.length && STEPS[s] && STEPS[s].id === "courses") { nextSyllabus(); return; }
    dir = 1; show(s, true);
  }
  dlg.addEventListener("close", () => {
    if (away) { setTimeout(checkReturn, 250); return; }
    if (finishing) { finishing = false; return; }
    if (dlg.querySelector(".sheet.ob")) {
      markDone(); noteEnd();
      setTimeout(() => toast(mode === "backup" ? "No problem. Backups are in Settings whenever you want them." : mode === "more" ? "No problem. These are all in Settings too." : "Welcome setup closed. Replay it any time from Settings."), 60);
      scheduleRender();
    }
  });

  const WSPIN = "sb:welcomeSpin"; let tourNext = false;
  // plan: Open Today's Plan, so the Board opens on Today's Plan (not the Task Board) whichever it was left on
  function finish(completed, firstTask, plan){
    if (completed && plan) { ui.bview = "plan"; try { localStorage.setItem("studyboard:bview", "plan"); } catch (e) {} }
    if (completed) flushCourse();
    if (completed && !extra()) { try { if (window.SBSEM && SBSEM.suggestTimes) SBSEM.suggestTimes(since); } catch (e) { console.warn("suggested times", e); } }
    noteEnd();
    finishing = true; markDone(); clearTimeout(hoursTimer); saveSettings();
    if (dlg.open) dlg.close(); else finishing = false;
    added = []; remindersOk = false; remindersMsg = ""; deviceTab = null; queue = []; cMsg = "";
    moveCanvasesBack();
    if (!completed) { toast(mode === "backup" ? "No problem. Backups are in Settings whenever you want them." : mode === "more" ? "No problem. These are all in Settings too." : "No problem. Replay the welcome setup any time from Settings."); render(); return; }
    if (mode === "theme" && window.SBGS) SBGS.mark("theme");
    if (extra()) { render(); return; }
    ui.tab = "board"; ui.courseId = null; render(); window.scrollTo(0, 0);
    // a new student's welcome spin on the prize wheel: now, or once the App Tour they chose is finished or skipped
    // (only the first time through: a replay from Settings isn't a new student)
    if (mode === "first") try { if (tourNext) localStorage.setItem(WSPIN, "tour"); else if (typeof SBSC !== "undefined" && SBSC && SBSC.welcomeSpin) SBSC.welcomeSpin(); } catch (e) {}
    tourNext = false;
    if (firstTask) setTimeout(() => {
      const i = $("#qaIn"); if (!i) return;
      const bar = i.closest(".qa-bar");
      try { i.focus({preventScroll: true}); } catch (e) { i.focus(); }
      if (bar) { bar.scrollIntoView({block: "center", behavior: "smooth"}); bar.classList.add("ob-glow"); setTimeout(() => bar.classList.remove("ob-glow"), 2600); }
    }, 120);
  }

  /* The celebration is drawn on a canvas added to <body>, which sits under the open dialog */
  let moved = [];
  function celebrateHere(){
    const before = new Set([...document.body.children]);
    try { celebrate("check"); } catch (e) {}
    const grab = () => [...document.body.children].forEach(n => { if (n.tagName === "CANVAS" && !before.has(n) && dlg.open) { dlg.appendChild(n); n.classList.add("ob-fx"); moved.push(n); } });
    grab(); setTimeout(grab, 60); setTimeout(grab, 400);
  }
  function moveCanvasesBack(){ moved.forEach(n => { if (n.isConnected && n.parentNode === dlg) document.body.appendChild(n); }); moved = []; }

  /* When to show it */
  let poll = 0, cloudSince = 0, quoteHeld = null;
  const bootAt = Date.now();
  function settled(){
    if (cloud.on) { if (!cloudSince) cloudSince = Date.now(); } else cloudSince = 0;
    if (inPreview()) return !!cloudSince && Date.now() - cloudSince > 1500;
    if (sbConfig()) return !!sbUser && !!cloudSince && Date.now() - cloudSince > 1500;
    return Date.now() - bootAt > 1100;
  }
  function releaseQuote(){
    if (quoteHeld === null) return;
    try { if (quoteHeld) localStorage.setItem(QKEY, quoteHeld); else localStorage.removeItem(QKEY); } catch (e) {}
    quoteHeld = null;
    setTimeout(() => { try { dailyQuote(false); } catch (e) {} }, 800);
  }
  function check(){
    if (isDone()) { stop(); releaseQuote(); return; }
    if (!settled()) return;
    if (!isEmpty()) { markDone(false); stop(); releaseQuote(); return; }
    if (dlg.open || document.getElementById("qod") || document.hidden) return;
    stop(); quoteHeld = null;
    try { if (window.SBSTREAK) SBSTREAK.newUser(); } catch (e) {}
    start("first");
    // signed in on the way to connecting a school site (back from Google, Apple or Microsoft): pick up there
    if (window.SBLMS && SBLMS.resumePeek && SBLMS.resumePeek()) setTimeout(resumeLms, 200);
  }
  function stop(){ clearInterval(poll); poll = 0; }
  // kind: "first" (the essentials), "more" (the optional extras) or "all" (a replay from Settings)
  function start(kind){
    mode = ["more", "all", "backup", "theme"].includes(kind) ? kind : "first";
    const ids = {first: FIRST, more: MORE, backup: BACKUP, theme: THEME}[mode] || null;
    // (the day-2 extras skip reminders once the reminders card has set them up)
    STEPS = ALL_STEPS.filter(x => (!ids || ids.includes(x.id)) && (x.id !== "backups" || backupsHere()) && (x.id !== "pro" || proHere()) && (x.id !== "reminders" || mode !== "more" || !remGet().done));
    if (mode === "first" && !setupGet().firstRunAt) setupSet({firstRunAt: Date.now()});
    lastCourse = ""; cheered = false; finishing = false; step = 0; dir = 1; added = []; remindersOk = false; remindersMsg = ""; deviceTab = null; newColor = null; away = null; since = Date.now(); skipped = false; queue = []; cMsg = ""; show(0); }

  hook("boot", () => {
    if (isDone()) return;
    if (isEmpty()) {
      try { const today = todayISO(), prev = localStorage.getItem(QKEY) || ""; if (prev !== today) { quoteHeld = prev; localStorage.setItem(QKEY, today); } } catch (e) {}
    }
    poll = setInterval(check, 700);
    setTimeout(check, 1150);
  });

  // Someone signed up or signed in after the page loaded
  let seenUid = "";
  hook("render", () => { const u = sbUser && sbUser.id; if (!u || u === seenUid) return; seenUid = u; if (!poll && !isDone()) { poll = setInterval(check, 700); } });

  /* Settings row */
  hook("menu", () => `<button data-act="ob-replay"><span>Replay Welcome Setup<span class="sub">Courses, study hours, theme, reminders, backups and more</span></span></button>`);
  hook("act", act => {
    if (act === "ob-more-hide") { moreSet({hide: Date.now()}); render(); toast("Okay. You'll find all of these in Settings."); return true; }
    if (act === "ob-backup-hide") { bkSet({hide: Date.now()}); render(); toast("Okay. Automatic backups are in Settings whenever you want them."); return true; }
    if (act === "ob-remind-hide") { remSet({hide: Date.now()}); render(); toast("Okay. Reminders are in Settings whenever you want them."); return true; }
    // the Reminders step's own button does the same: the reminders sheet (60-reminders.js)
    if (act === "ob-remind") { remSet({done: Date.now()}); if (dlg.open) dlg.close(); render(); setTimeout(() => { if (!fire("reminders-setup").some(Boolean)) toast("Reminders are in Settings."); }, 40); return true; }
    const kind = {"ob-replay": "all", "ob-more": "more", "ob-backup": "backup", "ob-theme": "theme"}[act];
    if (!kind) return false;
    if (dlg.open) dlg.close();
    setTimeout(() => start(kind), 40);
    return true;
  });

  /* A gentle nudge for the optional setup, from the day after the welcome setup.
     It waits while the Getting Started checklist is still on the Board, so only one card shows at a time. */
  const moreDue = () => { const m = moreGet(); return !!m.at && !m.hide && !m.done && Date.now() - m.at > 20 * 3600e3 && isDone() && !(window.SBGS && SBGS.showing()); };

  /* Backups are asked about on their own, about a week after the welcome setup, once there's work worth keeping */
  const bkDue = () => { const m = moreGet(), b = bkGet(); return !!m.at && !b.hide && !b.done && Date.now() - m.at > 7 * 864e5 && isDone() && backupsHere() && !bkOnText()
    && allTasks().length + coursesArr().length >= 3 && !(window.SBSEM && SBSEM.cardDue && SBSEM.cardDue()) && !(window.SBGS && SBGS.showing()); };
  // tests: open the first run without waiting for an account's sync (there's no network in a test)
  if (window.__SB_TEST) window.SBOB.T.start = k => { try { dlg.close(); } catch (e) {} start(k); };
  window.SBOB.backupDue = bkDue;
  window.SBOB.backupsHere = backupsHere;
  window.SBOB.backupOn = () => !!bkOnText();

  /* Reminders are asked about when they first matter: a deadline is due within 48 hours and reminders were never set up.
     Only for students who had this first run (setup.firstRunAt), so nothing new shows for anyone who set up before it.
     It comes before the other cards here, since it can't wait. */
  const remOn = () => { try { if (DESK) return true; if (typeof Notification !== "undefined" && Notification.permission === "granted") return true; return !!(state.settings && state.settings.reminders); } catch (e) { return false; } };
  const dueMs = t => { const d = parse(t.due), m = /^(\d\d):(\d\d)$/.exec(t.time || ""); if (m) d.setHours(+m[1], +m[2], 0, 0); else d.setHours(23, 59, 0, 0); return d.getTime(); };
  const soonDl = () => { const now = Date.now(); return openDl().filter(t => { const at = dueMs(t); return at >= now && at - now <= 48 * 3600e3; }).sort(sortTasks)[0] || null; };
  const remDue = () => { const r = remGet(); return !r.hide && !r.done && !!setupGet().firstRunAt && isDone() && remindersHooked() && !remOn() && !!soonDl(); };
  window.SBOB.remindDue = remDue;
  hook("render", tab => {
    if (tab !== "board" || inPreview() || window.SBOB.pending() || !remDue()) return;
    const v = $("#view"), t = soonDl(); if (!v || !t || v.querySelector(".sem-card-b")) return;
    v.insertAdjacentHTML("afterbegin", `<section class="sem-card-b ob-rm-b" aria-labelledby="obRmT"><div class="sem-cb-t"><b id="obRmT">Get a Heads-Up Before It's Due</b><span>${esc(t.title)} is ${esc(relDue(t).replace(/^Due /, "due "))}. Turn on reminders and Studyboard tells you before deadlines like this one.</span></div>
      <div class="sem-cb-b"><button type="button" class="btn primary" data-act="ob-remind">Turn On Reminders</button><button type="button" class="link-btn" data-act="ob-remind-hide">Not Now</button></div></section>`);
  });

  /* The setup milestones (see setupGet at the top): 1+ course and 3+ real deadlines, and Today's Plan seen with that work in it */
  function trackSetup(tab){
    const s = setupGet(); if (!s.firstRunAt || (s.readyAt && s.planAt)) return;
    const patch = {};
    if (!s.readyAt && coursesArr().length >= 1 && deadlines().length >= 3) patch.readyAt = Date.now();
    if (!s.planAt && tab === "board" && !document.hidden && !window.SBOB.pending() && !(window.SBTOUR && SBTOUR.active()) && openDl().length) {
      const p = document.querySelector('#view .bview[data-bview="plan"] .bpane-plan');
      if (p && !p.querySelector(".bview-empty")) patch.planAt = Date.now();
    }
    if (Object.keys(patch).length) setupSet(patch);
  }
  hook("render", tab => { try { trackSetup(tab); } catch (e) { console.warn("setup milestones", e); } });
  window.SBOB.setup = () => Object.assign({}, setupGet());

  hook("render", tab => {
    if (tab !== "board" || inPreview() || window.SBOB.pending() || !bkDue()) return;
    const v = $("#view"); if (!v || v.querySelector(".sem-card-b")) return;
    const nT = allTasks().length, nC = coursesArr().length;
    v.insertAdjacentHTML("afterbegin", `<section class="sem-card-b ob-bk-b" aria-labelledby="obBkT"><div class="sem-cb-t"><b id="obBkT">Keep Your Work Safe</b><span>You've added ${nC ? `${nC} course${nC === 1 ? "" : "s"} and ` : ""}${nT} task${nT === 1 ? "" : "s"}. Turn on automatic backups to Google Drive or OneDrive so they're safe if this device is lost. It takes about a minute.</span></div>
      <div class="sem-cb-b"><button type="button" class="btn primary" data-act="ob-backup">Set Up Backups</button><button type="button" class="link-btn" data-act="ob-backup-hide">Not Now</button></div></section>`);
  });
  hook("render", tab => {
    if (tab !== "board" || inPreview() || !moreDue() || window.SBOB.pending()) return;
    const v = $("#view"); if (!v || v.querySelector(".sem-card-b") || (window.SBSEM && SBSEM.cardDue())) return;
    v.insertAdjacentHTML("afterbegin", `<section class="sem-card-b ob-more-b" aria-labelledby="obMoreT"><div class="sem-cb-t"><b id="obMoreT">A Few More Things</b><span>${remGet().done ? "Your study hours, the app and a theme" : "Your study hours, reminders, the app and a theme"}. Each takes about a minute, and all are optional.</span></div>
      <div class="sem-cb-b"><button type="button" class="btn primary" data-act="ob-more">Take a Look</button><button type="button" class="link-btn" data-act="ob-more-hide">Not Now</button></div></section>`);
  });
})();


