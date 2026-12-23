import { choices } from "./examChoices";
import { challenges, type Lab } from "./practical";
import { ALGO_BATCH_1 } from "./algos/algoBatch1";
import { ALGO_BATCH_2 } from "./algos/algoBatch2";
import { ALGO_BATCH_3 } from "./algos/algoBatch3";
import { ALGO_BATCH_4 } from "./algos/algoBatch4";

export const allAlgoChallenges: Lab[] = [
  ...challenges,
  ...ALGO_BATCH_1,
  ...ALGO_BATCH_2,
  ...ALGO_BATCH_3,
  ...ALGO_BATCH_4,
];
export type Part = [number, string];
export interface Item {
  sub: string;
  topic: string;
  stem: string;
  points: number;
  steps: Part[];
  lesson: string;
  options?: string[];
  key?: number;
  why?: string;
  lab?: Lab;
}
export const names: Record<string, string> = {
  DS: "数据结构",
  CO: "计算机组成原理",
  OS: "操作系统",
  CN: "计算机网络",
};
export const targets: Record<string, number> = {
  DS: 38,
  CO: 36,
  OS: 29,
  CN: 22,
};
export const path = [
  "ds-list",
  "ds-reverse",
  "ds-tree",
  "ds-tree",
  "ds-heapsort-c",
  "ds-bfs",
  "x-dag",
  "ds-avl-rotate",
  "ds-quick",
  "ds-merge",
  "ds-merge",
  "x-isa",
  "x-isa",
  "x-isa",
  "x-tlb",
  "x-isa",
  "x-isa",
  "x-tlb",
  "x-tlb",
  "x-isa",
  "x-clock",
  "x-clock",
  "x-clock",
  "x-tlb",
  "c-address",
  "x-count",
  "c-address",
  "x-tlb",
  "x-tlb",
  "x-tlb",
  "x-inode",
  "x-clock",
  "x-tcp",
  "x-tcp",
  "x-tcp",
  "ds-bfs",
  "ds-dijkstra-cpp",
  "ds-dijkstra-cpp",
  "x-tlb",
  "x-tcp",
];
export function coding(lab: Lab): Item {
  return {
    sub: "DS",
    topic: lab.title,
    stem: lab.prompt,
    lab,
    points: 13,
    lesson: lab.id,
    steps: [
      [2, lab.why],
      [2, lab.cost],
      [3, "主体操作与参考算法等价，每次循环都有明确进展。"],
      [3, "正常输出正确，所用结构与题面约束一致。"],
      [3, "覆盖空结果、相等或极端输入，未越界、未丢结点，关键步骤有注释。"],
    ],
  };
}
const shared =
  "机器按字节编址，16 位指令和寄存器，16 个通用寄存器。R 型字段（高到低）为 0、rd、移位量、2，各 4 位，表示左移。I 型为 5、rd、补码 imm8，表示加立即数。M 型为高 4 位 C（取）或 D（存）加低 12 位有符号位移，基址 R14，数据寄存器固定 R0。操作码按十六进制表示。";
const long: Item[] = [
  coding(challenges[0]),
  {
    sub: "DS",
    topic: "限制栈深的出栈计数",
    points: 10,
    lesson: "x-count",
    stem: "按 1 至 n 递增入栈，出栈可交错进行，栈的最大容量是 2。\n（1）n=5 时分别判断 2 3 1 5 4 和 2 4 3 1 5 能否得到，给出依据。（3 分）\n（2）n=4 时列出以 2 开头的全部合法序列。（3 分）\n（3）求一般 n≥1 的序列总数，说明理由。若不限制栈深，n=4 多出几种？（4 分）",
    steps: [
      [
        1,
        "第一串合法。压 1、2 出 2，压 3 出 3，再出 1，压 4、5 后依次出 5、4。",
      ],
      [2, "第二串不合法。出 2 后 1 还在栈底，压入 3 后栈已满，不能先得到 4。"],
      [
        3,
        "四串分别为 2134、2143、2314、2341。出 2 后尚有 1，占一格，不能先出 4。",
      ],
      [
        3,
        "先压入首元素。对其余每个元素，栈中有一个旧元素。可先弹旧再压新，也可先压新再弹新（栈已满）。两种走法都输出一个元素、留下一个元素，且输出不同。共 n−1 次二选一，最后弹出余下元素，得 2^(n−1)。",
      ],
      [1, "不限深度时 C₄=14，限制后为 8，多出 6 种。"],
    ],
  },
  {
    sub: "CO",
    topic: "从算式到机器码",
    points: 10,
    lesson: "x-isa",
    stem:
      shared +
      "\n（1）R14=1200H，x 存在基址处，y 紧随 x，均为 16 位。用四条指令实现 y=8x−9，写十六进制机器码及 y 的字节地址。（5 分）\n（2）若 x=1001H，写出左移后及减 9 后的 16 位结果，并分别判断有符号溢出。（3 分）\n（3）M 型的可达字节位移范围及 I、M 高 4 位能否复用同一码？（2 分）",
    steps: [
      [2, "按字节寻址，y 在 1202H。取数指令 C000H，位移 0。"],
      [
        3,
        "左移 3 位为 0032H，加 −9 的低字节是 F7H，故 50F7H；写回使用 D002H。",
      ],
      [2, "1001H 左移 3 得 8008H。4097×8=32776 超出有符号上界，溢出。"],
      [1, "8008H 表示 −32760，再加 −9 为 −32769，回绕至 7FFFH，再次溢出。"],
      [2, "位移 −2048 至 2047。高 4 位是唯一型号判据，I 和 M 不可重码。"],
    ],
  },
  {
    sub: "CO",
    topic: "共享数据通路的控制选择",
    points: 13,
    lesson: "x-isa",
    stem:
      shared +
      "\n沿用上一题机器。MAR 输入 0=PC、1=ALU；ALU 的 A 端 0=PC、1=寄存器输出；B 端 00=寄存器、01=常数 2、10=扩展器。扩展器输入为 IR 低 12 位，支持 8 位零扩展、8 位符号扩展和 12 位符号扩展。移位器只取 B[7:4]。写回来源 0=存储器、1=ALU，目的 0=R0、1=rd，WE=1 写寄存器。\n（1）取指并更新 PC，列出 MAR、A、B、WE。（4 分）\n（2）取数的有效地址计算阶段，读哪个基址寄存器？列出 MAR、A、B，说明扩展方式。（4 分）\n（3）左移执行时列出 B、写回来源、目的、WE。扩展控制至少几位？左移能复用 12 位符号扩展吗？（5 分）",
    steps: [
      [2, "取指以 PC 作地址，MAR=0、A=0。"],
      [2, "每条占 2 B，故 B=01。更新 PC 不写通用寄存器，WE=0。"],
      [2, "取数读 R14，寄存器送 A，所以 A=1。"],
      [2, "位移为有符号 12 位，B=10，ALU 求和后送 MAR，MAR=1。"],
      [2, "左移时 B=10，写回来源=1、目的=1、WE=1。"],
      [1, "三种扩展至少要 2 位控制。"],
      [2, "能复用。扩展仅改变高位，移位器只看 B[7:4]，该字段不变。"],
    ],
  },
  {
    sub: "OS",
    topic: "被抢占后重置时间片",
    points: 7,
    lesson: "x-clock",
    stem: "单核，时钟在 0、5、10…ms 中断。三进程（到达、优先级、CPU 时间）为 A(0,2,23)、B(3,4,12)、C(6,3,8)。优先级数值大者先，只有时钟边界能抢占，完成立即调度。同级按就绪先后，不抢占同级。每次上机时间片重置为 10 ms，只有用尽片且未完成才降 1 级并排到队尾。开销忽略。\n（1）画出每次派发区间，含同进程再次派发。（4 分）\n（2）三者周转时间、派发次数及从 0 起至结束的时钟中断次数？（3 分）",
    steps: [
      [1, "0–5 A，5–15 B。B 于 3 到达，直到 5 才抢占。"],
      [2, "15 时 B 降到 3，已排队的 C 先跑 15–23，随后 B 在 23–25 完成。"],
      [
        1,
        "A 被抢占未降级，重获整片。25–35 执行 A，再降级后 35–43 仍由 A 执行。",
      ],
      [1, "完成减到达，A、B、C 周转分别为 43、22、17 ms。"],
      [2, "总派发 6 次，时钟 0 至 40 共 9 次；23 时是完成触发，并非时钟边界。"],
    ],
  },
  {
    sub: "OS",
    topic: "硬链接与间接索引",
    points: 8,
    lesson: "x-inode",
    stem: "块长 2 KiB，块号 4 B，inode 长 128 B，编号从 0 起，表从盘块 80 开始。文件 F 的 inode 号为 513，有 4 个直接地址、一个一次间接地址、一个二次间接地址。F 无空洞，大小 1035 KiB，有两个硬链接，未被打开。\n（1）inode 在哪一块？读偏移 1056768 字节时，只有 inode 已缓存，需读哪些块？（3 分）\n（2）文件使用多少数据块和额外索引块？（3 分）\n（3）依次删除两个硬链接，各回收多少个文件相关盘块？不计目录本身。（2 分）",
    steps: [
      [1, "每块 16 个 inode，80+⌊513/16⌋=112。"],
      [
        2,
        "偏移对应逻辑块 516，是二次间接区第一块。依次读二级根索引、下级索引和数据，共 3 块。",
      ],
      [1, "数据块向上取整为 518。"],
      [
        2,
        "直接和一次间接覆盖 516 块，余 2 块共用一个二级叶索引。另有二级根和一次索引，总计 3 个索引块。",
      ],
      [
        2,
        "首次仅删目录项并把链接数改为 1，回收 0 块。末次回收 521 块，释放 inode 位，不回收整张 inode 表所在块。",
      ],
    ],
  },
  {
    sub: "CN",
    topic: "受限窗口下的文件上传",
    points: 9,
    lesson: "x-tcp",
    stem: "客户主动打开 TCP，双方初始序号分别 400、900。握手第三段可携带数据。客户上传 3500 B，MSS=500 B，初始 cwnd=1 MSS，门限 16 MSS，接收窗口恒为 1500 B。每段立即单独确认，每个新确认让 cwnd 增 1 MSS。服务器不发送数据，RTT=8 ms，不计处理与发送耗时，无丢包。客户收到最后数据确认后主动关闭，按四次挥手处理。\n（1）SYN+ACK 的序号和确认号？（2 分）\n（2）客户刚处理 ACK=1901 时，cwnd 与发送窗口上限 min(cwnd,rwnd) 各多大？（2 分）\n（3）列出各轮数据段数，求从首个 SYN 到最后数据确认的时间。（3 分）\n（4）服务器 FIN 的序号及确认号？（2 分）",
    steps: [
      [2, "服务器 SYN+ACK 为 seq=900、ACK=401，客户 SYN 占 1。"],
      [
        2,
        "1901−401=1500，确认 3 段。cwnd=4 MSS=2000 B，发送窗口取小为 1500 B。",
      ],
      [
        2,
        "第 8、16、24、32 ms 分别发 1、2、3、1 段。第 3 轮开始受接收窗口限制。",
      ],
      [1, "建连 1 RTT 加数据 4 RTT，共 40 ms。"],
      [
        2,
        "服务器 SYN 后未发数据，FIN 序号 901。客户 SYN、3500 B 数据和 FIN 都占序号，故确认号 3902。",
      ],
    ],
  },
];
export const paper: Item[] = [
  ...choices.map((q, i) => ({ ...q, steps: [], points: 2, lesson: path[i] })),
  ...long,
];
export const modes = [
  { id: "full", title: "四科模拟卷", minutes: 180, items: paper },
  ...allAlgoChallenges.map((l) => ({
    id: l.id,
    title: l.title,
    minutes: 25,
    items: [coding(l)],
  })),
];
