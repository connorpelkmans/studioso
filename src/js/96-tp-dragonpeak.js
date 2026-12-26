/* ===== module: 96-tp-dragonpeak.js ===== */
/* Theme Collection, Early Supporters: Dragon's Peak's stickers, pins and flashcard style. Like the theme, they're only for Founders
   and Early Supporters: 96-tp-zreg.js marks them `exclusive` (FOUNDER_EXCLUSIVE), so they're never sold and never part of Pro. */
(() => {
  const O = "#2B2233";
  const S2 = SOw(2);
  const lg = (id, a, b, x2 = 0, y2 = 1) => `<defs><linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs>`;
  const rg = (id, a, b, cx = .35, cy = .3) => `<defs><radialGradient id="${id}" cx="${cx}" cy="${cy}" r=".8"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></radialGradient></defs>`;
  const T = (t, x, y, sz, c, w) => `<text x="${x}" y="${y}" text-anchor="middle" font-family="Lexend,Arial Rounded MT Bold,Arial,sans-serif" font-weight="800" font-size="${sz}" fill="${c}"${w ? ` textLength="${w}" lengthAdjust="spacingAndGlyphs"` : ""}>${t}</text>`;
  const f1 = v => +v.toFixed(1);
  const spark = (x, y, s, c) => `<path d="M${x} ${y - s}Q${x} ${y} ${x + s} ${y}Q${x} ${y} ${x} ${y + s}Q${x} ${y} ${x - s} ${y}Q${x} ${y} ${x} ${y - s}z" fill="${c}"/>`;
  const blush = (a, b, y, rx = 2.6, ry = 1.7) => `<ellipse cx="${a}" cy="${y}" rx="${rx}" ry="${ry}" fill="#FF8FA8" opacity=".8"/><ellipse cx="${b}" cy="${y}" rx="${rx}" ry="${ry}" fill="#FF8FA8" opacity=".8"/>`;
  const smile = (x, y, w = 2.4, sw = 1.9) => `<path d="M${x - w} ${y}q${w} ${w * .8} ${w * 2} 0" fill="none" stroke="${O}" stroke-width="${sw}" stroke-linecap="round"/>`;
  const tube = (d, c, w, ow = w + 3.6, cap = "round") => `<path d="${d}" fill="none" stroke="${O}" stroke-width="${ow}" stroke-linecap="${cap}" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="${cap}" stroke-linejoin="round"/>`;
  const tapeEdge = "M3 1.5H83L80 5.5L83 9.5L80 13.5L83 17.5L80 21.5L82 24.5H3L6 20.5L3 16.5L6 12.5L3 8.5L6 4.5z";
  // circles drawn as one shape: outlined, then filled again so only the outside edge keeps its line
  const blob = (cs, fill, w = 2.5) => cs.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${SOw(w)}/>`).join("") + cs.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`).join("");
  // a five-petal plum blossom
  const plum = (cx, cy, R, c, w = 2) => { const at = (i, k) => { const a = -Math.PI / 2 + i * 2 * Math.PI / 5; return [f1(cx + Math.cos(a) * R * k), f1(cy + Math.sin(a) * R * k)]; }, five = [0, 1, 2, 3, 4], ten = Array.from({length: 10}, (_, i) => [i / 2 + .25, i % 2 ? .52 : .42]);
    return blob(five.map(i => [...at(i, .52), f1(R * .5)]), c, w) + five.map(i => { const [x, y] = at(i, .34); return `<circle cx="${x}" cy="${y}" r="${f1(R * .2)}" fill="#F27E9C" opacity=".5"/>`; }).join("") + five.map(i => { const [x, y] = at(i - .3, .72); return `<circle cx="${x}" cy="${y}" r="${f1(R * .13)}" fill="#fff" opacity=".55"/>`; }).join("")
      + `<path d="${ten.map(([i, k]) => `M${cx} ${cy}L${at(i, k).join(" ")}`).join("")}" stroke="#C23A5A" stroke-width="${f1(R * .045 + .2)}"/>` + ten.map(([i, k]) => { const [x, y] = at(i, k); return `<circle cx="${x}" cy="${y}" r="${f1(R * .055 + .25)}" fill="#F7B733"/>`; }).join("") + `<circle cx="${cx}" cy="${cy}" r="${f1(R * .13)}" fill="#FFE27A"/>`; };
  // the flaming pearl
  const pearl = (x, y, r, id) => `<path d="M${f1(x - r * 1.1)} ${f1(y + r * .7)}C${f1(x - r * 2)} ${f1(y - r * .6)} ${f1(x - r * 1.1)} ${f1(y - r * 1.1)} ${f1(x - r * 1.2)} ${f1(y - r * 2)}C${f1(x - r * .5)} ${f1(y - r * 1.7)} ${f1(x - r * .3)} ${f1(y - r * 1.5)} ${f1(x - r * .2)} ${f1(y - r * 1.2)}C${f1(x + r * .2)} ${f1(y - r * 1.8)} ${f1(x + r * .2)} ${f1(y - r * 2.3)} ${x} ${f1(y - r * 2.8)}C${f1(x + r)} ${f1(y - r * 2.2)} ${f1(x + r * 1.2)} ${f1(y - r * 1.6)} ${f1(x + r * 1.1)} ${f1(y - r * 1.2)}C${f1(x + r * 1.4)} ${f1(y - r * 1.3)} ${f1(x + r * 1.5)} ${f1(y - r * 1.5)} ${f1(x + r * 1.6)} ${f1(y - r * 1.8)}C${f1(x + r * 2.1)} ${f1(y - r * .6)} ${f1(x + r * 1.7)} ${f1(y + r * .4)} ${f1(x + r)} ${f1(y + r * .8)}Z" fill="#FF8A3D" ${SOw(1.5)}/><circle cx="${x}" cy="${y}" r="${f1(r * 1.25)}" fill="#FFD25A"/><circle cx="${x}" cy="${y}" r="${r}" fill="url(#${id})" stroke="#C9862A" stroke-width=".7"/><circle cx="${f1(x + r * .3)}" cy="${f1(y - r * .35)}" r="${f1(r * .26)}" fill="#fff"/>`;
  // a curl, as on the lucky clouds (xiangyun)
  const curl = (cx, cy, r, turns = 1.25, dir = 1, a0 = 0) => { const n = 12, at = k => { const t = k / n, a = a0 + dir * t * turns * Math.PI * 2, d = r * (1 - t * .82); return [f1(cx + Math.cos(a) * d), f1(cy + Math.sin(a) * d)].join(" "); }; return `M${at(0)}` + Array.from({length: n}, (_, i) => { const h = i + .5, a = a0 + dir * h / n * turns * Math.PI * 2, d = r * (1 - h / n * .82) / Math.cos(turns * Math.PI / n); return `Q${f1(cx + Math.cos(a) * d)} ${f1(cy + Math.sin(a) * d)} ${at(i + 1)}`; }).join(""); };
  const mx = (d, m) => d.replace(/(-?\d*\.?\d+)[ ,](-?\d*\.?\d+)/g, (_, x, y) => `${f1(m - +x)} ${y}`);   // the same shape on the other side
  const JADE = ["#9FEBC6", "#3E9E74"], RED = ["#F0604E", "#C2302A"];

  TP_DATA.push({
    theme: "dragonpeak",
    pack: {name: "Dragon's Hoard", items: {
      dp_dragon: `${lg("dp-tp-dr", ...JADE)}${lg("dp-tp-bl", "#FFF6D8", "#F6DCA8")}<defs><radialGradient id="dp-tp-pr" cx=".62" cy=".34" r=".8"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".6" stop-color="#E9F1FF"/><stop offset="1" stop-color="#B4C6EE"/></radialGradient></defs>
        <path d="M31.9 49.7L31.5 58.1L35.5 54.5M36.6 55.5L39.4 63.4L41.8 58.6M43.0 59.0L48.9 65.0L49.0 59.5M50.3 59.3L58.4 61.7L55.9 56.9M58.6 54.5L66.4 51.4L61.4 49.2M61.6 48.4L66.8 41.9L61.5 42.4M61.3 41.8L62.0 33.4L57.8 36.9" fill="#E5533D" ${SOw(1.4)}/>
        <path d="M33 40C35 53 46 59 54 53C60 48 58 39 51 39C46 39 45 45 49 47" fill="none" stroke="${O}" stroke-width="13" stroke-linecap="round"/>
        <path d="M33 40C35 53 46 59 54 53C60 48 58 39 51 39C46 39 45 45 49 47" fill="none" stroke="#4FB585" stroke-width="9.4" stroke-linecap="round"/>
        <path d="M34.6 41C36.6 51.6 46 56.6 52.6 51.6C57 48 55.8 41.4 51 41.4" fill="none" stroke="#FFF0C4" stroke-width="3" stroke-linecap="butt" stroke-dasharray="2.8 1"/>
        <path d="M30.6 43.6Q33 54.6 41.4 57.6M56 53.4Q60 49 58.6 43.6Q57 38.6 52 37.6" fill="none" stroke="#2C8460" stroke-width="1.5" stroke-linecap="round" stroke-dasharray="1.8 2.6"/>
        <path d="M46.8 46C48.6 43.8 48.2 41.6 46.6 39.6C50 40.6 52 42.4 52.2 44.6C53.2 44.2 53.8 43.6 54.2 42.8C55.2 46.6 53.6 50 50 50C48 50 46.6 48.4 46.8 46Z" fill="#E5533D" ${SOw(1.4)}/>
        ${pearl(13.6, 54, 4.6, "dp-tp-pr")}
        <path d="M37 46Q32 51.6 24.6 51.2" fill="none" stroke="${O}" stroke-width="6.6" stroke-linecap="round"/><path d="M37 46Q32 51.6 24.6 51.2" fill="none" stroke="#4FB585" stroke-width="3.6" stroke-linecap="round"/>
        <path d="M23.6 49.6L19.4 48.6M22.8 51.4L18.6 52.6M24 53L21 56" stroke="${O}" stroke-width="3.2" stroke-linecap="round"/><path d="M23.6 49.6L19.4 48.6M22.8 51.4L18.6 52.6M24 53L21 56" stroke="#FFF0C4" stroke-width="1.3" stroke-linecap="round"/>
        ${[d => d, d => mx(d, 56)].map(m => `<path d="${m("M19 15C14.6 14.8 11.4 13 9 9.6C8 14 8.6 17 10.4 19.6C6.6 19.6 4 18.6 1.8 16.2C2 21.6 4.6 25 8.6 26.4C6 28.4 3.6 29 1 28.6C3.2 32.8 7.4 35 13 34.4C12 36.6 10.6 38 8.8 39C13.6 40.6 18 39.6 21 37Z")}" fill="#E5533D" ${SOw(2)}/><path d="${m("M16 20.6C13.6 19 12 17 11 14.6M14.4 25.6C11 24.8 7.6 23 5.2 20.6M14.6 30.6C11 31.6 7.6 31.6 5 30.8")}" fill="none" stroke="#FF9F72" stroke-width="1.5" stroke-linecap="round"/>`).join("")}
        ${[["#2B2233", 5.2], ["#F2B84A", 2.4]].map(([c, w]) => `<path d="M22.6 14C22 9.4 20.4 6 17.4 2.6M21 8.2C18.2 8.2 15.8 7 14.2 5M33.4 14C34 9.4 35.6 6 38.6 2.6M35 8.2C37.8 8.2 40.2 7 41.8 5" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`).join("")}
        <circle cx="28" cy="25" r="14.2" fill="url(#dp-tp-dr)" ${SO}/>
        <path d="M24.4 12.6C23.6 9.6 25.4 8.2 25.4 5.6C27.2 6.6 28 8 28.2 9.4C29 7.8 30 6.8 31.6 6.2C31.2 8.2 32.6 9.8 31.8 12.6Z" fill="#E5533D" ${SOw(1.5)}/>
        <path d="M18.6 19.6Q20.6 17 24.4 18.6M37.4 19.6Q35.4 17 31.6 18.6" fill="none" stroke="#F2B84A" stroke-width="2" stroke-linecap="round"/>
        <ellipse cx="28" cy="32" rx="7.8" ry="5.2" fill="url(#dp-tp-bl)" ${S2}/>
        <path d="M24.6 30.8q1 -1.2 2 0M29.4 30.8q1 -1.2 2 0" fill="none" stroke="${O}" stroke-width="1.3" stroke-linecap="round"/>
        <path d="M20.8 32Q14.4 32.6 12.6 38Q12 41 14.4 41M35.2 32Q41.6 31.6 44 35.4Q45.2 38 43 38.6" fill="none" stroke="${O}" stroke-width="3" stroke-linecap="round"/><path d="M20.8 32Q14.4 32.6 12.6 38Q12 41 14.4 41M35.2 32Q41.6 31.6 44 35.4Q45.2 38 43 38.6" fill="none" stroke="#FFD25A" stroke-width="1.3" stroke-linecap="round"/>
        ${EYES(22.6, 33.4, 24, 2.5)}${blush(18.4, 37.6, 28.4, 2, 1.3)}${smile(28, 33.8, 1.6, 1.4)}`,
      dp_pagoda: `${lg("dp-tp-wl", "#E8503E", "#B82C26")}${lg("dp-tp-rf", "#54B08A", "#25705A")}
        <path d="M32 1.4C34 4 34 5.4 33 6.6H31C30 5.4 30 4 32 1.4Z" fill="#FFD25A" ${SOw(1.3)}/><path d="M29.4 9.2H34.6M30.2 6.8H33.8" stroke="${O}" stroke-width="3.4" stroke-linecap="round"/><path d="M29.4 9.2H34.6M30.2 6.8H33.8" stroke="#F2B84A" stroke-width="1.4" stroke-linecap="round"/>
        <rect x="23.4" y="19" width="17.2" height="9" fill="url(#dp-tp-wl)" ${S2}/><rect x="28.6" y="20.8" width="6.8" height="5" fill="#FFE9A8" ${SOw(1)}/><path d="M32 20.8V25.8M28.6 23.4H35.4" stroke="#8E2420" stroke-width=".7"/>
        <path d="M12.4 17.4Q23 18.4 27.6 10.6H36.4Q41 18.4 51.6 17.4Q49.6 22 45 22H19Q14.4 22 12.4 17.4Z" fill="url(#dp-tp-rf)" ${SO}/><path d="M30.6 12.6Q29.6 17 25.4 20M33.4 12.6Q34.4 17 38.6 20" fill="none" stroke="#1C5A46" stroke-width="1" stroke-linecap="round"/><path d="M17.6 21H46.4" stroke="#F2B84A" stroke-width="1.5" stroke-linecap="round" stroke-dasharray="1.4 1.8"/>
        <rect x="19.4" y="33" width="25.2" height="10" fill="url(#dp-tp-wl)" ${S2}/><path d="M22.4 35.2H27.4V40H22.4ZM29.5 35.2H34.5V40H29.5ZM36.6 35.2H41.6V40H36.6Z" fill="#FFE9A8" ${SOw(1)}/><path d="M24.9 35.2V40M32 35.2V40M39.1 35.2V40" stroke="#8E2420" stroke-width=".7"/>
        <path d="M6.4 31.4Q20 32.4 25.4 25H38.6Q44 32.4 57.6 31.4Q55.4 36.4 50 36.4H14Q8.6 36.4 6.4 31.4Z" fill="url(#dp-tp-rf)" ${SO}/><path d="M29.6 27Q28.6 31 22.6 34.4M34.4 27Q35.4 31 41.4 34.4M26 28.6Q22.6 32.6 17.4 34" fill="none" stroke="#1C5A46" stroke-width="1" stroke-linecap="round"/><path d="M12.4 35.4H51.6" stroke="#F2B84A" stroke-width="1.5" stroke-linecap="round" stroke-dasharray="1.4 1.8"/>
        <rect x="15" y="47" width="34" height="12.4" fill="url(#dp-tp-wl)" ${S2}/><path d="M18 50.4H24.6V56H18ZM39.4 50.4H46V56H39.4Z" fill="#FFE9A8" ${SOw(1)}/><path d="M21.3 50.4V56M42.7 50.4V56M18 53.2H24.6M39.4 53.2H46" stroke="#8E2420" stroke-width=".7"/>
        <path d="M28 59.4V51.4Q32 48.6 36 51.4V59.4Z" fill="#4A1A1E" ${SOw(1.2)}/><path d="M28.8 59V51.8L31 51V59Z" fill="#8A4A2A"/><path d="M33 59V51L35.2 51.8V59Z" fill="#8A4A2A"/>
        <path d="M1.8 45.6Q17 46.8 23.4 39.4H40.6Q47 46.8 62.2 45.6Q59.8 51 53.8 51H10.2Q4.2 51 1.8 45.6Z" fill="url(#dp-tp-rf)" ${SO}/><path d="M28.6 41.4Q27.6 45.4 20.4 49M35.4 41.4Q36.4 45.4 43.6 49M24.4 43Q20 47 13.6 48.6M39.6 43Q44 47 50.4 48.6" fill="none" stroke="#1C5A46" stroke-width="1" stroke-linecap="round"/><path d="M8.8 50H55.2" stroke="#F2B84A" stroke-width="1.5" stroke-linecap="round" stroke-dasharray="1.4 1.8"/>
        <path d="M8 62.6L10 58.8H54L56 62.6Z" fill="#D9CFDD" ${S2}/><path d="M26.6 62.6L27.6 58.8H36.4L37.4 62.6Z" fill="#F4ECF0" ${SOw(1.2)}/><path d="M27 60.8H37" stroke="#A89AB4" stroke-width=".9"/>`,
      dp_lantern: `${rg("dp-tp-ln", "#FFB05A", "#C82A24", .5, .5)}${lg("dp-tp-lc", "#FFD978", "#D9942E")}
        <path d="M32 1.4C29 1.4 29 5 32 5.2V9" fill="none" stroke="${O}" stroke-width="2" stroke-linecap="round"/>
        <rect x="24" y="7.6" width="16" height="5" rx="1.4" fill="url(#dp-tp-lc)" ${SO}/>
        <ellipse cx="32" cy="29.4" rx="22" ry="17.6" fill="url(#dp-tp-ln)" ${SO}/>
        <path d="M27.6 12.6Q17.6 29.4 27.6 46.2M23.6 13.6Q7 29.4 23.6 45.2M36.4 12.6Q46.4 29.4 36.4 46.2M40.4 13.6Q57 29.4 40.4 45.2" fill="none" stroke="#8E1E1C" stroke-width="1.2" opacity=".6"/>
        <path d="M32 18.6L42.8 29.4L32 40.2L21.2 29.4Z" fill="#B8241F" stroke="#FFD25A" stroke-width="1.8" stroke-linejoin="round"/>
        <path d="M32 23.6V34.2M26.8 28.6V34.2H37.2V28.6" fill="none" stroke="#FFE59A" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M13.6 23.6Q15.6 18.6 19.8 16.4" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".5"/>
        <rect x="24" y="46.2" width="16" height="5" rx="1.4" fill="url(#dp-tp-lc)" ${SO}/>
        <path d="M32 51.2V54" stroke="${O}" stroke-width="2"/><circle cx="32" cy="54.2" r="1.9" fill="#4FB585" ${SOw(1.2)}/>
        <path d="M29.6 56.2H34.4L35.8 63H28.2Z" fill="#E5533D" ${SOw(1.6)}/><path d="M30.6 58V62.4M32 58V62.4M33.4 58V62.4" stroke="#8E1E1C" stroke-width=".7"/>
        ${spark(57, 9, 3.2, "#FFE27A")}${spark(7, 50, 2.6, "#FFE27A")}`,
      dp_gate: `${lg("dp-tp-gt", "#E8503E", "#B82C26")}${lg("dp-tp-gr", "#54B08A", "#25705A")}${lg("dp-tp-pl", "#FFF0BE", "#F2C45E")}
        <path d="M5.4 61.8L8 57.4H56L58.6 61.8Z" fill="#D9CFDD" ${S2}/>
        <rect x="8.4" y="36" width="5" height="22" fill="url(#dp-tp-gt)" ${S2}/><rect x="50.6" y="36" width="5" height="22" fill="url(#dp-tp-gt)" ${S2}/>
        <rect x="19" y="17" width="6" height="41" fill="url(#dp-tp-gt)" ${S2}/><rect x="39" y="17" width="6" height="41" fill="url(#dp-tp-gt)" ${S2}/>
        <path d="M13.4 38.6H19V43.6H13.4ZM45 38.6H50.6V43.6H45Z" fill="#2F8A6C" ${SOw(1.6)}/><path d="M14.6 41.1h3.4M46 41.1h3.4" stroke="#FFD25A" stroke-width="1.2" stroke-linecap="round"/>
        <rect x="22" y="37" width="20" height="4.6" fill="url(#dp-tp-gt)" ${S2}/><path d="M25.6 39.3q1.6 -1.8 3.2 0M30.4 39.3q1.6 -1.8 3.2 0M35.2 39.3q1.6 -1.8 3.2 0" fill="none" stroke="#FFD25A" stroke-width="1" stroke-linecap="round"/>
        <rect x="22" y="19.4" width="20" height="17.6" fill="#2F8A6C" ${S2}/><rect x="24.4" y="21.8" width="15.2" height="12.8" fill="url(#dp-tp-pl)" ${SOw(1.2)}/>
        <path d="M32 24.6V32M28 28V32H36V28" fill="none" stroke="#A3241E" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M2.4 32Q9 33.4 11 28.6H18.6V36.6H7.4Q3.6 36.6 2.4 32ZM61.6 32Q55 33.4 53 28.6H45.4V36.6H56.6Q60.4 36.6 61.6 32Z" fill="url(#dp-tp-gr)" ${S2}/><path d="M13 30.4Q12.6 33 10.6 34.6M16.4 30.4V34.6M51 30.4Q51.4 33 53.4 34.6M47.6 30.4V34.6" fill="none" stroke="#1C5A46" stroke-width="1" stroke-linecap="round"/><path d="M7.4 35.8H18M56.6 35.8H46" stroke="#F2B84A" stroke-width="1.3" stroke-dasharray="1.2 1.5" stroke-linecap="round"/>
        <path d="M8.6 12.4Q18.6 14 22.6 6.4H41.4Q45.4 14 55.4 12.4Q53 18.8 46.6 18.8H17.4Q11 18.8 8.6 12.4Z" fill="url(#dp-tp-gr)" ${SO}/><path d="M26.4 8.6Q25.4 13 19.8 16.4M30.2 8.6V16.6M33.8 8.6V16.6M37.6 8.6Q38.6 13 44.2 16.4" fill="none" stroke="#1C5A46" stroke-width="1.1" stroke-linecap="round"/><path d="M15.6 17.7H48.4" stroke="#F2B84A" stroke-width="1.6" stroke-linecap="round" stroke-dasharray="1.4 1.9"/>
        <path d="M21.4 6.4Q18.6 5.4 19.4 2.4Q22 3 22.6 5H41.4Q42 3 44.6 2.4Q45.4 5.4 42.6 6.4Z" fill="#F2B84A" ${SOw(1.5)}/>
        <path d="M10.9 45.6V48M53.1 45.6V48" stroke="${O}" stroke-width="0"/>
        ${[16.2, 47.8].map(x => `<path d="M${x} 43.6V46" stroke="${O}" stroke-width="1.2"/><ellipse cx="${x}" cy="48.6" rx="2.4" ry="2.7" fill="#FF8A4A" ${SOw(1.2)}/><path d="M${x} 51.3V53.6" stroke="#E2A030" stroke-width="1.2" stroke-linecap="round"/>`).join("")}
        <path d="M17 58.4Q17 53.6 22 53.6Q27 53.6 27 58.4ZM37 58.4Q37 53.6 42 53.6Q47 53.6 47 58.4Z" fill="#C9BCD0" ${SOw(1.5)}/>`,
      dp_plum: `${tube("M5 61C15 53 20 47 27 41C36 33 47 24 58 6", "#7A4A30", 4.4)}${tube("M31 37.4C38 40 45 45 52 54", "#7A4A30", 2.8)}${tube("M43 25C47 26.4 52 26 57 22", "#7A4A30", 2.4)}${tube("M20 47C15.6 45 11 44.6 7 45.6", "#7A4A30", 2.4)}
        <path d="M8 58.6C16 52 21.6 46.2 28 40.4C36 33 45 25 54 12.6" fill="none" stroke="#B27A52" stroke-width="1.3" stroke-linecap="round" opacity=".8"/>
        ${[[57, 5.6, 3.6], [58.4, 21, 3.2], [6.6, 45.4, 3], [53, 55.6, 3.4]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#F2809E" ${SOw(1.6)}/><path d="M${f1(x - r * .5)} ${f1(y - r * .1)}Q${x} ${f1(y - r * .8)} ${f1(x + r * .5)} ${f1(y - r * .2)}" fill="none" stroke="#FFD0DC" stroke-width="1" stroke-linecap="round"/>`).join("")}
        ${plum(46, 41, 9.6, "#FFD6E2", 1.8)}${plum(41, 15, 9, "#FFE4EC", 1.8)}${plum(22, 29, 18, "#FFB8CC", 2.4)}`,
      dp_panda: `${lg("dp-tp-pd", "#EE7E40", "#C44E1E")}
        <path d="M9 24C6 14 9 6 14 5C19 5 24 10 25 15Z" fill="url(#dp-tp-pd)" ${SO}/><path d="M55 24C58 14 55 6 50 5C45 5 40 10 39 15Z" fill="url(#dp-tp-pd)" ${SO}/>
        <path d="M12 19C11 13 12 9.6 14.6 9.4C17 9.6 19.6 12 20.4 15Z" fill="#3A2220"/><path d="M52 19C53 13 52 9.6 49.4 9.4C47 9.6 44.4 12 43.6 15Z" fill="#3A2220"/>
        <path d="M32 12C47 12 57 22 57 34C57 47 46 55 32 55C18 55 7 47 7 34C7 22 17 12 32 12Z" fill="url(#dp-tp-pd)" ${SO}/>
        <ellipse cx="22.4" cy="23.6" rx="4.4" ry="2.6" fill="#FFF6EE"/><ellipse cx="41.6" cy="23.6" rx="4.4" ry="2.6" fill="#FFF6EE"/>
        <path d="M14 38C14 31 23 30 32 34C41 30 50 31 50 38C50 46 42 51 32 51C22 51 14 46 14 38Z" fill="#FFF6EE" ${S2}/>
        <path d="M23.4 34Q22.6 38.6 19.6 41.6M40.6 34Q41.4 38.6 44.4 41.6" fill="none" stroke="#8A3412" stroke-width="2.4" stroke-linecap="round"/>
        ${EYES(24, 40, 30.4, 2.6)}
        <ellipse cx="32" cy="38.6" rx="3" ry="2.1" fill="${O}"/>
        <path d="M32 40.6V42.2M32 42.2Q30 44.4 27.8 42.8M32 42.2Q34 44.4 36.2 42.8" fill="none" stroke="${O}" stroke-width="1.5" stroke-linecap="round"/>
        ${blush(18.6, 45.4, 44, 2.2, 1.4)}`,
      dp_cloud: `${lg("dp-tp-cl", "#FFFFFF", "#FBDCE0")}
        <path d="M11 47C4.6 47 2 42 3.8 38C5.4 34.6 9 33 12.4 33.8C11.6 24 18.6 16.6 27.4 16.6C33.8 16.6 38.8 20 40.8 24.8C47 21.8 54.4 25.6 54.6 33C60 33 62.8 37 61.8 41.4C61 45 57.8 47 54 47H45C50.4 47.4 53 50 52 53.2C51.2 55.6 48.8 56.6 46 56.6H19C14.6 56.6 13.6 51.4 17.6 50.2H33C35 50 35 47.2 33 47Z" fill="url(#dp-tp-cl)" ${SO}/>
        <path d="M17 44H54.4C56.8 43.8 58.4 42.4 58.8 40.4" fill="none" stroke="#F4BCC4" stroke-width="2" stroke-linecap="round"/><path d="M20 53.4H45.6Q48.4 53.2 48.6 51.4" fill="none" stroke="#F4BCC4" stroke-width="1.7" stroke-linecap="round"/>
        <path d="${curl(11.6, 40.2, 4.2, 1.2, 1, 2.6)}" fill="none" stroke="#E08A3A" stroke-width="1.9" stroke-linecap="round"/>
        <path d="${curl(28.6, 29.4, 9, 1.7, 1, 2.6)}" fill="none" stroke="#E08A3A" stroke-width="2.2" stroke-linecap="round"/>
        <path d="${curl(46.4, 36, 5, 1.35, 1, 2.6)}" fill="none" stroke="#E08A3A" stroke-width="2" stroke-linecap="round"/>
        ${spark(8, 16, 3.2, "#FFE27A")}${spark(57, 14, 2.6, "#9FEBC6")}`,
      dp_badge: `${lg("dp-tp-bd", "#E0483C", "#A62822")}${rg("dp-tp-bp", "#FFFFFF", "#B4C6EE", .62, .34)}
        <rect x="3" y="14" width="58" height="36" rx="10" fill="url(#dp-tp-bd)" ${SO}/>
        <path d="M6 18H58M6 46H58" stroke="#F2C14E" stroke-width="1.6" stroke-dasharray="3 2"/>
        ${T("DRAGON", 24.6, 30, 9.6, "#FFE08A", 34)}${T("MODE!", 24.6, 42.4, 10.6, "#FFFFFF", 30)}
        ${pearl(49.8, 36.6, 4.4, "dp-tp-bp")}
        ${spark(9, 10, 3.4, "#FFE27A")}${spark(56, 56, 3, "#9FEBC6")}`
    }},
    pins: [
      {id: "tp-dragonpeak-jade", name: "Jade Disc Pin", kind: "badge", desc: "A round jade disc carved with a ring of clouds, tied with a little red knot.",
        svg: `<svg viewBox="0 0 30 30"><defs><radialGradient id="dp-tpp-j" cx=".36" cy=".3" r=".8"><stop offset="0" stop-color="#B8F2D6"/><stop offset="1" stop-color="#2E8A62"/></radialGradient></defs>
          <path d="M15 1.6L17.4 4L15 6.4L12.6 4Z" fill="#D8362E" stroke="#5A1A14" stroke-width=".7"/><path d="M13.6 5.6L12 9M16.4 5.6L18 9" stroke="#D8362E" stroke-width="1.2" stroke-linecap="round"/>
          <circle cx="15" cy="17" r="11.4" fill="url(#dp-tpp-j)" stroke="#164A34" stroke-width="1.1"/>
          <circle cx="15" cy="17" r="3.8" fill="#1E5E44" stroke="#164A34" stroke-width=".8"/>
          <circle cx="15" cy="17" r="7.6" fill="none" stroke="#E6FFF2" stroke-width=".9" stroke-dasharray="2.2 1.6" opacity=".8"/>
          <ellipse cx="10.4" cy="11.6" rx="2.4" ry="1.2" fill="#fff" opacity=".55" transform="rotate(-34 10.4 11.6)"/></svg>`},
      {id: "tp-dragonpeak-washi", name: "Plum Blossom Washi", kind: "tape", desc: "Red washi tape with white plum blossoms and little gold lucky clouds.",
        svg: `<svg viewBox="0 0 86 26"><path d="${tapeEdge}" fill="#D23A30" opacity=".94"/>
          ${[[18, 13, 9], [46, 11, 8], [70, 14, 9]].map(([x, y, R]) => { const ps = [0, 1, 2, 3, 4].map(i => { const a = -Math.PI / 2 + i * 2 * Math.PI / 5; return `<circle cx="${f1(x + Math.cos(a) * R * .5)}" cy="${f1(y + Math.sin(a) * R * .5)}" r="${f1(R * .45)}" fill="#FFF4F6"/>`; }).join(""); return ps + `<circle cx="${x}" cy="${y}" r="${f1(R * .2)}" fill="#F2B84A"/>`; }).join("")}
          ${[[32, 18], [58, 8]].map(([x, y]) => `<path d="${curl(x, y, 3.4, 1.15, 1, 0)}" fill="none" stroke="#F2C14E" stroke-width="1.1" stroke-linecap="round"/>`).join("")}
          <path d="M6 3.6H80M6 22.4H80" stroke="#F2C14E" stroke-width=".7" opacity=".7"/></svg>`}
    ],
    card: {id: "tp-dragonpeak", name: "Imperial Lacquer", desc: "Red lacquer and gold: a band of gold dragon scales with the flaming pearl at its center, gold lucky clouds in the corners and rolling gold waves along the bottom. Red-black lacquer in dark mode."}
  });
})();
/* end of module 96-tp-dragonpeak.js */
