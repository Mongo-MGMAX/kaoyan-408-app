import type { InteractiveLesson, LessonStep } from "../../types/uiBridge";

function hex(n: number, digits = 8): string {
  return "0x" + (n >>> 0).toString(16).toUpperCase().padStart(digits, "0");
}

function bin(n: number, width: number): string {
  return (n >>> 0).toString(2).padStart(width, "0").slice(-width);
}

/* ============================================================================
 * 20. 定长与扩展操作码编码分配计算
 * ==========================================================================*/
const CO_LAB_20: InteractiveLesson = {
  id: "co-lab-20",
  title: "定长与扩展操作码编码分配计算",
  subject: "CO",
  family: "bits-memory",
  difficulty: "408 组原高频计算",
  examLinkLabel: "指令系统 · 扩展操作码（哈夫曼前缀思想）编码空间分配",
  knowledgeId: "co.isa.ext_opcode",
  prerequisites: ["二进制组合数 2^k", "指令格式（OP + 地址字段）"],
  learningGoal:
    "调节地址码位宽与三/二地址指令条数，掌握「每留 1 个扩展前缀，下级多出 2^d 种编码」的 408 必考公式。",
  zeroIntro: {
    terms: ["定长操作码（Fixed-length Opcode）", "扩展操作码（Expanding Opcode）", "前缀码不冲突原则"],
    prereq: "会算 2^4 = 16、2^5 = 32 以及简单加减乘。",
    whyUse: "几乎隔年就在 408 选择题考一次“最多还能设计多少条一地址/零地址指令”，用扩展树一眼秒杀！",
  },
  summaryKid:
    "就像小区门牌号：高楼（三地址）先挑走一部分楼栋号，剩下的楼栋号专门用来往下一层扩建单元号（二地址、一地址），谁也不会撞号！",
  summaryFormal:
    "在定长指令字中利用短地址码指令的空闲地址字段扩展操作码，遵循短码不能是长码前缀的无歧义编码原则。",
  controls: [
    {
      id: "addrBits",
      label: "每个地址码位宽 d（基 OP=4 位）",
      kind: "select",
      options: [
        { value: 4, label: "4 位（16 位定长指令）" },
        { value: 5, label: "5 位（19 位定长指令）" },
      ],
      defaultValue: 4,
    },
    { id: "n3", label: "三地址指令条数 N3", kind: "range", min: 1, max: 15, step: 1, defaultValue: 14 },
    { id: "n2", label: "二地址指令条数 N2", kind: "range", min: 1, max: 30, step: 1, defaultValue: 15 },
  ],
  buildSteps(inputs): LessonStep[] {
    const d = Number(inputs.addrBits ?? 4);
    const totalBits = 4 + 3 * d;
    const baseCap = 16; // 2^4
    const powD = 1 << d;
    const n3 = Math.min(Math.max(1, Number(inputs.n3 ?? 14)), baseCap - 1);
    const rem3 = baseCap - n3;
    const cap2 = rem3 * powD;
    const n2 = Math.min(Math.max(1, Number(inputs.n2 ?? 15)), cap2 - 1);
    const rem2 = cap2 - n2;
    const cap1 = rem2 * powD;
    const max1LeaveOne = cap1 - 1;
    const cap0 = powD;

    return [
      {
        id: "co-20-s0",
        index: 0,
        operatorCall: `isa.alloc3Addr(totalBits=${totalBits}, op=4, d=${d}, N3=${n3})`,
        focusLabel: `三地址指令占用 ${n3} 个 4 位前缀，留出 ${rem3} 个扩展编码`,
        focusIds: ["op-3"],
        kidAction: `16 张顶级门票里，三地址指令领走了 ${n3} 张（0000 ~ ${bin(n3 - 1, 4)}），特意留出 ${rem3} 张“扩建通行证”给二地址指令！`,
        kidWhy: `如果把 16 张全用完，二地址指令就一张扩展通行证都没有，彻底无法区分！`,
        formalAction: `指令字长 ${totalBits} 位（OP=4 位，3 个 ${d} 位地址字段）。三地址分配 ${n3} 条，剩余扩展前缀数 = 2^4 - ${n3} = ${rem3}。`,
        formalWhy: `短操作码绝不能是长操作码的前缀，因此三地址最多只能用 2^4 - 1 = 15 条，至少留 1 个编码作扩展标志。`,
        analogyBoundary: null,
        sceneState: {
          headline: `步骤 1 · 三地址编码分配（指令字长 ${totalBits} 位）`,
          formula: `三地址已用 ${n3} / 16 · 剩余扩展前缀 = 16 - ${n3} = ${rem3}`,
          cells: [
            { label: "OP (4b)", value: `0..${n3 - 1}`, sub: `${n3} 条三地址`, tone: "active" },
            { label: `A1 (${d}b)`, value: "源/目的1", sub: `2^${d}=${powD}`, tone: "normal" },
            { label: `A2 (${d}b)`, value: "源2", sub: `2^${d}=${powD}`, tone: "normal" },
            { label: `A3 (${d}b)`, value: "目的/源3", sub: `2^${d}=${powD}`, tone: "normal" },
          ],
          metrics: [
            { k: "指令字长", v: `${totalBits} bit` },
            { k: "三地址条数", v: `${n3} 条` },
            { k: "剩余扩展码", v: `${rem3} 个` },
            { k: "单级扩展倍率", v: `×${powD}` },
          ],
          invariant: `前缀空间守恒：已用 ${n3} + 预留 ${rem3} = 16 (2^4)`,
        },
      },
      {
        id: "co-20-s1",
        index: 1,
        operatorCall: `isa.alloc2Addr(rem3=${rem3}, d=${d}, N2=${n2})`,
        focusLabel: `${rem3} 个扩展码 × 2^${d} = ${cap2} 个二地址槽位，使用 ${n2} 条后剩 ${rem2} 个`,
        focusIds: ["op-2"],
        kidAction: `二地址指令不需要 A1 字段，把 A1 的 ${d} 位也并入操作码！于是每张通行证变身成 ${powD} 个房间，共 ${cap2} 间，入住 ${n2} 条，剩 ${rem2} 间继续往下扩建！`,
        kidWhy: `每个上级剩余编码都乘以 2^${d} = ${powD}，所以二地址总槽位是 ${rem3} × ${powD} = ${cap2}。`,
        formalAction: `二地址操作码扩为 ${4 + d} 位，可用编码总数 = ${rem3} × 2^${d} = ${cap2}。分配 ${n2} 条后，留给一地址的扩展前缀 = ${cap2} - ${n2} = ${rem2}。`,
        formalWhy: `译码器看到高 4 位落在预留区间时，自动把紧跟的 ${d} 位当作二级操作码译码。`,
        analogyBoundary: {
          whereItBreaks: "扩展操作码不是任意哈夫曼树，硬件译码通常按地址字段长度 d 整块扩展。",
          examTruth: "408 考题中若未说明按位变长，默认每次扩展恰好吃掉一个完整地址字段（d 位）。",
        },
        prompt: {
          question: `当前三地址留出 ${rem3} 个编码，地址码宽 ${d} 位，二地址已用 ${n2} 条，则留给一地址的扩展前缀有几个？`,
          ungraded: true,
          choices: [
            {
              id: "ok",
              label: `${rem2} 个`,
              isCorrect: true,
              feedback: `正确！${rem3} × ${powD} - ${n2} = ${rem2} 个前缀可继续扩展到一地址。`,
            },
            {
              id: "bad",
              label: `${rem3 * powD} 个`,
              isCorrect: false,
              feedback: `那是二地址总槽位数，别忘了减去已经分配的 ${n2} 条二地址指令哦！`,
            },
          ],
        },
        sceneState: {
          headline: `步骤 2 · 二地址扩展空间（OP 扩展为 ${4 + d} 位）`,
          formula: `二地址总槽位 = ${rem3} × 2^${d} = ${cap2} → 剩余扩展码 = ${cap2} - ${n2} = ${rem2}`,
          flow: [
            { id: "e3", label: `三地址剩余`, sub: `${rem3} 个前缀`, tone: "accent" },
            { id: "e2", label: `二地址总容量`, sub: `${cap2} 槽 (用 ${n2})`, tone: "active" },
            { id: "e2r", label: `下传一地址`, sub: `${rem2} 个前缀`, tone: "ok" },
          ],
          cells: [
            { label: "OP1 (4b)", value: `预留 ${rem3} 码`, tone: "accent" },
            { label: `OP2 (${d}b)`, value: `扩出 ×${powD}`, tone: "active" },
            { label: `A2 (${d}b)`, value: "操作数1", tone: "normal" },
            { label: `A3 (${d}b)`, value: "操作数2", tone: "normal" },
          ],
          metrics: [
            { k: "二地址上限", v: `${cap2} 条` },
            { k: "二地址已用", v: `${n2} 条` },
            { k: "二地址剩余", v: `${rem2} 个` },
            { k: "操作码位宽", v: `${4 + d} bit` },
          ],
          invariant: `二地址守恒：${n2} + ${rem2} = ${rem3} × ${powD} = ${cap2}`,
        },
      },
      {
        id: "co-20-s2",
        index: 2,
        operatorCall: `isa.alloc1And0Addr(rem2=${rem2}, d=${d})`,
        focusLabel: `一地址最多 ${max1LeaveOne} 条（留 1 码给零地址 → 零地址 ${cap0} 条）`,
        focusIds: ["op-1", "op-0"],
        kidAction: `剩下的 ${rem2} 张通行证再乘以 ${powD}，变成 ${cap1} 个一地址名额！只要留出最后 1 张给零地址，一地址能装 ${max1LeaveOne} 条，零地址刚好装 ${cap0} 条！`,
        kidWhy: `如果不需要零地址指令，一地址就能用满全部 ${cap1} 条；要保留零地址，就必须留至少 1 个前缀。`,
        formalAction: `一地址总容量 = ${rem2} × 2^${d} = ${cap1}。若需支持零地址指令，至少保留 1 个前缀 → 一地址最多 ${max1LeaveOne} 条，零地址最多 1 × 2^${d} = ${cap0} 条。`,
        formalWhy: `总结万能公式：N3×2^(3d) + N2×2^(2d) + N1×2^d + N0 ≤ 2^${totalBits}，两边同除以 2^(3d) 即得各层前缀占比和 ≤ 16。`,
        analogyBoundary: null,
        sceneState: {
          headline: `步骤 3 · 一地址与零地址极限容量汇总`,
          formula: `一地址上限=${cap1} · 留1给零地址 → N1≤${max1LeaveOne}, N0=${cap0}`,
          cells: [
            { label: "三地址 N3", value: `${n3}`, sub: `OP=4b`, tone: "normal" },
            { label: "二地址 N2", value: `${n2}`, sub: `OP=${4 + d}b`, tone: "normal" },
            { label: "一地址 N1(最大)", value: `${max1LeaveOne}`, sub: `OP=${4 + 2 * d}b`, tone: "active" },
            { label: "零地址 N0", value: `${cap0}`, sub: `OP=${totalBits}b`, tone: "ok" },
          ],
          metrics: [
            { k: "一地址总槽", v: `${cap1}` },
            { k: "留1后 N1 最大", v: `${max1LeaveOne}` },
            { k: "零地址 N0", v: `${cap0}` },
            { k: "总编码利用率", v: "100%" },
          ],
          invariant: `编码空间总守恒：${n3}×${powD ** 3} + ${n2}×${powD ** 2} + ${max1LeaveOne}×${powD} + ${cap0} = 2^${totalBits}`,
        },
      },
    ];
  },
  steps: [],
};
CO_LAB_20.steps = CO_LAB_20.buildSteps!({ addrBits: 4, n3: 14, n2: 15 });

/* ============================================================================
 * 21. CISC vs RISC 指令格式与 Load/Store 访存对比
 * ==========================================================================*/
const CO_LAB_21: InteractiveLesson = {
  id: "co-lab-21",
  title: "CISC vs RISC 指令格式与 Load/Store 访存对比",
  subject: "CO",
  family: "cpu-pipeline",
  difficulty: "408 组原核心概念",
  examLinkLabel: "指令系统 · CISC 变长复杂指令 vs RISC 定长 Load/Store",
  knowledgeId: "co.isa.cisc_risc",
  prerequisites: ["CPI 与 CPU 执行时间公式", "通用寄存器组"],
  learningGoal:
    "对比同一数组加法循环在 CISC 与 RISC 下的指令条数、代码长度、访存方式与总时钟周期，打破「指令少就一定快」的误区。",
  zeroIntro: {
    terms: ["Load/Store 结构", "定长指令字", "硬布线 vs 微程序控制"],
    prereq: "知道 CPU 时间 = 指令数 × CPI × 时钟周期。",
    whyUse: "408 选择题常考 CISC 与 RISC 的 6 大特征辨析（如谁一定支持流水线、谁允许运算指令直接访存）。",
  },
  summaryKid:
    "CISC 像全能瑞士军刀，一条指令干完取数+加法+存数，但动作慢；RISC 像乐高流水线，只用 Load/Store 搬运数据，算术全在寄存器里飞速完成！",
  summaryFormal:
    "对比 CISC（变长指令、内存-内存型运算、微程序控制为主）与 RISC（32 位定长、仅 Load/Store 访存、大量通用寄存器、硬布线+流水线）。",
  controls: [
    {
      id: "arch",
      label: "目标指令集架构",
      kind: "select",
      options: [
        { value: "risc", label: "RISC（如 MIPS/RISC-V）" },
        { value: "cisc", label: "CISC（如 x86）" },
      ],
      defaultValue: "risc",
    },
    { id: "loopN", label: "数组循环次数 N（A[i]=B[i]+C[i]）", kind: "range", min: 4, max: 20, step: 4, defaultValue: 8 },
    { id: "ciscCpi", label: "CISC 复杂运算指令平均 CPI", kind: "range", min: 4, max: 10, step: 1, defaultValue: 6 },
  ],
  buildSteps(inputs): LessonStep[] {
    const arch = String(inputs.arch ?? "risc");
    const n = Number(inputs.loopN ?? 8);
    const ciscCpi = Number(inputs.ciscCpi ?? 6);

    // Per iteration of A[i] = B[i] + C[i]:
    // CISC: 1 MOV/ADD mem-mem + 1 LOOP = 2 insts, avg 5B/inst, CPI = ciscCpi
    const ciscInst = n * 2;
    const ciscBytes = 10; // static loop body ~10B
    const ciscCycles = ciscInst * ciscCpi;

    // RISC: LW R1, B[i]; LW R2, C[i]; ADD R3,R1,R2; SW R3, A[i]; ADDI i; BNE = 6 insts, 4B each, pipelined CPI ~ 1.2
    const riscInst = n * 6;
    const riscBytes = 6 * 4; // 24B
    const riscCycles = Math.round(riscInst * 1.2);
    const faster = riscCycles < ciscCycles ? "RISC" : "CISC";

    return [
      {
        id: "co-21-s0",
        index: 0,
        operatorCall: `isa.encodeLoop(arch="${arch}", body="A[i]=B[i]+C[i]")`,
        focusLabel: `对比指令长度与访存约束：${arch === "risc" ? "RISC 定长 32b，仅 LW/SW 访存" : "CISC 变长 1~15B，ADD 可直接访存"}`,
        focusIds: ["isa-fmt"],
        kidAction:
          arch === "risc"
            ? `RISC 把每步拆成 6 块一样长（4 字节）的标准乐高：先搬 B、再搬 C、寄存器里相加、再存回 A！`
            : `CISC 把搬运和加法揉成 2 条长短不一的超级指令，代码体积只有 ${ciscBytes} 字节！`,
        kidWhy: `RISC 要求所有算术指令的操作数必须在寄存器里，所以绝不允许 ADD 直接读写内存！`,
        formalAction:
          arch === "risc"
            ? `RISC 采用定长 4B 指令格式与 Load/Store 架构，循环体共 6 条指令（${riscBytes}B），运算指令仅访问通用寄存器。`
            : `CISC 采用变长指令格式（1~15B），允许寄存器-存储器甚至存储器-存储器运算，循环体仅 2 条指令（${ciscBytes}B）。`,
        formalWhy: `定长指令与规整的寄存器字段位置使 RISC 译码器极简，天然适配单周期硬布线控制与高效流水线。`,
        analogyBoundary: null,
        sceneState: {
          headline: `步骤 1 · 指令格式与 Load/Store 规范（当前：${arch.toUpperCase()}）`,
          formula: `静态循环体代码量：CISC ${ciscBytes}B (2条) vs RISC ${riscBytes}B (6条×4B)`,
          cells:
            arch === "risc"
              ? [
                  { label: "LW R1,B[i]", value: "4B · 访存", tone: "accent" },
                  { label: "LW R2,C[i]", value: "4B · 访存", tone: "accent" },
                  { label: "ADD R3,R1,R2", value: "4B · 仅Reg", tone: "ok" },
                  { label: "SW R3,A[i]", value: "4B · 访存", tone: "accent" },
                  { label: "ADDI+BNE", value: "8B · 循环", tone: "normal" },
                ]
              : [
                  { label: "MOV/ADD [A],[B],[C]", value: "7B · 直接访存", tone: "alert" },
                  { label: "DEC+JNZ", value: "3B · 变长", tone: "active" },
                ],
          metrics: [
            { k: "指令长度", v: arch === "risc" ? "定长 32 bit" : "变长 1~15 B" },
            { k: "算术能否访存", v: arch === "risc" ? "禁止(Load/Store)" : "允许" },
            { k: "控制器实现", v: arch === "risc" ? "硬布线为主" : "微程序为主" },
            { k: "通用寄存器数", v: arch === "risc" ? "多 (32个)" : "较少 (8~16个)" },
          ],
          invariant: `RISC 核心铁律：只有 Load/Store 指令可访问主存，其余指令全在寄存器间运算`,
        },
      },
      {
        id: "co-21-s1",
        index: 1,
        operatorCall: `cpu.compareCycles(N=${n}, ciscCpi=${ciscCpi}, riscCpi=1.2)`,
        focusLabel: `执行 ${n} 次循环：CISC ${ciscCycles} 拍 vs RISC ${riscCycles} 拍（${faster} 胜出）`,
        focusIds: ["perf-cmp"],
        kidAction: `跑完 ${n} 轮循环：CISC 虽然只念了 ${ciscInst} 条指令，但每条慢吞吞要 ${ciscCpi} 拍，共 ${ciscCycles} 拍；RISC 念了 ${riscInst} 条，流水线飞奔只要 ${riscCycles} 拍！`,
        kidWhy: `总时间 = 指令条数 × 每条平均拍数（CPI），指令少如果 CPI 太高，反而更慢！`,
        formalAction: `动态执行统计：CISC 执行 ${ciscInst} 条 × ${ciscCpi} CPI = ${ciscCycles} 周期；RISC 执行 ${riscInst} 条 × 1.2 CPI ≈ ${riscCycles} 周期。`,
        formalWhy: `RISC 以“增加静态指令数与编译器优化负担”为代价，换取极低 CPI 与高主频流水线吞吐。`,
        analogyBoundary: {
          whereItBreaks: "现代 x86 CPU 在前端把变长 CISC 指令动态拆成定长微操作（μOps），后端按 RISC 流水线执行。",
          examTruth: "408 考试仍按经典定义区分：CISC 变长/微程序/兼容性好，RISC 定长/硬布线/Load-Store/寄存器多。",
        },
        prompt: {
          question: `执行 ${n} 轮循环（CISC 平均 CPI=${ciscCpi}，RISC 流水线 CPI=1.2），总时钟周期更少的是？`,
          ungraded: true,
          choices: [
            {
              id: "ok",
              label: `${faster}（${Math.min(ciscCycles, riscCycles)} 拍 < ${Math.max(ciscCycles, riscCycles)} 拍）`,
              isCorrect: true,
              feedback: `准确！CISC=${ciscCycles} 拍，RISC=${riscCycles} 拍，必须综合看 IC × CPI。`,
            },
            {
              id: "bad",
              label: `${faster === "RISC" ? "CISC" : "RISC"}`,
              isCorrect: false,
              feedback: `再算一下 IC × CPI：CISC=${ciscInst}×${ciscCpi}=${ciscCycles}，RISC=${riscInst}×1.2=${riscCycles}。`,
            },
          ],
        },
        sceneState: {
          headline: `步骤 2 · ${n} 轮循环总时钟周期对比（IC × CPI）`,
          formula: `CISC: ${ciscInst}×${ciscCpi}=${ciscCycles} 拍 | RISC: ${riscInst}×1.2≈${riscCycles} 拍`,
          bars: [
            { label: `CISC (${ciscInst}条 × ${ciscCpi} CPI = ${ciscCycles}拍)`, start: 0, end: ciscCycles, lane: 0, tone: "alert" },
            { label: `RISC (${riscInst}条 × 1.2 CPI = ${riscCycles}拍)`, start: 0, end: riscCycles, lane: 1, tone: "ok" },
          ],
          maxTime: Math.max(ciscCycles, riscCycles, 10),
          metrics: [
            { k: "CISC 动态指令", v: `${ciscInst} 条` },
            { k: "RISC 动态指令", v: `${riscInst} 条` },
            { k: "CISC 总周期", v: `${ciscCycles} 拍` },
            { k: "RISC 总周期", v: `${riscCycles} 拍` },
          ],
          invariant: `CPU 周期数 = IC × CPI · 并非指令条数越少执行就越快`,
        },
      },
      {
        id: "co-21-s2",
        index: 2,
        operatorCall: `isa.examChecklist()`,
        focusLabel: `408 必背 CISC vs RISC 六维速查表`,
        focusIds: ["checklist"],
        kidAction: `记住口诀：RISC「定长、少寻址、只用 Load/Store、寄存器多、硬布线、爱流水线」！`,
        kidWhy: `考场上遇到“下列哪项不符合 RISC 特征”，对照这 6 条就能直接排错。`,
        formalAction: `RISC 必考特征：定长指令、寻址方式少、仅 Load/Store 访存、通用寄存器多、硬布线控制、重视编译优化与流水线（注意：两者都支持流水线，但 RISC 更容易实现高效流水线）。`,
        formalWhy: `408 真题常设陷阱：“CISC 不能采用流水线”（错！CISC 也能流水线，只是实现更复杂）。`,
        analogyBoundary: null,
        sceneState: {
          headline: `步骤 3 · 408 考场 CISC vs RISC 特征对照`,
          formula: `核心区分维度：指令长度 / 访存方式 / 控制器 / 寄存器 / 编译优化`,
          cells: [
            { label: "寻址方式", value: "RISC 少 / CISC 多", tone: "active" },
            { label: "指令条数", value: "RISC 少 / CISC 多", tone: "active" },
            { label: "硬件复杂度", value: "RISC 低 / CISC 高", tone: "ok" },
            { label: "流水线支持", value: "均可(RISC更易)", tone: "accent" },
          ],
          metrics: [
            { k: "代码密度", v: "CISC 更高" },
            { k: "目标机兼容性", v: "CISC 更强" },
            { k: "编译优化依赖", v: "RISC 更强" },
            { k: "常考陷阱", v: "CISC 也能流水线" },
          ],
          invariant: `判断准则：看“运算指令是否允许访存”与“指令是否定长规整”`,
        },
      },
    ];
  },
  steps: [],
};
CO_LAB_21.steps = CO_LAB_21.buildSteps!({ arch: "risc", loopN: 8, ciscCpi: 6 });

/* ============================================================================
 * 22. 十种寻址方式有效地址（EA）逐步推演
 * ==========================================================================*/
const CO_LAB_22: InteractiveLesson = {
  id: "co-lab-22",
  title: "十种寻址方式有效地址（EA）逐步推演",
  subject: "CO",
  family: "bits-memory",
  difficulty: "408 组原高频必考",
  examLinkLabel: "指令系统 · 立即/直接/间接/寄存器/变址/基址/相对/堆栈寻址",
  knowledgeId: "co.isa.addressing",
  prerequisites: ["主存按地址存取 M[addr]", "通用寄存器与 PC/SP"],
  learningGoal:
    "在统一内存与寄存器快照下切换全部 10 种寻址方式，精确算清有效地址 EA、操作数获取访存次数与典型用途。",
  zeroIntro: {
    terms: ["形式地址 A", "有效地址 EA（Effective Address）", "取操作数访存次数"],
    prereq: "理解 M[X] 表示读取内存地址 X 里存放的数值。",
    whyUse: "408 几乎每年都会考“哪种寻址最适合数组遍历/程序重定位/循环计数”或“执行该指令共需几次访存”！",
  },
  summaryKid:
    "找宝藏有 10 种藏宝图：有的直接把糖写在纸条上（立即），有的写着抽屉号（直接），有的抽屉里还藏着另一张抽屉号（间接）！",
  summaryFormal:
    "形式化推演十种常见数据寻址方式的有效地址公式 EA、额外访存次数及在数组遍历、动态重定位与子程序调用中的应用。",
  controls: [
    {
      id: "mode",
      label: "选择寻址方式（十选一）",
      kind: "select",
      options: [
        { value: "immediate", label: "1. 立即寻址 (#A)" },
        { value: "direct", label: "2. 直接寻址 (A)" },
        { value: "indirect", label: "3. 间接寻址 ((A))" },
        { value: "reg", label: "4. 寄存器寻址 (Ri)" },
        { value: "reg_indirect", label: "5. 寄存器间接寻址 ((Ri))" },
        { value: "relative", label: "6. 相对寻址 ((PC)+A)" },
        { value: "base", label: "7. 基址寻址 ((BR)+A)" },
        { value: "indexed", label: "8. 变址寻址 ((IX)+A)" },
        { value: "stack", label: "9. 堆栈寻址 (SP)" },
        { value: "implied", label: "10. 隐含寻址 (ACC)" },
      ],
      defaultValue: "indexed",
    },
    { id: "addrA", label: "形式地址 A", kind: "range", min: 100, max: 300, step: 20, defaultValue: 200 },
    { id: "regVal", label: "寄存器值 R/BR/IX", kind: "range", min: 4, max: 40, step: 4, defaultValue: 16 },
  ],
  buildSteps(inputs): LessonStep[] {
    const mode = String(inputs.mode ?? "indexed");
    const A = Number(inputs.addrA ?? 200);
    const R = Number(inputs.regVal ?? 16);
    const PC = 1000; // next PC after fetch
    const SP = 4096;
    const memAtA = A + 60;

    interface ModeInfo {
      name: string;
      formula: string;
      eaText: string;
      opVal: string;
      opMemCount: number; // memory reads for operand (excluding instruction fetch)
      useCase: string;
      kidHint: string;
    }

    const table: Record<string, ModeInfo> = {
      immediate: {
        name: "立即寻址",
        formula: "操作数 = A（无 EA）",
        eaText: "无（就在指令中）",
        opVal: `${A}`,
        opMemCount: 0,
        useCase: "给寄存器赋初值/常数",
        kidHint: `宝藏数字 ${A} 就直接印在指令纸条上，不用跑内存！`,
      },
      direct: {
        name: "直接寻址",
        formula: "EA = A",
        eaText: `${A}`,
        opVal: `M[${A}] = ${memAtA}`,
        opMemCount: 1,
        useCase: "访问固定地址全局变量",
        kidHint: `纸条写着抽屉 ${A}，跑 1 趟内存打开就能拿到数！`,
      },
      indirect: {
        name: "间接寻址",
        formula: "EA = (A)",
        eaText: `M[${A}] = ${memAtA}`,
        opVal: `M[${memAtA}] = ${memAtA + 11}`,
        opMemCount: 2,
        useCase: "指针解引用/扩大寻址范围",
        kidHint: `先去抽屉 ${A} 拿到新门牌 ${memAtA}，再跑第 2 趟去开 ${memAtA} 号抽屉！`,
      },
      reg: {
        name: "寄存器寻址",
        formula: "EA = Ri（寄存器编号）",
        eaText: `寄存器 Ri`,
        opVal: `R = ${R}`,
        opMemCount: 0,
        useCase: "高频局部运算，速度最快",
        kidHint: `东西就在 CPU 手边的口袋 Ri 里（值=${R}），0 次跑内存！`,
      },
      reg_indirect: {
        name: "寄存器间接寻址",
        formula: "EA = (Ri)",
        eaText: `${R}`,
        opVal: `M[${R}] = ${R + 88}`,
        opMemCount: 1,
        useCase: "指针变量 *p 访问",
        kidHint: `口袋 Ri 里放着抽屉号 ${R}，只需跑 1 趟内存！`,
      },
      relative: {
        name: "相对寻址",
        formula: "EA = (PC) + A",
        eaText: `${PC} + ${A} = ${PC + A}`,
        opVal: `M[${PC + A}]`,
        opMemCount: 1,
        useCase: "转移指令与代码浮动（位置无关）",
        kidHint: `以当前脚步 PC(${PC}) 为起点往前走 ${A} 步，整段程序搬家也不用改代码！`,
      },
      base: {
        name: "基址寻址",
        formula: "EA = (BR) + A",
        eaText: `${R} + ${A} = ${R + A}`,
        opVal: `M[${R + A}]`,
        opMemCount: 1,
        useCase: "多道程序动态重定位（OS 改 BR）",
        kidHint: `操作系统把小区大门号放进 BR(${R})，指令只写门牌偏移 ${A}！`,
      },
      indexed: {
        name: "变址寻址",
        formula: "EA = (IX) + A",
        eaText: `${R} + ${A} = ${R + A}`,
        opVal: `M[${R + A}]`,
        opMemCount: 1,
        useCase: "数组遍历（A=首址不变，用户改 IX）",
        kidHint: `A(${A}) 是数组排头，变址寄存器 IX(${R}) 像小手指一样一格格往后指！`,
      },
      stack: {
        name: "堆栈寻址",
        formula: "EA = (SP)",
        eaText: `${SP}`,
        opVal: `M[${SP}] (栈顶)`,
        opMemCount: 1,
        useCase: "零地址指令/函数调用现场保护",
        kidHint: `不用写地址，默认直接从盘子叠最顶上的 SP(${SP}) 取放！`,
      },
      implied: {
        name: "隐含寻址",
        formula: "操作数隐含在 ACC",
        eaText: `隐含 ACC`,
        opVal: `(ACC)`,
        opMemCount: 0,
        useCase: "缩短指令字长（单地址指令另一操作数）",
        kidHint: `指令里没写名字，但大家默契地都知道另一个数藏在累加器 ACC 里！`,
      },
    };

    const info = table[mode] ?? table.indexed;
    const totalMemAccess = 1 + info.opMemCount; // 1 for instruction fetch

    return [
      {
        id: "co-22-s0",
        index: 0,
        operatorCall: `isa.decodeAddrMode(mode="${mode}", A=${A}, R=${R})`,
        focusLabel: `译码「${info.name}」：检查指令字段 A=${A} 与寄存器快照`,
        focusIds: ["addr-decode"],
        kidAction: `CPU 刚把指令取回来（第 1 趟访存），看清寻址特征位写着「${info.name}」，形式地址 A=${A}！`,
        kidWhy: info.kidHint,
        formalAction: `取指（1 次访存）后识别为「${info.name}」，有效地址计算规则：${info.formula}。`,
        formalWhy: `区分“形式地址 A（指令字中的编码）”与“有效地址 EA（最终定位操作数的真实地址）”是寻址方式题的解题核心。`,
        analogyBoundary: null,
        sceneState: {
          headline: `步骤 1 · 指令译码与寄存器/内存初始快照（${info.name}）`,
          formula: `规则：${info.formula} · 典型用途：${info.useCase}`,
          cells: [
            { label: "形式地址 A", value: String(A), sub: "指令字提供", tone: "active" },
            { label: "寄存器 R/BR/IX", value: String(R), sub: "CPU 内部", tone: "accent" },
            { label: "PC (已自增)", value: String(PC), sub: "下条指令址", tone: "normal" },
            { label: `M[${A}]`, value: String(memAtA), sub: "主存单元", tone: "normal" },
          ],
          metrics: [
            { k: "寻址方式", v: info.name },
            { k: "EA 公式", v: info.formula },
            { k: "取指访存", v: "1 次" },
            { k: "取数访存", v: `${info.opMemCount} 次` },
          ],
          invariant: `取指必占 1 次访存；取操作数额外访存次数取决于是否经主存寻址`,
        },
      },
      {
        id: "co-22-s1",
        index: 1,
        operatorCall: `isa.computeEA(mode="${mode}") => "${info.eaText}"`,
        focusLabel: `算出有效地址 EA = ${info.eaText}，总访存 = ${totalMemAccess} 次`,
        focusIds: ["ea-calc"],
        kidAction: `按公式一步到位算出有效地址 EA = ${info.eaText}，最终拿到操作数 ${info.opVal}！加上取指令，全程一共跑了 ${totalMemAccess} 趟内存。`,
        kidWhy: `取指算 1 趟，取数算 ${info.opMemCount} 趟，合计 ${totalMemAccess} 趟！`,
        formalAction: `计算得 EA = ${info.eaText}，获得操作数 ${info.opVal}。本指令全过程共访存 1(取指) + ${info.opMemCount}(取数) = ${totalMemAccess} 次。`,
        formalWhy: `注意 408 必辨：基址寻址（BR 由 OS 管，面向系统重定位，A 变动）vs 变址寻址（IX 由用户改，面向数组循环，A 为数组首址不变）！`,
        analogyBoundary: {
          whereItBreaks: "基址寻址与变址寻址公式长得几乎一样（寄存器 + A），但「谁变、谁不变、谁有权改」完全相反！",
          examTruth: "基址寄存器 BR 面向操作系统（用户不可改）；变址寄存器 IX 面向用户程序（适合数组/字符串遍历）。",
        },
        prompt: {
          question: `执行这条「${info.name}」指令（含取指令在内，单字长指令），一共需要访问主存几次？`,
          ungraded: true,
          choices: [
            {
              id: "ok",
              label: `${totalMemAccess} 次（取指 1 次 + 取数 ${info.opMemCount} 次）`,
              isCorrect: true,
              feedback: `完全正确！${info.name}取操作数需 ${info.opMemCount} 次访存，加上取指共 ${totalMemAccess} 次。`,
            },
            {
              id: "bad",
              label: `${totalMemAccess === 1 ? 2 : 1} 次`,
              isCorrect: false,
              feedback: `别漏算取指令的 1 次访存，也别多算寄存器内部的读写（寄存器访问不算访存）！`,
            },
          ],
        },
        sceneState: {
          headline: `步骤 2 · 有效地址 EA 生成与操作数获取`,
          formula: `EA = ${info.eaText} → 操作数 = ${info.opVal}（总访存 ${totalMemAccess} 次）`,
          flow: [
            { id: "f1", label: "1. 取指 (IF)", sub: "访存 1 次", tone: "normal" },
            { id: "f2", label: `2. 算 EA`, sub: info.eaText, tone: "accent" },
            { id: "f3", label: `3. 取操作数`, sub: `访存 ${info.opMemCount} 次`, tone: info.opMemCount === 0 ? "ok" : "active" },
            { id: "f4", label: "4. 拿到操作数", sub: info.opVal, tone: "ok" },
          ],
          metrics: [
            { k: "有效地址 EA", v: info.eaText },
            { k: "操作数", v: info.opVal },
            { k: "指令总访存", v: `${totalMemAccess} 次` },
            { k: "最佳场景", v: info.useCase.slice(0, 8) },
          ],
          invariant: `总访存次数 = 取指(1) + 间接级数 + 操作数是否在主存`,
        },
      },
      {
        id: "co-22-s2",
        index: 2,
        operatorCall: `isa.compareModes()`,
        focusLabel: `高频考点速览：访存次数排序与场景配对`,
        focusIds: ["mode-summary"],
        kidAction: `速度冠军是立即/寄存器/隐含寻址（0 次额外访存），最慢的是间接寻址（要跑 2 趟主存）！`,
        kidWhy: `少跑一趟内存，CPU 就能省下几十上百个时钟周期。`,
        formalAction: `按取数访存次数递增：立即/寄存器/隐含(0次) < 直接/寄存器间接/相对/基址/变址/堆栈(1次) < 一次间接(2次)。`,
        formalWhy: `408 常考组合：变址+基址用于二维数组或可重定位数组；相对寻址用于转移指令（PC+A）。`,
        analogyBoundary: null,
        sceneState: {
          headline: `步骤 3 · 十种寻址方式 408 考场配对速查`,
          formula: `数组→变址 · 重定位→基址 · 跳转浮动→相对 · 常数→立即 · 指针→间接`,
          cells: [
            { label: "0 次取数访存", value: "立即/Reg/隐含", sub: "最快", tone: "ok" },
            { label: "1 次取数访存", value: "直接/基址/变址/相对", sub: "主力", tone: "active" },
            { label: "2 次取数访存", value: "一次间接 (A)", sub: "指针", tone: "alert" },
            { label: "当前选中", value: info.name, sub: `总访存 ${totalMemAccess}次`, tone: "accent" },
          ],
          metrics: [
            { k: "数组遍历首选", v: "变址寻址" },
            { k: "程序重定位", v: "基址寻址" },
            { k: "位置无关跳转", v: "相对寻址" },
            { k: "子程序现场", v: "堆栈寻址" },
          ],
          invariant: `寻址方式本质是在“指令字长短、寻址范围大、访存次数少”三者间权衡`,
        },
      },
    ];
  },
  steps: [],
};
CO_LAB_22.steps = CO_LAB_22.buildSteps!({ mode: "indexed", addrA: 200, regVal: 16 });

/* ============================================================================
 * 23. PC 相对寻址与条件转移目标地址计算（含自增 PC+2/PC+4）
 * ==========================================================================*/
const CO_LAB_23: InteractiveLesson = {
  id: "co-lab-23",
  title: "PC 相对寻址与条件转移目标地址计算（含 PC 自增）",
  subject: "CO",
  family: "cpu-pipeline",
  difficulty: "408 组原大题必考",
  examLinkLabel: "指令系统 · 条件转移 JNE/BEQ 目标地址 = (PC + 指令长) + 偏移",
  knowledgeId: "co.isa.pc_relative",
  prerequisites: ["补码符号扩展", "十六进制加减法", "按字节编址"],
  learningGoal:
    "彻底消除「忘记加当前指令长度（PC+2 或 PC+4）」这一 408 最高频扣分点，手算正负双向条件转移目标地址。",
  zeroIntro: {
    terms: ["程序计数器 PC", "PC 自增（PC + L）", "有符号补码偏移量 Offset"],
    prereq: "会做 8 位补码转十进制负数（如 0xF0 = -16）。",
    whyUse: "408 几乎每年第 43/44 题反汇编大题都会给一条 `75 F0` 或 `bne` 指令让你反推跳转目标地址！",
  },
  summaryKid:
    "跳远不是从起跑线量，而是先往前迈出这条指令本身的步长（PC+2 或 PC+4），再按补码小纸条往前跳（正数）或往回跳（负数）！",
  summaryFormal:
    "条件转移指令在取指阶段自动完成 (PC) + L → PC，执行阶段将符号扩展后的相对偏移量 Offset 与更新后的 PC 相加得目标地址。",
  controls: [
    {
      id: "pcBase",
      label: "当前转移指令地址 PC",
      kind: "select",
      options: [
        { value: 0x08048100, label: "0x08048100 (x86 风格)" },
        { value: 0x00401020, label: "0x00401020 (MIPS/RISC-V 风格)" },
      ],
      defaultValue: 0x08048100,
    },
    {
      id: "instLen",
      label: "当前转移指令长度 L",
      kind: "select",
      options: [
        { value: 2, label: "2 字节（x86 短跳转 PC+2）" },
        { value: 4, label: "4 字节（RISC 定长 PC+4）" },
      ],
      defaultValue: 2,
    },
    { id: "offset", label: "有符号字节偏移量 Offset", kind: "range", min: -64, max: 64, step: 4, defaultValue: -16 },
  ],
  buildSteps(inputs): LessonStep[] {
    const pc = Number(inputs.pcBase ?? 0x08048100);
    const len = Number(inputs.instLen ?? 2);
    const offset = Number(inputs.offset ?? -16);
    const nextPc = (pc + len) >>> 0;
    const target = (nextPc + offset) >>> 0;
    const wrongNoInc = (pc + offset) >>> 0;
    const offHex8 = (offset & 0xff).toString(16).toUpperCase().padStart(2, "0");

    return [
      {
        id: "co-23-s0",
        index: 0,
        operatorCall: `cpu.fetchBranch(PC=${hex(pc)}, len=${len})`,
        focusLabel: `取指完毕瞬间：PC 已自动更新为 ${hex(pc)} + ${len} = ${hex(nextPc)}`,
        focusIds: ["pc-inc"],
        kidAction: `CPU 刚把这条 ${len} 字节长的转移指令读进 IR，脚下的 PC 立刻自动往前迈了一步，变成下条指令地址 ${hex(nextPc)}！`,
        kidWhy: `硬件取指完就会自动让 PC 指向下一条指令，绝不会停在原地等执行阶段！`,
        formalAction: `取指阶段结束时，PC 自动增量：PC_next = ${hex(pc)} + ${len} = ${hex(nextPc)}。指令中的 8 位补码偏移字段为 0x${offHex8}（十进制 ${offset}）。`,
        formalWhy: `408 阅卷最常见失分点：直接用转移指令自身地址 ${hex(pc)} 加上偏移量，漏掉了指令长度 ${len}！`,
        analogyBoundary: null,
        sceneState: {
          headline: `步骤 1 · 取指阶段 PC 自动增量（+ ${len} B）`,
          formula: `PC_next = ${hex(pc)} + ${len} = ${hex(nextPc)} · 偏移码 = 0x${offHex8} (${offset})`,
          flow: [
            { id: "p0", label: "当前指令 PC", sub: hex(pc), tone: "normal" },
            { id: "p1", label: `指令长度 +${len}B`, sub: "取指自动更新", tone: "accent" },
            { id: "p2", label: "更新后 PC_next", sub: hex(nextPc), tone: "active" },
          ],
          metrics: [
            { k: "指令首址", v: hex(pc) },
            { k: "指令长度 L", v: `${len} B` },
            { k: "更新后 PC", v: hex(nextPc) },
            { k: "偏移补码", v: `0x${offHex8} (${offset})` },
          ],
          invariant: `进入译码/执行阶段时，PC 中存放的永远是下一条指令的地址 PC + L`,
        },
      },
      {
        id: "co-23-s1",
        index: 1,
        operatorCall: `alu.addTarget(PC_next=${hex(nextPc)}, sext(0x${offHex8})=${offset})`,
        focusLabel: `符号扩展后相加：${hex(nextPc)} + (${offset}) = ${hex(target)}`,
        focusIds: ["pc-target"],
        kidAction: `把 8 位补码 0x${offHex8} 展开成 32 位带符号数 ${offset}，加到 ${hex(nextPc)} 上：${offset < 0 ? "往回跳（循环回边）" : "往前跳（跳过分支）"}到 ${hex(target)}！`,
        kidWhy: `负数偏移（最高位为 1）就是往低地址跳，这正是 for/while 循环回到循环头的秘密！`,
        formalAction: `Target = PC_next + SignExt(0x${offHex8}) = ${hex(nextPc)} + (${offset}) = ${hex(target)}。若转移条件成立则将 ${hex(target)} 装入 PC，否则继续执行 ${hex(nextPc)}。`,
        formalWhy: `注意 MIPS/RISC-V 的字对齐分支指令还会把立即数左移 2 位（×4）后再加到 PC+4，本题以字节偏移量直算并给出同等原理。`,
        analogyBoundary: {
          whereItBreaks: "不同 ISA 的相对偏移单位不同：x86 是字节偏移，MIPS/RISC-V 是 4B 字或 2B 半字偏移（需左移）。",
          examTruth: "做题务必看清题干给的是“字节偏移量”还是“按字编址/左移 2 位后的偏移量”！",
        },
        prompt: {
          question: `指令位于 ${hex(pc)}（长 ${len}B），字节偏移补码 0x${offHex8}（${offset}），条件成立时转移目标地址是？`,
          ungraded: true,
          choices: [
            {
              id: "ok",
              label: `${hex(target)}`,
              isCorrect: true,
              feedback: `精准命中！(${hex(pc)} + ${len}) + (${offset}) = ${hex(target)}。`,
            },
            {
              id: "bad",
              label: `${hex(wrongNoInc)}`,
              isCorrect: false,
              feedback: `中了 408 经典陷阱！你忘记先加当前指令长度 ${len} 了，必须是 (PC + ${len}) + Offset！`,
            },
          ],
        },
        sceneState: {
          headline: `步骤 2 · 转移目标地址计算：${hex(target)}`,
          formula: `Target = (${hex(pc)} + ${len}) + (${offset}) = ${hex(target)}`,
          cells: [
            { label: "PC_next", value: hex(nextPc), sub: "基准地址", tone: "active" },
            { label: "符号扩展 Offset", value: `${offset >= 0 ? "+" : ""}${offset}`, sub: `0x${offHex8}`, tone: offset < 0 ? "alert" : "accent" },
            { label: "转移目标 Target", value: hex(target), sub: offset < 0 ? "向后循环" : "向前分支", tone: "ok" },
            { label: "常见错解(漏+L)", value: hex(wrongNoInc), sub: "⚠ 勿踩坑", tone: "muted" },
          ],
          metrics: [
            { k: "跳转方向", v: offset < 0 ? "向低址(循环)" : offset > 0 ? "向高址(跳过)" : "原地自旋" },
            { k: "正确目标", v: hex(target) },
            { k: "不跳转下址", v: hex(nextPc) },
            { k: "重定位特性", v: "位置无关(PIC)" },
          ],
          invariant: `Target - PC_next = Offset (${offset})，整段代码整体平移后机器码无需修改`,
        },
      },
      {
        id: "co-23-s2",
        index: 2,
        operatorCall: `isa.verifyRelocation(delta=0x1000)`,
        focusLabel: `验证位置无关性：代码整体平移 +0x1000，偏移机器码 0x${offHex8} 丝毫不变`,
        focusIds: ["pic-check"],
        kidAction: `就算操作系统把整个程序搬家到高 0x1000 字节的新家，相对距离 ${offset} 根本没变，机器码 0x${offHex8} 一位都不用改！`,
        kidWhy: `这就是动态链接库（DLL/SO）和条件转移钟爱 PC 相对寻址的原因！`,
        formalAction: `若代码段整体加载偏移 +0x1000，则 PC'=${hex(pc + 0x1000)}，Target'=${hex(target + 0x1000)}，两者差值恒为 ${len + offset}，指令机器码中的偏移字段 0x${offHex8} 保持不变。`,
        formalWhy: `408 概念高频题：支持程序浮动（位置无关代码）的寻址方式首选相对寻址。`,
        analogyBoundary: null,
        sceneState: {
          headline: `步骤 3 · 代码平移 +0x1000 验证位置无关性`,
          formula: `新目标 = (${hex(pc + 0x1000)} + ${len}) + (${offset}) = ${hex(target + 0x1000)}`,
          cells: [
            { label: "原指令地址", value: hex(pc), sub: `目标 ${hex(target)}`, tone: "normal" },
            { label: "平移后地址", value: hex(pc + 0x1000), sub: `目标 ${hex(target + 0x1000)}`, tone: "ok" },
            { label: "机器码偏移段", value: `0x${offHex8}`, sub: "完全不变!", tone: "accent" },
          ],
          metrics: [
            { k: "平移前偏移码", v: `0x${offHex8}` },
            { k: "平移后偏移码", v: `0x${offHex8}` },
            { k: "是否需重定位", v: "不需要" },
            { k: "8位补码范围", v: "-128 ~ +127 B" },
          ],
          invariant: `相对位移不变量：(Target' - PC_next') === (Target - PC_next) === ${offset}`,
        },
      },
    ];
  },
  steps: [],
};
CO_LAB_23.steps = CO_LAB_23.buildSteps!({ pcBase: 0x08048100, instLen: 2, offset: -16 });

/* ============================================================================
 * 24. 过程调用汇编栈帧布局（返回地址/EBP/局部变量与参数）
 * ==========================================================================*/
const CO_LAB_24: InteractiveLesson = {
  id: "co-lab-24",
  title: "过程调用汇编栈帧布局（返回地址 / EBP / 参数与局部变量）",
  subject: "CO",
  family: "bits-memory",
  difficulty: "408 组原大题王牌",
  examLinkLabel: "指令系统 · x86 IA-32 栈帧布局（CALL / EBP / ESP / LEAVE / RET）",
  knowledgeId: "co.isa.stack_frame",
  prerequisites: ["按字节编址", "栈的后进先出 LIFO 特性"],
  learningGoal:
    "亲手调节实参个数与局部变量个数，看清栈如何向低地址生长，精确锁定 `[EBP+8]` 参数、`[EBP+4]` 返回地址与 `[EBP-4]` 局部变量。",
  zeroIntro: {
    terms: ["栈帧（Stack Frame）", "帧指针 EBP / 栈顶指针 ESP", "高地址向低地址生长"],
    prereq: "知道 32 位机器每个栈槽占 4 字节。",
    whyUse: "408 真题曾多次直接给出递归函数汇编，让你画栈帧、填 `[ebp+8]` 与返回地址所在内存地址！",
  },
  summaryKid:
    "每次调用函数就像在地下室往下盖一层新房间：天花板上面放着爸爸传来的参数和回家钥匙（返回地址），地板下面放自己的草稿纸（局部变量）！",
  summaryFormal:
    "按 IA-32 cdecl 约定，实参自右向左入栈，CALL 压入返回地址，被调函数执行 push ebp / mov ebp, esp 建立帧指针基准。",
  controls: [
    { id: "numArgs", label: "函数实参个数", kind: "range", min: 1, max: 3, step: 1, defaultValue: 2 },
    { id: "numLocals", label: "局部变量个数", kind: "range", min: 1, max: 3, step: 1, defaultValue: 2 },
    {
      id: "ebpAddr",
      label: "当前函数 EBP 基址",
      kind: "select",
      options: [
        { value: 0xbfffe040, label: "0xBFFFE040" },
        { value: 0x7fff0080, label: "0x7FFF0080" },
      ],
      defaultValue: 0xbfffe040,
    },
  ],
  buildSteps(inputs): LessonStep[] {
    const numArgs = Number(inputs.numArgs ?? 2);
    const numLocals = Number(inputs.numLocals ?? 2);
    const ebp = Number(inputs.ebpAddr ?? 0xbfffe040);
    const retAddrSlot = (ebp + 4) >>> 0;
    const arg1Slot = (ebp + 8) >>> 0;
    const local1Slot = (ebp - 4) >>> 0;
    const espAfterPrologue = (ebp - numLocals * 4) >>> 0;

    return [
      {
        id: "co-24-s0",
        index: 0,
        operatorCall: `caller.call(args=${numArgs}, ebpTarget=${hex(ebp)})`,
        focusLabel: `调用者自右向左压入 ${numArgs} 个实参，CALL 自动压入返回地址到 ${hex(retAddrSlot)}`,
        focusIds: ["stack-call"],
        kidAction: `主函数先把 ${numArgs} 个参数从右往左扔进栈里，然后执行 CALL：把“回来继续干活的门牌号”压在 ${hex(retAddrSlot)}，再跳去子函数！`,
        kidWhy: `栈顶指针 ESP 每次 PUSH 都减 4（向低地址生长），所以新压的东西地址更小！`,
        formalAction: `调用者依次压入 arg_${numArgs}..arg_1（首个参数位于 ${hex(arg1Slot)}），随后 CALL 指令执行 ESP←ESP-4、M[ESP]←返回地址（位于 ${hex(retAddrSlot)}）并跳转。`,
        formalWhy: `实参位于返回地址之上（更高地址），因此在建立 EBP 后，第 k 个参数固定位于 [EBP + 4 + 4k]。`,
        analogyBoundary: null,
        sceneState: {
          headline: `步骤 1 · 调用者压参 + CALL 压入返回地址（高址→低址生长）`,
          formula: `arg_1 @ ${hex(arg1Slot)} | RetAddr @ ${hex(retAddrSlot)} | ESP = ${hex(retAddrSlot)}`,
          cells: [
            ...Array.from({ length: numArgs }, (_, i) => {
              const idx = numArgs - i;
              const a = (ebp + 4 + idx * 4) >>> 0;
              return {
                label: hex(a),
                value: `arg_${idx}`,
                sub: `[EBP+${4 + idx * 4}]`,
                tone: "active" as const,
              };
            }),
            { label: hex(retAddrSlot), value: "返回地址", sub: "[EBP+4] (CALL)", tone: "alert" },
          ],
          metrics: [
            { k: "栈生长方向", v: "高地址 → 低地址" },
            { k: "arg_1 地址", v: hex(arg1Slot) },
            { k: "返回地址槽", v: hex(retAddrSlot) },
            { k: "此时 ESP", v: hex(retAddrSlot) },
          ],
          invariant: `PUSH 操作等价于先 ESP -= 4，再写入 M[ESP]`,
        },
      },
      {
        id: "co-24-s1",
        index: 1,
        operatorCall: `callee.prologue(locals=${numLocals}, EBP=${hex(ebp)})`,
        focusLabel: `被调函数序言：保存旧 EBP 于 ${hex(ebp)}，开辟 ${numLocals * 4}B 局部变量区`,
        focusIds: ["stack-frame"],
        kidAction: `子函数进门三连招：① 把爸爸的基准尺旧 EBP 存进 ${hex(ebp)}；② 把自己的基准尺 EBP 钉死在 ${hex(ebp)}；③ 把 ESP 往下拉 ${numLocals * 4} 字节腾出 ${numLocals} 个局部变量抽屉！`,
        kidWhy: `EBP 钉死不动后，往上（正偏移）找参数，往下（负偏移）找局部变量，永远不会乱！`,
        formalAction: `执行 push ebp; mov ebp, esp; sub esp, ${numLocals * 4}。此时 EBP=${hex(ebp)}（存旧 EBP），ESP=${hex(espAfterPrologue)}，首个局部变量位于 [EBP-4]=${hex(local1Slot)}。`,
        formalWhy: `区分正负偏移是 408 汇编读图题核心：[EBP+8] 必为第 1 个实参，[EBP+4] 必为返回地址，[EBP-4] 必为第 1 个局部变量。`,
        analogyBoundary: {
          whereItBreaks: "x86-64（64 位）默认优先用 RDI/RSI/RDX/RCX 等寄存器传前 6 个参数，不一定全压栈。",
          examTruth: "408 组原汇编大题以 IA-32（32 位 x86）栈帧约定为基准，记住 [EBP+8] 参数 / [EBP+4] 返回地址 / [EBP-4] 局部变量。",
        },
        prompt: {
          question: `已知当前函数 EBP = ${hex(ebp)}，则第 1 个实参（arg_1）与第 1 个局部变量（local_1）的地址分别是？`,
          ungraded: true,
          choices: [
            {
              id: "ok",
              label: `arg_1=${hex(arg1Slot)}，local_1=${hex(local1Slot)}`,
              isCorrect: true,
              feedback: `完全正确！高地址方向 [EBP+8] 是参数，低地址方向 [EBP-4] 是局部变量。`,
            },
            {
              id: "bad",
              label: `arg_1=${hex(local1Slot)}，local_1=${hex(arg1Slot)}`,
              isCorrect: false,
              feedback: `方向反啦！栈是向低地址生长的，先压入的参数在高地址（EBP+8），后开辟的局部变量在低地址（EBP-4）！`,
            },
          ],
        },
        sceneState: {
          headline: `步骤 2 · 完整活跃栈帧（EBP=${hex(ebp)}, ESP=${hex(espAfterPrologue)}）`,
          formula: `[EBP+8]=arg_1 | [EBP+4]=RetAddr | [EBP]=OldEBP | [EBP-4]=local_1`,
          cells: [
            { label: "[EBP+8]", value: "arg_1", sub: hex(arg1Slot), tone: "active" },
            { label: "[EBP+4]", value: "RetAddr", sub: hex(retAddrSlot), tone: "alert" },
            { label: "[EBP]", value: "Old EBP", sub: hex(ebp), tone: "accent" },
            ...Array.from({ length: numLocals }, (_, i) => ({
              label: `[EBP-${(i + 1) * 4}]`,
              value: `local_${i + 1}`,
              sub: hex((ebp - (i + 1) * 4) >>> 0),
              tone: "ok" as const,
            })),
          ],
          metrics: [
            { k: "帧指针 EBP", v: hex(ebp) },
            { k: "栈顶 ESP", v: hex(espAfterPrologue) },
            { k: "本帧局部空间", v: `${numLocals * 4} B` },
            { k: "旧 EBP 槽", v: hex(ebp) },
          ],
          invariant: `帧内地址单调性：arg > RetAddr > OldEBP(EBP) > local_1 ≥ ESP`,
        },
      },
      {
        id: "co-24-s2",
        index: 2,
        operatorCall: `callee.epilogue("leave; ret")`,
        focusLabel: `退栈收尾：leave 回收局部变量并恢复旧 EBP，ret 弹出返回地址给 EIP`,
        focusIds: ["stack-ret"],
        kidAction: `子函数干完活，喊一声 LEAVE（瞬间收起所有草稿纸并把旧 EBP 交还爸爸），再喊一声 RET（取出返回地址跳回主函数）！`,
        kidWhy: `不需要逐个清空局部变量内存，只要把 ESP 移回 EBP，栈帧就逻辑回收完毕！`,
        formalAction: `leave 等价于 mov esp, ebp; pop ebp（此时 ESP=${hex(retAddrSlot)}）；随后 ret 等价于 pop eip，将 M[${hex(retAddrSlot)}] 装入 PC/EIP，ESP 恢复至 ${hex(arg1Slot)}。`,
        formalWhy: `栈溢出攻击正是通过写越界局部变量覆盖 [EBP+4] 处的返回地址，在 ret 时劫持控制流！`,
        analogyBoundary: null,
        sceneState: {
          headline: `步骤 3 · 函数返回（LEAVE + RET）与栈指针复原`,
          formula: `mov esp, ebp → pop ebp → pop eip（返回后 ESP = ${hex(arg1Slot)}）`,
          flow: [
            { id: "r1", label: "mov esp, ebp", sub: `ESP←${hex(ebp)}`, tone: "normal" },
            { id: "r2", label: "pop ebp", sub: `恢复旧帧, ESP←${hex(retAddrSlot)}`, tone: "accent" },
            { id: "r3", label: "ret (pop eip)", sub: `PC←RetAddr, ESP←${hex(arg1Slot)}`, tone: "ok" },
          ],
          metrics: [
            { k: "leave 前 ESP", v: hex(espAfterPrologue) },
            { k: "ret 前 ESP", v: hex(retAddrSlot) },
            { k: "ret 后 ESP", v: hex(arg1Slot) },
            { k: "返回值存放", v: "EAX 寄存器" },
          ],
          invariant: `CALL 与 RET 严格配对，退栈后栈顶准确回到参数区底部`,
        },
      },
    ];
  },
  steps: [],
};
CO_LAB_24.steps = CO_LAB_24.buildSteps!({ numArgs: 2, numLocals: 2, ebpAddr: 0xbfffe040 });

/* ============================================================================
 * 25. 单总线数据通路取指与执行微操作周期推演
 * ==========================================================================*/
const CO_LAB_25: InteractiveLesson = {
  id: "co-lab-25",
  title: "单总线数据通路取指与执行微操作周期推演",
  subject: "CO",
  family: "cpu-pipeline",
  difficulty: "408 组原大题核心",
  examLinkLabel: "CPU 数据通路 · 单总线 MAR/MDR/IR/Y/Z 节拍微操作序列",
  knowledgeId: "co.cpu.datapath",
  prerequisites: ["PC/IR/MAR/MDR 寄存器功能", "ALU 组合逻辑无存储能力"],
  learningGoal:
    "切换 ADD/LOAD/STORE 指令，逐拍推演单总线 CPU 的控制信号，彻底明白为什么必须设置暂存器 Y 与 Z。",
  zeroIntro: {
    terms: ["CPU 内部单总线", "暂存器 Y 与 Z", "三态门控制信号（R_out / R_in）"],
    prereq: "知道同一时刻一根公共总线只能传输 1 个数据。",
    whyUse: "408 组原大题高频问“为什么单总线 CPU 在 ALU 输入端要加 Y、输出端要加 Z？”以及“补全取指/执行微操作控制信号”。",
  },
  summaryKid:
    "单总线就像一条单行独木桥：ALU 做加法需要两个数同时到场，但桥上一次只能走一个数，所以先把第一个数放进桥边候车亭 Y，算完放进出站亭 Z！",
  summaryFormal:
    "在单总线数据通路中，任一时钟周期总线只能被一个输出三态门占用；ALU 为纯组合电路，需靠暂存器 Y 锁存第一操作数、Z 锁存运算结果以防总线冲突。",
  controls: [
    {
      id: "inst",
      label: "执行指令类型",
      kind: "select",
      options: [
        { value: "ADD", label: "ADD R0, R1（寄存器加法）" },
        { value: "LOAD", label: "LOAD R0, (R1)（间接取数）" },
        { value: "STORE", label: "STORE (R1), R0（间接存数）" },
      ],
      defaultValue: "ADD",
    },
    {
      id: "pcInit",
      label: "初始 PC 值",
      kind: "select",
      options: [
        { value: 0x100, label: "0x0100" },
        { value: 0x200, label: "0x0200" },
      ],
      defaultValue: 0x100,
    },
    { id: "memCycles", label: "主存读写耗时（拍）", kind: "range", min: 1, max: 3, step: 1, defaultValue: 1 },
  ],
  buildSteps(inputs): LessonStep[] {
    const inst = String(inputs.inst ?? "ADD");
    const pc = Number(inputs.pcInit ?? 0x100);
    const memC = Number(inputs.memCycles ?? 1);

    const fetchCycles = 2 + memC; // T1: PC->MAR; T2..: MemRead+PC+4; Tlast: MDR->IR
    const execSpecs: Record<string, { t1: string; t2: string; t3: string; cycles: number; desc: string }> = {
      ADD: {
        t1: "R0_out, Y_in（先锁存第一操作数到 Y）",
        t2: "R1_out, SelectY, ALU_Add, Z_in（总线送 R1，算完入 Z）",
        t3: "Z_out, R0_in, End（结果经总线写回 R0）",
        cycles: 3,
        desc: "ADD R0, R1：3 拍完成，必须借道 Y 与 Z 避免单总线冲突",
      },
      LOAD: {
        t1: "R1_out, MAR_in, MemRead（送有效地址到 MAR 并读主存）",
        t2: `等待主存完成（${memC} 拍）→ 数据装入 MDR`,
        t3: "MDR_out, R0_in, End（MDR 经总线写入 R0）",
        cycles: 2 + memC,
        desc: `LOAD R0, (R1)：共 ${2 + memC} 拍，无需经过 ALU`,
      },
      STORE: {
        t1: "R1_out, MAR_in（送有效地址到 MAR）",
        t2: `R0_out, MDR_in, MemWrite（送待写数据到 MDR 并写主存，${memC} 拍）`,
        t3: "等待写主存结束, End",
        cycles: 1 + memC,
        desc: `STORE (R1), R0：先送地址到 MAR，再送数据到 MDR，共 ${1 + memC} 拍`,
      },
    };
    const ex = execSpecs[inst] ?? execSpecs.ADD;
    const totalCycles = fetchCycles + ex.cycles;

    return [
      {
        id: "co-25-s0",
        index: 0,
        operatorCall: `datapath.fetch(PC=${hex(pc, 4)}, memCycles=${memC})`,
        focusLabel: `取指周期（${fetchCycles} 拍）：PC→MAR→读主存→MDR→IR，顺带 PC+4`,
        focusIds: ["dp-fetch"],
        kidAction: `不管什么指令，开工前都要先取指：第 1 拍把 PC(${hex(pc, 4)}) 送到 MAR，趁着等内存的功夫用 ALU 顺手把 PC+4 算好，最后把指令从 MDR 搬进 IR！`,
        kidWhy: `所有指令的取指周期微操作一模一样，直到指令进了 IR 译码器才知道要干啥！`,
        formalAction: `T1: PC_out, MAR_in, MemRead, ClearY, SetCarryIn, ALU_Add, Z_in；T2..T${1 + memC}: 等待主存读出至 MDR，同时 Z_out, PC_in（完成 PC+4）；T${fetchCycles}: MDR_out, IR_in。`,
        formalWhy: `在等主存读指令的同时利用内部总线/ALU 完成 PC 增量，是单总线微操作并行压缩拍数的经典技巧。`,
        analogyBoundary: null,
        sceneState: {
          headline: `步骤 1 · 取指周期（共 ${fetchCycles} 拍，PC: ${hex(pc, 4)} → ${hex(pc + 4, 4)}）`,
          formula: `PC→MAR → MemRead(${memC}拍) → MDR→IR（并行完成 PC+4→Z→PC）`,
          flow: [
            { id: "d1", label: "PC", sub: hex(pc, 4), tone: "active" },
            { id: "d2", label: "MAR → 主存", sub: `读耗时 ${memC} 拍`, tone: "accent" },
            { id: "d3", label: "MDR", sub: `${inst} 机器码`, tone: "normal" },
            { id: "d4", label: "IR 译码", sub: "识别操作码", tone: "ok" },
          ],
          metrics: [
            { k: "取指拍数", v: `${fetchCycles} 拍` },
            { k: "更新后 PC", v: hex(pc + 4, 4) },
            { k: "当前指令", v: inst },
            { k: "总线占用", v: "单拍仅 1 个 out" },
          ],
          invariant: `同一时钟周期内，单总线上最多只有 1 个 *_out 控制信号有效`,
        },
      },
      {
        id: "co-25-s1",
        index: 1,
        operatorCall: `datapath.execute(inst="${inst}")`,
        focusLabel: `执行周期（${ex.cycles} 拍）：${ex.desc}`,
        focusIds: ["dp-exec"],
        kidAction:
          inst === "ADD"
            ? `做加法时独木桥一次只能过一个数：先把 R0 放进候车亭 Y，再让 R1 过桥进 ALU 相加存进 Z，最后把 Z 过桥送回 R0！`
            : `访存指令先把地址放进 MAR，再把数据搬进或搬出 MDR，井然有序绝不撞车！`,
        kidWhy: `如果去掉 Z，ALU 算出的结果会直接倒灌回总线，把正在输入 ALU 的 R1 撞毁！`,
        formalAction: `执行序列：Step1: ${ex.t1}；Step2: ${ex.t2}；Step3: ${ex.t3}。`,
        formalWhy: `ALU 是纯组合逻辑电路无锁存功能；在单总线结构中，Y 解决“双操作数不能同拍经单总线送入 ALU”，Z 解决“ALU 输出不能同拍反馈回单总线引起振荡”。`,
        analogyBoundary: {
          whereItBreaks: "双总线或三总线 CPU 可以同时把两个源寄存器送上两条总线直达 ALU，从而省去 Y/Z 暂存器。",
          examTruth: "408 必考结论：Y 和 Z 是「单总线结构」的产物，且对汇编程序员完全不可见！",
        },
        prompt: {
          question: `单总线数据通路中，执行「${inst}」（主存耗时 ${memC} 拍）从取指到执行完毕共需几拍？且暂存器 Y/Z 对程序员是否可见？`,
          ungraded: true,
          choices: [
            {
              id: "ok",
              label: `共 ${totalCycles} 拍；Y/Z 对程序员不可见`,
              isCorrect: true,
              feedback: `完全正确！取指 ${fetchCycles} 拍 + 执行 ${ex.cycles} 拍 = ${totalCycles} 拍；MAR/MDR/IR/Y/Z 均对程序员透明。`,
            },
            {
              id: "bad",
              label: `共 ${totalCycles} 拍；Y/Z 可在汇编中直接读写`,
              isCorrect: false,
              feedback: `拍数算对了，但 Y/Z 是内部透明暂存器，汇编程序员只能看到通用寄存器、PC 和 PSW 哦！`,
            },
          ],
        },
        sceneState: {
          headline: `步骤 2 · ${inst} 执行周期微操作推演（${ex.cycles} 拍）`,
          formula: `总周期 = 取指 ${fetchCycles} 拍 + 执行 ${ex.cycles} 拍 = ${totalCycles} 拍`,
          cells: [
            { label: "执行第 1 拍", value: inst === "ADD" ? "R0→Y" : "R1→MAR", sub: "单总线传输", tone: "active" },
            { label: "执行第 2 拍", value: inst === "ADD" ? "R1+Y→Z" : inst === "LOAD" ? `Mem→MDR(${memC}拍)` : `R0→MDR(${memC}拍)`, sub: "核心运算/访存", tone: "accent" },
            { label: "执行末拍", value: inst === "ADD" ? "Z→R0" : inst === "LOAD" ? "MDR→R0" : "WriteDone", sub: "写回/结束", tone: "ok" },
          ],
          metrics: [
            { k: "取指耗时", v: `${fetchCycles} 拍` },
            { k: "执行耗时", v: `${ex.cycles} 拍` },
            { k: "指令总 CPI", v: `${totalCycles} 拍` },
            { k: "Y/Z 可见性", v: "对程序员不可见" },
          ],
          invariant: `组合逻辑 ALU 无记忆，单总线必配 Y(输入锁存) 与 Z(输出锁存)`,
        },
      },
      {
        id: "co-25-s2",
        index: 2,
        operatorCall: `datapath.visibilityAudit()`,
        focusLabel: `408 高频陷阱：哪些寄存器对汇编程序员可见 / 不可见？`,
        focusIds: ["reg-vis"],
        kidAction: `能写进汇编代码里的（通用寄存器、PC、标志位 PSW）叫“可见”；藏在机箱深处默默打工的（MAR、MDR、IR、Y、Z）叫“透明/不可见”！`,
        kidWhy: `程序员用跳转指令可以间接改变 PC，但永远写不出一条“MOV MAR, R0”指令！`,
        formalAction: `可见寄存器：通用寄存器组、程序状态字 PSW、程序计数器 PC（虽通常不直接寻址，但属于体系结构状态）；透明寄存器：MAR、MDR、IR、暂存器 Y/Z。`,
        formalWhy: `408 选择题几乎隔年考“下列寄存器中对汇编程序员完全透明的是”。`,
        analogyBoundary: null,
        sceneState: {
          headline: `步骤 3 · CPU 寄存器可见性（ISA 状态 vs 微体系结构透明件）`,
          formula: `可见：GPR / PC / PSW | 透明(不可见)：MAR / MDR / IR / Y / Z`,
          cells: [
            { label: "通用寄存器 GPR", value: "可见", sub: "直接寻址", tone: "ok" },
            { label: "PC / PSW", value: "可见", sub: "ISA 架构态", tone: "ok" },
            { label: "MAR / MDR / IR", value: "不可见", sub: "硬件透明", tone: "alert" },
            { label: "暂存器 Y / Z", value: "不可见", sub: "单总线专用", tone: "alert" },
          ],
          metrics: [
            { k: "MAR 位数", v: "等于地址总线宽" },
            { k: "MDR 位数", v: "等于存储字长" },
            { k: "IR 位数", v: "等于指令字长" },
            { k: "中断保护", v: "保存可见态" },
          ],
          invariant: `指令集架构（ISA）仅暴露程序员可见状态，微体系结构暂存器随时可重构`,
        },
      },
    ];
  },
  steps: [],
};
CO_LAB_25.steps = CO_LAB_25.buildSteps!({ inst: "ADD", pcInit: 0x100, memCycles: 1 });

/* ============================================================================
 * 26. 硬布线控制器 vs 微程序控制存储器（CM 容量与下址）
 * ==========================================================================*/
const CO_LAB_26: InteractiveLesson = {
  id: "co-lab-26",
  title: "硬布线控制器 vs 微程序控制存储器（CM 容量与下址）",
  subject: "CO",
  family: "cpu-pipeline",
  difficulty: "408 组原高频计算",
  examLinkLabel: "控制器 · 控制存储器 CM 容量计算 / 断定方式 vs μPC 增量法",
  knowledgeId: "co.cpu.cu_microprog",
  prerequisites: ["二进制对数 ceil(log2 N)", "ROM 容量的字数×字长表示"],
  learningGoal:
    "调节控制信号位数、微指令条数与下址形成方式，精确算出控制存储器（CM）字长与容量，并辨析硬布线与微程序控制器。",
  zeroIntro: {
    terms: ["控制存储器 CM（Control Memory）", "微地址寄存器 μAR / μPC", "微指令字长"],
    prereq: "知道 256 条需要 8 位地址（2^8=256）。",
    whyUse: "408 经常考“某机器有 N 条机器指令、每条平均 M 条微指令，求 CM 最小容量”以及“CM 位于 CPU 内部还是主存中”。",
  },
  summaryKid:
    "硬布线像用铁丝焊死的专用游乐设施，跑得飞快但改不了；微程序像给大脑内置一本只读秘籍（CM），想加新招数只要改秘籍就行！",
  summaryFormal:
    "计算微程序控制器中控制存储器（位于 CPU 内部 ROM）的微指令宽度与总容量，对比断定/下址字段法与微程序计数器法。",
  controls: [
    { id: "ctrlBits", label: "微命令控制字段位数", kind: "range", min: 20, max: 48, step: 4, defaultValue: 32 },
    {
      id: "cmWords",
      label: "控存 CM 微指令总条数",
      kind: "select",
      options: [
        { value: 128, label: "128 条 (7 位微地址)" },
        { value: 256, label: "256 条 (8 位微地址)" },
        { value: 512, label: "512 条 (9 位微地址)" },
      ],
      defaultValue: 256,
    },
    {
      id: "nextMode",
      label: "下址形成方式",
      kind: "select",
      options: [
        { value: "direct", label: "下址字段法（显式存下址）" },
        { value: "upc", label: "μPC 计数器法（顺序自增）" },
      ],
      defaultValue: "direct",
    },
  ],
  buildSteps(inputs): LessonStep[] {
    const ctrlBits = Number(inputs.ctrlBits ?? 32);
    const cmWords = Number(inputs.cmWords ?? 256);
    const nextMode = String(inputs.nextMode ?? "direct");
    const addrBits = Math.round(Math.log2(cmWords));
    const flagBits = 4; // 判别测试字段 P
    const nextFieldBits = nextMode === "direct" ? addrBits : 0;
    const microWidth = ctrlBits + flagBits + nextFieldBits;
    const totalBits = cmWords * microWidth;
    const totalBytes = Math.ceil(totalBits / 8);

    return [
      {
        id: "co-26-s0",
        index: 0,
        operatorCall: `cu.formatMicroInst(ctrl=${ctrlBits}, P=${flagBits}, nextMode="${nextMode}", words=${cmWords})`,
        focusLabel: `拼接微指令格式：${ctrlBits}(操作控制) + ${flagBits}(判别测试) + ${nextFieldBits}(下址) = ${microWidth} 位`,
        focusIds: ["cm-format"],
        kidAction: `每条微指令都是一张工作清单：左边 ${ctrlBits} 位控制各种开关，中间 ${flagBits} 位看条件分支，${nextMode === "direct" ? `右边 ${addrBits} 位直接写明下一张清单的页码！` : `右边省掉页码，靠小计数器 μPC 自动翻下一页！`}`,
        kidWhy: `用 μPC 自动翻页能把每条微指令缩窄 ${addrBits} 位，让控存 CM 瘦身不少！`,
        formalAction: `控存共 ${cmWords} 条微指令，需微地址位宽 log2(${cmWords}) = ${addrBits} 位。当前采用「${nextMode === "direct" ? "下址字段法" : "μPC 增量法"}」，微指令字长 = ${ctrlBits} + ${flagBits} + ${nextFieldBits} = ${microWidth} bit。`,
        formalWhy: `控制存储器 CM 位于 CPU 控制器内部（通常为高速 ROM），绝不在主存中！`,
        analogyBoundary: null,
        sceneState: {
          headline: `步骤 1 · 微指令字长与字段组成（共 ${microWidth} bit）`,
          formula: `字长 = 操作控制(${ctrlBits}) + 判别测试(${flagBits}) + 下址字段(${nextFieldBits}) = ${microWidth} bit`,
          cells: [
            { label: "操作控制字段", value: `${ctrlBits} bit`, sub: "发出微命令", tone: "active" },
            { label: "判别测试 P", value: `${flagBits} bit`, sub: "条件分支", tone: "accent" },
            { label: "下址字段", value: `${nextFieldBits} bit`, sub: nextMode === "direct" ? `log2(${cmWords})` : "由 μPC+1 替代", tone: nextMode === "direct" ? "alert" : "ok" },
          ],
          metrics: [
            { k: "微指令字长", v: `${microWidth} bit` },
            { k: "控存条数", v: `${cmWords} 条` },
            { k: "微地址位宽", v: `${addrBits} bit` },
            { k: "CM 物理位置", v: "CPU 内部 ROM" },
          ],
          invariant: `微地址寄存器 μAR 位宽恒等于 ceil(log2(CM 条数)) = ${addrBits} bit`,
        },
      },
      {
        id: "co-26-s1",
        index: 1,
        operatorCall: `cu.calcCMCapacity(words=${cmWords}, width=${microWidth})`,
        focusLabel: `控存 CM 容量 = ${cmWords} × ${microWidth} bit = ${totalBits} bit（${totalBytes} B）`,
        focusIds: ["cm-cap"],
        kidAction: `秘籍一共 ${cmWords} 页，每页写 ${microWidth} 个 0/1 比特，整本控存容量就是 ${cmWords} × ${microWidth} = ${totalBits} bit（约 ${totalBytes} 字节）！`,
        kidWhy: `注意：机器指令总数 N 条，若每条平均对应 k 条微指令，再加上公共取指/间址/中断微程序，才是 CM 总条数！`,
        formalAction: `CM 容量 = 微指令条数 × 微指令字长 = ${cmWords} × ${microWidth} bit = ${totalBits} bit（${totalBytes} B）。`,
        formalWhy: `408 必考细节：公共取指微程序只需在 CM 中存一份，但若机器指令有 M 条，至少需要 M + 1（公共取指）段微程序！`,
        analogyBoundary: {
          whereItBreaks: "微指令周期 ≠ 机器指令周期：一条机器指令对应一段微程序（多条微指令），故取指+执行会读多次 CM。",
          examTruth: "硬布线控制器速度快（纯组合门延迟）适合 RISC；微程序规整易扩充适合 CISC。",
        },
        prompt: {
          question: `当前配置下（${cmWords} 条微指令，字长 ${microWidth} bit），控制存储器 CM 的总容量（按 bit）与存放位置是？`,
          ungraded: true,
          choices: [
            {
              id: "ok",
              label: `${cmWords} × ${microWidth} = ${totalBits} bit，位于 CPU 内部`,
              isCorrect: true,
              feedback: `完全正确！CM 在 CPU 内部（ROM），不属于主存编址空间。`,
            },
            {
              id: "bad",
              label: `${cmWords} × ${microWidth} = ${totalBits} bit，位于主存高端`,
              isCorrect: false,
              feedback: `容量算对了，但 CM 绝对不在主存里！它就在 CPU 控制器内部！`,
            },
          ],
        },
        sceneState: {
          headline: `步骤 2 · 控存 CM 容量计算与硬布线对比`,
          formula: `CM 容量 = ${cmWords} × ${microWidth} bit = ${totalBits} bit (${totalBytes} B)`,
          flow: [
            { id: "c1", label: "IR 操作码", sub: "微地址形成部件", tone: "normal" },
            { id: "c2", label: `μAR (${addrBits}b)`, sub: `寻址 ${cmWords} 单元`, tone: "accent" },
            { id: "c3", label: `控存 CM`, sub: `${cmWords}×${microWidth}b`, tone: "active" },
            { id: "c4", label: `μIR (${microWidth}b)`, sub: "输出控制信号", tone: "ok" },
          ],
          metrics: [
            { k: "CM 容量(bit)", v: `${totalBits} bit` },
            { k: "CM 容量(Byte)", v: `${totalBytes} B` },
            { k: "μIR 位宽", v: `${microWidth} bit` },
            { k: "硬布线速度", v: "更快(RISC)" },
          ],
          invariant: `CM 读出的一条微指令宽度 === μIR 寄存器位宽 === ${microWidth} bit`,
        },
      },
      {
        id: "co-26-s2",
        index: 2,
        operatorCall: `cu.compareHardwiredVsMicro()`,
        focusLabel: `硬布线 vs 微程序控制器 408 辨析`,
        focusIds: ["cu-cmp"],
        kidAction: `要极速选硬布线（门电路直出），要好修改/指令复杂选微程序（改 ROM 表格）！`,
        kidWhy: `两种控制器产生的都是送往数据通路的微操作控制信号，只是“算出来”还是“查表读出来”的区别。`,
        formalAction: `硬布线（组合逻辑）以门电路与触发器直接产生微命令，速度快、修改难、多用于 RISC；微程序将微命令编成微指令存入 CM，规整易扩充、速度较慢、多用于 CISC。`,
        formalWhy: `408 常考：微程序控制器中，一次“执行一条机器指令”通常对应执行多条微指令。`,
        analogyBoundary: null,
        sceneState: {
          headline: `步骤 3 · 硬布线 vs 微程序控制器核心对比`,
          formula: `硬布线 = 组合逻辑电路(快/难改) | 微程序 = 存储逻辑 CM(规整/易扩)`,
          cells: [
            { label: "产生方式", value: "门电路 vs 查 CM", tone: "active" },
            { label: "执行速度", value: "硬布线快", tone: "ok" },
            { label: "指令扩充", value: "微程序易", tone: "accent" },
            { label: "典型归属", value: "RISC vs CISC", tone: "normal" },
          ],
          metrics: [
            { k: "硬布线瓶颈", v: "电路复杂难维护" },
            { k: "微程序瓶颈", v: "读 CM 有访存延迟" },
            { k: "微程序本质", v: "存储逻辑思想" },
            { k: "CM 读写属性", v: "通常为 ROM" },
          ],
          invariant: `两者对外输出完全等价的控制信号序列，差异在内部实现方式`,
        },
      },
    ];
  },
  steps: [],
};
CO_LAB_26.steps = CO_LAB_26.buildSteps!({ ctrlBits: 32, cmWords: 256, nextMode: "direct" });

/* ============================================================================
 * 27. 水平型微指令（字段直接编码）vs 垂直型微指令对比
 * ==========================================================================*/
const CO_LAB_27: InteractiveLesson = {
  id: "co-lab-27",
  title: "水平型微指令（字段直接编码）vs 垂直型微指令对比",
  subject: "CO",
  family: "cpu-pipeline",
  difficulty: "408 组原高频陷阱",
  examLinkLabel: "控制器 · 互斥微命令分组 ceil(log2(N+1)) 必加 1 规则",
  knowledgeId: "co.cpu.microinst_encoding",
  prerequisites: ["互斥事件概念", "二进制编码上取整 ceil(log2 x)"],
  learningGoal:
    "亲手调节三个互斥微命令组的大小，彻底记住「每组必须多留 1 个全 0 编码表示不发命令」，并对比直接控制、字段直接编码与垂直型微指令。",
  zeroIntro: {
    terms: ["水平型微指令（并行性强）", "垂直型微指令（类似机器指令）", "字段直接编码（互斥分组）"],
    prereq: "知道 7 个互斥命令需要 3 位（因为 7+1=8=2^3），而 8 个互斥命令需要 4 位（8+1=9 → 4位）！",
    whyUse: "408 选择题几乎每次考微指令编码都会故意设 N=4、8、16 来钓鱼，忘加 1 就直接错选！",
  },
  summaryKid:
    "把互相打架、绝不能同时按的按钮放进同一组，再给每组加一个“什么都不按（全0）”的休息档，就能用最少的比特同时控制好几组开关！",
  summaryFormal:
    "字段直接编码将互斥微命令划归同一字段、相容微命令分置不同字段，每组含 N 个微命令时需 ceil(log2(N+1)) 位（预留全 0 无操作码）。",
  controls: [
    { id: "g1", label: "互斥组 1 微命令数 N1", kind: "range", min: 3, max: 16, step: 1, defaultValue: 8 },
    { id: "g2", label: "互斥组 2 微命令数 N2", kind: "range", min: 3, max: 15, step: 1, defaultValue: 7 },
    { id: "g3", label: "互斥组 3 微命令数 N3", kind: "range", min: 2, max: 12, step: 1, defaultValue: 4 },
  ],
  buildSteps(inputs): LessonStep[] {
    const g1 = Number(inputs.g1 ?? 8);
    const g2 = Number(inputs.g2 ?? 7);
    const g3 = Number(inputs.g3 ?? 4);
    const totalCmds = g1 + g2 + g3;

    const b1 = Math.ceil(Math.log2(g1 + 1));
    const b2 = Math.ceil(Math.log2(g2 + 1));
    const b3 = Math.ceil(Math.log2(g3 + 1));
    const fieldDirectBits = b1 + b2 + b3;

    const wrongBits = Math.ceil(Math.log2(g1)) + Math.ceil(Math.log2(g2)) + Math.ceil(Math.log2(g3));
    const verticalBits = Math.ceil(Math.log2(totalCmds + 1));

    return [
      {
        id: "co-27-s0",
        index: 0,
        operatorCall: `micro.directControl(cmds=${totalCmds})`,
        focusLabel: `直接编码法（每位 1 个微命令）：操作控制字段长达 ${totalCmds} bit`,
        focusIds: ["mc-direct"],
        kidAction: `如果不分组，给 ${totalCmds} 个微命令每人发 1 个独立开关，操作控制字段就要占整整 ${totalCmds} 位，虽然不用译码器、速度最快，但控存太宽太浪费！`,
        kidWhy: `其实同一组里的互斥命令永远不会同时打开，给它们每人发一根线太奢侈了！`,
        formalAction: `直接编码法（不译码）：共 ${totalCmds} 个微命令需 ${totalCmds} 位。优点是并行性最强、无需译码电路、速度最快；缺点是微指令字过长，CM 容量庞大。`,
        formalWhy: `字段直接编码正是为了在保留组间并行性的前提下大幅压缩微指令字长。`,
        analogyBoundary: null,
        sceneState: {
          headline: `步骤 1 · 直接编码基准：${totalCmds} 个微命令占用 ${totalCmds} 位`,
          formula: `总微命令数 = ${g1} + ${g2} + ${g3} = ${totalCmds}（直接编码需 ${totalCmds} bit）`,
          cells: [
            { label: "互斥组 1", value: `${g1} 条`, sub: `直编占 ${g1}b`, tone: "active" },
            { label: "互斥组 2", value: `${g2} 条`, sub: `直编占 ${g2}b`, tone: "active" },
            { label: "互斥组 3", value: `${g3} 条`, sub: `直编占 ${g3}b`, tone: "active" },
            { label: "直编总宽", value: `${totalCmds} bit`, sub: "无需译码", tone: "alert" },
          ],
          metrics: [
            { k: "微命令总数", v: `${totalCmds} 个` },
            { k: "直接编码宽", v: `${totalCmds} bit` },
            { k: "并行能力", v: "最高(全并行)" },
            { k: "译码延迟", v: "0 (直出)" },
          ],
          invariant: `互斥性原则：同组内任意两个微命令不能在同一微周期同时有效`,
        },
      },
      {
        id: "co-27-s1",
        index: 1,
        operatorCall: `micro.fieldDirectEncode([${g1}, ${g2}, ${g3}]) => ${fieldDirectBits}b`,
        focusLabel: `字段直接编码：${b1} + ${b2} + ${b3} = ${fieldDirectBits} bit（比直编省 ${totalCmds - fieldDirectBits} bit！）`,
        focusIds: ["mc-field"],
        kidAction: `每组都加上 1 个“啥也不干（全 0）”状态：组1(${g1}+1)要 ${b1} 位，组2(${g2}+1)要 ${b2} 位，组3(${g3}+1)要 ${b3} 位，合起来只要 ${fieldDirectBits} 位！`,
        kidWhy: `看组里刚好是 4 或 8 时最容易掉坑：8 个命令加 1 个全 0 共 9 种状态，3 位（最多 8 种）根本装不下，必须用 4 位！`,
        formalAction: `字段直接编码总位数 = ⌈log2(${g1}+1)⌉ + ⌈log2(${g2}+1)⌉ + ⌈log2(${g3}+1)⌉ = ${b1} + ${b2} + ${b3} = ${fieldDirectBits} bit。每字段接一个小型译码器，组间仍可并行发出 3 条微命令。`,
        formalWhy: `408 必背三条分组原则：① 互斥放同组，相容放异组；② 每组留全 0 作无操作；③ 每组不宜过大以免译码器过慢。`,
        analogyBoundary: {
          whereItBreaks: "如果题干明确说“某组中每次必有一条微命令有效（无需无操作状态）”，才不用 +1。",
          examTruth: "408 绝大多数题默认每组必须留 1 个全 0 状态表示不发任何微命令，务必算 ceil(log2(N+1))！",
        },
        prompt: {
          question: `三组互斥微命令分别有 ${g1}、${g2}、${g3} 个（每组均需留全 0 无操作码），字段直接编码至少需要多少位？`,
          ungraded: true,
          choices: [
            {
              id: "ok",
              label: `${fieldDirectBits} 位（${b1} + ${b2} + ${b3}）`,
              isCorrect: true,
              feedback: `漂亮！避开了忘加 1 的 408 经典陷阱：⌈log2(${g1}+1)⌉+⌈log2(${g2}+1)⌉+⌈log2(${g3}+1)⌉ = ${fieldDirectBits} 位。`,
            },
            {
              id: "bad",
              label: `${wrongBits === fieldDirectBits ? fieldDirectBits - 1 : wrongBits} 位`,
              isCorrect: false,
              feedback: `是不是忘记给每组加 1 个“全 0 不操作”编码了？比如 N=8 时 8+1=9 需要 4 位哦！`,
            },
          ],
        },
        sceneState: {
          headline: `步骤 2 · 水平型字段直接编码（总宽 ${fieldDirectBits} bit）`,
          formula: `⌈log2(${g1}+1)⌉(${b1}) + ⌈log2(${g2}+1)⌉(${b2}) + ⌈log2(${g3}+1)⌉(${b3}) = ${fieldDirectBits} bit`,
          cells: [
            { label: `字段1 (${g1}+1态)`, value: `${b1} bit`, sub: `2^${b1}=${1 << b1} ≥ ${g1 + 1}`, tone: "ok" },
            { label: `字段2 (${g2}+1态)`, value: `${b2} bit`, sub: `2^${b2}=${1 << b2} ≥ ${g2 + 1}`, tone: "ok" },
            { label: `字段3 (${g3}+1态)`, value: `${b3} bit`, sub: `2^${b3}=${1 << b3} ≥ ${g3 + 1}`, tone: "ok" },
            { label: "压缩节省", value: `-${totalCmds - fieldDirectBits} bit`, sub: `相比直接编码`, tone: "accent" },
          ],
          metrics: [
            { k: "字段直接编码", v: `${fieldDirectBits} bit` },
            { k: "并行微命令", v: "每拍最多 3 条" },
            { k: "漏+1错解", v: `${wrongBits} bit` },
            { k: "垂直型约需", v: `${verticalBits} bit` },
          ],
          invariant: `每个字段满容量 2^b_i ≥ N_i + 1（严格预留全 0 空操作码）`,
        },
      },
      {
        id: "co-27-s2",
        index: 2,
        operatorCall: `micro.compareHorizontalVsVertical()`,
        focusLabel: `水平型 vs 垂直型微指令核心权衡`,
        focusIds: ["mc-hv"],
        kidAction: `水平型像大宽屏仪表盘（一行同时按好几个开关，程序短、跑得快）；垂直型像手机单列菜单（一行只干 1 件事，字短但程序长、跑得慢）！`,
        kidWhy: `水平型靠宽字长换并行速度，垂直型靠窄字长换编程像汇编一样好懂。`,
        formalAction: `水平型（含直接/字段直接/字段间接）：字长较长、并行性强、微程序短、执行快；垂直型：采用微操作码类似机器指令（约 ${verticalBits} 位），字长短、一次仅 1~2 种操作、微程序长、执行慢。`,
        formalWhy: `408 常考结论：水平型微指令并行操作能力强、效率高、灵活性强，而垂直型更规整、微指令字短。`,
        analogyBoundary: null,
        sceneState: {
          headline: `步骤 3 · 水平型 vs 垂直型微指令对比`,
          formula: `水平型(${fieldDirectBits}b · 并行快 · 程序短) vs 垂直型(${verticalBits}b · 串行慢 · 程序长)`,
          cells: [
            { label: "微指令字长", value: "水平长 / 垂直短", tone: "active" },
            { label: "微程序长度", value: "水平短 / 垂直长", tone: "ok" },
            { label: "并行能力", value: "水平强 / 垂直弱", tone: "accent" },
            { label: "执行速度", value: "水平快 / 垂直慢", tone: "ok" },
          ],
          metrics: [
            { k: "水平型宽", v: `${fieldDirectBits} bit` },
            { k: "垂直型宽", v: `~${verticalBits} bit` },
            { k: "垂直型特点", v: "类似机器指令" },
            { k: "相容命令规则", v: "必须分放不同段" },
          ],
          invariant: `并行度与字长成正比，与微程序条数成反比`,
        },
      },
    ];
  },
  steps: [],
};
CO_LAB_27.steps = CO_LAB_27.buildSteps!({ g1: 8, g2: 7, g3: 4 });

/* ============================================================================
 * 28. 五级流水线（IF/ID/EX/MEM/WB）时空图、加速比与吞吐率
 * ==========================================================================*/
const CO_LAB_28: InteractiveLesson = {
  id: "co-lab-28",
  title: "五级流水线（IF/ID/EX/MEM/WB）时空图、加速比与吞吐率",
  subject: "CO",
  family: "cpu-pipeline",
  difficulty: "408 组原核心计算",
  examLinkLabel: "指令流水线 · (k+n-1)Δt / 加速比 S / 吞吐率 TP / 效率 E",
  knowledgeId: "co.cpu.pipeline_perf",
  prerequisites: ["时钟周期 Δt = 1/f", "木桶效应（最慢段决定周期）"],
  learningGoal:
    "调节指令数 n、流水段数 k 与时钟周期 Δt，实时绘制流水线时空图并计算总耗时、加速比 S、吞吐率 TP 与效率 E。",
  zeroIntro: {
    terms: ["装入时间（k-1 拍）", "加速比 S", "实际吞吐率 TP 与最大吞吐率 TP_max"],
    prereq: "会代入 (k + n - 1) × Δt 计算。",
    whyUse: "流水线性能指标几乎是 408 每年必考的基础送分题，弄清 n→∞ 时的极限（S→k, TP→1/Δt）绝不丢分！",
  },
  summaryKid:
    "洗车流水线有 5 个工位：第 1 辆车要走完 5 拍才能出来，之后每过 1 拍就开出一辆新车，车越多越接近 5 倍提速！",
  summaryFormal:
    "理想 k 段等长流水线执行 n 条无冲突指令耗时 T_k=(k+n-1)Δt，加速比 S=kn/(k+n-1)，吞吐率 TP=n/T_k，效率 E=n/(k+n-1)。",
  controls: [
    { id: "nInst", label: "连续指令条数 n", kind: "range", min: 4, max: 20, step: 2, defaultValue: 8 },
    {
      id: "stages",
      label: "流水线段数 k",
      kind: "select",
      options: [
        { value: 4, label: "4 段 (IF/ID/EX/WB)" },
        { value: 5, label: "5 段 (IF/ID/EX/MEM/WB)" },
        { value: 6, label: "6 段超流水线" },
      ],
      defaultValue: 5,
    },
    { id: "dt", label: "时钟周期 Δt (ns)", kind: "range", min: 1, max: 5, step: 1, defaultValue: 2 },
  ],
  buildSteps(inputs): LessonStep[] {
    const n = Number(inputs.nInst ?? 8);
    const k = Number(inputs.stages ?? 5);
    const dt = Number(inputs.dt ?? 2);

    const pipeCycles = k + n - 1;
    const seqCycles = k * n;
    const pipeNs = pipeCycles * dt;
    const seqNs = seqCycles * dt;
    const speedup = (seqCycles / pipeCycles).toFixed(2);
    const tp = (n / pipeNs).toFixed(3); // inst/ns = GIPS
    const tpMax = (1 / dt).toFixed(3);
    const eff = ((n / pipeCycles) * 100).toFixed(1);

    const shownInsts = Math.min(4, n);
    const stageNames = k === 4 ? ["IF", "ID", "EX", "WB"] : k === 5 ? ["IF", "ID", "EX", "MEM", "WB"] : ["IF1", "IF2", "ID", "EX", "MEM", "WB"];
    const bars: Array<{ label: string; start: number; end: number; lane: number; tone: "normal" | "active" | "alert" | "ok" | "accent" }> = [];
    for (let i = 0; i < shownInsts; i++) {
      for (let s = 0; s < k; s++) {
        bars.push({
          label: `I${i + 1}:${stageNames[s]}`,
          start: i + s,
          end: i + s + 1,
          lane: i,
          tone: s === 0 ? "accent" : s === k - 1 ? "ok" : "active",
        });
      }
    }

    return [
      {
        id: "co-28-s0",
        index: 0,
        operatorCall: `pipe.schedule(k=${k}, n=${n}, dt=${dt}ns)`,
        focusLabel: `前 ${shownInsts} 条指令时空图：第 1 条耗时 ${k} 拍，后续每拍流出 1 条`,
        focusIds: ["pipe-gantt"],
        kidAction: `第 1 条指令像排头兵走完 ${k} 个工位（第 ${k} 拍完工），后面每条指令紧贴着错开 1 拍进场，到了第 ${pipeCycles} 拍全部 ${n} 条完工！`,
        kidWhy: `流水线没有让“单条指令”变快（单条反而多了锁存器开销），它是靠让多条指令重叠执行来提高总吞吐！`,
        formalAction: `${k} 段流水线执行 ${n} 条指令共需 T_k = (k + n - 1)Δt = (${k} + ${n} - 1) × ${dt}ns = ${pipeCycles} 拍（${pipeNs} ns）；非流水串行需 ${seqCycles} 拍（${seqNs} ns）。`,
        formalWhy: `各段耗时不等时，时钟周期 Δt 由最慢段（瓶颈段）加流水段锁存器延迟共同决定！`,
        analogyBoundary: {
          whereItBreaks: "理想公式假设所有段耗时相等且无锁存器开销；现实中段间必须加流水线寄存器（IF/ID、ID/EX 等）。",
          examTruth: "408 必考：流水线只能提高吞吐率，不能缩短单条指令的执行时间（单条反而因锁存器延迟和木桶效应略微变长）！",
        },
        sceneState: {
          headline: `步骤 1 · ${k} 级流水线时空图（展示 I1~I${shownInsts}，共 ${n} 条）`,
          formula: `总拍数 = k + n - 1 = ${k} + ${n} - 1 = ${pipeCycles} 拍（${pipeNs} ns）`,
          bars,
          maxTime: shownInsts + k - 1,
          metrics: [
            { k: "流水总耗时", v: `${pipeCycles} 拍 (${pipeNs}ns)` },
            { k: "串行总耗时", v: `${seqCycles} 拍 (${seqNs}ns)` },
            { k: "装入排空", v: `${k - 1} 拍` },
            { k: "流水段数 k", v: `${k} 段` },
          ],
          invariant: `时空图无冲突：同一时钟拍内每条指令占据互不相同的流水段`,
        },
      },
      {
        id: "co-28-s1",
        index: 1,
        operatorCall: `pipe.metrics(k=${k}, n=${n}, dt=${dt})`,
        focusLabel: `加速比 S = ${speedup}，实际吞吐率 TP = ${tp} 条/ns，效率 E = ${eff}%`,
        focusIds: ["pipe-metrics"],
        kidAction: `算一算提速成绩单：比串行快了 ${speedup} 倍，设备平均干活率达到 ${eff}%！如果你把指令数 n 调大到 20，加速比会越来越逼近 ${k}.00 倍！`,
        kidWhy: `车队越长，开头那 ${k - 1} 拍“等第一辆车出厂”的启动成本摊薄得越少！`,
        formalAction: `S = kn/(k+n-1) = ${seqCycles}/${pipeCycles} = ${speedup}；TP = n/T_k = ${n}/${pipeNs} = ${tp} 条/ns（最大 TP_max = 1/${dt} = ${tpMax} 条/ns）；效率 E = S/k = ${eff}%。`,
        formalWhy: `当各段耗时相等时，效率 E 恰好等于实际吞吐率与最大吞吐率之比（E = TP / TP_max = S / k）。`,
        analogyBoundary: null,
        prompt: {
          question: `${k} 段理想流水线执行 ${n} 条无冲突指令（Δt=${dt}ns），总拍数与理论极限加速比（n→∞）分别是？`,
          ungraded: true,
          choices: [
            {
              id: "ok",
              label: `${pipeCycles} 拍，极限加速比 ${k}`,
              isCorrect: true,
              feedback: `完全正确！k + n - 1 = ${pipeCycles} 拍，且 n→∞ 时 S = kn/(k+n-1) → k = ${k}。`,
            },
            {
              id: "bad",
              label: `${k + n} 拍，极限加速比 ${k - 1}`,
              isCorrect: false,
              feedback: `注意公式是 k + n - 1（不是 k + n），且极限加速比等于段数 k = ${k}！`,
            },
          ],
        },
        sceneState: {
          headline: `步骤 2 · 流水线三大性能指标（S / TP / E）`,
          formula: `S = ${speedup} (极限 ${k}) | TP = ${tp} 条/ns (极限 ${tpMax}) | E = ${eff}%`,
          cells: [
            { label: "加速比 S", value: `${speedup}×`, sub: `极限 ${k}×`, tone: "ok" },
            { label: "实际吞吐率 TP", value: `${tp}`, sub: `条/ns (GIPS)`, tone: "active" },
            { label: "最大吞吐率", value: `${tpMax}`, sub: `1 / ${dt}ns`, tone: "accent" },
            { label: "流水线效率 E", value: `${eff}%`, sub: `S / k`, tone: "ok" },
          ],
          metrics: [
            { k: "S = kn/(k+n-1)", v: speedup },
            { k: "TP = n/T_k", v: `${tp} GIPS` },
            { k: "E = n/(k+n-1)", v: `${eff}%` },
            { k: "单条延迟", v: `${k * dt} ns (未缩短)` },
          ],
          invariant: `等长流水线恒等式：E === S / k === TP / TP_max`,
        },
      },
      {
        id: "co-28-s2",
        index: 2,
        operatorCall: `pipe.bottleneckCheck(dt=${dt})`,
        focusLabel: `为什么超流水线不是段数越多越好？`,
        focusIds: ["pipe-limit"],
        kidAction: `如果把工位切得太碎，每两个工位之间都要装一扇“传送门”（锁存器），过门时间越来越大，而且一旦分支猜错要倒掉的半成品也更多！`,
        kidWhy: `所以经典 RISC 停在 5 级，现代 CPU 一般也控制在 14~20 级左右。`,
        formalAction: `段数 k 过大带来三大副作用：① 流水段锁存器开销占比上升；② 各段难以绝对均衡（木桶效应）；③ 数据/控制冒险带来的停顿与冲刷惩罚拍数显著增大。`,
        formalWhy: `408 常考：若某段耗时显著长于其他段，可将瓶颈段细分或并联多个同类功能部件来提升吞吐率。`,
        analogyBoundary: null,
        sceneState: {
          headline: `步骤 3 · 流水线瓶颈与锁存器开销约束`,
          formula: `Δt = max(t_i) + t_latch · 瓶颈段决定全线最高主频`,
          flow: [
            { id: "l1", label: "IF/ID 锁存器", sub: "存 PC+4, IR", tone: "normal" },
            { id: "l2", label: "ID/EX 锁存器", sub: "存源操作数, 控制信号", tone: "active" },
            { id: "l3", label: "EX/MEM 锁存器", sub: "存 ALU 结果", tone: "accent" },
            { id: "l4", label: "MEM/WB 锁存器", sub: "存访存/写回数据", tone: "ok" },
          ],
          metrics: [
            { k: "段间锁存器", v: `${k - 1} 组` },
            { k: "频率决定者", v: "最慢流水段" },
            { k: "化解瓶颈法", v: "细分瓶颈段" },
            { k: "三大冒险", v: "结构/数据/控制" },
          ],
          invariant: `流水线寄存器隔离各段时钟节拍，确保控制信号随指令逐拍流动`,
        },
      },
    ];
  },
  steps: [],
};
CO_LAB_28.steps = CO_LAB_28.buildSteps!({ nInst: 8, stages: 5, dt: 2 });

/* ============================================================================
 * 29. 数据冒险检测（RAW）与 EX→EX / MEM→EX 旁路转发
 * ==========================================================================*/
const CO_LAB_29: InteractiveLesson = {
  id: "co-lab-29",
  title: "数据冒险检测（RAW）与 EX→EX / MEM→EX 旁路转发",
  subject: "CO",
  family: "cpu-pipeline",
  difficulty: "408 组原大题必考",
  examLinkLabel: "指令流水线 · 写后读 RAW 检测条件与数据旁路（Forwarding）",
  knowledgeId: "co.cpu.data_hazard",
  prerequisites: ["五级流水线 IF/ID/EX/MEM/WB", "寄存器堆前半拍写后半拍读"],
  learningGoal:
    "调节生产者与消费者的指令间隔，对比开启/关闭旁路转发的停顿拍数，掌握 EX→EX 与 MEM→EX 两条黄金转发路径。",
  zeroIntro: {
    terms: ["RAW（写后读）数据冒险", "旁路转发（Forwarding / Bypassing）", "硬件阻塞（Stall / Bubble）"],
    prereq: "知道 ALU 算完结果在 EX 末就已诞生，但正常要等到 WB 才写回寄存器堆。",
    whyUse: "408 大题高频给你一段 5~8 条 RISC 汇编，让你标出所有 RAW 相关、写出转发路径并算总时钟周期！",
  },
  summaryKid:
    "哥哥在厨房刚炒好菜（EX 刚算完），不用非等端上餐桌（WB 写回寄存器），直接通过传菜小窗口（旁路转发）递给紧跟着要吃的弟弟，1 拍都不用等！",
  summaryFormal:
    "在五级顺序流水线中，仅 RAW 会引发数据冒险；通过 EX/MEM→EX 与 MEM/WB→EX 旁路转发，可完全消除 ALU-ALU 型 RAW 停顿。",
  controls: [
    {
      id: "dist",
      label: "生产者 ADD 与消费者 SUB 的间隔",
      kind: "select",
      options: [
        { value: 1, label: "紧邻（间隔 1 条：I1 → I2）" },
        { value: 2, label: "隔 1 条（间隔 2 条：I1 → I3）" },
        { value: 3, label: "隔 2 条（间隔 3 条：I1 → I4，同拍 WB/ID）" },
      ],
      defaultValue: 1,
    },
    {
      id: "fwd",
      label: "数据旁路转发（Forwarding）",
      kind: "select",
      options: [
        { value: "on", label: "开启旁路转发" },
        { value: "off", label: "关闭转发（硬件插气泡阻塞）" },
      ],
      defaultValue: "on",
    },
  ],
  buildSteps(inputs): LessonStep[] {
    const dist = Number(inputs.dist ?? 1);
    const fwd = String(inputs.fwd ?? "on") === "on";

    // Without forwarding (assuming split-cycle regfile: WB writes 1st half, ID reads 2nd half):
    // dist=1: I1 WB at T5, I2 ID needs T5 -> normal ID at T3 -> stall 2 cycles!
    // dist=2: I1 WB at T5, I3 ID at T4 -> stall 1 cycle!
    // dist=3: I1 WB at T5, I4 ID at T5 -> 0 stall (half-cycle write/read)!
    const stallNoFwd = Math.max(0, 3 - dist);
    const actualStall = fwd ? 0 : stallNoFwd;
    const pathName =
      dist === 1
        ? "EX/MEM → EX（EX→EX 旁路）"
        : dist === 2
          ? "MEM/WB → EX（MEM→EX 旁路）"
          : "寄存器堆前半拍写、后半拍读（无停顿）";

    const i2Start = dist;
    const bars: Array<{ label: string; start: number; end: number; lane: number; tone: "normal" | "active" | "alert" | "ok" | "accent" }> = [
      { label: "I1:IF", start: 0, end: 1, lane: 0, tone: "normal" },
      { label: "I1:ID", start: 1, end: 2, lane: 0, tone: "normal" },
      { label: "I1:EX(产R1)", start: 2, end: 3, lane: 0, tone: "accent" },
      { label: "I1:MEM", start: 3, end: 4, lane: 0, tone: "normal" },
      { label: "I1:WB", start: 4, end: 5, lane: 0, tone: "ok" },
      { label: `I${dist + 1}:IF`, start: i2Start, end: i2Start + 1, lane: 1, tone: "normal" },
    ];
    for (let b = 0; b < actualStall; b++) {
      bars.push({ label: "气泡", start: i2Start + 1 + b, end: i2Start + 2 + b, lane: 1, tone: "alert" });
    }
    const idStart = i2Start + 1 + actualStall;
    bars.push(
      { label: `I${dist + 1}:ID`, start: idStart, end: idStart + 1, lane: 1, tone: "active" },
      { label: `I${dist + 1}:EX(用R1)`, start: idStart + 1, end: idStart + 2, lane: 1, tone: fwd && dist <= 2 ? "ok" : "active" },
      { label: `I${dist + 1}:MEM`, start: idStart + 2, end: idStart + 3, lane: 1, tone: "normal" },
      { label: `I${dist + 1}:WB`, start: idStart + 3, end: idStart + 4, lane: 1, tone: "normal" },
    );

    const totalCycles = idStart + 4;

    return [
      {
        id: "co-29-s0",
        index: 0,
        operatorCall: `hazard.detectRAW(prod="ADD R1,R2,R3", cons="SUB R4,R1,R5", dist=${dist})`,
        focusLabel: `检测到 RAW 相关：I1 写 R1，I${dist + 1} 读 R1（间隔 ${dist} 条）`,
        focusIds: ["raw-det"],
        kidAction: `I1 正在算新的 R1，可紧跟在后面的 I${dist + 1} 马上就要用 R1！如果不处理，I${dist + 1} 就会读到过时的旧 R1！`,
        kidWhy: `按顺序发射的五级流水线里，只有「先写后读（RAW）」会真的出事故，WAR 和 WAW 不会发生！`,
        formalAction: `检测条件：${dist === 1 ? "EX/MEM.RegWrite && EX/MEM.Rd == ID/EX.Rs (R1)" : dist === 2 ? "MEM/WB.RegWrite && MEM/WB.Rd == ID/EX.Rs (R1)" : "I1 的 WB 与 I4 的 ID 落在同一周期 T5"}。`,
        formalWhy: `若无转发（采用前半拍写、后半拍读寄存器堆），间隔 ${dist} 条将导致 ${stallNoFwd} 拍停顿；开启旁路转发后停顿降为 0 拍！`,
        analogyBoundary: null,
        sceneState: {
          headline: `步骤 1 · RAW 数据相关检测（间隔 ${dist} 条 · ${fwd ? "旁路开启" : "旁路关闭"}）`,
          formula: `I1: ADD R1, R2, R3  ──(R1 RAW)──▶  I${dist + 1}: SUB R4, R1, R5`,
          flow: [
            { id: "h1", label: "I1 (生产者)", sub: "写目的寄存器 R1", tone: "accent" },
            { id: "h2", label: `间隔 ${dist} 条`, sub: dist <= 2 ? "触发 RAW 冒险" : "同拍 WB/ID", tone: dist <= 2 ? "alert" : "ok" },
            { id: "h3", label: `I${dist + 1} (消费者)`, sub: "读源寄存器 R1", tone: "active" },
          ],
          metrics: [
            { k: "冒险类型", v: "RAW (写后读)" },
            { k: "无转发停顿", v: `${stallNoFwd} 拍` },
            { k: "当前停顿", v: `${actualStall} 拍` },
            { k: "解决路径", v: dist === 1 ? "EX→EX" : dist === 2 ? "MEM→EX" : "半拍读写" },
          ],
          invariant: `顺序五级流水线只存在 RAW 冒险，不存在 WAR / WAW 冒险`,
        },
      },
      {
        id: "co-29-s1",
        index: 1,
        operatorCall: `pipe.runForwarding(dist=${dist}, fwd=${fwd})`,
        focusLabel: `流水线时空图：停顿 ${actualStall} 拍，完工于第 ${totalCycles} 拍`,
        focusIds: ["raw-gantt"],
        kidAction: fwd
          ? `旁路直通车发车！I1 刚算完 R1，走「${pathName}」直接送进 I${dist + 1} 的 ALU 输入口，0 气泡丝滑通过！`
          : `关闭旁路只能硬等！I${dist + 1} 在 ID 阶段被塞入 ${actualStall} 个红色气泡，直到 I1 在第 5 拍 WB 写回寄存器才放行！`,
        kidWhy: `每个气泡都浪费了 1 整个时钟周期，开启旁路转发直接省下 ${stallNoFwd} 拍！`,
        formalAction: `路径：${pathName}。当前总执行周期 = ${totalCycles} 拍（插入气泡 = ${actualStall} 拍）。`,
        formalWhy: `注意：当 EX/MEM 与 MEM/WB 同时匹配同一源寄存器时（连续两条指令写同一寄存器），必须优先选择更新的 EX/MEM 转发结果！`,
        analogyBoundary: {
          whereItBreaks: "旁路转发能解决所有 ALU→ALU 型 RAW，但对紧邻的 Load-Use（LW 后立刻用）仍无法消除全部气泡！",
          examTruth: "408 必背：ALU→ALU 靠 EX→EX 转发做到 0 停顿；LW→ALU 即使有转发也至少停顿 1 拍（见下一实验）。",
        },
        prompt: {
          question: `I1(ADD R1) 与 I${dist + 1}(SUB 读 R1) 间隔 ${dist} 条，若开启旁路转发，停顿拍数与使用的转发通道是？`,
          ungraded: true,
          choices: [
            {
              id: "ok",
              label: `0 拍停顿；通道：${pathName}`,
              isCorrect: true,
              feedback: `非常准确！ALU-ALU 依赖配合旁路转发（及半拍读写寄存器堆）可实现 0 拍停顿。`,
            },
            {
              id: "bad",
              label: `${Math.max(1, stallNoFwd)} 拍停顿；必须等 WB 完成`,
              isCorrect: false,
              feedback: `开启旁路转发后不需要等 WB 写回寄存器堆，ALU 刚算完就能直接送给下条指令的 EX 段！`,
            },
          ],
        },
        sceneState: {
          headline: `步骤 2 · 流水线时空图（${fwd ? "旁路转发 0 气泡" : `无转发插 ${actualStall} 气泡`}）`,
          formula: `解决机制：${pathName} · 完工拍数 = T${totalCycles}`,
          bars,
          maxTime: totalCycles,
          metrics: [
            { k: "插入气泡", v: `${actualStall} 拍` },
            { k: "总完工拍", v: `T${totalCycles}` },
            { k: "转发通道", v: fwd ? (dist === 1 ? "EX/MEM→EX" : dist === 2 ? "MEM/WB→EX" : "半拍读写") : "已关闭" },
            { k: "节省拍数", v: `${fwd ? stallNoFwd : 0} 拍` },
          ],
          invariant: `旁路转发必须满足时间因果性：源段结束时刻 ≤ 目标段开始时刻`,
        },
      },
      {
        id: "co-29-s2",
        index: 2,
        operatorCall: `hazard.priorityRule()`,
        focusLabel: `双重 RAW 冲突优先级：EX/MEM 永远优先于 MEM/WB`,
        focusIds: ["raw-prio"],
        kidAction: `如果 I1 和 I2 都改了 R1，I3 读 R1 时该听谁的？当然听离自己更近的 I2（EX/MEM），不能拿 I1 的老黄历！`,
        kidWhy: `硬件多路选择器 MUX 会先检查 EX/MEM.Rd，只有它不匹配时才退而求其次检查 MEM/WB.Rd。`,
        formalAction: `双重前递优先级：ForwardA = 10 (EX/MEM) 优先于 01 (MEM/WB)，且必须附加 Rd ≠ R0（零号寄存器不可写）过滤条件。`,
        formalWhy: `408 细节考点：忘记判 Rd ≠ 0 会导致把本该是 0 的 R0 误转发成脏数据。`,
        analogyBoundary: null,
        sceneState: {
          headline: `步骤 3 · 转发多路选择器（MUX）优先级规则`,
          formula: `优先 EX/MEM(最新) > MEM/WB(次新) > 寄存器堆(默认) · 且 Rd ≠ R0`,
          cells: [
            { label: "Forward=10", value: "EX/MEM→EX", sub: "最高优先级", tone: "ok" },
            { label: "Forward=01", value: "MEM/WB→EX", sub: "次优先级", tone: "active" },
            { label: "Forward=00", value: "ID/EX 原值", sub: "无冒险默认", tone: "normal" },
            { label: "过滤守卫", value: "Rd ≠ 0", sub: "忽略 R0 写", tone: "accent" },
          ],
          metrics: [
            { k: "R0 保护", v: "Rd ≠ 0 必检" },
            { k: "顺序流水冒险", v: "仅 RAW" },
            { k: "乱序发射冒险", v: "RAW/WAR/WAW" },
            { k: "寄存器堆特性", v: "前半拍写后半拍读" },
          ],
          invariant: `数据语义等价性：旁路转发结果必须与严格串行执行结果完全一致`,
        },
      },
    ];
  },
  steps: [],
};
CO_LAB_29.steps = CO_LAB_29.buildSteps!({ dist: 1, fwd: "on" });

/* ============================================================================
 * 30. Load-Use 冒险不可避免的 1 拍气泡停顿与静态调度重排
 * ==========================================================================*/
const CO_LAB_30: InteractiveLesson = {
  id: "co-lab-30",
  title: "Load-Use 冒险：1 拍不可避免的气泡与静态调度重排",
  subject: "CO",
  family: "cpu-pipeline",
  difficulty: "408 组原必考经典",
  examLinkLabel: "指令流水线 · LW→ADD 装入-使用冒险（1 拍阻塞 + 编译器重排）",
  knowledgeId: "co.cpu.load_use",
  prerequisites: ["五级流水线各段产出时刻", "MEM→EX 旁路转发"],
  learningGoal:
    "看懂为什么即使开启全套旁路转发，LW 后紧跟 ADD 依然必须插 1 拍气泡（不能穿越时间），并体验编译器调度无关指令填槽。",
  zeroIntro: {
    terms: ["Load-Use（装入-使用）冒险", "气泡（Bubble / NOP）", "编译器静态指令调度"],
    prereq: "知道 LW 直到 MEM 段结束才从内存拿到数据，而 ADD 在 EX 段开始就需要数据。",
    whyUse: "408 真题常考“下列哪对指令即使采用转发技术仍会产生 1 个时钟周期的阻塞”——答案永远锁定 Load-Use！",
  },
  summaryKid:
    "快递（LW）要到第 4 拍（MEM）才送到家，但弟弟（ADD）第 4 拍一开头就要拆箱，连时光机都送不到！要么干等 1 拍，要么让编译器插一件无关小事填满这 1 拍！",
  summaryFormal:
    "Load-Use 冒险中 LW 在 MEM 末才产出有效数据，紧邻指令在 EX 初即需该数，违反因果律；硬件必插 1 拍气泡再经 MEM/WB→EX 转发，或由编译器静态重排无关指令消除停顿。",
  controls: [
    {
      id: "strategy",
      label: "Load-Use 化解策略",
      kind: "select",
      options: [
        { value: "stall", label: "硬件阻塞：插入 1 拍气泡 + MEM→EX 转发" },
        { value: "reorder", label: "静态调度：编译器插入 1 条无关指令 SUB" },
      ],
      defaultValue: "stall",
    },
    {
      id: "hasFwd",
      label: "是否具备 MEM/WB→EX 转发",
      kind: "select",
      options: [
        { value: "yes", label: "有转发（仅停顿 1 拍）" },
        { value: "no", label: "无转发（需停顿 2 拍）" },
      ],
      defaultValue: "yes",
    },
  ],
  buildSteps(inputs): LessonStep[] {
    const strategy = String(inputs.strategy ?? "stall");
    const hasFwd = String(inputs.hasFwd ?? "yes") === "yes";
    const stallCycles = strategy === "reorder" ? (hasFwd ? 0 : 1) : hasFwd ? 1 : 2;

    const bars: Array<{ label: string; start: number; end: number; lane: number; tone: "normal" | "active" | "alert" | "ok" | "accent" }> = [
      { label: "LW:IF", start: 0, end: 1, lane: 0, tone: "normal" },
      { label: "LW:ID", start: 1, end: 2, lane: 0, tone: "normal" },
      { label: "LW:EX", start: 2, end: 3, lane: 0, tone: "normal" },
      { label: "LW:MEM(出R1)", start: 3, end: 4, lane: 0, tone: "accent" },
      { label: "LW:WB", start: 4, end: 5, lane: 0, tone: "ok" },
    ];

    let totalCycles = 0;
    if (strategy === "stall") {
      bars.push({ label: "ADD:IF", start: 1, end: 2, lane: 1, tone: "normal" });
      bars.push({ label: "ADD:ID", start: 2, end: 3, lane: 1, tone: "active" });
      for (let b = 0; b < stallCycles; b++) {
        bars.push({ label: "气泡(NOP)", start: 3 + b, end: 4 + b, lane: 1, tone: "alert" });
      }
      const exS = 3 + stallCycles;
      bars.push(
        { label: "ADD:EX(用R1)", start: exS, end: exS + 1, lane: 1, tone: "ok" },
        { label: "ADD:MEM", start: exS + 1, end: exS + 2, lane: 1, tone: "normal" },
        { label: "ADD:WB", start: exS + 2, end: exS + 3, lane: 1, tone: "normal" },
      );
      totalCycles = exS + 3;
    } else {
      // Insert independent SUB R5, R6, R7 between LW and ADD
      bars.push(
        { label: "SUB:IF", start: 1, end: 2, lane: 1, tone: "ok" },
        { label: "SUB:ID", start: 2, end: 3, lane: 1, tone: "ok" },
        { label: "SUB:EX", start: 3, end: 4, lane: 1, tone: "ok" },
        { label: "SUB:MEM", start: 4, end: 5, lane: 1, tone: "ok" },
        { label: "SUB:WB", start: 5, end: 6, lane: 1, tone: "ok" },
      );
      bars.push({ label: "ADD:IF", start: 2, end: 3, lane: 2, tone: "normal" });
      bars.push({ label: "ADD:ID", start: 3, end: 4, lane: 2, tone: "active" });
      if (!hasFwd) {
        bars.push({ label: "气泡", start: 4, end: 5, lane: 2, tone: "alert" });
      }
      const exS = hasFwd ? 4 : 5;
      bars.push(
        { label: "ADD:EX(用R1)", start: exS, end: exS + 1, lane: 2, tone: "ok" },
        { label: "ADD:MEM", start: exS + 1, end: exS + 2, lane: 2, tone: "normal" },
        { label: "ADD:WB", start: exS + 2, end: exS + 3, lane: 2, tone: "normal" },
      );
      totalCycles = exS + 3;
    }

    return [
      {
        id: "co-30-s0",
        index: 0,
        operatorCall: `hazard.checkLoadUse(I1="LW R1,0(R2)", I2="ADD R3,R1,R4")`,
        focusLabel: `时间因果冲突：LW 在 T4 末才产出 R1，ADD 在 T4 初就要用 R1`,
        focusIds: ["lu-conflict"],
        kidAction: `LW 在第 4 拍末尾才刚把 R1 从内存取回来，可紧挨着的 ADD 第 4 拍一开场就伸手要 R1，箭头往回指——物理世界无法穿越时空！`,
        kidWhy: `硬件冒险检测单元会在 ID 段提前发现：上条是 MemRead(LW) 且目标寄存器撞了本条的源寄存器！`,
        formalAction: `Load-Use 检测条件：ID/EX.MemRead && (ID/EX.Rt == IF/ID.Rs || ID/EX.Rt == IF/ID.Rt)。因数据产生于 MEM 末（T4 末）而消费于 EX 初（T4 初），单靠旁路无法消除该 1 拍停顿。`,
        formalWhy: `控制单元必须冻结 PC 与 IF/ID 寄存器 1 拍，并将 ID/EX 的控制信号清零（注入 1 个 NOP 气泡）。`,
        analogyBoundary: null,
        sceneState: {
          headline: `步骤 1 · Load-Use 冒险检测（LW → ADD）`,
          formula: `判定：ID/EX.MemRead && (ID/EX.Rt == IF/ID.Rs/Rt) → 不可穿越时间`,
          flow: [
            { id: "lu1", label: "LW R1, 0(R2)", sub: "T4 末 (MEM 末) 产出 R1", tone: "accent" },
            { id: "lu2", label: "时间冲突!", sub: "T4 末 ↛ T4 初", tone: "alert" },
            { id: "lu3", label: "ADD R3, R1, R4", sub: "T4 初 (EX 初) 需求 R1", tone: "active" },
          ],
          metrics: [
            { k: "生产者阶段", v: "MEM 末尾 (T4)" },
            { k: "消费者阶段", v: "EX 开头 (T4)" },
            { k: "纯转发能否0停", v: "不能(必停1拍)" },
            { k: "当前气泡数", v: `${stallCycles} 拍` },
          ],
          invariant: `任何旁路转发线在时空图上只能垂直向下或向右下，绝不能向左（逆时间）`,
        },
      },
      {
        id: "co-30-s1",
        index: 1,
        operatorCall: `pipe.resolveLoadUse(strategy="${strategy}", hasFwd=${hasFwd})`,
        focusLabel:
          strategy === "stall"
            ? `硬件插 ${stallCycles} 拍气泡，第 ${totalCycles} 拍完工`
            : `编译器把无关指令 SUB 插到中间，${stallCycles} 拍气泡，3 条指令仅 ${totalCycles} 拍完工！`,
        focusIds: ["lu-gantt"],
        kidAction:
          strategy === "stall"
            ? `硬件给 ADD 塞进 ${stallCycles} 个红色气泡，把 ADD:EX 推迟到第 ${4 + stallCycles} 拍，等 LW:MEM 刚结束立刻把 R1 递过去！`
            : `聪明的编译器把后面互不相干的 SUB 提前塞进空档里干活，原本白白浪费的气泡变成有效工作，3 条指令总共才用 ${totalCycles} 拍！`,
        kidWhy: `这就是为什么 RISC 极其重视“编译器静态调度”：不动硬件，光靠重排指令顺序就能白捡性能！`,
        formalAction:
          strategy === "stall"
            ? `硬件阻塞 ${stallCycles} 拍${hasFwd ? "并配合 MEM/WB→EX 转发" : "（无转发需等 WB 完成）"}，2 条指令共耗时 ${totalCycles} 拍。`
            : `编译器将无数据相关的 SUB R5,R6,R7 调度至装入延迟槽（Load Delay Slot），${hasFwd ? "配合 MEM/WB→EX 转发实现 0 气泡" : "气泡由 2 拍减为 1 拍"}，3 条指令共耗时 ${totalCycles} 拍。`,
        formalWhy: `408 大题常让你手动重排给定 4~5 条指令的顺序以消除 Load-Use 停顿，原则是找一条既不读 LW 目的寄存器、又不改 LW 源地址寄存器的无关指令插进去！`,
        analogyBoundary: {
          whereItBreaks: "静态调度依赖编译器在编译期找到无关指令；若找不到无关指令，仍只能填 NOP。",
          examTruth: "记住硬件阻塞三动作：保持 PC 不变 + 保持 IF/ID 不变 + 将 ID/EX 控制信号清 0（插气泡）。",
        },
        prompt: {
          question: `在带有完整旁路转发的五级流水线中，LW 后紧跟使用该寄存器的 ADD，至少需停顿几拍？如何用软件法消除？`,
          ungraded: true,
          choices: [
            {
              id: "ok",
              label: `至少停顿 1 拍；编译器在中间调度 1 条无关指令可消除停顿`,
              isCorrect: true,
              feedback: `满分回答！硬件必停 1 拍（因 MEM 末才出数），软件静态调度填槽可把气泡转为有效计算。`,
            },
            {
              id: "bad",
              label: `0 拍停顿；EX→EX 转发可直接解决`,
              isCorrect: false,
              feedback: `注意 LW 的数据不是在 EX 算出来的（EX 只算有效地址），而是在 MEM 才从内存读出来的！`,
            },
          ],
        },
        sceneState: {
          headline: `步骤 2 · ${strategy === "stall" ? "硬件插气泡阻塞" : "编译器静态调度填槽"} 时空图`,
          formula: `气泡 = ${stallCycles} 拍 · 完工时刻 = T${totalCycles} · 转发 = ${hasFwd ? "开启" : "关闭"}`,
          bars,
          maxTime: totalCycles,
          metrics: [
            { k: "当前策略", v: strategy === "stall" ? "硬件阻塞" : "静态重排" },
            { k: "气泡拍数", v: `${stallCycles} 拍` },
            { k: "完工拍数", v: `T${totalCycles}` },
            { k: "转发通道", v: hasFwd ? "MEM/WB→EX" : "无转发" },
          ],
          invariant: `静态重排不改变程序数据依赖图（DAG），最终寄存器结果严格等价`,
        },
      },
      {
        id: "co-30-s2",
        index: 2,
        operatorCall: `hazard.bubbleMechanism()`,
        focusLabel: `硬件插入气泡的三步原子操作`,
        focusIds: ["lu-hw"],
        kidAction: `踩急刹车只需三下：锁住 PC 不往前走、锁住 IF/ID 不丢指令、把送进 EX 的控制开关全拧成 0（变成空跑的 NOP）！`,
        kidWhy: `控制信号全为 0 就不会写内存也不会写寄存器，安全滑过流水线。`,
        formalAction: `阻塞期间：PCWrite=0（冻结 PC）、IF/IDWrite=0（保持当前译码指令重新译码）、ID/EX 控制位清零（RegWrite=0, MemWrite=0，等价于插入一条 NOP 气泡）。`,
        formalWhy: `这是 408 数据通路控制信号填空题的经典标准表述。`,
        analogyBoundary: null,
        sceneState: {
          headline: `步骤 3 · 冒险检测单元踩刹车三信号`,
          formula: `PCWrite = 0 | IF/IDWrite = 0 | ID/EX.Ctrl = 0 (注入 NOP)`,
          cells: [
            { label: "PCWrite", value: "0 (冻结)", sub: "重取下条指令", tone: "alert" },
            { label: "IF/IDWrite", value: "0 (保持)", sub: "ADD 停留 ID", tone: "alert" },
            { label: "ID/EX.Ctrl", value: "全清 0", sub: "注入 NOP 气泡", tone: "accent" },
            { label: "LW 继续前行", value: "EX→MEM", sub: "不受阻碍", tone: "ok" },
          ],
          metrics: [
            { k: "气泡对主存", v: "MemWrite=0" },
            { k: "气泡对寄存器", v: "RegWrite=0" },
            { k: "受冻阶段", v: "IF 与 ID" },
            { k: "放行阶段", v: "EX/MEM/WB" },
          ],
          invariant: `气泡指令绝不修改任何体系结构可见状态（寄存器与主存）`,
        },
      },
    ];
  },
  steps: [],
};
CO_LAB_30.steps = CO_LAB_30.buildSteps!({ strategy: "stall", hasFwd: "yes" });

/* ============================================================================
 * 31. 控制冒险：静态/1位/2位饱和计数器分支预测与冲刷惩罚
 * ==========================================================================*/
const CO_LAB_31: InteractiveLesson = {
  id: "co-lab-31",
  title: "控制冒险：静态 / 1 位 / 2 位饱和计数器分支预测与冲刷惩罚",
  subject: "CO",
  family: "cpu-pipeline",
  difficulty: "408 组原高频重点",
  examLinkLabel: "指令流水线 · 分支预测（2 位饱和计数器）与冲刷惩罚周期",
  knowledgeId: "co.cpu.branch_pred",
  prerequisites: ["条件转移指令", "有限状态机（2 位 4 状态）"],
  learningGoal:
    "模拟连续 2 轮内层循环的分支序列，量化对比静态不跳转、1 位预测与 2 位饱和计数器的命中率与冲刷惩罚周期。",
  zeroIntro: {
    terms: ["控制冒险（分支冒险）", "流水线冲刷（Flush）", "2 位饱和计数器（SNT/WNT/WT/ST）"],
    prereq: "知道循环体最后一次判断会退出循环（不跳转 N），其余都会跳回循环头（跳转 T）。",
    whyUse: "408 非常爱考“为什么 2 位分支预测比 1 位在嵌套循环中准确率高得多”——亲手跑一遍循环就终身难忘！",
  },
  summaryKid:
    "1 位预测器像墙头草，循环最后一次没跳它立刻叛变，下次重进循环又猜错！2 位预测器要连错两次才改主意，稳稳守住循环高命中率！",
  summaryFormal:
    "对嵌套循环分支序列（每轮 k-1 次 T 后 1 次 N）运行静态/1位/2位饱和计数器预测，统计误预测次数与冲刷惩罚总周期。",
  controls: [
    {
      id: "pred",
      label: "分支预测策略",
      kind: "select",
      options: [
        { value: "static_nt", label: "静态预测：总预测不跳转 (NT)" },
        { value: "1bit", label: "1 位动态预测器（初始 T）" },
        { value: "2bit", label: "2 位饱和计数器（初始 11 强跳）" },
      ],
      defaultValue: "2bit",
    },
    { id: "iters", label: "每轮内层循环迭代次数 k", kind: "range", min: 3, max: 7, step: 1, defaultValue: 5 },
    { id: "penalty", label: "误预测冲刷惩罚（拍/次）", kind: "range", min: 1, max: 3, step: 1, defaultValue: 2 },
  ],
  buildSteps(inputs): LessonStep[] {
    const pred = String(inputs.pred ?? "2bit");
    const k = Number(inputs.iters ?? 5);
    const penalty = Number(inputs.penalty ?? 2);

    // Simulate 2 outer iterations of an inner loop of length k:
    // Each inner loop has (k-1) Taken ('T') followed by 1 Not-Taken ('N')
    const seq: Array<"T" | "N"> = [];
    for (let o = 0; o < 2; o++) {
      for (let i = 0; i < k - 1; i++) seq.push("T");
      seq.push("N");
    }

    let state1 = 1; // 1=T, 0=N
    let state2 = 3; // 3=11(ST), 2=10(WT), 1=01(WNT), 0=00(SNT)
    let misses = 0;
    const trace: Array<{ idx: number; actual: "T" | "N"; guess: "T" | "N"; hit: boolean; stateAfter: string }> = [];

    for (let i = 0; i < seq.length; i++) {
      const actual = seq[i];
      let guess: "T" | "N" = "N";
      let stateAfter = "NT";
      if (pred === "static_nt") {
        guess = "N";
        stateAfter = "固定NT";
      } else if (pred === "1bit") {
        guess = state1 === 1 ? "T" : "N";
        state1 = actual === "T" ? 1 : 0;
        stateAfter = state1 === 1 ? "1(T)" : "0(N)";
      } else {
        guess = state2 >= 2 ? "T" : "N";
        if (actual === "T") state2 = Math.min(3, state2 + 1);
        else state2 = Math.max(0, state2 - 1);
        stateAfter = ["00", "01", "10", "11"][state2];
      }
      const hit = guess === actual;
      if (!hit) misses++;
      trace.push({ idx: i + 1, actual, guess, hit, stateAfter });
    }

    const totalBranches = seq.length;
    const hits = totalBranches - misses;
    const acc = ((hits / totalBranches) * 100).toFixed(1);
    const totalPenalty = misses * penalty;

    return [
      {
        id: "co-31-s0",
        index: 0,
        operatorCall: `branch.buildSequence(outer=2, inner=${k})`,
        focusLabel: `构造 2 轮循环共 ${totalBranches} 次分支：每轮 ${k - 1} 次 T + 1 次 N`,
        focusIds: ["bp-seq"],
        kidAction: `外层循环跑 2 遍，每次里头绕 ${k} 圈：前 ${k - 1} 次都跳回开头（T），最后第 ${k} 次才走出循环（N）！`,
        kidWhy: `如果 CPU 在译码/执行前猜错了方向，已经溜进流水线的 ${penalty} 条错误指令就必须全部清空（冲刷）！`,
        formalAction: `真实分支结果序列（长 ${totalBranches}）：${seq.join(" ")}。每次误预测需冲刷后续已预取的指令，产生 ${penalty} 拍分支惩罚。`,
        formalWhy: `动态分支预测器（BHT/BTB）利用程序时间局部性预测方向与目标地址，是现代流水线维持高 IPC 的生命线。`,
        analogyBoundary: null,
        sceneState: {
          headline: `步骤 1 · 2 轮嵌套循环分支轨迹（共 ${totalBranches} 次）`,
          formula: `序列：${seq.slice(0, k).join("")} | ${seq.slice(k).join("")}（每错 1 次罚 ${penalty} 拍）`,
          cells: trace.slice(0, 10).map((t) => ({
            label: `#${t.idx} 实:${t.actual}`,
            value: t.hit ? "✓中" : "✗错",
            sub: `猜${t.guess}→${t.stateAfter}`,
            tone: t.hit ? "ok" : "alert",
          })),
          metrics: [
            { k: "预测器类型", v: pred === "static_nt" ? "静态 NT" : pred === "1bit" ? "1 位动态" : "2 位饱和" },
            { k: "总分支次数", v: `${totalBranches} 次` },
            { k: "命中 / 误预测", v: `${hits} / ${misses}` },
            { k: "总冲刷惩罚", v: `${totalPenalty} 拍` },
          ],
          invariant: `误预测总开销 = 误预测次数(${misses}) × 单次冲刷惩罚(${penalty} 拍) = ${totalPenalty} 拍`,
        },
      },
      {
        id: "co-31-s1",
        index: 1,
        operatorCall: `branch.comparePredictors(k=${k}, penalty=${penalty})`,
        focusLabel: `命中率 ${acc}%（误预测 ${misses} 次，总罚 ${totalPenalty} 拍）`,
        focusIds: ["bp-eval"],
        kidAction:
          pred === "2bit"
            ? `2 位饱和计数器太稳了！第一轮退出循环（N）只是把状态从 11 降到 10（弱跳），下一轮重进循环依然猜 T，稳稳命中！`
            : pred === "1bit"
              ? `1 位预测器在第一轮退出循环后立刻翻脸变成 0(N)，结果第二轮刚进循环就白白猜错 1 次！`
              : `静态永远猜不跳，每次循环往回跳都要踩坑，2 轮下来错了整整 ${misses} 次！`,
        kidWhy: `2 位计数器需要连续两次反向结果才翻转预测方向，完美免疫循环退出那 1 次“偶发异常”！`,
        formalAction: `2 轮循环统计：静态 NT 误预测 ${2 * (k - 1)} 次；1 位（初态 T）误预测 3 次（两轮退出 + 第2轮重入）；2 位（初态 11）仅误预测 2 次（仅两轮退出）。当前策略命中率 = ${acc}%。`,
        formalWhy: `408 经典结论：内层循环迭代 k 次时，1 位预测器每轮错 2 次（准确率 (k-2)/k），2 位饱和计数器稳定后每轮仅错 1 次（准确率 (k-1)/k）！`,
        analogyBoundary: {
          whereItBreaks: "饱和计数器到顶（11）再遇 T 保持 11，到底（00）再遇 N 保持 00，不是模 4 回绕计数！",
          examTruth: "408 状态转换图必考：00(SNT) ⇄ 01(WNT) ⇄ 10(WT) ⇄ 11(ST)，高位(bit1)决定预测方向。",
        },
        prompt: {
          question: `本实验中（2 轮循环，每轮 ${k} 次分支，罚 ${penalty} 拍），当前策略「${pred}」的总误预测次数与冲刷惩罚拍数是？`,
          ungraded: true,
          choices: [
            {
              id: "ok",
              label: `误预测 ${misses} 次，共罚 ${totalPenalty} 拍`,
              isCorrect: true,
              feedback: `完全正确！准确率 ${acc}%，总冲刷惩罚 = ${misses} × ${penalty} = ${totalPenalty} 拍。`,
            },
            {
              id: "bad",
              label: `误预测 ${misses + 1} 次，共罚 ${(misses + 1) * penalty} 拍`,
              isCorrect: false,
              feedback: `再对照上方表格数一数标红的「✗错」格数哦！`,
            },
          ],
        },
        sceneState: {
          headline: `步骤 2 · 三种分支预测器总惩罚周期对比（2 轮 × ${k} 次）`,
          formula: `静态NT: ${2 * (k - 1) * penalty}拍 | 1位: ${3 * penalty}拍 | 2位饱和: ${2 * penalty}拍`,
          bars: [
            { label: `静态 NT (${2 * (k - 1)}错 · ${2 * (k - 1) * penalty}拍)`, start: 0, end: 2 * (k - 1) * penalty, lane: 0, tone: "alert" },
            { label: `1位动态 (3错 · ${3 * penalty}拍)`, start: 0, end: 3 * penalty, lane: 1, tone: "accent" },
            { label: `2位饱和 (2错 · ${2 * penalty}拍)`, start: 0, end: 2 * penalty, lane: 2, tone: "ok" },
          ],
          maxTime: Math.max(2 * (k - 1) * penalty, 4),
          metrics: [
            { k: "当前命中率", v: `${acc}%` },
            { k: "当前总罚拍", v: `${totalPenalty} 拍` },
            { k: "2位稳定准确率", v: `${(((k - 1) / k) * 100).toFixed(1)}%` },
            { k: "1位稳定准确率", v: `${(((k - 2) / k) * 100).toFixed(1)}%` },
          ],
          invariant: `2 位饱和计数器高位为 1(10/11) 预测跳转，高位为 0(00/01) 预测不跳转`,
        },
      },
      {
        id: "co-31-s2",
        index: 2,
        operatorCall: `branch.fsm2Bit()`,
        focusLabel: `2 位饱和计数器四态跃迁速记`,
        focusIds: ["bp-fsm"],
        kidAction: `四个等级：强不跳(00) ↔ 弱不跳(01) ↔ 弱跳(10) ↔ 强跳(11)。真跳了就 +1（封顶 11），没跳就 -1（保底 00）！`,
        kidWhy: `只要处在 11（强跳），挨一次“没跳”也只退到 10（依然猜跳），完美抗抖动！`,
        formalAction: `饱和加减规则：Taken → state = min(3, state+1)；Not-Taken → state = max(0, state-1)。配合分支目标缓冲器 BTB 可在 IF 阶段即给出目标地址。`,
        formalWhy: `408 常考：将分支判断提前到 ID 阶段（加专用比较器与加法器）也可将误预测冲刷惩罚减至 1 拍。`,
        analogyBoundary: null,
        sceneState: {
          headline: `步骤 3 · 2 位饱和计数器四态机（T 加 1 封顶，N 减 1 保底）`,
          formula: `00(SNT) ⇄ 01(WNT) ⇄ 10(WT) ⇄ 11(ST)`,
          flow: [
            { id: "s00", label: "00 强不跳", sub: "预测 N", tone: "alert" },
            { id: "s01", label: "01 弱不跳", sub: "预测 N", tone: "accent" },
            { id: "s10", label: "10 弱跳转", sub: "预测 T", tone: "active" },
            { id: "s11", label: "11 强跳转", sub: "预测 T", tone: "ok" },
          ],
          metrics: [
            { k: "翻转阈值", v: "需连错 2 次" },
            { k: "预测方向位", v: "最高位 MSB" },
            { k: "硬件开销", v: "每表项 2 bit" },
            { k: "目标地址缓存", v: "BTB" },
          ],
          invariant: `饱和算术无回绕：11 + T = 11，00 + N = 00`,
        },
      },
    ];
  },
  steps: [],
};
CO_LAB_31.steps = CO_LAB_31.buildSteps!({ pred: "2bit", iters: 5, penalty: 2 });

/* ============================================================================
 * 32. 集中式总线仲裁（链式查询 / 计数器定时 / 独立请求）对比
 * ==========================================================================*/
const CO_LAB_32: InteractiveLesson = {
  id: "co-lab-32",
  title: "集中式总线仲裁（链式查询 / 计数器定时 / 独立请求）对比",
  subject: "CO",
  family: "cpu-pipeline",
  difficulty: "408 组原高频辨析",
  examLinkLabel: "总线系统 · 控制线根数公式（3 / 2+⌈log2 n⌉ / 2n+1）与优先级",
  knowledgeId: "co.bus.arbitration",
  prerequisites: ["二进制地址线位宽 ceil(log2 n)", "总线主设备概念"],
  learningGoal:
    "调节总线设备数 n 与仲裁方案，精确计算控制线根数、优先级灵活性、响应速度与容错能力。",
  zeroIntro: {
    terms: ["总线请求 BR / 总线同意 BG / 总线忙 BS", "菊花链（Daisy Chain）", "总线仲裁器"],
    prereq: "知道 n 个设备编号需要 ceil(log2 n) 根地址线。",
    whyUse: "408 选择题几乎隔年考“n 个设备采用计数器定时查询/独立请求需要几根控制线”以及“谁对电路故障最敏感”！",
  },
  summaryKid:
    "大家抢麦发言有三种裁判法：链式查询像接力传话筒（靠前的总先抢到、中间断了后面全完）；计数器像摇号叫号；独立请求像每人一条直通热线！",
  summaryFormal:
    "量化对比三种集中式总线仲裁方式的控制线数量、仲裁延迟、优先级可调性与单点故障敏感度。",
  controls: [
    {
      id: "scheme",
      label: "集中式总线仲裁方案",
      kind: "select",
      options: [
        { value: "daisy", label: "链式查询（菊花链）" },
        { value: "counter", label: "计数器定时查询" },
        { value: "indep", label: "独立请求方式" },
      ],
      defaultValue: "counter",
    },
    {
      id: "devices",
      label: "挂接设备总数 n",
      kind: "select",
      options: [
        { value: 4, label: "4 台设备" },
        { value: 8, label: "8 台设备" },
        { value: 16, label: "16 台设备" },
      ],
      defaultValue: 8,
    },
    { id: "reqId", label: "发出请求的设备号", kind: "range", min: 0, max: 7, step: 1, defaultValue: 5 },
  ],
  buildSteps(inputs): LessonStep[] {
    const scheme = String(inputs.scheme ?? "counter");
    const n = Number(inputs.devices ?? 8);
    const reqId = Math.min(Number(inputs.reqId ?? 5), n - 1);
    const addrLines = Math.ceil(Math.log2(n));

    const linesDaisy = 3; // BR, BG, BS
    const linesCounter = 2 + addrLines; // BR, BS + ceil(log2 n) 设备地址线
    const linesIndep = 2 * n + 1; // n×BR + n×BG + 1×BS (部分教材不计BS记2n，这里注明含BS)

    const curLines = scheme === "daisy" ? linesDaisy : scheme === "counter" ? linesCounter : linesIndep;
    const schemeName = scheme === "daisy" ? "链式查询" : scheme === "counter" ? "计数器定时查询" : "独立请求";

    return [
      {
        id: "co-32-s0",
        index: 0,
        operatorCall: `bus.arbitrate(scheme="${scheme}", n=${n}, req=Dev${reqId})`,
        focusLabel: `${schemeName}（n=${n}）：需控制线 ${curLines} 根，授予设备 #${reqId}`,
        focusIds: ["bus-arb"],
        kidAction:
          scheme === "daisy"
            ? `BG 同意信号从 0 号设备一站一站往后传，传到第 ${reqId} 号设备才被截胡；如果前面任何一台坏了，信号就断在半路！`
            : scheme === "counter"
              ? `仲裁器用 ${addrLines} 根地址线从 0 开始依次报号，报到 #${reqId} 时它立刻举手拉起 BS（总线忙）拿到控制权！`
              : `每台设备都有直连仲裁器的专属 BR/BG 热线（共 ${2 * n} 根 + 1 根 BS），仲裁器瞬间选出最高优先级的 #${reqId}！`,
        kidWhy: `控制线越少越省钱（链式只要 3 根），控制线越多速度越快、优先级越灵活（独立请求最快）！`,
        formalAction: `设备数 n=${n} 时：链式查询需 3 根（BR/BG/BS）；计数器定时查询需 2 + ⌈log2(${n})⌉ = ${linesCounter} 根；独立请求需 2n + 1 = ${linesIndep} 根（不计 BS 时为 ${2 * n} 根）。`,
        formalWhy: `计数器定时查询可通过改变计数器初值（如从 0 开始=固定优先级，从上次中止点继续=循环轮询）灵活调节优先级！`,
        analogyBoundary: null,
        sceneState: {
          headline: `步骤 1 · ${schemeName}工作流程（n=${n}，请求设备 #${reqId}）`,
          formula: `控制线数：链式=3 | 计数器=2+⌈log2 n⌉=${linesCounter} | 独立请求=2n+1=${linesIndep}`,
          flow: [
            { id: "a1", label: `设备 #${reqId}`, sub: scheme === "indep" ? `拉高专属 BR_${reqId}` : "拉高公共 BR", tone: "active" },
            {
              id: "a2",
              label: "总线仲裁器",
              sub: scheme === "daisy" ? `BG 串行过 ${reqId + 1} 级` : scheme === "counter" ? `计数器报号至 ${reqId}` : "并行排队电路",
              tone: "accent",
            },
            { id: "a3", label: `授予 #${reqId}`, sub: "拉高 BS 占用总线", tone: "ok" },
          ],
          metrics: [
            { k: "当前方案", v: schemeName },
            { k: "控制线数", v: `${curLines} 根` },
            { k: "优先级策略", v: scheme === "daisy" ? "固定(离近高)" : "可编程灵活" },
            { k: "单点故障", v: scheme === "daisy" ? "极敏感!" : "不敏感" },
          ],
          invariant: `同一时刻至多只有 1 台主设备拉高 BS 并驱动总线`,
        },
      },
      {
        id: "co-32-s1",
        index: 1,
        operatorCall: `bus.compareSchemes(n=${n})`,
        focusLabel: `三种集中式仲裁方式全面量化对比（n=${n}）`,
        focusIds: ["bus-cmp"],
        kidAction: `当设备涨到 ${n} 台时，链式依然稳稳只用 3 根线，计数器只温和涨到 ${linesCounter} 根，而独立请求暴涨到 ${linesIndep} 根！`,
        kidWhy: `所以扩展新设备最容易的是链式查询，但对电路故障最脆弱的也是链式查询！`,
        formalAction: `对比结论：链式查询线最少(3)、扩充易、但离仲裁器远的设备易饥饿且怕链路断开；计数器线较少(${linesCounter})、优先级可调、但计数耗时；独立请求速度最快、但线最多(${linesIndep})且硬件复杂。`,
        formalWhy: `408 高频陷阱：计数器定时查询的“设备地址线”宽度是 ⌈log2 n⌉，别错算成 n！`,
        analogyBoundary: {
          whereItBreaks: "部分教材对独立请求只算 2n 根线（不含公共 BS 线），审题时注意选项给的是 2n 还是 2n+1。",
          examTruth: "408 必背四最：线最少=链式(3)；怕故障=链式；速度最快/线最多=独立请求；折中=计数器(2+⌈log2 n⌉)。",
        },
        prompt: {
          question: `总线上挂接 ${n} 台设备时，采用「计数器定时查询」共需要几根仲裁控制线（含 BR 与 BS）？`,
          ungraded: true,
          choices: [
            {
              id: "ok",
              label: `${linesCounter} 根（2 + ⌈log2 ${n}⌉）`,
              isCorrect: true,
              feedback: `完全正确！1 根 BR + 1 根 BS + ${addrLines} 根设备地址线 = ${linesCounter} 根。`,
            },
            {
              id: "bad",
              label: `${2 + n} 根`,
              isCorrect: false,
              feedback: `设备地址线是对数增长 ⌈log2 ${n}⌉ = ${addrLines} 根，不是线性 n 根哦！`,
            },
          ],
        },
        sceneState: {
          headline: `步骤 2 · 三方案控制线开销对比（n = ${n}）`,
          formula: `链式 3 根 vs 计数器 ${linesCounter} 根 vs 独立请求 ${linesIndep} 根`,
          bars: [
            { label: `链式查询 (3根 · 固定优先 · 怕断链)`, start: 0, end: linesDaisy, lane: 0, tone: "alert" },
            { label: `计数器定时 (${linesCounter}根 · 可调优先)`, start: 0, end: linesCounter, lane: 1, tone: "accent" },
            { label: `独立请求 (${linesIndep}根 · 响应最快)`, start: 0, end: linesIndep, lane: 2, tone: "ok" },
          ],
          maxTime: linesIndep,
          metrics: [
            { k: "链式查询", v: "3 根" },
            { k: "计数器定时", v: `${linesCounter} 根` },
            { k: "独立请求", v: `${linesIndep} 根` },
            { k: "最易扩充", v: "链式查询" },
          ],
          invariant: `线数开销与仲裁速度成反比：链式 < 计数器 < 独立请求`,
        },
      },
      {
        id: "co-32-s2",
        index: 2,
        operatorCall: `bus.distributedNote()`,
        focusLabel: `补充：集中式 vs 分布式总线仲裁`,
        focusIds: ["bus-dist"],
        kidAction: `集中式由一个“总裁判”发号施令；分布式没有总裁判，每台设备都自带仲裁号，大家自己比大小决定谁先说！`,
        kidWhy: `了解两类区分，408 概念题就不会把“独立请求”误当成分布式仲裁！`,
        formalAction: `链式查询、计数器定时查询、独立请求全部属于「集中式仲裁」（存在中央总线仲裁器）；分布式仲裁无需中央仲裁器，各设备均有独立仲裁器与仲裁号（如自举分布式）。`,
        formalWhy: `408 易混点：独立请求虽然每台设备有独立 BR/BG 线，但所有线都汇总到中央仲裁器，仍是集中式！`,
        analogyBoundary: null,
        sceneState: {
          headline: `步骤 3 · 集中式 vs 分布式仲裁分类速查`,
          formula: `集中式 = {链式, 计数器, 独立请求} | 分布式 = 无中央仲裁器`,
          cells: [
            { label: "链式查询", value: "集中式", sub: "3 根线", tone: "active" },
            { label: "计数器定时", value: "集中式", sub: `${linesCounter} 根线`, tone: "active" },
            { label: "独立请求", value: "集中式!", sub: "仍有中央仲裁器", tone: "alert" },
            { label: "分布式仲裁", value: "无中央件", sub: "设备自比仲裁号", tone: "ok" },
          ],
          metrics: [
            { k: "独立请求归类", v: "集中式(高频坑)" },
            { k: "饥饿风险最高", v: "链式远端设备" },
            { k: "轮询防饥饿", v: "计数器初值接续" },
            { k: "总线忙信号", v: "BS" },
          ],
          invariant: `是否存在唯一中央总线仲裁器是划分集中式与分布式的唯一标准`,
        },
      },
    ];
  },
  steps: [],
};
CO_LAB_32.steps = CO_LAB_32.buildSteps!({ scheme: "counter", devices: 8, reqId: 5 });

/* ============================================================================
 * 33. 同步总线突发传输带宽 vs 异步全互锁握手时序
 * ==========================================================================*/
const CO_LAB_33: InteractiveLesson = {
  id: "co-lab-33",
  title: "同步总线突发传输带宽 vs 异步全互锁握手时序",
  subject: "CO",
  family: "cpu-pipeline",
  difficulty: "408 组原计算常客",
  examLinkLabel: "总线系统 · 总线宽度/频率/突发带宽计算 & 异步全互锁四边沿握手",
  knowledgeId: "co.bus.timing_bw",
  prerequisites: ["频率 f 与周期 T=1/f", "1 Byte = 8 bit"],
  learningGoal:
    "调节总线时钟频率、数据宽度与突发传输拍数，精确计算峰值带宽与有效带宽，并掌握异步通信全互锁 4 步握手。",
  zeroIntro: {
    terms: ["总线宽度（bit）与总线带宽（MB/s）", "突发传输（Burst Transfer）", "全互锁异步握手"],
    prereq: "记住带宽公式：BW = (数据宽度/8) × 工作频率。",
    whyUse: "408 经常考“某 64 位同步总线工作在 100MHz，采用 4 拍突发（前 1 拍传地址）求实际数据传输率”！",
  },
  summaryKid:
    "非突发传输像每次只寄 1 个包裹还要填 1 张快递单；突发传输填 1 次首地址就能连发 4~8 个连续包裹，带宽瞬间起飞！",
  summaryFormal:
    "计算同步总线峰值带宽与含地址周期的突发有效带宽，对比同步定长时序与异步全互锁（Req↑→Ack↑→Req↓→Ack↓）握手机制。",
  controls: [
    {
      id: "freq",
      label: "总线时钟频率 f (MHz)",
      kind: "select",
      options: [
        { value: 50, label: "50 MHz (周期 20ns)" },
        { value: 100, label: "100 MHz (周期 10ns)" },
        { value: 200, label: "200 MHz (周期 5ns)" },
      ],
      defaultValue: 100,
    },
    {
      id: "width",
      label: "数据总线宽度 W (bit)",
      kind: "select",
      options: [
        { value: 32, label: "32 位 (4 B/拍)" },
        { value: 64, label: "64 位 (8 B/拍)" },
      ],
      defaultValue: 32,
    },
    {
      id: "burst",
      label: "单次事务连续数据拍数（+1 拍地址）",
      kind: "select",
      options: [
        { value: 1, label: "1 拍（非突发单字）" },
        { value: 4, label: "4 拍突发传输" },
        { value: 8, label: "8 拍突发传输" },
      ],
      defaultValue: 4,
    },
  ],
  buildSteps(inputs): LessonStep[] {
    const freq = Number(inputs.freq ?? 100);
    const width = Number(inputs.width ?? 32);
    const burst = Number(inputs.burst ?? 4);
    const bytesPerBeat = width / 8;
    const peakBW = freq * bytesPerBeat; // MB/s
    const totalCycles = 1 + burst; // 1 address cycle + burst data cycles
    const totalBytes = burst * bytesPerBeat;
    const effBW = Math.round((burst / totalCycles) * peakBW);
    const utilPct = ((burst / totalCycles) * 100).toFixed(1);

    return [
      {
        id: "co-33-s0",
        index: 0,
        operatorCall: `bus.calcSyncBurst(f=${freq}MHz, W=${width}b, burst=${burst})`,
        focusLabel: `峰值带宽 ${peakBW} MB/s，${burst} 拍突发有效带宽 = ${effBW} MB/s（利用率 ${utilPct}%）`,
        focusIds: ["bus-bw"],
        kidAction: `每拍能运 ${bytesPerBeat} 字节，每秒 ${freq}M 拍，满载极限是 ${peakBW} MB/s！因为开头要花 1 拍发首地址，连发 ${burst} 拍数据占了 ${burst}/${totalCycles} 时间，实际速度 ${effBW} MB/s！`,
        kidWhy: `发 1 次地址能带走 ${totalBytes} 字节，突发越长，地址拍的摊销越小，越逼近峰值带宽！`,
        formalAction: `峰值带宽 BW_max = ${freq}MHz × (${width}/8)B = ${peakBW} MB/s。突发事务总耗时 = 1(地址) + ${burst}(数据) = ${totalCycles} 拍，传送 ${totalBytes} B，故有效带宽 = ${peakBW} × (${burst}/${totalCycles}) ≈ ${effBW} MB/s。`,
        formalWhy: `若地址线与数据线复用，非突发每次都要 1 拍地址 + 1 拍数据（带宽腰斩 50%），突发传输可将效率提升至 ${utilPct}%！`,
        analogyBoundary: null,
        sceneState: {
          headline: `步骤 1 · 同步总线突发传输时序（1 地址拍 + ${burst} 数据拍）`,
          formula: `BW_max = ${peakBW} MB/s | BW_eff = ${peakBW} × (${burst}/${totalCycles}) ≈ ${effBW} MB/s`,
          bars: [
            { label: "T1: 发首地址", start: 0, end: 1, lane: 0, tone: "accent" },
            ...Array.from({ length: Math.min(burst, 8) }, (_, i) => ({
              label: `D${i + 1}(${bytesPerBeat}B)`,
              start: 1 + i,
              end: 2 + i,
              lane: 0,
              tone: "ok" as const,
            })),
          ],
          maxTime: totalCycles,
          metrics: [
            { k: "峰值带宽", v: `${peakBW} MB/s` },
            { k: "有效带宽", v: `${effBW} MB/s` },
            { k: "单次突发量", v: `${totalBytes} B` },
            { k: "数据拍占比", v: `${utilPct}%` },
          ],
          invariant: `总线带宽 = (每次传输字节数 / 总耗时秒数)，且突发传输仅需传送首地址`,
        },
      },
      {
        id: "co-33-s1",
        index: 1,
        operatorCall: `bus.asyncFullInterlock()`,
        focusLabel: `异步通信全互锁握手：Req↑ → Ack↑ → Req↓ → Ack↓（4 次严格因果边沿）`,
        focusIds: ["bus-async"],
        kidAction: `快慢悬殊的设备没法共用同一个节拍器，就用异步全互锁“四步确认”：① 我发请求；② 你答收到了；③ 我撤请求；④ 你撤应答！一步扣一步绝不掉包！`,
        kidWhy: `虽然比同步慢一点，但哪怕从设备慢 100 倍也能稳稳通信，不被最慢设备拖垮全系统时钟！`,
        formalAction: `全互锁方式中：主设备发 Req↑ 后必须等从设备 Ack↑ 才能撤消 Req↓；从设备必须等主设备 Req↓ 才能撤消 Ack↓。可靠性最高，适合速度差异大的设备。`,
        formalWhy: `对比三类异步握手：不互锁（定时撤消，最不可靠）< 半互锁（Req 等 Ack，Ack 定时撤）< 全互锁（双向等待，最可靠）。`,
        analogyBoundary: {
          whereItBreaks: "同步总线并非总是更快：当总线上挂着极慢设备时，同步时钟周期被迫按最慢设备拉长，反而拖累高速设备。",
          examTruth: "408 必背：同步通信统一时钟、适合近距离/速度相近设备；异步全互锁无需公共时钟、可靠性最高。",
        },
        prompt: {
          question: `当前 ${freq}MHz、${width} 位同步总线采用「1 拍地址 + ${burst} 拍数据」突发传输，其有效带宽约为？`,
          ungraded: true,
          choices: [
            {
              id: "ok",
              label: `${effBW} MB/s（峰值 ${peakBW} × ${burst}/${totalCycles}）`,
              isCorrect: true,
              feedback: `计算无误！先算峰值 ${freq}×${bytesPerBeat}=${peakBW} MB/s，再乘数据拍占比 ${burst}/${totalCycles}。`,
            },
            {
              id: "bad",
              label: `${peakBW} MB/s`,
              isCorrect: false,
              feedback: `${peakBW} MB/s 是忽略地址拍的峰值带宽，别忘了分母要加上 1 拍地址周期！`,
            },
          ],
        },
        sceneState: {
          headline: `步骤 2 · 异步总线全互锁 4 边沿握手闭环`,
          formula: `① Req↑ ──▶ ② Ack↑ ──▶ ③ Req↓ ──▶ ④ Ack↓（双向严格互锁）`,
          flow: [
            { id: "k1", label: "① 主: Req↑", sub: "发出请求+数据", tone: "active" },
            { id: "k2", label: "② 从: Ack↑", sub: "确认已接收", tone: "accent" },
            { id: "k3", label: "③ 主: Req↓", sub: "见Ack后撤请求", tone: "active" },
            { id: "k4", label: "④ 从: Ack↓", sub: "见Req撤后复位", tone: "ok" },
          ],
          metrics: [
            { k: "公共时钟", v: "不需要" },
            { k: "可靠性", v: "全互锁最高" },
            { k: "半互锁风险", v: "Req 可能一直挂起" },
            { k: "同步瓶颈", v: "受最慢设备限制" },
          ],
          invariant: `全互锁状态机四边沿严格全序，任一方未收到前驱信号绝不跳变`,
        },
      },
      {
        id: "co-33-s2",
        index: 2,
        operatorCall: `bus.semiSyncNote()`,
        focusLabel: `折中方案：半同步通信（时钟 + WAIT 插入等待周期）`,
        focusIds: ["bus-semi"],
        kidAction: `半同步通信既保留统一时钟，又给慢设备发了一张“请稍等（WAIT）”牌子：来不及就举牌多插几拍，快设备照常高速跑！`,
        kidWhy: `现代内存总线与 PCI 总线广泛采用这种带 WAIT 的半同步思想。`,
        formalAction: `半同步通信保留同步时钟基准，同时增设一条等待响应线 /WAIT：慢速从设备拉低 /WAIT 即可插入若干 Tw 等待周期，兼顾了同步效率与异步兼容性。`,
        formalWhy: `408 常考四种总线定时对比：同步、异步（不/半/全互锁）、半同步、分离式（释放总线提高利用率）。`,
        analogyBoundary: null,
        sceneState: {
          headline: `步骤 3 · 四种总线通信定时方式 408 速查`,
          formula: `同步(快/同速) | 异步(握手/异速) | 半同步(时钟+WAIT) | 分离式(占而不等)`,
          cells: [
            { label: "同步定时", value: "统一时钟", sub: "总线短/同速", tone: "active" },
            { label: "异步全互锁", value: "Req/Ack 4边沿", sub: "最可靠", tone: "ok" },
            { label: "半同步", value: "时钟 + WAIT", sub: "插等待拍", tone: "accent" },
            { label: "分离式", value: "请求/应答拆分", sub: "不空占总线", tone: "normal" },
          ],
          metrics: [
            { k: "利用率最高", v: "分离式通信" },
            { k: "控制最简单", v: "同步通信" },
            { k: "异速兼容性", v: "异步 / 半同步" },
            { k: "突发核心", v: "1地址+多连续数据" },
          ],
          invariant: `分离式通信将一次读事务拆为两个子事务，等待期间释放总线给他人`,
        },
      },
    ];
  },
  steps: [],
};
CO_LAB_33.steps = CO_LAB_33.buildSteps!({ freq: 100, width: 32, burst: 4 });

/* ============================================================================
 * 34. 多级中断嵌套响应与中断屏蔽字动态改变处理次序
 * ==========================================================================*/
const CO_LAB_34: InteractiveLesson = {
  id: "co-lab-34",
  title: "多级中断嵌套响应与中断屏蔽字动态改变处理次序",
  subject: "CO",
  family: "cpu-pipeline",
  difficulty: "408 组原大题经典",
  examLinkLabel: "I/O 系统 · 硬件响应优先级 vs 屏蔽字处理优先级 & 嵌套轨迹",
  knowledgeId: "co.io.interrupt_mask",
  prerequisites: ["中断隐指令与关中断/开中断", "栈的 LIFO 嵌套返回"],
  learningGoal:
    "切换默认硬件优先级、自定义屏蔽字（3>1>4>2）与单级不可嵌套模式，直观看清“屏蔽字如何不改硬件就能重排中断处理顺序”。",
  zeroIntro: {
    terms: ["中断响应优先级（硬件排队）", "中断处理优先级（屏蔽字动态设定）", "屏蔽位 1=屏蔽 / 0=允许"],
    prereq: "记住：某中断源的屏蔽字中，自己那一位必须为 1（禁止同级嵌套）！",
    whyUse: "408 经典大题型：给 4 个中断源的处理优先级，让你填 4×4 中断屏蔽字表并画出嵌套执行轨迹图！",
  },
  summaryKid:
    "硬件排队决定同时敲门时先给谁开门（响应次序）；但进屋后谁能打断谁，全看黑板上的“免打扰名单（屏蔽字）”：写 1 的拦在门外，写 0 的可以进来插队！",
  summaryFormal:
    "响应优先级由硬件排队器固定决定；处理优先级通过各中断服务程序开中断前设置的中断屏蔽字（1 屏蔽、0 开放）动态重构。",
  controls: [
    {
      id: "policy",
      label: "中断处理优先级策略（硬件响应恒为 L1>L2>L3>L4）",
      kind: "select",
      options: [
        { value: "default", label: "默认同硬件：L1 > L2 > L3 > L4" },
        { value: "custom", label: "屏蔽字重排：L3 > L1 > L4 > L2" },
        { value: "single", label: "单级中断（全屏蔽 1111，禁止嵌套）" },
      ],
      defaultValue: "custom",
    },
    { id: "svcLen", label: "每个中断服务程序耗时（拍）", kind: "range", min: 2, max: 4, step: 1, defaultValue: 2 },
  ],
  buildSteps(inputs): LessonStep[] {
    const policy = String(inputs.policy ?? "custom");
    const dur = Number(inputs.svcLen ?? 2);

    // Mask table: rows L1..L4, cols L1..L4 (1=masked, 0=allowed)
    const masks: Record<string, string[]> = {
      default: ["1111", "0111", "0011", "0001"], // L1>L2>L3>L4
      custom: ["1101", "1111", "1111", "0101"], // Wait: let's verify L3 > L1 > L4 > L2!
      single: ["1111", "1111", "1111", "1111"],
    };
    // Exact check for L3 > L1 > L4 > L2:
    // L3 is highest -> masks all (1,2,3,4) => "1111"
    // L1 is 2nd -> only L3 can preempt L1 -> col3=0, others 1 => "1101"
    // L4 is 3rd -> L3 and L1 can preempt L4 -> col1=0, col3=0, col2=1, col4=1 => "0101"
    // L2 is lowest -> L3, L1, L4 can preempt L2 -> only self(col2)=1 => "0100"
    masks.custom = ["1101", "0100", "1111", "0101"];

    const curMasks = masks[policy] ?? masks.custom;

    // Scenario: Main runs at T0..T1; at T1 all of L1, L2, L3, L4 arrive simultaneously!
    // Hardware responds to L1 FIRST (because hardware response priority is fixed L1>L2>L3>L4)!
    // Then L1 sets its mask and enables interrupts:
    // - default: L1 mask=1111 -> L1 finishes, then L2, then L3, then L4!
    // - custom (L3>L1>L4>L2): L1 enters first, sets mask 1101 (allows L3!), so L3 IMMEDIATELY preempts L1 and finishes! Then L1 resumes & finishes! Next hardware picks L2 (among L2,L4), L2 sets mask 0100 (allows L4!), L4 preempts L2 & finishes, then L2 finishes!
    // - single: L1 finishes, then L2, L3, L4 sequentially.
    const bars: Array<{ label: string; start: number; end: number; lane: number; tone: "normal" | "active" | "alert" | "ok" | "accent" }> = [];
    let orderDesc = "";
    let totalT = 0;

    if (policy === "custom") {
      // T0..1 Main; T1..2 L1(开中断); T2..2+dur L3(抢占!); then L1 finish(dur-1); then L2(1拍开中断); L4(dur); L2 finish(dur-1)
      let t = 0;
      bars.push({ label: "主程序", start: t, end: t + 1, lane: 0, tone: "normal" });
      t += 1;
      bars.push({ label: "L1前段", start: t, end: t + 1, lane: 1, tone: "active" });
      t += 1;
      bars.push({ label: "L3抢占!", start: t, end: t + dur, lane: 2, tone: "alert" });
      t += dur;
      bars.push({ label: "L1尾段", start: t, end: t + (dur - 1), lane: 1, tone: "active" });
      t += dur - 1;
      bars.push({ label: "L2前段", start: t, end: t + 1, lane: 1, tone: "accent" });
      t += 1;
      bars.push({ label: "L4抢占!", start: t, end: t + dur, lane: 2, tone: "ok" });
      t += dur;
      bars.push({ label: "L2尾段", start: t, end: t + (dur - 1), lane: 1, tone: "accent" });
      t += dur - 1;
      bars.push({ label: "回主程序", start: t, end: t + 1, lane: 0, tone: "normal" });
      totalT = t + 1;
      orderDesc = "L1先响应 → 被L3抢占完 → L1完 → L2响应 → 被L4抢占完 → L2完（完工次序：L3→L1→L4→L2）";
    } else {
      let t = 0;
      bars.push({ label: "主程序", start: t, end: t + 1, lane: 0, tone: "normal" });
      t += 1;
      for (let i = 1; i <= 4; i++) {
        bars.push({ label: `L${i}`, start: t, end: t + dur, lane: 1, tone: i === 1 ? "active" : i === 2 ? "accent" : i === 3 ? "ok" : "normal" });
        t += dur;
      }
      bars.push({ label: "回主程序", start: t, end: t + 1, lane: 0, tone: "normal" });
      totalT = t + 1;
      orderDesc = "硬件先响应 L1，按序完工：L1 → L2 → L3 → L4（无嵌套抢占）";
    }

    return [
      {
        id: "co-34-s0",
        index: 0,
        operatorCall: `io.setInterruptMasks(policy="${policy}")`,
        focusLabel: `生成 4×4 中断屏蔽字矩阵（1=屏蔽，0=允许打断）`,
        focusIds: ["irq-mask"],
        kidAction: `每个中断源的免打扰名单：凡是比自己级别低（以及自己本人）的全写 1 拦住，只有比自己级别高的才写 0 放进来！`,
        kidWhy: `所以处理优先级最高的那个（${policy === "custom" ? "L3" : "L1"}）屏蔽字全是 1111，谁都打断不了它！`,
        formalAction: `当前策略「${policy === "custom" ? "L3>L1>L4>L2" : policy === "default" ? "L1>L2>L3>L4" : "不可嵌套"}」的屏蔽字：L1=${curMasks[0]}，L2=${curMasks[1]}，L3=${curMasks[2]}，L4=${curMasks[3]}。`,
        formalWhy: `408 验算口诀：屏蔽字中「1 的个数」严格等于该中断源的处理优先级名次（最高级 4 个 1，次高级 3 个 1，以此类推，最低级 1 个 1）！`,
        analogyBoundary: null,
        sceneState: {
          headline: `步骤 1 · 中断屏蔽字矩阵（列序：L1 L2 L3 L4，1=屏蔽 0=开放）`,
          formula: `规则：处理优先级越高，屏蔽字中“1”的个数越多（自身位恒为 1）`,
          cells: [
            { label: "L1 屏蔽字", value: curMasks[0], sub: `1的个数=${curMasks[0].replace(/0/g, "").length}`, tone: "active" },
            { label: "L2 屏蔽字", value: curMasks[1], sub: `1的个数=${curMasks[1].replace(/0/g, "").length}`, tone: "accent" },
            { label: "L3 屏蔽字", value: curMasks[2], sub: `1的个数=${curMasks[2].replace(/0/g, "").length}`, tone: "ok" },
            { label: "L4 屏蔽字", value: curMasks[3], sub: `1的个数=${curMasks[3].replace(/0/g, "").length}`, tone: "normal" },
          ],
          metrics: [
            { k: "硬件响应次序", v: "L1>L2>L3>L4(固定)" },
            { k: "当前处理次序", v: policy === "custom" ? "L3>L1>L4>L2" : policy === "default" ? "L1>L2>L3>L4" : "单级不嵌套" },
            { k: "自身屏蔽位", v: "恒为 1" },
            { k: "开中断时机", v: "保护现场之后" },
          ],
          invariant: `多级可嵌套屏蔽字中 1 的个数集合必为 {1, 2, 3, 4} 的一个排列`,
        },
      },
      {
        id: "co-34-s1",
        index: 1,
        operatorCall: `io.traceNestedIRQ(policy="${policy}", dur=${dur})`,
        focusLabel: `T1 时刻 L1~L4 同时请求：${orderDesc}`,
        focusIds: ["irq-trace"],
        kidAction:
          policy === "custom"
            ? `看神奇一幕：T1 时刻大家同时敲门，硬件先放进 L1；但 L1 一开中断，名单里对 L3 写着 0，L3 立马冲进来抢先干完，再还给 L1！`
            : `因为 L1 屏蔽字为 1111，谁都打断不了它，四个人老老实实按 L1→L2→L3→L4 依次跑完！`,
        kidWhy: `硬件排队管“谁先被响应”，屏蔽字管“响应后谁能被谁抢占（处理完的顺序）”！`,
        formalAction: `执行轨迹：${orderDesc}。总耗时 ${totalT} 拍。`,
        formalWhy: `408 必考细节：进入中断服务程序后，必须先「保护现场 + 置新屏蔽字」，然后才执行「开中断（STI）」允许更高级别中断嵌套！`,
        analogyBoundary: {
          whereItBreaks: "“中断隐指令”由硬件自动完成（关中断、保存断点 PC、引出中断服务程序），而“保护通用寄存器现场与设置屏蔽字”由软件（ISR）完成！",
          examTruth: "408 高频陷阱：保存断点（PC）是硬件隐指令做的；保存通用寄存器现场是中断服务程序软件做的！",
        },
        prompt: {
          question: `若处理优先级要求 L3 > L1 > L4 > L2（1=屏蔽，0=允许），则 L4 的中断屏蔽字（按 L1 L2 L3 L4 排列）应为？`,
          ungraded: true,
          choices: [
            {
              id: "ok",
              label: `0101（允许 L1、L3 抢占，屏蔽 L2 与自身 L4）`,
              isCorrect: true,
              feedback: `完全正确！L4 排第 3（仅高于 L2），故只屏蔽 L2 和自己 L4，共有 2 个 1：0101。`,
            },
            {
              id: "bad",
              label: `1010`,
              isCorrect: false,
              feedback: `把 0 和 1 含义写反啦！1 是屏蔽（拦住），0 是允许（放行），且自身位必须为 1！`,
            },
          ],
        },
        sceneState: {
          headline: `步骤 2 · 中断响应与嵌套抢占时空轨迹`,
          formula: orderDesc,
          bars,
          maxTime: totalT,
          metrics: [
            { k: "首个响应者", v: "L1 (硬件决定)" },
            { k: "首个完工者", v: policy === "custom" ? "L3 (屏蔽字决定)" : "L1" },
            { k: "最大嵌套深度", v: policy === "custom" ? "2 级" : "1 级" },
            { k: "返回顺序", v: "LIFO 栈恢复" },
          ],
          invariant: `多重中断必须后进先出（LIFO）逐层恢复屏蔽字、现场与断点`,
        },
      },
      {
        id: "co-34-s2",
        index: 2,
        operatorCall: `io.interruptChecklist()`,
        focusLabel: `中断处理 6 步全流程（硬件隐指令 vs 软件 ISR 边界）`,
        focusIds: ["irq-flow"],
        kidAction: `前 3 步硬件瞬间干完（关中断→存断点→跳入口），后 3 步软件慢慢干（存现场+设屏蔽→开中断干活→关中断恢复返回）！`,
        kidWhy: `恢复现场时也必须先“关中断”，防止恢复到一半又被打断把寄存器搞花！`,
        formalAction: `硬件中断隐指令：① 关中断 ② 保存断点(PC) ③ 引出 ISR 入口；软件 ISR：④ 保护现场与屏蔽字 ⑤ 开中断并执行服务 ⑥ 关中断、恢复现场与屏蔽字、开中断并返回(IRET)。`,
        formalWhy: `区分“单级中断”与“多重中断”的关键一步：服务程序执行前是否执行「开中断」。`,
        analogyBoundary: null,
        sceneState: {
          headline: `步骤 3 · 硬件中断隐指令 vs 软件 ISR 分工边界`,
          formula: `硬件(关中断+存PC+跳入口) ──▶ 软件(存现场+设屏蔽+开中断+服务+恢复+IRET)`,
          flow: [
            { id: "i1", label: "硬件隐指令", sub: "关中断/存PC/找入口", tone: "alert" },
            { id: "i2", label: "ISR 保护现场", sub: "压栈GPR+置屏蔽字", tone: "active" },
            { id: "i3", label: "开中断+服务", sub: "允许高优嵌套", tone: "ok" },
            { id: "i4", label: "关中断+恢复", sub: "弹栈+开中断+IRET", tone: "accent" },
          ],
          metrics: [
            { k: "存断点 PC", v: "硬件隐指令" },
            { k: "存通用寄存器", v: "软件 ISR" },
            { k: "检测中断时机", v: "每条指令执行末" },
            { k: "关中断范围", v: "仅屏蔽可屏蔽中断" },
          ],
          invariant: `保护现场与恢复现场期间必须处于关中断状态，确保原子性`,
        },
      },
    ];
  },
  steps: [],
};
CO_LAB_34.steps = CO_LAB_34.buildSteps!({ policy: "custom", svcLen: 2 });

/* ============================================================================
 * 35. 程序查询 vs 中断驱动 vs DMA 周期窃取 CPU 开销对比
 * ==========================================================================*/
const CO_LAB_35: InteractiveLesson = {
  id: "co-lab-35",
  title: "程序查询 vs 中断驱动 vs DMA 周期窃取 CPU 开销对比",
  subject: "CO",
  family: "cpu-pipeline",
  difficulty: "408 组原大题必考",
  examLinkLabel: "I/O 系统 · I/O 方式 CPU 占用率定量计算 & DMA 预处理/后处理",
  knowledgeId: "co.io.dma_overhead",
  prerequisites: ["CPU 主频（周期/秒）", "字节传输速率（B/s）"],
  learningGoal:
    "调节外设速率、CPU 主频与 DMA 块大小，亲手算清中断方式与 DMA 方式的 CPU 时间占比，秒懂为什么高速磁盘必须用 DMA。",
  zeroIntro: {
    terms: ["程序查询（Polling）", "中断驱动（Interrupt-Driven）", "DMA（直接存储器存取）与周期窃取"],
    prereq: "CPU 占比 = (每秒 I/O 消耗时钟周期数) / (CPU 主频)。",
    whyUse: "408 几乎每年都会考一道 DMA 与中断 CPU 开销对比计算题（如磁盘 2MB/s、每块 4KB、预处理+后处理 1000 拍求 CPU 占比）！",
  },
  summaryKid:
    "程序查询像一直盯着水壶烧水啥也干不了；中断像水开了响一声去倒 1 杯（高速磁盘会响到你发疯）；DMA 像请了个专业搬运工，搬完一整箱（1 块）才喊你一声！",
  summaryFormal:
    "定量计算中断方式（按字中断）与 DMA 方式（按块中断+周期窃取）的 CPU 周期占用率，明确 DMA 传输期间无需保护 CPU 现场。",
  controls: [
    {
      id: "rateKB",
      label: "外设数据传输率 (KB/s)",
      kind: "select",
      options: [
        { value: 100, label: "100 KB/s (低速外设)" },
        { value: 500, label: "500 KB/s (中速外设)" },
        { value: 2000, label: "2000 KB/s (高速磁盘)" },
      ],
      defaultValue: 500,
    },
    {
      id: "cpuMHz",
      label: "CPU 主频 (MHz)",
      kind: "select",
      options: [
        { value: 50, label: "50 MHz" },
        { value: 100, label: "100 MHz" },
        { value: 500, label: "500 MHz" },
      ],
      defaultValue: 100,
    },
    {
      id: "blockB",
      label: "DMA 每次传输块大小 (B)",
      kind: "select",
      options: [
        { value: 512, label: "512 B / 块" },
        { value: 1024, label: "1024 B (1 KB) / 块" },
        { value: 4096, label: "4096 B (4 KB) / 块" },
      ],
      defaultValue: 1024,
    },
  ],
  buildSteps(inputs): LessonStep[] {
    const rateKB = Number(inputs.rateKB ?? 500);
    const cpuMHz = Number(inputs.cpuMHz ?? 100);
    const blockB = Number(inputs.blockB ?? 1024);

    const rateB = rateKB * 1000; // 10^3 for clean 408 math
    const cpuHz = cpuMHz * 1e6;

    // Interrupt: 4B per interrupt, 400 cycles per ISR
    const irqPerSec = rateB / 4;
    const irqCycles = irqPerSec * 400;
    const irqPct = Math.min(100, (irqCycles / cpuHz) * 100);

    // DMA: blockB per DMA transfer, 1000 cycles for init + post-processing ISR
    const dmaPerSec = rateB / blockB;
    const dmaCycles = dmaPerSec * 1000;
    const dmaPct = (dmaCycles / cpuHz) * 100;

    const speedupRatio = Math.round(irqCycles / dmaCycles);

    return [
      {
        id: "co-35-s0",
        index: 0,
        operatorCall: `io.calcOverhead(rate=${rateKB}KB/s, cpu=${cpuMHz}MHz, block=${blockB}B)`,
        focusLabel: `中断方式占 CPU ${irqPct.toFixed(2)}% vs DMA 仅占 ${dmaPct.toFixed(4)}%（减负 ${speedupRatio} 倍！）`,
        focusIds: ["io-calc"],
        kidAction: `外设每秒涌来 ${rateKB}KB 数据：如果每 4 字节就敲一次门（中断），每秒要敲 ${Math.round(irqPerSec)} 次，吃掉 ${irqPct.toFixed(2)}% 的 CPU；换成 DMA 攒满 ${blockB} 字节才喊 1 声，CPU 只花 ${dmaPct.toFixed(4)}%！`,
        kidWhy: `块越大，CPU 每次打招呼平摊到每个字节上的成本就越微不足道！`,
        formalAction: `中断方式（每 4B 中断 1 次，每次 400 拍）：每秒消耗 ${Math.round(irqCycles / 1e6 * 100) / 100}M 拍，占 CPU ${irqPct.toFixed(2)}%；DMA 方式（每 ${blockB}B 预处理+后处理共 1000 拍）：仅消耗 ${Math.round(dmaCycles)} 拍，占 CPU ${dmaPct.toFixed(4)}%。`,
        formalWhy: `当外设速率极高时，中断方式甚至会超过 100%（CPU 来不及响应导致数据丢失），此时必须采用 DMA！`,
        analogyBoundary: null,
        sceneState: {
          headline: `步骤 1 · 三种 I/O 方式 CPU 时间占用率对比`,
          formula: `程序查询 ~100% | 中断 ${irqPct.toFixed(2)}% | DMA ${dmaPct.toFixed(4)}%`,
          bars: [
            { label: `程序查询 (独占等待 · 100%)`, start: 0, end: 100, lane: 0, tone: "alert" },
            { label: `中断驱动 (${Math.round(irqPerSec / 1000)}K次/s · ${irqPct.toFixed(2)}%)`, start: 0, end: Math.max(2, irqPct), lane: 1, tone: "accent" },
            { label: `DMA 方式 (${Math.round(dmaPerSec)}块/s · ${dmaPct.toFixed(4)}%)`, start: 0, end: Math.max(1.5, dmaPct * 5), lane: 2, tone: "ok" },
          ],
          maxTime: 100,
          metrics: [
            { k: "中断频率", v: `${Math.round(irqPerSec)} 次/s` },
            { k: "中断 CPU 占比", v: `${irqPct.toFixed(2)}%` },
            { k: "DMA 块频率", v: `${Math.round(dmaPerSec)} 块/s` },
            { k: "DMA CPU 占比", v: `${dmaPct.toFixed(4)}%` },
          ],
          invariant: `CPU 占用率 = (每秒 I/O 次数 × 单次 CPU 消耗拍数) / CPU 主频`,
        },
      },
      {
        id: "co-35-s1",
        index: 1,
        operatorCall: `dma.cycleStealingTrace()`,
        focusLabel: `DMA 周期窃取：响应在「存取周期末」，无需保存 PC 与通用寄存器！`,
        focusIds: ["dma-steal"],
        kidAction: `DMA 搬运工只会在 CPU 不占内存的缝隙里，悄悄借走 1 个内存周期把数据直塞主存，完全不用打断 CPU 手头的算术活，更不用保存/恢复现场！`,
        kidWhy: `只有整块 ${blockB}B 全搬完之后，DMA 才发一次普通中断叫 CPU 来做后处理！`,
        formalAction: `DMA 三阶段：① 预处理（CPU 写主存首址、计数器 WC、传输方向并启动 DMA）② 数据传送（DMA 控制器接管总线，按周期窃取直传主存，CPU 无需介入）③ 后处理（WC 减为 0 后发 DMA 中断通知 CPU 校验）。`,
        formalWhy: `408 必考对比：普通中断响应时机是「一条指令执行结束」，需保护断点与现场；DMA 请求响应时机是「每个机器/存取周期结束」，无需保护现场！`,
        analogyBoundary: {
          whereItBreaks: "DMA 传输期间如果 CPU 恰好也在访问主存，两者发生访存冲突时通常 DMA 优先（避免外设缓冲溢出丢数据）。",
          examTruth: "408 高频陷阱：DMA 传输过程中不涉及 CPU 寄存器，因此 DMA 请求响应时「绝对不需要」保存 PC 和通用寄存器！",
        },
        prompt: {
          question: `关于 DMA 请求与普通中断请求的响应差异，下列哪项完全正确？`,
          ungraded: true,
          choices: [
            {
              id: "ok",
              label: `DMA 在存取周期末响应且无需保存现场；中断在指令末响应且需保存断点与现场`,
              isCorrect: true,
              feedback: `非常精准！这是 408 I/O 章节最常考的核心辨析题！`,
            },
            {
              id: "bad",
              label: `两者都在一条指令执行结束时响应，且都要把 PC 压栈`,
              isCorrect: false,
              feedback: `DMA 周期窃取只是挪用 1 个存取周期，根本不改变 CPU 指令流，不需要压栈 PC！`,
            },
          ],
        },
        sceneState: {
          headline: `步骤 2 · DMA 三阶段流程与周期窃取机制`,
          formula: `预处理(CPU) ──▶ 数据传送(DMA硬件接管 · 周期窃取) ──▶ 后处理(DMA中断)`,
          flow: [
            { id: "m1", label: "1. 预处理", sub: "CPU配首址/字数", tone: "active" },
            { id: "m2", label: "2. 周期窃取", sub: `DMA直传 ${blockB}B`, tone: "ok" },
            { id: "m3", label: "3. WC 归零", sub: "发块完成中断", tone: "accent" },
            { id: "m4", label: "4. 后处理", sub: "CPU校验/唤醒进程", tone: "normal" },
          ],
          metrics: [
            { k: "DMA 响应时机", v: "存取周期末" },
            { k: "中断响应时机", v: "指令执行末" },
            { k: "DMA 保存现场", v: "不需要!" },
            { k: "访存冲突优先", v: "DMA 优先于 CPU" },
          ],
          invariant: `DMA 数据传送阶段由硬件完成，CPU 与 I/O 设备高度并行`,
        },
      },
      {
        id: "co-35-s2",
        index: 2,
        operatorCall: `dma.controllerRegs()`,
        focusLabel: `DMA 控制器内部核心寄存器组`,
        focusIds: ["dma-regs"],
        kidAction: `DMA 搬运工手里拿着三件法宝：门牌本（AR 主存地址寄存器）、记数器（WC 传送字数）、小推车（BR 数据缓冲寄存器）！`,
        kidWhy: `每搬 1 个字，门牌号加 1，计数器减 1，减到 0 就收工敲钟！`,
        formalAction: `DMA 接口必含：主存地址计数器 AR、传送长度计数器 WC、数据缓冲寄存器 BR、DMA 请求触发器、控制/状态逻辑与中断机构。`,
        formalWhy: `408 常考：DMA 与主存交换数据的方式有三种——停止 CPU 访存、周期挪用（窃取）、DMA 与 CPU 交替访存。`,
        analogyBoundary: null,
        sceneState: {
          headline: `步骤 3 · DMA 接口核心部件与三种访存方式`,
          formula: `每传 1 字：AR += 字长，WC -= 1；当 WC == 0 时向 CPU 发中断`,
          cells: [
            { label: "AR 地址计数器", value: "主存首址++", sub: "指向主存", tone: "active" },
            { label: "WC 长度计数器", value: `${blockB}B → 0`, sub: "归零发中断", tone: "accent" },
            { label: "BR 数据缓冲", value: "暂存数据", sub: "对齐字宽", tone: "normal" },
            { label: "最常用方式", value: "周期窃取", sub: "兼顾吞吐", tone: "ok" },
          ],
          metrics: [
            { k: "传送单位", v: "数据块 (Block)" },
            { k: "适用外设", v: "高速块设备(磁盘)" },
            { k: "中断方式适用", v: "中低速字符设备" },
            { k: "DMA 减负倍数", v: `${speedupRatio}×` },
          ],
          invariant: `预处理写入的字节数等于周期窃取阶段累计传送的字节数`,
        },
      },
    ];
  },
  steps: [],
};
CO_LAB_35.steps = CO_LAB_35.buildSteps!({ rateKB: 500, cpuMHz: 100, blockB: 1024 });

/* ============================================================================
 * 36. 多核处理器缓存一致性监听与 MESI 四态跃迁机
 * ==========================================================================*/
const CO_LAB_36: InteractiveLesson = {
  id: "co-lab-36",
  title: "多核处理器缓存一致性监听与 MESI 四态跃迁机",
  subject: "CO",
  family: "cache-vm",
  difficulty: "408 组原新大纲热点",
  examLinkLabel: "多核与并行 · 总线监听协议 MESI 四态跃迁与 SWMR 不变量",
  knowledgeId: "co.mp.mesi",
  prerequisites: ["写回法（Write-Back）与脏位", "多核私有 L1 Cache"],
  learningGoal:
    "调节 Core 0 当前缓存行状态（M/E/S/I）与本地/总线监听事件，实时推演 MESI 下一状态、总线事务与主存写回动作。",
  zeroIntro: {
    terms: ["M（修改 Modified）", "E（独占 Exclusive）", "S（共享 Shared）", "I（无效 Invalid）"],
    prereq: "知道每个 CPU 核心都有自己的私有 L1 Cache，同一内存地址可能同时缓存到多个核中。",
    whyUse: "408 新大纲高度重视多核处理器与硬件多线程，MESI 协议是理解多核 Cache 一致性的黄金模型！",
  },
  summaryKid:
    "多核共享一份菜谱，每人手头有一份复印件（Cache）：想改菜谱必须先在广播里喊一声“你们的旧复印件作废（Invalid）”，保证全屋永远只有 1 个人在改！",
  summaryFormal:
    "基于写无效（Write-Invalidate）总线监听协议维护单写多读（SWMR）不变量：任一时刻要么仅 1 核持有 M/E 副本，要么多核同持只读 S 副本。",
  controls: [
    {
      id: "initState",
      label: "Core 0 缓存行当前状态",
      kind: "select",
      options: [
        { value: "M", label: "M（修改：独占且脏）" },
        { value: "E", label: "E（独占：仅我有且干净）" },
        { value: "S", label: "S（共享：多核有且干净）" },
        { value: "I", label: "I（无效：无有效副本）" },
      ],
      defaultValue: "M",
    },
    {
      id: "event",
      label: "触发操作 / 总线监听事件",
      kind: "select",
      options: [
        { value: "PrRd", label: "本核读（PrRd）" },
        { value: "PrWr", label: "本核写（PrWr）" },
        { value: "BusRd", label: "监听他核读（BusRd）" },
        { value: "BusRdX", label: "监听他核写（BusRdX）" },
      ],
      defaultValue: "BusRd",
    },
  ],
  buildSteps(inputs): LessonStep[] {
    const cur = String(inputs.initState ?? "M") as "M" | "E" | "S" | "I";
    const ev = String(inputs.event ?? "BusRd") as "PrRd" | "PrWr" | "BusRd" | "BusRdX";

    interface Trans {
      next: "M" | "E" | "S" | "I";
      busOut: string;
      memWriteBack: boolean;
      core1State: string;
      whyKid: string;
      whyFormal: string;
    }

    const fsm: Record<string, Trans> = {
      "M:PrRd": {
        next: "M",
        busOut: "无总线事务（本地命中）",
        memWriteBack: false,
        core1State: "I",
        whyKid: "只有我有最新修改版，自己读自己完全不用上广播！",
        whyFormal: "M 态本地读直接命中，不产生任何总线流量，保持 M 态。",
      },
      "M:PrWr": {
        next: "M",
        busOut: "无总线事务（静默写命中）",
        memWriteBack: false,
        core1State: "I",
        whyKid: "别人手里早就作废了，我直接接着改，0 广播开销！",
        whyFormal: "M 态拥有独占写权限，本地写直接修改 Cache 行并保持 M 态。",
      },
      "M:BusRd": {
        next: "S",
        busOut: "Flush（写回主存并提供给 Core1）",
        memWriteBack: true,
        core1State: "S",
        whyKid: "糟糕！我手里有还没存盘的修改版，Core 1 要读，我赶紧先刷回主存（Flush），然后咱俩一起降级成只读共享（S）！",
        whyFormal: "监听到 BusRd：因主存数据已过时，Core 0 必须截获请求执行 Flush 写回主存，并将自身由 M 转为 S（Core 1 得 S）。",
      },
      "M:BusRdX": {
        next: "I",
        busOut: "Flush（写回主存）+ 自身置无效",
        memWriteBack: true,
        core1State: "M",
        whyKid: "Core 1 要改这份数据！我赶紧把我的最新修改刷回主存交接，然后撕掉自己的副本变成无效（I）！",
        whyFormal: "监听到 BusRdX（独占写请求）：Core 0 先 Flush 脏块以保证数据不丢，随后转入 I 态，写权移交 Core 1（M）。",
      },
      "E:PrRd": {
        next: "E",
        busOut: "无总线事务（本地命中）",
        memWriteBack: false,
        core1State: "I",
        whyKid: "就我一个人有干净副本，直接读，继续保持独占（E）！",
        whyFormal: "E 态本地读命中，无需总线事务，保持 E 态。",
      },
      "E:PrWr": {
        next: "M",
        busOut: "无总线事务（静默升级 E→M！）",
        memWriteBack: false,
        core1State: "I",
        whyKid: "这就是 E 状态存在的意义！因为全屋只有我有，我想改就直接静默改成 M，连广播通知都省了！",
        whyFormal: "E 态本地写直接静默跃迁至 M 态，无需发 BusUpgr/BusRdX，显著降低单线程写的总线流量！",
      },
      "E:BusRd": {
        next: "S",
        busOut: "无需写回（数据本就干净）",
        memWriteBack: false,
        core1State: "S",
        whyKid: "Core 1 也来读了，我的副本跟主存一模一样不用写回，咱俩和平共享（S）！",
        whyFormal: "E 态数据与主存一致，监听到 BusRd 后无需写回主存，直接降级为 S 态。",
      },
      "E:BusRdX": {
        next: "I",
        busOut: "无需写回，自身直接置无效 I",
        memWriteBack: false,
        core1State: "M",
        whyKid: "Core 1 要修改了，反正我没改过，直接把我的复印件作废（I）就行！",
        whyFormal: "E 态干净副本监听到 BusRdX，无需 Flush，直接置为 I 态。",
      },
      "S:PrRd": {
        next: "S",
        busOut: "无总线事务（共享读命中）",
        memWriteBack: false,
        core1State: "S",
        whyKid: "大家一起读只读共享副本，互不打扰，稳稳命中！",
        whyFormal: "S 态本地读直接命中，保持 S 态。",
      },
      "S:PrWr": {
        next: "M",
        busOut: "发 BusUpgr / BusRdX 使他核副本失效",
        memWriteBack: false,
        core1State: "I",
        whyKid: "别人也有共享副本，我动笔前必须先发广播喊“其他人的全部作废（I）”，然后我升级成独占修改（M）！",
        whyFormal: "S 态无写权限，本地写必须广播 BusUpgr/BusRdX 使所有其他核的 S 副本失效，随后跃迁至 M 态。",
      },
      "S:BusRd": {
        next: "S",
        busOut: "无动作（保持共享）",
        memWriteBack: false,
        core1State: "S",
        whyKid: "多一个人一起读而已，大家继续愉快地保持共享（S）！",
        whyFormal: "S 态监听到 BusRd，副本依然有效，保持 S 态。",
      },
      "S:BusRdX": {
        next: "I",
        busOut: "无写回，自身副本置无效 I",
        memWriteBack: false,
        core1State: "M",
        whyKid: "Core 1 喊着要改写，我手里这份旧复印件立刻盖章作废（I）！",
        whyFormal: "写无效协议：S 态监听到 BusRdX 或 BusUpgr 后立即转为 I 态。",
      },
      "I:PrRd": {
        next: "E",
        busOut: "发 BusRd（若他核无副本→E；若有→S）",
        memWriteBack: false,
        core1State: "I",
        whyKid: "我手里没有（读缺失），发广播去主存搬一份：如果别人也没有就进独占（E），别人有就进共享（S）！",
        whyFormal: "I 态本地读缺失发出 BusRd：若共享信号线未拉高则装入 E 态，否则装入 S 态。",
      },
      "I:PrWr": {
        next: "M",
        busOut: "发 BusRdX（读并使他核失效）",
        memWriteBack: false,
        core1State: "I",
        whyKid: "我手里没有还想写（写缺失），发 BusRdX 把数据搬回来同时作废别人手里的旧货，直接进修改态（M）！",
        whyFormal: "I 态写缺失（写分配）发出 BusRdX，取回块并使他核副本失效，转入 M 态。",
      },
      "I:BusRd": {
        next: "I",
        busOut: "无动作（本核本就无副本）",
        memWriteBack: false,
        core1State: "E",
        whyKid: "我手里本来就没有这份数据，他核读就读呗，与我无关！",
        whyFormal: "I 态监听任何总线事务均无动作，保持 I 态。",
      },
      "I:BusRdX": {
        next: "I",
        busOut: "无动作（本核本就无副本）",
        memWriteBack: false,
        core1State: "M",
        whyKid: "我本来就是空手（I），继续保持 I！",
        whyFormal: "I 态监听 BusRdX 无动作，保持 I 态。",
      },
    };

    const tr = fsm[`${cur}:${ev}`] ?? fsm["M:BusRd"];
    const wrongState = tr.next === "M" ? "S" : tr.next === "S" ? "I" : "M";

    return [
      {
        id: "co-36-s0",
        index: 0,
        operatorCall: `mesi.inspect(core0="${cur}", event="${ev}")`,
        focusLabel: `Core 0 处于 ${cur} 态，收到事件「${ev}」`,
        focusIds: ["mesi-in"],
        kidAction: `Core 0 缓存行当前贴着「${cur}」标签，突然发生了事件「${ev}」，监听电路立刻查表决定要不要发广播或写回主存！`,
        kidWhy: `记住两把尺子：① M 是唯一“脏”态（与主存不一致）；② 只有 M 和 E 是“独占”态！`,
        formalAction: `初态 Core 0 = ${cur}（${cur === "M" ? "独占+脏" : cur === "E" ? "独占+干净" : cur === "S" ? "共享+干净" : "无效"}），触发事件 ${ev}。`,
        formalWhy: `MESI 四态用 2 bit 状态位编码，将“是否有效、是否共享、是否与主存一致（脏）”三项属性合为一体。`,
        analogyBoundary: null,
        sceneState: {
          headline: `步骤 1 · MESI 当前态与触发事件（${cur} + ${ev}）`,
          formula: `M(独脏) | E(独净) | S(共净) | I(无效) · 触发：${ev}`,
          cells: [
            { label: "M (Modified)", value: "独占 · 脏", tone: cur === "M" ? "alert" : "muted" },
            { label: "E (Exclusive)", value: "独占 · 干净", tone: cur === "E" ? "accent" : "muted" },
            { label: "S (Shared)", value: "共享 · 干净", tone: cur === "S" ? "active" : "muted" },
            { label: "I (Invalid)", value: "无效副本", tone: cur === "I" ? "normal" : "muted" },
          ],
          metrics: [
            { k: "Core 0 初态", v: cur },
            { k: "触发事件", v: ev },
            { k: "是否脏数据", v: cur === "M" ? "是 (与主存不同)" : "否" },
            { k: "协议类型", v: "写无效监听" },
          ],
          invariant: `SWMR 不变量：全系统绝不会同时出现两个处于 M 或 E 的核心`,
        },
      },
      {
        id: "co-36-s1",
        index: 1,
        operatorCall: `mesi.transition("${cur}", "${ev}") => "${tr.next}"`,
        focusLabel: `状态跃迁：${cur} ──(${ev})──▶ ${tr.next}（${tr.memWriteBack ? "需 Flush 写回主存!" : "无需写回主存"}）`,
        focusIds: ["mesi-trans"],
        kidAction: tr.whyKid,
        kidWhy: tr.memWriteBack
          ? `因为之前是脏态 M，主存里还是旧数据，必须先把新数据刷回主存再交接！`
          : `因为数据没被私自改脏（或仍由本核独占），主存里不用急着写回！`,
        formalAction: `跃迁结果：Core 0: ${cur} → ${tr.next}；总线动作：${tr.busOut}；Core 1 结果态：${tr.core1State}。${tr.whyFormal}`,
        formalWhy: `为什么比 MSI 多加一个 E（独占干净）态？因为单核读完接着写时，E→M 完全静默，免去一次昂贵的总线广播！`,
        analogyBoundary: {
          whereItBreaks: "伪共享（False Sharing）：两个核明明修改的是两个不同变量，但它们碰巧落在同一个 64B Cache 行里，仍会触发疯狂的 MESI 乒乓失效！",
          examTruth: "MESI 一致性的最小粒度是整个 Cache 块（Cache Line，如 64B），不是单个字节或变量！",
        },
        prompt: {
          question: `Core 0 处于「${cur}」态，发生「${ev}」后，Core 0 的下一状态与是否需要写回主存（Flush）？`,
          ungraded: true,
          choices: [
            {
              id: "ok",
              label: `跃迁为 ${tr.next} 态；${tr.memWriteBack ? "需要写回主存" : "无需写回主存"}`,
              isCorrect: true,
              feedback: `完全正确！${tr.whyFormal}`,
            },
            {
              id: "bad",
              label: `跃迁为 ${wrongState} 态；${tr.memWriteBack ? "无需写回主存" : "需要写回主存"}`,
              isCorrect: false,
              feedback: `再核对一下两条原则：只有 M 态被他核监听访问时才必须 Flush 写回主存，且写请求会让其他核置为 I！`,
            },
          ],
        },
        sceneState: {
          headline: `步骤 2 · MESI 跃迁完成：${cur} → ${tr.next}`,
          formula: `Core 0: ${cur} → ${tr.next} | Core 1: ${tr.core1State} | 写回主存: ${tr.memWriteBack ? "是(Flush)" : "否"}`,
          flow: [
            { id: "ms1", label: `Core 0 初态 ${cur}`, sub: `事件 ${ev}`, tone: "normal" },
            { id: "ms2", label: "总线监听事务", sub: tr.busOut.slice(0, 14), tone: tr.memWriteBack ? "alert" : "accent" },
            { id: "ms3", label: `Core 0 终态 ${tr.next}`, sub: `Core 1 = ${tr.core1State}`, tone: "ok" },
          ],
          metrics: [
            { k: "Core 0 终态", v: tr.next },
            { k: "Core 1 终态", v: tr.core1State },
            { k: "主存写回", v: tr.memWriteBack ? "需要 Flush" : "无需写回" },
            { k: "一致性粒度", v: "Cache 行(64B)" },
          ],
          invariant: `跃迁后依然满足 SWMR：Core0(${tr.next}) 与 Core1(${tr.core1State}) 无写冲突`,
        },
      },
      {
        id: "co-36-s2",
        index: 2,
        operatorCall: `mesi.verifySWMR()`,
        focusLabel: `多核 Cache 一致性核心不变量：SWMR 与伪共享优化`,
        focusIds: ["mesi-swmr"],
        kidAction: `只要记住“想写先独占，有人要读脏数据就先存盘，多线程别把热变量挤进同一个 64B 快递箱”，多核一致性就彻底通关！`,
        kidWhy: `高并发编程常给不同线程的计数器做 64 字节对齐填充（Padding），正是为了消灭 MESI 伪共享！`,
        formalAction: `合法双核状态组合仅允许：(M,I)、(E,I)、(S,S)、(S,I)、(I,I) 及其对称态；严禁 (M,M)、(M,S)、(M,E)、(E,E)、(E,S) 同时出现。`,
        formalWhy: `408 概念延伸：多核处理器各核通常私有 L1/L2 Cache、共享末级 L3 Cache，并通过片上互连网络监听或目录协议维持一致性。`,
        analogyBoundary: null,
        sceneState: {
          headline: `步骤 3 · MESI 合法双核状态组合与伪共享防范`,
          formula: `合法：(M,I) (E,I) (S,S) (I,I) | 非法：(M,M) (M,S) (E,S) (E,E)`,
          cells: [
            { label: "M 唯一性", value: "仅 1 核可写", sub: "其余必为 I", tone: "alert" },
            { label: "E 静默升级", value: "E → M 零广播", sub: "省总线带宽", tone: "ok" },
            { label: "S 并发只读", value: "多核同持 S", sub: "与主存一致", tone: "active" },
            { label: "伪共享优化", value: "64B 填充对齐", sub: "拆开热变量", tone: "accent" },
          ],
          metrics: [
            { k: "核心不变量", v: "单写多读 SWMR" },
            { k: "引入 E 的收益", v: "E→M 静默写" },
            { k: "最小一致单位", v: "1 个 Cache 块" },
            { k: "多核共享层", v: "通常 L3 共享" },
          ],
          invariant: `任意时刻对于同一主存块：要么仅 1 核持读写权(M/E)，要么多核同持只读权(S)`,
        },
      },
    ];
  },
  steps: [],
};
CO_LAB_36.steps = CO_LAB_36.buildSteps!({ initState: "M", event: "BusRd" });

export const CO_LABS_BATCH_2: InteractiveLesson[] = [
  CO_LAB_20,
  CO_LAB_21,
  CO_LAB_22,
  CO_LAB_23,
  CO_LAB_24,
  CO_LAB_25,
  CO_LAB_26,
  CO_LAB_27,
  CO_LAB_28,
  CO_LAB_29,
  CO_LAB_30,
  CO_LAB_31,
  CO_LAB_32,
  CO_LAB_33,
  CO_LAB_34,
  CO_LAB_35,
  CO_LAB_36,
];
