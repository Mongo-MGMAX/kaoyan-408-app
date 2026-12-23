import type {
  InteractiveLesson,
  LabControlSpec,
  LessonStep,
  StepPromptChoice,
} from "../../types/uiBridge";

/* -------------------------------------------------------------------------- */
/*  Shared Pure Helpers & Deterministic Data Structure Engines                */
/* -------------------------------------------------------------------------- */

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function defaultInputsFor(controls?: LabControlSpec[]): Record<string, number | string> {
  const out: Record<string, number | string> = {};
  for (const c of controls ?? []) out[c.id] = c.defaultValue;
  return out;
}

function hydrateLab(
  spec: Omit<InteractiveLesson, "steps"> & {
    controls: LabControlSpec[];
    buildSteps: (inputs: Record<string, number | string>) => LessonStep[];
  },
): InteractiveLesson {
  const defaults = defaultInputsFor(spec.controls);
  return {
    ...spec,
    steps: spec.buildSteps(defaults),
  };
}

/** Build deduplicated choices ensuring the correct option is never equal to distractors. */
function makeChoices(
  correctLabel: string,
  correctFeedback: string,
  distractors: Array<{ label: string; feedback: string }>,
  idPrefix: string,
): StepPromptChoice[] {
  const seen = new Set<string>([correctLabel]);
  const out: StepPromptChoice[] = [
    {
      id: `${idPrefix}-ok`,
      label: correctLabel,
      isCorrect: true,
      feedback: correctFeedback,
    },
  ];
  let idx = 0;
  for (const d of distractors) {
    if (!seen.has(d.label)) {
      seen.add(d.label);
      out.push({
        id: `${idPrefix}-d${idx++}`,
        label: d.label,
        isCorrect: false,
        feedback: d.feedback,
      });
    }
  }
  return out;
}

/* ---------- 3. Infix -> Postfix & RPN Evaluator ---------- */
function infixToPostfixAndEval(tokens: string[]): {
  postfix: string[];
  maxOpDepth: number;
  value: number;
  evalSteps: Array<{ op: string; a: number; b: number; res: number }>;
} {
  const prec: Record<string, number> = { "+": 1, "-": 1, "*": 2, "/": 2 };
  const opStack: string[] = [];
  const postfix: string[] = [];
  let maxOpDepth = 0;

  for (const tok of tokens) {
    if (/^\d+$/.test(tok)) {
      postfix.push(tok);
    } else if (tok === "(") {
      opStack.push(tok);
      maxOpDepth = Math.max(maxOpDepth, opStack.length);
    } else if (tok === ")") {
      while (opStack.length && opStack[opStack.length - 1] !== "(") {
        postfix.push(opStack.pop()!);
      }
      if (opStack.length && opStack[opStack.length - 1] === "(") opStack.pop();
    } else {
      while (
        opStack.length &&
        opStack[opStack.length - 1] !== "(" &&
        (prec[opStack[opStack.length - 1]] ?? 0) >= (prec[tok] ?? 0)
      ) {
        postfix.push(opStack.pop()!);
      }
      opStack.push(tok);
      maxOpDepth = Math.max(maxOpDepth, opStack.length);
    }
  }
  while (opStack.length) postfix.push(opStack.pop()!);

  const valStack: number[] = [];
  const evalSteps: Array<{ op: string; a: number; b: number; res: number }> = [];
  for (const tok of postfix) {
    if (/^\d+$/.test(tok)) {
      valStack.push(Number(tok));
    } else {
      const b = valStack.pop()!;
      const a = valStack.pop()!;
      const res =
        tok === "+" ? a + b : tok === "-" ? a - b : tok === "*" ? a * b : Math.trunc(a / b);
      valStack.push(res);
      evalSteps.push({ op: tok, a, b, res });
    }
  }
  return { postfix, maxOpDepth, value: valStack[0] ?? 0, evalSteps };
}

/* ---------- 6. KMP next & nextval (408 1-based) ---------- */
function computeKmp1Based(pat: string): { next: number[]; nextval: number[] } {
  const m = pat.length;
  const next = new Array<number>(m + 1).fill(0);
  next[1] = 0;
  let i = 1;
  let j = 0;
  while (i < m) {
    if (j === 0 || pat[i - 1] === pat[j - 1]) {
      i++;
      j++;
      next[i] = j;
    } else {
      j = next[j];
    }
  }
  const nextval = new Array<number>(m + 1).fill(0);
  nextval[1] = 0;
  for (let k = 2; k <= m; k++) {
    if (pat[k - 1] === pat[next[k] - 1]) {
      nextval[k] = nextval[next[k]];
    } else {
      nextval[k] = next[k];
    }
  }
  return { next: next.slice(1), nextval: nextval.slice(1) };
}

/* ---------- 7 & 9. Binary Tree Traversal & Threading Engine ---------- */
interface BinNode {
  val: string;
  left: BinNode | null;
  right: BinNode | null;
}

function bnode(val: string, left: BinNode | null = null, right: BinNode | null = null): BinNode {
  return { val, left, right };
}

function getPreorder(root: BinNode | null, out: string[] = []): string[] {
  if (!root) return out;
  out.push(root.val);
  getPreorder(root.left, out);
  getPreorder(root.right, out);
  return out;
}

function getInorder(root: BinNode | null, out: string[] = []): string[] {
  if (!root) return out;
  getInorder(root.left, out);
  out.push(root.val);
  getInorder(root.right, out);
  return out;
}

function getPostorder(root: BinNode | null, out: string[] = []): string[] {
  if (!root) return out;
  getPostorder(root.left, out);
  getPostorder(root.right, out);
  out.push(root.val);
  return out;
}

function getLevelorder(root: BinNode | null): string[] {
  if (!root) return [];
  const q: BinNode[] = [root];
  const out: string[] = [];
  while (q.length) {
    const cur = q.shift()!;
    out.push(cur.val);
    if (cur.left) q.push(cur.left);
    if (cur.right) q.push(cur.right);
  }
  return out;
}

function collectNodeStats(
  root: BinNode | null,
  out: Array<{ val: string; left: string; right: string; deg: number }> = [],
) {
  if (!root) return out;
  const deg = (root.left ? 1 : 0) + (root.right ? 1 : 0);
  out.push({
    val: root.val,
    left: root.left?.val ?? "∅",
    right: root.right?.val ?? "∅",
    deg,
  });
  collectNodeStats(root.left, out);
  collectNodeStats(root.right, out);
  return out;
}

interface ThreadedRecord {
  val: string;
  ltag: 0 | 1;
  lchild: string;
  rtag: 0 | 1;
  rchild: string;
}

function buildInorderThreaded(root: BinNode): {
  inorder: string[];
  table: Record<string, ThreadedRecord>;
  nodesMap: Record<string, BinNode>;
} {
  const inorder = getInorder(root);
  const nodesMap: Record<string, BinNode> = {};
  const walk = (n: BinNode | null) => {
    if (!n) return;
    nodesMap[n.val] = n;
    walk(n.left);
    walk(n.right);
  };
  walk(root);

  const table: Record<string, ThreadedRecord> = {};
  for (let idx = 0; idx < inorder.length; idx++) {
    const v = inorder[idx];
    const n = nodesMap[v];
    const pred = idx > 0 ? inorder[idx - 1] : "NULL";
    const succ = idx < inorder.length - 1 ? inorder[idx + 1] : "NULL";
    table[v] = {
      val: v,
      ltag: n.left ? 0 : 1,
      lchild: n.left ? n.left.val : pred,
      rtag: n.right ? 0 : 1,
      rchild: n.right ? n.right.val : succ,
    };
  }
  return { inorder, table, nodesMap };
}

function findInorderSuccPath(
  start: string,
  table: Record<string, ThreadedRecord>,
): { succ: string; path: string[]; viaThread: boolean } {
  const rec = table[start];
  if (rec.rtag === 1) {
    return {
      succ: rec.rchild,
      path: [`${start} --(rtag=1 线索)--> ${rec.rchild}`],
      viaThread: true,
    };
  }
  let cur = rec.rchild;
  const path = [`${start} --(rchild)--> ${cur}`];
  while (cur !== "NULL" && table[cur] && table[cur].ltag === 0) {
    const nxt = table[cur].lchild;
    path.push(`${cur} --(ltag=0 左下)--> ${nxt}`);
    cur = nxt;
  }
  return { succ: cur, path, viaThread: false };
}

function findInorderPredPath(
  start: string,
  table: Record<string, ThreadedRecord>,
): { pred: string; path: string[]; viaThread: boolean } {
  const rec = table[start];
  if (rec.ltag === 1) {
    return {
      pred: rec.lchild,
      path: [`${start} --(ltag=1 线索)--> ${rec.lchild}`],
      viaThread: true,
    };
  }
  let cur = rec.lchild;
  const path = [`${start} --(lchild)--> ${cur}`];
  while (cur !== "NULL" && table[cur] && table[cur].rtag === 0) {
    const nxt = table[cur].rchild;
    path.push(`${cur} --(rtag=0 右下)--> ${nxt}`);
    cur = nxt;
  }
  return { pred: cur, path, viaThread: false };
}

/* ---------- 10. BST Engine ---------- */
interface BstNode {
  key: number;
  left: BstNode | null;
  right: BstNode | null;
}

function bstInsert(root: BstNode | null, key: number): BstNode {
  if (!root) return { key, left: null, right: null };
  if (key < root.key) root.left = bstInsert(root.left, key);
  else if (key > root.key) root.right = bstInsert(root.right, key);
  return root;
}

function bstClone(root: BstNode | null): BstNode | null {
  if (!root) return null;
  return { key: root.key, left: bstClone(root.left), right: bstClone(root.right) };
}

function bstSearch(root: BstNode | null, key: number): { found: boolean; path: number[] } {
  const path: number[] = [];
  let cur = root;
  while (cur) {
    path.push(cur.key);
    if (key === cur.key) return { found: true, path };
    cur = key < cur.key ? cur.left : cur.right;
  }
  return { found: false, path };
}

function bstDepths(
  root: BstNode | null,
  depth = 1,
  out: Array<{ key: number; depth: number }> = [],
) {
  if (!root) return out;
  bstDepths(root.left, depth + 1, out);
  out.push({ key: root.key, depth });
  bstDepths(root.right, depth + 1, out);
  return out;
}

function bstInorder(root: BstNode | null, out: number[] = []): number[] {
  if (!root) return out;
  bstInorder(root.left, out);
  out.push(root.key);
  bstInorder(root.right, out);
  return out;
}

function bstDeleteNode(
  root: BstNode | null,
  key: number,
  strategy: "succ" | "pred",
): { root: BstNode | null; replacedBy: number | null; childCount: number } {
  let replacedBy: number | null = null;
  let childCount = 0;

  const del = (node: BstNode | null, target: number, record: boolean): BstNode | null => {
    if (!node) return null;
    if (target < node.key) {
      node.left = del(node.left, target, record);
      return node;
    }
    if (target > node.key) {
      node.right = del(node.right, target, record);
      return node;
    }
    if (record) childCount = (node.left ? 1 : 0) + (node.right ? 1 : 0);
    if (!node.left && !node.right) return null;
    if (!node.left) {
      if (record) replacedBy = node.right!.key;
      return node.right;
    }
    if (!node.right) {
      if (record) replacedBy = node.left.key;
      return node.left;
    }
    if (strategy === "succ") {
      let s = node.right;
      while (s.left) s = s.left;
      if (record) replacedBy = s.key;
      node.key = s.key;
      node.right = del(node.right, s.key, false);
    } else {
      let p = node.left;
      while (p.right) p = p.right;
      if (record) replacedBy = p.key;
      node.key = p.key;
      node.left = del(node.left, p.key, false);
    }
    return node;
  };

  const nextRoot = del(bstClone(root), key, true);
  return { root: nextRoot, replacedBy, childCount };
}

/* ---------- 13. Huffman Tree Engine ---------- */
interface HuffNode {
  id: string;
  weight: number;
  isLeaf: boolean;
  left: HuffNode | null;
  right: HuffNode | null;
}

function buildHuffman(leaves: Array<{ id: string; weight: number }>): {
  merges: Array<{ left: string; right: string; sum: number }>;
  codes: Record<string, string>;
  wpl: number;
  internalSum: number;
  maxCodeLen: number;
} {
  const pool: HuffNode[] = leaves.map((l) => ({
    id: l.id,
    weight: l.weight,
    isLeaf: true,
    left: null,
    right: null,
  }));
  const merges: Array<{ left: string; right: string; sum: number }> = [];
  let seq = 1;
  while (pool.length > 1) {
    pool.sort((a, b) => a.weight - b.weight || a.id.localeCompare(b.id));
    const a = pool.shift()!;
    const b = pool.shift()!;
    const sum = a.weight + b.weight;
    const merged: HuffNode = {
      id: `N${seq++}`,
      weight: sum,
      isLeaf: false,
      left: a,
      right: b,
    };
    merges.push({ left: `${a.id}(${a.weight})`, right: `${b.id}(${b.weight})`, sum });
    pool.push(merged);
  }
  const root = pool[0];
  const codes: Record<string, string> = {};
  let wpl = 0;
  let maxCodeLen = 0;
  const dfs = (n: HuffNode | null, code: string) => {
    if (!n) return;
    if (n.isLeaf) {
      codes[n.id] = code || "0";
      wpl += n.weight * codes[n.id].length;
      maxCodeLen = Math.max(maxCodeLen, codes[n.id].length);
      return;
    }
    dfs(n.left, code + "0");
    dfs(n.right, code + "1");
  };
  dfs(root, "");
  const internalSum = merges.reduce((acc, m) => acc + m.sum, 0);
  return { merges, codes, wpl, internalSum, maxCodeLen };
}

/* ---------- 16. QuickSort Partition & Max-Heap Build ---------- */
function quicksortFirstPass(arr: number[]): {
  result: number[];
  pivot: number;
  finalIdx: number;
  swaps: number;
} {
  const a = [...arr];
  const pivot = a[0];
  let low = 0;
  let high = a.length - 1;
  let swaps = 0;
  while (low < high) {
    while (low < high && a[high] >= pivot) high--;
    if (low < high) {
      a[low] = a[high];
      swaps++;
    }
    while (low < high && a[low] <= pivot) low++;
    if (low < high) {
      a[high] = a[low];
      swaps++;
    }
  }
  a[low] = pivot;
  return { result: a, pivot, finalIdx: low, swaps };
}

function buildMaxHeap1Based(arr: number[]): { heap: number[]; comparisons: number } {
  const h = [0, ...arr];
  const n = arr.length;
  let comparisons = 0;
  for (let i = Math.floor(n / 2); i >= 1; i--) {
    let k = i;
    const temp = h[k];
    for (let child = 2 * k; child <= n; child *= 2) {
      if (child < n) {
        comparisons++;
        if (h[child] < h[child + 1]) child++;
      }
      comparisons++;
      if (temp >= h[child]) break;
      h[k] = h[child];
      k = child;
    }
    h[k] = temp;
  }
  return { heap: h.slice(1), comparisons };
}

function ceilLogBase(r: number, k: number): number {
  let passes = 0;
  let cap = 1;
  while (cap < r) {
    cap *= k;
    passes++;
  }
  return passes;
}

/* -------------------------------------------------------------------------- */
/*  16 Genuine Parametric 408 DS Interactive Labs (ds-lab-02 .. ds-lab-17)    */
/* -------------------------------------------------------------------------- */

const DS_LAB_02: InteractiveLesson = hydrateLab({
  id: "ds-lab-02",
  title: "顺序表插入删除与元素移动次数",
  subject: "DS",
  family: "ds-struct",
  difficulty: "408 线性表必考基础 #1",
  examLinkLabel: "顺序表高频 · 随机存取地址计算 / 插入删除移动次数与均摊期望",
  knowledgeId: "ds.linear.seqlist",
  prerequisites: ["一维数组下标", "等差数列求和"],
  learningGoal:
    "调节表长 n、操作类型与 1 起始位序 i，看清为何顺序表插删必须按相反方向挪动元素，并精准推算移动次数与平均期望。",
  zeroIntro: {
    terms: ["顺序存储（物理相邻）", "位序 i（1 起始）vs 数组下标 i-1", "平均移动次数 E"],
    prereq: "只需分清“第 1 个位置对应数组下标 0”，零基础 3 分钟掌握。",
    whyUse: "408 选择题常考顺序表第 i 位插入/删除移动次数、平均移动次数 n/2 与 (n-1)/2，绝不能记混！",
  },
  summaryKid:
    "一群小朋友紧挨着排排坐：中间想插进新同学，后面所有人得从队尾一个个往后挪；有人离队，后面的人得从缺口往前提！",
  summaryFormal:
    "基于连续内存地址 LOC(a_i)=LOC(a_1)+(i-1)·L，严格计算顺序表第 i 位插入（移动 n-i+1 次，平均 n/2）与删除（移动 n-i 次，平均 (n-1)/2）。",
  controls: [
    { id: "len", label: "当前表长 n", kind: "range", min: 5, max: 8, step: 1, defaultValue: 6 },
    {
      id: "op",
      label: "执行操作",
      kind: "select",
      options: [
        { value: "insert", label: "按位序插入 x=99" },
        { value: "delete", label: "按位序删除元素" },
      ],
      defaultValue: "insert",
    },
    { id: "pos", label: "目标位序 i (1起始)", kind: "range", min: 1, max: 8, step: 1, defaultValue: 3 },
  ],
  buildSteps(inputs): LessonStep[] {
    const n = clamp(Number(inputs.len ?? 6), 5, 8);
    const op = String(inputs.op ?? "insert") === "delete" ? "delete" : "insert";
    const maxPos = op === "insert" ? n + 1 : n;
    const i = clamp(Number(inputs.pos ?? 3), 1, maxPos);

    const before = Array.from({ length: n }, (_, idx) => (idx + 1) * 10);
    const moves = op === "insert" ? n - i + 1 : n - i;
    const after =
      op === "insert"
        ? [...before.slice(0, i - 1), 99, ...before.slice(i - 1)]
        : [...before.slice(0, i - 1), ...before.slice(i)];
    const avgMoves = op === "insert" ? (n / 2).toFixed(1) : ((n - 1) / 2).toFixed(1);
    const baseAddr = 0x1000;
    const elemSize = 4;
    const targetAddr = baseAddr + (i - 1) * elemSize;
    const targetHex = "0x" + targetAddr.toString(16).toUpperCase();

    return [
      {
        id: "ds02-s0",
        index: 0,
        operatorCall: `seqList.locate(n=${n}, pos=${i}, elemSize=4B)`,
        focusLabel: `位序 i=${i} 对应 0 起始下标 ${i - 1}，O(1) 随机存取地址 ${targetHex}`,
        focusIds: [`slot-${i - 1}`],
        kidAction: `顺序表像一排编号连续的储物柜，想找第 ${i} 号位置，直接算 0x1000 + (${i}-1)×4 = ${targetHex}，一步直达！`,
        kidWhy: "因为每个格子宽度一样且紧挨着，不用从头数一遍就能瞬间算出门牌号。",
        formalAction: `表长 n=${n}，逻辑位序 i=${i}（对应物理下标 ${i - 1}），设首址 LOC(a_1)=0x1000、L=4B，则 LOC(a_${i})=${targetHex}，时间复杂度 O(1)。`,
        formalWhy: "顺序表的最大优势是支持随机存取（按位查找 O(1)），也是顺序表与链表最核心的物理区别。",
        analogyBoundary: null,
        sceneState: {
          headline: `步骤 1 · 连续内存定位（n=${n}，目标位序 i=${i}）`,
          formula: `LOC(a_${i}) = 0x1000 + (${i} - 1) × 4B = ${targetHex}（下标 ${i - 1}）`,
          cells: before.map((v, idx) => ({
            label: `[${idx}] 位${idx + 1}`,
            value: String(v),
            sub: "0x" + (baseAddr + idx * elemSize).toString(16).toUpperCase(),
            tone: idx === i - 1 ? "accent" : "normal",
          })),
          metrics: [
            { k: "当前表长 n", v: String(n) },
            { k: "目标位序 / 下标", v: `i=${i} / [${i - 1}]` },
            { k: "物理地址", v: targetHex },
            { k: "随机存取耗时", v: "O(1)" },
          ],
          invariant: `物理下标 k = i - 1 ∈ [0, ${n - 1}] · 连续空间无指针开销`,
        },
      },
      {
        id: "ds02-s1",
        index: 1,
        operatorCall:
          op === "insert"
            ? `seqList.insert(i=${i}, x=99) // for(j=n; j>=i; j--) A[j]=A[j-1]`
            : `seqList.delete(i=${i}) // for(j=i; j<n; j++) A[j-1]=A[j]`,
        focusLabel:
          op === "insert"
            ? `从后往前依次右移 ${moves} 个元素，腾出下标 [${i - 1}]`
            : `从前往后依次左移 ${moves} 个元素，填补下标 [${i - 1}] 空缺`,
        focusIds: [`move-range`],
        kidAction:
          op === "insert"
            ? `要把 99 塞进第 ${i} 位，必须从队尾第 ${n} 个同学开始一个个往后退，一共移动 ${moves} 位同学，否则前面的同学会把后面的挤没了！`
            : `第 ${i} 位同学（${before[i - 1]}）出队后，从紧挨着后面的第 ${i + 1} 位开始一个个往前补位，一共移动 ${moves} 位同学！`,
        kidWhy:
          op === "insert"
            ? `被搬动的是下标 [${i - 1}] 到 [${n - 1}]，共 (${n}-${i}+1) = ${moves} 个元素。`
            : `被搬动的是下标 [${i}] 到 [${n - 1}]，共 (${n}-${i}) = ${moves} 个元素。`,
        formalAction:
          op === "insert"
            ? `插入前合法区间 i∈[1, n+1]。从 j=${n} 递减至 ${i} 执行 A[j]=A[j-1]，共移动 n - i + 1 = ${n} - ${i} + 1 = ${moves} 个元素。`
            : `删除合法区间 i∈[1, n]。保存 e=A[${i - 1}]=${before[i - 1]}，从 j=${i} 递增至 ${n - 1} 执行 A[j-1]=A[j]，共移动 n - i = ${n} - ${i} = ${moves} 个元素。`,
        formalWhy: "408 必考循环边界：插入是逆向搬移（防止覆盖未搬移的后继），删除是正向搬移（防止覆盖未搬移的前驱）。",
        analogyBoundary: {
          whereItBreaks: "数组搬移不是大家“同时一步挪动”，CPU 一次只能赋值一个单元，因此方向写反会直接把数据覆写丢失！",
          examTruth: "插入必从后往前（j=n down to i），删除必从前往后（j=i up to n-1）；表尾插删移动 0 次。",
        },
        prompt: {
          question: `当前表长 n=${n}，在位序 i=${i} 处执行「${op === "insert" ? "插入" : "删除"}」，需要移动多少个元素？`,
          ungraded: true,
          choices: makeChoices(
            `${moves} 次`,
            `正确！${op === "insert" ? `插入移动 n-i+1 = ${n}-${i}+1 = ${moves} 次` : `删除移动 n-i = ${n}-${i} = ${moves} 次`}。`,
            [
              {
                label: `${op === "insert" ? Math.max(0, n - i) : n - i + 1} 次`,
                feedback: `这是${op === "insert" ? "删除" : "插入"}公式的结果哦！注意插入是 n-i+1，删除是 n-i。`,
              },
              {
                label: `${i} 次`,
                feedback: `移动的是位置 i 之后的元素，不是前面 i 个元素，请重新核对！`,
              },
            ],
            `ds02-p-${n}-${op}-${i}`,
          ),
        },
        sceneState: {
          headline: `步骤 2 · ${op === "insert" ? "逆向后移腾位" : "正向左移填坑"}（移动 ${moves} 次）`,
          formula:
            op === "insert"
              ? `移动次数 = n - i + 1 = ${n} - ${i} + 1 = ${moves}`
              : `移动次数 = n - i = ${n} - ${i} = ${moves}`,
          cells: before.map((v, idx) => ({
            label: `原[${idx}]`,
            value: String(v),
            sub:
              op === "insert"
                ? idx >= i - 1
                  ? "→ 后移"
                  : "不动"
                : idx === i - 1
                  ? "× 删除"
                  : idx > i - 1
                    ? "← 前移"
                    : "不动",
            tone:
              op === "insert"
                ? idx >= i - 1
                  ? "alert"
                  : "muted"
                : idx === i - 1
                  ? "alert"
                  : idx > i - 1
                    ? "active"
                    : "muted",
          })),
          row2: after.map((v, idx) => ({
            label: `新[${idx}]`,
            value: String(v),
            sub:
              op === "insert" && idx === i - 1
                ? "新插入"
                : idx >= i - 1
                  ? "已就位"
                  : "原位",
            tone:
              op === "insert" && idx === i - 1
                ? "ok"
                : idx >= i - 1
                  ? "active"
                  : "normal",
          })),
          metrics: [
            { k: "本次移动次数", v: `${moves} 次` },
            { k: "搬移方向", v: op === "insert" ? "从后往前 (j--)" : "从前往后 (j++)" },
            { k: "操作后表长", v: String(after.length) },
            { k: "最坏移动次数", v: op === "insert" ? `${n} (i=1)` : `${n - 1} (i=1)` },
          ],
          invariant: `新表长 = ${after.length} · 相对次序保持严格一致`,
        },
      },
      {
        id: "ds02-s2",
        index: 2,
        operatorCall: `seqList.analyzeExpectation(n=${n}, op="${op}")`,
        focusLabel: `等概率假设下平均移动次数 = ${avgMoves}，插删时间复杂度均为 O(n)`,
        focusIds: ["avg-summary"],
        kidAction: `如果在每个位置${op === "insert" ? "插入" : "删除"}的机会都一样，平均每次要搬动大约一半的同学（${avgMoves} 位）！`,
        kidWhy: `插入共有 n+1=${n + 1} 个可选位置（含队尾），平均 n/2=${(n / 2).toFixed(1)}；删除只有 n=${n} 个位置，平均 (n-1)/2=${((n - 1) / 2).toFixed(1)}。`,
        formalAction:
          op === "insert"
            ? `等概率 p_i=1/(n+1) 下，E_ins = [1/(n+1)]·Σ(n-i+1) = n/2 = ${avgMoves}，渐近复杂度 O(n)。`
            : `等概率 p_i=1/n 下，E_del = (1/n)·Σ(n-i) = (n-1)/2 = ${avgMoves}，渐近复杂度 O(n)。`,
        formalWhy: "注意区分插入有 n+1 个合法位置、删除只有 n 个合法位置，这是 E_ins=n/2 与 E_del=(n-1)/2 差 0.5 的根本原因。",
        analogyBoundary: null,
        sceneState: {
          headline: `步骤 3 · 等概率平均移动次数与复杂度定型`,
          formula:
            op === "insert"
              ? `E_insert = (0 + 1 + ... + ${n}) / ${n + 1} = ${n}/2 = ${avgMoves}`
              : `E_delete = (0 + 1 + ... + ${n - 1}) / ${n} = (${n}-1)/2 = ${avgMoves}`,
          flow: [
            { id: "f-loc", label: "按位定位", sub: "O(1) 地址直算", tone: "ok" },
            { id: "f-shift", label: "批量元素搬移", sub: `本次 ${moves} 次`, tone: "alert" },
            { id: "f-upd", label: "更新 length", sub: `${n} → ${after.length}`, tone: "active" },
            { id: "f-exp", label: "等概率平均", sub: `${avgMoves} 次 · O(n)`, tone: "accent" },
          ],
          cells: after.map((v, idx) => ({
            label: `位序 ${idx + 1}`,
            value: String(v),
            sub: `A[${idx}]`,
            tone: op === "insert" && idx === i - 1 ? "ok" : "normal",
          })),
          metrics: [
            { k: "插入合法位置数", v: `${n + 1} 个 (1..n+1)` },
            { k: "删除合法位置数", v: `${n} 个 (1..n)` },
            { k: "平均移动期望", v: `${avgMoves} 次` },
            { k: "按值查找 / 按位查", v: "O(n) / O(1)" },
          ],
          invariant: `E_ins = n/2 (${(n / 2).toFixed(1)}) vs E_del = (n-1)/2 (${((n - 1) / 2).toFixed(1)})`,
        },
      },
    ];
  },
});

const DS_LAB_03: InteractiveLesson = hydrateLab({
  id: "ds-lab-03",
  title: "单链表头插/尾插反转与双向链表四步插删",
  subject: "DS",
  family: "ds-struct",
  difficulty: "408 链表手写代码核心 #2",
  examLinkLabel: "单双链表高频 · 头插原地逆置 / 尾插保序 / 双链表防断链四指针次序",
  knowledgeId: "ds.linear.linkedlist",
  prerequisites: ["结构体指针 next/prior", "带头结点哨兵"],
  learningGoal:
    "切换头插法、尾插法与双向链表插入模式，亲眼看到指针赋值顺序为何决定“原地反转还是断链丢失”。",
  zeroIntro: {
    terms: ["头结点（哨兵）", "头插法（逆序）vs 尾插法（正序）", "双向链表 prior/next 四步修改"],
    prereq: "把指针想成“拉手的方向”，先拉住后手再松开旧手就绝不会走散！",
    whyUse: "408 算法大题第 41 题（如 2019 链表重排、2015 去重、2012 公共后缀）几乎全靠头插反转与双指针！",
  },
  summaryKid:
    "每次把新朋友塞到队长后面（头插），队伍就会完全倒过来；总是拉住队尾尾巴（尾插），队伍就保持原样！",
  summaryFormal:
    "比较带头结点单链表头插法 O(1) 原地逆置、尾插法保序建表，以及双向链表后插四条指针语句的严格偏序约束。",
  controls: [
    {
      id: "mode",
      label: "链表操作模式",
      kind: "select",
      options: [
        { value: "head_insert", label: "头插法（建表/原地逆置）" },
        { value: "tail_insert", label: "尾插法（保序建表）" },
        { value: "dlist_insert", label: "双向链表 p 后四步插入" },
      ],
      defaultValue: "head_insert",
    },
    { id: "seqLen", label: "输入序列长度", kind: "range", min: 3, max: 5, step: 1, defaultValue: 4 },
    { id: "newVal", label: "双链表新插入值 x", kind: "range", min: 55, max: 95, step: 10, defaultValue: 75 },
  ],
  buildSteps(inputs): LessonStep[] {
    const mode = String(inputs.mode ?? "head_insert");
    const seqLen = clamp(Number(inputs.seqLen ?? 4), 3, 5);
    const newVal = Number(inputs.newVal ?? 75);
    const inputSeq = Array.from({ length: seqLen }, (_, idx) => (idx + 1) * 10);
    const resultSeq =
      mode === "head_insert"
        ? [...inputSeq].reverse()
        : mode === "tail_insert"
          ? [...inputSeq]
          : [inputSeq[0], newVal, ...inputSeq.slice(1)];

    const modeTitle =
      mode === "head_insert"
        ? "单链表头插法（结果天然逆置）"
        : mode === "tail_insert"
          ? "单链表尾插法（尾指针 r 保序）"
          : `双链表结点 p(${inputSeq[0]}) 后安全插入 s(${newVal})`;

    const wrongSeqStr =
      mode === "head_insert"
        ? inputSeq.join(" → ")
        : mode === "tail_insert"
          ? [...inputSeq].reverse().join(" → ")
          : [...inputSeq, newVal].join(" ↔ ");

    const rightSeqStr = resultSeq.join(mode === "dlist_insert" ? " ↔ " : " → ");

    return [
      {
        id: "ds03-s0",
        index: 0,
        operatorCall: `list.init(mode="${mode}", input=[${inputSeq.join(",")}])`,
        focusLabel: `输入序列 [${inputSeq.join(", ")}] 准备接入带头结点链表 Head`,
        focusIds: ["head-node"],
        kidAction: `先请出一位永远不离开的“假队长 Head”，再把 [${inputSeq.join(", ")}] 依次按规则牵手排好队！`,
        kidWhy: "有了不存数据的头结点 Head，在首元位置插入和在中间插入的指针写法完全一样，不用写特殊 if 分支！",
        formalAction: `带头结点单/双链表以 Head 为哨兵（Head->next 指向首元结点）。输入序列长度 ${seqLen}：${inputSeq.join(", ")}。`,
        formalWhy: "408 大题默认带头结点可大幅简化边界判空，减少首元结点插删时的断链失误。",
        analogyBoundary: null,
        sceneState: {
          headline: `步骤 1 · ${modeTitle} · 初始输入`,
          formula: `输入次序: ${inputSeq.join(" , ")} · 哨兵 Head 固定不动`,
          flow: [
            { id: "hd", label: "Head (哨兵)", sub: "0x1000", tone: "accent" },
            ...inputSeq.slice(0, 4).map((v, idx) => ({
              id: `in-${idx}`,
              label: `待入结点 ${v}`,
              sub: `0x${(0x2040 + idx * 0x130).toString(16).toUpperCase()}`,
              tone: (idx === 0 && mode === "dlist_insert" ? "active" : "normal") as
                | "active"
                | "normal",
            })),
          ],
          metrics: [
            { k: "当前模式", v: mode === "head_insert" ? "头插逆置" : mode === "tail_insert" ? "尾插保序" : "双链四步插" },
            { k: "输入元素数", v: `${seqLen} 个` },
            { k: "单次插入耗时", v: "O(1) (已知前驱)" },
            { k: "内存分布", v: "离散非连续地址" },
          ],
          invariant: `链表结点地址无需连续 · 逻辑顺序完全由指针域决定`,
        },
      },
      {
        id: "ds03-s1",
        index: 1,
        operatorCall:
          mode === "head_insert"
            ? `s->next = H->next; H->next = s; // 不可颠倒!`
            : mode === "tail_insert"
              ? `r->next = s; r = s; r->next = NULL;`
              : `①s->next=p->next; ②p->next->prior=s; ③s->prior=p; ④p->next=s;`,
        focusLabel:
          mode === "dlist_insert"
            ? `最关键防断链规则：p->next = s 必须在读取 p->next 之后（最后一步）执行！`
            : mode === "head_insert"
              ? `先让新结点接住旧首元（s->next = H->next），再让头结点指向新结点（H->next = s）`
              : `尾指针 r 始终锁死表尾，每次仅需两句即可 O(1) 尾插`,
        focusIds: ["ptr-order"],
        kidAction:
          mode === "dlist_insert"
            ? `新朋友 ${newVal} 挤进 ${inputSeq[0]} 和 ${inputSeq[1]} 中间时，必须先让 ${newVal} 拉住 ${inputSeq[1]} 的手、再让 ${inputSeq[1]} 牵回 ${newVal}，最后才松开 ${inputSeq[0]} 原来的右手！`
            : mode === "head_insert"
              ? `每个新同学都抢先站在 Head 后面，所以最早进来的 ${inputSeq[0]} 被一步步挤到了队尾，最后进来的 ${inputSeq[seqLen - 1]} 成了新排头！`
              : `每次新同学都排在尾指针 r 后面，再把“队尾旗子 r”交给新同学，队伍顺序丝毫不变！`,
        kidWhy: "如果先把旧手松开（提前改写 p->next 或 H->next），后面一整串队友的地址就再也找不回来了！",
        formalAction:
          mode === "head_insert"
            ? `头插核心两步：1) s->next = H->next；2) H->next = s。整表执行后首元为 ${resultSeq[0]}、尾元为 ${resultSeq[resultSeq.length - 1]}，实现 O(1) 辅助空间原地逆置。`
            : mode === "tail_insert"
              ? `尾插维护尾指针 r：1) r->next = s；2) r = s；建表结束置 r->next = NULL。逻辑次序严格保持 ${rightSeqStr}。`
              : `双链表 p(${inputSeq[0]}) 后插 s(${newVal})：凡用到 p->next 的语句①②必先于④ p->next=s 执行（若 p 为表尾则跳过②的空指针解引用）。`,
        formalWhy: "408 选择题高频考“下列哪组双向链表插入语句序列合法”——只需一眼检查所有引用 p->next 的语句是否都在 p->next = s 之前！",
        analogyBoundary: {
          whereItBreaks: "链表无法像顺序表那样通过下标直接跳到第 k 个结点，必须从头顺链扫描 O(n) 找到前驱 p，之后改指针才是 O(1)。",
          examTruth: "断链铁律：先连后继、再改前驱；双链表后插必把 p->next = s 放在用到 p->next 的语句之后！",
        },
        prompt: {
          question:
            mode === "dlist_insert"
              ? `在双链表 p(${inputSeq[0]}) 后插入 s(${newVal})，若把「p->next = s」放到第 1 句执行，会发生什么？`
              : `依次将 [${inputSeq.join(", ")}] 用「${mode === "head_insert" ? "头插法" : "尾插法"}」插入空链表，最终遍历顺序为？`,
          ungraded: true,
          choices:
            mode === "dlist_insert"
              ? makeChoices(
                  `原后继 ${inputSeq[1]} 地址被覆盖丢失，导致后半链表断链`,
                  `完全正确！先改 p->next=s 后，再写 s->next=p->next 就变成了 s->next=s（自环断链）！`,
                  [
                    {
                      label: `没有任何问题，四条语句顺序可任意互换`,
                      feedback: `不行哦！语句之间存在读写依赖，必须先读旧 p->next 再覆盖 p->next。`,
                    },
                    {
                      label: `仅会导致头结点 Head 丢失`,
                      feedback: `影响的是 p 的原后继 ${inputSeq[1]}，而不是 Head。`,
                    },
                  ],
                  `ds03-dp-${seqLen}-${newVal}`,
                )
              : makeChoices(
                  rightSeqStr,
                  `准确！${mode === "head_insert" ? "头插法天然将输入逆置" : "尾插法严格保持原输入顺序"}。`,
                  [
                    {
                      label: wrongSeqStr,
                      feedback: `方向反啦！${mode === "head_insert" ? "头插法新结点总插在表头，会逆序" : "尾插法插在表尾，不会逆序"}。`,
                    },
                  ],
                  `ds03-p-${mode}-${seqLen}`,
                ),
        },
        sceneState: {
          headline: `步骤 2 · 核心指针修改序列与防断链约束`,
          formula:
            mode === "head_insert"
              ? "① s->next = Head->next   ② Head->next = s"
              : mode === "tail_insert"
                ? "① r->next = s   ② r = s   ③ 末尾 r->next = NULL"
                : "① s->next=p->next  ② p->next->prior=s  ③ s->prior=p  ④ p->next=s",
          cells:
            mode === "dlist_insert"
              ? [
                  { label: "步骤 ①", value: "s->next=p->next", sub: "先接旧后继", tone: "active" },
                  { label: "步骤 ②", value: "p->next->prior=s", sub: "后继回指 s", tone: "active" },
                  { label: "步骤 ③", value: "s->prior=p", sub: "s 回指 p", tone: "accent" },
                  { label: "步骤 ④ (压轴)", value: "p->next=s", sub: "最后才改 p->next!", tone: "alert" },
                ]
              : [
                  {
                    label: "指针规则 ①",
                    value: mode === "head_insert" ? "s->next=H->next" : "r->next=s",
                    sub: mode === "head_insert" ? "拉住旧排头" : "挂接队尾",
                    tone: "active",
                  },
                  {
                    label: "指针规则 ②",
                    value: mode === "head_insert" ? "H->next=s" : "r=s",
                    sub: mode === "head_insert" ? "成为新排头" : "尾指针后移",
                    tone: "ok",
                  },
                  {
                    label: "时间 / 空间",
                    value: "O(n) / O(1)",
                    sub: "原地建表或逆置",
                    tone: "accent",
                  },
                ],
          metrics: [
            { k: "最终首元结点", v: String(resultSeq[0]) },
            { k: "最终尾元结点", v: String(resultSeq[resultSeq.length - 1]) },
            { k: "结果表长", v: `${resultSeq.length} 结点` },
            { k: "指针方向", v: mode === "dlist_insert" ? "双向 prior/next" : "单向 next" },
          ],
          invariant: `零断链 · 尾结点 next === NULL · 结点数守恒 = ${resultSeq.length}`,
        },
      },
      {
        id: "ds03-s2",
        index: 2,
        operatorCall: `list.traverse(Head) => [${resultSeq.join(", ")}]`,
        focusLabel: `最终链式逻辑序：${rightSeqStr}（与物理地址无关）`,
        focusIds: ["final-chain"],
        kidAction: `顺着每个结点伸出的箭头一个个点名，报出的顺序正好是 ${rightSeqStr}，直到遇见终点牌 NULL！`,
        kidWhy: "链表搬家不需要挪动其他结点，只需改 2～4 根箭头，这就是动态插入删除 O(1) 的奥秘。",
        formalAction: `最终逻辑序列为 ${rightSeqStr}。对比顺序表：链表按位查找 O(n)、已知前驱插删 O(1) 且无需预估最大容量。`,
        formalWhy: "408 选型口诀：频繁随机按位读用顺序表，频繁中间插删或需原地逆置用链表，需 O(1) 找前驱用双向链表。",
        analogyBoundary: null,
        sceneState: {
          headline: `步骤 3 · 最终链式结构验证（逻辑序 vs 离散地址）`,
          formula: `Head → ${rightSeqStr} → NULL`,
          cells: resultSeq.map((v, idx) => ({
            label: idx === 0 ? "首元" : idx === resultSeq.length - 1 ? "尾元" : `第${idx + 1}结`,
            value: String(v),
            sub: idx < resultSeq.length - 1 ? `next→${resultSeq[idx + 1]}` : "next→NULL",
            tone:
              (mode === "dlist_insert" && v === newVal) || (mode === "head_insert" && idx === 0)
                ? "ok"
                : "active",
          })),
          row2: resultSeq.map((_, idx) => ({
            label: `逻辑第${idx + 1}`,
            value: `0x${(0x3100 + ((idx * 7 + 3) % 11) * 0x40).toString(16).toUpperCase()}`,
            sub: mode === "dlist_insert" ? "含 prior+next" : "仅含 next",
            tone: "muted",
          })),
          metrics: [
            { k: "逻辑结果", v: resultSeq.join("→") },
            { k: "按位查找", v: "O(n) 顺链扫描" },
            { k: "已知结点后插", v: "O(1) 改指针" },
            { k: "存储密度", v: mode === "dlist_insert" ? "< 单链表 < 顺序表" : "< 顺序表 (100%)" },
          ],
          invariant: `所有指针有效闭合 · 无野指针与循环断链`,
        },
      },
    ];
  },
});

const DS_LAB_04: InteractiveLesson = hydrateLab({
  id: "ds-lab-04",
  title: "共享顺序栈与中缀表达式转后缀求值",
  subject: "DS",
  family: "ds-struct",
  difficulty: "408 栈应用年度必考 #3",
  examLinkLabel: "栈高频 · 共享栈判满 top0+1==top1 / 算符优先转逆波兰 / 后缀栈求值",
  knowledgeId: "ds.stack.sequence",
  prerequisites: ["四则运算优先级", "后进先出 LIFO"],
  learningGoal:
    "调节共享栈容量与中缀表达式，一镜打通「双栈相向生长判满 → 算符栈转后缀 → 操作数栈求值」。",
  zeroIntro: {
    terms: ["共享栈（top0 与 top1 相向生长）", "后缀表达式（逆波兰 RPN，无括号）", "算符栈 vs 操作数栈"],
    prereq: "只要记得先乘除后加减、括号最优先，就能秒懂算符栈弹栈规律！",
    whyUse: "几乎隔年必考中缀转后缀时栈中最多元素个数、某时刻栈内容，以及共享栈的栈空/栈满条件！",
  },
  summaryKid:
    "两摞盘子从桌面两端往中间堆（共享栈），碰到一起就满啦；把算式去掉括号变成“数字先来、符号殿后”（后缀），机器人就能一口气算完！",
  summaryFormal:
    "验证共享栈判满条件 top0+1==top1，执行调度场算法将中缀表达式转为后缀表达式并追踪算符栈最大深度与 RPN 求值过程。",
  controls: [
    {
      id: "exprId",
      label: "中缀表达式",
      kind: "select",
      options: [
        { value: "e1", label: "3 + 4 * 2 - 6 / 2" },
        { value: "e2", label: "( 3 + 5 ) * 2 - 4" },
        { value: "e3", label: "9 - ( 2 + 3 ) * 2 + 4" },
      ],
      defaultValue: "e2",
    },
    { id: "maxSize", label: "共享栈数组长 M", kind: "range", min: 6, max: 9, step: 1, defaultValue: 7 },
    { id: "top0", label: "0 号栈顶 top0", kind: "range", min: 0, max: 3, step: 1, defaultValue: 2 },
  ],
  buildSteps(inputs): LessonStep[] {
    const exprId = String(inputs.exprId ?? "e2");
    const exprMap: Record<string, { label: string; tokens: string[] }> = {
      e1: { label: "3 + 4 * 2 - 6 / 2", tokens: ["3", "+", "4", "*", "2", "-", "6", "/", "2"] },
      e2: { label: "( 3 + 5 ) * 2 - 4", tokens: ["(", "3", "+", "5", ")", "*", "2", "-", "4"] },
      e3: {
        label: "9 - ( 2 + 3 ) * 2 + 4",
        tokens: ["9", "-", "(", "2", "+", "3", ")", "*", "2", "+", "4"],
      },
    };
    const expr = exprMap[exprId] ?? exprMap.e2;
    const M = clamp(Number(inputs.maxSize ?? 7), 6, 9);
    const top0 = clamp(Number(inputs.top0 ?? 2), 0, Math.min(3, M - 3));
    const top1 = M - 2; // Stack 1 currently holds 2 items: M-1 and M-2
    const freeSlots = top1 - top0 - 1;
    const isFull = top0 + 1 === top1;

    const { postfix, maxOpDepth, value, evalSteps } = infixToPostfixAndEval(expr.tokens);
    const postfixStr = postfix.join(" ");

    return [
      {
        id: "ds04-s0",
        index: 0,
        operatorCall: `sharedStack.inspect(M=${M}, top0=${top0}, top1=${top1})`,
        focusLabel: `0 号栈向右长（top0=${top0}），1 号栈向左长（top1=${top1}），空余 ${freeSlots} 格`,
        focusIds: ["shared-gap"],
        kidAction: `一个长 ${M} 格的盒子两头各放一摞积木：左边 0 号栈占了 ${top0 + 1} 格，右边 1 号栈占了 ${M - top1} 格，中间还空 ${freeSlots} 格！`,
        kidWhy: "两头相向生长可以互相借用中间空位，比硬切成两半更省空间，直到两座塔尖紧挨在一起（top0+1 == top1）才算真满！",
        formalAction: `共享顺序栈初态 top0=-1、top1=M=${M}。当前 top0=${top0}（${top0 + 1} 元素），top1=${top1}（${M - top1} 元素），剩余槽位 = top1 - top0 - 1 = ${freeSlots}，${isFull ? "已触发栈满！" : "未满。"}`,
        formalWhy: "408 经典坑点：栈空分别是 top0==-1 与 top1==M；栈满条件绝不是 top0==top1，而是 top0 + 1 == top1（因为两栈顶都指向已存元素）。",
        analogyBoundary: null,
        sceneState: {
          headline: `步骤 1 · 共享顺序栈双端相向生长（M=${M}）`,
          formula: `top0=${top0} | top1=${top1} | 空余 = top1 - top0 - 1 = ${freeSlots} | 判满: top0 + 1 == top1`,
          cells: Array.from({ length: M }, (_, idx) => {
            if (idx <= top0) {
              return {
                label: `[${idx}]`,
                value: `S0_${idx}`,
                sub: idx === top0 ? "←top0" : "0号栈",
                tone: idx === top0 ? "active" : "normal",
              };
            }
            if (idx >= top1) {
              return {
                label: `[${idx}]`,
                value: `S1_${M - 1 - idx}`,
                sub: idx === top1 ? "top1→" : "1号栈",
                tone: idx === top1 ? "accent" : "normal",
              };
            }
            return { label: `[${idx}]`, value: "空", sub: "共享区", tone: "muted" };
          }),
          metrics: [
            { k: "0 号栈元素数", v: `${top0 + 1} (top0+1)` },
            { k: "1 号栈元素数", v: `${M - top1} (M-top1)` },
            { k: "剩余共享槽", v: `${freeSlots} 格` },
            { k: "栈满判定", v: isFull ? "已满 (top0+1==top1)" : "未满" },
          ],
          invariant: `(top0 + 1) + (M - top1) + free = ${M} · 两栈绝不越界覆盖`,
        },
      },
      {
        id: "ds04-s1",
        index: 1,
        operatorCall: `shuntingYard.toPostfix("${expr.label}")`,
        focusLabel: `转换结果：${postfixStr} · 算符栈峰值深度 = ${maxOpDepth}`,
        focusIds: ["op-stack"],
        kidAction: `扫描算式「${expr.label}」：遇到数字直接放进传送带输出，遇到运算符就进“临时站台（栈）”，优先级不够高的老符号先下车输出！`,
        kidWhy: `左括号 ( 进站后充当挡板，直到遇见右括号 ) 才把括号里的符号统统送出来，最后得到的「${postfixStr}」完全不需要括号！`,
        formalAction: `中缀「${expr.label}」经算符栈（左结合：栈顶优先级 ≥ 当前算符即弹栈输出）转为后缀「${postfixStr}」，算符栈最大深度为 ${maxOpDepth}。`,
        formalWhy: "408 高频陷阱：同级算符（如 + 与 -、* 与 /）满足左结合性，遇到同级必须先弹出栈顶再把新算符入栈！",
        analogyBoundary: {
          whereItBreaks: "左括号 '(' 入栈前优先级最高，但入栈后在栈内优先级最低（只有遇到 ')' 才弹出），不会把别的算符弹出去。",
          examTruth: "同优先级左结合算符（如 + 遇 -）必须先弹栈再入栈；后缀表达式操作数相对次序与中缀完全相同！",
        },
        prompt: {
          question: `将中缀表达式「${expr.label}」转为后缀表达式的过程中，运算符栈最多同时容纳多少个符号（含括号），最终后缀为？`,
          ungraded: true,
          choices: makeChoices(
            `峰值 ${maxOpDepth} 个 · ${postfixStr}`,
            `精准无误！扫描到最深嵌套时算符栈有 ${maxOpDepth} 个符号，完整后缀为 ${postfixStr}。`,
            [
              {
                label: `峰值 ${maxOpDepth + 1} 个 · ${postfixStr}`,
                feedback: `后缀对了，但算符栈深度多算了 1 个——注意同级算符或 ')' 会先弹栈释放空间！`,
              },
              {
                label: `峰值 ${maxOpDepth} 个 · ${[...postfix].reverse().join(" ")}`,
                feedback: `操作数的先后次序在中缀与后缀中必须保持一致，不会整体反转哦！`,
              },
            ],
            `ds04-p-${exprId}`,
          ),
        },
        sceneState: {
          headline: `步骤 2 · 中缀转后缀（逆波兰 RPN）算符栈推演`,
          formula: `中缀: ${expr.label}  ⇒  后缀: ${postfixStr}`,
          cells: expr.tokens.slice(0, 10).map((t, idx) => ({
            label: `入#${idx + 1}`,
            value: t,
            sub: /^\d+$/.test(t) ? "直出" : "入算符栈",
            tone: /^\d+$/.test(t) ? "normal" : "accent",
          })),
          row2: postfix.slice(0, 10).map((t, idx) => ({
            label: `后#${idx + 1}`,
            value: t,
            sub: /^\d+$/.test(t) ? "操作数" : "算符",
            tone: /^\d+$/.test(t) ? "active" : "ok",
          })),
          metrics: [
            { k: "中缀 Token 数", v: String(expr.tokens.length) },
            { k: "后缀 Token 数", v: `${postfix.length} (去括号)` },
            { k: "算符栈最大深度", v: `${maxOpDepth} 个` },
            { k: "扫描复杂度", v: "O(n) 单趟" },
          ],
          invariant: `操作数顺序不变 · 后缀无括号且无二义性`,
        },
      },
      {
        id: "ds04-s2",
        index: 2,
        operatorCall: `rpn.evaluate("${postfixStr}") => ${value}`,
        focusLabel: `遇数字入操作数栈，遇算符弹出右/左两数计算，终值 = ${value}`,
        focusIds: ["rpn-eval"],
        kidAction: `计算机从左到右读「${postfixStr}」：数字统统叠进盘子栈，看到运算符号就抓最上面两个数算完再放回，最后只剩唯一答案 ${value}！`,
        kidWhy: "特别小心减法和除法：最先弹出来的是“右操作数”，第二个弹出来的才是“左操作数”！",
        formalAction: `依次执行 ${evalSteps.map((s) => `${s.a}${s.op}${s.b}=${s.res}`).join(" → ")}，最终操作数栈底唯一元素为 ${value}。`,
        formalWhy: "408 编程题常见 bug：减法/除法弹出顺序写反成 right - left；务必记住“先弹右、后弹左、算左 op 右”。",
        analogyBoundary: null,
        sceneState: {
          headline: `步骤 3 · 后缀表达式操作数栈单趟求值（结果 = ${value}）`,
          formula: evalSteps.map((s) => `(${s.a} ${s.op} ${s.b} = ${s.res})`).join(" → "),
          flow: evalSteps.slice(0, 4).map((s, idx) => ({
            id: `ev-${idx}`,
            label: `第 ${idx + 1} 步: ${s.a} ${s.op} ${s.b}`,
            sub: `压栈 = ${s.res}`,
            tone: idx === evalSteps.length - 1 ? "ok" : "active",
          })),
          cells: [
            { label: "输入后缀", value: postfixStr, sub: "从左至右单趟扫描", tone: "normal" },
            { label: "弹栈顺序", value: "先右后左", sub: "防 - / 算反", tone: "alert" },
            { label: "最终栈顶结果", value: String(value), sub: "栈内仅余 1 元素", tone: "ok" },
          ],
          metrics: [
            { k: "运算次数", v: `${evalSteps.length} 次` },
            { k: "最终求值结果", v: String(value) },
            { k: "减/除操作顺序", v: "次顶 op 栈顶" },
            { k: "时间复杂度", v: "O(n)" },
          ],
          invariant: `后缀表达式合法 ⇔ 结束时操作数栈长度严格等于 1（值=${value}）`,
        },
      },
    ];
  },
});

const DS_LAB_05: InteractiveLesson = hydrateLab({
  id: "ds-lab-05",
  title: "循环队列队空队满判定与受限双端队列",
  subject: "DS",
  family: "ds-struct",
  difficulty: "408 队列模运算高频 #4",
  examLinkLabel: "循环队列必考 · (rear+1)%M==front / 队长公式 / 输入输出受限双端队列",
  knowledgeId: "ds.queue.circular",
  prerequisites: ["取模运算 %", "先进先出 FIFO"],
  learningGoal:
    "调节循环数组长度 M 与入队/出队次数，观察队尾指针如何回绕数组头部，掌握队空、队满与队长通用模公式。",
  zeroIntro: {
    terms: ["假溢出（rear 越界但前部有空位）", "牺牲一格判满法", "输入/输出受限双端队列"],
    prereq: "把数组首尾弯成一块圆形表盘，走到 M-1 再往前一步就用 % M 回到 0！",
    whyUse: "循环队列队长 (rear-front+M)%M、队满判定及双端队列合法出队序列几乎每年在 408 选择题露面！",
  },
  summaryKid:
    "排队窗口围成一个圆圈转盘：前面人走后空出的椅子可以绕回来接着坐，为了分清“全空”和“全满”，故意空出 1 把椅子当暗号！",
  summaryFormal:
    "模拟长度为 M 的循环队列（rear 指向下一可入槽位，牺牲一单元判满），推导回绕指针更新、队长公式及三种判满方案与受限双端队列约束。",
  controls: [
    { id: "cap", label: "数组长度 M", kind: "range", min: 5, max: 8, step: 1, defaultValue: 6 },
    { id: "enq", label: "首轮入队数", kind: "range", min: 2, max: 5, step: 1, defaultValue: 4 },
    { id: "deq", label: "随后出队数", kind: "range", min: 1, max: 3, step: 1, defaultValue: 2 },
  ],
  buildSteps(inputs): LessonStep[] {
    const M = clamp(Number(inputs.cap ?? 6), 5, 8);
    const maxCap = M - 1;
    const e1 = clamp(Number(inputs.enq ?? 4), 2, maxCap);
    const d1 = clamp(Number(inputs.deq ?? 2), 1, e1);

    // Phase 1: enqueue e1 items -> front=0, rear=e1
    const front1 = 0;
    const rear1 = e1 % M;
    // Phase 2: dequeue d1 items -> front=d1, rear=e1
    const front2 = (front1 + d1) % M;
    // Phase 3: enqueue up to 2 more items (wrapping around!) respecting maxCap
    const curAfterDeq = e1 - d1;
    const add2 = Math.min(2, maxCap - curAfterDeq);
    const rear3 = (rear1 + add2) % M;
    const len3 = (rear3 - front2 + M) % M;
    const isFull3 = (rear3 + 1) % M === front2;

    // Build concrete slot contents for phase 3
    const slots: Array<string | null> = Array(M).fill(null);
    let cursor = front2;
    for (let k = 0; k < len3; k++) {
      slots[cursor] = `Q${d1 + k + 1}`;
      cursor = (cursor + 1) % M;
    }

    const wrongLenNoMod = Math.abs(rear3 - front2);
    const wrongAlt = (len3 + 1) % M;

    return [
      {
        id: "ds05-s0",
        index: 0,
        operatorCall: `cqueue.phase1(M=${M}, enq=${e1}, deq=${d1})`,
        focusLabel: `先入队 ${e1} 个、再出队 ${d1} 个：front=${front2}, rear=${rear1}，前端空出 ${d1} 格`,
        focusIds: ["cq-front"],
        kidAction: `先让 ${e1} 位同学上转盘，再让排头 ${d1} 位同学下车！现在 0 号到 ${d1 - 1} 号座位空出来了，如果数组不会拐弯，后面就要“假溢出”啦！`,
        kidWhy: `此时队列里还剩 ${curAfterDeq} 人（front=${front2}，rear=${rear1}），前面的空位正等着循环回绕来复用！`,
        formalAction: `普通顺序队列下 rear 到达 M 即使 front>0 也会假溢出。执行 ${e1} 次入队与 ${d1} 次出队后，front=${front2}，rear=${rear1}，当前队长 ${curAfterDeq}。`,
        formalWhy: "循环队列通过 (ptr + 1) % M 将线性数组逻辑上首尾相接，彻底消除假溢出。",
        analogyBoundary: null,
        sceneState: {
          headline: `步骤 1 · 入队 ${e1} 次再出队 ${d1} 次后的前端空槽`,
          formula: `front = ${front2} | rear = ${rear1} | 当前队长 = (${rear1} - ${front2} + ${M}) % ${M} = ${curAfterDeq}`,
          cells: Array.from({ length: M }, (_, idx) => {
            const occupied = idx >= front2 && idx < e1;
            return {
              label: `[${idx}]`,
              value: occupied ? `Q${idx + 1}` : "空",
              sub:
                idx === front2 && idx === rear1
                  ? "F=R"
                  : idx === front2
                    ? "front→"
                    : idx === rear1
                      ? "←rear"
                      : idx < front2
                        ? "已出队可复用"
                        : "空闲",
              tone:
                idx === front2
                  ? "accent"
                  : occupied
                    ? "active"
                    : idx < front2
                      ? "ok"
                      : "muted",
            };
          }),
          metrics: [
            { k: "数组长 M", v: String(M) },
            { k: "队头 front", v: String(front2) },
            { k: "队尾 rear", v: String(rear1) },
            { k: "前端可复用空位", v: `${d1} 格` },
          ],
          invariant: `front=${front2}, rear=${rear1} · FIFO 出队严格按入队序`,
        },
      },
      {
        id: "ds05-s1",
        index: 1,
        operatorCall: `cqueue.enqueueWrap(count=${add2}, M=${M}) => rear=${rear3}`,
        focusLabel: `续入 ${add2} 个元素回绕到 rear=${rear3} · 队长 = (${rear3}-${front2}+${M})%${M} = ${len3}`,
        focusIds: ["cq-wrap"],
        kidAction: `又来了 ${add2} 位新同学！队尾指针转到尽头 ${M - 1} 后自动用“除以 ${M} 取余”拐回 0 号位继续坐，停在 rear=${rear3}！`,
        kidWhy: `只要留住 rear 指向的那 1 个空位不坐满（最多坐 M-1=${maxCap} 人），就能一眼看出：front==rear 是空，(rear+1)%M==front 是满！`,
        formalAction: `继续入队 ${add2} 元素后 front=${front2}、rear=${rear3}（${rear3 < front2 ? "已发生跨越 0 号位的模回绕" : "仍在数组后段"}）。队长 len=(rear-front+M)%M=${len3}；判满 (rear+1)%M=${(rear3 + 1) % M} ${isFull3 ? "== front（队满！）" : `!= front（还可入 ${maxCap - len3} 个）`}。`,
        formalWhy: "当 rear < front 时直接算 rear - front 会得到负数，因此 408 标准队长公式必须先加 M 再对 M 取模！",
        analogyBoundary: {
          whereItBreaks: "不同教材对 rear 的定义可能差 1：若题目规定 rear 指向「队尾当前元素」而非「下一空位」，则入队先移指针再赋值，判满与队长公式都会 +1！",
          examTruth: "做 408 题第一秒先看初态：若初态 front=0, rear=0 则 rear 指下一空位；若初态 front=0, rear=M-1 则 rear 指队尾元素！",
        },
        prompt: {
          question: `循环队列数组长 M=${M}（rear 指向下一空位），当前 front=${front2}、rear=${rear3}，队列中实际元素个数为？`,
          ungraded: true,
          choices: makeChoices(
            `${len3} 个`,
            `正确！(${rear3} - ${front2} + ${M}) % ${M} = ${len3} 个。`,
            [
              {
                label: `${wrongLenNoMod} 个`,
                feedback: `注意当 rear 绕回数组头部时不能直接取 |rear - front|，必须用 (rear - front + M) % M！`,
              },
              {
                label: `${wrongAlt} 个`,
                feedback: `再代一次公式：(${rear3} - ${front2} + ${M}) % ${M} = ${len3}。`,
              },
            ],
            `ds05-p-${M}-${front2}-${rear3}`,
          ),
        },
        sceneState: {
          headline: `步骤 2 · 模运算回绕入队与队满校验（${isFull3 ? "已满" : "未满"}）`,
          formula: `len = (${rear3} - ${front2} + ${M}) % ${M} = ${len3} · (rear+1)%${M} = ${(rear3 + 1) % M} vs front=${front2}`,
          cells: slots.map((val, idx) => ({
            label: `[${idx}]`,
            value: val ?? (idx === rear3 && isFull3 ? "牺牲格" : "空"),
            sub:
              idx === front2
                ? "front→"
                : idx === rear3
                  ? "←rear"
                  : val
                    ? "在队"
                    : "空",
            tone:
              idx === front2
                ? "accent"
                : idx === rear3
                  ? isFull3
                    ? "alert"
                    : "ok"
                  : val
                    ? "active"
                    : "muted",
          })),
          metrics: [
            { k: "当前队长 len", v: `${len3} / 最大 ${maxCap}` },
            { k: "front / rear", v: `${front2} / ${rear3}` },
            { k: "(rear+1)%M", v: String((rear3 + 1) % M) },
            { k: "队列状态", v: isFull3 ? "队满 (牺牲1格)" : `余 ${maxCap - len3} 格` },
          ],
          invariant: `0 ≤ len ≤ M-1 (${maxCap}) · 牺牲格绝不被覆盖`,
        },
      },
      {
        id: "ds05-s2",
        index: 2,
        operatorCall: `deque.compareConstraints(M=${M})`,
        focusLabel: `三种判空满方案对比 & 受限双端队列合法出队序列判定`,
        focusIds: ["deque-rules"],
        kidAction: `如果不想浪费那 1 把椅子，可以加一个“计数器 size”或“刚刚进还是出标记 tag”；双端队列就像前后双门公交车，封住一扇门就变成受限双端队列！`,
        kidWhy: "只要记住“能用普通栈出的序列，任何受限双端队列都一定能出”，做 408 排除题快准狠！",
        formalAction: `判满三法：①牺牲一格（容量 M-1）；②增设 size（满 size==M，空 size==0）；③增设 tag（最近删除导致 front==rear 为空，最近插入导致 front==rear 为满）。`,
        formalWhy: "408 高频考点：输入受限双端队列（一端入、两端出）与输出受限双端队列（两端入、一端出）均能模拟栈与队列，4 元素入队时共有 22 种/22 种合法输出（仅 2 种非法）。",
        analogyBoundary: null,
        sceneState: {
          headline: `步骤 3 · 三种判满方案与受限双端队列对比`,
          formula: `输入受限: 仅尾入/头尾出 | 输出受限: 头尾入/仅头出`,
          flow: [
            { id: "m1", label: "牺牲一格法", sub: `最大容量 ${M - 1}`, tone: "active" },
            { id: "m2", label: "增设 size 域", sub: `满 size==${M}`, tone: "ok" },
            { id: "m3", label: "增设 tag 域", sub: "F==R 看最近插/删", tone: "accent" },
            { id: "m4", label: "受限双端队列", sub: "包含全部栈出序", tone: "normal" },
          ],
          cells: [
            { label: "队空 (牺牲法)", value: "front==rear", sub: "len=0", tone: "normal" },
            { label: "队满 (牺牲法)", value: "(rear+1)%M==F", sub: `len=${M - 1}`, tone: "alert" },
            { label: "输入受限非法例", value: "4,2,3,1 等", sub: "看 2 在 3 前卡死", tone: "accent" },
            { label: "输出受限非法例", value: "4,1,3,2 等", sub: "头尾入仅头出", tone: "active" },
          ],
          metrics: [
            { k: "牺牲法容量", v: `${M - 1}` },
            { k: "size/tag 法容量", v: `${M}` },
            { k: "入队/出队时间", v: "均 O(1)" },
            { k: "双端队列特例", v: "单端操作退化为栈" },
          ],
          invariant: `循环队列入出队均为 O(1) · 受限双端队列必兼容全部合法栈序`,
        },
      },
    ];
  },
});

const DS_LAB_06: InteractiveLesson = hydrateLab({
  id: "ds-lab-06",
  title: "特殊矩阵（对称/三对角）行优先压缩下标",
  subject: "DS",
  family: "ds-struct",
  difficulty: "408 数组压缩公式必杀 #5",
  examLinkLabel: "压缩存储高频 · 对称矩阵下三角映射 / 三对角 2i+j-3 / 0起始与1起始防坑",
  knowledgeId: "ds.array.matrix",
  prerequisites: ["二维矩阵行列下标", "等差数列前 n 项和"],
  learningGoal:
    "调节对称/三对角模式与元素坐标 (i, j)，通过数出前面行元素个数直接推出一维压缩下标 k，彻底告别死记硬背。",
  zeroIntro: {
    terms: ["对称矩阵（a_ij = a_ji）", "三对角带状矩阵（|i-j| ≤ 1）", "行优先映射下标 k"],
    prereq: "不用背任何复杂公式！只要会数“第 i 行前面一共有几行、每行存了几个”，3 秒现场推出来！",
    whyUse: "408 几乎隔年出一道数组压缩下标选择题，最爱挖的坑是：上三角对称转置、数组从 0 还是 1 开始！",
  },
  summaryKid:
    "把只存有用数字的阶梯形或斜条形方阵，按一行一行压平塞进一条一维长抽屉里，只要数清前面装了多少块砖，就知道它住几号格！",
  summaryFormal:
    "基于 5 阶方阵（1 起始坐标）推演对称矩阵下三角行优先压缩 k=i(i-1)/2+j-1（上三角对调 i,j）与三对角矩阵 k=2i+j-3（0 起始 B[k]）。",
  controls: [
    {
      id: "kind",
      label: "特殊矩阵类型 (n=5)",
      kind: "select",
      options: [
        { value: "sym_lower", label: "对称矩阵（存下三角·行优先）" },
        { value: "tridiag", label: "三对角矩阵（|i-j|≤1·行优先）" },
      ],
      defaultValue: "sym_lower",
    },
    { id: "row", label: "查询行号 i (1..5)", kind: "range", min: 1, max: 5, step: 1, defaultValue: 4 },
    { id: "col", label: "查询列号 j (1..5)", kind: "range", min: 1, max: 5, step: 1, defaultValue: 2 },
  ],
  buildSteps(inputs): LessonStep[] {
    const kind = String(inputs.kind ?? "sym_lower");
    const n = 5;
    const rawI = clamp(Number(inputs.row ?? 4), 1, n);
    const rawJ = clamp(Number(inputs.col ?? 2), 1, n);

    const isSym = kind === "sym_lower";
    const swapped = isSym && rawI < rawJ;
    const effI = swapped ? rawJ : rawI;
    const effJ = swapped ? rawI : rawJ;

    const inBand = isSym ? true : Math.abs(rawI - rawJ) <= 1;
    const clampedBandJ = clamp(rawJ, Math.max(1, rawI - 1), Math.min(n, rawI + 1));
    const triI = rawI;
    const triJ = inBand ? rawJ : clampedBandJ;

    const totalStored = isSym ? (n * (n + 1)) / 2 : 3 * n - 2;
    const k0 = isSym ? (effI * (effI - 1)) / 2 + effJ - 1 : 2 * triI + triJ - 3;
    const k1 = k0 + 1;
    const prevRowsCount = isSym
      ? (effI * (effI - 1)) / 2
      : triI === 1
        ? 0
        : 2 + 3 * (triI - 2);
    const inRowOffset = isSym ? effJ - 1 : triI === 1 ? triJ - 1 : triJ - (triI - 1);

    // Reverse check for tridiagonal
    const revI = isSym ? effI : Math.floor((k0 + 1) / 3) + 1;
    const revJ = isSym ? effJ : k0 - 2 * revI + 3;

    const rowCounts = isSym
      ? [1, 2, 3, 4, 5]
      : [2, 3, 3, 3, 2];

    const sliceStart = Math.max(0, Math.min(totalStored - 6, k0 - 2));
    const sliceLen = Math.min(6, totalStored - sliceStart);
    const sliceCells = Array.from({ length: sliceLen }, (_, idx) => {
      const k = sliceStart + idx;
      let coord = "";
      if (isSym) {
        let r = 1;
        while ((r * (r + 1)) / 2 <= k) r++;
        const c = k - (r * (r - 1)) / 2 + 1;
        coord = `a(${r},${c})`;
      } else {
        const r = Math.floor((k + 1) / 3) + 1;
        const c = k - 2 * r + 3;
        coord = `a(${r},${c})`;
      }
      return {
        label: `B[${k}]`,
        value: coord,
        sub: k === k0 ? (inBand ? "★命中!" : "最近带内") : `1起始=${k + 1}`,
        tone: (k === k0 ? (inBand ? "ok" : "accent") : "normal") as
          | "ok"
          | "accent"
          | "normal",
      };
    });

    return [
      {
        id: "ds06-s0",
        index: 0,
        operatorCall: `matrix.compressShape(type="${kind}", n=5, query=(${rawI},${rawJ}))`,
        focusLabel: isSym
          ? `5 阶对称矩阵存下三角共 ${totalStored} 个单元（省掉 ${25 - totalStored} 格）`
          : `5 阶三对角矩阵仅存 |i-j|≤1 共 3n-2=${totalStored} 单元（第 1、5 行各 2 个，中间行各 3 个）`,
        focusIds: ["mat-rows"],
        kidAction: isSym
          ? `对称矩阵像一面镜子，左上和右下完全一模一样！只存下三角（每行 1,2,3,4,5 个），一共只要 ${totalStored} 格！`
          : `三对角矩阵只在斜对角线附近有数（第 1、5 行各 2 个，中间三行各 3 个），一共只要 ${totalStored} 格，其余位置全是 0！`,
        kidWhy: swapped
          ? `你查的是上三角 a(${rawI},${rawJ})，先照镜子翻转成下三角 a(${effI},${effJ}) 再查！`
          : !inBand
            ? `你查的 a(${rawI},${rawJ}) 满足 |${rawI}-${rawJ}|=${Math.abs(rawI - rawJ)} > 1，落在全 0 区！下面同时为你演示同行带内元素 a(${triI},${triJ}) 的映射。`
            : `目标元素 a(${rawI},${rawJ}) 正好位于压缩存储区内！`,
        formalAction: isSym
          ? `n=5 对称矩阵存下三角需 n(n+1)/2=${totalStored} 个存储单元。${swapped ? `因 i=${rawI}<j=${rawJ}，利用对称性映射到下三角 (${effI},${effJ})。` : `目标 (${rawI},${rawJ}) 位于下三角（i≥j）。`}`
          : `n=5 三对角矩阵非零元总数为 3n-2=${totalStored}。目标 (${rawI},${rawJ}) ${inBand ? "满足 |i-j|≤1 属于带内非零元" : `满足 |i-j|=${Math.abs(rawI - rawJ)}>1 为零元（常量 0）；取带内演示点 (${triI},${triJ})`}。`,
        formalWhy: "408 必考细节：首尾两行在三对角矩阵里只有 2 个元素，不是 3 个！对称矩阵遇到 i<j 必须先交换 i、j。",
        analogyBoundary: null,
        sceneState: {
          headline: `步骤 1 · 各行非零元分布与存储压缩总览（n=5）`,
          formula: isSym
            ? `总单元 = 1+2+3+4+5 = ${totalStored} / 25（压缩率 ${Math.round((1 - totalStored / 25) * 100)}%）`
            : `总单元 = 2+3+3+3+2 = 3×5 - 2 = ${totalStored} / 25（压缩率 ${Math.round((1 - totalStored / 25) * 100)}%）`,
          cells: rowCounts.map((cnt, idx) => ({
            label: `第 ${idx + 1} 行`,
            value: `${cnt} 个`,
            sub:
              idx + 1 < (isSym ? effI : triI)
                ? "前置整行"
                : idx + 1 === (isSym ? effI : triI)
                  ? "★目标所在行"
                  : "后续行",
            tone:
              idx + 1 === (isSym ? effI : triI)
                ? "accent"
                : idx + 1 < (isSym ? effI : triI)
                  ? "active"
                  : "muted",
          })),
          metrics: [
            { k: "原始矩阵规模", v: "5 × 5 = 25" },
            { k: "压缩后单元数", v: `${totalStored} 格` },
            { k: "有效映射坐标", v: isSym ? `(${effI}, ${effJ})${swapped ? "←对称" : ""}` : inBand ? `(${rawI}, ${rawJ})` : `零元(示${triI},${triJ})` },
            { k: "存储方式", v: "行优先连续存储" },
          ],
          invariant: `压缩数组 B[0..${totalStored - 1}] 无冗余零元/对称重复元`,
        },
      },
      {
        id: "ds06-s1",
        index: 1,
        operatorCall: isSym
          ? `symIndex(i=${effI}, j=${effJ}) => ${effI}*(${effI}-1)/2 + ${effJ} - 1 = ${k0}`
          : `triIndex(i=${triI}, j=${triJ}) => 2*${triI} + ${triJ} - 3 = ${k0}`,
        focusLabel: `前置整行 ${prevRowsCount} 个 + 本行前 ${inRowOffset} 个 ⇒ B[${k0}]（1 起始为第 ${k1} 个）`,
        focusIds: ["idx-formula"],
        kidAction: `第 ${isSym ? effI : triI} 行前面已经装了 ${prevRowsCount} 块砖，本行排在它前面的还有 ${inRowOffset} 块，所以从 0 开始数，它稳稳落在 B[${k0}]！`,
        kidWhy: `不需要死背符号：只要把「前面各行之和 ${prevRowsCount}」加上「本行内第几位 ${inRowOffset}」，永远一算就准！`,
        formalAction: isSym
          ? `前 ${effI - 1} 行共 1+...+${effI - 1}=${prevRowsCount} 个，第 ${effI} 行中 (${effI},${effJ}) 前有 ${inRowOffset} 个，故 0 起始下标 k = ${prevRowsCount} + ${inRowOffset} = ${k0}（1 起始为 ${k1}）。`
          : `${inBand ? "" : `原查询 (${rawI},${rawJ}) 位于零元区不入数组；对带内 (${triI},${triJ})：`}前 ${triI - 1} 行共 ${prevRowsCount} 个，本行偏移 ${inRowOffset}，故 k = 2×${triI}+${triJ}-3 = ${k0}（1 起始为 ${k1}）。`,
        formalWhy: "408 极爱把数组起点从 0 改成 1，或者把行优先改成列优先：现场按“前置数量法”推导零失误！",
        analogyBoundary: {
          whereItBreaks: "下三角行优先公式不能直接套到「下三角列优先」或「上三角行优先」上，也不能忘记检查数组 B 是从 0 还是从 1 起始！",
          examTruth: "通用黄金法则：0 起始下标 k = 排在该元素前面的总元素个数；1 起始下标 = k + 1。",
        },
        prompt: {
          question:
            !inBand
              ? `5 阶三对角矩阵中，查询元素 a(${rawI},${rawJ}) 满足 |${rawI}-${rawJ}|=${Math.abs(rawI - rawJ)}，它在压缩数组 B 中的情况是？`
              : `按行优先将 5 阶${isSym ? "对称矩阵下三角" : "三对角矩阵"}存入 0 起始一维数组 B[0..]，元素 a(${rawI},${rawJ}) 的下标 k 等于？`,
          ungraded: true,
          choices: !inBand
            ? makeChoices(
                `属于带外零元素，不存入 B（带内同行 (${triI},${triJ}) 下标为 ${k0}）`,
                `火眼金睛！三对角矩阵只存 |i-j| ≤ 1 的元素，|${rawI}-${rawJ}|>1 直接返回常量 0！`,
                [
                  {
                    label: `直接套公式 2×${rawI}+${rawJ}-3 = ${2 * rawI + rawJ - 3}`,
                    feedback: `踩坑啦！2i+j-3 只对 |i-j| ≤ 1 的带内元素成立，带外元素全为 0，不能硬套公式！`,
                  },
                ],
                `ds06-oob-${rawI}-${rawJ}`,
              )
            : makeChoices(
                `B[${k0}]（1 起始为 ${k1}）`,
                `完全正确！前置 ${prevRowsCount} + 行内前 ${inRowOffset} = ${k0}。`,
                [
                  {
                    label: `B[${k1}]（多加了 1）`,
                    feedback: `那是 1 起始数组的位置，题目问的是 0 起始下标 B[k] 哦！`,
                  },
                  {
                    label: `B[${Math.max(0, k0 === 0 ? 2 : k0 - 1)}]`,
                    feedback: `再数一遍前置行元素数 ${prevRowsCount} 加本行前面 ${inRowOffset} 个！`,
                  },
                ],
                `ds06-p-${kind}-${rawI}-${rawJ}`,
              ),
        },
        sceneState: {
          headline: `步骤 2 · 前置计数法推演 B[${k0}] 精确落点`,
          formula: isSym
            ? `k = ${effI}×(${effI}-1)/2 + ${effJ} - 1 = ${prevRowsCount} + ${inRowOffset} = ${k0}`
            : `k = 2×${triI} + ${triJ} - 3 = ${prevRowsCount} + ${inRowOffset} = ${k0}`,
          flow: [
            { id: "p-in", label: `查询 a(${rawI},${rawJ})`, sub: swapped ? `对称转 (${effI},${effJ})` : inBand ? "带内有效" : "带外零区", tone: swapped || !inBand ? "alert" : "normal" },
            { id: "p-pre", label: `前置整行计数`, sub: `共 ${prevRowsCount} 个`, tone: "active" },
            { id: "p-off", label: `本行前偏移`, sub: `+ ${inRowOffset} 个`, tone: "accent" },
            { id: "p-res", label: `0起始 B[${k0}]`, sub: `1起始第 ${k1} 个`, tone: "ok" },
          ],
          cells: sliceCells,
          metrics: [
            { k: "0 起始下标 k", v: `B[${k0}]` },
            { k: "1 起始下标", v: `B[${k1}]` },
            { k: "前置整行和", v: `${prevRowsCount}` },
            { k: "行内前置数", v: `${inRowOffset}` },
          ],
          invariant: `双向映射一致 · 反向验证得坐标 (${revI}, ${revJ})`,
        },
      },
      {
        id: "ds06-s2",
        index: 2,
        operatorCall: `matrix.reverseCheck(k=${k0}) => (${revI}, ${revJ})`,
        focusLabel: `已知下标 k=${k0} 反向还原坐标 (${revI}, ${revJ})，双向验证通过`,
        focusIds: ["rev-check"],
        kidAction: `反过来知道住址 B[${k0}] 也能一秒倒推回它在几行几列：正好是第 ${revI} 行第 ${revJ} 列！`,
        kidWhy: isSym
          ? "对称矩阵给 k 反推 (i,j)，只需找满足 i(i-1)/2 ≤ k < i(i+1)/2 的行号 i！"
          : "三对角矩阵给 0 起始 k 反推 (i,j)，公式是 i = ⌊(k+1)/3⌋ + 1，j = k - 2i + 3！",
        formalAction: isSym
          ? `由 ${revI}(${revI}-1)/2=${(revI * (revI - 1)) / 2} ≤ ${k0} < ${(revI * (revI + 1)) / 2} 得 i=${revI}，再得 j=${k0}-${(revI * (revI - 1)) / 2}+1=${revJ}。`
          : `反推公式：i = ⌊(${k0}+1)/3⌋ + 1 = ${revI}，j = ${k0} - 2×${revI} + 3 = ${revJ}（三对角反向查找 408 真题常客！）。`,
        formalWhy: "2016/2020 等 408 真题曾专门考查三对角矩阵由一维下标 k 反求二维坐标 (i,j)，掌握 ⌊(k+1)/3⌋+1 可 5 秒秒杀。",
        analogyBoundary: null,
        sceneState: {
          headline: `步骤 3 · 由一维下标 B[${k0}] 反向还原二维坐标 (${revI},${revJ})`,
          formula: isSym
            ? `满足 i(i-1)/2 ≤ ${k0} < i(i+1)/2 ⇒ i=${revI}, j=${revJ}`
            : `i = ⌊(${k0}+1)/3⌋ + 1 = ${revI},  j = ${k0} - 2×${revI} + 3 = ${revJ}`,
          cells: sliceCells,
          metrics: [
            { k: "给定下标 k", v: String(k0) },
            { k: "反推行号 i", v: String(revI) },
            { k: "反推列号 j", v: String(revJ) },
            { k: "正向复验", v: `B[${k0}] === B[${k0}] ✓` },
          ],
          invariant: `f(${revI},${revJ})=${k0} 且 f⁻¹(${k0})=(${revI},${revJ}) · 双射成立`,
        },
      },
    ];
  },
});

const DS_LAB_07: InteractiveLesson = hydrateLab({
  id: "ds-lab-07",
  title: "KMP 字符串匹配 next 与 nextval 数组推演",
  subject: "DS",
  family: "ds-struct",
  difficulty: "408 串模式匹配高频 #6",
  examLinkLabel: "KMP 必考 · 1 起始 next 递推 / nextval 消除冗余回溯 / 主串 i 不回溯",
  knowledgeId: "ds.string.kmp",
  prerequisites: ["字符串前后缀", "朴素匹配 BF O(nm)"],
  learningGoal:
    "切换经典 408 模式串并指定失配位置 j，亲手核对 next 与 nextval 每个槽位的区别，理解主串指针 i 为何永不回头。",
  zeroIntro: {
    terms: ["最长相等真前后缀（PM）", "next[1]=0（408 1 起始标准）", "nextval 消除同字符无效比较"],
    prereq: "只需看前缀和后缀有几个字符长得一模一样，再把长度 +1 就是 next！",
    whyUse: "408 几乎每两年必考一次手算 next 或 nextval 数组，尤其钟爱考 abaabcac、ababaa、aaaaab！",
  },
  summaryKid:
    "发现第 j 个字母对不上时，不用傻傻倒回开头重新比，直接查小抄表 nextval[j] 一步跳到最远还能对得上的位置！",
  summaryFormal:
    "严格按 408 1-based 规范递推模式串 next[1..m] 与 nextval[1..m]，量化失配跳转节省的无效字符比较次数并保证主串指针 i 零回溯。",
  controls: [
    {
      id: "pat",
      label: "经典 408 模式串",
      kind: "select",
      options: [
        { value: "abaabcac", label: "abaabcac（严蔚敏经典）" },
        { value: "ababaa", label: "ababaa（王道真题高频）" },
        { value: "aaaaab", label: "aaaaab（nextval 威力极限）" },
        { value: "abcaabb", label: "abcaabb（混合前后缀）" },
      ],
      defaultValue: "abaabcac",
    },
    { id: "mismatchJ", label: "失配位置 j (1起始)", kind: "range", min: 2, max: 6, step: 1, defaultValue: 5 },
  ],
  buildSteps(inputs): LessonStep[] {
    const pat = String(inputs.pat ?? "abaabcac");
    const m = pat.length;
    const j = clamp(Number(inputs.mismatchJ ?? 5), 2, m);
    const { next, nextval } = computeKmp1Based(pat);

    const nj = next[j - 1];
    const nvj = nextval[j - 1];
    const optimizedCount = next.filter((v, idx) => v !== nextval[idx]).length;
    const sameCharAtNext = nj > 0 && pat[j - 1] === pat[nj - 1];

    return [
      {
        id: "ds07-s0",
        index: 0,
        operatorCall: `kmp.buildNext("${pat}") => [${next.join(",")}]`,
        focusLabel: `1 起始标准：next[1]=0，next[2]=1，其余 next[k] = 前 k-1 串最长相等前后缀长 + 1`,
        focusIds: [`kmp-j-${j}`],
        kidAction: `先把模式串「${pat}」从 1 开始编号：站在第 j=${j} 位前看已经匹配好的前缀「${pat.slice(0, j - 1)}」，找出头尾重合最长的那段（长 ${nj - 1}），加 1 就得 next[${j}]=${nj}！`,
        kidWhy: `这意味着第 ${j} 位失配时，前面 ${nj - 1} 个字符已经白白对齐好了，模式串可以直接跳到第 ${nj} 位继续比！`,
        formalAction: `对 P="${pat}"（m=${m}），按 408 标准 next[1]=0 递推得 next[1..${m}] = [${next.join(", ")}]。在 j=${j}（字符 '${pat[j - 1]}'）处，next[${j}]=${nj}。`,
        formalWhy: "next 数组仅取决于模式串本身，与主串无关；计算 next 本身的时间复杂度为 O(m)。",
        analogyBoundary: null,
        sceneState: {
          headline: `步骤 1 · 模式串 "${pat}" 的 next 数组推导（1 起始）`,
          formula: `next[1..${m}] = [ ${next.join(" , ")} ]  ·  焦点 j=${j} ('${pat[j - 1]}') → next[${j}]=${nj}`,
          cells: pat.split("").map((ch, idx) => ({
            label: `j=${idx + 1}`,
            value: `'${ch}'`,
            sub: idx + 1 === j ? "★失配位" : `P[${idx + 1}]`,
            tone: idx + 1 === j ? "alert" : idx + 1 === nj ? "ok" : "normal",
          })),
          row2: next.map((v, idx) => ({
            label: `next[${idx + 1}]`,
            value: String(v),
            sub: idx === 0 ? "固定0" : `PM=${v - 1}`,
            tone: idx + 1 === j ? "accent" : "active",
          })),
          metrics: [
            { k: "模式串长度 m", v: String(m) },
            { k: `next[${j}]`, v: String(nj) },
            { k: `P[${j}] vs P[next[${j}]]`, v: `'${pat[j - 1]}' vs '${nj > 0 ? pat[nj - 1] : "-"}'` },
            { k: "建表复杂度", v: "O(m)" },
          ],
          invariant: `next[1] === 0 · next[2] === 1 · 1 ≤ next[k] < k (k≥2)`,
        },
      },
      {
        id: "ds07-s1",
        index: 1,
        operatorCall: `kmp.buildNextval("${pat}") => [${nextval.join(",")}]`,
        focusLabel: `共有 ${optimizedCount} 处满足 P[k]==P[next[k]]，成功用 nextval 消除多余比较！`,
        focusIds: [`kmp-nv-${j}`],
        kidAction: `如果在第 ${j} 位字母 '${pat[j - 1]}' 已经失败了，跳过去一看新位置字母竟然还是 '${nj > 0 ? pat[nj - 1] : "-"}'，那肯定还会再失败一次！干脆连跳带躲直接抄底到 nextval[${j}]=${nvj}！`,
        kidWhy: sameCharAtNext
          ? `正中靶心！P[${j}]='${pat[j - 1]}' 与 P[${nj}]='${pat[nj - 1]}' 完全相同，所以 nextval[${j}] 直接继承 nextval[${nj}] = ${nvj}！`
          : `在 j=${j} 处 P[${j}]='${pat[j - 1]}' ≠ P[${nj}]='${pat[nj - 1]}'，字符不同可能匹配成功，所以保留 nextval[${j}] = next[${j}] = ${nvj}！`,
        formalAction: `按递推式：若 P[k]==P[next[k]] 则 nextval[k]=nextval[next[k]]，否则 nextval[k]=next[k]。得 nextval[1..${m}] = [${nextval.join(", ")}]，共优化 ${optimizedCount} 处。`,
        formalWhy: "408 高频失分点：连续多个相同字符（如 aaaaab）时，nextval[k] 必须递归取 nextval[next[k]]（一路压成 0），绝不是只退一步取 next[next[k]]！",
        analogyBoundary: {
          whereItBreaks: "nextval 优化的是单次失配时的多余跳跃次数，不会改变最坏渐近时间复杂度（仍为 O(n+m)），且仅适用于查找首次匹配或仍需原 next 的重叠匹配场景。",
          examTruth: "递推铁律：P[k]==P[next[k]] 时取 nextval[next[k]]（已优化值），不等时才保留 next[k]！",
        },
        prompt: {
          question: `对模式串 "${pat}"（1 起始），在位置 j=${j}（字符 '${pat[j - 1]}'）处，next[${j}] 与 nextval[${j}] 分别是？`,
          ungraded: true,
          choices: makeChoices(
            `next=${nj}, nextval=${nvj}`,
            `完全正确！${sameCharAtNext ? `因 P[${j}]==P[${nj}]=='${pat[j - 1]}'，故 nextval[${j}]=nextval[${nj}]=${nvj}。` : `因 P[${j}]≠P[${nj}]，故 nextval[${j}]=next[${j}]=${nvj}。`}`,
            [
              {
                label: `next=${nj}, nextval=${sameCharAtNext ? nj : Math.max(0, nvj - 1)}`,
                feedback: sameCharAtNext
                  ? `忘了做 nextval 优化哦！P[${j}] 与 P[${nj}] 都是 '${pat[j - 1]}'，必须继续回退到 nextval[${nj}]=${nvj}！`
                  : `这里 P[${j}] 与 P[${nj}] 字符不同，不能胡乱减 1，应保持 nextval[${j}]=${nvj}！`,
              },
              {
                label: `next=${Math.max(0, nj - 1)}, nextval=${nvj}`,
                feedback: `注意 408 采用 1 起始（next[1]=0），next[${j}] = 最长相等前后缀长 + 1 = ${nj}，别按 0 起始算少 1！`,
              },
            ],
            `ds07-p-${pat}-${j}`,
          ),
        },
        sceneState: {
          headline: `步骤 2 · next 与 nextval 逐位对比（优化 ${optimizedCount} 处）`,
          formula: `nextval[1..${m}] = [ ${nextval.join(" , ")} ]`,
          cells: next.map((v, idx) => ({
            label: `next[${idx + 1}]('${pat[idx]}')`,
            value: String(v),
            sub: nextval[idx] !== v ? "存在冗余!" : "无冗余",
            tone: nextval[idx] !== v ? "alert" : "muted",
          })),
          row2: nextval.map((v, idx) => ({
            label: `nv[${idx + 1}]`,
            value: String(v),
            sub: v !== next[idx] ? `↓降为${v}` : "保持",
            tone: idx + 1 === j ? "ok" : v !== next[idx] ? "accent" : "active",
          })),
          metrics: [
            { k: `j=${j} 原 next`, v: String(nj) },
            { k: `j=${j} 优化 nextval`, v: String(nvj) },
            { k: "全串优化槽数", v: `${optimizedCount} / ${m}` },
            { k: "是否同字符消除", v: sameCharAtNext ? "是 (触发连跳)" : "否 (保留)" },
          ],
          invariant: `∀k: 0 ≤ nextval[k] ≤ next[k] < k · 主串指针 i 绝不回退`,
        },
      },
      {
        id: "ds07-s2",
        index: 2,
        operatorCall: `kmp.onMismatch(i, j=${j}) => ${nvj === 0 ? "i++, j=1" : `i 不动, j=${nvj}`}`,
        focusLabel:
          nvj === 0
            ? `nextval[${j}]=0：模式串滑过当前失配位，主串 i++ 且 j=1！`
            : `主串指针 i 原地不动，模式串指针 j 直接跳转至 ${nvj} 继续比对`,
        focusIds: ["kmp-jump"],
        kidAction:
          nvj === 0
            ? `查表得到 0，说明前面全都没救啦，主串直接往前走一步（i+1），模式串从头第 1 位重新对齐！`
            : `主串手指头死死按住不动，只把模式串向右滑过去，让第 ${nvj} 位直接对准主串当前字符！`,
        kidWhy: "因为主串指针 i 从头到尾只往右走、永不往左退，总比较次数被牢牢锁在 O(n + m)！",
        formalAction: `失配于 j=${j}：按 nextval 执行 ${nvj === 0 ? "j=0 后触发 ++i, ++j（主串前进 1 格、模式复位至 1）" : `j = nextval[${j}] = ${nvj}（主串指针 i 保持不变）`}。总时间复杂度 O(n+m)，对比 BF 最坏 O(nm)。`,
        formalWhy: "408 常考结论：KMP 最坏时间复杂度 O(n+m)，但仅在模式串与主串存在大量“部分匹配”时才显著快于朴素 BF。",
        analogyBoundary: null,
        sceneState: {
          headline: `步骤 3 · 失配位 j=${j} 的主串零回溯跳转决策`,
          formula:
            nvj === 0
              ? `S[i] ≠ P[${j}] → j=nextval[${j}]=0 → i++, j=1`
              : `S[i] ≠ P[${j}] → i 保持不变, j = nextval[${j}] = ${nvj}`,
          flow: [
            { id: "k1", label: `S[i] ≠ P[${j}]('${pat[j - 1]}')`, sub: "发生失配", tone: "alert" },
            { id: "k2", label: `查 nextval[${j}]`, sub: `得值 = ${nvj}`, tone: "accent" },
            {
              id: "k3",
              label: nvj === 0 ? "双指针推进" : "主串 i 零回溯",
              sub: nvj === 0 ? "i++, j=1" : `i 不动, j←${nvj}`,
              tone: "ok",
            },
            { id: "k4", label: "总复杂度", sub: "KMP O(n+m) vs BF O(nm)", tone: "active" },
          ],
          cells: pat.split("").map((ch, idx) => ({
            label: `[${idx + 1}]`,
            value: ch,
            sub: idx + 1 === j ? "失配点" : idx + 1 === nvj ? "新对齐点" : `nv=${nextval[idx]}`,
            tone: idx + 1 === j ? "alert" : idx + 1 === nvj ? "ok" : "normal",
          })),
          metrics: [
            { k: "主串 i 方向", v: "只增不减 (零回溯)" },
            { k: "下次模式位置", v: nvj === 0 ? "1 (伴随 i++)" : String(nvj) },
            { k: "KMP 时间复杂度", v: "O(n + m)" },
            { k: "额外空间复杂度", v: "O(m)" },
          ],
          invariant: `主串每个字符至多被推进一次 · 失配跳转绝不漏掉合法匹配`,
        },
      },
    ];
  },
});

const DS_LAB_08: InteractiveLesson = hydrateLab({
  id: "ds-lab-08",
  title: "二叉树先/中/后序与层序遍历重建",
  subject: "DS",
  family: "ds-struct",
  difficulty: "408 二叉树遍历重建必考 #7",
  examLinkLabel: "遍历序列高频 · 先/后/层序定根 + 中序分左右 / 先序+后序多解陷阱",
  knowledgeId: "ds.tree.traversal",
  prerequisites: ["递归分治", "二叉树左右子树区分"],
  learningGoal:
    "切换不同二叉树形态与遍历序列组合，亲眼看懂“为什么必须要有中序序列才能唯一切分左右子树”。",
  zeroIntro: {
    terms: ["先序 (根左右) / 中序 (左根右) / 后序 (左右根)", "层序（队列逐层）", "度为 1 结点的左右歧义"],
    prereq: "记住一句口诀：先序看头定根，后序看尾定根，中序看根切左右！",
    whyUse: "408 年年必考由两种遍历推第三种遍历，以及“先序+后序能唯一确定哪些特殊二叉树（如满/正则二叉树）”！",
  },
  summaryKid:
    "先序和后序都能告诉你“谁是树老大（根）”，但只有中序能一刀划出“哪些小弟站左边、哪些小弟站右边”！",
  summaryFormal:
    "实算二叉树的先/中/后/层序四种序列，演示基于中序分割的递归重建，并量化缺乏中序时因度为 1 结点导致的 2^n1 种二义树。",
  controls: [
    {
      id: "treePreset",
      label: "目标二叉树形态",
      kind: "select",
      options: [
        { value: "t1", label: "非对称 7 结点树 (含 2 个度 1 结点)" },
        { value: "t2", label: "满二叉树 7 结点 (0 个度 1 结点)" },
        { value: "t3", label: "左偏 6 结点树 (含 1 个度 1 结点)" },
      ],
      defaultValue: "t1",
    },
    {
      id: "pairMode",
      label: "已知遍历序列组合",
      kind: "select",
      options: [
        { value: "pre_in", label: "先序 + 中序 → 唯一重建" },
        { value: "post_in", label: "后序 + 中序 → 唯一重建" },
        { value: "level_in", label: "层序 + 中序 → 唯一重建" },
        { value: "pre_post", label: "先序 + 后序 → 检视唯一性陷阱!" },
      ],
      defaultValue: "pre_in",
    },
  ],
  buildSteps(inputs): LessonStep[] {
    const preset = String(inputs.treePreset ?? "t1");
    const pairMode = String(inputs.pairMode ?? "pre_in");

    const trees: Record<string, BinNode> = {
      t1: bnode(
        "A",
        bnode("B", bnode("D"), bnode("E", bnode("G"), null)),
        bnode("C", null, bnode("F")),
      ),
      t2: bnode("A", bnode("B", bnode("D"), bnode("E")), bnode("C", bnode("F"), bnode("G"))),
      t3: bnode("A", bnode("B", bnode("D", bnode("F"), null), bnode("E")), bnode("C")),
    };
    const root = trees[preset] ?? trees.t1;
    const pre = getPreorder(root);
    const ino = getInorder(root);
    const post = getPostorder(root);
    const level = getLevelorder(root);
    const stats = collectNodeStats(root);

    const n0 = stats.filter((s) => s.deg === 0).length;
    const n1 = stats.filter((s) => s.deg === 1).length;
    const n2 = stats.filter((s) => s.deg === 2).length;

    const rootVal = root.val;
    const rootInIdx = ino.indexOf(rootVal);
    const leftIn = ino.slice(0, rootInIdx);
    const rightIn = ino.slice(rootInIdx + 1);

    const hasInorder = pairMode !== "pre_post";
    const uniquePossibleTrees = hasInorder ? 1 : 1 << n1;
    const seq1 = pairMode === "post_in" ? post : pairMode === "level_in" ? level : pre;
    const seq1Name =
      pairMode === "post_in" ? "后序" : pairMode === "level_in" ? "层序" : "先序";
    const seq2 = hasInorder ? ino : post;
    const seq2Name = hasInorder ? "中序" : "后序";
    const rootIdxInSeq1 = pairMode === "post_in" ? seq1.length - 1 : 0;

    return [
      {
        id: "ds08-s0",
        index: 0,
        operatorCall: `btree.traversals(preset="${preset}", pair="${pairMode}")`,
        focusLabel: `由${seq1Name}锁定整树根结点 '${rootVal}'，对照${seq2Name}展开拆解`,
        focusIds: ["bt-root"],
        kidAction: `从${seq1Name}序列里一眼抓出老大「${rootVal}」：${pairMode === "post_in" ? "它躲在最末尾" : "它站在最开头"}！`,
        kidWhy: hasInorder
          ? `再拿着老大 '${rootVal}' 到中序序列 [${ino.join("")}] 里画一条竖线，左边 ${leftIn.length} 个全是左子树，右边 ${rightIn.length} 个全是右子树！`
          : `糟了！只有先序 [${pre.join("")}] 和后序 [${post.join("")}] 时，虽能看出老大是 '${rootVal}'，但如果某结点只有一个孩子，根本分不清它是左还是右！`,
        formalAction: `该树共 ${stats.length} 结点（n0=${n0}, n1=${n1}, n2=${n2}）。先序=${pre.join("")}，中序=${ino.join("")}，后序=${post.join("")}，层序=${level.join("")}。`,
        formalWhy: "先/后/层序任意一种确定“谁是子树的根”，中序确定“根的左、右子树各含哪些结点”，二者缺一不可。",
        analogyBoundary: null,
        sceneState: {
          headline: `步骤 1 · ${seq1Name} + ${seq2Name} 锁定根结点 '${rootVal}'`,
          formula: `${seq1Name}: ${seq1.join(" ")}  |  ${seq2Name}: ${seq2.join(" ")}`,
          cells: seq1.map((v, idx) => ({
            label: `${seq1Name}[${idx}]`,
            value: v,
            sub: idx === rootIdxInSeq1 ? "★整树根" : "成员",
            tone: idx === rootIdxInSeq1 ? "accent" : "normal",
          })),
          row2: seq2.map((v, idx) => ({
            label: `${seq2Name}[${idx}]`,
            value: v,
            sub:
              hasInorder && v === rootVal
                ? "★分割点"
                : hasInorder
                  ? idx < rootInIdx
                    ? "左子树"
                    : "右子树"
                  : idx === seq2.length - 1
                    ? "★整树根"
                    : "成员",
            tone:
              v === rootVal
                ? "ok"
                : hasInorder
                  ? idx < rootInIdx
                    ? "active"
                    : "muted"
                  : "normal",
          })),
          metrics: [
            { k: "整树根结点", v: rootVal },
            { k: "左子树大小", v: `${leftIn.length} (${leftIn.join("") || "空"})` },
            { k: "右子树大小", v: `${rightIn.length} (${rightIn.join("") || "空"})` },
            { k: "度分布 n0/n1/n2", v: `${n0} / ${n1} / ${n2}` },
          ],
          invariant: `叶结点数 n0(${n0}) === n2(${n2}) + 1 · 恒成立`,
        },
      },
      {
        id: "ds08-s1",
        index: 1,
        operatorCall: `btree.reconstruct(mode="${pairMode}", n1=${n1}) => count=${uniquePossibleTrees}`,
        focusLabel: hasInorder
          ? `左子树 [${leftIn.join("")}]（根 ${root.left?.val ?? "∅"}）| 右子树 [${rightIn.join("")}]（根 ${root.right?.val ?? "∅"}）→ 唯一重建！`
          : `仅先序+后序：共有 ${n1} 个度为 1 结点 ⇒ 合法二叉树共有 2^${n1} = ${uniquePossibleTrees} 棵！`,
        focusIds: ["bt-split"],
        kidAction: hasInorder
          ? `顺着中序一刀两断：左边 [${leftIn.join(",")}] 递归建出左半边，右边 [${rightIn.join(",")}] 递归建出右半边，拼出独一无二的二叉树！`
          : n1 === 0
            ? `咦！这棵满二叉树没有度为 1 的单孩结点（n1=0），所以竟然刚好有 2^0 = 1 棵唯一形态！`
            : `树里有 ${n1} 个“独生子爸爸”，每个独生子既能当左娃也能当右娃，所以一共能画出 2^${n1}=${uniquePossibleTrees} 种不同形态！`,
        kidWhy: "这就是为什么 408 强调“一般二叉树必须含中序才唯一，先序+后序只够确定祖先-后代关系”！",
        formalAction: hasInorder
          ? `由${seq1Name}与中序递归切分：左子树中序 [${leftIn.join("")}]、右子树中序 [${rightIn.join("")}]，唯一确定全部 ${stats.length} 个结点的左右指针（后序必为 ${post.join("")}）。`
          : `仅已知先序 ${pre.join("")} 与后序 ${post.join("")}：树中含 n1=${n1} 个度为 1 结点，每处单分支有左/右 2 种挂法，共对应 2^${n1}=${uniquePossibleTrees} 棵不同二叉树。`,
        formalWhy: "408 经典真题考点：若某二叉树满足“先序=后序逆序”，说明整棵树每层至多 1 个结点（无度为 2 结点），高为 n，共有 2^(n-1) 种形态！",
        analogyBoundary: {
          whereItBreaks: "先序+后序并非永远不唯一：如果额外已知该树是「正则二叉树（n1=0，如满二叉树/哈夫曼树）」，则 2^0 = 1 也能唯一重建！",
          examTruth: "一般二叉树唯一重建：必须有中序（先+中、后+中、层+中）；先+后对应的合法二叉树总数 = 2^n1。",
        },
        prompt: {
          question: hasInorder
            ? `已知${seq1Name}「${seq1.join("")}」与中序「${ino.join("")}」，根 '${rootVal}' 的左子树含几个结点，整树后序序列是？`
            : `仅已知先序「${pre.join("")}」与后序「${post.join("")}」，且该树含 n1=${n1} 个度为 1 结点，满足条件的二叉树共有多少棵？`,
          ungraded: true,
          choices: hasInorder
            ? makeChoices(
                `左子树 ${leftIn.length} 个 · 后序 ${post.join("")}`,
                `精准！中序根左侧有 ${leftIn.length} 个结点 [${leftIn.join("")}]，唯一后序为 ${post.join("")}。`,
                [
                  {
                    label: `左子树 ${rightIn.length === leftIn.length ? leftIn.length + 1 : rightIn.length} 个 · 后序 ${post.join("")}`,
                    feedback: `再数一次中序里 '${rootVal}' 左边的元素个数：${leftIn.join(" ")} 共 ${leftIn.length} 个！`,
                  },
                  {
                    label: `左子树 ${leftIn.length} 个 · 后序 ${[...pre].reverse().join("")}`,
                    feedback: `小心！先序逆序不等于后序（右子树在先序逆序里会跑前面去）！`,
                  },
                ],
                `ds08-p1-${preset}-${pairMode}`,
              )
            : makeChoices(
                `${uniquePossibleTrees} 棵（2^${n1}）`,
                `完全正确！每个度为 1 结点的单孩可左可右，总数为 2^n1 = 2^${n1} = ${uniquePossibleTrees} 棵。`,
                [
                  {
                    label: `${uniquePossibleTrees === 1 ? 2 : 1} 棵`,
                    feedback: `别猜！公式是 2^n1，这里 n1=${n1}，所以答案是 2^${n1} = ${uniquePossibleTrees}。`,
                  },
                  {
                    label: `${stats.length} 棵`,
                    feedback: `只有度为 1 的结点才会产生左右歧义，不是所有结点哦！`,
                  },
                ],
                `ds08-p2-${preset}`,
              ),
        },
        sceneState: {
          headline: `步骤 2 · 左右子树切分与唯一性判定`,
          formula: hasInorder
            ? `Root(${rootVal}) → Left[${leftIn.join("")}] (${leftIn.length}) | Right[${rightIn.join("")}] (${rightIn.length})`
            : `先序+后序唯一性：2^n1 = 2^${n1} = ${uniquePossibleTrees} 棵合法形态`,
          flow: [
            { id: "f-r", label: `根结点 ${rootVal}`, sub: `中序下标 ${rootInIdx}`, tone: "accent" },
            { id: "f-l", label: `左子树 (${leftIn.length}点)`, sub: `根=${root.left?.val ?? "∅"} · ${leftIn.join("")}`, tone: "active" },
            { id: "f-ri", label: `右子树 (${rightIn.length}点)`, sub: `根=${root.right?.val ?? "∅"} · ${rightIn.join("")}`, tone: "ok" },
            {
              id: "f-u",
              label: uniquePossibleTrees === 1 ? "唯一确定" : `多解 (${uniquePossibleTrees}棵)`,
              sub: `n1=${n1} → 2^${n1}`,
              tone: uniquePossibleTrees === 1 ? "ok" : "alert",
            },
          ],
          cells: stats.map((s) => ({
            label: `结点 ${s.val}`,
            value: `${s.left} / ${s.right}`,
            sub: `度=${s.deg}`,
            tone: s.deg === 1 && !hasInorder ? "alert" : s.val === rootVal ? "accent" : "normal",
          })),
          metrics: [
            { k: "合法形态数", v: `${uniquePossibleTrees} 棵` },
            { k: "先序序列", v: pre.join("") },
            { k: "后序序列", v: post.join("") },
            { k: "层序序列", v: level.join("") },
          ],
          invariant: `节点总数 n=${stats.length} = n0(${n0}) + n1(${n1}) + n2(${n2})`,
        },
      },
      {
        id: "ds08-s2",
        index: 2,
        operatorCall: `btree.verifyProperties(n=${stats.length})`,
        focusLabel: `四序合一校验：后序 ${post.join("")} · 层序 ${level.join("")} · 空指针 = ${stats.length + 1}`,
        focusIds: ["bt-all"],
        kidAction: `重建完成后，把先、中、后、层序全部跑一遍，每条都能严丝合缝对上，而且空着的左右手总数正好是 n+1=${stats.length + 1}！`,
        kidWhy: `每个结点有 2 只手（共 ${2 * stats.length} 只），除了树根，其余 ${stats.length - 1} 个结点每人占 1 只手，所以永远空出 ${stats.length + 1} 只空手！`,
        formalAction: `校验二叉链表性质：n=${stats.length} 个结点共 2n=${2 * stats.length} 个指针域，有效分支 n-1=${stats.length - 1}，空链域 n+1=${stats.length + 1}；叶结点 n0=${n0}=n2+1。`,
        formalWhy: "408 选择题常用 n0=n2+1 与空链域 n+1 联立方程速解二叉树结点个数问题。",
        analogyBoundary: null,
        sceneState: {
          headline: `步骤 3 · 四种遍历全检与二叉树定量恒等式`,
          formula: `n=${stats.length} · n0(${n0}) = n2(${n2}) + 1 · 空指针 = n + 1 = ${stats.length + 1}`,
          cells: [
            { label: "先序 Pre", value: pre.join(""), sub: "根→左→右", tone: "active" },
            { label: "中序 In", value: ino.join(""), sub: "左→根→右", tone: "accent" },
            { label: "后序 Post", value: post.join(""), sub: "左→右→根", tone: "ok" },
            { label: "层序 Level", value: level.join(""), sub: "队列逐层", tone: "normal" },
          ],
          metrics: [
            { k: "叶结点 n0", v: String(n0) },
            { k: "度1 / 度2", v: `${n1} / ${n2}` },
            { k: "有效边数", v: `${stats.length - 1}` },
            { k: "空指针域数", v: `${stats.length + 1} (n+1)` },
          ],
          invariant: `所有四种遍历互洽 · n0 = n2 + 1 且 空链域 = n + 1`,
        },
      },
    ];
  },
});

const DS_LAB_09: InteractiveLesson = hydrateLab({
  id: "ds-lab-09",
  title: "树/森林与二叉树孩子兄弟转换及叶结点计数",
  subject: "DS",
  family: "ds-struct",
  difficulty: "408 森林转二叉树秒杀 #8",
  examLinkLabel: "森林转换必考 · 左孩右兄映射 / 左空=森林叶数 / 右空=非叶+1 / 遍历等价",
  knowledgeId: "ds.tree.forest-binary",
  prerequisites: ["树与森林定义", "二叉链表左右指针"],
  learningGoal:
    "调节森林树棵数 k、总结点数 n 与叶结点数 L，亲手执行左孩右兄转换并验证「左空=L、右空=n-L+1」两大 408 必考公式。",
  zeroIntro: {
    terms: ["孩子兄弟表示法（左长子、右兄弟）", "森林根链（沿右指针串起 k 棵树）", "左指针空数 vs 右指针空数"],
    prereq: "口诀八个字：“左挂大娃，右拉亲弟”，各棵树的树根互当亲兄弟！",
    whyUse: "408 2011、2014、2016、2020 等多套真题直接考森林转二叉树后左/右空指针个数与叶结点对应关系！",
  },
  summaryKid:
    "森林里每棵树可能有很多孩子，转换后每人只伸出两只手：左手牵自己的大儿子，右手牵紧挨着的亲弟弟，各棵树老大也手拉手！",
  summaryFormal:
    "构造含 k 棵树、n 结点、L 叶结点的具体森林，执行孩子兄弟法转二叉树，实测验证 lchild==NULL 数=L、rchild==NULL 数=n-L+1 与遍历等价定理。",
  controls: [
    { id: "trees", label: "森林中树的棵数 k", kind: "range", min: 2, max: 3, step: 1, defaultValue: 2 },
    { id: "nodes", label: "森林总结点数 n", kind: "range", min: 6, max: 8, step: 1, defaultValue: 7 },
    { id: "leaves", label: "森林叶结点数 L", kind: "range", min: 3, max: 5, step: 1, defaultValue: 4 },
  ],
  buildSteps(inputs): LessonStep[] {
    const k = clamp(Number(inputs.trees ?? 2), 2, 3);
    const n = clamp(Number(inputs.nodes ?? 7), 6, 8);
    // Valid leaf count: at least k (if each tree has >=1 leaf) and at most n - 1 (at least 1 non-leaf)
    // With k roots, if we want exact L leaves: nonLeaf = n - L must be in [1, n - k]
    const L = clamp(Number(inputs.leaves ?? 4), k, n - 1);
    const nonLeaves = n - L;

    // Deterministically construct a genuine forest with EXACTLY k trees, n nodes, and L leaves!
    const names = Array.from({ length: n }, (_, idx) => String.fromCharCode(65 + idx));
    const children: Record<string, string[]> = {};
    for (const nm of names) children[nm] = [];

    // First k names are tree roots. Make `nonLeafRoots = Math.min(k, nonLeaves)` roots internal,
    // and if `nonLeaves > k`, chain extra internal nodes under tree 0.
    const roots = names.slice(0, k);
    const internalList: string[] = [];
    for (let idx = 0; idx < Math.min(k, nonLeaves); idx++) {
      internalList.push(roots[idx]);
    }
    let nextIdx = k;
    // Extra internal nodes chained under roots[0]
    let parentCursor = roots[0];
    while (internalList.length < nonLeaves) {
      const node = names[nextIdx++];
      children[parentCursor].push(node);
      internalList.push(node);
      parentCursor = node;
    }
    // Now assign remaining (n - nextIdx) nodes as leaves, guaranteeing every node in internalList gets >=1 child!
    const leafPool = names.slice(nextIdx);
    let lp = 0;
    for (const inter of internalList) {
      if (children[inter].length === 0 && lp < leafPool.length) {
        children[inter].push(leafPool[lp++]);
      }
    }
    while (lp < leafPool.length) {
      children[internalList[0]].push(leafPool[lp++]);
    }

    // Perform EXACT LCRS conversion to binary tree!
    const lchild: Record<string, string | null> = {};
    const rchild: Record<string, string | null> = {};
    for (const nm of names) {
      lchild[nm] = null;
      rchild[nm] = null;
    }
    // Roots chained via rchild
    for (let idx = 0; idx < roots.length - 1; idx++) {
      rchild[roots[idx]] = roots[idx + 1];
    }
    // Each parent's children: first child -> lchild, siblings -> rchild
    for (const p of names) {
      const ch = children[p];
      if (ch.length > 0) {
        lchild[p] = ch[0];
        for (let idx = 0; idx < ch.length - 1; idx++) {
          rchild[ch[idx]] = ch[idx + 1];
        }
      }
    }

    const actualForestLeaves = names.filter((nm) => children[nm].length === 0).length;
    const leftNullCount = names.filter((nm) => lchild[nm] === null).length;
    const rightNullCount = names.filter((nm) => rchild[nm] === null).length;
    const btLeafCount = names.filter((nm) => lchild[nm] === null && rchild[nm] === null).length;

    return [
      {
        id: "ds09-s0",
        index: 0,
        operatorCall: `forest.build(trees=${k}, nodes=${n}, leaves=${actualForestLeaves})`,
        focusLabel: `构造 ${k} 棵树、${n} 结点的森林（含 ${actualForestLeaves} 片叶子、${nonLeaves} 个分支结点）`,
        focusIds: ["forest-roots"],
        kidAction: `森林里有 ${k} 棵树（树根 ${roots.join("、")}），数一数没有孩子的叶子正好有 ${actualForestLeaves} 片，有孩子的爸爸结点有 ${nonLeaves} 个！`,
        kidWhy: "先看清楚森林原本的父子结构，下一步变成二叉树就能亲眼核对每个空指针从哪来！",
        formalAction: `构造具体森林 F（k=${k} 棵树，树根 ${roots.join(",")}，n=${n} 结点），森林叶结点数 L=${actualForestLeaves}，非叶结点数 n-L=${nonLeaves}。`,
        formalWhy: "森林的边数为 n - k（每增加一棵独立树，边数减少 1 条），这也是森林与单棵树的核心差异。",
        analogyBoundary: null,
        sceneState: {
          headline: `步骤 1 · 原始森林结构（k=${k} 棵树，n=${n} 结点，L=${actualForestLeaves} 叶）`,
          formula: `树根集合 = {${roots.join(", ")}} · 森林边数 = n - k = ${n - k}`,
          cells: names.map((nm) => ({
            label: roots.includes(nm) ? `根 ${nm}` : `结 ${nm}`,
            value: children[nm].length ? `子:${children[nm].join(",")}` : "叶结点",
            sub: children[nm].length ? `度=${children[nm].length}` : "无孩子",
            tone: roots.includes(nm) ? "accent" : children[nm].length === 0 ? "ok" : "active",
          })),
          metrics: [
            { k: "森林树棵数 k", v: String(k) },
            { k: "总结点数 n", v: String(n) },
            { k: "森林叶结点 L", v: String(actualForestLeaves) },
            { k: "森林非叶结点", v: String(nonLeaves) },
          ],
          invariant: `叶(${actualForestLeaves}) + 非叶(${nonLeaves}) = ${n} · 树根数 = ${k}`,
        },
      },
      {
        id: "ds09-s1",
        index: 1,
        operatorCall: `forest.toBinaryLCRS(roots=[${roots.join(",")}])`,
        focusLabel: `左孩右兄转换完成：左空指针=${leftNullCount}（=L），右空指针=${rightNullCount}（=非叶+1）！`,
        focusIds: ["lcrs-table"],
        kidAction: `执行“左挂大娃、右拉亲弟”：没有孩子的 ${actualForestLeaves} 片叶子左手全都空着（左空=${leftNullCount}），而每组兄弟里最小的弟弟加上最后一棵树根，右手都空着（右空=${rightNullCount}）！`,
        kidWhy: `注意啦：二叉树里左右都空的真叶子只有 ${btLeafCount} 个，但森林叶子有 ${actualForestLeaves} 个——因为森林叶子只要有亲弟弟，右手就会被占掉！`,
        formalAction: `转换为二叉链表后实测：lchild==NULL 结点共 ${leftNullCount} 个（恒等于森林叶数 L），rchild==NULL 结点共 ${rightNullCount} 个（恒等于森林非叶数 + 1 = ${nonLeaves}+1），总空指针 = ${leftNullCount + rightNullCount} = n+1！`,
        formalWhy: "408 必背推导：每个非叶结点有且仅有 1 个最末孩子无右兄弟，再加上第 k 棵树的根无右兄弟，故右空指针数 = 非叶结点数 + 1！",
        analogyBoundary: {
          whereItBreaks: "最容易把「森林的叶结点」误当成「转换后二叉树的叶结点」！森林叶子在二叉树里可能有右兄弟，因此右指针可以非空！",
          examTruth: "森林叶结点 ⇔ 二叉树中 lchild==NULL 的结点（共 L 个）；二叉树 rchild==NULL 个数 = 森林非叶结点数 + 1。",
        },
        prompt: {
          question: `该森林（k=${k} 棵树、n=${n} 结点、${actualForestLeaves} 片森林叶子）转为二叉树后，「左指针为空」与「右指针为空」的结点数分别是？`,
          ungraded: true,
          choices: makeChoices(
            `左空 ${leftNullCount} 个，右空 ${rightNullCount} 个`,
            `秒杀成功！左空 = 森林叶数 = ${leftNullCount}，右空 = 非叶结点数 + 1 = ${nonLeaves} + 1 = ${rightNullCount}，相加正好 n+1=${n + 1}！`,
            [
              {
                label: `左空 ${btLeafCount} 个，右空 ${n + 1 - btLeafCount} 个`,
                feedback: `混淆了二叉树叶结点（${btLeafCount}）和森林叶结点（${actualForestLeaves}）！记住左空直接等于森林叶结点数！`,
              },
              {
                label: `左空 ${leftNullCount} 个，右空 ${nonLeaves} 个`,
                feedback: `右空漏算了最后一棵树的根结点！k 棵树根连成右链，最后一根没有右兄弟，要 +1！`,
              },
            ],
            `ds09-p-${k}-${n}-${L}`,
          ),
        },
        sceneState: {
          headline: `步骤 2 · 孩子兄弟法转二叉树（实测左右空指针计数）`,
          formula: `左空 = ${leftNullCount} (=L)  |  右空 = ${rightNullCount} (=非叶+1)  |  总空 = ${leftNullCount + rightNullCount} (=n+1)`,
          cells: names.map((nm) => ({
            label: `${nm}.L`,
            value: lchild[nm] ?? "∅(叶)",
            sub: lchild[nm] ? "大孩子" : "森林叶!",
            tone: lchild[nm] === null ? "ok" : "active",
          })),
          row2: names.map((nm) => ({
            label: `${nm}.R`,
            value: rchild[nm] ?? "∅(末)",
            sub: rchild[nm] ? "右兄弟" : "无右兄",
            tone: rchild[nm] === null ? "accent" : "normal",
          })),
          metrics: [
            { k: "lchild==NULL", v: `${leftNullCount} (=森林叶L)` },
            { k: "rchild==NULL", v: `${rightNullCount} (=非叶+1)` },
            { k: "二叉树真叶数", v: `${btLeafCount} (≠L)` },
            { k: "空指针总和", v: `${leftNullCount + rightNullCount} (=n+1)` },
          ],
          invariant: `左空(${leftNullCount}) + 右空(${rightNullCount}) === n + 1 (${n + 1})`,
        },
      },
      {
        id: "ds09-s2",
        index: 2,
        operatorCall: `forest.verifyTraversalEquivalence(roots=[${roots.join(",")}])`,
        focusLabel: `树根右链长 = ${k}（拆右链即还原 ${k} 棵树）· 先序↔先序、中序↔中序`,
        focusIds: ["tr-equiv"],
        kidAction: `从二叉树头顶一路往右下摸，数到 ${k} 个结点（${roots.join("→")}），把它们之间牵着的右手剪断，瞬间还原回原来的 ${k} 棵树！`,
        kidWhy: "更神奇的是：森林的先序就是二叉树的先序，森林的中序（每棵树的后根遍历）正好就是二叉树的中序！",
        formalAction: `遍历对应铁律：树的先根=二叉树先序、树的后根=二叉树中序；森林的先序=二叉树先序、森林的中序（408/严蔚敏称中序，王道亦注各树后根）=二叉树中序。`,
        formalWhy: "408 必考还原题：给定二叉树，根结点沿右子树链共有 k 个结点，则还原出的森林必恰有 k 棵树！",
        analogyBoundary: null,
        sceneState: {
          headline: `步骤 3 · 森林↔二叉树还原与遍历等价对照`,
          formula: `根右链: ${roots.join(" → ")} → ∅ (长度 k=${k} 即还原出 ${k} 棵树)`,
          flow: [
            { id: "e1", label: "森林先序", sub: "⇔ 二叉树先序", tone: "active" },
            { id: "e2", label: "森林中序(各树后根)", sub: "⇔ 二叉树中序", tone: "ok" },
            { id: "e3", label: "树根右链长度", sub: `${roots.join("→")} (共${k}棵)`, tone: "accent" },
            { id: "e4", label: "反推森林叶数", sub: `数 lchild==∅ (${leftNullCount})`, tone: "normal" },
          ],
          metrics: [
            { k: "根右链长", v: `${k} 棵树` },
            { k: "单树转二叉树", v: "根必无右子树" },
            { k: "森林先序 ↔", v: "二叉树先序" },
            { k: "森林中序 ↔", v: "二叉树中序" },
          ],
          invariant: `一棵树转二叉树根必无右孩 · k 棵森林转二叉树根右链长必为 k`,
        },
      },
    ];
  },
});

const DS_LAB_10: InteractiveLesson = hydrateLab({
  id: "ds-lab-10",
  title: "线索二叉树中序前驱与后继查找",
  subject: "DS",
  family: "ds-struct",
  difficulty: "408 线索二叉树常考点 #9",
  examLinkLabel: "中序线索化高频 · ltag/rtag 判别 / rtag=0 寻右子树最左下 / 有效线索数 n-1",
  knowledgeId: "ds.tree.threaded",
  prerequisites: ["二叉树中序遍历", "空链域数量 n+1"],
  learningGoal:
    "选择不同二叉树形态与查询结点，亲手演练中序线索化指针表，并区分「直接走线索 (tag=1)」与「深入子树找最左下/最右下 (tag=0)」。",
  zeroIntro: {
    terms: ["ltag / rtag（0=真孩子，1=前驱/后继线索）", "有效线索数 = n-1，残余 NULL = 2", "右子树最左下结点"],
    prereq: "记住：tag=1 是“直达电梯”，一步就到；tag=0 是“真实树枝”，要拐进子树找角落！",
    whyUse: "408 几乎每年都会在二叉树选择里考查“中序线索树找结点 p 的前驱/后继”或“哪种线索树无法直接找后继（后序！）”！",
  },
  summaryKid:
    "把二叉树里闲着的 n+1 只空手利用起来，偷偷牵住中序排队时“排在前面”和“排在后面”的同学，不用栈和递归也能顺着走完全树！",
  summaryFormal:
    "对具体二叉树执行中序线索化生成 (ltag, lchild, rchild, rtag) 表，动态追踪任意结点 p 的中序前驱与后继路径，并对比先/中/后序线索树能力边界。",
  controls: [
    {
      id: "treeType",
      label: "二叉树结构",
      kind: "select",
      options: [
        { value: "t_std", label: "6 结点常规树 A(B(D,E), C(F,-))" },
        { value: "t_skew", label: "5 结点复合树 A(B(-,D), C(E,-))" },
      ],
      defaultValue: "t_std",
    },
    {
      id: "targetNode",
      label: "查询结点 p",
      kind: "select",
      options: [
        { value: "A", label: "结点 A (树根)" },
        { value: "B", label: "结点 B" },
        { value: "C", label: "结点 C" },
        { value: "D", label: "结点 D" },
        { value: "E", label: "结点 E" },
      ],
      defaultValue: "B",
    },
  ],
  buildSteps(inputs): LessonStep[] {
    const treeType = String(inputs.treeType ?? "t_std");
    const target = String(inputs.targetNode ?? "B");

    const root =
      treeType === "t_skew"
        ? bnode("A", bnode("B", null, bnode("D")), bnode("C", bnode("E"), null))
        : bnode("A", bnode("B", bnode("D"), bnode("E")), bnode("C", bnode("F"), null));

    const { inorder, table } = buildInorderThreaded(root);
    const n = inorder.length;
    const rec = table[target] ?? table[inorder[0]];
    const succRes = findInorderSuccPath(rec.val, table);
    const predRes = findInorderPredPath(rec.val, table);

    const threadCount = Object.values(table).reduce(
      (acc, r) =>
        acc + (r.ltag === 1 && r.lchild !== "NULL" ? 1 : 0) + (r.rtag === 1 && r.rchild !== "NULL" ? 1 : 0),
      0,
    );
    const nullLeftover = Object.values(table).reduce(
      (acc, r) =>
        acc + (r.ltag === 1 && r.lchild === "NULL" ? 1 : 0) + (r.rtag === 1 && r.rchild === "NULL" ? 1 : 0),
      0,
    );

    const wrongSuccDirect = rec.rtag === 0 ? rec.rchild : inorder[0];

    return [
      {
        id: "ds10-s0",
        index: 0,
        operatorCall: `threaded.inorderBuild(tree="${treeType}") => [${inorder.join(",")}]`,
        focusLabel: `中序序列 [${inorder.join(" → ")}]：空左指前驱（ltag=1），空右指后继（rtag=1）`,
        focusIds: [`th-${rec.val}`],
        kidAction: `先按中序把大家排成一列「${inorder.join(" → ")}」，谁左手空就牵住前一位，谁右手空就牵住后一位，头尾两头悬空成 NULL！`,
        kidWhy: `全树共有 n+1=${n + 1} 个空指针，其中 ${threadCount} 个变成有效线索，只有排头 ${inorder[0]} 的左指针和排尾 ${inorder[n - 1]} 的右指针仍为 NULL！`,
        formalAction: `中序序列为 ${inorder.join(" ")}。按左空置 ltag=1 指前驱、右空置 rtag=1 指后继构建线索表，非空线索共 ${threadCount} 条（n-1），残留空链域 ${nullLeftover} 个。`,
        formalWhy: "408 必考数字：不带头结点的中序线索二叉树中，有 2 个空指针（首结点左空、尾结点右空），有效线索 n-1 条。",
        analogyBoundary: null,
        sceneState: {
          headline: `步骤 1 · 中序序列与线索表生成（n=${n} 结点）`,
          formula: `中序: ${inorder.join(" → ")}  |  有效线索 = ${threadCount} (n-1) · 残余 NULL = ${nullLeftover}`,
          cells: inorder.map((v, idx) => ({
            label: `序#${idx + 1}`,
            value: v,
            sub: v === rec.val ? "★查询点 p" : idx === 0 ? "首元(L=NULL)" : idx === n - 1 ? "尾元(R=NULL)" : "中段",
            tone: v === rec.val ? "accent" : "normal",
          })),
          row2: inorder.map((v) => {
            const r = table[v];
            return {
              label: `${v} (${r.ltag}|${r.rtag})`,
              value: `${r.lchild} / ${r.rchild}`,
              sub: `L:${r.ltag ? "线" : "子"} R:${r.rtag ? "线" : "子"}`,
              tone: v === rec.val ? "active" : r.ltag === 1 && r.rtag === 1 ? "ok" : "muted",
            };
          }),
          metrics: [
            { k: "中序首元", v: `${inorder[0]} (L=NULL)` },
            { k: "中序尾元", v: `${inorder[n - 1]} (R=NULL)` },
            { k: "有效线索数", v: `${threadCount} (n-1)` },
            { k: "残余 NULL 数", v: `${nullLeftover}` },
          ],
          invariant: `有效线索(${threadCount}) + 残余NULL(${nullLeftover}) === 原空链域 n+1 (${n + 1})`,
        },
      },
      {
        id: "ds10-s1",
        index: 1,
        operatorCall: `threaded.findNeighbor(p="${rec.val}") => pred=${predRes.pred}, succ=${succRes.succ}`,
        focusLabel: `结点 ${rec.val}：rtag=${rec.rtag} ⇒ 后继为 ${succRes.succ}；ltag=${rec.ltag} ⇒ 前驱为 ${predRes.pred}`,
        focusIds: ["th-neighbor"],
        kidAction:
          rec.rtag === 1
            ? `${rec.val} 的 rtag=1，右手直接就是直达电梯，一跳到达中序后继「${succRes.succ}」！`
            : `${rec.val} 的 rtag=0，右手牵的是真右孩子 ${rec.rchild}，必须走进右子树后一路往最左下钻，钻到头才是中序后继「${succRes.succ}」！`,
        kidWhy: `对称地找前驱：看 ltag=${rec.ltag}，${rec.ltag === 1 ? `直接走左线索到达「${predRes.pred}」` : `进左子树一路往最右下钻到「${predRes.pred}」`}！`,
        formalAction: `对结点 p=${rec.val}：rtag=${rec.rtag}（${rec.rtag === 1 ? "直接返回 rchild" : "进入右子树循环沿 ltag==0 左下"}）得中序后继 ${succRes.succ}；ltag=${rec.ltag} 得中序前驱 ${predRes.pred}。`,
        formalWhy: "这是 408 线索树最高频考题：rtag=0 时后继不是 rchild 本身，而是右子树中最先被中序访问的「最左下结点」！",
        analogyBoundary: {
          whereItBreaks: "并非所有线索二叉树都能不用父指针就找全前驱和后继！先序线索树找前驱困难，后序线索树找后继困难（需三叉链表父指针）！",
          examTruth: "中序线索树：前驱、后继都好找；先序线索树：易找后继难找前驱；后序线索树：易找前驱难找后继！",
        },
        prompt: {
          question: `在当前中序线索二叉树中，结点 ${rec.val} 的 rtag=${rec.rtag}、rchild=${rec.rchild}，它的中序后继及查找规则是？`,
          ungraded: true,
          choices: makeChoices(
            `后继 ${succRes.succ}（${rec.rtag === 1 ? "rtag=1 直取 rchild 线索" : "rtag=0 取右子树最左下结点"}）`,
            `非常准确！追踪路径：${succRes.path.join(" → ")}。`,
            [
              {
                label:
                  rec.rtag === 0 && wrongSuccDirect !== succRes.succ
                    ? `后继 ${wrongSuccDirect}（直接取 rchild）`
                    : `后继 ${predRes.pred}（取 lchild）`,
                feedback:
                  rec.rtag === 0
                    ? `当 rtag=0 时，rchild 只是右孩子而非后继，必须沿右子树继续向最左下探底！`
                    : `那是前驱方向啦，找后继要看右指针 rtag/rchild！`,
              },
              {
                label: `无法仅用线索找到，必须借助栈`,
                feedback: `中序线索二叉树不需要栈，无论 rtag=0 还是 1 都能 O(1) 辅助空间直接定位后继！`,
              },
            ],
            `ds10-p-${treeType}-${rec.val}`,
          ),
        },
        sceneState: {
          headline: `步骤 2 · 结点 ${rec.val} 的中序前驱 (${predRes.pred}) 与后继 (${succRes.succ}) 追踪`,
          formula: `前驱: ${predRes.path.join(" → ")}   |   后继: ${succRes.path.join(" → ")}`,
          flow: [
            { id: "n-pr", label: `中序前驱: ${predRes.pred}`, sub: rec.ltag ? "ltag=1 线索直达" : "左子树最右下", tone: "active" },
            { id: "n-cur", label: `当前结点 ${rec.val}`, sub: `ltag=${rec.ltag}, rtag=${rec.rtag}`, tone: "accent" },
            { id: "n-su", label: `中序后继: ${succRes.succ}`, sub: rec.rtag ? "rtag=1 线索直达" : "右子树最左下", tone: "ok" },
          ],
          cells: [
            { label: `${rec.val}.ltag`, value: String(rec.ltag), sub: rec.ltag ? "指向前驱线索" : "指向左孩子", tone: rec.ltag ? "ok" : "normal" },
            { label: `${rec.val}.lchild`, value: rec.lchild, sub: `前驱=${predRes.pred}`, tone: "active" },
            { label: `${rec.val}.rtag`, value: String(rec.rtag), sub: rec.rtag ? "指向后继线索" : "指向右孩子", tone: rec.rtag ? "ok" : "normal" },
            { label: `${rec.val}.rchild`, value: rec.rchild, sub: `后继=${succRes.succ}`, tone: "accent" },
          ],
          metrics: [
            { k: "前驱定位方式", v: predRes.viaThread ? "O(1) 线索直跳" : "左子树右下探底" },
            { k: "后继定位方式", v: succRes.viaThread ? "O(1) 线索直跳" : "右子树左下探底" },
            { k: "额外栈空间", v: "O(1) 无需递归栈" },
            { k: "全树遍历耗时", v: "O(n)" },
          ],
          invariant: `在序列 [${inorder.join("")}] 中，${predRes.pred} → ${rec.val} → ${succRes.succ} 严格相邻`,
        },
      },
      {
        id: "ds10-s2",
        index: 2,
        operatorCall: `threaded.compareThreeOrders()`,
        focusLabel: `先/中/后序三种线索二叉树能力速查（必考后序找后继受阻）`,
        focusIds: ["th-cmp"],
        kidAction: `记住考试防坑顺口溜：“中序两头通，先序找前懵，后序找后懵”——后序树里如果自己是根的左孩子且根有右娃，没有爸爸指针就跳不过去！`,
        kidWhy: "因为后序遍历最后才访问爸爸，当结点 rtag=0（有真右孩）时，它的后继取决于它是爸爸的左孩还是右孩，必须回溯找爸爸！",
        formalAction: `三类线索树无父指针能力：中序（前驱✓ 后继✓）、先序（前驱✗ 后继✓）、后序（前驱✓ 后继✗）。解决后序找后继需引入三叉链表（增设 parent 域）。`,
        formalWhy: "408 2013/2018 等多次在选择题直接考查“后序线索二叉树不能在不用栈/父指针下直接找到后继”。",
        analogyBoundary: null,
        sceneState: {
          headline: `步骤 3 · 先序 / 中序 / 后序线索二叉树能力对比表`,
          formula: `不借助栈与三叉父指针时的前驱/后继可直达性`,
          cells: [
            { label: "中序线索树", value: "前✓ / 后✓", sub: "双向全通 (最常用)", tone: "ok" },
            { label: "先序线索树", value: "前✗ / 后✓", sub: "无父指针难找前驱", tone: "active" },
            { label: "后序线索树", value: "前✓ / 后✗", sub: "无父指针难找后继!", tone: "alert" },
            { label: "三叉链表", value: "前✓ / 后✓", sub: "增设 parent 破局", tone: "accent" },
          ],
          metrics: [
            { k: "线索化遍历时间", v: "O(n)" },
            { k: "非递归中序空间", v: "O(1)" },
            { k: "中序残余 NULL", v: "2 个 (首L/尾R)" },
            { k: "高频考坑", v: "后序找后继需父指针" },
          ],
          invariant: `中序线索化后中序遍历时空为 O(n) / O(1)`,
        },
      },
    ];
  },
});

const DS_LAB_11: InteractiveLesson = hydrateLab({
  id: "ds-lab-11",
  title: "二叉搜索树 BST 查找、插入与双孩删除",
  subject: "DS",
  family: "ds-struct",
  difficulty: "408 查找树基石 #10",
  examLinkLabel: "BST 必考 · 插入序决定树高与 ASL / 双孩删用后继或前驱替换 / 删后再插形态变",
  knowledgeId: "ds.tree.bst",
  prerequisites: ["二叉树中序遍历", "大小比较二分思想"],
  learningGoal:
    "切换均衡/有序退化/交错三种插入序列与查询键值，看清插入顺序如何决定树高和 ASL，并演练双孩结点的中序后继/前驱替换删除。",
  zeroIntro: {
    terms: ["左小右大（中序严格递增）", "平均查找长度 ASL", "双孩删除（后继/前驱顶替）"],
    prereq: "每走一步就像玩“猜大小”：比根小往左走，比根大往右走！",
    whyUse: "BST 构造、ASL 计算、双孩删除以及“删除再插回是否恢复原树（叶结点会，分支结点不会！）”是 408 经典常考点！",
  },
  summaryKid:
    "左边的数字永远比爸妈小，右边的永远比爸妈大；如果爸妈离开家但有两个娃，就请右屋最小的娃（或左屋最大的娃）上来当新家长！",
  summaryFormal:
    "动态构建不同插入序下的 BST，计算成功 ASL 与查找比较路径，执行中序后继/前驱双孩删除并验证删后中序仍严格有序。",
  controls: [
    {
      id: "insertOrder",
      label: "关键字插入序列",
      kind: "select",
      options: [
        { value: "bal", label: "均衡插入: 50,30,70,20,40,60,80" },
        { value: "mixed", label: "交错插入: 50,25,75,15,40,35,60" },
        { value: "skew", label: "有序退化: 20,30,40,50,60,70" },
      ],
      defaultValue: "bal",
    },
    { id: "queryKey", label: "查找关键字 key", kind: "range", min: 20, max: 80, step: 10, defaultValue: 40 },
    {
      id: "deleteStrategy",
      label: "双孩删除替换策略",
      kind: "select",
      options: [
        { value: "succ", label: "用中序后继（右子树最小）替换" },
        { value: "pred", label: "用中序前驱（左子树最大）替换" },
      ],
      defaultValue: "succ",
    },
  ],
  buildSteps(inputs): LessonStep[] {
    const orderId = String(inputs.insertOrder ?? "bal");
    const queryKey = Number(inputs.queryKey ?? 40);
    const strat = String(inputs.deleteStrategy ?? "succ") === "pred" ? "pred" : "succ";

    const seqMap: Record<string, number[]> = {
      bal: [50, 30, 70, 20, 40, 60, 80],
      mixed: [50, 25, 75, 15, 40, 35, 60],
      skew: [20, 30, 40, 50, 60, 70],
    };
    const seq = seqMap[orderId] ?? seqMap.bal;

    let root: BstNode | null = null;
    for (const k of seq) root = bstInsert(root, k);

    const depthList = bstDepths(root);
    const maxH = Math.max(...depthList.map((d) => d.depth));
    const sumDepth = depthList.reduce((acc, d) => acc + d.depth, 0);
    const aslSucc = (sumDepth / depthList.length).toFixed(2);

    const srch = bstSearch(root, queryKey);
    const deleteTarget = orderId === "skew" ? 40 : 50;
    const beforeIn = bstInorder(root);
    const delRes = bstDeleteNode(root, deleteTarget, strat);
    const afterIn = bstInorder(delRes.root);

    return [
      {
        id: "ds11-s0",
        index: 0,
        operatorCall: `bst.build([${seq.join(",")}]) => h=${maxH}, ASL=${aslSucc}`,
        focusLabel: `按序插入 ${seq.length} 键：树高 h=${maxH}，成功 ASL = ${sumDepth}/${seq.length} = ${aslSucc}`,
        focusIds: ["bst-shape"],
        kidAction:
          orderId === "skew"
            ? `糟糕！按从小到大 ${seq.join("→")} 插入，每个新数都只能挂在右边，整棵树塌成了一根高 ${maxH} 层的瘦竹竿！`
            : `把中间值 50 先请上树顶，其余数字左右分流，建出高仅 ${maxH} 层的清爽搜索树，平均只需比 ${aslSucc} 次！`,
        kidWhy: "同一批数字，中序遍历结果永远一样（都是从小到大），但插入顺序直接决定了树是胖还是瘦！",
        formalAction: `依次插入 [${seq.join(", ")}] 构造 BST：中序必为 [${beforeIn.join(", ")}]，树高 h=${maxH}，成功平均查找长度 ASL_succ = Σ(层数)/n = ${sumDepth}/${seq.length} = ${aslSucc}。`,
        formalWhy: "BST 查找效率取决于树高：均衡时 O(log n)，有序插入退化为单支树 O(n)——这正是引入 AVL 与红黑树的直接动机！",
        analogyBoundary: null,
        sceneState: {
          headline: `步骤 1 · BST 构造结果（树高 h=${maxH}，ASL_succ=${aslSucc}）`,
          formula: `插入序: [${seq.join(",")}]  ⇒  中序: [${beforeIn.join(" < ")}]`,
          cells: depthList.map((d) => ({
            label: `层 ${d.depth}`,
            value: String(d.key),
            sub: d.depth === 1 ? "★根" : `比较${d.depth}次`,
            tone: d.depth === 1 ? "accent" : d.depth >= 5 ? "alert" : "active",
          })),
          metrics: [
            { k: "结点数 n", v: String(seq.length) },
            { k: "树高 h", v: `${maxH} 层` },
            { k: "成功 ASL", v: `${sumDepth}/${seq.length} = ${aslSucc}` },
            { k: "形态诊断", v: orderId === "skew" ? "退化单支 O(n)!" : "良好平衡" },
          ],
          invariant: `中序遍历 [${beforeIn.join(",")}] 严格递增 · BST 性质成立`,
        },
      },
      {
        id: "ds11-s1",
        index: 1,
        operatorCall: `bst.search(key=${queryKey}) => ${srch.found ? "HIT" : "MISS"} (${srch.path.length} comps)`,
        focusLabel: `比较路径 ${srch.path.join(" → ")}（共 ${srch.path.length} 次）· 结果：${srch.found ? "查找命中！" : "落空失败，新插入必落此处成叶子"}`,
        focusIds: ["bst-path"],
        kidAction: `从树根 ${srch.path[0]} 出发找 ${queryKey}：一路比较 ${srch.path.join(" → ")}，共比了 ${srch.path.length} 次，${srch.found ? "稳稳抓到啦！" : "走到空分支没找到，如果要插入它就当新叶子挂在这儿！"}`,
        kidWhy: "BST 插入一个新数时，从来不会动上面老结点的位置，一定是顺着查找失败路径一直挂成新叶子！",
        formalAction: `查找 key=${queryKey} 经过路径 [${srch.path.join(" → ")}]，比较次数 = ${srch.path.length}，结果 = ${srch.found ? "成功命中" : "查找失败（新插入必成为末端叶结点）"}。`,
        formalWhy: "408 必考判断：合法的 BST 查找路径不能出现“往左走后又遇到比之前祖先更大的值”——即每步分支必须严格缩小上下界区间！",
        analogyBoundary: {
          whereItBreaks: "从 BST 中删除一个结点再立刻重新插入，树形未必恢复原样！只有删除「叶结点」再插回才一定恢复原树；删除「分支结点」再插回会落成新叶子，树形发生永久改变！",
          examTruth: "删叶再插：形态必不变；删非叶再插：形态必改变（除非原树本已退化等极特殊情形）！",
        },
        prompt: {
          question: `在当前 BST（插入序 [${seq.join(",")}]）中查找关键字 ${queryKey}，需要比较几次，是否命中？`,
          ungraded: true,
          choices: makeChoices(
            `${srch.path.length} 次 · ${srch.found ? "命中" : "失败 (不在树中)"}`,
            `完全正确！路径为 ${srch.path.join(" → ")}，共比较 ${srch.path.length} 次。`,
            [
              {
                label: `${srch.path.length + 1} 次 · ${srch.found ? "命中" : "失败 (不在树中)"}`,
                feedback: `多算了一次！从根 ${srch.path[0]} 到 ${srch.path[srch.path.length - 1]} 刚好比较 ${srch.path.length} 次。`,
              },
              {
                label: `${srch.path.length} 次 · ${srch.found ? "失败 (不在树中)" : "命中"}`,
                feedback: `${queryKey} ${srch.found ? "确实在" : "并不在"}集合 [${beforeIn.join(",")}] 里哦！`,
              },
            ],
            `ds11-p-${orderId}-${queryKey}`,
          ),
        },
        sceneState: {
          headline: `步骤 2 · 关键字 ${queryKey} 查找路径（${srch.found ? "命中" : "未命中"}）`,
          formula: `比较序列: ${srch.path.join(" → ")}${srch.found ? " ✓" : " → NULL"} (共 ${srch.path.length} 次)`,
          flow: srch.path.slice(0, 5).map((k, idx) => ({
            id: `sp-${idx}`,
            label: `比 ${k}`,
            sub:
              k === queryKey
                ? "相等命中!"
                : queryKey < k
                  ? `${queryKey}<${k} 往左`
                  : `${queryKey}>${k} 往右`,
            tone: k === queryKey ? "ok" : idx === srch.path.length - 1 && !srch.found ? "alert" : "active",
          })),
          metrics: [
            { k: "目标关键字", v: String(queryKey) },
            { k: "比较次数", v: `${srch.path.length} 次` },
            { k: "查找结果", v: srch.found ? "成功 HIT" : "失败 MISS" },
            { k: "若插入位置", v: srch.found ? "已存在不插" : "成为新叶结点" },
          ],
          invariant: `查找路径每步严格满足 BST 区间上下界约束`,
        },
      },
      {
        id: "ds11-s2",
        index: 2,
        operatorCall: `bst.delete(key=${deleteTarget}, strategy="${strat}") => replacedBy=${delRes.replacedBy}`,
        focusLabel: `删除 ${deleteTarget}（${delRes.childCount} 个孩子）→ 由 ${delRes.replacedBy} 顶替，中序保持严格有序！`,
        focusIds: ["bst-del"],
        kidAction:
          delRes.childCount === 2
            ? `${deleteTarget} 有两个孩子，不能直接拔走！我们按「${strat === "succ" ? "中序后继（右屋最小）" : "中序前驱（左屋最大）"}」把 ${delRes.replacedBy} 请上空位顶替，再删掉它原来那个最多只有 1 个娃的老位置！`
            : `${deleteTarget} 在退化树里只有 1 个孩子 ${delRes.replacedBy}，直接让它子承父业顶上去就行！`,
        kidWhy: `中序前驱或后继紧挨着 ${deleteTarget}，换上去后保证比左边全大、比右边全小，绝不破坏搜索树规矩！`,
        formalAction: `删除结点 ${deleteTarget}（度=${delRes.childCount}）：${delRes.childCount === 2 ? `采用${strat === "succ" ? "中序后继" : "中序前驱"} ${delRes.replacedBy} 覆盖其值，将双孩删除转化为叶/单孩删除` : `单孩结点直接由其唯一子结点 ${delRes.replacedBy} 替代`}。删后中序 = [${afterIn.join(", ")}]。`,
        formalWhy: "双孩删除的精髓在于归约：中序后继必无左孩、中序前驱必无右孩，因此删原位置必定落入“0 孩或 1 孩”简单情形！",
        analogyBoundary: null,
        sceneState: {
          headline: `步骤 3 · 删除结点 ${deleteTarget}（度=${delRes.childCount}）→ ${delRes.replacedBy} 顶替`,
          formula: `删前中序: [${beforeIn.join(",")}]  ⇒  删后中序: [${afterIn.join(",")}]`,
          cells: beforeIn.map((v) => ({
            label: "删前",
            value: String(v),
            sub: v === deleteTarget ? "×待删" : v === delRes.replacedBy ? "★顶替者" : "保留",
            tone: v === deleteTarget ? "alert" : v === delRes.replacedBy ? "accent" : "muted",
          })),
          row2: afterIn.map((v) => ({
            label: "删后",
            value: String(v),
            sub: v === delRes.replacedBy ? "已上位" : "有序",
            tone: v === delRes.replacedBy ? "ok" : "active",
          })),
          metrics: [
            { k: "被删结点", v: `${deleteTarget} (度=${delRes.childCount})` },
            { k: "顶替关键字", v: String(delRes.replacedBy) },
            { k: "替换策略", v: strat === "succ" ? "中序后继" : "中序前驱" },
            { k: "删后有序校验", v: "严格递增 ✓" },
          ],
          invariant: `删后中序 [${afterIn.join(",")}] 严格有序 · BST 性质完好`,
        },
      },
    ];
  },
});

const DS_LAB_12: InteractiveLesson = hydrateLab({
  id: "ds-lab-12",
  title: "红黑树插入染色与左/右旋转修复（408新大纲高频）",
  subject: "DS",
  family: "ds-struct",
  difficulty: "408 新大纲超高频 #11",
  examLinkLabel: "红黑树必考 · 左根右/根叶黑/不红红/黑路同 / 叔红变色 vs 叔黑旋染 / 黑高边界",
  knowledgeId: "ds.tree.rbtree",
  prerequisites: ["二叉搜索树 BST", "左右单旋基础"],
  learningGoal:
    "切换四种红黑树插入冲突场景并调节黑高 bh，掌握「新插必染红、冲突看叔叔」的修复全流程，以及 bh 与高度/结点数上下界公式。",
  zeroIntro: {
    terms: ["红黑树四口诀：左根右·根叶黑·不红红·黑路同", "黑高 bh", "叔红变色上溢 vs 叔黑旋转换色"],
    prereq: "只记两件事：新结点默认涂红；撞出“红爸红娃”时，先瞄一眼亲叔叔是什么颜色！",
    whyUse: "自 2022 纳入 408 新大纲后连年大热（插入旋转次数、黑高 bh 结点下界 2^bh-1、与 AVL 性能对比）！",
  },
  summaryKid:
    "新来的红娃娃如果站到红爸爸下面会违规！如果叔叔也是红的，就让爸叔变黑、爷爷变红；如果叔叔是黑的，就转动子树并把新老大染黑！",
  summaryFormal:
    "演练红黑树插入违背“不红红”的四类标准修复（叔红变色上溯、叔黑 LL/RR 单旋、叔黑 LR 双旋），并由黑高 bh 量化最小结点数 2^bh-1 与最大树高 2bh。",
  controls: [
    {
      id: "casePreset",
      label: "插入双红冲突场景",
      kind: "select",
      options: [
        { value: "uncle_red", label: "Case 1: 叔红 (U=红) → 变色上溯" },
        { value: "ll_black", label: "Case 2: 叔黑 + LL型 → 右旋+父爷换色" },
        { value: "lr_black", label: "Case 3: 叔黑 + LR型 → 左旋右旋+儿爷换色" },
        { value: "rr_black", label: "Case 4: 叔黑 + RR型 → 左旋+父爷换色" },
      ],
      defaultValue: "lr_black",
    },
    { id: "bh", label: "目标黑高 bh", kind: "range", min: 2, max: 4, step: 1, defaultValue: 3 },
  ],
  buildSteps(inputs): LessonStep[] {
    const c = String(inputs.casePreset ?? "lr_black");
    const bh = clamp(Number(inputs.bh ?? 3), 2, 4);

    type RbCase = {
      name: string;
      beforeNodes: Array<{ role: string; key: number; color: "R" | "B" }>;
      afterNodes: Array<{ role: string; key: number; color: "R" | "B" }>;
      rotations: number;
      actionTitle: string;
      newTopKey: number;
      newTopColor: "R" | "B";
      stepsFlow: Array<{ id: string; label: string; sub: string; tone: "alert" | "active" | "accent" | "ok" }>;
      kidDetail: string;
      formalDetail: string;
    };

    const cases: Record<string, RbCase> = {
      uncle_red: {
        name: "叔结点为红（不旋转，仅变色并把爷视为新插入结点继续上检）",
        beforeNodes: [
          { role: "爷 G", key: 50, color: "B" },
          { role: "父 P", key: 30, color: "R" },
          { role: "叔 U", key: 70, color: "R" },
          { role: "新插 Z", key: 20, color: "R" },
        ],
        afterNodes: [
          { role: "爷 G(变新Z)", key: 50, color: "R" },
          { role: "父 P", key: 30, color: "B" },
          { role: "叔 U", key: 70, color: "B" },
          { role: "原 Z", key: 20, color: "R" },
        ],
        rotations: 0,
        actionTitle: "0 次旋转 · 父叔染黑 + 爷染红（若爷为整树根则强制染黑，树黑高 +1）",
        newTopKey: 50,
        newTopColor: "R",
        stepsFlow: [
          { id: "rb1", label: "新插 Z=20(红)", sub: "与红父 P=30 撞双红", tone: "alert" },
          { id: "rb2", label: "查叔 U=70", sub: "U 为红色!", tone: "accent" },
          { id: "rb3", label: "叔父爷换色", sub: "P,U→黑 · G→红", tone: "active" },
          { id: "rb4", label: "G 向上递推", sub: "若 G 为根则变黑", tone: "ok" },
        ],
        kidDetail: "看到红叔叔不用大动干戈转树！只要让爸爸(30)和叔叔(70)一起穿黑衣，爷爷(50)换红衣，再检查爷爷和太爷爷会不会撞红就行（如果爷爷是总根就直接涂黑）！",
        formalDetail: "叔红情形（0 次旋转）：P(30)、U(70) 染黑，G(50) 染红，各路径黑结点数维持不变；随后以 G 作为新关注结点继续向上修复，若 G 为根则染黑并使整树黑高 +1。",
      },
      ll_black: {
        name: "叔结点为黑（含空叶 NIL）+ LL 型 → 右单旋 + 父爷换色",
        beforeNodes: [
          { role: "爷 G", key: 50, color: "B" },
          { role: "父 P (G左)", key: 30, color: "R" },
          { role: "叔 U (NIL)", key: 0, color: "B" },
          { role: "新插 Z (P左)", key: 20, color: "R" },
        ],
        afterNodes: [
          { role: "新子树根 P", key: 30, color: "B" },
          { role: "左子 Z", key: 20, color: "R" },
          { role: "右子 G", key: 50, color: "R" },
          { role: "原叔 U(NIL)", key: 0, color: "B" },
        ],
        rotations: 1,
        actionTitle: "1 次右单旋 · P(30) 升为黑根，Z(20) 与 G(50) 分居红左右孩，局部彻底终结！",
        newTopKey: 30,
        newTopColor: "B",
        stepsFlow: [
          { id: "rb1", label: "Z=20 插在 P 左", sub: "构成 LL 双红", tone: "alert" },
          { id: "rb2", label: "查叔 U=NIL", sub: "叶结点视为黑色!", tone: "accent" },
          { id: "rb3", label: "对 G(50) 右单旋", sub: "P(30) 顶上原 G 位", tone: "active" },
          { id: "rb4", label: "P/G 换色终结", sub: "P→黑, G→红 · 完毕", tone: "ok" },
        ],
        kidDetail: "叔叔是黑色的（空叶子也算黑！），左边歪成一条直线（LL）：抓着爸爸 30 往右一拧变成黑老大，原来的爷爷 50 染红挂到右边，一次搞定不再往上闹！",
        formalDetail: "叔黑 LL 型（1 次右旋）：以 G(50) 为支点右旋使 P(30) 上位，原父 P 染黑、原爷 G 染红。因新子树顶为黑色且黑高不变，修复一步终结，绝不向上传播！",
      },
      lr_black: {
        name: "叔结点为黑 + LR 型 → 先左旋 P 再右旋 G，儿爷换色（Z 上位变黑）",
        beforeNodes: [
          { role: "爷 G", key: 50, color: "B" },
          { role: "父 P (G左)", key: 30, color: "R" },
          { role: "叔 U (NIL)", key: 0, color: "B" },
          { role: "新插 Z (P右)", key: 40, color: "R" },
        ],
        afterNodes: [
          { role: "新子树根 Z", key: 40, color: "B" },
          { role: "左子 P", key: 30, color: "R" },
          { role: "右子 G", key: 50, color: "R" },
          { role: "原叔 U(NIL)", key: 0, color: "B" },
        ],
        rotations: 2,
        actionTitle: "2 次旋转（先左旋 P 后右旋 G）· 新插 Z(40) 升为黑根，P(30) 与 G(50) 居左右红孩！",
        newTopKey: 40,
        newTopColor: "B",
        stepsFlow: [
          { id: "rb1", label: "Z=40 插在 P 右", sub: "构成折线 LR 双红", tone: "alert" },
          { id: "rb2", label: "左旋 P(30)", sub: "掰直成 LL 型", tone: "accent" },
          { id: "rb3", label: "右旋 G(50)", sub: "Z(40) 升为子树顶", tone: "active" },
          { id: "rb4", label: "Z/G 换色终结", sub: "Z→黑, G→红 · 完毕", tone: "ok" },
        ],
        kidDetail: "Z=40 拐弯插在左爸爸的右边（LR 折线）且叔叔是黑的：先左旋把折线掰直，再右旋把夹在中间的 40 拧到最顶当黑老大，30 和 50 穿红衣站两边！",
        formalDetail: "叔黑 LR 型（2 次旋转）：先对 P(30) 左旋转化为 LL，再对 G(50) 右旋使 Z(40) 上位，Z 染黑、G 染红（口诀：儿爷换色）。修复至多 2 次旋转即告终结！",
      },
      rr_black: {
        name: "叔结点为黑 + RR 型 → 左单旋 + 父爷换色",
        beforeNodes: [
          { role: "爷 G", key: 50, color: "B" },
          { role: "叔 U (NIL)", key: 0, color: "B" },
          { role: "父 P (G右)", key: 70, color: "R" },
          { role: "新插 Z (P右)", key: 80, color: "R" },
        ],
        afterNodes: [
          { role: "新子树根 P", key: 70, color: "B" },
          { role: "左子 G", key: 50, color: "R" },
          { role: "右子 Z", key: 80, color: "R" },
          { role: "原叔 U(NIL)", key: 0, color: "B" },
        ],
        rotations: 1,
        actionTitle: "1 次左单旋 · P(70) 升为黑根，G(50) 与 Z(80) 分居红左右孩，局部彻底终结！",
        newTopKey: 70,
        newTopColor: "B",
        stepsFlow: [
          { id: "rb1", label: "Z=80 插在 P 右", sub: "构成 RR 双红", tone: "alert" },
          { id: "rb2", label: "查叔 U=NIL", sub: "黑色空叶", tone: "accent" },
          { id: "rb3", label: "对 G(50) 左单旋", sub: "P(70) 升顶", tone: "active" },
          { id: "rb4", label: "P/G 换色终结", sub: "P→黑, G→红 · 完毕", tone: "ok" },
        ],
        kidDetail: "和 LL 完全镜像对称！右边拉成直线（RR）且叔叔是黑的：抓住 70 往左一拧当黑老大，50 和 80 变红站左右，瞬间恢复黑路同！",
        formalDetail: "叔黑 RR 型（1 次左旋）：对 G(50) 左旋，P(70) 染黑替代原 G 位置，G(50) 染红降为 P 左孩。红黑树插入调整全过程旋转次数严格 ≤ 2 次！",
      },
    };

    const cur = cases[c] ?? cases.lr_black;
    const minInternalNodes = (1 << bh) - 1;
    const maxHeight = 2 * bh;

    return [
      {
        id: "ds12-s0",
        index: 0,
        operatorCall: `rbtree.insertRed(case="${c}") // 违背"不红红"`,
        focusLabel: `${cur.name} · 检测到父子双红冲突`,
        focusIds: ["rb-conflict"],
        kidAction: `新结点默认穿红衣服进场，结果撞上穿红衣服的爸爸，触犯了红黑树第 3 条禁令「不红红」！现在立刻看叔叔的颜色决定怎么修！`,
        kidWhy: "为什么新结点一定要默认染红？因为如果默认染黑，这条路的黑结点就立刻多出 1 个，会直接打破「黑路同」！",
        formalAction: `红黑树四大性质：①左根右（BST）；②根叶黑（NIL 为黑）；③不红红；④黑路同。当前场景「${cur.name}」触发性质③冲突。`,
        formalWhy: "408 必背铁律：红黑树插入至多只需 2 次旋转（优于频繁旋转维护严格平衡的 AVL 删除），但变色可能沿根方向上溯 O(log n) 层。",
        analogyBoundary: null,
        sceneState: {
          headline: `步骤 1 · 新插红结点触发「不红红」冲突诊断`,
          formula: `冲突核验：Z(红) 与 P(红) 相邻 · 视叔叔 U(${cur.beforeNodes.find((n) => n.role.includes("叔"))?.color === "R" ? "红" : "黑"})分流修复`,
          cells: cur.beforeNodes.map((nd) => ({
            label: nd.role,
            value: nd.key === 0 ? "NIL" : String(nd.key),
            sub: nd.color === "R" ? "● 红色 RED" : "■ 黑色 BLACK",
            tone: nd.color === "R" ? "alert" : "normal",
          })),
          metrics: [
            { k: "违背性质", v: "③ 不红红 (P红+Z红)" },
            { k: "叔叔颜色", v: c === "uncle_red" ? "红色 RED" : "黑色 BLACK" },
            { k: "所需旋转次数", v: `${cur.rotations} 次` },
            { k: "是否继续上溯", v: c === "uncle_red" ? "是 (G变新关注点)" : "否 (一步终结)" },
          ],
          invariant: `未修复前：BST 有序成立，但存在连续红边 (P→Z)`,
        },
      },
      {
        id: "ds12-s1",
        index: 1,
        operatorCall: `rbtree.fixup(case="${c}") => rotations=${cur.rotations}, top=${cur.newTopKey}(${cur.newTopColor})`,
        focusLabel: cur.actionTitle,
        focusIds: ["rb-fix"],
        kidAction: cur.kidDetail,
        kidWhy: "修完以后再数一遍每一条从子树顶到底部黑叶子的路径，经过的黑结点数量竟然一模一样！",
        formalAction: cur.formalDetail,
        formalWhy: "区分记忆：叔红只变色不旋转但可能上溯；叔黑必旋转（LL/RR 1次，LR/RL 2次）且新子树顶变黑后立刻终止修复！",
        analogyBoundary: {
          whereItBreaks: "红黑树并不是严格高度平衡树（左右子树高度差可以大于 1），它只保证「最长路径 ≤ 2 × 最短路径」（即任意结点左右子树高差不超过 2 倍）！",
          examTruth: "AVL 适用查多改少（严格 |BF|≤1）；红黑树适用频繁插删（插入≤2旋、删除≤3旋，C++ std::map/Linux CFS 采用）。",
        },
        prompt: {
          question: `针对当前场景（${cur.name.split("→")[0].trim()}），修复需要几次旋转，修复后该局部子树顶点是谁、什么颜色？`,
          ungraded: true,
          choices: makeChoices(
            `${cur.rotations} 次旋转 · 子树顶 ${cur.newTopKey} (${cur.newTopColor === "B" ? "黑" : "红，若为整树根则染黑"})`,
            `非常精准！${cur.actionTitle}`,
            [
              {
                label: `${cur.rotations === 0 ? 1 : 0} 次旋转 · 子树顶 50 (黑)`,
                feedback: `注意看叔叔颜色：叔红 0 旋仅变色，叔黑才需要单旋（LL/RR）或双旋（LR/RL）！`,
              },
              {
                label: `${cur.rotations === 2 ? 1 : 2} 次旋转 · 子树顶 ${cur.newTopKey} (红)`,
                feedback: `核对旋转次数与最终颜色：叔黑修复后新子树顶一定是黑色（这样才不会向上继续撞红）！`,
              },
            ],
            `ds12-p-${c}`,
          ),
        },
        sceneState: {
          headline: `步骤 2 · 红黑树修复执行（旋转 ${cur.rotations} 次）`,
          formula: cur.actionTitle,
          flow: cur.stepsFlow,
          cells: cur.afterNodes.map((nd) => ({
            label: nd.role,
            value: nd.key === 0 ? "NIL" : String(nd.key),
            sub: nd.color === "R" ? "● 红色 RED" : "■ 黑色 BLACK",
            tone: nd.color === "R" ? "alert" : "ok",
          })),
          metrics: [
            { k: "本次旋转次数", v: `${cur.rotations} 次` },
            { k: "修复后子树顶", v: `${cur.newTopKey} (${cur.newTopColor})` },
            { k: "插入旋转上界", v: "严格 ≤ 2 次" },
            { k: "黑路同校验", v: "各支路黑高一致 ✓" },
          ],
          invariant: `局部消除双红冲突 · 中序有序与各路黑高严格守恒`,
        },
      },
      {
        id: "ds12-s2",
        index: 2,
        operatorCall: `rbtree.bounds(bh=${bh}) => minN=${minInternalNodes}, maxH=${maxHeight}`,
        focusLabel: `黑高 bh=${bh} 时：内部结点数 ≥ 2^${bh}-1 = ${minInternalNodes}，最大树高 ≤ 2×${bh} = ${maxHeight}`,
        focusIds: ["rb-bounds"],
        kidAction: `如果一棵红黑树从头到底每条路都必须踩过 ${bh} 块黑砖（黑高=${bh}），最省砖的盖法是全涂黑盖成满二叉树，至少需要 ${minInternalNodes} 块砖；最拉长的盖法是黑红交替，最多高 ${maxHeight} 层！`,
        kidWhy: `正因为每踩 1 个红结点后面必紧跟 1 个黑结点，树高永远不会超过黑高的 2 倍，也就是 h ≤ 2 log₂(n+1)！`,
        formalAction: `黑高 bh=${bh}（从根不含根到任一外部叶 NIL 路径上的黑结点数）：内部结点数 n ≥ 2^bh - 1 = ${minInternalNodes}；若根为黑且含红黑交替最大高 h ≤ 2·bh = ${maxHeight}（或 2·bh - 1 视是否计根黑高）。一般化：n 结点红黑树高 h ≤ 2·log₂(n+1)。`,
        formalWhy: "408 高频计算题：已知红黑树黑高 bh 求最少内部结点数（2^bh - 1，全黑满二叉树），或已知 n 求最大树高！",
        analogyBoundary: null,
        sceneState: {
          headline: `步骤 3 · 黑高 bh=${bh} 的结点数下界与树高上界`,
          formula: `n ≥ 2^bh - 1 = 2^${bh} - 1 = ${minInternalNodes}  |  h ≤ 2·bh = ${maxHeight} ≤ 2·log₂(n+1)`,
          cells: [
            { label: "给定黑高 bh", value: String(bh), sub: "每路黑结点数", tone: "accent" },
            { label: "最少内部结点", value: String(minInternalNodes), sub: `全黑满树 2^${bh}-1`, tone: "ok" },
            { label: "红黑交替最大高", value: `≤ ${maxHeight}`, sub: `2 × bh`, tone: "active" },
            { label: "插入/删除旋上界", value: "≤2 / ≤3", sub: "均 O(log n)", tone: "normal" },
          ],
          metrics: [
            { k: "黑高 bh", v: String(bh) },
            { k: "内部结点下界", v: `${minInternalNodes} 个` },
            { k: "最短/最长路径比", v: "至多 1 : 2" },
            { k: "查找时间复杂度", v: "O(log n)" },
          ],
          invariant: `2^bh - 1 ≤ n 且 h ≤ 2·log₂(n+1) · 查找/插/删全 O(log n)`,
        },
      },
    ];
  },
});

const DS_LAB_13: InteractiveLesson = hydrateLab({
  id: "ds-lab-13",
  title: "B 树关键字插入分裂与 B+ 树顺序范围查找",
  subject: "DS",
  family: "ds-struct",
  difficulty: "408 磁盘索引高频大户 #12",
  examLinkLabel: "B/B+树必考 · ⌈m/2⌉上溢分裂 / 结点关键字上下界 / B+树叶链表范围扫描",
  knowledgeId: "ds.search.btree",
  prerequisites: ["多路平衡搜索树", "磁盘块 I/O 概念"],
  learningGoal:
    "调节 B 树阶数 m、新插入键值与 B+ 树范围区间，亲眼看懂上溢时为何精确把第 ⌈m/2⌉ 个关键字提拔给父结点，并体验 B+ 树顺序范围查询优势。",
  zeroIntro: {
    terms: ["m 阶 B 树（每结点最多 m-1 键、最少 ⌈m/2⌉-1 键）", "上溢分裂（提拔 ⌈m/2⌉ 号键）", "B+ 树叶结点顺序链表"],
    prereq: "把每个 B 树结点想成一个装着很多钥匙的大抽屉，抽屉塞爆（达到 m 把钥匙）就从正中间劈成两个抽屉，把中间那把钥匙交到楼上！",
    whyUse: "408 几乎每年必考 m 阶 B 树关键字数范围、高度上下界、插入分裂后的根键，以及 B 树 vs B+ 树区别！",
  },
  summaryKid:
    "为了少跑几趟慢吞吞的硬盘，一个大格子里多塞几个数（B 树），塞爆就从中间劈开往上送；B+ 树更贴心，把所有数据都放最底层并串成链，查一段区间顺着链表一撸到底！",
  summaryFormal:
    "校验 m 阶 B 树非根结点关键字数 ∈ [⌈m/2⌉-1, m-1]，模拟插入上溢按第 ⌈m/2⌉ 位精准分裂，并对比 B+ 树叶链表执行范围查找 [low, low+30] 的磁盘 I/O。",
  controls: [
    {
      id: "m",
      label: "B 树阶数 m",
      kind: "select",
      options: [
        { value: 3, label: "3 阶 B 树 (最多 2 键)" },
        { value: 4, label: "4 阶 B 树 (最多 3 键)" },
        { value: 5, label: "5 阶 B 树 (最多 4 键)" },
      ],
      defaultValue: 3,
    },
    { id: "insertKey", label: "插入新关键字 key", kind: "range", min: 15, max: 85, step: 10, defaultValue: 55 },
    { id: "rangeLow", label: "B+ 树范围下界 low", kind: "range", min: 20, max: 50, step: 10, defaultValue: 30 },
  ],
  buildSteps(inputs): LessonStep[] {
    const m = clamp(Number(inputs.m ?? 3), 3, 5);
    const insKey = Number(inputs.insertKey ?? 55);
    const rangeLow = Number(inputs.rangeLow ?? 30);
    const rangeHigh = rangeLow + 30;

    const maxKeys = m - 1;
    const minKeys = Math.ceil(m / 2) - 1;
    const minChildren = Math.ceil(m / 2);

    // Base full node of (m - 1) sorted keys
    const baseKeys =
      m === 3 ? [30, 60] : m === 4 ? [20, 50, 80] : [20, 40, 60, 80];
    const overflowKeys = [...baseKeys, insKey].sort((a, b) => a - b);
    const midPos1Based = Math.ceil(m / 2); // 1-based position of promoted key
    const midIdx = midPos1Based - 1; // 0-based index
    const promoted = overflowKeys[midIdx];
    const leftKeys = overflowKeys.slice(0, midIdx);
    const rightKeys = overflowKeys.slice(midIdx + 1);

    // B+ tree sorted leaf blocks linked sequentially
    const bplusLeaves = [
      { id: "L1", keys: [10, 20, 25] },
      { id: "L2", keys: [30, 35, 45] },
      { id: "L3", keys: [50, 60, 70] },
      { id: "L4", keys: [75, 80, 90] },
    ];
    const touchedLeaves = bplusLeaves.filter((blk) =>
      blk.keys.some((k) => k >= rangeLow && k <= rangeHigh),
    );
    const matchedKeys = bplusLeaves.flatMap((blk) =>
      blk.keys.filter((k) => k >= rangeLow && k <= rangeHigh),
    );

    const wrongCandidate1 = overflowKeys[midIdx + 1] ?? overflowKeys[0];
    const wrongCandidate2 = overflowKeys[Math.max(0, midIdx - 1)];

    return [
      {
        id: "ds13-s0",
        index: 0,
        operatorCall: `btree.insertOverflow(m=${m}, node=[${baseKeys.join(",")}], key=${insKey})`,
        focusLabel: `${m} 阶 B 树单结点上限 ${maxKeys} 键：插入 ${insKey} 后达 ${m} 键触发上溢！`,
        focusIds: ["bt-overflow"],
        kidAction: `这个 ${m} 阶 B 树抽屉最多只能装 ${maxKeys} 把钥匙 [${baseKeys.join(", ")}]，硬塞进新钥匙 ${insKey} 后变成 [${overflowKeys.join(", ")}]，抽屉撑爆了！`,
        kidWhy: `按照 B 树死规矩，必须立刻挑出排在第 ⌈${m}/2⌉ = ${midPos1Based} 位的钥匙「${promoted}」交到上一层！`,
        formalAction: `${m} 阶 B 树非根结点关键字数 ∈ [⌈m/2⌉-1, m-1] = [${minKeys}, ${maxKeys}]，分支数 ∈ [${minChildren}, ${m}]。插入 ${insKey} 后得 ${m} 键有序数组 [${overflowKeys.join(", ")}]，触发上溢分裂。`,
        formalWhy: "B 树永远只从最底层的终端叶结点插入新关键字，绝不在中间内部结点直接插入！",
        analogyBoundary: null,
        sceneState: {
          headline: `步骤 1 · ${m} 阶 B 树叶结点插入 ${insKey} 触发上溢（共 ${m} 键）`,
          formula: `允许键数 [${minKeys}, ${maxKeys}] · 上溢键列: [${overflowKeys.join(" , ")}] · 提拔位 ⌈${m}/2⌉ = 第 ${midPos1Based} 键`,
          cells: overflowKeys.map((k, idx) => ({
            label: `第 ${idx + 1} 键`,
            value: String(k),
            sub:
              idx === midIdx
                ? "↑ 提拔上移!"
                : idx < midIdx
                  ? "留左结点"
                  : "分右结点",
            tone: idx === midIdx ? "alert" : k === insKey ? "accent" : "active",
          })),
          metrics: [
            { k: "B 树阶数 m", v: `${m} 阶` },
            { k: "非根键数范围", v: `[${minKeys}, ${maxKeys}]` },
            { k: "非根分支范围", v: `[${minChildren}, ${m}]` },
            { k: "第 ⌈m/2⌉ 位提拔键", v: String(promoted) },
          ],
          invariant: `插入位置必在终端叶层 · 上溢键数 = m (${m})`,
        },
      },
      {
        id: "ds13-s1",
        index: 1,
        operatorCall: `btree.split(mid=${midPos1Based}) => L=[${leftKeys.join(",")}], ↑${promoted}, R=[${rightKeys.join(",")}]`,
        focusLabel: `分裂完成：左 [${leftKeys.join(",")}]（${leftKeys.length}键）← ↑父(${promoted}) → 右 [${rightKeys.join(",")}]（${rightKeys.length}键）`,
        focusIds: ["bt-split-ok"],
        kidAction: `一刀劈开！中间的 ${promoted} 升官飞到父结点里，左抽屉留下 [${leftKeys.join(",")}]，右抽屉拿走 [${rightKeys.join(",")}]，两边都刚好满足至少 ${minKeys} 把钥匙的最低标准！`,
        kidWhy: "如果父结点收下这把钥匙后也撑爆了，就继续往上传；直到根结点也劈开，整棵 B 树才会“往上长高 1 层”！",
        formalAction: `按 ⌈m/2⌉=${midPos1Based} 分裂：左子结点获前 ${leftKeys.length} 键 [${leftKeys.join(",")}]（≥${minKeys}），右子结点获后 ${rightKeys.length} 键 [${rightKeys.join(",")}]（≥${minKeys}），关键字 ${promoted} 插入父结点并挂接两个新子指针。`,
        formalWhy: "408 必考高度增长机制：B 树是唯一靠“根结点分裂向上增高”的树，这保证了所有失败叶结点严格位于同一层！",
        analogyBoundary: {
          whereItBreaks: "B 树与 B+ 树最易混淆：B 树的每个内部结点都自带记录指针且关键字不重复；B+ 树内部结点纯当索引不存记录，所有关键字都会在底层叶结点再出现一次！",
          examTruth: "m 阶 B 树：内部结点 k 个关键字对应 k+1 棵子树；m 阶 B+ 树：内部结点 k 个关键字对应 k 棵子树（408 严蔚敏/王道标准）！",
        },
        prompt: {
          question: `${m} 阶 B 树满结点 [${baseKeys.join(", ")}] 插入新关键字 ${insKey} 触发上溢分裂，哪个关键字会上升到父结点？`,
          ungraded: true,
          choices: makeChoices(
            `关键字 ${promoted}（排序后第 ⌈${m}/2⌉=${midPos1Based} 个）`,
            `完全正确！排序得 [${overflowKeys.join(", ")}]，第 ${midPos1Based} 位是 ${promoted}，左 [${leftKeys.join(",")}] 右 [${rightKeys.join(",")}]。`,
            [
              {
                label: `关键字 ${wrongCandidate1}`,
                feedback: `先排序得 [${overflowKeys.join(", ")}]，再取第 ⌈${m}/2⌉=${midPos1Based} 个元素，结果是 ${promoted}！`,
              },
              {
                label: `关键字 ${wrongCandidate2}`,
                feedback: `再数一遍第 ${midPos1Based} 个（1 起始）排序后的键值哦！`,
              },
            ],
            `ds13-p-${m}-${insKey}`,
          ),
        },
        sceneState: {
          headline: `步骤 2 · 上溢精准分裂与关键字下限核验`,
          formula: `L[${leftKeys.join(",")}]  ←  ↑父结点收下 ${promoted}  →  R[${rightKeys.join(",")}]`,
          flow: [
            { id: "sp-l", label: `左新结点 [${leftKeys.join(",")}]`, sub: `${leftKeys.length} 键 ≥ ${minKeys} ✓`, tone: "active" },
            { id: "sp-p", label: `↑ 提拔键 ${promoted}`, sub: "并入父结点(若根则树高+1)", tone: "ok" },
            { id: "sp-r", label: `右新结点 [${rightKeys.join(",")}]`, sub: `${rightKeys.length} 键 ≥ ${minKeys} ✓`, tone: "accent" },
          ],
          cells: [
            { label: "左子键数", value: String(leftKeys.length), sub: `下限 ${minKeys} ✓`, tone: "active" },
            { label: "提拔关键码", value: String(promoted), sub: `位置 ⌈${m}/2⌉=${midPos1Based}`, tone: "ok" },
            { label: "右子键数", value: String(rightKeys.length), sub: `下限 ${minKeys} ✓`, tone: "accent" },
            { label: "总键守恒", value: `${leftKeys.length}+1+${rightKeys.length}=${m}`, sub: "零丢失", tone: "normal" },
          ],
          metrics: [
            { k: "左子结点", v: `[${leftKeys.join(", ")}]` },
            { k: "上移父结点键", v: String(promoted) },
            { k: "右子结点", v: `[${rightKeys.join(", ")}]` },
            { k: "所有叶结点层", v: "严格同层 ✓" },
          ],
          invariant: `分裂后两子结点键数均 ∈ [${minKeys}, ${maxKeys}] · 树完全平衡`,
        },
      },
      {
        id: "ds13-s2",
        index: 2,
        operatorCall: `bplustree.rangeScan([${rangeLow}, ${rangeHigh}]) => [${matchedKeys.join(",")}]`,
        focusLabel: `B+ 树顺序扫描 [${rangeLow}, ${rangeHigh}]：经由叶链表横扫 ${touchedLeaves.length} 块，命中 ${matchedKeys.length} 个键`,
        focusIds: ["bplus-scan"],
        kidAction: `在 B+ 树里查区间 [${rangeLow}, ${rangeHigh}] 超爽：从根下来定位到起始叶块 ${touchedLeaves[0]?.id ?? "L1"}，之后直接顺着叶底部的“横向拉手链”一路向右收割 [${matchedKeys.join(", ")}]！`,
        kidWhy: "如果换成普通 B 树做范围查询，就得像爬树一样反复中序上下折腾磁盘块；而 B+ 树顺叶链表一趟扫完，这就是 MySQL InnoDB 选 B+ 树的原因！",
        formalAction: `B+ 树范围查找 [${rangeLow}, ${rangeHigh}]：随机定位到首叶块 ${touchedLeaves[0]?.id ?? "L1"}，沿顺序指针扫描 ${touchedLeaves.length} 个叶块（${touchedLeaves.map((l) => l.id).join("→")}），命中 [${matchedKeys.join(", ")}]。`,
        formalWhy: "408 必背 B+ 树两大查找方式：①从根开始的随机查找（必达叶层，路径长度稳定）；②从最小叶指针 SQT 开始的顺序查找！",
        analogyBoundary: null,
        sceneState: {
          headline: `步骤 3 · B+ 树叶结点顺序链表范围查询 [${rangeLow}, ${rangeHigh}]`,
          formula: `叶链表扫描: ${touchedLeaves.map((l) => l.id).join(" → ")}  ⇒  命中 [${matchedKeys.join(" , ")}]`,
          cells: bplusLeaves.map((blk) => {
            const hit = touchedLeaves.some((t) => t.id === blk.id);
            return {
              label: `叶块 ${blk.id} →`,
              value: blk.keys.join(", "),
              sub: hit ? "★ 顺序命中" : "跳过",
              tone: hit ? "ok" : "muted",
            };
          }),
          metrics: [
            { k: "查询区间", v: `[${rangeLow}, ${rangeHigh}]` },
            { k: "访问叶块数", v: `${touchedLeaves.length} / 4 块` },
            { k: "命中记录数", v: `${matchedKeys.length} 条` },
            { k: "B+ 内部块扇出", v: "更大 (不含记录指针)" },
          ],
          invariant: `B+ 树叶链表全局有序 · 随机查与范围扫均高效稳定`,
        },
      },
    ];
  },
});

const DS_LAB_14: InteractiveLesson = hydrateLab({
  id: "ds-lab-14",
  title: "哈夫曼树最优合并与前缀编码 WPL 最小性",
  subject: "DS",
  family: "ds-struct",
  difficulty: "408 树应用年度大热 #13",
  examLinkLabel: "哈夫曼树必考 · 每次选两小合并 / WPL=Σ内部结点权 / 无前缀歧义 / 2n-1 结点",
  knowledgeId: "ds.tree.huffman",
  prerequisites: ["二叉树路径长度", "贪心算法思想"],
  learningGoal:
    "亲手调节字符权值 A/B/C，实时观察贪心合并序列、0/1 前缀编码长度变化，并双重验算「WPL = Σ(w_i·l_i) = Σ 内部结点权值」。",
  zeroIntro: {
    terms: ["带权路径长度 WPL = Σ(w_i × l_i)", "前缀编码（无一码是另一码的前缀）", "正则二叉树（无度 1 结点）"],
    prereq: "最简单的贪心：出现越频繁的字母（权越大），给它越短的电报码，放到离树根越近的位置！",
    whyUse: "408 选择题几乎每年必考手算 WPL、判断前缀编码合法性、或问 n 个权值构成哈夫曼树总结点数 2n-1！",
  },
  summaryKid:
    "每次把最轻的两袋小石子捆成一捆放回去，反复捆完为止——最重的石子绑的次数最少，离树顶最近，总搬运力气 WPL 绝对最小！",
  summaryFormal:
    "基于优先队列对 5 个动态权值执行哈夫曼最优合并，生成前缀无歧义变长编码并双重校验 WPL 恒等于所有非叶结点权值之和。",
  controls: [
    { id: "wA", label: "字符 A 权值", kind: "range", min: 1, max: 12, step: 1, defaultValue: 2 },
    { id: "wB", label: "字符 B 权值", kind: "range", min: 2, max: 15, step: 1, defaultValue: 5 },
    { id: "wC", label: "字符 C 权值", kind: "range", min: 3, max: 18, step: 1, defaultValue: 9 },
  ],
  buildSteps(inputs): LessonStep[] {
    const wA = clamp(Number(inputs.wA ?? 2), 1, 12);
    const wB = clamp(Number(inputs.wB ?? 5), 2, 15);
    const wC = clamp(Number(inputs.wC ?? 9), 3, 18);
    const leaves = [
      { id: "A", weight: wA },
      { id: "B", weight: wB },
      { id: "C", weight: wC },
      { id: "D", weight: 7 },
      { id: "E", weight: 13 },
    ];
    const sortedInit = [...leaves].sort((a, b) => a.weight - b.weight || a.id.localeCompare(b.id));
    const { merges, codes, wpl, internalSum, maxCodeLen } = buildHuffman(leaves);
    const totalWeight = leaves.reduce((s, l) => s + l.weight, 0);
    const fixedBits = totalWeight * 3; // 5 symbols need ceil(log2 5)=3 bits fixed-length

    return [
      {
        id: "ds14-s0",
        index: 0,
        operatorCall: `huffman.initForest([A:${wA}, B:${wB}, C:${wC}, D:7, E:13])`,
        focusLabel: `首轮贪心锁定两小权值：${sortedInit[0].id}(${sortedInit[0].weight}) 与 ${sortedInit[1].id}(${sortedInit[1].weight}) 优先合并为 ${sortedInit[0].weight + sortedInit[1].weight}`,
        focusIds: ["hf-min2"],
        kidAction: `5 个字母按体重排排队：最轻的两个是 ${sortedInit[0].id}(${sortedInit[0].weight}) 和 ${sortedInit[1].id}(${sortedInit[1].weight})，立刻把它们先绑成新结 N1(${sortedInit[0].weight + sortedInit[1].weight}) 放回队伍！`,
        kidWhy: "最轻的权值最早被合并，所以将来离树根最远、编码最长；最重的权值留到最后合并，编码最短！",
        formalAction: `初始森林 5 棵单结点树，权值有序 [${sortedInit.map((x) => `${x.id}:${x.weight}`).join(", ")}]。哈夫曼贪心每轮选权最小两根合并，需合并 n-1 = 4 次，共生成 2n-1 = 9 个结点。`,
        formalWhy: "每次合并新产生一个度为 2 的分支结点，绝不产生度为 1 的结点（n1 = 0），故哈夫曼树必为正则（严格）二叉树！",
        analogyBoundary: null,
        sceneState: {
          headline: `步骤 1 · 初始 5 叶森林与首轮贪心合并（最小两权）`,
          formula: `首轮合并: ${merges[0].left} + ${merges[0].right} → N1(${merges[0].sum})`,
          cells: sortedInit.map((l, idx) => ({
            label: `叶 ${l.id}`,
            value: String(l.weight),
            sub: idx < 2 ? "★首轮最小两权" : "待后续合并",
            tone: idx < 2 ? "alert" : "active",
          })),
          metrics: [
            { k: "叶结点数 n", v: "5 个" },
            { k: "总权值 Σw", v: String(totalWeight) },
            { k: "合并次数 n-1", v: "4 次" },
            { k: "总结点数 2n-1", v: "9 个 (n1=0)" },
          ],
          invariant: `每次必选当前森林中权值最小的两棵树合并 · 无度 1 结点`,
        },
      },
      {
        id: "ds14-s1",
        index: 1,
        operatorCall: `huffman.encode() => WPL=${wpl}`,
        focusLabel: `4 轮合并生成全部内部结点 [${merges.map((m) => m.sum).join(", ")}]，总 WPL = ${wpl}`,
        focusIds: ["hf-codes"],
        kidAction: `左树枝标 0、右树枝标 1，顺着树根走到每个字母就拿到它的专属密码！最神奇的是：把 4 个新绑出来的内部结点重量加起来 ${merges.map((m) => m.sum).join("+")} = ${internalSum}，正好等于 WPL=${wpl}！`,
        kidWhy: "因为每个字母全部挂在最底部的叶子上，没有任何一个字母停在别的字母的必经之路上，所以绝不会出现译码歧义（前缀编码）！",
        formalAction: `4 轮内部结点权值依次为 ${merges.map((m, i) => `N${i + 1}=${m.sum}`).join("、")}，和为 ${internalSum}。各叶编码：${leaves.map((l) => `${l.id}=${codes[l.id]}(长${codes[l.id].length})`).join("，")}，WPL = Σ(w_i·l_i) = ${wpl}。`,
        formalWhy: "408 提速神技：选择题算 WPL 根本不需要画出编码再乘深度——直接把每次合并产生的 n-1 个新结点权值全加起来就是 WPL！",
        analogyBoundary: {
          whereItBreaks: "哈夫曼树与哈夫曼编码「并不唯一」（左右分支 0/1 可互换、相同权值合并顺序也可不同），因此同一个权值集可以写出多套合法编码！",
          examTruth: "形态与编码不唯一，但最优带权路径长度 WPL 唯一且全局最小！且 k 进制哈夫曼树需在 (n-1)%(k-1)≠0 时补 0 权虚叶！",
        },
        prompt: {
          question: `权值集 {A:${wA}, B:${wB}, C:${wC}, D:7, E:13} 构造的哈夫曼树，其最优带权路径长度 WPL 等于？`,
          ungraded: true,
          choices: makeChoices(
            `WPL = ${wpl}`,
            `秒算正确！Σ(w_i·l_i) = Σ 内部结点权(${merges.map((m) => m.sum).join("+")}) = ${wpl}！`,
            [
              {
                label: `WPL = ${wpl + sortedInit[0].weight}`,
                feedback: `多了最小叶的权值！把 4 个内部合并权 ${merges.map((m) => m.sum).join(" + ")} 相加正好是 ${wpl}。`,
              },
              {
                label: `WPL = ${fixedBits}`,
                feedback: `${fixedBits} 是等长 3 位编码（${totalWeight}×3）的总长，哈夫曼变长编码一定比它更省！`,
              },
            ],
            `ds14-p-${wA}-${wB}-${wC}`,
          ),
        },
        sceneState: {
          headline: `步骤 2 · 4 轮合并序列与前缀编码表（WPL = ${wpl}）`,
          formula: `内部结点权和 = ${merges.map((m) => m.sum).join(" + ")} = ${internalSum} === WPL(${wpl})`,
          cells: merges.map((m, idx) => ({
            label: `第${idx + 1}合并 N${idx + 1}`,
            value: String(m.sum),
            sub: `${m.left}+${m.right}`,
            tone: idx === merges.length - 1 ? "accent" : "active",
          })),
          row2: leaves.map((l) => ({
            label: `${l.id} (w=${l.weight})`,
            value: codes[l.id],
            sub: `l=${codes[l.id].length} · 贡${l.weight * codes[l.id].length}`,
            tone: codes[l.id].length <= 2 ? "ok" : "normal",
          })),
          metrics: [
            { k: "最优 WPL", v: String(wpl) },
            { k: "等长3位总长", v: `${fixedBits} (省${fixedBits - wpl}bit)` },
            { k: "最长编码位宽", v: `${maxCodeLen} bit` },
            { k: "前缀无歧义", v: "严格满足 ✓" },
          ],
          invariant: `WPL = Σ(w_i·l_i) = ${wpl} === Σ 内部结点权(${internalSum})`,
        },
      },
      {
        id: "ds14-s2",
        index: 2,
        operatorCall: `huffman.verifyPrefixAndCompress(wpl=${wpl}, fixed=${fixedBits})`,
        focusLabel: `压缩收益：比等长 3-bit 编码节省 ${fixedBits - wpl} bit（${Math.round(((fixedBits - wpl) / fixedBits) * 100)}%）`,
        focusIds: ["hf-save"],
        kidAction: `如果 5 个字母全用 3 位定长密码，总共要传 ${fixedBits} 位；换成哈夫曼前缀码只要 ${wpl} 位，一口气省下 ${fixedBits - wpl} 位还不怕译错！`,
        kidWhy: "因为任意一个叶子的 0/1 串都不可能是另一个叶子的开头，收到一串 010110 时顺着树根往下走，一到叶子就能立刻吐出一个字母！",
        formalAction: `平均码长 = WPL / Σw = ${wpl}/${totalWeight} = ${(wpl / totalWeight).toFixed(2)} bit/符号 < 定长 3.00 bit。所有字符均位于叶结点，确保任意两码字互不为前缀。`,
        formalWhy: "408 常考辨析：前缀编码对应“所有编码字符全在二叉树叶结点上”；即使不是哈夫曼树，只要字符全在叶子上就是合法前缀码（但 WPL 未必最小）。",
        analogyBoundary: null,
        sceneState: {
          headline: `步骤 3 · 压缩率验算与正则二叉树性质总结`,
          formula: `平均码长 = ${wpl} / ${totalWeight} = ${(wpl / totalWeight).toFixed(2)} bit/符号 vs 定长 3.00 bit`,
          flow: [
            { id: "h1", label: "选两小合并", sub: "共 n-1=4 次", tone: "active" },
            { id: "h2", label: "正则二叉树", sub: "n0=5, n1=0, n2=4", tone: "accent" },
            { id: "h3", label: "前缀编码", sub: "字符全在叶结点", tone: "ok" },
            { id: "h4", label: "WPL 最小性", sub: `${wpl} ≤ 定长 ${fixedBits}`, tone: "ok" },
          ],
          metrics: [
            { k: "平均码长", v: `${(wpl / totalWeight).toFixed(2)} bit` },
            { k: "节省比特数", v: `${fixedBits - wpl} bit` },
            { k: "度1结点 n1", v: "必为 0" },
            { k: "构造时间", v: "O(n log n) 最小堆" },
          ],
          invariant: `任意两字符编码互不为前缀 · 译码唯一且 WPL 全局最优`,
        },
      },
    ];
  },
});

const DS_LAB_15: InteractiveLesson = hydrateLab({
  id: "ds-lab-15",
  title: "图的 BFS/DFS 生成树与有向图拓扑排序/AOE 关键路径",
  subject: "DS",
  family: "ds-struct",
  difficulty: "408 图论遍历与工期高频 #14",
  examLinkLabel: "图论必考 · BFS 最小树高生成树 / Kahn 拓扑判环 / AOE ve-vl 与并行关键路径",
  knowledgeId: "ds.graph.aoe",
  prerequisites: ["邻接表/邻接矩阵", "队列与栈遍历"],
  learningGoal:
    "切换无向图 BFS/DFS 生成树模式并动态调节 AOE 活动工期 dA/dB，亲眼看到关键路径如何切换、以及双并行关键路径为何不能靠单点压缩缩短总工期！",
  zeroIntro: {
    terms: ["BFS（队列·逐层最小边数）vs DFS（栈·纵深回溯）", "拓扑排序（消入度 0 点判环）", "AOE 事件 ve/vl 与活动余量 d=l-e"],
    prereq: "AOE 关键路径就是从起点到终点的「最长路径」——最慢的那条流水线决定了整个工程多久完工！",
    whyUse: "408 真题极其偏爱考“缩短哪项活动能缩短总工期（必须是所有关键路径的交集！）”以及 BFS/DFS 生成树高度比较！",
  },
  summaryKid:
    "BFS 像水波一圈圈往外扩散（树最矮），DFS 像走迷宫一条路走到黑再回头；AOE 工程里最拖后腿的那条最长路线就是关键路径，它晚一天全队都得晚一天！",
  summaryFormal:
    "对 6 顶点图对比 BFS/DFS 生成树及高度，并在 5 顶点 6 活动 AOE 网中实算 Kahn 拓扑序、正反推演 ve/vl、余量 d(i)=l(i)-e(i) 及并行关键路径判定。",
  controls: [
    {
      id: "traversal",
      label: "无向图遍历方式",
      kind: "select",
      options: [
        { value: "bfs", label: "BFS 广度优先（队列·最小树高）" },
        { value: "dfs", label: "DFS 深度优先（栈·纵深生成树）" },
      ],
      defaultValue: "bfs",
    },
    { id: "dA", label: "活动 a1(V1→V2) 工期", kind: "range", min: 2, max: 6, step: 1, defaultValue: 3 },
    { id: "dB", label: "活动 a2(V1→V3) 工期", kind: "range", min: 2, max: 7, step: 1, defaultValue: 4 },
  ],
  buildSteps(inputs): LessonStep[] {
    const trav = String(inputs.traversal ?? "bfs") === "dfs" ? "dfs" : "bfs";
    const dA = clamp(Number(inputs.dA ?? 3), 2, 6);
    const dB = clamp(Number(inputs.dB ?? 4), 2, 7);

    // Part 1: Undirected 6-vertex graph V1..V6
    const adj: Record<string, string[]> = {
      V1: ["V2", "V3"],
      V2: ["V1", "V4", "V5"],
      V3: ["V1", "V5", "V6"],
      V4: ["V2", "V6"],
      V5: ["V2", "V3"],
      V6: ["V3", "V4"],
    };

    const visitOrder: Array<{ v: string; parent: string; depth: number }> = [];
    if (trav === "bfs") {
      const vis = new Set<string>(["V1"]);
      const q: Array<{ v: string; parent: string; depth: number }> = [
        { v: "V1", parent: "根", depth: 0 },
      ];
      while (q.length) {
        const cur = q.shift()!;
        visitOrder.push(cur);
        for (const nxt of adj[cur.v]) {
          if (!vis.has(nxt)) {
            vis.add(nxt);
            q.push({ v: nxt, parent: cur.v, depth: cur.depth + 1 });
          }
        }
      }
    } else {
      const vis = new Set<string>();
      const dfs = (v: string, parent: string, depth: number) => {
        vis.add(v);
        visitOrder.push({ v, parent, depth });
        for (const nxt of adj[v]) {
          if (!vis.has(nxt)) dfs(nxt, v, depth + 1);
        }
      };
      dfs("V1", "根", 0);
    }
    const treeHeight = Math.max(...visitOrder.map((x) => x.depth)) + 1;

    // Part 2: Concrete 5-vertex, 6-activity AOE DAG:
    // a1: 1->2 (dA), a2: 1->3 (dB), a3: 2->4 (3), a4: 3->4 (2), a5: 2->5 (5), a6: 4->5 (4)
    const edges = [
      { id: "a1", u: 1, v: 2, w: dA },
      { id: "a2", u: 1, v: 3, w: dB },
      { id: "a3", u: 2, v: 4, w: 3 },
      { id: "a4", u: 3, v: 4, w: 2 },
      { id: "a5", u: 2, v: 5, w: 5 },
      { id: "a6", u: 4, v: 5, w: 4 },
    ];
    // Kahn topological sort
    const indeg = [0, 0, 0, 0, 0, 0];
    for (const e of edges) indeg[e.v]++;
    const topo: number[] = [];
    const q0: number[] = [];
    for (let v = 1; v <= 5; v++) if (indeg[v] === 0) q0.push(v);
    while (q0.length) {
      const u = q0.shift()!;
      topo.push(u);
      for (const e of edges) {
        if (e.u === u) {
          indeg[e.v]--;
          if (indeg[e.v] === 0) q0.push(e.v);
        }
      }
    }
    // Forward ve[1..5]
    const ve = [0, 0, 0, 0, 0, 0];
    for (const u of topo) {
      for (const e of edges) {
        if (e.u === u) ve[e.v] = Math.max(ve[e.v], ve[u] + e.w);
      }
    }
    const totalDur = ve[5];
    // Backward vl[1..5]
    const vl = [0, totalDur, totalDur, totalDur, totalDur, totalDur];
    for (let idx = topo.length - 1; idx >= 0; idx--) {
      const u = topo[idx];
      for (const e of edges) {
        if (e.u === u) vl[u] = Math.min(vl[u], vl[e.v] - e.w);
      }
    }
    const actStats = edges.map((e) => {
      const earliest = ve[e.u];
      const latest = vl[e.v] - e.w;
      const slack = latest - earliest;
      return { ...e, earliest, latest, slack, isCrit: slack === 0 };
    });
    const critActs = actStats.filter((a) => a.isCrit).map((a) => a.id);
    const a1Crit = actStats[0].isCrit;
    const a2Crit = actStats[1].isCrit;
    const parallelCrit = a1Crit && a2Crit;

    // 3 paths from 1 to 5:
    // P1: 1->2->4->5 = dA + 3 + 4 = dA + 7
    // P2: 1->3->4->5 = dB + 2 + 4 = dB + 6
    // P3: 1->2->5    = dA + 5 (always < dA + 7!)
    return [
      {
        id: "ds15-s0",
        index: 0,
        operatorCall: `graph.${trav}SpanningTree(start="V1") => height=${treeHeight}`,
        focusLabel: `${trav.toUpperCase()} 遍历序 [${visitOrder.map((x) => x.v).join("→")}] · 生成树高 = ${treeHeight} 层`,
        focusIds: ["graph-trav"],
        kidAction:
          trav === "bfs"
            ? `BFS 用队列像水波一样一层一层往外找朋友：先找 1 步朋友 V2,V3，再找 2 步朋友 V4,V5,V6，盖出的生成树只有 ${treeHeight} 层最矮！`
            : `DFS 用栈一条胡同走到黑再回头：从 V1 钻到 V2→V4→V6→V3→V5，拉成了一棵深达 ${treeHeight} 层的高瘦生成树！`,
        kidWhy: "无权图里谁离起点边数最少？一定由 BFS 保证，所以 BFS 生成树树高永远 ≤ DFS 生成树树高！",
        formalAction: `对 6 顶点连通无向图执行 ${trav.toUpperCase()} 得访问序 ${visitOrder.map((x) => x.v).join("→")}，树边 n-1=5 条，生成树高度 ${treeHeight}。邻接表时空 O(|V|+|E|)，邻接矩阵 O(|V|²)。`,
        formalWhy: "408 高频结论：同一连通图邻接表唯一时，BFS/DFS 序列唯一；BFS 生成树高度必 ≤ DFS 生成树高度，且可求无权单源最短路径。",
        analogyBoundary: null,
        sceneState: {
          headline: `步骤 1 · 无向图 ${trav.toUpperCase()} 遍历序列与生成树高（${treeHeight} 层）`,
          formula: `顺序: ${visitOrder.map((x) => x.v).join(" → ")} · 数据结构: ${trav === "bfs" ? "队列 Queue" : "递归/栈 Stack"}`,
          cells: visitOrder.map((x, idx) => ({
            label: `第${idx + 1}访`,
            value: x.v,
            sub: x.parent === "根" ? "起点·层0" : `父${x.parent}·层${x.depth}`,
            tone: idx === 0 ? "accent" : x.depth === treeHeight - 1 ? "alert" : "active",
          })),
          metrics: [
            { k: "遍历算法", v: trav.toUpperCase() },
            { k: "生成树边数", v: "5 条 (|V|-1)" },
            { k: "生成树高度", v: `${treeHeight} 层 (${trav === "bfs" ? "最矮" : "较深"})` },
            { k: "邻接表时间", v: "O(|V| + |E|)" },
          ],
          invariant: `连通图生成树恰有 |V|-1 条边 · BFS 树高 ≤ DFS 树高`,
        },
      },
      {
        id: "ds15-s1",
        index: 1,
        operatorCall: `aoe.topoAndVeVl(dA=${dA}, dB=${dB}) => topo=[${topo.join(",")}], dur=${totalDur}`,
        focusLabel: `拓扑序 [V${topo.join("→V")}] 无环 · 正推 ve（取最大）、反推 vl（取最小），最短工期 = ${totalDur}`,
        focusIds: ["aoe-vevl"],
        kidAction: `先按“谁前面没人卡着就先出发”排出拓扑顺序 V${topo.join("→V")}，顺着取最大算出每个节点最早开工时刻 ve，再从终点 ${totalDur} 倒推取最小算出最晚不能拖延时刻 vl！`,
        kidWhy: `凡是 ve === vl 的节点，一天都不能晚（零缓冲），它们串起来就是工程的命门！`,
        formalAction: `Kahn 拓扑排序输出全部 5 点（无环 DAG）。正推得 ve=[${ve.slice(1).join(",")}]，总工期 ve[V5]=${totalDur}；逆拓扑反推得 vl=[${vl.slice(1).join(",")}]。`,
        formalWhy: "408 必背正反极值方向：求最早发生时间 ve 按拓扑序取 MAX（等所有前置全完工）；求最迟发生时间 vl 按逆拓扑序取 MIN（不能耽误任一后续）！",
        analogyBoundary: null,
        sceneState: {
          headline: `步骤 2 · AOE 拓扑排序与事件最早(ve) / 最迟(vl) 推演`,
          formula: `拓扑序: V${topo.join("→V")} · 总工期 ve[V5] = max(a1+7=${dA + 7}, a2+6=${dB + 6}) = ${totalDur}`,
          cells: [1, 2, 3, 4, 5].map((v) => ({
            label: `事件 V${v}`,
            value: `ve=${ve[v]}`,
            sub: ve[v] === vl[v] ? "★关键事件" : "有余量",
            tone: ve[v] === vl[v] ? "alert" : "active",
          })),
          row2: [1, 2, 3, 4, 5].map((v) => ({
            label: `V${v} 最迟`,
            value: `vl=${vl[v]}`,
            sub: `差=${vl[v] - ve[v]}`,
            tone: ve[v] === vl[v] ? "ok" : "muted",
          })),
          metrics: [
            { k: "拓扑排序结果", v: `V${topo.join("→V")}` },
            { k: "工程最短总工期", v: `${totalDur} 天` },
            { k: "路径 V1→2→4→5", v: `${dA + 7} 天` },
            { k: "路径 V1→3→4→5", v: `${dB + 6} 天` },
          ],
          invariant: `输出点数=5 ⇔ 有向无环 DAG · ∀v: ve[v] ≤ vl[v]`,
        },
      },
      {
        id: "ds15-s2",
        index: 2,
        operatorCall: `aoe.criticalActivities(dA=${dA}, dB=${dB}) => [${critActs.join(",")}]`,
        focusLabel: `关键活动 = {${critActs.join(", ")}} · ${parallelCrit ? "⚠ 存在两条并行关键路径！单压 a1 或 a2 均无法缩短工期！" : `单一关键路径（长度 ${totalDur}），压缩交集活动可缩工期`}`,
        focusIds: ["aoe-crit"],
        kidAction: `每项活动的“偷懒余地” d = 最晚开始 l - 最早开始 e：余地等于 0 的活动（${critActs.join("、")}）半天都不能拖！${parallelCrit ? "现在上下两条路一样长，只加快 a1 没用，另一条路还会把你卡在 " + totalDur + " 天！" : `当前加速关键活动 a6(V4→V5) 可以立刻把工期缩到 ${totalDur - 1} 天！`}`,
        kidWhy: "这就是 408 几乎隔年必考的“并行关键路径陷阱”——只有压缩同时落在所有关键路径上的公共活动（如 a6），才能必然缩短总工期！",
        formalAction: `各活动余量 d(i)=l(i)-e(i)：${actStats.map((a) => `${a.id}:${a.slack}`).join("，")}。关键活动（d=0）为 {${critActs.join(", ")}}。${parallelCrit ? "因 dA+7 === dB+6 出现双关键路径 (a1→a3→a6) 与 (a2→a4→a6)，单独加速 a1 或 a2 均不能缩短总工期，须同时加速或压缩公共关键活动 a6！" : `关键路径唯一，总工期 ${totalDur}。`}`,
        formalWhy: "同时注意：压缩关键活动也不能无限制压缩——一旦缩减量超过另一条非关键路径的余量，那条路径就会变成新的关键路径！",
        analogyBoundary: {
          whereItBreaks: "千万别以为“加快任意一个关键活动就一定能缩短总工期”！若存在多条关键路径，只加快其中一条独有的活动，总工期纹丝不动！",
          examTruth: "缩短总工期充要策略：缩短所有关键路径的交集活动（如本例的 a6），或同时缩短所有关键路径各自的一个活动！",
        },
        prompt: {
          question: `当 a1=${dA}、a2=${dB}（其余 a3=3, a4=2, a5=5, a6=4）时，工程最短总工期及关键活动集合分别是？`,
          ungraded: true,
          choices: makeChoices(
            `总工期 ${totalDur} · 关键活动 {${critActs.join(",")}}`,
            `精确无比！两主路径长分别为 ${dA}+3+4=${dA + 7} 与 ${dB}+2+4=${dB + 6}，取较大者 ${totalDur}，余量为 0 的正是 {${critActs.join(",")}}！`,
            [
              {
                label: `总工期 ${Math.min(dA + 7, dB + 6)} · 关键活动 {a1,a5}`,
                feedback: `关键路径是「最长」路径而非最短路径！工程必须等最慢的分支完工才能结束！`,
              },
              {
                label: `总工期 ${totalDur + 2} · 关键活动 {a1,a2,a6}`,
                feedback: `再加一次各路径权重：V1→2→4→5=${dA + 7}，V1→3→4→5=${dB + 6}，V1→2→5=${dA + 5}！`,
              },
            ],
            `ds15-p-${dA}-${dB}`,
          ),
        },
        sceneState: {
          headline: `步骤 3 · 活动时间余量 d(i)=l(i)-e(i) 与关键路径锁定`,
          formula: `关键活动(d=0): {${critActs.join(", ")}} · ${parallelCrit ? "双关键路径并行!" : "单一关键路径"}`,
          cells: actStats.map((a) => ({
            label: `${a.id}(${a.u}→${a.v})`,
            value: `d=${a.slack}`,
            sub: `e=${a.earliest} l=${a.latest}`,
            tone: a.isCrit ? "alert" : "muted",
          })),
          metrics: [
            { k: "最短总工期", v: `${totalDur}` },
            { k: "关键活动数", v: `${critActs.length} / 6` },
            { k: "并行关键路径?", v: parallelCrit ? "是 (需压交集a6)" : "否 (单关键路径)" },
            { k: "所有路径交集活动", v: "a6 (V4→V5)" },
          ],
          invariant: `关键路径长度 === ve[汇点] (${totalDur}) · 关键活动严格满足 e(i)===l(i)`,
        },
      },
    ];
  },
});

const DS_LAB_16: InteractiveLesson = hydrateLab({
  id: "ds-lab-16",
  title: "最短路径 Dijkstra 松弛表与最小生成树 Prim/Kruskal",
  subject: "DS",
  family: "ds-struct",
  difficulty: "408 图论压轴必考 #15",
  examLinkLabel: "图论压轴 · Dijkstra 贪心松弛与无负权限制 / Prim O(|V|²) vs Kruskal O(|E|log|E|)",
  knowledgeId: "ds.graph.dijkstra",
  prerequisites: ["带权图邻接矩阵", "并查集判环"],
  learningGoal:
    "调节边权 w(V0,V1) 与 w(V1,V3) 并切换 Prim/Kruskal，实时重算 Dijkstra 最短路径松弛表与最小生成树总权，彻底分清「最短路径树 ≠ 最小生成树」！",
  zeroIntro: {
    terms: ["Dijkstra 松弛（dist[u]+w < dist[v]）", "Prim 选点扩树（稠密图）", "Kruskal 排序选边+并查集（稀疏图）"],
    prereq: "Dijkstra 关心“起点到每个点各自最近”，Prim/Kruskal 关心“把所有点连成一体的总电线最省”！",
    whyUse: "408 图论选择与 41/42 大题最高频双雄：手填 Dijkstra 松弛表、Prim/Kruskal 加边次序、以及 Dijkstra 为何忌负权边！",
  },
  summaryKid:
    "Dijkstra 是送外卖找“从我家到每家各自最快的路”，Prim 和 Kruskal 是修马路找“把全部村庄连通、总沥青最省的方案”——两者修出来的树往往不一样！",
  summaryFormal:
    "在 5 顶点带权图上同步运行 Dijkstra 单源最短路与 Prim/Kruskal 最小生成树算法，动态输出 dist/path 松弛表、选边次序与总权对比。",
  controls: [
    { id: "w12", label: "边 (V0, V1) 权值", kind: "range", min: 1, max: 8, step: 1, defaultValue: 2 },
    { id: "w13", label: "边 (V1, V3) 权值", kind: "range", min: 1, max: 9, step: 1, defaultValue: 3 },
    {
      id: "mstAlgo",
      label: "最小生成树算法",
      kind: "select",
      options: [
        { value: "prim", label: "Prim 选点扩树 · O(|V|²)" },
        { value: "kruskal", label: "Kruskal 选边并查集 · O(|E|log|E|)" },
      ],
      defaultValue: "prim",
    },
  ],
  buildSteps(inputs): LessonStep[] {
    const w01 = clamp(Number(inputs.w12 ?? 2), 1, 8);
    const w13 = clamp(Number(inputs.w13 ?? 3), 1, 9);
    const mstAlgo = String(inputs.mstAlgo ?? "prim") === "kruskal" ? "kruskal" : "prim";

    const N = 5;
    const edgeList = [
      { u: 0, v: 1, w: w01 },
      { u: 0, v: 2, w: 5 },
      { u: 1, v: 2, w: 2 },
      { u: 1, v: 3, w: w13 },
      { u: 2, v: 3, w: 4 },
      { u: 2, v: 4, w: 7 },
      { u: 3, v: 4, w: 2 },
    ];

    // Adjacency matrix for undirected weighted graph
    const INF = 1e9;
    const mat: number[][] = Array.from({ length: N }, (_, i) =>
      Array.from({ length: N }, (_, j) => (i === j ? 0 : INF)),
    );
    for (const e of edgeList) {
      mat[e.u][e.v] = e.w;
      mat[e.v][e.u] = e.w;
    }

    // Genuine Dijkstra from V0
    const dist = Array(N).fill(INF);
    const path = Array(N).fill(-1);
    const settled = Array(N).fill(false);
    const settledOrder: number[] = [];
    dist[0] = 0;

    for (let step = 0; step < N; step++) {
      let u = -1;
      for (let i = 0; i < N; i++) {
        if (!settled[i] && (u === -1 || dist[i] < dist[u])) u = i;
      }
      if (u === -1) break;
      settled[u] = true;
      settledOrder.push(u);
      for (let v = 0; v < N; v++) {
        if (!settled[v] && mat[u][v] < INF && dist[u] + mat[u][v] < dist[v]) {
          dist[v] = dist[u] + mat[u][v];
          path[v] = u;
        }
      }
    }

    // Reconstruct path 0 -> 4
    const sp4: number[] = [];
    let cur = 4;
    while (cur !== -1) {
      sp4.unshift(cur);
      cur = path[cur];
    }

    // Genuine Prim from V0
    const inTree = Array(N).fill(false);
    const lowCost = Array(N).fill(INF);
    const parentP = Array(N).fill(-1);
    lowCost[0] = 0;
    const primEdges: Array<{ u: number; v: number; w: number }> = [];
    for (let step = 0; step < N; step++) {
      let u = -1;
      for (let i = 0; i < N; i++) {
        if (!inTree[i] && (u === -1 || lowCost[i] < lowCost[u])) u = i;
      }
      if (u === -1) break;
      inTree[u] = true;
      if (parentP[u] !== -1) primEdges.push({ u: parentP[u], v: u, w: lowCost[u] });
      for (let v = 0; v < N; v++) {
        if (!inTree[v] && mat[u][v] < lowCost[v]) {
          lowCost[v] = mat[u][v];
          parentP[v] = u;
        }
      }
    }

    // Genuine Kruskal with Disjoint-Set Union
    const dsu = Array.from({ length: N }, (_, i) => i);
    const find = (x: number): number => (dsu[x] === x ? x : (dsu[x] = find(dsu[x])));
    const sortedEdges = [...edgeList].sort((a, b) => a.w - b.w || a.u - b.u || a.v - b.v);
    const kruskalEdges: Array<{ u: number; v: number; w: number }> = [];
    let skippedCycles = 0;
    for (const e of sortedEdges) {
      const ru = find(e.u);
      const rv = find(e.v);
      if (ru !== rv) {
        dsu[ru] = rv;
        kruskalEdges.push(e);
        if (kruskalEdges.length === N - 1) break;
      } else {
        skippedCycles++;
      }
    }

    const chosenMst = mstAlgo === "prim" ? primEdges : kruskalEdges;
    const mstTotalWeight = chosenMst.reduce((s, e) => s + e.w, 0);
    const primWeight = primEdges.reduce((s, e) => s + e.w, 0);
    const kruskalWeight = kruskalEdges.reduce((s, e) => s + e.w, 0);
    const sptEdgeWeightSum = [1, 2, 3, 4].reduce((s, v) => s + (path[v] !== -1 ? mat[path[v]][v] : 0), 0);

    return [
      {
        id: "ds16-s0",
        index: 0,
        operatorCall: `dijkstra.run(src=V0, w01=${w01}, w13=${w13}) => dist=[${dist.join(",")}]`,
        focusLabel: `确定顺序 [V${settledOrder.join("→V")}] · V0→V4 最短路 V${sp4.join("→V")}（总长 ${dist[4]}）`,
        focusIds: ["dijk-table"],
        kidAction: `从 V0 出发，每轮把还没定案的村子里离起点最近的那位签字画押（按 V${settledOrder.join("→V")} 依次定案），并顺手拿它去刷新邻居的更近抄近道距离！`,
        kidWhy: `顺着 path[] 倒推，从 V0 到 V4 最短路线是 V${sp4.join("→V")}，总路程正好是 ${dist[4]}！`,
        formalAction: `Dijkstra 贪心选最小 dist 顶点并松弛出边：收敛得 dist[0..4]=[${dist.join(", ")}]，path[0..4]=[${path.map((p) => (p === -1 ? "-" : `V${p}`)).join(", ")}]。V0→V4 最短路长 ${dist[4]}。`,
        formalWhy: "408 必考：Dijkstra 每次将当前 dist 最小点加入集合 S 后即永久锁定，因此无法处理负权边；Floyd 算法 O(|V|³) 则可处理无负权回路的负权边！",
        analogyBoundary: {
          whereItBreaks: "一旦图中存在哪怕一条负权边，后续绕道回来可能让“已锁定集合 S 中某点”的距离变得更短，直接打破 Dijkstra 的贪心前提！",
          examTruth: "无负权单源最短路用 Dijkstra（邻接矩阵 O(|V|²)，堆优化 O(|E|log|V|)）；多源或含负权无负环用 Floyd O(|V|³)！",
        },
        prompt: {
          question: `当前 w(V0,V1)=${w01}、w(V1,V3)=${w13}（其余 (0,2)=5,(1,2)=2,(2,3)=4,(2,4)=7,(3,4)=2），从 V0 到 V4 的最短路径长度 dist[V4] 等于？`,
          ungraded: true,
          choices: makeChoices(
            `dist[V4] = ${dist[4]}（路径 V${sp4.join("→V")}）`,
            `算得又快又准！经 V${sp4.join("→V")} 总权正好等于 ${dist[4]}！`,
            [
              {
                label: `dist[V4] = ${dist[4] + 2}`,
                feedback: `漏掉了一条更近的松弛路径！再检查经过 V${sp4.join("→V")} 的边权之和 = ${dist[4]}。`,
              },
              {
                label: `dist[V4] = ${Math.max(1, dist[4] - 1)}`,
                feedback: `没有这么短的路哦，检查 V3→V4 权值 2 与 V2→V4 权值 7！`,
              },
            ],
            `ds16-p-${w01}-${w13}`,
          ),
        },
        sceneState: {
          headline: `步骤 1 · Dijkstra 单源最短路松弛终表（起点 V0）`,
          formula: `定案次序: V${settledOrder.join(" → V")}  |  V0→V4 最短路: V${sp4.join("→V")} (总长=${dist[4]})`,
          cells: dist.map((d, idx) => ({
            label: `dist[V${idx}]`,
            value: String(d),
            sub: idx === 0 ? "源点" : `第${settledOrder.indexOf(idx) + 1}定案`,
            tone: idx === 4 ? "ok" : idx === 0 ? "accent" : "active",
          })),
          row2: path.map((p, idx) => ({
            label: `path[V${idx}]`,
            value: p === -1 ? "∅" : `V${p}`,
            sub: p === -1 ? "起点" : `边权 ${mat[p][idx]}`,
            tone: sp4.includes(idx) ? "accent" : "muted",
          })),
          metrics: [
            { k: "dist[V4]", v: `${dist[4]} (V${sp4.join("→V")})` },
            { k: "外层循环次数", v: "|V|-1 = 4 轮" },
            { k: "矩阵时间复杂度", v: "O(|V|²)" },
            { k: "支持负权边?", v: "✗ 不支持!" },
          ],
          invariant: `所有边权 > 0 · 顶点按最短距离单调非递减加入集合 S`,
        },
      },
      {
        id: "ds16-s1",
        index: 1,
        operatorCall: `mst.${mstAlgo}(w01=${w01}, w13=${w13}) => totalWeight=${mstTotalWeight}`,
        focusLabel: `${mstAlgo === "prim" ? "Prim 选点扩树" : "Kruskal 选边并查集"} 选出 4 条树边，最小生成树总权 = ${mstTotalWeight}`,
        focusIds: ["mst-edges"],
        kidAction:
          mstAlgo === "prim"
            ? `Prim 像“滚雪球”：从 V0 出发，每一步找一条连接「已连通村」和「未连通村」的最短边吸进来，连选 4 条边，总造价 ${mstTotalWeight}！`
            : `Kruskal 像“挑便宜货”：把全部 7 条边从小到大排好队，只要不把两个已经连在一起的村子绕成死圈（并查集判环，跳过了 ${skippedCycles} 条成环边），就收下！总造价同样是 ${mstTotalWeight}！`,
        kidWhy: `不管用 Prim 还是 Kruskal，最小生成树的最小总权值永远唯一且相等（都是 ${mstTotalWeight}）！`,
        formalAction: `${mstAlgo === "prim" ? "Prim" : "Kruskal"} 按序选边：${chosenMst.map((e, i) => `①②③④`[i] + `(V${e.u},V${e.v})=${e.w}`).join(" → ")}，总权 = ${mstTotalWeight}（Prim=${primWeight} === Kruskal=${kruskalWeight}）。`,
        formalWhy: "408 必考选型：Prim 时间 O(|V|²) 与边数无关，适合稠密图；Kruskal 时间 O(|E|log|E|) 仅依赖边数，适合稀疏图！",
        analogyBoundary: null,
        sceneState: {
          headline: `步骤 2 · ${mstAlgo === "prim" ? "Prim (加点法)" : "Kruskal (加边+并查集)"} 最小生成树实算`,
          formula: `MST 4 边总权 = ${chosenMst.map((e) => e.w).join(" + ")} = ${mstTotalWeight}（Prim=${primWeight} === Kruskal=${kruskalWeight}）`,
          cells: chosenMst.map((e, idx) => ({
            label: `第 ${idx + 1} 选边`,
            value: `(V${e.u}, V${e.v})`,
            sub: `边权 w = ${e.w}`,
            tone: idx === 0 ? "ok" : "active",
          })),
          metrics: [
            { k: "MST 总权值", v: String(mstTotalWeight) },
            { k: "树边数量", v: "4 条 (|V|-1)" },
            { k: "算法复杂度", v: mstAlgo === "prim" ? "O(|V|²) 稠密图" : "O(|E|log|E|) 稀疏图" },
            { k: "Kruskal 判环跳过", v: `${skippedCycles} 条成环边` },
          ],
          invariant: `Prim 总权(${primWeight}) === Kruskal 总权(${kruskalWeight}) · 无环且连通全部 5 点`,
        },
      },
      {
        id: "ds16-s2",
        index: 2,
        operatorCall: `graph.compareSptVsMst(sptSum=${sptEdgeWeightSum}, mstSum=${mstTotalWeight})`,
        focusLabel: `全局最省总权 MST=${mstTotalWeight} vs 单源最短路径树边权和=${sptEdgeWeightSum}（二者目标本质不同！）`,
        focusIds: ["spt-vs-mst"],
        kidAction: `注意对比！最短路径树（SPT）的 4 条边总造价是 ${sptEdgeWeightSum}，而最小生成树（MST）总造价只有 ${mstTotalWeight}——${sptEdgeWeightSum > mstTotalWeight ? "SPT 明显比 MST 更费沥青，因为每家都想抄自己的近道！" : "当前参数下两者凑巧总权相同，但只要改大边权它们就会分道扬镳！"}`,
        kidWhy: "408 选择题爱问“最小生成树中任意两点的路径是否一定是最短路径”——大错特错！MST 只保总权最小，不保单对最短！",
        formalAction: `对比 Dijkstra 最短路径树（树边总权 ${sptEdgeWeightSum}）与最小生成树（总权 ${mstTotalWeight}）：当所有边权互不相同时 MST 唯一；存在等权边时 MST 形态可能不唯一，但总权值唯一。`,
        formalWhy: "同时牢记：Prim 与 Kruskal 均「支持负权边」（不要求边权为正），而 Dijkstra 绝不支持负权边！",
        analogyBoundary: null,
        sceneState: {
          headline: `步骤 3 · Dijkstra vs Prim vs Kruskal 三大经典对比`,
          formula: `MST 总权 = ${mstTotalWeight}  vs  Dijkstra 最短路径树边权和 = ${sptEdgeWeightSum}`,
          flow: [
            { id: "g1", label: "Dijkstra", sub: "单源最短路 · 禁负权", tone: "alert" },
            { id: "g2", label: "Prim", sub: "MST 稠密图 · O(|V|²)", tone: "active" },
            { id: "g3", label: "Kruskal", sub: "MST 稀疏图 · 并查集", tone: "ok" },
            { id: "g4", label: "唯一性铁律", sub: "边权各异 ⇒ MST 唯一", tone: "accent" },
          ],
          metrics: [
            { k: "MST 最小总权", v: String(mstTotalWeight) },
            { k: "SPT 树边权和", v: String(sptEdgeWeightSum) },
            { k: "MST 允许负权?", v: "✓ 允许!" },
            { k: "Dijkstra 负权?", v: "✗ 禁止!" },
          ],
          invariant: `MST 总权(${mstTotalWeight}) ≤ 任意生成树（含 SPT=${sptEdgeWeightSum}）总权`,
        },
      },
    ];
  },
});

const DS_LAB_17: InteractiveLesson = hydrateLab({
  id: "ds-lab-17",
  title: "快速排序划分、堆排序筛选与外部多路归并败者树",
  subject: "DS",
  family: "ds-struct",
  difficulty: "408 排序终极大合集 #16",
  examLinkLabel: "排序压轴 · 快排一趟枢轴就位 / Floyd O(n) 建大根堆 / 外部 k 路归并败者树与虚段",
  knowledgeId: "ds.sort.quick_heap_loser",
  prerequisites: ["分治递归", "完全二叉树数组存储 2i / 2i+1"],
  learningGoal:
    "调节快排首枢轴、外部归并路数 k 与初始归并段数 r，实算一趟划分枢轴终位、大根堆建堆结果，以及败者树比较次数 ⌈log₂k⌉ 与虚段补齐数。",
  zeroIntro: {
    terms: ["快排一趟划分（枢轴定终位）", "大根堆自底向上建堆 O(n)", "败者树（k 路比较降至 ⌈log₂k⌉）与虚段补齐"],
    prereq: "快排像挑班长分左右两队，堆排像锦标赛挑出最大冠军，败者树像多路合并时的“复赛记分板”！",
    whyUse: "408 排序年年必占 4–6 分选择甚至 41 题：判断快排第几趟序列、堆建堆/插入筛选次数、外部排序趟数与败者树比较次数！",
  },
  summaryKid:
    "快排把班长送到他永远的最终座位上；大根堆让每个爸爸都比娃大，轻松摘出全班第一名；外部排序用败者树比大小，每次只要比 ⌈log₂k⌉ 下就能选出全场最小！",
  summaryFormal:
    "同步演练严蔚敏双指针快排 Partition、Floyd 自底向上 O(n) 大根堆构建，以及 r 个归并段 k 路外部归并的趟数 S、败者树比较数 ⌈log₂k⌉ 与最优归并树虚段公式。",
  controls: [
    { id: "pivotVal", label: "快排首元素枢轴 pivot", kind: "range", min: 15, max: 85, step: 10, defaultValue: 45 },
    { id: "kWays", label: "外部归并路数 k", kind: "range", min: 4, max: 8, step: 1, defaultValue: 5 },
    { id: "runs", label: "初始归并段数 r", kind: "range", min: 8, max: 20, step: 4, defaultValue: 12 },
  ],
  buildSteps(inputs): LessonStep[] {
    const pivotVal = clamp(Number(inputs.pivotVal ?? 45), 15, 85);
    const k = clamp(Number(inputs.kWays ?? 5), 4, 8);
    const r = clamp(Number(inputs.runs ?? 12), 8, 20);

    const initArr = [pivotVal, 25, 70, 18, 62, 38, 80, 52];
    const qs = quicksortFirstPass(initArr);
    const hp = buildMaxHeap1Based(initArr);

    const mergePasses = ceilLogBase(r, k);
    const naiveComp = k - 1;
    const loserComp = Math.ceil(Math.log2(k));
    const rem = (r - 1) % (k - 1);
    const dummyRuns = rem === 0 ? 0 : k - 1 - rem;

    return [
      {
        id: "ds17-s0",
        index: 0,
        operatorCall: `quicksort.partition([${initArr.join(",")}]) => pivot=${pivotVal} @ pos=${qs.finalIdx + 1}`,
        focusLabel: `严蔚敏双指针填坑一趟划分：枢轴 ${pivotVal} 永久锁死第 ${qs.finalIdx + 1} 位（下标 [${qs.finalIdx}]）！`,
        focusIds: [`qs-piv-${qs.finalIdx}`],
        kidAction: `把领头羊 ${pivotVal} 拎出来留出坑位，右哨兵 high 专抓比 ${pivotVal} 小的填左坑，左哨兵 low 专抓比 ${pivotVal} 大的填右坑，最后两哨兵在下标 [${qs.finalIdx}] 碰头，把 ${pivotVal} 放回它一辈子不变的最终位置！`,
        kidWhy: `左边 ${qs.finalIdx} 个数全都 ≤ ${pivotVal}，右边 ${initArr.length - 1 - qs.finalIdx} 个数全都 ≥ ${pivotVal}——这就是判断“哪几个元素已就位”的黄金判据！`,
        formalAction: `对 [${initArr.join(",")}] 以首元 ${pivotVal} 为 pivot 执行严蔚敏 Partition 得 [${qs.result.join(",")}]，枢轴最终下标 [${qs.finalIdx}]（第 ${qs.finalIdx + 1} 位），左区 ${qs.finalIdx} 个均 ≤${pivotVal}，右区 ${initArr.length - 1 - qs.finalIdx} 个均 ≥${pivotVal}。`,
        formalWhy: "408 高频真题：快排不稳定、最坏 O(n²)（初始有序）、平均 O(n log n)；第 1 趟至少 1 个元素到达最终位置，第 2 趟通常至少再新增至多 2 个！",
        analogyBoundary: null,
        prompt: {
          question: `对序列 [${initArr.join(", ")}] 以首元素 ${pivotVal} 为枢轴执行一趟快速排序划分后，${pivotVal} 会被固定在 1 起始的第几个位置？`,
          ungraded: true,
          choices: makeChoices(
            `第 ${qs.finalIdx + 1} 位（数组下标 [${qs.finalIdx}]）`,
            `火速秒杀！序列中严格小于 ${pivotVal} 的元素恰有 ${qs.finalIdx} 个，因此枢轴必落第 ${qs.finalIdx + 1} 位！`,
            [
              {
                label: `第 ${qs.finalIdx + 2 <= initArr.length ? qs.finalIdx + 2 : Math.max(1, qs.finalIdx)} 位`,
                feedback: `直接数序列里比 ${pivotVal} 小的元素个数即可：共有 ${qs.finalIdx} 个，所以枢轴排第 ${qs.finalIdx + 1} 位！`,
              },
              {
                label: `第 1 位（原地不动）`,
                feedback: qs.finalIdx === 0 ? `不对，看清选项！` : `还有 ${qs.finalIdx} 个数比 ${pivotVal} 小，它们都会被换到 ${pivotVal} 左边去！`,
              },
            ],
            `ds17-p1-${pivotVal}`,
          ),
        },
        sceneState: {
          headline: `步骤 1 · 快速排序一趟严蔚敏双指针划分（枢轴 = ${pivotVal}）`,
          formula: `划分前: [${initArr.join(",")}]  ⇒  划分后: [${qs.result.join(",")}] (枢轴定格 [${qs.finalIdx}])`,
          cells: initArr.map((v, idx) => ({
            label: `原[${idx}]`,
            value: String(v),
            sub: idx === 0 ? "★枢轴" : v < pivotVal ? "<枢轴" : ">枢轴",
            tone: idx === 0 ? "accent" : v < pivotVal ? "active" : "muted",
          })),
          row2: qs.result.map((v, idx) => ({
            label: `新[${idx}]`,
            value: String(v),
            sub: idx === qs.finalIdx ? "★最终位!" : idx < qs.finalIdx ? "左区≤P" : "右区≥P",
            tone: idx === qs.finalIdx ? "ok" : idx < qs.finalIdx ? "active" : "normal",
          })),
          metrics: [
            { k: "枢轴最终位 (1起始)", v: `第 ${qs.finalIdx + 1} 位` },
            { k: "填坑赋值次数", v: `${qs.swaps} 次` },
            { k: "平均 / 最坏时间", v: "O(nlogn) / O(n²)" },
            { k: "算法稳定性", v: "不稳定" },
          ],
          invariant: `∀i<${qs.finalIdx}: A[i]≤${pivotVal} · ∀j>${qs.finalIdx}: A[j]≥${pivotVal}`,
        },
      },
      {
        id: "ds17-s1",
        index: 1,
        operatorCall: `heap.buildMaxHeap1Based([${initArr.join(",")}]) => root=${hp.heap[0]}, comps=${hp.comparisons}`,
        focusLabel: `从 ⌊n/2⌋=4 倒推至 1 向下筛选建大根堆：堆顶 H[1]=${hp.heap[0]}，关键码比较仅 ${hp.comparisons} 次！`,
        focusIds: ["heap-root"],
        kidAction: `把同样的 8 个数装成完全二叉树（下标 1..8），跳过下面 4 片叶子，只从最后一个爸爸下标 4 倒着往 1 调整：每次让爸爸和更大的孩子 PK，大个子浮上来，全树最大冠军 ${hp.heap[0]} 立刻登顶！`,
        kidWhy: "因为底层大部分结点本来就是叶子不用动，自底向上建堆总比较次数严格 ≤ 4n，所以建堆时间是 O(n) 而不是 O(n log n)！",
        formalAction: `按 1 起始下标从 i=⌊8/2⌋=4 递减至 1 执行 HeadAdjust 向下筛选，共进行 ${hp.comparisons} 次关键字比较，建成大根堆 H[1..8]=[${hp.heap.join(", ")}]，堆顶为最大值 ${hp.heap[0]}。`,
        formalWhy: "408 高频考点：堆排序建堆 O(n)、排序 O(n log n)、空间 O(1)、不稳定；大顶堆适合排升序或求“前 k 小”，小顶堆适合排降序或求“前 k 大”！",
        analogyBoundary: null,
        sceneState: {
          headline: `步骤 2 · 大根堆自底向上建堆 H[1..8]（堆顶 = ${hp.heap[0]}）`,
          formula: `从 i=⌊8/2⌋=4 降至 1 向下筛选 · 任意父 H[i] ≥ H[2i], H[2i+1] · 比较 ${hp.comparisons} 次`,
          cells: hp.heap.map((v, idx) => {
            const p = idx + 1;
            const lc = 2 * p <= hp.heap.length ? `L:${hp.heap[2 * p - 1]}` : "叶";
            return {
              label: `H[${p}]`,
              value: String(v),
              sub: p === 1 ? "★最大堆顶" : p <= 4 ? `支(${lc})` : "叶结点",
              tone: p === 1 ? "ok" : p <= 4 ? "active" : "muted",
            };
          }),
          metrics: [
            { k: "大根堆顶 H[1]", v: String(hp.heap[0]) },
            { k: "起始筛选下标", v: "⌊n/2⌋ = 4" },
            { k: "建堆比较次数", v: `${hp.comparisons} 次 (≤4n)` },
            { k: "建堆 / 排序耗时", v: "O(n) / O(nlogn)" },
          ],
          invariant: `∀i∈[1,4]: H[i] ≥ H[2i] 且 (2i+1≤8 ⇒ H[i] ≥ H[2i+1])`,
        },
      },
      {
        id: "ds17-s2",
        index: 2,
        operatorCall: `extSort.loserTree(runs=${r}, kWays=${k}) => passes=${mergePasses}, comp=${loserComp}, dummy=${dummyRuns}`,
        focusLabel: `${r} 段 ${k} 路归并：归并趟数 S=${mergePasses}，败者树每选 1 记录仅比 ⌈log₂${k}⌉=${loserComp} 次，需补 ${dummyRuns} 虚段！`,
        focusIds: ["loser-tree"],
        kidAction: `外存硬盘有 ${r} 摞有序文件要 ${k} 路合并，需要归并 S=${mergePasses} 趟！不用败者树每挑 1 个最小数要比 ${naiveComp} 下，换上败者树把输家留在树干上，每挑 1 个最小数只要比 ⌈log₂${k}⌉=${loserComp} 下！`,
        kidWhy: `如果还要按最优 k 叉哈夫曼归并树省磁盘读写，检查 (${r}-1) % (${k}-1) = ${rem}，${dummyRuns === 0 ? "刚好整除不用补 0 长虚段！" : `需要补 ${dummyRuns} 个长度 0 的虚段，才能保证第一轮凑齐完整 ${k} 叉！`}`,
        formalAction: `外部 ${k} 路平衡归并 r=${r} 个初始归并段：归并趟数 S=⌈log_${k}(${r})⌉=${mergePasses}；败者树（深度 ⌈log₂k⌉=${loserComp}）将每输出一记录的内部比较由 k-1=${naiveComp} 降至 ${loserComp}（总内部比较 O(N log₂r) 与 k 无关！）；最优 k 路归并树需补虚段 u=${dummyRuns} 个。`,
        formalWhy: "408 外部排序必杀三公式：①趟数 S=⌈log_k r⌉；②败者树单次比较 ⌈log₂k⌉，内部总比较与 k 无关；③虚段数 u = (k-1) - (r-1)%(k-1)（若余 0 则 u=0）！",
        analogyBoundary: {
          whereItBreaks: "千万别误以为归并路数 k 越大外部排序就越快！虽然增大 k 减少归并趟数 S，但在内存缓冲区总额固定时，k 过大会导致每路输入缓冲区极小，反而大幅增加磁头寻道与磁盘 I/O 次数！",
          examTruth: "败者树让「内部比较总数」与 k 无关，但 k 仍受内存缓冲区容量制约；置换-选择排序则可通过减少初始段数 r 来减少趟数！",
        },
        prompt: {
          question: `外部排序采用 ${k} 路归并合并 r=${r} 个初始归并段，使用败者树每选出一个记录需比较几次？构造严格最优 ${k} 叉归并树需补几个虚段？`,
          ungraded: true,
          choices: makeChoices(
            `败者树比较 ${loserComp} 次 · 需补 ${dummyRuns} 个虚段`,
            `满分掌控！⌈log₂${k}⌉=${loserComp} 次；(${r}-1)%(${k}-1)=${rem} ⇒ 需补 ${dummyRuns} 个虚段！`,
            [
              {
                label: `败者树比较 ${naiveComp} 次 · 需补 ${dummyRuns} 个虚段`,
                feedback: `k-1=${naiveComp} 次是不使用败者树的普通遍历比较数！使用败者树降为 ⌈log₂${k}⌉=${loserComp} 次！`,
              },
              {
                label: `败者树比较 ${loserComp} 次 · 需补 ${dummyRuns === 0 ? k - 1 : rem} 个虚段`,
                feedback: `虚段补齐口诀：检查 (r-1)%(k-1)=${rem}，若非 0 则补 (k-1)-余数 = ${dummyRuns} 个（余 0 则补 0 个）！`,
              },
            ],
            `ds17-p2-${k}-${r}`,
          ),
        },
        sceneState: {
          headline: `步骤 3 · 外部 ${k} 路归并：败者树比较数与最优归并树虚段`,
          formula: `S = ⌈log_${k}(${r})⌉ = ${mergePasses} 趟 | 败者树: ⌈log₂${k}⌉=${loserComp} vs 朴素 ${naiveComp} | 虚段 u=${dummyRuns}`,
          flow: [
            { id: "ex1", label: `初始归并段 r=${r}`, sub: "置换-选择可缩 r", tone: "normal" },
            { id: "ex2", label: `${k} 路归并趟数`, sub: `S = ${mergePasses} 趟`, tone: "active" },
            { id: "ex3", label: `败者树单次比较`, sub: `${loserComp} 次 (朴素 ${naiveComp})`, tone: "ok" },
            { id: "ex4", label: `补 0 权虚段 u`, sub: `${dummyRuns} 个 (保证满 ${k} 叉)`, tone: "accent" },
          ],
          cells: [
            { label: "归并趟数 S", value: `${mergePasses} 趟`, sub: `⌈log_${k}(${r})⌉`, tone: "active" },
            { label: "朴素单次比", value: `${naiveComp} 次`, sub: "k - 1", tone: "alert" },
            { label: "败者树单次比", value: `${loserComp} 次`, sub: "⌈log₂k⌉", tone: "ok" },
            { label: "最优树虚段 u", value: `${dummyRuns} 个`, sub: `(${r}-1)%(${k}-1)=${rem}`, tone: "accent" },
          ],
          metrics: [
            { k: "归并路数 k", v: `${k} 路` },
            { k: "总读写趟数", v: `${mergePasses} 趟归并 + 1 初始` },
            { k: "败者树高度", v: `⌈log₂${k}⌉ = ${loserComp}` },
            { k: "内部总比较", v: "O(Nlog₂r) 与 k 无关" },
          ],
          invariant: `(r + u - 1) % (k - 1) === ${(r + dummyRuns - 1) % (k - 1)} (必为 0) · 败者树严格减比较`,
        },
      },
    ];
  },
});

export const DS_LABS_BATCH: InteractiveLesson[] = [
  DS_LAB_02,
  DS_LAB_03,
  DS_LAB_04,
  DS_LAB_05,
  DS_LAB_06,
  DS_LAB_07,
  DS_LAB_08,
  DS_LAB_09,
  DS_LAB_10,
  DS_LAB_11,
  DS_LAB_12,
  DS_LAB_13,
  DS_LAB_14,
  DS_LAB_15,
  DS_LAB_16,
  DS_LAB_17,
];
