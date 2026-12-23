// Local signing helper. Private keys never enter the lesson envelope.
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import {
  generateKeyPairSync,
  createPrivateKey,
  createPublicKey,
} from "node:crypto";
import { seal, Store } from "./store.mjs";
import assert from "node:assert/strict";
const [command, key, input, out] = process.argv.slice(2);
const write = (path, data) =>
  writeFileSync(path, data, { flag: "wx", mode: 0o600 });
if (command === "init") {
  assert(
    key && input && !existsSync(key) && !existsSync(input) && key !== input,
    "provide two new paths",
  );
  const pair = generateKeyPairSync("ed25519");
  write(key, pair.privateKey.export({ type: "pkcs8", format: "pem" }));
  write(input, pair.publicKey.export({ type: "spki", format: "pem" }));
} else if (command === "sign") {
  const secret = createPrivateKey(readFileSync(key));
  const pack = JSON.parse(readFileSync(input, "utf8").replace(/^\uFEFF/, ""));
  const signed = seal(pack, secret);
  const db = new Store(":memory:", createPublicKey(secret));
  console.log(db.install(signed));
  db.db.close();
  write(out, signed);
} else
  throw Error(
    "init <private.pem> <trusted.pem> | sign <private.pem> <pack.json> <out.408pack>",
  );
