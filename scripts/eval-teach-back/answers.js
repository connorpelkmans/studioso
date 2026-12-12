// Student answers for testing Teach It Back's check (the grading step). Each topic uses the three questions Claude Haiku
// wrote for it with the current prompt (results/haiku2/*@3.json), answered four ways:
//   strong      - right and specific, in a student's words           -> expect 'strong' (or 'ok'), little or nothing missed
//   partial     - the main idea, thin                                -> expect 'ok' or 'weak', the gaps listed as missed
//   misconception - confident and wrong on the key fact             -> expect 'weak', each error listed as 'wrong'
//   vague       - long enough, says nothing specific                -> expect 'weak'
module.exports = {
  "bio-muscular": {
    strong: [
      "The thick and thin filaments don't change length, the thin actin filaments slide in toward the M line over the myosin. The A band is the whole length of the myosin so it stays the same, but the I band (only actin) and the H zone (only myosin) get smaller because the filaments overlap more.",
      "Tropomyosin covers the myosin-binding sites on actin. When Ca2+ comes out of the SR it binds to troponin, and that pulls tropomyosin off the binding sites so the myosin heads can make cross bridges.",
      "After death there's no ATP. ATP is what makes the myosin head let go of actin, so the heads stay stuck on actin and the muscle is locked stiff. A new ATP would have to bind each myosin head for it to detach.",
    ],
    partial: [
      "The filaments slide past each other so the sarcomere gets shorter, so the light bands get smaller.",
      "Calcium lets the myosin grab onto the actin, I think it binds to something on the actin filament.",
      "There's no ATP after death so the muscles get stiff.",
    ],
    misconception: [
      "When the muscle contracts the actin and myosin filaments themselves shrink. The myosin gets shorter so all the bands shrink, including the A band.",
      "Troponin is what blocks the binding sites, and calcium binds directly to the myosin head to switch it on.",
      "Rigor mortis happens because the body releases a lot of extra ATP after death, and the ATP keeps the muscles contracting.",
    ],
    vague: [
      "The sarcomere is the functional unit of contraction and it's really important for how muscles work, the bands change when it contracts.",
      "Calcium is very important in muscles, it helps with contraction a lot and you need it.",
      "Rigor mortis is when a dead body gets stiff, it happens some time after death.",
    ],
  },
  "chem-limiting": {
    strong: [
      "The ratio is 2 Al to 3 Cl2, so 1.0 mol Al would need 1.5 mol Cl2. We only have 1.0 mol Cl2 so it runs out first. Cl2 can only make 0.667 mol AlCl3 while the Al could make 1.0 mol, so Cl2 is limiting.",
      "Grams don't tell you how many particles you have, and the equation works in moles with the coefficients. You convert each to moles (25.0/26.98 = 0.927 mol Al, 50.0/70.90 = 0.705 mol Cl2) and use the mole ratio to see which makes less product. Cl2 only makes 0.470 mol AlCl3 vs 0.927 from Al, so Cl2 is limiting.",
      "Start from the limiting reactant: 1.0 mol Cl2 x 2/3 = 0.667 mol Al used up. Left over = 1.0 - 0.667 = 0.33 mol Al. You go from the limiting one because it decides how far the reaction goes.",
    ],
    partial: [
      "Because you need more Cl2 than Al in the equation.",
      "You have to change the grams to moles first.",
      "Subtract what was used from what you started with.",
    ],
    misconception: [
      "Actually Al is the limiting one because it has the smaller coefficient (2), so there's less of it in the reaction.",
      "Comparing grams is fine, the smaller mass is always the limiting reactant, so Al with 25 g is limiting.",
      "Take 1.0 mol Al minus 1.0 mol Cl2, which is 0, so nothing is left over.",
    ],
    vague: [
      "Limiting reactants are the ones that limit the reaction and they are important in stoichiometry problems.",
      "You should always be careful with your units in chemistry problems because they matter a lot.",
      "You find the leftover with the excess reactant calculation from the notes and the formula.",
    ],
  },
  "hist-newdeal": {
    strong: [
      "It left out farm and domestic workers, and a lot of those workers were Black and Mexican American, partly to keep the support of Southern Democrats in Congress. It shows the New Deal helped a lot of people but kept racial inequality, so the safety net wasn't for everyone.",
      "WWI veterans marched on DC in 1932 asking for their bonus early during the Depression. Hoover had the army under MacArthur clear out their camp, and soldiers attacking veterans made him look cold and out of touch, which hurt him a lot before the 1932 election.",
      "The Wagner Act (National Labor Relations Act) guaranteed workers the right to join unions and bargain collectively. The NLRB could enforce it by investigating unfair labor practices and running union elections, so the right actually meant something.",
    ],
    partial: [
      "It left out some workers, like farm workers.",
      "Hoover used the army on the veterans and people didn't like that.",
      "It let workers form unions.",
    ],
    misconception: [
      "The Social Security Act covered every worker in America equally. It was a universal program and left nobody out, which is why it was so popular.",
      "The Bonus Army helped Hoover because he gave the veterans their bonuses right away, which made him more popular.",
      "The Wagner Act banned unions to stop all the strikes, and the NLRB was set up to break up unions.",
    ],
    vague: [
      "Social Security was a really important New Deal program and it is still around today for a lot of people.",
      "The Bonus Army was an event during the Great Depression that had to do with veterans and Washington.",
      "The Wagner Act was a labor law from the 1930s that FDR passed as part of the New Deal.",
    ],
  },
};
