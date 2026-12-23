import { readFileSync } from "node:fs";
import { validate, compile } from "./schema.mjs";
const [kind = "lesson", ...files] = process.argv.slice(2);
if (!files.length && kind === "lesson")
  files.push("avl.json", "tcp.json", "mux.json");
if (!files.length) throw Error("validate <kind> <path...>");
for (const file of files) {
  try {
    const v = JSON.parse(readFileSync(file, "utf8").replace(/^\uFEFF/, ""));
    if (kind === "lesson") compile(v);
    else validate(kind, v);
    console.log("PASS", file);
  } catch (e) {
    console.error(file, e.message);
    process.exitCode = 1;
  }
}
