import { paperCO } from "./paperCO";
import { paperOS } from "./paperOS";
import { paperDS } from "./paperDS";
import { paperCN } from "./paperCN";
import type { Question, Discipline } from "./format";
export const order: Discipline[] = ["CO", "OS", "DS", "CN"];
const build = { CO: paperCO, OS: paperOS, DS: paperDS, CN: paperCN };
export const letters = "ABCD";
function arrange(seed: number) {
  const positions = Array.from({ length: 102 }, (_, i) => i % 4);
  for (let i = positions.length - 1; i > 0; i--) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const j = seed % (i + 1);
    [positions[i], positions[j]] = [positions[j], positions[i]];
  }
  return positions;
}
const lists = [arrange(917), arrange(6059)];
function place(q: Question, i: number) {
  if (!q.options.length) return q;
  const correct = lists[i].pop()!;
  const options = q.options.slice();
  options.splice(correct, 0, ...options.splice(q.correct, 1));
  return { ...q, options, correct };
}
export const papers = order.flatMap((subject) => {
  const a = build[subject](false),
    b = build[subject](true);
  return a.map((x, i) => ({
    id: subject + "-" + String(i + 1).padStart(2, "0"),
    subject,
    title: x.title,
    big: !!x.parts.length,
    points: x.parts.reduce((s, p) => s + p[1], 0) || 2,
    forms: [place(x, 0), place(b[i], 1)],
  }));
});
export type Paper = (typeof papers)[number];
export const KEY = "408.ultimate.paper.v1";
export const DAY = 86400000;
export type Answer = {
  choice: number;
  text: string[];
  grades: number[];
  phase: "edit" | "mark" | "miss" | "wait" | "done";
  variant: 0 | 1;
  due: number;
  errors: number;
  note: string;
};
export function blank(errors = 0, variant: 0 | 1 = 0): Answer {
  return {
    choice: -1,
    text: [],
    grades: [],
    phase: "edit",
    variant,
    due: 0,
    errors,
    note: "",
  };
}
export function grade(x: Paper, e: Answer, now: number): Answer {
  const q = x.forms[e.variant];
  if (e.phase === "edit" && x.big)
    return q.parts.every((_, i) => e.text[i]?.trim())
      ? { ...e, phase: "mark" }
      : e;
  if (
    x.big
      ? e.phase !== "mark" ||
        !q.parts.every(
          (p, i) =>
            Number.isInteger(e.grades[i]) &&
            e.grades[i] >= 0 &&
            e.grades[i] <= p[1],
        )
      : e.phase !== "edit" || !q.options[e.choice]
  )
    return e;
  const ok = x.big
    ? q.parts.every((p, i) => p[1] === e.grades[i])
    : q.correct === e.choice;
  if (!ok) return { ...e, errors: e.errors + 1, phase: "miss" };
  return {
    ...e,
    phase: e.variant ? "done" : "wait",
    due: e.variant ? 0 : now + DAY,
  };
}
export function retry(e: Answer, now: number) {
  if (e.phase === "wait" && now >= e.due) return blank(e.errors, 1);
  if (e.phase === "miss" && e.note.trim()) return blank(e.errors);
  return e;
}
