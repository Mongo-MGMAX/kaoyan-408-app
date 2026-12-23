import { writeFileSync } from "node:fs";
const s = { type: "string", minLength: 1, maxLength: 16384 },
  id = { ...s, pattern: "^[a-zA-Z0-9_-]{1,80}$" },
  a = { ...s, pattern: "^[a-z][a-z0-9]*(-[a-z0-9]+)+$" },
  n = { type: "integer", minimum: 0, maximum: 2147483647 },
  p = { ...n, minimum: 1 },
  e = (...v) => ({ enum: v }),
  o = (properties, opt = []) => ({
    type: "object",
    properties,
    required: Object.keys(properties).filter((k) => !opt.includes(k)),
    additionalProperties: false,
  }),
  arr = (items, minItems = 1) => ({
    type: "array",
    items,
    minItems,
    maxItems: 512,
  }),
  one = (...oneOf) => ({ oneOf }),
  base = { schemaVersion: e("0.2"), id, revision: p },
  ref = o({ id, revision: p }),
  scope = e("personal", "friends-local"),
  save = (name, obj) =>
    writeFileSync(
      new URL("../contracts/" + name + ".json", import.meta.url),
      JSON.stringify(obj, null, 2),
    ),
  schema = (name, obj) =>
    save(name + ".schema", {
      $schema: "https://json-schema.org/draft/2020-12/schema",
      $id: "urn:408:" + name + ":0.2",
      ...obj,
    });
let reg = { version: "0.2", families: {} },
  ops = [];
for (let [family, inv, map] of [
  [
    "tree",
    "Connected BST, unique keys, single parent, AVL balance at finish",
    {
      removeLeaf: { node: id },
      rotateLeft: { pivot: id },
      rotateRight: { pivot: id },
    },
  ],
  [
    "graph",
    "Existing endpoints and selected edge IDs",
    { select: { edge: id }, clear: {} },
  ],
  [
    "tcp",
    "Unique sends, only lost ranges retransmit, never deliver lost packets",
    {
      send: { packet: id, seq: n, length: p },
      drop: { packet: id },
      retry: { packet: id, as: id },
      receive: { packet: id },
    },
  ],
  [
    "datapath-highlight",
    "Only declared SVG anchors",
    { highlight: { anchor: a }, clear: {} },
  ],
]) {
  let operators = {};
  for (let [k, v] of Object.entries(map)) {
    operators[k] = o(v);
    ops.push(o({ op: e(family + "." + k), args: o(v) }));
  }
  reg.families[family] = { invariants: [inv], operators };
}
save("operator-registry.v0.2", reg);
let q = {
  ...base,
  scope,
  examYear: { ...n, minimum: 2024, maximum: 2027 },
  slot: { ...p, maximum: 47 },
  subject: e("ds", "co", "os", "cn"),
  points: p,
  origin: e("recall", "original", "authorized"),
  reviewStatus: e("pending", "disputed", "reviewed", "withdrawn"),
  rightsStatus: e("private-only", "licensed", "own"),
  sources: arr(
    o({
      url: { ...s, format: "uri", pattern: "^https?://" },
      locator: s,
      capturedAt: { ...s, format: "date-time" },
      upstreamGroup: id,
      covers: arr(s),
    }),
    0,
  ),
  stemBlocks: arr(o({ type: e("text", "math", "code", "figure"), value: s })),
  knowledgeIds: arr(id),
  explanation: s,
  explanationOrigin: e("original"),
  figureRef: ref,
};
schema(
  "question",
  one(
    o(
      {
        ...q,
        kind: e("single"),
        options: arr(o({ id, text: s }), 2),
        correctOptionId: id,
      },
      ["figureRef"],
    ),
    o(
      {
        ...q,
        kind: e("composite"),
        parts: arr(
          o({ id, text: s, points: p, rubric: s, acceptedSolutions: arr(s) }),
        ),
      },
      ["figureRef"],
    ),
  ),
);
let nullable = one(id, { type: "null" });
schema(
  "figure",
  one(
    ...Object.entries({
      tree: {
        root: id,
        nodes: arr(
          o({ id, key: { type: "integer" }, left: nullable, right: nullable }),
        ),
      },
      graph: {
        nodes: arr(id),
        edges: arr(o({ id, from: id, to: id, weight: { type: "number" } })),
        directed: { type: "boolean" },
      },
      timeline: { participants: arr(id, 2) },
      datapath: { anchors: arr(a), svg: s },
      bitfield: { width: p, ranges: arr(o({ id, start: n, end: p })) },
      "memory-layout": { size: p, ranges: arr(o({ id, start: n, end: p })) },
    }).map(([f, v]) => o({ ...base, family: e(f), alt: s, model: o(v) })),
  ),
);
let line = { ...s, pattern: "^[^\\r\\n]+$" };
schema(
  "animation",
  o({
    ...base,
    figureRef: ref,
    startStep: id,
    steps: arr(
      o(
        {
          id,
          kidText: s,
          formalText: s,
          ops: arr(one(...ops), 0),
          next: nullable,
          analogyBoundary: o({ limit: line, formal: line }),
          awaitingInput: o({
            prompt: s,
            choices: arr(id, 2),
            answer: id,
            onCorrect: o({ feedback: s, next: nullable }),
            onWrong: o({ feedback: s, next: e("retry") }),
            scored: e(false),
            retries: e("unlimited"),
          }),
        },
        ["awaitingInput", "analogyBoundary"],
      ),
    ),
  }),
);
schema(
  "knowledge",
  o({
    ...base,
    title: s,
    subject: q.subject,
    prerequisiteIds: arr(id, 0),
    tags: arr(s),
    lessonRefs: arr(ref, 0),
    kidText: s,
    formalText: s,
    analogyLimit: s,
    exercise: s,
  }),
);
