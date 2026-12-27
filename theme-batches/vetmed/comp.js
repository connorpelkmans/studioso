/* Study Companions, Vet Clinic (Fields) */
(() => {
  const {O, OW, LG, RG} = COMP_KIT, W = "#2B2233";

  COMP_DATA.push({
    theme: "vetmed",
    companions: [
      {
        id: "vetmed-barley", name: "Barley", kind: "Bernese Pup", pose: "sit", wearColor: "#4F8A4A",
        bio: "A Bernese pup with one paw in yellow wrap and a very good nose for treats.",
        idle: ["tailSwish", "earTwitch", "headTilt"], cheer: "hop",
        neck: [60, 75],
        parts: {
          tail: {svg: `${LG("vetmed-barley-t", [[0, "#5A4F5C"], [1, "#3A323E"]])}
            <path d="M80 101C90 104 99 99 101 90C102.5 83 100 77 104 70C111 74 114.5 84 112 94C109 105 96 112 81 110Z" fill="url(#vetmed-barley-t)" ${O}/>
            <path d="M104 70C111 74 113.8 81 112.9 88.5L108.5 85.5L106.5 88.5L102.8 84.5L101.3 87.5C102 81 100.6 76 104 70Z" fill="#FFF8EA" ${OW(2)}/>`, pivot: [84, 105]},
          body: `${LG("vetmed-barley-b", [[0, "#5A4F5C"], [1, "#39313D"]])}
            <path d="M60 64C75 64 84 77 86.5 92C88.5 105 79 111 60 111C41 111 31.5 105 33.5 92C36 77 45 64 60 64Z" fill="url(#vetmed-barley-b)" ${O}/>
            <path d="M60 70C68.5 70 73.5 76 73 84L70 86L71.5 91L67.5 92.5L67 98L62.5 97.5L60 102L57.5 97.5L53 98L52.5 92.5L48.5 91L50 86L47 84C46.5 76 51.5 70 60 70Z" fill="#FFF8EA"/>
            <path d="M53 87.5l1.6 3.8M60 91v4.4M66.5 86.5l-1.4 3.6" stroke="#DCCDB0" stroke-width="1.7" stroke-linecap="round"/>
            <ellipse cx="46" cy="107.4" rx="8.6" ry="4.8" fill="#FFF8EA" ${O}/><ellipse cx="74" cy="107.4" rx="8.6" ry="4.8" fill="#FFF8EA" ${O}/>
            <path d="M42.4 110v-2.4M46 110.2v-2.6M49.6 110v-2.4M70.4 110v-2.4M74 110.2v-2.6M77.6 110v-2.4" stroke="#A8967A" stroke-width="1.2" stroke-linecap="round"/>
            <path d="M37 90Q38.5 82 43 76" fill="none" stroke="#8A7D8C" stroke-width="2.6" stroke-linecap="round"/>`,
          armL: {svg: `<g transform="rotate(20 35 91)"><path d="M29.6 82Q35 78 40.6 82L41 96Q41 101 35 101Q29 101 29 96Z" fill="#453C49" ${O}/><path d="M30.5 91.6L33.2 90L35.5 92L38 90L39.5 91.6L39.6 96Q39.5 99.5 35 99.5Q30.5 99.5 30.4 96Z" fill="#FFF8EA"/><path d="M30.4 90.5Q35 87.5 39.6 90.5L38 90.2L35.5 92.2L33.2 90.2Z" fill="#C9703A"/><path d="M32.7 99.2v-2.2M35 99.4v-2.4M37.3 99.2v-2.2" stroke="#A8967A" stroke-width="1.1" stroke-linecap="round"/></g>`, pivot: [39, 82]},
          armR: {svg: `<g transform="rotate(-20 85 91)"><path d="M79.4 82Q85 78 90.6 82L91 97Q91 102 85 102Q79 102 79 97Z" fill="#453C49" ${O}/><path d="M80.3 94.5H89.7L89.6 97.5Q89.5 100.6 85 100.6Q80.5 100.6 80.4 97.5Z" fill="#FFF8EA"/><path d="M82.7 100.3v-2M85 100.5v-2.2M87.3 100.3v-2" stroke="#A8967A" stroke-width="1.1" stroke-linecap="round"/>
            <path d="M90.6 85.5L96 82.5L94.6 86L98 88L91 89.5Z" fill="#F0B63C" ${OW(1.8)}/><path d="M78.2 83.8Q85 81 91.6 83.6L92 95.4Q85 98 78 95.6Z" fill="#F0B63C" ${OW(2.4)}/><path d="M79.3 87.6Q85 85.6 90.7 87.2M79.3 92Q85 94.2 90.9 91.8" fill="none" stroke="#C68A1E" stroke-width="1.3" stroke-linecap="round"/><path d="M85 93.4C81.4 91.2 81.6 88.6 83.4 88.4C84.3 88.3 84.8 88.9 85 89.6C85.3 88.9 86 88.3 86.8 88.5C88.6 88.9 88.2 91.4 85 93.4Z" fill="#C24A34"/></g>`, pivot: [81, 82]},
          earL: {svg: `<path d="M41 31C30 29 21 39 18.5 52C17 62 21 68.5 26.5 68C33 67.4 37.5 58 41.5 48Z" fill="#4A414E" ${O}/><path d="M25 45Q23 53 25 61" fill="none" stroke="#8A7D8C" stroke-width="2.4" stroke-linecap="round"/>`, pivot: [38, 36]},
          earR: {svg: `<path d="M79 31C90 29 99 39 101.5 52C103 62 99 68.5 93.5 68C87 67.4 82.5 58 78.5 48Z" fill="#3E3541" ${O}/>`, pivot: [82, 36]},
          head: `${RG("vetmed-barley-h", [[0, "#6A5E6C"], [0.6, "#4E4451"], [1, "#3A323E"]], 0.4, 0.28, 0.8)}
            <path d="M60 25.5C79 25.5 90 38 90 53C90 69 78 79 60 79C42 79 30 69 30 53C30 38 41 25.5 60 25.5Z" fill="url(#vetmed-barley-h)" ${O}/>
            <path d="M55.5 27C58 26.6 63 26.6 65.2 27.2C65.5 34 64.4 41 69.5 47.5C78.5 50 84 55.5 83.5 62C82 72 72 77.5 60 77.5C48 77.5 38 72 36.5 62C36 55.5 42 50 50.5 47.5C55 41 55.3 33 55.5 27Z" fill="#FFF8EA"/>
            <path d="M52.5 47C44 48 38 53.5 36.7 60.5C33.5 58 32 55 32 51.5C33.5 44.5 40 40.8 46.5 41.5C51 42 53.5 44.5 52.5 47ZM67.5 47C76 48 82 53.5 83.3 60.5C86.5 58 88 55 88 51.5C86.5 44.5 80 40.8 73.5 41.5C69 42 66.5 44.5 67.5 47Z" fill="#D9894C"/>
            <path d="M42.5 36.5Q46.5 32.8 51 35.2Q49 38.6 42.5 36.5ZM77.5 36.5Q73.5 32.8 69 35.2Q71 38.6 77.5 36.5Z" fill="#D9894C"/>
            <path d="M36 41Q39 34 45.5 31" fill="none" stroke="#A296A4" stroke-width="2.8" stroke-linecap="round"/>`,
          face: `<path d="M53.8 58.6Q60 55.8 66.2 58.6Q66 63.6 60 65.2Q54 63.6 53.8 58.6Z" fill="${W}"/><ellipse cx="58" cy="59.4" rx="2" ry="1" fill="#fff" opacity=".65"/><path d="M47.5 67.5h.1M50 70.5h.1M72.5 67.5h.1M70 70.5h.1" stroke="#CDBB9A" stroke-width="1.7" stroke-linecap="round"/>`
        },
        eyes: {lx: 45.5, rx: 74.5, y: 51.5, r: 4.7, style: "sparkle", color: W},
        mouth: {x: 60, y: 68, w: 3.6, color: W, style: "cat"},
        cheeks: {lx: 40.5, rx: 79.5, y: 62.5, w: 4.2, h: 2.5, color: "#FF9A8C"},
        anchors: {top: [60, 26, 0.98, 0], neck: [60, 80, 1, 0, 51, 76], chest: [69, 88, 0.56], back: [84, 86, 0.8], hands: [60, 100, 0.84]},
        lines: {
          tap: ["I can smell a treat. Is it in your pocket?", "The paw's fine. I just like the wrap.", "I sat still for the whole exam. Almost.", "Turn the page. I'll hold the corner down.", "You smell like you've been studying.", "I dropped my ball under the desk again.", "Good human. Stay. Good.", "I'll lie on your feet so you can't wander off."],
          pet: ["Oh. Right there. Behind the ear.", "Now I have to roll over. Sorry about the hair."],
          hello: ["You're back! I counted to four, twice.", "Hello! I kept your chair warm."],
          morning: ["Morning. Walk first, then we'll look at your list.", "I've been up since six. The hen started it."],
          night: ["I'll turn in circles three times, then lie down.", "Lights out soon? I've saved you some blanket."],
          focus: ["Sit. Stay. That goes for both of us.", "I'll guard the door. You do the reading."],
          done: ["All done! I didn't bark once.", "That's all of it. Want to run around?"],
          task: ["Done! Treat?", "That's one off the list.", "Good. Next one's smaller.", "Tail's going. Can't stop it."],
          break: ["Stretch like me: front end down, back end up.", "Drink some water. Mine's in the big bowl."]
        }
      },
      {
        id: "vetmed-gerald", name: "Gerald", kind: "Escaped Tortoise", pose: "sit", wearColor: "#C2553A",
        bio: "Gone from the yard since Tuesday. He was never lost, he was walking.",
        idle: ["headTilt", "wave", "sway"], cheer: "bounce",
        neck: [60, 72],
        parts: {
          back: `${RG("vetmed-gerald-s", [[0, "#D9AC66"], [0.6, "#B4854A"], [1, "#80592E"]], 0.36, 0.24, 0.85)}
            <path d="M60 55C84 55 102 70 104 90C105 100 98 106 88 107H32C22 106 15 100 16 90C18 70 36 55 60 55Z" fill="url(#vetmed-gerald-s)" ${O}/>
            <path d="M30 71L39 63.5L46 68L43 80L32 83L27 77ZM90 71L81 63.5L74 68L77 80L88 83L93 77ZM22 86L30 87L36 94L33 102L22 100L19.5 93ZM98 86L90 87L84 94L87 102L98 100L100.5 93Z" fill="#E6BF7C" stroke="#80592E" stroke-width="1.8" stroke-linejoin="round"/>
            <path d="M34 72.5L39.5 68L42.5 70L40.8 76.5L34.8 78.5ZM24.5 90.5L28.5 91L31.5 95L30 98.5L25 97.5Z" fill="none" stroke="#C49552" stroke-width="1.4" stroke-linejoin="round"/>
            <path d="M23 74Q30 64 41 60.5" fill="none" stroke="#FBE3B2" stroke-width="2.8" stroke-linecap="round"/>
            <g transform="rotate(44 91 74)"><rect x="79.5" y="69.5" width="23" height="9.4" rx="4.2" fill="#F2C9A4" ${OW(2.2)}/><path d="M87 69.8H95V78.6H87Z" fill="#DDA881"/><path d="M82.4 72.8h.1M82.4 75.7h.1M99.4 72.8h.1M99.4 75.7h.1" stroke="#B98560" stroke-width="1.4" stroke-linecap="round"/></g>`,
          feet: `<path d="M32 101Q42 97 50 102L51.5 108Q51.5 112 46 112H35Q30 112 30 107.5Z" fill="#94A267" ${O}/><path d="M88 101Q78 97 70 102L68.5 108Q68.5 112 74 112H85Q90 112 90 107.5Z" fill="#94A267" ${O}/>
            <path d="M34.5 111.4v-2.6M38.5 111.6v-2.9M42.5 111.6v-2.9M46.5 111.4v-2.6M73.5 111.4v-2.6M77.5 111.6v-2.9M81.5 111.6v-2.9M85.5 111.4v-2.6" stroke="#F6EFD6" stroke-width="2" stroke-linecap="round"/>`,
          body: `${LG("vetmed-gerald-n", [[0, "#8A9860"], [1, "#A2B070"]])}${LG("vetmed-gerald-b", [[0, "#F4DFA4"], [1, "#DDBC74"]])}
            <path d="M46.5 58H73.5C73 68 74.5 74 81 80H39C45.5 74 47 68 46.5 58Z" fill="url(#vetmed-gerald-n)" ${O}/>
            <path d="M60 75.5C73 75.5 82 82 82.5 92.5C83 103 74 108.5 60 108.5C46 108.5 37 103 37.5 92.5C38 82 47 75.5 60 75.5Z" fill="url(#vetmed-gerald-b)" ${O}/>
            <path d="M60 77.5V106.5M40 90Q60 94 80 90M43 100.5Q60 104 77 100.5" fill="none" stroke="#B8924C" stroke-width="1.7" stroke-linecap="round"/><path d="M43.5 86Q47 80.5 54 79.2" fill="none" stroke="#FFF5D4" stroke-width="2.4" stroke-linecap="round"/>`,
          armL: {svg: `<path d="M40.5 82C33 80.5 25.5 86 23.5 93.5C23 98.5 28 101 32 98.5C37 96 41 92 43 87.5Z" fill="#94A267" ${O}/><path d="M23.2 96l-2.2 1M24.6 98.2l-1.8 1.7M26.9 99.6l-1.2 2.1M29.5 99.8l-.4 2.3M32.2 98.9l.4 2.2" stroke="#F6EFD6" stroke-width="1.7" stroke-linecap="round"/><path d="M33 87.5h.1M36.5 85.5h.1M30.5 91.5h.1" stroke="#6F7D48" stroke-width="2.4" stroke-linecap="round"/>`, pivot: [39, 85]},
          armR: {svg: `<path d="M79.5 82C87 80.5 94.5 86 96.5 93.5C97 98.5 92 101 88 98.5C83 96 79 92 77 87.5Z" fill="#94A267" ${O}/><path d="M96.8 96l2.2 1M95.4 98.2l1.8 1.7M93.1 99.6l1.2 2.1M90.5 99.8l.4 2.3M87.8 98.9l-.4 2.2" stroke="#F6EFD6" stroke-width="1.7" stroke-linecap="round"/><path d="M87 87.5h.1M83.5 85.5h.1M89.5 91.5h.1" stroke="#6F7D48" stroke-width="2.4" stroke-linecap="round"/>`, pivot: [81, 85]},
          head: `${RG("vetmed-gerald-h", [[0, "#BAC788"], [0.6, "#9DAC6C"], [1, "#7C8A52"]], 0.4, 0.28, 0.8)}
            <path d="M60 21C75 21 86 30.5 86.5 43.5C87 56.5 76 65.5 60 65.5C44 65.5 33 56.5 33.5 43.5C34 30.5 45 21 60 21Z" fill="url(#vetmed-gerald-h)" ${O}/>
            <path d="M39.5 52C45 59.5 52 62.8 60 62.8C68 62.8 75 59.5 80.5 52C74 55 67 56.2 60 56.2C53 56.2 46 55 39.5 52Z" fill="#CBD59C"/>
            <path d="M53 27.5h.1M58.5 25.6h.1M64.5 26.8h.1M69.5 29.5h.1M57 30.5h.1M63 31h.1" stroke="#7F8D54" stroke-width="2.2" stroke-linecap="round"/>
            <path d="M40 36.5Q43 29.5 49.5 26.8" fill="none" stroke="#E4EBBE" stroke-width="2.8" stroke-linecap="round"/>`,
          face: `<path d="M57 48.8h.1M63 48.8h.1" stroke="#5E6B3A" stroke-width="2" stroke-linecap="round"/><path d="M41.5 36.5Q47 33.4 52.5 36M78.5 36.5Q73 33.4 67.5 36" fill="none" stroke="#7F8D54" stroke-width="2.2" stroke-linecap="round"/>`
        },
        eyes: {lx: 47, rx: 73, y: 43.5, r: 4.8, style: "sparkle", color: W},
        mouth: {x: 60, y: 54, w: 4, color: W},
        cheeks: {lx: 41.5, rx: 78.5, y: 51.5, w: 4, h: 2.4, color: "#F2A08A"},
        anchors: {top: [60, 21.5, 0.92, 0], neck: [60, 71, 0.86, 0, 30, 88], cape: [60, 65, 1.3, 50, 114], chest: [68, 88, 0.56], back: [92, 88, 0.8], hands: [60, 98, 0.86]},
        lines: {
          tap: ["I wasn't lost. I was on my way.", "I asked the hen for directions. She was wrong.", "Page one, page two. That's how it's done.", "I passed the gate on Wednesday. Good gate.", "Is that lettuce? No? Never mind, then.", "The bandage is for a scratch. I met a wall.", "I'm eighty-one. There's time to check it twice.", "You're further along than you were this morning."],
          pet: ["I can feel that, you know. Shells have nerves.", "Mm. A bit to the left. Take your time."],
          hello: ["There you are. I only just got here myself.", "Hello again. I've walked nearly to the lamp."],
          morning: ["Good morning. I'll need some sun before I'm any use.", "Up already? I've had one eye open since five."],
          night: ["I'm pulling my head in now. Good night.", "Leave it there. It'll still be there tomorrow."],
          focus: ["One line, then the next line.", "I'll walk to the end of the desk while you work."],
          done: ["That was a good long stretch of work.", "Finished. I got as far as the pencil cup."],
          task: ["That's done, then.", "Good. One fewer.", "I saw that. Well done.", "Check it off properly. There."],
          break: ["Go stand in the sun for five minutes.", "Have something green. I always do."]
        }
      },
      {
        id: "vetmed-radish", name: "Radish", kind: "Guinea Pig in a Boot", pose: "stand", wearColor: "#D9912B", scarfOverArms: true,
        bio: "Climbed into the vet's rubber boot on Monday and has filled it with hay.",
        idle: ["headTilt", "earTwitch", "sway"], cheer: "bounce",
        neck: [58, 72],
        parts: {
          body: `${LG("vetmed-radish-b", [[0, "#7FA65C"], [0.55, "#5C8644"], [1, "#466B36"]])}
            <path d="M37 73C38 62 78 62 79 73Z" fill="#F3E3C4" ${O}/>
            <path d="M36.5 71H79.5L78.5 86C78.8 92 84 94.5 91 96.5C99.5 98.8 103.5 102 103 108H36C34.5 96 36 84 36.5 71Z" fill="url(#vetmed-radish-b)" ${O}/>
            <path d="M35.6 99C41 96.5 44 101.5 50 99.5C57 97 60 102 67 100C75 97.5 80 102 88 100.5C94 99.4 99 101.5 102.8 104L103 108H36Z" fill="#8A6040"/><path d="M52.5 94.5l1.6 2M71 95.5l1.8 1.6M45 95.2l.4 2" stroke="#8A6040" stroke-width="2.6" stroke-linecap="round"/>
            <path d="M34.5 105.5H104L103.5 109.5Q103 112 100 112H38Q35 112 34.8 109.5Z" fill="#33472B" ${O}/><path d="M42 109h4M51 109h4M60 109h4M69 109h4M78 109h4M87 109h4M96 109h3" stroke="#66804F" stroke-width="1.7" stroke-linecap="round"/>
            <path d="M34.5 69.5Q58 73.5 81.5 69.5L81 77.5Q58 81.5 35 77.5Z" fill="#3C5C30" ${OW(2.6)}/>
            <path d="M41.5 83.5Q41 89 41.2 94" fill="none" stroke="#C6DDA6" stroke-width="2.8" stroke-linecap="round"/>`,
          armL: {svg: `<g transform="translate(0 6.6)"><path d="M43 66C48.5 64.5 52.5 68 52 73C51.6 77 47.5 78.5 44 77C40 75 39.5 67.5 43 66Z" fill="#F6D9C4" ${OW(2.6)}/><path d="M44.2 77v-2.4M47 77.5v-2.6M49.6 76.5v-2.2" stroke="#B98A74" stroke-width="1.2" stroke-linecap="round"/></g>`, pivot: [46, 74]},
          armR: {svg: `<g transform="translate(0 6.6)"><path d="M73 66C67.5 64.5 63.5 68 64 73C64.4 77 68.5 78.5 72 77C76 75 76.5 67.5 73 66Z" fill="#F6D9C4" ${OW(2.6)}/><path d="M71.8 77v-2.4M69 77.5v-2.6M66.4 76.5v-2.2" stroke="#B98A74" stroke-width="1.2" stroke-linecap="round"/></g>`, pivot: [70, 74]},
          earL: {svg: `<path d="M36 32C27.5 29.5 18 35 16.5 43.5C16 48.5 19.5 50.5 22.5 49C24.5 53 30 53 33 48Z" fill="#C98A74" ${O}/><path d="M31.5 36C26 35.5 21 39.5 20.3 44C20.2 46 22 46.5 23.6 45.6C25.5 48.5 28.5 48 30.5 45.2Z" fill="#EDB8A4"/>`, pivot: [33, 41]},
          earR: {svg: `<path d="M80 32C88.5 29.5 98 35 99.5 43.5C100 48.5 96.5 50.5 93.5 49C91.5 53 86 53 83 48Z" fill="#C98A74" ${O}/><path d="M84.5 36C90 35.5 95 39.5 95.7 44C95.8 46 94 46.5 92.4 45.6C90.5 48.5 87.5 48 85.5 45.2Z" fill="#EDB8A4"/>`, pivot: [83, 41]},
          head: `${RG("vetmed-radish-h", [[0, "#FFFDF4"], [0.6, "#FBEFD8"], [1, "#E8D3AC"]], 0.42, 0.28, 0.85)}
            <path d="M58 21.5C76 21.5 88.5 32.5 89.5 47C90.5 62.5 78 72.5 58 72.5C38 72.5 25.5 62.5 26.5 47C27.5 32.5 40 21.5 58 21.5Z" fill="url(#vetmed-radish-h)" ${O}/>
            <path d="M52.5 23.3C38 25.2 29 34.5 28.2 47C28 54 30.5 59.5 35 63.5L38.5 60L41.5 64L45 58.5L49 60.5C52.5 54 50 48 52.5 43L49.5 40.5L53 36L50.5 32Z" fill="#D98E48"/>
            <path d="M64 23.3C78 25.5 87 34.5 87.8 47C88 53 86.5 58 83.5 62L80 58.5L77 61.5L73.5 56L69.5 57.5C66.5 52 69 47 66.5 42L69 39L65.5 35L67.5 30.5Z" fill="#A67B5B"/>
            <path d="M58.4 29.6Q57.2 27.6 57.8 25.4M55.6 32.6Q53.4 33.4 52.4 35.4M61 32.4Q63 32.8 64 34.6M58.6 34.6Q59.8 37 59 40" fill="none" stroke="#D8C095" stroke-width="1.9" stroke-linecap="round"/>
            <path d="M33.5 40.5Q36.5 32.5 44 28.5" fill="none" stroke="#F6C48C" stroke-width="2.8" stroke-linecap="round"/><path d="M31.5 52l3.2 1M33 57l3-.6M84.5 51l-3.2 1M83 56l-3-.6" stroke="#2B2233" stroke-opacity=".25" stroke-width="1.6" stroke-linecap="round"/>`,
          face: `<path d="M53.8 54.5Q58 52 62.2 54.5Q61.6 58 58 58.6Q54.4 58 53.8 54.5Z" fill="#E08A7A" ${OW(1.6)}/><path d="M58 58.8v2.4" stroke="${W}" stroke-width="1.9" stroke-linecap="round"/><path d="M43 60.5L33.5 59.5M43.5 63.5L35 65.5M73 60.5L82.5 59.5M72.5 63.5L81 65.5" stroke="#B99E74" stroke-width="1.2" stroke-linecap="round"/>`
        },
        eyes: {lx: 41.5, rx: 74.5, y: 46.5, r: 5.2, style: "sparkle", color: W},
        mouth: {x: 58, y: 61.5, w: 3.4, color: W, style: "cat"},
        cheeks: {lx: 36.5, rx: 79.5, y: 57, w: 4, h: 2.4, color: "#FF9C92"},
        anchors: {top: [58, 22, 0.98, 0], neck: [58, 76.5, 1, 0, 44, 64], chest: [66, 88.5, 0.56], back: [84, 84, 0.8], hands: [58, 92, 0.84]},
        lines: {
          tap: ["Wheek! Oh, it's you. Wheek!", "It's roomy down here. There's a sock.", "I heard the fridge. Did you hear the fridge?", "Read me the next bit. I like the long words.", "The other boot is a spare.", "I've put your eraser somewhere safe.", "Hay for you, hay for me. Mostly me.", "Popcorn jump! That's what it's called. Really."],
          pet: ["Purr. Yes, we do that too.", "Careful with the swirl. It took all morning."],
          hello: ["Wheek wheek! I knew those footsteps!", "You're back! Did you bring parsley?"],
          morning: ["Morning! I've eaten breakfast and part of a list.", "It's light out. I've been shouting about it."],
          night: ["I'm burrowing down to the toe. Night.", "Shh. I sleep with my eyes open, it's normal."],
          focus: ["I'll chew quietly. This is me chewing quietly.", "Heads down. Mine's in the boot."],
          done: ["You finished! I'm doing the jump!", "All of it? Even the hard page? Wheek!"],
          task: ["Wheek! Done!", "Cross it out! Cross it out!", "One less. More room for hay.", "Did it! Did you see? You did it!"],
          break: ["Snack time. I vote cucumber.", "Run around for a minute. I do laps."]
        }
      }
    ]
  });
})();
