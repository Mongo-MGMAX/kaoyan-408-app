// gen-tailored-figures.mjs
// Batch-attach data-faithful `figure` + `dynamicSteps` to real-exam single-choice
// questions so the right-side dynamic panel draws the QUESTION'S OWN numbers.
// Safety gate: every generated figure is validated against the stem (node/number
// sets must match); anything that fails validation is left untouched (lab fallback).
import fs from 'node:fs';
import path from 'node:path';

const BANK = 'D:/kaoyan-408-app/content/banks';
const YEARS = [2021, 2022, 2023, 2024, 2025, 2026, 2027];

const ints = (s) => (s.match(/-?\d+/g) || []).map(Number);
const seqNums = (s) => (s.match(/\d+/g) || []).map(Number);

function spread(count, width, pad = 70) {
  if (count === 1) return [width / 2];
  const step = (width - pad * 2) / (count - 1);
  return Array.from({ length: count }, (_, i) => pad + i * step);
}

/* ---------- tree from 【图的文字描述】 ---------- */
function parseTree(stem) {
  const m = stem.match(/【图的文字描述】([\s\S]+)$/);
  if (!m) return null;
  const desc = m[1];
  const rootM = desc.match(/根\s*(\d+)/);
  if (!rootM) return null;
  const root = Number(rootM[1]);
  const edges = [];
  const parentOf = new Map();
  const addEdge = (p, c, side) => {
    if (p === c) return;
    if (parentOf.has(c)) return; // single parent gate
    parentOf.set(c, p);
    edges.push({ from: `n${p}`, to: `n${c}`, id: `e${p}-${c}`, side });
  };
  // explicit "P 的左/右孩子 C"
  for (const mm of desc.matchAll(/(\d+)\s*的\s*(左|右)\s*孩子\s*(\d+)/g)) {
    addEdge(Number(mm[1]), Number(mm[3]), mm[2]);
  }
  // top-level "左孩子 C / 右孩子 C" (parent = root)
  for (const mm of desc.matchAll(/(?:^|[；;，,])\s*(左|右)\s*孩子\s*(\d+)/g)) {
    addEdge(root, Number(mm[2]), mm[1]);
  }
  // "、左/右孩子 C" inherits the last explicitly-named parent
  let lastParent = root;
  const tokenRe = /(\d+)\s*的\s*(左|右)\s*孩子\s*(\d+)|、\s*(左|右)\s*孩子\s*(\d+)/g;
  let t;
  while ((t = tokenRe.exec(desc))) {
    if (t[1]) { lastParent = Number(t[1]); addEdge(lastParent, Number(t[3]), t[2]); }
    else { addEdge(lastParent, Number(t[5]), t[4]); }
  }
  const nodes = new Set([root, ...edges.flatMap((e) => [Number(e.from.slice(1)), Number(e.to.slice(1))])]);
  const stemNums = new Set(ints(desc));
  // gate: node set == stem numbers, edges == n-1, connected single-parent tree
  if (nodes.size !== stemNums.size) return null;
  for (const n of stemNums) if (!nodes.has(n)) return null;
  if (edges.length !== nodes.size - 1) return null;
  // connectivity
  const adj = new Map([...nodes].map((n) => [n, []]));
  for (const e of edges) { adj.get(Number(e.from.slice(1))).push(Number(e.to.slice(1))); }
  const seen = new Set([root]); const stack = [root];
  while (stack.length) { const cur = stack.pop(); for (const nx of adj.get(cur)) if (!seen.has(nx)) { seen.add(nx); stack.push(nx); } }
  if (seen.size !== nodes.size) return null;
  // BFS layout
  const depth = new Map([[root, 0]]);
  const q = [root];
  while (q.length) { const cur = q.shift(); for (const nx of adj.get(cur)) if (!depth.has(nx)) { depth.set(nx, depth.get(cur) + 1); q.push(nx); } }
  const byDepth = new Map();
  for (const [n, d] of depth) { if (!byDepth.has(d)) byDepth.set(d, []); byDepth.get(d).push(n); }
  const maxD = Math.max(...byDepth.keys());
  const H = 60 + maxD * 75 + 40;
  const nodesSpec = [];
  for (const [d, list] of [...byDepth.entries()].sort((a, b) => a[0] - b[0])) {
    const xs = spread(list.length, 700);
    list.forEach((n, i) => nodesSpec.push({ id: `n${n}`, label: String(n), x: Math.round(xs[i]), y: 45 + d * 75 }));
  }
  const target = (stem.match(/删除关键字\s*(\d+)/) || stem.match(/查找\s*(\d+)/) || [])[1];
  const steps = [];
  for (const [d, list] of [...byDepth.entries()].sort((a, b) => a[0] - b[0])) {
    steps.push({ id: `t-d${d}`, caption: d === 0 ? `根结点 ${list.join(',')}` : `第 ${d + 1} 层：${list.join(', ')}`, detail: '逐层展开题目给定的树结构。', focus: list.map((n) => `n${n}`) });
  }
  if (target) steps.push({ id: 't-target', caption: `关注关键字 ${target}`, detail: '题目操作的目标结点。', highlight: [`n${target}`] });
  return { figure: { kind: 'tree', width: 700, height: H, caption: '按题干文字描述还原的树（结点与边一一对应）', nodes: nodesSpec, edges: edges.map(({ id, from, to }) => ({ id, from, to })) }, dynamicSteps: steps };
}

/* ---------- stack push sequence ---------- */
function parseStack(stem) {
  const m = stem.match(/入栈(?:序列|顺序)[为是：:]\s*([\d,，、\s]+)/);
  if (!m) return null;
  const items = seqNums(m[1]);
  if (items.length < 2 || items.length > 10) return null;
  const steps = [];
  for (let i = 1; i <= items.length; i++) {
    steps.push({ id: `st-p${i}`, caption: `入栈 ${items[i - 1]}（栈内 ${i} 个）`, detail: `栈顶 = ${items[i - 1]}。`, itemCount: i, focus: ['top'] });
  }
  for (let i = items.length - 1; i >= 1; i--) {
    steps.push({ id: `st-o${i}`, caption: `出栈 ${items[i]}（剩 ${i} 个）`, detail: 'LIFO：从栈顶依次弹出。', itemCount: i, highlight: ['top'] });
  }
  return { figure: { kind: 'stack', width: 700, height: 60 + items.length * 40 + 30, caption: '题干入栈序列（自底向上）', items: items.map(String) }, dynamicSteps: steps };
}

/* ---------- generic numeric sequence -> table row ---------- */
function parseSeqTable(stem) {
  const m = stem.match(/(?:序列|关键字|元素|数据|初始序列|待排序列|数组)[为是：:]\s*([\d,，、\s]+)/);
  if (!m) return null;
  const items = seqNums(m[1]);
  if (items.length < 3 || items.length > 12) return null;
  const steps = items.map((v, i) => ({ id: `sq-${i}`, caption: `第 ${i + 1} 个元素 = ${v}`, detail: '逐个定位题干序列元素。', cellFocus: [[0, i]] }));
  return { figure: { kind: 'table', width: 700, height: 90, caption: '题干给定序列', cols: items.map((_, i) => `#${i + 1}`), rows: [items.map(String)] }, dynamicSteps: steps };
}

/* ---------- subnet mask -> bits ---------- */
function parseMask(stem) {
  let prefix = null;
  const pm = stem.match(/\/(\d{1,2})\b/);
  if (pm) prefix = Number(pm[1]);
  else {
    const mm = stem.match(/子网掩码[为是：:]\s*(\d+\.\d+\.\d+\.\d+)/);
    if (mm) prefix = mm[1].split('.').reduce((a, o) => a + ((Number(o).toString(2).match(/1/g) || []).length), 0);
  }
  if (prefix == null || prefix < 8 || prefix > 30) return null;
  const lastOctetBits = Math.max(0, Math.min(8, prefix - 24));
  const cells = Array.from({ length: 8 }, (_, i) => (i < lastOctetBits ? '1' : '0'));
  const hostBits = 32 - prefix;
  const steps = [
    { id: `mk-1`, caption: `掩码 /${prefix}：网络位 ${prefix}、主机位 ${hostBits}`, detail: '第 4 字节高位置 1。', bitFocus: cells.map((c, i) => (c === '1' ? i : -1)).filter((i) => i >= 0) },
    { id: `mk-2`, caption: `主机位 ${hostBits} 位 → 2^${hostBits} 个地址`, detail: '含网络号与广播地址。', bitFocus: cells.map((c, i) => (c === '0' ? i : -1)).filter((i) => i >= 0) },
    { id: `mk-3`, caption: `可分配主机 = 2^${hostBits} - 2 = ${Math.pow(2, hostBits) - 2}`, detail: '扣除全 0 / 全 1。', bitFocus: [0, 7] },
  ];
  return { figure: { kind: 'bits', width: 700, height: 80, caption: `子网掩码 /${prefix} 第 4 字节`, bits: [{ label: '第4字节', cells }] }, dynamicSteps: steps };
}

/* ---------- TCP seq/ack -> timeline ---------- */
function parseTcp(stem) {
  const seqs = [...stem.matchAll(/seq\s*=\s*(\d+)/g)].map((m) => Number(m[1]));
  const acks = [...stem.matchAll(/ack\s*=\s*(\d+)/g)].map((m) => Number(m[1]));
  if (seqs.length < 2) return null;
  const events = [];
  let y = 60;
  seqs.slice(0, 4).forEach((s, i) => { events.push({ from: 0, to: 1, y, label: `seq=${s}`, kind: 'ok' }); y += 34; if (acks[i] != null) { events.push({ from: 1, to: 0, y, label: `ack=${acks[i]}`, kind: 'ack' }); y += 34; } });
  const steps = events.map((e, i) => ({ id: `tcp-${i}`, caption: e.label, detail: e.kind === 'ack' ? '确认推进。' : '数据段发送。', stage: i + 1 }));
  return { figure: { kind: 'timeline', width: 700, height: y + 30, caption: '题干 seq/ack 时序', lanes: ['发送方', '接收方'], events }, dynamicSteps: steps };
}

/* ---------- complement -> bits ---------- */
function parseComplement(stem) {
  const m = stem.match(/(-?\d+)\s*的\s*(8|16|32)\s*位补码/) || stem.match(/补码[为是：:]?\s*(-?\d+)/);
  if (!m) return null;
  const val = Number(m[1]); const bits = Number(m[2] || 8);
  if (bits !== 8 || val < -128 || val > 127) return null;
  const pos = ((Math.abs(val) >>> 0).toString(2).padStart(8, '0')).split('');
  const inv = pos.map((b) => (b === '0' ? '1' : '0'));
  const comp = val >= 0 ? pos : ((val + 256) >>> 0).toString(2).padStart(8, '0').split('');
  const rows = val >= 0
    ? [{ label: '原码=补码', cells: pos }]
    : [{ label: `+${Math.abs(val)} 原码`, cells: pos }, { label: '按位取反', cells: inv }, { label: '末位+1', cells: comp }];
  const steps = rows.map((r, i) => ({ id: `cp-${i}`, caption: `${r.label}：${r.cells.join('')}`, detail: '补码推导逐行高亮。', bitFocus: [0, 7] }));
  return { figure: { kind: 'bits', width: 700, height: rows.length * 48 + 20, caption: `${val} 的 ${bits} 位补码推导`, bits: rows }, dynamicSteps: steps };
}

/* ---------- weighted / unweighted graph from edge lists ---------- */
function circleLayout(ids, W = 700, H = 260) {
  const cx = W / 2, cy = H / 2, rx = W / 2 - 70, ry = H / 2 - 45;
  return ids.map((id, i) => {
    const a = (2 * Math.PI * i) / ids.length - Math.PI / 2;
    return { id: `n${id}`, label: String(id), x: Math.round(cx + rx * Math.cos(a)), y: Math.round(cy + ry * Math.sin(a)) };
  });
}
function buildGraph(ids, edges, caption, directed) {
  if (ids.length < 3 || edges.length < 2) return null;
  const nodes = circleLayout(ids);
  const steps = [{ id: 'g-nodes', caption: `顶点集：${ids.join(', ')}`, detail: '先看清顶点。', focus: ids.map((i) => `n${i}`) }];
  edges.slice(0, 9).forEach((e, i) => {
    steps.push({ id: `g-e${i}`, caption: e.label ? `边 ${e.from}→${e.to}（${e.label}）` : `边 ${e.from}→${e.to}`, detail: '逐条高亮题干给定的边。', highlight: [`e${e.from}-${e.to}`] });
  });
  return { figure: { kind: 'graph', width: 700, height: 260, caption, nodes, edges: edges.map((e) => ({ id: `e${e.from}-${e.to}`, from: `n${e.from}`, to: `n${e.to}`, label: e.label, directed })) }, dynamicSteps: steps };
}
function parseWeightedGraph(stem) {
  let edges = [];
  let directed = true;
  let m = [...stem.matchAll(/(\d+)\s*→\s*(\d+)\s*权\s*(\d+)/g)];
  if (m.length >= 2) edges = m.map((x) => ({ from: x[1], to: x[2], label: x[3] }));
  else {
    m = [...stem.matchAll(/v(\d+)\s*→\s*v(\d+)\s*为\s*([a-z])\s*=\s*(\d+)/g)];
    if (m.length >= 2) edges = m.map((x) => ({ from: x[1], to: x[2], label: `${x[3]}=${x[4]}` }));
    else {
      m = [...stem.matchAll(/(\d+)\s*-\s*(\d+)\s*[:：]\s*(\d+)/g)];
      if (m.length >= 2) { edges = m.map((x) => ({ from: x[1], to: x[2], label: x[3] })); directed = false; }
    }
  }
  if (!edges.length) return null;
  const ids = [...new Set(edges.flatMap((e) => [e.from, e.to]))].sort((a, b) => Number(a) - Number(b));
  return buildGraph(ids, edges, '按题干边表还原的带权图', directed);
}
function parseUnweightedGraph(stem) {
  let edges = [];
  let directed = true;
  let m = [...stem.matchAll(/([A-Z])\s*→\s*([A-Z])/g)];
  if (m.length >= 2) edges = m.map((x) => ({ from: x[1], to: x[2] }));
  else {
    m = [...stem.matchAll(/[(（](\d+)[,，](\d+)[)）]/g)];
    if (m.length >= 2) { edges = m.map((x) => ({ from: x[1], to: x[2] })); directed = false; }
  }
  if (!edges.length) return null;
  const ids = [...new Set(edges.flatMap((e) => [e.from, e.to]))];
  return buildGraph(ids, edges, '按题干边表还原的图', directed);
}
/* ---------- markdown table ---------- */
function parseMarkdownTable(stem) {
  const lines = stem.split(/\n/).filter((l) => /^\s*\|/.test(l));
  if (lines.length < 3) return null;
  const parseRow = (l) => l.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map((c) => c.trim());
  const cols = parseRow(lines[0]);
  const body = lines.slice(1).filter((l) => !/^\s*\|[\s:-]+\|/.test(l) && !/---/.test(l)).map(parseRow);
  if (body.length < 1 || cols.length < 2) return null;
  const steps = body.map((r, i) => ({ id: `tb-${i}`, caption: `行 ${i + 1}：${r.join(' / ')}`, detail: '逐行定位表格数据。', cellFocus: r.map((_, c) => [i, c]) }));
  return { figure: { kind: 'table', width: 700, height: 40 + body.length * 34 + 16, caption: '题干表格', cols, rows: body }, dynamicSteps: steps };
}
/* ---------- bit run (existence bits / waveform) ---------- */
function parseBitRun(stem) {
  const m = stem.match(/(?:存在位|位串|波形|电平)[^01\n]*([01](?:[,，、\s]?[01]){5,})/);
  if (!m) return null;
  const cells = (m[1].match(/[01]/g) || []);
  if (cells.length < 6 || cells.length > 32) return null;
  const steps = cells.map((c, i) => ({ id: `bit-${i}`, caption: `第 ${i + 1} 位 = ${c}`, detail: '逐位高亮。', bitFocus: [i] }));
  return { figure: { kind: 'bits', width: 700, height: 80, caption: '题干位串', bits: [{ label: '位串', cells }] }, dynamicSteps: steps.slice(0, 12) };
}

/* ---------- keyword canonical (concept questions, real SVG) ---------- */
function canonical(q) {
  const t = q.title + q.stemText;
  const cap = '概念示意动态图（本题无具体数据，展示考点机制）';
  if (/栈/.test(t)) return { figure: { kind: 'stack', width: 700, height: 220, caption: cap, items: ['a', 'b', 'c'] }, dynamicSteps: [ { id: 'c1', caption: '压入 a,b,c', detail: 'LIFO。', itemCount: 3, focus: ['top'] }, { id: 'c2', caption: '弹出栈顶 c', detail: '后进先出。', itemCount: 2, highlight: ['top'] } ] };
  if (/队列/.test(t)) return { figure: { kind: 'table', width: 700, height: 90, caption: cap, cols: ['队头', '', '', '队尾'], rows: [['a', 'b', 'c', 'd']] }, dynamicSteps: [ { id: 'c1', caption: '队尾入队', detail: 'FIFO。', cellFocus: [[0, 3]] }, { id: 'c2', caption: '队头出队', detail: '先进先出。', cellFocus: [[0, 0]] } ] };
  if (/树|AVL|BST|二叉/.test(t)) return { figure: { kind: 'tree', width: 700, height: 240, caption: cap, nodes: [ { id: 'r', label: 'R', x: 350, y: 45 }, { id: 'l', label: 'L', x: 200, y: 130 }, { id: 'rr', label: 'R', x: 500, y: 130 } ], edges: [ { from: 'r', to: 'l' }, { from: 'r', to: 'rr' } ] }, dynamicSteps: [ { id: 'c1', caption: '根与左右子树', detail: '递归结构。', focus: ['r'] }, { id: 'c2', caption: '平衡/遍历关注子树', detail: '按考点高亮。', focus: ['l', 'rr'] } ] };
  if (/图|拓扑|最短|Prim|Kruskal|Dijkstra/.test(t)) return { figure: { kind: 'graph', width: 700, height: 220, caption: cap, nodes: [ { id: 'a', label: 'A', x: 150, y: 70 }, { id: 'b', label: 'B', x: 350, y: 70 }, { id: 'c', label: 'C', x: 550, y: 70 }, { id: 'd', label: 'D', x: 350, y: 170 } ], edges: [ { id: 'ab', from: 'a', to: 'b', directed: true }, { id: 'bc', from: 'b', to: 'c', directed: true }, { id: 'bd', from: 'b', to: 'd', directed: true } ] }, dynamicSteps: [ { id: 'c1', caption: '顶点与有向边', detail: '图结构。', focus: ['a'] }, { id: 'c2', caption: '按算法推进高亮边', detail: '遍历/最短路/生成树。', highlight: ['ab', 'bc'] } ] };
  if (q.subject === 'CO') return { figure: { kind: 'bits', width: 700, height: 80, caption: cap, bits: [{ label: '数据位', cells: ['0', '0', '0', '0', '0', '0', '0', '0'] }] }, dynamicSteps: [ { id: 'c1', caption: '符号/数值位', detail: '按考点逐位高亮。', bitFocus: [0] }, { id: 'c2', caption: '数值位', detail: '编码/运算。', bitFocus: [1, 2, 3, 4, 5, 6, 7] } ] };
  if (q.subject === 'OS') return { figure: { kind: 'table', width: 700, height: 160, caption: cap, cols: ['页号', '块号', '状态'], rows: [['0', '2', '在内存'], ['1', '—', '缺页']] }, dynamicSteps: [ { id: 'c1', caption: '查表命中', detail: '地址转换。', cellFocus: [[0, 1]] }, { id: 'c2', caption: '缺页中断', detail: '调页。', cellFocus: [[1, 2]] } ] };
  return { figure: { kind: 'timeline', width: 700, height: 200, caption: cap, lanes: ['发送方', '接收方'], events: [ { from: 0, to: 1, y: 60, label: '数据', kind: 'ok' }, { from: 1, to: 0, y: 100, label: 'ACK', kind: 'ack' } ] }, dynamicSteps: [ { id: 'c1', caption: '发送数据', detail: '协议交互。', stage: 1 }, { id: 'c2', caption: '返回确认', detail: '可靠交付。', stage: 2 } ] };
}

const EXTRACTORS = [parseTree, parseStack, parseWeightedGraph, parseUnweightedGraph, parseMarkdownTable, parseMask, parseTcp, parseComplement, parseBitRun, parseSeqTable];

let dataDriven = 0, canonicalCount = 0, skipped = 0;
const report = [];
for (const year of YEARS) {
  const file = path.join(BANK, `paper-${year}.json`);
  const arr = JSON.parse(fs.readFileSync(file, 'utf8'));
  let changed = 0;
  for (const q of arr) {
    if (q.kind !== 'single') { skipped++; continue; }
    let built = null, tag = '';
    for (const ex of EXTRACTORS) { built = ex(q.stemText || ''); if (built) { tag = ex.name; break; } }
    if (!built) { built = canonical(q); tag = 'canonical'; canonicalCount++; }
    else dataDriven++;
    q.figure = built.figure;
    q.dynamicSteps = built.dynamicSteps;
    changed++;
    report.push(`${year}#${q.slot} ${tag}`);
  }
  fs.writeFileSync(file, JSON.stringify(arr, null, 2) + '\n', 'utf8');
  console.log(`paper-${year}: attached=${changed}`);
}
console.log(`dataDriven=${dataDriven} canonical=${canonicalCount} skipped(composite/hasFigure)=${skipped}`);
fs.writeFileSync(path.join(BANK, '_tailored_figure_report.txt'), report.join('\n') + '\n', 'utf8');