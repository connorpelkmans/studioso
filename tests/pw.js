// Shared Playwright loader for the browser tests (*.e2e.js, *.pw.js)
const fs = require("fs");

const FALLBACK_MODULE = "/opt/node-tools/node_modules/playwright";
const FALLBACK_CHROMIUM = "/opt/pw-browsers/chromium";

function loadPlaywright() {
  const override = process.env.PLAYWRIGHT_MODULE || process.env.PW_MODULE;
  if (override) return require(override);
  try { return require("playwright"); } catch (e) {
    if (e.code !== "MODULE_NOT_FOUND") throw e;
    return require(FALLBACK_MODULE);
  }
}

function chromiumExecutable() {
  const env = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE || process.env.CHROMIUM_PATH || process.env.PW_CHROMIUM;
  if (env) return env;
  return fs.existsSync(FALLBACK_CHROMIUM) ? FALLBACK_CHROMIUM : undefined;
}

const playwright = loadPlaywright();
const executablePath = chromiumExecutable();
// With no browser path set, Playwright's headless launch uses chromium-headless-shell, a separate build students never run.
// Some things behave differently there (SpeechRecognition.available() froze the page; a focused element could scroll the whiteboard),
// so launches without a path or channel of their own use a full browser in its new headless mode: PW_CHANNEL if set, else
// Playwright's own Chromium. (CI sets PW_CHROMIUM to Chrome for Testing, the same build as local runs.) PW_HEADLESS_SHELL=1 keeps the old behaviour.
if (!executablePath && process.env.PW_HEADLESS_SHELL !== "1") {
  const launch = playwright.chromium.launch.bind(playwright.chromium);
  const persistent = playwright.chromium.launchPersistentContext.bind(playwright.chromium);
  const full = (o = {}) => o.executablePath || o.channel ? o : Object.assign({}, o, {channel: process.env.PW_CHANNEL || "chromium"});
  playwright.chromium.launch = o => launch(full(o));
  playwright.chromium.launchPersistentContext = (dir, o) => persistent(dir, full(o));
}
// Tests never reach the live Supabase project: made-up sign-ins filled its Realtime log with "Failed to validate JWT signature", and pages opened
// here were counted in its stats. Its address isn't found in a test's browser (web sockets and service workers included); what a test answers
// itself with route() still works, as that happens before the address is looked up. SB_LIVE=1 lets the calls through.
const LIVE = "pivcmrqcjseycjkbocmc.supabase.co";
if (process.env.SB_LIVE !== "1") {
  // (behind a proxy the proxy would look the address up, so this one skips it)
  for (const k of ["NO_PROXY", "no_proxy"]) { const v = process.env[k] || ""; if (!v.split(",").includes(LIVE)) process.env[k] = v ? v + "," + LIVE : LIVE; }
  const launch = playwright.chromium.launch.bind(playwright.chromium);
  const persistent = playwright.chromium.launchPersistentContext.bind(playwright.chromium);
  const cut = (o = {}) => Object.assign({}, o, {args: (o.args || []).concat(`--host-resolver-rules=MAP ${LIVE} ~NOTFOUND`)});
  playwright.chromium.launch = o => launch(cut(o));
  playwright.chromium.launchPersistentContext = (dir, o) => persistent(dir, cut(o));
}
module.exports = {playwright, chromium: playwright.chromium, executablePath};
