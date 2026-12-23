import assert from "node:assert/strict";
import { build } from "esbuild";
import { loadContentBanks, runCode } from "../../../desktop/compiler.mjs";
const result = await build({
  stdin: {
    contents:
      "export * from './mock408';export * from './practical';export * from './review2026';export * from './retry';export * from './curriculum'",
    resolveDir: "src/data",
  },
  bundle: true,
  format: "esm",
  write: false,
});
const {
  paper,
  targets,
  challenges,
  program,
  retry,
  reasons,
  picks,
  longAnswers,
  CODE_TEMPLATES: lessons,
  nearest,
} = await import(
  "data:text/javascript;base64," +
    Buffer.from(result.outputFiles[0].contents).toString("base64")
);
assert.equal(paper.length, 47);
assert.equal(retry.length, 40);
assert.equal(reasons.length, 40);
assert.equal(longAnswers.length, 7);
assert.equal(new Set(paper.map((q) => q.stem)).size, 47);
const marks = {};
for (const [i, q] of paper.entries()) {
  marks[q.sub] = (marks[q.sub] || 0) + q.points;
  assert(
    lessons.some((t) => t.id === q.lesson),
    q.lesson,
  );
  if (i < 40) {
    assert.equal(new Set(q.options).size, 4);
    assert(q.options[q.key] && q.why && retry[i].length === 4);
  } else
    assert.equal(
      q.steps.reduce((a, [n]) => a + n, 0),
      q.points,
    );
}
assert.deepEqual(marks, { DS: 45, CO: 45, OS: 35, CN: 25 });
assert.equal(
  Object.values(targets).reduce((a, b) => a + b, 0),
  125,
);
for (let k = 0; k < 4; k++)
  assert.equal(paper.filter((q) => q.key === k).length, 10);
const real = (await loadContentBanks()).questions
  .filter((q) => q.examYear === 2026)
  .sort((a, b) => a.slot - b.slot);
assert.equal(
  real.find((q) => q.slot === 42).analysisMd.includes("Pi>Pk>Pj"),
  true,
);
for (let i = 0; i < 40; i++)
  assert.equal(real[i].correctOptionId, "opt-" + picks[i].toLowerCase());
const key = (n) => paper[n - 1].options[paper[n - 1].key];
let cost = 0,
  freq = [2, 3, 7, 9, 14, 18];
while (freq.length > 1) {
  const v = freq.shift() + freq.shift();
  cost += v;
  freq.push(v);
  freq.sort((a, b) => a - b);
}
assert.equal(key(5), String(cost));
assert.equal(key(18), [(0x2fbc >> 5) % 128, 0x2fbc % 32].join("、"));
assert.equal(key(20), String(60 + 4 + 6 + 2 * 3));
assert.equal(key(34), 12000 / (250 * Math.log2(64)) + " ms");
assert.equal(1056768 / 2048, 516);
assert.equal(Math.ceil(1035 / 2), 518);
assert.equal((0xabcd + 0xf001) & 65535, 0x9bce);
function stack(n, max) {
  const result = [];
  function go(next, s, p) {
    if (p.length === n) {
      result.push(p);
      return;
    }
    if (next <= n && s.length < max) go(next + 1, s + next, p);
    if (s) go(next, s.slice(0, -1), p + s.at(-1));
  }
  go(1, "", "");
  return result;
}
for (let n = 2; n <= 8; n++) {
  const all = stack(n, n);
  assert.equal(stack(n, 2).length, 2 ** (n - 1));
  assert.equal(
    all.filter((s) => s.startsWith("2")).length,
    stack(n - 1, n).length,
  );
  for (const s of all)
    for (let i = 0; i < n; i++)
      for (let j = i + 1; j < n; j++)
        for (let k = j + 1; k < n; k++) assert(!(s[i] > s[k] && s[k] > s[j]));
}
assert.deepEqual(
  stack(4, 2)
    .filter((x) => x[0] === "2")
    .sort(),
  ["2134", "2143", "2314", "2341"],
);
assert.deepEqual(
  stack(4, 4)
    .filter((x) => x[0] === "2")
    .sort(),
  ["2134", "2143", "2314", "2341", "2431"],
);
console.log(
  "PASS 2026 review, 312 enumeration, 40+7 marks, 40 variations",
  marks,
);
let count = 0;
for (const lab of [nearest, ...challenges]) {
  for (const [stdin, expected] of lab.cases) {
    const res = await runCode({
      language: "cpp",
      code: program(lab),
      stdin,
      timeoutMs: 10000,
    });
    assert(res.ok, res.stderr);
    assert.equal(res.stdout.trim().replace(/\r/g, ""), expected);
    count++;
  }
}
console.log("PASS C++17", count);
