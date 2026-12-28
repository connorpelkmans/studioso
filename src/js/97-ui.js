/* ===== module: 97-ui.js ===== */
/* Studyboard 1.11.0 */
(() => {
  const ls = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) {} return null; };
  const svg = p => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
  const ICONS = {
    account: svg(`<circle cx="12" cy="8" r="3.6"/><path d="M4.5 20a7.5 7.5 0 0 1 15 0"/>`),
    appearance: svg(`<path d="M12 3a9 9 0 1 0 0 18c1.4 0 2-1 2-2 0-1.5-1.2-1.8-1.2-3s.9-2 2.2-2H17a4 4 0 0 0 4-4c0-4-4-7-9-7z"/><circle cx="7.5" cy="11" r="1.2" fill="currentColor"/><circle cx="10.5" cy="7" r="1.2" fill="currentColor"/><circle cx="15" cy="7.5" r="1.2" fill="currentColor"/>`),
    access: svg(`<circle cx="12" cy="4.5" r="2"/><path d="M5 8.5l7 1.5 7-1.5M12 10v4.5M12 14.5 9 21M12 14.5l3 6.5"/>`),
    autopilot: svg(`<path d="M3 12h4l3-8 4 16 3-8h4"/>`),
    study: svg(`<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 19V5M8.5 7.5h6M8.5 11h4"/>`),
    ai: svg(`<path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8z"/><path d="M18.5 15l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z"/>`),
    school: svg(`<path d="M3 9.5 12 5l9 4.5-9 4.5z"/><path d="M7 11.5V16c0 1.2 2.2 2.5 5 2.5s5-1.3 5-2.5v-4.5M21 9.5V15"/>`),
    capture: svg(`<path d="M6 9a6 6 0 1 1 12 0c0 5 2 6.5 2 6.5H4S6 14 6 9z"/><path d="M10 19a2 2 0 0 0 4 0"/>`),
    app: svg(`<circle cx="12" cy="12" r="9"/><path d="M9.6 9.4a2.5 2.5 0 0 1 4.8.9c0 1.7-2.4 2.2-2.4 3.7M12 17.2v.1"/>`),
    data: svg(`<ellipse cx="12" cy="6" rx="7.5" ry="2.8"/><path d="M4.5 6v6c0 1.5 3.4 2.8 7.5 2.8s7.5-1.3 7.5-2.8V6M4.5 12v6c0 1.5 3.4 2.8 7.5 2.8s7.5-1.3 7.5-2.8v-6"/>`)
  };
  const SEARCH_IC = svg(`<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>`);
  const BACK_IC = svg(`<path d="M15 5l-7 7 7 7"/>`);
  const CHEV = svg(`<path d="M9 5l7 7-7 7"/>`);
  const safe = (fn, d) => { try { return fn(); } catch (e) { return d; } };
  const CATS = [
    {k: "account", t: "Account",
      lead: "Your sign-in, sync and Studyboard Pro",
      sum: () => safe(() => inPreview() ? "Saved to your Claude account" : sbUser ? `Signed in as ${sbUser.email || "you"}` : sbConfig() ? "Not signed in yet" : "Saved on this device only", "Sign in and sync")},
    {k: "appearance", t: "Appearance",
      lead: "Your theme, your companion and how Studyboard moves",
      sum: () => safe(() => { const s = SKINS.find(x => x.id === styleCfg().skin) || SKINS[0], p = themePref(); return `${s.name}, ${p === "system" ? "matches your device" : p === "dark" ? "dark" : "light"}`; }, "Theme, dark mode and animations")},
    {k: "access", t: "Accessibility",
      lead: "Text size, a readable font, contrast, motion, language and spelling",
      sum: () => "Text size, contrast and language"},
    {k: "study", t: "Study Plan",
      lead: "How Today's Plan fits your work into your week",
      sum: () => safe(() => `${dailyHours()} h a day`, "Study hours and planning")},
    {k: "autopilot", t: "Autopilot",
      lead: "Missed sessions moved, a warning when time is tight, and study planned around your calendar",
      // (without Pro its switches all read Off, so the summary says so instead of promising what it isn't doing)
      sum: () => safe(() => { const v = state.settings && state.settings.autopilot; return window.SBPRO && SBPRO.locked() ? "Off. Comes with Studyboard Pro" : v && v.mode === "off" ? "Moving missed sessions is off" : "Moves missed sessions, warns when time is tight"; }, "Missed sessions, tight deadlines, calendar")},
    {k: "ai", t: "AI and Tools",
      lead: "AI helpers, search and the calculator",
      sum: () => safe(() => `AI ${aiReady() ? "on" : "off"}`, "AI, search and tools")},
    {k: "school", t: "School and Calendar",
      lead: "Bring in your school's deadlines, sync your calendar and study with classmates",
      sum: () => "School sites, syllabi, calendar and groups"},
    {k: "capture", t: "Notifications and Widgets",
      lead: "Reminders, widgets, quick ways to add tasks, and installing the app",
      sum: () => "Reminders, widgets and quick capture"},
    {k: "data", t: "Data and Backups",
      lead: "Keep a copy of your work safe, bring work in, print it, and start fresh each term",
      sum: () => "Backups, import, export and cleanup"},
    {k: "app", t: "Help and About",
      lead: "Getting started, feedback, and the small print",
      sum: () => "Tour, shortcuts, feedback and legal"}
  ];
  const CAT = Object.fromEntries(CATS.map(c => [c.k, c]));
  // Each category's groups, in order, by each row's data-act (or input id). A row's key decides its place; a row nobody
  // listed goes to its data-group's category (or a best guess) and the end of that category's first group
  const SUBS = {
    account: [["Your Account", ["sb-signin", "sb-connect", "sb-signout", "un-edit", "acct-email", "acct-pass", "pk-manage", "sb-issues"]], ["Plan and Purchases", ["plan-open", "sbc-packs", "plan-restore"]], ["Delete Account", ["acct-delete"]]],
    appearance: [["Style Shop", ["shop"]], ["What You See", ["ess-toggle"]], ["Theme", ["theme-set", "scene-moment"]], ["Companion", ["comp-open", "comp-set"]], ["Motion and Extras", ["anim-toggle", "anim-mode", "haptics", "haptic-try", "sfx", "sfxVol", "alarmVol", "fx-sounds", "daily-quote"]]],
    access: [["Reading", ["text-size", "a11y-font", "a11y-contrast"]], ["Motion", ["a11y-motion"]], ["Language", ["lang-set", "spell-set"]]],
    study: [["Your Time", ["area-open", "dailyIn", "capIn", "avail-open"]], ["Smart Planning", ["acc-toggle", "exm-toggle", "wrap-toggle"]], ["Flashcards", ["fc-timing"]], ["Progress", ["g-grades", "wkr-open", "fgs-open", "sbk-open", "snd-settings"]]],
    autopilot: [["Autopilot", ["ap-move", "ap-tight", "ap-cal"]]],
    ai: [["AI", ["ai-setup", "aivault-open"]], ["Tools", ["sx-settings", "bd-new-course", "calc-open"]]],
    school: [["School", ["sem-open", "lms-open", "import-syllabus", "school-open"]], ["Calendar", ["cal-export", "cal-sync"]], ["Study Groups", ["grp-page", "room-notices"]]],
    capture: [["Reminders", ["rm-open", "tz-shift"]], ["Quick Capture and Widgets", ["cap-try", "sbw-open"]], ["Install", ["pwa-install", "install", "desk-version"]]],
    data: [["Backups", ["cbk-go", "cbk-now", "cbk-stop", "fsb-choose", "fsb-resume", "fsb-stop", "desk-open", "desk-choose", "folder", "backup-now", "storage-protect", "restore"]], ["Import and Export", ["export", "export-json", "export-full", "import", "ia-open", "export-data", "pro-pr-open"]], ["Cleanup", ["new-term", "archive-open", "trash-open"]], ["Start Over", ["clear-all"]]],
    app: [["Getting Started", ["ob-replay", "tour-open", "tips-set", "kbd-help", "invite-friends"]], ["Feedback", ["bug-open", "errrep-toggle"]], ["About", ["legal-about", "legal-privacy", "legal-terms"]]]
  };
  const ORDER = Object.fromEntries(Object.entries(SUBS).map(([c, gs]) => [c, gs.flatMap(g => g[1])]));
  // Extra words people might search for, per row
  const SYN = {"ess-toggle": "essentials simple simpler calm more tabs menu hidden hide show all everything advanced features", "theme-set": "dark light mode night", shop: "theme colors stickers pins cards", "anim-toggle": "motion confetti", "comp-set": "companion pet stay still fixed corner move", "anim-mode": "animation motion static still saver", sfx: "sound sounds audio mute quiet noise", sfxVol: "sound audio loud quiet volume", alarmVol: "alarm focus timer pomodoro ring sound loud quiet volume", "fx-sounds": "sound chime audio mute", "text-size": "font bigger larger smaller accessibility dynamic type zoom", "lang-set": "language idioma espanol spanish translate locale", "a11y-contrast": "contrast accessibility readable calm background dim blur", "tz-shift": "timezone travel daylight saving dst clock",
    "sb-connect": "sync cloud online login", "sb-signin": "sync login", "pk-manage": "passkey face id fingerprint touch id biometric login password", "sb-issues": "conflict merge two devices edited resolve", "sb-signout": "log out logout", "plan-open": "pro upgrade subscription devices storage",
    "area-open": "major program field subject discipline degree", "bd-new-course": "milestones rubric breakdown", dailyIn: "study time plan", "ap-move": "autopilot catch up missed sessions reschedule move day off", "ap-tight": "tight on time smart reminders nudge not enough time warn", "ap-cal": "calendar sync google outlook two-way busy events plan around", capIn: "weekly limit", "wrap-toggle": "wrap up today end of day evening shutdown tomorrow first task let it go", "ai-setup": "gemini key chatbot", "sx-settings": "find ctrl k", "g-grades": "marks gpa", "wkr-open": "weekly review sunday summary recap week slipped", "fgs-open": "streak study days rest days habit gentle forgiving",
    "lms-open": "d2l lms school sites", "cal-export": "calendar ics google outlook apple", "import-syllabus": "pdf course", "sem-open": "semester first run start setup onboarding import syllabus week plan", "grp-page": "classmates share",
    "rm-open": "alerts push notify", "sbw-open": "widget tray startup desktop", "ob-replay": "tour help welcome start", "tour-open": "tour help guide orientation walkthrough tutorial", "bug-open": "bug report feedback problem issue idea support contact", "pwa-install": "home screen app",
    "fsb-choose": "google drive onedrive folder backup", folder: "google drive onedrive folder backup", "backup-now": "save backup copy device", "restore": "undo backup", "export": "download backup zip files", "export-json": "download backup data only json", "import": "upload backup", "ia-open": "anki apkg colpkg quizlet knowt todoist notion csv another app switch", "export-full": "files zip",
    "new-term": "semester archive", "trash-open": "recently deleted trash bin restore undo recover deleted", "export-data": "export csv json zip spreadsheet excel portability download my data gdpr", "clear-all": "delete reset erase"};
  // A line icon at the start of every row, by the row's key: drawn like the categories' own icons, in the category's colour, all in
  // one column so every title starts at the same place (rows had an emoji, a glowing orb or nothing before)
  const O = `<circle cx="12" cy="12" r="8.5"/>`, CAL = `<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>`, SPK = `<path d="M4 9.5v5h3.5l4.5 4v-13l-4.5 4z"/><path d="M15.5 9a4.2 4.2 0 0 1 0 6"/>`, BACKRND = `<path d="M4 12a8 8 0 1 0 2.5-5.8L4 8.5M4 4v4.5h4.5"/>`, TRAY = `<path d="M4.5 14v5A1.5 1.5 0 0 0 6 20.5h12a1.5 1.5 0 0 0 1.5-1.5v-5"/>`;
  const RIC = {
    key: `<circle cx="8" cy="15.5" r="4"/><path d="M11 12.5l8-8M16 7.5l3 3"/>`,
    out: `<path d="M14 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h8M17 8l4 4-4 4M21 12H10"/>`,
    mail: `<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M3.5 7.5 12 13l8.5-5.5"/>`,
    lock: `<rect x="5" y="11" width="14" height="9.5" rx="2"/><path d="M8 11V7.5a4 4 0 0 1 8 0V11"/>`,
    finger: `<path d="M5 14v-3a7 7 0 0 1 14 0v2M8.5 19.5C8.1 17.5 8 15.5 8 11.5a4 4 0 0 1 8 0c0 3-.1 5.5-.8 8M12 11.5c0 4 0 6-.5 9"/>`,
    cloud: `<path d="M7 18.5h10.5a4 4 0 0 0 .6-7.95A6 6 0 0 0 6.6 9.6 4.5 4.5 0 0 0 7 18.5z"/>`,
    swap: `<path d="M4 8h14l-3.5-3.5M20 16H6l3.5 3.5"/>`,
    coin: O + `<path d="M14.6 9.6c-.4-1-1.4-1.6-2.6-1.6-1.5 0-2.5.8-2.5 2s1 1.7 2.5 2 2.5.8 2.5 2-1 2-2.5 2c-1.2 0-2.2-.6-2.6-1.6M12 6.5V8M12 16v1.5"/>`,
    back: BACKRND, past: BACKRND + `<path d="M12 8v4.5l3 1.5"/>`,
    trash: `<path d="M4 7h16M9.5 7V4.5h5V7M6.5 7l.8 12a1.5 1.5 0 0 0 1.5 1.5h6.4a1.5 1.5 0 0 0 1.5-1.5l.8-12M10 11v5.5M14 11v5.5"/>`,
    star: `<path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9-5.2-2.8-5.2 2.8 1-5.9-4.3-4.1 5.9-.8z"/>`,
    eye: `<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/>`,
    half: O + `<path d="M12 3.5v17a8.5 8.5 0 0 0 0-17z" fill="currentColor"/>`,
    bag: `<path d="M5 8h14l1 12.5H4z"/><path d="M8.5 10.5V7a3.5 3.5 0 0 1 7 0v3.5"/>`,
    sunrise: `<path d="M3 18h18M6 18a6 6 0 0 1 12 0M12 4v4M4.5 9.5l2 2M19.5 9.5l-2 2"/>`,
    sprout: `<path d="M12 21v-9M12 12c0-3.5-2.5-6-7-6 0 4.5 2.5 6 7 6zM12 14c0-3 2.2-5.2 7-5.2 0 4-2.5 5.2-7 5.2z"/>`,
    pin: `<path d="M9 3.5h6l-1 6 3.5 3.5h-11L10 9.5zM12 13v7.5"/>`,
    play: O + `<path d="M10 8.5l5.5 3.5-5.5 3.5z"/>`, pause: O + `<path d="M10 9v6M14 9v6"/>`,
    picture: `<rect x="3.5" y="4.5" width="17" height="15" rx="2"/><path d="M4 16.5l4.5-4.5 4 4 2.5-2.5 5 5"/><circle cx="15.5" cy="8.8" r="1.3"/>`,
    party: `<path d="M4 20l4.5-11 6.5 6.5z"/><path d="M14 8c0-2 1-3.5 3-3.5M16.5 11.5c1.5-1 3-.8 4 .2M11.5 4v.1M20.5 7.5v.1M19 16v.1"/>`,
    vol: SPK, sound: SPK + `<path d="M18 6.5a8 8 0 0 1 0 11"/>`,
    alarm: `<circle cx="12" cy="13" r="7.5"/><path d="M12 9v4l2.5 2M4 5.5l2.5-2M20 5.5l-2.5-2"/>`,
    music: `<path d="M9 18V5.5l10-2V16"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/>`,
    buzz: `<rect x="8" y="4" width="8" height="16" rx="2"/><path d="M4.5 9v6M19.5 9v6"/>`,
    quote: `<path d="M5 5h14a1.5 1.5 0 0 1 1.5 1.5v8A1.5 1.5 0 0 1 19 16h-7l-4.5 4v-4H5a1.5 1.5 0 0 1-1.5-1.5v-8A1.5 1.5 0 0 1 5 5z"/>`,
    size: `<path d="M3 18 8 6l5 12M4.8 14h6.4M14.5 18l3.2-8 3.3 8M15.6 15.5h4.2"/>`,
    font: `<path d="M6 19l6-14 6 14M8.2 14h7.6"/>`,
    glasses: `<circle cx="7" cy="14.5" r="3.5"/><circle cx="17" cy="14.5" r="3.5"/><path d="M10.5 14.2c.8-.7 2.2-.7 3 0M3.5 13.5l2-6.5M20.5 13.5l-2-6.5"/>`,
    globe: O + `<path d="M3.5 12h17M12 3.5c2.5 2.3 3.6 5.2 3.6 8.5s-1.1 6.2-3.6 8.5c-2.5-2.3-3.6-5.2-3.6-8.5S9.5 5.8 12 3.5z"/>`,
    spell: `<path d="M4 13 7.5 4 11 13M5.2 10h4.6M14.5 8.5V4h2.7a2.2 2.2 0 0 1 0 4.5zM11.5 17l3 3 6-6.5"/>`,
    clock: O + `<path d="M12 7v5l3.3 2"/>`, cal: CAL, calok: CAL + `<path d="M9 15l2 2 4-4"/>`,
    compass: O + `<path d="M15.5 8.5l-2 5-5 2 2-5z"/>`,
    trend: `<path d="M4 19.5h16M5 15l4.5-4.5 3.5 3L20 6.5M15.5 6.5H20V11"/>`,
    exam: `<path d="M6 3.5h9l3 3v14H6z"/><path d="M9 10.5l1.5 1.5 3-3M9 16h6"/>`,
    moon: `<path d="M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10z"/>`,
    ahead: `<path d="M4 12h11M11 7.5l4.5 4.5-4.5 4.5M20 5v14"/>`,
    glass: `<path d="M6.5 3.5h11M6.5 20.5h11M8 3.5c0 5 4 5 4 8.5s-4 3.5-4 8.5M16 3.5c0 5-4 5-4 8.5s4 3.5 4 8.5"/>`,
    bars: `<path d="M5 20v-6M12 20V5M19 20v-9"/>`,
    list: `<rect x="4.5" y="4" width="15" height="16.5" rx="2"/><path d="M8.5 9h7M8.5 13h7M8.5 17h4"/>`,
    cards: `<rect x="7.5" y="7.5" width="13" height="12" rx="2"/><path d="M4 15.5V6a2 2 0 0 1 2-2h10.5"/>`,
    flame: `<path d="M12 3c.5 3.5 5.5 5.5 5.5 11a5.5 5.5 0 0 1-11 0c0-2.2 1-3.7 2.2-4.8.2 1.5 1 2.3 1.8 2.5C10.2 8.5 10.5 5.5 12 3z"/>`,
    book: `<path d="M5 4.5A1.5 1.5 0 0 1 6.5 3H19v18H6.5A1.5 1.5 0 0 1 5 19.5zM8.5 3v18M12 8h3.5"/>`,
    phones: `<path d="M4 16v-3a8 8 0 0 1 16 0v3"/><rect x="3.5" y="14.5" width="4" height="6" rx="1.5"/><rect x="16.5" y="14.5" width="4" height="6" rx="1.5"/>`,
    search: `<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>`,
    steps: `<path d="M6 4v13.5A1.5 1.5 0 0 0 7.5 19H11M6 8.5h5M14.5 8.5H20M14.5 19H20"/>`,
    calc: `<rect x="5" y="3" width="14" height="18" rx="2.5"/><path d="M8.5 7.5h7M8.5 12h.1M12 12h.1M15.5 12h.1M8.5 16.5h.1M12 16.5h.1M15.5 16.5h.1"/>`,
    print: `<path d="M7 8V3.5h10V8M7 17H4.5v-7a2 2 0 0 1 2-2h11a2 2 0 0 1 2 2v7H17M7 14h10v6.5H7z"/>`,
    building: `<path d="M3.5 20.5h17M5.5 20.5V10L12 5.5l6.5 4.5v10.5M10 20.5v-5h4v5M12 2.5v3"/>`,
    link: `<path d="M10 14a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1"/><path d="M14 10a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1"/>`,
    doc: `<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 12.5h6M9 16.5h6"/>`,
    sync: `<path d="M20 11a8 8 0 0 0-14.2-5L4 8M4 3v5h5M4 13a8 8 0 0 0 14.2 5L20 16M20 21v-5h-5"/>`,
    people: `<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c1-3.5 3.5-5 6.5-5s5.5 1.5 6.5 5M16 4.5a3.5 3.5 0 0 1 0 7M18 15c2 .6 3.2 2.2 3.8 5"/>`,
    horn: `<path d="M4 10v4h3l8 4V6l-8 4zM18.5 9.5a3.5 3.5 0 0 1 0 5M8 14.5l1 5h2.5l-.8-3.5"/>`,
    bolt: `<path d="M13 3 5 13.5h6L10 21l8-10.5h-6z"/>`,
    tiles: `<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>`,
    phone: `<rect x="6.5" y="2.5" width="11" height="19" rx="2.5"/><path d="M12 7v7M9.5 11.5 12 14l2.5-2.5"/>`,
    laptop: `<rect x="5" y="5" width="14" height="10" rx="1.5"/><path d="M2.5 19h19"/>`,
    folder: `<path d="M3.5 7A1.5 1.5 0 0 1 5 5.5h4L11 8h8a1.5 1.5 0 0 1 1.5 1.5v8A1.5 1.5 0 0 1 19 19H5a1.5 1.5 0 0 1-1.5-1.5z"/>`,
    save: `<path d="M5 4h11l4 4v12H4V5a1 1 0 0 1 1-1zM8 4v5h7V4M8 20v-6h8v6"/>`,
    shield: `<path d="M12 3l7.5 3v5.5c0 4.5-3 8-7.5 9.5-4.5-1.5-7.5-5-7.5-9.5V6z"/><path d="M9 12l2.2 2.2L15 10"/>`,
    up: `<path d="M12 15V4M8 8l4-4 4 4"/>` + TRAY, down: `<path d="M12 4v11M8 11l4 4 4-4"/>` + TRAY,
    box: `<path d="M3.5 4.5h17v4h-17zM5 8.5V20h14V8.5M10 12.5h4"/>`,
    table: `<rect x="3.5" y="4.5" width="17" height="15" rx="2"/><path d="M3.5 9.5h17M3.5 14.5h17M9.5 4.5v15"/>`,
    plus: O + `<path d="M12 8v8M8 12h8"/>`, info: O + `<path d="M12 11v5.5M12 7.5v.1"/>`,
    warn: `<path d="M12 4 2.8 19.5h18.4z"/><path d="M12 10v4.5M12 17v.1"/>`,
    map: `<path d="M9 4 3.5 6.5V20L9 17.5l6 2.5 5.5-2.5V4L15 6.5zM9 4v13.5M15 6.5V20"/>`,
    bulb: `<path d="M9 17.5c0-2-3-3.5-3-7.5a6 6 0 0 1 12 0c0 4-3 5.5-3 7.5zM9.5 20.5h5"/>`,
    keys: `<rect x="2.5" y="6" width="19" height="12" rx="2.5"/><path d="M6.5 10h.1M10 10h.1M14 10h.1M17.5 10h.1M8 14h8"/>`,
    gift: `<path d="M5 11.5v9h14v-9M3.5 7.5h17v4h-17zM12 7.5v13M12 7.5C9 7.5 7.5 6 8 4.5s3.5-.5 4 3c.5-3.5 3.5-4.5 4-3s-1 3-4 3z"/>`,
    bug: `<path d="M8 10a4 4 0 0 1 8 0v5a4 4 0 0 1-8 0zM12 10v9M4 13h4M16 13h4M5 8l3 2M19 8l-3 2M5 19l3-2.5M19 19l-3-2.5M9.5 6.5 8 4.5M14.5 6.5l1.5-2"/>`,
    signal: `<path d="M12 14v6.5M8.5 9.5a5 5 0 0 0 0 7M15.5 9.5a5 5 0 0 1 0 7M5.5 6.5a9.5 9.5 0 0 0 0 13M18.5 6.5a9.5 9.5 0 0 1 0 13"/>`
  };
  const RIC_OF = {"sb-signin": "key", "sb-connect": "cloud", "sb-signout": "out", "acct-email": "mail", "acct-pass": "lock", "pk-manage": "finger", "sb-issues": "swap", "plan-open": "star", "sbc-packs": "coin", "plan-restore": "back", "acct-delete": "trash",
    "ess-toggle": "eye", "theme-set": "half", shop: "bag", "scene-moment": "sunrise", "comp-open": "sprout", "comp-set": "pin", "anim-motion": "picture", "anim-celebrate": "party", "anim-quotes": "quote", "anim-mode": "play", "daily-quote": "quote", haptics: "buzz", sfx: "sound", sfxVol: "vol", alarmVol: "alarm", "fx-sounds": "music",
    "text-size": "size", "a11y-font": "font", "a11y-contrast": "glasses", "a11y-motion": "pause", "lang-set": "globe", "spell-set": "spell",
    "area-open": "cap", dailyIn: "clock", capIn: "cal", "avail-open": "calok", "led-toggle": "compass", "acc-toggle": "trend", "exm-toggle": "exam", "wrap-toggle": "moon", "ap-move": "ahead", "ap-tight": "glass", "ap-cal": "cal", "g-grades": "bars", "wkr-open": "list", "fc-timing": "cards", "fgs-open": "flame", "sbk-open": "book", "snd-settings": "phones",
    "ai-setup": "ai", "aivault-open": "lock", "sx-settings": "search", "bd-new-course": "steps", "calc-open": "calc", "pro-pr-open": "print",
    "sem-open": "building", "lms-open": "link", "import-syllabus": "doc", "school-open": "cal", "cal-export": "sync", "cal-sync": "sync", "grp-page": "people", "room-notices": "horn",
    "rm-open": "bell", "tz-shift": "globe", "cap-try": "bolt", "sbw-open": "tiles", "pwa-install": "phone", install: "phone", "desk-version": "laptop",
    "cbk-go": "cloud", "cbk-now": "cloud", "cbk-stop": "cloud", "fsb-choose": "folder", "fsb-resume": "folder", "fsb-stop": "folder", "desk-open": "folder", "desk-choose": "folder", folder: "folder", "backup-now": "save", "storage-protect": "shield", restore: "past",
    export: "up", "export-json": "up", "export-full": "box", import: "down", "ia-open": "swap", "export-data": "table", "new-term": "plus", "archive-open": "box", "trash-open": "trash", "clear-all": "warn",
    "ob-replay": "back", "tour-open": "map", "tips-set": "bulb", "kbd-help": "keys", "invite-friends": "gift", "usage-toggle": "bars", "bug-open": "bug", "errrep-toggle": "signal", "legal-about": "info", "legal-privacy": "shield", "legal-terms": "doc"};
  const PICTO = /^\s*(?:(?:\p{Extended_Pictographic}|\p{Regional_Indicator})\uFE0F?)+\s*/u;
  function addIcon(r, cat){
    if (r.querySelector(".us-ri") || r.dataset.usTop) return;
    const own = r.querySelector(":scope > .plan-row-ic, :scope > span:first-child > .ai-ic:first-child"); if (own) own.remove();
    const k = RIC_OF[rowKey(r).find(x => RIC_OF[x])], ic = RIC[k] ? svg(RIC[k]) : ICONS[{cap: "school", ai: "ai", bell: "capture"}[k] || cat];
    // the title: the first element that starts with its own words (before its .sub line)
    const t = [r].concat([...r.querySelectorAll("span, b, strong, label")]).find(x => !x.classList.contains("sub") && x.firstChild && x.firstChild.nodeType === 3 && x.firstChild.data.trim());
    if (!t || !ic) return;
    t.firstChild.data = t.firstChild.data.replace(PICTO, "");
    // the icon and the title's words go in one box, so the icon stands on the title's line in rows that stack the title and its line
    // (it's placed in the row's own first column: 107-polish-app.css)
    const box = document.createElement("span"); box.className = "us-ttl";
    box.innerHTML = `<span class="us-ri" aria-hidden="true">${ic}</span>`;
    t.insertBefore(box, t.firstChild); box.appendChild(box.nextSibling); r.classList.add("us-r");
    // a PRO (or similar) badge right after the title stays on the title's line
    while (box.nextSibling && (box.nextSibling.nodeType === 3 ? !box.nextSibling.data.trim() : box.nextSibling.nodeType === 1 && !box.nextSibling.classList.contains("sub") && /badge|pro|tag|pill/i.test(box.nextSibling.className))) box.appendChild(box.nextSibling);
  }
  // One rule for the line under a title: a single sentence or phrase has no period at its end, two or more keep theirs
  function tidyLine(el){
    const all = el.textContent.trim(); if (!/[^.]\.$/.test(all) || /[.!?]\s+\S/.test(all)) return;
    const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); let last = null;
    for (let n; (n = w.nextNode());) if (n.data.trim()) last = n;
    if (last) last.data = last.data.replace(/\.\s*$/, "");
  }
  const KEY_CAT = {};
  Object.entries(ORDER).forEach(([c, ks]) => ks.forEach(k => { KEY_CAT[k] = c; }));
  const ALIAS = {account: "account", sync: "account", plan: "account", pro: "account", devices: "account",
    appearance: "appearance", style: "appearance", theme: "appearance", look: "appearance", access: "access", language: "access",
    study: "study", grades: "study", autopilot: "autopilot", focus: "study", ai: "ai", search: "ai", tools: "ai",
    capture: "capture", notifications: "capture", reminders: "capture", widgets: "capture",
    school: "school", calendar: "school", lms: "school", groups: "school",
    app: "app", help: "app", about: "app",
    data: "data", backups: "data", backup: "data"};
  const PREFIX = [[/^(sb|plan|dev|acct|pro)-/, "account"], [/^(fsb|desk|backup)-/, "data"], [/^(bs|cv|canvas|bb|lms|cal|grp)-/, "school"],
    [/^(rm|sbw|pwa|cap)-/, "capture"], [/^(ob|tour|legal|bug)-/, "app"], [/^(sx|ai|calc)-/, "ai"], [/^ap-/, "autopilot"], [/^(pomo|g|wkr)-/, "study"], [/^(scene|shop|anim|theme|style|comp)-/, "appearance"], [/^(lang|spell|a11y|text)-/, "access"]];
  function rowKey(r){
    const acts = [r.dataset.act].concat([...r.querySelectorAll("[data-act]")].map(x => x.dataset.act)).filter(Boolean);
    const inp = r.querySelector("input[id]");
    const t = (r.textContent || "").toLowerCase();
    const keys = acts.slice();
    if (r.dataset.usKey) keys.push(r.dataset.usKey);   // rows whose button comes and goes (Time Zone) name their place
    if (inp) keys.push(inp.id);
    if (!acts.length) {
      if (/automatic backups|studyboard folder/.test(t)) keys.push("folder");
      else if (/install/.test(t)) keys.push("install");
      else if (/studyboard for (mac|windows)|version/.test(t)) keys.push("desk-version");
    }
    return keys;
  }
  function catOf(r){
    const keys = rowKey(r);
    for (const k of keys) if (KEY_CAT[k]) return KEY_CAT[k];
    const g = r.dataset.group || safe(() => r.querySelector("[data-group]").dataset.group, "");
    if (g && ALIAS[String(g).toLowerCase()]) return ALIAS[String(g).toLowerCase()];
    for (const k of keys) for (const [re, c] of PREFIX) if (re.test(k)) return c;
    const t = (r.textContent || "").toLowerCase();
    if (/backup|restore/.test(t)) return "data";
    if (/sign in|account|supabase|sync/.test(t)) return "account";
    return "app";
  }
  const rankOf = (r, c) => { const ks = rowKey(r), o = ORDER[c] || []; const i = Math.min(...ks.map(k => { const j = o.indexOf(k); return j < 0 ? 999 : j; }).concat(999)); return i; };

  const phone = () => !!(window.matchMedia && matchMedia("(max-width:719px)").matches);
  const LAST = "studyboard:setCat";

  const origMenu = menuSheet;
  menuSheet = function(){
    const old = dlg.open ? dlg.querySelector(".us") : null;
    const prev = old ? usState() : usRestore; usRestore = null;
    usBuilding = true; let r;
    try { r = origMenu.apply(this, arguments); } finally { usBuilding = false; }
    try { organize(prev); } catch (e) { console.warn("settings layout", e); }
    if (prev && prev.act && !old) { const b = dlg.querySelector(`.us [data-act="${CSS.escape(prev.act)}"]`); if (b) try { b.focus({preventScroll: true}); } catch (e) {} }
    return r;
  };

  /* Back to Settings. A sheet opened from a Settings row (Keyboard Shortcuts, Daily Goal, a backup...) used to take Settings' place, so Esc
     or its X closed everything and Settings had to be found again. It now gets a Back arrow, and leaving it the way you leave a sheet
     (Esc, its X, Done or Cancel, a tap outside, Back, or saving it) brings Settings back on the same section, scrolled where it was,
     with the row you came from focused. A sheet that closes because its action went somewhere else (another page, another pop-up)
     leaves Settings closed. A sheet opened from that sheet leads back to Settings too. */
  // (many rows close Settings first and open their sheet a moment later: usRow remembers the row pressed, for up to a second)
  let usFrom = null, usBuilding = false, usLeave = false, usRestore = null, usRow = null;
  function usState(){
    const w = dlg.open && dlg.querySelector(".us"); if (!w) return null;
    const a = document.activeElement, row = a && w.contains(a) ? a.closest("[data-act]") : null;
    return {cat: w.dataset.cat, view: w.dataset.view, q: (w.querySelector(".us-q") || {}).value || "", top: (w.querySelector(".us-main") || {}).scrollTop || 0, act: row ? row.dataset.act : ""};
  }
  const origOpen = openSheet;
  openSheet = function(){
    const was = dlg.open ? dlg.firstElementChild : null, row = !dlg.open && usRow && performance.now() - usRow.at < 1000 ? usRow.st : null;
    const from = usBuilding ? null : usState() || row; usRow = null;
    const chain = !from && !!usFrom && !!was && was === usFrom.node;
    const r = origOpen.apply(this, arguments);
    if (usBuilding || !(from || chain)) { usFrom = null; return r; }
    usFrom = Object.assign({}, from || usFrom, {node: dlg.firstElementChild}); usLeave = false;
    const hd = usFrom.node && usFrom.node.querySelector(".sheet-head, .g2-sheet-head");
    if (hd && !hd.querySelector(".us-ret")) hd.insertAdjacentHTML("afterbegin", `<button type="button" class="icon-btn us-ret" aria-label="Back to Settings" title="Back to Settings">${BACK_IC}</button>`);
    return r;
  };
  // how the sheet is being left: its own close and save buttons, Back, or Enter in its form
  dlg.addEventListener("click", e => {
    if (!e.target.closest) return;
    const row = e.target.closest(".us-pane [data-act]");
    if (row && !usBuilding) { const st = usState(); if (st) usRow = {st: Object.assign(st, {act: row.dataset.act}), at: performance.now()}; }
    if (!usFrom) return;
    if (e.target.closest(".us-ret")) { e.preventDefault(); e.stopPropagation(); usLeave = true; dlg.close(); return; }
    if (e.target.closest('[data-act="close"], [data-submit]')) usLeave = true;
  }, true);
  dlg.addEventListener("keydown", e => { if (usFrom && e.key === "Enter" && e.target.closest && e.target.closest("form input")) usLeave = true; }, true);
  // Esc and a tap outside are marked by keepAway (01-render.js), which its own close listener clears: this runs first (capture, on document)
  document.addEventListener("close", e => {
    // (a close event that comes once a sheet is already showing again is the one before it: a row that closes Settings, then opens its sheet)
    if (e.target !== dlg || !usFrom || dlg.open) return;
    const st = usFrom, leave = usLeave || keepAway, mine = dlg.contains(st.node);
    usFrom = null; usLeave = false;
    if (!leave || !mine) return;
    setTimeout(() => { if (dlg.open || document.querySelector("dialog[open]")) return; usRestore = st; try { menuSheet(); } catch (x) { usRestore = null; console.warn(x); } }, 0);
  }, true);

  function organize(prev){
    const sheet = dlg.querySelector(".sheet"), body = sheet && sheet.querySelector(".sheet-body"), list = body && body.querySelector(".menu-list");
    if (!list || body.querySelector(".us")) return;
    const note = body.querySelector(":scope > p.summary-sub");
    const buckets = Object.fromEntries(CATS.map(c => [c.k, []]));
    [...list.children].forEach((r, i) => { const c = catOf(r); r.dataset.usCat = c; buckets[c].push({r, i, n: rankOf(r, c)}); try { addIcon(r, c); r.querySelectorAll(".sub").forEach(tidyLine); } catch (e) {} });
    const cats = CATS.filter(c => buckets[c.k].length);
    sheet.classList.add("us-sheet");
    const wrap = document.createElement("div");
    wrap.className = "us";
    wrap.innerHTML = `<div class="us-nav">
        <label class="us-search">${SEARCH_IC}<input type="search" class="us-q" placeholder="Search Settings" aria-label="Search settings" autocomplete="off" data-noenter></label>
        <div class="us-cats" role="tablist" aria-label="Settings categories" aria-orientation="vertical">${cats.map(c => `<button type="button" role="tab" class="us-cat" data-us="${c.k}" id="usTab-${c.k}" aria-controls="usPane-${c.k}" aria-selected="false"><span class="us-ic">${ICONS[c.k]}</span><span class="us-ct"><b>${esc(c.t)}</b><span class="us-cs">${esc(c.sum())}</span></span><span class="us-chev">${CHEV}</span></button>`).join("")}</div>
      </div>
      <div class="us-main"><p class="us-empty" hidden>Nothing matches that. Try another word, like “backup” or “dark”.</p></div>`;
    const main = wrap.querySelector(".us-main");
    cats.forEach(c => {
      const sec = document.createElement("section");
      sec.className = "us-pane"; sec.dataset.us = c.k; sec.id = "usPane-" + c.k;
      sec.setAttribute("role", "tabpanel"); sec.setAttribute("aria-labelledby", "usTab-" + c.k);
      sec.innerHTML = `<div class="us-title"><span class="us-ic">${ICONS[c.k]}</span><div><h3>${esc(c.t)}</h3><p class="mini">${esc(c.lead)}</p></div></div>`;
      const all = buckets[c.k].sort((a, b) => a.n - b.n || a.i - b.i);
      // Rows marked data-us-top (the storage meter) sit above the section's tabs, so they're always in view
      const top = all.filter(({r}) => r.dataset.usTop);
      if (top.length) { const ml = document.createElement("div"); ml.className = "menu-list us-top"; top.forEach(({r}) => ml.appendChild(r)); sec.appendChild(ml); }
      const sorted = all.filter(({r}) => !r.dataset.usTop);
      sorted.forEach(({r}) => { if (r.dataset.act === "clear-all" || r.querySelector('[data-act="clear-all"]')) r.classList.add("us-danger"); });
      const spec = SUBS[c.k];
      if (spec) {
        const groups = spec.map(([name, keys]) => ({name, keys, rows: []}));
        sorted.forEach(({r}) => {
          const ks = rowKey(r); let g = groups.find(x => ks.some(k => x.keys.includes(k)));
          // (not into What You See, which holds just Show Everything: 99-essentials.js)
          if (!g) { g = groups.find(x => x.name !== "What You See") || groups[0]; console.warn("Settings row not in SUBS." + c.k + ", shown under " + g.name + ":", ks.join(",") || (r.textContent || "").trim().slice(0, 40)); }
          g.rows.push(r);
        });
        // Every group shows at once, each under its own heading, so nothing hides behind a tab
        const live = groups.filter(g => g.rows.length);
        live.forEach((g, i) => {
          const ml = document.createElement("div"); ml.className = "menu-list us-group" + (/^(Delete Account|Start Over)$/.test(g.name) ? " us-danger-g" : ""); ml.dataset.sub = i;
          if (live.length > 1) { const h = document.createElement("h4"); h.className = "us-gh"; h.id = `usG-${c.k}-${i}`; h.textContent = g.name; ml.setAttribute("aria-labelledby", h.id); ml.setAttribute("role", "group"); sec.appendChild(h); }
          g.rows.forEach(r => ml.appendChild(r)); sec.appendChild(ml);
        });
      } else { const ml = document.createElement("div"); ml.className = "menu-list"; sorted.forEach(({r}) => ml.appendChild(r)); sec.appendChild(ml); }
      if (c.k === "data" && note) sec.appendChild(note);
      main.appendChild(sec);
    });
    if (note && note.parentNode === body) (main.querySelector('[data-us="data"]') || main).appendChild(note);
    list.remove();
    body.appendChild(wrap);
    const hd = sheet.querySelector(".sheet-head"), h2 = hd && hd.querySelector("h2");
    if (hd && !hd.querySelector(".us-back")) hd.insertAdjacentHTML("afterbegin", `<button type="button" class="icon-btn us-back" aria-label="Back to all settings" title="Back">${BACK_IC}</button>`);
    const q = wrap.querySelector(".us-q"), empty = wrap.querySelector(".us-empty");
    // (the title changes with the section, so it's fitted again: a long name like Notifications and Widgets steps down to one line)
    const setHead = () => { if (h2) h2.textContent = phone() && wrap.dataset.view === "cat" && !wrap.classList.contains("searching") ? CAT[wrap.dataset.cat].t : "Settings"; try { fitSheetTitle(); } catch (e) {} };
    const select = (k, view, keepScroll) => {
      if (!CAT[k] || !buckets[k].length) k = cats[0].k;
      wrap.dataset.cat = k; wrap.dataset.view = view || "cat";
      wrap.querySelectorAll(".us-cat").forEach(b => { const on = b.dataset.us === k; b.setAttribute("aria-selected", on); b.tabIndex = on ? 0 : -1; });
      wrap.querySelectorAll(".us-pane").forEach(p => p.classList.toggle("on", p.dataset.us === k));
      if (!keepScroll) { main.scrollTop = 0; body.scrollTop = 0; }
      ls(LAST, k); setHead();
    };
    const search = v => {
      const words = String(v || "").toLowerCase().split(/\s+/).filter(Boolean);
      wrap.classList.toggle("searching", !!words.length);
      let any = false;
      wrap.querySelectorAll(".us-pane").forEach(p => {
        const c = CAT[p.dataset.us], hay0 = c.t.toLowerCase();
        let n = 0;
        p.querySelectorAll(":scope > .menu-list > *").forEach(r => {
          const hay = hay0 + " " + (r.textContent || "").toLowerCase() + " " + rowKey(r).map(k => SYN[k] || "").join(" ");
          const hit = !words.length || words.every(w => hay.includes(w));
          r.classList.toggle("us-miss", !hit); if (hit) n++;
        });
        p.querySelectorAll(":scope > .menu-list.us-group").forEach(l => { const miss = !!words.length && ![...l.children].some(r => !r.classList.contains("us-miss")); l.classList.toggle("us-miss", miss); const h = l.previousElementSibling; if (h && h.classList.contains("us-gh")) h.classList.toggle("us-miss", miss); });
        const hitPane = !!words.length && n > 0;
        p.classList.toggle("us-hit", hitPane); if (hitPane) any = true;
        const tab = wrap.querySelector(`.us-cat[data-us="${p.dataset.us}"]`); if (tab) tab.classList.toggle("us-has", hitPane);
      });
      empty.hidden = !words.length || any;
      setHead();
    };
    const pickSub = (pane, i) => {
      pane.querySelectorAll(".us-sub-tab").forEach(t => { const on = Number(t.dataset.sub) === i; t.setAttribute("aria-selected", on); t.tabIndex = on ? 0 : -1; });
      pane.querySelectorAll(":scope > .us-sub").forEach(l => l.classList.toggle("on", Number(l.dataset.sub) === i));
    };
    wrap.addEventListener("click", e => {
      const st = e.target.closest(".us-sub-tab");
      if (st) { pickSub(st.closest(".us-pane"), Number(st.dataset.sub)); return; }
      const b = e.target.closest(".us-cat"); if (!b) return;
      if (q.value) { q.value = ""; search(""); }
      select(b.dataset.us, "cat");
      if (phone() && e.detail === 0 && back) back.focus();
    });
    wrap.querySelector(".us-cats").addEventListener("keydown", e => {
      if (!/^(ArrowDown|ArrowUp|Home|End)$/.test(e.key)) return;
      const tabs = [...wrap.querySelectorAll(".us-cat")], i = tabs.indexOf(document.activeElement); if (i < 0) return;
      e.preventDefault();
      const j = e.key === "Home" ? 0 : e.key === "End" ? tabs.length - 1 : (i + (e.key === "ArrowDown" ? 1 : -1) + tabs.length) % tabs.length;
      tabs[j].focus(); if (!phone()) select(tabs[j].dataset.us, "cat");
    });
    wrap.addEventListener("keydown", e => {
      const t = e.target.closest && e.target.closest(".us-sub-tab"); if (!t || !/^(ArrowLeft|ArrowRight|Home|End)$/.test(e.key)) return;
      const tabs = [...t.parentNode.querySelectorAll(".us-sub-tab")], i = tabs.indexOf(t);
      const j = e.key === "Home" ? 0 : e.key === "End" ? tabs.length - 1 : (i + (e.key === "ArrowRight" ? 1 : -1) + tabs.length) % tabs.length;
      e.preventDefault(); tabs[j].focus(); tabs[j].click();
    });
    q.addEventListener("input", () => search(q.value));
    q.addEventListener("keydown", e => { if (e.key === "Escape" && q.value) { e.preventDefault(); e.stopPropagation(); q.value = ""; search(""); } });
    const back = hd && hd.querySelector(".us-back");
    if (back) back.addEventListener("click", e => { e.stopPropagation(); if (q.value) { q.value = ""; search(""); } select(wrap.dataset.cat, "home"); const t = wrap.querySelector(`.us-cat[data-us="${wrap.dataset.cat}"]`); if (t && e.detail === 0) t.focus(); });
    sheet.addEventListener("keydown", e => { if (e.key === "Escape" && phone() && wrap.dataset.view === "cat" && e.target !== q) { e.preventDefault(); e.stopPropagation(); select(wrap.dataset.cat, "home"); } });
    const start = (prev && prev.cat) || ls(LAST) || cats[0].k;
    select(start, prev ? prev.view : "home", !!prev);
    if (prev && prev.q) { q.value = prev.q; search(prev.q); }
    if (prev) requestAnimationFrame(() => { main.scrollTop = prev.top; });
    // A fresh Settings sheet starts in Search Settings (not on Close) with a mouse or trackpad; touch screens (phones,
    // iPads) skip it so the on-screen keyboard only comes up when you tap the search box
    else if (window.matchMedia && matchMedia("(min-width:601px) and (hover:hover) and (pointer:fine)").matches) { try { q.focus({preventScroll: true}); } catch (e) {} }
  }

  // (Phones: pulling a sheet down by its top bar to close it is shared by every sheet, 99-feel.js)

  // Show one settings row (for other modules and tests)
  function reveal(sel){
    const el = typeof sel === "string" ? dlg.querySelector(sel) : sel; if (!el) return null;
    const wrap = el.closest(".us"), pane = el.closest(".us-pane");
    if (wrap && pane) { const tab = wrap.querySelector(`.us-cat[data-us="${pane.dataset.us}"]`); if (tab && tab.getAttribute("aria-selected") !== "true" || wrap.dataset.view !== "cat") tab && tab.click(); }
    const sub = el.closest(".us-sub"); if (sub && pane) { const st = pane.querySelector(`.us-sub-tab[data-sub="${sub.dataset.sub}"]`); if (st && st.getAttribute("aria-selected") !== "true") st.click(); }
    el.scrollIntoView && el.scrollIntoView({block: "nearest"});
    return el;
  }
  window.SBUI = Object.assign(window.SBUI || {}, {settingsCats: () => CATS.map(c => c.k), reveal, catOf});
})();


/* A page header whose title wraps (a long deck or quiz name on a phone, say "Studying Nervous System Terms"): the title takes its
   own full-width line, and the count, credits and buttons share the row under it, so the title isn't squeezed into a narrow
   column beside them. Measured after each redraw (and on resize), so a title that fits on one line keeps its row. */
(() => {
  const fit = () => {
    document.querySelectorAll("#view .view-head").forEach(h => {
      const t = h.querySelector(":scope > h2"); if (!t || h.children.length < 2) return;
      h.classList.remove("vh-stack");
      if (!t.offsetWidth) return;
      const lh = parseFloat(getComputedStyle(t).lineHeight) || t.offsetHeight;
      if (t.offsetHeight > lh * 1.5) h.classList.add("vh-stack");
    });
  };
  hook("render", fit);
  let q = 0; addEventListener("resize", () => { if (!q) q = requestAnimationFrame(() => { q = 0; fit(); }); });
})();
