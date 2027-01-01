/* ===== module: 99-pdf-tools.js ===== */
/* Studyboard Pro: PDF tools in Files: Convert (PDF to Word or pictures; Word, PowerPoint or pictures to PDF) and PDF Batch
   (the same change to many PDFs at once). Also the groundwork for group review (off: see GROUP-REVIEW.md). */
var SBPDFT = null;
// PDF Batch is hidden for now (its code stays; set to true to show the button in Files again)
const PDT_BATCH = false;
/*PDFTOOLS-START*/
// Word: paragraphs, headings, lists, tables and pictures to a .docx's document.xml body. A paragraph's places are in points:
// ind (how far in it starts), first (its first line, more or less than that), before (the gap above it), line (its line spacing, 1 to 3)
const pdtX = s => String(s).replace(/[&<>"]/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[c])).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "");
const pdtTw = pt => Math.round(pt * 20);   // points to Word's twentieths
// (a run: t its words, b bold, i italic, plain not bold though its style is, f "c" a typewriter font, font another Word font, c color,
// u underlined, st crossed out, hl the color behind it, href where it links to, rel that link's id in the file, va "sup" or "sub")
const PDT_RUN = ["b", "i", "plain", "f", "font", "ls", "c", "u", "st", "hl", "href", "va"], pdtSame = (a, b) => PDT_RUN.every(k => (a[k] || "") === (b[k] || ""));
const PDT_HL = {ffff00: "yellow", "00ff00": "green", "00ffff": "cyan", ff00ff: "magenta"};
function pdtRunXml(r, sz){
  const fn = r.font || (r.f === "c" ? "Courier New" : ""), pr = `${fn ? `<w:rFonts w:ascii="${fn}" w:hAnsi="${fn}" w:cs="${fn}"/>` : ""}${r.b ? "<w:b/>" : r.plain ? '<w:b w:val="0"/>' : ""}${r.i ? "<w:i/>" : ""}${r.st ? "<w:strike/>" : ""}${r.c ? `<w:color w:val="${r.c.toUpperCase()}"/>` : ""}${r.ls ? `<w:spacing w:val="${Math.round(r.ls * 20)}"/>` : ""}${r.w ? `<w:w w:val="${r.w}"/>` : ""}${sz ? `<w:sz w:val="${Math.round(sz * 2)}"/><w:szCs w:val="${Math.round(sz * 2)}"/>` : ""}${r.hl && PDT_HL[r.hl] ? `<w:highlight w:val="${PDT_HL[r.hl]}"/>` : ""}${r.u ? '<w:u w:val="single"/>' : ""}${r.hl && !PDT_HL[r.hl] ? `<w:shd w:val="clear" w:color="auto" w:fill="${r.hl.toUpperCase()}"/>` : ""}${r.va ? `<w:vertAlign w:val="${r.va === "sub" ? "subscript" : "superscript"}"/>` : ""}`;
  return `<w:r>${pr ? `<w:rPr>${pr}</w:rPr>` : ""}${String(r.t).split("\t").map(t => t ? `<w:t xml:space="preserve">${pdtX(t)}</w:t>` : "").join("<w:tab/>")}</w:r>`;
}
// (runs with the same link are one link)
function pdtRunsXml(runs, sz){ let out = "", open = ""; runs.forEach(r => { const id = r.rel || ""; if (id !== open) { if (open) out += "</w:hyperlink>"; if (id) out += `<w:hyperlink r:id="${id}">`; open = id; } out += pdtRunXml(r, sz); }); return out + (open ? "</w:hyperlink>" : ""); }
// sect: the last paragraph before the page's layout changes (one column to two) says how the part up to it is laid out
function pdtParaXml(b, base, sect, pics, fresh){
  const lead = b.first || 0, sp = b.before != null || b.after != null || b.line ? `<w:spacing${b.before != null ? ` w:before="${pdtTw(b.before)}"` : ""}${b.after != null ? ` w:after="${pdtTw(b.after)}"` : ""}${b.line ? ` w:line="${Math.round(b.line * 240)}" w:lineRule="auto"` : ""}/>` : "";
  const ind = b.ind || lead || b.boxR ? `<w:ind w:left="${pdtTw(b.ind || 0)}"${b.boxR ? ` w:right="${pdtTw(b.boxR)}"` : ""}${lead > 0 ? ` w:firstLine="${pdtTw(lead)}"` : lead < 0 ? ` w:hanging="${pdtTw(-lead)}"` : ""}/>` : "";
  const ppr = `${b.style ? `<w:pStyle w:val="${b.style}"/>` : ""}${fresh ? "<w:pageBreakBefore/>" : ""}${b.num ? `<w:numPr><w:ilvl w:val="0"/><w:numId w:val="${b.num}"/></w:numPr>` : ""}${b.box ? `<w:pBdr>${[["top", "t"], ["left", "l"], ["bottom", "b"], ["right", "r"]].map(([k, v]) => `<w:${k} w:val="single" w:sz="4" w:space="${b.box[v]}" w:color="${b.sh.toUpperCase()}"/>`).join("")}</w:pBdr>` : ""}${b.sh ? `<w:shd w:val="clear" w:color="auto" w:fill="${b.sh.toUpperCase()}"/>` : ""}${b.tabs ? `<w:tabs>${b.tabs.map(t => `<w:tab w:val="${t.al || "left"}"${t.dots ? ' w:leader="dot"' : ""} w:pos="${pdtTw(t.x)}"/>`).join("")}</w:tabs>` : ""}${sp}${ind}${b.al ? `<w:jc w:val="${b.al}"/>` : ""}${sect || ""}`;
  return `<w:p>${ppr ? `<w:pPr>${ppr}</w:pPr>` : ""}${pics || ""}${pdtRunsXml(b.runs || [{t: b.t}], b.fs && base && Math.abs(b.fs - base) > 0.4 ? b.fs : 0)}</w:p>`;
}
// a table: cols the columns' widths, tall the rows' heights, cells [{r, c, rs, cs, paras: [{runs, al, fs}], fill, va, no: [sides without a
// line], up: room above its words}], line {w, c}. Cells that go on over several rows or columns stay one cell
function pdtCellsXml(b, base){
  const nc = b.cols.length, nr = b.tall.length, at = (i, j) => b.cells.find(q => i >= q.r && i < q.r + q.rs && j >= q.c && j < q.c + q.cs), ln = b.line || {w: 0.5, c: "808080"}, edge = k => `<w:${k} w:val="single" w:sz="${Math.max(2, Math.min(48, Math.round(ln.w * 8)))}" w:space="0" w:color="${(ln.c || "000000").toUpperCase()}"/>`, SIDES = ["top", "left", "bottom", "right"];
  const whole = b.cells.every(q => !(q.no || []).length), leads = b.cells.map(q => q.lead).filter(v => v != null).sort((x, y) => x - y), pad = Math.round(Math.max(1, Math.min(12, leads.length ? leads[leads.length >> 1] : 4)) * 20);
  const rows = Array.from({length: nr}, (_, i) => {
    let tcs = ""; for (let j = 0; j < nc;) {
      const q = at(i, j) || {r: i, c: j, rs: 1, cs: 1, paras: [], no: []}, w = b.cols.slice(q.c, q.c + q.cs).reduce((s, v) => s + pdtTw(v), 0), no = q.no || [], first = q.r === i;
      const ps = first && q.paras.length ? q.paras.map((p, k) => pdtParaXml(Object.assign({line: 1, before: k || q.va ? 0 : Math.min(14, q.up > 1.5 ? q.up : 0)}, p), base)).join("") : `<w:p><w:pPr><w:spacing w:before="0" w:line="240" w:lineRule="auto"/></w:pPr></w:p>`;
      tcs += `<w:tc><w:tcPr><w:tcW w:w="${w}" w:type="dxa"/>${q.cs > 1 ? `<w:gridSpan w:val="${q.cs}"/>` : ""}${q.rs > 1 ? `<w:vMerge${first ? ' w:val="restart"' : ""}/>` : ""}${whole ? "" : `<w:tcBorders>${SIDES.filter(k => !no.includes(k)).map(edge).join("")}</w:tcBorders>`}${q.fill ? `<w:shd w:val="clear" w:color="auto" w:fill="${q.fill.toUpperCase()}"/>` : ""}${q.va ? `<w:vAlign w:val="${q.va}"/>` : ""}</w:tcPr>${ps}</w:tc>`; j = q.c + q.cs;
    }
    return `<w:tr><w:trPr><w:trHeight w:val="${pdtTw(b.tall[i])}" w:hRule="atLeast"/>${i === 0 && b.head ? "<w:tblHeader/>" : ""}</w:trPr>${tcs}</w:tr>`;
  }).join("");
  return `<w:tbl><w:tblPr><w:tblW w:w="${b.cols.reduce((s, w) => s + pdtTw(w), 0)}" w:type="dxa"/>${b.al === "center" ? '<w:jc w:val="center"/>' : Math.abs(b.ind || 0) > 1 ? `<w:tblInd w:w="${pdtTw(b.ind)}" w:type="dxa"/>` : ""}${whole ? `<w:tblBorders>${SIDES.concat("insideH", "insideV").map(edge).join("")}</w:tblBorders>` : ""}<w:tblLayout w:type="fixed"/><w:tblCellMar><w:left w:w="${pad}" w:type="dxa"/><w:right w:w="${pad}" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>${b.cols.map(w => `<w:gridCol w:w="${pdtTw(w)}"/>`).join("")}</w:tblGrid>${rows}</w:tbl>`;
}
// a picture in a line of text, or (float: where it is from its paragraph's corner, dx and dy) beside it with the text going around
function pdtPicXml(b, id){
  const cx = Math.round(b.w * 12700), cy = Math.round(b.h * 12700), A = "http://schemas.openxmlformats.org/drawingml/2006/", fl = b.dx != null, e = v => Math.round(v * 12700);
  const g = `<wp:docPr id="${id}" name="Picture ${id}"/><a:graphic xmlns:a="${A}main"><a:graphicData uri="${A}picture"><pic:pic xmlns:pic="${A}picture"><pic:nvPicPr><pic:cNvPr id="${id}" name="Picture ${id}"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" r:embed="${b.rel}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic>`;
  if (!fl) return `<w:r><w:drawing><wp:inline xmlns:wp="${A}wordprocessingDrawing" distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${cx}" cy="${cy}"/>${g}</wp:inline></w:drawing></w:r>`;
  return `<w:r><w:drawing><wp:anchor xmlns:wp="${A}wordprocessingDrawing" distT="0" distB="${e(4)}" distL="${e(b.side === "right" ? 9 : 0)}" distR="${e(b.side === "right" ? 0 : 9)}" simplePos="0" relativeHeight="${id}" behindDoc="0" locked="0" layoutInCell="1" allowOverlap="1"><wp:simplePos x="0" y="0"/><wp:positionH relativeFrom="column"><wp:posOffset>${e(Math.max(0, b.dx))}</wp:posOffset></wp:positionH><wp:positionV relativeFrom="paragraph"><wp:posOffset>${e(b.dy)}</wp:posOffset></wp:positionV><wp:extent cx="${cx}" cy="${cy}"/><wp:wrapSquare wrapText="bothSides"/>${g}</wp:anchor></w:drawing></w:r>`;
}
function pdtDocxBody(blocks, base, sectOf){
  let ids = 0; const draw = b => pdtPicXml(b, ++ids);
  const pic = b => `<w:p><w:pPr><w:spacing w:before="${b.before != null ? pdtTw(b.before) : 120}" w:after="${b.before != null ? pdtTw(b.after || 0) : 120}" w:line="240" w:lineRule="auto"/>${b.ind > 6 && !b.al ? `<w:ind w:left="${pdtTw(b.ind)}"/>` : ""}${b.al ? `<w:jc w:val="${b.al}"/>` : ""}</w:pPr>${[b].concat((b.more || []).filter(q => q.rel)).map((q, k) => (k ? `<w:r><w:t xml:space="preserve">${" ".repeat(Math.max(1, Math.min(60, Math.round(((b.gaps || [])[k - 1] || 6) / ((base || 11) * 0.27)))))}</w:t></w:r>` : "") + draw(q)).join("")}</w:p>`;
  const table = b => {
    const n = b.cols.length, edge = ["top", "left", "bottom", "right", "insideH", "insideV"].map(k => `<w:${k} w:val="single" w:sz="4" w:space="0" w:color="808080"/>`).join("");
    return `<w:tbl><w:tblPr><w:tblW w:w="${b.cols.reduce((s, w) => s + pdtTw(w), 0)}" w:type="dxa"/>${b.bare ? "" : `<w:tblBorders>${edge}</w:tblBorders>`}<w:tblCellMar><w:left w:w="80" w:type="dxa"/><w:right w:w="80" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>${b.cols.map(w => `<w:gridCol w:w="${pdtTw(w)}"/>`).join("")}</w:tblGrid>${b.rows.map(r => `<w:tr>${Array.from({length: n}, (_, k) => `<w:tc><w:tcPr><w:tcW w:w="${pdtTw(b.cols[k])}" w:type="dxa"/></w:tcPr>${pdtParaXml({runs: r[k] && r[k].length ? r[k] : [{t: ""}], line: 1, fs: b.fs, al: b.als && b.als[k] || ""}, base)}</w:tc>`).join("")}</w:tr>`).join("")}</w:tbl><w:p><w:pPr><w:spacing w:before="0" w:line="200" w:lineRule="exact"/></w:pPr></w:p>`;
  };
  const thin = (sect, h) => `<w:p><w:pPr><w:spacing w:before="0" w:after="0" w:line="${h > 1 ? pdtTw(h) : 20}" w:lineRule="exact"/>${sect || ""}</w:pPr></w:p>`, isPara = b => b && !b.sect && !b.cells && !b.rows && !b.rule && !(b.pic && !b.rel);
  const rule = b => `<w:p><w:pPr><w:pBdr><w:bottom w:val="single" w:sz="${Math.max(2, Math.min(96, Math.round(b.rule.w * 8)))}" w:space="1" w:color="${(b.rule.c || "000000").toUpperCase()}"/></w:pBdr><w:spacing w:before="${pdtTw(b.before || 0)}" w:after="0" w:line="40" w:lineRule="exact"/>${b.ind > 1 || b.right > 1 ? `<w:ind w:left="${pdtTw(b.ind || 0)}" w:right="${pdtTw(b.right || 0)}"/>` : ""}</w:pPr></w:p>`;
  // (a new page is asked for by the paragraph that starts it: a line of its own for that could itself run over, onto a blank page;
  // two tables with nothing between them would be one, and a part with its own layout ends with a paragraph)
  let out = "", sect = null;
  blocks.forEach((b, k) => {
    const nx = blocks[k + 1], ends = nx && nx.sect && sectOf ? sectOf(sect) : "";
    if (b.sect) { sect = b.sect; return; }
    if (b.pageBreak) out += ends || !isPara(nx) ? `<w:p><w:pPr><w:spacing w:before="0" w:after="0" w:line="20" w:lineRule="exact"/></w:pPr><w:r><w:br w:type="page"/></w:r></w:p>${ends ? thin(ends) : ""}` : ""; else if (b.cells) out += pdtCellsXml(b, base) + (isPara(nx) ? "" : thin(ends, b.space)); else if (b.rows) out += table(b) + (ends ? thin(ends) : "");
    else if (b.rule) out += rule(b) + (ends ? thin(ends) : ""); else if (b.pic) out += (b.rel ? pic(b) : "") + (ends ? thin(ends) : ""); else out += pdtParaXml(b, base, ends, (b.float || []).filter(q => q.rel).map(draw).join(""), (blocks[k - 1] || {}).pageBreak);
  });
  return out;
}

/* A PDF's words as a document. A PDF only says where each piece of text goes, so everything else is worked out from the places:
   lines, columns, paragraphs (from gaps, indents and lines that stop early), headings (bigger type), lists, tables, and the header
   and page number that repeat on every page.
   pages: arrays of pieces {str, x, y, w, fs, b, i, f}, in points, y up the page as it's read; an array may also carry W and H (the
   page's size), pics ([{x, y, w, h, …}], y its bottom), and what pdwPage (99-pdf-word.js) read from its drawing: put (tables, pictures
   and rules between the paragraphs, {x0, x1, y0, y1, …}) and bands (colored panels). A piece's w (how wide it is) may be missing */
const PDT_DOT = /^[\u2022\u25cf\u25cb\u25e6\u25aa\u25a0\u25a1\u25b8\u25ba\u2023\u2043\u2219\u00b7\uf0b7\uf0a7\uf0d8\uf0a8\uf076\uf0fc\u27a2\u2713]/;
const PDT_NUM = /^\(?(\d{1,3}|[a-z]|[ivx]{1,5})[.)]$/;
const pdtMode = (list, step) => { const m = new Map(); list.forEach(v => { const k = Math.round(v / step) * step; m.set(k, (m.get(k) || 0) + 1); }); let best = null, n = 0; [...m].sort((a, b) => a[0] - b[0]).forEach(([k, c]) => { if (c > n) { n = c; best = k; } }); return best; };
// one line: as high on the page, give or take a small part of the bigger piece's size (the 2 of CO2 sits lower, a footnote's number
// higher, and both are smaller)
const pdtNear = (l, it) => { const big = Math.max(l.fs, it.fs); return Math.abs(l.y - it.y) < big * (Math.min(l.fs, it.fs) < big * 0.8 ? 0.45 : 0.35); };
// a space between two pieces only where there's a gap between them (a bold word before a comma has none)
const pdtGapped = (a, b) => !(a.w > 0) || b.x - (a.x + a.w) > Math.min(a.fs, b.fs) * 0.12;
// pieces to rows from the top, each cut into parts where there's a wide gap (columns, a table's cells, a list's number)
function pdtRows(its){
  const rows = [], add = (r, it) => { r.items.push(it); if (it.fs > r.fs) { r.fs = it.fs; r.y = it.y; } };
  its.slice().sort((a, b) => b.fs - a.fs || b.y - a.y).forEach(it => { let r = null, d = 1e9; for (const q of rows) if (pdtNear(q, it) && Math.abs(q.y - it.y) < d) { r = q; d = Math.abs(q.y - it.y); } if (r) add(r, it); else rows.push({y: it.y, fs: it.fs, items: [it]}); });
  rows.sort((a, b) => b.y - a.y);
  rows.forEach(r => {
    r.items.sort((a, b) => a.x - b.x); r.segs = []; let s = null, end = 0;
    r.items.forEach(it => { if (!s || (s.wide && it.x - end > Math.max(r.fs, 6) * 1.3)) { s = {y: r.y, fs: r.fs, items: [], x0: it.x, wide: true}; r.segs.push(s); } s.items.push(it); end = Math.max(end, it.x + (it.w || 0)); s.x1 = end; s.wide = it.w > 0; });
  });
  return rows;
}
// where a page's text is split into two columns (the middle of the gap between them), or null
function pdtGutter(rows, x0, x1){
  const W = x1 - x0, segs = rows.flatMap(r => r.segs); if (W < 220 || segs.length < 10) return null;
  let best = null;
  for (let x = x0 + W * 0.2; x <= x1 - W * 0.2; x += 2) {
    const L = segs.filter(s => s.x1 <= x + 1), R = segs.filter(s => s.x0 >= x - 1), C = segs.length - L.length - R.length;
    if (L.length < 5 || R.length < 5 || C > (L.length + R.length) * 0.8) continue;
    const both = rows.filter(r => r.segs.some(s => s.x1 <= x + 1) && r.segs.some(s => s.x0 >= x - 1) && !r.segs.some(s => s.x1 > x + 1 && s.x0 < x - 1)).length;
    // two columns of text fill their columns; a table's cells or a form's labels don't
    const full = S => { const a = Math.min(...S.map(s => s.x0)), b = Math.max(...S.map(s => s.x1)); return S.filter(s => s.x1 - s.x0 > (b - a) * 0.6).length >= S.length * 0.5 && b - a > W * 0.18; };
    if (both < 4 || !full(L) || !full(R)) continue;
    const sc = C * 100 - (Math.min(...R.map(s => s.x0)) - Math.max(...L.map(s => s.x1)));
    if (!best || sc < best.sc) best = {sc, x: (Math.max(...L.map(s => s.x1)) + Math.min(...R.map(s => s.x0))) / 2};
  }
  return best ? best.x : null;
}
// a page's rows in reading order: [{rows, x0, x1}], one for each stretch of full-width text and each column
function pdtRegions(rows, x0, x1, deep){
  if (!rows.length) return [];
  const gx = deep > 2 ? null : pdtGutter(rows, x0, x1); if (gx == null) return [{rows, x0, x1, col: deep > 0}];
  const out = []; let wide = [], L = [], R = [];
  // (a row's height and size are its own column's: the other column may have a heading there)
  const part = (r, segs) => { if (r.put) return r; const items = segs.flatMap(s => s.items), top = items.reduce((a, b) => b.fs > a.fs ? b : a); segs.forEach(s => { s.y = top.y; s.fs = top.fs; }); return {y: top.y, fs: top.fs, items, segs}; };
  // (set: the columns that go together, left to right)
  const cols = () => { if (L.length || R.length) { const both = pdtRegions(L, x0, gx, deep + 1).concat(pdtRegions(R, gx, x1, deep + 1)), set = {regs: both}; both.forEach(g => { g.set = set; }); out.push(...both); } L = []; R = []; };
  const full = () => { if (wide.length) out.push({rows: wide, x0, x1, col: deep > 0}); wide = []; };
  rows.forEach((r, k) => {
    const a = r.segs.filter(s => s.x1 <= gx + 1), b = r.segs.filter(s => s.x0 >= gx - 1), prev = wide[wide.length - 1];
    // (a full-width paragraph's last line may stop before the gap: it stays with the lines above it)
    const tail = prev && !prev.put && !r.put && !L.length && !R.length && a.length && !b.length && Math.abs(prev.fs - r.fs) < 0.6 && prev.y - r.y < (wide.length > 1 ? (wide[wide.length - 2].y - prev.y) * 1.2 : r.fs * 1.4) && !(rows[k + 1] && rows[k + 1].segs.some(s => s.x0 >= gx - 1) && rows[k + 1].segs.some(s => s.x1 <= gx + 1) && r.y - rows[k + 1].y < r.fs * 1.4);
    if (a.length + b.length < r.segs.length || tail) { cols(); wide.push(r); return; }
    full(); if (a.length) L.push(part(r, a)); if (b.length) R.push(part(r, b));
  });
  cols(); full();
  return out;
}
// The header and footer: a line at the very top or bottom that's the same on most pages, apart from its page number. Its pieces are
// taken out of the pages; returns {head, foot}: [{t, al}] with {PAGE} and {PAGES} where the numbers go, and start (the first page's number)
function pdtRunning(pages){
  const out = {head: null, foot: null, start: 1}; if (pages.length < 2) return out;
  const found = new Map();
  pages.forEach((its, pi) => {
    const H = its.H || 792, rows = pdtRows(its.filter(it => it.y > H * 0.89 || it.y < H * 0.11));
    [["head", rows.filter(r => r.y > H * 0.89).slice(0, 2)], ["foot", rows.filter(r => r.y < H * 0.11).slice(-2)]].forEach(([band, rs]) => rs.forEach(r => {
      const t = r.segs.map(pdtSegText).join(" | "), key = band + "/" + t.replace(/\d+/g, "#").toLowerCase() + "/" + Math.round((band === "head" ? H - r.y : r.y) / 4);
      if (!found.has(key)) found.set(key, {band, at: []}); found.get(key).at.push({pi, r, t});
    }));
  });
  const real = [...found.values()].filter(f => { const n = new Set(f.at.map(a => a.pi)).size; return n >= 2 && n >= pages.length * 0.4; });
  real.forEach(f => {
    const gone = new Set(f.at.flatMap(a => a.r.items)); f.at.forEach(a => { const p = pages[a.pi], k = p.filter(it => !gone.has(it)); p.splice(0, p.length, ...k); });
    if (out[f.band]) return;   // (one line of each is kept)
    const nums = f.at.map(a => (a.t.match(/\d+/g) || []).map(Number)), a0 = f.at[0]; let at = -1;
    nums[0].forEach((v, k) => { if (at < 0 && f.at.every((a, i) => nums[i][k] - a.pi === v - a0.pi)) at = k; });
    if (at >= 0) out.start = nums[0][at] - a0.pi;
    let k = -1; const W = pages[a0.pi].W || 612;
    out[f.band] = a0.r.segs.map(s => ({t: pdtSegText(s).replace(/\d+/g, v => { k++; return k === at ? "{PAGE}" : /\bof\b|\//.test(a0.t) && Number(v) === pages.length + out.start - 1 ? "{PAGES}" : v; }), al: Math.abs((s.x0 + s.x1) / 2 - W / 2) < 20 ? "center" : s.x0 > W * 0.5 ? "right" : "left", fs: Math.round(s.fs * 2) / 2})); out[f.band + "Y"] = [a0.r.y + a0.r.fs * 0.9, a0.r.y - a0.r.fs * 0.25, pages[a0.pi].H || 792];
  });
  return out;
}
// how wide the first word of a piece is, from how wide its letters usually are (a W takes three times the room of an i)
const pdtWide = s => { let n = 0; for (const c of s) n += /[ .,;:'’‘|!iljI]/.test(c) ? 0.55 : /[ftr()\-"“”]/.test(c) ? 0.72 : /[mwMW]/.test(c) ? 1.65 : /[A-Z]/.test(c) ? 1.35 : 1; return n; };
const pdtFix = s => String(s).replace(/[\uf0b7\uf0a7\uf0d8\uf0a8\uf076\uf0fc]/g, "•").replace(/[ \u00a0]+/g, " ");
const pdtMid2 = v => { const s = v.slice().sort((a, b) => a - b); return s.length ? s[s.length >> 1] : 0; };
// a part's words, styled: neighbours that look alike are one run
function pdtSegRuns(s){
  const out = []; let prev = null;
  s.items.forEach(it => {
    const dy = it.y - s.y, va = it.fs < s.fs * 0.8 ? (dy > s.fs * 0.12 ? "sup" : dy < -s.fs * 0.04 ? "sub" : "") : "", last = out[out.length - 1];
    const sp = prev && pdtGapped(prev, it) && !/\s$/.test(prev.str) && !/^\s/.test(it.str) ? " " : "", r = {t: it.str}; if (it.b) r.b = true; if (it.i) r.i = true; if (it.f === "c") r.f = "c"; if (va) r.va = va;
    ["font", "ls", "c", "u", "st", "hl", "href"].forEach(k => { if (it[k]) r[k] = it[k]; });
    // (the space between plain words and underlined or linked ones is plain)
    const lined = q => q.u || q.st || q.hl || q.href;
    if (last && pdtSame(last, r)) last.t += sp + r.t; else if (!sp || !last || !lined(r)) { r.t = sp + r.t; if (sp && last && !lined(last) && lined(r)) { last.t += " "; r.t = it.str; } out.push(r); } else { if (lined(last)) out.push({t: " "}); else last.t += " "; out.push(r); }
    prev = it;
  });
  return pdtTrimRuns(out);
}
function pdtTrimRuns(runs){ const rs = runs.map(r => Object.assign({}, r, {t: pdtFix(r.t)})); rs.forEach((r, k) => { if ((!k || /\s$/.test(rs[k - 1].t)) && /^ /.test(r.t)) r.t = r.t.replace(/^ +/, ""); }); while (rs.length && !rs[rs.length - 1].t.trim()) rs.pop(); if (rs.length) rs[rs.length - 1].t = rs[rs.length - 1].t.replace(/\s+$/, ""); return rs.filter(r => r.t); }
const pdtSegText = s => pdtSegRuns(s).map(r => r.t).join("").trim();
// (a plain space between two lines that look alike is part of them)
function pdtAddRuns(a, b){ b.forEach(r => { const l = a[a.length - 1], m = a[a.length - 2]; if (l && pdtSame(l, r)) l.t += r.t; else if (m && l.t === " " && pdtSame(l, {}) && pdtSame(m, r)) { m.t += " " + r.t; a.pop(); } else a.push(Object.assign({}, r)); }); return a; }
const pdtText = runs => runs.map(r => r.t).join("");

// a list item's number: what it counts to and how it's written ("iv)" is {v: 4, kind: "lowerRoman", fmt: "%1)"}). i is a letter after
// h, and one in roman numerals otherwise
function pdtNumOf(t, before){
  const m = /^(\(?)(\d{1,3}|[a-z]|[A-Z]|[ivx]{2,5})([.)])$/.exec(t); if (!m) return null;
  const fmt = m[1] + "%1" + m[3], s = m[2]; if (/^\d/.test(s)) return {v: Number(s), kind: "decimal", fmt};
  const roman = () => { const V = {i: 1, v: 5, x: 10}; let n = 0; for (let k = 0; k < s.length; k++) n += (V[s[k + 1]] || 0) > V[s[k]] ? -V[s[k]] : V[s[k]]; return {v: n, kind: "lowerRoman", fmt}; };
  if (s.length > 1 || (/[ivx]/.test(s) && before && before.kind === "lowerRoman") || (s === "i" && !(before && before.kind === "lowerLetter" && before.v === 8))) return roman();
  return {v: s.toLowerCase().charCodeAt(0) - 96, kind: /[A-Z]/.test(s) ? "upperLetter" : "lowerLetter", fmt};
}
// The Word font for a PDF's font, how tall its lines are for its size (k), and how much of that is above the line the letters stand on (up)
function pdtFontOf(name, fam){
  const n = String(name || "").replace(/^[A-Z]{6}\+/, "");
  for (const [re, w, k, up] of [[/calibri|carlito/i, "Calibri", 1.22, 0.952], [/aptos/i, "Aptos", 1.27, 0.97], [/cambria|caladea/i, "Cambria", 1.17, 0.95], [/georgia|gelasio/i, "Georgia", 1.14, 0.917], [/garamond/i, "Garamond", 1.13, 0.862], [/verdana/i, "Verdana", 1.22, 1.005], [/courier|cousine|liberation ?mono/i, "Courier New", 1.13, 0.833], [/arial|helvetica|liberation ?sans|arimo|nimbus ?san/i, "Arial", 1.15, 0.905], [/times|liberation ?serif|tinos|nimbus ?rom/i, "Times New Roman", 1.15, 0.891]]) if (re.test(n)) return {name: w, k, up, sure: true};
  return fam === "c" ? {name: "Courier New", k: 1.13, up: 0.833} : fam === "h" ? {name: "Arial", k: 1.15, up: 0.905} : {name: "Times New Roman", k: 1.15, up: 0.891};
}

// One region's rows as lines, with a table wherever rows line up in columns
function pdtTableAt(rows, i, fs0){
  const cells = r => r.segs.filter((s, k) => !(k === 0 && r.mark)), first = cells(rows[i]); if (first.length < 2 || rows[i].mark || rows[i].dots) return null;
  const cols = first.map(s => ({x0: s.x0, x1: s.x1, n: [s]})), out = [first.map((s, k) => ({k, s}))]; let j = i + 1, pitch = 0;
  const place = r => { const got = []; for (const s of cells(r)) { const hit = cols.map((c, k) => s.x0 < c.x1 + 1 && s.x1 > c.x0 - 1 ? k : -1).filter(k => k >= 0); if (hit.length !== 1 || got.some(g => g.k === hit[0])) return null; got.push({k: hit[0], s}); } return got; };
  for (; j < rows.length; j++) {
    const r = rows[j], gap = rows[j - 1].y - r.y, fs = Math.max(r.fs, rows[j - 1].fs); if (r.mark || r.dots || gap > fs * 4.5 || gap <= 0) break;
    const got = place(r); if (!got) break;
    const more = got.length < cols.length && gap < fs * 1.45 && (!pitch || gap < pitch * 0.9) && (got[0].k > 0 || pitch > 0);
    if (more) { got.forEach(g => { const c = out[out.length - 1].find(x => x.k === g.k); if (c) c.more = (c.more || []).concat(g.s); else out[out.length - 1].push(g); }); }
    else if (got.length < 2) break;
    else { out.push(got); if (!pitch || gap < pitch) pitch = gap; }
    got.forEach(g => { const c = cols[g.k]; c.x0 = Math.min(c.x0, g.s.x0); c.x1 = Math.max(c.x1, g.s.x1); c.n.push(g.s); });
  }
  if (out.length < (cols.length > 2 ? 2 : 3)) return null;
  // each column's cells start, end or sit in the middle at the same place
  const even = c => ["x0", "x1", "m"].some(k => { const v = c.n.map(s => k === "m" ? (s.x0 + s.x1) / 2 : s[k]).sort((a, b) => a - b), md = v[v.length >> 1]; return v.filter(q => Math.abs(q - md) < fs0 * 0.7).length >= v.length * 0.7; });
  if (!cols.every(even)) return null;
  return {rows: out, cols, end: j};
}
// A line or a logo in the header or footer, the same on most pages: taken out of them, and kept once for the header (run.headRule, run.headPic)
function pdtRepeats(pages, run){
  if (pages.length < 2) return; const found = [];
  pages.forEach((its, pi) => its.put.forEach(q => { const band = q.cells ? "" : q.y0 > its.H * 0.84 ? "head" : q.y1 < its.H * 0.14 ? "foot" : ""; if (!band) return; const c = v => Math.abs(v) < 3, up = band === "head" ? its.H : 0, f = found.find(f => f.band === band && !f.q.pic === !q.pic && c(f.q.y1 - f.up - q.y1 + up) && c(f.q.y0 - f.up - q.y0 + up) && (c(f.q.x0 - q.x0) || c(f.W - f.q.x1 - its.W + q.x1)) && (c(f.q.x1 - q.x1) || c(f.W - f.q.x1 - its.W + q.x1))); if (f) f.at.push({pi, q}); else found.push({band, q, up, W: its.W, at: [{pi, q}]}); }));
  found.forEach(f => { const n = new Set(f.at.map(a => a.pi)).size; if (n < 2 || n < pages.length * 0.4) return; f.at.forEach(a => { pages[a.pi].put = pages[a.pi].put.filter(q => q !== a.q); }); const k = f.band + (f.q.pic ? "Pic" : "Rule"), its = pages[f.at[0].pi], mid = (f.q.x0 + f.q.x1) / 2; if (!run[k]) run[k] = f.q.pic ? Object.assign({}, f.q, {al: Math.abs(mid - its.W / 2) < 20 ? "center" : mid > its.W / 2 ? "right" : ""}) : f.q.rule; });
}
function pdtParagraphs(pages, info){
  pages = pages.map(p => {
    const its = p.filter(it => it.str && it.str.trim()).map(it => Object.assign({}, it)); its.W = p.W || 612; its.H = p.H || 792; its.read = !!p.put; its.bands = p.bands || [];
    its.put = (p.put || []).concat((p.pics || []).map(q => Object.assign({}, q, {pic: true, x0: q.x, x1: q.x + q.w, y0: q.y, y1: q.y + q.h})));
    its.forEach(it => { if (it.fn && !/symbol|dingbat|^(?:[A-Z]{6}\+)?(?:wingding|webding|cm(?:mi|sy|ex))|math/i.test(it.fn)) it.font = pdtFontOf(it.fn, it.f).name; if (it.c && /^[0-3].[0-3].[0-3].$/.test(it.c) && Math.max(...[0, 2, 4].map(k => parseInt(it.c.slice(k, k + 2), 16))) < 0x38) delete it.c; });   // (black, or close to it, is what words are anyway)
    return its;
  });
  const run = pdtRunning(pages); pdtRepeats(pages, run);
  const all = pages.flat(), chars = [], seen = {t: 0, h: 0, c: 0}; all.forEach(it => { for (let k = 0; k < it.str.length; k++) chars.push(it.fs); if (it.f) seen[it.f] += it.str.length; });
  const mid = pdtMode(chars, 0.5) || 11, known = all.some(it => it.w > 0), W0 = pages.length ? pages[0].W : 612;
  const words = new Set(all.flatMap(it => it.str.toLowerCase().match(/[a-zà-ÿ]+(?:-[a-zà-ÿ]+)*/g) || []));
  // (a table, picture or rule is a row of its own, at its top edge)
  const page = pages.map(its => {
    const text = pdtRows(its), rows = text.concat(its.put.map(q => ({y: q.y1, fs: -1, items: [], put: q, segs: [{y: q.y1, fs: -1, x0: q.x0, x1: q.x1, items: []}]}))).sort((a, b) => b.y - a.y), from = text.length ? text : rows;
    const regs = pdtRegions(rows, Math.min(...from.map(r => r.segs[0].x0)), Math.max(...from.flatMap(r => r.segs.map(s => s.x1))), 0); regs.forEach(g => { g.bands = its.bands; g.read = its.read; }); return {its, regs};
  });
  // real columns: side by side, each to the right of the one before (and a page whose text stays in the first column goes on with them)
  const ofText = g => g.rows.filter(r => !r.put), spanOf = g => { const t = ofText(g).length ? ofText(g) : g.rows; return [Math.min(...t.map(r => r.segs[0].x0)), Math.max(...t.map(r => r.segs[r.segs.length - 1].x1))]; }; let lastSet = null;
  page.forEach(p => p.regs.forEach(g => {
    if (g.set) { const st = g.set; if (st.n == null) { const sp = st.regs.map(spanOf); st.n = sp.every((q, k) => !k || sp[k - 1][1] <= q[0] + 1) ? sp.length : 1; st.gap = st.n > 1 ? Math.max(8, Math.min(60, pdtMid2(sp.slice(1).map((q, k) => q[0] - sp[k][1])))) : 0; st.sp = sp; st.step = st.n > 1 ? pdtMid2(sp.slice(1).map((q, k) => q[0] - sp[k][0])) : 0; } lastSet = st; return; }
    if (!lastSet || lastSet.n < 2 || ofText(g).length < 2) return; const [a, z] = spanOf(g), q = lastSet.sp[0]; if (a > q[0] - 3 && z < q[1] + 3) { g.col = true; g.x0 = q[0]; g.x1 = q[1]; g.set = {n: lastSet.n, gap: lastSet.gap, step: lastSet.step, sp: lastSet.sp, regs: [g]}; }
  }));
  // the text's own left and right edges: shared by the pages (of one size), for the lines that run across them
  const edgesOf = some => {
  const wide = some.flatMap(p => { const c = p.regs.filter(g => g.col), a = Math.min(...c.map(g => g.x0)) + 1, z = Math.max(...c.map(g => g.x1)) - 1; return p.regs.filter(g => !g.col || g.x0 < a || g.x1 > z).flatMap(g => ofText(g).map(r => ({a: !g.col || g.x0 < a ? r.segs[0].x0 : null, z: !g.col || g.x1 > z ? r.segs[r.segs.length - 1].x1 : null}))); }), lefts = wide.map(r => r.a).filter(v => v != null), ends = wide.map(r => r.z).filter(v => v != null);
  const edge = (xs, lo) => { const c = xs.slice().sort((a, b) => lo ? a - b : b - a); const v = c.find(v => c.filter(q => Math.abs(q - v) < 2).length >= Math.min(2, c.length)); return v == null ? c[0] : v; };
  const W1 = some[0] ? some[0].its.W : W0, docL = lefts.length ? edge(lefts, true) : 72, far = ends.length ? Math.max(...ends) : W1 - 72;
  const docR = ends.filter(v => far - v < mid * 3).length >= Math.max(3, ends.length * 0.25) ? far : Math.max(far, docL < W1 * 0.3 ? W1 - docL : far);
  // (out: where the text may go in Word. The longest line rarely fills the page, and Word may need a hair more for it)
  return {docL, docR, out: W1 - docR >= docL - 1 && W1 - docR - docL < mid * 1.6 ? W1 - docL : docR + 1.5};
  };
  const sizes = []; page.forEach(p => { const z = sizes.find(q => Math.abs(q.W - p.its.W) < 8 && Math.abs(q.H - p.its.H) < 8) || (sizes.push({W: p.its.W, H: p.its.H, of: []}), sizes[sizes.length - 1]); z.of.push(p); p.size = z; }); sizes.forEach(z => Object.assign(z, edgesOf(z.of)));
  let {docL, docR} = sizes[0] || {docL: 72, docR: W0 - 72};
  const gaps = []; page.forEach(p => p.regs.forEach(g => g.rows.forEach((r, k) => { const q = g.rows[k - 1]; if (q && q.fs > 0 && r.fs > 0 && Math.abs(q.fs - mid) < 0.8 && Math.abs(r.fs - mid) < 0.8 && q.y - r.y > mid * 0.8 && q.y - r.y < mid * 3.2) gaps.push(q.y - r.y); })));
  const pitch0 = pdtMode(gaps, 0.5) || mid * 1.2, nums = [], just = {y: 0, n: 0}, blocks = [], low = Math.min(...page.flatMap(p => p.its.map(it => it.y).concat(p.its.put.map(q => q.y0))), 1e9);

  let refs = false;   // in a list of sources (Works Cited, References): each entry's first line is at the margin, the rest go in
  function regionBlocks(g, H){
    const out = [], rows = ofText(g), some = rows.length ? rows : g.rows, L = g.col ? Math.min(...some.map(r => r.segs[0].x0)) : Math.min(docL, ...rows.map(r => r.segs[0].x0).filter((v, k, a) => a.filter(q => Math.abs(q - v) < 2).length > 1)), R0 = g.col ? Math.max(...some.map(r => r.segs[r.segs.length - 1].x1)) : docR;
    // tables, pictures and rules wait for their turn: above the row they come before, or after the paragraph they're beside
    // a picture with lines of text beside it stays beside them: the text goes around it
    const aside = new Map(); g.rows.forEach(r => {
      const q = r.put; if (!q || !q.pic) return; const by = rows.filter(t => t.y + t.fs * 0.3 > q.y0 && t.y + t.fs * 0.3 < q.y1); if (by.length < 2) return;
      const right = by.every(t => t.segs[0].x0 > q.x1 - 3), left = by.every(t => t.segs[t.segs.length - 1].x1 < q.x0 + 3); if (!right && !left) return; aside.set(q, by[0]);
      const sh = right ? Math.min(...by.map(t => t.segs[0].x0)) - L : 0; by.forEach(t => { t.sh = sh; t.edge = right ? R0 - sh : q.x0 - 6; if (sh) t.segs.forEach(z => { z.x0 -= sh; z.x1 -= sh; z.items = z.items.map(it => Object.assign({}, it, {x: it.x - sh})); }); });
    });
    const puts = g.rows.filter(r => r.put && !aside.has(r.put)).map(r => ({q: r.put, before: g.rows.slice(g.rows.indexOf(r)).find(x => !x.put) || null})), held = []; let under = null;
    // (how far apart two lines are with no room added: what's under the first one's letters, and the height of the second)
    const need = (a, b) => Math.abs(a - b) < 0.6 ? pitch0 * Math.max(a, b) / mid : a * 0.22 + (b > mid * 1.25 ? b * 1.17 : pitch0 * b / mid) - b * 0.22;
    const room = (v, most) => Math.max(0, Math.min(most || 40, Math.round(v * 2) / 2));
    function place(q, above, by){
      const c = (q.x0 + q.x1) / 2, mid2 = Math.abs((q.x0 - L) - (R0 - q.x1)) < (q.cells ? 6 : 30) && q.x0 - L > 8, gap = above != null ? room(above - q.y1, by && 200) : null, l = out[out.length - 1];
      if (q.pic && l && l.pic && l.q && (q.x0 >= l.q.x1 - 2 || q.x1 <= l.q.x0 + 2) && Math.min(q.y1, l.q.y1) - Math.max(q.y0, l.q.y0) > Math.min(q.y1 - q.y0, l.q.y1 - l.q.y0) * 0.5) { const all2 = l.all.concat(q).sort((a, b) => a.x0 - b.x0); Object.assign(l, {all: all2, more: all2.slice(1), gaps: all2.slice(1).map((q, k) => q.x0 - all2[k].x1), w: all2[0].w, h: all2[0].h, data: all2[0].data, type: all2[0].type, q: {x0: all2[0].x0, x1: all2[all2.length - 1].x1, y0: Math.min(l.q.y0, q.y0), y1: Math.max(l.q.y1, q.y1)}}); l.al = Math.abs((l.q.x0 - L) - (R0 - l.q.x1)) < 30 ? "center" : ""; l.ind = l.al ? 0 : Math.max(0, l.q.x0 - L); under = Math.min(under, q.y0); return; }
      const b = Object.assign({t: "", y: q.y1, fs: mid}, q, {q}); if (q.pic) b.all = [q]; delete b.x0; delete b.x1; delete b.y0; delete b.y1;
      if (q.rule) { b.ind = room(q.x0 - L); b.right = room(R0 - q.x1); b.before = gap; } else if (q.pic) { b.al = mid2 || Math.abs((c - L) - (R0 - c)) < 30 ? "center" : ""; if (!b.al && q.x0 - L > 8) b.ind = q.x0 - L; if (gap != null) { b.before = gap; b.after = 0; } }
      else { b.t = q.cells.map(x => x.paras.map(p => pdtText(p.runs)).join(" ")).join(" | "); if (mid2) b.al = "center"; else b.ind = Math.max(-20, q.x0 - L); if (gap > 1 && l) { if (l.cells || l.rows) l.space = gap; else l.after = gap; } }
      out.push(b); under = q.y0;
    }
    rows.forEach(r => {
      const s0 = r.segs[0], one = s0.items[0], alone = r.segs.length > 1 && s0.items.length === 1, t0 = one.str.trim(), t = pdtSegText(s0), nx = r.segs[1];
      // a list's bullet or number: apart from its words, or at the front of them
      if (alone && (PDT_DOT.test(t0) && t0.length === 1 || /^[-–—*o]$/.test(t0) || PDT_NUM.test(t0) || /^[A-Z][.)]$/.test(t0)) && nx.x0 - s0.x1 < r.fs * 5) r.mark = {t: pdtFix(t0), sure: true, x: s0.x0, tx: nx.x0};
      else { const m = /^(\S+)\s+(?=\S)/.exec(t), k = m && m[1]; if (k && (PDT_DOT.test(k) && k.length === 1 || /^[-–*]$/.test(k) || PDT_NUM.test(k))) { const nxt = s0.items[1] && pdtFix(t0) === k ? s0.items[1].x : null, cw = one.w > 0 ? one.w / one.str.length : r.fs * 0.5; r.mark = {t: k, sure: PDT_DOT.test(k) || (nxt != null && nxt - (one.x + one.w) > r.fs * 0.5), x: s0.x0, tx: nxt != null ? nxt : s0.x0 + cw * m[0].length, inl: true}; } }
      r.dots = r.segs.length > 1 && /[.\u2026_·]{3,}\s*$|^[.\u2026·\s]{4,}$/.test(r.segs.slice(0, -1).map(pdtSegText).join(" ")) && /^[\divxlc]+$/i.test(pdtSegText(r.segs[r.segs.length - 1]));
      r.x = s0.x0; r.x1 = r.segs[r.segs.length - 1].x1; r.t = r.segs.map(pdtSegText).join(" ");
      const wd = r.mark ? null : /^\S+/.exec(one.str.trimStart()); r.word = wd && one.w > 0 ? one.w * Math.min(1, pdtWide(wd[0]) / pdtWide(one.str)) : 0;
    });
    // lines wrapped around a picture end early together: their own right edge
    for (let i = 0; i < rows.length;) {
      let j = i + 1; while (j < rows.length && rows[j - 1].y - rows[j].y < Math.max(rows[j].fs, rows[j - 1].fs) / mid * pitch0 * 1.3 && Math.abs(rows[j].fs - rows[i].fs) < 0.6) j++;
      const own = Math.max(...rows.slice(i, j).map(r => r.x1)); let tight = 0; for (let k = i; k < j - 1; k++) if (own - rows[k].x1 < rows[k + 1].word + mid * 0.3) tight++;
      const R = known && j - i >= 4 && own < R0 - mid * 2 && own - L > (R0 - L) * 0.45 && tight >= (j - i - 1) * 0.85 ? own : R0; for (let k = i; k < j; k++) rows[k].R = rows[k].edge != null ? rows[k].edge : R; i = j;
    }
    const mids = r => { const a = r.x - L, z = r.R - r.x1; return Math.abs(a - z) < Math.max(5, r.fs * 0.6) && a > r.fs * 1.6 || r.fs > mid * 1.25 && a > 6 && Math.abs(a - z) < 2.5; };
    // room left at the end of a line: a line where the next word would have fit is the end of its paragraph
    // (where paragraphs start with an indent, one without it needs more than that)
    const dent = rows.filter((r, k) => rows[k + 1] && r.x - L > r.fs * 0.8 && r.x - L < 60 && Math.abs(rows[k + 1].x - L) < 2 && !r.mark).length > 1;
    // (nor is a long line that stops mid-sentence, before a small letter)
    const midway = (q, r) => /^[a-zà-ÿ(]/.test(r.t) && !/[.!?:;]["”’)]?$/.test(q.t) && q.x1 - q.x > (q.R - L) * 0.55;
    const short = (q, r) => q.x1 > q.x && r.word > 0 && !midway(q, r) && (mids(q) && mids(r) ? (q.R - L) - (q.x1 - q.x) : q.R - q.x1) > r.word + q.fs * (dent && Math.abs(r.x - L) < 2 && Math.abs(q.x - L) < 2 ? 3 : 0.55);
    let cur = null, prev = null; const stack = [];
    const close = () => { if (cur) finish(cur); cur = null; held.splice(0).forEach(q => place(q, null)); };
    function finish(c){
      const ls = c.lines, n = ls.length, f = ls[0], fs = c.fs, r2 = ls[1];
      const plainW = f.R - L, centred = known && ls.every(mids), right = known && !centred && ls.every(r => r.R - r.x1 < Math.max(2, r.fs * 0.4) && r.x - L > plainW * 0.3);
      const b = {t: "", runs: c.runs, y: f.y, last: ls[n - 1], fs}; if (c.gap != null) b.before = c.gap;
      for (const [q, r] of aside) if (ls.includes(r)) (b.float = b.float || []).push(Object.assign({}, q, {dx: q.x0 - L, dy: f.y + fs * 0.95 - q.y1, side: r.segs[0].x0 + (r.sh || 0) > q.x1 - 3 ? "left" : "right"}));
      if (c.band) { const q = c.band, pad = v => Math.max(1, Math.min(31, Math.round(v))); b.sh = q.c; b.box = {t: pad(q.y1 - f.y - fs * 0.95), b: pad(ls[n - 1].y - fs * 0.25 - q.y0), l: pad(Math.min(...ls.map(r => r.x)) - q.x0), r: 4}; b.boxR = Math.max(0, R0 - q.x1) + 4; }
      if (c.mark) { b.list = c.mark.kind; b.lvl = c.mark.lvl; b.mark = c.mark.t; b.ind = Math.max(0, c.mark.tx - L); b.first = -Math.min(b.ind, Math.max(0, c.mark.tx - c.mark.x)); b.num = c.mark.num; }
      else if (centred) b.al = "center"; else if (right) b.al = "right";
      else if (known) { const rest = n > 1 ? Math.min(...ls.slice(1).map(r => r.x)) : f.x - L > fs * 0.8 && f.x - L < 60 && !g.tight && !c.tabs ? L : f.x, ind = Math.max(0, rest - L), lead = f.x - rest; if (ind > 1.5) b.ind = ind; if (Math.abs(lead) > 1.5) b.first = Math.max(-(b.ind || 0), lead); }
      if (known && !centred && !right && n > 2) { const e = ls.slice(0, -1).map(r => r.x1); if (!c.mark) just.n++; if (ls.slice(0, -1).every(r => Math.abs(r.R - r.x1) < 1.2) || Math.max(...e) - Math.min(...e) < (n > 3 ? 1 : 0.4)) { if (!c.mark) just.y++; b.just = true; } }
      if (n > 1 && !c.mark) { const pt = (f.y - ls[n - 1].y) / (n - 1); b.pt = pt; }
      b.t = (c.mark && c.mark.num ? c.mark.t + " " : "") + pdtText(b.runs).replace(/\t/g, " ");
      const bold = known && b.runs.every(r => r.b || !r.t.trim()), wc = b.t.split(/\s+/).length;
      if (c.big) { b.style = fs > mid * 1.7 ? "Heading1" : "Heading2"; b.runs = pdtAddRuns([], b.runs.map(r => { const o = Object.assign({}, r); delete o.b; return o; })); }
      else if (bold && !c.mark && !c.tabs && n < 3 && wc <= 14 && !/[.,;:]$/.test(b.t)) b.style = fs > mid * 1.08 ? "Heading2" : "Heading3";
      if (b.style && known && !bold) b.runs.forEach(r => { r.plain = true; });
      if (c.tabs) b.tabs = c.tabs;
      if (/^(works cited|references|bibliography|works consulted|sources)$/i.test(b.t.trim())) refs = true; else if (b.style) refs = false;
      else if (refs && known && n === 1 && !b.al && !b.ind && !c.mark && !c.tabs) { b.ind = 36; b.first = -36; }
      if (!c.big && fs < mid * 0.92 && f.y < H * 0.35 && (/^\s*[\d*†‡]/.test(b.t))) b.note = true;
      // (a floating picture is placed from the top of its paragraph: the room above goes after the one before)
      const l = out[out.length - 1]; if (b.float && b.before > 0 && l && !l.cells && !l.rows && !l.rule) { l.after = (l.after || 0) + b.before; b.before = 0; }
      out.push(b);
    }
    for (let i = 0; i < rows.length; i++) {
      const r = rows[i]; for (const w of puts) if (w.before === r) { if (cur && r.y > w.q.y0 + r.fs * 0.3) held.push(w.q); else { close(); place(w.q, prev ? prev.y - prev.fs * 0.25 : under, prev && prev.edge != null); prev = null; } }
      const gap = prev ? prev.y - r.y : 0, want = pitch0 * Math.max(prev ? prev.fs : 0, r.fs) / mid, extra = prev && gap > 0 ? room(gap - need(prev.fs, r.fs), prev.edge != null && r.edge == null && 200) : under != null && !prev ? room(under - r.y - r.fs * 0.95) : null, band = g.bands && g.bands.find(b => r.x + Math.min(20, (r.x1 - r.x) / 2) > b.x0 && r.x + Math.min(20, (r.x1 - r.x) / 2) < b.x1 && r.y + r.fs * 0.3 > b.y0 && r.y + r.fs * 0.3 < b.y1);
      const tb = known && pdtTableAt(rows, i, mid);
      if (tb) {
        close(); const xs = tb.cols.map(c => c.x0), end = Math.max(R0, ...tb.cols.map(c => c.x1)), from = Math.min(L, xs[0]);
        out.push({t: tb.rows.map(tr => tr.map(c => [c.s].concat(c.more || []).map(pdtSegText).join(" ")).join(" | ")).join(" / "), cols: tb.cols.map((c, k) => { const a = k ? (tb.cols[k - 1].x1 + c.x0) / 2 : from, z = k < tb.cols.length - 1 ? (c.x1 + tb.cols[k + 1].x0) / 2 : end; return Math.max(24, z - a); }), y: r.y, fs: r.fs, last: rows[tb.end - 1], before: extra, bare: !!g.read,
          // (numbers that end at the same place are set to the right, and words in the middle stay there)
          als: tb.cols.map(c => { const even = k => { const v = c.n.map(k); return Math.max(...v) - Math.min(...v) < 2; }; return c.n.length < 3 || even(s => s.x0) ? "" : even(s => s.x1) ? "right" : even(s => (s.x0 + s.x1) / 2) ? "center" : ""; }),
          rows: tb.rows.map(tr => { const cs = []; tr.forEach(c => { const rs = pdtSegRuns(c.s); (c.more || []).forEach(m => pdtAddRuns(rs, [{t: " "}].concat(pdtSegRuns(m)))); cs[c.k] = rs; }); return cs; })});
        i = tb.end - 1; prev = rows[i]; continue;
      }
      const big = r.fs > mid * 1.25, ended = prev ? short(prev, r) : true, list = r.mark && (r.mark.sure || !cur || ended || !!cur.mark || gap > want * 1.28);
      const next = rows[i + 1], evenly = known && prev && !ended && ((next && Math.abs((r.y - next.y) - gap) < 1) || (cur && cur.lines.length > 1 && Math.abs(cur.lines[cur.lines.length - 2].y - prev.y - gap) < 1));
      let isNew = !cur || !!list || (gap > want * 1.15 && !evenly && /[.!?:]["”’)]?$/.test(prev.t) && !/^[a-zà-ÿ]/.test(r.t || "")) || band !== cur.band || r.segs.length > 1 && !r.mark || !!cur.tabs || big !== cur.big || Math.abs(r.fs - cur.fs) > cur.fs * 0.12 || gap <= 0 || (gap > want * 1.28 && !evenly) || (known && ended);
      if (!isNew && !known) isNew = big || Math.abs(r.x - cur.lines[0].x) > r.fs * 2.5;
      if (!isNew && known && !cur.mark && !(mids(prev) && mids(r))) {
        const ls = cur.lines, tol = r.fs * 0.6;
        if (refs) isNew = r.x < cur.lines[0].x + tol;
        else if (ls.length > 1) isNew = Math.abs(r.x - ls[1].x) > tol;
        else if (r.x > prev.x + tol) isNew = r.R - r.x1 < r.fs * 3 && !!next && Math.abs(next.x - prev.x) < tol;   // the next paragraph's indented first line, or a hanging indent's second
      }
      if (!isNew && known && cur.mark) isNew = r.x < cur.mark.x - 2;
      if (isNew) {
        close(); cur = {lines: [r], fs: r.fs, big, gap: extra, runs: [], band};
        if (list) {
          const mk = r.mark; while (stack.length && stack[stack.length - 1].x > mk.x + 3) stack.pop(); if (!stack.length || stack[stack.length - 1].x < mk.x - 3) stack.push({x: mk.x});
          const lv = stack[stack.length - 1], dot = PDT_DOT.test(mk.t) || /^[-–—*o]$/.test(mk.t);
          cur.mark = {t: PDT_DOT.test(mk.t) ? "•" : mk.t, x: mk.x, tx: mk.tx, lvl: stack.length - 1, kind: dot ? "ul" : "ol"};
          if (dot) cur.mark.num = 1;
          else { const q = pdtNumOf(mk.t, lv); if (q) { if (lv.num && lv.fmt === q.fmt && lv.kind === q.kind && q.v === lv.v + 1) lv.v = q.v; else { nums.push({start: q.v, fmt: q.fmt, kind: q.kind}); Object.assign(lv, {num: nums.length + 1, fmt: q.fmt, kind: q.kind, v: q.v}); } cur.mark.num = lv.num; } }
          let rs = []; r.segs.forEach((s, k) => { const x = pdtSegRuns(s); if (k === 0) { if (r.mark.inl) { const rest = x; let cut = mk.t.length; while (cut > 0 && rest.length) { const c = rest[0].t; if (c.length <= cut) { cut -= c.length; rest.shift(); } else { rest[0].t = c.slice(cut); cut = 0; } } pdtAddRuns(rs, pdtTrimRuns(rest)); } } else pdtAddRuns(rs, (rs.length ? [{t: " "}] : []).concat(x)); });
          if (!cur.mark.num) { rs = [{t: cur.mark.t + "\t"}].concat(rs); }
          cur.runs = rs;
        } else {
          if (!r.mark && r.fs) stack.length = r.x <= L + 2 && gap > want * 1.6 ? 0 : stack.length;
          if (r.segs.length > 1) {
            const lead = r.dots; cur.tabs = r.segs.slice(1).map((s, k) => lead && k === r.segs.length - 2 ? {x: R0 - L, al: "right", dots: true} : {x: s.x0 - L});
            if (lead) cur.tabs = cur.tabs.slice(-1);
            const segs = lead ? [Object.assign({}, r.segs[0], {items: r.segs.slice(0, -1).flatMap(s => s.items)}), r.segs[r.segs.length - 1]] : r.segs;
            segs.forEach((s, k) => { let x = pdtSegRuns(s); if (lead && !k && x.length) { x[x.length - 1].t = x[x.length - 1].t.replace(/[\s.\u2026_·]+$/, ""); x = x.filter(q => q.t); } pdtAddRuns(cur.runs, (k ? [{t: "\t"}] : []).concat(x)); });
          } else cur.runs = pdtSegRuns(r.segs[0]);
        }
      } else { joinLine(cur.runs, r.segs.length > 1 ? r.segs.flatMap((s, k) => (k ? [{t: " "}] : []).concat(pdtSegRuns(s))) : pdtSegRuns(r.segs[0])); cur.lines.push(r); }
      prev = r;
    }
    close(); puts.forEach(w => { if (!w.before) { place(w.q, prev ? prev.y - prev.fs * 0.25 : under, prev && prev.edge != null); prev = null; } });
    return out;
  }
  // a line goes on after the one before: with a space, or without when a word was split at the end (unless it has its hyphen anyway)
  function joinLine(a, b){
    const x = pdtText(a), y = pdtText(b), m = /([a-zà-ÿ]+)-$/i.exec(x), h = /^([a-zà-ÿ]+)/.exec(y);
    if (m && h) { const l = a[a.length - 1], both = (m[1] + "-" + h[1]).toLowerCase(), one = (m[1] + h[1]).toLowerCase(), like = m[1].length < 5 && [...words].some(w => w.startsWith(m[1].toLowerCase() + "-") && !w.endsWith("-")); if (!(words.has(both) || like) || words.has(one)) l.t = l.t.replace(/-$/, ""); }
    else if (!/[-–—/]$/.test(x) || /\s[-–—]$/.test(x)) pdtAddRuns(a, [{t: " "}].map(r => Object.assign({}, a.length ? {b: a[a.length - 1].b, i: a[a.length - 1].i, f: a[a.length - 1].f} : {}, r)));
    pdtAddRuns(a, b);
  }
  page.forEach((p, pi) => {
    const mine = [], H = p.its.H; ({docL, docR} = p.size);
    p.regs.forEach(g => { const bs = regionBlocks(g, H); bs.forEach(b => { b.g = g; b.size = p.size; }); mine.push(bs); });
    const sides = gs => { const e = gs.flatMap(g => g.rows.map(r => r.put ? [r.put.y1, r.put.y0] : [r.y + r.fs * 0.95, r.y - r.fs * 0.25])); return [Math.max(...e.map(q => q[0])), Math.min(...e.map(q => q[1]))]; }, air = Math.max(0, pitch0 - mid * 1.2);
    p.regs.forEach((g, k) => { const q = p.regs[k - 1]; if (!q || (q.set && q.set === g.set)) return; const extra = Math.max(0, Math.min(40, Math.round((sides(q.set ? p.regs.filter(x => x.set === q.set) : [q])[1] - sides(g.set ? p.regs.filter(x => x.set === g.set) : [g])[0] - air) * 2) / 2)), l = mine[k - 1][mine[k - 1].length - 1], b = mine[k][0]; if (extra < 1.5 || !l || !b) return; if (g.set && g.set.n > 1 && !l.cells && !l.rows && !l.rule) l.after = Math.max(l.after || 0, extra); else if (b.before == null) b.before = extra; });
    let first = true;
    mine.forEach(bs => {
      if (!bs.length) return;
      // a paragraph that goes on in the next column or on the next page is one paragraph (footnotes at the bottom of the page wait after it)
      let at = blocks.length - 1; while (at >= 0 && blocks[at].note) at--;
      const a = blocks[at], b = bs[0], joinable = a && a.last && !a.pageBreak && !a.rows && !a.pic && !a.cells && !a.rule && !b.rows && !b.pic && !b.cells && !b.rule && !a.style && !b.style && !b.list && !a.tabs && !b.tabs && !a.al && !b.al && Math.abs(a.fs - b.fs) < 0.6;
      const full = joinable && a.last.x1 > a.last.x && (() => { const r = bs[0].runs, w = /^\S+/.exec(pdtText(r)); return a.last.R - a.last.x1 < Math.max(a.fs * 1.5, (w ? w[0].length : 5) * a.fs * 0.5); })();
      const goesOn = full && !(b.first > 1.5) && (/^[a-zà-ÿ(]/.test(b.t) || !/[.!?:"”’)]$/.test(a.t));
      // a table that goes on on the next page is one table, with the names of its columns once
      const q = blocks[blocks.length - 1], sameT = first && pi && q && q.cells && b.cells && q.cols.length === b.cols.length && q.cols.every((w, k) => Math.abs(w - b.cols[k]) < 4) && q.size === b.size && q.q && q.q.y0 < p.its.H * 0.3 && b.q.y1 > p.its.H * 0.7;
      if (sameT) {
        const rowOf = (t, r) => t.cells.filter(c => c.r === r).map(c => c.paras.map(x => pdtText(x.runs)).join(" ")).join("|"), again = b.tall.length > 1 && rowOf(q, 0).replace(/\|/g, "") && rowOf(q, 0) === rowOf(b, 0) && b.cells.every(c => c.r || c.rs === 1), n = q.tall.length;
        q.cells = q.cells.concat(b.cells.filter(c => !again || c.r).map(c => Object.assign({}, c, {r: c.r + n - (again ? 1 : 0)}))); q.tall = q.tall.concat(b.tall.slice(again ? 1 : 0)); q.head = q.head || again; q.q = b.q; q.t += " | " + b.t; blocks.push(...bs.slice(1));
      }
      else if (goesOn) { joinLine(a.runs, b.runs); a.t = pdtText(a.runs); a.last = b.last; a.just = a.just || b.just; a.moved = true; blocks.push(...bs.slice(1)); }
      else {
        const pb = blocks[blocks.length - 1], prevIts = pi ? page[pi - 1].its : null;
        // a new page where the PDF's page stopped early (or is a slide): where a page is full, Word starts the next one by itself
        const bottom = prevIts ? Math.min(low, prevIts.H * 0.14) : 0, ended = prevIts && (!prevIts.length && !prevIts.put.length || Math.min(...prevIts.map(it => it.y), ...prevIts.put.map(q => q.y0)) > bottom + pitch0 * 3 || prevIts.W > prevIts.H);
        if (first && pi && pb && (ended || b.style === "Heading1")) blocks.push({pageBreak: true, g: b.g, size: b.size});
        if (bs[0] && !(first && pi)) bs[0].before = bs[0].before != null ? bs[0].before : 0;
        blocks.push(...bs);
      }
      first = false;
    });
    if (first && pi && blocks.length) blocks.push({pageBreak: true, g: blocks[blocks.length - 1].g, size: p.size});   // (a page with nothing on it)
  });
  const allJust = just.n > 1 && just.y >= just.n * 0.6;
  const fam = seen.c > seen.t && seen.c > seen.h ? "c" : seen.t >= seen.h && seen.t ? "t" : "h", names = new Map(); all.forEach(it => { if (it.fn) names.set(it.fn, (names.get(it.fn) || 0) + it.str.length); });
  const font = pdtFontOf(([...names].sort((a, b) => b[1] - a[1])[0] || [""])[0], fam), mult = pt => { const v = pt / (mid * font.k); return [1, 1.15, 1.5, 2].find(k => Math.abs(v - k) < k * 0.06) || Math.max(1, Math.min(3, Math.round(v * 20) / 20)); };
  const base = mult(pitch0);
  const tidy = runs => runs.forEach(r => { if (r.font === font.name || (r.f === "c" && r.font === "Courier New")) delete r.font; });
  // where the layout changes: another number of columns, or pages of another size
  const parts = []; let at = null; blocks.forEach((b, k) => { const set = b.g && b.g.set, n = set && set.n > 1 ? set.n : 1, z = b.size || sizes[0]; if (!at || at.n !== n || at.z !== z) { at = {k, n, z, gap: n > 1 ? Math.max(8, Math.min(set.gap, n * set.step - (z.out - z.docL)) || set.gap) : 0, next: !!at && at.z !== z}; parts.push(at); } });
  const cut = parts.length > 1 || (parts[0] && parts[0].n > 1) ? new Map(parts.map(q => [q.k, {sect: {n: q.n, gap: q.gap, next: q.next, W: q.z.W, H: q.z.H, left: q.z.docL, right: q.z.W - q.z.out}}])) : new Map();
  const start = cut.get(0); cut.delete(0);   // (how the document starts is the caller's: info.sect)
  const res = blocks.flatMap((b, k) => { const c = cut.get(k); return (c ? [c] : []).concat(c && c.sect.next && b.pageBreak ? [] : [one(b)]); });
  function one(b){
    if (b.pageBreak) return {pageBreak: true};
    if (b.pic || b.cells || b.rule) { const {y, g, last, q, size, all: many, ...o} = b; void many; void y; void g; void last; void q; void size; if (b.cells) b.cells.forEach(c => c.paras.forEach(p => tidy(p.runs))); else o.t = ""; return o; }
    if (b.runs) tidy(b.runs); if (b.rows) b.rows.forEach(r => r.forEach(c => { if (c) tidy(c); }));
    const o = {t: b.t}; if (b.style) o.style = b.style;
    ["rows", "cols", "als", "bare", "runs", "list", "lvl", "num", "ind", "first", "al", "tabs", "note", "sh", "box", "boxR", "float", "after"].forEach(k => { if (b[k] != null && b[k] !== "") o[k] = b[k]; });
    o.fs = Math.round(b.fs * 2) / 2; if (b.before > 1.5) o.before = b.before; else if (b.style) o.before = 0;
    if (!b.al && !b.style && !b.tabs && !b.rows && (b.just || allJust)) o.al = "both";
    if (b.style) { o.line = 1; if (o.after == null) o.after = 0; } else if (b.pt && !b.moved && Math.abs(mult(b.pt) - base) > 0.12) o.line = mult(b.pt);
    return o;
  }
  // (the room above and below the words, for the document's margins)
  const H0 = pages.length ? pages[0].H : 792, tops = page.filter(p => p.its.length || p.its.put.length).map(p => p.its.H - Math.max(...p.its.map(it => it.y + it.fs * 0.9), ...p.its.put.map(q => q.y1))), room = (v, d) => Math.max(36, Math.min(108, Number.isFinite(v) ? v : d));
  if (info) Object.assign(info, {sect: start && start.sect, run, fs: mid, line: base, font: font.name, nums, W: W0, H: H0, left: Math.max(36, Math.min(W0 * 0.3, (sizes[0] || {docL}).docL)), right: Math.max(36, Math.min(W0 * 0.3, W0 - (sizes[0] || {out: docR}).out)), top: room(Math.min(...tops), 72), bottom: room(Math.min(low - 3, 72), 72)});
  return res;
}
// Word's list numbering (word/numbering.xml): numId -> {abs: the list it belongs to, lv: its levels' format, start and text ("%1."),
// over: levels it starts again, at which number}
function pdtNumbering(xml){
  const out = {}; if (!xml) return out;
  const doc = new DOMParser().parseFromString(xml, "application/xml"), W = "http://schemas.openxmlformats.org/wordprocessingml/2006/main";
  const val = el => el ? (el.getAttributeNS(W, "val") || el.getAttribute("w:val")) : null, at = (el, a) => el.getAttributeNS(W, a) || el.getAttribute("w:" + a);
  const one = (el, name) => [...el.childNodes].find(n => n.nodeType === 1 && n.localName === name) || null;
  const abs = {}, byStyle = {}, link = {}, startOf = l => { const v = val(one(l, "start")); return v == null || !Number.isFinite(Number(v)) ? 1 : Number(v); };
  const levels = el => { const lv = {}; [...el.childNodes].filter(n => n.nodeType === 1 && n.localName === "lvl").forEach(l => { lv[at(l, "ilvl")] = {fmt: val(one(l, "numFmt")) || "decimal", start: startOf(l), text: val(one(l, "lvlText")), style: val(one(l, "pStyle")) || ""}; const ind = one(l, "pPr") && one(one(l, "pPr"), "ind"), n = k => { const v = ind && at(ind, k); return v ? Number(v) / 20 : null; }; if (ind) { lv[at(l, "ilvl")].left = n("left") != null ? n("left") : n("start"); lv[at(l, "ilvl")].first = n("hanging") != null ? -n("hanging") : n("firstLine") || 0; } }); return lv; };
  [...doc.getElementsByTagNameNS(W, "abstractNum")].forEach(a => { const id = at(a, "abstractNumId"); abs[id] = levels(a); if (one(a, "styleLink")) byStyle[val(one(a, "styleLink"))] = id; if (one(a, "numStyleLink")) link[id] = val(one(a, "numStyleLink")); });
  [...doc.getElementsByTagNameNS(W, "num")].forEach(n => {
    let a = val(one(n, "abstractNumId")); if (a == null || !abs[a]) return;
    if (link[a] != null && byStyle[link[a]] != null) a = byStyle[link[a]];   // a list style: its levels are kept with the style's own list
    const lv = Object.assign({}, abs[a]), over = {};
    [...n.childNodes].filter(o => o.nodeType === 1 && o.localName === "lvlOverride").forEach(o => { const k = at(o, "ilvl"), st = one(o, "startOverride"); Object.assign(lv, levels(o)); if (st) over[k] = Number(val(st)) || 0; });
    out[at(n, "numId")] = {abs: a, lv, over};
  });
  return out;
}
// a list number as Word shows it: 3, c, C, iii or III (after z comes aa, then bb)
function pdtNumFmt(n, fmt){
  if (/letter/i.test(fmt)) { const s = n > 0 ? String.fromCharCode(97 + (n - 1) % 26).repeat(Math.min(30, Math.ceil(n / 26))) : ""; return fmt === "upperLetter" ? s.toUpperCase() : s; }
  if (/roman/i.test(fmt)) { let s = "", k = n; [[1000, "m"], [900, "cm"], [500, "d"], [400, "cd"], [100, "c"], [90, "xc"], [50, "l"], [40, "xl"], [10, "x"], [9, "ix"], [5, "v"], [4, "iv"], [1, "i"]].forEach(([v, r]) => { while (k >= v) { s += r; k -= v; } }); return fmt === "upperRoman" ? s.toUpperCase() : s; }
  return String(n);
}
// Word to PDF: the parts of a .docx we lay out (paragraphs with runs, list items with their numbers, tables, pictures, page breaks),
// each with the look its style, its list and its own settings give it: size, font, spacing, indents, tabs (in points).
// Content controls (w:sdt: cover pages, tables of contents, template fields) and simple fields are read through.
// The answer is an array of blocks, with sects: the page size, margins, columns, header and footer of each section
function pdtReadDocx(xml, rels, numXml, styXml, themeXml){
  const doc = new DOMParser().parseFromString(xml, "application/xml"), W = "http://schemas.openxmlformats.org/wordprocessingml/2006/main", RN = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
  const WRAP = /^(sdt|sdtContent|customXml)$/;
  // an element's children, looking through content controls
  const flat = el => [...el.childNodes].filter(n => n.nodeType === 1).flatMap(n => n.localName === "sdt" ? (kids(n, "sdtContent")[0] ? flat(kids(n, "sdtContent")[0]) : []) : WRAP.test(n.localName) ? flat(n) : [n]);
  const kids = (el, name) => [...el.childNodes].filter(n => n.nodeType === 1 && n.localName === name);
  const kid = (el, name) => el ? kids(el, name)[0] || null : null;
  const at = (el, a) => el ? el.getAttributeNS(W, a) || el.getAttribute("w:" + a) || "" : "", val = el => el ? (el.getAttributeNS(W, "val") || el.getAttribute("w:val")) : null;
  const on = el => !!el && !/^(0|false|off)$/i.test(val(el) || "true"), pt = v => v === "" || v == null || !Number.isFinite(Number(v)) ? null : Number(v) / 20;
  const NUM = pdtNumbering(numXml), count = {}, begun = new Set();
  // the theme's two fonts (headings and body), which most styles name instead of a font
  const theme = {}; if (themeXml) { const t = new DOMParser().parseFromString(themeXml, "application/xml"); ["major", "minor"].forEach(k => { const f = t.getElementsByTagNameNS("*", k + "Font")[0], l = f && f.getElementsByTagNameNS("*", "latin")[0]; if (l) theme[k] = l.getAttribute("typeface") || ""; }); }
  // what a w:rPr says about letters, and a w:pPr about a paragraph (only what it says: the rest comes from the style)
  const letters = rpr => {
    const o = {}; if (!rpr) return o; const f = kid(rpr, "rFonts"), sz = val(kid(rpr, "sz")), col = val(kid(rpr, "color")), u = kid(rpr, "u"), hl = val(kid(rpr, "highlight")), sh = at(kid(rpr, "shd"), "fill"), va = val(kid(rpr, "vertAlign"));
    if (f) { const th = at(f, "asciiTheme") || at(f, "hAnsiTheme"), nm = th ? theme[/^major/.test(th) ? "major" : "minor"] || "" : at(f, "ascii") || at(f, "hAnsi"); if (nm) o.font = nm; }
    [["b", "b"], ["i", "i"], ["caps", "caps"], ["strike", "st"], ["dstrike", "st"], ["vanish", "gone"]].forEach(([k, n]) => { const e = kid(rpr, k); if (e) o[n] = on(e); });
    if (Number(sz)) o.sz = Number(sz) / 2; if (col) o.col = /^[0-9a-f]{6}$/i.test(col) ? col : ""; if (u) o.u = val(u) !== "none"; if (va) o.va = va === "superscript" ? "sup" : va === "subscript" ? "sub" : "";
    if (hl) o.hl = {yellow: "ffff00", green: "00ff00", cyan: "00ffff", magenta: "ff00ff", blue: "6f8cff", red: "ff6f6f", lightGray: "d3d3d3", darkGray: "a9a9a9", darkYellow: "d6c34a"}[hl] || ""; else if (/^[0-9a-f]{6}$/i.test(sh) && !/^f{6}$/i.test(sh)) o.hl = sh;
    return o;
  };
  const place = ppr => {
    const o = {}; if (!ppr) return o; const sp = kid(ppr, "spacing"), ind = kid(ppr, "ind"), jc = val(kid(ppr, "jc")), tabs = kid(ppr, "tabs");
    if (sp) { const b = /^(1|true|on)$/.test(at(sp, "beforeAutospacing")) ? 14 : pt(at(sp, "before")), a = /^(1|true|on)$/.test(at(sp, "afterAutospacing")) ? 14 : pt(at(sp, "after")), l = at(sp, "line"), r = at(sp, "lineRule"); if (b != null) o.before = b; if (a != null) o.after = a; if (l) { o.line = r === "exact" || r === "atLeast" ? Number(l) / 20 : Number(l) / 240; o.rule = r === "exact" ? "exact" : r === "atLeast" ? "least" : ""; } }
    if (ind) { const l = pt(at(ind, "left") || at(ind, "start")), r = pt(at(ind, "right") || at(ind, "end")), f = pt(at(ind, "firstLine")), h = pt(at(ind, "hanging")); if (l != null) o.left = l; if (r != null) o.right = r; if (f != null) o.first = f; if (h != null) o.first = -h; }
    if (jc) o.jc = jc; if (tabs) o.tabs = kids(tabs, "tab").map(t => ({x: pt(at(t, "pos")) || 0, al: val(t) || "left", dots: /dot|middleDot/i.test(at(t, "leader")), line: /underscore|hyphen/i.test(at(t, "leader"))}));
    const bd = kid(ppr, "pBdr"); if (bd) { const ln = k => { const e = kid(bd, k), v = val(e); return e && v && !/^(nil|none)$/.test(v) ? {w: Math.max(0.5, Math.min(6, (Number(at(e, "sz")) || 4) / 8)), col: at(e, "color")} : null; }; o.above = ln("top"); o.below = ln("bottom"); }
    [["keepNext", "keep"], ["pageBreakBefore", "pbb"], ["contextualSpacing", "snug"]].forEach(([k, n]) => { const e = kid(ppr, k); if (e) o[n] = on(e); });
    return o;
  };
  // the styles, and what they're built on; every paragraph starts from the document's own defaults
  const STY = {}, base = {r: {}, p: {}}; let normal = "";
  if (styXml) {
    const sd = new DOMParser().parseFromString(styXml, "application/xml"), dd = sd.getElementsByTagNameNS(W, "docDefaults")[0];
    if (dd) { base.r = letters(kid(kid(dd, "rPrDefault"), "rPr")); base.p = place(kid(kid(dd, "pPrDefault"), "pPr")); }
    [...sd.getElementsByTagNameNS(W, "style")].forEach(st => { const id = at(st, "styleId"), ppr = kid(st, "pPr"), np = ppr && kid(ppr, "numPr"), tp = kid(st, "tblPr"), name = val(kid(st, "name")) || ""; if (!id) return;
      STY[id] = {id: np ? val(kid(np, "numId")) : null, lvl: np ? val(kid(np, "ilvl")) : null, on: val(kid(st, "basedOn")), p: place(ppr), r: letters(kid(st, "rPr")), name, grid: tp && kid(tp, "tblBorders") ? /single|thick|double|dotted|dashed/.test([...kid(tp, "tblBorders").childNodes].filter(n => n.nodeType === 1).map(val).join(" ")) : null};
      if (at(st, "type") === "paragraph" && /^(1|true|on)$/.test(at(st, "default"))) normal = id; });
  }
  const chain = id => { const out = [], seen = new Set(); for (let k = id; k && STY[k] && !seen.has(k); k = STY[k].on) { seen.add(k); out.unshift(STY[k]); } return out; };
  // headings and titles in a file whose styles don't say how they look
  const headOf = (style, look) => { const m = /^(Title|Heading\s?([1-6]))$/i.exec(style); return !m || look.sz ? {} : {sz: m[2] ? [18, 15, 13, 12, 12, 12][m[2] - 1] : 26, b: true}; };
  function styleNum(style){
    let id = null, lvl = null; const seen = new Set();
    for (let k = style; k && STY[k] && !seen.has(k); k = STY[k].on) { seen.add(k); if (lvl == null) lvl = STY[k].lvl; if (id == null) id = STY[k].id; if (id != null) break; }
    if (id != null && lvl == null && NUM[id]) lvl = Object.keys(NUM[id].lv).find(k => seen.has(NUM[id].lv[k].style)) || null;
    return {id, lvl};
  }
  // the list a paragraph is in: its own, else its style's ({id: null} for none; list 0 is "taken out of the list")
  function listOf(numPr, style){
    const own = numPr ? {id: val(kid(numPr, "numId")), lvl: val(kid(numPr, "ilvl"))} : {id: null, lvl: null}, st = own.id == null ? styleNum(style) : {id: null, lvl: null};
    const id = own.id == null ? st.id : own.id; return {id: id === "0" ? null : id, lvl: Math.max(0, Math.min(8, Number(own.lvl == null ? st.lvl : own.lvl) || 0))};
  }
  // "1.", "a)", "ii." or a bullet, counting each list in document order (a level restarts under a new item above it)
  // (two lists made from the same one carry on from each other, unless one says it starts again)
  function label(id, lvl){
    const N = NUM[id]; if (!N) return {lvl, label: ""};
    const def = N.lv, c = count[N.abs] = count[N.abs] || [];
    if (!begun.has(id)) { begun.add(id); Object.keys(N.over).forEach(k => { if (c.length > Number(k)) c.length = Number(k); def[k] = Object.assign({}, def[k] || {fmt: "decimal", text: `%${Number(k) + 1}.`}, {start: N.over[k]}); }); }
    const first = k => def[k] && def[k].start != null ? def[k].start : 1;
    for (let k = 0; k < lvl; k++) if (c[k] == null) c[k] = first(k);
    c[lvl] = c[lvl] == null ? first(lvl) : c[lvl] + 1; c.length = lvl + 1;
    const L0 = def[lvl] || {fmt: "decimal", text: `%${lvl + 1}.`};
    if (L0.fmt === "bullet" || L0.fmt === "none") return {lvl, label: L0.fmt === "none" ? " " : ""};
    const t = String(L0.text == null ? `%${lvl + 1}.` : L0.text).replace(/%(\d)/g, (m, d) => { const k = Number(d) - 1; return c[k] == null ? "" : pdtNumFmt(c[k], (def[k] || {}).fmt || "decimal"); });
    return {lvl, label: t};
  }
  // an equation as a line of text: a/b, x^2 as raised letters, √(x)
  function mathRuns(el, look){
    const out = [], put = (t, va) => { if (t) out.push(Object.assign({}, look, {t}, va ? {va} : {})); };
    const go = (n, va) => { [...n.childNodes].forEach(c => { if (c.nodeType !== 1) return; const k = c.localName, sub = nm => kid(c, nm);
      if (k === "t") put(c.textContent, va); else if (/Pr$/.test(k)) return;
      else if (k === "f") { const a = sub("num"), b = sub("den"), wrap = e => e && e.textContent.trim().length > 1; if (a) { put(wrap(a) ? "(" : "", va); go(a, va); put(wrap(a) ? ")" : "", va); } put("/", va); if (b) { put(wrap(b) ? "(" : "", va); go(b, va); put(wrap(b) ? ")" : "", va); } }
      else if (k === "rad") { put("√(", va); if (sub("e")) go(sub("e"), va); put(")", va); }
      else if (k === "sSup" || k === "sSub" || k === "sSubSup") { if (sub("e")) go(sub("e"), va); if (sub("sub")) go(sub("sub"), "sub"); if (sub("sup")) go(sub("sup"), "sup"); }
      else if (k === "nary") { const ch = kid(sub("naryPr"), "chr"); put((ch && (ch.getAttribute("m:val") || ch.getAttributeNS("*", "val"))) || "∫", va); if (sub("sub")) go(sub("sub"), "sub"); if (sub("sup")) go(sub("sup"), "sup"); if (sub("e")) go(sub("e"), va); }
      else if (k === "d") { put("(", va); go(c, va); put(")", va); }
      else go(c, va); }); };
    go(el, look.va); return out;
  }
  const SYM = {F0E0: "→", F0DF: "←", F0E8: "→", F0FC: "✓", F0A8: "□", F06F: "□", F0FE: "☑", F0B7: "•", F0A7: "▪", F04A: "☺", F061: "α", F062: "β", F067: "γ", F064: "δ", F044: "Δ", F06D: "μ", F070: "π", F073: "σ", F053: "Σ", F071: "θ", F06C: "λ", F077: "ω", F057: "Ω", F0B0: "°", F0B1: "±", F0B3: "≥", F0A3: "≤", F0B9: "≠", F0BB: "≈", F0AE: "→", F0D6: "√", F0A5: "∞"};
  let skipBox = 0;
  function para(p, table){
    const ppr = kid(p, "pPr"), style = ppr && val(kid(ppr, "pStyle")) || "", ch = chain(style || normal), lt = listOf(ppr && kid(ppr, "numPr"), style || normal), list = lt.id != null, own = place(ppr);
    const nb = list ? label(lt.id, lt.lvl) : {lvl: 0, label: ""}, lv = list && NUM[lt.id] ? NUM[lt.id].lv[lt.lvl] || {} : {};
    // (a list's indent comes after its style's and before the paragraph's own; tabs add up)
    const at0 = Object.assign({}, base.p, ...(table ? chain(table).map(s => s.p) : []), ...ch.map(s => s.p), list && lv.left != null && !(style && ch.some(s => s.p.left != null) && !(ppr && kid(ppr, "numPr"))) ? {left: lv.left, first: lv.first || 0} : {}, own);
    at0.tabs = [...ch.flatMap(s => s.p.tabs || []), ...(own.tabs || [])].filter((t, k, a) => t.al !== "clear" && !a.slice(k + 1).some(q => Math.abs(q.x - t.x) < 0.5)).sort((a, b) => a.x - b.x);
    const look0 = Object.assign({}, base.r, ...ch.map(s => s.r)); Object.assign(look0, headOf(style, Object.assign({}, ...ch.map(s => s.r)))); delete look0.gone;
    const runs = []; let pageBreak = false; const pics = [], boxes = []; let fld = null;
    const walk = (node, link) => { [...node.childNodes].forEach(n => { if (n.nodeType !== 1) return;
      if (n.localName === "r") {
        const rpr = kid(n, "rPr"), rs = val(kid(rpr, "rStyle")), look = Object.assign({}, look0, ...(rs ? chain(rs).map(s => s.r) : []), letters(rpr)); if (look.gone) return;
        look.b = !!look.b; look.i = !!look.i; look.sz = look.sz || 0; look.col = look.col || ""; const put = o => runs.push(Object.assign({}, look, o)); void link;
        const each = el => [...el.childNodes].forEach(c => { if (c.nodeType !== 1) return; const k = c.localName;
          if (k === "fldChar") { const ty = at(c, "fldCharType"); const num = () => { const m = /^\s*(PAGE|NUMPAGES|SECTIONPAGES)\b/.exec(fld.code); if (m && !fld.hide) { put({t: "1", fld: m[1] === "PAGE" ? "PAGE" : "PAGES"}); fld.hide = true; } }; if (ty === "begin") fld = {code: "", up: fld}; else if (ty === "separate" && fld) num(); else if (ty === "end" && fld) { num(); fld = fld.up || null; } }
          else if (k === "instrText") { if (fld) fld.code += c.textContent; }
          else if (fld && fld.hide) return;
          else if (k === "t") put({t: look.caps ? c.textContent.toUpperCase() : c.textContent});
          else if (k === "tab" || k === "ptab") put({t: "\t"});
          else if (k === "noBreakHyphen") put({t: "-"});
          else if (k === "sym") put({t: SYM[at(c, "char").toUpperCase()] || "•"});
          else if (k === "footnoteReference" || k === "endnoteReference") { if (!/^(1|true|on)$/.test(at(c, "customMarkFollows"))) put({t: "", note: (k === "endnoteReference" ? "e" : "f") + at(c, "id"), va: "sup"}); }
          else if (k === "footnoteRef" || k === "endnoteRef") put({t: "", self: true, va: "sup"});
          // a page break keeps its place among the words ({pb}), so text before and after it lands on different pages
          else if (k === "br") { const ty = at(c, "type"); if (ty === "page" || ty === "column") { pageBreak = pageBreak || ty === "page"; runs.push({t: "", pb: true, col: ty === "column" ? "col" : ""}); } else put({t: "\n"}); }
          else if (k === "cr") put({t: "\n"});
          else if (k === "AlternateContent") { const pick = kid(c, "Choice") || kid(c, "Fallback"); if (pick) each(pick); }
          else if (k === "drawing" || k === "pict" || k === "object") {
            const blip = c.getElementsByTagNameNS("*", "blip")[0], vml = c.getElementsByTagNameNS("*", "imagedata")[0], ext = c.getElementsByTagNameNS("*", "extent")[0], id = blip ? blip.getAttribute("r:embed") || blip.getAttributeNS(RN, "embed") : vml ? vml.getAttribute("r:id") || vml.getAttributeNS(RN, "id") : "";
            if (id && rels[id]) pics.push({src: rels[id], w: ext ? Number(ext.getAttribute("cx")) / 12700 : 0, h: ext ? Number(ext.getAttribute("cy")) / 12700 : 0});
            const tx = c.getElementsByTagNameNS(W, "txbxContent")[0]; if (tx && skipBox < 4) { skipBox++; boxes.push(...flat(tx).filter(q => q.localName === "p").map(q => para(q)).filter(q => q.runs.some(r => r.t.trim()) || q.pics.length)); skipBox--; }
          }
        });
        each(n);
      } else if (n.localName === "fldSimple") { const m = /^\s*(PAGE|NUMPAGES|SECTIONPAGES)\b/.exec(at(n, "instr")); if (m) runs.push(Object.assign({}, look0, {b: !!look0.b, i: !!look0.i, sz: look0.sz || 0, col: look0.col || "", t: "1", fld: m[1] === "PAGE" ? "PAGE" : "PAGES"})); else walk(n); }
      else if (n.localName === "oMath" || n.localName === "oMathPara") runs.push(...mathRuns(n, {b: false, i: false, sz: look0.sz || 0, col: "", font: look0.font}));
      else if (/^(hyperlink|smartTag|ins|moveTo|sdt|sdtContent|customXml|dir|bdo)$/.test(n.localName)) walk(n, n.localName === "hyperlink");
    }); };
    walk(p);
    return {k: "p", style, list, lvl: nb.lvl, label: nb.label, jc: at0.jc || "", runs, pageBreak, pics, boxes, at: at0, look: look0, sect: ppr && kid(ppr, "sectPr") ? sectOf(kid(ppr, "sectPr")) : null};
  }
  // a cell's paragraphs (a table inside a cell comes in as its paragraphs)
  const cellParas = (tc, style) => flat(tc).flatMap(n => n.localName === "p" ? [para(n, style)] : n.localName === "tbl" ? flat(n).filter(r => r.localName === "tr").flatMap(tr => flat(tr).filter(c => c.localName === "tc").flatMap(c => cellParas(c, style))) : []);
  // a section's page: its size and margins, columns, and which header and footer it has
  function sectOf(el){
    const sz = kid(el, "pgSz"), mg = kid(el, "pgMar"), c = kid(el, "cols"), ty = val(kid(el, "type")), num = kid(el, "pgNumType"), ref = k => { const o = {}; kids(el, k).forEach(r => { o[at(r, "type") || "default"] = rels[r.getAttribute("r:id") || r.getAttributeNS(RN, "id")] || ""; }); return o; }, or = (v, d) => v == null ? d : v;
    return {w: pt(at(sz, "w")) || 612, h: pt(at(sz, "h")) || 792, top: Math.abs(or(pt(at(mg, "top")), 72)), right: or(pt(at(mg, "right")), 72), bottom: Math.abs(or(pt(at(mg, "bottom")), 72)), left: or(pt(at(mg, "left")), 72), hy: or(pt(at(mg, "header")), 36), fy: or(pt(at(mg, "footer")), 36), cols: Math.max(1, Math.min(4, Number(at(c, "num")) || 1)), gap: pt(at(c, "space")) || 36, flow: ty === "continuous", first: on(kid(el, "titlePg")), start: at(num, "start") === "" ? null : Number(at(num, "start")), head: ref("headerReference"), foot: ref("footerReference")};
  }
  function table(n){
    const pr = kid(n, "tblPr"), style = val(kid(pr, "tblStyle")) || "", bd = kid(pr, "tblBorders"), line = /single|thick|double|dotted|dashed/, shows = b => !!b && line.test([...b.childNodes].filter(q => q.nodeType === 1).map(val).join(" "));
    const st = chain(style).map(s => s.grid).filter(v => v != null).pop(), grid = kid(n, "tblGrid"), ws = grid ? kids(grid, "gridCol").map(g => pt(at(g, "w")) || 0) : [];
    // (a file with no styles says nothing about lines: they're drawn)
    const lines = bd ? shows(bd) : st != null ? st : !styXml;
    return {k: "table", ws, lines, jc: val(kid(pr, "jc")) || "", rows: flat(n).filter(r => r.localName === "tr").map(tr => { const rp = kid(tr, "trPr"), row = flat(tr).filter(c => c.localName === "tc").map(tc => { const cp = kid(tc, "tcPr"), ps = cellParas(tc, style), fill = at(kid(cp, "shd"), "fill"), vm = kid(cp, "vMerge"); ps.span = Math.max(1, Number(val(kid(cp, "gridSpan"))) || 1); if (/^[0-9a-f]{6}$/i.test(fill)) ps.shade = fill; if (vm && val(vm) !== "restart") ps.under = true; if (kid(cp, "tcBorders")) ps.lines = shows(kid(cp, "tcBorders")); return ps; }); if (kid(rp, "tblHeader") && on(kid(rp, "tblHeader"))) row.head = true; row.skip = Number(val(kid(rp, "gridBefore"))) || 0; return row; })};
  }
  const body = doc.getElementsByTagNameNS(W, "body")[0] || (/^(hdr|ftr|footnotes|endnotes)$/.test((doc.documentElement || {}).localName || "") ? doc.documentElement : null), out = []; out.sects = [];
  if (!body) return out;
  const read = el => flat(el).flatMap(n => n.localName === "p" ? [para(n)] : n.localName === "tbl" ? [table(n)] : []);
  if (/notes$/.test(body.localName)) { out.notes = {}; kids(body, body.localName.slice(0, -1)).forEach(n => { if (!/separator/i.test(at(n, "type"))) out.notes[at(n, "id")] = read(n); }); return out; }
  let from = 0; flat(body).forEach(n => { if (n.localName === "p" || n.localName === "tbl") { const b = n.localName === "p" ? para(n) : table(n); out.push(b); if (b.boxes && b.boxes.length) out.push(...b.boxes); if (b.sect) { out.sects.push(Object.assign(b.sect, {from})); from = out.length; } } });
  const last = kid(body, "sectPr"); out.sects.push(Object.assign(last ? sectOf(last) : {w: 612, h: 792, top: 72, right: 72, bottom: 72, left: 72, hy: 36, fy: 36, cols: 1, gap: 36, flow: false, first: false, start: null, head: {}, foot: {}}, {from}));
  // (a section without a header of its own keeps the one before it)
  out.sects.forEach((s, k) => { if (k) ["head", "foot"].forEach(h => { s[h] = Object.assign({}, out.sects[k - 1][h], s[h]); }); });
  return out;
}
// The words of some runs as pieces to lay out: each word with the space after it and its own style (a tab is a piece of its own)
function pdtTokens(runs){ const out = []; runs.forEach(r => { if (r.note || r.self) { out.push(Object.assign({}, r)); return; } String(r.t).split(/(\n|\t| +)/).forEach(w => { if (!w) return; if (w === "\n") out.push({br: true}); else out.push(Object.assign({}, r, {t: w})); }); }); return out; }
// the Word file: the document in its own font, size, spacing and margins, its lists, and the PDF's header and footer with live page numbers
function pdtDocxFiles(blocks, info){
  const o = Object.assign({font: "Calibri", fs: 11, line: 1.15, nums: [], W: 612, H: 792, left: 72, right: 72, top: 72, bottom: 72, run: {}}, info || {});
  const W = "http://schemas.openxmlformats.org/wordprocessingml/2006/main", RN = "http://schemas.openxmlformats.org/officeDocument/2006/relationships", RT = RN + "/", CT = "application/vnd.openxmlformats-officedocument.wordprocessingml.", H = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
  const half = v => Math.round(v * 2), size = v => `<w:sz w:val="${half(v)}"/><w:szCs w:val="${half(v)}"/>`, heads = k => blocks.filter(b => b.style === "Heading" + k).map(b => b.fs).filter(Boolean), mids = [1, 2, 3].map(k => heads(k).sort((a, b) => a - b)).map(v => v[v.length >> 1]), hs = (k, d) => mids[k - 1] || d;
  blocks.forEach(b => { if (/^Heading/.test(b.style || "") && b.fs && Math.abs(b.fs - hs(b.style.slice(-1), b.fs)) < 0.5) b.fs = o.fs; });   // (a heading at its style's own size needs no size of its own)
  const sty = (id, name, rpr, lvl) => `<w:style w:type="paragraph" w:styleId="${id}"><w:name w:val="${name}"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr><w:keepNext/><w:spacing w:before="200" w:after="60" w:line="240" w:lineRule="auto"/><w:outlineLvl w:val="${lvl}"/></w:pPr><w:rPr>${rpr}</w:rPr></w:style>`;
  const styles = H + `<w:styles xmlns:w="${W}"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="${o.font}" w:hAnsi="${o.font}" w:cs="${o.font}" w:eastAsia="${o.font}"/>${size(o.fs)}</w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="0" w:line="${Math.round(o.line * 240)}" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style>`
    + sty("Heading1", "heading 1", "<w:b/>" + size(hs(1, o.fs * 1.5)), 0) + sty("Heading2", "heading 2", "<w:b/>" + size(hs(2, o.fs * 1.2)), 1) + sty("Heading3", "heading 3", "<w:b/>" + size(hs(3, o.fs)), 2) + `</w:styles>`;
  const lists = [{fmt: "•", kind: "bullet", start: 1}, ...o.nums], numbering = H + `<w:numbering xmlns:w="${W}">${lists.map((l, k) => `<w:abstractNum w:abstractNumId="${k}"><w:multiLevelType w:val="singleLevel"/><w:lvl w:ilvl="0"><w:start w:val="${l.start}"/><w:numFmt w:val="${l.kind || "decimal"}"/><w:lvlText w:val="${pdtX(l.fmt)}"/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="360" w:hanging="360"/></w:pPr></w:lvl></w:abstractNum>`).join("")}${lists.map((l, k) => `<w:num w:numId="${k + 1}"><w:abstractNumId w:val="${k}"/></w:num>`).join("")}</w:numbering>`;
  // a header or footer line: its parts at the left, middle and right, {PAGE} and {PAGES} as Word's own fields
  const words = (t, fs) => t.split(/(\{PAGES?\})/).map(x => /^\{PAGES?\}$/.test(x) ? `<w:fldSimple w:instr=" ${x === "{PAGE}" ? "PAGE" : "NUMPAGES"} ">${pdtRunXml({t: "1"}, fs)}</w:fldSimple>` : x ? pdtRunXml({t: x}, fs) : "").join("");
  const band = (tag, parts, line, pic, text) => { const one = parts.length < 2 && !(pic && pic.inl && (!parts[0] || parts[0].al !== (pic.al || "left"))), edge = tag === "hdr" ? "bottom" : "top", al = parts[0] && parts[0].al, tab = "<w:r><w:tab/></w:r>", mark = pic ? pdtPicXml(pic, tag === "hdr" ? 9001 : 9002) : "", mine = pic && pic.inl ? pic.al || "left" : "", at = al => (mine === al ? mark + (parts.some(p => p.al === al) ? "<w:r><w:t xml:space=\"preserve\"> </w:t></w:r>" : "") : "") + parts.filter(p => p.al === al).map(p => words(p.t, p.fs)).join(" "); return H + `<w:${tag} xmlns:w="${W}" xmlns:r="${RN}">${pic && !pic.inl ? `<w:p><w:pPr><w:spacing w:before="0" w:after="80" w:line="240" w:lineRule="auto"/>${pic.al ? `<w:jc w:val="${pic.al}"/>` : ""}</w:pPr>${mark}</w:p>` : ""}<w:p><w:pPr>${line ? `<w:pBdr><w:${edge} w:val="single" w:sz="${Math.max(2, Math.min(96, Math.round(line.w * 8)))}" w:space="4" w:color="${(line.c || "000000").toUpperCase()}"/></w:pBdr>` : ""}${one ? "" : `<w:tabs><w:tab w:val="center" w:pos="${pdtTw(text / 2)}"/><w:tab w:val="right" w:pos="${pdtTw(text)}"/></w:tabs>`}<w:spacing w:line="240" w:lineRule="auto"/>${one && al ? `<w:jc w:val="${al}"/>` : ""}</w:pPr>${one ? (pic && pic.inl ? mark + "<w:r><w:t xml:space=\"preserve\"> </w:t></w:r>" : "") + (parts[0] ? words(parts[0].t, parts[0].fs) : "") : at("left") + tab + at("center") + tab + at("right")}</w:p></w:${tag}>`; };
  // (made for the Word of today: without this it opens as an older document, and tables are set a little to the left)
  const settings = H + `<w:settings xmlns:w="${W}"><w:defaultTabStop w:val="720"/><w:compat><w:compatSetting w:name="compatibilityMode" w:uri="http://schemas.microsoft.com/office/word" w:val="15"/></w:compat></w:settings>`;
  const parts = [["word/styles.xml", "styles", styles], ["word/numbering.xml", "numbering", numbering], ["word/settings.xml", "settings", settings]], pics = [], own = [], ext = b => b.type === "image/png" ? "png" : "jpg", REL = (id, t, to, out) => `<Relationship Id="${id}" Type="${RT}${t}" Target="${to}"${out ? ' TargetMode="External"' : ""}/>`, RELS = xs => H + `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${xs}</Relationships>`;
  const keep = b => { const nm = `media/image${pics.length + 1}.${ext(b)}`; pics.push({name: nm, data: b.data}); return nm; };
  // (its tabs depend on how wide the page is, so pages of another size have their own)
  const m = (v, w) => Math.max(36, Math.min(w * 0.3, v)), geo = q => { const w = q && q.W || o.W, h = q && q.H || o.H, own2 = Math.abs(w - o.W) > 8 || Math.abs(h - o.H) > 8; return {w, h, l: own2 && q.left != null ? m(q.left, w) : o.left, r: own2 && q.right != null ? m(q.right, w) : o.right}; }, bySize = new Map();
  [o.sect].concat(blocks.map(b => b.sect).filter(Boolean)).forEach(q => {
    const g = geo(q), key = Math.round(g.w) + "x" + Math.round(g.h); if (bySize.has(key)) return; let refs = ""; const no = bySize.size + 1;
    [["head", "hdr", "header"], ["foot", "ftr", "footer"]].forEach(([k, tag, nm]) => { const u = o.run || {}, p = u[k + "Pic"] && u[k + "Pic"].data ? Object.assign({}, u[k + "Pic"], {rel: "rId1", inl: !!u[k + "Y"] && u[k + "Pic"].y0 < u[k + "Y"][0] && u[k + "Pic"].y1 > u[k + "Y"][1]}) : null; if (!u[k] && !u[k + "Rule"] && !p) return; if (p) own.push({name: `word/_rels/${nm}${no}.xml.rels`, data: RELS(REL("rId1", "image", keep(p)))}); parts.push([`word/${nm}${no}.xml`, nm, band(tag, u[k] || [], u[k + "Rule"], p, g.w - g.l - g.r)]); refs += `<w:${nm}Reference w:type="default" r:id="rId${parts.length}"/>`; });
    bySize.set(key, refs);
  });
  const rels = parts.map((p, k) => REL("rId" + (k + 1), p[1], p[0].slice(5))), add = (t, to, out) => { const id = "rId" + (rels.length + 1); rels.push(REL(id, t, to, out)); return id; };
  blocks.forEach(b => { if (b.pic || b.float) (b.pic ? [b].concat(b.more || []) : b.float).forEach(q => { if (q.data) q.rel = add("image", keep(q)); }); });
  // links: one for each address
  const links = new Map(), linked = runs => (runs || []).forEach(r => { if (!r.href) return; if (!links.has(r.href)) links.set(r.href, add("hyperlink", pdtX(r.href), true)); r.rel = links.get(r.href); });
  blocks.forEach(b => { linked(b.runs); (b.rows || []).forEach(r => r.forEach(linked)); (b.cells || []).forEach(c => c.paras.forEach(p => linked(p.runs))); });
  const far = (k, room) => { const u = o.run || {}, y = u[k + "Y"], p = u[k + "Pic"], h = y ? y[2] : o.H, v = k === "head" ? h - Math.max(y ? y[0] : 0, p ? p.y1 : 0) : Math.min(y ? y[1] : 1e9, p ? p.y0 : 1e9); return Math.max(14, Math.min(room - 12, Number.isFinite(v) && v > 0 && v < 200 && (y || p) ? v : Math.min(36, room / 2))); };
  // how a part of the document is laid out: its page, margins and columns (the first part also has the header and footer, for all of them)
  let nth = 0; const sectOf = st => { const q = st || o.sect || {n: 1}, {w, h, l, r} = geo(q), first = !nth++; return `<w:sectPr>${first || q.next ? bySize.get(Math.round(w) + "x" + Math.round(h)) || "" : ""}${first || q.next ? "" : '<w:type w:val="continuous"/>'}<w:pgSz w:w="${pdtTw(w)}" w:h="${pdtTw(h)}"${w > h ? ' w:orient="landscape"' : ""}/><w:pgMar w:top="${pdtTw(o.top)}" w:right="${pdtTw(r)}" w:bottom="${pdtTw(o.bottom)}" w:left="${pdtTw(l)}" w:header="${pdtTw(far("head", o.top))}" w:footer="${pdtTw(far("foot", o.bottom))}" w:gutter="0"/>${first && o.run && (o.run.start || 1) !== 1 ? `<w:pgNumType w:start="${o.run.start}"/>` : ""}${q.n > 1 ? `<w:cols w:num="${q.n}" w:space="${pdtTw(q.gap || 18)}"/>` : ""}</w:sectPr>`; };
  const body = pdtDocxBody(blocks, o.fs, sectOf), sect = sectOf((blocks.filter(b => b.sect).pop() || {}).sect);
  const over = (n, t) => `<Override PartName="/${n}" ContentType="${CT}${t}+xml"/>`, PK = "http://schemas.openxmlformats.org/package/2006/";
  return [
    {name: "[Content_Types].xml", data: H + `<Types xmlns="${PK}content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Default Extension="jpg" ContentType="image/jpeg"/>${over("word/document.xml", "document.main")}${parts.map(p => over(p[0], p[1])).join("")}</Types>`},
    {name: "_rels/.rels", data: H + `<Relationships xmlns="${PK}relationships"><Relationship Id="rId1" Type="${RT}officeDocument" Target="word/document.xml"/></Relationships>`},
    {name: "word/document.xml", data: H + `<w:document xmlns:w="${W}" xmlns:r="${RN}"><w:body>${body}${sect}</w:body></w:document>`},
    {name: "word/_rels/document.xml.rels", data: RELS(rels.join(""))}, ...own,
    ...parts.map(p => ({name: p[0], data: p[2]})), ...pics.map(p => ({name: "word/" + p.name, data: p.data}))
  ];
}
/* "Looks the Same": each page is a picture of itself without its words, and its words are text on top, every line in its own place.
   pages: as for pdtParagraphs, with back (the picture, {data, type}, or none when there's nothing but words); fit(words, font, size, bold,
   italic): how wide Word will draw them, for fonts Word has to replace */
function pdtSameFiles(pages, fit){
  const W = "http://schemas.openxmlformats.org/wordprocessingml/2006/main", RN = "http://schemas.openxmlformats.org/officeDocument/2006/relationships", RT = RN + "/", CT = "application/vnd.openxmlformats-officedocument.wordprocessingml.", A = "http://schemas.openxmlformats.org/drawingml/2006/", H = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n', PK = "http://schemas.openxmlformats.org/package/2006/";
  const rels = [], media = [], links = new Map(), add = (t, to, out) => { const id = "rId" + (rels.length + 1); rels.push(`<Relationship Id="${id}" Type="${RT}${t}" Target="${to}"${out ? ' TargetMode="External"' : ""}/>`); return id; };
  const styles = H + `<w:styles xmlns:w="${W}"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:cs="Arial" w:eastAsia="Arial"/><w:sz w:val="22"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:before="0" w:after="0" w:line="240" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style></w:styles>`;
  const settings = H + `<w:settings xmlns:w="${W}"><w:compat><w:compatSetting w:name="compatibilityMode" w:uri="http://schemas.microsoft.com/office/word" w:val="15"/></w:compat></w:settings>`;
  add("styles", "styles.xml"); add("settings", "settings.xml");
  const body = pages.map((p, n) => {
    const PW = p.W || 612, PH = p.H || 792, its = p.filter(it => it.str && it.str.trim()).map(it => { const o = Object.assign({}, it), f = pdtFontOf(it.fn, it.f); o.font = f.name; o.sure = !!f.sure; if (o.c && /^0{6}$/.test(o.c)) delete o.c; return o; }), rows = pdtRows(its), nx = pages[n + 1];
    const lines = rows.flatMap((r, k) => r.segs.map(s => {
      // (a line is as tall as there's room for, so no two of them overlap, which Word would push apart)
      const under = rows.slice(k + 1).find(q => q.segs.some(x => x.x0 < s.x1 && x.x1 > s.x0)), h = Math.max(s.fs * 0.95, Math.min(s.fs * 1.25, under ? r.y - under.y : 1e9)), w = s.x1 - s.x0, runs = pdtSegRuns(s);
      const sure = s.items.every(it => it.sure), wide = fit && !sure && w > 0 ? runs.reduce((v, q) => v + fit(q.t, q.font || "Arial", s.fs, q.b, q.i), 0) : 0, k2 = wide ? Math.max(66, Math.min(140, Math.round(w / wide * 100))) : 100; if (Math.abs(k2 - 100) > 2) runs.forEach(q => { q.w = k2; });
      runs.forEach(q => { delete q.u; delete q.st; delete q.hl; if (q.href) { if (!links.has(q.href)) links.set(q.href, add("hyperlink", pdtX(q.href), true)); q.rel = links.get(q.href); } });
      return `<w:p><w:pPr><w:framePr w:w="${pdtTw(w + Math.max(8, w * 0.05))}" w:h="${pdtTw(h)}" w:hRule="exact" w:wrap="around" w:vAnchor="page" w:hAnchor="page" w:x="${Math.max(1, pdtTw(s.x0))}" w:y="${Math.max(1, pdtTw(PH - s.y - h * 0.8))}"/><w:spacing w:before="0" w:after="0" w:line="${pdtTw(h)}" w:lineRule="exact"/></w:pPr>${pdtRunsXml(runs, s.fs)}</w:p>`;
    })).join("");
    let pic = ""; if (p.back) { const nm = `media/image${media.length + 1}.${p.back.type === "image/png" ? "png" : "jpg"}`; media.push({name: "word/" + nm, data: p.back.data}); const cx = Math.round(PW * 12700), cy = Math.round(PH * 12700), id = n + 1; pic = `<w:r><w:drawing><wp:anchor xmlns:wp="${A}wordprocessingDrawing" distT="0" distB="0" distL="0" distR="0" simplePos="0" relativeHeight="${id}" behindDoc="1" locked="0" layoutInCell="1" allowOverlap="1"><wp:simplePos x="0" y="0"/><wp:positionH relativeFrom="page"><wp:posOffset>0</wp:posOffset></wp:positionH><wp:positionV relativeFrom="page"><wp:posOffset>0</wp:posOffset></wp:positionV><wp:extent cx="${cx}" cy="${cy}"/><wp:wrapNone/><wp:docPr id="${id}" name="Page ${id}"/><a:graphic xmlns:a="${A}main"><a:graphicData uri="${A}picture"><pic:pic xmlns:pic="${A}picture"><pic:nvPicPr><pic:cNvPr id="${id}" name="Page ${id}"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="${add("image", nm)}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:anchor></w:drawing></w:r>`; }
    // (the page's own paragraph comes after its lines: Word puts them on the page of the paragraph they come before)
    const sect = `<w:sectPr><w:pgSz w:w="${pdtTw(PW)}" w:h="${pdtTw(PH)}"${PW > PH ? ' w:orient="landscape"' : ""}/><w:pgMar w:top="720" w:right="720" w:bottom="720" w:left="720" w:header="360" w:footer="360" w:gutter="0"/></w:sectPr>`, turn = nx && (Math.abs((nx.W || 612) - PW) > 1 || Math.abs((nx.H || 792) - PH) > 1);
    return `${lines}<w:p><w:pPr><w:spacing w:before="0" w:after="0" w:line="20" w:lineRule="exact"/>${turn ? sect : ""}</w:pPr>${pic}${nx && !turn ? '<w:r><w:br w:type="page"/></w:r>' : ""}</w:p>${nx ? "" : sect}`;
  }).join("");
  const over = (n, t) => `<Override PartName="/${n}" ContentType="${CT}${t}+xml"/>`;
  return [
    {name: "[Content_Types].xml", data: H + `<Types xmlns="${PK}content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Default Extension="jpg" ContentType="image/jpeg"/>${over("word/document.xml", "document.main")}${over("word/styles.xml", "styles")}${over("word/settings.xml", "settings")}</Types>`},
    {name: "_rels/.rels", data: H + `<Relationships xmlns="${PK}relationships"><Relationship Id="rId1" Type="${RT}officeDocument" Target="word/document.xml"/></Relationships>`},
    {name: "word/document.xml", data: H + `<w:document xmlns:w="${W}" xmlns:r="${RN}"><w:body>${body}</w:body></w:document>`},
    {name: "word/_rels/document.xml.rels", data: H + `<Relationships xmlns="${PK}relationships">${rels.join("")}</Relationships>`}, {name: "word/styles.xml", data: styles}, {name: "word/settings.xml", data: settings}, ...media
  ];
}
/*PDFTOOLS-END*/

/* Group review: the groundwork only (off). When it's on, a study group's highlights and comments on the same PDF show for everyone in the group.
   Only the markup is ever shared, never the PDF: each member opens their own copy, matched by its content (a hash), so nobody gets a file
   they don't already have. See GROUP-REVIEW.md for the plan, the data model, the database draft and what's needed before it's switched on. */
/*REVIEW-START*/
const REVIEW_ON = false;
const REVIEW_KINDS = ["hl", "ul", "so", "note", "ink"];
// One shared mark, checked the same way on every device (the server checks it again)
function reviewNorm(x){
  if (!x || typeof x !== "object") return null;
  const id = String(x.id || ""), fk = String(x.fk || ""), gid = String(x.gid || ""), uid0 = String(x.uid || "");
  if (!/^[\w-]{6,64}$/.test(id) || !/^[a-f0-9]{64}$/.test(fk) || !/^[\w-]{1,64}$/.test(gid) || !/^[\w-]{1,64}$/.test(uid0)) return null;
  const k = REVIEW_KINDS.includes(x.k) ? x.k : null; if (!k) return null;
  const p = Math.round(Number(x.p)); if (!(p >= 1 && p <= 99999)) return null;
  const num = v => { v = Number(v); return Number.isFinite(v) ? Math.max(0, Math.min(1, Math.round(v * 10000) / 10000)) : null; };
  const out = {id, fk, gid, uid: uid0, name: String(x.name || "").slice(0, 60), k, p, upd: Math.max(0, Math.round(Number(x.upd) || 0)), at: Math.max(0, Math.round(Number(x.at) || 0))};
  if (x.del) { out.del = true; return out; }   // a tombstone: removed, kept so the removal reaches every device
  if (k === "note") { const a = Array.isArray(x.r) && x.r[0]; if (!a) return null; const r = [num(a[0]), num(a[1]), 0.022, 0.022]; if (r.some(v => v == null)) return null; out.r = [r]; }
  else if (k === "ink") { if (typeof x.d !== "string" || !/^[A-Za-z0-9_-]{3,24000}$/.test(x.d)) return null; out.d = x.d; }
  else { const rs = (Array.isArray(x.r) ? x.r : []).slice(0, 60).map(r => Array.isArray(r) && r.length === 4 ? r.map(num) : null).filter(r => r && r.every(v => v != null)); if (!rs.length) return null; out.r = rs; }
  // a short excerpt at most (the marked words, for the list), never the page's text: the PDF's words stay with its owners
  if (typeof x.t === "string") out.t = x.t.slice(0, 200);
  if (typeof x.cm === "string") out.cm = x.cm.slice(0, 2000);
  if (typeof x.c === "string" && /^[a-z]{1,12}$/.test(x.c)) out.c = x.c;
  if (typeof x.re === "string" && /^[\w-]{6,64}$/.test(x.re)) out.re = x.re;   // a reply to another mark's comment
  return out;
}
// Two copies of the same marks (this device and the server, or two devices): the newer change of each wins; removals travel as tombstones
function reviewMerge(a, b){
  const m = new Map();
  [...(a || []), ...(b || [])].map(reviewNorm).filter(Boolean).forEach(x => { const y = m.get(x.id); if (!y || x.upd > y.upd || (x.upd === y.upd && x.del && !y.del)) m.set(x.id, x); });
  return [...m.values()].sort((x, y) => x.p - y.p || x.at - y.at);
}
// Who may do what: anyone in the group adds marks and replies; you change or remove your own; the group's owner removes any
function reviewCan(action, item, me, role){
  if (!REVIEW_ON || !me) return false;
  if (action === "add" || action === "reply") return role === "owner" || role === "member";
  if (action === "edit") return !!item && item.uid === me;
  if (action === "remove") return !!item && (item.uid === me || role === "owner");
  return false;
}
// A PDF's identity for review: the SHA-256 of its bytes (the same file on every member's device has the same key)
async function reviewKey(bytes){ return [...new Uint8Array(await crypto.subtle.digest("SHA-256", bytes))].map(b => b.toString(16).padStart(2, "0")).join(""); }
// Where marks are kept. A store has list(fk, gid), put(item), remove(id), watch(fk, gid, onChange) → stop. This one keeps them in memory (for tests);
// the database store (Supabase, as in GROUP-REVIEW.md) is added when review is switched on.
function reviewMemoryStore(){
  const rows = new Map(), subs = new Set();
  const tell = () => subs.forEach(f => { try { f(); } catch (e) {} });
  return {
    async list(fk, gid){ return [...rows.values()].filter(x => x.fk === fk && x.gid === gid); },
    async put(item){ const x = reviewNorm(item); if (!x) throw new Error("bad mark"); const old = rows.get(x.id); if (!old || x.upd >= old.upd) rows.set(x.id, x); tell(); return x; },
    async remove(id, uid0, upd){ const old = rows.get(id); if (!old) return; rows.set(id, Object.assign({}, old, {del: true, upd, uid: old.uid})); tell(); },
    watch(fk, gid, onChange){ const f = () => onChange(); subs.add(f); return () => subs.delete(f); }
  };
}
/*REVIEW-END*/

(() => {
  const P = typeof SBPRO !== "undefined" ? SBPRO : null; if (!P) return;
  const lib = () => window.SBPDE && SBPDE.lib;
  const isPdfFile = f => !!f && f.kind === "file" && f.revs && f.revs.length && /\.pdf$/i.test(curRev(f).name || f.name);
  const pdfFiles = () => Object.values(state.files || {}).filter(isPdfFile).filter(f => ui.fCourse === "all" || !ui.fCourse ? true : (f.courseId || "") === (ui.fCourse === "general" ? "" : ui.fCourse)).sort((a, b) => a.name.localeCompare(b.name));
  const mb = n => n > 1048576 ? (n / 1048576).toFixed(1) + " MB" : Math.max(1, Math.round(n / 1024)) + " KB";

  /* A dialog of our own (it opens over Files, or over the reader) */
  function dialogOf(id, html){
    let d = document.getElementById(id);
    if (!d) { d = document.createElement("dialog"); d.id = id; d.className = "pdt-dlg"; document.body.appendChild(d); }
    d.innerHTML = html; d.oncancel = e => { e.preventDefault(); if (!d.dataset.busy) d.close(); };
    if (!d.open) { try { d.showModal(); } catch (e) { d.setAttribute("open", ""); } }
    return d;
  }
  const head = (t, sub) => `<div class="sheet-head"><h2>${esc(t)}</h2><button type="button" class="icon-btn" data-pdt="close" aria-label="Close"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>${sub ? `<p class="mini pdt-sub">${sub}</p>` : ""}`;
  // a new file in Files (where Files is open), or a download when this device can't store files
  async function keepFile(bytes, name, type){
    const assets = await getAssets().catch(() => null);
    if (!assets) { await lib().deliver(bytes, name); return false; }
    const cid = ui.fCourse && ui.fCourse !== "all" ? (ui.fCourse === "general" ? "" : ui.fCourse) : "", folder = ui.fFolder || "other";
    const up = await assets.upload(new File([bytes], name, {type}), {type, courseId: cid, folderId: folder});
    if (type === "application/pdf") try { await idbSet("pdf:" + up.id, new Blob([bytes], {type})); } catch (e) {}
    const nf = normFile({id: uid(), name, courseId: cid, folderId: folder, kind: "file", revs: [Object.assign({assetId: up.id, size: up.sizeBytes || bytes.length, type, at: Date.now(), name}, up.localRel ? {localRel: up.localRel} : {})], created: Date.now()});
    applyChanges([{kind: "file", id: nf.id, after: nf}], `${name} added to your files`);
    return nf.id;
  }
  async function deliverAny(bytes, name, type){
    if (inPreview()) { const dl = caps.downloads || await useCap("downloads"); if (!dl) { toast("Downloads aren't available here"); return; } await dl.save({filename: name, data: bytes}); }
    else saveBlob(name, bytes, type);
  }

  /* ---------- Convert ---------- */
  const CONV = {src: null, stop: false, busy: false, n: 0};
  const kindOf = (name, type) => /\.pdf$/i.test(name) || type === "application/pdf" ? "pdf" : /\.docx$/i.test(name) ? "docx" : /\.pptx$/i.test(name) ? "pptx" : /^image\//.test(type || "") || /\.(png|jpe?g|webp|gif|heic|heif)$/i.test(name) ? "img" : "";
  const convSay = (html, bad) => { const m = $("#pdtConvMsg"); if (!m) return; m.innerHTML = html; m.classList.toggle("pdt-bad", !!bad); };
  // the options in a list of files: the course that's open first, then the others, each under its name
  const fileOpts = (list, value) => {
    const name = f => f.courseId && state.courses[f.courseId] ? state.courses[f.courseId].name || state.courses[f.courseId].code || "A course" : "General", here = ui.fCourse && ui.fCourse !== "all" ? (ui.fCourse === "general" ? "" : ui.fCourse) : null, by = new Map();
    list.forEach(f => { const k = f.courseId && state.courses[f.courseId] ? f.courseId : ""; if (!by.has(k)) by.set(k, []); by.get(k).push(f); });
    const opt = f => `<option value="${esc(f.id)}"${f.id === value ? " selected" : ""}>${esc(f.name)}</option>`, ks = [...by.keys()].sort((a, b) => (b === here) - (a === here) || (a === "") - (b === "") || name(by.get(a)[0]).localeCompare(name(by.get(b)[0])));
    return ks.length < 2 ? list.map(opt).join("") : ks.map(k => `<optgroup label="${esc(name(by.get(k)[0]))}">${by.get(k).map(opt).join("")}</optgroup>`).join("");
  };
  // (id, a: the PDF that's open and the version of it that's showing, which is then the one to convert)
  function convertOpen(id, a){
    if (CONV.busy) { toast("Still converting. Stop it first, or wait."); return; }
    convDrop(); CONV.src = null;
    // the student's own files that convert: PDFs, Word, PowerPoint and pictures (a picture makes a PDF)
    const own = Object.values(state.files || {}).filter(f => f && f.kind === "file" && f.revs && f.revs.length && /\.(pdf|docx|pptx|png|jpe?g|webp|gif)$/i.test(curRev(f).name || f.name)).sort((a, b) => a.name.localeCompare(b.name)).slice(0, 500);
    const d = dialogOf("pdtConv", `<div class="sheet">${head("Convert", "PDF to Word or pictures; Word, PowerPoint or pictures to PDF. Done on this device: nothing is uploaded to convert it.")}
      <div class="sheet-body pdt-body">
        <div class="drop pdt-drop" id="pdtDrop"><p style="margin:0 0 10px"><strong>Choose a PDF, a Word or PowerPoint file, or pictures.</strong><span class="mini pdt-dropsay">Or drop them here.</span></p>
          <label class="btn primary">Choose a File<input type="file" class="sr" data-pdt-in accept=".pdf,.docx,.pptx,image/*,application/pdf" multiple></label>
          ${own.length ? `<select data-pdt="pick" aria-label="Or a file in Studyboard"><option value="">Or your files…</option>${fileOpts(own)}</select>` : ""}</div>
        <div id="pdtConvOpts"></div>
      </div><div class="sheet-foot"><p class="mini" id="pdtConvMsg" aria-live="polite"></p><span class="spacer"></span><button type="button" class="btn" data-pdt="close">Close</button><span id="pdtConvGo"></span></div></div>`);
    d.onclose = () => { if (!CONV.busy) convDrop(); };
    const now = id && state.files[id]; if (now) convPick(now, a);
  }
  // the pictures' previews are let go when they're no longer shown
  function convDrop(){ if (CONV.src && CONV.src.urls) CONV.src.urls.forEach(u => { try { URL.revokeObjectURL(u); } catch (e) {} }); }
  function convSet(src){
    convDrop(); CONV.n++; CONV.src = src; const box = $("#pdtDrop"); if (box && !box.classList.contains("small")) { box.classList.add("small"); const l = box.querySelector("label.btn"); if (l) { l.classList.remove("primary"); l.firstChild.textContent = "Choose Another"; } }
    if (src.kind === "img") { src.files = src.files.slice().sort((a, b) => a.name.localeCompare(b.name, undefined, {numeric: true})); src.urls = src.files.map(f => URL.createObjectURL(f)); }
    convSay(""); convertOptions();
  }
  // one of the student's own files, as it is now (a: or this version of it)
  async function convPick(f, a){
    if (!f) return;
    if (CONV.busy) { toast("Still converting. Stop it first, or wait."); return; }
    const rev = (a && (f.revs || []).find(r => r.assetId === a)) || curRev(f), ext = (/\.[a-z0-9]+$/i.exec(rev.name || "") || [""])[0], nm = f.name && ext && !f.name.toLowerCase().endsWith(ext.toLowerCase()) ? f.name + ext : f.name || rev.name, kind = kindOf(rev.name || f.name, rev.type), bytes = async () => lib().pdfBytesOf(rev.assetId);
    // a picture is drawn from the file itself (imagesToPdf reads each one as an image), so its bytes are fetched first
    if (kind === "img") {
      try { const b = await bytes(); convSet({kind, files: [new File([b], nm, {type: rev.type || (/\.png$/i.test(nm) ? "image/png" : "image/jpeg")})], bytes: async () => b}); }
      catch (err) { convSay("Couldn't open that picture here.", true); }
      return;
    }
    convSet({kind, files: [{name: nm}], bytes, pending: kind === "pdf" ? (Array.isArray(f.pe) ? f.pe : []).filter(e => e && e.a === rev.assetId) : []});
  }
  const upIco = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5M6 11l6-6 6 6"/></svg>', downIco = upIco.replace("M12 19V5M6 11l6-6 6 6", "M12 5v14M6 13l6 6 6-6"), xIco = upIco.replace("M12 19V5M6 11l6-6 6 6", "M6 6l12 12M18 6L6 18");
  // (a scan's words are read on this device, as Recognize Text does)
  const canRead = () => { try { return !!(lib() && lib().ocrHere && lib().ocrHere()); } catch (e) { return false; } };
  const HOW_NOTE = {
    get flow(){ return `Keeps headings, lists, tables, columns, links, colors, pictures, the header and page numbers. Charts and drawings come as pictures.${canRead() ? " Scanned pages are read on this device." : ""}`; },
    same: "Each page's lines, boxes and pictures are one picture behind the text, so they can't be changed. Scanned pages stay pictures: choose Easy to Edit to get their words."
  };
  function convertOptions(){
    const box = $("#pdtConvOpts"), s = CONV.src; if (!box || !s) return;
    // (at the foot, so it's in view however long the choices are)
    const go = $("#pdtConvGo"); if (go) go.innerHTML = `<button type="button" class="btn primary" data-pdt="go">${s.kind === "pdf" ? "Convert and Download" : "Make the PDF"}</button>`;
    const many = s.files.length > 1, label = s.kind === "img" && many ? `${s.files.length} pictures` : s.files[0].name;
    const pages = `<label class="f"><span class="lh">Pages</span><input type="text" data-pdt="pages" placeholder="All, or 1-3, 5" style="width:10em"></label>`;
    if (s.kind === "pdf") box.innerHTML = `<p class="pdt-file"><b>${esc(label)}</b></p>
      <fieldset class="pde-radios"><legend class="lh">Make</legend><label class="pde-chk"><input type="radio" name="pdtTo" value="docx" checked> A Word document (.docx) you can edit</label>
        <label class="pde-chk"><input type="radio" name="pdtTo" value="png"> Pictures of the pages (PNG)</label><label class="pde-chk"><input type="radio" name="pdtTo" value="jpg"> Pictures of the pages (JPEG, smaller)</label></fieldset>
      <fieldset class="pde-radios" data-pdt-for="docx"><legend class="lh">How it should come out</legend><label class="pde-chk"><input type="radio" name="pdtHow" value="flow" checked> Easy to Edit: paragraphs, lists and tables that move as you type</label>
        <label class="pde-chk"><input type="radio" name="pdtHow" value="same"> Looks the Same: every line stays in its place, for small changes</label></fieldset>
      <div class="pde-row2">${pages}${canRead() ? `<label class="f" data-pdt-for="docx"><span class="lh">Language of scanned pages</span><select data-pdt="lang">${SBOCR.LANGS.map(([k, n]) => `<option value="${k}"${k === lib().ocrLang() ? " selected" : ""}>${esc(n)}</option>`).join("")}</select></label>` : ""}<label class="f" data-pdt-for="pic" hidden><span class="lh">Picture sharpness</span><select data-pdt="dpi"><option value="72">Screen (72 dpi)</option><option value="150" selected>Good (150 dpi)</option><option value="300">Print (300 dpi)</option></select></label></div>
      <p class="mini" data-pdt-for="docx" id="pdtHowNote">${esc(HOW_NOTE.flow)}</p>
      <p class="mini" data-pdt-for="pic" hidden>Several pages come as one ZIP.</p>`;
    else if (s.kind === "img") box.innerHTML = `<p class="pdt-file"><b>${esc(label)}</b></p>
      <ol class="pdt-pics">${s.files.map((f, k) => `<li><img src="${esc(s.urls[k])}" alt=""><span class="pdt-pn">${esc(f.name)}</span>${many ? `<button type="button" class="icon-btn" data-pdt="up" data-n="${k}" aria-label="Move ${esc(f.name)} Up"${k ? "" : " disabled"}>${upIco}</button><button type="button" class="icon-btn" data-pdt="down" data-n="${k}" aria-label="Move ${esc(f.name)} Down"${k < s.files.length - 1 ? "" : " disabled"}>${downIco}</button><button type="button" class="icon-btn" data-pdt="out" data-n="${k}" aria-label="Take Out ${esc(f.name)}">${xIco}</button>` : ""}</li>`).join("")}</ol>
      <p class="mini">Makes a PDF with one picture on each page, in this order.${window.SBPDE && SBPDE.scan && !P.locked() ? ` Photos of paper? <button type="button" class="link-btn" data-pdt="scan">Scan to PDF</button> also straightens and crops them.` : ""}</p>
      <div class="row-actions"><label class="btn">Add More Pictures<input type="file" class="sr" data-pdt-more accept="image/*" multiple></label></div>`;
    else box.innerHTML = `<p class="pdt-file"><b>${esc(label)}</b></p><p class="mini">Makes a PDF${s.kind === "docx" ? " from the document's text, headings, lists, tables, pictures, footnotes, header and page numbers, with its spacing and margins" : ", one page per slide, with each slide's text, pictures, background and colored boxes"}. It's close to the original but not exact: fonts become standard ones${s.kind === "docx" ? ", so lines can break in other places" : ", and shapes and effects are simplified"}.</p>`;
  }
  // "1-3, 5" as page numbers (all when empty; none when nothing typed is a page of this PDF). "3-1" means 1-3
  const pageList = (txt, n) => { const out = new Set(); String(txt || "").replace(/\s*[-–—]\s*/g, "-").split(/[,;\s]+/).forEach(part => { const m = part.trim().match(/^(\d+)\s*(?:-\s*(\d+)?)?$/); if (!m) return; let a = Number(m[1]), b = /-/.test(part) ? Number(m[2] || n) : a; if (b < a) [a, b] = [b, a]; for (let k = Math.max(1, a); k <= Math.min(n, b); k++) out.add(k); }); return out.size ? [...out].sort((a, b) => a - b) : String(txt || "").trim() ? [] : Array.from({length: n}, (_, i) => i + 1); };
  // Pictures of pages: at most this many pages and pixels at once, and each picture no bigger than a phone's canvas allows
  const PIC_PAGES = 200, PIC_PX = 400e6, CANVAS_PX = 16e6, CANVAS_SIDE = 8192;
  // a PDF opened for converting; one with a password asks for it (null: not given)
  async function openPdf(bytes, opts){
    await loadPdfJs(); let pw = null;
    for (let tries = 0; ; tries++) {
      try { return await window.pdfjsLib.getDocument(Object.assign({data: bytes.slice()}, PDF_OPTS, opts || {}, pw ? {password: pw} : {})).promise; }
      catch (err) {
        if (!(err && err.name === "PasswordException")) throw new Error("Couldn't read that PDF. It may be damaged.");
        if (tries >= 3) throw new Error("That password didn't work. Check it and try again.");
        pw = await askBox({title: tries ? "That Password Didn't Work" : "This PDF Has a Password", text: "Type its password to convert it.", input: {label: "Password", type: "password", max: 128}, yes: "Open", no: "Cancel"}); if (pw == null || !pw) return null;
      }
    }
  }
  async function convertGo(){
    const s = CONV.src, n0 = CONV.n, go = document.querySelector('#pdtConv [data-pdt="go"]'); if (!s || CONV.busy) return;
    const say = (t, bad) => { if (CONV.n === n0) convSay(t, bad); }, spin = '<span class="ai-spin" aria-hidden="true"></span> ', stop = ' <button type="button" class="btn small" data-pdt="stop">Stop</button>';
    const to = (document.querySelector('#pdtConv input[name="pdtTo"]:checked') || {}).value, range = (document.querySelector('#pdtConv [data-pdt="pages"]') || {}).value, dpi = Number((document.querySelector('#pdtConv [data-pdt="dpi"]') || {}).value) || 150, dlg = document.getElementById("pdtConv");
    if (go) go.disabled = true; CONV.stop = false; CONV.busy = true; dlg.dataset.busy = "1"; let doc = null;
    try {
      if (s.kind === "pdf") {
        say(spin + "Opening the PDF…"); let bytes = await s.bytes(0);
        // edits waiting on one of your own PDFs come along
        if (s.pending && s.pending.length) bytes = (await bakeAll(bytes, s.pending.map(e => Object.assign({}, e)), {})).bytes;
        doc = await openPdf(bytes, {fontExtraProperties: true}); if (!doc) { say("This PDF needs its password to convert."); return; }
        const pages = pageList(range, doc.numPages), base = s.files[0].name.replace(/\.pdf$/i, "");
        if (!pages.length) { say(`Those pages aren't in this PDF. It has ${doc.numPages} page${doc.numPages === 1 ? "" : "s"}.`, true); return; }
        if (to === "docx") {
          const same = (document.querySelector('#pdtConv input[name="pdtHow"]:checked') || {}).value === "same", lang = (document.querySelector('#pdtConv [data-pdt="lang"]') || {}).value, plus = await lib().loadPlus(), texts = [], unread = [], weak = [];
          for (const n of pages) {
            if (CONV.stop) break; const where = `page ${n}${pages.length > 1 ? ` (${texts.length + 1} of ${pages.length})` : ""}`; say(`${spin}Reading ${where}…${stop}`); const ab = new AbortController();
            const read = canRead() && !same ? async () => {
              const tick = setInterval(() => { if (CONV.stop) ab.abort(); }, 150); say(`${spin}Page ${n} is a scan. Reading its words on this device…${stop}`);
              try { const r = (await lib().ocrRead(doc, [n], null, ab.signal, {by: "here", lang: lang || "eng"}))[0]; if (r && r.weak) weak.push(n); return r; } catch (err) { if (!CONV.stop) unread.push(n); return null; } finally { clearInterval(tick); }
            } : null;
            const page = await doc.getPage(n); texts.push(await pdfPieces(page, {plus, read, same})); page.cleanup();
          }
          if (CONV.stop) { say("Stopped. Nothing was downloaded."); return; }
          const type = "application/vnd.openxmlformats-officedocument.wordprocessingml.document", many = (ns, one, more) => `Page${ns.length === 1 ? "" : "s"} ${esc(listOf(ns))} ${ns.length === 1 ? one : more}`, scans = pages.filter((n, k) => texts[k].scan), bare = pages.filter((n, k) => !texts[k].length && !(texts[k].put || []).length && !texts[k].back);
          if (same) {
            if (!texts.some(t => t.length)) { say(scans.length ? "This PDF is a scan, so there's no text to put in its place. Choose Easy to Edit to read its words." : "This PDF has no text to put in a Word file.", true); return; }
            const meter = document.createElement("canvas").getContext("2d"), fit = (t, font, size, b, i) => { meter.font = `${i ? "italic " : ""}${b ? "bold " : ""}100px "${font}", ${/Times|Georgia|Cambria|Garamond/.test(font) ? "serif" : /Courier/.test(font) ? "monospace" : "sans-serif"}`; return meter.measureText(t).width * size / 100; };
            await deliverAny(zipMany(pdtSameFiles(texts, fit)), base + ".docx", type); say(`Made ${esc(base)}.docx, with every line in its place.${scans.length ? " " + many(scans, "is a scan, so it's a picture.", "are scans, so they're pictures.") : ""}`); return;
          }
          const info = {}, blocks = pdtParagraphs(texts, info);
          if (!blocks.some(b => b.t || b.pic)) { say(unread.length ? "Couldn't read this scan's words. Check your connection and try again." : canRead() ? "No words found in this PDF." : "This PDF has no text to put in a Word file. For a scan, open it and use Recognize Text first.", true); return; }
          const count = (k, one, more) => k ? `${k} ${k === 1 ? one : more}` : "", pics = blocks.reduce((n, b) => n + (b.pic ? 1 + (b.more || []).length : (b.float || []).length), 0), tables = blocks.filter(b => b.rows || (b.cells && b.cells.length > 1)).length, with_ = [count(tables, "table", "tables"), count(pics, "picture", "pictures")].filter(Boolean).join(" and ");
          await deliverAny(zipMany(pdtDocxFiles(blocks, info)), base + ".docx", type);
          const wide = texts.filter(t => t.W > t.H * 1.2).length > texts.length / 2, gone = bare.filter(n => !unread.includes(n)), red = scans.filter(n => !bare.includes(n));
          say(`Made ${esc(base)}.docx${with_ ? `, with ${with_}` : ""}.${red.length ? ` ${many(red, "was a scan", "were scans")}, read on this device: check names and numbers.` : ""}${weak.length ? ` ${many(weak, "was hard to read.", "were hard to read.")}` : ""}${unread.length ? ` ${many(unread, "couldn't be read, so it's blank.", "couldn't be read, so they're blank.")}` : ""}${gone.length ? ` ${many(gone, canRead() ? "has no words." : "has no text (a scan?), so it's blank.", canRead() ? "have no words." : "have no text (scans?), so they're blank.")}` : ""}${wide && pics ? " For slides, Looks the Same keeps everything in its place." : ""}`);
        } else {
          const files = [], v1 = (await doc.getPage(pages[0])).getViewport({scale: dpi / 72});
          if (pages.length > PIC_PAGES || pages.length * v1.width * v1.height > PIC_PX) { say(`That's too many pictures at once (${pages.length} page${pages.length === 1 ? "" : "s"} at ${dpi} dpi). Pick fewer pages or a lower sharpness.`, true); return; }
          for (const n of pages) {
            if (CONV.stop) break;
            say(`${spin}Drawing page ${n} (${files.length + 1} of ${pages.length})…${stop}`);
            const page = await doc.getPage(n), v0 = page.getViewport({scale: 1}), k = Math.min(dpi / 72, Math.sqrt(CANVAS_PX / (v0.width * v0.height)), CANVAS_SIDE / Math.max(v0.width, v0.height));
            const vp = page.getViewport({scale: k}), cv = document.createElement("canvas"); cv.width = Math.round(vp.width); cv.height = Math.round(vp.height);
            const ctx = cv.getContext("2d"); ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, cv.width, cv.height); await page.render({canvasContext: ctx, viewport: vp}).promise;
            const blob = await new Promise(res => cv.toBlob(res, to === "jpg" ? "image/jpeg" : "image/png", 0.88)); cv.width = cv.height = 0;
            if (!blob) throw new Error(`Couldn't draw page ${n}. Try a lower sharpness.`);
            files.push({name: `${base} p${String(n).padStart(String(doc.numPages).length, "0")}.${to}`, data: new Uint8Array(await blob.arrayBuffer())});
          }
          if (CONV.stop) { say("Stopped. Nothing was downloaded."); return; }
          if (files.length === 1) await deliverAny(files[0].data, files[0].name, to === "jpg" ? "image/jpeg" : "image/png");
          else await deliverAny(zipMany(files), base + " pages.zip", "application/zip");
          say(`Made ${files.length} picture${files.length === 1 ? "" : "s"}${files.length > 1 ? `, in ${esc(base)} pages.zip` : ""}.`);
        }
        return;
      }
      say(spin + "Making the PDF…");
      const L = await lib().loadLib(), out = s.kind === "docx" ? await docxToPdf(L, await s.bytes(0)) : s.kind === "pptx" ? await pptxToPdf(L, await s.bytes(0)) : await imagesToPdf(L, s, k => say(`${spin}Adding picture ${k + 1} of ${s.files.length}…${stop}`));
      if (!out) { say("Stopped. Nothing was made."); return; }
      const name = (s.files.length > 1 ? "Pictures" : s.files[0].name.replace(/\.(docx|pptx|png|jpe?g|webp|gif|heic|heif)$/i, "")) + ".pdf";
      const kept = await keepFile(out.bytes, name, "application/pdf");
      say(`${kept ? "Added" : "Downloaded"} ${esc(name)} (${out.pages} page${out.pages === 1 ? "" : "s"})${kept ? ` to your files. <button type="button" class="btn small" data-pdt="openfile" data-id="${esc(kept)}">Open It</button>` : ""}${out.note ? `<br>${esc(out.note)}.` : ""}`);
    } catch (err) { say(esc((err && err.message) || "Couldn't convert that file."), true); }
    finally { CONV.busy = false; delete dlg.dataset.busy; if (doc) try { doc.destroy(); } catch (e) {} if (go) go.disabled = false; if (CONV.n !== n0) { const g2 = document.querySelector('#pdtConv [data-pdt="go"]'); if (g2) g2.disabled = false; } if (!dlg.open) convDrop(); }
  }
  // 1, 2, 3, 7 as "1-3 and 7"
  const listOf = ns => { const out = []; ns.forEach(n => { const l = out[out.length - 1]; if (l && l[1] === n - 1) l[1] = n; else out.push([n, n]); }); const t = out.map(([a, b]) => a === b ? String(a) : `${a}-${b}`); return t.length < 2 ? t.join("") : t.slice(0, -1).join(", ") + " and " + t[t.length - 1]; };
  /* One page of a PDF for pdtParagraphs: its pieces of text as the page is read (with form answers, and the words of a scan), and what's
     drawn between them, worked out by 99-pdf-word.js. o: {plus: that file, read(page): a scan's lines, same: for pdtSameFiles} */
  async function pdfPieces(page, o){
    const vp = page.getViewport({scale: 1}), VT = vp.transform, OPS = window.pdfjsLib.OPS, plus = o.plus, near = (a, b) => Math.abs((a - b + 540) % 360 - 180) < 8;
    const mul = (m, n) => [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3], m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]];
    const tc = await page.getTextContent(), ol = await page.getOperatorList().catch(() => null), notes = await page.getAnnotations().catch(() => []), fonts = {};
    for (const it of tc.items) if (it.fontName && !(it.fontName in fonts)) { fonts[it.fontName] = null; try { if (page.commonObjs.has(it.fontName)) fonts[it.fontName] = page.commonObjs.get(it.fontName); } catch (e) {} }
    let its = tc.items.filter(it => typeof it.str === "string" && it.str.trim()).map(it => {
      const m = mul(VT, it.transform), f = fonts[it.fontName] || {}, name = String(f.name || "").replace(/^[A-Z]{6}\+/, ""), css = (tc.styles[it.fontName] || {}).fontFamily || "", fam = pdeFamOf(name) || (css === "monospace" ? "c" : css === "serif" ? "t" : "h");
      return {str: it.str, x: m[4], y: m[5], ang: (Math.round(Math.atan2(m[1], m[0]) * 180 / Math.PI) + 360) % 360, w: it.width || 0, fs: Math.round((Math.hypot(it.transform[2], it.transform[3]) || 11) * 100) / 100, f: fam, fn: name, b: /bold|black|heavy|semibold|demi/i.test(name) || !!f.bold, i: /italic|oblique/i.test(name) || !!f.italic, t3: !!f.isType3Font};
    });
    // a page with no words of its own, or only signs that aren't letters (the PDF doesn't say which they are), is read from its picture
    const said = its.map(it => it.str).join("").replace(/\s/g, ""), odd = (said.match(/[\ufffd\ue000-\uf8ff\u0000-\u001f]/g) || []).length; let scan = null;
    if (o.read && (said.length < 3 || (said.length > 20 && odd > said.length * 0.3)) && ol && ol.fnArray.length > 3) { scan = await o.read(page); if (scan && scan.lines.length) its = scanPieces(scan.lines, vp); }
    // a page whose words run up, down or upside down is turned to read; a few words set sideways on an upright page (a stamp in the margin) are left out
    const len = a => its.filter(it => near(it.ang, a)).reduce((s, it) => s + it.str.length, 0), all = its.reduce((s, it) => s + it.str.length, 0), turn = [0, 90, 180, 270].sort((a, b) => len(b) - len(a))[0];
    let w = vp.width, h = vp.height; const M = turn === 90 ? [0, -1, 1, 0, 0, w] : turn === 180 ? [-1, 0, 0, -1, w, h] : turn === 270 ? [0, 1, -1, 0, h, 0] : [1, 0, 0, 1, 0, 0], V2 = mul(M, VT), pt = (x, y) => [M[0] * x + M[2] * y + M[4], M[1] * x + M[3] * y + M[5]];
    if (len(turn) > all * 0.8) its = its.filter(it => near(it.ang, turn));
    if (turn === 90 || turn === 270) [w, h] = [h, w];
    its.forEach(it => { [it.x, it.y] = pt(it.x, it.y); it.y = h - it.y; delete it.ang; });
    const tilt = scan ? scanLevel(its, w, h) : 0;
    const place = (x, y) => { const q = [V2[0] * x + V2[2] * y + V2[4], V2[1] * x + V2[3] * y + V2[5]]; return [q[0], h - q[1]]; }, boxOf = ps => { const q = ps.map(p => place(p[0], p[1])); return {x0: Math.min(...q.map(p => p[0])), x1: Math.max(...q.map(p => p[0])), y0: Math.min(...q.map(p => p[1])), y1: Math.max(...q.map(p => p[1]))}; };
    const {marks, more} = pageNotes(notes, boxOf);
    more.filter(t => t.tick).forEach(t => { const q = its.concat(more).filter(it => !it.tick && Math.abs(it.y + it.fs * 0.35 - t.y - t.fs * 0.35) < Math.max(it.fs, t.fs) * 0.6).sort((a, b) => Math.abs(a.x - t.x) - Math.abs(b.x - t.x))[0]; if (q) { t.y = q.y; t.fs = q.fs; } delete t.tick; }); its.push(...more);
    const T = {rows: pdtRows, runs: pdtSegRuns, text: pdtSegText, add: pdtAddRuns, wide: pdtWide}; let G = ol ? plus.draw(ol, OPS, V2, w, h, n => { let f = fonts[n]; if (f === undefined) { try { f = page.commonObjs.has(n) ? page.commonObjs.get(n) : null; } catch (e) { f = null; } } return (f && f.fontMatrix && f.fontMatrix[0]) || 0.001; }) : {lines: [], fills: [], shapes: [], pics: [], inks: []};
    const see = async k => { const v2 = page.getViewport({scale: k, rotation: (page.rotate + 360 - turn) % 360}), cv = document.createElement("canvas"); cv.width = Math.round(v2.width); cv.height = Math.round(v2.height); const cx = cv.getContext("2d", {willReadFrequently: true}); cx.fillStyle = "#fff"; cx.fillRect(0, 0, cv.width, cv.height);
      return {cv, cx, draw: async () => { await page.render({canvasContext: cx, viewport: v2}).promise; if (Math.abs(tilt) < 0.0015) return; const c = document.createElement("canvas"); c.width = cv.width; c.height = cv.height; c.getContext("2d").drawImage(cv, 0, 0); cx.save(); cx.fillStyle = "#fff"; cx.fillRect(0, 0, c.width, c.height); cx.translate(c.width / 2, c.height / 2); cx.rotate(-tilt); cx.drawImage(c, -c.width / 2, -c.height / 2); cx.restore(); c.width = c.height = 0; }}; };
    const blobOf = async (c, big) => { const to = (t, q) => new Promise(res => c.toBlob(res, t, q)); let b = await to("image/png"); if (b && b.size > big) b = await to("image/jpeg", 0.9) || b; return b ? {data: new Uint8Array(await b.arrayBuffer()), type: b.type} : null; };
    if (o.same) {
      // the page without its words: PDF.js draws them with these two, which do nothing here
      const {cv, cx, draw} = await see(Math.min(2.2, Math.sqrt(12e6 / (w * h)))); if (!scan) cx.fillText = cx.strokeText = () => {}; await draw();
      plus.spaced(its, G.inks); plus.paint(its, G.inks, T); plus.marks(its, marks.filter(m => m.href), T); its = scan ? [] : its.filter(it => !it.t3 && !it.hide); delete cx.fillText; delete cx.strokeText;
      const sm = document.createElement("canvas"); sm.width = 240; sm.height = Math.round(240 * h / w); const sx = sm.getContext("2d"); sx.drawImage(cv, 0, 0, sm.width, sm.height); const d = sx.getImageData(0, 0, sm.width, sm.height).data; let bare = true; for (let i = 0; i < d.length && bare; i += 4) if (d[i] < 250 || d[i + 1] < 250 || d[i + 2] < 250) bare = false;
      const back = bare ? null : await blobOf(cv, 900000); cv.width = cv.height = sm.width = sm.height = 0; return Object.assign(its, {W: w, H: h, back, scan: !!scan || (!its.length && !!back)});
    }
    let shot = null; if (scan) { const s1 = await see(2); await s1.draw(); G = plus.scan(s1.cx.getImageData(0, 0, s1.cv.width, s1.cv.height).data, s1.cv.width, s1.cv.height, 2, its, h); s1.cv.width = s1.cv.height = 0; }
    const {put, bands} = plus.page(G, its, w, h, T, marks);
    const pics = put.filter(p => p.pic);
    if (pics.length) {
      const k = Math.min(2.5, Math.sqrt(12e6 / (w * h))); shot = await see(k); await shot.draw();
      for (const b of pics) {
        const x0 = Math.max(0, b.x0 - 1), x1 = Math.min(w, b.x1 + 1), y0 = Math.max(0, b.y0 - 1), y1 = Math.min(h, b.y1 + 1), c = document.createElement("canvas"); c.width = Math.max(1, Math.round((x1 - x0) * k)); c.height = Math.max(1, Math.round((y1 - y0) * k)); c.getContext("2d").drawImage(shot.cv, Math.round(x0 * k), Math.round((h - y1) * k), c.width, c.height, 0, 0, c.width, c.height);
        Object.assign(b, {w: x1 - x0, h: y1 - y0}, await blobOf(c, 700000)); c.width = c.height = 0;
      }
      shot.cv.width = shot.cv.height = 0;
    }
    return Object.assign(its, {W: w, H: h, put: put.filter(p => !p.pic || p.data), bands, read: scan, scan: !!scan});
  }
  // what's been added to a page with a PDF reader: links, highlights and lines on its words (marks), and typed answers and notes (more: pieces of text)
  function pageNotes(notes, boxOf){
    const marks = [], more = [], hex = c => c && c.length >= 3 ? [c[0], c[1], c[2]].map(v => Math.round(v).toString(16).padStart(2, "0")).join("") : "";
    const quads = a => { const q = a.quadPoints, out = []; if (q && q.length && typeof q[0] === "number") for (let i = 0; i + 7 < q.length; i += 8) out.push(boxOf([[q[i], q[i + 1]], [q[i + 2], q[i + 3]], [q[i + 4], q[i + 5]], [q[i + 6], q[i + 7]]])); return out.length ? out : [boxOf([[a.rect[0], a.rect[1]], [a.rect[2], a.rect[3]], [a.rect[0], a.rect[3]], [a.rect[2], a.rect[1]]])]; };
    const words = (t, b, fs, multi) => { const lines = []; String(t).split(/\r\n?|\n/).forEach(l => { const room = Math.max(4, (b.x1 - b.x0 - 4) / (fs * 0.5)); if (!multi) { lines.push(l); return; } let cur = ""; l.split(/\s+/).forEach(w => { if (cur && pdtWide(cur + " " + w) * 0.95 > room) { lines.push(cur); cur = w; } else cur = cur ? cur + " " + w : w; }); lines.push(cur); }); lines.forEach((l, k) => { if (l.trim()) more.push({str: l, x: b.x0 + 2, y: multi || lines.length > 1 ? b.y1 - fs * (1.05 + k * 1.16) : (b.y0 + b.y1) / 2 - fs * 0.35, w: Math.min(b.x1 - b.x0 - 4, pdtWide(l) * fs * 0.5), fs, f: "h", fn: "", b: false, i: false}); }); };
    notes.forEach(a => {
      if (!a || !a.rect || (a.annotationFlags & 34) || a.hidden || a.noView) return; const size = (a.defaultAppearanceData || {}).fontSize || 0;
      if (a.subtype === "Link") { const u = a.url || a.unsafeUrl; if (u && /^(https?:|mailto:|tel:)/i.test(u)) quads(a).forEach(b => marks.push(Object.assign(b, {href: u}))); }
      else if (a.subtype === "Highlight") quads(a).forEach(b => marks.push(Object.assign(b, {hl: hex(a.color) || "ffff00"}))); else if (a.subtype === "Underline" || a.subtype === "Squiggly") quads(a).forEach(b => marks.push(Object.assign(b, {u: true}))); else if (a.subtype === "StrikeOut") quads(a).forEach(b => marks.push(Object.assign(b, {st: true})));
      else if (a.subtype === "FreeText") { const t = (a.contentsObj && a.contentsObj.str) || a.contents || "", b = quads(a)[0]; if (t.trim()) words(t, b, size || 11, true); }
      else if (a.subtype === "Widget") {
        const b = quads(a)[0], v = a.fieldValue, h = b.y1 - b.y0;
        if (a.checkBox || a.radioButton) { const on = v != null && v !== "Off" && v === (a.checkBox ? a.exportValue : a.buttonValue); more.push({str: on ? "\u2612" : "\u2610", x: b.x0, y: b.y0 + h * 0.15, w: Math.min(h, b.x1 - b.x0), fs: Math.max(7, Math.min(14, h)), f: "h", fn: "", b: false, i: false, tick: true}); return; }
        if (!/^(Tx|Ch)$/.test(a.fieldType || "") || v == null || a.password) return; const vs = [].concat(v).map(x => { const q = (a.options || []).find(q => q.exportValue === x); return q ? q.displayValue : x; }).filter(x => typeof x === "string" && x.trim()); if (vs.length) words(vs.join(", "), b, size || Math.max(6, Math.min(12, h * 0.65)), !!a.multiLine);
      }
    });
    return {marks, more};
  }
  // a scan's lines as pieces of text: cut where there's a wide gap (columns, a table's cells), in sizes that are the same for the same text
  function scanPieces(lines, vp){
    const sizes = lines.flatMap(l => Array.from({length: l.t.length}, () => l.fs)), mid = pdtMode(sizes, 0.5) || 11;
    return lines.flatMap(l => {
      const fs = Math.abs(l.fs - mid) < mid * 0.2 ? mid : Math.round(l.fs * 2) / 2, a = l.r * Math.PI / 180, out = []; let cur = null; const ws = l.ws && l.ws.length ? l.ws : [[l.t, 0, l.w]];
      ws.forEach(([t, x0, x1]) => { if (cur && x0 - cur.e < fs * 1.5) { cur.t += " " + t; cur.e = x1; } else { cur = {t, s: x0, e: x1}; out.push(cur); } });
      return out.map(c => { const p = vp.convertToViewportPoint(l.o[0] + Math.cos(a) * c.s, l.o[1] + Math.sin(a) * c.s), q = vp.convertToViewportPoint(l.o[0] + Math.cos(a) * c.e, l.o[1] + Math.sin(a) * c.e), d = (Math.atan2(q[1] - p[1], q[0] - p[0]) * 180 / Math.PI + 360) % 360; return {str: c.t, x: p[0], y: p[1], ang: d, w: c.e - c.s, fs, f: "t", fn: "", b: false, i: false, tilt: (d + 45) % 90 - 45}; });
    });
  }
  // a page scanned a little crooked: its lines are made level
  function scanLevel(its, W, H){
    const t = its.filter(it => it.w > 60).map(it => it.tilt).sort((a, b) => a - b), a = (t[t.length >> 1] || 0) * Math.PI / 180; its.forEach(it => { delete it.tilt; if (Math.abs(a) < 0.0015) return; const x = it.x - W / 2, y = it.y - H / 2; it.x = W / 2 + x * Math.cos(a) - y * Math.sin(a); it.y = H / 2 + x * Math.sin(a) + y * Math.cos(a); });
    // (and their left edges, which a scan makes a little uneven)
    its.forEach(it => { const same = its.filter(q => Math.abs(q.x - it.x) < 2.5); if (same.length > 2) it.to = same.map(q => q.x).sort((p, q) => p - q)[same.length >> 1]; }); its.forEach(it => { if (it.to != null) { it.x = it.to; delete it.to; } });
    return a;
  }
  // Laying out styled words on pages (for Word and PowerPoint): fonts, wrapping, tabs, and letters the built-in fonts don't have
  // (small raised or lowered numbers, Greek, Cyrillic and math from the app's own fonts, any other script as a picture of the words)
  const SUBS = {"₀": "0", "₁": "1", "₂": "2", "₃": "3", "₄": "4", "₅": "5", "₆": "6", "₇": "7", "₈": "8", "₉": "9", "₊": "+", "₋": "-", "₍": "(", "₎": ")", "ₙ": "n", "ₓ": "x"}, SUPS = {"⁰": "0", "⁴": "4", "⁵": "5", "⁶": "6", "⁷": "7", "⁸": "8", "⁹": "9", "⁺": "+", "⁻": "-", "⁽": "(", "⁾": ")", "ⁿ": "n", "ⁱ": "i"};
  // a font not in the PDF's fourteen: how much bigger or smaller its stand-in is drawn, so lines come out about as long as they were, and how tall its lines are
  const FONT_FIT = [[/calibri|carlito|candara/i, 0.925, 1.22], [/aptos/i, 0.97, 1.27], [/cambria|caladea/i, 1.04, 1.17], [/georgia|gelasio/i, 1.09, 1.14], [/garamond/i, 0.93, 1.13], [/verdana|dejavu sans/i, 1.13, 1.21], [/tahoma|segoe|open sans/i, 1.02, 1.3], [/book ?antiqua|palatino/i, 1.06, 1.3], [/century ?gothic/i, 1.08, 1.2]];
  const fontFit = n => FONT_FIT.find(([re]) => re.test(n || "")) || [null, 1, 1.15];
  async function layoutKit(L, doc){
    const fonts = {}, shots = new Map(); let drawn = 0, kit = false;
    // (k: a built-in font, or "h", "t" or "s", the app's own for the letters those don't have, which go in the file with the letters used)
    const f = async k => { if (!fonts[k]) { if (L.StandardFonts[k]) fonts[k] = await doc.embedFont(L.StandardFonts[k]); else { const m = await lib().moreFonts([k]); if (!kit) { doc.registerFontkit(pdeFontkit(m.fontkit)); kit = true; } fonts[k] = await doc.embedFont(m.more[k], {subset: true}); } } return fonts[k]; };
    const fontFor = async r => { const fam = r.serif ? "t" : pdeFamOf(r.font) || "h", bi = r.b && r.i ? "BoldOblique" : r.b ? "Bold" : r.i ? "Oblique" : ""; return f(fam === "t" ? "TimesRoman" + (r.b && r.i ? "BoldItalic" : r.b ? "Bold" : r.i ? "Italic" : "") : (fam === "c" ? "Courier" : "Helvetica") + bi); };
    // how wide words are drawn: letter by letter (the font's own measure draws some pairs closer together than they end up)
    const ws = new Map(), wideOf = (ft, t, size) => { let m = ws.get(ft); if (!m) ws.set(ft, m = {}); let n = 0; for (const ch of t) n += ch in m ? m[ch] : (m[ch] = ft.widthOfTextAtSize(ch, 1000)); return n * size / 1000; };
    const rgb = hex => { const m = /^#?([0-9a-f]{6})$/i.exec(hex || ""); const v = m ? parseInt(m[1], 16) : 0; return L.rgb((v >> 16 & 255) / 255, (v >> 8 & 255) / 255, (v & 255) / 255); };
    // words no font here has, drawn by the browser as a picture
    async function shot(t, tk, size){
      const key = [t, tk.b, tk.i, tk.col, Math.round(size), pdeFamOf(tk.font)].join("|"); if (shots.has(key)) return shots.get(key);
      const k = 4, cv = document.createElement("canvas"), cx = cv.getContext("2d"), css = `${tk.i ? "italic " : ""}${tk.b ? "bold " : ""}${size * k}px ${pdeFamOf(tk.font) === "t" ? "serif" : pdeFamOf(tk.font) === "c" ? "monospace" : "sans-serif"}`;
      cx.font = css; const w = Math.max(1, cx.measureText(t).width); cv.width = Math.ceil(w) + 4; cv.height = Math.ceil(size * k * 1.4); const c2 = cv.getContext("2d"); c2.font = css; c2.fillStyle = "#" + (/^#?([0-9a-f]{6})$/i.exec(tk.col || "") || [0, "000000"])[1]; c2.textBaseline = "alphabetic"; c2.fillText(t, 1, size * k * 1.05);
      const blob = await new Promise(res => cv.toBlob(res, "image/png")), img = await doc.embedPng(new Uint8Array(await blob.arrayBuffer())), out = {img, w: w / k, iw: cv.width / k, ih: cv.height / k, up: size * 0.35}; cv.width = cv.height = 0; drawn++; shots.set(key, out); return out;
    }
    // one piece of text as parts that are each drawn in one font
    async function parts(tk, base){
      const fit = fontFit(tk.font), nom = tk.sz || base, main = await fontFor(tk), groups = []; const add = (kind, ch, va) => { const g = groups[groups.length - 1]; if (g && g.kind === kind && g.va === va) g.t += ch; else groups.push({kind, t: ch, va}); };
      for (const ch of pdeTidy(tk.t)) {
        if (SUBS[ch]) add("win", SUBS[ch], "sub"); else if (SUPS[ch]) add("win", SUPS[ch], "sup"); else if (!pdeBadChars(ch).length) add("win", ch, tk.va || "");
        else add(pdeMoreOf(ch, /^times/i.test(main.name) ? "t" : "h") || "shot", ch, tk.va || "");
      }
      const out = [];
      for (const g of groups) {
        const size = nom * fit[1] * (g.va ? 0.65 : 1), p = {t: g.t, size, nom, tall: nom * fit[2], color: rgb(tk.col), rise: g.va === "sup" ? nom * 0.33 : g.va === "sub" ? -nom * 0.12 : 0, u: tk.u, st: tk.st, hl: tk.hl};
        // (the app's own font couldn't be loaded, as when offline: a picture of those words, like any other script)
        if (/^[hts]$/.test(g.kind)) { try { await f(g.kind); } catch (e) { g.kind = "shot"; } }
        if (g.kind === "shot") { const s = await shot(g.t, tk, size); p.img = s; p.w = s.w; p.rtl = /[\u0590-\u08ff]/.test(g.t); } else { p.font = g.kind === "win" ? main : await f(g.kind); if (g.kind !== "win") { p.thick = !!tk.b; p.lean = !!tk.i; } p.w = wideOf(p.font, g.t, size); }
        out.push(p);
      }
      return out;
    }
    // words into lines no wider than w: [{toks, h, w, tall, end, notes}]. o: first (the first line's extra indent), left (where the
    // text starts from the margin, for tabs), tabs (the paragraph's own stops)
    async function lines(runs, w, base, o){
      o = o || {}; const out = [], fresh = () => ({toks: [], w: 0, h: 0, tall: 0, notes: []}); let line = fresh(); const lead = () => out.length ? 0 : o.first || 0, room = () => w - lead();
      const push = end => { line.end = !!end; out.push(line); line = fresh(); }, put = p => { line.toks.push(p); line.w += p.w; line.h = Math.max(line.h, p.size * 1.25); line.tall = Math.max(line.tall, p.tall || 0); if (p.note) line.notes.push(p.note); };
      const ps = []; for (const tk of pdtTokens(runs)) { if (tk.br) ps.push({br: true}); else if (tk.t === "\t") ps.push({tab: true, nom: tk.sz || base, tall: (tk.sz || base) * fontFit(tk.font)[2], u: tk.u, color: rgb(tk.col)}); else { const xs = await parts(tk, base); if (tk.note && xs[0]) xs[0].note = tk.note; const sp = !tk.t.trim(); xs.forEach(p => { p.sp = sp; }); ps.push(...xs); } }
      for (let i = 0; i < ps.length; i++) {
        const p = ps[i];
        if (p.br) { if (!line.toks.length) line.h = base * 1.25; push(true); continue; }
        if (p.tab) {
          // to the next stop: the paragraph's own, its hanging indent, or every half inch; what follows a right or center stop ends or sits there
          const x = (o.left || 0) + lead() + line.w, own = (o.tabs || []).find(t => t.x > x + 0.5), hang = o.first < 0 && !out.length && (o.left || 0) > x + 0.5 ? {x: o.left, al: "left"} : null, stop = hang && (!own || own.x > hang.x) ? hang : own || {x: (Math.floor((x + 0.5) / 36) + 1) * 36, al: "left"};
          let aw = 0; if (/right|end|center|decimal/.test(stop.al)) for (let j = i + 1; j < ps.length && !ps[j].tab && !ps[j].br; j++) aw += ps[j].w;
          const gap = Math.max(/right|end|center|decimal/.test(stop.al) ? 4 : 0, stop.x - x - (/center/.test(stop.al) ? aw / 2 : /right|end|decimal/.test(stop.al) ? aw : 0));
          if (line.w + gap > room() + 1 && line.toks.length && !/right|end/.test(stop.al)) { push(); continue; }
          put({t: "", tab: true, w: gap, size: p.nom, tall: p.tall, dots: stop.dots, rule: stop.line, u: p.u, color: p.color}); continue;
        }
        if (p.sp) { put(p); continue; }
        let j = i, tw = 0; while (j < ps.length && !ps[j].br && !ps[j].tab && !ps[j].sp) tw += ps[j++].w;   // the whole word, however many styles it has
        if (line.w + tw > room() + 0.01 && line.toks.some(q => q.t.trim() || q.img)) push();
        for (; i < j; i++) {
          let q = ps[i];
          // a word longer than the line (a web address) goes on over as many lines as it needs
          while (line.w + q.w > room() + 0.01 && q.font && [...q.t].length > 1) {
            const cs = [...q.t]; let n = 0, wide = 0; while (n < cs.length && line.w + (wide = wideOf(q.font, cs.slice(0, n + 1).join(""), q.size)) <= room()) n++;
            if (!n) { if (line.toks.length) { push(); continue; } n = 1; }
            if (n >= cs.length) break;
            const a = cs.slice(0, n).join(""), z = cs.slice(n).join(""); put(Object.assign({}, q, {t: a, w: wideOf(q.font, a, q.size)})); push(); q = Object.assign({}, q, {t: z, w: wideOf(q.font, z, q.size), note: ""});
          }
          put(q);
        }
        i = j - 1;
      }
      if (line.toks.length || !out.length) push(true); else out[out.length - 1].end = true;
      out.forEach(l => { if (!l.h) l.h = base * 1.25; let k = l.toks.length; while (k > 0 && l.toks[k - 1].sp) { k--; l.w -= l.toks[k].w; } l.toks.length = k; if (l.toks.filter(t => t.rtl).length > l.toks.filter(t => !t.sp && !t.tab).length / 2) { l.toks.reverse(); l.rtl = true; } });
      return out;
    }
    // a line drawn with its left end at x and its letters standing on y; more: how much to add at each space (justified text)
    function draw(page, l, x, y, more){
      l.toks.forEach(t => {
        const w = t.w + (t.sp && more ? more : 0);
        if (t.hl) page.drawRectangle({x, y: y - t.nom * 0.24, width: w, height: t.nom * 1.12, color: rgb(t.hl)});
        if (t.img) page.drawImage(t.img.img, {x: x - 0.25, y: y + (t.rise || 0) - t.img.up, width: t.img.iw, height: t.img.ih});
        else if (t.tab) { if (t.dots) { const fd = fonts.Helvetica || t.font, n = fd ? Math.floor((w - 4) / 3.2) : 0; if (n > 0) for (let k = 0; k < n; k++) page.drawCircle({x: x + w - 4 - k * 3.2, y: y + 0.6, size: 0.45, color: t.color}); } else if (t.rule || t.u) page.drawLine({start: {x, y: y - 1.4}, end: {x: x + w, y: y - 1.4}, thickness: 0.6, color: t.color}); }
        else if (t.t.trim()) {
          // (the app's own fonts come in one weight, upright: bold is drawn a little thicker, italics lean)
          if (t.thick) page.pushOperators(L.pushGraphicsState(), L.setTextRenderingMode(2), L.setLineWidth(t.size * 0.035), L.setStrokingColor(t.color));
          page.drawText(t.t, Object.assign({x, y: y + (t.rise || 0), size: t.size, font: t.font, color: t.color}, t.lean ? {ySkew: L.degrees(12)} : {}));
          if (t.thick) page.pushOperators(L.popGraphicsState());
        }
        if (!t.tab && t.u) page.drawLine({start: {x, y: y - t.size * 0.12}, end: {x: x + w, y: y - t.size * 0.12}, thickness: Math.max(0.4, t.size * 0.05), color: t.color});
        if (t.st) page.drawLine({start: {x, y: y + t.size * 0.28}, end: {x: x + w, y: y + t.size * 0.28}, thickness: Math.max(0.4, t.size * 0.05), color: t.color});
        x += w;
      });
    }
    return {lines, draw, rgb, shots: () => drawn};
  }
  // an Office file part's relationships (id -> {t: the part it points to, type}), with "../" and "/" paths worked out
  const relsOf = (files, p) => {
    const out = {}, f = files[p.replace(/([^/]+)$/, "_rels/$1.rels")]; if (!f) return out;
    const resolve = t => { const parts = p.split("/").slice(0, -1); t.split("/").forEach(s => { if (s === "..") parts.pop(); else if (s && s !== ".") parts.push(s); }); return parts.join("/"); };
    (new TextDecoder().decode(f).match(/<(?:\w+:)?Relationship\b[^>]*>/g) || []).forEach(m => { const a = k => ((new RegExp("\\s" + k + "\\s*=\\s*(?:\"([^\"]*)\"|'([^']*)')").exec(m) || []).slice(1).find(v => v != null) || "").replace(/&amp;/g, "&"), t = a("Target"); out[a("Id")] = {t: /^\//.test(t) ? t.slice(1) : resolve(t), type: a("Type")}; });
    return out;
  };
  const some = (n, one, many) => n ? `${n} ${n === 1 ? one : many}` : "";
  // a picture from an Office file, for a PDF: PNG and JPEG as they are, others (GIF, WebP, BMP) as the browser draws them
  async function officePic(doc, src, data){
    if (!data) return null;
    try { if (/\.png$/i.test(src)) return await doc.embedPng(data); if (/\.jpe?g$/i.test(src)) return await doc.embedJpg(data); } catch (e) {}
    if (/\.(emf|wmf|tiff?)$/i.test(src)) return null;
    try { const type = {gif: "image/gif", webp: "image/webp", bmp: "image/bmp", svg: "image/svg+xml"}[(/\.(\w+)$/.exec(src) || [])[1]] || "", b = await createImageBitmap(new Blob([data], {type})), cv = document.createElement("canvas"); cv.width = b.width; cv.height = b.height; cv.getContext("2d").drawImage(b, 0, 0); const png = await new Promise(res => cv.toBlob(res, "image/png")); cv.width = cv.height = 0; return await doc.embedPng(new Uint8Array(await png.arrayBuffer())); } catch (e) { return null; }
  }
  async function docxToPdf(L, bytes){
    const files = await unzipBytes(bytes, n => /^word\/(document|numbering|styles|footnotes|endnotes|header\d*|footer\d*|theme\/theme\d+)\.xml$/.test(n) || /^word\/_rels\/[^/]+\.xml\.rels$/.test(n) || /^(word\/)?media\//.test(n), {max: 40e6});
    const dec = new TextDecoder(), text = p => files[p] ? dec.decode(files[p]) : ""; if (!files["word/document.xml"]) throw new Error("That isn't a Word document Studyboard can read.");
    const theme = text(Object.keys(files).find(n => /^word\/theme\//.test(n)) || ""), partOf = p => { const rels = {}; Object.entries(relsOf(files, p)).forEach(([id, r]) => { rels[id] = r.t; }); return pdtReadDocx(text(p), rels, text("word/numbering.xml"), text("word/styles.xml"), theme); };
    const blocks = partOf("word/document.xml"), sects = blocks.sects, notes = {f: files["word/footnotes.xml"] ? partOf("word/footnotes.xml").notes : {}, e: files["word/endnotes.xml"] ? partOf("word/endnotes.xml").notes : {}};
    const styled = !!files["word/styles.xml"], doc = await L.PDFDocument.create(), K = await layoutKit(L, doc), pages = [], used = {f: [], e: []}, bands = {}; let skipped = 0, S = sects[0], si = 0; const imgs = new Map();
    const picOf = async (pic, maxW, maxH) => { if (!imgs.has(pic.src)) imgs.set(pic.src, await officePic(doc, pic.src, files[pic.src])); const img = imgs.get(pic.src); if (!img) { skipped++; return null; } const w0 = pic.w || img.width * 0.75, h0 = pic.h || img.height * 0.75, k = Math.min(1, maxW / w0, maxH / h0); return {img, w: w0 * k, h: h0 * k}; };
    const noteNo = id => { const k = id[0], n = id.slice(1); if (!used[k].includes(n)) used[k].push(n); const v = used[k].indexOf(n) + 1; return k === "e" ? pdtNumFmt(v, "lowerRoman") : String(v); };
    const band = async (path, kind) => { if (!path || !files[path]) return null; if (!bands[path]) bands[path] = partOf(path); void kind; return bands[path]; };

    /* One paragraph as lines and pictures, w points wide: {rows: [{h, l, x, up, more} or {h, pics}], before, after} */
    async function shape(p, w, o){
      o = o || {}; const A = p.at || {}, base = (p.look && p.look.sz) || 11, dflt = p.list && A.left == null, left = Math.min(w * 0.6, Math.max(0, dflt ? 18 * ((p.lvl || 0) + 2) : A.left || 0)), right = Math.max(0, Math.min(w * 0.4, A.right || 0)), first = Math.max(-left, dflt ? -18 : A.first || 0), tw = Math.max(20, w - left - right);
      let runs = p.runs.filter(r => !r.pb).map(r => r.fld ? Object.assign({}, r, {t: String(r.fld === "PAGE" ? o.page || pages.length || 1 : o.pages || pages.length || 1)}) : r.note ? Object.assign({}, r, {t: noteNo(r.note)}) : r.self ? Object.assign({}, r, {t: o.self || ""}) : r);
      if (p.list && !o.goesOn) runs = [Object.assign({}, p.look || {}, {t: (p.label || "•"), sz: base, u: false, hl: ""}), {t: first < 0 ? "\t" : "  ", sz: base}].concat(runs);
      const rows = [], words = runs.some(r => r.t.trim());
      if (words || !p.pics.length || o.goesOn) (await K.lines(runs, tw, base, {first: o.goesOn ? 0 : first, left, tabs: A.tabs})).forEach((l, k) => {
        const lead = k || o.goesOn ? 0 : first, nat = l.tall || base * fontFit((p.look || {}).font)[2], h = A.rule === "exact" ? A.line : A.rule === "least" ? Math.max(nat, A.line) : nat * (A.line || 1), free = tw - lead - l.w, jc = l.rtl && !/center/.test(A.jc || "") ? "right" : A.jc;
        const sps = l.toks.filter(t => t.sp).length, more = /^(both|distribute)$/.test(jc || "") && !l.end && sps && free > 0 && free < tw * 0.35 && !l.toks.some(t => t.tab) ? free / sps : 0;
        rows.push({l, h, x: left + lead + (jc === "center" ? free / 2 : /^(right|end)$/.test(jc || "") ? free : 0), up: A.rule === "exact" ? h * 0.8 : nat * 0.775, more});
      });
      // pictures side by side while they fit
      let row = null; for (const pic of o.goesOn ? [] : p.pics) { const im = await picOf(pic, tw, o.tall || 600); if (!im) continue; if (!row || row.w + im.w > tw) { row = {h: 0, w: 0, pics: []}; rows.push(row); } row.pics.push(Object.assign({x: row.w}, im)); row.w += im.w + 4; row.h = Math.max(row.h, im.h + 4); }
      rows.filter(r => r.pics).forEach(r => { r.x = left + (A.jc === "center" ? Math.max(0, tw - r.w + 4) / 2 : /^(right|end)$/.test(A.jc || "") ? Math.max(0, tw - r.w + 4) : 0); });
      const plain = !p.at || (!styled && A.before == null && A.after == null && !A.line), hd = /^(Title|Heading)/i.test(p.style);
      return {rows, before: plain ? 0 : A.before || 0, after: plain ? (hd ? 6 : 4) : A.after || 0};
    }
    const drawRow = (page, r, x, y) => { if (r.pics) r.pics.forEach(p => page.drawImage(p.img, {x: x + r.x + p.x, y: y - p.h, width: p.w, height: p.h})); else K.draw(page, r.l, x + r.x, y - r.up, r.more); };

    /* Where the words are going: F has page, x, w, y (down the page), top and low() (the lowest they may go), and next(), which moves on to the next column or page */
    async function put(list, F, o){
      let after = 0, prev = null;
      for (let bi = 0; bi < list.length; bi++) {
        const b = list[bi]; if (F.at) { const moved = await F.at(b, bi); if (moved) { after = 0; prev = null; } }
        if (b.k === "table") { F.y -= after; after = 0; await table(b, F, o); F.y -= 4; prev = null; continue; }
        if (b.at && b.at.pbb && F.y < F.top - 0.5) { F.next(true); after = 0; }
        // the paragraph's words in parts between its page breaks: each break starts a new page where it is in the text
        const segs = [[]], kind = []; b.runs.forEach(r => { if (r.pb) { segs.push([]); kind.push(r.col); } else segs[segs.length - 1].push(r); }); const tail = segs.length > 1 && !segs[segs.length - 1].some(r => r.t.trim() || r.note);
        for (let s = 0; s < segs.length - (tail ? 1 : 0); s++) {
          if (s) { F.next(kind[s - 1] !== "col"); after = 0; }
          if (segs.length > 1 && !segs[s].some(r => r.t.trim() || r.note) && !(s === 0 && b.pics.length)) continue;
          const part = segs.length > 1 ? Object.assign({}, b, {runs: segs[s], pics: s ? [] : b.pics}) : b, sh = await shape(part, F.w, Object.assign({goesOn: s > 0, tall: F.tall}, o)), snug = b.at && b.at.snug && prev && prev.style === b.style;
          const before = snug ? 0 : sh.before; if (F.y < F.top - 0.5) F.y -= Math.min(F.y - F.low(), (snug ? 0 : after) + before);
          // a line above or below the paragraph (the rule under a resume's headings)
          const rule = (e, y) => F.page.drawLine({start: {x: F.x + ((b.at || {}).left || 0), y}, end: {x: F.x + F.w - ((b.at || {}).right || 0), y}, thickness: e.w, color: K.rgb(e.col)});
          if (!s && b.at && b.at.above && !(prev && prev.at && prev.at.above)) rule(b.at.above, F.y);
          await rows(sh.rows, F, b, list[bi + 1]); after = sh.after;
          if (s === segs.length - 1 && b.at && b.at.below) { const nb = list[bi + 1]; if (!(nb && nb.at && nb.at.below)) { F.y -= 2; rule(b.at.below, F.y); } }
        }
        if (tail) { F.next(kind[kind.length - 1] !== "col"); after = 0; }
        prev = b;
      }
      F.y -= Math.min(after, Math.max(0, F.y - F.low()));
    }
    async function rows(rs, F, b, next){
      const keep = (b.at && b.at.keep) || /^(Title|Heading)/i.test(b.style), full = () => F.y >= F.top - 0.5;
      // a heading stays with the first lines under it, and a paragraph doesn't leave one line behind (or send one on)
      const all = rs.reduce((s, r) => s + r.h, 0); if (keep && next && !full() && F.y - all - 28 < F.low() && all < 200) F.next();
      for (let k = 0; k < rs.length; k++) {
        const r = rs[k], ids = r.l ? r.l.notes : [], extra = ids.length && F.notes ? await F.notes(ids, true) : 0, two = k === 0 && rs.length > 2 && rs[1].l ? rs[1].h : 0;
        if (!full() && (F.y - r.h * (r.l ? 0.9 : 1) - two < F.low() + extra || (k > 1 && k === rs.length - 2 && rs[k + 1].l && F.y - r.h - rs[k + 1].h * 0.9 < F.low() + extra))) F.next();
        if (ids.length && F.notes) await F.notes(ids, false);
        drawRow(F.page, r, F.x, F.y); F.y -= r.h;
      }
    }
    // a table: its columns as wide as the file says, each row as tall as its tallest cell (a cell's lines and pictures, one under the other)
    async function table(b, F, o){
      const cols = Math.max(b.ws.length, ...b.rows.map(r => r.skip + r.reduce((s, c) => s + c.span, 0)), 1), sum = b.ws.reduce((s, v) => s + v, 0), given = b.ws.length === cols && sum > cols * 6 && b.ws.every(v => v > 4), k = given && sum > F.w ? F.w / sum : 1, ws = given ? b.ws.map(v => v * k) : Array.from({length: cols}, () => F.w / cols), W = ws.reduce((s, v) => s + v, 0), off = b.jc === "center" ? (F.w - W) / 2 : b.jc === "right" ? F.w - W : 0, pad = 5, grey = L.rgb(0.45, 0.45, 0.45);
      const lay = async row => { const out = []; let c = row.skip || 0; for (const ps of row) { const x = ws.slice(0, c).reduce((s, v) => s + v, 0), w = ws.slice(c, c + ps.span).reduce((s, v) => s + v, 0) || F.w / cols, ls = []; let after = 0; for (let i = 0; i < ps.length; i++) { const sh = await shape(ps[i], Math.max(10, w - pad * 2), Object.assign({tall: F.tall - 12}, o)), gap = (i ? after : 0) + (i ? sh.before : Math.min(4, sh.before)); if (gap > 0.1 && i) ls.push({h: gap}); ls.push(...sh.rows); after = sh.after; } out.push({x, w, c, span: ps.span, ls, shade: ps.shade, under: ps.under, lines: ps.lines != null ? ps.lines : b.lines}); c += ps.span; } return out; };
      const tall = ls => ls.reduce((s, r) => s + r.h, 0) + 3, laid = []; for (const r of b.rows) laid.push(await lay(r));
      const box = (cells, h, y, last) => cells.forEach(c => {
        const x = F.x + off + c.x; if (c.shade) F.page.drawRectangle({x, y: y - h, width: c.w, height: h, color: K.rgb(c.shade)});
        if (c.lines) { const ln = (x1, y1, x2, y2) => F.page.drawLine({start: {x: x1, y: y1}, end: {x: x2, y: y2}, thickness: 0.6, color: grey}); if (!c.under || last.top) ln(x, y, x + c.w, y); ln(x, y, x, y - h); ln(x + c.w, y, x + c.w, y - h); if (!(last.next || []).some(n => n.under && n.c === c.c)) ln(x, y - h, x + c.w, y - h); }
      });
      const cellsAt = (cells, part, y) => cells.forEach((c, i) => { let yy = y - 1; part[i].forEach(r => { if (r.l || r.pics) drawRow(F.page, r, F.x + off + c.x + pad, yy); yy -= r.h; }); });
      const heads = []; for (let i = 0; i < b.rows.length && b.rows[i].head; i++) heads.push(laid[i]);
      const headH = heads.reduce((s, cs) => s + Math.max(...cs.map(c => tall(c.ls)), 8), 0), again = () => { if (!heads.length || headH > F.tall / 3) return; heads.forEach(cs => { const h = Math.max(...cs.map(c => tall(c.ls)), 8); box(cs, h, F.y, {top: true}); cellsAt(cs, cs.map(c => c.ls), F.y); F.y -= h; }); };
      for (let ri = 0; ri < laid.length; ri++) {
        const cells = laid[ri], left = cells.map(c => c.ls.slice()), h0 = Math.max(...cells.map(c => tall(c.ls)), 8), room = () => F.y - F.low(); let top = !ri, turns = 0; if (!cells.length) continue;
        // a row that doesn't fit goes on the next page; one taller than a page (Cornell notes, a lab report) goes on over as many as it needs
        if (h0 > room() && (h0 <= F.tall || room() < 60) && F.y < F.top - 0.5) { F.next(); if (ri >= heads.length) again(); top = true; }
        do {
          const part = left.map(ls => { let n = 0, u = 3; while (n < ls.length && (u + ls[n].h <= room() || (!n && F.y >= F.top - 0.5))) u += ls[n++].h; return ls.splice(0, n); }), more = left.some(ls => ls.length), h = Math.max(...part.map(tall), 8);
          if (part.every(ls => !ls.length) && more) { if (++turns > 40) break; F.next(); top = true; continue; }
          box(cells, h, F.y, {top, next: more ? null : laid[ri + 1]}); cellsAt(cells, part, F.y); F.y -= h; if (more) { F.next(); top = true; }
        } while (left.some(ls => ls.length));
      }
    }

    /* The document itself: sections, columns and pages, with footnotes at the bottom of the page they're on */
    const F = {page: null, x: 0, w: 0, y: 0, top: 0, tall: 600, col: 0, colTop: 0, foot: 0, lowest: 1e9};
    const colW = () => (S.w - S.left - S.right - S.gap * (S.cols - 1)) / S.cols, setCol = () => { F.w = Math.max(40, colW()); F.x = S.left + F.col * (F.w + S.gap); };
    // how much room the section's header and footer take, when they're taller than the margin
    const bandH = async blocks0 => { let h = 0; for (const b of blocks0 || []) { if (b.k === "p") { const sh = await shape(b, Math.max(40, S.w - S.left - S.right), {}); h += sh.rows.reduce((s, r) => s + r.h, 0) + sh.before + sh.after; } else h += 40; } return h; };
    const fitBands = async () => { S.room = {t: S.top, b: S.bottom}; const hb = await band(S.head.default || S.head.first), fb = await band(S.foot.default || S.foot.first); if (hb) S.room.t = Math.min(S.h * 0.4, Math.max(S.top, S.hy + await bandH(hb) + 4)); if (fb) S.room.b = Math.min(S.h * 0.4, Math.max(S.bottom, S.fy + await bandH(fb) + 4)); F.tall = S.h - S.room.t - S.room.b; };
    const newPage = first => { F.page = doc.addPage([S.w, S.h]); pages.push({page: F.page, S, first: !!first, notes: []}); F.col = 0; F.foot = 0; F.top = F.colTop = S.h - S.room.t; F.y = F.top; F.lowest = F.y; setCol(); };
    F.low = () => S.room.b + F.foot;
    F.next = hard => { F.lowest = Math.min(F.lowest, F.y); if (!hard && F.col < S.cols - 1) { F.col++; F.y = F.colTop; F.top = F.colTop; setCol(); } else newPage(); };
    F.notes = async (ids, ask) => { let h = 0; const got = []; for (const id of ids) { if (id[0] !== "f") continue; const ps = notes.f[id.slice(1)] || [], pg = pages[pages.length - 1]; if (pg.notes.some(n => n.id === id)) continue; const no = noteNo(id), rs = []; for (const p of ps) if (p.k === "p") rs.push(...(await shape(p, S.w - S.left - S.right, {self: no})).rows); h += rs.reduce((s, r) => s + r.h, 0); got.push({id, rs}); } if (h && !pages[pages.length - 1].notes.length) h += 10; if (h > F.tall * 0.5) h = F.tall * 0.5; if (ask) return h; pages[pages.length - 1].notes.push(...got); F.foot += h; return h; };
    F.at = async (b, bi) => {
      let moved = false;
      while (si < sects.length - 1 && bi >= sects[si + 1].from) { si++; const was = S; S = sects[si]; await fitBands(); moved = true; const same = S.w === was.w && S.h === was.h; F.lowest = Math.min(F.lowest, F.y); if (S.flow && same) { F.y = Math.min(F.y, F.lowest); F.col = 0; F.colTop = F.y; F.top = S.cols > 1 ? F.y : S.h - S.room.t; setCol(); } else newPage(true); }
      return moved;
    };
    await fitBands(); newPage(true);
    await put(blocks, F, {});
    if (used.e.length) { F.y -= 14; for (const n of used.e) await put((notes.e[n] || []).filter(b => b.k === "p"), F, {self: noteNo("e" + n)}); }
    // footnotes, headers and footers, now that every page is there
    let num = 0; for (let k = 0; k < pages.length; k++) {
      const p = pages[k]; S = p.S; num = p.first && S.start != null ? S.start : num + 1;
      if (p.notes.length) { const h = p.notes.reduce((s, n) => s + n.rs.reduce((a, r) => a + r.h, 0), 0); let y = S.room.b + h; p.page.drawLine({start: {x: S.left, y: y + 5}, end: {x: S.left + 144, y: y + 5}, thickness: 0.6, color: L.rgb(0, 0, 0)}); p.notes.forEach(n => n.rs.forEach(r => { drawRow(p.page, r, S.left, y); y -= r.h; })); }
      for (const [k2, up] of [["head", true], ["foot", false]]) {
        const path = p.first && S.first ? S[k2].first : S[k2].default, bs = await band(path); if (!bs || !bs.length) continue;
        const y = up ? S.h - S.hy : S.fy + await bandH(bs), G = {page: p.page, x: S.left, w: S.w - S.left - S.right, y, top: y, tall: 300, low: () => -1e6, next(){}}; await put(bs, G, {page: num, pages: pages.length});
      }
    }
    pdeStamp(doc);
    const n = K.shots();
    return {bytes: await doc.save(), pages: doc.getPageCount(), note: [skipped ? `${skipped} picture${skipped === 1 ? " is in a format this can't read, so it was" : "s are in a format this can't read, so they were"} left out` : "", n ? "Words in some alphabets are drawn as pictures, so they can't be searched or copied" : ""].filter(Boolean).join(". ")};
  }
  async function pptxToPdf(L, bytes){
    const files = await unzipBytes(bytes, n => /^ppt\/(presentation\.xml|_rels\/presentation\.xml\.rels|(slides|slideLayouts|slideMasters)\/(_rels\/)?(slide|slideLayout|slideMaster)\d+\.xml(\.rels)?|theme\/theme\d+\.xml|diagrams\/drawing\d+\.xml|media\/.+)$/.test(n), {max: 40e6});
    const dec = new TextDecoder(), pres = files["ppt/presentation.xml"] ? dec.decode(files["ppt/presentation.xml"]) : ""; if (!pres) throw new Error("That isn't a PowerPoint file Studyboard can read.");
    const sz = /<p:sldSz[^>]*cx="(\d+)"[^>]*cy="(\d+)"/.exec(pres), PW = sz ? Number(sz[1]) / 12700 : 720, PH = sz ? Number(sz[2]) / 12700 : 540;
    const relsAt = p => relsOf(files, p);
    const xmlOf = {}, parse = p => p && files[p] ? (xmlOf[p] = xmlOf[p] || new DOMParser().parseFromString(dec.decode(files[p]), "application/xml")) : null;
    const relOfType = (p, re) => { const r = Object.values(relsAt(p)).find(x => re.test(x.type)); return r ? r.t : ""; };
    const prels = relsAt("ppt/presentation.xml");
    const order = [...pres.matchAll(/<p:sldId [^>]*r:id="([^"]+)"/g)].map(m => prels[m[1]] && prels[m[1]].t).filter(Boolean);
    const kids = (el, name) => el ? [...el.children].filter(n => n.localName === name) : [], kid = (el, name) => kids(el, name)[0] || null;
    const doc = await L.PDFDocument.create(), K = await layoutKit(L, doc); let skipped = 0, charts = 0; const cut = new Set();
    for (const sp of order) {
      const sx = parse(sp); if (!sx) continue;
      const page = doc.addPage([PW, PH]);
      const rels = {}; Object.entries(relsAt(sp)).forEach(([id, r]) => { rels[id] = r.t; });
      // what the slide is built on: its layout, the layout's master and the master's theme (colors, backgrounds, places and shapes)
      const layP = relOfType(sp, /slideLayout$/), lay = parse(layP), masP = layP ? relOfType(layP, /slideMaster$/) : "", mas = parse(masP), th = masP ? parse(relOfType(masP, /theme$/)) : null;
      const scheme = {}; if (th) { const cs = th.getElementsByTagNameNS("*", "clrScheme")[0]; [...(cs ? cs.children : [])].forEach(c => { const v = c.firstElementChild; if (v) scheme[c.localName] = v.getAttribute("val") || v.getAttribute("lastClr") || ""; }); }
      const cmEl = mas && mas.getElementsByTagNameNS("*", "clrMap")[0], cmap = {bg1: "lt1", tx1: "dk1", bg2: "lt2", tx2: "dk2"}; if (cmEl) [...cmEl.attributes].forEach(a => { cmap[a.name] = a.value; });
      // a color (srgbClr, a theme color or a system color) as "#RRGGBB", or "" when there isn't one we can use
      const colorIn = el => { const c = el && [...el.children].find(n => /^(srgbClr|schemeClr|sysClr)$/.test(n.localName)); if (!c) return ""; const v = c.localName === "srgbClr" ? c.getAttribute("val") : c.localName === "sysClr" ? c.getAttribute("lastClr") : scheme[cmap[c.getAttribute("val")] || c.getAttribute("val")]; return /^[0-9a-f]{6}$/i.test(v || "") ? "#" + v : ""; };
      const fillOf = (spPr, style) => { if (!spPr || kid(spPr, "noFill")) return ""; const sf = kid(spPr, "solidFill"); if (sf) return colorIn(sf); if (kid(spPr, "gradFill") || kid(spPr, "blipFill") || kid(spPr, "pattFill") || kid(spPr, "grpFill")) return ""; const fr = style && kid(style, "fillRef"); return fr && fr.getAttribute("idx") !== "0" ? colorIn(fr) : ""; };
      const treeOf = x => x ? x.getElementsByTagNameNS("*", "spTree")[0] : null;
      // the slide's background: its own, else the layout's, else the master's
      for (const x of [sx, lay, mas]) {
        const bg = x && x.getElementsByTagNameNS("*", "bg")[0]; if (!bg) continue;
        const bp = kid(bg, "bgPr"), c = bp ? (kid(bp, "solidFill") ? colorIn(kid(bp, "solidFill")) : "") : colorIn(kid(bg, "bgRef"));
        if (c) page.drawRectangle({x: 0, y: 0, width: PW, height: PH, color: K.rgb(c)});
        break;
      }
      // where something is, in points: its own a:xfrm (PowerPoint also writes other things called ext, in the lists after a shape's name)
      const xfOf = el => kid(kid(el, "spPr") || kid(el, "grpSpPr"), "xfrm") || kid(el, "xfrm"), pair = (x, n, a, b) => { const e = x && kid(x, n); return e ? [Number(e.getAttribute(a)) / 12700, Number(e.getAttribute(b)) / 12700] : null; };
      const box = el => { const x = xfOf(el), off = pair(x, "off", "x", "y"), ext = pair(x, "ext", "cx", "cy"); return off && ext ? {x: off[0], y: off[1], w: ext[0], h: ext[1]} : null; };
      // inside a group, places are in the group's own units: T turns them into the slide's (x * sx + dx, y * sy + dy)
      const placed = (b, T) => b && T ? {x: b.x * T.sx + T.dx, y: b.y * T.sy + T.dy, w: b.w * T.sx, h: b.h * T.sy} : b;
      const inGroup = (el, T) => { const x = xfOf(el), b = placed(box(el), T), co = pair(x, "chOff", "x", "y"), ce = pair(x, "chExt", "cx", "cy"); if (!b || !co || !ce) return T; const sx = ce[0] > 0 && b.w > 0 ? b.w / ce[0] : T ? T.sx : 1, sy = ce[1] > 0 && b.h > 0 ? b.h / ce[1] : T ? T.sy : 1; return {sx, sy, dx: b.x - co[0] * sx, dy: b.y - co[1] * sy}; };
      const phOf = el => { const nv = kid(el, "nvSpPr"), nvPr = nv && kid(nv, "nvPr"); return nvPr ? kid(nvPr, "ph") : null; };
      // the layout's (then the master's) placeholder this one takes its place and look from: the same idx, else the same type
      const phType = ph => { const t = ph.getAttribute("type") || "body"; return /title/i.test(t) ? "title" : t === "subTitle" ? "body" : t; };
      const phIn = (x, ph) => { const tr = treeOf(x); if (!tr || !ph) return null; const all = kids(tr, "sp").filter(phOf), idx = ph.getAttribute("idx"); return (idx && all.find(e => phOf(e).getAttribute("idx") === idx)) || all.find(e => phType(phOf(e)) === phType(ph)) || null; };
      const txStyle = ph => { const ts = mas && mas.getElementsByTagNameNS("*", "txStyles")[0]; return ts ? kid(ts, !ph ? "otherStyle" : phType(ph) === "title" ? "titleStyle" : "bodyStyle") : null; };
      const lvl1 = el => { const tb = el && kid(el, "txBody"), ls = tb && kid(tb, "lstStyle"); return ls ? kid(ls, "lvl1pPr") : null; };
      // drawing one shape tree: filled rectangles and ovals, pictures and text; a master or layout draws only its own shapes, not its placeholders
      // a paragraph's words in order: its runs, fields (a date, the slide's number) and line breaks
      const runsOf = (p, dCol) => {
        const one = r => { const pr = kid(r, "rPr"), t = r.getElementsByTagNameNS("*", "t")[0]; return {t: t ? t.textContent : "", b: pr && pr.getAttribute("b") === "1", i: pr && pr.getAttribute("i") === "1", sz: pr && pr.getAttribute("sz") ? Number(pr.getAttribute("sz")) / 100 : 0, col: (pr && colorIn(kid(pr, "solidFill"))) || dCol}; };
        const walk = el => [...el.children].flatMap(n => n.localName === "br" ? [{t: "\n", col: dCol}] : n.localName === "r" || n.localName === "fld" ? [one(n)] : n.localName === "AlternateContent" ? (n.children[0] ? walk(n.children[0]) : []) : /^(pPr|rPr|endParaRPr)$/.test(n.localName) ? [] : walk(n));
        return walk(p);
      };
      // paragraphs one under another from the top of a box, w wide: [{l, al, gap}] and how tall they are, at k times their size
      async function setText(ps, w, k){
        const out = []; let h = 0; const gap = g => { h += g; out.push({gap: g}); };
        for (const p of ps) {
          if (!p.runs.some(r => r.t.trim())) { gap(8 * k); continue; }
          for (const l of await K.lines(k === 1 ? p.runs : p.runs.map(r => Object.assign({}, r, {sz: (r.sz || p.base) * k})), w, p.base * k)) { h += l.h; out.push({l, al: p.al}); }
          gap(4 * k);
        }
        return {out, h};
      }
      // drawn down from top; a line that would go below floor (the slide's edge) is left out, and the slide's number is said at the end
      const putText = (set, x, w, top, floor) => { let y = top; set.out.forEach(o => { if (o.gap != null) { y -= o.gap; return; } y -= o.l.h; if (y < floor) { cut.add(doc.getPageCount()); return; } K.draw(page, o.l, x + (o.al === "ctr" ? (w - o.l.w) / 2 : o.al === "r" ? w - o.l.w : 0), y + o.l.h * 0.22, 0); }); };
      // the text at its size, or smaller when it doesn't fit in the room there is
      async function fitText(ps, w, room, k){ let set = await setText(ps, w, k); for (let n = 0; set.h > room && n < 14; n++) { k *= 0.92; set = await setText(ps, w, k); } return set; }
      // a table: its columns and rows as wide and tall as the slide says, rows taller where their words need it
      async function drawTable(tbl, b){
        const grid = kids(kid(tbl, "tblGrid"), "gridCol").map(c => Number(c.getAttribute("w")) / 12700), rows = kids(tbl, "tr"), n = Math.max(grid.length, 1, ...rows.map(r => kids(r, "tc").length));
        const sum = grid.reduce((a, c) => a + c, 0), ws = grid.length === n && sum > 0 ? grid.map(c => c * b.w / sum) : Array.from({length: n}, () => b.w / n);
        const room = Math.max(b.h, PH - b.y - 10); let k = 1, set = null;
        for (let t = 0; t < 14; t++, k *= 0.92) {
          set = []; let h = 0;
          for (const r of rows) { const cells = []; let i = 0, rh = (Number(r.getAttribute("h")) || 0) / 12700 * (t ? k : 1); for (const c of kids(r, "tc")) { const span = Math.max(1, Number(c.getAttribute("gridSpan")) || 1), at = i++, off = /^(1|true)$/.test(c.getAttribute("hMerge") || ""), under = /^(1|true)$/.test(c.getAttribute("vMerge") || ""); if (off) continue; const w = ws.slice(at, at + span).reduce((a, v) => a + v, 0), pr = kid(c, "tcPr"), ps = kids(kid(c, "txBody"), "p").map(p => ({runs: runsOf(p, ""), base: 18, al: (kid(p, "pPr") && kid(p, "pPr").getAttribute("algn")) || ""})), tx = await setText(ps, Math.max(8, w - 10), k); cells.push({x: ws.slice(0, at).reduce((a, v) => a + v, 0), w, tx, under, fill: pr ? fillOf(pr) : ""}); if (Number(c.getAttribute("rowSpan")) > 1) continue; rh = Math.max(rh, tx.h + 6); } set.push({cells, h: rh}); h += rh; }
          if (h <= room) break;
        }
        let y = PH - b.y;
        for (const r of set) { r.cells.forEach(c => { const o = {x: b.x + c.x, y: y - r.h, width: c.w, height: r.h}; if (c.fill) page.drawRectangle(Object.assign({color: K.rgb(c.fill)}, o)); if (!c.under) page.drawRectangle(Object.assign({borderColor: L.rgb(0.6, 0.6, 0.6), borderWidth: 0.6}, o)); }); r.cells.forEach(c => putText(c.tx, b.x + c.x + 5, c.w - 10, y - 3, 2)); y -= r.h; }
      }
      // (a newer kind of thing comes with a plainer stand-in for apps that don't know it: the first of them we can draw)
      const plain = tr => [...tr.children].flatMap(el => { if (el.localName !== "AlternateContent") return [el]; const w = [...el.children].map(c => [...c.children]).find(c => c.some(e => /^(sp|pic|grpSp)$/.test(e.localName) || e.getElementsByTagNameNS("*", "tbl")[0])); if (!w) charts++; return w || []; });
      async function drawTree(tr, rmap, own, T){
        for (const el of tr ? plain(tr) : []) {
          if (el.localName === "grpSp") { await drawTree(el, rmap, own, inGroup(el, T)); continue; }
          if (el.localName === "graphicFrame") {
            const b = placed(box(el), T), tbl = el.getElementsByTagNameNS("*", "tbl")[0], ids = el.getElementsByTagNameNS("*", "relIds")[0]; if (!b) { charts++; continue; }
            if (tbl) { await drawTable(tbl, b); continue; }
            // SmartArt: PowerPoint keeps a drawing of it beside its data (diagrams/data3.xml, diagrams/drawing3.xml)
            const dm = ids && rmap[ids.getAttribute("r:dm") || ids.getAttributeNS("http://schemas.openxmlformats.org/officeDocument/2006/relationships", "dm")], art = dm && treeOf(parse(dm.replace(/data(\d+)\.xml$/, "drawing$1.xml")));
            if (art) await drawTree(art, {}, true, {sx: 1, sy: 1, dx: b.x, dy: b.y}); else charts++;
            continue;
          }
          if (el.localName === "pic") {
            const blip = el.getElementsByTagNameNS("*", "blip")[0], id = blip && (blip.getAttribute("r:embed") || blip.getAttributeNS("http://schemas.openxmlformats.org/officeDocument/2006/relationships", "embed")), b = placed(box(el), T), src = id && rmap[id], data = src && files[src]; let img = null;
            if (data && b) img = await officePic(doc, src, data);
            if (!img) { skipped++; continue; }
            page.drawImage(img, {x: b.x, y: PH - b.y - b.h, width: b.w, height: b.h}); continue;
          }
          if (el.localName !== "sp") continue;
          const ph = phOf(el); if (ph && !own) continue;
          const up = ph ? [phIn(lay, ph), phIn(mas, ph)].filter(Boolean) : [];
          const spPr = kid(el, "spPr"), geo = spPr && kid(spPr, "prstGeom"), prst = geo ? geo.getAttribute("prst") : spPr && kid(spPr, "custGeom") ? "cust" : "rect";
          const b = placed(box(el), T) || up.map(box).find(Boolean) || (ph && phType(ph) === "title" ? {x: PW * 0.06, y: PH * 0.06, w: PW * 0.88, h: PH * 0.16} : ph ? {x: PW * 0.06, y: PH * 0.26, w: PW * 0.88, h: PH * 0.68} : null);
          // a filled box or oval (the colored boxes and bars of a slide), with its outline
          const fill = fillOf(spPr, kid(el, "style")), ln = spPr && kid(spPr, "ln"), lc = ln && !kid(ln, "noFill") ? colorIn(kid(ln, "solidFill")) : "", lw = ln && Number(ln.getAttribute("w")) ? Number(ln.getAttribute("w")) / 12700 : 0.75;
          if (b && (fill || lc) && /^(rect|roundRect|snip1Rect|snip2SameRect|round1Rect|round2SameRect|flowChartProcess|flowChartAlternateProcess|ellipse|flowChartConnector)$/.test(prst)) {
            const o = Object.assign(fill ? {color: K.rgb(fill)} : {}, lc ? {borderColor: K.rgb(lc), borderWidth: lw} : {});
            if (/ellipse|Connector/.test(prst)) page.drawEllipse(Object.assign({x: b.x + b.w / 2, y: PH - b.y - b.h / 2, xScale: b.w / 2, yScale: b.h / 2}, o));
            else page.drawRectangle(Object.assign({x: b.x, y: PH - b.y - b.h, width: b.w, height: b.h}, o));
          }
          const tx = kid(el, "txBody"); if (!tx || !b) continue;
          // the look of the text: the paragraph's own, else the placeholder's in the layout or master, else the master's text styles
          const chain = [lvl1(el), ...up.map(lvl1), (() => { const s = txStyle(ph); return s ? kid(s, "lvl1pPr") : null; })()].filter(Boolean);
          const algnOf = p => { const pp = kid(p, "pPr"); return (pp && pp.getAttribute("algn")) || (chain.find(x => x.getAttribute("algn")) || {getAttribute: () => ""}).getAttribute("algn") || ""; };
          const defR = chain.map(x => kid(x, "defRPr")).filter(Boolean), dSz = (defR.find(x => x.getAttribute("sz")) || {getAttribute: () => 0}).getAttribute("sz"), dCol = defR.map(x => colorIn(kid(x, "solidFill"))).find(Boolean) || "";
          const isTitle = ph && phType(ph) === "title", base = Number(dSz) ? Number(dSz) / 100 : isTitle ? 32 : 18;
          const pt = ph ? ph.getAttribute("type") || "body" : "", bullet = !!ph && !isTitle && !/subTitle/i.test(pt);
          const ps = kids(tx, "p").map(p => { const runs = runsOf(p, dCol); if (bullet && runs.some(r => r.t.trim())) runs.unshift({t: "•  ", sz: runs[0].sz || base, col: runs[0].col}); return {runs, base, al: algnOf(p)}; });
          if (!ps.some(p => p.runs.some(r => r.t.trim()))) continue;
          // (PowerPoint says how much it shrank text to fit its box; more than fits is made smaller still, so none of it is lost)
          const auto = kid(kid(tx, "bodyPr"), "normAutofit"), fs = auto && parseFloat(auto.getAttribute("fontScale") || ""), k = fs ? (/%/.test(auto.getAttribute("fontScale")) ? fs / 100 : fs / 100000) : 1;
          const x0 = b.x + 4, w = Math.max(20, b.w - 8), top = PH - b.y - 4;
          putText(await fitText(ps, w, Math.max(12, Math.min(b.h + 36, top - 10)), k > 0.1 && k <= 1 ? k : 1), x0, w, top, 2);
        }
      }
      // the master's and the layout's own shapes (a colored bar, a logo) sit under the slide's, unless the slide or layout hides them
      const hides = x => x && x.documentElement && x.documentElement.getAttribute("showMasterSp") === "0";
      if (!hides(sx)) {
        if (!hides(lay) && mas) { const mr = {}; Object.entries(relsAt(masP)).forEach(([id, r]) => { mr[id] = r.t; }); await drawTree(treeOf(mas), mr, false); }
        if (lay) { const lr = {}; Object.entries(relsAt(layP)).forEach(([id, r]) => { lr[id] = r.t; }); await drawTree(treeOf(lay), lr, false); }
      }
      await drawTree(treeOf(sx), rels, true);
    }
    if (!doc.getPageCount()) throw new Error("No slides found in that file.");
    pdeStamp(doc);
    return {bytes: await doc.save(), pages: doc.getPageCount(), note: [some(skipped, "picture was left out (in a format this can't read)", "pictures were left out (in a format this can't read)"), some(charts, "chart or diagram was left out", "charts or diagrams were left out"), cut.size ? `Some text didn't fit on slide${cut.size === 1 ? "" : "s"} ${[...cut].slice(0, 8).join(", ")}` : ""].filter(Boolean).join(". ")};
  }
  async function imagesToPdf(L, s, step){
    const doc = await L.PDFDocument.create(), bad = [];
    for (let k = 0; k < s.files.length; k++) {
      if (CONV.stop) return null;
      step(k); let bmp; try { bmp = await createImageBitmap(s.files[k], {imageOrientation: "from-image"}); } catch (e) { bad.push(s.files[k].name); continue; }
      const sc = Math.min(1, 2400 / Math.max(bmp.width, bmp.height)), cv = document.createElement("canvas"); cv.width = Math.max(1, Math.round(bmp.width * sc)); cv.height = Math.max(1, Math.round(bmp.height * sc)); const cx = cv.getContext("2d");
      const png = /png|gif|webp/i.test(s.files[k].type); if (!png) { cx.fillStyle = "#fff"; cx.fillRect(0, 0, cv.width, cv.height); } cx.drawImage(bmp, 0, 0, cv.width, cv.height); if (bmp.close) bmp.close();
      const to = (t, q) => new Promise(res => cv.toBlob(res, t, q)); let blob = await to(png ? "image/png" : "image/jpeg", 0.88);
      // a photo kept as a PNG or WebP would make a huge PDF: a JPEG when that's far smaller (drawings and screenshots stay as they are)
      if (png && blob.size > 1200000) { cx.globalCompositeOperation = "destination-over"; cx.fillStyle = "#fff"; cx.fillRect(0, 0, cv.width, cv.height); const j = await to("image/jpeg", 0.92); if (j && j.size < blob.size * 0.5) blob = j; }
      const data = new Uint8Array(await blob.arrayBuffer());
      const img = blob.type === "image/png" ? await doc.embedPng(data) : await doc.embedJpg(data), w = 612, h = Math.max(1, Math.round(612 * cv.height / cv.width)); doc.addPage([w, h]).drawImage(img, {x: 0, y: 0, width: w, height: h}); cv.width = cv.height = 0;
    }
    const some = bad.slice(0, 3).join(", ") + (bad.length > 3 ? ` and ${bad.length - 3} more` : "");
    if (!doc.getPageCount()) throw new Error(`Couldn't read ${bad.length === 1 ? "that picture" : "those pictures"}. Try a JPEG or PNG${bad.some(n => /\.hei[cf]$/i.test(n)) ? " (this browser can't open HEIC photos)" : ""}.`);
    pdeStamp(doc);
    return {bytes: await doc.save(), pages: doc.getPageCount(), note: bad.length ? `Left out ${bad.length === 1 ? "a picture" : `${bad.length} pictures`} this browser couldn't read: ${some}` : ""};
  }

  /* ---------- PDF Batch: one change to many PDFs ---------- */
  const BATCH = {stop: false};
  function batchOpen(){
    const list = pdfFiles(), m = lib() ? lib().me() : {};
    if (!list.length) { toast("No PDFs here to change"); return; }
    dialogOf("pdtBatch", `<div class="sheet">${head("PDF Batch", "The same change to several PDFs at once. Each one gets a new version (passwords make a ZIP to download instead).")}
      <div class="sheet-body pdt-body">
        <div class="row-actions"><button type="button" class="link-btn" data-pdt="all">Select All</button><button type="button" class="link-btn" data-pdt="none">Select None</button></div>
        <ul class="pdt-files">${list.map(f => `<li><label class="pde-chk"><input type="checkbox" data-pdt-f="${esc(f.id)}"> ${esc(f.name)} <span class="mini">${mb(curRev(f).size || 0)}</span></label><span class="mini" data-pdt-st="${esc(f.id)}"></span></li>`).join("")}</ul>
        <label class="f"><span class="lh">Change</span><select data-pdt="act"><option value="small">Make smaller</option><option value="header">Add a header and page numbers</option><option value="wm">Add a watermark</option><option value="lock">Lock form answers and markup</option><option value="pw">Protect with a password (download a ZIP)</option>${lib() && lib().ocrHere() || aiReady() ? `<option value="ocr">Recognize text in scans</option>` : ""}</select></label>
        <div id="pdtBatchOpts"></div><p class="mini" id="pdtBatchMsg" aria-live="polite"></p>
      </div><div class="sheet-foot"><span class="spacer"></span><button type="button" class="btn" data-pdt="close">Close</button><button type="button" class="btn primary" data-pdt="run">Change Them</button></div></div>`);
    batchOptions();
    void m;
  }
  function batchOptions(){
    const box = $("#pdtBatchOpts"), act = (document.querySelector('#pdtBatch [data-pdt="act"]') || {}).value, m = lib() ? lib().me() : {}; if (!box) return;
    box.innerHTML = act === "small" ? `<label class="f"><span class="lh">How small</span><select data-pdt="dpi"><option value="150">Smaller (pictures at 150 dpi)</option><option value="100">Smallest (pictures at 100 dpi)</option></select></label>`
      : act === "header" ? `<label class="f"><span class="lh">Header</span><input type="text" data-pdt="htext" maxlength="200" value="${esc([m.name, lib() ? lib().todayText() : ""].filter(Boolean).join(" · "))}"></label><label class="f"><span class="lh">Page numbers</span><select data-pdt="hnum"><option value="bc">Bottom center: Page 1 of 9</option><option value="br">Bottom right: Page 1 of 9</option><option value="none">None</option></select></label>`
      : act === "wm" ? `<label class="f"><span class="lh">Watermark</span><input type="text" data-pdt="wm" maxlength="60" value="DRAFT"></label>`
      : act === "pw" ? `<div class="pde-row2"><label class="f"><span class="lh">Password</span><input type="password" data-pdt="pw1" autocomplete="new-password"></label><label class="f"><span class="lh">Type it again</span><input type="password" data-pdt="pw2" autocomplete="new-password"></label></div><p class="mini">Studyboard doesn't keep the password, so remember it. Your copies in Studyboard stay without one.</p>`
      : act === "ocr" && lib().ocrHere() ? `<p class="mini">The pages are read on this device: nothing is sent anywhere. Pages that already have text are skipped.</p>`
      : act === "ocr" ? (() => { const W = lib().aiWhoGets(); return `<div class="pde-ai-note" role="note"><b>Pictures of the pages are sent to ${esc(W.company)}.</b> For each PDF you pick, Studyboard sends a picture of each page that has no text yet to <b>${esc(W.company)} ${esc(W.product)}</b> to read its words. Nothing else is sent. Pages that already have text are skipped.</div>`; })()
      : `<p class="mini">Form answers and highlights or comments saved into these PDFs become part of the page.</p>`;
  }
  async function batchRun(){
    const d = document.getElementById("pdtBatch"), ids = [...d.querySelectorAll("[data-pdt-f]:checked")].map(x => x.dataset.pdtF), act = d.querySelector('[data-pdt="act"]').value, msg = $("#pdtBatchMsg");
    if (!ids.length) { msg.textContent = "Pick the PDFs to change."; return; }
    const val = k => (d.querySelector(`[data-pdt="${k}"]`) || {}).value;
    if (act === "pw" && ((val("pw1") || "").length < 4 || val("pw1") !== val("pw2"))) { msg.textContent = (val("pw1") || "").length < 4 ? "Use a password of 4 characters or more." : "The two passwords don't match."; return; }
    const here = act === "ocr" && lib().ocrHere();
    if (act === "ocr" && !here && !(await askBox({title: "Send Page Pictures?", text: `Pictures of the pages without text in ${ids.length} PDF${ids.length === 1 ? "" : "s"} go to ${lib().aiWhoGets().company}.`, yes: "Send Them", no: "Cancel"}))) return;
    const run = d.querySelector('[data-pdt="run"]'); run.disabled = true; d.dataset.busy = "1"; BATCH.stop = false;
    const L = await lib().loadLib(), zip = []; let ok = 0, fail = 0;
    for (const fid of ids) {
      const st = d.querySelector(`[data-pdt-st="${CSS.escape(fid)}"]`), f = state.files[fid], set = t => { if (st) st.textContent = t; };
      if (!f || BATCH.stop) continue;
      try {
        set("Working…");
        const rev = curRev(f), bytes = await lib().pdfBytesOf(rev.assetId), pending = (Array.isArray(f.pe) ? f.pe : []).filter(e => e && e.a === rev.assetId);
        let out = null, label = "";
        if (act === "ocr") {
          await loadPdfJs(); const pd = await window.pdfjsLib.getDocument({data: bytes.slice(), ...PDF_OPTS}).promise, need = [];
          for (let n = 1; n <= pd.numPages; n++) { const tc = await (await pd.getPage(n)).getTextContent(); if (tc.items.filter(i => String(i.str || "").trim()).length < 3) need.push(n); }
          if (!need.length) { set("Already has text"); try { pd.destroy(); } catch (e) {} continue; }
          const read = await lib().ocrRead(pd, need, (d, t) => set(`Reading pages (${d} of ${t} done)…`), null, {by: here ? "here" : "ai", lang: lib().ocrLang()}); try { pd.destroy(); } catch (e) {}
          const base = pending.length ? (await bakeAll(bytes, pending.map(e => Object.assign({}, e)), {})).bytes : bytes;
          out = (await lib().ocrApply(base, read)).bytes; label = `text recognized on ${need.length} page${need.length === 1 ? "" : "s"}`;
        } else {
          const edits = pending.map(e => Object.assign({}, e)).filter(e => !(act === "header" && e.k === "h") && !(act === "wm" && e.k === "m")), opts = {};
          if (act === "header") edits.push({id: uid(), a: rev.assetId, p: 1, k: "h", text: val("htext") || "", pos: "tr", num: val("hnum"), fmt: "pnn", fs: 10});
          if (act === "wm") edits.push({id: uid(), a: rev.assetId, p: 1, k: "m", text: val("wm") || "DRAFT", fs: 60, c: "#c0262d", op: 0.18});
          if (act === "lock") opts.flatten = true;
          if (act === "small") { opts.compress = Number(val("dpi")) || 150; opts.recode = lib().recode; }
          const r = await bakeAll(bytes, edits, opts); out = r.bytes;
          label = {small: "made smaller", header: "header and page numbers added", wm: "watermark added", lock: "locked", pw: ""}[act];
          if (act === "small" && out.length >= bytes.length * 0.97) { set("Already small"); continue; }
        }
        if (act === "pw") { zip.push({name: (f.name || curRev(f).name).replace(/(\.pdf)?$/i, ".pdf"), data: await lib().protect(out, {pw: val("pw1"), print: true, copy: false})}); set("Protected"); ok++; continue; }
        await newVersion(fid, out, label); set(act === "small" ? `Done: ${mb(bytes.length)} → ${mb(out.length)}` : "Done"); ok++;
      } catch (err) { set((err && err.message) || "Couldn't change this one"); fail++; }
    }
    if (zip.length) await deliverAny(zipMany(zip), "Protected PDFs.zip", "application/zip");
    msg.textContent = `${ok} changed${fail ? `, ${fail} couldn't be` : ""}.`; run.disabled = false; delete d.dataset.busy;
  }
  // the editor's waiting edits baked in with what they need (their pictures and signatures, and fonts added on this device), the
  // same as the editor's own Save. If any of it isn't on this device the file is left as it is: the new version would lose them,
  // and the waiting edits are taken off the file with it
  async function bakeAll(bytes, edits, opts){
    const need = edits.some(e => e && (e.ff || ((e.k === "i" || e.k === "x") && e.img))) || pdeNeeds(edits).size;
    const extra = need && lib().bakeOpts ? await lib().bakeOpts(edits) : {};
    const r = await pdeBake(await lib().loadLib(), bytes, edits, Object.assign({}, extra, opts));
    const rp = r && r.report || {};
    if (rp.missingImages || rp.missingFonts) throw new Error("This PDF has edits waiting whose pictures or fonts aren't on this device. Open it in Edit and save it first.");
    return r;
  }
  // a new version of a file, made outside the reader (highlights and handwriting come along; its edits are now in the file)
  async function newVersion(fid, bytes, label){
    const assets = await getAssets().catch(() => null); if (!assets) throw new Error("This device can't store files here");
    const f0 = state.files[fid], name = curRev(f0).name || f0.name, old = curRev(f0).assetId;
    const up = await assets.upload(new File([bytes], name, {type: "application/pdf"}), {type: "application/pdf", courseId: f0.courseId, folderId: f0.folderId});
    try { await idbSet("pdf:" + up.id, new Blob([bytes], {type: "application/pdf"})); } catch (e) {}
    const n = clone(state.files[fid]);
    n.revs = n.revs.concat(Object.assign({assetId: up.id, size: up.sizeBytes || bytes.length, type: "application/pdf", at: Date.now(), name}, up.localRel ? {localRel: up.localRel} : {}));
    if (Array.isArray(n.hl)) n.hl = n.hl.map(h => h && h.a === old ? Object.assign({}, h, {a: up.id}) : h);
    if (Array.isArray(n.ink)) n.ink = n.ink.map(s => s && s.a === old ? Object.assign({}, s, {a: up.id}) : s);
    const rest = (Array.isArray(n.pe) ? n.pe : []).filter(e => e && e.a !== old); if (rest.length) n.pe = rest; else delete n.pe;
    n.updated = Date.now();
    applyChanges([{kind: "file", id: fid, after: n}], `${n.name}: Rev ${revLetter(n.revs.length - 1)} ${label}`);
  }

  /* Wiring */
  // a file dropped on the Convert box goes through the same input as one chosen
  document.addEventListener("dragover", ev => { const d = ev.target.closest && ev.target.closest("#pdtDrop"); if (!d) return; ev.preventDefault(); d.classList.add("over"); });
  document.addEventListener("dragleave", ev => { const d = ev.target.closest && ev.target.closest("#pdtDrop"); if (d && !d.contains(ev.relatedTarget)) d.classList.remove("over"); });
  document.addEventListener("drop", ev => { const d = ev.target.closest && ev.target.closest("#pdtDrop"); if (!d) return; ev.preventDefault(); d.classList.remove("over");
    const inp = d.querySelector("[data-pdt-in]"), fl = ev.dataTransfer && ev.dataTransfer.files; if (!inp || !fl || !fl.length) return;
    try { inp.files = fl; } catch { return; } inp.dispatchEvent(new Event("change", {bubbles: true})); });
  document.addEventListener("change", async ev => {
    const t = ev.target; if (!t.closest) return;
    if (t.closest("#pdtConv")) {
      if (t.matches("[data-pdt-more]")) {
        const more = [...(t.files || [])], pics = more.filter(f => kindOf(f.name, f.type) === "img"), s = CONV.src; t.value = ""; if (!pics.length || !s || s.kind !== "img" || CONV.busy) return;
        s.files.push(...pics); s.urls.push(...pics.map(f => URL.createObjectURL(f))); convSay(""); convertOptions();
      } else if (t.matches("[data-pdt-in]")) {
        const files = [...(t.files || [])]; t.value = ""; if (!files.length) return;
        if (CONV.busy) { toast("Still converting. Stop it first, or wait."); return; }
        const kinds = files.map(f => kindOf(f.name, f.type)), old = files.find(f => /\.(doc|ppt)$/i.test(f.name));
        if (kinds.some(k => !k)) { convSay(old ? `${esc(old.name)} is an older Office file. Open it in Word or PowerPoint, save it as .docx or .pptx, and try that.` : "Use a PDF, a Word (.docx) or PowerPoint (.pptx) file, or pictures.", true); return; }
        if (files.length > 1 && kinds.some(k => k !== "img")) { convSay("Pick one document at a time (or several pictures).", true); return; }
        convSet({kind: kinds[0], files, bytes: async i => new Uint8Array(await files[i].arrayBuffer())});
      } else if (t.name === "pdtHow") { const q = $("#pdtHowNote"); if (q) q.textContent = HOW_NOTE[t.value];
      } else if (t.name === "pdtTo") {
        const pic = t.value !== "docx"; document.querySelectorAll("#pdtConv [data-pdt-for]").forEach(x => { x.hidden = (x.dataset.pdtFor === "pic") !== pic; });
      } else if (t.dataset.pdt === "pick") {
        const f = state.files[t.value]; t.value = ""; await convPick(f);
      }
    }
    if (t.closest("#pdtBatch") && t.dataset.pdt === "act") batchOptions();
  });
  document.addEventListener("click", ev => {
    const b = ev.target.closest && ev.target.closest("[data-pdt]"); if (!b || b.tagName === "SELECT" || b.tagName === "INPUT") return;
    const d = b.closest("dialog"), k = b.dataset.pdt;
    if (k === "tool") { toolGo(b.dataset.id); return; }
    if (k === "close") { if (d && d.dataset.busy) { if (d.id === "pdtConv") { CONV.stop = true; toast("Stopping…"); } else { BATCH.stop = true; toast("Stopping after this file…"); } return; } if (d) d.close(); }
    else if (k === "stop") { CONV.stop = true; b.disabled = true; }
    else if (k === "up" || k === "down" || k === "out") {
      const s = CONV.src, n = Number(b.dataset.n), to = k === "up" ? n - 1 : n + 1; if (!s || s.kind !== "img" || CONV.busy) return;
      if (k === "out") { s.files.splice(n, 1); const [u] = s.urls.splice(n, 1); URL.revokeObjectURL(u); }
      else if (s.files[to]) [s.files, s.urls].forEach(a => { [a[n], a[to]] = [a[to], a[n]]; });
      convertOptions(); const nx = document.querySelector(`#pdtConv [data-pdt="${k}"][data-n="${k === "out" ? Math.min(n, s.files.length - 1) : to}"]:not([disabled])`) || document.querySelector(`#pdtConv .pdt-pics [data-n="${to}"]:not([disabled])`); if (nx) nx.focus();
    }
    else if (k === "scan") { if (d) d.close(); SBPDE.scan(); }
    else if (k === "openfile") { if (d) d.close(); if (dlg.open) dlg.close(); if (P.openReader) P.openReader(b.dataset.id); }
    else if (k === "go") convertGo();
    else if (k === "run") batchRun();
    else if (k === "all" || k === "none") d.querySelectorAll("[data-pdt-f]").forEach(x => { x.checked = k === "all"; });
  });
  /* PDF Tools, in Files: the one way in to everything that changes a file itself. Convert (and Batch) work on any file; the rest
     work on one PDF, which opens in the Reader with that tool ready (99-pdf-edit.js) */
  const TOOLS_WHY = "PDF Tools are part of Studyboard Pro: convert files, add page numbers and a header, stamps, a watermark, fillable fields, links, bookmarks and a password, redact private words and pictures, and compare versions. Reading and highlighting are free.";
  const tIco = d => `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const T_CONV = '<path d="M20 11a8 8 0 0 0-14.9-3.9M4 13a8 8 0 0 0 14.9 3.9"/><path d="M4 4v4h4M20 20v-4h-4"/>', T_TOOLS = '<path d="M4 19.5V5a2 2 0 0 1 2-2h12v18H6a2 2 0 0 1-2-1.5z"/><path d="M8 8h6M8 12h4"/><path d="M15 16l2 2 4-4"/>';
  function toolsOpen(){
    // every PDF, the ones in the course that's open first; the one used last is picked
    const free = P.locked(), list = Object.values(state.files || {}).filter(isPdfFile).sort((a, b) => a.name.localeCompare(b.name)).slice(0, 500), here = pdfFiles(), last = here.concat(list).reduce((a, f) => { const t = x => Math.max(Number(x.updated) || 0, Number(x.created) || 0, Number(curRev(x).at) || 0) + (here.length < list.length && here.includes(x) ? 1e14 : 0); return !a || t(f) > t(a) ? f : a; }, null), per = window.SBPDE && SBPDE.ptools ? SBPDE.ptools().filter(t => t.id !== "convert") : [];
    const row = (attrs, icon, label, sub) => `<button type="button" class="pdt-tool" ${attrs}>${tIco(icon)}<span><b>${esc(label)}</b><span class="mini">${esc(sub)}</span></span></button>`;
    dialogOf("pdtTools", `<div class="sheet">${head("PDF Tools", "")}
      <div class="sheet-body pdt-body">
        ${free ? `<p class="pdt-pro" role="note">${typeof PRO_BADGE === "string" ? PRO_BADGE : ""}<span>PDF Tools come with Studyboard Pro. Reading and highlighting a PDF are free.</span></p>` : ""}
        <h3 class="pdt-h">Any File</h3>
        <div class="pdt-tools">${row('data-pdt="tool" data-id="convert"', T_CONV, "Convert", "PDF to Word or pictures, and Word, PowerPoint or pictures to PDF")}${PDT_BATCH ? row('data-pdt="tool" data-id="batch"', T_TOOLS, "PDF Batch", "The same change to many PDFs at once") : ""}</div>
        <h3 class="pdt-h">One PDF</h3>
        ${list.length ? `<label class="f"><span class="lh">PDF</span><select data-pdt="tfile" id="pdtToolFile" aria-label="The PDF to change">${fileOpts(list, last && last.id)}</select></label>
        <div class="pdt-tools">${per.map(t => row(`data-pdt="tool" data-id="${esc(t.id)}"`, t.icon, t.label, t.sub)).join("")}</div>`
          : `<p class="mini">Add a PDF to Files first. These tools then open it with page numbers, a stamp, a watermark, fields, links, bookmarks, redacting or a password ready to use.</p>`}
      </div></div>`);
  }
  function toolGo(id){
    const d = document.getElementById("pdtTools"), fid = d && d.querySelector("#pdtToolFile") ? d.querySelector("#pdtToolFile").value : "";
    // free plan: the term's free PDF keeps its own PDF Tools (as in its reader); every other PDF, Convert and Batch are Pro
    const ownFree = id !== "convert" && id !== "batch" && fid && window.SBPDE && SBPDE.freeEdit && SBPDE.freeEdit(fid) === "open";
    if (P.locked() && !ownFree) { if (d && d.open) d.close(); if (typeof PLAN !== "undefined" && PLAN) PLAN.openSheet(TOOLS_WHY); return; }
    if (id === "convert" || id === "batch") { if (d && d.open) d.close(); if (!lib()) return; if (id === "convert") convertOpen(); else batchOpen(); return; }
    if (!fid || !state.files[fid] || !(window.SBPDE && SBPDE.openTool)) return;
    if (d && d.open) d.close();
    SBPDE.openTool(fid, id);
  }
  hook("act", (act) => {
    if (act !== "pdt-convert" && act !== "pdt-batch" && act !== "pdt-tools") return false;
    // the list of tools opens for everyone (a free plan sees what each does); using one is Pro
    if (act === "pdt-tools") { if (dlg.open) dlg.close(); toolsOpen(); return true; }
    if (P.locked()) { if (typeof PLAN !== "undefined" && PLAN) PLAN.openSheet(TOOLS_WHY); return true; }
    if (!lib()) return true;
    if (act === "pdt-convert") convertOpen(); else batchOpen();
    return true;
  });
  SBPDFT = window.SBPDFT = {
    pages: (t, n) => pageList(t, n),
    filesBtns: () => inPreview() ? "" : `<button type="button" class="btn small" data-act="pdt-tools">${tIco(T_TOOLS)}PDF Tools${P.locked() && typeof PRO_BADGE === "string" ? " " + PRO_BADGE : ""}</button>`,
    convert: (id, a) => { if (lib()) convertOpen(id, a); },
    review: {on: REVIEW_ON, norm: reviewNorm, merge: reviewMerge, can: reviewCan, key: reviewKey, memoryStore: reviewMemoryStore}
  };
  const css = document.createElement("style");
  css.textContent = `
.pdt-dlg{width:min(720px,calc(100% - 24px))}
@media (max-width:600px){.pdt-dlg{width:100%}}
.pdt-sub{margin:10px 18px 4px}
.pdt-body{display:grid;gap:12px}
.pdt-body select{max-width:100%}
.pdt-files{list-style:none;margin:0;padding:0;display:grid;gap:4px;max-height:40vh;overflow:auto;border:1px solid var(--line);border-radius:10px;padding:6px 10px}
.pdt-files li{display:flex;align-items:center;justify-content:space-between;gap:10px}
.pdt-drop.small{padding:10px;display:flex;flex-direction:row;align-items:center;gap:10px;flex-wrap:wrap}
.pdt-drop.small > p{display:none}
.pdt-drop.small > select{flex:1;min-width:150px;width:auto;margin:0}
@media (hover:none){.pdt-dropsay{display:none!important}}
.pdt-file{margin:0;overflow-wrap:anywhere}
#pdtConvOpts{display:grid;gap:10px}
#pdtConvOpts:empty,#pdtConvMsg:empty,#pdtConvGo:empty{display:none}
#pdtConvOpts > *{margin:0}
#pdtConvMsg{flex:1 1 100%;margin:0;max-height:26vh;overflow:auto;font-size:.88rem;color:var(--ink)}
#pdtConvMsg.pdt-bad{color:var(--late)}
.pdt-pics{list-style:none;margin:0;padding:0;display:grid;gap:6px;max-height:46vh;overflow:auto}
.pdt-pics li{display:flex;align-items:center;gap:8px;padding:6px 8px;border:1px solid var(--line);border-radius:10px;background:var(--surface)}
.pdt-pics img{flex:none;width:44px;height:52px;object-fit:cover;border-radius:6px;background:var(--soft)}
.pdt-pn{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:.88rem}
.pdt-pics .icon-btn{flex:none}
.pdt-pics .icon-btn[disabled]{opacity:.35}
.pdt-h{margin:4px 0 0;font:600 .95rem var(--display)}
/* with no PDF yet the note sits under its heading like the tools do, not a paragraph margin further down */
.pdt-h + p.mini{margin:0}
.pdt-tools{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:8px}
.pdt-tool{display:flex;align-items:flex-start;gap:10px;text-align:left;padding:10px 12px;border:1px solid var(--line);border-radius:12px;background:var(--surface);color:var(--ink);font:inherit;cursor:pointer;min-height:56px}
.pdt-tool:hover,.pdt-tool:focus-visible{border-color:var(--accent);background:color-mix(in srgb,var(--accent) 6%,var(--surface))}
.pdt-tool svg{flex:none;margin-top:2px;color:var(--accent)}
.pdt-tool > span{display:grid;gap:2px;min-width:0}
.pdt-tool .mini{color:var(--muted)}
.pdt-pro{display:flex;align-items:center;gap:8px;margin:0;padding:8px 12px;border-radius:10px;background:var(--soft);font-size:.9rem}
`;
  document.head.appendChild(css);
})();
