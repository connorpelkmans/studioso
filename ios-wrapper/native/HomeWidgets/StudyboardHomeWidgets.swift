// UNTESTED: written without compiler access
// Home Screen and Lock Screen widgets for iPhone and iPad:
//   Today (small: Do This Next, medium: Do This Next with Start Focus and the next tasks, large: the whole day, iPad extra large:
//   the day and the week ahead) and Studyboard Lock Screen (rectangular: next task, circular: today's progress, inline: one line).
// They look the way "Deep Blue Rings" was designed (SBWLook), the same colours as the Focus timer's Lock Screen card.
// They read the day the app saves to the App Group (StudyboardHomeWidgetData.swift). Ticking a task on iOS 17+ marks it done on the
// widget at once and queues it for the app; Start Focus and every other tap open the app (studyboard:// links, native-bridge.js).
// Target: StudyboardWidgets (with StudyboardHomeWidgetData.swift). Listed in the StudyboardWidgets bundle (StudyboardWidgets.swift).
import AppIntents
import SwiftUI
import WidgetKit

// MARK: - Timeline

struct SBWEntry: TimelineEntry {
    let date: Date
    let data: SBWData?
}

struct SBWProvider: TimelineProvider {
    func placeholder(in context: Context) -> SBWEntry { SBWEntry(date: Date(), data: SBWSample.day) }

    func getSnapshot(in context: Context, completion: @escaping (SBWEntry) -> Void) {
        completion(SBWEntry(date: Date(), data: context.isPreview ? (SBWStore.load() ?? SBWSample.day) : SBWStore.load()))
    }

    // Now, and just after midnight (the widget then shows the new day from the week ahead until the app opens). The app asks for a
    // reload whenever the day changes, so nothing else needs scheduling.
    func getTimeline(in context: Context, completion: @escaping (Timeline<SBWEntry>) -> Void) {
        let data = SBWStore.load(), now = Date()
        var dates = [now]
        let cal = Calendar.current
        if let midnight = cal.nextDate(after: now, matching: DateComponents(hour: 0, minute: 0, second: 5), matchingPolicy: .nextTime) {
            dates.append(midnight)
        }
        // each block of today's plan starts and ends on time: Do This Next moves on by itself
        let nowMs = now.timeIntervalSince1970 * 1000
        for slot in data?.plan ?? [] {
            for ms in [slot.from, slot.to] where ms > nowMs {
                dates.append(Date(timeIntervalSince1970: ms / 1000 + 1))
            }
        }
        let entries = Array(Set(dates)).sorted().prefix(48).map { SBWEntry(date: $0, data: data) }
        completion(Timeline(entries: entries, policy: .atEnd))
    }
}

// MARK: - What to show

// A running or paused Focus isn't one of these: the widgets stay on Do This Next, and the timer has its own card on the Lock Screen
// and in the Dynamic Island (FocusActivity/StudyboardWidgets.swift)
enum SBWMode {
    case setup            // nothing saved yet
    case exam(SBWExam)    // an exam within 3 days, and nothing to do next (otherwise it shares the widget with Do This Next)
    case overdue
    case day
    case allDone          // everything in the list here is done (left says how much more there is in the app)
    case dayOff
    case nothing          // nothing planned today
}

// The day as seen at the entry's time: after midnight, before the app has opened, today's list comes from the week ahead
struct SBWModel {
    let data: SBWData?
    let now: Date

    static func key(_ d: Date) -> String {
        let f = DateFormatter()
        f.locale = Locale(identifier: "en_US_POSIX")
        f.calendar = Calendar(identifier: .gregorian)
        f.timeZone = .current
        f.dateFormat = "yyyy-MM-dd"
        return f.string(from: d)
    }

    var todayKey: String { Self.key(now) }
    // false after midnight until the app saves the new day
    var fresh: Bool { data?.day == todayKey }
    var weekDay: SBWDay? { data?.days?.first(where: { $0.date == todayKey }) }

    var tasks: [SBWTask] {
        guard let d = data else { return [] }
        if fresh { return d.tasks }
        let day = todayKey
        return (weekDay?.items ?? []).map { i in
            SBWTask(id: i.id, title: i.title, course: i.course, color: i.color, meta: SBWFormat.dueLine(day, i.time, today: day),
                    done: i.done ?? false, late: false, due: day, time: i.time, exam: i.exam)
        }
    }
    var open: [SBWTask] { tasks.filter { $0.done != true } }
    // what's on the day but not in the list here (the app sends the first 12, or 4 for a day ahead), and how much of that is done
    var more: Int { max(0, (fresh ? data?.more : weekDay?.more) ?? 0) }
    var moreDone: Int { fresh ? min(more, max(0, data?.moreDone ?? 0)) : 0 }
    var total: Int { tasks.count + more }
    var left: Int { open.count + more - moreDone }
    var doneCount: Int { total - left }
    // The block of today's plan on now (or, in a gap, the next one): what Do This Next shows as the day goes
    var planned: SBWSlot? {
        guard fresh, let plan = data?.plan else { return nil }
        let t = now.timeIntervalSince1970 * 1000
        let ids = Set(open.map { $0.id })
        let left = plan.filter { ids.contains($0.id) && $0.to > t }.sorted { $0.from < $1.from }
        return left.first(where: { $0.from <= t }) ?? left.first
    }
    var next: SBWNext? {
        if let s = planned {
            let t = now.timeIntervalSince1970 * 1000
            let task = open.first(where: { $0.id == s.id })
            let why = s.from <= t ? "Until " + SBWFormat.clock(s.to) : "From " + SBWFormat.clock(s.from)
            return SBWNext(id: s.id, title: s.title, course: s.course, color: s.color, why: why, mins: s.mins, due: task?.due, time: task?.time)
        }
        guard fresh, let n = data?.next, open.contains(where: { $0.id == n.id }) else {
            return open.first.map { SBWNext(id: $0.id, title: $0.title, course: $0.course, color: $0.color, why: nil, mins: nil, due: $0.due, time: $0.time) }
        }
        return n
    }
    var dayOff: Bool { fresh ? data?.dayOff == true : weekDay?.off == true }
    // the exam the app is getting you ready for, however far off (the large size has room for it)
    var examAhead: SBWExam? {
        guard let e = data?.exam, let due = e.due, due >= todayKey else { return nil }
        var x = e
        x.days = SBWFormat.daysBetween(todayKey, due)
        return x.days == nil ? nil : x
    }
    // and only when it's within 3 days
    var exam: SBWExam? { examAhead.flatMap { ($0.days ?? 99) <= 3 ? $0 : nil } }
    // what's left of today's plan, and how long it gives each task
    private var slotsLeft: [SBWSlot] {
        guard fresh else { return [] }
        let t = now.timeIntervalSince1970 * 1000, ids = Set(open.map { $0.id })
        return (data?.plan ?? []).filter { ids.contains($0.id) && $0.to > t }
    }
    var minsLeft: Int { slotsLeft.reduce(0) { $0 + minutes($1) } }
    // (a block that's under way counts what's left of it)
    private func minutes(_ s: SBWSlot) -> Int {
        let left = Int(((s.to - max(s.from, now.timeIntervalSince1970 * 1000)) / 60_000).rounded())
        return max(0, min(s.mins ?? left, left))
    }
    // the short text at the end of a task's row: the time today's plan gives it, else when it's due today, else its course
    func side(_ t: SBWTask) -> String {
        let mins = slotsLeft.filter { $0.id == t.id }.reduce(0) { $0 + minutes($1) }
        if mins > 0 { return SBWFormat.mins(mins) }
        if t.due == todayKey, let time = t.time, !time.isEmpty { return SBWFormat.time(time) ?? "" }
        return t.course ?? ""
    }
    // the open tasks after Do This Next: what's overdue first, then the day's own order
    func after(_ n: SBWNext) -> [SBWTask] {
        let rest = open.filter { $0.id != n.id }
        return rest.filter { $0.late == true } + rest.filter { $0.late != true }
    }
    // the days after today, for the week view
    var week: [SBWDay] {
        (data?.days ?? []).filter { $0.date > todayKey }.map { day in
            var d = day
            d.items = day.items.filter { $0.done != true }
            return d
        }
    }

    var mode: SBWMode {
        guard data != nil else { return .setup }
        // The exam only takes the whole widget when there's no next task: it used to whenever it was within 3 days, which hid Do
        // This Next just when it mattered. (After midnight, before the app opens, the next task can be the exam itself.)
        if let e = exam, next == nil || (!fresh && next?.id == e.id) { return .exam(e) }
        if open.isEmpty { return !tasks.isEmpty ? .allDone : dayOff ? .dayOff : .nothing }
        if open.contains(where: { $0.late == true }) { return .overdue }
        return .day
    }
    // the first thing due on a coming day, for "nothing left today" states
    var upcoming: (SBWDay, SBWDayItem)? {
        for d in week { if let i = d.items.first { return (d, i) } }
        return nil
    }
}

// MARK: - Formatting and colours

enum SBWFormat {
    // a time of day from ms since 1970, in the phone's own style ("5:20 PM", "17:20")
    static func clock(_ ms: Double) -> String {
        let f = DateFormatter()
        f.locale = .current; f.timeZone = .current; f.dateStyle = .none; f.timeStyle = .short
        return f.string(from: Date(timeIntervalSince1970: ms / 1000))
    }
    static func date(_ s: String) -> Date? {
        let f = DateFormatter()
        f.locale = Locale(identifier: "en_US_POSIX"); f.calendar = Calendar(identifier: .gregorian); f.timeZone = .current
        f.dateFormat = "yyyy-MM-dd"
        return f.date(from: s)
    }
    // "23:59" -> "11:59 PM" in the phone's own style
    static func time(_ hhmm: String) -> String? {
        let p = hhmm.split(separator: ":").compactMap { Int($0) }
        guard p.count >= 2, let d = Calendar.current.date(bySettingHour: p[0], minute: p[1], second: 0, of: Date()) else { return nil }
        let f = DateFormatter(); f.dateStyle = .none; f.timeStyle = .short
        return f.string(from: d)
    }
    static func daysBetween(_ a: String, _ b: String) -> Int? {
        guard let x = date(a), let y = date(b) else { return nil }
        return Calendar.current.dateComponents([.day], from: x, to: y).day
    }
    static func weekday(_ s: String, short: Bool = true) -> String {
        guard let d = date(s) else { return s }
        let f = DateFormatter(); f.setLocalizedDateFormatFromTemplate(short ? "EEE d" : "EEEE")
        return f.string(from: d)
    }
    static func mins(_ m: Int?) -> String {
        guard let m = m, m > 0 else { return "" }
        return m >= 60 ? (m % 60 == 0 ? "\(m / 60)h" : "\(m / 60)h \(m % 60)m") : "\(m)m"
    }
    static func dueLine(_ due: String?, _ time: String?, today: String) -> String {
        guard let due = due, !due.isEmpty else { return "" }
        let t = time.flatMap { $0.isEmpty ? nil : self.time($0) }
        if due < today { return "Overdue" }
        if due == today { return t.map { "Due \($0)" } ?? "Due today" }
        if daysBetween(today, due) == 1 { return t.map { "Due tomorrow \($0)" } ?? "Due tomorrow" }
        return "Due " + weekday(due)
    }
}

enum SBWColor {
    // "#3CC794" -> 0x3CC794
    static func value(_ s: String?) -> UInt32? {
        guard let s = s, s.count == 7, s.hasPrefix("#") else { return nil }
        return UInt32(s.dropFirst(), radix: 16)
    }
    static func parts(_ v: UInt32) -> [Double] { [16, 8, 0].map { Double((v >> $0) & 0xFF) / 255 } }
    static func rgb(_ v: UInt32) -> Color { let c = parts(v); return Color(red: c[0], green: c[1], blue: c[2]) }
    // how far apart two colours are to the eye (WCAG contrast: 1 is the same, 3 is enough for shapes)
    static func contrast(_ a: [Double], _ b: [Double]) -> Double {
        func light(_ c: [Double]) -> Double {
            let l = c.map { $0 <= 0.03928 ? $0 / 12.92 : pow(($0 + 0.055) / 1.055, 2.4) }
            return 0.2126 * l[0] + 0.7152 * l[1] + 0.0722 * l[2]
        }
        let x = light(a), y = light(b)
        return (max(x, y) + 0.05) / (min(x, y) + 0.05)
    }
}

enum SBWLink {
    static func task(_ id: String) -> URL { URL(string: "studyboard://open?task=\(id)") ?? URL(string: "studyboard://action/today")! }
    static func focus(_ id: String) -> URL { URL(string: "studyboard://action/focus?task=\(id)") ?? URL(string: "studyboard://action/focus")! }
    static let today = URL(string: "studyboard://action/today")!
    static let add = URL(string: "studyboard://action/quickadd")!
}

// MARK: - Ticking a task on the widget (iOS 17+)

@available(iOS 17.0, *)
struct SBWCheckOffIntent: AppIntent {
    static var title: LocalizedStringResource = "Check Off Task"
    static var description = IntentDescription("Marks a task done from the Studyboard widget.")
    static var isDiscoverable: Bool = false

    @Parameter(title: "Task ID") var taskID: String

    init() {}
    init(taskID: String) { self.taskID = taskID }

    func perform() async throws -> some IntentResult {
        SBWStore.checkOff(taskID: taskID)
        return .result()
    }
}

// MARK: - The look: Deep Blue Rings

// Studyboard's deep blue with progress rings (the Focus timer card's colours): leaf green is done, tomato is go, pink is an exam.
// Light mode is the same in deep-blue type on pale blue. On a tinted or clear Home Screen iOS drops the colours and the background
// and keeps only how solid each part is, so buttons are drawn as a see-through shape with solid text there.
struct SBWLook: Equatable {
    var dark = true
    var tinted = false

    private static let deepBlue: UInt32 = 0x13235A, paleBlue: UInt32 = 0xE6ECF8
    private func pick(_ d: UInt32, _ l: UInt32) -> Color { SBWColor.rgb(dark ? d : l) }

    var bg: Color { pick(Self.deepBlue, Self.paleBlue) }
    var ink: Color { pick(0xFFFFFF, 0x13235A) }
    var soft: Color { pick(0xC9D6F5, 0x33467A) }
    var muted: Color { pick(0x9DB8FF, 0x4C5F94) }
    var track: Color { ink.opacity(dark ? 0.14 : 0.12) }
    var card: Color { ink.opacity(dark ? 0.08 : 0.06) }
    var done: Color { pick(0x3CC794, 0x1F9A63) }
    var go: Color { pick(0xFF6B55, 0xCF3F29) }
    var late: Color { pick(0xFF9A8A, 0xC8352E) }
    var exam: Color { pick(0xFF9AAE, 0xB8345A) }
    var onFill: Color { pick(0x071433, 0xFFFFFF) }      // text on a go or exam button

    // A course's colour as picked in the app, made lighter (or darker) until it stands out from the background
    func course(_ hex: String?) -> Color {
        var c = SBWColor.parts(SBWColor.value(hex) ?? 0x8A94A6)
        let bg = SBWColor.parts(dark ? Self.deepBlue : Self.paleBlue), to = SBWColor.parts(dark ? 0xFFFFFF : 0x13235A)
        for _ in 0..<12 where SBWColor.contrast(c, bg) < 3.2 {
            c = zip(c, to).map { $0 + ($1 - $0) * 0.12 }
        }
        return Color(red: c[0], green: c[1], blue: c[2])
    }
}

private struct SBWLookKey: EnvironmentKey { static let defaultValue = SBWLook() }
extension EnvironmentValues {
    fileprivate var sbwLook: SBWLook {
        get { self[SBWLookKey.self] }
        set { self[SBWLookKey.self] = newValue }
    }
}

// The app's typeface, for titles and numbers. The Focus timer's setup puts the file in this extension (scripts/ios-focus-fonts.js);
// without it the system's is used
private enum SBWFont {
    static func title(_ size: CGFloat) -> Font {
        UIFont(name: "Lexend-SemiBold", size: size) != nil ? .custom("Lexend-SemiBold", fixedSize: size) : .system(size: size, weight: .bold)
    }
}

// MARK: - Small pieces

private extension View {
    // iOS 17 draws the widget's background itself (and needs to know it, for StandBy and tinted Home Screens)
    // (before iOS 17 a Home Screen widget pads itself; the small Lock Screen ones don't, pad: false)
    @ViewBuilder func sbwBackground(_ c: Color, pad: Bool = true) -> some View {
        if #available(iOSApplicationExtension 17.0, *) { self.containerBackground(c, for: .widget) }
        else if pad { self.padding(16).background(c) }
        else { self }
    }
}

private struct SBWLabel: View {
    @Environment(\.sbwLook) private var look
    let text: String
    var color: Color? = nil
    var body: some View {
        Text(text.uppercased()).font(.system(size: 10.5, weight: .bold)).tracking(0.9).foregroundStyle(color ?? look.muted).lineLimit(1)
    }
}

// How much is done, as a ring. What's in the middle is up to the caller
private struct SBWRing<Middle: View>: View {
    @Environment(\.sbwLook) private var look
    let value: Double
    let color: Color
    let size: CGFloat
    let width: CGFloat
    @ViewBuilder var middle: Middle
    var body: some View {
        ZStack {
            Circle().strokeBorder(look.track, lineWidth: width)
            Circle().trim(from: 0, to: CGFloat(min(1, max(0, value))))
                .stroke(color, style: StrokeStyle(lineWidth: width, lineCap: .round))
                .rotationEffect(.degrees(-90))
                .padding(width / 2)
                .widgetAccentable()
            middle
        }
        .frame(width: size, height: size)
    }
}

// Today's ring: how much of the list is done
private struct SBWDayRing<Middle: View>: View {
    @Environment(\.sbwLook) private var look
    let m: SBWModel
    let size: CGFloat
    let width: CGFloat
    @ViewBuilder var middle: Middle
    var body: some View {
        SBWRing(value: m.total > 0 ? Double(m.doneCount) / Double(m.total) : 0, color: look.done, size: size, width: width) { middle }
            .accessibilityElement(children: .ignore)
            .accessibilityLabel("\(m.doneCount) of \(m.total) done")
    }
}

// Everything done: a full ring with a tick in it
private struct SBWDoneRing: View {
    @Environment(\.sbwLook) private var look
    let size: CGFloat
    var body: some View {
        SBWRing(value: 1, color: look.done, size: size, width: size * 0.1) {
            Image(systemName: "checkmark").font(.system(size: size * 0.36, weight: .bold)).foregroundStyle(look.done).widgetAccentable()
        }
        .accessibilityHidden(true)
    }
}

// The exam's ring: how ready you are, around how long there is
private struct SBWExamRing: View {
    @Environment(\.sbwLook) private var look
    let e: SBWExam
    let size: CGFloat
    var body: some View {
        let days = e.days ?? 0
        SBWRing(value: Double(e.ready ?? 0) / 100, color: look.exam, size: size, width: size * 0.09) {
            VStack(spacing: 1) {
                Text(days == 0 ? "Today" : "\(days)d").font(SBWFont.title(days == 0 ? size * 0.2 : size * 0.29)).foregroundStyle(look.ink)
                if let r = e.ready { Text("\(r)% ready").font(.system(size: 9.5, weight: .semibold)).foregroundStyle(look.soft) }
            }
        }
        .accessibilityElement(children: .ignore)
        .accessibilityLabel("Exam " + SBWExamLine.when(e) + (e.ready.map { ", \($0)% ready" } ?? ""))
    }
}

private struct SBWPill: View {
    @Environment(\.sbwLook) private var look
    let text: String
    var icon: String? = nil
    var color: Color? = nil
    var body: some View {
        HStack(spacing: 5) {
            if let icon = icon { Image(systemName: icon).font(.system(size: 9.5, weight: .bold)) }
            Text(text).font(.system(size: 12, weight: .bold)).lineLimit(1).minimumScaleFactor(0.8)
        }
        .foregroundStyle(look.tinted ? Color.white : look.onFill)
        .padding(.horizontal, 12).padding(.vertical, 7)
        .background(Capsule().fill(look.tinted ? Color.white.opacity(0.22) : (color ?? look.go)))
        .contentShape(Capsule())
        .widgetAccentable()
    }
}

// Start Focus on the next task. The small size can't hold a link, so there it's a button (iOS 17+) that opens the app and starts it
private struct SBWFocusButton: View {
    let next: SBWNext
    var small = false
    var body: some View {
        if !small {
            Link(destination: SBWLink.focus(next.id)) { SBWPill(text: "Start Focus", icon: "play.fill") }
        } else if #available(iOSApplicationExtension 17.0, *) {
            Button(intent: SBWStartFocusIntent(taskID: next.id)) { SBWPill(text: "Start Focus", icon: "play.fill") }.buttonStyle(.plain)
        }
    }
}

// The course and when it's due, after a dot in the course's colour
private struct SBWMeta: View {
    @Environment(\.sbwLook) private var look
    let color: String?
    let parts: [String?]
    var late = false
    var body: some View {
        let text = parts.compactMap { $0 }.filter { !$0.isEmpty }.joined(separator: " · ")
        if !text.isEmpty {
            HStack(spacing: 5) {
                Circle().fill(late ? look.late : look.course(color)).frame(width: 7, height: 7)
                Text(text).font(.system(size: 11, weight: .semibold)).foregroundStyle(late ? look.late : look.soft).lineLimit(1)
            }
        }
    }
}

private struct SBWCircle: View {
    @Environment(\.sbwLook) private var look
    let task: SBWTask
    var body: some View {
        let ring = ZStack {
            if task.done == true {
                Circle().fill(look.tinted ? Color.white.opacity(0.22) : look.done)
                Image(systemName: "checkmark").font(.system(size: 9, weight: .heavy)).foregroundStyle(look.tinted ? Color.white : look.onFill)
            } else {
                // filled with the background, so the line down the large size's list passes behind it
                if !look.tinted { Circle().fill(look.bg) }
                Circle().strokeBorder(look.course(task.color), lineWidth: 2)
            }
        }
        .frame(width: 18, height: 18)
        .widgetAccentable()
        if #available(iOSApplicationExtension 17.0, *) {
            if task.done != true {
                Button(intent: SBWCheckOffIntent(taskID: task.id)) { ring.contentShape(Circle()) }
                    .buttonStyle(.plain)
                    .accessibilityLabel("Mark done: \(task.title)")
            } else {
                ring
            }
        } else {
            ring
        }
    }
}

private struct SBWRow: View {
    @Environment(\.sbwLook) private var look
    let m: SBWModel
    let task: SBWTask
    var size: CGFloat = 13
    var body: some View {
        let done = task.done == true, late = !done && task.late == true
        HStack(spacing: 9) {
            SBWCircle(task: task)
            Link(destination: SBWLink.task(task.id)) {
                HStack(spacing: 6) {
                    Text(task.title).font(.system(size: size, weight: .semibold)).lineLimit(1).privacySensitive()
                        .strikethrough(done).foregroundStyle(done ? look.muted : look.ink)
                    Spacer(minLength: 4)
                    Text(late ? "Late" : done ? "Done" : m.side(task)).font(.system(size: size - 1.5, weight: late ? .bold : .medium)).monospacedDigit()
                        .foregroundStyle(late ? look.late : look.muted).lineLimit(1)
                }
            }
        }
    }
}

// The exam on one line: under Do This Next, or as a row. The days come first, so a long title can't push them off the end
private struct SBWExamLine: View {
    @Environment(\.sbwLook) private var look
    let e: SBWExam
    let next: SBWNext?
    static func when(_ e: SBWExam) -> String { e.days == 0 ? "today" : e.days == 1 ? "tomorrow" : "in \(e.days ?? 0) days" }
    var body: some View {
        // (when studying for the exam is the next task, its title is already there)
        let rest = next?.id == e.id ? e.ready.map { "\($0)% ready" } : e.title
        HStack(spacing: 5) {
            Image(systemName: "graduationcap.fill").font(.system(size: 9.5, weight: .bold)).widgetAccentable()
            Text("Exam " + Self.when(e)).font(.system(size: 11, weight: .bold)).lineLimit(1).layoutPriority(1)
            if let rest = rest { Text(rest).font(.system(size: 11, weight: .semibold)).foregroundStyle(look.soft).lineLimit(1).privacySensitive() }
        }
        .foregroundStyle(look.exam)
    }
}

// MARK: - Today: small (Do This Next)

private struct SBWSmall: View {
    @Environment(\.sbwLook) private var look
    let m: SBWModel
    var body: some View {
        switch m.mode {
        case .setup:
            SBWPrompt(title: "Your day will show up here", sub: "Open Studyboard to start.")
        case .exam(let e):
            VStack(spacing: 0) {
                SBWLabel(text: e.title, color: look.exam).privacySensitive().frame(maxWidth: .infinity, alignment: .leading)
                Spacer(minLength: 4)
                SBWExamRing(e: e, size: 82)
                Spacer(minLength: 4)
                Text("Study for It").font(.system(size: 12, weight: .bold)).foregroundStyle(look.exam).widgetAccentable()
            }
        case .allDone:
            VStack(spacing: 0) {
                SBWDoneRing(size: 60)
                Text(m.left == 0 ? "All done today!" : "\(m.left) more to do").font(SBWFont.title(15)).foregroundStyle(look.ink).lineLimit(1).minimumScaleFactor(0.8).padding(.top, 10)
                if let u = m.upcoming { SBWNextUp(u: u, lines: 2).multilineTextAlignment(.center).padding(.top, 4) }
            }.frame(maxWidth: .infinity, maxHeight: .infinity)
        case .dayOff, .nothing:
            SBWFree(m: m)
        case .overdue, .day:
            if let n = m.next {
                let line = SBWFormat.dueLine(n.due, n.time, today: m.todayKey)
                VStack(alignment: .leading, spacing: 0) {
                    HStack(alignment: .top, spacing: 4) {
                        VStack(alignment: .leading, spacing: 3) {
                            SBWLabel(text: "Do this next").minimumScaleFactor(0.8)
                            if let mins = n.mins { Text(SBWFormat.mins(mins)).font(.system(size: 12, weight: .bold)).foregroundStyle(look.ink) }
                        }
                        Spacer(minLength: 0)
                        SBWDayRing(m: m, size: 30, width: 4.5) { Text("\(m.left)").font(SBWFont.title(11)).foregroundStyle(look.ink) }
                    }
                    Text(n.title).font(SBWFont.title(15.5)).foregroundStyle(look.ink).lineLimit(2).minimumScaleFactor(0.85).privacySensitive().padding(.top, 5)
                    Spacer(minLength: 2)
                    // (when studying for the exam is the next task, the exam's own line says when it is)
                    SBWMeta(color: n.color, parts: [n.course, n.id == m.exam?.id ? nil : line], late: line == "Overdue")
                    if let e = m.exam { SBWExamLine(e: e, next: n).padding(.top, 5) }
                    else { SBWFocusButton(next: n, small: true).padding(.top, 7) }
                }.frame(maxWidth: .infinity, alignment: .leading)
            } else {
                SBWFree(m: m)
            }
        }
    }
}

private struct SBWPrompt: View {
    @Environment(\.sbwLook) private var look
    let title: String
    let sub: String
    var body: some View {
        VStack(alignment: .leading, spacing: 5) {
            Image(systemName: "graduationcap.fill").font(.title2).foregroundStyle(look.done).widgetAccentable()
            Spacer(minLength: 0)
            Text(title).font(SBWFont.title(15)).foregroundStyle(look.ink).lineLimit(3)
            Text(sub).font(.caption).foregroundStyle(look.soft).lineLimit(2)
        }.frame(maxWidth: .infinity, alignment: .leading)
    }
}

// "Tuesday: Problem Set 9", when there's nothing left today
private struct SBWNextUp: View {
    @Environment(\.sbwLook) private var look
    let u: (SBWDay, SBWDayItem)
    var lines = 1
    var body: some View {
        Text("\(SBWFormat.weekday(u.0.date, short: false)): \(u.1.title)").font(.system(size: 11, weight: .semibold)).foregroundStyle(look.muted).lineLimit(lines).privacySensitive()
    }
}

private struct SBWFree: View {
    @Environment(\.sbwLook) private var look
    let m: SBWModel
    var body: some View {
        VStack(alignment: .leading, spacing: 4) {
            HStack(alignment: .top) {
                SBWLabel(text: SBWFormat.weekday(m.todayKey, short: false))
                Spacer(minLength: 0)
                Image(systemName: m.dayOff ? "sun.max.fill" : "checkmark.circle.fill").font(.system(size: 24)).foregroundStyle(m.dayOff ? look.go : look.done).widgetAccentable()
            }
            Text(m.dayOff ? "Day Off" : "Nothing planned").font(SBWFont.title(18)).foregroundStyle(look.ink).lineLimit(2)
            Text(m.dayOff ? "No study time today. Enjoy it." : "A free day so far.").font(.system(size: 12, weight: .medium)).foregroundStyle(look.soft).lineLimit(2)
            Spacer(minLength: 0)
            if let u = m.upcoming { SBWNextUp(u: u, lines: 2) }
        }.frame(maxWidth: .infinity, alignment: .leading)
    }
}

// MARK: - Today: medium

private struct SBWMedium: View {
    @Environment(\.sbwLook) private var look
    let m: SBWModel
    var body: some View {
        switch m.mode {
        case .setup:
            HStack(spacing: 14) {
                Image(systemName: "graduationcap.fill").font(.system(size: 34)).foregroundStyle(look.done).widgetAccentable()
                VStack(alignment: .leading, spacing: 6) {
                    Text("Your day will show up here").font(SBWFont.title(16)).foregroundStyle(look.ink)
                    Text("Add a task or connect your school site to start.").font(.caption).foregroundStyle(look.soft)
                    Link(destination: SBWLink.add) { SBWPill(text: "Add a Task", icon: "plus") }
                }
                Spacer(minLength: 0)
            }
        case .exam(let e):
            HStack(spacing: 16) {
                SBWExamRing(e: e, size: 96)
                VStack(alignment: .leading, spacing: 5) {
                    SBWLabel(text: "Exam " + SBWExamLine.when(e), color: look.exam)
                    Text(e.title).font(SBWFont.title(16)).foregroundStyle(look.ink).lineLimit(2).privacySensitive()
                    SBWMeta(color: e.color, parts: [e.course, e.time.flatMap { SBWFormat.time($0) }])
                    Spacer(minLength: 0)
                    if let a = m.open.first(where: { $0.id != e.id }) {
                        Text("Also due: \(a.title)").font(.system(size: 11, weight: .semibold)).foregroundStyle(look.muted).lineLimit(1).privacySensitive()
                    }
                    Link(destination: SBWLink.task(e.id)) { SBWPill(text: "Study for It", color: look.exam) }
                }.frame(maxWidth: .infinity, alignment: .leading)
            }
        case .allDone:
            HStack(spacing: 18) {
                SBWDoneRing(size: 88)
                VStack(alignment: .leading, spacing: 5) {
                    SBWLabel(text: "\(m.doneCount) of \(m.total) done", color: look.done)
                    Text(m.left == 0 ? "All done today!" : "\(m.left) more to do today").font(SBWFont.title(18)).foregroundStyle(look.ink).lineLimit(2)
                    if let u = m.upcoming { SBWNextUp(u: u, lines: 2) }
                }.frame(maxWidth: .infinity, alignment: .leading)
            }.frame(maxHeight: .infinity)
        case .dayOff, .nothing:
            SBWFree(m: m)
        case .overdue, .day:
            if let n = m.next {
                HStack(spacing: 16) {
                    VStack(spacing: 8) {
                        SBWDayRing(m: m, size: 84, width: 8) {
                            VStack(spacing: 2) {
                                (Text("\(m.doneCount)").foregroundColor(look.ink) + Text("/\(m.total)").foregroundColor(look.muted)).font(SBWFont.title(20)).lineLimit(1).minimumScaleFactor(0.7)
                                Text("DONE").font(.system(size: 9, weight: .bold)).tracking(0.8).foregroundStyle(look.muted)
                            }.padding(.horizontal, 12)
                        }
                        SBWFocusButton(next: n)
                    }.frame(width: 104)
                    SBWNextAndRows(m: m, n: n)
                }
            } else {
                SBWFree(m: m)
            }
        }
    }
}

// Do This Next, then what comes after it: two more tasks, or one and the exam when that's within 3 days
private struct SBWNextAndRows: View {
    @Environment(\.sbwLook) private var look
    let m: SBWModel
    let n: SBWNext
    var body: some View {
        let line = SBWFormat.dueLine(n.due, n.time, today: m.todayKey), late = m.open.filter { $0.late == true }.count
        let after = Array(m.after(n).prefix(m.exam == nil ? 2 : 1))
        VStack(alignment: .leading, spacing: 0) {
            HStack(spacing: 6) {
                SBWLabel(text: "Next" + (n.mins.map { " · " + SBWFormat.mins($0) } ?? ""))
                Spacer(minLength: 0)
                if late > 0 { SBWLabel(text: "\(late) overdue", color: look.late) }
            }
            HStack(alignment: .top, spacing: 8) {
                if let t = m.open.first(where: { $0.id == n.id }) { SBWCircle(task: t).padding(.top, 1) }
                Link(destination: SBWLink.task(n.id)) {
                    VStack(alignment: .leading, spacing: 4) {
                        Text(n.title).font(SBWFont.title(15)).foregroundStyle(look.ink).lineLimit(2).minimumScaleFactor(0.9).privacySensitive()
                        SBWMeta(color: n.color, parts: [n.course, n.id == m.exam?.id ? nil : line], late: line == "Overdue")
                    }
                }
            }.padding(.top, 5)
            Spacer(minLength: 3)
            if !after.isEmpty || m.exam != nil {
                Rectangle().fill(look.track).frame(height: 1)
                VStack(alignment: .leading, spacing: 4) {
                    ForEach(after) { t in SBWRow(m: m, task: t, size: 12) }
                    if let e = m.exam { Link(destination: SBWLink.task(e.id)) { SBWExamLine(e: e, next: n) } }
                }.padding(.top, 6)
            } else if !m.fresh {
                SBWPlanHint()
            }
        }.frame(maxWidth: .infinity, alignment: .leading)
    }
}

private struct SBWPlanHint: View {
    @Environment(\.sbwLook) private var look
    var body: some View { Text("Open Studyboard to plan today").font(.system(size: 11, weight: .medium)).foregroundStyle(look.muted).lineLimit(1) }
}

// MARK: - Today: large

private struct SBWLarge: View {
    @Environment(\.sbwLook) private var look
    let m: SBWModel
    var body: some View {
        VStack(alignment: .leading, spacing: 11) {
            HStack(spacing: 12) {
                SBWDayRing(m: m, size: 46, width: 6) { EmptyView() }
                VStack(alignment: .leading, spacing: 2) {
                    Text(m.fresh ? (m.data?.dateLabel ?? "Today") : SBWFormat.weekday(m.todayKey, short: false)).font(SBWFont.title(18)).foregroundStyle(look.ink).lineLimit(1).minimumScaleFactor(0.75)
                    Text(sub).font(.system(size: 12, weight: .semibold)).foregroundStyle(look.muted).lineLimit(1)
                }
                Spacer(minLength: 0)
            }
            switch m.mode {
            case .setup, .exam, .allDone, .dayOff, .nothing:
                SBWMedium(m: m).frame(maxHeight: 132)
                Rectangle().fill(look.track).frame(height: 1)
                SBWWeekList(m: m, days: 4)
                Spacer(minLength: 0)
            case .overdue, .day:
                // (at its full height, so a long title isn't the part that gets cut when it's tight)
                if let n = m.next { SBWNextCard(m: m, n: n).fixedSize(horizontal: false, vertical: true) }
                // as many rows as this phone has room for
                let rows = m.next.map { m.after($0) + m.tasks.filter { $0.done == true } } ?? m.tasks
                ViewThatFits(in: .vertical) {
                    SBWTimeline(m: m, tasks: Array(rows.prefix(5)))
                    SBWTimeline(m: m, tasks: Array(rows.prefix(4)))
                    SBWTimeline(m: m, tasks: Array(rows.prefix(3)))
                    SBWTimeline(m: m, tasks: Array(rows.prefix(2)))
                    SBWTimeline(m: m, tasks: Array(rows.prefix(1)))
                }
                .frame(maxHeight: .infinity, alignment: .top)
                if let e = m.examAhead {
                    SBWExamCard(e: e)
                } else if !m.fresh {
                    SBWPlanHint()
                } else if let c = m.data?.cards, c > 0 {
                    Label("\(c) \(c == 1 ? "card" : "cards") due", systemImage: "rectangle.on.rectangle").font(.system(size: 12, weight: .semibold)).foregroundStyle(look.muted)
                }
            }
        }
    }
    private var sub: String {
        let late = m.open.filter { $0.late == true }.count
        return [m.total == 0 ? "Nothing on today's list" : "\(m.doneCount) of \(m.total) done", late > 0 ? "\(late) overdue" : "",
                m.minsLeft > 0 ? SBWFormat.mins(m.minsLeft) + " left" : ""].filter { !$0.isEmpty }.joined(separator: " · ")
    }
}

private struct SBWNextCard: View {
    @Environment(\.sbwLook) private var look
    let m: SBWModel
    let n: SBWNext
    var body: some View {
        let line = SBWFormat.dueLine(n.due, n.time, today: m.todayKey)
        VStack(alignment: .leading, spacing: 6) {
            HStack(alignment: .center) {
                SBWLabel(text: "Do this next" + (n.mins.map { " · " + SBWFormat.mins($0) } ?? ""))
                Spacer(minLength: 4)
                SBWFocusButton(next: n)
            }
            HStack(alignment: .top, spacing: 9) {
                if let t = m.open.first(where: { $0.id == n.id }) { SBWCircle(task: t).padding(.top, 2) }
                Link(destination: SBWLink.task(n.id)) {
                    VStack(alignment: .leading, spacing: 4) {
                        Text(n.title).font(SBWFont.title(16)).foregroundStyle(look.ink).lineLimit(2).privacySensitive()
                        // why it's next, when the app says ("From 5:20 PM"), else when it's due
                        SBWMeta(color: n.color, parts: [n.course, line == "Overdue" ? line : (n.why ?? "").isEmpty ? line : n.why], late: line == "Overdue")
                    }
                }
            }
        }
        .padding(12)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(RoundedRectangle(cornerRadius: 14).fill(look.card))
    }
}

// The rest of the day, on a line
private struct SBWTimeline: View {
    @Environment(\.sbwLook) private var look
    let m: SBWModel
    let tasks: [SBWTask]
    var body: some View {
        VStack(alignment: .leading, spacing: 0) {
            ForEach(tasks) { t in SBWRow(m: m, task: t).frame(minHeight: 25, maxHeight: 34) }
        }
        .background(alignment: .leading) {
            if tasks.count > 1 && !look.tinted { Rectangle().fill(look.track).frame(width: 2).padding(.vertical, 14).padding(.leading, 8) }
        }
        .padding(.leading, 12)
    }
}

private struct SBWExamCard: View {
    @Environment(\.sbwLook) private var look
    let e: SBWExam
    var body: some View {
        Link(destination: SBWLink.task(e.id)) {
            HStack(spacing: 11) {
                SBWRing(value: Double(e.ready ?? 0) / 100, color: look.exam, size: 34, width: 5) {
                    if e.ready == nil { Image(systemName: "graduationcap.fill").font(.system(size: 12)).foregroundStyle(look.exam) }
                }
                VStack(alignment: .leading, spacing: 2) {
                    Text(e.title).font(.system(size: 13, weight: .bold)).foregroundStyle(look.ink).lineLimit(1).privacySensitive()
                    Text(["Exam " + SBWExamLine.when(e), e.ready.map { "\($0)% ready" }, e.time.flatMap { SBWFormat.time($0) }].compactMap { $0 }.joined(separator: " · "))
                        .font(.system(size: 11, weight: .semibold)).foregroundStyle(look.exam).lineLimit(1)
                }
                Spacer(minLength: 0)
            }
            .padding(.horizontal, 12).padding(.vertical, 9)
            .background(RoundedRectangle(cornerRadius: 14).fill(look.card))
        }
    }
}

// The days after today, one line each
private struct SBWWeekList: View {
    @Environment(\.sbwLook) private var look
    let m: SBWModel
    let days: Int
    var body: some View {
        VStack(alignment: .leading, spacing: 9) {
            ForEach(Array(m.week.prefix(days))) { d in
                HStack(alignment: .top, spacing: 10) {
                    Text(SBWFormat.weekday(d.date)).font(.system(size: 12, weight: .bold)).foregroundStyle(look.muted).frame(width: 54, alignment: .leading)
                    Text(d.off == true ? "Day Off" : d.items.isEmpty ? "Nothing due" : d.items.map { $0.title }.joined(separator: " · "))
                        .font(.system(size: 13, weight: d.items.isEmpty ? .regular : .semibold)).foregroundStyle(d.items.isEmpty ? look.soft : look.ink).lineLimit(1).privacySensitive()
                }
            }
        }
    }
}

// MARK: - Today: extra large (iPad)

private struct SBWExtraLarge: View {
    @Environment(\.sbwLook) private var look
    let m: SBWModel
    var body: some View {
        HStack(alignment: .top, spacing: 18) {
            SBWLarge(m: m).frame(maxWidth: .infinity)
            VStack(alignment: .leading, spacing: 8) {
                SBWLabel(text: "The week ahead")
                ForEach(Array(m.week.prefix(5))) { d in
                    let exam = d.items.contains { $0.exam == true }, heavy = exam || d.items.count + (d.more ?? 0) >= 3
                    HStack(alignment: .top, spacing: 10) {
                        Text(SBWFormat.weekday(d.date)).font(.system(size: 12, weight: .bold)).foregroundStyle(heavy ? look.exam : look.muted).frame(width: 54, alignment: .leading)
                        VStack(alignment: .leading, spacing: 3) {
                            if d.off == true || d.items.isEmpty {
                                Text(d.off == true ? "Day Off" : "Nothing due").font(.system(size: 12)).foregroundStyle(look.soft)
                            }
                            ForEach(d.items.prefix(2)) { i in
                                Link(destination: SBWLink.task(i.id)) {
                                    HStack(spacing: 6) {
                                        Circle().fill(look.course(i.color)).frame(width: 7, height: 7)
                                        Text(i.title).font(.system(size: 12.5, weight: i.exam == true ? .bold : .medium)).foregroundStyle(look.ink).lineLimit(1).privacySensitive()
                                    }
                                }
                            }
                        }
                        Spacer(minLength: 0)
                        if d.items.count + (d.more ?? 0) > 2 { Text("+\(d.items.count + (d.more ?? 0) - 2)").font(.system(size: 11, weight: .semibold)).foregroundStyle(look.muted) }
                    }
                    .padding(.horizontal, 10).padding(.vertical, 7)
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .background(RoundedRectangle(cornerRadius: 10).fill(heavy ? look.exam.opacity(0.14) : look.card))
                }
                Spacer(minLength: 0)
            }.frame(maxWidth: .infinity)
        }
    }
}

// MARK: - Today widget

struct SBWTodayView: View {
    @Environment(\.widgetFamily) var family
    @Environment(\.colorScheme) private var scheme
    @Environment(\.widgetRenderingMode) private var rendering
    let entry: SBWEntry
    var body: some View {
        let m = SBWModel(data: entry.data, now: entry.date)
        // (where iOS takes the colours away it draws on dark glass, so the light look's dark type isn't used there)
        let look = SBWLook(dark: scheme == .dark || rendering != .fullColor, tinted: rendering != .fullColor)
        Group {
            switch family {
            case .systemSmall: SBWSmall(m: m)
            case .systemMedium: SBWMedium(m: m)
            case .systemLarge: SBWLarge(m: m)
            case .systemExtraLarge: SBWExtraLarge(m: m)
            default: SBWSmall(m: m)
            }
        }
        .environment(\.sbwLook, look)
        .widgetURL(family == .systemSmall ? (m.next.map { SBWLink.task($0.id) } ?? SBWLink.today) : SBWLink.today)
        .sbwBackground(look.bg)
    }
}

struct StudyboardTodayWidget: Widget {
    let kind = "StudyboardToday"
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: kind, provider: SBWProvider()) { entry in
            SBWTodayView(entry: entry)
        }
        .configurationDisplayName("Today")
        .description("Do This Next and the rest of today's plan. Tick tasks off right on the widget.")
        .supportedFamilies([.systemSmall, .systemMedium, .systemLarge, .systemExtraLarge])
    }
}

// MARK: - Lock Screen

struct SBWLockView: View {
    @Environment(\.widgetFamily) var family
    let entry: SBWEntry
    var body: some View {
        let m = SBWModel(data: entry.data, now: entry.date)
        Group {
            switch family {
            case .accessoryCircular:
                if m.tasks.isEmpty {
                    Image(systemName: m.dayOff ? "sun.max" : "graduationcap").font(.title2)
                } else {
                    Gauge(value: Double(m.doneCount), in: 0...Double(max(1, m.total))) {
                        Image(systemName: "checkmark")
                    } currentValueLabel: {
                        Text("\(m.doneCount)/\(m.total)")
                    }
                    .gaugeStyle(.accessoryCircularCapacity)
                }
            case .accessoryInline:
                Text(inline(m))
            default:
                rectangular(m)
            }
        }
        .widgetURL(m.next.map { SBWLink.task($0.id) } ?? SBWLink.today)
        .sbwBackground(Color.clear, pad: false)
    }

    private func inline(_ m: SBWModel) -> String {
        if let e = m.exam, let d = e.days { return d == 0 ? "\(e.title) today" : "\(e.title) in \(d) \(d == 1 ? "day" : "days")" }
        if m.tasks.isEmpty { return m.dayOff ? "Day Off" : "Nothing planned today" }
        return m.left == 0 ? "Today's plan is done" : "\(m.left) \(m.left == 1 ? "task" : "tasks") left today"
    }

    @ViewBuilder private func rectangular(_ m: SBWModel) -> some View {
        HStack(spacing: 9) {
            if m.total > 0 {
                SBWDayRing(m: m, size: 34, width: 4.5) {
                    if m.left == 0 { Image(systemName: "checkmark").font(.system(size: 13, weight: .bold)) }
                    else { Text("\(m.left)").font(SBWFont.title(13)) }
                }
            }
            VStack(alignment: .leading, spacing: 1) {
                switch m.mode {
                case .exam(let e):
                    Text("EXAM MODE").font(.system(size: 11, weight: .bold))
                    Text(e.title).font(.headline).lineLimit(1).privacySensitive()
                    Text((e.days ?? 0) == 0 ? "Today" : "In \(e.days ?? 0) \((e.days ?? 0) == 1 ? "day" : "days")" + (e.ready.map { " · ready \($0)%" } ?? "")).font(.caption)
                case .setup:
                    Text("Studyboard").font(.headline)
                    Text("Open the app to see your day").font(.caption).lineLimit(2)
                case .allDone, .dayOff, .nothing:
                    Text(m.tasks.isEmpty ? (m.dayOff ? "DAY OFF" : "TODAY") : m.left == 0 ? "ALL DONE" : "TODAY").font(.system(size: 11, weight: .bold))
                    Text(m.tasks.isEmpty ? "Nothing planned" : m.left == 0 ? "Today's plan is done" : "\(m.left) more to do").font(.headline).lineLimit(1).minimumScaleFactor(0.8)
                    if let u = m.upcoming { Text("\(SBWFormat.weekday(u.0.date)): \(u.1.title)").font(.caption).lineLimit(1).privacySensitive() }
                case .overdue, .day:
                    if let n = m.next {
                        Text("NEXT" + (n.mins.map { " · " + SBWFormat.mins($0) } ?? "")).font(.system(size: 11, weight: .bold))
                        Text(n.title).font(.headline).lineLimit(1).privacySensitive()
                        if let e = m.exam { Text("Exam " + SBWExamLine.when(e) + (n.id == e.id ? "" : ": " + e.title)).font(.caption).lineLimit(1).privacySensitive() }
                        else { Text([SBWFormat.dueLine(n.due, n.time, today: m.todayKey), "\(m.left) left"].filter { !$0.isEmpty }.joined(separator: " · ")).font(.caption).lineLimit(1) }
                    }
                }
            }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
    }
}

struct StudyboardLockWidget: Widget {
    let kind = "StudyboardLock"
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: kind, provider: SBWProvider()) { entry in
            SBWLockView(entry: entry)
        }
        .configurationDisplayName("Up Next")
        .description("Your next task, today's progress, or the next exam. Task names stay hidden while the phone is locked.")
        .supportedFamilies([.accessoryRectangular, .accessoryCircular, .accessoryInline])
    }
}

// MARK: - The widget gallery's sample day

enum SBWSample {
    static var day: SBWData {
        let today = SBWModel.key(Date())
        let tomorrow = SBWModel.key(Calendar.current.date(byAdding: .day, value: 1, to: Date()) ?? Date())
        return SBWData(v: 1, day: today, at: Date().timeIntervalSince1970 * 1000, dateLabel: "Today",
                       next: SBWNext(id: "s1", title: "Discussion Post 4", course: "ENGL 1100", color: "#D06A2E", why: "Due tonight", mins: 60, due: today, time: "23:59"),
                       tasks: [SBWTask(id: "s0", title: "Read chapter 4", course: "HIST", color: "#8E5BD0", meta: "Done", done: true, late: false, due: today, time: nil, exam: false),
                               SBWTask(id: "s1", title: "Discussion Post 4", course: "ENGL 1100", color: "#D06A2E", meta: "Due 11:59 PM", done: false, late: false, due: today, time: "23:59", exam: false),
                               SBWTask(id: "s2", title: "Study for Chapter 6 Quiz", course: "PSYC 1010", color: "#3A6FD8", meta: "30m today", done: false, late: false, due: tomorrow, time: nil, exam: false),
                               SBWTask(id: "s3", title: "Lab report draft", course: "BIO 1010", color: "#2A9D8F", meta: "45m today", done: false, late: false, due: nil, time: nil, exam: false)],
                       more: 0, cards: 24, dayOff: false, exam: nil, focus: nil,
                       days: [SBWDay(date: tomorrow, off: false, items: [SBWDayItem(id: "s4", title: "Chapter 6 Quiz", course: "PSYC 1010", color: "#3A6FD8", time: "09:00", exam: true)], more: 0)],
                       theme: SBWTheme(accent: "#2C55D6", accentInk: "#FFFFFF", late: "#C8352E"))
    }
}
