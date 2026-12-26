/* Study Companions, New Theme Ideas batch theatre (Study Fields) */
(() => {
  const {INK, O, OW, LG, RG} = COMP_KIT;
  const flip = s => `<g transform="translate(120 0) scale(-1 1)">${s}</g>`;

  /* Encore: a small house curtain on its rod, drawn back just enough to look out; two shoes show under the hem because somebody's standing behind it */
  const CUR = "M31 28H89Q91.6 28 91.4 31L89.6 66Q88.6 77 85 82.6Q89.6 92 97 101Q91.6 106.6 85.6 102.6Q79 108 72.4 104H47.6Q41 108 34.4 102.6Q28.4 106.6 23 101C30.4 92 31.4 88 35 82.6Q31.4 77 30.4 66L28.6 31Q28.4 28 31 28Z";
  const DRAPE = "M28 26H53Q50 46 43 60Q39.6 70 37.6 82.6Q42 92 47.6 104Q41 108 34.4 102.6Q28.4 106.6 20 101L34 82Q26 60 28 26Z", SWAG = "M28.6 30H91.4L90.8 40Q81 49.4 70.6 41.4Q60 51.6 49.4 41.4Q39 49.4 29.2 40Z", SW = "M29.2 40Q39 49.4 49.4 41.4Q60 51.6 70.6 41.4Q81 49.4 90.8 40";
  const tassel = `<path d="M31 80Q25 81 23.4 86" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/><path d="M31 80Q25 81 23.4 86" fill="none" stroke="#E0A63C" stroke-width="2.2" stroke-linecap="round"/><path d="M19.4 90L27.4 90.6L29 103.4Q24 105 17 102.6Z" fill="#E8B04A" ${O}/><path d="M22.4 94L21.6 100.6M25.4 94.4L25.6 101" stroke="#A9701E" stroke-width="1.4" stroke-linecap="round"/><circle cx="23.4" cy="88.4" r="4.2" fill="#F2C566" ${O}/>`;

  /* Cue: a mouse who works backstage. The flashlight lives in the curl of her tail, and a strip of glow tape holds the old nick in her ear together */
  const ear = `<circle cx="33.4" cy="38" r="13.6" fill="url(#theatre-cue-h)" ${O}/><circle cx="33.8" cy="38.6" r="8.2" fill="#F2A99A"/>`;

  /* Trunkett: a prop trunk with a round lid */
  const caster = x => `<path d="M${x - 5} 103.4H${x + 5}V107H${x - 5}Z" fill="#8F8577" ${OW(2.4)}/><circle cx="${x}" cy="109.6" r="4.8" fill="#4B3A30" ${O}/><circle cx="${x}" cy="109.6" r="1.5" fill="#D8D0C0"/>`;

  COMP_DATA.push({
    theme: "theatre",
    companions: [
      {
        id: "theatre-encore", name: "Encore", kind: "Velvet Curtain", pose: "stand", wearColor: "#14798D", scarfOverArms: true,
        bio: "The house curtain from a very small theater. He opens early because he likes to see who comes in.",
        idle: ["sway", "wave", "topBob"], cheer: "bounce",
        parts: {
          feet: `<path d="M41 103Q41 98 48 98H55Q57 104 56 110H40Q36.6 110 37 107Q38 103.6 41 103Z" fill="#5A3823" ${O}/><path d="M79 103Q79 98 72 98H65Q63 104 64 110H80Q83.4 110 83 107Q82 103.6 79 103Z" fill="#5A3823" ${O}/><path d="M41 105.4Q44 103.4 47 104.2M79 105.4Q76 103.4 73 104.2" fill="none" stroke="#A9764A" stroke-width="1.8" stroke-linecap="round"/>`,
          body: `${LG("theatre-encore-b", [[0, "#D94A73"], [0.55, "#C62B57"], [1, "#8F1A40"]])}<defs><clipPath id="theatre-encore-c"><path d="${CUR}"/></clipPath></defs>
            <path d="${CUR}" fill="#FFF1D6"/>
            <g clip-path="url(#theatre-encore-c)"><path d="M30 97.4H90V112H30Z" fill="#C98F52"/><path d="M30 97.4H90M52 98L50 108M68 98L70 108" stroke="#8C5D35" stroke-width="1.8"/>
              ${[1, -1].map(s => `<g transform="translate(${s > 0 ? 0 : 120} 0) scale(${s} 1)"><path d="${DRAPE}" fill="url(#theatre-encore-b)" stroke="${INK}" stroke-width="2.6"/><path d="M35 40Q36 64 36.4 82Q33 92 28 102L34 104Q39 92 38.6 82Q42 60 42 40Z" fill="#7A1136" opacity=".55"/><path d="M46.4 46Q43.6 56 40 64" fill="none" stroke="#7A1136" stroke-width="2.6" stroke-linecap="round" opacity=".6"/><path d="M32.6 48Q33 62 34.6 72" fill="none" stroke="#F08A72" stroke-width="2" stroke-linecap="round" opacity=".8"/></g>`).join("")}</g>
            <path d="M24 100.4Q28.6 104 34.4 100Q41 105.4 47 101.4M96 100.4Q91.4 104 85.6 100Q79 105.4 73 101.4" fill="none" stroke="#EAB44C" stroke-width="4" stroke-dasharray="2.2 1"/>
            <path d="${CUR}" fill="none" ${O}/>
            <path d="${SWAG}" fill="#CC3862" ${OW(2.6)}/><path d="M34 34.6Q41 40.4 47 36.4M54 35.4Q60.4 41.4 66.6 35.4M73.6 36.4Q80 40 86 34.4" fill="none" stroke="#7A1136" stroke-width="2.2" stroke-linecap="round" opacity=".6"/><path d="${SW}" fill="none" stroke="#8F5E1C" stroke-width="5"/><path d="${SW}" fill="none" stroke="#EAB44C" stroke-width="3.8" stroke-dasharray="2.2 1"/>
            <path d="M23.6 28H96.4" stroke="${INK}" stroke-width="8" stroke-linecap="round"/><path d="M23.6 28H96.4" stroke="#DDA23A" stroke-width="3.4" stroke-linecap="round"/><path d="M28 27H50" stroke="#FBE3A6" stroke-width="1.4" stroke-linecap="round"/><circle cx="21.6" cy="28" r="4.6" fill="#EAB44C" ${O}/><circle cx="98.4" cy="28" r="4.6" fill="#EAB44C" ${O}/>`,
          armL: {svg: tassel, pivot: [31, 80]},
          armR: {svg: flip(tassel), pivot: [89, 80]}
        },
        eyes: {lx: 51, rx: 69, y: 63.4, r: 4.4, style: "sparkle", color: "#33130F"},
        mouth: {x: 60, y: 72.4, w: 3.2, color: "#33130F"},
        cheeks: {lx: 47.4, rx: 72.6, y: 70.4, w: 3.2, h: 2.1, color: "#FF9A86"},
        anchors: {top: [60, 27, 0.96], neck: [60, 81, 1, 0, 62, 84], chest: [60, 92, 0.52], back: [86, 84, 0.85], hands: [60, 96, 0.85]},
        lines: {
          tap: ["I can see row F from here. Someone left an umbrella.", "Want me to close for a bit? I can close for a bit.", "I've been rehearsing standing still.", "Velvet's heavier than it looks, you know.", "You could read it out loud. I won't tell the balcony.", "I had a moth once. We don't discuss it.", "Whenever you're ready. I open slowly on purpose.", "That line you just wrote sounded good from up here."],
          pet: ["Oh! Smooth it the other way, that's nicer.", "Careful, the fringe tickles."],
          hello: ["There you are. I held the curtain for you.", "Come in, come in! Your seat's still warm."],
          morning: ["Morning! The house lights are up and it smells like floor polish.", "Good morning. Nobody's here yet, so sit anywhere you like."],
          night: ["That's the last show for today. Lights off soon.", "I'm coming down now. Good night, you were great."],
          focus: ["Hush, everyone. They're working.", "I'll keep the noise on the other side."],
          done: ["Bravo! Take a bow, I mean it!", "They're standing up! Even the man in row C!"],
          task: ["Applause! Actual applause!", "And that's the end of that scene.", "Off it goes, stage left.", "Did you see that? I had the best view."],
          break: ["Fifteen minutes. The line in the lobby is short right now.", "Go stretch your legs. I'll flick the lights when it's time."]
        }
      },
      {
        id: "theatre-cue", name: "Cue", kind: "Stage Mouse", pose: "sit", wearColor: "#EFB845", scarfOverArms: true,
        bio: "Cue lives behind the ropes and knows every creaky board on the stage. The flashlight stays on until everyone has found the stairs.",
        idle: ["earTwitch", "tailSwish", "headTilt"], cheer: "hop",
        neck: [60, 78],
        parts: {
          tail: {svg: `<path d="M80 100Q98 103 103 92Q107 81 98 77Q91 75 90.6 82Q91 87 97 86" fill="none" stroke="${INK}" stroke-width="7.6" stroke-linecap="round"/><g transform="rotate(24 97 74)"><path d="M92.4 72H101.6V90Q97 92.6 92.4 90Z" fill="#1F8CA3" ${O}/><path d="M90 62.4H104L101.6 72H92.4Z" fill="#D8D0C0" ${O}/><path d="M90 62.4Q97 58.6 104 62.4Q97 65.4 90 62.4Z" fill="#FFE9A8" ${OW(2.2)}/><path d="M95 76V83" stroke="#8FE0EA" stroke-width="1.8" stroke-linecap="round"/></g><path d="M80 100Q98 103 103 92Q107 81 98 77Q91 75 90.6 82Q91 87 97 86" fill="none" stroke="#EE9F90" stroke-width="3.6" stroke-linecap="round"/>`, pivot: [80, 100]},
          earL: {svg: ear, pivot: [40, 47]},
          earR: {svg: `${flip(ear)}<path d="M91.6 25.4L96.4 30.4L93 34.4" fill="none" stroke="${INK}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/><path d="M86.4 28L98.4 36.6L95.4 40.4L83.6 31.8Z" fill="#8FE0EA" ${OW(2)}/>`, pivot: [80, 47]},
          body: `${LG("theatre-cue-b", [[0, "#B49A86"], [1, "#8D7360"]])}
            <path d="M60 68C80.4 68 86 82 86.6 94C87 106 78 111 60 111C42 111 33 106 33.4 94C34 82 39.6 68 60 68Z" fill="url(#theatre-cue-b)" ${O}/><path d="M60 78C69 78 73.6 88 73 98C72.4 106.4 47.6 106.4 47 98C46.4 88 51 78 60 78Z" fill="#F7E6D0"/>
            <ellipse cx="46" cy="109" rx="7.6" ry="4" fill="#F2A99A" ${O}/><ellipse cx="74" cy="109" rx="7.6" ry="4" fill="#F2A99A" ${O}/><path d="M37.4 92Q39 85.4 43 81.4" fill="none" stroke="#E0CBB6" stroke-width="2.4" stroke-linecap="round" opacity=".8"/>`,
          armL: {svg: `<ellipse cx="38" cy="93" rx="5" ry="7.4" transform="rotate(24 38 93)" fill="#A98E79" ${O}/><path d="M33.4 97.4Q35 100 38 99" fill="none" stroke="#F2A99A" stroke-width="2.6" stroke-linecap="round"/>`, pivot: [42, 87]},
          armR: {svg: `<ellipse cx="82" cy="93" rx="5" ry="7.4" transform="rotate(-24 82 93)" fill="#A98E79" ${O}/><path d="M86.6 97.4Q85 100 82 99" fill="none" stroke="#F2A99A" stroke-width="2.6" stroke-linecap="round"/>`, pivot: [78, 87]},
          head: `${RG("theatre-cue-h", [[0, "#CBB29C"], [0.65, "#B1957F"], [1, "#8D7360"]], 0.42, 0.3, 0.8)}
            <path d="M60 30C78 30 88.6 42 88.6 55.4C88.6 69 77 78.6 60 78.6C43 78.6 31.4 69 31.4 55.4C31.4 42 42 30 60 30Z" fill="url(#theatre-cue-h)" ${O}/><path d="M60 57.6C70 57.6 77.6 62 77.6 67.6C77.6 73.4 70 76.6 60 76.6C50 76.6 42.4 73.4 42.4 67.6C42.4 62 50 57.6 60 57.6Z" fill="#F7E6D0"/>
            <path d="M41.4 42.6Q45.6 37 52.4 35.2" fill="none" stroke="#F0DFCE" stroke-width="2.8" stroke-linecap="round" opacity=".9"/>`,
          face: `<path d="M55.6 60.4Q60 57.6 64.4 60.4Q64 64.6 60 65.6Q56 64.6 55.6 60.4Z" fill="#E77F72" ${OW(2)}/><path d="M38.6 65.4L30 63.6M39 69L31 70.2M81.4 65.4L90 63.6M81 69L89 70.2" stroke="${INK}" stroke-width="1.5" stroke-linecap="round"/>`
        },
        eyes: {lx: 48.2, rx: 71.8, y: 53.6, r: 4.8, style: "sparkle", color: "#2A1A14"},
        mouth: {x: 60, y: 69.4, w: 3, color: "#2A1A14", style: "cat"},
        cheeks: {lx: 40.4, rx: 79.6, y: 61.4, w: 3.8, h: 2.4, color: "#F2958A"},
        anchors: {top: [60, 30.4, 0.88], neck: [60, 82, 0.94, 0, 45, 66], chest: [60, 94, 0.56], back: [84, 88, 0.8], hands: [60, 100, 0.85]},
        lines: {
          tap: ["Stand by. And... go!", "Watch the third board. It squeaks.", "I put tape on the floor where you're supposed to sit.", "I've moved the castle twice today. By myself.", "Psst. You're doing fine, nobody's looking.", "If you hear scratching, that's me and the crackers.", "Everything's ready on my side. How's yours?", "Need more light? I've got a flashlight."],
          pet: ["Eep! Not while I'm holding the flashlight.", "Mmm. Behind the taped ear, please."],
          hello: ["You're on in five. No rush.", "Oh good, you're here. I kept your chair."],
          morning: ["Morning! I swept. There was so much confetti.", "First one in gets the good chair. It's you."],
          night: ["Show's over. I'll check the doors, you go to bed.", "Follow my flashlight, the stairs are this way."],
          focus: ["Quiet backstage, please.", "I'm sitting on my tail so it won't knock anything over."],
          done: ["Every cue on time! I checked them all off.", "That's the whole show. I'll get the broom."],
          task: ["Go! Yes! Done!", "Check. Next page.", "Clean exit.", "I wrote that one down in the book."],
          break: ["There's tea by the sink. Watch the wet paint.", "Put your feet up, I'll watch the ropes."]
        }
      },
      {
        id: "theatre-trunkett", name: "Trunkett", kind: "Prop Trunk", pose: "stand", wearColor: "#D23A64",
        bio: "Trunkett has been on tour for thirty years, mostly in the back of a van. He knows where everything is except one glove.",
        idle: ["headTilt", "bounce", "wave"], cheer: "hop",
        neck: [60, 77],
        parts: {
          back: {svg: `<g transform="rotate(38 88 78)"><path d="M84.8 82V54H91.2V82Z" fill="#CBC4B6" ${O}/><path d="M86.8 80V56" stroke="#fff" stroke-width="1.6" opacity=".8"/><path d="M78.4 50.4H97.6Q99.6 50.4 99.6 53T97.6 55.6H78.4Q76.4 55.6 76.4 53T78.4 50.4Z" fill="#E8B04A" ${O}/><path d="M85 38H91V50.4H85Z" fill="#7A2A26" ${O}/><path d="M85.6 42L90.4 43.6M85.6 46L90.4 47.6" stroke="#C0665A" stroke-width="1.4"/><circle cx="88" cy="35" r="4.4" fill="#F2C566" ${O}/></g>`, pivot: [87, 76]},
          feet: `${caster(42)}${caster(78)}`,
          armL: {svg: `<path d="M34 86Q22 85 21.6 91.6Q22 98 34 96.6" fill="none" stroke="${INK}" stroke-width="7.4" stroke-linecap="round"/><path d="M34 86Q22 85 21.6 91.6Q22 98 34 96.6" fill="none" stroke="#7A4A2C" stroke-width="3" stroke-linecap="round"/><path d="M23 97L18.6 101" stroke="${INK}" stroke-width="1.8"/><path d="M19.6 98.6L24 104.6L16.6 111L10.4 108.4L11.4 104Z" fill="#F8EDD2" ${OW(2.4)}/><circle cx="19" cy="102" r="1.2" fill="${INK}"/><path d="M14 106.6L18.4 103.6" stroke="#D23A64" stroke-width="1.6" stroke-linecap="round" transform="translate(1.6 1.8)"/>`, pivot: [33, 90]},
          armR: {svg: `<path d="M86 86Q98 85 98.4 91.6Q98 98 86 96.6" fill="none" stroke="${INK}" stroke-width="7.4" stroke-linecap="round"/><path d="M86 86Q98 85 98.4 91.6Q98 98 86 96.6" fill="none" stroke="#7A4A2C" stroke-width="3" stroke-linecap="round"/>`, pivot: [87, 90]},
          body: `${LG("theatre-trunkett-b", [[0, "#B8743C"], [1, "#8A4F28"]])}
            <path d="M33.4 74H86.6Q88 74 88 76L87 102.6Q87 105 84.6 105H35.4Q33 105 33 102.6L32 76Q32 74 33.4 74Z" fill="url(#theatre-trunkett-b)" ${O}/><path d="M33.8 75.4H86.2V80Q60 83 33.8 80Z" fill="#3A2014"/>
            <path d="M42 84.6L74 85.4M48 99.4L83 98.6" stroke="#D69A60" stroke-width="1.6" stroke-linecap="round" opacity=".8"/>
            <path d="M34.6 103.4V93.4L44 103.4ZM85.4 103.4V93.4L76 103.4Z" fill="#E8B04A" ${OW(2)}/>`,
          head: `${LG("theatre-trunkett-h", [[0, "#D08C4E"], [0.7, "#B06A34"], [1, "#96572C"]])}
            <path d="M28 74V52C28 37 40 29.6 60 29.6C80 29.6 92 37 92 52V74Q92 77 89 77H31Q28 77 28 74Z" fill="url(#theatre-trunkett-h)" ${O}/>
            <path d="M35 36.8Q38.4 34 42.4 32.6V75.4H35ZM85 36.8Q81.6 34 77.6 32.6V75.4H85Z" fill="#6B4026"/><path d="M36.8 42V46M36.8 66V70M83.2 42V46M83.2 66V70" stroke="#E8B04A" stroke-width="2.6" stroke-linecap="round"/>
            <path d="M29.4 70.4H90.6V74Q90.6 75.6 89 75.6H31Q29.4 75.6 29.4 74Z" fill="#E8B04A"/><path d="M29.6 70H90.4" stroke="#8F5E1C" stroke-width="1.6"/>
            <path d="M46.6 36.4Q55 34 65 34.6" fill="none" stroke="#F4C48C" stroke-width="3" stroke-linecap="round" opacity=".9"/><path d="M47 42.4L58 41.6M66 40.4L73 41.4" stroke="#96572C" stroke-width="1.6" stroke-linecap="round"/>`
        },
        eyes: {lx: 50.4, rx: 69.6, y: 54, r: 4.6, style: "sparkle", color: "#2A140A"},
        mouth: {x: 60, y: 63, w: 3.4, color: "#2A140A"},
        cheeks: {lx: 46.4, rx: 73.6, y: 61.4, w: 3.4, h: 2.2, color: "#FF8E6E"},
        anchors: {top: [60, 30.4, 0.98], neck: [60, 82, 0.95, 0, 62, 74], chest: [60, 92.4, 0.56], back: [86, 88, 0.8], hands: [60, 92, 0.85]},
        lines: {
          tap: ["I've got a crown in here somewhere. Hang on.", "I had two gloves once. Now I've got one glove.", "Put your worries in, I'll sit on the lid.", "My left wheel sticks. Push gently.", "Somebody once packed me with a sandwich still inside. Once.", "You need a hat for this. I always say that.", "I've been to forty towns and seen the back door of each one.", "Don't mind the sword. It's rubber."],
          pet: ["Watch your fingers, that latch snaps!", "Ooh, a polish. It's been years."],
          hello: ["Unpack your things, there's room next to me.", "Hello again! I found a glove. Not the one we need."],
          morning: ["Good morning! My hinges are a little stiff. Yours?", "Up we go. Lots to unpack today."],
          night: ["Lid down, latch shut. Sleep well.", "Put your books in here till tomorrow."],
          focus: ["Not a rattle out of me.", "Lid closed. Keep going."],
          done: ["Well, that's all packed away!", "I'd throw my hat up, but I'd have to find it."],
          task: ["In it goes. Clunk!", "One less thing to carry.", "Latched!", "Stamped and labeled."],
          break: ["Sit on me for a minute. I'm built for it.", "Have a drink of water. Crowns off."]
        }
      }
    ]
  });
})();
