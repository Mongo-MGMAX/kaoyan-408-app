import type { Lab } from "../practical";

const euler: Lab = {
  id: "algo-43",
  title: "无向图邻接矩阵欧拉路径判定",
  word: "for",
  prompt:
    "给定含 n 个顶点的简单无向图（顶点编号 0 到 n−1，无自环、无重边），以邻接矩阵 g 存储（g[u][v] 为 1 表示有边，0 表示无边，1 ≤ n ≤ 100）。若整张图连通（全部 n 个顶点属于同一连通分量）且度为奇数的顶点个数为 0 或 2，则存在欧拉路径，返回 1；否则返回 0。输入 n m 及 m 条无向边 u v。请写出设计思想、C 函数实现及复杂度分析。",
  question: "由两个互不相连的三角形组成的 6 顶点无向图，是否存在欧拉路径？",
  right: "不存在",
  wrong: "存在",
  anchor: "odd == 0 || odd == 2",
  why: "欧拉路径的判定不能只数奇度顶点数，还必须验证图的连通性。先从顶点 0 出发做 BFS/DFS 统计可达顶点数是否等于 n，再逐行累加度数统计奇度顶点数，两者同时满足才返回 1。",
  task: "构造两个分离三角形（全偶度但不连通）与星形图 K1,3（连通但 4 个奇度点），对比输出。",
  cost: "BFS 扫描邻接矩阵与统计度数均为时间 O(n²)，队列与访问标记数组占辅助空间 O(n)。",
  pre: "#include <stdio.h>\n#define MAXV 100\n",
  stub: "int hasEulerPath(int n, int g[][MAXV])",
  solution: `int hasEulerPath(int n, int g[][MAXV]) {
    int vis[MAXV] = {0}, q[MAXV];
    int head = 0, tail = 0;
    vis[0] = 1;
    q[tail++] = 0;
    while (head < tail) {
        int u = q[head++];
        for (int v = 0; v < n; v++) {
            if (g[u][v] && !vis[v]) {
                vis[v] = 1;
                q[tail++] = v;
            }
        }
    }
    if (tail != n) return 0;
    int odd = 0;
    for (int i = 0; i < n; i++) {
        int deg = 0;
        for (int j = 0; j < n; j++) deg += g[i][j];
        if (deg & 1) odd++;
    }
    return (odd == 0 || odd == 2) ? 1 : 0;
}`,
  driver: String.raw`
int main(void) {
    int n, m, g[MAXV][MAXV] = {0};
    if (scanf("%d%d", &n, &m) != 2 || n < 1 || n > MAXV || m < 0 || m > n * (n - 1) / 2) return 1;
    for (int i = 0; i < m; i++) {
        int u, v;
        if (scanf("%d%d", &u, &v) != 2 || u < 0 || v < 0 || u >= n || v >= n || u == v) return 1;
        g[u][v] = g[v][u] = 1;
    }
    printf("%d\n", hasEulerPath(n, g));
    return 0;
}`,
  cases: [
    ["4 4\n0 1\n1 2\n2 0\n2 3", "1"],
    ["1 0", "1"],
    ["4 4\n0 1\n1 2\n2 3\n3 0", "1"],
    ["6 6\n0 1\n1 2\n2 0\n3 4\n4 5\n5 3", "0"],
    ["4 3\n0 1\n0 2\n0 3", "0"],
    ["4 2\n0 1\n1 2", "0"],
  ],
};

const kVertices: Lab = {
  id: "algo-44",
  title: "有向图邻接矩阵统计 K 顶点个数",
  word: "for",
  prompt:
    "在简单有向图中，若某顶点的出度严格大于入度，则称该顶点为 K 顶点（仿 408 经典）。给定 n 个顶点的有向图邻接矩阵 g（顶点编号 0 到 n−1，1 ≤ n ≤ 100，g[u][v] 为 1 表示存在有向边 u→v，无自环与重边），编写函数返回图中 K 顶点的总数。输入 n m 及 m 条有向边 u v。请写出设计思想、C 函数实现及复杂度分析。",
  question: "含 4 个顶点的有向图中，出度严格大于入度的 K 顶点最多有几个？",
  right: "3 个",
  wrong: "4 个",
  anchor: "outDeg > inDeg",
  why: "邻接矩阵中第 i 行的 1 的个数即顶点 i 的出度，第 i 列的 1 的个数即顶点 i 的入度。逐顶点同时扫描其所在行与列即可比较 outDeg > inDeg，无需额外开设入度、出度数组，空间压缩至 O(1)。",
  task: "构造有向环（所有顶点出入度相等）与星形汇点图（n−1 个点指向同一个点），检验边界。",
  cost: "对每个顶点扫描一行和一列，时间 O(n²)，仅用常数个计数变量，辅助空间 O(1)。",
  pre: "#include <stdio.h>\n#define MAXV 100\n",
  stub: "int countKVertices(int n, int g[][MAXV])",
  solution: `int countKVertices(int n, int g[][MAXV]) {
    int cnt = 0;
    for (int i = 0; i < n; i++) {
        int outDeg = 0, inDeg = 0;
        for (int j = 0; j < n; j++) {
            outDeg += g[i][j];
            inDeg += g[j][i];
        }
        if (outDeg > inDeg) cnt++;
    }
    return cnt;
}`,
  driver: String.raw`
int main(void) {
    int n, m, g[MAXV][MAXV] = {0};
    if (scanf("%d%d", &n, &m) != 2 || n < 1 || n > MAXV || m < 0 || m > n * (n - 1)) return 1;
    for (int i = 0; i < m; i++) {
        int u, v;
        if (scanf("%d%d", &u, &v) != 2 || u < 0 || v < 0 || u >= n || v >= n || u == v) return 1;
        g[u][v] = 1;
    }
    printf("%d\n", countKVertices(n, g));
    return 0;
}`,
  cases: [
    ["4 5\n0 1\n0 2\n0 3\n1 2\n2 3", "1"],
    ["1 0", "0"],
    ["4 4\n0 1\n1 2\n2 3\n3 0", "0"],
    ["5 4\n0 1\n0 2\n0 3\n0 4", "1"],
    ["5 7\n0 1\n0 2\n0 3\n1 3\n1 4\n2 4\n3 4", "2"],
    ["5 4\n0 4\n1 4\n2 4\n3 4", "4"],
  ],
};

const uniqueTopo: Lab = {
  id: "algo-45",
  title: "判定有向图是否存在唯一拓扑序列",
  word: "while",
  prompt:
    "给定含 n 个顶点的简单有向图邻接矩阵 g（顶点编号 0 到 n−1，1 ≤ n ≤ 100，无自环与重边），判定该图是否存在唯一的拓扑序列（仿 408 经典）。若存在唯一拓扑序列返回 1，否则（无拓扑序列或存在多个拓扑序列）返回 0。输入 n m 及 m 条有向边 u v。请写出设计思想、C 函数实现及复杂度分析。",
  question: "对含唯一拓扑序列的 4 顶点 DAG，每轮 Kahn 拓扑排序队列中最多同时有几个入度为 0 的顶点？",
  right: "1 个",
  wrong: "2 个",
  anchor: "tail - head != 1",
  why: "有向图存在唯一拓扑序列的充要条件是：执行 Kahn 拓扑排序时，每一轮队列中恰有 1 个入度为 0 的候选顶点，且最终累计输出全部 n 个顶点。若某轮候选数大于 1 则序列不唯一；若提前清空且输出数不足 n 则存在环。",
  task: "在链式 DAG 上先加一条跨步边 0→2，再改造成尾部带环图 0→1→2→3→1，观察输出变化。",
  cost: "统计入度与拓扑剥离各扫描邻接矩阵一次，时间 O(n²)；入度数组与队列占辅助空间 O(n)。",
  pre: "#include <stdio.h>\n#define MAXV 100\n",
  stub: "int hasUniqueTopo(int n, int g[][MAXV])",
  solution: `int hasUniqueTopo(int n, int g[][MAXV]) {
    int indeg[MAXV] = {0}, q[MAXV];
    for (int u = 0; u < n; u++)
        for (int v = 0; v < n; v++)
            indeg[v] += g[u][v];
    int head = 0, tail = 0;
    for (int v = 0; v < n; v++)
        if (indeg[v] == 0) q[tail++] = v;
    int visited = 0;
    while (head < tail) {
        if (tail - head != 1) return 0;
        int u = q[head++];
        visited++;
        for (int v = 0; v < n; v++) {
            if (g[u][v] && --indeg[v] == 0) q[tail++] = v;
        }
    }
    return visited == n ? 1 : 0;
}`,
  driver: String.raw`
int main(void) {
    int n, m, g[MAXV][MAXV] = {0};
    if (scanf("%d%d", &n, &m) != 2 || n < 1 || n > MAXV || m < 0 || m > n * (n - 1)) return 1;
    for (int i = 0; i < m; i++) {
        int u, v;
        if (scanf("%d%d", &u, &v) != 2 || u < 0 || v < 0 || u >= n || v >= n || u == v) return 1;
        g[u][v] = 1;
    }
    printf("%d\n", hasUniqueTopo(n, g));
    return 0;
}`,
  cases: [
    ["4 4\n0 1\n1 2\n2 3\n0 2", "1"],
    ["1 0", "1"],
    ["4 4\n0 1\n0 2\n1 3\n2 3", "0"],
    ["3 3\n0 1\n1 2\n2 0", "0"],
    ["4 2\n0 1\n2 3", "0"],
    ["4 4\n0 1\n1 2\n2 3\n3 1", "0"],
  ],
};

const graphIsTree: Lab = {
  id: "algo-46",
  title: "判定无向图是否为一棵树",
  word: "while",
  prompt:
    "给定含 n 个顶点（编号 0 到 n−1，1 ≤ n ≤ 1000）与 m 条无向边（0 ≤ m ≤ 5000）的边集数组 edges。判断该无向图是否构成一棵树：若是返回 1，否则返回 0（可能存在不连通、环、重边或自环）。输入 n m 及 m 对端点 u v。请写出设计思想、C 函数实现及复杂度分析。",
  question: "4 个顶点、3 条边的无向图一定是一棵树吗？",
  right: "不一定",
  wrong: "一定",
  anchor: "if (a == b) return 0;",
  why: "无向图是树的充要条件是边数恰好为 n−1 且无环（等价于连通且无环）。先判 m != n−1 快速剪枝，再用并查集逐条合并端点；若某条边两端已属同一集合则必有环（含重边与自环），否则 n−1 次成功合并恰好连通全部 n 个顶点。",
  task: "构造“一个三角形加一个孤立点”（n=4, m=3）检验只判边数的反例。",
  cost: "并查集路径压缩时间近似 O(n + m·α(n))，parent 数组占辅助空间 O(n)。",
  pre: "#include <stdio.h>\n#define MAXV 1000\n#define MAXE 5000\ntypedef struct Edge { int u, v; } Edge;\n",
  stub: "int isTree(int n, int m, const Edge edges[])",
  solution: `int isTree(int n, int m, const Edge edges[]) {
    if (m != n - 1) return 0;
    int parent[MAXV];
    for (int i = 0; i < n; i++) parent[i] = i;
    for (int i = 0; i < m; i++) {
        int a = edges[i].u, b = edges[i].v;
        while (parent[a] != a) {
            parent[a] = parent[parent[a]];
            a = parent[a];
        }
        while (parent[b] != b) {
            parent[b] = parent[parent[b]];
            b = parent[b];
        }
        if (a == b) return 0;
        parent[a] = b;
    }
    return 1;
}`,
  driver: String.raw`
int main(void) {
    int n, m;
    Edge edges[MAXE];
    if (scanf("%d%d", &n, &m) != 2 || n < 1 || n > MAXV || m < 0 || m > MAXE) return 1;
    for (int i = 0; i < m; i++) {
        if (scanf("%d%d", &edges[i].u, &edges[i].v) != 2 ||
            edges[i].u < 0 || edges[i].u >= n || edges[i].v < 0 || edges[i].v >= n) return 1;
    }
    printf("%d\n", isTree(n, m, edges));
    return 0;
}`,
  cases: [
    ["5 4\n0 1\n0 2\n1 3\n1 4", "1"],
    ["1 0", "1"],
    ["4 3\n0 1\n1 2\n2 0", "0"],
    ["4 4\n0 1\n1 2\n2 3\n3 0", "0"],
    ["4 2\n0 1\n2 3", "0"],
    ["6 5\n0 1\n1 2\n2 3\n3 4\n4 5", "1"],
  ],
};

const bipartite: Lab = {
  id: "algo-47",
  title: "BFS 二染色判定无向二分图",
  word: "while",
  prompt:
    "给定含 n 个顶点的简单无向图邻接矩阵 g（顶点编号 0 到 n−1，1 ≤ n ≤ 100，图可能不连通）。判断该图是否为二分图（可将顶点集划分为两个互不相交的子集，使每条边的两端点分属不同子集）：若是返回 1，否则返回 0。输入 n m 及 m 条无向边 u v。请写出设计思想、C 函数实现及复杂度分析。",
  question: "一个由“单条边 0−1”和“三角形 2−3−4”构成的非连通无向图是二分图吗？",
  right: "不是",
  wrong: "是",
  anchor: "color[v] == color[u]",
  why: "无向图是二分图当且仅当不含奇数长度的环。用 1 和 -1 交替染色：外层必须遍历每个未染色顶点启动 BFS，以防非连通图漏检其他连通分量中的奇环；扩展邻接点时若发现同色则立刻返回 0。",
  task: "对比四元偶环 C4 与五元奇环 C5，再把奇环放在非 0 连通分量测试。",
  cost: "每个顶点最多入队一次，邻接矩阵遍历时间 O(n²)；颜色数组与队列占辅助空间 O(n)。",
  pre: "#include <stdio.h>\n#define MAXV 100\n",
  stub: "int isBipartite(int n, int g[][MAXV])",
  solution: `int isBipartite(int n, int g[][MAXV]) {
    int color[MAXV] = {0}, q[MAXV];
    for (int s = 0; s < n; s++) {
        if (color[s] != 0) continue;
        int head = 0, tail = 0;
        color[s] = 1;
        q[tail++] = s;
        while (head < tail) {
            int u = q[head++];
            for (int v = 0; v < n; v++) {
                if (!g[u][v]) continue;
                if (color[v] == 0) {
                    color[v] = -color[u];
                    q[tail++] = v;
                } else if (color[v] == color[u]) {
                    return 0;
                }
            }
        }
    }
    return 1;
}`,
  driver: String.raw`
int main(void) {
    int n, m, g[MAXV][MAXV] = {0};
    if (scanf("%d%d", &n, &m) != 2 || n < 1 || n > MAXV || m < 0 || m > n * (n - 1) / 2) return 1;
    for (int i = 0; i < m; i++) {
        int u, v;
        if (scanf("%d%d", &u, &v) != 2 || u < 0 || v < 0 || u >= n || v >= n || u == v) return 1;
        g[u][v] = g[v][u] = 1;
    }
    printf("%d\n", isBipartite(n, g));
    return 0;
}`,
  cases: [
    ["4 4\n0 1\n1 2\n2 3\n3 0", "1"],
    ["1 0", "1"],
    ["3 3\n0 1\n1 2\n2 0", "0"],
    ["5 4\n0 1\n2 3\n3 4\n4 2", "0"],
    ["5 6\n0 2\n0 3\n0 4\n1 2\n1 3\n1 4", "1"],
    ["5 5\n0 1\n1 2\n2 3\n3 4\n4 0", "0"],
  ],
};

const bfsShortestPaths: Lab = {
  id: "algo-48",
  title: "无权图单源最短路与路径条数统计",
  word: "while",
  prompt:
    "给定含 n 个顶点的简单无向无权图邻接矩阵 g（1 ≤ n ≤ 100）及源点 s（0 ≤ s < n）。计算源点 s 到每个顶点 v 的最短路径边数存入 dist[v]（不可达填 -1），同时统计最短路径的不同条数存入 ways[v]（源点 ways[s] = 1，不可达填 0，结果用 64 位整数保存）。输入 n m s 及 m 条无向边 u v，驱动程序分两行输出 dist 与 ways 数组。请写出设计思想、C 函数实现及复杂度分析。",
  question: "菱形图 0−1、0−2、1−3、2−3 中再加一条同层边 1−2，从 0 到 3 的最短路径有几条？",
  right: "2 条",
  wrong: "4 条",
  anchor: "dist[v] == dist[u] + 1",
  why: "BFS 按距离严格递增出队，天然形成最短路 DAG。首次访问 v 时置 dist[v]=dist[u]+1、ways[v]=ways[u] 并入队；若 v 已访问且恰满足 dist[v]==dist[u]+1，则将 ways[u] 累加到 ways[v]（不重复入队），同层边与回退边自然被忽略。",
  task: "在菱形图加入同层边 1−2 验证不误计数，再测试含孤立分量的非连通图。",
  cost: "每个顶点仅入队一次，邻接矩阵扫描时间 O(n²)；队列占辅助空间 O(n)。",
  pre: "#include <stdio.h>\n#define MAXV 100\n",
  stub: "void bfsShortestCount(int n, int g[][MAXV], int s, int dist[], long long ways[])",
  solution: `void bfsShortestCount(int n, int g[][MAXV], int s, int dist[], long long ways[]) {
    int q[MAXV], head = 0, tail = 0;
    for (int i = 0; i < n; i++) {
        dist[i] = -1;
        ways[i] = 0;
    }
    dist[s] = 0;
    ways[s] = 1;
    q[tail++] = s;
    while (head < tail) {
        int u = q[head++];
        for (int v = 0; v < n; v++) {
            if (!g[u][v]) continue;
            if (dist[v] == -1) {
                dist[v] = dist[u] + 1;
                ways[v] = ways[u];
                q[tail++] = v;
            } else if (dist[v] == dist[u] + 1) {
                ways[v] += ways[u];
            }
        }
    }
}`,
  driver: String.raw`
int main(void) {
    int n, m, s, g[MAXV][MAXV] = {0}, dist[MAXV];
    long long ways[MAXV];
    if (scanf("%d%d%d", &n, &m, &s) != 3 || n < 1 || n > MAXV || m < 0 || m > n * (n - 1) / 2 || s < 0 || s >= n) return 1;
    for (int i = 0; i < m; i++) {
        int u, v;
        if (scanf("%d%d", &u, &v) != 2 || u < 0 || v < 0 || u >= n || v >= n || u == v) return 1;
        g[u][v] = g[v][u] = 1;
    }
    bfsShortestCount(n, g, s, dist, ways);
    for (int i = 0; i < n; i++) printf("%d%c", dist[i], i + 1 == n ? '\n' : ' ');
    for (int i = 0; i < n; i++) printf("%lld%c", ways[i], i + 1 == n ? '\n' : ' ');
    return 0;
}`,
  cases: [
    ["4 4 0\n0 1\n0 2\n1 3\n2 3", "0 1 1 2\n1 1 1 2"],
    ["1 0 0", "0\n1"],
    ["5 3 0\n0 1\n1 2\n3 4", "0 1 2 -1 -1\n1 1 1 0 0"],
    ["4 5 0\n0 1\n0 2\n1 2\n1 3\n2 3", "0 1 1 2\n1 1 1 2"],
    ["5 6 2\n2 0\n2 1\n0 3\n1 3\n2 4\n4 3", "1 1 0 2 1\n1 1 1 3 1"],
    [
      "8 15 0\n0 1\n0 2\n0 3\n1 4\n1 5\n1 6\n2 4\n2 5\n2 6\n3 4\n3 5\n3 6\n4 7\n5 7\n6 7",
      "0 1 1 1 2 2 2 3\n1 1 1 1 3 3 3 9",
    ],
  ],
};

const dijkstraLab: Lab = {
  id: "algo-49",
  title: "带正权有向图 Dijkstra 单源最短路",
  word: "for",
  prompt:
    "给定含 n 个顶点的带正权有向图邻接矩阵 g（1 ≤ n ≤ 100，边权 1 ≤ w ≤ 10⁶，无边处为 INF = 10⁹，g[i][i] = 0）与源点 s（0 ≤ s < n）。用 O(V²) 朴素 Dijkstra 算法计算 s 到各顶点的最短距离写入 dist 数组，不可达顶点写入 -1。输入 n m s 及 m 条有向边 u v w。请写出设计思想、C 函数实现及复杂度分析。",
  question: "在朴素 Dijkstra 算法中，若边权均为正，每轮选出当前未确定集合中 dist 最小的顶点 u 后，dist[u] 之后还会被改小吗？",
  right: "不会",
  wrong: "可能会",
  anchor: "dist[u] + g[u][v] < dist[v]",
  why: "正权保证任何绕行其他未确定顶点的路径长度都不小于当前最小 dist[u]，因此 u 的最短距离已最终确定。共执行至多 n 轮：每轮先选出未访问且 dist 最小的顶点 u，标记已确定，再用其出边松弛邻居；若本轮找不到可达顶点则提前结束，最后把仍为 INF 的项置为 -1。",
  task: "构造仅有反向边 1→0 的图检验有向性，并把边权调至 10⁶ 检验无穷大阈值是否够大。",
  cost: "外层最多 n 轮，每轮找最小点与松弛各耗时 O(n)，总时间 O(n²)；辅助数组 vis 占空间 O(n)。",
  pre: "#include <stdio.h>\n#define MAXV 100\n#define INF 1000000000\n",
  stub: "void dijkstra(int n, int g[][MAXV], int s, int dist[])",
  solution: `void dijkstra(int n, int g[][MAXV], int s, int dist[]) {
    int vis[MAXV] = {0};
    for (int i = 0; i < n; i++) dist[i] = INF;
    dist[s] = 0;
    for (int iter = 0; iter < n; iter++) {
        int u = -1;
        for (int i = 0; i < n; i++) {
            if (!vis[i] && dist[i] < INF && (u == -1 || dist[i] < dist[u]))
                u = i;
        }
        if (u == -1) break;
        vis[u] = 1;
        for (int v = 0; v < n; v++) {
            if (!vis[v] && g[u][v] < INF && dist[u] + g[u][v] < dist[v])
                dist[v] = dist[u] + g[u][v];
        }
    }
    for (int i = 0; i < n; i++)
        if (dist[i] == INF) dist[i] = -1;
}`,
  driver: String.raw`
int main(void) {
    int n, m, s, g[MAXV][MAXV], dist[MAXV];
    if (scanf("%d%d%d", &n, &m, &s) != 3 || n < 1 || n > MAXV || m < 0 || s < 0 || s >= n) return 1;
    for (int i = 0; i < n; i++)
        for (int j = 0; j < n; j++)
            g[i][j] = (i == j) ? 0 : INF;
    for (int i = 0; i < m; i++) {
        int u, v, w;
        if (scanf("%d%d%d", &u, &v, &w) != 3 || u < 0 || v < 0 || u >= n || v >= n || w <= 0 || w > 1000000) return 1;
        if (w < g[u][v]) g[u][v] = w;
    }
    dijkstra(n, g, s, dist);
    for (int i = 0; i < n; i++) printf("%d%c", dist[i], i + 1 == n ? '\n' : ' ');
    return 0;
}`,
  cases: [
    ["5 7 0\n0 1 10\n0 2 3\n2 1 4\n2 3 8\n2 4 2\n4 3 1\n1 3 2", "0 7 3 6 5"],
    ["1 0 0", "0"],
    ["4 2 0\n1 0 3\n0 2 5", "0 -1 5 -1"],
    ["3 4 0\n0 1 4\n1 2 5\n2 0 1\n0 2 12", "0 4 9"],
    ["4 5 2\n2 0 5\n2 1 2\n1 0 3\n1 3 6\n0 3 1", "5 2 0 6"],
    ["5 4 0\n0 1 1000000\n1 2 1000000\n2 3 1000000\n3 4 1000000", "0 1000000 2000000 3000000 4000000"],
  ],
};

const primLab: Lab = {
  id: "algo-50",
  title: "Prim 算法求无向网最小生成树权值和",
  word: "for",
  prompt:
    "给定含 n 个顶点的无向带正权连通网邻接矩阵 g（1 ≤ n ≤ 100，边权 1 ≤ w ≤ 10⁶，无边处为 INF = 10⁹，g[i][i] = 0）。使用 O(V²) 朴素 Prim 算法求最小生成树的边权总和；若图不连通则无法构成生成树，返回 -1。输入 n m 及 m 条无向边 u v w。请写出设计思想、C 函数实现及复杂度分析。",
  question: "无向三角形边权为 (0,1)=4、(0,2)=5、(1,2)=2，Prim 最小生成树权值和是多少？",
  right: "6",
  wrong: "9",
  anchor: "g[u][v] < lowcost[v]",
  why: "Prim 维护已选顶点集合 U 到树外各顶点 v 的单条最短连边权 lowcost[v]（注意不是到源点的累加路径，这是与 Dijkstra 的根本区别）。每轮选出 lowcost 最小的树外顶点 u 并入集合并累加权值；若某轮找不到 lowcost < INF 的顶点，说明图不连通，返回 -1。",
  task: "用三角形 (0,1)=4、(0,2)=5、(1,2)=2 区分 Prim 的更新式与 Dijkstra 的松弛式。",
  cost: "共选 n 个顶点，每轮扫描 lowcost 与更新邻接行各用时 O(n)，总时间 O(n²)，辅助空间 O(n)。",
  pre: "#include <stdio.h>\n#define MAXV 100\n#define INF 1000000000\n",
  stub: "int primMST(int n, int g[][MAXV])",
  solution: `int primMST(int n, int g[][MAXV]) {
    int lowcost[MAXV], inMST[MAXV] = {0};
    for (int i = 0; i < n; i++) lowcost[i] = INF;
    lowcost[0] = 0;
    int total = 0;
    for (int iter = 0; iter < n; iter++) {
        int u = -1;
        for (int i = 0; i < n; i++) {
            if (!inMST[i] && lowcost[i] < INF && (u == -1 || lowcost[i] < lowcost[u]))
                u = i;
        }
        if (u == -1) return -1;
        inMST[u] = 1;
        total += lowcost[u];
        for (int v = 0; v < n; v++) {
            if (!inMST[v] && g[u][v] < lowcost[v])
                lowcost[v] = g[u][v];
        }
    }
    return total;
}`,
  driver: String.raw`
int main(void) {
    int n, m, g[MAXV][MAXV];
    if (scanf("%d%d", &n, &m) != 2 || n < 1 || n > MAXV || m < 0) return 1;
    for (int i = 0; i < n; i++)
        for (int j = 0; j < n; j++)
            g[i][j] = (i == j) ? 0 : INF;
    for (int i = 0; i < m; i++) {
        int u, v, w;
        if (scanf("%d%d%d", &u, &v, &w) != 3 || u < 0 || v < 0 || u >= n || v >= n || w <= 0 || w > 1000000) return 1;
        if (w < g[u][v]) g[u][v] = g[v][u] = w;
    }
    printf("%d\n", primMST(n, g));
    return 0;
}`,
  cases: [
    [
      "6 10\n0 1 6\n0 2 1\n0 3 5\n1 2 5\n1 4 3\n2 3 5\n2 4 6\n2 5 4\n3 5 2\n4 5 6",
      "15",
    ],
    ["1 0", "0"],
    ["4 2\n0 1 2\n2 3 3", "-1"],
    ["3 3\n0 1 4\n0 2 5\n1 2 2", "6"],
    ["4 6\n0 1 5\n0 2 5\n0 3 5\n1 2 5\n1 3 5\n2 3 5", "15"],
    [
      "5 6\n0 1 1000000\n1 2 1000000\n2 3 1000000\n3 4 1000000\n0 4 999999\n1 3 500000",
      "3499999",
    ],
  ],
};

const kruskalLab: Lab = {
  id: "algo-51",
  title: "Kruskal 算法与并查集求最小生成树",
  word: "for",
  prompt:
    "给定含 n 个顶点（编号 0 到 n−1，1 ≤ n ≤ 1000）与 m 条无向带正权边（0 ≤ m ≤ 5000，1 ≤ w ≤ 10⁹）的边集数组 edges（允许重边或自环，可原地排序）。使用 Kruskal 算法配合并查集求最小生成树的总权值（以 long long 返回防止溢出）；若图不连通返回 -1。输入 n m 及 m 条边 u v w。请写出设计思想、C 函数实现及复杂度分析。",
  question: "含 6 个顶点的连通无向网执行 Kruskal 算法时，成功合并几条边后即可提前结束循环？",
  right: "5 条",
  wrong: "6 条",
  anchor: "if (++picked == n - 1) break;",
  why: "按边权从小到大排序后依次考察每条边：用带路径压缩的并查集判断两端点是否已连通，若不在同一分量则安全并入生成树并累加权值，同时自动过滤自环与重边。单顶点 n=1 时需直接返回 0；权值和可能超过 32 位 int 上限，必须用 long long 累计，比较器亦须防减法溢出。",
  task: "构造含重边、自环以及权值和超 2.1×10⁹ 的输入，验证去重与 64 位累加。",
  cost: "按边权排序用时 O(m log m)，并查集判定用时 O(m·α(n))，总时间 O(m log m)；并查集数组占辅助空间 O(n)。",
  pre: "#include <stdio.h>\n#include <stdlib.h>\n#define MAXV 1000\n#define MAXE 5000\ntypedef struct Edge { int u, v, w; } Edge;\n",
  stub: "long long kruskalMST(int n, int m, Edge edges[])",
  solution: `static int cmpEdge(const void *a, const void *b) {
    int wa = ((const Edge *)a)->w;
    int wb = ((const Edge *)b)->w;
    return (wa > wb) - (wa < wb);
}

long long kruskalMST(int n, int m, Edge edges[]) {
    if (n == 1) return 0;
    if (m > 1) qsort(edges, (size_t)m, sizeof(Edge), cmpEdge);
    int parent[MAXV];
    for (int i = 0; i < n; i++) parent[i] = i;
    long long total = 0;
    int picked = 0;
    for (int i = 0; i < m; i++) {
        int a = edges[i].u, b = edges[i].v;
        while (parent[a] != a) {
            parent[a] = parent[parent[a]];
            a = parent[a];
        }
        while (parent[b] != b) {
            parent[b] = parent[parent[b]];
            b = parent[b];
        }
        if (a != b) {
            parent[a] = b;
            total += edges[i].w;
            if (++picked == n - 1) break;
        }
    }
    return picked == n - 1 ? total : -1;
}`,
  driver: String.raw`
int main(void) {
    int n, m;
    Edge edges[MAXE];
    if (scanf("%d%d", &n, &m) != 2 || n < 1 || n > MAXV || m < 0 || m > MAXE) return 1;
    for (int i = 0; i < m; i++) {
        if (scanf("%d%d%d", &edges[i].u, &edges[i].v, &edges[i].w) != 3 ||
            edges[i].u < 0 || edges[i].u >= n || edges[i].v < 0 || edges[i].v >= n ||
            edges[i].w <= 0 || edges[i].w > 1000000000) return 1;
    }
    printf("%lld\n", kruskalMST(n, m, edges));
    return 0;
}`,
  cases: [
    ["6 9\n0 1 4\n0 2 3\n1 2 1\n1 3 2\n2 3 4\n3 4 2\n4 5 6\n3 5 5\n2 4 7", "13"],
    ["1 0", "0"],
    ["5 3\n0 1 4\n1 2 5\n3 4 2", "-1"],
    ["3 5\n0 0 1\n0 1 10\n0 1 2\n1 2 3\n0 2 4", "5"],
    ["6 9\n0 1 2\n1 2 3\n0 2 4\n3 4 1\n4 5 2\n3 5 5\n0 3 10\n2 4 7\n1 5 9", "15"],
    [
      "5 5\n0 1 600000000\n1 2 600000000\n2 3 600000000\n3 4 600000000\n0 4 900000000",
      "2400000000",
    ],
  ],
};

const aoeCritical: Lab = {
  id: "algo-52",
  title: "AOE 网关键路径总长度计算",
  word: "while",
  prompt:
    "给定含 n 个事件顶点的有向带权 AOE 网邻接矩阵 g（顶点编号 0 到 n−1，1 ≤ n ≤ 100）：g[u][v] ≥ 0 表示有向活动 <u,v> 的持续时间（允许为 0 的虚活动），g[u][v] == -1 表示无边。通过拓扑排序递推各事件最早发生时间 ve，返回整个工程的最短工期（即关键路径总长度 max ve[i]）；若图中存在环则返回 -1。输入 n m 及 m 条活动 u v w。请写出设计思想、C 函数实现及复杂度分析。",
  question: "在 AOE 网中，事件 v 的最早发生时间 ve[v] 由所有指向 v 的活动决定，应取各前驱路径长度的什么值？",
  right: "最大值",
  wrong: "最小值",
  anchor: "ve[u] + g[u][v] > ve[v]",
  why: "事件 v 必须等待全部入边活动完工后才能发生，因此 ve[v] = max(ve[u] + w(u,v))。按 Kahn 拓扑序依次松弛每条出边，确保处理 u 时所有指向 u 的前驱均已完成更新；若最终出队顶点数不足 n 则存在环，返回 -1，否则取所有 ve[i] 的最大值即为关键路径长度。",
  task: "试试在 0→3（长 2）与 0→1→2→3（长 3）并存的图中，观察若不等入度归零就扩展会错在哪里。",
  cost: "统计入度与拓扑递推各扫描邻接矩阵一次，时间 O(n²)；indeg、ve 与队列占辅助空间 O(n)。",
  pre: "#include <stdio.h>\n#define MAXV 100\n",
  stub: "int criticalPathLength(int n, int g[][MAXV])",
  solution: `int criticalPathLength(int n, int g[][MAXV]) {
    int indeg[MAXV] = {0}, ve[MAXV] = {0}, q[MAXV];
    for (int u = 0; u < n; u++)
        for (int v = 0; v < n; v++)
            if (g[u][v] >= 0) indeg[v]++;
    int head = 0, tail = 0;
    for (int v = 0; v < n; v++)
        if (indeg[v] == 0) q[tail++] = v;
    while (head < tail) {
        int u = q[head++];
        for (int v = 0; v < n; v++) {
            if (g[u][v] >= 0) {
                if (ve[u] + g[u][v] > ve[v]) ve[v] = ve[u] + g[u][v];
                if (--indeg[v] == 0) q[tail++] = v;
            }
        }
    }
    if (head != n) return -1;
    int ans = 0;
    for (int i = 0; i < n; i++)
        if (ve[i] > ans) ans = ve[i];
    return ans;
}`,
  driver: String.raw`
int main(void) {
    int n, m, g[MAXV][MAXV];
    if (scanf("%d%d", &n, &m) != 2 || n < 1 || n > MAXV || m < 0) return 1;
    for (int i = 0; i < n; i++)
        for (int j = 0; j < n; j++)
            g[i][j] = -1;
    for (int i = 0; i < m; i++) {
        int u, v, w;
        if (scanf("%d%d%d", &u, &v, &w) != 3 || u < 0 || v < 0 || u >= n || v >= n || w < 0 || w > 1000000) return 1;
        if (w > g[u][v]) g[u][v] = w;
    }
    printf("%d\n", criticalPathLength(n, g));
    return 0;
}`,
  cases: [
    ["6 8\n0 1 3\n0 2 2\n1 3 2\n1 4 3\n2 3 4\n2 5 3\n3 5 2\n4 5 1", "8"],
    ["1 0", "0"],
    ["3 3\n0 1 3\n1 2 4\n2 1 2", "-1"],
    ["5 5\n0 1 1\n1 2 1\n2 3 1\n0 3 2\n3 4 10", "13"],
    ["4 4\n0 1 5\n1 2 0\n2 3 4\n0 2 3", "9"],
    ["5 3\n0 1 7\n2 3 4\n3 4 6", "10"],
  ],
};

const quickSelectLab: Lab = {
  id: "algo-53",
  title: "快速选择求数组第 k 小元素",
  word: "while",
  prompt:
    "给定长度为 n 的整数数组 a（1 ≤ n ≤ 10000，元素为 32 位有符号整数，允许重复，允许原地修改）与整数 k（1 ≤ k ≤ n）。基于快速排序的划分思想（QuickSelect），以平均 O(n) 时间返回数组中按非降序排列后的第 k 小元素（k=1 为最小值）。输入 n k 与 n 个整数。请写出设计思想、C 函数实现及复杂度分析。",
  question: "对长度为 n 的数组用快速选择找第 k 小元素，每次划分后需要递归或迭代处理几个子区间？",
  right: "最多 1 个",
  wrong: "2 个",
  anchor: "if (target < lt) r = lt - 1;",
  why: "与完整快排不同，快速选择每次划分后只需沿包含目标下标 target=k−1 的那一侧继续收缩，舍弃另一半，从而使平均总工作量满足 n + n/2 + n/4 + … = O(n)。采用区间中点作枢轴配合三路划分（<、==、>），既避免有序数组退化，又能在线性时间内处理大量重复元素，迭代写法仅需 O(1) 辅助空间。",
  task: "分别测试全相等数组、逆序数组与含 INT_MIN 的边界输入，观察三路划分的收敛速度。",
  cost: "平均时间 O(n)（最坏 O(n²)），迭代实现无需递归栈，辅助空间 O(1)。",
  pre: "#include <stdio.h>\n",
  stub: "int quickSelect(int a[], int n, int k)",
  solution: `int quickSelect(int a[], int n, int k) {
    int target = k - 1;
    int l = 0, r = n - 1;
    while (l <= r) {
        int pivot = a[l + (r - l) / 2];
        int lt = l, i = l, gt = r;
        while (i <= gt) {
            if (a[i] < pivot) {
                int t = a[lt];
                a[lt] = a[i];
                a[i] = t;
                lt++;
                i++;
            } else if (a[i] > pivot) {
                int t = a[i];
                a[i] = a[gt];
                a[gt] = t;
                gt--;
            } else {
                i++;
            }
        }
        if (target < lt) r = lt - 1;
        else if (target > gt) l = gt + 1;
        else return a[target];
    }
    return a[target];
}`,
  driver: String.raw`
int main(void) {
    int n, k, a[10000];
    if (scanf("%d%d", &n, &k) != 2 || n < 1 || n > 10000 || k < 1 || k > n) return 1;
    for (int i = 0; i < n; i++)
        if (scanf("%d", &a[i]) != 1) return 1;
    printf("%d\n", quickSelect(a, n, k));
    return 0;
}`,
  cases: [
    ["7 4\n9 1 5 3 5 2 8", "5"],
    ["1 1\n-42", "-42"],
    ["5 1\n10 -3 -2147483648 0 7", "-2147483648"],
    ["6 6\n100 80 60 40 20 0", "100"],
    ["8 5\n7 7 7 7 7 7 7 7", "7"],
    ["9 5\n-100 -50 -10 -1 0 1 10 50 100", "0"],
  ],
};

const inversionCountLab: Lab = {
  id: "algo-54",
  title: "归并排序统计数组逆序对总数",
  word: "while",
  prompt:
    "给定长度为 n 的整数数组 a（1 ≤ n ≤ 100000，元素为 32 位有符号整数，允许原地排序），统计满足 i < j 且 a[i] > a[j] 的逆序对总数。因最大逆序对数 n(n−1)/2 可达近 5×10⁹，返回值类型必须为 long long。请设计 O(n log n) 归并排序算法实现 countInversions，输入 n 与 n 个整数，写出设计思想、函数与复杂度分析。",
  question: "二路归并中左段 [l..m] 与右段 [m+1..r] 各自有序，当 a[i] == a[j] 时应如何处理才能既稳定又不误算逆序对？",
  right: "先取左段 a[i]，不累加逆序对",
  wrong: "先取右段 a[j]，并累加 m−i+1",
  anchor: "inv += (long long)(m - i + 1);",
  why: "利用归并排序的分治结构：左、右两段内部逆序对在子问题中已统计完毕，合并时只需统计跨段逆序对。当 a[i] <= a[j] 时直接拷贝左段元素，保证相等元素不被计为逆序；当 a[i] > a[j] 时，左段剩余区间 [i..m] 共 m−i+1 个元素均严格大于 a[j]，一次性累加到 64 位计数器 inv。",
  task: "分别测试严格递增、严格递减与含大量重复元素的序列，验证比较条件 <= 的必要性。",
  cost: "自底向上归并共 ⌈log₂n⌉ 趟，每趟扫描 O(n)，总时间 O(n log n)；辅助归并数组占空间 O(n)。",
  pre: "#include <stdio.h>\n#include <stdlib.h>\n",
  stub: "long long countInversions(int a[], int n)",
  solution: `long long countInversions(int a[], int n) {
    if (n <= 1) return 0;
    int *tmp = (int *)malloc(sizeof(int) * (size_t)n);
    if (!tmp) exit(1);
    long long inv = 0;
    for (int width = 1; width < n; width <<= 1) {
        for (int l = 0; l < n; l += width << 1) {
            int m = l + width - 1;
            if (m >= n - 1) continue;
            int r = l + (width << 1) - 1;
            if (r >= n) r = n - 1;
            int i = l, j = m + 1, k = l;
            while (i <= m && j <= r) {
                if (a[i] <= a[j]) {
                    tmp[k++] = a[i++];
                } else {
                    tmp[k++] = a[j++];
                    inv += (long long)(m - i + 1);
                }
            }
            while (i <= m) tmp[k++] = a[i++];
            while (j <= r) tmp[k++] = a[j++];
            for (int p = l; p <= r; p++) a[p] = tmp[p];
        }
    }
    free(tmp);
    return inv;
}`,
  driver: String.raw`
int main(void) {
    int n;
    if (scanf("%d", &n) != 1 || n < 1 || n > 100000) return 1;
    int *a = (int *)malloc(sizeof(int) * (size_t)n);
    if (!a) return 1;
    for (int i = 0; i < n; i++) {
        if (scanf("%d", &a[i]) != 1) { free(a); return 1; }
    }
    printf("%lld\n", countInversions(a, n));
    free(a);
    return 0;
}`,
  cases: [
    ["5\n2 4 1 3 5", "3"],
    ["1\n9", "0"],
    ["6\n1 2 3 4 5 6", "0"],
    ["6\n6 5 4 3 2 1", "15"],
    ["6\n3 3 2 2 3 2", "7"],
    ["5\n2147483647 -2147483648 0 2147483647 -2147483648", "5"],
  ],
};

const cmpCountLab: Lab = {
  id: "algo-55",
  title: "比较计数统计严格更小元素个数",
  word: "for",
  prompt:
    "给定长度为 n 的整数数组 a（1 ≤ n ≤ 5000，元素为任意 32 位有符号整数，不得修改 a）。模仿 408 经典比较计数排序（cmpCountSort）的核心思想，对每个位置 i，计算数组中严格小于 a[i] 的元素个数并写入 cnt[i]。要求每对无序下标 (i, j) 仅比较一次。输入 n 与 n 个整数，驱动程序按序输出 cnt。请写出设计思想、C 函数实现及复杂度分析。",
  question: "对含 n 个元素的数组采用成对只比较一次的比较计数法，总关键字比较次数是多少？",
  right: "n(n−1)/2",
  wrong: "n²",
  anchor: "else if (a[i] > a[j]) cnt[i]++;",
  why: "经典 cmpCountSort 用双层循环仅枚举 i < j 的无序下标对，每次比较就能同时确定较大者的计数增量，将比较次数减半为 n(n−1)/2，且不受值域范围限制。存在重复元素时必须把 else 细化为 else if (a[i] > a[j])，防止相等元素误计入“严格更小”。",
  task: "输入全相等数组（如 5 5 5 5），观察若漏写相等判断会输出什么错误结果。",
  cost: "枚举所有无序对精确比较 n(n−1)/2 次，时间 O(n²)；除输出数组外辅助空间 O(1)。",
  pre: "#include <stdio.h>\n",
  stub: "void cmpCountLess(const int a[], int n, int cnt[])",
  solution: `void cmpCountLess(const int a[], int n, int cnt[]) {
    for (int i = 0; i < n; i++) cnt[i] = 0;
    for (int i = 0; i < n - 1; i++) {
        for (int j = i + 1; j < n; j++) {
            if (a[i] < a[j]) cnt[j]++;
            else if (a[i] > a[j]) cnt[i]++;
        }
    }
}`,
  driver: String.raw`
int main(void) {
    int n, a[5000], cnt[5000];
    if (scanf("%d", &n) != 1 || n < 1 || n > 5000) return 1;
    for (int i = 0; i < n; i++)
        if (scanf("%d", &a[i]) != 1) return 1;
    cmpCountLess(a, n, cnt);
    for (int i = 0; i < n; i++) printf("%d%c", cnt[i], i + 1 == n ? '\n' : ' ');
    return 0;
}`,
  cases: [
    ["5\n8 1 2 2 3", "4 0 1 1 3"],
    ["1\n100", "0"],
    ["4\n5 5 5 5", "0 0 0 0"],
    ["5\n-10 -3 0 4 9", "0 1 2 3 4"],
    ["5\n9 4 0 -3 -10", "4 3 2 1 0"],
    ["5\n2147483647 -2147483648 0 -2147483648 2147483647", "3 0 2 0 3"],
  ],
};

const loserTreeLab: Lab = {
  id: "algo-56",
  title: "外部排序 k 路归并败者树模拟",
  word: "while",
  prompt:
    "外部排序中给定 k 个已按非降序排列的初始归并段（1 ≤ k ≤ 64）。全部元素紧凑存放在数组 data 中，长度 k+1 的数组 off 给出各段边界：第 i 段占用区间 [off[i], off[i+1])（允许空段，总元素数 N = off[k] ≤ 10000，元素值位于 [−10⁹, 10⁹]）。请利用败者树完成 k 路归并，将有序结果写入 out。输入 k，随后 k 行每行先写段长再写该段元素，总元素为空时输出 EMPTY。请写出设计思想、C 函数实现及复杂度分析。",
  question: "采用败者树执行 k 路平衡归并，每输出 1 个最小值并读入该路新元素后，最多需要做多少次关键字比较？",
  right: "⌈log₂k⌉ 次",
  wrong: "k−1 次",
  anchor: "if (b[s] > b[ls[t]])",
  why: "败者树在内部结点 ls[1..k−1] 中记录每场比较的败者段号，ls[0] 保存当前总冠军段号。建树时引入极小哨兵 b[k]=INT_MIN 填充全部内部结点，再对 k 个叶子自底向上调整；归并时每次仅需沿冠军叶到根的路径与父结点存储的败者逐层比较并更新，每段耗尽后置为极大哨兵 INT_MAX，直到 b[ls[0]]==INT_MAX 结束。",
  task: "用非 2 的幂（如 k=5）与含空段的输入测试败者树父结点下标公式 t=(s+k)/2 的通用性。",
  cost: "建树时间 O(k log k)，每输出一个元素调整一次用时 O(log k)，总时间 O((N + k) log k)；败者树与队头数组占辅助空间 O(k)。",
  pre: "#include <stdio.h>\n#include <limits.h>\n#define MAXK 64\n#define MAXN 10000\n",
  stub: "void kWayMerge(int k, const int data[], const int off[], int out[])",
  solution: `static void adjust(int ls[], const int b[], int k, int s) {
    int t = (s + k) / 2;
    while (t > 0) {
        if (b[s] > b[ls[t]]) {
            int tmp = s;
            s = ls[t];
            ls[t] = tmp;
        }
        t /= 2;
    }
    ls[0] = s;
}

void kWayMerge(int k, const int data[], const int off[], int out[]) {
    int ls[MAXK], b[MAXK + 1], pos[MAXK];
    for (int i = 0; i < k; i++) {
        pos[i] = off[i];
        b[i] = (pos[i] < off[i + 1]) ? data[pos[i]++] : INT_MAX;
    }
    b[k] = INT_MIN;
    for (int i = 0; i < k; i++) ls[i] = k;
    for (int i = k - 1; i >= 0; i--) adjust(ls, b, k, i);
    int outIdx = 0;
    while (b[ls[0]] != INT_MAX) {
        int q = ls[0];
        out[outIdx++] = b[q];
        b[q] = (pos[q] < off[q + 1]) ? data[pos[q]++] : INT_MAX;
        adjust(ls, b, k, q);
    }
}`,
  driver: String.raw`
int main(void) {
    int k, data[MAXN], off[MAXK + 1], out[MAXN];
    if (scanf("%d", &k) != 1 || k < 1 || k > MAXK) return 1;
    int total = 0;
    off[0] = 0;
    for (int i = 0; i < k; i++) {
        int len;
        if (scanf("%d", &len) != 1 || len < 0 || total + len > MAXN) return 1;
        for (int j = 0; j < len; j++) {
            if (scanf("%d", &data[total]) != 1) return 1;
            total++;
        }
        off[i + 1] = total;
    }
    kWayMerge(k, data, off, out);
    if (total == 0) {
        puts("EMPTY");
    } else {
        for (int i = 0; i < total; i++) printf("%d%c", out[i], i + 1 == total ? '\n' : ' ');
    }
    return 0;
}`,
  cases: [
    ["4\n3 1 7 9\n2 2 5\n3 0 3 8\n2 4 6", "0 1 2 3 4 5 6 7 8 9"],
    ["1\n3 -5 0 12", "-5 0 12"],
    ["5\n3 -10 2 2\n2 1 5\n3 -10 0 9\n2 2 4\n1 3", "-10 -10 0 1 2 2 2 3 4 5 9"],
    ["4\n0\n2 3 7\n0\n3 1 3 9", "1 3 3 7 9"],
    ["3\n0\n0\n0", "EMPTY"],
    [
      "3\n3 -1000000000 0 1000000000\n2 -999999999 999999999\n2 -1000000000 1000000000",
      "-1000000000 -1000000000 -999999999 0 999999999 1000000000 1000000000",
    ],
  ],
};

export const ALGO_BATCH_4: Lab[] = [
  euler,
  kVertices,
  uniqueTopo,
  graphIsTree,
  bipartite,
  bfsShortestPaths,
  dijkstraLab,
  primLab,
  kruskalLab,
  aoeCritical,
  quickSelectLab,
  inversionCountLab,
  cmpCountLab,
  loserTreeLab,
];
