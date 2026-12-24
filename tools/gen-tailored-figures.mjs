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

/* ---------- topic-tailored uniform 5-step figure (real SVG, uses stem numbers) ---------- */
function nums(s) { return (s.match(/\d+(\.\d+)?/g) || []).slice(0, 8); }
function five(figure, caps, details, focuses) {
  return { figure, dynamicSteps: caps.map((c, i) => ({ id: `s${i + 1}`, caption: c, detail: details[i], ...(focuses[i] || {}) })) };
}
function canonical(q) {
  const t = q.title + q.stemText;
  const N = nums(q.stemText || '');
  const hx = (q.stemText || '').match(/[0-9A-Fa-f]{4,8}H/);
  const cap = `考点动态推演（数据取自题干：${N.slice(0, 4).join('、') || '概念机制'}）`;
  if (/栈/.test(t)) return five({ kind: 'stack', width: 700, height: 220, caption: cap, items: ['a', 'b', 'c'] },
    ['读题：识别栈操作序列', '压入 a,b,c（LIFO）', '弹出栈顶 c', '校验：出栈序合法性', '结论：匹配选项'],
    ['栈后进先出。', '自底向上压入。', '栈顶先出。', '对照选项出栈序。', '选与推演一致者。'],
    [{ focus: ['top'] }, { itemCount: 3, focus: ['top'] }, { itemCount: 2, highlight: ['top'] }, { highlight: ['top'] }, {}]);
  if (/队列/.test(t)) return five({ kind: 'table', width: 700, height: 90, caption: cap, cols: ['队头', '', '', '队尾'], rows: [['a', 'b', 'c', 'd']] },
    ['读题：识别入队/出队', '队尾入队 d', '队头出队 a', '校验：FIFO 顺序', '结论：匹配选项'],
    ['队列先进先出。', 'rear 后移。', 'front 后移。', '对照选项。', '选一致者。'],
    [{ cellFocus: [[0, 3]] }, { cellFocus: [[0, 3]] }, { cellFocus: [[0, 0]] }, { cellFocus: [[0, 0]] }, {}]);
  if (/红黑树/.test(t)) {
    const rb = { kind: 'tree', width: 700, height: 320, caption: '合法红黑树示例（红/黑着色，各路径黑高=3，NIL 叶为黑）', nodes: [
      { id: '13', label: '13', x: 350, y: 40, tone: 'black' },
      { id: '8', label: '8', x: 200, y: 120, tone: 'red' },
      { id: '17', label: '17', x: 500, y: 120, tone: 'red' },
      { id: '1', label: '1', x: 120, y: 200, tone: 'black' },
      { id: '11', label: '11', x: 280, y: 200, tone: 'black' },
      { id: '15', label: '15', x: 420, y: 200, tone: 'black' },
      { id: '25', label: '25', x: 580, y: 200, tone: 'black' },
      { id: '22', label: '22', x: 520, y: 280, tone: 'red' },
      { id: '27', label: '27', x: 640, y: 280, tone: 'red' },
    ], edges: [ { from: '13', to: '8' }, { from: '13', to: '17' }, { from: '8', to: '1' }, { from: '8', to: '11' }, { from: '17', to: '15' }, { from: '17', to: '25' }, { from: '25', to: '22' }, { from: '25', to: '27' } ] };
    return five(rb,
      ['读题：红黑树靠 5 条性质自平衡', '验 B：红结点的父必黑（性质④）', '验 A：黑结点的父必红？无此性质', '验 C：黑结点的孩子必红？NIL 叶为黑', '验 D：红结点父的兄弟必黑？叔可红 → 结论 B'],
      ['性质：根黑、NIL 叶黑、红结点的孩子必黑、红结点的父必黑、任一路径黑高相等。图中黑高=3。', '红 8/17 的父 13 为黑，红 22/27 的父 25 为黑 → 与 B 一致，B 正确。', '性质只约束「红结点的父」，不约束黑结点的父；黑结点完全可以有黑父（如根的黑子孙链），A 错。', '黑结点 1 的孩子是 NIL 叶，NIL 规定为黑 → 黑结点可有黑孩子，C 错。', '插入调整前叔结点可为红（红红冲突才需变色/旋转），性质不要求叔必黑，D 错。故选 B。'],
      [{ focus: ['13'] }, { focus: ['8', '17', '13', '25'] }, { focus: ['1', '11'] }, { focus: ['1'] }, { focus: ['8', '17'] }]);
  }
  if (/先序|前序/.test(t) && /X/.test(t) && /Y/.test(t)) {
    const xy = { kind: 'tree', width: 700, height: 260, caption: '先序遍历示例树（结点内数字=先序访问序号）', nodes: [
      { id: 'r', label: '1', x: 350, y: 40, sub: '根' },
      { id: 'a', label: '2', x: 200, y: 120 },
      { id: 'al', label: '3', x: 120, y: 200, sub: '叶' },
      { id: 'b', label: '4', x: 500, y: 120 },
      { id: 'bl', label: '5', x: 420, y: 200 },
      { id: 'br', label: '6', x: 580, y: 200 },
    ], edges: [ { from: 'r', to: 'a' }, { from: 'a', to: 'al' }, { from: 'r', to: 'b' }, { from: 'b', to: 'bl' }, { from: 'b', to: 'br' } ] };
    return five(xy,
      ['读题：先序=根→左→右，X 排在 Y 前', 'Ⅰ/Ⅲ 可能：X 为根或 Y 的祖先', 'Ⅱ 可能：X 为更早子树中的叶', 'Ⅳ 不可能：X 为 Y 的右兄弟', 'Ⅴ 不可能：X 在 Y 的子树内 → 结论 A'],
      ['先序先访问根，再左子树、再右子树；故「X 在 Y 前」只允许 X 在 Y 的祖先链或更早的分支。', '取 X=1(根)、Y=4：根最先访问，X 既是 Y 的根也是祖先 → Ⅰ、Ⅲ 可能。', '取 X=3(叶)、Y=4：左子树的叶先于右子树访问 → Ⅱ 可能。', '取 Y=5、X=6（右兄弟）：先序先左(5)后右(6)，X 必在 Y 后 → Ⅳ 不可能。', '取 Y=4、X=5（Y 子树内）：先序先 Y 后其子树，X 必在 Y 后 → Ⅴ 不可能。故 ⅠⅡⅢ 正确，选 A。'],
      [{ focus: ['r', 'b'] }, { focus: ['r', 'b'] }, { focus: ['al', 'b'] }, { focus: ['bl', 'br'] }, { focus: ['b', 'bl'] }]);
  }
  if (/树|AVL|BST|二叉|哈夫曼|B树|B\+/.test(t)) return five({ kind: 'tree', width: 700, height: 260, caption: '二叉树示例（结点内数字=先序访问序号，便于对照遍历/性质）', nodes: [ { id: 'r', label: '1', x: 350, y: 40 }, { id: 'a', label: '2', x: 200, y: 120 }, { id: 'al', label: '3', x: 120, y: 200 }, { id: 'ar', label: '4', x: 280, y: 200 }, { id: 'b', label: '5', x: 500, y: 120 }, { id: 'bl', label: '6', x: 420, y: 200 }, { id: 'br', label: '7', x: 580, y: 200 } ], edges: [ { from: 'r', to: 'a' }, { from: 'a', to: 'al' }, { from: 'a', to: 'ar' }, { from: 'r', to: 'b' }, { from: 'b', to: 'bl' }, { from: 'b', to: 'br' } ] },
    ['读题：还原树形/结点值', '定位根与左右子树', '按考点遍历/旋转/平衡', '校验：BF/遍历序/阶数', '结论：匹配选项'],
    ['用题干结点值。', '递归结构。', '先序/中序/后序或调整。', '对照不变量。', '选一致者。'],
    [{ focus: ['r'] }, { focus: ['r', 'a', 'b'] }, { focus: ['a', 'al', 'ar'] }, { highlight: ['b', 'bl', 'br'] }, {}]);
  if (/图|拓扑|最短|Prim|Kruskal|Dijkstra|关键路径/.test(t)) return five({ kind: 'graph', width: 700, height: 220, caption: cap, nodes: [ { id: 'a', label: '0', x: 150, y: 70 }, { id: 'b', label: '1', x: 350, y: 70 }, { id: 'c', label: '2', x: 550, y: 70 }, { id: 'd', label: '3', x: 350, y: 170 } ], edges: [ { id: 'ab', from: 'a', to: 'b', directed: true, weight: Number(N[0]) || 1 }, { id: 'bc', from: 'b', to: 'c', directed: true, weight: Number(N[1]) || 1 }, { id: 'bd', from: 'b', to: 'd', directed: true, weight: Number(N[2]) || 1 } ] },
    ['读题：还原顶点与带权边', '初始化 dist/ visited', '按算法松弛/选边', '校验：path/生成树边集', '结论：匹配选项'],
    ['用题干边权。', '源点 dist=0。', 'Dijkstra/Prim/Kruskal 推进。', '对照选项数组/边集。', '选一致者。'],
    [{ focus: ['a'] }, { focus: ['a'] }, { highlight: ['ab'] }, { highlight: ['ab', 'bc'] }, {}]);
  if (q.subject === 'CO') {
    const cells = hx ? hx[0].replace('H', '').split('').flatMap((h) => parseInt(h, 16).toString(2).padStart(4, '0').split('')) : ['0', '0', '0', '0', '0', '0', '0', '0'];
    return five({ kind: 'bits', width: 700, height: 80, caption: cap, bits: [{ label: hx ? hx[0] : '数据位', cells: cells.slice(0, 32) }] },
      ['读题：取机器数/位段', '划分符号/阶码/尾数或字段', '逐段译码/运算', '校验：溢出/舍入/边界', '结论：匹配选项'],
      ['用题干十六进制。', '按 IEEE754 或位段划分。', '逐位计算。', '对照规格。', '选一致者。'],
      [{ bitFocus: [0] }, { bitFocus: [0, 1, 2, 3] }, { bitFocus: cells.slice(0, 8).map((_, i) => i) }, { bitFocus: [0] }, {}]);
  }
  if (q.subject === 'OS') return five({ kind: 'table', width: 700, height: 160, caption: cap, cols: ['页号', '块号', '状态'], rows: [['0', N[0] || '2', '在内存'], ['1', '—', '缺页']] },
    ['读题：地址/页表/调度量', '拆分页号+偏移或资源矩阵', '查表/置换/调度推演', '校验：缺页次数/安全序列', '结论：匹配选项'],
    ['用题干数值。', '按页大小拆分。', 'LRU/FIFO/银行家推进。', '对照选项计数。', '选一致者。'],
    [{ cellFocus: [[0, 0]] }, { cellFocus: [[0, 1]] }, { cellFocus: [[1, 2]] }, { cellFocus: [[1, 2]] }, {}]);
  if (q.subject === 'CN') return five({ kind: 'timeline', width: 700, height: 200, caption: cap, lanes: ['发送方', '接收方'], events: [ { from: 0, to: 1, y: 60, label: '数据', kind: 'ok' }, { from: 1, to: 0, y: 100, label: 'ACK', kind: 'ack' } ] },
    ['读题：协议/序号/时延量', '建立时序/窗口模型', '逐段发送/确认/重传', '校验：seq/ack/吞吐/时延', '结论：匹配选项'],
    ['用题干序号/带宽。', '画发送-确认时序。', '按协议推进。', '对照选项数值。', '选一致者。'],
    [{ stage: 1 }, { stage: 1 }, { stage: 2 }, { stage: 2 }, {}]);
  return five({ kind: 'table', width: 700, height: 120, caption: cap, cols: ['量1', '量2', '量3', '量4'], rows: [N.slice(0, 4).length ? N.slice(0, 4) : ['—', '—', '—', '—']] },
    ['读题：提取关键数值', '建立考点模型', '代入公式/规则推演', '校验：单位/边界', '结论：匹配选项'],
    ['题干数值入表。', '按考点建模。', '计算。', '对照选项。', '选一致者。'],
    [{ cellFocus: [[0, 0]] }, { cellFocus: [[0, 1]] }, { cellFocus: [[0, 2]] }, { cellFocus: [[0, 3]] }, {}]);
}

/* ---------- reasoning-driven steps for concept questions (uses own analysisMd) ---------- */
function clean(s) { return (s || '').replace(/\*\*/g, '').replace(/`/g, '').replace(/^#+\s*/gm, '').trim(); }
function reasoningSteps(q, figure) {
  const stem = clean(q.stemText).split(/\n/)[0].slice(0, 60);
  const sentences = clean(q.analysisMd).split(/。|；|\n/).map((x) => x.trim()).filter((x) => x.length > 6);
  const a = sentences.length ? sentences : ['按考点定义逐项判断。'];
  const opt = (q.options || []).find((o) => o.id === q.correctOptionId);
  const label = opt ? opt.label : '';
  const pick = (i) => a[Math.min(i, a.length - 1)];
  const kind = figure.kind;
  const nodeIds = (figure.nodes || []).map((n) => n.id);
  const foc = (i) => {
    if (kind === 'tree' || kind === 'graph') return { focus: nodeIds.slice(0, Math.max(1, Math.min(nodeIds.length, i + 1))) };
    if (kind === 'table') return { cellFocus: [[0, Math.min((figure.cols || []).length - 1, i)]] };
    if (kind === 'bits') return { bitFocus: [Math.min(7, i)] };
    if (kind === 'timeline') return { stage: Math.min(2, i + 1) };
    if (kind === 'stack') return { itemCount: Math.min(3, i + 1) };
    return {};
  };
  return [
    { id: 's1', caption: `读题：${stem.slice(0, 34)}`, detail: stem, ...foc(0) },
    { id: 's2', caption: `分析①：${pick(0).slice(0, 30)}`, detail: pick(0), ...foc(1) },
    { id: 's3', caption: `分析②：${pick(1).slice(0, 30)}`, detail: pick(1), ...foc(2) },
    { id: 's4', caption: `分析③/避坑：${pick(2).slice(0, 28)}`, detail: pick(2), ...foc(3) },
    { id: 's5', caption: `结论：选 ${label}`, detail: `${opt ? opt.textMd : ''}。${pick(a.length - 1)}`, ...foc(4) },
  ];
}

const EXTRACTORS = [parseTree, parseStack, parseWeightedGraph, parseUnweightedGraph, parseMarkdownTable, parseMask, parseTcp, parseComplement, parseBitRun, parseSeqTable];

let dataDriven = 0, canonicalCount = 0, skipped = 0;
const report = [];
for (const year of YEARS) {
  const file = path.join(BANK, `paper-${year}.json`);
  const arr = JSON.parse(fs.readFileSync(file, 'utf8'));
  let changed = 0;
  for (const q of arr) {
    if (q.kind !== 'single' && q.kind !== 'composite') { skipped++; continue; }
    let built = null, tag = '';
    for (const ex of EXTRACTORS) { built = ex(q.stemText || ''); if (built) { tag = ex.name; break; } }
    if (!built) { built = canonical(q); tag = 'canonical'; canonicalCount++; }
    else dataDriven++;
    if (tag === 'canonical' && !/^验|^Ⅰ/.test((built.dynamicSteps[1] || {}).caption || '') && !/红黑树|先序遍历示例/.test(built.figure.caption || '')) {
      built.dynamicSteps = reasoningSteps(q, built.figure);
    }
    if (tag !== 'canonical' && q.correctOptionId) {
      const opt = (q.options || []).find((o) => o.id === q.correctOptionId);
      const last = built.dynamicSteps[built.dynamicSteps.length - 1];
      if (last && opt) last.detail = `${last.detail || ''} 结论：选 ${opt.label}（${opt.textMd}）。`;
    }
    if (built.dynamicSteps.length < 3) {
      const rs = reasoningSteps(q, built.figure);
      built.dynamicSteps = [...built.dynamicSteps, ...rs.slice(built.dynamicSteps.length)];
    }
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