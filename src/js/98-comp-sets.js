/* ===== module: 98-comp-sets.js ===== */
/* Signature Sets: 32 matching outfits (more live in the 98-comp-sets-*.js files) for the companion, each a hat, eyewear and neckwear (and a chest piece where one belongs),
   themed on a profession, a fantasy or a culture. They're drawn the way the rest of the wardrobe is (98-comp-acc.js), so they sit
   on every companion from its anchors:
   - head: drawn around (0,0) at anchors.top, the band at y 0 to 4 and about 34 wide
   - face: art(g) from the eyes, g = {lx, rx, y, R, mx, gap, ext}
   - neck: art(hw) for a body hw wide (half) at anchors.neck
   - chest: art() at the side ("pin") or the middle ("mid") of the chest
   They're the premium tier: never sold for Studyboard Credits. Each piece is marked gift (hidden in the wardrobe until owned) and
   set (its set's id) until the store for sets is ready. COMP_SETS lists the sets, their themes and their pieces. */
var COMP_SETS = [
  // Professions
  {id: "nurse", name: "Night Shift Nurse", theme: "Profession", skins: ["nursing"], blurb: "Scrubs teal, a heartbeat that never stops, and a stethoscope that's heard it all.", pieces: ["set-nursecap", "set-scrubspecs", "set-stethoscope", "set-ecgbadge"]},
  {id: "ceo", name: "Corner Office", theme: "Profession", skins: ["business"], blurb: "A charcoal fedora, browline specs and a silk tie with a gold bar. Meeting adjourned.", pieces: ["set-fedora", "set-browlines", "set-silktie", "set-pocketsquare"]},
  {id: "aviator", name: "Golden Age Aviator", theme: "Profession", skins: ["balloons"], blurb: "Leather flying cap, gold aviators and a silk scarf that streams in the wind.", pieces: ["set-flightcap", "set-aviators", "set-silkscarf", "set-pilotwings"]},
  {id: "fire", name: "Fire Captain", theme: "Profession", blurb: "The red helmet with the shield, amber goggles and a reflective turnout collar.", pieces: ["set-firehelmet", "set-ambergoggles", "set-turnout", "set-firecross"]},
  {id: "scientist", name: "Mad Scientist", theme: "Profession", skins: ["chem"], blurb: "An atom that orbits your head, bubbling goggles and a lab coat with a pen in the pocket.", pieces: ["set-atomband", "set-labgoggles", "set-labcoat", "set-flaskpin"]},
  {id: "detective", name: "Master Detective", theme: "Profession", skins: ["justice"], blurb: "Deerstalker, brass magnifying monocle and an Inverness capelet. Elementary.", pieces: ["set-deerstalker", "set-magnocle", "set-inverness", "set-magpin"]},
  {id: "judge", name: "Supreme Justice", theme: "Profession", skins: ["civics"], blurb: "A curled barrister's wig, a pince-nez on a ribbon and crisp court bands.", pieces: ["set-wig", "set-pincenez", "set-courtbands", "set-scalespin"]},
  {id: "astronaut", name: "Lunar Commander", theme: "Profession", skins: ["galaxy", "observatory"], blurb: "Comms cap, a gold visor with the Earth in it, the suit's neck ring and a mission patch.", pieces: ["set-commscap", "set-goldvisor", "set-suitring", "set-missionpatch"]},
  // Fantasy
  {id: "vampire", name: "Midnight Count", theme: "Fantasy", skins: ["halloween"], blurb: "A silver circlet with bat wings, blood-red lenses and a towering crimson collar.", pieces: ["set-batcirclet", "set-redlenses", "set-vampcollar", "set-rubypendant"]},
  {id: "elf", name: "Sylvan Ranger", theme: "Fantasy", blurb: "A circlet of golden leaves, almond specs with vine temples and a cloak pinned with a leaf.", pieces: ["set-leafcirclet", "set-elvenspecs", "set-rangercloak"]},
  {id: "frost", name: "Frost Monarch", theme: "Fantasy", skins: ["winter"], blurb: "A crown of living ice, frosted cat-eyes, a snow-white stole and a snowflake brooch.", pieces: ["set-icecrown", "set-frostcateye", "set-snowstole", "set-snowbrooch"]},
  {id: "steampunk", name: "Clockwork Inventor", theme: "Fantasy", skins: ["engineering"], blurb: "A gear-driven top hat, brass goggles with a flip-down loupe and a ticking clockwork heart.", pieces: ["set-gearhat", "set-brassgoggles", "set-cravat", "set-clockheart"]},
  {id: "cyber", name: "Neon Hacker", theme: "Fantasy", skins: ["compsci"], blurb: "A synth headset, a visor with a scanning beam, a pulsing LED collar and a live chip.", pieces: ["set-synthset", "set-scanvisor", "set-ledcollar", "set-chippin"]},
  {id: "pirate", name: "Dread Captain", theme: "Fantasy", blurb: "A plumed bicorne, an eyepatch, lace ruffles and a compass that won't point north.", pieces: ["set-bicorne", "set-eyepatch", "set-ruffles", "set-compass"]},
  {id: "oracle", name: "Celestial Oracle", theme: "Fantasy", skins: ["observatory"], blurb: "A crescent moon tiara, star-field lenses, a constellation shawl and a floating crystal.", pieces: ["set-moontiara", "set-starlenses", "set-starshawl", "set-crystal"]},
  {id: "dragonrider", name: "Dragonrider", theme: "Fantasy", skins: ["dragonpeak"], blurb: "A scaled helm with little wings, ember-glass goggles, a necklace of dragon fangs and an egg that glows.", pieces: ["set-dragonhelm", "set-embergoggles", "set-fangnecklace", "set-dragonegg"]},
  {id: "pixie", name: "Pixie Glade", theme: "Fantasy", skins: ["mushrooms"], blurb: "An acorn cap with a dewdrop, petal specs, a ruff of petals and a firefly in a jar.", pieces: ["set-acorncap", "set-petalspecs", "set-petalruff", "set-fireflyjar"]},
  {id: "tide", name: "Tide Sovereign", theme: "Fantasy", skins: ["atlantis"], blurb: "A crown of coral and pearls, scalloped sea-glass lenses, a kelp strand with a shell and a golden trident.", pieces: ["set-coralcrown", "set-seaglass", "set-kelpstrand", "set-trident"]},
  {id: "paladin", name: "Paladin of Dawn", theme: "Fantasy", skins: ["ruins"], blurb: "A plumed silver helm, a gold glass visor, a chainmail collar and a shield with the rising sun.", pieces: ["set-paladinhelm", "set-dawnvisor", "set-chaincoif", "set-sunshield"]},
  {id: "witch", name: "Hedge Witch", theme: "Fantasy", skins: ["halloween"], blurb: "A crooked patched hat, odd potion lenses, a fringed moss shawl and a bubbling bottle.", pieces: ["set-witchhat", "set-potionspecs", "set-mossshawl", "set-potionpin"]},
  {id: "storm", name: "Storm Caller", theme: "Fantasy", skins: ["rain"], blurb: "A crown of thunderclouds, crackling lenses, a storm cloak with a bolt clasp and lightning in a jar.", pieces: ["set-stormcrown", "set-voltlenses", "set-stormcloak", "set-stormorb"]},
  {id: "seraph", name: "Seraph", theme: "Fantasy", blurb: "A winged circlet under a floating halo, pale gold lenses, a stole of white feathers and a radiant star.", pieces: ["set-seraphcirclet", "set-dawnlenses", "set-featherstole", "set-radiantstar"]},
  {id: "imp", name: "Imp of Mischief", theme: "Fantasy", blurb: "Little horns with a flame between them, flame-shaped shades, a spiked collar and a tiny pitchfork.", pieces: ["set-imphorns", "set-flameshades", "set-spikecollar", "set-pitchfork"]},
  {id: "jester", name: "Court Jester", theme: "Fantasy", blurb: "A three-point cap with bells that jingle, a harlequin mask, a pointed collar of bells and a fan of cards.", pieces: ["set-jesterhat", "set-harlequin", "set-jestercollar", "set-cardfan"]},
  {id: "candy", name: "Candy Conjurer", theme: "Fantasy", skins: ["candy"], blurb: "A cupcake hat with a cherry, lollipop-swirl frames, a candy necklace and a wrapped sweet.", pieces: ["set-cupcakehat", "set-lollispecs", "set-candybeads", "set-wrappedsweet"]},
  // Cultures
  {id: "pharaoh", name: "Pharaoh's Regalia", theme: "Culture", skins: ["egypt"], blurb: "The striped nemes with its cobra, winged gold shades, a broad usekh collar and a scarab.", pieces: ["set-nemes", "set-horusshades", "set-usekh", "set-scarab"]},
  {id: "kitsune", name: "Kitsune Matsuri", theme: "Culture", skins: ["japan"], blurb: "A festival fox mask worn to the side, red lacquer frames and an omamori charm with a bell.", pieces: ["set-foxmask", "set-lacquerframes", "set-omamori"]},
  {id: "mariachi", name: "Mariachi Estrella", theme: "Culture", skins: ["mexico"], blurb: "A charro sombrero stitched in silver, filigree shades, a flowing moño and a silver concho.", pieces: ["set-charro", "set-filigree", "set-mono", "set-concho"]},
  {id: "highland", name: "Highland Laird", theme: "Culture", blurb: "A tartan tam with a pom and a feather, wire specs, a fringed tartan scarf and a thistle brooch.", pieces: ["set-tam", "set-wirespecs", "set-tartanscarf", "set-thistle"]},
  {id: "rajput", name: "Royal Rajputana", theme: "Culture", blurb: "A wedding safa with a jewelled sarpech and plume, gold filigree specs and a layered haar.", pieces: ["set-safa", "set-jharokha", "set-haar"]},
  {id: "jade", name: "Jade Dynasty", theme: "Culture", blurb: "A scholar's gold guan with a jade pin, moon lenses on a tassel chain and a carved jade bi.", pieces: ["set-guan", "set-moonlenses", "set-jadebi"]},
  {id: "kente", name: "Kente Royal", theme: "Culture", blurb: "A kufi woven in kente, bold gold frames and a kente stole draped in gold, green and red.", pieces: ["set-kufi", "set-boldframes", "set-kentestole", "set-goldstool"]}
];
/* The drawing kit the Signature Sets share (this file's pieces and the sets in 98-comp-sets-*.js): f rounds to 2 places; WF fills and WS(def)
   strokes with the wear colour (--cp-wear, the piece's def); A(k, inner, style) wraps an animated part (the .cpa-k classes in 98-companion.css);
   line2 draws a line with its ink outline; band/arcP/ny/along follow a neck's curve (hw half its width, y0 its top, dip how far it sags);
   pair/bridge/temples/shine draw eyewear from g; star, spark, gem, pearl, heart, gear, tartan, puffs, bolt, feath and bell are small motifs. */
function COMP_SET_KIT(K){
  const {OUT, WEAR, INK} = K, f = n => Math.round(n * 100) / 100;
  const WF = WEAR, WS = def => `style="stroke:var(--cp-wear,${def || "#5B7FD6"})"`;
  const GOLD = "#F5C542", GOLD_D = "#D9A21F", GOLD_L = "#FFE58A", SILVER = "#DDE2EA", SILVER_D = "#9AA3B2", BRASS = "#D4A04A", BRASS_D = "#9C6B26";
  /* clear(e, side, x0, x1, y0, y1): how far a part hanging down one side of the head (side 1 right, -1 left; from x0 to x1 out from
     the middle and y0 to y1 under the band, in the hat's units) must move out to keep off that eye. e is where the eyes are in the hat's
     own space ({lx, rx, ly, ry, r}: a head piece marked aroundEyes is given it; without it, as on its wardrobe tile, nothing moves).
     It returns {d, yt, yb}: the move (0 when the eye is clear of the part) and the eye's top and bottom */
  const clear = (e, side, x0, x1, y0, y1) => { if (!e) return {d: 0, yt: 0, yb: 0}; const x = side > 0 ? e.rx : -e.lx, y = side > 0 ? e.ry : e.ly, r = e.r;
    if (!(x + r > x0 - .5 && x - r < x1 - .5 && y + r > y0 && y - r < y1)) return {d: 0, yt: 0, yb: 0}; return {d: f(Math.max(0, x + r + 1.4 - x0)), yt: f(y - r), yb: f(y + r)}; };
  const A = (k, inner, st) => `<g class="cpa cpa-${k}"${st ? ` style="${st}"` : ""}>${inner}</g>`;
  const line2 = (d, w, col) => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${f(w + 2)}" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" ${col.indexOf("style=") === 0 ? col : `stroke="${col}"`} stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const ny = (hw, y0, dip, x) => f(y0 + dip * (1 - (x / hw) * (x / hw)));
  const along = (hw, y0, dip, n, span) => { const s = span || .9, out = []; for (let i = 0; i < n; i++) { const x = n === 1 ? 0 : -hw * s + (2 * hw * s) * i / (n - 1); out.push([f(x), ny(hw, y0, dip, x)]); } return out; };
  const band = (hw, y0, dip, y1, dip1, fill, sw) => `<path d="M${f(-hw)} ${y0}Q0 ${f(y0 + dip * 2)} ${f(hw)} ${y0}Q${f(hw + 2.6)} ${f((y0 + y1) / 2)} ${f(hw)} ${y1}Q0 ${f(y1 + dip1 * 2)} ${f(-hw)} ${y1}Q${f(-hw - 2.6)} ${f((y0 + y1) / 2)} ${f(-hw)} ${y0}Z" ${fill} ${OUT(sw || 2.2)}/>`;
  const bandD = (hw, y0, dip, y1, dip1) => `M${f(-hw)} ${y0}Q0 ${f(y0 + dip * 2)} ${f(hw)} ${y0}Q${f(hw + 2.6)} ${f((y0 + y1) / 2)} ${f(hw)} ${y1}Q0 ${f(y1 + dip1 * 2)} ${f(-hw)} ${y1}Q${f(-hw - 2.6)} ${f((y0 + y1) / 2)} ${f(-hw)} ${y0}Z`;
  const arcP = (hw, y0, dip, sp) => { const a = hw * (sp || 1), ye = ny(hw, y0, dip, a); return `M${f(-a)} ${ye}Q0 ${f(2 * (y0 + dip) - ye)} ${f(a)} ${ye}`; };
  const star = (x, y, r, fill, sw) => { let p = ""; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * .45 : r; p += (i ? "L" : "M") + f(x + q * Math.cos(a)) + " " + f(y + q * Math.sin(a)); } return `<path d="${p}Z" fill="${fill}"${sw ? ` ${OUT(sw)}` : ""}/>`; };
  const spark = (x, y, r, fill) => `<path d="M${f(x)} ${f(y - r)}Q${f(x + r * .18)} ${f(y - r * .18)} ${f(x + r)} ${f(y)}Q${f(x + r * .18)} ${f(y + r * .18)} ${f(x)} ${f(y + r)}Q${f(x - r * .18)} ${f(y + r * .18)} ${f(x - r)} ${f(y)}Q${f(x - r * .18)} ${f(y - r * .18)} ${f(x)} ${f(y - r)}Z" fill="${fill || "#fff"}"/>`;
  const pair = (g, fn) => `<g transform="translate(${g.lx} ${g.y}) scale(-1 1)">${fn(g.R, -1)}</g><g transform="translate(${g.rx} ${g.y})">${fn(g.R, 1)}</g>`;
  const bridge = (g, lift, w, col, dy) => line2(`M${f(g.lx + g.R * .92)} ${f(g.y - g.R * .25 + (dy || 0))}Q${g.mx} ${f(g.y - g.R * .25 - lift + (dy || 0))} ${f(g.rx - g.R * .92)} ${f(g.y - g.R * .25 + (dy || 0))}`, w || 1.8, col || INK);
  const temples = (g, w, col) => line2(`M${f(g.lx - g.R * 1.02)} ${f(g.y - g.R * .3)}l-${f(Math.min(3, g.ext))} -.6M${f(g.rx + g.R * 1.02)} ${f(g.y - g.R * .3)}l${f(Math.min(3, g.ext))} -.6`, w || 1.6, col || INK);
  const shine = (R, k) => `<path d="M${f(-R * .55 * (k || 1))} ${f(-R * .45)}q${f(R * .3)} ${f(-R * .3)} ${f(R * .7)} ${f(-R * .35)}" fill="none" stroke="#fff" stroke-opacity=".8" stroke-width="1.5" stroke-linecap="round"/>`;
  const rr = (x, y, w, h, r) => `M${f(x + r)} ${f(y)}H${f(x + w - r)}Q${f(x + w)} ${f(y)} ${f(x + w)} ${f(y + r)}V${f(y + h - r)}Q${f(x + w)} ${f(y + h)} ${f(x + w - r)} ${f(y + h)}H${f(x + r)}Q${f(x)} ${f(y + h)} ${f(x)} ${f(y + h - r)}V${f(y + r)}Q${f(x)} ${f(y)} ${f(x + r)} ${f(y)}Z`;
  const gem = (x, y, r, fill, sw) => `<path d="M${f(x)} ${f(y - r)}L${f(x + r * .8)} ${f(y)}L${f(x)} ${f(y + r)}L${f(x - r * .8)} ${f(y)}Z" fill="${fill}" ${OUT(sw || 1)}/><path d="M${f(x - r * .3)} ${f(y - r * .25)}L${f(x)} ${f(y - r * .6)}" stroke="#fff" stroke-width="${f(Math.max(.6, r * .3))}" stroke-linecap="round"/>`;
  const pearl = (x, y, r, fill) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill || "#FFF8F0"}" ${OUT(Math.max(.7, r * .5))}/><circle cx="${f(x - r * .35)}" cy="${f(y - r * .35)}" r="${f(r * .32)}" fill="#fff"/>`;
  const heart = (x, y, sz, fill, sw) => `<path d="M${f(x)} ${f(y + sz * .9)}C${f(x - sz * 1.45)} ${f(y + sz * .05)} ${f(x - sz * 1.05)} ${f(y - sz * 1.05)} ${f(x)} ${f(y - sz * .38)}C${f(x + sz * 1.05)} ${f(y - sz * 1.05)} ${f(x + sz * 1.45)} ${f(y + sz * .05)} ${f(x)} ${f(y + sz * .9)}Z" ${fill}${sw ? ` ${OUT(sw)}` : ""}/>`;
  const gear = (r, teeth, fill, hole) => { let p = ""; const n = teeth * 4; for (let i = 0; i < n; i++) { const a = i * 2 * Math.PI / n, q = (i % 4 < 2) ? r : r * .78; p += (i ? "L" : "M") + f(q * Math.cos(a)) + " " + f(q * Math.sin(a)); } return `<path d="${p}Z" fill="${fill}" ${OUT(Math.max(.8, r * .14))}/><circle r="${f(r * (hole || .32))}" fill="#3A2A1A"/>`; };
  // tartan: a clip shape filled with a base and crossing stripes
  // (the stripes stay inside the box b = [x0, y0, x1, y1] around the shape, so the wardrobe tile measures the piece, not the stripes)
  const tartan = (id, d, base, s1, s2, step, b) => { const st = step || 7, [x0, y0, x1, y1] = (b || [-30, -30, 30, 30]).map(f); let lines = "";
    for (let v = Math.floor(x0 / st) * st; v <= x1; v += st) lines += `<path d="M${f(v)} ${y0}V${y1}" stroke="${s1}" stroke-width="1.8" opacity=".45"/><path d="M${f(v + st / 2)} ${y0}V${y1}" stroke="${s2}" stroke-width=".7" opacity=".8"/>`;
    for (let v = Math.floor(y0 / st) * st; v <= y1; v += st) lines += `<path d="M${x0} ${f(v)}H${x1}" stroke="${s1}" stroke-width="1.8" opacity=".45"/><path d="M${x0} ${f(v + st / 2)}H${x1}" stroke="${s2}" stroke-width=".7" opacity=".8"/>`;
    return `<clipPath id="${id}"><path d="${d}"/></clipPath><path d="${d}" fill="${base}"/><g clip-path="url(#${id})">${lines}</g>`; };

  const puffs = (pts, fill) => `${pts.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${INK}" stroke="${INK}" stroke-width="3.4"/>`).join("")}${pts.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" ${fill}/>`).join("")}`;
  const bolt = (x, y, s, fill) => `<path d="M${f(x + 1 * s)} ${f(y - 6 * s)}L${f(x - 3 * s)} ${f(y + .6 * s)}H${f(x)}L${f(x - 1.4 * s)} ${f(y + 6 * s)}L${f(x + 3.4 * s)} ${f(y - 1 * s)}H${f(x + .4 * s)}Z" fill="${fill}" ${OUT(Math.max(.8, s))}/>`;
  const feath = (x, y, a, l, w, fill) => `<g transform="translate(${x} ${y}) rotate(${a})"><path d="M0 0Q${-w} ${f(-l * .5)} 0 ${-l}Q${w} ${f(-l * .5)} 0 0Z" ${fill} ${OUT(1.1)}/><path d="M0 -1V${f(-l * .82)}" stroke="#D9D4E6" stroke-width=".6"/></g>`;
  const bell = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${GOLD}" ${OUT(Math.max(.8, r * .45))}/><path d="M${f(x - r * .6)} ${f(y + r * .2)}H${f(x + r * .6)}" stroke="${GOLD_D}" stroke-width="${f(r * .3)}"/><circle cx="${f(x - r * .35)}" cy="${f(y - r * .35)}" r="${f(r * .28)}" fill="#fff"/>`;
  return {f, WF, WS, GOLD, GOLD_D, GOLD_L, SILVER, SILVER_D, BRASS, BRASS_D, A, line2, ny, along, band, bandD, arcP, star, spark, pair, bridge, temples, shine, rr, gem, pearl, heart, gear, tartan, puffs, bolt, feath, bell, clear};
}
var COMP_SET_PARTS = [];
(function(){
  const base = typeof COMP_ACC_MORE === "function" ? COMP_ACC_MORE : () => [];
  COMP_ACC_MORE = K => base(K).concat(COMP_SET_ITEMS(K));
})();
function COMP_SET_ITEMS(K){
  const {OUT, WEAR, INK} = K, {f, WF, WS, GOLD, GOLD_D, GOLD_L, SILVER, SILVER_D, BRASS, BRASS_D, A, line2, ny, along, band, bandD, arcP, star, spark, pair, bridge, temples, shine, rr, gem, pearl, heart, gear, tartan, puffs, bolt, feath, bell, clear} = COMP_SET_KIT(K);
  /* ================= Head ================= */
  const HEAD = [
    // Nurse: the folded cap with the red cross, scrubs-coloured band
    {id: "set-nursecap", name: "Nurse's Cap", def: "#3FB8AF", art: () =>
      `<path d="M-14.5 2.5L-11.5 -13Q0 -16.5 11.5 -13L14.5 2.5Q0 5.5 -14.5 2.5Z" fill="#FFFFFF" ${OUT(2.4)}/><path d="M-11.5 -13Q0 -16.5 11.5 -13L10.2 -9.6Q0 -12.6 -10.2 -9.6Z" fill="#E9EEF5"/><path d="M-9 -11Q-10.4 -5 -10.8 0" fill="none" stroke="#E2E8F0" stroke-width="2" stroke-linecap="round"/>
      <path d="M-14.5 2.5Q0 5.5 14.5 2.5L13.9 -1.6Q0 1.4 -13.9 -1.6Z" ${WF} ${OUT(1.8)}/><path d="M-12 1.2Q0 3.6 12 1.2" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="1" stroke-linecap="round"/>
      <circle cx="0" cy="-6.8" r="4.6" fill="#fff" ${OUT(1.4)}/><path d="M-1.3 -10H1.3V-8.1H3.2V-5.5H1.3V-3.6H-1.3V-5.5H-3.2V-8.1H-1.3Z" fill="#E5484D"/>`},
    // CEO: a charcoal fedora with a pinched crown and a silver band
    {id: "set-fedora", name: "Boardroom Fedora", def: "#3D3A48", art: () =>
      `<path d="M-11.5 -.5Q-13 -16 -6.6 -21.4Q-2.6 -19 0 -19.6Q2.6 -19 6.6 -21.4Q13 -16 11.5 -.5Z" ${WF} ${OUT(2.4)}/><path d="M-3.4 -19.2Q-4.4 -14.4 -3.6 -10.6M3.4 -19.2Q4.4 -14.4 3.6 -10.6" fill="none" stroke="${INK}" stroke-opacity=".28" stroke-width="1.4" stroke-linecap="round"/><path d="M0 -19.4Q-.6 -14 0 -9" fill="none" stroke="${INK}" stroke-opacity=".3" stroke-width="1.6" stroke-linecap="round"/><path d="M-7.4 -14Q-9.4 -9 -9.2 -4" fill="none" stroke="#fff" stroke-opacity=".22" stroke-width="2" stroke-linecap="round"/>
      <path d="M-11.9 -5.6Q0 -3.6 11.9 -5.6V-1.4Q0 .6 -11.9 -1.4Z" fill="${SILVER}" ${OUT(1.6)}/><path d="M7.2 -5V-1" stroke="${SILVER_D}" stroke-width="1.6"/><path d="M8.6 -4.9V-1.1" stroke="${SILVER_D}" stroke-width=".8"/>
      <path d="M-24 -1.6Q-14 2.6 0 2.4Q14 2.6 24 -5.6Q24.6 4.6 0 6Q-24.4 5 -24 -1.6Z" ${WF} ${OUT(2.4)}/><path d="M-20.4 .4Q-10 4.6 0 4.4Q10 4.6 20.4 .4" fill="none" stroke="${INK}" stroke-opacity=".2" stroke-width="1.4"/>`},
    // Aviator: a leather flying cap with fleece trim and a gold wing badge
    {id: "set-flightcap", name: "Leather Flight Cap", def: "#8A5A36", lift: {"venice-pippo": -2}, art: () =>
      `<path d="M-15.5 4C-16.5 -10 -9 -17.5 0 -17.5S16.5 -10 15.5 4Q15 9.5 12 10.5Q9.6 6 10 1Q0 3 -10 1Q-9.6 6 -12 10.5Q-15 9.5 -15.5 4Z" ${WF} ${OUT(2.4)}/><path d="M0 -17.3V1.6" stroke="${INK}" stroke-opacity=".28" stroke-width="1.2" stroke-dasharray="1.6 1.4"/><path d="M-9.4 -13.6Q-12 -7 -12 0" fill="none" stroke="#fff" stroke-opacity=".28" stroke-width="2.2" stroke-linecap="round"/>
      <path d="M-15.2 1.8Q0 5 15.2 1.8" fill="none" stroke="${INK}" stroke-width="5.6" stroke-linecap="round"/><path d="M-15.2 1.8Q0 5 15.2 1.8" fill="none" stroke="#F4E9D4" stroke-width="3.6" stroke-linecap="round"/>${[-12, -7, -2, 3, 8, 13].map(x => `<circle cx="${x}" cy="${f(2.4 + 1.4 * (1 - x * x / 230))}" r=".55" fill="#D8C7A6"/>`).join("")}
      <path d="M-5.6 -8.4Q-3 -9.6 -1.3 -8.4L0 -9.2L1.3 -8.4Q3 -9.6 5.6 -8.4Q3.4 -6.4 1.1 -6.8L0 -5.8L-1.1 -6.8Q-3.4 -6.4 -5.6 -8.4Z" fill="${GOLD}" ${OUT(1)}/><circle cx="0" cy="-7.8" r="1.2" fill="${GOLD_D}"/>`},
    // Fire: the classic helmet, long back brim and the leather shield
    {id: "set-firehelmet", name: "Fire Helmet", def: "#D93A2F", art: () =>
      `<path d="M-23 1.5Q-16 -1 -12.5 -1.5Q0 -3 12.5 -1.5Q16 -1 23 1.5Q14 6.5 0 5.6Q-14 6.5 -23 1.5Z" ${WF} ${OUT(2.4)}/><path d="M-21 2.4Q-10 4.6 0 4.4Q10 4.6 21 2.4" fill="none" stroke="${INK}" stroke-opacity=".18" stroke-width="1.6"/>
      <path d="M-13 .5C-13.8 -11 -7.5 -17.5 0 -17.5S13.8 -11 13 .5Q0 2 -13 .5Z" ${WF} ${OUT(2.4)}/><path d="M-2.2 -17.2Q0 -19.6 2.2 -17.2V-.6H-2.2Z" ${WF} ${OUT(1.6)}/><path d="M-8.6 -13Q-10.8 -7 -10.8 -1.6M8.6 -13Q10.8 -7 10.8 -1.6" fill="none" stroke="${INK}" stroke-opacity=".18" stroke-width="1.4"/><path d="M-6.8 -14.4Q-8.6 -10 -8.6 -5" fill="none" stroke="#fff" stroke-opacity=".4" stroke-width="2" stroke-linecap="round"/>
      <path d="M-7 -12.5Q0 -15 7 -12.5L6.4 -2.4Q0 .4 -6.4 -2.4Z" fill="#2B2233" ${OUT(1.8)}/><path d="M-5.2 -11.2Q0 -13 5.2 -11.2L4.8 -3.6Q0 -1.6 -4.8 -3.6Z" fill="${GOLD}" ${OUT(.9)}/><text x="0" y="-4.6" text-anchor="middle" font-family="Lexend,Arial Rounded MT Bold,Arial,sans-serif" font-weight="800" font-size="7" fill="#2B2233">1</text>`},
    // Scientist: a headband with an atom: three orbits and electrons going round
    {id: "set-atomband", name: "Atomic Band", def: "#5A95FF", anim: true, icon: [10, .9], art: () => {
      const orb = a => `<ellipse cx="0" cy="-17" rx="11.5" ry="3.8" transform="rotate(${a} 0 -17)" fill="none" stroke="${INK}" stroke-width="3"/><ellipse cx="0" cy="-17" rx="11.5" ry="3.8" transform="rotate(${a} 0 -17)" fill="none" stroke="#9AD8FF" stroke-width="1.3"/>`;
      const el = (a, d) => `<g transform="rotate(${a} 0 -17)">${A("orbx", A("orby", `<circle cx="0" cy="-17" r="1.7" fill="#FFE07A" ${OUT(.9)}/>`, `--ry:3.8px;animation-duration:1.1s;animation-delay:${f(d - .55)}s`), `--rx:11.5px;animation-duration:1.1s;animation-delay:${d}s`)}</g>`;
      return `<path d="M0 -1V-11" stroke="${INK}" stroke-width="3.6" stroke-linecap="round"/><path d="M0 -1V-11" stroke="${SILVER}" stroke-width="1.6" stroke-linecap="round"/>${orb(0)}${orb(60)}${orb(-60)}<circle cx="0" cy="-17" r="3.6" fill="#E5484D" ${OUT(1.3)}/><circle cx="-1" cy="-18" r="1" fill="#fff" opacity=".8"/>${el(0, 0)}${el(60, -.37)}${el(-60, -.74)}
        <path d="M-16 -1.6Q0 -4.6 16 -1.6V3.2Q0 .2 -16 3.2Z" ${WF} ${OUT(2.2)}/><path d="M-13 .4Q0 -2 13 .4" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="1.2" stroke-linecap="round"/>`; }},
    // Detective: a plaid deerstalker, brims front and back, ear flaps tied on top
    {id: "set-deerstalker", name: "Deerstalker", def: "#9A7B55", icon: [10, .9], art: () => {
      const crown = "M-14.5 1C-15.5 -11 -8 -17 0 -17S15.5 -11 14.5 1Z";
      return `<path d="M-14 1Q-21 1 -22.5 4.6Q-16 6.6 -10 3.2Z" ${WF} ${OUT(2)}/><path d="M14 1Q21 1 22.5 4.6Q16 6.6 10 3.2Z" ${WF} ${OUT(2)}/>
        ${tartan("cpsDeer", crown, "var(--cp-wear,#9A7B55)", "#5A3B22", "#E8D8B8", 6, [-16, -18, 16, 2])}<path d="${crown}" fill="none" ${OUT(2.4)}/><path d="M0 -17V1M-8 -14Q-10 -6 -10 1M8 -14Q10 -6 10 1" fill="none" stroke="${INK}" stroke-opacity=".25" stroke-width="1"/>
        <path d="M-12.5 -6Q-17 -3 -15 3Q-12 2 -10.5 -1Z" fill="#7C5F3E" ${OUT(1.6)}/><path d="M12.5 -6Q17 -3 15 3Q12 2 10.5 -1Z" fill="#7C5F3E" ${OUT(1.6)}/>
        <path d="M-2.4 -17.6Q-6.4 -21.6 -4 -22.8Q-1.4 -22.8 0 -18.6Q1.4 -22.8 4 -22.8Q6.4 -21.6 2.4 -17.6Z" fill="#5A3B22" ${OUT(1.3)}/><circle cx="0" cy="-17.6" r="1.4" fill="#5A3B22" ${OUT(1)}/>`; }},
    // Judge: a curled barrister's wig, rows of rolls down each side
    {id: "set-wig", name: "Barrister's Wig", def: "#E9E4D8", icon: [8, .85], lift: {"rainforest-dart": -2}, art: () => {
      const roll = (x, y) => `<ellipse cx="${x}" cy="${y}" rx="3.8" ry="2.5" ${WF} ${OUT(1.4)}/><path d="M${f(x - 2)} ${f(y - .2)}Q${x} ${f(y + 1.4)} ${f(x + 2)} ${f(y - .2)}" fill="none" stroke="#A69E8C" stroke-width="1"/>`;
      return `<path d="M-15 3C-16.5 -10 -9 -17.5 0 -17.5S16.5 -10 15 3Q0 0 -15 3Z" ${WF} ${OUT(2.4)}/>${[-10, -5, 0, 5, 10].map(x => `<path d="M${x} -16Q${x - 1.6} -8 ${x} 0" fill="none" stroke="#B3AB98" stroke-width="1.1" stroke-linecap="round"/>`).join("")}
        ${[[-15.5, -6], [-16.6, -1.4], [-17, 3.2], [-16.6, 7.8]].map(([x, y]) => roll(x, y)).join("")}${[[15.5, -6], [16.6, -1.4], [17, 3.2], [16.6, 7.8]].map(([x, y]) => roll(x, y)).join("")}
        <path d="M-12 -2Q0 -5 12 -2" fill="none" stroke="#D6D0C2" stroke-width="1.6" stroke-linecap="round"/><path d="M-6 -14.4Q-1 -16.4 4 -15.6" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/>`; }},
    // Astronaut: a white comms cap with black ear cups and a little antenna
    {id: "set-commscap", name: "Comms Cap", def: "#F4F6FA", art: () =>
      `<path d="M-15 3C-16 -10 -8.5 -17 0 -17S16 -10 15 3Q0 1 -15 3Z" ${WF} ${OUT(2.4)}/><path d="M-6 -16.2Q0 -17.6 6 -16.2V2.2Q0 1.4 -6 2.2Z" fill="#2B2D3A"/><path d="M-6 -16.2Q0 -17.6 6 -16.2V2.2Q0 1.4 -6 2.2Z" fill="none" ${OUT(1.4)}/><path d="M-10.6 -12Q-12.6 -6 -12.6 0" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"/>
      <ellipse cx="-14" cy="1.4" rx="3.6" ry="4.6" fill="#2B2D3A" ${OUT(1.8)}/><ellipse cx="14" cy="1.4" rx="3.6" ry="4.6" fill="#2B2D3A" ${OUT(1.8)}/><circle cx="-14" cy="1.4" r="1.4" fill="#5A95FF"/><circle cx="14" cy="1.4" r="1.4" fill="#5A95FF"/>
      <path d="M8 -14L12 -22" stroke="${INK}" stroke-width="2.6" stroke-linecap="round"/><path d="M8 -14L12 -22" stroke="${SILVER}" stroke-width="1" stroke-linecap="round"/><circle cx="12.2" cy="-22.4" r="1.7" fill="#E5484D" ${OUT(1)}/>${A("glow", `<circle cx="12.2" cy="-22.4" r="3" fill="#FF6B6B" opacity=".5"/>`)}
      <path d="M-4 -9h8" stroke="#5A95FF" stroke-width="1.4" stroke-linecap="round"/>${star(0, -12.4, 1.8, "#fff")}`},
    // Vampire: a silver circlet with bat wings and a ruby
    {id: "set-batcirclet", name: "Bat Wing Circlet", def: "#C0C6D4", icon: [8, .85], art: () => {
      const wing = `<path d="M3 -3Q8 -10 18 -12Q16.4 -9.6 17.2 -7Q14 -8 12.6 -5.6Q11.4 -7.4 8.8 -6.2Q8.6 -4 6.4 -2.6Z" fill="#2B2233" ${OUT(1.6)}/><path d="M5 -4Q10 -8.4 16 -10.4M9 -6.2L12.4 -5.8" fill="none" stroke="#6B5B7B" stroke-width=".8" stroke-linecap="round"/>`;
      return `${wing}<g transform="scale(-1 1)">${wing}</g><path d="M-16 -1Q0 -6 16 -1V2.8Q0 -2 -16 2.8Z" ${WF} ${OUT(2)}/><path d="M-13 -.2Q0 -4.4 13 -.2" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width=".9" stroke-linecap="round"/>
        <path d="M0 -10L3.6 -4.6L0 1.6L-3.6 -4.6Z" ${WF} ${OUT(1.4)}/>${gem(0, -4.4, 3, "#C21837", 1)}${A("gemglint", spark(-.8, -5.6, 1.8), "animation-delay:-1s")}`; }},
    // Elf: golden leaves round the brow and a teardrop emerald
    {id: "set-leafcirclet", name: "Laurel Circlet", def: "#F5C542", anim: true, icon: [6, .85], art: () => {
      const leaf = (x, y, a, s) => `<path d="M0 0Q${f(2.4 * s)} ${f(-2.2 * s)} ${f(6 * s)} 0Q${f(2.4 * s)} ${f(2.2 * s)} 0 0Z" transform="translate(${x} ${y}) rotate(${a})" ${WF} ${OUT(1)}/>`;
      return `${line2("M-17 2.5Q0 -6 17 2.5", 1.6, "style=\"stroke:var(--cp-wear,#F5C542)\"")}${[[-16, 2, -150, 1], [-12.5, -.6, -160, 1.1], [-8.6, -2.6, -170, 1.1], [16, 2, -30, 1], [12.5, -.6, -20, 1.1], [8.6, -2.6, -10, 1.1], [-13.8, .4, 160, .8], [13.8, .4, 20, .8], [-10.4, -1.8, 180, .8], [10.4, -1.8, 0, .8]].map(([x, y, a, s]) => leaf(x, y, a, s)).join("")}
        <path d="M-4.6 -3.6Q0 -10.6 4.6 -3.6Q0 -1.4 -4.6 -3.6Z" ${WF} ${OUT(1.3)}/><path d="M0 -3.6Q-2.8 -.6 0 4.2Q2.8 -.6 0 -3.6Z" fill="#2FBF71" ${OUT(1.2)}/><path d="M-.8 -1.2Q-.6 -2.4 0 -2.8" stroke="#fff" stroke-width=".8" stroke-linecap="round"/>${A("gemglint", spark(.6, .2, 2.2), "animation-delay:-2s")}`; }},
    // Frost: a crown of ice crystals with light running across it
    {id: "set-icecrown", name: "Crown of Living Ice", def: "#9BE3FF", anim: true, icon: [12, .85], art: () => {
      const C = "M-15 3L-16.5 -7L-12 -3.6L-9.6 -15L-5.6 -5L0 -22L5.6 -5L9.6 -15L12 -3.6L16.5 -7L15 3Q0 5 -15 3Z";
      return `<defs><linearGradient id="cpsIce" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".55" style="stop-color:var(--cp-wear,#9BE3FF)"/><stop offset="1" stop-color="#5AA8E0"/></linearGradient><clipPath id="cpsIceC"><path d="${C}"/></clipPath></defs>
        <path d="${C}" fill="url(#cpsIce)" ${OUT(2.2)}/><path d="M0 -21L0 -3M-9.6 -14L-8.4 -3.4M9.6 -14L8.4 -3.4M-4 -9L0 -3L4 -9" fill="none" stroke="#fff" stroke-opacity=".75" stroke-width=".9" stroke-linecap="round"/>
        <g clip-path="url(#cpsIceC)">${A("shimmer", `<path d="M-2 -24H2L-4 6H-8Z" fill="#fff" opacity=".7"/>`, "--sh:20px")}</g>
        <path d="M-15.4 -.4Q0 2 15.4 -.4V3.6Q0 6 -15.4 3.6Z" fill="#E6F7FF" ${OUT(1.6)}/>${[-10, -5, 0, 5, 10].map((x, i) => gem(x, f(1.8 + .02 * (100 - x * x) * .2), 1.5, i % 2 ? "#B9E9FF" : "#7FC8F8", .7)).join("")}`; }},
    // Steampunk: a short brown top hat, brass goggles on the band and a gear that turns
    {id: "set-gearhat", name: "Clockwork Top Hat", def: "#6B4A2F", anim: true, icon: [12, .85], art: () =>
      `<path d="M-10 -1V-21Q0 -23 10 -21V-1Z" ${WF} ${OUT(2.4)}/><ellipse cx="0" cy="-21" rx="10" ry="2.2" ${WF} ${OUT(1.8)}/><path d="M-6.4 -18V-8" stroke="#fff" stroke-opacity=".2" stroke-width="2" stroke-linecap="round"/>
      <path d="M-10 -9Q0 -7.6 10 -9V-4.6Q0 -3.2 -10 -4.6Z" fill="#3A2A1A" ${OUT(1.4)}/>
      <circle cx="-4.6" cy="-7" r="3.6" fill="${BRASS}" ${OUT(1.4)}/><circle cx="-4.6" cy="-7" r="2.4" fill="#7FD0C8" opacity=".85"/><circle cx="4.6" cy="-7" r="3.6" fill="${BRASS}" ${OUT(1.4)}/><circle cx="4.6" cy="-7" r="2.4" fill="#7FD0C8" opacity=".85"/><path d="M-1 -7.4H1" stroke="${BRASS_D}" stroke-width="1.6"/><path d="M-5.6 -8.2l1 -.8M3.6 -8.2l1 -.8" stroke="#fff" stroke-width=".8" stroke-linecap="round"/>
      <g transform="translate(10 -15)">${A("spin", gear(4.8, 8, BRASS, .3), "animation-duration:6s")}</g><g transform="translate(13.6 -9.4)">${A("spinr", gear(2.8, 6, BRASS_D, .34), "animation-duration:3.5s")}</g>
      <path d="M-18 1Q-18 -3.2 -10 -2.2Q0 0 10 -2.2Q18 -3.2 18 1Q18 5 0 5Q-18 5 -18 1Z" ${WF} ${OUT(2.4)}/>`},
    // Cyber: a headset arching over the head, glowing fins and ear pieces
    {id: "set-synthset", name: "Synth Headset", def: "#2B2D3A", anim: true, aroundEyes: true, icon: [4, .9], lift: {"valentines-heart": -2}, art: e => {
      // the arch rests on the crown (the band's line, y 0 to 4) and comes down the sides to cups level with the top of the face;
      // on a face whose eyes sit wide or high the cups move out beside them (the arch widens to meet them) rather than cover them
      const dR = clear(e, 1, 13.4, 19.8, 3.2, 13.6).d, dL = clear(e, -1, 13.4, 19.8, 3.2, 13.6).d;
      return `${line2(`M${f(-16.4 - dL)} 8Q${f(-17.6 - dL)} -6.6 0 -6.8Q${f(17.6 + dR)} -6.6 ${f(16.4 + dR)} 8`, 3, "style=\"stroke:var(--cp-wear,#2B2D3A)\"")}<path d="M-12.6 -1.6Q-11 -4.8 0 -5Q11 -4.8 12.6 -1.6" fill="none" stroke="#3CF2FF" stroke-width=".9" stroke-linecap="round" opacity=".9"/>
      ${[-1, 1].map(s => `<g transform="scale(${s} 1)"><path d="M5.4 -6.2L9.4 -14L10.4 -5.4Z" fill="#1E1B26" ${OUT(1.3)}/>${A("glow", `<path d="M6.8 -6.6L9.2 -11L9.6 -6.4Z" fill="#FF3CAC"/>`, s > 0 ? "animation-delay:-1.1s" : "")}<g${(s > 0 ? dR : dL) ? ` transform="translate(${s > 0 ? dR : dL} 0)"` : ""}><rect x="13.4" y="3.2" width="6.4" height="10.4" rx="3" ${WF} ${OUT(1.8)}/><rect x="15.2" y="5.2" width="2.8" height="6.4" rx="1.4" fill="#3CF2FF"/>${A("glow", `<rect x="14.4" y="4.4" width="4.4" height="8" rx="2.2" fill="#3CF2FF" opacity=".6"/>`)}</g></g>`).join("")}`; }},
    {id: "set-bicorne", name: "Captain's Bicorne", def: "#1E1B26", icon: [12, .8], art: () =>
      `<path d="M2 -14Q-4 -30 -20 -28Q-12 -25 -11 -18Q-8 -12 -2 -9Z" fill="#E5484D" ${OUT(2)}/><path d="M-2 -12Q-8 -24 -17 -26.4M-6 -18.4l2.6 -1.6M-9.4 -22l2 -2M-12 -17.4l2.4 -.2" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="1.1" stroke-linecap="round"/>
      <path d="M-24 2Q-17 -6 -10 -11Q-4 -21 0 -21Q4 -21 10 -11Q17 -6 24 2Q12 5.6 0 4Q-12 5.6 -24 2Z" ${WF} ${OUT(2.4)}/><path d="M-22 1Q-16 -5 -9.6 -9.4Q-4 -19 0 -19.2Q4 -19 9.6 -9.4Q16 -5 22 1" fill="none" stroke="${GOLD}" stroke-width="1.6" stroke-linecap="round"/><path d="M-21.6 2.2Q-12 4.6 0 3Q12 4.6 21.6 2.2" fill="none" stroke="${GOLD}" stroke-width="1.6" stroke-linecap="round"/>
      <circle cx="0" cy="-8.4" r="3.6" fill="#fff"/><path d="M-2 -6.2h4v1.8h-4Z" fill="#fff"/><circle cx="-1.3" cy="-8.6" r="1" fill="${INK}"/><circle cx="1.3" cy="-8.6" r="1" fill="${INK}"/><path d="M-5 -4.4L5 -.6M5 -4.4L-5 -.6" stroke="#fff" stroke-width="1.6" stroke-linecap="round"/>
      <circle cx="9" cy="-6" r="2.6" fill="${GOLD}" ${OUT(1.1)}/><circle cx="9" cy="-6" r="1.1" fill="#E5484D"/>`},
    // Oracle: a crescent moon rising from a band, stars, and a gem that sways on the brow
    {id: "set-moontiara", name: "Moon Tiara", def: "#F5C542", anim: true, icon: [12, .85], art: () =>
      `<path d="M-9.4 -17.4Q-10 -4 0 -2.6Q10 -4 9.4 -17.4Q6.6 -8.6 0 -8.4Q-6.6 -8.6 -9.4 -17.4Z" ${WF} ${OUT(2)}/><path d="M-7.2 -12Q-6 -6 0 -5.2" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="1" stroke-linecap="round"/>
      ${star(0, -14.4, 2.8, "#FFF3B0", 1)}${star(-13.4, -8, 1.7, "#FFF3B0", .8)}${star(13.4, -8, 1.7, "#FFF3B0", .8)}
      <path d="M-16 -.4Q0 -4.4 16 -.4V3Q0 -1 -16 3Z" ${WF} ${OUT(2)}/>${[-11, -5.5, 5.5, 11].map(x => `<circle cx="${x}" cy="${f(.4 + Math.abs(x) * .06)}" r="1.1" fill="#B57BFF" ${OUT(.6)}/>`).join("")}
      <g>${A("swing", `<path d="M0 1V5" stroke="${GOLD_D}" stroke-width=".9"/><path d="M0 4.6L2.2 7.6L0 11L-2.2 7.6Z" fill="#7A5BFF" ${OUT(1.1)}/><path d="M-.7 6.8L0 5.8" stroke="#fff" stroke-width=".7"/>`, "animation-duration:2.4s")}</g>`},
    // Pharaoh: the striped nemes with lappets and a cobra on the brow
    {id: "set-nemes", name: "Nemes Headdress", def: "#2E5AAC", aroundEyes: true, icon: [6, .7], lift: {"valentines-heart": -5}, art: e => {
      // the lappets hang beside the face: where the eyes sit wide or high they flare out past them (and reach a little below them)
      // instead of hanging over them
      const R = clear(e, 1, 12, 20, 1, 16.6), L = clear(e, -1, 12, 20, 1, 16.6);
      // one side's lappet (k 1 right, -1 left), from the dome's edge: as drawn, it slants out and down to its outer bottom corner, curls
      // under and goes up its inner edge. Moved out past an eye, the cloth first runs out above the eye, then hangs straight down
      // beside it, and its inner top corner stays above the eye so the front's lower edge passes over it
      const lap = (k, c) => { const d = c.d, x = v => f(k * (v + d));
        if (!d) return `L${f(k * 20)} 16Q${f(k * 17)} 18 ${f(k * 13.6)} 16.6L${f(k * 12)} 5`;
        const yt = Math.min(5, Math.max(3.4, c.yt - .6)), yb = Math.max(16, c.yb + 2.6);
        return `Q${x(14)} ${f(Math.min(1, yt - 2.4))} ${x(20)} ${f(yt)}L${x(20)} ${f(yb)}Q${x(17)} ${f(yb + 2)} ${x(13.6)} ${f(yb + .6)}L${x(12)} ${f(yt)}`; };
      // the left side is the same path run backwards
      const lapL = c => { const d = c.d, x = v => f(-(v + d));
        if (!d) return `L-13.6 16.6Q-17 18 -20 16`;
        const yt = Math.min(5, Math.max(3.4, c.yt - .6)), yb = Math.max(16, c.yb + 2.6);
        return `L${x(13.6)} ${f(yb + .6)}Q${x(17)} ${f(yb + 2)} ${x(20)} ${f(yb)}L${x(20)} ${f(yt)}Q${x(14)} ${f(Math.min(1, yt - 2.4))} -15 1`; };
      const N = `M-15 1C-16 -10 -9 -17 0 -17S16 -10 15 1${lap(1, R)}Q0 2.4 ${f(-(12 + L.d))} ${L.d ? f(Math.min(5, Math.max(3.4, L.yt - .6))) : 5}${lapL(L)}Z`;
      // the stripes reach as far out and down as the lappets do
      const w = 30 + Math.max(R.d, L.d), y1 = Math.max(18, R.d ? R.yb + 5.6 : 0, L.d ? L.yb + 5.6 : 0);
      let st = ""; for (let y = -16; y < y1; y += 3.2) st += `<path d="M${f(-w)} ${f(y)}Q0 ${f(y - 4)} ${f(w)} ${f(y)}" stroke="${GOLD}" stroke-width="1.6" fill="none"/>`;
      return `<clipPath id="cpsNem"><path d="${N}"/></clipPath><path d="${N}" ${WF}/><g clip-path="url(#cpsNem)">${st}</g><path d="${N}" fill="none" ${OUT(2.4)}/>
        <path d="M-15.4 -1.6Q0 -4.6 15.4 -1.6V3.4Q0 .4 -15.4 3.4Z" fill="${GOLD}" ${OUT(1.8)}/>${[-10, -5, 0, 5, 10].map(x => `<path d="M${x} ${f(-2.4 + .01 * x * x)}V${f(2.4 + .01 * x * x)}" stroke="${GOLD_D}" stroke-width=".9"/>`).join("")}
        <path d="M0 -1.6Q-3.4 -5 -1.6 -8.6Q0 -11 1.8 -9.2Q3 -7.6 1.2 -6.2Q.4 -4 1.6 -1.6Z" fill="${GOLD}" ${OUT(1.2)}/><path d="M-1.2 -9.6Q-3.6 -10.4 -3.6 -8Q-2.6 -6.6 -1.4 -7.6" fill="${GOLD}" ${OUT(.9)}/><circle cx=".4" cy="-8.6" r=".6" fill="#C21837"/>`; }},
    // Kitsune: a white fox mask worn to the side of the head, red markings
    {id: "set-foxmask", name: "Kitsune Mask", def: "#E5484D", icon: [6, .85], art: () =>
      `<path d="M-15 1.4Q0 -3 15 1.4" fill="none" stroke="${INK}" stroke-width="3.4" stroke-linecap="round"/><path d="M-15 1.4Q0 -3 15 1.4" fill="none" ${WS("#E5484D")} stroke-width="1.6" stroke-linecap="round"/>
      <g transform="translate(9.6 -8.6) rotate(22) scale(1.3)"><path d="M-8.4 -2L-8.6 -12.6L-3.6 -6.4Q0 -7.6 3.6 -6.4L8.6 -12.6L8.4 -2Q9 4 4 7.6Q1.6 10.4 0 11.6Q-1.6 10.4 -4 7.6Q-9 4 -8.4 -2Z" fill="#FFFDF8" ${OUT(2)}/>
      <path d="M-7.2 -4.8L-7.4 -10L-4.6 -6.6Z" ${WF}/><path d="M7.2 -4.8L7.4 -10L4.6 -6.6Z" ${WF}/><path d="M-6 -1.4Q-3.6 -3.4 -1.8 -1.2Q-3.8 .2 -6 -1.4Z" ${WF}/><path d="M6 -1.4Q3.6 -3.4 1.8 -1.2Q3.8 .2 6 -1.4Z" ${WF}/>
      <path d="M-1.6 -6.4Q0 -4.4 1.6 -6.4M0 -5V-3" fill="none" ${WS("#E5484D")} stroke-width="1" stroke-linecap="round"/><circle cx="0" cy="8.4" r="1.2" fill="${INK}"/><path d="M-6.6 3Q-4.6 4 -3.4 3M6.6 3Q4.6 4 3.4 3" fill="none" ${WS("#E5484D")} stroke-width=".9" stroke-linecap="round"/><circle cx="-2" cy="-3.4" r=".8" fill="${GOLD}"/><circle cx="2" cy="-3.4" r=".8" fill="${GOLD}"/></g>`},
    // Mariachi: a black charro sombrero, wide brim and silver embroidery
    {id: "set-charro", name: "Charro Sombrero", def: "#1E1B26", icon: [10, .7], art: () =>
      `<path d="M-30 -1Q-26 -6 -12 -5Q0 -4 12 -5Q26 -6 30 -1Q31 6 0 6.4Q-31 6 -30 -1Z" ${WF} ${OUT(2.4)}/><path d="M-26 1Q-12 4.2 0 4.2Q12 4.2 26 1" fill="none" stroke="${SILVER}" stroke-width="1.2" stroke-dasharray="2 1.4" stroke-linecap="round"/><path d="M-28.4 -1.4Q-25 -4.6 -12 -3.6" fill="none" stroke="${SILVER}" stroke-width=".9" stroke-linecap="round"/><path d="M28.4 -1.4Q25 -4.6 12 -3.6" fill="none" stroke="${SILVER}" stroke-width=".9" stroke-linecap="round"/>
      <path d="M-9.6 -4Q-10.6 -19 -4 -23Q0 -24.4 4 -23Q10.6 -19 9.6 -4Q0 -2.4 -9.6 -4Z" ${WF} ${OUT(2.4)}/><path d="M-10 -8.8Q0 -7 10 -8.8V-4.4Q0 -2.8 -10 -4.4Z" fill="${SILVER}" ${OUT(1.3)}/>${[-7, -3.5, 0, 3.5, 7].map(x => `<circle cx="${x}" cy="-6.6" r=".9" fill="#2B2233"/>`).join("")}
      <path d="M-5 -19Q0 -22 5 -19M-6.4 -15Q0 -18 6.4 -15" fill="none" stroke="${SILVER}" stroke-width=".9" stroke-linecap="round"/>${[[-18, 1.2], [18, 1.2], [-22, 0], [22, 0]].map(([x, y]) => `<path d="M${x - 1.6} ${y}Q${x} ${y - 2} ${x + 1.6} ${y}Q${x} ${y + 2} ${x - 1.6} ${y}Z" fill="${SILVER}"/>`).join("")}`},
    // Highland: a tartan tam with a red pom, diced band and a feather badge
    {id: "set-tam", name: "Tam o' Shanter", def: "#1F5A3A", icon: [10, .85], art: () => {
      const T = "M-19.5 -2Q-22 -12 -6 -15.4Q12 -17.6 19.5 -8Q22 -2 14 0Q0 1.6 -19.5 -2Z";
      return `${tartan("cpsTam", T, "var(--cp-wear,#1F5A3A)", "#1E2A5A", "#E5484D", 6, [-22, -17, 21, 1])}<path d="${T}" fill="none" ${OUT(2.4)}/>
        <path d="M-15.6 -1.4Q0 1.6 14.6 -.2V4Q0 6 -15.6 3Z" fill="#fff" ${OUT(1.8)}/><clipPath id="cpsTamB"><path d="M-15.6 -1.4Q0 1.6 14.6 -.2V4Q0 6 -15.6 3Z"/></clipPath><g clip-path="url(#cpsTamB)">${Array.from({length: 16}, (_, i) => `<rect x="${-16 + i * 2}" y="${(i % 2) * 2 - 1.4}" width="2" height="2" fill="#C21837"/><rect x="${-16 + i * 2}" y="${(i % 2) * 2 + 2.6}" width="2" height="2" fill="#C21837"/>`).join("")}</g><path d="M-15.6 -1.4Q0 1.6 14.6 -.2V4Q0 6 -15.6 3Z" fill="none" ${OUT(1.8)}/>
        <circle cx="3" cy="-18.6" r="4" fill="#C21837" ${OUT(1.6)}/><path d="M1.4 -20.4l1.2 -.8M3.6 -21l.6 1M1.4 -17.6l1.6 .4" stroke="#fff" stroke-opacity=".6" stroke-width=".8" stroke-linecap="round"/>
        <path d="M-12 -3Q-22 -8 -27 -16Q-20 -15.6 -11 -5.4Z" fill="#B07A45" ${OUT(1.3)}/><path d="M-12 -3.6Q-20 -9 -25.4 -15.2M-16 -7.6l-1.6 1.2M-19.4 -10.6l-1.6 1M-22 -13l-1.4 .8" fill="none" stroke="#5A3B22" stroke-width=".7" stroke-linecap="round"/><circle cx="-12.4" cy="-2.6" r="2.8" fill="${SILVER}" ${OUT(1.1)}/><circle cx="-12.4" cy="-2.6" r="1.2" fill="#8E6BE0"/>`; }},
    // Rajput: a wedding safa, folds of saffron and red, a jewelled sarpech and a plume
    {id: "set-safa", name: "Wedding Safa", def: "#F28C28", icon: [10, .8], art: () => {
      const S = "M-16 3C-18.5 -8 -12 -16.5 0 -17.5C12 -16.5 18.5 -8 16 3Q0 0 -16 3Z";
      return `<path d="${S}" ${WF} ${OUT(2.4)}/><clipPath id="cpsSafa"><path d="${S}"/></clipPath><g clip-path="url(#cpsSafa)">${[-13, -8.4, -3.8, .8].map((y, i) => `<path d="M-22 ${f(y + 8)}Q0 ${f(y - 4)} 22 ${f(y + 6)}" stroke="${i % 2 ? "#C21837" : "#FFD35A"}" stroke-width="2.6" fill="none" opacity=".8"/><path d="M-22 ${f(y + 9.4)}Q0 ${f(y - 2.6)} 22 ${f(y + 7.4)}" stroke="${INK}" stroke-opacity=".18" stroke-width=".8" fill="none"/>`).join("")}${[[-8, -9], [5, -12], [10, -4], [-4, -3], [-11, -2]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r=".8" fill="#fff" opacity=".8"/>`).join("")}</g>
        <path d="M-1 -12Q-4.6 -20 -1.6 -25Q2.6 -29.6 7.4 -26.4Q4 -26.6 3 -24Q6.6 -24 7.4 -21Q3.6 -22.4 2 -20.4Q3.4 -16 1.6 -12Z" fill="#FFF8F0" ${OUT(1.3)}/><path d="M.4 -13Q-1.6 -19 .6 -23.6Q2.6 -26.4 5.6 -26.2M1 -19.4Q3 -21 6 -21" stroke="#E0D6C8" stroke-width=".7" fill="none" stroke-linecap="round"/>
        <path d="M-4 -6L0 -14L4 -6Q0 -3 -4 -6Z" fill="${GOLD}" ${OUT(1.3)}/>${gem(0, -7.4, 2.4, "#1FA35C", .9)}${[-3.6, 0, 3.6].map(x => pearl(x, -2.4, 1.2)).join("")}
        ${[-7, -9.4].map((x, i) => `<path d="M-3 -4Q${x} 0 ${x - 3} ${3 + i * 2}" fill="none" stroke="#FFF8F0" stroke-width="1.2" stroke-dasharray=".1 2" stroke-linecap="round"/>`).join("")}`; }},
    // Jade: a scholar's small gold crown over a topknot, a jade pin through it
    {id: "set-guan", name: "Scholar's Guan", def: "#2E2A3A", icon: [12, .9], art: () =>
      `<path d="M-15 3C-16 -6 -9.6 -10 0 -10S16 -6 15 3Q0 0 -15 3Z" ${WF} ${OUT(2.2)}/><path d="M-10 -6Q-12 -2 -12 1.6" fill="none" stroke="#fff" stroke-opacity=".25" stroke-width="1.8" stroke-linecap="round"/>
      <ellipse cx="0" cy="-12" rx="5" ry="4.6" ${WF} ${OUT(2)}/><path d="M-6.4 -8.4L-6.4 -15Q0 -20 6.4 -15L6.4 -8.4Q0 -6.6 -6.4 -8.4Z" fill="${GOLD}" ${OUT(1.8)}/><path d="M-4.4 -15.6Q0 -18.4 4.4 -15.6M-4.6 -11.6Q0 -13.6 4.6 -11.6" fill="none" stroke="${GOLD_D}" stroke-width=".9"/><circle cx="0" cy="-10.6" r="1.4" fill="#C21837" ${OUT(.7)}/>
      <path d="M-9.4 -9.6L9.6 -16.4" stroke="${INK}" stroke-width="3.4" stroke-linecap="round"/><path d="M-9.4 -9.6L9.6 -16.4" stroke="#3FBF8F" stroke-width="1.8" stroke-linecap="round"/><path d="M-7.6 -10.6L-2 -12.6" stroke="#B8F2D8" stroke-width=".7" stroke-linecap="round"/><path d="M9.6 -16.4l1.6 -2.4l1.6 1.6Z" fill="#3FBF8F" ${OUT(1)}/><path d="M-9.4 -9.6v3.4M-10.6 -9.4l-.6 3" stroke="#C21837" stroke-width="1" stroke-linecap="round"/>`},
    // Kente: a kufi woven in kente blocks of gold, green, red and black
    {id: "set-kufi", name: "Kente Kufi", def: "#F2B705", icon: [8, .9], art: () => {
      const K = "M-14.5 3L-13.6 -10Q0 -14 13.6 -10L14.5 3Q0 5.4 -14.5 3Z";
      const cols = ["var(--cp-wear,#F2B705)", "#1E8A4C", "#D93A2F", "#1E1B26", "var(--cp-wear,#F2B705)", "#1E8A4C", "#D93A2F"];
      let b = ""; for (let i = 0; i < 8; i++) { const x = -15 + i * 4; b += `<rect x="${x}" y="-14" width="4" height="18" fill="${cols[i % 7]}"/><path d="M${x} -9h4M${x} -4h4M${x} 1h4" stroke="${i % 2 ? "#F2B705" : "#1E1B26"}" stroke-width="1.2"/>`; }
      return `<clipPath id="cpsKufi"><path d="${K}"/></clipPath><g clip-path="url(#cpsKufi)">${b}<path d="M-16 -6.6H16" stroke="#1E1B26" stroke-width="1.8"/><path d="M-16 -6.6H16" stroke="#F2B705" stroke-width=".6" stroke-dasharray="1.2 1.2"/></g><path d="${K}" fill="none" ${OUT(2.4)}/><ellipse cx="0" cy="-11.4" rx="13.4" ry="2.6" fill="none" stroke="${INK}" stroke-opacity=".3" stroke-width="1"/>`; }}
  ];

  /* ================= Eyewear ================= */
  const FACE = [
    // Nurse: rounded scrub-teal frames with a heart on the bridge
    {id: "set-scrubspecs", name: "Scrub Specs", def: "#3FB8AF", art: g => {
      const hw = Math.min(g.R * 1.05, g.gap / 2 - .6), hh = g.R * .85, lens = rr(-hw, -hh, hw * 2, hh * 2, g.R * .55);
      return `${temples(g, 1.6, WS("#3FB8AF"))}${[g.lx, g.rx].map(x => `<path transform="translate(${x} ${g.y})" d="${lens}" fill="#E6FFFB" fill-opacity=".22" stroke="${INK}" stroke-width="4.2"/><path transform="translate(${x} ${g.y})" d="${lens}" fill="none" ${WS("#3FB8AF")} stroke-width="2"/><g transform="translate(${x} ${g.y})">${shine(g.R)}</g>`).join("")}${heart(g.mx, g.y - g.R * .3, Math.max(1.6, g.gap * .14), `fill="#FF6B8A"`, 1)}`; }},
    // CEO: browline specs, a heavy top bar over thin gold rims
    {id: "set-browlines", name: "Executive Browlines", def: "#2B2233", art: g => {
      const hw = Math.min(g.R * 1.1, g.gap / 2 - .5), hh = g.R * .78, lens = `M${f(-hw)} ${f(-hh * .3)}Q${f(-hw)} ${f(hh)} 0 ${f(hh)}Q${f(hw)} ${f(hh)} ${f(hw)} ${f(-hh * .3)}`;
      const top = `M${f(-hw - .6)} ${f(-hh * .35)}Q${f(-hw)} ${f(-hh * 1.05)} 0 ${f(-hh * .95)}Q${f(hw)} ${f(-hh * 1.05)} ${f(hw + .6)} ${f(-hh * .35)}`;
      return `${temples(g, 1.6, WS("#2B2233"))}${line2(`M${f(g.lx + hw)} ${f(g.y - hh * .55)}H${f(g.rx - hw)}`, 1.2, GOLD)}${[g.lx, g.rx].map(x => `<g transform="translate(${x} ${g.y})"><path d="${lens}Z" fill="#fff" fill-opacity=".15"/>${line2(lens, 1, GOLD)}${line2(top, 2.8, WS("#2B2233"))}${shine(g.R)}<circle cx="${f(hw * .75)}" cy="${f(-hh * .55)}" r=".7" fill="${GOLD}"/></g>`).join("")}`; }},
    // Aviator: teardrop aviators, gold double bridge, amber-to-brown lenses
    {id: "set-aviators", name: "Gold Aviators", def: "#F5C542", art: g => {
      const lens = R => `M${f(-R * 1.05)} ${f(-R * .7)}Q${f(R * .1)} ${f(-R * .95)} ${f(R * 1.15)} ${f(-R * .6)}Q${f(R * 1.25)} ${f(R * .4)} ${f(R * .5)} ${f(R * 1)}Q${f(-R * .2)} ${f(R * 1.3)} ${f(-R * .85)} ${f(R * .5)}Q${f(-R * 1.25)} ${f(-R * .1)} ${f(-R * 1.05)} ${f(-R * .7)}Z`;
      return `<defs><linearGradient id="cpsAv" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6B3F1F"/><stop offset=".6" stop-color="#C87A2E"/><stop offset="1" stop-color="#F2B05A"/></linearGradient></defs>${bridge(g, 1.8, 1.2, WS("#F5C542"))}${bridge(g, -.4, 1, WS("#F5C542"), -g.R * .5)}${temples(g, 1.3, WS("#F5C542"))}${pair(g, R => `<path d="${lens(R)}" fill="url(#cpsAv)" stroke="${INK}" stroke-width="3.6" stroke-linejoin="round"/><path d="${lens(R)}" fill="none" ${WS("#F5C542")} stroke-width="1.4" stroke-linejoin="round"/>${shine(R)}`)}`; }},
    // Fire: amber safety goggles, black rubber frames and a strap
    {id: "set-ambergoggles", name: "Safety Goggles", def: "#2B2233", art: g => {
      const x0 = g.lx - g.R * 1.15, x1 = g.rx + g.R * 1.15;
      return `${line2(`M${f(x0 - Math.min(5, g.ext))} ${f(g.y - 1)}H${f(x1 + Math.min(5, g.ext))}`, 2.4, "#E5A020")}${pair(g, R => `<rect x="${f(-R * 1.15)}" y="${f(-R * .95)}" width="${f(R * 2.3)}" height="${f(R * 1.9)}" rx="${f(R * .7)}" ${WF} ${OUT(2)}/><rect x="${f(-R * .88)}" y="${f(-R * .68)}" width="${f(R * 1.76)}" height="${f(R * 1.36)}" rx="${f(R * .5)}" fill="#FFB02E" fill-opacity=".6" ${OUT(1)}/>${shine(R * .8)}`)}${line2(`M${f(g.lx + g.R * 1.1)} ${g.y}H${f(g.rx - g.R * 1.1)}`, 2.2, WS("#2B2233"))}`; }},
    // Scientist: chunky lab goggles, green-tinted, bubbles rising inside
    {id: "set-labgoggles", name: "Bubble Goggles", def: "#7ED19B", anim: true, art: g => {
      const x0 = g.lx - g.R * 1.2, x1 = g.rx + g.R * 1.2;
      return `${line2(`M${f(x0 - Math.min(5, g.ext))} ${f(g.y - 1.4)}H${f(x1 + Math.min(5, g.ext))}`, 2.4, "#3A3450")}<clipPath id="cpsLabL"><circle cx="${g.lx}" cy="${g.y}" r="${f(g.R * .95)}"/><circle cx="${g.rx}" cy="${g.y}" r="${f(g.R * .95)}"/></clipPath>
        ${[g.lx, g.rx].map(x => `<circle cx="${x}" cy="${g.y}" r="${f(g.R * 1.18)}" fill="#E9EEF5" ${OUT(2)}/><circle cx="${x}" cy="${g.y}" r="${f(g.R * .95)}" ${WF} fill-opacity=".5" ${OUT(1.2)}/>`).join("")}
        <g clip-path="url(#cpsLabL)">${[g.lx, g.rx].map((x, k) => [-.4, .1, .5].map((d, i) => `<g transform="translate(${f(x + g.R * d)} ${f(g.y + g.R * .55)})">${A("rise", `<circle r="${f(.6 + i * .2)}" fill="#fff" opacity=".9"/>`, `animation-delay:${f(-(i * .5 + k * .3))}s;animation-duration:1.7s`)}</g>`).join("")).join("")}</g>
        ${[g.lx, g.rx].map(x => `<g transform="translate(${x} ${g.y})">${shine(g.R)}</g>`).join("")}${line2(`M${f(g.lx + g.R * 1.15)} ${g.y}Q${g.mx} ${f(g.y - 2.4)} ${f(g.rx - g.R * 1.15)} ${g.y}`, 1.6, "#3A3450")}`; }},
    // Detective: a big brass magnifying monocle on a chain, the eye behind it enlarged
    {id: "set-magnocle", name: "Magnifying Monocle", def: "#D4A04A", art: g => {
      const R = g.R * 1.2, x = g.rx, y = g.y;
      return `${line2(`M${f(x + R * .7)} ${f(y + R * .75)}Q${f(x + R * 1.6)} ${f(y + R * 2)} ${f(x + R * .5)} ${f(y + R * 3)}`, 1, GOLD)}<circle cx="${x}" cy="${y}" r="${f(R)}" fill="#DFF3FF" fill-opacity=".28" stroke="${INK}" stroke-width="5"/><circle cx="${x}" cy="${y}" r="${f(R)}" fill="none" ${WS("#D4A04A")} stroke-width="2.6"/><circle cx="${x}" cy="${y}" r="${f(R - 1.6)}" fill="none" stroke="${BRASS_D}" stroke-width=".7"/><g transform="translate(${x} ${y})">${shine(R)}</g>`; }},
    // Judge: a rimless pince-nez with a black ribbon
    {id: "set-pincenez", name: "Pince-nez", def: "#1E1B26", art: g => {
      const R = g.R * .86;
      return `${line2(`M${f(g.lx - R)} ${g.y}Q${f(g.lx - R - 3)} ${f(g.y + R * 2.2)} ${f(g.lx - R - 1)} ${f(g.y + R * 3.4)}`, 1, WS("#1E1B26"))}${[g.lx, g.rx].map(x => `<ellipse cx="${x}" cy="${g.y}" rx="${f(R)}" ry="${f(R * .88)}" fill="#EEF7FF" fill-opacity=".26" stroke="${INK}" stroke-width="2.4"/><ellipse cx="${x}" cy="${g.y}" rx="${f(R)}" ry="${f(R * .88)}" fill="none" stroke="${GOLD}" stroke-width=".9"/><g transform="translate(${x} ${g.y})">${shine(R)}</g>`).join("")}
        ${line2(`M${f(g.lx + R)} ${f(g.y - R * .2)}Q${g.mx} ${f(g.y + R * .5)} ${f(g.rx - R)} ${f(g.y - R * .2)}`, 1.1, GOLD)}<circle cx="${g.mx}" cy="${f(g.y + R * .12)}" r=".9" fill="${GOLD}" ${OUT(.6)}/>`; }},
    // Astronaut: a wraparound gold visor with the Earth reflected in it
    {id: "set-goldvisor", name: "Gold Sun Visor", def: "#F5C542", art: g => {
      const x0 = g.lx - g.R - Math.min(3.5, g.ext), x1 = g.rx + g.R + Math.min(3.5, g.ext), h = g.R * .95;
      const d = `M${f(x0)} ${f(g.y - h * .7)}Q${g.mx} ${f(g.y - h * 1.35)} ${f(x1)} ${f(g.y - h * .7)}Q${f(x1 + 1)} ${f(g.y + h * .6)} ${f(x1 - h * .6)} ${f(g.y + h * .9)}Q${g.mx} ${f(g.y + h * 1.25)} ${f(x0 + h * .6)} ${f(g.y + h * .9)}Q${f(x0 - 1)} ${f(g.y + h * .6)} ${f(x0)} ${f(g.y - h * .7)}Z`;
      return `<defs><linearGradient id="cpsVis" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFF3B0"/><stop offset=".45" style="stop-color:var(--cp-wear,#F5C542)"/><stop offset="1" stop-color="#B9771A"/></linearGradient><clipPath id="cpsVisC"><path d="${d}"/></clipPath></defs><path d="${d}" fill="url(#cpsVis)" ${OUT(2.4)}/>
        <g clip-path="url(#cpsVisC)"><circle cx="${f(x1 - h * 1.3)}" cy="${f(g.y + h * .1)}" r="${f(h * .55)}" fill="#3C7DD9" opacity=".75"/><path d="M${f(x1 - h * 1.6)} ${f(g.y - h * .1)}q${f(h * .3)} ${f(-h * .2)} ${f(h * .5)} 0q${f(-h * .1)} ${f(h * .3)} ${f(-h * .5)} ${f(h * .3)}Z" fill="#4CB782" opacity=".9"/><path d="M${f(x0 + 2)} ${f(g.y - h * .1)}L${f(x0 + h * 1.4)} ${f(g.y - h * 1.1)}L${f(x0 + h * 2)} ${f(g.y - h * 1.1)}L${f(x0 + 2)} ${f(g.y + h * .7)}Z" fill="#fff" opacity=".45"/></g>`; }},
    // Vampire: small round red lenses on thin silver wire
    {id: "set-redlenses", name: "Eclipse Lenses", def: "#C21837", art: g => {
      const R = g.R * .9;
      return `${bridge(g, 2.6, 1, SILVER)}${temples(g, 1, SILVER)}${pair(g, () => `<circle r="${f(R)}" ${WF} fill-opacity=".82" stroke="${INK}" stroke-width="3"/><circle r="${f(R)}" fill="none" stroke="${SILVER}" stroke-width="1.1"/>${shine(R)}<circle cx="${f(R * .35)}" cy="${f(R * .35)}" r="${f(R * .18)}" fill="#fff" opacity=".35"/>`)}`; }},
    // Elf: almond lenses, thin gold rims, vines for temples
    {id: "set-elvenspecs", name: "Elven Specs", def: "#2FBF71", art: g => {
      const lens = R => `M${f(-R * 1.1)} ${f(R * .1)}Q${f(-R * .3)} ${f(-R * 1.05)} ${f(R * 1.2)} ${f(-R * .5)}Q${f(R * .6)} ${f(R * .95)} ${f(-R * 1.1)} ${f(R * .1)}Z`;
      const vine = s => `<path d="M${f(s * (g.R * 1.15))} ${f(-g.R * .45)}q${f(s * 2)} -1.6 ${f(s * 3.6)} -.4" fill="none" stroke="${GOLD}" stroke-width="1" stroke-linecap="round"/><path d="M${f(s * (g.R * 1.15 + 2))} ${f(-g.R * .6)}q${f(s * .8)} -2 ${f(s * 2.2)} -1.6q${f(-s * .4)} 1.6 ${f(-s * 2.2)} 1.6Z" ${WF} ${OUT(.6)}/>`;
      return `${bridge(g, 2.2, 1, GOLD)}${pair(g, R => `<path d="${lens(R)}" ${WF} fill-opacity=".22" stroke="${INK}" stroke-width="3.2" stroke-linejoin="round"/><path d="${lens(R)}" fill="none" stroke="${GOLD}" stroke-width="1.2" stroke-linejoin="round"/>${shine(R * .85)}${vine(1)}`)}`; }},
    // Frost: frosted cat-eye frames with snowflakes at the tips
    {id: "set-frostcateye", name: "Frosted Cat-Eyes", def: "#BFE9FF", art: g => {
      const lens = R => `M${f(-R * 1.05)} ${f(-R * .3)}Q${f(-R * .2)} ${f(-R * .9)} ${f(R * 1.45)} ${f(-R * 1.15)}Q${f(R * 1.2)} ${f(R * .9)} ${f(R * .1)} ${f(R * .9)}Q${f(-R * 1.1)} ${f(R * .8)} ${f(-R * 1.05)} ${f(-R * .3)}Z`;
      const flake = (x, y, r) => `<g transform="translate(${f(x)} ${f(y)})">${[0, 60, 120].map(a => `<path d="M0 ${-r}V${r}" transform="rotate(${a})" stroke="#fff" stroke-width=".8" stroke-linecap="round"/>`).join("")}</g>`;
      return `${bridge(g, 2.2, 1.6, WS("#BFE9FF"))}${pair(g, R => `<path d="${lens(R)}" fill="#E8F8FF" fill-opacity=".25" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/><path d="${lens(R)}" fill="none" ${WS("#BFE9FF")} stroke-width="2" stroke-linejoin="round"/>${shine(R)}${flake(R * 1.25, -R * .95, 1.8)}`)}`; }},
    // Steampunk: big brass goggles with a small loupe flipped down on one side
    {id: "set-brassgoggles", name: "Inventor's Goggles", def: "#D4A04A", art: g => {
      const R = g.R * 1.08;
      return `${line2(`M${f(g.lx - R - Math.min(5, g.ext))} ${f(g.y - 1)}H${f(g.rx + R + Math.min(5, g.ext))}`, 2.4, "#5A3B22")}${[g.lx, g.rx].map(x => `<circle cx="${x}" cy="${g.y}" r="${f(R + 1)}" ${WF} ${OUT(2)}/>${[0, 1, 2, 3, 4, 5].map(i => { const a = i * Math.PI / 3; return `<circle cx="${f(x + (R + .2) * Math.cos(a))}" cy="${f(g.y + (R + .2) * Math.sin(a))}" r=".55" fill="${BRASS_D}"/>`; }).join("")}<circle cx="${x}" cy="${g.y}" r="${f(R * .78)}" fill="#7FD0C8" fill-opacity=".45" ${OUT(1.2)}/><g transform="translate(${x} ${g.y})">${shine(R * .8)}</g>`).join("")}
        ${line2(`M${f(g.lx + R)} ${g.y}H${f(g.rx - R)}`, 2, WS("#D4A04A"))}<path d="M${f(g.rx + R * .6)} ${f(g.y - R * .8)}L${f(g.rx + R * 1.25)} ${f(g.y + R * .3)}" stroke="${INK}" stroke-width="2.6" stroke-linecap="round"/><circle cx="${f(g.rx + R * 1.3)}" cy="${f(g.y + R * .55)}" r="${f(R * .45)}" fill="#E5484D" fill-opacity=".55" stroke="${INK}" stroke-width="2.2"/><circle cx="${f(g.rx + R * 1.3)}" cy="${f(g.y + R * .55)}" r="${f(R * .45)}" fill="none" ${WS("#D4A04A")} stroke-width="1"/>`; }},
    // Cyber: one visor, magenta to cyan, a bright beam scanning side to side
    {id: "set-scanvisor", name: "Scanline Visor", def: "#FF3CAC", anim: true, art: g => {
      const x0 = g.lx - g.R - Math.min(3.5, g.ext), x1 = g.rx + g.R + Math.min(3.5, g.ext), h = g.R * .72, d = rr(x0, g.y - h, x1 - x0, h * 2, h * .6), sx = f((x1 - x0) / 2 - 2);
      return `<defs><linearGradient id="cpsScan" x1="0" y1="0" x2="1" y2="0"><stop offset="0" style="stop-color:var(--cp-wear,#FF3CAC)"/><stop offset="1" stop-color="#3CF2FF"/></linearGradient><clipPath id="cpsScanC"><path d="${d}"/></clipPath></defs><path d="${d}" fill="url(#cpsScan)" fill-opacity=".55" ${OUT(2.4)}/>
        <g clip-path="url(#cpsScanC)">${[-.5, 0, .5].map(k => `<path d="M${f(x0)} ${f(g.y + k * h)}H${f(x1)}" stroke="#fff" stroke-opacity=".25" stroke-width=".5"/>`).join("")}${A("scan", `<rect x="${f(g.mx - 1.2)}" y="${f(g.y - h)}" width="2.4" height="${f(h * 2)}" fill="#fff" opacity=".9"/><rect x="${f(g.mx - 4)}" y="${f(g.y - h)}" width="8" height="${f(h * 2)}" fill="#fff" opacity=".25"/>`, `--sx:${sx}px`)}</g>
        <path d="M${f(x0 + 2)} ${f(g.y - h * .55)}H${f(x1 - 4)}" stroke="#fff" stroke-opacity=".5" stroke-width="1" stroke-linecap="round"/>`; }},
    // Pirate: a black eyepatch over the left eye, strap across the brow
    {id: "set-eyepatch", name: "Captain's Eyepatch", def: "#1E1B26", art: g => {
      const R = g.R * 1.05, x = g.lx, y = g.y;
      return `${line2(`M${f(x - R - Math.min(4, g.ext))} ${f(y - R * 1.4)}L${f(x + R * .2)} ${f(y - R * .6)}M${f(x + R * .7)} ${f(y - R * .3)}L${f(g.rx + R + Math.min(4, g.ext))} ${f(y - R * 1.6)}`, 1, "#1E1B26")}<path d="M${f(x - R)} ${f(y - R * .6)}Q${x} ${f(y - R * 1.05)} ${f(x + R)} ${f(y - R * .6)}Q${f(x + R * 1.05)} ${f(y + R * .6)} ${x} ${f(y + R)}Q${f(x - R * 1.05)} ${f(y + R * .6)} ${f(x - R)} ${f(y - R * .6)}Z" ${WF} ${OUT(2)}/>
        <circle cx="${x}" cy="${f(y + R * .05)}" r="${f(R * .32)}" fill="${GOLD}" ${OUT(.8)}/><path d="M${f(x - R * .6)} ${f(y - R * .35)}q${f(R * .4)} ${f(-R * .3)} ${f(R * .9)} ${f(-R * .2)}" fill="none" stroke="#fff" stroke-opacity=".3" stroke-width="1.2" stroke-linecap="round"/>`; }},
    // Oracle: round lenses full of a small night sky
    {id: "set-starlenses", name: "Star-Field Lenses", def: "#2A1F5C", anim: true, art: g => {
      const R = g.R * .98;
      return `${bridge(g, 2.6, 1.3, GOLD)}${temples(g, 1.2, GOLD)}${pair(g, (r, s) => `<circle r="${f(R)}" ${WF} fill-opacity=".72"/><circle r="${f(R * .7)}" fill="#8E6BE0" opacity=".3"/>${[[-.4, -.3, .5], [.35, -.45, .35], [.1, .3, .45], [-.3, .45, .3], [.5, .2, .3]].map(([a, b, z], i) => i === 0 ? A("glow", spark(R * a, R * b, R * z, "#FFF3B0"), `animation-delay:${s > 0 ? -1 : 0}s`) : `<circle cx="${f(R * a)}" cy="${f(R * b)}" r="${f(R * z * .35)}" fill="#fff"/>`).join("")}<circle r="${f(R)}" fill="none" stroke="${INK}" stroke-width="3.4"/><circle r="${f(R)}" fill="none" stroke="${GOLD}" stroke-width="1.3"/>`)}`; }},
    // Pharaoh: gold-rimmed lenses with Horus wings sweeping out at the sides
    {id: "set-horusshades", name: "Horus Shades", def: "#1F6F8B", art: g => {
      const R = g.R * .98, wing = `<path d="M${f(R * .8)} ${f(-R * .6)}Q${f(R * 1.8)} ${f(-R * 1.3)} ${f(R * 2.2)} ${f(-R * 1.5)}Q${f(R * 2)} ${f(-R * .8)} ${f(R * 1.6)} ${f(-R * .5)}Q${f(R * 1.9)} ${f(-R * .3)} ${f(R * 1.9)} ${f(-R * .1)}Q${f(R * 1.5)} ${f(-R * .1)} ${f(R * 1)} ${f(R * .1)}Z" fill="${GOLD}" ${OUT(1.1)}/><path d="M${f(R * 1.1)} ${f(-R * .55)}L${f(R * 1.9)} ${f(-R * 1.15)}M${f(R * 1.1)} ${f(-R * .3)}L${f(R * 1.7)} ${f(-R * .5)}" stroke="${GOLD_D}" stroke-width=".7"/>`;
      return `${bridge(g, 2.4, 1.4, GOLD)}${pair(g, () => `${Math.min(3, g.ext) > 1.5 ? wing : ""}<circle r="${f(R)}" ${WF} stroke="${INK}" stroke-width="3.6"/><circle r="${f(R)}" fill="none" stroke="${GOLD}" stroke-width="1.5"/>${shine(R)}`)}`; }},
    // Kitsune: round red-lacquer frames with gold hinges
    {id: "set-lacquerframes", name: "Lacquer Frames", def: "#C21837", art: g => {
      const R = g.R * 1.02;
      return `${bridge(g, 3, 1.6, WS("#C21837"))}${temples(g, 1.6, WS("#C21837"))}${pair(g, () => `<circle r="${f(R)}" fill="#FFF6E8" fill-opacity=".2" stroke="${INK}" stroke-width="4.4"/><circle r="${f(R)}" fill="none" ${WS("#C21837")} stroke-width="2.4"/>${shine(R)}<circle cx="${f(R * .98)}" cy="${f(-R * .3)}" r=".9" fill="${GOLD}"/>`)}`; }},
    // Mariachi: round dark shades in silver, filigree on the corners
    {id: "set-filigree", name: "Plata Shades", def: "#2B2233", art: g => {
      const R = g.R;
      return `${bridge(g, 2.8, 1.3, SILVER)}${temples(g, 1.2, SILVER)}${pair(g, () => `<circle r="${f(R)}" ${WF} fill-opacity=".85" stroke="${INK}" stroke-width="3.6"/><circle r="${f(R)}" fill="none" stroke="${SILVER}" stroke-width="1.5"/><path d="M${f(R * .5)} ${f(-R * 1.05)}q${f(R * .5)} ${f(-R * .2)} ${f(R * .7)} ${f(R * .3)}q${f(-R * .3)} ${f(-R * .05)} ${f(-R * .2)} ${f(R * .3)}" fill="none" stroke="${SILVER}" stroke-width=".8" stroke-linecap="round"/><circle cx="${f(R * .72)}" cy="${f(-R * .74)}" r=".7" fill="${SILVER}"/>${shine(R)}`)}`; }},
    // Highland: small round wire spectacles in brass
    {id: "set-wirespecs", name: "Wire Spectacles", def: "#C9A227", art: g => {
      const R = g.R * .8;
      return `${line2(`M${f(g.lx + R)} ${g.y}Q${g.mx} ${f(g.y - 3)} ${f(g.rx - R)} ${g.y}`, .9, WS("#C9A227"))}${line2(`M${f(g.lx - R)} ${g.y}l-${f(Math.min(3.5, g.ext + .5))} -1M${f(g.rx + R)} ${g.y}l${f(Math.min(3.5, g.ext + .5))} -1`, .9, WS("#C9A227"))}${[g.lx, g.rx].map(x => `<circle cx="${x}" cy="${g.y}" r="${f(R)}" fill="#fff" fill-opacity=".2" stroke="${INK}" stroke-width="2.6"/><circle cx="${x}" cy="${g.y}" r="${f(R)}" fill="none" ${WS("#C9A227")} stroke-width="1.1"/><g transform="translate(${x} ${g.y})">${shine(R)}</g>`).join("")}`; }},
    // Rajput: gold filigree frames with little emerald drops
    {id: "set-jharokha", name: "Jharokha Specs", def: "#F5C542", art: g => {
      const R = g.R * 1.02, lens = r => `M${f(-r)} ${f(r * .15)}Q${f(-r)} ${f(-r * .9)} 0 ${f(-r)}Q${f(r)} ${f(-r * .9)} ${f(r)} ${f(r * .15)}Q${f(r)} ${f(r)} 0 ${f(r)}Q${f(-r)} ${f(r)} ${f(-r)} ${f(r * .15)}Z`;
      return `${bridge(g, 2.8, 1.4, WS("#F5C542"))}${temples(g, 1.3, WS("#F5C542"))}${pair(g, () => `<path d="${lens(R)}" fill="#FFF3D6" fill-opacity=".2" stroke="${INK}" stroke-width="3.8"/><path d="${lens(R)}" fill="none" ${WS("#F5C542")} stroke-width="1.8"/><path d="M${f(-R * .6)} ${f(-R * .95)}Q0 ${f(-R * 1.35)} ${f(R * .6)} ${f(-R * .95)}" fill="none" ${WS("#F5C542")} stroke-width=".8"/><circle cx="0" cy="${f(-R * 1.18)}" r=".8" fill="#C21837"/>${shine(R)}<path d="M${f(R * .95)} ${f(R * .3)}V${f(R * .9)}" stroke="${GOLD_D}" stroke-width=".6"/>${gem(R * .95, R * 1.15, 1.2, "#1FA35C", .6)}`)}`; }},
    // Jade: round jade-tinted moon lenses on a gold chain with a red tassel
    {id: "set-moonlenses", name: "Moon Lenses", def: "#3FBF8F", art: g => {
      const R = g.R * .95, cx = g.rx + R + Math.min(3, g.ext);
      return `${line2(`M${f(cx)} ${f(g.y - R * .3)}Q${f(cx + 2)} ${f(g.y + R * 1.6)} ${f(cx - .4)} ${f(g.y + R * 2.4)}`, .8, GOLD)}<path d="M${f(cx - 1.2)} ${f(g.y + R * 2.4)}h2.4l.6 4h-3.6Z" fill="#C21837" ${OUT(.8)}/><circle cx="${f(cx)}" cy="${f(g.y + R * 2.4)}" r="1" fill="${GOLD}"/>
        ${bridge(g, 2.6, 1.2, GOLD)}${temples(g, 1.2, GOLD)}${pair(g, () => `<circle r="${f(R)}" ${WF} fill-opacity=".45" stroke="${INK}" stroke-width="3.4"/><circle r="${f(R)}" fill="none" stroke="${GOLD}" stroke-width="1.3"/>${shine(R)}`)}`; }},
    // Kente: bold square gold frames
    {id: "set-boldframes", name: "Bold Gold Frames", def: "#F5C542", art: g => {
      const hw = Math.min(g.R * 1.12, g.gap / 2 - .4), hh = g.R * .86, lens = rr(-hw, -hh, hw * 2, hh * 2, g.R * .25);
      return `${line2(`M${f(g.lx + hw)} ${f(g.y - hh * .4)}H${f(g.rx - hw)}`, 2, WS("#F5C542"))}${temples(g, 1.8, WS("#F5C542"))}${[g.lx, g.rx].map(x => `<path transform="translate(${x} ${g.y})" d="${lens}" fill="#3A2A1A" fill-opacity=".55" stroke="${INK}" stroke-width="5"/><path transform="translate(${x} ${g.y})" d="${lens}" fill="none" ${WS("#F5C542")} stroke-width="2.8"/><g transform="translate(${x} ${g.y})">${shine(g.R)}</g>`).join("")}`; }}
  ];

  /* ================= Neckwear ================= */
  const NECK = [
    // Nurse: a stethoscope round the neck, the earpieces down one side and the chest piece down the other
    {id: "set-stethoscope", name: "Stethoscope", def: "#2F4A7A", icon: [-8, .85],
      // on Mochi and the octopus (no neck, a low chin) it sits a little higher, so the ends hang clear of the hands and tentacles
      lift: {"plain-mochi": -3, "ocean-octopus": -3},
      // worn as it really is: the tube runs round the back of the neck (back, drawn behind the body), comes over each shoulder and
      // hangs down the front, with nothing across the throat. The left end is the silver headset (two metal ear tubes spreading wide
      // from the yoke, big black ear tips); the right end is the chest piece, drawn over chest items (over). Worn with a badge pinned
      // to the chest (clear, its box here), the badge is a little smaller (pinScale) and the chest piece hangs beside it or below it,
      // so neither covers the other
      pinScale: .85,
      back: hw => `${line2(`M${f(-hw - .4)} -3.4Q0 -9 ${f(hw + .4)} -3.4`, 1.9, WS("#2F4A7A"))}`,
      art: (hw, clear) => {
        const a = f(Math.min(hw * .52, 11)), e = f(hw + .4), T = WS("#2F4A7A"), B = stethBell(hw, clear);
        const ear = `${line2(`M${-e} -3.4Q${f(-a - 1.6)} -1.4 ${f(-a - .4)} 6.4`, 1.9, T)}<rect x="${f(-a - 1.4)}" y="6" width="2" height="2" rx=".5" fill="${SILVER_D}" ${OUT(.6)}/>
        ${line2(`M${f(-a - .4)} 7.6Q${f(-a - 4.6)} 9.6 ${f(-a - 5)} 14.4M${f(-a - .4)} 7.6Q${f(-a + 3.8)} 9.6 ${f(-a + 4.2)} 14.4`, 1.4, SILVER)}
        <ellipse cx="${f(-a - 5)}" cy="15.4" rx="1.6" ry="1.8" fill="#2B2233"/><ellipse cx="${f(-a + 4.2)}" cy="15.4" rx="1.6" ry="1.8" fill="#2B2233"/><circle cx="${f(-a - 5.4)}" cy="14.9" r=".45" fill="#fff" opacity=".6"/><circle cx="${f(-a + 3.8)}" cy="14.9" r=".45" fill="#fff" opacity=".6"/>`;
        return ear + line2(`M${e} -3.4Q${f(Math.max(B.x, +a) + 1.8)} 1 ${f(B.x)} ${f(B.y - 4)}`, 1.9, T); },
      over: (hw, clear) => { const B = stethBell(hw, clear);
        return `<rect x="${f(B.x - .7)}" y="${f(B.y - 4.4)}" width="1.4" height="1.6" rx=".4" fill="${SILVER_D}"/><circle cx="${f(B.x)}" cy="${f(B.y)}" r="3.4" fill="${SILVER}" ${OUT(1.5)}/><circle cx="${f(B.x)}" cy="${f(B.y)}" r="2.1" fill="#fff" ${OUT(.7)}/><path d="M${f(B.x - 1)} ${f(B.y - 1)}l.9 -.7" stroke="${SILVER_D}" stroke-width=".8" stroke-linecap="round"/>`; }},
    // CEO: a crisp shirt collar, a silk tie and a gold tie bar
    {id: "set-silktie", name: "Silk Power Tie", def: "#8E1F3A", pat: true, icon: [-12, .8], art: hw => {
      const c = f(Math.min(hw * .42, 9.5));
      return `<path d="M${-c} -4L-1 3.4L-3.4 8.4L${f(-c - 2.4)} 1.6Z" fill="#fff" ${OUT(1.8)}/><path d="M${c} -4L1 3.4L3.4 8.4L${f(c + 2.4)} 1.6Z" fill="#fff" ${OUT(1.8)}/>
        <path d="M-2.6 6.6L-4.8 21.4L0 26.6L4.8 21.4L2.6 6.6Z" ${WF} ${OUT(2)}/><path d="M-3.6 .8H3.6L2.6 6.8H-2.6Z" ${WF} ${OUT(2)}/><path d="M-3.4 .8H3.4L3 2.6H-3Z" fill="#fff" opacity=".2"/>
        <path d="M-4.2 12.6l8 -3M-4.6 17.6l9 -3.4M-3.8 22.6l7.6 -2.8" stroke="#fff" stroke-opacity=".22" stroke-width="1.8" stroke-linecap="round"/><path d="M-6.4 14.4H6.4" stroke="${INK}" stroke-width="3" stroke-linecap="round"/><path d="M-6.4 14.4H6.4" stroke="${GOLD}" stroke-width="1.4" stroke-linecap="round"/>`; }},
    // Aviator: a white silk scarf, one long tail streaming out to the side
    {id: "set-silkscarf", name: "Silk Flight Scarf", def: "#FFFDF8", anim: true, icon: [-8, .85], art: hw => {
      const k = f(Math.min(hw * .4, 9));
      return `${band(hw, -4.6, 3, 2.6, 3, WF, 2.2)}<path d="M${f(-hw + 3)} -1Q0 4.4 ${f(hw - 3)} -1" fill="none" stroke="#D9D4CA" stroke-width="1.2" stroke-linecap="round"/>
        <g transform="translate(${k} 4)">${A("flutter", `<path d="M0 0Q8 2 16 -1Q22 -3 28 1Q23 3 22 6Q16 4 9 6.4Q4 7 0 4Z" ${WF} ${OUT(2)}/><path d="M4 3Q12 3 20 1" fill="none" stroke="#D9D4CA" stroke-width="1" stroke-linecap="round"/><path d="M22.4 5.6l1.6 2M25 3.4l2 1.6" stroke="#D9D4CA" stroke-width=".9" stroke-linecap="round"/>`, "transform-origin:0% 50%;animation-duration:1.1s")}</g>
        <path d="M${f(k - 4)} 1Q${k} -1 ${f(k + 4)} 1Q${f(k + 4.6)} 6 ${k} 7Q${f(k - 4.6)} 6 ${f(k - 4)} 1Z" ${WF} ${OUT(1.8)}/>`; }},
    // Fire: the turnout coat's collar, tan with yellow and silver reflective stripes
    {id: "set-turnout", name: "Turnout Collar", def: "#C9A66B", art: hw => `${band(hw, -4.4, 3.2, 4, 3.4, WF, 2.4)}<path d="${arcP(hw, -.2, 3.3, .92)}" fill="none" stroke="#FFD32A" stroke-width="2.6"/><path d="${arcP(hw, -.2, 3.3, .92)}" fill="none" stroke="#E8EEF5" stroke-width=".9"/><path d="M-2.4 6.6L0 2L2.4 6.6" fill="none" stroke="${INK}" stroke-opacity=".35" stroke-width="1.2"/>${[-1, 1].map(s => `<rect x="${f(s * 7 - 1.6)}" y="${ny(hw, 4.4, 3.4, s * 7)}" width="3.2" height="4.4" rx="1" fill="#2B2233" ${OUT(1)}/>`).join("")}`},
    // Scientist: the notched lapels of a white lab coat, a pen and a pencil in the pocket
    {id: "set-labcoat", name: "Lab Coat Collar", def: "#FFFFFF", icon: [-10, .85], art: hw => {
      const c = f(Math.max(10, hw * .9));
      return `<path d="M${-c} -3Q${f(-c * .5)} 1 -2.4 3L0 20L-5 11L${f(-c * .55)} 10L${f(-c * .7)} 5.4Z" ${WF} ${OUT(2)}/><path d="M${c} -3Q${f(c * .5)} 1 2.4 3L0 20L5 11L${f(c * .55)} 10L${f(c * .7)} 5.4Z" ${WF} ${OUT(2)}/>
        <path d="M-2.4 3L0 20L2.4 3Q0 5 -2.4 3Z" fill="#9AD8FF" ${OUT(1.2)}/><path d="M${f(-c * .55)} 10L-5 11" stroke="#D6DCE6" stroke-width="1"/><path d="M${f(c * .55)} 10L5 11" stroke="#D6DCE6" stroke-width="1"/>
        <path d="M${f(c * .52)} 13.4V7.6" stroke="${INK}" stroke-width="2.6" stroke-linecap="round"/><path d="M${f(c * .52)} 13.4V7.6" stroke="#5A95FF" stroke-width="1.2" stroke-linecap="round"/><path d="M${f(c * .52 + 2)} 13.4V8.6" stroke="${INK}" stroke-width="2.6" stroke-linecap="round"/><path d="M${f(c * .52 + 2)} 13.4V8.6" stroke="#FFC93C" stroke-width="1.2" stroke-linecap="round"/>`; }},
    // Detective: an Inverness capelet in plaid over the shoulders
    {id: "set-inverness", name: "Inverness Capelet", reach: 4.9, def: "#9A7B55", icon: [-6, .8], art: hw => {
      // it reaches a little past the shoulders and drops about half the body's width, so it never swallows a short body
      const b = f(hw + 3.4), L = f(Math.max(9, Math.min(13, hw * .5))), d = `M${f(-hw)} -4Q0 3 ${f(hw)} -4Q${f(b + 1.4)} 1 ${b} ${f(L - 3)}Q${f(b - .4)} ${L} ${f(b - 3.4)} ${f(L + .4)}Q${f(b * .5)} ${f(L + 3.4)} 0 ${f(L + 3)}Q${f(-b * .5)} ${f(L + 3.4)} ${f(-b + 3.4)} ${f(L + .4)}Q${f(-b + .4)} ${L} ${-b} ${f(L - 3)}Q${f(-b - 1.4)} 1 ${f(-hw)} -4Z`;
      return `${tartan("cpsInv", d, "var(--cp-wear,#9A7B55)", "#5A3B22", "#EADBB9", 7, [-b - 2, -5, +b + 2, +L + 4])}<path d="${d}" fill="none" ${OUT(2.4)}/><path d="M${f(-hw * .55)} 3Q${f(-hw * .7)} ${f(L * .6)} ${f(-b * .62)} ${f(L + 1.6)}M${f(hw * .55)} 3Q${f(hw * .7)} ${f(L * .6)} ${f(b * .62)} ${f(L + 1.6)}" fill="none" stroke="${INK}" stroke-opacity=".22" stroke-width="1.2" stroke-linecap="round"/>
        <path d="M${f(-hw)} -4Q0 3 ${f(hw)} -4Q${f(hw + 1)} 0 ${f(hw - 1)} 1.6Q${f(hw * .4)} 4 2 5.6L0 4.6L-2 5.6Q${f(-hw * .4)} 4 ${f(-hw + 1)} 1.6Q${f(-hw - 1)} 0 ${f(-hw)} -4Z" fill="#6B4A2F" ${OUT(1.8)}/><path d="M${f(-hw + 3)} -1.4Q0 3.6 ${f(hw - 3)} -1.4" fill="none" stroke="#fff" stroke-opacity=".22" stroke-width="1" stroke-linecap="round"/>
        <circle cx="0" cy="7.4" r="1.4" fill="${BRASS}" ${OUT(.9)}/><circle cx="0" cy="${f(Math.min(11.6, L))}" r="1.2" fill="${BRASS}" ${OUT(.8)}/>`; }},
    // Judge: white court bands under a black robe collar
    {id: "set-courtbands", name: "Court Bands", def: "#1E1B26", icon: [-10, .85], art: hw => `${band(hw, -4, 3, 1.6, 3, WF, 2.2)}<path d="M-3.6 3.4H-.3V16Q-2 16.8 -3.6 16Z" fill="#fff" ${OUT(1.4)}/><path d="M.3 3.4H3.6V16Q2 16.8 .3 16Z" fill="#fff" ${OUT(1.4)}/><path d="M-1.9 5.6V14.4M1.9 5.6V14.4" stroke="#E2E8F0" stroke-width=".8"/><path d="M-4.4 2.6H4.4V4.6H-4.4Z" fill="#fff" ${OUT(1.2)}/>`},
    // Astronaut: the suit's metal neck ring, blue anodised, with latches
    {id: "set-suitring", name: "Suit Neck Ring", def: "#5A95FF", icon: [-8, .85], art: hw => `${band(hw, -4.6, 3.2, 3.4, 3.4, `fill="${SILVER}"`, 2.4)}<path d="${arcP(hw, -.6, 3.3, .96)}" fill="none" ${WS("#5A95FF")} stroke-width="2.6"/>${along(hw, 2.4, 3.4, 5, .8).map(([x, y]) => `<circle cx="${x}" cy="${y}" r=".8" fill="${SILVER_D}"/>`).join("")}${[-1, 1].map(s => `<rect x="${f(s * hw * .62 - 2)}" y="${f(ny(hw, -3, 3.3, s * hw * .62) - 1)}" width="4" height="5.4" rx="1" fill="#E5484D" ${OUT(1)}/>`).join("")}<path d="M${f(-hw + 3)} -2.6Q0 3 ${f(hw - 3)} -2.6" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="1" stroke-linecap="round"/>`},
    // Vampire: a towering cape collar, black outside and crimson inside, a ruby clasp
    {id: "set-vampcollar", name: "Count's Collar", reach: 8.4, def: "#C21837", icon: [-2, .7], art: hw => {
      const t = f(hw + 7), side = s => `<path d="M${f(s * hw * .4)} 1Q${f(s * (hw + 2))} -2 ${f(s * t)} -20Q${f(s * (hw + 9))} -10 ${f(s * (hw + 6))} 2Q${f(s * hw * .8)} 4 ${f(s * hw * .4)} 1Z" fill="#1E1B26" ${OUT(2)}/><path d="M${f(s * hw * .5)} 0Q${f(s * (hw + 1))} -2 ${f(s * (t - 1.4))} -17Q${f(s * (hw + 5.6))} -8 ${f(s * (hw + 4))} 1Z" ${WF}/>`;
      return `${side(-1)}${side(1)}<path d="M${f(-hw)} -4Q0 3 ${f(hw)} -4V0Q0 7 ${f(-hw)} 0Z" fill="#1E1B26" ${OUT(2)}/>${line2("M-6 3Q0 6 6 3", 1, GOLD)}<path d="M0 1.6L2.8 4.6L0 7.8L-2.8 4.6Z" fill="${GOLD}" ${OUT(1.1)}/>${gem(0, 4.6, 1.9, "#C21837", .7)}`; }},
    // Elf: a green ranger's cloak collar, hood folds behind, a gold leaf clasp
    {id: "set-rangercloak", name: "Ranger's Cloak", reach: 3.9, def: "#2F7A44", icon: [-6, .8], lift: {"japan-musu": 8, "france-coco": 4, "cafe-latte": 1}, art: hw => {
      const b = f(hw + 4);
      return `<path d="M${f(-hw - 2)} -3Q${-b} -12 ${f(-hw * .4)} -9Q0 -7 ${f(hw * .4)} -9Q${b} -12 ${f(hw + 2)} -3Z" ${WF} ${OUT(2)}/><path d="M${f(-hw - 2)} -3Q${-b} -12 ${f(-hw * .4)} -9Q0 -7 ${f(hw * .4)} -9Q${b} -12 ${f(hw + 2)} -3Z" fill="${INK}" opacity=".22"/>
        <path d="M${f(-hw)} -4Q0 3 ${f(hw)} -4L${b} 10Q0 15 ${-b} 10Z" ${WF} ${OUT(2.2)}/><path d="M${f(-hw * .5)} 2Q${f(-hw * .6)} 6 ${f(-hw * .7)} 11M${f(hw * .5)} 2Q${f(hw * .6)} 6 ${f(hw * .7)} 11" fill="none" stroke="${INK}" stroke-opacity=".2" stroke-width="1.2"/>
        <path d="M0 0Q4.6 3.6 0 9Q-4.6 3.6 0 0Z" fill="${GOLD}" ${OUT(1.2)}/><path d="M0 1.6V8M0 4L1.8 2.8M0 6L-1.8 4.8" stroke="${GOLD_D}" stroke-width=".7" stroke-linecap="round"/>`; }},
    // Frost: a fluffy snow-white stole with an icy clasp
    {id: "set-snowstole", name: "Snow Fox Stole", reach: 5.5, def: "#FFFFFF", icon: [-8, .85], lift: {"japan-musu": 1.5}, art: hw => {
      const pts = along(hw, -1, 3.6, Math.max(7, Math.round(hw / 2.8)), .98);
      return `${pts.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4.6" fill="${INK}" stroke="${INK}" stroke-width="3.2"/>`).join("")}${pts.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4.6" ${WF}/>`).join("")}${pts.map(([x, y], i) => `<path d="M${f(x - 2)} ${f(y - 1)}q1 -1.4 2.6 -1" fill="none" stroke="#D6EAF7" stroke-width=".9" stroke-linecap="round"/>${i % 3 === 1 ? `<path d="M${x} ${f(y + 1.6)}v1.6" stroke="#9AB8D0" stroke-width=".9" stroke-linecap="round"/>` : ""}`).join("")}
        <path d="M0 2.4L3.4 6.6L0 10.8L-3.4 6.6Z" fill="#9BE3FF" ${OUT(1.3)}/><path d="M0 4V9.4M-1.8 6.6H1.8" stroke="#fff" stroke-width=".7" stroke-linecap="round"/>`; }},
    // Steampunk: a cream ruffled cravat with a gear pin
    {id: "set-cravat", name: "Ruffled Cravat", def: "#F4E9D4", icon: [-10, .85], art: hw => `${band(hw, -3.6, 2.6, 1.4, 2.8, WF, 2)}${[0, 1, 2].map(i => `<path d="M${-5 + i * .6} ${3 + i * 4}Q0 ${1 + i * 4} ${5 - i * .6} ${3 + i * 4}Q${6 - i * .6} ${6.6 + i * 4} 0 ${8 + i * 4}Q${-6 + i * .6} ${6.6 + i * 4} ${-5 + i * .6} ${3 + i * 4}Z" ${WF} ${OUT(1.6)}/><path d="M${-3 + i * .6} ${5.4 + i * 4}Q0 ${7 + i * 4} ${3 - i * .6} ${5.4 + i * 4}" fill="none" stroke="#D6C7A6" stroke-width=".8"/>`).join("")}<g transform="translate(0 5)">${gear(2.8, 6, BRASS, .34)}</g>`},
    // Cyber: a black tech collar with LEDs that pulse along it
    {id: "set-ledcollar", name: "Pulse LED Collar", def: "#3CF2FF", anim: true, icon: [-8, .85], art: hw => {
      const pts = along(hw, -.6, 3.2, Math.max(5, Math.round(hw / 3.6)), .8);
      return `${band(hw, -4, 3.2, 2.6, 3.2, `fill="#1E1B26"`, 2.2)}<path d="${arcP(hw, -2.6, 3.2, .94)}" fill="none" stroke="#FF3CAC" stroke-width=".7" opacity=".9"/>${pts.map(([x, y], i) => `<rect x="${f(x - 1.4)}" y="${f(y - .8)}" width="2.8" height="1.6" rx=".8" ${WF}/>${A("glow", `<rect x="${f(x - 2.4)}" y="${f(y - 1.6)}" width="4.8" height="3.2" rx="1.6" ${WF} opacity=".7"/>`, `animation-delay:${f(-i * .25)}s;animation-duration:1.6s`)}`).join("")}`; }},
    // Pirate: a white lace jabot in cascading ruffles
    {id: "set-ruffles", name: "Lace Jabot", def: "#FFFDF8", icon: [-10, .85], art: hw => {
      const tier = (y, w) => `<path d="M${-w} ${y}Q${-w * .5} ${y - 2} 0 ${y - 1}Q${w * .5} ${y - 2} ${w} ${y}Q${w * 1.1} ${y + 3} ${w * .6} ${y + 4.4}Q${w * .3} ${y + 3.4} 0 ${y + 4.6}Q${-w * .3} ${y + 3.4} ${-w * .6} ${y + 4.4}Q${-w * 1.1} ${y + 3} ${-w} ${y}Z" ${WF} ${OUT(1.5)}/><path d="M${-w * .8} ${y + 2.6}Q0 ${y + 4.4} ${w * .8} ${y + 2.6}" fill="none" stroke="#B9B0A0" stroke-width=".8" stroke-dasharray=".8 .9"/>`;
      return `${band(hw, -3.6, 2.6, 1.2, 2.8, `fill="#7A1F2B"`, 2)}${tier(2.4, 5)}${tier(6.4, 6.6)}${tier(10.8, 7.8)}${tier(15.2, 6)}<circle cx="0" cy="2.4" r="2" fill="${GOLD}" ${OUT(1)}/><circle cx="0" cy="2.4" r="1" fill="#C21837"/>`; }},
    // Oracle: a midnight shawl with gold constellations stitched across it
    {id: "set-starshawl", name: "Constellation Shawl", def: "#2A1F5C", anim: true, icon: [-8, .85], art: hw => {
      const b = f(hw + 3.6), d = `M${f(-hw)} -4.6Q0 2.6 ${f(hw)} -4.6Q${f(b + 1)} 2 ${f(hw * .7)} 9Q0 15 ${f(-hw * .7)} 9Q${f(-b - 1)} 2 ${f(-hw)} -4.6Z`;
      const S = [[-.7, 3.4], [-.45, 6.6], [-.18, 4.8], [.12, 9.4], [.4, 5.6], [.68, 3]];
      return `<clipPath id="cpsShawl"><path d="${d}"/></clipPath><path d="${d}" ${WF} ${OUT(2.2)}/><g clip-path="url(#cpsShawl)"><path d="${S.map(([x, y], i) => (i ? "L" : "M") + f(x * hw) + " " + y).join("")}" fill="none" stroke="${GOLD}" stroke-width=".6" stroke-opacity=".8"/>${S.map(([x, y], i) => i % 2 ? `<circle cx="${f(x * hw)}" cy="${y}" r=".9" fill="#FFF3B0"/>` : A("glow", spark(x * hw, y, 1.8, "#FFF3B0"), `animation-delay:${-i * .5}s`)).join("")}</g>
        <path d="M${f(-hw * .7)} 9Q0 15 ${f(hw * .7)} 9" fill="none" stroke="${GOLD}" stroke-width="1" stroke-dasharray=".4 2.2" stroke-linecap="round"/>`; }},
    // Pharaoh: the broad usekh collar in rings of lapis, gold, carnelian and turquoise, teardrops round the edge
    {id: "set-usekh", name: "Usekh Collar", reach: 3.5, def: "#2E5AAC", icon: [-6, .8], art: hw => {
      const w = f(hw + 1.6), rings = [[-4, "#F5C542"], [-.6, "var(--cp-wear,#2E5AAC)"], [2.8, "#F5C542"], [6.2, "#C8452E"], [9.4, "#2FB5C9"]];
      const outer = `M${-w} -4Q0 4 ${w} -4Q${f(w + 4)} 6 ${f(w * .72)} 13Q0 22 ${f(-w * .72)} 13Q${f(-w - 4)} 6 ${-w} -4Z`;
      const drops = along(hw * .78, 14, 6, Math.max(7, Math.round(hw / 3)), .95).map(([x, y]) => `<path d="M${f(x - 1.3)} ${f(y - .6)}Q${x} ${f(y - 1.6)} ${f(x + 1.3)} ${f(y - .6)}Q${f(x + 1.3)} ${f(y + 2.2)} ${x} ${f(y + 3)}Q${f(x - 1.3)} ${f(y + 2.2)} ${f(x - 1.3)} ${f(y - .6)}Z" fill="${GOLD}" ${OUT(.8)}/>`).join("");
      return `<clipPath id="cpsUse"><path d="${outer}"/></clipPath>${drops}<path d="${outer}" fill="${GOLD}"/><g clip-path="url(#cpsUse)">${rings.map(([y, c]) => `<path d="M${f(-w - 6)} ${y}Q0 ${f(y + 12)} ${f(w + 6)} ${y}" fill="none" stroke="${c.indexOf("var") === 0 ? "#2E5AAC" : c}" ${c.indexOf("var") === 0 ? `style="stroke:${c}"` : ""} stroke-width="3"/><path d="M${f(-w - 6)} ${f(y + 1.6)}Q0 ${f(y + 13.6)} ${f(w + 6)} ${f(y + 1.6)}" fill="none" stroke="${INK}" stroke-opacity=".25" stroke-width=".5"/>`).join("")}</g><path d="${outer}" fill="none" ${OUT(2.2)}/>`; }},
    // Kitsune: an omamori charm and a bell on a red cord, a tassel underneath
    {id: "set-omamori", name: "Omamori & Bell", def: "#C21837", anim: true, icon: [-12, .85], art: hw => `${line2(arcP(hw, -1.6, 5, .84), 1.2, WS("#C21837"))}<g transform="translate(0 ${ny(hw, -1.6, 5, 0)})">${A("swing", `<path d="M0 0V3" stroke="${INK}" stroke-width="1"/><path d="M-4 3.4Q0 1.8 4 3.4V14Q0 16 -4 14Z" ${WF} ${OUT(1.6)}/><path d="M-4 5.4Q0 4 4 5.4" fill="none" stroke="${GOLD}" stroke-width=".9"/><path d="M-1.6 8.4H1.6M-1.6 10.4H1.6M0 7.4V12" stroke="${GOLD}" stroke-width=".7"/><path d="M-1 14.6L-1.6 19M0 14.8V19.4M1 14.6L1.6 19" stroke="#E5484D" stroke-width=".9" stroke-linecap="round"/><circle cx="5.6" cy="5" r="2.4" fill="${GOLD}" ${OUT(1.1)}/><path d="M4.4 5.6H6.8" stroke="${GOLD_D}" stroke-width=".7"/>`, "animation-duration:1.6s")}</g>`},
    // Mariachi: the big flowing moño, a wide soft bow with long tails
    {id: "set-mono", name: "Mariachi Moño", def: "#C21837", pat: true, icon: [-10, .85], art: () =>
      `<path d="M-2 2Q-9 6 -8 15Q-6 13 -4.6 15.6Q-3.6 9 -1 4Z" ${WF} ${OUT(1.6)}/><path d="M2 2Q9 6 8 15Q6 13 4.6 15.6Q3.6 9 1 4Z" ${WF} ${OUT(1.6)}/>
      <path d="M-2 1Q-9 -6.6 -15 -3Q-17.4 2 -14.4 6Q-8 7 -2 4Z" ${WF} ${OUT(2)}/><path d="M2 1Q9 -6.6 15 -3Q17.4 2 14.4 6Q8 7 2 4Z" ${WF} ${OUT(2)}/><path d="M-4 2Q-9 -2 -13 -1M4 2Q9 -2 13 -1" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="1.2" stroke-linecap="round"/><path d="M-4 3Q-9 4.4 -13 4M4 3Q9 4.4 13 4" fill="none" stroke="${INK}" stroke-opacity=".2" stroke-width="1"/>
      <rect x="-3.2" y="-.6" width="6.4" height="5.4" rx="2" ${WF} ${OUT(1.8)}/><path d="M-1.6 .6V3.6M1.6 .6V3.6" stroke="${INK}" stroke-opacity=".2" stroke-width=".9"/>`},
    // Highland: a tartan scarf with fringed ends
    {id: "set-tartanscarf", name: "Tartan Scarf", def: "#C21837", icon: [-8, .85], art: hw => {
      const e = f(hw + 4), B = `M${-hw} -5Q0 2 ${hw} -5Q${e} 0 ${hw} 5.5Q0 12 ${-hw} 5.5Q${-e} 0 ${-hw} -5Z`, k = f(Math.min(hw * .45 - 9.5, 8)), T = `M${f(+k + 6)} 4L${f(+k + 8.6)} 20L${f(+k + 17.4)} 18.6L${f(+k + 13)} 3Z`;
      return `${tartan("cpsTar", B + T, "var(--cp-wear,#C21837)", "#1E2A5A", "#FFD35A", 6, [-hw - 5, -6, +hw + 20, 21])}<path d="${B}" fill="none" ${OUT(2.4)}/><path d="${T}" fill="none" ${OUT(2.4)}/>${[0, 1, 2, 3, 4].map(i => `<path d="M${f(+k + 8.8 + i * 2.1)} ${f(20 - i * .3)}l-.1 2.4" stroke="${INK}" stroke-width="2.4" stroke-linecap="round"/><path d="M${f(+k + 8.8 + i * 2.1)} ${f(20 - i * .3)}l-.1 2.4" stroke="var(--cp-wear,#C21837)" style="stroke:var(--cp-wear,#C21837)" stroke-width="1" stroke-linecap="round"/>`).join("")}`; }},
    // Rajput: a layered haar, a strand of pearls over a kundan collar with an emerald pendant
    {id: "set-haar", name: "Layered Haar", def: "#F5C542", icon: [-8, .85], art: hw => {
      const n = Math.max(9, Math.round(hw / 2.2));
      const kund = along(hw, -1.4, 4, Math.max(6, Math.round(hw / 3.4)), .82);
      return `${line2(arcP(hw, -1.4, 4, .86), 1.8, WS("#F5C542"))}${kund.map(([x, y], i) => `<path d="M${f(x - 2)} ${y}L${x} ${f(y - 1.6)}L${f(x + 2)} ${y}L${x} ${f(y + 2.4)}Z" ${WF} ${OUT(.9)}/><circle cx="${x}" cy="${f(y + .2)}" r=".9" fill="${i % 2 ? "#C21837" : "#1FA35C"}"/>`).join("")}
        ${along(hw, 3, 9, n, .76).map(([x, y]) => pearl(x, y, 1.3)).join("")}<path d="M0 10.4L4 14.4L0 21.6L-4 14.4Z" ${WF} ${OUT(1.4)}/>${gem(0, 15.2, 2.8, "#1FA35C", 1)}${pearl(0, 23.4, 1.5)}`; }},
    // Jade: a red cord, a carved jade bi disc and a Chinese knot tassel
    {id: "set-jadebi", name: "Jade Bi Pendant", def: "#3FBF8F", anim: true, icon: [-12, .85], art: hw => `${line2(arcP(hw, -1.6, 5.4, .82), 1, "#C21837")}<g transform="translate(0 ${ny(hw, -1.6, 5.4, 0)})">${A("swing", `<path d="M0 0V2.6" stroke="#C21837" stroke-width="1.2"/><path d="M0 2.4L2.2 4.6L0 6.8L-2.2 4.6Z" fill="#C21837" ${OUT(.9)}/><circle cx="0" cy="12" r="5.4" ${WF} ${OUT(1.6)}/><circle cx="0" cy="12" r="1.8" fill="#FFFDF8" ${OUT(1)}/><path d="M-3.4 9.6Q0 7.6 3.4 9.6M-3.4 14.4Q0 16.4 3.4 14.4" fill="none" stroke="#1E8A64" stroke-width=".7"/><path d="M-2.4 9.4q1 -.8 2.2 -.8" stroke="#fff" stroke-opacity=".8" stroke-width=".8" stroke-linecap="round"/><path d="M0 17.4V19M-1.2 19L-1.6 24M0 19V24.4M1.2 19L1.6 24" stroke="#C21837" stroke-width="1" stroke-linecap="round"/>`, "animation-duration:1.8s")}</g>`},
    // Kente: a kente stole round the neck, both ends hanging down the front
    {id: "set-kentestole", name: "Kente Stole", def: "#F2B705", icon: [-8, .8], art: hw => {
      const a = f(Math.min(hw * .55, 11)), d = `M${-hw} -4.6Q0 2 ${hw} -4.6Q${f(hw + 3)} 0 ${f(hw - 1)} 4Q0 9 ${f(-hw + 1)} 4Q${f(-hw - 3)} 0 ${-hw} -4.6Z`;
      const strip = (x0, y0) => `M${x0} ${y0}h6.4l.4 16h-7.2Z`, L = strip(f(-a - 3.4), 2), R = strip(f(a - 3), 2);
      const cols = ["var(--cp-wear,#F2B705)", "#1E8A4C", "#D93A2F", "#1E1B26"];
      let blocks = ""; for (let y = -8; y < 22; y += 3.4) for (let x = -hw - 6; x < hw + 6; x += 3.4) { const i = Math.abs(Math.round(x / 3.4) + Math.round(y / 3.4)) % 4; blocks += `<rect x="${f(x)}" y="${f(y)}" width="3.4" height="3.4" fill="${cols[i].indexOf("var") === 0 ? "#F2B705" : cols[i]}" ${cols[i].indexOf("var") === 0 ? `style="fill:${cols[i]}"` : ""}/>`; }
      return `<clipPath id="cpsKen"><path d="${d}"/><path d="${L}"/><path d="${R}"/></clipPath><g clip-path="url(#cpsKen)">${blocks}</g><path d="${L}" fill="none" ${OUT(2)}/><path d="${R}" fill="none" ${OUT(2)}/><path d="${d}" fill="none" ${OUT(2.2)}/>${[f(-a - .2), f(a + .2)].map(x => `<path d="M${f(x - 3)} 18.6v1.8M${f(x - 1)} 18.6v2M${f(x + 1)} 18.6v2M${f(x + 3)} 18.6v1.8" stroke="#F2B705" stroke-width="1" stroke-linecap="round"/>`).join("")}`; }}
  ];

  /* ================= Chest ================= */
  const CHEST = [
    // Nurse: an ID badge with a live heartbeat line
    {id: "set-ecgbadge", name: "Heartbeat ID Badge", at: "pin", def: "#3FB8AF", anim: true, box: [-8.4, -11.8, 8.4, 9.8], art: () =>
      `<rect x="-7.6" y="-9" width="15.2" height="18" rx="2.2" fill="#fff" ${OUT(1.6)}/><path d="M-7.6 -6.8Q-7.6 -9 -5.4 -9H5.4Q7.6 -9 7.6 -6.8V-4.4H-7.6Z" ${WF}/><circle cx="0" cy="-10.2" r="1.4" fill="${SILVER}" ${OUT(.8)}/><rect x="-5" y="-2.4" width="10" height="7" rx="1" fill="#16302E"/>
      ${A("ecg", `<path d="M-4.6 1.4H-2L-1 -1.4L.4 3.6L1.4 .2L2.2 1.4H4.6" fill="none" stroke="#5CFFB0" stroke-width="1" stroke-linecap="round" stroke-linejoin="round"/>`)}<path d="M-5 6.6H1.6" stroke="#B9B2C4" stroke-width="1" stroke-linecap="round"/>${heart(4.4, 6.4, 1.3, `fill="#FF6B8A"`)}`},
    // CEO: a silk pocket square in three peaks
    {id: "set-pocketsquare", name: "Pocket Square", at: "pin", def: "#F5C542", art: () =>
      `<g transform="scale(1.35)"><path d="M-7 -1L-5.6 -7L-3 -2.4L-.6 -8.6L1.8 -2.6L4.8 -7.2L6.4 -1Z" ${WF} ${OUT(1.5)}/><path d="M-4.8 -4.6L-3.4 -2.6M-.6 -6.4V-2.4M4.2 -5L3.2 -2.6" stroke="#fff" stroke-opacity=".55" stroke-width=".8" stroke-linecap="round"/><path d="M-8.4 -1.6H8.4V1.6H-8.4Z" fill="#3D3A48" ${OUT(1.4)}/><path d="M-7 0H7" stroke="#fff" stroke-opacity=".25" stroke-width=".6" stroke-dasharray="1 1"/></g>`},
    // Aviator: gold pilot's wings with a shield in the middle
    {id: "set-pilotwings", name: "Gold Pilot Wings", at: "mid", def: "#F5C542", art: () => {
      const wing = `<path d="M2.6 -1.6Q8 -4.4 15 -3.8Q13.4 -2.6 13.6 -1.6Q10.6 -1.6 10.6 -.6Q7.6 -.2 7.8 1Q5 1 2.6 2Z" ${WF} ${OUT(1.1)}/><path d="M4.6 -1.6H13M5 .2H10" stroke="${GOLD_D}" stroke-width=".6"/>`;
      return `${wing}<g transform="scale(-1 1)">${wing}</g><path d="M-3.2 -3.6H3.2V1Q3.2 4 0 5.6Q-3.2 4 -3.2 1Z" ${WF} ${OUT(1.2)}/><path d="M-1.6 -2H1.6V.8Q1.6 2.4 0 3.4Q-1.6 2.4 -1.6 .8Z" fill="#2E5AAC"/>${star(0, -.4, 1.3, "#fff")}`; }},
    // Fire: a gold Maltese cross badge, red centre
    {id: "set-firecross", name: "Maltese Cross", at: "pin", def: "#F5C542", art: () => {
      const arm = a => `<path d="M0 -1.6L-4 -8.6Q0 -6.6 4 -8.6Z" transform="rotate(${a})" ${WF} ${OUT(1.2)}/>`;
      return `${[0, 90, 180, 270].map(arm).join("")}<circle r="3.8" fill="#D93A2F" ${OUT(1.2)}/><path d="M-1.6 1.6L0 -2L1.6 1.6Z" fill="${GOLD}"/><path d="M-3.4 -6.6l1.4 -.6" stroke="#fff" stroke-width=".8" stroke-linecap="round"/>`; }},
    // Scientist: an Erlenmeyer flask pin, green and bubbling
    {id: "set-flaskpin", name: "Bubbling Flask Pin", at: "pin", def: "#5CFF8F", anim: true, art: () =>
      `<clipPath id="cpsFlk"><path d="M-2 -8H2V-3L6.6 5.4Q7.4 8 4.6 8H-4.6Q-7.4 8 -6.6 5.4L-2 -3Z"/></clipPath><path d="M-2 -8H2V-3L6.6 5.4Q7.4 8 4.6 8H-4.6Q-7.4 8 -6.6 5.4L-2 -3Z" fill="#EEF7FF" fill-opacity=".85"/><g clip-path="url(#cpsFlk)"><path d="M-9 1.6Q0 .4 9 1.6V10H-9Z" ${WF}/>${[-2.4, 1, 3.4].map((x, i) => `<g transform="translate(${x} 6)">${A("rise", `<circle r="${.7 + i * .2}" fill="#fff" opacity=".9"/>`, `animation-delay:${-i * .5}s`)}</g>`).join("")}</g><path d="M-2 -8H2V-3L6.6 5.4Q7.4 8 4.6 8H-4.6Q-7.4 8 -6.6 5.4L-2 -3Z" fill="none" ${OUT(1.5)}/><path d="M-3 -8.4H3" stroke="${INK}" stroke-width="2.4" stroke-linecap="round"/><path d="M-1 -2.6L-4.4 3.6" stroke="#fff" stroke-opacity=".7" stroke-width=".9" stroke-linecap="round"/>`},
    // Detective: a magnifying glass pin
    {id: "set-magpin", name: "Magnifying Glass Pin", at: "pin", def: "#D4A04A", art: () =>
      `<g transform="rotate(-35)"><rect x="-1.4" y="4" width="2.8" height="7.6" rx="1.2" fill="#5A3B22" ${OUT(1.2)}/><circle cy="-2" r="5.6" fill="#DFF3FF" fill-opacity=".6" ${OUT(1.4)}/><circle cy="-2" r="5.6" fill="none" ${WS("#D4A04A")} stroke-width="1.6"/><path d="M-3 -4.4q1.4 -1.6 3.4 -1.4" fill="none" stroke="#fff" stroke-width="1" stroke-linecap="round"/></g>`},
    // Judge: scales of justice that sway
    {id: "set-scalespin", name: "Scales of Justice", at: "pin", def: "#F5C542", anim: true, art: () =>
      `<path d="M0 -8.6V6.6M-4 7.4H4" stroke="${INK}" stroke-width="2.6" stroke-linecap="round"/><path d="M0 -8.6V6.6M-4 7.4H4" ${WS("#F5C542")} stroke-width="1.2" stroke-linecap="round"/><circle cx="0" cy="-9" r="1.3" fill="${GOLD}" ${OUT(.8)}/>
      <g>${A("swing", `<path d="M-7 -6.4H7" stroke="${INK}" stroke-width="2.4" stroke-linecap="round"/><path d="M-7 -6.4H7" ${WS("#F5C542")} stroke-width="1" stroke-linecap="round"/><path d="M-7 -6.4L-9.4 -.6M-7 -6.4L-4.6 -.6M7 -6.4L4.6 -.6M7 -6.4L9.4 -.6" stroke="${GOLD_D}" stroke-width=".6"/><path d="M-10 -.6Q-7 2.6 -4 -.6Z" ${WF} ${OUT(1)}/><path d="M4 -.6Q7 2.6 10 -.6Z" ${WF} ${OUT(1)}/>`, "transform-origin:50% 0%;animation-duration:2.6s")}</g>`},
    // Astronaut: a round mission patch, a rocket among stars
    {id: "set-missionpatch", name: "Mission Patch", at: "pin", def: "#2E5AAC", art: () =>
      `<circle r="8.4" fill="${SILVER}" ${OUT(1.6)}/><circle r="6.8" ${WF}/><path d="M-6.8 2.6Q0 .4 6.8 2.6A6.8 6.8 0 0 1 -6.8 2.6Z" fill="#B9C0CC" opacity=".6"/>${star(-3.8, -3, 1, "#fff")}${star(4, -1.6, .8, "#fff")}<circle cx="3.4" cy="-4.4" r="1.6" fill="#FFD35A"/>
      <g transform="rotate(30)"><path d="M0 -5.4Q2 -3 1.6 2H-1.6Q-2 -3 0 -5.4Z" fill="#fff" ${OUT(.9)}/><path d="M-1.6 .4L-3 2.8H-1.4ZM1.6 .4L3 2.8H1.4Z" fill="#E5484D"/><path d="M-.9 2.2Q0 5 .9 2.2Z" fill="#FF9A3C"/><circle cy="-2" r=".7" fill="#5A95FF"/></g><circle r="8.4" fill="none" stroke="#E5484D" stroke-width=".8" stroke-dasharray="1.2 1.2"/>`},
    // Vampire: a ruby pendant in a silver claw setting
    {id: "set-rubypendant", name: "Ruby Pendant", at: "mid", def: "#C21837", anim: true, art: () =>
      `<path d="M0 -6.4L5.2 -1L0 7.4L-5.2 -1Z" fill="${SILVER}" ${OUT(1.4)}/><path d="M0 -4.6L3.6 -1L0 5.2L-3.6 -1Z" ${WF} ${OUT(.8)}/><path d="M-3.6 -1H3.6M0 -4.6L-1.6 -1L0 5.2L1.6 -1Z" fill="none" stroke="#fff" stroke-opacity=".3" stroke-width=".5"/>${A("gemglint", spark(-1, -2, 2), "animation-delay:-3s")}<circle cx="0" cy="-7.6" r="1.4" fill="none" stroke="${SILVER_D}" stroke-width="1"/>`},
    // Frost: a crystal snowflake brooch
    {id: "set-snowbrooch", name: "Snowflake Brooch", at: "pin", def: "#9BE3FF", anim: true, art: () => {
      const arm = a => `<g transform="rotate(${a})"><path d="M0 0V-8.4M0 -5L-2.4 -7.2M0 -5L2.4 -7.2M0 -2.6L-1.6 -4M0 -2.6L1.6 -4" stroke="${INK}" stroke-width="2.8" stroke-linecap="round"/><path d="M0 0V-8.4M0 -5L-2.4 -7.2M0 -5L2.4 -7.2M0 -2.6L-1.6 -4M0 -2.6L1.6 -4" ${WS("#9BE3FF")} stroke-width="1.3" stroke-linecap="round"/></g>`;
      return `${[0, 60, 120, 180, 240, 300].map(arm).join("")}<circle r="2.4" fill="#fff" ${OUT(1)}/>${A("gemglint", spark(-.6, -.6, 2.4), "animation-delay:-1.4s")}`; }},
    // Steampunk: a brass heart, a gear turning in its window
    {id: "set-clockheart", name: "Clockwork Heart", at: "mid", def: "#D4A04A", anim: true, art: () =>
      `${heart(0, 0, 8.4, `style="fill:var(--cp-wear,#D4A04A)"`, 1.6)}<circle cx="0" cy="-.6" r="4" fill="#3A2A1A" ${OUT(1)}/><g transform="translate(0 -.6)">${A("spin", gear(3.2, 7, "#F2C36B", .3), "animation-duration:4s")}</g>${[[-5.4, -3.6], [5.4, -3.6], [0, 5.2]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r=".7" fill="${BRASS_D}"/>`).join("")}<path d="M-6 -5.4q1.6 -1.8 3.4 -1.2" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width=".9" stroke-linecap="round"/>`},
    // Cyber: a microchip with glowing traces
    {id: "set-chippin", name: "Live Microchip", at: "pin", def: "#3CF2FF", anim: true, art: () =>
      `${[-4, -1.4, 1.4, 4].map(v => `<path d="M${v} -8.6V-6M${v} 6V8.6M-8.6 ${v}H-6M6 ${v}H8.6" stroke="${SILVER}" stroke-width="1.1" stroke-linecap="round"/>`).join("")}<rect x="-6.4" y="-6.4" width="12.8" height="12.8" rx="1.6" fill="#1E1B26" ${OUT(1.4)}/><rect x="-3.4" y="-3.4" width="6.8" height="6.8" rx="1" fill="#2B2D3A" ${WS("#3CF2FF")} stroke-width=".7"/>${A("glow", `<path d="M-3.4 0H-5.4M3.4 -1.4H5.4M0 3.4V5.4M-1.4 -3.4V-5.4" ${WS("#3CF2FF")} stroke-width=".9" stroke-linecap="round"/><rect x="-1.6" y="-1.6" width="3.2" height="3.2" rx=".6" ${WF}/>`, "animation-duration:1.4s")}`},
    // Pirate: a brass compass whose needle won't settle
    {id: "set-compass", name: "Cursed Compass", at: "pin", def: "#D4A04A", anim: true, art: () =>
      `<circle r="8" ${WF} ${OUT(1.6)}/><circle r="6.2" fill="#FFF8E7" ${OUT(.9)}/>${[0, 90, 180, 270].map(a => `<path d="M0 -6.2V-4.8" transform="rotate(${a})" stroke="#5A3B22" stroke-width=".8"/>`).join("")}<text x="0" y="-2.4" text-anchor="middle" font-family="Lexend,Arial,sans-serif" font-weight="800" font-size="2.6" fill="#5A3B22">N</text>
      ${A("seek", `<path d="M0 -4.6L1.2 0L0 4.6L-1.2 0Z" fill="#C21837"/><path d="M0 0L1.2 0L0 4.6L-1.2 0Z" fill="#3A3450"/>`, "transform-origin:50% 50%;animation:cpa-seek 4s ease-in-out infinite")}<circle r=".9" fill="${GOLD}"/><circle cx="0" cy="-8.8" r="1.4" fill="none" stroke="${BRASS_D}" stroke-width="1"/>`},
    // Oracle: a floating crystal, glowing
    {id: "set-crystal", name: "Seer's Crystal", at: "mid", def: "#B57BFF", anim: true, art: () =>
      `${A("bob", `${A("glow", `<ellipse cx="0" cy="0" rx="6.4" ry="9" ${WF} opacity=".35"/>`)}<path d="M0 -9L4.4 -3.4L3 6.4L0 9L-3 6.4L-4.4 -3.4Z" ${WF} ${OUT(1.4)}/><path d="M0 -9L1.4 -3.4L0 9M-4.4 -3.4H4.4M1.4 -3.4L3 6.4" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width=".6"/><path d="M-2.6 -3.6L-1.4 -6.6" stroke="#fff" stroke-width=".9" stroke-linecap="round"/>`, "animation-duration:2.8s")}`},
    // Pharaoh: a winged lapis scarab
    {id: "set-scarab", name: "Winged Scarab", at: "mid", def: "#2E5AAC", art: () => {
      const wing = `<path d="M3 -1.6Q8.6 -4.6 13 -2.4Q11.6 -.4 12 1Q8 1.4 3.4 2.4Z" fill="${GOLD}" ${OUT(1)}/><path d="M5 -1.4L11.6 -2M5 .4L10.4 .2" stroke="#2FB5C9" stroke-width="1"/>`;
      return `${wing}<g transform="scale(-1 1)">${wing}</g><ellipse cx="0" cy="1.4" rx="3.6" ry="4.8" ${WF} ${OUT(1.2)}/><path d="M0 -2.6V6" stroke="${GOLD}" stroke-width=".6"/><circle cx="0" cy="-4" r="2.4" fill="${GOLD}" ${OUT(1)}/><circle cx="0" cy="-6.6" r="1.8" fill="#C8452E" ${OUT(.8)}/><path d="M-1.6 .4q.6 -1.6 1.2 -1.8" stroke="#fff" stroke-opacity=".6" stroke-width=".7" stroke-linecap="round"/>`; }},
    // Mariachi: a silver flower concho
    {id: "set-concho", name: "Silver Concho", at: "pin", def: "#DDE2EA", art: () => { let p = ""; for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, q = i % 2 ? 6 : 8; p += (i ? "L" : "M") + f(q * Math.cos(a)) + " " + f(q * Math.sin(a)); }
      return `<path d="${p}Z" ${WF} ${OUT(1.5)}/><circle r="4.6" fill="${SILVER_D}" ${OUT(1)}/>${[0, 1, 2, 3, 4, 5].map(i => { const a = i * Math.PI / 3; return `<circle cx="${f(2.6 * Math.cos(a))}" cy="${f(2.6 * Math.sin(a))}" r="1.3" fill="${SILVER}"/>`; }).join("")}<circle r="1.4" fill="#2FB5C9" ${OUT(.6)}/><path d="M-5 -3.4l1.4 -1.4" stroke="#fff" stroke-width=".9" stroke-linecap="round"/>`; }},
    // Highland: a silver thistle brooch with an amethyst
    {id: "set-thistle", name: "Thistle Brooch", at: "pin", def: "#8E6BE0", art: () =>
      `<path d="M0 3V10" stroke="${INK}" stroke-width="2.6" stroke-linecap="round"/><path d="M0 3V10" stroke="${SILVER}" stroke-width="1.2" stroke-linecap="round"/><path d="M0 7Q-5 5 -6.4 8Q-3 9 0 8M0 6Q5 4 6.4 7Q3 8 0 7" fill="${SILVER}" ${OUT(.9)}/>
      <path d="M-4 -1Q-5 -8 -2.6 -9.6L-1.4 -6.4L0 -10.4L1.4 -6.4L2.6 -9.6Q5 -8 4 -1Z" ${WF} ${OUT(1.2)}/><path d="M-4.6 -1Q0 -2.4 4.6 -1Q4.6 4 0 4.4Q-4.6 4 -4.6 -1Z" fill="${SILVER}" ${OUT(1.2)}/><path d="M-3 0L3 3M3 0L-3 3" stroke="${SILVER_D}" stroke-width=".6"/><path d="M-1.6 -5V-2" stroke="#fff" stroke-opacity=".6" stroke-width=".8" stroke-linecap="round"/>`},
    // Kente: a gold Ashanti stool pin
    {id: "set-goldstool", name: "Golden Stool Pin", at: "pin", def: "#F2B705", art: () =>
      `<path d="M-7.4 -6Q0 -2.4 7.4 -6Q8 -3.6 6 -2.6Q0 .4 -6 -2.6Q-8 -3.6 -7.4 -6Z" ${WF} ${OUT(1.3)}/><path d="M-2.6 -.6H2.6L3.4 4.4H-3.4Z" ${WF} ${OUT(1.2)}/><path d="M-5 -1.6L-6.4 4.4M5 -1.6L6.4 4.4" stroke="${INK}" stroke-width="2.6" stroke-linecap="round"/><path d="M-5 -1.6L-6.4 4.4M5 -1.6L6.4 4.4" ${WS("#F2B705")} stroke-width="1.2" stroke-linecap="round"/><path d="M-7.6 4.4H7.6V7H-7.6Z" ${WF} ${OUT(1.3)}/><path d="M-5 -4.6Q0 -2.2 5 -4.6" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width=".8" stroke-linecap="round"/>${[-4.4, 0, 4.4].map(x => `<circle cx="${x}" cy="5.7" r=".6" fill="#1E8A4C"/>`).join("")}`}
  ];

  /* ================= Ten more fantasy sets ================= */
  // the stethoscope's chest piece: on the right, below the shoulder; when a pinned badge (clear, its box) is in the way it moves in
  // toward the middle beside the badge, or (if that would reach the earpieces) hangs just below it
  const stethBell = (hw, clear) => {
    const a = Math.min(hw * .52, 11), R = 4.3, P = {x: a + .2, y: 17.4};
    if (!clear) return P;
    const hits = p => p.x + R > clear.x1 - .6 && p.x - R < clear.x2 + .6 && p.y + R > clear.y1 - .6 && p.y - R < clear.y2 + .6;
    if (!hits(P)) return P;
    const left = {x: clear.x1 - R - 1.6, y: P.y};
    if (left.x - R > -a + 6.4) return left;
    return {x: Math.max(P.x, clear.x1 + R), y: clear.y2 + R + 2.2};
  };
  HEAD.push(
    // Dragonrider: a scaled leather helm, a ridge of spikes, little wings swept back
    {id: "set-dragonhelm", name: "Dragonrider's Helm", def: "#2E8C7A", icon: [10, .82], art: () => {
      const H = "M-15 3C-16 -10 -8.5 -17.5 0 -17.5S16 -10 15 3Q0 .6 -15 3Z";
      let sc = ""; for (let r = 0; r < 5; r++) for (let x = -16; x <= 16; x += 4) { const cx = x + (r % 2) * 2, cy = -15 + r * 3.6; sc += `<path d="M${cx - 2} ${f(cy)}Q${cx} ${f(cy + 3.2)} ${cx + 2} ${f(cy)}" fill="none" stroke="${INK}" stroke-opacity=".28" stroke-width=".8"/>`; }
      const wing = `<path d="M12 -6Q19 -14 26 -12Q23.4 -9.6 24 -7Q21 -8 19.6 -5.4Q18.4 -7 15.6 -5.6Q15 -2.6 13 -2Z" ${WF} ${OUT(1.6)}/><path d="M13.4 -4.6Q19 -10 24.4 -11.2M16 -5.4L19.6 -7.6" fill="none" stroke="#fff" stroke-opacity=".4" stroke-width=".8" stroke-linecap="round"/>`;
      return `${wing}<g transform="scale(-1 1)">${wing}</g><clipPath id="cpsDrH"><path d="${H}"/></clipPath><path d="${H}" ${WF}/><g clip-path="url(#cpsDrH)">${sc}</g><path d="${H}" fill="none" ${OUT(2.4)}/><path d="M-9.6 -13Q-12 -7 -12 0" fill="none" stroke="#fff" stroke-opacity=".3" stroke-width="2" stroke-linecap="round"/>
        ${[[-5.4, -16.2, 3], [0, -18.6, 4], [5.4, -16.2, 3]].map(([x, y, h]) => `<path d="M${f(x - 2.2)} ${f(y + 1.6)}L${x} ${f(y - h)}L${f(x + 2.2)} ${f(y + 1.6)}Z" fill="#E8C46A" ${OUT(1.2)}/>`).join("")}
        <path d="M-15.6 -1.4Q0 -4.2 15.6 -1.4V3.4Q0 .6 -15.6 3.4Z" fill="#6B4A2F" ${OUT(1.8)}/>${[-10, -3.4, 3.4, 10].map(x => `<circle cx="${x}" cy="${f(1 + .006 * x * x)}" r=".9" fill="${BRASS}"/>`).join("")}`; }},
    // Pixie: an acorn cap with a leaf, a curled stem and a dewdrop
    {id: "set-acorncap", name: "Acorn Cap", def: "#9A6A3A", icon: [10, .9], art: () => {
      const C = "M-16 3Q-17 -9 -8 -13.6Q0 -16.6 8 -13.6Q17 -9 16 3Q0 -.4 -16 3Z";
      let x = ""; for (let i = -24; i <= 24; i += 4) x += `<path d="M${i} -18L${i + 14} 4M${i} 4L${i + 14} -18" stroke="${INK}" stroke-opacity=".22" stroke-width=".9"/>`;
      return `<clipPath id="cpsAco"><path d="${C}"/></clipPath><path d="${C}" ${WF}/><g clip-path="url(#cpsAco)">${x}</g><path d="${C}" fill="none" ${OUT(2.4)}/><path d="M-16 3Q0 -.4 16 3Q15 6 0 4.6Q-15 6 -16 3Z" ${WF} ${OUT(1.8)}/><path d="M-16 3Q0 -.4 16 3Q15 6 0 4.6Q-15 6 -16 3Z" fill="${INK}" opacity=".18"/>
        <path d="M0 -15.4Q-.6 -20 2.6 -22.4" fill="none" stroke="${INK}" stroke-width="3.2" stroke-linecap="round"/><path d="M0 -15.4Q-.6 -20 2.6 -22.4" fill="none" stroke="#6B4A2F" stroke-width="1.6" stroke-linecap="round"/>
        <path d="M2 -15Q8 -22 15 -17.4Q9 -12 2 -15Z" fill="#7ED19B" ${OUT(1.4)}/><path d="M3.6 -15.4Q9 -17.6 13 -17.4" fill="none" stroke="#4CB782" stroke-width=".8" stroke-linecap="round"/>
        <path d="M-8 -9.6Q-10.4 -6.4 -8 -5Q-5.6 -6.4 -8 -9.6Z" fill="#BFE9FF" ${OUT(1)}/><circle cx="-8.6" cy="-6.6" r=".6" fill="#fff"/>`; }},
    // Tide: branches of coral with pearls and a starfish
    {id: "set-coralcrown", name: "Coral Crown", def: "#FF7A6B", icon: [12, .85], art: () => {
      const br = (x, a, l) => `<g transform="translate(${x} 0) rotate(${a})">${line2(`M0 0V${-l}M0 ${f(-l * .45)}L${f(-l * .3)} ${f(-l * .75)}M0 ${f(-l * .6)}L${f(l * .32)} ${f(-l * .9)}`, 2.2, WS("#FF7A6B"))}</g>`;
      return `${br(-11, -18, 13)}${br(-4, -6, 17)}${br(4, 8, 15)}${br(11, 20, 12)}<path d="M-15.6 -1.6Q0 -4.6 15.6 -1.6V3.2Q0 .2 -15.6 3.2Z" fill="#F2E6D2" ${OUT(1.8)}/>${[-11, -5.5, 0, 5.5, 11].map(x => pearl(x, f(.8 + .006 * x * x), 1.5)).join("")}
        ${star(9, -7.6, 3.4, "#FFB347", 1)}${pearl(-9.6, -13.6, 1.4)}${pearl(1.6, -17, 1.3)}`; }},
    // Paladin: a silver helm, gold cross ridge and a plume
    {id: "set-paladinhelm", name: "Paladin Helm", def: "#E5484D", icon: [12, .8], art: () =>
      `<path d="M2 -16Q8 -30 22 -26Q16 -24 15 -19Q13 -14 4 -12Z" ${WF} ${OUT(1.8)}/><path d="M4 -14Q10 -24 19 -25M8 -16l2.6 -1M11 -20l2 -1.6" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="1" stroke-linecap="round"/>
      <path d="M-14.5 3C-15.5 -10 -8 -17 0 -17S15.5 -10 14.5 3Q0 .6 -14.5 3Z" fill="${SILVER}" ${OUT(2.4)}/><path d="M-9.4 -13Q-11.6 -7 -11.6 0" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"/><path d="M8 -13Q10.6 -7 10.6 0" fill="none" stroke="${SILVER_D}" stroke-opacity=".6" stroke-width="2" stroke-linecap="round"/>
      ${line2("M0 -16.8V1.4M-13.6 -6Q0 -8.8 13.6 -6", 1.8, GOLD)}<path d="M-15.4 -1Q0 -3.6 15.4 -1V3.4Q0 .8 -15.4 3.4Z" fill="${GOLD}" ${OUT(1.8)}/>${gem(0, .6, 1.8, "#E5484D", .8)}${[-9, 9].map(x => `<circle cx="${x}" cy="1.4" r=".9" fill="${GOLD_D}"/>`).join("")}`},
    // Witch: a crooked pointed hat, a patch, a buckle
    {id: "set-witchhat", name: "Crooked Witch Hat", def: "#4B3A6B", icon: [14, .72], art: () =>
      `<path d="M-11 -1Q-7 -14 -2 -22Q2 -30 9 -29Q14 -28.6 15.6 -24.4Q11 -26.6 8.4 -23.6Q5 -15 11 -1Z" ${WF} ${OUT(2.4)}/><path d="M-6 -9Q-3 -17 1 -23" fill="none" stroke="#fff" stroke-opacity=".22" stroke-width="2" stroke-linecap="round"/>
      <path d="M2 -16L7.4 -17L7 -11.6L1.8 -11Z" fill="#7A9A4A" ${OUT(1.1)}/><path d="M2.6 -15.4l1 .4M5.6 -16l.2 1M3 -12l.8 -.6M6.2 -12.4l.6.4" stroke="${INK}" stroke-width=".6" stroke-linecap="round"/>
      <path d="M-11.6 -6.4Q0 -4.4 11.6 -6.4V-2Q0 0 -11.6 -2Z" fill="#2B2233" ${OUT(1.4)}/><rect x="-3" y="-7.2" width="6" height="5.6" rx=".8" fill="none" stroke="${GOLD}" stroke-width="1.6"/>
      <path d="M-23 3Q-12 -3.6 0 -3.4Q12 -3.6 23 3Q12 6.6 0 6Q-12 6.6 -23 3Z" ${WF} ${OUT(2.4)}/><path d="M-20 3.2Q0 7 20 3.2" fill="none" stroke="${INK}" stroke-opacity=".2" stroke-width="1.4"/>${star(-14, -9, 1.6, "#FFE07A")}`},
    // Storm: a crown of thunderclouds, a bolt that flashes up from it
    {id: "set-stormcrown", name: "Thundercloud Crown", def: "#8E9BB4", anim: true, icon: [10, .85], art: () =>
      `${bolt(1, -16.4, 1.8, "#FFD35A")}${A("glow", bolt(1, -16.4, 1.8, "#FFF3B0"), "animation-duration:1.8s")}
      ${puffs([[-13, -1, 5.2], [-6.6, -5.4, 6.4], [1.6, -7, 6.8], [9, -4.8, 6], [14.4, -.4, 4.6]], WF)}<path d="M-15 1.6Q0 4 15 1.6" fill="none" stroke="#fff" stroke-opacity=".25" stroke-width="3"/><path d="M-9 -7.6q2 -2.4 5 -2M-.4 -10.6q2.4 -2 5.4 -1" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="1.3" stroke-linecap="round"/>
      <g transform="translate(-9 6)">${A("drop", `<path d="M0 0q-1 1.6 0 2.4q1 -.8 0 -2.4Z" fill="#7FC8F8"/>`, "animation-duration:1.6s")}</g><g transform="translate(8 6)">${A("drop", `<path d="M0 0q-1 1.6 0 2.4q1 -.8 0 -2.4Z" fill="#7FC8F8"/>`, "animation-duration:1.6s;animation-delay:-.8s")}</g>`},
    // Seraph: a gold circlet with feathered wings and a halo floating above
    {id: "set-seraphcirclet", name: "Seraph Circlet", def: "#FFFFFF", anim: true, icon: [12, .8], art: () => {
      const wing = `${[[13, -1, 62, 10, 3.2], [13.4, -2, 44, 12, 3.4], [13, -3, 26, 11, 3.2]].map(([x, y, a, l, w]) => feath(x, y, a, l, w, WF)).join("")}`;
      return `${wing}<g transform="scale(-1 1)">${wing}</g><path d="M-15.6 -1Q0 -4 15.6 -1V2.8Q0 -.2 -15.6 2.8Z" fill="${GOLD}" ${OUT(1.8)}/>${gem(0, .4, 2, "#9AD8FF", .8)}
        ${A("bob", `<ellipse cx="0" cy="-16" rx="11" ry="3.4" fill="none" stroke="${INK}" stroke-width="4.4"/><ellipse cx="0" cy="-16" rx="11" ry="3.4" fill="none" stroke="#FFE07A" stroke-width="2.4"/><path d="M-7 -18.6Q-2 -19.6 3 -19.4" fill="none" stroke="#fff" stroke-width="1" stroke-linecap="round"/>`, "animation-duration:2.6s")}`; }},
    // Imp: little red horns and a flame flickering between them
    {id: "set-imphorns", name: "Imp Horns", def: "#D93A2F", anim: true, icon: [8, .9], lift: {"arcade-tape": 2, "cats-toebean": 2}, art: () => {
      const horn = `<path d="M-12.6 1Q-15 -6 -12 -11.6Q-10.4 -14 -8 -14.6Q-10.6 -10.6 -9 -6.6Q-8 -4 -6.4 -1Z" ${WF} ${OUT(2)}/><path d="M-11.6 -3l2.4 -.6M-11.8 -7.2l2.2 -.2" stroke="#fff" stroke-opacity=".4" stroke-width="1" stroke-linecap="round"/>`;
      return `${horn}<g transform="scale(-1 1)">${horn}</g><g transform="translate(0 -3)">${A("flicker", `<path d="M0 0C-3.6 -1 -3.8 -5.6 -1.2 -9.4C-1 -6.6 .4 -6 .6 -8.2C3 -6 3.8 -1.6 0 0Z" fill="#FF7A2F" ${OUT(1)}/><path d="M0 -.6C-1.6 -1.2 -1.6 -3.4 -.4 -5C.2 -3.8 1.6 -3.2 1.4 -2.2C1.4 -1.4 .8 -.6 0 -.6Z" fill="#FFE07A"/>`)}</g>`; }},
    // Jester: a three-pointed cap in two colours, bells that swing on the tips
    {id: "set-jesterhat", name: "Jester's Cap", def: "#8E3FD1", anim: true, icon: [12, .72], art: () => {
      const tipL = "M-14 2Q-15 -8 -9 -12Q-16 -14 -24 -9Q-22 -16 -12 -19Q-4 -20 0 -13Z", tipM = "M-7 -10Q-6 -24 0 -30Q6 -24 7 -10Z", tipR = "M14 2Q15 -8 9 -12Q16 -14 24 -9Q22 -16 12 -19Q4 -20 0 -13Z";
      return `<path d="${tipL}" ${WF} ${OUT(2.2)}/><path d="${tipR}" ${WF} ${OUT(2.2)}/><path d="${tipM}" fill="${GOLD}" ${OUT(2.2)}/><path d="M-14 2Q-15 -9 -6 -12Q0 -14 6 -12Q15 -9 14 2Z" fill="${GOLD}" ${OUT(2.2)}/><path d="M0 -13.4Q-6 -10 -7.4 2H7.4Q6 -10 0 -13.4Z" ${WF} ${OUT(1.4)}/>
        <path d="M-15.4 -1Q0 -4 15.4 -1V3.4Q0 .4 -15.4 3.4Z" fill="#2B2233" ${OUT(1.6)}/>${[-10, -5, 0, 5, 10].map((x, i) => `<path d="M${f(x - 1.6)} ${f(1 + .006 * x * x)}L${x} ${f(-1 + .006 * x * x)}L${f(x + 1.6)} ${f(1 + .006 * x * x)}L${x} ${f(3 + .006 * x * x)}Z" fill="${i % 2 ? GOLD : "#fff"}"/>`).join("")}
        ${[[-24, -9], [0, -30], [24, -9]].map(([x, y], i) => `<g transform="translate(${x} ${y})">${A("swing", bell(0, 2.6, 2.4), `animation-duration:${1 + i * .15}s;animation-delay:${-i * .3}s`)}</g>`).join("")}`; }},
    // Candy: a cupcake hat, striped wrapper, swirled frosting, sprinkles and a cherry
    {id: "set-cupcakehat", name: "Cupcake Hat", def: "#FF9AC8", icon: [12, .85], art: () =>
      `<path d="M-11.6 3L-13 -6H13L11.6 3Q0 4.6 -11.6 3Z" fill="#FFF1DC" ${OUT(2.2)}/>${[-9, -5.4, -1.8, 1.8, 5.4, 9].map(x => `<path d="M${x} -5.6L${f(x * .9)} 3" stroke="#F2B5C4" stroke-width="1.6"/>`).join("")}
      <path d="M-14.4 -5Q-16 -9 -11.6 -10.4Q-12.6 -15 -6.6 -15.4Q-5 -20 0 -19.6Q5 -20 6.6 -15.4Q12.6 -15 11.6 -10.4Q16 -9 14.4 -5Q0 -2.4 -14.4 -5Z" ${WF} ${OUT(2.4)}/><path d="M-11 -8.6Q-4 -6.6 3 -9.4M-6 -13.4Q0 -11.6 6 -13.6" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="1.3" stroke-linecap="round"/>
      ${[[-8, -9, 20, "#5A95FF"], [-2, -12.6, -30, "#FFD35A"], [5, -10, 50, "#4CB782"], [9, -7.4, -10, "#fff"], [-3.6, -7, 70, "#8E6BE0"], [2.6, -16.2, 10, "#5A95FF"]].map(([x, y, a, c]) => `<rect x="${x - 1.2}" y="${y - .45}" width="2.4" height=".9" rx=".45" fill="${c}" transform="rotate(${a} ${x} ${y})"/>`).join("")}
      <path d="M0 -21.6Q1 -25 4 -26" fill="none" stroke="#4CB782" stroke-width="1.2" stroke-linecap="round"/><circle cx="0" cy="-21" r="2.8" fill="#E5484D" ${OUT(1.3)}/><circle cx="-.9" cy="-22" r=".8" fill="#fff"/>`}
  );
  FACE.push(
    // Dragonrider: iron-rimmed goggles with ember-glass lenses
    {id: "set-embergoggles", name: "Ember Goggles", def: "#5A4A44", art: g => {
      const R = g.R * 1.05;
      return `<defs><radialGradient id="cpsEmb"><stop offset="0" stop-color="#FFE07A"/><stop offset=".55" stop-color="#FF7A2F"/><stop offset="1" stop-color="#B8321C"/></radialGradient></defs>${line2(`M${f(g.lx - R - Math.min(5, g.ext))} ${f(g.y - 1)}H${f(g.rx + R + Math.min(5, g.ext))}`, 2.4, "#6B4A2F")}
        ${[g.lx, g.rx].map(x => `<circle cx="${x}" cy="${g.y}" r="${f(R + 1)}" ${WF} ${OUT(2)}/>${[0, 1, 2, 3, 4, 5, 6, 7].map(i => { const a = i * Math.PI / 4; return `<circle cx="${f(x + (R + .2) * Math.cos(a))}" cy="${f(g.y + (R + .2) * Math.sin(a))}" r=".5" fill="#B9C0CC"/>`; }).join("")}<circle cx="${x}" cy="${g.y}" r="${f(R * .78)}" fill="url(#cpsEmb)" fill-opacity=".72" ${OUT(1.1)}/><g transform="translate(${x} ${g.y})">${shine(R * .8)}</g>`).join("")}${line2(`M${f(g.lx + R)} ${g.y}H${f(g.rx - R)}`, 2, WS("#5A4A44"))}`; }},
    // Pixie: round lenses in a ring of petals
    {id: "set-petalspecs", name: "Petal Specs", def: "#FF9AC8", art: g => {
      const R = g.R * .86;
      return `${bridge(g, 2.6, 1.2, "#7ED19B")}${pair(g, () => `${[0, 1, 2, 3, 4, 5, 6].map(i => { const a = -Math.PI / 2 + i * 2 * Math.PI / 7; return `<ellipse cx="${f(R * 1.08 * Math.cos(a))}" cy="${f(R * 1.08 * Math.sin(a))}" rx="${f(R * .42)}" ry="${f(R * .3)}" transform="rotate(${f(a * 180 / Math.PI)} ${f(R * 1.08 * Math.cos(a))} ${f(R * 1.08 * Math.sin(a))})" ${WF} ${OUT(1)}/>`; }).join("")}<circle r="${f(R)}" fill="#FFF8FC" fill-opacity=".22" stroke="${INK}" stroke-width="2.6"/><circle r="${f(R)}" fill="none" stroke="#7ED19B" stroke-width="1"/>${shine(R)}`)}`; }},
    // Tide: scalloped sea-glass lenses
    {id: "set-seaglass", name: "Sea-Glass Lenses", def: "#4FC9C0", art: g => {
      const R = g.R * .98, sc = r => { const n = 9, b = f(r * Math.sin(Math.PI / n) * 1.06); let p = ""; for (let i = 0; i <= n; i++) { const a = (i / n * 2 - .5) * Math.PI; p += (i ? `A${b} ${b} 0 0 1 ` : "M") + f(r * .94 * Math.cos(a)) + " " + f(r * .94 * Math.sin(a)); } return p + "Z"; };
      return `${bridge(g, 2.4, 1.3, "#F2E6D2")}${temples(g, 1.2, "#F2E6D2")}${pair(g, () => `<path d="${sc(R)}" ${WF} fill-opacity=".42" stroke="${INK}" stroke-width="3.2" stroke-linejoin="round"/><path d="${sc(R)}" fill="none" stroke="#F2E6D2" stroke-width="1.2" stroke-linejoin="round"/>${shine(R)}<circle cx="${f(R * .4)}" cy="${f(R * .45)}" r="${f(R * .12)}" fill="#fff" opacity=".7"/>`)}`; }},
    // Paladin: a gold glass half-visor edged in steel
    {id: "set-dawnvisor", name: "Dawnlight Visor", def: "#F5C542", art: g => {
      const x0 = g.lx - g.R - Math.min(3.2, g.ext), x1 = g.rx + g.R + Math.min(3.2, g.ext), h = g.R * .8;
      const d = `M${f(x0)} ${f(g.y - h)}H${f(x1)}Q${f(x1 + 1)} ${f(g.y + h * .4)} ${f(x1 - h)} ${f(g.y + h)}H${f(g.mx + 2)}L${g.mx} ${f(g.y + h * .6)}L${f(g.mx - 2)} ${f(g.y + h)}H${f(x0 + h)}Q${f(x0 - 1)} ${f(g.y + h * .4)} ${f(x0)} ${f(g.y - h)}Z`;
      return `<path d="${d}" ${WF} fill-opacity=".42" ${OUT(2.4)}/><path d="${d}" fill="none" stroke="${SILVER}" stroke-width="1.2"/><path d="M${f(x0)} ${f(g.y - h)}H${f(x1)}" stroke="${INK}" stroke-width="3.6" stroke-linecap="round"/><path d="M${f(x0)} ${f(g.y - h)}H${f(x1)}" stroke="${SILVER}" stroke-width="2" stroke-linecap="round"/><path d="M${f(x0 + 3)} ${f(g.y - h * .35)}L${f(x0 + 6)} ${f(g.y - h * .35)}" stroke="#fff" stroke-opacity=".8" stroke-width="1.2" stroke-linecap="round"/><circle cx="${g.mx}" cy="${f(g.y - h)}" r="1.2" fill="${GOLD}" ${OUT(.7)}/>`; }},
    // Witch: odd lenses, one purple and one green, on a little chain
    {id: "set-potionspecs", name: "Potion Lenses", def: "#8E6BE0", art: g => {
      const R = g.R * .92;
      return `${bridge(g, 2.6, 1.2, BRASS)}${temples(g, 1.1, BRASS)}${line2(`M${f(g.lx - R)} ${g.y}Q${f(g.lx - R - 3)} ${f(g.y + R * 2)} ${f(g.lx - R + 1)} ${f(g.y + R * 3)}`, .7, BRASS)}<g transform="translate(${g.lx} ${g.y})"><circle r="${f(R)}" ${WF} fill-opacity=".55" stroke="${INK}" stroke-width="3"/><circle r="${f(R)}" fill="none" stroke="${BRASS}" stroke-width="1.1"/>${shine(R)}</g><g transform="translate(${g.rx} ${g.y})"><circle r="${f(R)}" fill="#5CFF8F" fill-opacity=".45" stroke="${INK}" stroke-width="3"/><circle r="${f(R)}" fill="none" stroke="${BRASS}" stroke-width="1.1"/>${shine(R)}</g>`; }},
    // Storm: lenses crackling with little arcs
    {id: "set-voltlenses", name: "Crackling Lenses", def: "#5A95FF", anim: true, art: g => {
      const R = g.R * .98;
      return `${bridge(g, 2.6, 1.4, "#3A3450")}${temples(g, 1.3, "#3A3450")}${pair(g, (r, s) => `<circle r="${f(R)}" fill="#1E2A5A" fill-opacity=".55"/>${A("arc", `<path d="M${f(-R * .7)} ${f(-R * .2)}L${f(-R * .25)} ${f(-R * .45)}L${f(-R * .05)} ${f(R * .05)}L${f(R * .4)} ${f(-R * .2)}L${f(R * .7)} ${f(R * .25)}" fill="none" stroke="#9AD8FF" stroke-width="1" stroke-linejoin="round"/>`, `animation:cpa-arc ${s > 0 ? 2.1 : 1.7}s linear infinite`)}<circle r="${f(R)}" fill="none" stroke="${INK}" stroke-width="3.4"/><circle r="${f(R)}" fill="none" ${WS("#5A95FF")} stroke-width="1.4"/>${shine(R)}`)}`; }},
    // Seraph: pale gold lenses in white-gold rims
    {id: "set-dawnlenses", name: "Pale Gold Lenses", def: "#FFE58A", art: g => {
      const R = g.R, lens = r => `M${f(-r)} ${f(-r * .5)}Q0 ${f(-r * 1.1)} ${f(r)} ${f(-r * .5)}Q${f(r * 1.05)} ${f(r * .8)} 0 ${f(r * .95)}Q${f(-r * 1.05)} ${f(r * .8)} ${f(-r)} ${f(-r * .5)}Z`;
      return `${bridge(g, 2.2, 1.2, "#F7F1DE")}${temples(g, 1.2, "#F7F1DE")}${pair(g, () => `<path d="${lens(R)}" ${WF} fill-opacity=".38" stroke="${INK}" stroke-width="3.2"/><path d="${lens(R)}" fill="none" stroke="#F7F1DE" stroke-width="1.4"/>${shine(R)}${spark(R * .55, R * .35, R * .22, "#fff")}`)}`; }},
    // Imp: shades shaped like flames
    {id: "set-flameshades", name: "Flame Shades", def: "#FF5A2B", art: g => {
      const R = g.R, lens = r => `M${f(-r * 1.05)} ${f(r * .1)}Q${f(-r * 1.1)} ${f(-r * .7)} ${f(-r * .6)} ${f(-r * .9)}L${f(-r * .45)} ${f(-r * 1.4)}L${f(-r * .1)} ${f(-r * .85)}L${f(r * .25)} ${f(-r * 1.55)}L${f(r * .5)} ${f(-r * .8)}L${f(r * .95)} ${f(-r * 1.2)}Q${f(r * 1.2)} ${f(-r * .2)} ${f(r * .9)} ${f(r * .5)}Q${f(r * .3)} ${f(r * 1.05)} ${f(-r * .3)} ${f(r * .9)}Q${f(-r * 1)} ${f(r * .7)} ${f(-r * 1.05)} ${f(r * .1)}Z`;
      return `<defs><linearGradient id="cpsFlm" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#FFD35A"/><stop offset="1" style="stop-color:var(--cp-wear,#FF5A2B)"/></linearGradient></defs>${bridge(g, 2.2, 1.4)}${temples(g, 1.4)}${pair(g, () => `<path d="${lens(R)}" fill="url(#cpsFlm)" fill-opacity=".8" stroke="${INK}" stroke-width="3.2" stroke-linejoin="round"/>${shine(R * .8)}`)}`; }},
    // Jester: a harlequin mask round the eyes, diamonds and a gold edge
    {id: "set-harlequin", name: "Harlequin Mask", def: "#8E3FD1", art: g => {
      const x0 = g.lx - g.R * 1.55 - Math.min(2, g.ext), x1 = g.rx + g.R * 1.55 + Math.min(2, g.ext), t = g.y - g.R * 1.25, b = g.y + g.R * 1.05;
      const d = `M${f(x0)} ${f(t + g.R * .2)}Q${f(x0 + g.R)} ${f(t - g.R * .3)} ${g.mx} ${f(t + g.R * .3)}Q${f(x1 - g.R)} ${f(t - g.R * .3)} ${f(x1)} ${f(t + g.R * .2)}Q${f(x1 + 1)} ${f(b - g.R * .5)} ${f(x1 - g.R * .9)} ${f(b)}Q${f(g.mx + g.R * .6)} ${f(b)} ${g.mx} ${f(g.y + g.R * .35)}Q${f(g.mx - g.R * .6)} ${f(b)} ${f(x0 + g.R * .9)} ${f(b)}Q${f(x0 - 1)} ${f(b - g.R * .5)} ${f(x0)} ${f(t + g.R * .2)}Z`;
      const holes = [g.lx, g.rx].map(x => `M${f(x - g.R * .85)} ${g.y}Q${x} ${f(g.y - g.R * 1.05)} ${f(x + g.R * .85)} ${g.y}Q${x} ${f(g.y + g.R * .95)} ${f(x - g.R * .85)} ${g.y}Z`).join("");
      let dia = ""; for (let x = x0 - 4; x < x1 + 4; x += 5) dia += `<path d="M${f(x)} ${f(g.y)}L${f(x + 2.5)} ${f(t - 2)}L${f(x + 5)} ${f(g.y)}L${f(x + 2.5)} ${f(b + 2)}Z" fill="${GOLD}" opacity=".55"/>`;
      return `<clipPath id="cpsHar"><path d="${d}${holes}" clip-rule="evenodd"/></clipPath><path d="${d}${holes}" fill-rule="evenodd" ${WF}/><g clip-path="url(#cpsHar)">${dia}</g><path d="${d}${holes}" fill="none" ${OUT(2)}/><path d="${d}" fill="none" stroke="${GOLD}" stroke-width=".8" transform="translate(0 .2)"/>`; }},
    // Candy: thick frames swirled like lollipops, clear in the middle
    {id: "set-lollispecs", name: "Lollipop Frames", def: "#FF5C8A", art: g => {
      const R = g.R;
      const swirl = r => { let p = ""; for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; p += `<path d="M${f(r * .78 * Math.cos(a))} ${f(r * .78 * Math.sin(a))}A${f(r * .9)} ${f(r * .9)} 0 0 1 ${f(r * 1.2 * Math.cos(a + .6))} ${f(r * 1.2 * Math.sin(a + .6))}" fill="none" stroke="#fff" stroke-width="1.3"/>`; } return p; };
      return `${bridge(g, 2.6, 1.6, WS("#FF5C8A"))}${temples(g, 1.6, WS("#FF5C8A"))}${pair(g, () => `<circle r="${f(R * .98)}" fill="none" stroke="${INK}" stroke-width="${f(R * .5 + 2)}"/><circle r="${f(R * .98)}" fill="none" ${WS("#FF5C8A")} stroke-width="${f(R * .5)}"/>${swirl(R)}<circle r="${f(R * .72)}" fill="#fff" fill-opacity=".18"/>${shine(R * .75)}`)}`; }}
  );
  NECK.push(
    // Dragonrider: dragon fangs and beads on a leather cord
    {id: "set-fangnecklace", name: "Dragon Fang", def: "#8B6A4F", icon: [-10, .85], art: hw => {
      const n = Math.max(5, Math.round(hw / 3.6)), pts = along(hw, -1, 5.6, n, .72);
      return `${line2(arcP(hw, -1.4, 5.4, .84), 1, WS("#8B6A4F"))}${pts.map(([x, y], i) => { const mid = i === (n - 1) / 2, l = mid ? 8 : 5; return i % 2 && !mid ? `<circle cx="${x}" cy="${f(+y + .6)}" r="1.5" fill="#2E8C7A" ${OUT(.8)}/>` : `<path d="M${f(+x - 1.6)} ${y}Q${x} ${f(+y + l * .3)} ${f(+x + .4)} ${f(+y + l)}Q${f(+x + 1.6)} ${f(+y + l * .4)} ${f(+x + 1.6)} ${y}Z" fill="#F4EAD2" ${OUT(1)}/>`; }).join("")}`; }},
    // Pixie: a ruff of overlapping petals
    {id: "set-petalruff", name: "Petal Ruff", def: "#FF9AC8", icon: [-8, .85], art: hw => {
      const n = Math.max(7, Math.round(hw / 2.6)), pts = along(hw, -.6, 4, n, .96);
      return `${pts.map(([x, y], i) => { const a = (x / hw) * 30; return `<ellipse cx="${x}" cy="${f(+y + 2.4)}" rx="3.2" ry="5" transform="rotate(${f(a)} ${x} ${f(+y + 2.4)})" ${i % 2 ? `fill="#FFF0F6"` : WF} ${OUT(1.3)}/>`; }).join("")}${pts.filter((p, i) => i % 2).map(([x, y]) => `<circle cx="${x}" cy="${f(+y - .6)}" r="1" fill="#FFD35A"/>`).join("")}`; }},
    // Tide: a strand of kelp, pearls and a scallop shell
    {id: "set-kelpstrand", name: "Kelp Pearls", def: "#3E9A6B", anim: true, icon: [-10, .85], art: hw => {
      const pts = along(hw, -1, 5.6, Math.max(7, Math.round(hw / 3)), .82);
      let w = ""; for (let i = 0; i <= 24; i++) { const x = (i / 12 - 1) * hw * .86, y = ny(hw, -1, 5.6, x); w += `${i ? "L" : "M"}${f(x)} ${f(+y + Math.sin(i * .9) * .5)}`; }
      // (small kelp blades hang from the strand, longest near the middle)
      const leaf = pts.filter((p, i) => i % 2 === 0 && Math.abs(p[0]) > 4).map(([x, y]) => `<path transform="translate(${x} ${f(+y + .6)}) rotate(${x < 0 ? 16 : -16})" d="M0 0C2.2 1.6 2 4.4 0 6.6C-2 4.4 -2.2 1.6 0 0Z" ${WF} ${OUT(1.1)}/>`).join("");
      return `${leaf}${line2(w, 1.6, WS("#3E9A6B"))}${pts.filter((p, i) => i % 2).map(([x, y]) => pearl(x, f(+y + .4), 1.3)).join("")}<g transform="translate(0 ${ny(hw, -1, 5.6, 0)})">${A("swing", `<path d="M-5 3Q-5 9 0 10.6Q5 9 5 3Q0 1 -5 3Z" fill="#FFD3C4" ${OUT(1.3)}/><path d="M0 2.4V10M-2.6 3L-1.4 9.6M2.6 3L1.4 9.6" stroke="#E89A86" stroke-width=".7"/><path d="M-1.4 1.4H1.4V3H-1.4Z" fill="#FFD3C4" ${OUT(.8)}/>`, "animation-duration:2.2s")}</g>`; }},
    // Paladin: a chainmail collar of rings, a gold-trimmed edge
    {id: "set-chaincoif", name: "Chainmail Collar", def: "#B9C0CC", icon: [-8, .85], art: hw => {
      const d = bandD(hw, -4.6, 3, 5.4, 3.6);
      let rings = ""; for (let r = 0; r < 5; r++) for (let x = -hw - 3; x <= hw + 3; x += 2.4) rings += `<circle cx="${f(x + (r % 2) * 1.2)}" cy="${f(-4 + r * 2.4 + 3.2 * (1 - Math.min(1, (x / hw) ** 2)))}" r="1.2" fill="none" stroke="#7E8796" stroke-width=".55"/>`;
      return `<clipPath id="cpsMail"><path d="${d}"/></clipPath><path d="${d}" ${WF}/><g clip-path="url(#cpsMail)">${rings}</g><path d="${d}" fill="none" ${OUT(2.2)}/><path d="${arcP(hw, 5.2, 3.6, .96)}" fill="none" stroke="${GOLD}" stroke-width="1.4"/>`; }},
    // Witch: a fringed moss-green shawl with a moon charm
    {id: "set-mossshawl", name: "Moss Shawl", def: "#6E8B3D", icon: [-8, .85], art: hw => {
      const b = f(hw + 3), d = `M${f(-hw)} -4.6Q0 2.6 ${f(hw)} -4.6Q${f(b + 1)} 2 ${f(hw * .6)} 9Q0 13.4 ${f(-hw * .6)} 9Q${f(-b - 1)} 2 ${f(-hw)} -4.6Z`;
      let fr = ""; for (let x = -hw * .6; x <= hw * .6; x += 2) { const y = 9 + 4.4 * (1 - (x / (hw * .6)) ** 2) * .95; fr += `<path d="M${f(x)} ${f(y)}v2.4" stroke="${INK}" stroke-width="2.2" stroke-linecap="round"/><path d="M${f(x)} ${f(y)}v2.4" ${WS("#6E8B3D")} stroke-width="1" stroke-linecap="round"/>`; }
      return `${fr}<path d="${d}" ${WF} ${OUT(2.2)}/><path d="M${f(-hw * .8)} 0Q0 6 ${f(hw * .8)} 0M${f(-hw * .66)} 4.4Q0 9.6 ${f(hw * .66)} 4.4" fill="none" stroke="#fff" stroke-opacity=".3" stroke-width=".9" stroke-dasharray="1.2 1.2"/><path d="M2.4 3.6A3.2 3.2 0 1 0 2.4 9.6A2.4 2.4 0 1 1 2.4 3.6Z" fill="${GOLD}" ${OUT(1)}/>`; }},
    // Storm: a storm-blue cloak collar, a lightning bolt clasp
    {id: "set-stormcloak", name: "Storm Cloak", def: "#33476E", icon: [-6, .8], art: hw => {
      // a short mantle over the shoulders: rounded at the shoulders, hardly wider than the neck (so it never sticks out past a body
      // that narrows below it), about 40% of the neck's width deep, its hem torn into storm points; a raised grey collar, a bolt clasp
      const b = hw + 1, L = Math.max(7, Math.min(10.5, hw * .4)), n = Math.max(3, Math.round(b / 4.8)) * 2, e = b - 1.4;
      const hem = []; for (let k = 0; k <= n; k++) { const x = e - 2 * e * k / n, t = x / e, y = L + 2 * (1 - t * t) + (k % 2 ? 2.8 : 0) - (k === 0 || k === n ? 1.6 : 0); hem.push(`${f(x)} ${f(y)}`); }
      const d = `M${f(-hw)} -4Q0 3 ${f(hw)} -4C${f(hw + 2.4)} -2.4 ${f(b + .6)} ${f(L * .4)} ${hem[0]}L${hem.slice(1).join("L")}C${f(-b - .6)} ${f(L * .4)} ${f(-hw - 2.4)} -2.4 ${f(-hw)} -4Z`;
      return `<path d="${d}" ${WF} ${OUT(2.2)}/><path d="M${f(-hw * .45)} 3.4Q${f(-hw * .56)} ${f(L * .6)} ${f(-e * .62)} ${f(L + 1.4)}M${f(hw * .45)} 3.4Q${f(hw * .56)} ${f(L * .6)} ${f(e * .62)} ${f(L + 1.4)}" fill="none" stroke="#fff" stroke-opacity=".2" stroke-width="1.3" stroke-linecap="round"/>
        <path d="M${f(-hw)} -4Q0 3 ${f(hw)} -4Q${f(hw + .6)} -.4 ${f(hw - 1.4)} 1.4Q${f(hw * .4)} 4.2 0 4.8Q${f(-hw * .4)} 4.2 ${f(-hw + 1.4)} 1.4Q${f(-hw - .6)} -.4 ${f(-hw)} -4Z" fill="#8E9BB3" ${OUT(1.8)}/><path d="M${f(-hw + 3)} -1.6Q0 3.2 ${f(hw - 3)} -1.6" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="1" stroke-linecap="round"/>
        ${bolt(0, 5.4, .8, "#FFD35A")}`; }},
    // Seraph: a stole of white feathers fanned round the neck
    {id: "set-featherstole", name: "Feather Stole", reach: 4.4, def: "#FFFFFF", icon: [-8, .85], art: hw => {
      // soft rounded feathers hanging in two overlapping rows round the neck, a gold clasp in the middle
      const plume = (x, y, a, l, w, fill) => `<g transform="translate(${x} ${y}) rotate(${a})"><path d="M0 0Q${-w} ${f(l * .35)} ${f(-w * .5)} ${f(l * .8)}Q0 ${f(l * 1.05)} ${f(w * .5)} ${f(l * .8)}Q${w} ${f(l * .35)} 0 0Z" ${fill} ${OUT(1.2)}/><path d="M0 1V${f(l * .7)}" stroke="#D6CCE6" stroke-width=".7" stroke-linecap="round"/></g>`;
      const back = along(hw, -2.4, 3.6, Math.max(6, Math.round(hw / 3.6)), .98), front = along(hw, -.6, 4.2, Math.max(5, Math.round(hw / 3.6)), .82);
      return `${back.map(([x, y]) => plume(x, y, f(-(x / hw) * 26), 9, 3.4, `fill="#EEE8F7"`)).join("")}${front.map(([x, y]) => plume(x, y, f(-(x / hw) * 22), 8, 3.2, WF)).join("")}<circle cx="0" cy="${ny(hw, -.6, 4.2, 0)}" r="2.2" fill="${GOLD}" ${OUT(1)}/><circle cx="-.6" cy="${f(ny(hw, -.6, 4.2, 0) - .6)}" r=".7" fill="#fff"/>`; }},
    // Imp: a black collar with silver spikes and a red gem
    {id: "set-spikecollar", name: "Spiked Collar", def: "#2B2233", icon: [-8, .85], art: hw => {
      const pts = along(hw, 2.2, 3.2, Math.max(5, Math.round(hw / 3.4)), .82);
      return `${band(hw, -3.6, 3, 2.4, 3.2, WF, 2.2)}${pts.map(([x, y]) => `<path d="M${f(+x - 1.6)} ${y}L${x} ${f(+y + 4)}L${f(+x + 1.6)} ${y}Z" fill="${SILVER}" ${OUT(.9)}/>`).join("")}${gem(0, ny(hw, -.6, 3.1, 0), 1.8, "#E5484D", .8)}`; }},
    // Jester: a pointed collar in two colours, a bell on every point
    {id: "set-jestercollar", name: "Bell Collar of Points", def: "#8E3FD1", anim: true, icon: [-8, .85], art: hw => {
      const n = Math.max(5, Math.round(hw / 4)), pts = along(hw, -1, 3.6, n, .9);
      return `${pts.map(([x, y], i) => `<path d="M${f(+x - 3.4)} ${f(+y - 2)}L${x} ${f(+y + 7)}L${f(+x + 3.4)} ${f(+y - 2)}Z" ${i % 2 ? `fill="${GOLD}"` : WF} ${OUT(1.4)}/>`).join("")}${band(hw, -4, 3, -.6, 3.2, `fill="#2B2233"`, 1.8)}${pts.map(([x, y], i) => `<g transform="translate(${x} ${f(+y + 7)})">${A("swing", bell(0, 1.6, 1.5), `animation-duration:${1 + (i % 3) * .2}s;animation-delay:${-i * .3}s`)}</g>`).join("")}`; }},
    // Candy: a stretchy candy necklace in pastel beads
    {id: "set-candybeads", name: "Candy Necklace", def: "#FF9AC8", icon: [-10, .85], art: hw => {
      const n = Math.max(9, Math.round(hw / 2.3)), C = ["var(--cp-wear,#FF9AC8)", "#9AD8FF", "#FFE07A", "#B7F0C0", "#D7B8FF"];
      return `${along(hw, -1.4, 5.4, n, .9).map(([x, y], i) => `<ellipse cx="${x}" cy="${y}" rx="2" ry="1.6" ${i % 5 ? `fill="${C[i % 5]}"` : `style="fill:${C[0]}"`} ${OUT(.9)}/><path d="M${f(+x - .9)} ${y}H${f(+x + .9)}" stroke="#fff" stroke-opacity=".7" stroke-width=".6"/>`).join("")}`; }}
  );
  CHEST.push(
    // Dragonrider: a speckled egg with a glowing crack
    {id: "set-dragonegg", name: "Dragon Egg", at: "mid", def: "#2E8C7A", anim: true, art: () =>
      `<path d="M0 -9Q6 -8 6.6 1Q6.6 8.6 0 8.6Q-6.6 8.6 -6.6 1Q-6 -8 0 -9Z" ${WF} ${OUT(1.6)}/>${[[-3, -3, 1], [2.6, -5, .8], [3.4, 2, 1.1], [-2.4, 4, .8], [0, 0, .7]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" opacity=".35"/>`).join("")}
      ${A("glow", `<path d="M-5.4 -1L-2.6 1.4L-.4 -1.6L2.2 1.6L5.4 -.6" fill="none" stroke="#FFB347" stroke-width="2.4" stroke-linejoin="round" opacity=".7"/>`, "animation-duration:1.6s")}<path d="M-5.4 -1L-2.6 1.4L-.4 -1.6L2.2 1.6L5.4 -.6" fill="none" stroke="#FFE07A" stroke-width="1" stroke-linejoin="round"/><path d="M-3.4 -6q1.4 -1.6 3 -1.6" fill="none" stroke="#fff" stroke-width=".9" stroke-linecap="round"/>`},
    // Pixie: a firefly glowing in a little jar
    {id: "set-fireflyjar", name: "Firefly in a Jar", at: "pin", def: "#FFE07A", anim: true, art: () =>
      `<path d="M-5.4 -5H5.4V6Q5.4 8.4 3 8.4H-3Q-5.4 8.4 -5.4 6Z" fill="#E6F7FF" fill-opacity=".55" ${OUT(1.5)}/><rect x="-6" y="-8.6" width="12" height="3.6" rx="1" fill="#B07A45" ${OUT(1.2)}/><path d="M-4 -8.6Q0 -11 4 -8.6" fill="none" stroke="${INK}" stroke-width=".8"/>
      ${A("bob", `${A("glow", `<circle cx="0" cy="1.6" r="3.6" ${WF} opacity=".7"/>`, "animation-duration:1.4s")}<circle cx="0" cy="1.6" r="1.3" ${WF} ${OUT(.6)}/><ellipse cx="-1.3" cy=".4" rx="1" ry=".6" fill="#fff" opacity=".8"/><ellipse cx="1.3" cy=".4" rx="1" ry=".6" fill="#fff" opacity=".8"/>`, "animation-duration:2s")}<path d="M-3.8 -3.4V4" stroke="#fff" stroke-opacity=".7" stroke-width=".9" stroke-linecap="round"/>`},
    // Tide: a golden trident
    {id: "set-trident", name: "Golden Trident", at: "pin", def: "#F5C542", art: () =>
      `<g transform="rotate(20)">${line2("M0 -4V11", 1.4, WS("#F5C542"))}${line2("M-4.6 -9.6V-4.6Q-4.6 -2.6 0 -2.6Q4.6 -2.6 4.6 -4.6V-9.6M0 -11V-3", 1.4, WS("#F5C542"))}${[-4.6, 0, 4.6].map(x => `<path d="M${f(x - 1.4)} ${x ? -9 : -10.4}L${x} ${x ? -11.6 : -13}L${f(x + 1.4)} ${x ? -9 : -10.4}Z" fill="${GOLD}" ${OUT(.8)}/>`).join("")}${pearl(0, -1.4, 1.3)}</g>`},
    // Paladin: a heater shield with a rising sun
    {id: "set-sunshield", name: "Sunrise Shield", at: "mid", def: "#FFFFFF", anim: true, art: () =>
      `<path d="M-7.4 -8.4H7.4V0Q7.4 6.6 0 9.6Q-7.4 6.6 -7.4 0Z" ${WF} ${OUT(1.6)}/><path d="M-7.4 -8.4H7.4V0Q7.4 6.6 0 9.6Q-7.4 6.6 -7.4 0Z" fill="none" stroke="${GOLD}" stroke-width="1" transform="scale(.82)"/><clipPath id="cpsShd"><path d="M-7.4 -8.4H7.4V0Q7.4 6.6 0 9.6Q-7.4 6.6 -7.4 0Z"/></clipPath>
      <g clip-path="url(#cpsShd)">${[-60, -30, 0, 30, 60].map(a => `<path d="M0 2L${f(12 * Math.sin(a * Math.PI / 180))} ${f(2 - 12 * Math.cos(a * Math.PI / 180))}" stroke="#FFD35A" stroke-width="1.4"/>`).join("")}<path d="M-4 2A4 4 0 0 1 4 2Z" fill="#FFB347" ${OUT(.8)}/><path d="M-8 2H8" stroke="#E5484D" stroke-width="1.2"/>${A("shimmer", `<path d="M-1 -10H1.4L-1 12H-3.4Z" fill="#fff" opacity=".6"/>`, "--sh:9px")}</g>`},
    // Witch: a round potion bottle, cork, purple brew bubbling
    {id: "set-potionpin", name: "Bubbling Potion", at: "pin", def: "#A35BFF", anim: true, art: () =>
      `<clipPath id="cpsPot"><circle cx="0" cy="2.4" r="6"/></clipPath><circle cx="0" cy="2.4" r="6" fill="#EEF7FF" fill-opacity=".7"/><g clip-path="url(#cpsPot)"><path d="M-7 1.4Q0 -.4 7 1.4V10H-7Z" ${WF}/>${[-2, 1.6].map((x, i) => `<g transform="translate(${x} 6)">${A("rise", `<circle r="${.8 + i * .3}" fill="#fff" opacity=".85"/>`, `animation-delay:${-i * .7}s`)}</g>`).join("")}</g><circle cx="0" cy="2.4" r="6" fill="none" ${OUT(1.5)}/>
      <rect x="-2" y="-6.4" width="4" height="4" fill="#EEF7FF" ${OUT(1.2)}/><rect x="-2.4" y="-9" width="4.8" height="3" rx="1" fill="#B07A45" ${OUT(1)}/><path d="M-3.4 .4q.8 -1.8 2.6 -2.2" fill="none" stroke="#fff" stroke-width=".9" stroke-linecap="round"/>`},
    // Storm: lightning caught in a glass orb
    {id: "set-stormorb", name: "Bottled Lightning", at: "mid", def: "#5A95FF", anim: true, art: () =>
      `<circle r="7.6" fill="#1E2A5A" fill-opacity=".85" ${OUT(1.6)}/>${A("arc", `<path d="M-1 -6.6L-3 -1.4L.6 -.8L-1.8 5.4M.6 -.8L4 2.6" fill="none" stroke="#BFE9FF" stroke-width="1.1" stroke-linejoin="round"/>`, "animation:cpa-arc 1.9s linear infinite")}${A("glow", `<circle r="5" ${WF} opacity=".35"/>`, "animation-duration:1.9s")}<path d="M-4.6 -4q1.6 -2 4 -2.4" fill="none" stroke="#fff" stroke-width="1" stroke-linecap="round"/><path d="M-3.6 7H3.6L3 9.4H-3Z" fill="${BRASS}" ${OUT(1)}/>`},
    // Seraph: an eight-pointed radiant star
    {id: "set-radiantstar", name: "Radiant Star", at: "mid", def: "#FFE07A", anim: true, art: () => { let p = ""; for (let i = 0; i < 16; i++) { const a = -Math.PI / 2 + i * Math.PI / 8, q = i % 2 ? 3.4 : (i % 4 ? 6.6 : 9.4); p += (i ? "L" : "M") + f(q * Math.cos(a)) + " " + f(q * Math.sin(a)); }
      return `${A("glow", `<circle r="8" ${WF} opacity=".3"/>`, "animation-duration:2.4s")}<path d="${p}Z" ${WF} ${OUT(1.4)}/><circle r="2.4" fill="#fff" ${OUT(.8)}/>${A("gemglint", spark(-1, -1, 2.6), "animation-delay:-2s")}`; }},
    // Imp: a little pitchfork
    {id: "set-pitchfork", name: "Tiny Pitchfork", at: "pin", def: "#D93A2F", art: () =>
      `<g transform="rotate(-20)">${line2("M0 -4V10", 1.4, "#6B4A2F")}<path d="M-4.4 -10V-5Q-4.4 -3 0 -3Q4.4 -3 4.4 -5V-10M0 -11V-3" fill="none" stroke="${INK}" stroke-width="3.2" stroke-linecap="round"/><path d="M-4.4 -10V-5Q-4.4 -3 0 -3Q4.4 -3 4.4 -5V-10M0 -11V-3" fill="none" ${WS("#D93A2F")} stroke-width="1.4" stroke-linecap="round"/><path d="M-1.6 9.4L0 12.4L1.6 9.4Z" ${WF} ${OUT(.8)}/></g>`},
    // Jester: a fan of playing cards
    {id: "set-cardfan", name: "Fan of Cards", at: "pin", def: "#E5484D", art: () =>
      `${[[-22, "#fff", "♠", INK], [0, "#fff", "♥", "var(--cp-wear,#E5484D)"], [22, "#fff", "♦", "var(--cp-wear,#E5484D)"]].map(([a, c, s, col]) => `<g transform="rotate(${a} 0 8)"><rect x="-4" y="-7" width="8" height="11" rx="1.2" fill="${c}" ${OUT(1.2)}/><text x="0" y="1.4" text-anchor="middle" font-family="Arial,sans-serif" font-size="6" style="fill:${col}">${s}</text></g>`).join("")}`},
    // Candy: a wrapped sweet with twisted ends
    {id: "set-wrappedsweet", name: "Wrapped Sweet", at: "pin", def: "#FF5C8A", art: () =>
      `<path d="M-5 0L-10 -4.4L-9 0L-10 4.4Z" ${WF} ${OUT(1.2)}/><path d="M5 0L10 -4.4L9 0L10 4.4Z" ${WF} ${OUT(1.2)}/><ellipse rx="5.6" ry="4.6" ${WF} ${OUT(1.4)}/><clipPath id="cpsSwt"><ellipse rx="5.6" ry="4.6"/></clipPath><g clip-path="url(#cpsSwt)">${[-6, -2, 2, 6].map(x => `<path d="M${x} -6L${x + 3} 6" stroke="#fff" stroke-width="1.4"/>`).join("")}</g><path d="M-3 -2.4q1 -1.2 2.6 -1.2" fill="none" stroke="#fff" stroke-width=".9" stroke-linecap="round"/>`}
  );

  // the sets in 98-comp-sets-*.js: each adds its sets to COMP_SETS and a function to COMP_SET_PARTS that draws their pieces
  // with the same kit ({head, face, neck, chest}, each a list like the ones above)
  COMP_SET_PARTS.forEach(fn => { const p = fn(K, COMP_SET_KIT(K)) || {}; HEAD.push(...(p.head || [])); FACE.push(...(p.face || [])); NECK.push(...(p.neck || [])); CHEST.push(...(p.chest || [])); });
  const SET_OF = {}; COMP_SETS.forEach(s => s.pieces.forEach(id => { SET_OF[id] = s.id; }));
  const mark = (list, slot) => list.forEach(a => { a.slot = slot; a.rarity = "legendary"; a.set = SET_OF[a.id]; a.gift = true; const st = COMP_SETS.find(x => x.id === a.set); a.giftNote = `part of the ${st ? st.name : "Signature"} set, free with Studyboard Pro or 100 Studyboard Bucks in the wardrobe's Sets tab`; });
  mark(HEAD, "head"); mark(FACE, "face"); mark(NECK, "neck"); mark(CHEST, "chest");
  // each set's pieces in order, with their names, places and colours (for the store)
  const ALL = HEAD.concat(FACE, NECK, CHEST);
  COMP_SETS.forEach(st => { st.items = st.pieces.map(id => ALL.find(a => a.id === id)).filter(Boolean).map(a => ({id: a.id, name: a.name, slot: a.slot, def: a.def, anim: !!a.anim})); });
  return HEAD.concat(FACE, NECK, CHEST);
}
// the sets' list, for the store and the wardrobe review tool (tools/companion-wear-review.js)
try { window.SB_COMP_SETS = COMP_SETS; } catch (e) {}
