// UNTESTED: written without compiler access, against Apple's iOS SDK documentation (Foundation, NaturalLanguage). Build it in
// Xcode and try it on an iPhone (see "Ask Studyboard" in ios-wrapper/README-IOS.md for the checks).
//
// What Ask Studyboard searches with the app closed. The app (siriLibrary in src/js/96-siri.js) writes a library of short passages:
// notes and whiteboards, calendar events, tasks with their details and the school's feedback, announcements, syllabi, files (what
// they're about, then the text inside them, page by page), lecture transcripts and flashcards. This file keeps it on the device, finds
// the passages that answer a question, and works out what a question is about (a day, grades, what's due, a course).
//
// Finding passages, two ways at once, both on the phone:
//   - by keyword (BM25, with light stemming and a few school abbreviations: "chem" finds chemistry), which finds exact names and terms;
//   - by meaning, with Apple's built-in sentence embeddings (NaturalLanguage's NLEmbedding, on every iPhone since iOS 14, no download,
//     no Apple Intelligence needed), which finds "how cells divide" in a note that says "mitosis". The passages' vectors are worked
//     out in the background when the app saves the library (SBEmbed.update), so a question only embeds itself.
// The two rankings are merged (reciprocal rank fusion), and passages from a course the question names count for more.
//
// Add to the App target with the other Siri files (Xcode: File > Add Files to "App", untick "Copy items if needed", tick App).
// StudyboardAskAI.swift and StudyboardPlugins.swift need it to build.
import Foundation
import NaturalLanguage

struct SBLibDoc: Codable {
    var k: String       // note, board, event, task, news, syllabus, file, card, page, lecture
    var id: String
    var t: String?      // title
    var c: String?      // course id
    var d: String?      // date (YYYY-MM-DD)
    var s: String?      // where it's from, as said in an answer ("Lecture 5.pdf, page 3")
    var x: String       // the passage
}

struct SBLibrary: Codable {
    var v: Int
    var at: Double
    var grades: Bool?
    var docs: [SBLibDoc]
}

enum SBLibraryStore {
    static let fileName = "studyboard-siri-lib.json"
    static let vecName = "studyboard-siri-vec.bin"
    static let maxBytes = 9_000_000
    // (only touched under the lock)
    nonisolated(unsafe) private static var cache: (stamp: Date, lib: SBLibrary)?
    private static let lock = NSLock()

    // Only a library that decodes is kept; readable after the first unlock (Siri on a locked phone), never backed up
    @discardableResult
    static func save(_ data: Data) -> Bool {
        guard data.count <= maxBytes, let lib = try? JSONDecoder().decode(SBLibrary.self, from: data), lib.v == 1,
              var url = SBSiriStore.url(for: fileName) else { return false }
        do {
            try data.write(to: url, options: [.atomic, .completeFileProtectionUntilFirstUserAuthentication])
            var rv = URLResourceValues()
            rv.isExcludedFromBackup = true
            try? url.setResourceValues(rv)
            lock.lock(); cache = nil; lock.unlock()
            return true
        } catch {
            return false
        }
    }

    static func load() -> SBLibrary? {
        guard let url = SBSiriStore.url(for: fileName) else { return nil }
        let stamp = (try? FileManager.default.attributesOfItem(atPath: url.path)[.modificationDate] as? Date) ?? nil
        lock.lock()
        if let c = cache, let st = stamp, c.stamp == st { lock.unlock(); return c.lib }
        lock.unlock()
        guard let data = try? Data(contentsOf: url), data.count <= maxBytes, let lib = try? JSONDecoder().decode(SBLibrary.self, from: data) else { return nil }
        if let st = stamp { lock.lock(); cache = (st, lib); lock.unlock() }
        return lib
    }

    static func clear() {
        for n in [fileName, vecName] { if let u = SBSiriStore.url(for: n) { try? FileManager.default.removeItem(at: u) } }
        lock.lock(); cache = nil; lock.unlock()
    }
}

// MARK: - Meaning: Apple's on-device sentence embeddings

enum SBEmbed {
    static let maxDocs = 6000
    private static let queue = DispatchQueue(label: "studyboard.siri.embed", qos: .utility)
    private static let lock = NSLock()
    // (only touched under the lock)
    nonisolated(unsafe) private static var running = false
    nonisolated(unsafe) private static var cached: (stamp: Date, dim: Int, map: [UInt64: [Float]])?

    // The phone's language when Apple has a sentence model for it, else English
    static func model() -> NLEmbedding? {
        let code = Locale.current.languageCode ?? "en"
        if code != "en", let m = NLEmbedding.sentenceEmbedding(for: NLLanguage(rawValue: code)) { return m }
        return NLEmbedding.sentenceEmbedding(for: .english)
    }

    // a passage's key: the same passage keeps its vector from one save to the next
    static func key(_ d: SBLibDoc) -> UInt64 {
        var h: UInt64 = 0xcbf29ce484222325
        for b in (d.k + "\u{1}" + (d.t ?? "") + "\u{1}" + d.x).utf8 { h ^= UInt64(b); h = h &* 0x100000001b3 }
        return h
    }

    static func text(_ d: SBLibDoc) -> String { String(((d.t ?? "") + ". " + d.x).prefix(600)) }

    static func vector(_ s: String, _ m: NLEmbedding) -> [Float]? {
        guard let v = m.vector(for: s), !v.isEmpty else { return nil }
        var f = v.map { Float($0) }
        let n = sqrt(f.reduce(0) { $0 + $1 * $1 })
        if n > 0 { for i in f.indices { f[i] /= n } }
        return f
    }

    // The vectors file: "SBV1", dimension and count (UInt32), then for each passage its key (UInt64) and vector (Float32s)
    static func load() -> (dim: Int, map: [UInt64: [Float]]) {
        guard let url = SBSiriStore.url(for: SBLibraryStore.vecName) else { return (0, [:]) }
        let stamp = (try? FileManager.default.attributesOfItem(atPath: url.path)[.modificationDate] as? Date) ?? nil
        lock.lock()
        if let c = cached, let st = stamp, c.stamp == st { lock.unlock(); return (c.dim, c.map) }
        lock.unlock()
        guard let data = try? Data(contentsOf: url), data.count >= 12, String(decoding: data.prefix(4), as: UTF8.self) == "SBV1" else { return (0, [:]) }
        let u32 = { (o: Int) -> Int in Int(data.subdata(in: o..<(o + 4)).withUnsafeBytes { $0.loadUnaligned(as: UInt32.self) }) }
        let dim = u32(4), count = u32(8), rec = 8 + dim * 4
        guard dim > 0, dim <= 4096, data.count >= 12 + count * rec else { return (0, [:]) }
        var map: [UInt64: [Float]] = [:]
        map.reserveCapacity(count)
        data.withUnsafeBytes { raw in
            for i in 0..<count {
                let o = 12 + i * rec
                let k = raw.loadUnaligned(fromByteOffset: o, as: UInt64.self)
                var v = [Float](repeating: 0, count: dim)
                for j in 0..<dim { v[j] = raw.loadUnaligned(fromByteOffset: o + 8 + j * 4, as: Float.self) }
                map[k] = v
            }
        }
        if let st = stamp { lock.lock(); cached = (st, dim, map); lock.unlock() }
        return (dim, map)
    }

    static func save(dim: Int, map: [UInt64: [Float]]) {
        guard var url = SBSiriStore.url(for: SBLibraryStore.vecName) else { return }
        var data = Data("SBV1".utf8)
        var d32 = UInt32(dim), c32 = UInt32(map.count)
        withUnsafeBytes(of: &d32) { data.append(contentsOf: $0) }
        withUnsafeBytes(of: &c32) { data.append(contentsOf: $0) }
        for (k, v) in map where v.count == dim {
            var kk = k
            withUnsafeBytes(of: &kk) { data.append(contentsOf: $0) }
            v.withUnsafeBytes { data.append(contentsOf: $0) }
        }
        try? data.write(to: url, options: [.atomic, .completeFileProtectionUntilFirstUserAuthentication])
        var rv = URLResourceValues()
        rv.isExcludedFromBackup = true
        try? url.setResourceValues(rv)
    }

    /* Vectors for the library's passages that don't have one yet (the student's own things first, then file pages), saved as it
       goes so a cut-short run keeps what it did; vectors of passages no longer in the library are dropped. Runs one at a time, in
       the background, until done or until the deadline (the app gets a short while when it goes to the background). */
    static func update(deadline: Date, done: (() -> Void)? = nil) {
        lock.lock()
        if running { lock.unlock(); done?(); return }
        running = true
        lock.unlock()
        queue.async {
            defer { lock.lock(); running = false; lock.unlock(); done?() }
            guard let lib = SBLibraryStore.load(), let m = model() else { return }
            var (dim, map) = load()
            if dim != m.dimension { dim = m.dimension; map = [:] }
            let docs = Array(lib.docs.prefix(maxDocs)), keys = docs.map(key)
            let keep = Set(keys)
            let before = map.count
            map = map.filter { keep.contains($0.key) }
            var dirty = map.count != before, since = 0
            for (i, d) in docs.enumerated() where map[keys[i]] == nil {
                if Date() > deadline { break }
                if let v = autoreleasepool(invoking: { vector(text(d), m) }) { map[keys[i]] = v; since += 1; dirty = true }
                if since >= 300 { save(dim: dim, map: map); since = 0; dirty = false }
            }
            if dirty { save(dim: dim, map: map) }
        }
    }
}

// MARK: - Finding passages

struct SBHit {
    let doc: SBLibDoc
    let score: Double
}

enum SBSearch {
    static let stop: Set<String> = ["a", "an", "the", "and", "or", "of", "in", "on", "at", "to", "for", "from", "by", "with", "about", "into", "is", "are",
        "was", "were", "be", "been", "am", "it", "its", "this", "that", "these", "those", "my", "me", "i", "we", "you", "your", "our", "what", "whats",
        "which", "where", "when", "who", "how", "why", "did", "do", "does", "can", "could", "should", "would", "will", "just", "any", "some", "there",
        "here", "than", "then", "also", "as", "not", "no", "please", "tell", "say", "says", "said", "know", "studyboard", "have", "has", "had", "get",
        "got", "there", "anything", "something", "thing", "things", "stuff", "find", "show", "look", "up", "ask", "question", "if", "s", "t", "much", "many"]
    // a few ways students shorten subjects and school words
    static let syn: [String: [String]] = [
        "chem": ["chemistry"], "chemistry": ["chem"], "bio": ["biology"], "biology": ["bio"], "calc": ["calculus"], "calculus": ["calc"],
        "psych": ["psychology"], "psychology": ["psych"], "econ": ["economics"], "economics": ["econ"], "stats": ["statistics"],
        "statistics": ["stats"], "phys": ["physics"], "lit": ["literature"], "orgo": ["organic"], "ochem": ["organic"], "hw": ["homework"],
        "homework": ["assignment"], "assignment": ["homework"], "exam": ["test", "midterm", "final"], "test": ["exam", "quiz"],
        "midterm": ["exam"], "final": ["exam"], "paper": ["essay"], "essay": ["paper"], "prof": ["professor", "instructor"],
        "professor": ["instructor", "teacher"], "teacher": ["instructor", "professor"], "feedback": ["comment", "rubric"],
        "comments": ["comment", "feedback"], "slides": ["slide", "lecture"], "lecture": ["class"], "syllabus": ["policy"],
        "late": ["extension", "penalty"], "announcement": ["news"], "meeting": ["event"], "event": ["meeting"]]

    // lowercase words without accents, without stop words, lightly stemmed
    static func tokens(_ s: String, keepStop: Bool = false) -> [String] {
        var out: [String] = [], cur = ""
        for u in s.lowercased().folding(options: .diacriticInsensitive, locale: nil).unicodeScalars {
            if CharacterSet.alphanumerics.contains(u) { cur.unicodeScalars.append(u) }
            else if !cur.isEmpty { if keepStop || !stop.contains(cur) { out.append(stem(cur)) }; cur = "" }
        }
        if !cur.isEmpty, keepStop || !stop.contains(cur) { out.append(stem(cur)) }
        return out.filter { $0.count <= 40 }
    }

    static func stem(_ w: String) -> String {
        guard w.count > 4, w.unicodeScalars.allSatisfy({ CharacterSet.letters.contains($0) }) else { return w }
        for (suf, rep) in [("ies", "y"), ("ing", ""), ("ed", ""), ("es", ""), ("s", "")] where w.hasSuffix(suf) && w.count - suf.count >= 3 {
            if suf == "s" && w.hasSuffix("ss") { return w }
            return String(w.dropLast(suf.count)) + rep
        }
        return w
    }

    /* The passages that best answer q, best first. prefer: course ids the question names (their passages count for more).
       kinds: if given, only those kinds of passage. */
    static func search(_ q: String, in lib: SBLibrary, prefer: Set<String> = [], kinds: Set<String>? = nil, limit: Int = 12) -> [SBHit] {
        var qt = tokens(q)
        for t in qt { if let more = syn[t] { qt.append(contentsOf: more.map { stem($0) }) } }
        let docs = lib.docs.enumerated().filter { kinds == nil || kinds!.contains($0.element.k) }
        guard !docs.isEmpty else { return [] }

        // By keyword: BM25 over the title (twice), where it's from, and the passage
        var kw: [(Int, Double)] = []
        let qset = Set(qt), plain = Set(tokens(q))
        if !qset.isEmpty {
            var tf: [[String: Int]] = [], len: [Int] = [], df: [String: Int] = [:]
            tf.reserveCapacity(docs.count)
            for pair in docs {
                let d = pair.element
                let toks = tokens((d.t ?? "") + " " + (d.t ?? "") + " " + (d.s ?? "") + " " + d.x)
                var m: [String: Int] = [:]
                for t in toks where qset.contains(t) { m[t, default: 0] += 1 }
                for t in m.keys { df[t, default: 0] += 1 }
                tf.append(m); len.append(max(1, toks.count))
            }
            let n = Double(docs.count), avg = Double(len.reduce(0, +)) / n, k1 = 1.2, b = 0.75
            for (j, m) in tf.enumerated() where !m.isEmpty {
                var s = 0.0
                for (t, f) in m {
                    let idf = log(1 + (n - Double(df[t] ?? 0) + 0.5) / (Double(df[t] ?? 0) + 0.5)), ff = Double(f)
                    s += idf * ff * (k1 + 1) / (ff + k1 * (1 - b + b * Double(len[j]) / avg))
                }
                // every word of the question in it: better still
                if plain.count > 1, Set(m.keys).isSuperset(of: plain) { s *= 1.25 }
                kw.append((j, s))
            }
            kw.sort { $0.1 > $1.1 }
        }

        // By meaning: Apple's sentence vectors (those worked out so far)
        var sem: [(Int, Double)] = []
        let (dim, vecs) = SBEmbed.load()
        if dim > 0, !vecs.isEmpty, let m = SBEmbed.model(), m.dimension == dim, let qv = SBEmbed.vector(q, m) {
            for (j, pair) in docs.enumerated() {
                guard let v = vecs[SBEmbed.key(pair.element)] else { continue }
                var dot: Float = 0
                for i in 0..<dim { dot += qv[i] * v[i] }
                sem.append((j, Double(dot)))
            }
            sem.sort { $0.1 > $1.1 }
            // only the close ones: what's well below the best match isn't about the question
            if let top = sem.first?.1 { sem = Array(sem.prefix(40).filter { $0.1 >= max(0.25, top - 0.25) }) }
        }

        // Merge the two rankings (reciprocal rank fusion), then the named course's passages first
        var score: [Int: Double] = [:]
        for (r, (j, _)) in kw.prefix(60).enumerated() { score[j, default: 0] += 1.0 / (50.0 + Double(r)) }
        for (r, (j, _)) in sem.enumerated() { score[j, default: 0] += 0.9 / (50.0 + Double(r)) }
        let hits = score.map { e -> SBHit in
            let d = docs[e.key].element
            let boost = prefer.isEmpty ? 1.0 : (prefer.contains(d.c ?? "") ? 1.35 : 0.85)
            return SBHit(doc: d, score: e.value * boost)
        }.sorted { $0.score > $1.score }
        // at most 3 passages from the same file or note, so one long file doesn't crowd out the rest
        var per: [String: Int] = [:], out: [SBHit] = []
        for h in hits {
            let src = h.doc.k == "page" || h.doc.k == "lecture" ? String(h.doc.id.split(separator: ":").first ?? "") : h.doc.id
            per[src, default: 0] += 1
            if per[src]! <= 3 { out.append(h) }
            if out.count >= limit { break }
        }
        return out
    }

    // The one or two sentences of a passage that say the most about the question (for an answer without Apple Intelligence)
    static func bestSentences(_ text: String, for q: String, max: Int = 2) -> String {
        let qt = Set(tokens(q))
        var sentences: [String] = []
        text.enumerateSubstrings(in: text.startIndex..<text.endIndex, options: .bySentences) { s, _, _, _ in
            if let s = s?.trimmingCharacters(in: .whitespacesAndNewlines), !s.isEmpty { sentences.append(s) }
        }
        if sentences.isEmpty { return String(text.prefix(280)) }
        let ranked = sentences.enumerated().map { (i, s) in (i, s, Set(tokens(s)).intersection(qt).count) }.sorted { $0.2 > $1.2 || ($0.2 == $1.2 && $0.0 < $1.0) }
        let pick = ranked.prefix(max).sorted { $0.0 < $1.0 }.map { $0.1 }
        let out = pick.joined(separator: " ")
        return out.count > 400 ? String(out.prefix(397)) + "…" : out
    }
}

// MARK: - What a question is about

struct SBAskPlan {
    var days: [Date] = []          // the days it asks about ("Friday", "tomorrow", "this week", "Dec 5")
    var grades = false             // marks, grades, how they're doing
    var due = false                // what's due, overdue, what to work on
    var schedule = false           // classes, events, the calendar
    var courses: Set<String> = []  // courses it names
}

enum SBAskRoute {
    static func plan(_ q: String, snap: SBSnapshot, now: Date = Date()) -> SBAskPlan {
        var p = SBAskPlan()
        let low = q.lowercased(), cal = Calendar.current, today = cal.startOfDay(for: now)
        func has(_ words: [String]) -> Bool { words.contains { low.range(of: "\\b" + $0 + "\\b", options: .regularExpression) != nil } }
        p.grades = has(["grade", "grades", "mark", "marks", "score", "scores", "scored", "gpa", "percent", "percentage", "average", "passing", "failing", "doing in", "how am i doing", "points", "get on", "got on"])
        p.due = has(["due", "homework", "assignments?", "deadlines?", "overdue", "late", "missing", "to do", "todo", "work on", "should i", "busy", "free", "finish", "submit(ted)?", "turn(ed)? in"])
        p.schedule = has(["class", "classes", "lecture", "lab", "meets?", "schedule", "calendar", "events?", "meetings?", "appointment", "where is", "when is", "what time", "room", "tonight", "weekend", "plans?"])

        // days: "this week", "next week", "the weekend", "tonight", then whatever Apple's date reader finds ("Friday", "Dec 5", "tomorrow")
        func span(_ from: Date, _ n: Int) -> [Date] { (0..<n).compactMap { cal.date(byAdding: .day, value: $0, to: from) } }
        if has(["this week"]) { p.days = span(today, 7) }
        else if has(["next week"]) {
            let wd = cal.component(.weekday, from: today), toMon = (9 - wd) % 7 == 0 ? 7 : (9 - wd) % 7
            if let mon = cal.date(byAdding: .day, value: toMon, to: today) { p.days = span(mon, 7) }
        } else if has(["weekend", "this weekend"]) {
            let wd = cal.component(.weekday, from: today), toSat = (7 - wd + 7) % 7
            if let sat = cal.date(byAdding: .day, value: toSat, to: today) { p.days = wd == 1 ? [today] : span(sat, 2) }
        } else if has(["tonight", "today", "this morning", "this afternoon", "this evening"]) { p.days = [today] }
        if p.days.isEmpty, let det = try? NSDataDetector(types: NSTextCheckingResult.CheckingType.date.rawValue) {
            for m in det.matches(in: q, options: [], range: NSRange(q.startIndex..., in: q)) {
                guard let d = m.date else { continue }
                let start = cal.startOfDay(for: d), n = max(1, min(14, Int((m.duration / 86400).rounded(.up))))
                p.days.append(contentsOf: span(start, n))
            }
            p.days = Array(Set(p.days)).sorted().prefix(14).map { $0 }
        }
        if !p.days.isEmpty { p.schedule = true }

        // courses it names: by name, code, or a word of the name ("chem" for Chemistry 101), whole words only
        let qt = Set(SBSearch.tokens(q, keepStop: true))
        var qx = qt
        for t in qt { for s in SBSearch.syn[t] ?? [] { qx.insert(SBSearch.stem(s)) } }
        let generic: Set<String> = ["intro", "introduction", "to", "and", "of", "the", "i", "ii", "iii", "a", "in", "for", "advanced", "honors", "ap", "general", "principles", "course", "class"]
        for c in snap.courses {
            let codeT = Set(SBSearch.tokens(c.code ?? "", keepStop: true)), nameT = Set(SBSearch.tokens(c.name, keepStop: true)).subtracting(generic)
            let codeHit = !codeT.isEmpty && codeT.isSubset(of: qt)
            let nameHit = !nameT.intersection(qx).filter { $0.count >= 3 && $0.contains(where: { $0.isLetter }) }.isEmpty
            if codeHit || nameHit { p.courses.insert(c.id) }
        }
        return p
    }
}
