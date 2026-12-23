import type { UnitSpec } from "./coUnits";
import { OS_STAGE } from "./osUnits";

export const OS_UNITS_EXTRA_2: UnitSpec[] = [
  {
    id: "os-u11",
    subject: "OS",
    folder: OS_STAGE,
    language: "c",
    knowledgeId: "os.mem.tlb_eat",
    items: [
      {
        title: "基本分页逻辑地址拆解与物理地址合成",
        question: "页长 4096B、页表 [5, 8, 3, 9]，逻辑地址 9000 的页号、页内偏移与物理地址是多少？",
        right: "2 808 13096",
        wrong: "2 808 9000",
        anchor: "if (p >= ptLen)",
        why: "页号 p = va / pageSize，页内偏移 off = va % pageSize；页表长度寄存器校验 p >= ptLen 即越界（返回 -1），合法则物理地址 pa = frame[p] * pageSize + off。",
        task: "把逻辑地址改为 16384（恰好等于 4*4096，触发越界），再改页长为 1024 测试。",
        word: "if",
        code: String.raw`#include <stdio.h>

int main(void) {
    int pageSize, va, ptLen;
    if (scanf("%d%d%d", &pageSize, &va, &ptLen) != 3) return 1;
    if (pageSize <= 0 || va < 0 || ptLen <= 0 || ptLen > 64) return 1;
    int frame[64];
    for (int i = 0; i < ptLen; i++) {
        if (scanf("%d", &frame[i]) != 1) return 1;
    }
    int p = va / pageSize;
    int off = va % pageSize;
    if (p >= ptLen) {
        printf("-1");
        return 0;
    }
    int pa = frame[p] * pageSize + off;
    printf("%d %d %d", p, off, pa);
    return 0;
}
`,
        cases: [
          ["4096 9000 4 5 8 3 9", "2 808 13096"],
          ["4096 16384 4 5 8 3 9", "-1"],
          ["1024 2500 4 7 2 6 1", "2 452 6596"],
        ],
      },
      {
        title: "十六进制分页地址位运算拆分与重组",
        question: "4KB 分页（偏移 12 位）下，逻辑地址 1A23H 对应页框号 7H，物理地址是多少？",
        right: "7A23",
        wrong: "1723",
        anchor: "unsigned pa = (fr << k) | off;",
        why: "页大小 2^k 字节时，低 k 位页内偏移在变换前后完全不变；右移 k 位得页号，将查到的页框号左移 k 位后与偏移按位或即得物理地址。",
        task: "改输入为 k=10、地址 0C55、页框 5，观察偏移不是 4 位整数倍时的十六进制变化。",
        word: "int",
        code: String.raw`#include <stdio.h>

int main(void) {
    int k;
    unsigned va, fr;
    if (scanf("%d%x%x", &k, &va, &fr) != 3 || k <= 0 || k > 20) return 1;
    unsigned mask = (1u << k) - 1u;
    unsigned p = va >> k;
    unsigned off = va & mask;
    unsigned pa = (fr << k) | off;
    printf("%X %X %X", p, off, pa);
    return 0;
}
`,
        cases: [
          ["12 1A23 7", "1 A23 7A23"],
          ["10 0C55 5", "3 55 1455"],
          ["12 2FFF 10", "2 FFF 10FFF"],
        ],
      },
      {
        title: "TLB 快表串行与并行有效访问时间 EAT",
        question: "查快表 10ns、访存 100ns、命中率 90% 且串行查询时，EAT 是多少 ns？",
        right: "120.00",
        wrong: "119.00",
        anchor: "eat = h * (tlb + mem) + (1.0 - h) * (tlb + 2.0 * mem);",
        why: "串行查询未命中需 tlb + 2*mem；并行查询同时访 TLB 与主存页表，未命中只需 2*mem（省去一次 tlb 串行等待）。",
        task: "把模式参数从 0（串行）改为 1（并行），对照两种查询方式的 EAT 差值。",
        word: "else",
        code: String.raw`#include <stdio.h>

int main(void) {
    int tlb, mem, hitPct, parallel;
    if (scanf("%d%d%d%d", &tlb, &mem, &hitPct, &parallel) != 4) return 1;
    double h = hitPct / 100.0;
    double eat;
    if (parallel) {
        eat = h * (tlb + mem) + (1.0 - h) * (2.0 * mem);
    } else {
        eat = h * (tlb + mem) + (1.0 - h) * (tlb + 2.0 * mem);
    }
    printf("%.2f", eat);
    return 0;
}
`,
        cases: [
          ["10 100 90 0", "120.00"],
          ["10 100 90 1", "119.00"],
          ["20 100 80 0", "140.00"],
        ],
      },
      {
        title: "含 TLB 与缺页中断的请求分页 EAT 计算",
        question: "查快表 10ns、访存 100ns、快表命中率 80%、未中快表时缺页率 10%、缺页开销 10000ns，EAT 是多少？",
        right: "330.00",
        wrong: "130.00",
        anchor: "double eat = tlb + (2.0 - a) * mem + (1.0 - a) * f * pfTime;",
        why: "快表仅缓存驻留页，命中必不缺页（t+m）；未中且不缺页为 t+2m；未中且缺页为 t+2m+s，合并即得 t + (2-a)*m + (1-a)*f*s。",
        task: "将缺页率改为 0 检验是否退化为纯快表串行公式，再试 90% 命中率与 5% 缺页率。",
        word: "printf",
        code: String.raw`#include <stdio.h>

int main(void) {
    int tlb, mem, hitPct, pfPct, pfTime;
    if (scanf("%d%d%d%d%d", &tlb, &mem, &hitPct, &pfPct, &pfTime) != 5) return 1;
    double a = hitPct / 100.0;
    double f = pfPct / 100.0;
    double eat = tlb + (2.0 - a) * mem + (1.0 - a) * f * pfTime;
    printf("%.2f", eat);
    return 0;
}
`,
        cases: [
          ["10 100 80 10 10000", "330.00"],
          ["10 100 90 5 20000", "220.00"],
          ["20 100 90 0 10000", "130.00"],
        ],
      },
      {
        title: "页表有效位、访问位与修改位状态模拟",
        question: "初始全不在内存，依次执行 R1、W1、R2、W3、R2，缺页次数和脏页数各是多少？",
        right: "3 2",
        wrong: "5 2",
        anchor: "if (op == 1) dirty[p] = 1;",
        why: "首次访问不在内存的页（valid==0）会缺页调入并置 valid=1；读操作仅置访问位 A=1，写操作同时置修改位 M=1（换出时须写回外存）。",
        task: "把全部操作改为读（op=0）验证脏页数为 0，再测试对同一页重复写入是否只计 1 个脏页。",
        word: "for",
        code: String.raw`#include <stdio.h>

int main(void) {
    int nPages, m;
    if (scanf("%d%d", &nPages, &m) != 2 || nPages <= 0 || nPages > 64) return 1;
    int valid[64] = {0}, dirty[64] = {0}, acc[64] = {0};
    int faults = 0;
    for (int i = 0; i < m; i++) {
        int op, p;
        if (scanf("%d%d", &op, &p) != 2 || p < 0 || p >= nPages) return 1;
        if (!valid[p]) {
            faults++;
            valid[p] = 1;
            dirty[p] = 0;
        }
        acc[p] = 1;
        if (op == 1) dirty[p] = 1;
    }
    int dirtyPages = 0;
    for (int i = 0; i < nPages; i++) {
        if (valid[i] && acc[i] && dirty[i]) dirtyPages++;
    }
    printf("%d %d", faults, dirtyPages);
    return 0;
}
`,
        cases: [
          ["4 5 0 1 1 1 0 2 1 3 0 2", "3 2"],
          ["4 4 0 0 0 1 0 0 0 2", "3 0"],
          ["4 4 1 0 1 0 0 0 1 1", "2 2"],
        ],
      },
    ],
  },
  {
    id: "os-u12",
    subject: "OS",
    folder: OS_STAGE,
    language: "c",
    knowledgeId: "os.memory.multilevel-paging",
    items: [
      {
        title: "二级页表逻辑地址三段位宽划分",
        question: "32 位虚址、4KB 页、4B 页表项下，一级页号、二级页号与页内偏移各占几位？",
        right: "10 10 12",
        wrong: "12 10 10",
        anchor: "int l2Bits = offBits - pteBits;",
        why: "一页可存 2^(offBits - pteBits) 个页表项，故二级页号占 offBits - pteBits 位，剩余高 vaBits - offBits - l2Bits 位归页目录（一级页号）。",
        task: "把页表项大小从 4B 改为 8B，或把页大小改为 1KB，核对三段位宽变化。",
        word: "while",
        code: String.raw`#include <stdio.h>

static int log2i(int x) {
    int r = 0;
    while (x > 1) {
        x >>= 1;
        r++;
    }
    return r;
}

int main(void) {
    int vaBits, pageKB, pteBytes;
    if (scanf("%d%d%d", &vaBits, &pageKB, &pteBytes) != 3) return 1;
    int offBits = 10 + log2i(pageKB);
    int pteBits = log2i(pteBytes);
    int l2Bits = offBits - pteBits;
    int l1Bits = vaBits - offBits - l2Bits;
    printf("%d %d %d", l1Bits, l2Bits, offBits);
    return 0;
}
`,
        cases: [
          ["32 4 4", "10 10 12"],
          ["32 4 8", "11 9 12"],
          ["32 1 4", "14 8 10"],
        ],
      },
      {
        title: "多级页表最少级数与顶级页号位宽计算",
        question: "48 位虚址、4KB 页（偏移 12 位）、8B 页表项（3 位），顶级页表不超过 1 页至少要几级？",
        right: "4 9",
        wrong: "3 12",
        anchor: "int levels = (vpnBits + perLevel - 1) / perLevel;",
        why: "每级页表至多覆盖 perLevel = offBits - pteBits 位虚页号；向上取整 ceil(vpnBits / perLevel) 即所需最少级数，余下位宽归顶级页表。",
        task: "测试 32 位 4KB 4B（2 级）与 32 位 1KB 4B（3 级，顶级 6 位），熟记向上取整公式。",
        word: "int",
        code: String.raw`#include <stdio.h>

int main(void) {
    int vaBits, offBits, pteBits;
    if (scanf("%d%d%d", &vaBits, &offBits, &pteBits) != 3) return 1;
    int vpnBits = vaBits - offBits;
    int perLevel = offBits - pteBits;
    if (vpnBits <= 0 || perLevel <= 0) return 1;
    int levels = (vpnBits + perLevel - 1) / perLevel;
    int topBits = vpnBits - (levels - 1) * perLevel;
    printf("%d %d", levels, topBits);
    return 0;
}
`,
        cases: [
          ["48 12 3", "4 9"],
          ["32 12 2", "2 10"],
          ["32 10 2", "3 6"],
        ],
      },
      {
        title: "二级页表地址拆解与二级页表项物理地址定位",
        question: "10-10-12 二级分页、二级页表在 5 号框、PTE 占 4B，虚址 00402018H 对应的二级页表项物理地址是多少？",
        right: "5008",
        wrong: "5002",
        anchor: "unsigned pteAddr = (ptFrame << offBits) + p2 * pteBytes;",
        why: "先按位拆分出一级页号 p1、二级页号 p2 和页内偏移 off；二级页表首址为 ptFrame << offBits，加上表内偏移 p2 * pteBytes 即该二级页表项的物理地址。",
        task: "改输入为 00805ABC（3 号框、4B）与 9-12 划分（8 号框、8B），手算验证表内字节偏移。",
        word: "scanf",
        code: String.raw`#include <stdio.h>

int main(void) {
    int l2Bits, offBits;
    unsigned va, ptFrame, pteBytes;
    if (scanf("%d%d%x%x%u", &l2Bits, &offBits, &va, &ptFrame, &pteBytes) != 5) return 1;
    unsigned offMask = (1u << offBits) - 1u;
    unsigned l2Mask = (1u << l2Bits) - 1u;
    unsigned off = va & offMask;
    unsigned p2 = (va >> offBits) & l2Mask;
    unsigned p1 = va >> (l2Bits + offBits);
    unsigned pteAddr = (ptFrame << offBits) + p2 * pteBytes;
    printf("%X %X %X %X", p1, p2, off, pteAddr);
    return 0;
}
`,
        cases: [
          ["10 12 00402018 5 4", "1 2 18 5008"],
          ["10 12 00805ABC 3 4", "2 5 ABC 3014"],
          ["9 12 0020100F 8 8", "1 1 F 8008"],
        ],
      },
      {
        title: "二级页表稀疏进程占框数与空间节省计算",
        question: "32 位 4KB 页 4B 项，进程仅访问虚页 0、1、1023、1048575，单级与二级页表各占多少页框？",
        right: "1024 3 1021",
        wrong: "1024 5 1019",
        anchor: "int twoLevel = 1 + distinctL1;",
        why: "单级页表必须为全部虚页连续分配 1024 个页框；二级页表仅需 1 个页目录框，加上去重后的不同一级页号对应的二级页表框数。",
        task: "把访问虚页改为都在同一一级页号下（0 500 1000），观察二级页表仅占 2 框。",
        word: "for",
        code: String.raw`#include <stdio.h>

int main(void) {
    int pageKB, pteBytes, totalPages, n;
    if (scanf("%d%d%d%d", &pageKB, &pteBytes, &totalPages, &n) != 4) return 1;
    int perPage = (pageKB * 1024) / pteBytes;
    int singleFrames = (totalPages + perPage - 1) / perPage;
    int l1List[64], distinctL1 = 0;
    for (int i = 0; i < n; i++) {
        int vpn;
        if (scanf("%d", &vpn) != 1) return 1;
        int l1 = vpn / perPage;
        int seen = 0;
        for (int j = 0; j < distinctL1; j++) {
            if (l1List[j] == l1) seen = 1;
        }
        if (!seen && distinctL1 < 64) l1List[distinctL1++] = l1;
    }
    int twoLevel = 1 + distinctL1;
    int saved = singleFrames - twoLevel;
    printf("%d %d %d", singleFrames, twoLevel, saved);
    return 0;
}
`,
        cases: [
          ["4 4 1048576 4 0 1 1023 1048575", "1024 3 1021"],
          ["4 4 1048576 3 0 500 1000", "1024 2 1022"],
          ["4 4 4096 3 0 1024 2048", "4 4 0"],
        ],
      },
      {
        title: "多级页表访存次数与快表加速 EAT 对比",
        question: "4 级页表无快表需访存几次？若查快表 10ns、访存 100ns、快表命中率 95%（串行），EAT 是多少？",
        right: "5 130.00",
        wrong: "4 120.00",
        anchor: "double eat = tlb + (1.0 + (1.0 - h) * levels) * mem;",
        why: "L 级页表无快表每次取数需访存 L+1 次（L 次查表 + 1 次读数据）；配合高命中率 TLB 后，未命中惩罚 (1-h)*L*mem 被大幅压缩。",
        task: "比较 2 级 90% 命中率与 4 级 95% 命中率的 EAT，理解为何 x86-64 必须依赖 TLB。",
        word: "return",
        code: String.raw`#include <stdio.h>

int main(void) {
    int levels, tlb, mem, hitPct;
    if (scanf("%d%d%d%d", &levels, &tlb, &mem, &hitPct) != 4 || levels < 1) return 1;
    int noTlbAccess = levels + 1;
    double h = hitPct / 100.0;
    double eat = tlb + (1.0 + (1.0 - h) * levels) * mem;
    printf("%d %.2f", noTlbAccess, eat);
    return 0;
}
`,
        cases: [
          ["4 10 100 95", "5 130.00"],
          ["2 10 100 90", "3 130.00"],
          ["3 20 100 80", "4 180.00"],
        ],
      },
    ],
  },
  {
    id: "os-u13",
    subject: "OS",
    folder: OS_STAGE,
    language: "c",
    knowledgeId: "os.mem.segmentation",
    items: [
      {
        title: "基本分段地址变换与段号/段长双重越界检测",
        question: "1 号段基址 2200、段长 300，访问段内偏移 300 合法还是越界？",
        right: "ERR_OFF",
        wrong: "2500",
        anchor: "if (off < 0 || off >= limit[seg])",
        why: "分段先校验段号 seg >= n（段号越界），再校验段内偏移 off >= limit[seg]（合法偏移仅 0..limit-1，等于段长即越界！）。",
        task: "测试偏移 250（合法）、偏移 300（边界越界）与段号 3（段号越界）。",
        word: "if",
        code: String.raw`#include <stdio.h>

int main(void) {
    int n;
    if (scanf("%d", &n) != 1 || n <= 0 || n > 32) return 1;
    int base[32], limit[32];
    for (int i = 0; i < n; i++) {
        if (scanf("%d%d", &base[i], &limit[i]) != 2) return 1;
    }
    int seg, off;
    if (scanf("%d%d", &seg, &off) != 2) return 1;
    if (seg < 0 || seg >= n) {
        printf("ERR_SEG");
    } else if (off < 0 || off >= limit[seg]) {
        printf("ERR_OFF");
    } else {
        printf("%d", base[seg] + off);
    }
    return 0;
}
`,
        cases: [
          ["3 1000 500 2200 300 4000 800 1 300", "ERR_OFF"],
          ["3 1000 500 2200 300 4000 800 1 250", "2450"],
          ["3 1000 500 2200 300 4000 800 3 10", "ERR_SEG"],
        ],
      },
      {
        title: "分段读/写/执行权限位保护校验",
        question: "代码段权限为 R+X(5)，向其偏移 100 执行写操作(2)会输出什么？",
        right: "ERR_PERM",
        wrong: "1100",
        anchor: "else if ((segs[seg].perm & opBit) == 0)",
        why: "分段按逻辑模块划分，天然支持按段赋予读(4)/写(2)/执行(1)权限；越界校验通过后须按位与检查操作位是否被允许。",
        task: "把操作位从 2（写）改为 1（执行），验证代码段允许执行并返回物理地址 1100。",
        word: "struct",
        code: String.raw`#include <stdio.h>

struct Segment {
    int base;
    int limit;
    int perm;
};

int main(void) {
    int n;
    if (scanf("%d", &n) != 1 || n <= 0 || n > 32) return 1;
    struct Segment segs[32];
    for (int i = 0; i < n; i++) {
        if (scanf("%d%d%d", &segs[i].base, &segs[i].limit, &segs[i].perm) != 3) return 1;
    }
    int seg, off, opBit;
    if (scanf("%d%d%d", &seg, &off, &opBit) != 3) return 1;
    if (seg < 0 || seg >= n) {
        printf("ERR_SEG");
    } else if (off < 0 || off >= segs[seg].limit) {
        printf("ERR_OFF");
    } else if ((segs[seg].perm & opBit) == 0) {
        printf("ERR_PERM");
    } else {
        printf("%d", segs[seg].base + off);
    }
    return 0;
}
`,
        cases: [
          ["3 1000 400 5 2000 600 6 3000 200 4 0 100 2", "ERR_PERM"],
          ["3 1000 400 5 2000 600 6 3000 200 4 0 100 1", "1100"],
          ["3 1000 400 5 2000 600 6 3000 200 4 1 599 2", "2599"],
        ],
      },
      {
        title: "段页式三级地址变换与段/页/偏移越界检测",
        question: "页长 1024B，段 0 含 3 页 [5, 9, 2]，段页式地址 (0, 2, 100) 的页框号与物理地址是多少？",
        right: "2 2148",
        wrong: "9 9316",
        anchor: "int fr = frames[st[seg].ptOff + page];",
        why: "段页式逻辑地址为 (段号, 页号, 页内偏移)：依次校验段号 < 段表长、页号 < 该段页表长、偏移 < 页长，再查该段页表取出页框号合成物理地址。",
        task: "测试段 1 的 2 号页（触发 ERR_PAGE）以及页内偏移 1024（触发 ERR_OFF）。",
        word: "typedef",
        code: String.raw`#include <stdio.h>

typedef struct {
    int ptLen;
    int ptOff;
} SegEntry;

int main(void) {
    int pageSize, segCnt;
    if (scanf("%d%d", &pageSize, &segCnt) != 2 || pageSize <= 0 || segCnt <= 0 || segCnt > 16) return 1;
    SegEntry st[16];
    int totalPtes = 0;
    for (int i = 0; i < segCnt; i++) {
        if (scanf("%d%d", &st[i].ptLen, &st[i].ptOff) != 2) return 1;
        if (st[i].ptOff + st[i].ptLen > totalPtes) totalPtes = st[i].ptOff + st[i].ptLen;
    }
    int frames[128];
    for (int i = 0; i < totalPtes; i++) {
        if (scanf("%d", &frames[i]) != 1) return 1;
    }
    int seg, page, off;
    if (scanf("%d%d%d", &seg, &page, &off) != 3) return 1;
    if (seg < 0 || seg >= segCnt) {
        printf("ERR_SEG");
    } else if (page < 0 || page >= st[seg].ptLen) {
        printf("ERR_PAGE");
    } else if (off < 0 || off >= pageSize) {
        printf("ERR_OFF");
    } else {
        int fr = frames[st[seg].ptOff + page];
        printf("%d %d", fr, fr * pageSize + off);
    }
    return 0;
}
`,
        cases: [
          ["1024 2 3 0 2 3 5 9 2 7 4 0 2 100", "2 2148"],
          ["1024 2 3 0 2 3 5 9 2 7 4 1 2 50", "ERR_PAGE"],
          ["1024 2 3 0 2 3 5 9 2 7 4 1 1 1024", "ERR_OFF"],
        ],
      },
      {
        title: "段页式与纯分页内部碎片字节数对比",
        question: "页长 4096B，3 个段大小为 5000B、1000B、4096B，段页式共占几页、内部碎片共多少字节？",
        right: "4 6288",
        wrong: "3 2192",
        anchor: "int p = (sz + pageSize - 1) / pageSize;",
        why: "纯分页只在进程末尾产生至多 1 页内部碎片；段页式每个段独立按页分配，因此每个段的最后一页都可能产生内部碎片。",
        task: "输入 4 个 100B 的小段（4096 4 100 100 100 100），观察段越多内部碎片越显著。",
        word: "for",
        code: String.raw`#include <stdio.h>

int main(void) {
    int pageSize, n;
    if (scanf("%d%d", &pageSize, &n) != 2 || pageSize <= 0 || n <= 0) return 1;
    int segPages = 0, segFrag = 0, totalSize = 0;
    for (int i = 0; i < n; i++) {
        int sz;
        if (scanf("%d", &sz) != 1 || sz < 0) return 1;
        totalSize += sz;
        int p = (sz + pageSize - 1) / pageSize;
        segPages += p;
        segFrag += p * pageSize - sz;
    }
    int pagePages = (totalSize + pageSize - 1) / pageSize;
    int pageFrag = pagePages * pageSize - totalSize;
    printf("%d %d %d %d", segPages, segFrag, pagePages, pageFrag);
    return 0;
}
`,
        cases: [
          ["4096 3 5000 1000 4096", "4 6288 3 2192"],
          ["1024 3 1024 2048 1024", "4 0 4 0"],
          ["4096 4 100 100 100 100", "4 15984 1 3696"],
        ],
      },
      {
        title: "分页、分段与段页式访存次数及 EAT 对照",
        question: "段页式（无快表访存 3 次）在查快表 10ns、访存 100ns、快表命中率 80%（串行）下 EAT 是多少？",
        right: "3 150.00",
        wrong: "2 130.00",
        anchor: "int missMem = (mode == 3) ? 3 : 2;",
        why: "无快表时单级分页与基本分段各访存 2 次，段页式须依次查段表、页表再取数据共访存 3 次；快表命中则均只需 1 次主存访问。",
        task: "把 mode 从 3（段页式）改为 2（分段），再把命中率改为 0 观察纯慢表访存耗时。",
        word: "int",
        code: String.raw`#include <stdio.h>

int main(void) {
    int mode, tlb, mem, hitPct;
    if (scanf("%d%d%d%d", &mode, &tlb, &mem, &hitPct) != 4) return 1;
    int missMem = (mode == 3) ? 3 : 2;
    double h = hitPct / 100.0;
    double eat = h * (tlb + mem) + (1.0 - h) * (tlb + missMem * mem);
    printf("%d %.2f", missMem, eat);
    return 0;
}
`,
        cases: [
          ["3 10 100 80", "3 150.00"],
          ["2 10 100 80", "2 130.00"],
          ["3 10 100 0", "3 310.00"],
        ],
      },
    ],
  },
  {
    id: "os-u14",
    subject: "OS",
    folder: OS_STAGE,
    language: "c",
    knowledgeId: "os.vm.opt_fifo",
    items: [
      {
        title: "FIFO 先进先出置换缺页次数与置换次数统计",
        question: "3 个物理块下，序列 7 0 1 2 0 3 0 4 2 3 0 3 用 FIFO 的缺页次数与置换次数各是多少？",
        right: "10 7",
        wrong: "10 10",
        anchor: "fr[head] = x; head = (head + 1) % cap; replaces++;",
        why: "装入空闲物理块只计缺页、不计置换；物理块满后再缺页才按循环队首指针淘汰最早进入的页，并同时累加缺页与置换次数。",
        task: "把输入改为 Belady 序列在 3 块与 4 块下的用例，观察置换次数相同但缺页次数反而上升。",
        word: "for",
        code: String.raw`#include <stdio.h>

int main(void) {
    int cap, n;
    if (scanf("%d%d", &cap, &n) != 2 || cap <= 0 || cap > 32 || n <= 0) return 1;
    int fr[32], used = 0, head = 0, faults = 0, replaces = 0;
    for (int i = 0; i < n; i++) {
        int x, hit = 0;
        if (scanf("%d", &x) != 1) return 1;
        for (int j = 0; j < used; j++) {
            if (fr[j] == x) { hit = 1; break; }
        }
        if (!hit) {
            faults++;
            if (used < cap) {
                fr[used++] = x;
            } else {
                fr[head] = x; head = (head + 1) % cap; replaces++;
            }
        }
    }
    printf("%d %d", faults, replaces);
    return 0;
}
`,
        cases: [
          ["3 12 7 0 1 2 0 3 0 4 2 3 0 3", "10 7"],
          ["3 12 1 2 3 4 1 2 5 1 2 3 4 5", "9 6"],
          ["4 12 1 2 3 4 1 2 5 1 2 3 4 5", "10 6"],
        ],
      },
      {
        title: "FIFO 异常实测：Belady 现象自动判定",
        question: "序列 1 2 3 4 1 2 5 1 2 3 4 5 在 FIFO 下物理块从 3 增至 4，缺页数如何变化？",
        right: "9 10 1",
        wrong: "9 8 0",
        anchor: "int belady = (f2 > f1);",
        why: "FIFO 不满足栈式算法包含性，增加物理块后可能打乱淘汰节奏，导致缺页数不降反升（Belady 异常：3 块缺 9 次，4 块反缺 10 次）。",
        task: "换用序列 7 0 1 2 0 3 0 4 2 3 0 3 验证无异常（10 7 0），再测试重编号 Belady 序列。",
        word: "int",
        code: String.raw`#include <stdio.h>

static int fifoFaults(const int *seq, int n, int cap) {
    int fr[32], used = 0, head = 0, faults = 0;
    for (int i = 0; i < n; i++) {
        int x = seq[i], hit = 0;
        for (int j = 0; j < used; j++) {
            if (fr[j] == x) { hit = 1; break; }
        }
        if (!hit) {
            faults++;
            if (used < cap) fr[used++] = x;
            else { fr[head] = x; head = (head + 1) % cap; }
        }
    }
    return faults;
}

int main(void) {
    int cap, n, seq[64];
    if (scanf("%d%d", &cap, &n) != 2 || cap <= 0 || cap >= 32 || n <= 0 || n > 64) return 1;
    for (int i = 0; i < n; i++) {
        if (scanf("%d", &seq[i]) != 1) return 1;
    }
    int f1 = fifoFaults(seq, n, cap);
    int f2 = fifoFaults(seq, n, cap + 1);
    int belady = (f2 > f1);
    printf("%d %d %d", f1, f2, belady);
    return 0;
}
`,
        cases: [
          ["3 12 1 2 3 4 1 2 5 1 2 3 4 5", "9 10 1"],
          ["3 12 7 0 1 2 0 3 0 4 2 3 0 3", "10 7 0"],
          ["3 12 3 2 1 0 3 2 4 3 2 1 0 4", "9 10 1"],
        ],
      },
      {
        title: "OPT 最佳置换算法缺页次数与置换次数模拟",
        question: "3 个物理块下，序列 7 0 1 2 0 3 0 4 2 3 0 3 用 OPT 的缺页次数与置换次数各是多少？",
        right: "7 4",
        wrong: "9 6",
        anchor: "if (nextUse > farthest) { farthest = nextUse; victim = j; }",
        why: "OPT 每次淘汰未来最长时间不再访问（或永不再访问，nextUse=n）的驻留页，理论上达到最低缺页率且永不出现 Belady 异常。",
        task: "对 Belady 序列分别用 3 块与 4 块运行 OPT，确认缺页数从 7 单调降至 6。",
        word: "for",
        code: String.raw`#include <stdio.h>

int main(void) {
    int cap, n, seq[64];
    if (scanf("%d%d", &cap, &n) != 2 || cap <= 0 || cap > 32 || n <= 0 || n > 64) return 1;
    for (int i = 0; i < n; i++) {
        if (scanf("%d", &seq[i]) != 1) return 1;
    }
    int fr[32], used = 0, faults = 0, replaces = 0;
    for (int i = 0; i < n; i++) {
        int x = seq[i], hit = 0;
        for (int j = 0; j < used; j++) {
            if (fr[j] == x) { hit = 1; break; }
        }
        if (!hit) {
            faults++;
            if (used < cap) {
                fr[used++] = x;
            } else {
                int victim = 0, farthest = -1;
                for (int j = 0; j < cap; j++) {
                    int nextUse = n;
                    for (int k = i + 1; k < n; k++) {
                        if (seq[k] == fr[j]) { nextUse = k; break; }
                    }
                    if (nextUse > farthest) { farthest = nextUse; victim = j; }
                }
                fr[victim] = x;
                replaces++;
            }
        }
    }
    printf("%d %d", faults, replaces);
    return 0;
}
`,
        cases: [
          ["3 12 7 0 1 2 0 3 0 4 2 3 0 3", "7 4"],
          ["3 12 1 2 3 4 1 2 5 1 2 3 4 5", "7 4"],
          ["4 12 1 2 3 4 1 2 5 1 2 3 4 5", "6 2"],
        ],
      },
      {
        title: "OPT 淘汰决策追踪（输出历次被换出页号）",
        question: "3 个物理块下，访问 1 2 3 4 2 1 5 2 1 时 OPT 依次淘汰哪两个页面？",
        right: "3 4",
        wrong: "1 2",
        anchor: "evicted[evCnt++] = fr[victim];",
        why: "访问 4 时，驻留页 1、2 很快会被再次使用而 3 永不再用，故换出 3；访问 5 时，4 永不再用而 1、2 仍会被访问，故换出 4。",
        task: "把输入换成 4 块 5 次访问（无置换）验证输出 NONE，再追踪经典 12 步序列的淘汰名单。",
        word: "if",
        code: String.raw`#include <stdio.h>

int main(void) {
    int cap, n, seq[64];
    if (scanf("%d%d", &cap, &n) != 2 || cap <= 0 || cap > 32 || n <= 0 || n > 64) return 1;
    for (int i = 0; i < n; i++) {
        if (scanf("%d", &seq[i]) != 1) return 1;
    }
    int fr[32], used = 0, evicted[64], evCnt = 0;
    for (int i = 0; i < n; i++) {
        int x = seq[i], hit = 0;
        for (int j = 0; j < used; j++) {
            if (fr[j] == x) { hit = 1; break; }
        }
        if (!hit) {
            if (used < cap) {
                fr[used++] = x;
            } else {
                int victim = 0, farthest = -1;
                for (int j = 0; j < cap; j++) {
                    int nextUse = n;
                    for (int k = i + 1; k < n; k++) {
                        if (seq[k] == fr[j]) { nextUse = k; break; }
                    }
                    if (nextUse > farthest) { farthest = nextUse; victim = j; }
                }
                evicted[evCnt++] = fr[victim];
                fr[victim] = x;
            }
        }
    }
    if (evCnt == 0) {
        printf("NONE");
    } else {
        for (int i = 0; i < evCnt; i++) {
            printf("%s%d", i ? " " : "", evicted[i]);
        }
    }
    return 0;
}
`,
        cases: [
          ["3 9 1 2 3 4 2 1 5 2 1", "3 4"],
          ["3 12 7 0 1 2 0 3 0 4 2 3 0 3", "7 1 0 2"],
          ["4 5 1 2 3 2 1", "NONE"],
        ],
      },
      {
        title: "OPT 与 FIFO 缺页差距及最优下界对比",
        question: "4 个物理块下，Belady 序列用 OPT 与 FIFO 的缺页次数相差几次？",
        right: "4",
        wrong: "2",
        anchor: "printf(\"%d %d %d\", optF, fifoF, fifoF - optF);",
        why: "OPT 给出给定页框数下的理论缺页下界，永远满足 optF <= fifoF；在 4 块 Belady 序列上，FIFO 反常增至 10 次而 OPT 降至 6 次，差距拉大到 4 次。",
        task: "比较 Belady 序列在 3 块（gap=2）与 4 块（gap=4）下两种算法的差距变化。",
        word: "return",
        code: String.raw`#include <stdio.h>

static int runOpt(const int *seq, int n, int cap) {
    int fr[32], used = 0, faults = 0;
    for (int i = 0; i < n; i++) {
        int x = seq[i], hit = 0;
        for (int j = 0; j < used; j++) if (fr[j] == x) { hit = 1; break; }
        if (!hit) {
            faults++;
            if (used < cap) fr[used++] = x;
            else {
                int v = 0, far = -1;
                for (int j = 0; j < cap; j++) {
                    int nxt = n;
                    for (int k = i + 1; k < n; k++) if (seq[k] == fr[j]) { nxt = k; break; }
                    if (nxt > far) { far = nxt; v = j; }
                }
                fr[v] = x;
            }
        }
    }
    return faults;
}

static int runFifo(const int *seq, int n, int cap) {
    int fr[32], used = 0, head = 0, faults = 0;
    for (int i = 0; i < n; i++) {
        int x = seq[i], hit = 0;
        for (int j = 0; j < used; j++) if (fr[j] == x) { hit = 1; break; }
        if (!hit) {
            faults++;
            if (used < cap) fr[used++] = x;
            else { fr[head] = x; head = (head + 1) % cap; }
        }
    }
    return faults;
}

int main(void) {
    int cap, n, seq[64];
    if (scanf("%d%d", &cap, &n) != 2 || cap <= 0 || cap > 32 || n <= 0 || n > 64) return 1;
    for (int i = 0; i < n; i++) if (scanf("%d", &seq[i]) != 1) return 1;
    int optF = runOpt(seq, n, cap);
    int fifoF = runFifo(seq, n, cap);
    printf("%d %d %d", optF, fifoF, fifoF - optF);
    return 0;
}
`,
        cases: [
          ["4 12 1 2 3 4 1 2 5 1 2 3 4 5", "6 10 4"],
          ["3 12 7 0 1 2 0 3 0 4 2 3 0 3", "7 10 3"],
          ["3 12 1 2 3 4 1 2 5 1 2 3 4 5", "7 9 2"],
        ],
      },
    ],
  },
  {
    id: "os-u15",
    subject: "OS",
    folder: OS_STAGE,
    language: "c",
    knowledgeId: "os.vm.lru",
    items: [
      {
        title: "LRU 最近最久未使用置换（时间戳法）",
        question: "3 个物理块下，序列 7 0 1 2 0 3 0 4 2 3 0 3 用 LRU 的缺页次数与置换次数各是多少？",
        right: "9 6",
        wrong: "10 7",
        anchor: "if (lastUsed[j] < lastUsed[victim]) victim = j;",
        why: "LRU 用过去局部性预测未来：每次命中都把该页时间戳更新为当前步号 i；缺页且满框时淘汰 lastUsed 最小的页。",
        task: "对 Belady 序列分别用 3 块与 4 块测试 LRU，确认 4 块缺页数（8）严格小于 3 块（10）。",
        word: "for",
        code: String.raw`#include <stdio.h>

int main(void) {
    int cap, n;
    if (scanf("%d%d", &cap, &n) != 2 || cap <= 0 || cap > 32 || n <= 0) return 1;
    int fr[32], lastUsed[32], used = 0, faults = 0, replaces = 0;
    for (int i = 0; i < n; i++) {
        int x, pos = -1;
        if (scanf("%d", &x) != 1) return 1;
        for (int j = 0; j < used; j++) {
            if (fr[j] == x) { pos = j; break; }
        }
        if (pos >= 0) {
            lastUsed[pos] = i;
        } else {
            faults++;
            if (used < cap) {
                fr[used] = x;
                lastUsed[used] = i;
                used++;
            } else {
                int victim = 0;
                for (int j = 1; j < cap; j++) {
                    if (lastUsed[j] < lastUsed[victim]) victim = j;
                }
                fr[victim] = x;
                lastUsed[victim] = i;
                replaces++;
            }
        }
    }
    printf("%d %d", faults, replaces);
    return 0;
}
`,
        cases: [
          ["3 12 7 0 1 2 0 3 0 4 2 3 0 3", "9 6"],
          ["3 12 1 2 3 4 1 2 5 1 2 3 4 5", "10 7"],
          ["4 12 1 2 3 4 1 2 5 1 2 3 4 5", "8 4"],
        ],
      },
      {
        title: "LRU 栈式包含性验证与无 Belady 异常实测",
        question: "在 Belady 经典序列下，LRU 从 3 块增至 4 块时的缺页数与包含性违例数是多少？",
        right: "10 8 0",
        wrong: "9 10 1",
        anchor: "if (!foundInBig) violations++;",
        why: "LRU 是栈式算法：任意时刻 m 块驻留集恒为 m+1 块驻留集的子集（包含性违例恒为 0），因此绝不发生 Belady 异常。",
        task: "换用 2 块升 3 块的循环序列（2 8 1 2 3 1 2 4 1 2），观察缺页数减半且违例数仍为 0。",
        word: "while",
        code: String.raw`#include <stdio.h>

static int stepLru(int *fr, int *lu, int *used, int cap, int x, int t) {
    for (int j = 0; j < *used; j++) {
        if (fr[j] == x) { lu[j] = t; return 0; }
    }
    if (*used < cap) {
        fr[*used] = x; lu[*used] = t; (*used)++;
    } else {
        int v = 0;
        for (int j = 1; j < cap; j++) if (lu[j] < lu[v]) v = j;
        fr[v] = x; lu[v] = t;
    }
    return 1;
}

int main(void) {
    int cap, n;
    if (scanf("%d%d", &cap, &n) != 2 || cap <= 0 || cap >= 32 || n <= 0) return 1;
    int fA[32], lA[32], uA = 0, faultA = 0;
    int fB[32], lB[32], uB = 0, faultB = 0;
    int i = 0, violations = 0;
    while (i < n) {
        int x;
        if (scanf("%d", &x) != 1) return 1;
        faultA += stepLru(fA, lA, &uA, cap, x, i);
        faultB += stepLru(fB, lB, &uB, cap + 1, x, i);
        for (int j = 0; j < uA; j++) {
            int foundInBig = 0;
            for (int k = 0; k < uB; k++) if (fB[k] == fA[j]) foundInBig = 1;
            if (!foundInBig) violations++;
        }
        i++;
    }
    printf("%d %d %d", faultA, faultB, violations);
    return 0;
}
`,
        cases: [
          ["3 12 1 2 3 4 1 2 5 1 2 3 4 5", "10 8 0"],
          ["3 12 7 0 1 2 0 3 0 4 2 3 0 3", "9 6 0"],
          ["2 8 1 2 3 1 2 4 1 2", "8 4 0"],
        ],
      },
      {
        title: "简单 Clock（二次机会）置换与表针位置模拟",
        question: "3 物理块下访问 1 2 3 1 4 2 5 1，简单 Clock 的缺页次数、置换次数与最终表针位置是多少？",
        right: "6 3 2",
        wrong: "7 4 1",
        anchor: "ref[hand] = 0; hand = (hand + 1) % cap;",
        why: "命中仅置 A=1 不移动表针；缺页扫描时若 A=1 则清 0 并给二次机会、表针前移，遇到 A=0 则换入新页置 A=1 且表针指向下一框。",
        task: "用经典 12 步序列（7 0 1 2 0 3 0 4 2 3 0 3）运行简单 Clock，与 LRU 结果（9 6）对照。",
        word: "while",
        code: String.raw`#include <stdio.h>

int main(void) {
    int cap, n;
    if (scanf("%d%d", &cap, &n) != 2 || cap <= 0 || cap > 32 || n <= 0) return 1;
    int fr[32], ref[32], used = 0, hand = 0, faults = 0, replaces = 0;
    for (int i = 0; i < n; i++) {
        int x, pos = -1;
        if (scanf("%d", &x) != 1) return 1;
        for (int j = 0; j < used; j++) {
            if (fr[j] == x) { pos = j; break; }
        }
        if (pos >= 0) {
            ref[pos] = 1;
        } else {
            faults++;
            if (used < cap) {
                fr[used] = x; ref[used] = 1; used++;
            } else {
                while (ref[hand] == 1) {
                    ref[hand] = 0; hand = (hand + 1) % cap;
                }
                fr[hand] = x;
                ref[hand] = 1;
                hand = (hand + 1) % cap;
                replaces++;
            }
        }
    }
    printf("%d %d %d", faults, replaces, hand);
    return 0;
}
`,
        cases: [
          ["3 8 1 2 3 1 4 2 5 1", "6 3 2"],
          ["3 12 7 0 1 2 0 3 0 4 2 3 0 3", "9 6 1"],
          ["4 6 1 2 3 4 1 5", "5 1 1"],
        ],
      },
      {
        title: "改进型 Clock (A, M) 四轮扫描淘汰决策器",
        question: "4 个页框 (A,M) 依次为 (1,1),(1,0),(0,1),(1,1)、表针从 0 出发，改进型 Clock 第几轮淘汰哪一页？",
        right: "30 2 7",
        wrong: "20 3 10",
        anchor: "if (round == 2) a[idx] = 0;",
        why: "第 1 轮找 (0,0) 不改 A；第 2 轮找 (0,1) 且将跳过页的 A 清 0；第 3 轮找 (0,0)（原 (1,0)）；第 4 轮找 (0,1)（原 (1,1)），最多 4 轮必选中。",
        task: "把所有页的 A 都设为 1（第 2 个用例），观察第 2 轮清 A 后在第 3 轮优先淘汰未修改页 20。",
        word: "for",
        code: String.raw`#include <stdio.h>

int main(void) {
    int cap, hand;
    if (scanf("%d%d", &cap, &hand) != 2 || cap <= 0 || cap > 32) return 1;
    int pg[32], a[32], m[32];
    for (int i = 0; i < cap; i++) {
        if (scanf("%d%d%d", &pg[i], &a[i], &m[i]) != 3) return 1;
    }
    int checks = 0;
    for (int round = 1; round <= 4; round++) {
        int wantM = (round == 1 || round == 3) ? 0 : 1;
        for (int step = 0; step < cap; step++) {
            int idx = (hand + step) % cap;
            checks++;
            if (a[idx] == 0 && m[idx] == wantM) {
                printf("%d %d %d", pg[idx], round, checks);
                return 0;
            }
            if (round == 2) a[idx] = 0;
        }
    }
    return 1;
}
`,
        cases: [
          ["4 0 10 1 1 20 1 0 30 0 1 40 1 1", "30 2 7"],
          ["4 0 10 1 1 20 1 0 30 1 1 40 1 0", "20 3 10"],
          ["4 1 10 0 0 20 1 1 30 1 0 40 0 1", "10 1 4"],
        ],
      },
      {
        title: "改进型 Clock 完整序列模拟与脏页写回统计",
        question: "3 物理块下依次执行 W1 R2 R3 R4 W2 R5，改进型 Clock 的缺页次数与脏页写回磁盘次数各是多少？",
        right: "6 1",
        wrong: "6 2",
        anchor: "if (sl[v].m) writebacks++;",
        why: "改进型 Clock 优先淘汰未修改页 (M=0) 以节省昂贵的磁盘写回 I/O；仅当淘汰页 M=1 时才产生一次磁盘写回。",
        task: "把前三次访问全改为写操作（第 2 个用例），观察写回次数如何随脏页增多而上升。",
        word: "struct",
        code: String.raw`#include <stdio.h>

struct Slot {
    int page, a, m;
};

static int pickVictim(struct Slot *sl, int cap, int hand) {
    for (int round = 1; round <= 4; round++) {
        int wantM = (round == 1 || round == 3) ? 0 : 1;
        for (int step = 0; step < cap; step++) {
            int idx = (hand + step) % cap;
            if (sl[idx].a == 0 && sl[idx].m == wantM) return idx;
            if (round == 2) sl[idx].a = 0;
        }
    }
    return hand;
}

int main(void) {
    int cap, ops;
    if (scanf("%d%d", &cap, &ops) != 2 || cap <= 0 || cap > 32) return 1;
    struct Slot sl[32];
    int used = 0, hand = 0, faults = 0, writebacks = 0;
    for (int i = 0; i < ops; i++) {
        int op, p, pos = -1;
        if (scanf("%d%d", &op, &p) != 2) return 1;
        for (int j = 0; j < used; j++) if (sl[j].page == p) { pos = j; break; }
        if (pos >= 0) {
            sl[pos].a = 1;
            if (op == 1) sl[pos].m = 1;
        } else {
            faults++;
            if (used < cap) {
                sl[used].page = p; sl[used].a = 1; sl[used].m = op; used++;
            } else {
                int v = pickVictim(sl, cap, hand);
                if (sl[v].m) writebacks++;
                sl[v].page = p; sl[v].a = 1; sl[v].m = op;
                hand = (v + 1) % cap;
            }
        }
    }
    printf("%d %d", faults, writebacks);
    return 0;
}
`,
        cases: [
          ["3 6 1 1 0 2 0 3 0 4 1 2 0 5", "6 1"],
          ["3 5 1 1 1 2 1 3 0 4 0 5", "5 2"],
          ["3 5 0 1 0 2 0 3 0 4 0 5", "5 0"],
        ],
      },
    ],
  },
  {
    id: "os-u16",
    subject: "OS",
    folder: OS_STAGE,
    language: "c",
    knowledgeId: "os.memory.thrashing",
    items: [
      {
        title: "工作集窗口 W(t, Δ) 去重大小与页面集合统计",
        question: "序列 2 6 1 5 7 7 7 7 5 1 6 2、窗口 Δ=6，第 9 次访问时刻的工作集大小与页面集合是什么？",
        right: "2 5 7",
        wrong: "4 1 5 6 7",
        anchor: "int start = t - delta > 0 ? t - delta : 0;",
        why: "时刻 t（1 起始）的工作集 W(t, Δ) 是包含当前时刻在内最近 Δ 次页面访问的去重集合；第 9 次往前 6 步为 5,7,7,7,7,5，去重仅 2 页 {5, 7}。",
        task: "把查询时刻 t 从 9 改为 12（局部性切换阶段），观察工作集瞬间扩张至 5 页。",
        word: "for",
        code: String.raw`#include <stdio.h>

int main(void) {
    int delta, n, t;
    if (scanf("%d%d%d", &delta, &n, &t) != 3 || delta <= 0 || n <= 0 || n > 64 || t < 1 || t > n) return 1;
    int seq[64];
    for (int i = 0; i < n; i++) if (scanf("%d", &seq[i]) != 1) return 1;
    int present[100] = {0};
    int start = t - delta > 0 ? t - delta : 0;
    for (int i = start; i < t; i++) {
        if (seq[i] >= 0 && seq[i] < 100) present[seq[i]] = 1;
    }
    int wsSize = 0;
    for (int p = 0; p < 100; p++) if (present[p]) wsSize++;
    printf("%d", wsSize);
    for (int p = 0; p < 100; p++) {
        if (present[p]) printf(" %d", p);
    }
    return 0;
}
`,
        cases: [
          ["6 12 9 2 6 1 5 7 7 7 7 5 1 6 2", "2 5 7"],
          ["6 12 12 2 6 1 5 7 7 7 7 5 1 6 2", "5 1 2 5 6 7"],
          ["4 8 3 4 2 4 5 1 2 3 4", "2 2 4"],
        ],
      },
      {
        title: "全过程工作集峰值扫描与抖动风险判定",
        question: "窗口 Δ=5、分配 3 块，序列 1 2 1 2 1 3 4 5 6 5 4 3 的最大工作集与超载时刻数是多少？",
        right: "5 5 1",
        wrong: "4 3 1",
        anchor: "if (ws > frames) thrashSteps++;",
        why: "若某时刻工作集大小超过驻留集页框数（ws > frames），活跃页会反复换入换出引发抖动（颠簸）；一般驻留集须不小于工作集峰值。",
        task: "把可用页框增加到 4 且窗口设为 4（第 2 个用例），验证超载时刻数归零。",
        word: "if",
        code: String.raw`#include <stdio.h>

int main(void) {
    int delta, frames, n, seq[64];
    if (scanf("%d%d%d", &delta, &frames, &n) != 3 || delta <= 0 || frames <= 0 || n <= 0 || n > 64) return 1;
    for (int i = 0; i < n; i++) if (scanf("%d", &seq[i]) != 1) return 1;
    int maxWS = 0, thrashSteps = 0;
    for (int i = 0; i < n; i++) {
        int seen[100] = {0}, ws = 0;
        int start = i - delta + 1 > 0 ? i - delta + 1 : 0;
        for (int j = start; j <= i; j++) {
            if (!seen[seq[j]]) { seen[seq[j]] = 1; ws++; }
        }
        if (ws > maxWS) maxWS = ws;
        if (ws > frames) thrashSteps++;
    }
    printf("%d %d %d", maxWS, thrashSteps, maxWS > frames);
    return 0;
}
`,
        cases: [
          ["5 3 12 1 2 1 2 1 3 4 5 6 5 4 3", "5 5 1"],
          ["4 4 10 1 2 3 2 1 2 3 4 3 2", "4 0 0"],
          ["6 3 10 1 1 2 2 1 2 3 3 2 1", "3 0 0"],
        ],
      },
      {
        title: "多进程工作集总需求与低优先级挂起准入控制",
        question: "系统有 10 个物理块，4 个进程工作集依次为 3 4 3 2（优先级递减），防抖动至少挂起几个进程？",
        right: "1 3 10",
        wrong: "2 2 7",
        anchor: "while (sumWS > totalFrames && active > 0)",
        why: "当并发进程工作集之和 ΣD_i > 系统总可用块数 M 时，系统整体必然抖动；OS 按策略从低优先级起挂起进程并回收页框，直至 ΣD_i <= M。",
        task: "把 4 个进程工作集改为 4 4 4 3（总需求 15），验证需挂起 2 个进程才降至 8 块。",
        word: "while",
        code: String.raw`#include <stdio.h>

int main(void) {
    int totalFrames, n, ws[64];
    if (scanf("%d%d", &totalFrames, &n) != 2 || n <= 0 || n > 64) return 1;
    int sumWS = 0;
    for (int i = 0; i < n; i++) {
        if (scanf("%d", &ws[i]) != 1) return 1;
        sumWS += ws[i];
    }
    int active = n, suspended = 0;
    while (sumWS > totalFrames && active > 0) {
        active--;
        sumWS -= ws[active];
        suspended++;
    }
    printf("%d %d %d", suspended, active, sumWS);
    return 0;
}
`,
        cases: [
          ["10 4 3 4 3 2", "1 3 10"],
          ["10 4 4 4 4 3", "2 2 8"],
          ["12 3 3 4 5", "0 3 12"],
        ],
      },
      {
        title: "缺页率频率（PFF）驻留集动态增减模拟",
        question: "初始驻留集 4 块、上下限 20%/5%，4 个周期缺页率依次 30%、25%、10%、2%，最终驻留集是多少？",
        right: "5 2 1",
        wrong: "6 2 0",
        anchor: "if (faults * 100 > hiPct * accesses)",
        why: "PFF 监控缺页率：高于上限则增配物理块（上限 maxF），低于下限则回收物理块（下限 minF），落在上下限闭区间内则保持不变。",
        task: "测试处于下限 minF=2 时低于 5% 不再扣减，以及恰好等于下限 10% 时保持不变。",
        word: "else",
        code: String.raw`#include <stdio.h>

int main(void) {
    int cur, minF, maxF, hiPct, loPct, k;
    if (scanf("%d%d%d%d%d%d", &cur, &minF, &maxF, &hiPct, &loPct, &k) != 6) return 1;
    int incCnt = 0, decCnt = 0;
    for (int i = 0; i < k; i++) {
        int accesses, faults;
        if (scanf("%d%d", &accesses, &faults) != 2 || accesses <= 0) return 1;
        if (faults * 100 > hiPct * accesses) {
            if (cur < maxF) { cur++; incCnt++; }
        } else if (faults * 100 < loPct * accesses) {
            if (cur > minF) { cur--; decCnt++; }
        }
    }
    printf("%d %d %d", cur, incCnt, decCnt);
    return 0;
}
`,
        cases: [
          ["4 2 8 20 5 4 100 30 100 25 100 10 100 2", "5 2 1"],
          ["2 2 5 15 5 3 100 1 100 2 100 20", "3 1 0"],
          ["5 2 6 20 10 3 50 15 50 12 50 5", "6 1 0"],
        ],
      },
      {
        title: "固定局部置换与可变全局置换缺页对比",
        question: "共 4 个页框，P0 只访问 1 页而 P1 循环访问 3 页，固定局部（各 2 块）与全局 LRU 总缺页数各是多少？",
        right: "8 4",
        wrong: "4 4",
        anchor: "int key = pid * 1000 + page;",
        why: "固定局部（均分 2+2）让 P0 闲置 1 块而 P1 剧烈抖动（总缺 8 次）；全局 LRU 让 P1 借用空闲块降到 4 次。但若某进程顺序扫盘，全局置换反而会挤占邻进程页框！",
        task: "运行第 3 个用例（P0 顺序扫 5 页干扰 P1），亲眼对比局部隔离（7 次）优于全局（9 次）。",
        word: "struct",
        code: String.raw`#include <stdio.h>

struct LruBox {
    int key[32], lu[32], used, cap;
};

static int accessBox(struct LruBox *b, int key, int t) {
    for (int i = 0; i < b->used; i++) {
        if (b->key[i] == key) { b->lu[i] = t; return 0; }
    }
    if (b->used < b->cap) {
        b->key[b->used] = key; b->lu[b->used] = t; b->used++;
    } else {
        int v = 0;
        for (int i = 1; i < b->cap; i++) if (b->lu[i] < b->lu[v]) v = i;
        b->key[v] = key; b->lu[v] = t;
    }
    return 1;
}

int main(void) {
    int totalM, n;
    if (scanf("%d%d", &totalM, &n) != 2 || totalM < 2 || totalM > 32) return 1;
    struct LruBox p0 = {{0}, {0}, 0, totalM / 2};
    struct LruBox p1 = {{0}, {0}, 0, totalM - totalM / 2};
    struct LruBox gl = {{0}, {0}, 0, totalM};
    int localF = 0, globalF = 0;
    for (int i = 0; i < n; i++) {
        int pid, page;
        if (scanf("%d%d", &pid, &page) != 2) return 1;
        int key = pid * 1000 + page;
        localF += accessBox(pid == 0 ? &p0 : &p1, page, i);
        globalF += accessBox(&gl, key, i);
    }
    printf("%d %d", localF, globalF);
    return 0;
}
`,
        cases: [
          ["4 10 0 1 1 1 1 2 1 3 0 1 1 1 1 2 1 3 0 1 1 1", "8 4"],
          ["4 8 0 1 0 2 1 1 1 2 0 1 0 2 1 1 1 2", "4 4"],
          ["4 10 1 1 1 2 0 1 0 2 0 3 0 4 1 1 1 2 0 5 1 1", "7 9"],
        ],
      },
    ],
  },
  {
    id: "os-u17",
    subject: "OS",
    folder: OS_STAGE,
    language: "c",
    knowledgeId: "os.fs.inode",
    items: [
      {
        title: "UNIX 混合索引 inode 最大盘块数与最大文件大小",
        question: "盘块 4KB、块号 4B，含 10 直接 + 1 一级 + 1 二级（无三级）索引，最大文件占多少盘块、多少 KB？",
        right: "1049610 4198440",
        wrong: "1049610 1049610",
        anchor: "long long maxBlocks = d0 + d1 * k + d2 * k * k + d3 * k * k * k;",
        why: "每块可存 k = blockBytes / addrBytes 个块号；总块数为 直接 + 一级*k + 二级*k² + 三级*k³，再乘以每块 KB 数得最大文件容量（KB）。",
        task: "输入经典 UNIX V7 配置（1024B 块、4B 块号、10/1/1/1），核对 16843018 块（约 16GB）。",
        word: "int",
        code: String.raw`#include <stdio.h>

int main(void) {
    long long blockBytes, addrBytes, d0, d1, d2, d3;
    if (scanf("%lld%lld%lld%lld%lld%lld", &blockBytes, &addrBytes, &d0, &d1, &d2, &d3) != 6) return 1;
    if (addrBytes <= 0 || blockBytes < 1024) return 1;
    long long k = blockBytes / addrBytes;
    long long maxBlocks = d0 + d1 * k + d2 * k * k + d3 * k * k * k;
    long long maxKB = maxBlocks * (blockBytes / 1024);
    printf("%lld %lld", maxBlocks, maxKB);
    return 0;
}
`,
        cases: [
          ["4096 4 10 1 1 0", "1049610 4198440"],
          ["1024 4 10 1 1 1", "16843018 16843018"],
          ["1024 2 12 1 1 0", "262668 262668"],
        ],
      },
      {
        title: "逻辑字节偏移到混合索引层级与读盘次数定位",
        question: "盘块 1KB、块号 4B、10 直接项且 inode 已在内存，读偏移 12000B 处数据属于几号逻辑块、几级索引、需读盘几次？",
        right: "11 1 2",
        wrong: "11 0 1",
        anchor: "else if (blk < direct + k) { level = 1; reads = 2; }",
        why: "逻辑块号 blk = byteOff / blockBytes（0 起始）。inode 已在内存时：直接索引读盘 1 次（数据块），一级/二级/三级间址分别需读盘 2/3/4 次。",
        task: "把偏移量改为 300000（落入二级间址，读盘 3 次）和 9000（落入直接索引，读盘 1 次）。",
        word: "else",
        code: String.raw`#include <stdio.h>

int main(void) {
    long long blockBytes, addrBytes, direct, byteOff;
    if (scanf("%lld%lld%lld%lld", &blockBytes, &addrBytes, &direct, &byteOff) != 4) return 1;
    long long k = blockBytes / addrBytes;
    long long blk = byteOff / blockBytes;
    int level = -1, reads = 0;
    if (blk < direct) { level = 0; reads = 1; }
    else if (blk < direct + k) { level = 1; reads = 2; }
    else if (blk < direct + k + k * k) { level = 2; reads = 3; }
    else if (blk < direct + k + k * k + k * k * k) { level = 3; reads = 4; }
    printf("%lld %d %d", blk, level, reads);
    return 0;
}
`,
        cases: [
          ["1024 4 10 12000", "11 1 2"],
          ["1024 4 10 300000", "292 2 3"],
          ["1024 4 10 9000", "8 0 1"],
        ],
      },
      {
        title: "混合索引二级间址坐标 (一级项, 二级项) 计算",
        question: "每块含 256 个地址、10 直接项，逻辑块号 530 位于二级间址表第几项、下级表第几项？",
        right: "2 1 8",
        wrong: "2 2 18",
        anchor: "long long i1 = rem / k, i2 = rem % k;",
        why: "前 direct + k（即 266）块归直接与一级间址（0..265）；进入二级间址须先扣除 266 得相对偏移 rem = blk - 266，再按 k 除取商与余。",
        task: "测试临界点逻辑块号 265（一级间址末项 255）和 300（二级间址 0 号项第 34 项）。",
        word: "if",
        code: String.raw`#include <stdio.h>

int main(void) {
    long long k, direct, blk;
    if (scanf("%lld%lld%lld", &k, &direct, &blk) != 3 || k <= 0 || blk < 0) return 1;
    if (blk < direct) {
        printf("0 %lld -1", blk);
    } else if (blk < direct + k) {
        printf("1 %lld -1", blk - direct);
    } else {
        long long rem = blk - direct - k;
        long long i1 = rem / k, i2 = rem % k;
        printf("2 %lld %lld", i1, i2);
    }
    return 0;
}
`,
        cases: [
          ["256 10 530", "2 1 8"],
          ["256 10 300", "2 0 34"],
          ["256 10 265", "1 255 -1"],
        ],
      },
      {
        title: "FCB 与 inode 目录项分离前后平均读盘次数对比",
        question: "盘块 512B、完整 FCB 64B、分离目录项 8B、目录共 640 个文件，分离前后找文件并取属性平均各读盘几次？",
        right: "80 10 40.50 6.50",
        wrong: "80 10 40.50 5.50",
        anchor: "double avgSep = (entBlks + 1) / 2.0 + 1.0;",
        why: "分离前目录占 80 块，查找平均读 (80+1)/2 = 40.5 次；分离后目录仅占 10 块，查找平均读 5.5 次，但拿属性还须额外读 1 次该文件 inode，共 6.5 次！",
        task: "把盘块改为 4096B、256 个文件（第 3 个用例），确认目录缩至 1 块后分离共需 2.00 次读盘。",
        word: "printf",
        code: String.raw`#include <stdio.h>

int main(void) {
    int blockSize, fcbSize, entSize, files;
    if (scanf("%d%d%d%d", &blockSize, &fcbSize, &entSize, &files) != 4) return 1;
    int fcbPerBlk = blockSize / fcbSize;
    int entPerBlk = blockSize / entSize;
    int fcbBlks = (files + fcbPerBlk - 1) / fcbPerBlk;
    int entBlks = (files + entPerBlk - 1) / entPerBlk;
    double avgFcb = (fcbBlks + 1) / 2.0;
    double avgSep = (entBlks + 1) / 2.0 + 1.0;
    printf("%d %d %.2f %.2f", fcbBlks, entBlks, avgFcb, avgSep);
    return 0;
}
`,
        cases: [
          ["512 64 8 640", "80 10 40.50 6.50"],
          ["1024 64 16 512", "32 8 16.50 5.50"],
          ["4096 128 16 256", "8 1 4.50 2.00"],
        ],
      },
      {
        title: "绝对路径多级目录解析读写首块最小/最大读盘数",
        question: "根目录块已在内存，路径 /a/b/c.txt（3 层）各级目录各占 1 块，读 c.txt 首块最少/最多读盘几次？",
        right: "6 6",
        wrong: "4 4",
        anchor: "minReads += 1; maxReads += blks;",
        why: "在根目录找 a（已缓存 0 次）→ 读 a 的 inode(+1) → 读 a 目录块(+1) → 读 b 的 inode(+1) → 读 b 目录块(+1) → 读 c.txt 的 inode(+1) → 读首数据块(+1)，共 6 次。",
        task: "将 rootCached 改为 0、第 2 层目录占 2 块（第 2 个用例），区分最少（首块命中）与最多（末块命中）读盘数。",
        word: "for",
        code: String.raw`#include <stdio.h>

int main(void) {
    int depth, rootCached;
    if (scanf("%d%d", &depth, &rootCached) != 2 || depth <= 0 || depth > 16) return 1;
    int minReads = 0, maxReads = 0;
    for (int i = 0; i < depth; i++) {
        int blks;
        if (scanf("%d", &blks) != 1 || blks <= 0) return 1;
        if (!(i == 0 && rootCached)) {
            minReads += 1; maxReads += blks;
        }
        minReads += 1;
        maxReads += 1;
    }
    minReads += 1;
    maxReads += 1;
    printf("%d %d", minReads, maxReads);
    return 0;
}
`,
        cases: [
          ["3 1 1 1 1", "6 6"],
          ["2 0 1 2", "5 6"],
          ["1 1 1", "2 2"],
        ],
      },
    ],
  },
  {
    id: "os-u18",
    subject: "OS",
    folder: OS_STAGE,
    language: "c",
    knowledgeId: "os.io.disk_buffer",
    items: [
      {
        title: "空闲盘块位示图 0/1 起始编号双向坐标换算",
        question: "32 位字长的位示图，盘块号、字号、位号均从 1 开始编号，32 号盘块对应第几字第几位？",
        right: "1 32",
        wrong: "2 0",
        anchor: "int i = (b - base) / w + base;",
        why: "从 0 开始直接整除/取余；从 1 开始必须先减 1 再整除与取余，最后各加 1！否则 32 号盘块会误算成第 2 字第 0 位。",
        task: "把 base 从 1 改为 0 对比 32 号盘块坐标，再测试 op=1 从 (5, 7) 反推盘块号 71。",
        word: "if",
        code: String.raw`#include <stdio.h>

int main(void) {
    int w, base, op;
    if (scanf("%d%d%d", &w, &base, &op) != 3 || w <= 0) return 1;
    if (op == 0) {
        int b;
        if (scanf("%d", &b) != 1) return 1;
        int i = (b - base) / w + base;
        int j = (b - base) % w + base;
        printf("%d %d", i, j);
    } else {
        int i, j;
        if (scanf("%d%d", &i, &j) != 2) return 1;
        int b = (i - base) * w + (j - base) + base;
        printf("%d", b);
    }
    return 0;
}
`,
        cases: [
          ["32 1 0 32", "1 32"],
          ["32 0 0 32", "1 0"],
          ["16 1 1 5 7", "71"],
        ],
      },
      {
        title: "磁盘调度 SSTF 最短寻道总距离与均值计算",
        question: "磁头在 53 号柱面，请求 98 183 37 122 14 124 65 67 用 SSTF 的总寻道数与平均寻道数是多少？",
        right: "236 29.50",
        wrong: "208 26.00",
        anchor: "if (d < bestDist || (d == bestDist && req[i] < req[best]))",
        why: "SSTF 贪心选择距当前磁头最近的未服务柱面（等距按较小柱面号优先），虽减少寻道总长，但可能让远端请求发生饥饿。",
        task: "测试对称等距用例（50 4 40 60 30 70），观察等距打破规则对总距离的影响。",
        word: "for",
        code: String.raw`#include <stdio.h>

static int iabs(int x) { return x < 0 ? -x : x; }

int main(void) {
    int head, n, req[64], vis[64] = {0};
    if (scanf("%d%d", &head, &n) != 2 || n <= 0 || n > 64) return 1;
    for (int i = 0; i < n; i++) if (scanf("%d", &req[i]) != 1) return 1;
    int cur = head, total = 0;
    for (int step = 0; step < n; step++) {
        int best = -1, bestDist = 1000000000;
        for (int i = 0; i < n; i++) {
            if (vis[i]) continue;
            int d = iabs(req[i] - cur);
            if (d < bestDist || (d == bestDist && req[i] < req[best])) {
                bestDist = d; best = i;
            }
        }
        vis[best] = 1;
        total += bestDist;
        cur = req[best];
    }
    printf("%d %.2f", total, (double)total / n);
    return 0;
}
`,
        cases: [
          ["53 8 98 183 37 122 14 124 65 67", "236 29.50"],
          ["100 5 55 58 39 18 90", "82 16.40"],
          ["50 4 40 60 30 70", "60 15.00"],
        ],
      },
      {
        title: "电梯调度 SCAN（撞边界）与 LOOK（折返）寻道对比",
        question: "柱面 0~199、磁头 53 向增大移动，请求 98 183 37 122 14 124 65 67，SCAN 与 LOOK 寻道数各是多少？",
        right: "331 299",
        wrong: "236 208",
        anchor: "scan = (maxCyl - head) + (maxCyl - minR);",
        why: "标准 SCAN 在调头前会先走到磁盘边界（199 或 0），而 LOOK 到达当前方向最远请求（183）即刻折返，省去往返边界的 2*(199-183)=32 柱面。",
        task: "把方向 dir 从 1 改为 0（向 0 柱面移动），再测试全部请求均在同侧不折返的情形。",
        word: "else",
        code: String.raw`#include <stdio.h>

int main(void) {
    int head, dir, maxCyl, n;
    if (scanf("%d%d%d%d", &head, &dir, &maxCyl, &n) != 4 || n <= 0) return 1;
    int minR = maxCyl, maxR = 0;
    for (int i = 0; i < n; i++) {
        int x;
        if (scanf("%d", &x) != 1) return 1;
        if (x < minR) minR = x;
        if (x > maxR) maxR = x;
    }
    int scan, look;
    if (dir == 1) {
        if (minR < head) {
            int top = maxR > head ? maxR : head;
            scan = (maxCyl - head) + (maxCyl - minR);
            look = (top - head) + (top - minR);
        } else {
            scan = look = maxR - head;
        }
    } else {
        if (maxR > head) {
            int bot = minR < head ? minR : head;
            scan = head + maxR;
            look = (head - bot) + (maxR - bot);
        } else {
            scan = look = head - minR;
        }
    }
    printf("%d %d", scan, look);
    return 0;
}
`,
        cases: [
          ["53 1 199 8 98 183 37 122 14 124 65 67", "331 299"],
          ["53 0 199 8 98 183 37 122 14 124 65 67", "236 208"],
          ["100 1 199 4 110 150 120 180", "80 80"],
        ],
      },
      {
        title: "循环扫描 C-SCAN 与 C-LOOK 寻道距离模拟",
        question: "柱面 0~199、磁头 53 向增大移动，请求 98 183 37 122 14 124 65 67，C-SCAN 与 C-LOOK 总寻道数各是多少？",
        right: "382 322",
        wrong: "331 299",
        anchor: "cscan = (maxCyl - head) + maxCyl + lastLeft;",
        why: "C-SCAN 单向扫描到边界 199 后直接返回 0（计入回程 199）再顺向扫至 37；C-LOOK 从最远请求 183 直接跳到最小请求 14 再扫至 37，减少首尾空跑。",
        task: "把方向 dir 改为 0（向减小循环扫描），并测试无反向请求时两者相等的边界情况。",
        word: "for",
        code: String.raw`#include <stdio.h>

int main(void) {
    int head, dir, maxCyl, n, req[64];
    if (scanf("%d%d%d%d", &head, &dir, &maxCyl, &n) != 4 || n <= 0 || n > 64) return 1;
    int minR = maxCyl, maxR = 0;
    int lastLeft = -1, firstRight = maxCyl + 1;
    for (int i = 0; i < n; i++) {
        if (scanf("%d", &req[i]) != 1) return 1;
        if (req[i] < minR) minR = req[i];
        if (req[i] > maxR) maxR = req[i];
        if (req[i] < head && req[i] > lastLeft) lastLeft = req[i];
        if (req[i] > head && req[i] < firstRight) firstRight = req[i];
    }
    int cscan, clook;
    if (dir == 1) {
        if (lastLeft == -1) {
            cscan = clook = maxR - head;
        } else {
            int top = maxR > head ? maxR : head;
            cscan = (maxCyl - head) + maxCyl + lastLeft;
            clook = (top - head) + (top - minR) + (lastLeft - minR);
        }
    } else {
        if (firstRight > maxCyl) {
            cscan = clook = head - minR;
        } else {
            int bot = minR < head ? minR : head;
            cscan = head + maxCyl + (maxCyl - firstRight);
            clook = (head - bot) + (maxR - bot) + (maxR - firstRight);
        }
    }
    printf("%d %d", cscan, clook);
    return 0;
}
`,
        cases: [
          ["53 1 199 8 98 183 37 122 14 124 65 67", "382 322"],
          ["53 0 199 8 98 183 37 122 14 124 65 67", "386 326"],
          ["100 1 199 4 120 140 160 180", "80 80"],
        ],
      },
      {
        title: "单缓冲与双缓冲处理 N 块数据总耗时计算",
        question: "读盘 T=10、传送 M=5、处理 C=5，共处理 10 块数据，单缓冲与双缓冲总耗时各是多少？",
        right: "155 110",
        wrong: "150 100",
        anchor: "int dblStep = T > (M + C) ? T : (M + C);",
        why: "单缓冲每块步进为 max(T, C) + M，N 块总耗时 T + M + C + (N-1)*(max(T, C)+M)；双缓冲允许 T 与 M+C 并行，步进降至 max(T, M+C)。",
        task: "运行第 3 个用例（T=6, M=4, C=8），验证当 T <= C 时单双缓冲步进完全相同（均为 M+C）。",
        word: "int",
        code: String.raw`#include <stdio.h>

int main(void) {
    int T, M, C, n;
    if (scanf("%d%d%d%d", &T, &M, &C, &n) != 4 || n <= 0) return 1;
    int sglStep = (T > C ? T : C) + M;
    int dblStep = T > (M + C) ? T : (M + C);
    int singleTotal = T + M + C + (n - 1) * sglStep;
    int doubleTotal = T + M + C + (n - 1) * dblStep;
    printf("%d %d", singleTotal, doubleTotal);
    return 0;
}
`,
        cases: [
          ["10 5 5 10", "155 110"],
          ["15 5 10 5", "110 90"],
          ["6 4 8 5", "66 66"],
        ],
      },
    ],
  },
];
