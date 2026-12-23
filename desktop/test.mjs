import test from "node:test";
import assert from "node:assert/strict";
import { generateKeyPairSync } from "node:crypto";
import { readFileSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Store, seal } from "./store.mjs";
import { compile, validate } from "./schema.mjs";
import { Player, transition } from "./player.mjs";
import { apply } from "./domain.mjs";
const { privateKey, publicKey } = generateKeyPairSync("ed25519");
const load = (id) => JSON.parse(readFileSync(id + ".json"));
const pack = (lessons, release = 1, withdrawn = []) =>
  seal(
    {
      packId: "week1",
      scope: "personal",
      schemaVersion: "0.2",
      release,
      lessons,
      withdrawn,
    },
    privateKey,
  );
for (const id of ["avl", "tcp", "mux"])
  test(
    id + " signed import -> answer -> playback -> correction -> regrade",
    (t) => {
      const dir = mkdtempSync(join(tmpdir(), "408-")),
        file = join(dir, "probe.db");
      let store = new Store(file, publicKey);
      t.after(() => {
        store.db.close();
        rmSync(dir, { recursive: true, force: true });
      });
      const l = load(id);
      store.install(pack([l]));
      const attempt = store.submit("week1", id, 1, "A");
      const p = new Player(compile(store.item("week1", id)));
      p.play();
      p.tick();
      assert.equal(p.status, "awaitingInput");
      const frame = p.frame,
        q = frame.step.awaitingInput;
      for (let i = 0; i < 100; i++) p.answer(q.choices[1]);
      p.mode = "408";
      p.next();
      assert.equal(p.frame, frame);
      assert.equal(p.view.text, frame.step.formalText);
      p.answer(q.answer);
      p.next();
      p.mode = "story";
      assert(p.view.analogyBoundary);
      p.play();
      p.tick();
      assert.equal(p.status, "completed");
      const end = p.frame.scene,
        m = end.model;
      if (id === "avl") {
        assert.equal(m.root, "n2");
        assert.equal(m.nodes.find((n) => n.id === "n4").left, "n3");
        assert.deepEqual(m.nodes.map((n) => n.key).sort(), [1, 2, 3, 4]);
      }
      if (id === "tcp") {
        assert.deepEqual(
          m.packets.map((x) => [x.seq, x.length, x.status]),
          [
            [100, 10, "lost"],
            [100, 10, "sent"],
          ],
        );
        assert.throws(() =>
          apply(structuredClone(end), {
            op: "tcp.receive",
            args: { packet: "p1" },
          }),
        );
      }
      if (id === "mux") assert.equal(m.selected, "bus-w");
      p.back();
      if (p.status === "awaitingInput") p.answer(q.answer);
      p.next();
      assert.deepEqual(p.frame.scene, end);
      assert.equal(transition(frame, end, 0.2, true).progress, 1);
      // Synthetic correction for regression only, never published.
      l.question.revision++;
      l.question.correctOptionId = "B";
      l.question.options.reverse();
      store.install(pack([l], 2));
      store.db.close();
      store = new Store(file, publicKey);
      const r = store.review(attempt);
      assert.deepEqual(
        [r.chosen, r.oldAnswer, r.newAnswer],
        [q.answer, q.answer, q.choices[1]],
      );
      assert(r.canRegrade);
      assert.equal(store.review(attempt, 2).originalScore, 2);
      assert.equal(store.db.prepare("SELECT score FROM grades").get().score, 0);
      assert.throws(() => store.review(attempt, 2));
      assert.throws(() => store.submit("week1", id, 1, "A"));
    },
  );
test("tamper, replay, transaction interruption, withdrawal and resurrection", () => {
  const s = new Store(":memory:", publicKey),
    l = load("avl"),
    raw = pack([l]);
  assert.throws(() => s.install(raw.replace("week1", "week2")), /signature/);
  s.install(raw);
  assert.throws(() => s.install(raw), /stale/);
  s.db.exec(
    "CREATE TRIGGER fault BEFORE INSERT ON active BEGIN SELECT RAISE(ABORT,'fault'); END",
  );
  assert.throws(() => s.install(pack([], 2, ["avl"])), /fault/);
  assert.equal(s.status()[0].release, 1);
  assert(s.item("week1", "avl"));
  s.db.exec("DROP TRIGGER fault");
  s.install(pack([], 2, ["avl"]));
  assert.throws(() => s.install(pack([l], 3)), /withdrawn/);
  assert(!s.item("week1", "avl"));
  s.db.close();
});
test("dispute disables scoring and duplicate sources fail review", () => {
  const l = load("avl"),
    q = l.question;
  q.origin = "recall";
  q.sources = Array(2).fill({
    url: "https://example.org/",
    locator: "p1",
    upstreamGroup: "same",
    capturedAt: "2026-12-22T00:00:00Z",
    covers: ["stem"],
  });
  assert.throws(() => compile(l), /independent/);
  q.reviewStatus = "disputed";
  const s = new Store(":memory:", publicKey);
  s.install(pack([l]));
  assert.equal(s.review(s.submit("week1", "avl", 1, "A")).originalScore, null);
  s.db.close();
});
test("unsafe SVG, missing anchors, invalid op, cycles and bad rotation", () => {
  for (const change of [
    (l) =>
      (l.figure.model.svg = l.figure.model.svg.replace(
        "<path",
        '<path onclick="go()"',
      )),
    (l) => l.figure.model.anchors.pop(),
    (l) => (l.animation.steps[0].ops[0].op = "evil"),
    (l) => (l.animation.steps[1].next = "s0"),
  ]) {
    const l = load("mux");
    change(l);
    assert.throws(() => compile(l));
  }
  const l = load("avl");
  l.animation.steps[1].ops[0].op = "tree.rotateLeft";
  assert.throws(() => compile(l));
});
test("registry matches schema and graph selection validates edges", () => {
  const reg = JSON.parse(
    readFileSync("../contracts/operator-registry.v0.2.json"),
  );
  const ops = JSON.parse(readFileSync("../contracts/animation.schema.json"))
    .properties.steps.items.properties.ops.items.oneOf;
  for (const [name, f] of Object.entries(reg.families)) {
    assert(Object.keys(f.operators).length <= 6);
    for (const [k, args] of Object.entries(f.operators))
      assert.deepEqual(
        ops.find((o) => o.properties.op.enum[0] === name + "." + k).properties
          .args,
        args,
      );
  }
  const f = {
    ...load("mux").figure,
    family: "graph",
    model: {
      nodes: ["a", "b"],
      edges: [{ id: "e", from: "a", to: "b", weight: 2 }],
      directed: true,
    },
  };
  validate("figure", f);
  apply(f, { op: "graph.select", args: { edge: "e" } });
  assert.equal(f.model.selected, "e");
  assert.throws(() => apply(f, { op: "graph.select", args: { edge: "x" } }));
});
import { execFileSync } from "node:child_process";
test("offline signing CLI and complete three-lesson snapshot", (t) => {
  const dir = mkdtempSync(join(tmpdir(), "408-pack-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const [key, pub, out] = ["private.pem", "trusted.pem", "demo.408pack"].map(
    (x) => join(dir, x),
  );
  const cli = (...args) =>
    execFileSync(process.execPath, ["pack.mjs", ...args], { stdio: "pipe" });
  cli("init", key, pub);
  cli("sign", key, "sample-pack.json", out);
  const db = new Store(":memory:", createPublicKey(readFileSync(pub)));
  db.install(readFileSync(out, "utf8"));
  for (const id of ["avl", "tcp", "mux"]) assert(db.item("week1", id));
  db.db.close();
});
import { createPublicKey } from "node:crypto";

import {
  detectToolchains,
  runCode,
  loadContentBanks,
  validRequest,
} from "./compiler.mjs";
import { scan } from "./banks.mjs";
import { mkdirSync, writeFileSync, linkSync } from "node:fs";
test("real C11 compile and stdin", async () => {
  const r = await runCode({
    language: "c",
    code: '#include <stdio.h>\nint main(void){int n;if(scanf("%d",&n)!=1)return 1;printf("%d",n*2);return 0;}',
    stdin: "204",
    timeoutMs: 10000,
  });
  assert(r.ok, r.stderr);
  assert.equal(r.stdout, "408");
});
test("C syntax error with line and column", async () => {
  const r = await runCode({
    language: "c",
    code: "int main(void){\n int x = ;\n return x;\n}",
  });
  assert.equal(r.phase, "compile");
  assert(!r.ok);
  assert(
    r.diagnostics.some(
      (d) => d.line === 2 && d.col > 0 && d.severity === "error",
    ),
    r.stderr,
  );
});
test("terminate infinite loop and remove working directory", async () => {
  const r = await runCode({
    language: "c",
    code: "#include <stdio.h>\n#include <direct.h>\nint main(void){char cwd[4096];puts(_getcwd(cwd,4096));fflush(stdout);while(1){}}",
    timeoutMs: 3000,
  });
  assert.equal(r.phase, "timeout");
  assert(!r.ok);
  assert.match(r.stdout, /study408-/);
  assert.throws(() => readFileSync(r.stdout.trim()), { code: "ENOENT" });
});
test("toolchain discovery, C++17, and C output limit", async () => {
  const tools = await detectToolchains();
  assert.deepEqual(
    tools.map((t) => t.language),
    ["c", "cpp"],
  );
  assert(tools.every((t) => t.version && t.available));
  for (const [language, code] of [
    ["cpp", "#include <iostream>\nint main(){std::cout<<408;}"],
  ]) {
    const r = await runCode({ language, code, stdin: "408", timeoutMs: 10000 });
    assert(r.ok, r.stderr);
    assert.equal(r.stdout.trim(), "408");
  }
  const r = await runCode({
    language: "c",
    code: "#include <stdio.h>\nint main(void){for(int i=0;i<300000;i++)putchar(120);}",
  });
  assert(r.truncated);
  assert.equal(r.stdout.length, 262144);
});
test("reject bad code requests", () => {
  for (const spec of [
    { language: "powershell" },
    { language: "python" },
    { language: "javascript" },
    { timeoutMs: -1 },
    { code: "中".repeat(50000) },
    { stdin: {} },
    { cwd: "D:" },
  ])
    assert(!validRequest({ language: "c", code: "", ...spec }));
});
test("loadContentBanks reads only allowed JSON and tolerates damaged files", async (t) => {
  const base = mkdtempSync(join(tmpdir(), "banks-"));
  t.after(() => rmSync(base, { recursive: true, force: true }));
  mkdirSync(join(base, "banks"));
  for (const [file, body] of Object.entries({
    "banks/a.json": '[{"id":1}]',
    "banks/b.json": '{"questions":[{"id":2}]}',
    "banks/c.json": "{",
    "banks/note.md": "[{}]",
    "gap-inventory-2024-2027.json": '{"total":188}',
    "conflict-ledger-samples.json": '[{"slot":46}]',
    "private.json": "[{}]",
  }))
    writeFileSync(join(base, file), body);
  linkSync(join(base, "private.json"), join(base, "banks/link.json"));
  const r = await scan(base);
  assert.deepEqual(r.questions, [{ id: 1 }, { id: 2 }]);
  assert.equal(r.bankFiles.length, 2);
  assert.equal(r.gapInventory.total, 188);
  assert.equal(r.conflicts[0].slot, 46);
  const real = await loadContentBanks();
  assert(Array.isArray(real.questions));
  console.log(
    "Local banks",
    real.bankFiles,
    "conflicts",
    real.conflicts.length,
  );
});

test("C trace reflects changed stdin and stops unbounded loops", async () => {
  const { traceCode } = await import("./trace.mjs");
  const code =
    '#include <stdio.h>\nint main(void){\nint n;\nif(scanf("%d",&n)!=1)return 1;\nn+=2;\nprintf("%d",n);\nreturn 0;\n}';
  const trace = await traceCode({ code, language: "c", stdin: "13" });
  assert.equal(trace.output.trim(), "15");
  assert(trace.frames.some((f) => f.vars.n === "13"));
  assert(trace.frames.some((f) => f.vars.n === "15"));
  const loop = await traceCode({
    code: "int main(void){\nint i=0;\nwhile(1){\ni++;\n}\n}",
    language: "c",
  });
  assert(loop.limited);
  assert(loop.frames.length <= 480);
  await assert.rejects(
    traceCode({ code: "int main() {broken;}", language: "c" }),
  );
});
