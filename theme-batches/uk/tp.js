/* Theme Collections, New Theme Ideas batch uk (Around the World) */
(() => {
  const C = {
    // red, and what goes with it
    red: "#C8352B", redHi: "#DA4636", redPink: "#F0826C", redDk: "#96252A", redDeep: "#6E1820",
    // paper, glass and lit windows
    white: "#FFFFFF", paper: "#FFFDF6", cream: "#F6EBD0", wool: "#D8C9A4", glass: "#CFE0DC", glassHi: "#F4F6EC", lit: "#F6D791",
    // blues and greys
    pet: "#1E4A58", petMid: "#35718A", petHi: "#4E8290", petPale: "#9CC0C6", slate: "#8FAAB0", slateHi: "#B9C9C6", slateDk: "#6F8490", iron: "#3A4650", ironDk: "#23343C", tyre: "#33303F", stone: "#6B6F78",
    // sage and mustard
    sage: "#8B9C68", sagePale: "#E4E7C4", must: "#EFB43C", mustHi: "#F7C64C", mustPale: "#FFF0B4", mustDk: "#C98A1E",
    // fur, wood, tea and brick
    fur: "#E08A3E", furHi: "#F0A050", furDk: "#D07A30", furPale: "#FFF3DE", skin: "#F6B9A2", wood: "#B4793E", tea: "#B5723C", teaHi: "#CE9358", bisc: "#E2B067", biscHi: "#E7C08C", biscDk: "#A56E30", mug: "#EFE8D6", mugDk: "#DCD3BE", gull: "#DCE3E2", brick: "#C27A5C", brickDk: "#A9634A", leg: "#C4574A",
    // the pigeon's neck, and the outline every sticker shares
    neck: "#3E8A6A", neck2: "#8A5A86", ink: "#2B2233"
  };
  const O = C.ink, S2 = SOw(2), S1 = SOw(1.4);
  const f = n => Math.round(n * 100) / 100;
  const lg = (id, a, b, x2 = 0, y2 = 1) => `<defs><linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs>`;
  const RED = C.red, RED_D = C.redDk, CRE = C.cream, MUS = C.must, MUS_D = C.mustDk, SLA = C.slate, SAG = C.sage;
  const wheel = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${C.tyre}" ${S2}/><circle cx="${x}" cy="${y}" r="${f(r * .42)}" fill="${SLA}"/>`;

  TP_DATA.push({
    theme: "uk",
    pack: {name: "High Street Finds", items: {
      // a red telephone box of our own: flat roof, two columns of four panes, the receiver left hanging
      uk_phonebox: `${lg("uk-tp-pb", C.redHi, RED_D, 1, 0)}
        <path d="M14.6 54H49.4L50.6 61.2H13.4Z" fill="${C.pet}" ${SO}/><path d="M16.6 56H48" stroke="${C.petHi}" stroke-width="1.4" stroke-linecap="round"/>
        <path d="M16 54.4V13H48V54.4Z" fill="url(#uk-tp-pb)" ${SO}/><path d="M44.6 53.4V15H47V53.4Z" fill="${C.redDeep}" opacity=".5"/>
        <path d="M19 3.6H45V9H19Z" fill="${C.redHi}" ${SO}/><path d="M12.6 8.6H51.4V14.2H12.6Z" fill="${RED}" ${SO}/><path d="M15 10.4H40" stroke="${C.redPink}" stroke-width="1.5" stroke-linecap="round"/>
        <path d="M19 16.8H44.6V22H19Z" fill="${C.pet}" ${S1}/><text x="31.8" y="20.8" text-anchor="middle" font-family="Lexend,Arial,sans-serif" font-weight="800" font-size="3.7" textLength="22" lengthAdjust="spacingAndGlyphs" fill="${C.paper}">TELEPHONE</text>
        <rect x="19.4" y="24.4" width="24.8" height="27.8" rx="2" fill="${C.glass}" ${S1}/><path d="M20.4 25.4H31V31.4H20.4ZM33 38.6H43.2V44.6H33ZM20.4 45.6H31V51.2H20.4Z" fill="${C.glassHi}"/>
        <path d="M25.6 25.4Q24.8 30.6 27 33.4Q29 36.6 27.4 41" fill="none" stroke="${O}" stroke-width="1.4" stroke-linecap="round"/><path d="M25.4 40.4L29.8 41.8L29 44.2L27.8 44L27 47.4L28.2 47.9L27.4 50.2L23 48.6Q22.4 44 25.4 40.4Z" fill="${O}"/>
        <path d="M31.8 25V51.6M20 31.6H43.6M20 38.3H43.6M20 45H43.6" stroke="${RED}" stroke-width="2.1"/>
        <path d="M18.2 34.4V39.4" stroke="${C.lit}" stroke-width="1.8" stroke-linecap="round"/><path d="M17.9 24V31" stroke="${C.redPink}" stroke-width="1.3" stroke-linecap="round"/>`,
      // a blue letterbox on a post, in a hat somebody has knitted for it, with a sheep on top
      uk_postbox: `${lg("uk-tp-po", C.petHi, C.pet, 1, 0)}
        <path d="M28.4 46H36.4V61.6H28.4Z" fill="${C.wood}" ${SO}/><path d="M34 49V60.6" stroke="${C.biscDk}" stroke-width="1.6"/><path d="M22 58.6Q24 55.4 26.4 58.4Q27.4 55 30 58.2L31 61.6H21Z" fill="${SAG}" ${S1}/>
        <path d="M16.6 24H47.4V46.6Q47.4 50.4 43.6 50.4H20.4Q16.6 50.4 16.6 46.6Z" fill="url(#uk-tp-po)" ${SO}/><path d="M42.8 28V48.6Q46 48.4 46 45.6V28Z" fill="${O}" opacity=".22"/>
        <path d="M21.4 31.6H42V35.2H21.4Z" fill="${O}"/><path d="M25.4 26.8L38.6 29.4L37.8 34.2H24.8Z" fill="${C.paper}" ${S1}/><path d="M34.6 30.6h2.2v2h-2.4z" fill="${RED}"/><path d="M20.8 31.2H42.8" stroke="${C.petPale}" stroke-width="1.6" stroke-linecap="round"/>
        <rect x="24" y="38.4" width="15.4" height="7.8" rx="1.4" fill="${CRE}" ${SOw(1.2)}/><path d="M26.6 41H36.8M26.6 43.6H33.6" stroke="${SLA}" stroke-width="1.1" stroke-linecap="round"/>
        <path d="M12.4 25.8Q12.2 17 20.4 13.6Q32 10 43.6 13.6Q51.8 17 51.6 25.8Q49.8 29 47 26.4Q44.6 29.4 41.8 26.8Q39.4 29.8 36.8 27Q34.4 30 31.8 27Q29.4 29.8 26.8 26.8Q24.4 29.6 21.6 26.6Q19 29.2 16.6 26.2Q14 28.4 12.4 25.8Z" fill="${RED}" ${SO}/>
        <path d="M15.8 22.4l2.3 1.8l2.3 -1.8l2.3 1.8l2.3 -1.8l2.3 1.8l2.3 -1.8l2.3 1.8l2.3 -1.8l2.3 1.8l2.3 -1.8l2.3 1.8l2.3 -1.8l2.3 1.8l2.3 -1.8" fill="none" stroke="${C.mustPale}" stroke-width="1.2" stroke-linejoin="round"/><path d="M18.4 17.6l1.8 1.5l1.8 -1.5M42 17.6l1.8 1.5l1.8 -1.5" fill="none" stroke="${C.mustPale}" stroke-width="1.2" stroke-linejoin="round"/>
        <path d="M27 14.6V18M36 14.6V18" stroke="${O}" stroke-width="2.4" stroke-linecap="round"/><path d="M24 11.4Q22.4 6.8 27 6.4Q28.6 3.4 32 4.8Q35.4 2.8 37.4 6Q41.6 6.4 40.4 10.8Q40.2 15.4 35.6 14.8Q32 17 28.8 15Q24.4 15.6 24 11.4Z" fill="${C.paper}" ${S2}/><path d="M28.4 9.6q1.4 -1.8 2.8 0M33 11.6q1.4 -1.8 2.8 0M33.4 7.6q1.2 -1.4 2.4 0" fill="none" stroke="${C.wool}" stroke-width="1.1" stroke-linecap="round"/><path d="M20.4 8.2Q21.6 5.6 25 6.8Q26.8 9 25.4 12Q23.4 14.2 21.2 12.4Z" fill="${C.tyre}" ${S1}/><circle cx="23" cy="9.2" r=".9" fill="${C.white}"/>`,
      // the red double-decker, our own: a full front, doors behind it on the pavement side, a closed back
      uk_bus: `${lg("uk-tp-bs", C.redHi, C.redDk)}
        <path d="M3 45.6H61.4V49.6H3Z" fill="${C.tyre}" ${SO}/>
        <path d="M3.6 47.6V17.4Q4 9.4 11.6 9.2L53.6 9.4Q60.6 9.6 60.8 17.4V43.4Q60.8 47.8 56.6 47.8H3.6Z" fill="url(#uk-tp-bs)" ${SO}/>
        <path d="M5.6 14Q7 10.8 11.6 10.6H53.6Q57.8 10.8 59 14Z" fill="${C.redPink}" opacity=".75"/><path d="M4.6 27.6H60V31.4H4.6Z" fill="${CRE}"/><path d="M57 33V46.6Q59.6 46.4 59.6 43.4V33Z" fill="${C.redDeep}" opacity=".5"/>
        ${[[6.6, 8.8], [17.2, 8.8], [27.8, 8.8], [38.4, 8.8], [49, 8.8]].map(([x, w], i) => `<rect x="${x}" y="15.4" width="${w}" height="9.8" rx="1.8" fill="${i === 3 ? C.lit : C.glass}" ${S1}/>`).join("")}
        ${[19.6, 29.2, 38.8, 48.4].map(x => `<rect x="${x}" y="34" width="7.6" height="7.8" rx="1.6" fill="${C.glass}" ${S1}/>`).join("")}
        <rect x="6.4" y="33.6" width="10.4" height="13.6" rx="1.4" fill="${C.glassHi}" ${S1}/><path d="M11.6 33.6V47.2" stroke="${RED}" stroke-width="1.8"/><path d="M14.2 37V42" stroke="${MUS}" stroke-width="1.5" stroke-linecap="round"/><path d="M6.8 45H16.4" stroke="${C.wool}" stroke-width="1.8"/>
        <path d="M6.4 27.6H14.2V31.6H6.4Z" fill="${C.tyre}"/><path d="M8.4 28.8L9.2 28.4V30.8M10.8 28.8Q12.6 28 12.4 29.2L10.8 30.8H12.6" fill="none" stroke="${C.white}" stroke-width=".8" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M19.4 25Q19.2 20 21.6 20Q23.8 20 23.6 25Z" fill="${C.tyre}"/><circle cx="21.4" cy="19.4" r="1.9" fill="${C.skin}"/><path d="M41 25Q40.6 22.6 42 21.4Q40.8 18.4 43 18Q45.4 18 44.8 21.4Q46.4 23 46 25Z" fill="${C.white}" ${SOw(1)}/><path d="M41.6 19.2L39.4 20.2L41.8 20.8Z" fill="${MUS}"/>
        <circle cx="4.8" cy="43.4" r="1.7" fill="${C.lit}" ${S1}/><path d="M53.6 43.4H57.6M53.6 45.4H57.6" stroke="${C.redDeep}" stroke-width="1"/>
        <path d="M17.6 47.8Q19 40.6 25 40.6Q31 40.6 32.4 47.8ZM39 47.8Q40.4 40.6 46.4 40.6Q52.4 40.6 53.8 47.8Z" fill="${C.redDeep}"/>${wheel(25, 49.4, 6)}${wheel(46.4, 49.4, 6)}
        <path d="M3 57.4H60" stroke="${O}" stroke-width="2" stroke-linecap="round" opacity=".25"/>`,
      // the flower basket off the lamp post: red geraniums, with ivy coming down the sides
      uk_basket: `${lg("uk-tp-bk", C.wood, C.biscDk, 1, 0)}
        <path d="M32 7L10.6 35M32 7L53.4 35M32 7V24" fill="none" stroke="${O}" stroke-width="2" stroke-linecap="round"/><circle cx="32" cy="5.4" r="3" fill="none" stroke="${O}" stroke-width="2.2"/>
        <path d="M10 35.6H54Q53.4 49.6 43.6 55Q32 60.6 20.4 55Q10.6 49.6 10 35.6Z" fill="url(#uk-tp-bk)" ${SO}/><path d="M12.4 44Q32 50.6 51.6 44M17 51.4Q32 57 47 51.4M22.6 37Q23 49 27.4 57M32 37V58M41.4 37Q41 49 36.6 57" fill="none" stroke="${O}" stroke-opacity=".5" stroke-width="1.3"/>
        <path d="M8.6 40.6Q3.6 37 7.4 33.2Q5.8 27.4 12 27Q12.6 21 19 22.6Q22.4 16.8 28 20.2Q32.4 15.8 37 20Q43 16.8 45.6 22.4Q52 21.4 52.4 27.2Q58.4 27.8 56.6 33.4Q60.2 37.4 55.4 40.6Q50.6 43 46.6 39.8Q42 43.4 37.4 40Q32 43.6 26.8 40Q22 43.4 17.6 39.8Q13 43 8.6 40.6Z" fill="${SAG}" ${SO}/>
        <path d="M14 31.6q3 -2 5 1M29 28q3 -2.4 5.4 .4M44.6 31q3 -2 5 .8M23 37q2.6 -2 4.6 .4M37.6 37q2.6 -2 4.6 .4" fill="none" stroke="${C.sagePale}" stroke-width="1.3" stroke-linecap="round"/>
        <path d="M9 40Q6.6 45 8.8 49.4L6.4 53.6M54.8 40.4Q57.6 45.6 55 50.4L57.2 56" fill="none" stroke="${O}" stroke-width="1.6" stroke-linecap="round"/><path d="M8.4 44.6Q3.6 45.6 2.8 41.4Q7.4 39.6 8.4 44.6ZM8.6 49Q12.4 45.6 14.8 49.4Q12 53.4 8.6 49ZM6.6 53.2Q8.8 57.6 5 60Q1.6 56.6 6.6 53.2ZM56.4 45.4Q58.4 40.8 62 43.2Q60.8 47.8 56.4 45.4ZM55 49.8Q51 47 49.2 51Q52.4 54.6 55 49.8ZM57 55.4Q61.4 57.4 59.4 61.4Q54.8 60 57 55.4Z" fill="${SAG}" ${SOw(1.3)}/>
        ${[[15.4, 27.6], [27, 24.2], [39, 25], [49.8, 30.2], [21.4, 34.4], [33.2, 33], [43.4, 36]].map(([x, y], i) => { const r = i < 4 ? 3.1 : 2.7, p = [0, 1, 2, 3, 4].map(k => [f(x + r * Math.sin(k * 1.2566)), f(y - r * Math.cos(k * 1.2566))]); return `<path d="M${p[0]}${[1, 2, 3, 4, 0].map(k => `A${f(r * .66)} ${f(r * .66)} 0 1 1 ${p[k]}`).join("")}Z" fill="${i === 5 ? C.paper : i % 3 === 1 ? C.redHi : RED}" ${SOw(1.3)}/><circle cx="${x}" cy="${y}" r="1.1" fill="${i === 5 ? MUS : C.redDeep}"/>`; }).join("")}`,
      // the wind got it
      uk_brolly: `${lg("uk-tp-um", C.redHi, RED_D, 1, 0)}
        <g transform="rotate(13 32 32)"><path d="M32.4 24V54.6Q32.4 60.6 27.4 60.4Q23 60 23.4 55.4" fill="none" stroke="${O}" stroke-width="6.4" stroke-linecap="round"/><path d="M32.4 24V54.6Q32.4 60.6 27.4 60.4Q23 60 23.4 55.4" fill="none" stroke="${C.wood}" stroke-width="2.6" stroke-linecap="round"/><path d="M32.4 26V46" stroke="${SLA}" stroke-width="2.2"/>
        <path d="M4.6 15.4Q9.4 14.6 12.6 9.6Q18.6 12.4 23 6.4Q29 12 34.8 5.4Q39.4 11.4 45.2 7.4Q48.6 13.6 53.6 11.8Q54.4 17.2 60 18.6Q51.6 21.4 46.4 29.4Q41.4 38.4 32.4 39Q23.4 38.4 19 29.6Q14 19.4 4.6 15.4Z" fill="url(#uk-tp-um)" ${SO}/>
        <path d="M12.6 9.6Q15 14.6 21 14.8Q27 12.4 34.8 5.4Q34 13.8 38 15.4Q46 14.6 53.6 11.8Q50 18.8 41 24Q32 26.6 24.4 23Q16 18.8 12.6 9.6Z" fill="${C.redDeep}" opacity=".42"/>
        <path d="M32.4 38.6L23 6.4M32.4 38.6L45.2 7.4M32.4 38.6Q24 26 12.6 9.6M32.4 38.6Q44 28 53.6 11.8M32.4 38.6Q22 27 4.6 15.4M32.4 38.6Q46 26 60 18.6" fill="none" stroke="${O}" stroke-opacity=".55" stroke-width="1.2" stroke-linecap="round"/>
        <path d="M45.2 7.4L49 1.8L51.6 3.8M12.6 9.6L10 4.4" fill="none" stroke="${O}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="32.4" cy="39" r="2.6" fill="${SLA}" ${S1}/></g>
        <path d="M6 34L3.6 40M12.6 41L10.2 47M54 36L51.6 42M49.6 48L47.2 54" stroke="${C.petHi}" stroke-width="2.2" stroke-linecap="round"/>`,
      // a mug of tea with three houses painted on it; half the biscuit has gone in
      uk_tea: `${lg("uk-tp-mg", C.paper, C.mugDk, 1, 0)}
        <path d="M22 12.4Q18 9 21.4 6Q24.4 3.4 22.4 1.2" fill="none" stroke="${C.slateHi}" stroke-width="2.6" stroke-linecap="round"/>
        <path d="M44.6 27.6Q58.4 25.4 58.2 37Q57 48.6 43 48.4" fill="none" stroke="${O}" stroke-width="8.6"/><path d="M44.6 27.6Q58.4 25.4 58.2 37Q57 48.6 43 48.4" fill="none" stroke="${C.mug}" stroke-width="3.8"/>
        <path d="M9 20.6L11 55.6Q12 61 28.4 61Q44.8 61 45.8 55.6L47.8 20.6Z" fill="url(#uk-tp-mg)" ${SO}/>
        <path d="M14 53.4V39.6L18.4 34.4L22.8 40V54.4Z" fill="${RED}"/><path d="M23.6 54.6V36.4L28.8 31L34 36.4V54.6Z" fill="${MUS}"/><path d="M34.8 54.4V41L39 36.4L43.2 40.4V53.4Z" fill="${C.petMid}"/><path d="M16.4 41.4h3.8v3.6h-3.8zM26 38.4h2.4v3.6h-2.4zM29.4 38.4h2.4v3.6h-2.4zM37 43h3.8v3.4h-3.8z" fill="${C.paper}"/><path d="M17 54V48.6h3v5.6zM27.4 54.8V47.4h3.2v7.4zM37.6 54.2V49.4h3v4.6z" fill="${C.pet}"/><path d="M11.6 53.4Q28.4 58.6 45 53.4" fill="none" stroke="${SAG}" stroke-width="2.4"/><path d="M12.2 28.6L12.6 35" stroke="${C.white}" stroke-width="2" stroke-linecap="round"/><path d="M40.6 31.2L39.8 58.6Q44 57.6 45 55.4L46.6 29.6Z" fill="${O}" opacity=".13"/>
        <ellipse cx="28.4" cy="20.6" rx="19.4" ry="6.6" fill="${C.mug}" ${SO}/><ellipse cx="28.4" cy="21.4" rx="16.2" ry="4.7" fill="${C.tea}"/><path d="M13.6 20Q20 16.4 31 16.8Q24 18 18.6 21.4Z" fill="${C.teaHi}"/>
        <path d="M30 23L33.6 11.6L37 12.8Q38 10.4 40.6 11.4L44.6 12.8Q47.2 14 46.4 16.6L43.4 24.6Q36 26 30 23Z" fill="${C.bisc}" ${S2}/><path d="M36.6 16.8l.02 0M41 18.4l.02 0M35 20.8l.02 0M39.4 22.2l.02 0" stroke="${C.biscDk}" stroke-width="1.8" stroke-linecap="round"/><path d="M29 23.4Q36 26.8 43.6 24.2" fill="none" stroke="${C.biscHi}" stroke-width="1.4" stroke-linecap="round"/><path d="M18.4 21.6l3 -1.2l1.6 1.4l-2.4 1.2zM23.6 23.4l1.8 -.4l.6 1z" fill="${C.bisc}"/>`,
      // a herring gull with somebody else's chip
      uk_gull: `${lg("uk-tp-gl", C.white, C.gull)}
        <path d="M27.6 49V59.6L22 61.4M27.6 59.6L31.4 61.4M37 48.6V59.6L31.8 61.6M37 59.6L41.4 61.4" fill="none" stroke="${O}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><path d="M27.6 49V59.6L22 61.4M27.6 59.6L31.4 61.4M37 48.6V59.6L31.8 61.6M37 59.6L41.4 61.4" fill="none" stroke="${C.skin}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M21.4 11.6Q29.6 8.8 33.6 15.6Q36 20.4 35 26Q45 27 55.6 36.6Q53 45.6 42 49.8Q30 54 21.6 46.4Q15.6 39.6 18.4 30Q19.8 25.4 17.4 22Q14.2 14.4 21.4 11.6Z" fill="url(#uk-tp-gl)" ${SO}/>
        <path d="M28.6 31Q37 26.6 46.4 31.4L62.4 41.6Q59.4 43 55.4 42Q56.4 44 57 46.2Q46 49 36.6 44.4Q28.4 39.4 28.6 31Z" fill="${C.slate}" ${SO}/><path d="M53 36.4L62.4 41.6Q59.4 43 55.4 42Q56.4 44 57 46.2Q52.6 47 48.6 46.6Q52 42 53 36.4Z" fill="${C.tyre}"/><path d="M57.4 40.4l1.6 .8M53.8 43.8l1.2 .8" stroke="${C.white}" stroke-width="1.3" stroke-linecap="round"/><path d="M32 34Q34.6 40 42 42.8" fill="none" stroke="${C.slateDk}" stroke-width="1.5" stroke-linecap="round"/>
        <path d="M18.6 16.6L6.6 18.6Q3.4 19.6 4 23.2L6 22.8Q12 24.8 18.6 22.6Z" fill="${C.must}" ${S2}/><path d="M6.4 21.4Q12.6 21.2 18 19.8" fill="none" stroke="${O}" stroke-width="1.2"/><path d="M8 22.6q1.8 .9 3.4 .6" stroke="${RED}" stroke-width="1.8" stroke-linecap="round" fill="none"/>
        <path d="M3 27L15 17.6L17.2 20.4L5.4 29.8Z" fill="${C.mustHi}" ${S2}/><path d="M6.4 26L14.4 19.8" stroke="${C.mustPale}" stroke-width="1.2" stroke-linecap="round"/>
        <circle cx="25" cy="17" r="2.7" fill="${C.mustHi}" ${SOw(1.3)}/><circle cx="24.6" cy="17" r="1.2" fill="${O}"/><path d="M20.8 13.6L28.4 14.2" stroke="${O}" stroke-width="2" stroke-linecap="round"/>`,
      // somebody's glove, put where they might see it
      uk_glove: `${lg("uk-tp-gv", C.petHi, C.pet, 1, 0)}
        ${[9, 53].map(x => `<path d="M${x - 2.4} 62V21L${x} 13.4L${x + 2.4} 21V62Z" fill="${C.iron}" ${S2}/><path d="M${f(x - .9)} 24V60" stroke="${C.slateDk}" stroke-width="1.1"/>`).join("")}
        <path d="M28.2 62V50H33V62Z" fill="${C.iron}" ${S2}/><path d="M2 53.4H62V58H2Z" fill="${C.iron}" ${S2}/><path d="M4 54.8H60" stroke="${C.slateDk}" stroke-width="1"/>
        <path d="M20 53.6L19.4 43.4Q15.4 39.6 11.8 33.2Q10.2 29.4 13 28.2Q15.6 27.6 17.6 30.6L20.4 34L18.4 17Q18 13 20.8 12.6Q23.8 12.4 24.4 16L26 27L26 9.6Q26.2 5.8 29.2 5.8Q32.2 5.8 32.4 9.6L32.8 26.6L35.4 11.4Q36.2 7.8 39 8.2Q42 8.8 41.6 12.6L39.6 28.2L43.4 18.4Q45 15.2 47.4 16.2Q50 17.4 49 20.8L43.6 38.6Q42.4 42 41.8 44.2L41.6 53.6Q31 56 20 53.6Z" fill="url(#uk-tp-gv)" ${SO}/>
        <path d="M19.4 44.2Q31 47.4 41.8 44.2L41.6 53.6Q31 56 20 53.6Z" fill="${RED}" ${S2}/><path d="M23.4 46.4L23.6 53.4M27.4 47L27.4 54M31.4 47L31.4 54.2M35.4 46.8L35.2 53.8M38.8 46L38.6 53.4" stroke="${C.redDeep}" stroke-width="1.3" stroke-linecap="round"/>
        <path d="M20.6 21.6l1.8 1.3l2 -1.6M26.8 15l2.2 1.4l2.4 -1.4M26.8 20l2.2 1.4l2.6 -1.4M35.2 17.4l2 1.6l2.4 -1M22.6 33.4l2.4 1.7l2.4 -1.7l2.4 1.7l2.4 -1.7l2.4 1.7l2.4 -1.7l2.4 1.7M22 38.6l2.4 1.7l2.4 -1.7l2.4 1.7l2.4 -1.7l2.4 1.7l2.4 -1.7l2.4 1.7" fill="none" stroke="${C.glass}" stroke-opacity=".75" stroke-width="1.2" stroke-linejoin="round" stroke-linecap="round"/>
        <path d="M46.4 17.8Q44.6 20.4 43 25" fill="none" stroke="${C.petPale}" stroke-width="1.4" stroke-linecap="round"/>`
    }},
    pins: [
      {id: "tp-uk-pigeon", name: "Street Pigeon Pin", kind: "badge", desc: "An enamel pigeon with a green neck, looking for crumbs.",
        svg: `<svg viewBox="0 0 30 30"><defs><linearGradient id="uk-pin-p" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C.slateHi}"/><stop offset="1" stop-color="${C.slateDk}"/></linearGradient></defs>
          <path d="M12.4 22.4V26.6L10 27.6M12.4 26.6L14.2 27.6M16.2 22.4V26.6L13.8 27.6M16.2 26.6L18 27.6" fill="none" stroke="${C.leg}" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/>
          <path d="M9 2.8Q12.8 2.6 13.4 6.2Q13.6 8.6 14.4 10Q19.6 10.4 23.4 14.8L28.4 20.4L23.4 20.6Q18.6 24.4 12.6 23Q6.4 21.2 6.2 14.6Q6.4 11 6.2 8.2L3.2 7.4L5.8 5.4Q6.4 3 9 2.8Z" fill="url(#uk-pin-p)" stroke="${C.ironDk}" stroke-width="1.2" stroke-linejoin="round"/>
          <path d="M6.6 8.8Q10 10.2 13.6 7.8Q14.2 10.4 15 11.4Q10.6 15.6 6.6 13Z" fill="${C.neck}"/><path d="M6.6 11.4Q10.6 13.4 14.4 10.4L15 11.4Q10.6 15.6 6.6 13Z" fill="${C.neck2}"/>
          <path d="M12.4 14.4Q17.4 12 22.6 15.4L26.4 19.6Q18 21.6 13.4 18.6Q11.8 16.6 12.4 14.4Z" fill="${C.slate}" stroke="${C.ironDk}" stroke-width=".9"/><path d="M16.6 14.2L18.6 19.6M20 15L22 19.4" stroke="${C.iron}" stroke-width="1.5" stroke-linecap="round"/><path d="M25 18.2L28.4 20.4L24 20.4Z" fill="${C.iron}"/>
          <circle cx="9.4" cy="5.8" r="1.1" fill="${C.fur}"/><circle cx="9.4" cy="5.8" r=".5" fill="${C.ironDk}"/><path d="M6 5.8q.8 -.7 1.2 0" fill="none" stroke="${C.white}" stroke-width=".9" stroke-linecap="round"/></svg>`},
      {id: "tp-uk-doors", name: "Front Doors Tape", kind: "tape", desc: "Washi tape printed with a row of front doors in five colors. The paint is peeling on the green one.",
        svg: `<svg viewBox="0 0 86 26"><defs><clipPath id="uk-pin-tc"><path d="M3 1.5H83L80.6 5L83 9L80 13L83 17.4L80.4 21L82 24.5H3.4L6 20.4L3 16.4L5.6 12.6L3 8.6L5.6 4.6Z"/></clipPath></defs>
          <g clip-path="url(#uk-pin-tc)" opacity=".97"><path d="M0 0H86V26H0Z" fill="${C.brick}"/><path d="M0 5H86M0 9.4H86M0 13.8H86M0 18.2H86" stroke="${C.brickDk}" stroke-width=".7"/><path d="M0 22.6H86V26H0Z" fill="${C.slate}"/>
          ${[[8, RED], [23, C.pet], [38.4, C.sage], [53, C.must], [68, C.tyre]].map(([x, c], i) => { const flat = i === 2 || i === 4, X = d => f(x + d); return `<path d="M${X(-1.6)} 23V7.6Q${X(4.6)} ${flat ? 7.2 : 1.6} ${X(10.8)} 7.6V23Z" fill="${C.cream}"/><path d="M${x} 22.6V9.4H${X(9.2)}V22.6Z" fill="${c}"/>${flat ? `<path d="M${x} 7.8h9.2v1h-9.2z" fill="${C.glass}"/>` : `<path d="M${X(.8)} 8.4Q${X(4.6)} 4.6 ${X(8.4)} 8.4Z" fill="${C.glass}"/><path d="M${X(4.6)} 6.2V8.4" stroke="${C.cream}" stroke-width=".8"/>`}${i === 1 ? `<path d="M${X(1.6)} 11h2.6v3.4h-2.6zM${X(5)} 11h2.6v3.4h-2.6z" fill="${C.lit}"/><path d="M${X(1.6)} 17h2.6v4h-2.6zM${X(5)} 17h2.6v4h-2.6z" fill="none" stroke="${C.petPale}" stroke-width=".7"/>` : `<path d="M${X(1.6)} 11h2.6v3.8h-2.6zM${X(5)} 11h2.6v3.8h-2.6zM${X(1.6)} 17.4h2.6v3.8h-2.6zM${X(5)} 17.4h2.6v3.8h-2.6z" fill="none" stroke="${C.white}" stroke-opacity=".5" stroke-width=".7"/>`}<path d="M${X(3.2)} 16.1h2.8" stroke="${C.lit}" stroke-width=".9"/><circle cx="${X(8)}" cy="16.2" r=".7" fill="${C.lit}"/>${i === 2 ? `<path d="M${X(.2)} 19.4l1.4 -.8l.6 1.6l1.6 .4l-.6 1.8h-3zM${X(6.6)} 10l1.6 -.4l.8 1.6l-1.2 .6z" fill="${C.wool}"/>` : ""}`; }).join("")}
          <path d="M19.2 22.6V19.4L19.8 18.4H20.6L21.2 19.4V22.6Z" fill="${C.paper}" stroke="${C.stone}" stroke-width=".5"/><path d="M63.8 22.6L63.4 17H66.2L65.8 22.6ZM63 16H66.6V17H63Z" fill="${C.slateDk}"/></g></svg>`}
    ],
    card: {id: "tp-uk", name: "High Street Finds", desc: "A pale card with a red telephone box in one corner, a red bus in the other and a wet pavement along the bottom. In dark mode the box and the bus have their lights on."}
  });
})();
