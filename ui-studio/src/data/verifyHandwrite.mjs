// From ui-studio: node src/data/verifyHandwrite.mjs
import assert from "node:assert/strict";
import { build } from "esbuild";
import { runCode } from "../../../desktop/compiler.mjs";

const result = await build({
  stdin: {
    contents: "export * from './handwrite';export {units} from './curriculum'",
    resolveDir: "src/data",
  },
  bundle: true,
  format: "esm",
  write: false,
});
const { handTasks, handById, withDriver, isBlankAnswer, units } = await import(
  "data:text/javascript;base64," +
    Buffer.from(result.outputFiles[0].contents).toString("base64")
);
assert.equal(handTasks.length, 24);
assert.equal(handById.size, handTasks.length);
let runs = 0;
const issues = [];
for (const t of handTasks) {
  assert(units.some((u) => u[0].id === t.id), t.id);
  assert(t.prompt && t.target && t.explain && t.format && t.cases.length >= 5);
  assert.equal(new Set(t.cases.map((c) => c.stdin)).size, t.cases.length);
  assert(!t.starter.includes("main(") && !t.starter.includes("return "));
  assert(isBlankAnswer(t, t.starter));
  assert(isBlankAnswer(t, t.starter.replace("// 在这里写算法", " /* 空白 */ ")));
  assert(!isBlankAnswer(t, t.solution));
  for (const tc of t.cases) {
    for (const language of ["c", "cpp"]) {
      const r = await runCode({
        language, code: withDriver(t, t.solution), stdin: tc.stdin, timeoutMs: 5000,
      });
      if (!r.ok || r.stdout.trim() !== tc.expectedStdout) {
        issues.push([t.id, tc.name, language, tc.expectedStdout, r.stdout, r.stderr]);
      }
      ++runs;
    }
  }
}
assert.deepEqual(issues, []);
const t = handById.get("ds-reverse");
for (const body of [
  "int x = head->data; head->data = head->next->data; head->next->data = x; return head;",
  "Node *p = head->next; p->next = head; return p;",
]) {
  const r = await runCode({
    language: "c",
    code: withDriver(t, t.starter.replace("// 在这里写算法", body)),
    stdin: "2 2 8\n",
  });
  assert.equal(r.phase, "run");
  assert.equal(r.exitCode, 1);
}
console.log(`PASS ${handTasks.length} tasks, ${runs / 2} cases, ${runs} C11/C++17 runs, 2 invalid list implementations rejected`);
