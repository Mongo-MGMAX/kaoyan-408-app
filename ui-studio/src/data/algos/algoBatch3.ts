import { type Lab } from "../practical";

const btreePre =
  "#include <stdio.h>\n#include <stdlib.h>\ntypedef struct Node { int data; struct Node *left, *right; } Node, *BTree;\n";

const btreeReadDriver = String.raw`static Node drv_pool[2048];
static int drv_top = 0;
static BTree drv_readTree(void) {
    char tok[32];
    if (scanf("%31s", tok) != 1 || tok[0] == '#') return NULL;
    if (drv_top >= 2048) exit(1);
    BTree p = &drv_pool[drv_top++];
    p->data = (int)strtoll(tok, NULL, 10);
    p->left = drv_readTree();
    p->right = drv_readTree();
    return p;
}`;

export const ALGO_BATCH_3: Lab[] = [
  {
    id: "algo-29",
    title: "二叉树带权路径长度 WPL",
    word: "return",
    prompt:
      "给定一棵以二叉链表存储的二叉树，结点含非负整型权值 weight（0 ≤ 结点数 ≤ 1000）。带权路径长度 WPL 定义为所有叶结点的「权值 × 根到该叶结点的边数（深度，根深度为 0）」之和；空树或仅含根结点时 WPL 为 0。非叶结点的 weight 不计入 WPL，结果可能超过 32 位有符号整数。输入为扩展先序遍历序列（# 表示空树）。请写出设计思想、函数实现及复杂度分析。",
    question: "根结点权 10，左右孩子均为叶结点，权值分别为 3 和 4，WPL 是多少？",
    right: "7",
    wrong: "17",
    anchor: "!p->left && !p->right",
    why: "只有叶结点对 WPL 有贡献，根结点深度为 0。自顶向下先序遍历携带当前深度 depth，遇到左右指针皆空的叶结点累加 (long long)weight * depth，递归前先强转 64 位防止乘积溢出。",
    task: "分别测试空树、单结点树、非叶结点含非零权值以及大权值深层叶结点，验证 64 位累加。",
    cost: "每个结点恰好访问一次，时间 O(n)；递归栈空间 O(h)，最坏退化为链时为 O(n)。",
    pre: "#include <stdio.h>\n#include <stdlib.h>\ntypedef struct BiNode { int weight; struct BiNode *left, *right; } BiNode, *BiTree;\n",
    stub: "long long calcWPL(BiTree root)",
    solution: String.raw`static long long wplDfs(BiTree p, int depth) {
    if (!p) return 0;
    if (!p->left && !p->right) return (long long)p->weight * depth;
    return wplDfs(p->left, depth + 1) + wplDfs(p->right, depth + 1);
}
long long calcWPL(BiTree root) {
    return wplDfs(root, 0);
}`,
    driver: String.raw`
static BiNode drv_pool[2048];
static int drv_top = 0;
static BiTree drv_readTree(void) {
    char tok[32];
    if (scanf("%31s", tok) != 1 || tok[0] == '#') return NULL;
    if (drv_top >= 2048) exit(1);
    BiTree p = &drv_pool[drv_top++];
    p->weight = (int)strtoll(tok, NULL, 10);
    p->left = drv_readTree();
    p->right = drv_readTree();
    return p;
}
int main(void) {
    BiTree root = drv_readTree();
    printf("%lld\n", calcWPL(root));
    return 0;
}`,
    cases: [
      ["0 0 5 # # 7 # # 0 2 # # 0 3 # # 4 # #", "49"],
      ["#", "0"],
      ["100 # #", "0"],
      ["10 20 3 # # # 30 # 4 # #", "14"],
      ["0 0 0 0 15 # # # # # #", "60"],
      ["0 0 0 1000000000 # # # # 0 0 1000000000 # # # #", "6000000000"],
    ],
  },
  {
    id: "algo-30",
    title: "顺序存储二叉树的 BST 判定",
    word: "if",
    prompt:
      "一棵非负整数键二叉树按完全二叉树编号顺序存于数组 SqBiTNode[0..ElemNum-1] 中（0 ≤ ElemNum ≤ 1024），-1 表示该位置无结点，输入保证空结点下方无非空结点。判定该二叉树是否为严格二叉搜索树（左子树全部关键字严格小于根，右子树全部关键字严格大于根，空树视为合法），是则返回 1，否则返回 0。输入 n 及 n 个整数，驱动程序输出 1 或 0。写出思路、函数及复杂度。",
    question: "根为 40，左孩子 25，25 的右孩子为 45，这棵树是 BST 吗？",
    right: "不是",
    wrong: "是",
    anchor: "val <= lo || val >= hi",
    why: "仅检查父子大小关系会漏掉跨层越界（如左子树中的右后代大于祖先）。递归时传递开区间上下界 (lo, hi)（初始 LLONG_MIN, LLONG_MAX），左子树收紧上界、右子树收紧下界，即可在一次遍历内完成全局判定。",
    task: "构造「父子局部有序但跨祖先越界」、含重复关键字及右斜稀疏存储的测试序列。",
    cost: "每个有效结点访问一次，时间 O(n)；递归栈空间 O(h)，其中 n ≤ ElemNum。",
    pre: "#include <stdio.h>\n#include <limits.h>\n#define MAX_SIZE 1024\ntypedef struct { int SqBiTNode[MAX_SIZE]; int ElemNum; } SqBiTree;\n",
    stub: "int isSqBST(const SqBiTree *T)",
    solution: String.raw`static int checkBST(const SqBiTree *T, int i, long long lo, long long hi) {
    if (i >= T->ElemNum || T->SqBiTNode[i] == -1) return 1;
    long long val = T->SqBiTNode[i];
    if (val <= lo || val >= hi) return 0;
    return checkBST(T, 2 * i + 1, lo, val) && checkBST(T, 2 * i + 2, val, hi);
}
int isSqBST(const SqBiTree *T) {
    return checkBST(T, 0, LLONG_MIN, LLONG_MAX);
}`,
    driver: String.raw`
int main(void) {
    static SqBiTree T;
    if (scanf("%d", &T.ElemNum) != 1 || T.ElemNum < 0 || T.ElemNum > MAX_SIZE) return 1;
    for (int i = 0; i < T.ElemNum; ++i)
        if (scanf("%d", &T.SqBiTNode[i]) != 1) return 1;
    printf("%d\n", isSqBST(&T));
    return 0;
}`,
    cases: [
      ["10\n40 25 60 -1 30 -1 80 -1 -1 27", "1"],
      ["7\n40 25 60 10 45 50 80", "0"],
      ["3\n10 10 20", "0"],
      ["1\n-1", "1"],
      ["3\n100 0 2147483647", "1"],
      ["15\n5 -1 10 -1 -1 -1 20 -1 -1 -1 -1 -1 -1 -1 30", "1"],
    ],
  },
  {
    id: "algo-31",
    title: "后序一次遍历判定 AVL 并求树高",
    word: "return",
    prompt:
      "给定一棵链式二叉树（0 ≤ n ≤ 1000），本题仅检验平衡二叉树的高度平衡条件：任意结点的左右子树高度差绝对值不超过 1（不校验关键字大小顺序）。请设计 O(n) 的一次后序遍历算法 checkAVL：若整棵树平衡，返回树的高度（空树高度为 0，单结点高度为 1）；若存在任一失衡结点，返回 -1。输入为扩展先序序列（# 表空）。写出设计思想、函数和复杂度。",
    question: "先求高度再递归判平衡的两重递归写法，最坏时间复杂度是多少？",
    right: "O(n²)",
    wrong: "O(n)",
    anchor: "diff < -1 || diff > 1",
    why: "自顶向下重复求子树高度会在退化树上达到 O(n²)。改为自底向上后序遍历，用返回值同时承载「是否失衡（-1）」与「当前树高（≥0）」，任一子树返回 -1 即剪枝上传。",
    task: "构造「根结点左右高度差为 1，但左子树内部已失衡」的反例以及 7 结点最小高度 4 的 AVL 树。",
    cost: "每个结点最多访问一次，时间 O(n)；递归栈空间 O(h)，平衡时为 O(log n)，最坏退化为 O(n)。",
    pre: btreePre,
    stub: "int checkAVL(BTree root)",
    solution: String.raw`int checkAVL(BTree root) {
    if (!root) return 0;
    int lh = checkAVL(root->left);
    if (lh < 0) return -1;
    int rh = checkAVL(root->right);
    if (rh < 0) return -1;
    int diff = lh - rh;
    if (diff < -1 || diff > 1) return -1;
    return (lh > rh ? lh : rh) + 1;
}`,
    driver:
      "\n" +
      btreeReadDriver +
      String.raw`
int main(void) {
    BTree root = drv_readTree();
    printf("%d\n", checkAVL(root));
    return 0;
}`,
    cases: [
      ["1 2 4 # # # 3 5 # # 6 # #", "3"],
      ["#", "0"],
      ["10 # #", "1"],
      ["1 2 3 4 # # # # 5 6 # # #", "-1"],
      ["1 2 4 7 # # # 5 # # 3 6 # # #", "4"],
      ["1 # 2 # 3 # #", "-1"],
    ],
  },
  {
    id: "algo-32",
    title: "完全二叉树判定（层序空结点检查）",
    word: "while",
    prompt:
      "给定一棵链式二叉树（0 ≤ n ≤ 1000），判定它是否为完全二叉树（除最后一层外每层满结点，且最后一层结点全部靠左连续排列；空树视为完全二叉树）。是则返回 1，否则返回 0。输入为扩展先序序列（# 表空），驱动程序输出 1 或 0。请写出设计思想、函数实现与时空复杂度。",
    question: "层序遍历将空指针也入队时，完全二叉树出队序列有何特征？",
    right: "首次遇到空指针后不会再出现非空结点",
    wrong: "所有结点要么有两个孩子要么无孩子",
    anchor: "seenNull = 1",
    why: "将每个出队非空结点的左右孩子（含 NULL）依次入队。完全二叉树的非空结点在层序编号中严格连续，因此一旦出队遇到 NULL，后续若再出队非空结点就存在编号空洞。",
    task: "测试「有右无左」、「左兄弟缺右孩子但右兄弟有左孩子」以及深层缺口三类典型反例。",
    cost: "每个结点及其空孩子最多入队出队一次，时间 O(n)；队列空间 O(n)。",
    pre: btreePre,
    stub: "int isCompleteTree(BTree root)",
    solution: String.raw`int isCompleteTree(BTree root) {
    if (!root) return 1;
    BTree q[2048];
    int head = 0, tail = 0, seenNull = 0;
    q[tail++] = root;
    while (head < tail) {
        BTree p = q[head++];
        if (!p) {
            seenNull = 1;
        } else {
            if (seenNull) return 0;
            q[tail++] = p->left;
            q[tail++] = p->right;
        }
    }
    return 1;
}`,
    driver:
      "\n" +
      btreeReadDriver +
      String.raw`
int main(void) {
    BTree root = drv_readTree();
    printf("%d\n", isCompleteTree(root));
    return 0;
}`,
    cases: [
      ["1 2 4 # # 5 # # 3 6 # # #", "1"],
      ["#", "1"],
      ["7 # #", "1"],
      ["1 2 # 4 # # 3 # #", "0"],
      ["1 2 4 # # # 3 6 # # #", "0"],
      ["1 2 4 8 # # # 5 # # 3 # #", "0"],
    ],
  },
  {
    id: "algo-33",
    title: "二叉树最大宽度（层序分界）",
    word: "while",
    prompt:
      "给定一棵链式二叉树（0 ≤ n ≤ 1000），求其最大宽度——即各层中非空结点个数的最大值（空树返回 0）。输入为扩展先序序列（# 表空），驱动程序输出最大宽度。请写出层序分界算法的设计思想、函数及复杂度。",
    question: "层序遍历每进入新的一层时，当前层的结点个数等于什么？",
    right: "此刻队列中的元素个数 tail - head",
    wrong: "当前队列中最后一个元素的编号",
    anchor: "int sz = tail - head",
    why: "每一轮外层循环开始时，队列里恰好只存放当前这一层的全部非空结点。先锁存本层结点数 sz = tail - head 更新最大值，再恰好弹出 sz 个结点并把它们的非空孩子压入队尾作为下一层。",
    task: "测试最宽层出现在中间层而非最底层、全单支退化树以及空树输入。",
    cost: "每个结点入队出队各一次，时间 O(n)；队列最多同时保存一层结点，辅助空间 O(n)。",
    pre: btreePre,
    stub: "int maxWidth(BTree root)",
    solution: String.raw`int maxWidth(BTree root) {
    if (!root) return 0;
    BTree q[1024];
    int head = 0, tail = 0, best = 0;
    q[tail++] = root;
    while (head < tail) {
        int sz = tail - head;
        if (sz > best) best = sz;
        for (int i = 0; i < sz; ++i) {
            BTree p = q[head++];
            if (p->left) q[tail++] = p->left;
            if (p->right) q[tail++] = p->right;
        }
    }
    return best;
}`,
    driver:
      "\n" +
      btreeReadDriver +
      String.raw`
int main(void) {
    BTree root = drv_readTree();
    printf("%d\n", maxWidth(root));
    return 0;
}`,
    cases: [
      ["1 2 4 8 # # # 5 # # 3 6 # # 7 # 9 # #", "4"],
      ["#", "0"],
      ["42 # #", "1"],
      ["1 2 3 4 5 # # # # # #", "1"],
      ["1 2 4 # # 5 7 # # # 3 # 6 # #", "3"],
      ["1 2 4 8 # # 9 # # 5 10 # # # 3 6 # 11 # # 7 12 # # #", "5"],
    ],
  },
  {
    id: "algo-34",
    title: "二叉树两结点的最近公共祖先 LCA",
    word: "return",
    prompt:
      "给定一棵普通链式二叉树（非 BST，1 ≤ n ≤ 1000），所有结点 data 互不相同。已知目标值 p 与 q 均存在于树中（允许 p == q，也允许其中一个是另一个的祖先；规定结点自身是自己的祖先），返回指向它们最近公共祖先的指针。输入第一行为 p q，第二行为扩展先序序列（# 表空），驱动程序输出祖先的 data。写出思想、函数与复杂度。",
    question: "若当前根结点既非 p 也非 q，左右子树递归查找分别返回非空指针 L 和 R，则 LCA 是谁？",
    right: "当前根结点 root",
    wrong: "指针 L 所指结点",
    anchor: "if (L && R) return root;",
    why: "后序递归在子树中寻找 p 或 q：命中目标或空树立即返回。若左右子树各返回一个非空结果，说明 p、q 分布于当前根两侧，当前根即为 LCA；若仅一侧非空，则把该侧结果向上透传。",
    task: "测试两结点分属根两侧、同在左子树、一方为另一方祖先、以及 p == q 四种情形。",
    cost: "每个结点最多访问一次，时间 O(n)；递归栈空间 O(h)，最坏退化为 O(n)。",
    pre: btreePre,
    stub: "BTree findLCA(BTree root, int p, int q)",
    solution: String.raw`BTree findLCA(BTree root, int p, int q) {
    if (!root || root->data == p || root->data == q) return root;
    BTree L = findLCA(root->left, p, q);
    BTree R = findLCA(root->right, p, q);
    if (L && R) return root;
    return L ? L : R;
}`,
    driver:
      "\n" +
      btreeReadDriver +
      String.raw`
int main(void) {
    int p, q;
    if (scanf("%d%d", &p, &q) != 2) return 1;
    BTree root = drv_readTree();
    BTree ans = findLCA(root, p, q);
    if (!ans) return 2;
    printf("%d\n", ans->data);
    return 0;
}`,
    cases: [
      ["4 7\n1 2 4 # # 5 # # 3 6 # # 7 # #", "1"],
      ["4 5\n1 2 4 # # 5 # # 3 6 # # 7 # #", "2"],
      ["2 8\n1 2 4 8 # # # 5 # # 3 # #", "2"],
      ["-5 -5\n-5 # #", "-5"],
      ["-10 20\n0 -2 -10 # # 20 # # 5 # #", "-2"],
      ["3 5\n1 2 3 4 5 # # # # # #", "3"],
    ],
  },
  {
    id: "algo-35",
    title: "二叉树的最大路径长度（树的直径）",
    word: "return",
    prompt:
      "给定一棵链式二叉树（0 ≤ n ≤ 1000），求树中任意两个结点之间简单路径的最大长度（按经过的边数计，该路径不一定经过根结点；空树与单结点树直径为 0）。请设计时间复杂度 O(n) 的后序遍历算法。输入为扩展先序序列（# 表空），驱动程序输出最大路径边数。写出设计思想、函数及复杂度。",
    question: "树中任意两结点间的最长路径一定经过整棵树的根结点吗？",
    right: "不一定，可能完全落在某棵子树内部",
    wrong: "一定经过根结点",
    anchor: "if (lh + rh > *best) *best = lh + rh;",
    why: "任意路径必有唯一的最高拐点结点 p。后序遍历返回以 p 为根的子树高度（按结点数计，空树 0），则经过 p 的最长路径边数恰为左子树高 lh 与右子树高 rh 之和，遍历每个结点顺便更新全局最优值即可。",
    task: "构造「根无右子树，而左孩子左右分支都很深」的用例，验证不过根的最长路径。",
    cost: "一次后序遍历同步计算树高与直径，时间 O(n)；递归栈空间 O(h)，最坏退化为 O(n)。",
    pre: btreePre,
    stub: "int treeDiameter(BTree root)",
    solution: String.raw`static int diamDfs(BTree p, int *best) {
    if (!p) return 0;
    int lh = diamDfs(p->left, best);
    int rh = diamDfs(p->right, best);
    if (lh + rh > *best) *best = lh + rh;
    return (lh > rh ? lh : rh) + 1;
}
int treeDiameter(BTree root) {
    int best = 0;
    diamDfs(root, &best);
    return best;
}`,
    driver:
      "\n" +
      btreeReadDriver +
      String.raw`
int main(void) {
    BTree root = drv_readTree();
    printf("%d\n", treeDiameter(root));
    return 0;
}`,
    cases: [
      ["1 2 4 # # 5 # # 3 # #", "3"],
      ["#", "0"],
      ["9 # #", "0"],
      ["1 2 3 4 5 # # # # 6 # 7 # 8 # # #", "6"],
      ["1 # 2 # 3 # 4 # 5 # #", "4"],
      ["1 2 # # #", "1"],
    ],
  },
  {
    id: "algo-36",
    title: "BST 中查找第 k 小的关键字",
    word: "while",
    prompt:
      "给定一棵严格二叉搜索树（0 ≤ n ≤ 1000，关键字为互异的 32 位有符号整数）和整数 k，返回指向第 k 小结点的指针（1-based）；若树为空、k ≤ 0 或 k > n 则返回 NULL。输入第一行 n k，第二行 n 个互异整数按序插入建树；驱动程序在找到时输出该关键字，否则输出 NONE。请写出思路、函数及复杂度（并对比增设子树规模域的思路）。",
    question: "在不含子树规模域的 BST 中用中序遍历找第 k 小结点，最优可在访问多少结点后提前终止？",
    right: "O(h + k)",
    wrong: "必须遍历全部 n 个结点",
    anchor: "if (--k == 0) return p;",
    why: "BST 的中序遍历严格按关键字递增。用显式栈做迭代中序遍历，每弹出一个结点将 k 减 1，k 归零立即返回，不必遍历剩余右半部分；若结点额外维护子树规模 count，则每次查找可进一步降至 O(h)。",
    task: "分别测试 k = 1、k = n、k > n、空树以及退化为右斜链的 BST。",
    cost: "仅访问从根到最左的路径及前 k 个中序结点，时间 O(h + k)（最坏 O(n)），显式栈空间 O(h)。",
    pre: "#include <stdio.h>\ntypedef struct Node { int data; struct Node *left, *right; } Node, *BTree;\n",
    stub: "BTree kthSmallest(BTree root, int k)",
    solution: String.raw`BTree kthSmallest(BTree root, int k) {
    if (k <= 0) return NULL;
    BTree st[1024];
    int top = 0;
    BTree p = root;
    while (p || top) {
        while (p) {
            st[top++] = p;
            p = p->left;
        }
        p = st[--top];
        if (--k == 0) return p;
        p = p->right;
    }
    return NULL;
}`,
    driver: String.raw`
int main(void) {
    static Node nodes[1000];
    int n, k;
    if (scanf("%d%d", &n, &k) != 2 || n < 0 || n > 1000) return 1;
    BTree root = NULL;
    for (int i = 0; i < n; ++i) {
        if (scanf("%d", &nodes[i].data) != 1) return 1;
        BTree *p = &root;
        while (*p) {
            if (nodes[i].data == (*p)->data) return 1;
            p = nodes[i].data < (*p)->data ? &(*p)->left : &(*p)->right;
        }
        *p = &nodes[i];
    }
    BTree ans = kthSmallest(root, k);
    if (!ans) puts("NONE");
    else printf("%d\n", ans->data);
    return 0;
}`,
    cases: [
      ["7 4\n50 30 70 20 40 60 80", "50"],
      ["5 1\n10 -5 20 -100 0", "-100"],
      ["5 5\n10 -5 20 -100 0", "20"],
      ["3 4\n5 2 8", "NONE"],
      ["0 1", "NONE"],
      ["6 5\n1 2 3 4 5 6", "5"],
    ],
  },
  {
    id: "algo-37",
    title: "由先序与中序序列重建二叉树并后序输出",
    word: "while",
    prompt:
      "给定某二叉树（0 ≤ n ≤ 1000，关键字互异）的先序序列 pre[0..n-1] 和中序序列 in[0..n-1]，动态分配结点（malloc）重建该二叉链表并返回根指针（n = 0 返回 NULL）。输入 n 及两行各 n 个整数，驱动程序对返回的二叉树执行后序遍历输出（空树输出 EMPTY）并释放内存。请写出设计思想、函数与复杂度。",
    question: "先序首元素在中序序列中的下标为 k，则右子树在先序序列中的起始偏移是多少？",
    right: "k + 1",
    wrong: "k",
    anchor: "root->right = buildTree(pre + 1 + k, in + k + 1, n - 1 - k);",
    why: "先序首元素 pre[0] 必是当前子树根；在中序数组中定位到下标 k，其左侧恰有 k 个结点属于左子树，右侧 n - 1 - k 个结点属于右子树。据此切分两段区间递归建树即可。",
    task: "测试空树、单结点树、全左斜（中序恰为先序逆序）与全右斜（中序等于先序）的序列。",
    cost: "在中序数组线性找根时平均 O(n log n)、退化链时 O(n²)（若配哈希表定位根则时间 O(n)）；建树与递归栈空间 O(n)。",
    pre: btreePre,
    stub: "BTree buildTree(const int pre[], const int in[], int n)",
    solution: String.raw`BTree buildTree(const int pre[], const int in[], int n) {
    if (n <= 0) return NULL;
    int rootVal = pre[0], k = 0;
    while (k < n && in[k] != rootVal) k++;
    Node *root = (Node *)malloc(sizeof(Node));
    if (!root) exit(1);
    root->data = rootVal;
    root->left = buildTree(pre + 1, in, k);
    root->right = buildTree(pre + 1 + k, in + k + 1, n - 1 - k);
    return root;
}`,
    driver: String.raw`
static void drv_post(BTree p, int *first) {
    if (!p) return;
    drv_post(p->left, first);
    drv_post(p->right, first);
    if (!*first) putchar(' ');
    *first = 0;
    printf("%d", p->data);
}
static void drv_free(BTree p) {
    if (!p) return;
    drv_free(p->left);
    drv_free(p->right);
    free(p);
}
int main(void) {
    int n, pre[1000], in[1000];
    if (scanf("%d", &n) != 1 || n < 0 || n > 1000) return 1;
    for (int i = 0; i < n; ++i) if (scanf("%d", &pre[i]) != 1) return 1;
    for (int i = 0; i < n; ++i) if (scanf("%d", &in[i]) != 1) return 1;
    BTree root = buildTree(pre, in, n);
    if (n == 0) {
        if (root != NULL) return 2;
        puts("EMPTY");
        return 0;
    }
    int first = 1;
    drv_post(root, &first);
    putchar('\n');
    drv_free(root);
    return 0;
}`,
    cases: [
      ["7\n1 2 4 5 3 6 7\n4 2 5 1 6 3 7", "4 5 2 6 7 3 1"],
      ["0", "EMPTY"],
      ["1\n99\n99", "99"],
      ["5\n1 2 3 4 5\n5 4 3 2 1", "5 4 3 2 1"],
      ["5\n1 2 3 4 5\n1 2 3 4 5", "5 4 3 2 1"],
      ["7\n-1 2 -4 5 6 3 -7\n-4 2 6 5 -1 3 -7", "-4 6 5 2 -7 3 -1"],
    ],
  },
  {
    id: "algo-38",
    title: "孩子兄弟表示法森林的叶数与树棵数",
    word: "for",
    prompt:
      "一棵森林采用孩子兄弟表示法（firstchild 指向首个孩子，nextsibling 指向右兄弟，各棵树的根通过 nextsibling 串联）。请统计森林中的叶子结点总数并写入 *leaves，同时统计森林中树的棵数并写入 *trees（空森林均写 0）。输入结点数 n（0 ≤ n ≤ 1000，根为 1 号），随后 n 行依次给出 1..n 号结点的 firstchild 和 nextsibling 编号（0 表空），驱动程序输出「叶数 树棵数」。写出思路、函数及复杂度。",
    question: "孩子兄弟表示法中，原森林的叶子结点对应哪种指针特征？",
    right: "firstchild 为空（不论 nextsibling 是否为空）",
    wrong: "firstchild 与 nextsibling 必须同时为空",
    anchor: "!p->firstchild",
    why: "结点无孩子即 firstchild == NULL，就是原森林中的叶结点，即便它还有右兄弟也不能漏计；而森林中每棵树的根沿着首根的 nextsibling 链串联，顺链计数即得树的棵数。",
    task: "测试空森林、全孤立单结点森林、单链深树及多棵混合森林，区分二叉树叶与森林叶。",
    cost: "统计叶数遍历全部结点 O(n)，沿顶层右兄弟链求树棵数 O(t) ≤ O(n)，总时间 O(n)；递归栈空间 O(n)。",
    pre: "#include <stdio.h>\ntypedef struct CSNode { int data; struct CSNode *firstchild, *nextsibling; } CSNode, *CSTree;\n",
    stub: "void countForest(CSTree root, int *leaves, int *trees)",
    solution: String.raw`static int countLeaves(CSTree p) {
    if (!p) return 0;
    if (!p->firstchild) return 1 + countLeaves(p->nextsibling);
    return countLeaves(p->firstchild) + countLeaves(p->nextsibling);
}
void countForest(CSTree root, int *leaves, int *trees) {
    int t = 0;
    for (CSTree p = root; p; p = p->nextsibling) t++;
    *trees = t;
    *leaves = countLeaves(root);
}`,
    driver: String.raw`
int main(void) {
    static CSNode nodes[1005];
    int n;
    if (scanf("%d", &n) != 1 || n < 0 || n > 1000) return 1;
    for (int i = 1; i <= n; ++i) {
        int fc, ns;
        if (scanf("%d%d", &fc, &ns) != 2 || fc < 0 || fc > n || ns < 0 || ns > n) return 1;
        nodes[i].data = i;
        nodes[i].firstchild = fc ? &nodes[fc] : NULL;
        nodes[i].nextsibling = ns ? &nodes[ns] : NULL;
    }
    int leaves = -1, trees = -1;
    countForest(n ? &nodes[1] : NULL, &leaves, &trees);
    printf("%d %d\n", leaves, trees);
    return 0;
}`,
    cases: [
      ["8\n2 6\n5 3\n0 4\n0 0\n0 0\n7 0\n0 8\n0 0", "5 2"],
      ["0", "0 0"],
      ["1\n0 0", "1 1"],
      ["4\n0 2\n0 3\n0 4\n0 0", "4 4"],
      ["4\n2 0\n3 0\n4 0\n0 0", "1 1"],
      ["9\n0 2\n3 6\n0 4\n0 5\n0 0\n7 0\n8 0\n0 9\n0 0", "6 3"],
    ],
  },
  {
    id: "algo-39",
    title: "数组小根堆性质判定",
    word: "for",
    prompt:
      "给定 0 起始下标的整型数组 a[0..n-1]（0 ≤ n ≤ 10000），判定其是否满足小根堆性质：对每个结点 i，若左孩子 2i+1 存在则 a[i] ≤ a[2i+1]，若右孩子 2i+2 存在则 a[i] ≤ a[2i+2]（允许相等；空数组和单元素数组视为合法）。满足返回 1，否则返回 0。输入 n 与 n 个整数，驱动程序输出 1 或 0。写出思路、函数及复杂度。",
    question: "0-based 长度为 6 的数组，最后一个非叶结点的下标及其孩子下标分别是？",
    right: "下标 2，仅有左孩子 5",
    wrong: "下标 3，无孩子",
    anchor: "if (r < n && a[i] > a[r]) return 0;",
    why: "0-based 完全二叉树中，下标 0 到 ⌊n/2⌋-1 是全部分支结点，其余均为叶结点无需检查。注意 n 为偶数时最后一个分支结点只有左孩子没有右孩子，访问右孩子前必须检查 r < n，直接用 > 比较避免做差溢出。",
    task: "测试「未全局有序但合法的小根堆」、偶数长度最后一个单左孩子违规以及极值比较。",
    cost: "仅检查 ⌊n/2⌋ 个非叶结点，每个至多两次比较，时间 O(n)，辅助空间 O(1)。",
    pre: "#include <stdio.h>\n",
    stub: "int isMinHeap(const int a[], int n)",
    solution: String.raw`int isMinHeap(const int a[], int n) {
    for (int i = 0; i <= n / 2 - 1; ++i) {
        int l = 2 * i + 1;
        int r = 2 * i + 2;
        if (l < n && a[i] > a[l]) return 0;
        if (r < n && a[i] > a[r]) return 0;
    }
    return 1;
}`,
    driver: String.raw`
int main(void) {
    static int a[10000];
    int n;
    if (scanf("%d", &n) != 1 || n < 0 || n > 10000) return 1;
    for (int i = 0; i < n; ++i) if (scanf("%d", &a[i]) != 1) return 1;
    printf("%d\n", isMinHeap(a, n));
    return 0;
}`,
    cases: [
      ["7\n1 3 2 7 4 5 6", "1"],
      ["6\n1 2 5 4 3 4", "0"],
      ["7\n1 2 3 4 5 6 2", "0"],
      ["5\n-5 -5 -5 -5 -5", "1"],
      ["0", "1"],
      ["2\n2147483647 -2147483648", "0"],
    ],
  },
  {
    id: "algo-40",
    title: "海量数据流 Top-K 最小元素（大根堆）",
    word: "while",
    prompt:
      "给定长度为 n 的整数序列 a[0..n-1]（1 ≤ n ≤ 50000）与整数 k（1 ≤ k ≤ n 且 k ≤ 1000），找出其中最小的 k 个元素（重复元素保留），并按非递减序写入 out[0..k-1]。要求维护大小为 k 的大根堆以达到 O(n log k) 时间与 O(k) 堆空间，不得对整个数组排序。输入 n k 及 n 个整数，驱动程序输出升序结果。写出思路、函数及复杂度。",
    question: "求海量数据中最小的 k 个数时，应当维护哪种大小为 k 的堆？",
    right: "大根堆（堆顶淘汰当前第 k 小）",
    wrong: "小根堆（堆顶是全局最小值）",
    anchor: "if (a[i] < out[0])",
    why: "取前 k 个数原地建大根堆，堆顶 out[0] 即候选集里最大的「守门员」。扫描后续元素时，只有严格小于 out[0] 才有资格替换堆顶并下滤。扫完后再对 out[0..k-1] 做一次原地堆排序即可升序输出。",
    task: "测试 k = 1、k = n、含大量相等临界元素以及严格逆序流（每次都触发替换）。",
    cost: "建堆 O(k)，流式替换 O((n - k) log k)，最后堆排序 O(k log k)；总时间 O(n log k)，堆空间 O(k)。",
    pre: "#include <stdio.h>\n",
    stub: "void topKSmallest(const int a[], int n, int k, int out[])",
    solution: String.raw`static void maxSiftDown(int h[], int n, int i) {
    int x = h[i];
    while (2 * i + 1 < n) {
        int c = 2 * i + 1;
        if (c + 1 < n && h[c + 1] > h[c]) c++;
        if (h[c] <= x) break;
        h[i] = h[c];
        i = c;
    }
    h[i] = x;
}
void topKSmallest(const int a[], int n, int k, int out[]) {
    for (int i = 0; i < k; ++i) out[i] = a[i];
    for (int i = k / 2 - 1; i >= 0; --i) maxSiftDown(out, k, i);
    for (int i = k; i < n; ++i) {
        if (a[i] < out[0]) {
            out[0] = a[i];
            maxSiftDown(out, k, 0);
        }
    }
    for (int end = k - 1; end > 0; --end) {
        int tmp = out[0];
        out[0] = out[end];
        out[end] = tmp;
        maxSiftDown(out, end, 0);
    }
}`,
    driver: String.raw`
int main(void) {
    static int a[50000];
    int n, k, out[1000];
    if (scanf("%d%d", &n, &k) != 2 || n < 1 || n > 50000 || k < 1 || k > n || k > 1000) return 1;
    for (int i = 0; i < n; ++i) if (scanf("%d", &a[i]) != 1) return 1;
    topKSmallest(a, n, k, out);
    for (int i = 0; i < k; ++i) printf("%s%d", i ? " " : "", out[i]);
    putchar('\n');
    return 0;
}`,
    cases: [
      ["8 3\n9 4 7 1 5 3 8 2", "1 2 3"],
      ["7 4\n5 2 2 8 2 1 2", "1 2 2 2"],
      ["5 1\n100 -2147483648 0 2147483647 -5", "-2147483648"],
      ["5 5\n5 4 3 2 1", "1 2 3 4 5"],
      ["10 3\n10 9 8 7 6 5 4 3 2 1", "1 2 3"],
      ["6 3\n-10 -5 0 5 10 15", "-10 -5 0"],
    ],
  },
  {
    id: "algo-41",
    title: "哈夫曼树最小 WPL（小根堆贪心合并）",
    word: "while",
    prompt:
      "给定 n 个正整数权值 w[0..n-1]（0 ≤ n ≤ 10000），用这 n 个权值作为叶结点构造哈夫曼树，返回其最小带权路径长度 WPL（64 位整数；n ≤ 1 时无合并发生，WPL 为 0）。要求用小根堆实现 O(n log n) 贪心合并。输入 n 及 n 个正整数，驱动程序输出最小 WPL。写出设计思想、函数及复杂度。",
    question: "哈夫曼树的最小 WPL 等于构造过程中所有非叶结点权值之和吗？",
    right: "是的，每次合并两棵最小权子树产生的和累加即得 WPL",
    wrong: "不是，必须显式建树再算叶深度",
    anchor: "long long s = x + h[0];",
    why: "每次从 64 位小根堆弹出最小权 x 后，新堆顶 h[0] 就是次小权；将二者之和 s = x + h[0] 累加到总代价并原地覆写 h[0] 再下滤，共做 n-1 轮即可无需建树直接得到最小 WPL。",
    task: "手算 2、3、7、9、14、18 的合并序列，再测试全等权值与超大权值 64 位累加。",
    cost: "自底向上建小根堆 O(n)，n-1 次合并各做两次下滤 O(log n)；总时间 O(n log n)，堆空间 O(n)。",
    pre: "#include <stdio.h>\n#include <stdlib.h>\n",
    stub: "long long huffmanWPL(const int w[], int n)",
    solution: String.raw`static void minSiftDown(long long h[], int n, int i) {
    long long x = h[i];
    while (2 * i + 1 < n) {
        int c = 2 * i + 1;
        if (c + 1 < n && h[c + 1] < h[c]) c++;
        if (h[c] >= x) break;
        h[i] = h[c];
        i = c;
    }
    h[i] = x;
}
long long huffmanWPL(const int w[], int n) {
    if (n <= 1) return 0;
    long long *h = (long long *)malloc(sizeof(long long) * (size_t)n);
    if (!h) exit(1);
    for (int i = 0; i < n; ++i) h[i] = w[i];
    int sz = n;
    for (int i = sz / 2 - 1; i >= 0; --i) minSiftDown(h, sz, i);
    long long total = 0;
    while (sz > 1) {
        long long x = h[0];
        h[0] = h[--sz];
        minSiftDown(h, sz, 0);
        long long s = x + h[0];
        total += s;
        h[0] = s;
        minSiftDown(h, sz, 0);
    }
    free(h);
    return total;
}`,
    driver: String.raw`
int main(void) {
    static int w[10000];
    int n;
    if (scanf("%d", &n) != 1 || n < 0 || n > 10000) return 1;
    for (int i = 0; i < n; ++i) if (scanf("%d", &w[i]) != 1) return 1;
    printf("%lld\n", huffmanWPL(w, n));
    return 0;
}`,
    cases: [
      ["6\n2 3 7 9 14 18", "123"],
      ["1\n50", "0"],
      ["0", "0"],
      ["2\n10 25", "35"],
      ["8\n1 1 1 1 1 1 1 1", "24"],
      ["4\n1000000000 1000000000 1000000000 1000000000", "8000000000"],
    ],
  },
  {
    id: "algo-42",
    title: "前缀码无歧义判定（01 字典树 Trie）",
    word: "for",
    prompt:
      "给定 n 个仅含 '0'、'1' 的非空二进制码字 codes[0..n-1]（0 ≤ n ≤ 1000，单码长 1..63），判定该码字集合是否为合法前缀码——即任意一个码字都不是另一个码字的前缀（重复码字亦不合法）。合法返回 1，存在歧义返回 0。输入 n 及 n 行码字，驱动程序输出 YES 或 NO。请用 01-Trie 实现线性判定，写出思路、函数及复杂度。",
    question: "先插入 010 再插入 01 时，插入 01 的过程中为何也能发现前缀冲突？",
    right: "到达终点结点时该结点已有子分支",
    wrong: "途径某个带结束标记的结点",
    anchor: "if (end[u] || ch[u * 2] || ch[u * 2 + 1]) ok = 0;",
    why: "将码字逐个插入二叉字典树，需同时防范两类冲突：一是沿路径经过已有结束标记的结点（旧码字是新码字前缀）；二是插完后停在已有子分支或已有结束标记的结点（新码字是旧码字前缀或完全重复）。",
    task: "互换长短码字输入顺序、测试重复码字以及「仅互为后缀而非前缀」的合法码字集。",
    cost: "设 L 为所有码字总长度，每个字符在 Trie 中访问一步，时间 O(L)，Trie 节点空间 O(L)。",
    pre: "#include <stdio.h>\n#include <stdlib.h>\n#define MAX_LEN 64\n",
    stub: "int isPrefixFree(const char codes[][MAX_LEN], int n)",
    solution: String.raw`int isPrefixFree(const char codes[][MAX_LEN], int n) {
    if (n <= 1) return 1;
    int cap = 1;
    for (int i = 0; i < n; ++i)
        for (int j = 0; codes[i][j]; ++j) cap++;
    int *ch = (int *)calloc((size_t)cap * 2, sizeof(int));
    unsigned char *end = (unsigned char *)calloc((size_t)cap, 1);
    if (!ch || !end) exit(1);
    int nodes = 1, ok = 1;
    for (int i = 0; i < n && ok; ++i) {
        int u = 0;
        for (int j = 0; codes[i][j]; ++j) {
            int b = codes[i][j] - '0';
            if (!ch[u * 2 + b]) ch[u * 2 + b] = nodes++;
            u = ch[u * 2 + b];
            if (end[u]) { ok = 0; break; }
        }
        if (end[u] || ch[u * 2] || ch[u * 2 + 1]) ok = 0;
        end[u] = 1;
    }
    free(ch);
    free(end);
    return ok;
}`,
    driver: String.raw`
int main(void) {
    static char codes[1000][MAX_LEN];
    int n;
    if (scanf("%d", &n) != 1 || n < 0 || n > 1000) return 1;
    for (int i = 0; i < n; ++i)
        if (scanf("%63s", codes[i]) != 1) return 1;
    puts(isPrefixFree(codes, n) ? "YES" : "NO");
    return 0;
}`,
    cases: [
      ["4\n0\n10\n110\n111", "YES"],
      ["3\n01\n10\n010", "NO"],
      ["3\n010\n10\n01", "NO"],
      ["3\n00\n01\n00", "NO"],
      ["4\n10\n010\n011\n11", "YES"],
      [
        "2\n010101010101010101010101010101010101010101010101010101010100\n010101010101010101010101010101010101010101010101010101010101",
        "YES",
      ],
    ],
  },
];
