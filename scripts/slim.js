#!/usr/bin/env node
// Slims the app's code and styles for shipping (scripts/build-site.js and prepare.js call it; bundle/ itself stays as written)
//
// It takes out comments and the spaces around lines, and writes characters outside plain ASCII as \u escapes. Nothing is renamed,
// moved or joined, and every line keeps its number, so a crash report's "bundle/app.js:30412" is still that line of bundle/app.js
// (ERROR-REPORTING.md). The first download is about a seventh smaller. The escapes matter once it runs: with a single "→" anywhere in a
// script, a browser keeps every character of it in two bytes, which for this app is 15 MB of memory on a Chromebook or a phone.
//
// The result is read back and compared with the original, piece by piece. If anything at all differs, or the parser isn't
// installed, the file ships as it was.
"use strict";
const parser = () => require("acorn");
const OPTS = {ecmaVersion: "latest", sourceType: "script"};

// Everything in the code that isn't a comment or a space: [kind, start, end, value]
function tokens(acorn, text, onComment){
  const out = [];
  acorn.parse(text, Object.assign({}, OPTS, {onComment, onToken: t => {
    const v = t.value && t.value.pattern !== undefined ? t.value.pattern + "/" + t.value.flags : t.value;
    out.push([t.type.label, t.start, t.end, v]);
  }}));
  return out;
}
// A regular expression means the same with its characters escaped, so both are compared escaped
const ESC = /[^\x00-\x7f]/g, esc = c => "\\u" + c.charCodeAt(0).toString(16).padStart(4, "0");
const TEXT = {string: 1, template: 1, regexp: 1};

function js(text){
  const acorn = parser(), comments = [], src = String(text);
  const toks = tokens(acorn, src, (block, t, a, b) => comments.push([a, b]));
  if (/\bString\.raw\b/.test(src)) throw new Error("String.raw would show the escapes");
  // the pieces to change, in order: comments go (their line breaks stay), and text gets its escapes
  const cuts = comments.map(([a, b]) => {
    const lines = src.slice(a, b).replace(/[^\n]+/g, "");
    return [a, b, lines || (/\s/.test(src[a - 1] || " ") || /\s/.test(src[b] || " ") ? "" : " ")];
  });
  const kept = [];   // text that runs over a line break: the spaces around those lines are part of it
  for (const [kind, a, b] of toks) {
    if (!TEXT[kind]) continue;
    const s = src.slice(a, b);
    if (s.includes("\n")) kept.push([a, b]);
    if (ESC.test(s)) {
      // (a backslash right before one, "\é", is the character itself; an escape after it would be read as something else)
      if (/(?:^|[^\\])(?:\\\\)*\\[^\x00-\x7f]/.test(s)) throw new Error("a backslash before " + JSON.stringify(s.slice(0, 40)));
      cuts.push([a, b, s.replace(ESC, esc)]);
    }
    ESC.lastIndex = 0;
  }
  // line by line: which line starts and ends are inside such text
  const starts = [0]; for (let i = src.indexOf("\n"); i >= 0; i = src.indexOf("\n", i + 1)) starts.push(i + 1);
  let k = 0;
  const inside = starts.map(p => { while (k < kept.length && kept[k][1] < p) k++; return k < kept.length && kept[k][0] < p && p <= kept[k][1]; });
  cuts.sort((x, y) => x[0] - y[0]);
  let out = "", at = 0; for (const [a, b, s] of cuts) { out += src.slice(at, a) + s; at = b; } out += src.slice(at);
  out = out.split("\n").map((l, i) => {
    if (!inside[i]) l = l.replace(/^[ \t]+/, "");
    return inside[i + 1] ? l : l.replace(/[ \t\r]+$/, "");
  }).join("\n");
  // the same code, on the same lines?
  const now = tokens(acorn, out), lineOf = t => { let line = 1, p = 0; return i => { for (let n = t.indexOf("\n", p); n >= 0 && n < i; n = t.indexOf("\n", p)) { line++; p = n + 1; } return line; }; };
  const L1 = lineOf(src), L2 = lineOf(out);
  if (now.length !== toks.length) throw new Error("the code changed");
  for (let i = 0; i < now.length; i++) {
    const [k1, a1, , v1] = toks[i], [k2, a2, , v2] = now[i];
    const same = k1 === "regexp" ? String(v1).replace(ESC, esc) === v2 : v1 === v2;
    if (k1 !== k2 || !same || L1(a1) !== L2(a2)) throw new Error("the code changed at line " + L1(a1));
  }
  return out;
}

// Styles: comments and the spaces around lines (text in quotes and addresses stay as they are, and so does a line that runs on in one)
function css(text){
  const src = String(text).replace(/\r\n?/g, "\n");
  const out = src.replace(/"(?:\\[\s\S]|[^"\\])*"|'(?:\\[\s\S]|[^'\\])*'|url\(\s*[^"')\s][^)]*\)|\/\*[\s\S]*?\*\//g, (m, at) => {
    if (!m.startsWith("/*")) { if (m.includes("\n")) throw new Error("text over a line break"); return m; }
    const lines = m.replace(/[^\n]+/g, ""); if (lines) return lines;
    // between two words a comment keeps them apart without a space (a space means something in a selector)
    return /[\s{};,]/.test(src[at - 1] || " ") || /[\s{};,]/.test(src[at + m.length] || " ") ? "" : "/**/";
  });
  return out.split("\n").map(l => l.trim()).join("\n");
}

// One file's text, slimmed; its own text when that isn't possible. say(message) hears why
function slim(name, text, say = m => console.warn(m)){
  try { return /\.css$/.test(name) ? css(text) : /\.js$/.test(name) ? js(text) : text; }
  catch (e) { say("slim: " + name + " ships as it is (" + (e.code === "MODULE_NOT_FOUND" ? "acorn isn't installed: npm install" : e.message) + ")"); return text; }
}
module.exports = {js, css, slim};

if (require.main === module) {
  const fs = require("fs"), z = require("zlib"), mb = n => (n / 1e6).toFixed(2) + " MB";
  for (const f of process.argv.slice(2)) { const a = fs.readFileSync(f, "utf8"), b = slim(f, a), gz = s => mb(z.gzipSync(s).length); console.log(`${f}: ${mb(Buffer.byteLength(a))} -> ${mb(Buffer.byteLength(b))}, compressed ${gz(a)} -> ${gz(b)}`); }
}
