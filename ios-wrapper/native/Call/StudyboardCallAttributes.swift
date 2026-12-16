// UNTESTED: written without compiler access
// The group call's Live Activity model and its Mute / Unmute / Leave buttons. This file is in both the App and the StudyboardWidgets
// extension (npm run ios:stage puts it there, scripts/ios-call.js): the widget draws the card from StudyboardCallAttributes, and the
// buttons' App Intent runs in the app, where StudyboardCallPlugin.swift hears it (a NotificationCenter post, as the Focus card does)
// and mutes or hangs up natively at once, even while the page is asleep, then tells the page.
import ActivityKit
import AppIntents
import Foundation

// The app itself supports iOS versions older than Live Activities, so the model says when it exists
@available(iOS 16.1, *)
public struct StudyboardCallAttributes: ActivityAttributes {
    public struct ContentState: Codable, Hashable {
        public var title: String     // the group's name
        public var sub: String       // a short second line from the page ("Bio 201 study room")
        public var muted: Bool
        public var talking: String   // who is talking right now ("Sam", "Sam and Alex"), "" when nobody is
        public var count: Int        // how many people are in the call, the student included
    }
    // when the student joined, for the call's running time (drawn by the system, so no updates are needed for it)
    public var started: Date
}

// Mute, Unmute and Leave on the Lock Screen and in the Dynamic Island. iOS runs this in the app (this file is in both the app and
// the widget): the card changes at once, and the app is told so the call itself follows.
@available(iOS 17.0, *)
public struct StudyboardCallControl: LiveActivityIntent {
    public static let title: LocalizedStringResource = "Group Call Control"
    public static let isDiscoverable: Bool = false
    @Parameter(title: "Action") public var action: String
    public init() { action = "mute" }
    public init(action: String) { self.action = action }

    public func perform() async throws -> some IntentResult {
        await SBCallLive.apply(action)
        return .result()
    }
}

public enum SBCallLive {
    // posted in the app with userInfo ["action": "mute" | "unmute" | "leave"]; StudyboardCallPlugin listens for it
    public static let changed = Notification.Name("sbCallAction")
    public static let actions: Set<String> = ["mute", "unmute", "leave"]

    public static func apply(_ action: String) async {
        guard actions.contains(action) else { return }
        // the card first, so the button answers the tap even before the call has caught up
        if #available(iOS 16.2, *), let act = Activity<StudyboardCallAttributes>.activities.first {
            if action == "leave" {
                await act.end(nil, dismissalPolicy: .immediate)
            } else {
                var s = act.content.state
                s.muted = action == "mute"
                await act.update(ActivityContent(state: s, staleDate: nil))
            }
        }
        await MainActor.run { NotificationCenter.default.post(name: changed, object: nil, userInfo: ["action": action]) }
    }
}
