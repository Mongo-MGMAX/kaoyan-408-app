import { Store } from "./store.mjs";
import { readFileSync, existsSync, statSync } from "node:fs";
import { createPublicKey } from "node:crypto";
const [db, key] = process.argv.slice(2);
const store = new Store(
  db,
  existsSync(key) ? createPublicKey(readFileSync(key)) : null,
);
process.parentPort.on("message", ({ data: { id, file } }) => {
  try {
    if (file && statSync(file).size > 8388608) throw Error("Pack too large");
    const value = file
      ? store.install(readFileSync(file, "utf8"))
      : store.status();
    process.parentPort.postMessage({ id, value });
  } catch (e) {
    process.parentPort.postMessage({ id, error: e.message });
  }
});
