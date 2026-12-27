// What the credit run makes: which schools, which courses to look for, and what share of the new sets each group gets.
"use strict";

// Shares of the new sets. Whatever a group can't fill goes to the others.
const SHARE = {ubc: 0.45, second: 0.2, other: 0.35};

// One course search per line. The courses named are hints to look up, not facts: only ones found on the school's own pages are kept.
const AREAS = {
  "ubc.ca": [
    "First-year biology and its labs (such as BIOL 111, 121, 180) and second-year cell biology, genetics and ecology (such as BIOL 200, 201, 230, 234)",
    "First-year chemistry (such as CHEM 110, 111, 120, 121, 123, 130) and second-year organic, physical and analytical chemistry (such as CHEM 203, 205, 208, 211, 213, 233)",
    "First-year and second-year physics and astronomy (such as PHYS 100, 106, 107, 117, 118, 119, 131, ASTR 101, 102)",
    "Mathematics after differential calculus (such as MATH 101, 104, 110, 180, 200, 215, 220, 221, 253, 255)",
    "Statistics and data science (such as STAT 200, 201, 203, 251, 302, DSCI 100, COMM 191)",
    "Computer science (such as CPSC 100, 103, 107, 110, 121, 210, 213, 221, 310, 320)",
    "Psychology after PSYC 101 (such as PSYC 102, 207, 208, 217, 218, 300, 301, 302, 305, 308)",
    "Economics after ECON 101 (such as ECON 102, 201, 202, 301, 302, 310, 311, 325)",
    "Sauder School of Business core courses, first half (such as COMM 101, 105, 190, 192, 196, 202, 203, 204, 205)",
    "Sauder School of Business core courses, later years (such as COMM 290, 291, 292, 293, 294, 295, 296, 298, 393, 394, 395)",
    "Kinesiology and human anatomy and physiology (such as KIN 110, 131, 132, 150, 160, 190, 191, CAPS 301, CAPS 390)",
    "Nursing, pharmacology, pharmacy, health and nutrition (such as FNH 160, 200, 250, PCTH 201, 300, NURS courses, SPPH courses)",
    "Biochemistry, microbiology and immunology (such as BIOC 202, 203, 302, 303, MICB 201, 202, 211, 212, 302)",
    "Applied science and engineering, first year (such as APSC 100, 101, 160, 180, 183) and second-year civil, mechanical and materials engineering",
    "Electrical and computer engineering and materials (such as CPEN 211, 221, ELEC 201, 202, 221, MTRL 201, 280)",
    "Sociology, anthropology and archaeology (such as SOCI 101, 102, 200, 201, 217, ANTH 100, 103, 202, 203, ARCL 103, 140)",
    "Philosophy and political science (such as PHIL 100, 101, 102, 120, 211, 220, 230, POLI 100, 101, 110, 220, 260)",
    "History, Asian studies, classics and religion (such as HIST 104, 105, 108, 109, 235, ASIA 100, 101, AMNE 101, 151)",
    "Geography, earth and ocean sciences, and environment (such as GEOS 102, 103, GEOG 121, 122, EOSC 110, 112, 114, 116, ENVR 200, ATSC 113)",
    "Linguistics, first-year language courses with large enrolments, and speech sciences (such as LING 100, 101, 200, 201, FREN 101, SPAN 101)",
    "Land and food systems, forestry, plant and soil science (such as LFS 100, APBI 200, 210, FRST 100, 201, 210, CONS 101)",
    "Popular electives and large courses in art history, music, film, education, gender studies, Indigenous studies and cognitive science (such as ARTH 101, MUSC 103, 120, CDST 250, FNIS 100, GRSJ 101, COGS 200)",
  ],
  "uw.edu": [
    "Biology after BIOL 180 and human anatomy and physiology (such as BIOL 200, 220, 118, 119, 340, 355, B STR 301, MICROM 301)",
    "Chemistry (such as CHEM 120, 142, 152, 162, 220, 223, 224, 237, 238, 239, BIOC 405)",
    "Mathematics (such as MATH 120, 124, 125, 126, 207, 208, 224) and quantitative science (such as Q SCI 291, 381)",
    "Physics and astronomy (such as PHYS 114, 115, 122, 123, ASTR 101, 150)",
    "Computer science and informatics (such as CSE 121, 122, 123, 143, 154, 160, 311, 332, INFO 200, 201)",
    "Economics and business (such as ECON 200, 201, 300, 301, ACCTG 215, 225, MGMT 200, FIN 350, MKTG 301)",
    "Psychology and statistics (such as PSYCH 101, 202, 206, 210, 303, 305, 306, 315, STAT 220, 221, 311, 390)",
    "Sociology, anthropology, communication, geography and political science (such as SOC 110, ANTH 100, BIO A 201, COM 200, GEOG 123, POL S 201, 202, 203)",
    "Philosophy, linguistics, history and art history (such as PHIL 100, 115, 120, LING 200, HSTAA 101, HSTCMP courses, ART H 201)",
    "Nutrition, public health, nursing prerequisites and pharmacology (such as NUTR 200, 300, G H 101, SPH courses, NMETH courses)",
    "Engineering fundamentals (such as A A 210, CEE 220, M E 230, MSE 170, E E 215)",
    "Earth, ocean, atmosphere and environment (such as ESS 101, 211, OCEAN 101, ATM S 101, ENVIR 100, FISH 101)",
  ],
  "uwaterloo.ca": [
    "Mathematics and statistics (such as MATH 115, 116, 117, 118, 127, 128, 135, 136, 138, STAT 206, 230, 231)",
    "Computer science and software (such as CS 115, 116, 135, 136, 240, 241, 245, 246)",
    "Engineering first and second year (such as GENE 119, MSCI 261, ECE 105, 106, 140, ME 115, CIVE 104)",
    "Chemistry and biochemistry (such as CHEM 123, 209, 212, 237, 264, 266) and biology (such as BIOL 110, 165, 201, 239, 240)",
    "Physics (such as PHYS 111, 112, 115, 121, 122, 125) and earth science (such as EARTH 121, 122)",
    "Accounting, finance and economics (such as AFM 101, 102, 121, ECON 101, 102, 201, 202)",
    "Psychology and sociology (such as PSYCH 207, 211, 212, 253, 257, 261, 291, SOC 101)",
    "Health sciences and kinesiology (such as HLTH 101, KIN 100, 101, 105, 121, 122, 217)",
    "Philosophy, history, political science, communication and other large arts courses (such as PHIL 110, 145, HIST courses, PSCI 100, SPCOM 223)",
    "Environment, geography and planning (such as ENVS 178, 200, GEOG 101, 102, PLAN 100)",
  ],
};

// Subjects other schools are asked for, a different handful each, so the wider library covers many subjects rather than fifty of the same course
const POPULAR = [
  "human anatomy and physiology I or II", "organic chemistry I or II", "introductory statistics", "algebra- or calculus-based physics", "microbiology for health sciences",
  "nursing fundamentals or pharmacology for nurses", "principles of macroeconomics or microeconomics", "financial or managerial accounting", "introduction to sociology",
  "US history survey, or a Canadian history survey in Canada", "American government, or Canadian politics in Canada", "introduction to philosophy, ethics or logic", "calculus II or III",
  "linear algebra or differential equations", "data structures or introductory programming", "genetics", "biochemistry", "abnormal or developmental psychology", "nutrition",
  "introduction to marketing or management", "business law or business statistics", "general biology II", "general chemistry II", "world history or Western civilization",
  "cultural anthropology", "environmental science or geology", "astronomy", "art history or music appreciation", "criminology or criminal justice", "statics, dynamics or circuits",
];

// school key (as in supabase-schools*.sql), its name, and any other web domain its official pages use
const SCHOOLS = [
  ["ucla.edu", "UCLA"], ["umich.edu", "University of Michigan"], ["utexas.edu", "University of Texas at Austin"], ["osu.edu", "Ohio State University"], ["psu.edu", "Penn State"],
  ["ufl.edu", "University of Florida"], ["asu.edu", "Arizona State University"], ["tamu.edu", "Texas A&M University"], ["ucf.edu", "University of Central Florida"],
  ["berkeley.edu", "UC Berkeley"], ["usc.edu", "University of Southern California"], ["nyu.edu", "New York University"], ["rutgers.edu", "Rutgers University"],
  ["msu.edu", "Michigan State University"], ["uiuc.edu", "University of Illinois Urbana-Champaign", "illinois.edu"], ["wisc.edu", "University of Wisconsin-Madison"], ["purdue.edu", "Purdue University"],
  ["sfu.ca", "Simon Fraser University"], ["bcit.ca", "BCIT"], ["utoronto.ca", "University of Toronto"], ["uwaterloo.ca", "University of Waterloo"], ["mcgill.ca", "McGill University"],
  ["queensu.ca", "Queen's University"], ["uottawa.ca", "University of Ottawa"], ["mcmaster.ca", "McMaster University"], ["uwo.ca", "Western University"],
  ["ualberta.ca", "University of Alberta"], ["ucalgary.ca", "University of Calgary"],
  ["fiu.edu", "Florida International University"], ["usf.edu", "University of South Florida"], ["gsu.edu", "Georgia State University"], ["unc.edu", "UNC Chapel Hill"], ["uga.edu", "University of Georgia"],
  ["vt.edu", "Virginia Tech"], ["umn.edu", "University of Minnesota"], ["umd.edu", "University of Maryland"], ["colorado.edu", "University of Colorado Boulder"], ["arizona.edu", "University of Arizona"],
  ["ncsu.edu", "NC State University"], ["sdsu.edu", "San Diego State University"], ["csun.edu", "Cal State Northridge"], ["indiana.edu", "Indiana University Bloomington", "iu.edu"],
  ["yorku.ca", "York University"], ["dal.ca", "Dalhousie University"], ["umanitoba.ca", "University of Manitoba"], ["concordia.ca", "Concordia University"], ["carleton.ca", "Carleton University"], ["usask.ca", "University of Saskatchewan"],
  ["uw.edu", "University of Washington", "washington.edu"], ["ubc.ca", "University of British Columbia (Vancouver campus)"],
];

// The bug hunt: what December's quality review lists as not tested, one Claude Code session each
const HUNTS = [
  ["teach-back", "Teach It Back", "src/js/99-teach-back.js and the tests/teach-back* files"],
  ["exam-forecast", "Exam Day Forecast", "the exam forecast code in src/js (search for it; src/js/97-examprep.js is near it), tests/exam-forecast.e2e.js and tests/exam-forecast-sim"],
  ["pdf-tools", "the PDF tools: signing, form filling, comparing, conversions, passwords, merging and splitting", "src/js/99-pdf-tools.js, src/js/99-pdf-edit.js and the tests/pdf-* files"],
  ["version-history", "Version History, and restoring or undoing without losing a student's work", "src/js/99-version-history.js and the tests/version-history* files"],
  ["recap-print-listen", "Term Recap, Print and Listen", "search src/js for \"Term Recap\", \"Print\" and \"Listen\""],
];

module.exports = {SHARE, AREAS, POPULAR, SCHOOLS, HUNTS};
