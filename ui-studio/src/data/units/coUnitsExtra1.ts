// CO C11 Teaching Units Extra 1: co-u02 ~ co-u12 (11 units × 5 exercises = 55 real C11 exercises)
import { CO_STAGE, type UnitSpec } from "./coUnits";

export const CO_UNITS_EXTRA_1: UnitSpec[] = [
  // ==================== co-u02: 原码/反码/补码/移码转换与机器数还原 ====================
  {
    id: "co-u02",
    subject: "CO",
    folder: CO_STAGE,
    language: "c",
    knowledgeId: "co.data.codes",
    linkedLabId: "co-lab-twos-cache",
    items: [
      {
        title: "8 位真值转原码、反码与补码",
        question: "8 位机器数表示 -45 时，原码、反码、补码分别是多少？",
        right: "AD D2 D3",
        wrong: "AD D3 D2",
        anchor: "unsigned ones = x < 0 ? (unsigned)(255 + x) : (unsigned)x;",
        why: "负数原码最高位置 1 其余放绝对值；反码为原码数值位取反（等价 255+x）；补码为反码末位加 1（等价 256+x）。",
        task: "输入 0 和 -127，观察非负数三码相同及 -127 的原码 FF 与反码 80。",
        word: "unsigned",
        code: String.raw`#include <stdio.h>

int main(void) {
    int x;
    if (scanf("%d", &x) != 1 || x < -127 || x > 127) return 1;
    unsigned mag = x < 0 ? (unsigned)(-x) : (unsigned)x;
    unsigned signMag = x < 0 ? (0x80u | mag) : mag;
    unsigned ones = x < 0 ? (unsigned)(255 + x) : (unsigned)x;
    unsigned twos = (unsigned)(x & 255);
    printf("%02X %02X %02X", signMag, ones, twos);
    return 0;
}
`,
        cases: [
          ["-45", "AD D2 D3"],
          ["0", "00 00 00"],
          ["-127", "FF 80 81"],
        ],
      },
      {
        title: "8 位移码编码与偏置 128/127 对比",
        question: "偏置为 128 时，-5 的补码 FB 与移码 7B 是否仅符号位相反？",
        right: "1",
        wrong: "0",
        anchor: "int flipOnly = ((twos ^ excess) == 0x80u);",
        why: "移码定义 [x]移 = x + bias。只有当 bias = 2^(n-1) = 128 时，移码与补码才严格仅符号位相反；IEEE 754 偏置 127 不满足此关系。",
        task: "测试 -128 128（全 0 移码）和 -5 127，验证两种偏置差异。",
        word: "int",
        code: String.raw`#include <stdio.h>

int main(void) {
    int x, bias;
    if (scanf("%d%d", &x, &bias) != 2 || x < -128 || x > 127) return 1;
    unsigned twos = (unsigned)(x & 255);
    unsigned excess = (unsigned)(x + bias) & 255u;
    int flipOnly = ((twos ^ excess) == 0x80u);
    printf("%02X %02X %d", twos, excess, flipOnly);
    return 0;
}
`,
        cases: [
          ["-5 128", "FB 7B 1"],
          ["-128 128", "80 00 1"],
          ["-5 127", "FB 7A 0"],
        ],
      },
      {
        title: "8 位机器数按原/反/补/移码还原真值",
        question: "机器数 80H 按原码、反码、补码、移码(偏置128)解读依次是什么？",
        right: "0 -127 -128 0",
        wrong: "-128 -127 -128 0",
        anchor: "int vTwos = sign ? (int)raw - 256 : (int)raw;",
        why: "80H 在原码中是 -0（数值 0），在反码中是 -127，在补码中是唯一最小负数 -128，在移码中正好对应真值 0。",
        task: "输入 FF 和 C5，手工核对同一字节在四种码制下的不同真值。",
        word: "unsigned",
        code: String.raw`#include <stdio.h>

int main(void) {
    unsigned raw;
    if (scanf("%x", &raw) != 1 || raw > 255u) return 1;
    unsigned sign = (raw >> 7) & 1u;
    unsigned mag = raw & 0x7Fu;
    int vSign = sign ? -(int)mag : (int)mag;
    int vOnes = sign ? -(int)(mag ^ 0x7Fu) : (int)mag;
    int vTwos = sign ? (int)raw - 256 : (int)raw;
    int vExcess = (int)raw - 128;
    printf("%d %d %d %d", vSign, vOnes, vTwos, vExcess);
    return 0;
}
`,
        cases: [
          ["80", "0 -127 -128 0"],
          ["FF", "-127 0 -1 127"],
          ["C5", "-69 -58 -59 69"],
        ],
      },
      {
        title: "补码求负（[-x]补）与 -128 自反溢出",
        question: "8 位补码 80H(-128) 连同符号位按位取反加 1 后是多少？",
        right: "80",
        wrong: "7F",
        anchor: "unsigned neg = ((~raw) + 1u) & 0xFFu;",
        why: "补码求负规则是连同符号位全部取反再末位加 1；但 -128 的相反数 +128 超出 8 位补码上限 +127，故 80H 取负仍得 80H 并触发溢出。",
        task: "输入 D3(-45) 和 00，验证除 80H 外所有补码取负均不溢出。",
        word: "if",
        code: String.raw`#include <stdio.h>

int main(void) {
    unsigned raw;
    if (scanf("%x", &raw) != 1 || raw > 255u) return 1;
    unsigned neg = ((~raw) + 1u) & 0xFFu;
    int origVal = raw >= 128u ? (int)raw - 256 : (int)raw;
    int negVal = neg >= 128u ? (int)neg - 256 : (int)neg;
    int ovf = (raw == 0x80u);
    printf("%02X %d %d %d", neg, origVal, negVal, ovf);
    return 0;
}
`,
        cases: [
          ["80", "80 -128 -128 1"],
          ["D3", "2D -45 45 0"],
          ["00", "00 0 0 0"],
        ],
      },
      {
        title: "变形补码（双符号位 Mod 4）溢出判定",
        question: "双符号位相加结果符号位为 01 时代表什么状态？",
        right: "正溢出",
        wrong: "负溢出",
        anchor: "int ovf = sf1 ^ sf2;",
        why: "双符号位 00 表示正数、11 表示负数、01 表示正溢出、10 表示负溢出；只要两位符号位异或为 1 即溢出，且高位符号位仍指示真实符号。",
        task: "输入 -90 -60 和 -40 15，对比负溢出(10)与正常负数(11)。",
        word: "int",
        code: String.raw`#include <stdio.h>

int main(void) {
    int a, b;
    if (scanf("%d%d", &a, &b) != 2 || a < -128 || a > 127 || b < -128 || b > 127) return 1;
    unsigned ma = (unsigned)a & 0x1FFu;
    unsigned mb = (unsigned)b & 0x1FFu;
    unsigned sum = (ma + mb) & 0x1FFu;
    int sf1 = (int)((sum >> 8) & 1u);
    int sf2 = (int)((sum >> 7) & 1u);
    int ovf = sf1 ^ sf2;
    printf("%d %d %d %03X", sf1, sf2, ovf, sum);
    return 0;
}
`,
        cases: [
          ["100 50", "0 1 1 096"],
          ["-90 -60", "1 0 1 16A"],
          ["-40 15", "1 1 0 1E7"],
        ],
      },
    ],
  },

  // ==================== co-u03: ALU 标志位（ZF/SF/OF/CF）与无符号/有符号减法比较 ====================
  {
    id: "co-u03",
    subject: "CO",
    folder: CO_STAGE,
    language: "c",
    knowledgeId: "co.alu.flags",
    linkedLabId: "co-lab-twos-cache",
    items: [
      {
        title: "8 位 ALU 加法四标志位（ZF/SF/OF/CF）",
        question: "8 位无符号/补码加法 FFH + 01H 后，OF 与 CF 分别是多少？",
        right: "0 1",
        wrong: "1 1",
        anchor: "unsigned of = (((a ^ res) & (b ^ res)) >> 7) & 1u;",
        why: "FFH+01H=100H，截断为 00H：无符号产生进位故 CF=1、ZF=1；有符号相当于 (-1)+(+1)=0 无溢出故 OF=0。",
        task: "测试 7F 01（仅 OF=1）和 80 80（OF 与 CF 同为 1）。",
        word: "unsigned",
        code: String.raw`#include <stdio.h>

int main(void) {
    unsigned a, b;
    if (scanf("%x%x", &a, &b) != 2 || a > 255u || b > 255u) return 1;
    unsigned s = a + b;
    unsigned res = s & 0xFFu;
    unsigned zf = (res == 0u);
    unsigned sf = (res >> 7) & 1u;
    unsigned of = (((a ^ res) & (b ^ res)) >> 7) & 1u;
    unsigned cf = (s >> 8) & 1u;
    printf("%02X %u %u %u %u", res, zf, sf, of, cf);
    return 0;
}
`,
        cases: [
          ["FF 01", "00 1 0 0 1"],
          ["7F 01", "80 0 1 1 0"],
          ["80 80", "00 1 0 1 1"],
        ],
      },
      {
        title: "ALU 减法（加补码）与借位公式 CF = Sub ^ Cout",
        question: "8 位减法 05H - 08H 的加法器进位 Cout 为 0，此时 CF 标志是多少？",
        right: "1",
        wrong: "0",
        anchor: "unsigned cf = 1u ^ cout;",
        why: "硬件 ALU 用 A + (~B) + 1 执行减法，Sub=1；无符号不够减时加法器 Cout=0，经 CF = Sub ^ Cout = 1 表示产生借位。",
        task: "输入 80 01（-128 减 1 触发 OF=1 且 CF=0）和 A0 A0（ZF=1）。",
        word: "unsigned",
        code: String.raw`#include <stdio.h>

int main(void) {
    unsigned a, b;
    if (scanf("%x%x", &a, &b) != 2 || a > 255u || b > 255u) return 1;
    unsigned sum = a + ((~b) & 0xFFu) + 1u;
    unsigned res = sum & 0xFFu;
    unsigned cout = (sum >> 8) & 1u;
    unsigned cf = 1u ^ cout;
    unsigned zf = (res == 0u);
    unsigned sf = (res >> 7) & 1u;
    unsigned of = (((a ^ b) & (a ^ res)) >> 7) & 1u;
    printf("%02X %u %u %u %u", res, zf, sf, of, cf);
    return 0;
}
`,
        cases: [
          ["05 08", "FD 0 1 0 1"],
          ["80 01", "7F 0 0 1 0"],
          ["A0 A0", "00 1 0 0 0"],
        ],
      },
      {
        title: "由减法标志位判定无符号与有符号小于（CF vs SF^OF）",
        question: "执行 7FH - 80H 后，无符号小于(CF)和有符号小于(SF^OF)分别是什么？",
        right: "1 0",
        wrong: "1 1",
        anchor: "int sLT = sf ^ of;",
        why: "无符号 127<128 故 CF=1；有符号 +127>-128，虽然结果 FFH 的 SF=1，但发生了溢出 OF=1，故 SF^OF=0 仍正确判出不小于！",
        task: "反转输入为 80 7F 与相等边界 FE FE，核对 uLT、sLT、sLE。",
        word: "int",
        code: String.raw`#include <stdio.h>

int main(void) {
    unsigned a, b;
    if (scanf("%x%x", &a, &b) != 2 || a > 255u || b > 255u) return 1;
    unsigned sum = a + ((~b) & 0xFFu) + 1u;
    unsigned res = sum & 0xFFu;
    int zf = (res == 0u);
    int sf = (int)((res >> 7) & 1u);
    int of = (int)((((a ^ b) & (a ^ res)) >> 7) & 1u);
    int cf = (int)(1u ^ ((sum >> 8) & 1u));
    int uLT = cf;
    int sLT = sf ^ of;
    int sLE = sLT | zf;
    printf("%d %d %d", uLT, sLT, sLE);
    return 0;
}
`,
        cases: [
          ["7F 80", "1 0 0"],
          ["80 7F", "0 1 1"],
          ["FE FE", "0 0 1"],
        ],
      },
      {
        title: "4 位先行进位加法器（CLA）组生成 G 与组传递 P",
        question: "A=15(1111)、B=0(0000)、C0=1 时，组生成 G 与组传递 P 分别是多少？",
        right: "0 1",
        wrong: "1 1",
        anchor: "grpG = g | (p & grpG);",
        why: "每位产生 gi=ai&bi、pi=ai^bi，整组仅靠输入进位 C0 穿透输出进位 C4=G|(P&C0)，故 G=0、P=1 且 C4=1。",
        task: "输入 10 7 0（组内自主产生进位 G=1）与 5 3 0（无进位输出）。",
        word: "for",
        code: String.raw`#include <stdio.h>

int main(void) {
    unsigned a, b, c0;
    if (scanf("%u%u%u", &a, &b, &c0) != 3 || a > 15u || b > 15u || c0 > 1u) return 1;
    unsigned c = c0, sum = 0, grpG = 0, grpP = 1;
    for (int i = 0; i < 4; i++) {
        unsigned ai = (a >> i) & 1u;
        unsigned bi = (b >> i) & 1u;
        unsigned g = ai & bi;
        unsigned p = ai ^ bi;
        sum |= ((p ^ c) << i);
        c = g | (p & c);
        grpG = g | (p & grpG);
        grpP &= p;
    }
    unsigned c4 = grpG | (grpP & c0);
    printf("%X %u %u %u", sum, c4, grpG, grpP);
    return 0;
}
`,
        cases: [
          ["15 0 1", "0 1 0 1"],
          ["10 7 0", "1 1 1 0"],
          ["5 3 0", "8 0 0 0"],
        ],
      },
      {
        title: "进位异或判溢出（C_n ⊕ C_{n-1}）与带进位加法 ADC",
        question: "8 位带进位加法 7FH + 00H + Cin(1) 中，C7(次高位进位)与 C8(符号位进位)是什么？",
        right: "1 0",
        wrong: "0 1",
        anchor: "unsigned of = cInMsb ^ cOutMsb;",
        why: "低 7 位相加产生向符号位的进位 C7=1，而符号位本身无向外进位 C8=0，C7^C8=1 精准指示有符号正溢出。",
        task: "测试 80 FF 0（C7=0, C8=1 负溢出）和 FF 00 1（C7=1, C8=1 不溢出）。",
        word: "unsigned",
        code: String.raw`#include <stdio.h>

int main(void) {
    unsigned a, b, cin;
    if (scanf("%x%x%u", &a, &b, &cin) != 3 || a > 255u || b > 255u || cin > 1u) return 1;
    unsigned low = (a & 0x7Fu) + (b & 0x7Fu) + cin;
    unsigned full = a + b + cin;
    unsigned cInMsb = (low >> 7) & 1u;
    unsigned cOutMsb = (full >> 8) & 1u;
    unsigned of = cInMsb ^ cOutMsb;
    printf("%02X %u %u %u", full & 0xFFu, cInMsb, cOutMsb, of);
    return 0;
}
`,
        cases: [
          ["7F 00 1", "80 1 0 1"],
          ["80 FF 0", "7F 0 1 1"],
          ["FF 00 1", "00 1 1 0"],
        ],
      },
    ],
  },

  // ==================== co-u04: 算术移位、逻辑移位与循环移位模拟 ====================
  {
    id: "co-u04",
    subject: "CO",
    folder: CO_STAGE,
    language: "c",
    knowledgeId: "co.alu.shift",
    linkedLabId: "co-lab-twos-cache",
    items: [
      {
        title: "原码、反码、补码算术右移截断差异对比",
        question: "8 位负数 -29 算术右移 1 位，原码与补码得到的真值分别是多少？",
        right: "-14 -15",
        wrong: "-14 -14",
        anchor: "tc = (tc >> 1) | (sign ? 0x80u : 0u);",
        why: "负数算术右移时：原码高位补 0 向零截断（-14），反码补 1 仍得 -14，补码补 1 丢弃末位 1 会向负无穷取整（-15）！",
        task: "输入 -28 1（偶数无差异）和 -1 3（补码右移永远保持 -1）。",
        word: "for",
        code: String.raw`#include <stdio.h>

int main(void) {
    int x, k;
    if (scanf("%d%d", &x, &k) != 2 || x < -127 || x > 127 || k < 1 || k > 6) return 1;
    unsigned sign = x < 0 ? 0x80u : 0u;
    unsigned mag = x < 0 ? (unsigned)(-x) : (unsigned)x;
    unsigned sm = sign | mag;
    unsigned oc = x < 0 ? (unsigned)(255 + x) : (unsigned)x;
    unsigned tc = (unsigned)(x & 255);
    for (int i = 0; i < k; i++) {
        sm = sign | ((sm & 0x7Fu) >> 1);
        oc = sign | ((oc & 0x7Fu) >> 1) | (sign ? 0x40u : 0u);
        tc = (tc >> 1) | (sign ? 0x80u : 0u);
    }
    int vSm = sign ? -(int)(sm & 0x7Fu) : (int)(sm & 0x7Fu);
    int vOc = sign ? -(int)((oc & 0x7Fu) ^ 0x7Fu) : (int)(oc & 0x7Fu);
    int vTc = (tc >= 128u) ? (int)tc - 256 : (int)tc;
    printf("%02X %d %02X %d %02X %d", sm, vSm, oc, vOc, tc, vTc);
    return 0;
}
`,
        cases: [
          ["-29 1", "8E -14 F1 -14 F1 -15"],
          ["-28 1", "8E -14 F1 -14 F2 -14"],
          ["-1 3", "80 0 FF 0 FF -1"],
        ],
      },
      {
        title: "原码、反码、补码算术左移 1 位与补码溢出判定",
        question: "8 位补码 -64 算术左移 1 位是否溢出？",
        right: "0",
        wrong: "1",
        anchor: "int tcOvf = ((tc >> 7) & 1u) != ((tc >> 6) & 1u);",
        why: "算术左移符号位不变，负数原码/补码低位补 0、反码低位补 1；-64 补码 C0H(11000000) 的符号位与次高位相同，左移得 80H(-128) 不溢出！",
        task: "输入 -40 和 -65，验证 -65 补码 BFH 左移触发溢出。",
        word: "unsigned",
        code: String.raw`#include <stdio.h>

int main(void) {
    int x;
    if (scanf("%d", &x) != 1 || x < -127 || x > 127) return 1;
    unsigned sign = x < 0 ? 0x80u : 0u;
    unsigned mag = x < 0 ? (unsigned)(-x) : (unsigned)x;
    unsigned sm = sign | mag;
    unsigned oc = x < 0 ? (unsigned)(255 + x) : (unsigned)x;
    unsigned tc = (unsigned)(x & 255);
    unsigned sm1 = sign | ((sm << 1) & 0x7Eu);
    unsigned oc1 = sign | ((oc << 1) & 0x7Eu) | (sign ? 1u : 0u);
    unsigned tc1 = sign | ((tc << 1) & 0x7Eu);
    int tcOvf = ((tc >> 7) & 1u) != ((tc >> 6) & 1u);
    printf("%02X %02X %02X %d", sm1, oc1, tc1, tcOvf);
    return 0;
}
`,
        cases: [
          ["-40", "D0 AF B0 0"],
          ["-64", "80 FF 80 0"],
          ["-65", "82 FD FE 1"],
        ],
      },
      {
        title: "逻辑移位与算术右移对比（高位补 0 vs 符号位）",
        question: "字节 B4H(10110100) 逻辑右移 2 位和算术右移 2 位分别是多少？",
        right: "2D ED",
        wrong: "ED 2D",
        anchor: "unsigned ashr = lshr | ((raw & 0x80u) ? fill : 0u);",
        why: "逻辑右移无视符号高位一律补 0（适合无符号数）；算术右移高位复制原符号位，负数高位补 1 保持负号。",
        task: "测试正数 5A 2 与边界 80 7，观察正数两移位相同而 80H 右移 7 位变为 FFH。",
        word: "unsigned",
        code: String.raw`#include <stdio.h>

int main(void) {
    unsigned raw;
    int k;
    if (scanf("%x%d", &raw, &k) != 2 || raw > 255u || k < 1 || k > 7) return 1;
    unsigned lshl = (raw << k) & 0xFFu;
    unsigned lshr = raw >> k;
    unsigned fill = (0xFFu << (8 - k)) & 0xFFu;
    unsigned ashr = lshr | ((raw & 0x80u) ? fill : 0u);
    printf("%02X %02X %02X", lshl, lshr, ashr);
    return 0;
}
`,
        cases: [
          ["B4 2", "D0 2D ED"],
          ["5A 2", "68 16 16"],
          ["80 7", "00 01 FF"],
        ],
      },
      {
        title: "8 位不带进位（小循环）与带 CF（大循环）右移",
        question: "字节 A3H（初态 CF=0）做 9 次大循环右移后结果是多少？",
        right: "A3 0",
        wrong: "D1 0",
        anchor: "big = (big >> 1) | (bigCf << 7);",
        why: "不带 CF 的小循环周期是 8 位（移出最低位直接回填最高位）；带 CF 的大循环构成 9 位闭环，移 9 次恰好复原！",
        task: "输入 84 1 1 与 A3 0 9，体会小循环周期 8 与大循环周期 9 的区别。",
        word: "for",
        code: String.raw`#include <stdio.h>

int main(void) {
    unsigned x, cf;
    int k;
    if (scanf("%x%u%d", &x, &cf, &k) != 3 || x > 255u || cf > 1u || k < 0 || k > 16) return 1;
    unsigned small = x, big = x, bigCf = cf;
    for (int i = 0; i < k; i++) {
        small = (small >> 1) | ((small & 1u) << 7);
        unsigned outBit = big & 1u;
        big = (big >> 1) | (bigCf << 7);
        bigCf = outBit;
    }
    printf("%02X %02X %u", small, big, bigCf);
    return 0;
}
`,
        cases: [
          ["85 1 1", "C2 C2 1"],
          ["84 1 1", "42 C2 0"],
          ["A3 0 9", "D1 A3 0"],
        ],
      },
      {
        title: "常数乘法的移位加减分解（普通二进制 vs Booth 项数）",
        question: "用移位加减计算 x * 15 时，普通拆位需几项，改用 (x<<4)-x 需几项？",
        right: "4 2",
        wrong: "2 4",
        anchor: "if ((c >> i) & 1u) { prod += (mag << i); plain++; }",
        why: "15=1111B 有 4 个 1，普通移位相加需 4 项；利用连续 1 段的 0/1 跳变改写为 2^4 - 1，仅需 2 项（1 次减法）！",
        task: "输入 13 10（0/1 交替，普通拆位反而更少）和 -7 8（2 的幂次只需 1 次移位）。",
        word: "for",
        code: String.raw`#include <stdio.h>

int main(void) {
    int x;
    unsigned c;
    if (scanf("%d%u", &x, &c) != 2 || c > 255u) return 1;
    unsigned mag = x < 0 ? (unsigned)(-x) : (unsigned)x;
    unsigned prod = 0;
    int plain = 0, booth = 0, prev = 0;
    for (int i = 0; i < 8; i++) {
        if ((c >> i) & 1u) { prod += (mag << i); plain++; }
    }
    for (int i = 0; i <= 8; i++) {
        int cur = (int)((c >> i) & 1u);
        if (cur != prev) booth++;
        prev = cur;
    }
    int ans = x < 0 ? -(int)prod : (int)prod;
    printf("%d %d %d", ans, plain, booth);
    return 0;
}
`,
        cases: [
          ["13 15", "195 4 2"],
          ["13 10", "130 2 4"],
          ["-7 8", "-56 1 2"],
        ],
      },
    ],
  },

  // ==================== co-u05: 定点原码一位乘法与 Booth 补码一位乘法步骤模拟 ====================
  {
    id: "co-u05",
    subject: "CO",
    folder: CO_STAGE,
    language: "c",
    knowledgeId: "co.alu.mul",
    linkedLabId: "co-lab-twos-cache",
    items: [
      {
        title: "4 位原码数值位一位乘法逐拍模拟",
        question: "4 位无符号乘数 11 × 13(1101B) 在原码一位乘中执行几次加法？",
        right: "3",
        wrong: "4",
        anchor: "q = (q >> 1) | ((acc & 1u) << 3);",
        why: "每拍检测乘数最低位：为 1 则部分积加被乘数，为 0 则加 0，随后部分积与乘数联合逻辑右移 1 位；加法次数等于乘数中 1 的个数。",
        task: "输入 15 15（全 1 最多 4 次加）和 9 0（0 次加），核对结果。",
        word: "for",
        code: String.raw`#include <stdio.h>

int main(void) {
    unsigned x, y;
    if (scanf("%u%u", &x, &y) != 2 || x > 15u || y > 15u) return 1;
    unsigned acc = 0, q = y, addCnt = 0;
    for (int i = 0; i < 4; i++) {
        if (q & 1u) { acc += x; addCnt++; }
        q = (q >> 1) | ((acc & 1u) << 3);
        acc >>= 1;
    }
    unsigned prod = (acc << 4) | q;
    printf("%u %02X %u", prod, prod, addCnt);
    return 0;
}
`,
        cases: [
          ["11 13", "143 8F 3"],
          ["15 15", "225 E1 4"],
          ["9 0", "0 00 0"],
        ],
      },
      {
        title: "原码乘法独立符号位异或与截断溢出判断",
        question: "原码乘法计算 (-0) × (+12) 时，符号位异或得到的乘积符号位是多少？",
        right: "1",
        wrong: "0",
        anchor: "unsigned sp = sx ^ sy;",
        why: "原码一位乘中符号位单独由两数符号位异或决定（不参与数值运算），数值位按无符号相乘；故 -0 × +12 符号位仍为 1。",
        task: "输入 1 13 0 11 和 1 3 1 5，对比 4 位数值截断是否溢出。",
        word: "unsigned",
        code: String.raw`#include <stdio.h>

int main(void) {
    unsigned sx, mx, sy, my;
    if (scanf("%u%u%u%u", &sx, &mx, &sy, &my) != 4 || sx > 1u || sy > 1u || mx > 15u || my > 15u) return 1;
    unsigned sp = sx ^ sy;
    unsigned acc = 0, q = my;
    for (int i = 0; i < 4; i++) {
        if (q & 1u) acc += mx;
        q = (q >> 1) | ((acc & 1u) << 3);
        acc >>= 1;
    }
    unsigned mp = (acc << 4) | q;
    unsigned truncOvf = (mp > 15u);
    printf("%u %u %02X %u", sp, mp, mp, truncOvf);
    return 0;
}
`,
        cases: [
          ["1 13 0 11", "1 143 8F 1"],
          ["1 3 1 5", "0 15 0F 0"],
          ["1 0 0 12", "1 0 00 0"],
        ],
      },
      {
        title: "Booth 补码一位乘法操作序列（y_{i-1} - y_i）",
        question: "5 位补码乘数 +15(01111B) 按 Booth 规则共需执行几次加减操作？",
        right: "2",
        wrong: "4",
        anchor: "int diff = prev - cur;",
        why: "乘数末位添辅助位 y_{-1}=0，按 y_{i-1}-y_i 决策：+1 加 [X]补，-1 减 [X]补，0 仅右移；+15(011110) 仅在 0→1 和 1→0 处操作共 2 次！",
        task: "输入 -6 和 -16，手写每步辅助位对并对照输出的操作串。",
        word: "for",
        code: String.raw`#include <stdio.h>

int main(void) {
    int y;
    if (scanf("%d", &y) != 1 || y < -16 || y > 15) return 1;
    unsigned bits = (unsigned)y & 31u;
    int prev = 0, addCnt = 0, subCnt = 0;
    char ops[6];
    for (int i = 0; i < 5; i++) {
        int cur = (int)((bits >> i) & 1u);
        int diff = prev - cur;
        if (diff == 1) { ops[i] = '+'; addCnt++; }
        else if (diff == -1) { ops[i] = '-'; subCnt++; }
        else ops[i] = '0';
        prev = cur;
    }
    ops[5] = '\0';
    printf("%s %d %d", ops, addCnt, subCnt);
    return 0;
}
`,
        cases: [
          ["15", "-000+ 1 1"],
          ["-6", "0-+-0 1 2"],
          ["-16", "0000- 0 1"],
        ],
      },
      {
        title: "5 位 Booth 补码一位乘法全过程模拟",
        question: "5 位补码 Booth 乘法算 (-16) × (-16) 时，最后一步（第 5 步）是否右移？",
        right: "不右移",
        wrong: "仍需右移",
        anchor: "if (diff == 1) acc += x; else if (diff == -1) acc -= x;",
        why: "n 位补码 Booth 乘法共做 n 步判断与加减，但只做 n-1 次算术右移（符号位那一步加减后不再右移），直接得到精确双倍字长补码积！",
        task: "输入 -13 11 和 -7 -6，验证最终高位 acc 与低 4 位组合等于精确乘积。",
        word: "for",
        code: String.raw`#include <stdio.h>

int main(void) {
    int x, y;
    if (scanf("%d%d", &x, &y) != 2 || x < -16 || x > 15 || y < -16 || y > 15) return 1;
    int acc = 0, prev = 0;
    unsigned q = (unsigned)y & 31u;
    for (int i = 0; i < 5; i++) {
        int cur = (int)(q & 1u);
        int diff = prev - cur;
        if (diff == 1) acc += x; else if (diff == -1) acc -= x;
        prev = cur;
        if (i < 4) {
            int bit0 = (int)((unsigned)acc & 1u);
            acc = (acc - bit0) / 2;
            q = (q >> 1) | ((unsigned)bit0 << 4);
        }
    }
    unsigned low4 = q >> 1;
    int prod = acc * 16 + (int)low4;
    printf("%d %d %u", prod, acc, low4);
    return 0;
}
`,
        cases: [
          ["-16 -16", "256 16 0"],
          ["-13 11", "-143 -9 1"],
          ["-7 -6", "42 2 10"],
        ],
      },
      {
        title: "8×8→16 位乘法截断回 8 位：无符号与有符号溢出对比",
        question: "两字节 FEH 与 03H 相乘截断为低 8 位 FAH，无符号与有符号分别溢出吗？",
        right: "1 0",
        wrong: "1 1",
        anchor: "unsigned sOvf = (lo & 0x80u) ? (hi != 0xFFu) : (hi != 0x00u);",
        why: "2n 位积截断为 n 位时：无符号溢出条件是高 n 位非全 0；有符号补码溢出条件是高 n 位不全等于低 n 位最高位（即非符号扩展）！",
        task: "测试 10 10（两者皆溢出）和 0A 0C（两者皆不溢出），体会低 8 位相同但高 8 位不同。",
        word: "unsigned",
        code: String.raw`#include <stdio.h>

int main(void) {
    unsigned a, b;
    if (scanf("%x%x", &a, &b) != 2 || a > 255u || b > 255u) return 1;
    unsigned up = a * b;
    unsigned uOvf = (up >> 8) != 0u;
    int sa = a >= 128u ? (int)a - 256 : (int)a;
    int sb = b >= 128u ? (int)b - 256 : (int)b;
    unsigned sp16 = (unsigned)(sa * sb) & 0xFFFFu;
    unsigned hi = (sp16 >> 8) & 0xFFu;
    unsigned lo = sp16 & 0xFFu;
    unsigned sOvf = (lo & 0x80u) ? (hi != 0xFFu) : (hi != 0x00u);
    printf("%04X %u %04X %u", up, uOvf, sp16, sOvf);
    return 0;
}
`,
        cases: [
          ["FE 03", "02FA 1 FFFA 0"],
          ["10 10", "0100 1 0100 1"],
          ["0A 0C", "0078 0 0078 0"],
        ],
      },
    ],
  },

  // ==================== co-u06: 定点原码恢复余数除法与加减交替除法 ====================
  {
    id: "co-u06",
    subject: "CO",
    folder: CO_STAGE,
    language: "c",
    knowledgeId: "co.alu.div",
    linkedLabId: "co-lab-twos-cache",
    items: [
      {
        title: "原码恢复余数除法模拟与恢复次数统计",
        question: "8 位被除数 13 除以 4 位除数 3（4 位商 0100B），需恢复余数几次？",
        right: "3",
        wrong: "1",
        anchor: "if (r < 0) { r += (int)y; restores++; }",
        why: "每拍左移余数并试减除数：若余数为负说明不够减，商上 0 并加回除数恢复余数；故恢复次数严格等于商中 0 的个数。",
        task: "输入 105 7（商 15=1111B，0 次恢复）和 0 5（商 0，4 次恢复）。",
        word: "for",
        code: String.raw`#include <stdio.h>

int main(void) {
    unsigned x, y;
    if (scanf("%u%u", &x, &y) != 2 || y == 0u || y > 15u || x >= (y << 4)) return 1;
    int r = (int)(x >> 4);
    unsigned q = x & 0xFu;
    int restores = 0;
    for (int i = 0; i < 4; i++) {
        r = r * 2 + (int)((q >> 3) & 1u);
        q = (q << 1) & 0xFu;
        r -= (int)y;
        if (r < 0) { r += (int)y; restores++; }
        else q |= 1u;
    }
    printf("%u %d %d", q, r, restores);
    return 0;
}
`,
        cases: [
          ["13 3", "4 1 3"],
          ["105 7", "15 0 0"],
          ["0 5", "0 0 4"],
        ],
      },
      {
        title: "原码不恢复余数（加减交替法）与末步修正",
        question: "加减交替法计算 13 ÷ 3 完成 4 拍后，是否需要最后一次恢复余数？",
        right: "1",
        wrong: "0",
        anchor: "if (r < 0) { r += (int)y; finalFix = 1; }",
        why: "余数为负时不立即恢复，而是下一拍左移后改为加除数（因 2(r+y)-y = 2r+y）；仅当全部拍结束且最终余数仍为负时才补加一次除数。",
        task: "对比 13 3（末步余数 -2 需修正）与 15 3、105 7（末步余数非负无需修正）。",
        word: "if",
        code: String.raw`#include <stdio.h>

int main(void) {
    unsigned x, y;
    if (scanf("%u%u", &x, &y) != 2 || y == 0u || y > 15u || x >= (y << 4)) return 1;
    int r = (int)(x >> 4);
    unsigned q = x & 0xFu;
    int addCnt = 0, finalFix = 0;
    for (int i = 0; i < 4; i++) {
        int neg = (r < 0);
        r = r * 2 + (int)((q >> 3) & 1u);
        q = (q << 1) & 0xFu;
        if (neg) { r += (int)y; addCnt++; }
        else r -= (int)y;
        if (r >= 0) q |= 1u;
    }
    if (r < 0) { r += (int)y; finalFix = 1; }
    printf("%u %d %d %d", q, r, addCnt, finalFix);
    return 0;
}
`,
        cases: [
          ["13 3", "4 1 2 1"],
          ["15 3", "5 0 2 0"],
          ["105 7", "15 0 0 0"],
        ],
      },
      {
        title: "定点原码小数除法溢出判定与 4 位小数上商",
        question: "定点原码小数除法中，当 |X| = 12/16、|Y| = 12/16 时是否溢出？",
        right: "1",
        wrong: "0",
        anchor: "if (y == 0 || x >= y)",
        why: "定点小数要求商的绝对值严格小于 1，只要除数为 0 或 |X| >= |Y| 就会导致商的整数位产生 1（溢出）。",
        task: "输入 9 12（精确 0.75=12/16）和 5 7（带余数 11/16 余 3），核对上商。",
        word: "if",
        code: String.raw`#include <stdio.h>

int main(void) {
    int x, y;
    if (scanf("%d%d", &x, &y) != 2 || x < 0 || y < 0 || x > 15 || y > 15) return 1;
    if (y == 0 || x >= y) {
        printf("1 0 0");
        return 0;
    }
    int r = x, q = 0;
    for (int i = 0; i < 4; i++) {
        r *= 2;
        q <<= 1;
        if (r >= y) { r -= y; q |= 1; }
    }
    printf("0 %d %d", q, r);
    return 0;
}
`,
        cases: [
          ["9 12", "0 12 0"],
          ["12 12", "1 0 0"],
          ["5 7", "0 11 3"],
        ],
      },
      {
        title: "补码加减交替除法（同号减、异号加、末位恒置 1）",
        question: "补码除法中，余数与除数同号时应上商几，下一拍执行加还是减？",
        right: "上商 1 并减除数",
        wrong: "上商 0 并加除数",
        anchor: "r = same ? (2 * r - y) : (2 * r + y);",
        why: "补码加减交替法规则：够减（余数与除数同号）上商 1、下步左移减除数；不够减（异号）上商 0、下步左移加除数；最后一位商恒置 1 使最大误差不超过 2^-n。",
        task: "对比 -7 10（负商 1.0101）、7 10（正商 0.1011）和 5 8（末位恒置 1 的 1 ULP 误差）。",
        word: "for",
        code: String.raw`#include <stdio.h>

int main(void) {
    int x, y;
    if (scanf("%d%d", &x, &y) != 2 || y == 0) return 1;
    int ax = x < 0 ? -x : x, ay = y < 0 ? -y : y;
    if (ax >= ay) return 1;
    int r = ((x >= 0) == (y >= 0)) ? (x - y) : (x + y);
    unsigned q = ((r >= 0) == (y >= 0)) ? 1u : 0u;
    for (int i = 0; i < 3; i++) {
        int same = ((r >= 0) == (y >= 0));
        r = same ? (2 * r - y) : (2 * r + y);
        q = (q << 1) | (unsigned)((r >= 0) == (y >= 0));
    }
    q = (q << 1) | 1u;
    int qVal = (q & 16u) ? (int)q - 32 : (int)q;
    printf("%u.%u%u%u%u %d %d",
           (q >> 4) & 1u, (q >> 3) & 1u, (q >> 2) & 1u, (q >> 1) & 1u, q & 1u,
           qVal, r);
    return 0;
}
`,
        cases: [
          ["-7 10", "1.0101 -11 -6"],
          ["7 10", "0.1011 11 6"],
          ["5 8", "0.1011 11 0"],
        ],
      },
      {
        title: "C 语言有符号除法向零截断与最小负数除法溢出",
        question: "8 位有符号除法 (-128) / (-1) 会触发什么异常（错误码 2）？",
        right: "除法溢出",
        wrong: "正常得 -128",
        anchor: "if (a == -128 && b == -1)",
        why: "C11 有符号整数除法向零取整，余数与被除数同号；但唯一特例 MIN_INT / (-1) 的真值 +128 无法在 8 位补码表示，硬件会抛出除法溢出异常！",
        task: "输入 -7 2 与 7 -2，观察余数符号始终跟随被除数而非除数。",
        word: "if",
        code: String.raw`#include <stdio.h>

int main(void) {
    int a, b;
    if (scanf("%d%d", &a, &b) != 2 || a < -128 || a > 127 || b < -128 || b > 127) return 1;
    if (b == 0) {
        printf("1 0 0");
        return 0;
    }
    if (a == -128 && b == -1) {
        printf("2 0 0");
        return 0;
    }
    printf("0 %d %d", a / b, a % b);
    return 0;
}
`,
        cases: [
          ["-7 2", "0 -3 -1"],
          ["-128 -1", "2 0 0"],
          ["7 -2", "0 -3 1"],
        ],
      },
    ],
  },

  // ==================== co-u07: IEEE 754 单精度浮点数拆解（符号/阶码/尾数/特殊值NaN-Inf） ====================
  {
    id: "co-u07",
    subject: "CO",
    folder: CO_STAGE,
    language: "c",
    knowledgeId: "co.data.ieee754",
    linkedLabId: "co-lab-twos-cache",
    items: [
      {
        title: "IEEE 754 单精度 32 位位域拆解（S / E / 真值阶 / M）",
        question: "单精度浮点数 C0A00000H(-5.0) 的移码阶 E 与真值阶分别是多少？",
        right: "129 2",
        wrong: "128 1",
        anchor: "unsigned e = (bits >> 23) & 0xFFu;",
        why: "单精度按 1-8-23 划位：规格化数真值阶为 E-127；非规格化数（E=0）真值阶固定为 -126 而非 -127，确保与最小规格化数平滑衔接！",
        task: "输入 3F800000(+1.0) 和 00400000(非规格化数)，核对真值阶公式。",
        word: "unsigned",
        code: String.raw`#include <stdio.h>

int main(void) {
    unsigned bits;
    if (scanf("%x", &bits) != 1) return 1;
    unsigned s = (bits >> 31) & 1u;
    unsigned e = (bits >> 23) & 0xFFu;
    unsigned m = bits & 0x7FFFFFu;
    int exp = (e == 0u) ? -126 : (e == 255u ? 128 : (int)e - 127);
    printf("%u %u %d %06X", s, e, exp, m);
    return 0;
}
`,
        cases: [
          ["C0A00000", "1 129 2 200000"],
          ["3F800000", "0 127 0 000000"],
          ["00400000", "0 0 -126 400000"],
        ],
      },
      {
        title: "IEEE 754 特殊值分类器（ZERO / DENORM / NORM / INF / NAN）",
        question: "32 位编码 00000001H 属于 IEEE 754 中的哪一类数值？",
        right: "DENORM",
        wrong: "ZERO",
        anchor: "else if (e == 255u) kind = m ? \"NAN\" : \"INF\";",
        why: "E=0 且 M=0 为正负零；E=0 且 M≠0 为非规格化数（无隐藏位 1）；E=255 且 M=0 为正负无穷；E=255 且 M≠0 为 NaN。",
        task: "输入 80000000（-0）、7F800000（+INF）和 7FC00001（NAN），牢记全部分类边界。",
        word: "if",
        code: String.raw`#include <stdio.h>

int main(void) {
    unsigned bits;
    if (scanf("%x", &bits) != 1) return 1;
    unsigned s = (bits >> 31) & 1u;
    unsigned e = (bits >> 23) & 0xFFu;
    unsigned m = bits & 0x7FFFFFu;
    const char *kind;
    if (e == 0u) kind = m ? "DENORM" : "ZERO";
    else if (e == 255u) kind = m ? "NAN" : "INF";
    else kind = "NORM";
    printf("%c %s", s ? '-' : '+', kind);
    return 0;
}
`,
        cases: [
          ["80000000", "- ZERO"],
          ["00000001", "+ DENORM"],
          ["7FC00001", "+ NAN"],
        ],
      },
      {
        title: "十进制整数手工编码为 IEEE 754 单精度十六进制",
        question: "十进制 -13 编码为 IEEE 754 单精度浮点数后十六进制是多少？",
        right: "C1500000",
        wrong: "C1A00000",
        anchor: "unsigned m = (mag << (23 - msb)) & 0x7FFFFFu;",
        why: "-13 = -1101B = -1.101 × 2^3：S=1，E=127+3=130(82H)，隐去最高位 1 后尾数高 3 位为 101，拼得 C1500000H。",
        task: "输入 1 和 0，观察最小正整数 3F800000 与全零特例。",
        word: "while",
        code: String.raw`#include <stdio.h>

int main(void) {
    int n;
    if (scanf("%d", &n) != 1 || n < -16777215 || n > 16777215) return 1;
    if (n == 0) {
        printf("00000000");
        return 0;
    }
    unsigned s = n < 0 ? 1u : 0u;
    unsigned mag = n < 0 ? (unsigned)(-n) : (unsigned)n;
    int msb = 0;
    unsigned t = mag;
    while (t > 1u) { t >>= 1; msb++; }
    unsigned e = (unsigned)(127 + msb);
    unsigned m = (mag << (23 - msb)) & 0x7FFFFFu;
    unsigned bits = (s << 31) | (e << 23) | m;
    printf("%08X", bits);
    return 0;
}
`,
        cases: [
          ["-13", "C1500000"],
          ["1", "3F800000"],
          ["0", "00000000"],
        ],
      },
      {
        title: "int 转 float 24 位有效跨度与就近舍入到偶数",
        question: "整数 16777217(2^24+1) 转为 float 后会舍入成哪个数？",
        right: "16777216",
        wrong: "16777218",
        anchor: "if (rem > half || (rem == half && (q & 1u))) q++;",
        why: "float 仅有 24 位有效位（含隐藏位），最高 1 到最低 1 的跨度超过 23 就会舍入；2^24+1 恰好落在中点且商为偶数，故向偶数 2^24 舍入！",
        task: "对比 16777217（向偶舍去）、16777219（向偶进位成 16777220）和 16777218（精确表示）。",
        word: "if",
        code: String.raw`#include <stdio.h>

int main(void) {
    unsigned n;
    if (scanf("%u", &n) != 1 || n == 0u || n > 1000000000u) return 1;
    int msb = 0, lsb = 0;
    for (int i = 30; i >= 0; i--) {
        if ((n >> i) & 1u) { msb = i; break; }
    }
    while (((n >> lsb) & 1u) == 0u) lsb++;
    int span = msb - lsb;
    int exact = (span <= 23);
    unsigned rounded = n;
    if (msb > 23) {
        int shift = msb - 23;
        unsigned q = n >> shift;
        unsigned rem = n & ((1u << shift) - 1u);
        unsigned half = 1u << (shift - 1);
        if (rem > half || (rem == half && (q & 1u))) q++;
        rounded = q << shift;
    }
    printf("%d %d %u", span, exact, rounded);
    return 0;
}
`,
        cases: [
          ["16777217", "24 0 16777216"],
          ["16777219", "24 0 16777220"],
          ["16777218", "23 1 16777218"],
        ],
      },
      {
        title: "IEEE 754 单精度序保性质与两数 ULP 间距计算",
        question: "单精度浮点数 -0.0(80000000H) 与 +0.0(00000000H) 比较大小结果是什么？",
        right: "0 0",
        wrong: "-1 1",
        anchor: "long long ka = (a & 0x80000000u) ? -(long long)(a & 0x7FFFFFFFu) : (long long)(a & 0x7FFFFFFFu);",
        why: "IEEE 754 移码阶在高位、尾数在低位，去掉符号位后的 31 位数与真值绝对值严格单调同序，且 -0 与 +0 数值相等（ULP 间距为 0）。",
        task: "输入 BF800000 C0000000（-1.0 与 -2.0 间距 2^23=8388608 个 ULP），验证负数序方向。",
        word: "unsigned",
        code: String.raw`#include <stdio.h>

int main(void) {
    unsigned a, b;
    if (scanf("%x%x", &a, &b) != 2) return 1;
    long long ka = (a & 0x80000000u) ? -(long long)(a & 0x7FFFFFFFu) : (long long)(a & 0x7FFFFFFFu);
    long long kb = (b & 0x80000000u) ? -(long long)(b & 0x7FFFFFFFu) : (long long)(b & 0x7FFFFFFFu);
    int cmp = (ka < kb) ? -1 : (ka > kb ? 1 : 0);
    long long ulps = ka >= kb ? (ka - kb) : (kb - ka);
    printf("%d %lld", cmp, ulps);
    return 0;
}
`,
        cases: [
          ["3F800000 3F800004", "-1 4"],
          ["80000000 00000000", "0 0"],
          ["BF800000 C0000000", "1 8388608"],
        ],
      },
    ],
  },

  // ==================== co-u08: 浮点加减对阶、尾数运算与规格化左规右规 ====================
  {
    id: "co-u08",
    subject: "CO",
    folder: CO_STAGE,
    language: "c",
    knowledgeId: "co.data.float_add",
    linkedLabId: "co-lab-twos-cache",
    items: [
      {
        title: "浮点加减小阶向大阶对阶与大数吃小数检测",
        question: "两浮点数阶码为 12 与 2（8 位尾数），对阶后小数尾数会变成多少？",
        right: "0",
        wrong: "1",
        anchor: "int lost = (shift >= 8) ? (small != 0u) : ((small & ((1u << shift) - 1u)) != 0u);",
        why: "浮点对阶必须“小阶向大阶看齐”，小阶尾数右移 ΔE 位以免高位溢出；当 ΔE 超过尾数位数时小阶尾数全部移出归零（大数吃小数）。",
        task: "对比 5 192 3 160（无精度损失）和 2 181 4 200（移出非零低位 lost=1）。",
        word: "if",
        code: String.raw`#include <stdio.h>

int main(void) {
    int e1, e2;
    unsigned m1, m2;
    if (scanf("%d%u%d%u", &e1, &m1, &e2, &m2) != 4 || m1 > 255u || m2 > 255u) return 1;
    int ec = e1 >= e2 ? e1 : e2;
    int shift = e1 >= e2 ? (e1 - e2) : (e2 - e1);
    unsigned small = e1 >= e2 ? m2 : m1;
    int lost = (shift >= 8) ? (small != 0u) : ((small & ((1u << shift) - 1u)) != 0u);
    unsigned aligned = (shift >= 8) ? 0u : (small >> shift);
    if (e1 >= e2) m2 = aligned; else m1 = aligned;
    printf("%d %u %u %d", ec, m1, m2, lost);
    return 0;
}
`,
        cases: [
          ["5 192 3 160", "5 192 40 0"],
          ["2 181 4 200", "4 45 200 1"],
          ["12 128 2 255", "12 128 0 1"],
        ],
      },
      {
        title: "尾数相加后右规与阶码上溢检测",
        question: "共同阶码为 127 时，两规格化尾数 200 与 100 相加后是否触发阶码上溢？",
        right: "1",
        wrong: "0",
        anchor: "if (sum >= 256u) { sum >>= 1; e++; rshift = 1; }",
        why: "两个 1.xxx 规格化尾数相加最多产生 1 位进位（至多右规 1 次），尾数右移 1 位同时阶码加 1；若阶码超过上限 127 则发生浮点上溢！",
        task: "输入 5 200 180（正常右规）和 5 128 64（无需右规），对比结果。",
        word: "if",
        code: String.raw`#include <stdio.h>

int main(void) {
    int e;
    unsigned m1, m2;
    if (scanf("%d%u%u", &e, &m1, &m2) != 3 || m1 > 255u || m2 > 255u) return 1;
    unsigned sum = m1 + m2;
    int rshift = 0;
    if (sum >= 256u) { sum >>= 1; e++; rshift = 1; }
    int ovf = (e > 127);
    printf("%d %u %d %d", e, sum, rshift, ovf);
    return 0;
}
`,
        cases: [
          ["5 200 180", "6 190 1 0"],
          ["127 200 100", "128 150 1 1"],
          ["5 128 64", "5 192 0 0"],
        ],
      },
      {
        title: "尾数相减后左规循环与阶码下溢判定",
        question: "阶码为 3，尾数 136 减 128 后需要左规几次，新阶码是多少？",
        right: "4 -1",
        wrong: "1 2",
        anchor: "while (diff < 128u) { diff <<= 1; e--; lshifts++; }",
        why: "相近两数相减会抵消高位有效数字，需循环左移尾数、阶码同步减 1 直到最高位恢复为 1；若阶码跌破 -126 则下溢（按机器零处理）。",
        task: "测试 -124 130 128（左规 6 次触发下溢）与 5 200 200（差为 0 立即归零）。",
        word: "while",
        code: String.raw`#include <stdio.h>

int main(void) {
    int e;
    unsigned m1, m2;
    if (scanf("%d%u%u", &e, &m1, &m2) != 3 || m1 < m2 || m1 > 255u) return 1;
    unsigned diff = m1 - m2;
    if (diff == 0u) {
        printf("0 0 0 0");
        return 0;
    }
    int lshifts = 0;
    while (diff < 128u) { diff <<= 1; e--; lshifts++; }
    int underflow = (e < -126);
    printf("%d %u %d %d", e, diff, lshifts, underflow);
    return 0;
}
`,
        cases: [
          ["3 136 128", "-1 128 4 0"],
          ["-124 130 128", "-130 128 6 1"],
          ["5 200 200", "0 0 0 0"],
        ],
      },
      {
        title: "保护位 GRS 就近舍入到偶数与舍入后再右规",
        question: "8 位尾数 255(FFH) 伴随 GRS=101 舍入后，是否触发二次右规？",
        right: "1",
        wrong: "0",
        anchor: "int roundUp = g && (r || s || (m & 1u));",
        why: "IEEE 754 就近舍入到偶数：超过半个 ULP（G=1 且 R|S=1）必进位，恰好半个 ULP（GRS=100）仅在尾数为奇数时进位；全 1 尾数进位满溢后必须再右规 1 次！",
        task: "对比 131 1 0 0（奇数进位成 132）与 130 1 0 0（偶数保持 130）。",
        word: "int",
        code: String.raw`#include <stdio.h>

int main(void) {
    unsigned m;
    int g, r, s;
    if (scanf("%u%d%d%d", &m, &g, &r, &s) != 4 || m < 128u || m > 255u) return 1;
    int roundUp = g && (r || s || (m & 1u));
    if (roundUp) m++;
    int postRshift = 0;
    if (m == 256u) {
        m >>= 1;
        postRshift = 1;
    }
    printf("%u %d %d", m, roundUp, postRshift);
    return 0;
}
`,
        cases: [
          ["131 1 0 0", "132 1 0"],
          ["130 1 0 0", "130 0 0"],
          ["255 1 0 1", "128 1 1"],
        ],
      },
      {
        title: "浮点加法不满足结合律模拟器（大数吃小数反例）",
        question: "8 位尾数下，a=+2^20、b=-2^20、c=+1，计算 a+(b+c) 会得到什么尾数？",
        right: "0",
        wrong: "128",
        anchor: "Flt r2 = flt_add(a, flt_add(b, c));",
        why: "(a+b)+c 先抵消大数得到 0 再加 c 得精确 1；而 a+(b+c) 先算 b+c，由于阶差 20≥8 使 c 被完全吞噬，最终结果归零！",
        task: "输入 7 0 192（部分丢精度：1.5 变 1.0）与 5 0 128（阶差 5 未丢位，结果一致）。",
        word: "struct",
        code: String.raw`#include <stdio.h>

typedef struct { int s; int e; unsigned m; } Flt;

static Flt flt_add(Flt a, Flt b) {
    if (a.m == 0u) return b;
    if (b.m == 0u) return a;
    if (a.e < b.e) { Flt t = a; a = b; b = t; }
    int sh = a.e - b.e;
    unsigned mb = sh >= 8 ? 0u : (b.m >> sh);
    Flt res = { a.s, a.e, 0u };
    if (a.s == b.s) {
        res.m = a.m + mb;
        if (res.m >= 256u) { res.m >>= 1; res.e++; }
    } else {
        if (a.m >= mb) res.m = a.m - mb;
        else { res.m = mb - a.m; res.s = b.s; }
        if (res.m == 0u) { res.s = 0; res.e = 0; return res; }
        while (res.m < 128u) { res.m <<= 1; res.e--; }
    }
    return res;
}

int main(void) {
    int eA, eC;
    unsigned mC;
    if (scanf("%d%d%u", &eA, &eC, &mC) != 3 || eA < eC || mC < 128u || mC > 255u) return 1;
    Flt a = { 0, eA, 128u }, b = { 1, eA, 128u }, c = { 0, eC, mC };
    Flt r1 = flt_add(flt_add(a, b), c);
    Flt r2 = flt_add(a, flt_add(b, c));
    int eq = (r1.s == r2.s && r1.e == r2.e && r1.m == r2.m);
    printf("%d %u %d %u %d", r1.e, r1.m, r2.e, r2.m, eq);
    return 0;
}
`,
        cases: [
          ["20 0 128", "0 128 0 0 0"],
          ["7 0 192", "0 192 0 128 0"],
          ["5 0 128", "0 128 0 128 1"],
        ],
      },
    ],
  },

  // ==================== co-u09: 奇偶校验、海明码校验位数与出错位定位纠错 ====================
  {
    id: "co-u09",
    subject: "CO",
    folder: CO_STAGE,
    language: "c",
    knowledgeId: "co.data.hamming",
    items: [
      {
        title: "奇偶校验位生成与偶数位翻转漏检演示",
        question: "字节 5AH(偶校验位 0) 传输中同时翻转 2 位（掩码 05H），偶校验能检出吗？",
        right: "0",
        wrong: "1",
        anchor: "unsigned detected = (pop8(data ^ mask) + pEven) & 1u;",
        why: "奇偶校验码距为 2，仅当出错比特数为奇数时总 1 个数奇偶性改变才能检出；同时出错 2 位会互相抵消导致漏检！",
        task: "对比 5A 04（1 位错检出）和 5B 07（3 位错仍检出）。",
        word: "for",
        code: String.raw`#include <stdio.h>

static unsigned pop8(unsigned v) {
    unsigned c = 0;
    for (int i = 0; i < 8; i++) c += (v >> i) & 1u;
    return c;
}

int main(void) {
    unsigned data, mask;
    if (scanf("%x%x", &data, &mask) != 2 || data > 255u || mask > 255u) return 1;
    unsigned pEven = pop8(data) & 1u;
    unsigned pOdd = pEven ^ 1u;
    unsigned errBits = pop8(mask);
    unsigned detected = (pop8(data ^ mask) + pEven) & 1u;
    printf("%u %u %u %u", pEven, pOdd, errBits, detected);
    return 0;
}
`,
        cases: [
          ["5A 04", "0 1 1 1"],
          ["5A 05", "0 1 2 0"],
          ["5B 07", "1 0 3 1"],
        ],
      },
      {
        title: "海明码最小校验位数 k 求解（2^k >= n + k + 1）",
        question: "有效信息位 n=8 时，海明码至少需要几位校验位？",
        right: "4",
        wrong: "3",
        anchor: "while ((1u << k) < (unsigned)(n + k + 1)) k++;",
        why: "k 位校正子可表示 2^k 种状态，需覆盖无错(1 种)与全部 n+k 位各自出错的可能，故 2^k >= n+k+1；扩为纠 1 检 2 需再加 1 位总偶校验位。",
        task: "输入 4（经典(7,4)码）和 11（k=4 满载边界 2^4=16），核对总码长。",
        word: "while",
        code: String.raw`#include <stdio.h>

int main(void) {
    int n;
    if (scanf("%d", &n) != 1 || n < 1 || n > 1024) return 1;
    int k = 1;
    while ((1u << k) < (unsigned)(n + k + 1)) k++;
    printf("%d %d %d", k, n + k, n + k + 1);
    return 0;
}
`,
        cases: [
          ["8", "4 12 13"],
          ["4", "3 7 8"],
          ["11", "4 15 16"],
        ],
      },
      {
        title: "(7,4) 海明码（偶校验）编码生成",
        question: "4 位数据 D1..D4 = 1011 编成 (7,4) 偶校验海明码，P1 P2 P3 是多少？",
        right: "0 1 0",
        wrong: "1 0 1",
        anchor: "h[1] = h[3] ^ h[5] ^ h[7];",
        why: "校验位占 2 的幂位 H1/H2/H4，分别负责位置编号二进制第 0/1/2 位为 1 的数据位偶校验：P1=H3^H5^H7，P2=H3^H6^H7，P3=H5^H6^H7。",
        task: "输入 1 1 1 1 与 0 0 0 0，验证全 1 与全 0 数据的海明码字。",
        word: "int",
        code: String.raw`#include <stdio.h>

int main(void) {
    int d1, d2, d3, d4;
    if (scanf("%d%d%d%d", &d1, &d2, &d3, &d4) != 4) return 1;
    int h[8] = {0};
    h[3] = d1 & 1;
    h[5] = d2 & 1;
    h[6] = d3 & 1;
    h[7] = d4 & 1;
    h[1] = h[3] ^ h[5] ^ h[7];
    h[2] = h[3] ^ h[6] ^ h[7];
    h[4] = h[5] ^ h[6] ^ h[7];
    printf("%d %d %d %d%d%d%d%d%d%d",
           h[1], h[2], h[4], h[1], h[2], h[3], h[4], h[5], h[6], h[7]);
    return 0;
}
`,
        cases: [
          ["1 0 1 1", "0 1 0 0110011"],
          ["1 1 1 1", "1 1 1 1111111"],
          ["0 0 0 0", "0 0 0 0000000"],
        ],
      },
      {
        title: "(7,4) 海明码校正子计算与单比特自动纠错",
        question: "收到 (7,4) 海明码 0110111，校正子 S3S2S1 指向哪一位出错？",
        right: "5",
        wrong: "3",
        anchor: "int errPos = s1 + (s2 << 1) + (s3 << 2);",
        why: "分别对三组做偶校验得 S1、S2、S3，二进制数 S3S2S1 直接给出出错位号（1~7），将该位取反即完成纠错；全 0 表示无错。",
        task: "测试无错码 0110011 与校验位出错码 0111011（仅 H4 翻错，数据位本身完好）。",
        word: "if",
        code: String.raw`#include <stdio.h>

int main(void) {
    char s[16];
    if (scanf("%7s", s) != 1) return 1;
    int h[8] = {0};
    for (int i = 1; i <= 7; i++) h[i] = (s[i - 1] == '1') ? 1 : 0;
    int s1 = h[1] ^ h[3] ^ h[5] ^ h[7];
    int s2 = h[2] ^ h[3] ^ h[6] ^ h[7];
    int s3 = h[4] ^ h[5] ^ h[6] ^ h[7];
    int errPos = s1 + (s2 << 1) + (s3 << 2);
    if (errPos > 0) h[errPos] ^= 1;
    printf("%d %d%d%d%d", errPos, h[3], h[5], h[6], h[7]);
    return 0;
}
`,
        cases: [
          ["0110111", "5 1011"],
          ["0110011", "0 1011"],
          ["0111011", "4 1011"],
        ],
      },
      {
        title: "扩展海明码（SECDED）区分无错、1 位可纠与 2 位检出",
        question: "扩展海明码校验得校正子 syn≠0 且总偶校验 pAll=0，说明发生了什么？",
        right: "2 位错不可纠（状态 3）",
        wrong: "1 位错可纠（状态 2）",
        anchor: "int status = (syn == 0) ? (pAll ? 1 : 0) : (pAll ? 2 : 3);",
        why: "增加总偶校验位 H0 后：2 位同时出错会使总校验 pAll 恢复 0，但海明校正子 syn=pos1^pos2 必不为 0，从而精准区分 1 位错与 2 位错！",
        task: "对比 00110011（无错）、00110111（1 位错）和 00110101（5、6 两位错，syn=5^6=3）。",
        word: "if",
        code: String.raw`#include <stdio.h>

int main(void) {
    char s[16];
    if (scanf("%8s", s) != 1) return 1;
    int h[8] = {0}, pAll = 0;
    for (int i = 0; i < 8; i++) {
        h[i] = (s[i] == '1') ? 1 : 0;
        pAll ^= h[i];
    }
    int s1 = h[1] ^ h[3] ^ h[5] ^ h[7];
    int s2 = h[2] ^ h[3] ^ h[6] ^ h[7];
    int s3 = h[4] ^ h[5] ^ h[6] ^ h[7];
    int syn = s1 + (s2 << 1) + (s3 << 2);
    int status = (syn == 0) ? (pAll ? 1 : 0) : (pAll ? 2 : 3);
    printf("%d %d %d", syn, pAll, status);
    return 0;
}
`,
        cases: [
          ["00110011", "0 0 0"],
          ["00110111", "5 1 2"],
          ["00110101", "3 0 3"],
        ],
      },
    ],
  },

  // ==================== co-u10: CRC 模 2 除法编码与接收端余数检错 ====================
  {
    id: "co-u10",
    subject: "CO",
    folder: CO_STAGE,
    language: "c",
    knowledgeId: "co.data.crc",
    items: [
      {
        title: "CRC 模 2 除法编码求余数 FCS 与发送码字",
        question: "数据 101001B(41) 用生成多项式 1101B(13, r=3) 做 CRC 编码，余数 FCS 是多少？",
        right: "1",
        wrong: "5",
        anchor: "if ((rem >> (i + r)) & 1u) rem ^= (gen << i);",
        why: "先在数据末位补 r 个 0（左移 r 位），逐位用无借位异或模 2 除以生成多项式 G(x)，所得 r 位余数拼到数据尾部即构成完整发送码字。",
        task: "输入 11 4 11 3（整除余 0）与 29 5 19 4（4 位余数），手算核对。",
        word: "for",
        code: String.raw`#include <stdio.h>

int main(void) {
    unsigned data, gen;
    int k, r;
    if (scanf("%u%d%u%d", &data, &k, &gen, &r) != 4 || k < 1 || k > 16 || r < 1 || r > 8) return 1;
    unsigned rem = data << r;
    for (int i = k - 1; i >= 0; i--) {
        if ((rem >> (i + r)) & 1u) rem ^= (gen << i);
    }
    unsigned fcs = rem & ((1u << r) - 1u);
    unsigned cw = (data << r) | fcs;
    printf("%u %u", fcs, cw);
    return 0;
}
`,
        cases: [
          ["41 6 13 3", "1 329"],
          ["11 4 11 3", "0 88"],
          ["29 5 19 4", "1 465"],
        ],
      },
      {
        title: "接收端 CRC 模 2 除法检错与多项式倍数漏检反例",
        question: "有效码字 329 与生成多项式 13 异或篡改得 324，接收端 CRC 余数是多少？",
        right: "0",
        wrong: "13",
        anchor: "printf(\"%u %d\", rem, rem != 0u);",
        why: "接收端用同一生成多项式 G(x) 模 2 除收到的码字：余数非 0 必有错，余数为 0 判无错；但若错误图样恰好是 G(x) 的倍数则会发生漏检！",
        task: "对比 329（正确）、333（1 位错检出）和 324（恰好异或 G(x)=13 导致漏检）。",
        word: "for",
        code: String.raw`#include <stdio.h>

int main(void) {
    unsigned cw, gen;
    int n, r;
    if (scanf("%u%d%u%d", &cw, &n, &gen, &r) != 4 || n <= r || n > 24 || r < 1 || r > 8) return 1;
    unsigned rem = cw;
    for (int i = n - 1 - r; i >= 0; i--) {
        if ((rem >> (i + r)) & 1u) rem ^= (gen << i);
    }
    rem &= ((1u << r) - 1u);
    printf("%u %d", rem, rem != 0u);
    return 0;
}
`,
        cases: [
          ["329 9 13 3", "0 0"],
          ["333 9 13 3", "4 1"],
          ["324 9 13 3", "0 0"],
        ],
      },
      {
        title: "CRC (7,4) 单比特错误余数映射与自动纠错",
        question: "G(x)=1011B(11) 的 7 位 CRC 码 88 在第 3 位翻错成 80，余数是多少？",
        right: "3",
        wrong: "5",
        anchor: "if (crc_rem(1u << pos, 7, 11u, 3) == rem)",
        why: "本原多项式 G(x)=x^3+x+1 对 7 位码字的 7 个单比特错误产生互不相同的 7 个非零余数，因此查余数表即可反推唯一出错位并翻转纠正！",
        task: "输入 88（无错）和 24（第 6 位翻错，余数 5），观察自动还原为 88。",
        word: "for",
        code: String.raw`#include <stdio.h>

static unsigned crc_rem(unsigned val, int n, unsigned gen, int r) {
    for (int i = n - 1 - r; i >= 0; i--) {
        if ((val >> (i + r)) & 1u) val ^= (gen << i);
    }
    return val & ((1u << r) - 1u);
}

int main(void) {
    unsigned cw;
    if (scanf("%u", &cw) != 1 || cw > 127u) return 1;
    unsigned rem = crc_rem(cw, 7, 11u, 3);
    int errBit = -1;
    if (rem != 0u) {
        for (int pos = 0; pos < 7; pos++) {
            if (crc_rem(1u << pos, 7, 11u, 3) == rem) {
                errBit = pos;
                cw ^= (1u << pos);
                break;
            }
        }
    }
    printf("%u %d %u", rem, errBit, cw);
    return 0;
}
`,
        cases: [
          ["80", "3 3 88"],
          ["88", "0 -1 88"],
          ["24", "5 6 88"],
        ],
      },
      {
        title: "CRC 突发错误（Burst Error）检错能力穷举验证",
        question: "r=3 阶生成多项式 1101B(13) 对长度为 3 的突发错误漏检几个？",
        right: "0",
        wrong: "1",
        anchor: "unsigned pat = (1u << (bLen - 1)) | (mid << 1) | 1u;",
        why: "常数项为 1 的 r 阶生成多项式可 100% 检出所有长度 ≤ r 的突发错误；长度等于 r+1 时仅漏检与 G(x) 自身完全相同的那 1 种图样！",
        task: "依次输入 13 3 3（0 漏检）、13 3 4（4 种漏 1 种）和 13 3 5（8 种漏 1 种）。",
        word: "for",
        code: String.raw`#include <stdio.h>

static unsigned mod2(unsigned val, int bits, unsigned gen, int r) {
    for (int i = bits - 1 - r; i >= 0; i--) {
        if ((val >> (i + r)) & 1u) val ^= (gen << i);
    }
    return val & ((1u << r) - 1u);
}

int main(void) {
    unsigned gen;
    int r, bLen;
    if (scanf("%u%d%d", &gen, &r, &bLen) != 3 || r < 2 || r > 5 || bLen < 2 || bLen > 6) return 1;
    int total = 1 << (bLen - 2), missed = 0;
    for (unsigned mid = 0; mid < (unsigned)total; mid++) {
        unsigned pat = (1u << (bLen - 1)) | (mid << 1) | 1u;
        if (mod2(pat, bLen, gen, r) == 0u) missed++;
    }
    printf("%d %d", total, missed);
    return 0;
}
`,
        cases: [
          ["13 3 3", "2 0"],
          ["13 3 4", "4 1"],
          ["13 3 5", "8 1"],
        ],
      },
      {
        title: "CRC 硬件移位寄存器（LFSR）逐位串行编码",
        question: "用 3 位 LFSR 串行编码 6 位数据 41(G=13,r=3)，最终寄存器余数与反馈次数是多少？",
        right: "1 4",
        wrong: "1 6",
        anchor: "unsigned fb = ((reg >> (r - 1)) & 1u) ^ bit;",
        why: "硬件只需 r 位移位寄存器：每拍将最高位与输入数据位异或作为反馈 fb，寄存器左移 1 位并在 fb=1 时异或多项式低 r 位，k 拍即得精确余数！",
        task: "输入 29 5 19 4 和全零 0 6 13 3，验证结果与软件模 2 除法完全一致。",
        word: "for",
        code: String.raw`#include <stdio.h>

int main(void) {
    unsigned data, gen;
    int k, r;
    if (scanf("%u%d%u%d", &data, &k, &gen, &r) != 4 || k < 1 || k > 16 || r < 1 || r > 8) return 1;
    unsigned mask = (1u << r) - 1u;
    unsigned poly = gen & mask;
    unsigned reg = 0;
    int xorCnt = 0;
    for (int i = k - 1; i >= 0; i--) {
        unsigned bit = (data >> i) & 1u;
        unsigned fb = ((reg >> (r - 1)) & 1u) ^ bit;
        reg = (reg << 1) & mask;
        if (fb) { reg ^= poly; xorCnt++; }
    }
    printf("%u %d", reg, xorCnt);
    return 0;
}
`,
        cases: [
          ["41 6 13 3", "1 4"],
          ["29 5 19 4", "1 5"],
          ["0 6 13 3", "0 0"],
        ],
      },
    ],
  },

  // ==================== co-u11: 主存字位扩展片数、片选地址线与地址范围计算 ====================
  {
    id: "co-u11",
    subject: "CO",
    folder: CO_STAGE,
    language: "c",
    knowledgeId: "co.mem.expand",
    linkedLabId: "co-lab-twos-cache",
    items: [
      {
        title: "主存字位同时扩展片数与片选译码线计算",
        question: "用 16K×4 位芯片构成 64K×8 位主存，共需多少片芯片与几根片选地址线？",
        right: "8 2",
        wrong: "4 2",
        anchor: "unsigned total = groups * perGroup;",
        why: "先位扩展：每组需 N/n = 8/4 = 2 片并联补齐字宽；再字扩展：需 M/m = 64/16 = 4 组，共 2×4 = 8 片，4 组需 log2(4) = 2 根高位片选线。",
        task: "输入 32 16 32 4（纯位扩展，0 根片选线）和 128 8 16 8（纯字扩展，3 根片选线）。",
        word: "while",
        code: String.raw`#include <stdio.h>

int main(void) {
    unsigned M, N, m, n;
    if (scanf("%u%u%u%u", &M, &N, &m, &n) != 4 || !m || !n || M < m || N < n) return 1;
    unsigned perGroup = N / n;
    unsigned groups = M / m;
    unsigned total = groups * perGroup;
    unsigned csBits = 0, g = groups;
    while (g > 1u) { g >>= 1; csBits++; }
    printf("%u %u %u %u", perGroup, groups, total, csBits);
    return 0;
}
`,
        cases: [
          ["64 8 16 4", "2 4 8 2"],
          ["32 16 32 4", "4 1 4 0"],
          ["128 8 16 8", "1 8 8 3"],
        ],
      },
      {
        title: "DRAM 行列地址复用引脚数与 SRAM 引脚对比",
        question: "1M×4 位（20 位地址）DRAM 芯片采用地址复用技术后，地址与数据引脚总和是多少？",
        right: "14",
        wrong: "24",
        anchor: "int addrPins = isDram ? (addrBits + 1) / 2 : addrBits;",
        why: "DRAM 采用行/列地址分时复用，地址引脚减半为 ceil(addrBits / 2)，1M×4 仅需 10 根地址线 + 4 根数据线 = 14 根；SRAM 不复用需 20 + 4 = 24 根！",
        task: "输入 20 4 0（SRAM 对比）与 19 8 1（奇数地址线向上取整得 10 根）。",
        word: "int",
        code: String.raw`#include <stdio.h>

int main(void) {
    int addrBits, dataBits, isDram;
    if (scanf("%d%d%d", &addrBits, &dataBits, &isDram) != 3 || addrBits < 1 || dataBits < 1) return 1;
    int addrPins = isDram ? (addrBits + 1) / 2 : addrBits;
    int totalPins = addrPins + dataBits;
    printf("%d %d", addrPins, totalPins);
    return 0;
}
`,
        cases: [
          ["20 4 1", "10 14"],
          ["20 4 0", "20 24"],
          ["19 8 1", "10 18"],
        ],
      },
      {
        title: "字扩展主存地址区间划分与片选组号定位",
        question: "基址 6000H 起挂 4 组 8KB(2000H) 芯片，地址 A345H 落在第几组（0 起）？",
        right: "2",
        wrong: "1",
        anchor: "unsigned chipIdx = (addr - base) / chipSize;",
        why: "4 组区间依次为 [6000,7FFF]、[8000,9FFF]、[A000,BFFF]、[C000,DFFF]；(A345H - 6000H) / 2000H = 2，片内偏移 0345H。",
        task: "测试起始边界 6000 和越界地址 E000，观察片选译码有效范围。",
        word: "if",
        code: String.raw`#include <stdio.h>

int main(void) {
    unsigned base, chipSize, groups, addr;
    if (scanf("%x%x%u%x", &base, &chipSize, &groups, &addr) != 4 || chipSize == 0u) return 1;
    unsigned limit = base + groups * chipSize;
    if (addr < base || addr >= limit) {
        printf("-1 0 0");
        return 0;
    }
    unsigned chipIdx = (addr - base) / chipSize;
    unsigned offset = (addr - base) % chipSize;
    unsigned grpEnd = base + (chipIdx + 1u) * chipSize - 1u;
    printf("%u %04X %04X", chipIdx, offset, grpEnd);
    return 0;
}
`,
        cases: [
          ["6000 2000 4 A345", "2 0345 BFFF"],
          ["6000 2000 4 6000", "0 0000 7FFF"],
          ["6000 2000 4 E000", "-1 0 0"],
        ],
      },
      {
        title: "十六进制地址范围反推容量 KB 与字节/字编址地址线数",
        question: "按字节编址区间 A000H~BFFFH 的容量是多少 KB，按 16 位字编址需几根地址线？",
        right: "8 12",
        wrong: "7 13",
        anchor: "unsigned long long bytes = (end - start) + 1ULL;",
        why: "闭区间总字节数必须末尾加 1：(BFFFH - A000H) + 1 = 2000H = 8192B = 8KB；按字节编址需 13 根地址线，按 2B 字编址少 1 根只需 12 根！",
        task: "输入 0000 FFFF 4（64KB，32 位字编址 14 根）与 00000 3FFFF 4（256KB）。",
        word: "while",
        code: String.raw`#include <stdio.h>

static int clog2(unsigned long long v) {
    int bits = 0;
    while ((1ULL << bits) < v) bits++;
    return bits;
}

int main(void) {
    unsigned long long start, end, wBytes;
    if (scanf("%llx%llx%llu", &start, &end, &wBytes) != 3 || end < start || !wBytes) return 1;
    unsigned long long bytes = (end - start) + 1ULL;
    unsigned long long kb = bytes / 1024ULL;
    int byteLines = clog2(bytes);
    int wordLines = clog2(bytes / wBytes);
    printf("%llu %d %d", kb, byteLines, wordLines);
    return 0;
}
`,
        cases: [
          ["A000 BFFF 2", "8 13 12"],
          ["0000 FFFF 4", "64 16 14"],
          ["00000 3FFFF 4", "256 18 16"],
        ],
      },
      {
        title: "DRAM 集中刷新死时间与异步刷新间隔计算",
        question: "128 行 DRAM 刷新周期 2000µs、存取周期 500ns，异步刷新每行间隔多少 ns？",
        right: "15625",
        wrong: "64000",
        anchor: "long long asyncIntNs = (tRefUs * 1000LL) / rows;",
        why: "集中刷新连续占用 128×500=64000ns 形成死区；异步刷新将 128 次刷新均摊到 2000000ns 内，每隔 15625ns 仅刷新 1 行，大幅缩短单次死时间！",
        task: "测试 256 4000 250 和 64 2000 1000，对比可用读写周期数变化。",
        word: "int",
        code: String.raw`#include <stdio.h>

int main(void) {
    long long rows, tRefUs, tCycleNs;
    if (scanf("%lld%lld%lld", &rows, &tRefUs, &tCycleNs) != 3 || rows < 1 || tCycleNs < 1) return 1;
    long long tRefNs = tRefUs * 1000LL;
    long long concDeadNs = rows * tCycleNs;
    long long asyncIntNs = (tRefUs * 1000LL) / rows;
    long long availCycles = (tRefNs / tCycleNs) - rows;
    printf("%lld %lld %lld", concDeadNs, asyncIntNs, availCycles);
    return 0;
}
`,
        cases: [
          ["128 2000 500", "64000 15625 3872"],
          ["256 4000 250", "64000 15625 15744"],
          ["64 2000 1000", "64000 31250 1936"],
        ],
      },
    ],
  },

  // ==================== co-u12: 低位多体交叉存储器流水周期与吞吐带宽计算 ====================
  {
    id: "co-u12",
    subject: "CO",
    folder: CO_STAGE,
    language: "c",
    knowledgeId: "co.mem.interleave",
    linkedLabId: "co-lab-twos-cache",
    items: [
      {
        title: "低位交叉与高位交叉模块号及体内地址映射",
        question: "4 体交叉（每体 1024 字）中，字地址 13 在低位交叉和高位交叉分别落在几号体？",
        right: "1 0",
        wrong: "0 1",
        anchor: "unsigned lowBank = addr % m, lowIn = addr / m;",
        why: "低位交叉用地址最低位选模块（体号=addr%m，体内=addr/m），连续访问分散到不同体便于流水；高位交叉用最高位选模块（体号=addr/体容量），主要用于扩容量。",
        task: "输入 4 1024 1025 和 8 512 4095，对比两种编址的体号与体内偏移。",
        word: "unsigned",
        code: String.raw`#include <stdio.h>

int main(void) {
    unsigned m, bankWords, addr;
    if (scanf("%u%u%u", &m, &bankWords, &addr) != 3 || !m || !bankWords || addr >= m * bankWords) return 1;
    unsigned lowBank = addr % m, lowIn = addr / m;
    unsigned highBank = addr / bankWords, highIn = addr % bankWords;
    printf("%u %u %u %u", lowBank, lowIn, highBank, highIn);
    return 0;
}
`,
        cases: [
          ["4 1024 13", "1 3 0 13"],
          ["4 1024 1025", "1 256 1 1"],
          ["8 512 4095", "7 511 7 511"],
        ],
      },
      {
        title: "低位交叉无冲突最小体数 m >= T/r 与连续读 k 字耗时",
        question: "T=200ns、r=50ns 时，若仅配 m=2 体连续读 4 字，总耗时比 4 体满流水多多少？",
        right: "450 vs 350",
        wrong: "350 vs 350",
        anchor: "int total = (m * r >= T) ? (T + (k - 1) * r) : (((k - 1) / m) * T + ((k - 1) % m) * r + T);",
        why: "实现连续无停顿流水至少需 m >= ceil(T/r) = 4 体，耗时 T+(k-1)r = 350ns；当 m=2 不足时，第 3 字须等待 0 号体完成 T=200ns 周期才能启动，总耗时升至 450ns！",
        task: "测试 200 50 4 4、200 50 2 4 和 200 50 8 6，验证 m 超出 T/r 后总耗时不再缩短。",
        word: "int",
        code: String.raw`#include <stdio.h>

int main(void) {
    int T, r, m, k;
    if (scanf("%d%d%d%d", &T, &r, &m, &k) != 4 || T < 1 || r < 1 || m < 1 || k < 1) return 1;
    int mMin = (T + r - 1) / r;
    int total = (m * r >= T) ? (T + (k - 1) * r) : (((k - 1) / m) * T + ((k - 1) % m) * r + T);
    printf("%d %d", mMin, total);
    return 0;
}
`,
        cases: [
          ["200 50 4 4", "4 350"],
          ["200 50 2 4", "4 450"],
          ["200 50 8 6", "4 450"],
        ],
      },
      {
        title: "任意访存地址序列的存储体冲突逐拍模拟器",
        question: "4 体低位交叉(T=200,r=50)按步长 2 访问 0,2,4,6，会发生几次存储体冲突？",
        right: "1",
        wrong: "2",
        anchor: "if (bankFree[bank] > start) { start = bankFree[bank]; conflicts++; }",
        why: "0(0号体,0ns)与 2(2号体,50ns)不冲突；4(0号体)在 100ns 时 0 号体忙到 200ns 故冲突停顿；推迟后 6(2号体)在 250ns 发出时 2 号体恰好释放(50+200=250)，故共冲突 1 次！",
        task: "测试步长 1(0 1 2 3，0 冲突)和步长 4(0 4 8 12，3 冲突全串行)。",
        word: "for",
        code: String.raw`#include <stdio.h>

int main(void) {
    int m, T, r, n;
    if (scanf("%d%d%d%d", &m, &T, &r, &n) != 4 || m < 1 || m > 16 || n < 1 || n > 16) return 1;
    int bankFree[16] = {0};
    int busFree = 0, conflicts = 0, endTime = 0;
    for (int i = 0; i < n; i++) {
        int addr;
        if (scanf("%d", &addr) != 1) return 1;
        int bank = addr % m;
        int start = busFree;
        if (bankFree[bank] > start) { start = bankFree[bank]; conflicts++; }
        busFree = start + r;
        bankFree[bank] = start + T;
        if (start + T > endTime) endTime = start + T;
    }
    printf("%d %d", conflicts, endTime);
    return 0;
}
`,
        cases: [
          ["4 200 50 4 0 1 2 3", "0 350"],
          ["4 200 50 4 0 4 8 12", "3 800"],
          ["4 200 50 4 0 2 4 6", "1 450"],
        ],
      },
      {
        title: "二维数组行优先 vs 列优先在多体交叉中的冲突对比",
        question: "4 体交叉(T=200,r=50)存 3×3 矩阵时，按列遍历与按行遍历耗时是否相等？",
        right: "600 600",
        wrong: "600 1200",
        anchor: "if (bf[b] > st) st = bf[b];",
        why: "列数 C=4 与体数 m=4 同余时按列遍历每步撞同一体导致严重冲突；而列数 C=3 与体数 m=4 互质，按列访问的体号循环覆盖全部 4 体，实现零冲突满流水！",
        task: "对比 2×4（列数等于体数，列遍历 1150ns 远慢于行遍历 550ns）与 3×3（互质零冲突）。",
        word: "for",
        code: String.raw`#include <stdio.h>

static int sim(int m, int T, int r, int R, int C, int colMajor) {
    int bf[16] = {0}, bus = 0, end = 0;
    int outer = colMajor ? C : R, inner = colMajor ? R : C;
    for (int a = 0; a < outer; a++) {
        for (int bIdx = 0; bIdx < inner; bIdx++) {
            int addr = colMajor ? (bIdx * C + a) : (a * C + bIdx);
            int b = addr % m, st = bus;
            if (bf[b] > st) st = bf[b];
            bus = st + r;
            bf[b] = st + T;
            if (st + T > end) end = st + T;
        }
    }
    return end;
}

int main(void) {
    int m, T, r, R, C;
    if (scanf("%d%d%d%d%d", &m, &T, &r, &R, &C) != 5 || m < 1 || m > 16 || R < 1 || C < 1) return 1;
    printf("%d %d", sim(m, T, r, R, C, 0), sim(m, T, r, R, C, 1));
    return 0;
}
`,
        cases: [
          ["4 200 50 2 4", "550 1150"],
          ["4 200 50 3 3", "600 600"],
          ["4 200 50 2 2", "350 350"],
        ],
      },
      {
        title: "低位交叉主存填充 Cache 块时间与有效吞吐带宽",
        question: "块长 64B、总线宽 8B、T=50ns、r=10ns，4 体与 8 体交叉填满一块各需多少 ns？",
        right: "130 120",
        wrong: "120 120",
        anchor: "long long bw = (B * 1000LL) / tMulti;",
        why: "每块含 k=B/W=8 个字：4 体满足 m*r=40<T=50，第 5 字须等 0 号体空出耗时 130ns；增至 8 体满足 m>=T/r=5 后无停顿仅需 50+7×10=120ns，有效带宽 B×1000/tMulti (MB/s)。",
        task: "测试 32 8 4 50 10（k=4<=m=4，虽 m<T/r 仍无冲突，耗时 80ns、带宽 400MB/s）。",
        word: "if",
        code: String.raw`#include <stdio.h>

int main(void) {
    long long B, W, m, T, r;
    if (scanf("%lld%lld%lld%lld%lld", &B, &W, &m, &T, &r) != 5 || W < 1 || B < W || m < 1 || T < 1 || r < 1) return 1;
    long long k = B / W;
    long long tMulti;
    if (m * r >= T) tMulti = T + (k - 1) * r;
    else tMulti = ((k - 1) / m) * T + ((k - 1) % m) * r + T;
    long long tSingle = k * T;
    long long bw = (B * 1000LL) / tMulti;
    printf("%lld %lld %lld", tMulti, tSingle, bw);
    return 0;
}
`,
        cases: [
          ["32 8 4 50 10", "80 200 400"],
          ["64 8 4 50 10", "130 400 492"],
          ["64 8 8 50 10", "120 400 533"],
        ],
      },
    ],
  },
];
