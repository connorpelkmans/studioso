/* Study Companions, Blanket Fort */
(() => {
  const {O, OW, LG, RG} = COMP_KIT;
  const sew = (d, c, w = 1.4, da = "3 2.6") => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-dasharray="${da}"/>`;
  const line = (d, c, w = 1.6) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;

  COMP_DATA.push({
    theme: "blanketfort",
    companions: [
      {
        id: "blanketfort-biscuit", name: "Biscuit", kind: "Mended Teddy", pose: "sit", wearColor: "#C75B4B", scarfOverArms: true,
        bio: "An old teddy who has been sewn up four times and still gets the best seat in the fort.",
        idle: ["earTwitch", "headTilt", "wave"], cheer: "hop",
        neck: [60, 75],
        parts: {
          body: `${LG("blanketfort-biscuit-b", [[0, "#D9A268"], [1, "#B27A46"]])}
            <path d="M60 68C78 68 87 82 87.5 95C88 105.5 77.5 110 60 110C42.5 110 32 105.5 32.5 95C33 82 42 68 60 68Z" fill="url(#blanketfort-biscuit-b)" ${O}/>
            <path d="M60 79C69 79 73 87 72.6 95.6C72.2 103.4 47.8 103.4 47.4 95.6C47 87 51 79 60 79Z" fill="#F1DDBD"/>
            ${sew("M60.4 80V101", "#B98350", 1.5, "2.6 2.4")}${line("M56.8 85.4L63.6 87M57 91.6L64 91.2M56.8 97.4L63.4 98.4", "#C75B4B", 1.5)}
            ${line("M36.8 94Q37.4 86.6 41.6 81.6", "#F2CB98", 2.6)}
            <ellipse cx="39.5" cy="104.5" rx="11.4" ry="8" transform="rotate(-10 39.5 104.5)" fill="#B98350" ${O}/><ellipse cx="80.5" cy="104.5" rx="11.4" ry="8" transform="rotate(10 80.5 104.5)" fill="#B98350" ${O}/>
            <ellipse cx="39.5" cy="105" rx="6.4" ry="4.4" transform="rotate(-10 39.5 105)" fill="#F1DDBD"/>
            <path d="M73.4 101.6Q80 99 87.4 102.2Q88.6 106 85.4 109Q79.6 110.4 74.4 108.2Q72 105 73.4 101.6Z" fill="#6F95AE"/>${line("M76.6 101.6L77 108.4M80.4 101L80.6 109.2M84.2 101.6L84 108.8", "#4F7690", 1)}${sew("M73.4 101.6Q80 99 87.4 102.2Q88.6 106 85.4 109Q79.6 110.4 74.4 108.2Q72 105 73.4 101.6Z", "#FFF6E2", 1, "1.8 2")}`,
          armL: {svg: `<ellipse cx="34.6" cy="90.6" rx="6.6" ry="9.8" transform="rotate(24 34.6 90.6)" fill="#C58E58" ${O}/><ellipse cx="32.8" cy="94.6" rx="3.2" ry="3.4" fill="#F1DDBD"/>`, pivot: [40.4, 82.6]},
          armR: {svg: `<ellipse cx="85.4" cy="90.6" rx="6.6" ry="9.8" transform="rotate(-24 85.4 90.6)" fill="#C58E58" ${O}/><ellipse cx="87.2" cy="94.6" rx="3.2" ry="3.4" fill="#F1DDBD"/>`, pivot: [79.6, 82.6]},
          earL: {svg: `<circle cx="36" cy="35.6" r="10.4" fill="#C58E58" ${O}/><circle cx="36.6" cy="36.4" r="5.6" fill="#F1DDBD"/>`, pivot: [42, 41]},
          earR: {svg: `<path d="M75.6 33C76.4 25.6 84.4 23.6 90.2 27.4C96.8 31.6 97 41 91 45.4C86 48.6 77.6 46.6 75.8 41Z" fill="#C75B4B" ${O}/><path d="M80.8 35C81.6 30.8 86.2 30.2 89 32.6C92 35.4 91 40.4 87.6 41.8C84 42.8 80.2 40 80.8 35Z" fill="#F7D9B0"/>${sew("M79 29.6Q85 25.6 91 30Q95.4 34.6 92.6 41.4", "#FFF1D6", 1.1, "2 2.2")}`, pivot: [78, 42]},
          head: `${RG("blanketfort-biscuit-h", [[0, "#ECBE86"], [0.65, "#D6A066"], [1, "#B9814C"]], 0.42, 0.32, 0.8)}
            <path d="M60 29.5C80 29 91.5 40.4 90.8 55C90 70 78 78.4 60 78.4C42 78.4 30 70 29.2 55C28.5 40.4 40 30 60 29.5Z" fill="url(#blanketfort-biscuit-h)" ${O}/>
            <path d="M60 55.4C67.4 55.4 73.6 59.4 73.6 65.2C73.6 71.4 67.4 75.2 60 75.2C52.6 75.2 46.4 71.4 46.4 65.2C46.4 59.4 52.6 55.4 60 55.4Z" fill="#F7E8CC"/>
            ${sew("M60 32.4L60 41.6", "#A46C3A", 1.4, "2.4 2.4")}
            ${line("M39.6 43.6Q43.6 38 50.6 35.6", "#F9DDB2", 3)}`,
          face: `<path d="M55.2 60.4Q60 58 64.8 60.4Q64.2 65 60 66Q55.8 65 55.2 60.4Z" fill="#4A2A22"/><ellipse cx="58.4" cy="61.2" rx="1.5" ry=".8" fill="#fff" opacity=".8"/>`
        },
        eyes: {lx: 47.6, rx: 72.4, y: 52.4, r: 4.8, style: "sparkle", color: "#33201C"},
        mouth: {x: 60, y: 68.8, w: 3, style: "cat", color: "#4A2A22"},
        cheeks: {lx: 38.6, rx: 81.4, y: 62, w: 4.6, h: 2.8, color: "#F2857A"},
        anchors: {top: [60, 30, 0.98, 0], neck: [60, 83.2, 0.98, 0, 48, 66], chest: [60, 87, 0.55], back: [86, 86, 0.85], hands: [60, 97, 0.88]},
        lines: {
          tap: ["I saved you the good pillow.", "One of my feet is an old curtain. I like it.", "Start with the page on top. I'll hold the flashlight.", "My red ear hears you turning pages.", "You read, I'll guard the popcorn.", "Four sets of stitches and I still sit up straight.", "That last bit was hard and you did it anyway.", "Lean on me if the pillows slide."],
          pet: ["Oh, that's the spot. Watch the stitches.", "Mmm. Careful, I leak a little stuffing."],
          hello: ["There you are! Come in, watch out for the broom.", "Hi! I kept your place warm."],
          morning: ["Good morning! The quilt is glowing already.", "Morning. Want to eat toast in here?"],
          night: ["It's late. The flashlight can go off now.", "Goodnight. I'll sleep right by the books."],
          focus: ["I'll sit here with you till you're done.", "Quiet in the fort. Here we go."],
          done: ["All finished! That's worth popcorn.", "You did it. Big soft hug."],
          task: ["Done! Hooray!", "Good, that one's off the list.", "Another one! Paws up!", "Checked it off. Nice work."],
          break: ["Break time. Crawl out and stretch.", "Go get a drink. I'll watch the fort."]
        }
      },
      {
        id: "blanketfort-tuft", name: "Tuft", kind: "Couch Pillow", pose: "stand", wearColor: "#3F607D", scarfOverArms: true,
        bio: "The corduroy pillow that holds up the back wall. Has never once stayed on the couch.",
        idle: ["bounce", "sway", "wave"], cheer: "bounce",
        parts: {
          back: `${[[21.4, 42.4, -45], [98.6, 42.4, 45], [21.4, 101, -128], [98.6, 101, 128]].map(([x, y, a]) => `<g transform="translate(${x} ${y}) rotate(${a})"><path d="M-2.8 0C-4 -3 -4.8 -6.4 -4.4 -10Q0 -11.6 4.4 -10C4.8 -6.4 4 -3 2.8 0Z" fill="#C75B4B" ${OW(2.4)}/><path d="M-1.4 -5L-1.8 -9M1.2 -5L1.6 -9" stroke="#8F352C" stroke-width="1.1" stroke-linecap="round"/></g>`).join("")}`,
          feet: `<ellipse cx="46" cy="107.4" rx="8.4" ry="4.8" fill="#D6963C" ${O}/><ellipse cx="74" cy="107.4" rx="8.4" ry="4.8" fill="#D6963C" ${O}/>`,
          body: `${RG("blanketfort-tuft-b", [[0, "#F9D88A"], [0.6, "#EDB955"], [1, "#CE8F35"]], 0.42, 0.32, 0.78)}
            <clipPath id="blanketfort-tuft-c"><path d="M27 41.4C38 38.6 49 37.4 60 37.4C71 37.4 82 38.6 93 41.4C97.6 39.4 101.6 42.8 99.6 47.4C101.8 55.4 102.4 63 102.4 71.4C102.4 80 101.8 88 99.6 96C101.6 100.6 97.6 104 93 102C82 104.8 71 105.6 60 105.6C49 105.6 38 104.8 27 102C22.4 104 18.4 100.6 20.4 96C18.2 88 17.6 80 17.6 71.4C17.6 63 18.2 55.4 20.4 47.4C18.4 42.8 22.4 39.4 27 41.4Z"/></clipPath>
            <path d="M27 41.4C38 38.6 49 37.4 60 37.4C71 37.4 82 38.6 93 41.4C97.6 39.4 101.6 42.8 99.6 47.4C101.8 55.4 102.4 63 102.4 71.4C102.4 80 101.8 88 99.6 96C101.6 100.6 97.6 104 93 102C82 104.8 71 105.6 60 105.6C49 105.6 38 104.8 27 102C22.4 104 18.4 100.6 20.4 96C18.2 88 17.6 80 17.6 71.4C17.6 63 18.2 55.4 20.4 47.4C18.4 42.8 22.4 39.4 27 41.4Z" fill="url(#blanketfort-tuft-b)"/>
            <g clip-path="url(#blanketfort-tuft-c)">${Array.from({length: 13}, (_, i) => { const t = (i - 6) / 6, a = 60 + t * 33, b = 60 + t * 39; return `<path d="M${a.toFixed(1)} 37Q${b.toFixed(1)} 71 ${a.toFixed(1)} 107" fill="none" stroke="#C98A33" stroke-width="1.1" opacity=".42"/>`; }).join("")}
            <path d="M79 87L108 82L110 112L82 110Z" fill="#6F95AE"/>${[[86.4, 95], [94, 91.6], [92, 101]].map(([x, y]) => `<path d="M${x} ${y}q1.6 -3 0 -5M${x} ${y - 1.6}l-2.4 -1.4M${x + .4} ${y - 2}l2.4 -1.6" fill="none" stroke="#F5EAD3" stroke-width="1.1" stroke-linecap="round"/>`).join("")}${sew("M81.4 108L79 87L108 82", "#FFF6E2", 1.3)}</g>
            <path d="M27 41.4C38 38.6 49 37.4 60 37.4C71 37.4 82 38.6 93 41.4C97.6 39.4 101.6 42.8 99.6 47.4C101.8 55.4 102.4 63 102.4 71.4C102.4 80 101.8 88 99.6 96C101.6 100.6 97.6 104 93 102C82 104.8 71 105.6 60 105.6C49 105.6 38 104.8 27 102C22.4 104 18.4 100.6 20.4 96C18.2 88 17.6 80 17.6 71.4C17.6 63 18.2 55.4 20.4 47.4C18.4 42.8 22.4 39.4 27 41.4Z" fill="none" stroke="#2B2233" stroke-width="6.4"/>
            <path d="M27 41.4C38 38.6 49 37.4 60 37.4C71 37.4 82 38.6 93 41.4C97.6 39.4 101.6 42.8 99.6 47.4C101.8 55.4 102.4 63 102.4 71.4C102.4 80 101.8 88 99.6 96C101.6 100.6 97.6 104 93 102C82 104.8 71 105.6 60 105.6C49 105.6 38 104.8 27 102C22.4 104 18.4 100.6 20.4 96C18.2 88 17.6 80 17.6 71.4C17.6 63 18.2 55.4 20.4 47.4C18.4 42.8 22.4 39.4 27 41.4Z" fill="none" stroke="#D8705C" stroke-width="2.2"/>
            ${line("M28.4 56.6Q29.6 49.4 36.4 46.8", "#FFF0C4", 3.4)}`,
          armL: {svg: `<ellipse cx="18.4" cy="82.4" rx="5.6" ry="8.4" transform="rotate(38 18.4 82.4)" fill="#E9B04C" ${O}/>`, pivot: [23.6, 77.4]},
          armR: {svg: `<ellipse cx="101.6" cy="82.4" rx="5.6" ry="8.4" transform="rotate(-38 101.6 82.4)" fill="#E9B04C" ${O}/>`, pivot: [96.4, 77.4]}
        },
        eyes: {lx: 47.6, rx: 72.4, y: 62.4, r: 5.6, style: "sparkle", color: "#33201C"},
        mouth: {x: 60, y: 72.4, w: 3.8, color: "#33201C"},
        cheeks: {lx: 37.6, rx: 82.4, y: 71.6, w: 5, h: 3, color: "#F0776A"},
        anchors: {top: [60, 38, 1, 0], neck: [60, 84.4, 0.9, 0, 80, 84], chest: [60, 90, 0.6], back: [97, 76, 0.8], hands: [60, 98, 0.88]},
        lines: {
          tap: ["Sit down, there's room. There's always room.", "I'm holding up the back wall right now. No big deal.", "Fluff me up and we'll do one more page.", "Corduroy makes a nice noise when you think hard.", "You can put the heavy book on me.", "My blue corner used to be somebody's pajamas.", "Comfy? Good. Let's read the next bit.", "I found a crayon behind me. It's yours if you need it."],
          pet: ["Hey, that fluffed me right up!", "Again, but on the left corner."],
          hello: ["You're back! I kept your dent.", "Hello! Pick a spot and get cozy."],
          morning: ["Good morning! Give me a shake and let's start.", "Up already? I'm still a bit flat."],
          night: ["It's late. I'm good for naps too, you know.", "Goodnight. Fluff me up and close your eyes."],
          focus: ["Settled in. I won't move an inch.", "I've got your back. Go ahead."],
          done: ["That was a long sit! Well done.", "Finished! Throw me in the air!"],
          task: ["Done! Boing!", "Off the list! Nice.", "One more down. Comfy work.", "Yes! All set."],
          break: ["Up you go! Shake out your legs.", "Take five. I'll keep your spot warm."]
        }
      },
      {
        id: "blanketfort-argyle", name: "Argyle", kind: "Sock Puppet Dragon", pose: "stand", wearColor: "#D8705C", hatTop: true, scarfOverArms: true,
        bio: "Made from a green sock after the other one went missing. Takes guarding the fort very seriously.",
        idle: ["tailSwish", "wingFlutter", "headTilt"], cheer: "wingFlutter",
        neck: [60, 76],
        parts: {
          tail: {svg: `<path d="M98.4 103.4L100.4 96.6L104.8 100.6L107.6 94.2L110 100.6" fill="#D8705C" ${OW(2.4)}/><path d="M78 105.4C88 107.6 100 106.4 105.4 100.6C107.2 98.6 108 96.4 109.8 94.4C114.6 97 115.2 103.6 111 107.6C104.6 113.6 88 113 78 111Z" fill="#7DAE70" ${O}/><path d="M111 97L104.2 93.4L112 83L117 94.8Z" fill="#EDB65A" ${OW(2.4)}/>`, pivot: [82, 108]},
          wingL: {svg: `<path d="M41 86C36 71 27 59.6 13.6 55.4C15 60 14.2 62.6 10.4 66C15.6 66.8 17.4 69.4 16.6 74.4C21.4 73.4 24.4 75.4 25.6 80C30 78 35.4 82 41 90Z" fill="#8DB3CA" ${O}/>${sew("M37 82.4Q30 68 18 60", "#F7F1E2", 1.3)}`, pivot: [41, 88]},
          wingR: {svg: `<path d="M79 86C84 71 93 59.6 106.4 55.4C105 60 105.8 62.6 109.6 66C104.4 66.8 102.6 69.4 103.4 74.4C98.6 73.4 95.6 75.4 94.4 80C90 78 84.6 82 79 90Z" fill="#8DB3CA" ${O}/>${sew("M83 82.4Q90 68 102 60", "#F7F1E2", 1.3)}`, pivot: [79, 88]},
          body: `${LG("blanketfort-argyle-b", [[0, "#93C083"], [1, "#6A9B63"]])}
            <path d="M60 68C74 68 82 76 84 88L86 101C78 105 42 105 34 101L36 88C38 76 46 68 60 68Z" fill="url(#blanketfort-argyle-b)" ${O}/>
            <path d="M60 82L67.4 91L60 100L52.6 91Z" fill="#F6E7C4"/><path d="M45 84.6L51 92L45 99.6L39.4 92ZM75 84.6L80.6 92L75 99.6L69 92Z" fill="#4F7F4E"/>${sew("M42 80.6L58 100.4M78 80.6L62 100.4M52 80.6L38.6 97M68 80.6L81.4 97", "#F6E7C4", 1, "2.4 2.2")}
            <path d="M32.4 98.6Q60 104.6 87.6 98.6Q90 98.4 90 101L90.4 107.6Q90.4 109.8 88 110.2Q60 113.4 32 110.2Q29.6 109.8 29.6 107.6L30 101Q30 98.4 32.4 98.6Z" fill="#F6E7C4" ${O}/>
            ${Array.from({length: 10}, (_, i) => `<path d="M${(35.4 + i * 5.5).toFixed(1)} ${(101.6 + 2 * (1 - Math.pow((i - 4.5) / 5, 2))).toFixed(1)}V${(107.6 + 1.2 * (1 - Math.pow((i - 4.5) / 5, 2))).toFixed(1)}" stroke="#CDB487" stroke-width="1.5" stroke-linecap="round"/>`).join("")}
            <path d="M31.6 104.4Q60 109.4 88.4 104.4" fill="none" stroke="#D8705C" stroke-width="2.2"/>`,
          armL: {svg: `<ellipse cx="33.6" cy="90.4" rx="5.4" ry="8.2" transform="rotate(34 33.6 90.4)" fill="#83B377" ${O}/>`, pivot: [38.4, 84.6]},
          armR: {svg: `<ellipse cx="86.4" cy="90.4" rx="5.4" ry="8.2" transform="rotate(-34 86.4 90.4)" fill="#83B377" ${O}/>`, pivot: [81.6, 84.6]},
          earL: {svg: `<path d="M37 36C32 31 29.6 24.6 31 16.6C39 18 46.4 22 49.4 29.4Z" fill="#EDB65A" ${O}/>${sew("M38.6 32.4Q35 27.4 34.6 21.6", "#FFF3D0", 1.2, "2 2.2")}`, pivot: [43, 34]},
          earR: {svg: `<path d="M83 36C88 31 90.4 24.6 89 16.6C81 18 73.6 22 70.6 29.4Z" fill="#EDB65A" ${O}/>${sew("M81.4 32.4Q85 27.4 85.4 21.6", "#FFF3D0", 1.2, "2 2.2")}`, pivot: [77, 34]},
          head: `${RG("blanketfort-argyle-h", [[0, "#B4D9A0"], [0.6, "#8FBF80"], [1, "#6D9F66"]], 0.42, 0.3, 0.85)}${LG("blanketfort-argyle-t", [[0, "#F5CF78"], [1, "#DDA03E"]])}
            <clipPath id="blanketfort-argyle-c"><path d="M60 26.4C78 26.4 88 36.6 88 49.4C88 55 91.6 58.4 91.6 65C91.6 75.4 78 80.6 60 80.6C42 80.6 28.4 75.4 28.4 65C28.4 58.4 32 55 32 49.4C32 36.6 42 26.4 60 26.4Z"/></clipPath>
            <path d="M60 26.4C78 26.4 88 36.6 88 49.4C88 55 91.6 58.4 91.6 65C91.6 75.4 78 80.6 60 80.6C42 80.6 28.4 75.4 28.4 65C28.4 58.4 32 55 32 49.4C32 36.6 42 26.4 60 26.4Z" fill="url(#blanketfort-argyle-h)"/>
            <g clip-path="url(#blanketfort-argyle-c)"><path d="M24 66C36 56 46 57.4 60 57.4C74 57.4 84 56 96 66V84H24Z" fill="url(#blanketfort-argyle-t)"/>${sew("M26 67.4C37 58.6 46.6 60 60 60C73.4 60 83 58.6 94 67.4", "#B47A28", 1.3)}</g>
            <path d="M60 26.4C78 26.4 88 36.6 88 49.4C88 55 91.6 58.4 91.6 65C91.6 75.4 78 80.6 60 80.6C42 80.6 28.4 75.4 28.4 65C28.4 58.4 32 55 32 49.4C32 36.6 42 26.4 60 26.4Z" fill="none" ${O}/>
            ${line("M39.4 41.6Q42.6 35.4 49.6 32.6", "#DDF0CC", 3)}`,
          face: `<ellipse cx="52.4" cy="65.4" rx="2" ry="1.5" transform="rotate(14 52.4 65.4)" fill="#8A4A24"/><ellipse cx="67.6" cy="65.4" rx="2" ry="1.5" transform="rotate(-14 67.6 65.4)" fill="#8A4A24"/>`,
          top: {svg: `<path d="M49.4 27.4C48.6 22.6 50 18.6 53.4 15.6C55.4 18 56.2 20 56.4 22C57 17 59.6 12.6 64 9.6C65.6 13.4 65.8 17 65.2 20.4C67 18.4 69.4 17.2 72.2 17C72.8 21 72.2 24.6 70.6 27.8Q60 24.6 49.4 27.4Z" fill="#D8705C"/><path d="M49.4 27.4C48.6 22.6 50 18.6 53.4 15.6C55.4 18 56.2 20 56.4 22C57 17 59.6 12.6 64 9.6C65.6 13.4 65.8 17 65.2 20.4C67 18.4 69.4 17.2 72.2 17C72.8 21 72.2 24.6 70.6 27.8" fill="none" ${OW(2.6)}/>${line("M53.6 24.6Q53 21.6 54 19.4M61 24Q61 18.6 63 14.8M69 24.6Q70 22 70 20", "#A5402F", 1.1)}`, pivot: [60, 28]}
        },
        eyes: {lx: 48.4, rx: 71.6, y: 48.4, r: 5, style: "sparkle", color: "#2E2A24"},
        mouth: {x: 60, y: 71, w: 4, color: "#5A2E1C"},
        cheeks: {lx: 37.4, rx: 82.6, y: 58.6, w: 4.4, h: 2.7, color: "#F08A78"},
        anchors: {top: [60, 27, 0.98, 0], neck: [60, 85.6, 0.98, 0, 49, 76], chest: [60, 89, 0.55], back: [84, 84, 0.8], hands: [60, 96, 0.86]},
        lines: {
          tap: ["Rawr! Sorry, that was mostly lint.", "I guard this fort. And the snacks. Mostly the snacks.", "Your flashcards don't scare me one bit.", "My wings are felt. They still count.", "Want me to breathe fire on that hard question?", "I used to be a left sock. Look at me now.", "Hold the flashlight up and my shadow is huge!", "Two more pages, then we storm the kitchen."],
          pet: ["Hehe! That tickles right through the wool!", "Careful, my horns are only stitched on!"],
          hello: ["Halt! Oh, it's you! Come in, come in!", "You're back! What's the password? Never mind!"],
          morning: ["Good morning! I found a sunny patch on the floor.", "Morning! Dragons study best before cereal."],
          night: ["Yawn. My fire's gone out for tonight.", "Goodnight! I'll curl up in a slipper."],
          focus: ["Shh. Dragon on duty at the door.", "I'll keep the noise out. You read."],
          done: ["You did it! Victory lap around the couch!", "Finished! That deserves a real ROAR!"],
          task: ["Rawr! Done!", "Got that one! Chomp!", "Checked off! Wing flap!", "Another one beaten!"],
          break: ["Break! Flap your arms like wings.", "Snack time! I like the salty popcorn."]
        }
      }
    ]
  });
})();
