// Run in ui-studio with a local GCC / G++ and a Python-enabled GDB.
import { build } from "esbuild";
import assert from "node:assert/strict";
import { traceCode } from "../../../desktop/trace.mjs";
const bundle = await build({
  entryPoints: ["src/data/curriculum.ts"],
  bundle: true,
  write: false,
  format: "esm",
});
const { exercises, units } = await import(
  "data:text/javascript;base64," +
    Buffer.from(bundle.outputFiles[0].contents).toString("base64")
);
assert(units.length >= 52);
for (const unit of units) assert.equal(unit.length, 5);
assert.equal(new Set(exercises.map((e) => e.id)).size, units.length * 5);
const normalize = (s) => s.replace(/\s+/g, " ").trim();
const list = exercises.filter(
  (e) => !process.argv[2] || new RegExp(process.argv[2]).test(e.id),
);
let next = 0,
  fail = 0,
  capped = 0;
async function worker() {
  while (next < list.length) {
    const f = list[next++];
    try {
      const r = await traceCode({
        language: f.language,
        code: f.code,
        stdin: f.defaultStdin,
      });
      assert(
        r.frames.every(
          (x) => x.line > 0 && x.line <= f.code.split("\n").length,
        ),
      );
      if (r.limited) {
        console.log("LIMIT", f.id);
        capped++;
      } else {
        assert.equal(r.exit, 0);
        assert.equal(
          normalize(r.output),
          normalize(f.testCases[0].expectedStdout),
        );
      }
      if (f.id === "cpp-stack")
        assert(r.frames.some((x) => x.vars.s === "[3, 8, 5]"));
    } catch (e) {
      fail++;
      console.log("FAIL", f.id, e.message.slice(0, 360));
    }
    if (next % 25 === 0) console.log("traced", next);
  }
}
await Promise.all([worker(), worker(), worker()]);
console.log({ traces: next, fail, capped });
assert.equal(fail, 0);
