// A second set of assignments for the time-estimate study, written after the estimator was tuned on catalogue.js, to check
// that it works on titles it was never fitted to. Same format: what a student types, and the continuous work time an average
// student needs (for exams and quizzes, study time for a solid grade).
"use strict";
const A = (title, type, truth, o) => Object.assign({title, type, truth}, o || {});
const holdout = [
  A("Ch 3 Homework", "Assignment", [0.75, 1.75], {course: "CHEM"}),
  A("MyMathLab 4.3", "Assignment", [0.75, 1.5], {weight: 0.5, course: "MATH"}),
  A("Mastering Chemistry Ch 6", "Assignment", [1, 2.5], {weight: 1, course: "CHEM"}),
  A("Statics PS 5", "Assignment", [4, 8], {weight: 3, course: "ENGR"}),
  A("Homework 6", "Assignment", [1.5, 4], {weight: 3, course: "ECON"}),
  A("Weekly Reflection 4", "Assignment", [0.5, 1.25], {weight: 1, course: "EDU"}),
  A("Journal Entry 8", "Assignment", [0.4, 1], {course: "PSY"}),
  A("Discussion Board: Week 9", "Assignment", [0.5, 1.25], {weight: 1.5, course: "HIST"}),
  A("Article Summary", "Assignment", [1, 2.5], {weight: 3, notes: "500 words", course: "SOC"}),
  A("Lesson Plan", "Assignment", [2, 4], {weight: 10, course: "EDU"}),
  A("Policy Memo", "Assignment", [3, 6], {weight: 10, notes: "2 pages", course: "POLS"}),
  A("Comparative Essay", "Assignment", [5, 9], {weight: 15, notes: "1,500 words", course: "ENG"}),
  A("Paper 2", "Assignment", [5, 9], {weight: 15, notes: "5-6 pages", course: "PHIL"}),
  A("Final Paper", "Assignment", [10, 18], {weight: 30, notes: "10 pages, 8 sources", course: "HIST"}),
  A("Op-Ed", "Assignment", [2.5, 5], {weight: 10, notes: "800 words", course: "JOUR"}),
  A("Lab 5: Pendulum", "Lab", [1.5, 3.5], {weight: 3, course: "PHYS"}),
  A("Pre-lab Quiz 6", "Lab", [0.25, 0.75], {weight: 0.5, course: "CHEM"}),
  A("Formal Lab Report", "Lab", [5, 9], {weight: 10, course: "CHEM"}),
  A("PA3: Hash Tables", "Assignment", [8, 15], {weight: 7, course: "CS"}),
  A("Project 2: Shell", "Project", [12, 25], {weight: 10, course: "CS"}),
  A("Group Project Milestone 1", "Project", [3, 6], {weight: 5, course: "MKT"}),
  A("Marketing Plan", "Project", [10, 18], {weight: 25, course: "MKT"}),
  A("Portfolio Piece", "Project", [6, 12], {weight: 15, course: "ART"}),
  A("5-minute Speech", "Project", [3, 5], {weight: 10, course: "COMM"}),
  A("Read pp. 112-140", "Reading", [1, 2], {course: "SOC"}),
  A("Reading: Hobbes, Leviathan ch. 13", "Reading", [0.75, 1.5], {course: "PHIL"}),
  A("Pop Quiz Review", "Study", [0.5, 1], {course: "BIO"}),
  A("Quiz 4", "Quiz", [1, 2], {weight: 4, course: "CHEM"}),
  A("Exam 2", "Exam", [6, 12], {weight: 20, course: "CHEM"}),
  A("Chapter 8 Test", "Exam", [2, 5], {weight: 10, course: "HIST"}),
  A("Final Exam", "Exam", [12, 22], {weight: 35, course: "ECON"}),
  A("Midterm 1", "Exam", [6, 12], {weight: 20, course: "PSY"})
];
module.exports = {holdout};
