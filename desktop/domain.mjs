import assert from "node:assert/strict";
import { SaxesParser } from "saxes";
export function unique(xs) {
  assert.equal(new Set(xs).size, xs.length, "duplicate ID");
}
function svg({ anchors, svg }) {
  const ids = [],
    parser = new SaxesParser();
  assert(!svg.includes("<!") && !svg.includes("<?") && !svg.includes("&"));
  let root = true;
  parser.on("text", (t) => assert(!t.trim()));
  parser.on("opentag", ({ name, attributes: v }) => {
    if (root) {
      root = false;
      assert(
        name === "svg" &&
          v.xmlns === "http://www.w3.org/2000/svg" &&
          /^0 0 [1-9]\d* [1-9]\d*$/.test(v.viewBox),
      );
      delete v.xmlns;
      delete v.viewBox;
    } else
      assert(
        ["path", "rect", "circle", "line", "polygon", "polyline", "g"].includes(
          name,
        ),
      );
    for (const [k, x] of Object.entries(v)) {
      if (k === "id") ids.push(x);
      else if (["stroke", "fill"].includes(k))
        assert(/^(none|#[\da-f]{6})$/i.test(x));
      else if (k === "d") assert(/^[MmZzLlHhVvCcSsQqTtAa0-9., +\-]+$/.test(x));
      else {
        assert(
          [
            "points",
            "x",
            "y",
            "x1",
            "x2",
            "y1",
            "y2",
            "width",
            "height",
            "cx",
            "cy",
            "r",
            "stroke-width",
          ].includes(k),
        );
        assert(/^[0-9., +\-]+$/.test(x));
      }
    }
  });
  parser.write(svg).close();
  unique(ids);
  assert.deepEqual(ids.sort(), [...anchors].sort());
}
export function check(f, final = false) {
  const m = f.model;
  switch (f.family) {
    case "tree": {
      const seen = new Set();
      function visit(id, lo, hi) {
        if (id === null) return 0;
        const x = m.nodes.find((t) => t.id === id);
        assert(x && !seen.has(id) && x.key > lo && x.key < hi, "invalid BST");
        seen.add(id);
        const l = visit(x.left, lo, x.key),
          r = visit(x.right, x.key, hi);
        if (final) assert(Math.abs(l - r) <= 1, "AVL imbalance");
        return 1 + Math.max(l, r);
      }
      visit(m.root, -Infinity, Infinity);
      assert.equal(seen.size, m.nodes.length);
      break;
    }
    case "datapath":
      svg(m);
      break;
    case "graph":
      unique([...m.nodes, ...m.edges.map((x) => x.id)]);
      for (const edge of m.edges)
        assert(m.nodes.includes(edge.from) && m.nodes.includes(edge.to));
      break;
    case "timeline":
      unique(m.participants);
      break;
    default: {
      unique(m.ranges.map((x) => x.id));
      let end = 0;
      for (const r of [...m.ranges].sort((a, b) => a.start - b.start)) {
        assert(
          r.start >= end && r.start < r.end && r.end <= (m.width ?? m.size),
        );
        end = r.end;
      }
    }
  }
}
export function apply(f, { op, args: a }) {
  let [family, k] = op.split("."),
    m = f.model;
  assert.equal(
    family,
    { timeline: "tcp", datapath: "datapath-highlight" }[f.family] ?? f.family,
  );
  if (family === "tree") {
    const node = (id) => m.nodes.find((x) => x.id === id),
      x = node(a.node ?? a.pivot);
    assert(x);
    const parent = m.nodes.find((t) => [t.left, t.right].includes(x.id));
    function replace(id) {
      if (parent) parent[parent.left === x.id ? "left" : "right"] = id;
      else m.root = id;
    }
    if (k === "removeLeaf") {
      assert(!x.left && !x.right && parent);
      replace(null);
      m.nodes.splice(m.nodes.indexOf(x), 1);
    } else {
      const [d, b] =
          k === "rotateRight" ? ["left", "right"] : ["right", "left"],
        y = node(x[d]);
      assert(y);
      replace(y.id);
      x[d] = y[b];
      y[b] = x.id;
    }
  } else if (family === "tcp") {
    let packets = (m.packets ??= []),
      x = packets.find((t) => t.packet === a.packet);
    if (k === "send") {
      assert(!x);
      packets.push({ ...a, status: "sent" });
    } else if (k === "retry") {
      assert(x?.status === "lost" && !packets.some((t) => t.packet === a.as));
      packets.push({ ...x, packet: a.as, status: "sent" });
    } else {
      assert(x?.status === "sent");
      x.status = k === "drop" ? "lost" : "received";
    }
  } else if (k === "clear") delete m.selected;
  else if (family === "graph") {
    assert(m.edges.some((t) => t.id === a.edge));
    m.selected = a.edge;
  } else {
    assert(m.anchors.includes(a.anchor));
    m.selected = a.anchor;
  }
  check(f);
}
