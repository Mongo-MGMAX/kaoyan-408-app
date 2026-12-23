// Run from ui-studio via node src/data/verifyCourse.mjs
import { build } from "esbuild";
import { runCode } from "../../../desktop/compiler.mjs";
import { writeFileSync } from "node:fs";
import assert from "node:assert/strict";
const { outputFiles } = await build({
  entryPoints: ["src/data/curriculum.ts"],
  bundle: true,
  write: false,
  format: "esm",
});
const {
  exercises: course,
  units,
  guide,
  words,
} = await import(
  "data:text/javascript;base64," +
    Buffer.from(outputFiles[0].contents).toString("base64")
);
const normalize = (s) =>
  s
    .replace(/\r/g, "")
    .split("\n")
    .map((x) => x.trimEnd())
    .join("\n")
    .trim();
assert(units.length >= 52, "Expected at least 52 units");
for (const unit of units) {
  assert.equal(unit.length, 5);
  assert.equal(new Set(unit.map((x) => x.code)).size, 5);
  assert.equal(new Set(unit.map((x) => guide[x.id][0])).size, 5);
}
assert.equal(course.length, units.length * 5);
assert.equal(new Set(course.map((f) => f.id)).size, course.length);
const jobs = [];
let count = 0,
  failures = 0,
  section = "";
let doc =
  "# C、C++ 与 408 数据结构课程\n\n全课共 52 个单元，每单元 5 题。下拉框选单元，数字按钮切题。使用「演示模拟」逐步查看当前源码与输入的执行轨迹，高亮行即将执行。此功能需要本地 GDB 和 GCC 工具链，仅运行可信代码。每课先猜答案，再定位关键行，最后改输入或代码并运行。在编辑器空行键入表中触发词，用方向键选择，Enter 插入，Tab 跳到下一处。练习结束可撤销试写片段。点击评测，通过本课全部样例后在本机记录完成。\n\nC 使用 C11，C++ 使用 C++17。第 41 题为按年份整理的编程练习，输入输出及测试数据为教学设计，不代替原卷。KMP 输出采用从 1 开始的位置，表中 0 表示无可用前缀，比较次数只统计匹配阶段。\n";
for (const [i, f] of course.entries()) {
  const g = guide[f.id];
  if (section !== f.folder) {
    section = f.folder;
    doc +=
      "\n## " +
      section +
      "\n\n| 课次 | 主题 | 语言 | 学习重点 | 补全 | 动手验证 |\n|---|---|---|---|---|---|\n";
  }
  doc +=
    "| " +
    [
      Math.floor(i / 5) + 1 + "." + ((i % 5) + 1),
      (f.linkedQuestionId ? f.id.slice(0, 4) + " · " : "") + g[0],
      f.language === "c" ? "C" : "C++",
      g[5],
      "`" + words[f.id] + "`",
      g[6],
    ]
      .map((x) => String(x).replaceAll("|", "\\|"))
      .join(" | ") +
    " |\n";
  if (!f.code.includes(g[4]) || !words[f.id] || !f.testCases.length) {
    console.log("Bad guide", f.id, g[4]);
    failures++;
  }
  for (const tc of f.testCases) {
    jobs.push(async () => {
      const r = await runCode({
        language: f.language,
        code: f.code,
        stdin: tc.stdin,
        timeoutMs: 10000,
      });
      if (!r.ok || normalize(r.stdout) !== normalize(tc.expectedStdout)) {
        console.log(f.id, r.stderr, r.stdout, tc.expectedStdout);
        failures++;
      }
      count++;
    });
  }
}
let index = 0;
async function work() {
  while (index < jobs.length) {
    await jobs[index++]();
    if (count % 100 === 0) console.log(count);
  }
}
await Promise.all([work(), work(), work()]);
console.log({
  units: units.length,
  exercises: course.length,
  cases: count,
  failures,
});
assert.equal(failures, 0);
if (process.argv.includes("--docs"))
  writeFileSync(
    "../docs/10_cpp_ds_curriculum.md",
    doc +
      "\n## 验证\n\n在 ui-studio 执行 `node src/data/verifyCourse.mjs`，按各课默认语言真实编译并逐项比较输出。当前共 " +
      count +
      " 个样例。\n",
  );
