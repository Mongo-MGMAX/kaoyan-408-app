import { nearest, program, type Lab } from "./practical";
import type { CodeLanguage } from "../types/uiBridge";

export interface JudgeTestCase {
  name: string;
  stdin: string;
  expectedStdout: string;
}

export interface CodeWorkspaceFile {
  id: string;
  filename: string;
  folder:
    | "第四阶 · 2026 迁移训练"
    | "第五阶 · 组成原理底层实操"
    | "第六阶 · 操作系统内核实操"
    | "第七阶 · 408 数据结构进阶"
    | "第八阶 · 计算机网络协议实操"
    | "第一阶 · C 语言基础"
    | "第二阶 · C++ 与 STL"
    | "第三阶 · 408 数据结构"
    | "第三阶 · 历年 41 题练习"
    | "2024–2027 历年 408 真题大题"
    | "数据结构高频手写模板"
    | "自定义练习";
  language: CodeLanguage;
  linkedQuestionId?: string;
  badge?: string;
  description: string;
  complexityTarget: string;
  kidHint: string;
  defaultStdin: string;
  code: string;
  testCases: JudgeTestCase[];
}

export const CODE_TEMPLATES: CodeWorkspaceFile[] = [
  {
    id: "2027-41-window",
    filename: "2027_41_最短覆盖子序列.c",
    folder: "2024–2027 历年 408 真题大题",
    language: "c",
    linkedQuestionId: "408-2027-41",
    badge: "2027 #41",
    description:
      "给定长度为 n 的数组 A（元素值在 0..m-1 之间，m ≤ 10），求包含 0..m-1 全部整数的最短连续子数组长度；若不存在返回 0。",
    complexityTarget: "时间 O(n)，空间 O(m) = O(1)",
    kidHint:
      "左右两只小手拉着橡皮筋框住一段数字：右手往右扩直到集齐 0..m-1 全部卡片，左手再尽量往右缩，记住最窄的一次！",
    defaultStdin: "8 3\n0 1 2 0 1 1 2 0\n",
    code: `#include <stdio.h>

/* 2027 考研 408 第 41 题：最短覆盖子数组（双指针滑动窗口） */
int shortestCover(int A[], int n, int m) {
    int cnt[16] = {0};
    int covered = 0;
    int left = 0;
    int ans = n + 1;

    for (int right = 0; right < n; ++right) {
        int v = A[right];
        if (v >= 0 && v < m) {
            if (cnt[v] == 0) covered++;
            cnt[v]++;
        }
        while (covered == m) {
            int len = right - left + 1;
            if (len < ans) ans = len;
            int lv = A[left++];
            if (lv >= 0 && lv < m) {
                cnt[lv]--;
                if (cnt[lv] == 0) covered--;
            }
        }
    }
    return ans > n ? 0 : ans;
}

int main(void) {
    int n, m;
    if (scanf("%d %d", &n, &m) != 2 || n < 1 || n > 1024 || m < 1 || m > 16) return 1;
    int A[1024];
    for (int i = 0; i < n; ++i) if (scanf("%d", &A[i]) != 1) return 1;
    printf("%d\\n", shortestCover(A, n, m));
    return 0;
}
`,
    testCases: [
      {
        name: "常规覆盖（长度 3）",
        stdin: "8 3\n0 1 2 0 1 1 2 0\n",
        expectedStdout: "3",
      },
      {
        name: "尾部紧致覆盖",
        stdin: "7 3\n0 0 1 1 0 2 1\n",
        expectedStdout: "3",
      },
      {
        name: "无法集齐返回 0",
        stdin: "5 4\n0 1 2 1 0\n",
        expectedStdout: "0",
      },
    ],
  },
  {
    id: "2026-41-bst",
    filename: "BST_上下界判定.c",
    folder: "2024–2027 历年 408 真题大题",
    language: "c",

    badge: "BST",
    description:
      "基于二叉链表判定一棵二叉树是否为合法二叉搜索树（BST），演示中序递增检查与上下界递归法。输入层序数组（-1 表示空结点）。",
    complexityTarget: "时间 O(n)，递归栈空间 O(h)",
    kidHint:
      "不仅要保证每个孩子听爸爸的话，还得遵守爷爷定下的区间规矩：左子树全部严格小于根，右子树全部严格大于根！",
    defaultStdin: "7\n10 5 15 2 7 12 20\n",
    code: `#include <stdio.h>
#include <stdlib.h>
#include <limits.h>

typedef struct BSTNode {
    int key;
    struct BSTNode *lchild, *rchild;
} BSTNode;

BSTNode* buildLevel(int arr[], int n, int idx) {
    if (idx >= n || arr[idx] == -1) return NULL;
    BSTNode* node = (BSTNode*)malloc(sizeof(BSTNode));
    node->key = arr[idx];
    node->lchild = buildLevel(arr, n, 2 * idx + 1);
    node->rchild = buildLevel(arr, n, 2 * idx + 2);
    return node;
}

int isBST(BSTNode* root, long long lo, long long hi) {
    if (!root) return 1;
    if (root->key <= lo || root->key >= hi) return 0;
    return isBST(root->lchild, lo, root->key) &&
           isBST(root->rchild, root->key, hi);
}

int main(void) {
    int n;
    if (scanf("%d", &n) != 1 || n < 1 || n > 256) return 1;
    int arr[256];
    for (int i = 0; i < n; ++i) if (scanf("%d", &arr[i]) != 1) return 1;
    BSTNode* root = buildLevel(arr, n, 0);
    printf("%s\\n", isBST(root, LLONG_MIN, LLONG_MAX) ? "YES" : "NO");
    return 0;
}
`,
    testCases: [
      {
        name: "合法 BST",
        stdin: "7\n10 5 15 2 7 12 20\n",
        expectedStdout: "YES",
      },
      {
        name: "跨层违规（左子树含大于根的 12）",
        stdin: "7\n10 5 15 2 12 -1 20\n",
        expectedStdout: "NO",
      },
    ],
  },
  {
    id: "2025-41-suffix",
    filename: "2025_41_后缀最值乘积.c",
    folder: "2024–2027 历年 408 真题大题",
    language: "c",
    linkedQuestionId: "408-2025-41",
    badge: "2025 #41",
    description:
      "对数组 A 中每个位置 i，计算 max(A[i] * A[j])（其中 i ≤ j < n）并输出 res 数组。重点注意负负得正！",
    complexityTarget: "时间 O(n)，辅助空间 O(1)",
    kidHint:
      "从队尾往回走，左手记着“后面最大的数”，右手记着“后面最小的数”；负数乘以最小的负数才能蹦出最大正数！",
    defaultStdin: "5\n-3 2 -4 5 -2\n",
    code: `#include <stdio.h>

/* 2025 考研 408 第 41 题：逆序维护后缀最大值与最小值 */
void calMulMax(int A[], int res[], int n) {
    int maxVal = A[n - 1];
    int minVal = A[n - 1];
    for (int i = n - 1; i >= 0; --i) {
        if (A[i] > maxVal) maxVal = A[i];
        if (A[i] < minVal) minVal = A[i];
        long long p1 = 1LL * A[i] * maxVal;
        long long p2 = 1LL * A[i] * minVal;
        res[i] = (int)(p1 > p2 ? p1 : p2);
    }
}

int main(void) {
    int n;
    if (scanf("%d", &n) != 1 || n < 1 || n > 256) return 1;
    int A[256], res[256];
    for (int i = 0; i < n; ++i) if (scanf("%d", &A[i]) != 1) return 1;
    calMulMax(A, res, n);
    for (int i = 0; i < n; ++i) {
        printf("%d%c", res[i], i + 1 == n ? '\\n' : ' ');
    }
    return 0;
}
`,
    testCases: [
      {
        name: "含负数混合序列",
        stdin: "5\n-3 2 -4 5 -2\n",
        expectedStdout: "12 10 16 25 4",
      },
      { name: "全正数序列", stdin: "4\n1 4 2 3\n", expectedStdout: "4 16 6 9" },
    ],
  },
  {
    id: "2024-41-topo",
    filename: "2024_41_唯一拓扑序列判定.c",
    folder: "2024–2027 历年 408 真题大题",
    language: "c",
    linkedQuestionId: "408-2024-41",
    badge: "2024 #41",
    description:
      "邻接矩阵存储有向图，判断该图是否存在唯一的拓扑排序序列（每轮入度为 0 的未访问顶点必须恰好有 1 个）。",
    complexityTarget: "时间 O(|V|^2)，空间 O(|V|)",
    kidHint:
      "做任务排队：每一轮只能有“唯一一个”没前置条件的任务可以出发；如果同时有两个都可以先做，排队顺序就不唯一啦！",
    defaultStdin: "4\n0 1 0 0\n0 0 1 0\n0 0 0 1\n0 0 0 0\n",
    code: `#include <stdio.h>

/* 2024 考研 408 第 41 题：判断有向图是否存在唯一拓扑序列 */
int uniquely(int n, int Edge[64][64]) {
    int indeg[64] = {0};
    int used[64] = {0};
    for (int i = 0; i < n; ++i)
        for (int j = 0; j < n; ++j)
            if (Edge[i][j] != 0) indeg[j]++;

    for (int step = 0; step < n; ++step) {
        int zeroCnt = 0, pick = -1;
        for (int v = 0; v < n; ++v) {
            if (!used[v] && indeg[v] == 0) {
                zeroCnt++;
                pick = v;
            }
        }
        if (zeroCnt != 1) return 0; /* 0 个有环，>=2 个不唯一 */
        used[pick] = 1;
        for (int w = 0; w < n; ++w)
            if (Edge[pick][w] != 0) indeg[w]--;
    }
    return 1;
}

int main(void) {
    int n;
    if (scanf("%d", &n) != 1 || n < 1 || n > 64) return 1;
    int Edge[64][64];
    for (int i = 0; i < n; ++i)
        for (int j = 0; j < n; ++j)
            if (scanf("%d", &Edge[i][j]) != 1) return 1;
    printf("%d\\n", uniquely(n, Edge));
    return 0;
}
`,
    testCases: [
      {
        name: "链式有向图（唯一=1）",
        stdin: "4\n0 1 0 0\n0 0 1 0\n0 0 0 1\n0 0 0 0\n",
        expectedStdout: "1",
      },
      {
        name: "分支并行（不唯一=0）",
        stdin: "3\n0 1 1\n0 0 0\n0 0 0\n",
        expectedStdout: "0",
      },
    ],
  },
  {
    id: "ds-avl-rotate",
    filename: "ds_avl_删除与右旋验证.c",
    folder: "数据结构高频手写模板",
    language: "c",
    badge: "AVL 树",
    description:
      "亲手运行第 1 周打样样例：构造根为 4（左 2(1,3)、右 5）的 AVL 树，删除 5 并自动右旋，验证新根=2 与中序遍历=1 2 3 4。",
    complexityTarget: "时间 O(log n)，单旋指针修改 O(1)",
    kidHint:
      "和「动态交互实验台」里完全一致的 C 语言真代码：看看指针 2->right 和 4->left 是怎样安全交接结点 3 的！",
    defaultStdin: "",
    code: `#include <stdio.h>
#include <stdlib.h>

typedef struct AVL {
    int key, h;
    struct AVL *l, *r;
} AVL;

int H(AVL* t) { return t ? t->h : 0; }
int max2(int a, int b) { return a > b ? a : b; }
void pull(AVL* t) { if (t) t->h = 1 + max2(H(t->l), H(t->r)); }
int bf(AVL* t) { return t ? H(t->l) - H(t->r) : 0; }

AVL* node(int k) {
    AVL* p = (AVL*)calloc(1, sizeof(AVL));
    p->key = k; p->h = 1;
    return p;
}

AVL* rotateRight(AVL* y) {
    AVL* x = y->l;
    AVL* T2 = x->r;  /* 结点 3 在此安全交接 */
    x->r = y;
    y->l = T2;
    pull(y);
    pull(x);
    return x;
}

AVL* deleteLeafAndBalance(AVL* root, int target) {
    if (!root) return NULL;
    if (target < root->key) root->l = deleteLeafAndBalance(root->l, target);
    else if (target > root->key) root->r = deleteLeafAndBalance(root->r, target);
    else { free(root); return NULL; }
    pull(root);
    if (bf(root) > 1 && bf(root->l) >= 0) return rotateRight(root);
    return root;
}

void inorder(AVL* t) {
    if (!t) return;
    inorder(t->l);
    printf("%d ", t->key);
    inorder(t->r);
}

int main(void) {
    AVL* r = node(4);
    r->l = node(2); r->r = node(5);
    r->l->l = node(1); r->l->r = node(3);
    pull(r->l); pull(r);

    printf("删除前: root=%d BF(4)=%+d\\n", r->key, bf(r));
    r = deleteLeafAndBalance(r, 5);
    printf("删除 5 并右旋后: root=%d BF(root)=%+d\\n", r->key, bf(r));
    printf("中序验证: ");
    inorder(r);
    printf("\\n");
    return 0;
}
`,
    testCases: [
      {
        name: "验证新根=2 与中序守恒",
        stdin: "",
        expectedStdout:
          "删除前: root=4 BF(4)=+1\n删除 5 并右旋后: root=2 BF(root)=-1\n中序验证: 1 2 3 4",
      },
    ],
  },
  {
    id: "ds-kmp-nextval",
    filename: "ds_kmp_next与nextval.c",
    folder: "数据结构高频手写模板",
    language: "c",
    badge: "串 KMP",
    description:
      "408 必考选择题：计算模式串的 next[] 与优化后的 nextval[] 数组并执行线性时间 KMP 匹配。",
    complexityTarget: "时间 O(n + m)，空间 O(m)",
    kidHint:
      "KMP 的秘密是不走回头路：失配时直接查“小抄表 nextval”，把模式串滑到最稳妥的对齐位置！",
    defaultStdin: "ababcabcacbab\nabcac\n",
    code: `#include <stdio.h>
#include <string.h>

void buildNext(const char* p, int m, int next[], int nextval[]) {
    next[0] = -1;
    nextval[0] = -1;
    int i = 0, j = -1;
    while (i < m - 1) {
        if (j == -1 || p[i] == p[j]) {
            ++i; ++j;
            next[i] = j;
            nextval[i] = (p[i] != p[j]) ? j : nextval[j];
        } else {
            j = next[j];
        }
    }
}

int match(const char* s, const char* p, int nextval[], int* comparisons) {
    int n = (int)strlen(s), m = (int)strlen(p);
    int i = 0, j = 0;
    while (i < n && j < m) {
        if (j >= 0) ++*comparisons;
        if (j == -1 || s[i] == p[j]) { ++i; ++j; }
        else j = nextval[j];
    }
    return j == m ? (i - m) : -1;
}

int kmpSearch(const char* s, const char* p) {
    int m = (int)strlen(p);
    int next[128], nextval[128];
    buildNext(p, m, next, nextval);
    printf("next(1-based):    ");
    for (int k = 0; k < m; ++k) printf("%d ", next[k] + 1);
    printf("\\nnextval(1-based): ");
    for (int k = 0; k < m; ++k) printf("%d ", nextval[k] + 1);
    printf("\\n");

    int a = 0, b = 0;
    match(s, p, next, &a);
    int pos = match(s, p, nextval, &b);
    printf("匹配阶段比较次数：next %d 次，nextval %d 次\\n", a, b);
    return pos;
}

int main(void) {
    char s[256], p[128];
    if (scanf("%255s %127s", s, p) != 2) return 0;
    int pos = kmpSearch(s, p);
    if (pos < 0) puts("没有匹配");
    else printf("从第 %d 个字符开始匹配\\n", pos + 1);
    return 0;
}
`,
    testCases: [
      {
        name: "经典串 ababcabcacbab 匹配 abcac",
        stdin: "ababcabcacbab\nabcac\n",
        expectedStdout:
          "next(1-based):    0 1 1 1 2 \nnextval(1-based): 0 1 1 0 2 \n匹配阶段比较次数：next 12 次，nextval 12 次\n从第 6 个字符开始匹配",
      },
      {
        name: "重复字符与失配跳转",
        stdin: "aaacaaaab\naaaab\n",
        expectedStdout:
          "next(1-based):    0 1 2 3 4 \nnextval(1-based): 0 0 0 0 4 \n匹配阶段比较次数：next 12 次，nextval 9 次\n从第 5 个字符开始匹配",
      },
    ],
  },
  {
    id: "ds-dijkstra-cpp",
    filename: "ds_dijkstra_最短路径.cpp",
    folder: "数据结构高频手写模板",
    language: "cpp",
    badge: "C++ 图论",
    description:
      "408 图论核心（2027 单选 #4 同源考点）：使用 C++ 优先队列实现单源最短路径 Dijkstra 算法，打印从源点 0 到所有顶点的最短距离。",
    complexityTarget: "时间 O((V + E) log V)，边权必须非负",
    kidHint:
      "每次都挑离家最近的“未确认站点”盖章，顺便看看经过它能不能让邻居们抄近路！",
    defaultStdin: "4 5\n0 1 2\n0 2 6\n1 2 3\n1 3 7\n2 3 1\n",
    code: `#include <iostream>
#include <vector>
#include <queue>
#include <limits>
using namespace std;

int main() {
    int n, m;
    if (!(cin >> n >> m) || n < 1 || n > 10000 || m < 0 || m > 100000) return 1;
    vector<vector<pair<int, int>>> g(n);
    for (int i = 0; i < m; ++i) {
        int u, v, w;
        if (!(cin >> u >> v >> w) || u < 0 || u >= n || v < 0 || v >= n || w < 0 || w >= 1000000000) return 1;
        g[u].push_back({v, w});
    }

    const int INF = 1e9;
    vector<int> dist(n, INF);
    priority_queue<pair<int, int>, vector<pair<int, int>>, greater<>> pq;
    dist[0] = 0;
    pq.push({0, 0});

    while (!pq.empty()) {
        auto [d, u] = pq.top(); pq.pop();
        if (d > dist[u]) continue;
        for (auto [v, w] : g[u]) {
            if (dist[u] + w < dist[v]) {
                dist[v] = dist[u] + w;
                pq.push({dist[v], v});
            }
        }
    }

    for (int i = 0; i < n; ++i) {
        cout << "dist[0->" << i << "] = " << dist[i] << "\\n";
    }
    return 0;
}
`,
    testCases: [
      {
        name: "4 顶点有向带权图",
        stdin: "4 5\n0 1 2\n0 2 6\n1 2 3\n1 3 7\n2 3 1\n",
        expectedStdout:
          "dist[0->0] = 0\ndist[0->1] = 2\ndist[0->2] = 5\ndist[0->3] = 6",
      },
    ],
  },
  {
    id: "ds-heapsort-c",
    filename: "堆排序.c",
    folder: "数据结构高频手写模板",
    language: "c",
    badge: "堆排序",
    description: "建立大根堆，再依次把堆顶与末尾交换，观察排序前后的数组。",
    complexityTarget: "时间 O(n log n)，不稳定排序，原地 O(1)",
    kidHint:
      "每一轮都把最大的冠军推到堆顶，然后请冠军站到队尾领奖台，剩下的队员重新选新冠军！",
    defaultStdin: "49 38 65 97 76 13 27 49\n",
    code: `#include <stdio.h>

void swapAt(int a[], int i, int j) {
    int tmp = a[i];
    a[i] = a[j];
    a[j] = tmp;
}

void siftDown(int a[], int i, int n) {
    while (2*i + 1 < n) {
        int child = 2*i + 1;
        if (child+1 < n && a[child+1] > a[child]) ++child;
        if (a[i] >= a[child]) break;
        swapAt(a, i, child);
        i = child;
    }
}

void show(int a[], int n) {
    printf("[");
    for (int i = 0; i < n; ++i)
        printf("%s%d", i ? ", " : "", a[i]);
    puts("]");
}

int main(void) {
    int a[256], n = 0;
    while (n < 256 && scanf("%d", &a[n]) == 1) ++n;
    for (int i = n/2 - 1; i >= 0; --i) siftDown(a, i, n);
    printf("初始大根堆: ");
    show(a, n);
    for (int end = n-1; end > 0; --end) {
        swapAt(a, 0, end);
        siftDown(a, 0, end);
    }
    printf("排序完成:   ");
    show(a, n);
    return 0;
}
`,
    testCases: [
      {
        name: "王道经典 8 元素建堆与排序",
        stdin: "49 38 65 97 76 13 27 49\n",
        expectedStdout:
          "初始大根堆: [97, 76, 65, 49, 49, 13, 27, 38]\n排序完成:   [13, 27, 38, 49, 49, 65, 76, 97]",
      },
    ],
  },
];

export function asLesson(lab: Lab): CodeWorkspaceFile {
  return {
    id: lab.id,
    filename: lab.title + ".c",
    language: "c",
    folder: "第四阶 · 2026 迁移训练",
    description: lab.prompt,
    complexityTarget: lab.cost,
    kidHint: lab.why,
    defaultStdin: lab.cases[0][0],
    code: program(lab),
    testCases: lab.cases.map(([stdin, expectedStdout], idx) => ({
      name: idx ? "边界与变化 " + idx : "基础样例",
      stdin,
      expectedStdout,
    })),
  };
}
CODE_TEMPLATES.splice(1, 0, {
  ...asLesson(nearest),
  linkedQuestionId: "408-2026-41",
  badge: "2026 #41",
});
