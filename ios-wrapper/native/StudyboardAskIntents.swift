// UNTESTED: written without compiler access
// Ask Siri about your work, without opening the app: when something is due, what's due soon, what you got on an assignment,
// your grade in a course, when a class meets and what your next class is. Answers come from the on-device copy
// (SBSiriData.swift), so they work offline and need no account token. Grades are asked only after the phone is unlocked.
import AppIntents
import Foundation

enum SBAsk {
    static let noData = "Open \(SBSay.name) once so I can see your assignments and classes."
    static let gradesOff = "Grades are turned off for Siri. You can turn them on in \(SBSay.name), under Settings, Voice Assistants & Shortcuts."

    static func snapshot() -> SBSnapshot? { SBSiriStore.load() }

    static func courseLabel(_ c: SBSnapCourse) -> String { c.code?.isEmpty == false ? c.code! : c.name }

    static func taskLine(_ t: SBSnapTask, _ snap: SBSnapshot, now: Date = Date()) -> String {
        let w = SBSay.when(t.due, t.time, now: now)
        return w.isEmpty ? t.title : t.title + " " + w
    }
}

// "When is my bio lab report due?"
struct AssignmentDueIntent: AppIntent {
    static let title: LocalizedStringResource = "When Is It Due"
    static let description = IntentDescription("Tells you when an assignment, exam or task in Studyboard is due.")
    static let openAppWhenRun: Bool = false

    @Parameter(title: "Assignment", requestValueDialog: IntentDialog("Which assignment?"))
    var assignment: AssignmentEntity

    static var parameterSummary: some ParameterSummary {
        Summary("When is \(\.$assignment) due")
    }

    init() {}

    func perform() async throws -> some IntentResult & ProvidesDialog {
        guard let snap = SBAsk.snapshot() else { return .result(dialog: IntentDialog(stringLiteral: SBAsk.noData)) }
        guard let t = snap.tasks.first(where: { $0.id == assignment.id }) else {
            return .result(dialog: IntentDialog(stringLiteral: "I couldn't find \(assignment.title) in \(SBSay.name) anymore."))
        }
        let now = Date()
        let label = snap.courses.first(where: { $0.id == t.course }).map { t.title + " for " + SBAsk.courseLabel($0) } ?? t.title
        let s: String
        if let due = SBSay.at(t.due, t.time) {
            let w = SBSay.when(t.due, t.time, now: now)
            let past = t.time?.isEmpty == false ? due < now : Calendar.current.startOfDay(for: now) > due
            if t.done ?? false { s = "\(label) is done. It was due \(w)." }
            else if past { s = "\(label) was due \(w). It's not marked done yet." }
            else { s = "\(label) is due \(w)." }
        } else {
            s = (t.done ?? false) ? "\(label) is done, and it didn't have a due date." : "\(label) doesn't have a due date."
        }
        return .result(dialog: IntentDialog(stringLiteral: s + SBSay.staleNote(snap, now: now)))
    }
}

enum DueRange: String, AppEnum {
    case today, tomorrow, week, overdue

    static let typeDisplayRepresentation: TypeDisplayRepresentation = "When"
    static let caseDisplayRepresentations: [DueRange: DisplayRepresentation] = [
        .today: "today",
        .tomorrow: "tomorrow",
        .week: "this week",
        .overdue: "overdue"
    ]
}

// "What's due this week?"
struct WhatsDueIntent: AppIntent {
    static let title: LocalizedStringResource = "What's Due"
    static let description = IntentDescription("Lists what's due today, tomorrow, in the next 7 days, or overdue.")
    static let openAppWhenRun: Bool = false

    @Parameter(title: "When", default: .week)
    var range: DueRange

    static var parameterSummary: some ParameterSummary {
        Summary("What's due \(\.$range)")
    }

    init() {}

    func perform() async throws -> some IntentResult & ProvidesDialog {
        guard let snap = SBAsk.snapshot() else { return .result(dialog: IntentDialog(stringLiteral: SBAsk.noData)) }
        let cal = Calendar.current, now = Date(), today = cal.startOfDay(for: now)
        let open = snap.tasks.filter { !($0.done ?? false) }
        func dayOf(_ t: SBSnapTask) -> Date? { SBSay.day(t.due) }
        let picked: [SBSnapTask]
        let words: String
        switch range {
        case .today:
            picked = open.filter { dayOf($0).map { cal.isDate($0, inSameDayAs: today) } ?? false }
            words = "today"
        case .tomorrow:
            let tm = cal.date(byAdding: .day, value: 1, to: today)!
            picked = open.filter { dayOf($0).map { cal.isDate($0, inSameDayAs: tm) } ?? false }
            words = "tomorrow"
        case .week:
            let end = cal.date(byAdding: .day, value: 7, to: today)!
            picked = open.filter { dayOf($0).map { $0 >= today && $0 < end } ?? false }
            words = "in the next 7 days"
        case .overdue:
            picked = open.filter { dayOf($0).map { $0 < today } ?? false }
            words = "overdue"
        }
        let late = range == .overdue ? 0 : open.filter { dayOf($0).map { $0 < today } ?? false }.count
        let lateNote = late > 0 ? " You also have \(late) overdue." : ""
        if picked.isEmpty {
            let s = range == .overdue ? "Nothing is overdue. Nice." : "Nothing is due \(words)."
            return .result(dialog: IntentDialog(stringLiteral: s + lateNote + SBSay.staleNote(snap, now: now)))
        }
        let first = picked.prefix(5).map { t -> String in
            if range == .today || range == .tomorrow { return t.time?.isEmpty == false ? t.title + " at " + SBSay.time(SBSay.at(t.due, t.time)!) : t.title }
            return SBAsk.taskLine(t, snap, now: now)
        }
        let more = picked.count > 5 ? ", and \(picked.count - 5) more" : ""
        let n = picked.count == 1 ? "1 thing" : "\(picked.count) things"
        let head = range == .overdue ? "You have \(n) overdue: " : "You have \(n) due \(words): "
        return .result(dialog: IntentDialog(stringLiteral: head + SBSay.list(Array(first)) + more + "." + lateNote + SBSay.staleNote(snap, now: now)))
    }
}

// "What did I get on my chem midterm?"
struct AssignmentGradeIntent: AppIntent {
    static let title: LocalizedStringResource = "Assignment Grade"
    static let description = IntentDescription("Tells you the mark you got on an assignment, quiz or exam.")
    static let openAppWhenRun: Bool = false
    // marks are private: Siri asks for Face ID or the passcode first on a locked phone. verify: available on your deployment target
    static let authenticationPolicy: IntentAuthenticationPolicy = .requiresAuthentication

    @Parameter(title: "Assignment", requestValueDialog: IntentDialog("Which assignment?"))
    var assignment: AssignmentEntity

    static var parameterSummary: some ParameterSummary {
        Summary("Mark on \(\.$assignment)")
    }

    init() {}

    func perform() async throws -> some IntentResult & ProvidesDialog {
        guard let snap = SBAsk.snapshot() else { return .result(dialog: IntentDialog(stringLiteral: SBAsk.noData)) }
        guard snap.grades else { return .result(dialog: IntentDialog(stringLiteral: SBAsk.gradesOff)) }
        guard let t = snap.tasks.first(where: { $0.id == assignment.id }) else {
            return .result(dialog: IntentDialog(stringLiteral: "I couldn't find \(assignment.title) in \(SBSay.name) anymore."))
        }
        guard let m = t.mark, let p = m.pct else {
            return .result(dialog: IntentDialog(stringLiteral: "There's no mark on \(t.title) yet." + SBSay.staleNote(snap)))
        }
        var s = "You got "
        if let txt = m.text, !txt.isEmpty, txt != SBSay.pct(p) { s += txt + " on \(t.title). That's " + SBSay.pct(p) }
        else { s += SBSay.pct(p) + " on \(t.title)" }
        if let l = SBSay.letter(m.letter) { s += ", " + l }
        return .result(dialog: IntentDialog(stringLiteral: s + "." + SBSay.staleNote(snap)))
    }
}

// "What's my grade in biology?"
struct CourseGradeIntent: AppIntent {
    static let title: LocalizedStringResource = "Course Grade"
    static let description = IntentDescription("Tells you your current grade in a course, from the marks in Studyboard's Grade Tracker.")
    static let openAppWhenRun: Bool = false
    static let authenticationPolicy: IntentAuthenticationPolicy = .requiresAuthentication

    @Parameter(title: "Course", requestValueDialog: IntentDialog("Which course?"))
    var course: CourseEntity

    static var parameterSummary: some ParameterSummary {
        Summary("Grade in \(\.$course)")
    }

    init() {}

    func perform() async throws -> some IntentResult & ProvidesDialog {
        guard let snap = SBAsk.snapshot() else { return .result(dialog: IntentDialog(stringLiteral: SBAsk.noData)) }
        guard snap.grades else { return .result(dialog: IntentDialog(stringLiteral: SBAsk.gradesOff)) }
        guard let c = snap.courses.first(where: { $0.id == course.id }) else {
            return .result(dialog: IntentDialog(stringLiteral: "I couldn't find \(course.name) in \(SBSay.name) anymore."))
        }
        let name = SBAsk.courseLabel(c)
        guard let g = c.grade, let p = g.pct else {
            return .result(dialog: IntentDialog(stringLiteral: "There are no marks in \(name) yet." + SBSay.staleNote(snap)))
        }
        var s = "Your grade in \(name) is " + SBSay.pct(p)
        if let l = SBSay.letter(g.letter) { s += ", " + l }
        if let w = g.marked, w > 0, w < 100 { s += ", from the " + SBSay.pct(w) + " of the course that's marked so far" }
        return .result(dialog: IntentDialog(stringLiteral: s + "." + SBSay.staleNote(snap)))
    }
}

// "When is chem?"
// What to tell about a course: its teacher, their email, office hours, room, the teaching team, credits (none: when it meets)
enum CourseDetail: String, AppEnum {
    case instructor, email, office, room, team, credits, times

    static let typeDisplayRepresentation: TypeDisplayRepresentation = "Detail"
    static let caseDisplayRepresentations: [CourseDetail: DisplayRepresentation] = [
        .instructor: DisplayRepresentation(title: "teacher", synonyms: ["instructor", "professor", "prof", "lecturer", "teachers", "professors", "instructors"]),
        .email: DisplayRepresentation(title: "teacher's email", synonyms: ["teachers' emails", "professors' emails", "professor's email", "instructor's email", "email", "teacher email", "professor email"]),
        .office: DisplayRepresentation(title: "office hours", synonyms: ["teacher's office hours", "professor's office hours"]),
        .room: DisplayRepresentation(title: "room", synonyms: ["rooms", "classrooms", "classroom", "class room", "location", "building"]),
        .team: DisplayRepresentation(title: "TAs", synonyms: ["TA", "teaching assistant", "teaching assistants", "teaching team"]),
        .credits: DisplayRepresentation(title: "credits", synonyms: ["credit", "credit hours", "units"]),
        .times: DisplayRepresentation(title: "class times", synonyms: ["schedule", "times", "class schedule"])
    ]
}

struct ClassTimeIntent: AppIntent {
    static let title: LocalizedStringResource = "Course Info"
    static let description = IntentDescription("Tells you when and where a course meets and when its next class is, or who teaches it, their email, office hours, the TAs and its credits, from what Studyboard has from your school.")
    static let openAppWhenRun: Bool = false

    // no course named ("what's my next class"): the next class of any course. That way one App Shortcut covers both, which
    // leaves room in Apple's limit of 10 for the study-day ones (StudyboardPlanIntents.swift)
    @Parameter(title: "Course")
    var course: CourseEntity?

    // none (the phrases without one: "when is chem"): when and where it meets
    @Parameter(title: "Detail")
    var detail: CourseDetail?

    static var parameterSummary: some ParameterSummary {
        Summary("\(\.$detail) for \(\.$course)")
    }

    init() {}

    func perform() async throws -> some IntentResult & ProvidesDialog {
        guard let snap = SBAsk.snapshot() else { return .result(dialog: IntentDialog(stringLiteral: SBAsk.noData)) }
        guard let course = course else {
            if let d = detail, d != .times { return .result(dialog: IntentDialog(stringLiteral: SBAsk.allCourses(snap, d))) }
            return .result(dialog: IntentDialog(stringLiteral: SBAsk.nextClass(snap)))
        }
        guard let c = snap.courses.first(where: { $0.id == course.id }) else {
            return .result(dialog: IntentDialog(stringLiteral: "I couldn't find \(course.name) in \(SBSay.name) anymore."))
        }
        let now = Date()
        if let d = detail, d != .times { return .result(dialog: IntentDialog(stringLiteral: SBAsk.courseDetail(c, d, snap: snap) + SBSay.staleNote(snap, now: now))) }
        let name = SBAsk.courseLabel(c)
        let next = snap.classes.first { $0.course == c.id && (SBSay.at($0.date, $0.end) ?? .distantPast) > now }
        var s = ""
        if let times = c.times, !times.isEmpty {
            s = "\(name) meets " + times.replacingOccurrences(of: " · ", with: ", ")
            if let r = c.room, !r.isEmpty { s += ", in " + r }
            s += "."
        }
        if let n = next, let st = SBSay.at(n.date, n.start) {
            let place = (n.place?.isEmpty == false) ? " in " + n.place! : ""
            let kind = (n.kind?.isEmpty == false && n.kind != "Lecture") ? " " + n.kind!.lowercased() : ""
            if st <= now { s += (s.isEmpty ? "" : " ") + "Your \(name)\(kind) is on right now\(place)." }
            else { s += (s.isEmpty ? "" : " ") + "The next \(name)\(kind) is \(SBSay.dayWords(st, now: now)) at \(SBSay.time(st))\(place)." }
        }
        if s.isEmpty { s = "\(name) doesn't have class times in \(SBSay.name). You can add them on the course's page." }
        else if next == nil { s += " There's no class in the next two weeks." }
        return .result(dialog: IntentDialog(stringLiteral: s + SBSay.staleNote(snap, now: now)))
    }
}

// "What's my next class?"
struct NextClassIntent: AppIntent {
    static let title: LocalizedStringResource = "Next Class"
    static let description = IntentDescription("Tells you your next class, when it starts and where.")
    static let openAppWhenRun: Bool = false

    init() {}

    func perform() async throws -> some IntentResult & ProvidesDialog {
        guard let snap = SBAsk.snapshot() else { return .result(dialog: IntentDialog(stringLiteral: SBAsk.noData)) }
        return .result(dialog: IntentDialog(stringLiteral: SBAsk.nextClass(snap)))
    }
}

extension SBAsk {
    static let addOnPage = "Sync with your school, or add it on the course's page."

    // the course's teachers: the school's list (instructors first), or the name typed on the course
    // the course's teachers: the name on the course (filled in from the school, or typed by the student, which wins), with the
    // school's email for each; or else the school's list (instructors, or anyone who isn't a TA)
    static func teachers(_ c: SBSnapCourse) -> [SBSnapStaff] {
        let staff = c.staff ?? []
        if let i = c.instructor, !i.isEmpty {
            let typed = i.components(separatedBy: ",").map { $0.trimmingCharacters(in: .whitespaces) }.filter { !$0.isEmpty }
            return typed.map { n in SBSnapStaff(name: n, role: "Instructor", email: staff.first(where: { $0.name.caseInsensitiveCompare(n) == .orderedSame })?.email) }
        }
        let lead = staff.filter { ($0.role ?? "").lowercased().contains("instructor") || ($0.role ?? "").lowercased().contains("teacher") }
        return lead.isEmpty ? staff.filter { !isTA($0) } : lead
    }

    static func isTA(_ s: SBSnapStaff) -> Bool { let r = (s.role ?? "").lowercased(); return r == "ta" || r.contains("assistant") }

    static func names(_ xs: [String]) -> String {
        if xs.count <= 1 { return xs.first ?? "" }
        if xs.count == 2 { return xs[0] + " and " + xs[1] }
        return xs.dropLast().joined(separator: ", ") + ", and " + xs.last!
    }

    static func courseDetail(_ c: SBSnapCourse, _ d: CourseDetail, snap: SBSnapshot, now: Date = Date()) -> String {
        let name = courseLabel(c)
        switch d {
        case .instructor:
            let t = teachers(c).map { $0.name }
            if t.isEmpty { return "I don't have a teacher for \(name) in \(SBSay.name). " + addOnPage }
            var s = "\(name) is taught by \(names(t))."
            let tas = (c.staff ?? []).filter { isTA($0) && !t.contains($0.name) }.map { $0.name }
            if !tas.isEmpty { s += (tas.count == 1 ? " Your TA is " : " Your TAs are ") + names(tas) + "." }
            return s
        case .email:
            let t = teachers(c), mail = t.filter { ($0.email ?? "").isEmpty == false }
            if mail.isEmpty {
                return t.isEmpty ? "I don't have a teacher or their email for \(name) in \(SBSay.name). " + addOnPage
                    : "I don't have an email for \(names(t.map { $0.name })) in \(SBSay.name). It's usually on the course's page in your school's site."
            }
            return mail.map { "\($0.name)'s email is \($0.email!)." }.joined(separator: " ")
        case .office:
            if let o = c.office, !o.isEmpty { return "Office hours for \(name): " + o.replacingOccurrences(of: " · ", with: ", ") + "." }
            return "I don't have office hours for \(name) in \(SBSay.name). They're often in the syllabus; you can add them on the course's page."
        case .room:
            if let r = c.room, !r.isEmpty { return "\(name) is in \(r)." }
            if let n = snap.classes.first(where: { $0.course == c.id && ($0.place ?? "").isEmpty == false && (SBSay.at($0.date, $0.end) ?? .distantPast) > now }) {
                return "The next \(name) class is in \(n.place!)."
            }
            return "I don't have a room for \(name) in \(SBSay.name). " + addOnPage
        case .team:
            let all = c.staff ?? [], t = all.isEmpty ? teachers(c) : all
            if t.isEmpty { return "I don't have the teaching team for \(name) in \(SBSay.name). " + addOnPage }
            return "\(name)'s teaching team: " + t.map { $0.name + (($0.role ?? "").isEmpty ? "" : " (" + ($0.role! == "TA" ? "TA" : $0.role!.lowercased()) + ")") }.joined(separator: ", ") + "."
        case .credits:
            if let cr = c.credits, cr > 0 { let n = cr == cr.rounded() ? String(Int(cr)) : String(cr); return "\(name) is \(n) credit\(cr == 1 ? "" : "s")." }
            return "I don't have credits for \(name) in \(SBSay.name). You can add them on the course's page."
        case .times:
            return ""
        }
    }

    // a detail with no course named ("who are my teachers?"): one line per course that has it
    static func allCourses(_ snap: SBSnapshot, _ d: CourseDetail) -> String {
        let lines = snap.courses.compactMap { c -> String? in
            switch d {
            case .instructor: let t = teachers(c).map { $0.name }; return t.isEmpty ? nil : courseLabel(c) + ": " + names(t)
            case .email: let t = teachers(c).filter { ($0.email ?? "").isEmpty == false }; return t.isEmpty ? nil : courseLabel(c) + ": " + t.map { $0.email! }.joined(separator: ", ")
            case .office: return (c.office ?? "").isEmpty ? nil : courseLabel(c) + ": " + c.office!.replacingOccurrences(of: " · ", with: ", ")
            case .room: return (c.room ?? "").isEmpty ? nil : courseLabel(c) + ": " + c.room!
            case .team: let t = (c.staff ?? []).map { $0.name }; return t.isEmpty ? nil : courseLabel(c) + ": " + names(t)
            case .credits: return (c.credits ?? 0) > 0 ? courseLabel(c) + ": " + (c.credits! == c.credits!.rounded() ? String(Int(c.credits!)) : String(c.credits!)) : nil
            case .times: return nil
            }
        }
        if lines.isEmpty { return "I don't have that for any of your courses in \(SBSay.name). " + addOnPage }
        return lines.prefix(8).joined(separator: ". ") + "."
    }

    static func nextClass(_ snap: SBSnapshot, now: Date = Date()) -> String {
        let cs = SBSiriLookup.courses(snap)
        guard let n = snap.classes.first(where: { (SBSay.at($0.date, $0.end) ?? .distantPast) > now }),
              let st = SBSay.at(n.date, n.start), let c = cs[n.course] else {
            return "You don't have any classes in the next two weeks." + SBSay.staleNote(snap, now: now)
        }
        let name = courseLabel(c)
        let kind = (n.kind?.isEmpty == false && n.kind != "Lecture") ? " " + n.kind!.lowercased() : ""
        let place = (n.place?.isEmpty == false) ? " in " + n.place! : ""
        let s = st <= now
            ? "You're in \(name)\(kind) right now\(place), until \(SBSay.time(SBSay.at(n.date, n.end)!))."
            : "Your next class is \(name)\(kind), \(SBSay.dayWords(st, now: now)) at \(SBSay.time(st))\(place)."
        return s + SBSay.staleNote(snap, now: now)
    }
}
