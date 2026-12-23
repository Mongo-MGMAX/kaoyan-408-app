export const dijkstraC = String.raw`#include <stdio.h>
#define MAX 256
#define INF 1000000000

int main(void) {
    int n, m;
    if (scanf("%d%d", &n, &m) != 2 || n < 1 || n > MAX || m < 0) return 1;
    static int graph[MAX][MAX];
    int dist[MAX], used[MAX] = {0};
    for (int i = 0; i < n; ++i) {
        dist[i] = INF;
        for (int j = 0; j < n; ++j) graph[i][j] = INF;
    }
    for (int i = 0; i < m; ++i) {
        int u, v, w;
        if (scanf("%d%d%d", &u, &v, &w) != 3 ||
            u < 0 || v < 0 || u >= n || v >= n || w < 0) return 1;
        if (w < graph[u][v]) graph[u][v] = w;
    }
    dist[0] = 0;
    for (int i = 0; i < n; ++i) {
        int u = -1;
        for (int v = 0; v < n; ++v)
            if (!used[v] && (u < 0 || dist[v] < dist[u])) u = v;
        if (u < 0 || dist[u] == INF) break;
        used[u] = 1;
        for (int v = 0; v < n; ++v) {
            int w = graph[u][v];
            if (dist[u] + w < dist[v]) dist[v] = dist[u] + w;
        }
    }
    for (int i = 0; i < n; ++i)
        printf("dist[0->%d] = %d\n", i, dist[i]);
    return 0;
}
`;