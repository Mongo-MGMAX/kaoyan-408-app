// audit-figures.mjs — check EVERY question's figure + dynamic steps for presence/meaningfulness/data-match.
import fs from 'node:fs';
import path from 'node:path';
const DIR = 'D:/kaoyan-408-app/content/banks';
const out = [];
let bad = 0;
for (const f of fs.readdirSync(DIR).filter((x) => /^paper-\d{4}\.json$/.test(x))) {
  const arr = JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8'));
  let missing = 0, shortSteps = 0, concept = 0, data = 0, mismatch = 0;
  const probs = [];
  for (const q of arr) {
    if (!q.figure || !q.dynamicSteps || !q.dynamicSteps.length) { missing++; probs.push(`#${q.slot} NO figure/steps`); continue; }
    if (q.dynamicSteps.length < 3) { shortSteps++; probs.push(`#${q.slot} steps=${q.dynamicSteps.length}<3`); }
    if (q.dynamicSteps.some((s) => !s.caption || !s.caption.trim())) { probs.push(`#${q.slot} empty caption`); }
    const cap = q.figure.caption || '';
    const isConcept = /考点动态推演|合法红黑树|概念|示例/.test(cap);
    if (isConcept) concept++; else data++;
    // data-match: tree/graph node labels & edge weights must appear in stem
    if (!isConcept && (q.figure.kind === 'tree' || q.figure.kind === 'graph')) {
      const stem = q.stemText || '';
      for (const n of q.figure.nodes || []) {
        if (/^\d+$/.test(n.label) && !stem.includes(n.label)) { mismatch++; probs.push(`#${q.slot} node ${n.label} not in stem`); break; }
      }
    }
    if (!isConcept && q.figure.kind === 'table') {
      const stem = q.stemText || '';
      const tokens = (q.figure.rows || []).flat().join(' ').split(/\s+/).filter((c) => /^\d+$/.test(c));
      if (tokens.length) {
        const hit = tokens.filter((c) => stem.includes(c)).length;
        if (hit === 0) { mismatch++; probs.push(`#${q.slot} table cells not in stem`); }
      }
    }
  }
  bad += missing + shortSteps + mismatch;
  out.push(`${f}: n=${arr.length} data=${data} concept=${concept} missing=${missing} shortSteps=${shortSteps} mismatch=${mismatch}${probs.length ? ' | ' + probs.slice(0, 10).join('; ') : ''}`);
}
out.push(`TOTAL FIGURE PROBLEMS=${bad}`);
fs.writeFileSync(path.join(DIR, '_figure_audit.txt'), out.join('\n') + '\n', 'utf8');
console.log(out.join('\n'));