import { nearest, challenges } from "./practical";
import { transfers } from "./transfer";
import { asLesson } from "./codeTemplates";
import c from "./unit0";
import middle from "./unit11";
import ds from "./unit22";
import {
  CODE_TEMPLATES as originals,
  type CodeWorkspaceFile,
} from "./codeTemplates";
import { guide as originalGuide } from "./practiceGuide";
export const guide = { ...originalGuide };
export const words: Record<string, string> = {
  "ds-kmp-nextval": "while",
  "ds-dijkstra-cpp": "for",
  "ds-avl-rotate": "struct",
  "ds-heapsort-c": "for",
  "2024-41-topo": "if",
  "2025-41-suffix": "for",
  "2026-41-bst": "return",
  "2027-41-window": "while",
};
const stages = [
  "第一阶 · C 语言基础",
  "第二阶 · C++ 与 STL",
  "第三阶 · 408 数据结构",
  "第三阶 · 历年 41 题练习",
] as const;
export const groups = [
  ...stages,
  "第四阶 · 2026 迁移训练",
  "第五阶 · 组成原理底层实操",
  "第六阶 · 操作系统内核实操",
  "第七阶 · 408 数据结构进阶",
  "第八阶 · 计算机网络协议实操",
  "自定义练习",
] as const;
const lessons: CodeWorkspaceFile[] = [...c, ...middle, ...ds].map((l) => {
  const {
    id,
    language,
    title,
    word,
    q,
    right,
    wrong,
    anchor,
    why,
    task,
    code,
    cases,
  } = l;
  guide[id] = [title, q, right, wrong, anchor, why, task];
  words[id] = word;
  return {
    id,
    language,
    filename: title + "." + language,
    code,
    defaultStdin: cases[0][0],
    description: task,
    kidHint: why,
    complexityTarget: "关键语句 · " + anchor,
    folder: id.startsWith("c-")
      ? stages[0]
      : id.startsWith("cpp-")
        ? stages[1]
        : stages[2],
    testCases: cases.map(([stdin, expectedStdout], i) => ({
      name: i ? "变化样例" : "基础样例",
      stdin,
      expectedStdout,
    })),
  };
});
const byId = new Map(originals.map((f) => [f.id, f]));
const order: Record<string, string> = {
  "ds-level": "ds-kmp-nextval",
  "ds-bst": "ds-avl-rotate",
  "ds-merge": "ds-heapsort-c",
  "ds-topo": "ds-dijkstra-cpp",
};
export const CODE_TEMPLATES: CodeWorkspaceFile[] = [];
for (const lesson of lessons) {
  CODE_TEMPLATES.push(lesson);
  const extra = byId.get(order[lesson.id]);
  if (extra) CODE_TEMPLATES.push({ ...extra, folder: stages[2] });
}
for (const t of originals.filter((t) => t.linkedQuestionId).reverse())
  CODE_TEMPLATES.push({ ...t, folder: stages[3] });

CODE_TEMPLATES.push(
  { ...byId.get("2026-41-bst")!, folder: "第四阶 · 2026 迁移训练" },
  ...[...challenges, ...transfers].map(asLesson),
);
for (const l of [nearest, ...challenges, ...transfers]) {
  guide[l.id] = [
    l.title,
    l.question,
    l.right,
    l.wrong,
    l.anchor,
    l.why,
    l.task,
  ];
  words[l.id] = l.word;
}

import basics from "./drills/basics";
import stl from "./drills/stl";
import linear from "./drills/linear";
import trees from "./drills/trees";
import graphs from "./drills/graphs";
import applied from "./drills/applied";
import systems from "./drills/systems";
import { CO_UNITS, type UnitSpec } from "./units/coUnits";
import { CO_UNITS_EXTRA_1 } from "./units/coUnitsExtra1";
import { CO_UNITS_EXTRA_2 } from "./units/coUnitsExtra2";
import { OS_UNITS } from "./units/osUnits";
import { OS_UNITS_EXTRA_1 } from "./units/osUnitsExtra1";
import { OS_UNITS_EXTRA_2 } from "./units/osUnitsExtra2";
import { DS_CN_UNITS_EXTRA } from "./units/dsCnUnitsExtra";

const EXTRA_UNITS: UnitSpec[] = [
  ...CO_UNITS,
  ...CO_UNITS_EXTRA_1,
  ...CO_UNITS_EXTRA_2,
  ...OS_UNITS,
  ...OS_UNITS_EXTRA_1,
  ...OS_UNITS_EXTRA_2,
  ...DS_CN_UNITS_EXTRA,
];

type Drill = (typeof basics)["c-start"][number];
const drills: Record<string, Drill[]> = {
  ...basics,
  ...stl,
  ...linear,
  ...trees,
  ...graphs,
  ...applied,
  ...systems,
};

function buildExtraUnits(): CodeWorkspaceFile[][] {
  return EXTRA_UNITS.map((unit) => {
    const built = unit.items.map((item, idx): CodeWorkspaceFile => {
      const id = idx === 0 ? unit.id : `${unit.id}::${idx + 1}`;
      guide[id] = [
        item.title,
        item.question,
        item.right,
        item.wrong,
        item.anchor,
        item.why,
        item.task,
      ];
      words[id] = item.word;
      return {
        id,
        filename: `${item.title}.${unit.language}`,
        folder: unit.folder,
        language: unit.language,
        description: `${item.why} ${item.task}`,
        kidHint: item.why,
        complexityTarget: `关键语句 · ${item.anchor}`,
        defaultStdin: item.cases[0][0],
        code: item.code.endsWith("\n") ? item.code : item.code + "\n",
        testCases: item.cases.map(([stdin, expectedStdout], j) => ({
          name: j === 0 ? "基础样例" : j === 1 ? "边界样例" : `检验样例 ${j + 1}`,
          stdin,
          expectedStdout,
        })),
      };
    });
    CODE_TEMPLATES.push(built[0]);
    return built;
  });
}

const baseUnits = CODE_TEMPLATES.map((base) => [
  base,
  ...drills[base.id].map((d, i): CodeWorkspaceFile => {
    const id = base.id + "::" + (i + 2);
    const task = "换成输入「" + d.inputs[1] + "」，先手算再运行。";
    guide[id] = [
      d.title,
      "用默认输入「" + d.inputs[0] + "」，程序会输出什么？",
      d.outputs[0],
      d.wrong,
      d.anchor,
      d.why,
      task,
    ];
    words[id] =
      [
        "priority_queue",
        "stack",
        "queue",
        "vector",
        "sort",
        "while",
        "for",
        "if",
        "printf",
        "cout",
        "int",
      ].find((w) => d.code.includes(w)) || "int";
    return {
      id,
      filename: d.title + "." + base.language,
      folder: base.folder,
      language: base.language,
      description: d.hint + " " + d.title + "。",
      kidHint: d.why,
      complexityTarget: "默认输入 " + d.inputs[0],
      defaultStdin: d.inputs[0],
      code: d.code + "\n",
      testCases: d.inputs.map((stdin, j) => ({
        name: j ? "变化样例" : "基础样例",
        stdin,
        expectedStdout: d.outputs[j],
      })),
    };
  }),
]);
export const units = [...baseUnits, ...buildExtraUnits()];
export const exercises = units.flat();
export const lessonNumber = (id: string) =>
  CODE_TEMPLATES.findIndex((t) => t.id === id.split("::")[0]) + 1;
