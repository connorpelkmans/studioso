// UNTESTED: written without compiler access
// Ask Siri: assignments and courses as App Entities, so Siri can resolve "my bio lab report" or "chem" to the right one, the
// Shortcuts app can offer them, and (iOS 18+) Spotlight's semantic index holds them for the newer Siri.
// They are read from the on-device copy (SBSiriData.swift). Marks and grades are never put into Spotlight.
import AppIntents
import CoreSpotlight
import Foundation
import UniformTypeIdentifiers

struct AssignmentEntity: AppEntity {
    static let typeDisplayRepresentation: TypeDisplayRepresentation = "Assignment"
    static let defaultQuery = AssignmentQuery()

    var id: String

    @Property(title: "Title")
    var title: String

    @Property(title: "Course")
    var courseName: String

    @Property(title: "Due Date")
    var dueDate: Date?

    @Property(title: "Done")
    var isDone: Bool

    var displayRepresentation: DisplayRepresentation {
        let due = dueDate.map { SBSay.dayWords($0) } ?? ""
        let sub = [courseName, due.isEmpty ? "" : "due " + due].filter { !$0.isEmpty }.joined(separator: ", ")
        return DisplayRepresentation(title: "\(title)", subtitle: "\(sub)")
    }

    init(task: SBSnapTask, courses: [String: SBSnapCourse]) {
        self.id = task.id
        self.title = task.title
        let c = courses[task.course ?? ""]
        self.courseName = c.map { ($0.code?.isEmpty == false ? $0.code! : $0.name) } ?? ""
        self.dueDate = SBSay.at(task.due, task.time)
        self.isDone = task.done ?? false
    }

    static func all(_ snap: SBSnapshot) -> [AssignmentEntity] {
        let cs = SBSiriLookup.courses(snap)
        return snap.tasks.map { AssignmentEntity(task: $0, courses: cs) }
    }
}

struct AssignmentQuery: EntityStringQuery {
    init() {}

    func entities(for identifiers: [AssignmentEntity.ID]) async throws -> [AssignmentEntity] {
        guard let snap = SBSiriStore.load() else { return [] }
        let want = Set(identifiers), cs = SBSiriLookup.courses(snap)
        return snap.tasks.filter { want.contains($0.id) }.map { AssignmentEntity(task: $0, courses: cs) }
    }

    func entities(matching string: String) async throws -> [AssignmentEntity] {
        guard let snap = SBSiriStore.load() else { return [] }
        let cs = SBSiriLookup.courses(snap)
        return SBMatch.tasks(snap, string).prefix(10).map { AssignmentEntity(task: $0, courses: cs) }
    }

    // What Siri and Shortcuts offer (and the names Siri listens for in "When is <assignment> due"): open work by due date,
    // then recently marked work. Kept short: every suggestion becomes a spoken phrase variant.
    func suggestedEntities() async throws -> [AssignmentEntity] {
        guard let snap = SBSiriStore.load() else { return [] }
        let cs = SBSiriLookup.courses(snap)
        let open = snap.tasks.filter { !($0.done ?? false) }.prefix(25)
        let marked = snap.tasks.filter { ($0.done ?? false) && $0.mark != nil }.prefix(10)
        return (Array(open) + Array(marked)).map { AssignmentEntity(task: $0, courses: cs) }
    }
}

struct CourseEntity: AppEntity {
    static let typeDisplayRepresentation: TypeDisplayRepresentation = "Course"
    static let defaultQuery = CourseQuery()

    var id: String

    @Property(title: "Name")
    var name: String

    @Property(title: "Code")
    var code: String

    @Property(title: "Class Times")
    var times: String

    var displayRepresentation: DisplayRepresentation {
        let title = code.isEmpty ? name : code
        let sub = [code.isEmpty ? "" : name, times].filter { !$0.isEmpty }.joined(separator: ", ")
        return DisplayRepresentation(title: "\(title)", subtitle: "\(sub)")
    }

    init(course: SBSnapCourse) {
        self.id = course.id
        self.name = course.name
        self.code = course.code ?? ""
        self.times = course.times ?? ""
    }
}

struct CourseQuery: EntityStringQuery {
    init() {}

    func entities(for identifiers: [CourseEntity.ID]) async throws -> [CourseEntity] {
        guard let snap = SBSiriStore.load() else { return [] }
        let want = Set(identifiers)
        return snap.courses.filter { want.contains($0.id) }.map { CourseEntity(course: $0) }
    }

    func entities(matching string: String) async throws -> [CourseEntity] {
        guard let snap = SBSiriStore.load() else { return [] }
        return SBMatch.courses(snap, string).prefix(10).map { CourseEntity(course: $0) }
    }

    func suggestedEntities() async throws -> [CourseEntity] {
        guard let snap = SBSiriStore.load() else { return [] }
        return snap.courses.prefix(20).map { CourseEntity(course: $0) }
    }
}

enum SBSiriLookup {
    static func courses(_ snap: SBSnapshot) -> [String: SBSnapCourse] {
        Dictionary(snap.courses.map { ($0.id, $0) }, uniquingKeysWith: { a, _ in a })
    }
}

// iOS 18+: the entities go into Spotlight's semantic index, where the newer Siri looks for an app's content.
// verify: IndexedEntity's default attributeSet (from displayRepresentation) and CSSearchableIndex.indexAppEntities /
// deleteAppEntities(ofType:) against the SDK you build with.
@available(iOS 18.0, *)
extension AssignmentEntity: IndexedEntity {}

@available(iOS 18.0, *)
extension CourseEntity: IndexedEntity {}

enum SBSiriIndex {
    // After every new copy: refresh Spotlight and the names Siri listens for in the App Shortcuts phrases
    static func refresh() async {
        // iOS 27: the Reminders schema types (StudyboardReminders27.swift) go into the semantic index instead of the older ones
        if #available(iOS 27.0, *) {
            let index = CSSearchableIndex.default()
            try? await index.deleteAppEntities(ofType: AssignmentEntity.self)
            try? await index.deleteAppEntities(ofType: CourseEntity.self)
            try? await index.deleteAppEntities(ofType: SBTaskReminder.self)
            try? await index.deleteAppEntities(ofType: SBCourseList.self)
            if let snap = SBSiriStore.load() {
                try? await index.indexAppEntities(SBTaskReminder.all(snap))
                try? await index.indexAppEntities(SBCourseList.all(snap))
            }
        } else if #available(iOS 18.0, *) {
            let index = CSSearchableIndex.default()
            if let snap = SBSiriStore.load() {
                try? await index.deleteAppEntities(ofType: AssignmentEntity.self)
                try? await index.deleteAppEntities(ofType: CourseEntity.self)
                try? await index.indexAppEntities(AssignmentEntity.all(snap))
                try? await index.indexAppEntities(snap.courses.map { CourseEntity(course: $0) })
            } else {
                try? await index.deleteAppEntities(ofType: AssignmentEntity.self)
                try? await index.deleteAppEntities(ofType: CourseEntity.self)
            }
        }
        await SBSpotlight.refresh(SBSiriStore.load())
        StudyboardShortcuts.updateAppShortcutParameters()
    }
}

/* Class times and calendar events in Spotlight, as ordinary searchable items (every iOS version). Siri's own answers ("when is
   BIOL 1200?", "where's my study group?", asked without saying Studyboard) search the phone's calendar, mail, notes, messages and
   what apps put in Spotlight; the App Entities above only carry a course's name, so Siri found no class time. Here each course gets
   an item with its weekly times, room, teacher and office hours, and each class and event in the next two weeks gets one with its
   real start, end and place. Replaced on every new copy; removed on sign-out (no copy). No marks or grades. */
enum SBSpotlight {
    static let domain = "studyboard.schedule"

    static func refresh(_ snap: SBSnapshot?) async {
        let index = CSSearchableIndex.default()
        try? await index.deleteSearchableItems(withDomainIdentifiers: [domain])
        guard let snap = snap else { return }
        let items = courseItems(snap) + classItems(snap) + eventItems(snap)
        if !items.isEmpty { try? await index.indexSearchableItems(items) }
    }

    static func range(_ a: Date, _ b: Date?) -> String {
        guard let b = b else { return SBSay.time(a) }
        return SBSay.time(a) + " to " + SBSay.time(b)
    }

    static func dayText(_ d: Date) -> String {
        let f = DateFormatter()
        f.locale = Locale.current
        f.setLocalizedDateFormatFromTemplate("EEEEMMMMd")
        return f.string(from: d)
    }

    static func label(_ c: SBSnapCourse) -> String {
        let code = c.code ?? ""
        if code.isEmpty || c.name.localizedCaseInsensitiveContains(code) { return c.name }
        return code + " " + c.name
    }

    static func item(_ id: String, _ a: CSSearchableItemAttributeSet, until: Date?) -> CSSearchableItem {
        let it = CSSearchableItem(uniqueIdentifier: id, domainIdentifier: domain, attributeSet: a)
        it.expirationDate = until ?? Date().addingTimeInterval(60 * 86400)
        return it
    }

    // one per course: "BIOL 1200 Biology: class times", "Meets Mon, Wed 10–10:50 AM, in Room 101. Taught by ..."
    static func courseItems(_ snap: SBSnapshot) -> [CSSearchableItem] {
        snap.courses.map { c -> CSSearchableItem in
            let name = label(c)
            var parts: [String] = []
            if let t = c.times, !t.isEmpty { parts.append("Meets " + t) }
            if let r = c.room, !r.isEmpty { parts.append("Room " + r) }
            let te = SBAsk.teachers(c)
            if !te.isEmpty {
                let names = te.map { t -> String in
                    guard let e = t.email, !e.isEmpty else { return t.name }
                    return t.name + " (" + e + ")"
                }
                parts.append("Taught by " + names.joined(separator: ", "))
            }
            if let o = c.office, !o.isEmpty { parts.append("Office hours " + o) }
            let next = snap.classes.filter { $0.course == c.id }.compactMap { k -> String? in
                guard let st = SBSay.at(k.date, k.start), st > Date() else { return nil }
                return dayText(st) + " at " + SBSay.time(st)
            }.first
            if let n = next { parts.append("Next class " + n) }
            let a = CSSearchableItemAttributeSet(contentType: .content)
            a.title = name + ": class schedule"
            a.displayName = a.title
            a.contentDescription = parts.isEmpty ? name + " in " + SBSay.name : parts.joined(separator: ". ") + "."
            a.textContent = name + ". " + (a.contentDescription ?? "")
            a.keywords = [c.code ?? "", c.name, "class", "class time", "schedule", "lecture", "room", "teacher", "instructor", "professor", "office hours"].filter { !$0.isEmpty }
            if let r = c.room, !r.isEmpty { a.namedLocation = r }
            return item("course-" + c.id, a, until: nil)
        }
    }

    // each class meeting in the next two weeks, with its real times and room
    static func classItems(_ snap: SBSnapshot) -> [CSSearchableItem] {
        let courses = SBSiriLookup.courses(snap), now = Date()
        var out: [CSSearchableItem] = []
        for k in snap.classes {
            guard out.count < 150, let c = courses[k.course], let st = SBSay.at(k.date, k.start), k.start.count == 5 else { continue }
            let en = k.end.count == 5 ? SBSay.at(k.date, k.end) : nil
            if (en ?? st) < now { continue }
            let name = label(c), kind = (k.kind ?? "").isEmpty ? "class" : (k.kind ?? "")
            let place = (k.place ?? "").isEmpty ? (c.room ?? "") : (k.place ?? "")
            let a = CSSearchableItemAttributeSet(contentType: UTType.calendarEvent)
            a.title = name + " " + kind
            a.displayName = a.title
            a.startDate = st
            a.endDate = en
            if !place.isEmpty { a.namedLocation = place }
            var d = name + " " + kind.lowercased() + " on " + dayText(st) + ", " + range(st, en)
            if !place.isEmpty { d += ", in " + place }
            a.contentDescription = d + "."
            a.textContent = a.contentDescription
            a.keywords = [c.code ?? "", c.name, kind, "class", "class time", "schedule"].filter { !$0.isEmpty }
            out.append(item("class-" + k.course + "-" + k.date + "-" + k.start, a, until: (en ?? st).addingTimeInterval(86400)))
        }
        return out
    }

    // calendar events from now to two weeks ahead (study groups, exams, appointments), with place and notes
    static func eventItems(_ snap: SBSnapshot) -> [CSSearchableItem] {
        let courses = SBSiriLookup.courses(snap), now = Date(), end = now.addingTimeInterval(14 * 86400)
        var out: [CSSearchableItem] = []
        for e in snap.events ?? [] {
            guard out.count < 150, let day = SBSay.day(e.date), day <= end else { continue }
            let timed = e.start.count == 5
            let st = timed ? (SBSay.at(e.date, e.start) ?? day) : day
            let en = timed && e.end.count == 5 ? SBSay.at(e.date, e.end) : nil
            if (en ?? st.addingTimeInterval(timed ? 3600 : 86400)) < now { continue }
            let a = CSSearchableItemAttributeSet(contentType: UTType.calendarEvent)
            a.title = e.title
            a.displayName = e.title
            a.startDate = st
            a.endDate = en
            if !timed { a.allDay = NSNumber(value: true) }
            var d = e.title
            if let c = courses[e.course] { d += " (" + label(c) + ")" }
            d += " on " + dayText(st) + (timed ? ", " + range(st, en) : ", all day")
            if let p = e.place, !p.isEmpty { a.namedLocation = p; d += ", at " + p }
            if let n = e.notes, !n.isEmpty { d += ". Notes: " + n }
            a.contentDescription = d
            a.textContent = d
            a.keywords = ["event", "calendar", e.kind ?? "", courses[e.course]?.code ?? ""].filter { !$0.isEmpty }
            out.append(item("event-" + e.id + "-" + e.date, a, until: (en ?? st).addingTimeInterval(86400)))
        }
        return out
    }
}
