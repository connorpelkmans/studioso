// The Exam Prep engine (the pure code between EXAMPREP-START and EXAMPREP-END), from src/js, or from FC_SRC to compare another version
const fs = require("fs"), path = require("path");
const s = fs.readFileSync(path.join(process.env.FC_SRC || path.join(__dirname, "..", "..", "src", "js"), "97-examprep.js"), "utf8");
module.exports = new Function(s.slice(s.indexOf("/*EXAMPREP-START*/"), s.indexOf("/*EXAMPREP-END*/")) + ";return EXAMPREP;")();
