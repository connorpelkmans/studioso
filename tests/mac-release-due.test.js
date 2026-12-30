// When a merge puts a new Mac version on the website (scripts/mac-release-due.js)
const assert = require("assert"), fs = require("fs"), path = require("path");
const { decide } = require("../scripts/mac-release-due.js");
const wf = f => fs.readFileSync(path.join(__dirname, "..", ".github/workflows", f), "utf8");
const run = (version, conclusion) => ({ version, conclusion, url: "u" });
assert(decide("1.15.12", "v1.15.11", []).start, "a newer version is released");
assert(decide("1.16.0", "v1.15.11", [run("1.15.11", "success")]).start, "an earlier version's run doesn't hold it back");
assert(decide("1.15.10", "v1.15.9", []).start, "versions compare by number");
assert(!decide("1.15.11", "v1.15.11", []).start, "the same version isn't released again");
assert(!decide("1.15.9", "v1.15.11", []).start, "an older one never replaces a newer one");
assert(!decide("1.15.12", "v1.15.11", [run("1.15.12", null)]).start, "one already running isn't started twice");
const f = decide("1.15.12", "v1.15.11", [run("1.15.12", "failure")]);
assert(!f.start && f.failed, "a failed one is reported, not tried again with every merge");
assert(decide("1.15.12", "v1.15.11", [run("1.15.12", "cancelled")]).start, "a cancelled one is started again");
assert.throws(() => decide("1.15.12", undefined, []), "with the published version unknown, nothing is released");
assert.throws(() => decide("", "v1.15.11", []));
// the pieces that have to agree with each other
assert(/^run-name: "Desktop build: \$\{\{ inputs\.kind \|\| github\.ref_name \}\}"$/m.test(wf("build-desktop.yml")), "release runs carry the name the check looks for");
assert(/gh workflow run mac-release\.yml --ref main/.test(wf("auto-merge.yml")), "Auto-merge starts the check, as its merges don't trigger a push");
console.log("mac-release-due: passed");
