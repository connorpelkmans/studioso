// Office files (01-office.js): the parsing path, run in Node without a page
const fs = require("fs"), path = require("path"), vm = require("vm"), assert = require("assert");
const F = require("./office-fixture");
const ROOT = path.join(__dirname, "..");
let n = 0; const ok = (c, m) => { n++; assert(c, m); };
const eq = (a, b, m) => { n++; assert.strictEqual(a, b, m + ` (got ${JSON.stringify(a)})`); };

// The zip reader from 01-ai.js, and esc/safeUrl from the core
const ai = fs.readFileSync(path.join(ROOT, "src/js/01-ai.js"), "utf8");
const zipSrc = ai.slice(ai.indexOf("const ZIP_MAX_IN"), ai.indexOf("async function unzipText"));
ok(/async function unzipBytes/.test(zipSrc) && /async function inflateBytes/.test(zipSrc), "found unzipBytes and inflateBytes in 01-ai.js");
const core = fs.readFileSync(path.join(ROOT, "src/js/00-core.js"), "utf8"), escLine = core.split("\n").find(l => l.startsWith("const esc0 = "));
const helpers = fs.readFileSync(path.join(ROOT, "src/js/01-helpers.js"), "utf8"), su = helpers.slice(helpers.indexOf("function safeUrl("), helpers.indexOf("\n}\n", helpers.indexOf("function safeUrl(")) + 3);
const ctx = {window: {}, Blob, DecompressionStream, TextDecoder, URL, btoa, console};
vm.createContext(ctx);
vm.runInContext(`const aiErr = (code, message) => Object.assign(new Error(message), {code});\n${escLine}\nconst esc = esc0;\n${su}\n${zipSrc}\n${fs.readFileSync(path.join(ROOT, "src/js/01-office.js"), "utf8")}\nglobalThis.O = OFFICE;`, ctx, {filename: "01-office.js"});
const O = ctx.O;
// The text readers for AI, search and syllabus import (docxText, pptxText), from 01-ai.js
const readers = ai.slice(ai.indexOf("async function unzipText"), ai.indexOf("\n}\n", ai.indexOf("async function docxText")) + 3), decodeSrc = ai.split("\n").filter(l => /^(?:const|function) xmlDecode\b/.test(l)).join("\n");
vm.runInContext(`${decodeSrc}\n${readers}\nglobalThis.T = {docxText, pptxText, pptxSlides};`, ctx, {filename: "01-ai.js"});

(async () => {
  // text of a Word file: tabs, line breaks and non-breaking hyphens stay between the words
  {
    const wp = (inner, st) => `<w:p><w:pPr>${st ? `<w:pStyle w:val="${st}"/>` : ""}<w:tabs><w:tab w:val="left" w:pos="2880"/></w:tabs></w:pPr>${inner}</w:p>`, wt = s => `<w:r><w:t xml:space="preserve">${s}</w:t></w:r>`;
    const doc = b => F.zip({"word/document.xml": `<?xml version="1.0"?><w:document xmlns:w="x"><w:body>${b}</w:body></w:document>`});
    eq(await ctx.T.docxText(doc(wp(wt("Midterm") + "<w:r><w:tab/></w:r>" + wt("Oct 20") + "<w:r><w:tab/></w:r>" + wt("25%")))), "Midterm\tOct 20\t25%", "a tab between a date and a weight");
    eq(await ctx.T.docxText(doc(wp(wt("Essay due Nov 1") + "<w:r><w:br/></w:r>" + wt("2 pages")))), "Essay due Nov 1\n2 pages", "a line break inside a paragraph");
    eq(await ctx.T.docxText(doc(wp(wt("Read pages 9") + "<w:r><w:noBreakHyphen/></w:r>" + wt("10")) + wp(wt("Mid") + wt("term &amp; final")))), "Read pages 9-10\nMidterm & final", "a non-breaking hyphen; a word split over two runs stays one word");
    eq(await ctx.T.docxText(doc(wp(wt("Week 3") + '<w:r><w:br w:type="textWrapping"/></w:r>' + wt("Cells"), "Heading1"))), "## Week 3 Cells", "a heading stays on one line");
  }
  // text of a PowerPoint: notes go with the slide that links to them
  {
    const sl = t => `<p:sld><a:p><a:r><a:t>${t}</a:t></a:r></a:p></p:sld>`, rel = x => `<Relationships><Relationship Id="rId1" Target="../slideLayouts/slideLayout1.xml"/>${x ? `<Relationship Id="rId2" Target="${x}"/>` : ""}</Relationships>`;
    const deck = F.zip({"ppt/slides/slide1.xml": sl("Title"), "ppt/slides/slide2.xml": sl("Cell cycle</a:t></a:r><a:br/><a:r><a:t>G1 phase"), "ppt/slides/slide3.xml": sl("Third"), "ppt/slides/slide10.xml": sl("Tenth"),
      "ppt/slides/_rels/slide1.xml.rels": rel(""), "ppt/slides/_rels/slide2.xml.rels": rel(""), "ppt/slides/_rels/slide3.xml.rels": rel("../notesSlides/notesSlide1.xml"), "ppt/slides/_rels/slide10.xml.rels": rel("/ppt/notesSlides/notesSlide2.xml"),
      "ppt/notesSlides/notesSlide1.xml": sl("Said on slide 3") + "<a:p><a:r><a:t>3</a:t></a:r></a:p>", "ppt/notesSlides/notesSlide2.xml": sl("Said on slide 10")});
    eq(await ctx.T.pptxText(deck), "Slide 1:\nTitle\n\nSlide 2:\nCell cycle\nG1 phase\n\nSlide 3:\nThird\nSpeaker notes: Said on slide 3\n\nSlide 10:\nTenth\nSpeaker notes: Said on slide 10", "each slide's own notes");
    eq((await ctx.T.pptxSlides(F.pptx())).map(s => s.notes).join("|"), "Remember the powerhouse joke|", "the deck shows slide2.xml first, and notesSlide1 is its own");
    eq((await ctx.T.pptxSlides(F.pptx())).map(s => s.n + (/Second slide/.test(s.xml) ? " Second slide" : /Cell Biology/.test(s.xml) ? " Cell Biology" : "")).join(", "), "1 Second slide, 2 Cell Biology", "slides are numbered in the order they're shown");
    ok(/pptxSlides\(bytes\)\)\.map\(s => s\.notes\)/.test(fs.readFileSync(path.join(ROOT, "src/js/99-present.js"), "utf8")), "Present reads notes the same way");
  }

  // kindOf
  eq(O.kindOf("Lecture 3.PPTX"), "pptx", "pptx by extension");
  eq(O.kindOf("essay.docx", "application/octet-stream"), "docx", "docx by extension");
  eq(O.kindOf("data.tsv"), "csv", "tsv is csv");
  eq(O.kindOf("old.doc"), "legacy", ".doc is legacy");
  eq(O.kindOf("deck.key"), "legacy", ".key is legacy");
  eq(O.kindOf("file", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"), "xlsx", "xlsx by MIME");
  eq(O.kindOf("file", "application/vnd.ms-powerpoint"), "legacy", "ppt MIME is legacy");
  eq(O.kindOf("notes.pdf", "application/pdf"), "", "pdf is not an office file");
  eq(O.kindOf("x.csv", "application/vnd.ms-excel"), "csv", "extension wins over Windows' csv MIME");

  // XML reader
  const x = O._.parseXml('<?xml version="1.0"?><!DOCTYPE x [<!ENTITY a "AAAA">]><r xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:q="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><t q:id="1">a &amp; &#60;b&#x3e; &a; \u0001</t><t xml:space="preserve"> </t><!-- c --><v><![CDATA[<raw>]]></v></r>');
  eq(x.n, "r", "root element");
  eq(x.c[0].c[0], "a & <b>  ", "entities decoded, unknown entities and control characters dropped");
  eq(x.c[0].a["r:id"], "1", "namespace prefixes mapped to the usual ones");
  eq(x.c[1].c[0], " ", "whitespace kept in text elements");
  eq(x.c[2].c[0], "<raw>", "CDATA");

  // number formats
  const f = O._.fmtCell;
  eq(f(1234.5, "#,##0.00"), "1,234.50", "thousands and decimals");
  eq(f(0.875, "0.0%"), "87.5%", "percent");
  eq(f(45306, "m/d/yyyy"), "1/15/2024", "date serial");
  eq(f(45306.75, "yyyy-mm-dd hh:mm"), "2024-01-15 18:00", "date and time; mm after hh is minutes");
  eq(f(45306, "d-mmm-yy"), "15-Jan-24", "month names");
  eq(f(0.5, "h:mm AM/PM"), "12:00 PM", "12-hour clock");
  eq(f(-1234.567, "#,##0.00;(#,##0.00)"), "(1,234.57)", "negative section");
  eq(f(-5, "0"), "-5", "minus sign without a negative section");
  eq(f(1 / 3, "General"), "0.3333333333", "General");
  eq(f(12345678901234, "General"), "1.23457E+13", "General, large");
  eq(f(1234.5, '"$"#,##0.00'), "$1,234.50", "currency literal");
  eq(f(1234.5, "[$€-407]#,##0"), "€1,235", "locale currency");
  eq(f(0, '_("$"* #,##0.00_);_("$"* \\(#,##0.00\\);_("$"* "-"??_);_(@_)'), " $-   ", "accounting zero");
  eq(f(12345, "0.00E+00"), "1.23E+04", "scientific");
  eq(f(45000, "[$-409]d-mmm-yy;@"), "15-Mar-23", "Excel's own date list: the language isn't shown");
  eq(f(45000, "[$-F800]dddd\\,\\ mmmm\\ dd\\,\\ yyyy"), "Wednesday, March 15, 2023", "Long Date");
  eq(f(45000.5, "[$-F400]h:mm:ss\\ AM/PM"), "12:00:00 PM", "Time");
  eq(f(45000, "[$-en-US]mmmm d, yyyy;@"), "March 15, 2023", "a named language");
  eq(f(1.5, "[h]:mm"), "36:00", "hours past a day still count");
  eq([f(900123456, "@"), f(-7, "0;@"), f(42, "0.0;-0.0;0;_(@_)")].join(), "900123456,-7,42.0", "a number in a cell set to Text shows as it is");
  eq([f(85, '0"%"'), f(85, "0\\%"), f(0.85, "0%")].join(), "85%,85%,85%", "a % that's only text doesn't multiply");
  eq([f(1234567, "0.0,,"), f(1234567, '#,##0.0,,"M"'), f(1234567, '#,##0,"K"')].join(" "), "1.2 1.2M 1,235K", "thousands and millions, with decimals too");
  eq([f(0.285, "0%"), f(2.675, "0.00"), f(1.005, "0.00"), f(1.15, "0.0"), f(-1.255, "0.00"), f(1e16, "0"), f(0.1 + 0.2, "0.00")].join(), "29%,2.68,1.01,1.2,-1.26,10000000000000000,0.30", "a 5 at the end rounds up, as in Excel");
  eq([f(0.5, "# ?/?"), f(0.25, "# ?/4"), f(2.5, "# ??/??"), f(-1.333, "# ?/?"), f(3, "# ?/?"), f(0.999, "# ?/?"), f(1.5, "?/?"), f(0.375, "# ?/8")].join(), "1/2,1/4,2 1/2,-1 1/3,3,1,3/2,3/8", "fractions");
  const big = '[>999999]#,##0.0,,"M";[>999]#,##0,"K";0';
  eq([f(500, big), f(2500, big), f(2500000, big), f(-500, big)].join(), "500,3K,2.5M,-500", "parts with their own rule");
  eq([f(5551234567, "(000) 000-0000"), f(5551234, "[<=9999999]###\\-####;\\(###\\)\\ ###\\-####"), f(5551234567, "[<=9999999]###\\-####;\\(###\\)\\ ###\\-####"), f(12345678, "000\\-00\\-0000"), f(1234567.5, "# ### ##0.00")].join("|"), "(555) 123-4567|555-1234|(555) 123-4567|012-34-5678|1 234 567.50", "phone and ID numbers keep what's between the digits");
  eq(JSON.stringify([f(0, "0;-0;;@"), f(0, "0;-0"), f(3, "0;-0;;@")]), JSON.stringify(["", "0", "3"]), "a sheet that hides its zeros");
  eq(O._.colName(0) + O._.colName(25) + O._.colName(26) + O._.colName(701), "AZAAZZ", "column letters");

  // CSV
  const rows = O._.parseCsv('a;b\n"x;y";"q ""z"""\n', {warnings: [], warned: new Set()});
  eq(JSON.stringify(rows), JSON.stringify([["a", "b"], ["x;y", 'q "z"']]), "semicolon CSV with quotes");
  eq(O._.parseCsv("a\tb\tc\n1\t2\t3", {warnings: [], warned: new Set()})[1][2], "3", "tab CSV");

  // fonts
  ok(/^Calibri,Carlito/.test(O._.fontCss("Calibri")), "Calibri falls back to Carlito");
  eq(O._.fontCss("x';background:url(y)"), null, "unsafe font names dropped");
  eq(O._.fontCss("My Font 2"), "'My Font 2',sans-serif", "other names quoted");

  // whole files, text only
  const dt = await O.text(F.docx({filler: 3}), "report.docx");
  ok(dt.includes("Lab Report") && dt.includes("bold words") && dt.includes("1. First step") && dt.includes("2. Second step"), "docx text with list numbers");
  ok(dt.includes("Merged header\tH3") && dt.includes("Tall cell\tB2\tC2"), "docx table text, tab-separated");
  ok(dt.includes("<script>alert(1)</script>"), "docx text is plain text (not escaped)");
  const stored = await O.text(F.docx({filler: 1, store: true}), "s.docx");
  ok(stored.includes("Lab Report"), "stored (method 0) zip reads too");
  // lists in Word: two lists from one definition count on, one that says where it starts doesn't, a list style has its numbers, and after z comes aa
  {
    const W = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"', REL = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
    const rels = l => `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${l.map(([i, t, g]) => `<Relationship Id="${i}" Type="${REL}/${t}" Target="${g}"/>`).join("")}</Relationships>`;
    const P = (t, n) => `<w:p><w:pPr><w:numPr><w:ilvl w:val="0"/><w:numId w:val="${n}"/></w:numPr></w:pPr><w:r><w:t>${t}</w:t></w:r></w:p>`, lvl = (fmt, t) => `<w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="${fmt}"/><w:lvlText w:val="${t}"/></w:lvl>`;
    const abs = (id, x) => `<w:abstractNum w:abstractNumId="${id}">${x}</w:abstractNum>`, nm = (id, a, x) => `<w:num w:numId="${id}"><w:abstractNumId w:val="${a}"/>${x || ""}</w:num>`;
    const numbering = `<w:numbering ${W}>${abs(0, lvl("decimal", "%1."))}${abs(1, lvl("lowerLetter", "%1)"))}${abs(2, '<w:numStyleLink w:val="MyList"/>')}${abs(3, '<w:styleLink w:val="MyList"/>' + lvl("upperRoman", "%1."))}${nm(1, 0)}${nm(2, 0)}${nm(3, 1)}${nm(4, 2)}${nm(5, 0, '<w:lvlOverride w:ilvl="0"><w:startOverride w:val="1"/></w:lvlOverride>')}</w:numbering>`;
    const body = [P("one", 1), P("two", 1), P("three", 2), P("again", 5), P("next", 5), P("styled", 4), ...Array.from({length: 28}, (_, i) => P("L" + (i + 1), 3))].join("");
    const t = await O.text(F.zip({"_rels/.rels": rels([["r1", "officeDocument", "word/document.xml"]]), "word/document.xml": `<w:document ${W}><w:body>${body}</w:body></w:document>`, "word/_rels/document.xml.rels": rels([["r1", "numbering", "numbering.xml"]]), "word/numbering.xml": numbering}), "lists.docx");
    const lines = t.split("\n").map(x => x.trim()).filter(Boolean);
    eq(lines.slice(0, 6).join("|"), "1. one|2. two|3. three|1. again|2. next|I. styled", "Word lists count as Word does");
    eq([lines[31], lines[32], lines[33]].join("|"), "z) L26|aa) L27|bb) L28", "letters after z");
    // Excel: a merged cell over a hidden row, a number kept as text, half a line break
    const S = 'xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"', row = (r, cells, hid) => `<row r="${r}"${hid ? ' hidden="1"' : ""}>${cells}</row>`, str = (ref, x) => `<c r="${ref}" t="inlineStr"><is><t>${x}</t></is></c>`, nr = (ref, v, st) => `<c r="${ref}"${st ? ` s="${st}"` : ""}><v>${v}</v></c>`;
    const book = sheet => F.zip({"_rels/.rels": rels([["r1", "officeDocument", "xl/workbook.xml"]]), "xl/workbook.xml": `<workbook ${S}><sheets><sheet name="S" sheetId="1" r:id="r1"/></sheets></workbook>`, "xl/_rels/workbook.xml.rels": rels([["r1", "worksheet", "worksheets/sheet1.xml"], ["r2", "sharedStrings", "sharedStrings.xml"], ["r3", "styles", "styles.xml"]]), "xl/worksheets/sheet1.xml": sheet, "xl/sharedStrings.xml": `<sst ${S}><si><t>line1_x000D_\nline2 _x005F_x000D_</t></si></sst>`, "xl/styles.xml": `<styleSheet ${S}><cellXfs><xf numFmtId="0"/><xf numFmtId="49"/></cellXfs></styleSheet>`});
    const grid = async hid => { const r = await O.render(book(`<worksheet ${S}><sheetData>${[row(1, str("A1", "Group") + nr("B1", 1), hid === 1), row(2, nr("B2", 2), hid === 2), row(3, nr("B3", 3), hid === 3), row(4, str("A4", "Next") + nr("B4", 4)), row(5, '<c r="A5" t="s"><v>0</v></c>' + nr("B5", 900123, 1))].join("")}</sheetData><mergeCells><mergeCell ref="A1:A3"/></mergeCells></worksheet>`), "m.xlsx"); return r.pages[0].html.split("<tbody>")[1].split("</tr>").map(x => (x.match(/<td[^>]*>[^<]*/g) || []).map(c => ((/rowspan="(\d+)"/.exec(c) || [])[1] || "") + "/" + c.replace(/^[^>]*>/, "")).join(" ")).filter(Boolean); };
    for (const h of [0, 1, 2, 3]) { const g = await grid(h), n0 = h ? 2 : 3; eq(g[0], `${n0}/Group /${h === 1 ? 2 : 1}`, "a merged cell covers the rows that show, row hidden: " + h); eq(g[n0], "/Next /4", "and the next row stays in its columns"); if (!h) eq(g[4], "/line1\nline2 _x000D_ /900123", "half a line break isn't shown, and a number set to Text is"); }
  }
  const pt = await O.text(F.pptx(), "deck.pptx");
  ok(/^Slide 1:\nCell Biology/.test(pt), "slides in presentation order with Slide N: prefix: " + pt.slice(0, 40));
  ok(pt.includes("• Mitochondria") && pt.includes("Speaker notes: Remember the powerhouse joke"), "bullets inherited from the master, speaker notes");
  ok(pt.includes("Slide 2:\nSecond slide") && pt.includes("Organelle\tRole"), "second slide with table text");
  const xt = await O.text(F.xlsx(), "grades.xlsx");
  ok(xt.includes("Sheet: Grades") && xt.includes("Name\tScore\tDue\tPct") && xt.includes("Ada <script>\t1234.5\t1/15/2024\t87.5%\tTRUE\t-1,234.57"), "xlsx text with formats: " + xt);
  ok(xt.includes("Sheet: Budget\nRent\t800\nFood\t200") && !xt.includes("hidden"), "second sheet; hidden sheet left out");
  const ct = await O.text(F.csv(), "list.csv");
  ok(ct.includes("Smith; Ann\t91.5") && ct.includes('said "hi"'), "csv text");

  // errors
  const code = async (p) => { try { await p; return "ok"; } catch (e) { return e.code; } };
  eq(await code(O.text(Buffer.from("not a zip at all"), "x.docx")), "bad", "a broken docx");
  eq(await code(O.text(Buffer.from([0xD0, 0xCF, 0x11, 0xE0, 1, 2, 3, 4]), "x.docx")), "locked", "a password-protected docx");
  eq(await code(O.text(Buffer.from([0xD0, 0xCF, 0x11, 0xE0, 1, 2, 3, 4]), "x.doc")), "legacy", "an old .doc");
  eq(await code(O.text(F.zip({"a.txt": "hi"}), "x.zip")), "unsupported", "a zip that isn't an office file");
  eq(await code(O.text(F.docx({filler: 1}), "renamed.doc")), "ok", "a .docx renamed .doc still opens");
  // a zip bomb: one part that inflates far past the limit
  const bomb = F.zip({"[Content_Types].xml": "<Types/>", "word/document.xml": "<w:document>" + " ".repeat(60 * 1024 * 1024) + "</w:document>"});
  eq(await code(O.text(bomb, "bomb.docx")), "bad", "a part over the size limit is skipped (no document)");
  console.log(`office: ${n} checks passed`);
})().catch(e => { console.error(e); process.exit(1); });
