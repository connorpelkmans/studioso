/* ===== module: 98-comp-reserve.js ===== */
/* Reserve companions: drawn in the plain set's rig and kept here, but in no set, so the app never shows them.
   COMP_RESERVE is read by nothing: scripts/theme-packs.js only takes COMP_DATA and COMP_EXTRA from the companion files,
   so none of this goes into bundle/app.js, a theme pack or the website.
   - Inky (plain-inky) was in the free set until Rubi (plain-rubi) took its place there (the same slot, so whoever had picked Inky now has Rubi).
   - The other nine were drawn as candidates for that place. Their lines are a starter set only: before one joins a set, give it the
     full set every companion has (tap 6, pet 2, hello 2, morning 1, night 1, focus 2, done 2, task 3, break 1).
   To bring one back, move its entry into a set in 98-comp-00.js (the plain set holds 6). */
var COMP_RESERVE = [];
(() => {
  const {INK, O, OW, LG, RG, puff, LINE} = COMP_KIT;
  const O2 = OW(2.2);
  const HL = (d, w = 3.4, op = 0.75) => `<path d="${d}" fill="none" stroke="#fff" stroke-width="${w}" stroke-linecap="round" opacity="${op}"/>`;
  const f = v => Math.round(v * 100) / 100;
  // A puffy five-point star: each tip is a rounded curve
  const star = (cx, cy, R, r, t = 0.28) => {
    const P = i => { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r : R; return [cx + rr * Math.cos(a), cy + rr * Math.sin(a)]; };
    const lerp = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
    let d = "";
    for (let i = 0; i < 10; i += 2) {
      const tip = P(i), prev = P(i + 9), next = P(i + 1), a = lerp(tip, prev, t), b = lerp(tip, next, t);
      d += `${i ? "L" : "M"}${f(a[0])} ${f(a[1])}Q${f(tip[0])} ${f(tip[1])} ${f(b[0])} ${f(b[1])}L${f(next[0])} ${f(next[1])}`;
    }
    return d + "Z";
  };

  COMP_RESERVE.push(
      {
        id: "plain-inky", name: "Inky", kind: "Ink Drop", pose: "stand", wearColor: "#F2A33A",
        bio: "A cheerful drop of ink who loves a fresh, clean page.",
        idle: ["sway", "sparkle", "finWiggle"], cheer: "spin",
        parts: {
          feet: `<ellipse cx="50" cy="109.5" rx="7.4" ry="4.2" fill="#3F5BC0" ${O}/><ellipse cx="70" cy="109.5" rx="7.4" ry="4.2" fill="#3F5BC0" ${O}/>`,
          body: `${LG("plain-inky-g", [[0, "#9AB5FA"], [0.55, "#7292EE"], [1, "#5271D6"]], 0.2, 0, 0.8, 1)}
            <path d="M60 25C67 40 89 57 89 80C89 98 77 108.5 60 108.5C43 108.5 31 98 31 80C31 57 53 40 60 25Z" fill="url(#plain-inky-g)" ${O}/>
            <path d="M40.5 74C40.5 63 46 54 52.5 47" fill="none" stroke="#fff" stroke-width="3.6" stroke-linecap="round" opacity=".75"/><circle cx="39.8" cy="81.5" r="2" fill="#fff" opacity=".7"/>
            <path d="M44 100Q60 106 76 100" fill="none" stroke="#4462C8" stroke-width="2.4" stroke-linecap="round" opacity=".6"/>`,
          armL: {svg: `<ellipse cx="30.5" cy="90" rx="5" ry="7" transform="rotate(28 30.5 90)" fill="#6485E6" ${O}/>`, pivot: [37, 87]},
          armR: {svg: `<ellipse cx="89.5" cy="90" rx="5" ry="7" transform="rotate(-28 89.5 90)" fill="#6485E6" ${O}/>`, pivot: [83, 87]}
        },
        eyes: {lx: 50, rx: 70, y: 77, r: 6, style: "round"},
        mouth: {x: 60, y: 90, w: 3.4},
        cheeks: {lx: 41, rx: 79, y: 88, w: 4.6, h: 2.9, color: "#FFA3C4"},
        anchors: {top: [60, 37.5, 0.8, 0], neck: [60, 99, 1.2, 0, 50, 51], chest: [73, 104.5, 0.59], back: [86, 78, 0.85], hands: [60, 100, 0.9]},
        lines: {
          tap: ["Fresh page, fresh start! Let's go!", "We're going to write something great today!", "You're on a roll and I love it!", "Neat notes, happy brain, happy me!", "Every word you write counts!", "Doodle break? I won't tell a soul!", "Ink it in! You've totally got this!"],
          pet: ["Careful, I might smudge with joy!", "Hehe, that tickles my inky drips!"],
          hello: ["You're here! Let's fill a whole page!", "Hello! I'm all inked up and ready!"],
          morning: ["Good morning! A clean page is waiting for you!", "Morning, writer! I'm so excited for today!"],
          night: ["Late ink? Let's save some for tomorrow.", "It's getting late. Rest soon, friend?"],
          focus: ["I'm taking notes right beside you. Go go!", "Heads down, pens ready! We've got this!"],
          done: ["What a page! You were amazing!", "Session done! So neat, so wonderful!"],
          task: ["Crossed off! YES!", "Done and dusted! Woohoo!", "Another one down! You're unstoppable!", "Gold star! Gold star for you!"],
          break: ["Shake out that writing hand! Wiggle wiggle!", "Break time! Go stretch and smile!"]
        }
      },
      {
        id: "plain-tick", name: "Tick", kind: "Alarm Clock", pose: "stand", wearColor: "#F2A33A", hatTop: true,
        bio: "A little alarm clock who keeps you on time and cheers when the timer rings.",
        idle: ["earTwitch", "bounce", "wave"], cheer: "hop",
        parts: {
          earL: {svg: `<g transform="rotate(-30 40 40)">${LG("plain-tick-b", [[0, "#FFE58A"], [1, "#F2B53A"]])}<path d="M28.5 45Q28.5 31 40 31Q51.5 31 51.5 45Z" fill="url(#plain-tick-b)" ${O}/><circle cx="40" cy="28.6" r="2.4" fill="#F2B53A" ${O2}/>${HL("M33.5 40Q34 35.5 38 34.5", 2.4, 0.85)}</g>`, pivot: [45, 47]},
          earR: {svg: `<g transform="rotate(30 80 40)"><path d="M68.5 45Q68.5 31 80 31Q91.5 31 91.5 45Z" fill="url(#plain-tick-b)" ${O}/><circle cx="80" cy="28.6" r="2.4" fill="#F2B53A" ${O2}/>${HL("M73.5 40Q74 35.5 78 34.5", 2.4, 0.85)}</g>`, pivot: [75, 47]},
          feet: `${LINE("M47.5 99L42 107", "#3E7FCC", 3.4)}${LINE("M72.5 99L78 107", "#3E7FCC", 3.4)}
            <ellipse cx="40.5" cy="109.5" rx="6.4" ry="3.6" fill="#3E7FCC" ${O}/><ellipse cx="79.5" cy="109.5" rx="6.4" ry="3.6" fill="#3E7FCC" ${O}/>`,
          body: `${RG("plain-tick-g", [[0, "#BFE3FF"], [0.6, "#6FB4F4"], [1, "#4A90DD"]], 0.36, 0.3, 0.8)}
            <circle cx="60" cy="72" r="31" fill="url(#plain-tick-g)" ${O}/>
            <circle cx="60" cy="73" r="23" fill="#FFFDF6" ${OW(2.4)}/>
            <path d="M60 53.5V57.5M79.5 73H75.5M60 92.5V88.5M40.5 73H44.5" stroke="#B7C6DC" stroke-width="2.4" stroke-linecap="round"/>
            <path d="M44 66Q47 58 54 55" fill="none" stroke="#E8EEF8" stroke-width="2.4" stroke-linecap="round"/>
            ${HL("M33.5 64Q35.5 52 45 45")}<circle cx="32.6" cy="71" r="1.9" fill="#fff" opacity=".7"/>
            <path d="M43 98.5Q60 107 77 98.5" fill="none" stroke="#3B80CF" stroke-width="2.4" stroke-linecap="round" opacity=".55"/>`,
          top: {svg: `${LINE("M60 41.5V35", "#F2B53A", 2.6)}<circle cx="60" cy="32.5" r="3.4" fill="#FFD35A" ${O2}/>`, pivot: [60, 41]},
          armL: {svg: `<ellipse cx="27" cy="82" rx="5" ry="7" transform="rotate(24 27 82)" fill="#5FA4EC" ${O}/>`, pivot: [33, 79]},
          armR: {svg: `<ellipse cx="93" cy="82" rx="5" ry="7" transform="rotate(-24 93 82)" fill="#5FA4EC" ${O}/>`, pivot: [87, 79]}
        },
        eyes: {lx: 51, rx: 69, y: 70.5, r: 4.8, style: "dot"},
        mouth: {x: 60, y: 79, w: 3},
        cheeks: {lx: 44.5, rx: 75.5, y: 78, w: 3.8, h: 2.4},
        anchors: {top: [60, 41, 0.85, 0], neck: [60, 98.5, 0.95, 0, 34], chest: [77, 92, 0.5], back: [90, 70, 0.85], hands: [60, 97, 0.85]},
        lines: {tap: ["Tick tock, you've got this!", "Right on time, as always.", "One focused block at a time.", "Hi! Want to set a timer together?"], task: ["Ding ding! Done!", "Finished right on time!"], done: ["Brrring! Session complete!"], break: ["Timer's off. Stretch it out!"]}
      },
      {
        id: "plain-atlas", name: "Atlas", kind: "Desk Globe", pose: "stand", wearColor: "#F2A33A",
        bio: "A curious little globe who wants to learn about everywhere.",
        idle: ["sway", "sparkle", "wave"], cheer: "spin",
        parts: {
          back: `${LINE("M60 28A34 34 0 0 1 60 96", "#F2B53A", 3.2)}<circle cx="60" cy="28" r="2.8" fill="#FFD35A" ${O2}/>`,
          feet: `${LG("plain-atlas-s", [[0, "#FFE08A"], [1, "#E5A238"]])}<rect x="56" y="88" width="8" height="13" rx="2" fill="#E9AA3E" ${O2}/>
            <path d="M41 109.5Q41 100 60 100Q79 100 79 109.5Z" fill="url(#plain-atlas-s)" ${O}/>${HL("M47 104Q52 102 57 102", 2.2, 0.8)}`,
          body: `${RG("plain-atlas-g", [[0, "#B5E2FF"], [0.6, "#62AEF0"], [1, "#3D82D6"]], 0.38, 0.32, 0.78)}
            <defs><clipPath id="plain-atlas-c"><circle cx="60" cy="62" r="27"/></clipPath></defs>
            <circle cx="60" cy="62" r="27" fill="url(#plain-atlas-g)"/>
            <g clip-path="url(#plain-atlas-c)" fill="#8AD08A" stroke="#4F9C57" stroke-width="1.8" stroke-linejoin="round">
              <path d="M63 36Q72 33 81 39Q87 45 83 52Q77 53 73 48Q66 47 63 36Z"/>
              <path d="M31 77Q38 73 45 77Q50 83 47 91L31 91Z"/>
            </g>
            <path d="M33.5 62Q60 69 86.5 62" fill="none" stroke="#fff" stroke-width="1.6" opacity=".22"/>
            <circle cx="60" cy="62" r="27" fill="none" ${O}/>
            ${HL("M38 52Q41 42 50 37.5")}<circle cx="37" cy="58.5" r="1.8" fill="#fff" opacity=".7"/>`,
          armL: {svg: `<ellipse cx="31" cy="76" rx="4.8" ry="6.8" transform="rotate(26 31 76)" fill="#5AA2EC" ${O}/>`, pivot: [37, 73]},
          armR: {svg: `<ellipse cx="89" cy="76" rx="4.8" ry="6.8" transform="rotate(-26 89 76)" fill="#5AA2EC" ${O}/>`, pivot: [83, 73]}
        },
        eyes: {lx: 50.5, rx: 69.5, y: 62, r: 5.6, style: "round"},
        mouth: {x: 60, y: 72, w: 3.2},
        cheeks: {lx: 42.5, rx: 77.5, y: 70.5, w: 4.2, h: 2.6},
        anchors: {top: [60, 35.5, 0.85, 0], neck: [60, 90, 0.8, 0, 22], chest: [71, 81, 0.45], back: [86, 58, 0.8], hands: [60, 88, 0.8]},
        lines: {tap: ["Hello from everywhere at once!", "So much world, so much to learn!", "Spin me and pick a subject!", "You're going places, I can tell."], task: ["Done! Around the world and back!", "Checked off! On to the next stop!"], done: ["What a journey of a session!"], break: ["Little trip to the kitchen? Go for it!"]}
      },
      {
        id: "plain-brew", name: "Brew", kind: "Cocoa Mug", pose: "sit", wearColor: "#F2A33A", hatTop: true,
        bio: "A warm mug of cocoa who's always there for the long study nights.",
        idle: ["topBob", "bounce", "sway"], cheer: "hop",
        parts: {
          back: `${LINE("M83 58Q99 56 99 73Q99 90 83 89", "#55BFC4", 6.4)}`,
          body: `${LG("plain-brew-g", [[0, "#A8EBE7"], [0.55, "#6FD0CF"], [1, "#46ADB4"]], 0, 0, 1, 0.4)}
            <path d="M34 47H86V96Q86 108 74 108H46Q34 108 34 96Z" fill="url(#plain-brew-g)" ${O}/>
            <ellipse cx="60" cy="47" rx="26" ry="6.6" fill="#D9F6F3" ${O}/>
            <ellipse cx="60" cy="48" rx="20.5" ry="4" fill="#9A5E3E"/>
            <rect x="63" y="44" width="6.4" height="4.6" rx="1.6" fill="#FFF7F2" ${OW(1.4)}/><rect x="51.5" y="45.2" width="5.4" height="4" rx="1.4" fill="#FFE3EC" ${OW(1.4)}/>
            <path d="M57 97.5C57 95 54 94 52.6 96C51 98 54 100.5 57 102.5C60 100.5 63 98 61.4 96C60 94 57 95 57 97.5Z" transform="translate(3 -1)" fill="#FF8FA8" ${OW(1.6)}/>
            ${HL("M40 60V86", 3.4, 0.6)}<circle cx="40" cy="92" r="1.8" fill="#fff" opacity=".6"/>
            <path d="M40 103Q60 108 80 103" fill="none" stroke="#3A9BA2" stroke-width="2.4" stroke-linecap="round" opacity=".55"/>`,
          top: {svg: `${LINE("M51 39Q46.5 33.5 51 28Q55 23 51 17", "#fff", 2.8)}${LINE("M69 39Q73.5 33.5 69 28Q65 23 69 17", "#fff", 2.8)}`, pivot: [60, 42]},
          armL: {svg: `<ellipse cx="29" cy="88" rx="5" ry="7" transform="rotate(24 29 88)" fill="#5EC4C8" ${O}/>`, pivot: [35, 85]},
          armR: {svg: `<ellipse cx="91" cy="94" rx="5" ry="7" transform="rotate(-24 91 94)" fill="#5EC4C8" ${O}/>`, pivot: [85, 91]}
        },
        eyes: {lx: 50, rx: 70, y: 70, r: 5.2, style: "dot"},
        mouth: {x: 60, y: 78.5, w: 3.3},
        cheeks: {lx: 42, rx: 78, y: 78, w: 4.6, h: 2.9},
        anchors: {top: [60, 41.5, 1, 0], neck: [60, 87, 1.1, 0, 52], chest: [74, 97, 0.55], back: [93, 66, 0.8], hands: [60, 99, 0.9]},
        lines: {tap: ["Warm hands, warm heart, big brain!", "Sip, breathe, keep going.", "Long night? I'm not going anywhere.", "Hi! Extra marshmallows today."], task: ["Done! That deserves a refill!", "Checked off! So cozy."], done: ["Session done! Time for a warm sip."], break: ["Break time! Grab something warm."]}
      },
      {
        id: "plain-memo", name: "Memo", kind: "Sticky Note", pose: "stand", wearColor: "#4F8FE0", hatTop: true,
        bio: "A peppy sticky note who never lets you forget the important stuff.",
        idle: ["topBob", "sway", "wave"], cheer: "spin",
        parts: {
          feet: `<ellipse cx="50" cy="110" rx="6.6" ry="3.8" fill="#EE9150" ${O}/><ellipse cx="70" cy="110" rx="6.6" ry="3.8" fill="#EE9150" ${O}/>`,
          body: `${LG("plain-memo-g", [[0, "#FFE0B8"], [0.55, "#FFC487"], [1, "#FFAA66"]], 0.1, 0, 0.9, 1)}
            <g transform="rotate(-3 60 76)">
            <path d="M34 45H86V96L76 107H34Z" fill="url(#plain-memo-g)"/>
            <rect x="34" y="45" width="52" height="8" fill="#FFB877" opacity=".55"/>
            <path d="M45 92H68M45 99H62" stroke="#E79A5E" stroke-width="2.2" stroke-linecap="round" opacity=".8"/>
            <path d="M34 45H86V96L76 107H34Z" fill="none" ${O}/>
            <path d="M86 96Q79 95.5 77.5 98Q75.5 101.5 76 107Z" fill="#FFE6CC" ${O2}/>
            ${HL("M39.5 60V84")}<circle cx="39.5" cy="90" r="1.8" fill="#fff" opacity=".7"/></g>`,
          top: {svg: `<rect x="49" y="38" width="22" height="10" rx="1.4" transform="rotate(-6 60 43)" fill="#9CCDF5" opacity=".92" ${O2}/><path d="M53 40.5L52.4 46.3M58 40L57.4 45.8M63 39.5L62.4 45.3M68 39L67.4 44.8" stroke="#fff" stroke-width="1.4" opacity=".7" transform="rotate(-6 60 43)"/>`, pivot: [60, 46]},
          armL: {svg: `<ellipse cx="29.5" cy="82" rx="5" ry="7" transform="rotate(24 29.5 82)" fill="#FFB57A" ${O}/>`, pivot: [36, 79]},
          armR: {svg: `<ellipse cx="90.5" cy="80" rx="5" ry="7" transform="rotate(-24 90.5 80)" fill="#FFB57A" ${O}/>`, pivot: [84, 77]}
        },
        eyes: {lx: 51, rx: 69, y: 68, r: 5.4, style: "round"},
        mouth: {x: 60, y: 77.5, w: 3.2},
        cheeks: {lx: 43, rx: 77, y: 76.5, w: 4.4, h: 2.7},
        anchors: {top: [60, 41, 0.9, 0], neck: [60, 86, 1.1, 0, 54], chest: [76, 95, 0.5], back: [86, 64, 0.85], hands: [60, 98, 0.85]},
        lines: {tap: ["Don't forget: you're doing great!", "Noted! And underlined twice.", "I'll remember it so you don't have to.", "Hi! What's on the list today?"], task: ["Done! Peel me off the list!", "Checked off! Stick with it!"], done: ["Session done! That's one for the board."], break: ["Reminder: take a break!"]}
      },
      {
        id: "plain-lumi", name: "Lumi", kind: "Lightbulb", pose: "stand", wearColor: "#4F8FE0", hatTop: true,
        bio: "A little lightbulb who glows a bit brighter every time something clicks.",
        idle: ["topBob", "sparkle", "wave"], cheer: "hop",
        parts: {
          feet: `<ellipse cx="51" cy="109.5" rx="6.4" ry="3.6" fill="#8D9BB4" ${O}/><ellipse cx="69" cy="109.5" rx="6.4" ry="3.6" fill="#8D9BB4" ${O}/>`,
          body: `${RG("plain-lumi-g", [[0, "#FFFEF4"], [0.55, "#FFF0B5"], [1, "#FFD46E"]], 0.45, 0.38, 0.7)}${LG("plain-lumi-m", [[0, "#E2E8F1"], [1, "#9DABC2"]], 0, 0, 1, 0)}
            <path d="M60 27C78 27 90 41 90 57C90 70 81 76 75 84V89H45V84C39 76 30 70 30 57C30 41 42 27 60 27Z" fill="url(#plain-lumi-g)" ${O}/>
            <path d="M54 88V79M66 88V79" stroke="#C9A35A" stroke-width="2" stroke-linecap="round"/><path d="M53.5 79.5q3.2 -4.4 6.5 0q3.3 4.4 6.5 0" fill="none" stroke="#F2A33A" stroke-width="2.4" stroke-linecap="round"/>
            <path d="M45 88H75V98Q75 102 71 102H49Q45 102 45 98Z" fill="url(#plain-lumi-m)" ${O}/>
            <path d="M45.5 92.5H74.5M45.5 97H74.5" stroke="${INK}" stroke-width="1.8"/>
            <path d="M54 102H66L63 106.5H57Z" fill="#5A6478" ${O2}/>
            ${HL("M37 54Q38 41 49 34")}<circle cx="36.6" cy="61" r="1.9" fill="#fff" opacity=".8"/>`,
          top: {svg: `${LINE("M60 20V13", "#FFD35A", 2.8)}${LINE("M42 25L37.5 20", "#FFD35A", 2.8)}${LINE("M78 25L82.5 20", "#FFD35A", 2.8)}`, pivot: [60, 27]},
          armL: {svg: `<ellipse cx="29" cy="74" rx="5" ry="7" transform="rotate(26 29 74)" fill="#FFE29A" ${O}/>`, pivot: [35, 71]},
          armR: {svg: `<ellipse cx="91" cy="74" rx="5" ry="7" transform="rotate(-26 91 74)" fill="#FFE29A" ${O}/>`, pivot: [85, 71]}
        },
        eyes: {lx: 50, rx: 70, y: 56, r: 5.4, style: "round"},
        mouth: {x: 60, y: 65.5, w: 3.2},
        cheeks: {lx: 41.5, rx: 78.5, y: 64.5, w: 4.4, h: 2.7},
        anchors: {top: [60, 28, 0.9, 0], neck: [60, 88.5, 0.85, 0, 30], chest: [72, 95, 0.4], back: [88, 56, 0.8], hands: [60, 93, 0.8]},
        lines: {tap: ["Ooh, I feel an idea coming!", "Ding! It's starting to click.", "Bright mind, bright day!", "Hi! Let's light up some notes."], task: ["Done! Lights on, job done!", "Click! Another one finished."], done: ["What a bright session!"], break: ["Dimming down for a quick break."]}
      },
      {
        id: "plain-goldie", name: "Goldie", kind: "Gold Star", pose: "stand", wearColor: "#4F8FE0", hatTop: true,
        bio: "A shiny gold star sticker who thinks every bit of effort deserves one.",
        idle: ["sparkle", "bounce", "wave"], cheer: "spin",
        parts: {
          body: `${RG("plain-goldie-g", [[0, "#FFF5B8"], [0.6, "#FFD65A"], [1, "#F2A93A"]], 0.42, 0.36, 0.72)}
            <path d="${star(60, 71, 41, 22)}" fill="url(#plain-goldie-g)" ${O}/>
            <path d="${star(60, 72.5, 31, 17, 0.32)}" fill="none" stroke="#FFE88E" stroke-width="2.2" stroke-linejoin="round" opacity=".9"/>
            ${HL("M51.5 53Q55 46 58 40.5", 3, 0.85)}<circle cx="31" cy="60" r="1.8" fill="#fff" opacity=".85"/>
            <path d="M42 101Q49 96 56 93M64 93Q71 96 78 101" fill="none" stroke="#D98E28" stroke-width="2" stroke-linecap="round" opacity=".45"/>`,
          top: {svg: `<path d="M88 24Q89 31 95 32Q89 33 88 40Q87 33 81 32Q87 31 88 24Z" fill="#FFF3A8" ${OW(1.8)}/><circle cx="97" cy="42" r="1.8" fill="#FFE07A" ${OW(1.4)}/>`, pivot: [88, 32]},
          armL: {svg: `<ellipse cx="33" cy="84" rx="4.4" ry="6" transform="rotate(32 33 84)" fill="#FFC84A" ${O}/>`, pivot: [39, 81]},
          armR: {svg: `<ellipse cx="87" cy="84" rx="4.4" ry="6" transform="rotate(-32 87 84)" fill="#FFC84A" ${O}/>`, pivot: [81, 81]}
        },
        eyes: {lx: 51.5, rx: 68.5, y: 70, r: 4.8, style: "dot"},
        mouth: {x: 60, y: 78, w: 3},
        cheeks: {lx: 45, rx: 75, y: 77.5, w: 3.8, h: 2.4},
        anchors: {top: [60, 36, 0.75, 0], neck: [60, 87, 0.85, 0, 34], chest: [71, 90, 0.4], back: [92, 60, 0.8], hands: [60, 92, 0.8]},
        lines: {tap: ["You get a star just for showing up!", "Shiny work today!", "Effort counts. I'm counting!", "Hi! Ready to earn some sparkle?"], task: ["Gold star! Gold star!", "Done! That's sticker-worthy."], done: ["Session done! Five stars!"], break: ["Even stars need a rest. Break time!"]}
      },
      {
        id: "plain-crisp", name: "Crisp", kind: "Apple", pose: "sit", wearColor: "#4F8FE0", hatTop: true,
        bio: "A crunchy little apple who brings a snack and a smile to every class.",
        idle: ["topBob", "bounce", "wave"], cheer: "hop",
        parts: {
          body: `${RG("plain-crisp-g", [[0, "#FFAAA4"], [0.55, "#F2605E"], [1, "#D2404A"]], 0.38, 0.34, 0.78)}
            <path d="M60 45C66 38 79 37 87 44C95 52 95 70 90 84C85 98 77 108 66 106.5C63 106 62 105 60 105C58 105 57 106 54 106.5C43 108 35 98 30 84C25 70 25 52 33 44C41 37 54 38 60 45Z" fill="url(#plain-crisp-g)" ${O}/>
            <path d="M54 48Q60 52 66 48" fill="none" stroke="#B93440" stroke-width="2.2" stroke-linecap="round" opacity=".55"/>
            ${HL("M36 64Q36 52 44 46.5")}<circle cx="36" cy="71" r="1.9" fill="#fff" opacity=".75"/>
            <path d="M42 100Q60 108 78 100" fill="none" stroke="#B93440" stroke-width="2.4" stroke-linecap="round" opacity=".5"/>`,
          top: {svg: `${LINE("M60 46Q59.5 38 63 31", "#8A5A3B", 3)}
            <path d="M63 37C68 28 79 27 84 32C79 40 70 41 63 37Z" fill="#8AD08A" ${O2}/><path d="M65.5 36.5Q73 33 80.5 32" fill="none" stroke="#5DAA62" stroke-width="1.6" stroke-linecap="round"/>`, pivot: [60, 46]},
          armL: {svg: `<ellipse cx="26" cy="84" rx="5" ry="7" transform="rotate(24 26 84)" fill="#EE6262" ${O}/>`, pivot: [32, 81]},
          armR: {svg: `<ellipse cx="94" cy="84" rx="5" ry="7" transform="rotate(-24 94 84)" fill="#EE6262" ${O}/>`, pivot: [88, 81]}
        },
        eyes: {lx: 49, rx: 71, y: 71, r: 5.2, style: "dot"},
        mouth: {x: 60, y: 79.5, w: 3.3},
        cheeks: {lx: 40.5, rx: 79.5, y: 79, w: 4.6, h: 2.9, color: "#FFC0CB"},
        anchors: {top: [60, 44, 0.95, 0], neck: [60, 95, 1, 0, 54], chest: [77, 93, 0.5], back: [91, 66, 0.85], hands: [60, 100, 0.9]},
        lines: {tap: ["An apple a day keeps the cramming away!", "Snack, sip, then let's go!", "You're the apple of my eye, scholar.", "Hi! Fresh and ready for class."], task: ["Done! Crunch!", "Checked off! Juicy work."], done: ["Session done! Snack time, you earned it."], break: ["Break! Grab something crunchy."]}
      },
      {
        id: "plain-nimbus", name: "Nimbus", kind: "Daydream Cloud", pose: "float", wearColor: "#F2A33A", hatTop: true,
        bio: "A soft little cloud who helps you get your head out of it and back to work.",
        idle: ["bounce", "sway", "wave"], cheer: "spin",
        parts: {
          back: `<g><path d="M86 30V25M98.5 35.5L102 32M103 47.5H108M73.5 35.5L70 32" stroke="${INK}" stroke-width="5" stroke-linecap="round"/><path d="M86 30V25M98.5 35.5L102 32M103 47.5H108M73.5 35.5L70 32" stroke="#FFD35A" stroke-width="2.6" stroke-linecap="round"/>
            <circle cx="86" cy="47" r="12" fill="#FFD35A" ${O}/>${HL("M79 44Q80 39 84 38", 2.4, 0.85)}</g>`,
          feet: `<path d="M48 104Q51 108.5 51 110.5A3 3 0 0 1 45 110.5Q45 108.5 48 104Z" fill="#8CC4F6" ${OW(2)}/><path d="M70 107Q73 111.5 73 113.5A3 3 0 0 1 67 113.5Q67 111.5 70 107Z" fill="#8CC4F6" ${OW(2)}/>`,
          body: `${RG("plain-nimbus-g", [[0, "#FFFFFF"], [0.6, "#EEF5FF"], [1, "#C8DCF6"]], 0.42, 0.34, 0.75)}
            <path d="${puff(60, 74, 26, 9, 1.18)}" fill="url(#plain-nimbus-g)" ${O}/>
            ${HL("M41 66Q43 57 50 53", 3.2, 1)}`,
          armL: {svg: `<ellipse cx="25" cy="82" rx="5.4" ry="7" transform="rotate(24 25 82)" fill="#E3EEFC" ${O}/>`, pivot: [31, 79]},
          armR: {svg: `<ellipse cx="95" cy="82" rx="5.4" ry="7" transform="rotate(-24 95 82)" fill="#E3EEFC" ${O}/>`, pivot: [89, 79]}
        },
        eyes: {lx: 50, rx: 70, y: 74, r: 5, style: "dot"},
        mouth: {x: 60, y: 82.5, w: 3.2},
        cheeks: {lx: 41.5, rx: 78.5, y: 82, w: 4.6, h: 2.9},
        anchors: {top: [60, 44, 0.95, 0], neck: [60, 98, 0.95, 0, 46], chest: [77, 93, 0.5], back: [92, 72, 0.85], hands: [60, 98, 0.85]},
        lines: {tap: ["Daydreaming? Me too. Back to it!", "Clear skies ahead, I promise.", "Every storm passes. Keep going.", "Hi! Floating by to cheer you on."], task: ["Done! Sunshine for you!", "Checked off! Clear skies!"], done: ["Session done! Head in the clouds, you earned it."], break: ["Float away for a bit. Break time!"]}
      },
      {
        id: "plain-fizz", name: "Fizz", kind: "Science Flask", pose: "sit", wearColor: "#F2A33A", hatTop: true,
        bio: "A bubbly little flask who loves an experiment, even when it goes fizz.",
        idle: ["topBob", "sway", "wave"], cheer: "hop",
        parts: {
          body: `${LG("plain-fizz-l", [[0, "#9DF0C8"], [1, "#3FC08C"]])}
            <defs><clipPath id="plain-fizz-c"><path d="M52 34H68V56C80 59 87 69 87 81C87 96 75 107 60 107C45 107 33 96 33 81C33 69 40 59 52 56Z"/></clipPath></defs>
            <path d="M52 34H68V56C80 59 87 69 87 81C87 96 75 107 60 107C45 107 33 96 33 81C33 69 40 59 52 56Z" fill="#EAF7FD"/>
            <g clip-path="url(#plain-fizz-c)"><path d="M28 87Q36 82 44 87T60 87T76 87T92 87V112H28Z" fill="url(#plain-fizz-l)"/>
              <path d="M28 87Q36 82 44 87T60 87T76 87T92 87" fill="none" stroke="#2E9E70" stroke-width="2"/>
              <circle cx="47" cy="96" r="2.6" fill="#fff" opacity=".7"/><circle cx="70" cy="99" r="3.2" fill="#fff" opacity=".6"/><circle cx="58" cy="101.5" r="1.8" fill="#fff" opacity=".7"/></g>
            <path d="M52 34H68V56C80 59 87 69 87 81C87 96 75 107 60 107C45 107 33 96 33 81C33 69 40 59 52 56Z" fill="none" ${O}/>
            <rect x="48.5" y="30" width="23" height="6.4" rx="3" fill="#DDF0FA" ${O2}/>
            ${HL("M39.5 76Q40 66 47 61.5")}${HL("M55.5 40V52", 2.6, 0.8)}`,
          top: {svg: `<circle cx="56" cy="24" r="3.2" fill="#C2F5DD" ${OW(1.8)}/><circle cx="64.5" cy="17" r="2.4" fill="#C2F5DD" ${OW(1.6)}/><circle cx="58" cy="10" r="1.7" fill="#C2F5DD" ${OW(1.4)}/>`, pivot: [60, 30]},
          armL: {svg: `<ellipse cx="29" cy="86" rx="5" ry="7" transform="rotate(24 29 86)" fill="#CDEBF8" ${O}/>`, pivot: [35, 83]},
          armR: {svg: `<ellipse cx="91" cy="86" rx="5" ry="7" transform="rotate(-24 91 86)" fill="#CDEBF8" ${O}/>`, pivot: [85, 83]}
        },
        eyes: {lx: 50, rx: 70, y: 72, r: 5.2, style: "round"},
        mouth: {x: 60, y: 80, w: 3},
        cheeks: {lx: 42, rx: 78, y: 79.5, w: 4.4, h: 2.7},
        anchors: {top: [60, 30, 0.75, 0], neck: [60, 91, 1, 0, 50], chest: [76, 95, 0.5], back: [87, 76, 0.8], hands: [60, 99, 0.85]},
        lines: {tap: ["Hypothesis: you're going to crush this.", "Mix, test, try again!", "Bubbling with ideas today!", "Hi! What are we testing?"], task: ["Done! Experiment successful!", "Fizz fizz! Checked off!"], done: ["Session done! Results: amazing."], break: ["Let it settle. Break time!"]}
      }
  );
})();
