// UNTESTED: written without compiler access, against Apple's iOS SDK documentation (Foundation, NaturalLanguage). Build it in
// Xcode and try it on an iPhone (see "Ask Studyboard" in ios-wrapper/README-IOS.md for the checks).
//
// What Ask Studyboard searches with the app closed. The app (siriLibrary in src/js/96-siri.js) writes a library of short passages:
// notes and whiteboards, calendar events, tasks with their details and the school's feedback, announcements, syllabi, files (what
// they're about, then the text inside them, page by page), lecture transcripts and flashcards. This file keeps it on the device, finds
// the passages that answer a question, and works out what a question is about (a day, grades, what's due, a course).
//
// Finding passages, two ways at once, both on the phone:
//   - by keyword (BM25, with light stemming and a few school abbreviations: "chem" finds chemistry), which finds exact names and terms.
//     The library is indexed once per saved copy (SBIndex, kept in memory), so a question only looks up its own words;
//   - by meaning, with Apple's built-in sentence embeddings (NaturalLanguage's NLEmbedding, on every iPhone since iOS 14, no download,
//     no Apple Intelligence needed), which finds "how cells divide" in a note that says "mitosis". The passages' vectors are worked
//     out in the background (SBEmbed.update: after the app saves the library, and whenever the app comes back), so a question only
//     embeds itself.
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
    // (the app keeps the library under 3.5 million characters; up to 4 bytes each in UTF-8)
    static let maxBytes = 16_000_000
    private static let lock = NSLock()
    // (only touched under the lock) the last library read, and a count that goes up on every sign-out, so a vectors run that was
    // going when the student signed out doesn't write their notes' vectors back
    nonisolated(unsafe) private static var cache: (stamp: Date, lib: SBLibrary)?
    nonisolated(unsafe) private static var gen = 0

    static var generation: Int { lock.lock(); defer { lock.unlock() }; return gen }

    static func stamp() -> Date? {
        guard let url = SBSiriStore.url(for: fileName) else { return nil }
        return (try? FileManager.default.attributesOfItem(atPath: url.path)[.modificationDate] as? Date) ?? nil
    }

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
        let st = stamp()
        lock.lock()
        if let c = cache, let s = st, c.stamp == s { lock.unlock(); return c.lib }
        lock.unlock()
        guard let data = try? Data(contentsOf: url), data.count <= maxBytes, let lib = try? JSONDecoder().decode(SBLibrary.self, from: data) else { return nil }
        if let s = st { lock.lock(); cache = (s, lib); lock.unlock() }
        return lib
    }

    static func clear() {
        lock.lock(); cache = nil; gen += 1; lock.unlock()
        SBEmbed.cancel()
        for n in [fileName, vecName] { if let u = SBSiriStore.url(for: n) { try? FileManager.default.removeItem(at: u) } }
        SBIndex.drop()
    }
}

// MARK: - Meaning: Apple's on-device sentence embeddings

enum SBEmbed {
    static let maxDocs = 6000
    private static let queue = DispatchQueue(label: "studyboard.siri.embed", qos: .utility)
    private static let lock = NSLock()
    // (only touched under the lock)
    nonisolated(unsafe) private static var running = false
    nonisolated(unsafe) private static var stop = false
    nonisolated(unsafe) private static var cached: (stamp: Date, lang: String, dim: Int, map: [UInt64: [Float]])?

    // The phone's language when Apple has a sentence model for it, else English
    static func model() -> NLEmbedding? {
        let code = Locale.current.languageCode ?? "en"
        if code != "en", let m = NLEmbedding.sentenceEmbedding(for: NLLanguage(rawValue: code)) { return m }
        return NLEmbedding.sentenceEmbedding(for: .english)
    }
    static func tag(_ m: NLEmbedding) -> String { (m.language?.rawValue ?? "en") + "." + String(m.revision) }

    // a passage's key: the same passage keeps its vector from one save to the next
    static func key(_ d: SBLibDoc) -> UInt64 {
        var h: UInt64 = 0xcbf29ce484222325
        for s in [d.k, d.t ?? "", d.x] {
            for b in s.utf8 { h ^= UInt64(b); h = h &* 0x100000001b3 }
            h ^= 1; h = h &* 0x100000001b3
        }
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

    static func cancel() { lock.lock(); stop = true; lock.unlock() }
    private static var stopped: Bool { lock.lock(); defer { lock.unlock() }; return stop }

    /* The vectors file: "SBV2", the model's language and revision (16 bytes, padded), dimension and count (UInt32), then for each
       passage its key (UInt64) and vector (Float32s). A file from another model (the phone's language changed) is thrown away. */
    static func load(for m: NLEmbedding? = nil) -> (dim: Int, map: [UInt64: [Float]]) {
        guard let url = SBSiriStore.url(for: SBLibraryStore.vecName), let mm = m ?? model() else { return (0, [:]) }
        let want = tag(mm)
        let st = (try? FileManager.default.attributesOfItem(atPath: url.path)[.modificationDate] as? Date) ?? nil
        lock.lock()
        if let c = cached, let s = st, c.stamp == s, c.lang == want { lock.unlock(); return (c.dim, c.map) }
        lock.unlock()
        guard let data = try? Data(contentsOf: url), data.count >= 28, String(decoding: data.prefix(4), as: UTF8.self) == "SBV2" else { return (0, [:]) }
        let lang = String(decoding: data.subdata(in: 4..<20), as: UTF8.self).trimmingCharacters(in: CharacterSet(charactersIn: "\0 "))
        guard lang == want else { return (0, [:]) }
        let u32 = { (o: Int) -> Int in Int(data.subdata(in: o..<(o + 4)).withUnsafeBytes { $0.loadUnaligned(as: UInt32.self) }) }
        let dim = u32(20), count = u32(24), rec = 8 + dim * 4
        guard dim > 0, dim <= 4096, data.count >= 28 + count * rec else { return (0, [:]) }
        var map: [UInt64: [Float]] = [:]
        map.reserveCapacity(count)
        data.withUnsafeBytes { raw in
            for i in 0..<count {
                let o = 28 + i * rec
                let k = raw.loadUnaligned(fromByteOffset: o, as: UInt64.self)
                var v = [Float](repeating: 0, count: dim)
                for j in 0..<dim { v[j] = raw.loadUnaligned(fromByteOffset: o + 8 + j * 4, as: Float.self) }
                map[k] = v
            }
        }
        if let s = st { lock.lock(); cached = (s, lang, dim, map); lock.unlock() }
        return (dim, map)
    }

    static func save(lang: String, dim: Int, map: [UInt64: [Float]]) {
        guard var url = SBSiriStore.url(for: SBLibraryStore.vecName) else { return }
        let good = map.filter { $0.value.count == dim }
        var data = Data()
        data.reserveCapacity(28 + good.count * (8 + dim * 4))
        data.append(contentsOf: Array("SBV2".utf8))
        var lb = Array(lang.utf8.prefix(16)); while lb.count < 16 { lb.append(0) }
        data.append(contentsOf: lb)
        var d32 = UInt32(dim), c32 = UInt32(good.count)
        withUnsafeBytes(of: &d32) { data.append(contentsOf: $0) }
        withUnsafeBytes(of: &c32) { data.append(contentsOf: $0) }
        for (k, v) in good {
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
       the background, until done, the deadline, or cancel() (iOS taking the app's background time back, or a sign-out).
       Also indexes the library for keyword search first, so the next question doesn't have to. */
    static func update(deadline: Date, done: (() -> Void)? = nil) {
        lock.lock()
        if running { lock.unlock(); done?(); return }
        running = true; stop = false
        lock.unlock()
        let g = SBLibraryStore.generation
        queue.async {
            defer { lock.lock(); running = false; lock.unlock(); done?() }
            guard let ix = SBIndex.current() else { return }
            guard let m = model() else { return }
            let lang = tag(m)
            var (dim, map) = load(for: m)
            if dim != m.dimension { dim = m.dimension; map = [:] }
            let n = min(maxDocs, ix.docs.count), keep = Set(ix.keys.prefix(n))
            let before = map.count
            map = map.filter { keep.contains($0.key) }
            var dirty = map.count != before, since = 0
            let ok = { SBLibraryStore.generation == g && SBLibraryStore.stamp() != nil }
            for i in 0..<n where map[ix.keys[i]] == nil {
                if Date() > deadline || stopped || !ok() { break }
                if let v = autoreleasepool(invoking: { vector(text(ix.docs[i]), m) }) { map[ix.keys[i]] = v; since += 1; dirty = true }
                if since >= 300 { if ok() { save(lang: lang, dim: dim, map: map) }; since = 0; dirty = false }
            }
            if dirty && ok() { save(lang: lang, dim: dim, map: map) }
        }
    }
}

// MARK: - Finding passages

struct SBHit {
    let doc: SBLibDoc
    let score: Double
}

// The library indexed for keyword search: built once per saved copy and kept in memory
final class SBIndex: @unchecked Sendable {
    let stamp: Date
    let docs: [SBLibDoc]
    let keys: [UInt64]
    let len: [Int]
    let avg: Double
    let post: [String: [(Int, Int)]]   // word -> (passage, times it's there)

    init(stamp: Date, lib: SBLibrary) {
        let docs = lib.docs
        self.stamp = stamp
        self.docs = docs
        keys = docs.map(SBEmbed.key)
        var post: [String: [(Int, Int)]] = [:], len: [Int] = []
        len.reserveCapacity(docs.count)
        for (j, d) in docs.enumerated() {
            let title = d.t ?? ""
            let all: String = title + " " + title + " " + (d.s ?? "") + " " + d.x
            let toks = SBSearch.tokens(all)
            var tf: [String: Int] = [:]
            for t in toks { tf[t, default: 0] += 1 }
            for (t, f) in tf { post[t, default: []].append((j, f)) }
            len.append(max(1, toks.count))
        }
        self.post = post
        self.len = len
        avg = docs.isEmpty ? 1 : Double(len.reduce(0, +)) / Double(docs.count)
    }

    private static let lock = NSLock()
    nonisolated(unsafe) private static var shared: SBIndex?

    static func current() -> SBIndex? {
        guard let st = SBLibraryStore.stamp() else { return nil }
        lock.lock()
        if let s = shared, s.stamp == st { lock.unlock(); return s }
        lock.unlock()
        guard let lib = SBLibraryStore.load() else { return nil }
        let ix = SBIndex(stamp: st, lib: lib)
        lock.lock(); shared = ix; lock.unlock()
        return ix
    }
    static func drop() { lock.lock(); shared = nil; lock.unlock() }
}

enum SBSearch {
    static let stop: Set<String> = ["a", "an", "the", "and", "or", "of", "in", "on", "at", "to", "for", "from", "by", "with", "about", "into", "is", "are",
        "was", "were", "be", "been", "am", "it", "its", "this", "that", "these", "those", "my", "me", "i", "we", "you", "your", "our", "what", "whats",
        "which", "where", "when", "who", "how", "why", "did", "do", "does", "can", "could", "should", "would", "will", "just", "any", "some", "there",
        "here", "than", "then", "also", "as", "not", "no", "please", "tell", "say", "says", "said", "know", "studyboard", "have", "has", "had", "get",
        "got", "anything", "something", "thing", "things", "stuff", "find", "show", "look", "up", "ask", "question", "if", "s", "t", "much", "many"]
    // a few ways students shorten subjects and school words (looked up by the stemmed word: synS)
    static let syn: [String: [String]] = [
        "chem": ["chemistry"], "chemistry": ["chem"], "bio": ["biology"], "biology": ["bio"], "calc": ["calculus"], "calculus": ["calc"],
        "psych": ["psychology"], "psychology": ["psych"], "econ": ["economics"], "economics": ["econ"], "stats": ["statistics"],
        "statistics": ["stats"], "phys": ["physics"], "lit": ["literature"], "orgo": ["organic"], "ochem": ["organic"], "hw": ["homework"],
        "homework": ["assignment"], "assignment": ["homework"], "exam": ["test", "midterm", "final"], "test": ["exam", "quiz"],
        "midterm": ["exam"], "final": ["exam"], "paper": ["essay"], "essay": ["paper"], "prof": ["professor", "instructor"],
        "professor": ["instructor", "teacher"], "teacher": ["instructor", "professor"], "feedback": ["comment", "rubric"],
        "comments": ["comment", "feedback"], "slides": ["slide", "lecture"], "lecture": ["class"], "syllabus": ["policy"],
        "late": ["extension", "penalty"], "announcement": ["news"], "meeting": ["event"], "event": ["meeting"]]
    static let synS: [String: [String]] = {
        var out: [String: [String]] = [:]
        for (k, v) in syn { out[stem(k), default: []].append(contentsOf: v.map { stem($0) }) }
        return out
    }()
    private static let alnum = CharacterSet.alphanumerics
    private static let suffixes: [(String, String)] = [("sses", "ss"), ("ies", "y"), ("xes", "x"), ("zes", "z"), ("ches", "ch"), ("shes", "sh"), ("ing", ""), ("ed", ""), ("s", "")]

    // lowercase words without accents, without stop words, lightly stemmed. ASCII is read byte by byte (fast on a big library);
    // a word with other letters is split on whatever isn't a letter or digit
    static func tokens(_ s: String, keepStop: Bool = false) -> [String] {
        var out: [String] = [], cur: [UInt8] = [], wide = false
        func flush() {
            guard !cur.isEmpty else { return }
            let w = String(decoding: cur, as: UTF8.self)
            var parts: [String] = [w]
            if wide {
                parts = w.unicodeScalars.split(whereSeparator: { !alnum.contains($0) }).map { String(String.UnicodeScalarView($0)) }
            }
            for p in parts where !p.isEmpty && p.utf8.count <= 40 && (keepStop || !stop.contains(p)) { out.append(stem(p)) }
            cur.removeAll(keepingCapacity: true); wide = false
        }
        let folded = s.lowercased().folding(options: .diacriticInsensitive, locale: nil)
        for b in folded.utf8 {
            if (b >= 48 && b <= 57) || (b >= 97 && b <= 122) { cur.append(b) }
            else if b >= 0x80 { cur.append(b); wide = true }
            else { flush() }
        }
        flush()
        return out
    }

    static func stem(_ w: String) -> String {
        guard w.utf8.count > 3, w.utf8.allSatisfy({ $0 >= 97 && $0 <= 122 }) else { return w }
        for (suf, rep) in suffixes where w.hasSuffix(suf) && w.utf8.count - suf.utf8.count >= 3 {
            if suf == "s" && (w.hasSuffix("ss") || w.hasSuffix("us") || w.hasSuffix("is")) { return w }
            return String(w.dropLast(suf.count)) + rep
        }
        return w
    }

    // where a passage is from, for "no more than 3 from one place": the file of a page or lecture part, the note of a note's part
    static func source(_ d: SBLibDoc) -> String {
        guard ["page", "lecture", "note", "board", "syllabus"].contains(d.k) else { return d.k + ":" + d.id }
        let head = d.id.split(whereSeparator: { $0 == ":" || $0 == "#" }).first.map(String.init) ?? d.id
        return d.k + ":" + head
    }

    /* The passages that best answer q, best first. prefer: course ids the question names (their passages count for more). */
    static func search(_ q: String, prefer: Set<String> = [], limit: Int = 12) -> [SBHit] {
        guard let ix = SBIndex.current(), !ix.docs.isEmpty else { return [] }
        let plain = Set(tokens(q))
        var qset = plain
        for t in plain { for s in synS[t] ?? [] { qset.insert(s) } }

        // By keyword: BM25 over the title (twice), where it's from, and the passage
        var kws: [Int: Double] = [:], hitsOf: [Int: Set<String>] = [:]
        let n = Double(ix.docs.count), k1 = 1.2, b = 0.75
        for t in qset {
            guard let list = ix.post[t] else { continue }
            let df = Double(list.count)
            let idf = log(1 + (n - df + 0.5) / (df + 0.5))
            for (j, f) in list {
                let ff = Double(f)
                let norm = k1 * (1 - b + b * Double(ix.len[j]) / ix.avg)
                kws[j, default: 0] += idf * ff * (k1 + 1) / (ff + norm)
                if plain.contains(t) { hitsOf[j, default: []].insert(t) }
            }
        }
        // every word of the question in it: better still
        if plain.count > 1 { for (j, h) in hitsOf where h.count == plain.count { kws[j]? *= 1.25 } }
        let kw = kws.sorted { $0.value > $1.value }.prefix(60)

        // By meaning: Apple's sentence vectors (those worked out so far)
        var sem: [(Int, Double)] = []
        if let m = SBEmbed.model() {
            let (dim, vecs) = SBEmbed.load(for: m)
            if dim > 0, !vecs.isEmpty, m.dimension == dim, let qv = SBEmbed.vector(q, m) {
                for (j, key) in ix.keys.enumerated() {
                    guard let v = vecs[key] else { continue }
                    var dot: Float = 0
                    for i in 0..<dim { dot += qv[i] * v[i] }
                    sem.append((j, Double(dot)))
                }
                sem.sort { $0.1 > $1.1 }
                // only the close ones: what's well below the best match isn't about the question
                if let top = sem.first?.1 {
                    let floor = max(0.25, top - 0.25)
                    sem = Array(sem.prefix(40).filter { $0.1 >= floor })
                }
            }
        }

        // Merge the two rankings (reciprocal rank fusion), then the named course's passages first
        var score: [Int: Double] = [:]
        for (r, e) in kw.enumerated() { score[e.key, default: 0] += 1.0 / (50.0 + Double(r)) }
        for (r, e) in sem.enumerated() { score[e.0, default: 0] += 0.9 / (50.0 + Double(r)) }
        var hits: [SBHit] = []
        hits.reserveCapacity(score.count)
        for (j, s) in score {
            let d = ix.docs[j]
            var boost = 1.0
            if !prefer.isEmpty { boost = prefer.contains(d.c ?? "") ? 1.35 : 0.85 }
            hits.append(SBHit(doc: d, score: s * boost))
        }
        hits.sort { $0.score > $1.score }
        // at most 3 passages from the same file or note, so one long file doesn't crowd out the rest
        var per: [String: Int] = [:], out: [SBHit] = []
        for h in hits {
            let src = source(h.doc)
            let c = (per[src] ?? 0) + 1
            per[src] = c
            if c <= 3 { out.append(h) }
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
        var ranked: [(Int, String, Int)] = []
        for (i, s) in sentences.enumerated() { ranked.append((i, s, Set(tokens(s)).intersection(qt).count)) }
        ranked.sort { $0.2 > $1.2 || ($0.2 == $1.2 && $0.0 < $1.0) }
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
    // words in a course's name that say nothing about which course it is ("Senior Project", "Exam Prep", "How Music Works")
    static let generic: Set<String> = {
        let words = ["intro", "introduction", "advanced", "honors", "ap", "ib", "general", "principles", "course", "class", "classes",
            "project", "exam", "test", "homework", "lab", "notes", "note", "final", "prep", "seminar", "study", "studies", "topics", "special",
            "senior", "junior", "first", "second", "year", "level", "part", "work", "works", "i", "ii", "iii", "iv", "one", "two"]
        return Set(words.map { SBSearch.stem($0) })
    }()

    static func plan(_ q: String, snap: SBSnapshot, now: Date = Date()) -> SBAskPlan {
        var p = SBAskPlan()
        let low = q.lowercased(), cal = Calendar.current, today = cal.startOfDay(for: now)
        func has(_ words: [String]) -> Bool { words.contains { low.range(of: "\\b" + $0 + "\\b", options: .regularExpression) != nil } }
        p.grades = has(["grade", "grades", "mark", "marks", "score", "scores", "scored", "gpa", "percent", "percentage", "average", "passing",
                        "failing", "doing in", "how am i doing", "points", "get on", "got on", "need on"])
        p.due = has(["due", "homework", "assignments?", "deadlines?", "overdue", "late", "missing", "to do", "todo", "work on", "should i", "busy",
                     "free", "finish", "submit(ted)?", "turn(ed)? in"])
        p.schedule = has(["class", "classes", "lecture", "lab", "meets?", "schedule", "calendar", "events?", "meetings?", "appointment", "where is",
                          "when is", "what time", "room", "tonight", "weekend", "plans?"])

        // days: "this week", "next week", "(next) weekend", "tonight", then whatever Apple's date reader finds ("Friday", "Dec 5", "tomorrow")
        func span(_ from: Date, _ n: Int) -> [Date] { (0..<n).compactMap { cal.date(byAdding: .day, value: $0, to: from) } }
        let wd = cal.component(.weekday, from: today)   // 1 Sunday ... 7 Saturday
        let toSat = (7 - wd + 7) % 7                     // days to the coming Saturday (0 on a Saturday)
        if has(["this week"]) {
            p.days = span(today, 7)
        } else if has(["next weekend"]) {
            // the weekend after this one (on a Sunday, the coming Saturday)
            let add = wd == 1 ? 6 : toSat + 7
            if let sat = cal.date(byAdding: .day, value: add, to: today) { p.days = span(sat, 2) }
        } else if has(["next week"]) {
            // the start of next week where the student lives (Monday, or Sunday where weeks start on Sunday)
            let toStart = (cal.firstWeekday - wd + 7) % 7
            if let s = cal.date(byAdding: .day, value: toStart == 0 ? 7 : toStart, to: today) { p.days = span(s, 7) }
        } else if has(["weekend"]) {
            if wd == 1 { p.days = [today] }
            else if let sat = cal.date(byAdding: .day, value: toSat, to: today) { p.days = span(sat, 2) }
        } else if has(["tonight", "today", "this morning", "this afternoon", "this evening"]) {
            p.days = [today]
        }
        if p.days.isEmpty, let det = try? NSDataDetector(types: NSTextCheckingResult.CheckingType.date.rawValue) {
            for m in det.matches(in: q, options: [], range: NSRange(q.startIndex..., in: q)) {
                guard let d = m.date else { continue }
                let start = cal.startOfDay(for: d)
                let n = max(1, min(14, Int((m.duration / 86400).rounded(.up))))
                p.days.append(contentsOf: span(start, n))
            }
            p.days = Array(Array(Set(p.days)).sorted().prefix(14))
        }
        if !p.days.isEmpty { p.schedule = true }

        // courses it names: by code, or a telling word of the name ("chem" for Chemistry 101), whole words only
        let qt = Set(SBSearch.tokens(q, keepStop: true))
        var qx = qt
        for t in qt { for s in SBSearch.synS[t] ?? [] { qx.insert(s) } }
        for c in snap.courses {
            let codeT = Set(SBSearch.tokens(c.code ?? "", keepStop: true))
            let nameT = Set(SBSearch.tokens(c.name)).subtracting(generic).filter { $0.count >= 3 && $0.contains(where: { $0.isLetter }) }
            let codeHit = !codeT.isEmpty && codeT.isSubset(of: qt)
            let nameHit = !nameT.intersection(qx).isEmpty
            if codeHit || nameHit { p.courses.insert(c.id) }
        }
        return p
    }
}
