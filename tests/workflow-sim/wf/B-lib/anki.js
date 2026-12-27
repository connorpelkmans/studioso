// Cluster B: builds Kenji's real Anki package (.apkg, schema 11 collection.anki21) with three years of review history.
// The collection is made by python3's sqlite3 from a JSON description; the zip writer is the one tests/import-apps.e2e.js uses.
"use strict";
const cp = require("child_process"), fs = require("fs"), os = require("os"), path = require("path"), zlib = require("zlib");

const PY = String.raw`
import sqlite3, sys, json, os
src, out = sys.argv[1], sys.argv[2]
J = json.load(open(src, encoding="utf-8"))
if os.path.exists(out): os.remove(out)
db = sqlite3.connect(out)
db.execute("CREATE TABLE col (id integer primary key, crt integer not null, mod integer not null, scm integer not null, ver integer not null, dty integer not null, usn integer not null, ls integer not null, conf text not null, models text not null, decks text not null, dconf text not null, tags text not null)")
db.execute("CREATE TABLE notes (id integer primary key, guid text not null, mid integer not null, mod integer not null, usn integer not null, tags text not null, flds text not null, sfld integer not null, csum integer not null, flags integer not null, data text not null)")
db.execute("CREATE TABLE cards (id integer primary key, nid integer not null, did integer not null, ord integer not null, mod integer not null, usn integer not null, type integer not null, queue integer not null, due integer not null, ivl integer not null, factor integer not null, reps integer not null, lapses integer not null, left integer not null, odue integer not null, odid integer not null, flags integer not null, data text not null)")
db.execute("CREATE TABLE revlog (id integer primary key, cid integer not null, usn integer not null, ease integer not null, ivl integer not null, lastIvl integer not null, factor real not null, time integer not null, type integer not null)")
db.execute("CREATE INDEX ix_cards_nid on cards (nid)")
db.execute("insert into col values (1,?,0,0,11,0,0,0,'{}',?,?,'{}','{}')", (J["crt"], json.dumps(J["models"]), json.dumps(J["decks"])))
for n in J["notes"]:
    db.execute("insert into notes values (?,?,?,0,0,?,?,'',0,0,'')", (n["id"], "g%d" % n["id"], n["mid"], n.get("tags", ""), "\x1f".join(n["flds"])))
for c in J["cards"]:
    db.execute("insert into cards values (?,?,?,?,0,0,?,?,?,?,?,?,?,0,0,0,0,?)", (c["id"], c["nid"], c["did"], c["ord"], c["type"], c["queue"], c["due"], c["ivl"], c["factor"], c["reps"], c["lapses"], c.get("data", "")))
for r in J["revlog"]:
    db.execute("insert into revlog values (?,?,0,?,?,?,?,?,?)", (r["id"], r["cid"], r["ease"], r["ivl"], r["lastIvl"], r["factor"], r["time"], r["type"]))
db.commit(); db.close()
`;

function zip(entries){
  const parts = [], dir = []; let off = 0;
  for (const [name, data0, deflate] of entries) {
    const data = Buffer.from(data0), nm = Buffer.from(name), body = deflate ? zlib.deflateRawSync(data) : data, crc = zlib.crc32(data);
    const h = Buffer.alloc(30); h.writeUInt32LE(0x04034b50, 0); h.writeUInt16LE(20, 4); h.writeUInt16LE(0x800, 6); h.writeUInt16LE(deflate ? 8 : 0, 8);
    h.writeUInt32LE(crc, 14); h.writeUInt32LE(body.length, 18); h.writeUInt32LE(data.length, 22); h.writeUInt16LE(nm.length, 26);
    const c = Buffer.alloc(46); c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(20, 4); c.writeUInt16LE(20, 6); c.writeUInt16LE(0x800, 8); c.writeUInt16LE(deflate ? 8 : 0, 10);
    c.writeUInt32LE(crc, 16); c.writeUInt32LE(body.length, 20); c.writeUInt32LE(data.length, 24); c.writeUInt16LE(nm.length, 28); c.writeUInt32LE(off, 42);
    parts.push(h, nm, body); dir.push(c, nm); off += 30 + nm.length + body.length;
  }
  const cd = Buffer.concat(dir), e = Buffer.alloc(22);
  e.writeUInt32LE(0x06054b50, 0); e.writeUInt16LE(entries.length, 8); e.writeUInt16LE(entries.length, 10); e.writeUInt32LE(cd.length, 12); e.writeUInt32LE(off, 16);
  return Buffer.concat([...parts, cd, e]);
}

// Kenji's material: real Japanese (Genki II vocabulary, kanji) and CS cards
const VOCAB = [
  ["食べる", "to eat", "食[た]べる"], ["飲む", "to drink", "飲[の]む"], ["勉強する", "to study", "勉強[べんきょう]する"], ["図書館", "library", "図書館[としょかん]"], ["自転車", "bicycle", "自転車[じてんしゃ]"],
  ["電車", "train", "電車[でんしゃ]"], ["新聞", "newspaper", "新聞[しんぶん]"], ["天気", "weather", "天気[てんき]"], ["病院", "hospital", "病院[びょういん]"], ["先生", "teacher", "先生[せんせい]"],
  ["留学生", "international student", "留学生[りゅうがくせい]"], ["宿題", "homework", "宿題[しゅくだい]"], ["試験", "exam", "試験[しけん]"], ["教室", "classroom", "教室[きょうしつ]"], ["地下鉄", "subway", "地下鉄[ちかてつ]"],
  ["旅行", "travel", "旅行[りょこう]"], ["写真", "photograph", "写真[しゃしん]"], ["映画", "movie", "映画[えいが]"], ["音楽", "music", "音楽[おんがく]"], ["料理", "cooking; dish", "料理[りょうり]"],
  ["約束", "promise; appointment", "約束[やくそく]"], ["経験", "experience", "経験[けいけん]"], ["意味", "meaning", "意味[いみ]"], ["説明する", "to explain", "説明[せつめい]する"], ["練習する", "to practice", "練習[れんしゅう]する"],
  ["準備する", "to prepare", "準備[じゅんび]する"], ["心配する", "to worry", "心配[しんぱい]する"], ["結婚する", "to get married", "結婚[けっこん]する"], ["運転する", "to drive", "運転[うんてん]する"], ["案内する", "to show around", "案内[あんない]する"],
  ["忘れる", "to forget", "忘[わす]れる"], ["覚える", "to memorize", "覚[おぼ]える"], ["始める", "to begin", "始[はじ]める"], ["続ける", "to continue", "続[つづ]ける"], ["決める", "to decide", "決[き]める"],
  ["遅れる", "to be late", "遅[おく]れる"], ["届く", "to be delivered", "届[とど]く"], ["払う", "to pay", "払[はら]う"], ["返す", "to return (a thing)", "返[かえ]す"], ["貸す", "to lend", "貸[か]す"],
  ["借りる", "to borrow", "借[か]りる"], ["泊まる", "to stay (at a hotel)", "泊[と]まる"], ["働く", "to work", "働[はたら]く"], ["住む", "to live", "住[す]む"], ["歌う", "to sing", "歌[うた]う"],
  ["優しい", "kind", "優[やさ]しい"], ["厳しい", "strict", "厳[きび]しい"], ["忙しい", "busy", "忙[いそが]しい"], ["恥ずかしい", "embarrassed", "恥[は]ずかしい"], ["懐かしい", "nostalgic", "懐[なつ]かしい"],
];
const KANJI = [
  ["週", "シュウ", "", "week"], ["末", "マツ", "すえ", "end"], ["質", "シツ", "", "quality; question"], ["問", "モン", "と.う", "question"], ["題", "ダイ", "", "topic"], ["答", "トウ", "こた.える", "answer"],
  ["漢", "カン", "", "China; Han"], ["字", "ジ", "あざ", "character"], ["銀", "ギン", "", "silver"], ["行", "コウ", "い.く", "go"], ["駅", "エキ", "", "station"], ["運", "ウン", "はこ.ぶ", "carry; luck"],
  ["転", "テン", "ころ.がる", "roll; turn"], ["乗", "ジョウ", "の.る", "ride"], ["降", "コウ", "お.りる", "descend"], ["着", "チャク", "き.る", "arrive; wear"], ["届", "", "とど.く", "deliver"], ["送", "ソウ", "おく.る", "send"],
  ["写", "シャ", "うつ.す", "copy"], ["真", "シン", "ま", "true"], ["映", "エイ", "うつ.る", "reflect"], ["画", "ガ", "", "picture"], ["歌", "カ", "うた", "song"], ["楽", "ガク", "たの.しい", "music; fun"],
  ["研", "ケン", "と.ぐ", "polish; research"], ["究", "キュウ", "きわ.める", "research"], ["経", "ケイ", "へ.る", "pass through"], ["験", "ケン", "", "test"], ["説", "セツ", "と.く", "explain"], ["明", "メイ", "あか.るい", "bright"],
];
const SENTENCES = [
  ["日本語[にほんご]を 勉強[べんきょう]しています。", "I am studying Japanese."], ["駅[えき]まで 自転車[じてんしゃ]で 行[い]きます。", "I go to the station by bicycle."],
  ["宿題[しゅくだい]を 忘[わす]れてしまいました。", "I (regrettably) forgot my homework."], ["映画[えいが]を 見[み]に 行[い]きませんか。", "Would you like to go see a movie?"],
  ["先生[せんせい]に 質問[しつもん]しても いいですか。", "May I ask the teacher a question?"], ["旅行[りょこう]の 写真[しゃしん]を 見[み]せてください。", "Please show me the travel photos."],
];
const CS = [
  ["Time complexity of binary search", "O(log n)"], ["Worst case of quicksort", "O(n^2), when the pivot is always the min or max"], ["Average case of quicksort", "O(n log n)"],
  ["What a heap guarantees", "The parent is <= (min-heap) or >= (max-heap) each child"], ["Insert into a binary heap", "Add at the end, sift up: O(log n)"], ["BFS uses which structure?", "A queue"],
  ["DFS uses which structure?", "A stack (or recursion)"], ["Amortized cost of ArrayList append", "O(1)"], ["Hash table worst-case lookup", "O(n), when every key collides"],
  ["Height of a balanced BST with n nodes", "O(log n)"], ["Dijkstra fails with...", "Negative edge weights"], ["Stable sorts (two)", "Merge sort and insertion sort"],
];

/* Kenji's collection: ~400 cards across 4 decks, with Anki states spread like a real 3-year collection on the term's first day.
   rnd: a seeded random function; startIso: the day he imports (the sim's day 0). Returns {apkg (Buffer), truth: [{key, deck, front, back,
   reading, ivl, dueDay (sim day, can be <0), state, queue, reps, lapses, lastDay}]} */
function kenjiCollection(rnd, startIso, opts){
  const want = (opts && opts.cards) || 400;
  const dayMs = 864e5, startMs = Date.parse(startIso + "T00:00:00Z");
  const crtDay = startMs - 3 * 365 * dayMs, crt = Math.round(crtDay / 1000) + 4 * 3600;   // collection made 3 years ago, 04:00 UTC
  const today = Math.round((startMs - crtDay) / dayMs);                               // Anki's day number on day 0
  const models = {
    "1342697561419": {id: 1342697561419, name: "Japanese (recognition)", type: 0, flds: [{name: "Expression", ord: 0}, {name: "Meaning", ord: 1}, {name: "Reading", ord: 2}]},
    "1342697561420": {id: 1342697561420, name: "Kanji", type: 0, flds: [{name: "Kanji", ord: 0}, {name: "Onyomi", ord: 1}, {name: "Kunyomi", ord: 2}, {name: "Meaning", ord: 3}]},
    "1342697561421": {id: 1342697561421, name: "Basic", type: 0, flds: [{name: "Front", ord: 0}, {name: "Back", ord: 1}]},
    "1342697561422": {id: 1342697561422, name: "Sentence", type: 0, flds: [{name: "Sentence", ord: 0}, {name: "Translation", ord: 1}]},
  };
  const decks = {"1": {id: 1, name: "Default"}, "1600000000001": {id: 1600000000001, name: "Japanese::Genki II Vocab"}, "1600000000002": {id: 1600000000002, name: "Japanese::Kanji"},
    "1600000000003": {id: 1600000000003, name: "Japanese::Sentences"}, "1600000000004": {id: 1600000000004, name: "CS::Data Structures"}};
  const notes = [], cards = [], revlog = [], truth = [];
  let nid = 1500000000000, cid = 1500000000000;
  const pick = a => a[Math.floor(rnd() * a.length)];
  // a card's history: a mature card has reps spread over the 3 years, its last review ivl days before its due day
  function addCard(did, mid, flds, front, back, extra){
    nid++; cid++;
    notes.push({id: nid, mid, flds});
    const r = rnd();
    let st;
    // 8% new, 4% learning, 3% suspended leeches, the rest review cards (young or mature)
    if (r < 0.08) st = "new"; else if (r < 0.12) st = "learn"; else if (r < 0.15) st = "susp"; else st = rnd() < 0.35 ? "young" : "mature";
    const c = {id: cid, nid, did, ord: 0, type: 0, queue: 0, due: 1000 + cards.length, ivl: 0, factor: 0, reps: 0, lapses: 0};
    const t = {key: "anki" + cid, deck: decks[did].name, front, back, extra: extra || {}, state: st, ivl: 0, dueDay: null, lastDay: null, reps: 0, lapses: 0};
    if (st === "learn") {
      c.type = 1; c.queue = 1; c.reps = 1 + Math.floor(rnd() * 2); c.due = Math.round(startMs / 1000) + 3600 * (6 + Math.floor(rnd() * 8)); c.left = 1001;
      t.dueDay = 0; t.reps = c.reps; t.lastDay = -1;
      revlog.push({id: (startMs - dayMs + 12 * 3600e3) + cards.length, cid, ease: 3, ivl: -600, lastIvl: 0, factor: 0, time: 8000, type: 0});
    } else if (st !== "new") {
      const ivl = st === "young" ? 1 + Math.floor(rnd() * 20) : 21 + Math.floor(Math.pow(rnd(), 1.6) * 330);
      // due: mostly ahead, some due today or a few days overdue (he kept up, mostly)
      const rr = rnd(), dueIn = rr < 0.07 ? -Math.floor(rnd() * 4) : rr < 0.12 ? 0 : 1 + Math.floor(rnd() * ivl);
      const reps = st === "young" ? 2 + Math.floor(rnd() * 4) : 5 + Math.floor(rnd() * 12), lapses = st === "susp" ? 8 + Math.floor(rnd() * 4) : rnd() < 0.3 ? 1 + Math.floor(rnd() * 3) : 0;
      const factor = st === "susp" ? 1300 : 1700 + Math.floor(rnd() * 1000);
      Object.assign(c, {type: 2, queue: st === "susp" ? -1 : 2, due: today + dueIn, ivl, factor, reps, lapses});
      t.ivl = ivl; t.dueDay = dueIn; t.lastDay = dueIn - ivl; t.reps = reps; t.lapses = lapses;
      // review history: reps entries, the last one ivl days before the due day, spaced back in time by growing intervals
      let when = dueIn - ivl, gap = ivl;
      for (let k = 0; k < reps; k++) {
        const ms = startMs + when * dayMs + (7 + Math.floor(rnd() * 3)) * 3600e3 + Math.floor(rnd() * 3600e3) + k;
        revlog.push({id: ms, cid, ease: k === 0 ? 3 : rnd() < 0.12 ? 1 : 3, ivl: k === 0 ? ivl : Math.max(1, Math.round(gap)), lastIvl: Math.max(1, Math.round(gap / 2.3)), factor, time: 4000 + Math.floor(rnd() * 9000), type: 1});
        gap = Math.max(1, gap / 2.3); when -= Math.max(1, Math.round(gap));
        if (when < -3 * 365) break;
      }
    }
    cards.push(c); truth.push(t);
    return t;
  }
  const nV = Math.round(want * 0.5), nK = Math.round(want * 0.3), nS = Math.round(want * 0.05), nC = want - nV - nK - nS;
  for (let i = 0; i < nV; i++) { const v = VOCAB[i % VOCAB.length], tag = i >= VOCAB.length ? " (" + (Math.floor(i / VOCAB.length) + 1) + ")" : "";
    addCard("1600000000001", 1342697561419, [v[0] + tag, v[1], v[2]], v[0] + tag, v[1], {reading: v[2]}); }
  for (let i = 0; i < nK; i++) { const k = KANJI[i % KANJI.length], tag = i >= KANJI.length ? " " + (Math.floor(i / KANJI.length) + 1) : "";
    addCard("1600000000002", 1342697561420, [k[0] + tag, k[1], k[2], k[3]], k[0] + tag, k[3], {on: k[1], kun: k[2]}); }
  // two sentence styles: Anki furigana brackets, and <ruby> markup from a shared deck
  for (let i = 0; i < nS; i++) { const s = SENTENCES[i % SENTENCES.length];
    const tg = i >= SENTENCES.length ? "（" + (Math.floor(i / SENTENCES.length) + 1) + "）" : "";
    const expr = tg + (i % 2 ? s[0].replace(/(\S+?)\[([^\]]+)\]/g, "<ruby>$1<rt>$2</rt></ruby>") : s[0]);
    addCard("1600000000003", 1342697561422, [expr, s[1]], expr, s[1], {style: i % 2 ? "ruby" : "brackets"}); }
  for (let i = 0; i < nC; i++) { const c = CS[i % CS.length], tag = i >= CS.length ? " (" + (Math.floor(i / CS.length) + 1) + ")" : "";
    addCard("1600000000004", 1342697561421, [c[0] + tag, c[1]], c[0] + tag, c[1]); }
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "wsim-anki-")), py = path.join(dir, "make.py"), js = path.join(dir, "c.json"), out = path.join(dir, "c.db");
  fs.writeFileSync(py, PY); fs.writeFileSync(js, JSON.stringify({crt, models, decks, notes, cards, revlog}));
  cp.execFileSync("python3", ["-I", py, js, out], {stdio: "inherit"});
  const db = fs.readFileSync(out);
  fs.rmSync(dir, {recursive: true, force: true});
  const apkg = zip([["collection.anki21", db, true], ["media", "{}", true]]);
  return {apkg, truth, today, crt, revlog: revlog.length};
}
module.exports = {kenjiCollection, zip};
