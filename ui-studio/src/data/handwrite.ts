import type { JudgeTestCase } from "./codeTemplates";

// A lesson keeps its original ID. The exam editor shows just the declaration
// and types. The driver is appended after the student's code for compilation.
type Example = [name: string, input: string, output: string];
type Task = {
  id: string;
  group: string;
  title: string;
  prompt: string;
  target: string;
  format: string;
  starter: string;
  solution: string;
  explain: string;
  driver: string;
  cases: JudgeTestCase[];
};

function task(
  id: string, group: string, title: string, prompt: string, target: string,
  format: string, signature: string, body: string, explain: string,
  driver: string, examples: Example[], types = "",
): Task {
  const prefix = `#include <stdio.h>\n${types ? types + "\n" : ""}\n${signature} {\n`;
  return {
    id, group, title, prompt, target, format, explain,
    starter: prefix + "    // 在这里写算法\n    \n}\n",
    solution: prefix + body.trimEnd() + "\n}\n",
    driver: `\nint main(void) {\n${driver}\n    return 0;\n}\n`,
    cases: examples.map(([name, input, expectedStdout]) => ({
      name, stdin: input + "\n", expectedStdout,
    })),
  };
}

export function withDriver(task: Task, code: string) {
  return code + "\n" + task.driver;
}

export function isBlankAnswer(task: Task, code: string) {
  const compact = (s: string) => s.replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*|\s/g, "");
  return !compact(code) || compact(task.starter) === compact(code);
}

const list = "线性表与栈";
const tree = "二叉树";
const sort = "排序与字符串";
const graph = "图与拓扑";
const scan = "数组与窗口";
const system = "组原、操作系统与网络";
const arrayInput = "n，接着 n 个整数（0 ≤ n ≤ 64）";
const nonemptyArray = "n，接着 n 个整数（1 ≤ n ≤ 64）";
const readArray = `    int a[65], n;
    if (scanf("%d", &n) != 1 || n < 0 || n > 64) return 1;
    for (int i = 0; i < n; ++i)
        if (scanf("%d", &a[i]) != 1) return 1;`;
function printArray(name: string, count = "n") {
  return `    for (int i = 0; i < ${count}; ++i)
        printf("%s%d", i ? " " : "", ${name}[i]);`;
}

const node = "typedef struct Node { int data; struct Node *next; } Node;";
const readList = `    Node nodes[64];
    for (int i = 0; i < n; ++i) {
        nodes[i].data = a[i];
        nodes[i].next = i + 1 < n ? &nodes[i + 1] : NULL;
    }
    Node *head = n ? nodes : NULL;`;
// Check identity as well as the values, so swapping data or allocating a new
// list does not pass a relinking question. Bound traversal even for cycles.
function checkList(order: string) {
  return `    for (int i = 0; i < n; ++i) {
        if (p != &nodes[${order}] || p->data != a[${order}]) {
            puts("结点顺序或数据错误"); return 1;
        }
        printf("%s%d", i ? " " : "", p->data);
        p = p->next;
    }
    if (p) { puts("尾指针未置空"); return 1; }
    if (!n) puts("EMPTY");`;
}

const treeType = "typedef struct Tree { int key; struct Tree *left, *right; } Tree;";
const treeInput = "先序序列，-1 代表空指针。键为 0 到 10000，至多 63 个结点";
const readTree = `    Tree pool[63], *root = NULL, **todo[65];
    int top = 0, n = 0;
    todo[top++] = &root;
    while (top) {
        int x;
        if (scanf("%d", &x) != 1 || x < -1 || x > 10000) return 1;
        Tree **slot = todo[--top];
        if (x == -1) { *slot = NULL; continue; }
        if (n >= 63) return 1;
        *slot = &pool[n++];
        (*slot)->key = x;
        todo[top++] = &(*slot)->right;
        todo[top++] = &(*slot)->left;
    }`;

const graphInput = "顶点数 n、边数 m，再给 m 对有向边 u v。顶点编号 0 到 n−1，1 ≤ n ≤ 32";
const readGraph = `    int n, m, g[32][32] = {0};
    if (scanf("%d%d", &n, &m) != 2 || n < 1 || n > 32 || m < 0 || m > n*n) return 1;
    for (int i = 0; i < m; ++i) {
        int u, v;
        if (scanf("%d%d", &u, &v) != 2 || u < 0 || u >= n || v < 0 || v >= n) return 1;
        g[u][v] = 1;
    }`;
const indegree = `    int d[32] = {0}, q[32], front = 0, rear = 0;
    for (int i = 0; i < n; ++i)
        for (int j = 0; j < n; ++j) d[j] += g[i][j];
    for (int i = 0; i < n; ++i)
        if (d[i] == 0) q[rear++] = i;`;
const pageInput = "n，接着 n 个页号，最后给页框数 k。n ≤ 64，页号非负，1 ≤ k ≤ 8";
const pageCases: Example[] = [
  ["命中后再次置换", "6 1 2 1 3 1 2 2", "5"],
  ["重复访问", "4 0 0 0 0 3", "1"],
  ["只有一个页框", "5 2 2 3 2 2 1", "3"],
  ["空序列", "0 2", "0"],
  ["经典引用串", "12 1 2 3 4 1 2 5 1 2 3 4 5 3", "9"],
];
const pageDriver = `${readArray}
    int k;
    if (scanf("%d", &k) != 1 || k < 1 || k > 8) return 1;
    printf("%d", faults(a, n, k));`;

export const handTasks = [
  task("ds-list", list, "顺序表插入",
    "在下标 i 处插入 x，后面的元素依次右移。返回新长度，i 超出 [0, n] 时返回 −1 且不改变原表。数组有一个备用位置。",
    "时间 O(n)，额外空间 O(1)", arrayInput + "，最后给 i 和 x。输出新长度和表中元素，越界只输出 −1",
    "int insertAt(int a[], int n, int i, int x)",
    `    if (i < 0 || i > n) return -1;
    for (int j = n; j > i; --j) a[j] = a[j - 1];
    a[i] = x;
    return n + 1;`,
    "从尾部倒着搬，避免右移时覆盖还没搬走的元素。插在末尾时循环执行零次。",
    `${readArray}
    int pos, x, old[64];
    for (int j = 0; j < n; ++j) old[j] = a[j];
    if (scanf("%d%d", &pos, &x) != 2) return 1;
    int len = insertAt(a, n, pos, x);
    printf("%d", len);
    if (len == -1) {
        for (int j = 0; j < n; ++j) if (old[j] != a[j]) return 1;
    } else {
        if (len != n + 1) return 1;
        for (int j = 0; j < len; ++j) printf(" %d", a[j]);
    }`,
    [["插在中间", "3 2 5 8 1 4", "4 2 4 5 8"], ["空表", "0 0 7", "1 7"],
     ["表头", "2 3 5 0 1", "3 1 3 5"], ["表尾", "2 3 5 2 7", "3 3 5 7"],
     ["负下标", "2 3 5 -1 1", "-1"], ["超过表尾", "1 5 2 8", "-1"]]),

  task("ds-reverse", list, "单链表原地逆置",
    "给定不带头结点的单链表，反转所有链接，返回新的首结点。只改 next，保留原结点及其数据。",
    "时间 O(n)，额外空间 O(1)", arrayInput + "。空表输出 EMPTY",
    "Node *reverseList(Node *head)",
    `    Node *prev = NULL;
    while (head) {
        Node *next = head->next;
        head->next = prev;
        prev = head;
        head = next;
    }
    return prev;`,
    "改指针前先保存后继。prev 指向已经反转的部分，head 指向未处理的部分。原首结点最后要指向空。",
    `${readArray}
${readList}
    Node *p = reverseList(head);
${checkList("n - 1 - i")}`,
    [["四个结点", "4 2 5 7 9", "9 7 5 2"], ["空表", "0", "EMPTY"],
     ["单结点", "1 8", "8"], ["两个结点", "2 0 -2", "-2 0"], ["重复值", "5 3 1 3 1 2", "2 1 3 1 3"]], node),

  task("ds-merge-list", list, "有序链表归并",
    "合并两条不带头结点的非递减链表，返回新首结点。复用结点且不改数据。相等时先取第一条链表的结点。",
    "时间 O(n+m)，额外空间 O(1)", arrayInput + "，最后给第一条链表长度 k，后 n−k 个数属于第二条。空表输出 EMPTY",
    "Node *mergeLists(Node *a, Node *b)",
    `    Node dummy = {0, NULL}, *tail = &dummy;
    while (a && b) {
        if (a->data <= b->data) { tail->next = a; a = a->next; }
        else { tail->next = b; b = b->next; }
        tail = tail->next;
    }
    tail->next = a ? a : b;
    return dummy.next;`,
    "虚拟头结点让第一步和后续步骤一样。任意一条链表取完后，另一条的有序后缀可以整体接上。",
    `${readArray}
${readList}
    int k, order[64];
    if (scanf("%d", &k) != 1 || k < 0 || k > n) return 1;
    if (k) nodes[k - 1].next = NULL;
    for (int i = 0, l = 0, r = k; i < n; ++i)
        order[i] = r == n || (l < k && a[l] <= a[r]) ? l++ : r++;
    Node *p = mergeLists(k ? head : NULL, k < n ? &nodes[k] : NULL);
${checkList("order[i]")}`,
    [["交错", "6 1 3 7 2 4 9 3", "1 2 3 4 7 9"], ["均为空", "0 0", "EMPTY"],
     ["第一条为空", "2 2 3 0", "2 3"], ["第二条为空", "2 2 3 2", "2 3"],
     ["相等键", "5 1 3 1 1 3 2", "1 1 1 3 3"]], node),

  task("x-list", list, "单链表稳定分流",
    "将不带头结点的链表重排成奇数在前、偶数在后。两组内部都保持原顺序。只改 next，返回首结点。",
    "时间 O(n)，额外空间 O(1)", arrayInput + "。空表输出 EMPTY",
    "Node *oddFirst(Node *head)",
    `    Node odd = {0, NULL}, even = {0, NULL};
    Node *o = &odd, *e = &even;
    while (head) {
        if (head->data % 2 != 0) { o->next = head; o = head; }
        else { e->next = head; e = head; }
        head = head->next;
    }
    e->next = NULL;
    o->next = even.next;
    return odd.next;`,
    "两个尾指针分别维护两组的相对顺序。最后一个偶数结点的旧链接可能指回奇数段，拼接前要断开。",
    `${readArray}
${readList}
    int order[64], k = 0;
    for (int j = 0; j < n; ++j) if (a[j] % 2 != 0) order[k++] = j;
    for (int j = 0; j < n; ++j) if (a[j] % 2 == 0) order[k++] = j;
    Node *p = oddFirst(head);
${checkList("order[i]")}`,
    [["交替", "5 2 1 4 3 5", "1 3 5 2 4"], ["空表", "0", "EMPTY"],
     ["全奇数", "3 -1 5 1", "-1 5 1"], ["全偶数", "2 0 4", "0 4"], ["负奇数", "4 2 -3 0 -1", "-3 -1 2 0"]], node),

  task("ds-brackets", list, "栈与括号匹配",
    "判断字符串中的圆括号、方括号和花括号能否正确嵌套。匹配返回 1，否则返回 0。",
    "时间 O(n)，额外空间 O(n)", "只包含三种括号的非空字符串，长度至多 128",
    "int matched(const char *s)",
    `    char st[128];
    int top = 0;
    for (; *s; ++s) {
        if (*s == '(' || *s == '[' || *s == '{') st[top++] = *s;
        else {
            if (!top) return 0;
            char c = st[--top];
            if ((*s == ')' && c != '(') || (*s == ']' && c != '[') ||
                (*s == '}' && c != '{')) return 0;
        }
    }
    return top == 0;`,
    "右括号要和最近尚未匹配的左括号配对。遇到右括号先判空，扫描结束还要检查有没有多余的左括号。",
    `    char s[129];
    if (scanf("%128s", s) != 1) return 1;
    printf("%d", matched(s));`,
    [["嵌套", "{[()()]}", "1"], ["交叉", "([)]", "0"], ["多出右括号", "]", "0"],
     ["多出左括号", "(()", "0"], ["并列", "[](){}", "1"]]),

  task("x-stack", list, "右侧首个更小元素",
    "对每个下标 i，将右侧第一个严格小于 a[i] 的元素下标写入 ans[i]。下标从 0 开始，不存在写 −1。",
    "时间 O(n)，额外空间 O(n)", nonemptyArray,
    "void nextSmaller(const int a[], int n, int ans[])",
    `    int st[64], top = 0;
    for (int i = n - 1; i >= 0; --i) {
        while (top && a[st[top - 1]] >= a[i]) --top;
        ans[i] = top ? st[top - 1] : -1;
        st[top++] = i;
    }`,
    "从右往左维护候选下标。比当前值大或相等的候选，今后也会被当前元素挡住。每个下标只进栈出栈各一次。",
    `${readArray}
    int ans[64] = {0};
    nextSmaller(a, n, ans);
${printArray("ans")}`,
    [["起伏", "5 4 2 5 1 3", "1 3 3 -1 -1"], ["相等", "3 4 4 4", "-1 -1 -1"],
     ["递减", "4 4 3 2 1", "1 2 3 -1"], ["单元素", "1 -9", "-1"], ["跳过相等", "3 5 5 1", "2 2 -1"]]),

  task("ds-tree", tree, "求二叉树高度",
    "给定根指针，返回二叉树的高度。按层数计，空树为 0，只有根结点时为 1。",
    "时间 O(n)，递归栈 O(h)", treeInput,
    "int height(const Tree *root)",
    `    if (!root) return 0;
    int l = height(root->left), r = height(root->right);
    return 1 + (l > r ? l : r);`,
    "根到最深叶子的路径一定经过较高的子树。先得到左右子树的高度，再把根这一层加回去。",
    `${readTree}
    printf("%d", height(root));`,
    [["左右不等高", "4 2 1 -1 -1 -1 6 -1 -1", "3"], ["空树", "-1", "0"],
     ["单结点", "5 -1 -1", "1"], ["全向右", "1 -1 2 -1 3 -1 4 -1 -1", "4"], ["两层", "1 2 -1 -1 3 -1 -1", "2"]], treeType),

  task("ds-level", tree, "求二叉树最大宽度",
    "求同一层非空结点数的最大值。空指针不占位置，空树宽度为 0。",
    "时间 O(n)，额外空间 O(n)", treeInput,
    "int maxWidth(const Tree *root)",
    `    if (!root) return 0;
    const Tree *q[63];
    int front = 0, rear = 0, best = 0;
    q[rear++] = root;
    while (front < rear) {
        int end = rear;
        if (end - front > best) best = end - front;
        while (front < end) {
            const Tree *p = q[front++];
            if (p->left) q[rear++] = p->left;
            if (p->right) q[rear++] = p->right;
        }
    }
    return best;`,
    "每层开始时固定队尾，当前队列长度就是这一层的宽度。新入队的孩子留给下一轮。",
    `${readTree}
    printf("%d", maxWidth(root));`,
    [["稀疏层", "1 2 4 -1 -1 -1 3 -1 7 -1 -1", "2"], ["空树", "-1", "0"],
     ["单结点", "7 -1 -1", "1"], ["链状", "1 -1 2 -1 3 -1 -1", "1"],
     ["满二叉树", "1 2 4 -1 -1 5 -1 -1 3 6 -1 -1 7 -1 -1", "4"]], treeType),

  task("ds-bst", tree, "判定二叉搜索树",
    "判断给定二叉树是否为严格二叉搜索树。左子树所有键都应小于根，右子树所有键都应大于根。空树合法。返回 1 或 0。",
    "时间 O(n)，额外空间 O(h)", treeInput,
    "int isBST(const Tree *root)",
    `    const Tree *st[63];
    int top = 0, prev = -1;
    while (top || root) {
        while (root) { st[top++] = root; root = root->left; }
        root = st[--top];
        if (root->key <= prev) return 0;
        prev = root->key;
        root = root->right;
    }
    return 1;`,
    "严格二叉搜索树的中序序列严格递增。本题键非负，可用 −1 作初值。只比父子会漏掉跨层逆序。",
    `${readTree}
    printf("%d", isBST(root));`,
    [["有序", "5 2 -1 -1 7 -1 -1", "1"], ["孙结点跨界", "5 2 -1 6 -1 -1 8 -1 -1", "0"],
     ["键重复", "5 5 -1 -1 -1", "0"], ["空树", "-1", "1"], ["含零", "0 -1 2 -1 -1", "1"]], treeType),

  task("2026-41-nearest", tree, "BST 最近键与并列",
    "在非空严格二叉搜索树中，找出与 k 绝对差最小的所有键。按升序写入容量为 2 的 ans，返回键的个数。",
    "查找时间 O(h)，额外空间 O(1)", treeInput + "。末尾给 k（0 到 10000），只输出键",
    "int nearest(const Tree *root, int k, int ans[])",
    `    int lo = -1, hi = 10001;
    while (root) {
        if (root->key == k) { ans[0] = k; return 1; }
        if (root->key < k) { lo = root->key; root = root->right; }
        else { hi = root->key; root = root->left; }
    }
    int n = 0;
    if (lo >= 0 && (hi == 10001 || k - lo <= hi - k)) ans[n++] = lo;
    if (hi <= 10000 && (lo < 0 || hi - k <= k - lo)) ans[n++] = hi;
    return n;`,
    "沿查找路径保留当前最接近 k 的下界和上界。命中就立即返回，否则先排除缺失的一侧，再比较差值，平局保留两侧。",
    `${readTree}
    int k, ans[2] = {0};
    if (!root || scanf("%d", &k) != 1 || k < 0 || k > 10000) return 1;
    int count = nearest(root, k, ans);
    if (count < 1 || count > 2) return 1;
${printArray("ans", "count")}`,
    [["两侧等距", "5 2 -1 -1 9 -1 -1 7", "5 9"], ["命中", "5 2 -1 -1 9 -1 -1 2", "2"],
     ["只有上界", "8 -1 -1 0", "8"], ["只有下界", "0 -1 -1 10000", "0"],
     ["跨层更新", "3 -1 9 5 -1 -1 -1 6", "5"]], treeType),

  task("ds-quick", sort, "快速排序的一趟划分",
    "以首元素为枢轴。先从右向左找小于枢轴的元素填左坑，再从左向右找大于枢轴的元素填右坑，交替到相遇。放回枢轴并返回其下标。",
    "时间 O(n)，额外空间 O(1)", nonemptyArray + "。输出从 0 起的下标和划分后的数组",
    "int partitionOnce(int a[], int n)",
    `    int i = 0, j = n - 1, pivot = a[0];
    while (i < j) {
        while (i < j && a[j] >= pivot) --j;
        a[i] = a[j];
        while (i < j && a[i] <= pivot) ++i;
        a[j] = a[i];
    }
    a[i] = pivot;
    return i;`,
    "用一个临时变量保存枢轴。两侧扫描都要在相遇时停下，遇到相等的值也应移动下标，否则可能死循环。",
    `${readArray}
    if (!n) return 1;
    int p = partitionOnce(a, n);
    printf("%d ", p);
${printArray("a")}`,
    [["左右交替", "6 4 7 2 6 1 5", "2 1 2 4 6 7 5"], ["全相等", "3 3 3 3", "0 3 3 3"],
     ["最小枢轴", "3 1 2 3", "0 1 2 3"], ["最大枢轴", "4 4 3 2 1", "3 1 3 2 4"], ["单个数", "1 -1", "0 -1"]]),

  task("ds-merge", sort, "合并两个有序段",
    "数组的 [0, k) 和 [k, n) 两段各自非递减。把它们合并到 out，保留重复元素。相等时先取左段。",
    "时间 O(n)，除输出外额外空间 O(1)", nonemptyArray + "，最后给分界 k（0 ≤ k ≤ n）",
    "void mergeRuns(const int a[], int n, int k, int out[])",
    `    int i = 0, j = k, p = 0;
    while (i < k && j < n)
        out[p++] = a[i] <= a[j] ? a[i++] : a[j++];
    while (i < k) out[p++] = a[i++];
    while (j < n) out[p++] = a[j++];`,
    "每次只比较两个段的首个剩余元素。一个段先耗尽时，另一个段的剩余元素仍然有序。",
    `${readArray}
    int k, out[64] = {0};
    if (scanf("%d", &k) != 1 || k < 0 || k > n) return 1;
    mergeRuns(a, n, k, out);
${printArray("out")}`,
    [["交错", "5 1 4 7 2 3 3", "1 2 3 4 7"], ["相同元素", "4 1 1 1 2 2", "1 1 1 2"],
     ["空左段", "3 -5 -2 4 0", "-5 -2 4"], ["空右段", "2 6 7 2", "6 7"], ["右段更小", "3 7 8 -1 2", "-1 7 8"]]),

  task("ds-kmp-nextval", sort, "KMP 构造 next 数组",
    "为模式串 p 构造从 0 开始的 next 数组。next[0] = −1，next[i] 为 p[0..i−1] 的最长相等真前后缀长度。本题不做 nextval 优化。",
    "时间 O(m)，除输出外额外空间 O(1)", "长度 m 为 1 到 64 的小写英文字符串",
    "void buildNext(const char *p, int m, int next[])",
    `    int i = 0, j = -1;
    next[0] = -1;
    while (i + 1 < m) {
        if (j < 0 || p[i] == p[j]) { ++i; ++j; next[i] = j; }
        else j = next[j];
    }`,
    "i 指向待扩展的前缀末端。失配只回退 j，匹配后把新长度写到下一格。数组只写到 m−1。",
    `    char p[65];
    int n = 0, ans[64] = {0};
    if (scanf("%64s", p) != 1) return 1;
    while (p[n]) ++n;
    buildNext(p, n, ans);
${printArray("ans")}`,
    [["回退", "ababaca", "-1 0 0 1 2 3 0"], ["单字符", "a", "-1"], ["全同", "aaaa", "-1 0 1 2"],
     ["无重复", "abcd", "-1 0 0 0"], ["多次回退", "aabaaab", "-1 0 1 0 1 2 2"]]),

  task("ds-bfs", graph, "无权图最短距离",
    "用邻接矩阵 g 表示有向图，有边为 1。把 0 号顶点到各顶点的最短边数依次写入 dist。起点距离为 0，不可达填 −1。",
    "时间 O(n²)，额外空间 O(n)", graphInput,
    "void distances(int g[][32], int n, int dist[])",
    `    int q[32], front = 0, rear = 0;
    for (int i = 0; i < n; ++i) dist[i] = -1;
    dist[0] = 0;
    q[rear++] = 0;
    while (front < rear) {
        int u = q[front++];
        for (int v = 0; v < n; ++v)
            if (g[u][v] && dist[v] == -1) {
                dist[v] = dist[u] + 1;
                q[rear++] = v;
            }
    }`,
    "队列按距离逐层扩展。首次入队时就确定最短距离，避免同一顶点被多个前驱重复加入。",
    `${readGraph}
    int ans[32] = {0};
    distances(g, n, ans);
${printArray("ans")}`,
    [["两条路线", "5 5 0 1 1 2 0 2 2 3 1 3", "0 1 1 2 -1"], ["单点", "1 0", "0"],
     ["方向相反", "3 2 1 0 2 1", "0 -1 -1"], ["环", "3 3 0 1 1 2 2 0", "0 1 2"], ["自环", "2 2 0 0 0 1", "0 1"]]),

  task("ds-topo", graph, "有向图判环",
    "邻接矩阵 g 中的 1 表示有向边。若存在有向环返回 1，否则返回 0。注意与 0 号顶点不连通的部分。",
    "时间 O(n²)，额外空间 O(n)", graphInput,
    "int hasCycle(int g[][32], int n)",
    `${indegree}
    while (front < rear) {
        int u = q[front++];
        for (int v = 0; v < n; ++v)
            if (g[u][v] && --d[v] == 0) q[rear++] = v;
    }
    return front != n;`,
    "反复删除入度为零的顶点。若停止时仍有剩余顶点，沿剩余入边追溯一定会重复经过某个顶点。",
    `${readGraph}
    printf("%d", hasCycle(g, n));`,
    [["孤立环", "4 3 0 1 2 3 3 2", "1"], ["分叉无环", "3 2 0 1 0 2", "0"], ["自环", "1 1 0 0", "1"],
     ["无边", "4 0", "0"], ["汇合", "4 4 0 1 0 2 2 3 1 3", "0"]]),

  task("2024-41-topo", graph, "唯一拓扑序列",
    "有向图以邻接矩阵 g 存储，有边为 1。恰好存在一种拓扑序列时返回 1。存在多种序列或根本不存在时返回 0。",
    "时间 O(n²)，额外空间 O(n)", graphInput,
    "int uniqueOrder(int g[][32], int n)",
    `${indegree}
    for (int i = 0; i < n; ++i) {
        if (rear - front != 1) return 0;
        int u = q[front++];
        for (int v = 0; v < n; ++v)
            if (g[u][v] && --d[v] == 0) q[rear++] = v;
    }
    return 1;`,
    "每轮候选数必须恰好为 1。没有候选说明有环，候选多于一个说明顺序不唯一或其余部分有环。",
    `${readGraph}
    printf("%d", uniqueOrder(g, n));`,
    [["带跨边的链", "3 3 0 1 1 2 0 2", "1"], ["中途分叉", "3 2 0 1 0 2", "0"],
     ["消去后剩环", "3 3 0 1 1 2 2 1", "0"], ["单点", "1 0", "1"], ["两个起点", "3 2 0 2 1 2", "0"]]),

  task("x-dag", graph, "先修课程与最少学期",
    "g[u][v] 为 1 表示学完 u 后下学期才能选 v。每学期不限选课数。求修完全部课程所需的最少学期数，有环返回 −1。",
    "时间 O(n²)，额外空间 O(n)", graphInput,
    "int semesters(int g[][32], int n)",
    `${indegree}
    int term = 0;
    while (front < rear) {
        int end = rear;
        ++term;
        while (front < end) {
            int u = q[front++];
            for (int v = 0; v < n; ++v)
                if (g[u][v] && --d[v] == 0) q[rear++] = v;
        }
    }
    return front == n ? term : -1;`,
    "同一轮开始时可选的课程可以并行。记录这一批的队尾，新解锁的课程留到下一轮。",
    `${readGraph}
    printf("%d", semesters(g, n));`,
    [["汇合后继续", "4 3 0 2 1 2 2 3", "3"], ["全可并行", "4 0", "1"],
     ["环", "2 2 0 1 1 0", "-1"], ["单课", "1 0", "1"], ["长短链并存", "5 3 1 2 2 3 4 0", "3"]]),

  task("ds-window", scan, "长度为 k 的最大连续和",
    "返回恰好 k 个连续元素的最大和。不能选择空区间，即使所有元素都是负数。",
    "时间 O(n)，额外空间 O(1)", nonemptyArray + "，最后给 k。1 ≤ k ≤ n，元素绝对值不超过 10000",
    "int maxSum(const int a[], int n, int k)",
    `    int sum = 0;
    for (int i = 0; i < k; ++i) sum += a[i];
    int best = sum;
    for (int i = k; i < n; ++i) {
        sum += a[i] - a[i - k];
        if (sum > best) best = sum;
    }
    return best;`,
    "先用第一个合法窗口初始化最优解。每次右移只需加上进入窗口的元素，再减去离开的元素。",
    `${readArray}
    int k;
    if (scanf("%d", &k) != 1 || k < 1 || k > n) return 1;
    printf("%d", maxSum(a, n, k));`,
    [["中间最优", "5 1 -2 5 4 -7 2", "9"], ["全负", "4 -3 -2 -5 -6 2", "-5"],
     ["覆盖全部", "3 3 -2 5 3", "6"], ["末尾最优", "4 -1 2 3 7 2", "10"], ["单元素", "1 -6 1", "-6"]]),

  task("2025-41-suffix", scan, "后缀最大乘积",
    "对每个 i，将所有 a[i] × a[j] 中的最大值写入 ans[i]。允许 j = i，要求 i ≤ j < n。",
    "时间 O(n)，除输出外额外空间 O(1)", nonemptyArray + "，元素绝对值不超过 10000",
    "void maxProducts(const int a[], int n, int ans[])",
    `    int lo = a[n - 1], hi = a[n - 1];
    for (int i = n - 1; i >= 0; --i) {
        if (a[i] < lo) lo = a[i];
        if (a[i] > hi) hi = a[i];
        ans[i] = a[i] * (a[i] < 0 ? lo : hi);
    }`,
    "乘数为负时要找最小值。逆向扫描同时维护后缀最大值和最小值，先纳入当前位置，再计算乘积。",
    `${readArray}
    if (!n) return 1;
    int ans[64] = {0};
    maxProducts(a, n, ans);
${printArray("ans")}`,
    [["正负混合", "4 -2 3 -5 4", "10 12 25 16"], ["全负", "3 -3 -4 -1", "12 16 1"],
     ["单个负数", "1 -7", "49"], ["含零", "4 0 4 0 5", "0 20 0 25"], ["首项最大", "3 9 3 1", "81 9 1"]]),

  task("2027-41-window", scan, "最短覆盖区间",
    "数组的元素取自 0 到 m−1。求包含这 m 种值的最短连续区间长度。若不存在则返回 0。",
    "时间 O(n+m)，额外空间 O(m)", arrayInput + "，最后给 m（1 ≤ m ≤ 10）",
    "int minCover(const int a[], int n, int m)",
    `    int freq[10] = {0}, kinds = 0, left = 0, best = n + 1;
    for (int right = 0; right < n; ++right) {
        if (++freq[a[right]] == 1) ++kinds;
        while (kinds == m) {
            int len = right - left + 1;
            if (len < best) best = len;
            if (--freq[a[left++]] == 0) --kinds;
        }
    }
    return best > n ? 0 : best;`,
    "窗口右移时统计种类数，覆盖齐全就不断缩短左边。只有计数跨越 0 时才改变种类数。",
    `${readArray}
    int m;
    if (scanf("%d", &m) != 1 || m < 1 || m > 10) return 1;
    for (int i = 0; i < n; ++i) if (a[i] < 0 || a[i] >= m) return 1;
    printf("%d", minCover(a, n, m));`,
    [["重复在中间", "5 0 1 1 2 2 3", "4"], ["缺一种", "4 1 2 2 1 3", "0"], ["单种", "3 0 0 0 1", "1"],
     ["空序列", "0 2", "0"], ["末尾最短", "7 0 1 1 1 2 1 0 3", "3"]]),

  task("co-u03", system, "8 位加法的四个标志位",
    "将两个 8 位位模式相加。将结果低 8 位、零标志 ZF、符号位 SF、有符号溢出 OF、无符号进位 CF 依次写入 out 的五个位置。",
    "时间与额外空间均为 O(1)", "两个 0 到 255 的十进制整数，结果低 8 位按无符号数输出",
    "void flags(int a, int b, int out[])",
    `    int sum = a + b, r = sum & 255;
    out[0] = r;
    out[1] = (r == 0);
    out[2] = r >> 7;
    out[3] = ((a >> 7) == (b >> 7) && (r >> 7) != (a >> 7));
    out[4] = sum > 255;`,
    "先用足够宽的整数计算和，再取低八位。两个同号数相加变号才是有符号溢出，最高位向外进位单独看 CF。",
    `    int a, b, ans[5] = {0};
    if (scanf("%d%d", &a, &b) != 2 || a < 0 || a > 255 || b < 0 || b > 255) return 1;
    flags(a, b, ans);
${printArray("ans", "5")}`,
    [["正溢出", "127 1", "128 0 1 1 0"], ["进位归零", "255 1", "0 1 0 0 1"],
     ["负溢出", "128 128", "0 1 0 1 1"], ["异号", "192 12", "204 0 1 0 0"], ["零", "0 0", "0 1 0 0 0"]]),

  task("os-u14", system, "FIFO 缺页次数",
    "初始 k 个页框全空。依次访问 a 中的页号，满时淘汰最早装入的页。返回总缺页次数，首次装入也算缺页。",
    "时间 O(nk)，额外空间 O(k)", pageInput,
    "int faults(const int a[], int n, int k)",
    `    int frame[8], used = 0, next = 0, miss = 0;
    for (int i = 0; i < n; ++i) {
        int j = 0;
        while (j < used && frame[j] != a[i]) ++j;
        if (j < used) continue;
        ++miss;
        frame[next] = a[i];
        next = (next + 1) % k;
        if (used < k) ++used;
    }
    return miss;`,
    "环形指针只在缺页时移动。命中不会刷新装入时间，页框还没装满时同样要累计缺页。",
    pageDriver, pageCases),

  task("os-u15", system, "LRU 缺页次数",
    "初始 k 个页框全空。依次访问 a 中的页号，满时淘汰最近一次访问距今最久的页。返回总缺页次数，首次装入也算缺页。",
    "时间 O(nk)，额外空间 O(k)", pageInput,
    "int faults(const int a[], int n, int k)",
    `    int frame[8], last[8], used = 0, miss = 0;
    for (int i = 0; i < n; ++i) {
        int j = 0;
        while (j < used && frame[j] != a[i]) ++j;
        if (j == used) {
            ++miss;
            if (used < k) ++used;
            else {
                j = 0;
                for (int t = 1; t < k; ++t)
                    if (last[t] < last[j]) j = t;
            }
            frame[j] = a[i];
        }
        last[j] = i;
    }
    return miss;`,
    "用访问下标作时间戳，每次命中也要更新。满时替换时间戳最小的页，首次装入直接使用空位。",
    pageDriver, [
      ["命中后再次置换", "6 1 2 1 3 1 2 2", "4"],
      ...pageCases.slice(1, 4),
      ["经典引用串", "12 1 2 3 4 1 2 5 1 2 3 4 5 3", "10"],
    ]),

  task("cn-u01", system, "信道速率的双重限制",
    "给定带宽 W（Hz）、信号电平数 M 和线性信噪比 snr。分别算出奈奎斯特、香农两种上限，返回同时满足两者的最大比特率，单位 bit/s。",
    "可用 log2，返回 double", "W、M、snr 均为正整数，M ≥ 2。snr 未换算成 dB，输出自动保留两位小数",
    "double bitRate(int W, int M, int snr)",
    `    double a = 2.0 * W * log2(M);
    double b = W * log2(1.0 + snr);
    return a < b ? a : b;`,
    "奈奎斯特上限为 2W log₂M，香农上限为 W log₂(1+S/N)。两项都不能超过，所以选择较小值。题目给的是线性比，不能再做分贝换算。",
    `    int w, m, snr;
    if (scanf("%d%d%d", &w, &m, &snr) != 3 || w <= 0 || m < 2 || snr <= 0) return 1;
    printf("%.2f", bitRate(w, m, snr));`,
    [["香农限制", "4000 16 15", "16000.00"], ["电平数限制", "3000 2 63", "6000.00"],
     ["两者相等", "2000 4 15", "8000.00"], ["非整数对数", "1000 4 9", "3321.93"],
     ["低信噪比", "800 8 1", "800.00"]], "#include <math.h>"),
];

export const handById = new Map(handTasks.map((t) => [t.id, t]));
export const handGroups = [...new Set(handTasks.map((t) => t.group))];
