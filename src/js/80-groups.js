/* ===== module: 80-groups.js ===== */
/* Studyboard 1.11 */
(() => {
  /* Connection */
  const stub = () => window.__sbGroupsStub || null;
  const cli = () => { const s = stub(); return s ? s.client : (sbActive() ? sb : null); };
  const me = () => { const s = stub(); return s ? s.user : sbUser; };
  const online = () => !!cli() && !!me();
  const myId = () => (me() || {}).id || "";

  function gErr(e){
    const m = String((e && (e.message || e.error_description || e.details)) || e || "");
    const code = String((e && e.code) || "");
    if (/fetch|network|Load failed|timed? ?out/i.test(m)) return new Error("Couldn't reach Studyboard. Check your internet connection and try again.");
    if (/SB_TERMS_NEEDED/.test(m)) return Object.assign(new Error("Confirm that you have the right to share this first."), {terms: true});
    if (["42P01", "42883", "PGRST202", "PGRST205", "PGRST200"].includes(code) || /does not exist|Could not find the (function|table)|schema cache/i.test(m))
      return Object.assign(new Error(srvSetup("Study Groups", "groups.sql")), {setup: true});
    if (/Sign in first|JWT|not authenticated/i.test(m)) return new Error("Sign in to Studyboard first, then try again.");
    if (code === "42501" || /row-level security|permission denied/i.test(m)) return new Error("You don't have permission to do that in this group.");
    if (code === "PGRST116") return new Error("That item isn't there anymore. It may have been removed.");
    if (/group_items_kind_check/.test(m)) return Object.assign(new Error(srvSetup("Sharing this with the group", "groups.sql")), {setup: true});
    if (code === "23514" || /check constraint|too long/i.test(m)) return new Error("That's too long or empty. Shorten it and try again.");
    return new Error(m.replace(/^SB_[A-Z0-9_]+:\s*/, "").slice(0, 160) || "Something went wrong. Try again.");
  }
  const q = async p => { let r; try { r = await p; } catch(e) { throw gErr(e); } if (r && r.error) throw gErr(r.error); return r ? r.data : null; };
  const first = r => (Array.isArray(r) ? r[0] : r) || null;

  // How many messages a group opens with, and how many more each Show Older Messages brings
  const MSG_STEP = 150;
  // The whole data layer
  const api = {
    profile: () => q(cli().from("study_profiles").select("display_name").eq("user_id", myId()).maybeSingle()),
    setProfile: name => q(cli().from("study_profiles").upsert({user_id: myId(), display_name: name}, {onConflict: "user_id"})),
    shareDeck: (deckId, name, data, count) => q(cli().rpc("share_deck", {p_deck_id: deckId, p_name: name, p_data: data, p_count: count})),
    getDeck: async code => first(await q(cli().rpc("get_shared_deck", {p_code: code}))),
    myShares: () => q(cli().from("shared_decks").select("code,deck_id,name,card_count,updated_at").eq("owner_id", myId()).order("updated_at", {ascending: false})),
    stopShare: code => q(cli().from("shared_decks").delete().eq("code", code).eq("owner_id", myId())),
    groups: () => q(cli().from("study_groups").select("*").order("created_at")),
    members: ids => q(cli().from("group_members").select("group_id,user_id,role,display_name,joined_at").in("group_id", ids).order("joined_at")),
    stamps: ids => q(cli().from("group_items").select("id,group_id,kind,user_id,ref_id,updated_at").in("group_id", ids)),
    items: gid => q(cli().from("group_items").select("*").eq("group_id", gid).order("created_at", {ascending: false})),
    // The newest n. The server gives at most 1,000 rows at a time, so a longer history is read in parts
    messages: async (gid, n) => {
      const part = () => cli().from("group_messages").select("*").eq("group_id", gid).order("created_at", {ascending: false});
      const rows = await q(part().limit(Math.min(n || MSG_STEP, 1000))) || [];
      while (rows.length < (n || 0) && rows.length % 1000 === 0 && rows.length) { const more = await q(part().range(rows.length, Math.min(n, rows.length + 1000) - 1)) || []; if (!more.length) break; rows.push(...more); }
      return rows;
    },
    // Pinned ones on their own, so they stay at the top however old they are
    pins: gid => q(cli().from("group_messages").select("*").eq("group_id", gid).eq("pinned", true).order("created_at", {ascending: false}).limit(50)),
    group: gid => q(cli().from("study_groups").select("*").eq("id", gid).maybeSingle()),
    // A group's icon is one small shared item (a hidden "link" row titled __icon__)
    icons: ids => q(cli().from("group_items").select("id,group_id,data").eq("kind", "link").eq("title", "__icon__").in("group_id", ids)),
    // 1.12 extras (quiz scores, study sessions, weekly challenge, check-ins, reactions)
    scores: async gid => { try { return await q(cli().rpc("group_quiz_board", {p_group: gid})); } catch(e) { if (!e.setup) throw e; return q(cli().from("group_quiz_scores").select("*").eq("group_id", gid)); } },
    rsvps: gid => q(cli().from("group_rsvps").select("*").eq("group_id", gid)),
    stats: (gid, since) => q(cli().from("group_stats").select("*").eq("group_id", gid).gte("week", since)),
    checkins: (gid, since) => q(cli().from("group_checkins").select("*").eq("group_id", gid).gte("day", since)),
    reactions: gid => q(cli().from("group_reactions").select("message_id,user_id,kind").eq("group_id", gid).limit(3000)),
    // shown: "name" or "anon"; left out, a score already posted keeps its choice
    submitScore: async (item, right, total, shown) => {
      const a = {p_item: item, p_correct: right, p_total: total};
      if (!shown) return q(cli().rpc("submit_quiz_score", a));
      try { return await q(cli().rpc("submit_quiz_score", Object.assign({p_shown: shown}, a))); }
      catch(e) { if (e.setup && shown === "name") return q(cli().rpc("submit_quiz_score", a)); throw e.setup ? new Error("Anonymous scores need the latest groups.sql on the server. " + srvSetup("This", "groups.sql")) : e; }
    },
    scoreShown: (item, shown) => q(cli().rpc("set_quiz_score_shown", {p_item: item, p_shown: shown})),
    rsvp: (item, status) => q(cli().rpc("set_rsvp", {p_item: item, p_status: status})),
    report: (gid, week, focus, quizzes) => q(cli().rpc("group_report", {p_group: gid, p_week: week, p_focus: focus, p_quizzes: quizzes})),
    checkin: (gid, day, plan, done) => q(cli().rpc("group_checkin", {p_group: gid, p_day: day, p_plan: plan, p_done: done})),
    react: (msg, kind) => q(cli().rpc("toggle_reaction", {p_msg: msg, p_kind: kind})),
    pin: (msg, on) => q(cli().rpc("pin_message", {p_msg: msg, p_pin: on})),
    createGroup: (name, course) => q(cli().rpc("create_group", {p_name: name, p_course: course})),
    setGroupKind: (gid, kind, due) => q(cli().rpc("set_group_kind", {p_group: gid, p_kind: kind, p_due: due || null})),
    preview: async code => first(await q(cli().rpc("group_preview", {p_code: code}))),
    join: code => q(cli().rpc("join_group", {p_code: code})),
    newCode: gid => q(cli().rpc("new_group_code", {p_group: gid})),
    updateGroup: (gid, patch) => q(cli().from("study_groups").update(patch).eq("id", gid)),
    deleteGroup: gid => q(cli().from("study_groups").delete().eq("id", gid)),
    // A deleted group is kept for 30 days on the server (groups.sql)
    deletedGroups: () => q(cli().rpc("my_deleted_groups")),
    restoreGroup: gid => q(cli().rpc("restore_group", {p_group: gid})),
    removeMember: (gid, uidv) => q(cli().from("group_members").delete().eq("group_id", gid).eq("user_id", uidv)),
    addItems: rows => q(cli().from("group_items").insert(rows).select()),
    updateItem: (id, patch) => q(cli().from("group_items").update(patch).eq("id", id).select().single()),
    removeItem: id => q(cli().from("group_items").delete().eq("id", id)),
    post: (gid, body) => q(cli().from("group_messages").insert({group_id: gid, body}).select().single()),
    unpost: id => q(cli().from("group_messages").delete().eq("id", id)),
    // Safety (supabase-moderation.sql)
    fileReport: row => q(cli().from("group_reports").insert(row)),
    blocks: () => q(cli().from("group_blocks").select("blocked_id").eq("blocker_id", myId())),
    block: id => q(cli().from("group_blocks").insert({blocked_id: id})),
    unblock: id => q(cli().from("group_blocks").delete().eq("blocker_id", myId()).eq("blocked_id", id)),
    listen(gid, cb){
      const c = cli(); if (!c || typeof c.channel !== "function") return () => {};
      const ch = c.channel("sbg-" + gid + "-" + uid());
      ["group_items", "group_messages", "group_members"].forEach(t => {
        ch.on("postgres_changes", {event: "*", schema: "public", table: t, filter: "group_id=eq." + gid}, p => cb(t, p));
        ch.on("postgres_changes", {event: "DELETE", schema: "public", table: t}, p => cb(t, p, true));
      });
      ch.on("postgres_changes", {event: "*", schema: "public", table: "study_groups", filter: "id=eq." + gid}, p => cb("study_groups", p));
      const ctl = {up: false, stop: () => { try { c.removeChannel(ch); } catch(e) {} }};
      try { ch.subscribe(st => { const was = ctl.up; ctl.up = st === "SUBSCRIBED"; if (ctl.up && !was) cb("joined"); else if (!ctl.up && was) cb("dropped"); }); } catch(e) {}
      const stop = () => ctl.stop(); stop.ctl = ctl;
      return stop;
    },
    ptLists: gid => q(cli().from("group_task_lists").select("*").eq("group_id", gid).order("created_at")),
    ptTasks: gid => q(cli().from("group_tasks").select("*").eq("group_id", gid).eq("deleted", false).order("position").limit(3000)),
    ptMine: () => q(cli().from("group_tasks").select("*").eq("assignee_id", myId()).eq("deleted", false).or("status.neq.done,completed_at.gte." + new Date(Date.now() - 14 * 864e5).toISOString()).limit(500)),
    ptListsIn: ids => q(cli().from("group_task_lists").select("id,group_id,title,course_code,archived,created_by").in("group_id", ids)),
    ptNewList: (gid, title, course) => q(cli().rpc("create_task_list", {p_group: gid, p_title: title, p_course: course})),
    ptUpdList: (id, patch) => q(cli().rpc("update_task_list", {p_list: id, p_patch: patch})),
    ptDelList: id => q(cli().rpc("delete_task_list", {p_list: id})),
    ptAdd: (list, title, who, due, notes, prio) => q(cli().rpc("add_group_task", {p_list: list, p_title: title, p_assignee: who, p_due: due, p_notes: notes, p_priority: prio})),
    ptUpd: (id, patch) => q(cli().rpc("update_group_task", {p_task: id, p_patch: patch})),
    ptTask: id => q(cli().from("group_tasks").select("*").eq("id", id).maybeSingle()),
    ptMove: (id, dir) => q(cli().rpc("move_group_task", {p_task: id, p_dir: dir})),
    ptDel: id => q(cli().rpc("delete_group_task", {p_task: id})),
    // 1.15 contribution check-in
    peerMine: gid => q(cli().from("group_peer_ratings").select("to_user,score,note,updated_at").eq("group_id", gid).eq("from_user", myId())),
    peerSubmit: (gid, to, score, note) => q(cli().rpc("submit_peer", {p_group: gid, p_to: to, p_score: score, p_note: note})),
    peerSummary: gid => q(cli().rpc("peer_summary", {p_group: gid})),
    // 1.15 most missed (anonymous)
    reportMisses: (gid, rows) => q(cli().rpc("report_misses", {p_group: gid, p_rows: rows})),
    forgetMisses: gid => q(cli().rpc("forget_misses", {p_group: gid})),
    topMisses: gid => q(cli().rpc("top_misses", {p_group: gid, p_limit: 10})),
    // A third channel for the Project Task tables, opened only once they are known to exist
    listenTasks(gid, cb){
      const c = cli(); if (!c || typeof c.channel !== "function") return () => {};
      const ch = c.channel("sbt-" + gid + "-" + uid());
      ["group_task_lists", "group_tasks"].forEach(t => ch.on("postgres_changes", {event: "*", schema: "public", table: t, filter: "group_id=eq." + gid}, () => cb()));
      ch.on("postgres_changes", {event: "DELETE", schema: "public", table: "group_task_lists"}, () => cb());
      try { ch.subscribe(); } catch(e) {}
      return () => { try { c.removeChannel(ch); } catch(e) {} };
    },
    // A second channel for the 1.12 tables, only opened once they are known to exist
    listenExtras(gid, cb){
      const c = cli(); if (!c || typeof c.channel !== "function") return () => {};
      const ch = c.channel("sbx-" + gid + "-" + uid());
      ["group_quiz_scores", "group_rsvps", "group_stats", "group_checkins", "group_reactions"].forEach(t => {
        ch.on("postgres_changes", {event: "*", schema: "public", table: t, filter: "group_id=eq." + gid}, () => cb());
        ch.on("postgres_changes", {event: "DELETE", schema: "public", table: t}, () => cb());
      });
      try { ch.subscribe(); } catch(e) {}
      return () => { try { c.removeChannel(ch); } catch(e) {} };
    }
  };

  /* Project Tasks */
  /*GT-START*/
  const GTL = (() => {
    const LIM = {lists: 20, listsAll: 40, tasks: 200, title: 200, listTitle: 80, notes: 1000, course: 40};
    const dayNum = s => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(s || "")); return m ? Date.UTC(+m[1], +m[2] - 1, +m[3]) / 864e5 : NaN; };
    const isDay = s => Number.isFinite(dayNum(s));
    const diff = (a, b) => dayNum(b) - dayNum(a);
    const addDays = (s, n) => new Date((dayNum(s) + n) * 864e5).toISOString().slice(0, 10);
    const localISO = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    const open = t => t && !t.deleted && t.status !== "done";
    function due(d, today){
      if (!isDay(d)) return {k: "none", n: null, soon: false, late: false};
      const n = diff(today, d);
      return {k: n < 0 ? "overdue" : n === 0 ? "today" : n === 1 ? "tomorrow" : n <= 3 ? "soon" : "later", n, soon: n >= 0 && n <= 3, late: n < 0};
    }
    function dueLabel(d, today, wd, md){
      const c = due(d, today);
      if (c.k === "none") return "No date";
      if (c.k === "overdue") return c.n === -1 ? "Due yesterday" : `${-c.n}d overdue`;
      if (c.k === "today") return "Due today";
      if (c.k === "tomorrow") return "Due tomorrow";
      return c.n <= 6 ? `Due ${wd(d)}` : `Due ${md(d)}`;
    }
    const byPos = (a, b) => (a.position - b.position) || String(a.created_at || "").localeCompare(String(b.created_at || "")) || String(a.id).localeCompare(String(b.id));
    const order = tasks => {
      const live = tasks.filter(t => !t.deleted);
      return live.filter(t => t.status !== "done").sort(byPos).concat(live.filter(t => t.status === "done").sort((a, b) => String(b.completed_at || "").localeCompare(String(a.completed_at || "")) || byPos(a, b)));
    };
    function filter(tasks, f, me, today){
      const live = tasks.filter(t => !t.deleted);
      const pick = f === "mine" ? t => t.assignee_id === me && t.status !== "done"
        : f === "unassigned" ? t => !t.assignee_id && t.status !== "done"
        : f === "overdue" ? t => t.status !== "done" && due(t.due_at, today).late
        : f === "done" ? t => t.status === "done"
        : () => true;
      return order(live.filter(pick));
    }
    const counts = (tasks, me, today) => ({all: tasks.filter(t => !t.deleted).length, mine: filter(tasks, "mine", me, today).length, unassigned: filter(tasks, "unassigned", me, today).length,
      overdue: filter(tasks, "overdue", me, today).length, done: filter(tasks, "done", me, today).length});
    function progress(tasks){
      const live = tasks.filter(t => !t.deleted), done = live.filter(t => t.status === "done").length;
      return {done, total: live.length, pct: live.length ? Math.round(done / live.length * 100) : 0};
    }
    function workload(tasks, members, today){
      const live = tasks.filter(t => !t.deleted), ids = new Set(members.map(m => m.user_id));
      const rows = members.map(m => {
        const mine = live.filter(t => t.assignee_id === m.user_id);
        return {id: m.user_id, name: m.display_name || "Member", open: mine.filter(t => t.status !== "done").length, done: mine.filter(t => t.status === "done").length,
          overdue: mine.filter(t => t.status !== "done" && due(t.due_at, today).late).length};
      }).sort((a, b) => (b.open - a.open) || a.name.localeCompare(b.name));
      const unassigned = live.filter(t => t.status !== "done" && (!t.assignee_id || !ids.has(t.assignee_id))).length;
      const hi = rows[0], lo = rows[rows.length - 1];
      const uneven = rows.length > 1 && hi.open - lo.open >= 3 ? {hi: hi.name, lo: lo.name, gap: hi.open - lo.open} : null;
      return {rows, unassigned, uneven};
    }
    const canReassign = (t, me, owner) => !t.assignee_id || t.assignee_id === me || !!owner;
    const canDeleteTask = (t, me, owner) => !!owner || (!!t.created_by && t.created_by === me);
    const canDeleteList = (l, me, owner) => !!owner || (!!l.created_by && l.created_by === me);
    const canAddTask = (tasks, listId) => tasks.filter(t => !t.deleted && t.list_id === listId).length < LIM.tasks;
    const canAddList = lists => lists.filter(l => !l.archived).length < LIM.lists && lists.length < LIM.listsAll;
    const clamp = (s, n) => String(s == null ? "" : s).replace(/\s+/g, " ").trim().slice(0, n);
    function applyPatch(t, patch, me, nowIso){
      const n = Object.assign({}, t);
      ["title", "notes", "status", "assignee_id", "due_at", "priority", "reviewer_id"].forEach(k => { if (k in patch) n[k] = patch[k]; });
      if (n.status === "done" && t.status !== "done") { n.completed_at = nowIso; n.completed_by = me; }
      else if (n.status !== "done") { n.completed_at = null; n.completed_by = null; }
      n.updated_at = nowIso; n.updated_by = me;
      return n;
    }
    function reconcile(local, server, pending){
      const keep = new Map(local.filter(t => pending.has(t.id)).map(t => [t.id, t]));
      const out = server.map(t => keep.get(t.id) || t);
      local.forEach(t => { if (t._tmp && pending.has(t.id) && !out.some(x => x.id === t.id)) out.push(t); });
      return out;
    }
    function deriveMine(tasks, lists, groupName, gid, me, withDone){
      const L = new Map(lists.map(l => [l.id, l])), cut = Date.now() - 14 * 864e5;
      const recentDone = t => withDone && t && !t.deleted && t.status === "done" && Date.parse(t.completed_at) >= cut;
      return tasks.filter(t => (open(t) || recentDone(t)) && t.assignee_id === me && !t._tmp && L.has(t.list_id) && !L.get(t.list_id).archived).map(t => {
        const l = L.get(t.list_id);
        return {id: t.id, gid, listId: t.list_id, title: t.title, due: isDay(t.due_at) ? String(t.due_at).slice(0, 10) : "", status: t.status, hours: 1, priority: t.priority || "",
          courseCode: l.course_code || "", listTitle: l.title, groupName: groupName || "", badge: "Group: " + (l.title || groupName || "Study group"), notes: t.notes || "", by: t.updated_by || t.created_by || ""};
      }).sort((a, b) => (a.due || "9999").localeCompare(b.due || "9999") || a.title.localeCompare(b.title));
    }
    function newlyAssigned(prev, next, me, seen){
      const had = new Set(prev.filter(t => t.assignee_id === me).map(t => t.id));
      return next.filter(t => open(t) && t.assignee_id === me && !had.has(t.id) && !seen.has(t.id) && t.updated_by && t.updated_by !== me && !t._tmp);
    }
    function weekDue(rows, today){
      let week = 0, late = 0, tomorrow = 0;
      rows.forEach(r => { const c = due(r.due, today); if (c.k === "overdue") late++; else if (c.k !== "none" && c.n <= 6) week++; if (c.k === "tomorrow") tomorrow++; });
      return {week, late, tomorrow};
    }
    function move(tasks, id, dir){
      const live = tasks.filter(t => !t.deleted).sort(byPos), me = live.find(t => t.id === id); if (!me) return {};
      const pos = new Map(live.map((t, i) => [t.id, i + 1]));
      const same = live.filter(t => (t.status === "done") === (me.status === "done")), i = same.findIndex(t => t.id === id), j = i + (dir < 0 ? -1 : 1);
      if (j < 0 || j >= same.length) return {};
      const a = same[i].id, b = same[j].id, pa = pos.get(a); pos.set(a, pos.get(b)); pos.set(b, pa);
      const out = {}; live.forEach(t => { if (t.position !== pos.get(t.id)) out[t.id] = pos.get(t.id); });
      return out;
    }
    const nextListId = (lists, cur, showArchived) => {
      const vis = lists.filter(l => showArchived || !l.archived);
      return vis.some(l => l.id === cur) ? cur : (vis[0] || {}).id || "";
    };
    return {LIM, dayNum, isDay, diff, addDays, localISO, due, dueLabel, order, filter, counts, progress, workload, canReassign, canDeleteTask, canDeleteList, canAddTask, canAddList,
      clamp, applyPatch, reconcile, move, deriveMine, newlyAssigned, weekDue, nextListId};
  })();
  /*GT-END*/

  /* Group kinds (1.15) */
  /*GK-START*/
  const GK = (() => {
    const TABS = {
      // Most-used first: what you come for, then the chat, then the occasional tabs, Members last
      study: [["study", "Study"], ["chat", "Chat"], ["sessions", "Sessions"], ["challenge", "Challenge"], ["boards", "Shared"], ["members", "Members"]],
      project: [["overview", "Overview"], ["tasks", "Tasks"], ["chat", "Chat"], ["files", "Files"], ["meetings", "Meetings"], ["boards", "Shared"], ["members", "Members"]]
    };
    const ROLES = [["lead", "Lead"], ["researcher", "Researcher"], ["editor", "Editor"], ["presenter", "Presenter"], ["designer", "Designer"]];
    const LIM = {question: 300, detail: 1000, answer: 1000, linkTitle: 120, linkNote: 200, minutes: 2000, actions: 12, peerNote: 300};
    const kindOf = g => g && g.kind === "project" ? "project" : "study";
    const tabsFor = kind => TABS[kind === "project" ? "project" : "study"];
    const tabIds = kind => tabsFor(kind).map(t => t[0]);
    const roleLabel = key => (ROLES.find(r => r[0] === key) || [0, ""])[1];
    function countdown(due, today){
      if (!GTL.isDay(due)) return {k: "none", n: null, label: "No due date yet"};
      const n = GTL.diff(today, due);
      if (n < 0) return {k: "overdue", n, label: n === -1 ? "Due yesterday" : `${-n} days overdue`};
      if (n === 0) return {k: "today", n, label: "Due today"};
      return {k: "left", n, label: n === 1 ? "1 day left" : `${n} days left`};
    }
    const STEPS = [["Agree on the topic and who does what", 0.06], ["Research and collect sources", 0.28], ["Outline it and split the sections", 0.42], ["Write a first draft of every section", 0.66], ["Put it together and review it as a team", 0.84], ["Final polish and hand it in", 1]];
    function planFromDue(due, today){
      if (!GTL.isDay(due) || GTL.diff(today, due) < 0) return [];
      const span = GTL.diff(today, due);
      let last = today;
      return STEPS.map(([title, f]) => {
        let d = GTL.addDays(today, Math.round(span * f));
        if (GTL.diff(last, d) < 0) d = last;
        if (GTL.diff(d, due) < 0) d = due;
        last = d;
        return {title, due: d};
      });
    }
    function overview(tasks, members, today){
      const live = tasks.filter(t => !t.deleted), pr = GTL.progress(live), wl = GTL.workload(live, members, today);
      const behind = wl.rows.filter(r => r.overdue > 0).sort((a, b) => b.overdue - a.overdue || a.name.localeCompare(b.name));
      return {progress: pr, open: live.filter(t => t.status !== "done").length, behind, unassigned: wl.unassigned, uneven: wl.uneven};
    }
    const myTasks = (tasks, me) => tasks.filter(t => !t.deleted && t.status !== "done" && t.assignee_id === me)
      .sort((a, b) => (a.due_at || "9999").localeCompare(b.due_at || "9999") || String(a.title).localeCompare(String(b.title)));
    function board(tasks){
      const live = GTL.order(tasks.filter(t => !t.deleted));
      return {todo: live.filter(t => t.status === "todo"), doing: live.filter(t => t.status === "doing" || t.status === "review"), done: live.filter(t => t.status === "done")};
    }
    function battle(scores, members){
      const rows = members.map(m => {
        const mine = scores.filter(s => s.user_id === m.user_id && s.best_total > 0);
        const correct = mine.reduce((a, s) => a + s.best_correct, 0), total = mine.reduce((a, s) => a + s.best_total, 0);
        const pct = mine.length ? Math.round(mine.reduce((a, s) => a + s.best_correct / s.best_total, 0) / mine.length * 100) : 0;
        return {id: m.user_id, name: m.display_name || "Member", taken: mine.length, pct, correct, total};
      });
      return rows.sort((a, b) => (b.taken > 0) - (a.taken > 0) || b.pct - a.pct || b.taken - a.taken || a.name.localeCompare(b.name));
    }
    function answerText(q){
      if (!q) return "";
      if (q.type === "short") return String(q.answer || "");
      const o = Array.isArray(q.options) ? q.options : [], c = Array.isArray(q.correct) ? q.correct : [];
      return q.type === "order" ? c.map(i => o[i]).filter(Boolean).join(" \u2192 ") : c.map(i => o[i]).filter(Boolean).join("; ");
    }
    function topMisses(rows, items){
      const by = new Map(items.map(it => [it.id, it])), out = [];
      (rows || []).forEach(r => {
        const it = by.get(r.item_id), d = (it && it.data) || {}, id = String(r.mkey || "").slice(2); let text = "", answer = "", kind = "";
        if (it && it.kind === "deck" && /^c:/.test(r.mkey)) { const c = (Array.isArray(d.cards) ? d.cards : []).find(x => x.id === id); if (c) { kind = "card"; text = c.front; answer = c.back; } }
        else if (it && it.kind === "quiz" && /^q:/.test(r.mkey)) { const q = ((d.quiz && d.quiz.questions) || []).find(x => x.id === id); if (q) { kind = "question"; text = q.stem; answer = answerText(q); } }
        if (!kind || !String(text || "").trim()) return;
        out.push({kind, text: String(text).slice(0, 300), answer: String(answer || "").slice(0, 300), source: String(it.title || ""), itemId: it.id, key: r.mkey, missed: r.members_missed | 0, total: r.total_misses | 0, tried: r.members_tried | 0});
      });
      return out.sort((a, b) => b.missed - a.missed || b.total - a.total || a.text.localeCompare(b.text));
    }
    function answersOf(items, qid, bestId){
      return items.filter(x => x.kind === "answer" && x.ref_id === qid).sort((a, b) => (b.id === bestId) - (a.id === bestId) || String(a.created_at).localeCompare(String(b.created_at)));
    }
    const questionsOf = items => items.filter(x => x.kind === "qa").sort((a, b) => ((a.data && a.data.solved) ? 1 : 0) - ((b.data && b.data.solved) ? 1 : 0) || String(b.created_at).localeCompare(String(a.created_at)));
    function parseActions(text, members){
      return String(text || "").split(/\r?\n/).map(l => l.replace(/^\s*(?:[-*•]|\d+[.)])\s*/, "").trim()).filter(Boolean).slice(0, LIM.actions).map(l => {
        const m = /^([^:]{1,40}):\s*(.+)$/.exec(l);
        if (m) {
          const nm = m[1].trim().toLowerCase(), who = members.find(x => { const d = String(x.display_name || "").toLowerCase(); return d && (d === nm || d.split(/\s+/)[0] === nm); });
          if (who) return {text: m[2].trim().slice(0, 200), who: who.user_id};
        }
        return {text: l.slice(0, 200), who: ""};
      });
    }
    const peerOpen = (due, today) => !GTL.isDay(due) || GTL.diff(today, due) <= 14;
    const peerLabels = [[1, "Hardly helped"], [2, "Did a little"], [3, "Did their share"], [4, "Did more than their share"], [5, "Carried a lot"]];
    const hostOf = url => { try { return new URL(url).hostname.replace(/^www\./, ""); } catch(e) { return ""; } };
    return {TABS, ROLES, LIM, kindOf, tabsFor, tabIds, roleLabel, countdown, planFromDue, overview, myTasks, board, battle, answerText, topMisses, answersOf, questionsOf, parseActions, peerOpen, peerLabels, hostOf};
  })();
  /*GK-END*/

  /* Small helpers */
  const S = {groups: null, members: {}, items: {}, msgs: {}, busy: false, err: "", setup: false, loadingG: {}, errG: {},
    name: undefined, shares: null, sharesBusy: false, unsub: null, subGid: null, drafts: {}, changed: {}, pushQ: new Set(), pushT: 0, linkChecked: {}, linkNew: {},
    ext: {}, lb: {}, rep: {}, repT: 0, extT: 0, unsubX: null, subX: null, pick: "", blocked: new Set(), blocksFor: "",
    pt: {}, peer: {}, miss: {}, ptPend: new Map(), ptT: 0, unsubT: null, subT: null, mine: {}, mineFor: "", mineAt: 0, mineBusy: false, mineOff: false, tab: {},
    pins: {}, msgN: {}, msgMore: {}};
  const str = (x, n) => String(x == null ? "" : x).slice(0, n);
  const hashOf = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); };
  const plural = (n, w, ws) => `${n} ${n === 1 ? w : (ws || w + "s")}`;
  // Hints say what the hand does: a mouse clicks, a finger taps
  const tapWord = () => matchMedia("(pointer:coarse)").matches ? "Tap" : "Click";
  const ts = x => new Date(x || 0).getTime() || 0;
  const initials = n => { const w = String(n || "?").trim().split(/\s+/).filter(Boolean); return ((w[0] || "?")[0] + (w.length > 1 ? w[w.length - 1][0] : "")).toUpperCase(); };
  const hueOf = s => COLORS[parseInt(hashOf(String(s || "x")), 36) % COLORS.length];
  // My own picture is a headshot of the companion I have selected
  const faceCache = {};
  function faceOfMember(uid2){
    if (!uid2) return "";
    for (const k in S.members) { const m = (S.members[k] || []).find(x => x.user_id === uid2 && x.face); if (m) return faceHtml(m.face, m.face_wear); }
    return "";
  }
  // A companion's face by its id (a friend's, from their profile), wearing what its owner has on it (98-companion.js wearCode)
  function faceHtml(id, wear){
    if (!id || !/^[a-z0-9-]{1,40}$/.test(id)) return "";
    const C = window.SBCOMP; if (!C || typeof C.headWith !== "function") return "";
    // (drawn again once its theme's art is here, or gone)
    const key = [id, wear || "", C.drawn(id)].join("|");
    if (faceCache[key] == null) {
      const draw = w => { let h = ""; try { h = C.headWith(id, w); } catch(e) {} return typeof h === "string" && h.length < 60000 && !/<\s*script|\son\w+=/i.test(h) ? h : ""; };
      faceCache[key] = (draw(wear) || draw("")).replace(/\bid="([^"]+)"/g, 'id="$1-m"').replace(/url\(#([^)]+)\)/g, "url(#$1-m)").replace(/href="#([^"]+)"/g, 'href="#$1-m"');
    }
    return faceCache[key];
  }
  function myFace(){
    const C = window.SBCOMP; if (!C) return "";
    try {
      const h = typeof C.head === "function" ? C.head() : "";
      return typeof h === "string" && h && h.length < 60000 && !/<\s*script|\son\w+=/i.test(h) ? h : "";
    } catch(e) { return ""; }
  }
  // The group's icon
  const iconItem = g => (S.items[g.id] || []).find(x => x.kind === "link" && x.title === "__icon__" && x.data && STICKERS[x.data.icon]);
  const iconKey = g => { const it = iconItem(g); return it ? it.data.icon : (S.icons && S.icons[g.id] && STICKERS[S.icons[g.id].key] ? S.icons[g.id].key : ""); };
  async function setGroupIcon(g, key){
    const it = iconItem(g), known = S.icons && S.icons[g.id], id = it ? it.id : known ? known.id : "";
    if (!key) { if (id) { await api.removeItem(id); if (S.items[g.id]) S.items[g.id] = S.items[g.id].filter(x => x.id !== id); } if (S.icons) delete S.icons[g.id]; return; }
    if (id) { const row = await api.updateItem(id, {title: "__icon__", data: {v: 1, icon: key}}); if (it) Object.assign(it, row || {data: {v: 1, icon: key}}); }
    else { const rows = await api.addItems([{group_id: g.id, kind: "link", ref_id: "", title: "__icon__", data: {v: 1, icon: key}}]); if (rows && rows[0]) { addRows(g.id, rows); (S.icons = S.icons || {})[g.id] = {id: rows[0].id, key}; return; } }
    (S.icons = S.icons || {})[g.id] = {id: id || (S.icons[g.id] || {}).id, key};
  }
  const iconTile = g => { const k = iconKey(g); return k ? `<span class="grp-ic" aria-hidden="true">${stickerSvg(k)}</span>` : ""; };
  // The round icon on a group's card and header
  const ringIcon = g => { const k = iconKey(g); return k ? stickerSvg(k) : `<span class="g2-sym">${isProj(g) ? I_CUBE : ICON_GROUP}</span>`; };
  // Each member's colour in a group (picked when they join; Members tab to change)
  const MEMBER_COLORS = ["#E5484D", "#F76B15", "#E2A50B", "#30A46C", "#12A594", "#0090FF", "#3E63DD", "#8E4EC6", "#D6409F", "#6E5240"];
  // Spoken and hover names, so the swatches aren't ten buttons all called "Pick this color"
  const MC_NAMES = {"#E5484D": "Red", "#F76B15": "Orange", "#E2A50B": "Yellow", "#30A46C": "Green", "#12A594": "Teal", "#0090FF": "Sky Blue", "#3E63DD": "Blue", "#8E4EC6": "Purple", "#D6409F": "Pink", "#6E5240": "Brown"};
  // A member's colour
  const okColor = c => /^#[0-9A-F]{6}$/i.test(c || "");
  const memberHue = (gid, id, name) => {
    const ms = gid ? S.members[gid] || [] : [], m = id ? ms.find(x => x.user_id === id) : null;
    if (m && okColor(m.color)) return m.color;
    if (m) {
      const used = new Set(ms.filter(x => okColor(x.color)).map(x => String(x.color).toUpperCase())), left = MEMBER_COLORS.filter(c => !used.has(c));
      const order = ms.filter(x => !okColor(x.color)).slice().sort((a, b) => String(a.joined_at || "").localeCompare(String(b.joined_at || "")) || String(a.user_id).localeCompare(String(b.user_id)));
      const i = order.findIndex(x => x.user_id === id);
      if (left.length && i >= 0) return left[i % left.length];
    }
    return hueOf(id || name);
  };
  // A member's picture (their companion, or initials) in their colour
  const inkOn = c => { if (!okColor(c)) return "#fff"; const [r, g, b] = [1, 3, 5].map(i => parseInt(c.substr(i, 2), 16) / 255).map(v => v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.45 ? "#1F2430" : "#fff"; };
  const av = (name, id, gid, face) => { const f = id && id === myId() ? myFace() : faceHtml(face) || faceOfMember(id), raw = memberHue(gid != null ? gid : (ui.tab === "groups" ? ui.grp : ""), id, name), c = esc(raw);
    return f ? `<span class="grp-av is-comp" style="--c:${c}" data-mc="${c}" aria-hidden="true">${f}</span>` : `<span class="grp-av" style="--c:${c};color:${inkOn(raw)}" data-mc="${c}" aria-hidden="true">${esc(initials(name))}</span>`; };
  // Rows that belong to one person learn that person's colour (--mc)
  function paintRows(root){
    (root || document).querySelectorAll("#grpDetail .grp-av[data-mc]").forEach(a => {
      const row = a.closest(".grp-msg, li"); if (!row || row.classList.contains("kb-card") || row.closest(".grp-avs, .kb-band, .pt-who, .grp-members, .grp-checks")) return;
      const avs = [...row.querySelectorAll(".grp-av[data-mc]")].filter(x => x.closest(".grp-msg, li") === row);
      if (new Set(avs.map(x => x.dataset.mc)).size !== 1) return;
      if (row.style.getPropertyValue("--mc") !== a.dataset.mc) row.style.setProperty("--mc", a.dataset.mc);
      row.classList.add("mc-row");
    });
    (root || document).querySelectorAll("#grpDetail li.grp-item:not(.mc-row)").forEach(li => {
      if (li.closest("#grpSessions")) return;
      const idEl = li.querySelector("[data-id]"), it = idEl && typeof itemOf === "function" ? itemOf(idEl.dataset.id) : null;
      if (!it || !it.user_id || !(S.members[it.group_id] || []).some(m => m.user_id === it.user_id)) return;
      li.style.setProperty("--mc", memberHue(it.group_id, it.user_id)); li.classList.add("mc-row");
    });
  }
  { let q = 0; new MutationObserver(() => { if (q || ui.tab !== "groups") return; q = requestAnimationFrame(() => { q = 0; paintRows(); }); }).observe(document.documentElement, {childList: true, subtree: true}); }
  const ago = (x, low) => {
    const t = ts(x); if (!t) return "";
    const s = (Date.now() - t) / 1000;
    if (s < 60) return low ? "just now" : "Just now"; if (s < 3600) return Math.floor(s / 60) + " min ago"; if (s < 86400) return Math.floor(s / 3600) + " h ago";
    const d = iso(new Date(t)); return d === addDays(todayISO(), -1) ? (low ? "yesterday" : "Yesterday") : (low ? "on " : "") + fmtShort(d);
  };
  const normCode = s => {
    s = String(s || "").trim();
    const m = s.match(/[?&](deck|group)=([A-Za-z0-9-]+)/);
    const kind = m ? m[1] : "";
    let x = (m ? m[2] : s).toUpperCase().replace(/[^A-Z0-9]/g, "");
    if (!m && x.length !== 8) { const t = s.match(/(?:^|[^A-Za-z0-9])([A-Za-z0-9]{4}-?[A-Za-z0-9]{4})(?![A-Za-z0-9-])/); if (t) x = t[1].toUpperCase().replace(/[^A-Z0-9]/g, ""); }
    return {kind, code: x.length === 8 ? x.slice(0, 4) + "-" + x.slice(4) : ""};
  };
  const webBase = () => /^https?:$/.test(location.protocol) ? location.origin + location.pathname : ((state.settings || {}).webUrl || "");
  const myFirst = () => { const n = String(S.name || (() => { try { return localStorage.getItem(NAMEK()) || ""; } catch (e) { return ""; } })() || "").trim(); return n ? n.split(/\s+/)[0].slice(0, 24) : ""; };
  // the sender's invite code (99-launch.js) rides along, so a friend who joins from it counts toward their free month of Pro
  const linkFor = (kind, code, from) => { const b = webBase(), ref = window.SBINVITE ? SBINVITE.myCode() : ""; return b ? `${b}?${kind}=${encodeURIComponent(code)}${from ? "&from=" + encodeURIComponent(from) : ""}${ref ? "&ref=" + encodeURIComponent(ref) : ""}` : ""; };
  const fromParam = v => String(v || "").replace(/[<>"&\u0000-\u001f]/g, "").trim().slice(0, 24);
  // Remember the website address so links made in the desktop app point to it
  function rememberWebUrl(){
    if (!/^https:$/.test(location.protocol) || /^(localhost|127\.)/.test(location.hostname)) return;
    const w = location.origin + location.pathname;
    if ((state.settings || {}).webUrl !== w) { state.settings = Object.assign({}, state.settings, {webUrl: w}); saveSettings(); }
  }
  // One of your courses for a course code or name from someone else
  const NOT_CODE = /^(GRADE|GR|YEAR|YR|UNIT|WEEK|WK|CHAPTER|CH|LAB|ROOM|PAGE|PART|LESSON|TERM|SEM|CLASS|PERIOD|QUIZ|TEST|EXAM|MIDTERM|FINAL|LECTURE|LEC|MODULE|TOPIC|SECTION|SEC|GROUP|TEAM|DAY|SET|DECK|LEVEL|NOTE|NOTES|VERSION|STEP|ROUND|BOOK|VOL|NO|NUMBER|COVID)$/;
  const codeKey = s => {
    s = String(s || "").replace(/\b([A-Za-z]{2,6})_[VO](?=[\s_-]?\d)/g, "$1"); let m;   // (UBC's "BIOL_V 121" is BIOL 121)
    if ((m = s.match(/(?:^|[^0-9])([0-9]{2})[:. -]([0-9]{3})[:. -]([0-9]{3})(?![0-9])/))) return m[1] + m[2] + m[3];
    if ((m = s.match(/(?:^|[^A-Za-z])([A-Z]{2,8})-([A-Z]{2})\s*([0-9]{1,4}[A-Z]?)(?![A-Za-z0-9])/))) return (m[1] + m[2] + m[3]).toLowerCase();
    if ((m = s.match(/(?:^|[^A-Za-z])([A-Za-z]{2,8})[\s._-]*([0-9][A-Za-z][0-9]{2}|[0-9]{2,5}[A-Za-z]{0,2})/)) && (/^[0-9]{3}/.test(m[2]) || !NOT_CODE.test(m[1].toUpperCase()))) return (m[1] + m[2]).toLowerCase();
    if ((m = s.match(/(?:^|[^A-Za-z])([A-Za-z]{9,12})\s+([0-9]{4}[A-Za-z]?)(?![0-9])/))) return (m[1] + m[2]).toLowerCase();
    if ((m = s.match(/(?:^|[^A-Za-z0-9])([A-Z]{2,8})[\s._-]?([0-9][A-Z]?)(?![A-Za-z0-9])/)) && !NOT_CODE.test(m[1])) return (m[1] + m[2]).toLowerCase();
    if ((m = s.match(/(?:^|[^A-Za-z0-9])([A-Z])\s?([0-9]{3}[A-Z]?)(?![A-Za-z0-9])/))) return (m[1] + m[2]).toLowerCase();
    const h = s.match(/\b([a-z]{3})[\s-]?([1-4])([a-z][a-z0-9]?)\b/i); return h ? (h[1] + h[2] + h[3]).toLowerCase() : "";
  };
  const matchCourse = pc => {
    if (!pc) return "";
    const n = s => String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, "");
    const same = (a, b) => !!a && !!b && (n(a) === n(b) || (!!codeKey(a) && codeKey(a) === codeKey(b)));
    const c = coursesArr().find(c => (pc.code && same(c.code, pc.code)) || (pc.name && n(c.name) && n(c.name) === n(pc.name)) || (typeof pc === "string" && (same(c.code, pc) || (n(c.name) && n(c.name) === n(pc)))));
    return c ? c.id : "";
  };
  // Is a shared deadline (its payload's course) for this group's course
  const nkey = v => String(v || "").toLowerCase().replace(/[^a-z0-9]+/g, "");
  function forGroupCourse(g, data, strict){
    const gc = String((g && g.course) || "").trim();
    if (!gc) return !strict;
    const c = data && data.course; if (!c) return false;
    const gk = codeKey(gc);
    return (!!gk && (codeKey(c.code) === gk || codeKey(c.name) === gk)) || (!!nkey(gc) && (nkey(c.code) === nkey(gc) || nkey(c.name) === nkey(gc)));
  }
  // A group's colour, on this device
  const colorSynced = {};
  hook("render", tab => {
    if (tab !== "groups" || !online() || !Array.isArray(S.groups)) return;
    S.groups.forEach(g => {
      if (!g || g.owner_id !== myId()) return;
      const cid = matchCourse(g.course), col = cid ? String(colorOf(cid)).toUpperCase() : "";
      if (!/^#[0-9A-F]{6}$/.test(col) || String(g.color || "").toUpperCase() === col || colorSynced[g.id] === col) return;
      colorSynced[g.id] = col;
      api.updateGroup(g.id, {color: col}).then(() => { g.color = col; }).catch(() => {});
    });
  });
  // a group's colour from a task's row, where the group itself may not be read yet (the plan, the board): the one kept with the row
  const rowColor = r => { const g = r && (S.groups || []).find(x => x.id === r.gid); return g ? grpColor(g) : r && /^#[0-9A-F]{6}$/i.test(r.color || "") ? r.color : grpColor({id: r && r.gid}); };
  const tint = (rows, g) => { if (g) rows.forEach(r => { r.color = grpColor(g); }); return rows; };
  const grpColor = g => { const cid = matchCourse(g && g.course); return cid ? colorOf(cid) : g && /^#[0-9A-F]{6}$/i.test(g.color || "") ? g.color : hueOf(g && g.id); };
  async function copyText(text, label){
    try { await navigator.clipboard.writeText(text); toast(label || "Copied"); }
    catch(e) { toast("Couldn't copy. Select the text and copy it yourself."); }
  }
  async function sendText(title, text, url){
    if (navigator.share) { try { await navigator.share(url ? {title, text, url} : {title, text}); return; } catch(e) { if (e && e.name === "AbortError") return; } }
    copyText(url || text, "Copied");
  }
  const busyBtn = (b, on) => { if (b) { b.disabled = on; b.classList.toggle("busy", on); } };

  const ICON_GROUP = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="8" r="3.2"/><path d="M3 19.5c0-3.2 2.7-5.5 6-5.5s6 2.3 6 5.5"/><circle cx="17" cy="9" r="2.6"/><path d="M16.5 14.1c2.6.2 4.5 2.2 4.5 4.9"/></svg>';
  const ICON_SHARE = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-3px;margin-right:4px"><circle cx="18" cy="5.5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="18.5" r="2.5"/><path d="M8.2 10.8l7.6-4.1M8.2 13.2l7.6 4.1"/></svg>';

  /* Deck payloads */
  function cleanQuiz(qz){
    const o = {id: str(qz.id, 60) || uid(), title: str(qz.title, 200) || "Practice Quiz", style: str(qz.style, 500),
      questions: (qz.questions || []).map(x => { const c = clone(x); delete c.tries; delete c.miss; return c; })};
    if (qz.kind === "case") { o.kind = "case"; o.scenario = str(qz.scenario, 6000); }
    return o;
  }
  /* Picture cards. A share link and a published deck (Studyboard Flashcards) carry them, with their pictures, when the
     person sharing has Pro (making and sharing picture cards is Pro). Anyone can add and study them, like any shared card.
     Group shares and deck files leave them out. */
  const proOn = () => !!(window.SBPRO && typeof SBPRO.locked === "function" && !SBPRO.locked());
  const picCards = d => (d && d.cards || []).filter(x => x && x.img && !x.draft);
  const upBtn = `<button type="button" class="link-btn" data-act="grp-upgrade" data-r="Sharing picture cards is part of Studyboard Pro.">See Pro</button>`;
  // where: "link" (a share link or a published page) or anything else (a group or a deck file)
  const picNote = (d, where) => {
    const n = picCards(d).length; if (!n) return "";
    if (where === "link" && proOn()) return `<p class="mini sh-pics" style="margin:0">Your ${plural(n, "picture card")} ${n === 1 ? "is" : "are"} shared too, with ${n === 1 ? "its picture" : "their pictures"}. Anyone who adds the deck can study them.</p>`;
    if (where === "link") return `<p class="mini sh-pics" style="margin:0">Your ${plural(n, "picture card")} ${n === 1 ? "is" : "are"} left out. Sharing picture cards is part of Pro. ${upBtn}</p>`;
    return `<p class="mini sh-pics" style="margin:0">Your ${plural(n, "picture card")} ${n === 1 ? "is" : "are"} left out here. With Pro, share the deck with a link or publish it to include picture cards.</p>`;
  };
  const PIC_RE = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+\/=]+$/, PICS_MAX = 6000000;
  const num01 = v => Math.max(0, Math.min(1, Number(v) || 0));
  // A picture card's masks and settings (k: the picture, a key on this device or a ref into the payload's pics)
  function cleanImg(im){
    if (!im || typeof im !== "object" || typeof im.k !== "string" || !im.k || im.k.length > 80) return null;
    const m = (Array.isArray(im.m) ? im.m : []).slice(0, 300).filter(b => Array.isArray(b) && b.length >= 4 && b.slice(0, 4).every(v => typeof v === "number" && isFinite(v)))
      .map(b => { const o = b.slice(0, 4).map(num01); if (typeof b[4] === "string" && /^(e|p[\d.,\s-]{0,6000})$/.test(b[4])) o.push(b[4]); return o; });
    if (!m.length) return null;
    const o = {k: im.k, m, i: Math.max(0, Math.min(m.length - 1, Math.round(Number(im.i) || 0))), w: Math.max(1, Math.min(20000, Number(im.w) || 4)), h: Math.max(1, Math.min(20000, Number(im.h) || 3)),
      mode: im.mode === "all" || im.mode === "tap" ? im.mode : "one"};
    const g = Array.isArray(im.g) ? [...new Set(im.g.map(Number).filter(j => Number.isInteger(j) && j >= 0 && j < m.length))].slice(0, 300) : [];
    if (g.length) o.g = g;
    if (im.nl) o.nl = 1;
    if (typeof im.x === "string" && im.x.trim()) o.x = str(im.x, 2000);
    if (typeof im.s === "string" && im.s) o.s = str(im.s, 80);
    return o;
  }
  // A picture on this device as a JPEG data URL, at most 1600px on its longest side
  const loadImg = u => new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = u; });
  async function picData(key){
    try {
      const b = window.SBPRO && SBPRO.imageBlob ? await SBPRO.imageBlob(key) : null; if (!b) return "";
      const u = URL.createObjectURL(b); let im; try { im = await loadImg(u); } finally { URL.revokeObjectURL(u); }
      for (const [side, q] of [[1600, 0.85], [1200, 0.8], [900, 0.75]]) {
        const k = Math.min(1, side / Math.max(im.naturalWidth, im.naturalHeight)), cv = document.createElement("canvas");
        cv.width = Math.max(1, Math.round(im.naturalWidth * k)); cv.height = Math.max(1, Math.round(im.naturalHeight * k));
        const cx = cv.getContext("2d"); cx.fillStyle = "#fff"; cx.fillRect(0, 0, cv.width, cv.height); cx.drawImage(im, 0, 0, cv.width, cv.height);
        const url = cv.toDataURL("image/jpeg", q); if (url.length < 900000) return url;
      }
    } catch (e) {}
    return "";
  }
  // Puts the pictures into a payload made with pics on (deckPayload); a picture that can't be read drops its cards
  async function attachPics(p){
    const list = p.cards.filter(x => x.img); if (!list.length) return p;
    const refs = new Map(), pics = {}; let total = 0;
    for (const x of list) {
      const k = x.img.k;
      if (!refs.has(k)) { const url = await picData(k), r = "p" + refs.size; if (url && total + url.length <= PICS_MAX) { pics[r] = url; total += url.length; refs.set(k, r); } else refs.set(k, ""); }
      x.img = Object.assign({}, x.img, {k: refs.get(k)});
    }
    p.cards = p.cards.filter(x => !x.img || x.img.k);
    if (Object.keys(pics).length) p.pics = pics;
    return p;
  }
  // The pictures of a shared deck saved on this device, before its cards are added (anyone can add them)
  async function takePics(p){
    const pics = p.pics || {}; delete p.pics;
    if (!p.cards.some(c => c.img)) return p;
    if (!(window.SBPRO && SBPRO.storeImage)) { p.cards = p.cards.filter(c => !c.img); return p; }
    const keys = new Map();
    for (const c of p.cards) {
      if (!c.img) continue;
      const r = c.img.k;
      if (!keys.has(r)) {
        let key = "";
        try { const m = /^data:([^;]+);base64,(.*)$/.exec(pics[r] || ""); if (m) { const bin = atob(m[2]), u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i); key = await SBPRO.storeImage(new Blob([u8], {type: m[1]}), "shared-card.jpg"); } } catch (e) { key = ""; }
        keys.set(r, key);
      }
      c.img = Object.assign({}, c.img, {k: keys.get(r)});
    }
    p.cards = p.cards.filter(c => !c.img || c.img.k);
    return p;
  }
  // A short sheet that asks for the confirmation, for actions that share straight from a button
  // kind: "pic" (a picture on a group whiteboard), "file" (a file uploaded to a group), or anything else
  function confirmRights(then, kind){
    openSheet(`<form class="sheet">${head("Before You Share")}<div class="sheet-body">
      <p style="margin:0">${kind === "pic" ? "Everyone in the group sees the pictures on this board. Only add pictures you took or made yourself, or have permission to share." : kind === "file" ? "Everyone in the group can open this file. Only share files you made or have permission to share. Slides, handouts, textbook pages and tests usually belong to your instructor, your school or a publisher." : "Share what you made yourself or what AI wrote for you in its own words. Slides, handouts, textbook pages and test questions usually belong to someone else, so share them only if you have permission or they're free to share."}</p>
      ${rightsBox(kind)}</div>
      <div class="sheet-foot"><span class="spacer"></span><button type="button" class="btn" data-act="close">Cancel</button><button type="button" class="btn primary" data-submit>Continue</button></div></form>`, () => { if (!rightsOk()) return false; dlg.close(); then(); return false; });
  }
  // Before anything is shared: the person confirms it's their own work, not copied course material
  const rightsBox = kind => `<label class="mi-check sh-rights"><input type="checkbox" id="shRights"> <span>${kind === "pic" ? "These are my own photos or drawings, or I have permission to share them." : kind === "file" ? "I made this file or have permission to share it." : kind === "rec" ? "I recorded this class myself, and I have permission to share the recording and its slides." : "I made this myself or AI wrote it in its own words. Anything else in it, like slides, textbook content or test questions, I have permission to share."}</span></label>`;
  const rightsOk = () => { const b = $("#shRights"); if (!b || b.checked) return true; toast("Tick the box to confirm this is your own work first."); b.focus(); return false; };
  // pics: picture cards go in too (a link or a published deck, with Pro), their pictures added by attachPics before sending
  function deckPayload(d, withQ, pics){
    const c = courseOf(d.courseId);
    const cards = d.cards.filter(x => x.img ? !!(pics && !x.draft && cleanImg(x.img)) : (String(x.front || "").trim() || String(x.back || "").trim()))
      .map(x => x.img ? {id: x.id, front: x.front, back: x.back, img: cleanImg(x.img)} : {id: x.id, front: x.front, back: x.back});
    const quizzes = withQ ? (d.aiQuizzes || []).map(cleanQuiz) : [];
    const p = {v: 1, app: "studyboard", type: "deck", name: d.name, course: c ? {code: c.code || "", name: c.name || ""} : null, cards, quizzes};
    if (d.pubLook && d.pubLook.color && d.pubLook.icon) p.look = {color: d.pubLook.color, icon: d.pubLook.icon};
    p.hash = hashOf(JSON.stringify(p.look ? [p.name, cards, quizzes, p.look] : [p.name, cards, quizzes]));
    return p;
  }
  // Anything that comes from someone else
  function cleanPayload(p){
    if (!p || typeof p !== "object" || !Array.isArray(p.cards)) return null;
    // picture cards come with their pictures (pics), or not at all
    const allPics = p.pics && typeof p.pics === "object" && !Array.isArray(p.pics) ? p.pics : {}, pics = {};
    const cards = p.cards.slice(0, 5000).map(c => {
      if (!c || typeof c !== "object") return null;
      const o = {id: str(c.id, 60) || uid(), front: str(c.front, 5000), back: str(c.back, 5000)};
      if (c.img) { const im = cleanImg(c.img), u = im && Object.prototype.hasOwnProperty.call(allPics, im.k) ? allPics[im.k] : ""; if (typeof u !== "string" || !PIC_RE.test(u)) return null; o.img = im; pics[im.k] = u; }
      return o;
    }).filter(c => c && (c.img || c.front.trim() || c.back.trim()));
    const quizzes = (Array.isArray(p.quizzes) ? p.quizzes : []).slice(0, 100).map(qz => {
      if (!qz || typeof qz !== "object") return null;
      const qs = aiCleanQuestions((Array.isArray(qz.questions) ? qz.questions : []).slice(0, 300).filter(x => x && typeof x === "object").map(x => Object.assign({}, x, {optionNotes: x.notes})));
      if (!qs.length) return null;
      const o = {id: str(qz.id, 60) || uid(), title: str(qz.title, 200) || "Practice Quiz", style: str(qz.style, 500), questions: qs};
      if (qz.kind === "case") { o.kind = "case"; o.scenario = str(qz.scenario, 6000); }
      return o;
    }).filter(Boolean);
    const course = p.course && typeof p.course === "object" ? {code: str(p.course.code, 40), name: str(p.course.name, 120)} : null;
    const out = {name: str(p.name, 120).trim() || "Shared Deck", course, cards, quizzes, sharedBy: str(p.sharedBy, 40), hash: str(p.hash, 40)};
    if (Object.keys(pics).length) out.pics = pics;
    return out;
  }
  // sh remembers the text as shared, so a later update can tell a card you edited
  const shOf = c => (c.front || "") + "\u0001" + (c.back || "");
  const localCard = c => Object.assign({id: uid(), sid: c.id, front: c.front, back: c.back, sh: shOf(c), box: 0, due: "", seen: 0, right: 0, wrong: 0}, c.img ? {img: c.img} : {});
  const localQuiz = qz => Object.assign(clone(qz), {id: uid(), sid: qz.id, sh: JSON.stringify(qz.questions || null), results: [], sources: ["Shared deck"], created: Date.now()});
  const picking = new Set();
  function addDeckCopy(p, meta, courseId, then, stay){
    // (its pictures come first: Add pressed again meanwhile doesn't make a second copy)
    if (p.pics) { const k = (meta && (meta.i || meta.code)) || ""; if (k && picking.has(k)) return null; picking.add(k); takePics(p).then(q => addDeckCopy(q, meta, courseId, then, stay)).catch(() => toast("Couldn't add that deck. Try again.")).finally(() => picking.delete(k)); return null; }
    const nd = normDeck({id: uid(), created: Date.now(), name: p.name, courseId: courseId || "", cards: p.cards.map(localCard), aiQuizzes: p.quizzes.map(localQuiz), sharedFrom: meta});
    if (!stay) { ui.tab = "flashcards"; ui.fc = null; ui.deckId = nd.id; window.scrollTo(0, 0); }
    saveDeck(nd, `Added ${p.name} to your Flashcards`);
    if (then) then(nd);
    return nd;
  }
  // The same copy, made but not saved (a course set up with several sets is one step: 97-course-setup.js)
  async function deckCopy(p, meta, courseId, created){
    if (p.pics) p = await takePics(p);
    return normDeck({id: uid(), created: created || Date.now(), name: p.name, courseId: courseId || "", cards: p.cards.map(localCard), aiQuizzes: p.quizzes.map(localQuiz), sharedFrom: meta});
  }
  function mergeDeck(local, p, meta){
    const nd = clone(local);
    const bySid = new Map(nd.cards.filter(c => c.sid).map(c => [c.sid, c]));
    let added = 0, changed = 0, addedQ = 0;
    p.cards.forEach(c => { const x = bySid.get(c.id); if (!x) { nd.cards.push(localCard(c)); added++; } else if ((x.front !== c.front || x.back !== c.back) && x.sh === shOf(x)) { x.front = c.front; x.back = c.back; x.sh = shOf(c); changed++; } });
    p.quizzes.forEach(qz => {
      const i = (nd.aiQuizzes || []).findIndex(x => x.sid === qz.id), nq = localQuiz(qz);
      if (i >= 0) { const old = nd.aiQuizzes[i], shq = JSON.stringify(qz.questions || null); if (old.sh !== undefined && old.sh === JSON.stringify(old.questions || null)) { nq.id = old.id; nq.results = old.results || []; nq.sh = shq; nd.aiQuizzes[i] = nq; } } else { nd.aiQuizzes = (nd.aiQuizzes || []).concat(nq); addedQ++; }
    });
    nd.sharedFrom = Object.assign({}, nd.sharedFrom, meta);
    return {nd, added, changed, addedQ};
  }
  const mergeMsg = (name, r) => `Updated ${name}: ${[r.added && plural(r.added, "new card"), r.addedQ && plural(r.addedQ, "new quiz", "new quizzes"), r.changed && plural(r.changed, "changed card")].filter(Boolean).join(", ") || "nothing new"}. Your progress is kept.`;
  const openDeckCopy = d => { ui.tab = "flashcards"; ui.fc = null; ui.deckId = d.id; render(); window.scrollTo(0, 0); };
  const copyOfItem = itemId => decksArr().find(d => d.sharedFrom && d.sharedFrom.i === itemId);
  const copyOfCode = code => decksArr().find(d => d.sharedFrom && d.sharedFrom.code === code);

  /* Task payloads (shared deadlines) */
  function taskPayload(t){
    const c = courseOf(t.courseId);
    const p = {v: 1, title: t.title, type: t.type, due: t.due || "", time: t.time || "", start: t.start || "", notes: str(t.notes, 4000), location: t.location || "", link: t.link || "", reading: t.reading || "",
      weight: isNum(t.weight) ? Number(t.weight) : null, hours: isNum(t.hours) ? Number(t.hours) : null, checklist: (t.checklist || []).map(i => str(i.text, 400)).filter(Boolean).slice(0, 50),
      course: c ? {code: c.code || "", name: c.name || ""} : null};
    p.hash = hashOf(JSON.stringify(p));
    return p;
  }
  function taskFields(p){
    p = p && typeof p === "object" ? p : {};
    return {title: str(p.title, 300).trim() || "Untitled", type: TYPES.includes(p.type) ? p.type : "Assignment", due: isDate(p.due) ? p.due : "", start: isDate(p.start) ? p.start : "",
      time: /^([01]\d|2[0-3]):[0-5]\d$/.test(p.time || "") ? p.time : "", notes: str(p.notes, 4000), location: str(p.location, 200), link: safeUrl(str(p.link, 500)) || "", reading: str(p.reading, 500),
      weight: isNum(p.weight) ? Number(p.weight) : null, hours: isNum(p.hours) && Number(p.hours) > 0 ? Number(p.hours) : null};
  }
  const copyOfTask = itemId => Object.values(state.tasks).find(t => t.groupRef && t.groupRef.i === itemId);
  function taskDiff(t, p){
    const f = taskFields(p), out = [];
    if (f.title !== t.title) out.push(`renamed to ${f.title}`);
    if (f.due !== (t.due || "")) out.push(f.due ? `due ${fmtShort(f.due)}` : "no due date");
    if (f.time !== (t.time || "")) out.push(f.time ? `time ${fmtTime(f.time)}` : "no time");
    if (f.type !== t.type) out.push(`now ${f.type}`);
    if (f.location !== (t.location || "")) out.push(f.location ? `at ${f.location}` : "no location");
    if (f.notes !== (t.notes || "")) out.push("notes changed");
    return out;
  }
  // Which of my tasks are shared to which group items, so edits I make update the group's copy
  const IDX = () => "sb:grpShared:" + myId();
  const readIdx = () => { try { return JSON.parse(localStorage.getItem(IDX()) || "{}") || {}; } catch(e) { return {}; } };
  const writeIdx = x => { try { localStorage.setItem(IDX(), JSON.stringify(x)); } catch(e) {} };
  function indexItems(gid, items){
    const idx = readIdx();
    Object.keys(idx).forEach(k => { idx[k] = idx[k].filter(r => r.g !== gid); if (!idx[k].length) delete idx[k]; });
    items.filter(it => it.kind === "task" && it.user_id === myId() && it.ref_id).forEach(it => { (idx[it.ref_id] = idx[it.ref_id] || []).push({g: gid, i: it.id, h: (it.data || {}).hash || ""}); });
    writeIdx(idx);
  }
  async function pushTasks(){
    const ids = [...S.pushQ]; S.pushQ.clear();
    if (!online()) return;
    const idx = readIdx(); let n = 0;
    for (const id of ids) {
      const refs = idx[id], t = state.tasks[id]; if (!refs || !t) continue;
      const p = taskPayload(t);
      for (const r of refs.slice()) {
        if (r.h === p.hash) continue;
        try {
          const row = await api.updateItem(r.i, {title: str(t.title, 300) || "Untitled", data: p});
          r.h = p.hash; n++;
          const list = S.items[r.g]; if (list && row) { const k = list.findIndex(x => x.id === row.id); if (k >= 0) list[k] = row; }
        } catch(e) { if (/isn't there/.test(e.message)) refs.splice(refs.indexOf(r), 1); }
      }
      if (!refs.length) delete idx[id];
    }
    writeIdx(idx);
    if (n && ui.tab === "groups" && ui.grp) patch(ui.grp);
  }

  /* Your name in groups */
  const NAMEK = () => "sb:grpName:" + myId();
  function guessName(){
    const u = me() || {}, md = u.user_metadata || {};
    const full = md.first_name || md.given_name || md.full_name || md.name || "";
    if (full) return String(full).trim().split(/\s+/)[0].slice(0, 40);
    const w = String(u.email || "").split("@")[0].split(/[._\-+0-9]+/).filter(Boolean)[0] || "";
    return w ? w[0].toUpperCase() + w.slice(1).toLowerCase() : "";
  }
  // not: called when no name came of it (it couldn't be looked up, or the sheet was closed), so a button waiting on this works again
  async function ensureName(then, not){
    if (!S.name) { try { S.name = localStorage.getItem(NAMEK()) || S.name; } catch(e) {} }
    if (S.name) return then();
    // offline the change waits on this device and the server puts the name on it when it's sent
    if (offNow()) return then();
    try { const r = await api.profile(); S.name = (r && r.display_name) || null; }
    catch(e) { toast(e.message); if (not) not(); return; }
    if (S.name) { try { localStorage.setItem(NAMEK(), S.name); } catch(e) {} return then(); }
    nameSheet(true, then, not);
  }
  // The sheet you were in (Create Group, Join, Share…) is set aside while the name is asked, and put back after
  // With no task to go back to, this is the Profile sheet: the display name and (where usernames work) the @username,
  // each with where it's shown, so both names are changed in one place
  function nameSheet(firstTime, then, not){
    const U = !firstTime && !then && window.SBUNAME && SBUNAME.live && SBUNAME.live() ? SBUNAME : null, uCur = U ? U.cached() : "";
    const tt = $("#toast"), prev = then && dlg.open ? [...dlg.childNodes].filter(n => n !== tt) : null;
    // a sheet that keeps its work (sheetKeep) is set aside by openSheet itself, so it comes back the same way
    const kept = prev && KEEP && prev.includes(KEEP.node) ? KEEP.key : "";
    const putBack = () => { if (!prev) return; if (kept && sheetKept(kept)) { sheetResume(kept); return; } const inSheet = !!tt && tt.parentNode === dlg; dlg.replaceChildren(...prev); if (inSheet) dlg.appendChild(tt); };
    openSheet(`<form class="sheet">${head(firstTime ? "What Should Classmates Call You?" : U ? "Your Profile" : "Your Name in Groups")}
      <div class="sheet-body">
        <p style="margin:0">${U ? "<b>Display Name:</b> people in your study groups and anyone you send a share link to see this. Your first name is enough." : "People in your study groups and anyone you share a deck with will see this name. Your first name is enough."}</p>
        <label class="f"><span class="lh">Display Name ${REQ}</span><input type="text" name="name" required maxlength="40" autocomplete="given-name" value="${esc(S.name || guessName())}" autofocus placeholder="e.g. Connor"></label>
        ${U ? `<p style="margin:6px 0 0"><b>Username:</b> shown on the decks and quizzes you publish to public pages${uCur ? "" : ". You can pick it now or the first time you publish"}.</p>${U.field("username", uCur, uCur ? "" : "optional").replace(" required", "").replace(REQ, "")}` : ""}
      </div>
      <div class="sheet-foot"><span class="spacer"></span>${prev ? `<button type="button" class="btn" id="grpNameBack">Back</button>` : `<button type="button" class="btn" data-act="close">Cancel</button>`}<button type="button" class="btn primary" data-submit>${firstTime ? "Continue" : U ? "Save" : "Save Name"}</button></div>
    </form>`, (fd, form) => {
      const name = String(fd.get("name") || "").trim().replace(/\s+/g, " ").slice(0, 40); if (!name) return false;
      // Stays open until the name is saved, so a failed save can be tried again (and what you were doing goes on after)
      const btn = $("[data-submit]", form); if (btn && btn.disabled) return false;
      busyBtn(btn, true);
      (async () => {
        const un = U ? String(fd.get("username") || "").trim() : "";
        if (un && un !== uCur) { const pr = U.problem(un); if (pr) { busyBtn(btn, false); const m = $("#unMsg"); if (m) { m.textContent = pr; m.className = "mini un-msg bad"; } return; } }
        try { if (name !== S.name || !U) await api.setProfile(name); }
        catch(e) { busyBtn(btn, false); toast(e.message); return; }
        if (un && un !== uCur) { try { await U.save(un); } catch(e) { busyBtn(btn, false); const m = $("#unMsg"); if (m) { m.textContent = e.message; m.className = "mini un-msg bad"; } return; } }
        S.name = name; try { localStorage.setItem(NAMEK(), name); } catch(e) {}
        (S.groups || []).forEach(g => (S.members[g.id] || []).forEach(m => { if (m.user_id === myId()) m.display_name = name; }));
        settled = true;
        if (dlg.open && dlg.contains(form)) { if (prev) putBack(); else dlg.close(); }
        if (then) then(); else { toast(un && un !== uCur ? `Saved. You're ${name}, @${un} on published pages` : `Groups will see you as ${name}`); scheduleRender(); }
      })();
      return false;
    });
    // Closed without a name (the close event of a sheet that was open before this one is let go)
    let settled = false; const mineF = dlg.querySelector("form");
    if (not) { const gone = () => { if (!settled && dlg.open && dlg.contains(mineF)) return; dlg.removeEventListener("close", gone); if (!settled) not(); settled = true; }; dlg.addEventListener("close", gone); }
    if (U) { const ui0 = $("#unIn"), um = $("#unMsg"); if (ui0 && um) U.wireCheck(ui0, um); }
    const back = $("#grpNameBack");
    if (back) back.addEventListener("click", () => { settled = true; putBack(); prev.forEach(n => { if (n.querySelectorAll) n.querySelectorAll("button.busy").forEach(b => busyBtn(b, false)); }); });
  }

  /* Loading group data */
  async function loadGroups(quiet){
    if (S.busy || !online()) return;
    S.busy = true; if (!quiet) { S.err = ""; }
    try {
      const gs = await api.groups() || [];
      const ids = gs.map(g => g.id);
      const ms = ids.length ? await api.members(ids) || [] : [];
      const members = {}; ids.forEach(id => { members[id] = []; }); ms.forEach(m => { (members[m.group_id] = members[m.group_id] || []).push(m); });
      try { const rows = ids.length ? await api.icons(ids) || [] : []; S.icons = {}; rows.forEach(x => { if (x.data && STICKERS[x.data.icon]) S.icons[x.group_id] = {id: x.id, key: x.data.icon}; }); } catch(e) {}
      S.groups = gs; S.newsGroups = gs; S.members = members; S.err = ""; S.setup = false; S.offline = 0; S.seenAt = Date.now();
      outAll().forEach(o => { const g = gs.find(x => x.id === o.gid); if (g) o.gname = g.name; }); outSave();
      if (outAll().some(o => !o.err)) setTimeout(outFlush, 0);
      if (S.name === undefined) { try { const r = await api.profile(); S.name = (r && r.display_name) || null; if (S.name) localStorage.setItem(NAMEK(), S.name); } catch(e) {} }
      if (ids.length) { try { markChanges(await api.stamps(ids) || []); } catch(e) {} }
      try { S.binned = await api.deletedGroups() || []; } catch(e) { S.binned = []; }
    } catch(e) { if (netErr(e) && (S.groups || useSnap())) { S.err = ""; goOffline(); } else { S.err = e.message; S.setup = !!e.setup; if (!S.groups) S.groups = null; } }
    S.busy = false;
    if (ui.tab === "groups") render();
    saveSnap();
    updateNavBadge();
    reportStats();
    newsFetch(true);
  }
  /* Offline: the groups, tasks and messages you last loaded stay on this device and show read-only, with when you saw them */
  const SNAPK = () => "sb:grpSnap:" + myId();
  const netErr = e => (typeof navigator !== "undefined" && navigator.onLine === false) || /Couldn't reach Studyboard/.test(String((e && e.message) || ""));
  let snapT = 0;
  function saveSnap(){
    clearTimeout(snapT);
    snapT = setTimeout(() => {
      if (!myId() || !Array.isArray(S.groups) || S.offline) return;
      const gids = S.groups.slice(0, 12).map(g => g.id), pick = (o, n) => { const r = {}; gids.forEach(g => { if (o[g]) r[g] = n ? o[g].slice(0, n) : o[g]; }); return r; };
      const pt = {}; gids.forEach(g => { const x = ptX(g); if (x) pt[g] = {lists: x.lists, tasks: x.tasks.filter(t => !t._tmp && !t._out)}; });
      // reactions, RSVPs and check-ins, so they show (and can be changed) offline
      const ext = {}; gids.forEach(g => { const x = extOf(g); if (x) ext[g] = {scores: x.scores, rsvps: x.rsvps, stats: x.stats, checkins: x.checkins, reactions: x.reactions}; });
      const msgs = {}; gids.forEach(g => { if (S.msgs[g]) msgs[g] = S.msgs[g].filter(m => !m._out).slice(0, 60); });
      const snap = {at: S.seenAt || Date.now(), groups: S.groups.slice(0, 12), members: pick(S.members), items: pick(S.items, 120), msgs, pt, ext};
      let j = JSON.stringify(snap);
      if (j.length > 1500000) { snap.items = {}; j = JSON.stringify(snap); }
      try { localStorage.setItem(SNAPK(), j); } catch(e) {}
    }, 800);
  }
  function useSnap(){
    let sn = null; try { sn = JSON.parse(localStorage.getItem(SNAPK()) || "null"); } catch(e) {}
    if (!sn || !Array.isArray(sn.groups)) return false;
    if (!S.groups) S.groups = sn.groups;
    S.groups.forEach(g => {
      const id = g.id;
      if (!S.members[id] && sn.members && sn.members[id]) S.members[id] = sn.members[id];
      if (!S.items[id] && sn.items && sn.items[id]) S.items[id] = sn.items[id];
      if (!S.msgs[id] && sn.msgs && sn.msgs[id]) S.msgs[id] = sn.msgs[id];
      if (!ptX(id) && sn.pt && sn.pt[id]) { const x = ptInit(id); Object.assign(x, {ok: true, lists: sn.pt[id].lists || [], tasks: sn.pt[id].tasks || []}); x.list = GTL.nextListId(x.lists, x.list, x.arch); }
      if (!extOf(id) && sn.ext && sn.ext[id]) S.ext[id] = Object.assign({ok: true, scores: [], rsvps: [], stats: [], checkins: [], reactions: []}, sn.ext[id]);
      outApply(id);
    });
    S.seenAt = S.seenAt || sn.at;
    return true;
  }
  function goOffline(){ if (!S.offline) S.offline = S.seenAt || Date.now(); }
  const offlineLine = () => S.offline ? `<p class="grp-offline-line" role="status">${ICON_OFF}<span>Offline. Showing what you saw at ${esc(fmtTime(new Date(S.offline).toTimeString().slice(0, 5)))}${new Date(S.offline).toDateString() === new Date().toDateString() ? "" : " on " + esc(fmtShort(GTL.localISO(new Date(S.offline))))}. Messages, reactions, RSVPs, check-ins and group tasks you change are sent when you're back online.</span></p>` : "";
  const ICON_OFF = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 8.8a15 15 0 0 1 4.2-2.6M10.7 5.1A15 15 0 0 1 22 8.8M5 12.5a10 10 0 0 1 3.6-2.2M16.8 10.9A10 10 0 0 1 19 12.5M8.5 16a5 5 0 0 1 7 0M12 20h.01M3 3l18 18"/></svg>';
  // Read-only while offline: looking around works, anything that would change the group says it needs the internet
  // (and the changes that wait on this device: see "Offline changes" below)
  const OFF_OK = new Set(["grp-tab", "grp-back", "grp-open", "grp-page", "grp-retry", "grp-pt-view", "grp-pt-filter", "grp-pt-list", "grp-pt-arch", "grp-q-open", "grp-item-view", "grp-to-decks", "grp-import", "close",
    "grp-react-open", "grp-react", "grp-rsvp", "grp-check-done", "grp-pin", "grp-msg-del", "grp-pt-status", "grp-pt-done", "grp-pt-claim", "grp-pt-claim-sheet", "grp-pt-claim-one", "grp-pt-edit", "grp-pt-del", "grp-pt-new", "grp-pt-bfilter", "grp-pt-open",
    "grp-out-retry", "grp-out-drop", "grp-out-copy"]);
  const NEEDS_NET = new Set(["fab-group", "grp-new", "grp-code"]);
  const offBlock = el => { const a = el && el.dataset && el.dataset.act; if (!a || ui.tab !== "groups" || !el.closest("#view, #fab")) return false;
    return (!!S.offline && !OFF_OK.has(a)) || (NEEDS_NET.has(a) && navigator.onLine === false); };
  // Add Group is dimmed while the device is offline (it can only fail)
  const dimFab = () => { const f = $("#fab"); if (f) { const off = ui.tab === "groups" && navigator.onLine === false && !OFF_OK.has(f.dataset.act || ""); f.classList.toggle("is-off", off); if (off) f.setAttribute("aria-disabled", "true"); else f.removeAttribute("aria-disabled"); } };
  hook("render", () => setTimeout(dimFab, 0));
  window.addEventListener("offline", dimFab);
  const offToast = () => toast(S.offline ? "You're offline. This one needs the internet. Messages, reactions, RSVPs and group tasks still work and are sent when you're back." : "You're offline. This needs the internet.");
  document.addEventListener("click", e => { const el = e.target.closest && e.target.closest("[data-act]"); if (offBlock(el)) { e.preventDefault(); e.stopPropagation(); offToast(); } }, true);
  window.addEventListener("offline", () => { if (Array.isArray(S.groups) && online()) { goOffline(); if (ui.tab === "groups") render(); } });
  // Back online: reload by itself (no Try Again needed)
  // (a moment after the event, once the connection is really up; the saved copy stays until the fresh one loads)
  function backOnline(n){
    if (!online()) return;
    if (S.busy || S.outBusy || (ui.grp && S.loadingG[ui.grp])) { if (n < 10) setTimeout(() => backOnline(n + 1), 600); return; }
    outFlush().then(sent => {
      if (!S.offline && !S.err && !Object.keys(S.errG).length && !sent) { if (ui.tab === "groups") render(); return; }
      S.err = ""; S.errG = {}; loadGroups(true); if (ui.grp) loadGroup(ui.grp);
      if (ui.tab === "groups") render();
    });
  }
  window.addEventListener("online", () => { dimFab(); setTimeout(() => backOnline(0), 500); });
  // A connection that dropped without the device going offline: try again now and then while something waits
  setInterval(() => { if (online() && navigator.onLine !== false && (S.offline || outAll().some(o => !o.err))) backOnline(0); }, 30000);
  /* Offline changes: a message, reaction, RSVP, check-in, pin or group task change made offline (or when the connection drops
     on the way) waits on this device, shows as "Sending when you're back online", and is sent in order once you're back. One
     that can't be sent then (you left the group, the task was deleted, someone changed the same thing) stays listed with why,
     with Try Again, Copy Text and Discard, so nothing typed is lost. Changing a waiting change merges into it. */
  const OUTK = () => "sb:grpOut:" + myId(), OUT_PEND = "Sending when you're back online";
  let outC = [], outFor = null;
  const outAll = () => { const k = OUTK(); if (outFor !== k) { outFor = k; try { outC = JSON.parse(localStorage.getItem(k) || "[]"); } catch(e) { outC = []; } if (!Array.isArray(outC)) outC = []; } return outC; };
  const outSave = () => { try { if (outC.length) localStorage.setItem(outFor, JSON.stringify(outC)); else localStorage.removeItem(outFor); } catch(e) {} };
  const outOf = gid => outAll().filter(o => o.gid === gid);
  const offNow = () => !!S.offline || (typeof navigator !== "undefined" && navigator.onLine === false);
  const isTmp = id => /^tmp-/.test(String(id || ""));
  // a task or message that only exists here so far takes its changes into the queue too
  const outWaits = id => isTmp(id) && outAll().some(o => (o.k === "ptAdd" || o.k === "post") && o.tmp === id && !o.err);
  const outPend = (gid, test) => outOf(gid).some(o => !o.err && test(o));
  function outAdd(o){
    const q = outAll(); o = Object.assign({id: "o" + uid(), at: Date.now()}, o);
    const live = z => !z.err && z.gid === o.gid;
    const drop = test => { for (let i = q.length - 1; i >= 0; i--) if (live(q[i]) && test(q[i])) q.splice(i, 1); };
    if (o.k === "react") { const i = q.findIndex(z => live(z) && z.k === "react" && z.msg === o.msg && z.kind === o.kind); if (i >= 0) { q.splice(i, 1); o = null; } }
    else if (o.k === "rsvp") drop(z => z.k === "rsvp" && z.item === o.item);
    else if (o.k === "checkin") drop(z => z.k === "checkin" && z.day === o.day);
    else if (o.k === "pin") drop(z => z.k === "pin" && z.msg === o.msg);
    else if (o.k === "unpost" && isTmp(o.msg)) { drop(z => z.tmp === o.msg || z.msg === o.msg); o = null; }
    else if (o.k === "ptDel") { if (isTmp(o.task)) { drop(z => z.tmp === o.task || z.task === o.task); o = null; } else drop(z => z.k === "ptUpd" && z.task === o.task); }
    else if (o.k === "ptUpd") { const z = q.find(z => live(z) && z.k === "ptUpd" && z.task === o.task);
      if (z) { Object.keys(o.patch).forEach(k => { if (!(k in z.base)) z.base[k] = o.base[k]; }); Object.assign(z.patch, o.patch); o = null; } }
    if (o) q.push(o);
    outSave(); outLine();
  }
  // What waits is put back on what was last loaded (a reload brings back the server's copy)
  // A message by its id, also a pinned one from before the messages that are loaded
  const msgFind = (gid, id) => (S.msgs[gid] || []).find(m => m.id === id) || (S.pins[gid] || []).find(m => m.id === id);
  const msgDrop = (gid, id) => { S.msgs[gid] = (S.msgs[gid] || []).filter(m => m.id !== id); S.pins[gid] = (S.pins[gid] || []).filter(m => m.id !== id); };
  function outApply(gid){
    const ops = outOf(gid).filter(o => !o.err); if (!ops.length) return;
    const ms = S.msgs[gid], x = S.ext[gid] && S.ext[gid].ok ? S.ext[gid] : null, p = ptX(gid), me2 = myId(), iso = new Date().toISOString();
    ops.forEach(o => {
      if (o.k === "post" && ms && !ms.some(m => m.id === o.tmp)) ms.unshift({id: o.tmp, group_id: gid, user_id: me2, author_name: S.name || "You", body: o.body, created_at: new Date(o.at).toISOString(), _out: true});
      else if (o.k === "unpost" && ms) msgDrop(gid, o.msg);
      else if (o.k === "pin" && ms) { const m = msgFind(gid, o.msg); if (m) m.pinned = o.on; }
      else if (o.k === "react" && x) { const i = x.reactions.findIndex(r => r.message_id === o.msg && r.user_id === me2 && r.kind === o.kind); if (o.on && i < 0) x.reactions.push({message_id: o.msg, user_id: me2, kind: o.kind}); else if (!o.on && i >= 0) x.reactions.splice(i, 1); }
      else if (o.k === "rsvp" && x) { x.rsvps = x.rsvps.filter(r => !(r.item_id === o.item && r.user_id === me2)); if (o.status) x.rsvps.push({item_id: o.item, group_id: gid, user_id: me2, status: o.status}); }
      else if (o.k === "checkin" && x) { const c = x.checkins.find(c => c.user_id === me2 && c.day === o.day); if (c) Object.assign(c, {plan: o.plan, done: o.done}); else x.checkins.push({group_id: gid, user_id: me2, day: o.day, plan: o.plan, done: o.done, updated_at: iso}); }
      else if (o.k === "ptAdd" && p && !p.tasks.some(t => t.id === o.tmp)) p.tasks.push(Object.assign({}, o.row, {_out: true}));
      else if (o.k === "ptUpd" && p) { const i = p.tasks.findIndex(t => t.id === o.task); if (i >= 0) p.tasks[i] = Object.assign(GTL.applyPatch(p.tasks[i], o.patch, me2, iso), p.tasks[i]._out ? {_out: true} : {}); }
      else if (o.k === "ptDel" && p) p.tasks = p.tasks.filter(t => t.id !== o.task);
    });
    if (p) deriveMineFor(gid);
  }
  // Sends now; offline (or if the connection drops on the way) it waits instead. fail gets any other error.
  function outSend(o, send, fail){
    if (offNow() || outWaits(o.task || o.msg)) { outAdd(o); return Promise.resolve(false); }
    return send().then(() => true, e => { if (netErr(e)) { goOffline(); outAdd(o); if (ui.tab === "groups") render(); } else if (fail) fail(e); return false; });
  }
  const outNorm = v => v == null ? "" : String(v);
  const OUT_SEND = {
    async post(o){ const row = await api.post(o.gid, o.body); const ms = S.msgs[o.gid]; if (ms) { const i = ms.findIndex(m => m.id === o.tmp); if (row && !ms.some(m => m.id === row.id)) { if (i >= 0) ms[i] = row; else ms.unshift(row); } else if (i >= 0) ms.splice(i, 1); } },
    unpost: o => api.unpost(o.msg),
    pin: o => api.pin(o.msg, o.on),
    react: o => api.react(o.msg, o.kind),
    rsvp: o => api.rsvp(o.item, o.status),
    checkin: o => api.checkin(o.gid, o.day, o.plan, o.done),
    async ptAdd(o){
      const r = o.row, row = await api.ptAdd(r.list_id, r.title, r.assignee_id || null, r.due_at || null, r.notes || "", r.priority || null);
      if (!row) return;
      outAll().forEach(z => { if (z.task === o.tmp) z.task = row.id; });
      const p = ptX(o.gid); if (p) { const i = p.tasks.findIndex(t => t.id === o.tmp); if (i >= 0) p.tasks[i] = row; }
    },
    // A field someone else changed while you were offline isn't overwritten: that edit waits for you to choose
    async ptUpd(o){
      const cur = await api.ptTask(o.task);
      if (!cur || cur.deleted) throw Object.assign(new Error("gone"), {gone: true});
      if (!o.force) { const clash = Object.keys(o.patch).filter(k => k in o.base && outNorm(cur[k]) !== outNorm(o.base[k]) && outNorm(cur[k]) !== outNorm(o.patch[k]));
        if (clash.length) throw Object.assign(new Error("conflict"), {conflict: true, by: cur.updated_by}); }
      await api.ptUpd(o.task, o.patch);
    },
    async ptDel(o){ try { await api.ptDel(o.task); } catch(e) { if (!/isn't in one of your groups|isn't there/i.test(e.message)) throw e; } }
  };
  function outWhy(o, e){
    const m = String((e && e.message) || ""), g = groupOf(o.gid);
    if (e && e.conflict) return `${e.by && e.by !== myId() ? mName(o.gid, e.by) : "Someone"} changed this task while you were offline, so your edit wasn't applied and theirs is kept.`;
    if (/not in (that|this) group|not a member|permission|row-level/i.test(m) || (S.groups && !g)) return "You're not in this group anymore, so this wasn't sent.";
    if ((e && e.gone) || /isn't in one of your groups|isn't there/i.test(m)) return o.k === "ptAdd" ? "That task list was deleted while you were offline." : o.k.startsWith("pt") ? "That task was deleted while you were offline." : "That isn't in the group anymore.";
    return m || "Something went wrong.";
  }
  // Everything that waited, in the order it was done; resolves to how many were sent
  async function outFlush(){
    if (S.outBusy || !online() || (typeof navigator !== "undefined" && navigator.onLine === false)) return 0;
    const todo = outAll().filter(o => !o.err); if (!todo.length) return 0;
    S.outBusy = true; let sent = 0, bad = 0; const gids = new Set();
    for (const o of todo) {
      if (!outAll().includes(o) || o.err) continue;
      try { await OUT_SEND[o.k](o); outC = outAll().filter(z => z !== o); sent++; gids.add(o.gid); }
      catch(e) {
        if (netErr(e)) break;
        o.err = outWhy(o, e); o.why = e && e.conflict ? "conflict" : ""; bad++; gids.add(o.gid);
        if (o.k === "ptAdd") outAll().forEach(z => { if (z !== o && z.task === o.tmp && !z.err) z.err = "The task it changes couldn't be added."; });
        if (o.k === "ptAdd") { const p = ptX(o.gid); if (p) p.tasks = p.tasks.filter(t => t.id !== o.tmp); }
      }
      outSave();
    }
    S.outBusy = false; outLine();
    if (sent && !bad) toast(sent === 1 ? "Sent the change you made offline." : `Sent the ${sent} changes you made offline.`);
    else if (bad) toast(bad === 1 ? "One change you made offline couldn't be sent. Your group shows why." : `${bad} changes you made offline couldn't be sent. Your group shows why.`);
    gids.forEach(gid => { if (S.ext[gid]) loadExtras(gid); if (S.pt[gid]) loadPT(gid); });
    if (ui.tab === "groups") { if (ui.grp && gids.has(ui.grp)) patch(ui.grp); else render(); }
    return sent + bad;
  }
  // The waiting count, and what couldn't be sent, at the top of the group (or of Groups, for a group you've left)
  const outWhat = o => o.k === "post" ? `Message: “${esc(str(o.body, 90))}”` : o.k === "ptAdd" ? `New task: ${esc(str(o.row.title, 80))}` : o.k === "ptUpd" ? `Change to ${esc(str(o.title || "a task", 80))}${o.patch.status === "done" ? " (marked done)" : ""}`
    : o.k === "ptDel" ? `Deleting ${esc(str(o.title || "a task", 80))}` : o.k === "rsvp" ? `RSVP: ${esc(o.status || "none")}` : o.k === "react" ? "Reaction" : o.k === "pin" ? (o.on ? "Pin" : "Unpin") : o.k === "unpost" ? "Deleting a message" : "Check-in";
  function outHtml(gid){
    const ops = gid ? outOf(gid) : outAll().filter(o => !(S.groups || []).some(g => g.id === o.gid)), wait = ops.filter(o => !o.err).length, bad = ops.filter(o => o.err);
    if (!wait && !bad.length) return `<div id="grpOut"></div>`;
    return `<div id="grpOut">${wait ? `<p class="grp-out-line" role="status"><span class="grp-out-dot" aria-hidden="true"></span>${wait === 1 ? "1 change" : wait + " changes"} waiting. ${OUT_PEND}.</p>` : ""}
      ${bad.length ? `<section class="grp-out-fail" aria-label="Changes not sent"><h3 class="fsec">Not Sent<span class="n">${bad.length}</span></h3><ul>${bad.map(o => `<li><div><b>${outWhat(o)}</b>${gid ? "" : `<span class="mini">${esc(o.gname || "A group")}</span>`}<span class="mini">${esc(o.err)}</span></div>
        <div class="row-actions">${o.k === "post" ? `<button type="button" class="btn small" data-act="grp-out-copy" data-id="${esc(o.id)}">Copy Text</button>` : ""}${gid && !/not in this group|couldn't be added|deleted/.test(o.err) ? `<button type="button" class="btn small" data-act="grp-out-retry" data-id="${esc(o.id)}">${o.why === "conflict" ? "Use Mine Anyway" : "Try Again"}</button>` : ""}<button type="button" class="btn small" data-act="grp-out-drop" data-id="${esc(o.id)}">Discard</button></div></li>`).join("")}</ul></section>` : ""}</div>`;
  }
  function outLine(){ if (ui.tab !== "groups") return; const el = $("#grpOut"); if (el) el.outerHTML = outHtml(ui.grp || ""); }
  hook("act", (act, el, id) => {
    if (!act.startsWith("grp-out-")) return false;
    const o = outAll().find(z => z.id === id); if (!o) return true;
    if (act === "grp-out-copy") { try { navigator.clipboard.writeText(o.body).then(() => toast("Copied the message"), () => toast("Couldn't copy. Select the text and copy it.")); } catch(e) { toast("Couldn't copy."); } return true; }
    if (act === "grp-out-drop") { outC = outAll().filter(z => z !== o); outSave(); outLine(); toast("Discarded"); return true; }
    if (act === "grp-out-retry") { delete o.err; if (o.why === "conflict") o.force = true; o.why = ""; outSave(); outLine(); if (!offNow()) outFlush(); else toast(OUT_PEND + "."); return true; }
    return true;
  });

  // Count shared items that changed since you copied them, per group
  function markChanges(stamps){
    const ch = {};
    stamps.forEach(s => {
      const t = s.kind === "task" ? copyOfTask(s.id) : null, d = s.kind === "deck" || s.kind === "quiz" ? copyOfItem(s.id) : null;
      const ref = t ? t.groupRef : d ? d.sharedFrom : null;
      if (ref && s.user_id !== myId() && ts(s.updated_at) > ts(ref.v) + 1000) ch[s.group_id] = (ch[s.group_id] || 0) + 1;
    });
    S.changed = ch;
    return Object.values(ch).reduce((a, b) => a + b, 0);
  }
  async function loadGroup(gid){
    if (!online()) return;
    if (S.loadingG[gid]) { S.againG = S.againG || {}; S.againG[gid] = true; return; }   // read again once this load ends (a message sent mid-load)
    S.loadingG[gid] = true;
    try {
      const n0 = S.msgN[gid] || MSG_STEP;
      const [g, items, msgs, ms, pins] = await Promise.all([api.group(gid), api.items(gid), api.messages(gid, n0), api.members([gid]), api.pins(gid).catch(() => []), loadBlocks()]);
      if (!g) { dropGroup(gid); if (ui.grp === gid) { ui.grp = null; toast("You're not in that group anymore."); } unsubscribe(); }
      else {
        const k = (S.groups || []).findIndex(x => x.id === gid); if (k >= 0) S.groups[k] = g; else S.groups = (S.groups || []).concat(g);
        S.items[gid] = (items || []).filter(x => !S.blocked.has(x.user_id)); S.msgs[gid] = (msgs || []).filter(x => !S.blocked.has(x.user_id)); S.members[gid] = ms || [];
        S.pins[gid] = pins || []; S.msgMore[gid] = (msgs || []).length >= n0;
        indexItems(gid, S.items[gid]); delete S.errG[gid]; calSync(gid); outApply(gid);
        const n = (S.items[gid] || []).filter(it => { const c = it.kind === "task" ? copyOfTask(it.id) : copyOfItem(it.id), ref = c && (c.groupRef || c.sharedFrom); return ref && it.user_id !== myId() && ts(it.updated_at) > ts(ref.v) + 1000; }).length;
        if (n) S.changed[gid] = n; else delete S.changed[gid];
        updateNavBadge(); newsAt = 0; setTimeout(() => newsFetch(true), 0);
        S.seenAt = Date.now(); saveSnap();
      }
    } catch(e) { if (netErr(e) && (S.items[gid] || (useSnap() && S.items[gid]))) goOffline(); else S.errG[gid] = e.message; }
    S.loadingG[gid] = false; S.lastLoadG = S.lastLoadG || {}; S.lastLoadG[gid] = Date.now();
    if (S.againG && S.againG[gid]) { delete S.againG[gid]; setTimeout(() => loadGroup(gid), 0); }
    if (ui.tab === "groups" && ui.grp === gid && $("#grpDetail") && S.items[gid]) patch(gid); else if (ui.tab === "groups") render();
    if (S.items[gid]) { loadExtras(gid); loadPT(gid); loadMisses(gid); }
  }
  let refreshT = 0;
  function subscribe(gid){
    if (S.subGid === gid) return;
    unsubscribe();
    S.subGid = gid;
    S.unsub = api.listen(gid, (table, p, anyDelete) => {
      if (table === "dropped") return;
      if (table === "joined") { if (S.lastLoadG && Date.now() - (S.lastLoadG[gid] || 0) > 3000) { clearTimeout(refreshT); refreshT = setTimeout(() => loadGroup(gid), 350); } return; }   // (re)connected: catch up on what came while it was down
      if (anyDelete) {
        const old = (p && p.old) || {};
        const hit = table === "group_members" ? old.group_id === gid : table === "group_items" ? (S.items[gid] || []).some(x => x.id === old.id) : !!msgFind(gid, old.id);
        if (!hit) return;
      }
      clearTimeout(refreshT); refreshT = setTimeout(() => loadGroup(gid), 350);
    });
    if (extOf(gid)) subscribeExtras(gid);
    if (ptX(gid)) subscribePT(gid);
  }
  // A safety net under the live channel: while a group is open, its chat and items are read again every 10 seconds if the channel
  // isn't connected (a blocked socket, a phone that slept), and every minute even when it is, so nothing waits for the next change
  setInterval(() => {
    const gid = S.subGid; if (!gid || ui.tab !== "groups" || ui.grp !== gid || document.hidden || !online() || navigator.onLine === false) return;
    const up = !!(S.unsub && S.unsub.ctl && S.unsub.ctl.up), last = (S.lastLoadG || {})[gid] || 0;
    if (Date.now() - last > (up ? 60000 : 10000)) loadGroup(gid);
  }, 5000);
  document.addEventListener("visibilitychange", () => { if (!document.hidden && S.subGid && ui.tab === "groups" && ui.grp === S.subGid && online()) loadGroup(S.subGid); });
  function unsubscribe(){ if (S.unsub) S.unsub(); S.unsub = null; S.subGid = null; if (S.unsubX) S.unsubX(); S.unsubX = null; S.subX = null; if (S.unsubT) S.unsubT(); S.unsubT = null; S.subT = null; }
  function subscribeExtras(gid){
    if (S.subX === gid || S.subGid !== gid) return;
    if (S.unsubX) S.unsubX();
    S.subX = gid;
    S.unsubX = api.listenExtras(gid, () => { clearTimeout(S.extT); S.extT = setTimeout(() => loadExtras(gid), 500); });
  }
  function updateNavBadge(){
    const b = $('nav.tabs [data-tab="groups"]'); if (!b) return;
    // (friend requests waiting for you count too: 81-friends.js)
    const n = newsGroups().reduce((a, g) => a + (S.changed[g.id] || 0), 0) + newsTotal() + (globalThis.SBFRIENDS && SBFRIENDS.waiting ? SBFRIENDS.waiting() : 0);
    let dot = $(".grp-dot", b);
    if (!n) { if (dot) { dot.remove(); b.removeAttribute("aria-label"); } return; }
    if (!dot) { dot = document.createElement("span"); dot.className = "grp-dot"; b.appendChild(dot); }
    dot.textContent = n > 9 ? "9+" : String(n);
    b.setAttribute("aria-label", `Groups, ${n} update${n === 1 ? "" : "s"}`);
  }

  /* New from other members: a count on the section tab, on the group's card and on the Groups icon.
     When you last looked at each section is kept per device; a group you've never opened starts with nothing new. */
  const NEWSK = () => "studyboard:grpSeen:" + (myId() || "x");
  let SEEN = null, SEENU = "";
  const seenAll = () => { if (!SEEN || SEENU !== NEWSK()) { SEENU = NEWSK(); try { SEEN = JSON.parse(localStorage.getItem(SEENU) || "{}") || {}; } catch (e) { SEEN = {}; } } return SEEN; };
  const seenSave = () => { try { localStorage.setItem(SEENU, JSON.stringify(SEEN)); } catch (e) {} };
  const seenOf = gid => { const a = seenAll(); if (!a[gid]) { a[gid] = {b: Date.now(), t: {}}; seenSave(); } return a[gid]; };
  S.news = {}; S.newsMax = {}; S.newsRaw = {};
  // before Groups has been opened, the list from the start-up check is enough
  const newsGroups = () => S.groups && S.groups.length ? S.groups : (S.newsGroups || []);
  const newsGroup = gid => newsGroups().find(g => g.id === gid);
  // Which section each kind of shared thing lives in
  const KIND_TAB = {study: {deck: "study", quiz: "study", qa: "study", answer: "study", task: "study", event: "sessions", battle: "challenge"},
    project: {link: "files", gfile: "files", event: "meetings", minutes: "meetings"}};
  // Only the groups you're in now: one you left or deleted no longer counts
  const newsTotal = () => newsGroups().reduce((a, g) => a + Object.values(S.news[g.id] || {}).reduce((x, y) => x + y, 0), 0);
  // A group you're no longer in: off your list, and off the list the counts start from
  const dropGroup = gid => { S.groups = (S.groups || []).filter(x => x.id !== gid); S.newsGroups = (S.newsGroups || []).filter(x => x.id !== gid); updateNavBadge(); };
  function newsCount(gid){
    const g = newsGroup(gid), raw = S.newsRaw[gid]; if (!g || !raw) { delete S.news[gid]; return; }
    const tabs = new Set(tabsOf(g).map(x => x[0])), s = seenOf(gid), me = myId(), out = {}, mx = {};
    raw.forEach(x => {
      if (!x.tab || !tabs.has(x.tab)) return;
      const at = ts(x.at); mx[x.tab] = Math.max(mx[x.tab] || 0, at);
      if (x.by && x.by !== me && at > (s.t[x.tab] || s.b)) out[x.tab] = (out[x.tab] || 0) + 1;
    });
    S.news[gid] = out; S.newsMax[gid] = mx;
  }
  // Looking at a section clears it
  function newsSeen(gid, tab){
    if (!gid || !tab) return;
    const s = seenOf(gid), at = Math.max(Date.now(), ((S.newsMax[gid] || {})[tab] || 0) + 1);
    if ((s.t[tab] || 0) >= at - 1500 && !((S.news[gid] || {})[tab])) return;
    s.t[tab] = at; seenSave(); if (S.news[gid]) delete S.news[gid][tab];
    newsPaint();
  }
  function newsPaint(){
    const pip = (el, n, cls) => { let d = el.querySelector(":scope > ." + cls); if (!n) { if (d) d.remove(); return; } if (!d) { d = document.createElement("span"); d.className = cls; d.setAttribute("aria-hidden", "true"); el.appendChild(d); } d.textContent = n > 9 ? "9+" : String(n); };
    const root = $("#grpDetail"), gid = root && root.dataset.gid;
    if (gid) {
      const g = groupOf(gid), cur = g && curTab(g); if (cur && ((S.news[gid] || {})[cur])) { newsSeen(gid, cur); return; }
      $$("#grpDetail .grp-tabs [role=tab]").forEach(b => { const n = (S.news[gid] || {})[b.dataset.t] || 0; pip(b, n, "grp-new"); b.setAttribute("aria-label", b.firstChild.textContent + (n ? `, ${n} new` : "")); });
    }
    $$("#view .grp-card [data-act=grp-open]").forEach(b => { const m = S.news[b.dataset.id] || {}; pip(b, Object.values(m).reduce((a, x) => a + x, 0), "grp-new"); });
    updateNavBadge();
  }
  // What's been added, for every group: shared items, chat, whiteboards, project tasks and new members
  let newsBusy = false, newsAt = 0;
  async function newsFetch(force){
    const gs = newsGroups();
    if (newsBusy || !online() || !gs.length || (!force && Date.now() - newsAt < 60000)) return;
    newsBusy = true; newsAt = Date.now();
    const ids = gs.map(g => g.id), since = new Date(Math.min(...ids.map(id => seenOf(id).b)) - 1000).toISOString();
    const safe = p => p.then(r => r || [], () => []);
    try {
      const [its, msgs, boards, tasks] = await Promise.all([
        safe(q(cli().from("group_items").select("group_id,kind,user_id,title,created_at").in("group_id", ids).gt("created_at", since))),
        safe(q(cli().from("group_messages").select("group_id,user_id,created_at").in("group_id", ids).gt("created_at", since).order("created_at", {ascending: false}).limit(500))),
        safe(q(cli().from("group_boards").select("group_id,created_by,created_at").in("group_id", ids).eq("deleted", false).gt("created_at", since))),
        safe(q(cli().from("group_tasks").select("group_id,created_by,created_at").in("group_id", ids).eq("deleted", false).gt("created_at", since)))]);
      const raw = {}; ids.forEach(id => { raw[id] = []; });
      const add = (gid, tab, at, by) => { if (raw[gid]) raw[gid].push({tab, at, by}); };
      its.forEach(x => { const g = newsGroup(x.group_id); if (!g || x.title === "__icon__") return; add(x.group_id, KIND_TAB[isProj(g) ? "project" : "study"][x.kind], x.created_at, x.user_id); });
      msgs.forEach(x => add(x.group_id, "chat", x.created_at, x.user_id));
      boards.forEach(x => add(x.group_id, "boards", x.created_at, x.created_by));
      tasks.forEach(x => { const g = newsGroup(x.group_id); if (g && isProj(g)) add(x.group_id, "tasks", x.created_at, x.created_by); });
      ids.forEach(id => (S.members[id] || []).forEach(m => add(id, "members", m.joined_at, m.user_id)));
      S.newsRaw = raw; ids.forEach(newsCount);
    } catch (e) {}
    newsBusy = false; newsPaint();
  }
  hook("render", () => { try { newsPaint(); } catch (e) {} });
  setInterval(() => { if (!document.hidden) newsFetch(); }, 180000);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) newsFetch(); });

  /* Pages */
  const groupOf = gid => (S.groups || []).find(g => g.id === gid);
  // A Course Hub (kind "course", supabase-classmates.sql) has no owner: whoever started it is just a member
  const isOwner = g => g && g.kind !== "course" && g.owner_id === myId();
  const isHub = g => !!g && g.kind === "course";
  // An official hub (97-course-hubs.js) has an invite link, and keeps its size to itself until there are 10 people
  const hubId = g => window.SBHUBS ? SBHUBS.hubOf(g) : "";
  const fewIn = g => !!hubId(g) && (S.members[g.id] || []).length < 10;

  function offlineView(){
    const local = !sbConfig(), preview = inPreview();
    return `<div class="view-head"><h2>Groups</h2></div>
      <div class="empty grp-offline sb-es">${emptyArt("groups")}<strong>${preview ? "Sharing Isn't Available Here" : "Study Better Together"}</strong>
        ${preview ? "Study groups and share links work on the Studyboard website and in the desktop app, where you sign in to your Studyboard account." : `With a free Studyboard account you can:<ul class="grp-perks"><li><b>Run group projects</b> with tasks, who's doing what and due dates</li><li><b>Study together live</b> with a shared focus timer</li><li><b>Share decks and quizzes</b> with your group, or anyone, with a link</li></ul>`}
        ${preview ? "" : `<div class="row-actions" style="justify-content:center;margin-top:12px"><button class="btn primary" data-act="${local ? "sb-connect" : "sb-signin"}">${local && !SB_HOSTED ? "Set Up Sync" : "Sign In"}</button></div>`}</div>
      <section class="grp-file"><h3 class="fsec">Share Without an Account</h3>
        <p>Open a deck, then <b>Share › Share as File</b>.</p>
        <div class="row-actions"><button class="btn" data-act="grp-import">Import a Deck File</button><button class="btn" data-act="grp-to-decks">Go to Flashcards</button></div></section>`;
  }
  function errBox(msg, setup){
    return `<div class="grp-err" role="alert"><span>${esc(msg)}</span><button class="btn small" data-act="grp-retry">Try Again</button>${""}</div>`;
  }
  const isProj = g => !!g && g.kind === "project";
  const I_PROFILE = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9.5"/><circle cx="12" cy="10" r="3.2"/><path d="M6.2 18.4c1.3-2.2 3.4-3.4 5.8-3.4s4.5 1.2 5.8 3.4"/></svg>';
  function listView(){
    const gOrd = (() => { try { return JSON.parse(localStorage.getItem("studyboard:grpOrder") || "[]"); } catch (e) { return []; } })();
    const gs = S.groups ? S.groups.slice().sort((a, b) => { const ia = gOrd.indexOf(a.id), ib = gOrd.indexOf(b.id); return (ia < 0 ? 1e9 : ia) - (ib < 0 ? 1e9 : ib); }) : S.groups;
    const cards = (gs || []).map(g => {
      const ms = S.members[g.id] || [], ch = S.changed[g.id] || 0;
      // each part keeps its words together, so a wrapped line breaks between parts ("You Own / It" left "It" alone on a line)
      const meta = [isProj(g) ? "Group Project" : isHub(g) ? "Course Hub" : "Study Group", fewIn(g) ? "" : plural(ms.length, "Member"), isOwner(g) ? "You Own It" : ""].filter(Boolean).map(x => `<span class="g2-mseg">${esc(x)}</span>`).join(" · ");
      const pill = isProj(g) && g.project_due ? `<span class="g2-pill due">Due ${esc(fmtShort(g.project_due))}</span>` : ch ? `<span class="g2-pill grp-upd">${plural(ch, "Update")} for Your Copies</span>` : "";
      return `<article class="grp-card g2-card k-${isProj(g) ? "project" : "study"}${iconKey(g) ? " has-ic" : ""}" data-sort-id="${esc(g.id)}" style="--c:${esc(grpColor(g))}">
        <button class="grp-main" data-act="grp-open" data-id="${esc(g.id)}">
          <span class="g2-band"><span class="g2-kick">${esc(g.course || (isProj(g) ? "Group Project" : isHub(g) ? "Course Hub" : "Study Group"))}</span></span>
          <span class="g2-ring" aria-hidden="true">${ringIcon(g)}</span>
          <span class="grp-name">${esc(g.name)}</span>
          <span class="g2-meta">${meta}</span>
          <span class="gc-foot"><span class="grp-avs">${ms.slice(0, 6).map(m => av(m.display_name, m.user_id, g.id)).join("")}${ms.length > 6 ? `<span class="grp-av more">+${ms.length - 6}</span>` : ""}</span>${pill}</span>
        </button></article>`;
    }).join("");
    const name = S.name || (() => { try { return localStorage.getItem(NAMEK()); } catch(e) { return ""; } })();
    // Profile (the name and picture classmates see), beside Friends at the top
    const prof = `<button type="button" class="btn small grp-prof-btn" data-act="grp-name" title="${esc(name ? `Classmates see you as ${name}` : "Choose the name classmates see")}" aria-label="Profile${name ? `: classmates see you as ${esc(name)}` : ""}">${I_PROFILE}<span>Profile</span></button>`;
    return `<div class="view-head" data-grp-list><h2>Groups</h2>${fire("groupsHead").filter(x => typeof x === "string").join("")}${prof}</div>
      ${fire("groupsTop").filter(x => typeof x === "string").join("")}
      ${S.err ? errBox(S.err, S.setup) : offlineLine()}
      ${outHtml("")}
      ${gs == null ? (S.err ? "" : `<p class="status-msg"><span class="ai-spin" aria-hidden="true"></span> Loading your groups…</p>`)
        : gs.length ? `<div class="grp-grid" data-sortable="groups">${cards}</div>`
        : `<div class="empty sb-es">${emptyArt("groups")}<strong>No Groups Yet</strong>Start a study group or a group project, then send the invite code. Have a code? Enter it to join.<div class="row-actions" style="justify-content:center;margin-top:10px"><button class="btn primary" data-act="grp-new"${navigator.onLine === false ? ` disabled title="Needs the internet"` : ""}>New Group</button><button class="btn" data-act="grp-code">Enter a Code</button></div></div>`}
      ${(S.binned || []).length ? `<section class="grp-shares grp-binned"><h3 class="fsec">Recently Deleted Groups<span class="n">${S.binned.length}</span></h3>
        <p class="hint-line">Kept for 30 days with everything in them. Restoring brings a group back for all its members.</p>
        <ul class="grp-list">${S.binned.map(b => `<li class="grp-item"><div class="grp-item-main"><b>${esc(b.name)}</b><span class="mini">Deleted ${esc(fmtShort(String(b.deleted_at).slice(0, 10)))} · gone for good after ${esc(fmtShort(String(b.purge_at).slice(0, 10)))}</span></div>
          <div class="grp-item-btns"><button class="btn small" data-act="grp-restore" data-id="${esc(b.id)}">Restore</button></div></li>`).join("")}</ul></section>` : ""}
      <section class="grp-shares" id="grpShares">${sharesHtml()}</section>`;
  }
  function sharesHtml(){
    const list = S.shares;
    if (!list || !list.length) return "";
    return `<h3 class="fsec">${ICON_SHARE}Your Shared Decks<span class="n">${list.length}</span></h3>
      <ul class="grp-list">${list.map(s => { const d = decksArr().find(x => x.id === s.deck_id);
        return `<li class="grp-item"><div class="grp-item-main"><b>${esc(s.name)}</b><span class="mini">Code <span class="grp-code-sm">${esc(s.code)}</span> · ${plural(s.card_count, "card")} · updated ${esc(ago(s.updated_at, 1))}</span></div>
          <div class="grp-item-btns"><button class="btn small" data-act="grp-share-copy" data-id="${esc(s.code)}">Copy Link</button>${d ? `<button class="btn small" data-act="grp-deck-share" data-id="${esc(d.id)}">Manage</button>` : ""}<button class="x-btn" data-act="grp-share-stop" data-id="${esc(s.code)}" aria-label="Stop sharing ${esc(s.name)}">${CLOSE}</button></div></li>`; }).join("")}</ul>`;
  }
  async function loadShares(){
    if (S.sharesBusy || !online()) return;
    S.sharesBusy = true;
    try { S.shares = await api.myShares() || []; } catch(e) { S.shares = S.shares || []; }
    S.sharesBusy = false;
    const el = $("#grpShares"); if (el) el.innerHTML = sharesHtml();
  }

  function detailView(gid){
    const g = groupOf(gid);
    if (!g) return `<button class="back" data-act="grp-back">${BACK}All Groups</button><p class="status-msg"><span class="ai-spin" aria-hidden="true"></span> Opening the group…</p>`;
    return `<div id="grpDetail" data-gid="${esc(gid)}" data-kind="${GK.kindOf(g)}" data-feat="${esc([...hiddenOf(g)].sort().join())}" style="--c:${esc(grpColor(g))}">
      <button class="back" data-act="grp-back">${BACK}All Groups</button>
      ${headHtml(g)}
      ${S.errG[gid] ? errBox(S.errG[gid]) : offlineLine()}
      ${outHtml(gid)}
      ${setupNote(g)}
      ${panesHtml(g)}</div>`;
  }
  // Each kind of group has its own sections, one tab at a time
  const GFEAT = {
    study: [["decks", "Shared Decks"], ["quizzes", "Practice Quizzes"], ["qa", "Questions and Answers"], ["deadlines", "Deadlines"], ["chat", "Chat"],
            ["sessions", "Sessions"], ["together", "Study Together"], ["findtime", "Find a Time"], ["boards", "Shared Whiteboards and Maps"]],
    project: [["tasks", "Tasks"], ["chat", "Chat"], ["files", "Files and Links"], ["uploads", "File Uploads"], ["meetings", "Meetings"], ["findtime", "Find a Time"], ["boards", "Shared Whiteboards and Maps"]]
  };
  // Pro group features, in the same list with a PRO badge
  const GXFEAT = {
    study: [["weak", "Most-Missed Cards"], ["challenge", "Weekly Challenge"], ["topics", "Split Exam Topics"], ["livequiz", "Live Quiz"]],
    project: [["split", "Split the Work"], ["rubric", "Rubric Checklist"], ["report", "Contribution Report"]]
  };
  const hiddenOf = g => new Set(g && Array.isArray(g.hidden_features) ? g.hidden_features.filter(x => typeof x === "string") : []);
  // Most-Missed Cards and Weekly Challenge moved to Pro
  const PROSEC = new Set(["weak", "challenge"]);
  const proSecOk = g => { try { return gxOn(g); } catch (e) { return true; } };
  const featOn = (g, k) => !hiddenOf(g).has(k) && (!PROSEC.has(k) || proSecOk(g));
  // A new group starts with the core of its kind turned on. The rest waits in Edit > Features.
  // Study: decks, quizzes, sessions, Study Together and chat (and deadlines when it's for a course). Project: everything free is on
  // (if Meetings is turned off, Find a Time moves to Overview).
  const GDEF_OFF = {study: ["qa", "deadlines", "findtime", "boards"], project: []};
  const defaultHidden = (kind, course) => GDEF_OFF[kind === "project" ? "project" : "study"].filter(k => !(k === "deadlines" && course));
  // A week after a lean new group gets its second member, the owner's next action there shows what else it can turn on (once)
  const LEANK = () => "studyboard:grpLean:" + myId();
  const leanAll = () => { try { return JSON.parse(localStorage.getItem(LEANK()) || "{}") || {}; } catch (e) { return {}; } };
  const leanSet = (gid, v) => { const x = leanAll(); if (v) x[gid] = v; else delete x[gid]; try { localStorage.setItem(LEANK(), JSON.stringify(x)); } catch (e) {} };
  function moreTipDue(g){
    const mark = g && leanAll()[g.id];
    if (!mark || mark.shown || !isOwner(g)) return null;
    const off = GFEAT[isProj(g) ? "project" : "study"].filter(([k]) => hiddenOf(g).has(k));
    if (!off.length) { leanSet(g.id, null); return null; }
    const second = (S.members[g.id] || []).map(m => ts(m.joined_at)).filter(Boolean).sort((a, b) => a - b)[1];
    return second && Date.now() - second >= 7 * 864e5 ? off : null;
  }
  function moreTipSheet(g, off){
    leanSet(g.id, Object.assign({}, leanAll()[g.id], {shown: Date.now()}));
    const proj = isProj(g);
    openSheet(`<div class="sheet grp-more-tip">${head(proj ? "Add More to Your Project" : "Add More to Your Group")}<div class="sheet-body">
      <p style="margin:0 0 8px">${esc(g.name)} started with just the basics. Now that your ${proj ? "team" : "group"} is up and running, you can turn on more:</p>
      <ul class="gk-kind-feats">${off.map(([, l]) => `<li>${esc(l)}</li>`).join("")}</ul>
      <p class="mini" style="margin:8px 0 0">Only you can change this, in Edit under Features. You can turn anything off again later.</p></div>
      <div class="sheet-foot"><span class="spacer"></span><button type="button" class="btn" data-act="close">Not Now</button><button type="button" class="btn primary" data-act="grp-more-feats" data-id="${esc(g.id)}">Choose Features</button></div></div>`);
  }
  document.addEventListener("click", e => {
    const el = e.target.closest && e.target.closest("#grpDetail [data-act]"), gid = ui.grp;
    if (!el || !gid) return;
    setTimeout(() => { if (dlg.open || ui.grp !== gid) return; const g = groupOf(gid), off = moreTipDue(g); if (off) moreTipSheet(g, off); }, 500);
  });
  // Shared tab: whiteboards and concept maps, and how many more the group can share (3, or 10 in a Pro group: the server's count)
  const ROOM = {};
  function roomLine(g){
    const r = ROOM[g.id];
    if (!r || Date.now() - r.at > 15000) { ROOM[g.id] = Object.assign({}, r || {}, {at: Date.now()});
      api.sharedRoom(g.id).then(x => { if (!x || !Number(x.max)) return; ROOM[g.id] = {at: Date.now(), used: Number(x.used) || 0, max: Number(x.max), pro: !!x.pro};
        document.querySelectorAll(`.grp-room[data-gid="${CSS.escape(g.id)}"]`).forEach(el => { el.outerHTML = roomHtml(g.id); }); }).catch(() => {}); }
    return roomHtml(g.id);
  }
  function roomHtml(gid){
    const r = ROOM[gid]; if (!r || r.max == null) return `<p class="mini grp-room" data-gid="${esc(gid)}" hidden></p>`;
    const full = r.used >= r.max;
    return `<p class="mini grp-room${full ? " is-full" : ""}" data-gid="${esc(gid)}">${r.used} of ${r.max} shared${full ? `: take one off the group to share another${r.pro ? "" : ", or a member with Pro can make it a Pro group for up to 10"}` : r.pro ? "" : " · Pro groups can share up to 10"}</p>`;
  }
  const wbPaneHtml = g => (fire("grp-boards", g).filter(Boolean).join("") || `<section class="card grp-sec"><h3 class="fsec">Whiteboards</h3><p class="empty mini">Shared whiteboards show up here.</p></section>`) + roomLine(g);
  function panesHtml(g){
    const P = (k, html) => `<div class="grp-pane" data-pane="${k}" id="grpPane-${k}" role="tabpanel" aria-labelledby="grpTab-${k}"${paneOn(g, k)}>${html}</div>`, on = k => featOn(g, k);
    const owner = isOwner(g), none = `<p class="empty mini grp-feat-none">${owner ? "Every feature here is turned off. Turn them on in Edit Group, under Features." : "Nothing is turned on here yet."}</p>`;
    if (isProj(g)) return P("overview", overviewHtml(g)) + (on("tasks") ? P("tasks", ptHtml(g)) : "") + (on("files") ? P("files", linksHtml(g)) : "") + (on("meetings") ? P("meetings", sessionsHtml(g) + minutesHtml(g)) : "") + (on("boards") ? P("boards", wbPaneHtml(g)) : "") + (on("chat") ? P("chat", boardHtml(g)) : "") + P("members", membersHtml(g));
    const study = (on("decks") ? decksHtml(g) : "") + (on("quizzes") ? quizzesHtml(g) : "") + (on("weak") ? weakHtml(g) : "") + (on("qa") ? qaHtml(g) : "") + (on("deadlines") ? tasksHtml(g) : "") + ptHtml(g);
    return P("study", ["decks", "quizzes", "weak", "qa", "deadlines"].some(on) ? study : study + none) + (on("sessions") ? P("sessions", sessionsHtml(g)) : "") + (on("challenge") ? P("challenge", checkinHtml(g) + challengeHtml(g) + battleHtml(g)) : "") + (on("boards") ? P("boards", wbPaneHtml(g)) : "") + (on("chat") ? P("chat", boardHtml(g)) : "") + P("members", membersHtml(g));
  }
  const tabsOf = g => GK.tabsFor(GK.kindOf(g)).filter(([k], i) => i === 0 || k === "members" || featOn(g, k));
  const curTab = g => tabsOf(g).some(x => x[0] === S.tab[g.id]) ? S.tab[g.id] : tabsOf(g)[0][0];
  const paneOn = (g, k) => curTab(g) === k ? "" : " hidden";
  const tabsHtml = g => `<div class="grp-tabs" role="tablist" aria-label="Group sections">${tabsOf(g).map(([k, l]) => { const on = curTab(g) === k; return `<button type="button" role="tab" id="grpTab-${k}" class="${on ? "on" : ""}" aria-selected="${on}" aria-controls="grpPane-${k}" tabindex="${on ? 0 : -1}" data-act="grp-tab" data-t="${k}">${l}</button>`; }).join("")}</div>`;
  // A redraw keeps keyboard focus on the section tabs
  let tabFocus = false;
  document.addEventListener("focusin", e => { tabFocus = !!(e.target.closest && e.target.closest("#grpDetail .grp-tabs [role=tab]")); });
  const keepTabFocus = () => { if (!tabFocus || (document.activeElement && document.activeElement !== document.body)) return; const b = $('#grpDetail .grp-tabs [aria-selected="true"]'); if (b) b.focus(); };
  function showTab(g, t){
    if (!g || !tabsOf(g).some(x => x[0] === t)) return false;
    const hd = $("#grpHead"), was = hd && hd._html && hd._html === drawKey(headHtml(g));
    S.tab[g.id] = t;
    $$("#grpDetail .grp-pane").forEach(p => { p.hidden = p.dataset.pane !== t; });
    newsSeen(g.id, t);
    $$("#grpDetail .grp-tabs [role=tab]").forEach(b => { const on = b.dataset.t === t; b.classList.toggle("on", on); b.setAttribute("aria-selected", on); b.tabIndex = on ? 0 : -1; });
    // phones: the row scrolls sideways, so a tab tapped while half cut off at the edge (Meetings, Members) is brought into view
    // instead of staying selected but cut in half
    const row = $("#grpDetail .grp-tabs"), ob = row && $(".on", row);
    if (ob && row.scrollWidth > row.clientWidth) { const tr = row.getBoundingClientRect(), r = ob.getBoundingClientRect();
      if (r.left < tr.left || r.right > tr.right) row.scrollTo({left: row.scrollLeft + r.left - tr.left - (tr.width - r.width) / 2, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth"}); }
    // the header stays the same on every tab (it used to fold to a slim title row past the first one, which read as the page jumping)
    if (hd) setTimeout(stickTabs, 0);
    if (was) hd._html = drawKey(headHtml(g));   // the tab row now matches a fresh draw, so a live update needn't redraw the header for it
    // phones, with the tab row stuck at the top: the new section starts right under it
    const h = $("#grpHead"), tb = h && h.style.getPropertyValue("--grp-stick") && $(".grp-tabs", h), pn = $("#grpPane-" + t);
    if (tb && pn && h.getBoundingClientRect().top < 0) { const d = pn.getBoundingClientRect().top - tb.getBoundingClientRect().bottom - 8; if (d < 0) window.scrollBy(0, d); }
    refreshFab(); return true;
  }
  const BACK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 6l-6 6 6 6"/></svg>';
  // Phones: the group header sticks so that only its tab row stays in view under the app's top bar (101-phone-v2.css)
  function stickTabs(){
    const h = $("#grpHead"), t = h && $(".grp-tabs", h); if (!t) return;
    if (!(window.matchMedia && matchMedia("(max-width:639px)").matches)) { h.style.removeProperty("--grp-stick"); return; }
    const top = $("header.top"), cs = top && getComputedStyle(top), bar = top && /fixed|sticky/.test(cs.position) ? top.getBoundingClientRect().height : 0;
    const v = Math.round(bar - t.offsetTop) + "px"; if (h.style.getPropertyValue("--grp-stick") !== v) h.style.setProperty("--grp-stick", v);
    const on = $(".on", t); if (on && !t._seen) { t._seen = 1; const tr = t.getBoundingClientRect(), r = on.getBoundingClientRect(); t.scrollLeft += r.left - tr.left - (tr.width - r.width) / 2; } // a tab further along is brought to the middle, not to the edge where the one before it shows cut in half
  }
  // A part as drawn, less the numbered ids each companion face's SVG gets (98-companion uniqIds), which differ every draw
  const drawKey = html => html.replace(/-u[0-9a-z]+(?=["')])/g, "");
  hook("render", tab => {
    if (tab !== "groups" || !ui.grp) return;
    setTimeout(stickTabs, 0);
    // what the header was drawn from, so a live update that changes nothing in it leaves it alone (swapHead)
    const h = $("#grpHead"), g = groupOf(ui.grp); if (h && g) h._html = drawKey(headHtml(g));
  });
  window.addEventListener("resize", () => { if (ui.tab === "groups" && ui.grp) stickTabs(); });
  function headHtml(g){
    const ms = S.members[g.id] || [], proj = isProj(g), due = proj && GTL.isDay(g.project_due) ? `<span>Due ${esc(fmtShort(g.project_due))}</span>` : "";
    return `<div class="deck-head grp-head g2-head k-${proj ? "project" : "study"}${iconKey(g) ? " has-ic" : ""}" id="grpHead" style="--c:${esc(grpColor(g))}">
      <div class="g2-band"><span class="g2-kick">${proj ? `<span class="g2-kick-x">Group </span>Project` /* the first word drops on narrow phones, where the whole label was cut to "Group Proje…" */ : isHub(g) ? "Course Hub" : "Study Group"}</span>
        <div class="row-actions">${proj || !featOn(g, "together") ? "" : `<button class="btn g2-session" data-act="room-start">Study Together Now</button>`}${isHub(g) && !hubId(g) ? "" : `<button class="btn primary" data-act="grp-invite" data-id="${esc(g.id)}" aria-label="${proj ? "Invite Teammates" : "Invite Classmates"}">Invite<span class="g2-inv-x">&nbsp;${proj ? "Teammates" : "Classmates"}</span></button>`}${isOwner(g) ? `<button class="btn" data-act="grp-edit" data-id="${esc(g.id)}" aria-label="${proj ? "Edit project" : "Edit group"}">Edit</button>` : `<button class="btn" data-act="grp-leave" data-id="${esc(g.id)}" aria-label="Leave group">Leave</button>`}</div></div>
      <div class="g2-low"><span class="g2-ring" aria-hidden="true">${ringIcon(g)}</span>
        <div class="g2-txt"><h2>${esc(g.name)}</h2>
          <div class="g2-meta">${g.course ? `<span class="g2-code">${esc(g.course)}</span>` : ""}<span class="grp-avs">${ms.slice(0, 8).map(m => av(m.display_name, m.user_id)).join("")}${ms.length > 8 ? `<span class="grp-av more">+${ms.length - 8}</span>` : ""}</span>${due}</div></div></div>
      ${nextUpHtml(g)}
      ${tabsHtml(g)}
    </div>`;
  }
  const loadingLine = gid => S.items[gid] ? "" : `<p class="status-msg"><span class="ai-spin" aria-hidden="true"></span> Loading…</p>`;
  function decksHtml(g){
    const its = (S.items[g.id] || []).filter(x => x.kind === "deck"), owner = isOwner(g);
    const rows = its.map(it => {
      const p = it.data || {}, mine = it.user_id === myId(), copy = mine ? null : copyOfItem(it.id);
      const nc = Array.isArray(p.cards) ? p.cards.length : 0, nq = Array.isArray(p.quizzes) ? p.quizzes.length : 0;
      const src = mine ? state.decks[it.ref_id] : null, stale = src && deckPayload(src, nq > 0).hash !== p.hash;
      const upd = copy && ts(it.updated_at) > ts(copy.sharedFrom.v) + 1000;
      const btns = mine
        ? `${stale ? `<button class="btn small primary" data-act="grp-item-push" data-id="${esc(it.id)}">Update</button>` : ""}<button class="btn small" data-act="grp-item-view" data-id="${esc(it.id)}">View</button>`
        : copy ? `${upd ? `<button class="btn small primary" data-act="grp-item-update" data-id="${esc(it.id)}">Get Update</button>` : ""}<button class="btn small" data-act="grp-item-open" data-id="${esc(it.id)}">Open</button>`
        : `<button class="btn small primary" data-act="grp-item-study" data-id="${esc(it.id)}">Study Now</button><button class="btn small" data-act="grp-item-add" data-id="${esc(it.id)}">Add Copy</button>`;
      const mtBtn = window.SBMATCH && window.SBMATCH.usable(p.cards) >= window.SBMATCH.MATCH.MIN ? `<button class="btn small" data-act="grp-match" data-id="${esc(it.id)}" aria-label="Match: ${esc(it.title)}">Match</button>` : "";
      return `<li class="grp-item${upd ? " is-upd" : ""}"><button class="grp-item-main" data-act="grp-item-view" data-id="${esc(it.id)}"><b>${esc(it.title)}</b>
          <span class="mini">${plural(nc, "card")}${nq ? `, ${plural(nq, "practice quiz", "practice quizzes")}` : ""} · ${mine ? "Shared by you" : "Shared by " + esc(it.author_name || "a member")}${copy && !upd ? " · In your Flashcards" : ""}</span>
          ${upd ? `<span class="grp-chg">Updated ${esc(ago(it.updated_at, 1))}. Get the new cards and keep your progress.</span>` : stale ? `<span class="grp-chg">You changed this deck. Update the group's copy?</span>` : ""}</button>
        <div class="grp-item-btns">${btns}${mtBtn}${mine ? "" : repBtn(it)}${mine || owner ? `<button class="x-btn" data-act="grp-item-del" data-id="${esc(it.id)}" aria-label="Remove ${esc(it.title)} from the group">${CLOSE}</button>` : ""}</div></li>`;
    }).join("");
    return `<section class="grp-sec" id="grpDecks"><h3 class="fsec">${FC_ICON}<span class="fsec-t">Shared Decks <span class="n">${its.length}</span></span><span class="spacer"></span><button class="btn small" data-act="grp-share-deck" data-id="${esc(g.id)}">Share a Deck</button></h3>
      ${loadingLine(g.id) || (its.length ? `<ul class="grp-list">${rows}</ul>` : `<p class="grp-none">No decks yet. Share one of yours so everyone can study it.</p>`)}</section>`;
  }
  function tasksHtml(g){
    const today = todayISO(), owner = isOwner(g);
    const its = (S.items[g.id] || []).filter(x => x.kind === "task" && forGroupCourse(g, x.data)).map(it => ({it, f: taskFields(it.data)}))
      .sort((a, b) => ((a.f.due && a.f.due < today) - (b.f.due && b.f.due < today)) || (a.f.due || "9999").localeCompare(b.f.due || "9999") || (a.f.time || "").localeCompare(b.f.time || ""));
    const rows = its.map(({it, f}) => {
      const p = it.data || {}, mine = it.user_id === myId(), copy = mine ? null : copyOfTask(it.id), past = f.due && f.due < today;
      const upd = copy && ts(it.updated_at) > ts(copy.groupRef.v) + 1000, diff = upd ? taskDiff(copy, p) : [];
      const d = f.due ? parse(f.due) : null;
      const cl = p.course && (p.course.code || p.course.name);
      return `<li class="grp-item grp-task${past ? " is-past" : ""}${upd ? " is-upd" : ""}">
        <span class="grp-date" style="--c:${esc(matchCourse(p.course) ? colorOf(matchCourse(p.course)) : "var(--muted)")}">${d ? `<small>${esc(d.toLocaleDateString(undefined, {month: "short"}))}</small><b>${d.getDate()}</b>` : `<small>No</small><b>–</b>`}</span>
        <div class="grp-item-main"><b>${esc(f.title)}</b>
          <span class="mini">${[cl && esc(cl), esc(f.type), f.time && esc(fmtTime(f.time)), d && esc(d.toLocaleDateString(undefined, {weekday: "short"})), mine ? "Shared by you" : "Shared by " + esc(it.author_name || "a member")].filter(Boolean).join(" · ")}${copy && !upd ? " · On your board" : ""}</span>
          ${upd ? `<span class="grp-chg">Changed ${esc(ago(it.updated_at, 1))}${diff.length ? ": " + esc(diff.join(", ")) : ""}</span>` : ""}</div>
        <div class="grp-item-btns">${mine ? "" : copy ? (upd ? `<button class="btn small primary" data-act="grp-task-update" data-id="${esc(it.id)}">Update My Copy</button>` : `<button class="btn small" data-act="grp-task-open" data-id="${esc(it.id)}">Open</button>`) : `<button class="btn small primary" data-act="grp-task-add" data-id="${esc(it.id)}">Add to My Board</button>`}${mine ? "" : repBtn(it)}${mine || owner ? `<button class="x-btn" data-act="grp-item-del" data-id="${esc(it.id)}" aria-label="Remove ${esc(f.title)} from the group">${CLOSE}</button>` : ""}</div></li>`;
    }).join("");
    const nPast = its.filter(x => x.f.due && x.f.due < today).length;
    return `<section class="grp-sec" id="grpTasks"><h3 class="fsec"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4.5" width="18" height="16" rx="2"/><path d="M3 9h18M8 3v3M16 3v3"/></svg><span class="fsec-t">Shared Deadlines <span class="n">${its.length - nPast}${nPast ? ` upcoming, ${nPast} past` : ""}</span></span><span class="spacer"></span><button class="btn small" data-act="grp-share-tasks" data-id="${esc(g.id)}">Share Deadlines</button></h3>
      ${loadingLine(g.id) || (its.length ? `<ul class="grp-list">${rows}</ul>` : `<p class="grp-none">No deadlines yet. Share a course's upcoming tasks so nobody misses one.</p>`)}</section>`;
  }
  /* 1.12: message reactions, pins, check-ins, challenge, quizzes and study sessions */
  const REACTS = [["like", "\u{1F44D}", "Like"], ["love", "\u2764\uFE0F", "Love"], ["laugh", "\u{1F602}", "Funny"], ["party", "\u{1F389}", "Celebrate"], ["fire", "\u{1F525}", "Fire"], ["think", "\u{1F914}", "Hmm"]];
  const gi = d => `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const I_PIN = gi('<path d="M9 4h6l-1 6 3 3H7l3-3z"/><path d="M12 13v7"/>');
  const I_QUIZ = gi('<circle cx="12" cy="12" r="9"/><path d="M9.6 9.4a2.5 2.5 0 114 2c-.9.6-1.6 1.1-1.6 2.1M12 16.8v.1"/>');
  const I_CAL = gi('<rect x="3" y="4.5" width="18" height="16" rx="2"/><path d="M3 9h18M8 3v3M16 3v3M8 14l2.5 2.5L16 12"/>');
  const I_TROPHY = gi('<path d="M8 4h8v5a4 4 0 01-8 0zM8 6H4.5c0 3 1.5 4.5 3.5 5M16 6h3.5c0 3-1.5 4.5-3.5 5M12 13v4M8.5 20h7M10 17h4"/>');
  const I_CHECK = gi('<circle cx="12" cy="12" r="9"/><path d="M8 12.3l2.7 2.7L16 9.5"/>');
  const wkStart = t => { const d = t || todayISO(); return addDays(d, -((parse(d).getDay() + 6) % 7)); };
  const extOf = gid => { const x = S.ext[gid]; return x && x.ok ? x : null; };
  const mName = (gid, id) => { const m = (S.members[gid] || []).find(x => x.user_id === id); return m ? m.display_name || "Member" : "Member"; };
  const gPct = (c, t) => t ? Math.round(c / t * 100) : 0;
  const gMins = n => n >= 60 ? `${Math.floor(n / 60)}h${n % 60 ? " " + (n % 60) + "m" : ""}` : `${n}m`;
  const gWhen = x => { const d = new Date(x); return isNaN(d) ? "" : d.toLocaleString(undefined, {weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit"}); };
  const relDays = n => n <= 0 ? "today" : n === 1 ? "tomorrow" : `in ${n} days`;
  const canPin = (g, m) => isOwner(g) || m.user_id === myId();

  // Your own totals for this week, from this device's data
  function myWeek(){
    const wk = wkStart(); let focus = 0, quizzes = 0;
    try { focus = SBSTATS.focusMinutes(wk, todayISO()); } catch(e) {}
    const t0 = parse(wk).getTime();
    decksArr().forEach(d => {
      (d.aiQuizzes || []).forEach(qz => (qz.results || []).forEach(r => { if (r && r.at >= t0) quizzes++; }));
      (d.quizzes || []).forEach(r => { if (r && !r.ai && r.at >= t0) quizzes++; });
    });
    return {wk, focus: Math.max(0, Math.round(focus)), quizzes};
  }
  // Tell every group your totals for the week
  function reportStats(){
    if (!online() || !S.groups || !S.groups.length) return;
    const w = myWeek(), key = `${w.wk}|${w.focus}|${w.quizzes}`;
    S.groups.forEach(g => {
      const ext = S.ext[g.id];
      if ((ext && !ext.ok) || S.rep[g.id] === key) return;
      S.rep[g.id] = key;
      api.report(g.id, w.wk, w.focus, w.quizzes).then(() => {
        const x = extOf(g.id); if (!x) return;
        const r = x.stats.find(s => s.user_id === myId() && s.week === w.wk);
        if (r) { r.focus_min = Math.max(r.focus_min, w.focus); r.quizzes = Math.max(r.quizzes, w.quizzes); } else x.stats.push({group_id: g.id, user_id: myId(), week: w.wk, focus_min: w.focus, quizzes: w.quizzes});
        if (ui.tab === "groups" && ui.grp === g.id) patch(g.id);
      }).catch(e => { if (e.setup) S.ext[g.id] = Object.assign(S.ext[g.id] || {}, {ok: false, setup: true}); else delete S.rep[g.id]; });
    });
  }
  const reportSoon = () => { clearTimeout(S.repT); S.repT = setTimeout(reportStats, 2500); };
  async function loadExtras(gid){
    if (!online() || (S.ext[gid] && S.ext[gid].busy)) return;
    const prev = S.ext[gid]; S.ext[gid] = prev && prev.ok ? Object.assign(prev, {busy: true}) : {ok: false, busy: true};
    try {
      const [scores, rsvps, stats, checkins, reactions] = await Promise.all([api.scores(gid), api.rsvps(gid), api.stats(gid, addDays(wkStart(), -7)), api.checkins(gid, addDays(todayISO(), -60)), api.reactions(gid)]);
      S.ext[gid] = {ok: true, scores: scores || [], rsvps: rsvps || [], stats: stats || [], checkins: checkins || [], reactions: reactions || []};
      outApply(gid);
      if (ui.grp === gid) subscribeExtras(gid);
    } catch(e) { if (netErr(e) && prev && prev.ok) { prev.busy = false; goOffline(); } else S.ext[gid] = {ok: false, setup: !!e.setup}; }
    if (S.ext[gid].ok) reportStats();
    if (ui.tab === "groups" && ui.grp === gid && $("#grpDetail")) patch(gid);
  }
  // Owners see a note until the newer groups.sql has been run
  function setupNote(g){
    const x = S.ext[g.id];
    if (!x || x.ok || !x.setup || !isOwner(g)) return `<div id="grpSetup"></div>`;
    return `<div class="grp-note" id="grpSetup">The weekly challenge, check-ins, study sessions, reactions and pins need the latest <b>groups.sql</b>. ${esc(srvSetup("This", "groups.sql"))}</div>`;
  }

  /* Streaks and badges */
  function streakOf(ext, uid2){
    const days = new Set(ext.checkins.filter(c => c.user_id === uid2).map(c => c.day));
    let d = todayISO(); if (!days.has(d)) d = addDays(d, -1);
    let n = 0; while (days.has(d)) { n++; d = addDays(d, -1); }
    return n;
  }
  function weekVal(ext, gid, uid2, week, field){
    const r = ext.stats.find(s => s.user_id === uid2 && s.week === week);
    let v = r ? Number(r[field]) || 0 : 0;
    if (uid2 === myId() && week === wkStart()) { const w = myWeek(); v = Math.max(v, field === "quizzes" ? w.quizzes : w.focus); }
    return v;
  }
  // Last week's most focused member wears a small golden crown after their name
  const CHAMP_CROWN = `<svg class="grp-crown" viewBox="0 0 24 24" width="16" height="16" role="img" aria-label="Last week's champion"><title>Last week's champion: most focus time last week</title><path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5z" fill="#F5B82E" stroke="#B9830A" stroke-width="1.4" stroke-linejoin="round"/></svg>`;
  function badgesFor(g, uid2){
    const ext = extOf(g.id); if (!ext) return [];
    const out = [], st = streakOf(ext, uid2), its = S.items[g.id] || [];
    if (STREAK_HIDDEN) {} else if (st >= 7) out.push(["streak", "7-Day Streak", "Checked in 7 days in a row"]); else if (st >= 3) out.push(["streak", "3-Day Streak", "Checked in 3 days in a row"]);
    const goal = Number(g.weekly_goal) || 0;
    if (goal && weekVal(ext, g.id, uid2, wkStart(), "focus_min") >= goal) out.push(["goal", "Goal Met", `Reached the weekly goal of ${gMins(goal)}`]);
    const last = ext.stats.filter(s => s.week === addDays(wkStart(), -7) && s.focus_min > 0).sort((a, b) => b.focus_min - a.focus_min)[0];
    if (last && last.user_id === uid2) out.push(["champ", "Last Week's Champion", `Most focus time last week (${gMins(last.focus_min)})`]);
    if (ext.scores.some(s => s.user_id === uid2 && s.best_total >= 5 && gPct(s.best_correct, s.best_total) >= 90)) out.push(["quiz", "Quiz Whiz", "Scored 90% or more on a shared quiz"]);
    return out;
  }

  /* Exam countdown and next study session in the group header */
  function nextUpHtml(g){
    const its = S.items[g.id] || [], today = todayISO(), chips = [];
    // "Tue, Jan 5, 6:00 PM": its last part goes on a line of its own in a phone's row, where the join is hidden (css/100-phone.css)
    const two = (t, join) => { const i = t.lastIndexOf(join); return i < 0 ? esc(t) : `${esc(t.slice(0, i))}<i>${join}</i><span>${esc(t.slice(i + join.length))}</span>`; };
    const ex = its.filter(x => x.kind === "task" && forGroupCourse(g, x.data, true)).map(x => ({it: x, f: taskFields(x.data)})).filter(x => MILESTONE(x.f.type) && x.f.due && x.f.due >= today)
      .sort((a, b) => a.f.due.localeCompare(b.f.due) || (a.f.time || "").localeCompare(b.f.time || ""))[0];
    if (ex) { const n = dayDiff(today, ex.f.due); chips.push(`<span class="grp-chip${n <= 3 ? " soon" : ""}"><small>Next ${esc(ex.f.type.toLowerCase())}</small><b title="${esc(ex.f.title)}">${esc(ex.f.title)}</b><em>${two((n <= 0 ? "Today" : n === 1 ? "Tomorrow" : `${n} days away`) + " · " + fmtShort(ex.f.due), " · ")}</em></span>`); }
    // (a weekly one counts by its next time, not the first one it was made for)
    const at = x => { const t = ts(x.data.start), rp = x.data.repeat; return rp && rp.weekly ? GXP.nextWeekly(t, rp.until || "", Date.now() + 36e5) || 0 : t; };
    const nx = its.filter(x => x.kind === "event" && x.data).map(x => ({ev: x, at: at(x)})).filter(x => x.at > Date.now() - 36e5).sort((a, b) => a.at - b.at)[0], ev = nx && nx.ev;
    if (ev) chips.push(`<span class="grp-chip"><small>${isProj(g) ? "Next meeting" : "Next study session"}</small><b title="${esc(ev.title)}">${esc(ev.title)}</b><em>${two(gWhen(new Date(nx.at).toISOString()), ", ")}</em></span>`);
    return chips.length ? `<div class="grp-chips">${chips.join("")}</div>` : "";
  }

  /* Weekly challenge */
  function challengeHtml(g){
    const ext = extOf(g.id); if (!ext) return `<div id="grpChallenge"></div>`;
    const wk = wkStart(), last = addDays(wk, -7), mode = S.lb[g.id] || "focus", field = mode === "quiz" ? "quizzes" : "focus_min";
    const ms = S.members[g.id] || [], goal = Number(g.weekly_goal) || 0;
    const rows = ms.map(m => ({m, v: weekVal(ext, g.id, m.user_id, wk, field), f: weekVal(ext, g.id, m.user_id, wk, "focus_min")}))
      .sort((a, b) => b.v - a.v || String(a.m.display_name).localeCompare(String(b.m.display_name)));
    const max = Math.max(1, ...rows.map(r => r.v)), total = rows.reduce((a, r) => a + r.f, 0), need = goal * ms.length;
    const champ = ext.stats.filter(s => s.week === last && s.focus_min > 0).sort((a, b) => b.focus_min - a.focus_min)[0];
    const mine = rows.find(r => r.m.user_id === myId());
    const dl = Math.max(0, dayDiff(todayISO(), addDays(wk, 7)));
    return `<section class="grp-sec" id="grpChallenge"><h3 class="fsec">${I_TROPHY}Weekly Challenge<span class="n">resets in ${dl} day${dl === 1 ? "" : "s"}</span></h3>
      <div class="grp-card2">
        ${goal ? `<div class="grp-goal"><div class="grp-goal-top"><b>Group goal</b><span class="mini">${gMins(total)} of ${gMins(need)} (${gMins(goal)} each)</span></div><div class="score-bar"><i style="width:${Math.min(100, gPct(total, need))}%"></i></div>${total >= need ? `<span class="grp-chg">Goal reached. Nice teamwork.</span>` : mine && mine.f >= goal ? `<span class="grp-chg">You've hit your ${gMins(goal)}. Help the others get there.</span>` : mine ? `<span class="mini">You need ${gMins(Math.max(0, goal - mine.f))} more for your share.</span>` : ""}</div>` : ""}
        <div class="grp-seg" role="group" aria-label="Rank by"><button type="button" class="${mode === "focus" ? "on" : ""}" data-act="grp-lb" data-m="focus" aria-pressed="${mode === "focus"}">Focus Time</button><button type="button" class="${mode === "quiz" ? "on" : ""}" data-act="grp-lb" data-m="quiz" aria-pressed="${mode === "quiz"}">Quizzes Taken</button></div>
        <ol class="grp-lb">${rows.map((r, i) => `<li class="${r.m.user_id === myId() ? "me" : ""}"><span class="rk${i === 0 && r.v > 0 ? " top" : ""}">${i + 1}</span>${av(r.m.display_name, r.m.user_id)}<span class="nm"><span>${esc(r.m.display_name || "Member")}${r.m.user_id === myId() ? ` <span class="mini">(You)</span>` : ""}</span></span><span class="bar" aria-hidden="true"><i style="width:${Math.round(r.v / max * 100)}%"></i></span><b>${mode === "quiz" ? r.v : gMins(r.v)}</b></li>`).join("")}</ol>
        ${champ ? `<p class="mini grp-champ">Last week's champion: <b>${esc(mName(g.id, champ.user_id))}</b> with ${gMins(champ.focus_min)} of focus time.</p>` : `<p class="mini grp-champ">Focus sessions and quizzes you finish count automatically. Resets every Monday.</p>`}
      </div></section>`;
  }

  /* Daily check-in */
  function checkinHtml(g){
    const ext = extOf(g.id); if (!ext) return `<div id="grpCheckin"></div>`;
    const today = todayISO(), ms = S.members[g.id] || [], mine = ext.checkins.find(c => c.user_id === myId() && c.day === today);
    const todays = ext.checkins.filter(c => c.day === today).sort((a, b) => ts(a.updated_at) - ts(b.updated_at));
    const st = streakOf(ext, myId());
    return `<section class="grp-sec" id="grpCheckin"><h3 class="fsec">${I_CHECK}Daily Check-In<span class="n">${todays.length} of ${ms.length} today</span></h3>
      <form class="grp-check" id="grpCheck" data-gid="${esc(g.id)}"><input type="text" name="plan" maxlength="140" value="${esc(mine ? mine.plan : "")}" placeholder="What are you studying today?" aria-label="What are you studying today?" autocomplete="off"><button type="submit" class="btn primary small">${mine ? "Update" : "Check In"}</button>${mine ? `<button type="button" class="btn small" data-act="grp-check-done">${mine.done ? "Undo Done" : "Mark Done"}</button>` : ""}</form>
      ${STREAK_HIDDEN ? "" : st ? `<p class="mini grp-streak">Your streak: <b>${st} day${st === 1 ? "" : "s"}</b> in a row${mine ? "" : ". Check in today to keep it going"}.</p>` : `<p class="mini grp-streak">Check in on 3 days in a row for a streak badge.</p>`}
      ${todays.length ? `<ul class="grp-checks">${todays.map(c => `<li class="${c.done ? "done" : ""}">${av(mName(g.id, c.user_id), c.user_id)}<span class="nm"><b>${esc(c.user_id === myId() ? "You" : mName(g.id, c.user_id))}</b><span class="mini">${esc(c.plan || "Checked in")}</span></span>${c.done ? `<span class="pill ok">Done</span>` : ""}</li>`).join("")}</ul>` : `<p class="grp-none">Nobody has checked in yet today. Be the first and set the pace.</p>`}</section>`;
  }

  /* Quizzes */
  function quizPayload(qz, courseId){
    const c = courseOf(courseId), p = {v: 1, type: "quiz", quiz: cleanQuiz(qz), course: c ? {code: c.code || "", name: c.name || ""} : null};
    p.hash = hashOf(JSON.stringify(p.quiz));
    return p;
  }
  function cleanQuizPayload(p){
    if (!p || typeof p !== "object" || !p.quiz) return null;
    const cp = cleanPayload({name: "", cards: [], quizzes: [p.quiz], course: p.course});
    return cp && cp.quizzes[0] ? {quiz: cp.quizzes[0], course: cp.course} : null;
  }
  const quizSource = it => { const [did, qid] = String(it.ref_id || "").split(":"), d = state.decks[did], qz = d && (d.aiQuizzes || []).find(x => x.id === qid); return qz ? {d, qz} : null; };
  const scoresOf = (gid, itemId) => { const x = extOf(gid); return x ? x.scores.filter(s => s.item_id === itemId) : []; };
  function quizzesHtml(g){
    const its = (S.items[g.id] || []).filter(x => x.kind === "quiz"), owner = isOwner(g), ext = extOf(g.id);
    const rows = its.map(it => {
      const p = it.data || {}, nq = p.quiz && Array.isArray(p.quiz.questions) ? p.quiz.questions.length : 0, mine = it.user_id === myId();
      const sc = scoresOf(g.id, it.id), my = sc.find(s => s.user_id === myId());
      const src = mine ? quizSource(it) : null, stale = src && quizPayload(src.qz, src.d.courseId).hash !== p.hash;
      const copy = mine ? null : copyOfItem(it.id), upd = copy && ts(it.updated_at) > ts(copy.sharedFrom.v) + 1000;
      const top = sc.slice().sort((a, b) => gPct(b.best_correct, b.best_total) - gPct(a.best_correct, a.best_total))[0];
      return `<li class="grp-item${upd ? " is-upd" : ""}"><button class="grp-item-main" data-act="grp-quiz-scores" data-id="${esc(it.id)}"><b>${esc(it.title)}</b>
          <span class="mini">${plural(nq, "question")} · ${mine ? "Shared by you" : "Shared by " + esc(it.author_name || "a member")}${ext ? ` · ${sc.length ? plural(sc.length, "member") + " took it" : "No scores yet"}` : ""}${my ? ` · Your best ${gPct(my.best_correct, my.best_total)}%` : ""}</span>
          ${upd ? `<span class="grp-chg">Updated ${esc(ago(it.updated_at, 1))}. Taking it uses the new questions.</span>` : stale ? `<span class="grp-chg">You changed this quiz. Update the group's copy?</span>` : top && sc.length > 1 ? `<span class="grp-chg">Top score: ${esc(top.user_id ? mName(g.id, top.user_id) : "Anonymous")}, ${gPct(top.best_correct, top.best_total)}%</span>` : ""}</button>
        <div class="grp-item-btns">${stale ? `<button class="btn small primary" data-act="grp-quiz-push" data-id="${esc(it.id)}">Update</button>` : ""}<button class="btn small${stale ? "" : " primary"}" data-act="grp-quiz-take" data-id="${esc(it.id)}">${my ? "Retake" : "Take Quiz"}</button>${ext ? `<button class="btn small" data-act="grp-quiz-scores" data-id="${esc(it.id)}">Scores</button>` : ""}${mine ? "" : repBtn(it)}${mine || owner ? `<button class="x-btn" data-act="grp-item-del" data-id="${esc(it.id)}" aria-label="Remove ${esc(it.title)} from the group">${CLOSE}</button>` : ""}</div></li>`;
    }).join("");
    return `<section class="grp-sec" id="grpQuizzes"><h3 class="fsec">${I_QUIZ}<span class="fsec-t">Shared Quizzes <span class="n">${its.length}</span></span><span class="spacer"></span><button class="btn small" data-act="grp-share-quiz" data-id="${esc(g.id)}">Share a Quiz</button></h3>
      ${loadingLine(g.id) || (its.length ? `<ul class="grp-list">${rows}</ul>` : `<p class="grp-none">No quizzes yet. Share a practice quiz so everyone can test themselves and compare scores.</p>`)}</section>`;
  }
  function shareQuizSheet(g, pre){
    const list = [];
    decksArr().forEach(d => (d.aiQuizzes || []).forEach(qz => { if (qz.questions && qz.questions.length) list.push({d, qz}); }));
    if (!list.length) { toast("You have no quizzes yet. Open a flashcard deck and " + tapWord().toLowerCase() + " Make a Quiz."); return; }
    const mineIn = new Map((S.items[g.id] || []).filter(x => x.kind === "quiz" && x.user_id === myId()).map(x => [x.ref_id, x]));
    openSheet(`<form class="sheet">${head("Share a Quiz")}<div class="sheet-body">
      <p style="margin:0">Members take it right in their own app, and everyone's best score shows on the quiz. They get your questions, not your results.</p>
      <fieldset><legend>Quizzes</legend><div class="check-list grp-pick">${list.map(({d, qz}, i) => `<label class="mi-check"><input type="checkbox" name="q" value="${esc(d.id + ":" + qz.id)}" ${(pre ? d.id + ":" + qz.id === pre : i === 0) ? "checked" : ""}> <span><b>${esc(qz.title || "Practice Quiz")}</b> <span class="mini">${esc(d.name)} · ${plural(qz.questions.length, "question")}${mineIn.has(d.id + ":" + qz.id) ? " · already shared, sharing again updates it" : ""}</span></span></label>`).join("")}</div></fieldset></div>
      ${rightsBox()}<div class="sheet-foot"><span class="spacer"></span><button type="button" class="btn" data-act="close">Cancel</button><button type="button" class="btn primary" data-submit id="grpQGo">Share With ${esc(g.name.length > 22 ? "Group" : g.name)}</button></div></form>`, fd => {
      const picks = fd.getAll("q").map(v => { const [did, qid] = String(v).split(":"), d = state.decks[did], qz = d && (d.aiQuizzes || []).find(x => x.id === qid); return qz ? {d, qz, ref: v} : null; }).filter(Boolean);
      if (!picks.length) { toast("Tick the quizzes you want to share"); return false; }
      if (!rightsOk()) return false;
      const b = $("#grpQGo"); busyBtn(b, true);
      ensureName(async () => {
        try {
          const add = [];
          for (const {d, qz, ref} of picks) {
            const p = quizPayload(qz, d.courseId), title = str(qz.title, 300) || "Practice Quiz", ex = mineIn.get(ref);
            if (ex) await api.updateItem(ex.id, {title, data: p}); else add.push({group_id: g.id, kind: "quiz", ref_id: ref, title, data: p});
          }
          if (add.length) await api.addItems(add);
          if (dlg.open) dlg.close(); toast(`Shared ${plural(picks.length, "quiz", "quizzes")} with ${g.name}`); loadGroup(g.id);
        } catch(e) { busyBtn(b, false); toast(e.message); }
      }, () => busyBtn(b, false));
      return false;
    });
  }
  // Take a group quiz
  function takeQuiz(it){
    const cq = cleanQuizPayload(it.data); if (!cq) { toast("That quiz couldn't be read."); return; }
    const g = groupOf(it.group_id), src = it.user_id === myId() ? quizSource(it) : null;
    if (dlg.open) dlg.close();
    if (src) { startAiQuiz(src.d.id, src.qz.id); return; }
    const meta = {g: it.group_id, i: it.id, v: it.updated_at, by: it.author_name, n: g ? g.name : "", q: 1}, run = nd => { if (nd && nd.aiQuizzes[0]) startAiQuiz(nd.id, nd.aiQuizzes[0].id); };
    const ex = copyOfItem(it.id);
    if (!ex) { addDeckCopy({name: str(it.title, 120) || "Group Quiz", cards: [], quizzes: [cq.quiz]}, meta, matchCourse(cq.course) || matchCourse(g && g.course), run, true); return; }
    const cur = ex.aiQuizzes[0];
    if (!cur || ts(it.updated_at) > ts(ex.sharedFrom.v) + 1000) {
      const nd = clone(ex), nq = localQuiz(cq.quiz);
      if (cur) { nq.id = cur.id; nq.results = cur.results || []; }
      nd.aiQuizzes = [nq]; nd.sharedFrom = Object.assign({}, ex.sharedFrom, meta);
      saveDeck(nd, null);
      if (S.changed[it.group_id]) { S.changed[it.group_id]--; if (S.changed[it.group_id] <= 0) delete S.changed[it.group_id]; updateNavBadge(); }
      run(state.decks[nd.id] || nd); return;
    }
    run(ex);
  }
  // Your choice for a shared quiz's score, kept on this device
  const gqKey = itemId => "studyboard:gqshare:" + myId() + ":" + itemId;
  const gqPref = itemId => { try { return JSON.parse(localStorage.getItem(gqKey(itemId)) || "null"); } catch(e) { return null; } };
  const gqSetPref = (itemId, v) => { try { if (v) localStorage.setItem(gqKey(itemId), JSON.stringify(v)); else localStorage.removeItem(gqKey(itemId)); } catch(e) {} };
  const gqKeep = (itemId, right, total) => { const p = gqPref(itemId), better = !p || !p.t || right * p.t > p.c * total; gqSetPref(itemId, {shown: "private", c: better ? right : p.c, t: better ? total : p.t}); };
  // Ask how a finished group quiz's score is shared
  function shareScoreSheet(itemId, right, total, gid){
    const it = itemOf(itemId), g = groupOf(gid);
    openSheet(`<div class="sheet">${head("Share Your Score?")}<div class="sheet-body">
      <p style="margin:0">You got <b>${right}/${total}</b> (${gPct(right, total)}%)${it ? ` on ${esc(it.title)}` : ""}. How should ${g ? esc(g.name) : "the group"} see it?</p>
      <div class="menu-list">
        <button type="button" data-gq="name"><span>Share With My Name<span class="sub">Members see your name and score on the scoreboard</span></span></button>
        <button type="button" data-gq="anon"><span>Share Anonymously<span class="sub">Counts toward the class average. Nobody in the group, the owner included, sees it's yours</span></span></button>
        <button type="button" data-gq="private"><span>Keep It Private<span class="sub">Only you see it. You can still share it later from Scores</span></span></button>
      </div>
      <p class="mini" style="margin:0">Retakes use the same choice. Change it or remove your score any time from Scores.</p></div>
      <div class="sheet-foot"><span class="spacer"></span><button type="button" class="btn" data-act="close">Decide Later</button></div></div>`);
    dlg.querySelectorAll("[data-gq]").forEach(b => b.addEventListener("click", () => { const v = b.dataset.gq; dlg.close(); postScore(itemId, right, total, gid, v); }));
  }
  async function postScore(itemId, right, total, gid, shown){
    if (shown === "private") { gqKeep(itemId, right, total); toast("Kept private. Only you can see this score."); return; }
    try {
      await api.submitScore(itemId, right, total, shown);
      gqSetPref(itemId, null);
      const g = groupOf(gid);
      toast(`Score ${shown === "anon" ? "shared anonymously" : "posted"}${g ? (shown === "anon" ? " with " : " to ") + g.name : ""}: ${right}/${total}`);
      if (gid && S.ext[gid] && S.ext[gid].ok) loadExtras(gid);
    } catch(e) { toast(e.message); }
  }
  function scoresSheet(it){
    const g = groupOf(it.group_id), ext = extOf(it.group_id), sc = scoresOf(it.group_id, it.id), ms = S.members[it.group_id] || [];
    const named = ms.map(m => ({m, s: sc.find(x => x.user_id && x.user_id === m.user_id)}));
    const anon = sc.filter(x => !x.user_id).map(s => ({m: null, s}));
    const rows = named.concat(anon)
      .sort((a, b) => (b.s ? gPct(b.s.best_correct, b.s.best_total) : -1) - (a.s ? gPct(a.s.best_correct, a.s.best_total) : -1) || String(a.m ? a.m.display_name : "~").localeCompare(String(b.m ? b.m.display_name : "~")));
    const avg = sc.length ? Math.round(sc.reduce((a, s) => a + gPct(s.best_correct, s.best_total), 0) / sc.length) : 0;
    const my = sc.find(s => s.user_id === myId()), kept = !my && gqPref(it.id), nAnon = anon.length + (my && my.shown === "anon" ? 1 : 0);
    const li = (r, i) => {
      if (!r.m) return `<li class="anon"><span class="rk${i === 0 ? " top" : ""}">${i + 1}</span><span class="grp-av" aria-hidden="true">?</span><span class="nm">Anonymous</span><b>${r.s.best_correct}/${r.s.best_total}<span class="mini"> ${gPct(r.s.best_correct, r.s.best_total)}%</span></b></li>`;
      const me = r.m.user_id === myId();
      return `<li class="${me ? "me" : ""}${r.s ? "" : " none"}"><span class="rk${i === 0 && r.s ? " top" : ""}">${r.s ? i + 1 : "–"}</span>${av(r.m.display_name, r.m.user_id)}<span class="nm"><span>${esc(r.m.display_name || "Member")}${me ? ` <span class="mini">(You${r.s && r.s.shown === "anon" ? ", anonymous to others" : ""})</span>` : ""}</span>${r.s ? `<span class="mini">${r.s.attempts ? plural(r.s.attempts, "attempt") : ""}${r.s.attempts > 1 ? `, latest ${gPct(r.s.last_correct, r.s.last_total)}%` : ""}</span>` : `<span class="mini">${me && kept ? `Kept private: ${kept.c}/${kept.t}` : "No score shared"}</span>`}</span>${r.s ? `<b>${r.s.best_correct}/${r.s.best_total}<span class="mini"> ${gPct(r.s.best_correct, r.s.best_total)}%</span></b>` : ""}</li>`;
    };
    const btn = (v, label) => `<button type="button" class="btn small" data-act="grp-score-shown" data-id="${esc(it.id)}" data-v="${v}">${label}</button>`;
    const mine = !ext ? "" : my
      ? `<div class="grp-myscore"><span class="mini">Your score is shared ${my.shown === "anon" ? "anonymously" : "with your name"}.</span>${my.shown === "anon" ? btn("name", "Show My Name") : btn("anon", "Make Anonymous")}${btn("none", "Remove My Score")}</div>`
      : kept && kept.t ? `<div class="grp-myscore"><span class="mini">Your score is private.</span>${btn("name", "Share With My Name")}${btn("anon", "Share Anonymously")}</div>` : "";
    openSheet(`<div class="sheet">${head(it.title)}<div class="sheet-body">
      ${ext ? `<p style="margin:0">${sc.length ? `${plural(sc.length, "member")} shared a score${nAnon ? ` (${nAnon} anonymously)` : ""}. Class average (best scores): <b>${avg}%</b>.` : "Nobody has shared a score yet. Be the first."}</p>
      <ol class="grp-lb scores">${rows.map(li).join("")}</ol>${mine}`
      : `<p style="margin:0">Scores need the latest groups.sql. ${esc(srvSetup("This", "groups.sql"))}</p>`}</div>
      <div class="sheet-foot"><span class="spacer"></span><button type="button" class="btn" data-act="close">Close</button><button type="button" class="btn primary" data-act="grp-quiz-take" data-id="${esc(it.id)}">${my || kept ? "Retake Quiz" : "Take Quiz"}</button></div></div>`);
  }
  async function setScoreShown(itemId, v, sure){
    const it = itemOf(itemId); if (!it) return;
    const gid = it.group_id, my = scoresOf(gid, itemId).find(s => s.user_id === myId()), kept = gqPref(itemId);
    if (my && v === "none" && !sure) { confirmSheet("Remove your score?", "It comes off this quiz's scoreboard and the class average. Your own results stay in your Flashcards.", "Remove", () => setScoreShown(itemId, v, true)); return; }
    try {
      if (my) {
        await api.scoreShown(itemId, v);
        if (v === "none") gqKeep(itemId, my.best_correct, my.best_total);
        toast(v === "none" ? "Your score was removed from the group." : v === "anon" ? "Your score is now anonymous." : "Your score now shows your name.");
      } else if (kept && kept.t && v !== "none") { await api.submitScore(itemId, kept.c, kept.t, v); gqSetPref(itemId, null); toast(v === "anon" ? "Score shared anonymously." : "Score shared."); }
      else return;
      await loadExtras(gid);
      const fresh = itemOf(itemId); if (fresh) scoresSheet(fresh);
    } catch(e) { toast(e.message); }
  }

  /* Study sessions */
  function sessionsHtml(g){
    const ext = extOf(g.id); if (!ext) return `<div id="grpSessions"></div>`;
    const now = Date.now(), all = (S.items[g.id] || []).filter(x => x.kind === "event" && x.data && ts(x.data.start)), owner = isOwner(g);
    const at = it => typeof occStart === "function" ? (occStart(it) || ts(it.data.start)) : ts(it.data.start);
    const up = all.filter(x => at(x) >= now - 72e5).sort((a, b) => at(a) - at(b)), past = all.filter(x => at(x) < now - 72e5).sort((a, b) => at(b) - at(a)).slice(0, 3);
    const row = (it, isPast) => {
      const d = new Date(at(it)), rs = ext.rsvps.filter(r => r.item_id === it.id), my = rs.find(r => r.user_id === myId()), mine = it.user_id === myId(), wk = !!(it.data.repeat && it.data.repeat.weekly);
      const names = st => rs.filter(r => r.status === st).map(r => r.user_id === myId() ? "You" : mName(g.id, r.user_id));
      const yes = names("yes"), maybe = names("maybe");
      const rp = outPend(g.id, o => o.k === "rsvp" && o.item === it.id);
      const btn = (s, label) => `<button class="btn small${my && my.status === s ? " primary" : ""}${rp && my && my.status === s ? " is-pending" : ""}" data-act="grp-rsvp" data-id="${esc(it.id)}" data-s="${s}" aria-pressed="${!!(my && my.status === s)}"${rp && my && my.status === s ? ` title="${OUT_PEND}"` : ""}>${label}</button>`;
      return `<li class="grp-item grp-task${isPast ? " is-past" : ""}">
        <span class="grp-date" style="--c:var(--accent)"><small>${esc(d.toLocaleDateString(undefined, {month: "short"}))}</small><b>${d.getDate()}</b></span>
        <div class="grp-item-main"><b>${esc(it.title)}</b>
          <span class="mini">${esc(gWhen(at(it)))} to ${esc(new Date(at(it) + sessMins(it) * 60000).toLocaleTimeString(undefined, {hour: "numeric", minute: "2-digit"}))}${wk ? " · Every week" + (it.data.repeat.until ? " until " + esc(fmtShort(it.data.repeat.until)) : "") : ""}${it.data.where ? " · " + esc(it.data.where) : ""} · ${mine ? "Proposed by you" : "Proposed by " + esc(it.author_name || "a member")}</span>
          ${it.data.notes ? `<span class="mini">${esc(str(it.data.notes, 300))}</span>` : ""}
          ${!isPast && calCopy(it.id) ? `<span class="mini grp-oncal">On your calendar</span>` : ""}
          <span class="mini grp-rsvp-sum"><b>${yes.length}</b> going${maybe.length ? `, ${maybe.length} maybe` : ""}${yes.length ? ` · ${esc(yes.slice(0, 6).join(", "))}${yes.length > 6 ? ` +${yes.length - 6}` : ""}` : ""}</span></div>
        <div class="grp-item-btns">${isPast ? "" : btn("yes", "I'm In") + btn("maybe", "Maybe") + btn("no", "Can't") + (calCopy(it.id) ? "" : `<button class="btn small" data-act="grp-cal-add" data-id="${esc(it.id)}">Add to My Calendar</button>`)}${mine ? `<button class="btn small" data-act="grp-event-edit" data-id="${esc(it.id)}">Edit</button>` : repBtn(it)}${mine || owner ? `<button class="x-btn" data-act="grp-item-del" data-id="${esc(it.id)}" aria-label="Remove ${esc(it.title)} from the group">${CLOSE}</button>` : ""}</div></li>`;
    };
    return `<section class="grp-sec" id="grpSessions"><h3 class="fsec">${I_CAL}<span class="fsec-t">${isProj(g) ? "Meetings" : "Study Sessions"} <span class="n">${up.length} upcoming</span></span><span class="spacer"></span>${!isProj(g) && typeof gxOn === "function" && gxOn(g) && !featOn(g, "findtime") ? `<button class="btn small" data-act="gx-ft" data-id="${esc(g.id)}">Find a Time</button>` : `<button class="btn small" data-act="grp-event-new" data-id="${esc(g.id)}">Propose a Time</button>`}</h3>
      ${loadingLine(g.id) || (all.length ? `<ul class="grp-list">${up.map(it => row(it, false)).join("")}${past.map(it => row(it, true)).join("")}</ul>` : `<p class="grp-none">Nothing planned. Propose a time, like Thursday at 6 pm, and see who can make it.</p>`)}</section>`;
  }
  /* Sessions you're in, on your own calendar */
  const SESS_LENS = [30, 45, 60, 90, 120, 180];
  const sessMins = it => { const m = Math.round(Number(it && it.data && it.data.mins)); return m >= 15 && m <= 600 ? m : 60; };
  const lenTxt = m => m < 60 ? `${m} min` : `${Math.floor(m / 60)} ${m < 120 ? "hour" : "hours"}${m % 60 ? ` ${m % 60} min` : ""}`;
  const calCopy = itemId => eventsArr().find(e => e.groupRef && e.groupRef.i === itemId) || null;
  function calEvent(g, it, prev){
    const d = it.data || {}, s0 = new Date(d.start); if (isNaN(s0)) return null;
    const e0 = new Date(s0.getTime() + sessMins(it) * 60000), hm = x => `${String(x.getHours()).padStart(2, "0")}:${String(x.getMinutes()).padStart(2, "0")}`;
    const line = `${isProj(g) ? "Meeting" : "Study session"} with ${g.name}.${d.notes ? " " + str(d.notes, 300) : ""}`;
    return normEvent(Object.assign({id: uid()}, prev, {title: str(it.title, 120), courseId: (prev && prev.courseId) || matchCourse(g.course) || "", date: iso(s0), start: hm(s0), end: iso(e0) === iso(s0) ? hm(e0) : "23:59", allDay: false,
      where: str(d.where, 120), notes: line,
      repeat: d.repeat && d.repeat.weekly ? {days: [s0.getDay()], every: 1, until: isDate(d.repeat.until) ? d.repeat.until : ""} : null, groupRef: {g: g.id, i: it.id, v: it.updated_at || "", n: g.name, s: line}}));
  }
  function calAdd(g, it, label){
    if (calCopy(it.id)) return false;
    const ev = calEvent(g, it); if (!ev) return false;
    applyChanges([{kind: "event", id: ev.id, after: ev}], label || `Added ${it.title} to your calendar`);
    return true;
  }
  function calDrop(it){
    const ev = calCopy(it.id); if (!ev) return;
    applyChanges([{kind: "event", id: ev.id, after: null}], `Removed ${it.title} from your calendar`);
  }
  // Copies follow changes to the session, and go when it is removed
  function calSync(gid){
    const g = groupOf(gid), its = S.items[gid]; if (!g || !its) return;
    const ch = [];
    eventsArr().filter(e => e.groupRef && e.groupRef.g === gid).forEach(e => {
      const it = its.find(x => x.id === e.groupRef.i && x.kind === "event");
      if (!it) { ch.push({kind: "event", id: e.id, after: null}); return; }
      if (String(it.updated_at || "") === String(e.groupRef.v || "")) return;
      // (what you typed in the notes of your copy stays: only the group's own line changes)
      const n = calEvent(g, it, e); if (n) { const had = String(e.notes || ""), s0 = String((e.groupRef || {}).s || ""); if (s0 ? had !== s0 : had.includes("\n")) { const own = (s0 && had.includes(s0) ? had.replace(s0, "") : s0 ? had : had.split("\n").slice(1).join("\n")).trim(); if (own && !n.notes.includes(own)) n.notes += "\n" + own; } ch.push({kind: "event", id: e.id, after: n}); }
    });
    // (one the group removed can be found in Recently Deleted)
    const gone = ch.filter(c => !c.after), rest = ch.filter(c => c.after);
    if (rest.length) applyChanges(rest, null);
    if (gone.length) applyChanges(gone, "");
  }
  // The start times of a session between two moments
  function sessTimes(it, from, to){
    const d = it.data || {}, t0 = ts(d.start), len = sessMins(it) * 60000, out = []; if (!t0) return out;
    if (!(d.repeat && d.repeat.weekly)) { if (t0 + len > from && t0 < to) out.push([t0, t0 + len]); return out; }
    const until = isDate(d.repeat.until) ? parse(d.repeat.until).getTime() + 864e5 : Infinity;
    for (let s1 = new Date(t0); s1.getTime() < to && s1.getTime() < until; s1.setDate(s1.getDate() + 7)) { const a = s1.getTime(); if (a + len > from) out.push([a, a + len]); }
    return out;
  }
  function eventSheet(g, it){
    const tom = addDays(todayISO(), 1), pj = isProj(g), ed = it ? it.data || {} : null, sd = ed && ts(ed.start) ? new Date(ed.start) : null, p2 = n => String(n).padStart(2, "0");
    const dDate = sd ? `${sd.getFullYear()}-${p2(sd.getMonth() + 1)}-${p2(sd.getDate())}` : tom, dTime = sd ? `${p2(sd.getHours())}:${p2(sd.getMinutes())}` : "18:00";
    openSheet(`<form class="sheet">${head(it ? (pj ? "Edit Meeting" : "Edit Study Session") : pj ? "Propose a Meeting" : "Propose a Study Session")}<div class="sheet-body">${REQ_NOTE}
      <label class="f"><span class="lh">${pj ? "What Is the Meeting About?" : "What Will You Study?"} ${REQ}</span><input type="text" name="title" required maxlength="120" autofocus value="${esc(it ? it.title : "")}" placeholder="${pj ? "e.g. Poster planning call" : "e.g. Biology midterm review"}"></label>
      <div class="two"><label class="f"><span class="lh">Day ${REQ}</span><input type="date" name="date" required value="${dDate}"${it ? "" : ` min="${todayISO()}"`}></label>
      <label class="f"><span class="lh">Time ${REQ}</span><input type="time" name="time" required value="${dTime}"></label></div>
      <label class="f"><span class="lh">Length</span><select name="mins">${[...new Set(SESS_LENS.concat(sessMins(it)))].sort((a, b) => a - b).map(m => `<option value="${m}"${m === sessMins(it) ? " selected" : ""}>${esc(lenTxt(m))}</option>`).join("")}</select></label>
      <label class="f"><span class="lh">Where <span class="hint">optional</span></span><input type="text" name="where" maxlength="120" value="${esc(ed ? ed.where || "" : "")}" placeholder="e.g. Library room 204, or a video call link"></label>
      <label class="f"><span class="lh">Notes <span class="hint">optional</span></span><textarea name="notes" rows="2" maxlength="500" placeholder="${pj ? "Agenda, what to bring" : "What to bring or cover"}">${esc(ed ? ed.notes || "" : "")}</textarea></label>
      ${typeof gxOn === "function" && gxOn(g) ? `<div class="two"><label class="mi-check" style="align-self:end"><input type="checkbox" name="weekly"${ed && ed.repeat && ed.repeat.weekly ? " checked" : ""}> Every week</label><label class="f"><span class="lh">Until <span class="hint">optional</span></span><input type="date" name="until" value="${esc(ed && ed.repeat && ed.repeat.until || "")}"></label></div>` : ""}
      <p class="mini" style="margin:0">Members answer I'm In, Maybe or Can't. Propose a few times to find the one that works for most people.</p></div>
      <div class="sheet-foot"><span class="spacer"></span><button type="button" class="btn" data-act="close">Cancel</button><button type="button" class="btn primary" data-submit id="grpEvGo">${it ? "Save" : "Propose"}</button></div></form>`, fd => {
      const title = String(fd.get("title") || "").trim().slice(0, 120), date = String(fd.get("date") || ""), time = String(fd.get("time") || "");
      if (!title || !isDate(date) || !/^\d\d:\d\d$/.test(time)) return false;
      const start = new Date(`${date}T${time}`); if (isNaN(start)) return false;
      const b = $("#grpEvGo"); busyBtn(b, true);
      ensureName(async () => {
        try {
          const data = {v: 1, type: "event", start: start.toISOString(), mins: sessMins({data: {mins: fd.get("mins")}}), where: str(fd.get("where"), 120).trim(), notes: str(fd.get("notes"), 500).trim()};
          if (fd.get("weekly")) { const until = String(fd.get("until") || ""); data.repeat = {weekly: true, until: isDate(until) && until >= date ? until : ""}; }
          // Every Week isn't offered without Pro: a session that already repeats keeps doing so
          else if (ed && ed.repeat && !gxOn(g)) data.repeat = ed.repeat;
          if (it) {
            const row = await api.updateItem(it.id, {title, data}); Object.assign(it, row || {title, data});
            if (dlg.open) dlg.close(); toast("Saved the changes"); calSync(g.id); patch(g.id); return;
          }
          const rows = await api.addItems([{group_id: g.id, kind: "event", ref_id: "", title, data}]);
          if (dlg.open) dlg.close();
          if (rows && S.items[g.id]) { S.items[g.id] = rows.concat(S.items[g.id]); patch(g.id); }
          if (!(rows && rows[0] && calAdd(g, rows[0], `Proposed ${title}. It's on your calendar too.`))) toast(`Proposed ${title}`);
          api.rsvp(rows && rows[0] ? rows[0].id : "", "yes").then(() => loadExtras(g.id)).catch(() => {});
          loadGroup(g.id);
        } catch(e) { busyBtn(b, false); toast(e.message); }
      }, () => busyBtn(b, false));
      return false;
    });
  }

  // A part redrawn with exactly what it already shows (a live update often refreshes the whole page while the open section
  // hasn't changed, and two loads land back to back) keeps its node: replacing it anyway churned the open section on every
  // update. Anything changed on the page since it was drawn (a menu opened, a busy button) means it is redrawn as before.
  const drawnSame = (el, key) => el._sk === key && el._so === el.outerHTML;
  const drawnAs = (n, key) => { n._sk = key; requestAnimationFrame(() => requestAnimationFrame(() => { if (n.isConnected && n._sk === key) n._so = n.outerHTML; })); };
  function replaceKeep(el, html, id){
    const key = drawKey(html);
    if (drawnSame(el, key)) return;
    const prev = new Map([...el.querySelectorAll(".score-bar")].map(b => [b.getAttribute("aria-label") || "", b.firstElementChild ? b.firstElementChild.style.width : ""]));
    el.outerHTML = html;
    const n = id && document.getElementById(id); if (!n) return;
    drawnAs(n, key);
    n.querySelectorAll(".score-bar").forEach(b => {
      const i = b.firstElementChild, k = b.getAttribute("aria-label") || ""; if (!i || !prev.has(k) || !prev.get(k) || prev.get(k) === i.style.width) return;
      const to = i.style.width; i.style.width = prev.get(k); void i.offsetWidth; requestAnimationFrame(() => { i.style.width = to; });
    });
  }
  const swapEl = (id, html) => { const el = document.getElementById(id); if (el) replaceKeep(el, html, id); };
  const kindItems = (gid, kind) => (S.items[gid] || []).filter(x => x.kind === kind);
  const myItem = (gid, kind) => kindItems(gid, kind).find(x => x.user_id === myId());
  const addRows = (gid, rows) => { if (rows && rows.length && S.items[gid]) S.items[gid] = rows.concat(S.items[gid]); };
  const canRemove = (g, it) => it.user_id === myId() || isOwner(g);
  const rmBtn = (it, what) => `<button class="x-btn" data-act="grp-item-del" data-id="${esc(it.id)}" aria-label="Remove ${esc(str(what || it.title, 60))} from the group">${CLOSE}</button>`;
  const by = (g, it) => it.user_id === myId() ? "you" : esc(it.author_name || "a member");
  // The title and its count share one span, so on a narrow card the title wraps beside the button instead of the button dropping to a line of its own
  const secHead = (icon, title, n, btn) => `<h3 class="fsec">${icon}<span class="fsec-t">${title}${n == null ? "" : ` <span class="n">${n}</span>`}</span><span class="spacer"></span>${btn || ""}</h3>`;
  const I_LINK = gi('<path d="M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1-1"/>');
  const I_NOTE = gi('<path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5M9 13h7M9 17h5"/>');
  const I_ASK = gi('<path d="M4 5h16v11H9l-5 4z"/><path d="M9.5 9.5a2.5 2.5 0 114 2c-.8.5-1.5 1-1.5 1.8M12 15v.1"/>');
  const I_WEAK = gi('<path d="M12 3l9 16H3z"/><path d="M12 10v4M12 17v.1"/>');
  const I_CUBE = gi(TYPE_ICONS.Project);
  const noSetup = (what, g) => isOwner(g) ? `<div class="grp-note">${esc(what)} need the latest <b>groups.sql</b>. ${esc(srvSetup("This", "groups.sql"))}</div>` : "";

  /* Roles: one per member, chosen by that member (a "role" item whose ref_id is the member) */
  const roleOf = (gid, uid2) => { const it = kindItems(gid, "role").find(x => x.user_id === uid2); return it && it.data && (GK.ROLES.some(r => r[0] === it.data.role) || (it.data.role === "custom" && str(it.data.label, 30).trim())) ? it.data.role : ""; };
  const roleName = (gid, uid2) => { const k = roleOf(gid, uid2); if (!k) return ""; if (k !== "custom") return GK.roleLabel(k); const it = kindItems(gid, "role").find(x => x.user_id === uid2); return str(it.data.label, 30).trim(); };
  async function setRole(g, key, label){
    const cur = myItem(g.id, "role"), custom = key === "custom", name = custom ? str(label, 30).trim() : GK.roleLabel(key);
    if ((custom && !name) || (!key && !cur)) return;
    const same = cur && cur.data && cur.data.role === key && (!custom || str(cur.data.label, 30).trim() === name), data = custom ? {v: 1, role: "custom", label: name} : {v: 1, role: key};
    try {
      if (cur && (same || !key)) { await api.removeItem(cur.id); S.items[g.id] = S.items[g.id].filter(x => x.id !== cur.id); }
      else if (cur) { const row = await api.updateItem(cur.id, {title: name, data}); Object.assign(cur, row || {}); }
      else await new Promise(res => ensureName(async () => { try { addRows(g.id, await api.addItems([{group_id: g.id, kind: "role", ref_id: myId(), title: name, data}])); } catch(e) { toast(e.message); } res(); }, res));
    } catch(e) { toast(e.message); }
    patch(g.id);
  }

  document.addEventListener("submit", e => {
    const f = e.target; if (!f || f.id !== "gkRoleForm") return;
    e.preventDefault();
    const g = groupOf(f.dataset.gid); if (!g) return;
    const v = str(new FormData(f).get("role"), 30).trim(); if (!v) { const i = $("input", f); if (i) i.focus(); return; }
    const preset = GK.ROLES.find(x => x[1].toLowerCase() === v.toLowerCase());
    setRole(g, preset ? preset[0] : "custom", v);
  });
  /* Overview (group projects) */
  function overviewHtml(g){
    if (!isProj(g)) return `<div id="grpOverview"></div>`;
    const x = ptX(g.id), today = todayISO(), cd = GK.countdown(g.project_due, today), me = myId(), ms = (S.members[g.id] || []).filter(m => m.user_id === me || !S.blocked.has(m.user_id));
    const mine = roleOf(g.id, me), wait = S.pt[g.id] && S.pt[g.id].setup ? "Tasks need the latest groups.sql." : "Loading…";
    const live = x ? (act => x.tasks.filter(t => act.has(t.list_id)))(new Set(x.lists.filter(l => !l.archived).map(l => l.id))) : [];
    const ov = x ? GK.overview(live, ms, today) : null;
    const lateTasks = live.filter(t => !t.deleted && t.status !== "done" && GTL.due(t.due_at, today).late).sort((a, b) => String(a.due_at).localeCompare(String(b.due_at)));
    const dueLine = GTL.isDay(g.project_due) ? `Due ${esc(parse(g.project_due).toLocaleDateString(undefined, {weekday: "long", month: "long", day: "numeric"}))}` : (isOwner(g) ? `<button class="link-btn" data-act="grp-edit" data-id="${esc(g.id)}">Set a Due Date</button> so everyone sees the countdown` : "The owner hasn't set a due date yet");
    const hero = `<div class="gk-hero k-${cd.k}"><div class="gk-hero-main"><span class="gk-eyebrow">Project deadline</span><b class="gk-big">${esc(cd.label)}</b><span class="mini">${dueLine}</span></div>
      <div class="gk-hero-prog">${ov ? `<div class="score-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${ov.progress.pct}" aria-label="Project progress"><i style="width:${ov.progress.pct}%"></i></div><span class="mini"><b>${ov.progress.pct}%</b> · ${ov.progress.done} of ${ov.progress.total} tasks done</span>` : `<span class="mini">${wait}</span>`}</div></div>`;
    const roles = `<div class="gk-roles" role="group" aria-label="Your role">${GK.ROLES.map(([k, l]) => `<button type="button" class="pt-f${mine === k ? " on" : ""}" data-act="grp-role-set" data-r="${k}" aria-pressed="${mine === k}">${esc(l)}</button>`).join("")}</div>`;
    const myCard = `<div class="gk-card"><h4>${I_CUBE}My Part</h4><p class="mini">${mine ? `You're the <b>${esc(roleName(g.id, me))}</b>. ${tapWord()} it again to clear it.` : "Pick what you're covering so the team knows who to ask."}</p>${roles}
      <form class="gk-role-custom" id="gkRoleForm" data-gid="${esc(g.id)}" autocomplete="off"><input type="text" name="role" maxlength="30" placeholder="Or type your own role" aria-label="Your own role title" value="${mine === "custom" ? esc(roleName(g.id, me)) : ""}"><button type="submit" class="btn small">${mine === "custom" ? "Change" : "Set Role"}</button>${mine === "custom" ? `<button type="button" class="btn small" data-act="grp-role-set" data-r="">Clear</button>` : ""}</form></div>`;
    const behind = !ov ? `<p class="mini">${wait}</p>` : !ov.progress.total ? `<p class="grp-none">No tasks yet. <button class="link-btn" data-act="grp-pt-plan">Start From a Plan</button> or add your own in <button class="link-btn" data-act="grp-tab" data-t="tasks">Tasks</button>.</p>`
      : (lateTasks.length ? `<ul class="gk-behind">${lateTasks.slice(0, 6).map(t => { const who = t.assignee_id && ms.some(m => m.user_id === t.assignee_id) ? t.assignee_id : ""; return `<li>${who ? av(mName(g.id, who), who) : ""}<span class="gk-behind-t"><button type="button" class="pt-title" data-act="grp-pt-edit" data-id="${esc(t.id)}">${esc(t.title)}</button><span class="mini"><span class="late">${esc(ptDueTxt(t.due_at))}</span> · ${who ? esc(who === me ? "You" : mName(g.id, who)) : "Unassigned"}</span></span></li>`; }).join("")}</ul>${lateTasks.length > 6 ? `<button class="link-btn" data-act="grp-tab" data-t="tasks">${lateTasks.length - 6} more in Tasks</button>` : ""}` : `<p class="gk-ok">${I_CHECK} Nothing is overdue. The team is on track.</p>`)
        + (ov.unassigned ? `<p class="mini">${plural(ov.unassigned, "open task")} nobody has claimed. <button class="link-btn" data-act="grp-pt-claim-one">Claim One</button></p>` : "") + (ov.uneven ? `<p class="mini pt-uneven">${esc(ov.uneven.hi)} has ${ov.uneven.gap} more open tasks than ${esc(ov.uneven.lo)}.</p>` : "");
    const team = `<div class="gk-card"><h4>${ICON_GROUP}Roles</h4><ul class="gk-team">${ms.map(m => { const r = roleOf(g.id, m.user_id); return `<li>${av(m.display_name, m.user_id)}<span class="nm">${esc(m.user_id === me ? "You" : m.display_name || "Member")}</span>${r ? `<span class="pill gk-role">${esc(roleName(g.id, m.user_id))}</span>` : `<span class="mini">No role yet</span>`}</li>`; }).join("")}</ul></div>`;
    return `<section class="grp-sec" id="grpOverview">${hero}<div class="gk-grid">${myCard}<div class="gk-card"><h4>${I_CHECK}What's Behind</h4>${behind}</div>${team}</div></section>`;
  }

  /* Files and links (group projects) */
  const webLink = v => { const u = safeUrl(v); if (!u) return ""; try { const h = new URL(u).hostname; return /^([a-z0-9-]+\.)+[a-z][a-z0-9-]+$/i.test(h) || h === "localhost" ? u : ""; } catch(e) { return ""; } };
  function linksHtml(g){
    if (!isProj(g)) return `<div id="grpFiles"></div>`;
    const its = kindItems(g.id, "link").map(it => ({it, url: webLink((it.data || {}).url), file: fileOf(it)})).filter(x => x.url || x.file);
    const rows = its.map(({it, url, file}) => `<li class="grp-item"><div class="grp-item-main"><b>${esc(it.title)}</b><span class="mini">${file ? `${esc(fileSize(file.size))} file` : esc(GK.hostOf(url))} · Added by ${by(g, it)} ${esc(ago(it.created_at, 1))}</span>${(it.data || {}).note ? `<span class="mini">${esc(str(it.data.note, 200))}</span>` : ""}</div>
      <div class="grp-item-btns">${file ? `<a class="btn small primary" href="${esc(file.url)}" download="${esc(file.name)}">Download</a>` : `<a class="btn small primary" href="${esc(url)}" target="_blank" rel="noopener noreferrer">Open</a><button class="btn small" data-act="grp-link-copy" data-id="${esc(it.id)}">Copy</button>`}${it.user_id === myId() ? "" : repBtn(it)}${canRemove(g, it) ? rmBtn(it) : ""}</div></li>`).join("");
    // Add File in words: inside the empty card at first, then up in the heading like the other sections
    const addBtn = `<button type="button" class="btn small" data-act="grp-file-new" data-id="${esc(g.id)}">Add File</button>`;
    return `<section class="grp-sec" id="grpFiles">${secHead(I_LINK, "Files and Links", its.length, its.length ? addBtn : "")}
      ${loadingLine(g.id) || (its.length ? `<ul class="grp-list">${rows}</ul>` : `<div class="grp-none grp-start"><p>Keep the shared doc, data and sources in one place. Upload a file or add a link.</p>${addBtn}</div>`)}
      <p class="mini">Links open in a new tab. For files that change a lot, share a link so everyone always sees the latest version. Only share files you made or have permission to share.</p></section>`;
  }
  // An uploaded file is kept inside the shared item itself (small files only)
  const FILE_MAX = 1500000;
  const fileSize = n => n >= 1e6 ? (n / 1e6).toFixed(1) + " MB" : Math.max(1, Math.round(n / 1e3)) + " KB";
  function fileOf(it){
    const f = it && it.data && it.data.file; if (!f || typeof f.url !== "string" || typeof f.name !== "string") return null;
    const m = /^data:[a-z0-9.+\/-]*;base64,([A-Za-z0-9+\/=]+)$/i.exec(f.url); if (!m) return null;
    const name = str(f.name, 120).replace(/[\\/:*?"<>|\u0000-\u001f‪-‮⁦-⁩]/g, "_").replace(/[.\s]+$/, "") || "file";
    if (/\.(exe|msi|msix|appx|bat|cmd|com|scr|pif|cpl|lnk|url|reg|vbs|vbe|js|jse|wsf|wsh|hta|ps1|psm1|jar|jnlp|app|command|tool|pkg|dmg|sh|py|apk|ipa|desktop|scpt|workflow|iso|img|vhd|vhdx|html?|svg|xhtml|mht|xml|xsl)$/i.test(name)) return null;
    return {name, url: "data:application/octet-stream;base64," + m[1], size: Number(f.size) || Math.round(m[1].length * .75)};
  }
  function fileAddSheet(g){
    openSheet(`<div class="sheet">${head("Add a File or Link")}<div class="sheet-body"><div class="fm-list" style="display:grid;gap:10px">
      <button type="button" class="btn" data-act="grp-file-pick" style="justify-content:flex-start;text-align:left;padding:14px 16px"><span><b>Upload a File</b><span class="sub" style="display:block;font-weight:400">A document, image or PDF up to ${fileSize(FILE_MAX)}</span></span></button>
      <button type="button" class="btn" data-act="grp-link-new" data-id="${esc(g.id)}" style="justify-content:flex-start;text-align:left;padding:14px 16px"><span><b>Add a Link</b><span class="sub" style="display:block;font-weight:400">A shared Google Doc, slide deck or website</span></span></button></div></div>
      <div class="sheet-foot"><span class="spacer"></span><button type="button" class="btn" data-act="close">Cancel</button></div></div>`);
  }
  function pickGroupFile(g){
    const inp = document.createElement("input"); inp.type = "file"; inp.style.display = "none"; document.body.appendChild(inp);
    inp.addEventListener("change", () => {
      const f = inp.files && inp.files[0]; inp.remove(); if (!f) return;
      if (f.size > FILE_MAX) { toast(`That file is ${fileSize(f.size)}. Files can be up to ${fileSize(FILE_MAX)}. Share a link to a bigger one.`); return; }
      const rd = new FileReader();
      rd.onerror = () => toast("Couldn't read that file.");
      rd.onload = () => {
        const url = String(rd.result || ""), name = str(f.name, 120);
        if (!/^data:[^;,]*;base64,/.test(url)) { toast("Couldn't read that file."); return; }
        if (!fileOf({data: {file: {name, url}}})) { toast("That kind of file can't be shared here. Share a document, image or PDF."); return; }
        confirmRights(() => ensureName(async () => {
          try { addRows(g.id, await api.addItems([{group_id: g.id, kind: "link", ref_id: "", title: name, data: {v: 1, file: {name, size: f.size, url}}}])); if (dlg.open) dlg.close(); toast(`Added ${name}`); patch(g.id); }
          catch(e) { toast(e.message); }
        }), "file");
      };
      rd.readAsDataURL(f);
    });
    inp.click();
  }
  function linkSheet(g){
    openSheet(`<form class="sheet">${head("Add a Link")}<div class="sheet-body">${REQ_NOTE}
      <label class="f"><span class="lh">Name ${REQ}</span><input type="text" name="title" required maxlength="${GK.LIM.linkTitle}" autofocus placeholder="e.g. Poster draft (Google Slides)"></label>
      <label class="f"><span class="lh">Link ${REQ}</span><input type="url" name="url" required maxlength="500" inputmode="url" placeholder="https://docs.google.com/…"></label>
      <label class="f"><span class="lh">What Is It? <span class="hint">optional</span></span><input type="text" name="note" maxlength="${GK.LIM.linkNote}" placeholder="e.g. Edit access for everyone, please don't delete"></label></div>
      <div class="sheet-foot"><span class="spacer"></span><button type="button" class="btn" data-act="close">Cancel</button><button type="button" class="btn primary" data-submit id="gkLinkGo">Add Link</button></div></form>`, fd => {
      const title = str(fd.get("title"), GK.LIM.linkTitle).trim(), url = webLink(fd.get("url")), note = str(fd.get("note"), GK.LIM.linkNote).trim();
      if (!title) return false;
      if (!url) { toast("That doesn't look like a web link. Paste the full address."); return false; }
      const b = $("#gkLinkGo"); busyBtn(b, true);
      ensureName(async () => {
        try { addRows(g.id, await api.addItems([{group_id: g.id, kind: "link", ref_id: "", title, data: {v: 1, url, note}}])); if (dlg.open) dlg.close(); toast(`Added ${title}`); patch(g.id); }
        catch(e) { busyBtn(b, false); toast(e.message); }
      }, () => busyBtn(b, false));
      return false;
    });
  }

  /* Meeting notes (group projects) */
  function minutesHtml(g){
    if (!isProj(g)) return `<div id="grpMinutes"></div>`;
    const its = kindItems(g.id, "minutes").sort((a, b) => String((b.data || {}).date || "").localeCompare(String((a.data || {}).date || "")) || ts(b.created_at) - ts(a.created_at));
    const block = (label, text) => text ? `<div class="gk-min-b"><b>${label}</b><p>${esc(str(text, GK.LIM.minutes)).replace(/\n/g, "<br>")}</p></div>` : "";
    const rows = its.map(it => { const d = it.data || {};
      return `<li class="grp-item gk-min"><details><summary><b>${esc(it.title)}</b><span class="mini">${esc(GTL.isDay(d.date) ? fmtShort(d.date) : "")} · Notes by ${by(g, it)}${d.made ? " · Actions added to Tasks" : ""}</span></summary>
        ${block("Agenda", d.agenda)}${block("Decisions", d.decisions)}${block("Action items", d.actions)}${!d.agenda && !d.decisions && !d.actions ? `<p class="mini">No details were written.</p>` : ""}</details>
        <div class="grp-item-btns">${it.user_id === myId() ? `<button class="btn small" data-act="grp-min-edit" data-id="${esc(it.id)}">Edit</button>` : repBtn(it)}${canRemove(g, it) ? rmBtn(it) : ""}</div></li>`; }).join("");
    return `<section class="grp-sec" id="grpMinutes">${secHead(I_NOTE, "Meeting Notes", its.length, `<button class="btn small" data-act="grp-min-new" data-id="${esc(g.id)}">Add Notes</button>`)}
      ${loadingLine(g.id) || (its.length ? `<ul class="grp-list">${rows}</ul>` : `<p class="grp-none">After each meeting, write down what you decided and who does what. Action items can go straight into Tasks.</p>`)}</section>`;
  }
  function minutesSheet(g, it){
    // notes being typed (or filled in from a transcript) are set aside when you tap away; Cancel or Save clears them
    const KK = "minutes:" + g.id + ":" + (it ? it.id : "new");
    if (sheetResume(KK)) return;
    const d = it ? it.data || {} : {}, x = ptX(g.id);
    openSheet(`<form class="sheet">${head(it ? "Edit Meeting Notes" : "Meeting Notes")}<div class="sheet-body">${REQ_NOTE}
      <div class="gk-tr"><button type="button" class="btn small ai-btn" id="gkTrOpen">${AI_ICON} Fill From a Transcript</button>
        <div id="gkTrBox" hidden><p class="mini" style="margin:6px 0">Upload the transcript (a .txt, .vtt, .srt or .md file) or paste it here. ${esc(aiWho("AI"))} turns it into the agenda, decisions and action items below.</p>
          <textarea id="gkTrText" rows="5" maxlength="60000" placeholder="Paste the meeting transcript"></textarea>
          <div class="segb" role="group" aria-label="Length of the notes" id="gkTrLen" style="margin:6px 0"><button type="button" data-len="short" aria-pressed="true">Short Notes</button><button type="button" data-len="long" aria-pressed="false">Detailed Notes</button></div>
          <div class="row-actions"><button type="button" class="btn small" id="gkTrFile">Upload Transcript</button><button type="button" class="btn small primary" id="gkTrGo">${AI_ICON} Make Notes</button></div>
          <p class="status-msg" id="gkTrStatus" style="margin:0" aria-live="polite"></p></div></div>
      <div class="two"><label class="f"><span class="lh">Meeting ${REQ}</span><input type="text" name="title" required maxlength="120" autofocus value="${esc(it ? it.title : "")}" placeholder="e.g. Kickoff call"></label>
      <label class="f"><span class="lh">Date</span><input type="date" name="date" value="${esc(GTL.isDay(d.date) ? d.date : todayISO())}"></label></div>
      <label class="f"><span class="lh">Agenda <span class="hint">optional</span></span><textarea name="agenda" rows="2" maxlength="${GK.LIM.minutes}" placeholder="What you planned to cover">${esc(d.agenda || "")}</textarea></label>
      <label class="f"><span class="lh">Decisions <span class="hint">optional</span></span><textarea name="decisions" rows="3" maxlength="${GK.LIM.minutes}" placeholder="What the team agreed on">${esc(d.decisions || "")}</textarea></label>
      <label class="f"><span class="lh">Action Items <span class="hint">one per line. Start a line with a name, like “Sam: book the room”, to assign it</span></span><textarea name="actions" rows="4" maxlength="${GK.LIM.minutes}" placeholder="Sam: book the room&#10;Alex: send the draft to everyone">${esc(d.actions || "")}</textarea></label>
      ${x ? `<label class="mi-check"><input type="checkbox" name="mk" ${it ? "" : "checked"}> <span>Add the action items to Tasks${it && d.made ? " again (they were added before)" : ""}</span></label>` : ""}</div>
      <div class="sheet-foot"><span class="spacer"></span><button type="button" class="btn" data-act="close">Cancel</button><button type="button" class="btn primary" data-submit id="gkMinGo">${it ? "Save" : "Save Notes"}</button></div></form>`, fd => {
      const title = str(fd.get("title"), 120).trim(); if (!title) return false;
      const date = String(fd.get("date") || ""), data = {v: 1, date: GTL.isDay(date) ? date : todayISO(), agenda: str(fd.get("agenda"), GK.LIM.minutes).trim(), decisions: str(fd.get("decisions"), GK.LIM.minutes).trim(), actions: str(fd.get("actions"), GK.LIM.minutes).trim(), made: !!d.made};
      const acts = fd.get("mk") ? GK.parseActions(data.actions, S.members[g.id] || []) : [];
      if (acts.length) data.made = true;
      const b = $("#gkMinGo"); busyBtn(b, true);
      ensureName(async () => {
        try {
          if (it) { const row = await api.updateItem(it.id, {title, data}); Object.assign(it, row || {}); }
          else addRows(g.id, await api.addItems([{group_id: g.id, kind: "minutes", ref_id: "", title, data}]));
          let made = 0; if (acts.length) made = await addActionTasks(g, acts);
          if (dlg.open && dlg.contains(mForm)) dlg.close(); else sheetDrop(KK);
          toast(made ? `Saved. ${plural(made, "action item")} added to Tasks.` : "Saved the meeting notes"); patch(g.id);
        } catch(e) { busyBtn(b, false); toast(e.message); }
      }, () => busyBtn(b, false));
      return false;
    });
    const mForm = dlg.querySelector("form.sheet"), mJob = {busy: false, edited: false, key: KK};
    ["input", "change"].forEach(ev => mForm.addEventListener(ev, () => { mJob.edited = true; }));
    sheetKeep(KK, {name: "Meeting Notes", dirty: () => mJob.edited, busy: () => mJob.busy, drop: () => { mJob.dropped = true; }});
    wireTranscript(g, mForm, mJob);
  }
  // "Fill From a Transcript"
  const TR_SCHEMA = {type: "OBJECT", properties: {title: {type: "STRING", description: "Short meeting title"}, agenda: {type: "STRING", description: "What was covered, one item per line"}, decisions: {type: "STRING", description: "What the team agreed on, one per line"}, actions: {type: "STRING", description: "One action item per line, as 'Name: task' when a person was named"}}, required: ["agenda", "decisions", "actions"]};
  function wireTranscript(g, form, job){
    const $ = q => form.querySelector(q), $$ = q => [...form.querySelectorAll(q)];
    const open = $("#gkTrOpen"), box = $("#gkTrBox"); if (!open || !box) return;
    const status = $("#gkTrStatus"), txt = $("#gkTrText"), go = $("#gkTrGo"); let len = "short";
    $("#gkTrLen").addEventListener("click", e => { const b = e.target.closest("[data-len]"); if (!b) return; len = b.dataset.len; $$("#gkTrLen [data-len]").forEach(x => x.setAttribute("aria-pressed", String(x === b))); });
    open.addEventListener("click", () => { if (!aiReady()) { aiSetupSheet(true); return; } box.hidden = !box.hidden; if (!box.hidden) txt.focus(); });
    $("#gkTrFile").addEventListener("click", () => {
      const inp = document.createElement("input"); inp.type = "file"; inp.accept = ".txt,.vtt,.srt,.md,text/plain"; inp.style.display = "none"; document.body.appendChild(inp);
      inp.addEventListener("change", async () => {
        const f = inp.files && inp.files[0]; inp.remove(); if (!f) return;
        if (f.size > 2e6) { status.textContent = "That file is too big. Paste the part you need instead."; return; }
        try { txt.value = String(await f.text()).replace(/^WEBVTT.*$/m, "").replace(/^\d+\s*$/gm, "").replace(/^[\d:.,]+\s*-->.*$/gm, "").replace(/\n{2,}/g, "\n").trim().slice(0, 60000); status.textContent = `Loaded ${f.name}.`; }
        catch(e) { status.textContent = "Couldn't read that file."; }
      });
      inp.click();
    });
    go.addEventListener("click", async () => {
      const text = String(txt.value || "").trim();
      if (text.length < 40) { status.textContent = "Add the transcript first."; return; }
      go.disabled = true; status.innerHTML = `<span class="ai-spin" aria-hidden="true"></span> ${esc(aiWho("AI"))} is reading the transcript…`;
      job.busy = true;
      try {
        const names = (S.members[g.id] || []).map(m => m.display_name).filter(Boolean).join(", ");
        const detailed = len === "long", r2 = await aiCall({task: "transcript", maxTokens: detailed ? 6000 : 3000, schema: TR_SCHEMA, onStatus: m => { status.textContent = m; },
          system: "You turn a meeting transcript into short meeting notes for a student group project. Write the agenda (topics discussed), the decisions that were actually made, and the action items. " + (detailed ? "Be thorough: the agenda covers every topic with a line of context, and each decision says briefly why it was made." : "Keep it short: at most 4 agenda lines, 5 decisions and 6 action items, each under 100 characters.") + " Every action item is a short task of at most 8 words (a verb phrase such as 'Book the library room'), never a sentence or a paragraph. Write an action item as 'Name: task' when the transcript says who will do it, using the team member names given when they match. Never invent decisions or tasks that are not in the transcript. Leave a part empty if the transcript has nothing for it.",
          parts: [{text: `Team members: ${names || "unknown"}.\nTranscript:\n${text}`}]});
        if (job.dropped) { job.busy = false; return; }
        const d = r2.data || {}, set = (n, v) => { const el = form.querySelector(`[name="${n}"]`); if (el && String(v || "").trim()) el.value = String(v).trim().slice(0, GK.LIM.minutes); };
        const t = form.querySelector('[name="title"]'); if (t && !t.value.trim() && d.title) t.value = String(d.title).trim().slice(0, 120);
        set("agenda", d.agenda); set("decisions", d.decisions); set("actions", d.actions);
        box.hidden = true; job.busy = false; job.edited = true;
        // set aside meanwhile: the toast opens it again
        if (!sheetKept(job.key)) toast("Notes filled in. Check them, then save."); else sheetReady(job.key, null, "Meeting notes are filled in. Check them, then save.");
      } catch(e) { status.textContent = e.message || "Something went wrong. Try again."; }
      job.busy = false; go.disabled = false;
    });
  }
  // Put action items into the project's first open task list (made if there isn't one)
  async function addActionTasks(g, acts){
    const x = ptX(g.id); if (!x) { toast("Tasks need the latest groups.sql, so the action items were saved in the notes only."); return 0; }
    let list = x.lists.find(l => !l.archived);
    if (!list) list = await api.ptNewList(g.id, "Meeting actions", "");
    let n = 0;
    const short = t => { t = String(t || "").replace(/\s+/g, " ").trim(); if (t.length <= 60) return t; const cut = t.slice(0, 60), sp = cut.lastIndexOf(" "); return (sp > 30 ? cut.slice(0, sp) : cut).replace(/[,;:\s-]+$/, "") + "…"; };
    for (const a of acts) { try { await api.ptAdd(list.id, short(a.text), a.who || null, null, a.text.length > 60 ? str(a.text, GTL.LIM.notes) : "", null); n++; } catch(e) { toast(e.message); break; } }
    loadPT(g.id); return n;
  }

  /* Starter plan (group projects) */
  const PLAN_SCHEMA = {type: "OBJECT", properties: {tasks: {type: "ARRAY", items: {type: "OBJECT", properties: {title: {type: "STRING", description: "A concrete task starting with a verb, under 70 characters"}, due: {type: "STRING", description: "YYYY-MM-DD, or empty"}}, required: ["title"]}}}, required: ["tasks"]};
  function planSheet(g){
    const x = ptX(g.id);
    if (!x) { toast("Tasks aren't ready yet. Try again in a moment."); return; }
    if (!aiReady()) { basicPlanSheet(g, x); return; }
    const today = todayISO(), hasDue = GTL.isDay(g.project_due) && g.project_due >= today, who = aiWho("AI");
    // the idea typed, AI still planning, or its suggestions not added yet are set aside when you tap away; Cancel or Add clears them
    const KK = "gplan:" + g.id;
    if (sheetResume(KK)) return;
    openSheet(`<form class="sheet ai-sheet">${head("Start From a Plan")}<div class="sheet-body" id="gpBody">
      <label class="f"><span class="lh">What Is the Project About? ${REQ}</span><textarea id="gpIdea" rows="5" maxlength="1500" autofocus placeholder="e.g. A 10 minute presentation on how coral reefs are affected by warming oceans, with slides, a handout and a short demo."></textarea></label>
      <p class="mini" style="margin:0">${esc(who)} reads this and suggests a list of tasks${hasDue ? `, spaced out before the due date (${esc(fmtShort(g.project_due))})` : ""}. You choose which ones to add.</p>
      <p class="status-msg" id="gpStatus" style="margin:0" aria-live="polite"></p></div>
      <div class="sheet-foot"><span class="spacer"></span><button type="button" class="btn" data-act="close">Cancel</button><button type="button" class="btn primary" id="gpGo">${AI_ICON} Suggest Tasks</button></div></form>`);
    const form = dlg.querySelector("form.ai-sheet"), $ = q => form.querySelector(q), job = {busy: false, dropped: false, ac: null, list: null};
    sheetKeep(KK, {name: "Start From a Plan", dirty: () => !!job.list || !!($("#gpIdea") && $("#gpIdea").value.trim()), busy: () => job.busy,
      drop: () => { job.dropped = true; if (job.ac) { try { job.ac.abort(); } catch (e) {} } }});
    const status = $("#gpStatus");
    $("#gpGo").addEventListener("click", async () => {
      if (job.busy) return;
      const idea = String($("#gpIdea").value || "").trim(), go = $("#gpGo");
      if (idea.length < 8) { status.textContent = "Say a little more about the project first."; return; }
      go.disabled = true; go.classList.add("busy"); status.innerHTML = `<span class="ai-spin" aria-hidden="true"></span> ${esc(who)} is planning…`;
      job.busy = true; const ac = job.ac = typeof AbortController === "function" ? new AbortController() : null;
      try {
        const ms = (S.members[g.id] || []).length, have = x.tasks.filter(t => !t.deleted).map(t => t.title).slice(0, 40);
        const r2 = await aiCall({task: "groupplan", maxTokens: 4000, schema: PLAN_SCHEMA, signal: ac ? ac.signal : undefined, onStatus: m => { status.textContent = m; },
          system: "You help a student team plan a group project. Break the project into 6 to 12 concrete tasks the team can split between them, in the order they should be done. Each title starts with a verb and is under 70 characters. Cover research, drafting, the main deliverable, review and rehearsal or submission where they fit. Do not repeat tasks the team already has. If a due date is given, suggest due dates (YYYY-MM-DD) spread from today up to a few days before the deadline; otherwise leave due empty.",
          parts: [{text: `Today is ${today}. Project name: ${g.name}.${g.course ? " Course: " + g.course + "." : ""} ${hasDue ? "Project due date: " + g.project_due + "." : "No due date was set."} Team size: ${ms}.${have.length ? " Tasks already on the board: " + have.join("; ") + "." : ""}\nWhat the project is about: ${idea}`}]});
        const lo = today, hi = hasDue ? g.project_due : "9999-12-31";
        const list = (r2.data.tasks || []).map(t => ({title: GTL.clamp(t && t.title, GTL.LIM.title), due: t && GTL.isDay(t.due) && t.due >= lo && t.due <= hi ? String(t.due).slice(0, 10) : ""})).filter(t => t.title).slice(0, 14);
        if (!list.length) throw aiErr("empty", "Couldn't come up with tasks from that. Try describing the project in a bit more detail.");
        job.busy = false; if (job.dropped) return;
        job.list = list; review(list);
        sheetReady(KK, null, `${who} suggested ${plural(list.length, "task")} for ${g.name}`);
      } catch(e) {
        job.busy = false; if (job.dropped || (e && e.code === "cancelled")) return;
        status.textContent = e.message || "Something went wrong. Try again."; go.disabled = false; go.classList.remove("busy");
        if (sheetKept(KK)) toast("Couldn't plan that. Open Start From a Plan again to see why.", null, {label: "Open", fn: () => sheetResume(KK)}, {error: true});
      }
    });
    const review = list => {
      $("#gpBody").innerHTML = `<p class="mini" style="margin:0">${esc(who)} suggests these tasks. Untick any you don't want.</p>
        <fieldset><legend>Suggested Tasks</legend>${list.map((t, i) => `<label class="mi-check"><input type="checkbox" data-gp="${i}" checked> ${esc(t.title)}${t.due ? ` <span class="mini">${esc(fmtShort(t.due))}</span>` : ""}</label>`).join("")}</fieldset>
        <p class="status-msg" id="gpStatus2" style="margin:0" aria-live="polite"></p>`;
      $(".sheet-foot").innerHTML = `<span class="spacer"></span><button type="button" class="btn" data-act="close">Cancel</button><button type="button" class="btn primary" id="gpAdd">Add Tasks</button>`;
      $("#gpAdd").addEventListener("click", async () => {
        const pick = list.map((t, i) => ({t, cb: $(`[data-gp="${i}"]`)})).filter(p => p.cb && p.cb.checked), add = $("#gpAdd"), st = $("#gpStatus2");
        if (!pick.length) { st.textContent = "Tick at least one task."; return; }
        add.disabled = true; st.innerHTML = `<span class="ai-spin" aria-hidden="true"></span> Adding…`;
        let n = 0;
        try {
          const lst = await ptDefaultList(g); if (!lst) throw new Error("Couldn't start the task list. Try again.");
          // (each one added is unticked, so pressing Add again after a problem adds only the rest)
          for (const {t, cb} of pick) { if (!GTL.canAddTask(x.tasks, lst.id)) { toast(`A project holds up to ${GTL.LIM.tasks} tasks.`); break; } await api.ptAdd(lst.id, t.title, null, t.due || null, "", null); n++; cb.checked = false; cb.disabled = true; }
          await loadPT(g.id); if (dlg.open && dlg.contains(form)) dlg.close(); else sheetDrop(KK);
          toast(`Added ${plural(n, "task")}`);

        } catch(e) { st.textContent = e.message; add.disabled = false; if (n) loadPT(g.id); }
      });
    };
  }

  // Without AI: a ready-made plan to use right away (no AI notice: it works as it is)
  function basicPlanSheet(g, x){
    const today = todayISO(), dated = GK.planFromDue(g.project_due, today).length > 0;
    // with no due date (or one that's passed) the same steps come without dates
    const steps = dated ? GK.planFromDue(g.project_due, today) : GK.planFromDue(GTL.addDays(today, 28), today).map(t => ({title: t.title, due: ""}));
    openSheet(`<form class="sheet">${head("Start From a Plan")}<div class="sheet-body">
      ${steps.length ? `<fieldset><legend>A Ready-Made Plan</legend><p class="mini" style="margin:0 0 6px">The usual steps of a group project${dated ? `, spaced out before the due date (${esc(fmtShort(g.project_due))})` : ""}. Untick any you don't want.</p>
        ${steps.map((t, i) => `<label class="mi-check"><input type="checkbox" data-bp="${i}" checked> ${esc(t.title)}${t.due ? ` <span class="mini">${esc(fmtShort(t.due))}</span>` : ""}</label>`).join("")}</fieldset>` : ""}
      <p class="status-msg" id="bpStatus" style="margin:0" aria-live="polite"></p></div>
      <div class="sheet-foot"><span class="spacer"></span><button type="button" class="btn" data-act="close">Cancel</button>${steps.length ? `<button type="button" class="btn primary" id="bpAdd">Add Tasks</button>` : `<button type="button" class="btn primary" data-act="grp-pt-plan-ai">Set Up AI</button>`}</div></form>`);
    const add = $("#bpAdd"); if (!add) return;
    add.addEventListener("click", async () => {
      const pick = steps.map((t, i) => ({t, cb: $(`[data-bp="${i}"]`)})).filter(p => p.cb && p.cb.checked), st = $("#bpStatus");
      if (!pick.length) { st.textContent = "Tick at least one task."; return; }
      add.disabled = true; st.innerHTML = `<span class="ai-spin" aria-hidden="true"></span> Adding…`;
      let n = 0;
      try {
        const lst = await ptDefaultList(g); if (!lst) throw new Error("Couldn't start the task list. Try again.");
        // (each one added is unticked, so pressing Add again after a problem adds only the rest)
          for (const {t, cb} of pick) { if (!GTL.canAddTask(x.tasks, lst.id)) { toast(`A project holds up to ${GTL.LIM.tasks} tasks.`); break; } await api.ptAdd(lst.id, t.title, null, t.due || null, "", null); n++; cb.checked = false; cb.disabled = true; }
        await loadPT(g.id); if (dlg.open) dlg.close();
        toast(`Added ${plural(n, "task")}`);
      } catch(e) { st.textContent = e.message; add.disabled = false; if (n) loadPT(g.id); }
    });
  }

  /* Task board (group projects) */
  function ptWhoChip(g, t){
    const who = t.assignee_id && (S.members[g.id] || []).some(m => m.user_id === t.assignee_id) ? t.assignee_id : "";
    return who ? `<span class="pt-who">${av(mName(g.id, who), who)}<span>${esc(who === myId() ? "You" : mName(g.id, who))}</span></span>` : `<span class="pt-who none">Unassigned</span>`;
  }
  // Laid out like the Task Board
  function ptBoard(g, tasks, today){
    const cols = GK.board(tasks), ms = S.members[g.id] || [];
    const card = t => { const late = t.status !== "done" && GTL.due(t.due_at, today).late;
      const who = t.assignee_id && ms.some(m => m.user_id === t.assignee_id) ? t.assignee_id : "", nm = who ? (who === myId() ? "You" : mName(g.id, who)) : "Unassigned";
      const pend = t._out || outPend(g.id, o => o.task === t.id);
      return `<li class="kb-card${late ? " is-late" : ""}${t._tmp ? " is-saving" : ""}${who ? "" : " is-free"}${pend ? " is-pending" : ""}" data-id="${esc(t.id)}" data-kb="${esc(t.status)}" style="--kc:${esc(who ? memberHue(g.id, who) : "#8A94A6")}">
        <div class="kb-band">${who ? av(mName(g.id, who), who) : `<span class="kb-free" aria-hidden="true"></span>`}<span>${esc(nm)}</span></div>
        <div class="kb-main"><button type="button" class="pt-check" role="checkbox" aria-checked="${t.status === "done"}" data-act="grp-pt-done" data-id="${esc(t.id)}" aria-label="${t.status === "done" ? "Mark not done" : "Mark done"}: ${esc(str(t.title, 80))}"><span class="pt-box">${CHECK}</span></button><button type="button" class="pt-title" data-act="grp-pt-edit" data-id="${esc(t.id)}">${esc(t.title)}</button></div>
        <div class="pt-meta">${ptDuePill(t, today)}${t.priority === "high" || t.priority === "urgent" ? `<span class="pt-prio ${esc(t.priority)}">${t.priority === "urgent" ? "Urgent" : "High"}</span>` : ""}${typeof gxReviewBtns === "function" ? gxReviewBtns(g, t) : ""}${pend ? `<span class="mini grp-pend">${OUT_PEND}</span>` : ""}</div>
        ${t.status !== "done" && !who ? `<button type="button" class="btn small kb-claim" data-act="grp-pt-claim" data-id="${esc(t.id)}">Claim This</button>` : ""}
        ${t.status === "todo" && who && !t._tmp ? `<button type="button" class="btn small kb-start" data-act="grp-pt-status" data-s="doing" data-id="${esc(t.id)}" aria-label="Start: ${esc(str(t.title, 80))} (move to In Progress)">Start →</button>` : ""}
</li>`; };
    const DOT = {todo: "#8A94A6", doing: "#2C55D6", done: "#1E9E74"};
    const col = (k, label, list, empty) => `<section class="kb-col k-${k}" data-kbcol="${k}" aria-label="${label}, ${list.length}" style="--sc:${DOT[k]}"><h4><span class="sd" aria-hidden="true"></span>${label}<small>${list.length}</small></h4><ul>${list.map(card).join("") || `<li class="kb-none">${empty}</li>`}</ul></section>`;
    return `<div class="kb" role="group" aria-label="Task board. Drag a card to another column to change its status.">${col("todo", "To Do", cols.todo, "Nothing waiting")}${col("doing", "In Progress", cols.doing, "Nobody is working on anything")}${col("done", "Complete", cols.done, "Nothing finished yet")}</div>`;
  }

  /* Q&A board (study groups) */
  function qaHtml(g){
    if (isProj(g)) return `<div id="grpQA"></div>`;
    const qs = GK.questionsOf(kindItems(g.id, "qa")), all = S.items[g.id] || [], open = qs.filter(q => !(q.data || {}).solved).length;
    const rows = qs.map(q => { const d = q.data || {}, n = GK.answersOf(all, q.id, d.best).length;
      return `<li class="grp-item${d.solved ? " is-solved" : ""}"><button class="grp-item-main" data-act="grp-q-open" data-id="${esc(q.id)}"><b>${esc(q.title)}</b><span class="mini">Asked by ${by(g, q)} ${esc(ago(q.created_at, 1))} · ${plural(n, "answer")}</span></button>
        <div class="grp-item-btns">${d.solved ? `<span class="pill ok">Solved</span>` : ""}<button class="btn small${d.solved ? "" : " primary"}" data-act="grp-q-open" data-id="${esc(q.id)}">${n || d.solved ? "Open" : "Answer"}</button>${q.user_id === myId() ? "" : repBtn(q)}${canRemove(g, q) ? rmBtn(q) : ""}</div></li>`; }).join("");
    return `<section class="grp-sec" id="grpQA">${secHead(I_ASK, "Questions and Answers", qs.length ? `${open} open` : null, `<button class="btn small" data-act="grp-q-new" data-id="${esc(g.id)}">Ask a Question</button>`)}
      ${loadingLine(g.id) || (qs.length ? `<ul class="grp-list">${rows}</ul>` : `<p class="grp-none">Stuck on something? Ask the group. Anyone can answer, and you mark the answer that helped.</p>`)}</section>`;
  }
  function askSheet(g){
    openSheet(`<form class="sheet">${head("Ask the Group")}<div class="sheet-body">${REQ_NOTE}
      <label class="f"><span class="lh">Question ${REQ}</span><input type="text" name="title" required maxlength="${GK.LIM.question}" autofocus placeholder="e.g. Why does the Krebs cycle need oxygen if it doesn't use it directly?"></label>
      <label class="f"><span class="lh">Details <span class="hint">optional</span></span><textarea name="body" rows="4" maxlength="${GK.LIM.detail}" placeholder="What you've tried, or where in the notes it comes from"></textarea></label></div>
      <div class="sheet-foot"><span class="spacer"></span><button type="button" class="btn" data-act="close">Cancel</button><button type="button" class="btn primary" data-submit id="gkAskGo">Post Question</button></div></form>`, fd => {
      const title = str(fd.get("title"), GK.LIM.question).trim(); if (!title) return false;
      const b = $("#gkAskGo"); busyBtn(b, true);
      ensureName(async () => {
        try { addRows(g.id, await api.addItems([{group_id: g.id, kind: "qa", ref_id: "", title, data: {v: 1, body: str(fd.get("body"), GK.LIM.detail).trim(), solved: false, best: ""}}])); if (dlg.open) dlg.close(); toast("Question posted"); patch(g.id); }
        catch(e) { busyBtn(b, false); toast(e.message); }
      }, () => busyBtn(b, false));
      return false;
    });
  }
  function threadSheet(qid){
    openSheet(`<div class="sheet">${head("Question")}<div class="sheet-body" id="gkThread" data-q="${esc(qid)}"></div></div>`);
    drawThread();
  }
  function drawThread(){
    const box = $("#gkThread"); if (!box) return;
    const q = itemOf(box.dataset.q), g = q && groupOf(q.group_id);
    if (!q || !g) { box.innerHTML = `<p class="grp-none">That question isn't there anymore.</p>`; return; }
    const d = q.data || {}, mine = q.user_id === myId(), ans = GK.answersOf(S.items[g.id] || [], q.id, d.best), typed = $("#gkAnswerIn") ? $("#gkAnswerIn").value : "";
    const hadFocus = document.activeElement && document.activeElement.id === "gkAnswerIn";
    box.innerHTML = `<h3 class="gk-q">${esc(q.title)}</h3>
      <p class="mini">Asked by ${by(g, q)} ${esc(ago(q.created_at, 1))}${d.solved ? ` · <span class="pill ok">Solved</span>` : ""}</p>
      ${d.body ? `<p style="margin:0">${esc(str(d.body, GK.LIM.detail)).replace(/\n/g, "<br>")}</p>` : ""}
      ${mine ? `<div class="row-actions"><button type="button" class="btn small" data-act="grp-q-solve" data-id="${esc(q.id)}">${d.solved ? "Reopen Question" : "Mark as Solved"}</button></div>` : ""}
      <h4 class="gk-sub">${plural(ans.length, "Answer")}</h4>
      ${ans.length ? `<ul class="grp-list">${ans.map(a => { const best = a.id === d.best;
        return `<li class="grp-item${best ? " is-best" : ""}"><div class="grp-item-main"><span>${esc(str((a.data || {}).body || a.title, GK.LIM.answer)).replace(/\n/g, "<br>")}</span><span class="mini qa-by">${av(a.author_name || "A member", a.user_id)}${esc(a.user_id === myId() ? "You" : a.author_name || "A member")} · ${esc(ago(a.created_at, 1))}${best ? ` · <b>Best answer</b>` : ""}</span></div>
          <div class="grp-item-btns">${mine ? `<button type="button" class="btn small${best ? "" : " primary"}" data-act="grp-q-best" data-id="${esc(q.id)}" data-a="${esc(a.id)}">${best ? "Unmark Best" : "Best Answer"}</button>` : ""}${a.user_id === myId() ? "" : repBtn(a)}${canRemove(g, a) ? `<button type="button" class="x-btn" data-act="grp-q-del" data-id="${esc(a.id)}" aria-label="Delete this answer">${CLOSE}</button>` : ""}</div></li>`; }).join("")}</ul>` : `<p class="grp-none">No answers yet. Be the first to help.</p>`}
      <form id="gkAnswer" data-q="${esc(q.id)}" class="gk-answer"><textarea id="gkAnswerIn" name="body" rows="3" maxlength="${GK.LIM.answer}" required aria-label="Your answer" placeholder="Write an answer…">${esc(typed)}</textarea><button type="submit" class="btn primary">Post Answer</button></form>`;
    if (hadFocus) { const t = $("#gkAnswerIn"); if (t) { t.focus(); t.setSelectionRange(t.value.length, t.value.length); } }
  }
  const saveQ = async (q, data) => { const row = await api.updateItem(q.id, {data}); Object.assign(q, row || {data}); };

  /* Most missed (study groups) */
  const missKey = gid => "sb:grpMiss:" + myId() + ":" + gid;
  const missOn = gid => { try { return localStorage.getItem(missKey(gid)) === "1"; } catch(e) { return false; } };
  const missSet = (gid, on) => { try { if (on) localStorage.setItem(missKey(gid), "1"); else localStorage.removeItem(missKey(gid)); } catch(e) {} };
  // My misses on this group's shared decks and quizzes, wherever my copy lives
  function collectMisses(gid){
    const out = [];
    (S.items[gid] || []).forEach(it => {
      const mine = it.user_id === myId(), d = it.data || {};
      if (it.kind === "deck") {
        const deck = mine ? state.decks[it.ref_id] : copyOfItem(it.id); if (!deck) return;
        (Array.isArray(d.cards) ? d.cards : []).forEach(sc => { const c = deck.cards.find(x => (mine ? x.id : x.sid) === sc.id); if (c && c.seen > 0) out.push({item: it.id, k: "c:" + sc.id, m: Math.min(c.wrong | 0, c.seen), t: c.seen | 0}); });
      } else if (it.kind === "quiz" && d.quiz) {
        let qz = null;
        if (mine) { const src = quizSource(it); qz = src && src.qz; } else { const deck = copyOfItem(it.id); qz = deck && (deck.aiQuizzes.find(x => x.sid === d.quiz.id) || deck.aiQuizzes[0]); }
        if (!qz) return;
        (d.quiz.questions || []).forEach(sq => { const q = qz.questions.find(x => x.id === sq.id); if (q && q.tries > 0) out.push({item: it.id, k: "q:" + sq.id, m: Math.min(q.miss | 0, q.tries), t: q.tries | 0}); });
      }
    });
    return out.slice(0, 300);
  }
  async function loadMisses(gid, force){
    const g = groupOf(gid); if (!online() || !g || isProj(g)) return;
    const x = S.miss[gid] = S.miss[gid] || {ok: false}; if (x.busy) return; x.busy = true;
    try {
      if (missOn(gid) && (force || Date.now() - (x.sentAt || 0) > 5 * 60 * 1000)) { await api.reportMisses(gid, collectMisses(gid)); x.sentAt = Date.now(); }
      x.rows = await api.topMisses(gid) || []; x.ok = true; x.setup = false; x.err = "";
    } catch(e) { x.ok = false; x.setup = !!e.setup; x.err = e.message; }
    x.busy = false;
    if (ui.tab === "groups" && ui.grp === gid) swapEl("grpWeak", weakHtml(g));
  }
  function weakHtml(g){
    if (isProj(g)) return `<div id="grpWeak"></div>`;
    const x = S.miss[g.id], on = missOn(g.id), its = (S.items[g.id] || []).filter(i => i.kind === "deck" || i.kind === "quiz");
    if (x && !x.ok && x.setup) return `<div id="grpWeak">${noSetup("Most missed cards and questions", g)}</div>`;
    const btn = on ? `<button class="btn small" data-act="grp-weak-off" data-id="${esc(g.id)}">Stop Sharing Mine</button>` : `<button class="btn small primary" data-act="grp-weak-on" data-id="${esc(g.id)}">Share My Results</button>`;
    const list = x && x.ok ? GK.topMisses(x.rows, S.items[g.id] || []) : [], cards = list.filter(r => r.kind === "card");
    const rows = list.map(r => `<li class="grp-item"><div class="grp-item-main"><span class="gk-tag">${r.kind === "card" ? "Card" : "Question"}</span><b>${esc(r.text)}</b>${r.answer ? `<span class="mini">Answer: ${esc(r.answer)}</span>` : ""}<span class="mini">${r.missed} of ${r.tried} members miss this · ${esc(r.source)}</span></div><span class="gk-miss" title="Members who miss this">${r.missed}</span></li>`).join("");
    const body = !its.length ? `<p class="grp-none">Share a deck or a quiz with the group first. The cards and questions members miss most then show up here.</p>`
      : !x ? `<p class="status-msg"><span class="ai-spin" aria-hidden="true"></span> Loading…</p>`
      : !x.ok ? `<div class="grp-err" role="alert"><span>${esc(x.err || "Couldn't load this.")}</span><button type="button" class="btn small" data-act="grp-weak-retry">Try Again</button></div>`
      : list.length ? `<ul class="grp-list">${rows}</ul>${cards.length ? `<div class="row-actions"><button class="btn small" data-act="grp-weak-deck" data-id="${esc(g.id)}">Make a Deck From the Cards</button></div>` : ""}`
      : `<p class="grp-none">${on ? "Nothing to show yet. This appears once 3 members share their results and 2 miss the same card or question. Anonymous." : "Share your results to join in. It appears once at least 3 members take part and at least 2 miss the same card or question. Anonymous."}</p>`;
    return `<section class="grp-sec" id="grpWeak">${secHead(I_WEAK, "Most Missed", null, btn)}${body}</section>`;
  }
  function weakDeck(g){
    const cards = GK.topMisses((S.miss[g.id] || {}).rows, S.items[g.id] || []).filter(r => r.kind === "card").slice(0, 20);
    if (!cards.length) return;
    const nd = normDeck({id: uid(), created: Date.now(), name: str(`Most Missed: ${g.name}`, 120), courseId: matchCourse(g.course) || "", cards: cards.map(c => ({id: uid(), front: c.text, back: c.answer || "-", box: 0, due: "", seen: 0, right: 0, wrong: 0}))});
    saveDeck(nd, `Made a deck of ${plural(nd.cards.length, "card")} the group misses most`);
  }

  /* Quiz battle (study groups) */
  function battleHtml(g){
    if (isProj(g)) return `<div id="grpBattle"></div>`;
    const ext = extOf(g.id); if (!ext) return `<div id="grpBattle"></div>`;
    const quizzes = kindItems(g.id, "quiz"), ms = (S.members[g.id] || []).filter(m => m.user_id === myId() || !S.blocked.has(m.user_id));
    if (!quizzes.length) return `<section class="grp-sec" id="grpBattle">${secHead(I_QUIZ, "Quiz Battle")}<p class="grp-none">Share a practice quiz in <button class="link-btn" data-act="grp-tab" data-t="study">Study</button> and see who scores highest.</p></section>`;
    const joined = new Set(kindItems(g.id, "battle").filter(x => x.data && x.data.on).map(x => x.user_id)), inIt = joined.has(myId());
    const players = ms.filter(m => joined.has(m.user_id));
    const join = inIt ? `<button type="button" class="link-btn" data-act="grp-battle" data-on="0" data-g="${esc(g.id)}">Leave the Battle</button>` : `<button type="button" class="btn small primary" data-act="grp-battle" data-on="1" data-g="${esc(g.id)}">Join the Battle</button>`;
    if (!players.length) return `<section class="grp-sec" id="grpBattle">${secHead(I_QUIZ, "Quiz Battle", plural(quizzes.length, "quiz", "quizzes"), join)}<p class="grp-none">See who scores highest on the group's quizzes. Nobody is on the board until they join, and you can leave any time.</p></section>`;
    const ids = new Set(quizzes.map(q => q.id)), rows = GK.battle(ext.scores.filter(s => ids.has(s.item_id)), players), max = Math.max(1, ...rows.map(r => r.pct));
    return `<section class="grp-sec" id="grpBattle">${secHead(I_QUIZ, "Quiz Battle", plural(quizzes.length, "quiz", "quizzes"), join)}
      <div class="grp-card2"><p class="mini" style="margin:0 0 8px">Ranked by the average of each person's best score on the group's quizzes. Only members who joined are shown${inIt ? "" : ": join to add yours"}.</p>
      <ol class="grp-lb">${rows.map((r, i) => `<li class="${r.id === myId() ? "me" : ""}${r.taken ? "" : " none"}"><span class="rk${i === 0 && r.taken ? " top" : ""}">${r.taken ? i + 1 : "–"}</span>${av(r.name, r.id)}<span class="nm"><span>${esc(r.name)}${r.id === myId() ? ` <span class="mini">(You)</span>` : ""}</span><span class="mini">${r.taken ? plural(r.taken, "quiz", "quizzes") + " taken" : "Hasn't played yet"}</span></span><span class="bar" aria-hidden="true"><i style="width:${Math.round(r.pct / max * 100)}%"></i></span><b>${r.taken ? r.pct + "%" : ""}</b></li>`).join("")}</ol></div></section>`;
  }

  /* Actions for the pieces above */
  async function setBattle(g, on){
    const cur = myItem(g.id, "battle");
    try {
      if (on && !cur) { const rows = await api.addItems([{group_id: g.id, kind: "battle", ref_id: "", title: "battle", data: {v: 1, on: true}}]); addRows(g.id, rows); toast("You're in the Quiz Battle"); }
      else if (on && cur && !(cur.data || {}).on) { await saveBattleData(cur, Object.assign({}, cur.data, {v: 1, on: true})); toast("You're in the Quiz Battle"); }
      else if (!on && cur && matchHas(cur)) { await saveBattleData(cur, Object.assign({}, cur.data, {on: false})); toast("You left the Quiz Battle. Your scores aren't shown any more."); }
      else if (!on && cur) { await api.removeItem(cur.id); S.items[g.id] = (S.items[g.id] || []).filter(x => x.id !== cur.id); indexItems(g.id, S.items[g.id]); toast("You left the Quiz Battle. Your scores aren't shown any more."); }
      patch(g.id);
    } catch(e) { toast(/kind_check|battle/i.test(e.message) ? srvSetup("Joining the Quiz Battle", "groups.sql") : e.message); }
  }
  /* Match times on shared decks (the game is 97-match.js) */
  const MT_MAX = 40;
  const matchHas = it => !!(it && it.data && it.data.match && Object.keys(it.data.match).length);
  async function saveBattleData(cur, data){
    const row = await api.updateItem(cur.id, {data}); Object.assign(cur, row || {data}); if (!row) cur.data = data;
  }
  const matchBoard = (gid, itemId) => kindItems(gid, "battle").filter(x => !S.blocked.has(x.user_id) && x.data && x.data.match && x.data.match[itemId] && Number(x.data.match[itemId].ms) > 0)
    .map(x => { const e = x.data.match[itemId]; return {id: x.user_id, me: x.user_id === myId(), ms: Number(e.ms), anon: !!e.anon, at: e.at, name: mName(gid, x.user_id)}; })
    .sort((a, b) => a.ms - b.ms || String(a.at).localeCompare(String(b.at)));
  async function setMatchTime(gid, itemId, entry){
    const cur = myItem(gid, "battle"), data = Object.assign({v: 1, on: false}, cur && cur.data);
    const m = Object.assign({}, data.match); if (entry) m[itemId] = entry; else delete m[itemId];
    data.match = Object.fromEntries(Object.entries(m).sort((a, b) => String(b[1].at).localeCompare(String(a[1].at))).slice(0, MT_MAX));
    if (!cur) { if (entry) addRows(gid, await api.addItems([{group_id: gid, kind: "battle", ref_id: "", title: "battle", data}])); }
    else if (!data.on && !Object.keys(data.match).length) { await api.removeItem(cur.id); S.items[gid] = (S.items[gid] || []).filter(x => x.id !== cur.id); }
    else await saveBattleData(cur, data);
  }
  let MT = null;
  function matchPanel(){
    if (!MT) return "";
    const it = MT.it, gid = it.group_id, g = groupOf(gid), rows = matchBoard(gid, it.id), mine = rows.find(r => r.me), clk = window.SBMATCH.clock;
    const nm = r => r.anon ? (r.me ? "You (anonymous)" : "Anonymous member") : r.me ? `${esc(r.name)} <span class="mini">(You)</span>` : esc(r.name);
    const ask = !mine ? `<p>Post your time to ${esc(g ? g.name : "the group")}? Only times people choose to post are on the board.</p>
        <div class="row-actions"><button type="button" class="btn small primary" data-act="grp-mt-post" data-anon="0">Post With My Name</button><button type="button" class="btn small" data-act="grp-mt-post" data-anon="1">Post Anonymously</button></div>`
      : `<p>${MT.ms < mine.ms ? `You beat your posted time of <b>${clk(mine.ms)} s</b>.` : `Your posted time is <b>${clk(mine.ms)} s</b>${mine.anon ? ", without your name" : ""}.`}</p>
        <div class="row-actions">${MT.ms < mine.ms ? `<button type="button" class="btn small primary" data-act="grp-mt-post" data-anon="${mine.anon ? 1 : 0}">Post My New Time</button>` : ""}<button type="button" class="btn small" data-act="grp-mt-del">Remove My Time</button></div>`;
    const lb = rows.length ? `<ol class="mt-lb">${rows.slice(0, 10).map((r, i) => `<li class="${r.me ? "me" : ""}"><span class="rk${i === 0 ? " top" : ""}">${i + 1}</span><span class="nm">${nm(r)}</span><b>${clk(r.ms)} s</b></li>`).join("")}</ol>`
      : `<p class="mini">Nobody has posted a time on this deck yet.</p>`;
    return `<section class="mt-grp" aria-label="Group times"><h3>Best Times in ${esc(g ? g.name : "the Group")}</h3>${ask}${lb}</section>`;
  }
  const drawMatchPanel = () => { const b = $("#mtAfter"); if (b) b.innerHTML = matchPanel(); };
  function playGroupMatch(it){
    const p = itemDeck(it); if (!p || !window.SBMATCH) return;
    const mineDeck = it.user_id === myId() ? state.decks[it.ref_id] : copyOfItem(it.id);
    if (dlg.open) dlg.close();
    window.SBMATCH.start({name: str(it.title, 120) || p.name, cards: p.cards, deckId: mineDeck ? mineDeck.id : ""}, {after: (res, box) => { MT = {it, ms: res.ms}; if (box) box.innerHTML = matchPanel(); }});
  }
  hook("act", (act, el, id) => {
    if (act === "grp-match") { const it = itemOf(id); if (it) playGroupMatch(it); return true; }
    if (act !== "grp-mt-post" && act !== "grp-mt-del") return false;
    if (!MT || !online()) return true;
    const it = MT.it, ms = MT.ms, anon = el.dataset.anon === "1";
    busyBtn(el, true);
    ensureName(async () => {
      try {
        if (act === "grp-mt-post") { await setMatchTime(it.group_id, it.id, {ms, at: new Date().toISOString(), anon}); toast(anon ? "Time posted without your name" : "Time posted to the group"); }
        else { await setMatchTime(it.group_id, it.id, null); toast("Your time was removed from the board"); }
        drawMatchPanel(); if (ui.tab === "groups" && ui.grp === it.group_id) patch(it.group_id);
      } catch(e) { busyBtn(el, false); toast(/kind_check|battle/i.test(e.message) ? srvSetup("Posting Match times", "groups.sql") : e.message); }
    }, () => busyBtn(el, false));
    return true;
  });
  hook("act", (act, el, id) => {
    if (!/^grp-(role-set|link-|file-|min-|q-|weak-|battle)/.test(act)) return false;
    const g = groupOf((el && el.dataset && el.dataset.g) || ui.grp);
    if (!g) return true;
    switch (act) {
      case "grp-role-set": setRole(g, el.dataset.r); break;
      case "grp-battle": setBattle(g, el.dataset.on === "1"); break;
      case "grp-link-new": linkSheet(g); break;
      case "grp-file-new": fileAddSheet(g); break;
      case "grp-file-pick": pickGroupFile(g); break;
      case "grp-link-copy": { const it = itemOf(id), u = it && webLink((it.data || {}).url); if (u) copyText(u, "Link copied"); break; }
      case "grp-min-new": minutesSheet(g, null); break;
      case "grp-min-edit": { const it = itemOf(id); if (it && it.user_id === myId()) minutesSheet(g, it); break; }
      case "grp-q-new": askSheet(g); break;
      case "grp-q-open": if (itemOf(id)) threadSheet(id); break;
      case "grp-q-solve": { const q = itemOf(id); if (q && q.user_id === myId()) { const d = Object.assign({}, q.data, {solved: !(q.data || {}).solved}); saveQ(q, d).then(() => { drawThread(); patch(g.id); }).catch(e => toast(e.message)); } break; }
      case "grp-q-best": { const q = itemOf(id); if (q && q.user_id === myId()) { const was = (q.data || {}).best === el.dataset.a, d = Object.assign({}, q.data, {best: was ? "" : el.dataset.a, solved: was ? !!(q.data || {}).solved : true}); saveQ(q, d).then(() => { drawThread(); patch(g.id); }).catch(e => toast(e.message)); } break; }
      case "grp-q-del": { const a = itemOf(id); if (a && canRemove(g, a)) api.removeItem(a.id).then(() => { S.items[g.id] = S.items[g.id].filter(x => x.id !== a.id); drawThread(); patch(g.id); }).catch(e => toast(e.message)); break; }
      case "grp-weak-on": confirmSheet("Share Your Results?", "Your misses on shared decks are sent as anonymous totals, shown only once 3 or more members take part. Stop any time to remove them.", "Share Anonymously", () => { missSet(g.id, true); loadMisses(g.id, true); toast("Sharing your results anonymously"); }); break;
      case "grp-weak-off": missSet(g.id, false); api.forgetMisses(g.id).then(() => { toast("Stopped. Your numbers were removed."); loadMisses(g.id); }).catch(e => toast(e.message)); patch(g.id); break;
      case "grp-weak-retry": delete S.miss[g.id]; loadMisses(g.id, true); patch(g.id); break;
      case "grp-weak-deck": weakDeck(g); break;
    }
    return true;
  });
  document.addEventListener("submit", e => {
    if (!e.target || e.target.id !== "gkAnswer") return;
    e.preventDefault();
    const qid = e.target.dataset.q, q = itemOf(qid), ta = $("#gkAnswerIn"), body = str(ta && ta.value, GK.LIM.answer).trim();
    if (!q || !body) { if (ta) ta.focus(); return; }
    const btn = $("button[type=submit]", e.target); busyBtn(btn, true);
    ensureName(async () => {
      try { addRows(q.group_id, await api.addItems([{group_id: q.group_id, kind: "answer", ref_id: qid, title: str(body, 300), data: {v: 1, body}}])); if (ta) ta.value = ""; drawThread(); patch(q.group_id); }
      catch(err) { toast(err.message); busyBtn(btn, false); }
    }, () => busyBtn(btn, false));
  });

  /* Project Tasks (groups.sql 1.13) */
  const PT_ICON = gi('<rect x="3.5" y="4" width="17" height="16" rx="2.5"/><path d="M7.5 9.5l1.5 1.5 2.5-3M7.5 15.5l1.5 1.5 2.5-3M14 10h3.5M14 16h3.5"/>');
  const PT_FILTERS = [["all", "All"], ["mine", "Mine"], ["unassigned", "Unassigned"], ["overdue", "Overdue"], ["done", "Complete"]];
  const PT_BFILTERS = [["all", "All"], ["mine", "Mine"], ["unassigned", "Unassigned"]];
  const PT_PRIO = [["", "None"], ["low", "Low"], ["med", "Medium"], ["high", "High"], ["urgent", "Urgent"]];
  const PT_STATUS = [["todo", "To Do"], ["doing", "In Progress"], ["review", "In Review"], ["done", "Complete"]];
  const ptInit = gid => (S.pt[gid] = S.pt[gid] || {ok: false, lists: [], tasks: [], filter: "all", list: "", arch: false, draft: {title: "", who: "", due: ""}, view: "list", busy: false, err: "", setup: false});
  const ptX = gid => { const x = S.pt[gid]; return x && x.ok ? x : null; };
  const ptTaskOf = id => { for (const k in S.pt) { const t = (S.pt[k].tasks || []).find(x => x.id === id); if (t) return t; } return null; };
  const ptWd = d => parse(d).toLocaleDateString(undefined, {weekday: "short"});
  const ptDueTxt = d => GTL.dueLabel(d, todayISO(), ptWd, fmtShort);
  const ptWho = (gid, id) => id === myId() ? "You" : mName(gid, id);
  const ptPendAdd = id => S.ptPend.set(id, (S.ptPend.get(id) || 0) + 1);
  const ptPendDone = id => { const n = (S.ptPend.get(id) || 0) - 1; if (n > 0) S.ptPend.set(id, n); else S.ptPend.delete(id); };

  function ptDuePill(t, today){
    const c = GTL.due(t.due_at, today);
    if (c.k === "none") return "";
    const open = t.status !== "done";
    return `<span class="pt-due${open && c.late ? " late" : open && c.soon ? " soon" : ""}"><svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="5.5" width="16" height="14" rx="2"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4"/></svg>${esc(open ? ptDueTxt(t.due_at) : fmtShort(t.due_at))}</span>`;
  }
  function ptRow(g, t, today){
    const me = myId(), done = t.status === "done", late = !done && GTL.due(t.due_at, today).late, ms = S.members[g.id] || [];
    const who = t.assignee_id && ms.some(m => m.user_id === t.assignee_id) ? t.assignee_id : "";
    const chip = who ? `<span class="pt-who">${av(mName(g.id, who), who)}<span>${esc(who === me ? "You" : mName(g.id, who))}</span></span>` : `<span class="pt-who none">Unassigned</span>`;
    const mini = done ? `Completed${t.completed_by ? " by " + esc(ptWho(g.id, t.completed_by)) : ""}` : "";
    const btns = (!done && !who ? `<button type="button" class="btn small" data-act="grp-pt-claim" data-id="${esc(t.id)}">Claim This</button>` : "");
    const pend = t._out || outPend(g.id, o => o.task === t.id);
    return `<li class="pt-task${done ? " is-done" : ""}${late ? " is-late" : ""}${t._tmp ? " is-saving" : ""}${pend ? " is-pending" : ""}" data-id="${esc(t.id)}"${t._tmp ? ' aria-busy="true"' : ""}>
      <button type="button" class="pt-check" role="checkbox" aria-checked="${done}" data-act="grp-pt-done" data-id="${esc(t.id)}" aria-label="${done ? "Mark not done" : "Mark done"}: ${esc(str(t.title, 80))}"><span class="pt-box">${CHECK}</span></button>
      <div class="pt-body"><button type="button" class="pt-title" data-act="grp-pt-edit" data-id="${esc(t.id)}" aria-label="Edit task: ${esc(str(t.title, 80))}">${esc(t.title)}</button>
        <div class="pt-meta">${chip}${ptDuePill(t, today)}${t.priority === "high" || t.priority === "urgent" ? `<span class="pt-prio ${esc(t.priority)}">${t.priority === "urgent" ? "Urgent" : "High"}</span>` : ""}${t.status === "doing" ? `<span class="pt-prio doing">In progress</span>` : ""}${t.status === "review" && typeof gxReviewBtns === "function" ? gxReviewBtns(g, t) : ""}${mini ? `<span class="mini">${mini}</span>` : ""}${pend ? `<span class="mini grp-pend">${OUT_PEND}</span>` : ""}${t.notes ? `<span class="mini pt-notes" title="${esc(str(t.notes, 300))}">${esc(str(t.notes, 70))}${t.notes.length > 70 ? "…" : ""}</span>` : ""}</div></div>
      ${btns ? `<div class="pt-act">${btns}</div>` : ""}</li>`;
  }
  function ptHtml(g){
    const x = S.pt[g.id], owner = isOwner(g), proj = isProj(g), head2 = `<h3 class="fsec">${PT_ICON}${proj ? "Tasks" : "Project Tasks"}`;
    if (!proj && !(x && x.ok && x.lists.length)) return `<div id="grpPT"></div>`;
    if (!x || (!x.ok && !x.setup && !x.err)) return S.items[g.id] ? `<section class="grp-sec" id="grpPT">${head2}</h3><p class="status-msg"><span class="ai-spin" aria-hidden="true"></span> Loading…</p></section>` : `<div id="grpPT"></div>`;
    if (!x.ok) {
      if (x.setup) return owner ? `<section class="grp-sec" id="grpPT">${head2}</h3><div class="grp-note">Project Tasks need the latest <b>groups.sql</b>. ${esc(srvSetup("This", "groups.sql"))}</div></section>` : `<div id="grpPT"></div>`;
      return `<section class="grp-sec" id="grpPT">${head2}</h3><div class="grp-err" role="alert"><span>${esc(x.err)}</span><button type="button" class="btn small" data-act="grp-pt-retry">Try Again</button></div></section>`;
    }
    const me = myId(), today = todayISO(), ms = (S.members[g.id] || []).filter(m => m.user_id === me || !S.blocked.has(m.user_id));
    const lists = x.lists.slice().sort((a, b) => String(a.created_at).localeCompare(String(b.created_at)));
    const curId = GTL.nextListId(lists, x.list, x.arch), cur = lists.find(l => l.id === curId) || null, nArch = lists.filter(l => l.archived).length;
    const activeIds = new Set(lists.filter(l => !l.archived).map(l => l.id)), openAll = x.tasks.filter(t => activeIds.has(t.list_id) && t.status !== "done" && !t.deleted).length;
    const err = x.err ? `<div class="grp-err" role="alert"><span>${esc(x.err)}</span><button type="button" class="btn small" data-act="grp-pt-retry">Try Again</button></div>` : "";
    const top = `<h3 class="fsec">${PT_ICON}<span class="fsec-t">${proj ? "Tasks" : "Project Tasks"} <span class="n">${openAll} open</span></span><span class="spacer"></span></h3>`;
    if (proj) return ptProjHtml(g, x, top, err, activeIds);
    if (!lists.length) return `<section class="grp-sec grp-pt" id="grpPT">${top}${err}<p class="grp-none">Split up the work: make a list for a project, like “BIOL 201 Poster”, then add the first task.</p>${proj && GTL.isDay(g.project_due) ? `<div class="row-actions"><button type="button" class="btn small" data-act="grp-pt-plan">Start From a Plan</button></div>` : ""}</section>`;
    const chips = lists.filter(l => !l.archived || x.arch).map(l => {
      const n = x.tasks.filter(t => t.list_id === l.id && t.status !== "done" && !t.deleted).length;
      return `<button type="button" class="pt-chip${l.id === curId ? " on" : ""}${l.archived ? " arch" : ""}" data-act="grp-pt-list" data-id="${esc(l.id)}" aria-pressed="${l.id === curId}"><span>${esc(l.title)}</span><small>${l.archived ? "archived" : n + " open"}</small></button>`;
    }).join("");
    const archBtn = nArch ? `<button type="button" class="link-btn" data-act="grp-pt-arch" aria-pressed="${!!x.arch}">${x.arch ? "Hide" : "Show"} Archived (${nArch})</button>` : "";
    if (!cur) return `<section class="grp-sec grp-pt" id="grpPT">${top}${err}<div class="pt-lists">${chips}</div>${archBtn}<p class="grp-none">All your lists are archived. Make a new one, or show the archived ones.</p></section>`;
    const tasks = x.tasks.filter(t => t.list_id === cur.id && !t.deleted), pr = GTL.progress(tasks), cnt = GTL.counts(tasks, me, today);
    const shown = GTL.filter(tasks, x.filter, me, today), wl = ms.length > 1 ? GTL.workload(x.tasks.filter(t => activeIds.has(t.list_id)), ms, today) : null;
    const dr = x.draft || {}, canAdd = !cur.archived && GTL.canAddTask(tasks, cur.id);
    const opts = [`<option value="">Unassigned</option>`].concat(ms.slice().sort((a, b) => (b.user_id === me) - (a.user_id === me) || String(a.display_name).localeCompare(String(b.display_name)))
      .map(m => `<option value="${esc(m.user_id)}"${dr.who === m.user_id ? " selected" : ""}>${esc(m.user_id === me ? "Me" : m.display_name || "Member")}</option>`)).join("");
    const add = cur.archived ? `<p class="grp-none">This list is archived. Open List Options to restore it before adding tasks.</p>`
      : !canAdd ? `<p class="grp-none">This list is full (${GTL.LIM.tasks} tasks). Archive it and start a new list.</p>`
      : `<form class="pt-add" id="grpPTAdd" data-gid="${esc(g.id)}" data-list="${esc(cur.id)}" autocomplete="off">
          <input type="text" id="ptTitle" name="title" maxlength="${GTL.LIM.title}" required placeholder="Add a task, like “Draft the intro”" aria-label="New task" value="${esc(dr.title || "")}">
          <select id="ptWho" name="who" aria-label="Assign to">${opts}</select>
          <input type="date" id="ptDue" name="due" aria-label="Due date" value="${esc(dr.due || "")}">
          <button type="submit" class="btn primary">Add</button></form>`;
    const wlHtml = wl ? `<div class="pt-load-wrap"><ul class="pt-load" aria-label="Open tasks per person">${wl.rows.map(r => `<li class="${r.id === me ? "me" : ""}">${av(r.name, r.id)}<span><b>${esc(r.id === me ? "You" : r.name)}</b> ${r.open} open${r.overdue ? `, <span class="late">${r.overdue} overdue</span>` : ""}</span></li>`).join("")}${wl.unassigned ? `<li class="none"><span><b>Unassigned</b> ${wl.unassigned} open</span></li>` : ""}</ul>
        ${wl.uneven ? `<p class="mini pt-uneven">${esc(wl.uneven.hi)} has ${wl.uneven.gap} more open tasks than ${esc(wl.uneven.lo)}. Worth a quick look at the split.</p>` : ""}</div>` : "";
    const empty = !tasks.length ? `<p class="grp-none">Split up the work: add the first task.</p>`
      : !shown.length ? `<p class="grp-none">${{mine: "Nothing assigned to you here.", unassigned: "Every open task has an owner.", overdue: "Nothing is overdue.", done: "Nothing is done yet."}[x.filter] || "No tasks."}</p>` : "";
    return `<section class="grp-sec grp-pt" id="grpPT">${top}${err}
      <div class="pt-lists" role="group" aria-label="Task lists">${chips}</div>
      <div class="pt-listbar"><span class="pt-lname"><b>${esc(cur.title)}</b>${cur.course_code ? ` <span class="pill">${esc(cur.course_code)}</span>` : ""}</span>${proj ? `<span class="pt-view" role="group" aria-label="View">${[["list", "List"], ["board", "Board"]].map(([v, l]) => `<button type="button" class="pt-f${(x.view || "list") === v ? " on" : ""}" data-act="grp-pt-view" data-v="${v}" aria-pressed="${(x.view || "list") === v}">${l}</button>`).join("")}</span>` : ""}${proj && canAdd && GTL.isDay(g.project_due) ? `<button type="button" class="btn small" data-act="grp-pt-plan">Start From a Plan</button>` : ""}${archBtn}<button type="button" class="btn small" data-act="grp-pt-list-edit" data-id="${esc(cur.id)}">List Options</button></div>
      <div class="pt-prog"><div class="score-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pr.pct}" aria-label="Progress on ${esc(cur.title)}"><i style="width:${pr.pct}%"></i></div><span class="mini">${pr.done} of ${pr.total} done</span></div>
      ${wlHtml}${add}
      ${proj && (x.view || "list") === "board" ? ptBoard(g, tasks, today) : `<div class="pt-filters" role="group" aria-label="Filter tasks">${PT_FILTERS.map(([k, l]) => `<button type="button" class="pt-f${x.filter === k ? " on" : ""}" data-act="grp-pt-filter" data-f="${k}" aria-pressed="${x.filter === k}">${l}${k === "all" ? "" : ` <small>${cnt[k]}</small>`}</button>`).join("")}</div>
      ${shown.length ? `<ul class="pt-tasks" aria-label="Tasks in ${esc(cur.title)}">${shown.map(t => ptRow(g, t, today)).join("")}</ul>` : empty}`}</section>`;
  }
  // A group project has just tasks
  function ptProjHtml(g, x, top, err, activeIds){
    const me = myId(), today = todayISO(), ms = (S.members[g.id] || []).filter(m => m.user_id === me || !S.blocked.has(m.user_id));
    const tasks = x.tasks.filter(t => activeIds.has(t.list_id) && !t.deleted), pr = GTL.progress(tasks), wl = ms.length > 1 ? GTL.workload(tasks, ms, today) : null;
    const wlHtml = wl && wl.uneven ? `<p class="mini pt-uneven">${esc(wl.uneven.hi)} has ${wl.uneven.gap} more open tasks than ${esc(wl.uneven.lo)}. Worth a quick look at the split.</p>` : "";
    const empty = `<div class="grp-none grp-start"><p>Split up the work: add the first task, or start from a plan and let ${esc(aiWho("AI"))} suggest tasks.</p><button type="button" class="btn small" data-act="grp-pt-new">Add Task</button></div>`;
    const bf = PT_BFILTERS.some(f => f[0] === x.bf) ? x.bf : "all", pick = f => f === "mine" ? tasks.filter(t => t.assignee_id === me) : f === "unassigned" ? tasks.filter(t => !t.assignee_id && t.status !== "done") : tasks;
    const filters = tasks.length ? `<div class="pt-filters" role="group" aria-label="Show tasks">${PT_BFILTERS.map(([k, l]) => `<button type="button" class="pt-f${bf === k ? " on" : ""}" data-act="grp-pt-bfilter" data-f="${k}" aria-pressed="${bf === k}">${l}${k === "all" ? "" : ` <small>${pick(k).filter(t => t.status !== "done").length}</small>`}</button>`).join("")}</div>` : "";
    // Start From a Plan sits in the header, at the right like every other section's button, not on a row of its own under it
    return `<section class="grp-sec grp-pt" id="grpPT">${top.replace(/<\/h3>$/, `<button type="button" class="btn small" data-act="grp-pt-plan">Start From a Plan</button></h3>`)}${err}
      <div class="pt-prog"><div class="score-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pr.pct}" aria-label="Project progress"><i style="width:${pr.pct}%"></i></div><span class="mini">${pr.done} of ${pr.total} done</span></div>
      ${wlHtml}${tasks.length ? "" : empty}${filters}
      ${ptBoard(g, pick(bf), today)}</section>`;
  }
  // The one list a project's tasks go on
  async function ptDefaultList(g){
    const x = ptX(g.id); if (!x) return null;
    let list = x.lists.find(l => !l.archived);
    if (!list) { list = await api.ptNewList(g.id, "Tasks", g.course || ""); if (list && !x.lists.some(l => l.id === list.id)) x.lists.push(list); }
    return list;
  }
  // Teammates in the Assigned To pickers: you first, then by name (the same order in Add Task and Edit Task)
  const ptMemberOrder = (ms, me) => ms.slice().sort((a, b) => (b.user_id === me) - (a.user_id === me) || String(a.display_name || "").localeCompare(String(b.display_name || "")));
  function ptAddSheet(g){
    const x = ptX(g.id); if (!x) { toast("Tasks aren't ready yet. Try again in a moment."); return; }
    const me = myId(), ms = (S.members[g.id] || []).filter(m => m.user_id === me || !S.blocked.has(m.user_id));
    openSheet(`<form class="sheet">${head("Add Task")}<div class="sheet-body">${REQ_NOTE}
      <label class="f"><span class="lh">Task ${REQ}</span><input type="text" name="title" required maxlength="${GTL.LIM.title}" autofocus placeholder="e.g. Draft the intro"></label>
      <div class="two"><label class="f"><span class="lh">Assigned To <span class="hint">optional</span></span><select name="who"><option value="">Unassigned</option>${ptMemberOrder(ms, me).map(m => `<option value="${esc(m.user_id)}">${esc(m.user_id === me ? "Me" : m.display_name || "Member")}</option>`).join("")}</select></label>
      <label class="f"><span class="lh">Due Date <span class="hint">optional</span></span><input type="date" name="due"></label></div>
      <details class="pt-add-more"><summary>More: Priority and Notes</summary>
        <label class="f"><span class="lh">Priority</span><select name="priority">${PT_PRIO.map(([v, l]) => `<option value="${v}">${l}</option>`).join("")}</select></label>
        <label class="f"><span class="lh">Notes <span class="hint">optional, up to ${GTL.LIM.notes} characters</span></span><textarea name="notes" rows="3" maxlength="${GTL.LIM.notes}" placeholder="What done looks like, links, who to ask"></textarea></label></details></div>
      <div class="sheet-foot"><span class="spacer"></span><button type="button" class="btn" data-act="close">Cancel</button><button type="button" class="btn primary" data-submit id="ptAddGo">Add Task</button></div></form>`, fd => {
      const title = GTL.clamp(fd.get("title"), GTL.LIM.title); if (!title) return false;
      const who = String(fd.get("who") || ""), due = String(fd.get("due") || ""), b = $("#ptAddGo"); busyBtn(b, true);
      (async () => {
        try {
          const list = await ptDefaultList(g); if (!list) throw new Error("Couldn't start the task list. Try again.");
          const ok = await ptAddTask(g.id, list.id, title, who, due, String(fd.get("notes") || ""), String(fd.get("priority") || ""));
          if (ok && dlg.open) dlg.close(); else busyBtn(b, false);
        } catch(e) { busyBtn(b, false); toast(e.message); }
      })();
      return false;
    });
  }
  // Redraw the section in place and keep the cursor where it was
  function swapPT(g){
    const el = $("#grpPT"); if (!el || !g) return;
    if (kbDrag && !kbDrag.justDragged) { kbDrag.dirty = true; return; }
    const a = document.activeElement, inside = a && el.contains(a), key = inside ? a.id || "" : "", sel = inside && "selectionStart" in a ? [a.selectionStart, a.selectionEnd] : null;
    const act = inside && !key && a.dataset ? {act: a.dataset.act, id: a.dataset.id, f: a.dataset.f} : null;
    const kbX = el.querySelector(".kb") ? el.querySelector(".kb").scrollLeft : 0;
    replaceKeep(el, ptHtml(g), "grpPT");
    { const kb = kbX && $("#grpPT .kb"); if (kb) kb.scrollLeft = kbX; }
    if (key) { const n = document.getElementById(key); if (n) { n.focus(); if (sel) { try { n.setSelectionRange(sel[0], sel[1]); } catch(e) {} } } }
    else if (act && act.act) { const n = $(`#grpPT [data-act="${act.act}"]${act.id ? `[data-id="${CSS.escape(act.id)}"]` : ""}${act.f ? `[data-f="${CSS.escape(act.f)}"]` : ""}`); if (n) n.focus(); }
  }
  const ptRefresh = gid => { const g = groupOf(gid); if (ui.tab === "groups" && ui.grp === gid && g) { swapPT(g); if (isProj(g)) swapEl("grpOverview", overviewHtml(g)); } };

  /* Mine: the planner's read-through list */
  const MINEK = () => "sb:gtmine:" + myId();
  function readMine(){ try { const o = JSON.parse(localStorage.getItem(MINEK()) || "null"); return o && typeof o.rows === "object" ? o.rows : {}; } catch(e) { return {}; } }
  function persistMine(){ try { localStorage.setItem(MINEK(), JSON.stringify({at: Date.now(), rows: S.mine})); } catch(e) {} }
  function mineRows(opts){
    if (S.mineFor !== myId()) { S.mineFor = myId(); S.mine = myId() ? readMine() : {}; }
    const known = S.groups ? new Set(S.groups.map(g => g.id)) : null;
    return Object.keys(S.mine).filter(gid => !known || known.has(gid)).reduce((a, gid) => a.concat(S.mine[gid] || []), [])
      .filter(r => r && r.id && (!opts || !opts.groupId || r.gid === opts.groupId) && ((opts && opts.all) || r.status !== "done")).sort((a, b) => (a.due || "9999").localeCompare(b.due || "9999") || String(a.title).localeCompare(String(b.title)));
  }
  function deriveMineFor(gid){
    const x = ptX(gid), g = groupOf(gid); if (!x) return;
    const was = JSON.stringify(S.mine[gid] || []);
    S.mine[gid] = tint(GTL.deriveMine(x.tasks, x.lists, g ? g.name : "", gid, myId(), true), g); persistMine(); decorateBoard();
    if (JSON.stringify(S.mine[gid]) !== was) boardRefresh();
  }
  async function loadMine(){
    if (!online() || S.mineBusy || S.mineOff) return;
    S.mineBusy = true; const id = myId(); mineRows();
    try {
      const gs = await api.groups() || [], names = {}; gs.forEach(g => { names[g.id] = g.name; });
      // A group opened earlier but not on screen now isn't listened to, so its tasks are read again here (loadPT also
      // says when one was just given to you)
      await Promise.all(gs.filter(g => ptX(g.id) && S.subT !== g.id).map(g => loadPT(g.id)));
      const rows = gs.length ? await api.ptMine() || [] : [], gids = [...new Set(rows.map(r => r.group_id))];
      const lists = gids.length ? await api.ptListsIn(gids) || [] : [];
      if (myId() !== id) return;
      const next = {};
      gs.forEach(g => { if (ptX(g.id)) next[g.id] = S.mine[g.id] || []; });
      gids.forEach(gid => { if (!ptX(gid)) next[gid] = GTL.deriveMine(rows.filter(r => r.group_id === gid), lists.filter(l => l.group_id === gid), names[gid], gid, id, true); });
      gs.forEach(g => tint(next[g.id] || [], g));
      const had = new Set(mineRows().map(r => r.id)), seen = readSeen();
      S.mine = next; persistMine(); S.mineAt = Date.now();
      if (!seen) markSeen(mineRows().map(r => r.id));
      else { const fresh = mineRows().filter(r => !had.has(r.id) && !seen.has(r.id) && r.by && r.by !== id); markSeen(mineRows().map(r => r.id)); if (fresh.length) announceAssigned(fresh); }
      announceDue();
    } catch(e) { if (e && e.setup) S.mineOff = true; S.mineAt = Date.now() - 240000; }
    S.mineBusy = false; decorateBoard(); boardRefresh();
  }
  // Change one of my group tasks from the Task Board
  function setMineStatus(id, status){
    if (!PT_STATUS.some(k => k[0] === status)) return Promise.resolve();
    const r = mineRows({all: true}).find(k => k.id === id); if (!r || (r.status || "todo") === status) return Promise.resolve();
    const x = ptX(r.gid);
    if (x && x.tasks.some(t => t.id === id)) return ptMutate(r.gid, id, {status});
    const rows = S.mine[r.gid] || [];
    S.mine[r.gid] = rows.map(k => k.id === id ? Object.assign({}, k, {status}) : k); persistMine(); decorateBoard(); boardRefresh();
    if (offNow()) { outAdd({k: "ptUpd", gid: r.gid, task: id, patch: {status}, base: {status: r.status || "todo"}, title: r.title}); return Promise.resolve(); }
    return api.ptUpd(id, {status}).then(() => { if (status === "done") toast(`Done: ${str(r.title, 50)}`); if (S.pt[r.gid]) loadPT(r.gid); })
      .catch(e => { S.mine[r.gid] = rows; persistMine(); decorateBoard(); boardRefresh(); toast(e.message); });
  }
  // Where I dragged my group tasks on the Task Board
  const ORDK = () => "sb:gtorder:" + myId();
  const readOrders = () => { try { const o = JSON.parse(localStorage.getItem(ORDK()) || "null"); return o && typeof o === "object" && !Array.isArray(o) ? o : {}; } catch(e) { return {}; } };
  const SEENK = () => "sb:gtseen:" + myId();
  function readSeen(){ try { const a = JSON.parse(localStorage.getItem(SEENK()) || "null"); return Array.isArray(a) ? new Set(a) : null; } catch(e) { return null; } }
  function markSeen(ids){ try { const s = readSeen() || new Set(); ids.forEach(i => s.add(i)); localStorage.setItem(SEENK(), JSON.stringify([...s].slice(-400))); } catch(e) {} }
  // A task someone else just gave me, and one that is due tomorrow
  function announceAssigned(list){
    markSeen(list.map(t => t.id));
    const t = list[0], by = t.by && t.by !== myId() ? mName(t.gid, t.by) : "Someone";
    toast(list.length === 1 ? `${by} gave you a task: ${str(t.title, 50)}` : `${plural(list.length, "new group task")} assigned to you`, null, {label: "View", fn: () => openGroupTask(t)});
  }
  function announceDue(){
    const today = todayISO(), key = "sb:gtdue:" + myId() + ":" + today;
    try { if (localStorage.getItem(key)) return; } catch(e) { return; }
    const rows = mineRows().filter(r => GTL.due(r.due, today).k === "tomorrow");
    if (!rows.length) return;
    try { localStorage.setItem(key, "1"); } catch(e) {}
    toast(rows.length === 1 ? `Group task due tomorrow: ${str(rows[0].title, 50)}` : `${plural(rows.length, "group task")} due tomorrow`, null, {label: "View", fn: () => openGroupTask(rows[0])});
  }
  function openGroupTask(r){
    if (!r) return;
    const x = ptInit(r.gid); x.list = r.listId || x.list; S.tab[r.gid] = "tasks";
    openGroup(r.gid); setTimeout(() => { const s = $("#grpPT"); if (s) s.scrollIntoView({block: "start"}); }, 500);
  }
  // The card under Today's Plan on the Board tab
  function decorateBoard(){
    if (ui.tab !== "board") return;
    const v = $("#view"), pane = v && $(".bpane-plan", v); if (!pane) return;
    const old = $("#grpMine", pane); if (old) old.remove();
    // a group task already in today's plan above (not the Full Ranking) isn't listed again here, so each one shows once
    const planned = new Set($$('[data-act="grp-pt-open"][data-id]', pane).filter(e => !e.closest("#plan-more")).map(e => e.dataset.id));
    const rows = mineRows().filter(r => !planned.has(r.id)); if (!rows.length) return;
    const today = todayISO(), shown = rows.slice(0, 5);
    const li = r => { const c = GTL.due(r.due, today);
      return `<li class="gm-row${c.late ? " is-late" : ""}"><button type="button" class="pt-check" role="checkbox" aria-checked="false" data-act="grp-pt-done" data-id="${esc(r.id)}" data-g="${esc(r.gid)}" aria-label="Mark done: ${esc(str(r.title, 80))}"><span class="pt-box">${CHECK}</span></button>
        <button type="button" class="gm-main" data-act="grp-pt-open" data-g="${esc(r.gid)}" data-l="${esc(r.listId)}" data-id="${esc(r.id)}"><span class="gm-title">${esc(r.title)}</span>
          <span class="pt-meta"><span class="gm-badge" title="${esc(r.listTitle ? r.groupName + ": " + r.listTitle : r.groupName)}">${esc(r.groupName || r.badge)}</span>${r.due ? `<span class="pt-due${c.late ? " late" : c.soon ? " soon" : ""}">${esc(ptDueTxt(r.due))}</span>` : ""}<span class="mini">about ${r.hours}h</span></span></button></li>`; };
    pane.insertAdjacentHTML("beforeend", `<section class="grp-mine" id="grpMine" aria-label="Group tasks assigned to you"><h3 class="fsec">${PT_ICON}My Group Tasks<span class="n">${rows.length}</span></h3>
      <ul class="gm-list">${shown.map(li).join("")}</ul>${rows.length > shown.length ? `<p class="mini">+${rows.length - shown.length} more in your groups</p>` : ""}</section>`);
  }

  /* Loading and live updates */
  async function loadPT(gid){
    if (!online()) return;
    const x = ptInit(gid);
    if (x.busy) { x.again = true; return; }
    x.busy = true;
    try {
      await loadBlocks();
      const [ls, ts2] = await Promise.all([api.ptLists(gid), api.ptTasks(gid)]);
      const lists = (ls || []).filter(l => !l.created_by || !S.blocked.has(l.created_by)), ids = new Set(lists.map(l => l.id));
      const tasks = (ts2 || []).filter(t => ids.has(t.list_id) && (!t.created_by || !S.blocked.has(t.created_by)));
      const prev = x.tasks, wasOk = x.ok;
      x.tasks = GTL.reconcile(prev, tasks, S.ptPend).filter(t => !t._out); x.lists = lists; x.ok = true; x.setup = false; x.err = "";
      x.list = GTL.nextListId(lists, x.list, x.arch); outApply(gid);
      if (wasOk) { const seen = readSeen() || new Set(), fresh = GTL.newlyAssigned(prev, x.tasks, myId(), seen); if (fresh.length) announceAssigned(fresh.map(t => ({id: t.id, gid, listId: t.list_id, title: t.title, by: t.updated_by}))); }
      else markSeen(x.tasks.filter(t => t.assignee_id === myId()).map(t => t.id));
      deriveMineFor(gid);
      if (ui.grp === gid) subscribePT(gid);
    } catch(e) { if (e.setup) { x.ok = false; x.setup = true; } else if (netErr(e) && x.ok) goOffline(); else x.err = e.message; }
    x.busy = false;
    if (x.again) { x.again = false; loadPT(gid); return; }
    ptRefresh(gid);
  }
  function subscribePT(gid){
    if (S.subT === gid || S.subGid !== gid) return;
    if (S.unsubT) S.unsubT();
    S.subT = gid;
    S.unsubT = api.listenTasks(gid, () => { clearTimeout(S.ptT); S.ptT = setTimeout(() => loadPT(gid), 400); });
  }

  /* Changing things (each says true once it's saved or waiting to be sent, and false when it couldn't be done) */
  function ptMutate(gid, id, patch){
    const x = ptX(gid), i = x ? x.tasks.findIndex(t => t.id === id) : -1; if (i < 0) return Promise.resolve(false);
    const snap = x.tasks[i], was = snap.status;
    x.tasks[i] = Object.assign(GTL.applyPatch(snap, patch, myId(), new Date().toISOString()), snap._out ? {_out: true} : {});
    const wait = () => { const base = {}; Object.keys(patch).forEach(k => { base[k] = snap[k] == null ? null : snap[k]; });
      outAdd({k: "ptUpd", gid, task: id, patch: Object.assign({}, patch), base, title: snap.title}); deriveMineFor(gid); ptRefresh(gid);
      if (patch.status === "done" && was !== "done") toast(`Done: ${str(snap.title, 50)}. ${OUT_PEND}.`); };
    if (offNow() || outWaits(id)) { wait(); return Promise.resolve(true); }
    ptPendAdd(id); deriveMineFor(gid); ptRefresh(gid);
    return api.ptUpd(id, patch).then(row => {
      ptPendDone(id);
      const j = x.tasks.findIndex(t => t.id === id);
      if (j >= 0 && row && !S.ptPend.has(id)) x.tasks[j] = row;
      deriveMineFor(gid); ptRefresh(gid);
      if (patch.status === "done" && was !== "done") ptCelebrate(gid, id, was);
      return true;
    }).catch(e => {
      ptPendDone(id);
      if (netErr(e)) { goOffline(); wait(); if (ui.tab === "groups") render(); return true; }
      const j = x.tasks.findIndex(t => t.id === id);
      if (j >= 0) x.tasks[j] = snap;
      deriveMineFor(gid); ptRefresh(gid); toast(e.message);
      if (/permission|isn't there|only the/i.test(e.message)) loadPT(gid);
      return false;
    });
  }
  function ptCelebrate(gid, id, was){
    const x = ptX(gid), t = x && x.tasks.find(k => k.id === id); if (!t) return;
    const all = x.tasks.filter(k => k.list_id === t.list_id && !k.deleted), l = x.lists.find(k => k.id === t.list_id);
    const undo = () => { const k = ptX(gid) && ptX(gid).tasks.find(z => z.id === id); if (k && k.status === "done") ptMutate(gid, id, {status: was && was !== "done" ? was : "todo"}); };
    if (all.length >= 2 && all.every(k => k.status === "done")) {
      toast(`Everything on ${l ? l.title : "the list"} is done. Nice teamwork.`, undo);
      try { if (typeof celebrate === "function") celebrate("check", {sound: true}); } catch(e) {}
    } else toast(`Done: ${str(t.title, 50)}`, undo);
  }
  async function ptAddTask(gid, listId, title, who, due, notes, prio){
    const x = ptX(gid); if (!x) return false;
    title = GTL.clamp(title, GTL.LIM.title); if (!title) return false;
    if (!GTL.canAddTask(x.tasks, listId)) { toast(`A list holds up to ${GTL.LIM.tasks} tasks. Start a new list.`); return false; }
    notes = String(notes || "").trim().slice(0, GTL.LIM.notes); prio = PT_PRIO.some(p => p[0] && p[0] === prio) ? prio : null;
    const now = new Date().toISOString(), tmp = {id: "tmp-" + uid(), list_id: listId, group_id: gid, title, notes, status: "todo", assignee_id: who || null, due_at: GTL.isDay(due) ? due : null, priority: prio,
      position: Math.max(0, ...x.tasks.filter(t => t.list_id === listId).map(t => t.position || 0)) + 1, created_by: myId(), created_at: now, updated_by: myId(), updated_at: now, completed_at: null, completed_by: null, deleted: false, _tmp: true};
    const wait = () => { tmp._tmp = false; tmp._out = true; const row = Object.assign({}, tmp); delete row._out; delete row._tmp;
      outAdd({k: "ptAdd", gid, tmp: tmp.id, row}); deriveMineFor(gid); ptRefresh(gid); return true; };
    if (offNow()) { x.tasks.push(tmp); x.draft = {title: "", who: "", due: ""}; return wait(); }
    x.tasks.push(tmp); ptPendAdd(tmp.id); x.draft = {title: "", who: "", due: ""}; ptRefresh(gid);
    try {
      const row = await api.ptAdd(listId, title, who || null, tmp.due_at, notes, prio);
      ptPendDone(tmp.id);
      const j = x.tasks.findIndex(t => t.id === tmp.id);
      if (j >= 0) x.tasks[j] = row; else if (row && !x.tasks.some(t => t.id === row.id)) x.tasks.push(row);
      deriveMineFor(gid); ptRefresh(gid);
      if (who && who !== myId()) toast(`Added for ${mName(gid, who)}`);
      return true;
    } catch(e) {
      ptPendDone(tmp.id);
      if (netErr(e)) { goOffline(); wait(); if (ui.tab === "groups") render(); return true; }
      x.tasks = x.tasks.filter(t => t.id !== tmp.id);
      x.draft = {title, who: who || "", due: due || ""}; ptRefresh(gid); toast(e.message); return false;
    }
  }
  function ptMove(gid, id, dir){
    const x = ptX(gid), t = x && x.tasks.find(k => k.id === id); if (!t) return;
    const snapP = new Map(x.tasks.filter(k => k.list_id === t.list_id).map(k => [k.id, k.position])), map = GTL.move(x.tasks.filter(k => k.list_id === t.list_id), id, dir);
    if (!Object.keys(map).length) return;
    x.tasks.forEach(k => { if (map[k.id] != null) k.position = map[k.id]; });
    ptPendAdd(id); ptRefresh(gid);
    api.ptMove(id, dir).then(() => ptPendDone(id)).catch(e => { ptPendDone(id); x.tasks.forEach(k => { if (snapP.has(k.id)) k.position = snapP.get(k.id); }); ptRefresh(gid); toast(e.message); });
  }
  async function ptToggle(id, gid){
    const x = ptX(gid), t = x && x.tasks.find(k => k.id === id);
    if (t) { if (t._tmp) return; return ptMutate(gid, id, {status: t.status === "done" ? "todo" : "done"}); }
    const rows = S.mine[gid] || [], r = rows.find(k => k.id === id); if (!r) return;
    S.mine[gid] = rows.map(k => k.id === id ? Object.assign({}, k, {status: "done"}) : k); persistMine(); decorateBoard(); boardRefresh();
    if (offNow()) { outAdd({k: "ptUpd", gid, task: id, patch: {status: "done"}, base: {status: r.status || "todo"}, title: r.title}); toast(`Done: ${str(r.title, 50)}. ${OUT_PEND}.`); return; }
    const undo = async () => {
      S.mine[gid] = (S.mine[gid] || []).map(k => k.id === id ? Object.assign({}, k, {status: r.status || "todo"}) : k); persistMine(); decorateBoard(); boardRefresh();
      try { await api.ptUpd(id, {status: r.status && r.status !== "done" ? r.status : "todo"}); if (S.pt[gid]) loadPT(gid); } catch(e) { toast(e.message); }
    };
    try { await api.ptUpd(id, {status: "done"}); toast(`Done: ${str(r.title, 50)}`, undo); if (S.pt[gid]) loadPT(gid); }
    catch(e) { S.mine[gid] = rows; persistMine(); decorateBoard(); boardRefresh(); toast(e.message); }
  }

  /* Sheets */
  function ptListSheet(g, list){
    const x = ptX(g.id); if (!x) return;
    if (!list && !GTL.canAddList(x.lists)) { toast(`A group can keep ${GTL.LIM.lists} active task lists. Archive or delete one first.`); return; }
    const owner = isOwner(g), me = myId(), codes = [...new Set(coursesArr().map(c => c.code).filter(Boolean).concat(g.course ? [g.course] : []))].slice(0, 20);
    const canDel = list && GTL.canDeleteList(list, me, owner);
    openSheet(`<form class="sheet">${head(list ? "List Options" : "New Task List")}<div class="sheet-body">${REQ_NOTE}
      <label class="f"><span class="lh">List Name ${REQ}</span><input type="text" name="title" required maxlength="${GTL.LIM.listTitle}" autofocus value="${esc(list ? list.title : "")}" placeholder="e.g. BIOL 201 Poster"></label>
      <label class="f"><span class="lh">Course Code <span class="hint">optional</span></span><input type="text" name="course" maxlength="${GTL.LIM.course}" list="ptCodes" value="${esc(list ? list.course_code : g.course || "")}" placeholder="e.g. BIOL 201"><datalist id="ptCodes">${codes.map(c => `<option value="${esc(c)}">`).join("")}</datalist></label>
      ${list ? `<div class="pt-sheet-acts"><button type="button" class="btn" data-act="grp-pt-list-arch" data-id="${esc(list.id)}">${list.archived ? "Restore List" : "Archive List"}</button>${canDel ? `<button type="button" class="btn danger" data-act="grp-pt-list-del" data-id="${esc(list.id)}">Delete List</button>` : ""}</div>
        <p class="mini" style="margin:0">Archiving hides the list and its tasks from everyone but keeps them. Deleting removes the list and all its tasks for the whole group${canDel ? "" : ", and only the group owner or whoever made the list can do that"}.</p>` : ""}</div>
      <div class="sheet-foot"><span class="spacer"></span><button type="button" class="btn" data-act="close">Cancel</button><button type="button" class="btn primary" data-submit>${list ? "Save" : "Create List"}</button></div></form>`, fd => {
      const title = GTL.clamp(fd.get("title"), GTL.LIM.listTitle), code = GTL.clamp(fd.get("course"), GTL.LIM.course); if (!title) return false;
      (async () => {
        try {
          if (list) {
            if (title === list.title && code === list.course_code) return;
            const row = await api.ptUpdList(list.id, {title, course_code: code});
            Object.assign(list, row || {title, course_code: code}); deriveMineFor(g.id); ptRefresh(g.id);
          } else {
            const row = await api.ptNewList(g.id, title, code);
            if (row && !x.lists.some(l => l.id === row.id)) x.lists.push(row);
            x.list = row ? row.id : x.list; x.filter = "all"; ptRefresh(g.id); toast(`Made the list ${title}`);
          }
        } catch(e) { toast(e.message); }
      })();
    });
  }
  function ptEditSheet(t){
    const g = groupOf(t.group_id), x = ptX(t.group_id); if (!g || !x || t._tmp) return;
    const owner = isOwner(g), me = myId(), ms = (S.members[g.id] || []).filter(m => m.user_id === me || !S.blocked.has(m.user_id));
    const canRe = GTL.canReassign(t, me, owner), canDel = GTL.canDeleteTask(t, me, owner), cur = ms.some(m => m.user_id === t.assignee_id) ? t.assignee_id : "";
    const whoName = cur ? ptWho(g.id, cur) : "someone";
    openSheet(`<form class="sheet">${head("Edit Task")}<div class="sheet-body">${REQ_NOTE}
      <label class="f"><span class="lh">Task ${REQ}</span><input type="text" name="title" required maxlength="${GTL.LIM.title}" autofocus value="${esc(t.title)}"></label>
      <div class="two"><label class="f"><span class="lh">Assigned To</span><select name="who"${canRe ? "" : " disabled"}><option value="">Unassigned</option>${ptMemberOrder(ms, me).map(m => `<option value="${esc(m.user_id)}"${m.user_id === cur ? " selected" : ""}>${esc(m.user_id === me ? "Me" : m.display_name || "Member")}</option>`).join("")}</select></label>
        <label class="f"><span class="lh">Due Date <span class="hint">optional</span></span><input type="date" name="due" value="${esc(t.due_at || "")}"></label></div>
      ${canRe ? "" : `<p class="mini" style="margin:-6px 0 0">Only ${esc(whoName)} or the group owner can change who this is assigned to.</p>`}
      <div class="two"><label class="f"><span class="lh">Status</span><select name="status">${PT_STATUS.map(([v, l]) => `<option value="${v}"${t.status === v ? " selected" : ""}>${l}</option>`).join("")}</select></label>
        <label class="f"><span class="lh">Priority</span><select name="priority">${PT_PRIO.map(([v, l]) => `<option value="${v}"${(t.priority || "") === v ? " selected" : ""}>${l}</option>`).join("")}</select></label></div>
      ${typeof gxReviewerField === "function" ? gxReviewerField(g, t) : ""}
      <label class="f"><span class="lh">Notes <span class="hint">optional, up to ${GTL.LIM.notes} characters</span></span><textarea name="notes" rows="3" maxlength="${GTL.LIM.notes}" placeholder="What done looks like, links, who to ask">${esc(t.notes || "")}</textarea></label>
      <div class="pt-sheet-acts">${!cur && t.status !== "done" && canRe ? `<button type="button" class="btn primary" data-act="grp-pt-claim-sheet">Claim This</button>` : ""}<button type="button" class="btn" data-act="grp-pt-move" data-id="${esc(t.id)}" data-dir="-1">Move Up</button><button type="button" class="btn" data-act="grp-pt-move" data-id="${esc(t.id)}" data-dir="1">Move Down</button></div>
      <p class="mini" style="margin:0">Added by ${esc(t.created_by ? ptWho(g.id, t.created_by) : "a former member")} ${esc(ago(t.created_at, 1))}${t.updated_by && ts(t.updated_at) - ts(t.created_at) > 2000 ? ` · Last changed ${esc(ago(t.updated_at, 1))} by ${esc(ptWho(g.id, t.updated_by))}` : ""}${t.status === "done" && t.completed_by ? ` · Done by ${esc(ptWho(g.id, t.completed_by))}` : ""}</p></div>
      <div class="sheet-foot">${canDel ? `<button type="button" class="btn danger" data-act="grp-pt-del" data-id="${esc(t.id)}">Delete</button>` : ""}<span class="spacer"></span><button type="button" class="btn" data-act="close">Cancel</button><button type="button" class="btn primary" data-submit>Save</button></div></form>`, fd => {
      const title = GTL.clamp(fd.get("title"), GTL.LIM.title); if (!title) return false;
      const patch = {}, due = String(fd.get("due") || ""), notes = String(fd.get("notes") || "").trim().slice(0, GTL.LIM.notes), st = String(fd.get("status") || t.status), pr = String(fd.get("priority") || "");
      if (title !== t.title) patch.title = title;
      if (notes !== (t.notes || "")) patch.notes = notes;
      if (PT_STATUS.some(s => s[0] === st) && st !== t.status) patch.status = st;
      if ((due || null) !== (t.due_at || null) && (!due || GTL.isDay(due))) patch.due_at = due || null;
      if (pr !== (t.priority || "") && PT_PRIO.some(p => p[0] === pr)) patch.priority = pr || null;
      if (canRe && fd.has("who")) { const w = String(fd.get("who") || ""); if ((w || null) !== (t.assignee_id || null) && (!w || ms.some(m => m.user_id === w))) patch.assignee_id = w || null; }
      if (fd.has("reviewer")) { const rv = String(fd.get("reviewer") || ""); if ((rv || null) !== (t.reviewer_id || null) && (!rv || ms.some(m => m.user_id === rv))) patch.reviewer_id = rv || null; }
      if (Object.keys(patch).length) ptMutate(g.id, t.id, patch);
    });
  }

  /* Actions and forms */
  hook("act", (act, el, id) => {
    if (!act.startsWith("grp-pt-")) return false;
    const gid = (el && el.dataset && el.dataset.g) || ui.grp, g = groupOf(ui.grp), x = g ? ptX(g.id) : null;
    switch (act) {
      case "grp-pt-view": if (x) { x.view = el.dataset.v === "board" ? "board" : "list"; ptRefresh(g.id); } return true;
      case "grp-pt-status": { const t = x && x.tasks.find(k => k.id === id); if (t && !t._tmp && PT_STATUS.some(k => k[0] === el.dataset.s)) ptMutate(g.id, id, {status: el.dataset.s}); return true; }
      case "grp-pt-plan": if (g && isProj(g)) planSheet(g); return true;
      case "grp-pt-plan-ai": if (dlg.open) dlg.close(); setTimeout(() => aiSetupSheet(true, {feature: "Start From a Plan", alt: {text: "add the project's tasks one at a time.", label: "Add a Task", act: "grp-pt-new"}}), 40); return true;
      case "grp-pt-new": if (g && isProj(g)) ptAddSheet(g); return true;
      case "grp-pt-retry": if (g) { ptInit(g.id).err = ""; loadPT(g.id); ptRefresh(g.id); } return true;
      case "grp-pt-list": if (x) { x.list = id; x.filter = "all"; ptRefresh(g.id); } return true;
      case "grp-pt-arch": if (x) { x.arch = !x.arch; x.list = GTL.nextListId(x.lists, x.list, x.arch); ptRefresh(g.id); } return true;
      case "grp-pt-filter": if (x) { x.filter = PT_FILTERS.some(f => f[0] === el.dataset.f) ? el.dataset.f : "all"; ptRefresh(g.id); } return true;
      case "grp-pt-list-new": if (g && x) ptListSheet(g, null); return true;
      case "grp-pt-list-edit": { const l = x && x.lists.find(k => k.id === id); if (l) ptListSheet(g, l); return true; }
      case "grp-pt-list-arch": { const l = x && x.lists.find(k => k.id === id); if (!l) return true;
        if (l.archived && !GTL.canAddList(x.lists)) { toast(`A group can keep ${GTL.LIM.lists} active task lists. Archive another one first.`); return true; }
        if (dlg.open) dlg.close();
        const was = l.archived; l.archived = !was; x.list = GTL.nextListId(x.lists, was ? l.id : x.list, x.arch); deriveMineFor(g.id); ptRefresh(g.id);
        api.ptUpdList(l.id, {archived: !was}).then(() => toast(was ? `Restored ${l.title}` : `Archived ${l.title}`)).catch(e => { l.archived = was; deriveMineFor(g.id); ptRefresh(g.id); toast(e.message); });
        return true; }
      case "grp-pt-list-del": { const l = x && x.lists.find(k => k.id === id); if (!l) return true;
        if (dlg.open) dlg.close();
        confirmSheet(`Delete ${l.title}?`, "The list and every task on it are deleted for the whole group. Archive it instead to keep them.", "Delete List", async () => {
          try { await api.ptDelList(l.id); x.lists = x.lists.filter(k => k.id !== l.id); x.tasks = x.tasks.filter(k => k.list_id !== l.id); x.list = GTL.nextListId(x.lists, x.list, x.arch); deriveMineFor(g.id); ptRefresh(g.id); toast(`Deleted ${l.title}`); }
          catch(e) { toast(e.message); } });
        return true; }
      case "grp-pt-done": { const t = ptTaskOf(id); ptToggle(id, t ? t.group_id : gid); return true; }
      case "grp-pt-claim": { const t = ptTaskOf(id); if (t) ptMutate(t.group_id, id, {assignee_id: myId()}); return true; }
      case "grp-pt-claim-sheet": { const f = el.closest("form"), w = f && f.querySelector('select[name="who"]'), go = f && f.querySelector("[data-submit]"); if (w && go) { w.value = myId(); go.click(); } return true; }
      case "grp-pt-bfilter": if (x) { x.bf = PT_BFILTERS.some(f => f[0] === el.dataset.f) ? el.dataset.f : "all"; ptRefresh(g.id); } return true;
      case "grp-pt-claim-one": { if (!g || !x) return true; const live = new Set(x.lists.filter(l => !l.archived).map(l => l.id));
        const t = x.tasks.filter(k => live.has(k.list_id) && !k.deleted && !k._tmp && k.status !== "done" && !k.assignee_id).sort((a, b) => String(a.due_at || "9999").localeCompare(String(b.due_at || "9999")) || (a.position - b.position))[0];
        showTab(g, "tasks"); if (t) ptEditSheet(t); return true; }
      case "grp-pt-edit": { const t = ptTaskOf(id); if (t) ptEditSheet(t); return true; }
      case "grp-pt-move": { const t = ptTaskOf(id); if (t) ptMove(t.group_id, id, Number(el.dataset.dir) < 0 ? -1 : 1); return true; }
      case "grp-pt-del": { const t = ptTaskOf(id); if (!t) return true;
        if (dlg.open) dlg.close();
        confirmSheet("Delete This Task?", `${t.title} is removed for the whole group.`, "Delete", async () => {
          const xx = ptX(t.group_id); if (!xx) return; const i = xx.tasks.findIndex(k => k.id === id), snap = xx.tasks[i];
          if (i < 0) { loadPT(t.group_id); return; }   // someone else deleted it while this was asking
          xx.tasks.splice(i, 1); deriveMineFor(t.group_id); ptRefresh(t.group_id);
          if (offNow() || outWaits(id)) { outAdd({k: "ptDel", gid: t.group_id, task: id, title: t.title}); ptRefresh(t.group_id); toast(isTmp(id) ? "Task deleted" : `Task deleted. ${OUT_PEND}.`); return; }
          try { await api.ptDel(id); toast("Task deleted"); } catch(e) { if (netErr(e)) { goOffline(); outAdd({k: "ptDel", gid: t.group_id, task: id, title: t.title}); if (ui.tab === "groups") render(); return; } xx.tasks.splice(Math.min(i, xx.tasks.length), 0, snap); deriveMineFor(t.group_id); ptRefresh(t.group_id); toast(e.message); } });
        return true; }
      case "grp-pt-open": { const r = mineRows().find(k => k.id === id) || {gid: el.dataset.g, listId: el.dataset.l}; if (r.gid) openGroupTask(r); return true; }
    }
    return false;
  });
  // The add row of a study group's task list
  document.addEventListener("submit", e => {
    const f = e.target; if (!f || f.id !== "grpPTAdd") return;
    e.preventDefault();
    const fd = new FormData(f), gid = f.dataset.gid, title = String(fd.get("title") || "");
    if (!title.trim()) { const i = $("#ptTitle"); if (i) i.focus(); return; }
    ptAddTask(gid, f.dataset.list, title, String(fd.get("who") || ""), String(fd.get("due") || "")).then(ok => { if (ok) { const i = $("#ptTitle"); if (i) i.focus(); } });
  });
  // What is typed there is kept, so a live update that redraws the list doesn't lose it
  document.addEventListener("input", e => {
    const t = e.target; if (!t || !ui.grp || !["ptTitle", "ptWho", "ptDue"].includes(t.id)) return;
    const x = ptInit(ui.grp); x.draft = Object.assign({title: "", who: "", due: ""}, x.draft, {[t.id === "ptTitle" ? "title" : t.id === "ptWho" ? "who" : "due"]: t.value});
  });
  /* Drag a card on the project board to another column (mouse, pen or a long press on touch) */
  let kbDrag = null;
  const kbSuppress = e => { if (kbDrag && kbDrag.justDragged) { e.stopPropagation(); e.preventDefault(); } };
  document.addEventListener("click", kbSuppress, true);
  document.addEventListener("pointerdown", e => {
    if (kbDrag || (e.pointerType === "mouse" && e.button !== 0)) return;
    const c = e.target.closest && e.target.closest("#grpPT .kb-card"); if (!c || c.classList.contains("is-saving")) return;
    kbDrag = {el: c, id: c.dataset.id, from: c.dataset.kb, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, pid: e.pointerId, touch: e.pointerType !== "mouse", started: false};
    if (kbDrag.touch) kbDrag.timer = setTimeout(() => { if (kbDrag && !kbDrag.started) kbStart(); }, 320);
  });
  function kbStart(){
    const d = kbDrag; if (!d) return;
    if (!d.el.isConnected) { const again = d.id && $(`#grpPT .kb-card[data-id="${CSS.escape(d.id)}"]`); if (again) d.el = again; }
    if (!d.el.isConnected || d.el.getBoundingClientRect().width < 20) { clearTimeout(d.timer); kbDrag = null; return; }
    d.started = true;
    sbHaptic("lift");
    const r = liftBox(d.el), gh = d.el.cloneNode(true);
    d.dx = d.x - r.left; d.dy = d.y - r.top; d.gl = r.left; d.gt = r.top;
    liftLook(d.el, gh);   // (as on the Task Board: outside its board a copy would lose the board's look)
    gh.className += " kb-ghost"; gh.removeAttribute("data-id"); gh.setAttribute("aria-hidden", "true"); gh.style.width = r.width + "px"; gh.style.height = r.height + "px"; gh.style.minWidth = r.width + "px"; gh.style.boxSizing = "border-box"; gh.style.left = r.left + "px"; gh.style.top = r.top + "px";
    document.body.appendChild(gh); d.ghost = gh;
    // as on the Task Board: the card leaves a gap where it will land, which moves as it's carried and the other cards make room
    const ph = document.createElement("li"); ph.className = "kb-ph sm-skip"; ph.setAttribute("aria-hidden", "true"); ph.style.height = r.height + "px"; ph.style.marginTop = r.mt; ph.style.marginBottom = r.mb;
    d.el.after(ph); d.el.classList.add("kb-lifted"); d.ph = ph; d.hCol = d.el.closest(".kb-col");
    const kb = d.el.closest(".kb"); if (kb) kb.classList.add("kb-dragging");
    kbTick();
  }
  function kbCol(x, y){ const u = document.elementFromPoint(x, y), c = u && u.closest && u.closest("#grpPT .kb-col"); return c || null; }
  function kbTick(){
    const d = kbDrag; if (!d || !d.started) return;
    d.ghost.style.translate = (d.x - d.dx - d.gl) + "px " + (d.y - d.dy - d.gt) + "px";
    const c = kbCol(d.x, d.y);
    $$("#grpPT .kb-col.over").forEach(k => { if (k !== c) k.classList.remove("over"); });
    if (c) { c.classList.add("over"); if (d.hCol && d.hCol !== c) sbHaptic("tick"); d.hCol = c; kbPlace(d, c); }
    kbEdge(d, c);
    d.raf = requestAnimationFrame(kbTick);
  }
  // On a phone the columns are a sideways pager, like the main Task Board: hovering a card over the column peeking
  // in beside the one in view (or holding it at the edge) glides the board over a column, then on if still held there
  function kbEdge(d, c){
    const b = d.el.closest(".kb"); if (!b || b.scrollWidth <= b.clientWidth + 2 || getComputedStyle(b).display !== "flex") return;
    const r = b.getBoundingClientRect(), at = b._goTo != null && Math.abs(b.scrollLeft - b._goTo) > 2 ? b._goTo : b.scrollLeft;
    let dir = d.x < r.left + 56 ? -1 : d.x > r.right - 56 ? 1 : 0;
    const cx = c && b.contains(c) ? boardColX(b, c) : null; if (cx != null && Math.abs(cx - at) > 30) dir = cx > at ? 1 : -1;
    if (!dir) { d.edgeDir = 0; return; }
    const now = performance.now();
    if (d.edgeDir !== dir) { d.edgeDir = dir; d.edgeAt = now; d.edgeN = 0; return; }
    if (now - d.edgeAt < (d.edgeN ? 700 : 260)) return;
    const xs = [...b.querySelectorAll(":scope > .kb-col")].map(k => boardColX(b, k)).filter((v, i, a) => a.indexOf(v) === i).sort((x, y) => x - y);
    let i = 0; xs.forEach((v, k) => { if (Math.abs(v - at) < Math.abs(xs[i] - at)) i = k; });
    const j = Math.max(0, Math.min(xs.length - 1, i + dir)); d.edgeAt = now;
    if (j !== i) { b._goTo = xs[j]; boardGo(b, xs[j]); d.edgeN++; }
  }
  /* Motion, the same as the Task Board's (01-events.js bfPlay, bfLanded): cards that change places slide there, and on a drop the
     card glides from the finger into its slot */
  const KB_EASE = "cubic-bezier(.2,.8,.2,1)";
  const kbStill = () => (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) || (window.SBMotion && SBMotion.noParticles && SBMotion.noParticles());
  const kbCards = () => [...document.querySelectorAll("#grpPT .kb-card[data-id]:not(.kb-lifted)")];
  function kbRects(){ const m = new Map(); if (kbStill()) return m; kbCards().forEach(c => { const r = c.getBoundingClientRect(); if (r.width) m.set(c.dataset.id, r); }); return m; }
  function kbSlide(before, skip){
    if (!before.size) return;
    kbCards().forEach(c => {
      const a = before.get(c.dataset.id); if (!a || c.dataset.id === skip || !c.animate) return;
      const b = c.getBoundingClientRect(); if (!b.width) return;
      const dx = a.left - b.left, dy = a.top - b.top; if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return;
      c.animate([{transform: `translate(${dx}px,${dy}px)`}, {transform: "none"}], {duration: 260, easing: KB_EASE});
    });
  }
  // The column's own order (GTL.order) decides where a card goes, so the gap opens where the card will really land
  const kbTo = (d, col) => col === "doing" ? (d.from === "doing" || d.from === "review" ? d.from : "doing") : col;
  function kbPlace(d, c){
    const x = ptX(ui.grp), list = c.querySelector("ul"); if (!x || !list || !d.ph) return;
    const col = c.dataset.kbcol, moved = x.tasks.map(t => t.id === d.id ? Object.assign({}, t, {status: kbTo(d, col)}) : t);
    const order = (GK.board(moved)[col] || []).map(t => t.id), at = order.indexOf(d.id); if (at < 0) return;
    const others = [...list.querySelectorAll(":scope > .kb-card[data-id]")].filter(n => n !== d.el), before = others[at] || null;
    const next = n => { let m = n.nextElementSibling; while (m && m === d.el) m = m.nextElementSibling; return m; };
    if (d.ph.parentNode === list && (before ? next(d.ph) === before : !next(d.ph) || !next(d.ph).matches(".kb-card[data-id]"))) return;
    const was = kbRects();
    if (before) list.insertBefore(d.ph, before); else list.appendChild(d.ph);
    list.querySelectorAll(":scope > .kb-none").forEach(n => { n.hidden = true; });
    if (d.lastList && d.lastList !== list && !d.lastList.querySelector(".kb-card[data-id]:not(.kb-lifted)")) d.lastList.querySelectorAll(":scope > .kb-none").forEach(n => { n.hidden = false; });
    d.lastList = list;
    kbSlide(was);
    if (d.ph.animate && was.size) d.ph.animate([{opacity: 0, transform: "scaleY(.6)"}, {opacity: 1, transform: "none"}], {duration: 180, easing: KB_EASE});
  }
  function kbLand(id, ghost, before){
    const gr = ghost && ghost.isConnected ? ghost.getBoundingClientRect() : null;
    kbSlide(before, id);
    if (ghost) ghost.remove();
    const el = document.querySelector(`#grpPT .kb-card[data-id="${CSS.escape(id)}"]`);
    if (!el || !gr || !el.animate || kbStill()) return;
    const f = el.getBoundingClientRect(); if (!f.width) return;
    const dx = gr.left + gr.width / 2 - (f.left + f.width / 2), dy = gr.top + gr.height / 2 - (f.top + f.height / 2);
    el.style.zIndex = 5; el.style.position = el.style.position || "relative";
    const a = el.animate([{transform: `translate(${dx}px,${dy}px) rotate(2deg) scale(1.03)`, boxShadow: "0 14px 30px rgba(0,0,0,.28)"}, {transform: "none", boxShadow: getComputedStyle(el).boxShadow}],
      {duration: Math.round(Math.min(420, 220 + Math.hypot(dx, dy) * 0.35)), easing: "cubic-bezier(.22,.9,.25,1)"});
    a.onfinish = a.oncancel = () => { el.style.zIndex = ""; if (el.style.position === "relative") el.style.position = ""; };
  }
  function kbEnd(ok){
    const d = kbDrag; if (!d) return; clearTimeout(d.timer); cancelAnimationFrame(d.raf);
    if (!d.started) { kbDrag = null; return; }
    // it lands where its gap is (as on the Task Board), so a drop between columns or just past one still goes where it showed
    const c = ok ? ((d.ph && d.ph.closest("#grpPT .kb-col")) || kbCol(d.x, d.y)) : null, col = c ? c.dataset.kbcol : "", to = col ? kbTo(d, col) : "";
    if (ok) sbHaptic("drop", {force: true});
    const before = kbRects();
    if (d.ph) d.ph.remove(); d.el.classList.remove("kb-lifted");
    if (d.lastList) d.lastList.querySelectorAll(":scope > .kb-none").forEach(n => { n.hidden = false; });
    $$("#grpPT .kb-col.over").forEach(k => k.classList.remove("over")); const kb = d.el.closest(".kb"); if (kb) kb.classList.remove("kb-dragging");
    d.justDragged = true; kbDrag = d; setTimeout(() => { if (kbDrag === d) kbDrag = null; }, 350);
    d.started = false;
    const g = groupOf(ui.grp);
    // the board redraws at once (ptMutate, then swapPT), then the card glides from where it was let go into its new slot
    if (g && to && to !== d.from && PT_STATUS.some(k => k[0] === to)) ptMutate(g.id, d.id, {status: to});
    else if (g && d.dirty) ptRefresh(g.id);
    kbLand(d.id, d.ghost, before);
  }
  document.addEventListener("pointermove", e => {
    const d = kbDrag; if (!d || d.justDragged || e.pointerId !== d.pid) return;
    d.x = e.clientX; d.y = e.clientY;
    if (!d.started) {
      const m = Math.hypot(d.x - d.x0, d.y - d.y0);
      if (d.touch) { if (m > 10) { clearTimeout(d.timer); kbDrag = null; if (d.dirty) { const g = groupOf(ui.grp); if (g) ptRefresh(g.id); } } }
      else if (m > 5) kbStart();
      return;
    }
    e.preventDefault();
  }, {passive: false});
  document.addEventListener("pointerup", e => { const d = kbDrag; if (!d || d.justDragged || e.pointerId !== d.pid) return; if (d.started) kbEnd(true); else { clearTimeout(d.timer); kbDrag = null; if (d.dirty) { const g = groupOf(ui.grp); if (g) ptRefresh(g.id); } } });
  document.addEventListener("pointercancel", e => { const d = kbDrag; if (!d || d.justDragged || e.pointerId !== d.pid) return; if (d.started) kbEnd(d.touch); else { clearTimeout(d.timer); kbDrag = null; if (d.dirty) { const g = groupOf(ui.grp); if (g) ptRefresh(g.id); } } });
  document.addEventListener("touchmove", e => { if (kbDrag && kbDrag.started) e.preventDefault(); }, {passive: false});
  document.addEventListener("contextmenu", e => { if (kbDrag && kbDrag.started) e.preventDefault(); });
  window.addEventListener("keydown", e => { if (e.key === "Escape" && kbDrag && kbDrag.started) kbEnd(false); });
  // The planner reads group tasks through this (documented above)
  window.SBGROUPTASKS = {
    version: 1,
    mine: opts => mineRows(opts).map(r => Object.assign({}, r)),
    boardRows: status => { const o = readOrders(); return mineRows({all: true}).filter(r => !status || (r.status || "todo") === status).map(r => Object.assign({}, r, {status: r.status || "todo"}, typeof o[r.id] === "number" ? {order: o[r.id]} : {})); },
    setOrders: map => { const o = readOrders(); Object.assign(o, map); const live = new Set(mineRows({all: true}).map(r => r.id)); Object.keys(o).forEach(k => { if (!live.has(k)) delete o[k]; }); try { localStorage.setItem(ORDK(), JSON.stringify(o)); } catch(e) {} },
    setStatus: (id, status) => setMineStatus(id, status),
    count: () => mineRows().length,
    dueThisWeek: () => GTL.weekDue(mineRows(), todayISO()),
    complete: id => { const r = mineRows().find(k => k.id === id); return r ? ptToggle(id, r.gid) : Promise.resolve(); },
    open: id => { const r = mineRows().find(k => k.id === id); if (r) openGroupTask(r); }
  };
  hook("render", tab => {
    if (tab !== "board") return;
    mineRows(); decorateBoard();
    if (online() && Date.now() - S.mineAt > 300000) loadMine();
  });

  const blkKey = () => "sb:blocked:" + myId();
  const localBlocks = () => { try { const a = JSON.parse(localStorage.getItem(blkKey()) || "[]"); return Array.isArray(a) ? a.filter(x => typeof x === "string") : []; } catch(e) { return []; } };
  const saveBlocks = () => { try { localStorage.setItem(blkKey(), JSON.stringify([...S.blocked].slice(0, 500))); } catch(e) {} };
  async function loadBlocks(){
    if (S.blocksFor === myId()) return;
    S.blocksFor = myId(); S.blocked = new Set(localBlocks());
    try { (await api.blocks() || []).forEach(r => { if (r && r.blocked_id) S.blocked.add(r.blocked_id); }); saveBlocks(); } catch(e) { }
  }
  const dropBlocked = gid => { S.msgs[gid] = (S.msgs[gid] || []).filter(x => !S.blocked.has(x.user_id)); S.items[gid] = (S.items[gid] || []).filter(x => !S.blocked.has(x.user_id)); };
  async function blockUser(id, name){
    if (!id || id === myId()) return;
    S.blocked.add(id); saveBlocks();
    Object.keys(S.msgs).concat(Object.keys(S.items)).forEach(gid => dropBlocked(gid));
    try { await api.block(id); } catch(e) { if (!(e && (e.setup || /duplicate|23505/i.test(String(e.message))))) { } }
    if (ui.grp) patch(ui.grp);
  }
  // blocked or unblocked in Friends: what groups hide follows
  function setBlocked(id, on){
    if (S.blocksFor !== myId()) S.blocked = new Set(localBlocks());   // (groups haven't loaded yet: loadBlocks reads the rest then)
    if (on) S.blocked.add(id); else S.blocked.delete(id);
    saveBlocks();
    if (ui.grp) loadGroup(ui.grp);
  }
  async function unblockUser(id){
    S.blocked.delete(id); saveBlocks();
    try { await api.unblock(id); } catch(e) {}
    if (ui.grp) loadGroup(ui.grp);
  }
  const REPORT_REASONS = [["harassment", "Harassment or bullying"], ["hate", "Hate or discrimination"], ["sexual", "Sexual or inappropriate content"], ["threat", "Threats, violence or self-harm"], ["spam", "Spam or scams"], ["privacy", "Private information about someone"], ["copyright", "Copies someone else's work (copyright)"], ["other", "Something else"]];
  // Report (and block) sits in a small "..." menu, not among a row's main actions (it's rarely needed)
  const repMenu = (kind, id, about) => `<details class="grp-more g2-mm grp-rep"><summary class="g2-dots" aria-label="More for ${esc(about)}">⋯</summary><div class="grp-menu"><button class="btn" data-act="grp-report" data-kind="${kind}" data-id="${esc(id)}">Report or Block</button></div></details>`;
  const repBtn = it => repMenu("item", it.id, str(it.title, 60));
  // info (a group whiteboard, from 99-whiteboard-share.js): {who, name, excerpt}. A board is drawn on by many people, so
  // whoever started it may be you; then nobody in particular is reported and there's no one to block.
  function reportSheet(g, kind, id, info){
    let who = "", name = "", excerpt = "", targetId = id;
    if (kind === "board") { if (!info) return; who = info.who && info.who !== myId() ? info.who : ""; name = info.name || ""; excerpt = str(info.excerpt, 500); }
    else if (kind === "message") { const m = (S.msgs[g.id] || []).find(x => x.id === id); if (!m) return; who = m.user_id; name = m.author_name; excerpt = str(m.body, 500); }
    else if (kind === "item") { const it = (S.items[g.id] || []).find(x => x.id === id); if (!it) return; who = it.user_id; name = it.author_name; excerpt = str(`${it.kind}: ${it.title}`, 500); }
    else { const m = (S.members[g.id] || []).find(x => x.user_id === id); if (!m) return; who = m.user_id; name = m.display_name; targetId = m.user_id; }
    if (kind !== "board" && (!who || who === myId())) return;
    const label = name || "this member";
    openSheet(`<form class="sheet grp-report">${head("Report " + (kind === "message" ? "Message" : kind === "item" ? "Shared Item" : kind === "board" ? "Whiteboard" : "Member"))}
      <div class="sheet-body">
        <p style="margin:0">Reports go privately to the people who run Studyboard, not to the group. We review them and remove content that breaks the rules. Someone who breaks them can be removed from study groups: they lose access to groups and group projects, and the rest of their Studyboard stays as it is.${excerpt ? ` <span class="mini">Reporting: “${esc(excerpt.slice(0, 120))}${excerpt.length > 120 ? "…" : ""}” from ${esc(label)}.</span>` : ` <span class="mini">Reporting ${esc(label)}.</span>`}</p>
        <fieldset><legend>What's wrong?</legend>${REPORT_REASONS.map(([k, t], i) => `<label class="mi-check"><input type="radio" name="reason" value="${k}" ${i === 0 ? "checked" : ""}> ${esc(t)}</label>`).join("")}</fieldset>
        <label class="f"><span class="lh">Details <span class="hint">Optional</span></span><textarea name="details" rows="3" maxlength="500" placeholder="Anything that helps us understand"></textarea></label>
        ${who ? `<label class="mi-check"><input type="checkbox" name="block" checked> Also block ${esc(label)} (you won't see what they post or share)</label>` : ""}
        <p class="mini" style="margin:0">Your own work copied? You can also send a formal copyright notice: see Copyright complaints in the Terms.</p>
        <p class="status-msg" id="grpRepMsg" aria-live="polite" style="margin:0"></p>
      </div>
      <div class="sheet-foot"><span class="spacer"></span><button type="button" class="btn" data-act="close">Cancel</button><button type="button" class="btn primary" data-submit>Send Report</button></div></form>`, fd => {
      const reason = REPORT_REASONS.some(r => r[0] === fd.get("reason")) ? fd.get("reason") : "other", details = str(fd.get("details"), 500).trim(), alsoBlock = !!fd.get("block");
      (async () => {
        const msg = $("#grpRepMsg"), go = $("[data-submit]", dlg); if (go) go.disabled = true;
        try {
          const row = {group_id: g.id, target_kind: kind, target_id: String(targetId), reported_user_id: who || null, reason, details: details || null, excerpt: excerpt || null};
          // a server without the copyright reason yet (supabase-moderation.sql) takes it as Something else, marked in the details
          try { await api.fileReport(row); }
          catch (e1) { if (reason !== "copyright" || !/check constraint|group_reports_limits/i.test(String(e1 && e1.message))) throw e1; await api.fileReport(Object.assign(row, {reason: "other", details: ("[copyright] " + (details || "")).slice(0, 500)})); }
          if (alsoBlock) await blockUser(who, name);
          if (dlg.open) dlg.close();
          toast(alsoBlock ? `Report sent and ${label} is blocked. Thank you.` : "Report sent. Thank you.");
        } catch(e) {
          if (go) go.disabled = false;
          if (msg) msg.textContent = e.setup ? "Reporting isn't switched on for this server yet. Use Settings, Report a Bug or Send Feedback to tell us instead." : e.message;
          if (e.setup && alsoBlock) { await blockUser(who, name); if (msg) msg.textContent += ` ${label} is blocked on this device.`; }
        }
      })();
      return false;
    });
  }

  /* Messages: reactions and pins */
  function pinsHtml(g){
    const all = S.msgs[g.id] || [], have = new Set(all.map(m => m.id));
    const list = all.concat((S.pins[g.id] || []).filter(m => !have.has(m.id))).filter(m => m.pinned && !S.blocked.has(m.user_id));
    if (!list.length) return `<div id="grpPins"></div>`;
    return `<ul class="grp-pins" id="grpPins" aria-label="Pinned messages">${list.map(m => `<li>${I_PIN}<div><span class="mini">Pinned · ${esc(m.user_id === myId() ? "You" : m.author_name || "Member")}</span><p>${esc(str(m.body, 300))}</p></div>${canPin(g, m) ? `<button class="link-btn" data-act="grp-pin" data-id="${esc(m.id)}">Unpin</button>` : ""}</li>`).join("")}</ul>`;
  }
  // The messages before the ones shown, a part at a time (Pro groups keep their whole history)
  const olderHtml = g => `<div id="grpMsgMore" style="margin-top:10px;text-align:center"${S.msgMore[g.id] ? "" : " hidden"}><button type="button" class="btn small" data-act="grp-msg-older" data-id="${esc(g.id)}">Show Older Messages</button></div>`;
  function msgsHtml(g){
    const owner = isOwner(g), ext = extOf(g.id), all = S.msgs[g.id], list = all && all.filter(m => !S.blocked.has(m.user_id));
    if (!list) return loadingLine(g.id);
    if (!list.length) return `<p class="grp-none">No messages yet. Say hi, or plan your next ${isProj(g) ? "meeting" : "study session"}.</p>`;
    const by = {}; if (ext) ext.reactions.forEach(r => { (by[r.message_id] = by[r.message_id] || []).push(r); });
    return list.map(m => { const mine = m.user_id === myId(), rs = by[m.id] || [], out = !!m._out;
      const chips = REACTS.map(([k, e, label]) => { const who = rs.filter(r => r.kind === k); if (!who.length) return ""; const on = who.some(r => r.user_id === myId()), pend = outPend(g.id, o => o.k === "react" && o.msg === m.id && o.kind === k);
        return `<button class="grp-react${on ? " on" : ""}${pend ? " is-pending" : ""}" data-act="grp-react" data-id="${esc(m.id)}" data-k="${k}" aria-pressed="${on}" title="${esc(label + ": " + who.map(r => r.user_id === myId() ? "You" : mName(g.id, r.user_id)).join(", ") + (pend ? ". " + OUT_PEND : ""))}"><span aria-hidden="true">${e}</span>${who.length}</button>`; }).join("");
      const picker = ext && S.pick === m.id ? `<span class="grp-picker">${REACTS.map(([k, e, label]) => `<button type="button" class="grp-react" data-act="grp-react" data-id="${esc(m.id)}" data-k="${k}" aria-label="${esc(label)}">${e}</button>`).join("")}</span>` : "";
      return `<li class="grp-msg${mine ? " mine" : ""}${m.pinned ? " pinned" : ""}${out ? " is-pending" : ""}">${av(m.author_name, m.user_id)}<div class="grp-msg-main"><div class="grp-msg-top"><b>${esc(mine ? "You" : m.author_name || "Member")}</b>${out ? `<span class="mini grp-pend">${OUT_PEND}</span>` : `<span class="mini" title="${esc(new Date(m.created_at).toLocaleString())}">${esc(ago(m.created_at))}</span>`}${m.pinned ? `<span class="pill">Pinned</span>` : ""}${mine ? "" : repMenu("message", m.id, "message from " + (m.author_name || "member"))}</div><p>${esc(m.body)}</p>
        ${ext && !out ? `<div class="grp-msg-acts">${chips}${picker || `<button class="grp-react add" data-act="grp-react-open" data-id="${esc(m.id)}" aria-label="Add a reaction">+</button>`}${canPin(g, m) ? `<button class="link-btn" data-act="grp-pin" data-id="${esc(m.id)}">${m.pinned ? "Unpin" : "Pin"}</button>` : ""}</div>` : ""}</div>${mine || owner ? `<button class="x-btn" data-act="grp-msg-del" data-id="${esc(m.id)}" aria-label="Delete message">${CLOSE}</button>` : ""}</li>`; }).join("");
  }
  // A group's member cap and message history follow the GROUP's Pro status (plans_group_is_pro on the server), not your plan.
  // For the owner: "" (no note), "assign" (you can make it a Pro group), "full" (all your Pro groups used) or "upgrade" (Go Pro)
  function freeGrpKind(g){
    if (!g || !isOwner(g) || typeof PLAN === "undefined" || !PLAN || !PLAN.paywall()) return "";
    let known = false, on = false, mine = false, room = true;
    try { known = !S.gproErr && !!S.gpro[g.id]; on = gxOn(g); mine = meGroupPro(); room = gxMine() < GX_MAX; } catch(e) { mine = PLAN.groupsPro ? PLAN.groupsPro() : PLAN.isPro(); }
    // Until the group's status loads, go by your plan as before
    if (known ? on : mine) return "";
    return mine ? (room ? "assign" : "full") : "upgrade";
  }
  const freeGrpLim = k => (PLAN.freeLimits ? PLAN.freeLimits() : PLAN.limits())[k];
  // The end of a free-group note: Assign Pro for a Pro owner, Go Pro otherwise
  function freeGrpAct(g, kind, upR, upTail){
    return kind === "assign" ? `<button type="button" class="link-btn" data-act="gx-pro-sheet" data-id="${esc(g.id)}">Assign Pro</button> to keep full history and up to 100 members.`
      : kind === "full" ? "You've assigned Pro to all 5 of your Pro groups."
      : `<button type="button" class="link-btn" data-act="grp-upgrade" data-r="${esc(upR)}">Go Pro</button> ${upTail}`;
  }
  function boardHtml(g){
    const kind = freeGrpKind(g), days = kind ? freeGrpLim("groupMsgDays") : 0;
    // the keyboard shortcut hint only where there's a keyboard (phones and tablets just tap Post)
    const keys = !!(window.matchMedia && matchMedia("(pointer:fine)").matches);
    return `<section class="grp-sec" id="grpBoard"><h3 class="fsec"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5h16v11H9l-5 4z"/></svg>Message Board</h3>
      ${pinsHtml(g)}
      <form class="grp-post" id="grpPost" data-gid="${esc(g.id)}"><textarea id="grpMsgIn" rows="2" maxlength="2000" aria-label="Write a message to the group"${keys ? ` aria-describedby="grpPostHint"` : ""} placeholder="Write to the group…">${esc(S.drafts[g.id] || "")}</textarea><button type="submit" class="btn primary small">Post</button>${keys ? `<span class="mini grp-post-hint" id="grpPostHint">Press ${/Mac|iPhone|iPad|iPod/.test(navigator.platform || navigator.userAgent || "") ? "⌘" : "Ctrl"}+Enter to post</span>` : ""}</form>
      <ul class="grp-msgs" id="grpMsgList" aria-live="polite">${msgsHtml(g)}</ul>
      ${olderHtml(g)}
      ${days ? `<p class="mini" style="margin:8px 0 0">Messages are kept ${days} days in Free groups. ${freeGrpAct(g, kind, "Pro keeps your group's message history for good.", "to keep them all.")}</p>` : ""}</section>`;
  }
  // Pick a colour
  const rgbOf = c => [1, 3, 5].map(i => parseInt(String(c).substr(i, 2), 16));
  const colorNear = (a, b) => { if (!okColor(a) || !okColor(b)) return false; const [r1, g1, b1] = rgbOf(a), [r2, g2, b2] = rgbOf(b), rm = (r1 + r2) / 2;
    return Math.sqrt((2 + rm / 256) * (r1 - r2) ** 2 + 4 * (g1 - g2) ** 2 + (2 + (255 - rm) / 256) * (b1 - b2) ** 2) < 60; };
  function colorSheet(g, first){
    const ms = S.members[g.id] || [], me = ms.find(m => m.user_id === myId()); if (!me) return;
    const others = ms.filter(m => m.user_id !== myId() && okColor(m.color)), pro = (typeof gxOn === "function" && gxOn(g)) || (typeof PLAN !== "undefined" && !!PLAN && PLAN.isPro());
    const nearWho = c => { const m = others.find(o => colorNear(o.color, c)); return m ? m.display_name || "A member" : ""; };
    const taken = new Map(MEMBER_COLORS.map(c => [c, nearWho(c)]).filter(x => x[1]));
    const mine = okColor(me.color) ? String(me.color).toUpperCase() : "", custom = mine && !MEMBER_COLORS.includes(mine);
    openSheet(`<div class="sheet">${head(first ? "Pick Your Color" : "Your Color")}<div class="sheet-body">
      <p style="margin:0">Everywhere in ${esc(g.name)}, your picture, messages, scores and topics${isProj(g) ? ", and your tasks on the board," : ""} show in this color, so everyone can tell who's who at a glance. Each color belongs to one person.</p>
      <div class="mc-grid" role="group" aria-label="Colors">${MEMBER_COLORS.map(c => { const who = taken.get(c), on = mine === c;
        return `<button type="button" class="mc-sw${on ? " on" : ""}" data-mc="${c}" style="--mc:${c}"${who ? ` disabled title="${esc(who)} has this color"` : ""} aria-pressed="${on}" aria-label="${MC_NAMES[c]}${who ? `, ${esc(who)}'s color` : on ? ", your color" : ""}"${who ? "" : ` title="${MC_NAMES[c]}"`}>${who ? esc(initials(who)) : on ? "✓" : ""}</button>`; }).join("")}</div>
      ${pro ? `<div class="mc-any"><span class="mc-any-h"><b>Any Color</b><span class="pro-badge">Pro</span></span>
          <div class="mc-any-row"><input type="color" id="mcAny" value="${esc((mine || "#3E63DD").toLowerCase())}" aria-label="Pick any color"><input type="text" id="mcHex" value="${esc(mine || "#3E63DD")}" maxlength="7" spellcheck="false" autocomplete="off" aria-label="Color code, like #3E63DD"><span class="grp-av mc-prev" id="mcPrev" style="--c:${esc(mine || "#3E63DD")}" aria-hidden="true">${esc(initials(me.display_name || "Me"))}</span><button type="button" class="btn small primary" id="mcUse">Use This Color</button></div>
          <p class="mini mc-msg" id="mcMsg" role="status">${custom ? "You're using your own color." : "Pick any shade. Colors very close to someone else's can't be used."}</p></div>`
        : `<div class="mc-any is-locked" aria-disabled="true"><span class="mc-any-h"><b>Any Color</b><span class="pro-badge">Pro</span></span><p class="mini" style="margin:0">Pick any shade you like with Studyboard Pro (or in a Pro group).</p>
          <div class="mc-peek" aria-hidden="true"><span class="mc-peek-pick"><span class="mc-peek-sv"><i></i></span><span class="mc-peek-hue"><i></i></span></span><span class="mc-peek-hex">#7C4DFF</span><span class="grp-av mc-prev" style="--c:#7C4DFF;color:#fff">${esc(initials(me.display_name || "Me"))}</span></div></div>`}</div>
      <div class="sheet-foot"><span class="spacer"></span><button type="button" class="btn" data-act="close">${first ? "Later" : "Close"}</button></div></div>`);
    const any = dlg.querySelector("#mcAny"), hex = dlg.querySelector("#mcHex"), prev = dlg.querySelector("#mcPrev"), use = dlg.querySelector("#mcUse"), msg = dlg.querySelector("#mcMsg");
    const show = c => { const who = nearWho(c); if (prev) { prev.style.setProperty("--c", c); prev.style.color = inkOn(c); } if (use) use.disabled = !!who || c === mine;
      if (msg) msg.textContent = who ? `Too close to ${who}'s color. Pick another shade.` : c === mine ? "That's your color now." : "Looks good. Use This Color to save it."; };
    if (any) any.addEventListener("input", () => { const c = any.value.toUpperCase(); if (hex) hex.value = c; show(c); });
    const normHex = v => { let c = String(v || "").trim().toUpperCase(); if (c && c[0] !== "#") c = "#" + c; if (/^#[0-9A-F]{3}$/.test(c)) c = "#" + c.slice(1).split("").map(x => x + x).join(""); return c; };
    if (hex) hex.addEventListener("input", () => { const c = normHex(hex.value); if (okColor(c)) { if (any) any.value = c.toLowerCase(); show(c); } else if (use) { use.disabled = true; if (msg) msg.textContent = "Use a color code like #3E63DD."; } });
    if (use) { show(normHex(hex && hex.value) || "#3E63DD"); use.addEventListener("click", () => { const c = normHex(hex && hex.value); if (okColor(c) && !nearWho(c)) pick(use, c); }); }
    dlg.querySelectorAll("[data-mc]").forEach(b => b.addEventListener("click", () => pick(b, b.dataset.mc)));
    async function pick(b, color){
      busyBtn(b, true);
      try { await api.setColor(g.id, color); me.color = color; if (dlg.open) dlg.close(); toast("Color saved"); if (ui.tab === "groups" && ui.grp === g.id) patch(g.id); else render(); }
      catch (e) { busyBtn(b, false); const msg = String(e && e.message || "");
        if (/already has that colou?r|duplicate key|group_members_one_color/i.test(msg)) { toast("Someone just picked that color. Pick another."); loadGroup(g.id); if (dlg.open) dlg.close(); return; }
        toast(/set_member_color|function/i.test(msg) ? "Colors need the latest supabase-groups.sql on your server." : msg); }
    }
  }
  // After joining or making a group project
  function askColorSoon(gid){
    let n = 0;
    const tick = () => { const g = groupOf(gid), me = (S.members[gid] || []).find(m => m.user_id === myId());
      if (g && me) { if (!me.color && !dlg.open) colorSheet(g, true); return; }
      if (++n < 20) setTimeout(tick, 400); };
    setTimeout(tick, 600);
  }
  function membersHtml(g){
    const ms = (S.members[g.id] || []).slice().sort((a, b) => (b.role === "owner") - (a.role === "owner") || String(a.display_name).localeCompare(String(b.display_name)));
    const owner = isOwner(g), ext = extOf(g.id), today = todayISO();
    const mine = ms.find(m => m.user_id === myId());
    return `<section class="grp-sec" id="grpMembers"><h3 class="fsec">${ICON_GROUP}Members${fewIn(g) ? "" : `<span class="n">${ms.length}</span>`}</h3>
      ${mine ? `<div class="mc-me"><span class="mc-dot" style="--mc:${esc(memberHue(g.id, myId()))}" aria-hidden="true"></span><span class="mc-t"><b>Your Color</b></span><button type="button" class="btn small" data-act="grp-color" data-id="${esc(g.id)}">${mine.color ? "Change" : "Pick a Color"}</button></div>` : ""}
      <ul class="grp-members">${ms.map(m => {
        const st = ext ? streakOf(ext, m.user_id) : 0, bd = ext ? badgesFor(g, m.user_id) : [], me2 = m.user_id === myId();
        if (!me2 && S.blocked.has(m.user_id)) return `<li class="blocked">${av(m.display_name, m.user_id)}<span class="nm">${esc(m.display_name || "Member")} <span class="pill">Blocked</span></span><button class="btn small" data-act="grp-unblock" data-id="${esc(m.user_id)}">Unblock</button>${owner ? `<button class="x-btn" data-act="grp-member-del" data-id="${esc(m.user_id)}" aria-label="Remove ${esc(m.display_name)} from the group">${CLOSE}</button>` : ""}</li>`;
        return `<li>${av(m.display_name, m.user_id)}<span class="nm">${esc(m.display_name || "Member")}${m.badge ? gxBadgeIcon(m) : ""}${bd.some(b => b[0] === "champ") ? CHAMP_CROWN : ""}${me2 ? ` <span class="mini">(You)</span>` : ""}${bd.some(b => b[0] !== "champ") || gxBadgeLabel(m) ? `<span class="grp-badges">${gxBadgeLabel(m)}${bd.filter(b => b[0] !== "champ").map(b => `<span class="grp-badge ${b[0]}" title="${esc(b[2])}">${esc(b[1])}</span>`).join("")}</span>` : ""}${st >= 2 && !bd.some(b => b[0] === "streak") ? `<span class="mini">${st}-day streak</span>` : ""}</span>${isProj(g) && roleName(g.id, m.user_id) ? `<span class="pill gk-role">${esc(roleName(g.id, m.user_id))}</span>` : ""}${m.role === "owner" ? `<span class="pill">Owner</span>` : ""}${me2 ? "" : `<details class="grp-more g2-mm"><summary class="g2-dots" aria-label="More for ${esc(m.display_name || "this member")}">⋯</summary><div class="grp-menu"><button class="btn" data-act="grp-report" data-kind="member" data-id="${esc(m.user_id)}">Report or Block</button>${owner ? `<button class="btn" data-act="grp-member-del" data-id="${esc(m.user_id)}">Remove from Group</button>` : ""}</div></details>`}</li>`; }).join("")}</ul>
      ${(k => k ? `<p class="mini" style="margin:8px 0 0">Free groups hold up to ${freeGrpLim("groupMembers")} members (${ms.length} now). ${freeGrpAct(g, k, "Pro groups hold up to 100 members.", "for up to 100.")}</p>` : "")(freeGrpKind(g))}</section>`;
  }
  // The header (with the section tabs) is redrawn only when it would look different. A fresh copy used to land with its
  // buttons unfolded (phones fold them into More a frame later), so the header grew a line and the open section jumped
  // down and back on every live update, and the tab row lost its sideways scroll
  function swapHead(g){
    const el = $("#grpHead"), html = headHtml(g); if (!el || el._html === drawKey(html)) return;
    const row = $(".grp-tabs", el), sx = row ? row.scrollLeft : 0, seen = row && row._seen;
    swapEl("grpHead", html);
    const n = $("#grpHead"); if (!n) return; n._html = drawKey(html);
    const nr = $(".grp-tabs", n); if (nr && row) { nr._seen = seen; nr.scrollLeft = sx; }
    try { if (window.raFoldNow) window.raFoldNow(); } catch (e) {}   // its buttons fold into More now, not a frame later (97-notecards.js)
    keepTabFocus(); stickTabs(); newsPaint();
  }
  // Update parts of the open group page in place, so a message you're typing isn't lost
  function patch(gid){
    const g = groupOf(gid), root = $("#grpDetail");
    if (!g || !root || root.dataset.gid !== gid) { if (ui.tab === "groups") render(); return; }
    if (root.dataset.feat !== [...hiddenOf(g)].sort().join()) { render(); return; }
    swapHead(g);
    if (isProj(g)) { swapEl("grpOverview", overviewHtml(g)); swapEl("grpFiles", linksHtml(g)); swapEl("grpMinutes", minutesHtml(g)); }
    else { swapEl("grpChallenge", challengeHtml(g)); swapEl("grpBattle", battleHtml(g)); swapEl("grpDecks", decksHtml(g)); swapEl("grpQuizzes", quizzesHtml(g)); swapEl("grpWeak", weakHtml(g)); swapEl("grpQA", qaHtml(g)); swapEl("grpCheckin", checkinHtml(g)); }
    swapEl("grpOut", outHtml(gid)); swapEl("grpSessions", sessionsHtml(g)); swapEl("grpTasks", tasksHtml(g)); swapPT(g); swapEl("grpMembers", membersHtml(g)); swapEl("grpPins", pinsHtml(g)); drawThread();
    { const mo = $("#grpMsgMore"); if (mo) mo.hidden = !S.msgMore[gid]; }
    const ml = $("#grpMsgList"); if (ml) { const h = msgsHtml(g), k = drawKey(h); if (!(ml._mk === k && ml._mo === ml.innerHTML)) { ml.innerHTML = h; ml._mk = k; ml._mo = null; requestAnimationFrame(() => requestAnimationFrame(() => { if (ml._mk === k) ml._mo = ml.innerHTML; })); } }   // unchanged messages stay put (as replaceKeep)
    const eb = $(".grp-err", root); if (eb && !S.errG[gid]) eb.remove();
    refreshFab();
  }

  // Signed in as someone else now
  function checkUser(){
    const id = online() ? myId() : "";
    if (S.uid === id) return;
    unsubscribe();
    Object.assign(S, {uid: id, groups: null, members: {}, items: {}, msgs: {}, err: "", setup: false, errG: {}, name: undefined, shares: null, drafts: {}, changed: {}, linkChecked: {}, linkNew: {}, ext: {}, lb: {}, rep: {}, pick: "", blocked: new Set(), blocksFor: "", pt: {}, peer: {}, miss: {}, ptPend: new Map(), mine: {}, mineFor: "", mineAt: 0, mineOff: false,
      news: {}, newsRaw: {}, newsMax: {}, newsGroups: null, icons: {}, binned: null, pins: {}, msgN: {}, msgMore: {}});
    ui.grp = null; checked = false; updateNavBadge();
  }
  // The app tour's example (see tourDemo)
  function demoGroupsView(){
    const keep = {groups: S.groups, members: S.members, changed: S.changed, err: S.err, binned: S.binned, icons: S.icons, items: S.items}, me = myId() || "you";
    const day = n => addDays(todayISO(), n);
    Object.assign(S, {err: "", binned: [], changed: {"demo-g1": 2}, items: {}, icons: {"demo-g1": {key: "bone"}, "demo-g2": {key: "brain"}},
      groups: [{id: "demo-g1", name: "Anatomy Study Squad", kind: "study", course: "BIOL 1200", color: "#1E9E74", owner_id: me},
        {id: "demo-g2", name: "Psych Presentation Team", kind: "project", course: "PSYC 1010", color: "#3B6FE0", project_due: day(16), owner_id: "demo-x"}],
      members: {"demo-g1": [{user_id: me, display_name: "You"}, {user_id: "d1", display_name: "Maya"}, {user_id: "d2", display_name: "Jordan"}, {user_id: "d3", display_name: "Priya"}],
        "demo-g2": [{user_id: me, display_name: "You"}, {user_id: "d4", display_name: "Sam"}, {user_id: "d5", display_name: "Alex"}]}});
    try { return listView(); } finally { Object.assign(S, keep); }
  }
  VIEWS.groups = () => {
    if (tourDemo && demoDrawing && !ui.grp && !(online() && S.groups && S.groups.length)) return demoGroupsView();
    checkUser();
    if (!online()) { unsubscribe(); return offlineView(); }
    return ui.grp ? detailView(ui.grp) : listView();
  };

  /* Sheets */
  const loadingSheet = title => openSheet(`<div class="sheet">${head(title)}<div class="sheet-body"><p class="status-msg"><span class="ai-spin" aria-hidden="true"></span> One moment…</p></div></div>`);
  // title: what needs the account ("Study Groups Need a Free Account"); sharing by default
  function needOnline(title){
    if (online()) return true;
    const local = !sbConfig();
    openSheet(`<div class="sheet">${head(title || "Sharing Needs a Studyboard Account")}<div class="sheet-body">
      <p style="margin:0">${inPreview() ? "Share links and study groups work on the Studyboard website and in the desktop app." : "Sign in to your free Studyboard account, then try again."}</p>
      <p class="mini" style="margin:0">No account? Share a deck as a file from its Share menu.</p></div>
      <div class="sheet-foot"><button type="button" class="btn" data-act="grp-import">Import a Deck File</button><span class="spacer"></span>${inPreview() ? "" : `<button type="button" class="btn primary" data-act="${local ? "sb-connect" : "sb-signin"}">${local && !SB_HOSTED ? "Set Up Sync" : "Sign In"}</button>`}</div></div>`);
    return false;
  }

  // Share one deck with a link and code, or as a file
  // the Flashcards "Share or Import" button is labelled "Import" on phones (80-groups.css)
  const narrowSm = () => !!(window.matchMedia && matchMedia("(max-width:639px)").matches);
  function deckShareSheet(d){
    if (!online()) { deckFileSheet(d); return; }
    rememberWebUrl();
    ensureName(async () => {
      loadingSheet(`Share ${d.name}`);
      let row = null;
      try { const list = await api.myShares() || []; S.shares = list; row = list.find(s => s.deck_id === d.id) || null; }
      catch(e) { if (dlg.open) openSheet(`<div class="sheet">${head("Share " + d.name)}<div class="sheet-body">${errBox(e.message, e.setup)}</div><div class="sheet-foot"><button type="button" class="btn" data-act="grp-file-deck" data-id="${esc(d.id)}">Share as File</button><span class="spacer"></span><button type="button" class="btn" data-act="close">Close</button></div></div>`); return; }
      if (!dlg.open) return;
      d = state.decks[d.id] || d;
      const nq = (d.aiQuizzes || []).length, sh = d.shared && row && d.shared.code === row.code ? d.shared : null;
      const withQ = sh ? !!sh.q : true;
      const changed = row && (!sh || deckPayload(d, withQ, proOn()).hash !== sh.h);
      const qBox = nq ? `<label class="mi-check"><input type="checkbox" id="grpWithQ" ${withQ ? "checked" : ""}> Include my ${plural(nq, "practice quiz", "practice quizzes")}</label>` : "";
      if (!row) {
        openSheet(`<form class="sheet">${head("Share " + d.name)}<div class="sheet-body">
          <p style="margin:0">Make a link and short code for this deck. Anyone with the link can open it in a browser, no account needed, and add a copy. They get your cards, not your progress.</p>
          ${qBox}${picNote(d, "link")}${rightsBox()}
          <p class="mini" style="margin:0">They'll see your name as <b>${esc(S.name || "")}</b>. You can update the shared copy or stop sharing any time.</p></div>
          <div class="sheet-foot"><button type="button" class="btn" data-act="grp-file-deck" data-id="${esc(d.id)}">Share as File</button>${window.SBFSHARE ? `<button type="button" class="btn" data-act="fs-send" data-kind="deck" data-ref="${esc(d.id)}">Send to Friends</button>` : ""}<span class="spacer"></span><button type="button" class="btn primary" data-submit id="grpMake">Create Link</button></div></form>`, () => {
          if (!rightsOk()) return false;
          const wq = !!($("#grpWithQ") || {}).checked;
          doShare(d, wq, $("#grpMake")); return false;
        });
        return;
      }
      const link = linkFor("deck", row.code);
      openSheet(`<form class="sheet">${head("Share " + d.name)}<div class="sheet-body">
        <p style="margin:0">Send the link, or have them type the code in Studyboard: Flashcards › ${narrowSm() ? "Import" : "Share or Import"} › Enter a Share Code.</p>
        <div class="grp-code-big" aria-label="Share code">${esc(row.code)}</div>
        ${link ? `<div class="grp-link"><input type="text" readonly value="${esc(link)}" aria-label="Share link" id="grpLinkIn"><button type="button" class="btn small" id="grpCopyLink">Copy Link</button></div>` : `<p class="mini" style="margin:0">Send the code. To get links here too, share a deck or send an invite once from the Studyboard website.</p>`}
        <div class="cs-card cs-ask" id="grpAsk" hidden></div>
        <p class="mini" style="margin:0">Shared ${esc(ago(row.updated_at, 1))} with ${plural(row.card_count, "card")}.</p>
        ${window.SBSHARE ? SBSHARE.libRow(d, row.code) : ""}
        ${changed ? `<div class="grp-note">You've changed this deck since you shared it. Update the shared copy so new people get the latest cards.</div>` : ""}
        ${qBox}${picNote(d, "link")}${changed ? rightsBox() : ""}
        <div class="grp-sub"><button type="button" class="link-btn" data-act="grp-file-deck" data-id="${esc(d.id)}">Share as File</button>${window.SBFSHARE ? `<button type="button" class="link-btn" data-act="fs-send" data-kind="deck" data-ref="${esc(d.id)}">Send to Friends</button>` : ""}<button type="button" class="link-btn grp-stop" id="grpStop">Stop Sharing</button></div></div>
        <div class="sheet-foot"><span class="spacer"></span><button type="button" class="btn${changed ? " primary" : ""}" id="grpUpd"${changed ? "" : " hidden"}>Update Shared Copy</button>${changed ? "" : `<button type="button" class="btn primary" id="grpSend">Send</button>`}</div></form>`);
      // nothing changed: Update appears only if the practice-quiz choice is changed
      const wqBox = $("#grpWithQ"); if (wqBox && !changed) wqBox.addEventListener("change", () => { $("#grpUpd").hidden = wqBox.checked === withQ; });
      // once it's been sent: a study group for the course, if there isn't one (97-course-setup.js)
      const askGroup = () => { if (window.SBSETUP) SBSETUP.afterShare(d, $("#grpAsk")); };
      const cl = $("#grpCopyLink"); if (cl) cl.addEventListener("click", () => { copyText(link, "Link copied"); askGroup(); });
      const li = $("#grpLinkIn"); if (li) li.addEventListener("focus", () => li.select());
      const sd = $("#grpSend"); if (sd) sd.addEventListener("click", async () => { await sendText(d.name, `${myFirst() ? myFirst() + " shared" : "Here are"} the flashcards "${d.name}" (${plural(d.cards.length, "card")}) on Studyboard. Study them free${link ? "" : ` with the code ${row.code}`}${link ? ` (or use the code ${row.code})` : ""}.`, link); askGroup(); });
      $("#grpUpd").addEventListener("click", e => { const wq = !!($("#grpWithQ") || {}).checked; if (!$("#shRights")) { openSheet(`<form class="sheet">${head("Update Shared Copy")}<div class="sheet-body">${picNote(d, "link")}${rightsBox()}</div><div class="sheet-foot"><span class="spacer"></span><button type="button" class="btn" data-act="close">Cancel</button><button type="button" class="btn primary" data-submit id="grpUpd2">Update</button></div></form>`, () => { if (!rightsOk()) return false; doShare(d, wq, $("#grpUpd2")); return false; }); return; } if (!rightsOk()) return; doShare(d, wq, e.currentTarget); });
      $("#grpStop").addEventListener("click", () => confirmSheet("Stop Sharing?", stopText(d.name, row.code), "Stop Sharing", () => stopShare(row.code)));
    });
  }
  async function doShare(d, withQ, btn){
    d = state.decks[d.id] || d;
    const p = deckPayload(d, withQ, proOn());
    if (!p.cards.length && !p.quizzes.length) { toast("Add some cards to this deck first"); return; }
    const tick = !!($("#shRights") || {}).checked;
    busyBtn(btn, true);
    try {
      await attachPics(p);
      const send = () => api.shareDeck(d.id, str(d.name, 200) || "Deck", p, p.cards.length);
      const code = await (window.SBSHARE && SBSHARE.agreedThen ? SBSHARE.agreedThen(send, tick) : send());
      const nd = clone(state.decks[d.id]); nd.shared = {code: String(code), h: p.hash, q: withQ ? 1 : 0, at: Date.now()};
      saveDeck(nd, null); S.shares = null;
      // a new link: the sheet that opens next shows it with its code (a toast would cover its buttons on a phone)
      if (d.shared && d.shared.code === code) toast("Shared copy updated");
      deckShareSheet(nd);
    } catch(e) { busyBtn(btn, false); if (e.terms && window.SBSHARE && SBSHARE.reconfirm) SBSHARE.reconfirm(); else toast(picErr(e)); }
  }
  // The server refuses picture cards from an account without Pro (SB_PRO_PICS)
  const picErr = e => { const m = String((e && e.message) || e || ""); return /SB_PRO_PICS/.test(m) ? "Sharing picture cards is part of Pro. Your plan may have just ended: open the deck again to share it without them." : m; };
  // The deck behind a share code (its link, or its published page, which is the same shared copy)
  const deckOfCode = code => decksArr().find(x => (x.shared && x.shared.code === code) || (x.published && x.published.code === code));
  const stopText = (name, code) => { const d = deckOfCode(code); return `The link and code for ${name} stop working.${d && d.published && d.published.code === code ? " Its public page in Studyboard Flashcards is taken down too." : ""} People who already added it keep their copy.`; };
  async function stopShare(code){
    try {
      await api.stopShare(code);
      const d = deckOfCode(code);
      if (d) {
        const nd = clone(d); if (nd.shared && nd.shared.code === code) delete nd.shared;
        // Stopping sharing deletes the shared copy, and with it the published page
        if (nd.published && nd.published.code === code) { delete nd.published; if (window.SBSHARE && SBSHARE.pubGone) SBSHARE.pubGone(d, code); }
        saveDeck(nd, null);
      }
      S.shares = (S.shares || []).filter(s => s.code !== code);
      const el = $("#grpShares"); if (el) el.innerHTML = sharesHtml();
      toast("Stopped sharing. The link and code no longer work.");
    } catch(e) { toast(e.message); }
  }
  // Local-only: a deck file that works between anyone
  function deckFileSheet(d){
    const nq = (d.aiQuizzes || []).length;
    openSheet(`<form class="sheet">${head("Share " + d.name)}<div class="sheet-body">
      <p style="margin:0">Save this deck as a file and send it by email, a chat app or a USB stick. Anyone with Studyboard can choose <b>Import a Deck File</b> on the Flashcards page to add their own copy.</p>
      ${nq ? `<label class="mi-check"><input type="checkbox" id="grpFileQ" checked> Include my ${plural(nq, "practice quiz", "practice quizzes")}</label>` : ""}${picNote(d)}${rightsBox()}
      ${online() || inPreview() ? "" : `<p class="mini" style="margin:0">When you're signed in to Studyboard, you can also share with a link or a short code, and use study groups. ${(!sbConfig() && !SB_HOSTED) ? "" : `<button type="button" class="link-btn" data-act="sb-signin">Sign In</button>`}</p>`}</div>
      <div class="sheet-foot"><span class="spacer"></span><button type="button" class="btn" data-act="close">Cancel</button><button type="button" class="btn primary" data-submit>Share as File</button></div></form>`, () => { if (!rightsOk()) return false; exportDeckFile(d, !!($("#grpFileQ") || {}).checked); });
  }
  async function exportDeckFile(d, withQ){
    const p = deckPayload(d, withQ);
    p.sharedBy = S.name || ""; p.exported = new Date().toISOString();
    const data = JSON.stringify(p, null, 1);
    const fn = (d.name.replace(/[^\w\- ]+/g, "").trim().replace(/\s+/g, "-").slice(0, 60) || "deck") + ".studyboard-deck.json";
    try { const dl = caps.downloads || await useCap("downloads"); if (dl) { await dl.save({filename: fn, data}); toast("Deck file saved. Send it to a classmate."); return; } }
    catch(e) { if (e && e.code === "declined") return; }
    if (!inPreview()) { saveBlob(fn, data, "application/json"); toast("Deck file saved. Send it to a classmate."); return; }
    try { await navigator.clipboard.writeText(data); toast("Deck copied to clipboard"); } catch(e) { toast("Saving files isn't available here"); }
  }
  let fileIn = null;
  function importDeckFile(){
    if (!fileIn) {
      fileIn = document.createElement("input");
      fileIn.type = "file"; fileIn.accept = ".json,application/json"; fileIn.className = "sr"; fileIn.tabIndex = -1; fileIn.setAttribute("aria-hidden", "true");
      document.body.appendChild(fileIn);
      fileIn.addEventListener("change", async () => {
        const f = fileIn.files && fileIn.files[0]; fileIn.value = ""; if (!f) return;
        if (f.size > 8e6) { toast("That file is too big to be a Studyboard deck."); return; }
        let p = null;
        try { const j = JSON.parse(await f.text()); if (j && (j.type === "deck" || Array.isArray(j.cards))) p = cleanPayload(j); } catch(e) {}
        if (!p || (!p.cards.length && !p.quizzes.length)) { toast("That file isn't a Studyboard deck. Ask for a .studyboard-deck.json file."); return; }
        previewSheet({p, sharer: p.sharedBy, meta: {file: 1, by: p.sharedBy, v: new Date().toISOString()}});
      });
    }
    if (dlg.open) dlg.close();
    fileIn.click();
  }

  // Preview a shared deck (from a code, a link, a file or a group) before adding a copy
  function previewSheet({p, sharer, meta, isMine, code, item}){
    const nq = p.quizzes.length, cid = matchCourse(p.course), c = courseOf(cid);
    const existing = code ? copyOfCode(code) : item ? copyOfItem(item.id) : null;
    openSheet(`<form class="sheet grp-prev-sheet">${head("Shared Deck")}<div class="sheet-body">
      <div class="grp-prev" id="grpPrevTile" style="--c:${esc(cid ? colorOf(cid) : "#8A94A6")}"><span class="deck-tab"><span class="gp-ic" aria-hidden="true">${c ? courseRingHtml(c) : GENERAL_ICON}</span><span class="gp-t">${esc(c ? courseLabel(c) : "General")}</span></span>
        <b class="grp-prev-name">${esc(p.name)}</b>
        <span class="mini">${plural(p.cards.length, "card")}${nq ? `, ${plural(nq, "practice quiz", "practice quizzes")}` : ""}${sharer ? ` · Shared by ${esc(sharer)}` : ""}</span></div>
      ${p.cards.length ? `<h3 class="fsec" style="margin:4px 0 0">A Few Cards</h3><ul class="grp-sample">${p.cards.slice(0, 3).map(x => `<li><span class="f">${esc(x.front)}</span><span class="b">${esc(x.back)}</span></li>`).join("")}</ul>${p.cards.length > 3 ? `<details class="grp-more-cards"><summary class="mini">and ${plural(p.cards.length - 3, "more card")}<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></summary><ul class="grp-sample">${p.cards.slice(3, 500).map(x => `<li><span class="f">${esc(x.front)}</span><span class="b">${esc(x.back)}</span></li>`).join("")}</ul>${p.cards.length > 500 ? `<p class="mini">and ${plural(p.cards.length - 500, "more card")} after you add the deck</p>` : ""}</details>` : ""}` : ""}
      ${isMine ? `<div class="grp-note">This is your own shared deck. Adding it makes a second copy.</div>` : existing ? `<div class="grp-note">You already have this deck (${esc(existing.name)}). Adding it again makes another copy.</div>` : ""}
      <label class="f">Put It In<select name="courseId">${courseSelectHtml(cid)}</select></label>
      <p class="mini" style="margin:0">You get your own copy with fresh study progress. ${sharer ? esc(sharer) + " won't" : "Nobody else will"} see how you study.</p></div>
      <div class="sheet-foot">${existing ? `<button type="button" class="btn" id="grpOpenExisting">Open My Copy</button>` : ""}<span class="spacer"></span><button type="button" class="btn" data-act="close">Cancel</button><button type="button" class="btn primary" data-submit>Add to My Flashcards</button></div></form>`, fd => {
      addDeckCopy(p, meta, String(fd.get("courseId") || ""));
    });
    const sel = $('select[name="courseId"]', dlg), tile = $("#grpPrevTile");
    if (sel && tile) sel.addEventListener("change", () => { const c2 = courseOf(sel.value);
      tile.style.setProperty("--c", c2 ? colorOf(c2.id) : "#8A94A6");
      $(".gp-ic", tile).innerHTML = c2 ? courseRingHtml(c2) : GENERAL_ICON; $(".gp-t", tile).textContent = c2 ? courseLabel(c2) : "General"; });
    const ox = $("#grpOpenExisting"); if (ox) ox.addEventListener("click", () => { dlg.close(); ui.tab = "flashcards"; ui.fc = null; ui.deckId = existing.id; render(); window.scrollTo(0, 0); });
  }
  async function openDeckCode(code){
    loadingSheet("Shared Deck");
    try {
      const r = await api.getDeck(code);
      if (!dlg.open) return;
      if (!r) { codeSheet(code, "That code didn't match a shared deck. It may have been stopped. Check it and try again."); return; }
      const p = cleanPayload(r.data);
      if (!p) { codeSheet(code, "That shared deck couldn't be read. Ask the person to share it again."); return; }
      p.name = str(r.name, 120) || p.name;
      previewSheet({p, sharer: r.sharer_name, isMine: r.is_mine, code: r.code, meta: {code: r.code, by: r.sharer_name, v: r.updated_at}});
    } catch(e) { codeSheet(code, e.message); }
  }
  function groupPreviewSheet(pv, code, from){
    // a group project's invite says so, and what a project team shares (an older server sends no kind: a study group)
    const proj = pv.kind === "project", what = proj ? "Group Project" : "Study Group";
    openSheet(`<form class="sheet">${head("Join a " + what)}<div class="sheet-body">
      ${from && !pv.is_member ? `<p class="grp-inv-from"><b>${esc(fromParam(from))}</b> invited you to join</p>` : ""}
      <div class="grp-prev" style="--c:${esc(grpColor(pv))}"><span class="deck-tab">${esc(pv.course ? pv.course + " · " + what : what)}</span><b class="grp-prev-name">${esc(pv.name)}</b>
        <span class="mini">${plural(pv.member_count, "member")}${pv.owner_name ? ` · Started by ${esc(pv.owner_name)}` : ""}${proj && GTL.isDay(pv.project_due) ? ` · Due ${esc(fmtShort(pv.project_due))}` : ""}</span></div>
      <p style="margin:0">${pv.is_member ? `You're already in this ${proj ? "project" : "group"}.` : proj ? "Members see each other's display names, the project's tasks and who's doing them, files and links, meetings and the chat. You can leave any time." : "Members see each other's display names, shared decks, quizzes, deadlines, study sessions, weekly stats and the message board. You can leave any time."}</p></div>
      <div class="sheet-foot"><span class="spacer"></span><button type="button" class="btn" data-act="close">Cancel</button><button type="button" class="btn primary" data-submit id="grpJoin">${pv.is_member ? (proj ? "Open Project" : "Open Group") : (proj ? "Join Project" : "Join Group")}</button></div></form>`, () => {
      if (pv.is_member) { openGroup(pv.id); return; }
      const b = $("#grpJoin"); busyBtn(b, true);
      ensureName(async () => {
        try { const gid = await api.join(code); S.groups = null; toast(`You joined ${pv.name}`); if (dlg.open) dlg.close(); openGroup(gid || pv.id); await loadGroups(); askColorSoon(gid || pv.id); }
        catch(e) { busyBtn(b, false); toast(e.message); }
      }, () => busyBtn(b, false));
      return false;
    });
  }
  async function openGroupCode(code, from){
    loadingSheet("Join a Study Group");
    try {
      const pv = await api.preview(code);
      if (!dlg.open) return;
      if (!pv) { codeSheet(code, "That code didn't match a study group. The owner may have made a new one. Check it and try again."); return; }
      groupPreviewSheet(pv, code, from);
    } catch(e) { codeSheet(code, e.message); }
  }
  function codeSheet(val, msg){
    openSheet(`<form class="sheet">${head("Enter a Code")}<div class="sheet-body">
      <p style="margin:0">Type or paste the 8-character code a classmate gave you, like K7P4-QD9X. It works for shared decks and study groups. You can paste a whole link too.</p>
      <label class="f"><span class="lh">Code ${REQ}</span><input type="text" name="code" required maxlength="300" value="${esc(val || "")}" autofocus autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="e.g. K7P4-QD9X" class="grp-code-in"></label>
      <p class="grp-code-msg" id="grpCodeMsg" role="status">${esc(msg || "")}</p></div>
      <div class="sheet-foot"><button type="button" class="btn" data-act="grp-import">Import a Deck File</button><span class="spacer"></span><button type="button" class="btn primary" data-submit id="grpCodeGo">Open</button></div></form>`, fd => {
      const {kind, code} = normCode(fd.get("code"));
      const m = $("#grpCodeMsg");
      if (!code) { m.textContent = "Codes have 8 letters and numbers, like K7P4-QD9X."; return false; }
      if (!needOnline()) return false;
      (async () => {
        busyBtn($("#grpCodeGo"), true); m.textContent = "Looking it up…";
        try {
          if (kind !== "group") { const r = await api.getDeck(code); if (r) { openDeckCodeRow(r); return; } }
          if (kind !== "deck") { const pv = await api.preview(code); if (pv) { groupPreviewSheet(pv, code); return; } }
          if (dlg.open && $("#grpCodeMsg")) { $("#grpCodeMsg").textContent = "That code didn't match a shared deck or a study group. Check it and try again."; busyBtn($("#grpCodeGo"), false); }
        } catch(e) { if ($("#grpCodeMsg")) { $("#grpCodeMsg").textContent = e.message; busyBtn($("#grpCodeGo"), false); } }
      })();
      return false;
    });
    const inp = $(".grp-code-in", dlg);
    if (inp) inp.addEventListener("input", () => { const raw = inp.value; if (/[?&=/:\s]/.test(raw.trim())) return; const x = raw.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 8); const v = x.length > 4 ? x.slice(0, 4) + "-" + x.slice(4) : x; if (v !== raw) inp.value = v; });
  }
  function openDeckCodeRow(r){
    const p = cleanPayload(r.data);
    if (!p) { toast("That shared deck couldn't be read. Ask the person to share it again."); return; }
    p.name = str(r.name, 120) || p.name;
    previewSheet({p, sharer: r.sharer_name, isMine: r.is_mine, code: r.code, meta: {code: r.code, by: r.sharer_name, v: r.updated_at}});
  }

  // What each kind of group comes with, shown when you choose one so the difference is clear
  const KIND_INFO = {
    study: {lead: "Learn together. Share what you study and keep each other going.", feats: ["Share decks and practice quizzes so everyone can study them", "Propose study sessions and see who is coming, or study together right now", "Chat with the group", "Your course's deadlines, when the group is for a course"], more: "Add questions and answers, whiteboards and more any time in Edit."},
    project: {lead: "Get a piece of work finished as a team, on time, with a fair split.", feats: ["A countdown to the due date, a progress bar and what is behind", "A task board with owners and due dates, or a plan worked back from the due date", "Pick your part: Lead, Researcher, Editor, Presenter, Designer or a role of your own", "Shared files and links, and a team chat", "Meetings with notes, and Find a Time to pick a time that works for everyone", "Shared whiteboards, concept maps and presentations"], more: "Turn off anything your team doesn't need any time in Edit."}
  };
  const kindPreview = k => `<div class="gk-kind-note grp-kind-note" data-for="${k}"${k === "study" ? "" : " hidden"}><p class="gk-kind-lead">${esc(KIND_INFO[k].lead)}</p>
      <div class="gk-kind-tabs" aria-label="Tabs you start with">${GK.tabsFor(k).filter(([t]) => !GDEF_OFF[k].includes(t) && !PROSEC.has(t)).map(t => `<span>${esc(t[1])}</span>`).join("")}</div>
      <ul class="gk-kind-feats">${KIND_INFO[k].feats.map(f => `<li>${esc(f)}</li>`).join("")}</ul><p class="mini" style="margin:6px 0 0">${esc(KIND_INFO[k].more)}</p></div>`;
  function newGroupSheet(g){
    const edit = !!g, proj = edit && isProj(g);
    const opts = coursesArr().map(c => `<option value="${esc(courseLabel(c))}">${esc(c.name)}</option>`).join("");
    const TPL = edit ? [] : tpls();
    const tplPick = TPL.length ? `<div class="f grp-tpls"><span class="lh">Start From</span><div class="grp-tpl-row" role="group" aria-label="Start from a template"><button type="button" class="chip" data-tpl="" aria-pressed="true">Blank</button>${TPL.map(t => `<button type="button" class="chip" data-tpl="${esc(t.id)}" aria-pressed="false">${t.icon && STICKERS[t.icon] ? `<span class="grp-tpl-ic">${stickerSvg(t.icon)}</span>` : ""}${esc(t.name)}<span class="mini">${t.kind === "project" ? (t.tasks || []).length ? `Project · ${t.tasks.length} tasks` : "Project" : "Study group"}</span></button>`).join("")}</div></div>` : "";
    const kindPick = edit ? "" : `${tplPick}<div class="segb grp-kind" role="group" aria-label="Group type"><button type="button" data-kind="study" aria-pressed="true">Study Group</button><button type="button" data-kind="project" aria-pressed="false">Group Project</button></div>
${kindPreview("study")}${kindPreview("project")}`;
    openSheet(`<form class="sheet">${bandHead(edit ? (proj ? "Edit Project" : "Edit Group") : "New Group", SH_IC.group, "var(--accent-band,var(--accent))", "", edit ? esc(g.name || "") : "")}<div class="sheet-body">${REQ_NOTE}
      ${kindPick}
      <label class="f"><span class="lh"><span class="grp-nm-l">${proj ? "Project Name" : "Group Name"}</span> ${REQ}</span><input type="text" name="name" required maxlength="80" value="${esc(edit ? g.name : "")}" autofocus placeholder="${proj ? "e.g. Biology Poster" : "e.g. Biology Study Squad"}"></label>
      <label class="f"><span class="lh">Course <span class="hint">optional</span></span><input type="text" name="course" maxlength="80" list="grpCourses" value="${esc(edit ? g.course : (ui.filter !== "all" && courseOf(ui.filter) ? courseLabel(courseOf(ui.filter)) : ""))}" placeholder="e.g. PSYC 101"><datalist id="grpCourses">${opts}</datalist></label>
      <div class="f grp-color-pick"><span class="lh">Group Color</span>
        <p class="gc-auto mini" hidden><span class="gc-dot" aria-hidden="true"></span><span class="gc-auto-t"></span></p>
        <div class="gc-free"><div class="mc-grid gc-grid" role="group" aria-label="Group color">${MEMBER_COLORS.map(c => `<button type="button" class="mc-sw" data-gc="${c}" style="--mc:${c}" aria-pressed="false" aria-label="${MC_NAMES[c]}" title="${MC_NAMES[c]}"></button>`).join("")}<label class="gc-any" title="Any color"><input type="color" class="gc-any-in" aria-label="Pick any color"><span aria-hidden="true">+</span></label></div></div>
        <input type="hidden" name="gcolor" value="">
        <span class="mini">Members with this course in their own planner see the group in their course's color.</span></div>
      <div class="f grp-icon-pick"><span class="lh">Icon <span class="hint">optional, one sticker</span></span>
        <div class="gi-row"><span class="gi-cur" id="giCur">${edit && iconKey(g) ? stickerSvg(iconKey(g)) : "None"}</span><button type="button" class="btn small" id="giOpen" aria-expanded="false">Choose a Sticker</button><button type="button" class="btn small" id="giClear"${edit && iconKey(g) ? "" : " hidden"}>Remove</button></div>
        <div class="gi-panel" id="giPanel" hidden><select id="giPack" aria-label="Sticker pack"></select><div class="gi-grid" id="giGrid" role="group" aria-label="Stickers"></div></div>
        <input type="hidden" name="icon" value="${esc(edit ? iconKey(g) : "")}"></div>
      ${edit && proj ? "" : `<label class="f" data-only="study"><span class="lh">Weekly Focus Goal <span class="hint">optional, minutes per member</span></span><input type="number" name="goal" min="0" max="10080" step="15" inputmode="numeric" value="${edit ? Number(g.weekly_goal) || "" : ""}" placeholder="e.g. 120"></label>`}
      ${edit && !proj ? "" : `<label class="f" data-only="project"${edit ? "" : " hidden"}><span class="lh">Due Date <span class="hint">optional</span></span><input type="date" name="due" value="${esc(edit && g.project_due ? g.project_due : "")}"></label>`}
      ${edit ? "" : `<label class="f" data-only="project" hidden><span class="lh">First Task List <span class="hint">optional</span></span><input type="text" name="list" maxlength="80" placeholder="e.g. Poster, Slides or Report"></label>`}
      ${edit ? `<fieldset class="grp-feats"><legend>Features</legend><p class="mini" style="margin:0 0 6px">Turn off what your ${proj ? "team" : "group"} doesn't use, so everyone only sees what you need. Nothing is deleted: turn it back on any time.</p>
        ${GFEAT[proj ? "project" : "study"].map(([k, l]) => `<label class="grp-feat"><input type="checkbox" name="feat" value="${k}" ${featOn(g, k) ? "checked" : ""}><span>${esc(l)}</span></label>`).join("")}
        ${(gxIsOn => GXFEAT[proj ? "project" : "study"].map(([k, l]) => `<label class="grp-feat is-pro${gxIsOn ? "" : " is-locked"}"${gxIsOn ? "" : ` aria-disabled="true"`}><input type="checkbox" name="feat" value="${k}" ${gxIsOn && featOn(g, k) ? "checked" : ""}${gxIsOn ? "" : " disabled"}><span>${esc(l)}</span><span class="pro-badge">Pro</span></label>`).join(""))(typeof gxOn === "function" && gxOn(g))}
        ${typeof gxOn === "function" && gxOn(g) ? "" : `<p class="mini" style="margin:6px 0 0">Features marked Pro come with a Pro group. A member with Studyboard Pro can make this a Pro group.</p>`}</fieldset>` : ""}
      ${edit ? `<div class="cap-row"><span style="flex:1;font-weight:600">Save as Template<span class="sub">Start your next ${proj ? "project" : "group"} with this setup${proj ? " and its tasks" : ""}. It shows up in New Group.</span></span><button type="button" class="btn small" data-act="gx-tpl-save" data-id="${esc(g.id)}">Save Template</button></div>` : ""}
      ${edit ? `<div class="cap-row"><span style="flex:1;font-weight:600">Invite Code<span class="sub">${esc(g.invite_code)}. Make a new one if the old code got passed around. The old link stops working.</span></span><button type="button" class="btn small" id="grpNewCode">New Code</button></div>` : ""}</div>
      <div class="sheet-foot">${edit ? `<button type="button" class="btn danger" id="grpDel">Delete ${proj ? "Project" : "Group"}</button>` : ""}<span class="spacer"></span><button type="button" class="btn" data-act="close">Cancel</button><button type="button" class="btn primary" data-submit id="grpSave">${edit ? "Save" : "Create Group"}</button></div></form>`, fd => {
      const name = String(fd.get("name") || "").trim().slice(0, 80), course = String(fd.get("course") || "").trim().slice(0, 80);
      if (!name) return false;
      const gcolor = /^#[0-9A-F]{6}$/.test(String(fd.get("gcolor") || "")) ? String(fd.get("gcolor")) : "";
      const kind = edit ? (proj ? "project" : "study") : (($(".grp-kind [aria-pressed=true]") || {dataset: {}}).dataset.kind || "study");
      const icon = STICKERS[String(fd.get("icon") || "")] ? String(fd.get("icon")) : "";
      const tpl = edit ? null : tpls().find(t => t.id === (dlg.querySelector(".grp-tpls [aria-pressed=true]") || {dataset: {}}).dataset.tpl) || null;
      const goal = Math.max(0, Math.min(10080, Math.round(Number(fd.get("goal")) || 0))), due = String(fd.get("due") || "").slice(0, 10), list = String(fd.get("list") || "").trim().slice(0, 80);
      const b = $("#grpSave"); busyBtn(b, true);
      if (edit) {
        const patchG = {name, course};
        if (gcolor && gcolor !== String(g.color || "").toUpperCase()) patchG.color = gcolor;
        const shown = new Set(fd.getAll("feat").map(String)), hidden = GFEAT[proj ? "project" : "study"].map(x => x[0]).filter(k => !shown.has(k))
          .concat(GXFEAT[proj ? "project" : "study"].map(x => x[0]).filter(k => typeof gxOn === "function" && gxOn(g) ? !shown.has(k) : hiddenOf(g).has(k)));
        const known = GFEAT[proj ? "project" : "study"].concat(GXFEAT[proj ? "project" : "study"]).map(x => x[0]);
        if (hidden.slice().sort().join() !== [...hiddenOf(g)].filter(k => known.includes(k)).sort().join()) patchG.hidden_features = hidden;
        if (proj) { if (due !== (g.project_due || "")) patchG.project_due = due || null; }
        else if (goal !== (Number(g.weekly_goal) || 0)) patchG.weekly_goal = goal;
        (async () => { try {
          try { await api.updateGroup(g.id, patchG); }
          catch(e1) { const m1 = String(e1 && e1.message || ""); if (!(("hidden_features" in patchG && /hidden_features/i.test(m1)) || ("color" in patchG && /color/i.test(m1)))) throw e1;
            delete patchG.hidden_features; delete patchG.color; await api.updateGroup(g.id, patchG); toast("Saved. Some settings need the latest supabase-groups.sql on your server."); }
          Object.assign(g, patchG);
          if (icon !== iconKey(g)) { try { await setGroupIcon(g, icon); } catch(e2) { toast(`Saved, but the icon couldn't be saved. ${e2.message}`); } }
          if (dlg.open) dlg.close(); toast(proj ? "Project saved" : "Group saved"); if (ui.grp === g.id) patch(g.id); else render(); } catch(e) { busyBtn(b, false); toast(e.message); } })();
      } else ensureName(async () => {
        try {
          const gid = await api.createGroup(name, course); let note = "";
          if (kind === "project") {
            try { await api.setGroupKind(gid, "project", due); const chk = await api.group(gid); if (!chk || chk.kind !== "project") throw new Error("The group didn't become a project."); }
            catch(e) {
              let gone = false; try { await api.deleteGroup(gid); gone = true; } catch(e2) {}
              busyBtn(b, false);
              toast(gone ? `Couldn't make a group project, so nothing was created. ${e.setup ? e.message : "Try again. If it keeps happening, run the latest supabase-groups.sql on your server."}` : `${name} was made as a study group because the project setting failed. Open it, then choose Edit Group, or delete it and try again.`);
              S.groups = null; loadGroups(); return;
            }
            if (list) { try { await api.ptNewList(gid, list, course); } catch(e) {} }
          } else if (goal) { try { await api.updateGroup(gid, {weekly_goal: goal}); } catch(e) {} }
          if (gcolor) { try { await api.updateGroup(gid, {color: gcolor}); } catch(e) {} }
          if (icon) { try { await setGroupIcon({id: gid}, icon); } catch(e) { note = ` The icon couldn't be saved. ${e.message}`; } }
          const fromTpl = !!tpl && tpl.kind === kind, hid = fromTpl ? (tpl.hidden || []).filter(k => GFEAT[kind].some(x => x[0] === k)) : defaultHidden(kind, course);
          if (hid.length) { try { await api.updateGroup(gid, {hidden_features: hid}); if (!fromTpl) leanSet(gid, {at: Date.now()}); } catch(e) {} }
          if (dlg.open) dlg.close(); S.groups = null; ui.tab = "groups"; ui.grp = gid; render(); await loadGroups();
          if (tpl && tpl.kind === "project" && kind === "project" && (tpl.tasks || []).length) tplTasksWhenReady(gid, tpl.id);
          askColorSoon(gid); toast(`${name} is ready. Invite your ${kind === "project" ? "team" : "classmates"}.${note}`, null, {label: "Invite", fn: () => inviteSheet(groupOf(gid))});
        }
        catch(e) { busyBtn(b, false); toast(e.message); }
      }, () => busyBtn(b, false));
      return false;
    });
    {
    {
      const gin = dlg.querySelector('input[name="gcolor"]'), cin = dlg.querySelector('input[name="course"]');
      const auto = dlg.querySelector(".gc-auto"), free = dlg.querySelector(".gc-free"), anyIn = dlg.querySelector(".gc-any-in"), anyL = dlg.querySelector(".gc-any");
      let chosen = edit && g && /^#[0-9A-F]{6}$/i.test(g.color || "") ? g.color.toUpperCase() : "";
      const setC = c => { if (!gin) return; gin.value = c || ""; dlg.querySelectorAll("[data-gc]").forEach(b => { const on = b.dataset.gc === gin.value; b.classList.toggle("on", on); b.setAttribute("aria-pressed", String(on)); b.textContent = on ? "✓" : ""; });
        const custom = !!gin.value && !MEMBER_COLORS.includes(gin.value); if (anyL) { anyL.classList.toggle("on", custom); anyL.style.setProperty("--mc", custom ? gin.value : "transparent"); } if (anyIn && custom) anyIn.value = gin.value.toLowerCase(); };
      const sync = () => {
        const cid = matchCourse(cin && cin.value), c = cid && courseOf(cid);
        if (c && auto && free) {
          const col = String(colorOf(cid)).toUpperCase(); auto.hidden = false; free.hidden = true;
          auto.querySelector(".gc-dot").style.background = col; auto.querySelector(".gc-auto-t").textContent = `Matches your ${courseLabel(c)} color. Change it there to change it here.`;
          if (gin) gin.value = /^#[0-9A-F]{6}$/.test(col) ? col : "";
        } else { if (auto) auto.hidden = true; if (free) free.hidden = false; setC(chosen || (edit && g ? String(grpColor(g)).toUpperCase() : MEMBER_COLORS[5])); }
      };
      dlg.querySelectorAll("[data-gc]").forEach(b => b.addEventListener("click", () => { chosen = b.dataset.gc; setC(chosen); }));
      if (anyIn) anyIn.addEventListener("input", () => { chosen = anyIn.value.toUpperCase(); setC(chosen); });
      if (cin) cin.addEventListener("input", sync);
      sync();
    }
      const inp = dlg.querySelector('input[name="icon"]'), cur = $("#giCur"), panel = $("#giPanel"), packSel = $("#giPack"), grid = $("#giGrid"), open = $("#giOpen"), clear = $("#giClear");
      // Every pack shows; a Pro pack's stickers can be picked only with Pro (or the pack kept another way) or for a Pro group
      let gPro = false; try { gPro = edit && gxOn(g); } catch(e) {}
      const packs = STICKER_PACKS.filter(p => Object.keys(p.items).length), canUse = p => gPro || owns("sticker", p.id);
      packs.sort((a, b) => canUse(b) - canUse(a));
      const opt = p => `<option value="${esc(p.id)}">${esc(p.name)}</option>`, mine = packs.filter(canUse), pro = packs.filter(p => !canUse(p));
      packSel.innerHTML = pro.length ? `<optgroup label="Your Stickers">${mine.map(opt).join("")}</optgroup><optgroup label="Pro Stickers">${pro.map(opt).join("")}</optgroup>` : mine.map(opt).join("");
      const show = () => { const p = packs.find(x => x.id === packSel.value) || packs[0], ok = p && canUse(p); grid.innerHTML = p ? Object.keys(p.items).filter(k => STICKERS[k]).map(k => `<button type="button" data-k="${esc(k)}" aria-pressed="${inp.value === k}"${ok ? "" : ` aria-disabled="true" data-lock="1"`} aria-label="${esc(k)}${ok ? "" : " (Pro)"}">${stickerSvg(k)}${ok ? "" : `<i class="gi-lock" aria-hidden="true">🔒</i>`}</button>`).join("") : ""; };
      const set = k => { inp.value = k || ""; cur.innerHTML = k && STICKERS[k] ? stickerSvg(k) : "None"; clear.hidden = !k; show(); };
      open.addEventListener("click", () => { panel.hidden = !panel.hidden; open.setAttribute("aria-expanded", String(!panel.hidden)); if (!panel.hidden) { const sp = STICKERS[inp.value]; if (sp && packs.some(x => x.id === sp.pack)) packSel.value = sp.pack; show(); } });
      packSel.addEventListener("change", show);
      grid.addEventListener("click", e => { const b = e.target.closest("[data-k]"); if (b && b.dataset.lock) { toast(edit ? "That's a Pro sticker. Get Pro, or make this a Pro group, to use it." : "That's a Pro sticker. Get Pro to use it."); return; } if (b) { set(b.dataset.k); panel.hidden = true; open.setAttribute("aria-expanded", "false"); } });
      clear.addEventListener("click", () => set(""));
    }
    if (!edit && TPL.length) {
      dlg.querySelectorAll(".grp-tpls [data-tpl]").forEach(b => b.addEventListener("click", () => {
        dlg.querySelectorAll(".grp-tpls [data-tpl]").forEach(x => x.setAttribute("aria-pressed", String(x === b)));
        const t = TPL.find(x => x.id === b.dataset.tpl), f = dlg.querySelector("form");
        if (!t) return;
        const kb = dlg.querySelector(`.grp-kind [data-kind="${t.kind === "project" ? "project" : "study"}"]`); if (kb) kb.click();
        if (t.course) f.elements.course.value = t.course;
        if (f.elements.goal) f.elements.goal.value = t.goal || "";
        if (t.icon && STICKERS[t.icon]) { f.elements.icon.value = t.icon; const cur = $("#giCur"), cl = $("#giClear"); if (cur) cur.innerHTML = stickerSvg(t.icon); if (cl) cl.hidden = false; }
        const nm = f.elements.name; nm.placeholder = `e.g. ${t.name}`; nm.focus();
      }));
    }
    if (!edit) {
      const sh = dlg.querySelector(".sheet"), pick = kind => {
        sh.querySelectorAll(".grp-kind button").forEach(x => x.setAttribute("aria-pressed", String(x.dataset.kind === kind)));
        sh.querySelectorAll("[data-only]").forEach(x => { x.hidden = x.dataset.only !== kind; });
        sh.querySelectorAll(".grp-kind-note").forEach(x => { x.hidden = x.dataset.for !== kind; });
        sh.querySelector(".grp-nm-l").textContent = kind === "project" ? "Project Name" : "Group Name";
        const sv = sh.querySelector("#grpSave"); if (sv) sv.textContent = kind === "project" ? "Create Project" : "Create Group";
        sh.querySelector("input[name=name]").placeholder = kind === "project" ? "e.g. Biology Poster" : "e.g. Biology Study Squad";
      };
      sh.querySelectorAll(".grp-kind button").forEach(x => x.addEventListener("click", () => pick(x.dataset.kind)));
      pick("study");
    }
    if (!edit) return;
    $("#grpNewCode").addEventListener("click", async e => {
      const b = e.currentTarget; busyBtn(b, true);   // (currentTarget is empty again after the wait)
      try { g.invite_code = await api.newCode(g.id); toast(`New invite code: ${g.invite_code}`); newGroupSheet(g); } catch(err) { busyBtn(b, false); toast(err.message); }
    });
    $("#grpDel").addEventListener("click", () => confirmSheet(`Delete ${g.name}?`, "This removes the group, its message board and everything shared in it for all members. Copies people added to their own boards and flashcards stay. You can restore it for 30 days under Recently Deleted Groups.", "Delete Group", async () => {
      try { await api.deleteGroup(g.id); dropGroup(g.id); ui.grp = null; unsubscribe(); render(); toast(`Deleted ${g.name}. You can restore it for 30 days.`); loadGroups(true); } catch(e) { toast(e.message); }
    }));
  }
  function inviteSheet(g){
    if (!g) return;
    if (hubId(g)) { SBHUBS.inviteSheet(hubId(g)); return; }
    rememberWebUrl();
    const me = myFirst(), link = linkFor("group", g.invite_code, me);
    const fk = freeGrpKind(g);
    if (fk === "upgrade" && PLAN.limitNote && (S.members[g.id] || []).length >= freeGrpLim("groupMembers"))
      setTimeout(() => PLAN.limitNote("group", `${g.name} has ${freeGrpLim("groupMembers")} members, the most a free group holds. Upgrade to Pro for groups of up to ${PLAN.proLimits().groupMembers}.`, {reason: `Pro groups hold up to ${PLAN.proLimits().groupMembers} members.`}), 300);
    openSheet(`<div class="sheet">${head("Invite to " + g.name)}<div class="sheet-body">
      <p style="margin:0">Send this link or code to ${isProj(g) ? "your teammates" : "classmates"}. After they sign in to Studyboard, they can join. ${isOwner(g) ? "You can make a new code in Edit Group." : ""}</p>
      ${(() => { if (!fk) return ""; const n = (S.members[g.id] || []).length, lim = freeGrpLim("groupMembers"); return `<div class="grp-note">Free groups hold up to ${lim} members${n >= lim ? " and yours is full" : ` (${n} now)`}. ${freeGrpAct(g, fk, "Pro groups hold up to 100 members.", "for up to 100.")}</div>`; })()}
      <div class="grp-code-big" aria-label="Invite code">${esc(g.invite_code)}</div>
      ${link ? `<div class="grp-link"><input type="text" readonly value="${esc(link)}" aria-label="Invite link" id="grpInvLink"><button type="button" class="btn small" id="grpInvCopy">Copy Link</button></div>` : `<p class="mini" style="margin:0">They can type the code in Studyboard: Groups, then Enter a Code.</p>`}</div>
      <div class="sheet-foot"><button type="button" class="btn" id="grpInvCode">Copy Code</button><span class="spacer"></span><button type="button" class="btn primary" id="grpInvSend">Send Invite</button></div></div>`);
    const what = isProj(g) ? "a group project" : "a study group", forC = g.course ? ` for ${g.course}` : "";
    const why = isProj(g) ? "We split the tasks, share files and see who's done what." : "We share flashcards and quizzes and keep each other on track.";
    const text = `${me ? me + " invited you" : "You're invited"} to ${g.name}, ${what}${forC} on Studyboard. ${why} Join free${link ? "" : ` with the code ${g.invite_code}`}${link ? ` (or use the code ${g.invite_code})` : ""}.`;
    const ic = $("#grpInvCopy"); if (ic) ic.addEventListener("click", () => copyText(link, "Invite link copied"));
    $("#grpInvCode").addEventListener("click", () => copyText(g.invite_code, "Code copied"));
    $("#grpInvSend").addEventListener("click", () => sendText(isProj(g) ? "Group Project Invite" : "Study Group Invite", text, link));
  }
  function shareDeckToGroupSheet(g, pre){
    const ds = decksArr().filter(d => d.cards.length || (d.aiQuizzes || []).length);
    if (!ds.length) { toast("Make a deck with some cards first"); return; }
    const mineIn = new Map((S.items[g.id] || []).filter(x => x.kind === "deck" && x.user_id === myId()).map(x => [x.ref_id, x]));
    openSheet(`<form class="sheet">${head("Share a Deck")}<div class="sheet-body">
      <p style="margin:0">Members can study it right away or add their own copy. They get your cards, not your study progress.</p>
      <fieldset><legend>Deck</legend><div class="check-list grp-pick">${ds.map((d, i) => `<label class="mi-check"><input type="radio" name="deck" value="${esc(d.id)}" ${(pre ? d.id === pre : i === 0) ? "checked" : ""}> <span><b>${esc(d.name)}</b> <span class="mini">${plural(d.cards.length, "card")}${(d.aiQuizzes || []).length ? `, ${plural(d.aiQuizzes.length, "quiz", "quizzes")}` : ""}${mineIn.has(d.id) ? " · already shared, sharing again updates it" : ""}</span></span></label>`).join("")}</div></fieldset>
      ${ds.some(d => (d.aiQuizzes || []).length) ? `<label class="mi-check"><input type="checkbox" name="withQ" checked> Include practice quizzes</label>` : ""}
      ${ds.some(d => picCards(d).length) ? `<p class="mini sh-pics" style="margin:0">Picture cards are left out of group shares. With Pro, share a deck with a link or publish it to include them.</p>` : ""}${rightsBox()}</div>
      <div class="sheet-foot"><span class="spacer"></span><button type="button" class="btn" data-act="close">Cancel</button><button type="button" class="btn primary" data-submit id="grpShareGo">Share With ${esc(g.name.length > 22 ? "Group" : g.name)}</button></div></form>`, fd => {
      const d = state.decks[fd.get("deck")]; if (!d) return false;
      if (!rightsOk()) return false;
      const p = deckPayload(d, !!fd.get("withQ")), b = $("#grpShareGo"); busyBtn(b, true);
      ensureName(async () => {
        try {
          const ex = mineIn.get(d.id);
          if (ex) await api.updateItem(ex.id, {title: str(d.name, 300), data: p}); else await api.addItems([{group_id: g.id, kind: "deck", ref_id: d.id, title: str(d.name, 300) || "Deck", data: p}]);
          if (dlg.open) dlg.close(); toast(ex ? `Updated ${d.name} in ${g.name}` : `Shared ${d.name} with ${g.name}`); loadGroup(g.id);
        } catch(e) { busyBtn(b, false); toast(e.message); }
      }, () => busyBtn(b, false));
      return false;
    });
  }
  // A study group for a class with its due dates and published sets already in it, then the invite link (97-course-setup.js)
  function classGroup(o, btn){
    busyBtn(btn, true);
    ensureName(async () => {
      let gid = "";
      try { gid = await api.createGroup(o.name, o.course); } catch(e) { busyBtn(btn, false); toast(e.message); return; }
      if (o.made) o.made();
      const hid = defaultHidden("study", o.course);
      if (hid.length) { try { await api.updateGroup(gid, {hidden_features: hid}); leanSet(gid, {at: Date.now()}); } catch(e) {} }
      let missed = false;
      const rows = [o.tasks.map(t => ({group_id: gid, kind: "task", ref_id: t.id, title: str(t.title, 300) || "Untitled", data: taskPayload(t)})),
        o.decks.map(d => ({group_id: gid, kind: "deck", ref_id: d.id, title: str(d.name, 300) || "Deck", data: deckPayload(d, true)}))];
      for (const r of rows) if (r.length) { try { await api.addItems(r); } catch(e) { missed = true; } }
      if (dlg.open) dlg.close(); S.groups = null; ui.tab = "groups"; ui.grp = gid; render(); await loadGroups();
      if (missed) toast(`${o.name} is ready, but not everything was shared. Open the group to share the rest.`);
      // (the page drawn just now may already be loading the list, and the call above then left it to that)
      for (let i = 0; i < 40 && !groupOf(gid); i++) await new Promise(r => setTimeout(r, 200));
      const g = groupOf(gid); if (g && ui.grp === gid && !dlg.open) inviteSheet(g);
    }, () => busyBtn(btn, false));
  }
  function shareTasksSheet(g){
    const today = todayISO();
    const all = tasksArr().filter(t => t.status !== "done" && t.due && t.due >= today).sort((a, b) => a.due.localeCompare(b.due) || (a.time || "").localeCompare(b.time || ""));
    const shared = new Set((S.items[g.id] || []).filter(x => x.kind === "task" && x.user_id === myId()).map(x => x.ref_id));
    const pre = matchCourse(g.course), locked = !!String(g.course || "").trim();
    if (locked && !pre) {
      openSheet(`<div class="sheet">${head("Share Deadlines")}<div class="sheet-body"><p style="margin:0">This group is for <b>${esc(g.course)}</b>. Add ${esc(g.course)} to your courses (with that course code) to share its deadlines here.</p></div>
        <div class="sheet-foot"><span class="spacer"></span><button type="button" class="btn primary" data-act="close">OK</button></div></div>`);
      return;
    }
    if (!all.filter(t => !locked || t.courseId === pre).length) { toast(locked ? `You have no upcoming ${g.course} tasks with a due date to share` : "You have no upcoming tasks with a due date to share"); return; }
    const listHtml = cid => { const ts2 = all.filter(t => !cid || t.courseId === cid);
      return ts2.length ? ts2.map(t => { const c = courseOf(t.courseId), done = shared.has(t.id);
        return `<label class="mi-check${done ? " is-done" : ""}"><input type="checkbox" name="t" value="${esc(t.id)}" ${done ? "disabled" : cid ? "checked" : ""}> <span><b>${esc(t.title)}</b> <span class="mini">${esc(fmtShort(t.due))}${t.time ? " " + esc(fmtTime(t.time)) : ""} · ${esc(c ? courseLabel(c) : "General")} · ${esc(t.type)}${done ? " · already shared" : ""}</span></span></label>`; }).join("")
        : `<p class="mini" style="margin:0">No upcoming tasks in this course.</p>`; };
    openSheet(`<form class="sheet">${head("Share Deadlines")}<div class="sheet-body">
      <p style="margin:0">Pick a course's upcoming tasks, or just the ones you want. Members can add them to their own board, and if you change one later, the group's copy updates too.</p>
      ${locked ? `<p class="mini" style="margin:0">Only ${esc(g.course)} deadlines can be shared in this group.</p>` : `<label class="f">Course<select id="grpTC"><option value="">All Courses</option>${coursesArr().map(c => `<option value="${esc(c.id)}" ${c.id === pre ? "selected" : ""}>${esc(c.name)}</option>`).join("")}</select></label>`}
      <div class="check-list grp-pick" id="grpTL">${listHtml(pre)}</div></div>
      <div class="sheet-foot"><span class="spacer"></span><button type="button" class="btn" data-act="close">Cancel</button><button type="button" class="btn primary" data-submit id="grpTGo">Share</button></div></form>`, () => {
      const ids = $$("#grpTL input:checked").map(i => i.value).filter(id => state.tasks[id]);
      if (!ids.length) { toast("Tick the tasks you want to share"); return false; }
      const b = $("#grpTGo"); busyBtn(b, true);
      ensureName(async () => {
        try {
          const rows = await api.addItems(ids.map(id => { const t = state.tasks[id]; return {group_id: g.id, kind: "task", ref_id: t.id, title: str(t.title, 300) || "Untitled", data: taskPayload(t)}; }));
          if (dlg.open) dlg.close(); toast(`Shared ${plural(ids.length, "deadline")} with ${g.name}`);
          if (rows && S.items[g.id]) { S.items[g.id] = rows.concat(S.items[g.id]); indexItems(g.id, S.items[g.id]); patch(g.id); }
          loadGroup(g.id);
        } catch(e) { busyBtn(b, false); toast(e.message); }
      }, () => busyBtn(b, false));
      return false;
    });
    const upd = () => { const n = $$("#grpTL input:checked").length; $("#grpTGo").textContent = n ? `Share ${plural(n, "Deadline")}` : "Share"; };
    const tc = $("#grpTC"); if (tc) tc.addEventListener("change", e => { $("#grpTL").innerHTML = listHtml(e.target.value); upd(); });
    $("#grpTL").addEventListener("change", upd); upd();
  }

  /* Actions */
  // For the chat ("create a study group called P3"): New Group, filled in, for the student to check and create (it needs their account
  // and the internet for the invite code, so it's never made behind their back). false when it can't open here.
  window.SBGRPNEW = (name, project) => {
    try { if (typeof needOnline === "function" && !needOnline("Study Groups Need a Free Account")) return false; newGroupSheet(null);
      setTimeout(() => { const d = document.querySelector("dialog[open]"); if (!d) return;
        if (project) { const b = d.querySelector('.grp-kind [data-kind="project"]'); if (b) b.click(); }
        const i = d.querySelector('input[name="name"]'); if (i && name) { i.value = String(name).slice(0, 80); i.dispatchEvent(new Event("input", {bubbles: true})); } }, 60);
      return true; } catch (e) { return false; }
  };
  // For the chat ("join group ABC123"): Join, with the code filled in
  window.SBGRPJOIN = code => { try { if (typeof needOnline === "function" && !needOnline()) return false; codeSheet(String(code || ""), ""); return true; } catch (e) { return false; } };
  window.SBGRPFAB = () => {
    const g = ui.grp ? groupOf(ui.grp) : null; if (!g || !isProj(g) || !$("#grpDetail")) return null;
    const t = curTab(g);
    return t === "tasks" ? {act: "grp-pt-new", label: "Add Task"} : t === "files" ? {act: "grp-file-new", label: "Add File", id: g.id} : null;
  };
  function openGroup(gid){
    if (dlg.open) dlg.close();
    ui.tab = "groups"; ui.grp = gid || null; render(); window.scrollTo(0, 0);
  }
  const itemOf = id => { for (const k in S.items) { const it = (S.items[k] || []).find(x => x.id === id); if (it) return it; } return null; };
  function itemDeck(it){ const p = cleanPayload(it.data); if (p) p.name = str(it.title, 120) || p.name; return p; }
  function addTaskCopy(it, g){
    const f = taskFields(it.data), p = it.data || {};
    const t = normTask(Object.assign(f, {id: uid(), courseId: matchCourse(p.course), status: "todo", start: f.start || (f.due && f.due < todayISO() ? f.due : todayISO()),
      checklist: (Array.isArray(p.checklist) ? p.checklist : []).slice(0, 50).map(s => ({id: uid(), text: str(s, 400), done: false})).filter(i => i.text.trim()),
      groupRef: {g: g.id, i: it.id, v: it.updated_at, n: g.name}}));
    if (t.start && t.due && t.start > t.due) t.start = t.due;
    applyChanges([{kind: "task", id: t.id, after: t}], `Added ${t.title} to your board`);
  }
  function updateTaskCopy(it, g){
    const t = copyOfTask(it.id); if (!t) return;
    const f = taskFields(it.data), p = it.data || {}, n = Object.assign(clone(t), f);
    const have = new Set((n.checklist || []).map(i => i.text.trim().toLowerCase()));
    (Array.isArray(p.checklist) ? p.checklist : []).slice(0, 50).forEach(s => { s = str(s, 400); if (s.trim() && !have.has(s.trim().toLowerCase())) n.checklist.push({id: uid(), text: s, done: false}); });
    if (n.start && n.due && n.start > n.due) n.start = n.due;
    n.groupRef = Object.assign({}, t.groupRef, {v: it.updated_at, n: g.name});
    applyChanges([{kind: "task", id: t.id, after: n}], `Updated ${n.title} from ${g.name}`);
  }
  function openTask(t){ if (!t) return; if (dlg.open) dlg.close(); taskForm(state.tasks[t.id]); }

  hook("act", (act, el, id) => {
    if (!act.startsWith("grp-") && act !== "fc-share" && act !== "qz-share" && act !== "qz-share-to") return false;
    const g = groupOf(ui.grp);
    switch (act) {
      case "grp-page": openGroup(null); return true;
      // Share With a Group (on Quizzes and Concept Maps): which group, then what to share with it
      case "grp-share-any": {
        const kind = el.dataset.kind === "map" ? "map" : "quiz", what = kind === "map" ? "concept maps" : "quizzes";
        const go = gg => { if (dlg.open) dlg.close(); if (kind === "quiz") shareQuizSheet(gg); else fire("act", "grp-cm-share", Object.assign(document.createElement("button"), {dataset: {}}), gg.id); };
        if (!online()) { toast(`Sign in to share ${what} with a study group.`); return true; }
        if (S.groups == null && !el.dataset.tried) { el.dataset.tried = "1"; loadGroups(true).then(() => { if (el.isConnected) el.click(); }).catch(() => {}); return true; }
        const gs = S.groups || [];
        if (!gs.length) { toast(`Join or start a study group to share ${what}.`, null, {label: "Study Groups", fn: () => openGroup(null)}); return true; }
        if (gs.length === 1) { go(gs[0]); return true; }
        openSheet(`<div class="sheet">${head("Share With a Group")}<div class="sheet-body"><p class="mini" style="margin:0">Which group should get it?</p>
          <div class="sm-opts grp-pick-g">${gs.map(gg => `<button type="button" class="sm-opt" data-act="grp-share-any-to" data-id="${esc(gg.id)}" data-kind="${kind}"><b>${esc(gg.name)}</b><span class="mini">${isProj(gg) ? "Group project" : "Study group"}${gg.course ? " · " + esc(gg.course) : ""}</span></button>`).join("")}</div></div>
          <div class="sheet-foot"><span class="spacer"></span><button type="button" class="btn" data-act="close">Cancel</button></div></div>`);
        return true;
      }
      case "grp-share-any-to": { const gg = groupOf(el.dataset.id); if (!gg) return true; if (dlg.open) dlg.close(); if (el.dataset.kind === "map") fire("act", "grp-cm-share", el, gg.id); else shareQuizSheet(gg); return true; }
      case "grp-to-decks": ui.tab = "flashcards"; ui.fc = null; ui.deckId = null; render(); window.scrollTo(0, 0); return true;
      case "grp-open": openGroup(id); return true;
      case "grp-open-ref": openGroup(id); return true;
      case "grp-back": ui.grp = null; unsubscribe(); render(); window.scrollTo(0, 0); return true;
      case "grp-retry": S.err = ""; if (ui.grp) { delete S.errG[ui.grp]; loadGroup(ui.grp); } else { S.groups = null; loadGroups(); } render(); return true;
      case "grp-code": codeSheet("", ""); return true;
      case "grp-share-menu": openSheet(`<div class="sheet share-menu">${head("Share or Import")}<div class="sheet-body"><div class="sm-list">
          ${window.SBFSHARE && SBFSHARE.menuOpt ? SBFSHARE.menuOpt() : ""}<button type="button" class="sm-opt" data-act="grp-share-pick" data-id="grp-page"><b>Study Groups</b><span class="mini">Share decks with classmates in a group</span></button>
          <button type="button" class="sm-opt" data-act="grp-share-pick" data-id="grp-code"><b>Enter a Share Code</b><span class="mini">Add a deck someone shared with you</span></button>
          <button type="button" class="sm-opt" data-act="grp-share-pick" data-id="grp-import"><b>Import a Deck File</b><span class="mini">A deck file someone sent you</span></button>
        </div></div></div>`); return true;
      case "grp-share-pick": { if (dlg.open) dlg.close(); const k = el && el.dataset.id; if (k === "grp-page") openGroup(null); else if (k === "grp-code") codeSheet("", ""); else if (k === "grp-import") importDeckFile(); return true; }
      case "grp-restore": if (!needOnline()) return true; (async () => {
        const b = (S.binned || []).find(x => x.id === id);
        try { const ok = await api.restoreGroup(id); toast(ok ? `Restored ${b ? b.name : "the group"}` : "That group can't be restored anymore"); } catch(e) { toast(e.message); }
        S.groups = null; loadGroups(); })(); return true;
      case "grp-import": importDeckFile(); return true;
      case "grp-name": if (needOnline("Your Name Needs a Free Account")) nameSheet(false, null); return true;
      case "grp-signup": if (dlg.open) dlg.close(); setTimeout(() => { if (typeof sb !== "undefined" && sb) sbSignInSheet("signup"); else sbAsk(); }, 30); return true;
      case "grp-new": if (needOnline("Study Groups Need a Free Account")) newGroupSheet(null); return true;
      case "grp-edit": if (g && isOwner(g)) newGroupSheet(g); return true;
      case "grp-more-feats": { const gg = groupOf(id); if (!gg || !isOwner(gg)) return true; newGroupSheet(gg); setTimeout(() => { const f = dlg.querySelector(".grp-feats"); if (f) f.scrollIntoView({block: "start", behavior: "smooth"}); }, 60); return true; }
      case "grp-invite": inviteSheet(groupOf(id) || g); return true;
      case "grp-leave": if (g) confirmSheet(`Leave ${g.name}?`, `You'll stop seeing its decks, quizzes, sessions and messages. Anything you added to your own board or flashcards stays. ${isHub(g) ? "You can join again from the course's page." : "You can rejoin with the invite code."}`, "Leave Group", async () => {
        try { await api.removeMember(g.id, myId()); dropGroup(g.id); ui.grp = null; unsubscribe(); render(); toast(`You left ${g.name}`); } catch(e) { toast(e.message); } }); return true;
      case "grp-member-del": { const m = g && (S.members[g.id] || []).find(x => x.user_id === id); if (!m) return true;
        confirmSheet(`Remove ${m.display_name || "This Member"}?`, `They'll stop seeing ${g.name}. What they shared stays unless you remove it. They can't rejoin, even with the invite code.`, "Remove", async () => {
          try { await api.removeMember(g.id, id); S.members[g.id] = (S.members[g.id] || []).filter(x => x.user_id !== id); patch(g.id); toast(`Removed ${m.display_name || "member"}`); } catch(e) { toast(e.message); } }); return true; }
      case "grp-deck-share": { const d = state.decks[id]; if (d) deckShareSheet(d); return true; }
      case "grp-file-deck": { const d = state.decks[id]; if (d) deckFileSheet(d); return true; }
      case "grp-share-copy": { const l = linkFor("deck", id); copyText(l || id, l ? "Link copied" : "Code copied"); return true; }
      case "grp-share-stop": { const s = (S.shares || []).find(x => x.code === id); confirmSheet("Stop Sharing?", stopText(s ? s.name : "this deck", id), "Stop Sharing", () => stopShare(id)); return true; }
      case "grp-share-deck": if (g) shareDeckToGroupSheet(g); return true;
      case "grp-share-tasks": if (g) shareTasksSheet(g); return true;
      case "grp-item-view": { const it = itemOf(id), p = it && itemDeck(it); if (!p) { if (it) toast("That deck couldn't be read."); return true; }
        previewSheet({p, sharer: it.user_id === myId() ? "" : it.author_name, isMine: it.user_id === myId(), item: it, meta: {g: it.group_id, i: it.id, v: it.updated_at, by: it.author_name, n: g ? g.name : ""}}); return true; }
      case "grp-item-add": case "grp-item-study": { const it = itemOf(id), p = it && itemDeck(it); if (!p) return true;
        const ex = copyOfItem(it.id);
        if (ex && act === "grp-item-add") { openDeckCopy(ex); return true; }   // yours already: it opens
        const go = nd => { if (act === "grp-item-study" && nd.cards.length) { ui.tab = "flashcards"; startStudy([nd.id]); } else if (act === "grp-item-study") { const qz = nd.aiQuizzes[0]; if (qz) startAiQuiz(nd.id, qz.id); } };
        if (ex) { go(ex); return true; }
        addDeckCopy(p, {g: it.group_id, i: it.id, v: it.updated_at, by: it.author_name, n: g ? g.name : ""}, matchCourse(p.course) || matchCourse(g && g.course), go, act === "grp-item-add");
        return true; }
      case "grp-item-open": { const d = copyOfItem(id); if (d) openDeckCopy(d); return true; }
      case "grp-item-update": { const it = itemOf(id), d = copyOfItem(id), p = it && itemDeck(it); if (!d || !p) return true;
        const r = mergeDeck(d, p, {v: it.updated_at, by: it.author_name});
        saveDeck(r.nd, mergeMsg(d.name, r));
        if (S.changed[it.group_id]) { S.changed[it.group_id]--; updateNavBadge(); }
        return true; }
      case "grp-item-push": { const it = itemOf(id), d = it && state.decks[it.ref_id]; if (!d) return true;
        const nq = Array.isArray((it.data || {}).quizzes) ? it.data.quizzes.length : 0;
        confirmRights(() => { busyBtn(el, true);
        (async () => { try { const row = await api.updateItem(it.id, {title: str(d.name, 300), data: deckPayload(d, nq > 0 || !(it.data || {}).cards)}); Object.assign(it, row || {}); toast(`Updated ${d.name} for the group`); patch(it.group_id); } catch(e) { busyBtn(el, false); toast(e.message); } })(); });
        return true; }
      case "grp-item-del": { const it = itemOf(id); if (!it) return true;
        confirmSheet("Remove from Group?", `${it.title} disappears from ${g ? g.name : "the group"} for everyone. Copies people already added stay on their own boards.`, "Remove", async () => {
          try { await api.removeItem(it.id); S.items[it.group_id] = (S.items[it.group_id] || []).filter(x => x.id !== it.id); indexItems(it.group_id, S.items[it.group_id]); patch(it.group_id); toast(`Removed ${it.title}`); } catch(e) { toast(e.message); } });
        return true; }
      case "grp-task-add": { const it = itemOf(id); const have = it && copyOfTask(it.id); if (have) { openTask(have); return true; } if (it && g) { addTaskCopy(it, g); ui.tab = "groups"; } return true; }
      case "grp-task-update": { const it = itemOf(id); if (it && g) { updateTaskCopy(it, g); if (S.changed[g.id]) { S.changed[g.id]--; updateNavBadge(); } } return true; }
      case "grp-task-open": openTask(copyOfTask(id)); return true;
      case "grp-report": { const k = el && el.dataset ? el.dataset.kind : ""; if (g && ["message", "item", "member"].includes(k)) reportSheet(g, k, id); return true; }
      case "grp-unblock": unblockUser(id); return true;
      case "grp-color": { const gg = groupOf(id); if (gg) colorSheet(gg, false); return true; }
      case "grp-msg-del": { const m = g && (S.msgs[g.id] || []).find(x => x.id === id); if (!m) return true;
        if (m._out) { outAdd({k: "unpost", gid: g.id, msg: m.id}); msgDrop(g.id, m.id); patch(g.id); toast("Message not sent"); return true; }
        confirmSheet("Delete Message?", "It's removed for everyone in the group.", "Delete", async () => {
          if (offNow()) { outAdd({k: "unpost", gid: g.id, msg: m.id}); msgDrop(g.id, m.id); patch(g.id); return; }
          try { await api.unpost(m.id); msgDrop(g.id, m.id); patch(g.id); } catch(e) { toast(e.message); } });
        return true; }
      case "grp-share-quiz": if (g) shareQuizSheet(g); return true;
      case "fc-share": case "qz-share": {
        const deck = act === "fc-share", ref = deck ? el.dataset.id : el.dataset.deck + ":" + el.dataset.id, gs = S.groups || [];
        const send = gg => deck ? shareDeckToGroupSheet(gg, ref) : shareQuizSheet(gg, ref);
        const linkRow = `<button type="button" data-act="share-link" data-kind="${deck ? "deck" : "quiz"}" data-ref="${esc(ref)}"><span><b>Anyone With the Link</b><span class="sub">A link that opens in any browser, no account needed</span></span></button>`;
        if (!online()) { if (window.SBSHARE) SBSHARE.shareRef(deck ? "deck" : "quiz", ref); else toast(`Sign in to share ${deck ? "decks" : "quizzes"}`); return true; }
        if (S.groups == null && !el.dataset.tried) { el.dataset.tried = "1"; loadGroups(true).then(() => { if (el.isConnected) el.click(); }).catch(() => {}); return true; }
        if (!gs.length) { if (window.SBSHARE) SBSHARE.shareRef(deck ? "deck" : "quiz", ref); else toast(`Join or start a study group to share ${deck ? "decks" : "quizzes"}`, null, {label: "Study Groups", fn: () => openGroup(null)}); return true; }
        const friendRow = window.SBFSHARE ? `<button type="button" data-act="fs-send" data-kind="${deck ? "deck" : "quiz"}" data-ref="${esc(ref)}"><span><b>Your Friends</b><span class="sub">Send it straight to friends, no code needed</span></span></button>` : "";
        openSheet(`<div class="sheet">${head(deck ? "Share Deck" : "Share Quiz")}<div class="sheet-body"><div class="menu-list">${window.SBSHARE ? linkRow : ""}${friendRow}${gs.map(x => `<button type="button" data-act="qz-share-to" data-id="${esc(x.id)}" data-ref="${esc(ref)}" data-kind="${deck ? "deck" : "quiz"}"><span><b>${esc(x.name)}</b>${x.course ? `<span class="sub">${esc(x.course)}</span>` : ""}</span></button>`).join("")}</div></div></div>`);
        return true;
      }
      case "qz-share-to": { const gg = groupOf(el.dataset.id); if (gg) (el.dataset.kind === "deck" ? shareDeckToGroupSheet(gg, el.dataset.ref) : shareQuizSheet(gg, el.dataset.ref)); return true; }
      case "grp-quiz-take": { const it = itemOf(id); if (it) takeQuiz(it); return true; }
      case "grp-quiz-scores": { const it = itemOf(id); if (it) scoresSheet(it); return true; }
      case "grp-score-shown": { setScoreShown(id, el.dataset.v); return true; }
      case "grp-quiz-push": { const it = itemOf(id), src = it && quizSource(it); if (!src) return true;
        confirmRights(() => { busyBtn(el, true);
        (async () => { try { const row = await api.updateItem(it.id, {title: str(src.qz.title, 300) || "Practice Quiz", data: quizPayload(src.qz, src.d.courseId)}); Object.assign(it, row || {}); toast("Updated the quiz for the group"); patch(it.group_id); } catch(e) { busyBtn(el, false); toast(e.message); } })(); });
        return true; }
      case "grp-event-new": if (g) eventSheet(g); return true;
      case "grp-cal-add": { const it = itemOf(id); if (g && it) { calAdd(g, it); patch(g.id); } return true; }
      case "grp-event-edit": { const it = itemOf(id); if (g && it && it.user_id === myId()) eventSheet(g, it); return true; }
      case "grp-rsvp": { const x = g && extOf(g.id), it = itemOf(id); if (!x || !it) return true;
        const status = el.dataset.s, cur = x.rsvps.find(r => r.item_id === id && r.user_id === myId()), next = cur && cur.status === status ? null : status;
        x.rsvps = x.rsvps.filter(r => !(r.item_id === id && r.user_id === myId()));
        if (next) x.rsvps.push({item_id: id, group_id: g.id, user_id: myId(), status: next});
        if (next === "yes") calAdd(g, it, `You're in. ${it.title} is on your calendar.`); else if (cur && cur.status === "yes") calDrop(it);
        patch(g.id);
        outSend({k: "rsvp", gid: g.id, item: id, status: next}, () => api.rsvp(id, next), e => { toast(e.message); loadExtras(g.id); }).then(() => patch(g.id));
        return true; }
      case "grp-tab": showTab(g, el.dataset.t); return true;
      case "grp-lb": if (g) { S.lb[g.id] = el.dataset.m === "quiz" ? "quiz" : "focus"; patch(g.id); } return true;
      case "grp-check-done": { const x = g && extOf(g.id), mine = x && x.checkins.find(c => c.user_id === myId() && c.day === todayISO()); if (!mine) return true;
        const done = !mine.done; let failed = false; mine.done = done; patch(g.id);
        outSend({k: "checkin", gid: g.id, day: mine.day, plan: mine.plan, done}, () => api.checkin(g.id, mine.day, mine.plan, done), e => { failed = true; mine.done = !done; toast(e.message); loadExtras(g.id); })
          .then(ok => { if (done && !failed) toast(ok ? "Nice work. Marked as done." : `Marked as done. ${OUT_PEND}.`); patch(g.id); });
        return true; }
      case "grp-react-open": S.pick = S.pick === id ? "" : id; if (g) patch(g.id); return true;
      case "grp-react": { const x = g && extOf(g.id); if (!x) return true; const kind = el.dataset.k;
        const i = x.reactions.findIndex(r => r.message_id === id && r.user_id === myId() && r.kind === kind);
        if (i >= 0) x.reactions.splice(i, 1); else x.reactions.push({message_id: id, user_id: myId(), kind});
        S.pick = ""; patch(g.id);
        outSend({k: "react", gid: g.id, msg: id, kind, on: i < 0}, () => api.react(id, kind), e => { toast(e.message); loadExtras(g.id); }).then(() => patch(g.id));
        return true; }
      case "grp-pin": { const m = g && msgFind(g.id, id); if (!m) return true;
        const on = !m.pinned; m.pinned = on; patch(g.id);
        outSend({k: "pin", gid: g.id, msg: id, on}, () => api.pin(id, on), e => { m.pinned = !on; toast(e.message); patch(g.id); });
        return true; }
      case "grp-msg-older": { if (!g) return true;
        busyBtn(el, true); S.msgN[g.id] = (S.msgN[g.id] || MSG_STEP) + MSG_STEP;
        loadGroup(g.id).then(() => { busyBtn(el, false); if (document.activeElement === document.body && el.isConnected) el.focus({preventScroll: true}); });
        return true; }
      case "grp-upgrade": if (typeof PLAN !== "undefined" && PLAN) PLAN.openSheet(el.dataset.r || ""); return true;
      case "grp-link-update": { const d = state.decks[id]; if (!d || !d.sharedFrom || !d.sharedFrom.code) return true;
        busyBtn(el, true);
        (async () => { try { const r = await api.getDeck(d.sharedFrom.code); const p = r && cleanPayload(r.data);
          if (!p) { toast("That deck isn't shared anymore."); busyBtn(el, false); return; }
          await takePics(p);
          const m = mergeDeck(state.decks[d.id], p, {v: r.updated_at, by: r.sharer_name}); delete S.linkNew[d.id];
          saveDeck(m.nd, mergeMsg(d.name, m));
        } catch(e) { busyBtn(el, false); toast(e.message); } })();
        return true; }
    }
    return false;
  });

  // Posting to the message board
  document.addEventListener("submit", e => {
    if (!e.target || e.target.id !== "grpPost") return;
    e.preventDefault();
    const gid = e.target.dataset.gid, ta = $("#grpMsgIn"), body = (ta.value || "").trim();
    if (!body) { ta.focus(); return; }
    // A second Ctrl/Cmd+Enter while the first post is on its way would post it twice
    if (S.posting) return;
    const btn = $("button[type=submit]", e.target); busyBtn(btn, true);
    ensureName(async () => {
      S.posting = true;
      // Only the words that were sent are taken out, and only from this group's box: what you typed while it was sending stays
      const rest = v => { const t = String(v || "").trimStart(); return t.startsWith(body) ? t.slice(body.length).trimStart() : String(v || ""); };
      const clear = () => { S.drafts[gid] = rest(S.drafts[gid]); const f = $("#grpPost"), t2 = $("#grpMsgIn"); if (f && t2 && f.dataset.gid === gid) t2.value = rest(t2.value); };
      // offline it waits on this device and shows in the list as sending
      const wait = () => { outAdd({k: "post", gid, tmp: "tmp-m" + uid(), body: body.slice(0, 2000)}); clear(); outApply(gid); patch(gid); };
      if (offNow()) wait();
      else try {
        const row = await api.post(gid, body.slice(0, 2000));
        clear();
        if (row && S.msgs[gid] && !S.msgs[gid].some(x => x.id === row.id)) S.msgs[gid].unshift(row);
        patch(gid);
      } catch(err) { if (netErr(err)) { goOffline(); wait(); if (ui.tab === "groups") render(); } else toast(err.message); }
      S.posting = false;
      busyBtn($("#grpPost button[type=submit]"), false);
    }, () => busyBtn(btn, false));
  });
  // Daily check-in
  document.addEventListener("submit", e => {
    if (!e.target || e.target.id !== "grpCheck") return;
    e.preventDefault();
    const gid = e.target.dataset.gid, x = extOf(gid), plan = String(new FormData(e.target).get("plan") || "").trim().slice(0, 140), day = todayISO();
    if (!x) return;
    const btn = $("button[type=submit]", e.target); busyBtn(btn, true);
    ensureName(async () => {
      const cur = x.checkins.find(c => c.user_id === myId() && c.day === day), done = cur ? cur.done : false;
      const ok = await outSend({k: "checkin", gid, day, plan, done}, () => api.checkin(gid, day, plan, done), err => toast(err.message));
      if (ok || outPend(gid, o => o.k === "checkin" && o.day === day)) {
        if (cur) { cur.plan = plan; cur.updated_at = new Date().toISOString(); } else { x.checkins.push({group_id: gid, user_id: myId(), day, plan, done, updated_at: new Date().toISOString()}); toast(ok ? "Checked in. Have a good session." : `Checked in. ${OUT_PEND}.`); }
        patch(gid);
      }
      busyBtn($("#grpCheck button[type=submit]"), false);
    }, () => busyBtn(btn, false));
  });
  document.addEventListener("input", e => { if (e.target && e.target.id === "grpMsgIn" && ui.grp) S.drafts[ui.grp] = e.target.value; });
  document.addEventListener("keydown", e => {
    const tb = e.target && e.target.closest && e.target.closest("#grpDetail .grp-tabs [role=tab]");
    if (tb && ["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) {
      const all = [...tb.parentNode.querySelectorAll("[role=tab]")], i = all.indexOf(tb), n = all.length;
      const to = all[e.key === "Home" ? 0 : e.key === "End" ? n - 1 : (i + (e.key === "ArrowRight" ? 1 : -1) + n) % n];
      e.preventDefault(); if (showTab(groupOf(ui.grp), to.dataset.t)) to.focus(); return;
    }
    if (e.target && e.target.id === "grpMsgIn" && e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); const f = $("#grpPost"); if (f) f.requestSubmit ? f.requestSubmit() : f.dispatchEvent(new Event("submit", {cancelable: true, bubbles: true})); }
  });

  /* Hooks into the rest of the app */
  hook("menu", () => `<button data-act="grp-page"><span>Study Groups<span class="sub">Share decks, quizzes and deadlines, plan sessions, and compete on a weekly challenge</span></span></button>`);
  // Your focus time and quiz results feed the weekly challenge
  hook("stats-focus", reportSoon);
  hook("ai-quiz-done", e => {
    reportSoon();
    if (!e || e.partial || !online()) return;
    const d = state.decks[e.deckId]; if (!d) return;
    let itemId = "";
    if (d.sharedFrom && d.sharedFrom.q && d.sharedFrom.i) itemId = d.sharedFrom.i;
    else { const ref = e.deckId + ":" + e.quizId; for (const k in S.items) { const it = (S.items[k] || []).find(x => x.kind === "quiz" && x.user_id === myId() && x.ref_id === ref); if (it) { itemId = it.id; break; } } }
    if (!itemId) return;
    const it = itemOf(itemId), gid = (it && it.group_id) || (d.sharedFrom && d.sharedFrom.g);
    const posted = gid && scoresOf(gid, itemId).find(s => s.user_id === myId()), pref = gqPref(itemId);
    if (posted) { postScore(itemId, e.right, e.total, gid, posted.shown === "anon" ? "anon" : "name"); return; }
    if (pref && pref.shown === "private") { gqKeep(itemId, e.right, e.total); return; }
    const ask = () => { if (dlg.open) { dlg.addEventListener("close", () => setTimeout(ask, 350), {once: true}); return; } shareScoreSheet(itemId, e.right, e.total, gid); };
    ask();
  });

  hook("render", tab => {
    checkUser();
    if (tab === "groups") {
      keepTabFocus();
      if (online()) {
        if (S.groups == null && !S.busy && !S.err) loadGroups();
        if (!ui.grp && S.shares == null && !S.sharesBusy) loadShares();
        if (ui.grp) { if (!S.items[ui.grp] && !S.loadingG[ui.grp] && !S.errG[ui.grp]) loadGroup(ui.grp); subscribe(ui.grp); } else unsubscribe();
      }
    } else unsubscribe();
    if (tab === "flashcards") decorateFlashcards();
  });
  // Extra buttons on the Flashcards pages, added after the app draws them
  function decorateFlashcards(){
    if (ui.fc) return;
    const v = $("#view"); if (!v) return;
    const d = ui.deckId && state.decks[ui.deckId];
    if (d) {
      const ra = $(".deck-head .row-actions", v);
      if (ra && !$('[data-act="grp-deck-share"]', ra)) ra.insertAdjacentHTML("beforeend", `<button class="btn" data-act="grp-deck-share" data-id="${esc(d.id)}">${ICON_SHARE}Share</button>`);
      const st = $(".deck-head .deck-stats", v), sf = d.sharedFrom;
      if (st && (sf || d.shared) && !$(".grp-from", v)) {
        const bits = [];
        if (sf) bits.push(`${sf.by ? `From ${esc(sf.by)}'s shared deck` : "From a shared deck"}${sf.n ? ` in ${esc(sf.n)}` : ""}${sf.g ? ` <button class="link-btn" data-act="grp-open-ref" data-id="${esc(sf.g)}">Open Group</button>` : ""}${sf.code && S.linkNew[d.id] ? ` · Updated since you added it <button class="link-btn" data-act="grp-link-update" data-id="${esc(d.id)}">Get Update</button>` : ""}`);
        if (d.shared) bits.push(`Shared with code <span class="grp-code-sm">${esc(d.shared.code)}</span>`);
        st.insertAdjacentHTML("afterend", `<p class="grp-from mini">${bits.join(" · ")}</p>`);
      }
      if (sf && sf.code && online() && !S.linkChecked[d.id]) {
        S.linkChecked[d.id] = 1;
        api.getDeck(sf.code).then(r => { if (r && ts(r.updated_at) > ts(sf.v) + 1000 && !r.is_mine) { S.linkNew[d.id] = 1; if (ui.tab === "flashcards" && ui.deckId === d.id) render(); } }).catch(() => {});
      }
    }
  }

  // Your edits to shared tasks update the group's copy a few seconds later
  hook("changed", changes => {
    const ids = changes.filter(c => c.kind === "task" && c.after).map(c => c.id);
    if (!ids.length || !online()) return;
    const idx = readIdx(); ids.forEach(id => { if (idx[id]) S.pushQ.add(id); });
    if (!S.pushQ.size) return;
    clearTimeout(S.pushT); S.pushT = setTimeout(pushTasks, 2500);
  });

  // A note on tasks copied from a group, linking back to it
  const origTaskForm = taskForm;
  taskForm = function(t, ...rest){
    const r = origTaskForm.call(this, t, ...rest);
    try {
      if (t && t.groupRef && dlg.open && !$(".grp-ref", dlg)) {
        const b = $(".sheet-body", dlg);
        if (b) b.insertAdjacentHTML("afterbegin", `<div class="grp-ref">${ICON_GROUP}<span>Copied from the study group <b>${esc(t.groupRef.n || "")}</b>.</span>${online() ? `<button type="button" class="btn small" data-act="grp-open-ref" data-id="${esc(t.groupRef.g)}">Open Group</button>` : ""}</div>`);
      }
    } catch(e) { console.warn(e); }
    return r;
  };

  // Groups button in the desktop sidebar (phones reach the page from Flashcards and Settings)
  (() => {
    const inn = $("nav.tabs .in"); if (!inn || $('[data-tab="groups"]', inn)) return;
    const b = document.createElement("button");
    b.dataset.tab = "groups"; b.className = "nav-groups"; b.innerHTML = ICON_GROUP + esc(tr("nav.groups", "Groups"));
    // translated with the rest of the menu when the language changes (the English stays in data-i18n-en)
    b.setAttribute("data-i18n", "nav.groups"); b.setAttribute("data-i18n-en", "Groups");
    b.addEventListener("click", () => { if (ui.tab === "groups") { ui.grp = null; unsubscribe(); } }, true);
    inn.insertBefore(b, $("#navPomo", inn) || null);
  })();

  /* Links (?deck=CODE, ?group=CODE) and update checks */
  const PEND = "sb:grpPending";
  let watchT = 0, checked = false, outTicks = 0, askedIn = "";
  function takePending(){ try { const p = JSON.parse(localStorage.getItem(PEND) || "null"); if (p && Date.now() - p.at < 864e5) return p; localStorage.removeItem(PEND); } catch(e) {} return null; }
  // A signed-in account answers the birthday question first (96-usernames.js): an invite that opened at the same moment took
  // its place on screen. The link stays pending meanwhile, so it opens right after; refused, it isn't tried again on this page
  let linkWait = false, linkNo = "";
  function whenReady(fn){
    if (!online() || !(window.SBUNAME && SBUNAME.ageReady)) { fn(); return; }
    const id = myId(); if (linkWait || linkNo === id) return;
    linkWait = true;
    SBUNAME.ageReady().catch(() => true).then(ok => {
      linkWait = false;
      if (!ok) linkNo = id;
      else if (!dlg.open && takePending()) fn();   // (else the next look opens it)
    });
  }
  function tick(){
    const p = takePending();
    const pub = p && window.SBSHARE && SBSHARE.can() && (p.kind === "share" || (p.kind === "deck" && !online()));
    if (pub) { if (!dlg.open) whenReady(() => { try { localStorage.removeItem(PEND); } catch(e) {} SBSHARE.open(p.code); }); }
    else if (p) {
      if (online()) {
        if (!dlg.open) whenReady(() => { try { localStorage.removeItem(PEND); } catch(e) {} if (p.kind === "group") openGroupCode(p.code, p.from); else openDeckCode(p.code); });
      } else {
        const local = (!sbConfig() && sbLocalOnly()) || inPreview();
        // Signed out: ask once, after sign-in has had a moment to finish, and keep the invite so it opens once you're in
        if (!local) outTicks = sbStarting ? 0 : outTicks + 1;
        if (!dlg.open && (local || (outTicks >= 3 && askedIn !== p.kind + p.code))) {
          if (local) { try { localStorage.removeItem(PEND); } catch(e) {} } else askedIn = p.kind + p.code;
          openSheet(`<div class="sheet">${head(p.kind === "group" ? "Study Group Invite" : "Shared Deck")}<div class="sheet-body">
            <p style="margin:0">Someone sent you ${p.kind === "group" ? "an invite to a study group" : "a shared deck"} (code <b>${esc(p.code)}</b>). ${inPreview() ? "Open it on the Studyboard website or in the desktop app to add it." : "Sign in, or create a free Studyboard account, to open it. It opens as soon as you're in."}</p>
            ${p.kind === "group" ? "" : `<p class="mini" style="margin:0">Or ask them to send the deck as a file (Share, then Share as File) and use Import a Deck File.</p>`}</div>
            <div class="sheet-foot">${p.kind === "group" ? "" : `<button type="button" class="btn" data-act="grp-import">Import a Deck File</button>`}<span class="spacer"></span>${inPreview() ? `<button type="button" class="btn primary" data-act="close">OK</button>` : `<button type="button" class="btn" data-act="sb-signin">Sign In</button><button type="button" class="btn primary" data-act="grp-signup">Create a Free Account</button>`}</div></div>`);
        }
      }
    }
    if (!checked && online()) {
      checked = true;
      (async () => {
        try {
          const gs = await api.groups() || []; if (!gs.length) return;
          const n = markChanges(await api.stamps(gs.map(g => g.id)) || []);
          S.newsGroups = gs; updateNavBadge(); newsFetch(true);
          if (n && ui.tab !== "groups") toast(`${plural(n, "shared item")} changed in your study groups`, null, {label: "View", fn: () => openGroup(Object.keys(S.changed).length === 1 ? Object.keys(S.changed)[0] : null)});
        } catch(e) {}
      })();
    }
    if (!takePending() && (checked || !sbConfig() || inPreview())) { clearInterval(watchT); watchT = 0; }
  }
  /* 1.16: Pro groups A Pro group gets the extras below for every member */
  /*GXP-START*/
  const GXP = (() => {
    const DAYMS = 864e5, SLOT = 30 * 60000, SLOTS = 14 * 48;
    function busyHex(from, busy){
      const bits = new Array(SLOTS).fill(0);
      busy.forEach(([a, b]) => { for (let i = Math.max(0, Math.floor((a - from) / SLOT)); i < SLOTS && from + i * SLOT < b; i++) bits[i] = 1; });
      let hex = ""; for (let i = 0; i < SLOTS; i += 4) hex += ((bits[i] << 3) | (bits[i + 1] << 2) | (bits[i + 2] << 1) | bits[i + 3]).toString(16);
      return hex;
    }
    function freeAt(av, a, b){
      if (!av || typeof av.hex !== "string" || !(av.from > 0)) return null;
      for (let t = a; t < b; t += SLOT) {
        const i = Math.floor((t - av.from) / SLOT); if (i < 0 || i >= av.hex.length * 4) return null;
        if ((parseInt(av.hex[i >> 2], 16) >> (3 - (i & 3))) & 1) return false;
      }
      return true;
    }
    function bestTimes(avs, days, minutes, now, n){
      const out = [], len = minutes * 60000;
      days.forEach(d => { for (let m = 8 * 60; m + minutes <= 22 * 60; m += 30) { const a = d.start + m * 60000; if (a < now + 3600000) continue; let free = 0, known = 0; avs.forEach(av => { const f = freeAt(av, a, a + len); if (f !== null) known++; if (f) free++; }); if (known) out.push({start: a, free, total: avs.length, hour: m / 60}); } });
      const pref = h => h >= 10 && h <= 19 ? 0 : 1;
      out.sort((x, y) => y.free - x.free || pref(x.hour) - pref(y.hour) || x.start - y.start);
      const pick = [], days2 = new Set();
      for (const o of out) { const dk = Math.floor(o.start / DAYMS); if (days2.has(dk) && out.some(z => !pick.includes(z) && Math.floor(z.start / DAYMS) !== dk && z.free === o.free)) continue; pick.push(o); days2.add(dk); if (pick.length >= (n || 3)) break; }
      return pick;
    }
    const ROLE_WORDS = {
      lead: /\b(plan|organi[sz]e|coordinat|schedul|integrat|final|submit|check.?in|meet|outline|timeline|budget|manage)/i,
      research: /\b(research|literature|sources?|data|survey|test|experiment|compar|analy[sz]|find|interview|measure|stud(y|ies))/i,
      editor: /\b(edit|proofread|format|citations?|reference|review|polish|revise|grammar|bibliograph|template)/i,
      presenter: /\b(slides?|present|script|video|demo|poster|practice|rehears|speech|pitch|record)/i
    };
    function split(tasks, members, roles, room, rnd){
      const load = {}, out = {}; members.forEach(m => { load[m] = 0; out[m] = []; });
      // (someone who shared no free time at all gets the smallest share; someone who hasn't shared counts as average)
      const cap = m => { const v = room ? room[m] : null; return v == null ? 1 : Math.max(0.25, Number(v) || 0); };
      const r = rnd || (() => 0.5);
      tasks.slice().sort((a, b) => String(a.due || "9999").localeCompare(String(b.due || "9999"))).forEach(t => {
        let best = null, bs = Infinity;
        members.forEach(m => {
          const role = roles && roles[m], match = role && ROLE_WORDS[role] && ROLE_WORDS[role].test(t.title) ? 1 : 0;
          const s = (load[m] + 1) / cap(m) - match * 0.6 + r() * 0.05;
          if (s < bs) { bs = s; best = m; }
        });
        if (best == null) return;
        load[best]++; out[best].push(t.id);
      });
      return out;
    }
    function rubricLines(text){
      const seen = new Set(), out = [];
      String(text || "").replace(/\r/g, "").split("\n").forEach(raw => {
        let l = raw.replace(/\s+/g, " ").trim();
        if (!l) return;
        const bullet = /^([-*•●▪◦–]|\(?\d{1,2}[.)]|\(?[a-hA-H][.)]|\[ ?\])\s+/.test(l),
          // "20 points" anywhere; a percentage only where a rubric puts it ("Thesis (20%)", "Thesis: 20%", "20% Thesis", "Thesis 20%"), not "worth 20% of your grade"
          pts = /\b\d{1,3}\s*(points?|pts|marks?)\b/i.test(l) || /[-–:(|[]\s*\d{1,3}\s*%(?!\s+of\b)|^\d{1,3}\s*%(?!\s+of\b)|\s\d{1,3}\s*%$/.test(l);
        l = l.replace(/^([-*•●▪◦–]|\(?\d{1,2}[.)]|\(?[a-hA-H][.)]|\[ ?\])\s+/, "").replace(/\s*[-–:(]?\s*\d{1,3}\s*(points?|pts|marks?|%)\)?\.?$/i, "").trim();
        // (with its points beside it, a one-word name is a criterion too: "Style", "Voice", "Tone")
        if ((!bullet && !pts) || l.length < (pts ? 2 : 6) || l.length > 200 || /^(page|total|name|date|due)\b/i.test(l)) return;
        const k = l.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim(); if (!k || seen.has(k)) return;
        seen.add(k); out.push(l);
      });
      return out.slice(0, 40);
    }
    function shareTopics(names, members){
      const ms = members.slice().sort();
      return names.map((name, i) => ({id: "t" + (i + 1), name: String(name).trim().slice(0, 80), who: ms.length ? ms[i % ms.length] : ""})).filter(t => t.name);
    }
    function nextWeekly(start, until, now){
      if (!(start > 0)) return null;
      // Counted in days on the calendar, so 5 PM stays 5 PM when the clocks change
      const from = now - 2 * 3600000, at = k => { const d = new Date(start); d.setDate(d.getDate() + 7 * k); return d.getTime(); };
      let k = Math.max(0, Math.floor((from - start) / (7 * DAYMS))); while (at(k) < from) k++;
      const t = at(k);
      if (until && new Date(t) > new Date(until + "T23:59:59")) return null;
      return t;
    }
    // The day something was finished where you are (the server keeps the time in UTC, which is already tomorrow in the evening)
    const dayOf = s => { const d = new Date(s), z = n => String(n).padStart(2, "0"); return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`; };
    function contrib(tasks, members){
      return members.map(m => {
        const mine = tasks.filter(t => !t.deleted && t.assignee_id === m.user_id), done = mine.filter(t => t.status === "done");
        const onTime = done.filter(t => !t.due_at || !t.completed_at || dayOf(t.completed_at) <= String(t.due_at).slice(0, 10)).length;
        return {id: m.user_id, name: m.display_name || "Member", assigned: mine.length, done: done.length, onTime, titles: done.map(t => t.title)};
      });
    }
    return {busyHex, freeAt, bestTimes, split, rubricLines, shareTopics, nextWeekly, contrib, SLOT, SLOTS, ROLE_WORDS};
  })();
  /*GXP-END*/

  S.gpro = S.gpro || {};
  const PAYWALL = () => typeof PLAN !== "undefined" && !!PLAN && PLAN.paywall();
  const meIsPro = () => typeof PLAN === "undefined" || !PLAN || (PLAN.limitsPro ? PLAN.limitsPro() : PLAN.isPro());
  // Pro groups also open to lite accounts (a lite grant or a one-month code)
  const meGroupPro = () => typeof PLAN === "undefined" || !PLAN || (PLAN.groupsPro ? PLAN.groupsPro() : meIsPro());
  // Is this a Pro group
  const gxOn = g => !!g && (!PAYWALL() || !!(S.gpro[g.id] && S.gpro[g.id].active));
  // How many of your groups you've assigned Pro to
  const GX_MAX = 5, gxMine = () => (S.groups || []).filter(x => S.gpro[x.id] && S.gpro[x.id].by && S.gpro[x.id].by === myId()).length;
  const gxWhy = "This is part of Pro groups. When a member with Pro assigns Pro to the group, everyone in it gets this.";
  api.groupPro = ids => q(cli().rpc("group_pro_status", {p_groups: ids}));
  api.sharedRoom = gid => q(cli().rpc("group_shared_room", {p_group: gid}));
  api.setGroupPro = (gid, on) => q(cli().rpc("group_pro_set", {p_group: gid, p_on: on}));
  api.setBadge = on => q(cli().rpc("set_supporter_badge", {p_on: on}));
  // Members with their badge
  const membersBase = api.members;
  api.members = async ids => {
    try { return await q(cli().from("group_members").select("group_id,user_id,role,display_name,joined_at,badge,badge_kind,color,face,face_wear").in("group_id", ids).order("joined_at")); } catch(e000) {}
    try { return await q(cli().from("group_members").select("group_id,user_id,role,display_name,joined_at,badge,badge_kind,color,face").in("group_id", ids).order("joined_at")); } catch(e00) {}
    try { return await q(cli().from("group_members").select("group_id,user_id,role,display_name,joined_at,badge,color,face").in("group_id", ids).order("joined_at")); } catch(e0) {}
    try { return await q(cli().from("group_members").select("group_id,user_id,role,display_name,joined_at,badge,color").in("group_id", ids).order("joined_at")); }
    catch(e) { try { return await q(cli().from("group_members").select("group_id,user_id,role,display_name,joined_at,badge").in("group_id", ids).order("joined_at")); } catch(e2) { return membersBase(ids); } }
  };
  api.setColor = (gid, c) => q(cli().rpc("set_member_color", {p_group: gid, p_color: c}));
  // Your companion and what it's wearing, shared with your groups so they see it as your picture (a server without the wearing part
  // yet gets the companion alone)
  api.setFace = (f, w) => q(cli().rpc("set_my_face_wear", {p_face: f || null, p_wear: w || null})).catch(() => q(cli().rpc("set_my_face", {p_face: f || null})));
  let faceSent = null;
  function syncMyFace(){
    if (!online() || !myId()) return;
    let face = "", wear = ""; try { face = (window.SBCOMP && SBCOMP.current && SBCOMP.current()) || ""; wear = face ? SBCOMP.wearCode() : ""; } catch(e) {}
    if (!/^[a-z0-9-]{1,40}$/.test(face)) face = wear = "";
    const cur = face + (wear ? "|" + wear : "");
    const mine = Object.values(S.members).flat().filter(m => m && m.user_id === myId());
    // also kept on your profile, so friends you share no group with see it: sent once per change, even with no groups
    const PK = "studyboard:faceSent:" + myId(), prof = (() => { try { return localStorage.getItem(PK); } catch(e) { return null; } })();
    const groupsOk = !mine.length || !mine.some(m => "face" in m) || mine.every(m => (m.face || "") === face && (!("face_wear" in m) || (m.face_wear || "") === wear));
    // (a group joined since it was last sent starts without it: sent again, even if it was sent earlier this session)
    if (groupsOk && (faceSent === cur || prof === cur)) return;
    if (!groupsOk && faceSent === cur && Date.now() - (syncMyFace.at || 0) < 60000) return;
    syncMyFace.at = Date.now();
    faceSent = cur;
    api.setFace(face, wear).then(() => { mine.forEach(m => { m.face = face || null; if ("face_wear" in m) m.face_wear = wear || null; }); try { localStorage.setItem(PK, cur); } catch(e) {} }).catch(() => { faceSent = null; });
  }
  hook("render", tab => { if (tab === "groups") setTimeout(syncMyFace, 1200); });
  // changed in the wardrobe: your groups see it without you opening Groups first (once you've settled on something)
  let faceT = 0; addEventListener("sb:companion", () => { clearTimeout(faceT); faceT = setTimeout(syncMyFace, 5000); });
  async function gxLoad(ids){
    ids = (ids || (S.groups || []).map(g => g.id)).filter(Boolean); if (!ids.length || !online()) return;
    const before = JSON.stringify(S.gpro);
    try { const rows = await api.groupPro(ids) || []; rows.forEach(r => { S.gpro[r.group_id] = {active: !!r.active, by: r.by_user || "", byOwner: !!r.by_owner}; }); S.gproErr = ""; }
    catch(e) { S.gproErr = e.setup ? "setup" : e.message; }
    if (ui.tab === "groups" && JSON.stringify(S.gpro) !== before) render();
  }
  const loadGroupsBase = loadGroups;
  loadGroups = async function(quiet){ await loadGroupsBase(quiet); gxLoad(); gxBadgeSync(); };
  const loadGroupBase = loadGroup;
  loadGroup = async function(gid){ await loadGroupBase(gid); gxLoad([gid]); gxAvailRefresh(gid); };
  // The supporter badge follows the setting in Settings > Studyboard Pro
  let badgeDone = false;
  async function gxBadgeSync(force){
    if ((badgeDone && !force) || !online()) return; badgeDone = true;
    // Founders and Early Supporters keep their badge after Pro ends
    const early = window.SBEARLY ? SBEARLY.kind() : null;
    const want = !!(state.settings && state.settings.badge) && (meIsPro() || !!early);
    const kind = want ? early || "pro" : null;
    const mine = Object.values(S.members || {}).flat().filter(m => m.user_id === myId());
    if (!force && mine.every(m => !!m.badge === want && (!("badge_kind" in m) || (m.badge_kind || null) === kind))) return;
    try { await api.setBadge(want); mine.forEach(m => { m.badge = want; m.badge_kind = kind; }); if (ui.tab === "groups" && ui.grp) patch(ui.grp); } catch(e) { }
  }
  hook("pro-badge", () => gxBadgeSync(true));
  hook("early-changed", () => gxBadgeSync(true));
  // Founder (a gold rosette), Early Supporter (a seedling) or Pro (the star)
  const GX_FOUNDER = `<svg class="gx-star gx-founder" viewBox="0 0 24 24" width="17" height="17" role="img" aria-label="Founder"><title>A Founder of Studyboard</title><path d="M8.2 15.5 6 23l3.4-1.6L11 24l1-7.6z" fill="#7C4DDB"/><path d="M15.8 15.5 18 23l-3.4-1.6L13 24l-1-7.6z" fill="#9B6BF0"/><path d="M12 .8l2 1.6 2.6-.4 1 2.4 2.4 1-.4 2.6 1.6 2-1.6 2 .4 2.6-2.4 1-1 2.4-2.6-.4-2 1.6-2-1.6-2.6.4-1-2.4-2.4-1 .4-2.6-1.6-2 1.6-2-.4-2.6 2.4-1 1-2.4 2.6.4z" fill="#F5B82E" stroke="#C98A0B" stroke-width=".8"/><circle cx="12" cy="10" r="5.6" fill="none" stroke="#FFF3CF" stroke-width=".9" opacity=".9"/><path d="M12 5.9l1.1 2.8 3 .2-2.3 1.9.7 2.9-2.5-1.6-2.5 1.6.7-2.9-2.3-1.9 3-.2z" fill="#fff"/></svg>`;
  const GX_EARLY = `<svg class="gx-star gx-early" viewBox="0 0 24 24" width="16" height="16" role="img" aria-label="Early Supporter"><title>An Early Supporter of Studyboard</title><circle cx="12" cy="12" r="11" fill="#1FA58F"/><path d="M12 19v-7" stroke="#fff" stroke-width="2" stroke-linecap="round"/><path d="M12 13c0-3.4-2.3-5.6-5.8-5.6 0 3.4 2.3 5.6 5.8 5.6z" fill="#D9FFF6"/><path d="M12 11.2c0-3 2-5 5.2-5 0 3-2 5-5.2 5z" fill="#fff"/></svg>`;
  function gxBadgeIcon(m){ return m.badge_kind === "founder" ? GX_FOUNDER : m.badge_kind === "early" ? GX_EARLY : GX_STAR; }
  function gxBadgeLabel(m){ return !m || !m.badge ? "" : m.badge_kind === "founder" ? `<span class="grp-badge founder">Founder</span>` : m.badge_kind === "early" ? `<span class="grp-badge early">Early Supporter</span>` : ""; }
  const GX_STAR = `<svg class="gx-star" viewBox="0 0 24 24" width="14" height="14" role="img" aria-label="Supports Studyboard"><title>Supports Studyboard with Pro</title><path d="M12 2l2.9 6.3 6.9.8-5.1 4.7 1.4 6.8L12 17.2 5.9 20.6l1.4-6.8L2.2 9.1l6.9-.8z" fill="#FF8A5C"/></svg>`;

  /* Header chip, and the Pro group box in Members */
  const headBase = headHtml;
  // Assign Pro / Unassign Pro (with a PRO badge) goes in the header's More menu (raMore)
  function gxAssignBtn(g){
    // (one failed check of the group's plan keeps the button as it was: it used to drop out and come back at the next check)
    if (!PAYWALL() || !meGroupPro() || S.gproErr === "setup") return "";
    const st = S.gpro[g.id]; if (!st) return "";
    if (st.by && st.by === myId()) return `<button class="btn gx-assign" data-act="gx-pro-off" data-id="${esc(g.id)}">Unassign Pro ${PRO_BADGE}</button>`;
    if (st.active || gxMine() >= GX_MAX) return "";
    return `<button class="btn gx-assign" data-act="gx-pro-sheet" data-id="${esc(g.id)}">Assign Pro ${PRO_BADGE}</button>`;
  }
  headHtml = g => { let h = headBase(g); const b = gxAssignBtn(g); if (b) h = h.replace(/(<button class="btn primary" data-act="grp-invite"[^>]*>[^<]*<\/button>)/, "$1" + b);
    return gxOn(g) && PAYWALL() ? h.replace('<div class="g2-meta">', '<div class="g2-meta"><span class="gx-chip">Pro Group</span>') : h; };
  function gxProBox(g){
    if (!PAYWALL()) return "";
    const st = S.gpro[g.id] || {}, by = st.by, me = myId();
    if (S.gproErr === "setup") return isOwner(g) ? `<div class="grp-note">Pro groups need the latest <b>supabase-plans.sql</b>. ${esc(srvSetup("This", "supabase-plans.sql"))}</div>` : "";
    if (gxOn(g)) return `<div class="gx-box on"><span class="gx-chip">Pro Group</span><span class="gx-bt">${esc(by === me ? "You assigned Pro to this group." : st.byOwner ? "Pro thanks to the group owner." : by ? `Pro thanks to ${mName(g.id, by)}.` : "A Pro group.")} Everyone here gets the group extras.</span></div>`;
    if (meGroupPro()) return gxMine() >= GX_MAX ? `<div class="gx-box"><span class="gx-bt"><b>All 5 Pro Groups Used</b><span class="mini">You've assigned Pro to ${GX_MAX} groups. Unassign one of them to assign Pro here.</span></span></div>`
      : `<div class="gx-box"><span class="gx-bt"><b>Assign Pro to This Group</b><span class="mini">Everyone here gets Split the Work, Team Deadline, Live Quiz and more, and room for up to 100 members. You've used ${gxMine()} of your ${GX_MAX}.</span></span><button type="button" class="btn small gx-assign" data-act="gx-pro-sheet">Assign Pro</button></div>`;
    return `<div class="gx-box"><span class="gx-bt"><span class="mini">A member with Studyboard Pro can make this a Pro group, with extras for everyone in it.</span></span><button type="button" class="btn small" data-act="grp-upgrade" data-r="${esc(gxWhy)}">About Pro</button></div>`;
  }
  function gxProSheet(g){
    const proj = isProj(g);
    const li = (t, s) => `<li><span class="pf-t"><b>${t}</b><span class="mini">${s}</span></span></li>`;
    openSheet(`<div class="sheet pro-sheet">${head("Assign Pro")}<div class="sheet-body">
      <p style="margin:0">Everyone in <b>${esc(g.name)}</b> gets these, even on the free plan, for as long as you're in the group and have Pro.</p>
      <ul class="pro-feats">${proj ? li("Split the Work", "A fair split of tasks by role and free time") + li("Team Deadline", "An earlier date the group works toward") + li("Rubric Checklist and Review Before Done", "Nothing missed at submission") + li("Contribution Report", "A PDF of who did what, for your instructor") + li("Group Uploads", "Up to 2 GB of group files, from your own storage")
        : li("Split Exam Topics", "Each member covers a topic for everyone") + li("Live Quiz", "Quiz each other live in a session")}${li("Weekly Sessions", "Sessions and meetings that repeat")}${li("Up to 100 members, full chat history", "Instead of 5 members and 60 days")}</ul></div>
      <div class="sheet-foot"><span class="mini">Uses 1 of your ${GX_MAX} Pro groups (${GX_MAX - gxMine()} left). Unassign any time.</span><span class="spacer"></span><button type="button" class="btn gx-assign" data-act="gx-pro-on" data-id="${esc(g.id)}">Assign Pro</button></div></div>`);
  }
  async function gxSetPro(g, on){
    try { await api.setGroupPro(g.id, on); toast(on ? `Pro assigned to ${g.name}` : `Pro unassigned from ${g.name}`); if (dlg.open) dlg.close(); await gxLoad([g.id]); }
    catch(e) { toast(String(e.message || "").replace(/^SB_[A-Z_]+:\s*/, "")); }
  }

  /* Team Deadline (group projects) */
  const teamDue = g => g && GTL.isDay(g.team_due) && gxOn(g) ? String(g.team_due).slice(0, 10) : "";
  function gxTeamCard(g){
    const td = teamDue(g), owner = isOwner(g), today = todayISO();
    if (!td && !owner) return "";
    const left = td ? dayDiff(today, td) : 0, real = GTL.isDay(g.project_due) ? String(g.project_due).slice(0, 10) : "";
    return `<div class="gx-card" id="gxTeam"><div class="gx-ct"><span class="gk-eyebrow">Team deadline</span>${td ? `<b class="gx-big">${left > 1 ? left + " days left" : left === 1 ? "Tomorrow" : left === 0 ? "Today" : "Passed"}</b><span class="mini">${esc(parse(td).toLocaleDateString(undefined, {weekday: "long", month: "long", day: "numeric"}))}${real && real > td ? ` · ${dayDiff(td, real)} day${dayDiff(td, real) === 1 ? "" : "s"} before the real one` : ""}. Everyone's planner aims for it.</span>` : `<span class="mini">Pick a date a few days before the real deadline. Everyone's Today's Plan works toward it, so there's time to check everything.</span>`}</div>${owner ? `<button type="button" class="btn small" data-act="gx-team-set">${td ? "Change" : "Set Team Deadline"}</button>` : ""}</div>`;
  }
  function gxTeamSheet(g){
    const real = GTL.isDay(g.project_due) ? String(g.project_due).slice(0, 10) : "", sug = real ? addDays(real, -3) : addDays(todayISO(), 14);
    openSheet(`<form class="sheet">${head("Team Deadline")}<div class="sheet-body">
      <p style="margin:0">Tasks due later show this date in everyone's planner, so the group finishes early with time to check.</p>
      <label class="f"><span class="lh">Team Deadline</span><input type="date" name="td" value="${esc(teamDue(g) || sug)}" min="${todayISO()}"${real ? ` max="${real}"` : ""}></label>
      ${real ? `<p class="mini" style="margin:0">The real deadline is ${esc(fmtShort(real))}.</p>` : ""}</div>
      <div class="sheet-foot">${teamDue(g) ? `<button type="button" class="btn danger" data-act="gx-team-clear">Remove</button>` : ""}<span class="spacer"></span><button type="button" class="btn" data-act="close">Cancel</button><button type="button" class="btn primary" data-submit>Save</button></div></form>`, fd => {
      const d = String(fd.get("td") || ""); if (!GTL.isDay(d)) return false;
      gxSetTeam(g, d); return true;
    });
  }
  async function gxSetTeam(g, d){
    try { await api.updateGroup(g.id, {team_due: d || null}); g.team_due = d || null; toast(d ? `Team deadline set for ${fmtShort(d)}` : "Team deadline removed"); deriveMineFor(g.id); patch(g.id); }
    catch(e) { toast(/team_due|column/i.test(e.message) ? srvSetup("Team deadlines", "groups.sql") : e.message); }
  }
  function gxTeamMine(gid){
    const g = groupOf(gid), td = teamDue(g); if (!td || !S.mine[gid]) return;
    let ch = false;
    S.mine[gid] = S.mine[gid].map(r => { if (r.status !== "done" && (!r.due || r.due > td)) { ch = true; return Object.assign({}, r, {due: td, teamDue: true}); } return r; });
    if (ch) { persistMine(); decorateBoard(); boardRefresh(); }
  }
  const deriveMineForBase = deriveMineFor;
  deriveMineFor = gid => { deriveMineForBase(gid); gxTeamMine(gid); };
  const loadMineBase = loadMine;
  loadMine = async function(){ const r = await loadMineBase.apply(this, arguments); Object.keys(S.mine || {}).forEach(gxTeamMine); return r; };

  /* Review Before Done (group projects) */
  const reviewerOf = t => t && t.reviewer_id ? t.reviewer_id : "";
  function gxReviewBtns(g, t){
    if (t.status !== "review") return "";
    const me = myId(), canApprove = reviewerOf(t) === me || isOwner(g);
    return `<span class="pt-prio review">${esc(reviewerOf(t) ? `In review: ${reviewerOf(t) === me ? "you" : mName(g.id, reviewerOf(t))}` : "In review")}</span>${canApprove ? `<button type="button" class="btn small primary" data-act="gx-rv-ok" data-id="${esc(t.id)}">Approve</button><button type="button" class="btn small" data-act="gx-rv-back" data-id="${esc(t.id)}">Send Back</button>` : ""}`;
  }
  function gxReviewerField(g, t){
    if (!gxOn(g)) return "";
    const me = myId(), ms = (S.members[g.id] || []).filter(m => m.user_id === me || !S.blocked.has(m.user_id)), cur = reviewerOf(t);
    return `<label class="f"><span class="lh">Reviewer <span class="hint">checks it before it's done</span></span><select name="reviewer"><option value="">No review</option>${ms.map(m => `<option value="${esc(m.user_id)}"${m.user_id === cur ? " selected" : ""}>${esc(m.user_id === me ? "Me" : m.display_name || "Member")}</option>`).join("")}</select></label>`;
  }

  /* Find a Time */
  const availOf = (gid, uid2) => { const it = kindItems(gid, "avail").find(x => x.user_id === uid2); return it && it.data ? {from: Number(it.data.from), hex: String(it.data.hex || ""), at: it.updated_at} : null; };
  const shareKey = gid => "sb:availShare:" + myId() + ":" + gid;
  // How you share
  const shareMode = gid => { try { const v = localStorage.getItem(shareKey(gid)); return v === "1" || v === "auto" ? "auto" : v === "manual" ? "manual" : ""; } catch(e) { return ""; } };
  const sharing = gid => shareMode(gid) === "auto";
  const hourAt = (d, h) => new Date(d).setHours(h, 0, 0, 0);
  // My busy half-hours for 14 days
  function myBusy(){
    const start = parse(todayISO()).getTime(), from = todayISO(), to = addDays(from, 13), busy = [];
    try { schOccurrences(from, to).forEach(o => { if (o.skipped || o.allDay || !o.start || !o.end) return; const a = new Date(`${o.date}T${o.start}`).getTime(), b = new Date(`${o.date}T${o.end}`).getTime(); if (b > a) busy.push([a, b]); }); } catch(e) {}
    const end = parse(addDays(from, 14)).getTime();
    Object.keys(S.ext).forEach(gid => { const x = extOf(gid); if (!x) return; x.rsvps.forEach(r => { const it = r.user_id === myId() && r.status === "yes" ? itemOf(r.item_id) : null; if (it && it.kind === "event" && !calCopy(it.id)) sessTimes(it, start, end).forEach(b => busy.push(b)); }); });
    // (each day by the calendar, not 24 hours after the last: a day the clocks change is 23 or 25 hours long)
    const d0 = new Date(start), at = (i, h) => new Date(d0.getFullYear(), d0.getMonth(), d0.getDate() + i, h).getTime();
    for (let i = 0; i < 14; i++) { busy.push([at(i, 0), at(i, 7)]); busy.push([at(i, 23), at(i + 1, 0)]); }
    return {from: start, hex: GXP.busyHex(start, busy)};
  }
  async function gxShareAvail(gid, quiet, picked){
    const g = groupOf(gid); if (!g) return;   // (Find a Time is free in every group)
    const mine = picked || myBusy(), it = myItem(gid, "avail"), data = {v: 1, from: mine.from, hex: mine.hex};
    try {
      if (it) { const row = await api.updateItem(it.id, {title: "free", data}); Object.assign(it, row || {data}); }
      else { const rows = await api.addItems([{group_id: gid, kind: "avail", ref_id: "", title: "free", data}]); addRows(gid, rows); }
      try { localStorage.setItem(shareKey(gid), picked ? "manual" : "auto"); } catch(e) {}
      if (!quiet) toast("Your free times are shared with the group");
    } catch(e) { if (!quiet) toast(/kind_check|avail/i.test(e.message) ? srvSetup("Find a Time", "groups.sql") : e.message); }
  }
  // Kept fresh: once you've chosen to share
  function gxAvailRefresh(gid){
    const g = groupOf(gid); if (!g || !featOn(g, "findtime") || !sharing(gid)) return;
    const a = availOf(gid, myId()); if (a && Date.now() - ts(a.at) < 12 * 3600000 && a.from === parse(todayISO()).getTime()) return;
    gxShareAvail(gid, true);
  }
  let FT = {mins: 60};
  const ftDay = t => { const d = new Date(t); return `<span class="ft-d"><b>${esc(d.toLocaleDateString(undefined, {weekday: "short"}))}</b><small>${esc(d.toLocaleDateString(undefined, {month: "short", day: "numeric"}))}</small></span>`; };
  function gxFindTime(g){
    const ms = (S.members[g.id] || []).filter(m => m.user_id === myId() || !S.blocked.has(m.user_id));
    const avs = ms.map(m => availOf(g.id, m.user_id)).filter(Boolean), have = ms.filter(m => availOf(g.id, m.user_id)).length, iShare = !!availOf(g.id, myId());
    const today = parse(todayISO()).getTime(), days = Array.from({length: 7}, (_, i) => ({start: new Date(new Date(today).setDate(new Date(today).getDate() + i)).getTime()}));
    const enough = have >= 2;
    const best = enough ? GXP.bestTimes(avs, days, FT.mins, Date.now(), 3) : [];
    const hours = Array.from({length: 14}, (_, i) => 8 + i);
    const cell = (d, h) => { const a = hourAt(d.start, h); let f = 0; avs.forEach(av => { if (GXP.freeAt(av, a, a + 3600000)) f++; }); return f; };
    const grid = avs.length ? `<div class="ft-grid" role="img" aria-label="How many people are free, by day and time"><span></span>${days.map(d => ftDay(d.start)).join("")}${hours.map(h => `<span class="ft-h">${esc(new Date(2001, 0, 1, h).toLocaleTimeString(undefined, {hour: "numeric"}))}</span>${days.map(d => { const f = cell(d, h); return `<span class="ft-c" style="--a:${Math.round(f / Math.max(1, avs.length) * 100)}%" title="${f} of ${avs.length} free"></span>`; }).join("")}`).join("")}</div>` : "";
    openSheet(`<div class="sheet pro-sheet">${head("Find a Time")}<div class="sheet-body">
      ${iShare ? `<div class="pr-row"><span class="mini" style="flex:1">${shareMode(g.id) === "auto" ? "Your free times come from your planner." : "You picked your free times."}</span><button type="button" class="btn small" data-act="gx-ft-mine" data-id="${esc(g.id)}">Edit My Free Times</button></div>` : `<div class="gx-box"><span class="gx-bt"><b>Share Your Free Times</b><span class="mini">${tapWord()} the hours you're free this week. Only free or busy is shared, never what's in your plan.</span></span><button type="button" class="btn small primary" data-act="gx-ft-mine" data-id="${esc(g.id)}">Pick My Free Times</button></div>`}
      <div class="pr-row"><span class="pr-lbl">How Long</span><div class="segb" role="group" aria-label="How long">${[[30, "30 min"], [60, "1 hour"], [120, "2 hours"]].map(([m, l]) => `<button type="button" data-act="gx-ft-len" data-id="${m}" aria-pressed="${FT.mins === m}">${l}</button>`).join("")}</div></div>
      <p class="mini" style="margin:0">${have} of ${ms.length} members shared their free times.${have < ms.length ? " The rest show up once they open Find a Time and share." : ""}${enough ? "" : ` You can add a ${isProj(g) ? "meeting" : "study session"} once at least 2 members have shared.`}</p>
      ${grid}
      ${best.length ? `<h3 class="fsec">Best Times</h3><div class="ft-best" role="radiogroup" aria-label="Best times">${best.map((b, i) => `<button type="button" role="radio" aria-checked="${(FT.pick || 0) === i}" class="pr-kind${(FT.pick || 0) === i ? " on" : ""}" data-act="gx-ft-pick" data-id="${i}"><b>${esc(new Date(b.start).toLocaleString(undefined, {weekday: "short", hour: "numeric", minute: "2-digit"}))}</b><span>${b.free === b.total ? `All ${b.total} free` : `${b.free} of ${b.total} free`}</span></button>`).join("")}</div>` : avs.length ? `<p class="grp-none">No time in the next week works for everyone who shared.</p>` : ""}</div>
      <div class="sheet-foot"><span class="spacer"></span><button type="button" class="btn" data-act="close">Close</button>${best.length ? `<button type="button" class="btn primary" data-act="gx-ft-add" data-id="${esc(g.id)}">${isProj(g) ? "Add to Meetings" : "Add to Sessions"}</button>` : ""}</div></div>`);
    FT.best = best; FT.gid = g.id;
  }
  // Pick your own free hours (the default way to share)
  let PF = null;
  function gxPickFree(g){
    const today = parse(todayISO()).getTime(), days = Array.from({length: 7}, (_, i) => new Date(new Date(today).setDate(new Date(today).getDate() + i)).getTime());
    const hours = Array.from({length: 14}, (_, i) => 8 + i);
    const fromPlan = () => { const mine = myBusy(), on = new Set(); days.forEach((d, di) => hours.forEach(h => { const a = hourAt(d, h); if (a >= Date.now() - 3600000 && GXP.freeAt(mine, a, a + 3600000)) on.add(di + ":" + h); })); return on; };
    let filled = false;
    if (!PF || PF.gid !== g.id) {
      const mine = availOf(g.id, myId()), on = new Set();
      if (mine) days.forEach((d, di) => hours.forEach(h => { const a = hourAt(d, h); if (GXP.freeAt(mine, a, a + 3600000)) on.add(di + ":" + h); }));
      PF = {gid: g.id, on: mine ? on : fromPlan()}; filled = !mine;
    }
    const draw = () => {
      const grid = $("#pfGrid"); if (!grid) return;
      grid.querySelectorAll("[data-pf]").forEach(b => { const v = PF.on.has(b.dataset.pf); b.setAttribute("aria-pressed", String(v)); });
      const n = $("#pfN"); if (n) n.textContent = PF.on.size === 1 ? "1 hour picked" : `${PF.on.size} hours picked`;
    };
    openSheet(`<div class="sheet pro-sheet">${head("Your Free Times")}<div class="sheet-body">
      <p style="margin:0">${filled ? "We filled in your free hours from your planner. " : ""}${tapWord()} or drag across hours to change them. Only free or busy is shared with the group, never what's in your plan.</p>
      <div class="pr-row"><span class="mini" id="pfN" style="flex:1"></span><button type="button" class="btn small" id="pfAuto">Fill In Automatically</button><button type="button" class="btn small" id="pfClear">Clear</button></div>
      <div class="ft-grid pf-grid" id="pfGrid" role="group" aria-label="Your free hours"><span></span>${days.map(ftDay).join("")}${hours.map(h => `<span class="ft-h">${esc(new Date(2001, 0, 1, h).toLocaleTimeString(undefined, {hour: "numeric"}))}</span>${days.map((d, di) => { const past = hourAt(d, h + 1) <= Date.now(); return `<button type="button" class="pf-c" data-pf="${di}:${h}" aria-pressed="false" aria-label="${esc(new Date(hourAt(d, h)).toLocaleString(undefined, {weekday: "long", hour: "numeric"}))}"${past ? " disabled" : ""}></button>`; }).join("")}`).join("")}</div>
      <p class="mini" style="margin:0">Fill In Automatically uses your classes, events and work blocks. ${shareMode(g.id) === "auto" ? "Right now your free times come from your planner automatically." : ""}</p>
    </div><div class="sheet-foot"><button type="button" class="btn" id="pfKeepAuto">Share Automatically Instead</button><span class="spacer"></span><button type="button" class="btn" id="pfBack">Back</button><button type="button" class="btn primary" id="pfSave">Share</button></div></div>`);
    draw();
    const grid = $("#pfGrid"), cellAt = e => { const u = document.elementFromPoint(e.clientX, e.clientY), b = u && u.closest && u.closest("#pfGrid [data-pf]"); return b && !b.disabled ? b : null; };
    let paint = null;
    const put = b => { const k = b.dataset.pf; if (paint.on) PF.on.add(k); else PF.on.delete(k); b.setAttribute("aria-pressed", String(paint.on)); };
    grid.addEventListener("pointerdown", e => { const b = cellAt(e); if (!b || (e.pointerType === "mouse" && e.button !== 0)) return; e.preventDefault(); paint = {on: !PF.on.has(b.dataset.pf), id: e.pointerId}; put(b); try { grid.setPointerCapture(e.pointerId); } catch (err) {} });
    grid.addEventListener("pointermove", e => { if (!paint || e.pointerId !== paint.id) return; const b = cellAt(e); if (b) put(b); });
    const stop = () => { if (paint) { paint = null; draw(); } };
    grid.addEventListener("pointerup", stop); grid.addEventListener("pointercancel", stop); grid.addEventListener("lostpointercapture", stop);
    grid.addEventListener("click", e => { if (e.detail) return; const b = e.target.closest("[data-pf]"); if (!b || b.disabled) return; const k = b.dataset.pf; PF.on.has(k) ? PF.on.delete(k) : PF.on.add(k); draw(); });
    $("#pfClear").addEventListener("click", () => { PF.on.clear(); draw(); });
    $("#pfAuto").addEventListener("click", () => { PF.on = fromPlan(); draw(); toast("Filled in from your planner. Change anything, then Share."); });
    $("#pfBack").addEventListener("click", () => gxFindTime(g));
    $("#pfKeepAuto").addEventListener("click", () => { PF = null; gxShareAvail(g.id).then(() => gxFindTime(g)); });
    $("#pfSave").addEventListener("click", () => {
      if (!PF.on.size) { toast(tapWord() + " at least one hour you're free."); return; }
      const busy = [], start = today, end = today + 14 * 864e5;
      for (let t = start; t < end; t += 3600000) { const di = Math.round((new Date(t).setHours(0, 0, 0, 0) - today) / 864e5), h = new Date(t).getHours(); if (!(di < 7 && PF.on.has(di + ":" + h))) busy.push([t, t + 3600000]); }
      gxShareAvail(g.id, false, {from: start, hex: GXP.busyHex(start, busy)}).then(() => { PF = null; gxFindTime(g); });
    });
  }
  async function gxFtAdd(g){
    const b = FT.best && FT.best[FT.pick || 0]; if (!b) return;
    if ((S.members[g.id] || []).filter(m => availOf(g.id, m.user_id)).length < 2) { toast("At least 2 members need to share their free times first."); return; }
    ensureName(async () => {
      try {
        const rows = await api.addItems([{group_id: g.id, kind: "event", ref_id: "", title: isProj(g) ? "Team meeting" : "Study session", data: {v: 1, type: "event", start: new Date(b.start).toISOString(), mins: FT.mins, where: "", notes: "Picked with Find a Time"}}]);
        addRows(g.id, rows); if (dlg.open) dlg.close(); const when = new Date(b.start).toLocaleString(undefined, {weekday: "short", hour: "numeric", minute: "2-digit"}), where2 = isProj(g) ? "Meetings" : "Sessions";
        if (!(rows && rows[0] && calAdd(g, rows[0], `Added ${when} to ${where2}. It's on your calendar too.`))) toast(`Added ${when} to ${where2}`);
        api.rsvp(rows && rows[0] ? rows[0].id : "", "yes").then(() => loadExtras(g.id)).catch(() => {});
        patch(g.id);
      } catch(e) { toast(e.message); }
    });
  }

  /* Split the Work */
  let SP2 = null;
  function gxSplitSheet(g){
    const x = ptX(g.id); if (!x) { toast("Tasks aren't ready yet. Try again in a moment."); return; }
    const me = myId(), ms = (S.members[g.id] || []).filter(m => m.user_id === me || !S.blocked.has(m.user_id));
    const act = new Set(x.lists.filter(l => !l.archived).map(l => l.id)), open = x.tasks.filter(t => act.has(t.list_id) && !t.deleted && t.status !== "done" && !t.assignee_id && !t._tmp);
    if (!open.length) { toast("Every open task already has someone on it."); return; }
    const roles = {}; ms.forEach(m => { const r = roleOf(g.id, m.user_id); if (r && r !== "custom") roles[m.user_id] = r; });
    const room = {}; ms.forEach(m => { const av = availOf(g.id, m.user_id); if (!av) return; let free = 0; for (let i = 0; i < GXP.SLOTS; i++) { const t = av.from + i * GXP.SLOT, h = new Date(t).getHours(); if (h >= 8 && h < 22 && GXP.freeAt(av, t, t + GXP.SLOT)) free++; } room[m.user_id] = free / 20; });
    const seed = SP2 && SP2.gid === g.id ? SP2.seed + 1 : 1; let s0 = seed * 9301; const rnd = () => { s0 = (s0 * 9301 + 49297) % 233280; return s0 / 233280; };
    const plan = GXP.split(open.map(t => ({id: t.id, title: t.title, due: t.due_at ? String(t.due_at).slice(0, 10) : ""})), ms.map(m => m.user_id), roles, Object.keys(room).length ? room : null, rnd);
    SP2 = {gid: g.id, seed, plan};
    const tt = id => open.find(t => t.id === id);
    openSheet(`<div class="sheet pro-sheet">${head("Split the Work")}<div class="sheet-body">
      <p style="margin:0">${open.length} unassigned task${open.length === 1 ? "" : "s"}, matched to each person's role${Object.keys(room).length ? " and how much free time they shared" : ""}, soonest due first.</p>
      ${ms.map(m => `<div class="gx-split"><div class="gx-sh">${av(m.display_name, m.user_id)}<b>${esc(m.user_id === me ? "You" : m.display_name || "Member")}</b>${roles[m.user_id] ? `<span class="pill">${esc(GK.roleLabel(roles[m.user_id]))}</span>` : ""}<span class="mini">${(plan[m.user_id] || []).length} task${(plan[m.user_id] || []).length === 1 ? "" : "s"}</span></div>${(plan[m.user_id] || []).map(id => `<div class="gx-st">${esc(tt(id).title)}${tt(id).due_at ? ` <span class="mini">${esc(fmtShort(String(tt(id).due_at).slice(0, 10)))}</span>` : ""}</div>`).join("")}</div>`).join("")}</div>
      <div class="sheet-foot"><button type="button" class="btn" data-act="gx-split-again">Try Another Split</button><span class="spacer"></span><button type="button" class="btn primary" data-act="gx-split-go">Assign</button></div></div>`);
  }
  async function gxSplitGo(){
    const g = SP2 && groupOf(SP2.gid); if (!g) return;
    if (dlg.open) dlg.close();
    const all = Object.entries(SP2.plan).flatMap(([who, ids]) => ids.map(id => [id, who]));
    let n = 0, tried = 0;
    for (const [id, who] of all) {
      const x = ptX(g.id), t = x && x.tasks.find(k => k.id === id); if (!t || t.assignee_id) continue;   // gone, or someone took it meanwhile
      tried++; if (await ptMutate(g.id, id, {assignee_id: who})) n++;
    }
    if (!n) { if (!tried) toast("Those tasks already have someone on them."); return; }   // (why one couldn't be assigned was just shown)
    toast(n < tried ? `Assigned ${n} of ${tried} tasks. The rest couldn't be changed.` : `Assigned ${n} task${n === 1 ? "" : "s"}`);
    try { await api.post(g.id, `I split up ${n === 1 ? "an unassigned task" : `${n} unassigned tasks`} with Split the Work. Check Tasks for yours.`); } catch(e) {}
  }

  /* Rubric Checklist */
  let RB = null;
  function gxRubricSheet(g){
    RB = {gid: g.id, lines: []};
    openSheet(`<div class="sheet pro-sheet">${head("Rubric Checklist")}<div class="sheet-body gx-rb">
      <p style="margin:0">Paste the rubric or assignment instructions, or pick the PDF. Each requirement becomes a task, so nothing is missed at submission.</p>
      <label class="f"><span class="lh">Rubric or Instructions</span><textarea data-rb-text rows="6" placeholder="- Introduction states the problem (10 points)&#10;- At least 5 peer-reviewed sources&#10;- Slides are 10 minutes or less"></textarea></label>
      <label class="btn" style="position:relative;overflow:hidden;justify-self:start">Pick a PDF<input type="file" accept="application/pdf,.pdf" data-rb-pdf style="position:absolute;inset:0;opacity:0;cursor:pointer"></label>
      <div data-rb-list></div></div>
      <div class="sheet-foot"><span class="spacer"></span><button type="button" class="btn" data-act="close">Cancel</button><button type="button" class="btn primary" data-act="gx-rb-go" id="gxRbGo" disabled>Add Tasks</button></div></div>`);
    const ta = dlg.querySelector("[data-rb-text]"), pdf = dlg.querySelector("[data-rb-pdf]");
    const draw = () => {
      RB.lines = GXP.rubricLines(ta.value);
      const box = dlg.querySelector("[data-rb-list]"), go = $("#gxRbGo"); if (!box) return;
      box.innerHTML = RB.lines.length ? `<h3 class="fsec">${RB.lines.length} Requirement${RB.lines.length === 1 ? "" : "s"}</h3><ul class="pro-feats">${RB.lines.map((l, i) => `<li><label class="cf-row"><input type="checkbox" data-rb-i="${i}" checked><span>${esc(l)}</span></label></li>`).join("")}</ul>` : ta.value.trim() ? `<p class="mini">No requirements found yet. Put each one on its own line, starting with a dash or a number.</p>` : "";
      if (go) { go.disabled = !RB.lines.length; go.textContent = RB.lines.length ? `Add ${RB.lines.length} Task${RB.lines.length === 1 ? "" : "s"}` : "Add Tasks"; }
    };
    ta.addEventListener("input", draw);
    pdf.addEventListener("change", async () => { const f = pdf.files && pdf.files[0]; if (!f) return; try { const out = await pdfText(new Uint8Array(await f.arrayBuffer())); ta.value = (Array.isArray(out) ? out.join("\n") : String(out || "")).slice(0, 40000); draw(); } catch(e) { toast("Couldn't read that PDF."); } });
  }
  async function gxRubricGo(){
    const g = RB && groupOf(RB.gid); if (!g) return;
    const keep = RB.lines.map((l, i) => ({l, c: dlg.querySelector(`[data-rb-i="${i}"]`)})).filter(k => !k.c || k.c.checked);
    if (!keep.length) return;
    const go = $("#gxRbGo"); if (go) busyBtn(go, true);
    try {
      // (pressed again after some couldn't be added: the same list, and only the ones left)
      const list = RB.list || (RB.list = await api.ptNewList(g.id, "Rubric", g.course || "")); const x = ptX(g.id); if (x && list && !x.lists.some(l => l.id === list.id)) x.lists.push(list);
      const due = teamDue(g) || (GTL.isDay(g.project_due) ? String(g.project_due).slice(0, 10) : "");
      for (const k of keep) {
        if (!await ptAddTask(g.id, list.id, "Check: " + k.l, "", due)) { if (go) busyBtn(go, false); return; }   // ptAddTask said why
        if (k.c) { k.c.checked = false; k.c.disabled = true; }
      }
      if (dlg.open) dlg.close(); toast(`Added ${keep.length} checklist task${keep.length === 1 ? "" : "s"}`);
    } catch(e) { if (go) busyBtn(go, false); toast(e.message); }
  }

  /* Group Templates (kept in your own settings, so they follow you) */
  const tpls = () => (state.settings && Array.isArray(state.settings.grpTemplates) ? state.settings.grpTemplates : []).slice(0, 12);
  // A template keeps the group's setup
  function gxSaveTemplate(g){
    const proj = isProj(g), x = proj ? ptX(g.id) : null;
    let tasks = [];
    if (x) {
      const act = new Set(x.lists.filter(l => !l.archived).map(l => l.id)), due = GTL.isDay(g.project_due) ? String(g.project_due).slice(0, 10) : "";
      tasks = x.tasks.filter(t => act.has(t.list_id) && !t.deleted).sort((a, b) => (a.position || 0) - (b.position || 0)).slice(0, 80).map(t => ({title: str(t.title, 200), off: due && t.due_at ? dayDiff(String(t.due_at).slice(0, 10), due) : null}));
    }
    const t = {id: uid(), name: str(g.name, 60), kind: proj ? "project" : "study", course: str(g.course || "", 80), icon: iconKey(g) || "", hidden: [...hiddenOf(g)].slice(0, 20),
      goal: proj ? 0 : Math.max(0, Number(g.weekly_goal) || 0), tasks, at: Date.now()};
    state.settings = Object.assign({}, state.settings, {grpTemplates: [t].concat(tpls().filter(x2 => x2.name !== t.name)).slice(0, 12)}); saveSettings();
    toast(`Saved ${t.name} as a template${tasks.length ? ` (${tasks.length} tasks)` : ""}. It's in New Group under Start From.`);
  }
  function gxTemplateSheet(g){
    const list = tpls().filter(t => (t.tasks || []).length);
    openSheet(`<div class="sheet pro-sheet">${head("Start From a Template")}<div class="sheet-body">
      ${list.length ? `<ul class="pro-feats">${list.map(t => `<li><span class="pf-t"><b>${esc(t.name)}</b><span class="mini">${t.tasks.length} tasks · saved ${esc(new Date(t.at).toLocaleDateString(undefined, {month: "short", day: "numeric", year: "numeric"}))}</span></span><button type="button" class="btn small primary" data-act="gx-tpl-use" data-id="${esc(t.id)}">Use</button><button type="button" class="x-btn" data-act="gx-tpl-del" data-id="${esc(t.id)}" aria-label="Delete the ${esc(t.name)} template">${CLOSE}</button></li>`).join("")}</ul><p class="mini" style="margin:0">Due dates are set the same number of days before this project's due date.</p>`
        : `<p style="margin:0">No templates yet. In a project, open Overview and choose Save Template.</p>`}</div>
      <div class="sheet-foot"><span class="spacer"></span><button type="button" class="btn" data-act="close">Close</button></div></div>`);
  }
  // A new project made from a template
  function tplTasksWhenReady(gid, id){
    let n = 0;
    const tick = () => { const g = groupOf(gid); if (g && ptX(gid)) { gxUseTemplate(g, id); return; } if (n === 0 && g) { try { loadPT(gid); } catch(e) {} } if (++n < 40) setTimeout(tick, 500); };
    tick();
  }
  async function gxUseTemplate(g, id){
    const t = tpls().find(x => x.id === id); if (!t) return;
    if (dlg.open) dlg.close();
    const due = teamDue(g) || (GTL.isDay(g.project_due) ? String(g.project_due).slice(0, 10) : "");
    try {
      const list = await ptDefaultList(g); if (!list) throw new Error("Couldn't start the task list. Try again.");
      let n = 0;
      for (const k of t.tasks) { if (!await ptAddTask(g.id, list.id, k.title, "", due && k.off != null ? addDays(due, -Math.max(0, k.off)) : "")) break; n++; }
      if (n === t.tasks.length) toast(`Added ${n} tasks from ${t.name}`);
      else if (n) toast(`Added ${n} of ${t.tasks.length} tasks from ${t.name}. The rest couldn't be added.`);   // (with none, ptAddTask said why)
    } catch(e) { toast(e.message); }
  }

  /* Contribution Report (printed or saved as PDF through Studyboard's print page) */
  function gxReport(g){
    const x = ptX(g.id); if (!x) { toast("Tasks aren't ready yet. Try again in a moment."); return; }
    const act = new Set(x.lists.filter(l => !l.archived).map(l => l.id)), tasks = x.tasks.filter(t => act.has(t.list_id));
    const ms = S.members[g.id] || [];
    const rows = GXP.contrib(tasks, ms), real = GTL.isDay(g.project_due) ? String(g.project_due).slice(0, 10) : "";
    const meetings = kindItems(g.id, "minutes").length;
    const html = `<div class="pp-page"><div class="pp-head"><div><h1>Contribution Report</h1><p>${esc(g.name)}${g.course ? " · " + esc(g.course) : ""}</p></div><div class="pp-box">${real ? `Due ${esc(fmtShort(real))}<br>` : ""}${tasks.filter(t => !t.deleted).length} tasks · ${meetings} meeting note${meetings === 1 ? "" : "s"}</div></div>
      <section class="pp-gc"><table><thead><tr><th>Member</th><th>Role</th><th>Tasks done</th><th>On time</th></tr></thead><tbody>${rows.map(r => `<tr><td><b>${esc(r.name)}</b></td><td>${esc(roleName(g.id, r.id) || "")}</td><td>${r.done} of ${r.assigned}</td><td>${r.onTime}</td></tr>`).join("")}</tbody></table></section>
      <h2>What Each Person Finished</h2><div class="pp-plan">${rows.map(r => `<div class="pp-pd"><b>${esc(r.name)}</b><span>${esc(r.titles.slice(0, 14).join(" · ") || "Nothing marked done yet")}</span></div>`).join("")}</div>
      <div class="pp-foot"><span>Made by Studyboard from the group's own tasks and meeting notes. Every member can see this report.</span><span>${esc(new Date().toLocaleDateString(undefined, {month: "long", day: "numeric", year: "numeric"}))}</span></div></div>`;
    if (!(window.SBPRO && SBPRO.printRaw)) { toast("Printing isn't available here."); return; }
    const name = `Contribution Report - ${g.name}`.slice(0, 80);
    openSheet(`<div class="sheet pro-sheet gx-rep-sheet">${head("Contribution Report")}<div class="sheet-body">
      <p class="mini" style="margin:0">A preview of the report. Every member can see it.</p>
      <div class="pr-prev" aria-label="Preview"><div class="pr-scale letter">${html}</div></div></div>
      <div class="sheet-foot"><button type="button" class="btn" id="gxRepSave">Download PDF</button><span class="spacer"></span><button type="button" class="btn" data-act="close">Close</button><button type="button" class="btn primary" id="gxRepPrint">Print</button></div></div>`);
    $("#gxRepSave").addEventListener("click", () => SBPRO.printRaw(html, null, false, {mode: "save", name}));
    $("#gxRepPrint").addEventListener("click", () => SBPRO.printRaw(html, null, false, {mode: "print", name}));
  }

  /* Group Uploads (group projects) */
  const MAXUP = 50 * 1048576;
  function gxUploadsHtml(g){
    const its = kindItems(g.id, "gfile"), me = myId();
    const size = n => n >= 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`;
    return `<section class="grp-sec" id="gxUploads">${secHead(gi('<path d="M12 16V4M7 9l5-5 5 5M4 20h16"/>'), "Group Uploads", its.length || null, `<label class="btn small" style="position:relative;overflow:hidden">Upload<input type="file" data-gx-up="${esc(g.id)}" style="position:absolute;inset:0;opacity:0;cursor:pointer"></label>`)}
      ${its.length ? `<ul class="grp-list">${its.map(it => `<li class="grp-item"><div class="grp-item-main"><b>${esc(it.title)}</b><span class="mini">${esc(size(Number((it.data || {}).size) || 0))} · ${it.user_id === me ? "Added by you" : "Added by " + esc(it.author_name || "a member")}</span></div><div class="grp-item-btns"><button class="btn small" data-act="gx-up-open" data-id="${esc(it.id)}">Open</button>${it.user_id === me ? `<button class="x-btn" data-act="gx-up-del" data-id="${esc(it.id)}" aria-label="Remove ${esc(str(it.title, 60))}">${CLOSE}</button>` : repBtn(it)}</div></li>`).join("")}</ul>`
        : `<p class="grp-none">Files everyone in the group can open: drafts, data, images. Up to 2 GB for the group, counted in the uploader's own storage.</p>`}</section>`;
  }
  async function gxUpload(g, file, ok){
    if (!file) return;
    if (!ok) { confirmRights(() => gxUpload(g, file, true), "file"); return; }
    if (file.size > MAXUP) { toast("Files up to 50 MB can be uploaded to a group."); return; }
    const c = cli(); if (!c || !c.storage) { toast("Uploading needs you to be signed in and online."); return; }
    const safe = (file.name || "file").replace(/[^\w.\-]+/g, "_").slice(-80), path = `${myId()}/g/${g.id}/${uid()}-${safe}`;
    toast(`Uploading ${file.name}…`);
    try {
      const {error} = await c.storage.from(SB_BUCKET).upload(path, file, {contentType: file.type || "application/octet-stream", upsert: false});
      if (error) throw error;
      const rows = await api.addItems([{group_id: g.id, kind: "gfile", ref_id: path, title: str(file.name, 200) || "File", data: {v: 1, path, size: file.size, type: file.type || ""}}]);
      addRows(g.id, rows); patch(g.id); toast(`Uploaded ${file.name}`);
    } catch(e) { const m = String(e && e.message || e); toast(/SB_GROUP_STORAGE/.test(m) ? "This group's uploads are full (2 GB). Remove some files first." : /SB_GROUP_PRO/.test(m) ? "Uploading to a free group needs the newest supabase-plans.sql on the server." : /SB_STORAGE_LIMIT/.test(m) ? "Your file storage is full. Files you upload to a group count in your own storage: delete some, or go Pro for more room." : /SB_NO_FILES/.test(m) ? srvSetup("Group uploads", "plans.sql") : /kind_check/.test(m) ? srvSetup("Group uploads", "groups.sql") : "Couldn't upload that file. Try again."); }
  }
  async function gxOpenUpload(it){
    const c = cli(), p = it && it.data && it.data.path; if (!c || !c.storage || !p) return;
    try { const data = await sbDownload(p, c); saveBlob(it.title || "file", data, data.type || "application/octet-stream"); }
    catch(e) { toast("Couldn't open that file. Check your connection and try again."); }
  }

  /* Split Exam Topics (study groups) */
  function gxTopicsHtml(g){
    const its = kindItems(g.id, "topics").filter(it => it.data && Array.isArray(it.data.topics) && (!it.data.date || it.data.date >= addDays(todayISO(), -2))).slice(0, 3), me = myId();
    const done = (it, tid, who) => kindItems(g.id, "topic").some(x => x.ref_id === it.id && x.title === tid && x.user_id === who && x.data && x.data.done);
    const body = its.map(it => {
      const mine = it.data.topics.filter(t => t.who === me);
      return `<div class="gx-topics">${mine.length ? `<div class="gx-mine"><span class="mini">Your topic for ${esc(it.title)}${it.data.date ? " · " + esc(fmtShort(it.data.date)) : ""}</span><b>${esc(mine.map(t => t.name).join(", "))}</b><span class="mini">Share a note, a deck or a quiz with the group before the exam, then mark it shared.</span><div class="row-actions">${mine.map(t => `<button type="button" class="btn small${done(it, t.id, me) ? "" : " primary"}" data-act="gx-tp-done" data-id="${esc(it.id)}" data-t="${esc(t.id)}">${done(it, t.id, me) ? "Shared ✓" : mine.length > 1 ? "Mark " + esc(str(t.name, 30)) + " Shared" : "Mark as Shared"}</button>`).join("")}</div></div>` : ""}
        <ul class="gx-tlist" aria-label="Who covers what for ${esc(it.title)}">${it.data.topics.map(t => `<li>${t.who ? av(mName(g.id, t.who), t.who) : ""}<span class="gx-tn"><b>${esc(t.name)}</b><span class="mini">${esc(t.who === me ? "You" : t.who ? mName(g.id, t.who) : "Nobody yet")}</span></span><span class="pill${done(it, t.id, t.who) ? " gx-ok" : ""}">${done(it, t.id, t.who) ? "Shared" : "Not yet"}</span></li>`).join("")}</ul>
        ${canRemove(g, it) ? `<div class="row-actions">${rmBtn(it, it.title + " topics")}</div>` : ""}</div>`;
    }).join("");
    return `<section class="grp-sec" id="gxTopics">${secHead(gi('<path d="M4 19V5M4 19h16M8 15l4-4 3 3 5-6"/>'), "Split Exam Topics", its.length || null, `<button class="btn small" data-act="gx-tp-new" data-id="${esc(g.id)}">Split an Exam</button>`)}
      ${body || `<p class="grp-none">Before a big exam, give each member a topic to summarize for everyone.</p>`}</section>`;
  }
  function gxTopicsSheet(g){
    const ms = (S.members[g.id] || []).filter(m => m.user_id === myId() || !S.blocked.has(m.user_id)).map(m => m.user_id);
    const gcid = String(g.course || "").trim() ? matchCourse(g.course) : null;
    const exams = tasksArr().filter(t => MILESTONE(t.type) && t.status !== "done" && t.due && t.due >= todayISO() && (gcid === null || (gcid && t.courseId === gcid))).sort((a, b) => a.due.localeCompare(b.due)).slice(0, 8);
    const ex = exams[0], topics = ex && ex.prep && Array.isArray(ex.prep.topics) ? ex.prep.topics.map(t => t.name) : [];
    openSheet(`<form class="sheet">${head("Split Exam Topics")}<div class="sheet-body">${REQ_NOTE}
      <label class="f"><span class="lh">Exam ${REQ}</span><input type="text" name="exam" required maxlength="120" list="gxExams" value="${esc(ex ? ex.title : "")}" placeholder="e.g. BIO 201 Midterm"><datalist id="gxExams">${exams.map(t => `<option value="${esc(t.title)}"></option>`).join("")}</datalist></label>
      <label class="f"><span class="lh">Date <span class="hint">optional</span></span><input type="date" name="date" value="${esc(ex ? ex.due : "")}"></label>
      <label class="f"><span class="lh">Topics ${REQ} <span class="hint">one per line</span></span><textarea name="topics" rows="6" required data-noenter placeholder="Cellular respiration&#10;Photosynthesis&#10;Cell membranes">${esc(topics.join("\n"))}</textarea></label>
      <p class="mini" style="margin:0">Topics are shared out in turn between the ${ms.length} member${ms.length === 1 ? "" : "s"}.</p></div>
      <div class="sheet-foot"><span class="spacer"></span><button type="button" class="btn" data-act="close">Cancel</button><button type="button" class="btn primary" data-submit id="gxTpGo">Split Topics</button></div></form>`, fd => {
      const exam = str(String(fd.get("exam") || "").trim(), 120), date = String(fd.get("date") || ""), names = String(fd.get("topics") || "").split("\n").map(x => x.trim()).filter(Boolean).slice(0, 30);
      if (!exam || !names.length) return false;
      const data = {v: 1, date: GTL.isDay(date) ? date : "", topics: GXP.shareTopics(names, ms)};
      ensureName(async () => {
        try { const rows = await api.addItems([{group_id: g.id, kind: "topics", ref_id: "", title: exam, data}]); addRows(g.id, rows); if (dlg.open) dlg.close(); toast(`Split ${names.length} topics`); patch(g.id); }
        catch(e) { toast(/kind_check/.test(e.message) ? srvSetup("Split Exam Topics", "groups.sql") : e.message); }
      });
      return false;
    });
  }
  async function gxTopicDone(g, itemId, tid){
    const ex = kindItems(g.id, "topic").find(x => x.ref_id === itemId && x.title === tid && x.user_id === myId());
    try {
      if (ex) { const row = await api.updateItem(ex.id, {data: {v: 1, done: !(ex.data && ex.data.done)}}); Object.assign(ex, row || {}); }
      else { const rows = await api.addItems([{group_id: g.id, kind: "topic", ref_id: itemId, title: tid, data: {v: 1, done: true}}]); addRows(g.id, rows); }
      patch(g.id);
    } catch(e) { toast(e.message); }
  }

  /* Live Quiz (study groups) */
  const LQ = {gid: "", ch: null, ok: false, host: false, item: null, i: 0, reveal: false, answers: {}, mine: null, live: null, seen: ""};
  /* SECURITY: any group member can broadcast on the channel */
  const lqInt = (v, lo, hi) => { const x = Math.floor(Number(v)); return Number.isFinite(x) ? Math.min(hi, Math.max(lo, x)) : lo; };
  const lqClean = p => {
    if (!p || typeof p !== "object") return null;
    const n = lqInt(p.n, 1, 30), options = (Array.isArray(p.options) ? p.options : []).slice(0, 10).map(o => str(o, 200));
    const ints = a => Array.isArray(a) ? a.slice(0, 10).map(x => lqInt(x, 0, 100000)) : null;
    return {item: str(p.item, 80), title: str(p.title, 200), i: lqInt(p.i, 0, n - 1), n, stem: str(p.stem, 400), options, reveal: p.reveal === true,
      correct: ints(p.correct), counts: ints(p.counts), answered: lqInt(p.answered, 0, 100000), host: str(p.host, 60)};
  };
  const quizQs = it => { const p = it && it.data && cleanQuizPayload(it.data); return p ? (p.quiz.questions || []).filter(x => (x.type === "single" || x.type === "multi") && Array.isArray(x.options) && x.options.length >= 2).slice(0, 30) : []; };
  function lqConnect(g){
    const c = cli(); if (!c || !c.channel || !gxOn(g) || isProj(g)) return;
    if (LQ.ch && LQ.gid === g.id) return;
    lqDisconnect();
    LQ.gid = g.id;
    const ch = c.channel("sbquiz:" + g.id, {config: {private: true, broadcast: {self: false, ack: false}}});
    ch.on("broadcast", {event: "state"}, m => { const p = lqClean(m && m.payload); if (!p || LQ.host) return; LQ.live = Object.assign(p, {at: Date.now()}); const key = p.item + ":" + p.i; if (key !== LQ.seen) { LQ.mine = null; LQ.seen = key; } lqDraw(); });
    ch.on("broadcast", {event: "end"}, () => { if (LQ.host) return; Object.assign(LQ, {live: null, mine: null, seen: ""}); lqDraw(); });
    ch.on("broadcast", {event: "ans"}, m => { const p = m && m.payload; if (!LQ.host || !p || p.i !== LQ.i || typeof p.u !== "string") return; LQ.answers[p.u] = Number(p.c); lqSend(); lqDraw(); });
    ch.on("broadcast", {event: "hello"}, () => { if (LQ.host) lqSend(); });
    try { ch.subscribe(st => { if (st === "SUBSCRIBED") { LQ.ok = true; try { ch.send({type: "broadcast", event: "hello", payload: {}}); } catch(e) {} } else if (st === "CHANNEL_ERROR" || st === "TIMED_OUT") LQ.ok = false; lqDraw(); }); } catch(e) {}
    LQ.ch = ch;
  }
  function lqDisconnect(){ const c = cli(); if (LQ.ch && c) { try { c.removeChannel(LQ.ch); } catch(e) {} } Object.assign(LQ, {gid: "", ch: null, ok: false, host: false, item: null, live: null}); }
  function lqSend(){
    if (!LQ.host || !LQ.ch || !LQ.item) return;
    const qs = quizQs(LQ.item), q = qs[LQ.i]; if (!q) return;
    const counts = q.options.map((o, k) => Object.values(LQ.answers).filter(v => v === k).length);
    try { LQ.ch.send({type: "broadcast", event: "state", payload: {item: LQ.item.id, title: LQ.item.title, i: LQ.i, n: qs.length, stem: str(q.stem, 400), options: q.options.map(o => str(o, 200)), reveal: LQ.reveal, correct: LQ.reveal ? q.correct : null, counts: LQ.reveal ? counts : null, answered: Object.keys(LQ.answers).length, host: S.name || ""}}); } catch(e) {}
  }
  // The host is done: everyone else's question closes too
  function lqEnd(){ if (LQ.ch) { try { LQ.ch.send({type: "broadcast", event: "end", payload: {}}); } catch(e) {} } Object.assign(LQ, {host: false, item: null}); lqDraw(); }
  setInterval(() => { if (LQ.host) lqSend(); }, 8000);
  function lqHtml(g){
    if (isProj(g)) return "";
    const quizzes = kindItems(g.id, "quiz").filter(it => quizQs(it).length);
    const live = LQ.gid === g.id && LQ.live && Date.now() - LQ.live.at < 30000 ? LQ.live : null;
    let body = "";
    if (LQ.host && LQ.gid === g.id && LQ.item) {
      const qs = quizQs(LQ.item), q = qs[LQ.i];
      body = `<div class="lq-card"><span class="mini">You're hosting · Question ${LQ.i + 1} of ${qs.length} · ${Object.keys(LQ.answers).length} answered</span><b class="lq-stem">${esc(q.stem)}</b><ol class="lq-opts">${q.options.map((o, k) => `<li class="${LQ.reveal && (q.correct || []).includes(k) ? "right" : ""}">${esc(o)}${LQ.reveal ? ` <span class="mini">${Object.values(LQ.answers).filter(v => v === k).length}</span>` : ""}</li>`).join("")}</ol>
        <div class="row-actions"><button type="button" class="btn primary" data-act="gx-lq-next">${LQ.reveal ? (LQ.i < qs.length - 1 ? "Next Question" : "Finish") : "Show the Answer"}</button><button type="button" class="btn" data-act="gx-lq-stop">End Quiz</button></div></div>`;
    } else if (live) {
      body = `<div class="lq-card"><span class="mini">${esc(live.host || "A member")} is running a live quiz · Question ${live.i + 1} of ${live.n}</span><b class="lq-stem">${esc(live.stem)}</b><div class="lq-opts btns">${(live.options || []).map((o, k) => `<button type="button" class="pr-kind${LQ.mine === k ? " on" : ""}${live.reveal && (live.correct || []).includes(k) ? " right" : live.reveal && LQ.mine === k ? " wrong" : ""}" data-act="gx-lq-ans" data-id="${k}"${live.reveal ? " disabled" : ""}><b>${esc(o)}</b>${live.reveal && live.counts ? `<span>${live.counts[k]} chose this</span>` : ""}</button>`).join("")}</div>${live.reveal ? `<p class="mini" style="margin:0">${LQ.mine == null ? "The answer is shown." : (live.correct || []).includes(LQ.mine) ? "You got it." : "Not this time."}</p>` : ""}</div>`;
    } else body = quizzes.length ? `<p class="grp-none">Quiz each other live: one person hosts, everyone answers on their own device.</p>` : `<p class="grp-none">Share a quiz with the group first, then run it live here.</p>`;
    return `<section class="grp-sec" id="gxLive">${secHead(gi('<circle cx="12" cy="12" r="9"/><path d="M10 8.5l5 3.5-5 3.5z"/>'), "Live Quiz", null, !LQ.host && quizzes.length ? `<button class="btn small" data-act="gx-lq-start" data-id="${esc(g.id)}" aria-label="Host a Live Quiz">Host a Quiz</button>` : "")}${LQ.gid === g.id && !LQ.ok && LQ.ch ? `<p class="mini">Connecting…</p>` : ""}${body}</section>`;
  }
  const lqDraw = () => { const g = groupOf(LQ.gid); if (g && ui.tab === "groups" && ui.grp === g.id) swapEl("gxLive", lqHtml(g)); };
  function lqStartSheet(g){
    const quizzes = kindItems(g.id, "quiz").filter(it => quizQs(it).length);
    openSheet(`<div class="sheet pro-sheet">${head("Host a Live Quiz")}<div class="sheet-body"><p style="margin:0">Everyone with the group open answers on their own device. Only multiple-choice questions are used.</p>
      <ul class="pro-feats">${quizzes.map(it => `<li><span class="pf-t"><b>${esc(it.title)}</b><span class="mini">${plural(quizQs(it).length, "question")}</span></span><button type="button" class="btn small primary" data-act="gx-lq-go" data-id="${esc(it.id)}">Start</button></li>`).join("")}</ul></div>
      <div class="sheet-foot"><span class="spacer"></span><button type="button" class="btn" data-act="close">Cancel</button></div></div>`);
  }

  /* Weekly sessions and meetings */
  const occStart = it => { const d = it.data || {}, t0 = ts(d.start); return d.repeat && d.repeat.weekly ? GXP.nextWeekly(t0, d.repeat.until || "", Date.now()) : t0; };

  /* Where it all shows */
  function gxPane(g, k){
    const proj0 = isProj(g);
    const ftSec = (k === "meetings" || (!proj0 && k === "sessions") || (proj0 && k === "overview" && !featOn(g, "meetings"))) ? (() => { const proj = proj0; return featOn(g, "findtime") ? `<section class="grp-sec gx-find" id="gxFind"><button type="button" class="gx-find-row" data-act="gx-ft" data-id="${esc(g.id)}"><span class="gx-find-ic" aria-hidden="true">${gi('<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M8 3v4M16 3v4M3 10h18M12 13v3l2 1"/>')}</span><span class="gx-find-t"><b>Find a Time</b><span class="mini">${proj ? "See when every teammate is free and pick a meeting time that works for all of you." : "See when everyone is free and pick a time to study together."}</span></span><svg class="gx-find-go" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></button></section>` : ""; })() : "";
    // Group Uploads work in every group project: each file counts in its uploader's own storage
    if (!gxOn(g)) return k === "members" ? `<div id="gxPro">${gxProBox(g)}</div>` : proj0 && k === "files" ? (featOn(g, "uploads") ? gxUploadsHtml(g) : "") : ftSec;
    const proj = isProj(g);
    if (k === "members") return `<div id="gxPro">${gxProBox(g)}</div>`;
    if (proj && k === "overview") return ftSec + `<div id="gxOver" class="gx-over">${gxTeamCard(g)}<div class="gx-tools">${featOn(g, "split") ? `<button type="button" class="btn small" data-act="gx-split" data-id="${esc(g.id)}">Split Work</button>` : ""}${featOn(g, "report") ? `<button type="button" class="btn small" data-act="gx-report" data-id="${esc(g.id)}">Contribution Report</button>` : ""}<button type="button" class="btn small" data-act="gx-tpl-save" data-id="${esc(g.id)}">Save Template</button></div></div>`;
    if (proj && k === "tasks") return `<div id="gxTasks" class="gx-tools">${featOn(g, "rubric") ? `<button type="button" class="btn small" data-act="gx-rubric" data-id="${esc(g.id)}">Rubric Checklist</button>` : ""}${featOn(g, "split") ? `<button type="button" class="btn small" data-act="gx-split" data-id="${esc(g.id)}">Split Work</button>` : ""}<button type="button" class="btn small" data-act="gx-tpl" data-id="${esc(g.id)}">Start From Template</button></div>`;
    if (proj && k === "files") return featOn(g, "uploads") ? gxUploadsHtml(g) : "";
    if (k === "meetings" || (!proj && k === "sessions")) return ftSec + (proj || !featOn(g, "livequiz") ? "" : lqHtml(g));
    if (!proj && k === "study") return featOn(g, "topics") ? gxTopicsHtml(g) : "";
    return "";
  }
  const panesBase = panesHtml;
  panesHtml = g => panesBase(g).replace(/(<div class="grp-pane" data-pane="(\w+)"[^>]*>)/g, (m, open, k) => open + gxPane(g, k));
  const patchBase = patch;
  patch = gid => {
    patchBase(gid);
    const g = groupOf(gid), root = $("#grpDetail"); if (!g || !root || root.dataset.gid !== gid) return;
    [["gxPro", "members"], ["gxOver", "overview"], ["gxUploads", "files"], ["gxTopics", "study"], ["gxLive", "sessions"]].forEach(([id, k]) => {
      const el = document.getElementById(id); if (!el) return;
      const html = id === "gxLive" ? lqHtml(g) : gxPane(g, k);
      if (id === "gxPro" || id === "gxOver" || id === "gxUploads" || id === "gxTopics" || id === "gxLive") { const t = document.createElement("div"); t.innerHTML = html; const n = t.querySelector("#" + id); if (!n) return; const key = drawKey(n.outerHTML); if (drawnSame(el, key)) return; el.replaceWith(n); drawnAs(n, key); }
    });
    if (gxOn(g) && !isProj(g) && featOn(g, "livequiz")) lqConnect(g);
  };
  const unsubscribeBase = unsubscribe;
  unsubscribe = function(){ unsubscribeBase(); if (!LQ.host) lqDisconnect(); };

  document.addEventListener("change", e => {
    const inp = e.target && e.target.closest && e.target.closest("[data-gx-up]"); if (!inp) return;
    const g = groupOf(inp.dataset.gxUp); if (g && inp.files && inp.files[0]) gxUpload(g, inp.files[0]);
    inp.value = "";
  });
  hook("act", (act, el, id) => {
    if (!act.startsWith("gx-")) return false;
    const g = groupOf(id) || groupOf(ui.grp);
    const need = () => { if (g && gxOn(g)) return true; if (typeof PLAN !== "undefined" && PLAN) PLAN.openSheet(gxWhy); return false; };
    switch (act) {
      case "gx-pro-sheet": if (g) gxProSheet(g); return true;
      case "gx-pro-on": if (g) gxSetPro(g, true); return true;
      case "gx-pro-off": if (g) confirmSheet("Unassign Pro?", "The group keeps everything, but its group extras and bigger limits end, and you can assign Pro to another group.", "Unassign", () => gxSetPro(g, false)); return true;
      case "gx-team-set": if (g && isOwner(g) && need()) gxTeamSheet(g); return true;
      case "gx-team-clear": if (g && isOwner(g)) { if (dlg.open) dlg.close(); gxSetTeam(g, ""); } return true;
      case "gx-split": if (g && need()) gxSplitSheet(g); return true;
      case "gx-split-again": { const g2 = SP2 && groupOf(SP2.gid); if (g2) gxSplitSheet(g2); return true; }
      case "gx-split-go": gxSplitGo(); return true;
      case "gx-report": if (g && need()) gxReport(g); return true;
      case "gx-rubric": if (g && need()) gxRubricSheet(g); return true;
      case "gx-rb-go": gxRubricGo(); return true;
      case "gx-tpl-save": if (g && (!isProj(g) || need())) gxSaveTemplate(g); return true;
      case "gx-tpl": if (g && need()) gxTemplateSheet(g); return true;
      case "gx-tpl-use": { const gg = groupOf(ui.grp); if (gg) gxUseTemplate(gg, id); return true; }
      case "gx-tpl-del": { state.settings = Object.assign({}, state.settings, {grpTemplates: tpls().filter(t => t.id !== id)}); saveSettings(); const gg = groupOf(ui.grp); if (gg) gxTemplateSheet(gg); return true; }
      case "gx-ft": if (g) gxFindTime(g); return true;
      case "gx-ft-share": if (g) gxShareAvail(g.id).then(() => { if (dlg.open && dlg.querySelector(".ft-grid,.gx-box")) gxFindTime(g); }); return true;
      case "gx-ft-len": { FT.mins = [30, 60, 120].includes(Number(id)) ? Number(id) : 60; FT.pick = 0; const gg = groupOf(FT.gid); if (gg) gxFindTime(gg); return true; }
      case "gx-ft-pick": { FT.pick = Number(id) || 0; const gg = groupOf(FT.gid); if (gg) gxFindTime(gg); return true; }
      case "gx-ft-add": if (g) gxFtAdd(g); return true;
      case "gx-ft-mine": if (g) gxPickFree(g); return true;
      case "gx-up-open": { const it = itemOf(id); if (it) gxOpenUpload(it); return true; }
      case "gx-up-del": { const it = itemOf(id); if (!it || it.user_id !== myId()) return true;
        confirmSheet(`Remove ${str(it.title, 60)}?`, "It's deleted for everyone in the group.", "Remove", async () => { try { const c = cli(); if (c && c.storage && it.data && it.data.path) await c.storage.from(SB_BUCKET).remove([it.data.path]); await api.removeItem(it.id); const gg = groupOf(it.group_id); S.items[it.group_id] = (S.items[it.group_id] || []).filter(x => x.id !== it.id); if (gg) patch(gg.id); toast("Removed"); } catch(e) { toast(e.message); } });
        return true; }
      case "gx-tp-new": if (g && need()) gxTopicsSheet(g); return true;
      case "gx-tp-done": { const gg = groupOf(ui.grp); if (gg) gxTopicDone(gg, id, el.dataset.t); return true; }
      case "gx-lq-start": if (g && need()) lqStartSheet(g); return true;
      case "gx-lq-go": { const it = itemOf(id), gg = it && groupOf(it.group_id); if (!gg) return true; if (dlg.open) dlg.close(); lqConnect(gg); Object.assign(LQ, {host: true, item: it, i: 0, reveal: false, answers: {}}); lqSend(); lqDraw(); return true; }
      case "gx-lq-next": { if (!LQ.host || !LQ.item) return true; const qs = quizQs(LQ.item); if (!LQ.reveal) LQ.reveal = true; else if (LQ.i < qs.length - 1) { LQ.i++; LQ.reveal = false; LQ.answers = {}; } else { lqEnd(); toast("Live quiz finished"); return true; } lqSend(); lqDraw(); return true; }
      case "gx-lq-stop": lqEnd(); return true;
      case "gx-lq-ans": { if (!LQ.live || LQ.live.reveal || !LQ.ch) return true; LQ.mine = Number(id); try { LQ.ch.send({type: "broadcast", event: "ans", payload: {i: LQ.live.i, c: LQ.mine, u: myId()}}); } catch(e) {} lqDraw(); return true; }
      case "gx-rv-ok": { const t = ptTaskOf(id); if (t) ptMutate(t.group_id, id, {status: "done"}); return true; }
      case "gx-rv-back": { const t = ptTaskOf(id); if (t) ptMutate(t.group_id, id, {status: "doing"}); return true; }
    }
    return false;
  });
  window.SBGXP = GXP;

  const gxCss = document.createElement("style");
  gxCss.textContent = `
.btn.gx-assign{background:linear-gradient(135deg,#FFB443,#FF5C8A)!important;color:#fff!important;border-color:transparent!important;font-weight:700}
.btn.gx-assign::before{display:none!important}
.btn.gx-assign:hover{filter:brightness(1.06)}
.gx-chip{background:linear-gradient(135deg,#FFB443,#FF5C8A);color:#fff;border-radius:6px;padding:2px 7px;font:800 .62rem var(--display);letter-spacing:.08em;align-self:center;text-transform:uppercase;white-space:nowrap}
.gx-box{display:flex;align-items:center;gap:12px;border:1px solid var(--line);background:var(--surface);border-radius:12px;padding:10px 12px;margin:0 0 12px}
.gx-box.on{background:color-mix(in srgb,#FFB443 10%,var(--surface))}
#gxPro > .gx-box,#gxPro > .grp-note{margin:0}   /* in a group's tab the sections' own 16px gap spaces it, as between the other sections */
#gxPro:empty{display:none}
.gx-bt{display:grid;gap:2px;flex:1;min-width:0}
.gx-tools{display:flex;flex-wrap:wrap;gap:8px;margin:0}
/* the project overview's and Tasks tab's three tools share one line on a phone, each as wide as its words */
@media (max-width:639px){:is(.gx-over > .gx-tools,#gxTasks.gx-tools){flex-wrap:nowrap;gap:5px}:is(.gx-over > .gx-tools,#gxTasks.gx-tools) > .btn{flex:1 1 auto;min-width:0;padding-inline:6px;font-size:.84rem;white-space:nowrap;justify-content:center}}
@media (max-width:389px){:is(.gx-over > .gx-tools,#gxTasks.gx-tools) > .btn{padding-inline:4px;font-size:.78rem}}
.gx-over{display:flex;flex-direction:column;gap:16px}   /* the same 16px above and below the tool buttons as the panes around them */
.gx-over>.gx-card{margin:0}
.gx-card{display:flex;align-items:center;gap:12px;border:1px solid var(--line);background:var(--surface);border-radius:12px;box-shadow:var(--shadow);padding:12px 14px;margin:0 0 10px}
.gx-ct{display:grid;gap:2px;flex:1;min-width:0}
.gx-big{font:600 1.25rem var(--display)}
.gx-star{vertical-align:-2px;margin-left:4px}
.gx-star.gx-founder{vertical-align:-3px;margin-left:5px}
.grp-badge.founder{position:relative;overflow:hidden;color:#2A1650;background:linear-gradient(115deg,#FFA8D6 0%,#8FE6FF 20%,#C3A8FF 40%,#FFE58A 60%,#93FFD0 80%,#FFA8D6 100%);background-size:250% 100%;box-shadow:inset 0 0 0 1px rgba(255,255,255,.75),0 0 0 1px rgba(124,77,219,.35),0 1px 4px rgba(124,77,219,.25);animation:gx-holo 6s linear infinite}
.grp-badge.founder::after{content:"";position:absolute;inset:0;pointer-events:none;background:linear-gradient(105deg,transparent 38%,rgba(255,255,255,.8) 50%,transparent 62%);background-size:300% 100%;mix-blend-mode:soft-light;animation:gx-shine 3.4s ease-in-out infinite}
@keyframes gx-holo{to{background-position:250% 0}}
@keyframes gx-shine{0%{background-position:150% 0}55%,100%{background-position:-150% 0}}
@media (prefers-reduced-motion:reduce){.grp-badge.founder,.grp-badge.founder::after{animation:none}}
html[data-mo-calm] .grp-badge.founder,html[data-mo-calm] .grp-badge.founder::after{animation:none}
.grp-badge.early{background:color-mix(in srgb,#1FA58F 20%,var(--surface));color:color-mix(in srgb,#0B5B4F 85%,var(--ink))}
@media (prefers-color-scheme:dark){:root:not([data-theme=light]) .grp-badge.early{color:#9DEBDD}}
:root[data-theme=dark] .grp-badge.early{color:#9DEBDD}
.gx-split{border:1px solid var(--line);border-radius:12px;padding:10px 12px;background:var(--surface);display:grid;gap:6px}
.gx-sh{display:flex;align-items:center;gap:8px}
.gx-sh .mini{margin-left:auto}
.gx-st{font-size:.92rem;padding-left:34px}
.gx-topics{display:grid;gap:10px;margin-bottom:12px}
.gx-mine{display:grid;gap:4px;background:var(--navy,#0E2A56);color:#fff;border-radius:12px;padding:12px 14px}
.gx-mine .mini{color:#C9D7F2}
.gx-mine b{font:600 1.1rem var(--display)}
.gx-mine .btn:not(.primary){background:transparent;color:#fff;border-color:rgba(255,255,255,.45)}
.gx-tlist{list-style:none;margin:0;padding:0}
.gx-tlist li{display:flex;align-items:center;gap:10px;padding:8px 0;border-top:1px solid var(--line)}
.gx-tlist li:first-child{border-top:0}
.gx-tn{display:grid;flex:1;min-width:0}
.pill.gx-ok{background:color-mix(in srgb,var(--leaf) 18%,var(--surface));border-color:color-mix(in srgb,var(--leaf) 40%,var(--line))}
.pt-prio.review{background:color-mix(in srgb,#7A4FD6 14%,var(--surface));color:#5B3BB0}
.ft-grid{display:grid;grid-template-columns:auto repeat(7,minmax(0,1fr));gap:3px;font-size:.72rem;color:var(--muted);align-items:center}
.ft-d{text-align:center;display:grid;line-height:1.15}
.ft-d b{font-weight:700;color:var(--ink)}
.ft-d small{font-size:.66rem}
.ft-h{padding-right:6px;white-space:nowrap}
.ft-c{height:20px;border-radius:4px;background:color-mix(in srgb,var(--accent) var(--a),var(--soft))}
.ft-best{display:grid;gap:8px}
.lq-card{display:grid;gap:10px;border:1px solid var(--line);background:var(--surface);border-radius:12px;padding:12px 14px}
.lq-stem{font:600 1.1rem/1.35 var(--display)}
.lq-opts{margin:0;padding-left:1.2em;display:grid;gap:6px}
.lq-opts.btns{padding:0}
.lq-opts li.right{font-weight:700;color:var(--leaf)}
.pr-kind.right{border:2px solid var(--leaf)}
.pr-kind.wrong{border:2px solid var(--late)}
`;
  document.head.appendChild(gxCss);

  // The "..." menus in groups
  const closeMenus = keep => document.querySelectorAll("details.grp-more[open]").forEach(d => { if (d !== keep) d.open = false; });
  document.addEventListener("pointerdown", e => { const d = e.target.closest && e.target.closest("details.grp-more"); closeMenus(d); }, true);
  document.addEventListener("click", e => { const b = e.target.closest && e.target.closest("details.grp-more[open] [data-act]"); if (b) setTimeout(() => { const d = b.closest("details"); if (d) d.open = false; }, 0); }, true);
  document.addEventListener("keydown", e => { if (e.key !== "Escape") return; const d = document.querySelector("details.grp-more[open]"); if (d) { d.open = false; const sm = d.querySelector("summary"); if (sm) sm.focus(); e.stopPropagation(); } }, true);
  document.addEventListener("toggle", e => { const d = e.target; if (d && d.matches && d.matches("details.grp-more") && d.open) closeMenus(d); }, true);
  window.SBGROUPS = {myName: () => myFirst(), rowColor, navBadge: () => updateNavBadge(),
    // open a group you just joined some other way (a Course Hub from a course page), reading the group list again
    openFresh: async gid => { if (!gid) return; S.groups = null; openGroup(gid); try { await loadGroups(); } catch (e) {} }, known: () => Array.isArray(S.groups) ? S.groups.length : null, probe: async () => online() ? ((await api.groups()) || []).length : null,
    // a shared deck, note or quiz link is waiting to open: the welcome sheet waits for it (01-accounts.js), so a first-time
    // visitor sees what was shared first, then the welcome and setup
    sharePending: () => { const p = takePending(); return !!p && (p.kind === "deck" || p.kind === "share") && !!window.SBSHARE && SBSHARE.can(); }};
  // For 97-sharing.js (public links and the Course Library)
  window.SBGROUPS.share = {setBlocked, localQuiz, reportBoard: (gid, bid, info) => { const g = groupOf(gid); if (g) reportSheet(g, "board", bid, info); }, picCards, picNote, proOn, attachPics, picErr, rightsBox, rightsOk, confirmRights, online, cli, myId, ensureName, rememberWebUrl, linkFor, normCode, cleanPayload, cleanQuizPayload, quizPayload, deckPayload, addDeckCopy, deckCopy, classGroup, needOnline, previewSheet,
    deckShareSheet, matchCourse, codeKey, copyText, sendText, busyBtn, hashOf, loadingSheet, myName: () => S.name || "",
    // the Assign Pro sheet for a group (from its call card)
    proSheet: gid => { const g = groupOf(gid); if (g) gxProSheet(g); },
    // a group's Pro status, for the call card: on, who gave it (a member), and what you could do about it ("assign", "full", "upgrade")
    groupPro: gid => { const g = groupOf(gid); if (!g) return null; const x = S.gpro[gid] || {};
      let on = true, mine = false, room = true; try { on = gxOn(g); mine = meGroupPro(); room = gxMine() < GX_MAX; } catch(e) {}
      const by = x.by ? (S.members[gid] || []).find(m => m.user_id === x.by) : null;
      return {on, by: x.by || "", byName: x.by === myId() ? "you" : by ? (by.display_name || "") : "", act: on ? "" : mine ? (room ? "assign" : "full") : "upgrade"}; },
    // members of a group (for who has a shared whiteboard) and the groups you're in
    members: gid => (S.members[gid] || []).map(m => ({id: m.user_id, name: m.display_name || "", color: m.color || "", role: m.role || "member"})),
    // a member's picture as the group shows it (their companion in their colour, or initials)
    avatar: (gid, id, name, face) => av(name, id, gid, face),
    // Settings > Account > Profile (display name and username together)
    profile: () => { if (needOnline("Your Name Needs a Free Account")) ensureName(() => nameSheet(false, null)); },
    // a member's colour in a group, so a Study Together room shows each person in the same colour as the group does
    hue: (gid, id, name) => memberHue(gid, id, name),
    // open a group on its Whiteboards tab
    openBoards: gid => { if (!gid) return; S.tab[gid] = "boards"; openGroup(gid); },
    // load a group's members (names, colours, companions) when the group page hasn't yet
    // force: ask again even when the list is already here (someone may have joined since)
    loadMembers: async (gid, force) => { if (!gid || !online()) return false; if (!force && (S.members[gid] || []).length) return false; try { const ms = await api.members([gid]); if (ms && ms.length) { S.members[gid] = ms; return true; } } catch (e) {} return false; },
    groupsReady: async () => { if (!Array.isArray(S.groups)) await loadGroups(); },
    groups: () => (Array.isArray(S.groups) ? S.groups : []).map(g => ({id: g.id, name: g.name, kind: g.kind || "study", course: g.course || ""}))};
  hook("boot", () => {
    try {
      const u = new URL(location.href), dk = u.searchParams.get("deck"), gp = u.searchParams.get("group"), sh = u.searchParams.get("shared"), fr = fromParam(u.searchParams.get("from"));
      if (dk || gp || sh) {
        const {code} = normCode(dk || gp || sh);
        if (code) localStorage.setItem(PEND, JSON.stringify(Object.assign({kind: dk ? "deck" : sh ? "share" : "group", code, at: Date.now()}, fr ? {from: fr} : {})));
        u.searchParams.delete("deck"); u.searchParams.delete("group"); u.searchParams.delete("shared"); u.searchParams.delete("from");
        history.replaceState(history.state, "", u.pathname + u.search + u.hash);
      }
    } catch(e) {}
    watchT = setInterval(tick, 1500);
    setTimeout(tick, 600);
  });
  // Start watching again after you sign in later
  setInterval(() => { if (!watchT && (takePending() || !checked) && online()) watchT = setInterval(tick, 1500); }, 20000);
})();


