// Four additional, independent exercises for each unit. IDs match curriculum.ts.
export default {
  "x-dag": [
    {
      title: "课程 4 最早开课学期",
      inputs: ["3 4", "4 3"],
      outputs: ["4", "1"],
      wrong: "3",
      why: "无先修课时是第一学期，否则取所有前驱中最晚的学期再加一。",
      hint: "顶点 0 到 4，已有弧 0→1、0→2、1→3、2→3。输入 x y 添加弧 x→y，按编号升序扫描。只输入不产生环的边。每条弧代表先修关系。",
      anchor: 'printf("%d", term[4]);',
      code: String.raw`#include <stdio.h>

int main(void) {
    int x, y;
    if (scanf("%d%d", &x, &y) != 2 || x < 0 || x > 4 || y < 0 || y > 4)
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
    int term[5] = {1, 1, 1, 1, 1};
    while (l < r) {
        int u = q[l++];
        for (int v = 0; v < 5; v++)
            if (g[u][v]) {
                if (term[v] <= term[u])
                    term[v] = term[u] + 1;
                if (--d[v] == 0)
                    q[r++] = v;
            }
    }
    // 关键一步
    printf("%d", term[4]);
    return 0;
}`,
    },
    {
      title: "首学期能修几门课",
      inputs: ["3 4", "4 3"],
      outputs: ["1", "2"],
      wrong: "2",
      why: "学期号保持为 1 的课没有前驱，可以同时开课。",
      hint: "顶点 0 到 4，已有弧 0→1、0→2、1→3、2→3。输入 x y 添加弧 x→y，按编号升序扫描。只输入不产生环的边。每条弧代表先修关系。",
      anchor: "for (int i = 0; i < 5; i++)",
      code: String.raw`#include <stdio.h>

int main(void) {
    int x, y;
    if (scanf("%d%d", &x, &y) != 2 || x < 0 || x > 4 || y < 0 || y > 4)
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
    int term[5] = {1, 1, 1, 1, 1};
    while (l < r) {
        int u = q[l++];
        for (int v = 0; v < 5; v++)
            if (g[u][v]) {
                if (term[v] <= term[u])
                    term[v] = term[u] + 1;
                if (--d[v] == 0)
                    q[r++] = v;
            }
    }
    int total = 0;
    // 关键一步
    for (int i = 0; i < 5; i++)
        total += term[i] == 1;
    printf("%d", total);
    return 0;
}`,
    },
    {
      title: "不同学期最多并行几门",
      inputs: ["3 4", "4 3"],
      outputs: ["2", "2"],
      wrong: "3",
      why: "按最早开课学期分桶，最大的桶决定同时需要的教室数。",
      hint: "顶点 0 到 4，已有弧 0→1、0→2、1→3、2→3。输入 x y 添加弧 x→y，按编号升序扫描。只输入不产生环的边。每条弧代表先修关系。",
      anchor: "int n = ++count[term[i]];",
      code: String.raw`#include <stdio.h>

int main(void) {
    int x, y;
    if (scanf("%d%d", &x, &y) != 2 || x < 0 || x > 4 || y < 0 || y > 4)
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
    int term[5] = {1, 1, 1, 1, 1};
    while (l < r) {
        int u = q[l++];
        for (int v = 0; v < 5; v++)
            if (g[u][v]) {
                if (term[v] <= term[u])
                    term[v] = term[u] + 1;
                if (--d[v] == 0)
                    q[r++] = v;
            }
    }
    int count[6] = {0}, max = 0;
    for (int i = 0; i < 5; i++) {
        // 关键一步
        int n = ++count[term[i]];
        if (n > max)
            max = n;
    }
    printf("%d", max);
    return 0;
}`,
    },
    {
      title: "所有课程学期号之和",
      inputs: ["3 4", "4 3"],
      outputs: ["12", "9"],
      wrong: "11",
      why: "课程按最早学期安排，每个顶点只记一次，多条先修路径不重复加。",
      hint: "顶点 0 到 4，已有弧 0→1、0→2、1→3、2→3。输入 x y 添加弧 x→y，按编号升序扫描。只输入不产生环的边。每条弧代表先修关系。",
      anchor: "for (int i = 0; i < 5; i++)",
      code: String.raw`#include <stdio.h>

int main(void) {
    int x, y;
    if (scanf("%d%d", &x, &y) != 2 || x < 0 || x > 4 || y < 0 || y > 4)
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
    int term[5] = {1, 1, 1, 1, 1};
    while (l < r) {
        int u = q[l++];
        for (int v = 0; v < 5; v++)
            if (g[u][v]) {
                if (term[v] <= term[u])
                    term[v] = term[u] + 1;
                if (--d[v] == 0)
                    q[r++] = v;
            }
    }
    int sum = 0;
    // 关键一步
    for (int i = 0; i < 5; i++)
        sum += term[i];
    printf("%d", sum);
    return 0;
}`,
    },
  ],
  "x-pop": [
    {
      title: "最长合法输出前缀长度",
      inputs: ["4 3 1 2 4", "4 2 3 1 4"],
      outputs: ["1", "4"],
      wrong: "2",
      why: "每次只能弹出栈顶。循环停下时，i 正好是已经成功弹出的个数。",
      hint: "先输入 n（1 到 40），再输入 1 到 n 的一个排列。按自然顺序入栈，按排列尝试出栈。",
      anchor: 'printf("%d", i);',
      code: String.raw`#include <stdio.h>

int main(void) {
    int n, a[40];
    if (scanf("%d", &n) != 1 || n < 1 || n > 40)
        return 1;
    for (int i = 0; i < n; i++) {
        if (scanf("%d", &a[i]) != 1 || a[i] < -1000 || a[i] > 1000)
            return 1;
    }
    int seen[41] = {0};
    for (int i = 0; i < n; i++)
        if (a[i] < 1 || a[i] > n || seen[a[i]]++)
            return 1;
    int s[40], top = 0, next = 1, peak = 0, i = 0;
    for (; i < n; i++) {
        while (next <= a[i])
            s[top++] = next++;
        if (top > peak)
            peak = top;
        if (!top || s[top - 1] != a[i])
            break;
        top--;
    }
    // 关键一步
    printf("%d", i);
    return 0;
}`,
    },
    {
      title: "失败时挡路的栈顶元素",
      inputs: ["4 3 1 2 4", "4 2 3 1 4"],
      outputs: ["2", "0"],
      wrong: "3",
      why: "目标已入栈却不在顶端，当前顶端就是阻挡它的元素。成功输出 0。",
      hint: "先输入 n（1 到 40），再输入 1 到 n 的一个排列。按自然顺序入栈，按排列尝试出栈。",
      anchor: 'printf("%d", top ? s[top - 1] : 0);',
      code: String.raw`#include <stdio.h>

int main(void) {
    int n, a[40];
    if (scanf("%d", &n) != 1 || n < 1 || n > 40)
        return 1;
    for (int i = 0; i < n; i++) {
        if (scanf("%d", &a[i]) != 1 || a[i] < -1000 || a[i] > 1000)
            return 1;
    }
    int seen[41] = {0};
    for (int i = 0; i < n; i++)
        if (a[i] < 1 || a[i] > n || seen[a[i]]++)
            return 1;
    int s[40], top = 0, next = 1, peak = 0, i = 0;
    for (; i < n; i++) {
        while (next <= a[i])
            s[top++] = next++;
        if (top > peak)
            peak = top;
        if (!top || s[top - 1] != a[i])
            break;
        top--;
    }
    // 关键一步
    printf("%d", top ? s[top - 1] : 0);
    return 0;
}`,
    },
    {
      title: "完成序列所需最小栈容量",
      inputs: ["4 3 1 2 4", "4 2 3 1 4"],
      outputs: ["-1", "2"],
      wrong: "3",
      why: "只在必须时压栈，记录最大深度。若输出顺序不合法，再大的栈也不行，记为 −1。",
      hint: "先输入 n（1 到 40），再输入 1 到 n 的一个排列。按自然顺序入栈，按排列尝试出栈。",
      anchor: 'printf("%d", i == n ? peak : -1);',
      code: String.raw`#include <stdio.h>

int main(void) {
    int n, a[40];
    if (scanf("%d", &n) != 1 || n < 1 || n > 40)
        return 1;
    for (int i = 0; i < n; i++) {
        if (scanf("%d", &a[i]) != 1 || a[i] < -1000 || a[i] > 1000)
            return 1;
    }
    int seen[41] = {0};
    for (int i = 0; i < n; i++)
        if (a[i] < 1 || a[i] > n || seen[a[i]]++)
            return 1;
    int s[40], top = 0, next = 1, peak = 0, i = 0;
    for (; i < n; i++) {
        while (next <= a[i])
            s[top++] = next++;
        if (top > peak)
            peak = top;
        if (!top || s[top - 1] != a[i])
            break;
        top--;
    }
    // 关键一步
    printf("%d", i == n ? peak : -1);
    return 0;
}`,
    },
    {
      title: "停止前执行的入栈和出栈总次数",
      inputs: ["4 3 1 2 4", "4 2 3 1 4"],
      outputs: ["4", "8"],
      wrong: "6",
      why: "next 从 1 开始，每压入一次增加 1，i 记录已经成功的弹出次数。",
      hint: "先输入 n（1 到 40），再输入 1 到 n 的一个排列。按自然顺序入栈，按排列尝试出栈。",
      anchor: 'printf("%d", next - 1 + i);',
      code: String.raw`#include <stdio.h>

int main(void) {
    int n, a[40];
    if (scanf("%d", &n) != 1 || n < 1 || n > 40)
        return 1;
    for (int i = 0; i < n; i++) {
        if (scanf("%d", &a[i]) != 1 || a[i] < -1000 || a[i] > 1000)
            return 1;
    }
    int seen[41] = {0};
    for (int i = 0; i < n; i++)
        if (a[i] < 1 || a[i] > n || seen[a[i]]++)
            return 1;
    int s[40], top = 0, next = 1, peak = 0, i = 0;
    for (; i < n; i++) {
        while (next <= a[i])
            s[top++] = next++;
        if (top > peak)
            peak = top;
        if (!top || s[top - 1] != a[i])
            break;
        top--;
    }
    // 关键一步
    printf("%d", next - 1 + i);
    return 0;
}`,
    },
  ],
  "x-count": [
    {
      title: "不限制首项的出栈总数",
      inputs: ["4", "2"],
      outputs: ["14", "2"],
      wrong: "16",
      why: "按第一次清空时机拆成内外两段，组合数相乘再求和。空序列计一种。",
      hint: "输入 n（2 到 12），元素 1 至 n 按顺序入栈。",
      anchor: 'printf("%d", c[n]);',
      code: String.raw`#include <stdio.h>

int main(void) {
    int n;
    if (scanf("%d", &n) != 1 || n < 1 || n > 12)
        return 1;
    int c[13] = {1};
    for (int i = 1; i <= n; i++)
        for (int j = 0; j < i; j++)
            c[i] += c[j] * c[i - 1 - j];
    // 关键一步
    printf("%d", c[n]);
    return 0;
}`,
    },
    {
      title: "第一个弹出 1 的序列数",
      inputs: ["4", "2"],
      outputs: ["5", "1"],
      wrong: "4",
      why: "1 入栈后立即弹出，剩下 n−1 个元素构成独立问题。",
      hint: "输入 n（2 到 12），元素 1 至 n 按顺序入栈。",
      anchor: 'printf("%d", c[n - 1]);',
      code: String.raw`#include <stdio.h>

int main(void) {
    int n;
    if (scanf("%d", &n) != 1 || n < 1 || n > 12)
        return 1;
    int c[13] = {1};
    for (int i = 1; i <= n; i++)
        for (int j = 0; j < i; j++)
            c[i] += c[j] * c[i - 1 - j];
    // 关键一步
    printf("%d", c[n - 1]);
    return 0;
}`,
    },
    {
      title: "排除首项为 1 或 2 的序列",
      inputs: ["4", "2"],
      outputs: ["4", "0"],
      wrong: "9",
      why: "首项为 2 时剩下的 1 已经入栈，相当于规模 n−1 的第一次压栈刚完成。两类各占一份。",
      hint: "输入 n（2 到 12），元素 1 至 n 按顺序入栈。",
      anchor: 'printf("%d", c[n] - 2 * c[n - 1]);',
      code: String.raw`#include <stdio.h>

int main(void) {
    int n;
    if (scanf("%d", &n) != 1 || n < 1 || n > 12)
        return 1;
    int c[13] = {1};
    for (int i = 1; i <= n; i++)
        for (int j = 0; j < i; j++)
            c[i] += c[j] * c[i - 1 - j];
    if (n < 2)
        return 1;
    // 关键一步
    printf("%d", c[n] - 2 * c[n - 1]);
    return 0;
}`,
    },
    {
      title: "必须超过两格栈容量的序列数",
      inputs: ["4", "2"],
      outputs: ["6", "0"],
      wrong: "8",
      why: "容量为二时，首项入栈后每来一个新元素有两种选择。用总数减去受限序列数。",
      hint: "输入 n（2 到 12），元素 1 至 n 按顺序入栈。",
      anchor: 'printf("%d", c[n] - (1 << (n - 1)));',
      code: String.raw`#include <stdio.h>

int main(void) {
    int n;
    if (scanf("%d", &n) != 1 || n < 1 || n > 12)
        return 1;
    int c[13] = {1};
    for (int i = 1; i <= n; i++)
        for (int j = 0; j < i; j++)
            c[i] += c[j] * c[i - 1 - j];
    // 关键一步
    printf("%d", c[n] - (1 << (n - 1)));
    return 0;
}`,
    },
  ],
  "x-isa": [
    {
      title: "取最高四位操作码",
      inputs: ["4AFB", "4107"],
      outputs: ["4", "4"],
      wrong: "10",
      why: "16 位指令右移 12 位，只留下最左侧的十六进制数字。",
      hint: "输入一条十六进制 16 位指令，答案用十进制。",
      anchor: 'printf("%u", x >> 12);',
      code: String.raw`#include <stdio.h>

int main(void) {
    unsigned x;
    if (scanf("%x", &x) != 1 || x > 65535)
        return 1;
    // 关键一步
    printf("%u", x >> 12);
    return 0;
}`,
    },
    {
      title: "取目标寄存器编号",
      inputs: ["4AFB", "4107"],
      outputs: ["10", "1"],
      wrong: "15",
      why: "把第 11 到 8 位移到最低端，再用四位掩码清除高位。",
      hint: "输入一条十六进制 16 位指令，答案用十进制。",
      anchor: 'printf("%u", (x >> 8) & 15u);',
      code: String.raw`#include <stdio.h>

int main(void) {
    unsigned x;
    if (scanf("%x", &x) != 1 || x > 65535)
        return 1;
    // 关键一步
    printf("%u", (x >> 8) & 15u);
    return 0;
}`,
    },
    {
      title: "立即数零扩展后的值",
      inputs: ["4AFB", "4107"],
      outputs: ["251", "7"],
      wrong: "-5",
      why: "零扩展保留低字节，最高位不再作为符号解释。",
      hint: "输入一条十六进制 16 位指令，答案用十进制。",
      anchor: 'printf("%u", x & 255u);',
      code: String.raw`#include <stdio.h>

int main(void) {
    unsigned x;
    if (scanf("%x", &x) != 1 || x > 65535)
        return 1;
    // 关键一步
    printf("%u", x & 255u);
    return 0;
}`,
    },
    {
      title: "低 12 位作为有符号位移",
      inputs: ["4AFB", "4107"],
      outputs: ["-1285", "263"],
      wrong: "-5",
      why: "掩码保留三位十六进制数。第 11 位为 1 时减去 4096 得到负数。",
      hint: "输入一条十六进制 16 位指令，答案用十进制。",
      anchor: 'printf("%d", v >= 2048 ? v - 4096 : v);',
      code: String.raw`#include <stdio.h>

int main(void) {
    unsigned x;
    if (scanf("%x", &x) != 1 || x > 65535)
        return 1;
    int v = x & 4095;
    // 关键一步
    printf("%d", v >= 2048 ? v - 4096 : v);
    return 0;
}`,
    },
  ],
  "x-tlb": [
    {
      title: "512 B 页内偏移",
      inputs: ["2D36", "0001"],
      outputs: ["310", "1"],
      wrong: "54",
      why: "每页有 512 字节，低 9 位是偏移，不是低两位十六进制数。",
      hint: "输入十六进制虚拟字节地址。页长 512 B，TLB 共 4 组，十进制输出。",
      anchor: 'printf("%u", x & 511u);',
      code: String.raw`#include <stdio.h>

int main(void) {
    unsigned x;
    if (scanf("%x", &x) != 1 || x > 65535)
        return 1;
    // 关键一步
    printf("%u", x & 511u);
    return 0;
}`,
    },
    {
      title: "四组 TLB 的组号",
      inputs: ["2D36", "0001"],
      outputs: ["2", "0"],
      wrong: "1",
      why: "先右移 9 位得到虚页号，再取最低两位作为组索引。",
      hint: "输入十六进制虚拟字节地址。页长 512 B，TLB 共 4 组，十进制输出。",
      anchor: 'printf("%u", (x >> 9) % 4);',
      code: String.raw`#include <stdio.h>

int main(void) {
    unsigned x;
    if (scanf("%x", &x) != 1 || x > 65535)
        return 1;
    // 关键一步
    printf("%u", (x >> 9) % 4);
    return 0;
}`,
    },
    {
      title: "组相联的标记",
      inputs: ["2D36", "0001"],
      outputs: ["5", "0"],
      wrong: "22",
      why: "去掉 9 位页内偏移和 2 位组号，余下的是标记。",
      hint: "输入十六进制虚拟字节地址。页长 512 B，TLB 共 4 组，十进制输出。",
      anchor: 'printf("%u", x >> 11);',
      code: String.raw`#include <stdio.h>

int main(void) {
    unsigned x;
    if (scanf("%x", &x) != 1 || x > 65535)
        return 1;
    // 关键一步
    printf("%u", x >> 11);
    return 0;
}`,
    },
    {
      title: "映射到页框 3 的物理地址",
      inputs: ["2D36", "0001"],
      outputs: ["1846", "1537"],
      wrong: "1590",
      why: "地址转换只替换页号，页内偏移原样保留。",
      hint: "输入十六进制虚拟字节地址。页长 512 B，TLB 共 4 组，十进制输出。",
      anchor: 'printf("%u", 3 * 512 + x % 512);',
      code: String.raw`#include <stdio.h>

int main(void) {
    unsigned x;
    if (scanf("%x", &x) != 1 || x > 65535)
        return 1;
    // 关键一步
    printf("%u", 3 * 512 + x % 512);
    return 0;
}`,
    },
  ],
  "x-clock": [
    {
      title: "到达前后最近的已到时钟边界",
      inputs: ["23 5", "10 5"],
      outputs: ["20", "10"],
      wrong: "25",
      why: "用整数除法向下取整再乘周期，得到不晚于到达时刻的最近时钟。",
      hint: "输入到达时刻 a 和时钟周期 b（毫秒），0≤a≤1000，1≤b≤1000。从 0 开始，每个时钟都允许调度。",
      anchor: 'printf("%d", a / b * b);',
      code: String.raw`#include <stdio.h>

int main(void) {
    int a, b;
    if (scanf("%d%d", &a, &b) != 2 || a < -1000 || a > 1000 || b < -1000 ||
        b > 1000)
        return 1;
    if (a < 0 || b <= 0)
        return 1;
    // 关键一步
    printf("%d", a / b * b);
    return 0;
}`,
    },
    {
      title: "到达后等待抢占的时间",
      inputs: ["23 5", "10 5"],
      outputs: ["2", "0"],
      wrong: "3",
      why: "已在时钟边界时不需要再等一轮，所以差值还要对周期取余。",
      hint: "输入到达时刻 a 和时钟周期 b（毫秒），0≤a≤1000，1≤b≤1000。从 0 开始，每个时钟都允许调度。",
      anchor: 'printf("%d", (b - a % b) % b);',
      code: String.raw`#include <stdio.h>

int main(void) {
    int a, b;
    if (scanf("%d%d", &a, &b) != 2 || a < -1000 || a > 1000 || b < -1000 ||
        b > 1000)
        return 1;
    if (a < 0 || b <= 0)
        return 1;
    // 关键一步
    printf("%d", (b - a % b) % b);
    return 0;
}`,
    },
    {
      title: "从零算起到达时已发生几次中断",
      inputs: ["23 5", "10 5"],
      outputs: ["5", "3"],
      wrong: "4",
      why: "0 时刻已经发生一次。到达时若恰逢中断，这一次也算入。",
      hint: "输入到达时刻 a 和时钟周期 b（毫秒），0≤a≤1000，1≤b≤1000。从 0 开始，每个时钟都允许调度。",
      anchor: 'printf("%d", a / b + 1);',
      code: String.raw`#include <stdio.h>

int main(void) {
    int a, b;
    if (scanf("%d%d", &a, &b) != 2 || a < -1000 || a > 1000 || b < -1000 ||
        b > 1000)
        return 1;
    if (a < 0 || b <= 0)
        return 1;
    // 关键一步
    printf("%d", a / b + 1);
    return 0;
}`,
    },
    {
      title: "抢占后连续运行两片的结束时间",
      inputs: ["23 5", "10 5"],
      outputs: ["35", "20"],
      wrong: "33",
      why: "先向上取整到允许抢占的时钟，再加两个完整周期。",
      hint: "输入到达时刻 a 和时钟周期 b（毫秒），0≤a≤1000，1≤b≤1000。从 0 开始，每个时钟都允许调度。",
      anchor: "int begin = (a + b - 1) / b * b;",
      code: String.raw`#include <stdio.h>

int main(void) {
    int a, b;
    if (scanf("%d%d", &a, &b) != 2 || a < -1000 || a > 1000 || b < -1000 ||
        b > 1000)
        return 1;
    if (a < 0 || b <= 0)
        return 1;
    // 关键一步
    int begin = (a + b - 1) / b * b;
    printf("%d", begin + 2 * b);
    return 0;
}`,
    },
  ],
  "x-inode": [
    {
      title: "需要多少个数据块",
      inputs: ["1035", "8"],
      outputs: ["518", "4"],
      wrong: "517",
      why: "文件大小除以每块大小后向上取整，最后不足一块也占一块。",
      hint: "输入文件大小 n KiB（1 至 2048）。块长 2 KiB，块号 4 B，4 个直接地址，另有一次和二次间接地址。inode 已缓存，文件无空洞。",
      anchor: 'printf("%d", (n + 1) / 2);',
      code: String.raw`#include <stdio.h>

int main(void) {
    int n;
    if (scanf("%d", &n) != 1 || n < 1 || n > 2048)
        return 1;
    // 关键一步
    printf("%d", (n + 1) / 2);
    return 0;
}`,
    },
    {
      title: "末字节在块内的偏移",
      inputs: ["1035", "8"],
      outputs: ["1023", "2047"],
      wrong: "1024",
      why: "字节从零编号，先把长度减一再对块大小取余。",
      hint: "输入文件大小 n KiB（1 至 2048）。块长 2 KiB，块号 4 B，4 个直接地址，另有一次和二次间接地址。inode 已缓存，文件无空洞。",
      anchor: 'printf("%d", (n * 1024 - 1) % 2048);',
      code: String.raw`#include <stdio.h>

int main(void) {
    int n;
    if (scanf("%d", &n) != 1 || n < 1 || n > 2048)
        return 1;
    // 关键一步
    printf("%d", (n * 1024 - 1) % 2048);
    return 0;
}`,
    },
    {
      title: "读末字节的冷缓存访盘次数",
      inputs: ["1035", "8"],
      outputs: ["3", "1"],
      wrong: "2",
      why: "先按数据块数量划分寻址区。直接区只读数据，一次和二次间接分别多读一块和两块。",
      hint: "输入文件大小 n KiB（1 至 2048）。块长 2 KiB，块号 4 B，4 个直接地址，另有一次和二次间接地址。inode 已缓存，文件无空洞。",
      anchor: 'printf("%d", blocks <= 4 ? 1 : blocks <= 516 ? 2 : 3);',
      code: String.raw`#include <stdio.h>

int main(void) {
    int n;
    if (scanf("%d", &n) != 1 || n < 1 || n > 2048)
        return 1;
    int blocks = (n + 1) / 2;
    // 关键一步
    printf("%d", blocks <= 4 ? 1 : blocks <= 516 ? 2 : 3);
    return 0;
}`,
    },
    {
      title: "文件占用的数据块和索引块合计",
      inputs: ["1035", "8"],
      outputs: ["521", "4"],
      wrong: "518",
      why: "一次间接可覆盖 512 块，超出后还需二次根与叶索引。本题范围内只用一张叶表。",
      hint: "输入文件大小 n KiB（1 至 2048）。块长 2 KiB，块号 4 B，4 个直接地址，另有一次和二次间接地址。inode 已缓存，文件无空洞。",
      anchor: "int extra = (blocks > 4) + (blocks > 516) * 2;",
      code: String.raw`#include <stdio.h>

int main(void) {
    int n;
    if (scanf("%d", &n) != 1 || n < 1 || n > 2048)
        return 1;
    int blocks = (n + 1) / 2;
    // 关键一步
    int extra = (blocks > 4) + (blocks > 516) * 2;
    printf("%d", blocks + extra);
    return 0;
}`,
    },
  ],
  "x-tcp": [
    {
      title: "全部数据到达后的确认号",
      inputs: ["7", "2"],
      outputs: ["4501", "2001"],
      wrong: "4500",
      why: "SYN 占一个序号，每段再贡献 500 个字节。确认号指向下一个期望字节。",
      hint: "输入满载段数 n（1 至 100）。ISN 为 1000，MSS 为 500 B，初始 cwnd 为 1 MSS，rwnd 为 1500 B，始终慢开始、逐段确认。",
      anchor: 'printf("%d", 1000 + 1 + n * 500);',
      code: String.raw`#include <stdio.h>

int main(void) {
    int n;
    if (scanf("%d", &n) != 1 || n < 0 || n > 100)
        return 1;
    if (n < 1)
        return 1;
    // 关键一步
    printf("%d", 1000 + 1 + n * 500);
    return 0;
}`,
    },
    {
      title: "逐段确认后的拥塞窗口字节数",
      inputs: ["7", "2"],
      outputs: ["4000", "1500"],
      wrong: "3500",
      why: "慢开始阶段每个新确认使拥塞窗口增加一个 MSS，初始窗口已有一个 MSS。",
      hint: "输入满载段数 n（1 至 100）。ISN 为 1000，MSS 为 500 B，初始 cwnd 为 1 MSS，rwnd 为 1500 B，始终慢开始、逐段确认。",
      anchor: 'printf("%d", (1 + n) * 500);',
      code: String.raw`#include <stdio.h>

int main(void) {
    int n;
    if (scanf("%d", &n) != 1 || n < 0 || n > 100)
        return 1;
    if (n < 1)
        return 1;
    // 关键一步
    printf("%d", (1 + n) * 500);
    return 0;
}`,
    },
    {
      title: "受接收端限制的发送窗口",
      inputs: ["7", "2"],
      outputs: ["1500", "1500"],
      wrong: "4000",
      why: "发送窗口上限取拥塞窗口与接收窗口中较小的一个，未扣除在途字节。",
      hint: "输入满载段数 n（1 至 100）。ISN 为 1000，MSS 为 500 B，初始 cwnd 为 1 MSS，rwnd 为 1500 B，始终慢开始、逐段确认。",
      anchor: 'printf("%d", cwnd < 1500 ? cwnd : 1500);',
      code: String.raw`#include <stdio.h>

int main(void) {
    int n;
    if (scanf("%d", &n) != 1 || n < 0 || n > 100)
        return 1;
    if (n < 1)
        return 1;
    int cwnd = (1 + n) * 500;
    // 关键一步
    printf("%d", cwnd < 1500 ? cwnd : 1500);
    return 0;
}`,
    },
    {
      title: "发送 n 段需要多少轮数据传输",
      inputs: ["7", "2"],
      outputs: ["4", "2"],
      wrong: "3",
      why: "每轮取剩余段数、拥塞窗口和接收窗口的最小值。只统计数据轮次。",
      hint: "输入满载段数 n（1 至 100）。ISN 为 1000，MSS 为 500 B，初始 cwnd 为 1 MSS，rwnd 为 1500 B，始终慢开始、逐段确认。",
      anchor: "int sent = cwnd < 3 ? cwnd : 3;",
      code: String.raw`#include <stdio.h>

int main(void) {
    int n;
    if (scanf("%d", &n) != 1 || n < 0 || n > 100)
        return 1;
    if (n < 1)
        return 1;
    int rounds = 0, cwnd = 1;
    while (n > 0) {
        // 关键一步
        int sent = cwnd < 3 ? cwnd : 3;
        if (sent > n)
            sent = n;
        n -= sent;
        cwnd += sent;
        rounds++;
    }
    printf("%d", rounds);
    return 0;
}`,
    },
  ],
};
