// -- batch diner
// ---------- drawing helpers (every shape winds the same way, so shapes in one fill add up instead of cutting holes) ----------
function diner_area(p) { var s = 0; for (var i = 0; i < p.length; i++) { var a = p[i], b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1]; } return s; }
function diner_pg(p) { return poly(diner_area(p) < 0 ? p.slice().reverse() : p); }
function diner_e(x, y, rx, ry) { if (rx <= 0 || ry <= 0) return ''; return 'M' + PT(x - rx, y) + ' a' + n1(rx) + ' ' + n1(ry) + ' 0 1 1 ' + n1(2 * rx) + ' 0 a' + n1(rx) + ' ' + n1(ry) + ' 0 1 1 ' + n1(-2 * rx) + ' 0 Z '; }
function diner_c(x, y, r) { return diner_e(x, y, r, r); }
function diner_r(x, y, w, h) { if (w <= 0 || h <= 0) return ''; return rect(x, y, w, h); }
function diner_rr(x, y, w, h, r) { if (w <= 0 || h <= 0) return ''; return rrect(x, y, w, h, r == null ? Math.min(w, h) * 0.2 : r); }
// a hole: wound the other way, so it cuts through the shapes of its own fill
function diner_hole(x, y, w, h) { return 'M' + PT(x, y) + ' v' + n1(h) + ' h' + n1(w) + ' v' + n1(-h) + ' Z '; }
// a thick line from (x1, y1) to (x2, y2), w wide, with round ends
function diner_bar(x1, y1, x2, y2, w) { var dx = x2 - x1, dy = y2 - y1, l = Math.sqrt(dx * dx + dy * dy) || 1, nx = -dy / l * w / 2, ny = dx / l * w / 2;
  return diner_pg([[x1 + nx, y1 + ny], [x2 + nx, y2 + ny], [x2 - nx, y2 - ny], [x1 - nx, y1 - ny]]) + diner_c(x1, y1, w / 2) + diner_c(x2, y2, w / 2); }
function diner_tube(pts, w) { var o = ''; for (var i = 1; i < pts.length; i++) o += diner_bar(pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1], w); return o; }
// points along an arc round (cx, cy), from angle a0 to a1 (radians, 0 = right, y down)
function diner_arc(cx, cy, rx, ry, a0, a1, n) { var o = []; for (var i = 0; i <= n; i++) { var a = a0 + (a1 - a0) * i / n; o.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]); } return o; }
// an arch-topped box: x0..x1 wide, its round top at y0, down to y1
function diner_archBox(x0, y0, x1, y1) { var r = (x1 - x0) / 2; return diner_pg([[x0, y1]].concat(diner_arc(x0 + r, y0 + r, r, r, Math.PI, Math.PI * 2, 18), [[x1, y1]])); }
// a layer's fills from a list of [path, colour] in drawing order; neighbours of one colour share a fill. The layer's 32 fills
// (a..p then A..P) come first; the rest go, still in order, into the layer's raw SVG, which is drawn after them
function diner_paint(L, list) { var keys = 'abcdefghijklmnopABCDEFGHIJKLMNOP', j = 0, last = null, extra = [];
  list.forEach(function (it) { if (!it[0]) return; if (last && last.c === it[1]) { last.d += it[0]; return; } var k = keys[j++];
    if (!k) { last = {d: it[0], c: it[1]}; extra.push(last); return; }
    if (!L[k]) L[k] = E(); L[k].d = it[0]; L[k].c = it[1]; last = L[k]; });
  if (extra.length) L.raw = (L.raw || '') + extra.map(function (f) { return '<path d="' + f.d + '" fill="' + f.c + '"/>'; }).join(''); }
// block letters on a 4 x 6 grid, as polylines, for the neon sign, the menu and the roadside sign
var diner_FONT = {
  A: [[[0, 6], [0, 1.6], [1.6, 0], [2.4, 0], [4, 1.6], [4, 6]], [[0, 3.6], [4, 3.6]]],
  D: [[[0, 0], [2.4, 0], [4, 1.6], [4, 4.4], [2.4, 6], [0, 6], [0, 0]]],
  E: [[[4, 0], [0, 0], [0, 6], [4, 6]], [[0, 3], [3, 3]]],
  I: [[[0.6, 0], [0.6, 6]]],
  M: [[[0, 6], [0, 0], [2, 3.2], [4, 0], [4, 6]]],
  N: [[[0, 6], [0, 0], [4, 6], [4, 0]]],
  O: [[[1.2, 0], [2.8, 0], [4, 1.2], [4, 4.8], [2.8, 6], [1.2, 6], [0, 4.8], [0, 1.2], [1.2, 0]]],
  P: [[[0, 6], [0, 0], [3, 0], [4, 1], [4, 2], [3, 3], [0, 3]]],
  R: [[[0, 6], [0, 0], [3, 0], [4, 1], [4, 2], [3, 3], [0, 3]], [[2, 3], [4, 6]]],
  T: [[[0, 0], [4, 0]], [[2, 0], [2, 6]]],
  U: [[[0, 0], [0, 4.8], [1.2, 6], [2.8, 6], [4, 4.8], [4, 0]]],
  S: [[[4, 0.8], [3.2, 0], [0.8, 0], [0, 0.8], [0, 2.2], [0.8, 3], [3.2, 3], [4, 3.8], [4, 5.2], [3.2, 6], [0.8, 6], [0, 5.2]]],
  L: [[[0, 0], [0, 6], [4, 6]]],
  C: [[[4, 0.8], [3.2, 0], [0.8, 0], [0, 0.8], [0, 5.2], [0.8, 6], [3.2, 6], [4, 5.2]]],
  K: [[[0, 0], [0, 6]], [[4, 0], [0, 3.6]], [[1.4, 2.6], [4, 6]]],
  1: [[[0.8, 1.2], [2.2, 0], [2.2, 6]]],
  5: [[[4, 0], [0, 0], [0, 2.8], [3.2, 2.8], [4, 3.6], [4, 5.2], [3.2, 6], [0, 6]]],
  6: [[[3.6, 0], [0.8, 0], [0, 0.8], [0, 5.2], [0.8, 6], [3.2, 6], [4, 5.2], [4, 3.8], [3.2, 3], [0, 3]]],
  9: [[[4, 3], [0.8, 3], [0, 2.2], [0, 0.8], [0.8, 0], [3.2, 0], [4, 0.8], [4, 5.2], [3.2, 6], [0.4, 6]]]
};
// a word's polylines: its top left corner at (x, y), letters h tall
function diner_word(s, x, y, h) { var u = h / 6, out = [], cx = x;
  s.split('').forEach(function (ch) { var g = diner_FONT[ch]; if (g) g.forEach(function (pl) { out.push(pl.map(function (p) { return [cx + p[0] * u, y + p[1] * u]; })); }); cx += (ch === 'I' ? 2.6 : 5.4) * u; });
  return out; }
function diner_wordW(s, h) { var u = h / 6, w = 0; s.split('').forEach(function (ch) { w += (ch === 'I' ? 2.6 : 5.4) * u; }); return w - 1.4 * u; }
function diner_text(s, x, y, h, w) { var o = ''; diner_word(s, x, y, h).forEach(function (pl) { o += diner_tube(pl, w); }); return o; }

// ---------- the colours ----------
var diner_C = {
  L: {ceil: '#F7EEDF', ceilTrim: '#CBD4DC', tube: '#FF5FA2', tubeCore: '#FFE0EE', wall: '#F5A8C4', wallPat: '#FAC6D9', wallPat2: '#2FA9A6', rail: '#E2E8EE', railDk: '#9AA7B3', chkA: '#2A2A32', chkB: '#FFFFFF',
    wains: '#3BB7B0', wainsHi: '#6ACFC9', wainsDk: '#2A9690', base: '#2A2A32',
    sky: ['#7FC6EE', '#98D3F1', '#B4E0F2', '#D2EBEF', '#F3E6C8'], sun: '#FFE08A', sunBand: '#FFC25A', cloud: '#FFFFFF', star: '#FFFFFF',
    mesaFar: '#ECB48A', mesa: '#D9814E', mesaSh: '#B9623C', ground: '#EBCB94', groundDk: '#DDB57A', road: '#6E6E78', roadLine: '#FFE27A', cactus: '#4F9A5C', cactusDk: '#3A7A46',
    pole: '#6A5A4E', signBd: '#2C3E8C', signTx: '#FFFFFF', arrow: '#FF5A4E', bulb: '#FFE9A8',
    frame: '#E5EAEF', frameDk: '#9DA9B5', blind: '#FBF7EE', blindLn: '#DDD3C0', openBd: '#2A2238', openTx: '#FF6FA8',
    board: '#27272E', boardFr: '#CCD4DB', menuTx: '#FFFFFF', menuDim: 'rgba(255,255,255,0.55)', price: '#FFD35C', menuPink: '#FF8FB4',
    kitchen: '#E6EAEE', kTile: '#CDD5DC', hood: '#A9B4BE', hoodDk: '#86929E', ticket: '#FFFDF4', ticketTx: '#C9C0B0', lamp: '#FF9A3A',
    sill: '#CBD3DA', sillDk: '#8E9BA7', plate: '#FFFFFF', bun: '#E9A24E', patty: '#7A3E22', lettuce: '#6CC04A', fries: '#FFCC3A', bell: '#F2C23A', bellDk: '#C8932A',
    face: '#F6D2B0', hat: '#FFFFFF', hatLn: '#D6DCE2', cook: '#FFFFFF',
    clockFace: '#FFF6E2', spike: '#E2B23A', spikeDk: '#2B2B33', hand: '#2B2B33',
    steel: '#CDD5DC', steelDk: '#8F9BA7', steelHi: '#F4F7FA', urn: '#D9DFE5', mixer: '#7FD3BE', mixerDk: '#4FA890', cup: '#E6ECF0',
    jkWood: '#C2703A', jkWoodDk: '#93502A', jkCream: '#FFF2D8', jkGlass: '#2A2D3A', jkGrille: '#3A3D4A', jkSlat: '#C9D2DA', jkTitle: '#FFFFFF', jkTitleTx: '#E0566A',
    arch: ['#FF5A6A', '#FFA03A', '#FFE05A', '#5AD08A', '#4AB6F2', '#B07AF2'], vinyl: '#16161C', label: '#FF5A6A',
    signBoard: '#22263A', signFr: '#D6DDE4', neon: '#FF4F9A', neonCore: '#FFE3F0', neon2: '#2FD2E6', neon2Core: '#DFFBFF',
    ctTop: '#FDEAF1', ctTopDk: '#F2D3DF', boom: ['#2FA9A6', '#2B2B33', '#F2C23A', '#FF7FA8'], edge: '#E9EEF2', edgeDk: '#A2AEB9', front: '#F8F4EC', frontDk: '#E4DCCC', frontStripe: '#3BB7B0', kick: '#2A8F8A',
    cush: '#2A9F9B', cushTop: '#3FBDB8', cushHi: '#A2E8E3', chrome: '#DDE4EA', chromeDk: '#8F9CA8', shadow: 'rgba(40,30,40,0.18)',
    flA: '#FAF6EC', flB: '#2A2A32', shake: '#FFA9C4', shakeDk: '#F27FA6', cream: '#FFFFFF', creamSh: '#F0E6EA', cherry: '#E0203A', glass: 'rgba(255,255,255,0.55)', glassHi: 'rgba(255,255,255,0.85)', straw: '#FFFFFF', strawSt: '#FF4F6A',
    mug: '#FFFFFF', coffee: '#5A3420', ketchup: '#D9282E', mustard: '#F2C21E', napkin: '#FFFFFF', cake: '#FFC8D6', cakeLy: '#FFF4E6', cakeTop: '#FF8FAE', dome: 'rgba(255,255,255,0.35)', domeHi: 'rgba(255,255,255,0.8)',
    memFr: '#2E2A30', memMat: '#FFFDF6', memGold: '#F2C23A', memGoldDk: '#B8862A', memBack: '#22222A', plate: '#FFF3C8', plateBd: '#2A8F8A', plateTx: '#2A3A8C', pen: '#2FA9A6', penTx: '#FFFFFF', penStick: '#8A5A3A',
    gtr: '#F28A3A', gtrDk: '#B4502A', gtrEdge: '#5A2A18', gtrNeck: '#7A4A28', gtrGuard: '#FFF6E2', tin: '#FFF6E2', tinBd: '#2FA9A6', tinTx: '#E05A8E', phSky: '#A6DCEA', phGround: '#F2D9A8', phCar: '#FF7FA8', rec45: '#FFD35C'},
  D: {ceil: '#1A1B2A', ceilTrim: '#3A3E52', tube: '#FF4F9A', tubeCore: '#FFD8EA', wall: '#3E2034', wallPat: '#4C2A40', wallPat2: '#2A7A78', rail: '#5A6274', railDk: '#2E3444', chkA: '#121218', chkB: '#8C8EA0',
    wains: '#1C5654', wainsHi: '#256A68', wainsDk: '#144240', base: '#0E0E14',
    sky: ['#120E34', '#1C1442', '#2A1A50', '#3E2058', '#5E2A5E'], sun: '#F4ECD0', sunBand: '#D8CFB0', cloud: '#3A3460', star: '#FFF6E0',
    mesaFar: '#3E2A50', mesa: '#2E2040', mesaSh: '#221832', ground: '#2A2238', groundDk: '#221C30', road: '#1C1A26', roadLine: '#8A7A4A', cactus: '#1E3A34', cactusDk: '#16302A',
    pole: '#2A2430', signBd: '#1A2250', signTx: '#FFE7B0', arrow: '#FF4F6A', bulb: '#FFE08A',
    frame: '#5E6678', frameDk: '#2E3444', blind: '#3A3A4C', blindLn: '#2A2A3A', openBd: '#120E1E', openTx: '#FF5FA2',
    board: '#101016', boardFr: '#4E5668', menuTx: '#F4EEF8', menuDim: 'rgba(244,238,248,0.5)', price: '#FFD35C', menuPink: '#FF7FAE',
    kitchen: '#3A3F4E', kTile: '#30343F', hood: '#4A5262', hoodDk: '#383E4C', ticket: '#B8B2A4', ticketTx: '#9A9282', lamp: '#FF8A2A',
    sill: '#4E5666', sillDk: '#30363F', plate: '#B8B8C2', bun: '#B87A3A', patty: '#4A2616', lettuce: '#4A8A3A', fries: '#D8A82A', bell: '#D8A83A', bellDk: '#A07A22',
    face: '#B8967C', hat: '#C0C4CC', hatLn: '#A0A6B2', cook: '#B8BCC4',
    clockFace: '#BFB6A4', spike: '#C89A2A', spikeDk: '#0E0E14', hand: '#16161C',
    steel: '#4E5666', steelDk: '#30363F', steelHi: '#7A8496', urn: '#5A6272', mixer: '#3A7A6C', mixerDk: '#285A4E', cup: '#6A7484',
    jkWood: '#7A4224', jkWoodDk: '#56301A', jkCream: '#A89C88', jkGlass: '#12141C', jkGrille: '#1A1C24', jkSlat: '#4E5666', jkTitle: '#B0AA9C', jkTitleTx: '#A04050',
    arch: ['#FF4F6A', '#FF9A3A', '#FFD84A', '#4AD88A', '#3AB8FF', '#B47AFF'], vinyl: '#08080C', label: '#C83A50',
    signBoard: '#0E101C', signFr: '#4E5668', neon: '#FF4F9A', neonCore: '#FFE8F2', neon2: '#2FE0F2', neon2Core: '#E6FDFF',
    ctTop: '#6E6C78', ctTopDk: '#5A5866', boom: ['#2A8A88', '#121218', '#B8922A', '#B04A72'], edge: '#6A7284', edgeDk: '#3A4050', front: '#5E5C6A', frontDk: '#4A4856', frontStripe: '#2A8A88', kick: '#0E0E14',
    cush: '#1A6866', cushTop: '#24807C', cushHi: '#4FA8A2', chrome: '#7A8496', chromeDk: '#3E4656', shadow: 'rgba(0,0,0,0.35)',
    flA: '#6E7084', flB: '#121218', shake: '#C87A96', shakeDk: '#A85A7A', cream: '#C8C0C6', creamSh: '#A89EA6', cherry: '#B01A30', glass: 'rgba(200,210,240,0.3)', glassHi: 'rgba(230,236,255,0.55)', straw: '#D8D8E0', strawSt: '#C83A52',
    mug: '#B8B8C2', coffee: '#2A1810', ketchup: '#A01E24', mustard: '#B89018', napkin: '#C8C8D2', cake: '#B88A9A', cakeLy: '#C8BCAE', cakeTop: '#B85A7A', dome: 'rgba(200,210,240,0.2)', domeHi: 'rgba(230,236,255,0.5)',
    memFr: '#0E0E14', memMat: '#A8A298', memGold: '#C89A2A', memGoldDk: '#8A6420', memBack: '#121218', plate: '#B0A88A', plateBd: '#1E6A68', plateTx: '#2A3260', pen: '#1E7A78', penTx: '#D8D4DC', penStick: '#4A3020',
    gtr: '#B0602A', gtrDk: '#7A3A1E', gtrEdge: '#2A140C', gtrNeck: '#4A2C18', gtrGuard: '#A8A090', tin: '#A8A090', tinBd: '#1E7A78', tinTx: '#A84A70', phSky: '#4A6A80', phGround: '#8A7A60', phCar: '#B05A7A', rec45: '#B8962A'}
};

// ---------- where everything sits ----------
function diner_geo(W, H) {
  var ph = H > W;
  if (ph) return {ph: ph, S: 0.6, ceil: H * 0.04, win: [W * 0.05, H * 0.15, W * 0.6, H * 0.33], menu: [W * 0.66, H * 0.155, W * 0.96, H * 0.25], pass: [W * 0.665, H * 0.275, W * 0.955, H * 0.395],
    clock: [W * 0.84, H * 0.085, 20], sign: [W * 0.06, H * 0.055, W * 0.6, H * 0.118], juke: [W * 0.83, W * 0.27, H * 0.255], bb: H * 0.53, ct: H * 0.6, fl: H * 0.82, cx1: W * 0.66,
    stools: [0.13, 0.4], urn: W * 0.1, mixer: W * 0.45, items: {mug: W * 0.08, napkin: W * 0.27, shake: W * 0.43, cake: W * 0.58}};
  return {ph: ph, S: 1, ceil: H * 0.055, win: [W * 0.03, H * 0.13, W * 0.3, H * 0.47], menu: [W * 0.39, H * 0.095, W * 0.65, H * 0.245], pass: [W * 0.41, H * 0.285, W * 0.63, H * 0.49],
    clock: [W * 0.712, H * 0.32, 34], sign: [W * 0.765, H * 0.085, W * 0.975, H * 0.205], juke: [W * 0.865, W * 0.15, H * 0.5], bb: H * 0.53, ct: H * 0.6, fl: H * 0.85, cx1: W * 0.74,
    stools: [0.07, 0.2, 0.33, 0.46, 0.59], urn: W * 0.372, mixer: W * 0.672, items: {mug: W * 0.12, napkin: W * 0.255, shake: W * 0.4, cake: W * 0.55}};
}

// the memorabilia on the walls: [kind, x, y, w, h, text]
function diner_memoAt(W, H, ph) {
  if (ph) return [['pen', W * 0.06, H * 0.352, W * 0.25, H * 0.04, 'ROCK'], ['plate', W * 0.38, H * 0.352, W * 0.17, H * 0.036, '1956'], ['photo', W * 0.45, H * 0.402, W * 0.1, H * 0.044],
    ['gold', W * 0.66, H * 0.42, W * 0.14, H * 0.072], ['gtr', W * 0.86, H * 0.405, W * 0.08, H * 0.105], ['rec', W * 0.16, H * 0.455, W * 0.049, 0], ['hubcap', W * 0.29, H * 0.468, W * 0.042, 0]];
  return [['photo', W * 0.316, H * 0.145, W * 0.058, H * 0.068], ['gold', W * 0.321, H * 0.237, W * 0.048, H * 0.085], ['plate', W * 0.314, H * 0.345, W * 0.062, H * 0.042, '1956'],
    ['rec', W * 0.33, H * 0.43, W * 0.016, 0], ['poster', W * 0.705, H * 0.112, W * 0.046, H * 0.092], ['pen', W * 0.785, H * 0.232, W * 0.1, H * 0.054, 'ROCK'], ['shield', W * 0.898, H * 0.212, W * 0.054, H * 0.088],
    ['gtr', W * 0.944, H * 0.302, W * 0.046, H * 0.178], ['tin', W * 0.715, H * 0.415, W * 0.068, H * 0.04, 'MALTS'], ['skates', W * 0.753, H * 0.55, W * 0.036, H * 0.13],
    ['ad', W * 0.944, H * 0.55, W * 0.046, H * 0.09], ['hubcap', W * 0.967, H * 0.71, W * 0.018, 0]];
}
// a framed thing on the wall, pushed onto list B
function diner_memo(B, m, C, S) {
  var t = m[0], x = m[1], y = m[2], w = m[3], h = m[4], f, k, o2;
  var nail = function (nx, ny) { B.push([diner_c(nx, ny, 1.6 * S + 0.5), C.railDk]); };
  var word = function (s, cx, cy, th, col) { var tw = diner_wordW(s, th); B.push([diner_text(s, cx - tw / 2, cy - th / 2, th, Math.max(1, th * 0.17)), col]); };
  if (t === 'photo') { f = 3 * S + 1.4; B.push([diner_r(x, y, w, h), C.memFr], [diner_r(x + f, y + f, w - 2 * f, h - 2 * f), C.memMat]);
    var px = x + f * 2, py = y + f * 2, pw = w - 4 * f, phh = h - 4 * f; B.push([diner_r(px, py, pw, phh * 0.62), C.phSky], [diner_r(px, py + phh * 0.62, pw, phh * 0.38), C.phGround], [diner_c(px + pw * 0.76, py + phh * 0.24, phh * 0.11), C.memMat]);
    var cp = diner_carParts(pw / 104, px + pw * 0.5, py + phh * 0.86); B.push([cp.body + cp.fin, C.phCar], [cp.top + cp.trim, C.memMat], [cp.glass + cp.tyre, C.memFr]); }
  else if (t === 'poster') { f = 3 * S + 1.4; var pcx = x + w * 0.5, pby = y + h - f; B.push([diner_r(x, y, w, h), C.memFr], [diner_r(x + f, y + f, w - 2 * f, h - 2 * f), C.memGold], [diner_c(pcx, y + h * 0.42, w * 0.34), C.tin]);
    B.push([diner_c(pcx - w * 0.06, y + h * 0.3, w * 0.11) + diner_e(pcx - w * 0.08, y + h * 0.2, w * 0.15, w * 0.07) + diner_pg([[pcx - w * 0.22, pby], [pcx - w * 0.2, y + h * 0.5], [pcx - w * 0.06, y + h * 0.41], [pcx + w * 0.08, y + h * 0.5], [pcx + w * 0.1, pby]])
      + diner_bar(pcx + w * 0.02, y + h * 0.46, pcx + w * 0.16, y + h * 0.38, w * 0.07) + diner_r(pcx + w * 0.17, y + h * 0.34, w * 0.03, pby - y - h * 0.34) + diner_e(pcx + w * 0.185, y + h * 0.33, w * 0.05, w * 0.07) + diner_r(pcx + w * 0.08, pby - w * 0.04, w * 0.2, w * 0.04), C.memBack]);
    B.push([diner_r(x + f, y + h * 0.78, w - 2 * f, h * 0.1), C.tinTx]); }
  else if (t === 'shield') { var sh = function (i) { var cx2 = x + w / 2, cy2 = y + h / 2; return diner_pg([[x, y + h * 0.12], [x + w * 0.14, y], [x + w * 0.5, y + h * 0.07], [x + w * 0.86, y], [x + w, y + h * 0.12], [x + w * 0.95, y + h * 0.62], [x + w * 0.5, y + h], [x + w * 0.05, y + h * 0.62]].map(function (q) { return [cx2 + (q[0] - cx2) * i, cy2 + (q[1] - cy2) * i]; })); };
    nail(x + w / 2, y - 3 * S); B.push([sh(1), C.memFr], [sh(0.86), C.memMat], [diner_r(x + w * 0.12, y + h * 0.3, w * 0.76, 1.4 * S + 0.4), C.memFr]); word('ROUTE', x + w / 2, y + h * 0.2, h * 0.11, C.memFr); word('66', x + w / 2, y + h * 0.56, h * 0.34, C.memFr); }
  else if (t === 'skates') { var kx = x + w / 2, boot = function (bx, by, bw2, bh) { B.push([diner_pg([[bx, by], [bx + bw2 * 0.5, by], [bx + bw2 * 0.55, by + bh * 0.55], [bx + bw2, by + bh * 0.68], [bx + bw2, by + bh * 0.86], [bx, by + bh * 0.86]]), C.memMat], [diner_r(bx - bw2 * 0.04, by + bh * 0.82, bw2 * 1.08, bh * 0.08), C.tinTx], [diner_r(bx + bw2 * 0.12, by + bh * 0.08, bw2 * 0.28, bh * 0.04) + diner_r(bx + bw2 * 0.12, by + bh * 0.22, bw2 * 0.28, bh * 0.04) + diner_r(bx + bw2 * 0.12, by + bh * 0.36, bw2 * 0.28, bh * 0.04), C.tinTx], [diner_c(bx + bw2 * 0.18, by + bh * 0.95, bh * 0.07) + diner_c(bx + bw2 * 0.82, by + bh * 0.95, bh * 0.07), C.pen]); };
    B.push([diner_tube([[x + w * 0.2, y + h * 0.3], [kx, y], [x + w * 0.62, y + h * 0.42]], 1 * S + 0.4), C.memFr]); nail(kx, y); boot(x - w * 0.02, y + h * 0.3, w * 0.5, h * 0.52); boot(x + w * 0.44, y + h * 0.42, w * 0.5, h * 0.52); }
  else if (t === 'ad') { f = 3 * S + 1.4; var bx2 = x + w / 2, bt = y + h * 0.12, bb2 = y + h * 0.72, bw3 = w * 0.15;
    B.push([diner_r(x, y, w, h), C.memFr], [diner_r(x + f, y + f, w - 2 * f, h - 2 * f), C.phSky], [diner_c(bx2, y + h * 0.42, w * 0.32), C.memMat]);
    var bp2 = [[0, 0.22], [0.2, 0.26], [0.42, 0.95], [0.56, 1], [0.68, 0.72], [0.82, 0.98], [0.96, 0.9], [1, 0.8]], bl = [], br = [];
    bp2.forEach(function (q) { var yy2 = bt + (bb2 - bt) * q[0]; br.push([bx2 + bw3 * q[1], yy2]); bl.unshift([bx2 - bw3 * q[1], yy2]); });
    B.push([diner_pg(br.concat(bl)), C.coffee], [diner_r(bx2 - bw3 * 0.3, bt - h * 0.035, bw3 * 0.6, h * 0.04), C.ketchup], [diner_r(bx2 - bw3 * 0.62, bt + (bb2 - bt) * 0.48, bw3 * 0.16, (bb2 - bt) * 0.36), C.glassHi]);
    B.push([diner_r(x + f, y + h * 0.76, w - 2 * f, h * 0.16), C.memMat]); word('SODA', x + w / 2, y + h * 0.84, h * 0.09, C.tinTx); }
  else if (t === 'hubcap') { nail(x, y - w * 1.3); B.push([diner_c(x, y, w), C.chromeDk], [diner_c(x, y, w * 0.88), C.chrome]);
    o2 = ''; for (k = 0; k < 6; k++) { var a3 = k / 6 * Math.PI * 2; o2 += diner_bar(x + Math.cos(a3) * w * 0.26, y + Math.sin(a3) * w * 0.26, x + Math.cos(a3) * w * 0.7, y + Math.sin(a3) * w * 0.7, w * 0.08); }
    B.push([o2 + diner_c(x, y, w * 0.26), C.chromeDk], [diner_c(x, y, w * 0.14), C.steelHi], [diner_e(x - w * 0.42, y - w * 0.42, w * 0.16, w * 0.07), C.steelHi]); }
  else if (t === 'gold') { f = 3 * S + 1.4; var r = Math.min(w, h * 0.8) * 0.36;
    B.push([diner_r(x, y, w, h), C.memGoldDk], [diner_r(x + f, y + f, w - 2 * f, h - 2 * f), C.memBack], [diner_c(x + w / 2, y + h * 0.42, r), C.memGold], [diner_c(x + w / 2, y + h * 0.42, r * 0.8) + diner_c(x + w / 2, y + h * 0.42, r * 0.56), C.memGoldDk],
      [diner_c(x + w / 2, y + h * 0.42, r * 0.74) + diner_c(x + w / 2, y + h * 0.42, r * 0.5), C.memGold], [diner_c(x + w / 2, y + h * 0.42, r * 0.3), C.tinTx], [diner_c(x + w / 2, y + h * 0.42, r * 0.06 + 0.6), C.memBack], [diner_r(x + w * 0.28, y + h * 0.8, w * 0.44, h * 0.07), C.memGold]); }
  else if (t === 'plate') { B.push([diner_rr(x, y, w, h, h * 0.18), C.plateBd], [diner_rr(x + 2 * S + 0.6, y + 2 * S + 0.6, w - 4 * S - 1.2, h - 4 * S - 1.2, h * 0.14), C.plate],
      [diner_c(x + w * 0.12, y + h * 0.26, 1.2 * S + 0.4) + diner_c(x + w * 0.88, y + h * 0.26, 1.2 * S + 0.4), C.plateBd]); word(m[5], x + w / 2, y + h * 0.56, h * 0.48, C.plateTx); }
  else if (t === 'rec') { nail(x, y - w * 1.4); B.push([diner_c(x, y, w), C.memBack], [diner_c(x, y, w * 0.82) + diner_c(x, y, w * 0.62), C.chkA], [diner_c(x, y, w * 0.4), C.rec45], [diner_c(x, y, w * 0.16), C.wall]); }
  else if (t === 'pen') { B.push([diner_r(x - 2 * S, y - h * 0.15, 3 * S + 0.6, h * 1.3), C.penStick], [diner_pg([[x, y], [x + w, y + h * 0.5], [x, y + h]]), C.pen], [diner_r(x, y, w * 0.08, h), C.penStick]);
    var th = h * 0.3, tw = diner_wordW(m[5], th); B.push([diner_text(m[5], x + w * 0.14, y + h * 0.5 - th / 2, th, Math.max(1, th * 0.17)), C.penTx]); }
  else if (t === 'tin') { B.push([diner_rr(x, y, w, h, h * 0.3), C.tinBd], [diner_rr(x + 2 * S + 0.6, y + 2 * S + 0.6, w - 4 * S - 1.2, h - 4 * S - 1.2, h * 0.24), C.tin]); word(m[5], x + w / 2, y + h * 0.5, h * 0.44, C.tinTx); }
  else if (t === 'gtr') { var cx = x + w / 2, by = y + h, bw = w / 2, e = 1.2 * S + 0.6, hd = h * 0.17, nk = h * 0.36, bt0 = y + hd + nk, nw = w * 0.13;
    var body = function (g) { return diner_e(cx, by - bw * 0.92, bw + g, bw * 0.92 + g) + diner_e(cx, bt0 + bw * 0.62, bw * 0.76 + g, bw * 0.66 + g) + diner_r(cx - bw * 0.7 - g, bt0 + bw * 0.6, bw * 1.4 + 2 * g, by - bw * 0.92 - bt0 - bw * 0.6); };
    // the hook, then the outline, the headstock, the neck and the body
    B.push([diner_rr(cx - w * 0.2, y + hd - 2 * S, w * 0.4, 4 * S, 1.5 * S), C.memFr]);
    B.push([diner_pg([[cx - w * 0.15 - e, y - e], [cx + w * 0.15 + e, y - e], [cx + nw * 0.7 + e, y + hd + e], [cx - nw * 0.7 - e, y + hd + e]]) + diner_r(cx - nw / 2 - e, y + hd, nw + 2 * e, nk + bw) + body(e), C.gtrEdge]);
    B.push([diner_pg([[cx - w * 0.15, y], [cx + w * 0.15, y], [cx + nw * 0.7, y + hd], [cx - nw * 0.7, y + hd]]), C.gtrNeck], [diner_r(cx - nw / 2, y + hd, nw, nk + bw), C.gtrNeck]);
    B.push([body(0), C.gtrDk], [diner_e(cx, by - bw * 0.95, bw * 0.78, bw * 0.72) + diner_e(cx, bt0 + bw * 0.7, bw * 0.56, bw * 0.48), C.gtr]);
    // the fretboard and frets, the sound hole and its ring, the bridge, the strings and the tuning pegs
    B.push([diner_r(cx - nw * 0.34, y + hd, nw * 0.68, bt0 + bw * 0.7 - y - hd), C.gtrEdge]);
    o2 = ''; for (k = 1; k < 7; k++) o2 += diner_r(cx - nw * 0.34, y + hd + (bt0 + bw * 0.7 - y - hd) * k / 7, nw * 0.68, 0.7 * S + 0.3); B.push([o2, C.chrome]);
    var shY = bt0 + bw * 1.1; B.push([diner_c(cx, shY, bw * 0.34), C.gtrGuard], [diner_c(cx, shY, bw * 0.27), C.gtrEdge], [diner_rr(cx - bw * 0.36, by - bw * 0.58, bw * 0.72, bw * 0.14, bw * 0.05), C.gtrEdge]);
    o2 = ''; for (k = 0; k < 4; k++) { var sx3 = cx + (k - 1.5) * nw * 0.17; o2 += diner_r(sx3 - 0.3, y + hd * 0.8, 0.6, by - bw * 0.52 - y - hd * 0.8); } B.push([o2, 'rgba(255,255,255,0.6)']);
    o2 = ''; for (k = 0; k < 3; k++) { var py4 = y + hd * (0.2 + k * 0.28); o2 += diner_c(cx - w * 0.15, py4, 1.3 * S + 0.4) + diner_c(cx + w * 0.15, py4, 1.3 * S + 0.4); } B.push([o2, C.chrome]); }
}

// ---------- pieces ----------
// a 1950s car seen from the side, facing right, standing on (0, 0); s its scale. Shared with the engine.
function diner_carParts(s, ox, oy) {
  ox = ox || 0; oy = oy || 0; var P = function (a) { return a.map(function (p) { return [ox + p[0], oy + p[1]]; }); };
  var body = diner_pg(P([[-46 * s, -6 * s], [-46 * s, -16 * s], [-40 * s, -19 * s], [-30 * s, -19 * s], [-24 * s, -20 * s], [-18 * s, -31 * s], [10 * s, -31 * s], [20 * s, -21 * s], [40 * s, -19 * s], [47 * s, -14 * s], [47 * s, -6 * s]]));
  var fin = diner_pg(P([[-46 * s, -16 * s], [-50 * s, -26 * s], [-36 * s, -19 * s]]));
  var glass = diner_pg(P([[-15 * s, -21 * s], [-13 * s, -29 * s], [-3 * s, -29 * s], [-3 * s, -21 * s]])) + diner_pg(P([[0, -21 * s], [0, -29 * s], [8 * s, -29 * s], [16 * s, -21 * s]]));
  var trim = diner_r(ox - 44 * s, oy - 13 * s, 88 * s, 1.6 * s) + diner_r(ox - 47 * s, oy - 7 * s, 9 * s, 3 * s) + diner_r(ox + 39 * s, oy - 7 * s, 9 * s, 3 * s);
  var tyre = diner_c(ox - 27 * s, oy - 5 * s, 7 * s) + diner_c(ox + 28 * s, oy - 5 * s, 7 * s), wall = diner_c(ox - 27 * s, oy - 5 * s, 4.4 * s) + diner_c(ox + 28 * s, oy - 5 * s, 4.4 * s), hub = diner_c(ox - 27 * s, oy - 5 * s, 2.2 * s) + diner_c(ox + 28 * s, oy - 5 * s, 2.2 * s);
  return {body: body, fin: fin, glass: glass, trim: trim, tyre: tyre, wall: wall, hub: hub, top: diner_pg(P([[-24 * s, -20 * s], [-18 * s, -31 * s], [10 * s, -31 * s], [20 * s, -21 * s]])),
    lightF: [45 * s, -12 * s], lightB: [-46 * s, -13 * s]};
}
// a saguaro cactus standing on (x, y), h tall
function diner_cactus(x, y, h) { var w = h * 0.16;
  return diner_tube([[x, y], [x, y - h]], w) + diner_tube([[x, y - h * 0.42], [x - h * 0.28, y - h * 0.42], [x - h * 0.28, y - h * 0.72]], w * 0.75) + diner_tube([[x, y - h * 0.55], [x + h * 0.24, y - h * 0.55], [x + h * 0.24, y - h * 0.86]], w * 0.75); }
// an eighth note, centred on (x, y), s tall (for the menu and jukebox titles)
function diner_note(x, y, s) { return diner_e(x - s * 0.18, y + s * 0.34, s * 0.2, s * 0.15) + diner_r(x - s * 0.02, y - s * 0.5, s * 0.08, s * 0.86) + diner_pg([[x + s * 0.06, y - s * 0.5], [x + s * 0.34, y - s * 0.24], [x + s * 0.3, y - s * 0.14], [x + s * 0.06, y - s * 0.32]]); }

// ---------- the scene ----------
SCENES.diner = function (W, H, dk, rnd) {
  var G = diner_geo(W, H), ph = G.ph, S = G.S, C = diner_C[dk ? 'D' : 'L'], far = Lay(ph ? 0.4 : 0.6), bg = Lay(0), mid = Lay(0), near = Lay(0), i, j, k, x, y;
  var sky = dk ? 'linear-gradient(180deg,#14152A 0%,#1D3A3E 40%,#1D3A3E 60%,#121218 100%)' : 'linear-gradient(180deg,#F7EEDF 0%,#BCE6DA 30%,#BCE6DA 70%,#FAF6EC 100%)';
  var w0 = G.win[0], wy0 = G.win[1], w1 = G.win[2], wy1 = G.win[3], ww = w1 - w0, wh = wy1 - wy0, fw = 10 * S + 2;
  var blindH = wh * 0.13, gy = wy0 + wh * 0.7, mull = w0 + ww * 0.5;

  // ---- the view out of the window (far): a striped sunset sky, mesas, a road with a roadside sign
  var F = [], o = {};
  var nb = C.sky.length, top = wy0 - 10, bandAt = [];
  for (k = 0; k < nb; k++) { var b0 = top + (gy - top) * Math.pow(k / nb, 0.9), b1 = top + (gy - top) * Math.pow((k + 1) / nb, 0.9); F.push([diner_r(w0 - 10, b0, ww + 20, b1 - b0 + 1), C.sky[k]]); bandAt.push(b1); }
  var skyAt = function (yy) { for (var q = 0; q < nb; q++) if (yy < bandAt[q]) return C.sky[q]; return C.sky[nb - 1]; };
  var sx = w0 + ww * (ph ? 0.74 : 0.7), sy = gy - wh * 0.2, sr = (ph ? 30 : 46) * S + 4;
  if (!dk) { var sun = diner_c(sx, sy, sr); F.push([sun, C.sun]);
    for (k = 0; k < 4; k++) { var cy2 = sy + sr * (0.1 + k * 0.22); F.push([diner_r(sx - sr, cy2, sr * 2, sr * 0.07 + k * 0.6 * S), skyAt(cy2)]); }
    o.cl = ''; [[0.18, 0.28, 1], [0.52, 0.2, 0.7], [0.86, 0.34, 0.8]].forEach(function (q) { var cx2 = w0 + ww * q[0], cy3 = wy0 + wh * q[1], s2 = q[2] * S * (ph ? 0.7 : 1);
      o.cl += diner_e(cx2, cy3, 34 * s2, 7 * s2) + diner_c(cx2 - 12 * s2, cy3 - 6 * s2, 11 * s2) + diner_c(cx2 + 6 * s2, cy3 - 9 * s2, 14 * s2); }); F.push([o.cl, C.cloud]); }
  else { o.st = ''; for (k = 0; k < (ph ? 16 : 30); k++) o.st += diner_c(w0 + rnd() * ww, wy0 + blindH + rnd() * (gy - wy0 - blindH) * 0.75, 0.6 + rnd() * 1.1); F.push([o.st, C.star]);
    var mr = (ph ? 13 : 18) * S + 2; var mx = w0 + ww * 0.6, my = wy0 + wh * 0.4; F.push([diner_c(mx, my, mr), C.sun]); F.push([diner_c(mx + mr * 0.45, my - mr * 0.2, mr * 0.85), skyAt(my)]); }
  // mesas: flat tops with sloping sides
  var mesa = function (x0, x1, hgt, base) { return diner_pg([[x0, base], [x0 + (x1 - x0) * 0.16, base - hgt * 0.7], [x0 + (x1 - x0) * 0.22, base - hgt], [x0 + (x1 - x0) * 0.68, base - hgt], [x0 + (x1 - x0) * 0.76, base - hgt * 0.66], [x1, base]]); };
  F.push([mesa(w0 + ww * 0.42, w0 + ww * 1.1, wh * 0.16, gy) + mesa(w0 - ww * 0.1, w0 + ww * 0.3, wh * 0.11, gy), C.mesaFar]);
  F.push([mesa(w0 + ww * 0.02, w0 + ww * 0.5, wh * 0.22, gy + 1), C.mesa]);
  var strata = function (x0, x1, hgt, base, f0, f1) { var d = x1 - x0, xl = function (f) { return x0 + d * 0.16 * f / 0.7; }, xr = function (f) { return x1 - d * 0.24 * f / 0.66; };
    return diner_pg([[xl(f0), base - hgt * f0], [xr(f0), base - hgt * f0], [xr(f1), base - hgt * f1], [xl(f1), base - hgt * f1]]); };
  F.push([diner_pg([[w0 + ww * 0.36, gy + 1], [w0 + ww * 0.4, gy - wh * 0.22], [w0 + ww * 0.43, gy - wh * 0.15], [w0 + ww * 0.5, gy + 1]]) + strata(w0 + ww * 0.02, w0 + ww * 0.5, wh * 0.22, gy + 1, 0.36, 0.42) + strata(w0 + ww * 0.02, w0 + ww * 0.5, wh * 0.22, gy + 1, 0.12, 0.16) + strata(w0 + ww * 0.42, w0 + ww * 1.1, wh * 0.16, gy, 0.3, 0.34), C.mesaSh]);
  var roadY = gy + wh * 0.12, roadH = wh * 0.1;
  F.push([diner_r(w0 - 10, gy, ww + 20, wy1 - gy + 10), C.ground]);
  o.gd = ''; for (k = 0; k < 14; k++) o.gd += diner_e(w0 + rnd() * ww, gy + rnd() * (roadY - gy), (4 + rnd() * 10) * S, 1.2 * S); F.push([o.gd, C.groundDk]);
  // the roadside sign: a pole, a board saying EAT and an arrow of bulbs pointing in
  var pX = w0 + ww * (ph ? 0.3 : 0.26), pTop = wy0 + blindH + wh * 0.12, sgW = (ph ? 52 : 74) * S + 8, sgH = sgW * 0.42;
  F.push([diner_r(pX - 3 * S, pTop, 6 * S, roadY - pTop), C.pole]);
  F.push([diner_cactus(w0 + ww * 0.1, roadY - 2, (ph ? 30 : 46) * S) + diner_cactus(w0 + ww * 0.88, gy + wh * 0.05, (ph ? 20 : 30) * S), C.cactus]);
  F.push([diner_r(w0 - 10, roadY, ww + 20, roadH), C.road]);
  o.dash = ''; for (x = w0 - 10; x < w1 + 10; x += 30 * S + 6) o.dash += diner_r(x, roadY + roadH * 0.46, 14 * S + 3, roadH * 0.08); F.push([o.dash, C.roadLine]);
  var sgX = pX - sgW * 0.5, sgY = pTop;
  F.push([diner_r(sgX, sgY, sgW, sgH), C.signBd]);
  var th = sgH * 0.56, tw2 = diner_wordW('EAT', th); F.push([diner_text('EAT', sgX + (sgW - tw2) / 2, sgY + sgH * 0.22, th, Math.max(1.4, th * 0.16)), C.signTx]);
  var ar = [[sgX + sgW * 0.1, sgY + sgH + 6 * S], [sgX + sgW * 0.9, sgY + sgH + 6 * S], [sgX + sgW * 0.9 + 10 * S, sgY + sgH + 14 * S], [sgX + sgW * 0.9, sgY + sgH + 22 * S], [sgX + sgW * 0.1, sgY + sgH + 22 * S]];
  F.push([diner_pg(ar), C.arrow]);
  var bulbs = []; for (k = 0; k < 7; k++) bulbs.push([sgX + sgW * (0.16 + k * 0.11), sgY + sgH + 14 * S]);
  o.bl = ''; bulbs.forEach(function (b) { o.bl += diner_c(b[0], b[1], 2 * S + 0.6); }); F.push([o.bl, C.bulb]);
  // one parked car in the still picture; the engine drives them past instead
  if (!ANIM) { var cp = diner_carParts((ph ? 0.5 : 0.72) * S, w0 + ww * 0.66, roadY + roadH * 0.75);
    F.push([cp.body + cp.fin, dk ? '#3A6A7A' : '#7FD3D0'], [cp.top, dk ? '#C8C2B4' : '#FFFFFF'], [cp.glass, dk ? '#FFD88A' : '#2A3A4A'], [cp.trim, C.chrome], [cp.tyre, '#1A1A20'], [cp.wall, '#F4F4F4'], [cp.hub, C.chromeDk]); }
  diner_paint(far, F);

  // ---- the room (bg): ceiling and its neon, the wall with its pattern, the window frame and blinds, the menu board, the neon sign, the clock
  var B = [], cl = G.ceil, wallBot = G.fl;
  var holeWin = diner_hole(w0, wy0, ww, wh);
  B.push([diner_r(-40, -40, W + 80, cl + 40), C.ceil]);
  B.push([diner_r(-40, cl, W + 80, wallBot - cl + 2) + holeWin, C.wall]);
  // the wallpaper: little four-point stars and boomerangs, kept off the window, menu and sign
  var keep = [[w0 - 14, wy0 - 14, w1 + 14, wy1 + 14], [G.menu[0] - 10, G.menu[1] - 10, G.menu[2] + 10, G.menu[3] + 10], [G.pass[0] - 14, G.pass[1] - 14, G.pass[2] + 14, G.pass[3] + 14], [G.sign[0] - 10, G.sign[1] - 10, G.sign[2] + 10, G.sign[3] + 10], [G.clock[0] - 70 * S, G.clock[1] - 70 * S, G.clock[0] + 70 * S, G.clock[1] + 70 * S]];
  var memo = diner_memoAt(W, H, ph); memo.forEach(function (m) { var g = 8 * S; keep.push(m[0] === 'rec' || m[0] === 'hubcap' ? [m[1] - m[3] - g, m[2] - m[3] * 1.6 - g, m[1] + m[3] + g, m[2] + m[3] + g] : [m[1] - g, m[2] - g, m[1] + m[3] + g, m[2] + m[4] + g]); });
  var free = function (px, py) { return !keep.some(function (r) { return px > r[0] && px < r[2] && py > r[1] && py < r[3]; }); };
  o.p1 = ''; o.p2 = ''; var step = ph ? 46 : 64;
  for (y = cl + step * 0.6, j = 0; y < G.bb - 10; y += step * 0.8, j++) for (x = (j % 2) * step * 0.5 + 10; x < W; x += step) { if (!free(x, y)) continue;
    if ((Math.round(x / step) + j) % 3) { var r4 = (ph ? 4 : 6) * S + 1.5; o.p1 += diner_pg([[x, y - r4 * 1.6], [x + r4 * 0.3, y - r4 * 0.3], [x + r4 * 1.6, y], [x + r4 * 0.3, y + r4 * 0.3], [x, y + r4 * 1.6], [x - r4 * 0.3, y + r4 * 0.3], [x - r4 * 1.6, y], [x - r4 * 0.3, y - r4 * 0.3]]); }
    else { var bs = (ph ? 6 : 9) * S + 2, ang = hash(x + y * 3) * 6.28, ca = Math.cos(ang), sa = Math.sin(ang), bp = [[-1, -0.2], [0, 0.4], [1, -0.2], [0.9, 0.1], [0, 0.75], [-0.9, 0.1]].map(function (p) { return [x + (p[0] * ca - p[1] * sa) * bs, y + (p[0] * sa + p[1] * ca) * bs]; }); o.p2 += diner_pg(bp); } }
  B.push([o.p1, C.wallPat], [o.p2, C.wallPat2]);
  // a band of checkerboard tiles along the wall, under the window; red wainscot to the floor beside the counter
  var chkY = G.bb - (ph ? 22 : 30) * S, cs = (ph ? 9 : 12) * S + 1;
  o.ck = ''; for (x = -cs, k = 0; x < W + cs; x += cs, k++) o.ck += diner_r(x, chkY + (k % 2 ? cs : 0), cs, cs);
  B.push([diner_r(-40, chkY, W + 80, cs * 2), C.chkB], [o.ck, C.chkA], [diner_r(-40, chkY - 3 * S, W + 80, 3 * S) + diner_r(-40, chkY + cs * 2, W + 80, 3 * S), C.rail]);
  B.push([diner_r(G.cx1 - 10, chkY + cs * 2 + 3 * S, W + 50 - G.cx1, wallBot - chkY - cs * 2), C.wains]);
  o.ws = ''; for (k = 0; k < 3; k++) o.ws += diner_r(G.cx1 - 10, chkY + cs * 2 + 3 * S + (wallBot - chkY - cs * 2) * (0.25 + k * 0.08), W + 50 - G.cx1, 2.4 * S); B.push([o.ws, C.rail]);
  B.push([diner_r(G.cx1 - 10, wallBot - 8 * S, W + 50 - G.cx1, 10 * S), C.base]);
  // the ceiling's chrome edge and its pink neon tube
  B.push([diner_r(-40, cl - 3 * S, W + 80, 6 * S), C.ceilTrim], [diner_r(-40, cl + 6 * S, W + 80, 4 * S + 1), C.tube], [diner_r(-40, cl + 7.2 * S, W + 80, 1.4 * S + 0.4), C.tubeCore]);
  // pendant lamps over the counter (wide screens), hanging records on the empty wall (tall screens)
  G.lamps = ph ? [] : [W * 0.362, W * 0.68]; var lampY = cl + 54 * S;
  G.lamps.forEach(function (lx) { B.push([diner_r(lx - 1, cl, 2, lampY - cl - 14 * S), C.railDk], [diner_rr(lx - 6 * S, lampY - 18 * S, 12 * S, 6 * S, 2 * S), C.rail],
    [diner_pg([[lx - 7 * S, lampY - 13 * S], [lx + 7 * S, lampY - 13 * S], [lx + 22 * S, lampY + 6 * S], [lx - 22 * S, lampY + 6 * S]]), C.wains], [diner_r(lx - 22 * S, lampY + 3 * S, 44 * S, 3 * S), C.wainsDk], [diner_e(lx, lampY + 6 * S, 9 * S, 3.4 * S), C.bulb]); });
  // (on phones the memorabilia fills the empty wall instead)
  // the window: chrome frame, rounded corners, a mullion, the blinds pulled up
  var frame = diner_r(w0 - fw, wy0 - fw, ww + fw * 2, fw) + diner_r(w0 - fw, wy1, ww + fw * 2, fw) + diner_r(w0 - fw, wy0, fw, wh) + diner_r(w1, wy0, fw, wh) + diner_r(mull - fw * 0.4, wy0, fw * 0.8, wh);
  B.push([frame, C.frame], [diner_r(w0 - fw, wy1 + fw * 0.5, ww + fw * 2, fw * 0.5) + diner_r(w1 + fw * 0.6, wy0, fw * 0.4, wh) + diner_r(mull + fw * 0.15, wy0, fw * 0.25, wh), C.frameDk]);
  o.bl2 = ''; o.bln = ''; for (k = 0; k < 6; k++) { var yy = wy0 + k * blindH / 6; o.bln += diner_r(w0, yy + blindH / 6 - 1.2, ww, 1.2); } o.bl2 = diner_r(w0, wy0, ww, blindH);
  B.push([o.bl2, C.blind], [o.bln, C.blindLn], [diner_r(w0, wy0 + blindH - 2.5 * S, ww, 3 * S), C.frameDk]);
  B.push([diner_tube([[w0 + ww * 0.9, wy0 + blindH], [w0 + ww * 0.9, wy0 + blindH + wh * 0.18]], 1.2 * S + 0.4), C.frameDk], [diner_c(w0 + ww * 0.9, wy0 + blindH + wh * 0.18 + 3 * S, 3 * S), C.frame]);
  // the OPEN sign hanging in the window
  var oW = (ph ? 46 : 64) * S + 6, oH = oW * 0.42, oX = w0 + ww * 0.75 - oW / 2, oY = wy0 + blindH + wh * 0.06;
  B.push([diner_tube([[oX + oW * 0.2, wy0 + blindH], [oX + oW * 0.2, oY]], 1 * S + 0.4) + diner_tube([[oX + oW * 0.8, wy0 + blindH], [oX + oW * 0.8, oY]], 1 * S + 0.4), C.frameDk]);
  B.push([diner_rr(oX, oY, oW, oH), C.openBd]);
  var oth = oH * 0.5, otw = diner_wordW('OPEN', oth); B.push([diner_text('OPEN', oX + (oW - otw) / 2, oY + oH * 0.25, oth, Math.max(1.3, oth * 0.17)), C.openTx]);
  // the menu board: a chrome frame, MENU in lights, two columns of dishes with dotted leaders and prices
  var m0 = G.menu[0], my0 = G.menu[1], m1 = G.menu[2], my1 = G.menu[3], mw = m1 - m0, mh = my1 - my0, mf = 5 * S + 1;
  B.push([diner_rr(m0 - mf, my0 - mf, mw + mf * 2, mh + mf * 2, 6 * S), C.boardFr], [diner_r(m0, my0, mw, mh), C.board]);
  var mth = mh * 0.17, mtw = diner_wordW('MENU', mth);
  B.push([diner_text('MENU', m0 + (mw - mtw) / 2, my0 + mh * 0.08, mth, Math.max(1.4, mth * 0.17)), C.menuPink]);
  B.push([diner_c(m0 + (mw - mtw) / 2 - mth * 0.8, my0 + mh * 0.08 + mth / 2, mth * 0.16) + diner_c(m0 + (mw + mtw) / 2 + mth * 0.8, my0 + mh * 0.08 + mth / 2, mth * 0.16), C.price]);
  o.mi = ''; o.md = ''; o.mp = ''; var rows = ph ? 3 : 4, rowH = mh * 0.62 / rows, colW = mw * 0.44;
  for (var col = 0; col < 2; col++) for (k = 0; k < rows; k++) { var ix = m0 + mw * 0.05 + col * mw * 0.5, iy = my0 + mh * 0.34 + k * rowH, lw = colW * (0.4 + hash(col * 7 + k) * 0.22);
    o.mi += diner_r(ix, iy, lw, rowH * 0.32); for (x = ix + lw + 3 * S; x < ix + colW * 0.76; x += 3.4 * S + 1) o.md += diner_r(x, iy + rowH * 0.22, 1.2 * S + 0.3, 1.2 * S + 0.3); o.mp += diner_r(ix + colW * 0.8, iy, colW * 0.18, rowH * 0.32); }
  B.push([o.mi, C.menuTx], [o.md, C.menuDim], [o.mp, C.price]);
  // the neon sign: DINER in pink tubes on a dark board, a blue swoosh and a star
  var s0 = G.sign[0], sy0 = G.sign[1], s1 = G.sign[2], sy1 = G.sign[3], sw = s1 - s0, shh = sy1 - sy0;
  B.push([diner_rr(s0 - 4 * S, sy0 - 4 * S, sw + 8 * S, shh + 8 * S, 10 * S), C.signFr], [diner_rr(s0, sy0, sw, shh, 8 * S), C.signBoard]);
  var nth = shh * (ph ? 0.5 : 0.46), ntw = diner_wordW('DINER', nth), nx = s0 + (sw - ntw) / 2, ny = sy0 + shh * 0.14, nwd = Math.max(2, nth * 0.14);
  var swoosh = []; for (k = 0; k <= 16; k++) { var u = k / 16; swoosh.push([s0 + sw * (0.1 + u * 0.8), sy0 + shh * (0.82 - Math.sin(u * Math.PI) * 0.06 + u * 0.02)]); }
  B.push([diner_text('DINER', nx, ny, nth, nwd), C.neon], [diner_text('DINER', nx, ny, nth, nwd * 0.32), C.neonCore]);
  B.push([diner_tube(swoosh, nwd * 0.8) + diner_pg([[s0 + sw * 0.9, sy0 + shh * 0.76], [s0 + sw * 0.96, sy0 + shh * 0.84], [s0 + sw * 0.89, sy0 + shh * 0.9]]), C.neon2], [diner_tube(swoosh, nwd * 0.26), C.neon2Core]);
  var stx = s0 + sw * 0.06, sty = sy0 + shh * 0.2, str = shh * 0.13; B.push([diner_pg([0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(function (q) { var a = -Math.PI / 2 + q * Math.PI / 5, rr = q % 2 ? str * 0.45 : str; return [stx + Math.cos(a) * rr, sty + Math.sin(a) * rr]; })), C.price]);
  // the starburst clock: brass rods tipped with balls round a cream face
  var ck = G.clock, cr = ck[2] * S + (ph ? 2 : 0), rods = '', balls = '', rodsDk = '';
  for (k = 0; k < 24; k++) { var a = k / 24 * Math.PI * 2, L2 = cr * (k % 2 ? 1.45 : 1.85), ex = ck[0] + Math.cos(a) * L2, ey = ck[1] + Math.sin(a) * L2;
    if (k % 2) rodsDk += diner_bar(ck[0] + Math.cos(a) * cr * 0.9, ck[1] + Math.sin(a) * cr * 0.9, ex, ey, 1.6 * S + 0.5); else { rods += diner_bar(ck[0] + Math.cos(a) * cr * 0.9, ck[1] + Math.sin(a) * cr * 0.9, ex, ey, 2.2 * S + 0.6); balls += diner_c(ex, ey, 3.4 * S + 0.8); } }
  B.push([rodsDk, C.spikeDk], [rods + balls, C.spike], [diner_c(ck[0], ck[1], cr), C.clockFace]);
  o.tk = ''; for (k = 0; k < 12; k++) { var a2 = k / 12 * Math.PI * 2; o.tk += diner_c(ck[0] + Math.cos(a2) * cr * 0.78, ck[1] + Math.sin(a2) * cr * 0.78, (k % 3 ? 1.2 : 2.2) * S + 0.4); }
  B.push([o.tk + diner_c(ck[0], ck[1], cr * 0.1), C.hand]);
  if (!ANIM) B.push([diner_bar(ck[0], ck[1], ck[0] + cr * 0.36, ck[1] - cr * 0.3, cr * 0.1) + diner_bar(ck[0], ck[1], ck[0] - cr * 0.1, ck[1] - cr * 0.68, cr * 0.07), C.hand]);
  // memorabilia: framed photos, a gold record, license plates, a pennant, a tin sign and a guitar
  memo.forEach(function (m) { diner_memo(B, m, C, S); });
  diner_paint(bg, B);

  // ---- behind the counter (mid): the kitchen through the pass, the cook, plates and the bell; the back bar; the jukebox
  var M = [], p0 = G.pass[0], py0 = G.pass[1], p1 = G.pass[2], py1 = G.pass[3], pw = p1 - p0, phh = py1 - py0, pf = 6 * S + 2;
  M.push([diner_r(p0, py0, pw, phh), C.kitchen]);
  o.kt = ''; var kts = (ph ? 10 : 14) * S + 2; for (y = py0; y < py1; y += kts) o.kt += diner_r(p0, y, pw, 1); for (x = p0 + kts; x < p1; x += kts) o.kt += diner_r(x, py0, 1, phh); M.push([o.kt, C.kTile]);
  M.push([diner_pg([[p0 + pw * 0.08, py0], [p1 - pw * 0.08, py0], [p1 - pw * 0.18, py0 + phh * 0.2], [p0 + pw * 0.18, py0 + phh * 0.2]]), C.hood], [diner_r(p0 + pw * 0.18, py0 + phh * 0.18, pw * 0.64, phh * 0.04), C.hoodDk]);
  // the heat lamp's warm glow and the order tickets on their rail
  M.push([diner_r(p0, py0 + phh * 0.07, pw, 2.4 * S), C.steelDk]);
  o.tix = ''; o.ttx = ''; var tN = ph ? 4 : 6; for (k = 0; k < tN; k++) { var tx = p0 + pw * (0.08 + k * 0.84 / tN) + (hash(k + 50) - 0.5) * 4 * S, tW = pw * 0.09, tH = phh * (0.16 + hash(k + 9) * 0.06); o.tix += diner_pg([[tx, py0 + phh * 0.08], [tx + tW, py0 + phh * 0.08], [tx + tW + (hash(k) - 0.5) * 3 * S, py0 + phh * 0.08 + tH], [tx + (hash(k) - 0.5) * 3 * S, py0 + phh * 0.08 + tH]]);
    for (j = 0; j < 3; j++) o.ttx += diner_r(tx + tW * 0.18, py0 + phh * 0.08 + tH * (0.25 + j * 0.22), tW * (0.5 + hash(k * 3 + j) * 0.3), Math.max(0.8, tH * 0.06)); }
  M.push([o.tix, C.ticket], [o.ttx, C.ticketTx]);
  // the griddle in the kitchen, with patties sizzling on it (the engine adds the steam)
  var grY = py1 - phh * 0.12, grR = pw * (ph ? 0.08 : 0.06), grP = (ph ? [0.36, 0.7] : [0.62, 0.76]).map(function (q) { return p0 + pw * q; });
  M.push([diner_r(p0, grY, pw, py1 - grY), C.steelDk], [diner_r(p0, grY, pw, 2 * S), C.steel]);
  M.push([grP.map(function (gx) { return diner_e(gx, grY + (py1 - grY) * 0.45, grR, grR * 0.3); }).join(''), C.patty], [grP.map(function (gx) { return diner_e(gx - grR * 0.15, grY + (py1 - grY) * 0.36, grR * 0.6, grR * 0.1); }).join(''), 'rgba(255,190,140,0.28)']);
  // the frame round the pass and its steel sill, with plates of food and the bell
  M.push([diner_r(p0 - pf, py0 - pf, pw + pf * 2, pf) + diner_r(p0 - pf, py0, pf, phh) + diner_r(p1, py0, pf, phh), C.steel]);
  var sillH = 7 * S + 2; M.push([diner_r(p0 - pf * 2, py1, pw + pf * 4, sillH), C.sill], [diner_r(p0 - pf * 2, py1 + sillH * 0.7, pw + pf * 4, sillH * 0.3), C.sillDk]);
  var pl = (ph ? 18 : 26) * S + 2, pls = [[p0 + pw * 0.2, 'burger'], [p0 + pw * (ph ? 0.88 : 0.44), 'fries']], burger = '', bun = '', patty = '', lett = '', fries = '';
  var fr2 = '', box = '', boxSt = '', cheese = '', tom = '', seed = '', bunHi = '';
  pls.forEach(function (q) { var qx = q[0], qy = py1 - pl * 0.06;
    if (q[1] === 'burger') {
      // bottom bun, patty, cheese melting over it, tomato, a frill of lettuce, a domed sesame top bun
      bun += diner_rr(qx - pl * 0.46, qy - pl * 0.2, pl * 0.92, pl * 0.17, pl * 0.07);
      patty += diner_rr(qx - pl * 0.5, qy - pl * 0.33, pl, pl * 0.14, pl * 0.06);
      cheese += diner_pg([[qx - pl * 0.5, qy - pl * 0.36], [qx + pl * 0.5, qy - pl * 0.36], [qx + pl * 0.46, qy - pl * 0.3], [qx + pl * 0.3, qy - pl * 0.3], [qx + pl * 0.22, qy - pl * 0.2], [qx + pl * 0.14, qy - pl * 0.3], [qx - pl * 0.2, qy - pl * 0.3], [qx - pl * 0.3, qy - pl * 0.22], [qx - pl * 0.38, qy - pl * 0.3], [qx - pl * 0.5, qy - pl * 0.3]]);
      tom += diner_rr(qx - pl * 0.44, qy - pl * 0.42, pl * 0.88, pl * 0.07, pl * 0.03);
      var lz = [[qx - pl * 0.54, qy - pl * 0.4]]; for (k = 0; k <= 8; k++) lz.push([qx - pl * 0.54 + k * pl * 0.135, qy - pl * (k % 2 ? 0.37 : 0.45)]); lz.push([qx + pl * 0.54, qy - pl * 0.4]); lett += diner_pg(lz.concat([[qx + pl * 0.5, qy - pl * 0.47], [qx - pl * 0.5, qy - pl * 0.47]]));
      bun += diner_pg([[qx - pl * 0.5, qy - pl * 0.46]].concat(diner_arc(qx, qy - pl * 0.46, pl * 0.5, pl * 0.36, Math.PI, Math.PI * 2, 16), [[qx + pl * 0.5, qy - pl * 0.46]]));
      bunHi += diner_e(qx - pl * 0.2, qy - pl * 0.68, pl * 0.1, pl * 0.04);
      [[-0.26, -0.58], [-0.04, -0.72], [0.18, -0.62], [0.3, -0.53], [0.02, -0.56], [-0.14, -0.66]].forEach(function (sd) { seed += diner_e(qx + pl * sd[0], qy + pl * sd[1], pl * 0.035, pl * 0.018); }); }
    else {
      // fries fanned out of a red and white striped carton
      for (k = 0; k < 9; k++) { var fx = qx + (k - 4) * pl * 0.07, ft = qy - pl * (0.72 + hash(k + 3) * 0.16), lean = (k - 4) * pl * 0.025; fr2 += diner_pg([[fx - pl * 0.03, qy - pl * 0.3], [fx + pl * 0.03, qy - pl * 0.3], [fx + lean + pl * 0.03, ft], [fx + lean - pl * 0.03, ft]]); }
      box += diner_pg([[qx - pl * 0.24, qy], [qx + pl * 0.24, qy], [qx + pl * 0.36, qy - pl * 0.5], [qx + pl * 0.12, qy - pl * 0.42], [qx, qy - pl * 0.48], [qx - pl * 0.12, qy - pl * 0.42], [qx - pl * 0.36, qy - pl * 0.5]]);
      [-0.16, 0, 0.16].forEach(function (sx4) { boxSt += diner_pg([[qx + pl * (sx4 - 0.035), qy], [qx + pl * (sx4 + 0.035), qy], [qx + pl * (sx4 * 1.45 + 0.04), qy - pl * 0.46], [qx + pl * (sx4 * 1.45 - 0.04), qy - pl * 0.46]]); }); }
    burger += diner_e(qx, py1 - pl * 0.04, pl * 0.72, pl * 0.12); });
  M.push([burger, C.plate], [fr2, C.fries], [box, C.ketchup], [boxSt, C.plate], [bun, C.bun], [patty, C.patty], [cheese, C.mustard], [tom, C.ketchup], [lett, C.lettuce], [bunHi + seed, C.cakeLy]);
  var bX = ph ? p0 + pw * 0.52 : p1 - pw * 0.1, bR = (ph ? 8 : 11) * S + 2;
  M.push([diner_e(bX, py1 - 1, bR * 1.3, bR * 0.3), C.bellDk], [diner_pg([[bX - bR, py1 - 2]].concat(diner_arc(bX, py1 - 2, bR, bR * 0.9, Math.PI, Math.PI * 2, 10), [[bX + bR, py1 - 2]])), C.bell], [diner_c(bX, py1 - 2 - bR * 0.95, bR * 0.22), C.bellDk]);
  // the back bar against the wall: a steel top seen from above, cabinet doors, and the shadowed aisle down behind the counter
  var bb = G.bb, bbH = 6 * S + 2, bbW = G.cx1 - 10 + 40, bbF = G.ct - 14 * S - bb - bbH;
  M.push([diner_r(-40, bb, bbW, bbH), C.steel], [diner_r(-40, bb, bbW, 1.6 * S), C.steelHi], [diner_r(-40, bb + bbH, bbW, bbF), C.steelDk]);
  o.cab = ''; o.knob = ''; var dw = (ph ? 44 : 70) * S; for (x = 6 * S; x + dw - 6 * S <= bbW - 40; x += dw) { o.cab += diner_r(x, bb + bbH + 4 * S, dw - 6 * S, bbF - 8 * S); o.knob += diner_r(x + dw * 0.5 - 6 * S, bb + bbH + bbF * 0.3, 2.4 * S, bbF * 0.3); }
  M.push([o.cab, C.steel], [o.knob, C.steelDk]);
  M.push([diner_r(-40, bb + bbH + bbF, bbW, G.ct - bb - bbH - bbF + 2), dk ? '#0E0E14' : '#55505E'], [diner_r(-40, bb + bbH + bbF, bbW, 2 * S), dk ? '#22242E' : '#7A7484']);
  // the coffee urn
  var uX = G.urn, uW = (ph ? 26 : 38) * S + 4, uH = uW * 1.6;
  M.push([diner_rr(uX - uW / 2, bb - uH, uW, uH, uW * 0.2) + diner_e(uX, bb - uH, uW * 0.42, uW * 0.14) + diner_c(uX, bb - uH - uW * 0.16, uW * 0.1), C.urn], [diner_r(uX - uW * 0.3, bb - uH * 0.8, uW * 0.14, uH * 0.6) + diner_r(uX + uW * 0.5, bb - uH * 0.34, uW * 0.2, uW * 0.1), C.steelHi], [diner_r(uX - uW * 0.5, bb - uH * 0.5, uW, 2 * S), C.steelDk], [diner_r(uX + uW * 0.6, bb - uH * 0.34, uW * 0.08, uW * 0.24), '#1A1A22']);
  // the milkshake mixer: a mint stand with three spindles and steel cups
  var mxX = G.mixer, mxW = (ph ? 34 : 50) * S + 4, mxH = mxW * 1.1;
  M.push([diner_rr(mxX - mxW * 0.5, bb - mxH * 0.16, mxW, mxH * 0.16, 4 * S) + diner_rr(mxX - mxW * 0.12, bb - mxH, mxW * 0.24, mxH, 4 * S) + diner_rr(mxX - mxW * 0.55, bb - mxH, mxW * 1.1, mxH * 0.28, mxW * 0.12), C.mixer], [diner_r(mxX - mxW * 0.55, bb - mxH * 0.78, mxW * 1.1, mxH * 0.06), C.mixerDk]);
  M.push([[-0.36, 0, 0.36].map(function (q) { return diner_pg([[mxX + q * mxW - mxW * 0.12, bb - mxH * 0.62], [mxX + q * mxW + mxW * 0.12, bb - mxH * 0.62], [mxX + q * mxW + mxW * 0.09, bb - mxH * 0.3], [mxX + q * mxW - mxW * 0.09, bb - mxH * 0.3]]); }).join(''), C.cup]);
  // the jukebox: an arch of coloured light tubes, a window onto the record, the title strips, a grille between bubble tubes, a chrome base
  var J = G.juke, jx = J[0], jw = J[1], jh = J[2], jb = G.fl + 6 * S, jt = jb - jh, j0 = jx - jw / 2, j1 = jx + jw / 2, jr = jw / 2;
  M.push([diner_e(jx, jb, jw * 0.62, 8 * S), C.shadow]);
  M.push([diner_archBox(j0, jt, j1, jb - 6 * S), C.jkWood]);
  var ab = jw * 0.08;
  var band = function (r0, r1, y1b) { var outer = diner_arc(jx, jt + jr, r0, r0, Math.PI, Math.PI * 2, 24), inner = diner_arc(jx, jt + jr, r1, r1, Math.PI * 2, Math.PI, 24); return diner_pg([[jx - r0, y1b]].concat(outer, [[jx + r0, y1b], [jx + r1, y1b]], inner, [[jx - r1, y1b]])); };
  var yArch = jt + jr + jh * 0.04;
  C.arch.slice(0, 3).forEach(function (col, q) { M.push([band(jr - ab * (0.35 + q * 0.55), jr - ab * (0.85 + q * 0.55), yArch), col]); });
  M.push([band(jr - ab * 2.0, jr - ab * 2.7, yArch), C.jkCream]);
  // the record window
  var rwR = jr - ab * 2.7; M.push([diner_pg([[jx - rwR, jt + jr + jh * 0.04]].concat(diner_arc(jx, jt + jr, rwR, rwR, Math.PI, Math.PI * 2, 20), [[jx + rwR, jt + jr + jh * 0.04]])), C.jkGlass]);
  var recY = jt + jr + jh * 0.0, recR = rwR * 0.62;
  M.push([diner_e(jx, recY, recR, recR * 0.32), C.vinyl], [diner_e(jx, recY, recR * 0.3, recR * 0.1), C.label], [diner_e(jx - rwR * 0.42, recY - rwR * 0.36, rwR * 0.1, rwR * 0.1) + diner_bar(jx - rwR * 0.42, recY - rwR * 0.36, jx - recR * 0.2, recY - recR * 0.06, rwR * 0.05), C.chrome]);
  // title strips and buttons
  var tsY = jt + jr + jh * 0.06, tsH = jh * 0.15; M.push([diner_r(j0 + jw * 0.1, tsY, jw * 0.8, tsH), C.jkCream]);
  o.ts = ''; o.tt = ''; for (k = 0; k < 8; k++) { var cxs = j0 + jw * (0.13 + (k % 4) * 0.19), cys = tsY + tsH * (0.08 + Math.floor(k / 4) * 0.46); o.ts += diner_r(cxs, cys, jw * 0.17, tsH * 0.38); o.tt += diner_r(cxs + jw * 0.02, cys + tsH * 0.08, jw * 0.12, tsH * 0.06) + diner_r(cxs + jw * 0.02, cys + tsH * 0.22, jw * 0.09, tsH * 0.05); }
  M.push([o.ts, C.jkTitle], [o.tt, C.jkTitleTx]);
  o.btn = ''; for (k = 0; k < 10; k++) o.btn += diner_rr(j0 + jw * (0.12 + k * 0.078), tsY + tsH + 3 * S, jw * 0.06, jw * 0.05, 1.4 * S); M.push([o.btn, C.chrome]);
  // the grille between two bubble tubes
  var gY0 = tsY + tsH + 3 * S + jw * 0.09, gY1 = jb - jh * 0.12, tubeW = jw * 0.1;
  M.push([diner_rr(j0 + jw * 0.2, gY0, jw * 0.6, gY1 - gY0, 6 * S), C.jkGrille]);
  o.sl = ''; for (k = 0; k < 7; k++) o.sl += diner_r(j0 + jw * (0.25 + k * 0.08), gY0 + 6 * S, jw * 0.028, gY1 - gY0 - 12 * S); M.push([o.sl, C.jkSlat]);
  var tubes = [[j0 + jw * 0.08, gY0, gY1], [j1 - jw * 0.08 - tubeW, gY0, gY1]];
  tubes.forEach(function (tb, q) { M.push([diner_rr(tb[0], tb[1], tubeW, tb[2] - tb[1], tubeW / 2), C.arch[q ? 4 : 1]]); });
  if (!ANIM) { o.bub = ''; tubes.forEach(function (tb) { for (k = 0; k < 5; k++) o.bub += diner_c(tb[0] + tubeW / 2, tb[1] + (tb[2] - tb[1]) * (0.15 + k * 0.18), tubeW * 0.2); }); M.push([o.bub, 'rgba(255,255,255,0.7)']); }
  M.push([diner_rr(j0 - 4 * S, jb - jh * 0.1, jw + 8 * S, jh * 0.1, 4 * S), C.chrome], [diner_r(j0 - 4 * S, jb - jh * 0.05, jw + 8 * S, 2 * S) + diner_r(j0 + jw * 0.04, jt + jr, 3 * S, jh * 0.4), C.chromeDk]);
  diner_paint(mid, M);

  // ---- in front (near): the floor, the counter, the things on it, the stools
  var N = [], fl = G.fl, ct = G.ct, ctD = (ph ? 0.028 : 0.034) * H, edge = (ph ? 0.014 : 0.017) * H, cx1 = G.cx1;
  // a checkerboard floor in perspective
  var hzF = fl - H * (ph ? 0.3 : 0.4), sF = function (z) { return 1 / z; }, Tl = (ph ? 34 : 64), nz = 5, zN = (fl - hzF) / (H + 30 - hzF), tiles = '';
  N.push([diner_r(-40, fl, W + 80, H - fl + 40), C.flA]);
  for (k = 0; k < nz; k++) { var z0 = 1 - k * (1 - zN) / nz, z1 = 1 - (k + 1) * (1 - zN) / nz, ya = hzF + (fl - hzF) * sF(z0), yb = hzF + (fl - hzF) * sF(z1);
    for (i = -Math.ceil(W / Tl) - 2; i <= Math.ceil(W / Tl) + 2; i++) { if ((i + k) % 2 === 0) continue; var xa = W / 2 + i * Tl * sF(z0), xb = W / 2 + (i + 1) * Tl * sF(z0), xc = W / 2 + (i + 1) * Tl * sF(z1), xd = W / 2 + i * Tl * sF(z1);
      if (Math.max(xa, xb, xc, xd) < -40 || Math.min(xa, xb, xc, xd) > W + 40) continue; tiles += diner_pg([[xa, ya], [xb, ya], [xc, Math.min(yb, H + 40)], [xd, Math.min(yb, H + 40)]]); } }
  N.push([tiles, C.flB]);
  // the counter: front panel with chrome stripes, a kick plate, a ribbed chrome edge, a speckled top with boomerangs
  N.push([diner_r(-40, ct + ctD + edge, cx1 + 40, fl - ct - ctD - edge) + diner_e(cx1, ct + (fl - ct) / 2 + ctD * 0.4, 14 * S, (fl - ct - ctD) / 2 + 2), C.front]);
  N.push([diner_r(-40, ct + ctD + edge, cx1 + 40, 8 * S), C.frontDk]);
  o.fs = ''; [0.38, 0.52, 0.66].forEach(function (f) { o.fs += diner_r(-40, ct + (fl - ct) * f, cx1 + 40, 3.6 * S); }); N.push([o.fs, C.frontStripe]);
  N.push([diner_r(-40, fl - 12 * S, cx1 + 40, 14 * S), C.kick]);
  N.push([diner_r(-40, ct + ctD, cx1 + 40, edge) + diner_e(cx1, ct + ctD + edge / 2, 12 * S, edge / 2), C.edge]);
  o.gr = ''; for (k = 1; k < 4; k++) o.gr += diner_r(-40, ct + ctD + edge * k / 4, cx1 + 40, 0.9 * S + 0.3); N.push([o.gr, C.edgeDk]);
  N.push([diner_r(-40, ct - 2 * S, cx1 + 40, 2.4 * S), C.edgeDk], [diner_r(-40, ct, cx1 + 40, ctD) + diner_e(cx1, ct + ctD / 2, 12 * S, ctD / 2), C.ctTop], [diner_r(-40, ct + ctD * 0.78, cx1 + 40, ctD * 0.22), C.ctTopDk]);
  o.bm = ['', '', '', '']; for (k = 0; k < (ph ? 30 : 70); k++) { var bx = -20 + rnd() * (cx1 + 10), by2 = ct + ctD * (0.12 + rnd() * 0.66), bsz = (2.2 + rnd() * 2.6) * S + 0.8, ba = rnd() * 6.28, bc = Math.cos(ba), bsn = Math.sin(ba);
    o.bm[k % 4] += diner_pg([[-1, -0.25], [0, 0.35], [1, -0.25], [0.85, 0.05], [0, 0.7], [-0.85, 0.05]].map(function (p) { return [bx + (p[0] * bc - p[1] * bsn) * bsz, by2 + (p[0] * bsn + p[1] * bc) * bsz * 0.45]; })); }
  o.bm.forEach(function (d, q) { N.push([d, C.boom[q]]); });
  // things on the counter
  var I = G.items, on = ct + ctD * 0.55, u2 = (ph ? 0.62 : 1) * S;
  // a coffee mug on its saucer
  N.push([diner_e(I.mug, on, 22 * u2, 4.6 * u2), C.plate], [diner_rr(I.mug - 12 * u2, on - 22 * u2, 24 * u2, 21 * u2, 4 * u2) + diner_e(I.mug + 13 * u2, on - 12 * u2, 6 * u2, 6.5 * u2), C.mug], [diner_e(I.mug, on - 22 * u2, 11 * u2, 2.6 * u2), C.coffee], [diner_e(I.mug + 13 * u2, on - 12 * u2, 3 * u2, 3.6 * u2), C.ctTop], [diner_r(I.mug - 12 * u2, on - 15 * u2, 24 * u2, 3 * u2), C.cherry]);
  // the napkin box, ketchup and mustard
  var nX = I.napkin; N.push([diner_rr(nX - 14 * u2, on - 22 * u2, 28 * u2, 22 * u2, 3 * u2), C.chrome], [diner_r(nX - 9 * u2, on - 26 * u2, 18 * u2, 6 * u2), C.napkin], [diner_r(nX - 14 * u2, on - 8 * u2, 28 * u2, 2 * u2), C.chromeDk]);
  [[nX + 24 * u2, C.ketchup], [nX + 38 * u2, C.mustard]].forEach(function (q) { N.push([diner_rr(q[0] - 6 * u2, on - 30 * u2, 12 * u2, 30 * u2, 4 * u2) + diner_pg([[q[0] - 3 * u2, on - 30 * u2], [q[0] + 3 * u2, on - 30 * u2], [q[0] + 0.8 * u2, on - 40 * u2], [q[0] - 0.8 * u2, on - 40 * u2]]), q[1]]); });
  // the milkshake: a fluted glass, pink shake, a cloud of cream, a cherry and a striped straw
  var shX = I.shake, gW = 18 * u2, gH = 46 * u2, gyb = on;
  N.push([diner_e(shX, gyb, gW * 0.75, 3 * u2) + diner_r(shX - 2.4 * u2, gyb - 12 * u2, 4.8 * u2, 12 * u2), C.glassHi]);
  var glassP = [[shX - gW * 0.55, gyb - 12 * u2], [shX + gW * 0.55, gyb - 12 * u2], [shX + gW, gyb - gH], [shX - gW, gyb - gH]];
  N.push([diner_pg(glassP), C.glass], [diner_pg([[shX - gW * 0.5, gyb - 14 * u2], [shX + gW * 0.5, gyb - 14 * u2], [shX + gW * 0.9, gyb - gH + 4 * u2], [shX - gW * 0.9, gyb - gH + 4 * u2]]), C.shake]);
  N.push([diner_pg([[shX - gW * 0.3, gyb - 16 * u2], [shX - gW * 0.1, gyb - 16 * u2], [shX - gW * 0.3, gyb - gH + 6 * u2], [shX - gW * 0.6, gyb - gH + 6 * u2]]), C.shakeDk]);
  N.push([diner_bar(shX + gW * 0.2, gyb - gH - 6 * u2, shX + gW * 0.8, gyb - gH - 30 * u2, 4.4 * u2), C.straw], [[0.3, 0.5, 0.7].map(function (f) { var sx2 = shX + gW * (0.2 + 0.6 * f), sy2 = gyb - gH - 6 * u2 - 24 * u2 * f; return diner_bar(sx2 - 1.6 * u2, sy2 + 1.4 * u2, sx2 + 1.6 * u2, sy2 - 1.4 * u2, 2 * u2); }).join(''), C.strawSt]);
  N.push([diner_c(shX - gW * 0.6, gyb - gH - 3 * u2, 7 * u2) + diner_c(shX + gW * 0.6, gyb - gH - 3 * u2, 7 * u2) + diner_c(shX, gyb - gH - 6 * u2, 10 * u2) + diner_c(shX, gyb - gH - 14 * u2, 7 * u2), C.cream], [diner_e(shX, gyb - gH + 2 * u2, gW, 3 * u2), C.creamSh]);
  N.push([diner_c(shX + 2 * u2, gyb - gH - 24 * u2, 5 * u2), C.cherry], [diner_bar(shX + 3 * u2, gyb - gH - 28 * u2, shX + 8 * u2, gyb - gH - 36 * u2, 1.4 * u2), '#3A6A2A'], [diner_c(shX + 0.5 * u2, gyb - gH - 25.5 * u2, 1.6 * u2), 'rgba(255,255,255,0.8)']);
  // a layer cake under a glass dome on a chrome stand
  var kX = I.cake, kW = 36 * u2, kH = 26 * u2, kB = on - 14 * u2;
  N.push([diner_e(kX, on, 16 * u2, 3 * u2) + diner_r(kX - 3 * u2, kB, 6 * u2, on - kB) + diner_e(kX, kB, kW * 1.2, 3.4 * u2), C.chrome]);
  N.push([diner_r(kX - kW, kB - kH, kW * 2, kH), C.cake], [diner_r(kX - kW, kB - kH * 0.62, kW * 2, kH * 0.12) + diner_r(kX - kW, kB - kH * 0.3, kW * 2, kH * 0.12), C.cakeLy], [diner_e(kX, kB - kH, kW, 4 * u2), C.cakeTop]);
  o.ck2 = ''; for (k = 0; k < 5; k++) o.ck2 += diner_c(kX - kW * 0.7 + k * kW * 0.35, kB - kH - 4 * u2, 3 * u2); N.push([o.ck2, C.cherry]);
  N.push([diner_pg([[kX - kW * 1.12, kB]].concat(diner_arc(kX, kB - kH * 0.2, kW * 1.12, kH * 1.9, Math.PI, Math.PI * 2, 22), [[kX + kW * 1.12, kB]])), C.dome], [diner_bar(kX - kW * 0.8, kB - kH * 0.6, kX - kW * 0.5, kB - kH * 1.6, 3 * u2) + diner_c(kX, kB - kH * 2.15, 4 * u2), C.domeHi]);
  // stools: chrome posts on round bases, red cushions with chrome rims
  var sR = (ph ? 30 : 44) * S + 2, postW = (ph ? 7 : 11) * S, baseY = fl + (H - fl) * (ph ? 0.2 : 0.24), seatY = baseY - (fl - ct) * 0.64;
  o.sp = ''; o.sb = ''; o.sh = ''; o.cu = ''; o.ct = ''; o.ch = ''; o.rim = ''; o.rimD = '';
  G.stools.forEach(function (f) { var x0 = W * f;
    o.sh += diner_e(x0, baseY + 2 * S, sR * 0.95, sR * 0.2);
    o.sb += diner_e(x0, baseY, sR * 0.72, sR * 0.17) + diner_r(x0 - sR * 0.72, baseY - sR * 0.08, sR * 1.44, sR * 0.08) + diner_e(x0, baseY - sR * 0.08, sR * 0.72, sR * 0.17);
    o.sp += diner_r(x0 - postW / 2, seatY + sR * 0.4, postW, baseY - seatY - sR * 0.4) + diner_pg([[x0 - postW * 1.6, seatY + sR * 0.32], [x0 + postW * 1.6, seatY + sR * 0.32], [x0 + postW / 2, seatY + sR * 0.6], [x0 - postW / 2, seatY + sR * 0.6]]);
    o.rimD += diner_r(x0 + postW * 0.1, seatY + sR * 0.4, postW * 0.4, baseY - seatY - sR * 0.4);
    o.rim += diner_e(x0, seatY + sR * 0.3, sR, sR * 0.24) + diner_r(x0 - sR, seatY + sR * 0.2, sR * 2, sR * 0.1);
    o.cu += diner_e(x0, seatY + sR * 0.18, sR * 0.98, sR * 0.24) + diner_r(x0 - sR * 0.98, seatY, sR * 1.96, sR * 0.18);
    o.ct += diner_e(x0, seatY, sR * 0.98, sR * 0.24);
    o.ch += diner_e(x0 - sR * 0.3, seatY - sR * 0.06, sR * 0.36, sR * 0.07); });
  N.push([o.sh, C.shadow], [o.sb, C.chrome], [o.sp, C.chrome], [o.rimD, C.chromeDk], [o.rim, C.chromeDk], [o.cu, C.cush], [o.ct, C.cushTop], [o.ch, C.cushHi]);
  diner_paint(near, N);

  if (ANIM) {
    ANIM.ph = ph; ANIM.S = S; ANIM.dk = dk;
    ANIM.panes = [[w0, wy0 + blindH, mull - fw * 0.4 - w0, wy1 - wy0 - blindH], [mull + fw * 0.4, wy0 + blindH, w1 - mull - fw * 0.4, wy1 - wy0 - blindH]];
    ANIM.road = [roadY, roadH]; ANIM.gy = gy; ANIM.win = G.win; ANIM.bulbs = bulbs; ANIM.sun = [sx, sy, sr];
    ANIM.clock = [ck[0], ck[1], cr]; ANIM.pass = [p0, py0, p1, py1]; ANIM.grill = {p: grP, y: grY, r: grR}; ANIM.bell = [bX, py1 - 2, bR];
    ANIM.juke = {x: jx, top: jt, r: jr, w: jw, b: jb, h: jh, ab: ab, yArch: yArch, rec: [jx, recY, recR], tubes: tubes, tubeW: tubeW};
    ANIM.sign = {x0: s0, y0: sy0, x1: s1, y1: sy1, letters: diner_word('DINER', nx, ny, nth), w: nwd};
    ANIM.tube = [cl + 8 * S]; ANIM.lamps = G.lamps.map(function (lx) { return [lx, lampY + 6 * S]; }); ANIM.ct = ct; ANIM.ctD = ctD; ANIM.fl = fl; ANIM.cx1 = cx1; ANIM.mug = [I.mug, on - 22 * u2, u2]; ANIM.shake = [shX, on, u2];
    ANIM.stools = G.stools.map(function (f) { return W * f; }); ANIM.seatY = seatY; ANIM.sR = sR;
  }
  return {sky: sky, far: far, refl: bg, mid: mid, near: near};
};
