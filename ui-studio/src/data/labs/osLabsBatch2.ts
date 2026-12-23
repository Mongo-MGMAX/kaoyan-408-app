import type { InteractiveLesson, LessonStep, StepPromptChoice } from "../../types/uiBridge";

/**
 * 408 Operating Systems Interactive Labs Batch 2 (13 Labs: os-lab-20 .. os-lab-32)
 * Covers Memory & Virtual Memory Management (os-lab-20 .. os-lab-26)
 * and File Systems & I/O Management (os-lab-27 .. os-lab-32).
 */

function toHex(n: number, digits = 4): string {
  return "0x" + (n >>> 0).toString(16).toUpperCase().padStart(digits, "0");
}

function makeLab(spec: Omit<InteractiveLesson, "steps">): InteractiveLesson {
  const defaults: Record<string, number | string> = {};
  for (const c of spec.controls ?? []) {
    defaults[c.id] = c.defaultValue;
  }
  return {
    ...spec,
    steps: spec.buildSteps!(defaults),
  };
}

/** Build guaranteed-unique prompt choices from a correct answer + candidate distractors. */
function uniqueChoices(
  prefix: string,
  correctLabel: string,
  correctFeedback: string,
  distractors: Array<{ label: string; feedback: string }>,
): StepPromptChoice[] {
  const seen = new Set<string>([correctLabel]);
  const out: StepPromptChoice[] = [
    { id: `${prefix}-ok`, label: correctLabel, isCorrect: true, feedback: correctFeedback },
  ];
  let idx = 0;
  for (const d of distractors) {
    if (!seen.has(d.label) && out.length < 3) {
      seen.add(d.label);
      out.push({ id: `${prefix}-bad-${idx++}`, label: d.label, isCorrect: false, feedback: d.feedback });
    }
  }
  return out;
}

/* ============================================================================
 * 第三章 · 内存与虚拟内存管理（7 Labs: os-lab-20 .. os-lab-26）
 * ========================================================================== */

const LAB_20_DYNAMIC_PARTITION = makeLab({
  id: "os-lab-20",
  title: "连续内存动态分区分配（首次/最佳/最坏/临近适应）与外部碎片",
  subject: "OS",
  family: "cache-vm",
  difficulty: "408 内存管理核心 · 第 3 章",
  examLinkLabel: "动态分区分配 · FF/NF/BF/WF 选块规则与外部碎片紧凑",
  knowledgeId: "os.mem.dynamic_partition",
  prerequisites: ["连续内存分配", "空闲分区链"],
  learningGoal:
    "切换四种动态分区分配算法并调节两批作业的申请大小，亲眼对比低址优先、循环指针、最小够用与最大优先带来的空闲块切割差异与外部碎片成因。",
  zeroIntro: {
    terms: ["首次适应 FF / 临近适应 NF", "最佳适应 BF / 最坏适应 WF", "外部碎片与紧凑（Compaction）"],
    prereq: "想象停车场里停着几辆车，中间留出 4 段长短不一的空车位，新来的大巴该停哪一段？",
    whyUse: "408 选择题极爱给出一串空闲分区和连续申请序列，考查 FF/BF/WF/NF 各自选中的起始地址，以及“哪种算法最容易产生极小外部碎片（BF）”！",
  },
  summaryKid:
    "四位停车场管理员各有脾气：FF 永远从 1 号口找第一个够大的，NF 从上次停完的地方接着找，BF 专挑刚好能塞下的最紧车位，WF 专挑最宽敞的大空地切一刀！",
  summaryFormal:
    "基于地址递增空闲链模拟 FF/NF/BF/WF 连续两轮内存分配，量化剩余最大连续空洞、外部碎片总量与紧凑（紧缩）触发条件。",
  controls: [
    {
      id: "algo",
      label: "动态分区分配算法",
      kind: "select",
      options: [
        { value: "first", label: "首次适应 FF（低址优先）" },
        { value: "next", label: "临近适应 NF（循环首次）" },
        { value: "best", label: "最佳适应 BF（最小够用）" },
        { value: "worst", label: "最坏适应 WF（最大优先）" },
      ],
      defaultValue: "best",
    },
    { id: "req1", label: "进程 P1 申请大小", kind: "range", min: 20, max: 120, step: 10, unit: "KB", defaultValue: 60 },
    { id: "req2", label: "进程 P2 申请大小", kind: "range", min: 20, max: 120, step: 10, unit: "KB", defaultValue: 50 },
  ],
  buildSteps(inputs): LessonStep[] {
    const algo = String(inputs.algo ?? "best");
    const req1 = Number(inputs.req1 ?? 60);
    const req2 = Number(inputs.req2 ?? 50);

    const algoNames: Record<string, string> = {
      first: "首次适应 (FF)",
      next: "临近适应 (NF)",
      best: "最佳适应 (BF)",
      worst: "最坏适应 (WF)",
    };

    interface Hole {
      id: string;
      start: number;
      size: number;
    }

    const initHoles: Hole[] = [
      { id: "H0", start: 0, size: 40 },
      { id: "H1", start: 60, size: 100 },
      { id: "H2", start: 200, size: 70 },
      { id: "H3", start: 300, size: 140 },
    ];

    const pickHole = (holes: Hole[], req: number, cursor: number): { idx: number; nextCursor: number } => {
      if (algo === "first") {
        const idx = holes.findIndex((h) => h.size >= req);
        return { idx, nextCursor: idx >= 0 ? idx : cursor };
      }
      if (algo === "next") {
        for (let k = 0; k < holes.length; k++) {
          const idx = (cursor + k) % holes.length;
          if (holes[idx].size >= req) return { idx, nextCursor: idx };
        }
        return { idx: -1, nextCursor: cursor };
      }
      if (algo === "best") {
        let bestIdx = -1;
        for (let i = 0; i < holes.length; i++) {
          if (holes[i].size >= req && (bestIdx === -1 || holes[i].size < holes[bestIdx].size)) {
            bestIdx = i;
          }
        }
        return { idx: bestIdx, nextCursor: bestIdx >= 0 ? bestIdx : cursor };
      }
      // worst
      let worstIdx = -1;
      for (let i = 0; i < holes.length; i++) {
        if (holes[i].size >= req && (worstIdx === -1 || holes[i].size > holes[worstIdx].size)) {
          worstIdx = i;
        }
      }
      return { idx: worstIdx, nextCursor: worstIdx >= 0 ? worstIdx : cursor };
    };

    const h1 = initHoles.map((h) => ({ ...h }));
    const p1Res = pickHole(h1, req1, 0);
    const p1Hole = p1Res.idx >= 0 ? { ...h1[p1Res.idx] } : null;
    if (p1Res.idx >= 0) {
      h1[p1Res.idx].start += req1;
      h1[p1Res.idx].size -= req1;
    }

    const h2 = h1.map((h) => ({ ...h }));
    const startCursor2 = algo === "next" && p1Res.idx >= 0 ? (p1Res.nextCursor + 1) % h2.length : 0;
    const p2Res = pickHole(h2, req2, startCursor2);
    const p2Hole = p2Res.idx >= 0 ? { ...h2[p2Res.idx] } : null;
    if (p2Res.idx >= 0) {
      h2[p2Res.idx].start += req2;
      h2[p2Res.idx].size -= req2;
    }

    const totalFree = h2.reduce((s, h) => s + h.size, 0);
    const maxHole = Math.max(...h2.map((h) => h.size));
    const tinyCount = h2.filter((h) => h.size > 0 && h.size <= 30).length;
    const testBigReq = Math.min(totalFree, maxHole + 20);
    const fragBlocked = testBigReq > maxHole && testBigReq <= totalFree;

    return [
      {
        id: "os20-s0",
        index: 0,
        operatorCall: `mem.alloc(algo="${algo}", proc="P1", size=${req1}KB)`,
        focusLabel: `${algoNames[algo]} 为 P1(${req1}KB) 选中 ${p1Hole ? `${p1Hole.id} (${p1Hole.size}KB, 始址 ${p1Hole.start}K)` : "分配失败"}`,
        focusIds: ["p1-alloc"],
        kidAction: `初始有 4 块空地：40K、100K、70K、140K。管理员按「${algoNames[algo]}」规则给 P1(${req1}K) 批了 ${p1Hole ? `${p1Hole.id}(原 ${p1Hole.size}K)` : "无地可批"}，切走后该块还剩 ${p1Hole ? p1Hole.size - req1 : 0}K！`,
        kidWhy: `选块策略不同，留下的零头位置完全不同：BF 专挑最贴身的空地，切完常剩极窄的边角料！`,
        formalAction: `空闲链按地址递增排列 [40K, 100K, 70K, 140K]。${algoNames[algo]} 选中 ${p1Hole ? `${p1Hole.id}（起始 ${p1Hole.start}KB，原长 ${p1Hole.size}KB → 剩余 ${p1Hole.size - req1}KB）` : "无满足分区"}。`,
        formalWhy: `408 性能共识：首次适应 FF 通常综合性能最好且保留高址大空闲区；最佳适应 BF 产生最多极小外部碎片；最坏适应 WF 易过早破坏大空闲区。`,
        analogyBoundary: {
          whereItBreaks: "动态分区释放时若与前后空闲区相邻，OS 会立刻合并为一个大空闲区，不会一直碎下去。",
          examTruth: "动态分区分配只有「外部碎片」，不存在固定分区那种「内部碎片」！",
        },
        sceneState: {
          headline: `步骤 1 · ${algoNames[algo]} 为 P1(${req1}KB) 选块切割`,
          formula: p1Hole ? `选中 ${p1Hole.id} (原 ${p1Hole.size}K) → 分配 [${p1Hole.start}K, ${p1Hole.start + req1}K)，余 ${p1Hole.size - req1}K` : `无 ≥ ${req1}KB 的空闲分区`,
          cells: initHoles.map((h, i) => ({
            label: `${h.id} @${h.start}K`,
            value: `${h.size} KB`,
            sub: i === p1Res.idx ? `P1 切走 ${req1}K` : "未动",
            tone: i === p1Res.idx ? "ok" : "normal",
          })),
          row2: h1.map((h, i) => ({
            label: `${h.id} 剩余`,
            value: `${h.size} KB`,
            sub: h.size === 0 ? "已耗尽" : `新始址 ${h.start}K`,
            tone: i === p1Res.idx ? (h.size > 0 && h.size <= 30 ? "alert" : "active") : "muted",
          })),
          metrics: [
            { k: "当前算法", v: algoNames[algo] },
            { k: "P1 申请", v: `${req1} KB` },
            { k: "P1 命中分区", v: p1Hole ? `${p1Hole.id} (${p1Hole.size}K)` : "失败" },
            { k: "切割剩余", v: p1Hole ? `${p1Hole.size - req1} KB` : "-" },
          ],
          invariant: `动态分区无内部碎片 · 剩余总空闲 = ${h1.reduce((s, h) => s + h.size, 0)} KB`,
        },
      },
      {
        id: "os20-s1",
        index: 1,
        operatorCall: `mem.alloc(algo="${algo}", proc="P2", size=${req2}KB)`,
        focusLabel: `第二轮为 P2(${req2}KB) 分配：${p2Hole ? `命中 ${p2Hole.id}（剩余 ${p2Hole.size - req2}KB）` : "分配失败"}`,
        focusIds: ["p2-alloc"],
        kidAction: `紧接着 P2(${req2}K) 也来了！${algo === "next" ? `注意 NF 管理员不回 1 号口，而是从上次停车的下一个空位继续往后扫！` : `管理员再次按「${algoNames[algo]}」扫描当前空地。`}最终 P2 拿到 ${p2Hole ? p2Hole.id : "空手而归"}！`,
        kidWhy: `临近适应 NF 虽然省去了每次从头扫描的时间，但容易把高地址的大空地也提前切碎！`,
        formalAction: `P2(${req2}KB) 扫描结果：${p2Hole ? `命中 ${p2Hole.id}（分配前 ${p2Hole.size}KB → 分配后 ${p2Hole.size - req2}KB，始址 ${p2Hole.start}KB）` : "当前无足够大连续空闲区"}。`,
        formalWhy: `连续分配要求整个进程必须装入一块连续物理空间；若用 BF 维护空闲链，需按容量递增排序，回收合并时需重新插入排序位置。`,
        analogyBoundary: null,
        prompt: {
          question: `按「${algoNames[algo]}」先后分配 P1(${req1}KB) 和 P2(${req2}KB) 后，P2 最终落入哪个空闲分区？`,
          ungraded: true,
          choices: uniqueChoices(
            "os20-p2",
            p2Hole ? `${p2Hole.id}（分配后余 ${p2Hole.size - req2}KB）` : "分配失败（无足够大分区）",
            `完全正确！按 ${algoNames[algo]} 规则，P1 切割后 P2 正好命中 ${p2Hole ? p2Hole.id : "空"}。`,
            [
              { label: "H0（40KB 原始低址块）", feedback: "检查 H0 当前剩余容量以及所选算法的排序/扫描规则，再算一次！" },
              { label: "H3（140KB 原始最大块）", feedback: "只有满足所选算法优先级的空闲块才会被 P2 选中哦！" },
              { label: "H1（100KB 原始中块）", feedback: "注意 P1 已经对空闲链做过一次切割，要以切割后的剩余容量重新判定！" },
            ],
          ),
        },
        sceneState: {
          headline: `步骤 2 · P2(${req2}KB) 二次分配与空闲链演化`,
          formula: `剩余空闲分区 = [${h2.map((h) => `${h.id}:${h.size}K`).join(", ")}]`,
          cells: h1.map((h, i) => ({
            label: `P2 前 ${h.id}`,
            value: `${h.size} KB`,
            sub: i === p2Res.idx ? `P2 选中!` : "候选",
            tone: i === p2Res.idx ? "accent" : "normal",
          })),
          row2: h2.map((h, i) => ({
            label: `P2 后 ${h.id}`,
            value: `${h.size} KB`,
            sub: h.size > 0 && h.size <= 30 ? "极小碎片!" : h.size === 0 ? "已用尽" : "可用",
            tone: h.size > 0 && h.size <= 30 ? "alert" : i === p2Res.idx ? "ok" : "muted",
          })),
          metrics: [
            { k: "P2 命中分区", v: p2Hole ? p2Hole.id : "失败" },
            { k: "总剩余空闲", v: `${totalFree} KB` },
            { k: "最大连续块", v: `${maxHole} KB` },
            { k: "≤30K 小碎片数", v: `${tinyCount} 块` },
          ],
          invariant: `两轮分配后剩余空闲总和 = ${totalFree} KB（原 350KB 减去已分配）`,
        },
      },
      {
        id: "os20-s2",
        index: 2,
        operatorCall: `mem.checkExternalFragmentation(testReq=${testBigReq}KB)`,
        focusLabel: `总空闲 ${totalFree}KB 却最大仅连续 ${maxHole}KB → 外部碎片可通过「紧凑」消除`,
        focusIds: ["ext-frag"],
        kidAction: `现在总空地还有 ${totalFree}K，但被已占用的地盘割成几截，最长的一截只有 ${maxHole}K！如果来一辆 ${testBigReq}K 的大车，明明总空地够大却停不下——这就是「外部碎片」！`,
        kidWhy: `要解决外部碎片，只能请所有停好的车集体往左边挪一挪（紧凑/紧缩），把零散空位拼成一整块大空地！`,
        formalAction: `若此时进程 P3 申请 ${testBigReq}KB：总空闲 ${totalFree}KB ≥ ${testBigReq}KB，但最大连续分区 ${maxHole}KB ${fragBlocked ? `< ${testBigReq}KB，触发外部碎片阻塞` : `≥ ${testBigReq}KB，尚可装入`}。紧凑技术需配合动态重定位寄存器移动作业。`,
        formalWhy: `408 必考对比：紧凑（Compaction）时间开销大且必须有硬件重定位寄存器支持；分页管理则从根本上消除了外部碎片（仅留最后一页内部碎片）。`,
        analogyBoundary: null,
        sceneState: {
          headline: `步骤 3 · 外部碎片诊断与紧凑（Compaction）代价`,
          formula: `总空闲 ${totalFree}KB vs 最大连续块 ${maxHole}KB → 申请 ${testBigReq}KB：${fragBlocked ? "因外部碎片失败!" : "勉强可装入"}`,
          flow: [
            { id: "f1", label: `零散空闲合计`, sub: `${totalFree} KB`, tone: "active" },
            { id: "f2", label: `最大连续空洞`, sub: `${maxHole} KB`, tone: fragBlocked ? "alert" : "ok" },
            { id: "f3", label: `紧凑迁移进程`, sub: `需动态重定位`, tone: "accent" },
            { id: "f4", label: `合并后大空洞`, sub: `${totalFree} KB 连续`, tone: "ok" },
          ],
          metrics: [
            { k: "碎片类型", v: "外部碎片" },
            { k: "最大连续块", v: `${maxHole} KB` },
            { k: "紧凑后连续块", v: `${totalFree} KB` },
            { k: "硬件前提", v: "动态重定位寄存器" },
          ],
          invariant: `外部碎片判据：∑空闲块 ≥ 请求量 且 max(空闲块) < 请求量`,
        },
      },
    ];
  },
});

const LAB_21_PAGING_EAT = makeLab({
  id: "os-lab-21",
  title: "基本分页地址变换与有效访问时间 EAT（含 TLB 命中率）",
  subject: "OS",
  family: "cache-vm",
  difficulty: "408 内存管理高频 · 第 3 章",
  examLinkLabel: "分页 MMU 硬件变换 · 页号/偏移拆分、越界中断与串/并行 TLB EAT 计算",
  knowledgeId: "os.mem.paging_eat",
  prerequisites: ["二进制位移与取模", "局部性原理"],
  learningGoal:
    "调节页面大小、逻辑地址与快表 TLB 命中率，亲手完成逻辑地址到物理地址的二进制拼接，并彻底分清 TLB 串行查询与并行查询两种 EAT 公式。",
  zeroIntro: {
    terms: ["页号 P 与页内偏移 W", "页表寄存器 PTR（始址+长度）", "快表 TLB 与有效访问时间 EAT"],
    prereq: "就像查字典：先翻目录（页表）找到第几页（物理块号），再直接看那一页的第几行（页内偏移）；常用字贴在便利贴（TLB）上秒查！",
    whyUse: "基本分页地址换算和带 TLB 的 EAT 计算几乎是 408 每年必送分题，唯一易错点是串行 vs 并行查询 TLB 的公式差异！",
  },
  summaryKid:
    "把逻辑地址一刀切成「第几页」和「页内第几格」：页内位置原封不动照抄，只把逻辑页号换成物理块号拼回去；快表就像随手贴，命中率越高越省时间！",
  summaryFormal:
    "模拟基本分页机构 MMU 查表变换与页表长度越界检测，并对比 TLB 串行查找与同时查找主存两种模式下的有效访存时间 EAT。",
  controls: [
    {
      id: "pageSizeKB",
      label: "页面大小",
      kind: "select",
      options: [
        { value: 1, label: "1 KB (偏移 10 位)" },
        { value: 4, label: "4 KB (偏移 12 位)" },
        { value: 8, label: "8 KB (偏移 13 位)" },
      ],
      defaultValue: 4,
    },
    { id: "logicalAddr", label: "逻辑地址 A (十进制字节)", kind: "range", min: 0, max: 32768, step: 512, unit: "B", defaultValue: 10500 },
    { id: "tlbHitPct", label: "快表 TLB 命中率 h", kind: "range", min: 50, max: 98, step: 2, unit: "%", defaultValue: 90 },
  ],
  buildSteps(inputs): LessonStep[] {
    const pageSizeKB = Number(inputs.pageSizeKB ?? 4);
    const logicalAddr = Number(inputs.logicalAddr ?? 10500);
    const tlbHitPct = Number(inputs.tlbHitPct ?? 90);

    const pageSize = pageSizeKB * 1024;
    const offsetBits = Math.round(Math.log2(pageSize));
    const pageNo = Math.floor(logicalAddr / pageSize);
    const offset = logicalAddr % pageSize;
    const ptLen = 8;
    const frameTable = [12, 5, 19, 3, 27, 8, 14, 21];
    const outOfBounds = pageNo >= ptLen;
    const frameNo = outOfBounds ? -1 : frameTable[pageNo];
    const physAddr = outOfBounds ? -1 : frameNo * pageSize + offset;

    const h = tlbHitPct / 100;
    const tTlb = 10;
    const tMem = 100;
    const eatSerial = h * (tTlb + tMem) + (1 - h) * (tTlb + 2 * tMem);
    const eatParallel = h * (tTlb + tMem) + (1 - h) * (2 * tMem);

    return [
      {
        id: "os21-s0",
        index: 0,
        operatorCall: `mmu.split(A=${logicalAddr}, pageSize=${pageSizeKB}KB)`,
        focusLabel: `拆分逻辑地址 A=${logicalAddr} → 页号 P=${pageNo}，页内偏移 W=${offset}（占 ${offsetBits} 位）`,
        focusIds: ["addr-split"],
        kidAction: `每页能装 ${pageSize} 字节。拿 ${logicalAddr} 除以 ${pageSize}：商是 ${pageNo}（第 ${pageNo} 号页），余数是 ${offset}（这一页里的第 ${offset} 格）！`,
        kidWhy: `因为页面大小是 2 的 ${offsetBits} 次幂，硬件根本不用做除法，直接把二进制低 ${offsetBits} 位剪下来当页内偏移就行！`,
        formalAction: `页面大小 L = ${pageSizeKB}KB = 2^${offsetBits}B，故页内偏移占 ${offsetBits} 位。P = ⌊${logicalAddr}/${pageSize}⌋ = ${pageNo}，W = ${logicalAddr} mod ${pageSize} = ${offset}（${toHex(offset, 4)}）。`,
        formalWhy: `408 必考：基本分页的地址空间是一维的，程序员只需给出单一逻辑地址，拆分完全由硬件 MMU 自动完成。`,
        analogyBoundary: {
          whereItBreaks: "实际硬件不是十进制做除法，而是直接对二进制位切片，所以页面大小必须是 2 的整数次幂。",
          examTruth: "若页面大小为 4KB（2^12B），十六进制逻辑地址的低 3 位就是页内偏移 W，高位直接是页号 P！",
        },
        sceneState: {
          headline: `步骤 1 · 逻辑地址拆分（页面 ${pageSizeKB}KB = 2^${offsetBits}B）`,
          formula: `A = ${logicalAddr} (${toHex(logicalAddr, 5)}) → P = ${pageNo}, W = ${offset} (${toHex(offset, 4)})`,
          cells: [
            { label: "逻辑地址 A", value: `${logicalAddr}`, sub: toHex(logicalAddr, 5), tone: "active" },
            { label: "页号 P = ⌊A/L⌋", value: `${pageNo}`, sub: outOfBounds ? `≥ 页表长 ${ptLen}!` : `< 页表长 ${ptLen}`, tone: outOfBounds ? "alert" : "ok" },
            { label: `页内偏移 W (${offsetBits}位)`, value: `${offset}`, sub: toHex(offset, 4), tone: "accent" },
            { label: "页表长度 M", value: `${ptLen} 项`, sub: "合法页号 0..7", tone: "normal" },
          ],
          metrics: [
            { k: "页面大小 L", v: `${pageSize} B` },
            { k: "偏移位数", v: `${offsetBits} bit` },
            { k: "页号 P", v: String(pageNo) },
            { k: "偏移 W", v: `${offset} B` },
          ],
          invariant: `地址恒等式：P × L + W = ${pageNo} × ${pageSize} + ${offset} = ${logicalAddr}`,
        },
      },
      {
        id: "os21-s1",
        index: 1,
        operatorCall: `mmu.translate(P=${pageNo}, W=${offset}, ptLen=${ptLen})`,
        focusLabel: outOfBounds ? `页号 P=${pageNo} ≥ 页表长度 ${ptLen}，触发越界中断！` : `查页表得块号 b=${frameNo} → 物理地址 = ${physAddr} (${toHex(physAddr, 5)})`,
        focusIds: ["pt-lookup"],
        kidAction: outOfBounds
          ? `糟糕！目录里一共只有 0~7 号共 8 页，你要找第 ${pageNo} 页，保安立刻拉响越界警报拒绝访问！`
          : `查目录第 ${pageNo} 行，写着它住在物理大楼的 ${frameNo} 号房间！把块号 ${frameNo} 和原封不动的偏移 ${offset} 拼起来，就得到物理地址 ${physAddr}！`,
        kidWhy: `页内偏移量在变换前后绝对不变，变的只有前面的“页号→物理块号”！`,
        formalAction: outOfBounds
          ? `硬件比较 P(${pageNo}) ≥ M(${ptLen})，立刻产生地址越界中断，中止访存。`
          : `P(${pageNo}) < M(${ptLen}) 合法，查页表项得物理块号 b = ${frameNo}，拼接得物理地址 E = b × L + W = ${frameNo} × ${pageSize} + ${offset} = ${physAddr}（${toHex(physAddr, 5)}）。`,
        formalWhy: `无快表时，每次访问数据需 2 次访存：第 1 次读主存页表取块号，第 2 次按物理地址存取真正的数据/指令。`,
        analogyBoundary: null,
        sceneState: {
          headline: `步骤 2 · 页表越界检查与物理地址拼接`,
          formula: outOfBounds
            ? `P(${pageNo}) ≥ M(${ptLen}) → 越界中断（Trap）`
            : `物理地址 = ${frameNo} × ${pageSize} + ${offset} = ${physAddr} (${toHex(physAddr, 5)})`,
          flow: [
            { id: "ptr", label: "PTR 越界检查", sub: `P=${pageNo} vs M=${ptLen}`, tone: outOfBounds ? "alert" : "ok" },
            { id: "pte", label: "查主存页表", sub: outOfBounds ? "已拦截" : `PTE[${pageNo}] → b=${frameNo}`, tone: outOfBounds ? "alert" : "active" },
            { id: "concat", label: "高位拼接低位", sub: outOfBounds ? "中止" : `b=${frameNo} || W=${offset}`, tone: outOfBounds ? "alert" : "accent" },
            { id: "pa", label: "物理地址 PA", sub: outOfBounds ? "非法地址" : `${physAddr} (${toHex(physAddr, 5)})`, tone: outOfBounds ? "alert" : "ok" },
          ],
          metrics: [
            { k: "越界判定", v: outOfBounds ? "越界中断!" : "合法通过" },
            { k: "物理块号 b", v: outOfBounds ? "N/A" : String(frameNo) },
            { k: "无快表访存", v: outOfBounds ? "0 次" : "2 次主存" },
            { k: "物理地址", v: outOfBounds ? "中止" : toHex(physAddr, 5) },
          ],
          invariant: outOfBounds ? `越界保护触发：禁止访问进程地址空间外物理页` : `偏移不变性：PA mod L = ${physAddr % pageSize} == W(${offset})`,
        },
      },
      {
        id: "os21-s2",
        index: 2,
        operatorCall: `mmu.calcEAT(h=${tlbHitPct}%, tTLB=${tTlb}ns, tMem=${tMem}ns)`,
        focusLabel: `TLB 命中率 ${tlbHitPct}%：串行 EAT = ${eatSerial.toFixed(1)}ns vs 并行 EAT = ${eatParallel.toFixed(1)}ns`,
        focusIds: ["eat-calc"],
        kidAction: `快表贴纸查一次只要 ${tTlb}ns，查大主存要 ${tMem}ns。命中率 ${tlbHitPct}% 时，串行先查快表平均要 ${eatSerial.toFixed(1)}ns，并行同时查只要 ${eatParallel.toFixed(1)}ns，比没有快表的 200ns 快了一大截！`,
        kidWhy: `并行查询时，哪怕快表没命中，主存页表也在同步查着，省掉了未命中分支里白白等待的 ${tTlb}ns！`,
        formalAction: `设 t_TLB=${tTlb}ns, t_mem=${tMem}ns, h=${h.toFixed(2)}：串行 EAT = h(t_TLB+t_mem)+(1-h)(t_TLB+2t_mem) = ${eatSerial.toFixed(1)}ns；并行 EAT = h(t_TLB+t_mem)+(1-h)(2t_mem) = ${eatParallel.toFixed(1)}ns。`,
        formalWhy: `408 审题金规：看清题目说的是“先查快表再查慢表（串行）”还是“同时查询快表和主存页表（并行）”，两者相差 (1-h)·t_TLB！`,
        analogyBoundary: null,
        prompt: {
          question: `当 TLB 命中率 h=${tlbHitPct}%、查 TLB 需 10ns、访存需 100ns 时，采用「先查快表、未命中再查主存页表（串行）」的 EAT 是多少？`,
          ungraded: true,
          choices: uniqueChoices(
            "os21-eat",
            `${eatSerial.toFixed(1)} ns`,
            `算得丝毫不差！${h.toFixed(2)}×110 + ${(1 - h).toFixed(2)}×210 = ${eatSerial.toFixed(1)} ns！`,
            [
              { label: `${eatParallel.toFixed(1)} ns`, feedback: `这是“并行同时查询”的 EAT！串行模式未命中时耗时是 t_TLB + 2×t_mem = 210ns 哦！` },
              { label: `${(eatSerial + 20).toFixed(1)} ns`, feedback: `再核对一下公式：h×(10+100) + (1-h)×(10+200)！` },
            ],
          ),
        },
        sceneState: {
          headline: `步骤 3 · TLB 快表有效访问时间 EAT（h=${tlbHitPct}%）`,
          formula: `串行=${eatSerial.toFixed(1)}ns | 并行=${eatParallel.toFixed(1)}ns | 无快表=${2 * tMem}ns`,
          cells: [
            { label: "TLB 命中路径", value: `${tTlb + tMem} ns`, sub: `概率 ${tlbHitPct}%`, tone: "ok" },
            { label: "串行未命中", value: `${tTlb + 2 * tMem} ns`, sub: `概率 ${100 - tlbHitPct}%`, tone: "alert" },
            { label: "串行 EAT", value: `${eatSerial.toFixed(1)} ns`, sub: "先快表后主存", tone: "active" },
            { label: "并行 EAT", value: `${eatParallel.toFixed(1)} ns`, sub: "同时查省(1-h)t_TLB", tone: "accent" },
          ],
          metrics: [
            { k: "无快表耗时", v: `${2 * tMem} ns` },
            { k: "串行加速比", v: `${((2 * tMem) / eatSerial).toFixed(2)}x` },
            { k: "串/并行差值", v: `${(eatSerial - eatParallel).toFixed(1)} ns` },
            { k: "TLB 命中更新", v: "未命中时写入 TLB" },
          ],
          invariant: `EAT 范围约束：t_TLB + t_mem (${tTlb + tMem}ns) ≤ EAT ≤ t_TLB + 2t_mem (${tTlb + 2 * tMem}ns)`,
        },
      },
    ];
  },
});

const LAB_22_MULTILEVEL_PT = makeLab({
  id: "os-lab-22",
  title: "二级与多级页表地址划分、稀疏空间页框节省计算",
  subject: "OS",
  family: "cache-vm",
  difficulty: "408 内存管理高频 · 第 3 章",
  examLinkLabel: "多级页表 · 单页 PTE 上限、级数计算与稀疏地址空间页框节省",
  knowledgeId: "os.mem.multilevel_pt",
  prerequisites: ["基本分页机制", "2 的幂次换算"],
  learningGoal:
    "调节虚拟地址位数、页面大小与稀疏进程实际用到的页目录项数，推导单页最多容纳多少表项、需要几级页表，并直观看到多级页表如何将 MB 级常驻页表压缩到寥寥几个页框。",
  zeroIntro: {
    terms: ["单级页表连续驻留痛点", "顶级页目录（Page Directory）", "每级页表不超过 1 个页面"],
    prereq: "一本书有 100 万页，如果把 100 万条目录印成一整卷厚书必须全部抱在怀里太重了；分成「总目录 + 分卷目录」，只翻用到的分卷就行！",
    whyUse: "408 综合大题和选择题极爱考“32/36/40 位地址、4KB 页面、4B/8B 表项需要几级页表、各占几位、至少占多少页框”！",
  },
  summaryKid:
    "单级页表像一张超长的巨幅名单，不管你用不用都得整张铺在桌上占地方；多级页表只把「总目录」放桌上，用到哪几章再把那几章的小目录拿出来，省下 99% 的桌子空间！",
  summaryFormal:
    "根据虚拟地址宽度、页面大小与页表项字节数严格计算每级页表位数及级数，并量化稀疏进程下多级页表相对单级页表的物理页框节省率。",
  controls: [
    {
      id: "addrBits",
      label: "虚拟地址位数",
      kind: "select",
      options: [
        { value: 32, label: "32 位 (PTE=4B)" },
        { value: 36, label: "36 位 (PTE=8B)" },
        { value: 40, label: "40 位 (PTE=8B)" },
      ],
      defaultValue: 32,
    },
    {
      id: "pageSizeKB",
      label: "页面大小",
      kind: "select",
      options: [
        { value: 4, label: "4 KB (偏移 12 位)" },
        { value: 8, label: "8 KB (偏移 13 位)" },
      ],
      defaultValue: 4,
    },
    { id: "activeDirs", label: "稀疏进程实际用到的叶页表数", kind: "range", min: 1, max: 16, step: 1, unit: "张", defaultValue: 4 },
  ],
  buildSteps(inputs): LessonStep[] {
    const addrBits = Number(inputs.addrBits ?? 32);
    const pageSizeKB = Number(inputs.pageSizeKB ?? 4);
    const activeDirs = Number(inputs.activeDirs ?? 4);

    const pteBytes = addrBits === 32 ? 4 : 8;
    const pageSize = pageSizeKB * 1024;
    const offsetBits = Math.round(Math.log2(pageSize));
    const entriesPerPage = pageSize / pteBytes;
    const bitsPerLevel = Math.round(Math.log2(entriesPerPage));
    const vpnBits = addrBits - offsetBits;
    const levels = Math.ceil(vpnBits / bitsPerLevel);

    // Split vpnBits from bottom level up
    const levelBits: number[] = [];
    let rem = vpnBits;
    for (let i = 0; i < levels; i++) {
      const take = i === levels - 1 ? rem : Math.min(bitsPerLevel, rem);
      levelBits.unshift(take);
      rem -= take;
    }

    const singleLevelFrames = Math.pow(2, vpnBits) / entriesPerPage;
    const singleLevelMB = (singleLevelFrames * pageSizeKB) / 1024;
    // Multi-level resident frames for sparse process: 1 top dir + (levels===3 ? 1 mid dir : 0) + activeDirs leaf tables
    const multiFrames = (levels >= 3 ? 2 : 1) + activeDirs;
    const savedPct = ((1 - multiFrames / singleLevelFrames) * 100).toFixed(3);

    return [
      {
        id: "os22-s0",
        index: 0,
        operatorCall: `pt.calcLevels(addr=${addrBits}b, page=${pageSizeKB}KB, pte=${pteBytes}B)`,
        focusLabel: `单页容纳 ${entriesPerPage} 项（${bitsPerLevel} 位/级），${vpnBits} 位虚页号需 ${levels} 级页表`,
        focusIds: ["pt-levels"],
        kidAction: `每张纸（${pageSizeKB}KB）最多写 ${entriesPerPage} 行目录（${bitsPerLevel} 位编号）。现在总共有 ${vpnBits} 位页号要拆，每级切 ${bitsPerLevel} 位，一共需要 ⌈${vpnBits}/${bitsPerLevel}⌉ = ${levels} 级目录！`,
        kidWhy: `多级页表的硬性规矩：每一级单独的页表大小都不能超过 1 个页面（即顶级页表也刚好塞进 1 个物理页框）！`,
        formalAction: `单页容量 = ${pageSize}B / ${pteBytes}B = ${entriesPerPage} = 2^${bitsPerLevel} 项。虚页号位宽 = ${addrBits} - ${offsetBits} = ${vpnBits} 位，故所需级数 k = ⌈${vpnBits} / ${bitsPerLevel}⌉ = ${levels} 级。`,
        formalWhy: `408 高频陷阱：若问“顶级页表最多占 1 页”，就是按 ⌈虚页号位数 / 单页可容项数的对数⌉ 向上取整求级数！`,
        analogyBoundary: {
          whereItBreaks: "多级页表省了内存，却增加了无快表时的访存次数：k 级页表无快表时需 k+1 次访存！",
          examTruth: "多级页表是用「时间（额外查表访存）换空间（免去连续大页表常驻）」，实际靠 TLB 挽回时间！",
        },
        sceneState: {
          headline: `步骤 1 · 单页 PTE 上限与页表级数推导`,
          formula: `每页 ${entriesPerPage} 项 (2^${bitsPerLevel}) → 级数 k = ⌈${vpnBits} / ${bitsPerLevel}⌉ = ${levels}`,
          cells: [
            { label: "虚拟地址宽", value: `${addrBits} bit`, sub: `偏移 ${offsetBits} bit`, tone: "normal" },
            { label: "虚页号 VPN", value: `${vpnBits} bit`, sub: `需拆分成多级`, tone: "active" },
            { label: "单页 PTE 数", value: `${entriesPerPage} 项`, sub: `${bitsPerLevel} bit / 级`, tone: "accent" },
            { label: "所需页表级数", value: `${levels} 级`, sub: `无快表 ${levels + 1} 次访存`, tone: "ok" },
          ],
          metrics: [
            { k: "PTE 大小", v: `${pteBytes} B` },
            { k: "页面大小", v: `${pageSizeKB} KB` },
            { k: "顶级页表位数", v: `${levelBits[0]} bit` },
            { k: "无快表访存", v: `${levels + 1} 次` },
          ],
          invariant: `各级位数之和 + 偏移位数 = ${levelBits.join("+")} + ${offsetBits} = ${addrBits} bit`,
        },
      },
      {
        id: "os22-s1",
        index: 1,
        operatorCall: `pt.bitLayout(levels=[${levelBits.join(",")}], offset=${offsetBits})`,
        focusLabel: `逻辑地址位段划分：[${levelBits.map((b, i) => `L${i + 1}:${b}位`).join(" | ")} | 偏移:${offsetBits}位]`,
        focusIds: ["bit-layout"],
        kidAction: `把 ${addrBits} 位虚拟地址像切香肠一样切开：最右边 ${offsetBits} 位是页内偏移，左边依次分给 ${levels} 级目录（${levelBits.join("位、")}位），一级指着下一级往下找！`,
        kidWhy: `只要最高级目录（L1）的 ${levelBits[0]} 位不超过 ${bitsPerLevel} 位，顶级页目录就一定能稳稳放进 1 个物理页框里！`,
        formalAction: `逻辑地址自高向低划分：${levelBits.map((b, i) => `第 ${i + 1} 级索引 ${b} 位`).join(" → ")} → 页内偏移 ${offsetBits} 位。无快表时顺序访问 ${levels} 级页表再取数据，共 ${levels + 1} 次主存访问。`,
        formalWhy: `顶级页目录项数最多 2^${levelBits[0]} = ${Math.pow(2, levelBits[0])} 项，仅占 ${Math.pow(2, levelBits[0]) * pteBytes} B ≤ ${pageSizeKB}KB。`,
        analogyBoundary: null,
        sceneState: {
          headline: `步骤 2 · ${levels} 级页表逻辑地址位段切分（总宽 ${addrBits} 位）`,
          formula: `${levelBits.map((b, i) => `P${i + 1}(${b}b)`).join(" | ")} | Offset(${offsetBits}b)`,
          cells: [
            ...levelBits.map((b, i) => ({
              label: `第 ${i + 1} 级索引 P${i + 1}`,
              value: `${b} bit`,
              sub: `最多 ${Math.pow(2, b)} 项`,
              tone: (i === 0 ? "ok" : "active") as "ok" | "active",
            })),
            { label: "页内偏移 W", value: `${offsetBits} bit`, sub: `${pageSizeKB} KB 页内`, tone: "accent" },
          ],
          metrics: [
            { k: "顶级表项上限", v: `${Math.pow(2, levelBits[0])} 项` },
            { k: "顶级页表字节", v: `${Math.pow(2, levelBits[0]) * pteBytes} B` },
            { k: "单页上限", v: `${pageSize} B` },
            { k: "总地址位数", v: `${addrBits} bit` },
          ],
          invariant: `各级索引位宽均 ≤ ${bitsPerLevel} bit · 每张子页表严格 ≤ 1 页`,
        },
      },
      {
        id: "os22-s2",
        index: 2,
        operatorCall: `pt.compareSpace(single=${singleLevelFrames}, multi=${multiFrames})`,
        focusLabel: `稀疏空间仅需 ${multiFrames} 个页框（对比单级 ${singleLevelFrames} 页框 / ${singleLevelMB.toFixed(1)}MB），节省 ${savedPct}%`,
        focusIds: ["space-save"],
        kidAction: `单级页表哪怕只用一丁点内存，也得一口气占掉 ${singleLevelFrames} 个页框（${singleLevelMB.toFixed(1)} MB）！换成 ${levels} 级页表后，只需 ${multiFrames} 个页框就搞定，省下 ${savedPct}% 的内存！`,
        kidWhy: `未用到的虚拟地址区间根本不需要给它分配下级页表，顶级页目录里对应项直接标「无效（Valid=0）」就行！`,
        formalAction: `单级页表需连续占用 ${singleLevelFrames} 个页框（${singleLevelMB.toFixed(1)} MB）；${levels} 级页表下该稀疏进程仅需 ${levels >= 3 ? "1(顶级)+1(中级)" : "1(顶级)"} + ${activeDirs}(叶级) = ${multiFrames} 个离散页框（${multiFrames * pageSizeKB} KB），节省率达 ${savedPct}%。`,
        formalWhy: `408 必考认知：多级页表不仅大幅减少稀疏进程的页表占用，还允许各子页表离散存放且按需调入，不必在物理内存中连续存放整张页表！`,
        analogyBoundary: null,
        prompt: {
          question: `当前配置（${addrBits}位地址、${pageSizeKB}KB页面、${pteBytes}B表项）下，需要几级页表？无快表访存一次数据共需几次主存访问？`,
          ungraded: true,
          choices: uniqueChoices(
            "os22-lvl",
            `${levels} 级页表，无快表需 ${levels + 1} 次访存`,
            `非常准确！每页 ${entriesPerPage} 项（${bitsPerLevel}位），⌈${vpnBits}/${bitsPerLevel}⌉=${levels} 级，查 ${levels} 次页表 + 1 次取数据 = ${levels + 1} 次访存！`,
            [
              { label: `${levels} 级页表，无快表需 ${levels} 次访存`, feedback: `别忘了查完最后一级页表拿到物理地址后，还要再访问 1 次主存读取目标数据哦！` },
              { label: `${levels + 1} 级页表，无快表需 ${levels + 2} 次访存`, feedback: `再核对一下单页能装多少项：${pageSize}B / ${pteBytes}B = 2^${bitsPerLevel}，虚页号共 ${vpnBits} 位！` },
            ],
          ),
        },
        sceneState: {
          headline: `步骤 3 · 单级页表 vs ${levels} 级页表稀疏空间占用对比`,
          formula: `单级 ${singleLevelFrames} 框 (${singleLevelMB.toFixed(1)}MB) → 多级 ${multiFrames} 框 (${multiFrames * pageSizeKB}KB)，节省 ${savedPct}%`,
          cells: [
            { label: "单级页表常驻", value: `${singleLevelFrames} 框`, sub: `${singleLevelMB.toFixed(1)} MB 连续`, tone: "alert" },
            { label: "多级目录页框", value: `${levels >= 3 ? 2 : 1} 框`, sub: "上层索引常驻", tone: "active" },
            { label: "活跃叶页表框", value: `${activeDirs} 框`, sub: "按需离散分配", tone: "accent" },
            { label: "多级合计占用", value: `${multiFrames} 框`, sub: `节省 ${savedPct}%`, tone: "ok" },
          ],
          metrics: [
            { k: "多级总占用", v: `${multiFrames * pageSizeKB} KB` },
            { k: "离散存放", v: "支持 (无需连续)" },
            { k: "空间节省率", v: `${savedPct}%` },
            { k: "无快表代价", v: `${levels + 1} 次访存` },
          ],
          invariant: `多级页表总页框 ${multiFrames} ≪ 单级页表 ${singleLevelFrames} · 空间压缩显著`,
        },
      },
    ];
  },
});

const LAB_23_SEGMENT_SEGPAGE = makeLab({
  id: "os-lab-23",
  title: "分段与段页式越界保护及无快表 3 次访存推演",
  subject: "OS",
  family: "cache-vm",
  difficulty: "408 内存管理核心 · 第 3 章",
  examLinkLabel: "分段二维地址 · 段号/段长双重越界检查与段页式 3 次访存",
  knowledgeId: "os.mem.segment_segpage",
  prerequisites: ["基本分页机制", "程序逻辑模块划分"],
  learningGoal:
    "调节目标段号、段内偏移与是否配备快表，亲手验证纯分段的两道越界防线，并追踪段页式管理中「段表 → 页表 → 数据」3 次主存访问的完整链路。",
  zeroIntro: {
    terms: ["二维逻辑地址（段号 S, 段内偏移 W）", "段表项（段长 C + 基址 B）", "段页式无快表 3 次访存"],
    prereq: "写论文时按「摘要、正文、附录」分章（分段），每章长度不一样，不能跨章乱翻；打印时再把每章切成统一大小的 A4 纸（分页）！",
    whyUse: "408 极爱把分页和分段放在一起考对比：一维 vs 二维、内部碎片 vs 外部碎片、信息共享保护、以及段页式无快表访存次数（3次）！",
  },
  summaryKid:
    "分段按代码、数据、堆栈各自的长度划房间，出门前先查两道门禁：房间号有没有超、步数有没有撞墙！段页式则是先查大章节目录，再查 A4 纸目录，最后才拿到内容！",
  summaryFormal:
    "模拟纯分段硬件越界检查（S≥段表长、W≥段长）与物理地址求和，并推演段页式存储管理在无快表（3 次访存）与快表命中（1 次访存）下的执行流。",
  controls: [
    {
      id: "segNo",
      label: "访问段号 S",
      kind: "select",
      options: [
        { value: 0, label: "0 号代码段 (段长 4096B)" },
        { value: 1, label: "1 号数据段 (段长 8192B)" },
        { value: 2, label: "2 号堆段 (段长 6144B)" },
        { value: 3, label: "3 号栈段 (段长 4096B)" },
        { value: 4, label: "4 号非法段 (超段表长)" },
      ],
      defaultValue: 1,
    },
    { id: "segOffset", label: "段内偏移 W", kind: "range", min: 0, max: 10000, step: 500, unit: "B", defaultValue: 4500 },
    {
      id: "hasTlb",
      label: "段页式快表 TLB 状态",
      kind: "select",
      options: [
        { value: "no", label: "无快表 / 未命中（3 次访存）" },
        { value: "yes", label: "快表命中（1 次访存）" },
      ],
      defaultValue: "no",
    },
  ],
  buildSteps(inputs): LessonStep[] {
    const segNo = Number(inputs.segNo ?? 1);
    const segOffset = Number(inputs.segOffset ?? 4500);
    const hasTlb = String(inputs.hasTlb ?? "no") === "yes";

    const segTable = [
      { name: "代码段", limit: 4096, base: 0x1000, ptPages: 1, ptBase: 100 },
      { name: "数据段", limit: 8192, base: 0x4000, ptPages: 2, ptBase: 200 },
      { name: "堆段", limit: 6144, base: 0x8000, ptPages: 2, ptBase: 300 },
      { name: "栈段", limit: 4096, base: 0xc000, ptPages: 1, ptBase: 400 },
    ];
    const segTableLen = segTable.length;
    const segNoBad = segNo >= segTableLen;
    const segEntry = segNoBad ? null : segTable[segNo];
    const offsetBad = segEntry ? segOffset >= segEntry.limit : false;
    const valid = !segNoBad && !offsetBad;
    const pureSegPA = valid && segEntry ? segEntry.base + segOffset : -1;

    const pageSize = 4096;
    const segPageNo = Math.floor(segOffset / pageSize);
    const pageOff = segOffset % pageSize;
    const memAccessCount = !valid ? 0 : hasTlb ? 1 : 3;

    return [
      {
        id: "os23-s0",
        index: 0,
        operatorCall: `seg.translate(S=${segNo}, W=${segOffset})`,
        focusLabel: segNoBad
          ? `段号越界中断：S=${segNo} ≥ 段表长度 ${segTableLen}`
          : offsetBad
            ? `段内偏移越界中断：W=${segOffset} ≥ 段长 ${segEntry!.limit}B`
            : `两道越界检查均通过 → 纯分段物理地址 = 基址 ${toHex(segEntry!.base)} + ${segOffset} = ${toHex(pureSegPA)}`,
        focusIds: ["seg-check"],
        kidAction: segNoBad
          ? `一共只有 0~3 号 4 个房间，你却要进 ${segNo} 号房，门禁直接拦截！`
          : offsetBad
            ? `${segEntry!.name} 只有 ${segEntry!.limit} 米长，你走了 ${segOffset} 米直接撞穿墙壁，触发越界警报！`
            : `先确认 ${segNo} 号${segEntry!.name}存在，再确认 ${segOffset} < ${segEntry!.limit} 没撞墙，最后用加法算出物理地址 ${toHex(pureSegPA)}！`,
        kidWhy: `分页只需要检查「页号越界」，因为页内偏移位宽固定绝不会越界；而分段每段长度各不相同，必须做两道越界检查！`,
        formalAction: `纯分段变换：① 比较 S(${segNo}) 与段表长 M(${segTableLen}) → ${segNoBad ? "越界中断" : "通过"}；② 比较 W(${segOffset}) 与段长 C(${segEntry?.limit ?? "-"}) → ${offsetBad ? "越界中断" : valid ? `通过，PA = 基址 ${toHex(segEntry!.base)} + W = ${toHex(pureSegPA)}` : "未执行"}。`,
        formalWhy: `408 高频考点：分段是二维地址空间（用户显式可见段名与偏移），易实现按逻辑模块的代码共享与读写权限保护，但存在外部碎片。`,
        analogyBoundary: {
          whereItBreaks: "分页的物理地址是「块号与偏移直接拼接」，而分段的物理地址必须是「段基址与偏移做加法」，因为段基址不必是 2 的幂对齐！",
          examTruth: "分页：一维、硬件拼接、仅查页号越界、有内部碎片；分段：二维、加法求和、查双越界、有外部碎片！",
        },
        sceneState: {
          headline: `步骤 1 · 纯分段双越界防线（段表长 M=${segTableLen}）`,
          formula: valid
            ? `S=${segNo}<${segTableLen} 且 W=${segOffset}<${segEntry!.limit} → PA = ${toHex(segEntry!.base)} + ${segOffset} = ${toHex(pureSegPA)}`
            : segNoBad
              ? `越界中断①：S(${segNo}) ≥ M(${segTableLen})`
              : `越界中断②：W(${segOffset}) ≥ 段长(${segEntry!.limit})`,
          flow: [
            { id: "c1", label: "① 段号越界检查", sub: `S=${segNo} vs M=${segTableLen}`, tone: segNoBad ? "alert" : "ok" },
            { id: "c2", label: "② 段长越界检查", sub: segEntry ? `W=${segOffset} vs C=${segEntry.limit}` : "已中止", tone: offsetBad ? "alert" : segNoBad ? "normal" : "ok" },
            { id: "c3", label: "③ 基址 + 偏移", sub: valid ? `${toHex(segEntry!.base)} + ${segOffset}` : "已拦截", tone: valid ? "active" : "alert" },
            { id: "c4", label: "物理地址 PA", sub: valid ? toHex(pureSegPA) : "Trap 异常", tone: valid ? "ok" : "alert" },
          ],
          metrics: [
            { k: "地址维数", v: "二维 (S, W)" },
            { k: "目标段", v: segEntry ? `${segNo}号 ${segEntry.name}` : "非法段" },
            { k: "物理合成方式", v: "加法 (基址+偏移)" },
            { k: "保护结果", v: valid ? "合法放行" : "越界中断!" },
          ],
          invariant: `分段双门禁：仅当 0 ≤ S < M 且 0 ≤ W < C 时允许访存`,
        },
      },
      {
        id: "os23-s1",
        index: 1,
        operatorCall: `segpage.split(S=${segNo}, W=${segOffset}, pageSize=4KB)`,
        focusLabel: `段页式地址结构：(段号 S=${segNo}, 段内页号 P=${segPageNo}, 页内偏移 d=${pageOff})`,
        focusIds: ["sp-split"],
        kidAction: `段页式把每个段再切成 4KB 的标准小页！你的偏移 ${segOffset}B 换算一下就是：该段里的第 ${segPageNo} 号页、页内第 ${pageOff} 字节！`,
        kidWhy: `这样既保留了“按逻辑分代码/数据段”方便共享保护的优点，又用分页彻底消灭了外部碎片！`,
        formalAction: `段页式下逻辑地址仍为二维（用户只知 S 与 W），硬件自动把 W(${segOffset}) 拆为段内页号 P = ⌊${segOffset}/4096⌋ = ${segPageNo} 与页内偏移 d = ${pageOff}。注意：每个进程有 1 张段表，但每个段各有 1 张页表！`,
        formalWhy: `408 必考细节：段页式系统中，一个进程可以有多张页表（每段一张），但只有一张段表；段表项里存的是「页表长度 + 页表始址」而非段基址！`,
        analogyBoundary: null,
        sceneState: {
          headline: `步骤 2 · 段页式地址三段拆解（4KB 页面）`,
          formula: `(S=${segNo}, W=${segOffset}) → 硬件拆为 (S=${segNo}, P=${segPageNo}, d=${pageOff})`,
          cells: [
            { label: "段号 S", value: `${segNo}`, sub: segEntry ? segEntry.name : "越界", tone: segNoBad ? "alert" : "active" },
            { label: "段内页号 P", value: `${segPageNo}`, sub: segEntry ? `页表长 ${segEntry.ptPages}` : "-", tone: offsetBad ? "alert" : "accent" },
            { label: "页内偏移 d", value: `${pageOff} B`, sub: toHex(pageOff, 4), tone: "normal" },
            { label: "页表始址", value: segEntry ? `框 ${segEntry.ptBase}` : "N/A", sub: "存于段表项中", tone: valid ? "ok" : "alert" },
          ],
          metrics: [
            { k: "进程段表数", v: "1 张 / 进程" },
            { k: "进程页表数", v: `${segTableLen} 张 (每段1张)` },
            { k: "用户可见维数", v: "仍为二维 (S,W)" },
            { k: "碎片特征", v: "仅页内碎片" },
          ],
          invariant: `段页式兼得：逻辑共享保护（段） + 消除外部碎片（页）`,
        },
      },
      {
        id: "os23-s2",
        index: 2,
        operatorCall: `segpage.accessMemory(valid=${valid}, tlbHit=${hasTlb})`,
        focusLabel: valid ? `段页式${hasTlb ? "快表命中仅需 1 次访存" : "无快表需 3 次访存（段表→页表→数据）"}` : `越界访问在查段表阶段即被阻断`,
        focusIds: ["sp-mem"],
        kidAction: !valid
          ? `由于前面已经越界，直接中止，不会去碰真正的数据内存！`
          : hasTlb
            ? `太棒了！快表直接记住了「${segNo}号段第${segPageNo}页」的物理块号，只跑 1 趟主存就拿到数据！`
            : `没有快表就得跑 3 趟主存：第 1 趟查段表找页表在哪，第 2 趟查页表找数据块在哪，第 3 趟才真正取出数据！`,
        kidWhy: `正因为段页式无快表要跑 3 趟主存太慢了，现代系统几乎都会配备 TLB 快表来直接缓存 (S, P) → 物理块号！`,
        formalAction: !valid
          ? `地址越界触发中断，主存数据访问次数为 0。`
          : hasTlb
            ? `TLB 以 (S=${segNo}, P=${segPageNo}) 为键直接命中物理块号，仅需 1 次主存访问读取目标数据。`
            : `无快表顺序执行：第 1 次访存读段表项（得页表始址）→ 第 2 次访存读页表项（得物理块号）→ 第 3 次访存按物理地址存取数据，共 3 次主存访问！`,
        formalWhy: `408 经典必背数字：基本分页无快表 2 次访存、基本分段无快表 2 次访存、段页式无快表 3 次访存！`,
        analogyBoundary: null,
        prompt: {
          question: `在段页式存储管理中（合法地址、${hasTlb ? "快表命中" : "无快表"}），CPU 获取一条指令中的数据共需访问主存几次？`,
          ungraded: true,
          choices: uniqueChoices(
            "os23-mem",
            `${hasTlb ? "1" : "3"} 次主存访问`,
            hasTlb
              ? `完全正确！快表命中直接给出物理块号，只需 1 次访存读写目标数据！`
              : `精准无误！第 1 次查段表 + 第 2 次查页表 + 第 3 次存取数据 = 3 次访存！`,
            [
              { label: "2 次主存访问", feedback: `2 次是基本分页或纯分段（无快表）的次数；段页式多了一层表，再想想！` },
              { label: "4 次主存访问", feedback: `段表 1 次、页表 1 次、数据 1 次，不会到 4 次哦（除非页表本身再套二级）！` },
            ],
          ),
        },
        sceneState: {
          headline: `步骤 3 · 段页式访存次数推演（${hasTlb ? "TLB 命中" : "无快表"}）`,
          formula: valid
            ? hasTlb
              ? `TLB(S=${segNo},P=${segPageNo}) 命中 → 1 次访存直取数据`
              : `① 查段表 + ② 查页表 + ③ 存取数据 = 3 次主存访问`
            : `越界异常已拦截 · 数据访存 = 0 次`,
          flow: hasTlb
            ? [
                { id: "t1", label: "查 TLB 快表", sub: `命中 (S=${segNo},P=${segPageNo})`, tone: "ok" },
                { id: "t2", label: "第 1 次访存", sub: "直取目标数据", tone: "active" },
              ]
            : [
                { id: "m1", label: "第 1 次访存", sub: "查主存段表", tone: "active" },
                { id: "m2", label: "第 2 次访存", sub: "查主存页表", tone: "accent" },
                { id: "m3", label: "第 3 次访存", sub: "读写目标数据", tone: "ok" },
              ],
          metrics: [
            { k: "本次访存次数", v: `${memAccessCount} 次` },
            { k: "基本分页(无TLB)", v: "2 次" },
            { k: "段页式(无TLB)", v: "3 次" },
            { k: "TLB 命中", v: "1 次" },
          ],
          invariant: `段页式访存恒等式：无快表 3 次（段表+页表+数据），快表命中 1 次`,
        },
      },
    ];
  },
});

const LAB_24_OPT_FIFO_BELADY = makeLab({
  id: "os-lab-24",
  title: "页面置换 OPT 与 FIFO 对比及 Belady 异常实景复现",
  subject: "OS",
  family: "cache-vm",
  difficulty: "408 虚拟内存必考 · 第 3 章",
  examLinkLabel: "页面置换 · OPT 理论下界 vs FIFO 队列与 Belady 异常（3块→4块反增）",
  knowledgeId: "os.vm.opt_fifo_belady",
  prerequisites: ["请求分页与缺页中断", "队列 FIFO"],
  learningGoal:
    "在 3 个物理块与 4 个物理块之间一键切换，亲眼见证经典序列 1,2,3,4,1,2,5,1,2,3,4,5 在 FIFO 下物理块变多、缺页反而从 9 次暴涨到 10 次的 Belady 异常，并对照 OPT 理解为何 OPT 永不出现该异常。",
  zeroIntro: {
    terms: ["缺页次数 vs 页面置换次数", "最佳置换 OPT（向后看最远）", "Belady 异常（物理块增加、缺页反增）"],
    prereq: "书桌上只能放 3 本或 4 本参考书，桌满时把哪本收进书包？直觉上桌子越大越少起身找书，但死板按“先放先收（FIFO）”偏偏可能更折腾！",
    whyUse: "408 几乎隔年就考页面置换缺页数/置换数计算，以及“哪些算法会出现 Belady 异常（只有 FIFO 会，OPT 和 LRU 绝不会）”！",
  },
  summaryKid:
    "OPT 是拥有「预知未来」超能力的学霸，永远收走最晚才用到的书；FIFO 只按先来后到收书，给它换张更大的桌子（3 格变 4 格）反而可能多跑一趟找书！",
  summaryFormal:
    "精确执行 FIFO 与 OPT 页面置换全过程仿真，对比缺页率与置换次数，并在 3/4 物理块间量化复现 Belady 异常现象。",
  controls: [
    {
      id: "frames",
      label: "分配物理页框数",
      kind: "select",
      options: [
        { value: 3, label: "3 个物理块" },
        { value: 4, label: "4 个物理块" },
      ],
      defaultValue: 3,
    },
    {
      id: "seqPreset",
      label: "页面访问序列",
      kind: "select",
      options: [
        { value: "belady", label: "经典 Belady 序列 (1,2,3,4,1,2,5,1,2,3,4,5)" },
        { value: "locality", label: "局部性测试序列 (7,0,1,2,0,3,0,4,2,3,0,3)" },
      ],
      defaultValue: "belady",
    },
  ],
  buildSteps(inputs): LessonStep[] {
    const frames = Number(inputs.frames ?? 3);
    const seqPreset = String(inputs.seqPreset ?? "belady");
    const seq =
      seqPreset === "belady"
        ? [1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5]
        : [7, 0, 1, 2, 0, 3, 0, 4, 2, 3, 0, 3];

    const runFifo = (cap: number) => {
      const mem: number[] = [];
      let faults = 0;
      let replaces = 0;
      const trace: Array<{ p: number; hit: boolean; victim: number | null }> = [];
      for (const p of seq) {
        if (mem.includes(p)) {
          trace.push({ p, hit: true, victim: null });
        } else {
          faults++;
          let victim: number | null = null;
          if (mem.length >= cap) {
            victim = mem.shift()!;
            replaces++;
          }
          mem.push(p);
          trace.push({ p, hit: false, victim });
        }
      }
      return { faults, replaces, finalMem: mem, trace };
    };

    const runOpt = (cap: number) => {
      const mem: number[] = [];
      let faults = 0;
      let replaces = 0;
      const trace: Array<{ p: number; hit: boolean; victim: number | null }> = [];
      for (let i = 0; i < seq.length; i++) {
        const p = seq[i];
        if (mem.includes(p)) {
          trace.push({ p, hit: true, victim: null });
        } else {
          faults++;
          let victim: number | null = null;
          if (mem.length >= cap) {
            let farIdx = 0;
            let farDist = -1;
            for (let m = 0; m < mem.length; m++) {
              const nextUse = seq.indexOf(mem[m], i + 1);
              const dist = nextUse === -1 ? Infinity : nextUse;
              if (dist > farDist) {
                farDist = dist;
                farIdx = m;
              }
            }
            victim = mem[farIdx];
            mem[farIdx] = p;
            replaces++;
          } else {
            mem.push(p);
          }
          trace.push({ p, hit: false, victim });
        }
      }
      return { faults, replaces, finalMem: mem, trace };
    };

    const fifoCur = runFifo(frames);
    const optCur = runOpt(frames);
    const fifo3 = runFifo(3);
    const fifo4 = runFifo(4);
    const opt3 = runOpt(3);
    const opt4 = runOpt(4);
    const hasBelady = fifo4.faults > fifo3.faults;

    return [
      {
        id: "os24-s0",
        index: 0,
        operatorCall: `vm.fifo(frames=${frames}, seqLen=${seq.length})`,
        focusLabel: `FIFO（${frames} 块）：共缺页 ${fifoCur.faults} 次，置换 ${fifoCur.replaces} 次，缺页率 ${((fifoCur.faults / seq.length) * 100).toFixed(1)}%`,
        focusIds: ["fifo-run"],
        kidAction: `用 FIFO（先来先走）跑完 ${seq.length} 次访问，一共缺页 ${fifoCur.faults} 次！其中前 ${frames} 次是因为空桌子刚摆书（不算置换），真正把老书赶走一共 ${fifoCur.replaces} 次！`,
        kidWhy: `408 超级易错坑：「缺页次数」包含初始装入空物理块的次数，而「页面置换次数」只在物理块已满需要淘汰旧页时才计数！`,
        formalAction: `${frames} 个物理块下 FIFO 仿真结果：缺页 ${fifoCur.faults} 次、置换 ${fifoCur.replaces} 次（缺页率 ${((fifoCur.faults / seq.length) * 100).toFixed(1)}%），终态驻留页 [${fifoCur.finalMem.join(", ")}]。`,
        formalWhy: `FIFO 实现最简单（仅需维护进入顺序队列），但完全忽略页面访问频率与局部性，常把高频使用的老页面误淘汰。`,
        analogyBoundary: {
          whereItBreaks: "实际题目若说“初始已装入若干页”，则缺页次数与置换次数要从初始状态之后开始算。",
          examTruth: "初始物理块全空且总访问不同页数 ≥ 物理块数时：置换次数 = 缺页次数 - 物理块数！",
        },
        sceneState: {
          headline: `步骤 1 · FIFO 页面置换全过程（${frames} 个物理块）`,
          formula: `缺页 = ${fifoCur.faults} 次 | 置换 = ${fifoCur.replaces} 次 | 终态 = [${fifoCur.finalMem.join(", ")}]`,
          cells: fifoCur.trace.slice(0, 6).map((t, idx) => ({
            label: `#${idx + 1} 访${t.p}`,
            value: t.hit ? "命中" : "缺页",
            sub: t.victim !== null ? `淘 ${t.victim}` : t.hit ? "无换出" : "空块装入",
            tone: t.hit ? "ok" : t.victim !== null ? "alert" : "accent",
          })),
          row2: fifoCur.trace.slice(6, 12).map((t, idx) => ({
            label: `#${idx + 7} 访${t.p}`,
            value: t.hit ? "命中" : "缺页",
            sub: t.victim !== null ? `淘 ${t.victim}` : t.hit ? "无换出" : "空块装入",
            tone: t.hit ? "ok" : t.victim !== null ? "alert" : "accent",
          })),
          metrics: [
            { k: "FIFO 缺页数", v: `${fifoCur.faults} 次` },
            { k: "FIFO 置换数", v: `${fifoCur.replaces} 次` },
            { k: "缺页率", v: `${((fifoCur.faults / seq.length) * 100).toFixed(1)}%` },
            { k: "终态页框", v: `[${fifoCur.finalMem.join(",")}]` },
          ],
          invariant: `FIFO 恒等式：缺页(${fifoCur.faults}) - 初始装入(${frames}) = 置换(${fifoCur.replaces})`,
        },
      },
      {
        id: "os24-s1",
        index: 1,
        operatorCall: `vm.opt(frames=${frames}, seqLen=${seq.length})`,
        focusLabel: `OPT 理论最优（${frames} 块）：仅缺页 ${optCur.faults} 次（比 FIFO 少 ${fifoCur.faults - optCur.faults} 次）`,
        focusIds: ["opt-run"],
        kidAction: `换成能看透未来的 OPT 学霸：每次桌满时，向后扫一眼未来清单，把“最晚才用（或再也不用了）”的那页请出去，只缺页 ${optCur.faults} 次！`,
        kidWhy: `因为现实里的操作系统无法预知未来，OPT 不能直接拿来跑，但它是衡量所有真实置换算法的理论黄金标尺！`,
        formalAction: `同等 ${frames} 块下 OPT 缺页仅 ${optCur.faults} 次（置换 ${optCur.replaces} 次），相比 FIFO 减少 ${fifoCur.faults - optCur.faults} 次缺页中断，达到该序列的理论最小缺页下界。`,
        formalWhy: `OPT 满足堆栈包含性（m 块驻留集始终是 m+1 块驻留集的子集），因此增加物理块绝不会导致缺页数上升。`,
        analogyBoundary: null,
        sceneState: {
          headline: `步骤 2 · OPT 最佳置换算法追踪（${frames} 个物理块）`,
          formula: `OPT 缺页 = ${optCur.faults} 次（置换 ${optCur.replaces} 次） vs FIFO 缺页 = ${fifoCur.faults} 次`,
          cells: optCur.trace.slice(0, 6).map((t, idx) => ({
            label: `#${idx + 1} 访${t.p}`,
            value: t.hit ? "命中" : "缺页",
            sub: t.victim !== null ? `淘 ${t.victim}` : t.hit ? "命中" : "装入",
            tone: t.hit ? "ok" : t.victim !== null ? "active" : "accent",
          })),
          row2: optCur.trace.slice(6, 12).map((t, idx) => ({
            label: `#${idx + 7} 访${t.p}`,
            value: t.hit ? "命中" : "缺页",
            sub: t.victim !== null ? `淘 ${t.victim}` : t.hit ? "命中" : "装入",
            tone: t.hit ? "ok" : t.victim !== null ? "active" : "accent",
          })),
          metrics: [
            { k: "OPT 缺页数", v: `${optCur.faults} 次` },
            { k: "FIFO 缺页数", v: `${fifoCur.faults} 次` },
            { k: "OPT 节省缺页", v: `${fifoCur.faults - optCur.faults} 次` },
            { k: "现实可实现?", v: "否 (需预知未来)" },
          ],
          invariant: `OPT 下界定理：任意在线算法的缺页次数 ≥ OPT(${optCur.faults})`,
        },
      },
      {
        id: "os24-s2",
        index: 2,
        operatorCall: `vm.checkBelady(seq="${seqPreset}")`,
        focusLabel: hasBelady
          ? `Belady 异常实景触发！FIFO 从 3 块(${fifo3.faults}次)增至 4 块反涨到 ${fifo4.faults} 次！`
          : `本序列下 FIFO 3 块(${fifo3.faults}次) → 4 块(${fifo4.faults}次)，切换经典 Belady 序列可触发异常`,
        focusIds: ["belady-cmp"],
        kidAction: hasBelady
          ? `不可思议的事发生了！同样这份访问单，给 FIFO 3 个格子缺页 ${fifo3.faults} 次，好心给它加到 4 个格子，它居然缺页 ${fifo4.faults} 次，越加格子越糟糕！而 OPT 从 ${opt3.faults} 次稳稳降到 ${opt4.faults} 次！`
          : `当前局部性序列下 4 块比 3 块缺页更少；切到经典序列 1,2,3,4,1,2,5,1,2,3,4,5 就能亲眼目睹 FIFO 3 块 9 次 → 4 块 10 次的 Belady 奇观！`,
        kidWhy: `FIFO 之所以发疯，是因为 4 块里留下的页面集合并不包含 3 块里的页面，打乱了淘汰节奏！`,
        formalAction: `3 块 vs 4 块对比：FIFO 缺页由 ${fifo3.faults} → ${fifo4.faults}（${hasBelady ? "发生 Belady 异常！" : "单调不增"}）；OPT 缺页由 ${opt3.faults} → ${opt4.faults}（严格单调不增）。`,
        formalWhy: `408 必考结论：FIFO 会出现 Belady 异常；OPT、LRU 属于堆栈类算法（满足包含性），绝不会出现 Belady 异常！`,
        analogyBoundary: null,
        prompt: {
          question: `对当前序列 [${seq.join(",")}]，采用 FIFO 在 3 块与 4 块下的缺页次数分别是多少？是否出现 Belady 异常？`,
          ungraded: true,
          choices: uniqueChoices(
            "os24-belady",
            `3 块 ${fifo3.faults} 次，4 块 ${fifo4.faults} 次（${hasBelady ? "出现 Belady 异常" : "未出现 Belady 异常"}）`,
            `完全精准！${hasBelady ? "经典 Belady 序列下 FIFO 物理块从 3 增至 4，缺页反从 9 增至 10！" : "该序列下 FIFO 缺页随物理块增加而减少，但 FIFO 仍属于可能发生 Belady 异常的算法！"}`,
            [
              { label: `3 块 ${opt3.faults} 次，4 块 ${opt4.faults} 次（无异常）`, feedback: `那是 OPT 的缺页次数，题目问的是 FIFO 哦！` },
              { label: `3 块 ${fifo3.faults} 次，4 块 ${Math.max(1, fifo3.faults - 2)} 次（无异常）`, feedback: `不要凭直觉猜“块多一定缺页少”，对照上面模拟的真实数据再选！` },
            ],
          ),
        },
        sceneState: {
          headline: `步骤 3 · 3 块 vs 4 块 Belady 异常对照实验`,
          formula: `FIFO: ${fifo3.faults} → ${fifo4.faults} (${hasBelady ? "Belady 异常!" : "正常"}) | OPT: ${opt3.faults} → ${opt4.faults}`,
          cells: [
            { label: "FIFO (3 块)", value: `${fifo3.faults} 次`, sub: `置换 ${fifo3.replaces}`, tone: "active" },
            { label: "FIFO (4 块)", value: `${fifo4.faults} 次`, sub: hasBelady ? "块多反增!" : "正常下降", tone: hasBelady ? "alert" : "ok" },
            { label: "OPT (3 块)", value: `${opt3.faults} 次`, sub: `置换 ${opt3.replaces}`, tone: "accent" },
            { label: "OPT (4 块)", value: `${opt4.faults} 次`, sub: "单调不增", tone: "ok" },
          ],
          metrics: [
            { k: "Belady 异常", v: hasBelady ? "已复现 (+1缺页)" : "本序列未触发" },
            { k: "易发算法", v: "FIFO" },
            { k: "免疫算法", v: "OPT / LRU (栈类)" },
            { k: "根本原因", v: "不满足包含性" },
          ],
          invariant: `OPT 单调性恒成立：OPT(4块)=${opt4.faults} ≤ OPT(3块)=${opt3.faults}`,
        },
      },
    ];
  },
});

const LAB_25_LRU_CLOCK = makeLab({
  id: "os-lab-25",
  title: "页面置换 LRU 堆栈包含性与简单 Clock 二次机会扫描",
  subject: "OS",
  family: "cache-vm",
  difficulty: "408 虚拟内存高频 · 第 3 章",
  examLinkLabel: "LRU 堆栈 vs 简单 Clock（NRU）环形访问位扫描与指针移动",
  knowledgeId: "os.vm.lru_clock",
  prerequisites: ["页面置换基础", "时间局部性"],
  learningGoal:
    "调节物理块数与访问序列，同步对比 LRU 最近最久未使用堆栈与简单 Clock（二次机会）环形指针的缺页次数、访问位 A 清零扫描动作，理解为何 Clock 是现实操作系统最常用的 LRU 近似。",
  zeroIntro: {
    terms: ["LRU 最近最久未使用（向过去看）", "堆栈类算法包含性", "简单 Clock / 二次机会算法（访问位 A）"],
    prereq: "LRU 像每次用完书就把书放回书堆最上面，淘汰时抽最底下那本；Clock 则把书摆成一圈，用过贴张星贴纸，指针扫到有星就撕掉给它第二次机会，没星立刻淘汰！",
    whyUse: "LRU 和简单 Clock 是 408 选择与大题的常青树，尤其是 Clock 指针在命中后动不动、清零后指针停在哪，考场上极易糊涂！",
  },
  summaryKid:
    "LRU 每次都把刚用过的页面搬到榜首，最底下的老古董先出局；Clock 懒得每次搬家，只在页面上打个勾（A=1），指针转圈时遇到打勾的先擦掉饶它一命，遇到没勾的直接请走！",
  summaryFormal:
    "精确仿真 LRU 堆栈法与简单 Clock 循环队列（访问位 A + 扫描指针）的缺页数、置换轨迹及栈包含性验证。",
  controls: [
    {
      id: "frames",
      label: "分配物理页框数",
      kind: "select",
      options: [
        { value: 3, label: "3 个物理块" },
        { value: 4, label: "4 个物理块" },
      ],
      defaultValue: 3,
    },
    {
      id: "seqPreset",
      label: "页面访问序列",
      kind: "select",
      options: [
        { value: "clock1", label: "序列 A (1,2,3,4,2,1,5,6,2,1,2,3)" },
        { value: "clock2", label: "序列 B (2,3,2,1,5,2,4,5,3,2,5,2)" },
      ],
      defaultValue: "clock1",
    },
  ],
  buildSteps(inputs): LessonStep[] {
    const frames = Number(inputs.frames ?? 3);
    const seqPreset = String(inputs.seqPreset ?? "clock1");
    const seq =
      seqPreset === "clock1"
        ? [1, 2, 3, 4, 2, 1, 5, 6, 2, 1, 2, 3]
        : [2, 3, 2, 1, 5, 2, 4, 5, 3, 2, 5, 2];

    const runLru = (cap: number) => {
      const stack: number[] = []; // index 0 = MRU, last = LRU
      let faults = 0;
      let replaces = 0;
      const trace: Array<{ p: number; hit: boolean; victim: number | null }> = [];
      for (const p of seq) {
        const idx = stack.indexOf(p);
        if (idx !== -1) {
          stack.splice(idx, 1);
          stack.unshift(p);
          trace.push({ p, hit: true, victim: null });
        } else {
          faults++;
          let victim: number | null = null;
          if (stack.length >= cap) {
            victim = stack.pop()!;
            replaces++;
          }
          stack.unshift(p);
          trace.push({ p, hit: false, victim });
        }
      }
      return { faults, replaces, stack, trace };
    };

    const runClock = (cap: number) => {
      const slots: Array<{ p: number; a: number }> = [];
      let ptr = 0;
      let faults = 0;
      let replaces = 0;
      let clearCount = 0;
      const trace: Array<{ p: number; hit: boolean; victim: number | null; clears: number }> = [];
      for (const p of seq) {
        const found = slots.find((s) => s.p === p);
        if (found) {
          found.a = 1;
          trace.push({ p, hit: true, victim: null, clears: 0 });
        } else {
          faults++;
          if (slots.length < cap) {
            slots.push({ p, a: 1 });
            trace.push({ p, hit: false, victim: null, clears: 0 });
          } else {
            let clears = 0;
            while (slots[ptr].a === 1) {
              slots[ptr].a = 0;
              ptr = (ptr + 1) % cap;
              clears++;
              clearCount++;
            }
            const victim = slots[ptr].p;
            slots[ptr] = { p, a: 1 };
            ptr = (ptr + 1) % cap;
            replaces++;
            trace.push({ p, hit: false, victim, clears });
          }
        }
      }
      return { faults, replaces, clearCount, slots, ptr, trace };
    };

    const lruCur = runLru(frames);
    const lru3 = runLru(3);
    const lru4 = runLru(4);
    const clkCur = runClock(frames);

    return [
      {
        id: "os25-s0",
        index: 0,
        operatorCall: `vm.lru(frames=${frames}, seqLen=${seq.length})`,
        focusLabel: `LRU（${frames} 块）：缺页 ${lruCur.faults} 次，置换 ${lruCur.replaces} 次，终态栈 [MRU:${lruCur.stack.join(" → ")}:LRU]`,
        focusIds: ["lru-stack"],
        kidAction: `LRU 把最近用过的页永远顶到最前面：跑完 ${seq.length} 步一共缺页 ${lruCur.faults} 次，最后留在内存里从最新到最旧是 [${lruCur.stack.join(" → ")}]！`,
        kidWhy: `LRU 相信“刚用过的很快还会再用”（时间局部性），但每访存一次都要维护堆栈或时间戳，纯硬件成本太高！`,
        formalAction: `LRU 仿真（${frames} 块）：缺页 ${lruCur.faults} 次、置换 ${lruCur.replaces} 次；验证栈包含性：3 块缺页 ${lru3.faults} 次 ≥ 4 块缺页 ${lru4.faults} 次，严格单调不增。`,
        formalWhy: `408 必考：LRU 性能最接近 OPT，且满足堆栈包含性（绝无 Belady 异常），硬件实现需专用移位寄存器或栈支持，开销大。`,
        analogyBoundary: {
          whereItBreaks: "实际 OS 极少用纯硬件精确 LRU，而是用 Clock（二次机会）或老化算法近似 LRU。",
          examTruth: "LRU 向「过去」看最久未用，OPT 向「未来」看最晚才用，两者均无 Belady 异常！",
        },
        sceneState: {
          headline: `步骤 1 · LRU 堆栈法追踪（${frames} 个物理块）`,
          formula: `LRU 缺页 = ${lruCur.faults} 次 | 置换 = ${lruCur.replaces} 次 | 终态栈 = [${lruCur.stack.join(" > ")}]`,
          cells: lruCur.trace.slice(0, 6).map((t, i) => ({
            label: `#${i + 1} 访${t.p}`,
            value: t.hit ? "命中↑" : "缺页",
            sub: t.victim !== null ? `淘 ${t.victim}` : t.hit ? "提至栈顶" : "装入",
            tone: t.hit ? "ok" : t.victim !== null ? "active" : "accent",
          })),
          row2: lruCur.trace.slice(6, 12).map((t, i) => ({
            label: `#${i + 7} 访${t.p}`,
            value: t.hit ? "命中↑" : "缺页",
            sub: t.victim !== null ? `淘 ${t.victim}` : t.hit ? "提至栈顶" : "装入",
            tone: t.hit ? "ok" : t.victim !== null ? "active" : "accent",
          })),
          metrics: [
            { k: "LRU 缺页", v: `${lruCur.faults} 次` },
            { k: "LRU 3块/4块", v: `${lru3.faults} / ${lru4.faults} 次` },
            { k: "Belady 异常", v: "绝不发生" },
            { k: "硬件开销", v: "高 (需寄存器/栈)" },
          ],
          invariant: `LRU 栈包含性验证：LRU(4块)=${lru4.faults} ≤ LRU(3块)=${lru3.faults}`,
        },
      },
      {
        id: "os25-s1",
        index: 1,
        operatorCall: `vm.simpleClock(frames=${frames}, seqLen=${seq.length})`,
        focusLabel: `简单 Clock（${frames} 块）：缺页 ${clkCur.faults} 次，累计执行 A=1→0 二次机会清零 ${clkCur.clearCount} 次`,
        focusIds: ["clock-ring"],
        kidAction: `简单 Clock 把 ${frames} 个物理块围成一个钟表盘！命中时只把该页访问位 A 置 1（指针不动）；缺页满盘时指针顺时针转，见到 A=1 就清成 0 放它一马，见到第一个 A=0 立刻换掉并把指针拨向下一格！`,
        kidWhy: `每页只需 1 个比特（访问位 A），硬件极其便宜，而且指针最多转两圈就一定能找到淘汰对象！`,
        formalAction: `简单 Clock 仿真（${frames} 块）：缺页 ${clkCur.faults} 次、置换 ${clkCur.replaces} 次，共触发 ${clkCur.clearCount} 次 A=1→0 清零免死操作，终态指针指向槽位 ${clkCur.ptr}。`,
        formalWhy: `408 必考细节：① 命中时仅置 A=1，替换指针不移动；② 新调入页面初始 A=1，且替换完成后指针必须前进 1 格指向下一帧！`,
        analogyBoundary: null,
        prompt: {
          question: `简单 Clock 算法在发生「页面命中」与「缺页替换完成」时，扫描指针分别如何变化？`,
          ungraded: true,
          choices: uniqueChoices(
            "os25-ptr",
            `命中时指针不动（仅置 A=1）；替换完成后指针前移 1 格`,
            `抓住了 Clock 最关键的考场细节！命中绝不移动指针，替换装入新页（A=1）后指针指向下一物理块！`,
            [
              { label: `命中时指针移到命中页下一格；替换后指针不动`, feedback: `反啦！命中只改该页的访问位 A=1，指针纹丝不动；替换完后指针才前移一格！` },
              { label: `命中与替换完成后指针都保持不动`, feedback: `如果替换后指针不动，下次缺页就会立刻把刚换进来的新页清零，违背环形公平扫描原则！` },
            ],
          ),
        },
        sceneState: {
          headline: `步骤 2 · 简单 Clock 环形盘终态与扫描统计（${frames} 块）`,
          formula: `Clock 缺页 = ${clkCur.faults} 次 | A清零免死 = ${clkCur.clearCount} 次 | 指针停在槽位 ${clkCur.ptr}`,
          cells: clkCur.slots.map((s, i) => ({
            label: `槽位 ${i}${i === clkCur.ptr ? " ◀指针" : ""}`,
            value: `页 ${s.p}`,
            sub: `访问位 A = ${s.a}`,
            tone: i === clkCur.ptr ? "alert" : s.a === 1 ? "ok" : "accent",
          })),
          metrics: [
            { k: "Clock 缺页", v: `${clkCur.faults} 次` },
            { k: "Clock 置换", v: `${clkCur.replaces} 次` },
            { k: "A=1→0 清零", v: `${clkCur.clearCount} 次` },
            { k: "最多扫描轮数", v: "2 轮 (1+1)" },
          ],
          invariant: `简单 Clock 终止性：至多扫描 1 圈全清零后第 2 圈首格必命中 A=0`,
        },
      },
      {
        id: "os25-s2",
        index: 2,
        operatorCall: `vm.compare(lru=${lruCur.faults}, clock=${clkCur.faults})`,
        focusLabel: `性能与成本权衡：LRU 缺页 ${lruCur.faults} 次 vs Clock 缺页 ${clkCur.faults} 次（仅 1 bit/页开销）`,
        focusIds: ["lru-vs-clock"],
        kidAction: `比一比成绩单：LRU 缺页 ${lruCur.faults} 次，Clock 缺页 ${clkCur.faults} 次，相差不大，但 Clock 省掉了昂贵的排序硬件，只靠 1 位小开关就干成了九成的活！`,
        kidWhy: `工程世界讲究性价比：Clock 用极小的硬件代价换来了接近 LRU 的命中表现！`,
        formalAction: `在 ${frames} 块下，LRU 缺页 ${lruCur.faults} 次，简单 Clock 缺页 ${clkCur.faults} 次。简单 Clock 退化为未考虑“修改位 M”的近似 LRU，下一实验将引入 (A,M) 改进型 Clock 减少脏页写回磁盘 I/O。`,
        formalWhy: `408 综合对比：简单 Clock 又名 NRU（最近未用算法），若所有页面都只读不写性能极佳，但在写密集场景下未优先保留脏页会增加回写磁盘开销。`,
        analogyBoundary: null,
        sceneState: {
          headline: `步骤 3 · LRU vs 简单 Clock 性价比全景对比`,
          formula: `缺页数：LRU(${lruCur.faults}) vs Clock(${clkCur.faults}) | 硬件位宽：栈/计数器 vs 1 bit`,
          flow: [
            { id: "c1", label: "精确 LRU", sub: `缺页 ${lruCur.faults} 次 / 栈类`, tone: "active" },
            { id: "c2", label: "简单 Clock", sub: `缺页 ${clkCur.faults} 次 / 仅 1 bit`, tone: "ok" },
            { id: "c3", label: "缺失维度", sub: "未区分脏页 M=1", tone: "accent" },
            { id: "c4", label: "演进方向", sub: "改进型 Clock (A,M)", tone: "normal" },
          ],
          metrics: [
            { k: "LRU 缺页率", v: `${((lruCur.faults / seq.length) * 100).toFixed(1)}%` },
            { k: "Clock 缺页率", v: `${((clkCur.faults / seq.length) * 100).toFixed(1)}%` },
            { k: "Clock 状态位", v: "1 bit (访问位 A)" },
            { k: "退化极限", v: "全 A=0 时等价 FIFO" },
          ],
          invariant: `简单 Clock 用 1 bit/页逼近 LRU，且最多 2 轮必然找到淘汰页`,
        },
      },
    ];
  },
});

const LAB_26_ENHANCED_CLOCK_WS = makeLab({
  id: "os-lab-26",
  title: "改进型 Clock (A,M) 四类优先级淘汰与工作集防抖动",
  subject: "OS",
  family: "cache-vm",
  difficulty: "408 虚拟内存压轴 · 第 3 章",
  examLinkLabel: "改进型 Clock (A,M) 4 轮扫描优先级 + 工作集窗口 Δ 与抖动（颠簸）防治",
  knowledgeId: "os.vm.enhanced_clock_ws",
  prerequisites: ["简单 Clock 算法", "脏页写回磁盘开销"],
  learningGoal:
    "调节页框修改位 M、工作集窗口 Δ 与实际分配物理块数，亲手走完改进型 Clock 最多 4 轮 (A,M) 扫描，并直观诊断物理块小于工作集时爆发的「抖动（Thrashing）」现象。",
  zeroIntro: {
    terms: ["访问位 A 与修改位 M", "四类淘汰优先级：(0,0)<(0,1)<(1,0)<(1,1)", "工作集 W(t,Δ) 与抖动（颠簸）"],
    prereq: "淘汰干净的书直接塞回书架就行，淘汰写满笔记的书还得先拍照备份（写回磁盘）太慢了！所以能扔干净书绝不扔写过字的书！",
    whyUse: "改进型 Clock 的 4 轮扫描规则（哪几轮改 A、哪几轮不改 A）以及抖动的成因与防治，是 408 虚拟内存模块含金量最高的压轴考点！",
  },
  summaryKid:
    "改进型 Clock 给书贴两张标签：读过没(A)和写过没(M)。第 1 轮找“没读没写(0,0)”直接扔；找不到第 2 轮找“没读但写过(0,1)”顺手擦掉路过的 A；还找不到就再来第 3、4 轮！",
  summaryFormal:
    "基于 (A,M) 双状态位严格仿真改进型 Clock 四轮扫描淘汰过程（含指针步数与脏页回写判定），并计算给定窗口 Δ 的工作集大小以检测系统抖动。",
  controls: [
    {
      id: "m1",
      label: "页框 F1 的修改位 M（F1 初始 A=0）",
      kind: "select",
      options: [
        { value: 0, label: "M=0（未修改，F1 为 (0,0)）" },
        { value: 1, label: "M=1（已修改，F1 为 (0,1)）" },
      ],
      defaultValue: 0,
    },
    { id: "wsWindow", label: "工作集窗口大小 Δ", kind: "range", min: 3, max: 6, step: 1, unit: "次", defaultValue: 4 },
    { id: "allocFrames", label: "进程实际分配物理块数", kind: "range", min: 2, max: 5, step: 1, unit: "块", defaultValue: 3 },
  ],
  buildSteps(inputs): LessonStep[] {
    const m1 = Number(inputs.m1 ?? 0);
    const wsWindow = Number(inputs.wsWindow ?? 4);
    const allocFrames = Number(inputs.allocFrames ?? 3);

    // 4 frames starting at ptr=0: F0(1,0), F1(0,m1), F2(1,1), F3(0,1)
    const initFrames = [
      { id: "F0", page: 10, a: 1, m: 0 },
      { id: "F1", page: 11, a: 0, m: m1 },
      { id: "F2", page: 12, a: 1, m: 1 },
      { id: "F3", page: 13, a: 0, m: 1 },
    ];
    const frames = initFrames.map((f) => ({ ...f }));
    let roundFound = 0;
    let victimIdx = -1;
    let stepsScanned = 0;

    // Round 1: look for (0,0), do NOT modify A
    for (let i = 0; i < 4; i++) {
      stepsScanned++;
      if (frames[i].a === 0 && frames[i].m === 0) {
        roundFound = 1;
        victimIdx = i;
        break;
      }
    }
    // Round 2: look for (0,1), set A=0 on visited
    if (victimIdx === -1) {
      for (let i = 0; i < 4; i++) {
        stepsScanned++;
        if (frames[i].a === 0 && frames[i].m === 1) {
          roundFound = 2;
          victimIdx = i;
          break;
        }
        frames[i].a = 0;
      }
    }
    // Round 3: look for (0,0)
    if (victimIdx === -1) {
      for (let i = 0; i < 4; i++) {
        stepsScanned++;
        if (frames[i].a === 0 && frames[i].m === 0) {
          roundFound = 3;
          victimIdx = i;
          break;
        }
      }
    }
    // Round 4: look for (0,1)
    if (victimIdx === -1) {
      for (let i = 0; i < 4; i++) {
        stepsScanned++;
        if (frames[i].a === 0 && frames[i].m === 1) {
          roundFound = 4;
          victimIdx = i;
          break;
        }
      }
    }

    const victim = initFrames[victimIdx];
    const needsWriteBack = victim.m === 1;

    // Working set over recent accesses: [2, 6, 1, 5, 7, 5, 1, 6] taking last wsWindow
    const wsTrace = [2, 6, 1, 5, 7, 5, 1, 6];
    const windowSlice = wsTrace.slice(wsTrace.length - wsWindow);
    const wsSet = Array.from(new Set(windowSlice));
    const wsSize = wsSet.length;
    const isThrashing = allocFrames < wsSize;

    return [
      {
        id: "os26-s0",
        index: 0,
        operatorCall: `clockAM.scan([F0(1,0), F1(0,${m1}), F2(1,1), F3(0,1)])`,
        focusLabel: `第 ${roundFound} 轮扫描命中 ${victim.id}（原状态 A=${victim.a},M=${victim.m}），共检查 ${stepsScanned} 格`,
        focusIds: ["clock-am"],
        kidAction:
          roundFound === 1
            ? `第 1 轮不擦标签，专找 (0,0)：跳过 F0(1,0)，一眼抓到干净又没读过的 F1(0,0) 直接淘汰！`
            : `第 1 轮转完一整圈没找到 (0,0)（全程不擦 A）；第 2 轮找 (0,1) 且顺手把路过的 F0(1,0) 擦成 (0,0)，紧接着在 F1(0,1) 命中淘汰！`,
        kidWhy: `第 1 轮绝不修改访问位 A，是为了先把最完美的“没用过且没改过”的 (0,0) 挑出来，免得错杀无辜！`,
        formalAction: `改进型 Clock 严格按 4 轮执行：① 找 (0,0) 不改 A；② 找 (0,1) 并将路过帧置 A=0；③ 找 (0,0)；④ 找 (0,1)。本例在第 ${roundFound} 轮选中 ${victim.id}(${victim.a},${victim.m})，共扫描 ${stepsScanned} 帧。`,
        formalWhy: `408 必考细节：第 1、3 轮均不修改任何标志位；只有第 2 轮扫描失败经过的页面才把访问位 A 置 0；修改位 M 绝不会被扫描清零！`,
        analogyBoundary: {
          whereItBreaks: "修改位 M 反映内存页是否与磁盘不一致，只有真正写回磁盘后硬件/OS 才能清 M=0，扫描指针绝不能乱清 M！",
          examTruth: "改进型 Clock 淘汰优先级：(0,0) > (0,1) > (1,0) > (1,1)，最多扫描 4 轮必然找到！",
        },
        prompt: {
          question: `当前页框状态为 F0(1,0)、F1(0,${m1})、F2(1,1)、F3(0,1)，指针从 F0 开始执行改进型 Clock，最终在第几轮淘汰哪个页框？`,
          ungraded: true,
          choices: uniqueChoices(
            "os26-am",
            `第 ${roundFound} 轮淘汰 ${victim.id}（${needsWriteBack ? "需写回磁盘" : "免写回磁盘"}）`,
            `完美掌握改进型 Clock！${roundFound === 1 ? "第 1 轮直接命中 (0,0) 的 F1，既不改 A 也免写回！" : "第 1 轮无 (0,0)，第 2 轮将 F0 置 A=0 后命中 (0,1) 的 F1！"}`,
            [
              { label: `第 1 轮淘汰 F0(1,0)`, feedback: `F0 的访问位 A=1，第 1 轮只找 (0,0) 不会淘汰 F0 哦！` },
              { label: `第 3 轮淘汰 F0（变为 0,0 后）`, feedback: `仔细检查第 ${roundFound} 轮：F1 的原始状态是 (0,${m1})，早就先被选中了！` },
            ],
          ),
        },
        sceneState: {
          headline: `步骤 1 · 改进型 Clock (A,M) 扫描（指针始于 F0）`,
          formula: `第 ${roundFound} 轮选中 ${victim.id}(A=${victim.a},M=${victim.m}) · 扫描 ${stepsScanned} 格 · ${needsWriteBack ? "脏页需写回 I/O" : "干净页免写回"}`,
          cells: initFrames.map((f, i) => ({
            label: `${f.id} (页${f.page})`,
            value: `(${f.a}, ${f.m})`,
            sub: i === victimIdx ? `第${roundFound}轮淘汰!` : frames[i].a !== f.a ? `A已清→(${frames[i].a},${f.m})` : "保留",
            tone: i === victimIdx ? "alert" : frames[i].a !== f.a ? "accent" : "normal",
          })),
          metrics: [
            { k: "命中轮次", v: `第 ${roundFound} 轮` },
            { k: "淘汰页框", v: `${victim.id} (${victim.a},${victim.m})` },
            { k: "需写回磁盘?", v: needsWriteBack ? "是 (M=1)" : "否 (M=0)" },
            { k: "扫描步数", v: `${stepsScanned} 帧` },
          ],
          invariant: `改进型 Clock 不变量：修改位 M 扫描全程只读不清零`,
        },
      },
      {
        id: "os26-s1",
        index: 1,
        operatorCall: `clockAM.costAnalysis(writeBack=${needsWriteBack})`,
        focusLabel: `四类优先级与脏页回写代价：优先淘汰 M=0 节省磁盘写 I/O`,
        focusIds: ["am-cost"],
        kidAction: needsWriteBack
          ? `因为这次挑中的 ${victim.id} 修改位 M=1（上面写过新笔记），扔掉前必须先花一次磁盘 I/O 把它存回硬盘，再把新页读进来！`
          : `太省事了！挑中的 ${victim.id} 修改位 M=0（一笔没改），直接覆盖成新页就行，省掉整整一次磁盘写操作！`,
        kidWhy: `磁盘读写比内存慢几十万倍，改进型 Clock 宁可多转一圈内存指针，也要尽量少碰一次磁盘写！`,
        formalAction: `四轮优先级严格对应四类页：1类(0,0)→第1轮；2类(0,1)→第2轮；3类(1,0)→第2轮清A后第3轮；4类(1,1)→第2轮清A后第4轮。每淘汰一页 M=0 即可省去 1 次换出写盘 I/O。`,
        formalWhy: `408 易错点：如果所有页都是 (1,1)，第 1 轮扫完无果，第 2 轮全部清 A=0 且无 (0,1)，第 3 轮无 (0,0)，直到第 4 轮首格才命中——故最多 4 轮！`,
        analogyBoundary: null,
        sceneState: {
          headline: `步骤 2 · 四类 (A,M) 淘汰优先级与磁盘 I/O 开销`,
          formula: `(0,0)[免写] > (0,1)[需写] > (1,0)[清A后免写] > (1,1)[清A后需写]`,
          cells: [
            { label: "1类 (0,0)", value: "第 1 轮", sub: "未用未改 · 免写盘", tone: "ok" },
            { label: "2类 (0,1)", value: "第 2 轮", sub: "未用已改 · 需写盘", tone: "active" },
            { label: "3类 (1,0)", value: "第 3 轮", sub: "清A变(0,0) · 免写盘", tone: "accent" },
            { label: "4类 (1,1)", value: "第 4 轮", sub: "清A变(0,1) · 需写盘", tone: "alert" },
          ],
          metrics: [
            { k: "最坏轮数", v: "4 轮 (全 1,1)" },
            { k: "清 A 时机", v: "仅第 2 轮" },
            { k: "本次写回", v: needsWriteBack ? "1 次写盘" : "0 次写盘" },
            { k: "核心收益", v: "减少脏页换出 I/O" },
          ],
          invariant: `4 轮必停定理：第 2 轮后所有 A 必为 0，第 3/4 轮必覆盖全部 (0,0)/(0,1)`,
        },
      },
      {
        id: "os26-s2",
        index: 2,
        operatorCall: `vm.workingSet(window=${wsWindow}, alloc=${allocFrames})`,
        focusLabel: `工作集 W=[${wsSet.join(",")}]（大小 ${wsSize}）vs 分配块 ${allocFrames} → ${isThrashing ? "爆发抖动（颠簸）！" : "平稳运行（无抖动）"}`,
        focusIds: ["ws-thrash"],
        kidAction: `最近 ${wsWindow} 次访问用到了 [${windowSlice.join(",")}]，去重后常用页有 ${wsSize} 张（工作集）。现在只给进程分了 ${allocFrames} 格桌面：${isThrashing ? `桌面比常用书还小，刚收走下一秒又要拿，全天都在倒腾书根本没法学习（抖动）！` : `桌面足够放下全部常用书，专心学习不折腾！`}`,
        kidWhy: `抖动（颠簸）的根本原因是「并发进程太多，分给每个进程的物理块小于它的工作集」，绝不能靠继续加进程来救场！`,
        formalAction: `工作集窗口 Δ=${wsWindow} 内访问序列 [${windowSlice.join(",")}]，去重得工作集 W = {${wsSet.join(",")}}，|W| = ${wsSize}。当前驻留集大小 ${allocFrames} ${isThrashing ? `< |W|(${wsSize})，系统频繁换入换出，CPU 利用率断崖式下跌（抖动/Thrashing）` : `≥ |W|(${wsSize})，可稳定容纳工作集，避免抖动`}。`,
        formalWhy: `408 必考：消除抖动的根本方法是挂起部分进程以降低多道程序度、增加剩余进程分配的物理块（或采用局部置换策略），换更快的 CPU 反而治标不治本！`,
        analogyBoundary: null,
        sceneState: {
          headline: `步骤 3 · 工作集窗口 Δ=${wsWindow} 与抖动（Thrashing）诊断`,
          formula: `窗口 [${windowSlice.join(",")}] → |W| = ${wsSize} vs 分配物理块 = ${allocFrames} → ${isThrashing ? "抖动告警!" : "安全运行"}`,
          cells: [
            { label: `窗口 Δ=${wsWindow}`, value: `[${windowSlice.join(",")}]`, sub: "最近访问轨迹", tone: "normal" },
            { label: "工作集大小 |W|", value: `${wsSize} 页`, sub: `{${wsSet.join(",")}}`, tone: "active" },
            { label: "实际分配块数", value: `${allocFrames} 块`, sub: "驻留集上限", tone: isThrashing ? "alert" : "ok" },
            { label: "系统健康状态", value: isThrashing ? "抖动!" : "平稳", sub: isThrashing ? "换页时间>执行时间" : "驻留集 ≥ |W|", tone: isThrashing ? "alert" : "ok" },
          ],
          metrics: [
            { k: "防抖动条件", v: "分配块 ≥ |W|" },
            { k: "抖动本质", v: "物理块严重不足" },
            { k: "有效对策", v: "挂起进程/降并发度" },
            { k: "无效对策", v: "单纯换更快 CPU" },
          ],
          invariant: `防抖动铁律：驻留集(${allocFrames}) ${isThrashing ? "<" : "≥"} 工作集(|W|=${wsSize})`,
        },
      },
    ];
  },
});

/* ============================================================================
 * 第四、五章 · 文件系统与 I/O 管理（6 Labs: os-lab-27 .. os-lab-32）
 * ========================================================================== */

const LAB_27_FILE_ALLOC = makeLab({
  id: "os-lab-27",
  title: "文件物理分配方式（连续/隐式链/FAT/索引）随机访盘次数对比",
  subject: "OS",
  family: "os-fs-disk",
  difficulty: "408 文件系统高频 · 第 4 章",
  examLinkLabel: "文件物理结构 · 连续/隐式链接/FAT/单级索引的随机访问读盘次数",
  knowledgeId: "os.fs.file_alloc",
  prerequisites: ["磁盘块概念", "数组与链表随机访问"],
  learningGoal:
    "调节要随机读取的逻辑块号 i 以及 FAT/索引块是否已常驻内存，亲眼对比四种文件物理分配方式的磁盘 I/O 次数、随机访问能力与文件动态扩展代价。",
  zeroIntro: {
    terms: ["连续分配", "隐式链接 vs 显式链接（FAT）", "单级索引分配"],
    prereq: "想直接翻到故事书第 i 章：连续分配直接算页码秒翻；隐式链接得从第 0 章一页页跟着“下转第 X 页”翻过去；FAT 和索引则靠目录表一步直达！",
    whyUse: "408 几乎每年都会考“读取第 k 块需要几次读盘”、“哪种分配方式支持随机访问”、“FAT 常驻内存的优势”！",
  },
  summaryKid:
    "连续分配和常驻内存的 FAT 一步到位只读 1 次盘；隐式链表最可怜，找第 i 块得从头顺藤摸瓜读 i+1 次盘；单级索引如果目录块还在硬盘里，就先读目录再读数据共 2 次！",
  summaryFormal:
    "假设 FCB 已在内存中，精确计算连续、隐式链接、显式链接（FAT）与单级索引四种物理分配方式随机访问第 i 逻辑块（0-based）的磁盘 I/O 次数。",
  controls: [
    { id: "targetBlock", label: "随机访问逻辑块号 i (从 0 计)", kind: "range", min: 0, max: 9, step: 1, defaultValue: 5 },
    {
      id: "fatInMem",
      label: "FAT 表是否常驻内存",
      kind: "select",
      options: [
        { value: "yes", label: "是（FAT 已常驻内存）" },
        { value: "no", label: "否（FAT 仍在磁盘）" },
      ],
      defaultValue: "yes",
    },
    {
      id: "indexInMem",
      label: "单级索引块是否已调入内存",
      kind: "select",
      options: [
        { value: "no", label: "否（索引块在磁盘）" },
        { value: "yes", label: "是（索引块已在内存）" },
      ],
      defaultValue: "no",
    },
  ],
  buildSteps(inputs): LessonStep[] {
    const i = Number(inputs.targetBlock ?? 5);
    const fatInMem = String(inputs.fatInMem ?? "yes") === "yes";
    const indexInMem = String(inputs.indexInMem ?? "no") === "yes";

    const ioContig = 1;
    const ioImplicit = i + 1;
    const ioFat = fatInMem ? 1 : 2;
    const ioIndex = indexInMem ? 1 : 2;
    const startDiskBlock = 100;

    return [
      {
        id: "os27-s0",
        index: 0,
        operatorCall: `fs.readBlock(mode="contig vs implicit", logicalIdx=${i})`,
        focusLabel: `读第 ${i} 块（0 起）：连续分配仅 ${ioContig} 次 I/O，隐式链接需顺链读 ${ioImplicit} 次 I/O`,
        focusIds: ["contig-impl"],
        kidAction: `要读第 ${i} 号逻辑块（从 0 开始数）：连续分配直接算 ${startDiskBlock} + ${i} = ${startDiskBlock + i}，1 次直达！隐式链接只能从第 0 块开始，读完 0 找 1、读完 1 找 2……硬生生读了 ${ioImplicit} 次硬盘！`,
        kidWhy: `隐式链接的下一块指针藏在每一个数据块内部，不把前面的数据块读进内存，根本不知道下一块在哪里！`,
        formalAction: `设 FCB 已在内存、起始物理块为 ${startDiskBlock}：连续分配直接定位物理块 ${startDiskBlock + i}（I/O = ${ioContig} 次）；隐式链接必须顺序读取块 0..${i}（I/O = ${ioImplicit} 次，不支持随机访问）。`,
        formalWhy: `408 必考对比：连续分配顺序/随机读写最快，但不利于文件动态扩展且产生外部碎片；隐式链接无外部碎片、易扩展，但只能顺序访问且指针损坏即断链！`,
        analogyBoundary: {
          whereItBreaks: "注意题目编号习惯：若题目说“第 5 块（从 1 开始计）”则隐式链读 5 次；本实验明确标为 0-based 逻辑块号 i，故读 i+1 次！",
          examTruth: "审题必看逻辑块号是从 0 还是从 1 开始，以及 FCB/索引块是否已在内存中！",
        },
        sceneState: {
          headline: `步骤 1 · 连续分配 vs 隐式链接（目标逻辑块 i=${i}）`,
          formula: `连续分配：${startDiskBlock}+${i}=${startDiskBlock + i} (1次 I/O) | 隐式链接：0→1→…→${i} (${ioImplicit}次 I/O)`,
          flow: [
            { id: "c1", label: "FCB (已在内存)", sub: `首块=${startDiskBlock}`, tone: "normal" },
            { id: "c2", label: "连续分配直达", sub: `读块 ${startDiskBlock + i} (1次)`, tone: "ok" },
            { id: "c3", label: "隐式链接追指针", sub: `依次读 0..${i} (${ioImplicit}次)`, tone: i >= 3 ? "alert" : "accent" },
          ],
          metrics: [
            { k: "连续分配 I/O", v: `${ioContig} 次` },
            { k: "隐式链接 I/O", v: `${ioImplicit} 次` },
            { k: "连续随机访问", v: "支持 (O(1))" },
            { k: "隐式随机访问", v: "不支持 (O(i))" },
          ],
          invariant: `0-based 隐式链接访问第 i 块必经 i+1 次磁盘读取`,
        },
      },
      {
        id: "os27-s1",
        index: 1,
        operatorCall: `fs.readBlock(mode="FAT vs Index", i=${i}, fatMem=${fatInMem}, idxMem=${indexInMem})`,
        focusLabel: `FAT(${fatInMem ? "常驻内存" : "在盘"}) 需 ${ioFat} 次 I/O，单级索引(${indexInMem ? "在内存" : "在盘"}) 需 ${ioIndex} 次 I/O`,
        focusIds: ["fat-index"],
        kidAction: `把所有下一块指针从数据块里抽出来集中贴成一张 FAT 地图放进内存，顺着内存查到第 ${i} 块位置不花硬盘次数，最后只读 ${ioFat} 次盘！单级索引则是给文件配一张专属目录块，目录块${indexInMem ? "已在内存只需 1 次" : "还在硬盘需先读目录再读数据共 2 次"}！`,
        kidWhy: `FAT 把指针放进内存变身“支持随机访问”的链接分配；单级索引则在每个文件内部自带随机定位能力！`,
        formalAction: `显式链接 FAT：${fatInMem ? "在内存中顺序遍历 FAT 链定位物理块（0 次盘 I/O），再读目标块共 1 次 I/O" : "需先读 FAT 块再读数据块，共 2 次 I/O"}。单级索引：${indexInMem ? "索引块已在内存，直接读目标数据块（1 次 I/O）" : "先读 1 次索引块获取块号，再读 1 次数据块，共 2 次 I/O"}。`,
        formalWhy: `408 必考细节：一个磁盘分区只有一张全局 FAT 表（开机常驻内存，占用一定内存）；索引分配则是每个文件独立拥有自己的索引块，无外部碎片且支持随机访问！`,
        analogyBoundary: null,
        prompt: {
          question: `FCB 已在内存，${fatInMem ? "FAT 常驻内存" : "FAT 在磁盘"}，${indexInMem ? "索引块在内存" : "索引块在磁盘"}。随机读取第 ${i} 号逻辑块（0起），隐式链接与单级索引的读盘次数分别是？`,
          ungraded: true,
          choices: uniqueChoices(
            "os27-io",
            `隐式链接 ${ioImplicit} 次，单级索引 ${ioIndex} 次`,
            `非常精准！隐式链接必须从块 0 读到块 ${i}（共 ${ioImplicit} 次）；单级索引${indexInMem ? "索引块已在内存仅需 1 次" : "先读索引块再读数据块共 2 次"}！`,
            [
              { label: `隐式链接 ${i} 次，单级索引 ${ioIndex} 次`, feedback: `注意逻辑块号从 0 开始计数，读到第 ${i} 块一共经过 0, 1, ..., ${i} 共 ${ioImplicit} 块哦！` },
              { label: `隐式链接 ${ioImplicit} 次，单级索引 ${indexInMem ? 2 : 1} 次`, feedback: `核对单级索引块当前是否在内存中：${indexInMem ? "已在内存仅需 1 次" : "还在磁盘需先读索引块共 2 次"}！` },
            ],
          ),
        },
        sceneState: {
          headline: `步骤 2 · FAT 显式链接 vs 单级索引随机定位（i=${i}）`,
          formula: `FAT(${fatInMem ? "内存" : "磁盘"}): ${ioFat} 次 I/O | 单级索引(${indexInMem ? "内存" : "磁盘"}): ${ioIndex} 次 I/O`,
          cells: [
            { label: "FAT 查链", value: fatInMem ? "0 次盘" : "1 次盘", sub: fatInMem ? "内存秒查" : "先读 FAT", tone: fatInMem ? "ok" : "accent" },
            { label: "FAT 读数据", value: `${ioFat} 次总 I/O`, sub: "支持随机访问", tone: "ok" },
            { label: "索引块读取", value: indexInMem ? "0 次盘" : "1 次盘", sub: indexInMem ? "已在内存" : "先读索引块", tone: indexInMem ? "ok" : "accent" },
            { label: "索引总 I/O", value: `${ioIndex} 次总 I/O`, sub: "支持随机访问", tone: "active" },
          ],
          metrics: [
            { k: "FAT 数量", v: "1 张 / 磁盘分区" },
            { k: "索引块数量", v: "按文件独立分配" },
            { k: "外部碎片", v: "FAT/索引均无" },
            { k: "动态扩展", v: "两者均方便" },
          ],
          invariant: `FCB 已在内存时，单级索引随机访盘次数恒为 ${ioIndex}（与逻辑块号 i 无关）`,
        },
      },
      {
        id: "os27-s2",
        index: 2,
        operatorCall: `fs.summaryCompare(i=${i})`,
        focusLabel: `四种物理分配方式随机读块 ${i} 终极对比：${ioContig} / ${ioImplicit} / ${ioFat} / ${ioIndex} 次 I/O`,
        focusIds: ["alloc-summary"],
        kidAction: `把四位选手排成一排看读盘次数：连续(${ioContig})、隐式链(${ioImplicit})、FAT(${ioFat})、单级索引(${ioIndex})！除了隐式链随块号越拖越慢，其余三位都是常数次！`,
        kidWhy: `如果文件大到一张单级索引块写不下全部指针，就需要下一实验的「UNIX 混合多级索引」来救场！`,
        formalAction: `随机读块 ${i} 的读盘次数：连续=${ioContig}、隐式链=${ioImplicit}、FAT=${ioFat}、单级索引=${ioIndex}。若需兼顾无外部碎片、支持随机访问与超大文件扩展，则采用混合多级索引（UNIX inode）。`,
        formalWhy: `408 综合选型口诀：只读多媒体连续最快；嵌入式小盘常用 FAT；通用操作系统大文件必用混合索引！`,
        analogyBoundary: null,
        sceneState: {
          headline: `步骤 3 · 四种文件物理分配方式随机读块 ${i} 全景对比`,
          formula: `I/O 次数对比：连续(${ioContig}) | 隐式链(${ioImplicit}) | FAT(${ioFat}) | 单级索引(${ioIndex})`,
          cells: [
            { label: "连续分配", value: `${ioContig} 次`, sub: "有外部碎片/难扩展", tone: "ok" },
            { label: "隐式链接", value: `${ioImplicit} 次`, sub: "不支持随机访问", tone: ioImplicit > 2 ? "alert" : "accent" },
            { label: "显式 FAT", value: `${ioFat} 次`, sub: "FAT 占内存空间", tone: "active" },
            { label: "单级索引", value: `${ioIndex} 次`, sub: "文件上限受单块限", tone: "ok" },
          ],
          metrics: [
            { k: "最快随机读", v: "连续 / 常驻FAT" },
            { k: "最慢随机读", v: `隐式链 (${ioImplicit}次)` },
            { k: "有外部碎片", v: "仅连续分配" },
            { k: "大文件演进", v: "混合多级索引" },
          ],
          invariant: `除隐式链接为 O(i) 外，其余三种随机读均为 O(1) 常数次读盘`,
        },
      },
    ];
  },
});

const LAB_28_UNIX_INODE = makeLab({
  id: "os-lab-28",
  title: "UNIX 混合索引 inode 多级块定位与最大文件长度计算",
  subject: "OS",
  family: "os-fs-disk",
  difficulty: "408 文件系统压轴 · 第 4 章",
  examLinkLabel: "UNIX 混合索引 · 10 直接 + 1/2/3 级间接指针寻址与最大文件容量",
  knowledgeId: "os.fs.unix_inode",
  prerequisites: ["单级索引分配", "字节与 KB/MB/GB/TB 换算"],
  learningGoal:
    "调节磁盘块大小、块号字节数与目标逻辑块号，精确计算单块容纳指针数 K、定位逻辑块落在哪一级索引（及需几次读盘），并一键推导出 UNIX 混合索引支持的最大文件长度。",
  zeroIntro: {
    terms: ["10 个直接地址项", "一级 / 二级 / 三级间接索引", "单索引块指针数 K = 块大小 / 块号字节数"],
    prereq: "小文件直接写在记事本首页（直接块，秒找）；中文件翻 1 次副目录；大文件翻 2 次；超大电影翻 3 次目录，小文件快、大文件也能存得下！",
    whyUse: "UNIX 混合索引计算最大文件长度、以及给定字节偏移求需读盘几次，是 408 文件系统大题最高频的“送分王牌”！",
  },
  summaryKid:
    "inode 就像弹性书包：10 个常用小兜直接拿（1次盘），装不下就挂 1 级大兜（2次盘）、2 级套娃兜（3次盘）、3 级超级套娃兜（4次盘），从小纸条到几 TB 电影全搞定！",
  summaryFormal:
    "基于标准 UNIX 10+1+1+1 混合索引结构，动态计算单块指针数 K、目标逻辑块所属寻址层级与读盘次数，并汇总最大可寻址文件长度。",
  controls: [
    {
      id: "blockSizeKB",
      label: "磁盘块大小 B",
      kind: "select",
      options: [
        { value: 1, label: "1 KB (1024 B)" },
        { value: 4, label: "4 KB (4096 B)" },
      ],
      defaultValue: 4,
    },
    {
      id: "addrBytes",
      label: "每个块号地址长度",
      kind: "select",
      options: [
        { value: 4, label: "4 B (32位块号)" },
        { value: 8, label: "8 B (64位块号)" },
      ],
      defaultValue: 4,
    },
    {
      id: "logicalBlock",
      label: "目标逻辑块号 (0-based)",
      kind: "select",
      options: [
        { value: 5, label: "逻辑块 5（小文件）" },
        { value: 15, label: "逻辑块 15（偏小文件）" },
        { value: 1200, label: "逻辑块 1200（中等文件）" },
        { value: 200000, label: "逻辑块 200000（大型文件）" },
      ],
      defaultValue: 1200,
    },
  ],
  buildSteps(inputs): LessonStep[] {
    const blockSizeKB = Number(inputs.blockSizeKB ?? 4);
    const addrBytes = Number(inputs.addrBytes ?? 4);
    const logicalBlock = Number(inputs.logicalBlock ?? 1200);

    const blockBytes = blockSizeKB * 1024;
    const K = blockBytes / addrBytes; // pointers per index block
    const nDirect = 10;
    const nSingle = K;
    const nDouble = K * K;
    const nTriple = K * K * K;

    const endDirect = nDirect - 1;
    const endSingle = nDirect + nSingle - 1;
    const endDouble = nDirect + nSingle + nDouble - 1;

    let levelName = "直接地址项";
    let diskReads = 1;
    if (logicalBlock <= endDirect) {
      levelName = "直接索引";
      diskReads = 1;
    } else if (logicalBlock <= endSingle) {
      levelName = "一级间接索引";
      diskReads = 2;
    } else if (logicalBlock <= endDouble) {
      levelName = "二级间接索引";
      diskReads = 3;
    } else {
      levelName = "三级间接索引";
      diskReads = 4;
    }

    const totalBlocks = nDirect + nSingle + nDouble + nTriple;
    const maxBytes = totalBlocks * blockBytes;
    const formatCapacity = (bytes: number): string => {
      if (bytes >= 1024 ** 4) return `${(bytes / 1024 ** 4).toFixed(2)} TB`;
      if (bytes >= 1024 ** 3) return `${(bytes / 1024 ** 3).toFixed(2)} GB`;
      return `${(bytes / 1024 ** 2).toFixed(2)} MB`;
    };
    const maxCapStr = formatCapacity(maxBytes);

    return [
      {
        id: "os28-s0",
        index: 0,
        operatorCall: `inode.ranges(B=${blockSizeKB}KB, addr=${addrBytes}B)`,
        focusLabel: `单块容纳 K = ${K} 个块号；直接 0..9，一级 10..${endSingle}，二级 ${endSingle + 1}..${endDouble}`,
        focusIds: ["inode-k"],
        kidAction: `每个 ${blockSizeKB}KB 的索引块能写下 ${blockBytes}/${addrBytes} = ${K} 个地址指针！所以一级间接地盘有 ${K} 块，二级间接套两层有 ${K}×${K}=${nDouble.toLocaleString()} 块，三级套三层更是天文数字！`,
        kidWhy: `只靠 K = 块大小 / 块号字节数 这一条公式，就能把四段区间边界全部推出来！`,
        formalAction: `K = ${blockBytes}B / ${addrBytes}B = ${K}。四段逻辑块号区间：直接 [0, ${endDirect}]（10 块）；一级间接 [${nDirect}, ${endSingle}]（${K} 块）；二级间接 [${endSingle + 1}, ${endDouble}]（${nDouble.toLocaleString()} 块）；三级间接 [${endDouble + 1}, …]（${K}³ 块）。`,
        formalWhy: `408 必考审题：一定要看清题目给的是 10 个直接项还是 12 个直接项（Linux ext2 常用 12 直接项），切忌死背数字不看题干！`,
        analogyBoundary: {
          whereItBreaks: "实际磁盘块号总数还受块号位数（如 32 位最多寻址 2^32 块）与文件偏移指针字长上限的制约。",
          examTruth: "408 算最大文件长度时，若同时给出块号位数与混合索引上限，需取两者的较小值！",
        },
        sceneState: {
          headline: `步骤 1 · 单索引块容量 K=${K} 与四段寻址区间`,
          formula: `K = ${blockBytes}B / ${addrBytes}B = ${K} 指针/块`,
          cells: [
            { label: "直接 (×10)", value: "10 块", sub: `0 .. ${endDirect}`, tone: "ok" },
            { label: "一级间接 (×1)", value: `${K} 块`, sub: `10 .. ${endSingle}`, tone: "active" },
            { label: "二级间接 (×1)", value: `${K}² 块`, sub: `${nDouble.toLocaleString()} 块`, tone: "accent" },
            { label: "三级间接 (×1)", value: `${K}³ 块`, sub: `${(nTriple / 1e6).toFixed(1)}M 块`, tone: "normal" },
          ],
          metrics: [
            { k: "盘块大小 B", v: `${blockSizeKB} KB` },
            { k: "块号长度", v: `${addrBytes} B` },
            { k: "每块指针数 K", v: String(K) },
            { k: "最大容量", v: maxCapStr },
          ],
          invariant: `区间无缝衔接：直接(10) + 一级(${K}) + 二级(${K}²) + 三级(${K}³)`,
        },
      },
      {
        id: "os28-s1",
        index: 1,
        operatorCall: `inode.locate(logicalBlock=${logicalBlock}, inodeInMem=true)`,
        focusLabel: `逻辑块 ${logicalBlock} 落入「${levelName}」，inode 已在内存时需 ${diskReads} 次读盘`,
        focusIds: ["inode-locate"],
        kidAction: `要找第 ${logicalBlock} 号逻辑块，对照上面的四段区间，它正好落在「${levelName}」！假设 inode 已经在内存里，顺着它往下找只需读 ${diskReads} 次磁盘（${diskReads - 1} 次索引块 + 1 次数据块）！`,
        kidWhy: `如果 inode 还没调入内存，那还得在最前面多加 1 次读 inode 的盘操作！`,
        formalAction: `逻辑块 ${logicalBlock} 命中「${levelName}」区间。当文件 inode 已驻留内存时，需读取 ${diskReads - 1} 级间接索引块 + 1 次目标数据块 = 共 ${diskReads} 次磁盘 I/O（若 inode 尚在磁盘则为 ${diskReads + 1} 次）。`,
        formalWhy: `408 大题高发点：若题目给出的是「字节偏移 offset」，第一步必须先做 ⌊offset / 盘块大小⌋ 换算成逻辑块号，再对照四段区间！`,
        analogyBoundary: null,
        prompt: {
          question: `当前 B=${blockSizeKB}KB、块号 ${addrBytes}B（K=${K}），inode 已在内存中，访问逻辑块 ${logicalBlock} 落在哪一级？共需几次读盘？`,
          ungraded: true,
          choices: uniqueChoices(
            "os28-loc",
            `${levelName}，共需 ${diskReads} 次读盘`,
            `算得又快又准！逻辑块 ${logicalBlock} 位于 ${levelName}，读 ${diskReads - 1} 次索引块 + 1 次数据块 = ${diskReads} 次！`,
            [
              { label: `${levelName}，共需 ${diskReads + 1} 次读盘`, feedback: `注意前提「inode 已在内存中」，不需要再读 1 次 inode 哦！` },
              { label: `${diskReads === 1 ? "一级间接索引，需 2 次读盘" : "直接索引，需 1 次读盘"}`, feedback: `对照区间边界：直接 0..9，一级 10..${endSingle}，二级 ${endSingle + 1}..${endDouble}！` },
            ],
          ),
        },
        sceneState: {
          headline: `步骤 2 · 逻辑块 ${logicalBlock} 多级寻址路径追踪`,
          formula: `块 ${logicalBlock} ∈ ${levelName} → ${diskReads - 1} 次索引读 + 1 次数据读 = ${diskReads} 次 I/O`,
          flow: [
            { id: "i0", label: "inode (在内存)", sub: "0 次盘 I/O", tone: "normal" },
            ...(diskReads >= 2 ? [{ id: "i1", label: "一级间接块", sub: "第 1 次读盘", tone: "active" as const }] : []),
            ...(diskReads >= 3 ? [{ id: "i2", label: "二级间接块", sub: "第 2 次读盘", tone: "accent" as const }] : []),
            ...(diskReads >= 4 ? [{ id: "i3", label: "三级间接块", sub: "第 3 次读盘", tone: "alert" as const }] : []),
            { id: "id", label: `数据块 #${logicalBlock}`, sub: `第 ${diskReads} 次读盘`, tone: "ok" },
          ],
          metrics: [
            { k: "目标逻辑块", v: String(logicalBlock) },
            { k: "所属层级", v: levelName },
            { k: "inode在内存 I/O", v: `${diskReads} 次` },
            { k: "inode在磁盘 I/O", v: `${diskReads + 1} 次` },
          ],
          invariant: `第 L 级间接索引（L=0..3）在 inode 常驻内存时恒需 L+1 次读盘`,
        },
      },
      {
        id: "os28-s2",
        index: 2,
        operatorCall: `inode.maxFileSize(K=${K}, B=${blockSizeKB}KB)`,
        focusLabel: `最大文件长度 = (10 + ${K} + ${K}² + ${K}³) × ${blockSizeKB}KB ≈ ${maxCapStr}`,
        focusIds: ["inode-max"],
        kidAction: `把四级能装的块数全加起来再乘以每块 ${blockSizeKB}KB，这个 inode 最高能撑起 ${maxCapStr} 的巨无霸文件，同时小文件还照样 1 次直达！`,
        kidWhy: `把 90% 的小文件留在直接块里秒开，把 10% 的超大文件交给多级间接块扩容，这就是工程上的黄金折中！`,
        formalAction: `总可寻址块数 = 10 + ${K} + ${K}² + ${K}³ = ${totalBlocks.toLocaleString()} 块，最大文件长度 = ${totalBlocks.toLocaleString()} × ${blockSizeKB}KB ≈ ${maxCapStr}。`,
        formalWhy: `408 计算技巧：写解答题时先写出完整多项式 (10 + K + K² + K³) × B，再代入具体数值化简，即使最后约分小错也能拿满步骤分！`,
        analogyBoundary: null,
        sceneState: {
          headline: `步骤 3 · UNIX 混合索引最大文件长度汇总`,
          formula: `MaxSize = (10 + ${K} + ${K}² + ${K}³) × ${blockSizeKB}KB ≈ ${maxCapStr}`,
          cells: [
            { label: "直接容量", value: `${10 * blockSizeKB} KB`, sub: "10 块", tone: "ok" },
            { label: "一级间接容量", value: formatCapacity(nSingle * blockBytes), sub: `${K} 块`, tone: "active" },
            { label: "二级间接容量", value: formatCapacity(nDouble * blockBytes), sub: `${K}² 块`, tone: "accent" },
            { label: "总最大容量", value: maxCapStr, sub: `三级主导 (${K}³ 块)`, tone: "ok" },
          ],
          metrics: [
            { k: "单块指针 K", v: String(K) },
            { k: "直接上限", v: `${10 * blockSizeKB} KB` },
            { k: "总最大文件", v: maxCapStr },
            { k: "结构优势", v: "小文件快+大文件大" },
          ],
          invariant: `最大文件容量由最高间接级别 K³ × B 主导，呈三次方增长`,
        },
      },
    ];
  },
});

const LAB_29_FCB_OPEN_PATH = makeLab({
  id: "os-lab-29",
  title: "目录 FCB 瘦身与 open() 逐级路径解析读盘次数追踪",
  subject: "OS",
  family: "os-fs-disk",
  difficulty: "408 文件系统高频 · 第 4 章",
  examLinkLabel: "目录瘦身（文件名+inode号）平均访盘减少 & open() 逐级路径读盘计数",
  knowledgeId: "os.fs.dir_fcb_open",
  prerequisites: ["文件控制块 FCB", "树形目录结构"],
  learningGoal:
    "调节目录文件总数、完整 FCB 字节数与文件路径深度，亲眼计算把完整 FCB 瘦身为「文件名 + inode 号」后目录块数和平均查找读盘次数的断崖式下降，并逐级数清 open() 解析路径的读盘次数。",
  zeroIntro: {
    terms: ["文件控制块 FCB 与索引节点 inode", "目录瘦身（文件名 + inode 号）", "open() 逐级目录路径解析"],
    prereq: "通讯录如果把每个人的身高体重体检报告全印在目录页，查个人名要翻 20 页；只印「姓名 + 档案编号」，2 页就翻完了，找到编号再去档案室调详情！",
    whyUse: "408 几乎隔两年就考一道“目录瘦身前后平均读盘次数减少多少”的经典计算题，以及打开 `/a/b/c` 需几次读盘！",
  },
  summaryKid:
    "目录瘦身把臃肿的 FCB 拆成“瘦目录项（名字+编号）”和“胖 inode 档案”：查名字翻盘次数骤减，找到了再多读 1 次档案，总账反而省了大半！",
  summaryFormal:
    "对比完整 FCB 目录与索引节点瘦身目录在 1KB 磁盘块下的目录块数与平均查找 I/O，并精确追踪根目录常驻内存时 open() 解析多级路径的逐次读盘动作。",
  controls: [
    { id: "dirEntries", label: "目录内文件总数", kind: "range", min: 100, max: 400, step: 50, unit: "个", defaultValue: 200 },
    {
      id: "fcbSize",
      label: "完整 FCB 大小",
      kind: "select",
      options: [
        { value: 64, label: "64 B" },
        { value: 128, label: "128 B" },
      ],
      defaultValue: 64,
    },
    {
      id: "pathDepth",
      label: "open() 目标路径深度",
      kind: "select",
      options: [
        { value: 2, label: "2 级 (/a/b)" },
        { value: 3, label: "3 级 (/usr/bin/gcc)" },
        { value: 4, label: "4 级 (/home/stu/408/os.pdf)" },
      ],
      defaultValue: 3,
    },
  ],
  buildSteps(inputs): LessonStep[] {
    const dirEntries = Number(inputs.dirEntries ?? 200);
    const fcbSize = Number(inputs.fcbSize ?? 64);
    const pathDepth = Number(inputs.pathDepth ?? 3);

    const blockSize = 1024;
    const slimSize = 16; // 14B filename + 2B inode number
    const fullPerBlock = Math.floor(blockSize / fcbSize);
    const slimPerBlock = Math.floor(blockSize / slimSize);
    const fullBlocks = Math.ceil(dirEntries / fullPerBlock);
    const slimBlocks = Math.ceil(dirEntries / slimPerBlock);

    const avgFullReads = (fullBlocks + 1) / 2;
    const avgSlimDirReads = (slimBlocks + 1) / 2;
    const avgSlimTotalReads = avgSlimDirReads + 1; // +1 to read target inode

    const pathLabels: Record<number, string[]> = {
      2: ["/", "a", "b"],
      3: ["/", "usr", "bin", "gcc"],
      4: ["/", "home", "stu", "408", "os.pdf"],
    };
    const comps = pathLabels[pathDepth] ?? pathLabels[3];
    // Root dir in memory (0 reads). For each intermediate dir: read inode (1) + read dir block (1). For final file: read inode (1).
    const openReads = 2 * pathDepth - 1;

    return [
      {
        id: "os29-s0",
        index: 0,
        operatorCall: `dir.compareBlocks(n=${dirEntries}, fcb=${fcbSize}B, slim=${slimSize}B)`,
        focusLabel: `目录瘦身后块数从 ${fullBlocks} 块骤降至 ${slimBlocks} 块（每块容量 ${fullPerBlock} → ${slimPerBlock} 项）`,
        focusIds: ["fcb-slim"],
        kidAction: `1KB 盘块原本只能塞 ${fullPerBlock} 个完整 FCB，${dirEntries} 个文件占满 ${fullBlocks} 块！瘦身成 16B 的「名字+编号」后，每块能塞 ${slimPerBlock} 项，目录瞬间缩水成 ${slimBlocks} 块！`,
        kidWhy: `查找文件时操作系统只比对文件名，根本不需要把权限、时间戳、磁盘块地址全读进内存！`,
        formalAction: `设盘块 1024B：完整 FCB(${fcbSize}B) 每块存 ${fullPerBlock} 项，共占 ⌈${dirEntries}/${fullPerBlock}⌉ = ${fullBlocks} 块；瘦身目录项(${slimSize}B) 每块存 ${slimPerBlock} 项，仅占 ⌈${dirEntries}/${slimPerBlock}⌉ = ${slimBlocks} 块。`,
        formalWhy: `408 必考公式：每块目录项数 = ⌊盘块大小 / 单项大小⌋（向下取整，目录项不跨块）；总目录块数 = ⌈文件数 / 每块项数⌉（向上取整）！`,
        analogyBoundary: {
          whereItBreaks: "瘦身目录找到文件名后，还要额外读 1 次磁盘把目标文件的 inode 读进内存，算总平均读盘次数时千万别漏掉这 +1！",
          examTruth: "瘦身目录查找某文件的平均读盘次数 = (目录块数 + 1)/2 + 1（查目录 + 读目标 inode）！",
        },
        sceneState: {
          headline: `步骤 1 · 完整 FCB 目录 vs 索引节点瘦身目录（${dirEntries} 个文件）`,
          formula: `完整 FCB: ${fullBlocks} 块 (${fullPerBlock}项/块) → 瘦身目录: ${slimBlocks} 块 (${slimPerBlock}项/块)`,
          cells: [
            { label: "完整 FCB 大小", value: `${fcbSize} B`, sub: `${fullPerBlock} 项 / 1KB块`, tone: "alert" },
            { label: "完整目录块数", value: `${fullBlocks} 块`, sub: `占 ${fullBlocks} KB`, tone: "alert" },
            { label: "瘦身项(名+号)", value: `${slimSize} B`, sub: `${slimPerBlock} 项 / 1KB块`, tone: "ok" },
            { label: "瘦身目录块数", value: `${slimBlocks} 块`, sub: `压缩 ${(fullBlocks / slimBlocks).toFixed(1)}x`, tone: "ok" },
          ],
          metrics: [
            { k: "盘块大小", v: "1024 B" },
            { k: "目录文件数", v: `${dirEntries} 个` },
            { k: "块数压缩比", v: `${(fullBlocks / slimBlocks).toFixed(1)} 倍` },
            { k: "跨块存放", v: "否 (向下取整)" },
          ],
          invariant: `目录项不跨盘块：⌊1024/${fcbSize}⌋=${fullPerBlock}，⌊1024/${slimSize}⌋=${slimPerBlock}`,
        },
      },
      {
        id: "os29-s1",
        index: 1,
        operatorCall: `dir.avgSearchIO(fullBlocks=${fullBlocks}, slimBlocks=${slimBlocks})`,
        focusLabel: `平均查找读盘次数：完整 FCB ${avgFullReads.toFixed(1)} 次 → 瘦身目录 ${avgSlimTotalReads.toFixed(1)} 次（含 +1 读 inode）`,
        focusIds: ["avg-io"],
        kidAction: `顺序翻完整 FCB 目录平均要读 (${fullBlocks}+1)/2 = ${avgFullReads.toFixed(1)} 次硬盘；翻瘦身目录平均只需 (${slimBlocks}+1)/2 = ${avgSlimDirReads.toFixed(1)} 次，再加上 1 次去取 inode，一共只要 ${avgSlimTotalReads.toFixed(1)} 次！`,
        kidWhy: `哪怕多加了 1 次取 inode，瘦身后的总读盘次数依然比原来少了一大截！`,
        formalAction: `假设各文件被查找概率相等：完整 FCB 平均读盘 = (${fullBlocks}+1)/2 = ${avgFullReads.toFixed(1)} 次；瘦身目录平均读目录 (${slimBlocks}+1)/2 = ${avgSlimDirReads.toFixed(1)} 次 + 读目标 inode 1 次 = ${avgSlimTotalReads.toFixed(1)} 次，节省 ${(avgFullReads - avgSlimTotalReads).toFixed(1)} 次 I/O。`,
        formalWhy: `408 真题高频陷阱：看清题目问的是“找到该文件目录项（不含读 inode）”还是“获取该文件的完整属性/FCB（含 +1 读 inode）”！`,
        analogyBoundary: null,
        prompt: {
          question: `目录有 ${dirEntries} 个文件、盘块 1KB、完整 FCB=${fcbSize}B、瘦身项=16B。采用瘦身目录后，查找并获取某文件完整属性（含读 inode）平均需读盘几次？`,
          ungraded: true,
          choices: uniqueChoices(
            "os29-avg",
            `${avgSlimTotalReads.toFixed(1)} 次（目录 ${avgSlimDirReads.toFixed(1)} + inode 1）`,
            `太稳了！瘦身目录共 ${slimBlocks} 块，平均查目录 (${slimBlocks}+1)/2=${avgSlimDirReads.toFixed(1)} 次，再加 1 次读目标 inode = ${avgSlimTotalReads.toFixed(1)} 次！`,
            [
              { label: `${avgSlimDirReads.toFixed(1)} 次`, feedback: `漏掉了找到文件名后去磁盘读取该文件 inode 的那 1 次读盘哦！` },
              { label: `${avgFullReads.toFixed(1)} 次`, feedback: `那是未瘦身完整 FCB 目录的平均读盘次数！` },
            ],
          ),
        },
        sceneState: {
          headline: `步骤 2 · 目录瘦身前后平均查找读盘次数对比`,
          formula: `完整 FCB: ${avgFullReads.toFixed(1)} 次 → 瘦身目录: ${avgSlimDirReads.toFixed(1)} + 1 = ${avgSlimTotalReads.toFixed(1)} 次`,
          cells: [
            { label: "完整 FCB 平均", value: `${avgFullReads.toFixed(1)} 次`, sub: `(${fullBlocks}+1)/2`, tone: "alert" },
            { label: "瘦身查目录", value: `${avgSlimDirReads.toFixed(1)} 次`, sub: `(${slimBlocks}+1)/2`, tone: "active" },
            { label: "再读目标 inode", value: `+1 次`, sub: "获取完整属性", tone: "accent" },
            { label: "瘦身总平均", value: `${avgSlimTotalReads.toFixed(1)} 次`, sub: `省 ${(avgFullReads - avgSlimTotalReads).toFixed(1)} 次`, tone: "ok" },
          ],
          metrics: [
            { k: "平均节省 I/O", v: `${(avgFullReads - avgSlimTotalReads).toFixed(1)} 次` },
            { k: "加速比", v: `${(avgFullReads / avgSlimTotalReads).toFixed(2)}x` },
            { k: "高发易错点", v: "别忘 +1 读 inode" },
            { k: "目录检索法", v: "线性等概率" },
          ],
          invariant: `平均读盘公式：等概率顺序查找 B 块必为 (B+1)/2`,
        },
      },
      {
        id: "os29-s2",
        index: 2,
        operatorCall: `fs.open("${comps.slice(1).join("/")}", rootDirInMem=true)`,
        focusLabel: `open("/${comps.slice(1).join("/")}")：根目录已在内存，逐级解析共需 ${openReads} 次读盘`,
        focusIds: ["open-trace"],
        kidAction: `根目录已在内存里（0 次读盘）！打开 /${comps.slice(1).join("/")} 时，每穿过一个中间子文件夹要读 2 次盘（1 次它的 inode + 1 次它的目录内容），最后到达目标文件 ${comps[comps.length - 1]} 再读 1 次它的 inode，一共 2×${pathDepth}-1 = ${openReads} 次！`,
        kidWhy: `这就是为什么 Unix/Linux 每次打开文件都要先调 open() 把路径解析完并返回一个整数句柄 fd，后续 read/write 直接拿 fd 干活，不用反复查路径！`,
        formalAction: `设根目录内容已常驻内存、各级子目录均占 1 盘块：open("/${comps.slice(1).join("/")}") 经过 ${pathDepth - 1} 个中间目录（各读 inode 1 次 + 目录块 1 次）及最终文件（读 inode 1 次），总计 ${openReads} 次磁盘读取（注意：open() 本身不读文件数据块！）。`,
        formalWhy: `408 必考细节：open() 的核心工作是「按路径找到目标 FCB/inode 调入内存活跃文件表，并分配文件描述符 fd」，并不会把文件内容数据块读进内存！`,
        analogyBoundary: null,
        sceneState: {
          headline: `步骤 3 · open("/${comps.slice(1).join("/")}") 逐级路径读盘追踪`,
          formula: `根目录在内存(0) + ${pathDepth - 1}个中间目录(×2) + 目标文件inode(1) = ${openReads} 次读盘`,
          flow: comps.map((c, idx) => ({
            id: `p-${idx}`,
            label: idx === 0 ? "根目录 /" : c,
            sub: idx === 0 ? "已在内存(0次)" : idx < comps.length - 1 ? "inode+目录(2次)" : "目标inode(1次)",
            tone: idx === 0 ? "normal" : idx < comps.length - 1 ? "active" : "ok",
          })),
          metrics: [
            { k: "路径深度", v: `${pathDepth} 级` },
            { k: "open() 总读盘", v: `${openReads} 次` },
            { k: "读文件内容?", v: "否 (read才读)" },
            { k: "返回结果", v: "文件描述符 fd" },
          ],
          invariant: `根目录常驻内存且每目录占 1 块时，深度 D 的 open() 恒需 2D-1 次读盘`,
        },
      },
    ];
  },
});

const LAB_30_HARD_SOFT_LINK = makeLab({
  id: "os-lab-30",
  title: "硬链接（Hard Link）与软链接（Symbolic Link）引用计数及删除行为",
  subject: "OS",
  family: "os-fs-disk",
  difficulty: "408 文件系统高频 · 第 4 章",
  examLinkLabel: "文件共享 · 硬链接 count 计数 vs 软链接独立 inode 与悬空指针",
  knowledgeId: "os.fs.hard_soft_link",
  prerequisites: ["索引节点 inode", "树形目录"],
  learningGoal:
    "切换硬链接与软链接、调节链接数量并执行删除原文件操作，亲眼观察 inode 引用计数 count 的增减、数据块何时才真正回收，以及软链接为何会变成悬空死链。",
  zeroIntro: {
    terms: ["硬链接（共享同一 inode）", "引用计数 count", "软链接 / 符号链接（存路径字符串的新文件）"],
    prereq: "硬链接像给同一间房子配了两把大门钥匙，扔掉一把房子还在；软链接像在桌角贴了张便利贴写着“钥匙在 302 室”，302 室拆了便利贴就成了废纸！",
    whyUse: "硬链接和软链接的 count 变化、删除原文件后能否访问、谁能跨文件系统/链接目录，是 408 选择题年年必考的送分知识点！",
  },
  summaryKid:
    "硬链接大家共用同一个 inode 档案，每多一个名字计数器 count 就加 1，删到 count 变 0 才真删数据；软链接只是写着原路径的小纸条，原文件一删小纸条立刻失效变成死链！",
  summaryFormal:
    "对比基于索引节点的硬链接与基于符号链接的软链接在创建、删除原文件/链接文件时的 inode 分配、引用计数 count 演化及数据块回收判定。",
  controls: [
    {
      id: "linkType",
      label: "链接类型",
      kind: "select",
      options: [
        { value: "hard", label: "硬链接 Hard Link (ln)" },
        { value: "soft", label: "软链接 Symbolic Link (ln -s)" },
      ],
      defaultValue: "hard",
    },
    { id: "extraLinks", label: "额外创建的链接数", kind: "range", min: 1, max: 3, step: 1, unit: "个", defaultValue: 1 },
    {
      id: "deleteOrigin",
      label: "随后执行的删除动作",
      kind: "select",
      options: [
        { value: "yes", label: "删除原文件 /docs/notes.txt" },
        { value: "no", label: "仅删除 1 个链接文件" },
      ],
      defaultValue: "yes",
    },
  ],
  buildSteps(inputs): LessonStep[] {
    const isHard = String(inputs.linkType ?? "hard") === "hard";
    const extraLinks = Number(inputs.extraLinks ?? 1);
    const deleteOrigin = String(inputs.deleteOrigin ?? "yes") === "yes";

    const countAfterCreate = isHard ? 1 + extraLinks : 1;
    const countAfterDel = isHard
      ? countAfterCreate - 1
      : deleteOrigin
        ? 0
        : 1;
    const dataFreed = countAfterDel === 0;
    const linkBroken = !isHard && deleteOrigin;
    const newInodesAllocated = isHard ? 0 : extraLinks;

    return [
      {
        id: "os30-s0",
        index: 0,
        operatorCall: `fs.link(type="${isHard ? "hard" : "soft"}", extra=${extraLinks})`,
        focusLabel: isHard
          ? `创建 ${extraLinks} 个硬链接：共享同一 inode #408，count = 1 → ${countAfterCreate}（新分配 0 个 inode）`
          : `创建 ${extraLinks} 个软链接：分配 ${newInodesAllocated} 个新 inode 存路径串，原 inode #408 的 count 仍为 1`,
        focusIds: ["link-create"],
        kidAction: isHard
          ? `给原文件配了 ${extraLinks} 个硬链接，它们目录项里写的全是同一个编号 #408！所以 #408 的计数牌从 1 涨到了 ${countAfterCreate}！`
          : `创建了 ${extraLinks} 个软链接，系统给每个软链接发了新编号（#501…），里面只写着一句路径文字 "/docs/notes.txt"，原文件 #408 的计数牌纹丝不动还是 1！`,
        kidWhy: `硬链接是“多名字指同一份 inode”，软链接是“独立小文件记录目标路径字符串”！`,
        formalAction: isHard
          ? `硬链接直接将新目录项的 inode 指针指向 #408，新分配 inode 数为 0，#408 引用计数 count 增至 ${countAfterCreate}。`
          : `软链接新建 ${extraLinks} 个 LINK 类型文件（分配 ${extraLinks} 个新 inode），内容为目标路径名，原文件 #408 的 count 保持为 1。`,
        formalWhy: `408 高频考点：创建软链接不增加原文件的硬链接计数 count；访问软链接文件时需要多一次路径解析（多读盘），速度慢于硬链接！`,
        analogyBoundary: {
          whereItBreaks: "硬链接之所以不能跨文件系统（不同分区），是因为不同分区的 inode 编号是各自独立编排的，指向会冲突！",
          examTruth: "硬链接：不可跨分区、通常不可链接目录（防成环）；软链接：可跨分区、可跨网络、可链接目录！",
        },
        sceneState: {
          headline: `步骤 1 · 创建 ${extraLinks} 个${isHard ? "硬链接" : "软链接"}后的目录与 inode 关系`,
          formula: isHard
            ? `原文件 & ${extraLinks} 硬链接 → 共指 inode #408 (count=${countAfterCreate})`
            : `原文件 → #408(count=1) | ${extraLinks} 软链接 → 新 inode(存路径串)`,
          cells: [
            { label: "原文件", value: "inode #408", sub: `count = ${countAfterCreate}`, tone: "active" },
            { label: `新建 ${extraLinks} 链接`, value: isHard ? "共指 #408" : `${extraLinks} 个新 inode`, sub: isHard ? "无新数据块" : "存路径字符串", tone: "accent" },
            { label: "新分配 inode", value: `${newInodesAllocated} 个`, sub: isHard ? "零额外 inode" : "独立文件", tone: isHard ? "ok" : "normal" },
            { label: "原 #408 count", value: `${countAfterCreate}`, sub: isHard ? "1 + 链接数" : "软链不加 count", tone: "ok" },
          ],
          metrics: [
            { k: "链接类型", v: isHard ? "硬链接" : "软链接" },
            { k: "新占 inode", v: `${newInodesAllocated} 个` },
            { k: "原 count 值", v: String(countAfterCreate) },
            { k: "跨文件系统?", v: isHard ? "不可以" : "可以" },
          ],
          invariant: isHard ? `硬链接数恒等于原文件 inode.count (${countAfterCreate})` : `软链接不影响原文件 inode.count (恒为 1)`,
        },
      },
      {
        id: "os30-s1",
        index: 1,
        operatorCall: `fs.unlink(target="${deleteOrigin ? "origin" : "link"}")`,
        focusLabel: `${deleteOrigin ? "删除原文件" : "删除 1 个链接"}后：#408 的 count = ${countAfterDel}，数据块${dataFreed ? "立即回收！" : "保留不释放"}`,
        focusIds: ["link-delete"],
        kidAction: deleteOrigin
          ? isHard
            ? `原文件被删掉了，但 #408 的计数牌从 ${countAfterCreate} 减 1 还剩 ${countAfterDel}（大于 0），数据纹丝不动，通过剩下的硬链接照样能正常打开！`
            : `原文件被删掉了，#408 的计数牌瞬间从 1 变成 0，数据块被清空回收！剩下的软链接便利贴指向了一个不存在的地址，彻底变成「悬空死链」！`
          : `只是删掉了 1 个链接文件：${isHard ? `#408 的计数牌减 1 变成 ${countAfterDel}` : `只回收了软链接自己的小纸条，原文件 #408 的 count 仍是 1`}，原数据安全无恙！`,
        kidWhy: `操作系统只在 inode 的引用计数 count 归零（且无进程打开该文件）时，才真正释放物理磁盘数据块！`,
        formalAction: `执行删除后：原文件 inode #408 的 count = ${countAfterDel}。${dataFreed ? "count == 0，系统回收 #408 及其数据块，现存软链接沦为悬空指针（访问报 ENOENT）" : `count = ${countAfterDel} > 0，仅移除对应目录项，数据块完好保留`}。`,
        formalWhy: `408 必考判断：删除原文件后，硬链接仍可正常读写原内容，软链接立即失效报错！`,
        analogyBoundary: null,
        prompt: {
          question: `原文件建有 ${extraLinks} 个${isHard ? "硬链接" : "软链接"}，随后「${deleteOrigin ? "删除原文件" : "删除 1 个链接"}」。此时原文件 inode 的 count 与数据块状态是？`,
          ungraded: true,
          choices: uniqueChoices(
            "os30-del",
            `count = ${countAfterDel}，数据块${dataFreed ? "已释放（软链失效）" : "仍保留（可正常访问）"}`,
            `完全准确！${dataFreed ? "软链接不增加原 inode 计数，删原文件 count 归 0 立刻释放数据块！" : `count=${countAfterDel}>0，数据块绝不会提前释放！`}`,
            [
              { label: `count = 0，数据块立即释放`, feedback: `核对当前是否是硬链接或仅删链接：只要原 inode 的 count > 0，数据块就不会释放！` },
              { label: `count = ${countAfterCreate}，数据块仍保留`, feedback: `注意删掉一个指向该 inode 的目录项会让 count 减 1（除非删的是软链接本身）！` },
            ],
          ),
        },
        sceneState: {
          headline: `步骤 2 · ${deleteOrigin ? "删除原文件" : "删除 1 个链接"}后的引用计数与回收判定`,
          formula: `count: ${countAfterCreate} → ${countAfterDel} | 数据块: ${dataFreed ? "已回收" : "保留"} | 剩余链接: ${linkBroken ? "悬空死链!" : "正常可用"}`,
          flow: [
            { id: "d1", label: deleteOrigin ? "删除原目录项" : "删除链接目录项", sub: "unlink()", tone: "active" },
            { id: "d2", label: "更新 #408 count", sub: `${countAfterCreate} → ${countAfterDel}`, tone: dataFreed ? "alert" : "ok" },
            { id: "d3", label: "数据块状态", sub: dataFreed ? "已释放回收!" : "安全保留", tone: dataFreed ? "alert" : "ok" },
            { id: "d4", label: "剩余访问状态", sub: linkBroken ? "悬空死链 ENOENT" : "正常读写", tone: linkBroken ? "alert" : "ok" },
          ],
          metrics: [
            { k: "删后 count", v: String(countAfterDel) },
            { k: "数据块释放?", v: dataFreed ? "是 (已清空)" : "否 (保留)" },
            { k: "悬空指针?", v: linkBroken ? "是 (死链!)" : "否" },
            { k: "释放充要条件", v: "count==0 且未打开" },
          ],
          invariant: `回收铁律：仅当 inode.count 降至 0（且打开计数为 0）时释放磁盘块`,
        },
      },
      {
        id: "os30-s2",
        index: 2,
        operatorCall: `fs.compareLinkCapabilities()`,
        focusLabel: `硬链接 vs 软链接 408 全维度速查表（性能/跨盘/目录/悬空）`,
        focusIds: ["link-matrix"],
        kidAction: `记住一张口诀卡：硬链接像双胞胎（同编号、快、不怕删老大、但不能跨盘跨目录）；软链接像指路牌（独立小文件、慢一拍、能跨盘指目录、老大没了就成空牌子）！`,
        kidWhy: `把这两个比喻刻进脑子里，408 所有文件共享选择题都能 5 秒秒杀！`,
        formalAction: `硬链接与软链接四大对比维度：索引节点（共享 vs 独立）、访问速度（直接查 inode vs 需二次路径解析）、跨文件系统（否 vs 是）、原文件删除（仍有效 vs 悬空失效）。`,
        formalWhy: `408 拓展细节：如果原文件被删除后，用户在原路径下又新建了一个同名文件，原来的软链接会自动“复活”指向新文件，而硬链接仍指向旧内容！`,
        analogyBoundary: null,
        sceneState: {
          headline: `步骤 3 · 硬链接 vs 软链接四维核心对比`,
          formula: `硬链接：同 inode / 快 / 禁跨盘 / 防误删 | 软链接：新 inode / 慢 / 可跨盘 / 会悬空`,
          cells: [
            { label: "inode 归属", value: "同 vs 独", sub: "硬共享 / 软新建", tone: "active" },
            { label: "删除原文件", value: "活 vs 死", sub: "硬有效 / 软悬空", tone: "alert" },
            { label: "跨文件系统", value: "否 vs 是", sub: "仅软链接可跨盘", tone: "accent" },
            { label: "访问读盘", value: "快 vs 慢", sub: "软链需二次解析", tone: "ok" },
          ],
          metrics: [
            { k: "硬链接目录", v: "通常禁止 (防环)" },
            { k: "软链接目录", v: "允许" },
            { k: "重建同名文件", v: "软链自动指向新文件" },
            { k: "底层机制", v: "索引节点 vs 路径串" },
          ],
          invariant: `共享本质：硬链接共享物理实体(inode)，软链接共享逻辑路径名`,
        },
      },
    ];
  },
});

const LAB_31_BITMAP_GROUP_LINK = makeLab({
  id: "os-lab-31",
  title: "空闲磁盘块位示图坐标换算与 UNIX 成组链接法栈操作",
  subject: "OS",
  family: "os-fs-disk",
  difficulty: "408 文件系统高频 · 第 4 章",
  examLinkLabel: "空闲空间管理 · 位示图 0基/1基双向换算 & UNIX 成组链接法超级块栈切换",
  knowledgeId: "os.fs.free_space",
  prerequisites: ["整除与取模运算", "栈 LIFO 操作"],
  learningGoal:
    "切换字长（16/32 位）与 0基/1基编号约定，彻底消灭位示图坐标换算中“加不加 1、减不减 1”的考场失分点，并直观演练 UNIX 成组链接法超级块栈空（弹出链块）与栈满（压入新链块）的临界动作。",
  zeroIntro: {
    terms: ["位示图 Bitmap（1 bit 管 1 盘块）", "0 基编号 vs 1 基编号", "UNIX 成组链接法（超级块空闲栈）"],
    prereq: "位示图就像电影院选座表，每行 W 个座位，0 表示空座、1 表示有人；成组链接法则像每 100 张空票捆成一叠，最底下那张票背面写着下一叠藏在哪！",
    whyUse: "408 几乎隔年就考一道位示图 (i, j) ↔ 盘块号 b 的换算题（专坑 0 基和 1 基混用），以及 UNIX 成组链接法大磁盘空闲块管理的原理！",
  },
  summaryKid:
    "选座表从 0 号开始数最省心：商就是第几行、余数就是第几列；从 1 号开始数记住「先减 1 算完再加 1」！成组链接法平时只动超级块栈顶，快抽空或快塞满时才读写 1 次链块！",
  summaryFormal:
    "严格对比 0 基与 1 基下位示图 (字号 i, 位号 j) 与盘块号 b 的互转公式，并推演 UNIX 成组链接法在空闲栈 S.free[0]（链块指针）边界上的分配与回收原语。",
  controls: [
    {
      id: "wordBits",
      label: "机器字长 W（每字位数）",
      kind: "select",
      options: [
        { value: 16, label: "16 位字长" },
        { value: 32, label: "32 位字长" },
      ],
      defaultValue: 32,
    },
    {
      id: "indexBase",
      label: "行列与盘块号起始编号",
      kind: "select",
      options: [
        { value: 0, label: "均从 0 开始（0-based）" },
        { value: 1, label: "均从 1 开始（1-based）" },
      ],
      defaultValue: 0,
    },
    { id: "blockNo", label: "待换算盘块号 b", kind: "range", min: 10, max: 150, step: 10, defaultValue: 70 },
  ],
  buildSteps(inputs): LessonStep[] {
    const W = Number(inputs.wordBits ?? 32);
    const base = Number(inputs.indexBase ?? 0);
    const b = Number(inputs.blockNo ?? 70);

    const row = base === 0 ? Math.floor(b / W) : Math.floor((b - 1) / W) + 1;
    const col = base === 0 ? b % W : ((b - 1) % W) + 1;
    const checkBack = base === 0 ? row * W + col : (row - 1) * W + col;

    // Contrast with opposite base
    const oppRow = base === 0 ? Math.floor((b - 1) / W) + 1 : Math.floor(b / W);
    const oppCol = base === 0 ? ((b - 1) % W) + 1 : b % W;

    return [
      {
        id: "os31-s0",
        index: 0,
        operatorCall: `bitmap.toCoord(b=${b}, W=${W}, base=${base})`,
        focusLabel: `${base} 基编号、${W} 位字长：盘块 b=${b} → 字号 i=${row}，位号 j=${col}`,
        focusIds: ["bm-coord"],
        kidAction:
          base === 0
            ? `座位和行列都从 0 开始数：${b} ÷ ${W} 商 ${row} 余 ${col}，所以落在第 ${row} 行、第 ${col} 列！`
            : `座位和行列都从 1 开始数：先把 ${b} 减 1 变成 ${b - 1}，除以 ${W} 商 ${row - 1} 余 ${col - 1}，最后行和列各加 1 → 第 ${row} 行、第 ${col} 列！`,
        kidWhy: `记住万金油口诀：「0 基直接除与模；1 基先减 1，算完再加 1」，绝不会在 ${W} 的整数倍上算错列号！`,
        formalAction: `字长 W=${W}、${base} 基编号下：${base === 0 ? `i = ⌊${b}/${W}⌋ = ${row}，j = ${b} mod ${W} = ${col}` : `i = ⌊(${b}-1)/${W}⌋ + 1 = ${row}，j = ((${b}-1) mod ${W}) + 1 = ${col}`}。逆向校验：b = ${checkBack}。`,
        formalWhy: `408 高频陷阱：有的题给「字号从 0 始、位号从 0 始、盘块号从 1 始」混合编号！遇混合题只需把每一项各自减掉它的起始值即可统一！`,
        analogyBoundary: {
          whereItBreaks: "实际题目可能故意混搭（如字号从 0 开始、盘块号从 1 开始），千万不能直接套死公式，要代特例 b=1 验证！",
          examTruth: "考场 3 秒防错法：把最小盘块号（0 或 1）代入你写的公式，看算出来是不是首行首列！",
        },
        prompt: {
          question: `字长 W=${W}，字号、位号与盘块号均从 ${base} 开始编号。盘块号 b=${b} 对应的 (字号 i, 位号 j) 是？`,
          ungraded: true,
          choices: uniqueChoices(
            "os31-bm",
            `(i = ${row}, j = ${col})`,
            `精确无误！逆向验算：${base === 0 ? `${row}×${W}+${col}` : `(${row}-1)×${W}+${col}`} = ${checkBack}！`,
            [
              { label: `(i = ${oppRow}, j = ${oppCol})`, feedback: `那是 ${base === 0 ? "1" : "0"} 基编号下的结果！看清当前设定是「从 ${base} 开始编号」哦！` },
              { label: `(i = ${row + 1}, j = ${col})`, feedback: `字号多加了 1，用最小盘块号代进去检验一下首行号吧！` },
            ],
          ),
        },
        sceneState: {
          headline: `步骤 1 · 位示图双向换算（W=${W}，${base}-based）`,
          formula: base === 0 ? `i=⌊${b}/${W}⌋=${row}, j=${b}%${W}=${col} ⇔ b=${row}×${W}+${col}=${checkBack}` : `i=⌊(${b}-1)/${W}⌋+1=${row}, j=(${b}-1)%${W}+1=${col} ⇔ b=(${row}-1)×${W}+${col}=${checkBack}`,
          cells: [
            { label: "机器字长 W", value: `${W} bit`, sub: "每行盘块数", tone: "normal" },
            { label: "起始编号", value: `${base}-based`, sub: `首块=${base}`, tone: "accent" },
            { label: "字号 i (行)", value: `${row}`, sub: "目标字索引", tone: "active" },
            { label: "位号 j (列)", value: `${col}`, sub: `逆算 b=${checkBack}`, tone: "ok" },
          ],
          metrics: [
            { k: "盘块号 b", v: String(b) },
            { k: "目标坐标", v: `(i=${row}, j=${col})` },
            { k: "对比反基坐标", v: `(${oppRow}, ${oppCol})` },
            { k: "单块开销", v: "1 bit / 盘块" },
          ],
          invariant: `双向互逆校验通过：coord(${b}) = (${row},${col}) → block = ${checkBack}`,
        },
      },
      {
        id: "os31-s1",
        index: 1,
        operatorCall: `bitmap.sizeEstimate(diskGB=32, blockKB=4)`,
        focusLabel: `位示图空间极省：32GB 磁盘（4KB/块）共 8M 块，位示图仅占 1MB`,
        focusIds: ["bm-size"],
        kidAction: `用 1 个比特管 1 个 4KB 的大盘块，比例是 1 : 32768！哪怕 32GB 的大硬盘，整张位示图也才 1MB，轻松常驻内存，找连续空闲块飞快！`,
        kidWhy: `位示图最大的优点是容易找到连续的空闲磁盘块，且内存占用小；缺点是超大型文件系统（PB 级）位示图也会变大！`,
        formalAction: `设磁盘容量 32GB、块大小 4KB：总盘块数 = 32GB / 4KB = 8M 块，位示图仅需 8M bit = 1MB（占 256 个 4KB 盘块），可直接常驻内存高速检索。`,
        formalWhy: `408 常见计算：位示图所占字节数 = 总盘块数 / 8；位示图所占字数 = 总盘块数 / 机器字长 W。`,
        analogyBoundary: null,
        sceneState: {
          headline: `步骤 2 · 位示图存储开销与连续空闲检索优势`,
          formula: `32GB / 4KB = 8M 块 → 位示图 = 8M bit = 1 MB（仅占 0.003%）`,
          cells: [
            { label: "总盘块数", value: "8M 块", sub: "32GB ÷ 4KB", tone: "normal" },
            { label: "位示图大小", value: "1 MB", sub: "8M bit ÷ 8", tone: "ok" },
            { label: "连续块检索", value: "极易", sub: "找连续 0 比特", tone: "active" },
            { label: "占磁盘比例", value: "0.003%", sub: "1 / 32768", tone: "accent" },
          ],
          metrics: [
            { k: "每字节管块数", v: "8 盘块" },
            { k: "每字管块数", v: `${W} 盘块` },
            { k: "核心优势", v: "易找连续空闲块" },
            { k: "大盘替代方案", v: "UNIX 成组链接法" },
          ],
          invariant: `位示图压缩比恒为 1 : (8 × 盘块字节数)`,
        },
      },
      {
        id: "os31-s2",
        index: 2,
        operatorCall: `unix.groupLink(stackCap=100, boundary="pop-last & push-full")`,
        focusLabel: `UNIX 成组链接法：超级块栈 S.n=1 时先读入下组再分配；S.n=100 时先写出到新归还块`,
        focusIds: ["group-link"],
        kidAction: `UNIX 把空闲盘块每 100 个打成一包，最上面一包放在内存超级块里！平时借盘块直接从栈顶拿（0 次盘 I/O）；拿到只剩最后 1 个（栈底链块）时，先把里面藏的下一包 100 个号读进超级块，再把这最后 1 块借出去！`,
        kidWhy: `还盘块正好反过来：超级块塞满 100 个后，再来 1 个归还块，就把超级块里这 100 个号整包写进新归还块当链块，超级块清空只记这 1 个新链块号！`,
        formalAction: `成组链接法（UNIX）在内存超级块维护空闲块数 S.n 与栈 S.free[]：① 分配时若 S.n > 1 直接弹出；若 S.n == 1（最后一块为下组索引块），先读入该块内容覆盖超级块栈，再分配该块（若为 0 则无空闲块）。② 回收时若 S.n == 100（栈满），将当前栈写入待回收块，置 S.n = 1 且 S.free[0] = 该块号。`,
        formalWhy: `408 必考：成组链接法兼顾了「批量分配回收极快（绝大多数操作 0 次读盘）」与「适配超大磁盘（无需整张位示图常驻内存）」，仅边界每 100 次触发 1 次盘 I/O！`,
        analogyBoundary: null,
        sceneState: {
          headline: `步骤 3 · UNIX 成组链接法超级块栈临界切换`,
          formula: `分配(S.n=1): 读链块入栈 → 分配该块 | 回收(S.n=100): 写栈入归还块 → S.n=1`,
          flow: [
            { id: "g1", label: "常规分配/回收", sub: "1<S.n<100 (0次I/O)", tone: "ok" },
            { id: "g2", label: "栈空临界 S.n=1", sub: "读链块→加载下组", tone: "alert" },
            { id: "g3", label: "栈满临界 S.n=100", sub: "写栈入新块→S.n=1", tone: "accent" },
            { id: "g4", label: "组尾哨兵 0", sub: "代表全盘已耗尽", tone: "normal" },
          ],
          metrics: [
            { k: "常规操作 I/O", v: "0 次 (内存栈)" },
            { k: "临界 I/O 频率", v: "每 100 块 1 次" },
            { k: "空闲栈结构", v: "LIFO 栈 + 链块" },
            { k: "适用场景", v: "大型文件系统" },
          ],
          invariant: `成组链接法不变式：S.free[0] 永远指向下一空闲组首块（或为 0 表尾）`,
        },
      },
    ];
  },
});

const LAB_32_DISK_BUFFER_SPOOLING = makeLab({
  id: "os-lab-32",
  title: "磁盘调度（FCFS/SSTF/SCAN/C-SCAN）寻道距离、单双缓冲与 SPOOLing",
  subject: "OS",
  family: "os-fs-disk",
  difficulty: "408 I/O 管理压轴 · 第 5 章",
  examLinkLabel: "磁盘调度寻道和、单缓冲 max(C,T)+M vs 双缓冲 max(C+M,T) 与 SPOOLing",
  knowledgeId: "os.io.disk_buffer_spooling",
  prerequisites: ["磁盘磁道与寻道时间", "I/O 并行与流水线"],
  learningGoal:
    "切换四种磁盘调度算法与磁头起始位置，精确算出磁头移动轨迹与总寻道磁道数；并对比单缓冲与双缓冲每块处理耗时公式，理解 SPOOLing 如何把独占打印机变身共享虚拟设备。",
  zeroIntro: {
    terms: ["FCFS / SSTF / SCAN(电梯) / C-SCAN", "单缓冲 max(C,T)+M vs 双缓冲 max(C+M,T)", "SPOOLing 假脱机系统（输入井/输出井）"],
    prereq: "磁头找磁道像电梯接人：FCFS 谁先按接谁来回跑；SSTF 专接离得最近的（但可能饿死顶楼）；SCAN 一路往上接到底再调头往下！",
    whyUse: "磁盘寻道距离计算、单双缓冲耗时公式、以及 SPOOLing 的组成与本质，几乎打包了 408 第五章 I/O 管理 80% 以上的考分！",
  },
  summaryKid:
    "电梯算法 SCAN 顺路扫楼既不饿死人又省路程；双缓冲让“读盘”和“把数据搬给 CPU 算”同时并行，比单缓冲省下搬运时间；SPOOLing 则用硬盘当超大候诊厅，让多个人同时把文件发给同一台打印机！",
  summaryFormal:
    "精确仿真 FCFS/SSTF/SCAN/C-SCAN 磁头寻道序列与平均寻道长度，推演单/双缓冲稳态处理周期公式，并梳理 SPOOLing 虚拟设备映射架构。",
  controls: [
    {
      id: "schedAlgo",
      label: "磁盘调度算法（初始向磁道增大方向）",
      kind: "select",
      options: [
        { value: "fcfs", label: "FCFS（先来先服务）" },
        { value: "sstf", label: "SSTF（最短寻道时间优先）" },
        { value: "scan", label: "SCAN / LOOK（电梯扫描）" },
        { value: "cscan", label: "C-SCAN / C-LOOK（循环扫描）" },
      ],
      defaultValue: "scan",
    },
    { id: "startTrack", label: "磁头初始磁道号", kind: "range", min: 40, max: 120, step: 10, defaultValue: 100 },
    {
      id: "bufMode",
      label: "I/O 缓冲模式对比",
      kind: "select",
      options: [
        { value: "single", label: "单缓冲：max(C, T) + M" },
        { value: "double", label: "双缓冲：max(C + M, T)" },
      ],
      defaultValue: "double",
    },
  ],
  buildSteps(inputs): LessonStep[] {
    const schedAlgo = String(inputs.schedAlgo ?? "scan");
    const startTrack = Number(inputs.startTrack ?? 100);
    const bufMode = String(inputs.bufMode ?? "double");

    const requests = [55, 58, 39, 18, 90, 160, 150, 38, 184];

    const runDisk = (algo: string): { order: number[]; totalDist: number } => {
      const order: number[] = [];
      let cur = startTrack;
      let totalDist = 0;
      if (algo === "fcfs") {
        for (const r of requests) {
          totalDist += Math.abs(r - cur);
          cur = r;
          order.push(r);
        }
      } else if (algo === "sstf") {
        const rem = [...requests];
        while (rem.length > 0) {
          let bestIdx = 0;
          for (let i = 1; i < rem.length; i++) {
            if (Math.abs(rem[i] - cur) < Math.abs(rem[bestIdx] - cur)) bestIdx = i;
          }
          const next = rem.splice(bestIdx, 1)[0];
          totalDist += Math.abs(next - cur);
          cur = next;
          order.push(next);
        }
      } else if (algo === "scan") {
        // LOOK / 408-style elevator: go up to max request >= start, then reverse down
        const up = requests.filter((r) => r >= startTrack).sort((a, b) => a - b);
        const down = requests.filter((r) => r < startTrack).sort((a, b) => b - a);
        for (const r of [...up, ...down]) {
          totalDist += Math.abs(r - cur);
          cur = r;
          order.push(r);
        }
      } else {
        // C-SCAN / C-LOOK: go up to max request >= start, jump to min request < start, go up
        const up = requests.filter((r) => r >= startTrack).sort((a, b) => a - b);
        const low = requests.filter((r) => r < startTrack).sort((a, b) => a - b);
        for (const r of [...up, ...low]) {
          totalDist += Math.abs(r - cur);
          cur = r;
          order.push(r);
        }
      }
      return { order, totalDist };
    };

    const res = runDisk(schedAlgo);
    const fcfsRes = runDisk("fcfs");
    const sstfRes = runDisk("sstf");
    const scanRes = runDisk("scan");
    const avgDist = (res.totalDist / requests.length).toFixed(1);

    const algoNames: Record<string, string> = {
      fcfs: "FCFS",
      sstf: "SSTF",
      scan: "SCAN(电梯)",
      cscan: "C-SCAN(循环)",
    };

    // Single vs Double Buffer: T=10ms (disk->buf), M=2ms (buf->user), C=6ms (CPU)
    const T = 10;
    const M = 2;
    const C = 6;
    const tSingle = Math.max(C, T) + M; // 12ms
    const tDouble = Math.max(C + M, T); // 10ms
    const curBufTime = bufMode === "single" ? tSingle : tDouble;

    return [
      {
        id: "os32-s0",
        index: 0,
        operatorCall: `disk.schedule(algo="${schedAlgo}", start=${startTrack})`,
        focusLabel: `${algoNames[schedAlgo]}（始于 ${startTrack}）：总寻道 ${res.totalDist} 磁道，平均 ${avgDist} 磁道`,
        focusIds: ["disk-seek"],
        kidAction: `磁头从 ${startTrack} 号磁道出发，按「${algoNames[schedAlgo]}」依次访问 [${res.order.join(" → ")}]，全程一共跑了 ${res.totalDist} 条磁道（平均每次 ${avgDist} 条）！`,
        kidWhy: `对比一下：FCFS 来回折返跑了 ${fcfsRes.totalDist} 条，SSTF 仅跑 ${sstfRes.totalDist} 条（但可能饿死边缘请求），电梯 SCAN 跑 ${scanRes.totalDist} 条既高效又不饿死！`,
        formalAction: `请求序列 [${requests.join(",")}]，磁头初始位于 ${startTrack} 且向磁道号增加方向移动（无更远请求时折返，即 408 常见 LOOK/电梯口径）。${algoNames[schedAlgo]} 服务顺序为 ${res.order.join("→")}，总移动磁道数 = ${res.totalDist}，平均寻道长度 = ${avgDist}。`,
        formalWhy: `408 审题必看：① 磁头初始移动方向（递增还是递减）；② SCAN/C-SCAN 是否要求先走到柱面端点（如 0 或 199）再折返（标准 SCAN 到端点，LOOK 到最远请求即折返）！`,
        analogyBoundary: {
          whereItBreaks: "磁盘总访问时间 = 寻道时间 + 旋转延迟（约半圈）+ 传输时间；磁盘调度算法只能优化「寻道时间」，无法减少旋转延迟！",
          examTruth: "缩短旋转延迟靠「扇区交替编号」与「柱面错位命名」，而磁盘调度只优化寻道时间！",
        },
        prompt: {
          question: `磁头从 ${startTrack} 号磁道出发（向增大方向，到最远请求折返），采用 ${algoNames[schedAlgo]} 服务 [${requests.join(",")}] 的总移动磁道数是？`,
          ungraded: true,
          choices: uniqueChoices(
            "os32-seek",
            `${res.totalDist} 磁道（均值 ${avgDist}）`,
            `算得滴水不漏！顺序 ${startTrack} → ${res.order.join(" → ")}，累计移动 ${res.totalDist} 磁道！`,
            [
              { label: `${fcfsRes.totalDist} 磁道`, feedback: `那是 FCFS 的寻道距离，当前选择的是 ${algoNames[schedAlgo]} 哦！` },
              { label: `${res.totalDist + 30} 磁道`, feedback: `把每一步的 |下个磁道 - 当前磁道| 逐段相加再核对一遍！` },
            ],
          ),
        },
        sceneState: {
          headline: `步骤 1 · ${algoNames[schedAlgo]} 磁头寻道轨迹（始于 ${startTrack}）`,
          formula: `${startTrack} → ${res.order.join(" → ")} | 总计 ${res.totalDist} 磁道`,
          cells: res.order.slice(0, 5).map((r, i) => ({
            label: `第 ${i + 1} 站`,
            value: `道 ${r}`,
            sub: `移 ${Math.abs(r - (i === 0 ? startTrack : res.order[i - 1]))}`,
            tone: "active",
          })),
          row2: res.order.slice(5).map((r, i) => ({
            label: `第 ${i + 6} 站`,
            value: `道 ${r}`,
            sub: `移 ${Math.abs(r - res.order[i + 4])}`,
            tone: "accent",
          })),
          metrics: [
            { k: "当前算法", v: algoNames[schedAlgo] },
            { k: "总寻道距离", v: `${res.totalDist} 道` },
            { k: "平均寻道长", v: `${avgDist} 道` },
            { k: "FCFS 基准", v: `${fcfsRes.totalDist} 道` },
          ],
          invariant: `寻道距离恒为各相邻访问磁道差的绝对值之和 = ${res.totalDist}`,
        },
      },
      {
        id: "os32-s1",
        index: 1,
        operatorCall: `io.bufferCycle(mode="${bufMode}", T=${T}, M=${M}, C=${C})`,
        focusLabel: `稳态每块耗时：单缓冲 max(${C},${T})+${M}=${tSingle}ms vs 双缓冲 max(${C}+${M},${T})=${tDouble}ms`,
        focusIds: ["io-buf"],
        kidAction: `读盘入缓冲要 T=${T}ms，从缓冲搬给用户要 M=${M}ms，CPU 算完要 C=${C}ms。单缓冲只有 1 个碗，搬菜(M)时磁盘和 CPU 都得干等，每块花 ${tSingle}ms；双缓冲有两个碗轮流盛菜，搬菜(M)也能和读盘(T)并行，每块降到 ${tDouble}ms！`,
        kidWhy: `单缓冲里「缓冲满→搬到用户区(M)」是串行瓶颈；双缓冲用两块交替工作，把 M 藏进了并行时间里！`,
        formalAction: `设 T=${T}ms、M=${M}ms、C=${C}ms：单缓冲稳态每块耗时 = max(C, T) + M = ${tSingle}ms；双缓冲稳态每块耗时 = max(C + M, T) = ${tDouble}ms。当前选中「${bufMode === "single" ? "单缓冲" : "双缓冲"}」每块耗时 ${curBufTime}ms。`,
        formalWhy: `408 必背双公式：单缓冲 max(C,T)+M，双缓冲 max(C+M,T)！（注意：若求 N 块总时间，需加上首块装入或尾块处理的边界项，稳态吞吐按每块公式算！）`,
        analogyBoundary: null,
        sceneState: {
          headline: `步骤 2 · 单缓冲 vs 双缓冲稳态每块耗时推演（T=${T}, M=${M}, C=${C}）`,
          formula: `单缓冲 = max(${C},${T})+${M} = ${tSingle}ms | 双缓冲 = max(${C}+${M},${T}) = ${tDouble}ms`,
          bars:
            bufMode === "single"
              ? [
                  { label: `读盘 T(${T})`, start: 0, end: 10, lane: 0, tone: "active" },
                  { label: `搬M`, start: 10, end: 12, lane: 0, tone: "alert" },
                  { label: `CPU C(${C})`, start: 12, end: 18, lane: 1, tone: "ok" },
                  { label: `下块 T(${T})`, start: 12, end: 22, lane: 0, tone: "active" },
                  { label: `搬M`, start: 22, end: 24, lane: 0, tone: "alert" },
                ]
              : [
                  { label: `Buf1 读T(${T})`, start: 0, end: 10, lane: 0, tone: "active" },
                  { label: `Buf2 读T(${T})`, start: 10, end: 20, lane: 0, tone: "accent" },
                  { label: `M+C(${M + C})`, start: 10, end: 18, lane: 1, tone: "ok" },
                  { label: `Buf1 读T(${T})`, start: 20, end: 30, lane: 0, tone: "active" },
                  { label: `M+C(${M + C})`, start: 20, end: 28, lane: 1, tone: "ok" },
                ],
          maxTime: bufMode === "single" ? 26 : 32,
          metrics: [
            { k: "单缓冲周期", v: `${tSingle} ms/块` },
            { k: "双缓冲周期", v: `${tDouble} ms/块` },
            { k: "当前模式", v: bufMode === "single" ? "单缓冲" : "双缓冲" },
            { k: "双缓冲收益", v: `每块省 ${tSingle - tDouble} ms` },
          ],
          invariant: `双缓冲并行优势：max(C+M, T) ≤ max(C, T) + M 恒成立`,
        },
      },
      {
        id: "os32-s2",
        index: 2,
        operatorCall: `io.spooling(device="Printer", mode="virtual-shared")`,
        focusLabel: `SPOOLing 假脱机系统：靠磁盘输入/输出井将独占慢速打印机改造为共享虚拟设备`,
        focusIds: ["spooling-arch"],
        kidAction: `全班 10 个人都要用同一台慢吞吞的打印机，SPOOLing 在高速硬盘上挖了一口「输出井」：大家把作业秒速扔进井里就去干别的，后台输出进程再慢慢排着队送到打印机打印！`,
        kidWhy: `从每个用户的视角看，仿佛自己独占了一台超快的虚拟打印机，这就是「用高速磁盘空间换取独占设备并行时间」的魔法！`,
        formalAction: `SPOOLing（假脱机技术）由磁盘上的「输入井/输出井」、内存中的「输入/输出缓冲区」及「输入/输出进程」组成。前提条件是必须支持多道程序并发，核心本质是将物理独占设备虚拟化为逻辑共享设备。`,
        formalWhy: `408 必考细节：① 输入井/输出井位于磁盘（外存）而非内存；② 必须在多道程序环境下才能实现（单道系统无法同时运行用户进程与输出进程）！`,
        analogyBoundary: null,
        sceneState: {
          headline: `步骤 3 · SPOOLing 假脱机系统（共享打印机架构）`,
          formula: `用户进程 → 内存输出缓冲 → 磁盘输出井（外存）→ 输出进程 → 物理打印机`,
          flow: [
            { id: "sp1", label: "多用户进程", sub: "高速提交打印", tone: "active" },
            { id: "sp2", label: "磁盘输出井", sub: "外存队列暂存", tone: "accent" },
            { id: "sp3", label: "输出进程", sub: "后台异步搬运", tone: "normal" },
            { id: "sp4", label: "物理打印机", sub: "独占→逻辑共享", tone: "ok" },
          ],
          metrics: [
            { k: "输入/输出井位置", v: "磁盘 (外存)" },
            { k: "运行前提", v: "多道程序并发" },
            { k: "设备改造", v: "独占 → 虚拟共享" },
            { k: "核心思想", v: "空间换时间" },
          ],
          invariant: `SPOOLing 三大特征：提高 I/O 速度、改造独占为共享、实现虚拟设备功能`,
        },
      },
    ];
  },
});

export const OS_LABS_BATCH_2: InteractiveLesson[] = [
  LAB_20_DYNAMIC_PARTITION,
  LAB_21_PAGING_EAT,
  LAB_22_MULTILEVEL_PT,
  LAB_23_SEGMENT_SEGPAGE,
  LAB_24_OPT_FIFO_BELADY,
  LAB_25_LRU_CLOCK,
  LAB_26_ENHANCED_CLOCK_WS,
  LAB_27_FILE_ALLOC,
  LAB_28_UNIX_INODE,
  LAB_29_FCB_OPEN_PATH,
  LAB_30_HARD_SOFT_LINK,
  LAB_31_BITMAP_GROUP_LINK,
  LAB_32_DISK_BUFFER_SPOOLING,
];
