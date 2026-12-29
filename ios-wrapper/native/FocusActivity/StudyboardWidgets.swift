// UNTESTED: written without compiler access
import ActivityKit
import AppIntents
import SwiftUI
import UIKit
import WidgetKit

// The Focus timer's Live Activity, and the Home Screen and Lock Screen widgets (native/HomeWidgets: add StudyboardHomeWidgets.swift and
// StudyboardHomeWidgetData.swift to this target too, see README-IOS.md 3d). The widgets are left out until their files are in the
// project: npm run ios:stage sets STUDYBOARD_HOME_WIDGETS for this target once StudyboardHomeWidgets.swift is there, so a project
// without them still builds with the Focus timer alone. The group call's Live Activity (native/Call/StudyboardCallWidget.swift) is
// listed the same way under STUDYBOARD_CALL, which ios:stage sets once that file is in this target (scripts/ios-call.js).
// iOS 18+ (and so watchOS 11+ on a paired Apple Watch) gets the Live Activity with a layout made for the watch's Smart Stack;
// older iOS gets the plain one. One or the other, never both (two configurations for the same attributes would clash). The choice
// is made in a plain main() rather than inside the bundle: WidgetBundleBuilder rejects #unavailable and if/else, and an
// #available inside a bundle has crashed on iOS 17 ("WidgetBundleBuilder includes an unknown OS version").
@main
struct StudyboardWidgetsMain {
    static func main() {
        if #available(iOS 18.0, *) {
            StudyboardWidgets18.main()
        } else {
            StudyboardWidgets.main()
        }
    }
}

@available(iOS 18.0, *)
struct StudyboardWidgets18: WidgetBundle {
    var body: some Widget {
        StudyboardFocusLiveActivityWatch()
        #if STUDYBOARD_CALL
        StudyboardCallLiveActivity()
        #endif
        #if STUDYBOARD_HOME_WIDGETS
        StudyboardTodayWidget()
        StudyboardLockWidget()
        #endif
    }
}

struct StudyboardWidgets: WidgetBundle {
    var body: some Widget {
        StudyboardFocusLiveActivity()
        #if STUDYBOARD_CALL
        StudyboardCallLiveActivity()
        #endif
        #if STUDYBOARD_HOME_WIDGETS
        StudyboardTodayWidget()
        StudyboardLockWidget()
        #endif
    }
}

private extension Color {
    init(hex: String) {
        var v: UInt64 = 0
        Scanner(string: String(hex.dropFirst())).scanHexInt64(&v)
        self.init(red: Double((v >> 16) & 0xFF) / 255, green: Double((v >> 8) & 0xFF) / 255, blue: Double(v & 0xFF) / 255)
    }
}

// The app's dark-mode colours (--tomato, --leaf, --ink), used on the Lock Screen, in the Dynamic Island and on the watch alike
private let tomatoRed = Color(hex: "#FF6B55")
private let leafGreen = Color(hex: "#3CC794")
private let navy = Color(hex: "#071433")
private let ink = Color(hex: "#F2F6FD")
private let muted = Color(hex: "#C6D2EA")

// The app's typeface. The two files (FocusActivity/Fonts) are put in the widget extension by npm run ios:stage
// (scripts/ios-focus-fonts.js); without them the system's fonts are used. The digits are Lexend Bold with every digit the same
// width, so the time doesn't shift as it counts.
private enum Lexend {
    static func digits(_ size: CGFloat) -> Font {
        UIFont(name: "StudyboardDigits-Bold", size: size) != nil ? .custom("StudyboardDigits-Bold", fixedSize: size)
            : .system(size: size * 0.92, weight: .bold, design: .rounded)
    }
    static func label(_ size: CGFloat) -> Font {
        UIFont(name: "Lexend-SemiBold", size: size) != nil ? .custom("Lexend-SemiBold", fixedSize: size) : .system(size: size, weight: .semibold)
    }
}

// the mode's colour (not called tint: inside a view that name is SwiftUI's own .tint modifier)
private func modeColor(_ s: StudyboardFocusAttributes.ContentState) -> Color { s.mode == "focus" ? tomatoRed : leafGreen }
private func clock(_ secs: Int) -> String { String(format: "%d:%02d", secs / 60, secs % 60) }

// The time left
private struct TimeLeft: View {
    let s: StudyboardFocusAttributes.ContentState
    var body: some View {
        if s.pausedLeft > 0 {
            Text(clock(s.pausedLeft)).monospacedDigit()
        } else {
            Text(timerInterval: s.startedAt...s.endsAt, countsDown: true).monospacedDigit()
        }
    }
}

// Studyboard's tomato: the same drawing as the app's focus button (TOMATO in src/js/01-focus.js, a 24 by 24 grid), in the
// app's dark-mode colours. Change both together.
private struct TomatoBody: Shape {
    func path(in r: CGRect) -> Path {
        var p = Path()
        p.move(to: CGPoint(x: 12, y: 8.1))
        p.addCurve(to: CGPoint(x: 4.6, y: 10), control1: CGPoint(x: 9.7, y: 7.1), control2: CGPoint(x: 6.3, y: 7.5))
        p.addCurve(to: CGPoint(x: 5.8, y: 18.6), control1: CGPoint(x: 3, y: 12.4), control2: CGPoint(x: 3.4, y: 16.2))
        p.addCurve(to: CGPoint(x: 12, y: 21.1), control1: CGPoint(x: 7.4, y: 20.2), control2: CGPoint(x: 9.6, y: 21.1))
        p.addCurve(to: CGPoint(x: 18.2, y: 18.6), control1: CGPoint(x: 14.4, y: 21.1), control2: CGPoint(x: 16.6, y: 20.2))
        p.addCurve(to: CGPoint(x: 19.4, y: 10), control1: CGPoint(x: 20.6, y: 16.2), control2: CGPoint(x: 21, y: 12.4))
        p.addCurve(to: CGPoint(x: 12, y: 8.1), control1: CGPoint(x: 17.7, y: 7.5), control2: CGPoint(x: 14.3, y: 7.1))
        p.closeSubpath()
        return p.applying(CGAffineTransform(scaleX: r.width / 24, y: r.height / 24))
    }
}
private struct TomatoShade: Shape {
    func path(in r: CGRect) -> Path {
        var p = Path()
        p.move(to: CGPoint(x: 15.52, y: 7.66))
        p.addCurve(to: CGPoint(x: 19.4, y: 10), control1: CGPoint(x: 17.02, y: 7.89), control2: CGPoint(x: 18.47, y: 8.61))
        p.addCurve(to: CGPoint(x: 18.2, y: 18.6), control1: CGPoint(x: 21, y: 12.4), control2: CGPoint(x: 20.6, y: 16.2))
        p.addCurve(to: CGPoint(x: 12, y: 21.1), control1: CGPoint(x: 16.6, y: 20.2), control2: CGPoint(x: 14.4, y: 21.1))
        p.addCurve(to: CGPoint(x: 7.4, y: 19.8), control1: CGPoint(x: 10.3, y: 21.1), control2: CGPoint(x: 8.7, y: 20.6))
        p.addCurve(to: CGPoint(x: 15.52, y: 7.66), control1: CGPoint(x: 18.05, y: 21.25), control2: CGPoint(x: 20.46, y: 8.42))
        p.closeSubpath()
        return p.applying(CGAffineTransform(scaleX: r.width / 24, y: r.height / 24))
    }
}
private struct TomatoShine: Shape {
    func path(in r: CGRect) -> Path {
        var p = Path()
        p.move(to: CGPoint(x: 6.9, y: 11.6))
        p.addCurve(to: CGPoint(x: 9.9, y: 9.2), control1: CGPoint(x: 7.5, y: 10.2), control2: CGPoint(x: 8.7, y: 9.4))
        return p.applying(CGAffineTransform(scaleX: r.width / 24, y: r.height / 24))
    }
}
private struct TomatoLeaves: Shape {
    func path(in r: CGRect) -> Path {
        var p = Path()
        p.move(to: CGPoint(x: 12, y: 11.4))
        p.addLine(to: CGPoint(x: 10.5, y: 9.4))
        p.addLine(to: CGPoint(x: 6.7, y: 10.6))
        p.addLine(to: CGPoint(x: 9, y: 8.2))
        p.addLine(to: CGPoint(x: 7, y: 6.4))
        p.addLine(to: CGPoint(x: 10.3, y: 6.8))
        p.addLine(to: CGPoint(x: 12, y: 5.2))
        p.addLine(to: CGPoint(x: 13.7, y: 6.8))
        p.addLine(to: CGPoint(x: 17, y: 6.4))
        p.addLine(to: CGPoint(x: 15, y: 8.2))
        p.addLine(to: CGPoint(x: 17.3, y: 10.6))
        p.addLine(to: CGPoint(x: 13.5, y: 9.4))
        p.closeSubpath()
        return p.applying(CGAffineTransform(scaleX: r.width / 24, y: r.height / 24))
    }
}
private struct TomatoStem: Shape {
    func path(in r: CGRect) -> Path {
        var p = Path()
        p.move(to: CGPoint(x: 12, y: 7.6))
        p.addCurve(to: CGPoint(x: 13.65, y: 3.85), control1: CGPoint(x: 11.98, y: 6.1), control2: CGPoint(x: 12.5, y: 4.85))
        return p.applying(CGAffineTransform(scaleX: r.width / 24, y: r.height / 24))
    }
}
private struct Tomato: View {
    let s: StudyboardFocusAttributes.ContentState
    var size: CGFloat = 22
    private static let red = Color(red: 1.0, green: 0.42, blue: 0.33)        // --tomato #FF6B55
    private static let leaf = Color(red: 0.235, green: 0.78, blue: 0.58)     // --leaf #3CC794
    private static let leafDark = Color(red: 0.12, green: 0.48, blue: 0.27)  // #1F7A44
    var body: some View {
        let u = size / 24
        ZStack {
            TomatoBody().fill(Self.red)
            TomatoShade().fill(Color.black.opacity(0.18))
            TomatoShine().stroke(Color.white.opacity(0.6), style: StrokeStyle(lineWidth: 1.5 * u, lineCap: .round))
            TomatoLeaves().fill(Self.leaf)
            TomatoLeaves().stroke(Self.leafDark, style: StrokeStyle(lineWidth: 0.8 * u, lineJoin: .round))
            TomatoStem().stroke(Self.leafDark, style: StrokeStyle(lineWidth: 1.9 * u, lineCap: .round))
            Circle().fill(Self.leafDark).frame(width: 1.8 * u, height: 1.8 * u).position(x: 12 * u, y: 7.6 * u)
        }
        .frame(width: size, height: size)
    }
}


// What to show for the time, from the card's own state
private struct Clock {
    let running: Bool, left: Int, start: Date, end: Date, total: Int
    init(_ s: StudyboardFocusAttributes.ContentState, at now: Date = Date()) {
        total = max(1, s.total)
        running = s.pausedLeft == 0
        left = min(total, s.pausedLeft > 0 ? s.pausedLeft : max(0, Int(s.endsAt.timeIntervalSince(now).rounded(.up))))
        start = min(s.startedAt, s.endsAt)
        end = s.endsAt
    }
}
private struct ClockTime: View {
    let c: Clock
    var body: some View {
        if c.running { Text(timerInterval: c.start...c.end, countsDown: true).monospacedDigit() }
        else { Text(clock(c.left)).monospacedDigit() }
    }
}

// The ring from the app's Focus screen: full at the start, empty at the end. While the time runs it's the system's own ring, so it
// moves with the app closed. The system has no setting for how thick it is, so it's drawn small and scaled up (which thickens it).
//
// Scaled up, the system's ring has two flaws, measured on an iPhone at 98 points across: it's 9.35 thick, and it stops 3 points short
// of its round end, which left a dark nick on each side (up to 0.75 deep) so the end looked like a loose dot. Only the middle 7.35 is
// shown, which has no nicks in it. It's always drawn at the measured size and scaled from there, so that holds at every size.
//
// Paused, nothing has to move, so the ring is one plain stroke. The system's is made of overlapping pieces, and in a see-through
// colour every overlap showed as a darker or lighter disc. It has the same shape, so pausing doesn't move the ring.
private struct Ring: View {
    let c: Clock, color: Color, size: CGFloat
    private static let drawn: CGFloat = 98, inner: CGFloat = 39.65, showInner: CGFloat = 40.65, showOuter: CGFloat = 48
    // so the part that's shown reaches the edge of `size`
    private static func fit(_ size: CGFloat) -> CGFloat { size / 2 / showOuter }
    static func width(_ size: CGFloat) -> CGFloat { (showOuter - showInner) * fit(size) }
    var body: some View {
        let width = Self.width(size), fit = Self.fit(size), thick = (Self.drawn / 2 - Self.inner) * fit
        ZStack {
            Circle().strokeBorder(Color.white.opacity(0.16), lineWidth: width)
            Group {
                if c.running {
                    ProgressView(timerInterval: c.start...c.end, countsDown: true) { EmptyView() } currentValueLabel: { EmptyView() }
                        .progressViewStyle(.circular).tint(color)
                        .frame(width: Self.drawn / 3, height: Self.drawn / 3).scaleEffect(3 * fit)
                } else {
                    let across = (Self.drawn / 2 + Self.inner) * fit
                    Circle().strokeBorder(color.opacity(0.2), lineWidth: width)
                    Circle().trim(from: 0, to: CGFloat(c.left) / CGFloat(c.total))
                        .stroke(color.opacity(0.6), style: StrokeStyle(lineWidth: thick, lineCap: .round))
                        .rotationEffect(.degrees(-90))
                        .frame(width: across, height: across)
                }
            }
            .frame(width: size, height: size)
            .mask(Circle().strokeBorder(Color.black, lineWidth: width))
        }
        .frame(width: size, height: size)
        .accessibilityHidden(true)
    }
}

// Play/Pause as a switch: iOS flips a switch the instant it's tapped, before the app has done anything, so the button changes at
// once. Only the button is drawn from the switch: the time and the ring follow the card's own state, and stop (or start) from
// exactly where they were when the app has acted.
private struct PlayStyle: ToggleStyle {
    let color: Color, size: CGFloat
    func makeBody(configuration: Configuration) -> some View {
        // swapped at once, not cross-faded (iOS fades changes on a Live Activity unless told otherwise)
        Image(systemName: configuration.isOn ? "pause.fill" : "play.fill").font(.system(size: size * 0.42, weight: .bold)).foregroundStyle(navy)
            .contentTransition(.identity).transition(.identity).animation(nil, value: configuration.isOn)
            .frame(width: size, height: size).background(Circle().fill(color))
            .contentShape(Circle())
            .accessibilityLabel(configuration.isOn ? "Pause" : "Resume")
    }
}
private struct Round: View {
    let action: String, icon: String, size: CGFloat, label: String
    var body: some View {
        Button(intent: StudyboardFocusControl(action: action)) {
            Image(systemName: icon).font(.system(size: size * 0.38, weight: .bold)).foregroundStyle(.white)
                .frame(width: size, height: size).background(Circle().fill(Color.white.opacity(0.18)))
        }
        .buttonStyle(.plain)
        .accessibilityLabel(label)
    }
}
private struct Pill: View {
    let action: String, text: String, size: CGFloat, bg: Color, fg: Color
    var body: some View {
        Button(intent: StudyboardFocusControl(action: action)) {
            Text(text).font(Lexend.label(15)).foregroundStyle(fg).lineLimit(1).minimumScaleFactor(0.8)
                .padding(.horizontal, 16).frame(height: size).background(Capsule().fill(bg))
        }
        .buttonStyle(.plain)
    }
}

// The Lock Screen card and the expanded Dynamic Island: the ring with the tomato in it, the time, and Play/Pause with Skip under it
// (Reset instead of Skip while paused, so a running session isn't wiped by a stray tap). When the time runs out: what was done,
// and one button that starts what comes next. iOS cuts a card off at 160 points tall, and the island's top 40 or so are the camera's.
private struct Dial: View {
    let s: StudyboardFocusAttributes.ContentState
    let done: Bool
    let island: Bool
    var body: some View {
        let c = Clock(s), color = modeColor(s), size: CGFloat = island ? 90 : 98
        HStack(spacing: island ? 14 : 16) {
            if done { finished(size) } else { going(c, color, size) }
        }
    }

    @ViewBuilder private func going(_ c: Clock, _ color: Color, _ size: CGFloat) -> some View {
        let button: CGFloat = island ? 42 : 44
        ZStack {
            Ring(c: c, color: color, size: size)
            Tomato(s: s, size: island ? 42 : 46)
        }
        VStack(alignment: .leading, spacing: island ? 5 : 7) {
            Text(label).font(Lexend.label(14)).foregroundStyle(c.running ? color : muted).lineLimit(1).minimumScaleFactor(0.8)
            // an hour or more has two more characters to fit
            ClockTime(c: c).font(Lexend.digits(c.total >= 3600 ? (island ? 34 : 36) : (island ? 42 : 46)))
                .foregroundStyle(c.running ? Color.white : muted).lineLimit(1).minimumScaleFactor(0.6)
            Text(line).font(.subheadline).foregroundStyle(muted).lineLimit(1)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        VStack(spacing: island ? 6 : 10) {
            Toggle(isOn: c.running, intent: StudyboardFocusPlayPause(action: c.running ? "pause" : "play")) { Text("Pause") }.toggleStyle(PlayStyle(color: color, size: button))
            if c.running {
                Round(action: "skip", icon: "forward.end.fill", size: button, label: "Skip").opacity(next == nil ? 0.4 : 1).disabled(next == nil)
            } else {
                Round(action: "reset", icon: "arrow.counterclockwise", size: button, label: "Reset")
            }
        }
    }

    @ViewBuilder private func finished(_ size: CGFloat) -> some View {
        let focus = s.mode == "focus", color = focus ? leafGreen : tomatoRed
        ZStack {
            Circle().strokeBorder(color, lineWidth: Ring.width(size))
            if focus { Image(systemName: "checkmark").font(.system(size: size * 0.32, weight: .bold)).foregroundStyle(color) }
            else { Tomato(s: s, size: island ? 42 : 46) }
        }
        .frame(width: size, height: size)
        .accessibilityHidden(true)
        VStack(alignment: .leading, spacing: 0) {
            Text(focus ? "Focus Complete" : "Break\u{2019}s Over").font(Lexend.label(19)).foregroundStyle(ink).lineLimit(1).minimumScaleFactor(0.8)
            Text(focus ? (s.task.isEmpty ? "\(s.total / 60) min focused" : "\(s.total / 60) min on \(s.task)") : "Ready for the next session?")
                .font(.subheadline).foregroundStyle(muted).lineLimit(1).minimumScaleFactor(0.85)
            Group {
                if let n = next {
                    Pill(action: "skip", text: n.mode == "focus" ? "Start Focus" : "Start \(n.total / 60) Min Break", size: island ? 38 : 42, bg: color, fg: navy)
                } else {
                    Pill(action: "reset", text: "Done", size: island ? 38 : 42, bg: Color.white.opacity(0.18), fg: .white)
                }
            }
            .padding(.top, island ? 7 : 9)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
    }

    private var next: StudyboardFocusAttributes.Step? { s.plan?.first }
    private var label: String {
        if s.pausedLeft > 0 { return "Paused" }
        if s.mode == "focus", let n = s.session, let of = s.sessions { return "\(s.label) \(n) of \(of)" }
        return s.label
    }
    // under the time: the task, or when this ends
    private var line: String {
        let paused = s.pausedLeft > 0, at = s.endsAt.formatted(date: .omitted, time: .shortened)
        if s.mode != "focus" { return paused ? s.label : "Back to it at \(at)" }
        return !s.task.isEmpty ? s.task : paused ? s.label : "Ends at \(at)"
    }
}

// The Lock Screen card: Studyboard's deep blue in light and dark mode alike, as a see-through tint on the Lock Screen's
// glass (the wallpaper shows through, blurred)
private struct LockCard: View {
    let s: StudyboardFocusAttributes.ContentState
    let done: Bool
    var body: some View {
        Dial(s: s, done: done, island: false)
            .padding(16)
            .activityBackgroundTint(navy.opacity(0.68))
            .activitySystemActionForegroundColor(ink)
    }
}

struct StudyboardFocusLiveActivity: Widget {
    var body: some WidgetConfiguration {
        ActivityConfiguration(for: StudyboardFocusAttributes.self) { context in
            LockCard(s: context.state, done: context.isStale)
        } dynamicIsland: { context in
            focusIsland(context)
        }
    }
}

// iOS 18+: the same, plus the .small family, which is what an Apple Watch (watchOS 11+) shows in the Smart Stack and what CarPlay
// and the Mac menu bar use. The watch gets WatchFocus (the time left, the task, and a ring); everything else is unchanged.
@available(iOS 18.0, *)
struct StudyboardFocusLiveActivityWatch: Widget {
    var body: some WidgetConfiguration {
        ActivityConfiguration(for: StudyboardFocusAttributes.self) { context in
            FocusActivityContent(context: context)
        } dynamicIsland: { context in
            focusIsland(context)
        }
        .supplementalActivityFamilies([.small])
    }
}

@available(iOS 18.0, *)
private struct FocusActivityContent: View {
    @Environment(\.activityFamily) private var family
    let context: ActivityViewContext<StudyboardFocusAttributes>
    var body: some View {
        switch family {
        case .small:
            WatchFocus(s: context.state, done: context.isStale)
                .activityBackgroundTint(Color(hex: "#071433"))
                .activitySystemActionForegroundColor(Color(hex: "#E7EEFA"))
        default:
            LockCard(s: context.state, done: context.isStale)
        }
    }
}

// The watch's layout: a ring that empties as the session runs (it moves on its own, with no updates from the phone), the tomato in
// it, the time left in big rounded digits, and the task under it. No buttons: on the watch a tap opens the session on the phone.
@available(iOS 18.0, *)
private struct WatchFocus: View {
    let s: StudyboardFocusAttributes.ContentState
    let done: Bool
    var body: some View {
        let c = Clock(s), color = modeColor(s)
        HStack(spacing: 10) {
            ZStack {
                if c.running && !done {
                    ProgressView(timerInterval: c.start...c.end, countsDown: true) { EmptyView() } currentValueLabel: { EmptyView() }
                        .progressViewStyle(.circular).tint(color)
                } else {
                    ProgressView(value: done ? 0 : Double(c.left), total: Double(c.total)).progressViewStyle(.circular).tint(color)
                }
                Tomato(s: s, size: 18)
            }
            .frame(width: 42, height: 42)
            VStack(alignment: .leading, spacing: 1) {
                if done {
                    Text("\(s.label) Complete").font(.headline).foregroundStyle(Color(hex: "#E7EEFA")).lineLimit(1)
                } else {
                    ClockTime(c: c).font(.system(.title3, design: .rounded).weight(.bold)).foregroundStyle(color)
                        .contentTransition(.numericText(countsDown: true))
                }
                Text(s.task.isEmpty ? (c.running ? s.label : "Paused") : s.task)
                    .font(.caption).foregroundStyle(Color(hex: "#A9BADC")).lineLimit(1)
            }
            Spacer(minLength: 0)
        }
        .padding(.horizontal, 10).padding(.vertical, 6)
        .accessibilityElement(children: .combine)
    }
}

// The Dynamic Island, the same for both configurations
private func focusIsland(_ context: ActivityViewContext<StudyboardFocusAttributes>) -> DynamicIsland {
    let s = context.state
    return DynamicIsland {
        DynamicIslandExpandedRegion(.bottom) {
            Dial(s: s, done: context.isStale, island: true)
                .padding(.horizontal, 8).padding(.bottom, 4)
        }
    } compactLeading: {
        Tomato(s: s)
    } compactTrailing: {
        TimeLeft(s: s).multilineTextAlignment(.trailing).frame(maxWidth: 52, alignment: .trailing).foregroundStyle(modeColor(s))
    } minimal: {
        Tomato(s: s)
    }
    .keylineTint(modeColor(s))
}
