import type { UnitSpec } from "./coUnits";

export const OS_STAGE = "第六阶 · 操作系统内核实操" as const;

export const OS_UNITS: UnitSpec[] = [
  {
    id: "os-proc-sched-pv",
    subject: "OS",
    folder: OS_STAGE,
    language: "c",
    knowledgeId: "os.process.state",
    linkedLabId: "os-lab-sched-pv",
    items: [
      {
        title: "进程三态合法转换边校验",
        question: "状态 2（阻塞）能否直接跳到状态 1（运行）？",
        right: "0",
        wrong: "1",
        anchor: "int ok = (a == 0 && b == 1)",
        why: "三态编码 0=就绪、1=运行、2=阻塞：仅允许 0→1（派发）、1→0（抢占/时间片到）、1→2（等事件）、2→0（唤醒），2→1 非法！",
        task: "测试 2 1（非法）与 2 0（唤醒回就绪），牢记四条合法边。",
        word: "if",
        code: String.raw`#include <stdio.h>

int main(void) {
    int a, b;
    if (scanf("%d%d", &a, &b) != 2) return 1;
    int ok = (a == 0 && b == 1) || (a == 1 && b == 0) ||
             (a == 1 && b == 2) || (a == 2 && b == 0);
    printf("%d", ok);
    return 0;
}
`,
        cases: [
          ["2 1", "0"],
          ["2 0", "1"],
          ["1 0", "1"],
        ],
      },
      {
        title: "抢占式 SRTF 逐拍调度模拟器",
        question: "P1(0,7)、P2(2,3)、P3(4,2) 采用 SRTF，周转时间之和是多少？",
        right: "18",
        wrong: "20",
        anchor: "if (best < 0 || rem[i] < rem[best]) best = i;",
        why: "每一毫秒从已到达且未完成进程中选剩余时间最短者运行 1ms（剩余相同不抢占），完工时刻减到达时刻即周转时间。",
        task: "将服务时间改为 8 3 1（经典边界），手算验证 P2 与 P3 剩余相等时不抢占。",
        word: "for",
        code: String.raw`#include <stdio.h>

int main(void) {
    int arr[3] = {0, 2, 4}, rem[3], done[3] = {0};
    if (scanf("%d%d%d", &rem[0], &rem[1], &rem[2]) != 3) return 1;
    int t = 0, left = 3;
    while (left > 0) {
        int best = -1;
        for (int i = 0; i < 3; i++) {
            if (arr[i] <= t && rem[i] > 0) {
                if (best < 0 || rem[i] < rem[best]) best = i;
            }
        }
        if (best >= 0) {
            rem[best]--;
            t++;
            if (rem[best] == 0) { done[best] = t; left--; }
        } else t++;
    }
    int sum = (done[0] - arr[0]) + (done[1] - arr[1]) + (done[2] - arr[2]);
    printf("%d %d %d %d", done[0], done[1], done[2], sum);
    return 0;
}
`,
        cases: [
          ["7 3 2", "12 5 7 18"],
          ["8 3 1", "12 5 6 17"],
          ["4 4 2", "4 10 6 14"],
        ],
      },
      {
        title: "时间片轮转（RR）完成时刻与上下文切换数",
        question: "3 个都在 t=0 到达的进程（服务 5,3,2）用 q=2 轮转，共切几次？",
        right: "5",
        wrong: "3",
        anchor: "int run = rem[u] < q ? rem[u] : q;",
        why: "每次从就绪队列取队首运行 min(剩余, q)；未完成则插回队尾。只有换到不同进程上机时才算一次进程切换。",
        task: "把时间片 q 从 2 改成 10（退化为 FCFS），比较切换次数变化。",
        word: "while",
        code: String.raw`#include <stdio.h>

int main(void) {
    int q, rem[3], done[3] = {0};
    if (scanf("%d%d%d%d", &q, &rem[0], &rem[1], &rem[2]) != 4 || q < 1) return 1;
    int que[64], head = 0, tail = 0;
    for (int i = 0; i < 3; i++) que[tail++] = i;
    int t = 0, last = -1, switches = 0;
    while (head < tail) {
        int u = que[head++];
        if (last != -1 && last != u) switches++;
        last = u;
        int run = rem[u] < q ? rem[u] : q;
        rem[u] -= run;
        t += run;
        if (rem[u] > 0) que[tail++] = u;
        else done[u] = t;
    }
    printf("%d %d %d %d", done[0], done[1], done[2], switches);
    return 0;
}
`,
        cases: [
          ["2 5 3 2", "10 9 6 5"],
          ["10 5 3 2", "5 8 10 2"],
          ["3 3 3 3", "3 6 9 2"],
        ],
      },
      {
        title: "记录型信号量 P/V 状态与唤醒计数",
        question: "S 初值 2，做 5 次 P 再做 2 次 V，共触发几次 wakeup？",
        right: "2",
        wrong: "0",
        anchor: "if (s <= 0) wakeups++;",
        why: "每次 P 使 s--（若 s<0 则进程阻塞）；每次 V 使 s++，只要加 1 后仍有 s<=0 就说明等待队列原本非空，须唤醒 1 个进程！",
        task: "改输入为初值 3、2 次 P、2 次 V，确认队列一直为空时 wakeup 为 0。",
        word: "for",
        code: String.raw`#include <stdio.h>

int main(void) {
    int s, pOps, vOps;
    if (scanf("%d%d%d", &s, &pOps, &vOps) != 3) return 1;
    int wakeups = 0;
    for (int i = 0; i < pOps; i++) s--;
    for (int i = 0; i < vOps; i++) {
        s++;
        if (s <= 0) wakeups++;
    }
    int blocked = s < 0 ? -s : 0;
    printf("%d %d %d", s, blocked, wakeups);
    return 0;
}
`,
        cases: [
          ["2 5 2", "-1 1 2"],
          ["3 2 2", "3 0 0"],
          ["1 4 4", "1 0 3"],
        ],
      },
      {
        title: "无死锁抽屉原理最小资源数验证",
        question: "4 个进程每人最多需 3 台打印机，至少配几台绝不死锁？",
        right: "9",
        wrong: "8",
        anchor: "int minRes = n * (k - 1) + 1;",
        why: "最坏每人恰好差 1 台（n*(k-1) 台）陷入僵局，再多 1 台就能保证至少 1 个进程跑完释放全部资源。",
        task: "改输入为 5 4 和 3 2，验证 n*(k-1)+1 对任意正整数成立。",
        word: "int",
        code: String.raw`#include <stdio.h>

int main(void) {
    int n, k, have;
    if (scanf("%d%d%d", &n, &k, &have) != 3 || n < 1 || k < 1) return 1;
    int minRes = n * (k - 1) + 1;
    printf("%d %d", minRes, have >= minRes);
    return 0;
}
`,
        cases: [
          ["4 3 8", "9 0"],
          ["4 3 9", "9 1"],
          ["5 4 16", "16 1"],
        ],
      },
    ],
  },
];
