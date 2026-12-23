// Four additional, independent exercises for each unit. IDs match curriculum.ts.
export default {
  "ds-bfs": [
    {
      title: "从 0 到 4 的最少边数",
      inputs: ["3 4", "4 0"],
      outputs: ["3", "-1"],
      wrong: "4",
      why: "第一次访问时记录的层数就是最少边数，未访问到的顶点保持 −1。",
      hint: "顶点 0 到 4，已有弧 0→1、0→2、1→3、2→3。输入 x y 添加弧 x→y，按编号升序扫描。",
      anchor: "cout << d[4];",
      code: String.raw`#include <iostream>
#include <queue>
using namespace std;

int main(void) {
    int x, y;
    if (!(cin >> x >> y) || x < 0 || x > 4 || y < 0 || y > 4)
        return 1;
    int g[5][5] = {0};
    g[0][1] = g[0][2] = g[1][3] = g[2][3] = g[x][y] = 1;
    queue<int> q;
    q.push(0);
    int d[5] = {0, -1, -1, -1, -1}, ways[5] = {1},
        prev[5] = {-1, -1, -1, -1, -1};
    while (!q.empty()) {
        int u = q.front();
        q.pop();
        for (int v = 0; v < 5; v++) {
            if (!g[u][v])
                continue;
            if (d[v] < 0) {
                d[v] = d[u] + 1;
                prev[v] = u;
                q.push(v);
            }
            if (d[v] == d[u] + 1)
                ways[v] += ways[u];
        }
    }
    // 关键一步
    cout << d[4];
    (void)prev;
    return 0;
}`,
    },
    {
      title: "到顶点 4 的最短路径条数",
      inputs: ["3 4", "4 0"],
      outputs: ["2", "0"],
      wrong: "1",
      why: "所有来自上一层的边都能贡献最短路，把对应路径数相加。",
      hint: "顶点 0 到 4，已有弧 0→1、0→2、1→3、2→3。输入 x y 添加弧 x→y，按编号升序扫描。",
      anchor: "cout << ways[4];",
      code: String.raw`#include <iostream>
#include <queue>
using namespace std;

int main(void) {
    int x, y;
    if (!(cin >> x >> y) || x < 0 || x > 4 || y < 0 || y > 4)
        return 1;
    int g[5][5] = {0};
    g[0][1] = g[0][2] = g[1][3] = g[2][3] = g[x][y] = 1;
    queue<int> q;
    q.push(0);
    int d[5] = {0, -1, -1, -1, -1}, ways[5] = {1},
        prev[5] = {-1, -1, -1, -1, -1};
    while (!q.empty()) {
        int u = q.front();
        q.pop();
        for (int v = 0; v < 5; v++) {
            if (!g[u][v])
                continue;
            if (d[v] < 0) {
                d[v] = d[u] + 1;
                prev[v] = u;
                q.push(v);
            }
            if (d[v] == d[u] + 1)
                ways[v] += ways[u];
        }
    }
    // 关键一步
    cout << ways[4];
    (void)prev;
    return 0;
}`,
    },
    {
      title: "顶点 4 的搜索树父结点",
      inputs: ["3 4", "4 0"],
      outputs: ["3", "-1"],
      wrong: "2",
      why: "入队时记录第一次发现它的顶点，未到达则保持 −1。",
      hint: "顶点 0 到 4，已有弧 0→1、0→2、1→3、2→3。输入 x y 添加弧 x→y，按编号升序扫描。",
      anchor: "cout << prev[4];",
      code: String.raw`#include <iostream>
#include <queue>
using namespace std;

int main(void) {
    int x, y;
    if (!(cin >> x >> y) || x < 0 || x > 4 || y < 0 || y > 4)
        return 1;
    int g[5][5] = {0};
    g[0][1] = g[0][2] = g[1][3] = g[2][3] = g[x][y] = 1;
    queue<int> q;
    q.push(0);
    int d[5] = {0, -1, -1, -1, -1}, ways[5] = {1},
        prev[5] = {-1, -1, -1, -1, -1};
    while (!q.empty()) {
        int u = q.front();
        q.pop();
        for (int v = 0; v < 5; v++) {
            if (!g[u][v])
                continue;
            if (d[v] < 0) {
                d[v] = d[u] + 1;
                prev[v] = u;
                q.push(v);
            }
            if (d[v] == d[u] + 1)
                ways[v] += ways[u];
        }
    }
    // 关键一步
    cout << prev[4];
    (void)prev;
    return 0;
}`,
    },
    {
      title: "第二层的顶点数，起点在第零层",
      inputs: ["3 4", "4 0"],
      outputs: ["1", "1"],
      wrong: "2",
      why: "同一个点即使有两条最短路也只计一次，统计距离恰为 2 的点。",
      hint: "顶点 0 到 4，已有弧 0→1、0→2、1→3、2→3。输入 x y 添加弧 x→y，按编号升序扫描。",
      anchor: "for (int x : d)",
      code: String.raw`#include <algorithm>
#include <iostream>
#include <queue>
using namespace std;

int main(void) {
    int x, y;
    if (!(cin >> x >> y) || x < 0 || x > 4 || y < 0 || y > 4)
        return 1;
    int g[5][5] = {0};
    g[0][1] = g[0][2] = g[1][3] = g[2][3] = g[x][y] = 1;
    queue<int> q;
    q.push(0);
    int d[5] = {0, -1, -1, -1, -1}, ways[5] = {1},
        prev[5] = {-1, -1, -1, -1, -1};
    while (!q.empty()) {
        int u = q.front();
        q.pop();
        for (int v = 0; v < 5; v++) {
            if (!g[u][v])
                continue;
            if (d[v] < 0) {
                d[v] = d[u] + 1;
                prev[v] = u;
                q.push(v);
            }
            if (d[v] == d[u] + 1)
                ways[v] += ways[u];
        }
    }
    int count = 0;
    // 关键一步
    for (int x : d)
        if (x == 2)
            count++;
    cout << count;
    (void)prev;
    return 0;
}`,
    },
  ],
  "ds-dfs": [
    {
      title: "DFS 首次访问次序",
      inputs: ["3 4", "4 0"],
      outputs: ["01342", "0132"],
      wrong: "01234",
      why: "走到当前分支末尾才返回，访问标记避免重访顶点。",
      hint: "顶点 0 到 4，已有弧 0→1、0→2、1→3、2→3。输入 x y 添加弧 x→y，按编号升序扫描。",
      anchor: 'printf("%d", u);',
      code: String.raw`#include <stdio.h>
int g[5][5], seen[5];
void dfs(int u) {
    seen[u] = 1;
    // 关键一步
    printf("%d", u);
    for (int v = 0; v < 5; v++)
        if (g[u][v] && !seen[v])
            dfs(v);
}
int main(void) {
    int x, y;
    if (scanf("%d%d", &x, &y) != 2 || x < 0 || x > 4 || y < 0 || y > 4)
        return 1;
    g[0][1] = g[0][2] = g[1][3] = g[2][3] = g[x][y] = 1;
    dfs(0);
    return 0;
}`,
    },
    {
      title: "DFS 完成次序",
      inputs: ["3 4", "4 0"],
      outputs: ["43120", "3120"],
      wrong: "43210",
      why: "先访问所有未探索的后继，再输出当前编号。",
      hint: "顶点 0 到 4，已有弧 0→1、0→2、1→3、2→3。输入 x y 添加弧 x→y，按编号升序扫描。",
      anchor: 'printf("%d", u);',
      code: String.raw`#include <stdio.h>
int g[5][5], seen[5];
void dfs(int u) {
    seen[u] = 1;
    for (int v = 0; v < 5; v++)
        if (g[u][v] && !seen[v])
            dfs(v);
    // 关键一步
    printf("%d", u);
}
int main(void) {
    int x, y;
    if (scanf("%d%d", &x, &y) != 2 || x < 0 || x > 4 || y < 0 || y > 4)
        return 1;
    g[0][1] = g[0][2] = g[1][3] = g[2][3] = g[x][y] = 1;
    dfs(0);
    return 0;
}`,
    },
    {
      title: "从 0 无法到达几个点",
      inputs: ["3 4", "4 0"],
      outputs: ["0", "1"],
      wrong: "1",
      why: "DFS 返回后仍然未标记的顶点无法从起点到达，弧不能反走。",
      hint: "顶点 0 到 4，已有弧 0→1、0→2、1→3、2→3。输入 x y 添加弧 x→y，按编号升序扫描。",
      anchor: "for (int i = 0; i < 5; i++)",
      code: String.raw`#include <stdio.h>
int g[5][5], seen[5];
void dfs(int u) {
    seen[u] = 1;
    for (int v = 0; v < 5; v++)
        if (g[u][v] && !seen[v])
            dfs(v);
}
int main(void) {
    int x, y;
    if (scanf("%d%d", &x, &y) != 2 || x < 0 || x > 4 || y < 0 || y > 4)
        return 1;
    g[0][1] = g[0][2] = g[1][3] = g[2][3] = g[x][y] = 1;
    dfs(0);
    int total = 0;
    // 关键一步
    for (int i = 0; i < 5; i++)
        total += !seen[i];
    printf("%d", total);
    return 0;
}`,
    },
    {
      title: "从 0 到 4 的简单路径数",
      inputs: ["3 4", "4 0"],
      outputs: ["2", "0"],
      wrong: "1",
      why: "在递归返回时撤销当前路径标记，允许其他分支再次经过该点。",
      hint: "顶点 0 到 4，已有弧 0→1、0→2、1→3、2→3。输入 x y 添加弧 x→y，按编号升序扫描。",
      anchor: "seen[u] = 0;",
      code: String.raw`#include <stdio.h>
int g[5][5], seen[5];
int paths(int u) {
    if (u == 4)
        return 1;
    seen[u] = 1;
    int sum = 0;
    for (int v = 0; v < 5; v++)
        if (g[u][v] && !seen[v])
            sum += paths(v);
    // 关键一步
    seen[u] = 0;
    return sum;
}
int main(void) {
    int x, y;
    if (scanf("%d%d", &x, &y) != 2 || x < 0 || x > 4 || y < 0 || y > 4)
        return 1;
    g[0][1] = g[0][2] = g[1][3] = g[2][3] = g[x][y] = 1;
    printf("%d", paths(0));
    return 0;
}`,
    },
  ],
  "ds-topo": [
    {
      title: "初始零入度点数",
      inputs: ["3 4", "3 0"],
      outputs: ["1", "1"],
      wrong: "2",
      why: "把每一列的入边相加。只有入度为 0 的点能最先入队。",
      hint: "顶点 0 到 4，已有弧 0→1、0→2、1→3、2→3。输入 x y 添加弧 x→y，按编号升序扫描。遇到环时只处理能入队的部分。",
      anchor: "for (int x : d)",
      code: String.raw`#include <algorithm>
#include <iostream>
using namespace std;

int main(void) {
    int x, y;
    if (!(cin >> x >> y) || x < 0 || x > 4 || y < 0 || y > 4)
        return 1;
    int g[5][5] = {0};
    g[0][1] = g[0][2] = g[1][3] = g[2][3] = g[x][y] = 1;
    int d[5] = {0};
    for (int i = 0; i < 5; i++)
        for (int j = 0; j < 5; j++)
            d[j] += g[i][j];
    int count = 0;
    // 关键一步
    for (int x : d)
        if (!x)
            count++;
    cout << count;
    return 0;
}`,
    },
    {
      title: "可从拓扑队列输出几个点",
      inputs: ["3 4", "3 0"],
      outputs: ["5", "1"],
      wrong: "4",
      why: "只有所有前驱都已删除的点才会入队。存在环时未必能处理完。",
      hint: "顶点 0 到 4，已有弧 0→1、0→2、1→3、2→3。输入 x y 添加弧 x→y，按编号升序扫描。遇到环时只处理能入队的部分。",
      anchor: "while (l < r) {",
      code: String.raw`#include <iostream>
using namespace std;

int main(void) {
    int x, y;
    if (!(cin >> x >> y) || x < 0 || x > 4 || y < 0 || y > 4)
        return 1;
    int g[5][5] = {0};
    g[0][1] = g[0][2] = g[1][3] = g[2][3] = g[x][y] = 1;
    int d[5] = {0};
    for (int i = 0; i < 5; i++)
        for (int j = 0; j < 5; j++)
            d[j] += g[i][j];
    int q[5], l = 0, r = 0;
    for (int i = 0; i < 5; i++)
        if (!d[i])
            q[r++] = i;
    // 关键一步
    while (l < r) {
        int u = q[l++];
        for (int v = 0; v < 5; v++)
            if (g[u][v] && --d[v] == 0)
                q[r++] = v;
    }
    cout << l;
    return 0;
}`,
    },
    {
      title: "判断图中是否有环",
      inputs: ["3 4", "3 0"],
      outputs: ["NO", "YES"],
      wrong: "YES",
      why: "若最终处理的顶点少于 5，剩余部分包含环，也可能包含被环阻塞的顶点。",
      hint: "顶点 0 到 4，已有弧 0→1、0→2、1→3、2→3。输入 x y 添加弧 x→y，按编号升序扫描。遇到环时只处理能入队的部分。",
      anchor: 'cout << (l < 5 ? "YES" : "NO");',
      code: String.raw`#include <iostream>
using namespace std;

int main(void) {
    int x, y;
    if (!(cin >> x >> y) || x < 0 || x > 4 || y < 0 || y > 4)
        return 1;
    int g[5][5] = {0};
    g[0][1] = g[0][2] = g[1][3] = g[2][3] = g[x][y] = 1;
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
    // 关键一步
    cout << (l < 5 ? "YES" : "NO");
    return 0;
}`,
    },
    {
      title: "按最小编号优先输出拓扑前缀",
      inputs: ["3 4", "3 0"],
      outputs: ["01234", "4"],
      wrong: "02134",
      why: "用小根优先队列维护当前零入度点，每次弹出最小编号。",
      hint: "顶点 0 到 4，已有弧 0→1、0→2、1→3、2→3。输入 x y 添加弧 x→y，按编号升序扫描。遇到环时只处理能入队的部分。",
      anchor: "int u = q.top();",
      code: String.raw`#include <functional>
#include <iostream>
#include <queue>
#include <vector>
using namespace std;

int main(void) {
    int x, y;
    if (!(cin >> x >> y) || x < 0 || x > 4 || y < 0 || y > 4)
        return 1;
    int g[5][5] = {0};
    g[0][1] = g[0][2] = g[1][3] = g[2][3] = g[x][y] = 1;
    int d[5] = {0};
    for (int i = 0; i < 5; i++)
        for (int j = 0; j < 5; j++)
            d[j] += g[i][j];
    priority_queue<int, vector<int>, greater<int>> q;
    for (int i = 0; i < 5; i++)
        if (!d[i])
            q.push(i);
    while (!q.empty()) {
        // 关键一步
        int u = q.top();
        q.pop();
        cout << u;
        for (int v = 0; v < 5; v++)
            if (g[u][v] && --d[v] == 0)
                q.push(v);
    }
    return 0;
}`,
    },
  ],
  "ds-dijkstra-cpp": [
    {
      title: "到 2 的最短距离",
      inputs: ["9", "1"],
      outputs: ["5", "1"],
      wrong: "9",
      why: "比较直达边和经过 1 的两段距离，取较小者。",
      hint: "输入 1 到 50 的边权 w。弧 0→1、0→2、1→2、1→3、2→3 的权依次为 2、w、3、8、1。",
      anchor: "cout << d[2];",
      code: String.raw`#include <iostream>
using namespace std;

int main(void) {
    int w;
    if (!(cin >> w) || w < 1 || w > 50)
        return 1;
    int g[4][4] = {{0, 2, w, 0}, {0, 0, 3, 8}, {0, 0, 0, 1}, {0}};
    int d[4] = {0, 99, 99, 99}, p[4] = {-1, -1, -1, -1}, used[4] = {},
        order[4] = {};
    for (int k = 0; k < 4; k++) {
        int u = -1;
        for (int i = 0; i < 4; i++)
            if (!used[i] && (u < 0 || d[i] < d[u]))
                u = i;
        used[u] = 1;
        order[k] = u;
        for (int v = 0; v < 4; v++)
            if (g[u][v] && d[u] + g[u][v] < d[v]) {
                d[v] = d[u] + g[u][v];
                p[v] = u;
            }
    }
    // 关键一步
    cout << d[2];
    (void)p;
    (void)order;
    return 0;
}`,
    },
    {
      title: "顶点 2 的前驱",
      inputs: ["9", "1"],
      outputs: ["1", "0"],
      wrong: "0",
      why: "仅在严格改善距离时才记录新前驱。同长度不覆盖旧前驱。",
      hint: "输入 1 到 50 的边权 w。弧 0→1、0→2、1→2、1→3、2→3 的权依次为 2、w、3、8、1。",
      anchor: "cout << p[2];",
      code: String.raw`#include <iostream>
using namespace std;

int main(void) {
    int w;
    if (!(cin >> w) || w < 1 || w > 50)
        return 1;
    int g[4][4] = {{0, 2, w, 0}, {0, 0, 3, 8}, {0, 0, 0, 1}, {0}};
    int d[4] = {0, 99, 99, 99}, p[4] = {-1, -1, -1, -1}, used[4] = {},
        order[4] = {};
    for (int k = 0; k < 4; k++) {
        int u = -1;
        for (int i = 0; i < 4; i++)
            if (!used[i] && (u < 0 || d[i] < d[u]))
                u = i;
        used[u] = 1;
        order[k] = u;
        for (int v = 0; v < 4; v++)
            if (g[u][v] && d[u] + g[u][v] < d[v]) {
                d[v] = d[u] + g[u][v];
                p[v] = u;
            }
    }
    // 关键一步
    cout << p[2];
    (void)p;
    (void)order;
    return 0;
}`,
    },
    {
      title: "第二个确定距离的点",
      inputs: ["9", "1"],
      outputs: ["1", "2"],
      wrong: "2",
      why: "从起点松弛后，临时距离最小的未选点先确定。相同距离时选较小编号。",
      hint: "输入 1 到 50 的边权 w。弧 0→1、0→2、1→2、1→3、2→3 的权依次为 2、w、3、8、1。",
      anchor: "cout << order[1];",
      code: String.raw`#include <iostream>
using namespace std;

int main(void) {
    int w;
    if (!(cin >> w) || w < 1 || w > 50)
        return 1;
    int g[4][4] = {{0, 2, w, 0}, {0, 0, 3, 8}, {0, 0, 0, 1}, {0}};
    int d[4] = {0, 99, 99, 99}, p[4] = {-1, -1, -1, -1}, used[4] = {},
        order[4] = {};
    for (int k = 0; k < 4; k++) {
        int u = -1;
        for (int i = 0; i < 4; i++)
            if (!used[i] && (u < 0 || d[i] < d[u]))
                u = i;
        used[u] = 1;
        order[k] = u;
        for (int v = 0; v < 4; v++)
            if (g[u][v] && d[u] + g[u][v] < d[v]) {
                d[v] = d[u] + g[u][v];
                p[v] = u;
            }
    }
    // 关键一步
    cout << order[1];
    (void)p;
    (void)order;
    return 0;
}`,
    },
    {
      title: "沿前驱倒推到 3 的最短路边数",
      inputs: ["9", "1"],
      outputs: ["3", "2"],
      wrong: "6",
      why: "从终点沿前驱链退到起点，每跳一次计一条边。边数不等于边权之和。",
      hint: "输入 1 到 50 的边权 w。弧 0→1、0→2、1→2、1→3、2→3 的权依次为 2、w、3、8、1。",
      anchor: "for (int i = 3; i != 0; i = p[i])",
      code: String.raw`#include <algorithm>
#include <iostream>
using namespace std;

int main(void) {
    int w;
    if (!(cin >> w) || w < 1 || w > 50)
        return 1;
    int g[4][4] = {{0, 2, w, 0}, {0, 0, 3, 8}, {0, 0, 0, 1}, {0}};
    int d[4] = {0, 99, 99, 99}, p[4] = {-1, -1, -1, -1}, used[4] = {},
        order[4] = {};
    for (int k = 0; k < 4; k++) {
        int u = -1;
        for (int i = 0; i < 4; i++)
            if (!used[i] && (u < 0 || d[i] < d[u]))
                u = i;
        used[u] = 1;
        order[k] = u;
        for (int v = 0; v < 4; v++)
            if (g[u][v] && d[u] + g[u][v] < d[v]) {
                d[v] = d[u] + g[u][v];
                p[v] = u;
            }
    }
    int count = 0;
    // 关键一步
    for (int i = 3; i != 0; i = p[i])
        count++;
    cout << count;
    (void)p;
    (void)order;
    return 0;
}`,
    },
  ],
  "ds-prim": [
    {
      title: "顶点加入顺序",
      inputs: ["9", "1"],
      outputs: ["0123", "0231"],
      wrong: "0213",
      why: "每次选择与当前树相连的最轻边。相同代价优先较小编号。",
      hint: "从 0 开始，输入 1 到 50 的边权 w。无向边 01、02、12、13、23 权依次为 2、w、3、8、1。",
      anchor: "for (int i = 0; i < 4; i++)",
      code: String.raw`#include <stdio.h>

int main(void) {
    int w;
    if (scanf("%d", &w) != 1 || w < 1 || w > 50)
        return 1;
    int g[4][4] = {{0, 2, w, 0}, {2, 0, 3, 8}, {w, 3, 0, 1}, {0, 8, 1, 0}};
    int d[4] = {0, 99, 99, 99}, p[4] = {-1, -1, -1, -1}, used[4] = {0},
        order[4] = {0};
    for (int k = 0; k < 4; k++) {
        int u = -1;
        for (int i = 0; i < 4; i++)
            if (!used[i] && (u < 0 || d[i] < d[u]))
                u = i;
        used[u] = 1;
        order[k] = u;
        for (int v = 0; v < 4; v++)
            if (!used[v] && g[u][v] && g[u][v] < d[v]) {
                d[v] = g[u][v];
                p[v] = u;
            }
    }
    // 关键一步
    for (int i = 0; i < 4; i++)
        printf("%d", order[i]);
    (void)p;
    (void)order;
    return 0;
}`,
    },
    {
      title: "顶点 2 由谁接入",
      inputs: ["9", "1"],
      outputs: ["1", "0"],
      wrong: "0",
      why: "更轻的跨集合边出现时，更新接入费用并记录树中的另一端。",
      hint: "从 0 开始，输入 1 到 50 的边权 w。无向边 01、02、12、13、23 权依次为 2、w、3、8、1。",
      anchor: 'printf("%d", p[2]);',
      code: String.raw`#include <stdio.h>

int main(void) {
    int w;
    if (scanf("%d", &w) != 1 || w < 1 || w > 50)
        return 1;
    int g[4][4] = {{0, 2, w, 0}, {2, 0, 3, 8}, {w, 3, 0, 1}, {0, 8, 1, 0}};
    int d[4] = {0, 99, 99, 99}, p[4] = {-1, -1, -1, -1}, used[4] = {0},
        order[4] = {0};
    for (int k = 0; k < 4; k++) {
        int u = -1;
        for (int i = 0; i < 4; i++)
            if (!used[i] && (u < 0 || d[i] < d[u]))
                u = i;
        used[u] = 1;
        order[k] = u;
        for (int v = 0; v < 4; v++)
            if (!used[v] && g[u][v] && g[u][v] < d[v]) {
                d[v] = g[u][v];
                p[v] = u;
            }
    }
    // 关键一步
    printf("%d", p[2]);
    (void)p;
    (void)order;
    return 0;
}`,
    },
    {
      title: "生成树最重边权",
      inputs: ["9", "1"],
      outputs: ["3", "2"],
      wrong: "9",
      why: "每个非根顶点保存一条接入边的权，取其中最大值。",
      hint: "从 0 开始，输入 1 到 50 的边权 w。无向边 01、02、12、13、23 权依次为 2、w、3、8、1。",
      anchor: "for (int i = 1; i < 4; i++)",
      code: String.raw`#include <stdio.h>

int main(void) {
    int w;
    if (scanf("%d", &w) != 1 || w < 1 || w > 50)
        return 1;
    int g[4][4] = {{0, 2, w, 0}, {2, 0, 3, 8}, {w, 3, 0, 1}, {0, 8, 1, 0}};
    int d[4] = {0, 99, 99, 99}, p[4] = {-1, -1, -1, -1}, used[4] = {0},
        order[4] = {0};
    for (int k = 0; k < 4; k++) {
        int u = -1;
        for (int i = 0; i < 4; i++)
            if (!used[i] && (u < 0 || d[i] < d[u]))
                u = i;
        used[u] = 1;
        order[k] = u;
        for (int v = 0; v < 4; v++)
            if (!used[v] && g[u][v] && g[u][v] < d[v]) {
                d[v] = g[u][v];
                p[v] = u;
            }
    }
    int max = 0;
    // 关键一步
    for (int i = 1; i < 4; i++)
        if (d[i] > max)
            max = d[i];
    printf("%d", max);
    (void)p;
    (void)order;
    return 0;
}`,
    },
    {
      title: "生成树中顶点 1 的度",
      inputs: ["9", "1"],
      outputs: ["2", "1"],
      wrong: "3",
      why: "对每条选中的无向边，只要任意一个端点为 1 就计一次。",
      hint: "从 0 开始，输入 1 到 50 的边权 w。无向边 01、02、12、13、23 权依次为 2、w、3、8、1。",
      anchor: "for (int i = 1; i < 4; i++)",
      code: String.raw`#include <stdio.h>

int main(void) {
    int w;
    if (scanf("%d", &w) != 1 || w < 1 || w > 50)
        return 1;
    int g[4][4] = {{0, 2, w, 0}, {2, 0, 3, 8}, {w, 3, 0, 1}, {0, 8, 1, 0}};
    int d[4] = {0, 99, 99, 99}, p[4] = {-1, -1, -1, -1}, used[4] = {0},
        order[4] = {0};
    for (int k = 0; k < 4; k++) {
        int u = -1;
        for (int i = 0; i < 4; i++)
            if (!used[i] && (u < 0 || d[i] < d[u]))
                u = i;
        used[u] = 1;
        order[k] = u;
        for (int v = 0; v < 4; v++)
            if (!used[v] && g[u][v] && g[u][v] < d[v]) {
                d[v] = g[u][v];
                p[v] = u;
            }
    }
    int degree = 0;
    // 关键一步
    for (int i = 1; i < 4; i++)
        if (i == 1 || p[i] == 1)
            degree++;
    printf("%d", degree);
    (void)p;
    (void)order;
    return 0;
}`,
    },
  ],
  "ds-hash": [
    {
      title: "最后一个键落在哪一格",
      inputs: ["4 6 13 20 7", "2 2 4"],
      outputs: ["2", "4"],
      wrong: "0",
      why: "散列地址是键模 7，冲突后逐格向后，越过末尾从 0 继续。",
      hint: "先输入键数 n（1 到 6），再输入互异正整数键，最大 1000。表长 7，空位记 0。",
      anchor: 'printf("%d", pos);',
      code: String.raw`#include <stdio.h>

int main(void) {
    int n, a[40];
    if (scanf("%d", &n) != 1 || n < 1 || n > 40)
        return 1;
    for (int i = 0; i < n; i++) {
        if (scanf("%d", &a[i]) != 1 || a[i] < -1000 || a[i] > 1000)
            return 1;
    }
    if (n > 6)
        return 1;
    int t[7] = {0}, pos = 0, c = 0;
    for (int i = 0; i < n; i++) {
        if (a[i] <= 0)
            return 1;
        pos = a[i] % 7;
        while (t[pos]) {
            c++;
            pos = (pos + 1) % 7;
        }
        t[pos] = a[i];
    }
    // 关键一步
    printf("%d", pos);
    (void)c;
    return 0;
}`,
    },
    {
      title: "所有插入的冲突次数",
      inputs: ["4 6 13 20 7", "2 2 4"],
      outputs: ["5", "0"],
      wrong: "9",
      why: "只统计遇到已占用位置的次数，放入空格的最后一步不算冲突。",
      hint: "先输入键数 n（1 到 6），再输入互异正整数键，最大 1000。表长 7，空位记 0。",
      anchor: 'printf("%d", c);',
      code: String.raw`#include <stdio.h>

int main(void) {
    int n, a[40];
    if (scanf("%d", &n) != 1 || n < 1 || n > 40)
        return 1;
    for (int i = 0; i < n; i++) {
        if (scanf("%d", &a[i]) != 1 || a[i] < -1000 || a[i] > 1000)
            return 1;
    }
    if (n > 6)
        return 1;
    int t[7] = {0}, pos = 0, c = 0;
    for (int i = 0; i < n; i++) {
        if (a[i] <= 0)
            return 1;
        pos = a[i] % 7;
        while (t[pos]) {
            c++;
            pos = (pos + 1) % 7;
        }
        t[pos] = a[i];
    }
    // 关键一步
    printf("%d", c);
    (void)c;
    return 0;
}`,
    },
    {
      title: "从地址 6 查找失败的探测次数",
      inputs: ["4 6 13 20 7", "2 2 4"],
      outputs: ["5", "1"],
      wrong: "4",
      why: "从 6 开始环形探测，第一次遇到空格也算一次。",
      hint: "先输入键数 n（1 到 6），再输入互异正整数键，最大 1000。表长 7，空位记 0。",
      anchor: "for (int i = 6; t[i]; i = (i + 1) % 7)",
      code: String.raw`#include <stdio.h>

int main(void) {
    int n, a[40];
    if (scanf("%d", &n) != 1 || n < 1 || n > 40)
        return 1;
    for (int i = 0; i < n; i++) {
        if (scanf("%d", &a[i]) != 1 || a[i] < -1000 || a[i] > 1000)
            return 1;
    }
    if (n > 6)
        return 1;
    int t[7] = {0}, pos = 0, c = 0;
    for (int i = 0; i < n; i++) {
        if (a[i] <= 0)
            return 1;
        pos = a[i] % 7;
        while (t[pos]) {
            c++;
            pos = (pos + 1) % 7;
        }
        t[pos] = a[i];
    }
    int probes = 1;
    // 关键一步
    for (int i = 6; t[i]; i = (i + 1) % 7)
        probes++;
    printf("%d", probes);
    (void)c;
    return 0;
}`,
    },
    {
      title: "成功查找所有键的总探测数",
      inputs: ["4 6 13 20 7", "2 2 4"],
      outputs: ["9", "2"],
      wrong: "5",
      why: "没有删除时，成功查找会重复原插入的每一步。每个键都要再算最终命中的一次。",
      hint: "先输入键数 n（1 到 6），再输入互异正整数键，最大 1000。表长 7，空位记 0。",
      anchor: "while (t[j] != a[i]) {",
      code: String.raw`#include <stdio.h>

int main(void) {
    int n, a[40];
    if (scanf("%d", &n) != 1 || n < 1 || n > 40)
        return 1;
    for (int i = 0; i < n; i++) {
        if (scanf("%d", &a[i]) != 1 || a[i] < -1000 || a[i] > 1000)
            return 1;
    }
    if (n > 6)
        return 1;
    int t[7] = {0}, pos = 0, c = 0;
    for (int i = 0; i < n; i++) {
        if (a[i] <= 0)
            return 1;
        pos = a[i] % 7;
        while (t[pos]) {
            c++;
            pos = (pos + 1) % 7;
        }
        t[pos] = a[i];
    }
    int total = 0;
    for (int i = 0; i < n; i++) {
        int j = a[i] % 7;
        // 关键一步
        while (t[j] != a[i]) {
            total++;
            j = (j + 1) % 7;
        }
        total++;
    }
    printf("%d", total);
    (void)c;
    return 0;
}`,
    },
  ],
  "ds-window": [
    {
      title: "末尾三项的和",
      inputs: ["6 2 5 -1 4 3 6", "3 -1 -1 -2"],
      outputs: ["13", "-4"],
      wrong: "6",
      why: "每次把右端新元素加入和，同时减去三格之前的元素。",
      hint: "先输入长度 n（1 到 40），再输入 n 个绝对值不超过 1000 的整数。至少三项。窗口长度固定为 3，下标从 0 起。",
      anchor: "for (int i = 3; i < n; i++)",
      code: String.raw`#include <stdio.h>

int main(void) {
    int n, a[40];
    if (scanf("%d", &n) != 1 || n < 1 || n > 40)
        return 1;
    for (int i = 0; i < n; i++) {
        if (scanf("%d", &a[i]) != 1 || a[i] < -1000 || a[i] > 1000)
            return 1;
    }
    if (n < 3)
        return 1;
    int sum = a[0] + a[1] + a[2];
    // 关键一步
    for (int i = 3; i < n; i++)
        sum += a[i] - a[i - 3];
    printf("%d", sum);
    return 0;
}`,
    },
    {
      title: "最小三项窗口和",
      inputs: ["6 2 5 -1 4 3 6", "3 -1 -1 -2"],
      outputs: ["6", "-4"],
      wrong: "8",
      why: "最小值用首个窗口的实际和初始化，避免被零干扰。",
      hint: "先输入长度 n（1 到 40），再输入 n 个绝对值不超过 1000 的整数。至少三项。窗口长度固定为 3，下标从 0 起。",
      anchor: "if (sum < best)",
      code: String.raw`#include <stdio.h>

int main(void) {
    int n, a[40];
    if (scanf("%d", &n) != 1 || n < 1 || n > 40)
        return 1;
    for (int i = 0; i < n; i++) {
        if (scanf("%d", &a[i]) != 1 || a[i] < -1000 || a[i] > 1000)
            return 1;
    }
    if (n < 3)
        return 1;
    int sum = a[0] + a[1] + a[2];
    int best = sum;
    for (int i = 3; i < n; i++) {
        sum += a[i] - a[i - 3];
        // 关键一步
        if (sum < best)
            best = sum;
    }
    printf("%d", best);
    return 0;
}`,
    },
    {
      title: "最大窗口最早起点",
      inputs: ["6 2 5 -1 4 3 6", "3 -1 -1 -2"],
      outputs: ["3", "0"],
      wrong: "5",
      why: "右端在 i 时左端在 i−2，只有严格改善时才替换起点。",
      hint: "先输入长度 n（1 到 40），再输入 n 个绝对值不超过 1000 的整数。至少三项。窗口长度固定为 3，下标从 0 起。",
      anchor: "if (sum > best) {",
      code: String.raw`#include <stdio.h>

int main(void) {
    int n, a[40];
    if (scanf("%d", &n) != 1 || n < 1 || n > 40)
        return 1;
    for (int i = 0; i < n; i++) {
        if (scanf("%d", &a[i]) != 1 || a[i] < -1000 || a[i] > 1000)
            return 1;
    }
    if (n < 3)
        return 1;
    int sum = a[0] + a[1] + a[2];
    int best = sum, pos = 0;
    for (int i = 3; i < n; i++) {
        sum += a[i] - a[i - 3];
        // 关键一步
        if (sum > best) {
            best = sum;
            pos = i - 2;
        }
    }
    printf("%d", pos);
    return 0;
}`,
    },
    {
      title: "和至少为 8 的窗口数",
      inputs: ["6 2 5 -1 4 3 6", "3 -1 -1 -2"],
      outputs: ["2", "0"],
      wrong: "3",
      why: "初始化时单独判断首个窗口，之后每次右移再计一次。",
      hint: "先输入长度 n（1 到 40），再输入 n 个绝对值不超过 1000 的整数。至少三项。窗口长度固定为 3，下标从 0 起。",
      anchor: "count += sum >= 8;",
      code: String.raw`#include <stdio.h>

int main(void) {
    int n, a[40];
    if (scanf("%d", &n) != 1 || n < 1 || n > 40)
        return 1;
    for (int i = 0; i < n; i++) {
        if (scanf("%d", &a[i]) != 1 || a[i] < -1000 || a[i] > 1000)
            return 1;
    }
    if (n < 3)
        return 1;
    int sum = a[0] + a[1] + a[2];
    int count = sum >= 8;
    for (int i = 3; i < n; i++) {
        sum += a[i] - a[i - 3];
        // 关键一步
        count += sum >= 8;
    }
    printf("%d", count);
    return 0;
}`,
    },
  ],
};
