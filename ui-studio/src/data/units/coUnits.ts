// Batch 1 & Continuous CO C11 Units (5 exercises per unit, real GCC C11 compiled + GDB traceable)
export interface UnitExerciseSpec {
  title: string;
  question: string;
  right: string;
  wrong: string;
  anchor: string;
  why: string;
  task: string;
  word: string;
  code: string;
  cases: [string, string][];
}

export interface UnitSpec {
  id: string;
  subject: "CO" | "OS" | "DS" | "CN";
  folder:
    | "第五阶 · 组成原理底层实操"
    | "第六阶 · 操作系统内核实操"
    | "第七阶 · 408 数据结构进阶"
    | "第八阶 · 计算机网络协议实操";
  language: "c" | "cpp";
  knowledgeId: string;
  linkedLabId?: string;
  items: [
    UnitExerciseSpec,
    UnitExerciseSpec,
    UnitExerciseSpec,
    UnitExerciseSpec,
    UnitExerciseSpec,
  ];
}

export const CO_STAGE = "第五阶 · 组成原理底层实操" as const;

export const CO_UNITS: UnitSpec[] = [
  {
    id: "co-twos-cache",
    subject: "CO",
    folder: CO_STAGE,
    language: "c",
    knowledgeId: "co.data.twos_comp",
    linkedLabId: "co-lab-twos-cache",
    items: [
      {
        title: "8 位补码真值与溢出判定",
        question: "8 位补码中，75 + 62 是否发生有符号溢出？",
        right: "1",
        wrong: "0",
        anchor: "of = (sa == sb) && (sa != sr)",
        why: "同号相加得到异号即有符号溢出（OF=1）；模 256 截断后高位为 1 表示负数，需减 256 还原真值。",
        task: "改输入为 -70 -65 和 50 -20，观察负溢出与异号相加永不溢出。",
        word: "int",
        code: String.raw`#include <stdio.h>

int main(void) {
    int a, b;
    if (scanf("%d%d", &a, &b) != 2) return 1;
    int raw = (a + b) & 255;
    int res = raw >= 128 ? raw - 256 : raw;
    int sa = (a < 0), sb = (b < 0), sr = (res < 0);
    int of = (sa == sb) && (sa != sr);
    printf("%d %02X %d", res, raw, of);
    return 0;
}
`,
        cases: [
          ["75 62", "-119 89 1"],
          ["-70 -65", "121 79 1"],
          ["50 -20", "30 1E 0"],
        ],
      },
      {
        title: "8 位转 16 位符号扩展与零扩展对比",
        question: "字节 EDH 做 16 位符号扩展后是什么？",
        right: "FFED",
        wrong: "00ED",
        anchor: "unsigned sext = (raw & 128) ? (raw | 0xFF00u) : raw;",
        why: "符号位为 1 时，高 8 位全补 1 才能在补码下保持负数真值不变；无符号零扩展高 8 位补 0。",
        task: "输入 7F 与 80，比较正数边界与 -128 扩展后的十六进制差异。",
        word: "unsigned",
        code: String.raw`#include <stdio.h>

int main(void) {
    unsigned raw;
    if (scanf("%x", &raw) != 1 || raw > 255) return 1;
    unsigned zext = raw;
    unsigned sext = (raw & 128) ? (raw | 0xFF00u) : raw;
    printf("%04X %04X", zext, sext);
    return 0;
}
`,
        cases: [
          ["ED", "00ED FFED"],
          ["7F", "007F 007F"],
          ["80", "0080 FF80"],
        ],
      },
      {
        title: "小端与大端字节编址拆解",
        question: "32 位数 12345678H 按小端存放，偏移 +0 字节是多少？",
        right: "78",
        wrong: "12",
        anchor: "unsigned byte = (v >> shift) & 255u;",
        why: "小端序偏移 +k 对应低第 k 字节（右移 8*k 位）；大端序偏移 +k 对应高第 k 字节（右移 8*(3-k) 位）。",
        task: "把模式参数从 0（小端）改成 1（大端），验证偏移 +0 与 +3 字节互换。",
        word: "if",
        code: String.raw`#include <stdio.h>

int main(void) {
    unsigned v;
    int big, off;
    if (scanf("%x%d%d", &v, &big, &off) != 3 || off < 0 || off > 3) return 1;
    int shift = big ? (3 - off) * 8 : off * 8;
    unsigned byte = (v >> shift) & 255u;
    printf("%02X", byte);
    return 0;
}
`,
        cases: [
          ["12345678 0 0", "78"],
          ["12345678 1 0", "12"],
          ["12345678 0 2", "34"],
        ],
      },
      {
        title: "直接映射 Cache 块号、行号与冲突判断",
        question: "块长 32B、64 行直接映射下，0x40 与 0x840 会冲突吗？",
        right: "1",
        wrong: "0",
        anchor: "int conflict = (line1 == line2) && (tag1 != tag2);",
        why: "先右移 5 位（除 32）得主存块号，对 64 取余得 Cache 行号；行号相同且 Tag 不同就会互相踢出（冲突缺失）。",
        task: "输入 40 44（同块命中）与 40 840（同冲突行），观察结果变化。",
        word: "int",
        code: String.raw`#include <stdio.h>

int main(void) {
    unsigned a, b;
    if (scanf("%x%x", &a, &b) != 2) return 1;
    unsigned line1 = (a >> 5) & 63u, tag1 = a >> 11;
    unsigned line2 = (b >> 5) & 63u, tag2 = b >> 11;
    int conflict = (line1 == line2) && (tag1 != tag2);
    printf("%u %u %d", line1, line2, conflict);
    return 0;
}
`,
        cases: [
          ["40 840", "2 2 1"],
          ["40 44", "2 2 0"],
          ["40 60", "2 3 0"],
        ],
      },
      {
        title: "组相联 Cache 地址划位（Tag/Index/Offset）",
        question: "64 行 4 路组相联（块 32B）共有多少组？",
        right: "16",
        wrong: "64",
        anchor: "unsigned setIdx = (addr / block) % sets;",
        why: "组数 = 总行数 / 路数；块内偏移 = addr % 块长，组号 = (addr / 块长) % 组数，标记 = addr / (块长 × 组数)。",
        task: "输入地址 320、总行 64、路数 4、块长 32，再改成 2 路对比组号和 Tag。",
        word: "printf",
        code: String.raw`#include <stdio.h>

int main(void) {
    unsigned addr, lines, ways, block;
    if (scanf("%u%u%u%u", &addr, &lines, &ways, &block) != 4 || !ways || !block) return 1;
    unsigned sets = lines / ways;
    unsigned off = addr % block;
    unsigned setIdx = (addr / block) % sets;
    unsigned tag = addr / (block * sets);
    printf("%u %u %u", tag, setIdx, off);
    return 0;
}
`,
        cases: [
          ["320 64 4 32", "0 10 0"],
          ["2112 64 4 32", "4 2 0"],
          ["2112 64 2 32", "2 2 0"],
        ],
      },
    ],
  },
];
