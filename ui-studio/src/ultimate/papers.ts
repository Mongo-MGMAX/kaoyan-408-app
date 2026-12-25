import { paperCO } from "./paperCO";
import { paperOS } from "./paperOS";
import { paperDS } from "./paperDS";
import { paperCN } from "./paperCN";
import { trendCO, trendOS, trendDS, trendCN } from "./paperTrend2027";
import { codeCO, codeOS, codeDS, codeCN } from "./paperCode2027";
import type { Question, Discipline } from "./format";
export const order: Discipline[] = ["CO", "OS", "DS", "CN"];
const build = {
  CO: (v: boolean) => [...paperCO(v), ...trendCO(v), ...codeCO(v)],
  OS: (v: boolean) => [...paperOS(v), ...trendOS(v), ...codeOS(v)],
  DS: (v: boolean) => [...paperDS(v), ...trendDS(v), ...codeDS(v)],
  CN: (v: boolean) => [...paperCN(v), ...trendCN(v), ...codeCN(v)],
};
export const letters = "ABCD";
function arrange(seed: number, totalSingle: number) {
  const positions = Array.from({ length: totalSingle }, (_, i) => i % 4);
  for (let i = positions.length - 1; i > 0; i--) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const j = seed % (i + 1);
    [positions[i], positions[j]] = [positions[j], positions[i]];
  }
  return positions;
}
const rawBySubj = order.map((subject) => ({
  subject,
  a: build[subject](false),
  b: build[subject](true),
}));
const totalSingleCount = rawBySubj.reduce(
  (sum, item) => sum + item.a.filter((q) => q.options.length > 0).length,
  0,
);
const lists = [arrange(917, totalSingleCount), arrange(6059, totalSingleCount)];
function place(q: Question, i: number) {
  if (!q.options.length) return q;
  const correct = lists[i].pop()!;
  const options = q.options.slice();
  options.splice(correct, 0, ...options.splice(q.correct, 1));
  return { ...q, options, correct };
}
const orderedPapers = rawBySubj.flatMap(({ subject, a, b }) => {
  return a.map((x, i) => ({
    id: subject + "-" + String(i + 1).padStart(2, "0"),
    subject,
    title: x.title,
    big: !!x.parts.length,
    points: x.parts.reduce((s, p) => s + p[1], 0) || 2,
    forms: [place(x, 0), place(b[i], 1)],
  }));
});
// 四科纯随机穿插排序（确定性种子保证学习进度与复测位置稳定）
export const papers = (() => {
  const arr = orderedPapers.slice();
  let seed = 20270408;
  for (let i = arr.length - 1; i > 0; i--) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const j = seed % (i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
})();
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
