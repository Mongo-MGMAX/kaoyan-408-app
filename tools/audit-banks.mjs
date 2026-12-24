// audit-banks.mjs — structural + semantic correctness audit across all banks.
import fs from 'node:fs';
import path from 'node:path';
const DIR = 'D:/kaoyan-408-app/content/banks';
const SUBJ = (s) => (s <= 11 ? 'DS' : s <= 22 ? 'CO' : s <= 32 ? 'OS' : 'CN');
const lines = [];
let totalErr = 0;
for (const f of fs.readdirSync(DIR).filter((x) => x.endsWith('.json'))) {
  const arr = JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8'));
  const qs = Array.isArray(arr) ? arr : arr.questions;
  const errs = [];
  let warns = 0;
  const isPaper = /^paper-\d{4}\.json$/.test(f);
  const year = isPaper ? Number(f.match(/\d{4}/)[0]) : 0;
  if (isPaper) {
    if (qs.length !== 47) errs.push(`count=${qs.length}!=47`);
    const pts = qs.reduce((a, q) => a + (q.points || 0), 0);
    if (pts !== 150) errs.push(`points=${pts}!=150`);
    for (const q of qs) if (q.kind === 'single' && q.subject !== SUBJ(q.slot)) errs.push(`#${q.slot} subject=${q.subject}!=${SUBJ(q.slot)}`);
  }
  for (const q of qs) {
    if (!q.analysisMd || !q.analysisMd.trim()) errs.push(`#${q.slot} missing analysisMd`);
    if (!q.sources || !q.sources.length) {
      if (isPaper || f === 'chapter-visual-roman.json') errs.push(`#${q.slot} missing sources`);
      else warns++;
    }
    if (q.kind === 'single') {
      if (!q.options || q.options.length !== 4) errs.push(`#${q.slot} options!=4`);
      else {
        const texts = q.options.map((o) => (o.textMd || '').trim());
        if (new Set(texts).size !== 4) errs.push(`#${q.slot} DUPLICATE options`);
        if (!q.options.some((o) => o.id === q.correctOptionId)) errs.push(`#${q.slot} correctOptionId invalid`);
      }
    } else if (q.kind === 'composite') {
      if (!q.acceptedSolutions || !q.acceptedSolutions.length) errs.push(`#${q.slot} missing acceptedSolutions`);
    }
    // semantic recompute: complement hex -> signed value
    const stem = q.stemText || '';
    const comp = stem.match(/补码[^0-9A-Fa-f]*([0-9A-Fa-f]{2,8})\s*H/);
    if (comp && q.kind === 'single') {
      const hex = comp[1];
      const bits = hex.length * 4;
      let v = parseInt(hex, 16);
      if (v >= 2 ** (bits - 1)) v -= 2 ** bits;
      const correct = (q.options.find((o) => o.id === q.correctOptionId) || {}).textMd || '';
      if (/−|-?\d/.test(correct) && !correct.includes(String(v)) && !correct.includes(String(v).replace('-', '−'))) {
        // only flag when correct option is a plain number different from computed
        if (/^[−-]?\d+$/.test(correct.trim())) errs.push(`#${q.slot} complement recompute=${v} but correct="${correct}"`);
      }
    }
    // semantic: subnet host count /nn -> 2^(32-n)-2
    const sub = stem.match(/\/(\d{1,2})\b/);
    if (sub && q.kind === 'single' && /主机|地址数|可用/.test(stem)) {
      const n = Number(sub[1]);
      if (n >= 20 && n <= 30) {
        const hosts = 2 ** (32 - n) - 2;
        const correct = (q.options.find((o) => o.id === q.correctOptionId) || {}).textMd || '';
        if (/^\d+$/.test(correct.trim()) && Number(correct) >= 62 && Number(correct) !== hosts) errs.push(`#${q.slot} subnet hosts recompute=${hosts} but correct="${correct}"`);
      }
    }
  }
  totalErr += errs.length;
  lines.push(`${f}: n=${qs.length} errors=${errs.length} warnNoSources=${warns}${errs.length ? ' | ' + errs.slice(0, 12).join('; ') : ''}`);
}
lines.push(`TOTAL ERRORS=${totalErr}`);
fs.writeFileSync(path.join(DIR, '_audit_report.txt'), lines.join('\n') + '\n', 'utf8');
console.log(lines.join('\n'));