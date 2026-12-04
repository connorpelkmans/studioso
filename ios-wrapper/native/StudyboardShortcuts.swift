// UNTESTED: written without compiler access
import AppIntents

// The sentences Siri knows with no setup. Every phrase must name the app (\(.applicationName)), and only an App Entity or
// App Enum can sit inside one: Siri listens for the names of the suggested assignments and courses (refreshed with
// updateAppShortcutParameters() each time the on-device copy changes, SBSiriIndex.refresh). A phrase without the name
// makes Siri ask "Which assignment?" and match the answer (EntityStringQuery). At most 10 App Shortcuts per app: "Next class" is a
// phrase of Class Times, and "Take a photo" (OpenCaptureIntent) is in the Shortcuts app and the Action Button but has no phrase.
struct StudyboardShortcuts: AppShortcutsProvider {
    static var appShortcuts: [AppShortcut] {
        AppShortcut(
            intent: AddTaskIntent(),
            phrases: [
                "Add a task to \(.applicationName)",
                "Add to \(.applicationName)",
                "Capture in \(.applicationName)",
                "New \(.applicationName) task"
            ],
            shortTitle: "Add Task",
            systemImageName: "plus.circle"
        )
        AppShortcut(
            intent: WhatsDueIntent(),
            phrases: [
                "What's due \(\.$range) in \(.applicationName)",
                "What do I have due \(\.$range) in \(.applicationName)",
                "What's due in \(.applicationName)",
                "What's on my \(.applicationName)",
                "What homework do I have in \(.applicationName)"
            ],
            shortTitle: "What's Due",
            systemImageName: "checklist"
        )
        AppShortcut(
            intent: AssignmentDueIntent(),
            phrases: [
                "When is \(\.$assignment) due in \(.applicationName)",
                "When's my \(\.$assignment) due in \(.applicationName)",
                "When is an assignment due in \(.applicationName)"
            ],
            shortTitle: "When Is It Due",
            systemImageName: "calendar.badge.clock"
        )
        AppShortcut(
            intent: CourseGradeIntent(),
            phrases: [
                "What's my grade in \(\.$course) in \(.applicationName)",
                "What's my \(\.$course) grade in \(.applicationName)",
                "What are my grades in \(.applicationName)"
            ],
            shortTitle: "Course Grade",
            systemImageName: "graduationcap"
        )
        // An open question, answered by Apple Intelligence on the phone (StudyboardAskAI.swift). A question can't be part of a
        // phrase (only entities and choices can), so Siri asks for it: "What do you want to know?". Without Apple Intelligence it
        // says so. (In place of Assignment Grade's phrases, which this answers too; that intent is still in the Shortcuts app.)
        AppShortcut(
            intent: AskStudyboardIntent(),
            phrases: [
                "Ask \(.applicationName)",
                "Ask \(.applicationName) a question",
                "I have a question for \(.applicationName)",
                "Help me with my schoolwork in \(.applicationName)"
            ],
            shortTitle: "Ask Studyboard",
            systemImageName: "bubble.left.and.text.bubble.right"
        )
        AppShortcut(
            intent: ClassTimeIntent(),
            phrases: [
                "When is \(\.$course) in \(.applicationName)",
                "What time is \(\.$course) in \(.applicationName)",
                "Where is \(\.$course) in \(.applicationName)",
                "What's my next class in \(.applicationName)",
                "When is my next class in \(.applicationName)",
                "\(.applicationName) next class",
                // a detail ("who are my teachers", "what are my office hours"): Apple allows one blank per phrase, so these name the
                // detail and answer for every course; one course's ("who teaches chem") is Ask Studyboard's, or the Shortcuts app's
                "Who's my \(\.$detail) in \(.applicationName)",
                "Who are my \(\.$detail) in \(.applicationName)",
                "What's my \(\.$detail) in \(.applicationName)",
                "What are my \(\.$detail) in \(.applicationName)"
            ],
            shortTitle: "Course Info",
            systemImageName: "clock"
        )
        AppShortcut(
            intent: TodayPlanIntent(),
            phrases: [
                "What should I work on in \(.applicationName)",
                "What should I work on now in \(.applicationName)",
                "How much do I have today in \(.applicationName)",
                "What's my plan today in \(.applicationName)",
                "What's next in \(.applicationName)"
            ],
            shortTitle: "Today's Plan",
            systemImageName: "list.bullet.clipboard"
        )
        AppShortcut(
            intent: StartFocusIntent(),
            phrases: [
                "Start studying in \(.applicationName)",
                "Start studying for \(\.$course) in \(.applicationName)",
                "Study \(\.$course) in \(.applicationName)",
                "Work on \(\.$task) in \(.applicationName)",
                "Start a focus session in \(.applicationName)",
                "Start a \(\.$length) focus session in \(.applicationName)",
                "Start a \(\.$length) \(.applicationName) session",
                "Start a \(\.$length) focus timer in \(.applicationName)",
                "Start a \(\.$length) timer in \(.applicationName)",
                "Set a \(\.$length) focus timer in \(.applicationName)",
                "Start a \(\.$length) \(.applicationName) timer",
                "Start a focus timer in \(.applicationName)",
                "Start a \(.applicationName) focus timer",
                "Start focusing in \(.applicationName)"
            ],
            shortTitle: "Start Focus",
            systemImageName: "timer"
        )
        AppShortcut(
            intent: FocusControlIntent(),
            phrases: [
                "\(\.$action) my \(.applicationName) timer",
                "\(\.$action) my focus session in \(.applicationName)",
                "\(\.$action) focus in \(.applicationName)",
                "\(\.$action) the timer in \(.applicationName)"
            ],
            shortTitle: "Pause or Stop Focus",
            systemImageName: "pause.circle"
        )
        AppShortcut(
            intent: MarkTaskDoneIntent(),
            phrases: [
                "Mark \(\.$assignment) done in \(.applicationName)",
                "Check off \(\.$assignment) in \(.applicationName)",
                "I finished \(\.$assignment) in \(.applicationName)",
                "Mark a task done in \(.applicationName)"
            ],
            shortTitle: "Mark Done",
            systemImageName: "checkmark.circle"
        )
    }

    static let shortcutTileColor: ShortcutTileColor = .blue
}
