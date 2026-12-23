import Ajv from "ajv/dist/2020.js";
import formats from "ajv-formats";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { apply, check, unique } from "./domain.mjs";
const ajv = formats(new Ajv({ strict: true }));
const validators = new Map(
  ["figure", "animation", "knowledge", "question"].map((k) => [
    k,
    ajv.compile(
      JSON.parse(
        readFileSync(
          new URL("../contracts/" + k + ".schema.json", import.meta.url),
        ),
      ),
    ),
  ]),
);
export function validate(kind, v) {
  const test = validators.get(kind);
  assert(test, "unknown type");
  if (!test(v))
    throw Error(kind + " " + ajv.errorsText(test.errors).slice(0, 900));
  if (kind === "figure") check(v);
  if (kind === "knowledge") assert(!v.prerequisiteIds.includes(v.id));
  if (kind === "question") {
    if (v.origin !== "original")
      assert(
        new Set(v.sources.map((x) => x.upstreamGroup)).size >=
          (v.reviewStatus === "reviewed" ? 2 : 1),
        "independent sources",
      );
    if (v.kind === "single") {
      unique(v.options.map((x) => x.id));
      assert(v.options.some((t) => t.id === v.correctOptionId));
    } else {
      unique(v.parts.map((x) => x.id));
      assert.equal(
        v.parts.reduce((n, t) => n + t.points, 0),
        v.points,
      );
    }
  }
  if (kind === "animation") {
    const map = new Map(v.steps.map((s) => [s.id, s])),
      seen = new Set();
    let id = v.startStep;
    while (id !== null) {
      const s = map.get(id);
      assert(s && !seen.has(id), "cycle or missing step");
      seen.add(id);
      const q = s.awaitingInput;
      if (q) {
        unique(q.choices);
        assert(q.choices.includes(q.answer) && q.onCorrect.next === s.next);
      }
      id = s.next;
    }
    assert.equal(seen.size, v.steps.length, "unreachable or duplicate step");
  }
}
function matches(ref, obj) {
  assert(
    ref?.id === obj.id && ref.revision === obj.revision,
    "revision mismatch",
  );
}
export function compile({ figure, animation, question, knowledge }) {
  for (const [k, v] of Object.entries({
    figure,
    animation,
    question,
    knowledge,
  }))
    validate(k, v);
  matches(animation.figureRef, figure);
  matches(question.figureRef, figure);
  assert(
    question.knowledgeIds.includes(knowledge.id) &&
      question.subject === knowledge.subject,
  );
  assert(
    knowledge.lessonRefs.some(
      (x) => x.id === animation.id && x.revision === animation.revision,
    ),
  );
  const scene = structuredClone(figure),
    frames = [];
  let id = animation.startStep;
  while (id !== null) {
    const step = animation.steps.find((s) => s.id === id);
    for (const op of step.ops) apply(scene, op);
    frames.push({ scene: structuredClone(scene), step });
    id = step.next;
  }
  check(scene, true);
  return frames;
}
