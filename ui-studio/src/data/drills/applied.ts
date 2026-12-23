// Four additional, independent exercises for each unit. IDs match curriculum.ts.
export default {
  "2024-41-topo": [
    {
      title: "每次选点时最大的可选数",
      inputs: ["3 4", "2 4"],
      outputs: ["1", "2"],
      wrong: "2",
      why: "队尾减队首就是可选数，有多条支路同时解锁时会增大。",
      hint: "顶点 0 至 4，已有 0→1→2→3。输入 x y 新增 x→y。按编号从小到大入队。",
      anchor: "if (r - l > best)",
      code: String.raw`#include <stdio.h>

int main(void) {
    int x, y;
    if (scanf("%d%d", &x, &y) != 2 || x < 0 || x > 4 || y < 0 || y > 4)
        return 1;
    int g[5][5] = {0};
    g[0][1] = g[1][2] = g[2][3] = g[x][y] = 1;
    int d[5] = {0};
    for (int i = 0; i < 5; i++)
        for (int j = 0; j < 5; j++)
            d[j] += g[i][j];
    int q[5], l = 0, r = 0;
    for (int i = 0; i < 5; i++)
        if (!d[i])
            q[r++] = i;
    int best = 0;
    while (l < r) {
        // 关键一步
        if (r - l > best)
            best = r - l;
        int u = q[l++];
        for (int v = 0; v < 5; v++)
            if (g[u][v] && --d[v] == 0)
                q[r++] = v;
    }
    printf("%d", best);
    return 0;
}`,
    },
    {
      title: "第一次出现分叉的步骤",
      inputs: ["3 4", "2 4"],
      outputs: ["0", "4"],
      wrong: "1",
      why: "按 1 起计步。队列长度首次超过一即发生分叉，无分叉输出 0。",
      hint: "顶点 0 至 4，已有 0→1→2→3。输入 x y 新增 x→y。按编号从小到大入队。",
      anchor: "if (r - l > 1) {",
      code: String.raw`#include <stdio.h>

int main(void) {
    int x, y;
    if (scanf("%d%d", &x, &y) != 2 || x < 0 || x > 4 || y < 0 || y > 4)
        return 1;
    int g[5][5] = {0};
    g[0][1] = g[1][2] = g[2][3] = g[x][y] = 1;
    int d[5] = {0};
    for (int i = 0; i < 5; i++)
        for (int j = 0; j < 5; j++)
            d[j] += g[i][j];
    int q[5], l = 0, r = 0;
    for (int i = 0; i < 5; i++)
        if (!d[i])
            q[r++] = i;
    int fork = 0;
    while (l < r) {
        // 关键一步
        if (r - l > 1) {
            fork = l + 1;
            break;
        }
        int u = q[l++];
        for (int v = 0; v < 5; v++)
            if (g[u][v] && --d[v] == 0)
                q[r++] = v;
    }
    printf("%d", fork);
    return 0;
}`,
    },
    {
      title: "相邻拓扑顶点间缺少几条直接弧",
      inputs: ["3 4", "2 4"],
      outputs: ["0", "1"],
      wrong: "1",
      why: "按先进先出得到拓扑序。相邻点没有直接弧时，这两个点可以调换。",
      hint: "顶点 0 至 4，已有 0→1→2→3。输入 x y 新增 x→y。按编号从小到大入队。",
      anchor: "for (int i = 1; i < r; i++)",
      code: String.raw`#include <stdio.h>

int main(void) {
    int x, y;
    if (scanf("%d%d", &x, &y) != 2 || x < 0 || x > 4 || y < 0 || y > 4)
        return 1;
    int g[5][5] = {0};
    g[0][1] = g[1][2] = g[2][3] = g[x][y] = 1;
    int d[5] = {0};
    for (int i = 0; i < 5; i++)
        for (int j = 0; j < 5; j++)
            d[j] += g[i][j];
    int q[5], l = 0, r = 0;
    for (int i = 0; i < 5; i++)
        if (!d[i])
            q[r++] = i;
    while (l < r) {
        int u = q[l++];
        for (int v = 0; v < 5; v++)
            if (g[u][v] && --d[v] == 0)
                q[r++] = v;
    }
    int miss = 0;
    // 关键一步
    for (int i = 1; i < r; i++)
        miss += !g[q[i - 1]][q[i]];
    printf("%d", miss);
    return 0;
}`,
    },
    {
      title: "区分有环、唯一和多解",
      inputs: ["3 4", "2 4"],
      outputs: ["UNIQUE", "MULTI"],
      wrong: "MULTI",
      why: "先记下分叉情况，最后必须检查是否删完全部顶点。环会使整个序列无解。",
      hint: "顶点 0 至 4，已有 0→1→2→3。输入 x y 新增 x→y。按编号从小到大入队。",
      anchor: 'puts(l < 5 ? "CYCLE" : many ? "MULTI" : "UNIQUE");',
      code: String.raw`#include <stdio.h>

int main(void) {
    int x, y;
    if (scanf("%d%d", &x, &y) != 2 || x < 0 || x > 4 || y < 0 || y > 4)
        return 1;
    int g[5][5] = {0};
    g[0][1] = g[1][2] = g[2][3] = g[x][y] = 1;
    int d[5] = {0};
    for (int i = 0; i < 5; i++)
        for (int j = 0; j < 5; j++)
            d[j] += g[i][j];
    int q[5], l = 0, r = 0;
    for (int i = 0; i < 5; i++)
        if (!d[i])
            q[r++] = i;
    int many = 0;
    while (l < r) {
        if (r - l > 1)
            many = 1;
        int u = q[l++];
        for (int v = 0; v < 5; v++)
            if (g[u][v] && --d[v] == 0)
                q[r++] = v;
    }
    // 关键一步
    puts(l < 5 ? "CYCLE" : many ? "MULTI" : "UNIQUE");
    return 0;
}`,
    },
  ],
  "2025-41-suffix": [
    {
      title: "不含首项的后缀最小值",
      inputs: ["5 -3 2 -4 5 -2", "3 3 -1 2"],
      outputs: ["-4", "-1"],
      wrong: "-3",
      why: "从末项往前扫描，停在下标 1，避免把首项算进去。",
      hint: "先输入长度 n（1 到 40），再输入 n 个绝对值不超过 1000 的整数。至少两个数，输出下标从零开始。",
      anchor: "for (int i = n - 2; i > 0; i--)",
      code: String.raw`#include <stdio.h>

int main(void) {
    int n, a[40];
    if (scanf("%d", &n) != 1 || n < 1 || n > 40)
        return 1;
    for (int i = 0; i < n; i++) {
        if (scanf("%d", &a[i]) != 1 || a[i] < -1000 || a[i] > 1000)
            return 1;
    }
    if (n < 2)
        return 1;
    int low = a[n - 1];
    // 关键一步
    for (int i = n - 2; i > 0; i--)
        if (a[i] < low)
            low = a[i];
    printf("%d", low);
    return 0;
}`,
    },
    {
      title: "固定首项，找最大乘积的搭档下标",
      inputs: ["5 -3 2 -4 5 -2", "3 3 -1 2"],
      outputs: ["2", "2"],
      wrong: "3",
      why: "固定负数时更小的搭档反而更有利。顺序扫描，乘积相同保留较早下标。",
      hint: "先输入长度 n（1 到 40），再输入 n 个绝对值不超过 1000 的整数。至少两个数，输出下标从零开始。",
      anchor: "for (int i = 2; i < n; i++)",
      code: String.raw`#include <stdio.h>

int main(void) {
    int n, a[40];
    if (scanf("%d", &n) != 1 || n < 1 || n > 40)
        return 1;
    for (int i = 0; i < n; i++) {
        if (scanf("%d", &a[i]) != 1 || a[i] < -1000 || a[i] > 1000)
            return 1;
    }
    if (n < 2)
        return 1;
    int k = 1;
    // 关键一步
    for (int i = 2; i < n; i++)
        if (a[0] * a[i] > a[0] * a[k])
            k = i;
    printf("%d", k);
    return 0;
}`,
    },
    {
      title: "所有不同位置的最大乘积",
      inputs: ["5 -3 2 -4 5 -2", "3 3 -1 2"],
      outputs: ["12", "6"],
      wrong: "10",
      why: "乘积可能来自两个负数。先比较当前数和右侧极值的乘积，再把当前数纳入后缀。",
      hint: "先输入长度 n（1 到 40），再输入 n 个绝对值不超过 1000 的整数。至少两个数，输出下标从零开始。",
      anchor: "int v = a[i] * (a[i] < 0 ? lo : hi);",
      code: String.raw`#include <stdio.h>

int main(void) {
    int n, a[40];
    if (scanf("%d", &n) != 1 || n < 1 || n > 40)
        return 1;
    for (int i = 0; i < n; i++) {
        if (scanf("%d", &a[i]) != 1 || a[i] < -1000 || a[i] > 1000)
            return 1;
    }
    if (n < 2)
        return 1;
    int hi = a[n - 1], lo = hi, best = a[0] * a[1];
    for (int i = n - 2; i >= 0; i--) {
        // 关键一步
        int v = a[i] * (a[i] < 0 ? lo : hi);
        if (v > best)
            best = v;
        if (a[i] > hi)
            hi = a[i];
        if (a[i] < lo)
            lo = a[i];
    }
    printf("%d", best);
    return 0;
}`,
    },
    {
      title: "每项与右侧元素的最小乘积",
      inputs: ["5 -3 2 -4 5 -2", "3 3 -1 2"],
      outputs: ["-15 -8 -20 -10", "-3 -2"],
      wrong: "-15 10 -20 -10",
      why: "改求最小乘积后，负数要配右侧最大值，正数要配右侧最小值。",
      hint: "先输入长度 n（1 到 40），再输入 n 个绝对值不超过 1000 的整数。至少两个数，输出下标从零开始。",
      anchor: "a[i] = x * (x < 0 ? hi : lo);",
      code: String.raw`#include <stdio.h>

int main(void) {
    int n, a[40];
    if (scanf("%d", &n) != 1 || n < 1 || n > 40)
        return 1;
    for (int i = 0; i < n; i++) {
        if (scanf("%d", &a[i]) != 1 || a[i] < -1000 || a[i] > 1000)
            return 1;
    }
    if (n < 2)
        return 1;
    int hi = a[n - 1], lo = hi;
    for (int i = n - 2; i >= 0; i--) {
        int x = a[i];
        // 关键一步
        a[i] = x * (x < 0 ? hi : lo);
        if (x < lo)
            lo = x;
        if (x > hi)
            hi = x;
    }
    for (int i = 0; i < n - 1; i++)
        printf("%d ", a[i]);
    return 0;
}`,
    },
  ],
  "2026-41-nearest": [
    {
      title: "严格小于 7 的最大键",
      inputs: ["5 8 4 12 2 6", "3 7 5 9"],
      outputs: ["6", "5"],
      wrong: "8",
      why: "小于目标时才更新候选并转向右子树，等于目标也必须继续向左。",
      hint: "先输入长度 n（1 到 40），再输入 n 个绝对值不超过 1000 的整数。按给定次序插入严格 BST，键互异。目标固定为 7，没有合适的键时输出 NONE。",
      anchor: "if (root->x < 7) {",
      code: String.raw`#include <stdio.h>
typedef struct Node {
    int x;
    struct Node *left, *right;
} Node;
int main(void) {
    int n, a[40];
    if (scanf("%d", &n) != 1 || n < 1 || n > 40)
        return 1;
    for (int i = 0; i < n; i++) {
        if (scanf("%d", &a[i]) != 1 || a[i] < -1000 || a[i] > 1000)
            return 1;
    }
    Node t[40] = {0}, *root = NULL;
    for (int i = 0; i < n; i++) {
        t[i].x = a[i];
        Node **p = &root;
        while (*p) {
            if (a[i] == (*p)->x)
                return 1;
            p = a[i] < (*p)->x ? &(*p)->left : &(*p)->right;
        }
        *p = t + i;
    }
    Node *ans = NULL;
    while (root) {
        // 关键一步
        if (root->x < 7) {
            ans = root;
            root = root->right;
        } else
            root = root->left;
    }
    if (ans)
        printf("%d", ans->x);
    else
        puts("NONE");
    return 0;
}`,
    },
    {
      title: "严格大于 7 的最小键",
      inputs: ["5 8 4 12 2 6", "3 7 5 9"],
      outputs: ["8", "9"],
      wrong: "6",
      why: "保留当前较大键后转向左子树，寻找更接近目标的较大键。",
      hint: "先输入长度 n（1 到 40），再输入 n 个绝对值不超过 1000 的整数。按给定次序插入严格 BST，键互异。目标固定为 7，没有合适的键时输出 NONE。",
      anchor: "if (root->x > 7) {",
      code: String.raw`#include <stdio.h>
typedef struct Node {
    int x;
    struct Node *left, *right;
} Node;
int main(void) {
    int n, a[40];
    if (scanf("%d", &n) != 1 || n < 1 || n > 40)
        return 1;
    for (int i = 0; i < n; i++) {
        if (scanf("%d", &a[i]) != 1 || a[i] < -1000 || a[i] > 1000)
            return 1;
    }
    Node t[40] = {0}, *root = NULL;
    for (int i = 0; i < n; i++) {
        t[i].x = a[i];
        Node **p = &root;
        while (*p) {
            if (a[i] == (*p)->x)
                return 1;
            p = a[i] < (*p)->x ? &(*p)->left : &(*p)->right;
        }
        *p = t + i;
    }
    Node *ans = NULL;
    while (root) {
        // 关键一步
        if (root->x > 7) {
            ans = root;
            root = root->left;
        } else
            root = root->right;
    }
    if (ans)
        printf("%d", ans->x);
    else
        puts("NONE");
    return 0;
}`,
    },
    {
      title: "与 7 的最小距离",
      inputs: ["5 8 4 12 2 6", "3 7 5 9"],
      outputs: ["1", "0"],
      wrong: "2",
      why: "从根出发不断缩小绝对差，精确命中时距离为零，可以立即结束。",
      hint: "先输入长度 n（1 到 40），再输入 n 个绝对值不超过 1000 的整数。按给定次序插入严格 BST，键互异。目标固定为 7，没有合适的键时输出 NONE。",
      anchor: "int d = abs(root->x - 7);",
      code: String.raw`#include <stdio.h>
#include <stdlib.h>
typedef struct Node {
    int x;
    struct Node *left, *right;
} Node;
int main(void) {
    int n, a[40];
    if (scanf("%d", &n) != 1 || n < 1 || n > 40)
        return 1;
    for (int i = 0; i < n; i++) {
        if (scanf("%d", &a[i]) != 1 || a[i] < -1000 || a[i] > 1000)
            return 1;
    }
    Node t[40] = {0}, *root = NULL;
    for (int i = 0; i < n; i++) {
        t[i].x = a[i];
        Node **p = &root;
        while (*p) {
            if (a[i] == (*p)->x)
                return 1;
            p = a[i] < (*p)->x ? &(*p)->left : &(*p)->right;
        }
        *p = t + i;
    }
    int best = 2000;
    while (root) {
        // 关键一步
        int d = abs(root->x - 7);
        if (d < best)
            best = d;
        if (!d)
            break;
        root = root->x < 7 ? root->right : root->left;
    }
    printf("%d", best);
    return 0;
}`,
    },
    {
      title: "并列时选较小的键",
      inputs: ["5 8 4 12 2 6", "3 7 5 9"],
      outputs: ["6", "7"],
      wrong: "8",
      why: "先比较距离，再比较键本身。即使先看到较大键，也能正确处理并列。",
      hint: "先输入长度 n（1 到 40），再输入 n 个绝对值不超过 1000 的整数。按给定次序插入严格 BST，键互异。目标固定为 7，没有合适的键时输出 NONE。",
      anchor: "if (abs(x - 7) < abs(best - 7) ||",
      code: String.raw`#include <stdio.h>
#include <stdlib.h>
typedef struct Node {
    int x;
    struct Node *left, *right;
} Node;
int main(void) {
    int n, a[40];
    if (scanf("%d", &n) != 1 || n < 1 || n > 40)
        return 1;
    for (int i = 0; i < n; i++) {
        if (scanf("%d", &a[i]) != 1 || a[i] < -1000 || a[i] > 1000)
            return 1;
    }
    Node t[40] = {0}, *root = NULL;
    for (int i = 0; i < n; i++) {
        t[i].x = a[i];
        Node **p = &root;
        while (*p) {
            if (a[i] == (*p)->x)
                return 1;
            p = a[i] < (*p)->x ? &(*p)->left : &(*p)->right;
        }
        *p = t + i;
    }
    int best = root->x;
    while (root) {
        int x = root->x;
        // 关键一步
        if (abs(x - 7) < abs(best - 7) ||
            (abs(x - 7) == abs(best - 7) && x < best))
            best = x;
        root = x < 7 ? root->right : root->left;
    }
    printf("%d", best);
    return 0;
}`,
    },
  ],
  "2027-41-window": [
    {
      title: "首次集齐三种数的前缀长度",
      inputs: ["7 0 0 1 2 0 1 0", "3 1 0 1"],
      outputs: ["4", "0"],
      wrong: "3",
      why: "计数从零变成一才增加种类数，第一次达到三种时停止。",
      hint: "输入长度 n（1 到 40）及 n 个取值为 0、1、2 的整数。不能覆盖时长度记 0。",
      anchor: "if (++c[a[i]] == 1)",
      code: String.raw`#include <stdio.h>

int main(void) {
    int n, a[40];
    if (scanf("%d", &n) != 1 || n < 1 || n > 40)
        return 1;
    for (int i = 0; i < n; i++) {
        if (scanf("%d", &a[i]) != 1 || a[i] < -1000 || a[i] > 1000)
            return 1;
    }
    for (int i = 0; i < n; i++)
        if (a[i] < 0 || a[i] > 2)
            return 1;
    int c[3] = {0}, k = 0;
    int len = 0;
    for (int i = 0; i < n; i++) {
        // 关键一步
        if (++c[a[i]] == 1)
            k++;
        if (k == 3) {
            len = i + 1;
            break;
        }
    }
    printf("%d", len);
    return 0;
}`,
    },
    {
      title: "以末项结尾的最短覆盖长度",
      inputs: ["7 0 0 1 2 0 1 0", "3 1 0 1"],
      outputs: ["4", "0"],
      wrong: "3",
      why: "固定右端点，左端重复时可以安全删掉一份，不会丢失整个种类。",
      hint: "输入长度 n（1 到 40）及 n 个取值为 0、1、2 的整数。不能覆盖时长度记 0。",
      anchor: "while (c[a[l]] > 1)",
      code: String.raw`#include <stdio.h>

int main(void) {
    int n, a[40];
    if (scanf("%d", &n) != 1 || n < 1 || n > 40)
        return 1;
    for (int i = 0; i < n; i++) {
        if (scanf("%d", &a[i]) != 1 || a[i] < -1000 || a[i] > 1000)
            return 1;
    }
    for (int i = 0; i < n; i++)
        if (a[i] < 0 || a[i] > 2)
            return 1;
    int c[3] = {0}, k = 0;
    for (int i = 0; i < n; i++)
        if (++c[a[i]] == 1)
            k++;
    int l = 0;
    // 关键一步
    while (c[a[l]] > 1)
        c[a[l++]]--;
    printf("%d", k == 3 ? n - l : 0);
    return 0;
}`,
    },
    {
      title: "包含三种数的连续区间总数",
      inputs: ["7 0 0 1 2 0 1 0", "3 1 0 1"],
      outputs: ["13", "0"],
      wrong: "4",
      why: "固定左端，首次集齐后，右端再往后移也合法。一次计入所有这些结尾。",
      hint: "输入长度 n（1 到 40）及 n 个取值为 0、1、2 的整数。不能覆盖时长度记 0。",
      anchor: "total += n - r;",
      code: String.raw`#include <stdio.h>

int main(void) {
    int n, a[40];
    if (scanf("%d", &n) != 1 || n < 1 || n > 40)
        return 1;
    for (int i = 0; i < n; i++) {
        if (scanf("%d", &a[i]) != 1 || a[i] < -1000 || a[i] > 1000)
            return 1;
    }
    for (int i = 0; i < n; i++)
        if (a[i] < 0 || a[i] > 2)
            return 1;
    int c[3] = {0}, k = 0;
    int total = 0, l = 0;
    for (int r = 0; r < n; r++) {
        if (++c[a[r]] == 1)
            k++;
        while (k == 3) {
            // 关键一步
            total += n - r;
            if (--c[a[l++]] == 0)
                k--;
        }
    }
    printf("%d", total);
    return 0;
}`,
    },
    {
      title: "至多含两种数的最长区间",
      inputs: ["7 0 0 1 2 0 1 0", "3 1 0 1"],
      outputs: ["3", "3"],
      wrong: "4",
      why: "出现第三种数时收缩左端，直到只剩两种。记录每次合法窗口的最大长度。",
      hint: "输入长度 n（1 到 40）及 n 个取值为 0、1、2 的整数。不能覆盖时长度记 0。",
      anchor: "while (k > 2)",
      code: String.raw`#include <stdio.h>

int main(void) {
    int n, a[40];
    if (scanf("%d", &n) != 1 || n < 1 || n > 40)
        return 1;
    for (int i = 0; i < n; i++) {
        if (scanf("%d", &a[i]) != 1 || a[i] < -1000 || a[i] > 1000)
            return 1;
    }
    for (int i = 0; i < n; i++)
        if (a[i] < 0 || a[i] > 2)
            return 1;
    int c[3] = {0}, k = 0;
    int best = 0, l = 0;
    for (int r = 0; r < n; r++) {
        if (++c[a[r]] == 1)
            k++;
        // 关键一步
        while (k > 2)
            if (--c[a[l++]] == 0)
                k--;
        if (r - l + 1 > best)
            best = r - l + 1;
    }
    printf("%d", best);
    return 0;
}`,
    },
  ],
  "2026-41-bst": [
    {
      title: "检查左孩子的右孩子与父结点",
      inputs: ["4 10 5 15 2", "4 10 5 15 12"],
      outputs: ["NO", "YES"],
      wrong: "YES",
      why: "局部只需检查它是否大于父结点。这一步还不能保证整棵树合法。",
      hint: "输入 4 和四个整数，依次是根、左孩子、右孩子、左孩子的右孩子。要求左孩子小于根，右孩子大于根。",
      anchor: 'puts(root.left->right->x > root.left->x ? "YES" : "NO");',
      code: String.raw`#include <stdio.h>
typedef struct Node {
    int x;
    struct Node *left, *right;
} Node;
int main(void) {
    int n, a[40];
    if (scanf("%d", &n) != 1 || n < 1 || n > 40)
        return 1;
    for (int i = 0; i < n; i++) {
        if (scanf("%d", &a[i]) != 1 || a[i] < -1000 || a[i] > 1000)
            return 1;
    }
    if (n != 4)
        return 1;
    Node d = {a[3], NULL, NULL}, l = {a[1], NULL, &d}, r = {a[2], NULL, NULL},
         root = {a[0], &l, &r};
    // 关键一步
    puts(root.left->right->x > root.left->x ? "YES" : "NO");
    return 0;
}`,
    },
    {
      title: "左子树中超过根的结点数",
      inputs: ["4 10 5 15 2", "4 10 5 15 12"],
      outputs: ["0", "1"],
      wrong: "1",
      why: "左子树所有键都必须小于根。检查直接孩子和更深一层的孙结点。",
      hint: "输入 4 和四个整数，依次是根、左孩子、右孩子、左孩子的右孩子。要求左孩子小于根，右孩子大于根。",
      anchor:
        "int count = (root.left->x > root.x) + (root.left->right->x > root.x);",
      code: String.raw`#include <stdio.h>
typedef struct Node {
    int x;
    struct Node *left, *right;
} Node;
int main(void) {
    int n, a[40];
    if (scanf("%d", &n) != 1 || n < 1 || n > 40)
        return 1;
    for (int i = 0; i < n; i++) {
        if (scanf("%d", &a[i]) != 1 || a[i] < -1000 || a[i] > 1000)
            return 1;
    }
    if (n != 4)
        return 1;
    Node d = {a[3], NULL, NULL}, l = {a[1], NULL, &d}, r = {a[2], NULL, NULL},
         root = {a[0], &l, &r};
    // 关键一步
    int count = (root.left->x > root.x) + (root.left->right->x > root.x);
    printf("%d", count);
    return 0;
}`,
    },
    {
      title: "中序首次不递增的位置",
      inputs: ["4 10 5 15 2", "4 10 5 15 12"],
      outputs: ["2", "3"],
      wrong: "3",
      why: "从 1 编号，返回不大于前一个键的第一项位置，严格递增则输出 0。",
      hint: "输入 4 和四个整数，依次是根、左孩子、右孩子、左孩子的右孩子。要求左孩子小于根，右孩子大于根。",
      anchor: "for (int i = 1; i < 4; i++)",
      code: String.raw`#include <stdio.h>
typedef struct Node {
    int x;
    struct Node *left, *right;
} Node;
int main(void) {
    int n, a[40];
    if (scanf("%d", &n) != 1 || n < 1 || n > 40)
        return 1;
    for (int i = 0; i < n; i++) {
        if (scanf("%d", &a[i]) != 1 || a[i] < -1000 || a[i] > 1000)
            return 1;
    }
    if (n != 4)
        return 1;
    Node d = {a[3], NULL, NULL}, l = {a[1], NULL, &d}, r = {a[2], NULL, NULL},
         root = {a[0], &l, &r};
    int v[] = {root.left->x, d.x, root.x, root.right->x};
    int bad = 0;
    // 关键一步
    for (int i = 1; i < 4; i++)
        if (v[i] <= v[i - 1]) {
            bad = i + 1;
            break;
        }
    printf("%d", bad);
    return 0;
}`,
    },
    {
      title: "有多少种整数可替换孙结点",
      inputs: ["4 10 5 15 2", "4 10 5 15 12"],
      outputs: ["4", "4"],
      wrong: "5",
      why: "合法范围是左孩子与根之间的开区间，整数个数要扣掉两个端点。",
      hint: "输入 4 和四个整数，依次是根、左孩子、右孩子、左孩子的右孩子。要求左孩子小于根，右孩子大于根。",
      anchor: "int count = root.x - root.left->x - 1;",
      code: String.raw`#include <stdio.h>
typedef struct Node {
    int x;
    struct Node *left, *right;
} Node;
int main(void) {
    int n, a[40];
    if (scanf("%d", &n) != 1 || n < 1 || n > 40)
        return 1;
    for (int i = 0; i < n; i++) {
        if (scanf("%d", &a[i]) != 1 || a[i] < -1000 || a[i] > 1000)
            return 1;
    }
    if (n != 4)
        return 1;
    Node d = {a[3], NULL, NULL}, l = {a[1], NULL, &d}, r = {a[2], NULL, NULL},
         root = {a[0], &l, &r};
    // 关键一步
    int count = root.x - root.left->x - 1;
    printf("%d", count > 0 ? count : 0);
    return 0;
}`,
    },
  ],
  "x-range": [
    {
      title: "闭区间内的结点总数",
      inputs: ["6 8 4 12 2 6 10", "3 2 3 12"],
      outputs: ["3", "0"],
      wrong: "2",
      why: "小于下界时可剪掉左子树，大于上界时可剪掉右子树。",
      hint: "先输入长度 n（1 到 40），再输入 n 个绝对值不超过 1000 的整数。按给定次序插入严格 BST，键互异。区间端点为 5 和 10。没有符合条件的键时，列举题输出 NONE。",
      anchor: "if (p->x < 5)",
      code: String.raw`#include <stdio.h>
typedef struct Node {
    int x;
    struct Node *left, *right;
} Node;
int count(Node *p) {
    if (!p)
        return 0;
    // 关键一步
    if (p->x < 5)
        return count(p->right);
    if (p->x > 10)
        return count(p->left);
    return 1 + count(p->left) + count(p->right);
}
int main(void) {
    int n, a[40];
    if (scanf("%d", &n) != 1 || n < 1 || n > 40)
        return 1;
    for (int i = 0; i < n; i++) {
        if (scanf("%d", &a[i]) != 1 || a[i] < -1000 || a[i] > 1000)
            return 1;
    }
    Node t[40] = {0}, *root = NULL;
    for (int i = 0; i < n; i++) {
        t[i].x = a[i];
        Node **p = &root;
        while (*p) {
            if (a[i] == (*p)->x)
                return 1;
            p = a[i] < (*p)->x ? &(*p)->left : &(*p)->right;
        }
        *p = t + i;
    }
    printf("%d", count(root));
    return 0;
}`,
    },
    {
      title: "闭区间内的键之和",
      inputs: ["6 8 4 12 2 6 10", "3 2 3 12"],
      outputs: ["24", "0"],
      wrong: "14",
      why: "只把两个边界之间的键计入总和，等于端点也计入。",
      hint: "先输入长度 n（1 到 40），再输入 n 个绝对值不超过 1000 的整数。按给定次序插入严格 BST，键互异。区间端点为 5 和 10。没有符合条件的键时，列举题输出 NONE。",
      anchor: "int x = p->x >= 5 && p->x <= 10 ? p->x : 0;",
      code: String.raw`#include <stdio.h>
typedef struct Node {
    int x;
    struct Node *left, *right;
} Node;
int sum(Node *p) {
    if (!p)
        return 0;
    // 关键一步
    int x = p->x >= 5 && p->x <= 10 ? p->x : 0;
    return x + sum(p->left) + sum(p->right);
}
int main(void) {
    int n, a[40];
    if (scanf("%d", &n) != 1 || n < 1 || n > 40)
        return 1;
    for (int i = 0; i < n; i++) {
        if (scanf("%d", &a[i]) != 1 || a[i] < -1000 || a[i] > 1000)
            return 1;
    }
    Node t[40] = {0}, *root = NULL;
    for (int i = 0; i < n; i++) {
        t[i].x = a[i];
        Node **p = &root;
        while (*p) {
            if (a[i] == (*p)->x)
                return 1;
            p = a[i] < (*p)->x ? &(*p)->left : &(*p)->right;
        }
        *p = t + i;
    }
    printf("%d", sum(root));
    return 0;
}`,
    },
    {
      title: "开区间内的最小键",
      inputs: ["6 8 4 12 2 6 10", "3 2 3 12"],
      outputs: ["6", "NONE"],
      wrong: "10",
      why: "严格大于 5 才能作为候选。最后还要检查候选是否严格小于 10。",
      hint: "先输入长度 n（1 到 40），再输入 n 个绝对值不超过 1000 的整数。按给定次序插入严格 BST，键互异。区间端点为 5 和 10。没有符合条件的键时，列举题输出 NONE。",
      anchor: "if (ans && ans->x < 10)",
      code: String.raw`#include <stdio.h>
typedef struct Node {
    int x;
    struct Node *left, *right;
} Node;
int main(void) {
    int n, a[40];
    if (scanf("%d", &n) != 1 || n < 1 || n > 40)
        return 1;
    for (int i = 0; i < n; i++) {
        if (scanf("%d", &a[i]) != 1 || a[i] < -1000 || a[i] > 1000)
            return 1;
    }
    Node t[40] = {0}, *root = NULL;
    for (int i = 0; i < n; i++) {
        t[i].x = a[i];
        Node **p = &root;
        while (*p) {
            if (a[i] == (*p)->x)
                return 1;
            p = a[i] < (*p)->x ? &(*p)->left : &(*p)->right;
        }
        *p = t + i;
    }
    Node *ans = NULL;
    while (root) {
        if (root->x > 5) {
            ans = root;
            root = root->left;
        } else
            root = root->right;
    }
    // 关键一步
    if (ans && ans->x < 10)
        printf("%d", ans->x);
    else
        puts("NONE");
    return 0;
}`,
    },
    {
      title: "由大到小列出闭区间内的键",
      inputs: ["6 8 4 12 2 6 10", "3 2 3 12"],
      outputs: ["10 8 6", "NONE"],
      wrong: "6 8 10",
      why: "右子树先访问。等于上界不再进入右边，等于下界不再进入左边。",
      hint: "先输入长度 n（1 到 40），再输入 n 个绝对值不超过 1000 的整数。按给定次序插入严格 BST，键互异。区间端点为 5 和 10。没有符合条件的键时，列举题输出 NONE。",
      anchor: "if (p->x < 10)",
      code: String.raw`#include <stdio.h>
typedef struct Node {
    int x;
    struct Node *left, *right;
} Node;
int shown = 0;
void show(Node *p) {
    if (!p)
        return;
    // 关键一步
    if (p->x < 10)
        show(p->right);
    if (p->x >= 5 && p->x <= 10) {
        printf("%d ", p->x);
        shown++;
    }
    if (p->x > 5)
        show(p->left);
}
int main(void) {
    int n, a[40];
    if (scanf("%d", &n) != 1 || n < 1 || n > 40)
        return 1;
    for (int i = 0; i < n; i++) {
        if (scanf("%d", &a[i]) != 1 || a[i] < -1000 || a[i] > 1000)
            return 1;
    }
    Node t[40] = {0}, *root = NULL;
    for (int i = 0; i < n; i++) {
        t[i].x = a[i];
        Node **p = &root;
        while (*p) {
            if (a[i] == (*p)->x)
                return 1;
            p = a[i] < (*p)->x ? &(*p)->left : &(*p)->right;
        }
        *p = t + i;
    }
    show(root);
    if (!shown)
        puts("NONE");
    return 0;
}`,
    },
  ],
  "x-list": [
    {
      title: "统计偶数链的长度",
      inputs: ["5 2 1 4 3 6", "2 7 5"],
      outputs: ["3", "0"],
      wrong: "2",
      why: "每个结点恰好访问一次，遇到偶数就加一。",
      hint: "先输入长度 n（1 到 40），再输入 n 个绝对值不超过 1000 的整数。位置从 1 起，空链输出 NONE。",
      anchor: "for (Node *p = head; p; p = p->next)",
      code: String.raw`#include <stdio.h>
typedef struct Node {
    int x;
    struct Node *next;
} Node;
int main(void) {
    int n, a[40];
    if (scanf("%d", &n) != 1 || n < 1 || n > 40)
        return 1;
    for (int i = 0; i < n; i++) {
        if (scanf("%d", &a[i]) != 1 || a[i] < -1000 || a[i] > 1000)
            return 1;
    }
    Node nodes[40];
    for (int i = 0; i < n; i++) {
        nodes[i].x = a[i];
        nodes[i].next = i + 1 < n ? &nodes[i + 1] : NULL;
    }
    Node *head = nodes;
    int count = 0;
    // 关键一步
    for (Node *p = head; p; p = p->next)
        count += p->x % 2 == 0;
    printf("%d", count);
    return 0;
}`,
    },
    {
      title: "头插法收集奇数",
      inputs: ["5 2 1 4 3 6", "2 7 5"],
      outputs: ["3 1", "5 7"],
      wrong: "1 3",
      why: "头插让后遇到的奇数先输出。改 next 前先保存原来的后继。",
      hint: "先输入长度 n（1 到 40），再输入 n 个绝对值不超过 1000 的整数。位置从 1 起，空链输出 NONE。",
      anchor: "head->next = odd;",
      code: String.raw`#include <stdio.h>
typedef struct Node {
    int x;
    struct Node *next;
} Node;
int main(void) {
    int n, a[40];
    if (scanf("%d", &n) != 1 || n < 1 || n > 40)
        return 1;
    for (int i = 0; i < n; i++) {
        if (scanf("%d", &a[i]) != 1 || a[i] < -1000 || a[i] > 1000)
            return 1;
    }
    Node nodes[40];
    for (int i = 0; i < n; i++) {
        nodes[i].x = a[i];
        nodes[i].next = i + 1 < n ? &nodes[i + 1] : NULL;
    }
    Node *head = nodes;
    Node *odd = NULL;
    while (head) {
        Node *next = head->next;
        if (head->x % 2 != 0) {
            // 关键一步
            head->next = odd;
            odd = head;
        }
        head = next;
    }
    if (!odd)
        puts("NONE");
    for (Node *p = odd; p; p = p->next)
        printf("%d ", p->x);
    return 0;
}`,
    },
    {
      title: "原地删除偶数结点",
      inputs: ["5 2 1 4 3 6", "2 7 5"],
      outputs: ["1 3", "7 5"],
      wrong: "3 1",
      why: "指向链接的指针能统一处理删除首结点和内部结点。保留时才向前移动。",
      hint: "先输入长度 n（1 到 40），再输入 n 个绝对值不超过 1000 的整数。位置从 1 起，空链输出 NONE。",
      anchor: "if ((*p)->x % 2 == 0)",
      code: String.raw`#include <stdio.h>
typedef struct Node {
    int x;
    struct Node *next;
} Node;
int main(void) {
    int n, a[40];
    if (scanf("%d", &n) != 1 || n < 1 || n > 40)
        return 1;
    for (int i = 0; i < n; i++) {
        if (scanf("%d", &a[i]) != 1 || a[i] < -1000 || a[i] > 1000)
            return 1;
    }
    Node nodes[40];
    for (int i = 0; i < n; i++) {
        nodes[i].x = a[i];
        nodes[i].next = i + 1 < n ? &nodes[i + 1] : NULL;
    }
    Node *head = nodes;
    Node **p = &head;
    while (*p) {
        // 关键一步
        if ((*p)->x % 2 == 0)
            *p = (*p)->next;
        else
            p = &(*p)->next;
    }
    if (!head)
        puts("NONE");
    for (Node *q = head; q; q = q->next)
        printf("%d ", q->x);
    return 0;
}`,
    },
    {
      title: "按位置奇偶稳定重排",
      inputs: ["5 2 1 4 3 6", "2 7 5"],
      outputs: ["2 4 6 1 3", "7 5"],
      wrong: "1 3 2 4 6",
      why: "按位置而不是数值分组，奇数位置先输出。交替尾插并保留偶数链首地址。",
      hint: "先输入长度 n（1 到 40），再输入 n 个绝对值不超过 1000 的整数。位置从 1 起，空链输出 NONE。",
      anchor: "*tail[k] = head;",
      code: String.raw`#include <stdio.h>
typedef struct Node {
    int x;
    struct Node *next;
} Node;
int main(void) {
    int n, a[40];
    if (scanf("%d", &n) != 1 || n < 1 || n > 40)
        return 1;
    for (int i = 0; i < n; i++) {
        if (scanf("%d", &a[i]) != 1 || a[i] < -1000 || a[i] > 1000)
            return 1;
    }
    Node nodes[40];
    for (int i = 0; i < n; i++) {
        nodes[i].x = a[i];
        nodes[i].next = i + 1 < n ? &nodes[i + 1] : NULL;
    }
    Node *head = nodes;
    Node *a1 = NULL, *b = NULL, **tail[2] = {&a1, &b};
    int k = 0;
    while (head) {
        Node *next = head->next;
        head->next = NULL;
        // 关键一步
        *tail[k] = head;
        tail[k] = &head->next;
        k = 1 - k;
        head = next;
    }
    *tail[0] = b;
    for (Node *p = a1; p; p = p->next)
        printf("%d ", p->x);
    return 0;
}`,
    },
  ],
  "x-stack": [
    {
      title: "左侧第一个严格更小值的下标",
      inputs: ["5 3 3 2 5 1", "3 1 2 2"],
      outputs: ["0 0 0 3 0", "0 1 1"],
      wrong: "0 1 0 3 0",
      why: "弹掉大于等于当前值的下标，剩下的栈顶才满足严格更小。",
      hint: "先输入长度 n（1 到 40），再输入 n 个绝对值不超过 1000 的整数。位置从 1 起，不存在时输出 0。",
      anchor: "while (top && a[s[top - 1]] >= a[i])",
      code: String.raw`#include <stdio.h>

int main(void) {
    int n, a[40];
    if (scanf("%d", &n) != 1 || n < 1 || n > 40)
        return 1;
    for (int i = 0; i < n; i++) {
        if (scanf("%d", &a[i]) != 1 || a[i] < -1000 || a[i] > 1000)
            return 1;
    }
    int s[40], top = 0;
    for (int i = 0; i < n; i++) {
        // 关键一步
        while (top && a[s[top - 1]] >= a[i])
            top--;
        printf("%d ", top ? s[top - 1] + 1 : 0);
        s[top++] = i;
    }
    return 0;
}`,
    },
    {
      title: "右侧第一个不大于自己的位置",
      inputs: ["5 3 3 2 5 1", "3 1 2 2"],
      outputs: ["2 3 5 5 0", "0 3 0"],
      wrong: "3 3 5 5 0",
      why: "从右往左扫描，这次保留相等的元素，只弹出严格更大的。",
      hint: "先输入长度 n（1 到 40），再输入 n 个绝对值不超过 1000 的整数。位置从 1 起，不存在时输出 0。",
      anchor: "while (top && a[s[top - 1]] > a[i])",
      code: String.raw`#include <stdio.h>

int main(void) {
    int n, a[40];
    if (scanf("%d", &n) != 1 || n < 1 || n > 40)
        return 1;
    for (int i = 0; i < n; i++) {
        if (scanf("%d", &a[i]) != 1 || a[i] < -1000 || a[i] > 1000)
            return 1;
    }
    int s[40], top = 0;
    int out[40];
    for (int i = n - 1; i >= 0; i--) {
        // 关键一步
        while (top && a[s[top - 1]] > a[i])
            top--;
        out[i] = top ? s[top - 1] + 1 : 0;
        s[top++] = i;
    }
    for (int i = 0; i < n; i++)
        printf("%d ", out[i]);
    return 0;
}`,
    },
    {
      title: "没有右侧更小值的元素个数",
      inputs: ["5 3 3 2 5 1", "3 1 2 2"],
      outputs: ["1", "3"],
      wrong: "2",
      why: "每次弹出的都是刚找到答案的下标，最后留下的都没等到更小值。",
      hint: "先输入长度 n（1 到 40），再输入 n 个绝对值不超过 1000 的整数。位置从 1 起，不存在时输出 0。",
      anchor: "while (top && a[s[top - 1]] > a[i])",
      code: String.raw`#include <stdio.h>

int main(void) {
    int n, a[40];
    if (scanf("%d", &n) != 1 || n < 1 || n > 40)
        return 1;
    for (int i = 0; i < n; i++) {
        if (scanf("%d", &a[i]) != 1 || a[i] < -1000 || a[i] > 1000)
            return 1;
    }
    int s[40], top = 0;
    for (int i = 0; i < n; i++) {
        // 关键一步
        while (top && a[s[top - 1]] > a[i])
            top--;
        s[top++] = i;
    }
    printf("%d", top);
    return 0;
}`,
    },
    {
      title: "到右侧首个严格更大值的距离",
      inputs: ["5 3 3 2 5 1", "3 1 2 2"],
      outputs: ["3 2 1 0 0", "1 0 0"],
      wrong: "1 2 1 0 0",
      why: "维护值不增的下标栈。新值更大时，当前下标减去被弹出下标就是距离。",
      hint: "先输入长度 n（1 到 40），再输入 n 个绝对值不超过 1000 的整数。位置从 1 起，不存在时输出 0。",
      anchor: "out[j] = i - j;",
      code: String.raw`#include <stdio.h>

int main(void) {
    int n, a[40];
    if (scanf("%d", &n) != 1 || n < 1 || n > 40)
        return 1;
    for (int i = 0; i < n; i++) {
        if (scanf("%d", &a[i]) != 1 || a[i] < -1000 || a[i] > 1000)
            return 1;
    }
    int s[40], top = 0;
    int out[40] = {0};
    for (int i = 0; i < n; i++) {
        while (top && a[s[top - 1]] < a[i]) {
            int j = s[--top];
            // 关键一步
            out[j] = i - j;
        }
        s[top++] = i;
    }
    for (int i = 0; i < n; i++)
        printf("%d ", out[i]);
    return 0;
}`,
    },
  ],
};
