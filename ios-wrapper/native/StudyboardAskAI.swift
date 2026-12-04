// UNTESTED: written without compiler access, against Apple's iOS 26/27 SDK documentation. Build it in Xcode 27 and try it on an
// iPhone with Apple Intelligence (see "Ask Studyboard" in ios-wrapper/README-IOS.md for the checks).
//
// Ask Studyboard: an open question about your work ("what should I do first tonight?", "do I have anything for chem this week?",
// "how am I doing in bio?", "when are my chem professor's office hours?"), answered by Apple's on-device model with the app closed. Siri (and Shortcuts, and the new Siri on
// iOS 27, which can pass the whole question) runs this intent; the model reads the same on-device copy the other Siri answers use
// (SBSiriData.swift: tasks, marks and grades if allowed, courses, the next two weeks of classes, today's plan) and answers in a
// sentence or two, spoken. It also searches everything else the student has in Studyboard, on the phone (StudyboardAskSearch.swift):
// notes, whiteboards, calendar events, task details, teachers' feedback, announcements, syllabi, the text inside their files, lecture
// transcripts and flashcards, so "what did my notes say about mitosis?" or "what's the late policy in the bio syllabus?" work too.
// Without Apple Intelligence (or below iOS 26) it still answers from those: the day asked about, or the passage that matches best.
// Nothing leaves the phone. Only Apple's own on-device model, never the cloud: it's quick, works offline,
// and a student's grades never go anywhere.
//
// Its Siri phrases ("Ask Studyboard", then Siri asks for the question) are in StudyboardShortcuts.swift, in the slot Assignment
// Grade had (Apple allows 10). It's also in the Shortcuts app. Without Apple Intelligence, or below iOS 26, it says so, and the set
// questions (What's Due, Next Class, and the rest) still work. StudyboardShortcuts.swift needs this file to build.
//
// Add to the App target with the other Siri files (Xcode: File > Add Files to "App", untick "Copy items if needed", tick App).
import AppIntents
import Foundation
#if canImport(FoundationModels)
import FoundationModels
#endif

// (not marked iOS 26 itself: it's in StudyboardShortcuts, which runs on every iOS the app supports; below iOS 26 it says what it needs)
struct AskStudyboardIntent: AppIntent {
    static let title: LocalizedStringResource = "Ask Studyboard"
    static let description = IntentDescription("Ask anything about your assignments, classes, plan and grades. Apple Intelligence answers on your iPhone, from what's in Studyboard.")
    static let openAppWhenRun: Bool = false
    // what's due and your marks are private: Siri asks for Face ID or the passcode first on a locked phone
    static let authenticationPolicy: IntentAuthenticationPolicy = .requiresAuthentication

    @Parameter(title: "Question", requestValueDialog: IntentDialog("What do you want to know?"))
    var question: String

    static var parameterSummary: some ParameterSummary {
        Summary("Ask Studyboard \(\.$question)")
    }

    init() {}

    func perform() async throws -> some IntentResult & ProvidesDialog & ReturnsValue<String> {
        let q = question.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !q.isEmpty else { return .result(value: "", dialog: IntentDialog("What do you want to know?")) }
        guard let snap = SBAsk.snapshot() else { return .result(value: SBAsk.noData, dialog: IntentDialog(stringLiteral: SBAsk.noData)) }
        // below iOS 26 there's no Apple model: an answer straight from the student's things when there is one
        let said: String
        if #available(iOS 26.0, *) { said = await SBAskAI.answer(q, snap) } else { said = SBAskAI.withoutModel(q, snap, ctx: SBAskAI.context(q, snap)) ?? SBAskAI.needsNewer }
        return .result(value: said, dialog: IntentDialog(stringLiteral: said))
    }
}

enum SBAskAI {
    static let needsNewer = "I need Apple Intelligence on iOS 26 or later to answer that. You can still ask me what's due, your next class, or your grade in a course."
    static let notReady = "I need Apple Intelligence to answer that. Turn it on in Settings, under Apple Intelligence & Siri. You can still ask me what's due, your next class, or your grade in a course."
    static let failed = "I couldn't work that out just now. Try asking what's due, or open \(SBSay.name)."

    // what the question is about and the passages that match it: worked out once per question
    struct Ctx {
        let plan: SBAskPlan
        let hits: [SBHit]
    }
    static func context(_ q: String, _ snap: SBSnapshot, now: Date = Date()) -> Ctx {
        let plan = SBAskRoute.plan(q, snap: snap, now: now)
        return Ctx(plan: plan, hits: SBSearch.search(q, prefer: plan.courses, limit: 10))
    }

    @available(iOS 26.0, *)
    static func answer(_ q: String, _ snap: SBSnapshot, now: Date = Date()) async -> String {
        let ctx = context(q, snap, now: now)
        #if canImport(FoundationModels)
        let model = SystemLanguageModel.default
        guard case .available = model.availability, model.supportsLocale(Locale.current) else { return withoutModel(q, snap, ctx: ctx, now: now) ?? notReady }
        // the model's whole memory holds the instructions, the student's data, the question and the answer: the data gets what's left
        let room = max(1800, (model.contextSize - 1000) * 3)
        let data = facts(snap, q: q, ctx: ctx, now: now, room: room)
        let prompt = { (d: String) in "STUDENT DATA:\n\(d)\n\nQUESTION: \(q)" }
        let opts = GenerationOptions(temperature: 0.2)
        do {
            let session = LanguageModelSession(instructions: instructions(now: now, grades: snap.grades))
            let r = try await session.respond(to: prompt(data), options: opts)
            let a = clean(r.content)
            return a.isEmpty ? (withoutModel(q, snap, ctx: ctx, now: now) ?? failed) : a + SBSay.staleNote(snap, now: now)
        } catch {
            let code = StudyboardOnDeviceAIPlugin.code(for: error)
            // Siri runs this with the app in the background, where the model can be busy for a moment: once more after a second
            if code == "rateLimited" || code == "concurrent" {
                try? await Task.sleep(nanoseconds: 1_200_000_000)
                let s2 = LanguageModelSession(instructions: instructions(now: now, grades: snap.grades))
                if let r = try? await s2.respond(to: prompt(data), options: opts) {
                    let a = clean(r.content)
                    if !a.isEmpty { return a + SBSay.staleNote(snap, now: now) }
                }
                return withoutModel(q, snap, ctx: ctx, now: now) ?? "I'm a bit busy right now. Try again in a moment."
            }
            if code == "context" {
                // too much after all: once more with half the data
                let s2 = LanguageModelSession(instructions: instructions(now: now, grades: snap.grades))
                if let r = try? await s2.respond(to: prompt(facts(snap, q: q, ctx: ctx, now: now, room: room / 2)), options: opts) {
                    let a = clean(r.content)
                    if !a.isEmpty { return a + SBSay.staleNote(snap, now: now) }
                }
            }
            if code == "guardrail" || code == "refusal" { return "I can only help with your schoolwork in \(SBSay.name)." }
            if code == "unavailable" || code == "language" { return withoutModel(q, snap, ctx: ctx, now: now) ?? notReady }
            return withoutModel(q, snap, ctx: ctx, now: now) ?? failed
        }
        #else
        return withoutModel(q, snap, ctx: ctx, now: now) ?? notReady
        #endif
    }

    static func instructions(now: Date, grades: Bool) -> String {
        let f = DateFormatter()
        f.locale = Locale.current
        f.setLocalizedDateFormatFromTemplate("EEEEMMMMdyyyyjmm")
        return """
        You are Studyboard, a student's school planner, answering through Siri, out loud. It is now \(f.string(from: now)).
        Answer the QUESTION using only the STUDENT DATA. Never make up assignments, dates, classes, events, marks, or what a note or file says.
        The data can include PASSAGES found in the student's own notes, files, calendar events, task details, teachers' feedback, announcements and syllabi, each numbered with where it's from. When you use one, say where it's from in a few words ("your Lecture 5 slides say", "your teacher's comment on the lab report says", "the syllabus says").
        If the data doesn't answer it, say so in one sentence and suggest opening Studyboard to search everything.
        Reply in one to three short, friendly spoken sentences (up to four when explaining what a note or file says): no lists, no bullet points, no markdown, no emoji.
        Say dates as words ("tomorrow", "on Friday"), and times the way people say them.
        For "what should I do" questions, pick what's overdue or due soonest first, then what's flagged as important, and say why briefly.
        \(grades ? "" : "Grades are turned off: if asked about marks or grades, say they're turned off in Studyboard's settings.")
        Only help with schoolwork, the student's plan, their classes and their calendar.
        """
    }

    // a passage with the marks and the school's scores taken out (Siri's grades setting off)
    static func noMarks(_ x: String) -> String {
        x.split(separator: "\n", omittingEmptySubsequences: false).filter { l in !["Mark:", "Rubric score"].contains { l.hasPrefix($0) } }
            .map { l in l.replacingOccurrences(of: "\\s*Mark: [^.]*\\.", with: "", options: .regularExpression).replacingOccurrences(of: "Rubric score, [^.]*\\.?", with: "", options: .regularExpression) }
            .joined(separator: "\n")
    }

    // an event's start and end, said out loud ("tomorrow at 7 PM to 8:30 PM", "on Friday, all day")
    static func eventWhen(_ e: SBSnapEvent, now: Date) -> String {
        let timed = e.start.count == 5
        if timed, let st = SBSay.at(e.date, e.start) {
            var s = SBSay.dayWords(st, now: now) + " at " + SBSay.time(st)
            if e.end.count == 5, let en = SBSay.at(e.date, e.end) { s += " to " + SBSay.time(en) }
            return s
        }
        return SBSay.day(e.date).map { SBSay.dayWords($0, now: now) + ", all day" } ?? ""
    }

    /* The student's data for this question, most useful first, until the room runs out:
       1. what the question is about (the days it names, grades, what's due, a course) and a short list of courses;
       2. the passages from their notes, files, calendar, feedback, announcements and syllabi that match it best;
       3. then the rest of their work (today's plan, overdue, coming up, the next events and classes...) while there's room. */
    static func facts(_ snap: SBSnapshot, q: String, ctx: Ctx, now: Date, room: Int) -> String {
        let cal = Calendar.current, today = cal.startOfDay(for: now)
        let plan = ctx.plan
        let courses = SBSiriLookup.courses(snap)
        let only = plan.courses
        func course(_ id: String?) -> String { id.flatMap { courses[$0] }.map { " [" + SBAsk.courseLabel($0) + "]" } ?? "" }
        func inScope(_ id: String?) -> Bool { only.isEmpty || only.contains(id ?? "") }
        func task(_ t: SBSnapTask) -> String {
            var s = "- " + t.title + course(t.course)
            if let ty = t.type, !ty.isEmpty { s += " (" + ty + ")" }
            let w = SBSay.when(t.due, t.time, now: now)
            if !w.isEmpty { s += ", due " + w }
            if t.done == true { s += ", done" }
            if t.flag == true { s += ", important" }
            if snap.grades, let m = t.mark, let p = m.pct { s += ", mark " + SBSay.pct(p) + (m.letter.map { " " + $0 } ?? "") }
            return s
        }
        func event(_ e: SBSnapEvent) -> String {
            var s = "- " + e.title + course(e.course)
            if let k = e.kind, !k.isEmpty { s += " (" + k + ")" }
            let w = eventWhen(e, now: now)
            if !w.isEmpty { s += ", " + w }
            if let p = e.place, !p.isEmpty { s += ", at " + p }
            if let n = e.notes, !n.isEmpty { s += ". Notes: " + n }
            return s
        }
        func klass(_ c: SBSnapClass) -> String? {
            guard let st = SBSay.at(c.date, c.start), let co = courses[c.course] else { return nil }
            let kind = (c.kind?.isEmpty == false) ? " " + c.kind! : ""
            let place = (c.place?.isEmpty == false) ? " in " + c.place! : ""
            return "- " + SBAsk.courseLabel(co) + kind + ", " + SBSay.dayWords(st, now: now) + " at " + SBSay.time(st) + place
        }
        let open = snap.tasks.filter { !($0.done ?? false) }
        let events = snap.events ?? []
        var first: [String] = [], rest: [String] = []

        // courses, short (with teacher, room and grade), the named ones only when the question names some
        func person(_ p: SBSnapStaff) -> String {
            guard let e = p.email, !e.isEmpty else { return p.name }
            return p.name + " (" + e + ")"
        }
        func courseLine(_ c: SBSnapCourse) -> String {
            var s = "- " + c.name
            if let code = c.code, !code.isEmpty, code != c.name { s += " (" + code + ")" }
            if let t = c.times, !t.isEmpty { s += ", meets " + t }
            if let r = c.room, !r.isEmpty { s += ", room " + r }
            let te = SBAsk.teachers(c)
            if !te.isEmpty { s += ", taught by " + te.map(person).joined(separator: ", ") }
            let tas = (c.staff ?? []).filter { st in SBAsk.isTA(st) && !te.contains(where: { $0.name == st.name }) }
            if !tas.isEmpty { s += ", TAs " + tas.map(person).joined(separator: ", ") }
            if let o = c.office, !o.isEmpty { s += ", office hours " + o }
            if let cr = c.credits, cr > 0 {
                let n = cr == cr.rounded() ? String(Int(cr)) : String(cr)
                s += ", " + n + " credits"
            }
            if snap.grades, let g = c.grade, let p = g.pct {
                s += ", current grade " + SBSay.pct(p)
                if let l = g.letter { s += " " + l }
            }
            return s
        }
        let cs = snap.courses.filter { inScope($0.id) }.map(courseLine)
        if !cs.isEmpty { first.append("COURSES:\n" + cs.joined(separator: "\n")) }

        // the days it asks about: classes, events and what's due on each
        let df = DateFormatter(); df.locale = Locale.current; df.setLocalizedDateFormatFromTemplate("EEEEMMMMd")
        for d in plan.days.prefix(7) {
            let key = iso(d)
            var lines = snap.classes.filter { $0.date == key && inScope($0.course) }.compactMap(klass)
            lines += events.filter { $0.date == key && inScope($0.course) }.map(event)
            lines += snap.tasks.filter { $0.due == key && inScope($0.course) }.map { (t: SBSnapTask) -> String in "- due: " + String(task(t).dropFirst(2)) }
            first.append("ON \(df.string(from: d).uppercased()):\n" + (lines.isEmpty ? "- nothing in Studyboard" : lines.joined(separator: "\n")))
        }
        if plan.days.count > 7 { first.append("(and \(plan.days.count - 7) more days asked about)") }

        // grades: where each course stands (worked out by the app: never left to the model's arithmetic), then the marks so far
        if plan.grades && snap.grades {
            let st = snap.courses.filter { inScope($0.id) }.compactMap { $0.standing }.filter { !$0.isEmpty }
            if !st.isEmpty { first.append("WHERE EACH COURSE STANDS (worked out exactly by the app; use these numbers, don't calculate):\n" + st.map { "- " + $0 }.joined(separator: "\n")) }
            let marked = snap.tasks.filter { $0.mark?.pct != nil && inScope($0.course) }.sorted { ($0.due ?? "") > ($1.due ?? "") }
            if !marked.isEmpty { first.append("MARKS:\n" + marked.prefix(30).map(task).joined(separator: "\n")) }
        }

        let late = open.filter { SBSay.day($0.due).map { $0 < today } ?? false }.filter { inScope($0.course) }
        let soon = open.filter { SBSay.day($0.due).map { $0 >= today } ?? false }.filter { inScope($0.course) }
        if plan.due {
            if !late.isEmpty { first.append("OVERDUE:\n" + late.prefix(15).map(task).joined(separator: "\n")) }
            if !soon.isEmpty { first.append("COMING UP (soonest first):\n" + soon.prefix(25).map(task).joined(separator: "\n")) }
        }

        // passages from their things that match the question
        let hits = ctx.hits
        let strip = !snap.grades
        let found = hits.enumerated().map { (pair: (offset: Int, element: SBHit)) -> String in
            let i = pair.offset, h = pair.element
            let x = strip ? noMarks(h.doc.x) : h.doc.x
            let from = h.doc.s ?? h.doc.t ?? h.doc.k
            let title = (h.doc.t ?? "").isEmpty || from.contains(h.doc.t ?? "") ? "" : " \"" + (h.doc.t ?? "") + "\""
            let when = (h.doc.d ?? "").isEmpty || h.doc.k == "event" ? "" : ", " + (h.doc.d ?? "")
            return "[\(i + 1)] From \(from)\(title)\(when):\n" + String(x.prefix(900))
        }

        // the rest, while there's room
        if let p = snap.plan, p.day == iso(today), !p.items.isEmpty {
            rest.append("TODAY'S PLAN (\(p.done) of \(p.mins) minutes done):\n" + p.items.map { "- " + $0.title + course($0.course) + " (\($0.mins) min)" }.joined(separator: "\n"))
        }
        if !plan.due {
            if !late.isEmpty { rest.append("OVERDUE:\n" + late.prefix(15).map(task).joined(separator: "\n")) }
            if !soon.isEmpty { rest.append("COMING UP (soonest first):\n" + soon.prefix(30).map(task).joined(separator: "\n")) }
        }
        let nextEvents = events.filter { (SBSay.day($0.date) ?? .distantPast) >= today && inScope($0.course) }.prefix(15)
        if !nextEvents.isEmpty { rest.append("CALENDAR EVENTS COMING UP:\n" + nextEvents.map(event).joined(separator: "\n")) }
        let classes = snap.classes.filter { (SBSay.at($0.date, $0.end) ?? .distantPast) > now && inScope($0.course) }.prefix(20).compactMap(klass)
        if !classes.isEmpty { rest.append("CLASSES:\n" + classes.joined(separator: "\n")) }
        if !plan.grades && snap.grades {
            let marked = snap.tasks.filter { $0.mark?.pct != nil && inScope($0.course) }.sorted { ($0.due ?? "") > ($1.due ?? "") }
            if !marked.isEmpty { rest.append("MARKS:\n" + marked.prefix(15).map(task).joined(separator: "\n")) }
        }
        let undated = open.filter { SBSay.day($0.due) == nil && inScope($0.course) }
        if !undated.isEmpty { rest.append("TO DO, NO DUE DATE:\n" + undated.prefix(10).map(task).joined(separator: "\n")) }
        let done = snap.tasks.filter { ($0.done ?? false) && inScope($0.course) }.prefix(15)
        if !done.isEmpty { rest.append("RECENTLY DONE:\n" + done.map(task).joined(separator: "\n")) }

        // fill: the first sections, then the passages (each whole, best first), then the rest; a section that doesn't fit is cut at a line
        var out = ""
        func put(_ p: String) -> Bool {
            if out.count + p.count + 2 <= room { out += (out.isEmpty ? "" : "\n\n") + p; return true }
            let left = room - out.count - 2
            if left > 200 { out += "\n\n" + p.prefix(left).split(separator: "\n").dropLast().joined(separator: "\n") }
            return false
        }
        var full = false
        for p in first where !full { full = !put(p) }
        if !found.isEmpty && !full {
            out += (out.isEmpty ? "" : "\n\n") + "PASSAGES (best match first):"
            for f in found where out.count + f.count + 2 <= room { out += "\n" + f }
        }
        for p in rest where !full { full = !put(p) }
        return out.isEmpty ? "(nothing in Studyboard yet)" : out
    }

    /* An answer without Apple's model (below iOS 26, Apple Intelligence off, or the model failed), straight from the student's things:
       the days asked about, read out; what's due or overdue; where a course stands; or the passage that matches best, and its one or two
       sentences that say the most about the question. nil: nothing to say. */
    static func withoutModel(_ q: String, _ snap: SBSnapshot, ctx: Ctx, now: Date = Date()) -> String? {
        let plan = ctx.plan
        let courses = SBSiriLookup.courses(snap)
        let today = Calendar.current.startOfDay(for: now)
        func inScope(_ id: String?) -> Bool { plan.courses.isEmpty || plan.courses.contains(id ?? "") }
        let stale = SBSay.staleNote(snap, now: now)
        if !plan.days.isEmpty {
            let df = DateFormatter(); df.locale = Locale.current; df.setLocalizedDateFormatFromTemplate("EEEEMMMMd")
            var said: [String] = []
            for d in plan.days.prefix(3) {
                let key = iso(d)
                var items: [String] = []
                for c in snap.classes where c.date == key && inScope(c.course) {
                    guard let st = SBSay.at(c.date, c.start), let co = courses[c.course] else { continue }
                    let kind = (c.kind ?? "").isEmpty ? "" : " " + (c.kind ?? "").lowercased()
                    items.append(SBAsk.courseLabel(co) + kind + " at " + SBSay.time(st))
                }
                for e in snap.events ?? [] where e.date == key && inScope(e.course) {
                    var s = e.title
                    if e.start.count == 5, let st = SBSay.at(e.date, e.start) { s += " at " + SBSay.time(st) } else { s += ", all day" }
                    if let p = e.place, !p.isEmpty { s += ", " + p }
                    items.append(s)
                }
                for t in snap.tasks where t.due == key && !(t.done ?? false) && inScope(t.course) { items.append(t.title + " due") }
                let list = items.isEmpty ? "nothing" : items.prefix(6).joined(separator: "; ")
                said.append(df.string(from: d) + ": " + list + ".")
            }
            return SBSay.spoken(said.joined(separator: " ")) + stale
        }
        if plan.grades {
            guard snap.grades else { return "Grades are turned off for Siri. You can turn them on in \(SBSay.name)'s settings." }
            var lines: [String] = []
            for c in snap.courses where inScope(c.id) {
                if let g = c.grade, let p = g.pct { lines.append(SBAsk.courseLabel(c) + ": " + SBSay.pct(p) + (g.letter.map { " " + $0 } ?? "")) }
            }
            if !lines.isEmpty {
                let lead = lines.count == 1 ? "Your grade in " : "Your grades: "
                return SBSay.spoken(lead + lines.prefix(6).joined(separator: "; ") + ".") + stale
            }
        }
        if plan.due {
            let open = snap.tasks.filter { !($0.done ?? false) && inScope($0.course) }
            let late = open.filter { SBSay.day($0.due).map { $0 < today } ?? false }
            let soon = open.filter { SBSay.day($0.due).map { $0 >= today } ?? false }
            func say(_ t: SBSnapTask) -> String {
                let w = SBSay.when(t.due, t.time, now: now)
                return t.title + (w.isEmpty ? "" : ", " + w)
            }
            var parts: [String] = []
            if !late.isEmpty { parts.append("Overdue: " + late.prefix(3).map(say).joined(separator: "; ") + ".") }
            if !soon.isEmpty { parts.append("Coming up: " + soon.prefix(4).map(say).joined(separator: "; ") + ".") }
            if parts.isEmpty { return "Nothing's due in \(SBSay.name) right now." + stale }
            return SBSay.spoken(parts.joined(separator: " ")) + stale
        }
        guard let h = ctx.hits.first else { return nil }
        let x = snap.grades ? h.doc.x : noMarks(h.doc.x)
        let from = h.doc.s ?? h.doc.t ?? "your \(SBSay.name)"
        return SBSay.spoken("Here's what I found in \(from): " + SBSearch.bestSentences(x, for: q))
    }

    static func iso(_ d: Date) -> String {
        let c = Calendar.current.dateComponents([.year, .month, .day], from: d)
        return String(format: "%04d-%02d-%02d", c.year ?? 0, c.month ?? 0, c.day ?? 0)
    }

    // spoken: no markdown the model slipped in, and no passage numbers
    static func clean(_ s: String) -> String {
        SBSay.spoken(s).replacingOccurrences(of: "**", with: "").replacingOccurrences(of: "*", with: "").replacingOccurrences(of: "#", with: "")
            .replacingOccurrences(of: "\\s*\\[\\d+\\]", with: "", options: .regularExpression)
            .replacingOccurrences(of: "\n- ", with: " ").replacingOccurrences(of: "\n", with: " ")
            .trimmingCharacters(in: .whitespacesAndNewlines)
    }
}
