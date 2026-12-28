// A Google Doc or Word file linked in Writing Studio (LIVEDOC): the text Writing Studio checks is the document's, tidied the way every
// draft is, and each fix made in the document lands exactly where the same fix lands in the text, in Google Docs (as the Docs API would
// make the batchUpdate) and in Word's XML (keeping the formatting, links and tabs around it). A new line in a fix is a new paragraph.
const assert = require("assert");
const {DOMParser, XMLSerializer} = require("@xmldom/xmldom");
const s = require("../scripts/app-files").source();
let n = 0; const ok = (c, m) => { n++; assert(c, m); };
const between = (a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i); assert(i >= 0 && j > i, "marker " + a); return s.slice(i + a.length, j); };
const CITE = new Function(between("/*CITE-START*/", "/*CITE-END*/") + ";return CITE;")();
const L = new Function(between("/*LIVEDOC-START*/", "/*LIVEDOC-END*/") + ";return LIVEDOC;")();

/* norm: the same tidy text as every draft, and where each character came from */
["Hello  \nworld\n\n\n\nEnd.  ", "\n\n  Title\r\nBody\t \nMore\n", "a", "", "x\n\n\ny\n \n\nz"].forEach(raw => {
  const N = L.norm(raw);
  ok(N.text === CITE.capDraft(raw, 1e9), "norm gives capDraft's text: " + JSON.stringify(raw));
  ok(N.map.length === N.text.length + 1 && [...N.text].every((c, i) => raw[N.map[i]] === c || (c === "\n" && raw[N.map[i]] === "\r")), "and each character's place in the document");
});

/* the same fixes in the text and in the document */
const src = [CITE.clean({id: "a", type: "article-journal", title: "Parks and heat", author: [{family: "Smith", given: "J"}, {family: "Lee", given: "K"}], issued: {"date-parts": [[2021]]}}),
  CITE.clean({id: "b", type: "book", title: "Urban trees", author: [{family: "Ng", given: "M"}], issued: {"date-parts": [[2019]]}})];
const refs = {b: "Ng, M. (2019). Urban trees.", a: "Smith, J., & Lee, K. (2021). Parks and heat."};
const APA = {style: "apa", kind: "author-date", label: "APA", refs};
// a draft with every kind of fix, laid out as a document would be (extra spaces, blank paragraphs)
const PARAS = ["Heat in Cities", "", "Cities are warming fast (Smith & Lee 2021). Ng (2019) says cities must plan.  ", "Parks are cooler (Smith & Lee, 2018).", "", "", "", "Bibliography", "Ng, M. (2019). Urban trees."];
const RAW = PARAS.join("\n");
function rounds(raw, apply){
  // Fix All, as the app does it: check, fix, check again, made in the document each round
  let doc = raw, total = 0;
  for (let r = 0; r < 6; r++) {
    const N = L.norm(doc), res = CITE.check(N.text, src, APA), edits = res.issues.flatMap(x => x.edits || []); if (!edits.length) break;
    const A = CITE.applyEdits(N.text, edits); if (!A.n) break;
    doc = apply(doc, L.toRaw(doc, N, A.plan));
    ok(L.norm(doc).text === A.text, `round ${r + 1}: the document says what the fixed text says`);
    total += A.n;
  }
  return {doc, total};
}
const expect = (() => { let t = CITE.capDraft(RAW); for (let r = 0; r < 6; r++) { const e = CITE.check(t, src, APA).issues.flatMap(x => x.edits || []); if (!e.length) break; t = CITE.applyEdits(t, e).text; } return t; })();
ok(/\(Smith & Lee, 2021\)\. Ng/.test(expect) && /cooler \(Smith & Lee, 2021\)/.test(expect) && /References\nNg, M\. \(2019\)\. Urban trees\.\nSmith, J\., & Lee, K\. \(2021\)/.test(expect), "the fixes themselves: " + JSON.stringify(expect));

/* Google Docs: a document as documents.get gives it, and batchUpdate as the API makes it */
function gDoc(raw, o){
  // paragraphs of runs (split where a word changes style), with a picture (one index, no text) and a table, from index 1
  o = o || {}; let i = 1; const content = [{sectionBreak: {}, endIndex: 1}];
  const paras = raw.split("\n");
  paras.forEach((p, k) => {
    const text = p + "\n", els = [];
    if (o.pic && k === 0) { els.push({startIndex: i, endIndex: i + 1, inlineObjectElement: {inlineObjectId: "x"}}); i += 1; }
    const cut = text.length > 12 ? 9 : text.length;
    [[0, cut], [cut, text.length]].filter(([a, b]) => b > a).forEach(([a, b]) => { els.push({startIndex: i, endIndex: i + b - a, textRun: {content: text.slice(a, b)}}); i += b - a; });
    content.push({paragraph: {elements: els}, startIndex: els[0].startIndex, endIndex: i});
  });
  return {body: {content}, revisionId: "r1"};
}
// the document as one string of its indexes (index 1 is the first character), to make a batchUpdate on
function gBatch(doc, req){
  const chars = [""]; let last = 1;
  doc.body.content.forEach(el => (el.paragraph ? el.paragraph.elements : []).forEach(pe => { if (pe.textRun) for (const c of pe.textRun.content) chars.push(c); else chars.push("\u0001"); last = pe.endIndex; }));
  let arr = chars.slice();
  req.forEach(r => {
    if (r.deleteContentRange) { const {startIndex: a, endIndex: b} = r.deleteContentRange.range; assert(a >= 1 && b <= arr.length - 1 && b > a, "a range in the body, not the last mark: " + a + "-" + b); arr.splice(a, b - a); }
    else { const at = r.insertText.location.index; assert(at >= 1 && at <= arr.length - 1, "an insert inside the body"); arr.splice(at, 0, ...r.insertText.text); }
  });
  const text = arr.slice(1).join(""); assert(text.endsWith("\n"), "the last mark stays");
  return text.replace(/\u0001/g, "");
}
const gApply = pic => (raw, plan) => { const d = gDoc(raw, {pic}), G = L.gText(d); assert(G.raw === raw.replace(/\n$/, ""), "the text read back is the document's"); const req = L.gRequests(G, plan); assert(req, "requests for every fix"); return gBatch(d, req).replace(/\n$/, ""); };
{
  const d = gDoc(RAW, {pic: true}), G = L.gText(d);
  ok(G.raw === RAW, "Google: the text of the document (a picture adds no text)");
  const r = rounds(RAW, gApply(true));
  ok(L.norm(r.doc).text === expect && r.total >= 4, `Google: Fix All made in the document gives the fixed draft (${r.total} fixes)`);
  ok(/^Heat in Cities\n\nCities are warming fast \(Smith & Lee, 2021\)\. Ng \(2019\) says cities must plan\. {2}\n/.test(r.doc), "and what wasn't fixed (the spaces, the blank paragraph) stays as it was");
  // a table: its cells are paragraphs too
  const tb = {body: {content: [{sectionBreak: {}, endIndex: 1}, {table: {tableRows: [{tableCells: [{content: [{paragraph: {elements: [{startIndex: 3, endIndex: 7, textRun: {content: "Cell\n"}}]}}]}]}]}}, {paragraph: {elements: [{startIndex: 9, endIndex: 13, textRun: {content: "End\n"}}]}}]}};
  const T = L.gText(tb); ok(T.raw === "Cell\nEnd", "a table's text is read");
  const q = L.gRequests(T, [{at: 5, len: 3, from: "End", to: "Fin"}]);
  ok(JSON.stringify(q) === JSON.stringify([{deleteContentRange: {range: {startIndex: 9, endIndex: 12}}}, {insertText: {location: {index: 9}, text: "Fin"}}]), "and fixed at the document's own indexes: " + JSON.stringify(q));
  ok(L.gRequests(T, [{at: 50, len: 0, from: "", to: "x"}]) === null, "a place that isn't in the document makes no requests");
  const sb = L.gText({body: {content: [{paragraph: {elements: [{startIndex: 1, endIndex: 12, textRun: {content: "a\u000bline\nnext"}}]}}]}});
  ok(sb.raw === "a\nline\nnext", "a line break in a paragraph reads as a new line");
}

/* Word: document.xml, with styled runs, a link, a tab and a table */
const NS = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"';
const run = (t, b) => `<w:r>${b ? "<w:rPr><w:b/></w:rPr>" : ""}<w:t xml:space="preserve">${t.replace(/&/g, "&amp;").replace(/</g, "&lt;")}</w:t></w:r>`;
function wXml(paras){
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document ${NS}><w:body>${paras.map((p, k) => {
    const pPr = /^Bibliography|^References/.test(p) ? '<w:pPr><w:pStyle w:val="Heading1"/></w:pPr>' : k > 7 ? '<w:pPr><w:ind w:left="720" w:hanging="720"/></w:pPr>' : "";
    // split each paragraph into runs: the first word bold, then the rest in two runs (and a link around a citation)
    if (!p) return `<w:p>${pPr}</w:p>`;
    const sp = p.indexOf(" ") > 0 ? p.indexOf(" ") : p.length, rest = p.slice(sp), mid = Math.floor(rest.length / 2);
    const link = rest.slice(0, mid).includes("(Smith") ? `<w:hyperlink r:id="rId9">${run(rest.slice(0, mid))}</w:hyperlink>` : run(rest.slice(0, mid));
    return `<w:p>${pPr}${run(p.slice(0, sp), true)}${rest ? link + run(rest.slice(mid)) : ""}</w:p>`;
  }).join("")}<w:tbl><w:tr><w:tc><w:p><w:r><w:t>Cell</w:t></w:r><w:r><w:tab/><w:t>two</w:t></w:r></w:p></w:tc></w:tr></w:tbl><w:sectPr/></w:body></w:document>`;
}
const parse = x => new DOMParser().parseFromString(x, "text/xml");
{
  const doc = parse(wXml(PARAS)), I = L.wIndex(doc);
  ok(I.raw === RAW + "\nCell\ttwo", "Word: the text of every paragraph, the table's too, with its tab: " + JSON.stringify(I.raw.slice(-30)));
  let dom = doc;
  const r = rounds(I.raw, (raw, plan) => { L.wApply(dom, plan); dom = parse(new XMLSerializer().serializeToString(dom)); return L.wIndex(dom).raw; });
  ok(L.norm(r.doc).text === expect + "\nCell\ttwo", `Word: Fix All made in the file gives the fixed draft (${r.total} fixes)`);
  const xml = new XMLSerializer().serializeToString(dom);
  ok(/<w:hyperlink r:id="rId9">/.test(xml) && /<w:b\/><\/w:rPr><w:t xml:space="preserve">Cities<\/w:t>/.test(xml), "the link and the bold first word are still there");
  ok(/<w:tab\/><w:t>two<\/w:t>/.test(xml) || /<w:tab\/><w:t xml:space="preserve">two<\/w:t>/.test(xml), "and the table's tab");
  const ps = Array.from(dom.getElementsByTagNameNS(L.W, "p")).map(p => ({t: Array.from(p.getElementsByTagNameNS(L.W, "t")).map(t => t.textContent).join(""), x: new XMLSerializer().serializeToString(p)}));
  const head = ps.find(p => p.t === "References"), smith = ps.find(p => /^Smith, J\., & Lee/.test(p.t));
  ok(head && /Heading1/.test(head.x), "the heading renamed keeps its heading style");
  ok(smith && /w:hanging="720"/.test(smith.x), "a new entry is its own paragraph, with the list's hanging indent");
  ok(!ps.some(p => /\n/.test(p.t)), "no new line is left inside a paragraph's text");
}
{
  // edits across paragraphs (a list put in order), at the very start and the very end, and in an empty document
  const d = parse(wXml(["B entry", "A entry", "Last one"])), I = L.wIndex(d);
  L.wApply(d, [{at: I.raw.length, len: 0, from: "", to: "\nAdded at end"}, {at: 0, len: 15, from: "B entry\nA entry", to: "A entry\nB entry"}, {at: 0, len: 0, from: "", to: "Title\n"}]);
  ok(L.wIndex(d).raw === "Title\nA entry\nB entry\nLast one\nCell\ttwo\nAdded at end", "Word: a reorder across paragraphs, and new paragraphs at the start and end: " + JSON.stringify(L.wIndex(d).raw));
  const e = parse(`<w:document ${NS}><w:body><w:p/></w:body></w:document>`);
  L.wApply(e, [{at: 0, len: 0, from: "", to: "References\nNg, M. (2019)."}]);
  ok(L.wIndex(e).raw === "References\nNg, M. (2019).", "an empty document gets the text, in paragraphs");
  const t = parse(`<w:document ${NS}><w:body><w:p><w:r><w:t>One</w:t><w:tab/><w:t>Two</w:t></w:r></w:p></w:body></w:document>`);
  L.wApply(t, [{at: 3, len: 1, from: "\t", to: " "}]);
  ok(L.wIndex(t).raw === "One Two", "a tab replaced by a space");
}
/* how the document looks: a Google Doc's named styles and runs, a Word file's styles, defaults and runs */
{
  const g = {namedStyles: {styles: [{namedStyleType: "NORMAL_TEXT", textStyle: {weightedFontFamily: {fontFamily: "Times New Roman"}, fontSize: {magnitude: 12, unit: "PT"}}, paragraphStyle: {lineSpacing: 200}}, {namedStyleType: "TITLE", textStyle: {fontSize: {magnitude: 26, unit: "PT"}}, paragraphStyle: {alignment: "CENTER"}}]},
    body: {content: [{sectionBreak: {}, endIndex: 1}, {paragraph: {paragraphStyle: {namedStyleType: "TITLE"}, elements: [{startIndex: 1, endIndex: 7, textRun: {content: "Title\n"}}]}},
      {paragraph: {paragraphStyle: {namedStyleType: "NORMAL_TEXT", indentFirstLine: {magnitude: 36, unit: "PT"}}, elements: [{startIndex: 7, endIndex: 12, textRun: {content: "Body ", textStyle: {}}}, {startIndex: 12, endIndex: 17, textRun: {content: "bold\n", textStyle: {bold: true, italic: true}}}]}}]}};
  const G = L.gLayout(g);
  ok(G.base.font === "Times New Roman" && G.base.size === 12, "Google: the document's own font and size");
  ok(G.paras[0].kind === "title" && G.paras[0].align === "center" && G.paras[0].runs[0].size === 26 && G.paras[0].at === 0, "a Title paragraph: centred, its named style's size");
  ok(G.paras[1].first === 48 && G.paras[1].line === 2 && G.paras[1].at === 6 && G.paras[1].runs[1].b && G.paras[1].runs[1].i && !G.paras[1].runs[0].b && G.paras[1].runs[1].at === 11, "a body paragraph: first-line indent (36pt = 48px), double spacing, a bold italic run where it is");
  const sty = parse(`<w:styles ${NS}><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Calibri"/><w:sz w:val="22"/></w:rPr></w:rPrDefault></w:docDefaults><w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="heading 1"/><w:pPr><w:spacing w:before="240"/></w:pPr><w:rPr><w:b/><w:sz w:val="32"/></w:rPr></w:style></w:styles>`);
  const d = parse(`<w:document ${NS}><w:body><w:p><w:pPr><w:pStyle w:val="Heading1"/><w:jc w:val="center"/></w:pPr><w:r><w:t>Head</w:t></w:r></w:p><w:p><w:pPr><w:ind w:left="720" w:hanging="720"/><w:spacing w:line="480" w:lineRule="auto"/></w:pPr><w:r><w:rPr><w:i/></w:rPr><w:t>Ref</w:t></w:r><w:r><w:t> entry</w:t></w:r></w:p></w:body></w:document>`);
  const X = L.wLayout(d, sty);
  ok(X.base.font === "Calibri" && X.base.size === 11, "Word: the document's default font and size");
  ok(X.paras[0].kind === "h1" && X.paras[0].align === "center" && X.paras[0].runs[0].b && X.paras[0].runs[0].size === 16 && X.paras[0].above === 16, "a Heading 1: its style's bold, size and space above, centred");
  ok(X.paras[1].hang === 48 && X.paras[1].left === 48 && X.paras[1].line === 2 && X.paras[1].at === 5 && X.paras[1].runs[0].i && !X.paras[1].runs[1].i, "a hanging indent, double spacing, an italic run then a plain one");
}
/* formatting through a fix: a list put in order, an entry rewritten and the same undone keep their italics and links */
{
  const I = {italic: true}, D = {link: {url: "https://doi.org/10.1/x"}, underline: true};
  // each entry as [text, look] parts
  const ENTRIES = [[["Ng, M. (2019). ", {}], ["Cities That Burn", I], [". Oxford Press.", {}]], [["Adams, B. (2020). ", {}], ["Cool roofs", I], [". Yale Press. ", {}], ["https://doi.org/10.1/x", D]], [["Best, C. (2018). Shade. ", {}], ["Trees", I], [", ", {}], ["12", I], ["(3), 4.", {}]]];
  const listOf = es => [[["Heat is rising.", {}]], [["References", {bold: true}]]].concat(es), textOf = ps => ps.map(p => p.map(x => x[0]).join("")).join("\n"), looks = ps => ps.map(p => p.map(x => `${JSON.stringify(x[1])}${x[0]}`).join("|")).join("\n");
  const start = listOf(ENTRIES), raw = textOf(start), at = raw.indexOf("Ng, M."), sorted = listOf([ENTRIES[1], ENTRIES[2], ENTRIES[0]]), to = textOf([ENTRIES[1], ENTRIES[2], ENTRIES[0]]);
  const reorder = {at, len: raw.length - at, from: raw.slice(at), to};
  // the entry for Ng rewritten in the style (Best's and Adams's stay)
  const was = textOf([ENTRIES[0]]), now = "Ng, M. (2019). Cities that burn and cool. Oxford University Press.", rewrite = {at, len: was.length, from: was, to: now};
  const fixed = listOf([[["Ng, M. (2019). ", {}], ["Cities that burn and cool", I], [". Oxford University Press.", {}]], ENTRIES[1], ENTRIES[2]]);
  const back = e => ({at: e.at, len: e.to.length, from: e.to, to: e.from}), merged = ps => ps.map(p => p.reduce((o, x) => { const l = o[o.length - 1]; if (l && JSON.stringify(l[1]) === JSON.stringify(x[1])) l[0] += x[0]; else if (x[0]) o.push([x[0], x[1]]); return o; }, []));
  // Google: new text looks like the text before it, as the Docs API does it; updateTextStyle sets the fields it names
  const gStyled = ps => { let i = 1; return {body: {content: [{sectionBreak: {}, endIndex: 1}].concat(ps.map(p => ({paragraph: {elements: p.map(([t, st], k) => { const c = t + (k === p.length - 1 ? "\n" : ""); const el = {startIndex: i, endIndex: i + c.length, textRun: {content: c, textStyle: st}}; i += c.length; return el; })}})))}}; };
  const gMake = (ps, plan) => {
    const d = gStyled(ps), req = L.gRequests(L.gText(d), plan), arr = [null]; d.body.content.forEach(el => (el.paragraph ? el.paragraph.elements : []).forEach(pe => { for (const c of pe.textRun.content) arr.push([c, pe.textRun.textStyle]); }));
    req.forEach(r => {
      if (r.deleteContentRange) { const {startIndex: a, endIndex: b} = r.deleteContentRange.range; assert(b <= arr.length - 1, "not the last mark"); arr.splice(a, b - a); }
      else if (r.insertText) { const k = r.insertText.location.index, st = (arr[k - 1] || [0, {}])[1]; arr.splice(k, 0, ...[...r.insertText.text].map(c => [c, st])); }
      else { const {range: {startIndex: a, endIndex: b}, textStyle, fields} = r.updateTextStyle; assert(b > a && b <= arr.length - 1, "a look for text that's there"); for (let k = a; k < b; k++) { const st = Object.assign({}, arr[k][1]); fields.split(",").forEach(f => { delete st[f]; if (textStyle[f] != null) st[f] = textStyle[f]; }); arr[k] = [arr[k][0], st]; } }
    });
    const out = [[]]; arr.slice(1, -1).forEach(([c, st]) => { if (c === "\n") { out.push([]); return; } const p = out[out.length - 1], l = p[p.length - 1], o = {}; Object.keys(st).sort().forEach(k => { o[k] = st[k]; }); if (l && JSON.stringify(l[1]) === JSON.stringify(o)) l[0] += c; else p.push([c, o]); });
    return out;
  };
  const same = (a, b, m) => ok(looks(merged(a)) === looks(merged(b)), m + ":\n" + looks(merged(a)) + "\n--\n" + looks(merged(b)));
  same(gMake(start, [reorder]), sorted, "Google: a list put in order keeps each title's italics and each link");
  same(gMake(sorted, [back(reorder)]), start, "and Undo puts it back the same");
  same(gMake(start, [rewrite]), fixed, "Google: a rewritten entry keeps its title in italics");
  same(gMake(fixed, [back(rewrite)]), start, "and Undo does too");
  // Word: the same, in the file
  const wDoc = ps => parse(`<w:document ${NS}><w:body>${ps.map(p => `<w:p>${p.map(([t, st]) => st.link ? `<w:hyperlink r:id="rId7"><w:r><w:rPr><w:u w:val="single"/></w:rPr><w:t xml:space="preserve">${t}</w:t></w:r></w:hyperlink>` : `<w:r>${st.italic ? "<w:rPr><w:i/></w:rPr>" : st.bold ? "<w:rPr><w:b/></w:rPr>" : ""}<w:t xml:space="preserve">${t}</w:t></w:r>`).join("")}</w:p>`).join("")}<w:sectPr/></w:body></w:document>`);
  const wRead = d => Array.from(d.getElementsByTagNameNS(L.W, "p")).map(p => Array.from(p.getElementsByTagNameNS(L.W, "t")).map(t => { const r = t.parentNode, has = k => r.getElementsByTagNameNS(L.W, k).length > 0; return [t.textContent, r.parentNode.localName === "hyperlink" ? D : has("i") ? I : has("b") ? {bold: true} : {}]; }));
  const wMake = (ps, plan) => { const d = wDoc(ps); L.wApply(d, plan); return wRead(d); };
  same(wMake(start, [reorder]), sorted, "Word: a list put in order keeps each title's italics and each link");
  same(wMake(sorted, [back(reorder)]), start, "and Undo puts it back the same");
  same(wMake(start, [rewrite]), fixed, "Word: a rewritten entry keeps its title in italics");
  same(wMake(fixed, [back(rewrite)]), start, "and Undo does too");
  // a list inside one field (made by a citation manager) can't have its paragraphs moved: the words are still put in order, and the field stays whole
  const fld = parse(`<w:document ${NS}><w:body><w:p><w:r><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:instrText>ADDIN BIBL</w:instrText></w:r><w:r><w:fldChar w:fldCharType="separate"/></w:r><w:r><w:t>Ng, M.</w:t></w:r></w:p><w:p><w:r><w:t>Adams, B.</w:t></w:r><w:r><w:fldChar w:fldCharType="end"/></w:r></w:p></w:body></w:document>`);
  L.wApply(fld, [{at: 0, len: 16, from: "Ng, M.\nAdams, B.", to: "Adams, B.\nNg, M."}]);
  const kinds = Array.from(fld.getElementsByTagNameNS(L.W, "fldChar")).map(x => x.getAttributeNS(L.W, "fldCharType")).join();
  ok(L.wIndex(fld).raw === "Adams, B.\nNg, M." && kinds === "begin,separate,end", "Word: a list in a citation manager's field stays in it: " + kinds);
  // small: only what differs, and all of it when little is shared
  ok(JSON.stringify(L.small({at: 5, len: 9, from: "(Ng 2018)", to: "(Ng, 2019)"})) === JSON.stringify([{at: 9, len: 4, from: "2018", to: "2019"}, {at: 8, len: 0, from: "", to: ","}]) && L.small({at: 0, len: 3, from: "abc", to: "xyz"}).length === 1, "a fix changes only the words that differ: " + JSON.stringify(L.small({at: 5, len: 9, from: "(Ng 2018)", to: "(Ng, 2019)"})));
}
console.log(`livedoc: ${n} checks passed`);
