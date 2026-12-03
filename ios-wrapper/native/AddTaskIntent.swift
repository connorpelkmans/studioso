// UNTESTED: written without compiler access
import AppIntents
import Foundation

struct AddTaskIntent: AppIntent {
    static let title: LocalizedStringResource = "Add Task"
    static let description = IntentDescription("Adds a task to your Studyboard board without opening the app.")
    static let openAppWhenRun: Bool = false

    @Parameter(title: "Task", requestValueDialog: IntentDialog("What's the task?"))
    var task: String

    @Parameter(title: "Due")
    var due: String?

    @Parameter(title: "Course")
    var course: String?

    // verify: shape of ParameterSummary with a trailing builder for optional parameters
    static var parameterSummary: some ParameterSummary {
        Summary("Add \(\.$task)") {
            \.$due
            \.$course
        }
    }

    init() {}

    func perform() async throws -> some IntentResult & ProvidesDialog {
        let item = PendingCapture(text: task, due: due, course: course, source: "siri")
        guard let clean = item.sanitized() else {
            return .result(dialog: IntentDialog("I didn't catch a task. Try again."))
        }
        let shown = clean.text ?? task
        do {
            let r = try await SBCapture.send(clean)
            if let s = r.speech?.trimmingCharacters(in: .whitespacesAndNewlines), !s.isEmpty, s.count <= 200 {
                // the server's reply ("Added to Studyboard: ..."), with the name as Siri should say it
                return .result(dialog: IntentDialog(stringLiteral: SBSay.ended(SBSay.spoken(s))))
            }
            return .result(dialog: IntentDialog(stringLiteral: SBSay.ended("Added to \(SBSay.name): \(shown)")))
        } catch CaptureError.notConfigured {
            SBCapture.enqueue(clean)
            return .result(dialog: IntentDialog(stringLiteral: "Got it. I saved \(shown), and it will be on your board the next time you open \(SBSay.name)."))
        } catch {
            SBCapture.enqueue(clean)
            return .result(dialog: IntentDialog(stringLiteral: "I couldn't reach \(SBSay.name), so I saved \(shown) on your phone. It will be added when you next open the app."))
        }
    }
}
