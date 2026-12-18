// UNTESTED: written without compiler access
// The group call's Live Activity: on the Lock Screen and in the Dynamic Island while the student is in a Studyboard call (the page
// starts it through StudyboardNative.call.status, native-bridge.js section 14). It shows the group's name, who is talking, how many
// are in the call and for how long, with Mute / Unmute and Leave (iOS 17+; older iOS opens the app on a tap).
// Target: the StudyboardWidgets extension only, with StudyboardCallAttributes.swift (both targets). StudyboardWidgets.swift lists it
// under #if STUDYBOARD_CALL, which npm run ios:stage sets on the extension once this file is in it (scripts/ios-call.js).
import ActivityKit
import AppIntents
import SwiftUI
import WidgetKit

private func callColor(_ hex: String) -> Color {
    var v: UInt64 = 0
    Scanner(string: String(hex.dropFirst())).scanHexInt64(&v)
    return Color(red: Double((v >> 16) & 0xFF) / 255, green: Double((v >> 8) & 0xFF) / 255, blue: Double(v & 0xFF) / 255)
}
// Studyboard's colours, as on the Focus card
private let callNavy = callColor("#071433")
private let callInk = callColor("#E7EEFA")
private let callMuted = callColor("#A9BADC")
private let callLeaf = callColor("#3CC794")
private let callRed = callColor("#FF6B55")

// "Sam is talking", else the page's own line, else how many are in the call
private func callLine(_ s: StudyboardCallAttributes.ContentState) -> String {
    if !s.talking.isEmpty { return s.talking.contains(" and ") || s.talking.contains(",") ? "\(s.talking) are talking" : "\(s.talking) is talking" }
    if !s.sub.isEmpty { return s.sub }
    return s.count == 1 ? "Just you so far" : "\(s.count) in the call"
}

// The call's icon: sound waves while someone talks, a crossed-out mic when the student is muted
private struct CallGlyph: View {
    let s: StudyboardCallAttributes.ContentState
    var size: CGFloat = 16
    var body: some View {
        Image(systemName: s.muted ? "mic.slash.fill" : (s.talking.isEmpty ? "person.2.wave.2.fill" : "waveform"))
            .font(.system(size: size, weight: .semibold))
            .foregroundStyle(s.muted ? callRed : callLeaf)
    }
}

// Mute / Unmute and Leave: round buttons that run StudyboardCallControl in the app (iOS 17+)
private struct CallButtons: View {
    let s: StudyboardCallAttributes.ContentState
    var size: CGFloat = 40
    var body: some View {
        if #available(iOS 17.0, *) {
            HStack(spacing: 12) {
                Button(intent: StudyboardCallControl(action: s.muted ? "unmute" : "mute")) {
                    Image(systemName: s.muted ? "mic.slash.fill" : "mic.fill").font(.system(size: size * 0.4, weight: .bold))
                        .foregroundStyle(s.muted ? callNavy : .white)
                        .frame(width: size, height: size).background(Circle().fill(s.muted ? Color.white : Color.white.opacity(0.18)))
                }
                .buttonStyle(.plain)
                .accessibilityLabel(s.muted ? "Unmute" : "Mute")
                Button(intent: StudyboardCallControl(action: "leave")) {
                    Image(systemName: "phone.down.fill").font(.system(size: size * 0.4, weight: .bold)).foregroundStyle(.white)
                        .frame(width: size, height: size).background(Circle().fill(Color.red))
                }
                .buttonStyle(.plain)
                .accessibilityLabel("Leave call")
            }
        }
    }
}

// The Lock Screen card
private struct CallCard: View {
    let s: StudyboardCallAttributes.ContentState
    let started: Date
    var body: some View {
        HStack(spacing: 12) {
            CallGlyph(s: s, size: 22).frame(width: 40, height: 40).background(Circle().fill(Color.white.opacity(0.10)))
            VStack(alignment: .leading, spacing: 2) {
                Text(s.title.isEmpty ? "Group call" : s.title).font(.headline).foregroundStyle(callInk).lineLimit(1)
                Text(callLine(s)).font(.subheadline).foregroundStyle(callMuted).lineLimit(1)
                HStack(spacing: 6) {
                    Text(started, style: .timer).monospacedDigit()
                    Text("·")
                    Label("\(max(1, s.count))", systemImage: "person.fill").labelStyle(.titleAndIcon)
                    if s.muted { Text("· Muted").foregroundStyle(callRed) }
                }
                .font(.caption).foregroundStyle(callMuted)
            }
            .layoutPriority(1)
            Spacer(minLength: 6)
            CallButtons(s: s)
        }
        .padding(16)
        .activityBackgroundTint(callNavy.opacity(0.62))
        .activitySystemActionForegroundColor(callInk)
    }
}

struct StudyboardCallLiveActivity: Widget {
    var body: some WidgetConfiguration {
        ActivityConfiguration(for: StudyboardCallAttributes.self) { context in
            CallCard(s: context.state, started: context.attributes.started)
        } dynamicIsland: { context in
            let s = context.state
            return DynamicIsland {
                DynamicIslandExpandedRegion(.leading) {
                    CallGlyph(s: s, size: 22).padding(.leading, 6)
                }
                DynamicIslandExpandedRegion(.trailing) {
                    Text(context.attributes.started, style: .timer).monospacedDigit().font(.headline).foregroundStyle(.white.opacity(0.8))
                        .multilineTextAlignment(.trailing).frame(maxWidth: 70, alignment: .trailing).padding(.trailing, 6)
                }
                DynamicIslandExpandedRegion(.center) {
                    Text(s.title.isEmpty ? "Group call" : s.title).font(.headline).foregroundStyle(.white).lineLimit(1)
                }
                DynamicIslandExpandedRegion(.bottom) {
                    HStack {
                        Text(callLine(s)).font(.subheadline).foregroundStyle(.white.opacity(0.7)).lineLimit(1)
                        Spacer(minLength: 6)
                        CallButtons(s: s, size: 38)
                    }
                    .padding(.horizontal, 8).padding(.bottom, 4)
                }
            } compactLeading: {
                CallGlyph(s: s, size: 14)
            } compactTrailing: {
                // who is talking, else how many are in the call
                Text(s.talking.isEmpty ? "\(max(1, s.count))" : s.talking).font(.caption2.weight(.semibold)).lineLimit(1)
                    .frame(maxWidth: 64, alignment: .trailing).foregroundStyle(s.talking.isEmpty ? .white : callLeaf)
            } minimal: {
                CallGlyph(s: s, size: 14)
            }
            .keylineTint(s.muted ? callRed : callLeaf)
        }
    }
}
