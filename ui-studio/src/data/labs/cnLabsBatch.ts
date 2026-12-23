import type { InteractiveLesson, LabControlSpec, LessonStep } from "../../types/uiBridge";

type Inputs = Record<string, number | string>;

function makeDefaults(controls: LabControlSpec[]): Inputs {
  const out: Inputs = {};
  for (const c of controls) {
    out[c.id] = c.defaultValue;
  }
  return out;
}

function hydrateLesson(
  lesson: Omit<InteractiveLesson, "steps"> & {
    controls: LabControlSpec[];
    buildSteps: (inputs: Inputs) => LessonStep[];
  },
): InteractiveLesson {
  return {
    ...lesson,
    steps: lesson.buildSteps(makeDefaults(lesson.controls)),
  };
}

function roundStr(n: number, digits = 2): string {
  return Number.isInteger(n) ? String(n) : n.toFixed(digits);
}

/* ---------- Helper: Mod-2 Polynomial Division for CRC ---------- */
function crcMod2Div(dividend: string, divisor: string): { quotient: string; remainder: string } {
  const arr = dividend.split("").map((ch) => (ch === "1" ? 1 : 0));
  const div = divisor.split("").map((ch) => (ch === "1" ? 1 : 0));
  const m = div.length;
  const q: number[] = [];
  for (let i = 0; i <= arr.length - m; i++) {
    if (arr[i] === 1) {
      q.push(1);
      for (let j = 0; j < m; j++) {
        arr[i + j] ^= div[j];
      }
    } else {
      q.push(0);
    }
  }
  return {
    quotient: q.join(""),
    remainder: arr.slice(arr.length - (m - 1)).join(""),
  };
}

/* ---------- Helper: HDLC Zero-Bit Stuffing ---------- */
function bitStuff(bits: string): { stuffed: string; insertedCount: number } {
  let ones = 0;
  let out = "";
  let insertedCount = 0;
  for (const ch of bits) {
    out += ch;
    if (ch === "1") {
      ones++;
      if (ones === 5) {
        out += "0";
        insertedCount++;
        ones = 0;
      }
    } else {
      ones = 0;
    }
  }
  return { stuffed: out, insertedCount };
}

/* ---------- Helper: IEEE 802.3u 4B/5B Mapping ---------- */
const TABLE_4B5B: Record<string, string> = {
  "0000": "11110",
  "0001": "01001",
  "0010": "10100",
  "0011": "10101",
  "0100": "01010",
  "0101": "01011",
  "0110": "01110",
  "0111": "01111",
  "1000": "10010",
  "1001": "10011",
  "1010": "10110",
  "1011": "10111",
  "1100": "11010",
  "1101": "11011",
  "1110": "11100",
  "1111": "11101",
};

/* ---------- Helper: IPv4 Dotted Decimal & Prefix Mask ---------- */
function maskFromPrefix(prefix: number): string {
  const bits = prefix === 0 ? 0 : (~0 << (32 - prefix)) >>> 0;
  return [(bits >>> 24) & 255, (bits >>> 16) & 255, (bits >>> 8) & 255, bits & 255].join(".");
}

function ipMatchesPrefix(lastOctet: number, netLast: number, prefix: number): boolean {
  if (prefix <= 24) return true; // all routes share 192.168.10.x in Lab 10
  const hostBits = 32 - prefix;
  const mask8 = (0xff << hostBits) & 0xff;
  return (lastOctet & mask8) === (netLast & mask8);
}

/* ========================================================================== *
 *  LAB 1 (cn-lab-02): 奈奎斯特与香农信道极限速率计算
 * ========================================================================== */
const CN_LAB_02 = hydrateLesson({
  id: "cn-lab-02",
  title: "奈奎斯特与香农信道极限速率计算",
  subject: "CN",
  family: "cn-net",
  difficulty: "物理层必拿分 #1 · 双定理联立",
  examLinkLabel: "408 计网物理层高频 · 码元速率 / dB 换算 / 双上限取小",
  knowledgeId: "cn.phy.channel_capacity",
  prerequisites: ["对数 log2 运算", "分贝 dB 与功率比换算"],
  learningGoal:
    "调节信道带宽 W、信噪比 SNR(dB) 与电平状态数 V，同时推演奈氏准则与香农公式，掌握真题双定理取 min 的裁决逻辑。",
  zeroIntro: {
    terms: ["码元速率（Baud）", "奈奎斯特定理（无噪）", "香农定理（有噪信噪比 S/N）"],
    prereq: "只需记住 log2(2)=1、log2(4)=2、log2(8)=3、log2(16)=4 与 30dB=1000。",
    whyUse: "408 计网第 33 题常把奈氏和香农混在一题里，同时给出 W、V、dB 让你算最高速率，漏看任何一个上限都会选错！",
  },
  summaryKid:
    "发信号就像手电筒打暗号：每秒眨眼次数有限（奈氏），周围太吵听不清也会限速（香农），两条规矩谁更严就听谁的！",
  summaryFormal:
    "联立理想低通信道极限 C_Nyq = 2W·log2(V) 与高斯白噪声信道极限 C_Sha = W·log2(1+S/N)，确定实际可达最大比特率 min(C_Nyq, C_Sha)。",
  controls: [
    { id: "bw", label: "信道带宽 W", kind: "range", min: 2, max: 10, step: 1, unit: "kHz", defaultValue: 4 },
    {
      id: "snrDb",
      label: "信噪比 SNR",
      kind: "select",
      options: [
        { value: 10, label: "10 dB (S/N=10)" },
        { value: 20, label: "20 dB (S/N=100)" },
        { value: 30, label: "30 dB (S/N=1000)" },
        { value: 40, label: "40 dB (S/N=10000)" },
      ],
      defaultValue: 30,
    },
    {
      id: "levels",
      label: "离散电平数 V",
      kind: "select",
      options: [
        { value: 2, label: "V=2 (1 bit/码元)" },
        { value: 4, label: "V=4 (2 bit/码元)" },
        { value: 8, label: "V=8 (3 bit/码元)" },
        { value: 16, label: "V=16 (4 bit/码元)" },
        { value: 64, label: "V=64 (6 bit/码元)" },
      ],
      defaultValue: 16,
    },
  ],
  buildSteps(inputs): LessonStep[] {
    const bw = Number(inputs.bw ?? 4);
    const snrDb = Number(inputs.snrDb ?? 30);
    const v = Number(inputs.levels ?? 16);

    const bitsPerSym = Math.round(Math.log2(v));
    const maxBaudK = 2 * bw;
    const cNyqK = maxBaudK * bitsPerSym;
    const snrLin = Math.pow(10, snrDb / 10);
    const logSnr = Math.log2(1 + snrLin);
    const cShaK = Number((bw * logSnr).toFixed(2));
    const cEffK = Math.min(cNyqK, cShaK);
    const nyqTighter = cNyqK <= cShaK;
    const vMinForSha = Math.ceil(Math.sqrt(1 + snrLin));
    const wrongMaxK = Math.max(cNyqK, cShaK);
    const wrongNoDbK = Number((bw * Math.log2(1 + snrDb)).toFixed(2));

    return [
      {
        id: "cn02-s0",
        index: 0,
        operatorCall: `phy.nyquist(W=${bw}kHz, V=${v})`,
        focusLabel: `理想无噪信道最高码元速率 2W=${maxBaudK} kBaud，携带 ${bitsPerSym} bit/码元 → ${cNyqK} kbps`,
        focusIds: ["nyquist-cap"],
        kidAction: `带宽 ${bw} kHz 的理想管道每秒最多闪烁 ${maxBaudK} 千次信号（码元），每次能摆出 ${v} 种不同亮度（等于 ${bitsPerSym} 个 0/1），合起来每秒可传 ${cNyqK} 千比特！`,
        kidWhy: `如果闪得比 2W 更快，前后光点就会糊在一起（码间串扰），接收端分不清谁是谁。`,
        formalAction: `按奈奎斯特定理，带宽 W=${bw} kHz 的理想低通信道极限波特率 B_max = 2W = ${maxBaudK} kBaud；V=${v} 进制码元承载 log2(${v})=${bitsPerSym} bit，故 C_Nyq = 2W·log2(V) = ${cNyqK} kbps。`,
        formalWhy: `奈氏准则仅限制「码元传输速率」上限为 2W，本身并不限制信息比特率——只要无噪声就能通过增大 V 无限提高比特率。`,
        analogyBoundary: null,
        sceneState: {
          headline: `步骤 1 · 奈奎斯特无噪极限：C_Nyq = ${cNyqK} kbps`,
          formula: `C_Nyq = 2 × ${bw}kHz × log2(${v}) = ${maxBaudK} kBaud × ${bitsPerSym} bit = ${cNyqK} kbps`,
          cells: [
            { label: "信道带宽 W", value: `${bw} kHz`, sub: "低通带宽", tone: "normal" },
            { label: "极限波特率 2W", value: `${maxBaudK} kBaud`, sub: "防码间串扰上限", tone: "active" },
            { label: "单码元比特", value: `${bitsPerSym} bit`, sub: `V=${v} 种电平`, tone: "accent" },
            { label: "奈氏极限速率", value: `${cNyqK} kbps`, sub: "无噪理论值", tone: "ok" },
          ],
          metrics: [
            { k: "波特率上限", v: `${maxBaudK} kBaud` },
            { k: "log2(V)", v: `${bitsPerSym} bit/码元` },
            { k: "奈氏极限", v: `${cNyqK} kbps` },
            { k: "假设前提", v: "理想无噪声" },
          ],
          invariant: `1 Baud ≠ 1 bps · 仅当 V=2 (1 bit/码元) 时比特率数值才等于波特率`,
        },
      },
      {
        id: "cn02-s1",
        index: 1,
        operatorCall: `phy.shannon(W=${bw}kHz, SNR=${snrDb}dB -> S/N=${snrLin})`,
        focusLabel: `先将 ${snrDb} dB 还原为功率比 S/N=${snrLin}，再求香农极限 ${cShaK} kbps`,
        focusIds: ["shannon-cap"],
        kidAction: `现实世界到处都有背景杂音！把 ${snrDb} 分贝换算成真实音量比，信号比噪声响 ${snrLin} 倍，香农爷爷算出这条吵闹信道最多塞下 ${cShaK} kbps。`,
        kidWhy: `杂音越大，电平分得再细也会被噪声盖住认错，所以香农公式给出了不可逾越的物理天花板。`,
        formalAction: `由 SNR(dB) = 10·lg(S/N) = ${snrDb} 得 S/N = 10^(${snrDb / 10}) = ${snrLin}；代入香农定理 C_Sha = W·log2(1 + S/N) = ${bw} × log2(${1 + snrLin}) ≈ ${cShaK} kbps。`,
        formalWhy: `香农极限只取决于带宽 W 与信噪比 S/N，与具体调制电平数 V 无关；高于此速率不可能实现无差错传输。`,
        analogyBoundary: {
          whereItBreaks: "绝不能把分贝数 dB 直接塞进 log2(1 + dB)！那样会算出错误的 " + `${wrongNoDbK} kbps。`,
          examTruth: `408 必先换算 S/N = 10^(SNR_dB / 10)：10dB→10，20dB→100，30dB→1000，再代入 W·log2(1+S/N)！`,
        },
        sceneState: {
          headline: `步骤 2 · 香农有噪极限：C_Sha ≈ ${cShaK} kbps`,
          formula: `S/N = 10^(${snrDb}/10) = ${snrLin} → C_Sha = ${bw} × log2(${1 + snrLin}) ≈ ${cShaK} kbps`,
          flow: [
            { id: "sh-db", label: `SNR = ${snrDb} dB`, sub: "对数标度", tone: "normal" },
            { id: "sh-lin", label: `S/N = ${snrLin}`, sub: `10^(${snrDb / 10})`, tone: "accent" },
            { id: "sh-log", label: `log2(1+S/N)`, sub: `≈ ${logSnr.toFixed(2)} b/s/Hz`, tone: "active" },
            { id: "sh-cap", label: `C_Sha ≈ ${cShaK}`, sub: "kbps 物理极限", tone: "ok" },
          ],
          cells: [
            { label: "带宽 W", value: `${bw} kHz`, sub: "频率资源", tone: "normal" },
            { label: "功率比 S/N", value: String(snrLin), sub: `${snrDb} dB 换算`, tone: "accent" },
            { label: "香农上限", value: `${cShaK} kbps`, sub: "抗噪物理上限", tone: "ok" },
            { label: "跑满需电平数", value: `V ≥ ${vMinForSha}`, sub: `√(1+S/N)`, tone: "active" },
          ],
          metrics: [
            { k: "S/N 功率比", v: String(snrLin) },
            { k: "频谱效率", v: `${logSnr.toFixed(2)} b/Hz` },
            { k: "香农极限", v: `${cShaK} kbps` },
            { k: "误代 dB 值", v: `${wrongNoDbK} kbps (错)` },
          ],
          invariant: `dB 换算校验：10·lg(${snrLin}) = ${snrDb} dB · S/N 增长呈对数收益递减`,
        },
      },
      {
        id: "cn02-s2",
        index: 2,
        operatorCall: `phy.effectiveLimit(nyq=${cNyqK}, sha=${cShaK}) -> ${cEffK}kbps`,
        focusLabel: `双定理联立取较小值：min(${cNyqK}, ${cShaK}) = ${cEffK} kbps`,
        focusIds: ["eff-cap"],
        kidAction: `两条规则同时生效：奈氏说最多 ${cNyqK}，香农说最多 ${cShaK}。就像木桶装水看最短那块木板，真实最高速度只能是较小的 ${cEffK} kbps！`,
        kidWhy: nyqTighter
          ? `当前瓶颈在奈奎斯特（电平数 V=${v} 还不够多），再增加信噪比也提不了速，要提高 V 才行！`
          : `当前瓶颈在香农噪声上限（杂音太重），就算把电平数 V=${v} 设得再大，超过 ${cShaK} kbps 也会出错！`,
        formalAction: `综合码间串扰与高斯白噪声约束，实际最大无差错数据传输率 C_max = min(C_Nyq, C_Sha) = min(${cNyqK}, ${cShaK}) = ${cEffK} kbps，当前主导瓶颈为「${nyqTighter ? "奈奎斯特调制电平数 V" : "香农信噪比 S/N"}」。`,
        formalWhy: `408 经典题型「给定 W、SNR(dB) 与调制方式（如 16-QAM 即 V=16），求极限速率」必须两式分别算出后取 min。`,
        analogyBoundary: null,
        prompt: {
          question: `当 W=${bw}kHz、SNR=${snrDb}dB、V=${v} 时，双定理联立裁决的信道最大数据传输率约为多少？`,
          ungraded: true,
          choices: [
            {
              id: "c-eff-ok",
              label: `${cEffK} kbps（受限于${nyqTighter ? "奈氏电平数" : "香农噪声"}）`,
              isCorrect: true,
              feedback: `完全正确！C_Nyq=${cNyqK} kbps、C_Sha≈${cShaK} kbps，双约束取较小值即 ${cEffK} kbps！`,
            },
            {
              id: "c-eff-max",
              label: `${wrongMaxK === cEffK ? roundStr(cEffK + bw * 2) : wrongMaxK} kbps（取两者较大值）`,
              isCorrect: false,
              feedback: `注意木桶效应：两条定理是同时成立的硬上限，必须取 min(C_Nyq, C_Sha) 而非 max，再选一次！`,
            },
            {
              id: "c-eff-db",
              label: `${wrongNoDbK} kbps（直接把 ${snrDb} 代入 log2(1+SNR)）`,
              isCorrect: false,
              feedback: `踩中 dB 陷阱啦！${snrDb} dB 必须先转成 S/N = ${snrLin} 再代入香农公式哦！`,
            },
          ],
        },
        sceneState: {
          headline: `步骤 3 · 双定理木桶裁决：C_max = min(${cNyqK}, ${cShaK}) = ${cEffK} kbps`,
          formula: `瓶颈判定：${nyqTighter ? `C_Nyq(${cNyqK}) ≤ C_Sha(${cShaK}) → 增大 V 可提速` : `C_Sha(${cShaK}) < C_Nyq(${cNyqK}) → 仅增大 V 无效`}`,
          cells: [
            { label: "奈氏上限 C_Nyq", value: `${cNyqK} kbps`, sub: `2W·log2(${v})`, tone: nyqTighter ? "alert" : "normal" },
            { label: "香农上限 C_Sha", value: `${cShaK} kbps`, sub: `W·log2(1+${snrLin})`, tone: nyqTighter ? "normal" : "alert" },
            { label: "最终可达速率", value: `${cEffK} kbps`, sub: "min(双上限)", tone: "ok" },
          ],
          row2: [
            { label: "当前瓶颈模块", value: nyqTighter ? "调制电平 V" : "信道噪声 S/N", sub: nyqTighter ? "可提高 V 逼近香农" : "需提功率或扩带宽", tone: "accent" },
            { label: "跑满香农最小 V", value: `V ≥ ${vMinForSha}`, sub: `2W·log2(V) ≥ C_Sha`, tone: "active" },
          ],
          metrics: [
            { k: "最终速率", v: `${cEffK} kbps` },
            { k: "C_Nyq", v: `${cNyqK} kbps` },
            { k: "C_Sha", v: `${cShaK} kbps` },
            { k: "瓶颈归属", v: nyqTighter ? "奈氏约束" : "香农约束" },
          ],
          invariant: `真实极限 C_max = min(C_Nyq, C_Sha) = ${cEffK} kbps · 不可突破双定理任一红线`,
        },
      },
    ];
  },
});

/* ========================================================================== *
 *  LAB 2 (cn-lab-03): 曼彻斯特、差分曼彻斯特与 4B/5B 物理层编码
 * ========================================================================== */
const CN_LAB_03 = hydrateLesson({
  id: "cn-lab-03",
  title: "曼彻斯特、差分曼彻斯特与 4B/5B 物理层编码",
  subject: "CN",
  family: "cn-net",
  difficulty: "物理层必拿分 #2 · 波形自同步与编码效率",
  examLinkLabel: "408 计网经典波形题 · 曼彻斯特跳变方向 / 差分边界跳变 / 100BASE-TX 效率",
  knowledgeId: "cn.phy.line_coding",
  prerequisites: ["数字基带信号高低电平", "波特率与比特率关系"],
  learningGoal:
    "输入不同 4 位比特流并切换跳变约定与链路速率，逐半周期核对曼彻斯特、差分曼彻斯特电平跳变，并算清 4B/5B 为何把编码效率从 50% 提到 80%。",
  zeroIntro: {
    terms: ["自同步（Self-Clocking）", "曼彻斯特编码（位中跳变）", "差分曼彻斯特（边界判0/1）", "4B/5B 编码"],
    prereq: "只需认识高电平 H、低电平 L 与比特 0/1。",
    whyUse: "408 常给一段高低电平波形图让你反推原始比特串，或考 10M/100M 以太网所需波特率对比！",
  },
  summaryKid:
    "把 0 和 1 变成电线上的高低起伏：曼彻斯特看每格中间是上坡还是下坡，差分看两格交界处拐不拐弯，4B/5B 则是 4 位变 5 位来省波特率！",
  summaryFormal:
    "对比曼彻斯特（效率 50%）、差分曼彻斯特（边界有跳变=0、无跳变=1，抗极性反接）与 4B/5B（效率 80%，消除长连 0）的电平轨迹与波特率开销。",
  controls: [
    {
      id: "bits",
      label: "4 位原始数据",
      kind: "select",
      options: [
        { value: "1011", label: "1011 (0xB)" },
        { value: "0110", label: "0110 (0x6)" },
        { value: "1100", label: "1100 (0xC)" },
        { value: "0010", label: "0010 (0x2)" },
      ],
      defaultValue: "1011",
    },
    {
      id: "manchRule",
      label: "曼彻斯特跳变约定",
      kind: "select",
      options: [
        { value: "hl", label: "以太网约定：1=H→L, 0=L→H" },
        { value: "lh", label: "教材另一约定：1=L→H, 0=H→L" },
      ],
      defaultValue: "hl",
    },
    {
      id: "rateMbps",
      label: "目标数据率",
      kind: "select",
      options: [
        { value: 10, label: "10 Mbps (传统以太网)" },
        { value: 100, label: "100 Mbps (快速以太网)" },
      ],
      defaultValue: 100,
    },
  ],
  buildSteps(inputs): LessonStep[] {
    const bits = String(inputs.bits ?? "1011");
    const rule = String(inputs.manchRule ?? "hl");
    const rate = Number(inputs.rateMbps ?? 100);

    // Manchester half-bits
    const manchPairs = bits.split("").map((b) => {
      const isOne = b === "1";
      const hl = rule === "hl" ? isOne : !isOne;
      return hl ? { b, first: "H", second: "L", label: "H→L" } : { b, first: "L", second: "H", label: "L→H" };
    });
    let manchBoundaryTrans = 0;
    for (let i = 1; i < manchPairs.length; i++) {
      if (manchPairs[i].first !== manchPairs[i - 1].second) manchBoundaryTrans++;
    }

    // Differential Manchester (assume previous ended at H)
    let prevEnd = "H";
    const diffPairs = bits.split("").map((b) => {
      // 0 = transition at boundary; 1 = NO transition at boundary; mid-bit ALWAYS transitions
      const start = b === "0" ? (prevEnd === "H" ? "L" : "H") : prevEnd;
      const end = start === "H" ? "L" : "H";
      const boundaryEdge = b === "0" ? "跳变(0)" : "保持(1)";
      prevEnd = end;
      return { b, start, end, boundaryEdge, wave: `${start}→${end}` };
    });
    const zeroCount = bits.split("").filter((c) => c === "0").length;
    const diffWaveStr = diffPairs.map((p) => p.wave).join(" | ");

    // 4B/5B
    const code5 = TABLE_4B5B[bits] ?? "10111";
    const manchBaud = rate * 2;
    const baud4b5b = rate * 1.25;

    return [
      {
        id: "cn03-s0",
        index: 0,
        operatorCall: `phy.manchester("${bits}", rule="${rule}")`,
        focusLabel: `每位中点强制跳变自带时钟：编码效率 50%，${rate} Mbps 需 ${manchBaud} MBaud`,
        focusIds: ["manch-wave"],
        kidAction: `把 "${bits}" 的每一位都切成前后两半格！在当前约定下，${rule === "hl" ? "1 是从高跳到低 (H→L)，0 是从低跳到高 (L→H)" : "1 是从低跳到高 (L→H)，0 是从高跳到低 (H→L)"}，每格正中间必跳一次，收信人绝不会数错节拍！`,
        kidWhy: `因为每传 1 比特要花 2 个半周期电平，所以频带效率只有 50%，波特率是比特率的 2 倍！`,
        formalAction: `曼彻斯特编码将 "${bits}" 映射为 [${manchPairs.map((p) => p.label).join(", ")}]；中点跳变既携带数据又提供位同步时钟，相邻位边界另产生 ${manchBoundaryTrans} 次辅助跳变，传输 ${rate} Mbps 需 ${manchBaud} MBaud。`,
        formalWhy: `IEEE 802.3 10BASE-T 标准采用 1=高→低、0=低→高（部分教材可反向约定，审题必须先看题目给的跳变定义或首比特提示）。`,
        analogyBoundary: null,
        sceneState: {
          headline: `步骤 1 · 曼彻斯特编码 "${bits}"（${rule === "hl" ? "1=H→L, 0=L→H" : "1=L→H, 0=H→L"}）`,
          formula: `每位 2 码元 → 编码效率 = 50% · 所需波特率 = 2 × ${rate} = ${manchBaud} MBaud`,
          cells: manchPairs.map((p, i) => ({
            label: `Bit ${i} = ${p.b}`,
            value: p.label,
            sub: p.first === "H" ? "中点下降沿" : "中点上升沿",
            tone: p.b === "1" ? "active" : "accent",
          })),
          row2: manchPairs.flatMap((p, i) => [
            { label: `T${i}.1`, value: p.first, sub: "前半", tone: p.first === "H" ? "ok" : "muted" },
            { label: `T${i}.2`, value: p.second, sub: "后半", tone: p.second === "H" ? "ok" : "muted" },
          ]),
          metrics: [
            { k: "原始比特", v: bits },
            { k: "中点跳变", v: "4 次 (100%)" },
            { k: "边界跳变", v: `${manchBoundaryTrans} 次` },
            { k: "所需波特率", v: `${manchBaud} MBaud` },
          ],
          invariant: `曼彻斯特编码率恒为 50% · 每位中点必有一次电平跳变`,
        },
      },
      {
        id: "cn03-s1",
        index: 1,
        operatorCall: `phy.diffManchester("${bits}", initLevel="H")`,
        focusLabel: `差分曼彻斯特：边界跳变=0、边界不变=1（共 ${zeroCount} 次边界跳变），位中点恒跳变`,
        focusIds: ["diff-manch"],
        kidAction: `差分曼彻斯特更聪明：它不死记“上坡是几”，只看新格子开头和上一格结尾有没有“突然变脸”——变脸就是 0，接着原高度走就是 1！`,
        kidWhy: `就算电线正负极插反了，每次“变不变脸”的规律丝毫不受影响，抗干扰能力比普通曼彻斯特更强！`,
        formalAction: `设前一周期末电平为 H，编码 "${bits}" 得逐位电平 [${diffWaveStr}]。其中 0 对应起始边界跳变（共 ${zeroCount} 次），1 对应起始边界无跳变（共 ${4 - zeroCount} 次），位中点仍恒跳变以维持自同步。`,
        formalWhy: `差分曼彻斯特广泛用于令牌环网（802.5），编码效率同样为 50%，但对双绞线极性反转免疫。`,
        analogyBoundary: {
          whereItBreaks: "最容易混淆：差分曼彻斯特的「位中点跳变」绝不表示 0 或 1，它只做时钟同步！",
          examTruth: `读图口诀：看「码元起始边界」——有跳变=0，无跳变=1；408 给波形反推时务必先划准周期边界线！`,
        },
        prompt: {
          question: `设前一位末尾电平为 H，采用差分曼彻斯特编码数据 "${bits}"，4 个码元起始边界共发生几次跳变？首位电平波形为？`,
          ungraded: true,
          choices: [
            {
              id: "c-dm-ok",
              label: `边界跳变 ${zeroCount} 次，首位波形 ${diffPairs[0].wave}`,
              isCorrect: true,
              feedback: `精准！数据 "${bits}" 含 ${zeroCount} 个 0（每个 0 边界跳变），首位为 ${bits[0]} 故起始为 ${diffPairs[0].start}、中点翻为 ${diffPairs[0].end}！`,
            },
            {
              id: "c-dm-flip",
              label: `边界跳变 ${4 - zeroCount === zeroCount ? zeroCount + 1 : 4 - zeroCount} 次，首位波形 ${diffPairs[0].end}→${diffPairs[0].start}`,
              isCorrect: false,
              feedback: `把 0 和 1 的边界规则记反啦！切记：边界「有跳变 = 0」，边界「无跳变 = 1」，再选一次！`,
            },
          ],
        },
        sceneState: {
          headline: `步骤 2 · 差分曼彻斯特编码 "${bits}"（初态末电平 = H）`,
          formula: `规则：边界跳变 = 0，边界保持 = 1，位中点恒跳变 → [${diffWaveStr}]`,
          cells: diffPairs.map((p, i) => ({
            label: `Bit ${i} = ${p.b}`,
            value: p.wave,
            sub: p.boundaryEdge,
            tone: p.b === "0" ? "alert" : "ok",
          })),
          row2: diffPairs.flatMap((p, i) => [
            { label: `B${i}前半`, value: p.start, sub: i === 0 ? "接H" : `接${diffPairs[i - 1].end}`, tone: p.start === "H" ? "active" : "muted" },
            { label: `B${i}后半`, value: p.end, sub: "中点翻", tone: p.end === "H" ? "active" : "muted" },
          ]),
          metrics: [
            { k: "边界跳变数", v: `${zeroCount} 次 (=0个数)` },
            { k: "极性反转", v: "解码结果不变" },
            { k: "编码效率", v: "50%" },
            { k: "所需波特率", v: `${manchBaud} MBaud` },
          ],
          invariant: `差分编码统计：边界跳变次数(${zeroCount}) == 比特 0 的个数 · 抗极性反接`,
        },
      },
      {
        id: "cn03-s2",
        index: 2,
        operatorCall: `phy.encode4B5B("${bits}") -> "${code5}"`,
        focusLabel: `4B/5B 将 "${bits}" 查表编为 5 位码组 "${code5}"，效率跃升至 80%（${baud4b5b} MBaud）`,
        focusIds: ["code-4b5b"],
        kidAction: `当网速冲到 ${rate} Mbps 时，曼彻斯特需要 ${manchBaud} MBaud 太费带宽！4B/5B 只多加 1 位变成 5 位密码 "${code5}"，保证里面 1 足够多不会丢时钟，还省了整整 ${manchBaud - baud4b5b} MBaud！`,
        kidWhy: `5 位有 32 种组合，只挑出 16 个“最多不超过 3 个连 0”的优质组合给数据用，再配合 NRZI（遇 1 翻电平）就能轻松同步时钟。`,
        formalAction: `按 IEEE 802.3u 4B/5B 查表，4 位数据 ${bits} 映射为 5 位码组 ${code5}；编码效率 = 4/5 = 80%，${rate} Mbps 快速以太网（100BASE-TX）实际线路信号速率仅需 ${rate} ÷ 0.8 = ${baud4b5b} MBaud（相对曼彻斯特节省 ${manchBaud - baud4b5b} MBaud）。`,
        formalWhy: `408 常考：为何 100BASE-TX 放弃曼彻斯特改用 4B/5B + MLT-3？核心原因就是把编码效率从 50% 提升至 80%，降低高频信号衰减。`,
        analogyBoundary: null,
        prompt: {
          question: `若在 ${rate} Mbps 链路上将曼彻斯特编码改为 4B/5B 编码，所需线路码元速率（波特率）将从 ${manchBaud} MBaud 降至多少？`,
          ungraded: true,
          choices: [
            {
              id: "c-4b5b-ok",
              label: `${baud4b5b} MBaud（编码效率 80%）`,
              isCorrect: true,
              feedback: `准确无误！${rate} × (5/4) = ${baud4b5b} MBaud，这就是 100BASE-TX 工作在 125 MBaud 的由来！`,
            },
            {
              id: "c-4b5b-bad",
              label: `${rate * 0.8} MBaud（把 4/5 乘反了）`,
              isCorrect: false,
              feedback: `4B/5B 是用 5 个传输比特承载 4 个有效数据比特，线路速率必然高于有效数据率，应乘以 5/4 而非 4/5 哦！`,
            },
          ],
        },
        sceneState: {
          headline: `步骤 3 · 4B/5B 查表编码（${bits} → ${code5}）与波特率对比`,
          formula: `效率 4/5 = 80% → 线路速率 = ${rate} × (5/4) = ${baud4b5b} MBaud（较曼彻斯特省 ${manchBaud - baud4b5b} MBaud）`,
          flow: [
            { id: "f-4b", label: `4 位原数据`, sub: bits, tone: "normal" },
            { id: "f-lut", label: `4B/5B 查表`, sub: "32 选 16 防长连0", tone: "accent" },
            { id: "f-5b", label: `5 位码组`, sub: code5, tone: "ok" },
            { id: "f-nrzi", label: `NRZI 调制`, sub: `${baud4b5b} MBaud`, tone: "active" },
          ],
          cells: [
            { label: "曼彻斯特效率", value: "50%", sub: `${manchBaud} MBaud`, tone: "alert" },
            { label: "差分曼彻斯特", value: "50%", sub: `${manchBaud} MBaud`, tone: "normal" },
            { label: "4B/5B 编码", value: "80%", sub: `${baud4b5b} MBaud`, tone: "ok" },
            { label: "带宽节省", value: `${manchBaud - baud4b5b} MBaud`, sub: "降低 37.5% 频宽", tone: "accent" },
          ],
          metrics: [
            { k: "4B → 5B", v: `${bits} → ${code5}` },
            { k: "编码效率", v: "80% (4/5)" },
            { k: "4B/5B 速率", v: `${baud4b5b} MBaud` },
            { k: "其余 16 码组", v: "帧定界/控制符" },
          ],
          invariant: `4B/5B 有效码组不含超长连 0 · 100Mbps 时线路速率恒为 125 MBaud`,
        },
      },
    ];
  },
});

/* ========================================================================== *
 *  LAB 3 (cn-lab-04): 分组交换多跳流水线时延与带宽时延积 BDP
 * ========================================================================== */
const CN_LAB_04 = hydrateLesson({
  id: "cn-lab-04",
  title: "分组交换多跳流水线时延与带宽时延积 BDP",
  subject: "CN",
  family: "cn-net",
  difficulty: "概述必考计算 #3 · 多跳流水线甘特图",
  examLinkLabel: "408 计网概述高频计算 · 存储转发总时延 / 报文 vs 分组 / BDP 管道容积",
  knowledgeId: "cn.intro.packet_delay",
  prerequisites: ["发送时延 L/R 与传播时延 d/v", "基本单位换算 (1k=10^3)"],
  learningGoal:
    "调节报文总长 M、分组大小 p 与跳数 k，在多跳存储转发甘特图上亲眼看见分组流水线并行加速，并精确推算总时延与带宽时延积 BDP。",
  zeroIntro: {
    terms: ["发送（传输）时延 L/R", "传播时延 d/v", "存储转发流水线", "带宽时延积 BDP = R × d_prop"],
    prereq: "只需会简单乘法与加法；本实验固定链路速率 R = 2 Mbps（2 kb/ms）、单跳传播时延 1 ms。",
    whyUse: "408 几乎隔年必考“报文切分组经过 k 段链路共耗时多少”与“链路中正在传播的比特数（BDP）”，画错一条时间轴就差一个 L/R！",
  },
  summaryKid:
    "把 1 辆超长货车拆成几辆小卡车过收费站：第 1 辆小车刚过第 1 站，第 2 辆就立刻进第 1 站，几段路同时跑起来快太多了！",
  summaryFormal:
    "推导 k 跳存储转发分组交换总时延 T_pkt = (n + k - 1)·(p/R) + k·d_prop，对比报文交换时延，并量化路径带宽时延积 BDP。",
  controls: [
    { id: "fileKb", label: "报文总长 M", kind: "range", min: 16, max: 64, step: 16, unit: "kb", defaultValue: 32 },
    {
      id: "pktKb",
      label: "单分组大小 p",
      kind: "select",
      options: [
        { value: 4, label: "4 kb (发1组=2ms)" },
        { value: 8, label: "8 kb (发1组=4ms)" },
        { value: 16, label: "16 kb (发1组=8ms)" },
      ],
      defaultValue: 8,
    },
    { id: "hops", label: "链路跳数 k", kind: "range", min: 2, max: 4, step: 1, unit: "跳", defaultValue: 3 },
  ],
  buildSteps(inputs): LessonStep[] {
    const fileKb = Number(inputs.fileKb ?? 32);
    const pktKb = Number(inputs.pktKb ?? 8);
    const hops = Number(inputs.hops ?? 3);

    const rateKbPerMs = 2; // 2 Mbps = 2 kb/ms
    const dPropMs = 1; // 1 ms per hop (200 km @ 2e8 m/s)
    const n = fileKb / pktKb; // exact integer >= 1
    const tTxPkt = pktKb / rateKbPerMs; // 2, 4, or 8 ms
    const tTxMsg = fileKb / rateKbPerMs;

    const totalPktMs = (n + hops - 1) * tTxPkt + hops * dPropMs;
    const totalMsgMs = hops * (tTxMsg + dPropMs);
    const savedMs = totalMsgMs - totalPktMs;
    const bdpKb = rateKbPerMs * hops * dPropMs; // kb in flight across entire path
    const bdpBytes = bdpKb * 125; // 1 kb = 1000 bits = 125 Bytes

    // Build clean pipelined Gantt bars (show up to first 4 packets so labels remain crisp)
    const shownPkts = Math.min(n, 4);
    const tones: Array<"active" | "accent" | "ok" | "normal"> = ["active", "accent", "ok", "normal"];
    const bars: Array<{ label: string; start: number; end: number; lane: number; tone: "active" | "accent" | "ok" | "normal" }> = [];
    for (let hop = 0; hop < hops; hop++) {
      for (let p = 0; p < shownPkts; p++) {
        // Packet p starts transmitting on link `hop` after arriving completely from hop-1
        const start = hop * (tTxPkt + dPropMs) + p * tTxPkt;
        const end = start + tTxPkt;
        bars.push({
          label: `H${hop + 1}:P${p + 1}`,
          start,
          end,
          lane: hop,
          tone: tones[p % tones.length],
        });
      }
    }
    const ganttMax = (shownPkts + hops - 1) * tTxPkt + hops * dPropMs;

    return [
      {
        id: "cn04-s0",
        index: 0,
        operatorCall: `net.delayAndBDP(R=2Mbps, p=${pktKb}kb, hops=${hops}, d_prop=1ms)`,
        focusLabel: `区分发送时延 ${tTxPkt}ms (L/R) 与传播时延 ${dPropMs}ms (d/v)，路径容积 BDP = ${bdpKb} kb`,
        focusIds: ["bdp-pipe"],
        kidAction: `把网线想象成一条 ${hops} 节拼接的水管：把一分组推入管口花的时间叫“发送时延”(${tTxPkt}ms)，水滴从管头流到管尾花的时间叫“传播时延”(${hops}ms)，整根管子装满水正好装下 ${bdpKb} 千比特（BDP）！`,
        kidWhy: `BDP 就像“以比特为单位的管道容积”——只有当在途数据接近 BDP 时，整条高速链路才算被真正填满！`,
        formalAction: `单跳发送时延 t_tx = p/R = ${pktKb}kb / 2Mbps = ${tTxPkt} ms；总传播时延 = ${hops}×${dPropMs} = ${hops} ms；端到端带宽时延积 BDP = R × (${hops}·d_prop) = 2Mbps × ${hops}ms = ${bdpKb} kb（${bdpBytes} B）。`,
        formalWhy: `408 高频概念辨析：提高链路带宽 R 仅缩短发送时延，不缩短电磁波传播时延；但会按比例增大 BDP！`,
        analogyBoundary: {
          whereItBreaks: "把 10Mbps 宽带升级成 100Mbps，并不会让电信号在光纤里飞得更快（传播速度仍约 2×10^8 m/s）！",
          examTruth: "考场铁律：带宽 R 决定「每秒能塞进链路多少比特」（缩短 L/R），距离与介质决定「每比特跑完链路多久」（d/v）！",
        },
        sceneState: {
          headline: `步骤 1 · 四类时延拆解与管道容积 BDP = ${bdpKb} kb`,
          formula: `t_tx = ${pktKb}kb / 2Mbps = ${tTxPkt}ms · 总传播 = ${hops}ms · BDP = 2Mbps × ${hops}ms = ${bdpKb}kb`,
          flow: [
            { id: "n-src", label: "源主机", sub: `切 ${n} 组×${pktKb}kb`, tone: "normal" },
            { id: "n-r", label: `${hops - 1} 台路由器`, sub: "存储转发", tone: "accent" },
            { id: "n-pipe", label: `总长 ${hops * 200}km`, sub: `传播 ${hops}ms`, tone: "active" },
            { id: "n-dst", label: "目的主机", sub: `BDP=${bdpKb}kb`, tone: "ok" },
          ],
          cells: [
            { label: "单分组发送 t_tx", value: `${tTxPkt} ms`, sub: `p/R`, tone: "active" },
            { label: "单跳传播 d_prop", value: `${dPropMs} ms`, sub: "200km/2e8", tone: "normal" },
            { label: "端到端 BDP", value: `${bdpKb} kb`, sub: `${bdpBytes} B 在途`, tone: "ok" },
            { label: "切分分组数 n", value: `${n} 组`, sub: `${fileKb}÷${pktKb}`, tone: "accent" },
          ],
          metrics: [
            { k: "链路速率 R", v: "2 Mbps" },
            { k: "单跳传播", v: `${dPropMs} ms` },
            { k: "路径 BDP", v: `${bdpKb} kb` },
            { k: "单组发送", v: `${tTxPkt} ms` },
          ],
          invariant: `BDP = 带宽 × 传播时延 = ${bdpKb} kb · 速率单位严格采用 1k = 10^3`,
        },
      },
      {
        id: "cn04-s1",
        index: 1,
        operatorCall: `net.pipelineSim(n=${n}, hops=${hops}, t_tx=${tTxPkt}ms, d_prop=${dPropMs}ms)`,
        focusLabel: `${hops} 跳存储转发流水线：首组到达后，后续 ${n - 1} 组每 ${tTxPkt}ms 紧随抵达`,
        focusIds: ["gantt-pipe"],
        kidAction: `看下面 ${hops} 条车道的时间轴：P1 刚跑完第 1 跳进入第 2 跳，第 1 跳空出来立刻就开始发 P2！这就是多跳“接力流水线”！`,
        kidWhy: `每个分组只用等第 1 组走完前 ${hops - 1} 跳的“启动延迟”，后面就像传送带一样每隔 ${tTxPkt}ms 蹦出一个分组！`,
        formalAction: `展示前 ${shownPkts} 个分组在 ${hops} 段链路（H1..H${hops}）的发送时间片：任意分组必须完整到达上一路由器（存储转发）才能在下一跳起发，故相邻跳偏移 t_tx + d_prop = ${tTxPkt + dPropMs} ms；全 ${n} 组总耗时 = (${n}+${hops}-1)×${tTxPkt} + ${hops}×${dPropMs} = ${totalPktMs} ms。`,
        formalWhy: `当各跳带宽相同时，流水线瓶颈为单分组发送时延 t_tx；若存在慢速瓶颈链路，则总时延由最大发送时延决定（n-1 倍乘在瓶颈链路 t_tx_max 上）！`,
        analogyBoundary: null,
        sceneState: {
          headline: `步骤 2 · ${hops} 跳存储转发流水线甘特图（展示前 ${shownPkts}/${n} 组，单位 ms）`,
          formula: `首组抵达 = ${hops}×(${tTxPkt}+${dPropMs}) = ${hops * (tTxPkt + dPropMs)}ms · 全 ${n} 组完成 = ${totalPktMs}ms`,
          bars,
          maxTime: ganttMax,
          metrics: [
            { k: "分组数 n", v: `${n} 组` },
            { k: "链路跳数 k", v: `${hops} 跳` },
            { k: "首组抵达", v: `${hops * (tTxPkt + dPropMs)} ms` },
            { k: "全部完成", v: `${totalPktMs} ms` },
          ],
          invariant: `存储转发约束：同一分组第 j+1 跳起发时刻 ≥ 第 j 跳发送完毕 + 传播时延`,
        },
      },
      {
        id: "cn04-s2",
        index: 2,
        operatorCall: `net.compareSwitching(msg=${totalMsgMs}ms, pkt=${totalPktMs}ms)`,
        focusLabel: `报文交换 ${totalMsgMs}ms vs 分组交换 ${totalPktMs}ms，切分组节省 ${savedMs}ms`,
        focusIds: ["switch-cmp"],
        kidAction: `如果不切分组整块发（报文交换），每个路由器都要等整整 ${tTxMsg}ms 收完才能往下传，一共花 ${totalMsgMs}ms；切成 ${n} 个分组后只需 ${totalPktMs}ms，立省 ${savedMs}ms！`,
        kidWhy: `不过分组也不是越小越好——现实里每个分组都要贴“快递单（首部）”，切得太碎反而全在传快递单！`,
        formalAction: `不计首部开销时，报文交换耗时 k·(M/R + d_prop) = ${totalMsgMs} ms；分组交换耗时 (n+k-1)·(p/R) + k·d_prop = ${totalPktMs} ms，节省 (k-1)·(n-1)·(p/R) = ${savedMs} ms。`,
        formalWhy: `408 真题常给分组首部长度 h，令总长对 p 求导即可求出使总时延最小的最优分组载荷大小 p_opt！`,
        analogyBoundary: null,
        prompt: {
          question: `M=${fileKb}kb 切成 ${n} 个 ${pktKb}kb 分组（不计首部），经 ${hops} 段 2Mbps/1ms 链路存储转发，全部到达目的主机需多久？`,
          ungraded: true,
          choices: [
            {
              id: "c-pkt-ok",
              label: `${totalPktMs} ms（比报文交换快 ${savedMs} ms）`,
              isCorrect: true,
              feedback: `完全准确！(${n}+${hops}-1)×${tTxPkt} + ${hops}×${dPropMs} = ${totalPktMs} ms！`,
            },
            {
              id: "c-pkt-msg",
              label: `${totalMsgMs} ms（每跳都按整报文重新串行算）`,
              isCorrect: false,
              feedback: `那是未切分的报文交换耗时，分组交换在多跳之间是流水线并行的，再核对一下公式 (n+k-1)·t_tx + k·d_prop！`,
            },
            {
              id: "c-pkt-miss-prop",
              label: `${(n + hops - 1) * tTxPkt} ms（漏加了 ${hops} 跳传播时延）`,
              isCorrect: false,
              feedback: `只算了发送时延哦，别忘了加上端到端传播时延 ${hops}×${dPropMs} = ${hops} ms！`,
            },
          ],
        },
        sceneState: {
          headline: `步骤 3 · 报文交换 vs 分组交换总时延量化对比`,
          formula: `T_pkt = (${n} + ${hops} - 1)×${tTxPkt} + ${hops}×${dPropMs} = ${totalPktMs}ms vs T_msg = ${totalMsgMs}ms`,
          cells: [
            { label: "报文交换 (整发)", value: `${totalMsgMs} ms`, sub: `${hops}×(${tTxMsg}+${dPropMs})`, tone: "alert" },
            { label: "分组交换 (流水线)", value: `${totalPktMs} ms`, sub: `(${n + hops - 1})×${tTxPkt}+${hops}`, tone: "ok" },
            { label: "流水线节省", value: `${savedMs} ms`, sub: savedMs > 0 ? "并行收益显著" : "单分组无并行", tone: "accent" },
          ],
          row2: [
            { label: "发送总分量", value: `${(n + hops - 1) * tTxPkt} ms`, sub: `(n+k-1)·t_tx`, tone: "active" },
            { label: "传播总分量", value: `${hops * dPropMs} ms`, sub: `k·d_prop`, tone: "normal" },
            { label: "路径 BDP", value: `${bdpKb} kb`, sub: `${bdpBytes} B`, tone: "ok" },
          ],
          metrics: [
            { k: "T_pkt", v: `${totalPktMs} ms` },
            { k: "T_msg", v: `${totalMsgMs} ms` },
            { k: "提速节省", v: `${savedMs} ms` },
            { k: "公式速记", v: "(n+k-1)t+kd" },
          ],
          invariant: `节省时延 (${savedMs}ms) == (k-1)(n-1)·t_tx (${(hops - 1) * (n - 1) * tTxPkt}ms)`,
        },
      },
    ];
  },
});

/* ========================================================================== *
 *  LAB 4 (cn-lab-05): CRC 循环冗余校验模 2 除法与零比特填充透明传输
 * ========================================================================== */
const CN_LAB_05 = hydrateLesson({
  id: "cn-lab-05",
  title: "CRC 循环冗余校验模 2 除法与零比特填充透明传输",
  subject: "CN",
  family: "cn-net",
  difficulty: "数据链路层核心 #4 · 模 2 异或实战",
  examLinkLabel: "408 链路层必考手算 · CRC 生成多项式求 FCS / 检错校验 / HDLC 零比特填充",
  knowledgeId: "cn.datalink.crc",
  prerequisites: ["按位异或 XOR（同0异1）", "二进制多项式表示"],
  learningGoal:
    "自选 6 位数据、生成多项式 G(x) 与单比特干扰位，完整推演补零模 2 除法求 FCS、接收端余数检错，以及 HDLC 遇到 5 个连续 1 自动插 0 的透明传输机制。",
  zeroIntro: {
    terms: ["生成多项式 G(x)", "模 2 除法（无借位异或）", "帧检验序列 FCS", "零比特填充（5连1插0）"],
    prereq: "只需会 1 XOR 1 = 0、1 XOR 0 = 1（相同得 0，不同得 1，永远不借位！）。",
    whyUse: "CRC 求余数和 HDLC 零比特填充是 408 数据链路层几乎零失误的送分计算题，亲手算两遍永不出错！",
  },
  summaryKid:
    "发快递前先算一个防伪验证码（FCS）贴在箱尾，路上哪怕被蹭坏 1 位数字，收件人一除余数不为 0 就立刻抓包！还要防止正文假装“箱子封条”，每逢 5 个 1 就塞个 0 隔开！",
  summaryFormal:
    "执行 M(x)·2^r mod2 G(x) 生成 r 位 FCS，演示接收端模 2 整除判定与单比特差错检出，并完成面向比特的 HDLC 零比特填充/去填充透明传输。",
  controls: [
    {
      id: "dataBits",
      label: "6 位待发数据 M",
      kind: "select",
      options: [
        { value: "101001", label: "101001" },
        { value: "110101", label: "110101" },
        { value: "100110", label: "100110" },
        { value: "111010", label: "111010" },
      ],
      defaultValue: "101001",
    },
    {
      id: "genPoly",
      label: "生成多项式 G(x)",
      kind: "select",
      options: [
        { value: "1101", label: "x³+x²+1 (1101, r=3)" },
        { value: "1011", label: "x³+x+1 (1011, r=3)" },
        { value: "10011", label: "x⁴+x+1 (10011, r=4)" },
      ],
      defaultValue: "1101",
    },
    { id: "flipBit", label: "信道翻转位 (0=无错)", kind: "range", min: 0, max: 6, step: 1, defaultValue: 0 },
  ],
  buildSteps(inputs): LessonStep[] {
    const dataBits = String(inputs.dataBits ?? "101001");
    const genPoly = String(inputs.genPoly ?? "1101");
    const flipBit = Number(inputs.flipBit ?? 0);

    const r = genPoly.length - 1;
    const padded = dataBits + "0".repeat(r);
    const { quotient, remainder: fcs } = crcMod2Div(padded, genPoly);
    const txFrame = dataBits + fcs;

    const rxArr = txFrame.split("");
    if (flipBit >= 1 && flipBit <= rxArr.length) {
      rxArr[flipBit - 1] = rxArr[flipBit - 1] === "1" ? "0" : "1";
    }
    const rxFrame = rxArr.join("");
    const rxCheck = crcMod2Div(rxFrame, genPoly);
    const rxOk = /^0+$/.test(rxCheck.remainder);

    // Wrong FCS choice guaranteed distinct from fcs
    const wrongFcs = fcs
      .split("")
      .map((c, idx) => (idx === fcs.length - 1 ? (c === "1" ? "0" : "1") : c))
      .join("");

    // Bit stuffing demo payload guaranteed to contain >= 1 run of five 1s
    const rawStream = `${dataBits}1111101`;
    const { stuffed, insertedCount } = bitStuff(rawStream);

    return [
      {
        id: "cn05-s0",
        index: 0,
        operatorCall: `crc.encode(M="${dataBits}", G="${genPoly}") -> FCS="${fcs}"`,
        focusLabel: `先在 M 后补 r=${r} 个 0 得 ${padded}，模 2 除以 ${genPoly} 得 r 位余数 FCS=${fcs}`,
        focusIds: ["crc-fcs"],
        kidAction: `除数 "${genPoly}" 长 ${genPoly.length} 位，所以先在数据 "${dataBits}" 尾巴粘上 ${r} 个 0，再用“同 0 异 1 不借位”做长除法，剩下的 ${r} 位小尾巴 "${fcs}" 就是防伪码 FCS！`,
        kidWhy: `把防伪码 "${fcs}" 替换掉刚才补的 ${r} 个 0，拼成整帧 "${txFrame}"，它就能被除数 "${genPoly}" 刚好整除啦！`,
        formalAction: `G(x) 阶数 r = ${genPoly.length} - 1 = ${r}；构造被除数 M·2^${r} = ${padded}，执行模 2 除法（每步按最高位是否为 1 决定商 1/0 并异或 G），得商 ${quotient}、${r} 位余数 FCS = ${fcs}，发送帧 T = ${txFrame}。`,
        formalWhy: `注意 FCS 位数严格等于 G(x) 的最高次数 r（即除数位宽减 1），即使余数高位为 0 也必须补齐前导 0 到 r 位！`,
        analogyBoundary: null,
        sceneState: {
          headline: `步骤 1 · CRC 模 2 除法生成 FCS（r=${r} 位）`,
          formula: `${padded} ÷₂ ${genPoly} → 商=${quotient}，余数 FCS = ${fcs} → 发送帧 ${txFrame}`,
          cells: [
            { label: "原数据 M (6b)", value: dataBits, sub: "有效载荷", tone: "normal" },
            { label: `补零 M·2^${r}`, value: padded, sub: `后补 ${r} 个 0`, tone: "active" },
            { label: "生成串 G", value: genPoly, sub: `阶数 r=${r}`, tone: "accent" },
            { label: `余数 FCS (${r}b)`, value: fcs, sub: "拼入帧尾", tone: "ok" },
          ],
          row2: txFrame.split("").map((bit, idx) => ({
            label: idx < dataBits.length ? `M${idx}` : `F${idx - dataBits.length}`,
            value: bit,
            sub: idx < dataBits.length ? "数据" : "FCS",
            tone: idx < dataBits.length ? "active" : "ok",
          })),
          metrics: [
            { k: "多项式阶数 r", v: `${r} bit` },
            { k: "模 2 商", v: quotient },
            { k: "校验码 FCS", v: fcs },
            { k: "完整发送帧", v: txFrame },
          ],
          invariant: `模 2 整除不变式：(${txFrame}) mod2 (${genPoly}) == ${"0".repeat(r)}`,
        },
      },
      {
        id: "cn05-s1",
        index: 1,
        operatorCall: `crc.verify(rx="${rxFrame}", G="${genPoly}", flipBit=${flipBit}) -> rem="${rxCheck.remainder}"`,
        focusLabel: rxOk
          ? `无差错到达：余数 ${rxCheck.remainder} 全 0 → 接收该帧`
          : `第 ${flipBit} 位翻转：余数 ${rxCheck.remainder} ≠ 0 → 检出差错并丢弃！`,
        focusIds: ["crc-check"],
        kidAction: rxOk
          ? `整箱数据 "${rxFrame}" 平安到达，收件人拿同一个密码 "${genPoly}" 一除，余数全是 0 (${rxCheck.remainder})，放心签收！`
          : `糟了！第 ${flipBit} 位在半路被雷劈翻转了！收件人用 "${genPoly}" 一除，算出余数 "${rxCheck.remainder}" 不是全 0，立刻把坏帧扔进垃圾桶！`,
        kidWhy: `只要生成多项式首尾都是 1，任何单比特翻转都会让余数非零，100% 能被抓出来！`,
        formalAction: `接收帧 ${rxFrame}${flipBit > 0 ? `（第 ${flipBit} 位发生误码）` : "（无误码）"} 除以 ${genPoly} 得余数 R = ${rxCheck.remainder}。${rxOk ? "R=0 判定无比特差错并交付上层。" : "R≠0 检出传输差错，链路层直接丢弃该帧（不主动纠错）。"}`,
        formalWhy: `CRC 能检测所有单比特、双比特（合适 G(x)）、奇数个错误（含 x+1 因子）及所有长度 ≤ r 的突发错误。`,
        analogyBoundary: {
          whereItBreaks: "以太网收到余数全 0 只叫「无差错接受」，并不等于「可靠传输」——坏帧被丢弃后链路层不管重传！",
          examTruth: "408 必考辨析：CRC + 丢弃只能防比特错，防不了帧丢失、帧重复、帧失序；可靠传输需配合确认与重传机制！",
        },
        prompt: {
          question: `数据 M=${dataBits}、生成多项式 G=${genPoly}（r=${r}）算出的 FCS 与完整发送帧分别是？`,
          ungraded: true,
          choices: [
            {
              id: "c-crc-ok",
              label: `FCS=${fcs}，发送帧 ${txFrame}`,
              isCorrect: true,
              feedback: `完全正确！将 ${padded} 模 2 除以 ${genPoly} 余 ${fcs}，拼接后恰好可被 ${genPoly} 整除！`,
            },
            {
              id: "c-crc-bad",
              label: `FCS=${wrongFcs}，发送帧 ${dataBits + wrongFcs}`,
              isCorrect: false,
              feedback: `验证一下：把 ${dataBits + wrongFcs} 除以 ${genPoly} 余数不为 0 哦，再检查一遍最后一步异或！`,
            },
          ],
        },
        sceneState: {
          headline: `步骤 2 · 接收端 CRC 校验（${flipBit === 0 ? "无干扰" : `第 ${flipBit} 位翻转`}）`,
          formula: `收帧 ${rxFrame} ÷₂ ${genPoly} → 余数 ${rxCheck.remainder}（${rxOk ? "全0·接收" : "非0·丢弃"}）`,
          flow: [
            { id: "c-tx", label: "发送帧 T", sub: txFrame, tone: "normal" },
            { id: "c-ch", label: flipBit === 0 ? "理想信道" : `误码 @Bit${flipBit}`, sub: flipBit === 0 ? "0 翻转" : "1 位受损", tone: flipBit === 0 ? "ok" : "alert" },
            { id: "c-rx", label: "接收端模2除", sub: `余数 ${rxCheck.remainder}`, tone: rxOk ? "ok" : "alert" },
            { id: "c-act", label: rxOk ? "无差错接受" : "检错丢弃", sub: rxOk ? "交付上层" : "不纠错", tone: rxOk ? "active" : "alert" },
          ],
          cells: rxFrame.split("").map((bit, idx) => ({
            label: `B${idx + 1}`,
            value: bit,
            sub: idx + 1 === flipBit ? "已翻转!" : idx < dataBits.length ? "M" : "FCS",
            tone: idx + 1 === flipBit ? "alert" : idx < dataBits.length ? "normal" : "accent",
          })),
          metrics: [
            { k: "干扰位", v: flipBit === 0 ? "无" : `第 ${flipBit} 位` },
            { k: "接收余数", v: rxCheck.remainder },
            { k: "检错判定", v: rxOk ? "通过 (全0)" : "出错丢弃!" },
            { k: "差错处理", v: "仅检错不纠错" },
          ],
          invariant: `CRC 校验结论：余数全 0 接受、非 0 必丢弃 · 帧长 ${txFrame.length} bit`,
        },
      },
      {
        id: "cn05-s2",
        index: 2,
        operatorCall: `hdlc.bitStuff("${rawStream}") -> "${stuffed}"`,
        focusLabel: `HDLC 帧定界符 01111110：扫描到每 5 个连续 1 立即插 0（共插入 ${insertedCount} 个 0）`,
        focusIds: ["bit-stuff"],
        kidAction: `帧头和帧尾都贴着特殊封条 "01111110"（中间有 6 个连 1）。为了防止正文里不小心撞脸，发件人只要看见 5 个连着的 1，就顺手塞进 1 个 0 拆散它们！`,
        kidWhy: `收件人拆包时也做相反动作：只要看见 5 个 1 后面跟着 0，就把那个 0 抽掉扔了，一字不差还原正文！`,
        formalAction: `对载荷比特流 ${rawStream} 执行零比特填充：每出现 5 个连续 1 紧随插入 1 个 0（共插入 ${insertedCount} 位），输出 ${stuffed}，确保帧内永不出现 6 个连续 1（与定界符 01111110 严格区分），实现任意比特流的透明传输。`,
        formalWhy: `408 高频坑点：即便 5 个连续 1 后面原本就是 0（如 111110），发送端也必须再插入一个 0 变成 1111100，否则接收端去填充时会误删原数据里的 0！`,
        analogyBoundary: null,
        prompt: {
          question: `若正文原数据中出现片段 "111110"，经 HDLC 零比特填充后实际在链路上传输的比特串是什么？`,
          ungraded: true,
          choices: [
            {
              id: "c-st-ok",
              label: "1111100（见 5 个连 1 必无条件插 0）",
              isCorrect: true,
              feedback: `完全正确！接收端见 5 个 1 后的 0 会直接删掉，只有插成 1111100 才能无损还原 111110！`,
            },
            {
              id: "c-st-bad",
              label: "111110（后面本来就是 0，不用再插）",
              isCorrect: false,
              feedback: `踩中 408 经典坑啦！如果不插，接收端看到 5 个 1 后的 0 会把它当填充位删掉，原数据就错成 11111 了！`,
            },
          ],
        },
        sceneState: {
          headline: `步骤 3 · HDLC 零比特填充实现透明传输（防撞定界符 01111110）`,
          formula: `原流 ${rawStream} → 遇 5 连 1 插 0（+${insertedCount} 位）→ ${stuffed}`,
          cells: [
            { label: "帧定界符 Flag", value: "01111110", sub: "6 个连续 1", tone: "alert" },
            { label: "待填充载荷", value: rawStream, sub: `${rawStream.length} bit`, tone: "normal" },
            { label: "填充后载荷", value: stuffed, sub: `${stuffed.length} bit (+${insertedCount})`, tone: "ok" },
          ],
          row2: [
            { label: "发送端规则", value: "5连1 → 插0", sub: "不管下一位是啥", tone: "active" },
            { label: "接收端逆操作", value: "5连1后0 → 删0", sub: "5连1后1 → 定界符", tone: "accent" },
          ],
          metrics: [
            { k: "定界符", v: "0x7E (6连1)" },
            { k: "插入 0 个数", v: `${insertedCount} 位` },
            { k: "去填充校验", v: "100% 无损还原" },
            { k: "对比字节填充", v: "比特流更省开销" },
          ],
          invariant: `透明传输不变式：填充后载荷中最大连续 1 长度 ≤ 5 · 绝不伪造 01111110`,
        },
      },
    ];
  },
});

/* ========================================================================== *
 *  LAB 5 (cn-lab-06): 停止-等待、GBN 与 SR 滑动窗口大小及信道利用率
 * ========================================================================== */
const CN_LAB_06 = hydrateLesson({
  id: "cn-lab-06",
  title: "停止-等待、GBN 与 SR 滑动窗口大小及信道利用率",
  subject: "CN",
  family: "cn-net",
  difficulty: "链路层核心大题 #5 · 窗口上限与利用率",
  examLinkLabel: "408 链路层超高频 · Wt+Wr≤2^n / GBN vs SR 窗口上限 / U=min(1, Wt/(1+2a))",
  knowledgeId: "cn.datalink.arq",
  prerequisites: ["二进制序号空间 2^n", "往返时延 RTT = 2·T_prop"],
  learningGoal:
    "自由切换 SW / GBN / SR 协议、序号比特数 n 与传播发送比 a，动态推导最大合法发送/接收窗口，并在时间轴上精确算出信道利用率 U。",
  zeroIntro: {
    terms: ["发送窗口 Wt / 接收窗口 Wr", "后退 N 帧 GBN（累计确认）", "选择重传 SR（逐帧确认）", "信道利用率 U"],
    prereq: "只需知道 2^2=4、2^3=8、2^4=16，理解「发一帧花 T，等回信花 RTT = 2aT」。",
    whyUse: "408 几乎每年都会考滑动窗口最大尺寸（Wt ≤ 2^n-1 vs 2^(n-1)）和信道利用率 U，公式极简却极易混用 GBN 与 SR！",
  },
  summaryKid:
    "停止-等待是寄 1 封信就坐等回信；GBN 是一口气连寄好几封，丢了 1 封就从它开始全重寄；SR 最省力，只重寄丢的那 1 封！",
  summaryFormal:
    "验证 Wt + Wr ≤ 2^n 序号防重叠约束，量化 SW(1,1)、GBN(2^n-1,1)、SR(2^(n-1),2^(n-1)) 窗口尺寸及信道利用率 U = min(1, Wt / (1 + 2a))。",
  controls: [
    {
      id: "proto",
      label: "ARQ 协议",
      kind: "select",
      options: [
        { value: "sw", label: "停止-等待 (SW)" },
        { value: "gbn", label: "后退 N 帧 (GBN)" },
        { value: "sr", label: "选择重传 (SR)" },
      ],
      defaultValue: "gbn",
    },
    { id: "seqBits", label: "帧序号位数 n", kind: "range", min: 2, max: 4, step: 1, unit: "bit", defaultValue: 3 },
    {
      id: "rttRatio",
      label: "传播发送比 a=Tp/Tf",
      kind: "select",
      options: [
        { value: 1, label: "a=1 (周期=3Tf)" },
        { value: 2, label: "a=2 (周期=5Tf)" },
        { value: 4, label: "a=4 (周期=9Tf)" },
        { value: 6, label: "a=6 (周期=13Tf)" },
      ],
      defaultValue: 2,
    },
  ],
  buildSteps(inputs): LessonStep[] {
    const proto = String(inputs.proto ?? "gbn");
    const n = Number(inputs.seqBits ?? 3);
    const a = Number(inputs.rttRatio ?? 2);

    const seqSpace = 1 << n;
    const wt = proto === "sw" ? 1 : proto === "gbn" ? seqSpace - 1 : seqSpace / 2;
    const wr = proto === "sr" ? seqSpace / 2 : 1;
    const protoName = proto === "sw" ? "停止-等待 SW" : proto === "gbn" ? "后退 N 帧 GBN" : "选择重传 SR";

    const cycle = 1 + 2 * a; // in units of T_frame (neglecting T_ack)
    const utilRaw = wt / cycle;
    const util = Math.min(1, utilRaw);
    const utilPct = (util * 100).toFixed(1) + "%";
    const saturated = wt >= cycle;

    const minBitsGbn = Math.ceil(Math.log2(cycle + 1));
    const minBitsSr = Math.ceil(Math.log2(2 * cycle));

    // Timeline bars for 1 full cycle of length `cycle` (capped display at cycle)
    const shownTx = Math.min(wt, cycle);
    const bars: Array<{ label: string; start: number; end: number; lane: number; tone: "active" | "accent" | "ok" | "alert" }> = [];
    for (let i = 0; i < shownTx; i++) {
      bars.push({
        label: `F${i}`,
        start: i,
        end: i + 1,
        lane: 0,
        tone: i === 0 ? "ok" : "active",
      });
    }
    if (shownTx < cycle) {
      bars.push({
        label: `等待ACK空闲 (${cycle - shownTx}Tf)`,
        start: shownTx,
        end: cycle,
        lane: 0,
        tone: "alert",
      });
    }
    // Lane 1: ACK0 propagation return
    bars.push({
      label: `F0传播+ACK0返回 (RTT=${2 * a}Tf)`,
      start: 1,
      end: cycle,
      lane: 1,
      tone: "accent",
    });

    const wrongWt = proto === "gbn" ? seqSpace : proto === "sr" ? seqSpace - 1 : 2;
    const wrongUtilPct = (Math.min(1, wrongWt / cycle) * 100).toFixed(1) + "%";

    return [
      {
        id: "cn06-s0",
        index: 0,
        operatorCall: `arq.windowBounds(proto="${proto}", n=${n}) -> Wt=${wt}, Wr=${wr}`,
        focusLabel: `${n} 位序号空间 2^${n}=${seqSpace}，${protoName} 最大合法窗口 Wt=${wt}、Wr=${wr}`,
        focusIds: ["win-bounds"],
        kidAction: `一共只有 ${seqSpace} 个号码牌（0 ~ ${seqSpace - 1}）循环用！为了防止旧包裹和新包裹拿重号，${protoName} 最多允许同时寄出 Wt=${wt} 个未签收包裹，收件箱大小为 Wr=${wr}！`,
        kidWhy: `发送窗口加上接收窗口永远不能超过号码牌总数 ${seqSpace}（Wt + Wr ≤ 2^n），否则一轮回信全丢就会分不清是新包还是重发包！`,
        formalAction: `序号位宽 n=${n} 时空间为 2^${n}=${seqSpace}。恒满足 Wt + Wr ≤ 2^n：SW 固定 (1,1)；GBN 因 Wr=1 故 Wt_max = 2^n - 1 = ${seqSpace - 1}；SR 因需 Wr ≤ Wt 且对称，故 Wt_max = Wr_max = 2^(n-1) = ${seqSpace / 2}。当前 ${protoName} 取 (${wt}, ${wr})。`,
        formalWhy: `408 必背三组上限：SW(1,1)、GBN(2^n-1, 1)、SR(2^(n-1), 2^(n-1))；特别注意 SR 若 Wr > Wt 毫无意义（永远收不到超出发送窗口的帧）。`,
        analogyBoundary: {
          whereItBreaks: `GBN 即使接收窗口只有 1，发送窗口也绝不能取满 2^${n}=${seqSpace}！`,
          examTruth: `若 GBN 取 Wt=2^n，发出 0..${seqSpace - 1} 后 ACK 全丢，发送方重传 0 号帧时接收方已期待下一轮 0 号新帧，将发生不可察觉的数据错收！`,
        },
        sceneState: {
          headline: `步骤 1 · ${protoName} 窗口上限约束（n=${n} bit，空间 ${seqSpace}）`,
          formula: `Wt(${wt}) + Wr(${wr}) = ${wt + wr} ≤ 2^${n} (${seqSpace}) · 序号防歧义通过`,
          cells: [
            { label: "停止-等待 SW", value: "Wt=1, Wr=1", sub: "n ≥ 1 bit 即可", tone: proto === "sw" ? "ok" : "muted" },
            { label: "后退 N 帧 GBN", value: `Wt≤${seqSpace - 1}, Wr=1`, sub: `2^${n}-1`, tone: proto === "gbn" ? "ok" : "muted" },
            { label: "选择重传 SR", value: `Wt≤${seqSpace / 2}, Wr≤${seqSpace / 2}`, sub: `2^(${n}-1)`, tone: proto === "sr" ? "ok" : "muted" },
          ],
          row2: [
            { label: "当前 Wt", value: String(wt), sub: "连续可发帧数", tone: "active" },
            { label: "当前 Wr", value: String(wr), sub: "乱序缓存帧数", tone: "accent" },
            { label: "窗口和 Wt+Wr", value: `${wt + wr} / ${seqSpace}`, sub: "满足 ≤ 2^n", tone: "ok" },
          ],
          metrics: [
            { k: "序号空间", v: `0..${seqSpace - 1} (${seqSpace})` },
            { k: "发送窗口 Wt", v: String(wt) },
            { k: "接收窗口 Wr", v: String(wr) },
            { k: "跑满需 n", v: `GBN:${minBitsGbn}b / SR:${minBitsSr}b` },
          ],
          invariant: `滑动窗口不变式：Wt(${wt}) + Wr(${wr}) ≤ 2^${n}(${seqSpace}) 且 Wr ≤ Wt`,
        },
      },
      {
        id: "cn06-s1",
        index: 1,
        operatorCall: `arq.utilization(Wt=${wt}, a=${a}) -> U=${utilPct}`,
        focusLabel: `一个 RTT 周期 = (1+2a)Tf = ${cycle}Tf，最多发 ${wt} 帧 → 利用率 U = ${utilPct}`,
        focusIds: ["arq-util"],
        kidAction: `寄出第 0 号信花 1 格时间，等它跑过去再带回信一共要等 ${2 * a} 格（总周期 ${cycle} 格）。这期间你能一口气连发 ${shownTx} 封信，${saturated ? "完全不用停手，信道利用率直接拉满 100%！" : `发完还得干等 ${cycle - shownTx} 格空闲，利用率 ${utilPct}！`}`,
        kidWhy: `如果窗口 Wt 已经大于等于 ${cycle}，第 0 封信的回信早就回来把窗口向前推了，发送端就能一刻不停地连发！`,
        formalAction: `忽略确认帧发送时延（T_ack ≈ 0），发送方发完首个周期窗口至收到首个 ACK 的间隔为 T_f + 2T_p = (1 + 2a)T_f = ${cycle}T_f。周期内发送 ${wt} 帧占用 ${wt}T_f，故最大信道利用率 U = min(1, ${wt}/${cycle}) = ${utilPct}。`,
        formalWhy: `408 必考坑：当 Wt > 1 + 2a 时，绝不能算出大于 100% 的利用率！必须截断为 min(1, Wt/(1+2a)) = 100%！`,
        analogyBoundary: null,
        sceneState: {
          headline: `步骤 2 · 单周期流水线与信道利用率 U = min(1, ${wt}/${cycle}) = ${utilPct}`,
          formula: `周期 = T_f + RTT = (1 + 2×${a})T_f = ${cycle}T_f · 有效发送 = min(${wt}, ${cycle})T_f`,
          bars,
          maxTime: cycle,
          metrics: [
            { k: "比值 a=Tp/Tf", v: String(a) },
            { k: "单周期长", v: `${cycle} Tf` },
            { k: "周期发帧", v: `${shownTx} / ${wt} 帧` },
            { k: "信道利用率 U", v: utilPct },
          ],
          invariant: `利用率有界校验：0 < U(${utilPct}) ≤ 100% · ${saturated ? "已达流水线满载" : "受限于窗口大小 Wt"}`,
        },
      },
      {
        id: "cn06-s2",
        index: 2,
        operatorCall: `arq.lossRecovery(proto="${proto}", lostFrame="F1")`,
        focusLabel: `若 F1 丢失而 F2.. 到达：${proto === "sr" ? "SR 缓存乱序帧仅重传 F1" : proto === "gbn" ? "GBN 丢弃乱序帧，超时重传 F1 及后续全部" : "SW 仅单帧超时重传"}`,
        focusIds: ["arq-recovery"],
        kidAction:
          proto === "sr"
            ? `如果 1 号信丢了但 2 号到了，SR 收件箱够大（Wr=${wr}），先把 2 号好好存起来，只让寄件人补寄 1 号就行！`
            : proto === "gbn"
              ? `如果 1 号信丢了，GBN 收件箱只有 1 格（Wr=1），后面到的 2 号、3 号全被扔掉，寄件人只能倒回去从 1 号开始全部重寄！`
              : `停止-等待一次只寄 1 封，丢了就等闹钟响重寄这一封，逻辑最简单但最慢！`,
        kidWhy: `GBN 靠“累计确认”省了缓存却怕高误码率；SR 用“逐帧确认+乱序缓存”换来低重传代价，但需要接收端加缓冲与独立计时器。`,
        formalAction: `差错恢复机制对比：${proto === "sr" ? "SR 对每个已发送帧设独立计时器，接收方缓存失序正确帧并逐帧 ACK，仅重传丢失帧" : proto === "gbn" ? "GBN 采用累计确认（ACK_k 确认 ≤k 全部帧），接收方丢弃任何失序帧并重发最近按序 ACK，超时回退重传窗口内所有未确认帧" : "SW 等价于 Wt=Wr=1 的特例，每帧必停等 ACK，无流水线并行"}。`,
        formalWhy: `若链路误码率高且带宽时延积大，GBN 一次丢包将引发整窗重传导致吞吐暴跌，此时 SR 显著优于 GBN。`,
        analogyBoundary: null,
        prompt: {
          question: `采用 ${protoName}、${n} 位帧序号、a=${a}（忽略 T_ack），最大合法发送窗口 Wt 与理想最高信道利用率 U 分别是？`,
          ungraded: true,
          choices: [
            {
              id: "c-arq-ok",
              label: `Wt = ${wt}，U = ${utilPct}`,
              isCorrect: true,
              feedback: `完全正确！${protoName} 最大 Wt=${wt}，代入 min(1, ${wt}/${cycle}) 得 ${utilPct}！`,
            },
            {
              id: "c-arq-bad",
              label: `Wt = ${wrongWt}，U = ${wrongUtilPct}`,
              isCorrect: false,
              feedback: `核对一下 ${protoName} 的窗口上限公式（SW:1, GBN:2^n-1, SR:2^(n-1)），再算一次！`,
            },
          ],
        },
        sceneState: {
          headline: `步骤 3 · ${protoName} 差错重传策略与三协议全景对比`,
          formula: `F1 丢失时：${proto === "sr" ? "SR 缓存 F2.. 并单帧重传 F1" : proto === "gbn" ? "GBN 丢弃 F2.. 并回退全窗重传" : "SW 单帧停等超时重传"}`,
          flow: [
            { id: "r-tx", label: "发送端窗口", sub: `Wt = ${wt}`, tone: "normal" },
            { id: "r-loss", label: "假设 F1 丢失", sub: "F2 正常到达", tone: "alert" },
            { id: "r-rx", label: `接收端 (Wr=${wr})`, sub: proto === "sr" ? "缓存 F2, ACK2" : "丢弃 F2, 重发ACK0", tone: proto === "sr" ? "ok" : "accent" },
            { id: "r-re", label: "重传动作", sub: proto === "sr" ? "仅重传 F1" : proto === "gbn" ? "重传 F1,F2..." : "仅重传当前帧", tone: "active" },
          ],
          cells: [
            { label: "确认方式", value: proto === "sr" ? "逐帧确认" : "累计确认", sub: proto === "sr" ? "无累计语义" : "ACK_k 确认≤k", tone: "active" },
            { label: "乱序缓存", value: proto === "sr" ? `需要 (${wr}帧)` : "不需要", sub: "Wr 决定", tone: "accent" },
            { label: "计时器数", value: proto === "sr" ? `${wt} 个独立` : "1 个全局", sub: "队首帧计时", tone: "normal" },
            { label: "当前利用率", value: utilPct, sub: `a=${a}, Wt=${wt}`, tone: "ok" },
          ],
          metrics: [
            { k: "协议", v: protoName },
            { k: "确认机制", v: proto === "sr" ? "单帧 ACK" : "累计 ACK" },
            { k: "满载最小 n", v: `${proto === "sr" ? minBitsSr : minBitsGbn} bit` },
            { k: "利用率 U", v: utilPct },
          ],
          invariant: `协议特征校验通过 · GBN(Wr=1 累计确认) vs SR(Wr>1 乱序缓存单帧重传)`,
        },
      },
    ];
  },
});

/* ========================================================================== *
 *  LAB 6 (cn-lab-07): 以太网 CSMA/CD 争用期 2τ、最小帧长与二进制指数退避
 * ========================================================================== */
const CN_LAB_07 = hydrateLesson({
  id: "cn-lab-07",
  title: "以太网 CSMA/CD 争用期 2τ、最小帧长与二进制指数退避",
  subject: "CN",
  family: "cn-net",
  difficulty: "局域网高频必考 #6 · 2τ 与退避实算",
  examLinkLabel: "408 以太网压轴计算 · 最坏碰撞 2τ / L_min=2τ·R / 截断二进制指数退避",
  knowledgeId: "cn.datalink.csmacd",
  prerequisites: ["传播时延 τ=d/v", "2 的幂次与等概率区间"],
  learningGoal:
    "调节以太网速率 R、总线长度 d 与连续碰撞次数 k，亲眼推导最坏碰撞时刻 2τ、最小帧长 L_min 与第 k 次碰撞的截断二进制指数退避区间。",
  zeroIntro: {
    terms: ["先听后发、边发边听", "争用期（碰撞窗口）2τ", "最小帧长 L_min = 2τ·R", "截断二进制指数退避"],
    prereq: "只需记住铜缆电波传播速度 v = 2×10^8 m/s（即每 200 米耗时 1 μs）。",
    whyUse: "408 几乎隔年必考“给定速率和缆长求最小帧长”以及“第 k 次碰撞后最多/平均等待几个争用期”，套牢公式直接拿满分！",
  },
  summaryKid:
    "大家共用一根传声筒说话：如果最坏情况传声筒传个来回要 2τ 秒，你说话长度必须撑满 2τ 秒，才能保证撞车时你还没闭嘴；撞车后就掷骰子躲开，越撞骰子面越多！",
  summaryFormal:
    "推导半双工总线以太网争用期 2τ = 2d/v、最小帧长 L_min = 2τ·R，以及第 k 次碰撞后 m=min(k,10) 的退避集合 {0..2^m-1} 与 k=16 丢弃规则。",
  controls: [
    {
      id: "rateMbps",
      label: "以太网速率 R",
      kind: "select",
      options: [
        { value: 10, label: "10 Mbps" },
        { value: 100, label: "100 Mbps" },
        { value: 1000, label: "1000 Mbps (千兆)" },
      ],
      defaultValue: 10,
    },
    {
      id: "distM",
      label: "总线最大距离 d",
      kind: "select",
      options: [
        { value: 200, label: "200 m (τ=1μs)" },
        { value: 1000, label: "1000 m (τ=5μs)" },
        { value: 2000, label: "2000 m (τ=10μs)" },
        { value: 5000, label: "5000 m (τ=25μs)" },
      ],
      defaultValue: 2000,
    },
    { id: "collK", label: "连续碰撞次数 k", kind: "range", min: 1, max: 12, step: 1, defaultValue: 3 },
  ],
  buildSteps(inputs): LessonStep[] {
    const rate = Number(inputs.rateMbps ?? 10);
    const dist = Number(inputs.distM ?? 2000);
    const k = Number(inputs.collK ?? 3);

    const tauUs = dist / 200; // v = 200 m/us
    const rtt2TauUs = 2 * tauUs;
    const minBits = Math.round(rate * rtt2TauUs); // Mbps * us = bits!
    const minBytes = minBits / 8;

    const m = Math.min(k, 10);
    const setSize = 1 << m;
    const maxR = setSize - 1;
    const maxWaitUs = maxR * rtt2TauUs;
    const avgWaitUs = (maxR / 2) * rtt2TauUs;
    const truncated = k > 10;

    return [
      {
        id: "cn07-s0",
        index: 0,
        operatorCall: `csmacd.contentionWindow(d=${dist}m, v=2e8m/s) -> 2τ=${rtt2TauUs}us`,
        focusLabel: `单程传播 τ=${tauUs}μs，最坏碰撞在 t=τ-δ 处发生、t=2τ=${rtt2TauUs}μs 传回发送方 A`,
        focusIds: ["csmacd-2tau"],
        kidAction: `站点 A 在 t=0 开始讲话，声音跑到另一端 B 要花 τ=${tauUs} 微秒。偏偏 B 在声音到达前最后一瞬间也开口撞上了，撞车回声再跑回 A 又花 τ=${tauUs} 微秒——所以 A 最晚要在 2τ=${rtt2TauUs} 微秒才能听见“撞车啦”！`,
        kidWhy: `一旦熬过前 2τ=${rtt2TauUs} 微秒还没撞车，说明全网所有人都听见你在发，剩下的半截绝不可能再撞车！`,
        formalAction: `总线最大单程传播时延 τ = d / v = ${dist} / (2×10^8) = ${tauUs} μs；最坏情形下远端站 B 在 t = τ - δ 时刻侦听信道仍空闲而发帧，冲突信号传回 A 耗时近 2τ = ${rtt2TauUs} μs，故称 2τ 为争用期（碰撞窗口）。`,
        formalWhy: `半双工以太网靠边发送边检测碰撞（CD），因此必须在发送结束前覆盖整个争用期 2τ；全双工交换以太网已无需 CSMA/CD。`,
        analogyBoundary: null,
        sceneState: {
          headline: `步骤 1 · 最坏碰撞时序推演：争用期 2τ = ${rtt2TauUs} μs`,
          formula: `τ = ${dist}m ÷ 200m/μs = ${tauUs}μs → 最坏检测耗时 = 2τ = ${rtt2TauUs}μs`,
          bars: [
            { label: `A发帧→抵B (τ=${tauUs}μs)`, start: 0, end: tauUs, lane: 0, tone: "active" },
            { label: `碰撞回传A (τ=${tauUs}μs)`, start: tauUs, end: rtt2TauUs, lane: 0, tone: "alert" },
            { label: `B在t=τ-δ发帧发生碰撞!`, start: Math.max(0, tauUs - tauUs * 0.2), end: rtt2TauUs, lane: 1, tone: "accent" },
          ],
          maxTime: rtt2TauUs,
          metrics: [
            { k: "总线距离 d", v: `${dist} m` },
            { k: "传播速度 v", v: "2×10^8 m/s" },
            { k: "单程 τ", v: `${tauUs} μs` },
            { k: "争用期 2τ", v: `${rtt2TauUs} μs` },
          ],
          invariant: `最坏冲突检测时间恒为 2τ = ${rtt2TauUs} μs · 熬过 2τ 后绝不再碰撞`,
        },
      },
      {
        id: "cn07-s1",
        index: 1,
        operatorCall: `csmacd.minFrameLen(R=${rate}Mbps, 2τ=${rtt2TauUs}us) -> ${minBits}bit (${roundStr(minBytes)}B)`,
        focusLabel: `发送时延 ≥ 2τ ⇒ L_min = 2τ · R = ${minBits} bit（${roundStr(minBytes)} B）`,
        focusIds: ["csmacd-lmin"],
        kidAction: `为了让 A 在 ${rtt2TauUs} 微秒内还没发完帧（还在线听碰撞），在 ${rate} Mbps 网速下，一个帧至少得有 ${minBits} 比特（${roundStr(minBytes)} 字节）长才行！`,
        kidWhy: `如果帧太短早就发完走人了，后面撞车回声传回来时 A 根本不知道刚才那帧已经毁了！`,
        formalAction: `要求帧发送时延 L/R ≥ 2τ，解得最小帧长 L_min = 2τ·R = ${rtt2TauUs}μs × ${rate}Mbps = ${minBits} bit = ${roundStr(minBytes)} B（IEEE 802.3 10Mbps 标准按 2τ=51.2μs 规定最小帧长 64B = 512 bit，不足 64B 填 0）。`,
        formalWhy: `速率提升 10 倍（如 10M → 100M）时，若要维持 64B 最小帧长不变，最大总线缆长必须缩短为原来的 1/10！`,
        analogyBoundary: {
          whereItBreaks: "最小帧长 64B 不是以太网在任何缆长、任何速率下的天然定律，而是 10Mbps 配 51.2μs 争用期的标准折中！",
          examTruth: `408 题干若给出了具体 d 和 R，必须严格用 L_min = (2d/v)·R 现算（本题=${roundStr(minBytes)}B），绝不可盲填 64B！`,
        },
        prompt: {
          question: `在速率 R=${rate} Mbps、总线最大距离 d=${dist} m（v=2×10⁸ m/s）的 CSMA/CD 链路中，最小帧长 L_min 应为多少？`,
          ungraded: true,
          choices: [
            {
              id: "c-lmin-ok",
              label: `${minBits} bit（${roundStr(minBytes)} B）`,
              isCorrect: true,
              feedback: `完全准确！2τ = ${rtt2TauUs} μs，L_min = ${rtt2TauUs}×${rate} = ${minBits} bit（${roundStr(minBytes)} B）！`,
            },
            {
              id: "c-lmin-half",
              label: `${minBits / 2} bit（${roundStr(minBytes / 2)} B，漏乘了 2）`,
              isCorrect: false,
              feedback: `漏乘 2 啦！碰撞信号需要跑一个「往返 2τ」才能传回发送端，不能只用单程 τ 哦！`,
            },
          ],
        },
        sceneState: {
          headline: `步骤 2 · 最小帧长 L_min = 2τ·R = ${minBits} bit (${roundStr(minBytes)} B)`,
          formula: `L_min / R ≥ 2τ → L_min = ${rtt2TauUs}μs × ${rate}Mbps = ${minBits} bit = ${roundStr(minBytes)} B`,
          flow: [
            { id: "m-d", label: `距离 d=${dist}m`, sub: `2τ=${rtt2TauUs}μs`, tone: "normal" },
            { id: "m-r", label: `速率 ${rate}Mbps`, sub: `${rate} bit/μs`, tone: "accent" },
            { id: "m-b", label: `最小帧 ${minBits}b`, sub: `${roundStr(minBytes)} 字节`, tone: "ok" },
            { id: "m-std", label: "802.3 基准", sub: "64B (512b)", tone: minBytes <= 64 ? "active" : "alert" },
          ],
          cells: [
            { label: "理论最小帧(bit)", value: `${minBits} b`, sub: "2τ · R", tone: "ok" },
            { label: "理论最小帧(B)", value: `${roundStr(minBytes)} B`, sub: "÷ 8", tone: "active" },
            { label: "与 64B 对比", value: minBytes <= 64 ? "≤ 64B 安全" : "> 64B 需扩帧/缩缆", sub: "802.3标准线", tone: minBytes <= 64 ? "ok" : "alert" },
            { label: "收到短于 L_min", value: "视作碰撞碎片", sub: "直接丢弃", tone: "normal" },
          ],
          metrics: [
            { k: "争用期 2τ", v: `${rtt2TauUs} μs` },
            { k: "L_min(bit)", v: `${minBits} bit` },
            { k: "L_min(Byte)", v: `${roundStr(minBytes)} B` },
            { k: "关系法则", v: "L_min ∝ d · R" },
          ],
          invariant: `帧发送时延 (${roundStr(minBits / rate)}μs) == 争用期 2τ (${rtt2TauUs}μs) · 碰撞必在发完前检出`,
        },
      },
      {
        id: "cn07-s2",
        index: 2,
        operatorCall: `csmacd.backoff(k=${k}) -> m=${m}, r in [0..${maxR}]`,
        focusLabel: `第 ${k} 次碰撞：截断指数 m = min(${k}, 10) = ${m}，从 {0..${maxR}} 选 r 等 r·2τ`,
        focusIds: ["csmacd-backoff"],
        kidAction: `撞车后发完强化干扰信号，双方开始掷有 ${setSize} 个面的大骰子（点数 0 ~ ${maxR}），掷到几就退让几个争用期！${truncated ? `注意第 ${k} 次已经超过 10 次上限，骰子面数封顶锁在 1024 面不再翻倍！` : "每次重撞骰子面数翻倍，迅速错开人群！"}`,
        kidWhy: `如果连续撞满 16 次还发不出去，说明网络彻底堵死了，网卡就果断放弃该帧并向上层报错！`,
        formalAction: `截断二进制指数退避：取 m = min(k, 10) = ${m}，从离散集合 {0, 1, ..., ${maxR}}（共 ${setSize} 项）等概率随机抽取 r，退避时延 = r × 2τ ∈ [0, ${maxWaitUs} μs]，期望等待 ${roundStr(avgWaitUs, 1)} μs。当 k = 16 时丢弃帧并向上层报告。`,
        formalWhy: `动态退避让轻载时等待极短、重载时迅速拉开重传间隔降低再次碰撞概率；408 极爱考 k=11/12 时的截断封顶值 2^10 - 1 = 1023！`,
        analogyBoundary: null,
        prompt: {
          question: `当前连续发生第 k=${k} 次碰撞时，截断二进制指数退避算法抽取随机整数 r 的集合与最大退避争用期个数分别是？`,
          ungraded: true,
          choices: [
            {
              id: "c-bo-ok",
              label: `{0, 1, ..., ${maxR}}（最多等 ${maxR} 个 2τ，共 ${setSize} 种）`,
              isCorrect: true,
              feedback: `完全准确！m = min(${k}, 10) = ${m}，故 r ∈ [0, 2^${m}-1] = [0, ${maxR}]！`,
            },
            {
              id: "c-bo-bad",
              label: `{0, 1, ..., ${(1 << k) === setSize ? setSize : (1 << k) - 1}}（未按 10 截断或忘减 1）`,
              isCorrect: false,
              feedback: `注意两条铁律：① 指数上限截断在 m=min(k,10)；② 集合从 0 开始到 2^m - 1 结束（共 2^m 个值），再选一次！`,
            },
          ],
        },
        sceneState: {
          headline: `步骤 3 · 截断二进制指数退避（第 k=${k} 次碰撞，m=${m}）`,
          formula: `m = min(${k}, 10) = ${m} → r ∈ {0..${maxR}} → 等待 r×${rtt2TauUs}μs（上限 ${maxWaitUs}μs）`,
          cells: [
            { label: "碰撞次数 k", value: `k = ${k}`, sub: k >= 16 ? "丢弃报错" : truncated ? "已触发 m=10 截断!" : "未达截断", tone: truncated ? "alert" : "active" },
            { label: "截断指数 m", value: `m = ${m}`, sub: "min(k, 10)", tone: "accent" },
            { label: "随机集合", value: `0 .. ${maxR}`, sub: `共 ${setSize} 个值`, tone: "ok" },
            { label: "最大等待时间", value: `${maxWaitUs} μs`, sub: `均值 ${roundStr(avgWaitUs, 1)}μs`, tone: "normal" },
          ],
          row2: [
            { label: "单次零撞概率", value: `1 / ${setSize}`, sub: "两站选同 r 才重撞", tone: "active" },
            { label: "封顶截断点", value: "k = 10 (1024)", sub: "k=11..15 均用 m=10", tone: "accent" },
            { label: "彻底放弃阈值", value: "k = 16 丢帧", sub: "向上层报告失败", tone: "alert" },
          ],
          metrics: [
            { k: "m = min(k,10)", v: String(m) },
            { k: "集合大小 2^m", v: String(setSize) },
            { k: "最大退避", v: `${maxR}×2τ` },
            { k: "放弃门限", v: "k = 16 次" },
          ],
          invariant: `截断退避不变式：1 ≤ k ≤ 15 时 m=min(k,10)=${m} · k=16 停止重传`,
        },
      },
    ];
  },
});

/* ========================================================================== *
 *  LAB 7 (cn-lab-08): 802.11 无线局域网 CSMA/CA 与 RTS/CTS 解决隐蔽站
 * ========================================================================== */
const CN_LAB_08 = hydrateLesson({
  id: "cn-lab-08",
  title: "802.11 无线局域网 CSMA/CA 与 RTS/CTS 解决隐蔽站",
  subject: "CN",
  family: "cn-net",
  difficulty: "无线局域网高频 #7 · NAV 预约与隐蔽站",
  examLinkLabel: "408 Wi-Fi 必考 · 为何不用 CD / SIFS<DIFS / RTS-CTS-NAV / 四地址帧",
  knowledgeId: "cn.datalink.csmaca",
  prerequisites: ["有线 CSMA/CD 基本思想", "无线信号覆盖半径"],
  learningGoal:
    "开关 RTS/CTS 预约机制并调节退避槽数与 DATA 长度，观察隐蔽站 C 如何从盲目撞车转变为监听 CTS 设置 NAV 静默避让，掌握 802.11 帧间间隔与四地址含义。",
  zeroIntro: {
    terms: ["隐蔽站问题（Hidden Terminal）", "CSMA/CA（碰撞避免）", "帧间间隔 SIFS < DIFS", "网络分配向量 NAV（虚拟载波监听）"],
    prereq: "只需想象 A 和 C 离得太远互相听不见，但都能被中间的路由器 B 听见。",
    whyUse: "408 经常把有线 CSMA/CD 和无线 CSMA/CA 放一起对比，并考 RTS/CTS 的 NAV 预约覆盖范围与 802.11 数据帧的 3 个地址字段！",
  },
  summaryKid:
    "A 和 C 隔着一堵墙听不见对方，容易同时喊中间的 B 撞车！于是 A 先喊“我要发言（RTS）”，中间的 B 大声广播“A 发言，其他人闭嘴一会儿（CTS+NAV）”，墙另一边的 C 听见就乖乖安静啦！",
  summaryFormal:
    "对比 802.11 基本访问与 RTS/CTS 虚拟载波监听时序，精确计算 NAV(RTS) 与 NAV(CTS) 冻结时长，并解析基础设施模式 802.11 帧地址字段语义。",
  controls: [
    {
      id: "useRts",
      label: "RTS/CTS 预约开关",
      kind: "select",
      options: [
        { value: "off", label: "关闭 RTS/CTS（基本访问）" },
        { value: "on", label: "开启 RTS/CTS 虚拟载波监听" },
      ],
      defaultValue: "on",
    },
    { id: "cwSlots", label: "随机退避槽数", kind: "range", min: 2, max: 10, step: 2, unit: "slot", defaultValue: 4 },
    { id: "dataSlots", label: "DATA 帧时长", kind: "range", min: 8, max: 20, step: 4, unit: "slot", defaultValue: 12 },
  ],
  buildSteps(inputs): LessonStep[] {
    const useRts = String(inputs.useRts ?? "on") === "on";
    const cw = Number(inputs.cwSlots ?? 4);
    const dataS = Number(inputs.dataSlots ?? 12);

    const DIFS = 3;
    const SIFS = 1;
    const RTS = 2;
    const CTS = 2;
    const ACK = 2;

    const navRts = SIFS + CTS + SIFS + dataS + SIFS + ACK; // dataS + 7
    const navCts = SIFS + dataS + SIFS + ACK; // dataS + 4

    const totalSlots = useRts
      ? DIFS + cw + RTS + SIFS + CTS + SIFS + dataS + SIFS + ACK
      : DIFS + cw + dataS + SIFS + ACK;
    const effPct = ((dataS / totalSlots) * 100).toFixed(1) + "%";

    const bars: Array<{ label: string; start: number; end: number; lane: number; tone: "normal" | "active" | "alert" | "ok" | "accent" }> = [];
    let t = 0;
    bars.push({ label: `DIFS`, start: t, end: t + DIFS, lane: 0, tone: "normal" });
    t += DIFS;
    bars.push({ label: `退避${cw}`, start: t, end: t + cw, lane: 0, tone: "accent" });
    t += cw;
    if (useRts) {
      bars.push({ label: `RTS`, start: t, end: t + RTS, lane: 0, tone: "active" });
      t += RTS;
      t += SIFS;
      const ctsStart = t;
      bars.push({ label: `CTS`, start: ctsStart, end: ctsStart + CTS, lane: 0, tone: "ok" });
      t = ctsStart + CTS;
      // Hidden station C hears CTS and sets NAV = navCts!
      bars.push({
        label: `隐蔽站C听CTS设NAV静默 (${navCts} slot · 无碰撞!)`,
        start: t,
        end: t + navCts,
        lane: 1,
        tone: "ok",
      });
      t += SIFS;
      bars.push({ label: `DATA (${dataS})`, start: t, end: t + dataS, lane: 0, tone: "active" });
      t += dataS + SIFS;
      bars.push({ label: `ACK`, start: t, end: t + ACK, lane: 0, tone: "ok" });
    } else {
      const dataStart = t;
      bars.push({ label: `A发DATA (${dataS})`, start: dataStart, end: dataStart + dataS, lane: 0, tone: "active" });
      // Hidden station C cannot hear A -> transmits during DATA -> collision!
      bars.push({
        label: `隐蔽站C听不见A误发→在B处碰撞!`,
        start: dataStart + 2,
        end: dataStart + dataS,
        lane: 1,
        tone: "alert",
      });
      t = dataStart + dataS + SIFS;
      bars.push({ label: `ACK失败`, start: t, end: t + ACK, lane: 0, tone: "alert" });
    }

    return [
      {
        id: "cn08-s0",
        index: 0,
        operatorCall: `wifi.whyCA(hiddenStation="C", AP="B")`,
        focusLabel: `无线三大障碍：发射功率压倒接收、隐蔽站互听不见 → 只能碰撞避免 CA + 确认 ACK`,
        focusIds: ["wifi-hidden"],
        kidAction: `A 和 C 都在中间无线路由器 B 的覆盖圈里，但 A 和 C 彼此隔太远听不见对方！而且无线网卡自己发信号时震耳欲聋，根本听不见别人撞上来！`,
        kidWhy: `所以 802.11 只能“尽量避免撞车（CA）”，外加每发完一帧都必须等接收方回一个 ACK 才算成功！`,
        formalAction: `802.11 放弃 CSMA/CD 改用 CSMA/CA 的两大原因：① 硬件自干扰大、动态范围要求极高，难以边发边检测碰撞；② 存在隐蔽站（Hidden Station），发端侦听信道空闲不代表收端无碰撞。通过 DIFS 抢占、随机退避与 SIFS 高优回复 ACK 实现可靠交付。`,
        formalWhy: `帧间间隔大小关系必考：SIFS（最短，用于 ACK/CTS/分片）< PIFS < DIFS（最长，用于竞争发新数据帧），保证回复控制帧绝不被新数据抢占！`,
        analogyBoundary: {
          whereItBreaks: "CSMA/CA 的「碰撞避免」绝不代表 0 碰撞（两个站若在 DIFS 后随机退避倒计时同时归零仍会撞）！",
          examTruth: "408 必考：无线链路发完 DATA 后若未在超时前收到 ACK，才判定发送失败并按二进制指数退避重传！",
        },
        sceneState: {
          headline: `步骤 1 · 隐蔽站拓扑与 802.11 帧间间隔优先级（SIFS < DIFS）`,
          formula: `A ↔ B 可达 · C ↔ B 可达 · A ✕ C 不可达（隐蔽站）· SIFS(1) < DIFS(3)`,
          flow: [
            { id: "w-a", label: "站点 A (发送方)", sub: "听不见 C", tone: "active" },
            { id: "w-b", label: "接收方 / AP (B)", sub: "A 与 C 交叠区", tone: "accent" },
            { id: "w-c", label: "隐蔽站 C", sub: "听不见 A", tone: "alert" },
          ],
          cells: [
            { label: "SIFS (最短)", value: `${SIFS} slot`, sub: "ACK/CTS/DATA高优", tone: "ok" },
            { label: "DIFS (较长)", value: `${DIFS} slot`, sub: "竞争发送新帧", tone: "active" },
            { label: "随机退避", value: `${cw} slot`, sub: "信道忙则冻结倒数", tone: "accent" },
            { label: "碰撞检测 CD", value: "不支持", sub: "靠超时缺 ACK 判错", tone: "alert" },
          ],
          metrics: [
            { k: "物理机制", v: "CSMA/CA + ACK" },
            { k: "间隔排序", v: "SIFS < PIFS < DIFS" },
            { k: "退避倒数", v: "忙时冻结非清零" },
            { k: "当前预约", v: useRts ? "RTS/CTS 开启" : "基本访问" },
          ],
          invariant: `802.11 协议铁律：SIFS < DIFS · 仅发送端在信道空闲期间递减退避计时器`,
        },
      },
      {
        id: "cn08-s1",
        index: 1,
        operatorCall: `wifi.timeline(useRts=${useRts}, cw=${cw}, data=${dataS}) -> total=${totalSlots}slots`,
        focusLabel: useRts
          ? `开启 RTS/CTS：B 广播 CTS 令隐蔽站 C 冻结 NAV=${navCts} slot，保护 DATA 零碰撞`
          : `关闭 RTS/CTS：隐蔽站 C 误判空闲撞毁长达 ${dataS} slot 的 DATA 帧`,
        focusIds: ["wifi-nav"],
        kidAction: useRts
          ? `看两行时间轴：A 先发短短的 RTS，B 立刻回广播 CTS，隐蔽站 C 听见 CTS 后在心里的闹钟（NAV）定好 ${navCts} 格倒计时，全程乖乖闭嘴直到 ACK 结束！`
          : `关闭 RTS/CTS 后，A 直接发大块 DATA，隐蔽站 C 完全听不见 A，中途插话导致 B 处惨烈撞车，浪费了整整 ${dataS} 格时间！`,
        kidWhy: `RTS 和 CTS 都很短，就算碰巧撞了损失也极小；一旦 CTS 发出，整个 B 周围的隐蔽站都被 NAV 管住了！`,
        formalAction: useRts
          ? `预约全流程 DIFS(${DIFS})+退避(${cw})+RTS(${RTS})+SIFS(${SIFS})+CTS(${CTS})+SIFS(${SIFS})+DATA(${dataS})+SIFS(${SIFS})+ACK(${ACK}) = ${totalSlots} slot；其中 RTS 携带 NAV=${navRts}，CTS 携带 NAV=${navCts}，隐蔽站 C 收到 CTS 立即静默 ${navCts} slot，有效载荷占比 ${effPct}。`
          : `基本访问流程 DIFS(${DIFS})+退避(${cw})+DATA(${dataS})+SIFS(${SIFS})+ACK(${ACK}) = ${totalSlots} slot（无冲突时有效率 ${effPct}），但无法通知隐蔽站 C，高负载长帧时极易发生隐蔽站冲突。`,
        formalWhy: `短数据帧开启 RTS/CTS 会增加握手开销降低吞吐，故真实网卡设有 RTS Threshold：仅当帧长超过阈值时才启用 RTS/CTS！`,
        analogyBoundary: null,
        sceneState: {
          headline: `步骤 2 · ${useRts ? `RTS/CTS + NAV 虚拟载波监听（总 ${totalSlots} slot）` : `基本访问时序（隐蔽站冲突风险 · ${totalSlots} slot）`}`,
          formula: useRts
            ? `NAV(RTS)=${navRts} slot · NAV(CTS)=SIFS+DATA+SIFS+ACK=${navCts} slot · 载荷占比=${effPct}`
            : `无 RTS/CTS 预约 → 隐蔽站 C 侦听不到 A，中途发射撞毁 DATA(${dataS} slot)`,
          bars,
          maxTime: totalSlots,
          metrics: [
            { k: "总占用时长", v: `${totalSlots} slot` },
            { k: "NAV(RTS)", v: `${navRts} slot` },
            { k: "NAV(CTS)", v: `${navCts} slot` },
            { k: "载荷时间比", v: effPct },
          ],
          invariant: `NAV 预约覆盖精准至 ACK 结束：NAV(CTS) = 2·SIFS + DATA + ACK = ${navCts} slot`,
        },
      },
      {
        id: "cn08-s2",
        index: 2,
        operatorCall: `wifi.frameAddresses(mode="infra_to_AP")`,
        focusLabel: `802.11 基础设施数据帧三地址分工（ToDS=1, FromDS=0）与 NAV 精准计算`,
        focusIds: ["wifi-addr"],
        kidAction: `Wi-Fi 快递单上足足印了 3 个主要 MAC 地址：地址 1 写“下一站接货的路由器 AP”，地址 2 写“发货的手机 A”，地址 3 写“最终收件人目标主机”！`,
        kidWhy: `因为无线数据先飞到 AP，再由 AP 转进有线局域网交给最终主机，所以比以太网的 2 个地址多出 1 个地址字段！`,
        formalAction: `802.11 数据帧首部含 4 个地址槽（仅无线自组网桥接 WDS 时用满 4 地址）。基础设施模式下主机 A 经 AP 发往目的主机 D（去往 DS=1, 来自 DS=0）：地址1 = 接收端(AP BSSID)，地址2 = 发送端(A)，地址3 = 最终目的(D)；若 AP 发往 A（去往 DS=0, 来自 DS=1）：地址1 = 目的(A)，地址2 = 发送端(AP)，地址3 = 原始源站！`,
        formalWhy: `408 必考记忆铁律：地址 1 永远是「当前无线跳的直接接收者 RA」，地址 2 永远是「当前无线跳的直接发送者 TA」！`,
        analogyBoundary: null,
        prompt: {
          question: `开启 RTS/CTS 且 DATA=${dataS} slot、SIFS=1、ACK=2 时，隐蔽站 C 收到 B 广播的 CTS 后，其 NAV 静默时长应设为多少？`,
          ungraded: true,
          choices: [
            {
              id: "c-nav-ok",
              label: `${navCts} slot（覆盖 SIFS + DATA + SIFS + ACK）`,
              isCorrect: true,
              feedback: `完全正确！CTS 必须保护随后的整个 DATA 与 ACK 交互，1 + ${dataS} + 1 + 2 = ${navCts} slot！`,
            },
            {
              id: "c-nav-only-data",
              label: `${dataS} slot（仅覆盖 DATA 传输时长）`,
              isCorrect: false,
              feedback: `不够哦！如果 DATA 刚结束 C 就抢信道发帧，会把 B 回复给 A 的 ACK 撞毁！必须把 SIFS 和 ACK 也包进 NAV！`,
            },
            {
              id: "c-nav-rts",
              label: `${navRts} slot（误把 RTS 的 NAV 值当成 CTS 的值）`,
              isCorrect: false,
              feedback: `${navRts} slot 是 RTS 里的 NAV（比 CTS 多了 SIFS+CTS 这 3 槽），CTS 发出后剩余预约时间是 ${navCts} slot！`,
            },
          ],
        },
        sceneState: {
          headline: `步骤 3 · 802.11 帧地址字段映射与 NAV 预约核对`,
          formula: `基础设施 A→AP→D (ToDS=1,FromDS=0)：Addr1=AP(RA) | Addr2=A(TA) | Addr3=D(DA)`,
          cells: [
            { label: "地址 1 (RA)", value: "MAC_AP", sub: "无线直达接收方", tone: "ok" },
            { label: "地址 2 (TA)", value: "MAC_A", sub: "无线直达发送方", tone: "active" },
            { label: "地址 3 (DA)", value: "MAC_D", sub: "最终目的主机", tone: "accent" },
            { label: "地址 4", value: "仅自组网用", sub: "ToDS=FromDS=1", tone: "muted" },
          ],
          row2: [
            { label: "下行 AP→A (0,1)", value: "A1=A, A2=AP", sub: "A3=原始源MAC", tone: "normal" },
            { label: "RTS 预约 NAV", value: `${navRts} slot`, sub: "保护 CTS+DATA+ACK", tone: "active" },
            { label: "CTS 预约 NAV", value: `${navCts} slot`, sub: "令隐蔽站静默", tone: "ok" },
          ],
          metrics: [
            { k: "Addr1 恒为", v: "直接接收端 RA" },
            { k: "Addr2 恒为", v: "直接发送端 TA" },
            { k: "NAV(CTS)", v: `${navCts} slot` },
            { k: "帧校验", v: "32位 CRC (FCS)" },
          ],
          invariant: `802.11 地址铁律：A1=RA、A2=TA 恒不变 · AP 仅在链路层桥接不改 IP`,
        },
      },
    ];
  },
});

/* ========================================================================== *
 *  LAB 8 (cn-lab-09): 以太网交换机自学习转发表与 IEEE 802.1Q VLAN 广播域隔离
 * ========================================================================== */
const CN_LAB_09 = hydrateLesson({
  id: "cn-lab-09",
  title: "以太网交换机自学习转发表与 IEEE 802.1Q VLAN 广播域隔离",
  subject: "CN",
  family: "cn-net",
  difficulty: "链路层高频 #8 · 冲突域与广播域隔离",
  examLinkLabel: "408 交换机与 VLAN 必考 · 自学习源MAC / 广播域数 / 802.1Q 4B 标签",
  knowledgeId: "cn.datalink.vlan",
  prerequisites: ["48位 MAC 地址与广播地址 FF-FF-FF-FF-FF-FF", "以太网帧基本格式"],
  learningGoal:
    "选择源主机、目的帧类型（未知单播/已知单播/广播/跨VLAN）与上联端口模式（Access/Trunk），动态演练交换机自学习源 MAC、同 VLAN 转发隔离与 802.1Q 4B 打标过程。",
  zeroIntro: {
    terms: ["交换机自学习（只学源 MAC）", "冲突域 vs 广播域", "VLAN 虚拟局域网", "IEEE 802.1Q（4B 标签 / 12位 VID）"],
    prereq: "只需知道普通交换机每个接口是一个独立冲突域，但默认所有接口在同一个广播域。",
    whyUse: "408 近年（含 2022/2023/2025）反复考查交换机自学习表项、VLAN 广播能到哪些主机，以及 Trunk 口 802.1Q 帧长度变化！",
  },
  summaryKid:
    "交换机像聪明的前台：只记“谁从哪扇门走进来”（自学习）；划了 VLAN 就像把大楼隔成 10 号班和 20 号班，10 号班拿大喇叭广播，20 号班一点也听不见！",
  summaryFormal:
    "模拟二层以太网交换机基于源 MAC 自学习、基于 (VLAN, 目的MAC) 查表过滤/泛洪，以及 IEEE 802.1Q Trunk 干道 4 字节标签封装机制。",
  controls: [
    {
      id: "srcHost",
      label: "发送主机",
      kind: "select",
      options: [
        { value: "A", label: "主机 A (P1 · VLAN 10)" },
        { value: "B", label: "主机 B (P2 · VLAN 10)" },
        { value: "C", label: "主机 C (P3 · VLAN 20)" },
      ],
      defaultValue: "A",
    },
    {
      id: "dstMode",
      label: "目的帧类型",
      kind: "select",
      options: [
        { value: "broadcast", label: "广播帧 FF-FF-FF-FF-FF-FF" },
        { value: "unicast_unknown", label: "同 VLAN 未知单播" },
        { value: "unicast_known", label: "同 VLAN 已知单播" },
        { value: "cross_vlan", label: "跨 VLAN 单播 (给异组)" },
      ],
      defaultValue: "broadcast",
    },
    {
      id: "trunkMode",
      label: "P5 级联口模式",
      kind: "select",
      options: [
        { value: "trunk", label: "Trunk 干道 (打 802.1Q 标签)" },
        { value: "access", label: "Access 端口 (剥离标签)" },
      ],
      defaultValue: "trunk",
    },
  ],
  buildSteps(inputs): LessonStep[] {
    const srcHost = String(inputs.srcHost ?? "A");
    const dstMode = String(inputs.dstMode ?? "broadcast");
    const trunkMode = String(inputs.trunkMode ?? "trunk");

    const hosts = [
      { id: "A", port: "P1", mac: "AA-10", vlan: 10 },
      { id: "B", port: "P2", mac: "BB-10", vlan: 10 },
      { id: "C", port: "P3", mac: "CC-20", vlan: 20 },
      { id: "D", port: "P4", mac: "DD-20", vlan: 20 },
    ];
    const src = hosts.find((h) => h.id === srcHost) ?? hosts[0];
    const peerSame = hosts.find((h) => h.vlan === src.vlan && h.id !== src.id)!;
    const peerOther = hosts.find((h) => h.vlan !== src.vlan)!;

    const dstMac =
      dstMode === "broadcast"
        ? "FF-FF-FF-FF-FF-FF"
        : dstMode === "cross_vlan"
          ? peerOther.mac
          : peerSame.mac;

    // Determine forwarding on P1..P4 and P5(uplink)
    const portDecisions = hosts.map((h) => {
      if (h.id === src.id) return { ...h, action: "入端口 (自学习)", tone: "active" as const };
      if (h.vlan !== src.vlan) return { ...h, action: "VLAN 隔离丢弃", tone: "alert" as const };
      if (dstMode === "cross_vlan") return { ...h, action: "跨组不直转", tone: "muted" as const };
      if (dstMode === "unicast_known") {
        return h.id === peerSame.id
          ? { ...h, action: "精准单播转发", tone: "ok" as const }
          : { ...h, action: "过滤不发", tone: "muted" as const };
      }
      return { ...h, action: dstMode === "broadcast" ? "同组广播转发" : "同组泛洪转发", tone: "ok" as const };
    });

    const p5Forwards =
      dstMode !== "unicast_known" &&
      dstMode !== "cross_vlan" &&
      (trunkMode === "trunk" || src.vlan === 10);
    const p5Action =
      dstMode === "cross_vlan"
        ? "需经三层路由"
        : dstMode === "unicast_known"
          ? "已命中本地口"
          : trunkMode === "trunk"
            ? `带 VID=${src.vlan} 转发`
            : src.vlan === 10
              ? "无标转发(V10)"
              : "非V10隔离";

    const fwdLocalCount = portDecisions.filter((p) => p.tone === "ok").length;
    const fwdTotal = fwdLocalCount + (p5Forwards ? 1 : 0);
    const maxFrameLen = trunkMode === "trunk" ? 1522 : 1518;

    return [
      {
        id: "cn09-s0",
        index: 0,
        operatorCall: `switch.learn(srcMAC="${src.mac}", inPort="${src.port}", vlan=${src.vlan})`,
        focusLabel: `收到帧第一步永远是自学习「源 MAC ${src.mac} → ${src.port} (VLAN ${src.vlan})」`,
        focusIds: ["sw-learn"],
        kidAction: `主机 ${src.id}（门牌 ${src.mac}）刚从 ${src.port} 口送来一封信，交换机立刻拿小本本记下：“以后找 ${src.mac} 就往 ${src.port} 口送，它属于 VLAN ${src.vlan}！”`,
        kidWhy: `交换机只相信“亲眼看见谁从哪口进来”，绝不会乱猜目的地址在哪口！`,
        formalAction: `交换机从入端口 ${src.port} 接收帧（Src=${src.mac}, Dst=${dstMac}），立即写入/刷新 MAC 转发表项 (${src.mac}, ${src.port}, VLAN ${src.vlan}, TTL)——自学习严格依据帧的「源 MAC」而非目的 MAC。`,
        formalWhy: `转发表项带有有效老化时间（Aging Time），以应对主机拔线换口或移动；初始加电时转发表为空。`,
        analogyBoundary: null,
        sceneState: {
          headline: `步骤 1 · 交换机自学习：写入 (${src.mac} → ${src.port}, VLAN ${src.vlan})`,
          formula: `入帧 [Src=${src.mac} | Dst=${dstMac}] @ ${src.port} → 自学习表项 +1`,
          flow: [
            { id: "sl-h", label: `主机 ${src.id}`, sub: `MAC ${src.mac}`, tone: "normal" },
            { id: "sl-p", label: `入端口 ${src.port}`, sub: `Access VLAN ${src.vlan}`, tone: "active" },
            { id: "sl-t", label: "MAC 转发表", sub: `记 ${src.mac}→${src.port}`, tone: "ok" },
            { id: "sl-l", label: `待查目的`, sub: dstMac, tone: "accent" },
          ],
          cells: hosts.map((h) => ({
            label: `${h.port} (${h.id})`,
            value: `VLAN ${h.vlan}`,
            sub: h.id === src.id ? "刚学习源MAC!" : h.mac,
            tone: h.id === src.id ? "ok" : h.vlan === src.vlan ? "active" : "muted",
          })),
          metrics: [
            { k: "学习依据", v: "源 MAC + 入端口" },
            { k: "冲突域个数", v: "5 个 (每口独立)" },
            { k: "广播域个数", v: "2 个 (按 VLAN)" },
            { k: "表项老化", v: "动态刷新 TTL" },
          ],
          invariant: `自学习不变式：仅登记源 MAC (${src.mac})，绝不登记目的 MAC (${dstMac})`,
        },
      },
      {
        id: "cn09-s1",
        index: 1,
        operatorCall: `switch.forward(vlan=${src.vlan}, dst="${dstMac}", mode="${dstMode}") -> outPorts=${fwdTotal}`,
        focusLabel: `限定在 VLAN ${src.vlan} 内部查表转发：本地转发 ${fwdLocalCount} 口，异 VLAN 端口全部物理隔离`,
        focusIds: ["sw-vlan-fwd"],
        kidAction:
          dstMode === "cross_vlan"
            ? `主机 ${src.id} (VLAN ${src.vlan}) 想直接找 ${peerOther.id} (VLAN ${peerOther.vlan})，二层交换机坚决拦住：“你们不在同一个 VLAN，必须绕道三层路由器才能互通！”`
            : `即便发的是大喇叭广播或未知单播，也只在 VLAN ${src.vlan} 内部喊话（传给 ${peerSame.id}），隔壁 VLAN ${peerOther.vlan} 的 ${peerOther.id} 完全收不到！`,
        kidWhy: `VLAN 就像隐形隔音墙，按逻辑分组把一个大广播域切成了多个互不打扰的小广播域！`,
        formalAction: `查询 (VLAN ${src.vlan}, Dst=${dstMac})：${
          dstMode === "cross_vlan"
            ? `目标属 VLAN ${peerOther.vlan} ≠ ${src.vlan}，二层转发表不跨 VLAN 转发（需单臂路由或三层交换机路由）。`
            : dstMode === "unicast_known"
              ? `表项命中 ${peerSame.port}，仅从 ${peerSame.port} 精准单播转发，其余端口全部过滤。`
              : `向 VLAN ${src.vlan} 内除入端口 ${src.port} 外的所有端口泛洪（本机共出 ${fwdTotal} 口），VLAN ${peerOther.vlan} 端口彻底屏蔽。`
        }`,
        formalWhy: `408 必考对比：集线器(1冲突域/1广播域) → 普通交换机(N冲突域/1广播域) → 划 K 个 VLAN 的交换机(N冲突域/K广播域) → 路由器(N冲突域/N广播域)。`,
        analogyBoundary: {
          whereItBreaks: "普通二层交换机划分 VLAN 后，同一台交换机上的 VLAN 10 和 VLAN 20 主机之间也无法直接二层通信！",
          examTruth: "408 必考结论：VLAN 隔离了广播域，不同 VLAN 间通信必须借助网络层设备（路由器或三层交换机）！",
        },
        sceneState: {
          headline: `步骤 2 · VLAN ${src.vlan} 作用域转发裁决（本机转发端口数 = ${fwdTotal}）`,
          formula: `冲突域 = 5（每口独立） · 广播域 = 2（VLAN 10 与 VLAN 20 严格二层隔离）`,
          cells: [
            ...portDecisions.map((p) => ({
              label: `${p.port}·${p.id}(V${p.vlan})`,
              value: p.action,
              sub: p.mac,
              tone: p.tone,
            })),
            {
              label: `P5 (${trunkMode})`,
              value: p5Action,
              sub: trunkMode === "trunk" ? "允V10/V20" : "仅V10",
              tone: p5Forwards ? "ok" : "muted",
            },
          ],
          metrics: [
            { k: "源 VLAN", v: `VLAN ${src.vlan}` },
            { k: "本地出端口", v: `${fwdLocalCount} 个` },
            { k: "异VLAN收到?", v: "否 (严格隔离)" },
            { k: "跨VLAN条件", v: "需三层路由" },
          ],
          invariant: `广播域隔离不变式：VLAN ${src.vlan} 的任何二层帧绝不泄露至 VLAN ${peerOther.vlan} 端口`,
        },
      },
      {
        id: "cn09-s2",
        index: 2,
        operatorCall: `vlan.dot1q(mode="${trunkMode}", vid=${src.vlan}) -> maxFrame=${maxFrameLen}B`,
        focusLabel: `IEEE 802.1Q 在源 MAC 后插入 4B 标签（TPID=0x8100 + 12位 VID=${src.vlan}），最大帧长变为 ${maxFrameLen}B`,
        focusIds: ["vlan-8021q"],
        kidAction:
          trunkMode === "trunk"
            ? `多个 VLAN 要共用 P5 这条级联高速路（Trunk），交换机就在每辆车牌后面贴一张 4 字节彩色贴纸写上“VID=${src.vlan}”，对岸交换机一看贴纸就知道分给哪个班！`
            : `P5 是普通 Access 口，发给普通电脑前会把 4 字节 VLAN 贴纸撕干净，让普通网卡完全不用改硬件就能照常收发（最大 1518B）！`,
        kidWhy: `12 位 VID 一共能编出 2^12 = 4096 个号，去掉全 0 和全 1 保留号，最多支持 4094 个 VLAN！`,
        formalAction: `IEEE 802.1Q 帧在原以太网首部「源 MAC」与「类型/长度」字段之间插入 4 字节 VLAN 标记（2B TPID=0x8100 + 2B TCI，含 12 位 VID=${src.vlan}）。Trunk 干道携带该 4B 标记传输（最大帧长 1518+4 = 1522 B，且须重新计算 FCS）；Access 端口发往主机时剥离标记恢复标准 1518 B 帧。`,
        formalWhy: `408 高频细节：① 插入 4B 标签后必须重算帧尾 4B FCS；② 主机感知不到 VLAN 标签（透明）；③ VID 占 12 bit，可用范围 1~4094。`,
        analogyBoundary: null,
        prompt: {
          question: `本 5 口交换机划分 VLAN 10 与 VLAN 20，当主机 ${src.id}(VLAN ${src.vlan}) 发送广播帧且 P5 为 ${trunkMode} 口时，关于隔离与 802.1Q 帧长说法正确的是？`,
          ungraded: true,
          choices: [
            {
              id: "c-vl-ok",
              label: `VLAN ${peerOther.vlan} 收不到该广播；${trunkMode === "trunk" ? "P5 干道带 4B 标签最大 1522B" : "Access 口剥离标签最大 1518B"}`,
              isCorrect: true,
              feedback: `精准无误！VLAN 彻底隔离二层广播域，且 802.1Q 仅在 Trunk 链路插入 4B 标签（最大 1522B）！`,
            },
            {
              id: "c-vl-bad",
              label: `同在一台交换机内 VLAN ${peerOther.vlan} 也能收到广播，802.1Q 标签长 8 字节`,
              isCorrect: false,
              feedback: `错在两点：VLAN 就是用来把一台交换机划成多个广播域的；且 802.1Q 标签严格为 4 字节（TPID 2B + TCI 2B）！`,
            },
          ],
        },
        sceneState: {
          headline: `步骤 3 · IEEE 802.1Q 帧格式封装（当前 P5：${trunkMode === "trunk" ? "Trunk 打 4B 标" : "Access 无标"}）`,
          formula: trunkMode === "trunk"
            ? `Dst(6B) | Src(6B) | [802.1Q: 0x8100 + VID=${src.vlan} (4B)] | Type(2B) | Data(46-1500B) | 重算FCS(4B)`
            : `标准以太网帧：Dst(6B) | Src(6B) | Type(2B) | Data(46-1500B) | FCS(4B) = 最大 1518B`,
          cells: [
            { label: "目的/源 MAC", value: "6B + 6B", sub: "12 字节", tone: "normal" },
            {
              label: "802.1Q 标签",
              value: trunkMode === "trunk" ? `4B (VID=${src.vlan})` : "已剥离 (0B)",
              sub: trunkMode === "trunk" ? "TPID=0x8100" : "主机透明",
              tone: trunkMode === "trunk" ? "ok" : "muted",
            },
            { label: "类型 + 载荷", value: "2B + ≤1500B", sub: "最小载荷 46B", tone: "active" },
            { label: "帧尾校验", value: "FCS 4B", sub: trunkMode === "trunk" ? "打标后重算" : "标准校验", tone: "accent" },
          ],
          metrics: [
            { k: "802.1Q 标签长", v: "4 Bytes" },
            { k: "VID 位宽", v: "12 bit (4094个)" },
            { k: "最大帧长", v: `${maxFrameLen} B` },
            { k: "冲突/广播域", v: "5 冲突 / 2 广播" },
          ],
          invariant: `802.1Q 帧长不变式：1518B + ${trunkMode === "trunk" ? "4B" : "0B"} = ${maxFrameLen}B · 仅 Trunk 干道带标`,
        },
      },
    ];
  },
});

/* ========================================================================== *
 *  LAB 9 (cn-lab-10): 跨子网通信 ARP 地址解析与 DHCP 四步报文交互
 * ========================================================================== */
const CN_LAB_10 = hydrateLesson({
  id: "cn-lab-10",
  title: "跨子网通信 ARP 地址解析与 DHCP 四步报文交互",
  subject: "CN",
  family: "cn-net",
  difficulty: "网络层联动核心 #9 · IP不变MAC逐跳变",
  examLinkLabel: "408 网络层必考大题 · ARP 解析网关 MAC / 跨跳改 MAC / DHCP 四步广播源目 IP",
  knowledgeId: "cn.network.arp",
  prerequisites: ["子网掩码按位与", "IPv4 逻辑地址与 MAC 物理地址区别"],
  learningGoal:
    "切换同子网/跨子网场景、ARP 缓存命中状态与 DHCP 四阶段（Discover/Offer/Request/ACK），打通「主机联网拿 IP → 判断直达还是找网关 → ARP 解析 MAC → 逐跳封装转发」全链路。",
  zeroIntro: {
    terms: ["ARP 地址解析协议（IP → MAC）", "默认网关（Default Gateway）", "DHCP（UDP 68/67 · DORA 四步）"],
    prereq: "只需知道主机 A 在 192.168.1.10/24、默认网关 R1 为 192.168.1.1、远端 C 在 10.0.0.30/24。",
    whyUse: "408 几乎每年综合题或选择题都考「跨网段通信时 ARP 到底解析谁的 MAC」以及「DHCP Request 报文为什么还是广播、源 IP 为何仍是 0.0.0.0」！",
  },
  summaryKid:
    "寄信给隔壁小区要找小区门卫（默认网关）代转，所以先喊门卫要他的门牌（ARP 解析网关 MAC）！搬进新家没门牌号时，靠 DHCP 四句话向管理员领一套 IP、掩码和门卫地址！",
  summaryFormal:
    "演练子网掩码按位与判定、跨子网 ARP 解析默认网关 MAC、路由器逐跳转发「IP 不变 / MAC 逐跳替换」，以及 DHCP DORA 四步报文的传输层端口与源目 IP 变化。",
  controls: [
    {
      id: "scenario",
      label: "通信目标位置",
      kind: "select",
      options: [
        { value: "cross", label: "跨子网 (A → 远端 C 10.0.0.30)" },
        { value: "same", label: "同子网 (A → 邻居 B 192.168.1.20)" },
      ],
      defaultValue: "cross",
    },
    {
      id: "arpCached",
      label: "A 的 ARP 缓存",
      kind: "select",
      options: [
        { value: "miss", label: "未命中（需发 ARP 请求广播）" },
        { value: "hit", label: "已命中（免发 ARP 直接封帧）" },
      ],
      defaultValue: "miss",
    },
    {
      id: "dhcpStep",
      label: "DHCP 阶段聚焦",
      kind: "select",
      options: [
        { value: "D", label: "1. Discover (发现)" },
        { value: "O", label: "2. Offer (提供)" },
        { value: "R", label: "3. Request (请求)" },
        { value: "A", label: "4. ACK (确认)" },
      ],
      defaultValue: "R",
    },
  ],
  buildSteps(inputs): LessonStep[] {
    const isCross = String(inputs.scenario ?? "cross") === "cross";
    const arpHit = String(inputs.arpCached ?? "miss") === "hit";
    const dhcpStep = String(inputs.dhcpStep ?? "R");

    const dstIp = isCross ? "10.0.0.30" : "192.168.1.20";
    const arpTargetIp = isCross ? "192.168.1.1" : "192.168.1.20";
    const arpTargetName = isCross ? "默认网关 R1-e0" : "目的主机 B";
    const hop1DstMac = isCross ? "RR-01" : "BB-02";

    const dhcpMeta: Record<string, { name: string; dir: string; srcIp: string; dstIp: string; cast: string; why: string }> = {
      D: {
        name: "DHCP Discover",
        dir: "客户 → 服务器 (UDP 68→67)",
        srcIp: "0.0.0.0",
        dstIp: "255.255.255.255",
        cast: "全网广播",
        why: "主机刚接入无 IP，也不知 DHCP 服务器在哪，只能源 0.0.0.0、目 255.255.255.255 广播寻找！",
      },
      O: {
        name: "DHCP Offer",
        dir: "服务器 → 客户 (UDP 67→68)",
        srcIp: "192.168.1.254",
        dstIp: "255.255.255.255",
        cast: "广播提供(常见考法)",
        why: "服务器给出拟分配 IP、掩码、默认网关、DNS 与租期，但此时客户端尚未正式启用该 IP，408 教材按广播推送。",
      },
      R: {
        name: "DHCP Request",
        dir: "客户 → 服务器 (UDP 68→67)",
        srcIp: "0.0.0.0",
        dstIp: "255.255.255.255",
        cast: "必须广播！",
        why: "既通知被选中的服务器正式租用，又广播通知其余未选中的 DHCP 服务器立即收回各自预留的 IP！",
      },
      A: {
        name: "DHCP ACK",
        dir: "服务器 → 客户 (UDP 67→68)",
        srcIp: "192.168.1.254",
        dstIp: "255.255.255.255",
        cast: "广播确认",
        why: "服务器正式签发租约，客户端收到后方可把 192.168.1.10/24 配置到网卡并开始使用！",
      },
    };
    const dCur = dhcpMeta[dhcpStep] ?? dhcpMeta.R;

    return [
      {
        id: "cn10-s0",
        index: 0,
        operatorCall: `arp.resolve(src="192.168.1.10/24", dst="${dstIp}", cacheHit=${arpHit}) -> target="${arpTargetIp}"`,
        focusLabel: isCross
          ? `与掩码相与发现异子网 → ARP 解析「默认网关 192.168.1.1」而非 10.0.0.30！`
          : `与掩码相与确认同子网 → ARP 直接解析「目的主机 B 192.168.1.20」`,
        focusIds: ["arp-target"],
        kidAction: isCross
          ? `主机 A 拿掩码一比对：10.0.0.30 不在咱 192.168.1.0 小区！所以 A 不喊 C，而是${arpHit ? "直接查本子拿到" : "发广播帧向本小区喊"}：“谁是门卫 192.168.1.1？请单播告诉我你的 MAC！”`
          : `主机 A 一比对：192.168.1.20 就住同一个小区！A ${arpHit ? "直接从缓存里拿出 B 的 MAC" : "大喊一声广播 ARP 请求问 B 的 MAC，B 立刻单播回复 BB-02"}！`,
        kidWhy: `广播帧根本穿不过路由器，所以跨网段喊远端 C 的 IP 没人能听见，必须先解析本网段默认网关的 MAC！`,
        formalAction: `A(192.168.1.10/24) 对目的 ${dstIp} 按 /24 掩码相与得 ${isCross ? "10.0.0.0 ≠ 192.168.1.0（跨子网），故下一跳为默认网关 192.168.1.1" : "192.168.1.0 == 本网段（直达），下一跳即 192.168.1.20"}。${arpHit ? `ARP 缓存命中，直接取出 MAC ${hop1DstMac}。` : `ARP 缓存未命中，封装目的 MAC=FF-FF-FF-FF-FF-FF 的广播 ARP 请求查询 ${arpTargetIp}，由 ${arpTargetName} 单播回复 ${hop1DstMac}。`}`,
        formalWhy: `ARP 请求是「广播」、ARP 响应是「单播」；路由器天然隔离广播域，故 ARP 仅工作在本广播域内！`,
        analogyBoundary: {
          whereItBreaks: isCross
            ? "跨子网通信时，主机 A 绝不会发送查询远端主机 C (10.0.0.30) 的 ARP 请求！"
            : "即便同子网直连，ARP 解析完成后帧首部里的目的 IP 仍写 B，目的 MAC 才填 ARP 返回的 BB-02。",
          examTruth: "408 高频口诀：同网段 ARP 问目的主机，跨网段 ARP 问默认网关；请求广播、响应单播！",
        },
        sceneState: {
          headline: `步骤 1 · ARP 解析目标判定（${isCross ? "跨子网 → 找网关" : "同子网 → 找 B"} · 缓存${arpHit ? "命中" : "未命中"}）`,
          formula: `ARP 查询 IP = ${arpTargetIp}（${arpTargetName}）→ 获得 MAC = ${hop1DstMac}`,
          flow: [
            { id: "a-chk", label: "掩码按位与", sub: isCross ? "异网段!" : "同网段!", tone: isCross ? "alert" : "ok" },
            { id: "a-q", label: arpHit ? "查 ARP 缓存" : "ARP 广播请求", sub: arpHit ? "直接命中" : `Dst=FF..FF 问${arpTargetIp}`, tone: "accent" },
            { id: "a-r", label: arpHit ? "跳过交互" : "ARP 单播响应", sub: `回 ${hop1DstMac}`, tone: "ok" },
            { id: "a-out", label: "首跳目的 MAC", sub: hop1DstMac, tone: "active" },
          ],
          cells: [
            { label: "源主机 A", value: "192.168.1.10", sub: "MAC AA-01", tone: "normal" },
            { label: "最终目的 IP", value: dstIp, sub: isCross ? "远端网段" : "同网段", tone: "active" },
            { label: "ARP 查询对象", value: arpTargetIp, sub: arpTargetName, tone: "ok" },
            { label: "解析结果 MAC", value: hop1DstMac, sub: arpHit ? "缓存命中" : "广播问+单播答", tone: "accent" },
          ],
          metrics: [
            { k: "ARP 请求", v: arpHit ? "未发送(命中)" : "二层广播" },
            { k: "ARP 响应", v: arpHit ? "未发送(命中)" : "二层单播" },
            { k: "查询目标", v: arpTargetIp },
            { k: "跨越路由?", v: "ARP 不能跨路由" },
          ],
          invariant: `ARP 解析目标校验：${isCross ? "异子网必解析默认网关 192.168.1.1" : "同子网直接解析 192.168.1.20"}`,
        },
      },
      {
        id: "cn10-s1",
        index: 1,
        operatorCall: `net.hopEncap(scenario="${isCross ? "cross" : "same"}", dstIp="${dstIp}")`,
        focusLabel: isCross
          ? `跨路由转发铁律：IP 首部 (192.168.1.10 → 10.0.0.30) 全程不变，MAC 首部每过一跳彻底改写！`
          : `同子网单跳交付：IP(A→B) 与 MAC(AA-01→BB-02) 一步直达`,
        focusIds: ["ip-mac-hop"],
        kidAction: isCross
          ? `信封里面写的寄件人(A)和最终收件人(C)一路上永不涂改（IP 不变），但外面贴的“这一程谁搬给谁”快递条（MAC）每过一个中转站都要撕掉重贴：第 1 程 AA-01→RR-01，第 2 程 RR-02→CC-03！`
          : `同小区直接把信递给 B：信封里写 A→B，外面快递条写 AA-01→BB-02，不经过任何路由器！`,
        kidWhy: `MAC 地址只负责“当前这段网线怎么走”，IP 地址才负责“整趟跨国旅行最终去哪”！`,
        formalAction: isCross
          ? `第 1 跳（A→R1）：帧 [SrcMAC=AA-01, DstMAC=RR-01]，封装 IP [Src=192.168.1.10, Dst=10.0.0.30]；R1 拆帧查路由表并 TTL 减 1 重算首部校验和，第 2 跳（R1→C）：新帧 [SrcMAC=RR-02, DstMAC=CC-03]，封装 IP 仍为 [192.168.1.10 → 10.0.0.30]！`
          : `同子网直连交付无需路由器介入：单帧封装 [SrcMAC=AA-01, DstMAC=BB-02 | SrcIP=192.168.1.10, DstIP=192.168.1.20]，TTL 不减。`,
        formalWhy: `408 大题常画两台路由器三段链路，依次问每段链路上的源/目 IP 与源/目 MAC：记死「无 NAT 时 IP 全程不变，MAC 逐跳变，TTL 每跳减 1」！`,
        analogyBoundary: null,
        prompt: {
          question: isCross
            ? `主机 A(192.168.1.10, AA-01) 发包给远端 C(10.0.0.30, CC-03)，离开 A 进入第 1 段链路时，帧里的「目的 MAC」与「目的 IP」分别是？`
            : `主机 A(192.168.1.10, AA-01) 发包给同子网 B(192.168.1.20, BB-02)，帧里的「目的 MAC」与「目的 IP」分别是？`,
          ungraded: true,
          choices: [
            {
              id: "c-hop-ok",
              label: isCross ? "目的 MAC = RR-01 (网关)，目的 IP = 10.0.0.30 (C)" : "目的 MAC = BB-02 (B)，目的 IP = 192.168.1.20 (B)",
              isCorrect: true,
              feedback: isCross
                ? "完全正确！跨子网时第 1 跳目的 MAC 是默认网关 RR-01，而目的 IP 始终填最终终点 C！"
                : "完全正确！同子网直连时目的 MAC 与目的 IP 均直接指向主机 B！",
            },
            {
              id: "c-hop-bad",
              label: isCross ? "目的 MAC = CC-03 (C)，目的 IP = 192.168.1.1 (网关)" : "目的 MAC = RR-01 (网关)，目的 IP = 192.168.1.20 (B)",
              isCorrect: false,
              feedback: isCross
                ? "正好写反啦！A 根本拿不到远端 C 的 MAC，必须填网关 MAC；而 IP 首部要写最终终点 C 路由器才知道往哪转！"
                : "同子网直接二层送达主机 B，不需要绕道默认网关 RR-01 哦！",
            },
          ],
        },
        sceneState: {
          headline: `步骤 2 · 逐跳封装对比（无 NAT：IP 全程不变，MAC 逐跳替换）`,
          formula: isCross
            ? `Hop1: MAC(AA-01→RR-01) | IP(A→C)  ==>  Hop2: MAC(RR-02→CC-03) | IP(A→C), TTL-1`
            : `Single Hop: MAC(AA-01→BB-02) | IP(192.168.1.10 → 192.168.1.20)`,
          cells: isCross
            ? [
                { label: "Hop1 源/目 MAC", value: "AA-01 → RR-01", sub: "发往网关 R1-e0", tone: "active" },
                { label: "Hop1 源/目 IP", value: "1.10 → 0.30", sub: "终极端到端地址", tone: "ok" },
                { label: "Hop2 源/目 MAC", value: "RR-02 → CC-03", sub: "R1 重封新帧!", tone: "accent" },
                { label: "Hop2 源/目 IP", value: "1.10 → 0.30", sub: "IP 不变 (TTL-1)", tone: "ok" },
              ]
            : [
                { label: "源/目 MAC", value: "AA-01 → BB-02", sub: "同子网直达", tone: "active" },
                { label: "源/目 IP", value: "1.10 → 1.20", sub: "同 /24 子网", tone: "ok" },
                { label: "经过路由器", value: "0 台", sub: "TTL 不减", tone: "muted" },
              ],
          metrics: [
            { k: "IP 变化", v: "全程不变(无NAT)" },
            { k: "MAC 变化", v: isCross ? "每跳重封装" : "单跳直达" },
            { k: "TTL 变化", v: isCross ? "过 R1 减 1" : "不变" },
            { k: "校验和", v: isCross ? "R1 重算IP校验" : "仅端校验" },
          ],
          invariant: `网络层封装铁律：目的 IP 恒指最终主机 (${dstIp}) · 目的 MAC 恒指下一跳接口`,
        },
      },
      {
        id: "cn10-s2",
        index: 2,
        operatorCall: `dhcp.inspect(stage="${dhcpStep}") -> ${dCur.name}`,
        focusLabel: `DHCP 四步（D-O-R-A）基于 UDP 68/67：当前聚焦 ${dCur.name}（${dCur.srcIp} → ${dCur.dstIp}）`,
        focusIds: ["dhcp-dora"],
        kidAction: `电脑刚插上网线啥参数都没有，靠 DHCP 四句话自动领齐“IP + 掩码 + 默认网关 + DNS”！看第 ${dhcpStep === "D" ? "1" : dhcpStep === "O" ? "2" : dhcpStep === "R" ? "3" : "4"} 步 ${dCur.name}：${dCur.why}`,
        kidWhy: `最关键的是第 3 步 Request：虽然手里已经有服务器报的价了，但还没正式成交（没收到 ACK），所以源 IP 还是 0.0.0.0、目的还是 255.255.255.255 广播！`,
        formalAction: `DHCP 为应用层协议，基于 UDP（客户端 68、服务器 67）。当前 ${dCur.name}（${dCur.dir}）：SrcIP = ${dCur.srcIp}，DstIP = ${dCur.dstIp}（${dCur.cast}）。四步完整顺序：Discover(广) → Offer(广/单) → Request(广) → ACK(广/单)。`,
        formalWhy: `408 真题常考：① DHCP 走 UDP 而非 TCP（尚无 IP 无法三次握手）；② Discover 与 Request 的源 IP 均为 0.0.0.0、目的 IP 均为 255.255.255.255；③ 一台 DHCP 跨子网分配需配置 DHCP 中继代理！`,
        analogyBoundary: null,
        prompt: {
          question: `主机尚未正式获得 IP 租约，在发出第 3 步 DHCP Request 报文时，其 IP 分组的源 IP、目的 IP 与底层传输协议分别是？`,
          ungraded: true,
          choices: [
            {
              id: "c-dhcp-ok",
              label: "源 0.0.0.0、目 255.255.255.255（广播），基于 UDP (68→67)",
              isCorrect: true,
              feedback: "满分！Request 必须广播以通知其他落选 DHCP 服务器释放预留 IP，且在收到 ACK 前源 IP 仍为 0.0.0.0！",
            },
            {
              id: "c-dhcp-bad",
              label: "源 192.168.1.10、目 192.168.1.254（单播），基于 TCP",
              isCorrect: false,
              feedback: "两个坑都踩中啦！拿到 ACK 前还不能启用 192.168.1.10，且 DHCP 全程基于无连接的 UDP（68/67）广播协商！",
            },
          ],
        },
        sceneState: {
          headline: `步骤 3 · DHCP 四步交互（当前聚焦：${dCur.name}）`,
          formula: `${dCur.dir} · Src=${dCur.srcIp} → Dst=${dCur.dstIp} (${dCur.cast})`,
          flow: [
            { id: "d-1", label: "1. Discover", sub: "0.0.0.0→广播", tone: dhcpStep === "D" ? "ok" : "normal" },
            { id: "d-2", label: "2. Offer", sub: "Srv→广播报价", tone: dhcpStep === "O" ? "ok" : "normal" },
            { id: "d-3", label: "3. Request", sub: "0.0.0.0→广播确认", tone: dhcpStep === "R" ? "ok" : "accent" },
            { id: "d-4", label: "4. ACK", sub: "Srv→正式签租约", tone: dhcpStep === "A" ? "ok" : "normal" },
          ],
          cells: [
            { label: "协议分层", value: "应用层 / UDP", sub: "端口 68 ↔ 67", tone: "active" },
            { label: "当前源 IP", value: dCur.srcIp, sub: dhcpStep === "D" || dhcpStep === "R" ? "尚未生效" : "DHCP服务器", tone: "accent" },
            { label: "当前目的 IP", value: dCur.dstIp, sub: dCur.cast, tone: "ok" },
            { label: "下发四大件", value: "IP/掩码/网关/DNS", sub: "含租用期", tone: "normal" },
          ],
          metrics: [
            { k: "传输层", v: "UDP 68 → 67" },
            { k: "Request 源IP", v: "0.0.0.0" },
            { k: "Request 方式", v: "广播 (退其他报价)" },
            { k: "跨网分配", v: "DHCP 中继代理" },
          ],
          invariant: `DHCP DORA 校验：Discover 与 Request 源目均为 0.0.0.0 → 255.255.255.255`,
        },
      },
    ];
  },
});

/* ========================================================================== *
 *  LAB 10 (cn-lab-11): VLSM 不等长子网划分与 CIDR 路由聚合最长前缀匹配
 * ========================================================================== */
const CN_LAB_11 = hydrateLesson({
  id: "cn-lab-11",
  title: "VLSM 不等长子网划分与 CIDR 路由聚合最长前缀匹配",
  subject: "CN",
  family: "cn-net",
  difficulty: "网络层压轴核心 #10 · 必拿 9 分大题",
  examLinkLabel: "408 计网第一高频大题 · VLSM 先大后小 / 2^h-2 可用主机 / 最长前缀匹配",
  knowledgeId: "cn.net.cidr",
  prerequisites: ["二进制位权 128/64/32/16/8", "IPv4 点分十进制与 /n 前缀"],
  learningGoal:
    "调节两个部门的主机需求数与目的 IP 末字节，按「先大后小」完成 192.168.10.0/24 的 VLSM 无冲突划块，并实算路由表按位与匹配与最长前缀胜出规则。",
  zeroIntro: {
    terms: ["VLSM（变长子网掩码）", "可用主机数 2^h - 2", "CIDR 无分类域间路由", "最长前缀匹配（LPM）"],
    prereq: "只需记住全 0 主机号是网络地址、全 1 主机号是直接广播地址，两个都不能分给普通主机！",
    whyUse: "408 计网第 47 题大题几乎年年考子网划分、路由表聚合与最长前缀查表，掌握对齐划块法可以 2 分钟稳拿满分！",
  },
  summaryKid:
    "切披萨分给大胃王和小胃王：先按 2 的幂次切最大块保证刀口整齐不打架（VLSM）；寄信查地图时，写得越详细越精准的路标（前缀越长）优先听谁的！",
  summaryFormal:
    "对 192.168.10.0/24 执行满足 2^h - 2 ≥ N 的降序对齐 VLSM 划分，演示路由表逐项掩码按位与及最长前缀匹配转发，并验证 CIDR 共同前缀超网聚合。",
  controls: [
    {
      id: "hostsA",
      label: "部门 A 主机数",
      kind: "select",
      options: [
        { value: 25, label: "25 台 (需 /27)" },
        { value: 50, label: "50 台 (需 /26)" },
        { value: 100, label: "100 台 (需 /25)" },
      ],
      defaultValue: 100,
    },
    {
      id: "hostsB",
      label: "部门 B 主机数",
      kind: "select",
      options: [
        { value: 12, label: "12 台 (需 /28)" },
        { value: 20, label: "20 台 (需 /27)" },
        { value: 50, label: "50 台 (需 /26)" },
      ],
      defaultValue: 50,
    },
    { id: "probeLast", label: "查表目的 IP: 192.168.10.X", kind: "range", min: 1, max: 250, step: 7, defaultValue: 135 },
  ],
  buildSteps(inputs): LessonStep[] {
    const hostsA = Number(inputs.hostsA ?? 100);
    const hostsB = Number(inputs.hostsB ?? 50);
    const probe = Number(inputs.probeLast ?? 135);

    const calcSpec = (name: string, req: number) => {
      const h = Math.ceil(Math.log2(req + 2));
      const size = 1 << h;
      const prefix = 32 - h;
      return { name, req, h, size, prefix, usable: size - 2, mask: maskFromPrefix(prefix) };
    };

    const specs = [calcSpec("部门A", hostsA), calcSpec("部门B", hostsB)].sort((x, y) => y.size - x.size);
    const first = { ...specs[0], start: 0, end: specs[0].size - 1 };
    const second = { ...specs[1], start: first.size, end: first.size + specs[1].size - 1 };
    const remStart = first.size + second.size;
    const remSize = 256 - remStart;

    // Routing table with default, aggregate /24, first subnet, second subnet, and a /29 VIP route at .128/29
    const routes = [
      { id: "r-def", net: "0.0.0.0/0", netLast: 0, prefix: 0, out: "默认口 S0" },
      { id: "r-agg", net: "192.168.10.0/24", netLast: 0, prefix: 24, out: "聚合口 E0" },
      { id: "r-1", net: `192.168.10.${first.start}/${first.prefix}`, netLast: first.start, prefix: first.prefix, out: `直连 ${first.name} (E1)` },
      { id: "r-2", net: `192.168.10.${second.start}/${second.prefix}`, netLast: second.start, prefix: second.prefix, out: `直连 ${second.name} (E2)` },
      { id: "r-vip", net: "192.168.10.128/28", netLast: 128, prefix: 28, out: "专线服务器 (E3)" },
    ];
    const evalRoutes = routes.map((rt) => ({
      ...rt,
      matched: rt.prefix === 0 ? true : ipMatchesPrefix(probe, rt.netLast, rt.prefix),
    }));
    const winner = evalRoutes
      .filter((r) => r.matched)
      .sort((a, b) => b.prefix - a.prefix)[0];
    const matchedCount = evalRoutes.filter((r) => r.matched).length;

    // Aggregate check for two adjacent /25 blocks or /24
    const wrongRoute = evalRoutes.find((r) => r.matched && r.id !== winner.id) ?? evalRoutes[0];

    return [
      {
        id: "cn11-s0",
        index: 0,
        operatorCall: `vlsm.allocate("192.168.10.0/24", req=[A:${hostsA}, B:${hostsB}])`,
        focusLabel: `先大后小对齐切块：${first.name} 取 .${first.start}/${first.prefix}(${first.usable}可用)，${second.name} 取 .${second.start}/${second.prefix}(${second.usable}可用)`,
        focusIds: ["vlsm-blocks"],
        kidAction: `大蛋糕 192.168.10.0/24 有 256 个号码。先满足人最多的 ${first.name}（${first.req} 台加 2 个首尾号 → 至少 ${first.size} 格），从 .0 切到 .${first.end}；再紧挨着从 .${second.start} 切 ${second.size} 格给 ${second.name}，严丝合缝绝不重叠！`,
        kidWhy: `因为每个子网的起点必须是块大小的整数倍，先切大块再切小块就能天然满足 2 的幂次对齐！`,
        formalAction: `按 2^h - 2 ≥ N 计算主机位：${first.name} 需 h=${first.h}（/${first.prefix}，块长 ${first.size}，可用 ${first.usable} 台），分配 192.168.10.${first.start}/${first.prefix}（可用 .${first.start + 1}~.${first.end - 1}，广播 .${first.end}）；${second.name} 需 h=${second.h}（/${second.prefix}，块长 ${second.size}），分配 192.168.10.${second.start}/${second.prefix}（可用 .${second.start + 1}~.${second.end - 1}）；余留 ${remSize} 地址（.${remStart}~.255）。`,
        formalWhy: `408 大题易漏点：给路由器的局域网接口本身也要占 1 个主机 IP（题目若说“某子网含 N 台主机且含 1 个路由器接口”，总需求按 N+1 算，再 +2 个全0/全1地址）！`,
        analogyBoundary: null,
        sceneState: {
          headline: `步骤 1 · VLSM 变长子网划分（192.168.10.0/24 先大后小对齐）`,
          formula: `${first.name}: .${first.start}/${first.prefix} (${first.size}址) + ${second.name}: .${second.start}/${second.prefix} (${second.size}址) + 余 ${remSize} 址 = 256`,
          cells: [
            { label: `${first.name} (需${first.req}台)`, value: `.${first.start}/${first.prefix}`, sub: `可用 .${first.start + 1}~.${first.end - 1}`, tone: "ok" },
            { label: `${second.name} (需${second.req}台)`, value: `.${second.start}/${second.prefix}`, sub: `可用 .${second.start + 1}~.${second.end - 1}`, tone: "active" },
            { label: "剩余地址池", value: `.${remStart}~.255`, sub: `剩 ${remSize} 址可再分`, tone: "muted" },
          ],
          row2: [
            { label: `${first.name} 掩码`, value: first.mask, sub: `广播 .${first.end}`, tone: "ok" },
            { label: `${second.name} 掩码`, value: second.mask, sub: `广播 .${second.end}`, tone: "active" },
            { label: "总地址守恒", value: `${first.size + second.size + remSize} / 256`, sub: "零重叠无浪费", tone: "accent" },
          ],
          metrics: [
            { k: `${first.name} 可用`, v: `${first.usable} 台 (/${first.prefix})` },
            { k: `${second.name} 可用`, v: `${second.usable} 台 (/${second.prefix})` },
            { k: "起址对齐", v: `${second.start} % ${second.size} == 0` },
            { k: "剩余未分", v: `${remSize} 址` },
          ],
          invariant: `VLSM 对齐与无重叠校验：${first.size} + ${second.size} + ${remSize} == 256`,
        },
      },
      {
        id: "cn11-s1",
        index: 1,
        operatorCall: `router.lpmLookup("192.168.10.${probe}") -> "${winner.net}" (${winner.out})`,
        focusLabel: `目的 IP 192.168.10.${probe} 同时命中 ${matchedCount} 条路由，最长前缀 /${winner.prefix} 胜出 → ${winner.out}`,
        focusIds: ["cidr-lpm"],
        kidAction: `快递员拿着 192.168.10.${probe} 对照 5 块路牌，足足有 ${matchedCount} 块路牌都指着它！该听谁的？谁写得最精确（斜杠后面的数字 /${winner.prefix} 最大）就听谁的，直接走「${winner.out}」！`,
        kidWhy: `0.0.0.0/0（默认路由）永远能兜底匹配所有地址，但它的前缀长度只有 0，只要有更具体的路由，就绝不走默认路由！`,
        formalAction: `将目的地址 192.168.10.${probe} 依次与 5 条表项的子网掩码按位与：共 ${matchedCount} 条匹配成功，其中前缀最长者为 ${winner.net}（/${winner.prefix}），依据最长前缀匹配原则（LPM）从「${winner.out}」转发。`,
        formalWhy: `查表顺序与路由表书写次序无关！路由器内部常借助二叉线索树（Trie）高效实现最长前缀匹配。`,
        analogyBoundary: {
          whereItBreaks: "当多条表项都匹配同一目的 IP 时，路由器绝不按“表里排在第一条”或“聚合范围最大”转发！",
          examTruth: "408 路由查表唯一铁律：先把目的 IP 与所有表项掩码逐一相与，再在所有命中项中选前缀长度 /n 最大的一条！",
        },
        prompt: {
          question: `目的地址 192.168.10.${probe} 查下表（含默认 /0、聚合 /24、${first.name} /${first.prefix}、${second.name} /${second.prefix} 与专线 .128/28），最终走哪条路由？`,
          ungraded: true,
          choices: [
            {
              id: "c-lpm-ok",
              label: `${winner.net} → ${winner.out}（最长前缀 /${winner.prefix}）`,
              isCorrect: true,
              feedback: `漂亮！虽然命中了 ${matchedCount} 条表项，但 ${winner.net} 的前缀 /${winner.prefix} 最长最精确，胜出！`,
            },
            {
              id: "c-lpm-bad",
              label: `${wrongRoute.net} → ${wrongRoute.out}（前缀 /${wrongRoute.prefix}）`,
              isCorrect: false,
              feedback: `这条表项虽然也匹配上了，但它的前缀 /${wrongRoute.prefix} 比 /${winner.prefix} 短哦，要按最长前缀原则选最精确的那条！`,
            },
          ],
        },
        sceneState: {
          headline: `步骤 2 · 目的 192.168.10.${probe} 路由查表（最长前缀 /${winner.prefix} 胜出）`,
          formula: `命中 ${matchedCount}/5 条表项 → 胜出：${winner.net} → ${winner.out}`,
          cells: evalRoutes.map((r) => ({
            label: r.net,
            value: r.id === winner.id ? "★ 胜出" : r.matched ? "匹配(非最长)" : "不匹配",
            sub: r.out,
            tone: r.id === winner.id ? "ok" : r.matched ? "accent" : "muted",
          })),
          metrics: [
            { k: "目的 IP", v: `192.168.10.${probe}` },
            { k: "命中表项数", v: `${matchedCount} 条` },
            { k: "胜出前缀", v: `/${winner.prefix}` },
            { k: "转发接口", v: winner.out },
          ],
          invariant: `LPM 胜出校验：winner.prefix (/${winner.prefix}) == max(所有匹配表项前缀)`,
        },
      },
      {
        id: "cn11-s2",
        index: 2,
        operatorCall: `cidr.aggregate(["192.168.10.${first.start}/${first.prefix}", "192.168.10.${second.start}/${second.prefix}"])`,
        focusLabel: `CIDR 路由聚合：取二进制最长公共前缀，将多条同下一跳子网压成 1 条超网 192.168.10.0/24`,
        focusIds: ["cidr-agg"],
        kidAction: `上游骨干路由器不需要记住你们公司里每个小部门的路线，只要所有部门都在同一栋大楼里，把共同前缀拧成 1 条总路线 192.168.10.0/24，路由表瞬间瘦身！`,
        kidWhy: `聚合时把几个子网写成二进制，从左往右数到第几位全相同，那几位就是聚合后的前缀长度！`,
        formalAction: `路由聚合（构造超网）将同一下一跳的多个连续子网取最长公共二进制前缀合并为单条 CIDR 表项（本例汇聚至 192.168.10.0/24），大幅压缩骨干网转发表体积并减少路由通告开销。`,
        formalWhy: `408 必考聚合边界：只能合并具有「相同下一跳」的子网；若聚合后包含未分配空洞且上游配了默认路由，易引发路由黑洞或环路（需配黑洞路由 Null0 防护）。`,
        analogyBoundary: null,
        sceneState: {
          headline: `步骤 3 · CIDR 超网聚合（减少路由表表项数）`,
          formula: `公共前缀 24 位 → 聚合为 192.168.10.0/24（覆盖 ${first.name} + ${second.name} + 预留池）`,
          flow: [
            { id: "ag-1", label: first.name, sub: `.${first.start}/${first.prefix}`, tone: "active" },
            { id: "ag-2", label: second.name, sub: `.${second.start}/${second.prefix}`, tone: "accent" },
            { id: "ag-3", label: "取公共前缀", sub: "高 24 位相同", tone: "normal" },
            { id: "ag-4", label: "聚合超网", sub: "192.168.10.0/24", tone: "ok" },
          ],
          cells: [
            { label: "聚合前表项", value: "多条明细", sub: `/${first.prefix}, /${second.prefix}...`, tone: "normal" },
            { label: "聚合后表项", value: "1 条 /24", sub: "表项数骤降", tone: "ok" },
            { label: "可聚合前提", value: "相同下一跳", sub: "且地址块相邻", tone: "accent" },
            { label: "最小可分配", value: "/30 (2可用)", sub: "点对点链路常考", tone: "active" },
          ],
          metrics: [
            { k: "超网前缀", v: "192.168.10.0/24" },
            { k: "聚合收益", v: "压缩转发表体积" },
            { k: "默认路由", v: "0.0.0.0/0 (最低优)" },
            { k: "地址总数", v: "2^(32-n) 个" },
          ],
          invariant: `CIDR 聚合不变式：所有明细前缀均严格包含于超网 192.168.10.0/24 内`,
        },
      },
    ];
  },
});

/* ========================================================================== *
 *  LAB 11 (cn-lab-12): IPv4 数据报按 MTU 分片计算（总长/MF/片偏移8B）与 NAPT 端口转换
 * ========================================================================== */
const CN_LAB_12 = hydrateLesson({
  id: "cn-lab-12",
  title: "IPv4 数据报按 MTU 分片计算（总长/MF/片偏移8B）与 NAPT 端口转换",
  subject: "CN",
  family: "cn-net",
  difficulty: "网络层计算杀手 #11 · 一四八口诀与 NAPT",
  examLinkLabel: "408 必考 IP 分片手算 · 净荷向下取 8 字节倍数 / MF / 片偏移 / NAPT 端口表",
  knowledgeId: "cn.net.ipv4_frag",
  prerequisites: ["IPv4 固定首部 20 字节", "整除与向下取 8 的倍数"],
  learningGoal:
    "调节原数据报总长度、出口链路 MTU（含非 8 倍数陷阱 MTU=1400/1000）与内网源端口，逐片推演总长、MF 与片偏移，并看懂家用路由器 NAPT 如何靠端口复用让多台设备共享 1 个公网 IP。",
  zeroIntro: {
    terms: ["最大传输单元 MTU", "MF (More Fragments) 标志", "片偏移（单位 8 字节）", "NAPT 网络地址端口转换"],
    prereq: "只需记住 IPv4 经典「一四八」单位口诀：总长度=1B、首部长度 IHL=4B、片偏移=8B！",
    whyUse: "408 几乎隔年必考“总长 3820B 经 MTU=1420 或 1400 链路分几片，每片总长/MF/片偏移是多少”，错忘“向下取 8 的倍数”直接全盘皆输！",
  },
  summaryKid:
    "大货箱太宽过不了窄隧道（MTU），只好拆成几箱小货，每箱都要重新贴一张 20B 快递单；而且每箱货的重量必须是 8 的整数倍，最后箱子在终点（不是中途！）才重新拼回原样！",
  summaryFormal:
    "计算非末片最大净荷 maxPayload = floor((MTU-20)/8)×8，逐片生成总长度、标识 ID、MF 与 8B 片偏移，并演示 NAPT 私网 (IP:Port) ↔ 公网 (IP:Port) 双向改写。",
  controls: [
    {
      id: "totalLen",
      label: "原 IP 总长度",
      kind: "select",
      options: [
        { value: 3820, label: "3820 B (净荷 3800B)" },
        { value: 4000, label: "4000 B (净荷 3980B)" },
        { value: 2620, label: "2620 B (净荷 2600B)" },
        { value: 3000, label: "3000 B (净荷 2980B)" },
      ],
      defaultValue: 3820,
    },
    {
      id: "mtu",
      label: "出口链路 MTU",
      kind: "select",
      options: [
        { value: 1500, label: "1500 B (净荷上限 1480B)" },
        { value: 1400, label: "1400 B (陷阱! 1380→1376B)" },
        { value: 1000, label: "1000 B (陷阱! 980→976B)" },
      ],
      defaultValue: 1400,
    },
    { id: "natPort", label: "内网主机源端口", kind: "range", min: 30000, max: 50000, step: 5000, defaultValue: 40000 },
  ],
  buildSteps(inputs): LessonStep[] {
    const totalLen = Number(inputs.totalLen ?? 3820);
    const mtu = Number(inputs.mtu ?? 1400);
    const natPort = Number(inputs.natPort ?? 40000);

    const hlen = 20;
    const origPayload = totalLen - hlen;
    const rawMaxData = mtu - hlen;
    const alignedMaxData = Math.floor(rawMaxData / 8) * 8;
    const neededAlignDrop = rawMaxData - alignedMaxData;

    const frags: Array<{ idx: number; payload: number; total: number; mf: number; offsetBytes: number; offset8: number }> = [];
    let pos = 0;
    let idx = 1;
    while (pos < origPayload) {
      const payload = Math.min(alignedMaxData, origPayload - pos);
      const mf = pos + payload < origPayload ? 1 : 0;
      frags.push({
        idx,
        payload,
        total: payload + hlen,
        mf,
        offsetBytes: pos,
        offset8: pos / 8,
      });
      pos += payload;
      idx++;
    }
    const lastFrag = frags[frags.length - 1];
    const sumFragTotal = frags.reduce((s, f) => s + f.total, 0);
    const wanPort = 51000 + Math.round((natPort - 30000) / 100);

    return [
      {
        id: "cn12-s0",
        index: 0,
        operatorCall: `ipv4.calcFragPayload(total=${totalLen}, mtu=${mtu}, hlen=20) -> maxData=${alignedMaxData}B`,
        focusLabel: `先剥 20B 首部得原净荷 ${origPayload}B；单片净荷上限 floor((${mtu}-20)/8)×8 = ${alignedMaxData}B`,
        focusIds: ["ipv4-align8"],
        kidAction: `原包裹总重 ${totalLen}B，撕掉 20B 快递单剩下 ${origPayload}B 货物。新隧道限宽 ${mtu}B，扣掉每片必贴的 20B 快递单，最多装 ${rawMaxData}B。${neededAlignDrop > 0 ? `糟糕！${rawMaxData} 不能被 8 整除，必须砍掉 ${neededAlignDrop}B 变成 ${alignedMaxData}B 才能对齐 8 字节刻度！` : `${rawMaxData} 恰好是 8 的整数倍，每片装满 ${alignedMaxData}B！`}`,
        kidWhy: `因为 IP 首部里“片偏移”格子每加 1 就代表 8 字节，前面每一片的货物长度必须是 8 的倍数，下一片起点才能整除 8！`,
        formalAction: `原数据报净荷 = ${totalLen} - 20 = ${origPayload} B。出口 MTU=${mtu} B 时，每片含 20B 固定首部，净荷理论上限 ${rawMaxData} B；受片偏移 8B 粒度约束，非末片最大净荷 = ⌊${rawMaxData}/8⌋×8 = ${alignedMaxData} B（${neededAlignDrop > 0 ? `向下对齐舍去 ${neededAlignDrop} B，单片最大总长 ${alignedMaxData + 20} B < ${mtu} B` : "恰好整除 8"}），共切分 ⌈${origPayload}/${alignedMaxData}⌉ = ${frags.length} 片。`,
        formalWhy: `只有当 DF=0（允许分片）时路由器才执行分片；若 DF=1 且总长 > MTU，路由器直接丢弃并回复 ICMP「需要分片但 DF 已置位」差错报文！`,
        analogyBoundary: null,
        sceneState: {
          headline: `步骤 1 · 剥首部与 8 字节对齐（MTU=${mtu}B → 非末片净荷 ${alignedMaxData}B）`,
          formula: `原净荷 = ${totalLen}-20 = ${origPayload}B · 单片净荷 = ⌊(${mtu}-20)/8⌋×8 = ${alignedMaxData}B · 片数 = ${frags.length}`,
          cells: [
            { label: "原总长 / 净荷", value: `${totalLen} / ${origPayload}B`, sub: "固定首部 20B", tone: "normal" },
            { label: "MTU - 20B", value: `${rawMaxData} B`, sub: neededAlignDrop > 0 ? "非 8 整数倍!" : "已对齐 8B", tone: neededAlignDrop > 0 ? "alert" : "ok" },
            { label: "对齐后净荷", value: `${alignedMaxData} B`, sub: `${alignedMaxData / 8} × 8B`, tone: "ok" },
            { label: "总分片数", value: `${frags.length} 片`, sub: `末片净荷 ${lastFrag.payload}B`, tone: "accent" },
          ],
          metrics: [
            { k: "原净荷", v: `${origPayload} B` },
            { k: "对齐折损", v: `${neededAlignDrop} B/片` },
            { k: "分片总数", v: `${frags.length} 片` },
            { k: "总传输字节", v: `${sumFragTotal} B (+${(frags.length - 1) * 20}B)` },
          ],
          invariant: `8B 对齐校验：${alignedMaxData} % 8 == 0 · 所有分片净荷之和 == ${origPayload} B`,
        },
      },
      {
        id: "cn12-s1",
        index: 1,
        operatorCall: `ipv4.fragment(payload=${origPayload}, maxFrag=${alignedMaxData}) -> ${frags.length} frags`,
        focusLabel: `逐片核对总长、同标识 ID=12345、MF(${frags.map((f) => f.mf).join("/")}) 与片偏移(${frags.map((f) => f.offset8).join("/")})`,
        focusIds: ["ipv4-frags"],
        kidAction: `拆出来的 ${frags.length} 个箱子全都贴着相同的家族编号 ID=12345！前 ${frags.length - 1} 箱把 MF 举起为 1（后面还有箱子），只有最后第 ${frags.length} 箱把 MF 放下为 0（到头啦），它的片偏移是 ${lastFrag.offsetBytes}÷8 = ${lastFrag.offset8}！`,
        kidWhy: `注意中途的路由器绝不会帮着拼箱子（各片可能走不同路线），所有分片一直飞到最终目的主机才按 ID 和片偏移重新拼好！`,
        formalAction: `共生成 ${frags.length} 片（标识 ID 相同，DF=0）：${frags.map((f) => `片${f.idx}[总长=${f.total}B, 净荷=${f.payload}B, MF=${f.mf}, 片偏移=${f.offset8}]`).join("；")}。每片重算 IP 首部校验和，且仅在目的主机 IP 层重组。`,
        formalWhy: `408 必考「一四八」首部单位口诀：总长度单位 1B、首部长度 IHL 单位 4B（20B→5）、片偏移单位 8B！末片净荷不要求是 8 的倍数！`,
        analogyBoundary: {
          whereItBreaks: "分片后的每片总长度不是「原总长 ÷ 片数」，而是「各片净荷 + 各自独立的 20B IP 首部」！",
          examTruth: "且分片绝不在中途路由器重组，只在「最终目的主机」重组；IPv6 已彻底取消中途路由器分片！",
        },
        prompt: {
          question: `总长 ${totalLen}B（首部 20B）经 MTU=${mtu}B 链路分片，最后一片（第 ${frags.length} 片）的总长度、MF 与片偏移字段分别是？`,
          ungraded: true,
          choices: [
            {
              id: "c-fg-ok",
              label: `总长 ${lastFrag.total}B，MF=0，片偏移=${lastFrag.offset8}`,
              isCorrect: true,
              feedback: `完全准确！末片净荷 ${lastFrag.payload}B + 20B 首部 = ${lastFrag.total}B，前面累计 ${lastFrag.offsetBytes}B ÷ 8 = ${lastFrag.offset8}，末片 MF=0！`,
            },
            {
              id: "c-fg-nohdr",
              label: `总长 ${lastFrag.payload}B，MF=0，片偏移=${lastFrag.offsetBytes}`,
              isCorrect: false,
              feedback: `踩中两个经典坑：末片总长忘了加 20B 首部，而且片偏移必须除以 8（不是直接写字节数 ${lastFrag.offsetBytes}）！`,
            },
            {
              id: "c-fg-mf1",
              label: `总长 ${lastFrag.total}B，MF=1，片偏移=${lastFrag.offset8}`,
              isCorrect: false,
              feedback: `总长和片偏移都对，但最后一片后面已经没有更多分片了，MF 标志必须置 0 哦！`,
            },
          ],
        },
        sceneState: {
          headline: `步骤 2 · ${frags.length} 片完整字段表（同 ID=12345 · 仅目的主机重组）`,
          formula: `首片偏移=0 · 相邻片偏移步长 = ${alignedMaxData}/8 = ${alignedMaxData / 8} · 末片总长=${lastFrag.total}B, MF=0`,
          cells: frags.map((f) => ({
            label: `第 ${f.idx} 片 (MF=${f.mf})`,
            value: `总 ${f.total}B`,
            sub: `净荷 ${f.payload}B`,
            tone: f.mf === 0 ? "ok" : "active",
          })),
          row2: frags.map((f) => ({
            label: `片${f.idx} 字节起点`,
            value: `偏移=${f.offset8}`,
            sub: `${f.offsetBytes}B ÷ 8`,
            tone: f.mf === 0 ? "accent" : "normal",
          })),
          metrics: [
            { k: "片数", v: `${frags.length} 片` },
            { k: "片偏移步长", v: `${alignedMaxData / 8} (×8B)` },
            { k: "末片总长", v: `${lastFrag.total} B` },
            { k: "重组位置", v: "仅最终目的主机" },
          ],
          invariant: `重组校验：Σ净荷(${frags.reduce((s, f) => s + f.payload, 0)}B) == 原净荷(${origPayload}B) · 末片 MF == 0`,
        },
      },
      {
        id: "cn12-s2",
        index: 2,
        operatorCall: `napt.translate("192.168.1.5:${natPort}" -> "202.112.14.1:${wanPort}")`,
        focusLabel: `NAPT 转换表映射私网 (192.168.1.5:${natPort}) ↔ 公网 (202.112.14.1:${wanPort})，打破“IP不变”例外`,
        focusIds: ["napt-table"],
        kidAction: `家里手机、电脑共用同一个公网门牌 202.112.14.1！数据出门经过 NAPT 路由器时，把私网源地址 192.168.1.5:${natPort} 换成公网 202.112.14.1:${wanPort} 并在小本本记档；外网回信写到 ${wanPort} 号窗口，路由器一查表就准确送回你的电脑！`,
        kidWhy: `因为改了 IP 又改了传输层端口号，NAPT 路由器不仅要动网络层，还必须重算 IP 首部校验和与 TCP/UDP 校验和！`,
        formalAction: `NAPT（网络地址与端口转换）将私网源套接字 (192.168.1.5, ${natPort}) 改写为公网全球唯一套接字 (202.112.14.1, ${wanPort}) 写入转换表；外网响应返回目的 (202.112.14.1, ${wanPort}) 时，路由器查表将目的 IP 与目的端口反向还原为 (192.168.1.5, ${natPort})。`,
        formalWhy: `408 高频考点：① 经过 NAPT 路由器时，数据包「源 IP 和源端口（出向）/ 目的 IP 和目的端口（入向）」都会改变；② 私网地址段（10/8, 172.16/12, 192.168/16）不能直接出现在公网路由表中；③ 外网主机通常无法主动向未建立映射表的内网主机发起连接！`,
        analogyBoundary: null,
        sceneState: {
          headline: `步骤 3 · NAPT 网络地址端口转换（多私网主机共享 1 个公网 IP）`,
          formula: `出向改源：(192.168.1.5:${natPort}) → (202.112.14.1:${wanPort}) · 入向查表改目的`,
          flow: [
            { id: "nt-lan", label: "内网主机", sub: `192.168.1.5:${natPort}`, tone: "active" },
            { id: "nt-r", label: "NAPT 路由器", sub: `查表改 IP+Port`, tone: "accent" },
            { id: "nt-wan", label: "公网分组", sub: `202.112.14.1:${wanPort}`, tone: "ok" },
            { id: "nt-srv", label: "公网服务器", sub: "8.8.8.8:443", tone: "normal" },
          ],
          cells: [
            { label: "LAN 私网项", value: `192.168.1.5:${natPort}`, sub: "RFC1918 私网", tone: "active" },
            { label: "WAN 公网项", value: `202.112.14.1:${wanPort}`, sub: "全局唯一端口", tone: "ok" },
            { label: "涉及协议层", value: "网络层 + 传输层", sub: "改 IP 且改 Port", tone: "accent" },
            { label: "外网主动访问", value: "默认不可达", sub: "表中无映射项", tone: "alert" },
          ],
          metrics: [
            { k: "私网三段", v: "10/172.16/192.168" },
            { k: "出向改写", v: "源IP + 源Port" },
            { k: "入向改写", v: "目的IP + 目的Port" },
            { k: "校验和", v: "IP与TCP/UDP均重算" },
          ],
          invariant: `NAPT 双向一一映射：(192.168.1.5:${natPort}) ↔ (202.112.14.1:${wanPort}) · 端口复用节省 IPv4`,
        },
      },
    ];
  },
});

/* ========================================================================== *
 *  LAB 12 (cn-lab-13): RIP 距离向量逐跳更新（防慢收敛）vs OSPF 链路状态 Dijkstra
 * ========================================================================== */
const CN_LAB_13 = hydrateLesson({
  id: "cn-lab-13",
  title: "RIP 距离向量逐跳更新（防慢收敛）vs OSPF 链路状态 Dijkstra",
  subject: "CN",
  family: "cn-net",
  difficulty: "路由协议高频 #12 · 距离向量 vs 链路状态",
  examLinkLabel: "408 路由协议必考 · RIP 更新三原则 / 16跳不可达 / OSPF Dijkstra 最短路",
  knowledgeId: "cn.routing.rip-bgp",
  prerequisites: ["加权图最短路径概念", "路由器转发表（目的网/距离/下一跳）"],
  learningGoal:
    "调节邻居 R2 宣告的跳数、R1 旧路由表状态以及 OSPF 链路权值，完整演练 RIP 三分支更新法则（同下一跳无条件覆盖！）与 OSPF 全局 LSDB 执行 Dijkstra 最短路计算。",
  zeroIntro: {
    terms: ["RIP 距离向量（Bellman-Ford / UDP 520）", "最大有效跳数 15（16=不可达）", "慢收敛（坏消息传得慢）", "OSPF 链路状态（Dijkstra / IP 89）"],
    prereq: "只需能比较两个整数大小并做一次加 1 运算，以及理解图上的最短路径。",
    whyUse: "408 几乎每年必考「给定路由器收到的 RIP 报文，写出更新后的路由表」以及 RIP/OSPF/BGP 的封装协议与收敛特性对比！",
  },
  summaryKid:
    "RIP 像传话游戏：每台路由器只听隔壁邻居报“我去 N 要几步”，自己加 1 记进本子；OSPF 则是全员先广播各自周围路况拼出完整高清地图，再自己用 Dijkstra 一步算出最短路！",
  summaryFormal:
    "执行 RIP 距离向量三分支更新算法（新增 / 同下一跳必更新 / 异下一跳择优），对比 RIP 坏消息慢收敛缺陷与 OSPF 泛洪 LSA + Dijkstra 无环快收敛机制。",
  controls: [
    { id: "ripR2Cost", label: "邻居 R2 宣告到 N 跳数", kind: "range", min: 1, max: 15, step: 1, unit: "跳", defaultValue: 3 },
    {
      id: "ripCurNext",
      label: "R1 当前旧路由表项",
      kind: "select",
      options: [
        { value: "R2_old5", label: "经 R2 需 5 跳 (同下一跳)" },
        { value: "R3_old4", label: "经 R3 需 4 跳 (异下一跳)" },
        { value: "none", label: "尚无到网 N 的表项" },
      ],
      defaultValue: "R2_old5",
    },
    { id: "ospfEdgeAC", label: "OSPF 链路 A—C 权值", kind: "range", min: 2, max: 8, step: 1, defaultValue: 7 },
  ],
  buildSteps(inputs): LessonStep[] {
    const r2Adv = Number(inputs.ripR2Cost ?? 3);
    const curMode = String(inputs.ripCurNext ?? "R2_old5");
    const wAC = Number(inputs.ospfEdgeAC ?? 7);

    // RIP exact 3-branch update
    const adjDist = Math.min(16, r2Adv + 1);
    let finalDist: number;
    let finalNext: string;
    let ripReason: string;
    let updated: boolean;

    if (curMode === "none") {
      finalDist = adjDist;
      finalNext = "R2";
      ripReason = "原表无网段 N，直接新增 (N, " + adjDist + ", R2)";
      updated = true;
    } else if (curMode === "R2_old5") {
      finalDist = adjDist;
      finalNext = "R2";
      updated = true;
      ripReason =
        adjDist > 5
          ? `下一跳同为 R2：尽管跳数从 5 变差为 ${adjDist}${adjDist === 16 ? "(不可达)" : ""}，也必须无条件覆盖！`
          : `下一跳同为 R2：无条件采用最新跳数 ${adjDist} 覆盖旧值 5！`;
    } else {
      // R3_old4
      if (adjDist < 4) {
        finalDist = adjDist;
        finalNext = "R2";
        updated = true;
        ripReason = `异下一跳 R2 修正距离 ${adjDist} < 旧距离 4 → 择优切换至 R2！`;
      } else {
        finalDist = 4;
        finalNext = "R3";
        updated = false;
        ripReason = `异下一跳 R2 修正距离 ${adjDist} ≥ 旧距离 4 → 保持原最优路由 (4, R3)！`;
      }
    }

    // Wrong RIP choice guaranteed distinct
    const wrongRipDesc =
      curMode === "R2_old5" && adjDist > 5
        ? `保留旧表 (5 跳, 经 R2)（误以为变差就不更新）`
        : curMode === "R3_old4" && adjDist >= 4
          ? `更新为 (${adjDist} 跳, 经 R2)（误覆盖更优旧路）`
          : `更新为 (${r2Adv} 跳, 经 R2)（忘记先加 1 跳！）`;

    // Real Dijkstra on graph A-B:2, A-C:wAC, B-C:3, B-D:6, C-D:1
    const nodes = ["A", "B", "C", "D"] as const;
    type NId = (typeof nodes)[number];
    const adj: Record<NId, Array<{ to: NId; w: number }>> = {
      A: [
        { to: "B", w: 2 },
        { to: "C", w: wAC },
      ],
      B: [
        { to: "A", w: 2 },
        { to: "C", w: 3 },
        { to: "D", w: 6 },
      ],
      C: [
        { to: "A", w: wAC },
        { to: "B", w: 3 },
        { to: "D", w: 1 },
      ],
      D: [
        { to: "B", w: 6 },
        { to: "C", w: 1 },
      ],
    };
    const dist: Record<NId, number> = { A: 0, B: Infinity, C: Infinity, D: Infinity };
    const prev: Record<NId, NId | null> = { A: null, B: null, C: null, D: null };
    const vis = new Set<NId>();
    const order: NId[] = [];
    while (vis.size < nodes.length) {
      let u: NId | null = null;
      for (const cand of nodes) {
        if (!vis.has(cand) && (u === null || dist[cand] < dist[u])) u = cand;
      }
      if (!u) break;
      vis.add(u);
      order.push(u);
      for (const e of adj[u]) {
        if (!vis.has(e.to) && dist[u] + e.w < dist[e.to]) {
          dist[e.to] = dist[u] + e.w;
          prev[e.to] = u;
        }
      }
    }
    const buildPath = (target: NId): string => {
      const p: string[] = [];
      let cur: NId | null = target;
      while (cur) {
        p.unshift(cur);
        cur = prev[cur];
      }
      return p.join("→");
    };
    const pathD = buildPath("D");
    const nextHopD = pathD.split("→")[1] ?? "C";
    const altDistD = wAC <= 4 ? 2 + 3 + 1 : wAC + 1;

    return [
      {
        id: "cn13-s0",
        index: 0,
        operatorCall: `rip.update(cur="${curMode}", from="R2", advCost=${r2Adv}) -> (${finalDist}, ${finalNext})`,
        focusLabel: `先将 R2 报文距离 +1 得 ${adjDist}（上限 16），再按「同下一跳必更 / 异下一跳择优」得 (${finalDist}跳, ${finalNext})`,
        focusIds: ["rip-update"],
        kidAction: `邻居 R2 跑来报告“我到 N 要 ${r2Adv} 跳”。R1 先在心里加 1 算成“经 R2 去 N 要 ${adjDist} 跳”，再翻旧账本：${ripReason}`,
        kidWhy: `如果原来走的就是 R2，现在 R2 自己说路变远了（哪怕变 16 断路了），R1 必须立刻听信更新，否则会一直傻等旧路！`,
        formalAction: `RIP 收到相邻路由器 R2 发来的表项 (N, ${r2Adv})：① 修正为 (N, min(16, ${r2Adv}+1)=${adjDist}, R2)；② 对比 R1 旧表项「${curMode === "none" ? "无" : curMode === "R2_old5" ? "(5, R2)" : "(4, R3)"}」→ ${ripReason} 最终表项为 (N, ${finalDist}, ${finalNext})。`,
        formalWhy: `408 RIP 更新手算三口诀：先全部「距离+1、下一跳改发送者」；再逐项查表「无则增、同下一跳必覆盖、异下一跳仅更小才换」！`,
        analogyBoundary: {
          whereItBreaks: "最容易丢分的分支：原路由下一跳就是 R2 时，哪怕新距离比旧距离更大，也绝不能“保留更小的旧值”！",
          examTruth: "同下一跳表项代表唯一实时上游状态，无论跳数变小、变大还是变 16(∞) 都必须无条件更新！",
        },
        prompt: {
          question: `R1 原表项为「${curMode === "none" ? "无网段 N" : curMode === "R2_old5" ? "经 R2 需 5 跳" : "经 R3 需 4 跳"}」，现收到邻居 R2 宣告 (N, ${r2Adv}跳)，R1 更新后的表项是？`,
          ungraded: true,
          choices: [
            {
              id: "c-rip-ok",
              label: `(${finalDist} 跳, 经 ${finalNext})`,
              isCorrect: true,
              feedback: `完全准确！R2 报文先 +1 得 ${adjDist}，再按三分支规则得 (${finalDist} 跳, 经 ${finalNext})！`,
            },
            {
              id: "c-rip-bad",
              label: wrongRipDesc,
              isCorrect: false,
              feedback: `核对一下 RIP 更新两步法：① 收到报文先 +1 改下一跳；② 同下一跳必覆盖、异下一跳严格更小才换！`,
            },
          ],
        },
        sceneState: {
          headline: `步骤 1 · RIP 距离向量逐跳更新（最终：${finalDist} 跳 · 经 ${finalNext}）`,
          formula: `R2 宣告 ${r2Adv} → 修正 (${adjDist}, R2) vs 旧表 → ${updated ? "更新" : "保持"}为 (${finalDist}, ${finalNext})`,
          flow: [
            { id: "rp-adv", label: "R2 报文", sub: `(N, ${r2Adv} 跳)`, tone: "normal" },
            { id: "rp-inc", label: "距离 +1", sub: `(${adjDist}, R2)`, tone: "accent" },
            { id: "rp-cmp", label: "查 R1 旧表", sub: curMode === "none" ? "无此项" : curMode === "R2_old5" ? "旧(5,R2)" : "旧(4,R3)", tone: "active" },
            { id: "rp-res", label: "最终表项", sub: `(${finalDist}${finalDist === 16 ? "=∞" : ""}, ${finalNext})`, tone: "ok" },
          ],
          cells: [
            { label: "修正后距离", value: `${adjDist} 跳`, sub: adjDist === 16 ? "不可达 ∞" : "≤15 可达", tone: adjDist === 16 ? "alert" : "active" },
            { label: "是否同下一跳", value: curMode === "R2_old5" ? "是 (同 R2)" : curMode === "none" ? "无旧项" : "否 (旧 R3)", sub: curMode === "R2_old5" ? "无条件覆盖!" : "按规则择优", tone: "accent" },
            { label: "最终路由", value: `${finalDist} 跳 / ${finalNext}`, sub: updated ? "表项已变更" : "维持原表", tone: "ok" },
          ],
          metrics: [
            { k: "RIP 传输层", v: "UDP 端口 520" },
            { k: "最大有效跳", v: "15 (16=不可达)" },
            { k: "交换周期", v: "每 30 秒给邻居" },
            { k: "交换内容", v: "完整路由表" },
          ],
          invariant: `RIP 跳数有界不变式：1 ≤ dist ≤ 16 · 16 严格表示不可达`,
        },
      },
      {
        id: "cn13-s1",
        index: 1,
        operatorCall: `routing.compare("RIP", "OSPF", "BGP")`,
        focusLabel: `为何 RIP 怕“坏消息传得慢”？对比 RIP / OSPF / BGP 封装层、算法与适用范围`,
        focusIds: ["rip-vs-ospf"],
        kidAction: `当某条网线断了，RIP 只听隔壁传话，两台路由器可能互相听信旧谣言（“我靠你去→你靠我去”），把跳数一步步数到 16 才发现路断了（慢收敛）！OSPF 不听二手传话，直接全网泛洪路况原件，瞬间收敛！`,
        kidWhy: `RIP 只能管 ≤15 跳的小网络；OSPF 靠划分区域和全局拓扑能管大型企业网；跨自治系统（不同运营商之间）则靠 BGP！`,
        formalAction: `三大路由协议核心对比：RIP（应用层 UDP 520，距离向量 Bellman-Ford，30s 周期发完整表给邻居，存在计数到无穷慢收敛，可用水平分割/毒性逆转缓解）；OSPF（直接封装在 IP 协议号 89，链路状态 Dijkstra，仅拓扑变化时洪泛 LSA 给全区所有路由器，收敛快无环路）；BGP（应用层 TCP 179，路径向量，AS 间策略路由防环）。`,
        formalWhy: `408 选择题超高频秒杀表：RIP→UDP、OSPF→IP、BGP→TCP；RIP 只和邻居换全表、OSPF 和全网换相邻链路状态！`,
        analogyBoundary: null,
        sceneState: {
          headline: `步骤 2 · RIP vs OSPF vs BGP 核心协议栈与收敛对比`,
          formula: `封装必背：RIP → UDP(520) · OSPF → IP(协议号89) · BGP → TCP(179)`,
          cells: [
            { label: "RIP (IGP)", value: "UDP 520", sub: "距离向量 · 跳数≤15", tone: "alert" },
            { label: "OSPF (IGP)", value: "IP 协议 89", sub: "链路状态 · Dijkstra", tone: "ok" },
            { label: "BGP (EGP)", value: "TCP 179", sub: "路径向量 · AS 间", tone: "active" },
          ],
          row2: [
            { label: "RIP 缺陷与对策", value: "慢收敛 (计数∞)", sub: "水平分割/毒性逆转", tone: "alert" },
            { label: "OSPF 优势", value: "无环快收敛", sub: "仅变化时洪泛 LSA", tone: "ok" },
            { label: "BGP 防环", value: "AS-PATH 检查", sub: "含自身 AS 号即丢", tone: "accent" },
          ],
          metrics: [
            { k: "RIP 交换对象", v: "仅相邻路由器" },
            { k: "OSPF 洪泛", v: "本区域全路由器" },
            { k: "OSPF 度量", v: "带宽反比代价" },
            { k: "OSPF 区域", v: "骨干区 Area 0" },
          ],
          invariant: `408 三协议分层铁律：RIP(UDP) / OSPF(IP) / BGP(TCP) · 绝不可混记`,
        },
      },
      {
        id: "cn13-s2",
        index: 2,
        operatorCall: `ospf.dijkstra(src="A", edgeAC=${wAC}) -> dist[D]=${dist.D} (${pathD})`,
        focusLabel: `OSPF 全局拓扑跑 Dijkstra：当 A—C=${wAC} 时，A 到 D 最短路为 ${pathD}（总代价 ${dist.D}）`,
        focusIds: ["ospf-dijk"],
        kidAction: `现在每台 OSPF 路由器手里都有一模一样的完整地图（A-B=2, B-C=3, B-D=6, C-D=1, A-C=${wAC}）。从 A 出发每次挑最近的新城市松弛邻居，按 ${order.join(" → ")} 的顺序收齐全部最短路，到 D 最便宜只要 ${dist.D}（走 ${pathD}）！`,
        kidWhy: `调小或调大 A—C 边权到 5 分界线左右，你会看见最短路立刻从走 B 中转切换成直走 A→C→D！`,
        formalAction: `基于完整链路状态数据库（LSDB）执行 Dijkstra：确定节点次序为 [${order.join(", ")}]，算得最短代价 dist(A)=0、dist(B)=${dist.B}、dist(C)=${dist.C}（经 ${buildPath("C")}）、dist(D)=${dist.D}（经 ${pathD}）。据此填入 A 的转发表：目的 D → 下一跳 ${nextHopD}。`,
        formalWhy: `OSPF 所有同区路由器拥有完全一致的 LSDB，但各自以「自身为根」独立运行 Dijkstra 生成专属最短路径树，因此天然无路由环路！`,
        analogyBoundary: null,
        prompt: {
          question: `已知链路权值 A-B=2、B-C=3、B-D=6、C-D=1、当前 A-C=${wAC}，OSPF 从 A 运行 Dijkstra 算得到达 D 的最小总代价与下一跳是？`,
          ungraded: true,
          choices: [
            {
              id: "c-ospf-ok",
              label: `最小代价 ${dist.D}，路径 ${pathD}（下一跳 ${nextHopD}）`,
              isCorrect: true,
              feedback: `完全准确！对比 A→B→C→D(2+3+1=6)、A→C→D(${wAC}+1=${wAC + 1})、A→B→D(8)，最优解为 ${pathD} = ${dist.D}！`,
            },
            {
              id: "c-ospf-bad",
              label: `最小代价 ${altDistD === dist.D ? dist.D + 2 : altDistD}（未比较经 B 与直连 C 两条路径）`,
              isCorrect: false,
              feedback: `再算一下两条候选路：A→B→C→D = 6，A→C→D = ${wAC}+1 = ${wAC + 1}，两者取小哦！`,
            },
          ],
        },
        sceneState: {
          headline: `步骤 3 · OSPF 链路状态 Dijkstra 最短路树（源点 A，A—C=${wAC}）`,
          formula: `边权: A-B=2, A-C=${wAC}, B-C=3, B-D=6, C-D=1 → 收敛序: ${order.join("→")} · A→D=${dist.D}`,
          cells: nodes.map((nd) => ({
            label: `节点 ${nd}`,
            value: `dist = ${dist[nd]}`,
            sub: buildPath(nd),
            tone: nd === "D" ? "ok" : nd === "A" ? "normal" : "active",
          })),
          row2: [
            { label: "候选 A→B→C→D", value: "2+3+1 = 6", sub: "经 B 中转", tone: dist.D === 6 && pathD === "A→B→C→D" ? "ok" : "muted" },
            { label: "候选 A→C→D", value: `${wAC}+1 = ${wAC + 1}`, sub: "经 A-C 直连", tone: pathD === "A→C→D" ? "ok" : "muted" },
            { label: "A 路由表去 D", value: `下一跳 ${nextHopD}`, sub: `最小代价 ${dist.D}`, tone: "accent" },
          ],
          metrics: [
            { k: "收敛次序", v: order.join(" → ") },
            { k: "dist[C]", v: String(dist.C) },
            { k: "dist[D]", v: String(dist.D) },
            { k: "A 去 D 下一跳", v: nextHopD },
          ],
          invariant: `Dijkstra 最优子结构校验：dist[D](${dist.D}) == min(6, ${wAC + 1}, 8) · 无环路`,
        },
      },
    ];
  },
});

/* ========================================================================== *
 *  LAB 13 (cn-lab-14): TCP 三次握手防历史滞留、四次挥手 TIME-WAIT 2MSL 与流量零窗口探测
 * ========================================================================== */
const CN_LAB_14 = hydrateLesson({
  id: "cn-lab-14",
  title: "TCP 三次握手防历史滞留、四次挥手 TIME-WAIT 2MSL 与流量零窗口探测",
  subject: "CN",
  family: "cn-net",
  difficulty: "传输层必考大题 #13 · 状态机与序号实算",
  examLinkLabel: "408 TCP 连接管理必考 · SYN/FIN 耗序号 / TIME-WAIT 2MSL / 零窗口持续计时器",
  knowledgeId: "cn.trans.tcp_fsm",
  prerequisites: ["TCP 首部 SYN/ACK/FIN 标志位", "面向字节流的序号 seq 与确认号 ack"],
  learningGoal:
    "调节客户端/服务端初始序号 ISN 与 MSL 时长，逐报文推演三次握手、四次挥手（半关闭与 TIME-WAIT 2MSL）的确切 seq/ack 变化，并理解持续计时器如何用零窗口探测破除流量控制死锁。",
  zeroIntro: {
    terms: ["初始序号 ISN", "SYN / FIN 各消耗 1 个序号", "TIME-WAIT 等待 2MSL", "流量控制 rwnd 与零窗口探测"],
    prereq: "只需会做 +1 加法，牢记「纯 ACK 不占序号，SYN 和 FIN 即使没数据也各占 1 个序号」。",
    whyUse: "408 几乎每年必考三次握手第 3 次报文的 seq/ack、为何要三次握手、主动关闭方为何等 2MSL 以及 rwnd=0 时如何恢复发送！",
  },
  summaryKid:
    "打电话前三次确认互相听得见且防旧回音捣乱；挂电话要四步（我说完了、好的、我也说完了、好的再等 2MSL 确认你挂好）；对方喊“仓库满了(rwnd=0)”时，咱定个小闹钟隔会儿敲门试探！",
  summaryFormal:
    "精确推演 TCP 三次握手与四次挥手各报文段 (Flags, seq, ack) 与 FSM 状态变迁，阐明 2MSL 双重作用与持续计时器 1 字节零窗口探测防死锁机制。",
  controls: [
    { id: "isnC", label: "客户端初始序号 ISN(c)", kind: "range", min: 100, max: 500, step: 100, defaultValue: 100 },
    { id: "isnS", label: "服务端初始序号 ISN(s)", kind: "range", min: 200, max: 800, step: 200, defaultValue: 400 },
    {
      id: "mslSec",
      label: "最大报文生存时间 MSL",
      kind: "select",
      options: [
        { value: 30, label: "MSL=30s (2MSL=60s)" },
        { value: 60, label: "MSL=60s (2MSL=120s)" },
        { value: 120, label: "MSL=120s (2MSL=240s)" },
      ],
      defaultValue: 60,
    },
  ],
  buildSteps(inputs): LessonStep[] {
    const isnC = Number(inputs.isnC ?? 100);
    const isnS = Number(inputs.isnS ?? 400);
    const msl = Number(inputs.mslSec ?? 60);

    const twoMsl = 2 * msl;
    // After sending 500B from C and 300B from S
    const finCSeq = isnC + 1 + 500;
    const ackAfterFinC = finCSeq + 1;
    const finSSeq = isnS + 1 + 300 + 50; // S sends 50B more during CLOSE-WAIT
    const ackAfterFinS = finSSeq + 1;

    return [
      {
        id: "cn14-s0",
        index: 0,
        operatorCall: `tcp.handshake3(isnC=${isnC}, isnS=${isnS})`,
        focusLabel: `三次握手精确序号：SYN(${isnC}) → SYN-ACK(${isnS}, ack=${isnC + 1}) → ACK(${isnC + 1}, ack=${isnS + 1})`,
        focusIds: ["tcp-3wh"],
        kidAction: `① 客户端喊 SYN(seq=${isnC})；② 服务端回 SYN+ACK(seq=${isnS}, ack=${isnC + 1})；③ 客户端再回 ACK(seq=${isnC + 1}, ack=${isnS + 1})！如果半路冒出一条半小时前迟到的旧 SYN，服务端回 SYN-ACK 后客户端发现根本没想连，直接发 RST 拒绝，避免服务端傻等白占内存！`,
        kidWhy: `注意：第 3 次纯 ACK 如果不捎带应用数据，就不消耗序号，接下来第一批正式数据的首字节序号依然是 ${isnC + 1}！`,
        formalAction: `① C→S: SYN=1, seq=${isnC}（占 1 序号，C 进 SYN-SENT）；② S→C: SYN=1, ACK=1, seq=${isnS}, ack=${isnC + 1}（占 1 序号，S 进 SYN-RCVD）；③ C→S: ACK=1, seq=${isnC + 1}, ack=${isnS + 1}（纯 ACK 不耗序号，且第 3 次握手允许携带数据！双方进入 ESTABLISHED）。`,
        formalWhy: `三次握手两大核心目的：① 同步双方初始序号 ISN 并确认双向收发能力正常；② 阻止历史上滞留在网络的失效 SYN 报文导致服务端误建立单向半开连接。`,
        analogyBoundary: null,
        prompt: {
          question: `设客户端 ISN=${isnC}、服务端 ISN=${isnS}，三次握手第 3 个纯 ACK 报文段的 (seq, ack) 以及随后客户端发送首个数据字节的序号分别是？`,
          ungraded: true,
          choices: [
            {
              id: "c-3wh-ok",
              label: `第3次报文 (seq=${isnC + 1}, ack=${isnS + 1})，首数据字节序号仍为 ${isnC + 1}`,
              isCorrect: true,
              feedback: `满分细节！SYN 占 1 个序号但纯 ACK 不占序号，故首数据字节序号仍是 ${isnC + 1}！`,
            },
            {
              id: "c-3wh-bad",
              label: `第3次报文 (seq=${isnC + 1}, ack=${isnS + 1})，首数据字节序号变为 ${isnC + 2}`,
              isCorrect: false,
              feedback: `踩中 408 经典坑啦！不携带数据的纯 ACK 报文段「不消耗序号」，所以紧跟的首字节数据仍是 ${isnC + 1}！`,
            },
          ],
        },
        sceneState: {
          headline: `步骤 1 · TCP 三次握手精确序号演进（防历史滞留 SYN）`,
          formula: `SYN(${isnC}) → SYN+ACK(seq=${isnS}, ack=${isnC + 1}) → ACK(seq=${isnC + 1}, ack=${isnS + 1})`,
          flow: [
            { id: "h-1", label: "① C→S SYN", sub: `seq=${isnC} (耗1号)`, tone: "active" },
            { id: "h-2", label: "② S→C SYN+ACK", sub: `seq=${isnS}, ack=${isnC + 1}`, tone: "accent" },
            { id: "h-3", label: "③ C→S ACK", sub: `seq=${isnC + 1}, ack=${isnS + 1}`, tone: "ok" },
            { id: "h-4", label: "ESTABLISHED", sub: `可捎带首字节 ${isnC + 1}`, tone: "ok" },
          ],
          cells: [
            { label: "客户端状态", value: "SYN-SENT→ESTAB", sub: "防历史滞留发RST", tone: "active" },
            { label: "服务端状态", value: "SYN-RCVD→ESTAB", sub: "防半开资源耗尽", tone: "accent" },
            { label: "第3次可带数据?", value: "允许携带!", sub: "前两次不可带数据", tone: "ok" },
            { label: "纯 ACK 耗序号?", value: "否 (0 序号)", sub: "SYN/FIN 各耗 1 号", tone: "normal" },
          ],
          metrics: [
            { k: "C 首数据序号", v: String(isnC + 1) },
            { k: "S 首数据序号", v: String(isnS + 1) },
            { k: "防 SYN 洪泛", v: "SYN Cookie" },
            { k: "为何非两次", v: "防历史滞留连接" },
          ],
          invariant: `序号消耗铁律：SYN 消耗 1 · 纯 ACK 消耗 0 · 握手 3 阶段即可携数据`,
        },
      },
      {
        id: "cn14-s1",
        index: 1,
        operatorCall: `tcp.teardown4(finC=${finCSeq}, finS=${finSSeq}, MSL=${msl}s) -> TIME_WAIT=${twoMsl}s`,
        focusLabel: `四次挥手支持半关闭，主动关闭方发出最后 ACK 后进入 TIME-WAIT 等待 2MSL = ${twoMsl} 秒`,
        focusIds: ["tcp-4wt"],
        kidAction: `客户端发完 500B 数据后喊 FIN(seq=${finCSeq})说“我说完了”；服务端先回 ACK(${ackAfterFinC}) 进入半关闭，把手头最后 50B 说完后再喊 FIN(seq=${finSSeq})；客户端回完最后 ACK(${ackAfterFinS}) 后并不立刻拔线，而是守在 TIME-WAIT 等足 2MSL=${twoMsl} 秒！`,
        kidWhy: `等这 2MSL=${twoMsl} 秒有两大好处：① 万一最后一个 ACK 半路丢了，还能及时接住对方重发的 FIN 再补回一次；② 等旧连接残留的迟到包裹全在网里过期消失！`,
        formalAction: `四次挥手：① C→S FIN(seq=${finCSeq}) [FIN-WAIT-1]；② S→C ACK(ack=${ackAfterFinC}) [C→FIN-WAIT-2, S→CLOSE-WAIT 半关闭，S 仍可发送剩余 50B]；③ S→C FIN+ACK(seq=${finSSeq}, ack=${ackAfterFinC}) [S→LAST-ACK]；④ C→S ACK(seq=${ackAfterFinC}, ack=${ackAfterFinS}) [C→TIME-WAIT 等 2MSL=${twoMsl}s 后 CLOSED]。`,
        formalWhy: `全双工连接双向独立关闭，被动关闭方收到 FIN 时往往还有未发完的数据，因此 ACK 与 FIN 无法合并，形成四次挥手！`,
        analogyBoundary: {
          whereItBreaks: "绝不要误认为“永远是客户端进入 TIME-WAIT”——谁主动先发 FIN 关闭，谁就进入 TIME-WAIT！",
          examTruth: `408 高频细节：四次挥手每个 FIN 消耗 1 序号；主动关闭方必历 FIN-WAIT-1 → FIN-WAIT-2 → TIME-WAIT(2MSL) → CLOSED！`,
        },
        sceneState: {
          headline: `步骤 2 · 四次挥手半关闭与 TIME-WAIT（等待 2MSL = ${twoMsl}s）`,
          formula: `FIN(${finCSeq}) → ACK(${ackAfterFinC}) → [半关闭传50B] → FIN(${finSSeq}) → ACK(${ackAfterFinS}) + 等 ${twoMsl}s`,
          flow: [
            { id: "t-1", label: "① C→S FIN", sub: `seq=${finCSeq}`, tone: "active" },
            { id: "t-2", label: "② S→C ACK", sub: `ack=${ackAfterFinC} 半关闭`, tone: "normal" },
            { id: "t-3", label: "③ S→C FIN+ACK", sub: `seq=${finSSeq}`, tone: "accent" },
            { id: "t-4", label: "④ C→S ACK", sub: `TIME-WAIT ${twoMsl}s`, tone: "ok" },
          ],
          cells: [
            { label: "主动方 C 状态", value: "TIME-WAIT", sub: `持续 2MSL=${twoMsl}s`, tone: "ok" },
            { label: "被动方 S 半关闭", value: "CLOSE-WAIT", sub: "仍可继续发数据", tone: "active" },
            { label: "2MSL 作用 ①", value: "重传末次 ACK", sub: "防 S 重发 FIN 失败", tone: "accent" },
            { label: "2MSL 作用 ②", value: "清零滞留报文", sub: "不污染新五元组", tone: "normal" },
          ],
          metrics: [
            { k: "MSL 设定", v: `${msl} s` },
            { k: "TIME-WAIT", v: `${twoMsl} s (2MSL)` },
            { k: "半关闭状态", v: "FIN-WAIT-2/CLOSE-WAIT" },
            { k: "FIN 耗序号", v: "是 (各消耗 1)" },
          ],
          invariant: `四次挥手终态校验：主动关闭方在 TIME-WAIT 严格停留 2×${msl} = ${twoMsl}s`,
        },
      },
      {
        id: "cn14-s2",
        index: 2,
        operatorCall: `tcp.flowControl(rwnd=0, probeTimer="active")`,
        focusLabel: `流量控制 swnd = min(rwnd, cwnd)：当 rwnd=0 通知丢失，靠「持续计时器 + 1B 零窗口探测」破死锁`,
        focusIds: ["tcp-zwp"],
        kidAction: `接收方缓存塞满时回信喊“rwnd=0，别再发啦！”。过会儿它腾出空位回信说“rwnd=4000”，偏偏这封通知信在半路丢了！幸亏发送方有「持续计时器」，到期就发 1 字节小探针敲门问窗口，一秒破除死锁！`,
        kidWhy: `发送方绝不能一味傻等，接收方也不会给“窗口通告”设重传计时器——所以 1 字节零窗口探测是破除僵局的唯一钥匙！`,
        formalAction: `TCP 通过首部 16 位窗口字段通告接收窗口 rwnd 实现端到端流量控制，实际发送窗口 swnd = min(rwnd, cwnd)。当收到 rwnd=0 时，发送方停止发新数据并启动「持续计时器（Persistence Timer）」；超时即发送 1 字节「零窗口探测报文段」，强制接收方在 ACK 中回复最新 rwnd（即使仍为 0 也重置计时器）。`,
        formalWhy: `408 必考辨析：流量控制是端到端防接收方缓存溢出（看 rwnd），拥塞控制是全局防网络路由器拥堵（看 cwnd）；零窗口探测即使在 rwnd=0 时也允许发送！`,
        analogyBoundary: null,
        prompt: {
          question: `主动关闭方等待 2MSL（当前 ${twoMsl}s）以及流量控制中收到 rwnd=0 后防止非零窗口通告丢失死锁，分别依赖什么机制？`,
          ungraded: true,
          choices: [
            {
              id: "c-fsm-ok",
              label: `TIME-WAIT 等待 ${twoMsl}s；发送方启动「持续计时器」发零窗口探测报文`,
              isCorrect: true,
              feedback: `完全正确！2MSL=${twoMsl}s 保障四次挥手可靠落幕，持续计时器 + 零窗口探测彻底杜绝 rwnd=0 死锁！`,
            },
            {
              id: "c-fsm-bad",
              label: `CLOSE-WAIT 等待 ${msl}s；接收方启动重传计时器反复重发 rwnd 通告`,
              isCorrect: false,
              feedback: `注意两处混淆：① 等待 2MSL(${twoMsl}s) 的是主动关闭方的 TIME-WAIT；② 破除零窗口死锁靠的是发送方的「持续计时器」！`,
            },
          ],
        },
        sceneState: {
          headline: `步骤 3 · TCP 流量控制与零窗口探测破除死锁（swnd = min(rwnd, cwnd)）`,
          formula: `rwnd=0 → 发送方启持续计时器 → 发 1B 探测报文 → 接收方回 ACK(新 rwnd) 恢复发送`,
          cells: [
            { label: "阶段 1 · 零窗", value: "rwnd = 0", sub: "停止发送普通数据", tone: "alert" },
            { label: "阶段 2 · 通告丢", value: "rwnd=4000 丢!", sub: "双方陷入互等死锁", tone: "alert" },
            { label: "阶段 3 · 探针", value: "持续计时器到期", sub: "发 1B 零窗口探测", tone: "accent" },
            { label: "阶段 4 · 恢复", value: "ACK(rwnd=4000)", sub: "死锁解除继续发", tone: "ok" },
          ],
          row2: [
            { label: "流量控制 (点对点)", value: "受 rwnd 限制", sub: "防接收缓存溢出", tone: "active" },
            { label: "拥塞控制 (全局)", value: "受 cwnd 限制", sub: "防网络链路过载", tone: "accent" },
            { label: "发送窗口上限", value: "min(rwnd, cwnd)", sub: "二者取较小值", tone: "ok" },
          ],
          metrics: [
            { k: "发送窗公式", v: "min(rwnd, cwnd)" },
            { k: "破死锁计时器", v: "持续计时器" },
            { k: "探测报文", v: "允许发 1 字节" },
            { k: "2MSL 时长", v: `${twoMsl} s` },
          ],
          invariant: `TCP 可靠控制校验：swnd ≤ min(rwnd, cwnd) · rwnd=0 时仍允许发零窗口探测`,
        },
      },
    ];
  },
});

/* ========================================================================== *
 *  LAB 14 (cn-lab-15): TCP 慢开始/拥塞避免/快重传快恢复全周期 & DNS/HTTP(1.1→2→3) RTT 推演
 * ========================================================================== */
const CN_LAB_15 = hydrateLesson({
  id: "cn-lab-15",
  title: "TCP 慢开始/拥塞避免/快重传快恢复全周期 & DNS/HTTP(1.1→2→3) RTT 推演",
  subject: "CN",
  family: "cn-net",
  difficulty: "408 计网压轴全套 #14 · 拥塞曲线 + HTTP RTT",
  examLinkLabel: "408 超高频综合 · cwnd/ssthresh 全周期曲线 / 3冗余ACK vs 超时 / HTTP 1.1→2→3 RTT",
  knowledgeId: "cn.trans.congestion",
  prerequisites: ["TCP 往返时延 RTT 与最大报文段长度 MSS", "TCP 三次握手耗时 1 RTT"],
  learningGoal:
    "调节初始门限 ssthresh、丢包触发类型（3 个冗余 ACK 快恢复 vs RTO 超时）与网页内嵌对象数 N，逐轮实算 TCP Reno 拥塞窗口曲线，并精确推导 DNS 与 HTTP/1.1→2→3 页面加载总 RTT。",
  zeroIntro: {
    terms: ["慢开始（指数翻倍）", "拥塞避免（线性 +1）", "快重传与快恢复（TCP Reno）", "HTTP 非持续 / 持续 / 流水线 / QUIC"],
    prereq: "只需会做 ×2、+1 和 ÷2 取整，以及知道每次建立 TCP 连接需要 1 RTT。",
    whyUse: "TCP 拥塞窗口逐轮数值推演 + HTTP 页面加载总 RTT 是 408 传输层与应用层分值最高的两座金矿，常常同卷双考！",
  },
  summaryKid:
    "发车上高速：刚起步每圈速度翻倍（慢开始），过红线门限后每圈只加 1（拥塞避免）；轻微擦碰（3个重复ACK）直接降速到一半继续跑（快恢复），严重追尾（超时）必须退回 1 档重新起步！",
  summaryFormal:
    "逐轮仿真 TCP Reno 慢开始（上限钳位 ssthresh）、拥塞避免（+1 MSS/RTT）及丢包分支（3-DupACK 快恢复 cwnd=ssthresh' vs RTO 超时 cwnd=1），并量化 HTTP/1.1、HTTP/2、HTTP/3 端到端 RTT 演进。",
  controls: [
    {
      id: "initSsthresh",
      label: "初始门限 ssthresh",
      kind: "select",
      options: [
        { value: 8, label: "8 MSS" },
        { value: 12, label: "12 MSS (非2次幂试炼)" },
        { value: 16, label: "16 MSS" },
      ],
      defaultValue: 16,
    },
    {
      id: "lossEvent",
      label: "峰值拥塞事件",
      kind: "select",
      options: [
        { value: "3dup", label: "3 个冗余 ACK (快重传/快恢复)" },
        { value: "timeout", label: "RTO 超时 (退回慢开始 cwnd=1)" },
      ],
      defaultValue: "3dup",
    },
    { id: "httpObj", label: "网页内嵌对象数 N", kind: "range", min: 2, max: 6, step: 1, unit: "个", defaultValue: 4 },
  ],
  buildSteps(inputs): LessonStep[] {
    const initTh = Number(inputs.initSsthresh ?? 16);
    const is3Dup = String(inputs.lossEvent ?? "3dup") === "3dup";
    const httpObj = Number(inputs.httpObj ?? 4);

    // Exact round-by-round TCP Reno simulation
    const preRounds: Array<{ r: number; cwnd: number; phase: string; tone: "active" | "accent" | "alert" }> = [];
    let cw = 1;
    let r = 0;
    preRounds.push({ r, cwnd: cw, phase: "慢开始", tone: "active" });
    while (cw < initTh) {
      r++;
      cw = Math.min(initTh, cw * 2);
      preRounds.push({
        r,
        cwnd: cw,
        phase: cw === initTh ? "达门限→CA" : "慢开始×2",
        tone: cw === initTh ? "accent" : "active",
      });
    }
    // 2 rounds of Congestion Avoidance until peak loss
    for (let k = 0; k < 2; k++) {
      r++;
      cw += 1;
      preRounds.push({
        r,
        cwnd: cw,
        phase: k === 1 ? "峰值丢包!" : "拥塞避免+1",
        tone: k === 1 ? "alert" : "accent",
      });
    }
    const peakRound = r;
    const peakCwnd = cw;
    const newTh = Math.max(2, Math.floor(peakCwnd / 2));

    // Post-loss 3 rounds
    const postRounds: Array<{ r: number; cwnd: number; phase: string; tone: "ok" | "active" | "accent" }> = [];
    let postCw = is3Dup ? newTh : 1;
    postRounds.push({
      r: peakRound + 1,
      cwnd: postCw,
      phase: is3Dup ? "快恢复=门限" : "超时重置=1",
      tone: "ok",
    });
    for (let k = 1; k <= 2; k++) {
      if (is3Dup) {
        postCw += 1;
        postRounds.push({ r: peakRound + 1 + k, cwnd: postCw, phase: "拥塞避免+1", tone: "accent" });
      } else {
        postCw = postCw < newTh ? Math.min(newTh, postCw * 2) : postCw + 1;
        postRounds.push({
          r: peakRound + 1 + k,
          cwnd: postCw,
          phase: postCw <= newTh ? "慢开始×2" : "拥塞避免+1",
          tone: "active",
        });
      }
    }

    // HTTP RTT exact calculations (1 HTML base + httpObj embedded images; excluding DNS which is shown as +1 RTT on cache miss)
    const rttNonPersist = 2 * (1 + httpObj); // Each of (1 + N) objects needs 1 TCP + 1 HTTP
    const rttPersistNoPipe = 2 + httpObj; // 1 TCP + 1 HTML + N serial objects
    const rttPersistPipeOrH2 = 3; // 1 TCP + 1 HTML + 1 multiplexed batch
    const rttHttp3 = 2; // 0-RTT/1-RTT QUIC (1 RTT handshake+HTML or 2 RTT total cold start for HTML+batch)

    return [
      {
        id: "cn15-s0",
        index: 0,
        operatorCall: `tcp.ccPreLoss(ssthresh=${initTh}) -> peak(R${peakRound}, cwnd=${peakCwnd})`,
        focusLabel: `从 cwnd=1 指数翻倍（不越门限 ${initTh}），随后拥塞避免每轮 +1 升至峰值 ${peakCwnd} MSS`,
        focusIds: ["cc-pre"],
        kidAction: `刚发车 cwnd=1，每过 1 个 RTT 就翻倍加速（${preRounds.filter((x) => x.cwnd <= initTh).map((x) => x.cwnd).join(" → ")}）！一撞上门限 ${initTh} 就切入稳健模式每轮只 +1，直到第 ${peakRound} 轮爬到 ${peakCwnd} MSS 时发生拥塞！`,
        kidWhy: `注意当门限=${initTh} 不是 2 的整次幂（如 12）时，8 翻倍绝不冲过 12 变成 16，必须精准踩刹车停在 12 进入拥塞避免！`,
        formalAction: `初始 cwnd=1、ssthresh=${initTh}：经慢开始阶段指数增长至门限（钳位 min(2·cwnd, ssthresh)），随后转入拥塞避免阶段线性增长（每 RTT 增 1 MSS），第 ${peakRound} 轮达峰值 cwnd=${peakCwnd} MSS 并触发「${is3Dup ? "3 个冗余 ACK" : "RTO 超时"}」。`,
        formalWhy: `408 高频真题细则：若当前 cwnd < ssthresh 且 2·cwnd > ssthresh（如 ssthresh=12 时由 8→12），下一轮直接取 ssthresh，不可越过门限！`,
        analogyBoundary: null,
        sceneState: {
          headline: `步骤 1 · 慢开始 → 拥塞避免逐轮曲线（ssthresh=${initTh} → 峰值 ${peakCwnd}）`,
          formula: `cwnd 轨迹：${preRounds.map((x) => `R${x.r}:${x.cwnd}`).join(" → ")} (单位 MSS)`,
          cells: preRounds.map((x) => ({
            label: `轮次 R${x.r}`,
            value: `${x.cwnd} MSS`,
            sub: x.phase,
            tone: x.tone,
          })),
          metrics: [
            { k: "初始 cwnd", v: "1 MSS" },
            { k: "初始门限", v: `${initTh} MSS` },
            { k: "丢包轮次", v: `第 ${peakRound} 轮` },
            { k: "峰值 cwnd", v: `${peakCwnd} MSS` },
          ],
          invariant: `门限钳位校验：慢开始末轮精确落于 ssthresh=${initTh} · 未越界`,
        },
      },
      {
        id: "cn15-s1",
        index: 1,
        operatorCall: `tcp.ccOnLoss(peak=${peakCwnd}, event="${is3Dup ? "3dup" : "timeout"}") -> ssthresh'=${newTh}, cwnd'=${postRounds[0].cwnd}`,
        focusLabel: is3Dup
          ? `3 冗余 ACK 快恢复：ssthresh' = ⌊${peakCwnd}/2⌋ = ${newTh}，cwnd 直接置 ${newTh} 并线性 +1`
          : `RTO 超时重传：ssthresh' = ⌊${peakCwnd}/2⌋ = ${newTh}，cwnd 暴跌重置为 1 重新慢开始！`,
        focusIds: ["cc-loss"],
        kidAction: is3Dup
          ? `收到 3 个重复 ACK 说明后面的包裹还能到达，网络只是轻度堵车！快重传立刻补发丢包，门限砍半到 ${newTh}，窗口也直接落到 ${newTh}（不掉回 1！）接着每轮 +1 稳步恢复！`
          : `RTO 超时说明连个回音都没回来，网络严重大堵车！门限砍半到 ${newTh}，窗口直接打回原形重置为 1，从头慢开始翻倍试探！`,
        kidWhy: `两种丢包都会把新门限设为峰值的一半（⌊${peakCwnd}/2⌋=${newTh}），最大区别就在于下一轮 cwnd 是掉到 ${newTh}（Reno 快恢复）还是掉到 1（超时）！`,
        formalAction: `在峰值 cwnd=${peakCwnd} 触发${is3Dup ? " 3 个冗余 ACK（TCP Reno 快重传+快恢复）" : " RTO 超时"}：新门限 ssthresh' = max(2, ⌊${peakCwnd}/2⌋) = ${newTh} MSS；${is3Dup ? `下一轮 R${peakRound + 1} 执行快恢复 cwnd = ssthresh' = ${newTh} MSS，随后按拥塞避免递增为 ${postRounds.map((x) => x.cwnd).join(" → ")}。` : `下一轮 R${peakRound + 1} 强制置 cwnd = 1 MSS 重新慢开始，后续演进为 ${postRounds.map((x) => x.cwnd).join(" → ")}。`}`,
        formalWhy: `408 真题默契：涉及 3 个冗余 ACK 一律按 TCP Reno 快恢复算法处理（cwnd = 新 ssthresh，随后线性 +1），除非题干明确声明采用早期 Tahoe 算法。`,
        analogyBoundary: {
          whereItBreaks: "切忌把「超时」和「3 个冗余 ACK」混为一谈——只有超时才把 cwnd 打回 1 MSS！",
          examTruth: `标准 408 答案：两者均置 ssthresh' = max(2, ⌊cwnd/2⌋) = ${newTh}；3-DupACK 置 cwnd = ${newTh}（线性+1），超时置 cwnd = 1（指数×2）！`,
        },
        prompt: {
          question: `当前峰值 cwnd=${peakCwnd} MSS 时发生「${is3Dup ? "收到 3 个冗余 ACK（Reno 快恢复）" : "RTO 超时"}」，下一轮的新门限 ssthresh' 与 cwnd 分别是？`,
          ungraded: true,
          choices: [
            {
              id: "c-cc-ok",
              label: `ssthresh' = ${newTh} MSS，cwnd = ${postRounds[0].cwnd} MSS`,
              isCorrect: true,
              feedback: `完全准确！峰值 ${peakCwnd} 砍半得新门限 ${newTh}，${is3Dup ? `快恢复令 cwnd=${newTh} 直接拥塞避免` : "超时令 cwnd=1 重启慢开始"}！`,
            },
            {
              id: "c-cc-swap",
              label: `ssthresh' = ${newTh} MSS，cwnd = ${is3Dup ? 1 : newTh} MSS`,
              isCorrect: false,
              feedback: `把「3 冗余 ACK 快恢复」与「RTO 超时」的下一轮 cwnd 记反啦！再核对一下上方的边界警示卡片！`,
            },
          ],
        },
        sceneState: {
          headline: `步骤 2 · 拥塞丢包分支演进（峰值 ${peakCwnd} → 新门限 ${newTh} MSS）`,
          formula: `R${peakRound}(${peakCwnd}) --[${is3Dup ? "3冗余ACK" : "RTO超时"}]--> ${postRounds.map((x) => `R${x.r}:${x.cwnd}`).join(" → ")}`,
          cells: [
            { label: `峰值 R${peakRound}`, value: `${peakCwnd} MSS`, sub: is3Dup ? "3-DupACK!" : "RTO超时!", tone: "alert" },
            ...postRounds.map((x) => ({
              label: `轮次 R${x.r}`,
              value: `${x.cwnd} MSS`,
              sub: x.phase,
              tone: x.tone,
            })),
          ],
          row2: [
            { label: "3冗余ACK (Reno)", value: `th=${newTh}, cw=${newTh}`, sub: "快恢复→线性+1", tone: is3Dup ? "ok" : "muted" },
            { label: "RTO 超时", value: `th=${newTh}, cw=1`, sub: "重置→慢开始×2", tone: !is3Dup ? "ok" : "muted" },
          ],
          metrics: [
            { k: "新门限 ssthresh'", v: `${newTh} MSS` },
            { k: "恢复首轮 cwnd", v: `${postRounds[0].cwnd} MSS` },
            { k: "R+2 / R+3", v: `${postRounds[1].cwnd} → ${postRounds[2].cwnd} MSS` },
            { k: "发送窗实限", v: "min(rwnd, cwnd)" },
          ],
          invariant: `Reno 拥塞控制校验：ssthresh'=max(2,⌊${peakCwnd}/2⌋)=${newTh} · 下轮 cwnd=${postRounds[0].cwnd}`,
        },
      },
      {
        id: "cn15-s2",
        index: 2,
        operatorCall: `http.rttCompare(objects=${httpObj}) -> nonPersist=${rttNonPersist}, persist=${rttPersistNoPipe}, h2=${rttPersistPipeOrH2}`,
        focusLabel: `DNS(UDP 53) 解析后加载 1 HTML + ${httpObj} 对象：非持续 ${rttNonPersist} RTT → 持续 ${rttPersistNoPipe} RTT → 流水线/H2 ${rttPersistPipeOrH2} RTT`,
        focusIds: ["http-rtt"],
        kidAction: `打开一个带 ${httpObj} 张图片的网页（不含 DNS 耗时）：老式非持续 HTTP 每拿 1 个文件都要重新握手建连接，足足花 ${rttNonPersist} 个来回；HTTP/1.1 持续连接复用 1 条连接省到 ${rttPersistNoPipe} 个来回；HTTP/2 多路复用一口气打包拿走只要 ${rttPersistPipeOrH2} 个来回，HTTP/3 换 UDP(QUIC) 连握手都省！`,
        kidWhy: `别忘了进门之前还有 DNS 查电话簿：主机先向本地域名服务器发递归查询，本地域名服务器再向根→顶级→权限服务器逐级迭代查询（UDP 53）！`,
        formalAction: `设 DNS 已命中缓存（若未命中则额外加 DNS 解析时间），加载 1 个基础 HTML + ${httpObj} 个同源内嵌对象（不计传输时延）：① HTTP/1.1 非持续（无并行）= 2×(1+${httpObj}) = ${rttNonPersist} RTT；② 持续非流水线 = 1(TCP)+1(HTML)+${httpObj} = ${rttPersistNoPipe} RTT；③ 持续流水线 / HTTP/2 多路复用 = 1+1+1 = ${rttPersistPipeOrH2} RTT；④ HTTP/3 基于 UDP+QUIC，合并传输与 TLS 握手并根除 TCP 队头阻塞。`,
        formalWhy: `408 必考审题陷阱：看清题干是否要求「包含 DNS 耗时」、对象是否「同源可复用连接」、以及「是否允许浏览器并行建立连接」！`,
        analogyBoundary: null,
        prompt: {
          question: `不计 DNS 与传输时延，加载 1 个 HTML 及 ${httpObj} 个同源图片，HTTP/1.1「非持续无并行」与「持续非流水线」各需多少 RTT？`,
          ungraded: true,
          choices: [
            {
              id: "c-http-ok",
              label: `非持续 ${rttNonPersist} RTT；持续非流水线 ${rttPersistNoPipe} RTT`,
              isCorrect: true,
              feedback: `精准无误！非持续 2×(1+${httpObj})=${rttNonPersist} RTT；持续非流水线 1(TCP)+1(HTML)+${httpObj}=${rttPersistNoPipe} RTT！`,
            },
            {
              id: "c-http-bad",
              label: `非持续 ${1 + httpObj} RTT；持续非流水线 ${rttPersistPipeOrH2} RTT`,
              isCorrect: false,
              feedback: `非持续模式每个对象都要「1 RTT 建 TCP + 1 RTT 取文件 = 2 RTT」，持续非流水线则需逐个串行取 ${httpObj} 个对象哦！`,
            },
          ],
        },
        sceneState: {
          headline: `步骤 3 · DNS 与 HTTP/1.1 → HTTP/2 → HTTP/3(QUIC) 耗时推演（1 HTML + ${httpObj} 对象）`,
          formula: `非持续=2(1+${httpObj})=${rttNonPersist}RTT · 持续非流水=2+${httpObj}=${rttPersistNoPipe}RTT · 流水/H2=${rttPersistPipeOrH2}RTT · H3(QUIC)≈${rttHttp3}RTT`,
          flow: [
            { id: "ap-dns", label: "DNS (UDP 53)", sub: "本地递归+迭代", tone: "normal" },
            { id: "ap-h1", label: "HTTP/1.1 非持续", sub: `${rttNonPersist} RTT`, tone: "alert" },
            { id: "ap-h1p", label: "HTTP/1.1 持续", sub: `非流${rttPersistNoPipe} / 流水${rttPersistPipeOrH2}`, tone: "accent" },
            { id: "ap-h23", label: "HTTP/2 → H3", sub: `多路复用 / QUIC(UDP)`, tone: "ok" },
          ],
          cells: [
            { label: "非持续 (无并行)", value: `${rttNonPersist} RTT`, sub: `每对象 2 RTT`, tone: "alert" },
            { label: "持续非流水线", value: `${rttPersistNoPipe} RTT`, sub: `1TCP+1HTML+${httpObj}`, tone: "active" },
            { label: "持续流水 / H2", value: `${rttPersistPipeOrH2} RTT`, sub: `H2 二进制帧复用`, tone: "ok" },
            { label: "HTTP/3 (QUIC)", value: `≤ ${rttHttp3} RTT`, sub: "UDP 消 TCP 队头阻塞", tone: "accent" },
          ],
          metrics: [
            { k: "总文件数", v: `1 HTML + ${httpObj} 图` },
            { k: "持续省 RTT", v: `省 ${rttNonPersist - rttPersistNoPipe} RTT` },
            { k: "DNS 协议", v: "UDP 53 (区传TCP)" },
            { k: "HTTP/3 底层", v: "QUIC over UDP" },
          ],
          invariant: `RTT 单调演进校验：非持续(${rttNonPersist}) > 持续非流(${rttPersistNoPipe}) ≥ 流水/H2(${rttPersistPipeOrH2}) ≥ H3(${rttHttp3})`,
        },
      },
    ];
  },
});

export const CN_LABS_BATCH: InteractiveLesson[] = [
  CN_LAB_02,
  CN_LAB_03,
  CN_LAB_04,
  CN_LAB_05,
  CN_LAB_06,
  CN_LAB_07,
  CN_LAB_08,
  CN_LAB_09,
  CN_LAB_10,
  CN_LAB_11,
  CN_LAB_12,
  CN_LAB_13,
  CN_LAB_14,
  CN_LAB_15,
];
