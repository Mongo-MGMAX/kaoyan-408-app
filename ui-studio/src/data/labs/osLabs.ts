import type { InteractiveLesson, LessonStep } from "../../types/uiBridge";

/**
 * Batch 1 Hero OS Lab: 进程状态转换 → 抢占式调度时间轴 → 记录型信号量与阻塞队列联动实验
 */
export const OS_BATCH1_LAB: InteractiveLesson = {
  id: "os-lab-sched-pv",
  title: "进程状态 → 抢占调度 → 信号量同步全链路",
  subject: "OS",
  family: "os-sched-sync",
  difficulty: "125+ 操作系统核心主线 #1",
  examLinkLabel: "OS 首攻主线 · 覆盖三态转换 / SRTF-RR 调度时间轴 / 信号量 P-V 阻塞队列",
  knowledgeId: "os.process.state",
  prerequisites: ["CPU 时钟中断", "队列先进先出"],
  learningGoal:
    "调节时间片、服务时长与信号量初值，亲眼看懂进程为何切换状态、CPU 何时抢占、以及 P/V 如何把进程送进阻塞队列并唤醒。",
  zeroIntro: {
    terms: ["就绪态 vs 阻塞态", "抢占式调度（SRTF / RR）", "记录型信号量（value + 等待队列 L）"],
    prereq: "零基础友好：只要理解“排队打饭”和“借钥匙进门”，就能看懂全部内核切换规则。",
    whyUse: "进程状态、调度甘特图和 PV 信号量几乎每年占 OS 总分 35 分里的一半以上，是稳拿 29/35 的胜负手！",
  },
  summaryKid:
    "看三位小朋友排队玩滑梯：时间到先下场排好队（就绪），想拿玩具发现被借光就坐到板凳上等（阻塞），玩具一还回立刻喊下一位上场（唤醒）！",
  summaryFormal:
    "模拟单核三态转换边界、可调时间片与抢占式调度甘特图，并推演记录型信号量执行多次 P/V 后 S.value 负值与阻塞队列长度。",
  controls: [
    { id: "p1Burst", label: "P1 服务时间 (t=0到)", kind: "range", min: 4, max: 10, step: 1, unit: "ms", defaultValue: 7 },
    { id: "p2Burst", label: "P2 服务时间 (t=2到)", kind: "range", min: 1, max: 6, step: 1, unit: "ms", defaultValue: 3 },
    { id: "semInit", label: "信号量初值 S", kind: "range", min: 1, max: 3, step: 1, defaultValue: 2 },
    { id: "pCount", label: "连续 P(S) 申请人数", kind: "range", min: 2, max: 6, step: 1, defaultValue: 5 },
  ],
  buildSteps(inputs): LessonStep[] {
    const b1 = Number(inputs.p1Burst ?? 7);
    const b2 = Number(inputs.p2Burst ?? 3);
    const semInit = Number(inputs.semInit ?? 2);
    const pCount = Number(inputs.pCount ?? 5);

    // Exact SRTF tick-by-tick simulation for P1(0, b1), P2(2, b2), P3(4, 2)
    const procs = [
      { id: "P1", arr: 0, burst: b1, rem: b1, done: 0 },
      { id: "P2", arr: 2, burst: b2, rem: b2, done: 0 },
      { id: "P3", arr: 4, burst: 2, rem: 2, done: 0 },
    ];
    const timeline: Array<{ label: string; start: number; end: number; tone: "active" | "accent" | "ok" }> = [];
    let t = 0;
    let finished = 0;
    while (finished < 3 && t < 40) {
      const ready = procs
        .filter((p) => p.arr <= t && p.rem > 0)
        .sort((a, b) => a.rem - b.rem || a.arr - b.arr);
      if (ready.length) {
        const cur = ready[0];
        const tone = cur.id === "P1" ? "active" : cur.id === "P2" ? "accent" : "ok";
        const prev = timeline[timeline.length - 1];
        if (prev && prev.label === cur.id && prev.end === t) prev.end = t + 1;
        else timeline.push({ label: cur.id, start: t, end: t + 1, tone });
        cur.rem--;
        t++;
        if (cur.rem === 0) {
          cur.done = t;
          finished++;
        }
      } else {
        t++;
      }
    }
    const p1RemAt2 = Math.max(0, b1 - 2);
    const preemptAt2 = b2 < p1RemAt2;
    const sumTurnaround = procs.reduce((s, p) => s + (p.done - p.arr), 0);
    const avgT = (sumTurnaround / 3).toFixed(2);

    // Semaphore simulation: pCount P ops, then 1 V op
    const sAfterP = semInit - pCount;
    const blockedAfterP = Math.max(0, -sAfterP);
    const sAfterV = sAfterP + 1;
    const blockedAfterV = Math.max(0, -sAfterV);

    return [
      {
        id: "os-sp-s0",
        index: 0,
        operatorCall: `os.fsm.checkTransition(running="P1", event="t=2 P2 arrives")`,
        focusLabel: `区分「运行→就绪（被抢占）」与「运行→阻塞（等资源/IO）」以及阻塞绝不直达运行`,
        focusIds: ["fsm-ready"],
        kidAction: `P1 正在滑梯上（运行态），t=2 时 P2 带着更短的剩余时间冲过来！如果 P1 被请下来，它并不缺玩具，只是排回「就绪队列」等 CPU！`,
        kidWhy: `只有自己缺资源/等硬盘时才进「阻塞态」；等来的资源叫醒后也必须先回「就绪态」排队，不能插队直接跳上 CPU！`,
        formalAction: `单核 N 个进程时：运行态 ≤ 1，就绪态 ≤ N-1，阻塞态 ≤ N。t=2 时 P1 剩余 ${p1RemAt2}ms、P2 需 ${b2}ms → ${preemptAt2 ? "P2 严格更短，触发运行→就绪抢占" : "P2 未严格更短，P1 继续运行"}。`,
        formalWhy: `408 必考边界：阻塞→运行是非法转换；SRTF 仅在到达进程剩余时间严格小于当前进程剩余时间时抢占！`,
        analogyBoundary: {
          whereItBreaks: "被唤醒的进程不会直接上 CPU 运行，即使此时它优先级很高，也先进入就绪队列再由调度器派发。",
          examTruth: "合法四条边仅：就绪→运行、运行→就绪、运行→阻塞、阻塞→就绪！",
        },
        sceneState: {
          headline: `步骤 1 · 进程三态转换机（t=2 抢占判定）`,
          formula: `P1 剩余=${p1RemAt2}ms vs P2 需时=${b2}ms → ${preemptAt2 ? "发生抢占（P1: 运行→就绪）" : "不抢占（P1 继续运行）"}`,
          flow: [
            { id: "st-new", label: "创建 / 唤醒", sub: "入就绪队列", tone: "normal" },
            { id: "st-ready", label: "就绪态 Ready", sub: preemptAt2 ? "P1 退回就绪" : "P2 排队等待", tone: "accent" },
            { id: "st-run", label: "运行态 Running", sub: preemptAt2 ? "P2 抢占上机" : "P1 继续占核", tone: "ok" },
            { id: "st-blk", label: "阻塞态 Blocked", sub: "仅等 I/O 或 P(S)<0", tone: "alert" },
          ],
          metrics: [
            { k: "运行态上限", v: "1 个 (单核)" },
            { k: "就绪态上限", v: "N - 1 个" },
            { k: "阻塞态上限", v: "N 个" },
            { k: "t=2 抢占?", v: preemptAt2 ? "是 (SRTF)" : "否" },
          ],
          invariant: `三态合法转移校验通过 · 不存在「阻塞→运行」直接边`,
        },
      },
      {
        id: "os-sp-s1",
        index: 1,
        operatorCall: `os.sched.srtf([P1(0,${b1}), P2(2,${b2}), P3(4,2)])`,
        focusLabel: `追踪抢占式 SRTF 甘特时间轴与三进程周转时间之和 ${sumTurnaround} ms`,
        focusIds: ["gantt-bar"],
        kidAction: `每过 1 毫秒老师就看看谁剩下的任务最少，谁最少就先玩，总计用了 ${t} 毫秒把三个任务全部搞定！`,
        kidWhy: `把短任务提前做完，大家等的总时间就会大幅减少——这就是 SRTF 拥有最小平均等待时间的秘诀！`,
        formalAction: `按 1ms 事件推进得完成时刻：P1=${procs[0].done}ms(周转 ${procs[0].done - 0})、P2=${procs[1].done}ms(周转 ${procs[1].done - 2})、P3=${procs[2].done}ms(周转 ${procs[2].done - 4})，平均周转 = ${avgT} ms。`,
        formalWhy: `周转时间 = 完成时刻 - 到达时刻；若新进程到达时剩余时间与当前进程相等，通常不抢占以减少上下文切换开销。`,
        analogyBoundary: null,
        prompt: {
          question: `当前参数 P1(0,${b1})、P2(2,${b2})、P3(4,2) 采用抢占式 SRTF 调度，三进程周转时间之和是多少？`,
          ungraded: true,
          choices: [
            {
              id: "c-srtf-ok",
              label: `${sumTurnaround} ms（均值 ${avgT} ms）`,
              isCorrect: true,
              feedback: `完全准确！P1(${procs[0].done})+P2(${procs[1].done - 2})+P3(${procs[2].done - 4})=${sumTurnaround} ms！`,
            },
            {
              id: "c-srtf-bad",
              label: `${sumTurnaround + 3} ms`,
              isCorrect: false,
              feedback: `核对每个进程的「完成时刻 - 到达时刻」（别忘了 P2 是 t=2 到、P3 是 t=4 到），再试一次！`,
            },
          ],
        },
        sceneState: {
          headline: `步骤 2 · 抢占式 SRTF 调度甘特时间轴（总长 ${t} ms）`,
          formula: `周转和 = (${procs[0].done}-0) + (${procs[1].done}-2) + (${procs[2].done}-4) = ${sumTurnaround} ms`,
          bars: timeline.map((seg) => ({ ...seg, lane: 0 })),
          maxTime: t,
          metrics: [
            { k: "P1 完成/周转", v: `${procs[0].done} / ${procs[0].done}ms` },
            { k: "P2 完成/周转", v: `${procs[1].done} / ${procs[1].done - 2}ms` },
            { k: "P3 完成/周转", v: `${procs[2].done} / ${procs[2].done - 4}ms` },
            { k: "平均周转时间", v: `${avgT} ms` },
          ],
          invariant: `甘特总时长 ${t}ms == 总服务时长 ${b1 + b2 + 2}ms · 抢占点无遗漏`,
        },
      },
      {
        id: "os-sp-s2",
        index: 2,
        operatorCall: `os.sync.semaphore(init=${semInit}, P=${pCount}, then V=1)`,
        focusLabel: `观察记录型信号量先减 1 再判负：S=${sAfterP} 时阻塞队列恰有 ${blockedAfterP} 人，随后 V(S) 唤醒 1 人`,
        focusIds: ["sem-val"],
        kidAction: `货架原本有 ${semInit} 把钥匙，来了 ${pCount} 位小朋友执行 P 借钥匙：前 ${Math.min(semInit, pCount)} 位拿到钥匙进门，剩下 ${blockedAfterP} 位坐板凳排队（S=${sAfterP}）；等里面出来 1 位做 V 还钥匙，立刻喊走板凳第 1 位！`,
        kidWhy: `记录型信号量「先 S--，若 S<0 就立刻 block 睡觉让出 CPU」，绝不像整型信号量那样在门口干等浪费电！`,
        formalAction: `执行 ${pCount} 次 P(S) 后 S.value = ${semInit} - ${pCount} = ${sAfterP}（阻塞队列 |L| = ${blockedAfterP}）；随后执行 1 次 V(S) 使 S.value = ${sAfterV}，若 S.value ≤ 0 则调用 wakeup 唤醒队首进程移入就绪队列（剩余阻塞 ${blockedAfterV}）。`,
        formalWhy: `408 PV 铁律：先 P(同步信号量) 再 P(互斥 mutex) 防止持锁死锁；V(S) 后判断条件是 S.value <= 0（含等于 0！）才执行 wakeup！`,
        analogyBoundary: null,
        prompt: {
          question: `S 初值=${semInit}，连续执行 ${pCount} 次 P(S) 后再执行 1 次 V(S)，此时 S.value 与阻塞队列人数分别是？`,
          ungraded: true,
          choices: [
            {
              id: "c-pv-ok",
              label: `S = ${sAfterV}，阻塞 ${blockedAfterV} 人`,
              isCorrect: true,
              feedback: `精准无误！${semInit} - ${pCount} + 1 = ${sAfterV}，负值绝对值 ${blockedAfterV} 即剩余阻塞进程数！`,
            },
            {
              id: "c-pv-bad",
              label: `S = ${sAfterP}，阻塞 ${blockedAfterP} 人`,
              isCorrect: false,
              feedback: `那是执行完 ${pCount} 次 P 之后的状态，别忘了后面还执行了 1 次 V(S) 使 S 加 1 并唤醒 1 人哦！`,
            },
          ],
        },
        sceneState: {
          headline: `步骤 3 · 记录型信号量 S（初值 ${semInit} → ${pCount}P → 1V）`,
          formula: `P后 S=${sAfterP}（阻塞 ${blockedAfterP}） → V后 S=${sAfterV}（阻塞 ${blockedAfterV}）`,
          cells: [
            { label: "初始资源", value: `S = ${semInit}`, sub: "可用槽位", tone: "normal" },
            { label: `${pCount} 次 P(S) 后`, value: `S = ${sAfterP}`, sub: `阻塞 ${blockedAfterP} 个`, tone: blockedAfterP > 0 ? "alert" : "ok" },
            { label: "再 1 次 V(S) 后", value: `S = ${sAfterV}`, sub: sAfterV <= 0 ? "触发 wakeup!" : "无等待者", tone: "ok" },
            { label: "当前阻塞队列", value: `${blockedAfterV} 进程`, sub: "让权等待(非忙等)", tone: blockedAfterV > 0 ? "accent" : "muted" },
          ],
          metrics: [
            { k: "让权等待", v: "满足 (block原语)" },
            { k: "V 唤醒条件", v: "S.value <= 0" },
            { k: "当前 S 值", v: String(sAfterV) },
            { k: "唤醒去向", v: "就绪队列 Ready" },
          ],
          invariant: `记录型信号量不变式：S < 0 时等待队列长度恒等于 |S|`,
        },
      },
    ];
  },
  steps: [],
};

OS_BATCH1_LAB.steps = OS_BATCH1_LAB.buildSteps!({
  p1Burst: 7,
  p2Burst: 3,
  semInit: 2,
  pCount: 5,
});

export const OS_LABS: InteractiveLesson[] = [OS_BATCH1_LAB];
