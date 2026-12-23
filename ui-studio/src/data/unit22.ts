export default [
  {
    "id": "ds-level",
    "title": "队列与层序遍历",
    "word": "queue",
    "q": "根 1 的孩子是 2、3，2 的孩子是 4。谁先出队？",
    "right": "3",
    "wrong": "4",
    "anchor": "q.push(t->left)",
    "why": "先把同一层的结点依次放进队列。4 进入时，3 早就在队首等候了。",
    "task": "交换左右孩子入队的顺序。",
    "code": "#include <iostream>\nusing namespace std;\n#include <queue>\ntypedef struct Tree { int x; struct Tree *left, *right; } Tree;\n\nint main(void) {\n    Tree d = {4, NULL, NULL}, b = {2, &d, NULL};\n    Tree c = {3, NULL, NULL}, root = {1, &b, &c};\n    queue<Tree*> q;\n    q.push(&root);\n    while (!q.empty()) {\n        Tree *t = q.front();\n        q.pop();\n        cout << t->x << ' ';\n        if (t->left) q.push(t->left);\n        if (t->right) q.push(t->right);\n    }\n    return 0;\n}\n",
    "language": "cpp",
    "cases": [
      [
        "",
        "1 2 3 4"
      ]
    ]
  },
  {
    "id": "ds-bst",
    "title": "BST 中序检查",
    "word": "if",
    "q": "严格二叉搜索树的中序结果能出现相同值吗？",
    "right": "不能",
    "wrong": "能",
    "anchor": "t->x <= last",
    "why": "中序应严格递增。用 last 保存前一个值，遇到相等或变小就失败。",
    "task": "把右孩子的值改为 2，观察输出。",
    "code": "#include <stdio.h>\ntypedef struct Tree { int x; struct Tree *left, *right; } Tree;\nint last, hasLast = 0;\nint check(Tree *t) {\n    if (!t) return 1;\n    if (!check(t->left)) return 0;\n    if (hasLast && t->x <= last) return 0;\n    last = t->x;\n    hasLast = 1;\n    return check(t->right);\n}\n\nint main(void) {\n    Tree a = {1, NULL, NULL}, b = {3, NULL, NULL};\n    Tree root = {2, &a, &b};\n    puts(check(&root) ? \"YES\" : \"NO\");\n    return 0;\n}\n",
    "language": "c",
    "cases": [
      [
        "",
        "YES"
      ]
    ]
  },
  {
    "id": "ds-quick",
    "title": "快速排序",
    "word": "if",
    "q": "以 3 为基准，4、1、2、3 分区后基准排第几？",
    "right": "第 3",
    "wrong": "第 2",
    "anchor": "a[j] < pivot",
    "why": "把小于基准的两个数放到左边，再将基准放到它们后面。递归处理两侧。",
    "task": "把最后的 3 改成 1，观察重复值。",
    "code": "#include <stdio.h>\nvoid swapAt(int *a, int *b) {\n    int t = *a; *a = *b; *b = t;\n}\nvoid quick(int a[], int left, int right) {\n    if (left >= right) return;\n    int pivot = a[right], i = left;\n    for (int j = left; j < right; ++j)\n        if (a[j] < pivot) swapAt(&a[i++], &a[j]);\n    swapAt(&a[i], &a[right]);\n    quick(a, left, i - 1);\n    quick(a, i + 1, right);\n}\n\nint main(void) {\n    int a[] = {4, 1, 2, 3};\n    quick(a, 0, 3);\n    for (int i = 0; i < 4; ++i) printf(\"%d \", a[i]);\n    return 0;\n}\n",
    "language": "c",
    "cases": [
      [
        "",
        "1 2 3 4"
      ]
    ]
  },
  {
    "id": "ds-merge",
    "title": "归并排序",
    "word": "while",
    "q": "两边元素相等时，选哪边才能保持原先顺序？",
    "right": "左边",
    "wrong": "右边",
    "anchor": "a[i] <= a[j]",
    "why": "左右两段已经有序。相等时左边先写入临时数组，就能保持稳定性。",
    "task": "在归并结束后打印区间的左右边界，观察合并顺序。",
    "code": "#include <stdio.h>\n// 区间包含 l，不包含 r。\nvoid mergeSort(int a[], int temp[], int l, int r) {\n    if (r - l <= 1) return;\n    int m = (l + r) / 2;\n    mergeSort(a, temp, l, m);\n    mergeSort(a, temp, m, r);\n    int i = l, j = m, k = l;\n    while (i < m && j < r)\n        temp[k++] = a[i] <= a[j] ? a[i++] : a[j++];\n    while (i < m) temp[k++] = a[i++];\n    while (j < r) temp[k++] = a[j++];\n    for (k = l; k < r; ++k) a[k] = temp[k];\n}\n\nint main(void) {\n    int a[] = {4, 2, 3, 1}, temp[4];\n    mergeSort(a, temp, 0, 4);\n    for (int i = 0; i < 4; ++i) printf(\"%d \", a[i]);\n    return 0;\n}\n",
    "language": "c",
    "cases": [
      [
        "",
        "1 2 3 4"
      ]
    ]
  },
  {
    "id": "ds-bfs",
    "title": "广度优先搜索 BFS",
    "word": "queue",
    "q": "0 连到 1、2，1 连到 3。从 0 开始，2 和 3 谁先访问？",
    "right": "2",
    "wrong": "3",
    "anchor": "seen[v] = 1",
    "why": "按层扩展，入队时就标记，避免多个邻居重复加入同一个点。",
    "task": "删除标记语句，在这个无环图上观察 3 出现几次。",
    "code": "#include <iostream>\nusing namespace std;\n#include <queue>\n// 0 连到 1、2，1 和 2 都连到 3。\nint edge[4][4] = {{0,1,1,0}, {0,0,0,1}, {0,0,0,1}, {0,0,0,0}};\nint seen[4] = {0};\n\nint main(void) {\n    queue<int> q;\n    q.push(0);\n    seen[0] = 1;\n    while (!q.empty()) {\n        int u = q.front(); q.pop();\n        cout << u << ' ';\n        for (int v = 0; v < 4; ++v) {\n            if (edge[u][v] && !seen[v]) {\n                seen[v] = 1;\n                q.push(v);\n            }\n        }\n    }\n    return 0;\n}\n",
    "language": "cpp",
    "cases": [
      [
        "",
        "0 1 2 3"
      ]
    ]
  },
  {
    "id": "ds-dfs",
    "title": "深度优先搜索 DFS",
    "word": "for",
    "q": "0 连到 1、2，1 连到 3。先走 1，接下来走谁？",
    "right": "3",
    "wrong": "2",
    "anchor": "dfs(v)",
    "why": "先沿着一条路径走到底，再回到上一个分叉点。访问标记防止沿环重复走。",
    "task": "把邻居改成从 3 到 0 逆序扫描，比较遍历顺序。",
    "code": "#include <stdio.h>\n// 0 连到 1、2，1 和 2 都连到 3。\nint edge[4][4] = {{0,1,1,0}, {0,0,0,1}, {0,0,0,1}, {0,0,0,0}};\nint seen[4] = {0};\nvoid dfs(int u) {\n    seen[u] = 1;\n    printf(\"%d \", u);\n    for (int v = 0; v < 4; ++v)\n        if (edge[u][v] && !seen[v]) dfs(v);\n}\n\nint main(void) {\n    dfs(0);\n    return 0;\n}\n",
    "language": "c",
    "cases": [
      [
        "",
        "0 1 3 2"
      ]
    ]
  },
  {
    "id": "ds-topo",
    "title": "拓扑排序",
    "word": "queue",
    "q": "A 和 B 都完成后才能做 C。C 初始入度是多少？",
    "right": "2",
    "wrong": "1",
    "anchor": "--indeg[v]",
    "why": "每取走一个点，删掉它的出边。后继入度变为 0 才能排队。",
    "task": "增加 C 到 A 的边，看看为什么不能完成全部任务。",
    "code": "#include <iostream>\nusing namespace std;\n#include <queue>\n\nint main(void) {\n    int edge[3][3] = {{0,0,1}, {0,0,1}, {0,0,0}};\n    int indeg[3] = {0};\n    queue<int> q;\n    for (auto &row : edge)\n        for (int v = 0; v < 3; ++v) indeg[v] += row[v];\n    for (int i = 0; i < 3; ++i)\n        if (!indeg[i]) q.push(i);\n    int count = 0;\n    while (!q.empty()) {\n        int u = q.front(); q.pop();\n        cout << char('A' + u);\n        ++count;\n        for (int v = 0; v < 3; ++v)\n            if (edge[u][v] && --indeg[v] == 0) q.push(v);\n    }\n    if (count < 3) cout << \"有环\";\n    return 0;\n}\n",
    "language": "cpp",
    "cases": [
      [
        "",
        "ABC"
      ]
    ]
  },
  {
    "id": "ds-prim",
    "title": "Prim 最小生成树",
    "word": "for",
    "q": "三角形的边权是 1、4、2，连接三个点至少花多少？",
    "right": "3",
    "wrong": "5",
    "anchor": "w[u][v] < cost[v]",
    "why": "每次只比较连接树内外的边权。这里不需要累加从起点走来的路程。",
    "task": "把权重 4 的对称位置都改成 1，再算总和。",
    "code": "#include <stdio.h>\n\n\nint main(void) {\n    int w[3][3] = {{0,1,4}, {1,0,2}, {4,2,0}};\n    int cost[] = {0, 999, 999}, used[3] = {0};\n    int total = 0;\n    for (int i = 0; i < 3; ++i) {\n        int u = -1;\n        for (int v = 0; v < 3; ++v)\n            if (!used[v] && (u < 0 || cost[v] < cost[u])) u = v;\n        used[u] = 1;\n        total += cost[u];\n        for (int v = 0; v < 3; ++v)\n            if (!used[v] && w[u][v] < cost[v]) cost[v] = w[u][v];\n    }\n    printf(\"%d\", total);\n    return 0;\n}\n",
    "language": "c",
    "cases": [
      [
        "",
        "3"
      ]
    ]
  },
  {
    "id": "ds-hash",
    "title": "哈希冲突与线性探测",
    "word": "while",
    "q": "表长 5，2 已占用槽 2。7 从槽 2 开始探测，落在哪里？",
    "right": "槽 3",
    "wrong": "槽 2",
    "anchor": "(pos + 1) % 5",
    "why": "冲突后向后找第一个空位。取余让最后一个槽的下一站回到 0。",
    "task": "把 7 换成 12，比较落点。",
    "code": "#include <stdio.h>\n\n\nint main(void) {\n    int table[5] = {-1, -1, 2, -1, -1};\n    int key = 7, pos = key % 5;\n    while (table[pos] != -1) pos = (pos + 1) % 5;\n    table[pos] = key;\n    printf(\"%d\", pos);\n    return 0;\n}\n",
    "language": "c",
    "cases": [
      [
        "",
        "3"
      ]
    ]
  },
  {
    "id": "ds-window",
    "title": "固定长度滑动窗口",
    "word": "for",
    "q": "窗口从 [2, 5] 移到 [5, 4]，和增加了多少？",
    "right": "2",
    "wrong": "4",
    "anchor": "a[i] - a[i - 2]",
    "why": "新数 4 加进来，旧数 2 移出去，中间的 5 不需要重算。",
    "task": "把 4 改成 0，再观察每个窗口的和。",
    "code": "#include <stdio.h>\n\n\nint main(void) {\n    int a[] = {2, 5, 4, 1};\n    int sum = a[0] + a[1];\n    printf(\"%d \", sum);\n    for (int i = 2; i < 4; ++i) {\n        sum += a[i] - a[i - 2];\n        printf(\"%d \", sum);\n    }\n    return 0;\n}\n",
    "language": "c",
    "cases": [
      [
        "",
        "7 9 5"
      ]
    ]
  }
] as const;