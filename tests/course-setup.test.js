// The pure rules of setting up a course from a link (97-course-setup.js)
const fs = require("fs"), path = require("path"), assert = require("assert");
const src = fs.readFileSync(path.join(__dirname, "..", "src", "js", "97-course-setup.js"), "utf8").match(/\/\*CS-START\*\/([\s\S]*?)\/\*CS-END\*\//)[1];
const T = new Function(src + "; return {csParse, csLabel, csTopic, csName, csPick};")();
assert.deepStrictEqual(T.csParse("UBC.ca/biol121"), {school: "ubc.ca", course: "BIOL121"});
["", null, "ubc.ca", "ubc.ca/", "ubc.ca/BIOL 121", "a/b/c", "<b>/x1", "ubc.ca/" + "A".repeat(40)].forEach(v => assert.strictEqual(T.csParse(v), null, String(v)));
assert.strictEqual(T.csLabel("BIOL121"), "BIOL 121"); assert.strictEqual(T.csLabel("01119115"), "01119115");
assert.strictEqual(T.csTopic("BIOL 121 Review: Genetics", "BIOL 121"), "Review: Genetics"); assert.strictEqual(T.csTopic("BIOL 121", "BIOL 121"), "BIOL 121"); assert.strictEqual(T.csTopic("Cells", "BIOL 121"), "Cells");
assert.strictEqual(T.csName([{course: {name: "BIOL 121"}}, {course: {name: "Ecology"}}, {course: {name: "Genetics"}}, {course: {name: "Genetics"}}, {}], "BIOL 121"), "Genetics"); assert.strictEqual(T.csName([{}], "BIOL 121"), "");
const p = T.csPick([{code: "a", name: "B"}, {code: "b", name: "A"}, {code: "c", name: "Final Review"}, {name: "no code"}], 2).map(x => x.code); assert.deepStrictEqual(p, ["c", "b"]);
console.log("course-setup.test: passed");
