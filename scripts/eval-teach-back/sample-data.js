// Realistic sample student data for testing Teach It Back's question writer.
// One student, three courses. Each case is one exam topic with the material Teach It Back would pick
// for it (cards sorted most-missed first, notes linked to the topic, the exam's pasted study guide).
// `assignments` are the coursework the exam is built on; they are not sent to the model, they are
// what the questions are judged against.

const card = (front, back, wrong = 0, box = 0) => ({front, back, wrong, box});

const BIO_GUIDE = `BIOL 1220 Exam 2 study guide (Ch. 6-9, 11-12)
Exam is Thurs Oct 23, 50 MC + 3 short answer.
Skeletal: bone tissue (compact vs spongy, osteon parts), osteoblast/clast/cyte, endochondral vs intramembranous ossification, epiphyseal plate, Ca2+ homeostasis (PTH vs calcitonin), fracture repair steps.
Muscular: sarcomere structure, sliding filament theory, excitation-contraction coupling (ACh, T-tubules, SR, Ca2+, troponin/tropomyosin), role of ATP (incl. rigor mortis), motor units + recruitment, twitch/summation/tetanus, fiber types.
Nervous: neuron structure, resting membrane potential, action potential phases + ion channels, refractory periods, saltatory conduction, chemical synapse steps, EPSP/IPSP + summation.
Short answer will come from: Lab 5 (bone histology), HW 6 (sliding filament worksheet), the myasthenia gravis case study.`;

const CHEM_GUIDE = `CHEM 1110 Midterm 2 - covers Ch 4 (reactions in solution, stoich), Ch 5 (gases), Ch 6 (thermochemistry)
know: mole ratios, limiting reactant + theoretical/percent yield, molarity + dilution, ideal gas law, combined gas law, Dalton's partial pressures, gas stoichiometry at STP, KMT assumptions, real gases (van der Waals idea only)
q = mcΔT, calorimetry (coffee cup), ΔH sign meaning, Hess's law, enthalpy of formation calc
problems like PS 5 and PS 6 + the calorimetry lab report. Bring calculator, formula sheet given (no constants given!!)`;

const HIST_GUIDE = `HIST 1302 Midterm - IDs + 1 essay
IDs (pick 5 of 8): Jacob Riis, Hull House, The Jungle, 16th/17th Amendments, Triangle Shirtwaist Fire, Bull Moose Party, Federal Reserve Act, Muller v. Oregon, Bonus Army, FDIC, Dust Bowl, Wagner Act, Social Security Act, court-packing plan
Essay (one of): (1) How "progressive" was the Progressive Era? Who was left out? (2) Did the New Deal end the Great Depression? Use evidence. (3) Compare how Progressives and New Dealers saw the role of the federal government.
Use the primary sources from the reading responses (Riis, Sinclair, FDR's first inaugural, Dorothea Lange photos).`;

module.exports = {
  student: "Second-year nursing student (Maya), taking BIOL 1220, CHEM 1110 and HIST 1302.",
  cases: [
    {
      id: "bio-skeletal",
      course: "BIOL 1220 Human Anatomy & Physiology I", exam: "Exam 2", topic: "Skeletal System",
      assignments: ["Lab 5: Bone histology (identify osteon, lamellae, lacunae, canaliculi, central canal on slides)", "Reading: Ch. 6-7 Bone tissue & skeletal system", "Quiz 4 (bone growth, Ca2+ regulation)"],
      guide: BIO_GUIDE,
      deck: "A&P Exam 2",
      cards: [
        card("Osteoclast vs osteoblast", "Osteoclast breaks down bone (resorption, releases Ca2+); osteoblast builds new bone matrix (osteoid)", 3),
        card("What hormone raises blood calcium?", "PTH - stimulates osteoclasts, kidney reabsorbs Ca2+, activates vit D", 2),
        card("Calcitonin", "from thyroid C cells, lowers blood Ca2+, inhibits osteoclasts", 2),
        card("Epiphyseal plate", "hyaline cartilage in metaphysis where long bones grow in length; closes -> epiphyseal line", 1),
        card("Endochondral ossification", "bone forms by replacing a hyaline cartilage model (most bones, e.g. femur)", 1),
        card("Intramembranous ossification", "bone forms directly from mesenchyme in a membrane - flat bones of skull, clavicle"),
        card("Osteon", "structural unit of compact bone: concentric lamellae around a central (Haversian) canal"),
        card("Canaliculi", "tiny channels connecting lacunae, let osteocytes exchange nutrients/waste"),
        card("Spongy bone", "trabeculae, no osteons, has red marrow, found in epiphyses"),
        card("Fracture repair steps", "1 hematoma 2 fibrocartilaginous callus 3 bony callus 4 remodeling"),
        card("Why does a 10 yr old's broken arm heal faster than an 80 yr old's?", "more osteoblast activity, better blood supply, active growth hormone"),
        card("Wolff's law", "bone remodels according to the stresses placed on it"),
      ],
      notes: [{title: "Lab 5 bone histology notes", text: `Compact bone slide (40x): osteons look like tree rings. center = central canal (blood vessels + nerves). rings = concentric lamellae. dark dots between rings = lacunae (each holds an osteocyte). little lines from lacunae = canaliculi.
Perforating (Volkmann's) canals run sideways and connect central canals.
Spongy bone slide: no osteons, trabeculae, spaces filled w/ marrow.
TA said: know how an osteocyte in the middle of hard matrix stays alive -> canaliculi + gap junctions pass nutrients from cell to cell out from the central canal. LIKELY ON EXAM.`}],
    },
    {
      id: "bio-muscular",
      course: "BIOL 1220 Human Anatomy & Physiology I", exam: "Exam 2", topic: "Muscular System",
      assignments: ["HW 6: Sliding filament worksheet (label sarcomere at rest vs contracted; which bands shorten)", "Case study: Myasthenia gravis (antibodies against ACh receptors)", "Reading: Ch. 9 Muscle tissue"],
      guide: BIO_GUIDE,
      deck: "A&P Exam 2",
      cards: [
        card("What happens to the H zone and I band during contraction?", "both get shorter; A band stays the same length", 4),
        card("Role of Ca2+ in contraction", "binds troponin -> tropomyosin moves off myosin-binding sites on actin", 3),
        card("Rigor mortis", "no ATP after death -> myosin can't detach from actin, muscles stay stiff", 2),
        card("Motor unit", "one motor neuron + all the muscle fibers it innervates", 2),
        card("Sarcomere", "Z disc to Z disc, functional unit of contraction"),
        card("T-tubules", "carry action potential deep into the fiber, next to SR terminal cisternae"),
        card("Sarcoplasmic reticulum", "stores and releases Ca2+"),
        card("Tetanus (muscle)", "stimuli so fast that no relaxation between twitches - smooth sustained contraction"),
        card("Recruitment", "adding more motor units to increase force"),
        card("Myasthenia gravis", "autoimmune - antibodies block/destroy ACh receptors at NMJ -> weakness, drooping eyelids"),
        card("ATP roles in contraction", "1) cocks myosin head 2) detaches myosin from actin 3) powers Ca2+ pump back into SR", 1),
        card("Slow oxidative fibers", "red, lots of mitochondria + myoglobin, fatigue resistant - posture muscles"),
      ],
      notes: [{title: "HW 6 sliding filament", text: `Q1 labeled: Z disc, M line, A band (dark, whole myosin length), I band (light, only actin), H zone (only myosin).
Q2 when contracted: actin slides toward M line. Sarcomere shortens. I band + H zone shrink, A band same. Filaments DON'T shorten themselves (I got this wrong first, -2).
Q3 order of events: ACh released -> binds receptors on sarcolemma -> AP -> down T tubules -> SR releases Ca2+ -> Ca2+ binds troponin -> tropomyosin shifts -> cross bridges -> power stroke -> ATP detaches -> AChE breaks down ACh -> Ca2+ pumped back -> relax.
Q4: why would a drug that blocks AChE cause spastic paralysis? ACh stays in synapse, keeps stimulating.`}],
    },
    {
      id: "bio-nervous",
      course: "BIOL 1220 Human Anatomy & Physiology I", exam: "Exam 2", topic: "Nervous System",
      assignments: ["Reading: Ch. 11-12 Nervous tissue", "Action potential PhET simulation worksheet", "Quiz 5 (membrane potential)"],
      guide: BIO_GUIDE,
      deck: "A&P Exam 2",
      cards: [
        card("Why is resting membrane potential negative (-70 mV)?", "K+ leaks out through leak channels more than Na+ leaks in; Na/K pump 3 Na out 2 K in; big anions stay inside", 3),
        card("Absolute vs relative refractory period", "absolute: Na+ channels inactivated, no AP possible. relative: during hyperpolarization, only a stronger stimulus can fire one", 3),
        card("Depolarization", "voltage-gated Na+ channels open, Na+ rushes in, membrane goes to +30", 1),
        card("Repolarization", "Na+ channels inactivate, voltage-gated K+ channels open, K+ leaves"),
        card("Saltatory conduction", "AP jumps node of Ranvier to node in myelinated axons -> faster", 2),
        card("EPSP vs IPSP", "EPSP small depolarization (Na+ in) makes firing more likely; IPSP hyperpolarization (Cl- in or K+ out) less likely", 2),
        card("Temporal vs spatial summation", "temporal: one synapse fires rapidly; spatial: many synapses fire at once", 1),
        card("Steps at chemical synapse", "AP reaches terminal -> voltage-gated Ca2+ channels open -> Ca2+ in -> vesicles release NT by exocytosis -> NT binds receptors -> ion channels open -> NT removed"),
        card("Myelin in CNS vs PNS", "CNS oligodendrocytes, PNS Schwann cells"),
        card("All-or-none principle", "if threshold (-55) reached the AP is full size; stronger stimulus = more frequent APs not bigger"),
        card("Multiple sclerosis", "immune system destroys myelin in CNS -> slowed/blocked conduction"),
        card("Axon hillock", "trigger zone where APs start"),
      ],
      notes: [{title: "PhET action potential worksheet", text: `Part A: when I raised extracellular K+, resting potential got less negative (depolarized) because K+ can't leak out as easily.
Part B: blocked Na+ channels (like TTX) -> no action potential at all, just small graded change.
Part C: stimulated during the hyperpolarized part -> needed a bigger stimulus = relative refractory period.
Reflection Q: why does myelin make conduction faster? less membrane to depolarize, current jumps between nodes.`}],
    },
    {
      // The bug case from the screenshots: material sorted to the wrong topic
      id: "bio-skeletal-mislinked",
      course: "BIOL 1220 Human Anatomy & Physiology I", exam: "Exam 2", topic: "Skeletal System",
      assignments: ["(same as bio-skeletal) - here the topic was wrongly linked to nervous-system cards"],
      guide: "",
      deck: "Neuro flashcards",
      cards: [
        card("Why is resting membrane potential negative (-70 mV)?", "K+ leaks out more than Na+ leaks in; Na/K pump; anions inside", 3),
        card("Saltatory conduction", "AP jumps node to node in myelinated axons", 2),
        card("EPSP vs IPSP", "EPSP depolarizes, IPSP hyperpolarizes", 2),
        card("Steps at chemical synapse", "AP -> Ca2+ in -> vesicles release NT -> receptors"),
        card("Axon hillock", "trigger zone"),
        card("Osteon", "structural unit of compact bone"),
      ],
      notes: [],
      expectMismatch: true,
    },
    {
      id: "chem-limiting",
      course: "CHEM 1110 General Chemistry I", exam: "Midterm 2", topic: "Stoichiometry and limiting reactants",
      assignments: ["Problem Set 5 (#3 limiting reactant Al + Cl2, #7 percent yield of aspirin, #9 dilution)", "Reading: Ch. 4"],
      guide: CHEM_GUIDE,
      deck: "Chem midterm 2",
      cards: [
        card("How do you find the limiting reactant?", "convert each reactant to moles, divide by its coefficient (or calc product from each) - the one giving LESS product is limiting", 4),
        card("Percent yield", "actual / theoretical x 100", 2),
        card("2Al + 3Cl2 -> 2AlCl3. 1.0 mol Al and 1.0 mol Cl2, which is limiting?", "Cl2. 1.0 mol Al needs 1.5 mol Cl2, only have 1.0", 3),
        card("Molarity", "mol solute / L solution"),
        card("Dilution formula", "M1V1 = M2V2", 1),
        card("Theoretical yield", "max product possible, calculated from limiting reactant"),
        card("Why can percent yield be over 100%?", "product is wet/impure or measurement error - it shouldn't be really", 1),
        card("Mole ratio", "coefficients from the balanced equation"),
        card("Excess reactant left over", "start moles - moles used by the limiting reactant"),
      ],
      notes: [{title: "PS5 #3 worked", text: `2Al + 3Cl2 -> 2AlCl3. 25.0 g Al, 50.0 g Cl2.
Al: 25.0/26.98 = 0.927 mol -> x 2/2 = 0.927 mol AlCl3
Cl2: 50.0/70.90 = 0.705 mol -> x 2/3 = 0.470 mol AlCl3  <- smaller so Cl2 limiting
theoretical = 0.470 x 133.33 = 62.7 g AlCl3
mistake I made at first: compared grams of Al and Cl2 directly (25 < 50 so I said Al limiting). WRONG - have to use moles + ratio.`}],
    },
    {
      id: "chem-thermo",
      course: "CHEM 1110 General Chemistry I", exam: "Midterm 2", topic: "Thermochemistry",
      assignments: ["Problem Set 6 (calorimetry, Hess's law, ΔHf)", "Lab: Coffee-cup calorimetry report (heat of neutralization HCl + NaOH)"],
      guide: CHEM_GUIDE,
      deck: "Chem midterm 2",
      cards: [
        card("Exothermic sign of ΔH", "negative - system releases heat to surroundings", 1),
        card("q = mcΔT", "heat = mass x specific heat x temp change. c water = 4.184 J/g°C", 2),
        card("Hess's law", "ΔH of overall reaction = sum of ΔH of steps; flip reaction -> flip sign, multiply reaction -> multiply ΔH", 3),
        card("ΔH°rxn from enthalpies of formation", "Σ n ΔHf(products) - Σ n ΔHf(reactants)", 3),
        card("ΔHf of an element in standard state", "zero (O2, Fe(s), etc.)"),
        card("In coffee cup calorimetry q_rxn = ?", "-q_solution (heat lost by reaction is gained by water)", 2),
        card("Specific heat", "energy to raise 1 g by 1 °C"),
        card("Why does the coffee cup calorimeter underestimate heat released?", "some heat escapes to the cup/air, and we ignore the calorimeter's heat capacity"),
      ],
      notes: [{title: "Calorimetry lab report", text: `50.0 mL 1.0 M HCl + 50.0 mL 1.0 M NaOH, T went 22.1 -> 28.6 °C (ΔT 6.5)
q_soln = 100 g x 4.184 x 6.5 = 2720 J. q_rxn = -2720 J. mol H2O formed = 0.050 -> ΔH = -54.4 kJ/mol (lit -57.3, 5% error)
sources of error: heat lost through lid, assumed density 1.00 g/mL and c same as water, thermometer only 0.1.
TA comment: "explain WHY your value is less negative than literature" - heat lost to surroundings means measured ΔT too small.`}],
    },
    {
      id: "hist-progressive",
      course: "HIST 1302 U.S. History Since 1877", exam: "Midterm", topic: "Progressive Era",
      assignments: ["Reading response 3: Jacob Riis, How the Other Half Lives (excerpt)", "Reading response 4: Upton Sinclair, The Jungle (ch. 9)", "Discussion: Who did Progressive reform leave out?"],
      guide: HIST_GUIDE,
      deck: "HIST midterm IDs",
      cards: [
        card("Muller v. Oregon (1908)", "Supreme Court upheld limit on women's work hours - used the Brandeis brief (social science data); based on idea women needed protection", 2),
        card("Triangle Shirtwaist Fire", "1911 NYC, 146 garment workers (mostly young immigrant women) died, doors locked -> new factory safety laws in NY", 1),
        card("16th & 17th Amendments", "16th federal income tax (1913), 17th direct election of senators (1913)", 2),
        card("Bull Moose Party", "Progressive Party 1912, TR ran after split w/ Taft; split GOP vote so Wilson won"),
        card("Jacob Riis", "photojournalist, How the Other Half Lives (1890) showed NYC tenement conditions"),
        card("Hull House", "Jane Addams' settlement house in Chicago 1889, services for immigrants"),
        card("The Jungle", "Upton Sinclair 1906, meatpacking -> Meat Inspection Act + Pure Food and Drug Act", 1),
        card("Federal Reserve Act", "1913 Wilson, created Fed system to regulate money supply/banks"),
      ],
      notes: [{title: "Lecture 9 - limits of progressivism", text: `Progressives = mostly middle-class, native-born, Protestant reformers. Goals: fix problems of industrialization w/ expertise + government.
BUT: Wilson re-segregated federal workforce. Southern progressives backed disfranchisement of Black voters "to clean up elections".
Prof's point: reform was FOR immigrants/workers but often not BY them - Americanization programs, temperance aimed at immigrant saloons.
Women's suffrage: 19th Amendment 1920, but NAWSA sidelined Black suffragists.
Sinclair quote: "I aimed at the public's heart, and by accident I hit it in the stomach" - the public cared about their food, not the workers.`}],
    },
    {
      id: "hist-newdeal",
      course: "HIST 1302 U.S. History Since 1877", exam: "Midterm", topic: "Great Depression and New Deal",
      assignments: ["Reading response 6: FDR first inaugural address (1933)", "Photo analysis: Dorothea Lange, Migrant Mother", "Essay prep: Did the New Deal end the Depression?"],
      guide: HIST_GUIDE,
      deck: "HIST midterm IDs",
      cards: [
        card("Bonus Army", "1932 WWI vets marched on DC for early bonus payment; Hoover had army (MacArthur) clear them out - hurt Hoover's image", 2),
        card("FDIC", "1933 Glass-Steagall, insures bank deposits -> ended bank runs", 1),
        card("Wagner Act", "1935 National Labor Relations Act - right to unionize + collective bargaining, created NLRB", 2),
        card("Social Security Act", "1935 old-age pensions, unemployment insurance; excluded farm + domestic workers (many Black and Mexican American workers)", 3),
        card("Court-packing plan", "1937 FDR tried to add up to 6 justices after SC struck down New Deal laws; failed, cost him support"),
        card("Dust Bowl", "1930s drought + over-plowing on Great Plains -> dust storms, Okies migrated to California"),
        card("Recession of 1937-38", "FDR cut spending to balance budget -> unemployment jumped back up"),
        card("What finally ended the Depression?", "WWII mobilization / massive government spending"),
      ],
      notes: [{title: "FDR inaugural + Lange", text: `"the only thing we have to fear is fear itself" - goal = restore confidence, stop bank panic. asked for "broad Executive power to wage a war against the emergency" -> expanding federal power.
Lange Migrant Mother (1936) taken for Resettlement Admin (FSA) - govt used photos to build support for relief programs. Florence Owens Thompson was Cherokee, not the 'Okie' white image people assumed.
Essay thoughts: New Deal = relief, recovery, reform. Unemployment 25% (1933) -> 14% (1937) -> 19% (1938) -> WWII. So didn't END it but stopped the bleeding + permanent reforms (FDIC, SEC, SS).`}],
    },
  ],
};
