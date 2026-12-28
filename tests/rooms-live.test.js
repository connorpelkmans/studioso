// node tests/rooms-live.test.js: a study room's live channel (98-rooms.js connect) with the real Supabase library and a stand-in
// socket: a connection that drops for a moment comes back as it was, with who's here, and only a server without the room rules
// gets the plain channel.
"use strict";
const fs = require("fs"), path = require("path"), assert = require("assert"), root = path.join(__dirname, "..");
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
const src = fs.readFileSync(path.join(root, "src/js/98-rooms.js"), "utf8"), a = src.indexOf("  function connect(gid){"), z = src.indexOf("  function disconnect(){", a);
assert(a > 0 && z > a, "connect() is in 98-rooms.js");
const m = {exports: {}}; new Function("module", "exports", "self", fs.readFileSync(path.join(root, "vendor", fs.readdirSync(path.join(root, "vendor")).find(f => /^supabase-js-.*\.umd\.js$/.test(f))), "utf8") + "\n;if (typeof supabase !== 'undefined') module.exports = supabase;")(m, m.exports, globalThis);

function setup(allowed){   // allowed: the server lets you on the group's private channel
  const socks = [], joins = []; let up = true;
  class WS {
    constructor(){ this.readyState = 0; socks.push(this); setTimeout(() => { this.readyState = up ? 1 : 3; if (up) { if (this.onopen) this.onopen({}); } else if (this.onclose) this.onclose({code: 1006}); }, 5); }
    send(d){
      if (typeof d !== "string") return;
      const x = JSON.parse(d), arr = Array.isArray(x), [jr, ref, topic, ev, pl] = arr ? x : [x.join_ref, x.ref, x.topic, x.event, x.payload];
      const priv = ev === "phx_join" && pl.config.private; if (ev === "phx_join") joins.push(priv ? "private" : "public");
      const r = priv && !allowed ? {status: "error", response: {reason: "Unauthorized"}} : {status: "ok", response: ev === "phx_join" ? {postgres_changes: (pl.config.postgres_changes || []).map((c, i) => Object.assign({}, c, {id: i + 1}))} : {}};
      setTimeout(() => { if (this.readyState === 1) this.onmessage({data: JSON.stringify(arr ? [jr, ref, topic, "phx_reply", r] : {topic, event: "phx_reply", payload: r, ref, join_ref: jr})}); }, 5);
    }
    close(){ this.readyState = 3; if (this.onclose) this.onclose({code: 1000}); }
    drop(){ this.readyState = 3; if (this.onclose) this.onclose({code: 1006}); }
  }
  Object.assign(WS, {CONNECTING: 0, OPEN: 1, CLOSING: 2, CLOSED: 3});
  const c = m.exports.createClient("http://localhost:1", "k", {realtime: {transport: WS}, auth: {persistSession: false, autoRefreshToken: false}, global: {fetch: async () => new Response("{}")}});
  const R = {}, reads = [], none = () => {};
  const connect = new Function("R", "cli", "myId", "onPresence", "onCheer", "onRoomChange", "onPeopleChange", "trackMe", "loadRoomSoon", "navigator", src.slice(a, z) + "\nreturn connect;")(R, () => c, () => "me", none, none, none, none, none, g => reads.push(g), {onLine: true});
  return {R, connect, joins, reads, drop: () => socks[socks.length - 1].drop(), stop: () => c.realtime.disconnect()};
}
const until = async (f, ms, what) => { const t = Date.now(); while (!f()) { if (Date.now() - t > ms) assert.fail("timed out: " + what); await new Promise(r => setTimeout(r, 20)); } };
(async () => {
  let s = setup(true); s.connect("g1");
  await until(() => s.R.chReady, 3000, "connecting"); const ch = s.R.ch;
  ok(s.joins.join() === "private" && !s.R.chPublic && !s.reads.length, "a room listens on the group's private channel");
  s.drop();
  await until(() => s.reads.length, 15000, "connecting again");
  ok(s.R.ch === ch && s.R.chReady && !s.R.chPublic && s.joins.every(j => j === "private"), "after a dropped connection it's the same channel again, with who's here: " + s.joins);
  ok(s.reads.join() === "g1", "and what changed meanwhile is read");
  s.stop();
  s = setup(false); s.connect("g1");
  await until(() => s.R.chReady, 8000, "the plain channel");
  ok(s.R.chPublic && s.joins[0] === "private" && s.joins[s.joins.length - 1] === "public", "a server without the room rules still gets the plain channel: " + s.joins);
  s.stop();
  console.log(`rooms-live: ${n} checks passed`); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
