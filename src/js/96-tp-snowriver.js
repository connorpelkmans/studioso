/* ===== module: 96-tp-snowriver.js ===== */
/* Theme Collection, New Theme Ideas */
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
  const tapeEdge = "M3 1.5H83L80 5.5L83 9.5L80 13.5L83 17.5L80 21.5L82 24.5H3L6 20.5L3 16.5L6 12.5L3 8.5L6 4.5z";
  // a six-armed snowflake, drawn as strokes
  const flake = (x, y, r, c, w) => `<path d="${Array.from({length: 6}, (_, i) => { const a = i * Math.PI / 3 - Math.PI / 2, cs = Math.cos(a), sn = Math.sin(a), bx = x + cs * r * .55, by = y + sn * r * .55;
    return `M${x} ${y}L${f1(x + cs * r)} ${f1(y + sn * r)}M${f1(bx)} ${f1(by)}L${f1(bx + Math.cos(a + .8) * r * .3)} ${f1(by + Math.sin(a + .8) * r * .3)}M${f1(bx)} ${f1(by)}L${f1(bx + Math.cos(a - .8) * r * .3)} ${f1(by + Math.sin(a - .8) * r * .3)}`; }).join("")}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`;
  // a snowy fir standing at (x, y)
  const fir = (x, y, h, fill) => { const w = h * .34; return `<path d="M${x} ${f1(y - h)}L${f1(x + w * .5)} ${f1(y - h * .6)}L${f1(x + w * .22)} ${f1(y - h * .58)}L${f1(x + w * .8)} ${f1(y - h * .28)}L${f1(x + w * .3)} ${f1(y - h * .26)}L${f1(x + w)} ${f1(y - h * .06)}L${f1(x - w)} ${f1(y - h * .06)}L${f1(x - w * .3)} ${f1(y - h * .26)}L${f1(x - w * .8)} ${f1(y - h * .28)}L${f1(x - w * .22)} ${f1(y - h * .58)}L${f1(x - w * .5)} ${f1(y - h * .6)}Z" fill="${fill}" ${SOw(1.3)}/><path d="M${x} ${f1(y - h)}L${f1(x - w * .5)} ${f1(y - h * .6)}L${f1(x - w * .1)} ${f1(y - h * .62)}Z M${f1(x - w * .22)} ${f1(y - h * .5)}L${f1(x - w * .8)} ${f1(y - h * .28)}L${f1(x - w * .3)} ${f1(y - h * .32)}Z" fill="#FFFFFF"/><path d="M${x} ${f1(y - h * .06)}V${y}" stroke="${O}" stroke-width="2.2" stroke-linecap="round"/>`; };

  TP_DATA.push({
    theme: "snowriver",
    pack: {name: "Quiet Riverbank", items: {
      snowriver_cabin: `${lg("snowriver-tp-rf", "#4E8A72", "#2C5446")}
        <path d="M4 56Q32 50 60 56V60H4Z" fill="#FFFFFF" ${S2}/>
        <path d="M46 26V12H53V32Z" fill="#9A9CA2" ${S2}/><rect x="45" y="9.4" width="9" height="4" rx="2" fill="#FFFFFF" ${SOw(1.4)}/>
        <circle cx="52" cy="5" r="2.6" fill="#C8CED6" opacity=".9"/>
        <rect x="13" y="30" width="38" height="25" fill="#5A3424" ${S2}/>
        ${[34, 39, 44, 49, 54].map(y => `<rect x="11" y="${y - 2.2}" width="42" height="4.4" rx="2.2" fill="#9A5E3A" ${SOw(1)}/><circle cx="11" cy="${y}" r="2.2" fill="#E0B07A" ${SOw(1)}/><circle cx="53" cy="${y}" r="2.2" fill="#E0B07A" ${SOw(1)}/>`).join("")}
        <path d="M6 32L32 11L58 32Z" fill="url(#snowriver-tp-rf)" ${S2}/>
        <path d="M5 32Q6 28 9 28L32 9L55 28Q58 28 59 32Q55 30 52 31L32 15L12 31Q9 30 5 32Z" fill="#FFFFFF" ${SOw(1.6)}/>
        <rect x="16" y="38" width="9" height="8" fill="#FFC46E" ${SOw(1.4)}/><path d="M20.5 38V46M16 42H25" stroke="#7A4A2A" stroke-width="1"/>
        <rect x="29" y="40" width="7" height="15" rx="1" fill="#6E3E26" ${SOw(1.4)}/>`,
      snowriver_flake: `${flake(32, 32, 25, O, 6.4)}${flake(32, 32, 25, "#DDEBF6", 3.4)}${flake(32, 32, 25, "#FFFFFF", 1.2)}
        <circle cx="32" cy="32" r="8" fill="#FFFFFF" ${S2}/><circle cx="29" cy="31" r="1.6" fill="${O}"/><circle cx="35" cy="31" r="1.6" fill="${O}"/>${smile(32, 34.4, 1.6, 1.3)}
        ${spark(54, 10, 3.4, "#A9C4D8")}${spark(9, 55, 2.6, "#A9C4D8")}`,
      snowriver_fir: `<path d="M6 56Q32 50 58 56V59H6Z" fill="#FFFFFF" ${S2}/>${fir(22, 55, 30, "#46545D")}${fir(40, 56, 44, "#3E4B4D")}${spark(55, 12, 3.4, "#A9C4D8")}`,
      snowriver_duck: `${rg("snowriver-tp-dk", "#5DB07E", "#1C553A", .4, .32)}
        <path d="M45 40Q54 37 58 30Q58.6 41 50 46Z" fill="#EEF0F2" ${S2}/><path d="M50 35Q52 30 49.4 29.4" fill="none" stroke="${O}" stroke-width="1.6" stroke-linecap="round"/>
        <path d="M32 33C46 33 53 40 53 47C53 52 44 54 32 54C20 54 11 52 11 47C11 40 18 33 32 33Z" fill="#CBD1D6" ${SO}/>
        <path d="M32 34.4C39 34.4 43 38 44.4 42.4C40.4 45.4 36.4 46.4 32 46.4C27.6 46.4 23.6 45.4 19.6 42.4C21 38 25 34.4 32 34.4Z" fill="#8A4A30"/>
        <path d="M38 41Q48 40 51 46Q45 49.4 38.6 46.6Z" fill="#8E857B" ${S2}/><path d="M41 45.6Q45.6 46.4 49.6 45" fill="none" stroke="#3B62C4" stroke-width="2" stroke-linecap="round"/>
        <path d="M3 49Q17 45.6 32 49T61 49V58H3Z" fill="#7D8893"/><path d="M7 49.6Q19 46.6 32 49.6T57 49.6M16 54.6Q24 52.6 32 54.6" fill="none" stroke="#DDE6EE" stroke-width="1.6" stroke-linecap="round"/>
        <circle cx="32" cy="21.6" r="13" fill="url(#snowriver-tp-dk)" ${SO}/>
        <path d="M22.6 34Q32 38.4 41.4 34" fill="none" stroke="${O}" stroke-width="3.8" stroke-linecap="round"/><path d="M22.6 34Q32 38.4 41.4 34" fill="none" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round"/>
        <path d="M23 17Q25 12 30 10.4" fill="none" stroke="#A6E0BA" stroke-width="1.8" stroke-linecap="round" opacity=".8"/>
        ${EYES(26.4, 37.6, 20.4, 2.4)}${blush(22, 42, 26.4, 2, 1.3)}
        <path d="M27.6 25.4Q32 23.4 36.4 25.4Q37 28.8 32 29.4Q27 28.8 27.6 25.4Z" fill="#E9C541" ${S2}/><ellipse cx="32" cy="24.8" rx="1.2" ry=".6" fill="#3A3220"/>
        ${spark(55, 12, 3.2, "#A9C4D8")}`,
      snowriver_mug: `${lg("snowriver-tp-mg", "#4E8A72", "#2C5446")}
        <path d="M24 6Q20 11 24 15T24 24M34 4Q30 9 34 13T34 22" fill="none" stroke="#C4CCD4" stroke-width="2.4" stroke-linecap="round"/>
        <path d="M46 32H50Q57 32 57 40Q57 48 48 48H45" fill="none" stroke="${O}" stroke-width="6" stroke-linecap="round"/><path d="M46 32H50Q57 32 57 40Q57 48 48 48H45" fill="none" stroke="#3C6E5C" stroke-width="3" stroke-linecap="round"/>
        <path d="M10 26H48V48Q48 58 38 58H20Q10 58 10 48Z" fill="url(#snowriver-tp-mg)" ${SO}/>
        <ellipse cx="29" cy="26" rx="19" ry="4" fill="#7A4A30" ${S2}/><ellipse cx="25" cy="25" rx="5" ry="2" fill="#FFFFFF"/><ellipse cx="33" cy="26.4" rx="4" ry="1.6" fill="#FFFFFF"/>
        ${flake(29, 42, 7, "#FFFFFF", 1.6)}`,
      snowriver_mitten: `${lg("snowriver-tp-mt", "#D8574A", "#A83A30")}
        <path d="M18 52V26C18 15 24 9 32 9C40 9 44 15 44 23V34L49 28C52 25 57 28 54 32L44 46V52Z" fill="url(#snowriver-tp-mt)" ${SO}/>
        <rect x="15" y="50" width="32" height="9" rx="3" fill="#F2E8D6" ${S2}/><path d="M20 51V58M25 51V58M30 51V58M35 51V58M40 51V58" stroke="#D8CBB4" stroke-width="1.2"/>
        <path d="M22 22L26 26L30 22L34 26L38 22M22 32L26 36L30 32L34 36L38 32" fill="none" stroke="#FFFFFF" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" opacity=".85"/>
        ${spark(54, 12, 3.4, "#A9C4D8")}`,
      snowriver_scene: `${lg("snowriver-tp-sk", "#B4BFCB", "#E2E7EC")}
        <rect x="4" y="6" width="56" height="52" rx="12" fill="url(#snowriver-tp-sk)" ${SO}/>
        <path d="M18 38Q34 18 58.8 22V38Z" fill="#98A3AD"/>
        ${[[30, 34], [36, 30], [42, 27], [48, 26], [54, 26], [40, 35], [47, 33], [53, 34]].map(([x, y]) => `<path d="M${x} ${y - 6}L${x + 2.4} ${y}H${x - 2.4}Z" fill="#46545D"/><path d="M${x} ${y - 6}L${x - 1.2} ${y - 3}L${x} ${y - 3.6}Z" fill="#FFFFFF"/>`).join("")}
        ${[10, 15, 50, 55].map((x, i) => `<path d="M${x} ${38 - (i % 2 ? 8 : 12)}V38" stroke="#6E6672" stroke-width="1.4"/><path d="M${x} ${32 - (i % 2 ? 2 : 6)}L${x - 3} ${28 - (i % 2 ? 2 : 6)}M${x} ${33 - (i % 2 ? 2 : 6)}L${x + 3} ${29 - (i % 2 ? 2 : 6)}" stroke="#6E6672" stroke-width="1"/>`).join("")}
        <rect x="24" y="31" width="13" height="7" fill="#8A5234"/><path d="M22 32L30.5 26L39 32Z" fill="#FFFFFF" ${SOw(1)}/><rect x="26" y="33" width="3" height="2.6" fill="#FFC46E"/>
        <path d="M5.2 38H58.8V46Q58.8 56.8 48 56.8H16Q5.2 56.8 5.2 46Z" fill="#7D8893"/><path d="M5.2 38.6H58.8" stroke="#FFFFFF" stroke-width="2.4"/>
        <path d="M12 46H22M32 50H46M18 53H28" stroke="#DDE6EE" stroke-width="1.2" stroke-linecap="round" opacity=".8"/>
        <rect x="4" y="6" width="56" height="52" rx="12" fill="none" ${SO}/>`,
      snowriver_badge: `${lg("snowriver-tp-bd", "#55626E", "#36414C")}
        <rect x="3" y="14" width="58" height="36" rx="10" fill="url(#snowriver-tp-bd)" ${SO}/>
        <path d="M5 44Q20 38 32 42T59 40V46Q59 48 57 48H7Q5 48 5 46Z" fill="#FFFFFF" opacity=".85"/>
        ${T("SO COZY", 32, 36, 11, "#FFFFFF", 44)}
        ${flake(54, 13, 7, O, 4)}${flake(54, 13, 7, "#FFFFFF", 1.8)}${spark(9, 50, 3, "#F7C46E")}`
    }},
    pins: [
      {id: "tp-snowriver-flake", name: "Snowflake Pin", kind: "badge", desc: "A frosty six-armed snowflake with a glossy centre.",
        svg: `<svg viewBox="0 0 30 30">${flake(15, 15, 12.6, O, 3.6)}${flake(15, 15, 12.6, "#DDEBF6", 1.8)}
          <circle cx="15" cy="15" r="3.6" fill="#FFFFFF" ${SOw(1.1)}/><circle cx="14" cy="14" r="1" fill="#A9C4D8"/></svg>`},
      {id: "tp-snowriver-firs", name: "Snowy Firs", kind: "tape", desc: "Washi tape with a row of snow-dusted firs on frosty grey.",
        svg: `<svg viewBox="0 0 86 26"><defs><clipPath id="snowriver-pin-fc"><path d="${tapeEdge}"/></clipPath></defs>
          <g clip-path="url(#snowriver-pin-fc)" opacity=".95"><rect x="0" y="0" width="86" height="26" fill="#C9D2DC"/>
          ${[6, 16, 26, 36, 46, 56, 66, 76].map((x, i) => `<path d="M${x} ${i % 2 ? 6 : 4}L${x + 5} ${i % 2 ? 22 : 21}H${x - 5}Z" fill="${i % 2 ? "#46545D" : "#3C6E5C"}"/><path d="M${x} ${i % 2 ? 6 : 4}L${x - 2} ${i % 2 ? 11 : 10}L${x + 1} ${i % 2 ? 10 : 9}Z" fill="#FFFFFF"/>`).join("")}
          <rect x="0" y="21" width="86" height="5" fill="#FFFFFF"/>
          ${[[11, 5], [31, 8], [51, 4], [71, 7], [21, 15], [61, 14]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r=".9" fill="#FFFFFF"/>`).join("")}</g></svg>`}
    ],
    card: {id: "tp-snowriver", name: "Snowy Riverbank", desc: "A soft grey winter sky over a misty hill of snowy firs, frosted bare trees along a quiet river, and a little log cabin with one window lit. Falling snow and a warm glow in dark mode."}
  });
})();
/* end of module 96-tp-snowriver.js */


