// Cheering poses for Hoot (plain-owl), Packy (plain-packy) and Mochi (plain-mochi), built from the companion SVGs in
// marketing/merch/_build/comp. The arms are redrawn (not just rotated) so they lift from the shoulders, and the faces get
// open, cheering mouths. Used by tools/make-header-concepts.js; tools/make-cheer-poses.js renders a sheet of them.
//   cheer(id, pose) -> svg string. pose: {limbs: "up"|"pump"|"flag", eyes: "happy"|"squeeze", pom: colour, pop: true}
const fs = require("fs"), path = require("path");
const COMP = path.join(__dirname, "../marketing/merch/_build/comp");
const INK = "#2B2233";
let uid = 0;

const raw = id => fs.readFileSync(path.join(COMP, id + ".svg"), "utf8");
const mirror = g => `<g transform="translate(120 0) scale(-1 1)">${g}</g>`;
const eyePos = s => [...s.matchAll(/cp-eye cp-eye[LR]" style="transform-origin:([\d.]+)px ([\d.]+)px"/g)].map(m => [+m[1], +m[2]]);

// ---- limbs (left side; the right is mirrored) ----
// Hoot: a wing swept up from the shoulder, feather tips scalloped
const WING_UP = `<path d="M40 74C24 72 6 56 3 24Q9 23 12 28Q16 25 19 31Q24 29 26 36Q31 36 32 43Q37 44 38 51C40 58 43 63 46 64Z" fill="#9C7150" stroke="${INK}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/><path d="M9 36Q16 54 33 64" fill="none" stroke="#C49A74" stroke-width="2" stroke-linecap="round"/><path d="M14 33Q20 46 30 52" fill="none" stroke="#C49A74" stroke-width="1.6" stroke-linecap="round" opacity=".8"/>`;
// Hoot: the wing at rest, angled out a little (holds the pennant)
const WING_OUT = `<g transform="rotate(28 31 60)"><path d="M30.5 58C21 66 19 84 27 97C35 92 37.5 72 30.5 58Z" fill="#9C7150" stroke="${INK}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/><path d="M28.5 70Q26 80 28.5 88" fill="none" stroke="#C49A74" stroke-width="1.8" stroke-linecap="round"/></g>`;
// Packy: a shoulder strap lifted like an arm, rounded at the end
const STRAP_UP = `<path d="M38 62Q22 54 13 32Q11 25 18 23.5Q24.5 22.5 26 29Q31 44 42 51Z" fill="#4F8FE0" stroke="${INK}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/><path d="M16.5 31Q21 43 30 51" fill="none" stroke="#8FC1FF" stroke-width="1.8" stroke-linecap="round"/><rect x="-5.2" y="-3" width="10.4" height="6" rx="1.6" transform="translate(25.5 45) rotate(-36)" fill="#FFE45C" stroke="${INK}" stroke-width="2"/>`;
// Mochi: arms from the sides of the body, curving up to round mitten hands (left; the right is mirrored)
const mArm = (d, hx, hy) => `<path d="${d}" stroke="${INK}" stroke-width="18" stroke-linecap="round" fill="none"/><path d="${d}" stroke="#FFF1E4" stroke-width="12" stroke-linecap="round" fill="none"/><ellipse cx="${hx + 1.2}" cy="${hy + .4}" rx="1.8" ry="2.6" fill="#fff" opacity=".9"/>`;
const M_HOORAY = mArm("M30 77Q19 72 16.5 59.5", 15.5, 58.5);          // wide V
const M_PUMP = mArm("M29 79Q11 72 14 46", 13.5, 45);           // one arm: out from the side, then punched up
const M_HIGH = mArm("M31 75Q21 63 22 46", 21.5, 46);            // straight up, hands high
// const M_BENT = `<path d="M26 92Q18 88 23 79" stroke="${INK}" stroke-width="16" stroke-linecap="round" fill="none"/><path d="M26 92Q18 88 23 79" stroke="#FFF1E4" stroke-width="10" stroke-linecap="round" fill="none"/><circle cx="25.5" cy="77" r="7.8" fill="#FFF1E4" stroke="${INK}" stroke-width="3"/><path d="M22.5 75.5q3 -1.6 6 0M22.5 78.5q3 -1.6 6 0" stroke="#E7CDB8" stroke-width="1.3" fill="none" stroke-linecap="round"/>`; // a fist, pumped in front
// Mochi: a stubby arm thrown up
const ARM_UP = `<path d="M35 72L16 49" stroke="${INK}" stroke-width="17" stroke-linecap="round"/><path d="M35 72L16 49" stroke="#FFF1E4" stroke-width="11" stroke-linecap="round"/>`;
const TIP = {"plain-owl": [8, 24], "plain-packy": [18, 25], "plain-mochi": [15, 46]};
const MTIP = {hooray: [16.5, 56], high: [22, 42], pump: [14, 41]};

// pom-pom: a burst of strands
function pom(x, y, r, col) {
  const puffs = [[0, 0, .55]]; for (let i = 0; i < 9; i++) { const a = i * 2 * Math.PI / 9; puffs.push([Math.cos(a) * r * .62, Math.sin(a) * r * .62, .42]); }
  const c = (w, f) => puffs.map(([dx, dy, k]) => `<circle cx="${(x + dx).toFixed(2)}" cy="${(y + dy).toFixed(2)}" r="${(r * k + w).toFixed(2)}" fill="${f}"/>`).join("");
  let shine = ""; for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + .4; shine += `M${x + Math.cos(a) * r * .25} ${y + Math.sin(a) * r * .25}l${Math.cos(a) * r * .45} ${Math.sin(a) * r * .45}`; }
  return c(1.5, INK) + c(0, col) + `<path d="${shine}" stroke="rgba(255,255,255,.75)" stroke-width="1.4" stroke-linecap="round"/>`;
}
// a pennant on a stick, held by Hoot's lowered wing
const PENNANT = `<path d="M18 50L2 -2" stroke="${INK}" stroke-width="5.4" stroke-linecap="round"/><path d="M18 50L2 -2" stroke="#E0A526" stroke-width="2.6" stroke-linecap="round"/>
  <path d="M3 1Q-12 -2 -30 8Q-14 12 9 20Q-2 10 3 1Z" fill="#FFE45C" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"/><path transform="translate(-8 8) rotate(-10)" d="M0 -5l1.5 3.2 3.5.4-2.6 2.4.7 3.5L0 2.8l-3.1 1.7.7-3.5L-5-1.4l3.5-.4z" fill="#FF8D7A"/>
  <circle cx="1.6" cy="-3" r="3.2" fill="#FF8FA8" stroke="${INK}" stroke-width="2"/>`;

// ---- faces ----
function squeeze([x, y], s, w) { const d = 5.2 * s; return `<path d="M${x - d} ${y - d * .9}L${x + d * .6} ${y}L${x - d} ${y + d * .9}" fill="none" stroke="${INK}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`; }
function mouth(id) {
  if (id === "plain-owl") return `<path d="M55.6 69.5L64.4 69.5L60 79Z" fill="${INK}"/><path d="M58 75.6Q60 73.8 62 75.6L60 78.6Z" fill="#FF8FA8"/>
    <path d="M54.5 67.5Q60 65.3 65.5 67.5L60 72.6Z" fill="#F7B24A" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/><path d="M57.6 75.4L62.4 75.4L60 80Z" fill="#E08E2B" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/>`;
  if (id === "plain-mochi") return `<path d="M52.6 80.4Q60 83.6 67.4 80.4Q66.8 91.8 60 91.8Q53.2 91.8 52.6 80.4Z" fill="${INK}" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/><path d="M55.6 88.4Q60 84.6 64.4 88.4Q60 91.4 55.6 88.4Z" fill="#FF8FA8"/>`;
  const y = 68.6;
  return `<path d="M53.6 ${y}Q60 ${y - 1} 66.4 ${y}Q66 ${y + 9.8} 60 ${y + 9.8}Q54 ${y + 9.8} 53.6 ${y}Z" fill="${INK}" stroke="${INK}" stroke-width="1.6" stroke-linejoin="round"/><path d="M56 ${y + 7}Q60 ${y + 3.6} 64 ${y + 7}Q60 ${y + 9.6} 56 ${y + 7}Z" fill="#FF8FA8"/>`;
}
// Packy's top pops open: a sheet, a star and a heart fly out
const POP = `<g transform="translate(60 18) scale(1.25)"><g transform="rotate(-18) translate(-26 -6)"><rect x="-6" y="-8" width="12" height="15" rx="1.6" fill="#fff" stroke="${INK}" stroke-width="2"/><path d="M-3 -3h6M-3 1h6" stroke="#9AA8BF" stroke-width="1.3" stroke-linecap="round"/></g>
  <path transform="translate(-2 -18) rotate(10)" d="M0 -7l2 4.4 4.8.6-3.5 3.3.9 4.7L0 2.6l-4.2 2.4.9-4.7L-6.8-2l4.8-.6z" fill="#FFE45C" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/>
  <path transform="translate(-14 -14) rotate(-12) scale(.32)" d="M0 14C-18 2-22-12-12-18C-6-21 -1-17 0-12C1-17 6-21 12-18C22-12 18 2 0 14Z" fill="#FF8FA8" stroke="${INK}" stroke-width="5.5" stroke-linejoin="round"/>
  <path d="M-18 -2l-4 -3M-10 -8l-2 -4M6 -8l2 -4" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/></g>`;

function cheer(id, pose = {}) {
  const n = ++uid;
  let s = raw(id).replace(/data-e="[a-z]+"/, 'data-e="happy"').replace(/data-m="[a-z]+"/, 'data-m="open"');
  s = s.replace(/-u(\d+)\b/g, (m, d) => "-u" + d + "x" + n); // keep ids unique per copy
  // remove the original arms (a wave keeps the resting one)
  // one limb up: waveL/waveR (with wave marks), or upL/upR (Mochi: pose.arm "high" or "hooray"); the other arm rests
  const one = /^(wave|up)[LR]$/.test(pose.limbs || "") ? pose.limbs.slice(-1) : "";
  const wave = one;
  if (wave !== "R") s = s.replace(/<g class="cp-p cp-armL"[^>]*>.*?<\/g>/s, "");
  if (wave !== "L") s = s.replace(/<g class="cp-p cp-armR"[^>]*>.*?<\/g>/s, "");
  if (pose.mouth === "smile") s = s.replace(/data-m="[a-z]+"/, 'data-m="smile"');
  // limbs
  const MOCHI_ARMS = {hooray: M_HOORAY, high: M_HIGH, pump: M_PUMP};
  const mk = /^up[LR]$/.test(pose.limbs || "") ? pose.arm || "high" : pose.limbs;
  const up = id === "plain-mochi" && MOCHI_ARMS[mk] ? MOCHI_ARMS[mk] : {"plain-owl": WING_UP, "plain-packy": STRAP_UP, "plain-mochi": ARM_UP}[id];
  let left = up, right = up;
  if (id === "plain-mochi" && pose.limbs === "leap") { left = M_HOORAY; right = M_HIGH; }
  if (id === "plain-owl" && pose.limbs === "flag") left = PENNANT + WING_UP;
  const [tx, ty] = (id === "plain-mochi" && MTIP[mk]) || TIP[id];
  const poms = pose.pom ? pom(tx, ty - 2, 13, pose.pom) : "";
  // a wave: one limb up, tipped out a little, with wave marks beside it
  const marks = `<path d="M${tx - 12} ${ty + 6}q-5 -7 -1 -15M${tx - 18} ${ty + 10}q-7 -10 -2 -22" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" opacity=".9"/>`;
  const tilt = {"plain-owl": -6, "plain-packy": -22}[id] || 0;
  const waved = `<g transform="rotate(${tilt} 34 62)">${up}<path d="M${tx - 12} ${ty + 6}q-5 -7 -1 -15M${tx - 18} ${ty + 10}q-7 -10 -2 -22" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" opacity=".9"/></g>`;
  const raised = up + poms;
  let behind = /^up/.test(pose.limbs || "") ? (one === "L" ? raised : mirror(raised)) : wave === "L" ? waved : wave === "R" ? mirror(waved) : left + poms + mirror(right + poms);
  s = s.replace(/<g class="cp-p cp-body">/, `<g class="cp-limbs">${behind}</g><g class="cp-p cp-body">`);
  // in front of the body: the pennant (over the lowered wing)
  // Mochi's sprout leaves flare up with the jump
  if (id === "plain-mochi" && pose.flare) s = s.replace(/(<path d="M60 31C55 22 45 21 40 26C45 33 54 35 60 31Z"[^>]*\/><path d="M58 30.5Q51 26 44 26.5"[^>]*\/>)/, '<g transform="rotate(22 60 31)">$1</g>')
    .replace(/(<path d="M60.5 30C64 20 74 17 80 21C77 29 68 33 60.5 30Z"[^>]*\/><path d="M62.5 29Q70 24 77 22"[^>]*\/>)/, '<g transform="rotate(-18 60.5 30)">$1</g>');
  if (pose.pop) s = s.replace(/<g class="cp-p cp-body">/, `<g class="cp-pop">${POP}</g><g class="cp-p cp-body">`);
  // face: open mouth, happy or squeezed (> <) eyes
  s = s.replace(/<g class="cp-m-open">.*?<\/g>(?=<g class="cp-m-sleepy">|<\/g>)/s, `<g class="cp-m-open">${mouth(id)}</g>`);
  if (pose.eyes === "squeeze") {
    const [L, R] = eyePos(raw(id)), sc = id === "plain-owl" ? 1.15 : 1, w = id === "plain-owl" ? 3.4 : 2.7;
    const r = squeeze([0, 0], sc, w);
    s = s.replace(/<g class="cp-e-happy">.*?<\/g>/s, `<g class="cp-e-happy"><g transform="translate(${L[0] - 1} ${L[1]})">${r}</g><g transform="translate(${R[0] + 1} ${R[1]}) scale(-1 1)">${r}</g></g>`);
  }
  // keep the rosy cheeks off the resting arm: cut the arm's shape out of the cheek mask
  const arms = (s.match(/<g class="cp-p cp-arm[LR]"[^>]*>.*?<\/g>/gs) || []).join("");
  const kb = (s.match(/id="(cpckb-[^"]+)"/) || [])[1];
  // and nudge the cheek on the resting-arm side inward, so it shows whole
  if (wave && id !== "plain-mochi") s = s.replace(/(<g class="cp-cheeks"><ellipse cx=")([\d.]+)("[^>]*\/><ellipse cx=")([\d.]+)/, (m, a, l, b, r) =>
    a + (wave === "R" ? +l + 4.5 : +l) + b + (wave === "L" ? +r - 4.5 : +r));
  if (arms && kb) s = s.replace("</g></mask>", `</g><g filter="url(#${kb})">${arms}</g></mask>`);
  if (id === "plain-mochi") s = s.replace('class="cp-p cp-top" style="transform-origin:60px 43px"', 'class="cp-p cp-top" style="transform-origin:60px 43px;transform:scale(1.1)"');
  return s;
}
module.exports = {cheer, INK};
