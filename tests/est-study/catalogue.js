// A catalogue of realistic assignments for the time-estimate study (tests/est-study/run.js).
// Each entry is what a student would type into StudyBoard (title, type, and only sometimes a weight, notes or pages), with
// `truth`: the continuous work time an average student needs to finish it, as a range in hours [low, high]. For exams and
// quizzes, the study time for a solid grade. The ranges are judgment calls from typical course loads (US high school and
// college), written before looking at what StudyBoard says.
"use strict";
const A = (title, type, truth, o) => Object.assign({title, type, truth}, o || {});
const catalogue = [
  // Short recurring homework
  A("Calc HW 3.2", "Assignment", [0.75, 1.5], {weight: 1, course: "MATH"}),
  A("WebAssign 5.4", "Assignment", [0.75, 1.5], {course: "MATH"}),
  A("Precalc HW 2.1", "Assignment", [0.5, 1], {course: "MATH"}),
  A("Spanish Workbook pp. 40-43", "Assignment", [0.5, 1], {weight: 1, course: "SPAN"}),
  A("Worksheet: Cell Division", "Assignment", [0.5, 1], {weight: 1, course: "BIO"}),
  A("Discussion Post Week 5", "Assignment", [0.5, 1], {weight: 1, notes: "250 words + reply to 2 classmates", course: "SOC"}),
  A("Discussion 7: Replies", "Assignment", [0.25, 0.75], {weight: 0.75, course: "SOC"}),
  A("LearnSmart Module 3", "Assignment", [0.5, 1], {weight: 1, course: "PSY"}),
  A("Connect HW Ch. 5", "Assignment", [1.5, 3], {weight: 1.5, course: "ACCT"}),
  A("Reading Response 3", "Assignment", [0.75, 1.5], {weight: 2, notes: "1 page", course: "ENG"}),
  A("Peer Review", "Assignment", [0.75, 1.5], {weight: 2, course: "ENG"}),
  A("Study Guide Chapter 9", "Assignment", [1.5, 3], {weight: 2, course: "BIO"}),
  A("Drug Cards Set 3", "Assignment", [1.5, 2.5], {weight: 1.5, notes: "15 drugs", course: "NURS"}),
  A("SOAP Note 4", "Assignment", [1, 2], {weight: 2, course: "NURS"}),
  // Bigger problem sets and labs
  A("Problem Set 4", "Assignment", [3, 6], {weight: 2, course: "PHYS"}),
  A("E&M Problem Set 7", "Assignment", [4, 7], {course: "PHYS"}),
  A("Lab Report 4: Titration", "Lab", [2, 4], {weight: 3, course: "CHEM"}),
  A("Physics Lab 6 Report", "Lab", [1, 2], {weight: 1, course: "PHYS"}),
  A("Coding Lab 7", "Lab", [1, 2.5], {weight: 1, course: "CS"}),
  A("Lab Notebook Check", "Lab", [0.25, 0.75], {weight: 1, course: "BIO"}),
  A("Care Plan", "Assignment", [2, 4], {weight: 3, course: "NURS"}),
  // Writing
  A("Cover Letter", "Assignment", [1.5, 3], {weight: 5, notes: "1 page", course: "BUS"}),
  A("Essay 1: Personal Narrative", "Assignment", [4, 7], {weight: 10, notes: "1,000 words", course: "ENG"}),
  A("Book Report: The Great Gatsby", "Assignment", [3, 5], {weight: 10, notes: "3 pages", course: "ENG"}),
  A("DBQ Essay", "Assignment", [3, 5], {weight: 7.5, course: "HIST"}),
  A("Case Study Analysis 2", "Assignment", [4, 7], {weight: 10, notes: "3-4 pages", course: "BUS"}),
  A("Annotated Bibliography", "Assignment", [4, 7], {weight: 10, notes: "8 sources", course: "ENG"}),
  A("Argument Essay Final", "Assignment", [6, 10], {weight: 25, course: "ENG"}),
  A("Research Paper", "Assignment", [12, 20], {weight: 25, notes: "2,500 words, 6 scholarly sources, APA", course: "ENG"}),
  A("Literature Review", "Assignment", [10, 18], {weight: 15, notes: "3,000 words", course: "PSY"}),
  A("Thesis Chapter 1 Draft", "Assignment", [25, 40], {weight: 10, notes: "20 pages", course: "HIST"}),
  // Projects
  A("Group Presentation", "Project", [4, 8], {weight: 15, notes: "10-minute presentation", course: "COMM"}),
  A("Poster Presentation", "Project", [5, 9], {weight: 10, course: "BIO"}),
  A("Excel Practice Set", "Project", [5, 9], {weight: 8, course: "ACCT"}),
  A("Statistics Data Project", "Project", [8, 14], {weight: 15, notes: "analysis + 5-page report", course: "STAT"}),
  A("MP2: Binary Trees", "Project", [10, 18], {weight: 8, course: "CS"}),
  A("Final Project: App Prototype", "Project", [20, 35], {weight: 30, course: "CS"}),
  A("Photo Assignment 3", "Assignment", [2, 4], {weight: 5, course: "ART"}),
  // Reading
  A("Read Chapter 7", "Reading", [1, 1.75], {pages: 30, course: "PSY"}),
  A("Read Ch. 4-5", "Reading", [1.5, 3], {course: "HIST"}),
  A("Read Articles for Seminar", "Reading", [1, 2], {course: "SOC"}),
  // Exams and quizzes: study time
  A("Vocab Quiz Week 6", "Quiz", [0.5, 1.25], {weight: 2.5, course: "SPAN"}),
  A("Chapter 5 Quiz", "Quiz", [1, 2.5], {weight: 5, course: "PSY"}),
  A("Unit 3 Test", "Exam", [3, 6], {weight: 15, course: "HIST"}),
  A("Lab Practical", "Exam", [3, 6], {weight: 10, course: "BIO"}),
  A("Midterm Exam", "Exam", [8, 15], {weight: 25, course: "BIO"}),
  A("Final Exam (cumulative)", "Exam", [12, 20], {weight: 30, course: "BIO"})
];
module.exports = {catalogue};
