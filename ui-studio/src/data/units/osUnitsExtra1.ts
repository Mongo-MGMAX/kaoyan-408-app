import type { UnitSpec } from "./coUnits";
import { OS_STAGE } from "./osUnits";

export const OS_UNITS_EXTRA_1: UnitSpec[] = [
  // =========================================================================
  // os-u02: FCFS 与非抢占 SJF 调度周转时间、带权周转时间计算
  // =========================================================================
  {
    id: "os-u02",
    subject: "OS",
    folder: OS_STAGE,
    language: "c",
    knowledgeId: "os.sched.fcfs_sjf",
    items: [
      {
        title: "FCFS 调度周转、等待与空闲间隙模拟",
        question: "作业 (0,4)、(2,3)、(10,2) 按 FCFS 调度，CPU 共空闲多久？",
        right: "3",
        wrong: "0",
        anchor: "if (t < arr[i]) { idle += arr[i] - t; t = arr[i]; }",
        why: "FCFS 按到达顺序非抢占执行；当上一作业完工时刻早于下一作业到达时刻，CPU 必须空转等待，空闲时间计入 idle。",
        task: "把输入改为 3 0 10 0 1 0 1（同时到达），观察无空闲却出现护航效应。",
        word: "if",
        code: String.raw`#include <stdio.h>

int main(void) {
    int n, arr[16], burst[16];
    if (scanf("%d", &n) != 1 || n < 1 || n > 16) return 1;
    for (int i = 0; i < n; i++) {
        if (scanf("%d%d", &arr[i], &burst[i]) != 2) return 1;
    }
    for (int i = 1; i < n; i++) {
        int a = arr[i], b = burst[i], j = i - 1;
        while (j >= 0 && arr[j] > a) {
            arr[j + 1] = arr[j];
            burst[j + 1] = burst[j];
            j--;
        }
        arr[j + 1] = a;
        burst[j + 1] = b;
    }
    int t = 0, idle = 0, sumT = 0, sumW = 0;
    for (int i = 0; i < n; i++) {
        if (t < arr[i]) { idle += arr[i] - t; t = arr[i]; }
        sumW += t - arr[i];
        t += burst[i];
        sumT += t - arr[i];
    }
    printf("%d %d %d", sumT, sumW, idle);
    return 0;
}
`,
        cases: [
          ["3 0 4 2 3 10 2", "11 2 3"],
          ["3 0 10 0 1 0 1", "33 21 0"],
          ["1 5 6", "6 0 5"],
        ],
      },
      {
        title: "护航效应量化：原序 FCFS 与最短优先对比",
        question: "t=0 同到三作业服务时间 10、1、1，改按最短优先总等待能省多少？",
        right: "18",
        wrong: "10",
        anchor: "if (s[j] > s[j + 1]) { int tmp = s[j]; s[j] = s[j + 1]; s[j + 1] = tmp; }",
        why: "同时到达时，按服务时间升序排程（SJF）使平均等待时间理论最小；长作业排在队首会拖累后面所有短作业（护航效应）。",
        task: "输入已升序的 4 2 4 6 8，验证 FCFS 与 SJF 等待时间差为 0。",
        word: "for",
        code: String.raw`#include <stdio.h>

int main(void) {
    int n, b[16], s[16];
    if (scanf("%d", &n) != 1 || n < 1 || n > 16) return 1;
    for (int i = 0; i < n; i++) {
        if (scanf("%d", &b[i]) != 1) return 1;
        s[i] = b[i];
    }
    for (int i = 0; i < n - 1; i++) {
        for (int j = 0; j < n - 1 - i; j++) {
            if (s[j] > s[j + 1]) { int tmp = s[j]; s[j] = s[j + 1]; s[j + 1] = tmp; }
        }
    }
    int fcfsW = 0, sjfW = 0, t1 = 0, t2 = 0;
    for (int i = 0; i < n; i++) {
        fcfsW += t1;
        t1 += b[i];
        sjfW += t2;
        t2 += s[i];
    }
    printf("%d %d %d", fcfsW, sjfW, fcfsW - sjfW);
    return 0;
}
`,
        cases: [
          ["3 10 1 1", "21 3 18"],
          ["4 2 4 6 8", "20 20 0"],
          ["1 7", "0 0 0"],
        ],
      },
      {
        title: "非抢占 SJF 调度器（到达约束与等长先来）",
        question: "P1(0,7)、P2(2,4)、P3(4,1)、P4(5,4) 非抢占 SJF，第 2 个运行谁？",
        right: "3",
        wrong: "2",
        anchor: "if (best < 0 || burst[i] < burst[best] || (burst[i] == burst[best] && arr[i] < arr[best]))",
        why: "P1 跑完已到 t=7，此时 P2、P3、P4 均已到达，选服务时间最短的 P3(1)；接着 P2 与 P4 等长，按先来先服务选 P2。",
        task: "输入 3 2 5 2 3 12 2，观察空转跳时与同刻到达择短逻辑。",
        word: "while",
        code: String.raw`#include <stdio.h>

int main(void) {
    int n, arr[16], burst[16], done[16] = {0};
    if (scanf("%d", &n) != 1 || n < 1 || n > 16) return 1;
    for (int i = 0; i < n; i++) {
        if (scanf("%d%d", &arr[i], &burst[i]) != 2) return 1;
    }
    int t = 0, left = n, sumT = 0;
    while (left > 0) {
        int best = -1;
        for (int i = 0; i < n; i++) {
            if (!done[i] && arr[i] <= t) {
                if (best < 0 || burst[i] < burst[best] || (burst[i] == burst[best] && arr[i] < arr[best])) {
                    best = i;
                }
            }
        }
        if (best < 0) {
            int nextArr = 1000000000;
            for (int i = 0; i < n; i++) {
                if (!done[i] && arr[i] < nextArr) nextArr = arr[i];
            }
            t = nextArr;
            continue;
        }
        t += burst[best];
        done[best] = 1;
        left--;
        sumT += t - arr[best];
        printf("%d ", best + 1);
    }
    printf("%d", sumT);
    return 0;
}
`,
        cases: [
          ["4 0 7 2 4 4 1 5 4", "1 3 2 4 32"],
          ["3 2 5 2 3 12 2", "2 1 3 13"],
          ["3 0 6 0 4 0 2", "3 2 1 20"],
        ],
      },
      {
        title: "平均周转时间与平均带权周转时间计算器",
        question: "若作业到达 2、服务 2、完工 6，其带权周转时间是多少？",
        right: "2.00",
        wrong: "3.00",
        anchor: "sumW += (double)turn / burst;",
        why: "周转时间 T = 完工时刻 - 到达时刻，带权周转时间 W = T / 服务时间；带权周转恒大于等于 1，越接近 1 效率越高。",
        task: "改输入为无等待序列 3 0 2 2 5 4 9 10 5 15，验证平均带权周转恰好为 1.00。",
        word: "for",
        code: String.raw`#include <stdio.h>

int main(void) {
    int n;
    if (scanf("%d", &n) != 1 || n < 1 || n > 16) return 1;
    double sumT = 0.0, sumW = 0.0;
    for (int i = 0; i < n; i++) {
        int arr, burst, fin;
        if (scanf("%d%d%d", &arr, &burst, &fin) != 3 || burst <= 0) return 1;
        int turn = fin - arr;
        sumT += turn;
        sumW += (double)turn / burst;
    }
    printf("%.2f %.2f", sumT / n, sumW / n);
    return 0;
}
`,
        cases: [
          ["4 0 4 4 2 2 6 2 4 10 4 2 12", "6.00 2.25"],
          ["3 0 2 2 5 4 9 10 5 15", "3.67 1.00"],
          ["1 3 5 8", "5.00 1.00"],
        ],
      },
      {
        title: "同批作业 FCFS 与非抢占 SJF 综合性能对比",
        question: "作业 (0,8)、(1,4)、(2,2)、(3,1) 下，非抢占 SJF 总周转比 FCFS 少多少？",
        right: "6",
        wrong: "0",
        anchor: "printf(\"%d %d %.2f %.2f\", fcfsT, sjfT, fcfsW / n, sjfW / n);",
        why: "虽然两算法都在 t=0 先跑长作业 (0,8)，但 t=8 后 SJF 按 1→2→4 的短序收尾，同时压低总周转与平均带权周转。",
        task: "改输入为无排队重叠的 3 0 5 6 2 10 1，确认两算法指标完全一致。",
        word: "printf",
        code: String.raw`#include <stdio.h>

int main(void) {
    int n, arr[16], burst[16];
    if (scanf("%d", &n) != 1 || n < 1 || n > 16) return 1;
    for (int i = 0; i < n; i++) {
        if (scanf("%d%d", &arr[i], &burst[i]) != 2 || burst[i] <= 0) return 1;
    }
    int used1[16] = {0}, used2[16] = {0};
    int t1 = 0, t2 = 0, fcfsT = 0, sjfT = 0;
    double fcfsW = 0.0, sjfW = 0.0;
    for (int k = 0; k < n; k++) {
        int b1 = -1;
        for (int i = 0; i < n; i++) {
            if (!used1[i] && (b1 < 0 || arr[i] < arr[b1])) b1 = i;
        }
        if (t1 < arr[b1]) t1 = arr[b1];
        t1 += burst[b1];
        used1[b1] = 1;
        fcfsT += t1 - arr[b1];
        fcfsW += (double)(t1 - arr[b1]) / burst[b1];

        int b2 = -1;
        for (int i = 0; i < n; i++) {
            if (!used2[i] && arr[i] <= t2) {
                if (b2 < 0 || burst[i] < burst[b2] || (burst[i] == burst[b2] && arr[i] < arr[b2])) b2 = i;
            }
        }
        if (b2 < 0) {
            for (int i = 0; i < n; i++) {
                if (!used2[i] && (b2 < 0 || arr[i] < arr[b2] || (arr[i] == arr[b2] && burst[i] < burst[b2]))) b2 = i;
            }
            t2 = arr[b2];
        }
        t2 += burst[b2];
        used2[b2] = 1;
        sjfT += t2 - arr[b2];
        sjfW += (double)(t2 - arr[b2]) / burst[b2];
    }
    printf("%d %d %.2f %.2f", fcfsT, sjfT, fcfsW / n, sjfW / n);
    return 0;
}
`,
        cases: [
          ["4 0 8 1 4 2 2 3 1", "43 37 5.44 3.75"],
          ["3 0 5 6 2 10 1", "8 8 1.00 1.00"],
          ["2 0 6 0 2", "14 10 2.50 1.17"],
        ],
      },
    ],
  },

  // =========================================================================
  // os-u03: 高响应比优先（HRRN）调度决策与逐轮响应比计算
  // =========================================================================
  {
    id: "os-u03",
    subject: "OS",
    folder: OS_STAGE,
    language: "c",
    knowledgeId: "os.sched.hrrn",
    items: [
      {
        title: "单轮 HRRN 响应比交叉相乘精准决策",
        question: "t=10 时，作业1(到达0,需8) 与作业2(到达8,需2) 谁的响应比更高？",
        right: "1",
        wrong: "2",
        anchor: "long long lhs = (long long)(w1 + s1) * s2;",
        why: "响应比 Rp = (等待+服务)/服务。比较两分数时用整数交叉相乘 (w1+s1)*s2 与 (w2+s2)*s1，彻底消除浮点精度误差。",
        task: "输入等比边界 6 0 6 3 3，验证响应比相等时保留先到的作业 1。",
        word: "if",
        code: String.raw`#include <stdio.h>

int main(void) {
    int now, a1, s1, a2, s2;
    if (scanf("%d%d%d%d%d", &now, &a1, &s1, &a2, &s2) != 5 || s1 <= 0 || s2 <= 0) return 1;
    int w1 = now - a1, w2 = now - a2;
    long long lhs = (long long)(w1 + s1) * s2;
    long long rhs = (long long)(w2 + s2) * s1;
    int winner = (rhs > lhs) ? 2 : 1;
    printf("%d %.2f %.2f", winner, (double)(w1 + s1) / s1, (double)(w2 + s2) / s2);
    return 0;
}
`,
        cases: [
          ["10 0 8 8 2", "1 2.25 2.00"],
          ["6 0 6 3 3", "1 2.00 2.00"],
          ["5 5 10 4 2", "2 1.00 1.50"],
        ],
      },
      {
        title: "HRRN 完整非抢占调度模拟器",
        question: "作业 (0,5)、(1,6)、(2,2)、(3,4) 按 HRRN 调度，完整执行序是什么？",
        right: "1 3 2 4",
        wrong: "1 3 4 2",
        anchor: "long long curNum = (long long)(t - arr[i] + burst[i]) * burst[best];",
        why: "t=5 选 P3(Rp=2.50)；t=7 时 P2(Rp=12/6=2.00) 与 P4(Rp=8/4=2.00) 响应比打平，按先到达选 P2，故序列为 1 3 2 4。",
        task: "改输入为 4 0 4 1 8 4 2 6 2，看等待 3ms 的长作业 P2 如何直接反超刚到的短作业 P3。",
        word: "while",
        code: String.raw`#include <stdio.h>

int main(void) {
    int n, arr[16], burst[16], done[16] = {0};
    if (scanf("%d", &n) != 1 || n < 1 || n > 16) return 1;
    for (int i = 0; i < n; i++) {
        if (scanf("%d%d", &arr[i], &burst[i]) != 2 || burst[i] <= 0) return 1;
    }
    int t = 0, left = n, sumT = 0;
    while (left > 0) {
        int best = -1;
        for (int i = 0; i < n; i++) {
            if (!done[i] && arr[i] <= t) {
                if (best < 0) {
                    best = i;
                } else {
                    long long curNum = (long long)(t - arr[i] + burst[i]) * burst[best];
                    long long bestNum = (long long)(t - arr[best] + burst[best]) * burst[i];
                    if (curNum > bestNum || (curNum == bestNum && arr[i] < arr[best])) best = i;
                }
            }
        }
        if (best < 0) {
            int nextArr = 1000000000;
            for (int i = 0; i < n; i++) {
                if (!done[i] && arr[i] < nextArr) nextArr = arr[i];
            }
            t = nextArr;
            continue;
        }
        t += burst[best];
        done[best] = 1;
        left--;
        sumT += t - arr[best];
        printf("%d ", best + 1);
    }
    printf("%d", sumT);
    return 0;
}
`,
        cases: [
          ["4 0 5 1 6 2 2 3 4", "1 3 2 4 36"],
          ["4 0 4 1 8 4 2 6 2", "1 2 3 4 35"],
          ["1 4 5", "1 5"],
        ],
      },
      {
        title: "长作业反超短作业的临界等待时间",
        question: "长作业需 8ms、短作业需 2ms 且已等 1ms，长作业至少等几 ms 严格反超？",
        right: "5",
        wrong: "4",
        anchor: "int minWaitL = prod / sS + 1;",
        why: "严格反超需 wL/sL > wS/sS 即 wL*sS > wS*sL，最小整数解恒为 floor(wS*sL/sS)+1；等号仅在整除时可取到。",
        task: "输入 10 2 0，确认长作业只要多等 1ms 就足以胜过刚到达（等待为 0）的短作业。",
        word: "int",
        code: String.raw`#include <stdio.h>

int main(void) {
    int sL, sS, wS;
    if (scanf("%d%d%d", &sL, &sS, &wS) != 3 || sL <= 0 || sS <= 0 || wS < 0) return 1;
    int prod = wS * sL;
    int minWaitL = prod / sS + 1;
    int exactTie = (prod % sS == 0);
    printf("%d %d", minWaitL, exactTie);
    return 0;
}
`,
        cases: [
          ["8 2 1", "5 1"],
          ["7 3 2", "5 0"],
          ["10 2 0", "1 1"],
        ],
      },
      {
        title: "HRRN 逐轮最高响应比与总等待统计",
        question: "作业 (0,4)、(1,2)、(2,2) 按 HRRN 调度，被选中时的最大响应比是多少？",
        right: "3.00",
        wrong: "2.50",
        anchor: "double r = (double)(t - arr[best] + burst[best]) / burst[best];",
        why: "P1 占核至 t=4，P2(Rp=2.50) 先上机至 t=6，最后 P3 已等 4ms、需 2ms，选中瞬间响应比达到 (4+2)/2 = 3.00。",
        task: "改输入为互不等待的 3 0 2 3 2 6 2，验证最大响应比退化为 1.00 且总等待为 0。",
        word: "for",
        code: String.raw`#include <stdio.h>

int main(void) {
    int n, arr[16], burst[16], done[16] = {0};
    if (scanf("%d", &n) != 1 || n < 1 || n > 16) return 1;
    for (int i = 0; i < n; i++) {
        if (scanf("%d%d", &arr[i], &burst[i]) != 2 || burst[i] <= 0) return 1;
    }
    int t = 0, sumW = 0, sumT = 0;
    double maxR = 1.0;
    for (int step = 0; step < n; step++) {
        int best = -1;
        for (int i = 0; i < n; i++) {
            if (!done[i] && arr[i] <= t) {
                if (best < 0) best = i;
                else {
                    long long a = (long long)(t - arr[i] + burst[i]) * burst[best];
                    long long b = (long long)(t - arr[best] + burst[best]) * burst[i];
                    if (a > b || (a == b && arr[i] < arr[best])) best = i;
                }
            }
        }
        if (best < 0) {
            for (int i = 0; i < n; i++) {
                if (!done[i] && (best < 0 || arr[i] < arr[best])) best = i;
            }
            t = arr[best];
        }
        double r = (double)(t - arr[best] + burst[best]) / burst[best];
        if (r > maxR) maxR = r;
        sumW += t - arr[best];
        t += burst[best];
        sumT += t - arr[best];
        done[best] = 1;
    }
    printf("%.2f %d %d", maxR, sumW, sumT);
    return 0;
}
`,
        cases: [
          ["3 0 4 1 2 2 2", "3.00 7 15"],
          ["3 0 2 3 2 6 2", "1.00 0 6"],
          ["2 0 10 0 2", "6.00 10 22"],
        ],
      },
      {
        title: "防饥饿验证：HRRN 与非抢占 SJF 长作业完工差",
        question: "短作业不断到达时，HRRN 比 SJF 让最长作业 P2(1,10) 提前几 ms 完工？",
        right: "4",
        wrong: "0",
        anchor: "int diff = sjfDone - hrrnDone;",
        why: "SJF 会一直把后来短作业插到 P2 前面使其拖到 t=21；HRRN 随等待增长推高 P2 响应比，t=7 时反超并提前到 t=17 完工。",
        task: "输入 3 0 2 1 10 1 2，观察短作业与长作业同时到达时两算法完工时刻对比。",
        word: "struct",
        code: String.raw`#include <stdio.h>

struct Job { int arr, burst; };

static int runSim(int n, const struct Job *j, int hrrn, int target) {
    int done[16] = {0}, fin[16] = {0}, t = 0;
    for (int step = 0; step < n; step++) {
        int best = -1;
        for (int i = 0; i < n; i++) {
            if (!done[i] && j[i].arr <= t) {
                if (best < 0) best = i;
                else if (hrrn) {
                    long long a = (long long)(t - j[i].arr + j[i].burst) * j[best].burst;
                    long long b = (long long)(t - j[best].arr + j[best].burst) * j[i].burst;
                    if (a > b || (a == b && j[i].arr < j[best].arr)) best = i;
                } else {
                    if (j[i].burst < j[best].burst || (j[i].burst == j[best].burst && j[i].arr < j[best].arr)) best = i;
                }
            }
        }
        if (best < 0) {
            for (int i = 0; i < n; i++) {
                if (!done[i] && (best < 0 || j[i].arr < j[best].arr || (j[i].arr == j[best].arr && j[i].burst < j[best].burst))) best = i;
            }
            t = j[best].arr;
        }
        t += j[best].burst;
        done[best] = 1;
        fin[best] = t;
    }
    return fin[target];
}

int main(void) {
    int n;
    struct Job j[16];
    if (scanf("%d", &n) != 1 || n < 1 || n > 16) return 1;
    int longIdx = 0;
    for (int i = 0; i < n; i++) {
        if (scanf("%d%d", &j[i].arr, &j[i].burst) != 2 || j[i].burst <= 0) return 1;
        if (j[i].burst > j[longIdx].burst) longIdx = i;
    }
    int sjfDone = runSim(n, j, 0, longIdx);
    int hrrnDone = runSim(n, j, 1, longIdx);
    int diff = sjfDone - hrrnDone;
    printf("%d %d %d", sjfDone, hrrnDone, diff);
    return 0;
}
`,
        cases: [
          ["6 0 3 1 10 2 2 4 2 6 2 8 2", "21 17 4"],
          ["3 0 2 1 10 1 2", "14 14 0"],
          ["4 0 4 1 6 4 2 5 2", "14 10 4"],
        ],
      },
    ],
  },

  // =========================================================================
  // os-u04: 多级反馈队列（MFQ）降级、抢占与完工时刻模拟
  // =========================================================================
  {
    id: "os-u04",
    subject: "OS",
    folder: OS_STAGE,
    language: "c",
    knowledgeId: "os.sched.mfq",
    items: [
      {
        title: "指数时间片队列单作业降级轨迹",
        question: "3 级队列时间片 2/4/8ms，10ms 作业完工时处于第几级队列（0起）？",
        right: "2",
        wrong: "1",
        anchor: "if (rem > 0 && lvl + 1 < levels) { lvl++; demotions++; }",
        why: "Q0 用完 2ms 降到 Q1，Q1 用完 4ms 降到 Q2，剩余 4ms 在 Q2(8ms) 内一次跑完：共降级 2 次、调度 3 轮，在 Q2 完工。",
        task: "把输入改为边界 2 3 2（恰好用完 Q0 时间片完工），验证不再降级。",
        word: "while",
        code: String.raw`#include <stdio.h>

int main(void) {
    int q0, levels, burst;
    if (scanf("%d%d%d", &q0, &levels, &burst) != 3 || q0 < 1 || levels < 1 || burst < 1) return 1;
    int lvl = 0, demotions = 0, slices = 0, rem = burst;
    while (rem > 0) {
        int q = q0 << lvl;
        int run = rem < q ? rem : q;
        rem -= run;
        slices++;
        if (rem > 0 && lvl + 1 < levels) { lvl++; demotions++; }
    }
    printf("%d %d %d", lvl, demotions, slices);
    return 0;
}
`,
        cases: [
          ["2 3 10", "2 2 3"],
          ["2 3 2", "0 0 1"],
          ["1 2 10", "1 1 6"],
        ],
      },
      {
        title: "三级反馈队列（非抢占当前片）多作业完工模拟",
        question: "q0=2（2/4/8），P1(0,7) 与 P2(1,2) 经三级 MFQ 调度，P2 何时完工？",
        right: "4",
        wrong: "9",
        anchor: "int nextLvl = lvl < 2 ? lvl + 1 : 2;",
        why: "P1 在 Q0 跑完 0..2 后降到 Q1；t=1 到达的 P2 进入高优先级 Q0，因此在 t=2 优先上机并于 t=4 完工，最后 P1 跑完。",
        task: "改输入为 1 3 0 5 0 2 0 1，体会短作业在 Q0 迅速完工而长作业逐步下沉。",
        word: "for",
        code: String.raw`#include <stdio.h>

int main(void) {
    int q0, n, arr[16], rem[16], done[16] = {0}, enq[16] = {0};
    if (scanf("%d%d", &q0, &n) != 2 || q0 < 1 || n < 1 || n > 16) return 1;
    for (int i = 0; i < n; i++) {
        if (scanf("%d%d", &arr[i], &rem[i]) != 2 || rem[i] < 1) return 1;
    }
    int que[3][256], head[3] = {0}, tail[3] = {0};
    int t = 0, finished = 0, demotions = 0;
    while (finished < n) {
        for (int i = 0; i < n; i++) {
            if (!enq[i] && arr[i] <= t) { que[0][tail[0]++] = i; enq[i] = 1; }
        }
        int lvl = -1;
        for (int k = 0; k < 3; k++) {
            if (head[k] < tail[k]) { lvl = k; break; }
        }
        if (lvl < 0) {
            int nextArr = 1000000000;
            for (int i = 0; i < n; i++) {
                if (!enq[i] && arr[i] < nextArr) nextArr = arr[i];
            }
            t = nextArr;
            continue;
        }
        int u = que[lvl][head[lvl]++];
        int q = q0 << lvl;
        int run = rem[u] < q ? rem[u] : q;
        rem[u] -= run;
        t += run;
        for (int i = 0; i < n; i++) {
            if (!enq[i] && arr[i] <= t) { que[0][tail[0]++] = i; enq[i] = 1; }
        }
        if (rem[u] == 0) {
            done[u] = t;
            finished++;
        } else {
            int nextLvl = lvl < 2 ? lvl + 1 : 2;
            if (nextLvl > lvl) demotions++;
            que[nextLvl][tail[nextLvl]++] = u;
        }
    }
    for (int i = 0; i < n; i++) printf("%d ", done[i]);
    printf("%d", demotions);
    return 0;
}
`,
        cases: [
          ["2 2 0 7 1 2", "9 4 2"],
          ["1 3 0 5 0 2 0 1", "8 6 3 3"],
          ["2 2 0 1 5 3", "1 8 1"],
        ],
      },
      {
        title: "抢占式三级 MFQ：高优先级新到达立即抢占",
        question: "队列 1/2/4ms，P1(0,5) 降入 Q1 后在 t=2 被新到的 P2(2,1) 抢占几次？",
        right: "1",
        wrong: "0",
        anchor: "if (cur != -1 && topLvl != -1 && topLvl < curLvl) {",
        why: "P1 在 Q0 跑 0..1 后降入 Q1 并在 t=1 开始跑 2ms 片；t=2 时 P2 进入 Q0，严格高于 Q1，立即触发抢占并将 P1 放回 Q1 队尾。",
        task: "把 P2 到达时刻提前到 t=1（输入 2 0 5 1 1），验证尚未进入 Q1 时不发生跨级抢占。",
        word: "if",
        code: String.raw`#include <stdio.h>

int main(void) {
    int n, arr[16], rem[16], done[16] = {0}, enq[16] = {0};
    if (scanf("%d", &n) != 1 || n < 1 || n > 16) return 1;
    for (int i = 0; i < n; i++) {
        if (scanf("%d%d", &arr[i], &rem[i]) != 2 || rem[i] < 1) return 1;
    }
    int qSize[3] = {1, 2, 4};
    int que[3][256], head[3] = {0}, tail[3] = {0};
    int t = 0, finished = 0, cur = -1, curLvl = 0, slice = 0, preempts = 0;
    while (finished < n) {
        for (int i = 0; i < n; i++) {
            if (!enq[i] && arr[i] <= t) { que[0][tail[0]++] = i; enq[i] = 1; }
        }
        int topLvl = -1;
        for (int k = 0; k < 3; k++) {
            if (head[k] < tail[k]) { topLvl = k; break; }
        }
        if (cur != -1 && topLvl != -1 && topLvl < curLvl) {
            que[curLvl][tail[curLvl]++] = cur;
            cur = -1;
            preempts++;
        }
        if (cur == -1 && topLvl != -1) {
            cur = que[topLvl][head[topLvl]++];
            curLvl = topLvl;
            slice = qSize[curLvl];
        }
        if (cur != -1) {
            rem[cur]--;
            slice--;
            t++;
            if (rem[cur] == 0) {
                done[cur] = t;
                finished++;
                cur = -1;
            } else if (slice == 0) {
                int nextLvl = curLvl < 2 ? curLvl + 1 : 2;
                que[nextLvl][tail[nextLvl]++] = cur;
                cur = -1;
            }
        } else {
            t++;
        }
    }
    for (int i = 0; i < n; i++) printf("%d ", done[i]);
    printf("%d", preempts);
    return 0;
}
`,
        cases: [
          ["2 0 5 2 1", "6 3 1"],
          ["2 0 5 1 1", "6 2 0"],
          ["3 0 6 2 1 4 1", "8 3 5 2"],
        ],
      },
      {
        title: "I/O 密集型作业主动让出保级模拟",
        question: "q0=4(3级)，某交互进程 3 次 CPU 突发为 2、3、2，会被降级吗？",
        right: "0",
        wrong: "2",
        anchor: "if (b < q) { yields++; break; }",
        why: "若进程在时间片耗尽前因 I/O 主动让出 CPU（b < q），MFQ 维持其原有高优先级不变，从而保障交互响应速度。",
        task: "输入含长突发的 2 3 3 1 5 1，观察一次长计算把它压低后再进入保级状态。",
        word: "else",
        code: String.raw`#include <stdio.h>

int main(void) {
    int q0, levels, m;
    if (scanf("%d%d%d", &q0, &levels, &m) != 3 || q0 < 1 || levels < 1 || m < 1) return 1;
    int lvl = 0, demotions = 0, yields = 0;
    for (int i = 0; i < m; i++) {
        int b;
        if (scanf("%d", &b) != 1 || b < 1) return 1;
        while (b > 0) {
            int q = q0 << lvl;
            if (b < q) { yields++; break; }
            else {
                b -= q;
                if (lvl + 1 < levels) { lvl++; demotions++; }
            }
        }
    }
    printf("%d %d %d", lvl, demotions, yields);
    return 0;
}
`,
        cases: [
          ["4 3 3 2 3 2", "0 0 3"],
          ["2 3 3 1 5 1", "1 1 3"],
          ["2 3 2 2 4", "2 2 0"],
        ],
      },
      {
        title: "周期优先级提升（Priority Boost）防底层饥饿",
        question: "每 3ms 将低级队列提升回 Q0，P0(0,2) 在连续短作业冲击下何时完工？",
        right: "4",
        wrong: "6",
        anchor: "if (boost > 0 && t > 0 && t % boost == 0) {",
        why: "纯 MFQ 中若源源不断有短作业进入 Q0，降入 Q1 的 P0 会被推迟到 t=6；每 3ms 触发一次提升把 P0 送回 Q0 即可提前在 t=4 完工。",
        task: "把提升周期设为 0（输入 0 5 0 2 1 1 2 1 3 1 4 1），验证关闭提升后 P0 推迟到 t=6。",
        word: "while",
        code: String.raw`#include <stdio.h>

int main(void) {
    int boost, n, arr[16], rem[16], done[16] = {0}, enq[16] = {0};
    if (scanf("%d%d", &boost, &n) != 2 || boost < 0 || n < 1 || n > 16) return 1;
    for (int i = 0; i < n; i++) {
        if (scanf("%d%d", &arr[i], &rem[i]) != 2 || rem[i] < 1) return 1;
    }
    int qSize[3] = {1, 2, 4};
    int que[3][256], head[3] = {0}, tail[3] = {0};
    int t = 0, finished = 0, cur = -1, curLvl = 0, slice = 0, boostCnt = 0;
    while (finished < n) {
        if (boost > 0 && t > 0 && t % boost == 0) {
            if (cur != -1 && curLvl > 0) {
                que[0][tail[0]++] = cur;
                cur = -1;
                boostCnt++;
            }
            for (int k = 1; k < 3; k++) {
                while (head[k] < tail[k]) {
                    que[0][tail[0]++] = que[k][head[k]++];
                    boostCnt++;
                }
            }
        }
        for (int i = 0; i < n; i++) {
            if (!enq[i] && arr[i] <= t) { que[0][tail[0]++] = i; enq[i] = 1; }
        }
        int topLvl = -1;
        for (int k = 0; k < 3; k++) {
            if (head[k] < tail[k]) { topLvl = k; break; }
        }
        if (cur != -1 && topLvl != -1 && topLvl < curLvl) {
            que[curLvl][tail[curLvl]++] = cur;
            cur = -1;
        }
        if (cur == -1 && topLvl != -1) {
            cur = que[topLvl][head[topLvl]++];
            curLvl = topLvl;
            slice = qSize[curLvl];
        }
        if (cur != -1) {
            rem[cur]--;
            slice--;
            t++;
            if (rem[cur] == 0) {
                done[cur] = t;
                finished++;
                cur = -1;
            } else if (slice == 0) {
                int nextLvl = curLvl < 2 ? curLvl + 1 : 2;
                que[nextLvl][tail[nextLvl]++] = cur;
                cur = -1;
            }
        } else {
            t++;
        }
    }
    for (int i = 0; i < n; i++) printf("%d ", done[i]);
    printf("%d", boostCnt);
    return 0;
}
`,
        cases: [
          ["3 5 0 2 1 1 2 1 3 1 4 1", "4 2 3 5 6 1"],
          ["0 5 0 2 1 1 2 1 3 1 4 1", "6 2 3 4 5 0"],
          ["3 2 0 5 1 1", "6 2 1"],
        ],
      },
    ],
  },

  // =========================================================================
  // os-u05: 优先级调度、优先级反转与优先级继承模拟
  // =========================================================================
  {
    id: "os-u05",
    subject: "OS",
    folder: OS_STAGE,
    language: "c",
    knowledgeId: "os.sched.priority",
    items: [
      {
        title: "静态非抢占优先级调度模拟器",
        question: "数值越大优先级越高：P1(0,4,1)、P2(1,3,5)、P3(2,2,3) 的执行顺序是？",
        right: "1 2 3",
        wrong: "2 3 1",
        anchor: "if (best < 0 || prio[i] > prio[best] || (prio[i] == prio[best] && arr[i] < arr[best]))",
        why: "非抢占模式下 t=0 只有 P1 到达，故 P1 必须跑完 0..4；t=4 时 P2(prio=5) 与 P3(prio=3) 均就绪，再依次选 P2、P3。",
        task: "输入同时到达的 3 0 3 1 0 2 5 0 4 5，验证同优先级按先到/编号靠前执行。",
        word: "for",
        code: String.raw`#include <stdio.h>

int main(void) {
    int n, arr[16], burst[16], prio[16], done[16] = {0};
    if (scanf("%d", &n) != 1 || n < 1 || n > 16) return 1;
    for (int i = 0; i < n; i++) {
        if (scanf("%d%d%d", &arr[i], &burst[i], &prio[i]) != 3 || burst[i] < 1) return 1;
    }
    int t = 0, sumW = 0;
    for (int step = 0; step < n; step++) {
        int best = -1;
        for (int i = 0; i < n; i++) {
            if (!done[i] && arr[i] <= t) {
                if (best < 0 || prio[i] > prio[best] || (prio[i] == prio[best] && arr[i] < arr[best])) {
                    best = i;
                }
            }
        }
        if (best < 0) {
            for (int i = 0; i < n; i++) {
                if (!done[i] && (best < 0 || arr[i] < arr[best] || (arr[i] == arr[best] && prio[i] > prio[best]))) best = i;
            }
            t = arr[best];
        }
        sumW += t - arr[best];
        t += burst[best];
        done[best] = 1;
        printf("%d ", best + 1);
    }
    printf("%d", sumW);
    return 0;
}
`,
        cases: [
          ["3 0 4 1 1 3 5 2 2 3", "1 2 3 8"],
          ["3 0 3 1 0 2 5 0 4 5", "2 3 1 8"],
          ["2 3 2 2 0 1 1", "2 1 0"],
        ],
      },
      {
        title: "抢占式静态优先级调度与抢占次数统计",
        question: "P1(0,5,1)、P2(1,3,3)、P3(2,1,5) 抢占优先级调度，共发生几次抢占？",
        right: "2",
        wrong: "1",
        anchor: "if (last != -1 && last != best && rem[last] > 0) preempts++;",
        why: "t=1 时 P2(3) 抢占未完工的 P1(1)；t=2 时 P3(5) 再次抢占未完工的 P2(3)；只有被切换者仍未完工才计为抢占。",
        task: "把三进程优先级全改为相同值（3 0 3 2 1 2 2 2 1 2），确认相等优先级绝不抢占。",
        word: "while",
        code: String.raw`#include <stdio.h>

int main(void) {
    int n, arr[16], rem[16], prio[16], done[16] = {0};
    if (scanf("%d", &n) != 1 || n < 1 || n > 16) return 1;
    for (int i = 0; i < n; i++) {
        if (scanf("%d%d%d", &arr[i], &rem[i], &prio[i]) != 3 || rem[i] < 1) return 1;
    }
    int t = 0, left = n, last = -1, preempts = 0;
    while (left > 0) {
        int best = -1;
        for (int i = 0; i < n; i++) {
            if (arr[i] <= t && rem[i] > 0) {
                if (best < 0 || prio[i] > prio[best]) best = i;
            }
        }
        if (best >= 0) {
            if (last != -1 && last != best && rem[last] > 0) preempts++;
            last = best;
            rem[best]--;
            t++;
            if (rem[best] == 0) { done[best] = t; left--; }
        } else {
            last = -1;
            t++;
        }
    }
    for (int i = 0; i < n; i++) printf("%d ", done[i]);
    printf("%d", preempts);
    return 0;
}
`,
        cases: [
          ["3 0 5 1 1 3 3 2 1 5", "9 5 3 2"],
          ["3 0 3 2 1 2 2 2 1 2", "3 5 6 0"],
          ["2 0 4 5 1 2 1", "4 6 0"],
        ],
      },
      {
        title: "动态优先级老化（Aging）防饥饿模拟器",
        question: "每等待 2ms 优先级 +1，低优 P2(0,2,1) 在连续中优进程下何时完工？",
        right: "6",
        wrong: "11",
        anchor: "if (waitTicks[i] % ageStep == 0) {",
        why: "静态优先级下低优进程易永久饥饿；Aging 每隔 ageStep 毫秒将就绪等待进程的有效优先级加 1，确保有限时间内必得 CPU。",
        task: "把 ageStep 从 2 改成 10（几乎不老化），观察低优进程被拖到最后完工。",
        word: "if",
        code: String.raw`#include <stdio.h>

int main(void) {
    int ageStep, n, arr[16], rem[16], effPrio[16], waitTicks[16] = {0}, done[16] = {0};
    if (scanf("%d%d", &ageStep, &n) != 2 || ageStep < 1 || n < 1 || n > 16) return 1;
    int maxPrio = -1000000;
    for (int i = 0; i < n; i++) {
        if (scanf("%d%d%d", &arr[i], &rem[i], &effPrio[i]) != 3 || rem[i] < 1) return 1;
        if (effPrio[i] > maxPrio) maxPrio = effPrio[i];
    }
    int t = 0, left = n;
    while (left > 0) {
        int best = -1;
        for (int i = 0; i < n; i++) {
            if (arr[i] <= t && rem[i] > 0) {
                if (best < 0 || effPrio[i] > effPrio[best]) best = i;
            }
        }
        if (best >= 0) {
            rem[best]--;
            for (int i = 0; i < n; i++) {
                if (i != best && arr[i] <= t && rem[i] > 0) {
                    waitTicks[i]++;
                    if (waitTicks[i] % ageStep == 0) {
                        effPrio[i]++;
                        if (effPrio[i] > maxPrio) maxPrio = effPrio[i];
                    }
                }
            }
            t++;
            if (rem[best] == 0) { done[best] = t; left--; }
        } else {
            t++;
        }
    }
    for (int i = 0; i < n; i++) printf("%d ", done[i]);
    printf("%d", maxPrio);
    return 0;
}
`,
        cases: [
          ["2 4 0 3 3 0 2 1 3 3 3 6 3 3", "3 6 8 11 4"],
          ["10 4 0 3 3 0 2 1 3 3 3 6 3 3", "3 11 6 9 3"],
          ["1 2 0 4 3 0 2 1", "5 6 5"],
        ],
      },
      {
        title: "经典三任务优先级反转故障模拟（H/M/L）",
        question: "L 持锁需 4ms，H(t=1,需2ms) 等锁，M(t=2,需5ms) 抢占 L，H 被反转拖延几 ms？",
        right: "5",
        wrong: "3",
        anchor: "if (hBlocked && run == 1) invDelay++;",
        why: "高优先级 H 因等待低优先级 L 持有的互斥锁而阻塞，中优先级 M 趁机抢占 L，导致 H 被无关联的 M 整整拖延 5ms！",
        task: "改输入为 2 3 2 2 4（L 在 t=2 释放锁后 M 与 H 才陆续到达），验证反转延迟为 0。",
        word: "int",
        code: String.raw`#include <stdio.h>

int main(void) {
    int critL, arrH, burstH, arrM, burstM;
    if (scanf("%d%d%d%d%d", &critL, &arrH, &burstH, &arrM, &burstM) != 5) return 1;
    int remL = critL, remM = burstM, remH = burstH;
    int doneL = 0, doneM = 0, doneH = 0;
    int lockOwner = (critL > 0) ? 0 : -1;
    int t = 0, invDelay = 0;
    while (remL > 0 || remM > 0 || remH > 0) {
        int hReady = (t >= arrH && remH > 0);
        int hBlocked = 0;
        if (hReady && lockOwner == 0) hBlocked = 1;
        else if (hReady && lockOwner == -1) lockOwner = 2;

        int run = -1;
        if (hReady && !hBlocked) run = 2;
        else if (t >= arrM && remM > 0) run = 1;
        else if (remL > 0) run = 0;

        if (hBlocked && run == 1) invDelay++;
        t++;
        if (run == 2) {
            remH--;
            if (remH == 0) { doneH = t; lockOwner = -1; }
        } else if (run == 1) {
            remM--;
            if (remM == 0) doneM = t;
        } else if (run == 0) {
            remL--;
            if (remL == 0) { doneL = t; lockOwner = -1; }
        }
    }
    printf("%d %d %d %d", doneH, doneM, doneL, invDelay);
    return 0;
}
`,
        cases: [
          ["4 1 2 2 5", "11 7 9 5"],
          ["2 3 2 2 4", "5 8 2 0"],
          ["3 0 2 0 3", "8 3 6 3"],
        ],
      },
      {
        title: "优先级继承协议（PIP）消除反转对比模拟",
        question: "开启 PIP 后，L 临时继承 H 的优先级，上题 H 的完工时刻提前了几 ms？",
        right: "5",
        wrong: "2",
        anchor: "int effL = (pip && hBlocked && lockOwner == 0) ? 3 : 1;",
        why: "优先级继承让持锁阻塞高优任务的 L 临时升至高优先级，阻止中优 M 插队抢占，H 得以最快拿到锁并提前 5ms 完工。",
        task: "输入 4 2 2 1 5（M 在 H 到达前已先抢占 L 1ms），观察 PIP 仍能挽回剩余 4ms。",
        word: "struct",
        code: String.raw`#include <stdio.h>

struct Case { int critL, arrH, burstH, arrM, burstM; };

static int simPIP(struct Case c, int pip) {
    int remL = c.critL, remM = c.burstM, remH = c.burstH;
    int lockOwner = (c.critL > 0) ? 0 : -1;
    int t = 0, doneH = 0;
    while (remL > 0 || remM > 0 || remH > 0) {
        int hReady = (t >= c.arrH && remH > 0);
        int hBlocked = 0;
        if (hReady && lockOwner == 0) hBlocked = 1;
        else if (hReady && lockOwner == -1) lockOwner = 2;

        int effL = (pip && hBlocked && lockOwner == 0) ? 3 : 1;
        int mReady = (t >= c.arrM && remM > 0);
        int run = -1, bestP = -1;
        if (hReady && !hBlocked) { run = 2; bestP = 3; }
        if (remL > 0 && effL > bestP) { run = 0; bestP = effL; }
        if (mReady && 2 > bestP) { run = 1; bestP = 2; }

        t++;
        if (run == 2) {
            remH--;
            if (remH == 0) { doneH = t; lockOwner = -1; }
        } else if (run == 1) {
            remM--;
        } else if (run == 0) {
            remL--;
            if (remL == 0) lockOwner = -1;
        }
    }
    return doneH;
}

int main(void) {
    struct Case c;
    if (scanf("%d%d%d%d%d", &c.critL, &c.arrH, &c.burstH, &c.arrM, &c.burstM) != 5) return 1;
    int noPip = simPIP(c, 0);
    int withPip = simPIP(c, 1);
    printf("%d %d %d", noPip, withPip, noPip - withPip);
    return 0;
}
`,
        cases: [
          ["4 1 2 2 5", "11 6 5"],
          ["4 2 2 1 5", "11 7 4"],
          ["2 5 2 1 3", "7 7 0"],
        ],
      },
    ],
  },

  // =========================================================================
  // os-u06: 生产者-消费者有界缓冲区状态追踪与死锁条件检测
  // =========================================================================
  {
    id: "os-u06",
    subject: "OS",
    folder: OS_STAGE,
    language: "c",
    knowledgeId: "os.sync.producer_consumer",
    items: [
      {
        title: "有界缓冲区 empty/full 信号量状态与唤醒追踪",
        question: "容量 2 的缓冲区依次来 3 个生产者、1 个消费者，最终 empty 和 full 是？",
        right: "0 2",
        wrong: "-1 1",
        anchor: "if (empty <= 0) { wake++; prod++; full++; }",
        why: "第 3 个生产者阻塞使 empty=-1、full=2；随后消费者取走 1 件并 V(empty) 唤醒被阻塞的生产者补入 1 件，最终 empty=0, full=2！",
        task: "改输入为 2 3 2 2 1（先来 2 个消费者阻塞，再来 1 个生产者唤醒），追踪负值 full。",
        word: "if",
        code: String.raw`#include <stdio.h>

int main(void) {
    int cap, ops;
    if (scanf("%d%d", &cap, &ops) != 2 || cap < 1 || ops < 1) return 1;
    int empty = cap, full = 0, prod = 0, cons = 0, wake = 0;
    for (int i = 0; i < ops; i++) {
        int op;
        if (scanf("%d", &op) != 1) return 1;
        if (op == 1) {
            empty--;
            if (empty >= 0) {
                prod++;
                full++;
                if (full <= 0) { wake++; cons++; empty++; }
            }
        } else if (op == 2) {
            full--;
            if (full >= 0) {
                cons++;
                empty++;
                if (empty <= 0) { wake++; prod++; full++; }
            }
        }
    }
    printf("%d %d %d %d %d", empty, full, prod, cons, wake);
    return 0;
}
`,
        cases: [
          ["2 4 1 1 1 2", "0 2 3 1 1"],
          ["2 3 2 2 1", "2 -1 1 1 1"],
          ["3 4 1 2 1 2", "3 0 2 2 0"],
        ],
      },
      {
        title: "环形缓冲区 in/out 指针与满空溢流计数",
        question: "数组长 4 且牺牲 1 格判满，连续写 4 次再读 1 次，会发生几次溢出？",
        right: "1",
        wrong: "0",
        anchor: "if ((in + 1) % m == out) { overflow++; }",
        why: "牺牲一格法的有效容量是 M-1，判满条件为 (in+1)%M == out，判空为 in == out；连写 4 次第 4 次必溢出。",
        task: "输入 3 3 2 1 2，验证空缓冲读触发 underflow 且 out 指针原地不动。",
        word: "for",
        code: String.raw`#include <stdio.h>

int main(void) {
    int m, ops;
    if (scanf("%d%d", &m, &ops) != 2 || m < 2 || ops < 1) return 1;
    int in = 0, out = 0, overflow = 0, underflow = 0;
    for (int i = 0; i < ops; i++) {
        int op;
        if (scanf("%d", &op) != 1) return 1;
        if (op == 1) {
            if ((in + 1) % m == out) { overflow++; }
            else in = (in + 1) % m;
        } else if (op == 2) {
            if (in == out) { underflow++; }
            else out = (out + 1) % m;
        }
    }
    int cnt = (in - out + m) % m;
    printf("%d %d %d %d %d", in, out, cnt, overflow, underflow);
    return 0;
}
`,
        cases: [
          ["4 5 1 1 1 1 2", "3 1 2 1 0"],
          ["3 3 2 1 2", "1 1 0 0 1"],
          ["4 6 1 1 2 1 1 1", "0 1 3 1 0"],
        ],
      },
      {
        title: "颠倒 P(mutex) 与 P(empty)/P(full) 死锁状态机",
        question: "满缓冲(N=2,已有2件)且先 P(mutex) 后 P(empty)，生产者先进会死锁吗？",
        right: "1",
        wrong: "0",
        anchor: "if (pBlocked && cBlocked) { deadlock = 1; break; }",
        why: "生产者先拿到 mutex 后阻塞在 P(empty)，消费者必须先拿 mutex 才能取走元素释放 empty，双方形成循环等待而死锁！",
        task: "把 buggy 参数从 1 改为 0（正确顺序：先同步后互斥），验证同样满缓冲下零死锁。",
        word: "while",
        code: String.raw`#include <stdio.h>

int main(void) {
    int cap, initItems, buggy, first;
    if (scanf("%d%d%d%d", &cap, &initItems, &buggy, &first) != 4) return 1;
    int empty = cap - initItems, full = initItems, mutex = 1;
    int pStep = 0, cStep = 0, turn = first, deadlock = 0;
    while (pStep < 5 || cStep < 5) {
        int pBlocked = 0, cBlocked = 0;
        for (int tries = 0; tries < 2; tries++) {
            if (turn == 0 && pStep < 5) {
                int act = buggy ? (pStep == 0 ? 0 : pStep == 1 ? 1 : pStep) : (pStep == 0 ? 1 : pStep == 1 ? 0 : pStep);
                if (act == 0) { if (mutex > 0) { mutex--; pStep++; } else { pBlocked = 1; turn = 1; } }
                else if (act == 1) { if (empty > 0) { empty--; pStep++; } else { pBlocked = 1; turn = 1; } }
                else if (act == 2) { pStep++; }
                else if (act == 3) { mutex++; pStep++; }
                else { full++; pStep++; turn = 1; }
            } else if (turn == 1 && cStep < 5) {
                int act = buggy ? (cStep == 0 ? 0 : cStep == 1 ? 1 : cStep) : (cStep == 0 ? 1 : cStep == 1 ? 0 : cStep);
                if (act == 0) { if (mutex > 0) { mutex--; cStep++; } else { cBlocked = 1; turn = 0; } }
                else if (act == 1) { if (full > 0) { full--; cStep++; } else { cBlocked = 1; turn = 0; } }
                else if (act == 2) { cStep++; }
                else if (act == 3) { mutex++; cStep++; }
                else { empty++; cStep++; turn = 0; }
            } else {
                turn ^= 1;
            }
        }
        if (pBlocked && cBlocked) { deadlock = 1; break; }
    }
    printf("%d %d %d", deadlock, pStep == 5, cStep == 5);
    return 0;
}
`,
        cases: [
          ["2 2 1 0", "1 0 0"],
          ["2 2 0 0", "0 1 1"],
          ["2 1 1 0", "0 1 1"],
        ],
      },
      {
        title: "多生产者多消费者供需失衡与阻塞停滞检测",
        question: "缓冲容量 2，2 生产者各产 3 件、1 消费者只消 1 件，停滞时有几个生产者卡住？",
        right: "2",
        wrong: "1",
        anchor: "if (!progress) break;",
        why: "总需求 1 件加缓冲容量 2 件最多容纳 3 次生产；2 个生产者共需产 6 件，轮流生产 3 件后缓冲已满且消费者已完工，2 个生产者均停滞。",
        task: "改输入为供需平衡的 2 2 3 3 2（共 6 产 6 消），确认两方停滞数均为 0。",
        word: "while",
        code: String.raw`#include <stdio.h>

int main(void) {
    int cap, np, kp, nc, kc;
    if (scanf("%d%d%d%d%d", &cap, &np, &kp, &nc, &kc) != 5 || cap < 1) return 1;
    int pRem[16], cRem[16];
    for (int i = 0; i < np; i++) pRem[i] = kp;
    for (int i = 0; i < nc; i++) cRem[i] = kc;
    int buf = 0, produced = 0, consumed = 0;
    while (1) {
        int progress = 0;
        for (int i = 0; i < np; i++) {
            if (pRem[i] > 0 && buf < cap) { pRem[i]--; buf++; produced++; progress = 1; }
        }
        for (int i = 0; i < nc; i++) {
            if (cRem[i] > 0 && buf > 0) { cRem[i]--; buf--; consumed++; progress = 1; }
        }
        if (!progress) break;
    }
    int stuckP = 0, stuckC = 0;
    for (int i = 0; i < np; i++) if (pRem[i] > 0) stuckP++;
    for (int i = 0; i < nc; i++) if (cRem[i] > 0) stuckC++;
    printf("%d %d %d %d %d", produced, consumed, buf, stuckP, stuckC);
    return 0;
}
`,
        cases: [
          ["2 2 3 1 1", "3 1 2 2 0"],
          ["2 2 3 3 2", "6 6 0 0 0"],
          ["1 1 1 2 2", "1 1 0 0 2"],
        ],
      },
      {
        title: "水果盘问题：单槽多类同步信号量级联唤醒",
        question: "盘容 1，依次：爸放苹果、妈放橘子、儿吃橘子、女吃苹果，最后盘子空吗？",
        right: "1",
        wrong: "0",
        anchor: "if (apple <= 0) { eatenA++; releasePlate(); }",
        why: "女吃苹果触发 V(plate) 唤醒等盘的妈，妈放橘子又触发 V(orange) 唤醒等橘子的儿，儿吃完再 V(plate) 使 plate=1 变空！",
        task: "改输入为 1 3 1 4 4（放苹果后两个儿子都等橘子），观察 orange 降为 -2。",
        word: "else",
        code: String.raw`#include <stdio.h>

static int plate, apple, orange, eatenA, eatenO;
static int waitQ[64], qHead, qTail;

static void releasePlate(void);

static void putFruit(int kind) {
    if (kind == 1) {
        apple++;
        if (apple <= 0) { eatenA++; releasePlate(); }
    } else {
        orange++;
        if (orange <= 0) { eatenO++; releasePlate(); }
    }
}

static void releasePlate(void) {
    plate++;
    if (plate <= 0 && qHead < qTail) {
        int kind = waitQ[qHead++];
        putFruit(kind);
    }
}

int main(void) {
    int cap, ops;
    if (scanf("%d%d", &cap, &ops) != 2 || cap < 1 || ops < 1) return 1;
    plate = cap; apple = 0; orange = 0; eatenA = 0; eatenO = 0;
    qHead = 0; qTail = 0;
    for (int i = 0; i < ops; i++) {
        int op;
        if (scanf("%d", &op) != 1) return 1;
        if (op == 1 || op == 2) {
            plate--;
            if (plate < 0) waitQ[qTail++] = op;
            else putFruit(op);
        } else if (op == 3) {
            apple--;
            if (apple >= 0) { eatenA++; releasePlate(); }
        } else if (op == 4) {
            orange--;
            if (orange >= 0) { eatenO++; releasePlate(); }
        }
    }
    printf("%d %d %d %d %d", plate, apple, orange, eatenA, eatenO);
    return 0;
}
`,
        cases: [
          ["1 4 1 2 4 3", "1 0 0 1 1"],
          ["1 3 1 4 4", "0 1 -2 0 0"],
          ["2 4 1 2 3 4", "2 0 0 1 1"],
        ],
      },
    ],
  },

  // =========================================================================
  // os-u07: 读者-写者（读者优先 vs 读写公平）并发状态机模拟
  // =========================================================================
  {
    id: "os-u07",
    subject: "OS",
    folder: OS_STAGE,
    language: "c",
    knowledgeId: "os.sync.reader_writer",
    items: [
      {
        title: "读者优先 count 计数与 rw 互斥锁加解锁统计",
        question: "3 名读者先后进入再全部离开，一共对共享互斥锁 rw 加锁几次？",
        right: "1",
        wrong: "3",
        anchor: "if (count == 0) rwLocks++;",
        why: "仅首位读者（count==0）执行 P(rw) 锁住写者，后续读者只需保护 count++ 即可并发读；仅最后一位读者离开时执行 V(rw)。",
        task: "输入分两批进出的 6 1 1 2 2 1 2，观察 rw 加锁次数变为 2。",
        word: "if",
        code: String.raw`#include <stdio.h>

int main(void) {
    int ops;
    if (scanf("%d", &ops) != 1 || ops < 1) return 1;
    int count = 0, maxR = 0, rwLocks = 0, rwUnlocks = 0;
    for (int i = 0; i < ops; i++) {
        int ev;
        if (scanf("%d", &ev) != 1) return 1;
        if (ev == 1) {
            if (count == 0) rwLocks++;
            count++;
            if (count > maxR) maxR = count;
        } else if (ev == 2 && count > 0) {
            count--;
            if (count == 0) rwUnlocks++;
        }
    }
    printf("%d %d %d %d", maxR, rwLocks, rwUnlocks, count);
    return 0;
}
`,
        cases: [
          ["6 1 1 1 2 2 2", "3 1 1 0"],
          ["6 1 1 2 2 1 2", "2 2 2 0"],
          ["3 1 1 2", "2 1 0 1"],
        ],
      },
      {
        title: "读者优先并发状态机与写者被插队计数",
        question: "R1(0,3)、W1(1,2)、R2(2,3)、R3(4,2) 读者优先下，W1 被后到读者插队几次？",
        right: "2",
        wrong: "0",
        anchor: "if (hasEarlierW) overtakes++;",
        why: "R1 在读时 W1 于 t=1 阻塞，但 t=2 到的 R2 与 t=4 到的 R3 均直接进场并发读，两次插队把 W1 推迟到 t=6 才开始写。",
        task: "输入无插队的 2 1 0 3 0 1 2（写者先占锁），验证读者必须等写者完工才能读。",
        word: "while",
        code: String.raw`#include <stdio.h>

int main(void) {
    int n, type[16], arr[16], rem[16], st[16] = {0}, done[16] = {0};
    if (scanf("%d", &n) != 1 || n < 1 || n > 16) return 1;
    for (int i = 0; i < n; i++) {
        if (scanf("%d%d%d", &type[i], &arr[i], &rem[i]) != 3 || rem[i] < 1) return 1;
    }
    int t = 0, finished = 0, activeR = 0, activeW = 0, overtakes = 0;
    while (finished < n) {
        for (int i = 0; i < n; i++) {
            if (st[i] == 2 && rem[i] == 0) {
                st[i] = 3; done[i] = t; finished++;
                if (type[i] == 0) activeR--; else activeW--;
            }
        }
        if (finished == n) break;
        for (int i = 0; i < n; i++) {
            if (st[i] == 0 && arr[i] <= t) st[i] = 1;
        }
        if (activeW == 0) {
            for (int i = 0; i < n; i++) {
                if (st[i] == 1 && type[i] == 0) {
                    int hasEarlierW = 0;
                    for (int j = 0; j < n; j++) {
                        if (st[j] == 1 && type[j] == 1 && arr[j] < arr[i]) hasEarlierW = 1;
                    }
                    if (hasEarlierW) overtakes++;
                    st[i] = 2; activeR++;
                }
            }
            if (activeR == 0) {
                int bw = -1;
                for (int i = 0; i < n; i++) {
                    if (st[i] == 1 && type[i] == 1 && (bw < 0 || arr[i] < arr[bw])) bw = i;
                }
                if (bw >= 0) { st[bw] = 2; activeW++; }
            }
        }
        for (int i = 0; i < n; i++) if (st[i] == 2) rem[i]--;
        t++;
    }
    for (int i = 0; i < n; i++) printf("%d ", done[i]);
    printf("%d", overtakes);
    return 0;
}
`,
        cases: [
          ["4 0 0 3 1 1 2 0 2 3 0 4 2", "3 8 5 6 2"],
          ["2 1 0 3 0 1 2", "3 5 0"],
          ["3 0 0 2 0 0 3 1 0 2", "2 3 5 0"],
        ],
      },
      {
        title: "读写公平（FIFO 队列锁 w）状态机模拟器",
        question: "同样 R1(0,3)、W1(1,2)、R2(2,3)、R3(4,2) 改用读写公平，W1 何时完工？",
        right: "5",
        wrong: "8",
        anchor: "if (req[u].type == 0 && activeW == 0) {",
        why: "引入队列互斥锁 w 后，W1 排队在 R2/R3 之前并拦住后续读者，R1 一结束（t=3）W1 立刻开写并于 t=5 完工，彻底根治写者饥饿。",
        task: "输入连续两个写者 3 1 0 2 1 1 2 0 1 2，追踪写者逐个互斥执行后再放行读者。",
        word: "struct",
        code: String.raw`#include <stdio.h>

struct Req { int type, arr, rem, st, done; };

int main(void) {
    int n;
    struct Req req[16];
    if (scanf("%d", &n) != 1 || n < 1 || n > 16) return 1;
    for (int i = 0; i < n; i++) {
        if (scanf("%d%d%d", &req[i].type, &req[i].arr, &req[i].rem) != 3) return 1;
        req[i].st = 0; req[i].done = 0;
    }
    int q[64], head = 0, tail = 0;
    int t = 0, finished = 0, activeR = 0, activeW = 0, maxWW = 0;
    while (finished < n) {
        for (int i = 0; i < n; i++) {
            if (req[i].st == 2 && req[i].rem == 0) {
                req[i].st = 3; req[i].done = t; finished++;
                if (req[i].type == 0) activeR--; else activeW--;
            }
        }
        if (finished == n) break;
        for (int i = 0; i < n; i++) {
            if (req[i].st == 0 && req[i].arr <= t) {
                req[i].st = 1; q[tail++] = i;
            }
        }
        while (head < tail) {
            int u = q[head];
            if (req[u].type == 0 && activeW == 0) {
                head++; req[u].st = 2; activeR++;
            } else if (req[u].type == 1 && activeW == 0 && activeR == 0) {
                head++; req[u].st = 2; activeW++;
                int w = t - req[u].arr;
                if (w > maxWW) maxWW = w;
                break;
            } else {
                break;
            }
        }
        for (int i = 0; i < n; i++) if (req[i].st == 2) req[i].rem--;
        t++;
    }
    for (int i = 0; i < n; i++) printf("%d ", req[i].done);
    printf("%d", maxWW);
    return 0;
}
`,
        cases: [
          ["4 0 0 3 1 1 2 0 2 3 0 4 2", "3 5 8 7 2"],
          ["3 1 0 2 1 1 2 0 1 2", "2 4 6 1"],
          ["3 0 0 2 0 1 2 0 1 3", "2 3 4 0"],
        ],
      },
      {
        title: "写者优先状态机：写者插队与被阻读者统计",
        question: "W1(0,2) 正在写，t=1 时 R1 与 W2 同到，写者优先会让几名读者被迫等待？",
        right: "1",
        wrong: "0",
        anchor: "if (activeW == 0 && waitingW == 0) {",
        why: "写者优先下只要存在正在写或等待写的写者（waitingW > 0），所有读者都禁止进入，W2 紧接 W1 写完后才轮到 R1。",
        task: "输入无写者的纯读场景 3 0 0 3 0 1 2 0 2 1，验证被阻读者数为 0。",
        word: "for",
        code: String.raw`#include <stdio.h>

int main(void) {
    int n, type[16], arr[16], rem[16], st[16] = {0}, done[16] = {0}, wasBlk[16] = {0};
    if (scanf("%d", &n) != 1 || n < 1 || n > 16) return 1;
    for (int i = 0; i < n; i++) {
        if (scanf("%d%d%d", &type[i], &arr[i], &rem[i]) != 3 || rem[i] < 1) return 1;
    }
    int t = 0, finished = 0, activeR = 0, activeW = 0;
    while (finished < n) {
        for (int i = 0; i < n; i++) {
            if (st[i] == 2 && rem[i] == 0) {
                st[i] = 3; done[i] = t; finished++;
                if (type[i] == 0) activeR--; else activeW--;
            }
        }
        if (finished == n) break;
        for (int i = 0; i < n; i++) if (st[i] == 0 && arr[i] <= t) st[i] = 1;
        int waitingW = 0, bestW = -1;
        for (int i = 0; i < n; i++) {
            if (st[i] == 1 && type[i] == 1) {
                waitingW++;
                if (bestW < 0 || arr[i] < arr[bestW]) bestW = i;
            }
        }
        if (activeW == 0 && activeR == 0 && bestW >= 0) {
            st[bestW] = 2; activeW++; waitingW--;
        } else if (activeW == 0 && waitingW == 0) {
            for (int i = 0; i < n; i++) {
                if (st[i] == 1 && type[i] == 0) { st[i] = 2; activeR++; }
            }
        }
        for (int i = 0; i < n; i++) {
            if (st[i] == 1 && type[i] == 0) wasBlk[i] = 1;
            if (st[i] == 2) rem[i]--;
        }
        t++;
    }
    int blkCnt = 0;
    for (int i = 0; i < n; i++) {
        printf("%d ", done[i]);
        blkCnt += wasBlk[i];
    }
    printf("%d", blkCnt);
    return 0;
}
`,
        cases: [
          ["3 1 0 2 0 1 2 1 1 2", "2 6 4 1"],
          ["3 0 0 3 0 1 2 0 2 1", "3 3 3 0"],
          ["4 0 0 3 1 1 2 0 2 2 1 2 2", "3 5 9 7 1"],
        ],
      },
      {
        title: "读者优先 vs 读写公平等待时间权衡对比",
        question: "从读者优先切到读写公平后，写者总等待减少，读者总等待会怎样？",
        right: "增加",
        wrong: "不变",
        anchor: "return sumW;",
        why: "读写公平用“排在写者之后的读者多等一会”换取“写者绝不饥饿”：在默认样例中写者等待从 5 降为 2，读者等待从 0 升为 4。",
        task: "输入仅含 1 读 1 写的 2 0 0 3 1 2 2，确认简单场景下两策略等待完全一致。",
        word: "return",
        code: String.raw`#include <stdio.h>

static int runPolicy(int n, const int *tp, const int *ar, const int *du, int fair, int targetType) {
    int rem[16], st[16] = {0}, q[64], head = 0, tail = 0;
    for (int i = 0; i < n; i++) rem[i] = du[i];
    int t = 0, fin = 0, actR = 0, actW = 0, sumW = 0;
    while (fin < n) {
        for (int i = 0; i < n; i++) {
            if (st[i] == 2 && rem[i] == 0) {
                st[i] = 3; fin++;
                if (tp[i] == 0) actR--; else actW--;
            }
        }
        if (fin == n) break;
        for (int i = 0; i < n; i++) {
            if (st[i] == 0 && ar[i] <= t) { st[i] = 1; q[tail++] = i; }
        }
        if (fair) {
            while (head < tail) {
                int u = q[head];
                if (tp[u] == 0 && actW == 0) {
                    head++; st[u] = 2; actR++;
                    if (tp[u] == targetType) sumW += t - ar[u];
                } else if (tp[u] == 1 && actW == 0 && actR == 0) {
                    head++; st[u] = 2; actW++;
                    if (tp[u] == targetType) sumW += t - ar[u];
                    break;
                } else break;
            }
        } else if (actW == 0) {
            for (int i = 0; i < n; i++) {
                if (st[i] == 1 && tp[i] == 0) {
                    st[i] = 2; actR++;
                    if (tp[i] == targetType) sumW += t - ar[i];
                }
            }
            if (actR == 0) {
                int bw = -1;
                for (int i = 0; i < n; i++) {
                    if (st[i] == 1 && tp[i] == 1 && (bw < 0 || ar[i] < ar[bw])) bw = i;
                }
                if (bw >= 0) {
                    st[bw] = 2; actW++;
                    if (tp[bw] == targetType) sumW += t - ar[bw];
                }
            }
        }
        for (int i = 0; i < n; i++) if (st[i] == 2) rem[i]--;
        t++;
    }
    return sumW;
}

int main(void) {
    int n, tp[16], ar[16], du[16];
    if (scanf("%d", &n) != 1 || n < 1 || n > 16) return 1;
    for (int i = 0; i < n; i++) {
        if (scanf("%d%d%d", &tp[i], &ar[i], &du[i]) != 3 || du[i] < 1) return 1;
    }
    int rfW = runPolicy(n, tp, ar, du, 0, 1);
    int fairW = runPolicy(n, tp, ar, du, 1, 1);
    int rfR = runPolicy(n, tp, ar, du, 0, 0);
    int fairR = runPolicy(n, tp, ar, du, 1, 0);
    printf("%d %d %d %d", rfW, fairW, rfR, fairR);
    return 0;
}
`,
        cases: [
          ["4 0 0 3 1 1 2 0 2 3 0 4 2", "5 2 0 4"],
          ["2 0 0 3 1 2 2", "1 1 0 0"],
          ["4 1 0 2 0 1 2 1 1 2 0 2 2", "3 3 1 5"],
        ],
      },
    ],
  },

  // =========================================================================
  // os-u08: 银行家算法 Need 矩阵计算与安全序列校验器
  // =========================================================================
  {
    id: "os-u08",
    subject: "OS",
    folder: OS_STAGE,
    language: "c",
    knowledgeId: "os.deadlock.banker",
    items: [
      {
        title: "银行家 Need 矩阵与 Available 合法性核算",
        question: "总资源 (10,5,7)，若各进程已分配之和为 (7,2,5)，Available 是多少？",
        right: "3 3 2",
        wrong: "7 2 5",
        anchor: "int need = maxM[i][j] - alloc[i][j];",
        why: "Need = Max - Allocation 且每格必须非负；Available = Total - sum(Allocation) 也必须非负，这是运行安全检查的前提。",
        task: "改输入使某进程已分配超过其 Max（第 2 样例），观察合法标志 valid 变为 0。",
        word: "for",
        code: String.raw`#include <stdio.h>

int main(void) {
    int n, m, tot[6], maxM[8][6], alloc[8][6];
    if (scanf("%d%d", &n, &m) != 2 || n < 1 || n > 8 || m < 1 || m > 6) return 1;
    for (int j = 0; j < m; j++) if (scanf("%d", &tot[j]) != 1) return 1;
    for (int i = 0; i < n; i++)
        for (int j = 0; j < m; j++) if (scanf("%d", &maxM[i][j]) != 1) return 1;
    for (int i = 0; i < n; i++)
        for (int j = 0; j < m; j++) if (scanf("%d", &alloc[i][j]) != 1) return 1;
    int valid = 1, needSum = 0, avail[6];
    for (int j = 0; j < m; j++) {
        int sumA = 0;
        for (int i = 0; i < n; i++) {
            int need = maxM[i][j] - alloc[i][j];
            if (need < 0) valid = 0;
            needSum += need;
            sumA += alloc[i][j];
        }
        avail[j] = tot[j] - sumA;
        if (avail[j] < 0) valid = 0;
    }
    printf("%d", valid);
    for (int j = 0; j < m; j++) printf(" %d", avail[j]);
    printf(" %d", needSum);
    return 0;
}
`,
        cases: [
          ["3 3 10 5 7 7 5 3 3 2 2 9 2 6 0 1 0 2 0 0 5 1 5", "1 3 3 2 25"],
          ["2 2 5 5 3 2 2 3 4 1 1 2", "0 0 2 2"],
          ["2 2 4 4 2 2 2 2 2 2 2 2", "1 0 0 0"],
        ],
      },
      {
        title: "候选安全序列逐拍校验器",
        question: "若序列第 k 步出现 Need[p] > Work，应判定不安全并在哪步停机？",
        right: "k",
        wrong: "n",
        anchor: "if (need[p][j] > work[j]) { ok = 0; break; }",
        why: "校验候选序列时令 Work=Available，逐步验证 Need[p] <= Work；一旦通过就把 Allocation[p] 回收进 Work，任意一步不满足即非法。",
        task: "把样例 1 的合法序 1 0 2 改成非法序 0 1 2（样例 2），定位首次失败的步号 0。",
        word: "if",
        code: String.raw`#include <stdio.h>

int main(void) {
    int n, m, work[6], alloc[8][6], need[8][6], seq[8];
    if (scanf("%d%d", &n, &m) != 2 || n < 1 || n > 8 || m < 1 || m > 6) return 1;
    for (int j = 0; j < m; j++) if (scanf("%d", &work[j]) != 1) return 1;
    for (int i = 0; i < n; i++)
        for (int j = 0; j < m; j++) if (scanf("%d", &alloc[i][j]) != 1) return 1;
    for (int i = 0; i < n; i++)
        for (int j = 0; j < m; j++) if (scanf("%d", &need[i][j]) != 1) return 1;
    for (int i = 0; i < n; i++) if (scanf("%d", &seq[i]) != 1) return 1;
    int seen[8] = {0}, safe = 1, failStep = -1;
    for (int k = 0; k < n; k++) {
        int p = seq[k];
        if (p < 0 || p >= n || seen[p]) { safe = 0; failStep = k; break; }
        seen[p] = 1;
        int ok = 1;
        for (int j = 0; j < m; j++) {
            if (need[p][j] > work[j]) { ok = 0; break; }
        }
        if (!ok) { safe = 0; failStep = k; break; }
        for (int j = 0; j < m; j++) work[j] += alloc[p][j];
    }
    printf("%d %d", safe, failStep);
    for (int j = 0; j < m; j++) printf(" %d", work[j]);
    return 0;
}
`,
        cases: [
          ["3 2 2 1 1 0 2 1 0 2 3 2 1 1 2 1 1 0 2", "1 -1 5 4"],
          ["3 2 2 1 1 0 2 1 0 2 3 2 1 1 2 1 0 1 2", "0 0 2 1"],
          ["2 1 1 2 1 1 3 0 1", "1 -1 4"],
        ],
      },
      {
        title: "银行家安全性算法：求字典序最小安全序列",
        question: "系统处于安全状态时，是否一定存在至少一条能跑完所有进程的序列？",
        right: "1",
        wrong: "0",
        anchor: "if (!finish[i] && canRun) {",
        why: "每轮从小到大扫描未完成且 Need <= Work 的进程并回收其 Allocation；若最终全员 Finish=true 即安全，否则进入不安全状态。",
        task: "输入样例 2（不安全状态），确认输出 0 及死锁前最多仅能跑完的进程数。",
        word: "while",
        code: String.raw`#include <stdio.h>

int main(void) {
    int n, m, work[6], alloc[8][6], need[8][6];
    if (scanf("%d%d", &n, &m) != 2 || n < 1 || n > 8 || m < 1 || m > 6) return 1;
    for (int j = 0; j < m; j++) if (scanf("%d", &work[j]) != 1) return 1;
    for (int i = 0; i < n; i++)
        for (int j = 0; j < m; j++) if (scanf("%d", &alloc[i][j]) != 1) return 1;
    for (int i = 0; i < n; i++)
        for (int j = 0; j < m; j++) if (scanf("%d", &need[i][j]) != 1) return 1;
    int finish[8] = {0}, seq[8], doneCnt = 0;
    while (doneCnt < n) {
        int picked = -1;
        for (int i = 0; i < n; i++) {
            int canRun = 1;
            for (int j = 0; j < m; j++) {
                if (need[i][j] > work[j]) { canRun = 0; break; }
            }
            if (!finish[i] && canRun) { picked = i; break; }
        }
        if (picked < 0) break;
        finish[picked] = 1;
        seq[doneCnt++] = picked;
        for (int j = 0; j < m; j++) work[j] += alloc[picked][j];
    }
    if (doneCnt == n) {
        printf("1");
        for (int i = 0; i < n; i++) printf(" %d", seq[i]);
    } else {
        printf("0 %d", doneCnt);
    }
    return 0;
}
`,
        cases: [
          ["5 3 3 3 2 0 1 0 2 0 0 3 0 2 2 1 1 0 0 2 7 4 3 1 2 2 6 0 0 0 1 1 4 3 1", "1 1 3 0 2 4"],
          ["3 2 1 1 1 0 1 1 0 1 2 2 2 1 1 2", "0 0"],
          ["3 2 2 1 1 0 0 1 1 1 2 1 2 2 3 3", "0 1"],
        ],
      },
      {
        title: "资源请求试探分配与不安全回滚全流程",
        question: "试探分配通过前两关但安全性检查失败时，银行家算法必须怎么做？",
        right: "回滚恢复",
        wrong: "保留分配",
        anchor: "if (req[j] > need[pid][j]) status = -1;",
        why: "请求须依次通过 Req<=Need（否则越界-1）、Req<=Avail（否则等待0）、试探后安全检查（通过1，不安全则回滚Avail/Alloc/Need并返回2）。",
        task: "对比样例 1（安全批准，Avail 减少）与样例 2（不安全回滚，Avail 复原）。",
        word: "else",
        code: String.raw`#include <stdio.h>

static int isSafe(int n, int m, const int *avail, int alloc[8][6], int need[8][6]) {
    int work[6], fin[8] = {0}, done = 0;
    for (int j = 0; j < m; j++) work[j] = avail[j];
    while (done < n) {
        int found = 0;
        for (int i = 0; i < n; i++) {
            if (fin[i]) continue;
            int ok = 1;
            for (int j = 0; j < m; j++) if (need[i][j] > work[j]) { ok = 0; break; }
            if (ok) {
                fin[i] = 1; done++; found = 1;
                for (int j = 0; j < m; j++) work[j] += alloc[i][j];
            }
        }
        if (!found) return 0;
    }
    return 1;
}

int main(void) {
    int n, m, avail[6], alloc[8][6], need[8][6], pid, req[6];
    if (scanf("%d%d", &n, &m) != 2 || n < 1 || n > 8 || m < 1 || m > 6) return 1;
    for (int j = 0; j < m; j++) if (scanf("%d", &avail[j]) != 1) return 1;
    for (int i = 0; i < n; i++)
        for (int j = 0; j < m; j++) if (scanf("%d", &alloc[i][j]) != 1) return 1;
    for (int i = 0; i < n; i++)
        for (int j = 0; j < m; j++) if (scanf("%d", &need[i][j]) != 1) return 1;
    if (scanf("%d", &pid) != 1 || pid < 0 || pid >= n) return 1;
    for (int j = 0; j < m; j++) if (scanf("%d", &req[j]) != 1) return 1;

    int status = 1;
    for (int j = 0; j < m; j++) {
        if (req[j] > need[pid][j]) status = -1;
    }
    if (status == 1) {
        for (int j = 0; j < m; j++) if (req[j] > avail[j]) status = 0;
    }
    if (status == 1) {
        for (int j = 0; j < m; j++) {
            avail[j] -= req[j];
            alloc[pid][j] += req[j];
            need[pid][j] -= req[j];
        }
        if (!isSafe(n, m, avail, alloc, need)) {
            for (int j = 0; j < m; j++) {
                avail[j] += req[j];
                alloc[pid][j] -= req[j];
                need[pid][j] += req[j];
            }
            status = 2;
        }
    } else {
        // Invalid (-1) or wait (0): no tentative allocation
    }
    printf("%d", status);
    for (int j = 0; j < m; j++) printf(" %d", avail[j]);
    return 0;
}
`,
        cases: [
          ["3 2 3 2 1 0 1 1 0 1 2 2 1 1 2 1 1 1 1", "1 2 1"],
          ["3 2 2 1 1 0 1 1 0 1 3 1 1 1 2 1 0 2 0", "2 2 1"],
          ["3 2 2 1 1 0 1 1 0 1 2 1 1 1 2 1 1 2 0", "-1 2 1"],
        ],
      },
      {
        title: "DFS 回溯枚举全部合法安全序列总数",
        question: "同一安全状态下，合法安全序列是否一定唯一？",
        right: "不一定",
        wrong: "一定唯一",
        anchor: "if (depth == n) { total++; return; }",
        why: "安全序列通常不唯一；用回溯枚举每步所有满足 Need <= Work 的候选进程，可精确统计全部可行安全序列个数。",
        task: "把输入改为样例 2（3 进程任意顺序皆可跑完），验证总序列数恰好等于 3! = 6。",
        word: "void",
        code: String.raw`#include <stdio.h>

static int n, m, total;
static int alloc[8][6], need[8][6], used[8];

static void dfs(int depth, int *work) {
    if (depth == n) { total++; return; }
    for (int i = 0; i < n; i++) {
        if (used[i]) continue;
        int ok = 1;
        for (int j = 0; j < m; j++) if (need[i][j] > work[j]) { ok = 0; break; }
        if (!ok) continue;
        used[i] = 1;
        for (int j = 0; j < m; j++) work[j] += alloc[i][j];
        dfs(depth + 1, work);
        for (int j = 0; j < m; j++) work[j] -= alloc[i][j];
        used[i] = 0;
    }
}

int main(void) {
    int work[6];
    if (scanf("%d%d", &n, &m) != 2 || n < 1 || n > 6 || m < 1 || m > 6) return 1;
    for (int j = 0; j < m; j++) if (scanf("%d", &work[j]) != 1) return 1;
    for (int i = 0; i < n; i++)
        for (int j = 0; j < m; j++) if (scanf("%d", &alloc[i][j]) != 1) return 1;
    for (int i = 0; i < n; i++)
        for (int j = 0; j < m; j++) if (scanf("%d", &need[i][j]) != 1) return 1;
    total = 0;
    dfs(0, work);
    printf("%d", total);
    return 0;
}
`,
        cases: [
          ["3 2 2 1 1 0 2 1 0 2 3 2 1 1 2 1", "3"],
          ["3 1 5 1 1 1 2 2 2", "6"],
          ["2 1 1 1 1 2 2", "0"],
        ],
      },
    ],
  },

  // =========================================================================
  // os-u09: 资源分配图环路检测与死锁化简算法模拟
  // =========================================================================
  {
    id: "os-u09",
    subject: "OS",
    folder: OS_STAGE,
    language: "c",
    knowledgeId: "os.deadlock.rag",
    items: [
      {
        title: "单实例等待图（WFG）三色 DFS 环路检测",
        question: "单实例资源等待图 0→1→2→0 存在环路时，是否一定死锁？",
        right: "1",
        wrong: "0",
        anchor: "if (color[v] == 1) { hasCycle = 1; backEdges++; }",
        why: "每类资源仅有 1 个实例时，有向等待图含环是死锁的充要条件；三色 DFS 遇到仍在递归栈中的灰点（color==1）即发现回边成环。",
        task: "输入菱形无环有向图 4 4 0 1 0 2 1 3 2 3（样例 2），验证多路径汇合不算环路。",
        word: "void",
        code: String.raw`#include <stdio.h>

static int n, adj[16][16], color[16], hasCycle, backEdges;

static void dfs(int u) {
    color[u] = 1;
    for (int v = 0; v < n; v++) {
        if (!adj[u][v]) continue;
        if (color[v] == 1) { hasCycle = 1; backEdges++; }
        else if (color[v] == 0) dfs(v);
    }
    color[u] = 2;
}

int main(void) {
    int e;
    if (scanf("%d%d", &n, &e) != 2 || n < 1 || n > 16 || e < 0) return 1;
    for (int i = 0; i < e; i++) {
        int u, v;
        if (scanf("%d%d", &u, &v) != 2 || u < 0 || u >= n || v < 0 || v >= n) return 1;
        adj[u][v] = 1;
    }
    for (int i = 0; i < n; i++) {
        if (color[i] == 0) dfs(i);
    }
    printf("%d %d", hasCycle, backEdges);
    return 0;
}
`,
        cases: [
          ["3 3 0 1 1 2 2 0", "1 1"],
          ["4 4 0 1 0 2 1 3 2 3", "0 0"],
          ["4 4 0 1 1 0 2 3 3 2", "1 2"],
        ],
      },
      {
        title: "资源分配图（RAG）有环 vs 真正死锁对比",
        question: "多实例资源分配图出现环路时，是否必然发生死锁？",
        right: "0",
        wrong: "1",
        anchor: "int allSingle = 1;",
        why: "单实例 RAG 中有环充要等价于死锁；多实例 RAG 中有环只是必要非充分条件——若环外进程释放同种资源即可打破环路！",
        task: "对比样例 1（多实例有环无死锁 1 0 0）与样例 2（单实例有环必死锁 1 1 1）。",
        word: "for",
        code: String.raw`#include <stdio.h>

static int totalN, g[32][32], col[32], cyc;

static void dfsRag(int u) {
    col[u] = 1;
    for (int v = 0; v < totalN; v++) {
        if (!g[u][v]) continue;
        if (col[v] == 1) cyc = 1;
        else if (col[v] == 0) dfsRag(v);
    }
    col[u] = 2;
}

int main(void) {
    int np, nr, inst[8], ae, re;
    if (scanf("%d%d", &np, &nr) != 2 || np < 1 || np > 12 || nr < 1 || nr > 8) return 1;
    int allSingle = 1;
    for (int r = 0; r < nr; r++) {
        if (scanf("%d", &inst[r]) != 1) return 1;
        if (inst[r] != 1) allSingle = 0;
    }
    int alloc[12][8] = {{0}}, req[12][8] = {{0}}, avail[8];
    for (int r = 0; r < nr; r++) avail[r] = inst[r];
    if (scanf("%d", &ae) != 1) return 1;
    for (int i = 0; i < ae; i++) {
        int r, p;
        if (scanf("%d%d", &r, &p) != 2) return 1;
        g[np + r][p] = 1;
        alloc[p][r]++;
        avail[r]--;
    }
    if (scanf("%d", &re) != 1) return 1;
    for (int i = 0; i < re; i++) {
        int p, r;
        if (scanf("%d%d", &p, &r) != 2) return 1;
        g[p][np + r] = 1;
        req[p][r]++;
    }
    totalN = np + nr;
    for (int i = 0; i < totalN; i++) if (col[i] == 0) dfsRag(i);

    int red[12] = {0}, cnt = 0;
    while (1) {
        int prog = 0;
        for (int p = 0; p < np; p++) {
            if (red[p]) continue;
            int ok = 1;
            for (int r = 0; r < nr; r++) if (req[p][r] > avail[r]) { ok = 0; break; }
            if (ok) {
                red[p] = 1; cnt++; prog = 1;
                for (int r = 0; r < nr; r++) avail[r] += alloc[p][r];
            }
        }
        if (!prog) break;
    }
    int deadlock = (cnt < np);
    printf("%d %d %d", cyc, allSingle, deadlock);
    return 0;
}
`,
        cases: [
          ["4 2 2 2 4 0 0 0 1 1 2 1 3 2 0 1 2 0", "1 0 0"],
          ["2 2 1 1 2 0 0 1 1 2 0 1 1 0", "1 1 1"],
          ["2 2 1 1 1 0 0 1 1 0", "0 1 0"],
        ],
      },
      {
        title: "死锁定理：资源分配图逐步化简算法",
        question: "3 个进程中 P2 无阻塞可先化简释放资源，若仍剩 P0/P1 僵持，是否死锁？",
        right: "1",
        wrong: "0",
        anchor: "if (!reduced[i] && canFinish) {",
        why: "死锁定理指出：S 状态死锁当且仅当资源分配图不可完全化简；逐轮消去请求能被现有空闲满足的进程，留下的即死锁进程集。",
        task: "改输入为可完全化简的样例 2，验证最终所有进程被消去且输出 -1（无死锁进程）。",
        word: "while",
        code: String.raw`#include <stdio.h>

int main(void) {
    int np, nr, avail[6], alloc[12][6], req[12][6];
    if (scanf("%d%d", &np, &nr) != 2 || np < 1 || np > 12 || nr < 1 || nr > 6) return 1;
    for (int j = 0; j < nr; j++) if (scanf("%d", &avail[j]) != 1) return 1;
    for (int i = 0; i < np; i++)
        for (int j = 0; j < nr; j++) if (scanf("%d", &alloc[i][j]) != 1) return 1;
    for (int i = 0; i < np; i++)
        for (int j = 0; j < nr; j++) if (scanf("%d", &req[i][j]) != 1) return 1;

    int reduced[12] = {0}, redCnt = 0;
    while (1) {
        int progress = 0;
        for (int i = 0; i < np; i++) {
            int canFinish = 1;
            for (int j = 0; j < nr; j++) if (req[i][j] > avail[j]) { canFinish = 0; break; }
            if (!reduced[i] && canFinish) {
                reduced[i] = 1;
                redCnt++;
                progress = 1;
                for (int j = 0; j < nr; j++) avail[j] += alloc[i][j];
            }
        }
        if (!progress) break;
    }
    int dlCnt = np - redCnt;
    printf("%d %d %d", dlCnt > 0, redCnt, dlCnt);
    if (dlCnt == 0) printf(" -1");
    else {
        for (int i = 0; i < np; i++) if (!reduced[i]) printf(" %d", i);
    }
    return 0;
}
`,
        cases: [
          ["3 2 0 0 1 0 0 1 0 0 0 2 2 0 0 0", "1 1 2 0 1"],
          ["3 2 0 0 1 0 0 1 1 1 0 1 1 0 0 0", "0 3 0 -1"],
          ["2 2 0 0 1 0 0 1 0 1 1 0", "1 0 2 0 1"],
        ],
      },
      {
        title: "死锁恢复：最小代价终止单个进程解死锁",
        question: "P0(代价10) 与 P1(代价3) 互相死锁，杀任一都能解开时应终止谁？",
        right: "1",
        wrong: "0",
        anchor: "if (canBreak && (bestKill == -1 || cost[k] < minCost)) {",
        why: "死锁恢复常按“最小终止代价”逐个撤销进程并回收其全部资源，直到剩余子图可完全化简；能解开的候选里选代价最小者。",
        task: "输入无需终止的样例 2，确认无死锁时直接输出 0 -1 0。",
        word: "if",
        code: String.raw`#include <stdio.h>

static int fullyReducible(int np, int nr, const int *av, int al[12][6], int rq[12][6], int killed) {
    int work[6], red[12] = {0}, cnt = 0;
    for (int j = 0; j < nr; j++) work[j] = av[j] + (killed >= 0 ? al[killed][j] : 0);
    if (killed >= 0) { red[killed] = 1; cnt = 1; }
    while (cnt < np) {
        int prog = 0;
        for (int i = 0; i < np; i++) {
            if (red[i]) continue;
            int ok = 1;
            for (int j = 0; j < nr; j++) if (rq[i][j] > work[j]) { ok = 0; break; }
            if (ok) {
                red[i] = 1; cnt++; prog = 1;
                for (int j = 0; j < nr; j++) work[j] += al[i][j];
            }
        }
        if (!prog) return 0;
    }
    return 1;
}

int main(void) {
    int np, nr, avail[6], alloc[12][6], req[12][6], cost[12];
    if (scanf("%d%d", &np, &nr) != 2 || np < 1 || np > 12 || nr < 1 || nr > 6) return 1;
    for (int j = 0; j < nr; j++) if (scanf("%d", &avail[j]) != 1) return 1;
    for (int i = 0; i < np; i++)
        for (int j = 0; j < nr; j++) if (scanf("%d", &alloc[i][j]) != 1) return 1;
    for (int i = 0; i < np; i++)
        for (int j = 0; j < nr; j++) if (scanf("%d", &req[i][j]) != 1) return 1;
    for (int i = 0; i < np; i++) if (scanf("%d", &cost[i]) != 1) return 1;

    if (fullyReducible(np, nr, avail, alloc, req, -1)) {
        printf("0 -1 0");
        return 0;
    }
    int bestKill = -1, minCost = 0;
    for (int k = 0; k < np; k++) {
        int canBreak = fullyReducible(np, nr, avail, alloc, req, k);
        if (canBreak && (bestKill == -1 || cost[k] < minCost)) {
            bestKill = k;
            minCost = cost[k];
        }
    }
    printf("1 %d %d", bestKill, minCost);
    return 0;
}
`,
        cases: [
          ["2 2 0 0 1 0 0 1 0 1 1 0 10 3", "1 1 3"],
          ["2 2 1 0 0 1 0 0 1 0 0 1 5 2", "0 -1 0"],
          ["3 2 0 0 1 0 0 1 0 1 0 2 1 0 1 0 4 20 8", "1 0 4"],
        ],
      },
      {
        title: "资源有序分配法（破除循环等待）合规校验",
        question: "进程已持有 3 号资源，此时再去申请 1 号资源是否违反有序分配规则？",
        right: "1",
        wrong: "0",
        anchor: "if (maxHeld >= 0 && rid <= maxHeld) { violations++; }",
        why: "有序资源分配给资源编号，规定每个进程只能申请比当前已持最高编号严格更大的资源，从根源上杜绝循环等待环路。",
        task: "输入先释放 3 号再申请 1 号的样例 2，验证释放后重新按序申请完全合法。",
        word: "int",
        code: String.raw`#include <stdio.h>

int main(void) {
    int ops;
    if (scanf("%d", &ops) != 1 || ops < 1) return 1;
    unsigned held[8] = {0};
    int violations = 0, accepted = 0;
    for (int i = 0; i < ops; i++) {
        int pid, act, rid;
        if (scanf("%d%d%d", &pid, &act, &rid) != 3 || pid < 0 || pid >= 8 || rid < 0 || rid >= 16) return 1;
        if (act == 1) {
            int maxHeld = -1;
            for (int r = 15; r >= 0; r--) {
                if (held[pid] & (1u << r)) { maxHeld = r; break; }
            }
            if (maxHeld >= 0 && rid <= maxHeld) { violations++; }
            else { held[pid] |= (1u << rid); accepted++; }
        } else if (act == 0) {
            held[pid] &= ~(1u << rid);
        }
    }
    printf("%d %d", violations, accepted);
    return 0;
}
`,
        cases: [
          ["4 0 1 1 0 1 3 0 1 2 1 1 2", "1 3"],
          ["4 0 1 3 0 0 3 0 1 1 0 1 2", "0 3"],
          ["3 0 1 2 0 1 2 0 1 5", "1 2"],
        ],
      },
    ],
  },

  // =========================================================================
  // os-u10: 动态分区内存分配（首次/最佳/最坏/临近适应）与外部碎片统计
  // =========================================================================
  {
    id: "os-u10",
    subject: "OS",
    folder: OS_STAGE,
    language: "c",
    knowledgeId: "os.memory.dynamic_partition",
    items: [
      {
        title: "首次适应（First Fit）分配与外部碎片失败统计",
        question: "空闲区 [100,500,200]，依次请求 212、417、112、426，有几次因外部碎片失败？",
        right: "2",
        wrong: "1",
        anchor: "if (hole[i] >= req) { chosen = i; break; }",
        why: "首次适应从低址起选首个够用的空闲区；若某请求失败时各空闲区总和仍 >= req，说明内存总数够但被割裂，即外部碎片失败！",
        task: "改输入为 3 50 50 50 1 120（总空闲 150 却放不下 120），亲眼验证外部碎片计数。",
        word: "for",
        code: String.raw`#include <stdio.h>

int main(void) {
    int m, hole[16], q;
    if (scanf("%d", &m) != 1 || m < 1 || m > 16) return 1;
    for (int i = 0; i < m; i++) if (scanf("%d", &hole[i]) != 1) return 1;
    if (scanf("%d", &q) != 1 || q < 1) return 1;
    int okCnt = 0, extFragFails = 0;
    for (int k = 0; k < q; k++) {
        int req, chosen = -1;
        if (scanf("%d", &req) != 1) return 1;
        for (int i = 0; i < m; i++) {
            if (hole[i] >= req) { chosen = i; break; }
        }
        if (chosen >= 0) {
            hole[chosen] -= req;
            okCnt++;
        } else {
            int sumFree = 0;
            for (int i = 0; i < m; i++) sumFree += hole[i];
            if (sumFree >= req) extFragFails++;
        }
    }
    int totalFree = 0, maxHole = 0;
    for (int i = 0; i < m; i++) {
        totalFree += hole[i];
        if (hole[i] > maxHole) maxHole = hole[i];
    }
    printf("%d %d %d %d", okCnt, extFragFails, totalFree, maxHole);
    return 0;
}
`,
        cases: [
          ["3 100 500 200 4 212 417 112 426", "2 2 476 200"],
          ["3 50 50 50 1 120", "0 1 150 50"],
          ["2 30 40 1 100", "0 0 70 40"],
        ],
      },
      {
        title: "最佳适应（Best Fit）与最坏适应（Worst Fit）对比",
        question: "空闲区 [100,500,200,300,600]，请求 212、417、112、426，哪种全满足？",
        right: "最佳适应",
        wrong: "最坏适应",
        anchor: "if (bf[i] >= req && (bIdx < 0 || bf[i] < bf[bIdx])) bIdx = i;",
        why: "最佳适应挑满足请求的最小空闲区，留住了 600KB 大块给 426KB；最坏适应一上来就把最大块 600KB 切碎，导致 426KB 失败！",
        task: "输入样例 2（3 100 100 100 3 60 60 60），观察完全对称空闲区下两算法表现一致。",
        word: "if",
        code: String.raw`#include <stdio.h>

int main(void) {
    int m, bf[16], wf[16], q;
    if (scanf("%d", &m) != 1 || m < 1 || m > 16) return 1;
    for (int i = 0; i < m; i++) {
        if (scanf("%d", &bf[i]) != 1) return 1;
        wf[i] = bf[i];
    }
    if (scanf("%d", &q) != 1 || q < 1) return 1;
    int bfOk = 0, wfOk = 0;
    for (int k = 0; k < q; k++) {
        int req;
        if (scanf("%d", &req) != 1) return 1;
        int bIdx = -1, wIdx = -1;
        for (int i = 0; i < m; i++) {
            if (bf[i] >= req && (bIdx < 0 || bf[i] < bf[bIdx])) bIdx = i;
            if (wf[i] >= req && (wIdx < 0 || wf[i] > wf[wIdx])) wIdx = i;
        }
        if (bIdx >= 0) { bf[bIdx] -= req; bfOk++; }
        if (wIdx >= 0) { wf[wIdx] -= req; wfOk++; }
    }
    int bfMax = 0, wfMax = 0;
    for (int i = 0; i < m; i++) {
        if (bf[i] > bfMax) bfMax = bf[i];
        if (wf[i] > wfMax) wfMax = wf[i];
    }
    printf("%d %d %d %d", bfOk, bfMax, wfOk, wfMax);
    return 0;
}
`,
        cases: [
          ["5 100 500 200 300 600 4 212 417 112 426", "4 174 3 300"],
          ["3 100 100 100 3 60 60 60", "3 40 3 40"],
          ["3 40 80 120 2 35 100", "2 80 1 85"],
        ],
      },
      {
        title: "临近适应（Next Fit）循环指针与探测次数模拟",
        question: "Next Fit 每次从上次分配后的下一格循环扫描，回绕一周后能减少什么？",
        right: "低址重复探测",
        wrong: "大空闲区切割",
        anchor: "int idx = (ptr + step) % m;",
        why: "临近适应（循环首次适应）从上次结束位置的下一个槽位继续循环查找，避免反复扫描低址小碎片，但更容易消耗高址大块。",
        task: "输入样例 2 触发完整回绕与分配失败，确认失败时指针保持原位不变。",
        word: "while",
        code: String.raw`#include <stdio.h>

int main(void) {
    int m, hole[16], q;
    if (scanf("%d", &m) != 1 || m < 1 || m > 16) return 1;
    for (int i = 0; i < m; i++) if (scanf("%d", &hole[i]) != 1) return 1;
    if (scanf("%d", &q) != 1 || q < 1) return 1;
    int ptr = 0, okCnt = 0, probes = 0, k = 0;
    while (k < q) {
        int req, chosen = -1;
        if (scanf("%d", &req) != 1) return 1;
        for (int step = 0; step < m; step++) {
            int idx = (ptr + step) % m;
            probes++;
            if (hole[idx] >= req) { chosen = idx; break; }
        }
        if (chosen >= 0) {
            hole[chosen] -= req;
            ptr = (chosen + 1) % m;
            okCnt++;
        }
        k++;
    }
    printf("%d %d %d", okCnt, probes, ptr);
    return 0;
}
`,
        cases: [
          ["4 10 30 20 50 3 25 15 10", "3 4 0"],
          ["3 20 10 15 2 30 15", "1 4 1"],
          ["4 50 50 50 50 3 10 10 10", "3 3 3"],
        ],
      },
      {
        title: "空闲分区释放与前后邻接四情形合并模拟器",
        question: "释放块 [20,10) 恰好夹在空闲区 [0,20) 和 [30,15) 中间，合并后剩几块？",
        right: "1",
        wrong: "3",
        anchor: "int adjPrev = (pos > 0 && blk[pos - 1].st + blk[pos - 1].len == rs);",
        why: "回收动态分区有 4 种合并情形：0=不邻接（插新表项）、1=前邻接、2=后邻接、3=前后双邻接（三块合为一整块，表项减 1）。",
        task: "输入样例 2 依次演练前并(1)、后并(2)、独立插入(0)，观察表项数增减规律。",
        word: "struct",
        code: String.raw`#include <stdio.h>

struct FreeBlk { int st, len; };

int main(void) {
    int n, q;
    struct FreeBlk blk[32];
    if (scanf("%d", &n) != 1 || n < 0 || n > 16) return 1;
    for (int i = 0; i < n; i++) {
        if (scanf("%d%d", &blk[i].st, &blk[i].len) != 2) return 1;
    }
    if (scanf("%d", &q) != 1 || q < 1) return 1;
    for (int k = 0; k < q; k++) {
        int rs, rl;
        if (scanf("%d%d", &rs, &rl) != 2 || rl < 1) return 1;
        int pos = 0;
        while (pos < n && blk[pos].st < rs) pos++;
        int adjPrev = (pos > 0 && blk[pos - 1].st + blk[pos - 1].len == rs);
        int adjNext = (pos < n && rs + rl == blk[pos].st);
        int mode = 0;
        if (adjPrev && adjNext) {
            mode = 3;
            blk[pos - 1].len += rl + blk[pos].len;
            for (int i = pos; i + 1 < n; i++) blk[i] = blk[i + 1];
            n--;
        } else if (adjPrev) {
            mode = 1;
            blk[pos - 1].len += rl;
        } else if (adjNext) {
            mode = 2;
            blk[pos].st = rs;
            blk[pos].len += rl;
        } else {
            for (int i = n; i > pos; i--) blk[i] = blk[i - 1];
            blk[pos].st = rs;
            blk[pos].len = rl;
            n++;
        }
        printf("%d ", mode);
    }
    int maxLen = 0;
    for (int i = 0; i < n; i++) if (blk[i].len > maxLen) maxLen = blk[i].len;
    printf("%d %d", n, maxLen);
    return 0;
}
`,
        cases: [
          ["2 0 20 30 15 1 20 10", "3 1 45"],
          ["1 20 10 3 30 5 10 10 60 8", "1 2 0 2 25"],
          ["0 2 10 5 15 5", "0 1 1 10"],
        ],
      },
      {
        title: "外部碎片判定与内存紧凑迁移开销统计",
        question: "低址首段已占用 20KB、后面依次空 10KB、占 30KB、空 20KB，紧凑搬移多少 KB？",
        right: "30",
        wrong: "50",
        anchor: "if (seenFree) moveBytes += sz;",
        why: "紧凑把所有占用分区往低址紧靠拼出整块大空闲区；排在首个空闲区之前的占用分区已在最左无需挪动，只有其后的占用区需要迁移。",
        task: "输入样例 2（无需紧凑已能直接放下）与样例 3（总空闲不足，紧凑也无济于事）。",
        word: "for",
        code: String.raw`#include <stdio.h>

int main(void) {
    int n, req;
    if (scanf("%d", &n) != 1 || n < 1 || n > 32) return 1;
    int totalFree = 0, maxHole = 0, seenFree = 0, moveBytes = 0;
    for (int i = 0; i < n; i++) {
        int occ, sz;
        if (scanf("%d%d", &occ, &sz) != 2 || sz < 1) return 1;
        if (occ == 0) {
            totalFree += sz;
            if (sz > maxHole) maxHole = sz;
            seenFree = 1;
        } else {
            if (seenFree) moveBytes += sz;
        }
    }
    if (scanf("%d", &req) != 1) return 1;
    int needCompact = (maxHole < req && totalFree >= req);
    printf("%d %d %d %d", totalFree, maxHole, needCompact, needCompact ? moveBytes : 0);
    return 0;
}
`,
        cases: [
          ["4 1 20 0 10 1 30 0 20 25", "30 20 1 30"],
          ["4 1 20 0 10 1 30 0 20 15", "30 20 0 0"],
          ["3 0 10 1 40 0 15 30", "25 15 0 0"],
        ],
      },
    ],
  },
];
