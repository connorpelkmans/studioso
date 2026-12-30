// Starts the signed Mac release (build-desktop.yml, kind "release") when main's version is newer than the one the website offers.
// Run by .github/workflows/mac-release.yml after every merge. Each version is started once: a run that failed isn't tried again by
// itself (Mac time costs money, and the same failure would come back with every merge); re-run it from the Actions tab.
const { execFileSync } = require("child_process");
// what the website's Mac download and the installed apps' updates come from
const PUBLISHED = "https://github.com/connorpelkmans/installers/releases/latest/download/latest-mac.yml";
const isVer = v => /^\d+\.\d+\.\d+$/.test(String(v || ""));
const newer = (a, b) => { const x = a.split(".").map(Number), y = b.split(".").map(Number); for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] > y[i]; return false; };

// version: main's. published: the version the website offers. runs: earlier release runs, each {version, conclusion, url}
function decide(version, published, runs) {
  const pub = String(published || "").replace(/^v/, "");
  if (!isVer(version)) throw new Error(`package.json's version isn't like 1.2.3: ${version}`);
  if (!isVer(pub)) throw new Error(`the published version isn't like 1.2.3: ${published}`);
  if (!newer(version, pub)) return { start: false, why: `The website already offers ${pub}; main is ${version}. Nothing to release.` };
  const run = runs.find(r => r.version === version && r.conclusion !== "cancelled");
  if (!run) return { start: true, why: `Main is ${version} and the website offers ${pub}: releasing ${version}.` };
  const failed = run.conclusion && run.conclusion !== "success";
  return { start: false, failed: !!failed, why: failed ? `The release of ${version} failed (${run.url}). Look at why, then re-run it from there.` : `The release of ${version} was already started (${run.url}).` };
}
module.exports = { decide };

if (require.main === module) (async () => {
  const REPO = process.env.GITHUB_REPOSITORY;
  const gh = (...a) => execFileSync("gh", a, { encoding: "utf8" });
  const api = p => JSON.parse(gh("api", p));
  const versionAt = sha => { try { return JSON.parse(Buffer.from(api(`repos/${REPO}/contents/package.json?ref=${sha}`).content, "base64").toString("utf8")).version; } catch (e) { return ""; } };
  const res = await fetch(PUBLISHED); if (!res.ok) throw new Error(`${PUBLISHED}: ${res.status}`);
  const version = versionAt("main"), published = (/^version: *(\S+)/m.exec(await res.text()) || [])[1];
  // build-desktop.yml names its runs after their kind ("Desktop build: release")
  const runs = api(`repos/${REPO}/actions/workflows/build-desktop.yml/runs?per_page=30`).workflow_runs
    .filter(r => r.display_title === "Desktop build: release").map(r => ({ version: versionAt(r.head_sha), conclusion: r.conclusion, url: r.html_url }));
  const d = decide(version, published, runs);
  console.log(d.failed ? `::warning::${d.why}` : d.why);
  if (d.start) gh("workflow", "run", "build-desktop.yml", "--repo", REPO, "--ref", "main", "-f", "kind=release");
})().catch(e => { console.error(`::error::Couldn't check for a Mac release: ${e.message}`); process.exit(1); });
