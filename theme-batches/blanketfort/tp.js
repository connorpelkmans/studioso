/* Theme Collections, Blanket Fort (New Scenes) */
(() => {
  const O = "#2B2233", RED = "#C75B4B", REDD = "#9E4135", CREAM = "#F6E9CF", CRD = "#E0CBA2", MUST = "#E8B14C", MUD = "#BF8730", BLUE = "#6F95AE", BLD = "#456983", GRN = "#6F9463", GRD = "#4D7048", WOOD = "#D39A5E", WOD = "#A66E3B";
  const lg = (id, a, b, x2 = 0, y2 = 1) => `<defs><linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs>`;
  const line = (d, c, w = 1.4, da) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${da ? ` stroke-dasharray="${da}"` : ""}/>`;
  const eye = (x, y, r = 2.1) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${O}"/><circle cx="${x + .7}" cy="${y - .7}" r="${r * .34}" fill="#fff"/>`;
  const POP = "M-9 2C-11 -3 -7 -7.6 -3 -6.4C-1.6 -10.6 5 -10.4 5.8 -5.6C10.4 -6 11.8 0 8 2.6C9 7 3.6 9.8 .4 7C-3 10.4 -9.2 7.6 -9 2Z";
  const pop = (x, y, s, r) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})"><path d="${POP}" fill="#FFF4DA" stroke="${O}" stroke-width="${(1.7 / s).toFixed(1)}" stroke-linejoin="round"/><path d="M-7 4C-4 7 0 5 1.6 3C4 6 7 5 8 2.6C9 7 3.6 9.8 .4 7C-3 10.4 -9.2 7.6 -9 2Z" fill="#EBCF93"/><path d="M-2 -2C.4 -4 3 -2.4 2 .4C0 1.8 -2.2 .4 -2 -2Z" fill="${MUST}"/></g>`;
  const tapeEdge = "M3 1.5H83L80 5.5L83 9.5L80 13.5L83 17.5L80 21.5L82 24.5H3L6 20.5L3 16.5L6 12.5L3 8.5L6 4.5z";

  TP_DATA.push({
    theme: "blanketfort",
    pack: {name: "Living Room Fort", items: {
      // two chairs, a broom and every blanket in the house
      blanketfort_fort: `<path d="M34 1.5L36.4 13" stroke="${O}" stroke-width="5.6" stroke-linecap="round"/><path d="M34 1.5L36.4 13" stroke="${WOOD}" stroke-width="2.8" stroke-linecap="round"/>
        <path d="M8 60L10 33M54.6 60L52.6 37" stroke="${O}" stroke-width="6.4" stroke-linecap="round"/><path d="M8 60L10 33M54.6 60L52.6 37" stroke="${WOD}" stroke-width="3.2" stroke-linecap="round"/>
        <path d="M14 58L17 32L36 12L51 36L51 58Z" fill="#FFDF9C" ${SOw(2)}/><path d="M20 58L22 44Q27 47 33 44Q39 48 44 45L45.4 58Z" fill="${REDD}"/><path d="M27 58L28.6 50.6Q33 52.6 37 50.4L38.6 58Z" fill="${BLUE}" ${SOw(1.4)}/>
        <path d="M36 11.4C27 19 18 25 5 31.6L3 44C7.4 45.6 10 43.6 13.6 44.6L14.4 57.4C19 58.6 21 57.4 24 58C22.4 44 29 28 36 11.4Z" fill="${RED}" ${SO}/>
        <path d="M36 11.4C42 21 49 28.6 60 35L61.4 47C57.6 48.6 55.6 47 52.6 48L52 58.4C48.6 59 46.6 57.8 44 58.6C45.6 43 41.6 27 36 11.4Z" fill="${BLUE}" ${SO}/>
        <path d="M17.6 25.2L23.4 21.4L25 29.2L19 33Z" fill="${MUST}"/><path d="M6.6 34L13 31L13.4 40L5.8 41.4Z" fill="${CREAM}"/>${line("M8.4 36.4l3 -1.2M8 39.2l3.4 -.8", RED, 1)}<path d="M47.6 31.6L54.6 35.4L54 43L47.4 41Z" fill="${CREAM}"/>${line("M49.4 35l3.2 1.6M49.2 38.2l3 1", BLD, 1)}
        ${line("M33 18.4C27.6 24 19.6 29.4 11 33.6M39.6 19.6C44 26.4 50.4 32 57.4 36.4", "#FFF6E2", 1.2, "2.2 2.2")}
        <path d="M8.4 27.6L11 26.6L12.4 34.4L10 35.2Z" fill="${WOOD}" ${SOw(1.4)}/><path d="M53.8 30.4L56.4 31.4L54.8 39L52.4 38Z" fill="${MUST}" ${SOw(1.4)}/>`,
      // the torch, switched on
      blanketfort_flashlight: `<path d="M34 25L45 3L62 14L41.6 32Z" fill="#FFE9A8" ${SOw(1.6)}/><path d="M38.6 24.6L45.6 9.6M42 28L55 17" stroke="#FFF8DE" stroke-width="2.4" stroke-linecap="round"/>
        ${lg("blanketfort-tp-tr", "#DE7A66", "#B24A3C", 1, 0)}<g transform="rotate(38 30 38)"><path d="M23.4 33.4L36.8 33.4L35.4 63L24.8 63Z" fill="url(#blanketfort-tp-tr)" ${SO}/><path d="M18.6 19.6H41.4L36.8 33.4H23.4Z" fill="url(#blanketfort-tp-tr)" ${SO}/><rect x="16.6" y="13.4" width="26.8" height="7.2" rx="2.2" fill="${CREAM}" ${SO}/><path d="M19.4 16H28" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/>
        <rect x="27.2" y="37.6" width="5.6" height="9.4" rx="2.4" fill="${CREAM}" ${SOw(1.6)}/><rect x="28.7" y="38.8" width="2.6" height="3.4" rx="1.2" fill="${BLD}"/><path d="M25 57.6H35.2M25 54.4H35.4" stroke="${REDD}" stroke-width="1.6"/><path d="M26 25L27.4 31" stroke="#F6B5A2" stroke-width="2.2" stroke-linecap="round"/></g>`,
      // popcorn in the enamel mixing bowl
      blanketfort_popcorn: `${lg("blanketfort-tp-bw", "#FFFBF0", "#E6D3AE")}${pop(12, 24, .92, 20)}${pop(24, 16, 1, -30)}${pop(38, 14, .95, 60)}${pop(51, 23, .9, 10)}${pop(18, 30, .9, 130)}${pop(31, 25, 1.02, 200)}${pop(44, 28, .96, 300)}${pop(57, 6, .62, 40)}
        <path d="M5 31Q32 37.6 59 31C58.6 46 51 56 42.4 59.6Q32 61.6 21.6 59.6C13 56 5.4 46 5 31Z" fill="url(#blanketfort-tp-bw)" ${SO}/><path d="M5 31Q32 37.6 59 31L58.4 36.2Q32 42.8 5.6 36.2Z" fill="${BLD}" ${SOw(1.6)}/>
        <path d="M46.6 34.2L51.4 33.2L50.6 36.8L48.4 37.8Z" fill="${O}"/>${line("M11.4 42Q13.6 49 18.6 53.6", "#fff", 2.6)}
        ${line("M24 48.4Q28 45 32 48.4Q36 51.8 40 48.4", RED, 1.8)}`,
      // a clothespin holding up the corner of a quilt
      blanketfort_clothespin: `<path d="M1.6 17Q32 24 62.4 14" fill="none" stroke="${O}" stroke-width="4.8" stroke-linecap="round"/><path d="M1.6 17Q32 24 62.4 14" fill="none" stroke="${CRD}" stroke-width="2.2" stroke-linecap="round"/>
        <path d="M13 21Q32 23.6 52 19.4L56.6 57Q48 61.4 38.6 58Q28 61.8 19 58.4Q13.4 60 9 57.6Z" fill="${CREAM}" ${SO}/><path d="M15 23Q23 24.2 31.6 24L31 41L12 40.4Z" fill="${RED}"/><path d="M32 41.4L55 40L56.2 56.4Q48 59.6 38.6 56.6Q34 58 32 58.2Z" fill="${BLUE}"/>${[[37, 46], [45, 44.8], [41, 51.6], [50, 50.6]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.3" fill="${CREAM}"/>`).join("")}${line("M36.4 27.4L36 37M41.6 27L41.8 37M47 26.2L47.8 36.4", MUST, 1.8)}
        ${line("M13.6 41.6L54 40.6M31.8 25L31.6 57.6", O, 1.1, "2.4 2.4")}<path d="M13 21Q32 23.6 52 19.4L56.6 57Q48 61.4 38.6 58Q28 61.8 19 58.4Q13.4 60 9 57.6Z" fill="none" ${SO}/>
        <g transform="translate(33 20) rotate(-7)"><path d="M-6 -17.4C-2 -17.6 -.8 -14.6 -.9 -11L-1.2 -3L-.8 15.4L-5 16.6L-6.8 -3C-9.2 -8 -9.2 -16.8 -6 -17.4Z" fill="#E6B77E" ${SOw(2)}/><path d="M6 -17.4C2 -17.6 .8 -14.6 .9 -11L1.2 -3L.8 15.4L5 16.6L6.8 -3C9.2 -8 9.2 -16.8 6 -17.4Z" fill="${WOOD}" ${SOw(2)}/><path d="M-8 -4.4H8M-7.6 -1.6H7.6" stroke="${O}" stroke-width="3.2" stroke-linecap="round"/><path d="M-8 -4.4H8M-7.6 -1.6H7.6" stroke="#C5CED4" stroke-width="1.3" stroke-linecap="round"/>${line("M-5.6 -13.6L-5 -8.4", "#FBE3BF", 1.6)}</g>`,
      // the cat, on the cushion you wanted
      blanketfort_cat: `<path d="M5 41.4Q32 36.6 59 41.4Q63 46.6 59.6 58.6Q32 63.4 4.4 58.6Q1 46.6 5 41.4Z" fill="${RED}" ${SO}/>${line("M8.4 54.6Q32 58.8 55.6 54.6", "#F6C9B8", 1.4, "2.6 2.4")}<path d="M3.6 58.4L.8 61.6M60.4 58.4L63.2 61.6" stroke="${O}" stroke-width="2.4" stroke-linecap="round"/>
        <path d="M9.6 44.6C6.6 28 22 16.6 37.6 18.6C51 20.4 57.4 31.4 55.4 43.2C52 48 14 49.4 9.6 44.6Z" fill="#E29A54" ${SO}/>${line("M33.6 19.8L32 26.4M40.6 20.6L39.6 27M47.2 23.8L45 29.6", "#A9622C", 2.6)}
        <path d="M55.4 41C60 36 57 28.4 51.4 30.6C54.6 34 52 38.4 45 40.6C36 43.4 27 43.6 22.4 47.6C32 50.6 49 48.6 55.4 41Z" fill="#E29A54" ${SOw(2.2)}/>${line("M44.6 42.6L46.4 46M37.6 44.2L38.6 47.6", "#A9622C", 2.2)}
        <path d="M6.6 26.6L7.4 15.4L15 20.6Q19.4 19.4 23.8 20.6L31 15.8L31.6 26.8C34 35 28.4 42.6 19 42.6C9.8 42.6 4.2 35 6.6 26.6Z" fill="#EDAA66" ${SO}/><path d="M9.4 21.6L9.6 19L12 20.6ZM28.8 21.8L28.8 19.4L26.4 20.8Z" fill="#F6C6A8"/>${line("M17.4 21.8L17.6 25.4M21 21.8L20.8 25.4", "#A9622C", 1.8)}
        ${line("M10.6 31.4Q13 33.4 15.4 31.4M22.8 31.4Q25.2 33.4 27.6 31.4", O, 1.8)}<path d="M17.4 34.2H20.8L19.1 36Z" fill="#B5533F"/>${line("M19.1 36.2Q17.6 38 16 37M19.1 36.2Q20.6 38 22.2 37", O, 1.4)}${line("M8.4 35.4L3 34.6M8.8 37.4L3.8 38.6M29.8 35.4L35 34.6M29.4 37.4L34 38.6", O, 1)}`,
      // the cardboard rocket: tape, a paper-plate window, crayon numbers
      blanketfort_rocket: `${lg("blanketfort-tp-rk", "#E2B682", "#BC8650", 1, 0)}<g transform="rotate(7 32 32)"><path d="M20 40L8 52L9.4 60.6L21.4 55.4ZM44 40L56 52L54.6 60.6L42.6 55.4Z" fill="${BLUE}" ${SO}/>
        <path d="M18.6 26.6Q32 23.4 45.4 26.6L44.4 57Q32 60 19.6 57Z" fill="url(#blanketfort-tp-rk)" ${SO}/><path d="M32 2C40 9 45.4 17.6 45.8 27.4Q32 24 18.2 27.4C18.6 17.6 24 9 32 2Z" fill="${RED}" ${SO}/>${line("M26.4 13Q23.8 17 23 21.4", "#F2AF9C", 2.4)}
        <circle cx="32" cy="36" r="6.8" fill="${CREAM}" ${SOw(2)}/><circle cx="32" cy="36" r="3.9" fill="${BLD}"/><path d="M29.8 35.4Q30.4 33.8 32 33.6" fill="none" stroke="#DCEBF2" stroke-width="1.3" stroke-linecap="round"/>
        <path d="M38.4 43.6L47 46.4L46 50.6L37.4 47.8Z" fill="${CREAM}" ${SOw(1.3)}/>${line("M23 45.6L23 53.4M23 45.6L27.4 45.4M23 49.4L26 49.2", GRD, 1.7)}${line("M29.8 47.2C29.8 45.4 33.4 45.4 33 47.8C32.8 49.6 30.4 51 29.6 53.2L33.6 53", GRD, 1.7)}<path d="M28 58L30.6 63L32.4 59.4L34.4 63.4L37 57.8Z" fill="${MUST}" ${SOw(1.4)}/></g>`,
      // what holds the roof up: a broom standing in a rubber boot
      blanketfort_broom: `<ellipse cx="27.6" cy="33.6" rx="10.8" ry="3.6" fill="#33472F" ${SOw(2)}/><path d="M39 21L27.6 47" stroke="${O}" stroke-width="7" stroke-linecap="round"/><path d="M39 21L27.6 47" stroke="${WOOD}" stroke-width="3.8" stroke-linecap="round"/>
        <path d="M31 16.6L46.4 23.4L45.6 27.4L29 20Z" fill="${RED}" ${SOw(2)}/><path d="M31.6 16.2C31.6 10 33.6 5.6 37 1.6L40 4.4L43.4 2.6L46 6.8L50.4 5.4L52 9.6L56.6 9.6C55 15 51.6 20 46.2 23Z" fill="${MUST}" ${SO}/>${line("M36 14.6L38.6 7M40.6 16.6L45 9M45 18.6L51 12", MUD, 1.5)}
        ${lg("blanketfort-tp-bt", "#8DB07E", "#5C8253")}<path d="M17 33.4Q27.6 39.8 38 33.4L38 47.6C44 48.4 52.6 49.4 56 53.4C57.4 55.6 57 57.6 56.6 59.4H16.6C15.4 51 17.6 42 17 33.4Z" fill="url(#blanketfort-tp-bt)" ${SO}/><path d="M16.2 32.8Q27.6 39.6 38.8 32.8L38.6 37.4Q27.6 43.6 16.6 37.4Z" fill="#A9C79A" ${SOw(2)}/><path d="M15.6 57.4H57.2L56.6 61.6H16Z" fill="${CREAM}" ${SOw(2)}/>${line("M21.6 44V53", "#C4DDB6", 2.4)}${line("M39.4 51.4C44 52 48.6 52.8 51.4 54.4", "#4B6E44", 1.5)}<path d="M41 48.2L42.8 52" stroke="#4B6E44" stroke-width="1.5" stroke-linecap="round"/>`,
      // the odd sock nobody will claim
      blanketfort_sock: `${lg("blanketfort-tp-sk", "#8CB27C", "#648B59")}<path d="M22 4.6Q32.6 2 43 5L42.4 32C46.8 36 53.4 40 57 45.4C61 52 56 60 47.6 59.6C38 59.2 30 52.4 25 46C20.4 40 22.6 32 22 4.6Z" fill="url(#blanketfort-tp-sk)" ${SO}/>
        <path d="M22.4 31.6C24 37 30 40 35.4 36.6C34 43.6 29.6 47.2 25.6 46.8C20.6 41 22.4 35.6 22.4 31.6Z" fill="${MUST}"/><path d="M57 45.4C61 52 56 60 47.6 59.6C44.4 53.6 49 45.6 57 45.4Z" fill="${MUST}"/><path d="M52 50.6C55.2 49.2 56.8 52.6 55 55C52.6 57 49.8 54 52 50.6Z" fill="${O}"/><path d="M56 49.6l1.2 -1.4M49.8 55.6l-1.6 .6" stroke="${MUD}" stroke-width="1.2" stroke-linecap="round"/>
        <path d="M22 4.6Q32.6 2 43 5L42.8 13.6Q32.6 10.8 22.2 13.6Z" fill="${CREAM}"/>${line("M26 5.6V11.4M29.6 4.8V10.8M33.2 4.6V10.6M36.8 5V11M40.2 5.6V11.6", CRD, 1.3)}${line("M22.4 18.4Q32.6 15.8 42.6 18.4M22.4 23.2Q32.6 20.6 42.6 23.2", RED, 2.4)}${line("M24.4 32.8C27 36.6 31 37.6 35 36.2M49.4 46.8C46.6 50 46 54.4 47.4 57.6", O, 1, "2 2")}
        <path d="M22 4.6Q32.6 2 43 5L42.4 32C46.8 36 53.4 40 57 45.4C61 52 56 60 47.6 59.6C38 59.2 30 52.4 25 46C20.4 40 22.6 32 22 4.6Z" fill="none" ${SO}/>${line("M22.2 13.6Q32.6 10.8 42.8 13.6", O, 1.8)}`
    }},
    pins: [
      {id: "tp-blanketfort-pin", name: "Big Safety Pin", kind: "badge", desc: "A giant safety pin with a scrap of quilt still on it, for when the clothespins run out.",
        svg: `<svg viewBox="0 0 30 30"><path d="M7.4 11.4L22.6 9.8L24.6 24.6L19.6 23.8L15.6 26.2L11.6 24.6L8.8 25.6Z" fill="${RED}" stroke="#6E2A22" stroke-width="1" stroke-linejoin="round"/><path d="M15.4 10.8L22.6 9.8L23.6 17.4L16 18.4Z" fill="${BLUE}"/><path d="M8 18.8L23.6 17.6M15.4 11L16.4 25.4" fill="none" stroke="#FFF3D8" stroke-width=".9" stroke-dasharray="1.6 1.4"/>
          <path d="M5.2 7.6L24 5.4M6 13.4L24.6 10.8" fill="none" stroke="#5B3A12" stroke-width="2.6" stroke-linecap="round"/><path d="M5.2 7.6L24 5.4M6 13.4L24.6 10.8" fill="none" stroke="#E9B84E" stroke-width="1.5" stroke-linecap="round"/>
          <circle cx="4.4" cy="10.6" r="3" fill="none" stroke="#5B3A12" stroke-width="2.4"/><circle cx="4.4" cy="10.6" r="3" fill="none" stroke="#E9B84E" stroke-width="1.3"/><path d="M22.6 3.2Q28.4 3.6 28.4 8.2Q28.4 12.6 23.6 13Q21.8 8.2 22.6 3.2Z" fill="#EFC566" stroke="#5B3A12" stroke-width="1.1" stroke-linejoin="round"/><path d="M24.4 5Q26.6 5.6 26.8 7.8" fill="none" stroke="#FFF3CC" stroke-width="1" stroke-linecap="round"/></svg>`},
      {id: "tp-blanketfort-patchwork", name: "Patchwork Tape", kind: "tape", desc: "Cloth tape in five prints, with a seam that wanders because it was sewn after bedtime.",
        svg: `<svg viewBox="0 0 86 26"><defs><clipPath id="blanketfort-pin-tc"><path d="${tapeEdge}"/></clipPath></defs><g clip-path="url(#blanketfort-pin-tc)" opacity=".96"><rect width="86" height="26" fill="${CREAM}"/>
          <path d="M0 0H17.6L18.6 26H0Z" fill="${RED}"/><path d="M0 5H18M0 12H18.2M0 19H18.4M7 0V26M13 0V26" stroke="#F7E3CE" stroke-width="2" opacity=".38"/>
          <path d="M34.6 0H52.4L51 26H35.4Z" fill="${BLUE}"/>${[[39, 5], [46, 8], [40.6, 13], [47, 17.6], [39.4, 21]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.3" fill="${CREAM}"/>`).join("")}
          <path d="M52.4 0H70L70.8 26H51Z" fill="${MUST}"/><path d="M55.4 0L54.6 26M59.6 0L59 26M63.8 0L63.8 26M67.6 0L68 26" stroke="${MUD}" stroke-width="1.1" opacity=".75"/><path d="M70 0H86V26H70.8Z" fill="${GRN}"/><path d="M75 6l3 3M78 6l-3 3M79 16l3 3M82 16l-3 3" stroke="${CREAM}" stroke-width="1.1" stroke-linecap="round"/>
          <path d="M23 8q1.4 -3.4 -.2 -6.4M23.5 5.6l-2.5 -1.7M23.7 5l2.3 -1.9M29.4 14.6q1.4 -3.4 -.2 -6.4M29.9 12.2l-2.5 -1.7M30.09 11.6l2.3 -1.9M24.4 23q1.4 -3.4 -.2 -6.4M24.9 20.6l-2.5 -1.7M25.09 20l2.3 -1.9" fill="none" stroke="${REDD}" stroke-width="1" stroke-linecap="round"/>
          <path d="M17.6 0L18.6 26M34.6 0L35.4 26M52.4 0L51 26M70 0L70.8 26" stroke="#5B4038" stroke-width=".7" opacity=".5"/><path d="M0 3.4Q20 2.2 40 3.6T86 3M0 23Q24 24 46 22.6T86 23.2" fill="none" stroke="#FFF9EC" stroke-width="1" stroke-dasharray="2.6 2.2"/></g></svg>`}
    ],
    card: {id: "tp-blanketfort", name: "Living Room Fort", desc: "Cream paper with a corner of the quilt clipped up at the top and the popcorn within reach. Navy with the string lights on in dark mode."}
  });
})();
