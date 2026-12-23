import assert from "node:assert/strict";
import { build } from "esbuild";
import { loadContentBanks } from "../../../desktop/compiler.mjs";

const r = await build({
  entryPoints: ["src/data/sprint.ts"],
  write: false,
  bundle: true,
  format: "esm",
});
const {
  GRAD_THRESHOLD,
  modes,
  years,
  mockModes,
  plan,
  track,
  today,
} = await import(
  "data:text/javascript;base64," +
    Buffer.from(r.outputFiles[0].contents).toString("base64")
);

const svBuild = await build({
  entryPoints: ["src/data/smartVariants.ts"],
  write: false,
  bundle: true,
  format: "esm",
});
const { VARIANT_TEMPLATES } = await import(
  "data:text/javascript;base64," +
    Buffer.from(svBuild.outputFiles[0].contents).toString("base64")
);

const loaded = await loadContentBanks();
const bank = loaded.questions;
const extMocks = mockModes(loaded.mockPapers || []);
const histYears = years(bank);
const all = [...modes, ...extMocks, ...histYears];

assert.equal(GRAD_THRESHOLD, 125);
assert.equal(histYears.length, 5);

// Verify F3: EVERY historical paper composite question has multi-step rubric strictly summing to q.points!
for (const yp of histYears) {
  assert.equal(yp.items.length, 47);
  for (let i = 40; i < 47; i++) {
    const q = yp.items[i];
    assert(q.steps.length >= 2, `${yp.id} #${i + 1} must have multi-step rubric`);
    assert.equal(
      q.steps.reduce((s, [p]) => s + p, 0),
      q.points,
      `${yp.id} #${i + 1} rubric sum !== ${q.points}`,
    );
  }
}

// Verify F2: EVERY smart variant template generates 4 unique options and valid key across seeds
for (const tpl of VARIANT_TEMPLATES) {
  for (let seed = 0; seed < 8; seed++) {
    const q = tpl.generate(seed);
    assert.equal(q.options.length, 4, tpl.family);
    assert.equal(new Set(q.options).size, 4, `${tpl.family} dup options at seed ${seed}`);
    assert(q.key >= 0 && q.key < 4, tpl.family);
    assert(q.verifiedByCalculator === true);
  }
}

// Verify F4: Daily plan prioritizes weak points, injects smart variants, follows 1/3/7/14 spaced rep
const now = Date.now(),
  day = today();
const base125 = {
  id: "grad-sim-1",
  scores: [125, ...Array(46).fill(0)],
  start: now - 500,
  end: now - 400,
  pending: false,
  reviewed: true,
};
const full = {
  id: "full",
  scores: modes[0].items.map((q) => q.points),
  start: now - 123,
  end: now,
  pending: false,
};
full.scores[17] = 0;
const list = plan([full], bank, all, [], day);
assert(list.some((t) => t.key === "full:17"));
assert(list.some((t) => t.key.startsWith("gen:")));
assert(list.length >= 6);
const topic = list[0].topic;
const testDue = (logs, d) =>
  plan([full], bank, all, logs, day + d).some((t) => t.topic === topic);
const pass = { day, ok: true, key: list[0].key, topic };
assert(testDue([{ ...pass, ok: false }], 1));
const log = [pass, { ...pass, day: day + 1 }];
assert(!testDue(log, 2));
assert(testDue(log, 4));

// Verify F5: Strict 125 graduation exam boundary, migration, repeat/leaked/pending/hint/unreviewed exclusion & reset!
// 1. Legacy record migration: old 124 does NOT pass 125; exact 125 DOES pass!
const boundaryRun = [
  { ...base125, id: "p-124", scores: [124, ...Array(46).fill(0)] },
  { ...base125, id: "p-125a", scores: [125, ...Array(46).fill(0)] },
  // Repeat paper -> ineligible, does NOT increment streak
  { ...base125, id: "p-125a", scores: [140, ...Array(46).fill(0)] },
  // Pending / ungraded -> ineligible
  { ...base125, id: "p-pend", scores: [130, ...Array(46).fill(0)], pending: true },
  // Hint used -> ineligible
  { ...base125, id: "p-hint", scores: [135, ...Array(46).fill(0)], usedHint: true },
  // Analysis viewed -> ineligible
  { ...base125, id: "p-peek", scores: [135, ...Array(46).fill(0)], viewedAnalysis: true },
  // Disputed/unreviewed 2026 -> ineligible
  { ...base125, id: "year-2026", scores: [140, ...Array(46).fill(0)] },
  // Leaked question overlap -> ineligible
  { ...base125, id: "p-src", scores: [130, ...Array(46).fill(0)], questionIds: ["q-shared-1"] },
  { ...base125, id: "p-leak", scores: [140, ...Array(46).fill(0)], questionIds: ["q-shared-1"] },
  // Third valid unseen >= 125 -> reaches streak 3!
  { ...base125, id: "p-125c", scores: [125, ...Array(46).fill(0)], questionIds: ["q-fresh-99"] },
];
const tracked = track(boundaryRun);
assert.equal(tracked[0].streak, 0, "124 must NOT pass 125 threshold");
assert.equal(tracked[1].streak, 1, "125 exact MUST pass");
assert.equal(tracked[2].streak, 1, "Repeat paper must not increment");
assert.equal(tracked[3].streak, 1, "Pending paper must not increment");
assert.equal(tracked[4].streak, 1, "Hinted paper must not increment");
assert.equal(tracked[5].streak, 1, "Analysis-viewed paper must not increment");
assert.equal(tracked[6].streak, 1, "Unreviewed/disputed 2026 must not increment");
assert.equal(tracked[7].streak, 2, "Valid unseen p-src increments to 2");
assert.equal(tracked[8].streak, 2, "Leaked overlap p-leak must not increment");
assert.equal(tracked[8].leaked, true);
assert.equal(tracked[9].streak, 3, "Third distinct valid unseen >=125 reaches graduation streak 3");

// Valid unseen paper < 125 MUST reset streak to 0!
const afterDrop = track([
  ...boundaryRun,
  { ...base125, id: "p-drop", scores: [124, ...Array(46).fill(0)], questionIds: ["q-fresh-100"] },
]);
assert.equal(afterDrop.at(-1).streak, 0, "Valid new paper scoring 124 must reset streak to 0");

console.log(
  "PASS 125 boundary (124 fail / 125 pass), step rubrics, smart variants, exposure/leak exclusion, streak reset",
  { histYears: histYears.length, extMocks: extMocks.length, variantTemplates: VARIANT_TEMPLATES.length },
);
