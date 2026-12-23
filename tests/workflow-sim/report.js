// Report for tests/workflow-sim.e2e.js: findings across students, grouped by workflow, plus each student's outcome.
"use strict";
const KIND_ORDER = ["bug", "integration", "missing", "usefulness", "ux", "a11y", "perf"];

function aggregate(logs, o){
  const byKey = new Map();
  for (const l of logs) for (const f of l.findings || []) {
    const k = f.wf + "|" + f.title;
    const a = byKey.get(k) || {wf: f.wf, kind: f.kind, sev: f.sev, title: f.title, details: [], students: [], count: 0, firstDays: []};
    a.sev = Math.max(a.sev, f.sev); a.count += f.count; a.students.push(l.id); a.firstDays.push(f.firstDay);
    if (f.detail && a.details.length < 4 && !a.details.includes(f.detail)) a.details.push(f.detail);
    byKey.set(k, a);
  }
  const findings = [...byKey.values()].sort((x, y) => y.sev - x.sev || y.students.length - x.students.length || KIND_ORDER.indexOf(x.kind) - KIND_ORDER.indexOf(y.kind));
  const errors = {};
  for (const l of logs) for (const e of l.errors || []) if (e.kind === "pageerror" || e.kind === "console") { const k = e.kind + ": " + e.msg.slice(0, 160); (errors[k] = errors[k] || {n: 0, students: new Set()}).n++; errors[k].students.add(l.id); }
  const failed = {};
  for (const l of logs) for (const a of l.actionsFailed || []) { const k = a.wf + ": " + a.what + " -> " + a.err.slice(0, 120); (failed[k] = failed[k] || {n: 0, students: new Set()}).n++; failed[k].students.add(l.id); }
  const students = logs.map(l => ({id: l.id, name: l.name, workflows: l.workflows, opens: (l.days || []).filter(x => x.open).length, findings: (l.findings || []).length,
    pageErrors: (l.errors || []).filter(e => e.kind === "pageerror").length, failed: (l.actionsFailed || []).length, aiCalls: (l.ai || {}).calls || 0, metrics: l.metrics, missing: l.missingWorkflows || [], finalCounts: l.finalCounts || null,
    onTime: (() => { const t = (l.truth || []).filter(x => x.due < o.days); return t.length ? Math.round(100 * t.filter(x => !x.late && !x.missed).length / t.length) : null; })()}));
  const set2arr = m => Object.entries(m).map(([k, v]) => ({what: k, n: v.n, students: [...v.students]})).sort((a, b) => b.n - a.n);
  return {when: new Date().toISOString(), days: o.days, wallMs: o.wallMs, students, findings, errors: set2arr(errors), failed: set2arr(failed)};
}

function summary(a){
  const lines = [`${a.students.length} students, ${a.days} days, ${Math.round(a.wallMs / 1000)}s`, `${a.findings.length} distinct findings (${a.findings.filter(f => f.sev >= 3).length} severe), ${a.errors.length} distinct page/console errors, ${a.failed.length} distinct failed actions`];
  a.findings.slice(0, 25).forEach(f => lines.push(`  [${f.kind} s${f.sev}] ${f.wf}: ${f.title} (${f.students.join(", ")}; x${f.count})`));
  return lines.join("\n");
}

function markdown(a, logs){
  const out = [`# Workflow simulation: ${a.students.length} students, ${a.days} days`, "", `Run ${a.when}, ${Math.round(a.wallMs / 1000)} s.`, "", "## Students", "", "| Student | Workflows | Opens | Findings | Page errors | Failed actions | AI calls |", "|---|---|---|---|---|---|---|"];
  a.students.forEach(s => out.push(`| ${s.name} | ${s.workflows.join(", ")}${s.missing.length ? " (no module: " + s.missing.join(", ") + ")" : ""} | ${s.opens} | ${s.findings} | ${s.pageErrors} | ${s.failed} | ${s.aiCalls} |`));
  out.push("", "## Findings", "");
  a.findings.forEach(f => { out.push(`- **[${f.kind}, severity ${f.sev}] ${f.wf}: ${f.title}** (${f.students.join(", ")}; ${f.count}x)`); f.details.forEach(d => out.push(`  - ${String(d).replace(/\n/g, " ").slice(0, 400)}`)); });
  out.push("", "## Page and console errors", "");
  a.errors.slice(0, 40).forEach(e => out.push(`- ${e.n}x (${e.students.join(", ")}): \`${e.what.replace(/`/g, "'")}\``));
  out.push("", "## Failed scripted actions", "");
  a.failed.slice(0, 40).forEach(e => out.push(`- ${e.n}x (${e.students.join(", ")}): ${e.what}`));
  out.push("", "## Workflow metrics by student", "");
  a.students.forEach(s => { out.push(`### ${s.name}`, "", "```json", JSON.stringify(s.metrics, null, 1).slice(0, 3000), "```", ""); });
  out.push("## Journals", "");
  logs.forEach(l => { if ((l.journal || []).length) { out.push(`### ${l.name}`, ""); l.journal.slice(0, 60).forEach(j => out.push(`- d${j.d} (${j.wf}): ${j.text}`)); out.push(""); } });
  return out.join("\n");
}

module.exports = {aggregate, summary, markdown};
