// node tests/slim.test.js : the slimmed files the website and the apps ship (scripts/slim.js) are the same code on the same lines
const assert = require("assert"), fs = require("fs"), path = require("path"), vm = require("vm");
const SL = require("../scripts/slim"), root = path.join(__dirname, "..");
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
const lines = s => s.split("\n").length, run = s => vm.runInNewContext(s);

const src = `/* top
   comment */
(function(){
  "use strict";   // why
  const a = "arrow → and emoji 😀, not // a comment", b = \`  first
    kept indent → \${ /* here */ a.length }
  \`;
  const re = /[→–]\\/\\/x|é/u, c = 4 /* four */ / 2, d = a/**/ .length;
  return JSON.stringify([a, b, re.test("→//x"), re.test("é"), re.test("n"), c, d]);
})()
`;
const out = SL.js(src);
ok(run(out) === run(src), "the code gives the same answer, line breaks, arrows and emoji included");
ok(lines(out) === lines(src), "every line keeps its number");
ok(!/why|top|four|here \*/.test(out) && !/^\s+const/m.test(out), "comments and indentation are gone");
ok(/^[\x00-\x7f]*$/.test(out), "only plain ASCII is left");
ok(out.includes("    kept indent"), "spaces inside text over several lines stay");
ok(run(SL.js("(() => { let x = 1\n/* a\n b */ ;[1].forEach(v => { x += v })\nreturn x })()")) === 2, "a comment over a line break still ends the line");
assert.throws(() => SL.js('const s = "\\é";'), /backslash/); ok(true, "text an escape would change is refused");
{ const said = []; ok(SL.slim("a.js", "const = 1", m => said.push(m)) === "const = 1" && said.length === 1, "code that can't be read ships as it was, with a warning"); }
const css = SL.css('/* a */\n.x::before{ content:"/* kept */  →"; /* b\n c */\n    color:red }\n.a/* x */.b{background:url(data:image/svg+xml;/*no*/)}\n');
ok(css === '\n.x::before{ content:"/* kept */  →";\n\ncolor:red }\n.a/**/.b{background:url(data:image/svg+xml;/*no*/)}\n', "styles: comments go, quoted text and addresses stay, a.b isn't split");

// the real files: each one must slim (a file that can't would ship as it is, bigger and in two bytes a character)
for (const f of fs.readdirSync(path.join(root, "bundle"))) {
  const text = fs.readFileSync(path.join(root, "bundle", f), "utf8"), said = [], s = SL.slim(f, text, m => said.push(m));
  ok(!said.length && lines(s) === lines(text), "bundle/" + f + " slims, line for line" + (said.length ? ": " + said : ""));
  if (f === "app.js") {
    ok(s.length < text.length * 0.92 && /^[\x00-\xff]*$/.test(s), `bundle/app.js is smaller (${(text.length / 1e6).toFixed(1)} to ${(s.length / 1e6).toFixed(1)} million characters), one byte each`);
    new vm.Script(s); ok(true, "and it compiles");
  }
}
console.log(n + " checks passed");
