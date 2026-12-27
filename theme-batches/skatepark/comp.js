/* Study Companions, Skate Park */
(() => {
  const {O, OW, LG, RG, LINE} = COMP_KIT;
  const f1 = v => Math.round(v * 10) / 10;
  const each = (n, f) => Array.from({length: n}, (_, i) => f(i)).join("");
  // a gecko's hand: three round pads on the end of a wrist at x, y, pointing along a (degrees)
  const pads = (x, y, a, c) => `<g transform="translate(${x} ${y}) rotate(${a})"><path d="M-3.4 -3Q-1 -5 1.6 -4.6Q5.4 -8.6 8.4 -5.6Q9.6 -3.4 7 -1.8Q11.4 -1.8 11.2 1.4Q10.6 4 6.8 3Q8.8 6 6 7.4Q2.6 8 1 4Q-2 4.4 -3.4 2.6Z" fill="${c}" ${OW(2.4)}/></g>`;

  COMP_DATA.push({
    theme: "skatepark",
    companions: [
      {
        id: "skatepark-nollie", name: "Nollie", kind: "Skater Gecko", pose: "stand", scarfOverArms: true, wearColor: "#1F6E76",
        bio: "Can stand on the ceiling, so a skateboard wasn't much of a jump. Still working on stopping.",
        idle: ["tailSwish", "sway", "wave"], cheer: "hop",
        parts: {
          tail: {svg: `<path d="M70 86Q88 100 97 88Q103 78 97 69Q92 62 97 55Q100 51.6 104 52.6Q107.4 54 104.6 57.4Q101.6 61 106.6 68Q113.4 80 106 92Q95 107 72 98Z" fill="#EBAE42" ${O}/><path d="M88.4 93.6L91.4 100M97.4 88.4L104.4 93M99.8 78.6L108.6 78.6M97 68.6L104.6 65.4" stroke="#D2603F" stroke-width="3.2" stroke-linecap="round"/>`, pivot: [76, 94]},
          feet: `<ellipse cx="60" cy="113" rx="44" ry="2.6" fill="#2B2233" opacity=".14"/><g ${OW(2.4)} fill="#F4E8CF"><circle cx="34" cy="107.4" r="5"/><circle cx="86" cy="107.4" r="5"/></g><circle cx="34" cy="107.4" r="1.5" fill="#2B2233"/><circle cx="86" cy="107.4" r="1.5" fill="#2B2233"/>
            <path d="M14.4 93.6Q18 99.4 27 99.4H93Q102 99.4 105.6 93.6Q109.6 94.6 108 98.4Q104 105 94 105H26Q16 105 12 98.4Q10.4 94.6 14.4 93.6Z" fill="#DB6749" ${O}/><path d="M30 102H60M65 102H70" stroke="#FFB9A2" stroke-width="1.7" stroke-linecap="round"/>
            <path d="M46 88L42 97" stroke="#2B2233" stroke-width="13" stroke-linecap="round"/><path d="M74 88L78 97" stroke="#2B2233" stroke-width="13" stroke-linecap="round"/><path d="M46 88L42 97" stroke="#E9AB40" stroke-width="7.6" stroke-linecap="round"/><path d="M74 88L78 97" stroke="#E9AB40" stroke-width="7.6" stroke-linecap="round"/>
            <path d="M44 93Q49 95 50.6 98.6Q49 101.4 45.6 100.4Q43.4 102.4 40.4 100.6Q36.4 102.6 33 100.4Q31 97 35 95.6Q39 92.4 44 93Z" fill="#F0B64A" ${OW(2.4)}/><path d="M76 93Q71 95 69.4 98.6Q71 101.4 74.4 100.4Q76.6 102.4 79.6 100.6Q83.6 102.6 87 100.4Q89 97 85 95.6Q81 92.4 76 93Z" fill="#F0B64A" ${OW(2.4)}/>`,
          armL: {svg: `<path d="M35.6 65Q30.2 77 28.8 88.4" fill="none" stroke="#2B2233" stroke-width="11.8" stroke-linecap="round"/><path d="M35.6 65Q30.2 77 28.8 88.4" fill="none" stroke="#E9AB40" stroke-width="6.6" stroke-linecap="round"/>${pads(27.2, 90, 130, "#F0B64A")}`, pivot: [35.6, 62.6]},
          armR: {svg: `<path d="M84.4 65Q89.8 77 91.2 88.4" fill="none" stroke="#2B2233" stroke-width="11.8" stroke-linecap="round"/><path d="M84.4 65Q89.8 77 91.2 88.4" fill="none" stroke="#E9AB40" stroke-width="6.6" stroke-linecap="round"/><g transform="translate(120 0) scale(-1 1)">${pads(27.2, 90, 130, "#F0B64A")}</g>`, pivot: [84.4, 62.6]},
          body: `${LG("skatepark-nollie-b", [[0, "#F4C25C"], [1, "#DB9430"]])}<path d="M60 62C76 62 84.4 76 84.4 86.4C84.4 95 75 97.8 60 97.8S35.6 95 35.6 86.4C35.6 76 44 62 60 62Z" fill="url(#skatepark-nollie-b)" ${O}/><path d="M60 74C69 74 74.4 81.6 74.4 88C74.4 94 68 96.2 60 96.2S45.6 94 45.6 88C45.6 81.6 51 74 60 74Z" fill="#FFF3DC"/><path d="M53 89H67M54.4 93H65.6" stroke="#E6CFA4" stroke-width="1.6" stroke-linecap="round"/>`,
          head: `${RG("skatepark-nollie-h", [[0, "#FFDC86"], [0.6, "#F3BE55"], [1, "#DD9A36"]], 0.42, 0.3, 0.8)}<path d="M60 24C71 24 79 27.4 84 32.6C91.6 38 97 46 97 54.6C97 67.4 81 73.4 60 73.4S23 67.4 23 54.6C23 46 28.4 38 36 32.6C41 27.4 49 24 60 24Z" fill="url(#skatepark-nollie-h)" ${O}/>
            <path d="M28.4 60Q41 67 60 67T91.6 60Q86 71 60 71.4Q34 71 28.4 60Z" fill="#FFF3DC"/><g fill="#D2603F"><path d="M43.4 29.6Q48 26.8 50.6 29.4Q51 32.6 46.6 33.6Q42 33.4 43.4 29.6Z"/><path d="M66 27.6Q71 26.6 73.4 30Q72.4 33 68.4 32.2Q65 30.8 66 27.6Z"/><path d="M80 35.4Q84.6 36.6 86.4 40.6Q84.8 42.6 81.8 40.6Q78.6 38 80 35.4Z"/><path d="M33 38.4Q36.6 36.2 37.4 38.8Q36.4 42.4 33 43Q30.6 42 33 38.4Z"/><path d="M57.4 34.4Q60.6 33.4 61.4 35.8Q60.4 38 57.6 37.4Q56 36 57.4 34.4Z"/></g><path d="M31.6 46Q34 40.4 39.4 36" fill="none" stroke="#FFF3C8" stroke-width="2.8" stroke-linecap="round" opacity=".85"/><path d="M57.4 55.6V56.4M62.6 55.6V56.4" stroke="#8A4A22" stroke-width="1.9" stroke-linecap="round"/>`
        },
        eyes: {lx: 43.8, rx: 76.2, y: 50, r: 6.3, style: "sparkle", color: "#2B2233"},
        mouth: {x: 60, y: 62.6, w: 5, color: "#2B2233"},
        cheeks: {lx: 33.4, rx: 86.6, y: 59.4, w: 4.4, h: 2.8, color: "#F58A6A"},
        anchors: {top: [60, 26.4, 1.05, 0], neck: [60, 79.4, 0.9, 0, 47, 92], chest: [73.4, 87.6, 0.46], back: [84, 70, 0.8], hands: [60, 88, 0.86], cape: [60, 65, 0.86, 58, 110]},
        lines: {
          tap: ["Hey! Watch this. Okay, now watch this one.", "I fell off eleven times. Twelve's the one!", "Sticky feet. It's basically cheating.", "Bend your knees. Works for exams too!", "I waxed the ledge this morning!", "Drop in! It's only scary at the top.", "Do you know how to stop? Asking for me.", "Best line in the park: straight through that worksheet!"],
          pet: ["Heh! Mind the tail, it comes off!", "Ooh, right between the spots!"],
          hello: ["You made it! Park's all ours!", "Hey you! Grab a board!"],
          morning: ["Morning! The concrete's still cool!", "Nobody's here yet. First run's yours!"],
          night: ["They're switching the floodlights off. Time to roll home.", "One more run? No. Bed."],
          focus: ["Eyes where you want to go.", "Quiet now. This is the tricky part."],
          done: ["You landed it! You actually landed it!", "Clean! Roll away like it was nothing!"],
          task: ["Stomped it!", "Clack clack! That's boards on the coping, for you!", "And that's another trick down!", "Smooth! Do the next one!"],
          break: ["Lemonade? The kiosk owes me one!", "Sit on your board a minute. That's allowed."]
        }
      },
      {
        id: "skatepark-boomer", name: "Boomer", kind: "Boombox", pose: "stand", wearColor: "#E6AE45", hatTop: true,
        bio: "Found beside the trash cans with a tape stuck inside. He knows those nine songs very well by now.",
        idle: ["bounce", "tailSwish", "headTilt"], cheer: "bounce",
        parts: {
          tail: {svg: `<path d="M94 92Q106 98 108 88Q109.6 78 101 74Q96 70.6 101 65" fill="none" stroke="#2B2233" stroke-width="5.4" stroke-linecap="round"/><path d="M94 92Q106 98 108 88Q109.6 78 101 74Q96 70.6 101 65" fill="none" stroke="#57A7A3" stroke-width="1.6" stroke-linecap="round"/><g transform="rotate(22 102 60)"><path d="M99.6 52V46M104.4 52V46" stroke="#2B2233" stroke-width="3.6" stroke-linecap="round"/><path d="M99.6 51V46.6M104.4 51V46.6" stroke="#D5DDEA" stroke-width="1.4" stroke-linecap="round"/><path d="M95.6 52H108.4V59Q108.4 64 102 64T95.6 59Z" fill="#F4E8CF" ${OW(2.4)}/></g>`, pivot: [95, 92]},
          feet: `<ellipse cx="60" cy="111" rx="38" ry="2.8" fill="#2B2233" opacity=".14"/><path d="M33 100H49V108Q49 110.4 46.6 110.4H35.4Q33 110.4 33 108ZM71 100H87V108Q87 110.4 84.6 110.4H73.4Q71 110.4 71 108Z" fill="#3B3A52" ${OW(2.6)}/>`,
          body: `${LG("skatepark-boomer-b", [[0, "#EE8060"], [0.5, "#DB6749"], [1, "#B94A33"]])}
            <path d="M88 34L104 13.6" stroke="#2B2233" stroke-width="5.2" stroke-linecap="round"/><path d="M88 34L104 13.6" stroke="#C9D2E2" stroke-width="1.8" stroke-linecap="round"/><circle cx="104.6" cy="12.8" r="3" fill="#C9D2E2" ${OW(2)}/>
            <path d="M33 31H87Q96 31 96 40V95Q96 104 87 104H33Q24 104 24 95V40Q24 31 33 31Z" fill="url(#skatepark-boomer-b)" ${O}/><path d="M40 35.6H47M28.4 53V60" fill="none" stroke="#FFC4AE" stroke-width="2.6" stroke-linecap="round" opacity=".9"/><path d="M26 47L31.4 45L30.6 40.4L36 38.6L36.4 33.4" fill="none" stroke="#8E3220" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M25.6 36.6L29 33.4L39.4 44.4L36 47.6Z" fill="#F4E8CF" ${OW(1.4)}/>
            <path d="M54 35.6H86Q89 35.6 89 38.6V40.4Q89 42.4 86 42.4H54Q51.6 42.4 51.6 40.4V38.4Q51.6 35.6 54 35.6Z" fill="#F0B64A" ${OW(1.8)}/><path d="M57 39.8V38M61.6 39.8V37.4M66.2 39.8V38M75.4 39.8V37.4M80 39.8V38M84.6 39.8V38" stroke="#2B2233" stroke-width="1.1" stroke-linecap="round"/><path d="M70.6 36.4V41.6" stroke="#C53F2C" stroke-width="1.7" stroke-linecap="round"/>
            ${[41, 79].map((x, i) => `<circle cx="${x}" cy="89.4" r="11.6" fill="#3B3A52" ${OW(2.4)}/><circle cx="${x}" cy="89.4" r="7.8" fill="none" stroke="#6C6B86" stroke-width="1.5"/><circle cx="${x}" cy="89.4" r="4" fill="#F0B64A" ${OW(1.6)}/><path d="M${x - 8.4} ${85.6 + i}Q${x - 6.6} 81.4 ${x - 2.4} 80.4" fill="none" stroke="#A9A8C0" stroke-width="1.5" stroke-linecap="round"/>`).join("")}
            `,
          top: {svg: `<path d="M36 31V21Q36 14.6 42.4 14.6H77.6Q84 14.6 84 21V31" fill="none" stroke="#2B2233" stroke-width="9.6"/><path d="M36 31.6V21Q36 14.6 42.4 14.6H77.6Q84 14.6 84 21V31.6" fill="none" stroke="#5A5974" stroke-width="4.2"/><path d="M48 14.4H72" stroke="#2B2233" stroke-width="9.6" stroke-linecap="round"/><path d="M48 14.4H72" stroke="#57A7A3" stroke-width="4.6" stroke-linecap="round"/><path d="M52 13.6L54 16M58 13.6L60 16M64 13.6L66 16" stroke="#1F6E76" stroke-width="1.4" stroke-linecap="round"/>`, pivot: [60, 31]}
        },
        eyes: {lx: 46, rx: 74, y: 53.6, r: 5.8, style: "sparkle", color: "#2B2233"},
        mouth: {x: 60, y: 65, w: 4.4, color: "#2B2233"},
        cheeks: {lx: 36.6, rx: 83.4, y: 62.6, w: 4.4, h: 2.8, color: "#FFB48E"},
        anchors: {top: [60, 32, 1.05, 0], neck: [60, 75.6, 0.95, 0, 72, 76], chest: [76, 88, 0.52], back: [94, 60, 0.85], hands: [60, 92, 0.9]},
        lines: {
          tap: ["Side A or side B? Trick question, it's stuck.", "Turn me up! No, the other knob!", "This is track four. It's a good one!", "I've got batteries for hours!", "Tap your foot. That's the whole dance.", "Somebody left gum on my antenna.", "You study, I'll do the soundtrack!", "Next song's nice and slow. Perfect for reading!"],
          pet: ["Bzzt! That tickles my tweeter!", "Careful with the tape. It's from 1987!"],
          hello: ["Testing, testing. Oh, it's you!", "You're just in time for track one!"],
          morning: ["Good morning! Rewinding, one second!", "Warming up the speakers. Hello, hello!"],
          night: ["I'll play the quiet one now.", "Batteries low. Yours too, I think."],
          focus: ["Volume down. Off you go.", "Track two, no words. Good for thinking."],
          done: ["That deserves the big drum part!", "End of the tape! What a side!"],
          task: ["Boom! Done!", "Click! On to the next track!", "Turn it up! You finished one!", "That's a hit!"],
          break: ["Pause button. Go on, press it.", "Two songs, then back. Deal?"]
        }
      },
      {
        id: "skatepark-scuff", name: "Scuff", kind: "Traffic Cone", pose: "stand", wearColor: "#1F6E76",
        bio: "Was meant to be guarding a pothole across town. Prefers it here, wheel marks and all.",
        idle: ["sway", "bounce"], cheer: "spin",
        parts: {
          feet: `<ellipse cx="60" cy="112.4" rx="46" ry="2.8" fill="#2B2233" opacity=".14"/>${LG("skatepark-scuff-f", [[0, "#F08A5A"], [1, "#C4502F"]])}<path d="M18 97.6H102Q106.4 97.6 107.4 101L109 107.4Q109.6 111.4 105.6 111.4H14.4Q10.4 111.4 11 107.4L12.6 101Q13.6 97.6 18 97.6Z" fill="url(#skatepark-scuff-f)" ${O}/><path d="M24 101.6H44M50 101.6H54" stroke="#FFC8A6" stroke-width="2" stroke-linecap="round"/><path d="M84 111L87.4 104.4L92.6 107.4L95 111" fill="#2B2233" opacity=".22"/>`,
          body: `${LG("skatepark-scuff-b", [[0, "#FF9C62"], [0.6, "#F0774A"], [1, "#D65C36"]], 1, 0)}
            <path d="M48.6 17.6Q49.4 12.6 60 12.6T71.4 17.6L79.6 39.4Q77.2 42.4 81.2 44.6L98.6 99.6Q79 104.6 60 104.6T21.4 99.6Z" fill="url(#skatepark-scuff-b)" ${O}/>
            <path d="M42.4 36.4Q59 40.6 78.3 36L79.6 39.4Q77.2 42.4 81.2 44.6L82.4 48.4Q59 53 38.3 48.8Z" fill="#FFF6E4" ${OW(2.2)}/>
            <path d="M27 82.6Q59 90 93.2 82.4L96.8 94Q59 102 23.1 94.4Z" fill="#FFF6E4" ${OW(2.2)}/>
            <path d="M52 19Q48 29 46 35" fill="none" stroke="#FFD6B4" stroke-width="2.8" stroke-linecap="round"/><path d="M36 59Q33 69 30.6 77" fill="none" stroke="#FFD6B4" stroke-width="2.8" stroke-linecap="round" opacity=".85"/>
            <path d="M80 87.6Q86 85.8 91 85.4M79.4 91.4Q86 89.8 92.6 88.8" stroke="#4A4658" stroke-width="1.8" stroke-linecap="round" opacity=".7"/><path d="M33 88L39.4 87.8L39.8 93.8L33.4 93.8Z" fill="#2F8C90" ${OW(1.4)}/><path d="M35 91.4Q36.4 89 37.8 91" fill="none" stroke="#FFF6E4" stroke-width="1.2" stroke-linecap="round"/>
            <ellipse cx="60" cy="16" rx="6.6" ry="2" fill="#8E3220"/>`
        },
        eyes: {lx: 48.6, rx: 71.4, y: 61, r: 5.4, style: "sparkle", color: "#2B2233"},
        mouth: {x: 60, y: 72, w: 3.8, color: "#2B2233"},
        cheeks: {lx: 42, rx: 78, y: 70, w: 4.2, h: 2.7, color: "#FFC09A"},
        anchors: {top: [60, 24, 0.82, 0], neck: [60, 82, 0.95, 0, 66, 98], chest: [75.4, 89, 0.46], back: [88, 62, 0.8], hands: [60, 94, 0.86]},
        lines: {
          tap: ["Caution: person working hard!", "I've been jumped over sixty times today!", "Go around me. Or over. Over's better.", "That mark there? That was a great trick.", "I don't move much. I'm good at staying put!", "Slow down for the tricky part!", "Somebody wore me as a hat once.", "No parking here. Studying is fine!"],
          pet: ["Oof, I'm warm from the sun, right?", "Hehe! That's my good side. They all are!"],
          hello: ["You're back! I haven't moved!", "Hello! I saved you the smooth part!"],
          morning: ["Morning! Dew on the base, a bit chilly!", "Up and orange! Let's get going!"],
          night: ["I'll keep an eye on the park. Goodnight.", "Lights out soon. I glow a little, don't worry."],
          focus: ["Road closed. No one gets past me.", "I'll block the distractions. It's my job."],
          done: ["You cleared it! With room to spare!", "The road's open! You did the whole thing!"],
          task: ["Over the cone! Next!", "Another one behind you!", "Cleared it!", "Not even a wobble!"],
          break: ["Detour! This way to a snack!", "Road work ahead: five minutes, legs up."]
        }
      }
    ]
  });
})();
