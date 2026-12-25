/* Study Companions, Model Railway */
(() => {
  const {O, OW, LG, RG, puff, LINE} = COMP_KIT;
  const f1 = v => Math.round(v * 10) / 10;
  const each = (n, f) => Array.from({length: n}, (_, i) => f(i)).join("");
  // one tier of the bottle brush tree, full enough to carry a face: a rounded cone with a fringe of soft bristles, no two quite the same
  const tier = (y, w, h, n, id) => { const X = i => f1(60 + w - 2 * w * i / n + (i % n ? [0, .9, -.7, .5, -1][i % 5] : 0)), Y = i => { const u = 1 - 2 * i / n; return f1(y + 6 * (1 - u * u)); }; let d = `M60 ${y - h}C${f1(60 + w * .5)} ${f1(y - h * .93)} ${f1(60 + w * .93)} ${f1(y - h * .5)} ${f1(60 + w)} ${y}`;
    for (let i = 0; i < n; i++) d += `Q${f1((+X(i) + +X(i + 1)) / 2 + (i < n / 2 ? .8 : -.8))} ${f1((+Y(i) + +Y(i + 1)) / 2 + 6 + [1.4, 0, .8, -.6][i % 4])} ${X(i + 1)} ${Y(i + 1)}`; return `<path d="${d}C${f1(60 - w * .93)} ${f1(y - h * .5)} ${f1(60 - w * .5)} ${f1(y - h * .93)} 60 ${y - h}Z" fill="url(#${id})" ${O}/>`; };
  // the front wheels, seen from the front: the tyre and its flange, sitting on the end of a rail
  const wheel = (x, s) => `<g transform="translate(${x} 0) scale(${s} 1)"><path d="M-10 92H3V106H-10Z" fill="#D5DDEA" ${OW(2.4)}/><path d="M-6.4 94V104" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/><path d="M3 92H8V108.4H3Z" fill="#8E9AB4" ${OW(2.4)}/></g>`;

  COMP_DATA.push({
    theme: "railway",
    companions: [
      {
        id: "railway-chuffy", name: "Chuffy", kind: "Toy Steam Engine", pose: "stand", wearColor: "#D8463A", hatTop: true,
        bio: "The green engine that runs the attic railway. Both lamps are polished every morning, and he likes the tunnel best.",
        idle: ["topBob", "bounce", "sway"], cheer: "bounce",
        parts: {
          feet: `<ellipse cx="60" cy="112.6" rx="45" ry="2.8" fill="#2B2233" opacity=".14"/><path d="M14 108.6H106V113H14Z" fill="#A06A40" ${OW(2.2)}/><path d="M52 110.8H67M88 110.4H98" stroke="#D0986A" stroke-width="1.3" stroke-linecap="round"/><path d="M25 106H39V110H25ZM81 106H95V110H81Z" fill="#AEB8CC" ${OW(2)}/>${wheel(37, 1)}${wheel(83, -1)}`,
          body: `${LG("railway-chuffy-c", [[0, "#2A8F68"], [1, "#125A40"]])}${LG("railway-chuffy-r", [[0, "#EC5C49"], [1, "#B52F2C"]])}${RG("railway-chuffy-d", [[0, "#9BE8C4"], [0.55, "#4FC296"], [1, "#2B9A70"]], 0.4, 0.32, 0.78)}
            <path d="M23 86V38Q60 24 97 38V86Z" fill="url(#railway-chuffy-c)" ${O}/>
            <path d="M16.6 40.4Q15 35.6 19.6 33.6Q60 15.4 100.4 33.6Q105 35.6 103.4 40.4Q60 24.6 16.6 40.4Z" fill="#D8463A" ${O}/><path d="M22.4 35.6Q30 32 37 30" fill="none" stroke="#FFB3A4" stroke-width="2" stroke-linecap="round"/>
            <circle cx="60" cy="56" r="32" fill="#1B7352" ${O}/>${each(16, i => { const a = i / 16 * Math.PI * 2 + .2; return `<circle cx="${f1(60 + Math.cos(a) * 28.9)}" cy="${f1(56 + Math.sin(a) * 28.9)}" r="1" fill="#8FD9B8"/>`; })}
            <circle cx="60" cy="56" r="26.4" fill="url(#railway-chuffy-d)" stroke="#2B2233" stroke-width="4.6"/><circle cx="60" cy="56" r="26.4" fill="none" stroke="#F0B73C" stroke-width="2.2"/><path d="M36.4 45.6Q39.8 37 48 32.8" fill="none" stroke="#fff" stroke-width="2.8" stroke-linecap="round" opacity=".75"/>
            ${[-38, 38, 142, 218].map(a => `<g transform="rotate(${a} 60 56)"><path d="M82 54H89V58H82Q80 56 82 54Z" fill="#F0B73C" ${OW(1.6)}/></g>`).join("")}
            ${[0, 1].map(k => `<g${k ? ' transform="translate(120 0) scale(-1 1)"' : ""}><path d="M23.4 71.6Q26 66 28.6 71.6" fill="none" stroke="#2B2233" stroke-width="2"/><path d="M20.6 86V75.4Q20.6 71.4 26 71.4T31.4 75.4V86Z" fill="#F0B73C" ${OW(2.4)}/><circle cx="26" cy="79" r="3.4" fill="#FFF6D0" ${OW(1.6)}/></g>`).join("")}
            <path d="M13 84.6H107Q109 84.6 109 86.6V96.4Q109 98.4 107 98.4H13Q11 98.4 11 96.4V86.6Q11 84.6 13 84.6Z" fill="url(#railway-chuffy-r)" ${O}/><path d="M36 87.8H84" stroke="#FFB3A4" stroke-width="1.7" stroke-linecap="round" opacity=".85"/>
            ${[22.6, 97.4].map(x => `<circle cx="${x}" cy="91.6" r="8" fill="#AEB8CC" ${OW(2.6)}/><circle cx="${x}" cy="91.6" r="4.6" fill="#E8EDF6"/><path d="M${f1(x - 2.6)} 90.2Q${f1(x - 1.6)} 88.4 ${f1(x + .4)} 88.4" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round"/>`).join("")}
            <ellipse cx="60" cy="102.2" rx="3.6" ry="4.6" fill="none" stroke="#2B2233" stroke-width="5.4"/><ellipse cx="60" cy="102.2" rx="3.6" ry="4.6" fill="none" stroke="#C9D2E2" stroke-width="2"/><path d="M55.4 95.6H64.6V99.4H55.4Z" fill="#AEB8CC" ${OW(1.8)}/>`,
          top: {svg: `<path d="M51 27L52.8 18H67.2L69 27Q60 24 51 27Z" fill="#3F4A68" ${O}/><path d="M56.4 23.6L57 20" stroke="#8A97BC" stroke-width="2" stroke-linecap="round"/><rect x="49" y="12.6" width="22" height="6.4" rx="2.8" fill="#D98A4E" ${OW(2.6)}/><path d="M53 15H61.4" stroke="#FFD0A4" stroke-width="1.5" stroke-linecap="round"/>
            <g transform="translate(60 6.2) scale(.84) translate(-60 -4)"><path d="M52.6 8.8Q47.6 8.6 48.2 4.4Q49.4 .6 53.4 1.6Q55.4 -2.6 60 -2.4Q64.6 -2.6 66.6 1.6Q70.6 .6 71.8 4.4Q72.4 8.6 67.4 8.8Q63.6 10.6 60 9.2Q56.4 10.6 52.6 8.8Z" fill="#FFFFFF" ${OW(2.4)}/><path d="M54.4 5.4Q57 7 59.6 5.2" fill="none" stroke="#CFDAE6" stroke-width="1.6" stroke-linecap="round"/></g>`, pivot: [60, 26]},
          face: `<circle cx="60" cy="59.6" r="2.7" fill="#F0B73C" ${OW(1.7)}/><circle cx="59.2" cy="58.8" r=".8" fill="#FFF3C0"/>`
        },
        eyes: {lx: 47.6, rx: 72.4, y: 53, r: 5.8, style: "sparkle", color: "#2B2233"},
        mouth: {x: 60, y: 67, w: 3.8, color: "#2B2233"},
        cheeks: {lx: 41.6, rx: 78.4, y: 63, w: 4.4, h: 2.8, color: "#FF9C8C"},
        anchors: {top: [60, 27, 1, 0], neck: [60, 80, 0.9, 0, 44, 44], cape: [60, 63, 1.3, 68, 116], chest: [74, 91.4, 0.44], back: [98, 58, 0.85], hands: [60, 90, 0.9]},
        lines: {
          tap: ["Choo choo! Hop on!", "Full steam ahead, whenever you're ready!", "Next stop: one finished page!", "Uphill is slow. That's how hills work!", "I'm up to pressure. Are you?", "One turn of the wheels at a time!", "Got your ticket? Climb in!", "I run on water, coal and your homework!"],
          pet: ["Hehe! You made my whistle go toot!", "Ooh, a polish! Do the brass too!"],
          hello: ["Choo choo! You're right on time!", "All aboard! I saved you the window seat!"],
          morning: ["Good morning! The kettle's on. Let's roll!", "First train of the day, and it's ours!"],
          night: ["Back to the roundhouse soon. You did plenty.", "Lamp out, wheels still. Sleep well."],
          focus: ["The line's clear. Let's go!", "Signal's green. I'll keep it steady."],
          done: ["We've arrived! What a ride!", "End of the line! Everybody off!"],
          task: ["Toot toot! Another station done!", "Chugged right through that one!", "Ticket punched! Well done!", "Straight over the viaduct!"],
          break: ["Water stop! Fill up your tank too!", "Let off a little steam. Stretch time!"]
        }
      },
      {
        id: "railway-porter", name: "Porter", kind: "Station Mouse", pose: "sit", wearColor: "#2F6FB8", hatTop: true,
        bio: "Lives behind the station clock and walks the platform every night with a lantern, checking for crumbs.",
        idle: ["earTwitch", "tailSwish", "wave"], cheer: "hop",
        parts: {
          tail: {svg: `${LINE("M84 104C100 108 108 98 102 88C98 81 106 74 112 78", "#F2A9B4", 3.4)}`, pivot: [84, 104]},
          feet: `<ellipse cx="45" cy="108" rx="11" ry="5.4" fill="#F7B9C0" ${O}/><ellipse cx="75" cy="108" rx="11" ry="5.4" fill="#F7B9C0" ${O}/>`,
          armL: {svg: `<path d="M36 91Q28 91 24.4 95.4Q24 101 30 100.6Q37 100 41 96Z" fill="#CDB6A2" ${O}/>
            <path d="M18.4 99.4Q18.4 95 23.4 95T28.4 99.4" fill="none" stroke="#2B2233" stroke-width="2.2"/><path d="M16.4 101H30.4L29 98H17.8Z" fill="#D8463A" ${OW(1.8)}/><rect x="17.8" y="101" width="11.2" height="8.4" rx="1.4" fill="#FFE48A" ${OW(1.8)}/><path d="M23.4 102.6Q26 105.4 24.8 107.4Q23.4 108.6 22 107.4Q20.8 105.4 23.4 102.6Z" fill="#FF9A3C"/><path d="M16.2 109.4H30.6V112H16.2Z" fill="#D8463A" ${OW(1.8)}/>`, pivot: [39, 93]},
          armR: {svg: `<path d="M84 91Q93 92 95 99.4Q94.4 104.6 88.6 103.6Q82 101.6 79 96Z" fill="#CDB6A2" ${O}/>`, pivot: [81, 93]},
          body: `${LG("railway-porter-b", [[0, "#D9C6B4"], [1, "#B79C88"]])}
            <path d="M60 66C80 66 88.6 82 88.6 96C88.6 107 79 110.5 60 110.5C41 110.5 31.4 107 31.4 96C31.4 82 40 66 60 66Z" fill="url(#railway-porter-b)" ${O}/><path d="M60 78C71 78 77.6 88 77.6 97C77.6 105 71 108.6 60 108.6S42.4 105 42.4 97C42.4 88 49 78 60 78Z" fill="#FFF3E4"/><path d="M52 104.6Q53.6 101.6 56 104M64.6 100.4Q66.4 97.8 68.4 100.2" fill="none" stroke="#DCC6B0" stroke-width="1.7" stroke-linecap="round"/>`,
          earL: {svg: `<circle cx="33" cy="28" r="14.6" fill="#CDB6A2" ${O}/><circle cx="34" cy="29" r="9" fill="#F9BFC6"/><path d="M27 26Q29 21.6 33.6 21" fill="none" stroke="#FFE3E6" stroke-width="2" stroke-linecap="round"/>`, pivot: [40, 37]},
          earR: {svg: `<path d="M87 13.4A14.6 14.6 0 1 0 100.8 32.8L96.4 29.6L100.8 24A14.6 14.6 0 0 0 87 13.4Z" fill="#CDB6A2" ${O}/><circle cx="85.4" cy="29" r="8.6" fill="#F9BFC6"/><path d="M80 26Q82 21.6 86 21" fill="none" stroke="#FFE3E6" stroke-width="2" stroke-linecap="round"/>`, pivot: [80, 37]},
          head: `${RG("railway-porter-h", [[0, "#EFE0D0"], [0.65, "#D9C4B0"], [1, "#BDA28C"]], 0.42, 0.34, 0.8)}
            <path d="M60 27C80 27 91 38.6 91 51C91 65 78 73.6 60 73.6C42 73.6 29 65 29 51C29 38.6 40 27 60 27Z" fill="url(#railway-porter-h)" ${O}/>
            <path d="M60 52C70 52 76 58 75 63.6C73 70 67 72.2 60 72.2C53 72.2 47 70 45 63.6C44 58 50 52 60 52Z" fill="#FFF7EC"/>
            <path d="M31 60L22 58M31.6 64L23 65.6M89 60L98 58M88.4 64L97 65.6" stroke="#2B2233" stroke-width="1.7" stroke-linecap="round" opacity=".75"/>`,
          top: {svg: `<g transform="translate(0 -5)"><path d="M41 37Q38 23 60 21.6Q82 23 79 37Q60 31 41 37Z" fill="#2F5FA8" ${O}/><path d="M45 28.6Q50 25 57 24.6" fill="none" stroke="#9CC0F0" stroke-width="2.4" stroke-linecap="round"/><path d="M40.6 36.4Q60 29.4 79.4 36.4L79 41.4Q60 34.6 41 41.4Z" fill="#D8463A" ${OW(2.4)}/><path d="M44 41.4Q60 35.4 76 41.4Q74 46 60 45Q46 46 44 41.4Z" fill="#2B2F45" ${OW(2.4)}/><path d="M50 42Q60 39.6 68 41.4" fill="none" stroke="#8A97BC" stroke-width="1.6" stroke-linecap="round"/><circle cx="60" cy="32.4" r="3.6" fill="#F0B73C" ${OW(1.6)}/></g>`, pivot: [60, 33]},
          face: `<path d="M56.6 57.6Q60 55.8 63.4 57.6Q63 61.2 60 61.6Q57 61.2 56.6 57.6Z" fill="#EE7F92" ${OW(1.4)}/>`
        },
        eyes: {lx: 47, rx: 73, y: 50, r: 5, style: "sparkle", color: "#2B2233"},
        mouth: {x: 60, y: 64.2, w: 3, color: "#2B2233", style: "cat"},
        cheeks: {lx: 38.6, rx: 81.4, y: 59, w: 4.6, h: 2.8, color: "#FF9AA6"},
        anchors: {top: [60, 28.5, 1, 0], neck: [60, 81, 0.95, 0, 50, 74], chest: [73, 92.5, 0.52], back: [86, 84, 0.8], hands: [60, 98, 0.86]},
        lines: {
          tap: ["Watch your step!", "Your train of thought is right on time!", "I've checked the schedule. We have a while!", "Bags? Books? Sandwich? Good.", "I rang the little bell just for you!", "Platform two is only for cheese.", "The 4:15 is late. You aren't!", "I'm keeping your seat warm!"],
          pet: ["Squeak! Behind the ears, please!", "Hehe! That was a whisker!"],
          hello: ["There you are! Platform one's ready!", "Squeak! You made the connection!"],
          morning: ["Good morning! I've swept the platform!", "First bell's gone. Shall we begin?"],
          night: ["I'll see to the lamps. You get some rest.", "Last train's home. Sleep tight!"],
          focus: ["Quiet on the platform, please.", "Lantern up! I'll light the way."],
          done: ["Right on schedule! Bravo!", "Ding ding! Journey complete!"],
          task: ["Ticket stamped! Next, please!", "Squeak! That's another one!", "Signed for and delivered!", "Oh, well done!"],
          break: ["Snack cart! Crumbs for me, please!", "Ten minutes on the bench? Perfect."]
        }
      },
      {
        id: "railway-bristle", name: "Bristle", kind: "Bottle Brush Tree", pose: "stand", wearColor: "#D8463A",
        bio: "Bought in a bag of ten, and the only one that waves. A robin has moved in on the left.",
        idle: ["sway", "bounce", "wave"], cheer: "spin",
        parts: {
          feet: `<path d="M34 78Q24 77 15 72" fill="none" stroke="#2B2233" stroke-width="9" stroke-linecap="round"/><path d="M34 78Q24 77 15 72" fill="none" stroke="#3FA96C" stroke-width="4.4" stroke-linecap="round"/>
            <g transform="translate(-36.4 51) scale(.86)"><path d="M51 15.4L44 14.6L45.4 19L51 18.8Z" fill="#8A6248" ${OW(2)}/><path d="M57 22.6V25.4M61.6 22.6V25.4" stroke="#2B2233" stroke-width="1.6" stroke-linecap="round"/><path d="M60 6.4C67 6.4 70.4 11 70 16C69.4 21 65 23.4 59.6 23.4C53 23.4 48.8 20 49.2 15.4C49.8 10 54 6.4 60 6.4Z" fill="#A87A5A" ${OW(2.4)}/><path d="M69.4 13.4C70.4 19 66.4 22.4 61.4 22.4C57.6 21 57 15.6 60.4 13C63.4 10.6 67.4 10.8 69.4 13.4Z" fill="#F2684A"/><path d="M52 14.4Q54.6 20 60 19" fill="none" stroke="#7A5238" stroke-width="2.2" stroke-linecap="round"/><path d="M69.6 12.4L75 14.4L69.8 16.6Z" fill="#F0B73C" ${OW(1.6)}/><circle cx="65.4" cy="11.6" r="1.6" fill="#2B2233"/></g>${LG("railway-bristle-w", [[0, "#D79A5E"], [1, "#9A6032"]])}<path d="M36 104H84V107Q84 112 60 112T36 107Z" fill="url(#railway-bristle-w)" ${O}/><ellipse cx="60" cy="104" rx="24" ry="4.6" fill="#EFC08A" ${O}/><path d="M47 104.6Q60 107.4 73 104.4" fill="none" stroke="#B87A42" stroke-width="1.3" stroke-linecap="round"/><rect x="55.4" y="94" width="9.2" height="10" rx="2" fill="#A9693A" ${OW(2.4)}/>`,
          armR: {svg: `<path d="M86 78Q97 79 104 87" fill="none" stroke="#2B2233" stroke-width="9" stroke-linecap="round"/><path d="M86 78Q97 79 104 87" fill="none" stroke="#3FA96C" stroke-width="4.4" stroke-linecap="round"/><path d="M103 82.4Q108.4 83 108.6 87.6Q107.6 92 103 91.4Q99 90 100 85.6Q101 82.6 103 82.4Z" fill="#FFFFFF" ${OW(2.2)}/>`, pivot: [86, 78]},
          body: `${LG("railway-bristle-b", [[0, "#8EDDA0"], [0.5, "#4DB676"], [1, "#238653"]])}${LG("railway-bristle-c", [[0, "#A6EDB4"], [0.6, "#58C684"], [1, "#2C955E"]])}
            ${tier(89, 37, 53, 9, "railway-bristle-b")}<path d="M35 80L31.6 85M42 85L39.6 91M85 80L88.4 85M78 85.4L80.6 91M60 88V93.4" stroke="#1F7549" stroke-width="2" stroke-linecap="round" opacity=".6"/><path d="M30.6 70Q34 58.6 41.6 53" fill="none" stroke="#DFFFE4" stroke-width="2.8" stroke-linecap="round" opacity=".75"/>
            ${tier(47, 26, 33, 6, "railway-bristle-c")}<path d="M46 40.4L43.4 45M72.6 38L76 43.4M60.6 40V46" stroke="#2A8A58" stroke-width="2" stroke-linecap="round" opacity=".6"/>
            <path d="M60 14C67 15 72.6 20.6 76 27.6Q74.4 32.6 70.6 29.4Q67.4 35 63.6 30.4Q59.6 36.6 55.6 31Q51.4 34.4 49.4 29.8Q45.6 32.4 44.2 27.4C47.6 20.4 53 15 60 14Z" fill="#FFFFFF" ${OW(2.6)}/><path d="M51.6 23.6Q53.4 20.4 56.6 18.8" stroke="#CFE4F2" stroke-width="1.8" stroke-linecap="round" fill="none"/>`
        },
        eyes: {lx: 48.6, rx: 71.4, y: 64.8, r: 5.2, style: "sparkle", color: "#2B2233"},
        mouth: {x: 60, y: 76.4, w: 3.4, color: "#2B2233"},
        cheeks: {lx: 40, rx: 80, y: 73.8, w: 4.4, h: 2.8, color: "#FF9A9A"},
        anchors: {top: [60, 24, 0.85, 0], neck: [60, 86, 0.95, 0, 71, 82], chest: [77, 84, 0.46], back: [90, 62, 0.8], hands: [60, 92, 0.86]},
        lines: {
          tap: ["Swish swish! Hello down there!", "I'm a little prickly. Hug from the side!", "Three trains so far today. I count them!", "Growing takes a while. No rush!", "The robin says hi. He's shy!", "I'm mostly wire, honestly!", "From up here your notes look great!", "Watch the glue, it's still wet!"],
          pet: ["Hehe! You fluffed my bristles!", "Careful, I shed!"],
          hello: ["You're back! I waved all my branches!", "Hi! I kept you a spot in the shade!"],
          morning: ["Good morning! Fresh snow on the tip!", "The robin's been up since five!"],
          night: ["The village lights are on. Rest up.", "Goodnight. I'll stay by the track."],
          focus: ["Not moving a needle. Go on.", "I'm glued down. So we may as well start."],
          done: ["You did it! I'm all aflutter!", "Look at that! The robin saw it too!"],
          task: ["Swish! One more done!", "Even the robin is clapping!", "Up you grow!", "Hooray from every branch!"],
          break: ["Shake out your branches! Stretch time!", "A sip of water. It works for trees too!"]
        }
      }
    ]
  });
})();
