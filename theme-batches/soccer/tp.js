/* Theme Collections, batch soccer (Hobbies) */
(() => {
  const O = "#2B2233", S2 = SOw(2), S1 = SOw(1.4);
  const lg = (id, a, b, x2 = 0, y2 = 1) => `<defs><linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs>`;
  const L = (d, c, w) => `<path d="${d}" fill="none" stroke="${O}" stroke-width="${w + 2.4}" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const ln = (d, c, w, o) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${o ? ` opacity="${o}"` : ""}/>`;

  TP_DATA.push({
    theme: "soccer",
    pack: {name: "Match Day", items: {
      // the old ball, just out of the goalmouth
      soccer_ball: `<path d="M4 55Q8 51 14 53L12 46L18 52L20 44L24 52Q34 54 42 52L45 45L47 52L53 47L52 53Q60 53 61 56Q50 60 32 60T4 55Z" fill="#4C8257" ${S2}/>
        <g transform="translate(32 30)"><circle r="23" fill="#FAF4E2"/>
        <path d="M-4.1-2.3L-3 0.6L-1.8 3.5L-0.5 6.3M1.3-9.6L4.3-9.4L7.4-9L10.2-8.5M-12.3-12.4L-14.1-13.1L-15.6-13.7L-16.9-13.9M-3.8-15.9L-2.5-17.9L-1.2-19.6L0.2-21M-12.5-4L-14.4-1.7L-16 0.6L-17.3 2.9M8.4 7.5L10.4 5.1L12.3 2.6L13.8 0.1M0.7 18.6L-0.1 20.2L-0.9 21.4L-1.7 22.3M-5.3 13.1L-8.3 12.8L-11.1 12.2L-13.7 11.4M9.2 15.1L11.4 15.4L13.5 15.5L15.3 15.3M20.2-8.1L20.9-8.5L21.2-8.8M14.2-13.5L12.7-15.9L11-18L9.1-19.8M20 0.3L20.6 2.9L20.8 5.5L20.7 7.9M-10.1 20.6L-12.3 19.1L-14.3 17.3L-16.1 15.2M-10.3-20.6L-7.4-21.7L-4.4-22.5M-21.7-7.1L-22.1-4.4L-22.2-1.5L-21.9 1.3" fill="none" stroke="#B9B094" stroke-width="1.3"/><path d="M-3.8-15.9L-2.1-14.1L-0.4-11.9L1.3-9.6L-0.5-7.3L-2.4-4.8L-4.1-2.3L-7-2.9L-9.9-3.5L-12.5-4L-12.7-6.9L-12.6-9.8L-12.3-12.4L-9.6-13.8L-6.7-15ZM0.7 18.6L-1.4 17.1L-3.4 15.2L-5.3 13.1L-3.8 11.1L-2.2 8.7L-0.5 6.3L2.5 6.8L5.5 7.2L8.4 7.5L8.8 10.2L9.1 12.8L9.2 15.1L6.5 16.5L3.6 17.7ZM20 0.3L18.3 0.3L16.2 0.2L13.8 0.1L12.9-2.8L11.7-5.7L10.2-8.5L11.8-10.3L13.1-12L14.2-13.5L16.5-11.9L18.5-10.1L20.2-8.1L20.5-5.4L20.4-2.5ZM-9.6 20.9L-9.8 20.8L-10 20.7L-10.1 20.6L-7.4 21.6L-4.6 22.1L-1.7 22.3L0.3 22.8L2.4 22.9L4.4 22.6L3 22.8L1.5 23L-0.2 23L-3.5 22.7L-6.7 22ZM-16.3-16.2L-15.2-17.3L-14.1-18.2L-12.9-19L-14.5-17.6L-15.8-15.9L-16.9-13.9L-18.8-11.9L-20.4-9.5L-21.7-7.1L-21.7-7.5L-21.6-7.9L-21.5-8.2L-20.2-11.1L-18.4-13.8ZM10.1-20.7L9.9-20.7L9.6-20.4L9.1-19.8L6.3-20.5L3.2-20.9L0.2-21L-1.4-21.9L-3-22.4L-4.4-22.5L-2.4-22.9L-0.3-23L1.8-22.9L4.7-22.5L7.5-21.7ZM-21.1 8.9L-21.8 6.5L-22 3.9L-21.9 1.3L-20.7 1.9L-19.2 2.4L-17.3 2.9L-16.4 5.8L-15.2 8.8L-13.7 11.4L-14.8 12.9L-15.6 14.2L-16.1 15.2L-18.1 13.3L-19.8 11.2ZM17.7 14.7L16.2 16.3L14.6 17.8L12.9 19L14 18.1L14.8 16.8L15.3 15.3L17.4 13.1L19.3 10.6L20.7 7.9L21.4 7.8L21.7 7.5L21.9 7.2L20.8 9.7L19.4 12.3Z" fill="#22313C"/>
        <path d="M-23 0.6A23 23 0 0 0 21.6 8Q12 17 -1 14.6Q-15 12 -18 -8Q-20 -12 -17.6 -14.8A23 23 0 0 0 -23 0.6Z" fill="#20303C" opacity=".17"/>
        <path d="M-15.6 16.8L-12 12.4L-7.6 14.6L-4 11.8L1.4 15.2L6 13.4L9.4 17L14 17.8A23 23 0 0 1 -15.6 16.8Z" fill="#8A6545"/><path d="M-17.4 7.4L-14.6 5.6L-13.4 8.6L-16 10.4ZM12 10.6L14.8 9.4L15 12Z" fill="#8A6545"/>
        <path d="M7 -18Q14 -15 17.4 -8" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".9"/><circle r="23" fill="none" ${SO}/></g>
        <path d="M17 58L15.6 50.4L21 56.4L24 49.6L26 57ZM40 57.6L43 51L44.6 57Z" fill="#2F6146" ${S1}/>`,
      // a leather soccer shoe nobody has cleaned since last week
      soccer_boot: `${lg("soccer-tp-bt", "#7E4A33", "#55301F")}
        <path d="M10 53H17V59H11ZM22 53H28V59H22.6ZM44 53H50V59H44.6ZM54 52H59V57.6H54.6Z" fill="#D3C3A0" ${S1}/>
        <path d="M8 12Q17 8 28 10L31 24Q36 32 47 35Q60 38 61 47Q61 53 55 53.6H11Q6.6 53.6 7 48Q9 38 7.6 28Q6.6 19 8 12Z" fill="url(#soccer-tp-bt)" ${SO}/>
        <path d="M40 33.4Q47 38 46.6 45Q50 48 60.6 45Q60 38.6 51 36Z" fill="#6A3D29"/>${ln("M41 34Q47 38.6 46.4 45.6", "#2B2233", 1.4)}${ln("M49.4 39.6L48.6 44.4M53.4 40.4L52.8 45.4M57 41.8L56.6 45.8", "#3E2318", 1.3)}
        <path d="M27.6 10L31 24Q34 29 40 32L35.6 37.6Q27 33 24 25L21.6 10Z" fill="#8F5A3E" ${S1}/>
        ${L("M22.6 17.4L30.4 15.4M24.4 23.6L32 21M27.6 29L34.8 25.8M31.6 33.4L38.2 30", "#F3E7CB", 1.9)}${L("M22.6 17.4Q14 15.4 13.4 21.4Q13.6 26 19 24.4M22.6 17.4Q17.6 22.6 18.4 29.6", "#F3E7CB", 1.6)}
        ${ln("M10.6 14.4Q15 12.6 19 12.8", "#C08A68", 2, .8)}
        <path d="M7 45.4L11 42.4L15 46.4L20 43.4L24.6 47.8L31 45L37 48.4L43 46.4L49 49.4L56 47.8L61 49.4Q60.6 53.6 55 53.6H11Q6.6 53.6 7 48Z" fill="#9A7550"/><path d="M49.6 41.8L52.6 41L52 43.6ZM15 36.6L18 35.6L17.6 38.6Z" fill="#9A7550"/>
        <path d="M7 48Q9 38 7.6 28Q6.6 19 8 12Q17 8 28 10L31 24Q36 32 47 35Q60 38 61 47Q61 53 55 53.6H11Q6.6 53.6 7 48Z" fill="none" ${SO}/>`,
      // from the snack stand, on its paper tray, first bite gone
      soccer_pie: `${lg("soccer-tp-pi", "#E9B266", "#C07E36")}
        ${L("M22 14Q18 10.6 21.6 7.4T21 2.4M35.6 12Q31.6 8.8 35.2 5.6T35 1.8", "#F3E7CB", 2)}
        <path d="M4 43L60 41.6L54.4 58Q32 61.4 9.4 58.4Z" fill="#F3E7CB" ${SO}/><path d="M9.6 44.4L13.4 57.6M50.6 43.4L47.6 57.4" fill="none" stroke="#C9472F" stroke-width="3"/><path d="M20.4 45L22.4 58.6M40.6 44.6L39 58.4M30.6 45L30.6 59" fill="none" stroke="#C9472F" stroke-width="3"/>
        <path d="M4 43L60 41.6L54.4 58Q32 61.4 9.4 58.4Z" fill="none" ${SO}/>
        <path d="M9.6 28L13.4 47Q32 51.6 50.4 46.4L54 27.4Z" fill="#B5722F" ${S2}/><path d="M14.4 33L16.6 45.6M22 35L23 47M31.6 35.6L31.6 48M41 35L40.2 47" fill="none" stroke="#8E5524" stroke-width="1.5" stroke-linecap="round"/>
        <path d="M5 27Q4.6 22.6 9 21.6Q12 15.6 22 14.4Q31 13 40 14.6L41.8 18.6L38 21.4L41.4 25L38.6 29.4L43 33.4Q38 36 31 35.8Q14 35.8 8.4 31Q5 30.6 5 27Z" fill="url(#soccer-tp-pi)" ${SO}/>
        <path d="M40 14.6Q52 17 54.6 21.8Q59.4 23 58.8 27.4Q58.4 31 54.6 31.2Q50 33.4 43 33.4L38.6 29.4L41.4 25L38 21.4L41.8 18.6Z" fill="#6A3A22" ${S2}/><path d="M43.6 20.6L47.6 20L48.4 23.4L44.6 24ZM48.6 25.6L52.4 25.4L52 28.8L48.8 28.4Z" fill="#A5643A"/><circle cx="45.4" cy="28.6" r="1.7" fill="#5C8C4C"/><circle cx="51.4" cy="22" r="1.4" fill="#D9772E"/>
        ${ln("M9 30.4Q8.6 27.4 11 27M13.6 33.2Q13.6 30 16.4 30M20 34.6Q20.6 31.6 23.6 32M27.4 35Q28.4 32.2 31.4 32.8", "#8E5524", 1.5)}${ln("M20 21.6L25.6 24M27.6 19.4L31.4 23M21 26.6L25.4 28", "#8E5524", 1.7)}${ln("M12.6 21.6Q17 17.8 23 17.4", "#FBE3B4", 2, .85)}`,
      // a wooden rattle: swing it and the slats clatter over the cog
      soccer_rattle: `${lg("soccer-tp-ra", "#D09A5E", "#A87040")}
        <g transform="rotate(-14 32 32)"><path d="M12.4 31H18.6V57Q15.6 61 12.4 57Z" fill="#8A5A36" ${S2}/>${ln("M14.4 45V54", "#C08A5A", 1.4, .8)}
        <path d="M8 12H50Q56 12 56 17V28Q56 33 50 33H8Z" fill="url(#soccer-tp-ra)" ${SO}/><path d="M22 17.4H51.6V27.6H22Z" fill="#3A2A20" ${S1}/><path d="M21.6 19.6L48 18.6M21.6 25.4L48 26.6" fill="none" stroke="#F0CE8E" stroke-width="3" stroke-linecap="round"/>
        <path d="M22 17.4H51.6V27.6H22Z" fill="none" ${S1}/><path d="M15.4 9L18.4 12L22.4 12.2L21.6 16L24 19L21 21.6L21 25.6L17 25.4L13.8 28L11.4 24.8L7.6 24L9 20.2L7.4 16.6L11 15.2L12.4 11.4Z" fill="#C9472F" ${S2} transform="translate(-0.2 3.6)"/><circle cx="15.4" cy="22" r="3" fill="#F3E7CB" ${S1}/>
        ${ln("M28 14.6H48", "#F3D6A4", 1.6, .8)}${ln("M27 30.6H36M40 30.4H47", "#7E5028", 1.3)}</g>
        ${ln("M50 46Q56 43 57.6 37.6M53 52Q60.6 48 62 40", "#2B2233", 2.2)}`,
      // somebody leaned on it
      soccer_flag: `<path d="M3.4 55Q17 45.6 34 47.4Q52 47 61 52Q62.6 58 57 60Q30 63.4 5.4 60.6Q2.4 58.6 3.4 55Z" fill="#4C8257" ${SO}/><path d="M5.8 60.2L15.4 55.6L60.6 54.6M34.6 55.2Q34 59 27 61.2" fill="none" stroke="#FFFDF5" stroke-width="2.6" stroke-linejoin="round"/>
        ${L("M15.4 56L23.4 4.6", "#F3E7CB", 3)}${ln("M16.4 49.4L17.6 41.8M19 33.6L20.2 25.8", "#C9472F", 3)}
        <path d="M23.4 5.4Q32 11 40 7.6Q50 4 59.6 9.6Q54 16 56 26.6Q46 21.6 37.6 25Q29 28.6 20.4 24.4Z" fill="#C9472F" ${SO}/><path d="M41.6 7Q50 4 59.6 9.6Q54 16 56 26.6Q48 22.4 40 24.2Q43.4 15.6 41.6 7Z" fill="#DDA23A" stroke="none"/><path d="M41.6 7Q43.4 15.6 40 24.2" fill="none" ${S1}/>
        <path d="M23.4 5.4Q32 11 40 7.6Q50 4 59.6 9.6Q54 16 56 26.6Q46 21.6 37.6 25Q29 28.6 20.4 24.4Z" fill="none" ${SO}/>${ln("M27 11.6Q32 13.6 36 12", "#F0A890", 2, .85)}${ln("M51.4 13.4Q50 17 50.6 21", "#A87522", 1.6)}
        ${L("M42.6 51.4Q42.4 47.6 40.4 45M46 51.6Q46.2 46.6 48 43.8M49.4 52Q50.6 48.8 53.4 47.4", "#2F6146", 1.5)}`,
      // the keeper's left, strap undone
      soccer_glove: `${lg("soccer-tp-gl", "#FBF6E8", "#DCCFAE")}
        <path d="M15.6 41Q14 34 8.4 30.4Q3.4 26.8 6 22.6Q9 18.6 14.4 21.4L18.4 24L15.4 11.4Q14.6 5.6 19 4.8Q23.6 4.2 24.8 9.4L26.4 15.6L27.2 7.4Q27.8 2.4 32.4 2.8Q36.8 3.2 36.6 8.4L36.2 15.8L38.8 9.2Q41 4.8 45 6.4Q48.8 8.2 47.4 12.8L44.6 21L48.4 17.6Q52.4 14.6 55 17.8Q57.2 20.8 54.2 24.6Q48 32 47.4 42Z" fill="url(#soccer-tp-gl)" ${SO}/>
        <path d="M20.4 28Q24 23.8 32 23.8Q41 24 43 28.4Q43.4 35 41.4 39.4H21.6Q20 33 20.4 28Z" fill="#5B8FA8" ${S1}/>${ln("M24.6 31.6Q32 28.4 39.4 32M25.4 36Q32 33.4 38.6 36.4", "#3A6A82", 1.5)}
        ${ln("M20 9.8L22.4 18.6M32 8L31.6 17.6M43.2 11.6L40.6 19.4M11 24.6L16.4 28.6M51.4 20.4L47.4 25", "#C9472F", 2.6)}
        <path d="M14 41.4Q31 38.4 49 42L49.6 52Q32 48.6 14 52Z" fill="#20303C" ${SO}/><path d="M40 41L58.6 44.4Q61.4 46.6 59.8 50.2L57 53.4L40.4 50.2Z" fill="#C9472F" ${S2}/>${ln("M44.4 44.6L55.4 46.6", "#EFA58E", 1.6, .9)}
        <path d="M15.4 52Q31 49 47.6 51.6L47 58.6Q31 56.4 16.4 59Z" fill="#F3E7CB" ${S2}/>${ln("M20.4 52.4V57.4M26 51.8V56.8M31.8 51.6V56.6M37.6 51.8V56.8M43 52.2V57.2", "#BFB08C", 1.5)}${ln("M10.6 27.4L15 31", "#fff", 2, .7)}
        <path d="M18.6 38.4L22.4 36.8L24 39.4ZM36.4 27.4L39.6 26.6L40.2 29.4Z" fill="#8A6545"/>`,
      // halftime
      soccer_oranges: `${lg("soccer-tp-or", "#F0A24A", "#E2832E")}
        <path d="M3 47Q32 40 61 47Q58 58.4 32 58.8Q6 58.4 3 47Z" fill="#D3E0DC" ${SO}/><path d="M9 48.4Q32 43 55 48.4Q50 54.4 32 54.4Q14 54.4 9 48.4Z" fill="#F7F4E8"/><path d="M6.4 50Q12 56 25 57" fill="none" stroke="#40708A" stroke-width="2" stroke-linecap="round"/>
        <g transform="rotate(9 44 38)"><path d="M26.6 32.6Q28 48 43 48.4Q58 47.6 59.4 32Q43 28.4 26.6 32.6Z" fill="#D9772E" ${SO}/><path d="M29.4 33.6Q31 45.4 43 45.8Q55 45 56.6 33Q43 30.2 29.4 33.6Z" fill="#FBE9C4"/><path d="M31.4 34.4L41 32.8L36.4 42.8Q32.4 39.6 31.4 34.4ZM42.4 32.8L43.8 32.8L48.6 42.6Q43.6 45.2 38 43.6ZM45.4 32.8L54.6 34Q53.4 39.4 50 41.8Z" fill="url(#soccer-tp-or)"/></g>
        <g transform="rotate(-16 20 30)"><path d="M4 22Q6 39.4 21 40Q36.4 39 37.6 21.4Q21 17.4 4 22Z" fill="#D9772E" ${SO}/><path d="M7 23Q9 36.8 21 37.2Q33 36.4 34.8 22.4Q21 19.4 7 23Z" fill="#FBE9C4"/><path d="M9 23.8L19 22L14.4 33.6Q10 30 9 23.8ZM20.4 22L21.8 22L26.8 33.4Q21.4 36.4 16 34.6ZM23.4 22L32.8 23.2Q31.6 29.6 28.2 32.6Z" fill="url(#soccer-tp-or)"/></g>`,
      // the bucket and sponge: cures everything
      soccer_sponge: `${lg("soccer-tp-bk", "#6D9DB2", "#40708A")}
        <path d="M7.6 26Q8 6 32 5.6Q56 6 56.6 26" fill="none" stroke="${O}" stroke-width="5" stroke-linecap="round"/><path d="M7.6 26Q8 6 32 5.6Q56 6 56.6 26" fill="none" stroke="#C9D3D0" stroke-width="2.2" stroke-linecap="round"/><path d="M26 3.4H38V8.6H26Z" fill="#A5703E" ${S1}/>
        <path d="M6 24.6H58L51.6 57Q50.6 60 47 60H17Q13.4 60 12.4 57Z" fill="url(#soccer-tp-bk)" ${SO}/><path d="M45.6 26L42 58.6H47Q50.4 58.6 51 56L56.6 26Z" fill="#20303C" opacity=".2"/>
        <path d="M6 24.6Q6 19.6 32 19.4Q58 19.6 58 24.6Q58 29.6 32 29.8Q6 29.6 6 24.6Z" fill="#9CC3CB" ${SO}/><path d="M13 25.2Q20 27.4 27 26.6" fill="none" stroke="#F7F4E8" stroke-width="2" stroke-linecap="round"/>
        <path d="M27.4 26.4L25.6 14.6Q26 11 30 11.6L47 13.4Q51 14.2 50.4 18L48.6 26.8Q38 29.6 27.4 26.4Z" fill="#E3B24C" ${S2}/><path d="M47 13.4Q51 14.2 50.4 18L48.6 26.8L44.4 27.6L46 14.6Z" fill="#B27B26" opacity=".7"/><ellipse cx="31.6" cy="16.6" rx="1.7" ry="1.3" fill="#A87522"/><ellipse cx="38.6" cy="18.6" rx="1.9" ry="1.4" fill="#A87522"/><ellipse cx="33.4" cy="22.6" rx="1.3" ry="1" fill="#A87522"/><ellipse cx="41.6" cy="23.6" rx="1.2" ry="1" fill="#A87522"/>
        ${ln("M12.4 34L15.4 50", "#C5DCE2", 2.6, .8)}<path d="M9.6 38.6L54.8 38.2" stroke="${O}" stroke-width="1.6" opacity=".55"/><path d="M27 48.4H37M32 43.4V53.4" stroke="#F7F4E8" stroke-width="4.4"/>`
    }},
    pins: [
      {id: "tp-soccer-whistle", name: "Brass Whistle Pin", kind: "badge", desc: "A brass referee's whistle with a cork pea inside.",
        svg: `<svg viewBox="0 0 30 30">${lg("soccer-tp-wh", "#F0CB72", "#C08A30")}<path d="M4.4 9.6Q1.6 8.8 1.6 6.4T4.2 4.2Q6.4 4.2 6.8 7" fill="none" stroke="${O}" stroke-width="3" stroke-linecap="round"/><path d="M4.4 9.6Q1.6 8.8 1.6 6.4T4.2 4.2Q6.4 4.2 6.8 7" fill="none" stroke="#C9D3D0" stroke-width="1.2" stroke-linecap="round"/>
          <path d="M12 7.4H28V14.4L20.6 15.2Q21 24.4 12 25Q3 24.4 3 16Q3.4 8 12 7.4Z" fill="url(#soccer-tp-wh)" ${SOw(1.6)}/><path d="M13.4 7.4H18L16.6 12H12.6Z" fill="#3A2A20" ${SOw(.8)}/><circle cx="12" cy="16.4" r="4.8" fill="none" stroke="#A87522" stroke-width="1"/><circle cx="12" cy="16.4" r="1.6" fill="#8A5A36"/><path d="M6 14Q6.8 10.8 9.6 9.8M20.6 9.4H26" fill="none" stroke="#FFF3CF" stroke-width="1.3" stroke-linecap="round"/><path d="M25.4 7.6V14.4" stroke="#A87522" stroke-width="1"/></svg>`},
      {id: "tp-soccer-pitch", name: "Mown Stripes Tape", kind: "tape", desc: "Tape cut from a plan of the field, stripes, chalk lines and all.",
        svg: `<svg viewBox="0 0 86 26"><defs><clipPath id="soccer-tp-tp"><path d="M3 1.5H83L81 5L83.4 9L80.6 13.4L83 17.4L81.4 21L82.6 24.5H3.6L5.4 20.6L3 16.6L5.6 12.4L3.2 8.4L5 4.6Z"/></clipPath></defs><g clip-path="url(#soccer-tp-tp)"><rect width="86" height="26" fill="#6FA156"/><path d="M0 0H9V26H0ZM18 0H27V26H18ZM36 0H45V26H36ZM54 0H63V26H54ZM72 0H81V26H72Z" fill="#5C8F4F"/>
          <g fill="none" stroke="#FFFDF5" stroke-width="1" opacity=".92"><path d="M45 0V26M8.4 0V26M20 0V26"/><circle cx="45" cy="13" r="6.4"/><path d="M8.4 6.5H12.3V19.5H8.4M20 7.9A6.4 6.4 0 0 1 20 18.1"/></g><circle cx="45" cy="13" r="1" fill="#FFFDF5"/><circle cx="16.1" cy="13" r=".9" fill="#FFFDF5"/><path d="M62 9.6L68 7.4L71 10L67 11.6Z" fill="#9A7550" opacity=".8"/>
          <g transform="translate(60 17.4)"><circle r="4.2" fill="#FAF4E2"/><path d="M-0.7-2.9L0.2-1.8L-0.8-0.4L-2.3-0.7L-2.2-2.3ZM0.1 3.4L-1 2.4L-0.1 1.1L1.5 1.4L1.7 2.8ZM3.6 0.1L2.5 0L1.9-1.5L2.6-2.5L3.7-1.5ZM-1.8 3.8L-0.3 4.1L0.8 4.1L0 4.2ZM-3-3L-2.4-3.5L-3.1-2.5L-4-1.3L-3.9-1.5ZM1.8-3.8L1.7-3.6L0-3.8L-0.8-4.1L0.3-4.2ZM-3.9 1.6L-4 0.2L-3.2 0.5L-2.5 2.1L-2.9 2.8ZM3.2 2.7L2.4 3.5L2.8 2.8L3.8 1.4L4 1.3Z" fill="#22313C"/><circle r="4.2" fill="none" stroke="#22313C" stroke-width=".7"/></g></g></svg>`}
    ],
    card: {id: "tp-soccer", name: "Behind the Goal", desc: "A goal net hangs down one side and an old ball sits on the grass below. After dark it's played under floodlights."}
  });
})();
