/* ===== module: 98-comp-snowriver.js ===== */
/* Study Companions, New Theme Ideas */
(() => {
  const {INK, O, OW, LG, RG} = COMP_KIT;
  const O2 = OW(2.2);
  // a row of soft snow scallops sitting on an edge from x0 to x1 at y, each bump w wide
  const scallops = (x0, x1, y, w, h) => { let d = `M${x0} ${y}`; for (let x = x0; x < x1 - 0.1; x += w) d += `Q${x + w / 2} ${y - h} ${Math.min(x + w, x1)} ${y}`; return d; };

  COMP_DATA.push({
    theme: "snowriver",
    companions: [
      {
        id: "snowriver-rill", name: "Rill", kind: "Mallard Drake", pose: "stand", wearColor: "#C8463A",
        bio: "A lone mallard who paddles the quiet river and keeps you company.",
        idle: ["waddle", "headTilt", "tailSwish"], cheer: "wingFlutter",
        neck: [60, 72],
        parts: {
          tail: {svg: `<path d="M82 80Q93 77 99 70Q98 83 87 91Z" fill="#EEF0F2" ${O}/><path d="M89 78.4Q93.6 68 88 65.6Q84 65 85.4 69.4" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>`, pivot: [85, 86]},
          feet: `<path d="M48 100L40 109.4Q39.6 111.6 42 111.2L45 110L48 112L51 110L54 111.2Q56.4 111.6 56 109.4Z" fill="#F29A3A" ${OW(2)}/><path d="M72 100L64 109.4Q63.6 111.6 66 111.2L69 110L72 112L75 110L78 111.2Q80.4 111.6 80 109.4Z" fill="#F29A3A" ${OW(2)}/>`,
          body: `${RG("snowriver-rill-b", [[0, "#F2F3F4"], [0.6, "#CFD4D8"], [1, "#A4ACB3"]], 0.45, 0.35, 0.75)}${LG("snowriver-rill-c", [[0, "#9A5638"], [1, "#6A3222"]])}
            <path d="M60 66C78 66 88 78 88 89C88 99 77 104 60 104C43 104 32 99 32 89C32 78 42 66 60 66Z" fill="url(#snowriver-rill-b)" ${O}/>
            <path d="M60 68C70 68 76.6 74 78 81.4C72.6 86.4 66.4 88.4 60 88.4C53.6 88.4 47.4 86.4 42 81.4C43.4 74 50 68 60 68Z" fill="url(#snowriver-rill-c)" ${OW(2)}/>
            <path d="M48 75Q52 71 57 70.4" fill="none" stroke="#C88660" stroke-width="2" stroke-linecap="round" opacity=".8"/>
            <path d="M44.6 71.6Q60 78.4 75.4 71.6" fill="none" stroke="${INK}" stroke-width="5.4" stroke-linecap="round"/><path d="M44.6 71.6Q60 78.4 75.4 71.6" fill="none" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round"/>
            <path d="M46 95Q60 100 74 95" fill="none" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round" opacity=".7"/>`,
          armL: {svg: `<path d="M39 78C30.6 82 27.4 92 31 99C38.4 100 44.4 93 46 84Z" fill="#8E857B" ${O}/><path d="M33.6 88.6Q38.6 89 42.8 85.6L41.6 91.2Q37.6 94 33.4 93Z" fill="#3B62C4" stroke="#FFFFFF" stroke-width="1.2" stroke-linejoin="round"/><path d="M31.6 97.6Q36 98.6 40.4 95.6" fill="none" stroke="#5E564E" stroke-width="1.6" stroke-linecap="round"/>`, pivot: [42, 80]},
          armR: {svg: `<path d="M81 78C89.4 82 92.6 92 89 99C81.6 100 75.6 93 74 84Z" fill="#8E857B" ${O}/><path d="M86.4 88.6Q81.4 89 77.2 85.6L78.4 91.2Q82.4 94 86.6 93Z" fill="#3B62C4" stroke="#FFFFFF" stroke-width="1.2" stroke-linejoin="round"/><path d="M88.4 97.6Q84 98.6 79.6 95.6" fill="none" stroke="#5E564E" stroke-width="1.6" stroke-linecap="round"/>`, pivot: [78, 80]},
          head: `${RG("snowriver-rill-h", [[0, "#5DB07E"], [0.6, "#2F7E54"], [1, "#1C553A"]], 0.4, 0.32, 0.75)}
            <circle cx="60" cy="48" r="24" fill="url(#snowriver-rill-h)" ${O}/>
            <path d="M42 42Q45 32.6 54 29.4" fill="none" stroke="#A6E0BA" stroke-width="3" stroke-linecap="round" opacity=".8"/>
            <path d="M71 31Q79 36 81.6 45" fill="none" stroke="#6E86D8" stroke-width="2.6" stroke-linecap="round" opacity=".45"/>`
        },
        eyes: {lx: 50, rx: 70, y: 46, r: 4.4, style: "sparkle", color: "#0E1610"},
        mouths: {
          neutral: `<path d="M53.5 55.5Q60 52.5 66.5 55.5Q67.5 60 60 60.8Q52.5 60 53.5 55.5Z" fill="#E9C541" ${OW(2)}/><path d="M55.5 57.6Q60 58.8 64.5 57.6" fill="none" stroke="#B08A22" stroke-width="1.5" stroke-linecap="round"/><ellipse cx="60" cy="54.6" rx="1.8" ry=".8" fill="#3A3220"/>`,
          smile: `<path d="M53.5 55.3Q60 52.3 66.5 55.3Q67.8 60.5 60 61.2Q52.2 60.5 53.5 55.3Z" fill="#F0CF4E" ${OW(2)}/><path d="M55 57.2Q60 60 65 57.2" fill="none" stroke="#B08A22" stroke-width="1.6" stroke-linecap="round"/><ellipse cx="60" cy="54.4" rx="1.8" ry=".8" fill="#3A3220"/>`,
          open: `<path d="M54.5 58.5Q60 57 65.5 58.5Q65.5 64 60 64.5Q54.5 64 54.5 58.5Z" fill="#E9C541" ${OW(2)}/><ellipse cx="60" cy="59.6" rx="4" ry="1.8" fill="#FF8FA8"/><path d="M53.5 55Q60 52 66.5 55Q66.8 58 60 58.4Q53.2 58 53.5 55Z" fill="#F0CF4E" ${OW(2)}/><ellipse cx="60" cy="54" rx="1.8" ry=".8" fill="#3A3220"/>`,
          sleepy: `<path d="M54.5 56Q60 53.5 65.5 56Q66.3 59.5 60 60.2Q53.7 59.5 54.5 56Z" fill="#DDB93A" ${OW(2)}/>`
        },
        mouth: {x: 60, y: 57, w: 3.5},
        cheeks: {lx: 42, rx: 78, y: 55, w: 4, h: 2.4, color: "#FF9F8F"},
        anchors: {top: [60, 26, 0.95], neck: [60, 75, 1.05], chest: [70, 84, 0.7], back: [84, 82, 0.85], hands: [60, 92, 0.9]},
        lines: {
          tap: ["Quack! Just you and me on the river today.", "I paddle slow, but I never stop.", "Calm on top, paddling hard underneath.", "Water off a duck's back. Shake it off!", "One ripple at a time, all the way across.", "You're doing great. I did a little splash.", "The river's quiet. Perfect for thinking.", "Feathers fluffed, ready to work!"],
          pet: ["Quack! My feathers are all smooth now.", "Hehe, right on the green bit!"],
          hello: ["You're back! I kept your spot on the river.", "Quack! There you are!"],
          morning: ["Good morning! Mist on the water, let's go.", "Morning! First paddle of the day?"],
          night: ["The cabin light's on. Time to tuck in?", "Goodnight. Head under wing for me."],
          focus: ["Paddling quietly beside you.", "Steady and calm. You've got this."],
          done: ["Session done! All the way across the river!", "You did it! Victory flap!"],
          task: ["Done! Quack!", "Checked off! Splash!", "Another one downstream!", "Yes! Feathers fluffed!"],
          break: ["Break! Shake out your feathers.", "Float for a minute. You've earned it."]
        }
      },
      {
        id: "snowriver-dusty", name: "Dusty", kind: "Snowy Fir Sapling", pose: "sit", wearColor: "#D9A23A",
        bio: "A young fir from the misty hill, still small, still growing.",
        idle: ["sway", "topBob", "sparkle"], cheer: "bounce",
        parts: {
          top: {svg: `${LG("snowriver-dusty-t", [[0, "#4F806A"], [1, "#2F5646"]])}
            <path d="M60 10C64 15 70 25 73.4 36Q73.6 39.4 69.6 38.4Q64.8 36.4 60 38.6Q55.2 36.4 50.4 38.4Q46.4 39.4 46.6 36C50 25 56 15 60 10Z" fill="url(#snowriver-dusty-t)" ${O}/>
            <path d="M60 10C62.6 13 64.6 16.4 66 20Q62.6 18.4 60 20.6Q57.4 18.4 54 20C55.4 16.4 57.4 13 60 10Z" fill="#FFFFFF" ${O2}/>
            <path d="${scallops(48, 72, 37.6, 6, 3.6)}" fill="none" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round"/>`, pivot: [60, 37]},
          body: `${LG("snowriver-dusty-g", [[0, "#56886F"], [1, "#2C5242"]])}
            <path d="M20 105Q38 97 60 99Q82 97 100 105Q102 112 94 112H26Q18 112 20 105Z" fill="#FFFFFF" ${O}/>
            <rect x="54.6" y="94" width="10.8" height="9" rx="2" fill="#6E4A32" ${O2}/>
            <path d="M60 46C71 55 86 74 95 95Q96 99.6 91 99Q83.4 96 76 99Q68 96 60 99Q52 96 44 99Q36.6 96 29 99Q24 99.6 25 95C34 74 49 55 60 46Z" fill="url(#snowriver-dusty-g)" ${O}/>
            <path d="${scallops(28, 92, 97, 8, 4.4)}" fill="none" stroke="#FFFFFF" stroke-width="3.4" stroke-linecap="round"/>
            <path d="M60 26C68 33 77 45 82.6 60Q83 64.2 78.6 63.2Q73.6 61 68.8 63.4Q64.4 61 60 63.4Q55.6 61 51.2 63.4Q46.4 61 41.4 63.2Q37 64.2 37.4 60C43 45 52 33 60 26Z" fill="url(#snowriver-dusty-g)" ${O}/>
            <path d="${scallops(40, 80, 61.6, 6.7, 3.8)}" fill="none" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round"/>
            <path d="M46 72Q49 66 54 64M50 46Q53 40 57 37" fill="none" stroke="#8CC0A6" stroke-width="2.2" stroke-linecap="round" opacity=".7"/>
            <circle cx="80" cy="84" r="2.2" fill="#FFFFFF"/><circle cx="36" cy="88" r="1.8" fill="#FFFFFF"/><circle cx="70" cy="50" r="1.8" fill="#FFFFFF"/>`
        },
        eyes: {lx: 51, rx: 69, y: 79, r: 4.2, style: "sparkle", color: "#14221A"},
        mouth: {x: 60, y: 87.4, w: 2.8, color: "#14221A"},
        cheeks: {lx: 45, rx: 75, y: 85, w: 3.4, h: 2.1, color: "#FF9A88"},
        anchors: {top: [60, 14, 0.8], neck: [60, 66, 0.95], chest: [72, 84, 0.55], back: [86, 80, 0.8], hands: [60, 93, 0.85]},
        lines: {
          tap: ["Hi! I'm small now, but I'm growing.", "A little snow never stopped a fir.", "Roots down, branches up. Let's focus.", "Every ring counts, just like every page.", "Evergreen means I never give up.", "Shh. Hear that? Snow settling. So calm.", "Grow a little every day. That's the trick.", "Stand tall. You've got this!"],
          pet: ["Hehe! You shook the snow off my branches!", "Ooh, that tickles my needles."],
          hello: ["You're back! I grew a whole new needle.", "Hi! The snow's soft today. Let's begin."],
          morning: ["Good morning! Fresh snow on every branch.", "Morning! Reaching up for the light."],
          night: ["The hill's gone quiet. Rest soon?", "Goodnight. I'll stand watch."],
          focus: ["Standing still beside you.", "Quiet as a snowy hill. Keep going."],
          done: ["Session done! I feel taller already!", "All done! Shake off the snow!"],
          task: ["Done! New growth!", "Checked off! Evergreen!", "Another branch grown!", "Yes! Tall and proud!"],
          break: ["Break! Stretch up toward the sky.", "Breathe the cold air. Pine fresh!"]
        }
      },
      {
        id: "snowriver-cobble", name: "Cobble", kind: "Snow-Capped Stone", pose: "sit", sleepy: true, wearColor: "#3E6A9A",
        bio: "A smooth river stone who has sat on this bank, patiently, for years.",
        idle: ["topBob", "sparkle"], cheer: "hop",
        parts: {
          top: {svg: `<path d="M29 60Q31 44 60 42Q89 44 91 60Q86 56.6 80.6 58.6Q75 54.6 69 57.6Q63 53.6 57 57.4Q50.6 54 44.6 58Q38.6 55 33.4 59Q31 58.4 29 60Z" fill="#FFFFFF" ${O2}/>
            <path d="M37 52Q42 47 50 46" fill="none" stroke="#DDEBF6" stroke-width="2.4" stroke-linecap="round"/>
            <path d="M40.4 57.4L39.4 63L38.2 57.8M79 57.6L78.2 62L77.2 58" fill="#DDEBF6" ${OW(1.2)}/>
            <path d="M66 43Q70 36 76 33" fill="none" stroke="#6E4A32" stroke-width="1.8" stroke-linecap="round"/>
            <circle cx="76.6" cy="32.4" r="2.6" fill="#D2403A" ${OW(1.4)}/><circle cx="72.6" cy="35.4" r="2.4" fill="#D2403A" ${OW(1.4)}/><circle cx="76" cy="37.4" r="2.2" fill="#D2403A" ${OW(1.4)}/>
            <circle cx="76" cy="31.6" r=".7" fill="#fff" opacity=".8"/>`, pivot: [60, 52]},
          body: `${RG("snowriver-cobble-g", [[0, "#C2C9D0"], [0.6, "#939CA5"], [1, "#6C757E"]], 0.4, 0.32, 0.8)}
            <path d="M60 46C84 46 98 63 98 84C98 102 84 109 60 109C36 109 22 102 22 84C22 63 36 46 60 46Z" fill="url(#snowriver-cobble-g)" ${O}/>
            <path d="M28 78Q29 68 35 62" fill="none" stroke="#DCE2E8" stroke-width="3" stroke-linecap="round" opacity=".8"/>
            <circle cx="84" cy="74" r="1.5" fill="#5E666E" opacity=".5"/><circle cx="88" cy="88" r="1.2" fill="#5E666E" opacity=".5"/><circle cx="34" cy="92" r="1.3" fill="#5E666E" opacity=".5"/><circle cx="80" cy="96" r="1.1" fill="#5E666E" opacity=".5"/>
            <path d="M26 96Q30 90 37 92Q41 95 38 100Q32 102 26 96Z" fill="#6E8A5A" opacity=".85"/>
            <path d="M14 106Q28 99 42 104Q60 100 78 104Q92 99 106 106Q108 112 100 112H20Q12 112 14 106Z" fill="#FFFFFF" ${O}/>
            <path d="M30 106Q40 104 50 106M72 106Q82 104 92 106" fill="none" stroke="#DDEBF6" stroke-width="2" stroke-linecap="round"/>`
        },
        eyes: {lx: 49, rx: 71, y: 75, r: 4.2, style: "sparkle", color: "#1E2630"},
        mouth: {x: 60, y: 84, w: 3, color: "#1E2630"},
        cheeks: {lx: 41, rx: 79, y: 82, w: 3.8, h: 2.3, color: "#FF9A88"},
        anchors: {top: [60, 46, 0.9], neck: [60, 94, 1.1], chest: [78, 92, 0.6], back: [94, 76, 0.8], hands: [60, 98, 0.9]},
        lines: {
          tap: ["Oh, hello. I've been sitting here a while.", "The river's been smoothing me for years.", "Slow and steady. I'm very good at slow.", "Snow on my head. I don't mind a bit.", "Patience turns rough edges smooth.", "Let your worries flow around you, like water.", "I'm not going anywhere. Take your time.", "Solid as a rock. That's you today."],
          pet: ["Mm. Warm hands on a cold stone. Lovely.", "Oh! You brushed my snow hat."],
          hello: ["Ah, you're back. I stayed right here.", "Hello. The river and I waited for you."],
          morning: ["Good morning. Frost on the bank again.", "Morning. Slowly now, one thing at a time."],
          night: ["The water's dark and quiet. Rest soon?", "Goodnight. I'll keep very still for you."],
          focus: ["Still as a stone. I'm here.", "Let the work flow around you."],
          done: ["Session done. Smooth as a river stone.", "You did it. Even I'm impressed."],
          task: ["Done. Very solid.", "Checked off. Smooth.", "Another one. Steady!", "Yes. Rock solid."],
          break: ["Break. Sit still for a bit, like me.", "Look at the river for a minute."]
        }
      }
    ]
  });
})();
/* end of module 98-comp-snowriver.js */


