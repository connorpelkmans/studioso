// UNTESTED: written without compiler access or a device
//
// Two-way sync with Apple Calendar (EventKit), for the iPhone and iPad app. Calendar Sync > Two-Way > Apple Calendar.
//
// EventKit sees every calendar on the device: iCloud, and any Google, Outlook/Exchange or school accounts added in Settings >
// Calendar > Accounts. So one permission covers the student's whole calendar, with no password and no server in between.
// Nothing here leaves the device: the page (src/js/99-pro.js, the APPLECAL block) decides what to write, this plugin only
// reads and writes the calendars, as told.
//
// The page's side:
//   access()                    {access: "full" | "writeOnly" | "denied" | "restricted" | "notDetermined"}
//   requestAccess()             asks once (iOS's own prompt), then {access}
//   openSettings()              Settings > Studyboard, for someone who said no
//   calendars()                 {calendars: [{id, name, source, sourceType, type, writable, primary, color}]}
//   ensureCalendar({id})        the "Studyboard" calendar: {id, made, source}. One kept in iCloud is found again on the
//                               student's other iPhone or iPad (by its name), so they share it rather than make two
//   events({calendars, from, to, ids})
//                               {events: [{id, ext, cal, key, title, where, allDay, s, e, free, occ}]} between from and to
//                               (milliseconds), plus the events named in ids wherever they are now (one moved far ahead)
//   write({calendar, ops})      ops: [{op: "create" | "update" | "delete", k, id?, title, where, note, busy, allDay, date,
//                               endDate?, sMs?, eMs?}] -> {results: [{k, op, id, ok}]}. An update whose event is gone is made again
//   removeCalendar({id})        deletes the Studyboard calendar (Disconnect and Delete)
//   event "changed"             something changed in the calendars (in Calendar, or iCloud brought a change)
//
// Spans are the same strings the server's Google and Outlook sync uses: "D2026-10-16" for a day (an all-day end is the day
// after the last day) and "T<milliseconds>" for a time.
//
// Info.plist: NSCalendarsFullAccessUsageDescription (iOS 17+) and NSCalendarsUsageDescription (iOS 16 and earlier), in
// ios-wrapper/Info.plist.additions.plist.

import Foundation
import UIKit
import EventKit
import Capacitor

@objc(StudyboardCalendarPlugin)
public class StudyboardCalendarPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "StudyboardCalendarPlugin"
    public let jsName = "StudyboardCalendar"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "access", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "requestAccess", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "openSettings", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "calendars", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "ensureCalendar", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "events", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "write", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "removeCalendar", returnType: CAPPluginReturnPromise)
    ]

    // The address each Studyboard event carries (its URL field), with its key, so any device can tell it's Studyboard's own
    static let keyPrefix = "studyboard://calendar/"
    static let calendarName = "Studyboard"
    private var store = EKEventStore()
    private let queue = DispatchQueue(label: "studyboard.calendar")
    private var watching = false

    override public func load() {
        NotificationCenter.default.addObserver(self, selector: #selector(storeChanged), name: .EKEventStoreChanged, object: nil)
        watching = true
    }
    deinit { if watching { NotificationCenter.default.removeObserver(self) } }

    @objc private func storeChanged() { notifyListeners("changed", data: [:]) }

    /* Permission */
    private static func accessName() -> String {
        let s = EKEventStore.authorizationStatus(for: .event)
        if #available(iOS 17.0, *) {
            switch s {
            case .fullAccess: return "full"
            case .writeOnly: return "writeOnly"
            default: break
            }
        }
        switch s {
        case .authorized: return "full"
        case .denied: return "denied"
        case .restricted: return "restricted"
        case .notDetermined: return "notDetermined"
        default: return "denied"
        }
    }
    private var full: Bool { Self.accessName() == "full" }

    @objc func access(_ call: CAPPluginCall) { call.resolve(["access": Self.accessName()]) }

    @objc func requestAccess(_ call: CAPPluginCall) {
        let done: (Bool, Error?) -> Void = { _, _ in
            // a store made before access was given doesn't see the calendars until it's made again
            self.queue.async { self.store = EKEventStore(); call.resolve(["access": Self.accessName()]) }
        }
        if Self.accessName() == "full" { return call.resolve(["access": "full"]) }
        if #available(iOS 17.0, *) { store.requestFullAccessToEvents(completion: done) }
        else { store.requestAccess(to: .event, completion: done) }
    }

    @objc func openSettings(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            guard let url = URL(string: UIApplication.openSettingsURLString) else { return call.resolve(["value": false]) }
            UIApplication.shared.open(url) { ok in call.resolve(["value": ok]) }
        }
    }

    /* Calendars */
    private static func sourceType(_ s: EKSource?) -> String {
        guard let s = s else { return "other" }
        switch s.sourceType {
        case .local: return "local"
        case .exchange: return "exchange"
        case .calDAV: return s.title.lowercased().contains("icloud") ? "icloud" : "caldav"
        case .subscribed: return "subscribed"
        case .birthdays: return "birthdays"
        default: return "other"
        }
    }
    private static func calType(_ c: EKCalendar) -> String {
        switch c.type {
        case .local: return "local"
        case .calDAV: return "caldav"
        case .exchange: return "exchange"
        case .subscription: return "subscription"
        case .birthday: return "birthday"
        @unknown default: return "other"
        }
    }
    private static func hex(_ cg: CGColor?) -> String {
        guard let cg = cg, let c = cg.converted(to: CGColorSpace(name: CGColorSpace.sRGB)!, intent: .defaultIntent, options: nil),
              let p = c.components, p.count >= 3 else { return "" }
        return String(format: "#%02X%02X%02X", Int(max(0, min(1, p[0])) * 255), Int(max(0, min(1, p[1])) * 255), Int(max(0, min(1, p[2])) * 255))
    }

    @objc func calendars(_ call: CAPPluginCall) {
        queue.async {
            guard self.full else { return call.resolve(["calendars": [], "access": Self.accessName()]) }
            let main = self.store.defaultCalendarForNewEvents?.calendarIdentifier
            let list: [[String: Any]] = self.store.calendars(for: .event).map { c in
                ["id": c.calendarIdentifier, "name": c.title, "source": c.source?.title ?? "", "sourceType": Self.sourceType(c.source),
                 "type": Self.calType(c), "writable": c.allowsContentModifications, "primary": c.calendarIdentifier == main, "color": Self.hex(c.cgColor)]
            }
            call.resolve(["calendars": list])
        }
    }

    // Where a new Studyboard calendar goes: iCloud first (it reaches the student's other Apple devices), then the account new
    // events go to, then this device only
    private func sourcesToTry() -> [EKSource] {
        let all = store.sources
        var out: [EKSource] = []
        out += all.filter { $0.sourceType == .calDAV && $0.title.lowercased().contains("icloud") }
        if let s = store.defaultCalendarForNewEvents?.source, s.sourceType == .calDAV || s.sourceType == .local { out.append(s) }
        out += all.filter { $0.sourceType == .local }
        var seen = Set<String>()
        return out.filter { seen.insert($0.sourceIdentifier).inserted }
    }

    @objc func ensureCalendar(_ call: CAPPluginCall) {
        let want = call.getString("id") ?? ""
        queue.async {
            guard self.full else { return call.resolve(["error": "access", "access": Self.accessName()]) }
            if !want.isEmpty, let c = self.store.calendar(withIdentifier: want), c.allowsContentModifications {
                return call.resolve(["id": c.calendarIdentifier, "made": false, "source": c.source?.title ?? ""])
            }
            // one already there (made on the student's other iPhone or iPad, or kept after Disconnect): iCloud's first
            let named = self.store.calendars(for: .event).filter { $0.title == Self.calendarName && $0.allowsContentModifications && $0.type != .subscription }
            if let c = named.first(where: { Self.sourceType($0.source) == "icloud" }) ?? named.first {
                return call.resolve(["id": c.calendarIdentifier, "made": false, "source": c.source?.title ?? ""])
            }
            var lastError = ""
            for source in self.sourcesToTry() {
                let c = EKCalendar(for: .event, eventStore: self.store)
                c.title = Self.calendarName
                c.source = source
                c.cgColor = UIColor(red: 0.15, green: 0.39, blue: 0.92, alpha: 1).cgColor
                do {
                    try self.store.saveCalendar(c, commit: true)
                    return call.resolve(["id": c.calendarIdentifier, "made": true, "source": source.title])
                } catch { lastError = error.localizedDescription }
            }
            call.resolve(["error": "make", "message": lastError])
        }
    }

    @objc func removeCalendar(_ call: CAPPluginCall) {
        let id = call.getString("id") ?? ""
        queue.async {
            guard self.full, let c = self.store.calendar(withIdentifier: id) else { return call.resolve(["ok": false]) }
            do { try self.store.removeCalendar(c, commit: true); call.resolve(["ok": true]) }
            catch { call.resolve(["ok": false, "message": error.localizedDescription]) }
        }
    }

    /* Events */
    private static let dayFormat: DateFormatter = {
        let f = DateFormatter()
        f.calendar = Calendar(identifier: .gregorian); f.locale = Locale(identifier: "en_US_POSIX"); f.dateFormat = "yyyy-MM-dd"
        return f
    }()
    private static func ymd(_ d: Date) -> String { dayFormat.timeZone = TimeZone.current; return dayFormat.string(from: d) }
    private static func day(_ s: String) -> Date? {
        guard s.range(of: "^\\d{4}-\\d{2}-\\d{2}$", options: .regularExpression) != nil else { return nil }
        dayFormat.timeZone = TimeZone.current
        return dayFormat.date(from: s).map { Calendar.current.startOfDay(for: $0) }
    }
    static func keyOf(_ e: EKEvent) -> String {
        guard let s = e.url?.absoluteString, s.hasPrefix(keyPrefix) else { return "" }
        return String(s.dropFirst(keyPrefix.count)).removingPercentEncoding ?? ""
    }
    private static func info(_ e: EKEvent) -> [String: Any] {
        let s: String, en: String
        if e.isAllDay {
            // the last day, whichever way the calendar ends it (midnight after it, or 23:59:59 on it); the end is the day after
            let first = Calendar.current.startOfDay(for: e.startDate)
            var last = Calendar.current.startOfDay(for: e.endDate.addingTimeInterval(-1))
            if last < first { last = first }
            s = "D" + ymd(first)
            en = "D" + ymd(Calendar.current.date(byAdding: .day, value: 1, to: last) ?? last)
        } else {
            s = "T" + String(Int64((e.startDate.timeIntervalSince1970 * 1000).rounded()))
            en = "T" + String(Int64(((e.endDate ?? e.startDate).timeIntervalSince1970 * 1000).rounded()))
        }
        return ["id": e.eventIdentifier ?? e.calendarItemIdentifier, "ext": e.calendarItemExternalIdentifier ?? "", "cal": e.calendar?.calendarIdentifier ?? "",
                "key": keyOf(e), "title": e.title ?? "", "where": e.location ?? "", "allDay": e.isAllDay, "s": s, "e": en,
                "free": e.availability == .free, "occ": Int64(((e.occurrenceDate ?? e.startDate).timeIntervalSince1970 * 1000).rounded())]
    }

    @objc func events(_ call: CAPPluginCall) {
        let cals = (call.getArray("calendars", String.self) ?? []).prefix(60)
        let ids = (call.getArray("ids", String.self) ?? []).prefix(200)
        let from = Date(timeIntervalSince1970: (call.getDouble("from") ?? 0) / 1000), to = Date(timeIntervalSince1970: (call.getDouble("to") ?? 0) / 1000)
        let max = Swift.max(1, Swift.min(call.getInt("limit") ?? 3000, 5000))
        queue.async {
            guard self.full else { return call.resolve(["events": [], "access": Self.accessName()]) }
            var out: [[String: Any]] = [], seen = Set<String>()
            let chosen = cals.compactMap { self.store.calendar(withIdentifier: $0) }
            // (EventKit looks at most four years at once; the page asks for a few weeks)
            if !chosen.isEmpty, to > from, to.timeIntervalSince(from) < 4 * 365 * 86400 {
                let pred = self.store.predicateForEvents(withStart: from, end: to, calendars: chosen)
                for e in self.store.events(matching: pred).sorted(by: { $0.startDate < $1.startDate }) {
                    if e.status == .canceled { continue }
                    let i = Self.info(e)
                    let k = "\(i["id"] ?? "")|\(i["occ"] ?? "")"
                    if seen.insert(k).inserted { out.append(i) }
                    if out.count >= max { break }
                }
            }
            for id in ids where !id.isEmpty {
                guard let e = self.store.event(withIdentifier: id), e.status != .canceled else { continue }
                let i = Self.info(e)
                if seen.insert("\(i["id"] ?? "")|\(i["occ"] ?? "")").inserted { out.append(i) }
            }
            call.resolve(["events": out])
        }
    }

    private static func num(_ v: Any?) -> Double? {
        if let n = v as? NSNumber { return n.doubleValue }
        if let d = v as? Double { return d }
        if let i = v as? Int { return Double(i) }
        return nil
    }
    private static let note = "From Studyboard. Change it in Studyboard, or move it here and Studyboard follows."
    private func fill(_ e: EKEvent, _ o: JSObject) -> Bool {
        guard let k = o["k"] as? String, !k.isEmpty,
              let enc = k.addingPercentEncoding(withAllowedCharacters: .alphanumerics), let url = URL(string: Self.keyPrefix + enc) else { return false }
        let allDay = (o["allDay"] as? Bool) ?? false
        if allDay {
            guard let first = Self.day(o["date"] as? String ?? "") else { return false }
            let last = Self.day(o["endDate"] as? String ?? "") ?? first
            e.isAllDay = true
            e.startDate = first
            e.endDate = last < first ? first : last
        } else {
            guard let s = Self.num(o["sMs"]) else { return false }
            let en = Self.num(o["eMs"]) ?? (s + 30 * 60000)
            e.isAllDay = false
            e.timeZone = TimeZone.current
            e.startDate = Date(timeIntervalSince1970: s / 1000)
            e.endDate = Date(timeIntervalSince1970: Swift.max(en, s + 60000) / 1000)
        }
        e.title = String((o["title"] as? String ?? "Studyboard").prefix(200))
        let place = (o["where"] as? String ?? "").trimmingCharacters(in: .whitespaces)
        e.location = place.isEmpty ? nil : String(place.prefix(200))
        let n = (o["note"] as? String ?? "").trimmingCharacters(in: .whitespacesAndNewlines)
        e.notes = n.isEmpty ? Self.note : String(n.prefix(300)) + "\n" + Self.note
        e.url = url
        e.availability = ((o["busy"] as? Bool) ?? false) ? .busy : .free
        // no alerts of its own: Studyboard sends its own reminders
        e.alarms = nil
        return true
    }

    @objc func write(_ call: CAPPluginCall) {
        let calId = call.getString("calendar") ?? ""
        let ops = (call.getArray("ops", JSObject.self) ?? []).prefix(500)
        queue.async {
            guard self.full, let cal = self.store.calendar(withIdentifier: calId), cal.allowsContentModifications else {
                return call.resolve(["results": [], "error": "calendar"])
            }
            var saved: [(String, String, EKEvent)] = [], results: [[String: Any]] = []
            for o in ops {
                let op = o["op"] as? String ?? "", k = o["k"] as? String ?? "", id = o["id"] as? String ?? ""
                do {
                    if op == "delete" {
                        if let e = id.isEmpty ? nil : self.store.event(withIdentifier: id) { try self.store.remove(e, span: .thisEvent, commit: false) }
                        results.append(["k": k, "op": op, "id": id, "ok": true])
                        continue
                    }
                    // an update whose event is gone (deleted on another device just now) is made again
                    var e = (op == "update" && !id.isEmpty) ? self.store.event(withIdentifier: id) : nil
                    if e?.calendar?.calendarIdentifier != cal.calendarIdentifier { e = nil }
                    let ev = e ?? EKEvent(eventStore: self.store)
                    if e == nil { ev.calendar = cal }
                    guard self.fill(ev, o) else { results.append(["k": k, "op": op, "id": id, "ok": false]); continue }
                    try self.store.save(ev, span: .thisEvent, commit: false)
                    saved.append((k, op, ev))
                } catch {
                    results.append(["k": k, "op": op, "id": id, "ok": false])
                }
            }
            do { try self.store.commit() }
            catch {
                self.store.reset()
                return call.resolve(["results": [], "error": "commit", "message": error.localizedDescription])
            }
            // the ids exist once committed
            for (k, op, ev) in saved { results.append(["k": k, "op": op, "id": ev.eventIdentifier ?? ev.calendarItemIdentifier, "ok": true]) }
            call.resolve(["results": results])
        }
    }
}
