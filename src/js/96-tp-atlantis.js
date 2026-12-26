/* ===== module: 96-tp-atlantis.js ===== */
/* Theme Collection, Founders & Early Supporters: Atlantis's stickers, pins and flashcard style. Like the theme, they're only for
   Founders and Early Supporters: 96-tp-zreg.js marks them `exclusive` (FOUNDER_EXCLUSIVE), so they're never sold and never Pro. */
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
  const bub = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="rgba(255,255,255,.35)" stroke="#7FCFE0" stroke-width="1.1"/><circle cx="${f1(x - r * .35)}" cy="${f1(y - r * .35)}" r="${f1(r * .3)}" fill="#fff"/>`;
  const tapeEdge = "M3 1.5H83L80 5.5L83 9.5L80 13.5L83 17.5L80 21.5L82 24.5H3L6 20.5L3 16.5L6 12.5L3 8.5L6 4.5z";
  // the ribs of a scallop shell fanning from (x, y) to n points on an arc of radius r, between angles a0 and a1 (degrees)
  const ribs = (x, y, r, n, a0, a1) => Array.from({length: n}, (_, i) => { const a = (a0 + (a1 - a0) * i / (n - 1)) * Math.PI / 180; return `M${x} ${y}L${f1(x + Math.cos(a) * r)} ${f1(y + Math.sin(a) * r)}`; }).join("");

  TP_DATA.push({
    theme: "atlantis",
    pack: {name: "Sunken Treasures", items: {
      atl_palace: `${lg("atl-tp-dm", "#7FE6EE", "#1F8FA6")}${lg("atl-tp-mb", "#FFFFFF", "#D2E4EA")}
        <path d="M32 .8L35.8 5.4L34.4 12.4H29.6L28.2 5.4Z" fill="#A6F5EE" ${SOw(1.6)}/><path d="M32 2.4L34.4 5.8L33.4 11.4H32Z" fill="#4FCFD0"/>
        <path d="M13 36C13 20 21 12 32 12C43 12 51 20 51 36Z" fill="url(#atl-tp-dm)" ${SO}/>
        <path d="M20.6 35C20.6 24 25 16 31 13.4M43.4 35C43.4 24 39 16 33 13.4" fill="none" stroke="#F2C14E" stroke-width="1.8"/>
        <rect x="7" y="35" width="50" height="6" rx="1.6" fill="#F2C14E" ${S2}/>
        <rect x="9" y="41" width="46" height="17" fill="url(#atl-tp-mb)" ${S2}/>
        <path d="M14.5 43V56M21 43V56M43 43V56M49.5 43V56" stroke="#9FBFC8" stroke-width="3" stroke-linecap="round"/>
        <path d="M27 58V50A5 5 0 0 1 37 50V58Z" fill="#14506A" ${SOw(1.6)}/>
        <rect x="5" y="57" width="54" height="4" rx="1.4" fill="#D2E4EA" ${S2}/>
        <path d="M54 58V52M54 55Q50.6 53.4 50.8 49.6M54 54Q57.6 52.4 57.6 48.4" fill="none" stroke="${O}" stroke-width="5" stroke-linecap="round"/><path d="M54 58V52M54 55Q50.6 53.4 50.8 49.6M54 54Q57.6 52.4 57.6 48.4" fill="none" stroke="#FF8A7E" stroke-width="2.4" stroke-linecap="round"/>
        ${EYES(27, 37, 27, 2.2)}${blush(23, 41, 31, 2, 1.3)}${smile(32, 30.4, 1.9, 1.6)}
        ${bub(8, 22, 3.2)}${bub(56, 14, 2.4)}${bub(58, 26, 1.8)}`,
      atl_turtle: `${lg("atl-tp-sh", "#5CC49E", "#1E6E5A")}${lg("atl-tp-sk", "#B4EED0", "#7CC9A8")}
        <ellipse cx="9" cy="45" rx="6.4" ry="3.4" transform="rotate(28 9 45)" fill="url(#atl-tp-sk)" ${S2}/>
        <path d="M32 40C40 38 47 31 53 30C50 36 44 42 36 45Z" fill="#7CC9A8" ${S2}/>
        <path d="M4 40C4 24 14 14 27 14C40 14 48 24 48 40Z" fill="url(#atl-tp-sh)" ${SO}/>
        <path d="M26 21L33 25V33L26 37L19 33V25Z" fill="#8FDCB8" ${SOw(1.4)}/>
        <path d="M26 21V14.6M33 25L41.4 19.6M33 33L46.6 34.6M19 33L5.4 34.6M19 25L10.6 19.6" stroke="${O}" stroke-width="1.4" stroke-linecap="round"/>
        <ellipse cx="17" cy="20.6" rx="3.4" ry="1.7" transform="rotate(-34 17 20.6)" fill="#fff" opacity=".5"/>
        <path d="M2 40H50Q48 46 40 46H12Q4 46 2 40Z" fill="#F6E6B8" ${S2}/>
        <path d="M33 43C38 50 37 57 29 61C31 55 29 50 26 46Z" fill="url(#atl-tp-sk)" ${S2}/>
        <path d="M44 36Q47 26 54 25C60 24 63 29 62.4 33C61.6 38 56 40.4 50 39.6Q46 39.2 44 38Z" fill="url(#atl-tp-sk)" ${SO}/>
        ${EYES(53.4, 58.6, 30.4, 1.8)}${smile(56, 34, 1.4, 1.3)}
        <ellipse cx="50.6" cy="34.4" rx="1.6" ry="1" fill="#FF8FA8" opacity=".85"/>
        ${bub(58, 14, 2.6)}${bub(53, 7, 1.7)}${bub(8, 10, 2)}`,
      atl_clam: `${lg("atl-tp-cl", "#FFD3E1", "#EE8FB2")}${rg("atl-tp-pl", "#FFFFFF", "#DCD4EE")}
        <path d="M7 35C7 17 19 8 32 8C45 8 57 17 57 35Z" fill="url(#atl-tp-cl)" ${SO}/>
        <path d="${ribs(32, 35, 25, 7, -168, -12)}" stroke="#D2648E" stroke-width="1.3" stroke-linecap="round" opacity=".7"/>
        <ellipse cx="32" cy="36" rx="24.6" ry="4.6" fill="#B8406A" ${S2}/>
        <circle cx="32" cy="29" r="9.6" fill="url(#atl-tp-pl)" ${SO}/>
        <ellipse cx="28.4" cy="24.8" rx="2.6" ry="1.6" transform="rotate(-30 28.4 24.8)" fill="#fff"/>
        ${EYES(28.4, 35.6, 29.4, 1.9)}${blush(26, 38, 32.6, 1.6, 1)}${smile(32, 32.4, 1.6, 1.4)}
        <path d="M6 37H58C56 50 45 57 32 57C19 57 8 50 6 37Z" fill="url(#atl-tp-cl)" ${SO}/>
        <path d="${ribs(32, 58, 17, 7, -150, -30)}" stroke="#D2648E" stroke-width="1.3" stroke-linecap="round" opacity=".7"/>
        ${spark(55, 10, 3.4, "#FFE27A")}${spark(9, 52, 2.6, "#FFFFFF")}`,
      atl_seahorse: `${lg("atl-tp-hs", "#FFD27A", "#F08A3C")}
        ${tube("M30 22C20 28 20 40 30 44C38 47 38 56 31 57C26 57.6 25 53 28.4 51.6", "url(#atl-tp-hs)", 10, 13.6)}
        <path d="M30 22C20 28 20 40 30 44C38 47 38 56 31 57C26 57.6 25 53 28.4 51.6" fill="none" stroke="#FFE8B0" stroke-width="2.6" stroke-linecap="round" opacity=".55" transform="translate(-1.6 -1)"/>
        <path d="M20 30Q12 32 14 40Q18 38 21.6 38Z" fill="#7FD6E0" ${SOw(1.8)}/>
        <path d="M23 25.6Q27 27.4 30 30.6M20.6 30Q25 31 28.4 33.4M20.2 35.4Q24.6 35.2 28.6 36.2M22 40.6Q25.6 39 29.6 39M26.6 45Q28.6 42.4 31.4 41M32.4 47.4Q33.6 45.4 36 44.6M30.6 51.6Q34.6 51.6 38.4 50.4" fill="none" stroke="#C8662A" stroke-width="1.2" stroke-linecap="round" opacity=".7"/>
        <path d="M24 18C24 10 30 6 36 8C41 9.6 42 13 41 16L45 16.2Q48.6 16.8 48.4 19.4Q48 21.6 45 21.4L40 22.4C38 25 34 27 30 26C26 25 24 22 24 18Z" fill="url(#atl-tp-hs)" ${SO}/>
        <path d="M27 9L25 3.6L30 6.6L32 2.6L34 7" fill="#7FD6E0" ${SOw(1.6)}/>
        <circle cx="34" cy="15" r="2.4" fill="${O}"/><circle cx="34.9" cy="14" r=".9" fill="#fff"/>
        <ellipse cx="30" cy="20.6" rx="2.2" ry="1.4" fill="#FF8FA8" opacity=".85"/>
        ${spark(50, 34, 3.4, "#FFE27A")}${bub(52, 8, 2.6)}${bub(12, 16, 2)}`,
      atl_trident: `${lg("atl-tp-tr", "#FFE48A", "#D8961E", 1, 1)}
        <path d="M14 5L19.4 11V19.6Q19.4 24.4 29 24.6V11.6L32 3.6L35 11.6V24.6Q44.6 24.4 44.6 19.6V11L50 5V20.4Q50 30.4 35 30.6V57.4Q35 60.6 32 60.6Q29 60.6 29 57.4V30.6Q14 30.4 14 20.4Z" fill="url(#atl-tp-tr)" ${SO}/>
        <path d="M32 33V56" stroke="#FFF3C0" stroke-width="1.4" stroke-linecap="round" opacity=".8"/>
        <path d="M32 24.4L35.2 27.8L32 31.2L28.8 27.8Z" fill="#2BB6C8" ${SOw(1.2)}/>
        <path d="M21 44Q26 40 29 44M35 44Q38 40 43 44M18 50Q24 46 29 50M35 50Q40 46 46 50" fill="none" stroke="#2BB6C8" stroke-width="2.2" stroke-linecap="round"/>
        ${spark(56, 34, 3.6, "#FFF3B0")}${spark(8, 34, 2.8, "#FFE27A")}${spark(56, 56, 2.4, "#FFFFFF")}`,
      atl_coral: `${lg("atl-tp-co", "#FF9E8A", "#F0506A")}
        ${tube("M32 56V40M32 44Q22 42 20 30M20 34Q14 32 13 24M32 42Q42 38 44 26M44 30Q50 28 51 20M32 40Q31 28 34 16M24 37Q28 30 26 22", "url(#atl-tp-co)", 6, 9.6)}
        <path d="M16 59Q20 51 32 51Q44 51 48 59Z" fill="#C9B48A" ${S2}/><path d="M24 55.4h3M36 56h3" stroke="#A88E5A" stroke-width="1.2" stroke-linecap="round"/>
        <g fill="#FFE0D8">${[[13, 24], [51, 20], [34, 16], [26, 22], [20, 30], [44, 26]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.4"/>`).join("")}</g>
        <path d="M50 44C52 40 57 40 58 44C57 48 52 48 50 44ZM50 44L47 41.6V46.4Z" fill="#FFC23A" ${SOw(1.3)}/><circle cx="55.4" cy="43.4" r=".9" fill="${O}"/>
        ${bub(10, 44, 2.4)}${bub(14, 12, 1.8)}`,
      atl_jelly: `${lg("atl-tp-jl", "#E2D6FF", "#9A7AE8")}
        <path d="M18 34Q14 42 18 48Q22 54 18 60M26 35Q23 44 27 50Q30 55 27 60M38 35Q41 44 37 50Q34 55 37 60M46 34Q50 42 46 48Q42 54 46 60" fill="none" stroke="${O}" stroke-width="4.2" stroke-linecap="round"/>
        <path d="M18 34Q14 42 18 48Q22 54 18 60M26 35Q23 44 27 50Q30 55 27 60M38 35Q41 44 37 50Q34 55 37 60M46 34Q50 42 46 48Q42 54 46 60" fill="none" stroke="#C9B6FA" stroke-width="2" stroke-linecap="round"/>
        ${tube("M32 34Q28.6 39 32 44Q35.4 49 32 54", "#F6A6C8", 3.4, 6.2)}
        <path d="M11 33C11 18 20 9 32 9C44 9 53 18 53 33Q48 37 42.6 33.4Q37.4 37 32 33.4Q26.6 37 21.4 33.4Q16 37 11 33Z" fill="url(#atl-tp-jl)" ${SO}/>
        <ellipse cx="22" cy="17" rx="4" ry="2.4" transform="rotate(-35 22 17)" fill="#fff" opacity=".55"/>
        <g fill="#fff" opacity=".6"><circle cx="40" cy="15" r="1.6"/><circle cx="45" cy="21" r="1.2"/><circle cx="18" cy="27" r="1.2"/></g>
        ${EYES(26, 38, 24, 2.3)}${blush(21.6, 42.4, 28.4, 2.2, 1.4)}${smile(32, 27.4, 2, 1.6)}`,
      atl_badge: `${lg("atl-tp-bd", "#2BB6C8", "#136A80")}
        <rect x="3" y="14" width="58" height="36" rx="10" fill="url(#atl-tp-bd)" ${SO}/>
        <path d="M6 19Q9 17 12 19T18 19T24 19T30 19T36 19T42 19T48 19T54 19T58 19M6 45Q9 43 12 45T18 45T24 45T30 45T36 45T42 45T48 45T54 45T58 45" fill="none" stroke="#BDF1F6" stroke-width="1.3" opacity=".8"/>
        ${T("DEEP", 27, 30.6, 10.5, "#FFE08A", 26)}${T("DIVE!", 27, 42.6, 11, "#FFFFFF", 28)}
        <circle cx="49" cy="32" r="6.6" fill="#F6F2FF" ${SOw(1.6)}/><ellipse cx="47" cy="29.8" rx="2" ry="1.2" transform="rotate(-30 47 29.8)" fill="#fff"/><circle cx="51" cy="34" r="1.6" fill="#DCD4EE"/>
        ${spark(9, 10, 3.4, "#FFE27A")}${bub(56, 56, 2.6)}`
    }},
    pins: [
      {id: "tp-atlantis-pearl", name: "Pearl Shell Pin", kind: "badge", desc: "A gold scallop shell holding a shimmering pearl, like a treasure from the palace.",
        svg: `<svg viewBox="0 0 30 30"><defs><linearGradient id="atl-tpp-g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFE48A"/><stop offset="1" stop-color="#D8961E"/></linearGradient><radialGradient id="atl-tpp-p" cx=".36" cy=".32" r=".8"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".6" stop-color="#F2EEFA"/><stop offset="1" stop-color="#C9BEE6"/></radialGradient></defs>
          <path d="M15 27L4.6 13.6Q3.6 6.4 9 4.4Q12 1.8 15 3.6Q18 1.8 21 4.4Q26.4 6.4 25.4 13.6Z" fill="url(#atl-tpp-g)" stroke="#5A3A0A" stroke-width="1" stroke-linejoin="round"/>
          <path d="${ribs(15, 26, 20, 5, -140, -40)}" stroke="#A8700E" stroke-width=".8" stroke-linecap="round"/>
          <circle cx="15" cy="15.4" r="6.2" fill="url(#atl-tpp-p)" stroke="#5A4A7A" stroke-width=".9"/>
          <ellipse cx="12.8" cy="13" rx="1.8" ry="1.1" fill="#fff" transform="rotate(-30 12.8 13)"/></svg>`},
      {id: "tp-atlantis-washi", name: "Tidewater Washi", kind: "tape", desc: "Sea-glass washi tape with curling white waves, little shells and bubbles, edged in gold.",
        svg: `<svg viewBox="0 0 86 26"><defs><linearGradient id="atl-tpw" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7FE0EA"/><stop offset="1" stop-color="#2BA6BC"/></linearGradient></defs>
          <path d="${tapeEdge}" fill="url(#atl-tpw)" opacity=".94"/>
          <path d="M6 3.6H80M6 22.4H80" stroke="#F2C14E" stroke-width=".9" opacity=".9"/>
          ${[8, 26, 44, 62].map(x => `<path d="M${x} 16C${x + 2} 11 ${x + 8} 10 ${x + 10} 13.6C${x + 11} 16 ${x + 8} 17 ${x + 7} 15.4C${x + 6.4} 14.2 ${x + 8} 13.6 ${x + 8.6} 14.6" fill="none" stroke="#fff" stroke-width="1.5" stroke-linecap="round"/>`).join("")}
          ${[[21, 8], [57, 8]].map(([x, y]) => `<path d="M${x} ${y + 3}L${x - 3} ${y}Q${x - 2.6} ${y - 2.6} ${x} ${y - 2.4}Q${x + 2.6} ${y - 2.6} ${x + 3} ${y}Z" fill="#FFD3E1" stroke="#C85A80" stroke-width=".5"/>`).join("")}
          ${[[39, 7, 1.6], [75, 9, 1.3], [13, 7.6, 1.1]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="rgba(255,255,255,.5)" stroke="#fff" stroke-width=".6"/>`).join("")}</svg>`}
    ],
    card: {id: "tp-atlantis", name: "Sunken Palace", desc: "A gold wave-scroll frieze across the top, sunbeams slanting down through the water and the ruins of the palace on the sand. Deep, glowing sea in dark mode."}
  });
})();
/* end of module 96-tp-atlantis.js */
