/* ===== module: 96-tp-diner.js ===== */
/* Theme Collections, New Theme Ideas batch diner (Cozy Spots) */
(() => {
  const O = "#2B2233";
  const S2 = SOw(2);
  const lg = (id, a, b, x2 = 0, y2 = 1) => `<defs><linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs>`;
  const rg = (id, a, b, cx = .35, cy = .3) => `<defs><radialGradient id="${id}" cx="${cx}" cy="${cy}" r=".8"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></radialGradient></defs>`;
  const T = (t, x, y, sz, c, w) => `<text x="${x}" y="${y}" text-anchor="middle" font-family="Lexend,Arial Rounded MT Bold,Arial,sans-serif" font-weight="800" font-size="${sz}" fill="${c}"${w ? ` textLength="${w}" lengthAdjust="spacingAndGlyphs"` : ""}>${t}</text>`;
  const spark = (x, y, s, c) => `<path d="M${x} ${y - s}Q${x} ${y} ${x + s} ${y}Q${x} ${y} ${x} ${y + s}Q${x} ${y} ${x - s} ${y}Q${x} ${y} ${x} ${y - s}z" fill="${c}"/>`;
  const blush = (a, b, y, rx = 2.6, ry = 1.7) => `<ellipse cx="${a}" cy="${y}" rx="${rx}" ry="${ry}" fill="#FF8FA8" opacity=".8"/><ellipse cx="${b}" cy="${y}" rx="${rx}" ry="${ry}" fill="#FF8FA8" opacity=".8"/>`;
  const smile = (x, y, w = 2.4, sw = 1.9) => `<path d="M${x - w} ${y}q${w} ${w * .8} ${w * 2} 0" fill="none" stroke="${O}" stroke-width="${sw}" stroke-linecap="round"/>`;
  const eyes = (a, b, y, r = 2.4) => `<circle cx="${a}" cy="${y}" r="${r}" fill="${O}"/><circle cx="${b}" cy="${y}" r="${r}" fill="${O}"/><circle cx="${a + .8}" cy="${y - .8}" r=".8" fill="#fff"/><circle cx="${b + .8}" cy="${y - .8}" r=".8" fill="#fff"/>`;
  const tapeEdge = "M3 1.5H83L80 5.5L83 9.5L80 13.5L83 17.5L80 21.5L82 24.5H3L6 20.5L3 16.5L6 12.5L3 8.5L6 4.5z";
  const note = (x, y, s, c) => `<g transform="translate(${x} ${y}) scale(${s})"><ellipse cx="-2" cy="5" rx="4" ry="3" transform="rotate(-20 -2 5)" fill="${c}"/><rect x=".6" y="-10" width="1.8" height="15" fill="${c}"/><path d="M2.4 -10Q9 -6.4 7 .6Q6.4 -3.8 2.4 -5.4Z" fill="${c}"/></g>`;

  TP_DATA.push({
    theme: "diner",
    pack: {name: "Blue Plate Special", items: {
      diner_shake: `${lg("diner-tp-sk", "#FFC2D6", "#F2709C")}
        <path d="M22 60H42" stroke="${O}" stroke-width="3" stroke-linecap="round"/><path d="M29 52H35V60H29Z" fill="#E6EEF4" ${S2}/>
        <path d="M18 24H46L40 52H24Z" fill="url(#diner-tp-sk)" ${SO}/>
        <path d="M24 28L27 49M32 28V50M40 28L37 49" stroke="#fff" stroke-width="1.2" opacity=".5"/>
        <path d="M38 22L46 2" stroke="${O}" stroke-width="5.4" stroke-linecap="round"/><path d="M38 22L46 2" stroke="#fff" stroke-width="2.8" stroke-linecap="round"/><path d="M40 16L43 15M42.6 10L45.4 9" stroke="#FF4F6A" stroke-width="1.8" stroke-linecap="round"/>
        <path d="M16 26Q14 18 22 17Q24 10 32 12Q40 9 43 17Q50 18 48 26Z" fill="#FFFFFF" ${S2}/>
        <circle cx="32" cy="9" r="4.4" fill="#E0203A" ${SOw(1.6)}/><path d="M33 5Q34 1 38 0" fill="none" stroke="#3A6A2A" stroke-width="1.4" stroke-linecap="round"/>
        ${eyes(27, 37, 37, 2)}${smile(32, 41, 1.8, 1.4)}${spark(54, 30, 3.4, "#FFD35C")}`,
      diner_jukebox: `${lg("diner-tp-jw", "#D88A4A", "#A85A2A", 1, 0)}
        <path d="M12 60V28A20 20 0 0 1 52 28V60Z" fill="url(#diner-tp-jw)" ${SO}/>
        <path d="M15 34V28A17 17 0 0 1 49 28V34" fill="none" stroke="#FF5A6A" stroke-width="3"/><path d="M18 34V28A14 14 0 0 1 46 28V34" fill="none" stroke="#FFC23A" stroke-width="3"/><path d="M21 34V28A11 11 0 0 1 43 28V34" fill="none" stroke="#5AC8F0" stroke-width="3"/>
        <path d="M23.4 34V28A8.6 8.6 0 0 1 40.6 28V34Z" fill="#2A2D3A"/><ellipse cx="32" cy="29" rx="6" ry="2" fill="#111"/><ellipse cx="32" cy="29" rx="1.8" ry=".7" fill="#FF5A6A"/>
        <rect x="18" y="36" width="28" height="9" rx="2" fill="#FFF2D8" ${SOw(1.4)}/><path d="M21 39H28M21 42H26M35 39H43M35 42H41" stroke="#E0566A" stroke-width="1.2"/>
        <rect x="21" y="47" width="22" height="10" rx="2" fill="#3A3D4A"/><path d="M25 49V55M29 49V55M33 49V55M37 49V55M41 49V55" stroke="#C9D2DA" stroke-width="1.4"/>
        <rect x="14.4" y="38" width="3" height="18" rx="1.5" fill="#FFA03A"/><rect x="46.6" y="38" width="3" height="18" rx="1.5" fill="#4AB6F2"/>
        ${note(56, 12, .7, "#FF5A8A")}${note(7, 18, .55, "#3FB8C8")}`,
      diner_burger: `${lg("diner-tp-bt", "#F6BE6A", "#C8782E")}
        <path d="M8 46H56Q56 56 46 56H18Q8 56 8 46Z" fill="#E9A24E" ${SO}/>
        <rect x="6" y="36" width="52" height="10" rx="5" fill="#7A3E22" ${SO}/>
        <path d="M6 34H58L54 38L50 44L46 38H34L30 43L26 38H14L10 43L8 37Z" fill="#FFC21E" ${SOw(1.6)}/>
        <path d="M5 32Q10 28 14 32Q20 28 26 32Q32 28 38 32Q44 28 50 32Q55 28 59 32L58 35H6Z" fill="#6CC04A" ${SOw(1.6)}/>
        <path d="M8 30Q8 6 32 6Q56 6 56 30Z" fill="url(#diner-tp-bt)" ${SO}/>
        ${[[20, 14, 20], [32, 11, -10], [44, 14, 30], [26, 22, 0], [40, 21, -20]].map(([x, y, a]) => `<ellipse cx="${x}" cy="${y}" rx="2.2" ry="1.1" transform="rotate(${a} ${x} ${y})" fill="#FFF6DC"/>`).join("")}
        ${eyes(26, 38, 23, 2)}${smile(32, 26.4, 1.6, 1.3)}`,
      diner_cherry: `${rg("diner-tp-ch", "#FF6A7E", "#B8102A")}
        <path d="M22 38Q26 18 40 8M44 40Q44 22 40 8" fill="none" stroke="${O}" stroke-width="4.6" stroke-linecap="round"/><path d="M22 38Q26 18 40 8M44 40Q44 22 40 8" fill="none" stroke="#5A9A2E" stroke-width="2.2" stroke-linecap="round"/>
        <path d="M40 8Q50 2 56 8Q48 12 40 8Z" fill="#6CC04A" ${SOw(1.6)}/>
        <circle cx="21" cy="45" r="13" fill="url(#diner-tp-ch)" ${SO}/><circle cx="44" cy="47" r="12" fill="url(#diner-tp-ch)" ${SO}/>
        <ellipse cx="16" cy="40" rx="3" ry="2" fill="#fff" opacity=".7" transform="rotate(-30 16 40)"/><ellipse cx="40" cy="42" rx="2.8" ry="1.8" fill="#fff" opacity=".7" transform="rotate(-30 40 42)"/>
        ${eyes(17, 25, 46, 1.8)}${smile(21, 49.6, 1.4, 1.2)}${eyes(40, 48, 48, 1.8)}${smile(44, 51.6, 1.4, 1.2)}`,
      diner_record: `<circle cx="32" cy="32" r="27" fill="#16161C" ${SO}/>
        <circle cx="32" cy="32" r="21" fill="none" stroke="#3A3A44" stroke-width="1"/><circle cx="32" cy="32" r="16" fill="none" stroke="#3A3A44" stroke-width="1"/>
        <path d="M14 20A22 22 0 0 1 26 11" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".45"/>
        <circle cx="32" cy="32" r="10" fill="#FF5A8A" ${SOw(1.6)}/><circle cx="32" cy="32" r="1.8" fill="#FFF2D8"/>
        <path d="M26 30A6 6 0 0 1 38 30" fill="none" stroke="#FFF2D8" stroke-width="1.2" stroke-linecap="round"/>
        ${spark(56, 8, 4, "#FFD35C")}${spark(8, 56, 3, "#3FC8D8")}`,
      diner_skate: `<path d="M16 8H32V30Q44 32 50 38Q54 42 54 46V48H12V12Q12 8 16 8Z" fill="#FFFFFF" ${SO}/>
        <path d="M18 14H28M18 19H28M18 24H28" stroke="#FF5A8A" stroke-width="2" stroke-linecap="round"/>
        <path d="M12 44H54" stroke="#FF8FB4" stroke-width="3"/>
        <rect x="10" y="48" width="46" height="5" rx="2" fill="#DDE4EA" ${SOw(1.8)}/>
        <circle cx="20" cy="57" r="5.4" fill="#FF5F8A" ${SOw(1.8)}/><circle cx="46" cy="57" r="5.4" fill="#5FD0E0" ${SOw(1.8)}/><circle cx="20" cy="57" r="1.6" fill="#fff"/><circle cx="46" cy="57" r="1.6" fill="#fff"/>
        <path d="M40 30Q46 24 46 18" fill="none" stroke="#FF5A8A" stroke-width="2.4" stroke-linecap="round"/><circle cx="46" cy="16" r="3" fill="#FF5A8A" ${SOw(1.2)}/>`,
      diner_neon: `<rect x="3" y="12" width="58" height="34" rx="8" fill="#22263A" ${SO}/>
        <path d="M14 22V36M14 22H22M14 29H20M14 36H22M27 36V25L31 21L35 25V36M27 30H35M40 22H50M45 22V36" fill="none" stroke="#FF4F9A" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M14 22V36M14 22H22M14 29H20M14 36H22M27 36V25L31 21L35 25V36M27 30H35M40 22H50M45 22V36" fill="none" stroke="#FFE3F0" stroke-width="1" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M12 41Q32 38 50 41L54 39L52 43" fill="none" stroke="#2FD2E6" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M22 12V6M42 12V6" stroke="${O}" stroke-width="1.6"/>${spark(56, 52, 4, "#FFD35C")}`,
      diner_badge: `${lg("diner-tp-bd", "#E0404A", "#A8222E")}
        <path d="M32 4L37 10L45 8L46 16L54 19L50 26L55 32L50 38L54 45L46 48L45 56L37 54L32 60L27 54L19 56L18 48L10 45L14 38L9 32L14 26L10 19L18 16L19 8L27 10Z" fill="url(#diner-tp-bd)" ${SO}/>
        <circle cx="32" cy="32" r="17" fill="none" stroke="#FFFFFF" stroke-width="1.6" stroke-dasharray="2 2.4"/>
        ${T("ORDER", 32, 31, 9, "#FFFFFF", 26)}${T("UP!", 32, 42, 10, "#FFD35C", 18)}`
    }},
    pins: [
      {id: "tp-diner-cherry", name: "Cherry Pin", kind: "badge", desc: "A glossy pair of cherries on a green stem, the one on top of every shake.",
        svg: `<svg viewBox="0 0 30 30"><defs><radialGradient id="diner-pin-c" cx=".38" cy=".3" r=".8"><stop offset="0" stop-color="#FF6A7E"/><stop offset="1" stop-color="#B0102A"/></radialGradient></defs>
          <path d="M10 18Q12 9 19 4M21 19Q21 10 19 4" fill="none" stroke="#3A6A1E" stroke-width="1.6" stroke-linecap="round"/><path d="M19 4Q24 1 27 4Q23 6 19 4Z" fill="#6CC04A"/>
          <circle cx="10" cy="21" r="6.4" fill="url(#diner-pin-c)"/><circle cx="21" cy="22" r="5.8" fill="url(#diner-pin-c)"/>
          <ellipse cx="7.6" cy="18.6" rx="1.6" ry="1" fill="#fff" opacity=".6" transform="rotate(-30 7.6 18.6)"/><ellipse cx="19" cy="19.8" rx="1.4" ry=".9" fill="#fff" opacity=".6" transform="rotate(-30 19 19.8)"/></svg>`},
      {id: "tp-diner-checker", name: "Checkerboard Tape", kind: "tape", desc: "Black and white checkerboard washi tape with a cherry-red stripe.",
        svg: `<svg viewBox="0 0 86 26"><defs><clipPath id="diner-pin-tc"><path d="${tapeEdge}"/></clipPath></defs>
          <g clip-path="url(#diner-pin-tc)" opacity=".95"><rect x="0" y="0" width="86" height="26" fill="#FFFFFF"/>
          ${Array.from({length: 22}, (_, i) => `<rect x="${i * 4}" y="${i % 2 ? 4 : 0}" width="4" height="4" fill="#26262E"/><rect x="${i * 4}" y="${i % 2 ? 22 : 18}" width="4" height="4" fill="#26262E"/>`).join("")}
          <rect x="0" y="10.4" width="86" height="5.2" fill="#D9343F"/><rect x="0" y="9" width="86" height="1" fill="#8F9CA8"/><rect x="0" y="16" width="86" height="1" fill="#8F9CA8"/></g></svg>`}
    ],
    card: {id: "tp-diner", name: "Blue Plate Special", desc: "Crisp white menu card with a milkshake and a jukebox in the corner and a checkerboard strip along the bottom. A neon-lit night diner in dark mode."}
  });
})();
/* end of module 96-tp-diner.js */


