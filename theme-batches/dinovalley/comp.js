/* Study Companions, batch dinovalley (Scenes): the Dino Valley family */
(() => {
  const {INK, O, OW, LG, RG} = COMP_KIT;
  const O2 = OW(2.2), shine = (x, y, rx, ry, a, o) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" transform="rotate(${a} ${x} ${y})" fill="#fff" opacity="${o || ".6"}"/>`;
  // mirrored: the same drawing on both sides of x = 60
  const both = s => `${s}<g transform="matrix(-1 0 0 1 120 0)">${s}</g>`;
  // rounded toes along a foot's front edge
  const toes = (xs, y, c, r = 2.7) => xs.map(x => `<path d="M${x - r} ${y}Q${x - r} ${y - r * 1.5} ${x} ${y - r * 1.5}Q${x + r} ${y - r * 1.5} ${x + r} ${y}Z" fill="${c}" stroke="#7A3F30" stroke-width="1.1" stroke-linejoin="round"/>`).join("");

  COMP_DATA.push({
    theme: "dinovalley",
    companions: [
      {
        id: "dinovalley-trundle", name: "Trundle", kind: "Baby Triceratops", pose: "sit", wearColor: "#2F8F83",
        bio: "A round baby triceratops who still walks into things, frill first.",
        idle: ["headTilt", "tailSwish", "bounce"], cheer: "hop",
        neck: [60, 78],
        parts: {
          tail: {svg: `<path d="M80 98C92 100 102 96 107 86C110 96 102 108 84 108Z" fill="#CC6A4C" ${O}/><path d="M97 98Q102 95 104.6 91" fill="none" stroke="#E9A05E" stroke-width="2.4" stroke-linecap="round"/>`, pivot: [82, 102]},
          body: `${LG("dinovalley-trundle-b", [[0, "#E08A62"], [1, "#C5603F"]])}
            <path d="M60 68C78 68 89 80 90 94C90.6 105 80 110 60 110C40 110 29.4 105 30 94C31 80 42 68 60 68Z" fill="url(#dinovalley-trundle-b)" ${O}/>
            <path d="M60 78C71 78 76 87 75.4 97C75 105 69 108.4 60 108.4C51 108.4 45 105 44.6 97C44 87 49 78 60 78Z" fill="#F6DDB0"/>
            <path d="M51 101.6Q60 104.4 69 101.6" fill="none" stroke="#D9B27C" stroke-width="1.6" stroke-linecap="round"/>
            <path d="M34.6 92Q35.4 85 40 80.6" fill="none" stroke="#F3B28A" stroke-width="2.6" stroke-linecap="round"/>
            <ellipse cx="42" cy="106.6" rx="10" ry="5.6" fill="#CC6A4C" ${O}/><ellipse cx="78" cy="106.6" rx="10" ry="5.6" fill="#CC6A4C" ${O}/>
            ${toes([36.6, 42, 47.4], 110.4, "#E8C795", 1.9)}${toes([72.6, 78, 83.4], 110.4, "#E8C795", 1.9)}`,
          armL: {svg: `<g transform="rotate(26 33 91)"><ellipse cx="33" cy="91" rx="6" ry="8.6" fill="#D67850" ${O}/>${toes([29, 33, 37], 99, "#E8C795", 1.8)}</g>`, pivot: [39, 83]},
          armR: {svg: `<g transform="rotate(-26 87 91)"><ellipse cx="87" cy="91" rx="6" ry="8.6" fill="#D67850" ${O}/>${toes([83, 87, 91], 99, "#E8C795", 1.8)}</g>`, pivot: [81, 83]},
          head: `${RG("dinovalley-trundle-h", [[0, "#EE9C70"], [0.7, "#DB7A52"], [1, "#C5603F"]], 0.42, 0.3, 0.8)}
            ${both(`<circle cx="22.4" cy="55" r="4.2" fill="#F6E6C2" ${O2}/><circle cx="21.6" cy="42.6" r="4.2" fill="#F6E6C2" ${O2}/><circle cx="26.4" cy="31" r="4.2" fill="#F6E6C2" ${O2}/><circle cx="35.4" cy="21.8" r="4.2" fill="#F6E6C2" ${O2}/><circle cx="47.4" cy="16.6" r="4.2" fill="#F6E6C2" ${O2}/>`)}<circle cx="60" cy="15" r="4.2" fill="#F6E6C2" ${O2}/>
            <path d="M60 16C82 16 98 30 98 48C98 61 90 70 78 73H42C30 70 22 61 22 48C22 30 38 16 60 16Z" fill="#B84E3A" ${O}/>
            <path d="M60 21.6C79 21.6 92 33 92 48C92 58 86 66 78 69H42C34 66 28 58 28 48C28 33 41 21.6 60 21.6Z" fill="#E99466"/>
            ${both(`<path d="M31.6 47Q30.6 37.6 36.8 31.4Q40.8 37 39 45.6Q36.6 52 31.6 47Z" fill="#2F8F83"/>`)}
            <path d="M60 31.5C77 31.5 87.5 42 87.5 55.5C87.5 70 76 80.4 60 80.4C44 80.4 32.5 70 32.5 55.5C32.5 42 43 31.5 60 31.5Z" fill="url(#dinovalley-trundle-h)" ${O}/>
            <path d="M60 60.4C70 60.4 76.6 64.6 76.6 70.2C76.6 76.2 69 78.9 60 78.9C51 78.9 43.4 76.2 43.4 70.2C43.4 64.6 50 60.4 60 60.4Z" fill="#F6DDB0"/>
            ${both(`<path d="M37.4 45.4Q33.6 38.4 35.2 31.8Q42.4 33.8 45.6 39.8Q43 44.6 37.4 45.4Z" fill="#F6E6C2" ${O2}/><path d="M36.6 43.8Q41.6 43.4 44.4 40" fill="none" stroke="#D9B27C" stroke-width="1.6" stroke-linecap="round"/>`)}
            <path d="M49.4 37.6Q53 35.4 57.4 34.9" fill="none" stroke="#F8C49C" stroke-width="2.6" stroke-linecap="round"/>`,
          face: `<path d="M55.4 63.8Q56.8 59.4 60 55.8Q63.2 59.4 64.6 63.8Q60 66 55.4 63.8Z" fill="#F6E6C2" ${O2}/><ellipse cx="53.6" cy="67.4" rx="1.1" ry=".8" fill="#8A4632"/><ellipse cx="66.4" cy="67.4" rx="1.1" ry=".8" fill="#8A4632"/>`
        },
        eyes: {lx: 47.6, rx: 72.4, y: 54.4, r: 4.8, style: "sparkle", color: "#33201F"},
        mouth: {x: 60, y: 71.4, w: 3.4, color: "#33201F"},
        cheeks: {lx: 40.4, rx: 79.6, y: 63, w: 4.2, h: 2.6, color: "#FF7F6E"},
        anchors: {top: [60, 32.6, 0.92], neck: [60, 82, 0.92, 0, 50, 86], chest: [60, 92, 0.54], back: [88, 86, 0.8], hands: [60, 99, 0.84]},
        lines: {
          tap: ["I found a rock. You can have it.", "Which one first? I like the short one.", "My horns are coming in. Can you tell?", "I sat on your notes to keep them warm.", "Read me that part again, please.", "I bumped the table. Sorry about the pencils.", "You're doing that thing where you frown. It's working.", "I counted to ten today. Almost."],
          pet: ["Behind the frill, please. I can't reach.", "Mmf. Don't stop."],
          hello: ["You came back! I saved your spot.", "Hi! I heard you from across the lake."],
          morning: ["Morning! The ferns still have water on them.", "I've had two breakfasts. Have you had one?"],
          night: ["It's dark out. My mom says that means bed.", "I'll lie down if you do."],
          focus: ["I'll sit right here and not bump anything.", "Shh. We're reading."],
          done: ["You did the whole thing! I watched!", "All done? Then let's go stomp in the mud."],
          task: ["Done! Stomp!", "That's one off the pile.", "I felt that one in my horns.", "Checked it! Next?"],
          break: ["Come look at the lake for a minute.", "Get some water. I'll guard the book."]
        }
      },
      {
        id: "dinovalley-willow", name: "Willow", kind: "Baby Long-Neck", pose: "stand", wearColor: "#D9A036",
        bio: "A young long-neck who can see over most things and tells you what's coming.",
        idle: ["headTilt", "tailSwish", "sway"], cheer: "bounce",
        neck: [60, 72],
        parts: {
          tail: {svg: `<path d="M82 92C96 96 106 88 104 74C103 68 109 66 111 72C116 90 104 106 82 104Z" fill="#6FAE92" ${O}/><path d="M96.6 95.6L100.6 100.2M103.6 88.8L109 91.6M106 80.4L111.8 80.6" stroke="#D2694B" stroke-width="3" stroke-linecap="round"/>`, pivot: [84, 98]},
          feet: both(`<path d="M31.5 96H45V108.6Q45 110.6 43 110.6H31.6Q29.6 110.6 29.6 108.6Z" fill="#4C8F7C" ${O}/>`),
          body: `${LG("dinovalley-willow-b", [[0, "#8CC4A4"], [1, "#5FA08A"]])}
            <path d="M60 70C80 70 91 80 91 91C91 101.6 79 106 60 106C41 106 29 101.6 29 91C29 80 40 70 60 70Z" fill="url(#dinovalley-willow-b)" ${O}/>
            <path d="M60 76C71.6 76 77 84 77 92C77 100.6 70 104.5 60 104.5C50 104.5 43 100.6 43 92C43 84 48.4 76 60 76Z" fill="#F6E3B8"/>
            <path d="M46.6 97.4Q60 101.4 73.4 97.4" fill="none" stroke="#D9B982" stroke-width="1.6" stroke-linecap="round"/>
            ${both(`<circle cx="35.6" cy="88" r="2" fill="#DDA63C"/><circle cx="39.4" cy="82.2" r="1.5" fill="#DDA63C"/><circle cx="34.8" cy="94.4" r="1.3" fill="#DDA63C"/>`)}
            ${both(`<path d="M42 97Q42 94.6 45 94.6H53Q56 94.6 56 97V108.4Q56 110.8 53.6 110.8H44.4Q42 110.8 42 108.4Z" fill="#7DB89C" ${O}/><path d="M45.6 104.2Q49 105.6 52.4 104.2" fill="none" stroke="#4C8F7C" stroke-width="1.6" stroke-linecap="round"/>`)}
            <path d="M50.4 84C51.6 76 51.4 66 50.6 44H69.4C68.6 66 68.4 76 69.6 84Q60 88.6 50.4 84Z" fill="#7DB89C"/><path d="M50.6 91C54 84 55 74 54.6 46H65.4C65 74 66 84 69.4 91Z" fill="#F6E3B8"/>
            <path d="M50.8 48C51.6 62 51.4 72 49.4 79.4M69.2 48C68.4 62 68.6 72 70.6 79.4" fill="none" ${O}/>
            <path d="M55.4 72.6Q60 74.2 64.6 72.6M55.2 79Q60 80.6 64.8 79" fill="none" stroke="#D9B982" stroke-width="1.5" stroke-linecap="round"/>`,
          head: `${RG("dinovalley-willow-h", [[0, "#A5D6B4"], [0.7, "#7DB89C"], [1, "#5FA08A"]], 0.42, 0.3, 0.8)}
            <path d="M60 14.5C75 14.5 85 23.4 85.4 35.4C85.8 48 75 56.6 60 56.6C45 56.6 34.2 48 34.6 35.4C35 23.4 45 14.5 60 14.5Z" fill="url(#dinovalley-willow-h)" ${O}/>
            <path d="M60 39.4C70.6 39.4 77.8 42.6 78.4 46.4C76 52 69 55 60 55C51 55 44 52 41.6 46.4C42.2 42.6 49.4 39.4 60 39.4Z" fill="#F6E3B8"/>
            <path d="M54.6 16.1Q56 22.6 60 24.6Q64 22.6 65.4 16.1Q60 15.4 54.6 16.1Z" fill="#D2694B"/><path d="M71.6 17.7Q70.6 21.6 73 24.2Q76.4 23.6 77.6 21.2ZM48.4 17.7Q49.4 21.6 47 24.2Q43.6 23.6 42.4 21.2Z" fill="#D2694B"/>
            <path d="M60 14.5C75 14.5 85 23.4 85.4 35.4C85.8 48 75 56.6 60 56.6C45 56.6 34.2 48 34.6 35.4C35 23.4 45 14.5 60 14.5Z" fill="none" ${O}/>`,
          face: `<ellipse cx="56" cy="42.6" rx="1.3" ry=".95" fill="#3E6A58"/><ellipse cx="64" cy="42.6" rx="1.3" ry=".95" fill="#3E6A58"/>`
        },
        eyes: {lx: 48, rx: 72, y: 35, r: 4.8, style: "sparkle", color: "#1A3034"},
        mouth: {x: 60, y: 47, w: 3.4, color: "#1A3034"},
        cheeks: {lx: 41.6, rx: 78.4, y: 42.4, w: 3.8, h: 2.4, color: "#F58A78"},
        anchors: {top: [60, 17.2, 0.8], neck: [60, 64, 0.62, 0, 19, 62], cape: [60, 66.6, 0.96, 20, 94], chest: [60, 85, 0.5], back: [90, 86, 0.8], hands: [60, 97, 0.84]},
        lines: {
          tap: ["I can see your next break from up here.", "There's a good leaf at the top. Worth the stretch.", "Take it one page at a time. That's how I eat trees.", "What are we learning? Say it to me slowly.", "Your desk looks small from here. In a nice way.", "I got a twig stuck in my teeth again.", "The hard part is over there. We walk to it.", "Your handwriting got better today."],
          pet: ["Lower. Lower. There, that's the spot.", "I'll bend down so you can reach."],
          hello: ["I saw you coming a while ago!", "You're here. The water's warm today."],
          morning: ["Good morning. The mist is still on the lake.", "The sun's up. I checked."],
          night: ["The herd is lying down. You could too.", "Leave the rest for tomorrow. It keeps."],
          focus: ["I'll keep watch. You keep reading.", "Quiet as the lake now."],
          done: ["That was a long one, and you finished it.", "Head up. Look how far you got."],
          task: ["Another leaf down.", "Done. I saw it from here.", "There it goes, off the list.", "Good. What's the next one?"],
          break: ["Stretch your neck. Trust me on this.", "Go stand by a window for a bit."]
        }
      },
      {
        id: "dinovalley-shelby", name: "Shelby", kind: "Egg, Nearly Hatched", pose: "stand", wearColor: "#C9583F",
        bio: "Has been about to hatch for three weeks. Likes it in there.",
        idle: ["sway", "wave", "bounce"], cheer: "hop",
        parts: {
          feet: both(`<path d="M39 104Q37 111.4 42.6 111.4H52Q56.4 111.4 55.4 104Z" fill="#7DB89C" ${O}/>`) + `<path d="M43.4 111V108.6M47.4 111V108.6M72.6 111V108.6M76.6 111V108.6" stroke="#3E7F6E" stroke-width="1.6" stroke-linecap="round"/>`,
          armL: {svg: `<ellipse cx="25.4" cy="78.6" rx="5.6" ry="8.2" transform="rotate(34 25.4 78.6)" fill="#7DB89C" ${O}/>`, pivot: [31, 73]},
          armR: {svg: `<ellipse cx="94.6" cy="78.6" rx="5.6" ry="8.2" transform="rotate(-34 94.6 78.6)" fill="#7DB89C" ${O}/>`, pivot: [89, 73]},
          body: `${RG("dinovalley-shelby-b", [[0, "#FFF8E4"], [0.6, "#F3E2BC"], [1, "#D9BC8A"]], 0.4, 0.3, 0.8)}${RG("dinovalley-shelby-f", [[0, "#A5D6B4"], [1, "#6FAE92"]], 0.45, 0.35, 0.7)}
            <path d="M60 17C80 17 96 44 96 69C96 92 81 107 60 107C39 107 24 92 24 69C24 44 40 17 60 17Z" fill="url(#dinovalley-shelby-b)" ${O}/>
            ${[[41, 38.4, 2.6, "#2F8F83"], [46.6, 32.4, 1.5, "#2F8F83"], [78.6, 37, 2.3, "#D2694B"], [73.6, 30.6, 1.3, "#D2694B"], [84.4, 45, 1.4, "#2F8F83"], [31.4, 74, 2.2, "#D2694B"], [33.6, 83, 1.4, "#D2694B"], [40.4, 93.6, 2.6, "#2F8F83"], [88.4, 77, 2.1, "#2F8F83"], [84.6, 88, 2.4, "#D2694B"], [77, 96.6, 1.5, "#2F8F83"], [48, 99.4, 1.4, "#D2694B"]].map(([x, y, r, c], i) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${(r * 0.76).toFixed(1)}" transform="rotate(${i * 37 % 90 - 45} ${x} ${y})" fill="${c}"/>`).join("")}
            <path d="M36.4 56L42.6 50.8L41.8 44.6L50 46.4L54.4 40.6L60.6 45L67.2 40.8L71 46.2L78.4 45L77.8 51.4L84.2 56.2L79.4 62L82 68.6L74.4 69.8L70.6 75.6L62.4 72L55.4 76L49.6 70.6L41 71L41.8 63.4Z" fill="url(#dinovalley-shelby-f)" ${OW(2.4)}/>
            <path d="M54.4 40.6L52.6 34.4L55.4 30.6M84.2 56.2L89.8 55M41 71L36.6 73.4L36.8 78" fill="none" stroke="${INK}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
            <path d="M33 55Q36 38 47.6 27" fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round" opacity=".85"/>`,
          face: `<ellipse cx="57.4" cy="59.8" rx="1.1" ry=".8" fill="#3E6A58"/><ellipse cx="62.6" cy="59.8" rx="1.1" ry=".8" fill="#3E6A58"/>`
        },
        eyes: {lx: 50.4, rx: 69.6, y: 56.6, r: 4.5, style: "sparkle", color: "#1A3034"},
        mouth: {x: 60, y: 64.4, w: 3, color: "#1A3034"},
        cheeks: {lx: 45.8, rx: 74.2, y: 63.4, w: 3.2, h: 2.1, color: "#F58A78"},
        anchors: {top: [60, 21, 0.86], neck: [60, 81.6, 0.9, 0, 69, 74], chest: [60, 91.4, 0.54], back: [94, 72, 0.8], hands: [60, 94, 0.84]},
        lines: {
          tap: ["I'll come out when I'm ready. Same as you.", "It's warm in here. What's it like out there?", "I made the window bigger today.", "Can you hear me? There's a bit of an echo.", "Knock twice if you need company.", "I heard you explain that. I got it the second time.", "Someone tripped on me once. I didn't mind.", "Tell me when the hard page is over."],
          pet: ["That's my good side.", "Careful, that part's cracked."],
          hello: ["Oh! It's you. I know your footsteps.", "You're back. I haven't moved."],
          morning: ["Is it morning? It got brighter in here.", "Good morning. I'm still an egg."],
          night: ["I'm closing the window now. Goodnight.", "It got dark in here. Is it bedtime?"],
          focus: ["I'll be quiet. I'm good at that.", "We'll stay put until it's done."],
          done: ["You finished! I almost came out for that.", "All of it? I felt the ground shake."],
          task: ["Crack! Done.", "I heard that one go.", "That's another. Keep going.", "One less. Nice."],
          break: ["Roll your shoulders. I'll roll too.", "Drink something. I'll wait here."]
        }
      }
    ]
  });
})();
