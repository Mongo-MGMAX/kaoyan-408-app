import { CO_STAGE, type UnitSpec } from "./coUnits";

// CO Extra Units Batch 2 (co-u13 .. co-u22): 10 units x 5 genuine C11 exercises = 50 exercises
export const CO_UNITS_EXTRA_2: UnitSpec[] = [
  {
    id: "co-u13",
    subject: "CO",
    folder: CO_STAGE,
    language: "c",
    knowledgeId: "co.mem.cache_size",
    items: [
      {
        title: "直接映射 Cache 标记阵列总位数计算",
        question: "32 位地址、32KB 数据区、块 64B、回写直接映射 Cache，标记阵列共多少位？",
        right: "9728",
        wrong: "9216",
        anchor: "unsigned meta = tagBits + 1u + writeBack;",
        why: "直接映射无替换位；每行标记阵列占 Tag 位 + 1 位有效位 Valid + 回写 1 位脏位 Dirty，再乘以总行数得标记阵列总位数。",
        task: "把回写标志从 1 改成 0（直写无脏位），观察标记阵列减少恰好等于总行数。",
        word: "while",
        code: String.raw`#include <stdio.h>

static unsigned ilog2(unsigned x) {
    unsigned b = 0;
    while ((1u << b) < x) b++;
    return b;
}

int main(void) {
    unsigned addrBits, cacheKB, blockB, writeBack;
    if (scanf("%u%u%u%u", &addrBits, &cacheKB, &blockB, &writeBack) != 4 || !blockB) return 1;
    unsigned lines = (cacheKB * 1024u) / blockB;
    unsigned offBits = ilog2(blockB);
    unsigned idxBits = ilog2(lines);
    unsigned tagBits = addrBits - idxBits - offBits;
    unsigned meta = tagBits + 1u + writeBack;
    unsigned long long tagArrayBits = (unsigned long long)lines * meta;
    printf("%u %u %u %llu", tagBits, idxBits, offBits, tagArrayBits);
    return 0;
}
`,
        cases: [
          ["32 32 64 1", "17 9 6 9728"],
          ["32 16 32 0", "18 9 5 9728"],
          ["24 1 16 1", "14 6 4 1024"],
        ],
      },
      {
        title: "组相联 Cache 地址划位与单行元信息开销",
        question: "32 位地址、64KB 4 路组相联（块 64B、回写、每行 2 位 LRU），单行元信息共几位？",
        right: "22",
        wrong: "20",
        anchor: "unsigned lruBits = useLru ? ilog2(ways) : 0u;",
        why: "组数 = 行数 / 路数；路数翻倍使组号少 1 位、Tag 多 1 位；K 路组相联每行硬件 LRU 计数器占 log2(K) 位。",
        task: "把路数改为 1（退化为直接映射），验证 LRU 位数自动降为 0。",
        word: "int",
        code: String.raw`#include <stdio.h>

static unsigned ilog2(unsigned x) {
    unsigned b = 0;
    while ((1u << b) < x) b++;
    return b;
}

int main(void) {
    unsigned addrBits, cacheKB, blockB, ways, wb, useLru;
    if (scanf("%u%u%u%u%u%u", &addrBits, &cacheKB, &blockB, &ways, &wb, &useLru) != 6) return 1;
    if (!blockB || !ways) return 1;
    unsigned lines = (cacheKB * 1024u) / blockB;
    unsigned sets = lines / ways;
    unsigned offBits = ilog2(blockB);
    unsigned setBits = ilog2(sets);
    unsigned tagBits = addrBits - setBits - offBits;
    unsigned lruBits = useLru ? ilog2(ways) : 0u;
    unsigned perLine = tagBits + 1u + wb + lruBits;
    printf("%u %u %u %u", tagBits, setBits, lruBits, perLine);
    return 0;
}
`,
        cases: [
          ["32 64 64 4 1 1", "18 8 2 22"],
          ["32 64 64 1 0 1", "16 10 0 17"],
          ["32 32 32 8 1 1", "20 7 3 25"],
        ],
      },
      {
        title: "2 路组相联按组 1 位 LRU 与总 SRAM 位数",
        question: "32 位地址、32KB 2 路组相联（块 64B、回写、每组 1 位 LRU），Cache 总位数是多少？",
        right: "272640",
        wrong: "272896",
        anchor: "unsigned long long totalBits = dataBits + tvdBits + sets;",
        why: "2 路组相联只需每组 1 位即可精确记录谁是最近使用路，因此 LRU 总位数等于组数而非总行数！",
        task: "输入 32 16 64 0 和 20 1 16 1，核对数据区、标记/有效/脏位与按组 LRU 位之和。",
        word: "printf",
        code: String.raw`#include <stdio.h>

static unsigned ilog2(unsigned x) {
    unsigned b = 0;
    while ((1u << b) < x) b++;
    return b;
}

int main(void) {
    unsigned addrBits, cacheKB, blockB, wb;
    if (scanf("%u%u%u%u", &addrBits, &cacheKB, &blockB, &wb) != 4 || !blockB) return 1;
    unsigned lines = (cacheKB * 1024u) / blockB;
    unsigned sets = lines / 2u;
    unsigned offBits = ilog2(blockB);
    unsigned setBits = ilog2(sets);
    unsigned tagBits = addrBits - setBits - offBits;
    unsigned long long dataBits = (unsigned long long)cacheKB * 1024ULL * 8ULL;
    unsigned long long tvdBits = (unsigned long long)lines * (tagBits + 1u + wb);
    unsigned long long totalBits = dataBits + tvdBits + sets;
    printf("%u %u %llu", tagBits, sets, totalBits);
    return 0;
}
`,
        cases: [
          ["32 32 64 1", "18 256 272640"],
          ["32 16 64 0", "19 128 136320"],
          ["20 1 16 1", "11 32 9056"],
        ],
      },
      {
        title: "全相联 Cache 标记位数与硬件比较器规模",
        question: "32 位地址、4KB 全相联（块 64B、回写），每行 Tag 占几位、总容量多少位？",
        right: "26 位，34560 位",
        wrong: "20 位，34176 位",
        anchor: "unsigned tagBits = addrBits - offBits;",
        why: "全相联只有 1 组，无组号字段（Index=0 位），整个主存块号都是 Tag；硬件上需与行数相等的并行比较器。",
        task: "改块大小为 16B，观察总行数翻 4 倍时比较器数与标记区开销激增。",
        word: "if",
        code: String.raw`#include <stdio.h>

static unsigned ilog2(unsigned x) {
    unsigned b = 0;
    while ((1u << b) < x) b++;
    return b;
}

int main(void) {
    unsigned addrBits, cacheKB, blockB, wb;
    if (scanf("%u%u%u%u", &addrBits, &cacheKB, &blockB, &wb) != 4 || !blockB) return 1;
    unsigned lines = (cacheKB * 1024u) / blockB;
    unsigned offBits = ilog2(blockB);
    unsigned tagBits = addrBits - offBits;
    unsigned long long tagMem = (unsigned long long)lines * (tagBits + 1u + wb);
    unsigned long long total = (unsigned long long)cacheKB * 1024ULL * 8ULL + tagMem;
    printf("%u %u %llu %llu", lines, tagBits, tagMem, total);
    return 0;
}
`,
        cases: [
          ["32 4 64 1", "64 26 1792 34560"],
          ["24 2 32 0", "64 19 1280 17664"],
          ["32 1 16 1", "64 28 1920 10112"],
        ],
      },
      {
        title: "由主存容量与路数综合求 Cache 总字节数",
        question: "4GB 主存、64KB 4 路组相联（块 64B、回写、2 位替换），Cache 总容量多少字节？",
        right: "68352",
        wrong: "65536",
        anchor: "unsigned long long totalBytes = ((unsigned long long)lines * lineBits + 7ULL) / 8ULL;",
        why: "4GB 对应 32 位物理地址；每行总位数 = 块数据位 + Tag + Valid + Dirty + 替换位；乘总行数再向上除以 8 得总字节数。",
        task: "改为主存 256MB（28 位地址）与直接映射，验证地址变短如何缩小标记开销。",
        word: "return",
        code: String.raw`#include <stdio.h>

static unsigned ilog2(unsigned x) {
    unsigned b = 0;
    while ((1u << b) < x) b++;
    return b;
}

int main(void) {
    unsigned memMB, cacheKB, blockB, ways, wb, repBits;
    if (scanf("%u%u%u%u%u%u", &memMB, &cacheKB, &blockB, &ways, &wb, &repBits) != 6) return 1;
    if (!memMB || !blockB || !ways) return 1;
    unsigned addrBits = ilog2(memMB) + 20u;
    unsigned lines = (cacheKB * 1024u) / blockB;
    unsigned sets = lines / ways;
    unsigned tagBits = addrBits - ilog2(sets) - ilog2(blockB);
    unsigned long long lineBits = (unsigned long long)blockB * 8ULL + tagBits + 1u + wb + repBits;
    unsigned long long totalBytes = ((unsigned long long)lines * lineBits + 7ULL) / 8ULL;
    printf("%u %u %llu %llu", addrBits, tagBits, lineBits, totalBytes);
    return 0;
}
`,
        cases: [
          ["4096 64 64 4 1 2", "32 18 534 68352"],
          ["256 32 32 1 0 0", "28 13 270 34560"],
          ["16 8 16 2 1 1", "24 12 143 9152"],
        ],
      },
    ],
  },
  {
    id: "co-u14",
    subject: "CO",
    folder: CO_STAGE,
    language: "c",
    knowledgeId: "co.mem.cache_lru",
    items: [
      {
        title: "2 路组相联 Cache LRU 替换与淘汰统计",
        question: "2 组 2 路 Cache 访问序列 0 2 4 0 2 4，共发生几次替换淘汰？",
        right: "4",
        wrong: "6",
        anchor: "if (last[s][w] < last[s][victim]) victim = w;",
        why: "块 0、2、4 对组数 2 取余全落入第 0 组！前 2 次填满空位不算淘汰，后 4 次每次都淘汰组内最久未用块（抖动）。",
        task: "把输入换成 2 组访问 0 1 2 3 0 1 2 3，观察 4 块刚好装满时淘汰数为 0。",
        word: "for",
        code: String.raw`#include <stdio.h>

int main(void) {
    int sets, n;
    if (scanf("%d%d", &sets, &n) != 2 || sets < 1 || sets > 64) return 1;
    int valid[64][2] = {{0}}, tag[64][2] = {{0}}, last[64][2] = {{0}};
    int hits = 0, misses = 0, evicts = 0;
    for (int t = 1; t <= n; t++) {
        int blk;
        if (scanf("%d", &blk) != 1) return 1;
        int s = blk % sets, tg = blk / sets, hit = -1;
        for (int w = 0; w < 2; w++)
            if (valid[s][w] && tag[s][w] == tg) hit = w;
        if (hit >= 0) {
            hits++;
            last[s][hit] = t;
        } else {
            misses++;
            int slot = !valid[s][0] ? 0 : (!valid[s][1] ? 1 : -1);
            if (slot < 0) {
                int victim = 0;
                for (int w = 1; w < 2; w++)
                    if (last[s][w] < last[s][victim]) victim = w;
                slot = victim;
                evicts++;
            }
            valid[s][slot] = 1;
            tag[s][slot] = tg;
            last[s][slot] = t;
        }
    }
    printf("%d %d %d", hits, misses, evicts);
    return 0;
}
`,
        cases: [
          ["2 6\n0 2 4 0 2 4", "0 6 4"],
          ["2 8\n0 1 2 3 0 1 2 3", "4 4 0"],
          ["1 5\n5 7 5 9 7", "1 4 2"],
        ],
      },
      {
        title: "4 路组相联 Cache LRU 命中率精确模拟",
        question: "2 组 4 路 Cache 顺序访问 0 2 4 6 8 0 2 4 6 8，命中率是多少？",
        right: "0.00%",
        wrong: "50.00%",
        anchor: "if (last[s][w] < last[s][victim]) victim = w;",
        why: "5 个偶数块全映射至第 0 组，超过 4 路容量 1 块，循环顺序扫描恰好每次淘汰下一拍要用的块，命中率跌至 0%！",
        task: "把输入改为重复访问 4 个同组块 0 2 4 6，验证命中率跃升至 50% 以上。",
        word: "for",
        code: String.raw`#include <stdio.h>

int main(void) {
    int sets, n;
    if (scanf("%d%d", &sets, &n) != 2 || sets < 1 || sets > 32 || n < 1) return 1;
    int valid[32][4] = {{0}}, tag[32][4] = {{0}}, last[32][4] = {{0}};
    int hits = 0, misses = 0, evicts = 0;
    for (int t = 1; t <= n; t++) {
        int blk;
        if (scanf("%d", &blk) != 1) return 1;
        int s = blk % sets, tg = blk / sets, hit = -1;
        for (int w = 0; w < 4; w++)
            if (valid[s][w] && tag[s][w] == tg) hit = w;
        if (hit >= 0) {
            hits++;
            last[s][hit] = t;
        } else {
            misses++;
            int slot = -1;
            for (int w = 0; w < 4; w++)
                if (!valid[s][w]) { slot = w; break; }
            if (slot < 0) {
                int victim = 0;
                for (int w = 1; w < 4; w++)
                    if (last[s][w] < last[s][victim]) victim = w;
                slot = victim;
                evicts++;
            }
            valid[s][slot] = 1;
            tag[s][slot] = tg;
            last[s][slot] = t;
        }
    }
    printf("%d %d %d %.2f%%", hits, misses, evicts, 100.0 * hits / n);
    return 0;
}
`,
        cases: [
          ["2 10\n0 2 4 6 8 0 2 4 6 8", "0 10 6 0.00%"],
          ["2 8\n0 2 4 6 0 2 4 6", "4 4 0 50.00%"],
          ["1 8\n1 2 3 4 1 5 2 1", "2 6 2 25.00%"],
        ],
      },
      {
        title: "同容量 2 路 vs 4 路组相联抗冲突对比",
        question: "总行数 4 行时，访问 0 2 4 0 2 4，4 路比 2 路少缺失几次？",
        right: "3",
        wrong: "0",
        anchor: "int m2 = simLru(lines / 2, 2, a, n);",
        why: "总行数相同时，提高路数可减少冲突缺失：2 路仅有 2 槽放同组 3 块发生 6 次缺失；4 路全部容纳仅 3 次冷缺失。",
        task: "输入全落在不同组的序列 0 1 2 3 0 1 2 3，观察两种路数缺失数相同。",
        word: "int",
        code: String.raw`#include <stdio.h>

static int simLru(int sets, int ways, const int a[], int n) {
    int valid[32][4] = {{0}}, tag[32][4] = {{0}}, last[32][4] = {{0}};
    int misses = 0;
    for (int t = 1; t <= n; t++) {
        int s = a[t - 1] % sets, tg = a[t - 1] / sets, hit = -1;
        for (int w = 0; w < ways; w++)
            if (valid[s][w] && tag[s][w] == tg) hit = w;
        if (hit >= 0) {
            last[s][hit] = t;
        } else {
            misses++;
            int slot = -1;
            for (int w = 0; w < ways; w++)
                if (!valid[s][w]) { slot = w; break; }
            if (slot < 0) {
                slot = 0;
                for (int w = 1; w < ways; w++)
                    if (last[s][w] < last[s][slot]) slot = w;
            }
            valid[s][slot] = 1;
            tag[s][slot] = tg;
            last[s][slot] = t;
        }
    }
    return misses;
}

int main(void) {
    int lines, n, a[128];
    if (scanf("%d%d", &lines, &n) != 2 || lines < 4 || n < 1 || n > 128) return 1;
    for (int i = 0; i < n; i++)
        if (scanf("%d", &a[i]) != 1) return 1;
    int m2 = simLru(lines / 2, 2, a, n);
    int m4 = simLru(lines / 4, 4, a, n);
    printf("%d %d %d", m2, m4, m2 - m4);
    return 0;
}
`,
        cases: [
          ["4 6\n0 2 4 0 2 4", "6 3 3"],
          ["4 8\n0 1 2 3 0 1 2 3", "4 4 0"],
          ["8 9\n0 4 8 0 4 8 0 4 8", "9 3 6"],
        ],
      },
      {
        title: "写回法（Write-Back）脏块替换写回次数模拟",
        question: "1 组 2 路回写 Cache 依次执行 W0、R1、R2、R0，会写回主存几次？",
        right: "1",
        wrong: "2",
        anchor: "if (dirty[s][slot]) writebacks++;",
        why: "写回法写命中仅置 Dirty=1 不访主存；只有当脏块被 LRU 选中淘汰时，才触发一次主存写回（块 0 被块 2 替换时写回 1 次）。",
        task: "把所有写操作改成读操作（0），验证脏块写回次数始终为 0。",
        word: "if",
        code: String.raw`#include <stdio.h>

int main(void) {
    int sets, ways, n;
    if (scanf("%d%d%d", &sets, &ways, &n) != 3 || sets < 1 || sets > 16 || ways < 1 || ways > 4) return 1;
    int valid[16][4] = {{0}}, dirty[16][4] = {{0}}, tag[16][4] = {{0}}, last[16][4] = {{0}};
    int hits = 0, misses = 0, writebacks = 0;
    for (int t = 1; t <= n; t++) {
        int op, blk;
        if (scanf("%d%d", &op, &blk) != 2) return 1;
        int s = blk % sets, tg = blk / sets, hit = -1;
        for (int w = 0; w < ways; w++)
            if (valid[s][w] && tag[s][w] == tg) hit = w;
        if (hit >= 0) {
            hits++;
            last[s][hit] = t;
            if (op == 1) dirty[s][hit] = 1;
        } else {
            misses++;
            int slot = -1;
            for (int w = 0; w < ways; w++)
                if (!valid[s][w]) { slot = w; break; }
            if (slot < 0) {
                slot = 0;
                for (int w = 1; w < ways; w++)
                    if (last[s][w] < last[s][slot]) slot = w;
                if (dirty[s][slot]) writebacks++;
            }
            valid[s][slot] = 1;
            tag[s][slot] = tg;
            dirty[s][slot] = (op == 1);
            last[s][slot] = t;
        }
    }
    printf("%d %d %d", hits, misses, writebacks);
    return 0;
}
`,
        cases: [
          ["1 2 4\n1 0\n0 1\n0 2\n0 0", "0 4 1"],
          ["1 2 4\n1 0\n1 0\n1 1\n1 1", "2 2 0"],
          ["2 2 6\n1 0\n1 2\n1 4\n0 6\n0 0\n1 2", "0 6 3"],
        ],
      },
      {
        title: "4 路组相联硬件 2 位 LRU 计数器状态演化",
        question: "4 路空组依次访问块 10 20 30 40 20，最终 4 个槽的 LRU 计数值依次是什么？",
        right: "3 0 2 1",
        wrong: "3 1 2 0",
        anchor: "if (valid[w] && cnt[w] < old) cnt[w]++;",
        why: "408 硬件计数器规则：命中某行时，仅把计数值小于该行原值的有效行加 1，命中行清 0；满组缺失时淘汰计数为 3 的行。",
        task: "在末尾再追加一次访问 50，观察计数为 3 的第 0 槽（块 10）被淘汰且计数值清 0。",
        word: "for",
        code: String.raw`#include <stdio.h>

int main(void) {
    int n;
    if (scanf("%d", &n) != 1 || n < 1) return 1;
    int valid[4] = {0}, tag[4] = {0}, cnt[4] = {-1, -1, -1, -1};
    int hits = 0, misses = 0;
    for (int i = 0; i < n; i++) {
        int x, hit = -1;
        if (scanf("%d", &x) != 1) return 1;
        for (int w = 0; w < 4; w++)
            if (valid[w] && tag[w] == x) hit = w;
        if (hit >= 0) {
            hits++;
            int old = cnt[hit];
            for (int w = 0; w < 4; w++)
                if (valid[w] && cnt[w] < old) cnt[w]++;
            cnt[hit] = 0;
        } else {
            misses++;
            int slot = -1;
            for (int w = 0; w < 4; w++)
                if (!valid[w]) { slot = w; break; }
            if (slot < 0) {
                for (int w = 0; w < 4; w++)
                    if (cnt[w] == 3) { slot = w; break; }
            }
            for (int w = 0; w < 4; w++)
                if (valid[w] && w != slot) cnt[w]++;
            valid[slot] = 1;
            tag[slot] = x;
            cnt[slot] = 0;
        }
    }
    printf("%d %d %d %d %d %d", hits, misses, cnt[0], cnt[1], cnt[2], cnt[3]);
    return 0;
}
`,
        cases: [
          ["5\n10 20 30 40 20", "1 4 3 0 2 1"],
          ["6\n10 20 30 40 20 50", "1 5 0 1 3 2"],
          ["3\n7 8 7", "1 2 0 1 -1 -1"],
        ],
      },
    ],
  },
  {
    id: "co-u15",
    subject: "CO",
    folder: CO_STAGE,
    language: "c",
    knowledgeId: "co.mem.cache_locality",
    items: [
      {
        title: "二维数组行优先遍历 Cache 缺失与空间局部性",
        question: "8×16 的 int 数组（每元素 4B），块长 32B，行优先遍历共缺失几次？",
        right: "16",
        wrong: "128",
        anchor: "unsigned blk = addr / blockB;",
        why: "32B 块可装 8 个连续 int；行优先遍历时每次调块命中后续 7 个元素，总缺失次数 = 总字节数 / 块大小 = 512 / 32 = 16。",
        task: "把块长改为 64B（每块 16 个 int），验证缺失次数减半为 8 次。",
        word: "for",
        code: String.raw`#include <stdio.h>

int main(void) {
    unsigned rows, cols, elemB, blockB, lines, base;
    if (scanf("%u%u%u%u%u%u", &rows, &cols, &elemB, &blockB, &lines, &base) != 6) return 1;
    if (!blockB || !lines || lines > 256) return 1;
    int valid[256] = {0};
    unsigned tag[256] = {0};
    unsigned misses = 0, hits = 0;
    for (unsigned i = 0; i < rows; i++) {
        for (unsigned j = 0; j < cols; j++) {
            unsigned addr = base + (i * cols + j) * elemB;
            unsigned blk = addr / blockB;
            unsigned ln = blk % lines, tg = blk / lines;
            if (valid[ln] && tag[ln] == tg) hits++;
            else { misses++; valid[ln] = 1; tag[ln] = tg; }
        }
    }
    printf("%u %u %u", rows * cols, misses, hits);
    return 0;
}
`,
        cases: [
          ["8 16 4 32 32 0", "128 16 112"],
          ["8 16 4 64 16 0", "128 8 120"],
          ["4 4 4 16 1 0", "16 4 12"],
        ],
      },
      {
        title: "二维数组列优先遍历 Cache 缺失与冲突抖动",
        question: "16×16 的 int 数组（块 32B，仅 8 行 Cache），列优先遍历缺失多少次？",
        right: "256",
        wrong: "32",
        anchor: "unsigned addr = base + (i * cols + j) * elemB;",
        why: "数组每行占 64B（2 块），列优先每次跨行跳 64B，8 行 Cache 装不下 16 行的一整列，导致每列回来访问同一块时已被踢出，100% 缺失！",
        task: "把 Cache 行数扩大到 32 行（足以装下整个 1KB 数组），观察缺失瞬间降至 32 次。",
        word: "for",
        code: String.raw`#include <stdio.h>

int main(void) {
    unsigned rows, cols, elemB, blockB, lines, base;
    if (scanf("%u%u%u%u%u%u", &rows, &cols, &elemB, &blockB, &lines, &base) != 6) return 1;
    if (!blockB || !lines || lines > 256) return 1;
    int valid[256] = {0};
    unsigned tag[256] = {0};
    unsigned misses = 0, hits = 0;
    for (unsigned j = 0; j < cols; j++) {
        for (unsigned i = 0; i < rows; i++) {
            unsigned addr = base + (i * cols + j) * elemB;
            unsigned blk = addr / blockB;
            unsigned ln = blk % lines, tg = blk / lines;
            if (valid[ln] && tag[ln] == tg) hits++;
            else { misses++; valid[ln] = 1; tag[ln] = tg; }
        }
    }
    printf("%u %u %u", rows * cols, misses, hits);
    return 0;
}
`,
        cases: [
          ["16 16 4 32 8 0", "256 256 0"],
          ["16 16 4 32 32 0", "256 32 224"],
          ["8 8 4 32 4 0", "64 64 0"],
        ],
      },
      {
        title: "行优先 vs 列优先缺失对比（含非块对齐首址）",
        question: "首地址偏移 16B（块 32B）存放 4×8 的 int 数组，行优先需调入几个主存块？",
        right: "5",
        wrong: "4",
        anchor: "unsigned rMiss = runScan(rows, cols, elemB, blockB, lines, base, 0);",
        why: "128B 数据按块对齐仅跨 4 块；但首址在块内偏移 +16B 时，首尾各占半块，总共跨越 5 个主存块（408 高频陷阱）！",
        task: "把首地址从 16 改回 0，观察行优先缺失数由 5 降为 4。",
        word: "int",
        code: String.raw`#include <stdio.h>

static unsigned runScan(unsigned rows, unsigned cols, unsigned elemB,
                        unsigned blockB, unsigned lines, unsigned base, int colMajor) {
    int valid[256] = {0};
    unsigned tag[256] = {0}, misses = 0;
    unsigned outer = colMajor ? cols : rows;
    unsigned inner = colMajor ? rows : cols;
    for (unsigned a = 0; a < outer; a++) {
        for (unsigned b = 0; b < inner; b++) {
            unsigned i = colMajor ? b : a;
            unsigned j = colMajor ? a : b;
            unsigned blk = (base + (i * cols + j) * elemB) / blockB;
            unsigned ln = blk % lines, tg = blk / lines;
            if (!valid[ln] || tag[ln] != tg) {
                misses++;
                valid[ln] = 1;
                tag[ln] = tg;
            }
        }
    }
    return misses;
}

int main(void) {
    unsigned rows, cols, elemB, blockB, lines, base;
    if (scanf("%u%u%u%u%u%u", &rows, &cols, &elemB, &blockB, &lines, &base) != 6) return 1;
    if (!blockB || !lines || lines > 256) return 1;
    unsigned rMiss = runScan(rows, cols, elemB, blockB, lines, base, 0);
    unsigned cMiss = runScan(rows, cols, elemB, blockB, lines, base, 1);
    printf("%u %u %d", rMiss, cMiss, (int)cMiss - (int)rMiss);
    return 0;
}
`,
        cases: [
          ["4 8 4 32 8 16", "5 5 0"],
          ["16 16 4 32 8 0", "32 256 224"],
          ["8 8 4 32 4 0", "8 64 56"],
        ],
      },
      {
        title: "双数组交替访存 A[i]+B[i] 直接映射抖动模拟",
        question: "Cache 共 256B（8 行×32B），A 始址 0、B 始址 256，交替读 16 个 int 缺失几次？",
        right: "32",
        wrong: "4",
        anchor: "unsigned ln = blk % lines, tg = blk / lines;",
        why: "B 与 A 地址差恰好等于整个 Cache 容量 256B，A[i] 与 B[i] 映射到同一 Cache 行互相踢出，空间局部性完全失效（32/32 缺失）！",
        task: "把 B 的始址从 256 改为 288（多偏移 1 个 32B 块），观察缺失数骤降至 4 次！",
        word: "void",
        code: String.raw`#include <stdio.h>

static void access(unsigned addr, unsigned blockB, unsigned lines,
                   int valid[], unsigned tag[], unsigned *misses, unsigned *hits) {
    unsigned blk = addr / blockB;
    unsigned ln = blk % lines, tg = blk / lines;
    if (valid[ln] && tag[ln] == tg) (*hits)++;
    else { (*misses)++; valid[ln] = 1; tag[ln] = tg; }
}

int main(void) {
    unsigned n, blockB, lines, baseA, baseB;
    if (scanf("%u%u%u%u%u", &n, &blockB, &lines, &baseA, &baseB) != 5) return 1;
    if (!blockB || !lines || lines > 256) return 1;
    int valid[256] = {0};
    unsigned tag[256] = {0}, misses = 0, hits = 0;
    for (unsigned i = 0; i < n; i++) {
        access(baseA + i * 4u, blockB, lines, valid, tag, &misses, &hits);
        access(baseB + i * 4u, blockB, lines, valid, tag, &misses, &hits);
    }
    printf("%u %u", misses, hits);
    return 0;
}
`,
        cases: [
          ["16 32 8 0 256", "32 0"],
          ["16 32 8 0 288", "4 28"],
          ["8 16 4 0 64", "16 0"],
        ],
      },
      {
        title: "矩阵分块（Tiling）转置降低 Cache 缺失模拟",
        question: "16×16 矩阵转置（块 16B、16 行 Cache），4×4 分块相比朴素转置减少多少缺失？",
        right: "172",
        wrong: "0",
        anchor: "for (unsigned i = ii; i < ii + tile; i++)",
        why: "朴素转置按列写目标矩阵，行跨度超出 Cache 容量导致每次写缺失；4×4 分块把读写工作集锁在 Cache 内，大幅提升空间复用。",
        task: "把分块大小 tile 改成 16（退化为不分块），观察两种方法缺失数相等。",
        word: "for",
        code: String.raw`#include <stdio.h>

static unsigned touch(unsigned addr, unsigned blockB, unsigned lines,
                      int valid[], unsigned tag[]) {
    unsigned blk = addr / blockB;
    unsigned ln = blk % lines, tg = blk / lines;
    if (valid[ln] && tag[ln] == tg) return 0;
    valid[ln] = 1;
    tag[ln] = tg;
    return 1;
}

int main(void) {
    unsigned n, tile, blockB, lines, baseS, baseD;
    if (scanf("%u%u%u%u%u%u", &n, &tile, &blockB, &lines, &baseS, &baseD) != 6) return 1;
    if (!tile || !blockB || !lines || lines > 256) return 1;
    int v1[256] = {0}, v2[256] = {0};
    unsigned t1[256] = {0}, t2[256] = {0};
    unsigned naiveMiss = 0, tiledMiss = 0;
    for (unsigned i = 0; i < n; i++) {
        for (unsigned j = 0; j < n; j++) {
            naiveMiss += touch(baseS + (i * n + j) * 4u, blockB, lines, v1, t1);
            naiveMiss += touch(baseD + (j * n + i) * 4u, blockB, lines, v1, t1);
        }
    }
    for (unsigned ii = 0; ii < n; ii += tile) {
        for (unsigned jj = 0; jj < n; jj += tile) {
            for (unsigned i = ii; i < ii + tile; i++) {
                for (unsigned j = jj; j < jj + tile; j++) {
                    tiledMiss += touch(baseS + (i * n + j) * 4u, blockB, lines, v2, t2);
                    tiledMiss += touch(baseD + (j * n + i) * 4u, blockB, lines, v2, t2);
                }
            }
        }
    }
    printf("%u %u %d", naiveMiss, tiledMiss, (int)naiveMiss - (int)tiledMiss);
    return 0;
}
`,
        cases: [
          ["16 4 16 16 0 1152", "332 160 172"],
          ["16 16 16 16 0 1152", "332 332 0"],
          ["8 4 16 8 0 320", "86 48 38"],
        ],
      },
    ],
  },
  {
    id: "co-u16",
    subject: "CO",
    folder: CO_STAGE,
    language: "c",
    knowledgeId: "co.memory.cache-tlb",
    items: [
      {
        title: "32 位虚拟地址二级页表字段拆解",
        question: "x86 10-10-12 二级分页下，虚拟地址 0x00403018 的页目录号与页表号是多少？",
        right: "1 3",
        wrong: "4 3",
        anchor: "unsigned ptIdx = (va >> offBits) & ((1u << ptBits) - 1u);",
        why: "低 12 位为页内偏移（0x018=24）；右移 12 位取低 10 位得二级页表号 3；再右移 10 位得页目录号 1。",
        task: "输入 FFFFFFFF 10 10 12，验证三段全 1 时分别等于 1023、1023 和 4095。",
        word: "int",
        code: String.raw`#include <stdio.h>

int main(void) {
    unsigned va, dirBits, ptBits, offBits;
    if (scanf("%x%u%u%u", &va, &dirBits, &ptBits, &offBits) != 4) return 1;
    if (dirBits + ptBits + offBits > 32u || !offBits) return 1;
    unsigned vpo = va & ((1u << offBits) - 1u);
    unsigned ptIdx = (va >> offBits) & ((1u << ptBits) - 1u);
    unsigned dirIdx = (va >> (offBits + ptBits)) & ((1u << dirBits) - 1u);
    printf("%u %u %u", dirIdx, ptIdx, vpo);
    return 0;
}
`,
        cases: [
          ["00403018 10 10 12", "1 3 24"],
          ["FFFFFFFF 10 10 12", "1023 1023 4095"],
          ["00001ABC 10 10 12", "0 1 2748"],
        ],
      },
      {
        title: "TLB 全相联 LRU 查表与物理地址拼接",
        question: "2 项 TLB（4KB 页）访问 0x1010、0x1020、0x2004、0x1FF0，TLB 命中几次？",
        right: "2",
        wrong: "1",
        anchor: "unsigned pa = (ppn << shift) | vpo;",
        why: "0x1010、0x1020、0x1FF0 虚页号均为 1，首访装入 TLB 后，后两次虽页内偏移不同但均命中 TLB，页内偏移直接拼回物理地址。",
        task: "把 TLB 容量改成 1 项，观察访问 0x2004 后驱逐虚页 1，导致 0x1FF0 再次 TLB 缺失。",
        word: "for",
        code: String.raw`#include <stdio.h>

int main(void) {
    unsigned cap, shift, n;
    if (scanf("%u%u%u", &cap, &shift, &n) != 3 || cap < 1 || cap > 16) return 1;
    int valid[16] = {0};
    unsigned vpnT[16] = {0}, ppnT[16] = {0}, last[16] = {0};
    unsigned hits = 0, misses = 0, lastPA = 0;
    unsigned mask = (1u << shift) - 1u;
    for (unsigned t = 1; t <= n; t++) {
        unsigned va, ppn;
        if (scanf("%x%x", &va, &ppn) != 2) return 1;
        unsigned vpn = va >> shift, vpo = va & mask;
        int hit = -1;
        for (unsigned i = 0; i < cap; i++)
            if (valid[i] && vpnT[i] == vpn) hit = (int)i;
        if (hit >= 0) {
            hits++;
            last[hit] = t;
            ppn = ppnT[hit];
        } else {
            misses++;
            unsigned slot = 0;
            int foundEmpty = 0;
            for (unsigned i = 0; i < cap; i++) {
                if (!valid[i]) { slot = i; foundEmpty = 1; break; }
            }
            if (!foundEmpty) {
                for (unsigned i = 1; i < cap; i++)
                    if (last[i] < last[slot]) slot = i;
            }
            valid[slot] = 1;
            vpnT[slot] = vpn;
            ppnT[slot] = ppn;
            last[slot] = t;
        }
        unsigned pa = (ppn << shift) | vpo;
        lastPA = pa;
    }
    printf("%u %u %08X", hits, misses, lastPA);
    return 0;
}
`,
        cases: [
          ["2 12 4\n1010 5\n1020 5\n2004 9\n1FF0 5", "2 2 00005FF0"],
          ["1 12 4\n1010 5\n1020 5\n2004 9\n1FF0 5", "1 3 00005FF0"],
          ["2 12 3\n3000 A\n4000 B\n5000 C", "0 3 0000C000"],
        ],
      },
      {
        title: "二级页表逐级检索与缺页异常判定",
        question: "若一级页目录项 PDE 无效，二级页表检索会继续查二级页表吗？",
        right: "不会，直接报 PDE_FAULT",
        wrong: "会继续查并返回物理地址 0",
        anchor: "if (!hasPde) { printf(\"PDE_FAULT\"); return 0; }",
        why: "二级页表先查页目录（PDE），若 PDE 无效则对应二级页表尚未分配，直接触发异常；PDE 有效后再查二级页表项（PTE）获取物理页框号。",
        task: "修改查询地址的高 10 位与中 10 位，分别触发 OK、PTE_FAULT 和 PDE_FAULT。",
        word: "if",
        code: String.raw`#include <stdio.h>

int main(void) {
    int nPde, nPte;
    if (scanf("%d%d", &nPde, &nPte) != 2 || nPde > 64 || nPte > 64) return 1;
    unsigned pdes[64], pteDir[64], ptePt[64], ptePpn[64];
    for (int i = 0; i < nPde; i++)
        if (scanf("%u", &pdes[i]) != 1) return 1;
    for (int i = 0; i < nPte; i++)
        if (scanf("%u%u%x", &pteDir[i], &ptePt[i], &ptePpn[i]) != 3) return 1;
    unsigned va;
    if (scanf("%x", &va) != 1) return 1;
    unsigned dirIdx = (va >> 22) & 1023u;
    unsigned ptIdx = (va >> 12) & 1023u;
    unsigned vpo = va & 4095u;
    int hasPde = 0;
    for (int i = 0; i < nPde; i++)
        if (pdes[i] == dirIdx) hasPde = 1;
    if (!hasPde) { printf("PDE_FAULT"); return 0; }
    for (int i = 0; i < nPte; i++) {
        if (pteDir[i] == dirIdx && ptePt[i] == ptIdx) {
            printf("OK %08X", (ptePpn[i] << 12) | vpo);
            return 0;
        }
    }
    printf("PTE_FAULT");
    return 0;
}
`,
        cases: [
          ["2 2\n1 3\n1 2 1A\n3 0 2B\n00402034", "OK 0001A034"],
          ["2 2\n1 3\n1 2 1A\n3 0 2B\n00405000", "PTE_FAULT"],
          ["2 2\n1 3\n1 2 1A\n3 0 2B\n00802000", "PDE_FAULT"],
        ],
      },
      {
        title: "VA→TLB→页表→PA→Cache 全链路联合仿真",
        question: "访问 0x1000、0x1004（同页同块）及缺页地址 0x9000，Cache 命中几次？",
        right: "1",
        wrong: "2",
        anchor: "if (ptIdx < 0) { pageFault++; continue; }",
        why: "首访 0x1000 时 TLB 与 Cache 均缺失但页表命中；0x1004 同页同块同时命中 TLB 和 Cache；0x9000 缺页时必不访物理 Cache！",
        task: "把第 2 个地址改为 0x1040（同页不同 64B 块），观察 TLB 命中但 Cache 缺失的经典组合。",
        word: "if",
        code: String.raw`#include <stdio.h>

int main(void) {
    unsigned lines, blockB, m, q;
    if (scanf("%u%u%u%u", &lines, &blockB, &m, &q) != 4 || !lines || lines > 64 || !blockB || m > 32) return 1;
    unsigned ptVpn[32], ptPpn[32];
    for (unsigned i = 0; i < m; i++)
        if (scanf("%x%x", &ptVpn[i], &ptPpn[i]) != 2) return 1;
    int tlbV[2] = {0}, cV[64] = {0};
    unsigned tlbVpn[2] = {0}, tlbPpn[2] = {0}, tlbTs[2] = {0}, cTag[64] = {0};
    unsigned tlbHit = 0, tlbMiss = 0, pageFault = 0, cHit = 0, cMiss = 0;
    for (unsigned t = 1; t <= q; t++) {
        unsigned va;
        if (scanf("%x", &va) != 1) return 1;
        unsigned vpn = va >> 12, vpo = va & 4095u, ppn = 0;
        int hit = -1;
        for (int i = 0; i < 2; i++)
            if (tlbV[i] && tlbVpn[i] == vpn) hit = i;
        if (hit >= 0) {
            tlbHit++;
            tlbTs[hit] = t;
            ppn = tlbPpn[hit];
        } else {
            tlbMiss++;
            int ptIdx = -1;
            for (unsigned i = 0; i < m; i++)
                if (ptVpn[i] == vpn) ptIdx = (int)i;
            if (ptIdx < 0) { pageFault++; continue; }
            ppn = ptPpn[ptIdx];
            int slot = !tlbV[0] ? 0 : (!tlbV[1] ? 1 : (tlbTs[0] < tlbTs[1] ? 0 : 1));
            tlbV[slot] = 1; tlbVpn[slot] = vpn; tlbPpn[slot] = ppn; tlbTs[slot] = t;
        }
        unsigned pa = (ppn << 12) | vpo;
        unsigned blk = pa / blockB, ln = blk % lines, tg = blk / lines;
        if (cV[ln] && cTag[ln] == tg) cHit++;
        else { cMiss++; cV[ln] = 1; cTag[ln] = tg; }
    }
    printf("%u %u %u %u %u", tlbHit, tlbMiss, pageFault, cHit, cMiss);
    return 0;
}
`,
        cases: [
          ["16 64 2 3\n1 4\n2 7\n1000\n1004\n9000", "1 2 1 1 1"],
          ["16 64 2 3\n1 4\n2 7\n1000\n1040\n2008", "1 2 0 0 3"],
          ["8 32 1 4\n5 A\n5000\n501C\n5020\n5024", "3 1 0 2 2"],
        ],
      },
      {
        title: "VIPT 虚索引实标记 Cache 无别名条件判定",
        question: "16KB 4 路组相联 Cache 配 4KB 页，能否与 TLB 并行查找且无别名问题？",
        right: "1（无别名）",
        wrong: "0（有 1 位别名）",
        anchor: "int noAlias = (idxOffBits <= pageOffBits);",
        why: "VIPT 无别名的充要条件是 Index+Offset 位数不超过页内偏移位数（即单路容量 CacheSize/ways <= PageSize），此时索引全在 VPO 内不变。",
        task: "把 Cache 容量扩大到 32KB（4 路、4KB 页），观察单路 8KB > 4KB 产生 1 位别名。",
        word: "int",
        code: String.raw`#include <stdio.h>

static unsigned ilog2(unsigned x) {
    unsigned b = 0;
    while ((1u << b) < x) b++;
    return b;
}

int main(void) {
    unsigned cacheKB, ways, blockB, pageKB;
    if (scanf("%u%u%u%u", &cacheKB, &ways, &blockB, &pageKB) != 4 || !ways || !blockB || !pageKB) return 1;
    unsigned wayBytes = (cacheKB * 1024u) / ways;
    unsigned pageBytes = pageKB * 1024u;
    unsigned idxOffBits = ilog2(wayBytes);
    unsigned pageOffBits = ilog2(pageBytes);
    int noAlias = (idxOffBits <= pageOffBits);
    unsigned aliasBits = noAlias ? 0u : (idxOffBits - pageOffBits);
    printf("%u %u %d %u", idxOffBits, pageOffBits, noAlias, aliasBits);
    return 0;
}
`,
        cases: [
          ["16 4 64 4", "12 12 1 0"],
          ["32 4 64 4", "13 12 0 1"],
          ["32 8 64 4", "12 12 1 0"],
        ],
      },
    ],
  },
  {
    id: "co-u17",
    subject: "CO",
    folder: CO_STAGE,
    language: "c",
    knowledgeId: "co.isa.ext_opcode",
    items: [
      {
        title: "16 位定长指令三/二/一/零地址扩展操作码递推",
        question: "16 位指令每地址 4 位，若三/二/一地址各占 15 条，最多留出几条零地址指令？",
        right: "16",
        wrong: "15",
        anchor: "int r2 = r3 * 16 - n2;",
        why: "每级留出 r 个未用编码作前缀，扩展借用下一 4 位地址段后变为 r×16 个可用编码；(16-15)×16 逐级传递，零地址恰剩 16 条！",
        task: "测试 15 17 0（二级超额），观察程序检测非法并返回 -1。",
        word: "if",
        code: String.raw`#include <stdio.h>

int main(void) {
    int n3, n2, n1;
    if (scanf("%d%d%d", &n3, &n2, &n1) != 3) return 1;
    int r3 = 16 - n3;
    if (n3 < 0 || r3 < 0) { printf("-1"); return 0; }
    int r2 = r3 * 16 - n2;
    if (n2 < 0 || r2 < 0) { printf("-1"); return 0; }
    int r1 = r2 * 16 - n1;
    if (n1 < 0 || r1 < 0) { printf("-1"); return 0; }
    int max0 = r1 * 16;
    printf("%d %d %d %d", r3, r2, r1, max0);
    return 0;
}
`,
        cases: [
          ["15 15 15", "1 1 1 16"],
          ["14 30 30", "2 2 2 32"],
          ["15 17 0", "-1"],
        ],
      },
      {
        title: "通用字长扩展操作码最大零地址与总指令数",
        question: "12 位指令每地址 3 位，三/二/一地址分别为 7/7/8 条时，零地址剩几条？",
        right: "0",
        wrong: "8",
        anchor: "long long avail2 = r3 * step;",
        why: "三地址 3 位共 8 码，用 7 留 1 扩展得 8 个二地址码；用 7 留 1 扩展得 8 个一地址码；8 个一地址全用完，零地址恰好剩 0 条！",
        task: "把指令字长改为 16、地址宽 4、输入 15 15 15，验证总指令数为 61。",
        word: "int",
        code: String.raw`#include <stdio.h>

int main(void) {
    int len, addrW;
    long long n3, n2, n1;
    if (scanf("%d%d%lld%lld%lld", &len, &addrW, &n3, &n2, &n1) != 5) return 1;
    if (len < 3 * addrW || addrW < 1 || addrW > 12) { printf("-1"); return 0; }
    long long step = 1LL << addrW;
    long long r3 = (1LL << (len - 3 * addrW)) - n3;
    if (n3 < 0 || r3 < 0) { printf("-1"); return 0; }
    long long avail2 = r3 * step;
    long long r2 = avail2 - n2;
    if (n2 < 0 || r2 < 0) { printf("-1"); return 0; }
    long long avail1 = r2 * step;
    long long r1 = avail1 - n1;
    if (n1 < 0 || r1 < 0) { printf("-1"); return 0; }
    long long max0 = r1 * step;
    printf("%lld %lld", max0, n3 + n2 + n1 + max0);
    return 0;
}
`,
        cases: [
          ["12 3 7 7 8", "0 22"],
          ["16 4 15 15 15", "16 61"],
          ["16 4 15 16 1", "-1"],
        ],
      },
      {
        title: "由四类指令需求逆推最短定长指令字长",
        question: "地址宽 4 位，需求三/二/一/零地址指令 15/15/15/17 条，指令字长至少几位？",
        right: "17",
        wrong: "16",
        anchor: "long long need1 = (n0 + step - 1) / step;",
        why: "从零地址倒推向上取整：17 条零地址至少需 ceil(17/16)=2 个一地址扩展前缀，连锁导致三地址总需 17 个编码，操作码从 4 位涨到 5 位，字长 17 位！",
        task: "把零地址需求从 17 减 1 变成 16，观察最短字长立刻回落到 16 位。",
        word: "while",
        code: String.raw`#include <stdio.h>

static int ceilLog2(long long x) {
    int b = 0;
    while ((1LL << b) < x) b++;
    return b;
}

int main(void) {
    int addrW;
    long long n3, n2, n1, n0;
    if (scanf("%d%lld%lld%lld%lld", &addrW, &n3, &n2, &n1, &n0) != 5 || addrW < 1 || addrW > 12) return 1;
    long long step = 1LL << addrW;
    long long need1 = (n0 + step - 1) / step;
    long long s1 = n1 + need1;
    long long need2 = (s1 + step - 1) / step;
    long long s2 = n2 + need2;
    long long need3 = (s2 + step - 1) / step;
    long long s3 = n3 + need3;
    int op3 = s3 > 0 ? ceilLog2(s3) : 0;
    printf("%lld %d %d", s3, op3, op3 + 3 * addrW);
    return 0;
}
`,
        cases: [
          ["4 15 15 15 17", "17 5 17"],
          ["4 15 15 15 16", "16 4 16"],
          ["6 0 60 100 0", "1 0 18"],
        ],
      },
      {
        title: "变长操作码前缀无歧义性冲突校验",
        question: "操作码集合 {00, 01, 100, 1001} 是否为合法前缀码？",
        right: "0（存在 1 对冲突）",
        wrong: "1（合法无冲突）",
        anchor: "if (isPrefix(ops[i], ops[j]) || isPrefix(ops[j], ops[i]))",
        why: "扩展操作码必须满足前缀码性质：任何短操作码不得是长操作码的前缀，否则译码器无法区分 100 与 1001。",
        task: "把 1001 改成 1011，重新运行验证冲突数降为 0。",
        word: "for",
        code: String.raw`#include <stdio.h>

static int isPrefix(const char *a, const char *b) {
    int i = 0;
    while (a[i] && b[i]) {
        if (a[i] != b[i]) return 0;
        i++;
    }
    return a[i] == '\0';
}

int main(void) {
    int n;
    char ops[32][32];
    if (scanf("%d", &n) != 1 || n < 1 || n > 32) return 1;
    for (int i = 0; i < n; i++)
        if (scanf("%31s", ops[i]) != 1) return 1;
    int conflicts = 0;
    for (int i = 0; i < n; i++) {
        for (int j = i + 1; j < n; j++) {
            if (isPrefix(ops[i], ops[j]) || isPrefix(ops[j], ops[i]))
                conflicts++;
        }
    }
    printf("%d %d", conflicts == 0 ? 1 : 0, conflicts);
    return 0;
}
`,
        cases: [
          ["4\n00 01 100 1001", "0 1"],
          ["4\n00 01 100 1011", "1 0"],
          ["3\n0 01 010", "0 3"],
        ],
      },
      {
        title: "霍夫曼最优变长操作码 WPL 与定长节省位数",
        question: "4 条指令频度 45/30/15/10（和 100），霍夫曼编码 WPL 比定长少几位？",
        right: "20",
        wrong: "10",
        anchor: "int merged = w[a] + w[b];",
        why: "每次合并最小两权值累加即得 WPL=25+55+100=180（均长 1.8 位）；定长需 2 位（200），共省 20 位。",
        task: "把 4 条频度改为均匀分布 25 25 25 25，观察霍夫曼相比定长节省位数降为 0。",
        word: "while",
        code: String.raw`#include <stdio.h>

int main(void) {
    int n, w[32], sum = 0;
    if (scanf("%d", &n) != 1 || n < 2 || n > 32) return 1;
    for (int i = 0; i < n; i++) {
        if (scanf("%d", &w[i]) != 1 || w[i] <= 0) return 1;
        sum += w[i];
    }
    int fixed = 0;
    while ((1 << fixed) < n) fixed++;
    int m = n, wpl = 0;
    while (m > 1) {
        int a = 0, b = 1;
        if (w[b] < w[a]) { int t = a; a = b; b = t; }
        for (int i = 2; i < m; i++) {
            if (w[i] < w[a]) { b = a; a = i; }
            else if (w[i] < w[b]) b = i;
        }
        int merged = w[a] + w[b];
        wpl += merged;
        if (a > b) { int t = a; a = b; b = t; }
        w[a] = merged;
        w[b] = w[--m];
    }
    printf("%d %d %d", wpl, fixed, fixed * sum - wpl);
    return 0;
}
`,
        cases: [
          ["4\n45 30 15 10", "180 2 20"],
          ["4\n25 25 25 25", "200 2 0"],
          ["5\n50 25 12 8 5", "188 3 112"],
        ],
      },
    ],
  },
  {
    id: "co-u18",
    subject: "CO",
    folder: CO_STAGE,
    language: "c",
    knowledgeId: "co.isa.addressing",
    items: [
      {
        title: "六种经典寻址方式有效地址 EA 与取数模拟",
        question: "mem[1]=4、mem[4]=99，形式地址 A=1 做一次间接寻址，EA 与操作数是多少？",
        right: "4 99",
        wrong: "1 4",
        anchor: "else if (mode == 2) { if (a < 0 || a > 15) return 1; ea = mem[a]; }",
        why: "立即寻址无 EA 直接取 A；直接寻址 EA=A；间接寻址先读 mem[A] 得 EA 再读 mem[EA]；基址/变址/PC 相对分别与 BR/IX/PC 相加。",
        task: "依次把 mode 改成 0、1、3、4、5，对照 6 种寻址方式的 EA 计算公式。",
        word: "if",
        code: String.raw`#include <stdio.h>

int main(void) {
    const int mem[16] = {10, 4, 7, 12, 99, 2, 15, 42, 88, 3, 11, 6, 55, 1, 77, 100};
    int mode, a, pc, br, ix;
    if (scanf("%d%d%d%d%d", &mode, &a, &pc, &br, &ix) != 5) return 1;
    if (mode == 0) {
        printf("-1 %d", a);
        return 0;
    }
    int ea = -1;
    if (mode == 1) ea = a;
    else if (mode == 2) { if (a < 0 || a > 15) return 1; ea = mem[a]; }
    else if (mode == 3) ea = br + a;
    else if (mode == 4) ea = ix + a;
    else if (mode == 5) ea = pc + a;
    else return 1;
    if (ea < 0 || ea > 15) { printf("ERR"); return 0; }
    printf("%d %d", ea, mem[ea]);
    return 0;
}
`,
        cases: [
          ["2 1 5 6 2", "4 99"],
          ["0 42 5 6 2", "-1 42"],
          ["5 -2 9 6 2", "7 42"],
        ],
      },
      {
        title: "PC 相对转移目标地址（含自增 PC 与 8 位补码偏移）",
        question: "0x08048100 处 2 字节相对转移指令偏移为 0xF8（scale=1），转移目标地址是？",
        right: "080480FA",
        wrong: "080480F8",
        anchor: "unsigned target = nextPC + (unsigned)(sdisp * (int)scale);",
        why: "取指完成后 PC 已自动加指令长度变为 08048102H！偏移 0xF8 按 8 位补码解释为 -8，相加得 080480FAH（最易漏加指令长度）。",
        task: "输入 MIPS 风格样例 00400010 4 05 4，观察字偏移按 ×4 字节缩放。",
        word: "int",
        code: String.raw`#include <stdio.h>

int main(void) {
    unsigned curPC, instLen, rawDisp, scale;
    if (scanf("%x%u%x%u", &curPC, &instLen, &rawDisp, &scale) != 4 || rawDisp > 255u) return 1;
    unsigned nextPC = curPC + instLen;
    int sdisp = (rawDisp & 128u) ? (int)rawDisp - 256 : (int)rawDisp;
    unsigned target = nextPC + (unsigned)(sdisp * (int)scale);
    printf("%08X %d %08X", nextPC, sdisp, target);
    return 0;
}
`,
        cases: [
          ["08048100 2 F8 1", "08048102 -8 080480FA"],
          ["00400010 4 05 4", "00400014 5 00400028"],
          ["00000100 4 80 1", "00000104 -128 00000084"],
        ],
      },
      {
        title: "多次间接寻址链式追踪与访存次数统计",
        question: "若需经 2 次间接指针才指向有效地址再取操作数，除取指外共访存几次？",
        right: "3",
        wrong: "2",
        anchor: "while (hops < 8 && (mem[addr] & 0x8000u))",
        why: "16 位字最高位为 1 表示继续间址；每剥离一层间接指针访存 1 次，到达最高位为 0 的最终 EA 后还需 1 次访存取操作数。",
        task: "构造只有 1 层指针（首字高位为 0）的输入，验证访存次数为 2（1 次读 EA + 1 次读操作数）。",
        word: "while",
        code: String.raw`#include <stdio.h>

int main(void) {
    unsigned addr, mem[8];
    if (scanf("%u", &addr) != 1 || addr > 7u) return 1;
    for (int i = 0; i < 8; i++)
        if (scanf("%x", &mem[i]) != 1) return 1;
    int reads = 0, hops = 0;
    while (hops < 8 && (mem[addr] & 0x8000u)) {
        reads++;
        addr = mem[addr] & 7u;
        hops++;
    }
    unsigned ea = mem[addr] & 7u;
    reads++;
    unsigned operand = mem[ea];
    reads++;
    printf("%u %X %d", ea, operand, reads);
    return 0;
}
`,
        cases: [
          ["0\n8002 0011 0005 0022 0033 0099 0044 0055", "5 99 3"],
          ["1\n0011 0004 0022 0033 00AB 0055 0066 0077", "4 AB 2"],
          ["0\n8001 8003 0000 0006 0000 0000 007E 0000", "6 7E 4"],
        ],
      },
      {
        title: "基址+比例变址复合寻址（x86 SIB 模式）",
        question: "基址 0xBFFF0020、变址 3、比例 4、偏移 -8，有效地址与 4 字节对齐标志是？",
        right: "BFFF0024 1",
        wrong: "BFFF002C 1",
        anchor: "unsigned ea = base + (unsigned)(idx * scale + disp);",
        why: "x86 经典寻址 EA = Base + Index × Scale + Disp：0xBFFF0020 + 3×4 - 8 = 0xBFFF0024，低 2 位为 00 故满足 4 字节边界对齐。",
        task: "把偏移 -8 改为 -7，观察有效地址变为奇数、4 字节对齐标志降为 0。",
        word: "int",
        code: String.raw`#include <stdio.h>

int main(void) {
    unsigned base;
    int idx, scale, disp;
    if (scanf("%x%d%d%d", &base, &idx, &scale, &disp) != 4) return 1;
    unsigned ea = base + (unsigned)(idx * scale + disp);
    int aligned4 = ((ea & 3u) == 0u);
    unsigned cacheOff = ea & 63u;
    printf("%08X %d %u", ea, aligned4, cacheOff);
    return 0;
}
`,
        cases: [
          ["BFFF0020 3 4 -8", "BFFF0024 1 36"],
          ["BFFF0020 3 4 -7", "BFFF0025 0 37"],
          ["00001000 -2 8 16", "00001000 1 0"],
        ],
      },
      {
        title: "先变址后间址 vs 先间址后变址对比计算",
        question: "A=2、IX=3，mem[2]=4、mem[5]=9，先变址后间址与先间址后变址的 EA 分别是？",
        right: "9 与 7",
        wrong: "7 与 9",
        anchor: "int eaPre = mem[a + ix], eaPost = mem[a] + ix;",
        why: "先变址后间址先把 A+IX 作为指针地址查 mem[A+IX]；先间址后变址先查指针 mem[A] 再加变址 IX，两者顺序颠倒结果迥异！",
        task: "令 IX=0，验证两种复合寻址退化为相同的一次间接寻址。",
        word: "int",
        code: String.raw`#include <stdio.h>

int main(void) {
    const int mem[16] = {3, 6, 4, 8, 1, 9, 2, 50, 70, 88, 12, 34, 56, 78, 90, 99};
    int a, ix;
    if (scanf("%d%d", &a, &ix) != 2) return 1;
    if (a < 0 || a > 15 || a + ix < 0 || a + ix > 15) { printf("ERR"); return 0; }
    int eaPre = mem[a + ix], eaPost = mem[a] + ix;
    if (eaPre < 0 || eaPre > 15 || eaPost < 0 || eaPost > 15) { printf("ERR"); return 0; }
    printf("%d %d %d %d", eaPre, mem[eaPre], eaPost, mem[eaPost]);
    return 0;
}
`,
        cases: [
          ["2 3", "9 88 7 50"],
          ["2 0", "4 1 4 1"],
          ["1 2", "8 70 8 70"],
        ],
      },
    ],
  },
  {
    id: "co-u19",
    subject: "CO",
    folder: CO_STAGE,
    language: "c",
    knowledgeId: "co.cpu.datapath",
    items: [
      {
        title: "单总线数据通路指令节拍与访存等待周期计算",
        question: "单总线 Load 指令（取指 3 拍+执行 3 拍，共 2 次访存）遇每次 2 拍等待，共需几拍？",
        right: "10",
        wrong: "8",
        anchor: "int total = baseCyc[type] + memOps[type] * memWait;",
        why: "单总线每拍只能传 1 个数据；取指阶段必含 1 次访存，Load/Store 执行阶段再含 1 次访存，总拍数 = 基础节拍 + 访存次数 × 等待拍数。",
        task: "输入类型 4（间接访存，共 3 次访存）与 0（R-R 运算，仅取指 1 次访存）对比总拍数。",
        word: "int",
        code: String.raw`#include <stdio.h>

int main(void) {
    int type, memWait;
    if (scanf("%d%d", &type, &memWait) != 2 || type < 0 || type > 4 || memWait < 0) return 1;
    const int baseCyc[5] = {6, 6, 6, 5, 8};
    const int memOps[5]  = {1, 2, 2, 1, 3};
    int total = baseCyc[type] + memOps[type] * memWait;
    printf("%d %d", memOps[type], total);
    return 0;
}
`,
        cases: [
          ["1 2", "2 10"],
          ["0 2", "1 8"],
          ["4 3", "3 17"],
        ],
      },
      {
        title: "多周期 CPU 混合指令集加权 CPI 与 MIPS 计算",
        question: "4 类指令节拍 4/5/4/3、占比 50%/20%/10%/20%、主频 400MHz，CPI 与 MIPS 为？",
        right: "4.00 100.00",
        wrong: "4.00 1600.00",
        anchor: "double mips = freqMHz / cpi;",
        why: "加权 CPI = Σ(每类周期 × 占比)；MIPS = 主频(MHz) / CPI（注意不是乘以 CPI！主频 400MHz ÷ 4 = 100 MIPS）。",
        task: "把主频提高到 700MHz、占比改为 40 30 10 20 且周期 3 5 4 2，验证 CPI=3.50、MIPS=200.00。",
        word: "for",
        code: String.raw`#include <stdio.h>

int main(void) {
    int c[4], p[4], freqMHz;
    for (int i = 0; i < 4; i++) if (scanf("%d", &c[i]) != 1) return 1;
    for (int i = 0; i < 4; i++) if (scanf("%d", &p[i]) != 1) return 1;
    if (scanf("%d", &freqMHz) != 1) return 1;
    int weighted = 0, psum = 0;
    for (int i = 0; i < 4; i++) {
        weighted += c[i] * p[i];
        psum += p[i];
    }
    if (psum != 100 || weighted <= 0) return 1;
    double cpi = weighted / 100.0;
    double mips = freqMHz / cpi;
    printf("%.2f %.2f", cpi, mips);
    return 0;
}
`,
        cases: [
          ["4 5 4 3\n50 20 10 20\n400", "4.00 100.00"],
          ["3 5 4 2\n40 30 10 20\n700", "3.50 200.00"],
          ["1 1 1 1\n25 25 25 25\n250", "1.00 250.00"],
        ],
      },
      {
        title: "单周期 vs 多周期 CPU 时钟周期与执行时间对比",
        question: "各阶段耗时 200/100/200/200/100 ps，多周期时钟周期比单周期快几倍？",
        right: "4 倍（200 vs 800 ps）",
        wrong: "5 倍（160 vs 800 ps）",
        anchor: "if (t[i] > tMulti) tMulti = t[i];",
        why: "单周期时钟等于各阶段之和（800ps），CPI=1；多周期时钟取最长单阶段（200ps），按指令实际经过的阶段数计周期（ALU 4/Load 5/Store 4/Branch 3）。",
        task: "把 MEM 阶段改成 500ps（严重不均衡），观察多周期总时间反而慢于单周期！",
        word: "for",
        code: String.raw`#include <stdio.h>

int main(void) {
    long long t[5], nAlu, nLoad, nStore, nBr;
    for (int i = 0; i < 5; i++) if (scanf("%lld", &t[i]) != 1) return 1;
    if (scanf("%lld%lld%lld%lld", &nAlu, &nLoad, &nStore, &nBr) != 4) return 1;
    long long tSingle = 0, tMulti = 0;
    for (int i = 0; i < 5; i++) {
        tSingle += t[i];
        if (t[i] > tMulti) tMulti = t[i];
    }
    long long totSingle = (nAlu + nLoad + nStore + nBr) * tSingle;
    long long totMulti = (nAlu * 4 + nLoad * 5 + nStore * 4 + nBr * 3) * tMulti;
    printf("%lld %lld %lld %lld", tSingle, tMulti, totSingle, totMulti);
    return 0;
}
`,
        cases: [
          ["200 100 200 200 100\n40 25 15 20", "800 200 80000 81000"],
          ["200 100 200 500 100\n40 25 15 20", "1100 500 110000 202500"],
          ["100 100 100 100 100\n50 10 10 30", "500 100 50000 38000"],
        ],
      },
      {
        title: "水平型微指令字段直接编码与控存 CM 容量计算",
        question: "3 组互斥微命令分别有 7/15/3 个，字段直接编码（留 NOP）控制字段共几位？",
        right: "9",
        wrong: "8",
        anchor: "ctrlBits += ceilLog2(g + 1u);",
        why: "字段直接编码每组必须留 1 个编码表示“不发微命令（NOP）”！故 7+1=8(3位)、15+1=16(4位)、3+1=4(2位)，共 9 位。",
        task: "把某组命令数从 7 改成 8，验证 8+1=9 必须进位到 4 位而非 3 位（408 经典坑）！",
        word: "while",
        code: String.raw`#include <stdio.h>

static unsigned ceilLog2(unsigned x) {
    unsigned b = 0;
    while ((1u << b) < x) b++;
    return b;
}

int main(void) {
    unsigned k, condBits, cmWords;
    if (scanf("%u%u%u", &k, &condBits, &cmWords) != 3 || k < 1 || k > 16 || !cmWords) return 1;
    unsigned ctrlBits = 0;
    for (unsigned i = 0; i < k; i++) {
        unsigned g;
        if (scanf("%u", &g) != 1) return 1;
        ctrlBits += ceilLog2(g + 1u);
    }
    unsigned nextBits = ceilLog2(cmWords);
    unsigned width = ctrlBits + condBits + nextBits;
    unsigned long long totalBits = (unsigned long long)cmWords * width;
    printf("%u %u %u %llu", ctrlBits, nextBits, width, totalBits);
    return 0;
}
`,
        cases: [
          ["3 3 256\n7 15 3", "9 8 20 5120"],
          ["3 2 128\n8 4 1", "8 7 17 2176"],
          ["2 0 64\n3 7", "5 6 11 704"],
        ],
      },
      {
        title: "分离 I-Cache / D-Cache 缺失惩罚对有效 CPI 影响",
        question: "理想 CPI=2，I 缺失 2%、访存占比 40%、D 缺失 5%、罚时 100 拍，有效 CPI 是？",
        right: "6.00",
        wrong: "9.00",
        anchor: "double dStall = (dataFreq / 100.0) * (dMiss / 100.0) * penalty;",
        why: "每条指令都会取指（I-Cache 缺失罚时直接加），但只有 Load/Store 指令才访数据 Cache，故 D-Cache 罚时必须乘以访存指令占比！",
        task: "把 D-Cache 缺失率降为 0，观察有效 CPI 仅剩理想 CPI 与 I-Cache 停顿之和。",
        word: "printf",
        code: String.raw`#include <stdio.h>

int main(void) {
    double baseCpi, iMiss, dataFreq, dMiss, penalty;
    if (scanf("%lf%lf%lf%lf%lf", &baseCpi, &iMiss, &dataFreq, &dMiss, &penalty) != 5) return 1;
    double iStall = (iMiss / 100.0) * penalty;
    double dStall = (dataFreq / 100.0) * (dMiss / 100.0) * penalty;
    double effCpi = baseCpi + iStall + dStall;
    printf("%.2f %.2f %.2f", iStall, dStall, effCpi);
    return 0;
}
`,
        cases: [
          ["2.0 2.0 40.0 5.0 100.0", "2.00 2.00 6.00"],
          ["1.5 1.0 30.0 0.0 50.0", "0.50 0.00 2.00"],
          ["1.0 0.0 50.0 4.0 80.0", "0.00 1.60 2.60"],
        ],
      },
    ],
  },
  {
    id: "co-u20",
    subject: "CO",
    folder: CO_STAGE,
    language: "c",
    knowledgeId: "co.cpu.pipeline_hazard",
    items: [
      {
        title: "指令序列 RAW / WAR / WAW 三类数据相关检测",
        question: "I1 写 R1 读 R2/R3，I2 写 R2 读 R1/R4，I3 写 R1 读 R2/R5，存在几对 RAW/WAR/WAW？",
        right: "2 2 1",
        wrong: "2 1 1",
        anchor: "if (rd[i] && (rd[i] == rs1[j] || rd[i] == rs2[j])) raw++;",
        why: "I1→I2（R1）与 I2→I3（R2）为 2 对 RAW（真相关）；I1 读 R2→I2 写 R2 且 I2 读 R1→I3 写 R1 共 2 对 WAR；I1 与 I3 同写 R1 为 1 对 WAW。",
        task: "把所有目的寄存器改成 0（模拟 R0 不可写或无写回的 Store），验证三类相关均降为 0。",
        word: "for",
        code: String.raw`#include <stdio.h>

int main(void) {
    int n, rd[32], rs1[32], rs2[32];
    if (scanf("%d", &n) != 1 || n < 1 || n > 32) return 1;
    for (int i = 0; i < n; i++)
        if (scanf("%d%d%d", &rd[i], &rs1[i], &rs2[i]) != 3) return 1;
    int raw = 0, war = 0, waw = 0;
    for (int i = 0; i < n; i++) {
        for (int j = i + 1; j < n; j++) {
            if (rd[i] && (rd[i] == rs1[j] || rd[i] == rs2[j])) raw++;
            if (rd[j] && (rd[j] == rs1[i] || rd[j] == rs2[i])) war++;
            if (rd[i] && rd[i] == rd[j]) waw++;
        }
    }
    printf("%d %d %d", raw, war, waw);
    return 0;
}
`,
        cases: [
          ["3\n1 2 3\n2 1 4\n1 2 5", "2 2 1"],
          ["3\n1 2 3\n4 5 6\n7 8 9", "0 0 0"],
          ["2\n0 1 2\n0 1 2", "0 0 0"],
        ],
      },
      {
        title: "无旁路转发五级流水线 RAW 停顿周期模拟",
        question: "无转发（前半拍写后半拍读）下，两条相邻 RAW 相关指令需插入几个气泡、共跑几拍？",
        right: "2 8",
        wrong: "1 7",
        anchor: "if (cur < wb[p]) cur = wb[p];",
        why: "I1 在第 5 拍 WB 前半拍写回，紧随的 I2 原在第 3 拍 ID 读寄存器，必须推迟到第 5 拍 ID 才能读到新值，插入 2 拍气泡，总周期 8 拍。",
        task: "在两条相关指令之间插入 1 条无关指令，观察停顿气泡从 2 拍减为 1 拍。",
        word: "for",
        code: String.raw`#include <stdio.h>

int main(void) {
    int n, rd[32], rs1[32], rs2[32], id[32], wb[32];
    if (scanf("%d", &n) != 1 || n < 1 || n > 32) return 1;
    for (int i = 0; i < n; i++)
        if (scanf("%d%d%d", &rd[i], &rs1[i], &rs2[i]) != 3) return 1;
    int stalls = 0;
    id[0] = 2;
    wb[0] = 5;
    for (int i = 1; i < n; i++) {
        int cur = id[i - 1] + 1;
        for (int p = 0; p < i; p++) {
            if (rd[p] && (rd[p] == rs1[i] || rd[p] == rs2[i])) {
                if (cur < wb[p]) cur = wb[p];
            }
        }
        stalls += cur - (id[i - 1] + 1);
        id[i] = cur;
        wb[i] = cur + 3;
    }
    printf("%d %d", stalls, wb[n - 1]);
    return 0;
}
`,
        cases: [
          ["2\n1 2 3\n4 1 5", "2 8"],
          ["3\n1 2 3\n6 7 8\n4 1 5", "1 8"],
          ["3\n1 2 3\n4 5 6\n7 8 9", "0 7"],
        ],
      },
      {
        title: "带完整转发的 Load-Use 数据冒险气泡模拟",
        question: "有 EX/MEM 与 MEM/WB 转发时，LW R1 后紧跟 ADD R3,R1,R2 再跟 SUB R4,R3,R5 停顿几拍？",
        right: "1",
        wrong: "2",
        anchor: "int ready = ex[p] + (isLoad[p] ? 2 : 1);",
        why: "ALU→ALU 可由 EX/MEM 零停顿转发；但 LW 数据直到 MEM 结束才就绪，紧随其后的 ADD 必须停顿 1 拍（经典 Load-Use 气泡），总周期 8 拍。",
        task: "把首条指令的 isLoad 从 1 改为 0（普通 ALU），验证停顿数降为 0。",
        word: "if",
        code: String.raw`#include <stdio.h>

int main(void) {
    int n, isLoad[32], rd[32], rs1[32], rs2[32], ex[32];
    if (scanf("%d", &n) != 1 || n < 1 || n > 32) return 1;
    for (int i = 0; i < n; i++)
        if (scanf("%d%d%d%d", &isLoad[i], &rd[i], &rs1[i], &rs2[i]) != 4) return 1;
    int stalls = 0;
    ex[0] = 3;
    for (int i = 1; i < n; i++) {
        int cur = ex[i - 1] + 1;
        for (int p = 0; p < i; p++) {
            if (rd[p] && (rd[p] == rs1[i] || rd[p] == rs2[i])) {
                int ready = ex[p] + (isLoad[p] ? 2 : 1);
                if (cur < ready) cur = ready;
            }
        }
        stalls += cur - (ex[i - 1] + 1);
        ex[i] = cur;
    }
    printf("%d %d", stalls, ex[n - 1] + 2);
    return 0;
}
`,
        cases: [
          ["3\n1 1 2 0\n0 3 1 2\n0 4 3 5", "1 8"],
          ["3\n0 1 2 3\n0 4 1 5\n0 6 4 7", "0 7"],
          ["3\n1 1 2 0\n0 5 6 7\n0 3 1 2", "0 7"],
        ],
      },
      {
        title: "双重数据冒险转发优先级（EX/MEM 优先于 MEM/WB）",
        question: "EX/MEM 与 MEM/WB 同时写 R1，当前指令读 rs1=R1、rs2=R2，转发信号 ForwardA/B 为？",
        right: "2 0",
        wrong: "1 0",
        anchor: "if (exRd && exRd == rs) return 2;",
        why: "两条前驱指令连写同一寄存器时，EX/MEM 段保存的是更新鲜的结果！只有 EX/MEM 未命中时才允许 MEM/WB（信号 1）转发，且 R0 永不转发。",
        task: "测试 EX/MEM=R1、MEM/WB=R2、rs1=R2、rs2=R1，观察两个操作数各自命中不同转发通路。",
        word: "return",
        code: String.raw`#include <stdio.h>

static int pickFwd(int exRd, int memRd, int rs) {
    if (!rs) return 0;
    if (exRd && exRd == rs) return 2;
    if (memRd && memRd == rs) return 1;
    return 0;
}

int main(void) {
    int exRd, memRd, rs1, rs2;
    if (scanf("%d%d%d%d", &exRd, &memRd, &rs1, &rs2) != 4) return 1;
    printf("%d %d", pickFwd(exRd, memRd, rs1), pickFwd(exRd, memRd, rs2));
    return 0;
}
`,
        cases: [
          ["1 1 1 2", "2 0"],
          ["1 2 2 1", "1 2"],
          ["0 0 0 3", "0 0"],
        ],
      },
      {
        title: "静态指令重排消除 Load-Use 气泡与依赖合法性检验",
        question: "把独立指令 I2 插到 LW(I0) 与使用它的 ADD(I1) 之间，能消除气泡且不破坏数据相关吗？",
        right: "1（合法，省 1 拍）",
        wrong: "0（破坏数据相关）",
        anchor: "if (dep && pos[i] > pos[j]) valid = 0;",
        why: "静态调度重排顺序必须保持所有 RAW/WAR/WAW 相关指令的先后关系不变；把无关指令填入 Load-Use 空槽即可白捡 1 个周期。",
        task: "尝试把重排顺序改为 1 0 2（先 ADD 后 LW），观察相关检验判定非法（valid=0）。",
        word: "struct",
        code: String.raw`#include <stdio.h>

typedef struct { int ld, rd, r1, r2; } Inst;

static int simCycles(const Inst a[], const int ord[], int n) {
    int ex[16];
    ex[0] = 3;
    for (int i = 1; i < n; i++) {
        int cur = ex[i - 1] + 1;
        Inst ci = a[ord[i]];
        for (int p = 0; p < i; p++) {
            Inst cp = a[ord[p]];
            if (cp.rd && (cp.rd == ci.r1 || cp.rd == ci.r2)) {
                int ready = ex[p] + (cp.ld ? 2 : 1);
                if (cur < ready) cur = ready;
            }
        }
        ex[i] = cur;
    }
    return ex[n - 1] + 2;
}

int main(void) {
    int n, ord[16], pos[16], orig[16];
    Inst a[16];
    if (scanf("%d", &n) != 1 || n < 1 || n > 16) return 1;
    for (int i = 0; i < n; i++) {
        if (scanf("%d%d%d%d", &a[i].ld, &a[i].rd, &a[i].r1, &a[i].r2) != 4) return 1;
        orig[i] = i;
    }
    for (int i = 0; i < n; i++) {
        if (scanf("%d", &ord[i]) != 1 || ord[i] < 0 || ord[i] >= n) return 1;
        pos[ord[i]] = i;
    }
    int valid = 1;
    for (int i = 0; i < n; i++) {
        for (int j = i + 1; j < n; j++) {
            int raw = a[i].rd && (a[i].rd == a[j].r1 || a[i].rd == a[j].r2);
            int war = a[j].rd && (a[j].rd == a[i].r1 || a[j].rd == a[i].r2);
            int waw = a[i].rd && a[i].rd == a[j].rd;
            int dep = raw || war || waw;
            if (dep && pos[i] > pos[j]) valid = 0;
        }
    }
    int before = simCycles(a, orig, n);
    if (!valid) { printf("0 %d -1 0", before); return 0; }
    int after = simCycles(a, ord, n);
    printf("1 %d %d %d", before, after, before - after);
    return 0;
}
`,
        cases: [
          ["3\n1 1 2 0\n0 3 1 4\n0 5 6 7\n0 2 1", "1 8 7 1"],
          ["3\n1 1 2 0\n0 3 1 4\n0 5 6 7\n1 0 2", "0 8 -1 0"],
          ["4\n1 1 2 0\n0 3 1 4\n1 5 2 0\n0 6 5 7\n0 2 1 3", "1 10 8 2"],
        ],
      },
    ],
  },
  {
    id: "co-u21",
    subject: "CO",
    folder: CO_STAGE,
    language: "c",
    knowledgeId: "co.cpu.pipeline",
    items: [
      {
        title: "等时间段 k 级流水线执行时间、加速比与效率",
        question: "5 级等长流水线（每段 2ns）跑 100 条指令，总耗时与加速比约是多少？",
        right: "208ns，4.81",
        wrong: "200ns，5.00",
        anchor: "long long tk = (k + n - 1) * dt;",
        why: "装入与排空耗时使总时间 Tk=(k+n-1)·Δt，加速比 S=nk/(k+n-1) 恒小于级数 k，仅当 n→∞ 时趋近于 k。",
        task: "令指令数 n=1，观察单条指令在流水线上加速比为 1.00、效率仅 1/k=0.20。",
        word: "printf",
        code: String.raw`#include <stdio.h>

int main(void) {
    long long k, n, dt;
    if (scanf("%lld%lld%lld", &k, &n, &dt) != 3 || k < 1 || n < 1 || dt < 1) return 1;
    long long t0 = n * k * dt;
    long long tk = (k + n - 1) * dt;
    double speedup = (double)t0 / (double)tk;
    double eff = (double)n / (double)(k + n - 1);
    printf("%lld %.2f %.2f", tk, speedup, eff);
    return 0;
}
`,
        cases: [
          ["5 100 2", "208 4.81 0.96"],
          ["5 1 10", "50 1.00 0.20"],
          ["4 16 5", "95 3.37 0.84"],
        ],
      },
      {
        title: "非等段流水线瓶颈节拍与寄存器锁存开销",
        question: "4 段耗时 50/80/60/50 ns 且段间锁存开销 5ns，同步流水线时钟周期是多少？",
        right: "85",
        wrong: "60",
        anchor: "long long tClk = maxT + latch;",
        why: "同步流水线时钟周期由最慢流水段（瓶颈）加上段间锁存器延迟决定，而非各段平均值！",
        task: "把锁存开销改成 0 且各段均衡为 60ns，对比消除瓶颈后的加速比提升。",
        word: "for",
        code: String.raw`#include <stdio.h>

int main(void) {
    int k;
    long long n, latch, sumT = 0, maxT = 0;
    if (scanf("%d%lld%lld", &k, &n, &latch) != 3 || k < 1 || k > 16 || n < 1) return 1;
    for (int i = 0; i < k; i++) {
        long long t;
        if (scanf("%lld", &t) != 1 || t < 1) return 1;
        sumT += t;
        if (t > maxT) maxT = t;
    }
    long long tClk = maxT + latch;
    long long tSeq = n * sumT;
    long long tPipe = (k + n - 1) * tClk;
    printf("%lld %lld %lld %.2f", tClk, tSeq, tPipe, (double)tSeq / (double)tPipe);
    return 0;
}
`,
        cases: [
          ["4 100 5\n50 80 60 50", "85 24000 8755 2.74"],
          ["4 100 0\n60 60 60 60", "60 24000 6180 3.88"],
          ["5 10 2\n18 10 14 18 10", "20 700 280 2.50"],
        ],
      },
      {
        title: "控制冒险分支预测策略（停顿/静态/动态）有效 CPI 对比",
        question: "分支占 20%、跳转率 60%、动态预测准确率 90%、误判罚 3 拍，动态预测 CPI 为？",
        right: "1.060",
        wrong: "1.360",
        anchor: "double cpiDyn = 1.0 + bRate * (1.0 - acc / 100.0) * penalty;",
        why: "控制冒险 CPI = 1 + 分支占比 × 误判率 × 罚时；静态预测不跳误判率等于跳转率（60%），动态预测误判率仅 1-90%=10%。",
        task: "把跳转率改为 10%（几乎不跳），观察静态预测不跳与动态 90% 预测效果打平。",
        word: "printf",
        code: String.raw`#include <stdio.h>

int main(void) {
    double brPct, takenPct, acc, penalty;
    if (scanf("%lf%lf%lf%lf", &brPct, &takenPct, &acc, &penalty) != 4) return 1;
    double bRate = brPct / 100.0;
    double cpiStall = 1.0 + bRate * penalty;
    double cpiNotTaken = 1.0 + bRate * (takenPct / 100.0) * penalty;
    double cpiDyn = 1.0 + bRate * (1.0 - acc / 100.0) * penalty;
    printf("%.3f %.3f %.3f", cpiStall, cpiNotTaken, cpiDyn);
    return 0;
}
`,
        cases: [
          ["20 60 90 3", "1.600 1.360 1.060"],
          ["20 10 90 3", "1.600 1.060 1.060"],
          ["25 80 96 2", "1.500 1.400 1.020"],
        ],
      },
      {
        title: "2 位饱和计数器动态分支预测器状态转移模拟",
        question: "初态弱跳(2) 遇到循环序列 1 1 1 0 1 1 1 0，2 位预测器共误判几次？",
        right: "2",
        wrong: "4",
        anchor: "int pred = (state >= 2);",
        why: "进入强跳(3) 后，循环末尾退出 0 只降到弱跳(2)，下轮再进循环 1 仍预测跳转！每轮循环仅退出误判 1 次。",
        task: "把初态改为强不跳(0)，观察前 2 次热身多产生的误判以及后续稳定状态。",
        word: "for",
        code: String.raw`#include <stdio.h>

int main(void) {
    int state, n;
    if (scanf("%d%d", &state, &n) != 2 || state < 0 || state > 3 || n < 1) return 1;
    int hit = 0, miss = 0;
    for (int i = 0; i < n; i++) {
        int actual;
        if (scanf("%d", &actual) != 1) return 1;
        int pred = (state >= 2);
        if (pred == actual) hit++;
        else miss++;
        if (actual) { if (state < 3) state++; }
        else        { if (state > 0) state--; }
    }
    printf("%d %d %d", hit, miss, state);
    return 0;
}
`,
        cases: [
          ["2 8\n1 1 1 0 1 1 1 0", "6 2 2"],
          ["0 4\n1 1 1 0", "1 3 2"],
          ["3 5\n0 0 0 0 0", "3 2 0"],
        ],
      },
      {
        title: "嵌套循环下 1 位 vs 2 位分支预测器误判数对比",
        question: "外层 5 次、内层每次 4 拍（3 跳 1 退），初态 0/1 下 2 位比 1 位少误判几次？",
        right: "4",
        wrong: "5",
        anchor: "if (st1 != act) miss1++;",
        why: "1 位预测器每次循环退出翻转状态，导致下一轮重入又错 1 次（每轮错 2 次共 10 次）；2 位饱和计数器除首轮外每轮仅退出错 1 次（共 6 次）！",
        task: "把外层次数从 5 扩大到 10，验证两者的误判差值随外层轮数线性扩大到 9。",
        word: "for",
        code: String.raw`#include <stdio.h>

int main(void) {
    int outer, inner, st1, st2;
    if (scanf("%d%d%d%d", &outer, &inner, &st1, &st2) != 4 || outer < 1 || inner < 2) return 1;
    int miss1 = 0, miss2 = 0;
    for (int o = 0; o < outer; o++) {
        for (int k = 0; k < inner; k++) {
            int act = (k < inner - 1) ? 1 : 0;
            if (st1 != act) miss1++;
            st1 = act;
            if ((st2 >= 2) != act) miss2++;
            if (act) { if (st2 < 3) st2++; }
            else     { if (st2 > 0) st2--; }
        }
    }
    printf("%d %d %d", miss1, miss2, miss1 - miss2);
    return 0;
}
`,
        cases: [
          ["5 4 0 1", "10 6 4"],
          ["10 4 0 1", "20 11 9"],
          ["3 2 1 3", "5 3 2"],
        ],
      },
    ],
  },
  {
    id: "co-u22",
    subject: "CO",
    folder: CO_STAGE,
    language: "c",
    knowledgeId: "co.io.interrupt-dma",
    items: [
      {
        title: "同步突发总线传输周期与有效带宽计算",
        question: "100MHz 32 位(4B)总线，发址 1 拍+等待 2 拍+8 拍突发，有效带宽多少 MB/s？",
        right: "290.91",
        wrong: "400.00",
        anchor: "double bw = (double)bytes * (double)busMHz / (double)cycles;",
        why: "总耗时 1+2+8=11 拍，共传 8×4=32B，有效带宽 = 32B × 100MHz / 11 拍 = 290.91 MB/s，远高于单字传输的 100 MB/s！",
        task: "把突发拍数从 8 改为 1（普通单次传输），观察有效带宽暴跌至 100.00 MB/s。",
        word: "printf",
        code: String.raw`#include <stdio.h>

int main(void) {
    long long busMHz, busB, addrCyc, burstBeats, waitCyc;
    if (scanf("%lld%lld%lld%lld%lld", &busMHz, &busB, &addrCyc, &burstBeats, &waitCyc) != 5) return 1;
    long long cycles = addrCyc + waitCyc + burstBeats;
    if (cycles <= 0 || burstBeats <= 0) return 1;
    long long bytes = burstBeats * busB;
    double bw = (double)bytes * (double)busMHz / (double)cycles;
    printf("%lld %lld %.2f", cycles, bytes, bw);
    return 0;
}
`,
        cases: [
          ["100 4 1 8 2", "11 32 290.91"],
          ["100 4 1 1 2", "4 4 100.00"],
          ["50 8 1 4 0", "5 32 320.00"],
        ],
      },
      {
        title: "多级嵌套中断屏蔽字自动构造",
        question: "4 级中断处理优先级为 L2>L3>L1>L4，L1 与 L3 的屏蔽字分别是？",
        right: "1001 与 1011",
        wrong: "1101 与 1110",
        anchor: "putchar(rank[j] >= rank[i] ? '1' : '0');",
        why: "屏蔽字第 j 位为 1 表示屏蔽 Lj；任何中断必须屏蔽自身及所有处理优先级更低的中断，故最高级全 1，最低级仅自身位为 1。",
        task: "输入降序优先级 1 2 3 4，验证屏蔽字恰好形成上三角矩阵 1111 0111 0011 0001。",
        word: "for",
        code: String.raw`#include <stdio.h>

int main(void) {
    int n, rank[16] = {0};
    if (scanf("%d", &n) != 1 || n < 1 || n > 12) return 1;
    for (int r = 0; r < n; r++) {
        int id;
        if (scanf("%d", &id) != 1 || id < 1 || id > n) return 1;
        rank[id] = r;
    }
    for (int i = 1; i <= n; i++) {
        if (i > 1) putchar(' ');
        for (int j = 1; j <= n; j++)
            putchar(rank[j] >= rank[i] ? '1' : '0');
    }
    return 0;
}
`,
        cases: [
          ["4\n2 3 1 4", "1001 1111 1011 0001"],
          ["4\n1 2 3 4", "1111 0111 0011 0001"],
          ["3\n3 1 2", "110 010 111"],
        ],
      },
      {
        title: "多级嵌套中断抢占与完成次序时间线模拟",
        question: "L1(级2,t=1,长4) 运行时被 t=2 到达的 L2(级1,长3) 抢占，t=3 到 L3(级3,长2)，完成次序为？",
        right: "2 1 3",
        wrong: "1 2 3",
        anchor: "if (best < 0 || prio[i] < prio[best]) best = i;",
        why: "高优先级 L2 立即抢占 L1 并于 t=5 先完工；随后恢复 L1 于 t=8 完工；被二者屏蔽的低优先级 L3 最后于 t=10 完工。",
        task: "把 L3 的到达时刻改到 t=0 且优先级别设最高（1），观察其最先完工。",
        word: "while",
        code: String.raw`#include <stdio.h>

int main(void) {
    int n, prio[16], arr[16], rem[16], order[16];
    if (scanf("%d", &n) != 1 || n < 1 || n > 16) return 1;
    for (int i = 0; i < n; i++)
        if (scanf("%d%d%d", &prio[i], &arr[i], &rem[i]) != 3) return 1;
    int t = 0, done = 0;
    while (done < n) {
        int best = -1;
        for (int i = 0; i < n; i++) {
            if (arr[i] <= t && rem[i] > 0) {
                if (best < 0 || prio[i] < prio[best]) best = i;
            }
        }
        t++;
        if (best >= 0) {
            rem[best]--;
            if (rem[best] == 0) order[done++] = best + 1;
        }
    }
    for (int i = 0; i < n; i++) printf("%d ", order[i]);
    printf("%d", t);
    return 0;
}
`,
        cases: [
          ["3\n2 1 4\n1 2 3\n3 3 2", "2 1 3 10"],
          ["3\n3 0 2\n2 0 2\n1 0 2", "3 2 1 6"],
          ["2\n1 2 3\n2 2 2", "1 2 7"],
        ],
      },
      {
        title: "中断驱动 I/O vs DMA 方式 CPU 时间占比对比",
        question: "2MB/s 设备、500MHz CPU，每 4B 中断耗 100 拍 vs 每 4000B DMA 耗 1000 拍，CPU 占比为？",
        right: "10.00% vs 0.10%",
        wrong: "10.00% vs 1.00%",
        anchor: "double dmaPct = 100.0 * dmaCycPerSec / cpuCycPerSec;",
        why: "中断方式每秒触发 50 万次 ISR 吃掉 10% CPU；DMA 仅每整块首尾各介入一次，每秒仅 500 次，CPU 开销骤降至 0.10%（差 100 倍）！",
        task: "把 DMA 块大小从 4000B 扩大到 8000B，验证 DMA 占用 CPU 比例继续减半至 0.05%。",
        word: "printf",
        code: String.raw`#include <stdio.h>

int main(void) {
    double rateBps, wordB, blkB, isrCyc, dmaCyc, cpuMHz;
    if (scanf("%lf%lf%lf%lf%lf%lf", &rateBps, &wordB, &blkB, &isrCyc, &dmaCyc, &cpuMHz) != 6) return 1;
    if (wordB <= 0 || blkB <= 0 || cpuMHz <= 0) return 1;
    double cpuCycPerSec = cpuMHz * 1000000.0;
    double intrCycPerSec = (rateBps / wordB) * isrCyc;
    double dmaCycPerSec = (rateBps / blkB) * dmaCyc;
    double intrPct = 100.0 * intrCycPerSec / cpuCycPerSec;
    double dmaPct = 100.0 * dmaCycPerSec / cpuCycPerSec;
    printf("%.2f%% %.2f%%", intrPct, dmaPct);
    return 0;
}
`,
        cases: [
          ["2000000 4 4000 100 1000 500", "10.00% 0.10%"],
          ["2000000 4 8000 100 1000 500", "10.00% 0.05%"],
          ["4000000 8 4000 200 500 1000", "10.00% 0.05%"],
        ],
      },
      {
        title: "DMA 周期窃取下主存剩余带宽与窃取次数计算",
        question: "主存周期 50ns、数据宽 4B，DMA 速率 20MB/s 时窃取主存带宽百分比与 100us 窃取次数为？",
        right: "25.00% 与 500 次",
        wrong: "50.00% 与 1000 次",
        anchor: "double maxBW = (double)busB * 1000.0 / (double)tMem;",
        why: "主存峰值带宽 = 4B / 50ns = 80 MB/s；DMA 占 20/80 = 25%，剩余 60 MB/s 归 CPU；100us 内传 2000B 需窃取 2000/4 = 500 个主存周期。",
        task: "输入 DMA 速率 50MB/s 到峰值仅 40MB/s 的主存（100 4 50 10），观察程序报 OVERFLOW 过载。",
        word: "if",
        code: String.raw`#include <stdio.h>

int main(void) {
    long long tMem, busB, devMBs, windowUs;
    if (scanf("%lld%lld%lld%lld", &tMem, &busB, &devMBs, &windowUs) != 4) return 1;
    if (tMem <= 0 || busB <= 0 || devMBs < 0 || windowUs < 0) return 1;
    double maxBW = (double)busB * 1000.0 / (double)tMem;
    if ((double)devMBs > maxBW) {
        printf("OVERFLOW");
        return 0;
    }
    double cpuBW = maxBW - (double)devMBs;
    double stealPct = 100.0 * (double)devMBs / maxBW;
    long long steals = (devMBs * windowUs) / busB;
    printf("%.2f %.2f%% %lld", cpuBW, stealPct, steals);
    return 0;
}
`,
        cases: [
          ["50 4 20 100", "60.00 25.00% 500"],
          ["25 8 0 100", "320.00 0.00% 0"],
          ["100 4 50 10", "OVERFLOW"],
        ],
      },
    ],
  },
];
