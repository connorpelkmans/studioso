/* ===== module: 98-comp-diner.js ===== */
/* Study Companions, New Theme Ideas batch diner (Cozy Spots) */
(() => {
  const {INK, O, OW, LG, RG, puff} = COMP_KIT;
  const O2 = OW(2.2);
  const shine = (x, y, rx, ry, a) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" transform="rotate(${a} ${x} ${y})" fill="#fff" opacity=".75"/>`;
  const f1 = v => Math.round(v * 10) / 10;
  // an arc of the jukebox's light tube, round (60, cy), r wide
  const arc = (cy, r, y1) => `M${f1(60 - r)} ${y1}V${cy}A${r} ${r} 0 0 1 ${f1(60 + r)} ${cy}V${y1}`;

  COMP_DATA.push({
    theme: "diner",
    companions: [
      {
        id: "diner-shakes", name: "Shakes", kind: "Strawberry Milkshake", pose: "stand", wearColor: "#FF7FAE",
        bio: "A thick strawberry milkshake in a tall fluted glass, with a cherry on top and never in a rush.",
        idle: ["topBob", "sway", "sparkle"], cheer: "hop",
        parts: {
          feet: `${LG("diner-shakes-ft", [[0, "#FFFFFF"], [1, "#D6E2EA"]])}<path d="M56 100H64V106H56Z" fill="#E6EEF4" ${OW(2)}/><ellipse cx="60" cy="108" rx="15" ry="4.4" fill="url(#diner-shakes-ft)" ${O}/>`,
          armL: {svg: `<ellipse cx="31" cy="78" rx="5" ry="7.6" transform="rotate(28 31 78)" fill="#FFB8D0" ${O}/>`, pivot: [36, 73]},
          armR: {svg: `<ellipse cx="89" cy="78" rx="5" ry="7.6" transform="rotate(-28 89 78)" fill="#FFB8D0" ${O}/>`, pivot: [84, 73]},
          body: `${LG("diner-shakes-g", [[0, "#FFC2D6"], [0.55, "#FF94B8"], [1, "#F2709C"]])}
            <path d="M33 54H87L77 100H43Z" fill="url(#diner-shakes-g)" ${O}/>
            <path d="M41 58L46 96M51 58L53 97M69 58L67 97M79 58L74 96" fill="none" stroke="#FFFFFF" stroke-width="1.6" stroke-linecap="round" opacity=".45"/>
            <path d="M33 54H87" fill="none" stroke="#FFFFFF" stroke-width="2" opacity=".6"/>
            ${shine(40, 66, 2.6, 8, 8)}`,
          top: {svg: `${RG("diner-shakes-c", [[0, "#FFFFFF"], [0.7, "#FFF6F8"], [1, "#F0DCE4"]], 0.45, 0.35, 0.7)}
            <path d="M68 52L82 12" fill="none" stroke="${INK}" stroke-width="8.4" stroke-linecap="round"/><path d="M68 52L82 12" fill="none" stroke="#FFFFFF" stroke-width="5" stroke-linecap="round"/>
            <path d="M70.6 44.6L73.8 43.4M73.4 36.6L76.6 35.4M76.2 28.6L79.4 27.4M79 20.6L82 19.4" stroke="#FF4F6A" stroke-width="2.6" stroke-linecap="round"/>
            <path d="${puff(60, 44, 17, 9, 1.2)}" fill="url(#diner-shakes-c)" ${O} transform="translate(0 4) scale(1 .7) translate(0 18.6)"/>
            <path d="M61 22Q62 14 68 9" fill="none" stroke="${INK}" stroke-width="4.4" stroke-linecap="round"/><path d="M61 22Q62 14 68 9" fill="none" stroke="#4A8A2E" stroke-width="2" stroke-linecap="round"/>
            ${RG("diner-shakes-ch", [[0, "#FF5A6E"], [1, "#C0102A"]], 0.38, 0.32, 0.8)}<circle cx="60" cy="28" r="7.4" fill="url(#diner-shakes-ch)" ${O}/>${shine(57.4, 25.6, 1.8, 1.2, -30)}`, pivot: [60, 54]}
        },
        eyes: {lx: 51, rx: 69, y: 74, r: 4.4, style: "sparkle", color: "#4A1A2A"},
        mouth: {x: 60, y: 84, w: 2.8, color: "#4A1A2A"},
        cheeks: {lx: 44, rx: 76, y: 81, w: 3.8, h: 2.4, color: "#FF5A80"},
        anchors: {top: [60, 20, 0.85], neck: [60, 98, 0.85], chest: [60, 92, 0.55], back: [86, 74, 0.75], hands: [60, 96, 0.8]},
        lines: {
          tap: ["Hey there, cool cat! Ready to whip up some studying?", "Thick, sweet and never in a rush. That's my style.", "One sip at a time. That's how you finish anything!", "You're the cherry on top of this whole study session.", "Brain freeze? Never heard of it. Let's go!", "Shake, rattle and study!", "Two straws, one goal: getting this done.", "You're the most, daddy-o!"],
          pet: ["Hehe! Don't spill me!", "Ooh, that tickles my whipped cream!"],
          hello: ["You're back! Pull up a stool.", "Hey hey! Fresh out of the mixer for you!"],
          morning: ["Good morning! Breakfast shake, extra focus.", "Morning, sunshine! Let's make it a swell day."],
          night: ["The jukebox is winding down. Time for bed?", "Goodnight! Sweet dreams, extra sweet."],
          focus: ["Shhh. Slow sipping, deep thinking.", "Staying cool and creamy. Focus on!"],
          done: ["That session was the bee's knees!", "Done! Somebody get this star a sundae!"],
          task: ["Done! Sweet!", "Checked off! Cherry on top!", "Another one! Thick and fast!", "Yes! Order up!"],
          break: ["Break time! Sip some water, cool cat.", "Stretch it out, then back to the booth!"]
        }
      },
      {
        id: "diner-dimes", name: "Dimes", kind: "Little Jukebox", pose: "stand", wearColor: "#FFB23A",
        bio: "A pint-sized jukebox with bubbling light tubes. Plays your study playlist for a dime and takes requests.",
        idle: ["bounce", "sway", "sparkle"], cheer: "spin",
        parts: {
          feet: `<rect x="34" y="102" width="52" height="8" rx="3" fill="#DDE4EA" ${O}/><path d="M38 106H82" stroke="#9AA6B2" stroke-width="1.4"/>`,
          armL: {svg: `<ellipse cx="30" cy="76" rx="5" ry="7.6" transform="rotate(28 30 76)" fill="#C2703A" ${O}/>`, pivot: [35, 71]},
          armR: {svg: `<ellipse cx="90" cy="76" rx="5" ry="7.6" transform="rotate(-28 90 76)" fill="#C2703A" ${O}/>`, pivot: [85, 71]},
          body: `${LG("diner-dimes-w", [[0, "#D88A4A"], [1, "#A85A2A"]], 0, 0, 1, 0)}${LG("diner-dimes-p", [[0, "#FFF6E2"], [1, "#F6E2BE"]])}
            <path d="M34 103V54A26 26 0 0 1 86 54V103Z" fill="url(#diner-dimes-w)" ${O}/>
            <path d="${arc(54, 22.6, 60)}" fill="none" stroke="#FF5A6A" stroke-width="3.6"/>
            <path d="${arc(54, 18.8, 60)}" fill="none" stroke="#FFC23A" stroke-width="3.6"/>
            <path d="${arc(54, 15, 60)}" fill="none" stroke="#5AC8F0" stroke-width="3.6"/>
            <path d="M47.4 58V54A12.6 12.6 0 0 1 72.6 54V58Z" fill="#2A2D3A" ${OW(1.8)}/>
            <ellipse cx="60" cy="54" rx="8" ry="2.6" fill="#16161C"/><ellipse cx="60" cy="54" rx="2.4" ry=".9" fill="#FF5A6A"/>
            <rect x="40" y="60" width="40" height="22" rx="3" fill="url(#diner-dimes-p)" ${OW(2)}/>
            <rect x="44" y="86" width="32" height="13" rx="3" fill="#3A3D4A" ${OW(1.8)}/>
            <path d="M49 88.4V96.6M54 88.4V96.6M59 88.4V96.6M64 88.4V96.6M69 88.4V96.6" stroke="#C9D2DA" stroke-width="2" stroke-linecap="round"/>
            <rect x="36.4" y="64" width="2.8" height="34" rx="1.4" fill="#FFA03A"/><rect x="80.8" y="64" width="2.8" height="34" rx="1.4" fill="#4AB6F2"/>
            <circle cx="37.8" cy="72" r=".9" fill="#fff"/><circle cx="37.8" cy="84" r=".9" fill="#fff"/><circle cx="82.2" cy="76" r=".9" fill="#fff"/><circle cx="82.2" cy="90" r=".9" fill="#fff"/>
            ${shine(44, 40, 2.4, 5, 40)}`,
          top: {svg: `<path d="M64 31V14L74 11V16L68 17.6V31" fill="#2B2233" ${OW(1.4)}/><ellipse cx="60.6" cy="31" rx="4.6" ry="3.4" transform="rotate(-20 60.6 31)" fill="#2B2233"/><ellipse cx="60" cy="30" rx="1.4" ry=".8" fill="#fff" opacity=".6"/>`, pivot: [62, 30]}
        },
        eyes: {lx: 51, rx: 69, y: 69, r: 4, style: "round", color: "#2A1E24"},
        mouth: {x: 60, y: 77, w: 2.6, color: "#2A1E24"},
        cheeks: {lx: 45, rx: 75, y: 75, w: 3.2, h: 2, color: "#FF8FA8"},
        anchors: {top: [60, 28, 0.85], neck: [60, 84, 0.85], chest: [60, 92, 0.55], back: [88, 70, 0.75], hands: [60, 96, 0.8]},
        lines: {
          tap: ["Drop a dime and pick a tune! I've got your study playlist ready.", "B-side or A-side, every page counts.", "Let's rock around the clock... the study clock!", "My bubbles only bubble for hard workers. Look at 'em go!", "Spin it again! You're on a hot streak.", "Real gone, daddy-o! That was a great one.", "I never skip a track and you never skip a task.", "Turn it up! This is your song."],
          pet: ["Hey, careful with the chrome!", "Ooh! My lights went all twinkly!"],
          hello: ["You're back! Cue the music!", "Hey hey! Welcome back to the diner!"],
          morning: ["Good morning! First song of the day is on me.", "Rise and shine! Let's spin something upbeat."],
          night: ["Last song of the night. Time to wind down.", "Goodnight! I'll play you a lullaby."],
          focus: ["Low volume, high focus.", "Playing something smooth. Get in the groove."],
          done: ["That session was a number one hit!", "Encore! Encore! What a session!"],
          task: ["Done! Ding!", "Checked off! Hit record!", "Another one spun!", "Yes! Top of the charts!"],
          break: ["Intermission! Get up and do the twist!", "Break time! Stretch to the beat."]
        }
      },
      {
        id: "diner-buns", name: "Buns", kind: "Cheeseburger", pose: "sit", wearColor: "#F2B81E",
        bio: "A stacked-up cheeseburger with extra pickles who builds wins one layer at a time.",
        idle: ["topBob", "headTilt", "bounce"], cheer: "hop",
        parts: {
          feet: `<ellipse cx="46" cy="109" rx="8" ry="4.4" fill="#E9A24E" ${O}/><ellipse cx="74" cy="109" rx="8" ry="4.4" fill="#E9A24E" ${O}/>`,
          armL: {svg: `<ellipse cx="26" cy="84" rx="5.4" ry="7.4" transform="rotate(30 26 84)" fill="#E9A24E" ${O}/>`, pivot: [31, 80]},
          armR: {svg: `<ellipse cx="94" cy="84" rx="5.4" ry="7.4" transform="rotate(-30 94 84)" fill="#E9A24E" ${O}/>`, pivot: [89, 80]},
          body: `${LG("diner-buns-t", [[0, "#F6BE6A"], [0.6, "#E9A24E"], [1, "#C8782E"]])}${LG("diner-buns-b", [[0, "#F2B060"], [1, "#C8782E"]])}
            <path d="M28 94H92Q92 106 80 106H40Q28 106 28 94Z" fill="url(#diner-buns-b)" ${O}/>
            <path d="M26 84Q26 78 34 78H86Q94 78 94 84Q94 92 86 92H34Q26 92 26 84Z" fill="#7A3E22" ${O}/>
            <path d="M34 82Q40 80 44 83M56 81Q62 79 66 82M76 82Q82 80 86 83" fill="none" stroke="#A0582E" stroke-width="1.6" stroke-linecap="round"/>
            <path d="M26 77H94L90 80L86 88L82 80H66L62 86L58 80H40L36 87L32 80L26 79Z" fill="#FFC21E" ${OW(2)}/>
            <path d="M24 74Q30 70 34 75Q40 70 46 75Q52 70 58 75Q64 70 70 75Q76 70 82 75Q88 70 96 74L94 78H26Z" fill="#6CC04A" ${OW(2)}/>
            <path d="M28 72Q28 30 60 30Q92 30 92 72Z" fill="url(#diner-buns-t)" ${O}/>
            ${[[44, 40, 20], [56, 36, -10], [70, 39, 30], [80, 48, -20], [38, 52, 10], [60, 45, 0]].map(([x, y, a]) => `<ellipse cx="${x}" cy="${y}" rx="2.6" ry="1.3" transform="rotate(${a} ${x} ${y})" fill="#FFF6DC"/>`).join("")}
            ${shine(40, 42, 3, 7, 40)}`,
          top: {svg: `<path d="M60 32V10" stroke="${INK}" stroke-width="4.2" stroke-linecap="round"/><path d="M60 32V10" stroke="#E8C890" stroke-width="2" stroke-linecap="round"/>
            <path d="M61 10H79V20H61Z" fill="#FFFFFF" ${OW(1.8)}/><path d="M61 10H67V15H61ZM73 10H79V15H73ZM67 15H73V20H67Z" fill="#E0303E"/><path d="M61 10H79V20H61Z" fill="none" ${OW(1.8)}/>`, pivot: [60, 32]}
        },
        eyes: {lx: 50, rx: 70, y: 57, r: 4.4, style: "sparkle", color: "#3A1E10"},
        mouth: {x: 60, y: 65, w: 3, color: "#3A1E10"},
        cheeks: {lx: 42, rx: 78, y: 63, w: 3.8, h: 2.4, color: "#FF7A5A"},
        anchors: {top: [60, 30, 0.9], neck: [60, 76, 0.95], chest: [60, 86, 0.6], back: [90, 64, 0.8], hands: [60, 92, 0.85]},
        lines: {
          tap: ["Order up! One study session, extra cheese!", "Stack it up! Every layer counts.", "Hold the pickles? Never. Hold the procrastination? Always!", "You're cooking with gas now!", "Hot off the grill: another great idea!", "That's swell! Keep stacking those wins.", "I'm on a roll. Well, a bun. Same thing!", "Made in the shade, cool cat!"],
          pet: ["Hehe! Watch the sesame seeds!", "Aww, you're making my cheese melt!"],
          hello: ["You're back! Your usual booth is ready.", "Hey there! Fresh off the grill!"],
          morning: ["Good morning! Breakfast is the most important stack of the day.", "Morning! Let's get sizzling!"],
          night: ["Kitchen's closing. Time to hit the hay!", "Goodnight! Dream of curly fries."],
          focus: ["Quiet in the kitchen. Focus time.", "Slow cooking, deep thinking."],
          done: ["Order complete! What a session!", "Done! That deserves a blue plate special!"],
          task: ["Order up!", "Checked off! Sizzle!", "Another one! Stack it!", "Yes! Extra cheese!"],
          break: ["Break! Go grab some fresh air, cool cat.", "Five minutes off the grill. Stretch it out!"]
        }
      }
    ]
  });
})();
/* end of module 98-comp-diner.js */


