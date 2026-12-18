/* ===== module: 98-comp-diner.js ===== */
/* Study Companions, New Theme Ideas batch diner (Cozy Spots) */
(() => {
  const {INK, O, OW, LG, RG, puff} = COMP_KIT;
  const O2 = OW(2.2);
  const shine = (x, y, rx, ry, a) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" transform="rotate(${a} ${x} ${y})" fill="#fff" opacity=".75"/>`;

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
        id: "diner-fizz", name: "Fizz", kind: "Soda Pop Bottle", pose: "stand", wearColor: "#7CCBB0",
        bio: "An old-fashioned curvy glass soda bottle, ice cold and full of bubbles. Pops its cap whenever you finish something.",
        idle: ["topBob", "sway", "sparkle"], cheer: "spin",
        parts: {
          feet: `<ellipse cx="60" cy="109.6" rx="18" ry="2.8" fill="#7FBFAA" opacity=".55"/>`,
          armL: {svg: `<ellipse cx="34" cy="80" rx="5.4" ry="7.8" transform="rotate(26 34 80)" fill="#7CC2AA" ${O}/>`, pivot: [39, 76]},
          armR: {svg: `<ellipse cx="86" cy="80" rx="5.4" ry="7.8" transform="rotate(-26 86 80)" fill="#7CC2AA" ${O}/>`, pivot: [81, 76]},
          body: `<g transform="translate(60 108) scale(1.2 1.08) translate(-60 -108)">${LG("diner-fizz-g", [[0, "#9ED8C4"], [0.3, "#D8F4EA"], [0.62, "#B4E4D4"], [1, "#7CC2AA"]], 0, 0, 1, 0)}${LG("diner-fizz-s", [[0, "#7A3A22"], [0.5, "#4E2214"], [1, "#2E120A"]])}
            <defs><clipPath id="diner-fizz-clip"><path d="${"M65 24L65.5 34C66 40 77 46 77 58C77 68 73 71 73 78C73 85 76.5 88 76.5 96C76.5 101 75 104 74 106Q73 108 70 108H50Q47 108 46 106C45 104 43.5 101 43.5 96C43.5 88 47 85 47 78C47 71 43 68 43 58C43 46 54 40 54.5 34L55 24Z"}"/></clipPath></defs>
            <path d="M65 24L65.5 34C66 40 77 46 77 58C77 68 73 71 73 78C73 85 76.5 88 76.5 96C76.5 101 75 104 74 106Q73 108 70 108H50Q47 108 46 106C45 104 43.5 101 43.5 96C43.5 88 47 85 47 78C47 71 43 68 43 58C43 46 54 40 54.5 34L55 24Z" fill="url(#diner-fizz-g)"/>
            <g clip-path="url(#diner-fizz-clip)">
              <path d="M38 41Q49 38.6 60 41T82 41V112H38Z" fill="url(#diner-fizz-s)" opacity=".9"/>
              <path d="M38 41Q49 38.6 60 41T82 41" fill="none" stroke="#C8845A" stroke-width="1.4" opacity=".8"/>
              <path d="M45.5 84Q46 94 47.5 104M50.5 84.6Q50.6 95 51.4 105.6M69.5 84.6Q69.4 95 68.6 105.6M74.5 84Q74 94 72.5 104" fill="none" stroke="#FFFFFF" stroke-width="1.5" stroke-linecap="round" opacity=".28"/>
              <path d="M47 46Q44.6 52 45.4 62M73 46Q75.4 52 74.6 62" fill="none" stroke="#FFFFFF" stroke-width="1.5" stroke-linecap="round" opacity=".28"/>
              <circle cx="66" cy="98" r="1.1" fill="#FFE6CC" opacity=".55"/><circle cx="54" cy="92" r=".9" fill="#FFE6CC" opacity=".5"/><circle cx="64" cy="50" r="1" fill="#FFE6CC" opacity=".5"/><circle cx="56.6" cy="46" r=".8" fill="#FFE6CC" opacity=".5"/>
            </g>
            <path d="M65 24L65.5 34C66 40 77 46 77 58C77 68 73 71 73 78C73 85 76.5 88 76.5 96C76.5 101 75 104 74 106Q73 108 70 108H50Q47 108 46 106C45 104 43.5 101 43.5 96C43.5 88 47 85 47 78C47 71 43 68 43 58C43 46 54 40 54.5 34L55 24Z" fill="none" ${O}/>
            <path d="M47.6 78H72.4" stroke="#FFFFFF" stroke-width="1.6" stroke-linecap="round" opacity=".5"/>
            <rect x="52.6" y="19.6" width="14.8" height="6" rx="2.4" fill="#C6EADC" ${OW(2.2)}/>
            ${shine(48, 52, 2, 6.4, 18)}${shine(48.6, 94, 1.6, 5, -6)}<path d="M57 27V36" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".7"/></g>`,
          top: {svg: `<g transform="translate(60 108) scale(1.2 1.08) translate(-60 -108)">${LG("diner-fizz-c", [[0, "#FF6A6A"], [1, "#C8202E"]])}
            <path d="M51.4 19.6L52.6 15.4L54.4 17.4L56 15L57.8 17.4L60 15L62.2 17.4L64 15L65.6 17.4L67.4 15.4L68.6 19.6Z" fill="url(#diner-fizz-c)" ${OW(1.8)}/>
            <rect x="52" y="12.6" width="16" height="3.4" rx="1.4" fill="url(#diner-fizz-c)" ${OW(1.8)}/>
            <circle cx="70" cy="9" r="1.8" fill="#FFFFFF" ${OW(1.2)}/><circle cx="74.6" cy="4.6" r="1.2" fill="#FFFFFF" ${OW(1)}/><circle cx="48" cy="8" r="1.4" fill="#FFFFFF" ${OW(1)}/></g>`, pivot: [60, 16]}
        },
        eyes: {lx: 50.6, rx: 69.4, y: 56.4, r: 4.2, style: "sparkle", color: "#FFF4EA"},
        mouth: {x: 60, y: 65, w: 2.8, color: "#FFF4EA"},
        cheeks: {lx: 45, rx: 75, y: 62.6, w: 3.4, h: 2, color: "#FF8A7A"},
        anchors: {top: [60, 10, 0.75], neck: [60, 37, 0.7], chest: [60, 78, 0.55], back: [80, 68, 0.75], hands: [60, 82, 0.75]},
        lines: {
          tap: ["Pop! That's the sound of you getting things done.", "Ice cold and bubbling over with good ideas!", "Stay cool, cool cat. One sip, one step.", "I've got a whole bottle of pep for you!", "Shake me up and watch me fizz! Okay, maybe don't.", "Bubbles go up, and so do your grades!", "You're the bee's knees, daddy-o!", "Cap's off. Let's get to work!"],
          pet: ["Hehe! That tickles my bubbles!", "Ooh, careful, I'm all fizzy now!"],
          hello: ["You're back! Grab a straw and a stool.", "Hey hey! Fresh from the cooler!"],
          morning: ["Good morning! Let's get the bubbles going.", "Rise and shine! Today's gonna be swell."],
          night: ["Even soda goes flat sometime. Bedtime?", "Goodnight! Keep it cool till tomorrow."],
          focus: ["Shhh. Just the quiet fizz of focus.", "Staying chill. Focus on!"],
          done: ["What a session! I'm bubbling over!", "Done! Pop the cap, we're celebrating!"],
          task: ["Pop! Done!", "Checked off! Fizz!", "Another one! Bubbly!", "Yes! Ice cold!"],
          break: ["Break time! Have a sip of water.", "Cool down a minute, then back at it!"]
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


