import type { Lab } from "../practical";

export const ALGO_BATCH_1: Lab[] = [
  {
    id: "algo-01",
    title: "顺序表原地循环左移 p 位",
    word: "while",
    prompt:
      "给定含 n 个整数的顺序表 a[0..n-1] 与非负整数 p（1 ≤ n ≤ 10000，0 ≤ p ≤ 10^9），要求在原地将顺序表循环左移 p 个位置，即原下标 i 处的元素移动后位于 (i - p % n + n) % n。不得申请与 n 相关的辅助数组，时间复杂度 O(n)、辅助空间 O(1)。输入 n、p 和 n 个整数，驱动程序输出左移后的顺序表。请写出设计思想、实现 solve 并分析时空复杂度。",
    question: "数组 [1, 2, 3, 4, 5] 循环左移 7 位后，首元素是什么？",
    right: "3",
    wrong: "4",
    anchor: "reverse(a, 0, p - 1)",
    why: "先令 p %= n 消除整周期移动，把序列拆为前 p 项 A 与后 n−p 项 B。按 (A^R B^R)^R = BA 连续三次局部与整体双指针逆置，每个元素最多交换两次且无需额外数组。",
    task: "把 p 分别改成 0、n、n+2 和 1000000000，观察 p %= n 如何避免越界与冗余搬移。",
    cost: "三次逆置总交换次数不超过 n，时间复杂度 O(n)，辅助空间 O(1)。",
    pre: "#include <stdio.h>\n",
    stub: "void solve(int a[], int n, int p)",
    solution: String.raw`static void reverse(int a[], int l, int r) {
    while (l < r) {
        int t = a[l];
        a[l++] = a[r];
        a[r--] = t;
    }
}

void solve(int a[], int n, int p) {
    if (n <= 1) return;
    p %= n;
    if (p <= 0) return;
    reverse(a, 0, p - 1);
    reverse(a, p, n - 1);
    reverse(a, 0, n - 1);
}`,
    driver: String.raw`
int main(void) {
    static int a[10000];
    int n, p;
    if (scanf("%d%d", &n, &p) != 2 || n < 1 || n > 10000 || p < 0) return 1;
    for (int i = 0; i < n; i++) {
        if (scanf("%d", &a[i]) != 1) return 1;
    }
    solve(a, n, p);
    for (int i = 0; i < n; i++) {
        printf("%s%d", i ? " " : "", a[i]);
    }
    putchar('\n');
    return 0;
}`,
    cases: [
      ["5 2\n1 2 3 4 5", "3 4 5 1 2"],
      ["5 7\n1 2 3 4 5", "3 4 5 1 2"],
      ["1 5\n42", "42"],
      ["4 0\n10 20 30 40", "10 20 30 40"],
      ["4 4\n-5 0 7 -9", "-5 0 7 -9"],
      ["6 1000000000\n-2147483648 0 1 2 3 2147483647", "3 2147483647 -2147483648 0 1 2"],
    ],
  },
  {
    id: "algo-02",
    title: "两个等长升序数组的中位数",
    word: "while",
    prompt:
      "给定两个长度均为 n 的非递减有序整型数组 a[0..n-1] 和 b[0..n-1]（1 ≤ n ≤ 100000）。按 408 经典定义，两序列合并排序后共 2n 个元素，其中第 n 小元素（即下标 n−1 处的下中位数）称为两序列的中位数。请设计时间复杂度 O(log n)、辅助空间 O(1) 的二分划分算法实现 solve 返回该中位数，不得修改原数组。输入 n，随后两行各 n 个升序整数。",
    question: "A = [11, 13, 15, 17, 19]、B = [2, 4, 6, 8, 20]，合并后第 5 小的中位数是多少？",
    right: "11",
    wrong: "12",
    anchor: "int j = n - i",
    why: "在 A 中二分切分个数 i，令 B 的切分个数 j = n − i，使左半部分恰好有 n 个元素。满足 a[i−1] ≤ b[j] 且 b[j−1] ≤ a[i] 时，左半部分最大值即第 n 小元素；直接用下标界判定可避免哨兵值与极值冲突。",
    task: "把两数组改为完全不相交（全部 A 小于 B 或相反）及全相等序列，检验 i = 0 与 i = n 边界。",
    cost: "每次迭代将二分范围折半，时间复杂度 O(log n)，辅助空间 O(1)。",
    pre: "#include <stdio.h>\n",
    stub: "int solve(const int a[], const int b[], int n)",
    solution: String.raw`int solve(const int a[], const int b[], int n) {
    int lo = 0, hi = n;
    while (lo <= hi) {
        int i = lo + (hi - lo) / 2;
        int j = n - i;
        if (i < n && j > 0 && b[j - 1] > a[i]) {
            lo = i + 1;
        } else if (i > 0 && j < n && a[i - 1] > b[j]) {
            hi = i - 1;
        } else {
            if (i == 0) return b[j - 1];
            if (j == 0) return a[i - 1];
            return a[i - 1] > b[j - 1] ? a[i - 1] : b[j - 1];
        }
    }
    return a[0];
}`,
    driver: String.raw`
int main(void) {
    static int a[100000], b[100000];
    int n;
    if (scanf("%d", &n) != 1 || n < 1 || n > 100000) return 1;
    for (int i = 0; i < n; i++) {
        if (scanf("%d", &a[i]) != 1) return 1;
    }
    for (int i = 0; i < n; i++) {
        if (scanf("%d", &b[i]) != 1) return 1;
    }
    printf("%d\n", solve(a, b, n));
    return 0;
}`,
    cases: [
      ["5\n11 13 15 17 19\n2 4 6 8 20", "11"],
      ["1\n5\n2", "2"],
      ["4\n1 2 3 4\n10 20 30 40", "4"],
      ["4\n10 20 30 40\n-9 -5 -2 -1", "-1"],
      ["5\n7 7 7 7 7\n7 7 7 7 7", "7"],
      ["4\n-2147483648 -10 5 2147483647\n-2147483648 -10 3 2147483647", "-10"],
    ],
  },
  {
    id: "algo-03",
    title: "摩尔投票法寻找序列主元素",
    word: "for",
    prompt:
      "给定含 n 个非负整数的数组 a[0..n-1]（1 ≤ n ≤ 100000，0 ≤ a[i] ≤ 10^9）。若某元素在数组中出现的次数严格大于 n / 2（向下取整），则称其为主元素。请设计时间复杂度 O(n)、辅助空间 O(1) 的摩尔投票算法实现 solve，存在主元素时返回其值，不存在时返回 -1（不得修改原数组）。输入 n 与 n 个非负整数。",
    question: "长度为 8 的数组 [0, 5, 5, 3, 5, 1, 5, 7] 中，5 出现了 4 次，它是主元素吗？",
    right: "不是",
    wrong: "是",
    anchor: "cnt > n / 2",
    why: "第一趟通过不同元素两两抵消留下唯一候选者：若主元素存在，剩余候选必是它。但无主元素时同样会剩下某个数，因此第二趟必须统计该候选的真实频次并严格校验 cnt > n / 2。",
    task: "测试刚好占一半（4/8）、尾项幸存但非主元素、单元素 0 与全相等序列，验证第二趟校验不可省。",
    cost: "两次线性遍历数组，时间复杂度 O(n)，辅助空间 O(1)。",
    pre: "#include <stdio.h>\n",
    stub: "int solve(const int a[], int n)",
    solution: String.raw`int solve(const int a[], int n) {
    int cand = a[0], votes = 1;
    for (int i = 1; i < n; i++) {
        if (a[i] == cand) {
            votes++;
        } else if (votes > 0) {
            votes--;
        } else {
            cand = a[i];
            votes = 1;
        }
    }
    int cnt = 0;
    for (int i = 0; i < n; i++) {
        if (a[i] == cand) cnt++;
    }
    return cnt > n / 2 ? cand : -1;
}`,
    driver: String.raw`
int main(void) {
    static int a[100000];
    int n;
    if (scanf("%d", &n) != 1 || n < 1 || n > 100000) return 1;
    for (int i = 0; i < n; i++) {
        if (scanf("%d", &a[i]) != 1 || a[i] < 0) return 1;
    }
    printf("%d\n", solve(a, n));
    return 0;
}`,
    cases: [
      ["8\n0 5 5 3 5 7 5 5", "5"],
      ["8\n0 5 5 3 5 1 5 7", "-1"],
      ["1\n0", "0"],
      ["5\n1 2 1 2 3", "-1"],
      ["5\n1000000000 1000000000 1000000000 1000000000 1000000000", "1000000000"],
      ["7\n2 9 2 8 2 7 2", "2"],
    ],
  },
  {
    id: "algo-04",
    title: "原地查找未出现的最小正整数",
    word: "while",
    prompt:
      "给定含 n 个整数的数组 a[0..n-1]（1 ≤ n ≤ 100000，元素为任意 32 位有符号整数）。要求找出数组中未出现的最小正整数（从 1 开始计数）。允许原地修改数组 a，要求时间复杂度 O(n)、辅助空间 O(1)。输入 n 与 n 个整数，驱动程序输出 solve 的返回值。请写出设计思想、函数实现与复杂度分析。",
    question: "数组 [-5, 3, 2, 3] 中未出现的最小正整数是多少？",
    right: "1",
    wrong: "4",
    anchor: "a[a[i] - 1] != a[i]",
    why: "长度为 n 的数组缺失的最小正整数必在 [1, n+1] 内。把每个值在 [1, n] 且尚未就位的元素 x 交换到下标 x−1 处，用 a[a[i]−1] != a[i] 防止重复值死循环；归位后首个满足 a[i] != i+1 的位置即对应答案 i+1。",
    task: "分别输入全负数、完整的 1..n、含重复正数与 32 位极值，验证原地置换不会越界也不会死循环。",
    cost: "每次交换至少使一个元素永久归位，总交换不超过 n 次；时间复杂度 O(n)，辅助空间 O(1)。",
    pre: "#include <stdio.h>\n",
    stub: "int solve(int a[], int n)",
    solution: String.raw`int solve(int a[], int n) {
    for (int i = 0; i < n; i++) {
        while (a[i] >= 1 && a[i] <= n && a[a[i] - 1] != a[i]) {
            int j = a[i] - 1;
            int t = a[i];
            a[i] = a[j];
            a[j] = t;
        }
    }
    for (int i = 0; i < n; i++) {
        if (a[i] != i + 1) return i + 1;
    }
    return n + 1;
}`,
    driver: String.raw`
int main(void) {
    static int a[100000];
    int n;
    if (scanf("%d", &n) != 1 || n < 1 || n > 100000) return 1;
    for (int i = 0; i < n; i++) {
        if (scanf("%d", &a[i]) != 1) return 1;
    }
    printf("%d\n", solve(a, n));
    return 0;
}`,
    cases: [
      ["4\n-5 3 2 3", "1"],
      ["3\n1 2 3", "4"],
      ["1\n1", "2"],
      ["1\n0", "1"],
      ["6\n3 4 -1 1 1 2", "5"],
      ["5\n-2147483648 2147483647 2 1 1000000", "3"],
    ],
  },
  {
    id: "algo-05",
    title: "三升序数组三元组最小距离",
    word: "while",
    prompt:
      "给定三个非空升序整型数组 s1[0..n1-1]、s2[0..n2-1]、s3[0..n3-1]（1 ≤ n1, n2, n3 ≤ 50000，元素为 32 位有符号整数）。定义三元组 (a, b, c) 的距离为 D = |a − b| + |b − c| + |c − a|。请设计时间复杂度 O(n1 + n2 + n3)、辅助空间 O(1) 的三指针算法实现 solve，返回最小距离（long long 防溢出）。输入 n1 n2 n3 及三行升序整数。",
    question: "对任意三元组 (a, b, c)，|a−b| + |b−c| + |c−a| 恒等于最大值与最小值之差的几倍？",
    right: "2 倍",
    wrong: "1 倍",
    anchor: "2LL * (hi - lo)",
    why: "数轴上三点两两距离之和恒为 2*(max−min)。固定当前三元组时，推进较大值所在指针只会保持或增大极差，只有把最小值所在数组指针右移一步才可能缩小距离；作差前先转 long long 避免 32 位溢出。",
    task: "构造含公共元素（距离为 0）、单元素数组以及含 INT_MIN 与 INT_MAX 的输入，检验距离计算与退出条件。",
    cost: "每步至少一个指针前进，总步数不超过 n1 + n2 + n3；时间复杂度 O(n1 + n2 + n3)，辅助空间 O(1)。",
    pre: "#include <stdio.h>\n#include <limits.h>\n",
    stub: "long long solve(const int s1[], int n1, const int s2[], int n2, const int s3[], int n3)",
    solution: String.raw`long long solve(const int s1[], int n1, const int s2[], int n2, const int s3[], int n3) {
    int i = 0, j = 0, k = 0;
    long long best = LLONG_MAX;
    while (i < n1 && j < n2 && k < n3) {
        long long a = s1[i], b = s2[j], c = s3[k];
        long long lo = a < b ? (a < c ? a : c) : (b < c ? b : c);
        long long hi = a > b ? (a > c ? a : c) : (b > c ? b : c);
        long long d = 2LL * (hi - lo);
        if (d < best) best = d;
        if (best == 0) break;
        if (a == lo) i++;
        else if (b == lo) j++;
        else k++;
    }
    return best;
}`,
    driver: String.raw`
int main(void) {
    static int s1[50000], s2[50000], s3[50000];
    int n1, n2, n3;
    if (scanf("%d%d%d", &n1, &n2, &n3) != 3) return 1;
    if (n1 < 1 || n1 > 50000 || n2 < 1 || n2 > 50000 || n3 < 1 || n3 > 50000) return 1;
    for (int i = 0; i < n1; i++) if (scanf("%d", &s1[i]) != 1) return 1;
    for (int i = 0; i < n2; i++) if (scanf("%d", &s2[i]) != 1) return 1;
    for (int i = 0; i < n3; i++) if (scanf("%d", &s3[i]) != 1) return 1;
    printf("%lld\n", solve(s1, n1, s2, n2, s3, n3));
    return 0;
}`,
    cases: [
      ["3 4 5\n-1 0 9\n-25 -10 10 11\n2 9 17 30 41", "2"],
      ["3 3 3\n1 5 9\n2 5 8\n5 10 15", "0"],
      ["1 1 1\n-10\n0\n10", "40"],
      ["1 1 1\n-2147483648\n0\n2147483647", "8589934590"],
      ["4 3 4\n1 1 4 10\n1 3 10\n2 2 5 10", "0"],
      ["4 3 3\n-100 -50 -20 -5\n-30 -6 50\n-10 -4 60", "4"],
    ],
  },
  {
    id: "algo-06",
    title: "有序数组原地去重（至多保留 2 次）",
    word: "for",
    prompt:
      "给定非递减有序整型数组 a[0..n-1]（0 ≤ n ≤ 100000）。要求原地删除多余重复元素，使每个不同数值在数组中最多保留 2 次且原有相对次序不变。实现 solve 返回去重后的新长度 m（前 m 个位置存放结果），要求时间复杂度 O(n)、辅助空间 O(1)。输入 n 与 n 个有序整数，驱动程序第一行输出新长度，第二行输出保留元素（空数组输出 EMPTY）。",
    question: "写指针 w 已写入 [1, 1, 2]，读取新元素 a[i] 时应与哪个位置比较以判断是否允许写入？",
    right: "a[w - 2]",
    wrong: "a[w - 1]",
    anchor: "a[i] != a[w - 2]",
    why: "有序数组中相同值必连续出现。维护有效前缀 a[0..w-1] 中每个值至多出现 2 次的不变量：当 w < 2 或 a[i] != a[w−2] 时，写入 a[i] 绝不会形成 3 个相同元素；若直接与原数组 a[i−2] 比较则会在覆写后出错。",
    task: "测试空数组、单元素、全相同元素和全互异序列，思考推广到至多保留 k 个重复项的写法。",
    cost: "读写双指针各单向扫过数组一次，时间复杂度 O(n)，辅助空间 O(1)。",
    pre: "#include <stdio.h>\n",
    stub: "int solve(int a[], int n)",
    solution: String.raw`int solve(int a[], int n) {
    int w = 0;
    for (int i = 0; i < n; i++) {
        if (w < 2 || a[i] != a[w - 2]) {
            a[w++] = a[i];
        }
    }
    return w;
}`,
    driver: String.raw`
int main(void) {
    static int a[100000];
    int n;
    if (scanf("%d", &n) != 1 || n < 0 || n > 100000) return 1;
    for (int i = 0; i < n; i++) {
        if (scanf("%d", &a[i]) != 1) return 1;
    }
    int m = solve(a, n);
    printf("%d\n", m);
    if (m == 0) {
        puts("EMPTY");
    } else {
        for (int i = 0; i < m; i++) {
            printf("%s%d", i ? " " : "", a[i]);
        }
        putchar('\n');
    }
    return 0;
}`,
    cases: [
      ["6\n1 1 1 2 2 3", "5\n1 1 2 2 3"],
      ["9\n-5 -5 -5 -5 0 0 1 1 1", "6\n-5 -5 0 0 1 1"],
      ["0", "0\nEMPTY"],
      ["1\n99", "1\n99"],
      ["6\n7 7 7 7 7 7", "2\n7 7"],
      ["5\n-10 -3 0 4 8", "5\n-10 -3 0 4 8"],
    ],
  },
  {
    id: "algo-07",
    title: "最长连续不降子数组长度",
    word: "for",
    prompt:
      "给定含 n 个整数的数组 a[0..n-1]（0 ≤ n ≤ 100000）。求最长的连续不降子数组（即子数组内任意相邻两项满足 a[i] >= a[i-1]）的长度；空数组返回 0。请使用双指针维护不降段边界，设计时间复杂度 O(n)、辅助空间 O(1) 的算法实现 solve，不得修改原数组。输入 n 与 n 个整数。",
    question: "序列 [3, 1, 2, 2, 4, 1] 中，最长连续不降（允许相邻相等）子数组的长度是多少？",
    right: "4",
    wrong: "3",
    anchor: "if (a[r] < a[r - 1]) l = r",
    why: "用左指针 l 标记当前不降段的起点，右指针 r 逐项推进。遇到严格下降 a[r] < a[r−1] 时，旧段不可能再向右延伸，直接把左边界重置为 l = r 开启新段，并持续以 r − l + 1 更新全局最大长度。",
    task: "试试空数组、严格递减、全相等以及最长段出现在数组末尾的输入，观察左右指针如何对齐边界。",
    cost: "右指针单向扫描一次，时间复杂度 O(n)，辅助空间 O(1)。",
    pre: "#include <stdio.h>\n",
    stub: "int solve(const int a[], int n)",
    solution: String.raw`int solve(const int a[], int n) {
    if (n <= 0) return 0;
    int best = 1, l = 0;
    for (int r = 1; r < n; r++) {
        if (a[r] < a[r - 1]) l = r;
        if (r - l + 1 > best) best = r - l + 1;
    }
    return best;
}`,
    driver: String.raw`
int main(void) {
    static int a[100000];
    int n;
    if (scanf("%d", &n) != 1 || n < 0 || n > 100000) return 1;
    for (int i = 0; i < n; i++) {
        if (scanf("%d", &a[i]) != 1) return 1;
    }
    printf("%d\n", solve(a, n));
    return 0;
}`,
    cases: [
      ["6\n3 1 2 2 4 1", "4"],
      ["0", "0"],
      ["1\n-7", "1"],
      ["5\n9 7 5 3 1", "1"],
      ["5\n4 4 4 4 4", "5"],
      ["7\n10 5 -2147483648 -100 0 0 2147483647", "5"],
    ],
  },
  {
    id: "algo-08",
    title: "和不少于 target 的最短连续子数组",
    word: "while",
    prompt:
      "给定含 n 个正整数的数组 a[0..n-1] 与正整数 target（1 ≤ n ≤ 100000，1 ≤ a[i] ≤ 10^9，1 ≤ target ≤ 10^14）。求元素和大于等于 target 的最短连续子数组长度；若整个数组之和仍小于 target，返回 0。请设计时间复杂度 O(n)、辅助空间 O(1) 的滑动窗口算法实现 solve，注意累加和需使用 long long。输入 n、target 及 n 个正整数。",
    question: "数组 [2, 3, 1, 2, 4, 3]、target = 7 时，和大于等于 7 的最短连续子数组长度是多少？",
    right: "2",
    wrong: "3",
    anchor: "while (sum >= target)",
    why: "所有元素均为正数保证了窗口和关于右扩单调递增、关于左缩单调递减。右指针每纳入一个元素，只要 sum >= target 就不断更新最短长度并移出左端 a[l++]，使左右指针都不回退。",
    task: "测试总和不足返回 0、末项单独达标以及大数值累加超过 int 上限的样例，思考若含负数为何该滑窗会失效。",
    cost: "左右指针各最多向右移动 n 次，时间复杂度 O(n)，辅助空间 O(1)。",
    pre: "#include <stdio.h>\n",
    stub: "int solve(const int a[], int n, long long target)",
    solution: String.raw`int solve(const int a[], int n, long long target) {
    int best = n + 1, l = 0;
    long long sum = 0;
    for (int r = 0; r < n; r++) {
        sum += a[r];
        while (sum >= target) {
            int len = r - l + 1;
            if (len < best) best = len;
            sum -= a[l++];
        }
    }
    return best <= n ? best : 0;
}`,
    driver: String.raw`
int main(void) {
    static int a[100000];
    int n;
    long long target;
    if (scanf("%d%lld", &n, &target) != 2 || n < 1 || n > 100000 || target < 1) return 1;
    for (int i = 0; i < n; i++) {
        if (scanf("%d", &a[i]) != 1 || a[i] < 1) return 1;
    }
    printf("%d\n", solve(a, n, target));
    return 0;
}`,
    cases: [
      ["6 7\n2 3 1 2 4 3", "2"],
      ["5 10\n1 2 3 4 10", "1"],
      ["4 20\n1 2 3 4", "0"],
      ["1 5\n5", "1"],
      ["5 15\n3 3 3 3 3", "5"],
      ["4 3000000000\n1000000000 1000000000 1000000000 1000000000", "3"],
    ],
  },
  {
    id: "algo-09",
    title: "荷兰国旗三色原地一趟划分",
    word: "while",
    prompt:
      "给定含 n 个整数的数组 a[0..n-1]（1 ≤ n ≤ 100000），所有元素仅取 0、1、2 三种值。要求使用三指针一趟原地划分（荷兰国旗问题），将全部 0 移至最前、1 居中、2 移至最后，时间复杂度 O(n)、辅助空间 O(1)。输入 n 与 n 个 0/1/2 整数，驱动程序输出划分后的数组。请写出循环不变式、实现 solve 并分析复杂度。",
    question: "三指针划分中当 a[mid] == 2 与 a[hi] 交换后，mid 指针应该立刻加 1 吗？",
    right: "不应该",
    wrong: "应该",
    anchor: "else if (a[mid] == 1)",
    why: "维护不变式：[0, lo) 全为 0，[lo, mid) 全为 1，[mid, hi] 待分类，(hi, n) 全为 2。遇到 0 时换回的 a[lo] 必为 1（或自身），故 lo、mid 同增；遇到 2 时换回的原 a[hi] 尚未检查，因此只缩 hi 而不动 mid。",
    task: "用 [2, 0, 1] 与逆序全三色样例单步追踪交换过程，体会 mid <= hi 取等号的重要性。",
    cost: "每步待处理区间长度 hi − mid + 1 严格减 1，时间复杂度 O(n)，辅助空间 O(1)。",
    pre: "#include <stdio.h>\n",
    stub: "void solve(int a[], int n)",
    solution: String.raw`void solve(int a[], int n) {
    int lo = 0, mid = 0, hi = n - 1;
    while (mid <= hi) {
        if (a[mid] == 0) {
            int t = a[lo];
            a[lo++] = a[mid];
            a[mid++] = t;
        } else if (a[mid] == 1) {
            mid++;
        } else {
            int t = a[mid];
            a[mid] = a[hi];
            a[hi--] = t;
        }
    }
}`,
    driver: String.raw`
int main(void) {
    static int a[100000];
    int n;
    if (scanf("%d", &n) != 1 || n < 1 || n > 100000) return 1;
    for (int i = 0; i < n; i++) {
        if (scanf("%d", &a[i]) != 1 || a[i] < 0 || a[i] > 2) return 1;
    }
    solve(a, n);
    for (int i = 0; i < n; i++) {
        printf("%s%d", i ? " " : "", a[i]);
    }
    putchar('\n');
    return 0;
}`,
    cases: [
      ["6\n2 0 2 1 1 0", "0 0 1 1 2 2"],
      ["3\n2 0 1", "0 1 2"],
      ["1\n2", "2"],
      ["5\n2 0 2 0 2", "0 0 2 2 2"],
      ["4\n1 1 1 1", "1 1 1 1"],
      ["7\n2 2 1 1 1 0 0", "0 0 1 1 1 2 2"],
    ],
  },
  {
    id: "algo-10",
    title: "最大子段和与起止下标（Kadane）",
    word: "for",
    prompt:
      "给定含 n 个整数的非空数组 a[0..n-1]（1 ≤ n ≤ 100000，元素为 32 位有符号整数）。求非空连续子数组的最大元素和，以及对应的起止下标 L、R（0 开始）。若最大和并列，取起始下标 L 最小者；若 L 也相同，取结束下标 R 最小者。请设计时间复杂度 O(n)、辅助空间 O(1) 的 Kadane 算法实现 solve，通过 *outL、*outR 返回起止下标并返回 long long 最大和。输入 n 与 n 个整数，驱动程序输出 最大和 L R。",
    question: "对全负数组 [-5, -2, -2, -8]，非空最大子段和及其最优起止下标是什么？",
    right: "-2 1 1",
    wrong: "0 0 0",
    anchor: "if (cur < 0)",
    why: "初值必须设为 best = cur = a[0] 以正确处理全负数。维护以当前下标结尾的最大和 cur 及最早起点 curL：仅当 cur < 0 时丢弃负前缀并重置 curL = i（cur == 0 时保留更早起点），且仅当 cur > best 时更新全局答案，可严格保证 (L, R) 字典序最小。",
    task: "分别测试全负数、前导零并列与超大连续正数（检验 long long 防溢出），对比 cur < 0 与 cur <= 0 的结果差异。",
    cost: "单趟线性扫描，时间复杂度 O(n)，辅助空间 O(1)。",
    pre: "#include <stdio.h>\n",
    stub: "long long solve(const int a[], int n, int *outL, int *outR)",
    solution: String.raw`long long solve(const int a[], int n, int *outL, int *outR) {
    long long cur = a[0], best = a[0];
    int curL = 0, bestL = 0, bestR = 0;
    for (int i = 1; i < n; i++) {
        if (cur < 0) {
            cur = a[i];
            curL = i;
        } else {
            cur += a[i];
        }
        if (cur > best) {
            best = cur;
            bestL = curL;
            bestR = i;
        }
    }
    *outL = bestL;
    *outR = bestR;
    return best;
}`,
    driver: String.raw`
int main(void) {
    static int a[100000];
    int n, l = 0, r = 0;
    if (scanf("%d", &n) != 1 || n < 1 || n > 100000) return 1;
    for (int i = 0; i < n; i++) {
        if (scanf("%d", &a[i]) != 1) return 1;
    }
    long long ans = solve(a, n, &l, &r);
    printf("%lld %d %d\n", ans, l, r);
    return 0;
}`,
    cases: [
      ["9\n-2 1 -3 4 -1 2 1 -5 4", "6 3 6"],
      ["4\n-5 -2 -2 -8", "-2 1 1"],
      ["5\n-1 0 2 -2 2", "2 1 2"],
      ["1\n-2147483648", "-2147483648 0 0"],
      ["4\n0 0 0 0", "0 0 0"],
      ["4\n1000000000 1000000000 1000000000 1000000000", "4000000000 0 3"],
    ],
  },
  {
    id: "algo-11",
    title: "旋转有序数组查找最小值",
    word: "while",
    prompt:
      "给定由 n 个互异整数构成的严格递增数组经未知次循环右移（可能旋转 0 次即未旋转）后得到的旋转有序数组 a[0..n-1]（1 ≤ n ≤ 100000）。请设计时间复杂度 O(log n)、辅助空间 O(1) 的二分算法实现 solve 返回数组中的最小值，不得修改原数组。输入 n 与 n 个整数。",
    question: "在旋转有序数组（可能旋转 0 次）中二分查找最小值，为什么拿 a[mid] 与右端 a[hi] 比较比与左端 a[lo] 更稳妥？",
    right: "未旋转时 a[mid] < a[hi] 会直接向左收缩，不会漏掉首元素",
    wrong: "与 a[lo] 比较会导致中点下标越界",
    anchor: "if (a[mid] > a[hi])",
    why: "旋转后数组至多拆为两段递增序列，右段全体小于左段。当 a[mid] > a[hi] 时 mid 必处左段，最小值严格在 [mid+1, hi]；否则 mid 已处右段（或整段未旋转），最小值在 [lo, mid]，因此令 hi = mid 保留 mid。",
    task: "测试未旋转、最小值位于下标 1 或 n−1、以及 n=1 和 n=2 的边界输入。",
    cost: "每轮二分搜索区间减半，时间复杂度 O(log n)，辅助空间 O(1)。",
    pre: "#include <stdio.h>\n",
    stub: "int solve(const int a[], int n)",
    solution: String.raw`int solve(const int a[], int n) {
    int lo = 0, hi = n - 1;
    while (lo < hi) {
        int mid = lo + (hi - lo) / 2;
        if (a[mid] > a[hi]) lo = mid + 1;
        else hi = mid;
    }
    return a[lo];
}`,
    driver: String.raw`
int main(void) {
    static int a[100000];
    int n;
    if (scanf("%d", &n) != 1 || n < 1 || n > 100000) return 1;
    for (int i = 0; i < n; i++) {
        if (scanf("%d", &a[i]) != 1) return 1;
    }
    printf("%d\n", solve(a, n));
    return 0;
}`,
    cases: [
      ["7\n4 5 6 7 0 1 2", "0"],
      ["5\n1 2 3 4 5", "1"],
      ["5\n2 3 4 5 1", "1"],
      ["1\n-42", "-42"],
      ["2\n10 -10", "-10"],
      ["6\n2147483647 -2147483648 -1000 0 500 999999", "-2147483648"],
    ],
  },
  {
    id: "algo-12",
    title: "压缩存储对称矩阵还原与双点运算",
    word: "if",
    prompt:
      "某 n 阶对称矩阵 A（行列号均从 1 开始）的下三角部分（含主对角线，即 i ≥ j）按行优先压缩存储在一维数组 b[0 .. n(n+1)/2 − 1] 中。给定两组 1-based 坐标 (r1, c1) 与 (r2, c2)（可位于上三角、下三角或主对角线），要求在 O(1) 时间内不展开矩阵直接还原 v1 = A[r1][c1] 与 v2 = A[r2][c2]，通过 *outSum、*outProd 分别返回 v1 + v2 与 v1 * v2（long long 防溢出）。输入 n r1 c1 r2 c2 及 n(n+1)/2 个压缩元素（1 ≤ n ≤ 500）。",
    question: "下三角按行优先存入 0-based 数组 b，矩阵行列从 1 起，对称矩阵元素 A[1][3] 对应数组 b 的哪个下标？",
    right: "3",
    wrong: "2",
    anchor: "r * (r - 1) / 2 + c - 1",
    why: "利用对称性 A[r][c] = A[c][r]：若落在上三角（r < c）则先交换 r、c 折返到下三角。前 r−1 行共含 r(r−1)/2 个元素，加上本行偏移 c−1 即得一维下标，且该映射与矩阵阶数 n 无关。",
    task: "分别查询主对角线、互为对称点的 (i,j) 与 (j,i) 以及 10^9 级正负元素，检验折返映射与 64 位乘法防溢出。",
    cost: "两次常数时间下标换算，时间复杂度 O(1)，辅助空间 O(1)。",
    pre: "#include <stdio.h>\n",
    stub: "void solve(const int b[], int r1, int c1, int r2, int c2, long long *outSum, long long *outProd)",
    solution: String.raw`static long long atSym(const int b[], int r, int c) {
    if (r < c) {
        int t = r;
        r = c;
        c = t;
    }
    return (long long)b[r * (r - 1) / 2 + c - 1];
}

void solve(const int b[], int r1, int c1, int r2, int c2, long long *outSum, long long *outProd) {
    long long v1 = atSym(b, r1, c1);
    long long v2 = atSym(b, r2, c2);
    *outSum = v1 + v2;
    *outProd = v1 * v2;
}`,
    driver: String.raw`
int main(void) {
    static int b[125500];
    int n, r1, c1, r2, c2;
    if (scanf("%d%d%d%d%d", &n, &r1, &c1, &r2, &c2) != 5) return 1;
    if (n < 1 || n > 500 || r1 < 1 || r1 > n || c1 < 1 || c1 > n || r2 < 1 || r2 > n || c2 < 1 || c2 > n) return 1;
    int m = n * (n + 1) / 2;
    for (int i = 0; i < m; i++) {
        if (scanf("%d", &b[i]) != 1) return 1;
    }
    long long sum = 0, prod = 0;
    solve(b, r1, c1, r2, c2, &sum, &prod);
    printf("%lld %lld\n", sum, prod);
    return 0;
}`,
    cases: [
      ["3 1 3 2 3\n1 2 3 4 5 6", "9 20"],
      ["3 3 1 1 3\n1 2 3 4 5 6", "8 16"],
      ["1 1 1 1 1\n-7", "-14 49"],
      ["4 1 1 4 4\n10 2 20 3 4 30 5 6 7 40", "50 400"],
      ["2 1 2 2 1\n0 2000000000 1", "4000000000 4000000000000000000"],
      ["2 1 2 2 2\n5 1000000000 -1000000000", "0 -1000000000000000000"],
    ],
  },
  {
    id: "algo-13",
    title: "行列有序二维矩阵阶梯查找",
    word: "while",
    prompt:
      "给定 m × n 整型矩阵 a（1 ≤ m, n ≤ 500），满足每行从左到右非递减、每列从上到下非递减，以及目标整数 target。请设计时间复杂度 O(m + n)、辅助空间 O(1) 的阶梯查找算法实现 solve，若 target 存在于矩阵中返回 1，否则返回 0（不得修改矩阵）。输入 m n target 及 m 行每行 n 个整数。",
    question: "在每行每列均递增的矩阵中执行 O(m+n) 查找，为什么不能从左上角 (0, 0) 开始？",
    right: "向右和向下元素都变大，无法排除任一方向",
    wrong: "左上角元素可能越界",
    anchor: "if (a[r][c] > target) c--",
    why: "右上角 (0, n−1) 同时是当前行最大与当前列最小：若它大于 target 则整列大于 target 可直接左移 c−− 排除；若它小于 target 则整行小于 target 可直接下移 r++ 排除。每步必淘汰一行或一列。",
    task: "把目标分别放在四角、矩阵外以及单行/单列矩阵中，追踪阶梯路径至出界为止。",
    cost: "行号最多增 m 次、列号最多减 n 次，时间复杂度 O(m + n)，辅助空间 O(1)。",
    pre: "#include <stdio.h>\n#define MAX_COL 500\n",
    stub: "int solve(int m, int n, int a[][MAX_COL], int target)",
    solution: String.raw`int solve(int m, int n, int a[][MAX_COL], int target) {
    int r = 0, c = n - 1;
    while (r < m && c >= 0) {
        if (a[r][c] == target) return 1;
        if (a[r][c] > target) c--;
        else r++;
    }
    return 0;
}`,
    driver: String.raw`
int main(void) {
    static int a[MAX_COL][MAX_COL];
    int m, n, target;
    if (scanf("%d%d%d", &m, &n, &target) != 3) return 1;
    if (m < 1 || m > MAX_COL || n < 1 || n > MAX_COL) return 1;
    for (int i = 0; i < m; i++) {
        for (int j = 0; j < n; j++) {
            if (scanf("%d", &a[i][j]) != 1) return 1;
        }
    }
    printf("%d\n", solve(m, n, a, target));
    return 0;
}`,
    cases: [
      ["4 4 14\n1 4 7 11\n2 5 8 12\n3 6 9 16\n10 13 14 17", "1"],
      ["4 4 15\n1 4 7 11\n2 5 8 12\n3 6 9 16\n10 13 14 17", "0"],
      ["1 1 -5\n-5", "1"],
      ["1 5 6\n1 3 5 7 9", "0"],
      ["5 1 9\n-3\n0\n2\n5\n9", "1"],
      ["3 3 -10\n-2147483648 -5 0\n-100 -2 10\n-10 5 2147483647", "1"],
    ],
  },
  {
    id: "algo-14",
    title: "区间合并后的个数与总覆盖长度",
    word: "for",
    prompt:
      "给定 n 个闭区间 [l_i, r_i]（0 ≤ n ≤ 50000，l_i ≤ r_i，端点为 32 位有符号整数）。凡存在公共点（含端点相接 l2 ≤ r1）的区间均合并为一个连续区间；合并后每个闭区间 [L, R] 的数轴覆盖长度为 R − L（单点区间长度计 0）。请设计 O(n log n) 排序扫描算法实现 solve，允许重排数组 a，通过 *outCount 返回合并后区间个数，函数返回总覆盖长度（long long）。输入 n 及 n 行 l r，驱动程序输出 个数 总长度。",
    question: "当前已合并区间为 [1, 10]，排序后的下一区间为 [3, 6]，合并后的右端点应是多少？",
    right: "10",
    wrong: "6",
    anchor: "if (a[i].l <= curR)",
    why: "按左端点升序排序后，能与当前段重叠的区间必紧随其后。若 a[i].l <= curR 则合并，右端点必须取 max(curR, a[i].r) 防止被内部嵌套区间缩短；否则结算当前段长度并开启新段。比较器用大小比较代替减法可防 32 位溢出。",
    task: "测试空输入、单点区间、完全嵌套区间、端点相接以及横跨正负 20 亿的超大区间。",
    cost: "排序耗时 O(n log n)，线性扫描 O(n)，总时间复杂度 O(n log n)；除排序递归栈外辅助空间 O(1)。",
    pre: "#include <stdio.h>\n#include <stdlib.h>\ntypedef struct { int l, r; } Interval;\n",
    stub: "long long solve(Interval a[], int n, int *outCount)",
    solution: String.raw`static int cmpInterval(const void *p, const void *q) {
    const Interval *x = (const Interval *)p;
    const Interval *y = (const Interval *)q;
    if (x->l != y->l) return x->l < y->l ? -1 : 1;
    return (x->r > y->r) - (x->r < y->r);
}

long long solve(Interval a[], int n, int *outCount) {
    if (n <= 0) {
        *outCount = 0;
        return 0;
    }
    qsort(a, (size_t)n, sizeof(Interval), cmpInterval);
    int cnt = 1;
    int curL = a[0].l, curR = a[0].r;
    long long total = 0;
    for (int i = 1; i < n; i++) {
        if (a[i].l <= curR) {
            if (a[i].r > curR) curR = a[i].r;
        } else {
            total += (long long)curR - curL;
            cnt++;
            curL = a[i].l;
            curR = a[i].r;
        }
    }
    total += (long long)curR - curL;
    *outCount = cnt;
    return total;
}`,
    driver: String.raw`
int main(void) {
    static Interval a[50000];
    int n, cnt = 0;
    if (scanf("%d", &n) != 1 || n < 0 || n > 50000) return 1;
    for (int i = 0; i < n; i++) {
        if (scanf("%d%d", &a[i].l, &a[i].r) != 2 || a[i].l > a[i].r) return 1;
    }
    long long len = solve(a, n, &cnt);
    printf("%d %lld\n", cnt, len);
    return 0;
}`,
    cases: [
      ["4\n1 3\n8 10\n2 6\n15 18", "3 10"],
      ["4\n1 10\n3 6\n10 12\n2 4", "1 11"],
      ["0", "0 0"],
      ["1\n5 5", "1 0"],
      ["5\n-10 -5\n-10 -5\n0 0\n3 7\n-8 -2", "3 12"],
      ["3\n-2000000000 0\n1000000000 2000000000\n-500000000 1000000000", "1 4000000000"],
    ],
  },
];
