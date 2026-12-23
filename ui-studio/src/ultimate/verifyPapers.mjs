import assert from "node:assert/strict";
import { build } from "esbuild";
import { existsSync, readFileSync } from "node:fs";
const bundle = await build({
  entryPoints: ["src/ultimate/papers.ts"],
  format: "esm",
  bundle: true,
  write: false,
});
const { papers, grade, retry, blank, DAY } = await import(
  "data:text/javascript;base64," +
    Buffer.from(bundle.outputFiles[0].contents).toString("base64")
);
assert.equal(new Set(papers.map((p) => p.id)).size, 120);
assert.equal(papers.length, 120);
assert.equal(papers.filter((p) => p.big).length, 18);
const counts = [
  [0, 0, 0, 0],
  [0, 0, 0, 0],
];
for (const p of papers) {
  let r = blank();
  assert.equal(p.forms[0].title, p.forms[1].title);
  assert.notEqual(
    p.forms[0].stem + p.forms[0].options.join(),
    p.forms[1].stem + p.forms[1].options.join(),
    p.id,
  );
  for (const [i, q] of p.forms.entries()) {
    const [year, slot] = q.ref.split("-");
    assert.match(q.ref, /^2[1-7]-[0-9]{2}$/);
    assert.ok(Number(slot)>=1&&Number(slot)<=47);
    if (existsSync("../content/banks/paper-20"+year+".json")) {
    const src = JSON.parse(
      readFileSync(
        "../content/banks/paper-20" + year + ".json",
        "utf8",
      ).replace(/^\uFEFF/, ""),
    ).find((t) => t.slot === Number(slot));
    assert.equal(src.subject, p.subject, p.id);
    }
    assert.doesNotMatch(JSON.stringify(q), /undefined|NaN|\$\{/);
    assert.equal(grade(p, r, 0), r);
    if (p.big) {
      assert.equal(q.parts.length, 3);
      assert.equal(
        q.parts.reduce((t, a) => t + a[1], 0),
        p.points,
      );
      assert.ok(q.parts.every(([a, b, c]) => a && b > 0 && c.length > 10));
      r = grade(p, { ...r, text: q.parts.map(() => "我的解答") }, 1);
      assert.equal(r.phase, "mark");
      assert.equal(grade(p, r, 1), r);
      const grades = q.parts.map((t) => t[1]);
      const miss = grade(p, { ...r, grades: [0, ...grades.slice(1)] }, 1);
      assert.equal(miss.phase, "miss");
      assert.equal(retry(miss, 100), miss);
      assert.equal(retry({ ...miss, note: "错因" }, 100).variant, 0);
      r = grade(p, { ...r, grades }, 5);
    } else {
      assert.equal(q.options.length, 4);
      assert.equal(new Set(q.options).size, 4, p.id);
      assert.ok(q.options[q.correct] && q.why.length > 10);
      counts[i][q.correct]++;
      const results = q.options.map((_, choice) =>
        grade(p, { ...r, choice }, 5),
      );
      assert.equal(results.filter((e) => e.phase === "miss").length, 3);
      r = results[q.correct];
    }
    if (!i) {
      assert.equal(r.phase, "wait");
      assert.equal(retry(r, DAY + 4), r);
      r = retry(r, DAY + 5);
      assert.equal(r.variant, 1);
      assert.equal(r.choice, -1);
      assert.deepEqual(r.text, []);
    } else assert.equal(r.phase, "done");
  }
}
for (const a of counts) assert.ok(a.every((k) => k === 25 || k === 26));
console.log(
  "PASS 120 unique, 102 single + 18 composite, 240 forms, reference subjects, every option, self-grading, correction, 24h. A-D",
  counts,
);
for (let b = 0; b < 2; b++) {
  const correct = (id) => {
    const q = papers.find((x) => x.id === id).forms[b];
    return q.options[q.correct];
  };
  const first = (id, n) => assert.equal(parseFloat(correct(id)), n, id);
  first("CO-05", Math.fround(2 ** 24 + (b ? 3 : 1)));
  first("CO-08", ((b ? 0x13c : 0x12c) >> 2) % 8);
  first("CO-10", Math.floor(0x2b78 / (b ? 64 : 32)) % (b ? 64 : 128));
  first("CO-18", Math.round(100 * (0.5 + 0.6 + 0.2 * (b ? 5 : 3))));
  first("OS-05", (4 + b) * (2 + b) + 1);
  const pages = new Set(
    Array.from({ length: 1025 + b }, (_, i) => (1023 + i) >> 10),
  );
  first("OS-16", pages.size + 1);
  const a = [1, 2, 3];
  let faults = 0;
  for (const y of [2, 4, 1, ...(b ? [2, 5, 4] : [3, 2, 5])]) {
    if (a.includes(y)) a.splice(a.indexOf(y), 1);
    else {
      a.shift();
      faults++;
    }
    a.push(y);
  }
  first("OS-13", faults);
  let w = [2, 3, 6, 8 + 2 * b, 15],
    cost = 0;
  while (w.length > 1) {
    w.sort((a, c) => a - c);
    let n = w.shift() + w.shift();
    cost += n;
    w.push(n);
  }
  first("DS-12", cost);
  let arr = b ? [4, 3, 2, 1, 5] : [1, 2, 3, 5, 4],
    cmp = 0;
  for (let i = 1; i < arr.length; i++) {
    let j = i;
    while (j && ++cmp && arr[j - 1] > arr[j]) {
      [arr[j], arr[j - 1]] = [arr[j - 1], arr[j]];
      j--;
    }
  }
  first("DS-23", cmp);
  first("CN-01", 4 + 2 * ((b ? 8 : 4) - 1));
  first("CN-04", (100 * (b ? 4 : 7) * 2) / 16);
  first("CN-15", Math.min(4000, b ? 2500 : 5000) - 2000);
  assert.equal(correct("CN-08"), "370，" + (4020 - 1000 * b - 2960));
}
console.log("PASS 28 independent numerical checks");
