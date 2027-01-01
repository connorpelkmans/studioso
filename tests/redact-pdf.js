// A PDF that says the same private words in every place a PDF can: letters, hidden letters, a group, two lines, a picture, a drawing, a
// comment, a link, a form answer, a bookmark, its title, a description, an attachment. For the Redact tests
const L = require("pdf-lib");
const N = L.PDFName.of;
// a small gray or color picture: f(x, y) gives its color
const pixels = (w, h, n, f) => { const b = new Uint8Array(w * h * n); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) [].concat(f(x, y)).forEach((v, k) => { b[(y * w + x) * n + k] = v; }); return b; };
async function make(o){
  o = o || {}; const d = await L.PDFDocument.create(), ctx = d.context, f = await d.embedFont("Helvetica"), fb = await d.embedFont("Times-Bold"), reg = v => ctx.register(v), str = s => L.PDFHexString.fromText(s);
  const p = d.addPage([612, 792]), q = d.addPage([612, 792]), say = (pg, t, x, y, size, font, more) => pg.drawText(t, Object.assign({x, y, size: size || 12, font: font || f}, more));
  // a white page and a gray row behind a line, as Word writes them, and a table's rules
  p.drawRectangle({x: 0, y: 0, width: 612, height: 792, color: L.rgb(1, 1, 1)}); p.drawRectangle({x: 60, y: 694, width: 492, height: 20, color: L.rgb(0.92, 0.92, 0.92)}); p.drawLine({start: {x: 60, y: 694}, end: {x: 552, y: 694}, thickness: 0.7});
  say(p, "Conduct Hearing", 72, 740, 20, fb); say(p, "From: John Smith, 42 Elm Street, Halifax", 72, 700);
  say(p, "Student number 20123456 and email john.smith@example.edu today", 72, 676); say(p, "Phone (902) 555-0147 or 902-555-0199 after five", 72, 656);
  say(p, "It was decided that the appeal made by John", 72, 632); say(p, "Smith would be heard on Monday in room 12.", 72, 617);
  say(p, "Smithson and Johnny are other people.", 72, 598);
  // one word in two fonts and three commands
  say(p, "Jo", 72, 578, 12, f); say(p, "hn Smi", 72 + f.widthOfTextAtSize("Jo", 12), 578, 12, fb); say(p, "th signed it.", 72 + f.widthOfTextAtSize("Jo", 12) + fb.widthOfTextAtSize("hn Smi", 12), 578);
  // hidden words (a scan's), and words on their side
  p.pushOperators(L.PDFOperator.of("BT"), L.PDFOperator.of("Tr", [L.PDFNumber.of(3)])); say(p, "hidden John Smith line", 72, 556); p.pushOperators(L.PDFOperator.of("BT"), L.PDFOperator.of("Tr", [L.PDFNumber.of(0)]), L.PDFOperator.of("ET"));
  say(p, "John Smith upward", 590, 500, 11, f, {rotate: L.degrees(90)});
  // a group in a group, drawn on both pages
  const fd = ctx.obj({F1: f.ref}), inner = reg(ctx.flateStream("BT /F1 12 Tf 0 0 Td (Group for John Smith here) Tj ET", {Type: "XObject", Subtype: "Form", BBox: [0, -5, 300, 20], Resources: {Font: fd}})), outer = reg(ctx.flateStream("q 1 0 0 1 10 0 cm /In Do Q", {Type: "XObject", Subtype: "Form", BBox: [0, -5, 320, 20], Resources: {XObject: {In: inner}}}));
  for (const [pg, y] of [[p, 530], [q, 530]]) { const nm = pg.node.newXObject("Gr", outer); pg.pushOperators(L.pushGraphicsState(), L.concatTransformationMatrix(1, 0, 0, 1, 72, y), L.drawObject(nm), L.popGraphicsState()); }
  // a signature drawn with a curve, in the middle of a page of rules
  p.drawSvgPath("M 0 0 C 10 -30 20 30 30 0 C 40 -30 50 30 60 0 C 70 -30 80 30 110 -6", {x: 330, y: 480, borderColor: L.rgb(0, 0, 0.5), borderWidth: 1.5});
  p.drawSvgPath("M 0 0 C 30 -40 60 -40 90 0 C 60 20 30 20 0 0 Z", {x: 440, y: 480, color: L.rgb(0.6, 0, 0)});
  // pictures: color with see-through parts, one-bit, inside the page's own commands
  const mask = reg(ctx.flateStream(pixels(60, 40, 1, (x, y) => x > 30 && y > 20 ? 0 : 255), {Type: "XObject", Subtype: "Image", Width: 60, Height: 40, ColorSpace: "DeviceGray", BitsPerComponent: 8}));
  const rgb = reg(ctx.flateStream(pixels(60, 40, 3, (x, y) => x < 20 ? [200, 30, 30] : x < 40 ? [30, 200, 30] : [30, 30, 200]), {Type: "XObject", Subtype: "Image", Width: 60, Height: 40, ColorSpace: "DeviceRGB", BitsPerComponent: 8, SMask: mask, Metadata: reg(ctx.flateStream("<x>John Smith camera</x>", {Type: "Metadata"}))}));
  const bit = reg(ctx.flateStream(Uint8Array.from({length: 2 * 16}, (_, i) => i % 4 < 2 ? 0xaa : 0x55), {Type: "XObject", Subtype: "Image", Width: 16, Height: 16, BitsPerComponent: 1, ImageMask: true}));
  for (const [pg, r] of [[p, rgb], [q, rgb]]) { const nm = pg.node.newXObject("Im", r); pg.pushOperators(L.pushGraphicsState(), L.concatTransformationMatrix(180, 0, 0, 120, 72, 330), L.drawObject(nm), L.popGraphicsState()); }
  { const nm = p.node.newXObject("Bt", bit); p.pushOperators(L.pushGraphicsState(), L.setFillingRgbColor(0, 0.4, 0), L.concatTransformationMatrix(80, 0, 0, 80, 280, 330), L.drawObject(nm), L.popGraphicsState()); }
  p.node.addContentStream(reg(ctx.stream("q 80 0 0 80 400 330 cm BI /W 4 /H 4 /BPC 8 /CS /G /F /AHx ID 00FF00FF40804080FF00FF0080408040> EI Q")));
  say(q, "Second page: John Smith again, and nothing else private.", 72, 700);
  // comments, a link, form answers
  const ann = (pg, v) => { const r = reg(ctx.obj(v)); const a = pg.node.lookup(N("Annots")); if (a) a.push(r); else pg.node.set(N("Annots"), ctx.obj([r])); return r; }, ex = 72 + f.widthOfTextAtSize("Student number 20123456 and email ", 12);
  ann(p, {Type: "Annot", Subtype: "Link", Rect: [ex, 672, ex + 145, 688], A: {S: "URI", URI: L.PDFString.of("mailto:john.smith@example.edu")}});
  const note = ann(p, {Type: "Annot", Subtype: "Highlight", Rect: [100, 696, 170, 712], QuadPoints: [104, 712, 170, 712, 104, 697, 170, 697], Contents: str("John Smith said this"), C: [1, 1, 0]}); ann(p, {Type: "Annot", Subtype: "Popup", Rect: [500, 600, 600, 700], Parent: note}); ann(p, {Type: "Annot", Subtype: "Text", Rect: [560, 600, 580, 620], IRT: note, Contents: str("Reply about John Smith")});
  ann(p, {Type: "Annot", Subtype: "Text", Rect: [560, 740, 580, 760], Contents: str("A comment to keep")});
  const form = d.getForm(), who = form.createTextField("Who"); who.setText("John Smith"); who.addToPage(p, {x: 72, y: 280, width: 200, height: 20, font: f}); const keep = form.createTextField("Room"); keep.setText("Twelve"); keep.addToPage(p, {x: 300, y: 280, width: 100, height: 20, font: f});
  // what it says about itself
  d.setTitle("Hearing of John Smith"); d.setAuthor("John Smith"); d.setKeywords(["appeal"]); d.catalog.set(N("Metadata"), reg(ctx.stream("<x:xmpmeta>John Smith</x:xmpmeta>", {Type: "Metadata", Subtype: "XML"}))); p.node.set(N("PieceInfo"), ctx.obj({App: {Private: str("John Smith draft")}}));
  await d.attach(new TextEncoder().encode("John Smith, in a file"), "john.txt", {mimeType: "text/plain"}); d.addJavaScript("go", "var who = 'John Smith';"); p.node.set(N("AA"), ctx.obj({O: {S: "JavaScript", JS: str("app.alert('hi')")}}));
  const top = ctx.nextRef(), b1 = ctx.nextRef(), b2 = ctx.nextRef(); ctx.assign(b1, ctx.obj({Title: str("John Smith\u2019s appeal"), Parent: top, Next: b2, Dest: [p.ref, "Fit"]})); ctx.assign(b2, ctx.obj({Title: str("Second page"), Parent: top, Prev: b1, Dest: [q.ref, "Fit"]})); ctx.assign(top, ctx.obj({Type: "Outlines", First: b1, Last: b2, Count: 2})); d.catalog.set(N("Outlines"), top);
  const root = reg(ctx.obj({Type: "StructTreeRoot"})), fig = reg(ctx.obj({Type: "StructElem", S: "Figure", P: root, Alt: str("Photo of John Smith at school")})); ctx.lookup(root).set(N("K"), ctx.obj([fig])); d.catalog.set(N("StructTreeRoot"), root);
  return d.save({useObjectStreams: false});
}
// everything a PDF holds, unpacked, as one text: what a PDF tool could read in it
function dump(bytes){
  return L.PDFDocument.load(bytes, {updateMetadata: false}).then(d => d.context.enumerateIndirectObjects().map(([, o]) => {
    if (o instanceof L.PDFRawStream) { let b; try { b = L.decodePDFRawStream(o).decode(); } catch (e) { b = o.contents; } return o.dict.toString() + "\n" + Buffer.from(b).toString("latin1"); } return o.toString();
  }).join("\n").replace(/<([0-9A-Fa-f\s]{4,})>/g, (m, h) => { const b = Buffer.from(h.replace(/\s/g, ""), "hex"); return "(" + (b[0] === 0xfe && b[1] === 0xff ? b.slice(2).swap16().toString("utf16le") : b.toString("latin1")) + ")"; }));
}
module.exports = {make, dump, pixels, L};
