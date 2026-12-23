import type { InteractiveLesson, LessonStep, StepPromptChoice } from "../../types/uiBridge";

/**
 * 408 Operating Systems Full-Syllabus Interactive Labs Batch (31 Labs: os-lab-02 .. os-lab-32)
 * Pairs with OS_BATCH1_LAB ("os-lab-sched-pv") in osLabs.ts for complete 32-lab OS coverage.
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
 * 第一章 · 操作系统概述与进程线程（6 Labs: os-lab-02 .. os-lab-07）
 * ========================================================================== */

const LAB_02_DUAL_MODE = makeLab({
  id: "os-lab-02",
  title: "用户态与内核态切换及特权指令边界",
  subject: "OS",
  family: "os-sched-sync",
  difficulty: "408 操作系统基础 · 第 1 章",
  examLinkLabel: "CPU 双重模式 · 特权指令 vs 访管指令（TRAP）与读时钟陷阱",
  knowledgeId: "os.intro.dual_mode",
  prerequisites: ["CPU 程序状态字 PSW", "指令周期"],
  learningGoal:
    "调节执行指令类型与当前 CPU 模式，彻底分清哪些指令是特权指令、为何访管指令(TRAP)和读时钟不是特权指令，以及 PSW 模式位何时翻转。",
  zeroIntro: {
    terms: ["用户态（目态，PSW=1）", "内核态（管态，PSW=0）", "特权指令 vs 访管指令"],
    prereq: "只需想象游乐园的“游客区”和“后台总控室”：普通按钮谁都能按，电闸只有管理员能拉。",
    whyUse: "408 选择题极爱考“以下哪条不是特权指令”或“哪些指令只能在内核态执行”，读时钟与访管指令是年年翻车的经典陷阱！",
  },
  summaryKid:
    "游客在游乐区不能私自拉电闸（特权指令），强行拉会立刻警报抓走；想请管理员帮忙得按对讲机（访管指令），按下后瞬间切到管理员视角干活！",
  summaryFormal:
    "基于 CPU 程序状态字 PSW 模式位模拟特权级译码检查，区分硬件异常陷入、访管主动陷入与普通指令直行路径。",
  controls: [
    {
      id: "op",
      label: "待执行指令类型",
      kind: "select",
      options: [
        { value: "cli", label: "关中断 CLI（特权）" },
        { value: "io_in", label: "直接 I/O 指令 IN（特权）" },
        { value: "set_timer", label: "置时钟指令 SET_CLK（特权）" },
        { value: "read_clock", label: "读时钟指令 READ_CLK（非特权）" },
        { value: "trap", label: "访管指令 TRAP/syscall（非特权）" },
        { value: "add", label: "通用加法 ADD R1,R2（非特权）" },
      ],
      defaultValue: "cli",
    },
    {
      id: "curMode",
      label: "执行前 CPU 当前运行态",
      kind: "select",
      options: [
        { value: "user", label: "用户态 / 目态 (PSW.Mode=1)" },
        { value: "kernel", label: "内核态 / 管态 (PSW.Mode=0)" },
      ],
      defaultValue: "user",
    },
  ],
  buildSteps(inputs): LessonStep[] {
    const op = String(inputs.op ?? "cli");
    const curMode = String(inputs.curMode ?? "user");

    const meta: Record<string, { name: string; priv: boolean; desc: string }> = {
      cli: { name: "关中断 CLI", priv: true, desc: "屏蔽外中断，若用户乱用会让 OS 彻底失控" },
      io_in: { name: "I/O 端口指令 IN", priv: true, desc: "直接操作外设控制器，必须由内核统一托管" },
      set_timer: { name: "置时钟 SET_CLK", priv: true, desc: "修改系统时钟节拍与时间片计数，属特权操作" },
      read_clock: { name: "读时钟 READ_CLK", priv: false, desc: "只读取当前时间不篡改硬件，用户态可直接执行" },
      trap: { name: "访管指令 TRAP", priv: false, desc: "专门在用户态发起系统调用的桥梁，本身不是特权指令" },
      add: { name: "通用加法 ADD", priv: false, desc: "仅修改用户通用寄存器，无硬件特权风险" },
    };
    const info = meta[op] ?? meta.cli;
    const isUser = curMode === "user";
    const illegalTrap = isUser && info.priv;
    const voluntaryTrap = isUser && op === "trap";
    const modeSwitch = illegalTrap || voluntaryTrap;
    const nextMode = modeSwitch ? "内核态 (PSW=0)" : isUser ? "用户态 (PSW=1)" : "内核态 (PSW=0)";
    const outcomeLabel = illegalTrap
      ? "特权违规异常 → 硬件强行切内核态"
      : voluntaryTrap
        ? "自愿陷入内核态（系统调用）"
        : isUser
          ? "用户态直接合法执行（不变态）"
          : "内核态直接合法执行（保持管态）";

    return [
      {
        id: "os02-s0",
        index: 0,
        operatorCall: `cpu.decodePrivilege(inst="${op}", pswMode="${curMode}")`,
        focusLabel: `检查「${info.name}」特权属性（${info.priv ? "特权指令" : "非特权指令"}）与当前 PSW 状态位`,
        focusIds: ["psw-mode"],
        kidAction: `CPU 刚拿到指令「${info.name}」，先瞄一眼胸牌：现在是「${isUser ? "游客（用户态）" : "管理员（内核态）"}」。${info.priv ? "这可是总控室专属电闸！" : "这是普通按钮或对讲机！"}`,
        kidWhy: info.desc + "。",
        formalAction: `译码阶段判定：${info.name} ${info.priv ? "属于特权指令（仅内核态可执行）" : "属于非特权指令（用户态与内核态均可执行）"}；当前 PSW.Mode=${isUser ? "1（目态）" : "0（管态）"}。`,
        formalWhy: `硬件通过 PSW 中的模式位隔离用户程序与内核核心资源；408 高频陷阱：读时钟、访管指令(TRAP/INT/syscall)均非特权指令！`,
        analogyBoundary: {
          whereItBreaks: "访管指令（TRAP）的功能是让 CPU 切入内核态，因此很多同学误以为它是特权指令——恰恰相反，它只能在用户态使用，绝不是特权指令！",
          examTruth: "常见特权指令：I/O 指令、置时钟、关中断、清内存、修改基址/页表寄存器/PSW；非特权：读时钟、访管指令、普通算术跳转。",
        },
        sceneState: {
          headline: `步骤 1 · 指令特权级译码：${info.name}`,
          formula: `特权指令=${info.priv ? "是" : "否"} | 当前态=${isUser ? "用户态(1)" : "内核态(0)"} → ${outcomeLabel}`,
          flow: [
            { id: "f-fetch", label: "取指译码", sub: info.name, tone: "active" },
            { id: "f-check", label: "特权检查器", sub: info.priv ? "需 PSW=0" : "任意态合法", tone: info.priv ? "accent" : "ok" },
            { id: "f-psw", label: "PSW 模式位", sub: isUser ? "当前=1 (目态)" : "当前=0 (管态)", tone: illegalTrap ? "alert" : "normal" },
            { id: "f-res", label: "执行结果", sub: modeSwitch ? "触发变态" : "直接执行", tone: illegalTrap ? "alert" : voluntaryTrap ? "accent" : "ok" },
          ],
          metrics: [
            { k: "是否特权指令", v: info.priv ? "是 (Privileged)" : "否 (Non-priv)" },
            { k: "执行前模式", v: isUser ? "用户态 (1)" : "内核态 (0)" },
            { k: "触发异常/陷入?", v: illegalTrap ? "违规异常" : voluntaryTrap ? "自愿陷入" : "否" },
            { k: "执行后模式", v: nextMode },
          ],
          invariant: `用户态→内核态只能由硬件中断/异常/访管完成；内核态→用户态通过特权指令修改 PSW 完成`,
        },
      },
      {
        id: "os02-s1",
        index: 1,
        operatorCall: `cpu.switchMode(from="${curMode}", trigger="${illegalTrap ? "illegal_priv" : voluntaryTrap ? "trap" : "none"}")`,
        focusLabel: `观察 PSW 状态字翻转、内核栈切换与现场保护动作`,
        focusIds: ["kernel-stack"],
        kidAction: modeSwitch
          ? `警铃/对讲机响了！硬件自动把游客刚才玩到哪一页的书签（PC 和 PSW）存进管理员保险柜（内核栈），再把胸牌翻成“内核态”！`
          : `不需要找管理员！胸牌不用翻面，直接在当前模式下把这条指令顺顺当当执行完毕！`,
        kidWhy: `只有从游客变管理员才必须靠硬件自动拉响铃声，游客自己绝对不能偷偷涂改胸牌！`,
        formalAction: modeSwitch
          ? `硬件中断隐指令原子完成：① 关中断 → ② 将当前 PC、PSW 压入内核栈（切 SP 至内核栈指针） → ③ 置 PSW.Mode=0（内核态） → ④ 查向量表跳转${illegalTrap ? "非法特权指令异常处理程序" : "系统调用分发例程"}。`
          : `不触发中断隐指令，PSW.Mode 维持 ${isUser ? "1" : "0"}，PC 正常递增指向下一条指令。`,
        formalWhy: `从用户态→内核态由**硬件**强制完成；从内核态→用户态则由操作系统执行特权指令（如 IRET/修改 PSW）主动交还控制权。`,
        analogyBoundary: null,
        sceneState: {
          headline: `步骤 2 · 硬件模式切换与栈指针状态快照`,
          formula: `PSW.Mode: ${isUser ? "1" : "0"} → ${modeSwitch ? "0 (管态)" : isUser ? "1 (目态)" : "0 (管态)"}`,
          cells: [
            { label: "PSW 模式位", value: modeSwitch || !isUser ? "0 (内核态)" : "1 (用户态)", sub: modeSwitch ? "硬件已翻转" : "保持不变", tone: modeSwitch ? "accent" : "ok" },
            { label: "中断允许位 IF", value: modeSwitch ? "0 (关中断)" : "不变", sub: modeSwitch ? "保护现场防重入" : "常规执行", tone: modeSwitch ? "alert" : "normal" },
            { label: "当前活跃栈", value: modeSwitch || !isUser ? "内核栈 KSP" : "用户栈 USP", sub: modeSwitch ? "已压入 PC/PSW" : "无栈切换", tone: "active" },
            { label: "控制权去向", value: illegalTrap ? "终止违规进程" : voluntaryTrap ? "系统调用表" : "顺序下一条", sub: "入口向量", tone: illegalTrap ? "alert" : "ok" },
          ],
          metrics: [
            { k: "用户→内核途径", v: "中断/异常/访管" },
            { k: "内核→用户途径", v: "特权指令改 PSW" },
            { k: "压栈内容", v: modeSwitch ? "PC + PSW" : "无" },
            { k: "当前状态", v: nextMode },
          ],
          invariant: `用户态绝无指令可直接写 PSW.Mode=0，确保内核安全边界不可绕过`,
        },
      },
      {
        id: "os02-s2",
        index: 2,
        operatorCall: `exam.verifyDualMode(op="${op}", curMode="${curMode}")`,
        focusLabel: `随堂自测：判断「${info.name}」在「${isUser ? "用户态" : "内核态"}」下的执行行为`,
        focusIds: ["dual-verify"],
        kidAction: `记住游乐园铁律：改时钟、关铃声、直接碰设备是管理员专属；看手表（读时钟）和按对讲机（访管）游客自己就能按！`,
        kidWhy: `分清“是否特权指令”和“是否会导致变态”两件不同的事，就能避开 90% 的坑题！`,
        formalAction: `总结判定：当前指令「${info.name}」${info.priv ? "是" : "不是"}特权指令；在${isUser ? "用户态" : "内核态"}执行时结果为「${outcomeLabel}」。`,
        formalWhy: `408 真题常将“访管指令”与“特权指令”混排：访管指令本身在用户态执行（非特权），但它的执行效果是让 CPU 进入内核态！`,
        analogyBoundary: null,
        prompt: {
          question: `当前 CPU 处于「${isUser ? "用户态" : "内核态"}」，若执行「${info.name}」，会发生什么？`,
          ungraded: true,
          choices: uniqueChoices(
            "os02-p",
            outcomeLabel,
            `完全正确！${info.name}${info.priv ? "是特权指令" : "不是特权指令"}，${info.desc}。`,
            [
              {
                label: "特权违规异常 → 硬件强行切内核态",
                feedback: `只有「用户态执行特权指令」才会触发特权违规异常！请核对当前指令是否特权以及 CPU 是否在用户态。`,
              },
              {
                label: "自愿陷入内核态（系统调用）",
                feedback: `只有用户态执行访管指令(TRAP/syscall)才属于自愿陷入系统调用哦！`,
              },
              {
                label: "用户态直接合法执行（不变态）",
                feedback: `再检查一下当前模式与指令是否属于特权指令/访管指令！`,
              },
            ],
          ),
        },
        sceneState: {
          headline: `步骤 3 · 408 特权指令高频辨析总表`,
          formula: `核心口诀：读时钟/访管=非特权；置时钟/关中断/IO/清内存=特权`,
          cells: [
            { label: "关中断 CLI", value: "特权", sub: "仅内核态", tone: op === "cli" ? "alert" : "normal" },
            { label: "I/O 指令", value: "特权", sub: "仅内核态", tone: op === "io_in" ? "alert" : "normal" },
            { label: "置时钟", value: "特权", sub: "仅内核态", tone: op === "set_timer" ? "alert" : "normal" },
            { label: "读时钟", value: "非特权", sub: "用户态可读", tone: op === "read_clock" ? "ok" : "muted" },
            { label: "访管 TRAP", value: "非特权", sub: "用户态触发变态", tone: op === "trap" ? "accent" : "muted" },
          ],
          metrics: [
            { k: "当前指令", v: info.name },
            { k: "特权属性", v: info.priv ? "特权指令" : "非特权指令" },
            { k: "模式切换?", v: modeSwitch ? "是 (1→0)" : "否" },
            { k: "考点频次", v: "408 极高频" },
          ],
          invariant: `变态 ≠ 特权指令：TRAP 非特权却引发变态；内核态执行特权指令合法且不变态`,
        },
      },
    ];
  },
});

const LAB_03_TRAP_INTERRUPT = makeLab({
  id: "os-lab-03",
  title: "系统调用 Trap 与中断/异常返回断点精算",
  subject: "OS",
  family: "os-sched-sync",
  difficulty: "408 操作系统核心 · 第 1 章",
  examLinkLabel: "外中断 vs 陷阱 Trap / 故障 Fault / 终止 Abort · 精确返回 PC",
  knowledgeId: "os.intro.trap_interrupt",
  prerequisites: ["程序计数器 PC", "用户态与内核态"],
  learningGoal:
    "调节事件类型、当前指令 PC 与指令字节长度，精确区分同步内中断与异步外中断，算准处理完毕后的返回断点地址。",
  zeroIntro: {
    terms: ["外中断（异步）", "异常：陷阱 Trap / 故障 Fault / 终止 Abort", "中断隐指令与返回断点 PC"],
    prereq: "想象读课文被打断：有人敲门（外中断）读完这句再去；遇到生字（缺页故障）查完字典得回这句重读！",
    whyUse: "408 操作系统与组成原理联动必考「缺页异常返回当前指令 PC，而系统调用与外中断返回下一条指令 PC+L」！",
  },
  summaryKid:
    "遇到门铃（外中断）或主动请老师帮忙（系统调用），办完回下一句接着读；遇到撕破的一页（缺页故障），粘好后必须回当前这句重新读！",
  summaryFormal:
    "区分异步外中断与三类同步异常（Trap/Fault/Abort）的检测时机、隐指令压栈顺序及 IRET 恢复的精确断点地址。",
  controls: [
    {
      id: "eventType",
      label: "中断 / 异常类型",
      kind: "select",
      options: [
        { value: "ext_irq", label: "外中断（时钟/I/O完成）" },
        { value: "trap", label: "陷阱 Trap（系统调用 syscall）" },
        { value: "fault", label: "故障 Fault（缺页异常）" },
        { value: "abort", label: "终止 Abort（硬件错/非法除零）" },
      ],
      defaultValue: "fault",
    },
    { id: "curPC", label: "当前指令地址 PC（十进制）", kind: "range", min: 4096, max: 4160, step: 4, defaultValue: 4112 },
    {
      id: "instLen",
      label: "当前指令长度 L",
      kind: "select",
      options: [
        { value: 2, label: "2 字节指令" },
        { value: 4, label: "4 字节指令" },
      ],
      defaultValue: 4,
    },
  ],
  buildSteps(inputs): LessonStep[] {
    const eventType = String(inputs.eventType ?? "fault");
    const curPC = Number(inputs.curPC ?? 4112);
    const instLen = Number(inputs.instLen ?? 4);
    const nextPC = curPC + instLen;

    const specs: Record<
      string,
      {
        title: string;
        sync: string;
        when: string;
        retLabel: string;
        retHex: string;
        tone: "active" | "accent" | "alert" | "ok";
        why: string;
      }
    > = {
      ext_irq: {
        title: "异步外中断（I/O / 时钟）",
        sync: "异步（与当前指令无关）",
        when: "当前指令执行完毕后检测 INTR",
        retLabel: `${toHex(nextPC)}（下一条指令 PC+L）`,
        retHex: toHex(nextPC),
        tone: "active",
        why: "当前指令已完整执行完毕，CPU 在指令周期末尾响应外中断，故压栈保存的是下一条指令地址 PC+L。",
      },
      trap: {
        title: "陷入 Trap（系统调用）",
        sync: "同步内中断（自愿触发）",
        when: "执行访管指令期间主动触发",
        retLabel: `${toHex(nextPC)}（下一条指令 PC+L）`,
        retHex: toHex(nextPC),
        tone: "ok",
        why: "系统调用指令本身执行成功，内核完成服务后理应从紧随其后的下一条指令 PC+L 继续运行。",
      },
      fault: {
        title: "故障 Fault（缺页异常）",
        sync: "同步内中断（可恢复）",
        when: "访存译码/执行中途被迫中止",
        retLabel: `${toHex(curPC)}（当前指令 PC 重执）`,
        retHex: toHex(curPC),
        tone: "accent",
        why: "当前指令尚未读到所需页面，OS 调页并更新页表后，必须返回当前指令地址 PC 重新执行该条指令！",
      },
      abort: {
        title: "终止 Abort（致命错误）",
        sync: "同步内中断（不可恢复）",
        when: "执行中检测到致命硬件/算术错",
        retLabel: "不返回用户断点（终止进程）",
        retHex: "ABORT",
        tone: "alert",
        why: "发生不可恢复的严重错误，操作系统无法修复现场，直接回收资源并异常终止当前进程。",
      },
    };
    const sp = specs[eventType] ?? specs.fault;

    return [
      {
        id: "os03-s0",
        index: 0,
        operatorCall: `os.irq.classify(type="${eventType}", pc=${toHex(curPC)})`,
        focusLabel: `识别「${sp.title}」的同步/异步属性与检测时机`,
        focusIds: ["irq-src"],
        kidAction: `程序正读到门牌号 ${toHex(curPC)} 这条指令，突然发生了「${sp.title}」！它属于「${sp.sync}」，CPU 立刻拉下保护闸门！`,
        kidWhy: `外中断来自 CPU 外部（如硬盘完工），总等手头指令干完再搭理；内中断（异常）是当前指令自己出状况，必须当场处理！`,
        formalAction: `事件分类：${sp.title}（${sp.sync}），检测时机为「${sp.when}」。硬件隐指令先关中断、保存断点与 PSW，再经中断向量表转入内核处理例程。`,
        formalWhy: `408 概念铁律：系统调用通过封装库函数（用户态）压参，执行 TRAP 陷入内核态；中断隐指令由硬件自动完成，而保存通用寄存器现场由软件（OS）完成！`,
        analogyBoundary: {
          whereItBreaks: "调用 C 标准库函数如 printf()/read() 时，库函数前半段仍在用户态运行，只有执行到内部的 TRAP/syscall 才切入内核态！",
          examTruth: "硬件隐指令保存 PC 和 PSW；通用寄存器内容通常由操作系统中断服务程序开头保存。",
        },
        sceneState: {
          headline: `步骤 1 · 中断/异常分类与隐指令流程`,
          formula: `PC=${toHex(curPC)}, L=${instLen}B → 类型：${sp.title}`,
          flow: [
            { id: "q-inst", label: `指令 @${toHex(curPC)}`, sub: `长度 ${instLen} 字节`, tone: "normal" },
            { id: "q-evt", label: sp.title.split("（")[0], sub: sp.sync.slice(0, 6), tone: sp.tone },
            { id: "q-hw", label: "硬件中断隐指令", sub: "关中断/存PC&PSW", tone: "active" },
            { id: "q-os", label: "内核服务例程", sub: "存通用寄存器/处理", tone: "ok" },
          ],
          metrics: [
            { k: "同步 / 异步", v: eventType === "ext_irq" ? "异步 (外中断)" : "同步 (内中断)" },
            { k: "可否屏蔽", v: eventType === "ext_irq" ? "可屏蔽(INTR)" : "不可屏蔽" },
            { k: "检测时机", v: eventType === "ext_irq" ? "指令周期末尾" : "指令执行期间" },
            { k: "隐指令保存", v: "PC + PSW" },
          ],
          invariant: `异常（内中断）与当前执行指令严格同步，外中断与当前指令异步`,
        },
      },
      {
        id: "os03-s1",
        index: 1,
        operatorCall: `os.irq.computeReturnPC(type="${eventType}", curPC=${toHex(curPC)}, len=${instLen})`,
        focusLabel: `精确计算 IRET 返回断点：${sp.retLabel}`,
        focusIds: ["ret-pc"],
        kidAction:
          eventType === "fault"
            ? `课本缺页刚补粘好，书签故意插在 ${toHex(curPC)}（本句开头），回到用户态后把这句重读一遍！`
            : eventType === "abort"
              ? `发生严重故障没法接着读了，管理员直接合上书本，终止这个进程！`
              : `这一句已经办妥啦，书签插在下一句 ${toHex(nextPC)}，办完直接往下继续跑！`,
        kidWhy: sp.why,
        formalAction: `断点计算：当前 PC=${toHex(curPC)}，指令长 L=${instLen}B，顺序下址 PC+L=${toHex(nextPC)}。对「${sp.title}」压入内核栈的返回地址为：${sp.retLabel}。`,
        formalWhy: `408 高频真题对比：Fault（缺页、保护违例可修复）→ 返回 PC；Trap（系统调用、断点调试）与外中断 → 返回 PC+L；Abort → 终止进程。`,
        analogyBoundary: null,
        sceneState: {
          headline: `步骤 2 · 内核栈保存断点与指令地址对照`,
          formula: `当前 PC=${toHex(curPC)} | 下一条 PC+L=${toHex(nextPC)} | 实际返回=${sp.retHex}`,
          cells: [
            { label: "当前指令 PC", value: toHex(curPC), sub: eventType === "fault" ? "Fault 返回此处!" : "触发点", tone: eventType === "fault" ? "accent" : "normal" },
            { label: "下一条 PC+L", value: toHex(nextPC), sub: eventType === "ext_irq" || eventType === "trap" ? "正常返回此处!" : `+${instLen}B`, tone: eventType === "ext_irq" || eventType === "trap" ? "ok" : "muted" },
            { label: "内核栈压入断点", value: sp.retHex, sub: eventType === "abort" ? "终止进程" : "IRET 弹出至 PC", tone: sp.tone },
            { label: "恢复后行为", value: eventType === "fault" ? "重执当前指令" : eventType === "abort" ? "回收 PCB" : "执行下一条", sub: "返回用户态", tone: sp.tone },
          ],
          metrics: [
            { k: "当前指令 PC", v: toHex(curPC) },
            { k: "指令长度 L", v: `${instLen} B` },
            { k: "保存返回断点", v: sp.retHex },
            { k: "是否重执本指令", v: eventType === "fault" ? "是 (必须重执)" : "否" },
          ],
          invariant: `故障 Fault 修补后必须重执原指令（PC）；陷阱与外中断执行完毕进下一条（PC+L）`,
        },
      },
      {
        id: "os03-s2",
        index: 2,
        operatorCall: `exam.verifyReturnPC(type="${eventType}", curPC=${toHex(curPC)}, nextPC=${toHex(nextPC)})`,
        focusLabel: `检验返回断点：${sp.title} 处理完成后的 PC 值`,
        focusIds: ["ret-check"],
        kidAction: `考前默念三句口诀：缺页重做回 PC，外中访管走下句，终止出错直接退！`,
        kidWhy: `把指令长度 L 算进去，就能一眼看穿十六进制返回地址是 ${toHex(curPC)} 还是 ${toHex(nextPC)}！`,
        formalAction: `当位于 ${toHex(curPC)} 的 ${instLen} 字节指令遇到「${sp.title}」时，内核处理后的返回去向必为「${sp.retLabel}」。`,
        formalWhy: `注意：外中断虽发生在某条指令执行期间，但 CPU 只有在当前指令执行结束后才采样中断请求线，故返回地址一定是下一条指令地址。`,
        analogyBoundary: null,
        prompt: {
          question: `位于 ${toHex(curPC)} 的 ${instLen} 字节指令遇到「${sp.title}」，处理完毕后 CPU 将返回何处？`,
          ungraded: true,
          choices: uniqueChoices(
            "os03-p",
            sp.retLabel,
            `非常准确！${sp.why}`,
            [
              {
                label: `${toHex(curPC)}（当前指令 PC 重执）`,
                feedback: `只有可恢复的故障 Fault（如缺页）才会返回当前指令 ${toHex(curPC)} 重新执行哦！`,
              },
              {
                label: `${toHex(nextPC)}（下一条指令 PC+L）`,
                feedback: `外中断与陷阱 Trap 返回下一条指令 ${toHex(nextPC)}；请再确认当前选中的事件类型！`,
              },
              {
                label: "不返回用户断点（终止进程）",
                feedback: `只有不可恢复的终止 Abort 才会直接终止进程，当前事件是可以正常返回执行的！`,
              },
            ],
          ),
        },
        sceneState: {
          headline: `步骤 3 · 四类中断/异常返回断点速查卡`,
          formula: `外中断/Trap → ${toHex(nextPC)} | Fault → ${toHex(curPC)} | Abort → 终止`,
          cells: [
            { label: "外中断 IRQ", value: toHex(nextPC), sub: "异步 · 下一条", tone: eventType === "ext_irq" ? "active" : "muted" },
            { label: "陷阱 Trap", value: toHex(nextPC), sub: "自愿 · 下一条", tone: eventType === "trap" ? "ok" : "muted" },
            { label: "故障 Fault", value: toHex(curPC), sub: "缺页 · 重执本条", tone: eventType === "fault" ? "accent" : "muted" },
            { label: "终止 Abort", value: "KILL", sub: "致命 · 终止进程", tone: eventType === "abort" ? "alert" : "muted" },
          ],
          metrics: [
            { k: "当前选中", v: sp.title.split("（")[0] },
            { k: "精确结果", v: sp.retHex },
            { k: "返回指令", v: eventType === "abort" ? "exit/kill" : "IRET" },
            { k: "PSW 恢复", v: eventType === "abort" ? "调度新进程" : "切回用户态" },
          ],
          invariant: `四类事件与返回断点一一对应 · 绝不混淆 Fault 与 Trap`,
        },
      },
    ];
  },
});

const LAB_04_SEVEN_STATE = makeLab({
  id: "os-lab-04",
  title: "PCB 常驻内存与进程七态（挂起/激活）状态机",
  subject: "OS",
  family: "os-sched-sync",
  difficulty: "408 操作系统核心 · 第 2 章",
  examLinkLabel: "七态模型 · 静止阻塞等待事件到达→静止就绪（绝不直入内存）",
  knowledgeId: "os.process.seven_state",
  prerequisites: ["进程三态转换", "内存与外存对换区"],
  learningGoal:
    "调节初始状态与挂起/激活/事件到达动作，彻底理解“是否缺事件（就绪/阻塞）”与“是否在内存（活动/静止）”的正交关系。",
  zeroIntro: {
    terms: ["PCB（进程控制块，常驻内存）", "活动态（在内存）vs 静止/挂起态（在外存）", "中级调度（内存对换）"],
    prereq: "把内存想成教室、外存想成走廊：被请出教室（挂起）后，档案卡（PCB）还留在老师讲台上！",
    whyUse: "408 常考“进程被挂起后 PCB 在哪”以及“静止阻塞等待的 I/O 完成后变成什么态”——这两个点一考就错一大片！",
  },
  summaryKid:
    "教室太挤时把不急的小朋友请到走廊（挂起），但花名册（PCB）永远放讲台！走廊里等包裹的小朋友拿到包裹后，还是先站在走廊里举手（静止就绪），等教室有空位再喊进来！",
  summaryFormal:
    "构建正交二维状态空间（内存/外存 × 就绪/阻塞），演练中级调度挂起/激活操作与静止阻塞事件唤醒的精确转移边。",
  controls: [
    {
      id: "initState",
      label: "进程当前所处状态",
      kind: "select",
      options: [
        { value: "ready", label: "活动就绪（内存·不缺事件）" },
        { value: "blocked", label: "活动阻塞（内存·等事件）" },
        { value: "ready_susp", label: "静止就绪（外存·不缺事件）" },
        { value: "blocked_susp", label: "静止阻塞（外存·等事件）" },
      ],
      defaultValue: "blocked_susp",
    },
    {
      id: "event",
      label: "发生的调度 / 外部事件",
      kind: "select",
      options: [
        { value: "io_done", label: "等待的 I/O 事件完成" },
        { value: "suspend", label: "内存紧张 → 挂起换出 (Suspend)" },
        { value: "activate", label: "内存充裕 → 激活调入 (Activate)" },
      ],
      defaultValue: "io_done",
    },
  ],
  buildSteps(inputs): LessonStep[] {
    const initState = String(inputs.initState ?? "blocked_susp");
    const event = String(inputs.event ?? "io_done");

    const stateNames: Record<string, { label: string; loc: string; wait: string }> = {
      ready: { label: "活动就绪", loc: "内存", wait: "不缺事件(可上CPU)" },
      blocked: { label: "活动阻塞", loc: "内存", wait: "等待 I/O 或资源" },
      ready_susp: { label: "静止就绪", loc: "外存对换区", wait: "不缺事件(需先调入)" },
      blocked_susp: { label: "静止阻塞", loc: "外存对换区", wait: "等待 I/O 或资源" },
    };

    let nextState = initState;
    let reason = "";
    let changed = true;

    if (event === "suspend") {
      if (initState === "ready") {
        nextState = "ready_susp";
        reason = "中级调度将映像换出至外存对换区，腾出物理内存；PCB 仍常驻内存。";
      } else if (initState === "blocked") {
        nextState = "blocked_susp";
        reason = "最典型挂起路径：先把内存中睡大觉的阻塞进程换到外存，PCB 留在内存继续挂在阻塞队列。";
      } else {
        changed = false;
        reason = "进程映像本来就已经在外存挂起区，无需重复执行换出操作。";
      }
    } else if (event === "activate") {
      if (initState === "ready_susp") {
        nextState = "ready";
        reason = "内存充裕时中级调度将其映像调回内存，重新进入活动就绪队列参与 CPU 竞争。";
      } else if (initState === "blocked_susp") {
        nextState = "blocked";
        reason = "极少数场景（内存宽裕且预计事件马上完成）将其激活回内存变为活动阻塞。";
      } else {
        changed = false;
        reason = "进程映像已经在物理内存中，无需执行外存激活调入。";
      }
    } else {
      // io_done
      if (initState === "blocked") {
        nextState = "ready";
        reason = "等待的事件完成，进程仍在内存，直接进入活动就绪队列等待低级调度。";
      } else if (initState === "blocked_susp") {
        nextState = "ready_susp";
        reason = "408 头号易错边！I/O 事件完成只解除“阻塞”，但映像仍在外存，所以变为「静止就绪」而非活动就绪！";
      } else {
        changed = false;
        reason = "当前进程本来就处于就绪类状态，并未等待该阻塞事件，状态保持不变。";
      }
    }

    const s0 = stateNames[initState];
    const s1 = stateNames[nextState];

    return [
      {
        id: "os04-s0",
        index: 0,
        operatorCall: `os.pcb.inspect(state="${initState}")`,
        focusLabel: `解剖 PCB 常驻内存原则：当前映像在「${s0.loc}」，但 PCB 始终在「内存」`,
        focusIds: ["pcb-mem"],
        kidAction: `不管这个进程现在躲在教室（内存）还是走廊（外存），它的学生档案卡（PCB）永远稳稳放在教室讲台上，老师一查就知道它在哪！`,
        kidWhy: `PCB 是进程存在的唯一标志；如果把 PCB 也扔到磁盘，操作系统连进程还在不在、事件到了该唤醒谁都找不到！`,
        formalAction: `当前状态「${s0.label}」：进程映像位于${s0.loc}，事件维度为「${s0.wait}」。无论是否挂起，PCB（含 PID、状态、外存交换地址、打开文件指针）均常驻内核内存。`,
        formalWhy: `中级调度（内存调度）负责挂起与激活，本质是调整内存多道程序度以提升内存利用率与吞吐量。`,
        analogyBoundary: {
          whereItBreaks: "“挂起”把进程代码和数据换出到外存，但绝不会把 PCB 一起换出，也不会杀死进程！",
          examTruth: "挂起后：进程映像→外存对换区；PCB→仍常驻内存！且静止阻塞收到事件后只能去静止就绪！",
        },
        sceneState: {
          headline: `步骤 1 · PCB 常驻内存与初始状态快照（${s0.label}）`,
          formula: `PCB 位置 = 常驻内核内存 | 进程映像位置 = ${s0.loc}`,
          cells: [
            { label: "PCB 档案卡", value: "常驻内存", sub: "进程唯一标志", tone: "ok" },
            { label: "进程映像", value: s0.loc, sub: s0.loc === "内存" ? "活动态" : "挂起/静止态", tone: s0.loc === "内存" ? "active" : "accent" },
            { label: "事件维度", value: initState.includes("blocked") ? "等待事件" : "条件齐备", sub: s0.wait.slice(0, 8), tone: initState.includes("blocked") ? "alert" : "ok" },
            { label: "当前全称", value: s0.label, sub: "触发事件前", tone: "active" },
          ],
          metrics: [
            { k: "挂起调度层", v: "中级调度 (对换)" },
            { k: "PCB 是否换出", v: "绝不换出" },
            { k: "能否被 CPU 选中", v: initState === "ready" ? "可以 (在内存)" : "不能" },
            { k: "正交两维度", v: "内存×事件" },
          ],
          invariant: `进程存在 ⇔ PCB 常驻内存 · 挂起仅换出映像不销毁 PCB`,
        },
      },
      {
        id: "os04-s1",
        index: 1,
        operatorCall: `os.fsm7.step(from="${initState}", event="${event}")`,
        focusLabel: `执行事件触发状态跃迁：${s0.label} → ${s1.label}`,
        focusIds: ["fsm7-edge"],
        kidAction: changed
          ? `铃响了！进程从「${s0.label}」一步迈进了「${s1.label}」——注意看教室/走廊和等不等包裹两个开关，每次只拨动对应的那一个！`
          : `这次动作对「${s0.label}」不起作用，进程原地不动，仍然留在「${s1.label}」！`,
        kidWhy: reason,
        formalAction: `状态转换结果：${s0.label} → ${s1.label}（${changed ? "合法有效转换" : "无状态变化"}）。${reason}`,
        formalWhy: `牢记二维正交：挂起/激活只改变“内存↔外存”，事件到达/请求只改变“阻塞↔就绪”，二者彼此独立互不越界！`,
        analogyBoundary: null,
        sceneState: {
          headline: `步骤 2 · 七态正交矩阵跃迁（${s0.label} → ${s1.label}）`,
          formula: `内存维度：${s0.loc} → ${s1.loc} | 事件维度：${initState.includes("blocked") ? "阻塞" : "就绪"} → ${nextState.includes("blocked") ? "阻塞" : "就绪"}`,
          cells: [
            { label: "活动就绪 (内存)", value: nextState === "ready" ? "★ 当前" : "Ready", sub: "可参与低级调度", tone: nextState === "ready" ? "ok" : "normal" },
            { label: "活动阻塞 (内存)", value: nextState === "blocked" ? "★ 当前" : "Blocked", sub: "挂起首选目标", tone: nextState === "blocked" ? "alert" : "normal" },
            { label: "静止就绪 (外存)", value: nextState === "ready_susp" ? "★ 当前" : "ReadySusp", sub: "激活后回活动就绪", tone: nextState === "ready_susp" ? "accent" : "muted" },
            { label: "静止阻塞 (外存)", value: nextState === "blocked_susp" ? "★ 当前" : "BlkSusp", sub: "事件到→静止就绪", tone: nextState === "blocked_susp" ? "alert" : "muted" },
          ],
          metrics: [
            { k: "起始状态", v: s0.label },
            { k: "触发事件", v: event === "io_done" ? "I/O 完成" : event === "suspend" ? "挂起换出" : "激活调入" },
            { k: "目标状态", v: s1.label },
            { k: "映射变更", v: changed ? "发生跃迁" : "保持原态" },
          ],
          invariant: `静止阻塞 + 事件到达 = 静止就绪（外存） · 绝不一步跳过中级调度直入内存`,
        },
      },
      {
        id: "os04-s2",
        index: 2,
        operatorCall: `exam.verifySevenState(init="${initState}", event="${event}", next="${nextState}")`,
        focusLabel: `随堂核验：确认「${s0.label}」遇到该事件后的准确目标态`,
        focusIds: ["fsm7-quiz"],
        kidAction: `只要记住“挂起换走廊、事件解阻塞、两件事分开算”，七态图再复杂也不会迷路！`,
        kidWhy: `中级调度管“进出教室”，I/O 中断管“包裹到了没”，井水不犯河水！`,
        formalAction: `经状态机核验，「${s0.label}」在触发「${event === "io_done" ? "等待的 I/O 事件完成" : event === "suspend" ? "挂起换出" : "激活调入"}」后进入「${s1.label}」（映像位于${s1.loc}，PCB 仍在内存）。`,
        formalWhy: `408 常见综合题把三级调度串起来：高级调度（创建进程入内存）、中级调度（挂起/激活）、低级调度（就绪→运行分 CPU）。`,
        analogyBoundary: null,
        prompt: {
          question: `处于「${s0.label}」的进程遇到「${event === "io_done" ? "等待的 I/O 事件完成" : event === "suspend" ? "系统挂起换出" : "系统激活调入"}」后，将处于什么状态？`,
          ungraded: true,
          choices: uniqueChoices(
            "os04-p",
            `${s1.label}（映像在${s1.loc}，PCB 在内存）`,
            `完全正确！${reason}`,
            [
              {
                label: "活动就绪（映像在内存，PCB 在内存）",
                feedback: `注意检查进程当前是否原本就在外存挂起区——事件完成不会自动把外存映像搬回内存哦！`,
              },
              {
                label: "静止就绪（映像在外存对换区，PCB 在内存）",
                feedback: `再核对「内存/外存」和「就绪/阻塞」这两个正交开关到底拨动了哪一个！`,
              },
              {
                label: "活动阻塞（映像在内存，PCB 在内存）",
                feedback: `核对事件效果：I/O 完成解除阻塞，挂起把映像送往外存，激活把映像调回内存！`,
              },
            ],
          ),
        },
        sceneState: {
          headline: `步骤 3 · 三级调度与七态模型全景对照`,
          formula: `高级(外存→内存新建) | 中级(挂起↔激活) | 低级(活动就绪→运行)`,
          flow: [
            { id: "d-hi", label: "高级调度", sub: "作业→活动就绪", tone: "normal" },
            { id: "d-mid", label: "中级调度", sub: "活动↔静止(对换)", tone: "accent" },
            { id: "d-lo", label: "低级调度", sub: "活动就绪→运行", tone: "ok" },
            { id: "d-pcb", label: "PCB 全程驻留", sub: "仅撤销时回收", tone: "active" },
          ],
          metrics: [
            { k: "本次终态", v: s1.label },
            { k: "映像位置", v: s1.loc },
            { k: "PCB 位置", v: "内核内存" },
            { k: "调度频率", v: "低级 >> 中级 > 高级" },
          ],
          invariant: `七态 = 创建 + 终止 + 运行 + 活动就绪 + 活动阻塞 + 静止就绪 + 静止阻塞`,
        },
      },
    ];
  },
});

const LAB_05_FORK_COW = makeLab({
  id: "os-lab-05",
  title: "fork() 写时复制（COW）与物理页框动态分裂",
  subject: "OS",
  family: "cache-vm",
  difficulty: "408 操作系统核心 · 第 2/3 章联动",
  examLinkLabel: "fork() 返回值双分支 · 写时复制只读共享 → 写保护缺页分裂",
  knowledgeId: "os.process.fork_cow",
  prerequisites: ["虚拟内存与页表", "缺页异常"],
  learningGoal:
    "调节进程总页数、子进程写入页数与复制策略，直观算出 COW 相比全量拷贝节省了多少物理页框与拷贝流量。",
  zeroIntro: {
    terms: ["fork() 父子双返回值", "写时复制（Copy-On-Write, COW）", "写保护异常与页框引用计数"],
    prereq: "像双胞胎共用同一本笔记本：只要大家都只看书不涂改，复印 0 页；谁要写第 3 页，再单独复印第 3 页给他写！",
    whyUse: "fork()+exec() 是 Linux 创建新程序的标准套路，COW 省掉无用拷贝是 408 进程与虚存跨章综合题的最爱！",
  },
  summaryKid:
    "刚 fork 完，爸爸和儿子先合看同一套画册并贴上“暂勿涂画”标签；儿子想改哪几页，管理员才把那几页现复印一份新纸给他涂！",
  summaryFormal:
    "模拟 fork() 后父子页表映射同一物理页框并置只读位（RW=0），统计子进程写操作触发写保护异常后的页框分裂与内存节省量。",
  controls: [
    { id: "totalPages", label: "父进程原有内存页数（每页 4KB）", kind: "range", min: 4, max: 8, step: 1, unit: "页", defaultValue: 6 },
    { id: "writePages", label: "子进程后续修改的页数", kind: "range", min: 0, max: 4, step: 1, unit: "页", defaultValue: 2 },
    {
      id: "mode",
      label: "fork() 内存拷贝策略",
      kind: "select",
      options: [
        { value: "cow", label: "现代写时复制（COW）" },
        { value: "eager", label: "传统全量深拷贝（Eager）" },
      ],
      defaultValue: "cow",
    },
  ],
  buildSteps(inputs): LessonStep[] {
    const totalPages = Number(inputs.totalPages ?? 6);
    const writePages = Math.min(totalPages, Number(inputs.writePages ?? 2));
    const mode = String(inputs.mode ?? "cow");
    const isCow = mode === "cow";

    const initFrames = isCow ? totalPages : totalPages * 2;
    const finalFrames = isCow ? totalPages + writePages : totalPages * 2;
    const savedFrames = totalPages * 2 - finalFrames;
    const copiedKB = isCow ? writePages * 4 : totalPages * 4;
    const sharedAfter = isCow ? totalPages - writePages : 0;

    return [
      {
        id: "os05-s0",
        index: 0,
        operatorCall: `os.fork(pages=${totalPages}, strategy="${mode}")`,
        focusLabel: `fork() 瞬间：父进程返回子 PID，子进程返回 0；物理页框占用 = ${initFrames} 框`,
        focusIds: ["fork-init"],
        kidAction: isCow
          ? `fork() 一声令下，系统只复印了目录（页表），${totalPages} 页正文先由父子合看（引用计数=2），全都贴上“只读封条”！`
          : `传统全量拷贝太老实：不管子进程改不改，立刻把 ${totalPages} 页全部复印一遍，瞬间占掉 ${initFrames} 个页框！`,
        kidWhy: isCow
          ? `如果子进程下一句马上调用 exec() 换成全新程序，刚才没复印那 ${totalPages} 页就彻底白赚啦！`
          : `全量拷贝在 fork() 后紧接 exec() 时会白白浪费 ${totalPages * 4} KB 的拷贝时间和物理页框！`,
        formalAction: isCow
          ? `COW 策略下 fork() 仅复制父进程 PCB 与页表，将父子所有 ${totalPages} 个可写页表项置为只读（RW=0），物理页框引用计数 ref=2，此时仅占 ${totalPages} 个物理页框。`
          : `全量拷贝策略下 fork() 立即分配 ${totalPages} 个新页框并复制 ${totalPages * 4} KB 数据，父子页表直接指向互异物理页框（共 ${initFrames} 框）。`,
        formalWhy: `fork() 一次调用两次返回：父进程拿到子进程 PID（>0），子进程拿到 0；二者拥有各自独立的虚拟地址空间和页表！`,
        analogyBoundary: {
          whereItBreaks: "COW 期间父子进程的同一变量“虚拟地址完全相同”，但写分裂后映射到不同物理页框，修改互不影响！",
          examTruth: "触发 COW 拷贝的是 CPU 硬件抛出的「写保护缺页异常」，OS 捕获后分配新页框再恢复可写位 RW=1！",
        },
        sceneState: {
          headline: `步骤 1 · fork() 刚返回时的父子页表映射（${isCow ? "COW 模式" : "全量拷贝"}）`,
          formula: `初始物理页框 = ${initFrames} 框 | 共享页 = ${isCow ? totalPages : 0} 页 | 立即拷贝 = ${isCow ? 0 : totalPages * 4} KB`,
          cells: Array.from({ length: totalPages }, (_, i) => ({
            label: `父 VP${i}`,
            value: `F${i}`,
            sub: isCow ? "RW=0 ref=2" : "RW=1 独占",
            tone: isCow ? "accent" : "active",
          })),
          row2: Array.from({ length: totalPages }, (_, i) => ({
            label: `子 VP${i}`,
            value: isCow ? `F${i}` : `F${totalPages + i}`,
            sub: isCow ? "共享只读" : "已深拷贝",
            tone: isCow ? "accent" : "ok",
          })),
          metrics: [
            { k: "父进程返回值", v: "childPID (>0)" },
            { k: "子进程返回值", v: "0" },
            { k: "初始占用页框", v: `${initFrames} 框` },
            { k: "初始拷贝量", v: `${isCow ? 0 : totalPages * 4} KB` },
          ],
          invariant: `父子虚拟页号空间独立 · COW 初始零数据拷贝仅复制页表`,
        },
      },
      {
        id: "os05-s1",
        index: 1,
        operatorCall: `os.cow.writeChildPages(count=${writePages}, mode="${mode}")`,
        focusLabel: `子进程写入 ${writePages} 页后：总物理页框 = ${finalFrames} 框（节省 ${savedFrames} 框）`,
        focusIds: ["cow-split"],
        kidAction: isCow
          ? writePages > 0
            ? `子进程尝试往 VP0..VP${writePages - 1} 写字，撞上“只读封条”触发警报！管理员给这 ${writePages} 页现配新纸（F${totalPages}..F${totalPages + writePages - 1}），剩下 ${sharedAfter} 页继续共享！`
            : `子进程一页都没改写（比如只读或直接 exec），1 个新页框都没额外分配！`
          : `因为一开始就全复印好了，子进程写 ${writePages} 页不会触发异常，但之前已经多花了 ${totalPages} 个页框！`,
        kidWhy: `只为你真正动笔改的那 ${writePages} 页买单，不动笔的 ${sharedAfter} 页一分钱不花！`,
        formalAction: isCow
          ? `子进程写入 ${writePages} 页共触发 ${writePages} 次写保护异常，OS 分配 ${writePages} 个新物理页框并复制 ${copiedKB} KB，随后将父子对应 PTE 恢复 RW=1（旧框 ref 降为 1）。最终物理页框 = ${totalPages} + ${writePages} = ${finalFrames} 框。`
          : `全量拷贝模式下物理页框恒为 2 × ${totalPages} = ${finalFrames} 框，总拷贝数据量 = ${copiedKB} KB，较 COW 多占用 ${totalPages - writePages} 框。`,
        formalWhy: `若子进程随后调用 exec() 加载新镜像，未写入的只读共享页直接解除映射（ref 减 1），COW 的性能收益最大化。`,
        analogyBoundary: null,
        sceneState: {
          headline: `步骤 2 · 子进程修改 ${writePages} 页后的物理页框分裂图`,
          formula: `最终页框=${finalFrames}（较全量省 ${savedFrames} 框） | 累计拷贝=${copiedKB} KB`,
          cells: Array.from({ length: totalPages }, (_, i) => ({
            label: `父 VP${i}`,
            value: `F${i}`,
            sub: i < writePages || !isCow ? "RW=1 独占" : "RW=0 共享",
            tone: i < writePages ? "ok" : isCow ? "accent" : "active",
          })),
          row2: Array.from({ length: totalPages }, (_, i) => {
            const split = !isCow || i < writePages;
            return {
              label: `子 VP${i}`,
              value: split ? `F${totalPages + i}` : `F${i}`,
              sub: !isCow ? "预先拷贝" : i < writePages ? "写分裂新框!" : "仍共享 F" + i,
              tone: i < writePages && isCow ? "alert" : split ? "ok" : "accent",
            };
          }),
          metrics: [
            { k: "写保护异常数", v: `${isCow ? writePages : 0} 次` },
            { k: "最终物理页框", v: `${finalFrames} 框` },
            { k: "仍共享页数", v: `${sharedAfter} 页` },
            { k: "实际拷贝数据", v: `${copiedKB} KB` },
          ],
          invariant: `COW 总页框 = 原页数(${totalPages}) + 被写页数(${writePages}) = ${totalPages + writePages}`,
        },
      },
      {
        id: "os05-s2",
        index: 2,
        operatorCall: `exam.verifyForkCow(total=${totalPages}, written=${writePages}, mode="${mode}")`,
        focusLabel: `随堂自测：核算最终占用的物理页框总数`,
        focusIds: ["cow-quiz"],
        kidAction: `算一下现在仓库里一共拆封了几张物理纸：原来 ${totalPages} 张，${isCow ? `改写补印 ${writePages} 张` : `全量多印 ${totalPages} 张`}，总共 ${finalFrames} 张！`,
        kidWhy: `只把“真正分配出去的物理页框”数清楚，就能秒杀所有 COW 内存核算题！`,
        formalAction: `在「${isCow ? "COW 写时复制" : "全量深拷贝"}」策略下，父进程 ${totalPages} 页、子进程写入 ${writePages} 页后，父子合计占用 ${finalFrames} 个物理页框，累计拷贝 ${copiedKB} KB。`,
        formalWhy: `注意：不仅子进程写会触发分裂，父进程修改共享页同样会触发写保护异常并分配新页框！`,
        analogyBoundary: null,
        prompt: {
          question: `父进程原有 ${totalPages} 页，采用「${isCow ? "写时复制 COW" : "全量深拷贝"}」执行 fork() 后，子进程修改了 ${writePages} 页，此时父子共占用多少个物理页框？`,
          ungraded: true,
          choices: uniqueChoices(
            "os05-p",
            `${finalFrames} 个物理页框（拷贝 ${copiedKB} KB）`,
            `算得太准了！${isCow ? `原 ${totalPages} 框 + 写分裂新增 ${writePages} 框 = ${finalFrames} 框！` : `全量拷贝直接占 2 × ${totalPages} = ${finalFrames} 框！`}`,
            [
              {
                label: `${isCow ? totalPages * 2 : totalPages + writePages} 个物理页框`,
                feedback: `那是「${isCow ? "传统全量拷贝" : "写时复制 COW"}」策略的结果哦，核对当前选中的复制策略！`,
              },
              {
                label: `${totalPages} 个物理页框`,
                feedback: `只有在 COW 策略且写入页数为 0 时才保持 ${totalPages} 框不变，别漏算新分裂的页框！`,
              },
              {
                label: `${finalFrames + 2} 个物理页框`,
                feedback: `核对公式：COW = 原页数 + 修改页数，全量拷贝 = 2 × 原页数！`,
              },
            ],
          ),
        },
        sceneState: {
          headline: `步骤 3 · COW vs 全量拷贝内存账单对比`,
          formula: `COW=${totalPages + writePages} 框 (${writePages * 4}KB) vs 全量=${totalPages * 2} 框 (${totalPages * 4}KB)`,
          cells: [
            { label: "COW 最终页框", value: `${totalPages + writePages} 框`, sub: `省 ${totalPages - writePages} 框`, tone: isCow ? "ok" : "normal" },
            { label: "全量最终页框", value: `${totalPages * 2} 框`, sub: "无共享", tone: !isCow ? "alert" : "muted" },
            { label: "COW 拷贝开销", value: `${writePages * 4} KB`, sub: `${writePages} 次异常`, tone: "active" },
            { label: "代码段始终共享", value: "只读共享", sub: "永不触发写分裂", tone: "accent" },
          ],
          metrics: [
            { k: "当前策略", v: isCow ? "COW" : "Eager 全量" },
            { k: "最终页框", v: `${finalFrames} 框` },
            { k: "节省页框", v: `${savedFrames} 框` },
            { k: "孤儿/僵尸考点", v: "wait() 回收 PCB" },
          ],
          invariant: `COW 仅在写入共享页时按页分配 · 绝不浪费未写页面的物理内存`,
        },
      },
    ];
  },
});

const LAB_06_ULT_KLT = makeLab({
  id: "os-lab-06",
  title: "用户级线程（ULT）vs 内核级线程（KLT）并发阻塞对比",
  subject: "OS",
  family: "os-sched-sync",
  difficulty: "408 操作系统核心 · 第 2 章",
  examLinkLabel: "多线程模型 · 单线程阻塞连坐 vs 多核并行 · 线程共享与私有资源",
  knowledgeId: "os.thread.ult_klt",
  prerequisites: ["进程与 PCB", "阻塞式系统调用"],
  learningGoal:
    "调节线程模型、CPU 核数与线程数，亲眼观察 ULT 遭遇阻塞系统调用时为何全进程“连坐卡死”，以及 KLT 如何利用多核真正并行。",
  zeroIntro: {
    terms: ["用户级线程 ULT（多对一）", "内核级线程 KLT（一对一）", "线程共享资源 vs 私有资源"],
    prereq: "想象 4 位同学共用 1 张进场门票（ULT）vs 每人各有 1 张门票（KLT）：只有 1 张票时，1 人被保安拦住，全队都得停下！",
    whyUse: "408 选择题几乎隔年必考“ULT/KLT 的调度主体、能否利用多核、阻塞影响范围、线程私有栈/寄存器”！",
  },
  summaryKid:
    "ULT 像内核只认整个小队发 1 张通行证，1 个队员去买水（阻塞 I/O），全队原地罚站；KLT 每位队员都有内核通行证，1 人买水，剩下队员照样多核狂奔！",
  summaryFormal:
    "对比多对一（ULT）、一对一（KLT）与多对多（M:N）线程模型在多核并行度、切换态开销及阻塞式系统调用下的调度时间轴。",
  controls: [
    {
      id: "model",
      label: "线程实现模型",
      kind: "select",
      options: [
        { value: "ult", label: "用户级线程 ULT（多对一）" },
        { value: "klt", label: "内核级线程 KLT（一对一）" },
        { value: "hybrid", label: "混合模型 M:N（内核线程=核数）" },
      ],
      defaultValue: "ult",
    },
    { id: "cores", label: "物理 CPU 核心数", kind: "range", min: 1, max: 4, step: 1, unit: "核", defaultValue: 2 },
    { id: "threads", label: "进程内用户线程总数", kind: "range", min: 2, max: 6, step: 1, unit: "个", defaultValue: 4 },
  ],
  buildSteps(inputs): LessonStep[] {
    const model = String(inputs.model ?? "ult");
    const cores = Number(inputs.cores ?? 2);
    const threads = Number(inputs.threads ?? 4);

    const kltCount = model === "ult" ? 1 : model === "klt" ? threads : Math.min(cores, threads);
    const maxParallel = Math.min(cores, kltCount);
    const runWhileT1Blocked =
      model === "ult" ? 0 : Math.min(cores, Math.max(0, kltCount - 1), threads - 1);
    const wholeProcessBlocked = runWhileT1Blocked === 0;
    const switchNeedKernel = model === "klt";

    const bars =
      model === "ult"
        ? [
            { label: "T1 跑", start: 0, end: 2, lane: 0, tone: "active" as const },
            { label: "T1 I/O阻塞→全进程冻结!", start: 2, end: 6, lane: 0, tone: "alert" as const },
            { label: "T2 恢复", start: 6, end: 9, lane: 0, tone: "ok" as const },
          ]
        : [
            { label: "T1 跑", start: 0, end: 2, lane: 0, tone: "active" as const },
            { label: "T1 阻塞等I/O", start: 2, end: 6, lane: 0, tone: "alert" as const },
            { label: "T1 续跑", start: 6, end: 8, lane: 0, tone: "active" as const },
            ...(runWhileT1Blocked >= 1
              ? [{ label: "T2 照常并行!", start: 0, end: 8, lane: 1, tone: "ok" as const }]
              : [{ label: "仅1个内核线程→全阻塞", start: 2, end: 6, lane: 1, tone: "alert" as const }]),
            ...(runWhileT1Blocked >= 2
              ? [{ label: `T3..${threads} 多核并行`, start: 2, end: 8, lane: 2, tone: "accent" as const }]
              : []),
          ];

    return [
      {
        id: "os06-s0",
        index: 0,
        operatorCall: `os.thread.map(model="${model}", userThreads=${threads}, cores=${cores})`,
        focusLabel: `内核可见调度实体 = ${kltCount} 个，多核最大并行度 = ${maxParallel} 核`,
        focusIds: ["klt-map"],
        kidAction: `进程里有 ${threads} 位线程小伙伴，内核眼里看到的调度名额是 ${kltCount} 个；就算机器有 ${cores} 颗 CPU 核，同时最多只能铺开 ${maxParallel} 颗核干活！`,
        kidWhy:
          model === "ult"
            ? `ULT 的切换全由用户态线程库偷偷安排，内核压根不知道里面藏了 ${threads} 个线程，只给整个进程分 1 颗核！`
            : `内核能直接看见 ${kltCount} 个内核调度实体，可以把不同线程派发到多颗 CPU 核上真正并行！`,
        formalAction: `模型「${model.toUpperCase()}」映射关系：${threads} 个用户线程 → ${kltCount} 个内核级线程（KLT）。最高并发核数 = min(${cores}, ${kltCount}) = ${maxParallel}；线程切换${switchNeedKernel ? "需陷入内核态（开销较大）" : "主要在用户态完成（开销极小）"}。`,
        formalWhy: `408 必背划分：进程是**资源分配**基本单位（线程共享代码段、数据段、堆、打开文件）；线程是**独立调度**基本单位（私有 TCB、栈、PC、寄存器）。`,
        analogyBoundary: {
          whereItBreaks: "同进程内线程共享堆内存与全局变量，但绝不能共享运行栈和寄存器——否则函数调用返回地址立刻互相踩爆！",
          examTruth: "线程私有：线程 ID、程序计数器 PC、寄存器组、私有栈空间；线程共享：地址空间（代码/数据/堆）、打开文件表。",
        },
        sceneState: {
          headline: `步骤 1 · 线程模型映射与共享/私有边界`,
          formula: `用户线程=${threads} → 内核实体=${kltCount} | ${cores}核最大并行=${maxParallel}核`,
          flow: [
            { id: "t-u", label: `${threads} 用户线程`, sub: "各自私有栈/PC", tone: "active" },
            { id: "t-m", label: model === "ult" ? "多对一库调度" : model === "klt" ? "一对一内核调度" : "M:N 混合调度", sub: switchNeedKernel ? "需切内核态" : "用户态快切", tone: "accent" },
            { id: "t-k", label: `${kltCount} 内核实体`, sub: "OS 真正调度对象", tone: kltCount > 1 ? "ok" : "alert" },
            { id: "t-c", label: `${cores} 核 CPU`, sub: `实际利用 ${maxParallel} 核`, tone: maxParallel > 1 ? "ok" : "normal" },
          ],
          metrics: [
            { k: "内核可见实体", v: `${kltCount} 个` },
            { k: "最大并行核数", v: `${maxParallel} / ${cores} 核` },
            { k: "切换是否变态", v: switchNeedKernel ? "是 (进内核)" : "否 (用户态)" },
            { k: "线程私有资源", v: "栈 / PC / 寄存器" },
          ],
          invariant: `操作系统调度器以内核级线程为基本单位 · 并行上限 = min(CPU核数, KLT数)`,
        },
      },
      {
        id: "os06-s1",
        index: 1,
        operatorCall: `os.thread.simulateBlockingIO(t1Block=[2,6], model="${model}")`,
        focusLabel: `t=2 时 T1 发起阻塞式 read()：剩余可并行运行线程数 = ${runWhileT1Blocked}`,
        focusIds: ["thread-block"],
        kidAction: wholeProcessBlocked
          ? `糟了！t=2 时 T1 发起硬盘读取被内核拦住，因为只有 1 个内核名额，T2..T${threads} 全部被迫连坐发呆直到 t=6！`
          : `稳得很！t=2 时 T1 去等硬盘了，内核立刻让其他线程继续占满 ${runWhileT1Blocked} 颗 CPU 核全速狂奔，毫不耽误！`,
        kidWhy: wholeProcessBlocked
          ? `内核只管这一张通行证，一挂起就全队停摆，这正是 ULT 最大硬伤！`
          : `每个内核线程互不连坐，一个阻塞其余照跑，吞吐量大幅领先！`,
        formalAction: `t∈[2,6) 期间 T1 陷入阻塞系统调用：剩余活跃内核实体 = ${Math.max(0, kltCount - 1)}，同时可并行运行的同进程其他线程数 = ${runWhileT1Blocked}（${wholeProcessBlocked ? "整进程阻塞！" : "不阻塞其他线程"}）。`,
        formalWhy: `注意混合模型边界：当 M:N 模型只有 1 颗核（仅配 1 个内核线程）时，1 个阻塞也会占满唯一 KLT 导致其他线程暂停！`,
        analogyBoundary: null,
        sceneState: {
          headline: `步骤 2 · T1 阻塞式系统调用时间轴（t=2..6）`,
          formula: `阻塞期间并发活跃线程 = ${runWhileT1Blocked} | 是否全进程阻塞 = ${wholeProcessBlocked ? "是！" : "否"}`,
          bars,
          maxTime: 9,
          metrics: [
            { k: "T1 状态 (t=2..6)", v: "内核 I/O 阻塞" },
            { k: "其余线程并行数", v: `${runWhileT1Blocked} 个` },
            { k: "连坐阻塞?", v: wholeProcessBlocked ? "是 (全冻结)" : "否 (可并发)" },
            { k: "CPU 核利用率", v: `${runWhileT1Blocked}/${cores} 核` },
          ],
          invariant: `ULT 中任一线程执行阻塞系统调用必致全进程阻塞 · KLT 仅阻塞该线程自身`,
        },
      },
      {
        id: "os06-s2",
        index: 2,
        operatorCall: `exam.verifyThreadModel(model="${model}", cores=${cores}, threads=${threads})`,
        focusLabel: `随堂自测：判定 T1 阻塞期间其他线程的最大并行数`,
        focusIds: ["thread-quiz"],
        kidAction: `数清楚内核手里有几张通行证：发掉 1 张给正在等硬盘的 T1，剩下还有几张能上 CPU 核，答案一目了然！`,
        kidWhy: `同时受“剩下内核线程数”与“CPU 物理核数”两道天花板限制，取最小值！`,
        formalAction: `当前参数（模型=${model.toUpperCase()}，核数=${cores}，线程数=${threads}）下，T1 阻塞期间同进程最多有 ${runWhileT1Blocked} 个其他线程并行执行；正常运行最大并行度为 ${maxParallel} 核。`,
        formalWhy: `408 高频问法：若支持 ULT 的系统不支持 KLT，则操作系统调度单位仍是进程，线程对内核完全透明！`,
        analogyBoundary: null,
        prompt: {
          question: `在 ${cores} 核 CPU、${threads} 个线程的「${model === "ult" ? "ULT 多对一" : model === "klt" ? "KLT 一对一" : "M:N 混合(KLT=核数)"}」模型中，当 T1 发起阻塞式 read() 时，同进程其余线程最多有几个能同时并行运行？`,
          ungraded: true,
          choices: uniqueChoices(
            "os06-p",
            `${runWhileT1Blocked} 个（${wholeProcessBlocked ? "全进程被连坐阻塞" : "不连坐，其余线程继续并行"}）`,
            `判断精准！当前内核线程数为 ${kltCount}，T1 占用 1 个阻塞后，剩余可并行运行的线程上限为 min(${cores}, ${Math.max(0, kltCount - 1)}, ${threads - 1}) = ${runWhileT1Blocked}！`,
            [
              {
                label: `${threads - 1} 个（所有其他线程同时并行）`,
                feedback: `别忘了同时受物理 CPU 核心数（${cores} 核）与内核线程数（${kltCount} 个）的限制哦！`,
              },
              {
                label: "0 个（全进程被连坐阻塞）",
                feedback: `只有内核实体数 ≤ 1（例如 ULT 多对一）时才会全进程阻塞，当前还有空闲内核实体可调度！`,
              },
              {
                label: `${Math.min(cores, threads)} 个（不受阻塞影响）`,
                feedback: `T1 自己已经阻塞释放了执行权，最多从其余 ${threads - 1} 个线程与剩余内核实体中并行！`,
              },
            ],
          ),
        },
        sceneState: {
          headline: `步骤 3 · ULT vs KLT 408 必考维度对比`,
          formula: `ULT：用户态切换快、不能多核、一阻全阻 | KLT：切内核慢、真多核、互不连坐`,
          cells: [
            { label: "ULT 切换开销", value: "极低", sub: "用户态库函数", tone: model === "ult" ? "accent" : "normal" },
            { label: "ULT 多核并发", value: "不支持", sub: "最多占 1 核", tone: model === "ult" ? "alert" : "muted" },
            { label: "KLT 切换开销", value: "较高", sub: "须陷入内核态", tone: model === "klt" ? "accent" : "normal" },
            { label: "KLT 阻塞隔离", value: "支持", sub: "单线程阻塞不连坐", tone: model === "klt" ? "ok" : "normal" },
          ],
          metrics: [
            { k: "当前模型", v: model.toUpperCase() },
            { k: "正常并行度", v: `${maxParallel} 核` },
            { k: "阻塞期并行", v: `${runWhileT1Blocked} 线程` },
            { k: "资源分配单位", v: "进程 (非线程)" },
          ],
          invariant: `进程拥有资源，线程独立调度 · 同进程线程切换不换页表故开销远小于进程切换`,
        },
      },
    ];
  },
});

const LAB_07_IPC_PIPE_SHM = makeLab({
  id: "os-lab-07",
  title: "管道（Pipe）与共享内存 IPC 数据路径对比",
  subject: "OS",
  family: "os-sched-sync",
  difficulty: "408 操作系统核心 · 第 2 章",
  examLinkLabel: "匿名管道半双工/内存缓冲 vs 共享内存零拷贝/须显式同步 vs 消息队列",
  knowledgeId: "os.ipc.pipe_shm",
  prerequisites: ["用户态与内核态", "虚拟地址映射"],
  learningGoal:
    "调节 IPC 通信机制、待传输数据量与内核缓冲大小，算清内核拷贝次数、阻塞批次数与同步责任归属。",
  zeroIntro: {
    terms: ["共享存储（Shared Memory）", "匿名管道（Pipe，半双工内存循环队列）", "消息传递（Message Passing）"],
    prereq: "管道像通过老师转交纸条（来回抄 2 遍，但老师管秩序）；共享内存像两张课桌拼一块共享黑板（抄 0 遍最快，但得自己约好别抢粉笔）！",
    whyUse: "408 高频考点：匿名管道虽用文件接口但数据**不落盘**、**半双工**只能单向；共享内存最快但 OS **不自动同步**！",
  },
  summaryKid:
    "管道要搬运工进出内核搬 2 趟且只能单行道，但满停空等不用操心；共享内存直接把同一块物理黑板映给两家看，搬运 0 趟快到飞起，不过必须自己配锁防撞车！",
  summaryFormal:
    "对比共享内存、匿名管道与消息队列的内核拷贝次数、同步互斥机制、双工特性及流式/格式化读取边界。",
  controls: [
    {
      id: "ipcType",
      label: "进程通信（IPC）机制",
      kind: "select",
      options: [
        { value: "pipe", label: "匿名管道 Pipe（半双工字节流）" },
        { value: "shm", label: "共享内存 Shared Memory（直接映射）" },
        { value: "mq", label: "消息队列 Message Queue（格式化）" },
      ],
      defaultValue: "pipe",
    },
    { id: "msgKB", label: "本次传输数据总量", kind: "range", min: 4, max: 64, step: 4, unit: "KB", defaultValue: 16 },
    { id: "bufKB", label: "内核管道/队列缓冲区大小", kind: "range", min: 4, max: 16, step: 4, unit: "KB", defaultValue: 8 },
  ],
  buildSteps(inputs): LessonStep[] {
    const ipcType = String(inputs.ipcType ?? "pipe");
    const msgKB = Number(inputs.msgKB ?? 16);
    const bufKB = Number(inputs.bufKB ?? 8);

    const isPipe = ipcType === "pipe";
    const isShm = ipcType === "shm";
    const copiesPerByte = isShm ? 0 : 2;
    const totalCopyKB = msgKB * copiesPerByte;
    const rounds = isShm ? 1 : Math.ceil(msgKB / bufKB);
    const osAutoSync = !isShm;
    const duplex = isPipe ? "半双工（单向，双向需2根）" : "逻辑双向（读写共享/按类型）";

    return [
      {
        id: "os07-s0",
        index: 0,
        operatorCall: `os.ipc.path(type="${ipcType}", sizeKB=${msgKB})`,
        focusLabel: `追踪数据通路：内核数据拷贝 = ${copiesPerByte} 次（总搬运 ${totalCopyKB} KB）`,
        focusIds: ["ipc-path"],
        kidAction: isShm
          ? `系统把同一块物理内存页同时挂进甲和乙两家的虚拟门牌下：甲写完乙直接看见，内核一字节都不用搬！`
          : isPipe
            ? `甲先把 ${msgKB}KB 倒进内核固定大小（${bufKB}KB）的管道水桶（第 1 拷贝），乙再从水桶舀回自己家（第 2 拷贝），舀走的水立刻清空！`
            : `甲把数据打成带类型标签的快递盒放进内核链表（第 1 拷贝），乙按标签挑走拆箱（第 2 拷贝）！`,
        kidWhy: isShm
          ? `零拷贝省去了反复陷入内核搬运内存的时间，所以共享内存是同机速度最快的 IPC！`
          : `通过内核缓冲区中转，操作系统顺手帮你做好了满阻空等的同步保护！`,
        formalAction: isShm
          ? `共享内存：通过页表将同一组物理页框映射至通信双方虚地址空间，数据读写全程用户态直接访存，内核拷贝 0 次（总拷贝 0 KB）。`
          : isPipe
            ? `匿名管道：内核分配固定大小（${bufKB}KB）内存循环缓冲区，write() 将用户数据拷入内核，read() 从内核拷出至用户态，共 2 次拷贝（累计 ${totalCopyKB} KB）。`
            : `消息队列：数据经 send()/recv() 两次跨越用户态-内核态边界（累计 ${totalCopyKB} KB），支持按消息类型随机提取格式化消息。`,
        formalWhy: `408 经典考点：进程地址空间默认相互隔离，无法直接访问对方变量，因此所有 IPC 都需内核协助建立共享区或中转通道！`,
        analogyBoundary: {
          whereItBreaks: "匿名管道虽叫“管道文件”并用 read/write 操作，但它驻留在内存缓冲区而非写进磁盘；且数据一旦被读走就会从管道彻底移除！",
          examTruth: "管道是半双工通信（同时只支持单向），要实现全双工必须建立 2 根管道；共享内存虽最快但需用户用信号量显式同步！",
        },
        sceneState: {
          headline: `步骤 1 · ${isShm ? "共享内存" : isPipe ? "匿名管道" : "消息队列"}内核数据通路`,
          formula: `拷贝次数=${copiesPerByte}次 | 搬运总量=${totalCopyKB}KB | 同步责任=${osAutoSync ? "OS内核自动同步" : "用户显式同步(信号量)"}`,
          flow: isShm
            ? [
                { id: "p-a", label: "进程 A 写", sub: "用户态直写", tone: "active" },
                { id: "p-m", label: "共享物理页框", sub: "0 次内核拷贝!", tone: "ok" },
                { id: "p-b", label: "进程 B 读", sub: "用户态直读", tone: "active" },
                { id: "p-s", label: "显式互斥锁", sub: "用户自配 PV!", tone: "alert" },
              ]
            : [
                { id: "p-a", label: "进程 A write", sub: `发送 ${msgKB}KB`, tone: "active" },
                { id: "p-c1", label: "拷贝① 用户→内核", sub: `切内核态`, tone: "accent" },
                { id: "p-k", label: isPipe ? `内核管道(${bufKB}KB)` : `内核消息链`, sub: "OS 管满阻空等", tone: "ok" },
                { id: "p-b", label: "拷贝② 内核→进程B", sub: "读走即释放", tone: "active" },
              ],
          metrics: [
            { k: "每字节拷贝数", v: `${copiesPerByte} 次` },
            { k: "总内存拷贝量", v: `${totalCopyKB} KB` },
            { k: "OS 自动同步?", v: osAutoSync ? "是 (内核内置)" : "否 (须自加锁)" },
            { k: "通信方向", v: isPipe ? "半双工(单向)" : "可双向" },
          ],
          invariant: `共享内存拷贝为 0 但不自带同步 · 管道/消息队列拷贝 2 次但自带互斥同步`,
        },
      },
      {
        id: "os07-s1",
        index: 1,
        operatorCall: `os.ipc.transfer(type="${ipcType}", msgKB=${msgKB}, bufKB=${bufKB})`,
        focusLabel: `大块数据 ${msgKB}KB 传输演练：需分 ${rounds} 轮交接，管道读写阻塞规则核验`,
        focusIds: ["ipc-batch"],
        kidAction: isPipe
          ? msgKB > bufKB
            ? `货物 ${msgKB}KB 比水桶 ${bufKB}KB 大，必须分 ${rounds} 轮接力！桶写满时甲必须停手睡觉，等乙把水舀空再继续倒！`
            : `货物 ${msgKB}KB 一次就能装进 ${bufKB}KB 水桶（1 轮搞定），乙读完后桶变空，再读就会阻塞等新水！`
          : isShm
            ? `只要共享页框容量足够，甲一次性写完后发 1 个 V(full) 通知乙读取，无需分桶折腾！`
            : `消息按 ${rounds} 条结构化包裹依次挂入内核链表，乙可按类型选择性拆收！`,
        kidWhy: `分清「写满阻塞、读空阻塞」与「共享内存无锁会读到写了一半的脏数据」，就能写对 IPC 综合题！`,
        formalAction: `传输 ${msgKB}KB（内核缓冲 ${bufKB}KB）：${isShm ? "直接映射零拷贝，1 轮同步交付，但必须由进程自行用 PV 保护防止读写竞态" : `分 ${rounds} 批次穿越内核缓冲，累计发生 ${totalCopyKB}KB 内存复制（用户↔内核各 ${msgKB}KB）`}。`,
        formalWhy: `408 管道三大特性：① 互斥（同时仅一端写或读）；② 同步（写满阻塞写者、读空阻塞读者）；③ 确定对方存在（无读端时写会收到 SIGPIPE 异常）。`,
        analogyBoundary: null,
        sceneState: {
          headline: `步骤 2 · ${msgKB}KB 传输批次与同步机制分析`,
          formula: `批次=${rounds} 轮 | 内核缓冲=${bufKB}KB | 累计拷贝=${totalCopyKB}KB`,
          cells: [
            { label: "数据总量", value: `${msgKB} KB`, sub: "待传递载荷", tone: "active" },
            { label: "单轮缓冲容量", value: isShm ? "按需映射" : `${bufKB} KB`, sub: isPipe ? "内存循环队列" : isShm ? "物理页共享" : "消息链", tone: "normal" },
            { label: "接力轮次", value: `${rounds} 轮`, sub: isPipe && rounds > 1 ? "触发满阻/唤醒" : "直达交付", tone: rounds > 1 ? "accent" : "ok" },
            { label: "同步互斥", value: osAutoSync ? "内核保障" : "用户自管", sub: osAutoSync ? "空读/满写阻塞" : "缺锁即竞态!", tone: osAutoSync ? "ok" : "alert" },
          ],
          metrics: [
            { k: "总拷贝量", v: `${totalCopyKB} KB` },
            { k: "是否落磁盘", v: "否 (均在内存)" },
            { k: "双工特性", v: duplex.slice(0, 10) },
            { k: "典型速度排名", v: "共享内存最快" },
          ],
          invariant: `管道读走即清除 · 共享内存读走不清除且可反复多进程共享读取`,
        },
      },
      {
        id: "os07-s2",
        index: 2,
        operatorCall: `exam.verifyIPC(type="${ipcType}", totalCopyKB=${totalCopyKB})`,
        focusLabel: `随堂自测：检验「${isShm ? "共享内存" : isPipe ? "匿名管道" : "消息队列"}」的总拷贝量与同步属性`,
        focusIds: ["ipc-quiz"],
        kidAction: `口算一把：共享内存抄 0 遍自己加锁，管道消息队列抄 2 遍系统管锁！`,
        kidWhy: `记准这两条，IPC 性能对比与同步陷阱题全都能秒选！`,
        formalAction: `传输 ${msgKB}KB 数据时，${isShm ? "共享内存内核拷贝 0KB 且不自带同步" : `${isPipe ? "匿名管道" : "消息队列"}发生 2 次拷贝共 ${totalCopyKB}KB 且由内核提供同步`}。`,
        formalWhy: `注意：匿名管道仅限具有亲缘关系（父子/兄弟）的进程使用；无亲缘进程需用命名管道（FIFO）或共享内存/消息队列。`,
        analogyBoundary: null,
        prompt: {
          question: `进程 A 向进程 B 通过「${isShm ? "共享内存" : isPipe ? "匿名管道 Pipe" : "消息队列"}」传送 ${msgKB}KB 数据，用户态与内核态之间累计拷贝数据多少 KB？同步由谁负责？`,
          ungraded: true,
          choices: uniqueChoices(
            "os07-p",
            `拷贝 ${totalCopyKB} KB，由${osAutoSync ? "操作系统内核自动" : "用户进程显式(如信号量)"}同步`,
            `完全准确！${isShm ? "共享内存零内核拷贝最快，但必须用户显式同步！" : `经过内核缓冲区一进一出拷贝 2 遍（2×${msgKB}=${totalCopyKB}KB），内核自带互斥与满空同步！`}`,
            [
              {
                label: `拷贝 0 KB，由操作系统内核自动同步`,
                feedback: `鱼与熊掌不可兼得：共享内存确实 0 拷贝，但操作系统不会自动提供读写同步！`,
              },
              {
                label: `拷贝 ${msgKB} KB，由用户进程显式(如信号量)同步`,
                feedback: `只要经过内核缓冲中转，就是“用户→内核→用户”共 2 次拷贝（${msgKB * 2}KB），而非 1 次！`,
              },
              {
                label: `拷贝 ${msgKB * 2} KB，由操作系统内核自动同步`,
                feedback: `再看清当前选中的是「${isShm ? "共享内存" : "管道/消息队列"}」，共享内存直接映射物理页无需拷贝 2 遍哦！`,
              },
            ],
          ),
        },
        sceneState: {
          headline: `步骤 3 · 三大 IPC 核心考点横向速览`,
          formula: `Pipe(半双工/2拷贝/有同步) | Shm(最快/0拷贝/无自动同步) | MQ(格式化/2拷贝)`,
          cells: [
            { label: "匿名管道", value: "2 拷贝", sub: "半双工·亲缘进程", tone: isPipe ? "active" : "normal" },
            { label: "共享内存", value: "0 拷贝", sub: "最快·自配信号量", tone: isShm ? "ok" : "normal" },
            { label: "消息队列", value: "2 拷贝", sub: "按类型格式化读取", tone: ipcType === "mq" ? "accent" : "normal" },
            { label: "全双工管道", value: "需 2 根", sub: "一读一写各一根", tone: "muted" },
          ],
          metrics: [
            { k: "本次载荷", v: `${msgKB} KB` },
            { k: "累计拷贝", v: `${totalCopyKB} KB` },
            { k: "同步归属", v: osAutoSync ? "内核自动" : "用户显式" },
            { k: "管道落盘?", v: "不落盘(纯内存)" },
          ],
          invariant: `IPC 隔离突破口必经内核建立通道 · 性能与内置同步呈经典权衡`,
        },
      },
    ];
  },
});

/* ============================================================================
 * 第二章 · 处理器调度（5 Labs: os-lab-08 .. os-lab-12）
 * ========================================================================== */

const LAB_08_FCFS_SJF = makeLab({
  id: "os-lab-08",
  title: "FCFS 护航效应与非抢占 SJF 调度对比",
  subject: "OS",
  family: "os-sched-sync",
  difficulty: "408 操作系统核心 · 第 2 章",
  examLinkLabel: "护航效应量化 · 平均周转/带权周转时间 · 非抢占 SJF 到达边界",
  knowledgeId: "os.sched.fcfs_sjf",
  prerequisites: ["周转时间与等待时间", "非抢占调度"],
  learningGoal:
    "调节长作业 P1 耗时、短作业基准耗时与到达方式，双轨甘特图直击 FCFS 护航效应以及非抢占 SJF 在错峰到达时的边界行为。",
  zeroIntro: {
    terms: ["护航效应（Convoy Effect）", "周转时间 = 完成 - 到达", "带权周转时间 = 周转 / 服务"],
    prereq: "超市收银台前排着一位推满三车货的大叔（长作业），后面三位只买一瓶水的人干等半小时——这就是护航效应！",
    whyUse: "FCFS 与 SJF 的周转时间、带权周转时间计算几乎是 408 调度送分题，唯一陷阱在于错峰到达时非抢占 SJF 无法赶走已在跑的长作业！",
  },
  summaryKid:
    "FCFS 死板按先来后到，大工程一堵门，小任务全陪跑；SJF 让小任务先冲出去，大家平均等待时间瞬间砍半，但别忘了“非抢占”不能把已经上台的大块头拉下来！",
  summaryFormal:
    "双轨仿真 FCFS 与非抢占 SJF 的甘特时间轴，对比同刻到达与错峰到达时的平均周转时间、平均带权周转时间及长作业饥饿风险。",
  controls: [
    { id: "p1Burst", label: "长作业 P1 服务时间 (t=0到)", kind: "range", min: 8, max: 20, step: 2, unit: "ms", defaultValue: 14 },
    { id: "shortBurst", label: "最短作业 P4 服务时间", kind: "range", min: 1, max: 4, step: 1, unit: "ms", defaultValue: 2 },
    {
      id: "arrMode",
      label: "作业到达模式",
      kind: "select",
      options: [
        { value: "same0", label: "四作业同时 t=0 到达" },
        { value: "stagger", label: "错峰到达（P1@0, P2@1, P3@2, P4@3）" },
      ],
      defaultValue: "same0",
    },
  ],
  buildSteps(inputs): LessonStep[] {
    const p1Burst = Number(inputs.p1Burst ?? 14);
    const s = Number(inputs.shortBurst ?? 2);
    const arrMode = String(inputs.arrMode ?? "same0");
    const same0 = arrMode === "same0";

    const baseJobs = [
      { id: "P1", arr: 0, burst: p1Burst },
      { id: "P2", arr: same0 ? 0 : 1, burst: s + 2 },
      { id: "P3", arr: same0 ? 0 : 2, burst: s + 1 },
      { id: "P4", arr: same0 ? 0 : 3, burst: s },
    ];

    const runFCFS = () => {
      let t = 0;
      const segs: Array<{ label: string; start: number; end: number; lane: number; tone: "active" | "accent" | "ok" | "alert" }> = [];
      const res: Array<{ id: string; arr: number; burst: number; done: number; turn: number; wTurn: number }> = [];
      for (const j of baseJobs) {
        if (t < j.arr) t = j.arr;
        const start = t;
        t += j.burst;
        segs.push({
          label: `${j.id}(${j.burst})`,
          start,
          end: t,
          lane: 0,
          tone: j.id === "P1" ? "alert" : "active",
        });
        const turn = t - j.arr;
        res.push({ ...j, done: t, turn, wTurn: turn / j.burst });
      }
      return { total: t, segs, res, sumT: res.reduce((a, b) => a + b.turn, 0), sumWT: res.reduce((a, b) => a + b.wTurn, 0) };
    };

    const runSJF = () => {
      let t = 0;
      const rem = baseJobs.map((j) => ({ ...j, finished: false }));
      const segs: Array<{ label: string; start: number; end: number; lane: number; tone: "active" | "accent" | "ok" | "alert" }> = [];
      const res: Array<{ id: string; arr: number; burst: number; done: number; turn: number; wTurn: number }> = [];
      while (res.length < rem.length) {
        const ready = rem.filter((j) => !j.finished && j.arr <= t).sort((a, b) => a.burst - b.burst || a.arr - b.arr);
        if (!ready.length) {
          t++;
          continue;
        }
        const cur = ready[0];
        const start = t;
        t += cur.burst;
        cur.finished = true;
        segs.push({
          label: `${cur.id}(${cur.burst})`,
          start,
          end: t,
          lane: 1,
          tone: cur.id === "P1" ? "accent" : "ok",
        });
        const turn = t - cur.arr;
        res.push({ id: cur.id, arr: cur.arr, burst: cur.burst, done: t, turn, wTurn: turn / cur.burst });
      }
      return { total: t, segs, res, sumT: res.reduce((a, b) => a + b.turn, 0), sumWT: res.reduce((a, b) => a + b.wTurn, 0) };
    };

    const fcfs = runFCFS();
    const sjf = runSJF();
    const fcfsAvgT = (fcfs.sumT / 4).toFixed(2);
    const sjfAvgT = (sjf.sumT / 4).toFixed(2);
    const fcfsAvgWT = (fcfs.sumWT / 4).toFixed(2);
    const sjfAvgWT = (sjf.sumWT / 4).toFixed(2);
    const savedSumT = fcfs.sumT - sjf.sumT;

    return [
      {
        id: "os08-s0",
        index: 0,
        operatorCall: `os.sched.setup(jobs=[P1(${p1Burst}), P2(${s + 2}), P3(${s + 1}), P4(${s})], arr="${arrMode}")`,
        focusLabel: `观察护航效应根源：长作业 P1(${p1Burst}ms) 堵在队首拖慢全体短作业`,
        focusIds: ["convoy-q"],
        kidAction: `大块头 P1 要做 ${p1Burst}ms，后面跟着三个只需 ${s + 2}ms、${s + 1}ms、${s}ms 的小任务！${same0 ? "四人同时到达，SJF 可以直接让小任务先跑！" : "P1 在 t=0 独自先到占了 CPU，非抢占 SJF 必须等 P1 跑完才能重排后面三个！"}`,
        kidWhy: `只要大块头先占住唯一窗口，后面每个小任务都要多白等整整 ${p1Burst}ms！`,
        formalAction: `作业集合：P1(${baseJobs[0].arr},${p1Burst})、P2(${baseJobs[1].arr},${s + 2})、P3(${baseJobs[2].arr},${s + 1})、P4(${baseJobs[3].arr},${s})。FCFS 严格按到达序执行；非抢占 SJF 仅在 CPU 空闲时从已到达队列选服务时间最短者。`,
        formalWhy: `在所有进程同时到达的前提下，SJF 具有理论最小平均等待时间与最小平均周转时间，但不利于长作业且可能引发饥饿！`,
        analogyBoundary: {
          whereItBreaks: "如果长作业 P1 在 t=0 独自先到达，非抢占 SJF 绝不会在 t=1 时中断 P1，而是等 P1 在 t=" + p1Burst + " 跑完后再从 P2~P4 挑最短者！",
          examTruth: "审题必看清「非抢占 SJF」还是「抢占式 SRTF（最短剩余时间优先）」；且 SJF 可能导致长作业饥饿！",
        },
        sceneState: {
          headline: `步骤 1 · 四个待调度作业画像（${same0 ? "t=0 同刻到达" : "错峰到达"}）`,
          formula: `总服务时长 = ${fcfs.total}ms | P1 占比 = ${Math.round((p1Burst / fcfs.total) * 100)}%`,
          cells: baseJobs.map((j) => ({
            label: `${j.id} (到 t=${j.arr})`,
            value: `${j.burst} ms`,
            sub: j.id === "P1" ? "长作业(护航源)" : "短作业",
            tone: j.id === "P1" ? "alert" : "ok",
          })),
          metrics: [
            { k: "到达模式", v: same0 ? "同刻 t=0" : "错峰 0,1,2,3" },
            { k: "SJF 首跑作业", v: same0 ? "P4 (最短)" : "P1 (独自先到)" },
            { k: "护航阻塞时长", v: `${p1Burst} ms` },
            { k: "非抢占性质", v: "跑完才换人" },
          ],
          invariant: `同一批作业不管用 FCFS 还是 SJF，总完工时间恒等于服务时间总和 ${fcfs.total}ms`,
        },
      },
      {
        id: "os08-s1",
        index: 1,
        operatorCall: `os.sched.compareFCFSvsSJF(p1=${p1Burst}, short=${s}, arr="${arrMode}")`,
        focusLabel: `双轨甘特图对比：FCFS 均周转 ${fcfsAvgT}ms vs SJF 均周转 ${sjfAvgT}ms`,
        focusIds: ["gantt-cmp"],
        kidAction: `上轨是 FCFS，下轨是非抢占 SJF！${same0 ? `把 P1 挪到最后，四个作业总周转直接省下 ${savedSumT}ms！` : `就算 P1 先跑了 ${p1Burst}ms，t=${p1Burst} 时 SJF 倒序先跑 P4→P3→P2，还是比 FCFS 省了 ${savedSumT}ms！`}`,
        kidWhy: `短任务越早完工，后面跟着等它的人越少，周转总和自然越低！`,
        formalAction: `FCFS 顺序 P1→P2→P3→P4：周转和=${fcfs.sumT}ms（均值 ${fcfsAvgT}ms，均带权 ${fcfsAvgWT}）；非抢占 SJF 顺序 ${sjf.res.map((r) => r.id).join("→")}：周转和=${sjf.sumT}ms（均值 ${sjfAvgT}ms，均带权 ${sjfAvgWT}）。`,
        formalWhy: `带权周转时间 W = 周转 / 服务 ≥ 1，短作业被长作业堵住时分母极小，导致带权周转时间暴涨！`,
        analogyBoundary: null,
        sceneState: {
          headline: `步骤 2 · 双轨甘特图（上轨 FCFS · 下轨 非抢占 SJF）`,
          formula: `FCFS 均周转=${fcfsAvgT}ms (带权 ${fcfsAvgWT}) vs SJF 均周转=${sjfAvgT}ms (带权 ${sjfAvgWT})`,
          bars: [...fcfs.segs, ...sjf.segs],
          maxTime: fcfs.total,
          metrics: [
            { k: "FCFS 周转和", v: `${fcfs.sumT} ms` },
            { k: "SJF 周转和", v: `${sjf.sumT} ms` },
            { k: "SJF 节省周转", v: `${savedSumT} ms` },
            { k: "带权周转降幅", v: `${fcfsAvgWT} → ${sjfAvgWT}` },
          ],
          invariant: `两轨完工总时刻均为 ${fcfs.total}ms · SJF 平均周转与带权周转严格优于 FCFS`,
        },
      },
      {
        id: "os08-s2",
        index: 2,
        operatorCall: `exam.verifyFcfsSjf(sjfOrder="${sjf.res.map((r) => r.id).join("->")}", sjfSumT=${sjf.sumT})`,
        focusLabel: `随堂自测：确认当前到达模式下非抢占 SJF 的执行顺序与周转和`,
        focusIds: ["sjf-quiz"],
        kidAction: `盯着 t=0 那一刻有谁在排队，谁在场就挑谁里最短的；非抢占模式下已经开跑的绝不中途换人！`,
        kidWhy: `这一步验证对不对，全看有没有识破「${same0 ? "同时到达挑最短" : "t=0 仅 P1 到故必须先跑 P1"}」！`,
        formalAction: `当前「${same0 ? "同刻到达" : "错峰到达"}」下，非抢占 SJF 执行次序为 ${sjf.res.map((r) => r.id).join("→")}，四作业周转时间之和为 ${sjf.sumT} ms（均值 ${sjfAvgT} ms）。`,
        formalWhy: `408 高频陷阱：FCFS 对长作业有利、无饥饿；SJF 对短作业有利、可能饥饿，且需预先估计运行时间（现实中很难精确获知）。`,
        analogyBoundary: null,
        prompt: {
          question: `在「${same0 ? "四作业 t=0 同刻到达" : "错峰到达 P1@0,P2@1,P3@2,P4@3"}」下，采用非抢占 SJF 调度的执行顺序与周转时间总和分别是？`,
          ungraded: true,
          choices: uniqueChoices(
            "os08-p",
            `${sjf.res.map((r) => r.id).join("→")}，周转和 ${sjf.sumT} ms`,
            `算无遗漏！${same0 ? "t=0 四者齐到直接按短→长排！" : `t=0 只有 P1 到达故先跑完 P1(0..${p1Burst})，再对就绪的 P4→P3→P2 按短优先排序！`}`,
            [
              {
                label: `P1→P2→P3→P4，周转和 ${fcfs.sumT} ms`,
                feedback: `那是 FCFS 按到达顺序执行的结果哦，非抢占 SJF 在就绪队列有多作业时会挑服务时间最短的！`,
              },
              {
                label: `${same0 ? "P1→P4→P3→P2" : "P4→P3→P2→P1"}，周转和 ${sjf.sumT + 6} ms`,
                feedback: `检查 t=0 时哪些作业已经到达了——未到达的作业不能提前上机，已上机的非抢占作业也不会被抢走！`,
              },
            ],
          ),
        },
        sceneState: {
          headline: `步骤 3 · FCFS vs 非抢占 SJF 逐作业周转明细`,
          formula: `SJF 顺序：${sjf.res.map((r) => `${r.id}(T=${r.turn})`).join(" · ")}`,
          cells: sjf.res.map((r) => ({
            label: `${r.id} (到${r.arr}/需${r.burst})`,
            value: `T=${r.turn}ms`,
            sub: `完@${r.done} 带权${r.wTurn.toFixed(1)}`,
            tone: r.id === "P1" ? "accent" : "ok",
          })),
          metrics: [
            { k: "FCFS 饥饿?", v: "不会饥饿" },
            { k: "SJF 饥饿?", v: "长作业可能饥饿" },
            { k: "SJF 均周转", v: `${sjfAvgT} ms` },
            { k: "FCFS 均周转", v: `${fcfsAvgT} ms` },
          ],
          invariant: `带权周转时间 ≥ 1 恒成立 · 护航效应使短作业带权周转急剧恶化`,
        },
      },
    ];
  },
});

const LAB_09_HRRN = makeLab({
  id: "os-lab-09",
  title: "高响应比优先（HRRN）实时排序演进",
  subject: "OS",
  family: "os-sched-sync",
  difficulty: "408 操作系统核心 · 第 2 章",
  examLinkLabel: "响应比 Rp=(等待+服务)/服务 · 兼顾短作业与长作业防饥饿",
  knowledgeId: "os.sched.hrrn",
  prerequisites: ["FCFS 与 SJF 调度", "非抢占决策点"],
  learningGoal:
    "调节 J1、J2、J3 的服务时间，逐次计算每个调度决策点上各就绪作业的响应比，看懂 HRRN 如何优雅化解饥饿。",
  zeroIntro: {
    terms: ["响应比 Rp = (等待时间 + 要求服务时间) / 要求服务时间", "非抢占式调度", "老化防饥饿"],
    prereq: "等得越久加分越多（防长作业饿死），自己越短起点越高（帮短作业快跑），综合得分最高者上场！",
    whyUse: "408 调度计算题最爱考“t 时刻当前作业完成后，下一个被 HRRN 选中的是谁”，必须精确手算分数响应比！",
  },
  summaryKid:
    "每次空出机器，老师按“1 + 等的时间 ÷ 要干的时间”给排队的同学打分：小任务分母小天然分高，大任务等久了分子变大也能逆袭，谁都不会饿肚子！",
  summaryFormal:
    "按事件驱动推演非抢占 HRRN 完整调度序列，在每个完工决策点动态计算就绪作业等待时间与响应比 Rp。",
  controls: [
    { id: "j1Burst", label: "J1 服务时间 (t=0到)", kind: "range", min: 4, max: 10, step: 2, unit: "ms", defaultValue: 6 },
    { id: "j2Burst", label: "J2 服务时间 (t=2到)", kind: "range", min: 2, max: 8, step: 1, unit: "ms", defaultValue: 4 },
    { id: "j3Burst", label: "J3 服务时间 (t=3到)", kind: "range", min: 4, max: 12, step: 2, unit: "ms", defaultValue: 8 },
  ],
  buildSteps(inputs): LessonStep[] {
    const b1 = Number(inputs.j1Burst ?? 6);
    const b2 = Number(inputs.j2Burst ?? 4);
    const b3 = Number(inputs.j3Burst ?? 8);
    // J4 arrives at t=4 with burst=3
    const jobs = [
      { id: "J1", arr: 0, burst: b1, done: 0 },
      { id: "J2", arr: 2, burst: b2, done: 0 },
      { id: "J3", arr: 3, burst: b3, done: 0 },
      { id: "J4", arr: 4, burst: 3, done: 0 },
    ];

    // Step 1 decision at t = b1 (right after J1 finishes)
    const firstDecisionT = b1;
    const firstCandidates = jobs
      .slice(1)
      .filter((j) => j.arr <= firstDecisionT)
      .map((j) => {
        const wait = firstDecisionT - j.arr;
        const rp = (wait + j.burst) / j.burst;
        return { ...j, wait, rp };
      })
      .sort((a, b) => b.rp - a.rp || a.arr - b.arr);

    // Full non-preemptive HRRN simulation
    const sim = jobs.map((j) => ({ ...j, finished: false }));
    let t = 0;
    const timeline: Array<{ label: string; start: number; end: number; lane: number; tone: "active" | "accent" | "ok" }> = [];
    const order: Array<{ id: string; start: number; end: number; rp: number; turn: number }> = [];
    while (order.length < sim.length) {
      const ready = sim.filter((j) => !j.finished && j.arr <= t);
      if (!ready.length) {
        t++;
        continue;
      }
      ready.sort((a, b) => {
        const ra = (t - a.arr + a.burst) / a.burst;
        const rb = (t - b.arr + b.burst) / b.burst;
        return rb - ra || a.arr - b.arr;
      });
      const pick = ready[0];
      const rp = (t - pick.arr + pick.burst) / pick.burst;
      const start = t;
      t += pick.burst;
      pick.finished = true;
      pick.done = t;
      order.push({ id: pick.id, start, end: t, rp, turn: t - pick.arr });
      timeline.push({
        label: `${pick.id} (${rp.toFixed(2)})`,
        start,
        end: t,
        lane: 0,
        tone: pick.id === "J1" ? "active" : pick.id === firstCandidates[0].id ? "ok" : "accent",
      });
    }

    const winner1 = firstCandidates[0];
    const runnerUp = firstCandidates[1] ?? firstCandidates[0];
    const avgTurn = (order.reduce((s, o) => s + o.turn, 0) / 4).toFixed(2);

    return [
      {
        id: "os09-s0",
        index: 0,
        operatorCall: `os.sched.hrrnPick(t=${firstDecisionT}, candidates=[${firstCandidates.map((c) => c.id).join(",")}])`,
        focusLabel: `t=${firstDecisionT}ms J1 完工触发首次 HRRN 决策：${winner1.id} 以 Rp=${winner1.rp.toFixed(2)} 胜出`,
        focusIds: ["hrrn-calc"],
        kidAction: `J1 从 0 跑到 ${firstDecisionT}ms 刚完工，此时就绪队列里各算一次响应比：${winner1.id} 等了 ${winner1.wait}ms、只需 ${winner1.burst}ms，拿到全场最高分 ${winner1.rp.toFixed(2)}！`,
        kidWhy: `虽然有的作业到得早，但分母服务时间短的更容易拉开比分；如果等得足够久，长作业也能靠大分子翻盘！`,
        formalAction: `t=${firstDecisionT} 决策点：${firstCandidates.map((c) => `${c.id} 等待=${c.wait}，Rp=(${c.wait}+${c.burst})/${c.burst}=${c.rp.toFixed(2)}`).join("；")}。故非抢占 HRRN 选中 ${winner1.id}。`,
        formalWhy: `Rp = 1 + 等待时间/要求服务时间：等待时间相同时退化为 SJF；服务时间相同时退化为 FCFS；等待越久 Rp 越高，彻底杜绝饥饿！`,
        analogyBoundary: {
          whereItBreaks: "HRRN 不会在运行中途动态重算并踢走当前作业——它是经典的非抢占调度算法！",
          examTruth: "仅在当前运行作业完成（或阻塞放弃 CPU）的离散决策点，才对就绪队列重算一次响应比 Rp！",
        },
        sceneState: {
          headline: `步骤 1 · t=${firstDecisionT}ms 决策点各就绪作业响应比实时计算`,
          formula: `Rp = (等待 + 服务) / 服务 → 最高分胜出：${winner1.id} (${winner1.rp.toFixed(2)})`,
          cells: firstCandidates.map((c, idx) => ({
            label: `${c.id} (到${c.arr}/需${c.burst})`,
            value: `Rp=${c.rp.toFixed(2)}`,
            sub: `等${c.wait}ms${idx === 0 ? " ★胜出" : ""}`,
            tone: idx === 0 ? "ok" : "normal",
          })),
          metrics: [
            { k: "决策时刻 t", v: `${firstDecisionT} ms` },
            { k: "本轮胜出", v: `${winner1.id} (Rp=${winner1.rp.toFixed(2)})` },
            { k: "是否抢占?", v: "否 (非抢占)" },
            { k: "会饥饿吗?", v: "不会 (老化机制)" },
          ],
          invariant: `所有就绪作业 Rp ≥ 1 · 等待时间随 t 单调递增保证长作业必能获选`,
        },
      },
      {
        id: "os09-s1",
        index: 1,
        operatorCall: `os.sched.hrrnRunAll([J1(${b1}), J2(${b2}), J3(${b3}), J4(3)])`,
        focusLabel: `完整 HRRN 甘特时间轴：${order.map((o) => o.id).join(" → ")}（平均周转 ${avgTurn}ms）`,
        focusIds: ["hrrn-gantt"],
        kidAction: `每完成一个作业就重新打一次分，四位同学按 ${order.map((o) => o.id).join(" → ")} 顺利跑完，总用时 ${t}ms！`,
        kidWhy: `注意看越往后轮到的作业，等待时间越来越长，上场时的响应比分数也水涨船高！`,
        formalAction: `完整调度序列：${order.map((o) => `${o.id}[${o.start}..${o.end}, Rp=${o.rp.toFixed(2)}, 周转=${o.turn}]`).join("；")}，平均周转时间 = ${avgTurn} ms。`,
        formalWhy: `每次决策均需遍历就绪队列计算浮点/分数比值，调度计算开销略高于 FCFS/SJF，但综合指标极佳。`,
        analogyBoundary: null,
        sceneState: {
          headline: `步骤 2 · 完整 HRRN 调度甘特图（括号内为选中时 Rp）`,
          formula: `调度序：${order.map((o) => o.id).join(" → ")} | 总完工=${t}ms | 均周转=${avgTurn}ms`,
          bars: timeline,
          maxTime: t,
          metrics: order.map((o) => ({
            k: `${o.id} 完/周转`,
            v: `${o.end} / ${o.turn}ms`,
          })),
          invariant: `每个决策点选中者 Rp 均 ≥ 同刻其余就绪作业 Rp`,
        },
      },
      {
        id: "os09-s2",
        index: 2,
        operatorCall: `exam.verifyHrrn(t=${firstDecisionT}, winner="${winner1.id}", rp="${winner1.rp.toFixed(2)}")`,
        focusLabel: `随堂自测：手算 t=${firstDecisionT}ms 时 HRRN 选中的作业与响应比`,
        focusIds: ["hrrn-quiz"],
        kidAction: `记住公式 1 + 等÷干：t=${firstDecisionT} 减去各自到达时间就是等待时间，再除以服务时间加上 1！`,
        kidWhy: `最容易错的是把“当前时刻 ${firstDecisionT}”直接当成等待时间，千万记得减去到达时刻！`,
        formalAction: `在 t=${firstDecisionT}ms 决策点，${winner1.id} 的等待时间为 ${winner1.wait}ms，服务时间为 ${winner1.burst}ms，响应比 Rp = (${winner1.wait}+${winner1.burst})/${winner1.burst} = ${winner1.rp.toFixed(2)}，位列第一。`,
        formalWhy: `408 大题书写规范：列明每个候选作业的等待时间与 Rp 分数表达式，再给出比较结论。`,
        analogyBoundary: null,
        prompt: {
          question: `当 J1 在 t=${firstDecisionT}ms 完成后，HRRN 下一个选中哪个作业？它的响应比 Rp 是多少？`,
          ungraded: true,
          choices: uniqueChoices(
            "os09-p",
            `${winner1.id}（Rp = ${winner1.rp.toFixed(2)}）`,
            `算得丝毫不差！${winner1.id} 等待 ${firstDecisionT}-${winner1.arr}=${winner1.wait}ms，Rp=(${winner1.wait}+${winner1.burst})/${winner1.burst}=${winner1.rp.toFixed(2)}！`,
            [
              {
                label: `${runnerUp.id}（Rp = ${runnerUp.rp.toFixed(2)}）`,
                feedback: `再比比大小：${runnerUp.id} 的 Rp=${runnerUp.rp.toFixed(2)} 低于 ${winner1.id} 的 ${winner1.rp.toFixed(2)} 哦！`,
              },
              {
                label: `${winner1.id}（Rp = ${(firstDecisionT / winner1.burst + 1).toFixed(2)}）`,
                feedback: `忘记减到达时刻啦！等待时间 = ${firstDecisionT} - ${winner1.arr} = ${winner1.wait}ms，不是 ${firstDecisionT}ms！`,
              },
            ],
          ),
        },
        sceneState: {
          headline: `步骤 3 · HRRN 兼顾公平与效率的双重性质`,
          formula: `等待同 → 退化为 SJF | 服务同 → 退化为 FCFS | 永不饥饿`,
          cells: [
            { label: "抢占特性", value: "非抢占", sub: "完工时重算", tone: "active" },
            { label: "饥饿问题", value: "彻底消除", sub: "等待↑则Rp↑", tone: "ok" },
            { label: "首轮胜者", value: winner1.id, sub: `Rp=${winner1.rp.toFixed(2)}`, tone: "accent" },
            { label: "全批均周转", value: `${avgTurn} ms`, sub: `总耗时 ${t}ms`, tone: "normal" },
          ],
          metrics: [
            { k: "核心公式", v: "1 + Wait/Burst" },
            { k: "需预知服务时间?", v: "是 (同 SJF)" },
            { k: "适用场景", v: "作业/进程调度" },
            { k: "完整次序", v: order.map((o) => o.id).join("→") },
          ],
          invariant: `HRRN 融合 FCFS（公平）与 SJF（效率）之长，无饥饿且周转表现优异`,
        },
      },
    ];
  },
});

const LAB_10_RR_SWITCH = makeLab({
  id: "os-lab-10",
  title: "时间片轮转（RR）与上下文切换开销权衡",
  subject: "OS",
  family: "os-sched-sync",
  difficulty: "408 操作系统核心 · 第 2 章",
  examLinkLabel: "时间片 q 退化规律 · 精确上下文切换次数 · 有效 CPU 利用率",
  knowledgeId: "os.sched.rr",
  prerequisites: ["时钟中断", "FIFO 就绪队列"],
  learningGoal:
    "调节时间片大小 q、单次上下文切换开销与 P1 服务时间，直观观察 q 过小导致切换吞噬 CPU、q 过大退化为 FCFS 的临界变化。",
  zeroIntro: {
    terms: ["时间片 q（Quantum）", "上下文切换开销 CS", "CPU 有效利用率 = 纯计算 / 总耗时"],
    prereq: "大家轮流上台表演：每人只给 1 秒，光上下台鞠躬就把时间耗光了；每人给 100 秒，后面的人等到天黑！",
    whyUse: "408 爱考 RR 甘特图、响应时间上限以及计入上下文切换开销后的实际完成时刻与 CPU 利用率！",
  },
  summaryKid:
    "时间片像沙漏：沙漏太小，刚拿起画笔就换人，大量时间浪费在换座位（CS）上；沙漏太大，就退化成死板排队的 FCFS，轮不到后面同学！",
  summaryFormal:
    "逐轮模拟 FIFO 队列时间片轮转调度，精确统计进程切换次数、含切换开销的完成时刻、响应时间与有效 CPU 利用率。",
  controls: [
    { id: "quantum", label: "时间片大小 q", kind: "range", min: 1, max: 10, step: 1, unit: "ms", defaultValue: 2 },
    {
      id: "csCost",
      label: "单次上下文切换开销 CS",
      kind: "select",
      options: [
        { value: 0, label: "0 ms（理想零开销）" },
        { value: 1, label: "1 ms（真实切换损耗）" },
      ],
      defaultValue: 1,
    },
    { id: "p1Burst", label: "P1 服务时间（P2=4, P3=3, 均t=0到）", kind: "range", min: 4, max: 9, step: 1, unit: "ms", defaultValue: 6 },
  ],
  buildSteps(inputs): LessonStep[] {
    const q = Number(inputs.quantum ?? 2);
    const csCost = Number(inputs.csCost ?? 1);
    const b1 = Number(inputs.p1Burst ?? 6);
    const bursts = [b1, 4, 3];
    const names = ["P1", "P2", "P3"];
    const rem = [...bursts];
    const done = [0, 0, 0];
    const firstStart = [-1, -1, -1];
    const queue = [0, 1, 2];

    let t = 0;
    let last = -1;
    let switches = 0;
    const bars: Array<{ label: string; start: number; end: number; lane: number; tone: "active" | "accent" | "ok" | "alert" }> = [];
    const tones: Array<"active" | "accent" | "ok"> = ["active", "accent", "ok"];

    while (queue.length > 0 && t < 200) {
      const u = queue.shift()!;
      if (last !== -1 && last !== u) {
        switches++;
        if (csCost > 0) {
          bars.push({ label: "CS", start: t, end: t + csCost, lane: 0, tone: "alert" });
          t += csCost;
        }
      }
      if (firstStart[u] < 0) firstStart[u] = t;
      const run = Math.min(rem[u], q);
      bars.push({ label: names[u], start: t, end: t + run, lane: 0, tone: tones[u] });
      t += run;
      rem[u] -= run;
      last = u;
      if (rem[u] > 0) queue.push(u);
      else done[u] = t;
    }

    const pureWork = b1 + 4 + 3;
    const csTotal = switches * csCost;
    const util = ((pureWork / t) * 100).toFixed(1);
    const avgT = ((done[0] + done[1] + done[2]) / 3).toFixed(2);
    const degeneratedToFCFS = q >= Math.max(b1, 4, 3);

    return [
      {
        id: "os10-s0",
        index: 0,
        operatorCall: `os.sched.rrConfig(q=${q}, cs=${csCost}, bursts=[${b1},4,3])`,
        focusLabel: `评估时间片 q=${q}ms：${degeneratedToFCFS ? "已退化为 FCFS！" : `共触发 ${switches} 次进程切换（CS 总损 ${csTotal}ms）`}`,
        focusIds: ["rr-cfg"],
        kidAction: degeneratedToFCFS
          ? `沙漏 q=${q}ms 比最慢的进程还大，每个人一口气就能跑完，RR 彻底退化成了 FCFS！`
          : `时间片 q=${q}ms 每次敲钟换人，三进程轮流上场一共切了 ${switches} 次！${csCost > 0 ? `换人本身就花掉了 ${csTotal}ms！` : ""}`,
        kidWhy: `选时间片要找甜蜜点：保证响应时间够快，同时让“切换开销 ÷ 时间片”足够小！`,
        formalAction: `三进程 t=0 齐到（服务 ${b1},4,3ms），时间片 q=${q}ms：首次响应时刻 P1=${firstStart[0]}ms、P2=${firstStart[1]}ms、P3=${firstStart[2]}ms；总进程切换 ${switches} 次，有效 CPU 利用率 = ${pureWork}/${t} = ${util}%。`,
        formalWhy: `RR 属于抢占式分时调度，绝无饥饿；只有当换上 CPU 的进程与上一拍**不是同一个进程**时，才计为一次上下文切换！`,
        analogyBoundary: {
          whereItBreaks: "当队列中只剩最后一个未完成进程时，即使它的时间片耗尽，下一轮还是它自己继续跑，通常不产生跨进程上下文切换！",
          examTruth: "408 易错点：若 t 时刻有新进程到达且同时当前进程时间片用完，需按题干约定排序（常见默认新到达者先入就绪队尾）。",
        },
        sceneState: {
          headline: `步骤 1 · RR 时间片与上下文切换损耗评估`,
          formula: `有效计算=${pureWork}ms | 切换损耗=${switches}×${csCost}=${csTotal}ms | CPU 利用率=${util}%`,
          cells: [
            { label: "时间片 q", value: `${q} ms`, sub: degeneratedToFCFS ? "已退化为 FCFS" : "抢占轮转", tone: degeneratedToFCFS ? "accent" : "active" },
            { label: "进程切换数", value: `${switches} 次`, sub: `仅跨进程计次`, tone: switches >= 6 ? "alert" : "ok" },
            { label: "CS 总开销", value: `${csTotal} ms`, sub: `单次 ${csCost}ms`, tone: csTotal > 4 ? "alert" : "normal" },
            { label: "CPU 利用率", value: `${util}%`, sub: `${pureWork} / ${t}ms`, tone: Number(util) < 75 ? "alert" : "ok" },
          ],
          metrics: [
            { k: "P1 首次响应", v: `${firstStart[0]} ms` },
            { k: "P2 首次响应", v: `${firstStart[1]} ms` },
            { k: "P3 首次响应", v: `${firstStart[2]} ms` },
            { k: "平均周转时间", v: `${avgT} ms` },
          ],
          invariant: `总时长(${t}ms) = 总服务时长(${pureWork}ms) + 切换次数(${switches})×CS(${csCost}ms)`,
        },
      },
      {
        id: "os10-s1",
        index: 1,
        operatorCall: `os.sched.rrTimeline(q=${q}, cs=${csCost})`,
        focusLabel: `追踪 RR 完整甘特图（含红色 CS 切换开销块，总长 ${t}ms）`,
        focusIds: ["rr-gantt"],
        kidAction: `把甘特图从头滑到尾：${csCost > 0 ? "每一块红色 CS 都是换座位浪费的时间，" : ""}最终 P1@${done[0]}、P2@${done[1]}、P3@${done[2]} 全部交卷！`,
        kidWhy: `试着把 q 拉到 1 再拉到 8，红色 CS 块的数量和总耗时变化肉眼可见！`,
        formalAction: `各进程完成/周转时刻：P1=${done[0]}ms、P2=${done[1]}ms、P3=${done[2]}ms，平均周转时间 = (${done[0]}+${done[1]}+${done[2]})/3 = ${avgT}ms。`,
        formalWhy: `时间片越短，用户交互响应越快（最坏响应 ≈ (n-1)(q+CS)），但切换开销占比急剧攀升。`,
        analogyBoundary: null,
        sceneState: {
          headline: `步骤 2 · RR 调度甘特图（q=${q}ms, CS=${csCost}ms）`,
          formula: `完工时刻：P1=${done[0]}ms | P2=${done[1]}ms | P3=${done[2]}ms | 切换=${switches}次`,
          bars: bars.slice(0, 22),
          maxTime: t,
          metrics: [
            { k: "P1 完工", v: `${done[0]} ms` },
            { k: "P2 完工", v: `${done[1]} ms` },
            { k: "P3 完工", v: `${done[2]} ms` },
            { k: "总耗时", v: `${t} ms` },
          ],
          invariant: `FIFO 轮转保证每个进程每轮至多等 (n-1) 个时间片 · 绝无饥饿`,
        },
      },
      {
        id: "os10-s2",
        index: 2,
        operatorCall: `exam.verifyRR(switches=${switches}, totalTime=${t})`,
        focusLabel: `随堂自测：核算本次 RR 调度的跨进程切换次数与总完工时间`,
        focusIds: ["rr-quiz"],
        kidAction: `数一数甘特图里“从甲换成乙”一共发生了几次（自己接自己不算切！），再乘以单次切换耗时加上纯计算 ${pureWork}ms！`,
        kidWhy: `纯计算时长固定为 ${pureWork}ms，总耗时差多少完全取决于上下文切换次数！`,
        formalAction: `在 q=${q}ms、CS=${csCost}ms、bursts=[${b1},4,3] 下，共发生 ${switches} 次进程切换，总完工时间为 ${pureWork} + ${switches}×${csCost} = ${t}ms。`,
        formalWhy: `408 必考定性题：影响时间片选型的因素包括系统响应时间要求、就绪进程数和 CPU 切换处理能力。`,
        analogyBoundary: null,
        prompt: {
          question: `三进程(均t=0到，服务 ${b1},4,3ms) 在 q=${q}ms、单次切换 CS=${csCost}ms 下运行完毕，共发生几次进程切换？总完工时刻是多少？`,
          ungraded: true,
          choices: uniqueChoices(
            "os10-p",
            `切换 ${switches} 次，总完工 ${t} ms`,
            `精确无误！纯服务 ${pureWork}ms + ${switches} 次切换 × ${csCost}ms = ${t}ms！`,
            [
              {
                label: `切换 ${switches + 1} 次，总完工 ${pureWork + (switches + 1) * csCost} ms`,
                feedback: `别把最后只剩 P1 自己连续跑的时间片边界也算作进程切换哦，同一进程连跑不算跨进程切换！`,
              },
              {
                label: `切换 ${Math.max(1, switches - 1)} 次，总完工 ${pureWork + Math.max(1, switches - 1) * csCost} ms`,
                feedback: `重新按 FIFO 队首轮转走一遍：每次换上不同进程时切换计数器 +1！`,
              },
              {
                label: `切换 ${switches} 次，总完工 ${pureWork} ms`,
                feedback: `别忘了当前设置了每次切换消耗 CS=${csCost}ms，必须加进总完工时间！`,
              },
            ],
          ),
        },
        sceneState: {
          headline: `步骤 3 · 时间片 q 大小极端边界对照`,
          formula: `q → 0：切换开销占满 CPU | q → ∞：退化为 FCFS 丧失分时响应`,
          cells: [
            { label: "q 过小", value: "CS 飙升", sub: "CPU 利用率暴跌", tone: q === 1 ? "alert" : "muted" },
            { label: "q 适中", value: "响应均衡", sub: "典型 10~100ms", tone: q >= 2 && !degeneratedToFCFS ? "ok" : "normal" },
            { label: "q 过大", value: "退化 FCFS", sub: "交互响应变差", tone: degeneratedToFCFS ? "accent" : "muted" },
            { label: "当前表现", value: `${util}% 利用`, sub: `${switches} 次切换`, tone: "active" },
          ],
          metrics: [
            { k: "纯计算时长", v: `${pureWork} ms` },
            { k: "上下文切换", v: `${switches} 次` },
            { k: "总完工时刻", v: `${t} ms` },
            { k: "是否退化FCFS", v: degeneratedToFCFS ? "是" : "否" },
          ],
          invariant: `RR = 抢占式 FIFO · 无饥饿 · 兼顾分时系统公平响应`,
        },
      },
    ];
  },
});

const LAB_11_MFQ = makeLab({
  id: "os-lab-11",
  title: "多级反馈队列（MFQ）降级与高优抢占演进",
  subject: "OS",
  family: "os-sched-sync",
  difficulty: "408 操作系统重难 · 第 2 章",
  examLinkLabel: "三级队列时间片翻倍 · 耗尽降级 · 高队新到抢占低队不降级",
  knowledgeId: "os.sched.mfq",
  prerequisites: ["时间片轮转 RR", "优先级抢占"],
  learningGoal:
    "调节第一级时间片、长作业 P1 耗时与交互短作业 P2 到达时刻，在三泳道甘特图上追踪降级与高优先级抢占全过程。",
  zeroIntro: {
    terms: ["多级就绪队列（Q1 > Q2 > Q3）", "时间片逐级加倍（q, 2q, 4q）", "高队抢占且被抢者不降级"],
    prereq: "像银行 VIP 快速通道：新客先走 1 号快窗，办不完转 2 号中窗，再办不完转 3 号慢窗；只要 1 号窗来新人，3 号窗先暂停让快窗办完！",
    whyUse: "408 公认的“终极全能调度算法”，既不用预知作业时长，又能自动优待短作业与 I/O 交互作业！",
  },
  summaryKid:
    "新来的都从最快通道 Q1 起步：P1 活太多，用完 Q1 降去 Q2；半路小短工 P2 闪现 Q1 立刻插队 2ms 搞定，P1 没用完 Q2 不降级，等 Q1 空了继续跑！",
  summaryFormal:
    "逐拍仿真三级反馈队列（Q1=q1, Q2=2q1, Q3=4q1）的动态降级与高优先级到达抢占，验证短作业快速响应与长作业分层完成。",
  controls: [
    {
      id: "q1",
      label: "Q1 时间片（Q2=2×Q1, Q3=4×Q1）",
      kind: "select",
      options: [
        { value: 1, label: "Q1=1ms / Q2=2ms / Q3=4ms" },
        { value: 2, label: "Q1=2ms / Q2=4ms / Q3=8ms" },
        { value: 3, label: "Q1=3ms / Q2=6ms / Q3=12ms" },
      ],
      defaultValue: 2,
    },
    { id: "p1Burst", label: "长进程 P1 服务时间 (t=0到)", kind: "range", min: 5, max: 12, step: 1, unit: "ms", defaultValue: 7 },
    { id: "p2Arr", label: "短交互进程 P2(需2ms) 到达时刻", kind: "range", min: 1, max: 5, step: 1, unit: "ms", defaultValue: 3 },
  ],
  buildSteps(inputs): LessonStep[] {
    const q1 = Number(inputs.q1 ?? 2);
    const quanta = [q1, q1 * 2, q1 * 4];
    const b1 = Number(inputs.p1Burst ?? 7);
    const p2Arr = Number(inputs.p2Arr ?? 3);

    interface MfqProc {
      id: string;
      arr: number;
      rem: number;
      level: number;
      sliceLeft: number;
      done: number;
      finishLevel: number;
      firstStart: number;
    }

    const procs: MfqProc[] = [
      { id: "P1", arr: 0, rem: b1, level: 0, sliceLeft: quanta[0], done: 0, finishLevel: 0, firstStart: -1 },
      { id: "P2", arr: p2Arr, rem: 2, level: 0, sliceLeft: quanta[0], done: 0, finishLevel: 0, firstStart: -1 },
    ];
    const queues: MfqProc[][] = [[], [], []];
    const bars: Array<{ label: string; start: number; end: number; lane: number; tone: "active" | "accent" | "ok" }> = [];
    let t = 0;
    let preemptHappened = false;
    let current: MfqProc | null = null;
    let finished = 0;

    while (finished < 2 && t < 60) {
      // Admit arriving processes to Q0 (Q1 display)
      for (const p of procs) {
        if (p.arr === t) {
          queues[0].push(p);
          if (current && current.level > 0) {
            // Higher-priority queue preempts current without demoting it!
            preemptHappened = true;
            queues[current.level].unshift(current);
            current = null;
          }
        }
      }
      if (!current) {
        for (let lv = 0; lv < 3; lv++) {
          if (queues[lv].length > 0) {
            current = queues[lv].shift()!;
            break;
          }
        }
      }
      if (!current) {
        t++;
        continue;
      }
      if (current.firstStart < 0) current.firstStart = t;
      const lane = current.level;
      const tone = current.id === "P1" ? (lane === 0 ? "active" : lane === 1 ? "accent" : "ok") : "ok";
      const prev = bars[bars.length - 1];
      if (prev && prev.label.startsWith(current.id) && prev.lane === lane && prev.end === t) {
        prev.end = t + 1;
      } else {
        bars.push({ label: `${current.id}@Q${lane + 1}`, start: t, end: t + 1, lane, tone });
      }
      current.rem--;
      current.sliceLeft--;
      t++;
      if (current.rem === 0) {
        current.done = t;
        current.finishLevel = current.level + 1;
        finished++;
        current = null;
      } else if (current.sliceLeft === 0) {
        const nextLv = Math.min(2, current.level + 1);
        current.level = nextLv;
        current.sliceLeft = quanta[nextLv];
        queues[nextLv].push(current);
        current = null;
      }
    }

    const p1 = procs[0];
    const p2 = procs[1];

    return [
      {
        id: "os11-s0",
        index: 0,
        operatorCall: `os.sched.mfqInit(Q1=${quanta[0]}, Q2=${quanta[1]}, Q3=${quanta[2]})`,
        focusLabel: `三级队列设定：优先级 Q1>Q2>Q3，时间片 ${quanta[0]}ms / ${quanta[1]}ms / ${quanta[2]}ms`,
        focusIds: ["mfq-levels"],
        kidAction: `新进程一律先进最高速 VIP 窗 Q1（${quanta[0]}ms）；用完没干完就自动降到 Q2（${quanta[1]}ms），再干不完降到 Q3（${quanta[2]}ms）！`,
        kidWhy: `不需要提前猜谁短谁长——短作业在 Q1 就能闪电完工，长作业自动沉到底层拿大时间片减少切换！`,
        formalAction: `三级反馈队列规则：① 新进程入 Q1 队尾；② 仅高优先级队列全空时才调度低级队列；③ 时间片耗尽未完成则降一级（最底 Q3 轮转）；④ 若运行中更高队列有新进程到达，立刻抢占且被抢者保留在原队列不降级。`,
        formalWhy: `MFQ 是通用操作系统最著名的综合调度框架，兼顾终端响应、短作业周转与长作业批处理效率。`,
        analogyBoundary: {
          whereItBreaks: "当低级队列中的进程被高优先级新进程中途抢占时，它并没有用完本级时间片，因此留在原队列等待续跑，绝不会立刻降级！",
          examTruth: "标准 MFQ 若源源不断涌入短作业，底层 Q3 的长作业可能发生饥饿（工业实现常加老化提升机制）。",
        },
        sceneState: {
          headline: `步骤 1 · 三级反馈队列优先级与时间片配置`,
          formula: `优先级 Q1 > Q2 > Q3 | 时间片 ${quanta[0]}ms → ${quanta[1]}ms → ${quanta[2]}ms`,
          flow: [
            { id: "m-in", label: "新进程到达", sub: "一律入 Q1", tone: "active" },
            { id: "m-q1", label: `Q1 (高优)`, sub: `时间片 ${quanta[0]}ms`, tone: "ok" },
            { id: "m-q2", label: `Q2 (中优)`, sub: `时间片 ${quanta[1]}ms`, tone: "accent" },
            { id: "m-q3", label: `Q3 (低优)`, sub: `时间片 ${quanta[2]}ms`, tone: "normal" },
          ],
          metrics: [
            { k: "P1 到达/需时", v: `t=0 / ${b1}ms` },
            { k: "P2 到达/需时", v: `t=${p2Arr} / 2ms` },
            { k: "P2 触发抢占?", v: preemptHappened ? "是 (高优插队)" : "否 (Q1排队)" },
            { k: "需预知时长?", v: "不需要!" },
          ],
          invariant: `仅当 1..k-1 级队列全空时才调度 Qk · 时间片耗尽才降级`,
        },
      },
      {
        id: "os11-s1",
        index: 1,
        operatorCall: `os.sched.mfqSimulate(q1=${q1}, p1=${b1}, p2Arr=${p2Arr})`,
        focusLabel: `三泳道甘特图（上=Q1 中=Q2 下=Q3）：P1 最终在 Q${p1.finishLevel} 完工，P2 在 t=${p2.done}ms 闪电完工`,
        focusIds: ["mfq-lanes"],
        kidAction: `顺着三层跑道看：P1 一级一级往下沉，最后在 Q${p1.finishLevel}（t=${p1.done}ms）画上句号；短进程 P2 在 t=${p2Arr} 冲进 Q1，t=${p2.done}ms（在 Q${p2.finishLevel}）就飞速办完！`,
        kidWhy: `就算 P1 早就占了机器，短交互任务 P2 依然只用等 ${p2.firstStart - p2Arr}ms 就立刻得到响应！`,
        formalAction: `仿真轨迹：P1 于 t=${p1.done}ms 在 Q${p1.finishLevel} 完成（周转 ${p1.done}ms）；P2 于 t=${p2Arr}ms 到达 Q1，t=${p2.firstStart}ms 响应，t=${p2.done}ms 在 Q${p2.finishLevel} 完成（周转 ${p2.done - p2Arr}ms）。${preemptHappened ? "期间发生了 Q1 新进程抢占低级队列中 P1 的经典事件！" : ""}`,
        formalWhy: `由于本实验保留被抢占进程在原队列的剩余时间片，因此 P1 累计跑完 ${quanta[0]}ms 后进 Q2，再累计跑完 ${quanta[1]}ms 后进 Q3。`,
        analogyBoundary: null,
        sceneState: {
          headline: `步骤 2 · MFQ 三泳道执行甘特图（泳道1=Q1 · 泳道2=Q2 · 泳道3=Q3）`,
          formula: `P1 完工@Q${p1.finishLevel}(t=${p1.done}) | P2 完工@Q${p2.finishLevel}(t=${p2.done}) | 总长=${t}ms`,
          bars,
          maxTime: t,
          metrics: [
            { k: "P1 完工队列", v: `Q${p1.finishLevel} (t=${p1.done})` },
            { k: "P2 完工队列", v: `Q${p2.finishLevel} (t=${p2.done})` },
            { k: "P2 响应等待", v: `${p2.firstStart - p2Arr} ms` },
            { k: "发生高优抢占?", v: preemptHappened ? "是" : "否" },
          ],
          invariant: `P1 累计服务 ${b1}ms + P2 累计服务 2ms == 甘特总长 ${t}ms`,
        },
      },
      {
        id: "os11-s2",
        index: 2,
        operatorCall: `exam.verifyMFQ(p1FinishQ=${p1.finishLevel}, p2Done=${p2.done})`,
        focusLabel: `随堂自测：判断 P1 最终在哪一级队列完工以及 P2 的完工时刻`,
        focusIds: ["mfq-quiz"],
        kidAction: `算一下 P1 总耗时 ${b1}ms：Q1 吃掉 ${quanta[0]}ms，Q2 再吃掉 ${quanta[1]}ms，剩下的落进哪一层就一目了然！`,
        kidWhy: `把各层时间片上限累加起来（Q1=${quanta[0]}，Q1+Q2=${quanta[0] + quanta[1]}），立刻秒判任何长进程落在哪一层！`,
        formalAction: `因 Q1=${quanta[0]}ms、Q1+Q2=${quanta[0] + quanta[1]}ms，故需时 ${b1}ms 的 P1 最终在 Q${p1.finishLevel} 完工（t=${p1.done}ms）；短作业 P2 于 t=${p2.done}ms 完工。`,
        formalWhy: `408 常考 MFQ 特性多选：抢占式、无需预估时间、动态优先级、可能饥饿（对底层长进程）。`,
        analogyBoundary: null,
        prompt: {
          question: `当前设置 Q1=${quanta[0]}ms、Q2=${quanta[1]}ms、Q3=${quanta[2]}ms，P1(0,${b1}ms) 最终在哪一级队列完成？P2(${p2Arr},2ms) 何时完成？`,
          ungraded: true,
          choices: uniqueChoices(
            "os11-p",
            `P1 在 Q${p1.finishLevel} 完成，P2 在 t=${p2.done}ms 完成`,
            `非常精准！P1 经 Q1(${quanta[0]}ms)${p1.finishLevel >= 2 ? `→Q2(${quanta[1]}ms)` : ""}${p1.finishLevel === 3 ? "→Q3" : ""} 最终在 Q${p1.finishLevel} 完工；P2 享 Q1 优待于 t=${p2.done}ms 完工！`,
            [
              {
                label: `P1 在 Q${p1.finishLevel === 3 ? 2 : 3} 完成，P2 在 t=${p2.done}ms 完成`,
                feedback: `累加 Q1+Q2 = ${quanta[0] + quanta[1]}ms 再和 P1 的 ${b1}ms 比一下大小！`,
              },
              {
                label: `P1 在 Q${p1.finishLevel} 完成，P2 在 t=${b1 + 2}ms 完成`,
                feedback: `P2 到达 Q1 优先级远高于底层队列，绝不会苦等到 P1 全部跑完才开始！`,
              },
            ],
          ),
        },
        sceneState: {
          headline: `步骤 3 · MFQ 408 核心优势与边界总结`,
          formula: `Q1 累计上限=${quanta[0]}ms | Q1+Q2 上限=${quanta[0] + quanta[1]}ms | P1=${b1}ms → Q${p1.finishLevel}`,
          cells: [
            { label: "终端交互型", value: "Q1 秒响", sub: "响应极快", tone: "ok" },
            { label: "短批处理型", value: "快速完工", sub: "周转时间短", tone: "active" },
            { label: "长计算型", value: "沉底大时间片", sub: "减少切换开销", tone: "accent" },
            { label: "潜在风险", value: "底层饥饿", sub: "纯 MFQ 需防饿", tone: "alert" },
          ],
          metrics: [
            { k: "P1 完工时刻", v: `t=${p1.done}ms` },
            { k: "P2 完工时刻", v: `t=${p2.done}ms` },
            { k: "P1 落脚层级", v: `Q${p1.finishLevel}` },
            { k: "综合评价", v: "通用 OS 首选" },
          ],
          invariant: `无需先验知识自动识别短/长进程 · 高队列空才调低队列`,
        },
      },
    ];
  },
});

const LAB_12_PRIORITY_INVERSION = makeLab({
  id: "os-lab-12",
  title: "优先级反转（Priority Inversion）与优先级继承协议",
  subject: "OS",
  family: "os-sched-sync",
  difficulty: "408 操作系统重难 · 第 2 章",
  examLinkLabel: "高优 H 被低优 L 锁阻塞遭中优 M 插队 · 优先级继承协议（PIP）",
  knowledgeId: "os.sched.priority_inversion",
  prerequisites: ["抢占式优先级调度", "互斥锁"],
  learningGoal:
    "切换“无保护”与“优先级继承协议（PIP）”，调节中优先级 M 与低优先级临界区时长，亲眼看懂 H 为何被 M 无限期拖延以及 PIP 如何破局。",
  zeroIntro: {
    terms: ["优先级反转（Priority Inversion）", "优先级继承协议（PIP）", "临界区互斥锁 R"],
    prereq: "大老板（H）在等实习生（L）交钥匙，结果经理（M）把实习生拉去跑腿，大老板被迫干等经理忙完——这就是优先级反转！",
    whyUse: "历史上差点毁掉火星探路者号的经典事故，也是 408 近年高阶优先级调度与互斥锁结合的新热点！",
  },
  summaryKid:
    "没保护时，中号选手 M 把握着钥匙的小号选手 L 挤下台，害得一号大王 H 傻等 M 跑完；开启“优先级继承”后，L 临时借用大王 H 的皇冠挡退 M，火速交钥匙！",
  summaryFormal:
    "仿真 H(高)/M(中)/L(低) 三进程在共享互斥资源 R 下的抢占时间轴，量化对比无保护优先级反转与优先级继承协议（PIP）下 H 的阻塞延迟。",
  controls: [
    {
      id: "protocol",
      label: "互斥锁调度保护策略",
      kind: "select",
      options: [
        { value: "none", label: "无保护（触发经典优先级反转）" },
        { value: "inherit", label: "优先级继承协议 PIP（临时抬升 L）" },
      ],
      defaultValue: "none",
    },
    { id: "lCrit", label: "L 持锁临界区总时长 (t=1加锁)", kind: "range", min: 3, max: 6, step: 1, unit: "ms", defaultValue: 4 },
    { id: "mBurst", label: "中优先级 M 运行时长 (t=3到)", kind: "range", min: 3, max: 9, step: 2, unit: "ms", defaultValue: 5 },
  ],
  buildSteps(inputs): LessonStep[] {
    const protocol = String(inputs.protocol ?? "none");
    const lCrit = Number(inputs.lCrit ?? 4);
    const mBurst = Number(inputs.mBurst ?? 5);
    const usePIP = protocol === "inherit";

    // L runs non-crit [0..1], locks R at t=1.
    // At t=2, L has done 1ms of lCrit; remaining = lCrit - 1 >= 2. H arrives at t=2, blocks on R!
    // At t=3, M arrives (prio 2). Without PIP, M preempts L (prio 1) for mBurst ms!
    const lRemAt2 = lCrit - 1; // >= 2
    const hLockTime = usePIP ? 2 + lRemAt2 : 2 + lRemAt2 + mBurst;
    const hWait = hLockTime - 2;
    const hEnd = hLockTime + 2; // H needs 2ms with R
    const totalT = 1 + lCrit + 2 + mBurst + 1; // L(1+lCrit+1) + H(2) + M(mBurst)

    const bars = usePIP
      ? [
          { label: "L(锁R)", start: 0, end: 2, lane: 2, tone: "normal" as const },
          { label: `L继承H高优(跑${lRemAt2})`, start: 2, end: hLockTime, lane: 2, tone: "ok" as const },
          { label: "H等L", start: 2, end: hLockTime, lane: 0, tone: "accent" as const },
          { label: "H持R完工", start: hLockTime, end: hEnd, lane: 0, tone: "ok" as const },
          { label: `M运行(${mBurst})`, start: hEnd, end: hEnd + mBurst, lane: 1, tone: "active" as const },
          { label: "L收尾", start: hEnd + mBurst, end: totalT, lane: 2, tone: "normal" as const },
        ]
      : [
          { label: "L(锁R)", start: 0, end: 3, lane: 2, tone: "normal" as const },
          { label: "H阻塞等R!", start: 2, end: hLockTime, lane: 0, tone: "alert" as const },
          { label: `M抢占L! (${mBurst}ms)`, start: 3, end: 3 + mBurst, lane: 1, tone: "alert" as const },
          { label: "L补完解锁", start: 3 + mBurst, end: hLockTime, lane: 2, tone: "accent" as const },
          { label: "H迟来持R", start: hLockTime, end: hEnd, lane: 0, tone: "ok" as const },
          { label: "L收尾", start: hEnd, end: totalT, lane: 2, tone: "normal" as const },
        ];

    return [
      {
        id: "os12-s0",
        index: 0,
        operatorCall: `os.sched.inversionSetup(protocol="${protocol}", lCrit=${lCrit}, mBurst=${mBurst})`,
        focusLabel: `t=2 高优 H 阻塞在低优 L 持有的锁 R 上，t=3 中优 M 横插到达`,
        focusIds: ["pip-lock"],
        kidAction: `t=1 时小号 L 拿到了唯一钥匙 R；t=2 时大王 H 来了却拿不到钥匙只好坐等；t=3 时不需要钥匙的二号 M 突然冲进来！${usePIP ? "好在 L 临时借了大王的皇冠（优先级继承），M 不敢抢！" : "糟糕！M 比 L 级别高，直接把 L 赶下台，大王 H 也被连累一起苦等！"}`,
        kidWhy: `中优先级 M 明明与资源 R 毫无关系，却在无保护时导致最高优先级的 H 额外多等整整 ${mBurst}ms！`,
        formalAction: `三进程优先级 H(3) > M(2) > L(1)。t=2 时 H 申请 L 占有的互斥锁 R 阻塞；${usePIP ? `开启 PIP 后，L 有效优先级临时升为 3（与 H 齐平），t=3 时 M(2) 无法抢占 L(3)` : `无保护时 L 仍为优先级 1，t=3 时 M(2) 抢占 L(1)，发生无界优先级反转`}。`,
        formalWhy: `优先级反转成立三条件：① 高/低优先级共享不可抢占互斥资源；② 存在不需要该资源的中优先级进程；③ 采用基于优先级的抢占式调度。`,
        analogyBoundary: {
          whereItBreaks: "优先级继承不是永久给 L 升官！一旦 L 退出临界区释放锁 R，L 的优先级立即恢复回原本的最低级（1），H 马上抢占上机！",
          examTruth: "除优先级继承（PIP）外，优先级天花板协议（PCP）也可解决优先级反转并顺带防止死锁。",
        },
        sceneState: {
          headline: `步骤 1 · H / M / L 资源竞争与优先级状态（${usePIP ? "PIP 保护" : "无保护反转"}）`,
          formula: `t=2 H 等 R | t=3 M(2) 到达 vs L 有效优先级 = ${usePIP ? "3 (继承自 H)" : "1 (原低优)"}`,
          flow: [
            { id: "i-l", label: "L (原优 1)", sub: usePIP ? "继承→优 3!" : "持锁 R · 优 1", tone: usePIP ? "ok" : "normal" },
            { id: "i-r", label: "互斥锁 R", sub: `剩余 ${lRemAt2}ms`, tone: "accent" },
            { id: "i-h", label: "H (高优 3)", sub: `等待 ${hWait}ms`, tone: usePIP ? "ok" : "alert" },
            { id: "i-m", label: "M (中优 2)", sub: usePIP ? "被 L(3) 挡住" : `抢占插队 ${mBurst}ms!`, tone: usePIP ? "active" : "alert" },
          ],
          metrics: [
            { k: "保护策略", v: usePIP ? "优先级继承 PIP" : "无保护 (反转)" },
            { k: "L 在 t=3 优先级", v: usePIP ? "3 (临时继承)" : "1 (被M抢占)" },
            { k: "H 拿锁时刻", v: `t = ${hLockTime} ms` },
            { k: "H 额外被拖延", v: usePIP ? "0 ms (消除!)" : `+${mBurst} ms!` },
          ],
          invariant: `PIP 保证高优进程 H 至多等待一个低优临界区剩余时长 (${lRemAt2}ms)，彻底消除中优插队延迟`,
        },
      },
      {
        id: "os12-s1",
        index: 1,
        operatorCall: `os.sched.inversionTimeline(protocol="${protocol}", hLock=${hLockTime})`,
        focusLabel: `三泳道甘特图（上=H 中=M 下=L）：H 于 t=${hLockTime}ms 拿到锁，总阻塞 ${hWait}ms`,
        focusIds: ["pip-gantt"],
        kidAction: usePIP
          ? `看下轨道：L 披上高优战袍一口气在 t=${hLockTime}ms 交出钥匙，H 立刻接手在 t=${hEnd}ms 完工，M 老老实实排在 H 后面跑！`
          : `看中间红色块：M 在 t=3..${3 + mBurst} 霸占了 CPU，害得 L 拖到 t=${hLockTime}ms 才交出钥匙，大王 H 的红条被拉得老长！`,
        kidWhy: `对比两种策略，H 的阻塞时间从 ${lRemAt2 + mBurst}ms 骤降到 ${lRemAt2}ms，直接把中优先级干扰清零！`,
        formalAction: `调度结果：${usePIP ? `PIP 下 L[2..${hLockTime}] 不被 M 抢占，t=${hLockTime} 解锁并恢复优先级 1，H[${hLockTime}..${hEnd}] 立即抢占完成，随后 M[${hEnd}..${hEnd + mBurst}] 运行` : `无保护下 M[3..${3 + mBurst}] 抢占 L，L 被推迟至 [${3 + mBurst}..${hLockTime}] 才完成临界区，H 直至 t=${hLockTime} 方可获锁`}。`,
        formalWhy: `在实时操作系统（RTOS）中，若有多个中优先级任务轮番到达，无保护的优先级反转会导致 H 的延迟无界从而错失硬实时截止期！`,
        analogyBoundary: null,
        sceneState: {
          headline: `步骤 2 · 三进程抢占时间轴（泳道1=H · 泳道2=M · 泳道3=L）`,
          formula: `H 等待时长 = ${hWait}ms（L剩余临界区 ${lRemAt2}ms ${usePIP ? "+ 0ms" : `+ M插队 ${mBurst}ms`}）`,
          bars,
          maxTime: totalT,
          metrics: [
            { k: "H 获锁时刻", v: `t = ${hLockTime} ms` },
            { k: "H 等待时长", v: `${hWait} ms` },
            { k: "H 完工时刻", v: `t = ${hEnd} ms` },
            { k: "PIP 节省延迟", v: `${mBurst} ms` },
          ],
          invariant: `解锁瞬间 L 优先级立即还原 · M 仅在所有高于 2 的就绪进程结束后运行`,
        },
      },
      {
        id: "os12-s2",
        index: 2,
        operatorCall: `exam.verifyPIP(protocol="${protocol}", hLockTime=${hLockTime})`,
        focusLabel: `随堂自测：精算当前策略下高优先级 H 获得互斥锁 R 的精确时刻`,
        focusIds: ["pip-quiz"],
        kidAction: `算账超简单：t=2 时 L 临界区还差 ${lRemAt2}ms；开启 PIP 就只需加 ${lRemAt2}，没保护就还要被迫多等 M 的 ${mBurst}ms！`,
        kidWhy: `一眼看清 M 有没有资格在 t=3 踢走 L，就能精确报出 H 拿锁的时刻！`,
        formalAction: `在「${usePIP ? "优先级继承协议 PIP" : "无保护"}」、lCrit=${lCrit}ms、mBurst=${mBurst}ms 下，高优先级 H 将在 t=${hLockTime}ms 获得锁 R（等待 ${hWait}ms）。`,
        formalWhy: `408 高频问法：解决优先级反转的典型方法包括「优先级继承协议」与「优先级天花板协议」（或不可抢占临界区）。`,
        analogyBoundary: null,
        prompt: {
          question: `L 在 t=1 持锁(临界区共 ${lCrit}ms)，H 在 t=2 阻塞等锁，M 在 t=3 到达(需 ${mBurst}ms)。当前采用「${usePIP ? "优先级继承 PIP" : "无保护"}」，H 在何时拿到锁 R？`,
          ungraded: true,
          choices: uniqueChoices(
            "os12-p",
            `t = ${hLockTime} ms（等待 ${hWait} ms）`,
            `完全准确！t=2 时 L 临界区剩 ${lRemAt2}ms，${usePIP ? `PIP 阻止 M 插队，故 2+${lRemAt2}=${hLockTime}ms！` : `无保护遭 M 插队 ${mBurst}ms，故 2+${lRemAt2}+${mBurst}=${hLockTime}ms！`}`,
            [
              {
                label: `t = ${usePIP ? 2 + lRemAt2 + mBurst : 2 + lRemAt2} ms`,
                feedback: `那是「${usePIP ? "无保护发生反转" : "开启优先级继承 PIP"}」时的结果哦，确认一下当前保护策略！`,
              },
              {
                label: `t = 2 ms（H 优先级最高直接抢走锁 R）`,
                feedback: `互斥锁是不可强行剥夺的！哪怕 H 优先级再高，也必须等 L 自己退出临界区释放锁 R！`,
              },
            ],
          ),
        },
        sceneState: {
          headline: `步骤 3 · 优先级反转 vs 优先级继承核心对比`,
          formula: `无保护 H 等 ${lRemAt2 + mBurst}ms vs PIP H 仅等 ${lRemAt2}ms（降幅 ${mBurst}ms）`,
          cells: [
            { label: "无保护 H 等待", value: `${lRemAt2 + mBurst} ms`, sub: "含 M 插队延迟", tone: !usePIP ? "alert" : "muted" },
            { label: "PIP 下 H 等待", value: `${lRemAt2} ms`, sub: "仅等 L 剩余临界区", tone: usePIP ? "ok" : "normal" },
            { label: "L 优先级复原", value: "解锁即复原", sub: "3 → 1 临时提升", tone: "active" },
            { label: "另一方案", value: "天花板 PCP", sub: "持锁即升至上限", tone: "accent" },
          ],
          metrics: [
            { k: "当前策略", v: usePIP ? "PIP" : "无保护" },
            { k: "H 获锁时刻", v: `t=${hLockTime}ms` },
            { k: "临界区剩时", v: `${lRemAt2} ms` },
            { k: "实时意义", v: "保证延迟有界" },
          ],
          invariant: `互斥资源不可强占 · 通过动态临时调整持锁者优先级界定最坏阻塞时间`,
        },
      },
    ];
  },
});

/* ============================================================================
 * 第三章 · 同步互斥与死锁（7 Labs: os-lab-13 .. os-lab-19）
 * ========================================================================== */

const LAB_13_PETERSON = makeLab({
  id: "os-lab-13",
  title: "Peterson 算法软件互斥与临界区四原则检验",
  subject: "OS",
  family: "os-sched-sync",
  difficulty: "408 操作系统核心 · 第 2 章",
  examLinkLabel: "单标志/双标志先查/双标志后查/Peterson · 四原则体检（均违背让权等待）",
  knowledgeId: "os.sync.peterson",
  prerequisites: ["临界区与临界资源", "进程并发交错执行"],
  learningGoal:
    "切换四大软件互斥算法与并发交错模式，亲眼看到单标志、双标志先/后检查为何违背互斥或空闲让进，以及 Peterson 如何靠 flag+turn 满足前三原则。",
  zeroIntro: {
    terms: ["空闲让进 / 忙则等待 / 有限等待 / 让权等待", "表达意愿 flag[i]", "谦让变量 turn"],
    prereq: "两人抢唯一洗手间：光靠轮流牌（单标志）会堵住自己；光举手（双标志）要么撞车要么互相客气卡死；举手再谦让（Peterson）才稳！",
    whyUse: "408 选择题几乎隔年必考“四种软件实现互斥方法各自违背哪一条临界区原则”！",
  },
  summaryKid:
    "Peterson 就像两步礼貌法：先举手说“我想进（flag[i]=true）”，再客气说“请您先（turn=j）”——谁最后说客气话谁就先等，绝不撞车也绝不僵持，但站门口干等费体力（违背让权等待）！",
  summaryFormal:
    "对比单标志法、双标志先检查、双标志后检查与 Peterson 算法在并发交错轨迹下的变量状态与临界区四原则满足矩阵。",
  controls: [
    {
      id: "algo",
      label: "软件互斥算法",
      kind: "select",
      options: [
        { value: "peterson", label: "Peterson 算法（flag + turn）" },
        { value: "turn_only", label: "单标志法（仅 turn 轮流）" },
        { value: "flag_first", label: "双标志先检查法（先查后置）" },
        { value: "flag_after", label: "双标志后检查法（先置后查）" },
      ],
      defaultValue: "peterson",
    },
    {
      id: "interleave",
      label: "并发调度交错场景",
      kind: "select",
      options: [
        { value: "race", label: "同时争抢临界区（交错切换）" },
        { value: "solo", label: "仅 P1 想进（P0 不想进，turn=0）" },
      ],
      defaultValue: "race",
    },
    {
      id: "lastTurn",
      label: "Peterson 中最后改写 turn 的进程",
      kind: "select",
      options: [
        { value: "P1", label: "P1 后写 turn=0 → P0 先进入" },
        { value: "P0", label: "P0 后写 turn=1 → P1 先进入" },
      ],
      defaultValue: "P1",
    },
  ],
  buildSteps(inputs): LessonStep[] {
    const algo = String(inputs.algo ?? "peterson");
    const interleave = String(inputs.interleave ?? "race");
    const lastTurn = String(inputs.lastTurn ?? "P1");
    const isRace = interleave === "race";

    interface AlgoSpec {
      name: string;
      progress: boolean; // 空闲让进
      mutex: boolean; // 忙则等待
      bounded: boolean; // 有限等待
      yieldCpu: boolean; // 让权等待 (ALL false!)
      mainDefect: string;
      trace: string;
      p0In: string;
      p1In: string;
      turnVal: string;
    }

    const winner = lastTurn === "P1" ? "P0" : "P1";
    const loser = winner === "P0" ? "P1" : "P0";

    const table: Record<string, AlgoSpec> = {
      peterson: {
        name: "Peterson 算法",
        progress: true,
        mutex: true,
        bounded: true,
        yieldCpu: false,
        mainDefect: "仅违背「让权等待」（while 自旋忙等）",
        trace: isRace
          ? `双方均置 flag=true，最后由 ${lastTurn} 将 turn 覆盖为 ${winner === "P0" ? 0 : 1}，故 ${winner} 跳出 while 进临界区，${loser} 忙等！`
          : `仅 P1 置 flag[1]=true, turn=0；因 flag[0]==false，P1 立刻跳出 while 顺利进入！`,
        p0In: isRace ? (winner === "P0" ? "进入临界区" : "while 忙等") : "临界区外",
        p1In: isRace ? (winner === "P1" ? "进入临界区" : "while 忙等") : "顺利进入",
        turnVal: isRace ? (winner === "P0" ? "0 (让给P0)" : "1 (让给P1)") : "0 (但flag0=F)",
      },
      turn_only: {
        name: "单标志法",
        progress: false,
        mutex: true,
        bounded: true,
        yieldCpu: false,
        mainDefect: "违背「空闲让进」（必须严格交替）",
        trace: isRace
          ? `turn=0 使 P0 先进，退出时把 turn 设为 1 交给 P1；但若 P0 退出后 P1 不想进，P0 无法连进两次！`
          : `临界区明明空闲，但 turn=0 且 P0 不打算进入，P1 死卡在 while(turn!=1) 永远进不去！`,
        p0In: isRace ? "进入临界区" : "不想进(占牌)",
        p1In: isRace ? "while 忙等" : "被堵门外!",
        turnVal: "0 (强行指P0)",
      },
      flag_first: {
        name: "双标志先检查法",
        progress: true,
        mutex: false,
        bounded: true,
        yieldCpu: false,
        mainDefect: "违背「忙则等待」（互斥失败！）",
        trace: isRace
          ? `P0 查 flag[1]==false 后被切走；P1 查 flag[0]==false 后进入并置 flag[1]=true；P0 恢复后直接置 flag[0]=true 同时闯入！`
          : `单进程进入时检查 flag[0]==false 直接进入，不冲突；但在并发交错下必然崩溃！`,
        p0In: isRace ? "★ 同时闯入!" : "临界区外",
        p1In: isRace ? "★ 同时闯入!" : "顺利进入",
        turnVal: "无 turn",
      },
      flag_after: {
        name: "双标志后检查法",
        progress: false,
        mutex: true,
        bounded: false,
        yieldCpu: false,
        mainDefect: "违背「空闲让进」与「有限等待」（双双卡死饥饿）",
        trace: isRace
          ? `P0 先置 flag[0]=true 后被切走；P1 先置 flag[1]=true；随后双方各自看到对方 flag 为 true，双双无限谦让卡死！`
          : `仅 P1 置 flag[1]=true，查 flag[0]==false 顺利进入；一旦同时争抢就互相死锁！`,
        p0In: isRace ? "无限谦让卡死!" : "临界区外",
        p1In: isRace ? "无限谦让卡死!" : "顺利进入",
        turnVal: "无 turn",
      },
    };
    const sp = table[algo] ?? table.peterson;

    return [
      {
        id: "os13-s0",
        index: 0,
        operatorCall: `os.sync.softwareTrace(algo="${algo}", mode="${interleave}")`,
        focusLabel: `追踪「${sp.name}」在「${isRace ? "同时争抢" : "单方空闲进入"}」下的执行结果`,
        focusIds: ["pet-state"],
        kidAction: sp.trace,
        kidWhy: `“检查”和“上锁”分成两句普通代码就会被时钟中断从中间劈开——Peterson 靠“先举手+再谦让”巧妙用 turn 打破了平局！`,
        formalAction: `执行轨迹（${sp.name}）：P0=${sp.p0In}，P1=${sp.p1In}，turn=${sp.turnVal}。核心结论：${sp.mainDefect}。`,
        formalWhy: `Peterson 进入区顺序不可颠倒：必须先 flag[i]=true（表明意愿），再 turn=j（主动谦让）；若颠倒则退化为互斥失败！`,
        analogyBoundary: {
          whereItBreaks: "很多同学背顺了口以为 Peterson 满足全部四原则——错！它和一切纯软件算法、硬件自旋锁一样，靠 while 循环盲等，绝不满足「让权等待」！",
          examTruth: "四条同步准则中，只有「记录型信号量（含 block 原语）」与「管程」真正满足让权等待！",
        },
        sceneState: {
          headline: `步骤 1 · ${sp.name} 变量与临界区闯入仿真`,
          formula: `场景：${isRace ? "P0/P1 并发交错争抢" : "仅 P1 想进 (P0 空闲)"} → ${sp.mainDefect}`,
          cells: [
            { label: "进程 P0 状态", value: sp.p0In, sub: `flag[0]=${isRace ? "T" : "F"}`, tone: sp.p0In.includes("!") ? "alert" : sp.p0In.includes("进入") ? "ok" : "normal" },
            { label: "进程 P1 状态", value: sp.p1In, sub: "flag[1]=T", tone: sp.p1In.includes("!") ? "alert" : sp.p1In.includes("进入") ? "ok" : "normal" },
            { label: "共享变量 turn", value: sp.turnVal, sub: algo === "peterson" || algo === "turn_only" ? "打破平局" : "未使用", tone: "accent" },
            { label: "是否忙等?", value: "while 忙等", sub: "不释放 CPU", tone: "alert" },
          ],
          metrics: [
            { k: "当前算法", v: sp.name },
            { k: "互斥安全?", v: sp.mutex ? "满足" : "崩溃(双闯入)" },
            { k: "空闲让进?", v: sp.progress ? "满足" : "违背" },
            { k: "让权等待?", v: "均违背 (忙等)" },
          ],
          invariant: `纯软件互斥仅靠共享内存读写实现 · while 忙等必违背让权等待`,
        },
      },
      {
        id: "os13-s1",
        index: 1,
        operatorCall: `os.sync.checkFourRules(algo="${algo}")`,
        focusLabel: `临界区四原则自动化体检：${sp.name} 通过 ${[sp.progress, sp.mutex, sp.bounded, sp.yieldCpu].filter(Boolean).length} / 4 项`,
        focusIds: ["four-rules"],
        kidAction: `用四张红绿牌给「${sp.name}」体检：前三张牌里只有 Peterson 全亮绿灯，第四张“让权等待”四家全吃红牌！`,
        kidWhy: `只要进程进不去时还死霸着 CPU 做无用功循环，就不可能拿到“让权等待”绿牌！`,
        formalAction: `「${sp.name}」四原则判定：空闲让进=${sp.progress ? "✓" : "✗"}，忙则等待=${sp.mutex ? "✓" : "✗"}，有限等待=${sp.bounded ? "✓" : "✗"}，让权等待=✗。`,
        formalWhy: `408 高频口诀：单标志“不让进”、先检查“不互斥”、后检查“死等饿”、Peterson“三全唯缺让权”！`,
        analogyBoundary: null,
        sceneState: {
          headline: `步骤 2 · ${sp.name} 临界区四原则体检单`,
          formula: `结论：${sp.mainDefect}`,
          cells: [
            { label: "1. 空闲让进", value: sp.progress ? "✓ 满足" : "✗ 违背", sub: "无人在内必可进", tone: sp.progress ? "ok" : "alert" },
            { label: "2. 忙则等待", value: sp.mutex ? "✓ 满足" : "✗ 违背", sub: "至多 1 人在内", tone: sp.mutex ? "ok" : "alert" },
            { label: "3. 有限等待", value: sp.bounded ? "✓ 满足" : "✗ 违背", sub: "不致无限饥饿", tone: sp.bounded ? "ok" : "alert" },
            { label: "4. 让权等待", value: "✗ 违背", sub: "while 忙等占核", tone: "alert" },
          ],
          metrics: [
            { k: "算法名称", v: sp.name },
            { k: "达标项数", v: `${[sp.progress, sp.mutex, sp.bounded, sp.yieldCpu].filter(Boolean).length} / 4` },
            { k: "核心隐患", v: sp.mainDefect.slice(0, 12) },
            { k: "适用进程数", v: "仅限 2 进程" },
          ],
          invariant: `同步准则四项全满需靠操作系统阻塞原语（记录型信号量/管程）`,
        },
      },
      {
        id: "os13-s2",
        index: 2,
        operatorCall: `exam.verifySoftwareMutex(algo="${algo}")`,
        focusLabel: `随堂自测：选出「${sp.name}」在 408 临界区四原则中的准确缺陷`,
        focusIds: ["pet-quiz"],
        kidAction: `背准四句顺口溜：单标志不让进、先检查撞大车、后检查互谦饿、Peterson 只缺让权等待！`,
        kidWhy: `每个算法的致命伤都独一无二，记住代码是“先查后写”还是“先写后查”就能秒推导！`,
        formalAction: `经体检验证，「${sp.name}」的关键缺陷是：${sp.mainDefect}。`,
        formalWhy: `附加进阶考点：Peterson 中 flag[i]=true 与 turn=j 在现代乱序执行 CPU 上可能被重排，真实多核系统需插入内存屏障（Memory Barrier）。`,
        analogyBoundary: null,
        prompt: {
          question: `关于「${sp.name}」对临界区同步四原则的满足情况，下列哪项表述最准确？`,
          ungraded: true,
          choices: uniqueChoices(
            "os13-p",
            sp.mainDefect,
            `准确无误！${sp.trace}`,
            [
              {
                label: "违背「忙则等待」（互斥失败！）",
                feedback: `只有「双标志先检查法」因检查和上锁分离导致双双闯入而违背互斥哦！`,
              },
              {
                label: "违背「空闲让进」（必须严格交替）",
                feedback: `必须严格交替是「单标志法」的专属毛病，再核对一下当前选中的算法！`,
              },
              {
                label: "仅违背「让权等待」（while 自旋忙等）",
                feedback: `只有 Peterson 算法完美满足前三原则而仅违背让权等待，当前算法在前三原则中就有缺陷！`,
              },
              {
                label: "完美满足全部四条原则（含让权等待）",
                feedback: `所有纯软件互斥法都依赖 while 死循环忙等，没有任何一个满足「让权等待」！`,
              },
            ],
          ),
        },
        sceneState: {
          headline: `步骤 3 · 四大软件互斥法 408 必背速查矩阵`,
          formula: `单标志(缺空闲让进) | 先检查(缺互斥) | 后检查(缺空闲+有限) | Peterson(仅缺让权)`,
          cells: [
            { label: "单标志法", value: "缺空闲让进", sub: "严格交替", tone: algo === "turn_only" ? "alert" : "muted" },
            { label: "双标志先查", value: "缺忙则等待", sub: "互斥崩溃!", tone: algo === "flag_first" ? "alert" : "muted" },
            { label: "双标志后查", value: "缺空闲/有限", sub: "双双卡死", tone: algo === "flag_after" ? "alert" : "muted" },
            { label: "Peterson", value: "仅缺让权", sub: "前三全满足", tone: algo === "peterson" ? "ok" : "normal" },
          ],
          metrics: [
            { k: "当前算法", v: sp.name },
            { k: "是否互斥", v: sp.mutex ? "是" : "否" },
            { k: "是否死锁/饿", v: sp.bounded ? "否" : "是" },
            { k: "让权等待", v: "全都不满足" },
          ],
          invariant: `先举手 flag[i]=true，后谦让 turn=j → Peterson 临界区互斥与有限等待成立`,
        },
      },
    ];
  },
});

const LAB_14_HARDWARE_LOCK = makeLab({
  id: "os-lab-14",
  title: "硬件 TestAndSet / Swap 原子自旋锁与多核边界",
  subject: "OS",
  family: "os-sched-sync",
  difficulty: "408 操作系统核心 · 第 2 章",
  examLinkLabel: "原子读改写 TSL/Swap · 关中断失效于多处理机 · 自旋锁违背让权等待",
  knowledgeId: "os.sync.hardware_lock",
  prerequisites: ["总线锁与原子指令", "单核与多核 SMP"],
  learningGoal:
    "切换 TSL、Swap 与开关中断法，并切换单核/4核 CPU，验证关中断在多核下为何失效，以及硬件自旋锁的忙等代价。",
  zeroIntro: {
    terms: ["TestAndSet（TSL）原子指令", "Swap（XCHG）原子交换", "自旋锁（Spinlock）与多核失效"],
    prereq: "硬件把“看锁+上锁”焊成一整颗不可掰开的钢铁子弹（原子指令），中途绝不会被打断；但没抢到的人会原地转圈干烧 CPU！",
    whyUse: "408 必考对比：开关中断不适用于多核且不能交给用户态；TSL/Swap 适用于多核，但违背让权等待！",
  },
  summaryKid:
    "关中断像把教室门一锁不许下课，只有 1 间教室（单核）好使，4 间教室（多核）隔壁照样能冲进来；TSL/Swap 是全楼公用的铁门锁，但门外排队的人一直原地跺脚耗电！",
  summaryFormal:
    "对比关中断法、TestAndSet 与 Swap 硬件原子原语在单核与多核 SMP 架构下的互斥正确性、用户态可用性及忙等 CPU 损耗。",
  controls: [
    {
      id: "instr",
      label: "硬件互斥实现原语",
      kind: "select",
      options: [
        { value: "tsl", label: "TestAndSet (TSL 原子读改写)" },
        { value: "swap", label: "Swap / XCHG (原子交换)" },
        { value: "disable_irq", label: "开关中断法 (CLI / STI)" },
      ],
      defaultValue: "tsl",
    },
    {
      id: "cores",
      label: "处理机核心架构",
      kind: "select",
      options: [
        { value: 1, label: "单核单处理机 (1 Core)" },
        { value: 4, label: "多核对称多处理机 (4 Core SMP)" },
      ],
      defaultValue: 4,
    },
    { id: "waiters", label: "同时争锁的等待线程数", kind: "range", min: 1, max: 3, step: 1, unit: "个", defaultValue: 2 },
  ],
  buildSteps(inputs): LessonStep[] {
    const instr = String(inputs.instr ?? "tsl");
    const cores = Number(inputs.cores ?? 4);
    const waiters = Number(inputs.waiters ?? 2);

    const isIrq = instr === "disable_irq";
    const isMulti = cores > 1;
    const mutexValid = !(isIrq && isMulti);
    const userUsable = !isIrq;
    const spinningCores = isIrq ? 0 : Math.min(waiters, cores - 1);
    const nameMap: Record<string, string> = {
      tsl: "TestAndSet (TSL)",
      swap: "Swap (XCHG)",
      disable_irq: "开关中断法 (CLI/STI)",
    };
    const name = nameMap[instr] ?? nameMap.tsl;

    const codeOneLine =
      instr === "tsl"
        ? "while (TestAndSet(&lock));  // 原子返回旧值并置 lock=true"
        : instr === "swap"
          ? "key=true; do { Swap(&lock,&key); } while(key);"
          : "CLI(); /* 仅屏蔽本核中断 */ 临界区; STI();";

    return [
      {
        id: "os14-s0",
        index: 0,
        operatorCall: `cpu.atomicLock(primitive="${instr}", cores=${cores})`,
        focusLabel: `原语语义解析：${codeOneLine}`,
        focusIds: ["hw-atomic"],
        kidAction: isIrq
          ? `「关中断」只堵住了当前这 1 颗核的耳朵不让切进程；${isMulti ? "但其他 3 颗核照样听得见、跑得欢，直接同时闯进临界区撞大车！" : "在单核机器里没别人抢，确实能保证互斥，但绝不能让普通用户随便关中断！"}`
          : `「${name}」由硬件总线锁一口气完成“读旧锁 + 写上锁”，中途绝不被切走！1 号拿到锁后，另外 ${waiters} 位兄弟都在 while 里死命自旋试锁！`,
        kidWhy: isIrq
          ? `关中断是特权指令且只管单个 CPU 核心，多核时代彻底失效！`
          : `硬件原子指令把“查锁”和“改锁”合成 1 个不可分割的动作，彻底解决了软件双标志先检查的竞态！`,
        formalAction: `原语「${name}」在 ${cores} 核环境下：互斥正确性=${mutexValid ? "成立" : "失效（多核并发闯入！）"}，用户态可用=${userUsable ? "可用" : "禁止（属特权指令）"}，让权等待=${isIrq ? "不适用(非排队)" : "违背（自旋忙等）"}。`,
        formalWhy: `TSL 与 Swap 逻辑完全等价：均将共享 lock 置为 true 并检出此前是否为 false，只有首位看到 false 的进程进入临界区。`,
        analogyBoundary: {
          whereItBreaks: "硬件自旋锁虽然适合多核短临界区（省去阻塞/唤醒上下文切换），但它绝不满足「让权等待」，且随机竞争可能造成个别进程饥饿（不保证有限等待）！",
          examTruth: "开关中断三大禁忌：① 不适用于多处理机；② 不适用于用户进程（特权指令）；③ 临界区过长会丢失时钟与 I/O 中断！",
        },
        sceneState: {
          headline: `步骤 1 · 硬件互斥原语执行语义（${name} @ ${cores} 核）`,
          formula: codeOneLine,
          flow: [
            { id: "h-t0", label: "进程 T0 (抢先)", sub: isIrq ? "执行 CLI" : "读旧lock=F→置T", tone: "ok" },
            { id: "h-bus", label: isIrq ? "仅本核关中断" : "硬件总线原子锁", sub: isIrq ? "不锁其他核!" : "不可分割", tone: mutexValid ? "active" : "alert" },
            { id: "h-cs", label: "临界区状态", sub: mutexValid ? "仅 T0 独占" : "多核同时闯入!", tone: mutexValid ? "ok" : "alert" },
            { id: "h-w", label: `其余 ${waiters} 进程`, sub: isIrq && isMulti ? "直接闯入冲突!" : isIrq ? "单核暂停切换" : "while 100% 忙等", tone: isIrq && isMulti ? "alert" : "accent" },
          ],
          metrics: [
            { k: "互斥有效性", v: mutexValid ? "✓ 安全互斥" : "✗ 多核失效!" },
            { k: "用户态可用?", v: userUsable ? "是" : "否 (特权指令)" },
            { k: "让权等待?", v: "✗ 违背 (忙等)" },
            { k: "自旋空转核", v: `${spinningCores} 核满载空转` },
          ],
          invariant: `多处理机下关中断无法阻止其他核心访存 · TSL/Swap 靠总线锁实现跨核互斥`,
        },
      },
      {
        id: "os14-s1",
        index: 1,
        operatorCall: `cpu.spinCost(cores=${cores}, waiters=${waiters}, instr="${instr}")`,
        focusLabel: `多核争锁状态快照：${mutexValid ? `1 核执行临界区，${spinningCores} 核自旋空转耗电` : `多核并发越界，共享数据损坏！`}`,
        focusIds: ["hw-cores"],
        kidAction: !mutexValid
          ? `警报！核 0 关了中断进门，核 1 压根不受核 0 的关中断影响，大摇大摆也进门，两颗核同时乱改同一份账本！`
          : isIrq
            ? `单核机器上关中断后，时钟滴答停了、切不走 T0，只要临界区极短（内核用）还行，稍微一长整台电脑就假死了！`
            : `核 0 拿着 lock=true 在临界区干活，其他 ${spinningCores} 颗核死循环执行 ${instr.toUpperCase()} 空转发热，100% 占着 CPU 不放权！`,
        kidWhy: `这就是为什么临界区很长（比如等硬盘）绝不能用自旋锁，必须改用“会睡觉让出 CPU”的记录型信号量！`,
        formalAction: `${cores} 核 + ${waiters} 等待者下：${!mutexValid ? "关中断仅屏蔽本核 INTR，无法阻塞其余 3 核，互斥彻底失败" : isIrq ? "单核关中断期间无进程切换，仅限内核极短临界区" : `${name} 严格保证多核互斥，但 ${waiters} 个等待者在 while 循环忙等（浪费 ${spinningCores} 核算力），违背让权等待且随机抢锁可能饥饿`}。`,
        formalWhy: `在单核 CPU 上用自旋锁尤为低效：等待者空转耗尽整整一个时间片也绝不可能等到锁释放（因为持锁者根本没上 CPU）！`,
        analogyBoundary: null,
        sceneState: {
          headline: `步骤 2 · ${cores} 核处理机争锁全景视图`,
          formula: `lock=${isIrq ? "N/A(关中断)" : "true"} | 等待者=${waiters} | 互斥=${mutexValid ? "成立" : "破坏!"}`,
          cells: Array.from({ length: cores }, (_, c) => {
            if (c === 0) {
              return { label: `Core 0 (T0)`, value: "持锁执行", sub: "临界区内", tone: "ok" as const };
            }
            if (isIrq) {
              return {
                label: `Core ${c} (T${c})`,
                value: c <= waiters ? "闯入临界区!" : "空闲",
                sub: c <= waiters ? "本核未关中断" : "待命",
                tone: c <= waiters ? ("alert" as const) : ("muted" as const),
              };
            }
            return {
              label: `Core ${c} (T${c})`,
              value: c <= waiters ? "while 自旋!" : "空闲",
              sub: c <= waiters ? "100% 空转耗电" : "待命",
              tone: c <= waiters ? ("accent" as const) : ("muted" as const),
            };
          }),
          metrics: [
            { k: "持锁线程", v: "T0 (Core 0)" },
            { k: "争锁等待者", v: `${waiters} 个` },
            { k: "有效工作核", v: mutexValid ? "1 核" : "冲突损坏" },
            { k: "空转损耗核", v: `${spinningCores} 核` },
          ],
          invariant: `短临界区多核可用自旋锁免切换；长临界区必用阻塞信号量实现让权等待`,
        },
      },
      {
        id: "os14-s2",
        index: 2,
        operatorCall: `exam.verifyHardwareLock(instr="${instr}", cores=${cores})`,
        focusLabel: `随堂自测：判断「${name}」在「${cores} 核」下的互斥性与让权等待`,
        focusIds: ["hw-quiz"],
        kidAction: `记住两道硬杠杠：关中断怕多核（也怕给用户用），TSL/Swap 多核稳但爱空转（不让权）！`,
        kidWhy: `把这两个结论刻进脑子里，硬件互斥选择题 3 秒一个准！`,
        formalAction: `「${name}」在 ${cores} 核 CPU 下：${mutexValid ? "能够保证互斥，但不满足让权等待" : "无法保证互斥（关中断对多处理机无效）"}。`,
        formalWhy: `408 真题高频坑：问“哪些互斥方法违背让权等待”——软件四法 + TSL + Swap 全部违背！`,
        analogyBoundary: null,
        prompt: {
          question: `在「${cores} 核 CPU」系统中采用「${name}」实现互斥，下列判断正确的是？`,
          ungraded: true,
          choices: uniqueChoices(
            "os14-p",
            !mutexValid
              ? "互斥失败！关中断仅屏蔽本核，不适用于多处理机"
              : isIrq
                ? "单核可实现互斥，但属特权指令不能开放给用户进程"
                : "可保证多核互斥，但 while 自旋违背「让权等待」",
            `判断精准！${!mutexValid ? "多核下其他核心仍可同时访问共享变量，故关中断失效！" : isIrq ? "单核内核极短临界区可用关中断，但用户态严禁调用！" : `${name} 原子读改写保证多核互斥，但等待者忙等不让出 CPU！`}`,
            [
              {
                label: "既保证多核互斥，又完美满足「让权等待」",
                feedback: `硬件自旋锁（TSL/Swap）依赖 while 忙等，绝不满足让权等待；关中断在多核下更是连互斥都保不住！`,
              },
              {
                label: "互斥失败！仅适用于单处理机",
                feedback: `只有「开关中断法」不适用于多处理机；TestAndSet 与 Swap 借助硬件总线锁完全支持多核互斥！`,
              },
              {
                label: "可供用户态进程任意开关中断且零开销",
                feedback: `关中断属于最高级别特权指令，若开放给用户进程，一个死循环关中断就能让整个系统彻底宕机！`,
              },
            ],
          ),
        },
        sceneState: {
          headline: `步骤 3 · 三种硬件互斥法 408 必考属性对照`,
          formula: `关中断(单核/内核专用) | TSL & Swap(单多核皆可/用户可用/忙等不让权)`,
          cells: [
            { label: "开关中断", value: "仅单核内核", sub: "多核失效!", tone: isIrq ? "alert" : "muted" },
            { label: "TestAndSet", value: "多核互斥✓", sub: "自旋不让权✗", tone: instr === "tsl" ? "ok" : "normal" },
            { label: "Swap/XCHG", value: "多核互斥✓", sub: "自旋不让权✗", tone: instr === "swap" ? "ok" : "normal" },
            { label: "记录型信号量", value: "互斥+让权✓", sub: "block 释放CPU", tone: "active" },
          ],
          metrics: [
            { k: "当前原语", v: name.split(" ")[0] },
            { k: "核心架构", v: `${cores} 核` },
            { k: "互斥结果", v: mutexValid ? "通过" : "失效" },
            { k: "有限等待", v: isIrq ? "内核短用" : "不保证(随机抢)" },
          ],
          invariant: `硬件原语消除了检查与上锁之间的竞态窗口 · 代价是忙等耗能`,
        },
      },
    ];
  },
});

const LAB_15_PRODUCER_CONSUMER = makeLab({
  id: "os-lab-15",
  title: "生产者-消费者模型与双 P 颠倒死锁陷阱",
  subject: "OS",
  family: "os-sched-sync",
  difficulty: "408 操作系统必考 · 第 2 章",
  examLinkLabel: "三信号量 empty/full/mutex · 先同步 P 后互斥 P · 颠倒必死锁演示",
  knowledgeId: "os.sync.producer_consumer",
  prerequisites: ["记录型信号量 P/V", "死锁循环等待"],
  learningGoal:
    "调节缓冲区容量、初始满槽数与双 P 次序，亲眼见证“先 P(mutex) 再 P(empty)”如何在缓冲区满时引爆生产-消费双向死锁。",
  zeroIntro: {
    terms: ["同步信号量 empty / full", "互斥信号量 mutex=1", "先同步 P 后互斥 P 铁律"],
    prereq: "面包柜最多放 3 个面包：如果面包师先反锁柜门（P(mutex)），再发现柜子已满（P(empty)睡觉），顾客永远打不开门取面包，两人一起饿死！",
    whyUse: "408 第 45/46 题几乎年年考 PV 同步大题，写错两句 P 的先后顺序直接扣光同步分——必须刻入肌肉记忆！",
  },
  summaryKid:
    "正确口诀：先看有没有空位（P(empty)），有位子再锁柜门（P(mutex)）放面包！千万不能先反锁门再睡觉，否则没人能开门帮你腾空位！",
  summaryFormal:
    "实时演化有界缓冲区三信号量（empty, full, mutex），精准重现双 P 颠倒在满缓冲边界引发的持有并等待循环死锁，并验证双 V 次序可换性。",
  controls: [
    { id: "bufSize", label: "缓冲区总容量 N", kind: "range", min: 2, max: 5, step: 1, unit: "槽", defaultValue: 3 },
    { id: "initFull", label: "当前已有产品数 full（自动限≤N）", kind: "range", min: 0, max: 5, step: 1, unit: "件", defaultValue: 3 },
    {
      id: "pOrder",
      label: "生产者两个 P 操作先后顺序",
      kind: "select",
      options: [
        { value: "deadlock", label: "错误陷阱：先 P(mutex) 再 P(empty)" },
        { value: "safe", label: "标准安全：先 P(empty) 再 P(mutex)" },
      ],
      defaultValue: "deadlock",
    },
  ],
  buildSteps(inputs): LessonStep[] {
    const N = Number(inputs.bufSize ?? 3);
    const full0 = Math.min(N, Number(inputs.initFull ?? 3));
    const empty0 = N - full0;
    const pOrder = String(inputs.pOrder ?? "deadlock");
    const isSafe = pOrder === "safe";
    const isFullNow = empty0 === 0;
    const triggersDeadlockNow = !isSafe && isFullNow;

    // Simulate Producer attempting to produce 1 item, then Consumer attempting to consume 1 item
    let emptyAfter = empty0;
    let fullAfter = full0;
    let mutexAfter = 1;
    let prodStatus = "";
    let consStatus = "";

    if (triggersDeadlockNow) {
      // Producer: P(mutex) -> mutex=0; P(empty) -> empty=-1 (BLOCKED holding mutex!)
      // Consumer: P(full) -> full=full0-1; P(mutex) -> mutex=-1 (BLOCKED waiting mutex!)
      mutexAfter = -1;
      emptyAfter = -1;
      fullAfter = full0 - 1;
      prodStatus = "持 mutex 阻塞于 empty!";
      consStatus = "阻塞于 mutex!";
    } else if (isSafe && isFullNow) {
      // Producer: P(empty) -> empty=-1 (blocks WITHOUT holding mutex!).
      // Consumer: P(full)->full0-1, P(mutex)->0, take, V(mutex)->1, V(empty)->0 (wakes Producer!).
      // Producer resumes: P(mutex)->0, put, V(mutex)->1, V(full)->full0.
      mutexAfter = 1;
      emptyAfter = 0;
      fullAfter = full0;
      prodStatus = "空槽阻塞→被唤醒完成";
      consStatus = "畅通消费并唤醒生产者";
    } else {
      // Buffer not full: Producer succeeds (empty0-1, full0+1), then Consumer succeeds (back to empty0, full0)
      mutexAfter = 1;
      emptyAfter = empty0 - 1;
      fullAfter = full0 + 1;
      prodStatus = "成功放入 1 件产品";
      consStatus = isSafe ? "可随时安全消费" : "潜伏死锁(满时即爆!)";
    }

    return [
      {
        id: "os15-s0",
        index: 0,
        operatorCall: `os.sync.pcInit(N=${N}, empty=${empty0}, full=${full0}, mutex=1)`,
        focusLabel: `初始守恒：empty(${empty0}) + full(${full0}) = N(${N})，mutex = 1`,
        focusIds: ["pc-buf"],
        kidAction: `面包柜共有 ${N} 格，现在放了 ${full0} 个面包，剩 ${empty0} 个空位，柜门钥匙 mutex=1 在钩子上挂着！`,
        kidWhy: `empty 管“空位够不够”、full 管“面包够不够”、mutex 管“一次只许一个人伸手进柜子”！`,
        formalAction: `三信号量初值：empty=${empty0}（空槽数），full=${full0}（满槽数），mutex=1（缓冲区互斥锁）。当前缓冲区${isFullNow ? "已满（empty=0），正是检验双 P 顺序的高危边界！" : `尚有 ${empty0} 个空槽`}。`,
        formalWhy: `在无进程在临界区且无阻塞时，恒有 empty + full = N，mutex = 1。`,
        analogyBoundary: {
          whereItBreaks: "两句 P（先同步、后互斥）绝对不能交换，否则在满/空边界必死锁；但两句 V（V(mutex) 与 V(full)）可以交换顺序，绝不会引发死锁！",
          examTruth: "408 黄金铁律：所有并发同步题中，申请资源的「同步 P」必须写在「互斥 P(mutex)」之前！",
        },
        sceneState: {
          headline: `步骤 1 · 缓冲区 ${N} 槽初始状态与三信号量`,
          formula: `empty=${empty0} + full=${full0} = N(${N}) | mutex=1 | 策略=${isSafe ? "先P(empty)再P(mutex)" : "陷阱:先P(mutex)再P(empty)"}`,
          cells: Array.from({ length: N }, (_, i) => ({
            label: `槽位 #${i}`,
            value: i < full0 ? "满 (产品)" : "空槽",
            sub: i < full0 ? "占 full" : "占 empty",
            tone: i < full0 ? "accent" : "muted",
          })),
          metrics: [
            { k: "empty 初值", v: String(empty0) },
            { k: "full 初值", v: String(full0) },
            { k: "mutex 初值", v: "1" },
            { k: "当前状态", v: isFullNow ? "满槽高危边界!" : `余 ${empty0} 空槽` },
          ],
          invariant: `缓冲区守恒：空槽(${empty0}) + 满槽(${full0}) == 容量(${N})`,
        },
      },
      {
        id: "os15-s1",
        index: 1,
        operatorCall: `os.sync.pcStep(order="${pOrder}", empty=${empty0}, full=${full0})`,
        focusLabel: triggersDeadlockNow
          ? `死锁引爆！生产者抱锁眠于 empty=-1，消费者卡死于 mutex=-1！`
          : isSafe && isFullNow
            ? `安全脱险！生产者未持 mutex 即阻塞于 empty，消费者顺利取货将其唤醒！`
            : `生产者放入 1 件（empty=${emptyAfter}, full=${fullAfter}），${isSafe ? "全程无死锁隐患" : "警告：满槽时立刻死锁！"}`,
        focusIds: ["pc-trace"],
        kidAction: triggersDeadlockNow
          ? `完蛋！面包师先抢走柜门钥匙（mutex=0），扭头一看柜子满的（empty=-1）就抱着钥匙睡着了！顾客来拿面包却打不开门（mutex=-1），两人抱团死锁！`
          : isSafe && isFullNow
            ? `机智！面包师先看没空位（empty=-1），没拿钥匙就直接坐板凳等；顾客拿钥匙取走面包后还钥匙并喊醒面包师，完美闭环！`
            : `这次柜子还有空位所以暂时没撞墙，但${isSafe ? "顺序完全安全，就算满槽也能稳过！" : "请把「已有产品数 full」调满到 " + N + "，马上亲眼看它炸成死锁！"}`,
        kidWhy: `“手里握着别人唯一需要的钥匙去睡觉”就是死锁最直白的根源！`,
        formalAction: triggersDeadlockNow
          ? `死锁轨迹：① 生产者 P(mutex)→0 持锁；② 生产者 P(empty)→-1 阻塞（不释锁！）；③ 消费者 P(full)→${fullAfter}；④ 消费者 P(mutex)→-1 阻塞。双方构成循环等待死锁！`
          : isSafe && isFullNow
            ? `安全轨迹：① 生产者 P(empty)→-1 阻塞（mutex 仍为 1）；② 消费者 P(full)→P(mutex)→取货→V(mutex)→V(empty) 唤醒生产者；③ 生产者顺利完成放入。`
            : `生产者放入 1 件后 empty=${emptyAfter}、full=${fullAfter}、mutex=1；${isSafe ? "任意初值均无死锁" : "当 empty 耗尽为 0 时该颠倒代码必触发死锁"}。`,
        formalWhy: `同步 P 的阻塞条件依赖**对方进程**执行 V 才能解除，若在阻塞前先占住 mutex，就亲手把对方解救自己的通道封死了！`,
        analogyBoundary: null,
        sceneState: {
          headline: `步骤 2 · 生产者与消费者执行流检测（${triggersDeadlockNow ? "DEADLOCK!" : "运行态"}）`,
          formula: `结果：empty=${emptyAfter} | full=${fullAfter} | mutex=${mutexAfter}`,
          flow: [
            { id: "pc-p1", label: isSafe ? "P: P(empty)" : "P: P(mutex)", sub: isSafe ? (isFullNow ? "先阻塞(不持锁)" : "占空槽") : "先拿走钥匙!", tone: triggersDeadlockNow ? "alert" : "active" },
            { id: "pc-p2", label: isSafe ? "P: P(mutex)" : "P: P(empty)", sub: triggersDeadlockNow ? "抱锁睡死!" : "安全进临界区", tone: triggersDeadlockNow ? "alert" : "ok" },
            { id: "pc-c1", label: "C: P(full)", sub: `full→${fullAfter}`, tone: "active" },
            { id: "pc-c2", label: "C: P(mutex)", sub: triggersDeadlockNow ? "无钥匙卡死!" : "顺利取货唤醒", tone: triggersDeadlockNow ? "alert" : "ok" },
          ],
          metrics: [
            { k: "生产者状态", v: prodStatus.slice(0, 12) },
            { k: "消费者状态", v: consStatus.slice(0, 12) },
            { k: "当前 mutex", v: String(mutexAfter) },
            { k: "死锁判定", v: triggersDeadlockNow ? "已发生死锁!" : isSafe ? "绝无死锁" : "满槽即死锁" },
          ],
          invariant: triggersDeadlockNow
            ? `死锁成立：生产者持 mutex 等 empty，消费者隐式等生产者释放 mutex`
            : `先同步 P 后互斥 P 打破“持有并等待”，永不因满/空死锁`,
        },
      },
      {
        id: "os15-s2",
        index: 2,
        operatorCall: `exam.verifyPC(pOrder="${pOrder}", full=${full0}, N=${N})`,
        focusLabel: `随堂自测：判定当前代码与初值下的死锁命运与 V 操作可换性`,
        focusIds: ["pc-quiz"],
        kidAction: `背死这两句：两 P 互换必死锁，两 V 互换不死锁（但把 V(mutex) 放前面能早点还钥匙效率略高）！`,
        kidWhy: `V 操作永远不会导致自己阻塞睡觉，所以绝不可能把钥匙抱在怀里带进梦乡！`,
        formalAction: `当前设置 N=${N}、full=${full0}、顺序「${isSafe ? "先 P(empty) 再 P(mutex)" : "先 P(mutex) 再 P(empty)"}」：${triggersDeadlockNow ? "立即引发生产-消费死锁" : isSafe ? "完全安全，无论空满皆不死锁" : "本次虽暂未满槽，但属于潜伏死锁代码（一旦缓冲区满即刻死锁）"}。`,
        formalWhy: `408 变式题：若缓冲区容量 N=1（单缓冲），empty=1 与 full=0 本身就保证了生产与消费严格交替，此时可省略 mutex！`,
        analogyBoundary: null,
        prompt: {
          question: `容量 N=${N}、当前已有 ${full0} 件产品，生产者采用「${isSafe ? "先 P(empty) 再 P(mutex)" : "先 P(mutex) 再 P(empty)"}」随后消费者尝试取货，会发生什么？`,
          ungraded: true,
          choices: uniqueChoices(
            "os15-p",
            triggersDeadlockNow
              ? "立即死锁：生产者持 mutex 阻塞于 empty，消费者阻塞于 mutex"
              : isSafe
                ? "安全运行不死锁（满槽时生产者不持 mutex 阻塞，消费者可正常唤醒）"
                : "本次暂未死锁，但代码含死锁漏洞（一旦满槽即刻死锁）",
            `理解非常透彻！${triggersDeadlockNow ? "满槽时先 P(mutex) 再 P(empty) 直接锁死双方！" : isSafe ? "先同步 P 后互斥 P 是 408 唯一安全铁律！" : "因为目前还有空槽所以侥幸通过，只要 full 达到 N 立刻爆死锁！"}`,
            [
              {
                label: "立即死锁：生产者持 mutex 阻塞于 empty，消费者阻塞于 mutex",
                feedback: `核对一下当前是「安全顺序」还是「满槽+颠倒顺序」：只有颠倒顺序且缓冲区已满时才会立刻引爆死锁！`,
              },
              {
                label: "安全运行不死锁（无论缓冲区满不满都不会死锁）",
                feedback: `只要把 P(mutex) 写在了 P(empty) 之前，就绝不是安全代码——满槽时必然死锁！`,
              },
              {
                label: "两句 V 操作互换同样会导致死锁",
                feedback: `V 操作永不阻塞进程，因此 V(mutex) 与 V(full) 互换顺序不会导致死锁！`,
              },
            ],
          ),
        },
        sceneState: {
          headline: `步骤 3 · 生产者-消费者 408 大题标准模板与边界`,
          formula: `生产者：P(empty)→P(mutex)→放→V(mutex)→V(full) | 消费者对称`,
          cells: [
            { label: "双 P 顺序", value: "严禁互换", sub: "先同步后互斥", tone: isSafe ? "ok" : "alert" },
            { label: "双 V 顺序", value: "可以互换", sub: "永不引死锁", tone: "active" },
            { label: "N=1 特例", value: "可省 mutex", sub: "天然互斥交替", tone: "accent" },
            { label: "当前结果", value: triggersDeadlockNow ? "死锁!" : isSafe ? "安全✓" : "潜伏漏洞", sub: `full=${full0}/${N}`, tone: triggersDeadlockNow ? "alert" : isSafe ? "ok" : "accent" },
          ],
          metrics: [
            { k: "容量 N", v: `${N} 槽` },
            { k: "初始 empty/full", v: `${empty0} / ${full0}` },
            { k: "顺序类型", v: isSafe ? "安全顺序" : "颠倒陷阱" },
            { k: "当前判定", v: triggersDeadlockNow ? "已死锁" : isSafe ? "安全" : "高危" },
          ],
          invariant: `先 P(同步) 后 P(mutex) 是所有多资源 PV 同步题的第一防死锁铁律`,
        },
      },
    ];
  },
});

const LAB_16_READER_WRITER = makeLab({
  id: "os-lab-16",
  title: "读者-写者问题（读者优先 vs 读写公平防饥饿）",
  subject: "OS",
  family: "os-sched-sync",
  difficulty: "408 操作系统必考 · 第 2 章",
  examLinkLabel: "count 计数锁 mutex · 读写锁 rw · 排队锁 w 化解写者饥饿",
  knowledgeId: "os.sync.reader_writer",
  prerequisites: ["记录型信号量", "饥饿概念"],
  learningGoal:
    "切换“读者优先”与“读写公平”，调节写者到达后涌入的新读者人数，直观观测写者是否被持续插队饿死以及排队锁 w 的巧妙作用。",
  zeroIntro: {
    terms: ["读-读共享 / 读-写互斥 / 写-写互斥", "计数变量 count + mutex", "公平排队锁 w"],
    prereq: "博物馆看画：第一个进馆的读者锁住“禁止装修”牌子（rw），读者源源不断进来，装修工（写者）就永远进不了门；加一道统一排号闸机（w）就公平了！",
    whyUse: "408 PV 大题最经典模板之一！常变形为“独木桥过车”“南北向通行”“水果/展览馆”，加一把 w 锁防写者饥饿更是高频加分点！",
  },
  summaryKid:
    "读者优先时，只要屋里还有 1 个读者，新来的读者都能绕过门外等着的写者直接溜进去，写者惨遭饿死；加一把“先来后到闸机 w”，写者一排队，后面的新读者全得老实排在写者后面！",
  summaryFormal:
    "对比读者优先（rw+mutex）与读写公平（rw+mutex+w）两套信号量协议，量化写者 W1 到达后需等待的读者数量与阻塞队列顺序。",
  controls: [
    {
      id: "policy",
      label: "读者-写者调度策略",
      kind: "select",
      options: [
        { value: "reader_first", label: "读者优先（仅 rw + mutex）" },
        { value: "fair", label: "读写公平（增设排队锁 w=1）" },
      ],
      defaultValue: "reader_first",
    },
    { id: "rBatch", label: "W1 到达后陆续赶来的新读者数", kind: "range", min: 2, max: 5, step: 1, unit: "个", defaultValue: 3 },
  ],
  buildSteps(inputs): LessonStep[] {
    const policy = String(inputs.policy ?? "reader_first");
    const rBatch = Number(inputs.rBatch ?? 3);
    const isFair = policy === "fair";

    // Timeline: R1 enters at t=0 (duration 3). W1 arrives at t=1 (duration 3).
    // New readers R2..R_{rBatch+1} arrive at t=2,3,... each overlapping 2ms!
    const readersBeforeW = isFair ? 1 : 1 + rBatch;
    const wStart = isFair ? 3 : 3 + rBatch * 2;
    const wEnd = wStart + 3;
    const totalT = isFair ? wEnd + rBatch * 2 : wEnd;

    const bars = isFair
      ? [
          { label: "R1 在读", start: 0, end: 3, lane: 0, tone: "active" as const },
          { label: "W1 持w排队", start: 1, end: 3, lane: 1, tone: "accent" as const },
          { label: "W1 立刻写入!", start: 3, end: 6, lane: 1, tone: "ok" as const },
          { label: `R2..R${rBatch + 1} 被w拦住`, start: 2, end: 6, lane: 2, tone: "normal" as const },
          { label: `R2..R${rBatch + 1} 随后并发读`, start: 6, end: totalT, lane: 2, tone: "active" as const },
        ]
      : [
          { label: "R1 在读", start: 0, end: 3, lane: 0, tone: "active" as const },
          { label: `R2..R${rBatch + 1} 持续插队绕过W1!`, start: 2, end: wStart, lane: 2, tone: "alert" as const },
          { label: `W1 饥饿苦等 ${wStart - 1}ms!`, start: 1, end: wStart, lane: 1, tone: "alert" as const },
          { label: "W1 终于写", start: wStart, end: wEnd, lane: 1, tone: "ok" as const },
        ];

    return [
      {
        id: "os16-s0",
        index: 0,
        operatorCall: `os.sync.rwInit(policy="${policy}", newReaders=${rBatch})`,
        focusLabel: `理清三把锁分工：rw 管读写互斥、mutex 管 count 计数器、${isFair ? "w 管先来后到防饿" : "未设 w 导致写者易饿"}`,
        focusIds: ["rw-locks"],
        kidAction: `第一位读者 R1 进屋时把计数器 count 从 0 变成 1，顺手拿走了读写大锁 rw；随后写者 W1 赶到门外排队！${isFair ? "W1 先扣下闸机牌 w=0，后面赶来的 " + rBatch + " 位新读者全被闸机拦下！" : "因为没装闸机 w，后面 " + rBatch + " 位新读者一看屋里有人（count>0），绕开 W1 直接全挤进去了！"}`,
        kidWhy: `只有“首位读者”拿 rw、“末位读者”还 rw；只要 count 一直大于 0，读者优先下写者就永远抢不到 rw！`,
        formalAction: `变量分工：mutex=1 仅保护整型变量 count 的互斥增减；rw=1 实现读-写与写-写互斥；${isFair ? `排队锁 w=1 包裹写者全程与读者进入段，W1 到达即持 w 阻断后续 ${rBatch} 个新读者插队` : `无排队锁 w 时，新读者见 count>0 无需申请 rw 直接并发读，导致 W1 陷入写者饥饿`}。`,
        formalWhy: `408 高频问法：若去掉 mutex，两位读者同时执行 count++ 可能丢失更新或同时调用 P(rw) 造成自身阻塞死锁！`,
        analogyBoundary: {
          whereItBreaks: "很多同学误以为 mutex 是用来锁文件的——大错！真正互斥读写文件的是 rw，mutex 只保护短短两行 count++ / count-- 的原子性！",
          examTruth: "读写公平法（加排队锁 w）中，读者执行完 P(w) → 更新 count → 立刻 V(w)（不等读完才放 w），这样多读者依然可以并发读！",
        },
        sceneState: {
          headline: `步骤 1 · 读者-写者信号量分工与锁状态（${isFair ? "读写公平" : "读者优先"}）`,
          formula: `R1 在读(count=1, rw=0) → W1 到达 → 后续 ${rBatch} 名新读者抵达`,
          cells: [
            { label: "读写大锁 rw", value: "0 (R1持有)", sub: "首位拿·末位还", tone: "active" },
            { label: "计数锁 mutex", value: "1 (空闲)", sub: "仅保护 count", tone: "ok" },
            { label: "公平闸机 w", value: isFair ? "0 (W1持有)" : "未启用!", sub: isFair ? "拦住新读者" : "允许新读者插队", tone: isFair ? "accent" : "alert" },
            { label: "W1 前读者数", value: `${readersBeforeW} 人`, sub: isFair ? "仅等 R1" : `等 R1+新${rBatch}人!`, tone: isFair ? "ok" : "alert" },
          ],
          metrics: [
            { k: "当前策略", v: isFair ? "读写公平 (w)" : "读者优先" },
            { k: "写者饥饿?", v: isFair ? "已消除" : "严重饥饿风险!" },
            { k: "多读者并发?", v: "两种均支持" },
            { k: "W1 开始写入", v: `t = ${wStart} ms` },
          ],
          invariant: `任何时刻「在读数 > 0」与「在写数 > 0」必互斥 · 在写数 ≤ 1`,
        },
      },
      {
        id: "os16-s1",
        index: 1,
        operatorCall: `os.sync.rwTimeline(policy="${policy}", rBatch=${rBatch})`,
        focusLabel: `三泳道时序（R1 / W1 / 新读者群）：W1 等待 ${wStart - 1}ms 后于 t=${wStart} 开始写入`,
        focusIds: ["rw-gantt"],
        kidAction: isFair
          ? `看中轨道绿色块：R1 一出门（t=3），W1 马上进门开工，新来的 ${rBatch} 位读者老老实实等 W1 写完（t=6）再一起涌进去并发读！`
          : `看中轨道长红条：R1 刚走没关系，R2..R${rBatch + 1} 接力不断插队，W1 整整白等了 ${wStart - 1}ms 才摸到文件！`,
        kidWhy: `只要源源不断来新读者，读者优先下的 W1 就会被无限推迟直至饿死！`,
        formalAction: `在「${isFair ? "读写公平" : "读者优先"}」策略下，W1 之前共完成 ${readersBeforeW} 名读者，W1 等待时长 = ${wStart - 1}ms（于 t=${wStart} 获得 rw），随后${isFair ? `释放 w 与 rw，被阻塞在 w 上的 ${rBatch} 名读者依次通过并并发读取` : "完成写入"}。`,
        formalWhy: `注意读写公平法中读者是“P(w); P(mutex); if(count==0) P(rw); count++; V(mutex); V(w);”，V(w) 在读操作之前释放，绝不破坏读-读并发！`,
        analogyBoundary: null,
        sceneState: {
          headline: `步骤 2 · 读者-写者并发与排队时序图`,
          formula: `W1 前置读者=${readersBeforeW} 人 | W1 获锁时刻 t=${wStart} | W1 等待=${wStart - 1}ms`,
          bars,
          maxTime: totalT,
          metrics: [
            { k: "W1 前读者数", v: `${readersBeforeW} 人` },
            { k: "W1 阻塞时长", v: `${wStart - 1} ms` },
            { k: "新读者被拦?", v: isFair ? `是 (${rBatch}人等w)` : "否 (全插队)" },
            { k: "总完工时刻", v: `t = ${totalT} ms` },
          ],
          invariant: `w 锁实现“写者一旦请求，后续读者一律排在写者之后”的先来先服务公平性`,
        },
      },
      {
        id: "os16-s2",
        index: 2,
        operatorCall: `exam.verifyRW(policy="${policy}", readersBeforeW=${readersBeforeW})`,
        focusLabel: `随堂自测：判断 W1 真正开始写入前一共放行了多少名读者`,
        focusIds: ["rw-quiz"],
        kidAction: `数一数：R1 本来就在屋里肯定要等它读完；后面新来的 ${rBatch} 位读者，${isFair ? "全被公平锁 w 挡在 W1 后面" : "全靠读者优先插队抢在了 W1 前面"}！`,
        kidWhy: `一眼识别题目有没有加排队信号量 w，就知道写者会不会被后续读者插队！`,
        formalAction: `当前参数下，W1 开始写入前共运行了 ${readersBeforeW} 名读者；其中 mutex 仅保护 count，rw 保护文件互斥，${isFair ? "w 保证读写公平无饥饿" : "未加 w 存在写者饥饿"}。`,
        formalWhy: `408 迁移高频题：“过独木桥”（同向多车并行、异向互斥）本质就是双边对称的读者-写者问题！`,
        analogyBoundary: null,
        prompt: {
          question: `R1 正在读文件时写者 W1 到达，随后又有 ${rBatch} 名新读者陆续到达。在「${isFair ? "读写公平（含排队锁 w）" : "读者优先（无排队锁 w）"}」下，W1 开始写入前共有几名读者进入阅读？`,
          ungraded: true,
          choices: uniqueChoices(
            "os16-p",
            `${readersBeforeW} 名（${isFair ? "仅 R1，新读者被 w 拦在 W1 之后" : `R1 及全部 ${rBatch} 名新读者均抢在 W1 之前`}）`,
            `非常准确！${isFair ? "W1 持有排队锁 w 阻止了后续读者插队，R1 一结束 W1 立即执行！" : "读者优先允许后续读者绕过等待的写者继续并发，导致 W1 饥饿！"}`,
            [
              {
                label: `${isFair ? 1 + rBatch : 1} 名（${isFair ? "所有新读者仍抢在 W1 前" : "仅 R1，新读者被拦住"}）`,
                feedback: `把「读者优先」和「读写公平（加 w）」搞反啦，核对当前选中的调度策略！`,
              },
              {
                label: `0 名（W1 直接抢占中断正在读的 R1）`,
                feedback: `正在读的 R1 持有互斥锁 rw，绝不会被后来的写者强行踢出去！`,
              },
            ],
          ),
        },
        sceneState: {
          headline: `步骤 3 · 读者-写者 408 变式与三锁速记卡`,
          formula: `mutex 护 count | rw 护文件 | w 防写者饥饿（且读者读前就 V(w)）`,
          cells: [
            { label: "读-读关系", value: "允许并发", sub: "count > 1 可行", tone: "ok" },
            { label: "读-写关系", value: "严格互斥", sub: "由 rw 保障", tone: "active" },
            { label: "写-写关系", value: "严格互斥", sub: "由 rw 保障", tone: "active" },
            { label: "公平改进", value: "加锁 w=1", sub: "读写公平防饿", tone: isFair ? "ok" : "accent" },
          ],
          metrics: [
            { k: "当前策略", v: isFair ? "读写公平" : "读者优先" },
            { k: "W1 前读者", v: `${readersBeforeW} 名` },
            { k: "经典变形题", v: "独木桥/展览馆" },
            { k: "是否允许饿死", v: isFair ? "否" : "写者可能饥饿" },
          ],
          invariant: `首位读者加 rw、末位读者放 rw；加排队锁 w 既保公平又不降读并发`,
        },
      },
    ];
  },
});

const LAB_17_PHILOSOPHERS = makeLab({
  id: "os-lab-17",
  title: "哲学家进餐问题与三种防死锁策略对比",
  subject: "OS",
  family: "os-sched-sync",
  difficulty: "408 操作系统核心 · 第 2 章",
  examLinkLabel: "死锁四条件精准破坏 · 限制 N-1 / 奇偶逆序 / 原子取双筷",
  knowledgeId: "os.sync.philosophers",
  prerequisites: ["死锁四个必要条件", "互斥信号量数组"],
  learningGoal:
    "调节哲学家人数 N 与取筷策略，直观观察 N 人同时拿左筷如何瞬间成环死锁，以及三种经典解法各自破坏了哪一条死锁条件与最大并发进餐数。",
  zeroIntro: {
    terms: ["循环等待死锁环", "限制最多 N-1 人入座", "奇偶逆序取筷 / 原子取双筷"],
    prereq: "5 人围圆桌、每人间 1 根筷子：如果 5 人同时拿起左手筷子，人人都在等右手那根，谁也吃不到一口饭！",
    whyUse: "408 极爱把哲学家进餐和“死锁四个必要条件”结合考察：每种方案破坏了哪条条件？最多几人能同时吃？",
  },
  summaryKid:
    "大家同时伸左手拿筷子就会兜成一个死圈！破解三招：① 最多放 N-1 人上桌（总有 1 人凑齐一双）；② 奇数先右偶数先左（拆掉圆环）；③ 进屋用 mutex 一次拿齐两根再撒手！",
  summaryFormal:
    "仿真 N 名哲学家并发争抢 N 根临界筷子的状态机，映射三种防死锁算法所破坏的死锁必要条件与最大并发度 ⌊N/2⌋。",
  controls: [
    {
      id: "strategy",
      label: "取筷并发策略",
      kind: "select",
      options: [
        { value: "naive", label: "朴素策略：全员先左后右（死锁陷阱！）" },
        { value: "limit", label: "策略①：最多允许 N-1 人同时拿筷" },
        { value: "odd_even", label: "策略②：偶数先左、奇数先右（破坏成环）" },
        { value: "atomic", label: "策略③：mutex 原子同时拿两根筷子" },
      ],
      defaultValue: "naive",
    },
    { id: "n", label: "圆桌哲学家人数 N（同筷子数）", kind: "range", min: 3, max: 6, step: 1, unit: "人", defaultValue: 5 },
  ],
  buildSteps(inputs): LessonStep[] {
    const strategy = String(inputs.strategy ?? "naive");
    const n = Number(inputs.n ?? 5);
    const maxEat = Math.floor(n / 2);

    const cfg: Record<
      string,
      {
        name: string;
        deadlock: boolean;
        brokenCond: string;
        concurrentEat: number;
        explain: string;
        code: string;
      }
    > = {
      naive: {
        name: "朴素先左后右",
        deadlock: true,
        brokenCond: "未破坏任何条件（全员死锁！）",
        concurrentEat: 0,
        explain: `全部 ${n} 位哲学家同时拿起左手第 i 根筷子，${n} 根筷子瞬间全被占光，每个人都在死等右手第 (i+1)%${n} 根，构成长度为 ${n} 的死锁环！`,
        code: "P(chop[i]); P(chop[(i+1)%N]);",
      },
      limit: {
        name: `最多 ${n - 1} 人同时拿筷`,
        deadlock: false,
        brokenCond: "破坏「循环等待」（抽屉原理必有一双）",
        concurrentEat: maxEat,
        explain: `设置 room=${n - 1} 信号量，至多 ${n - 1} 人同时拿起第 1 根筷子，桌面上至少还剩 1 根自由筷子，由抽屉原理必有至少 1 人能拿齐双筷开吃！`,
        code: `P(room=${n - 1}); P(chop[i]); P(chop[(i+1)%N]);`,
      },
      odd_even: {
        name: "奇偶逆序拿筷（顺序资源分配）",
        deadlock: false,
        brokenCond: "破坏「循环等待」（不存在单向闭环）",
        concurrentEat: maxEat,
        explain: `偶数号先拿左再拿右，奇数号先拿右再拿左，使相邻两人竞争同一根筷子，彻底打破头尾相接的环形等待，最多 ${maxEat} 人同时进餐！`,
        code: "if(i%2==0){P(L);P(R);} else {P(R);P(L);}",
      },
      atomic: {
        name: "mutex 保护原子拿双筷",
        deadlock: false,
        brokenCond: "破坏「请求并保持」（要么全拿要么不拿）",
        concurrentEat: maxEat,
        explain: `用 mutex=1 仅包裹“拿左筷+拿右筷”两步（拿到后立刻 V(mutex) 再慢慢吃饭！），杜绝“拿了 1 根又被抢走另一根”的半持有僵局，最多仍可 ${maxEat} 人并发进餐！`,
        code: "P(mutex); P(L); P(R); V(mutex); eat();",
      },
    };
    const sp = cfg[strategy] ?? cfg.naive;

    return [
      {
        id: "os17-s0",
        index: 0,
        operatorCall: `os.sync.philosophers(n=${n}, strategy="${strategy}")`,
        focusLabel: `${n} 人同步取筷结果：${sp.deadlock ? "全员死锁（0 人能吃）！" : `安全无死锁，最大并发进餐 = ⌊${n}/2⌋ = ${maxEat} 人`}`,
        focusIds: ["phil-table"],
        kidAction: sp.explain,
        kidWhy: sp.deadlock
          ? `只要形成“你等我、我等他、他又等你”的封闭圆圈，没有任何外部打破者，大家就会饿死在餐桌上！`
          : `最多能同时吃上饭的人数是 ⌊${n}/2⌋ = ${maxEat} 人（因为每人必须独占 2 根筷子）！`,
        formalAction: `策略「${sp.name}」（N=${n}）：${sp.code}。死锁检测=${sp.deadlock ? "存在循环等待死锁" : `无死锁（${sp.brokenCond}）`}，最大并行进餐哲学家数 = ${sp.concurrentEat}。`,
        formalWhy: `死锁四大必要条件：互斥、不可剥夺、请求并保持、循环等待；由于筷子天然互斥且不可强抢，防死锁只能破坏后两条！`,
        analogyBoundary: {
          whereItBreaks: "策略③的 mutex 只能包住「拿两根筷子」这两句，绝不能包住「eat() 吃饭全程」——否则同一时刻只能 1 人吃饭，并发度从 ⌊N/2⌋ 暴跌到 1！",
          examTruth: "三种有效解法在最理想交错下均可达到理论最大并发度 ⌊N/2⌋；其中原子取双筷破坏“请求并保持”，奇偶/限人破坏“循环等待”。",
        },
        sceneState: {
          headline: `步骤 1 · ${n} 位哲学家圆桌争筷快照（${sp.name}）`,
          formula: `${sp.code} → ${sp.deadlock ? "全员卡死!" : `并发进餐上限 = ${maxEat} 人`}`,
          cells: Array.from({ length: n }, (_, i) => {
            if (sp.deadlock) {
              return { label: `P${i}`, value: `持筷${i}`, sub: `死等筷${(i + 1) % n}!`, tone: "alert" as const };
            }
            const eating = i % 2 === 0 && i + 1 < n;
            return {
              label: `P${i}`,
              value: eating ? "双筷进餐!" : strategy === "limit" && i === n - 1 ? "候座(room)" : "安全等待",
              sub: eating ? `持#${i},#${(i + 1) % n}` : "无死锁环",
              tone: eating ? ("ok" as const) : ("normal" as const),
            };
          }),
          metrics: [
            { k: "哲学家/筷子", v: `${n} 人 / ${n} 根` },
            { k: "是否死锁", v: sp.deadlock ? "必然死锁!" : "无死锁 ✓" },
            { k: "并发进餐上限", v: `${sp.concurrentEat} 人` },
            { k: "破坏条件", v: sp.deadlock ? "无" : strategy === "atomic" ? "请求并保持" : "循环等待" },
          ],
          invariant: `任意时刻进餐人数 ≤ ⌊N/2⌋ = ${maxEat} · 互斥锁绝不包裹整个进餐过程`,
        },
      },
      {
        id: "os17-s1",
        index: 1,
        operatorCall: `os.sync.deadlockCondCheck(strategy="${strategy}")`,
        focusLabel: `映射死锁四大必要条件：${sp.brokenCond}`,
        focusIds: ["phil-cond"],
        kidAction: `检查死锁四把锁扣：筷子不能两人合用（互斥）、不能硬抢（不剥夺），所以我们专挑“占着一个还想要另一个”或“手拉手围成圈”下手剪断！`,
        kidWhy: `四条必要条件只要剪断任意 1 条，死锁就绝对不可能发生！`,
        formalAction: `四条件核验：互斥(恒成立)、不剥夺(恒成立)、请求并保持(${strategy === "atomic" ? "已破坏✓" : "成立"})、循环等待(${strategy === "limit" || strategy === "odd_even" ? "已破坏✓" : "成立"})。`,
        formalWhy: `408 真题常考变体：资源按编号递增申请（本质即奇偶/最小号优先）破坏“循环等待”，一次性申请全部资源（AND 型信号量）破坏“请求并保持”。`,
        analogyBoundary: null,
        sceneState: {
          headline: `步骤 2 · 死锁四大必要条件破坏判定`,
          formula: `当前方案：${sp.brokenCond}`,
          cells: [
            { label: "1. 互斥条件", value: "仍成立", sub: "筷子天然独占", tone: "normal" },
            { label: "2. 不可剥夺", value: "仍成立", sub: "不强抢他人筷", tone: "normal" },
            { label: "3. 请求并保持", value: strategy === "atomic" ? "已破坏 ✓" : "仍成立", sub: strategy === "atomic" ? "mutex原子取双筷" : "可持单筷等待", tone: strategy === "atomic" ? "ok" : "accent" },
            { label: "4. 循环等待", value: strategy === "limit" || strategy === "odd_even" ? "已破坏 ✓" : "仍成立", sub: strategy === "naive" ? "形成 N 元闭环!" : "无等待环路", tone: strategy === "limit" || strategy === "odd_even" ? "ok" : strategy === "naive" ? "alert" : "normal" },
          ],
          metrics: [
            { k: "死锁预防结论", v: sp.deadlock ? "失败 (会死锁)" : "成功预防 ✓" },
            { k: "最大并发进餐", v: `${sp.concurrentEat} 人` },
            { k: "每筷信号量初值", v: "chop[i] = 1" },
            { k: "扩展锁", v: strategy === "limit" ? `room=${n - 1}` : strategy === "atomic" ? "mutex=1" : "无需额外锁" },
          ],
          invariant: `四条件缺一不可 · 破坏请求并保持或循环等待即可根除死锁`,
        },
      },
      {
        id: "os17-s2",
        index: 2,
        operatorCall: `exam.verifyPhilosophers(n=${n}, strategy="${strategy}", maxEat=${sp.concurrentEat})`,
        focusLabel: `随堂自测：确认 ${n} 位哲学家在「${sp.name}」下的死锁情况与并发进餐上限`,
        focusIds: ["phil-quiz"],
        kidAction: `算一下 ${n} 根筷子配成一双一双，最多能凑出 ⌊${n}/2⌋ = ${maxEat} 双！除非用了朴素死锁法变 0 人！`,
        kidWhy: `把人数 N、策略是否死锁、并发上限 ⌊N/2⌋ 三个数字一并核对，绝对万无一失！`,
        formalAction: `N=${n} 时采用「${sp.name}」，${sp.deadlock ? "全员同步拿左筷时必发生死锁（0 人能吃）" : `可彻底防止死锁，且最多允许 ⌊${n}/2⌋ = ${maxEat} 人同时进餐`}。`,
        formalWhy: `注意 AND 型信号量 Swait(chop[i], chop[(i+1)%N]) 在语义上等价于策略③原子同时拿双筷。`,
        analogyBoundary: null,
        prompt: {
          question: `${n} 位哲学家围桌进餐，采用「${sp.name}」策略，是否会发生死锁？最多允许几位哲学家同时进餐？`,
          ungraded: true,
          choices: uniqueChoices(
            "os17-p",
            sp.deadlock
              ? `会发生死锁（同步拿左筷时 0 人能吃）`
              : `不会死锁，最多允许 ${maxEat} 人同时进餐`,
            `完全正确！${sp.deadlock ? `全员同取左筷即成 ${n} 元循环等待死锁环！` : `${sp.brokenCond}，且 ${n} 根筷子最多同时满足 ⌊${n}/2⌋ = ${maxEat} 人！`}`,
            [
              {
                label: `不会死锁，最多允许 ${n - 1} 人同时进餐`,
                feedback: `别把 room=${n - 1} 的「入座上限」和「同时进餐上限」混为一谈！每人吃必须占 2 根筷子，故最多同时吃 ⌊${n}/2⌋ = ${maxEat} 人！`,
              },
              {
                label: `不会死锁，最多允许 1 人同时进餐`,
                feedback: `只有把 mutex 错误地包住整个吃饭过程才会跌成 1 人；正确写法下不相邻哲学家可并发进餐！`,
              },
              {
                label: `会发生死锁（同步拿左筷时 0 人能吃）`,
                feedback: `当前采用的是防死锁改进策略「${sp.name}」，已经破坏了死锁必要条件不会死锁哦！`,
              },
            ],
          ),
        },
        sceneState: {
          headline: `步骤 3 · 三种哲学家防死锁策略横向总结`,
          formula: `并发上限恒为 ⌊${n}/2⌋ = ${maxEat} 人 | 绝不让 mutex 包裹吃饭全程`,
          cells: [
            { label: "朴素先左后右", value: "死锁!", sub: "N元循环等待", tone: strategy === "naive" ? "alert" : "muted" },
            { label: `限 ${n - 1} 人入座`, value: "无死锁 ✓", sub: "抽屉原理破环", tone: strategy === "limit" ? "ok" : "normal" },
            { label: "奇偶逆序", value: "无死锁 ✓", sub: "无额外信号量", tone: strategy === "odd_even" ? "ok" : "normal" },
            { label: "mutex 拿双筷", value: "无死锁 ✓", sub: "破请求并保持", tone: strategy === "atomic" ? "ok" : "normal" },
          ],
          metrics: [
            { k: "总人数 N", v: `${n} 人` },
            { k: "理论并发上限", v: `${maxEat} 人` },
            { k: "当前状态", v: sp.deadlock ? "死锁" : "安全" },
            { k: "AND 型信号量", v: "等价策略③" },
          ],
          invariant: `资源互斥不可抢占时，破“请求并保持”或“循环等待”是防死锁核心`,
        },
      },
    ];
  },
});

const LAB_18_MONITOR = makeLab({
  id: "os-lab-18",
  title: "管程（Monitor）条件变量与 signal 无记忆特性",
  subject: "OS",
  family: "os-sched-sync",
  difficulty: "408 操作系统重难 · 第 2 章",
  examLinkLabel: "管程自动互斥 · 条件变量无计数值 · 空队列 signal 丢失 vs 信号量 V",
  knowledgeId: "os.sync.monitor",
  prerequisites: ["记录型信号量 P/V", "抽象数据类型封装"],
  learningGoal:
    "调节条件变量队列等待人数、调用操作（wait / signal）与语义（Hoare / Mesa），彻底分清管程条件变量与信号量的本质差异。",
  zeroIntro: {
    terms: ["管程（Monitor，编译器自动保证互斥）", "条件变量 x.wait() / x.signal()", "无记忆信号 vs 信号量计数值"],
    prereq: "管程像自带门禁的单人录音棚（每次只放 1 人进门，不用手写 mutex）；条件变量像屋里的广播喇叭——如果休息室没人，你喊破嗓子也不会存下来！",
    whyUse: "408 高频概念辨析杀手题：“管程中条件变量的 signal() 与信号量 V() 有何根本区别？”——答案就在无计数值、空队列无效！",
  },
  summaryKid:
    "信号量 V() 像往储蓄罐投币，没人等也会把 +1 存着；管程 x.signal() 像对着空屋喊“醒醒”，屋里没睡觉的人就白喊一声啥也不存，而 x.wait() 一喊必睡！",
  summaryFormal:
    "对比管程条件变量（无整型计数、空队列 signal 为空操作、wait 必阻塞）与信号量（有整型值、V 必增 1），并演示 Hoare 与 Mesa 唤醒调度差异。",
  controls: [
    {
      id: "op",
      label: "管程内当前进程执行的操作",
      kind: "select",
      options: [
        { value: "signal", label: "执行 x.signal()（对比 V(S)）" },
        { value: "wait", label: "执行 x.wait()（对比 P(S)）" },
      ],
      defaultValue: "signal",
    },
    { id: "waiters", label: "执行前条件变量 x 队列等待人数", kind: "range", min: 0, max: 3, step: 1, unit: "人", defaultValue: 0 },
    {
      id: "sigType",
      label: "唤醒后控制权移交语义",
      kind: "select",
      options: [
        { value: "hoare", label: "Hoare 语义（发信号者立刻让权）" },
        { value: "mesa", label: "Mesa 语义（发信号者续跑，唤醒者用 while 重检）" },
      ],
      defaultValue: "hoare",
    },
  ],
  buildSteps(inputs): LessonStep[] {
    const op = String(inputs.op ?? "signal");
    const waiters = Number(inputs.waiters ?? 0);
    const sigType = String(inputs.sigType ?? "hoare");
    const isSignal = op === "signal";
    const isHoare = sigType === "hoare";

    const nextWaiters = isSignal ? Math.max(0, waiters - 1) : waiters + 1;
    const lostSignal = isSignal && waiters === 0;
    const activeAfter = !isSignal
      ? "释放管程锁 → 入口队列进人"
      : lostSignal
        ? "当前进程继续运行（无事发生!）"
        : isHoare
          ? "被唤醒者立刻接管（原者入紧急队列）"
          : "当前进程继续跑完（被唤醒者入入口队列）";

    return [
      {
        id: "os18-s0",
        index: 0,
        operatorCall: `os.monitor.inspect(active="P_cur", xQueue=${waiters})`,
        focusLabel: `管程单活不变式：任意时刻至多 1 个进程在管程内活跃（互斥由编译器自动保证）`,
        focusIds: ["mon-arch"],
        kidAction: `录音棚（管程）大门自带智能门禁，不用程序员手写 P(mutex)/V(mutex)！现在 P_cur 正在棚内干活，条件变量 x 的休息室里坐着 ${waiters} 位打盹的进程！`,
        kidWhy: `把共享数据和所有操作封装进管程，把容易写死锁的互斥锁交给编译器自动插桩，这就是管程诞生的初衷！`,
        formalAction: `管程由四部分组成：① 局部共享数据；② 操作数据的过程；③ 初始化代码；④ 管程名字。编译器保证每次仅允许 1 个进程进入管程（其余排在入口队列）；条件变量 x 仅包含等待队列（无整型计数值）。`,
        formalWhy: `408 必背考点：管程的互斥特性是由**编译器**负责实现的，进程对共享数据只能通过管程提供的过程间接访问！`,
        analogyBoundary: {
          whereItBreaks: "条件变量 x 绝不是信号量！信号量有整型值 S.value，队列空时 V(S) 仍使 S++ 记下一次可用额度；条件变量没有计数值，队列空时 x.signal() 彻底不做任何事！",
          examTruth: "另一大区别：P(S) 在 S>0 时直接通过不阻塞，而 x.wait() 无条件将调用进程阻塞挂入 x 队列并释放管程互斥权！",
        },
        sceneState: {
          headline: `步骤 1 · 管程内部结构与单活互斥不变式`,
          formula: `管程内活跃进程数 ≤ 1（编译器自动保障） | x 条件队列当前=${waiters} 人`,
          flow: [
            { id: "mo-ent", label: "入口等待队列", sub: "等管程互斥权", tone: "normal" },
            { id: "mo-act", label: "管程活跃区 (≤1)", sub: "P_cur 正在执行", tone: "ok" },
            { id: "mo-xq", label: `条件变量 x 队列`, sub: `现有 ${waiters} 人等待`, tone: waiters > 0 ? "accent" : "muted" },
            { id: "mo-urg", label: "紧急队列", sub: isHoare ? "Hoare 暂存唤醒者" : "Mesa 不使用", tone: "active" },
          ],
          metrics: [
            { k: "互斥实现者", v: "编译器自动实现" },
            { k: "条件变量计数值", v: "无! (纯队列)" },
            { k: "x 队列原人数", v: `${waiters} 人` },
            { k: "语义模型", v: isHoare ? "Hoare (if)" : "Mesa (while)" },
          ],
          invariant: `管程内活跃进程数恒 ≤ 1 · 条件变量仅做同步阻塞/唤醒，无计数记忆`,
        },
      },
      {
        id: "os18-s1",
        index: 1,
        operatorCall: `os.monitor.${op}(xQueue=${waiters}, semantic="${sigType}")`,
        focusLabel: lostSignal
          ? `空队列调用 x.signal()：信号彻底丢失，x 队列仍为 0，无任何记忆！`
          : isSignal
            ? `唤醒 x 队列队首！队列 ${waiters}→${nextWaiters}，控制权：${isHoare ? "Hoare 立刻移交" : "Mesa 发者续跑"}`
            : `调用 x.wait() 无条件阻塞！队列 ${waiters}→${nextWaiters}，同时自动释放管程锁`,
        focusIds: ["mon-op"],
        kidAction: lostSignal
          ? `P_cur 对着空荡荡的休息室（0 人）喊了一声 x.signal()——声音飘散在空气里什么都没留下来！如果换成信号量 V(S)，储蓄罐早就 +1 存好了！`
          : isSignal
            ? `P_cur 喊了一声 x.signal()，叫醒了休息室第 1 位同学（剩 ${nextWaiters} 人）！${isHoare ? "Hoare 规则下 P_cur 立刻退进紧急队列让被叫醒的人先干！" : "Mesa 规则下 P_cur 继续干完再出门，被叫醒的人进门后得用 while 重新检查条件还在不在！"}`
            : `P_cur 喊了一声 x.wait()，不管三七二十一立刻去 x 休息室睡觉（排队变 ${nextWaiters} 人），并把录音棚大门钥匙自动交出去让别人进！`,
        kidWhy: `分清「无记忆 signal」和「必阻塞 wait」，就彻底打通了管程和信号量之间最难考的鸿沟！`,
        formalAction: lostSignal
          ? `执行 x.signal() 时因 x 等待队列为空（0 人），该操作退化为空操作（No-op），不记录任何历史信号；P_cur 继续在管程内执行。`
          : isSignal
            ? `执行 x.signal() 唤醒 x 队首 1 个进程（等待人数 ${waiters}→${nextWaiters}）。${isHoare ? "Hoare 语义：为保活跃数≤1，P_cur 挂入紧急队列，被唤醒进程立即获得管程执行权（可用 if 判断条件）。" : "Mesa 语义：P_cur 保持执行直到退出/wait，被唤醒进程转入入口队列竞争（条件可能已被篡改，故必须写 while(!cond) x.wait()！）。"}`
            : `执行 x.wait() 无条件将 P_cur 挂入 x 等待队列（${waiters}→${nextWaiters}），同时自动释放管程互斥权，允许入口队列或紧急队列进程进入。`,
        formalWhy: `Java 的 synchronized + wait()/notify() 与 POSIX pthread_cond 均采用 Mesa 语义，因此工程中永远要求用 while 包裹 wait()！`,
        analogyBoundary: null,
        sceneState: {
          headline: `步骤 2 · 执行 x.${op}() 后的精确状态变化`,
          formula: `x 队列：${waiters} → ${nextWaiters} | 对比信号量：${isSignal ? "V(S) 必使 S+1" : "P(S) 仅 S<0 才阻塞"}`,
          cells: [
            { label: "执行操作", value: `x.${op}()`, sub: isSignal ? "条件唤醒" : "条件阻塞", tone: "active" },
            { label: "x 队列变化", value: `${waiters} → ${nextWaiters}`, sub: lostSignal ? "空队列无记忆!" : "队列已更新", tone: lostSignal ? "alert" : "ok" },
            { label: "管程活跃权", value: lostSignal ? "P_cur 续跑" : isSignal ? (isHoare ? "移交唤醒者" : "P_cur 续跑") : "释放锁让出", sub: activeAfter.slice(0, 12), tone: "accent" },
            { label: "信号量对比", value: isSignal ? "V 必存 +1" : "P 有余不阻", sub: "本质截然不同!", tone: "normal" },
          ],
          metrics: [
            { k: "是否丢失信号?", v: lostSignal ? "是 (无记忆!)" : "否" },
            { k: "调用者阻塞?", v: !isSignal ? "必阻塞" : isHoare && !lostSignal ? "暂入紧急队列" : "不阻塞" },
            { k: "判断条件语句", v: isHoare ? "if 即可" : "必须 while!" },
            { k: "活跃不变式", v: "始终 ≤ 1" },
          ],
          invariant: `x.signal() 对空队列无效（无记忆） · x.wait() 必阻塞且释放管程锁`,
        },
      },
      {
        id: "os18-s2",
        index: 2,
        operatorCall: `exam.verifyMonitor(op="${op}", waiters=${waiters}, sigType="${sigType}")`,
        focusLabel: `随堂自测：检验当前操作「x.${op}()」在队列=${waiters} 人时的准确结果`,
        focusIds: ["mon-quiz"],
        kidAction: `抓牢两条铁律：条件变量没计数器（空队列 signal 啥也不干），wait 永远必睡觉！`,
        kidWhy: `408 出题人最爱把“x.signal() 会像 V(S) 一样让内部变量加 1”写成干扰选项，一抓一个准！`,
        formalAction: `在 x 等待队列原为 ${waiters} 人、采用 ${isHoare ? "Hoare" : "Mesa"} 语义时执行 x.${op}()：队列人数变为 ${nextWaiters}，${activeAfter}。`,
        formalWhy: `记忆对比表：信号量 P 可能不阻塞、V 必改变计数值；条件变量 wait 必阻塞、signal 在空队列时不产生任何效果！`,
        analogyBoundary: null,
        prompt: {
          question: `管程条件变量 x 等待队列当前有 ${waiters} 个进程，在「${isHoare ? "Hoare" : "Mesa"}」语义下执行 x.${op}() 后，下列哪项正确？`,
          ungraded: true,
          choices: uniqueChoices(
            "os18-p",
            lostSignal
              ? "空操作（信号无记忆直接丢失），队列仍为 0，当前进程继续运行"
              : isSignal
                ? `唤醒 1 个进程（队列剩 ${nextWaiters}），${isHoare ? "当前进程立刻让权给被唤醒者" : "当前进程继续运行，唤醒者恢复时须用 while 重检"}`
                : `当前进程无条件阻塞入队（队列变 ${nextWaiters}），并释放管程互斥权`,
            `太透彻了！${lostSignal ? "条件变量没有计数值，空队列调用 signal 不会保存额度！" : isSignal ? `${isHoare ? "Hoare 语义立刻移交执行权保障条件仍成立" : "Mesa 语义发信号者续跑，唤醒者必须 while 重检"}！` : "x.wait() 总是阻塞调用者并释放管程锁！"}`,
            [
              {
                label: `将条件变量 x 内部计数值加 1 保存，供后续 wait 直接通过`,
                feedback: `踩中 408 头号坑啦！条件变量没有计数值，绝不会像信号量 V(S) 那样把信号存起来！`,
              },
              {
                label: `唤醒 1 个进程且让两个进程同时在管程内并发运行`,
                feedback: `严重违背管程核心不变式：任意时刻管程内部至多只允许 1 个活跃进程！`,
              },
              {
                label: `因资源尚有余量，当前进程不阻塞直接越过 x.wait()`,
                feedback: `那是信号量 P(S) 在 S>0 时的行为！管程的 x.wait() 无条件使当前进程阻塞！`,
              },
            ],
          ),
        },
        sceneState: {
          headline: `步骤 3 · 管程条件变量 vs 信号量 408 终极对照`,
          formula: `信号量：有值(P可不阻/V必存+1) | 条件变量：无值(wait必阻/空signal无效)`,
          cells: [
            { label: "x.wait()", value: "必阻塞", sub: "并释管程锁", tone: !isSignal ? "accent" : "normal" },
            { label: "空队 x.signal()", value: "完全无效", sub: "无记忆不累加", tone: lostSignal ? "alert" : "normal" },
            { label: "Hoare 唤醒", value: "立刻让权", sub: "原者入紧急队列", tone: isHoare ? "ok" : "muted" },
            { label: "Mesa 唤醒", value: "续跑+while", sub: "Java/POSIX 标准", tone: !isHoare ? "ok" : "muted" },
          ],
          metrics: [
            { k: "本次操作", v: `x.${op}()` },
            { k: "队列结果", v: `${waiters} → ${nextWaiters}` },
            { k: "互斥保障", v: "编译器自动" },
            { k: "满足让权等待?", v: "是 (wait 阻塞)" },
          ],
          invariant: `管程用高级语言抽象隐藏互斥锁，以条件变量提供清晰结构化同步`,
        },
      },
    ];
  },
});

const LAB_19_BANKER = makeLab({
  id: "os-lab-19",
  title: "死锁资源分配图与银行家安全性算法推演",
  subject: "OS",
  family: "os-sched-sync",
  difficulty: "408 操作系统必考 · 第 2 章",
  examLinkLabel: "Request≤Need/Avail 校验 · 试探分配 · Work 迭代找安全序列 · 安全vs死锁",
  knowledgeId: "os.deadlock.banker",
  prerequisites: ["死锁四个必要条件", "向量逐分量比较"],
  learningGoal:
    "调节系统可用资源 A/B 与进程 P1 申请量，完整运行银行家两关检查与安全性 Work 迭代算法，看清何时放行、何时回滚。",
  zeroIntro: {
    terms: ["Max / Allocation / Need (=Max-Alloc)", "Available 与 Work 向量", "安全序列 vs 不安全状态"],
    prereq: "银行放贷前先算一笔账：把这笔钱借出去后，手头剩的钱还能不能按某种顺序让所有客户逐个还清本金？能就借，不能就先让客户等等！",
    whyUse: "408 死锁章节最大计算王牌：必考 Need 矩阵、银行家安全性序列求解以及“不安全状态 ≠ 已经死锁”概念辨析！",
  },
  summaryKid:
    "每次有人借钱，银行先假装借给他，再拿剩余现金（Work）去试着一家家帮客户凑齐欠款：只要能找到一条全员收完款的安全顺序就真借，找不到就立刻撤回假装没借！",
  summaryFormal:
    "完整执行银行家请求检验（Request≤Need 且 Request≤Available）、试探分配与安全性算法（Work 向量迭代），输出精确安全序列或回滚结论。",
  controls: [
    { id: "availA", label: "系统初始可用资源 A（C 固定=2）", kind: "range", min: 1, max: 5, step: 1, defaultValue: 3 },
    { id: "availB", label: "系统初始可用资源 B", kind: "range", min: 1, max: 4, step: 1, defaultValue: 3 },
    { id: "reqP1A", label: "P1 本次申请 A 数量（申请=(A,0,2)）", kind: "range", min: 0, max: 2, step: 1, defaultValue: 1 },
  ],
  buildSteps(inputs): LessonStep[] {
    const availA = Number(inputs.availA ?? 3);
    const availB = Number(inputs.availB ?? 3);
    const reqP1A = Number(inputs.reqP1A ?? 1);

    const initAvail: [number, number, number] = [availA, availB, 2];
    const req: [number, number, number] = [reqP1A, 0, 2];

    const baseProcs = [
      { id: "P0", max: [7, 5, 3], alloc: [0, 1, 0], need: [7, 4, 3] },
      { id: "P1", max: [3, 2, 2], alloc: [2, 0, 0], need: [1, 2, 2] },
      { id: "P2", max: [9, 0, 2], alloc: [3, 0, 2], need: [6, 0, 0] },
      { id: "P3", max: [2, 2, 2], alloc: [2, 1, 1], need: [0, 1, 1] },
    ];

    const vecStr = (v: number[]) => `(${v[0]},${v[1]},${v[2]})`;
    const leq = (a: number[], b: number[]) => a[0] <= b[0] && a[1] <= b[1] && a[2] <= b[2];

    const checkNeedOk = leq(req, baseProcs[1].need);
    const checkAvailOk = checkNeedOk && leq(req, initAvail);

    const trialAvail = checkAvailOk
      ? [initAvail[0] - req[0], initAvail[1] - req[1], initAvail[2] - req[2]]
      : [...initAvail];
    const trialProcs = baseProcs.map((p, idx) =>
      idx === 1 && checkAvailOk
        ? {
            id: p.id,
            max: [...p.max],
            alloc: [p.alloc[0] + req[0], p.alloc[1] + req[1], p.alloc[2] + req[2]],
            need: [p.need[0] - req[0], p.need[1] - req[1], p.need[2] - req[2]],
          }
        : { id: p.id, max: [...p.max], alloc: [...p.alloc], need: [...p.need] },
    );

    // Run Banker Safety Algorithm on trial state (if checks passed)
    const work = [...trialAvail];
    const finish = [false, false, false, false];
    const trace: Array<{ id: string; need: number[]; workBefore: number[]; workAfter: number[] }> = [];
    if (checkAvailOk) {
      let progress = true;
      while (progress) {
        progress = false;
        for (let i = 0; i < 4; i++) {
          if (!finish[i] && leq(trialProcs[i].need, work)) {
            const before = [...work];
            work[0] += trialProcs[i].alloc[0];
            work[1] += trialProcs[i].alloc[1];
            work[2] += trialProcs[i].alloc[2];
            finish[i] = true;
            trace.push({ id: trialProcs[i].id, need: [...trialProcs[i].need], workBefore: before, workAfter: [...work] });
            progress = true;
          }
        }
      }
    }
    const isSafe = checkAvailOk && trace.length === 4;
    const safeSeq = trace.map((t) => t.id).join("→");

    const decisionLabel = !checkNeedOk
      ? "第 1 关报错拒绝：Request > Need[P1]（越界申请）"
      : !checkAvailOk
        ? "第 2 关阻塞等待：Request > Available（资源不足）"
        : isSafe
          ? `批准分配！存在安全序列 ${safeSeq}`
          : `不安全状态 → 拒绝并回滚试探分配（仅 ${trace.length}/4 可完）`;

    return [
      {
        id: "os19-s0",
        index: 0,
        operatorCall: `os.banker.checkRequest(P1, req=${vecStr(req)}, avail=${vecStr(initAvail)})`,
        focusLabel: `请求合法性两关核验：Req≤Need(${checkNeedOk ? "过" : "败"}) · Req≤Avail(${checkAvailOk ? "过" : "败"})`,
        focusIds: ["banker-req"],
        kidAction: !checkNeedOk
          ? `抓包！P1 申请 ${vecStr(req)} 超过了它自己声明的剩余需求 Need=${vecStr(baseProcs[1].need)}，银行直接报错轰出去！`
          : !checkAvailOk
            ? `银行手里只有 ${vecStr(initAvail)}，凑不出 P1 要的 ${vecStr(req)}，请 P1 先排队等着！`
            : `两关全过！银行先“假装”借出 ${vecStr(req)}：剩余可用变成 ${vecStr(trialAvail)}，P1 剩余需求减为 ${vecStr(trialProcs[1].need)}，马上进入安全性演练！`,
        kidWhy: `银行家算法绝不直接真借钱，而是先试探扣账、算通安全序列再真正落笔签字！`,
        formalAction: `P1 申请 Request=${vecStr(req)}：① Request ≤ Need[1]=${vecStr(baseProcs[1].need)}（${checkNeedOk ? "通过" : "出错！超最大需求"}）；② Request ≤ Available=${vecStr(initAvail)}（${checkAvailOk ? "通过，试探分配后 Avail'=" + vecStr(trialAvail) : "未通过"}）。`,
        formalWhy: `银行家算法属于**死锁避免**（动态检查状态安全性），它不同于死锁预防（静态破坏四条件）和死锁检测（事后化简资源分配图）。`,
        analogyBoundary: {
          whereItBreaks: "找不到安全序列只说明系统进入「不安全状态」，并不代表此时就已经死锁！但一旦发生死锁，系统必定处于不安全状态！",
          examTruth: "集合包含关系：死锁状态 ⊂ 不安全状态；安全状态一定绝不死锁；安全序列通常不唯一！",
        },
        sceneState: {
          headline: `步骤 1 · 银行家请求两关审查与试探分配矩阵`,
          formula: `Req[P1]=${vecStr(req)} | Need[P1]=${vecStr(baseProcs[1].need)} | Avail=${vecStr(initAvail)} → 试探 Avail'=${vecStr(trialAvail)}`,
          cells: trialProcs.map((p, idx) => ({
            label: `${p.id} Alloc`,
            value: vecStr(p.alloc),
            sub: `Max ${vecStr(p.max)}`,
            tone: idx === 1 ? (checkAvailOk ? "accent" : "alert") : "normal",
          })),
          row2: trialProcs.map((p, idx) => ({
            label: `${p.id} Need`,
            value: vecStr(p.need),
            sub: idx === 1 && checkAvailOk ? "试探扣减后" : "Max - Alloc",
            tone: idx === 1 && !checkNeedOk ? "alert" : "active",
          })),
          metrics: [
            { k: "关① Req≤Need", v: checkNeedOk ? "通过 ✓" : "报错拒绝 ✗" },
            { k: "关② Req≤Avail", v: checkAvailOk ? "通过 ✓" : "不足等待 ✗" },
            { k: "试探后 Avail'", v: vecStr(trialAvail) },
            { k: "下步动作", v: checkAvailOk ? "跑安全性算法" : "中止分配" },
          ],
          invariant: `对所有进程恒有 Allocation + Need == Max`,
        },
      },
      {
        id: "os19-s1",
        index: 1,
        operatorCall: `os.banker.safetyCheck(initWork=${vecStr(trialAvail)})`,
        focusLabel: isSafe
          ? `安全演练成功！Work 逐轮回收膨胀，安全序列 = ${safeSeq}`
          : checkAvailOk
            ? `不安全！Work 卡死在 ${vecStr(work)}（仅 ${trace.length}/4 完成），立即回滚！`
            : `前置校验未通过，不执行安全性演练，系统保持原安全态`,
        focusIds: ["banker-work"],
        kidAction: isSafe
          ? `一路绿灯！从 Work=${vecStr(trialAvail)} 出发，依次帮 ${safeSeq} 凑齐需求并收回他们的本金，最后收回全部资金 ${vecStr(work)}，安心放款！`
          : checkAvailOk
            ? `卡壳啦！帮完 ${trace.length ? trace.map((t) => t.id).join("→") : "0 个进程"} 后，手里只剩 Work=${vecStr(work)}，剩下的进程谁都喂不饱！银行立刻撤回试探分配！`
            : `因为前两关没过，根本不需要假装借钱，直接拒绝/等待！`,
        kidWhy: `每个能完工的进程把 Alloc 全数归还给 Work，雪球越滚越大，滚完 4 家就算安全！`,
        formalAction: isSafe
          ? `安全性算法迭代：${trace.map((t) => `${t.id}(Need ${vecStr(t.need)} ≤ Work ${vecStr(t.workBefore)} → Work'=${vecStr(t.workAfter)})`).join("；")}。全部 Finish=true，正式批准 P1 请求！`
          : checkAvailOk
            ? `安全性算法失败：仅能完成 ${trace.length} 个进程（${trace.map((t) => t.id).join(",") || "无"}），剩余进程 Need 均大于当前 Work=${vecStr(work)}，判定为不安全状态，回滚试探分配并令 P1 阻塞等待！`
            : `因请求未通过合法性/可用性检查，未进入安全性迭代。`,
        formalWhy: `安全性算法最坏时间复杂度 O(m·n²)（m 类资源、n 个进程）；资源分配图化简法（无死锁 ⇔ 可完全化简消去所有边）与之一脉相承。`,
        analogyBoundary: null,
        sceneState: {
          headline: `步骤 2 · 安全性算法 Work 向量迭代轨迹`,
          formula: isSafe ? `安全序列：${safeSeq} | 终态 Work=${vecStr(work)}` : `结论：${decisionLabel}`,
          flow: isSafe
            ? trace.map((t) => ({
                id: `bk-${t.id}`,
                label: `完成 ${t.id}`,
                sub: `Work→${vecStr(t.workAfter)}`,
                tone: "ok" as const,
              }))
            : [
                { id: "bk-w0", label: `初 Work=${vecStr(trialAvail)}`, sub: checkAvailOk ? "开始扫描" : "前关已拒", tone: "active" as const },
                { id: "bk-ok", label: `已完成 ${trace.length}/4`, sub: trace.map((t) => t.id).join("→") || "无进程满足", tone: trace.length > 0 ? "accent" : "alert" as const },
                { id: "bk-st", label: `卡死 Work=${vecStr(work)}`, sub: "无人 Need≤Work", tone: "alert" as const },
                { id: "bk-rb", label: "回滚分配!", sub: "令 P1 等待", tone: "alert" as const },
              ],
          metrics: [
            { k: "初始 Work", v: vecStr(trialAvail) },
            { k: "终态 Work", v: vecStr(work) },
            { k: "可完成进程", v: `${trace.length} / 4` },
            { k: "最终裁决", v: isSafe ? "批准分配 ✓" : "拒绝/回滚 ✗" },
          ],
          invariant: `安全状态 ⇔ 存在长度等于 N 的安全序列使全部进程 Finish=true`,
        },
      },
      {
        id: "os19-s2",
        index: 2,
        operatorCall: `exam.verifyBanker(decision="${isSafe ? "grant" : "reject"}")`,
        focusLabel: `随堂自测：给出 P1 申请 ${vecStr(req)} 在 Avail=${vecStr(initAvail)} 下的准确裁决`,
        focusIds: ["banker-quiz"],
        kidAction: `三步查清楚：先比 Need，再比 Avail，最后拿扣完的 Work 滚雪球——滚满 4 个就批准，滚不满就撤回！`,
        kidWhy: `把这三步走顺了，408 银行家大题 8 分就像送分题一样稳！`,
        formalAction: `最终结论：${decisionLabel}。`,
        formalWhy: `补充定理：资源分配图中，若每类资源都只有 1 个实例，则“存在环路”是死锁的**充分必要**条件；若某类资源有多个实例，存在环路只是死锁的**必要非充分**条件！`,
        analogyBoundary: null,
        prompt: {
          question: `当前 Available=${vecStr(initAvail)}，P1（Need=(1,2,2)）提出请求 Request=${vecStr(req)}，银行家算法的最终处理结果是？`,
          ungraded: true,
          choices: uniqueChoices(
            "os19-p",
            decisionLabel,
            `分析精准无误！${isSafe ? `试探后 Work=${vecStr(trialAvail)} 顺利滚出安全序列 ${safeSeq}！` : decisionLabel}`,
            [
              {
                label: "批准分配！存在安全序列 P1→P3→P0→P2",
                feedback: `再核对一下三步校验：Request 是否超过了 Need/Available，或者试探后 Work 是否真能满足所有 4 个进程！`,
              },
              {
                label: "第 1 关报错拒绝：Request > Need[P1]（越界申请）",
                feedback: `P1 的 Need=(1,2,2)，只有当申请分量超过 (1,2,2) 时才在第 1 关报错拒绝哦！`,
              },
              {
                label: "不安全状态 → 拒绝并回滚试探分配",
                feedback: `重新拿试探后的 Work=${vecStr(trialAvail)} 试跑一遍：其实有合法安全序列，或在前两关就已经被拦住了！`,
              },
            ],
          ),
        },
        sceneState: {
          headline: `步骤 3 · 死锁四大对策与安全状态层级图`,
          formula: `预防(破四条件) | 避免(银行家) | 检测(图化简) | 解除(剥夺/撤销/回退)`,
          cells: [
            { label: "银行家归类", value: "死锁避免", sub: "动态安全检查", tone: "active" },
            { label: "安全态→死锁", value: "绝不可能", sub: "必有安全序列", tone: "ok" },
            { label: "不安全态", value: "≠ 已死锁", sub: "有死锁风险", tone: "accent" },
            { label: "本次裁决", value: isSafe ? "批准 ✓" : "拒绝/等 ✗", sub: isSafe ? safeSeq : "保护安全态", tone: isSafe ? "ok" : "alert" },
          ],
          metrics: [
            { k: "单实例资源图", v: "有环 ⇔ 死锁" },
            { k: "多实例资源图", v: "有环 ⇐ 死锁" },
            { k: "本次序列", v: isSafe ? safeSeq : "无安全序列" },
            { k: "终态 Work", v: vecStr(work) },
          ],
          invariant: `死锁 ⊂ 不安全状态 · 银行家确保系统始终停留在安全状态集合内`,
        },
      },
    ];
  },
});

export const OS_LABS_BATCH: InteractiveLesson[] = [
  LAB_02_DUAL_MODE,
  LAB_03_TRAP_INTERRUPT,
  LAB_04_SEVEN_STATE,
  LAB_05_FORK_COW,
  LAB_06_ULT_KLT,
  LAB_07_IPC_PIPE_SHM,
  LAB_08_FCFS_SJF,
  LAB_09_HRRN,
  LAB_10_RR_SWITCH,
  LAB_11_MFQ,
  LAB_12_PRIORITY_INVERSION,
  LAB_13_PETERSON,
  LAB_14_HARDWARE_LOCK,
  LAB_15_PRODUCER_CONSUMER,
  LAB_16_READER_WRITER,
  LAB_17_PHILOSOPHERS,
  LAB_18_MONITOR,
  LAB_19_BANKER,
];
