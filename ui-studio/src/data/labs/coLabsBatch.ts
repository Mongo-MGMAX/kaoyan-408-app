import type {
  InteractiveLesson,
  LabControlSpec,
  LessonStep,
} from "../../types/uiBridge";

type CellTone = "normal" | "active" | "alert" | "ok" | "accent" | "muted";
type BoxTone = "normal" | "active" | "alert" | "ok" | "accent";

interface CellSpec {
  label: string;
  value: string;
  sub?: string;
  tone?: CellTone;
}

function toBin(n: number, bits: number): string {
  if (bits >= 32) return (n >>> 0).toString(2).padStart(32, "0");
  const mask = (1 << bits) - 1;
  return ((n & mask) >>> 0).toString(2).padStart(bits, "0");
}

function toHex(n: number, digits = 2): string {
  return "0x" + (n >>> 0).toString(16).toUpperCase().padStart(digits, "0");
}

function defaultInputs(controls: LabControlSpec[]): Record<string, number | string> {
  const out: Record<string, number | string> = {};
  for (const c of controls) out[c.id] = c.defaultValue;
  return out;
}

function finalizeLab(spec: Omit<InteractiveLesson, "steps">): InteractiveLesson {
  const defaults = defaultInputs(spec.controls ?? []);
  return {
    ...spec,
    steps: spec.buildSteps ? spec.buildSteps(defaults) : [],
  };
}

/* ============================================================================
 * 模块一 · 数据表示与运算（9 个实验：co-lab-02 ~ co-lab-10）
 * ========================================================================== */

const CO_LAB_02 = finalizeLab({
  id: "co-lab-02",
  title: "原码、反码、补码与移码四码同屏对照",
  subject: "CO",
  family: "bits-memory",
  difficulty: "数据表示核心 #2",
  examLinkLabel: "408 必考 · 机器数编码范围 / -0 与 -128 边界 / 移码阶码保序",
  knowledgeId: "co.data.codes_compare",
  prerequisites: ["二进制权值", "带符号整数基础"],
  learningGoal:
    "调节十进制真值、特例边界与移码偏置，对比 8 位原码、反码、补码、移码的逐位演化及数值单调性。",
  zeroIntro: {
    terms: ["原码（符号+绝对值）", "反码与补码（模运算表示）", "移码（真值加偏置常数）"],
    prereq: "会十进制转 7 位二进制即可上手。",
    whyUse: "408 选择题高频挖坑：-0 有几种表示？-128 为什么原码反码装不下？移码和补码只差哪一位？",
  },
  summaryKid:
    "同一个数字穿上四套不同“制服”：原码直接挂正负号牌，反码把负数灯全翻反，补码再加 1 把两个 0 合二为一，移码全体抬高方便比大小！",
  summaryFormal:
    "在 8 位定点字长下同步计算原码、反码、补码及偏置移码，检验 ±0 唯一性、-128 最小负数边界以及移码无符号保序特性。",
  controls: [
    { id: "val", label: "8 位真值 x", kind: "range", min: -127, max: 127, step: 1, defaultValue: -45 },
    {
      id: "special",
      label: "边界特例切换",
      kind: "select",
      options: [
        { value: "normal", label: "按滑块真值 x" },
        { value: "negZero", label: "特例：-0（双零冲突）" },
        { value: "minNeg", label: "特例：-128（补码独有）" },
      ],
      defaultValue: "normal",
    },
    {
      id: "biasMode",
      label: "移码偏置方式",
      kind: "select",
      options: [
        { value: "128", label: "标准移码 (+128 / 2^7)" },
        { value: "127", label: "IEEE 阶码偏置 (+127)" },
      ],
      defaultValue: "128",
    },
  ],
  buildSteps(inputs): LessonStep[] {
    const special = String(inputs.special ?? "normal");
    const rawVal = Number(inputs.val ?? -45);
    const bias = Number(inputs.biasMode ?? 128);

    const isNegZero = special === "negZero";
    const isMinNeg = special === "minNeg";
    const x = isNegZero ? 0 : isMinNeg ? -128 : rawVal;
    const labelX = isNegZero ? "-0" : String(x);

    let signMag = "";
    let ones = "";
    let twos = "";
    if (isNegZero) {
      signMag = "10000000";
      ones = "11111111";
      twos = "00000000";
    } else if (isMinNeg) {
      signMag = "溢出(无)";
      ones = "溢出(无)";
      twos = "10000000";
    } else if (x >= 0) {
      signMag = toBin(x, 8);
      ones = signMag;
      twos = signMag;
    } else {
      const mag = -x;
      signMag = "1" + toBin(mag, 7);
      ones = "1" + toBin((~mag) & 0x7f, 7);
      twos = toBin(x & 0xff, 8);
    }

    const biasedNum = x + bias;
    const biasValid = biasedNum >= 0 && biasedNum <= 255;
    const excess = biasValid ? toBin(biasedNum, 8) : "溢出(无)";
    const twosHex = toHex(parseInt(twos, 2), 2);
    const excessHex = biasValid ? toHex(biasedNum, 2) : "溢出";
    const wrongHex = toHex((parseInt(twos, 2) ^ 0x01) & 0xff, 2);

    const bitCells = (bits: string, tag: string): CellSpec[] => {
      if (bits.length !== 8) {
        return [{ label: tag, value: bits, sub: "超出 [-127, +127]", tone: "alert" }];
      }
      return bits.split("").map((b, i) => ({
        label: i === 0 ? `${tag}·符号` : `b${7 - i}`,
        value: b,
        tone: i === 0 ? (b === "1" ? "alert" : "ok") : b === "1" ? "active" : "muted",
      }));
    };

    return [
      {
        id: "co02-s0",
        index: 0,
        operatorCall: `codes.signMagAndOnes(x=${labelX})`,
        focusLabel: `原码 ${signMag} 与反码 ${ones} 的符号位保留与数值位按位取反`,
        focusIds: ["sign-bit"],
        kidAction: `数字 ${labelX} 先穿“原码衣”：最左边写正负号，右边 7 格写绝对值；负数换“反码衣”时，符号不动，右边 7 个开关全部拨到相反方向！`,
        kidWhy: `正数的原码、反码、补码完全一模一样；只有负数才需要翻开关，并且特例 -0 和 -128 会立刻暴露出原码和反码的短板！`,
        formalAction: `真值 ${labelX}：原码=${signMag}，反码=${ones}。${isMinNeg ? "8 位原/反码最小仅到 -127，故 -128 无法表示。" : isNegZero ? "原码存在 +0(00000000) 与 -0(10000000) 两种编码。" : x < 0 ? "负数反码由原码符号位不变、数值位按位取反求得。" : "非负数三码合一。"}`,
        formalWhy: `原码/反码表示范围对称 [-127, +127]，但因 0 占用两个编码，硬件加减法电路还需额外判断符号与循环进位。`,
        analogyBoundary: null,
        sceneState: {
          headline: `步骤 1 · 原码与反码逐位对照（真值 ${labelX}）`,
          formula: `[${labelX}]原 = ${signMag}  |  [${labelX}]反 = ${ones}`,
          cells: bitCells(signMag, "原"),
          row2: bitCells(ones, "反"),
          metrics: [
            { k: "真值 x", v: labelX },
            { k: "8位原码", v: signMag },
            { k: "8位反码", v: ones },
            { k: "原/反码范围", v: "[-127, +127]" },
          ],
          invariant: `8 位原码与反码均存在 ±0 双编码 · 共表示 255 个不同数值`,
        },
      },
      {
        id: "co02-s1",
        index: 1,
        operatorCall: `codes.twosComplement(x=${labelX})`,
        focusLabel: `反码末位 +1 得唯一补码 ${twos}（${twosHex}），消除 -0 并多表示 -128`,
        focusIds: ["twos-row"],
        kidAction: `给反码的最后一格加 1 就变成“补码”：${isNegZero ? "-0 的 11111111 加 1 进位丢掉后正好变成 00000000，+0 和 -0 终于合体！" : isMinNeg ? "省出来的 10000000 刚好用来装 -128！" : `得到 ${twos}（${twosHex}）！`}`,
        kidWhy: `补码把多余的“-0”编码回收利用，正好腾出一个座位给 -128，所以 8 位补码能装 256 个互不相同的整数！`,
        formalAction: `[${labelX}]补 = ${twos}B = ${twosHex}。补码唯一编码 0（00000000B），并将 10000000B 定义为 -2^7 = -128，表示范围扩展为 [-128, +127]。`,
        formalWhy: `在模 2^8 运算体系下，[-x]补 = (~[x]补) + 1（连同符号位取反加 1），但对 -128 求相反数 +128 会发生溢出！`,
        analogyBoundary: {
          whereItBreaks: "「补码 = 反码末位加 1」在 -128 上无法由原码/反码推导，因为 8 位原/反码根本不存在 -128。",
          examTruth: "408 必背：8 位补码 10000000B = -128，其相反数 +128 溢出，执行取反加 1 仍得 10000000B！",
        },
        sceneState: {
          headline: `步骤 2 · 补码编码与 0/-128 边界（[${labelX}]补 = ${twosHex}）`,
          formula: `补码范围 [-128, +127] · 唯一零 00000000B · 最小负数 10000000B`,
          cells: bitCells(twos, "补"),
          metrics: [
            { k: "8位补码(Bin)", v: twos },
            { k: "8位补码(Hex)", v: twosHex },
            { k: "0 的编码数", v: "仅 1 个" },
            { k: "补码范围", v: "[-128, +127]" },
          ],
          invariant: `补码 256 个位串与 [-128, +127] 一一双射 · 无双零冗余`,
        },
      },
      {
        id: "co02-s2",
        index: 2,
        operatorCall: `codes.excess(x=${labelX}, bias=${bias})`,
        focusLabel: `移码 = 真值 + ${bias} → ${excess}（${excessHex}），观察与补码符号位关系`,
        focusIds: ["excess-row"],
        kidAction: `把每个数都加上“垫脚石” ${bias}：${biasValid ? `${x} + ${bias} = ${biasedNum} → ${excess}！以后只要按无符号数直接比大小，就能看出谁大谁小！` : `${x} + ${bias} = ${biasedNum} 小于 0，在 +${bias} 偏置下放不下！`}`,
        kidWhy: `当偏置为标准 2^(n-1)=128 时，移码就是把补码的最高位取反（0变1、1变0）；这样真值越大，移码的无符号整数就严格越大！`,
        formalAction: `偏置 +${bias} 下：[${labelX}]移 = ${x} + ${bias} = ${biasedNum} → ${excess}（${excessHex}）。${bias === 128 ? "标准移码与补码仅最高位相反，数值位完全一致。" : "偏置 +127（IEEE 754 阶码规则）使全 0 对应 -127、全 1 对应 +128 作为特殊保留值。"}`,
        formalWhy: `浮点数比较大小时需要先比阶码；采用移码存储阶码，硬件只需用无符号比较器即可完成带符号阶码的比较！`,
        analogyBoundary: null,
        prompt: {
          question: `当前真值 ${labelX}，采用 +${bias} 偏置移码时，其 8 位移码（Hex）与 8 位补码（Hex）分别是？`,
          ungraded: true,
          choices: [
            {
              id: "c-ok",
              label: `移码 ${excessHex}，补码 ${twosHex}`,
              isCorrect: true,
              feedback: `完全正确！移码 = ${x} + ${bias} = ${biasedNum}（${excessHex}），补码 = ${twosHex}。`,
            },
            {
              id: "c-bad",
              label: `移码 ${twosHex}，补码 ${wrongHex}`,
              isCorrect: false,
              feedback: `注意区分补码与移码：标准移码(+128)与补码最高位恰好相反，而 +127 偏置还要再减 1 哦！`,
            },
          ],
        },
        sceneState: {
          headline: `步骤 3 · 补码 vs 移码 (+${bias}) 逐位对比`,
          formula: `[${labelX}]移 = ${x} + ${bias} = ${biasedNum} (${excessHex}) | [${labelX}]补 = ${twosHex}`,
          cells: bitCells(twos, "补"),
          row2: bitCells(excess, "移"),
          metrics: [
            { k: "移码偏置", v: `+${bias}` },
            { k: "移码无符号值", v: biasValid ? String(biasedNum) : "溢出" },
            { k: "移码(Hex)", v: excessHex },
            { k: "与补码差异", v: bias === 128 ? "仅最高位取反" : "差 127 偏置" },
          ],
          invariant: `移码单调保序：x1 < x2 ⇔ [x1]移 < [x2]移（按无符号比较）`,
        },
      },
    ];
  },
});

const CO_LAB_03 = finalizeLab({
  id: "co-lab-03",
  title: "定点加减溢出判定与 ALU 四大标志位 (ZF/SF/OF/CF)",
  subject: "CO",
  family: "bits-memory",
  difficulty: "数据运算核心 #3",
  examLinkLabel: "408 高频 · ALU 进位链 / OF 有符号溢出 vs CF 无符号借进位 / 条件转移",
  knowledgeId: "co.data.alu_flags",
  prerequisites: ["8 位补码编码", "二进制加法进位"],
  learningGoal:
    "调节两个 8 位操作数与加/减模式，实时推演补码加法器逐位进位、双符号位判溢出以及 ZF/SF/OF/CF 四个硬件标志位。",
  zeroIntro: {
    terms: ["OF（有符号溢出标志）", "CF（无符号进位/借位标志）", "ZF（零标志）与 SF（符号标志）"],
    prereq: "只需明白补码减法就是 A + (~B) + 1。",
    whyUse: "408 真题常给两条汇编指令让你判断 CF、OF、ZF、SF 值，80% 的错误源于把减法的 CF 和 OF 混为一谈！",
  },
  summaryKid:
    "ALU 算完会举起 4 面小旗子：结果全 0 举 ZF，最高位是 1 举 SF，带符号算爆了举 OF，无符号进位或借位举 CF！",
  summaryFormal:
    "通过 8 位全加器链（Cin = Sub）计算结果 R 及每级进位 Ci，严格按硬件逻辑公式导出 ZF、SF、OF = C8⊕C7、CF = Cin⊕C8。",
  controls: [
    { id: "a", label: "操作数 A (8位有符号)", kind: "range", min: -128, max: 127, step: 1, defaultValue: 90 },
    { id: "b", label: "操作数 B (8位有符号)", kind: "range", min: -128, max: 127, step: 1, defaultValue: 60 },
    {
      id: "op",
      label: "ALU 运算类型",
      kind: "select",
      options: [
        { value: "add", label: "加法 A + B (Cin=0)" },
        { value: "sub", label: "减法 A - B (Cin=1)" },
      ],
      defaultValue: "add",
    },
  ],
  buildSteps(inputs): LessonStep[] {
    const a = Number(inputs.a ?? 90);
    const b = Number(inputs.b ?? 60);
    const op = String(inputs.op ?? "add");
    const isSub = op === "sub";

    const ua = a & 0xff;
    const ub = b & 0xff;
    const cin = isSub ? 1 : 0;
    const bEff = isSub ? (~ub) & 0xff : ub;

    const carries: number[] = [cin];
    let resU = 0;
    for (let i = 0; i < 8; i++) {
      const ba = (ua >>> i) & 1;
      const bb = (bEff >>> i) & 1;
      const sum = ba + bb + carries[i];
      resU |= (sum & 1) << i;
      carries.push(sum >>> 1);
    }
    const resS = resU >= 128 ? resU - 256 : resU;
    const c7 = carries[7]; // carry into MSB
    const c8 = carries[8]; // carry out of MSB

    const zf = resU === 0 ? 1 : 0;
    const sf = (resU >>> 7) & 1;
    const of = c8 ^ c7;
    const cf = cin ^ c8;

    // Dual-sign (变形补码) check using 2 sign bits
    const sA = (ua >>> 7) & 1;
    const sBeff = (bEff >>> 7) & 1;
    const dualSum = ((sA << 1) | sA) + ((sBeff << 1) | sBeff) + c7;
    const sf1 = (dualSum >>> 1) & 1;
    const sf2 = dualSum & 1;
    const dualSignStr = `${sf1}${sf2}`;

    const trueSigned = isSub ? a - b : a + b;
    const trueUnsigned = isSub ? ua - ub : ua + ub;
    const opSym = isSub ? "-" : "+";
    const rightFlagStr = `OF=${of}, CF=${cf}`;
    const wrongFlagStr = `OF=${of ^ 1}, CF=${cf}`;
    const wrongFlagStr2 = `OF=${of}, CF=${cf ^ 1}`;

    return [
      {
        id: "co03-s0",
        index: 0,
        operatorCall: `alu.prepare(A=${a}, B=${b}, op="${op}")`,
        focusLabel: `硬件将 ${isSub ? "减法转为 A + (~B) + 1（Cin=1）" : "加法直接送入 A + B + 0（Cin=0）"}`,
        focusIds: ["alu-in"],
        kidAction: `计算器其实只会做加法！${isSub ? `算 ${a} - ${b} 时，先把 B(${toBin(ub, 8)}) 逐位翻反变成 ${toBin(bEff, 8)}，再把入口进位 Cin 拨成 1！` : `算 ${a} + ${b} 时，直接把两个 8 位二进制送进加法器，Cin 保持 0！`}`,
        kidWhy: `用 1 个多路选择器和 8 个反相器就能复用同一套全加器同时完成加减法，大大节省芯片面积！`,
        formalAction: `A=${toHex(ua)} (${toBin(ua, 8)}B)，B=${toHex(ub)} (${toBin(ub, 8)}B)；${isSub ? `减法控制信号 Sub=Cin=1，实际送入加法器 Y = ~B = ${toBin(bEff, 8)}B` : `加法控制信号 Sub=Cin=0，直接送入 Y = B = ${toBin(bEff, 8)}B`}。`,
        formalWhy: `在补码体系中 A - B ≡ A + (-B) ≡ A + (~B) + 1 (mod 2^8)，无需单独构建减法器硬件。`,
        analogyBoundary: null,
        sceneState: {
          headline: `步骤 1 · ALU 输入端预处理（${a} ${opSym} ${b}）`,
          formula: `X = ${toBin(ua, 8)} (${toHex(ua)})  |  Y = ${toBin(bEff, 8)}  |  Cin = ${cin}`,
          flow: [
            { id: "in-a", label: `操作数 A`, sub: `${a} (${toHex(ua)})`, tone: "active" },
            { id: "in-b", label: isSub ? `取反 ~B` : `直通 B`, sub: `${toBin(bEff, 8)}`, tone: "accent" },
            { id: "in-cin", label: `进位输入 Cin`, sub: isSub ? "1 (Sub=1)" : "0 (Add=0)", tone: isSub ? "alert" : "ok" },
            { id: "in-alu", label: `8位全加器`, sub: `X + Y + Cin`, tone: "normal" },
          ],
          metrics: [
            { k: "有符号真值", v: `${a} ${opSym} ${b} = ${trueSigned}` },
            { k: "无符号视角", v: `${ua} ${opSym} ${ub} = ${trueUnsigned}` },
            { k: "入口进位 Cin", v: String(cin) },
            { k: "截断后 8 位", v: `${toHex(resU)} (${resS})` },
          ],
          invariant: `补码加减统一入口：R = (A + (Sub ? ~B : B) + Sub) mod 256`,
        },
      },
      {
        id: "co03-s1",
        index: 1,
        operatorCall: `alu.carryChain(C7=${c7}, C8=${c8}, dualSign=${dualSignStr})`,
        focusLabel: `最高位进位 C8=${c8}、次高位进位 C7=${c7} → 双符号位 ${dualSignStr}（OF=${of}）`,
        focusIds: ["carry-c8"],
        kidAction: `从最右边一路往左传进位：传进符号位的是 C7=${c7}，从符号位冒出去的是 C8=${c8}。两者${c8 === c7 ? "一样，没撞车（OF=0）" : "不一样，带符号数溢出了（OF=1）"}！`,
        kidWhy: `用“双符号位”看更直观：00 是正数、11 是负数，只有 01（正溢出）或 10（负溢出）才说明冲破了 [-128, +127] 的围墙！`,
        formalAction: `逐位进位得 C7=${c7}、C8=${c8}，故 OF = C8 ⊕ C7 = ${of}；等价双符号位为 ${dualSignStr}（${dualSignStr === "01" ? "正溢出" : dualSignStr === "10" ? "负溢出" : "无溢出"}）。结果 8 位 = ${toBin(resU, 8)}B。`,
        formalWhy: `单符号位判溢出公式 OF = C_n ⊕ C_{n-1} 与双符号位判溢出 OF = Sf1 ⊕ Sf2 逻辑完全等价！`,
        analogyBoundary: null,
        sceneState: {
          headline: `步骤 2 · 逐位进位链与双符号位判溢出`,
          formula: `R = ${toBin(resU, 8)}B (${toHex(resU)})  |  C8=${c8}, C7=${c7}  →  OF = ${c8}⊕${c7} = ${of}`,
          cells: toBin(resU, 8)
            .split("")
            .map((bit, idx) => ({
              label: `R${7 - idx}`,
              value: bit,
              sub: `c${8 - idx}=${carries[8 - idx]}`,
              tone: idx === 0 && of === 1 ? "alert" : bit === "1" ? "active" : "muted",
            })),
          metrics: [
            { k: "C8 (最高位进出)", v: String(c8) },
            { k: "C7 (进入符号位)", v: String(c7) },
            { k: "双符号位 Sf1Sf2", v: dualSignStr },
            { k: "有符号溢出 OF", v: of ? "1 (溢出!)" : "0 (正常)" },
          ],
          invariant: `OF = C8 ⊕ C7 = Sf1 ⊕ Sf2 = ${of} · 异号相加 / 同号相减永不溢出`,
        },
      },
      {
        id: "co03-s2",
        index: 2,
        operatorCall: `alu.flags(ZF=${zf}, SF=${sf}, OF=${of}, CF=${cf})`,
        focusLabel: `硬件同步锁存标志寄存器：ZF=${zf}、SF=${sf}、OF=${of}、CF=${cf}`,
        focusIds: ["flags-box"],
        kidAction: `不管你把它当有符号还是无符号，ALU 每次都一口气把 4 面旗子全升起来：ZF=${zf}、SF=${sf}、OF=${of}、CF=${cf}！`,
        kidWhy: `硬件并不知道程序员写的变量是 int 还是 unsigned，所以同时算出 OF（给 int 用）和 CF（给 unsigned 用），让后面的跳转指令自己挑！`,
        formalAction: `ZF = (R==0) = ${zf}；SF = R7 = ${sf}；OF = C8⊕C7 = ${of}；CF = Cin⊕C8 = ${cin}⊕${c8} = ${cf}（${isSub ? (cf ? "无符号减法发生借位" : "无符号减法无借位") : cf ? "无符号加法发生进位溢出" : "无符号加法无溢出"}）。`,
        formalWhy: `408 必背硬件公式：CF = Sub ⊕ Cout！加法时 CF = Cout；减法时无借位反而是 Cout = 1，必须异或 Sub=1 才得到正确的借位标志 CF！`,
        analogyBoundary: {
          whereItBreaks: "不能以为“最高位有进位 Cout=1 就说明减法借位或有符号溢出”！",
          examTruth: "减法中 Cout=1 恰恰表示 A ≥ B（无借位，CF=0）；且 CF 只管无符号，OF 只管有符号，二者彼此独立！",
        },
        prompt: {
          question: `执行 8 位运算 ${a} ${opSym} ${b}（无符号视角 ${ua} ${opSym} ${ub}）后，ALU 置出的 (OF, CF) 组合是？`,
          ungraded: true,
          choices: [
            {
              id: "c-ok",
              label: rightFlagStr,
              isCorrect: true,
              feedback: `准确！有符号真值 ${trueSigned} ${of ? "超出 [-128,127] 故 OF=1" : "在范围内故 OF=0"}；无符号真值 ${trueUnsigned} ${cf ? "超出 [0,255] 故 CF=1" : "在 [0,255] 内故 CF=0"}。`,
            },
            {
              id: "c-bad1",
              label: wrongFlagStr,
              isCorrect: false,
              feedback: `核对有符号溢出 OF：真值 ${trueSigned} 是否落在 [-128, +127] 内？`,
            },
            {
              id: "c-bad2",
              label: wrongFlagStr2,
              isCorrect: false,
              feedback: `核对无符号标志 CF = Cin ⊕ C8 = ${cin} ⊕ ${c8}，或直接看无符号 ${ua} ${opSym} ${ub} = ${trueUnsigned} 是否越出 [0,255]！`,
            },
          ],
        },
        sceneState: {
          headline: `步骤 3 · PSW 四大状态标志寄存器实测输出`,
          formula: `ZF=${zf}  SF=${sf}  OF=${of}  CF=${cf}  |  结果 R = ${toHex(resU)} (有符号 ${resS} / 无符号 ${resU})`,
          cells: [
            { label: "ZF (零标志)", value: String(zf), sub: zf ? "结果全 0" : "结果非 0", tone: zf ? "ok" : "muted" },
            { label: "SF (符号)", value: String(sf), sub: sf ? "最高位为 1" : "最高位为 0", tone: sf ? "accent" : "normal" },
            { label: "OF (有符号溢出)", value: String(of), sub: of ? "int 越界!" : "int 有效", tone: of ? "alert" : "ok" },
            { label: "CF (无符号借/进)", value: String(cf), sub: cf ? "unsigned 越界!" : "unsigned 有效", tone: cf ? "alert" : "ok" },
          ],
          metrics: [
            { k: "int 结果有效?", v: of ? "否 (溢出)" : `是 (${resS})` },
            { k: "unsigned 有效?", v: cf ? "否 (进/借位)" : `是 (${resU})` },
            { k: "条件转移 A<B(有符号)", v: isSub ? (sf ^ of ? "成立 (SF⊕OF=1)" : "不成立") : "仅减法比较" },
            { k: "条件转移 A<B(无符号)", v: isSub ? (cf ? "成立 (CF=1)" : "不成立") : "仅减法比较" },
          ],
          invariant: `同一条加法器电路同时服务 int(看 OF/SF) 与 unsigned(看 CF)`,
        },
      },
    ];
  },
});

const CO_LAB_04 = finalizeLab({
  id: "co-lab-04",
  title: "先行进位加法器 (CLA) 进位链与门延迟推演",
  subject: "CO",
  family: "bits-memory",
  difficulty: "运算器电路 #4",
  examLinkLabel: "408 考点 · 进位生成 Gi / 传递 Pi / 成组先行进位 / 门级延迟对比",
  knowledgeId: "co.data.cla_adder",
  prerequisites: ["全加器逻辑表达式", "与门/或门延迟"],
  learningGoal:
    "调节两个 4 位二进制加数与初始进位 C0，拆解每位 Gi/Pi、并行进位展开式，并对比行波进位(RCA)与先行进位(CLA)的门延迟。",
  zeroIntro: {
    terms: ["进位产生函数 Gi = Ai·Bi", "进位传递函数 Pi = Ai⊕Bi", "先行进位（Carry Lookahead）"],
    prereq: "知道一位全加器的和 S = A⊕B⊕C 与进位 C' = AB + (A⊕B)C。",
    whyUse: "408 常考：4 位 CLA 算完 C4 需几级门延迟？为什么 32 位加法器要分层成组先行进位而不是一步展开？",
  },
  summaryKid:
    "普通加法像传话筒，第 4 位干等前面一位一位传进位；CLA 像装了广播喇叭，所有位提前用 G 和 P 算好暗号，3 步同时出进位！",
  summaryFormal:
    "基于 Gi = AiBi、Pi = Ai⊕Bi 将 4 位进位 C1~C4 展开为两级与或式，并计算组传递 P* 与组生成 G* 以支持多片级联。",
  controls: [
    { id: "a", label: "4 位加数 A (0..15)", kind: "range", min: 0, max: 15, step: 1, defaultValue: 13 },
    { id: "b", label: "4 位加数 B (0..15)", kind: "range", min: 0, max: 15, step: 1, defaultValue: 7 },
    {
      id: "c0",
      label: "最低位进位输入 C0",
      kind: "select",
      options: [
        { value: 0, label: "C0 = 0" },
        { value: 1, label: "C0 = 1" },
      ],
      defaultValue: 1,
    },
  ],
  buildSteps(inputs): LessonStep[] {
    const a = Number(inputs.a ?? 13);
    const b = Number(inputs.b ?? 7);
    const c0 = Number(inputs.c0 ?? 1);

    const ai = [0, 1, 2, 3].map((i) => (a >>> i) & 1);
    const bi = [0, 1, 2, 3].map((i) => (b >>> i) & 1);
    const gi = [0, 1, 2, 3].map((i) => ai[i] & bi[i]);
    const pi = [0, 1, 2, 3].map((i) => ai[i] ^ bi[i]);

    const c1 = gi[0] | (pi[0] & c0);
    const c2 = gi[1] | (pi[1] & gi[0]) | (pi[1] & pi[0] & c0);
    const c3 =
      gi[2] |
      (pi[2] & gi[1]) |
      (pi[2] & pi[1] & gi[0]) |
      (pi[2] & pi[1] & pi[0] & c0);
    const pStar = pi[3] & pi[2] & pi[1] & pi[0];
    const gStar =
      gi[3] |
      (pi[3] & gi[2]) |
      (pi[3] & pi[2] & gi[1]) |
      (pi[3] & pi[2] & pi[1] & gi[0]);
    const c4 = gStar | (pStar & c0);

    const cs = [c0, c1, c2, c3, c4];
    const si = [0, 1, 2, 3].map((i) => pi[i] ^ cs[i]);
    const sumVal = a + b + c0;
    const sum4 = sumVal & 0xf;

    const rcaDelay = 8; // 4 stages * 2 gate delays for carry
    const claDelay = 3; // 1 (G/P) + 2 (AND-OR)

    const gVec = [...gi].reverse().join("");
    const pVec = [...pi].reverse().join("");

    return [
      {
        id: "co04-s0",
        index: 0,
        operatorCall: `cla.genProp(A=${toBin(a, 4)}, B=${toBin(b, 4)})`,
        focusLabel: `第 1 级门并行产出所有位 Gi=${gVec}、Pi=${pVec}（仅 1 ty，不依赖任何进位！）`,
        focusIds: ["gp-layer"],
        kidAction: `四位同时开跑：如果某一位 A 和 B 都是 1，它自己就能造进位（G=1）；如果恰好一个 1 一个 0，它就像透明管道，前面来进位就立刻传过去（P=1）！`,
        kidWhy: `G 和 P 只看当前这一位的 A 和 B，完全不用等低位算完，所以 4 位在第 1 个门延迟就能全部准备好！`,
        formalAction: `A=${toBin(a, 4)}B、B=${toBin(b, 4)}B → 同步算出 G[3..0]=${gVec}、P[3..0]=${pVec}。所有 Gi=Ai·Bi 与 Pi=Ai⊕Bi 并行完成。`,
        formalWhy: `将进位递推式改写为 C_{i+1} = Gi + Pi·Ci 后，所有高阶进位都可以展开为仅含 G、P、C0 的两级积之和。`,
        analogyBoundary: null,
        sceneState: {
          headline: `步骤 1 · 并行生成进位产生信号 Gi 与传递信号 Pi`,
          formula: `A=${toBin(a, 4)} (${a})  +  B=${toBin(b, 4)} (${b})  +  C0=${c0}`,
          cells: [3, 2, 1, 0].map((i) => ({
            label: `位 ${i}: A${i}=${ai[i]}, B${i}=${bi[i]}`,
            value: `G${i}=${gi[i]}  P${i}=${pi[i]}`,
            sub: gi[i] ? "自产进位" : pi[i] ? "透传进位" : "吸收进位",
            tone: gi[i] ? "alert" : pi[i] ? "accent" : "muted",
          })),
          metrics: [
            { k: "生成向量 G[3..0]", v: gVec },
            { k: "传递向量 P[3..0]", v: pVec },
            { k: "本级门延迟", v: "1 ty (并行)" },
            { k: "初始进位 C0", v: String(c0) },
          ],
          invariant: `对任意位 i，Gi 与 Pi 互斥：Gi · Pi ≡ 0`,
        },
      },
      {
        id: "co04-s1",
        index: 1,
        operatorCall: `cla.carryTree(G=${gVec}, P=${pVec}, C0=${c0})`,
        focusLabel: `两级与-或门并行产生 C1=${c1}, C2=${c2}, C3=${c3}, C4=${c4}（总延迟仅 3 ty！）`,
        focusIds: ["carry-tree"],
        kidAction: `大喇叭广播！第 2~3 个门延迟里，C1、C2、C3、C4 四个进位同时跳出来，比逐位传递（8 级延迟）快了一倍多！`,
        kidWhy: `因为 C4 的表达式直接连到 G、P 和 C0，中间没有一级一级的串联等待！`,
        formalAction: `CLA 并行计算：C1=${c1}、C2=${c2}、C3=${c3}、C4=${c4}；成组信号 G*=${gStar}、P*=${pStar}，满足 C4 = G* + P*·C0 = ${c4}。`,
        formalWhy: `4 位行波进位(RCA)从 C0 到 C4 需经过 4×2=8 级门延迟，而 4 位 CLA 从输入到全部进位就绪仅需 1(G/P)+2(与或)=3 级门延迟！`,
        analogyBoundary: {
          whereItBreaks: "不能无限把 32 位甚至 64 位做成单层全先行进位！",
          examTruth: "每增加 1 位，与门扇入数就 +1；超过 4 位后扇入过大导致电路面积爆炸、延迟反升，因此 16/32 位加法器采用「组内并行 + 组间并行(二级 CLA)」！",
        },
        prompt: {
          question: `当前 A=${a}(${toBin(a, 4)}B)、B=${b}(${toBin(b, 4)}B)、C0=${c0}，4 位 CLA 算出的组生成 G*、组传递 P* 与最高进位 C4 分别是？`,
          ungraded: true,
          choices: [
            {
              id: "c-ok",
              label: `G*=${gStar}, P*=${pStar}, C4=${c4}`,
              isCorrect: true,
              feedback: `完全正确！C4 = G* + P*·C0 = ${gStar} + ${pStar}·${c0} = ${c4}，总和 ${sumVal}。`,
            },
            {
              id: "c-bad",
              label: `G*=${gStar ^ 1}, P*=${pStar}, C4=${c4 ^ 1}`,
              isCorrect: false,
              feedback: `核对 A+B+C0 = ${sumVal} 是否 ≥ 16（C4=${c4}），以及 A+B = ${a + b} 是否 ≥ 16（G*=${gStar}）！`,
            },
          ],
        },
        sceneState: {
          headline: `步骤 2 · CLA 并行进位树与门延迟对比 (3 ty vs 8 ty)`,
          formula: `G*=${gStar}, P*=${pStar}  →  C4 = G* + P*·C0 = ${c4}`,
          bars: [
            { label: "CLA: G/P", start: 0, end: 1, lane: 0, tone: "accent" },
            { label: "CLA: AND-OR 得 C1..C4", start: 1, end: 3, lane: 0, tone: "ok" },
            { label: "CLA: S3", start: 3, end: 4, lane: 0, tone: "active" },
            { label: "RCA: C1", start: 0, end: 2, lane: 1, tone: "normal" },
            { label: "RCA: C2", start: 2, end: 4, lane: 1, tone: "normal" },
            { label: "RCA: C3", start: 4, end: 6, lane: 1, tone: "alert" },
            { label: "RCA: C4", start: 6, end: 8, lane: 1, tone: "alert" },
          ],
          maxTime: 9,
          metrics: [
            { k: "C4..C1 进位", v: `${c4}${c3}${c2}${c1}` },
            { k: "组信号 (G*, P*)", v: `(${gStar}, ${pStar})` },
            { k: "CLA 进位延迟", v: `${claDelay} ty` },
            { k: "RCA 进位延迟", v: `${rcaDelay} ty` },
          ],
          invariant: `两级 CLA 级联即可用 4 片 4-bit CLA 搭建高速 16 位加法器`,
        },
      },
      {
        id: "co04-s2",
        index: 2,
        operatorCall: `cla.sumOut(P=${pVec}, C=${c3}${c2}${c1}${c0})`,
        focusLabel: `最终和位 Si = Pi ⊕ Ci = ${toBin(sum4, 4)}B，与 C4=${c4} 拼得总和 ${sumVal}`,
        focusIds: ["sum-out"],
        kidAction: `最后只需再过 1 个异或门，把每位准备好的 Pi 和刚算出的进位 Ci 异或，就得到准确答案 ${sumVal}！`,
        kidWhy: `全加器本和 S_i = A_i ⊕ B_i ⊕ C_i = P_i ⊕ C_i，之前算好的 P_i 直接复用，一丁点儿也不浪费！`,
        formalAction: `和位输出 S[3..0] = ${[...si].reverse().join("")}B（十进制 ${sum4}），最高进位 C4 = ${c4}，合成无符号结果 = ${c4}×16 + ${sum4} = ${sumVal}。`,
        formalWhy: `4 位 CLA 从输入就绪到最高和位 S3 输出仅需 4 级门延迟（若按异或=1 ty），显著缩短 CPU 关键路径。`,
        analogyBoundary: null,
        sceneState: {
          headline: `步骤 3 · 复用 Pi 异或输出最终和位 S[3..0]`,
          formula: `(${a}) + (${b}) + C0(${c0}) = ${sumVal}  →  C4=${c4}, S=${toBin(sum4, 4)}B`,
          cells: [3, 2, 1, 0].map((i) => ({
            label: `S${i} = P${i}⊕C${i}`,
            value: String(si[i]),
            sub: `${pi[i]} ⊕ ${cs[i]}`,
            tone: si[i] ? "ok" : "muted",
          })),
          metrics: [
            { k: "十进制总和", v: `${a}+${b}+${c0}=${sumVal}` },
            { k: "4位和 S[3..0]", v: `${toBin(sum4, 4)}B` },
            { k: "最高进位 C4", v: String(c4) },
            { k: "校验 C4×16+S", v: `${c4 * 16 + sum4} == ${sumVal}` },
          ],
          invariant: `4 位 CLA 输出恒满足 C4·2^4 + S[3..0] === A + B + C0`,
        },
      },
    ];
  },
});

const CO_LAB_05 = finalizeLab({
  id: "co-lab-05",
  title: "算术移位与逻辑移位（原/反/补码填补规则对比）",
  subject: "CO",
  family: "bits-memory",
  difficulty: "数据运算核心 #5",
  examLinkLabel: "408 高频 · 补码算术右移填符号位 / 负奇数向 -∞ 取整 / 左移溢出判定",
  knowledgeId: "co.data.shift_ops",
  prerequisites: ["原码反码补码编码", "二进制乘除 2^k"],
  learningGoal:
    "调节带符号 8 位数、移位方向与位数，同屏对照逻辑移位与原/反/补码算术移位的空位填补规则及舍入误差。",
  zeroIntro: {
    terms: ["逻辑移位（无符号补 0）", "算术移位（保留符号位）", "向 -∞ 舍入 vs 向 0 截断"],
    prereq: "知道二进制小数点右移 1 位等于乘 2、左移 1 位等于除 2。",
    whyUse: "408 几乎隔年考一次：负数补码算术右移补 1 还是补 0？为什么 -5 >> 1 得到 -3 而不是 -2？",
  },
  summaryKid:
    "逻辑移位不管正负全往空位塞 0；补码算术右移要保护负数身份，左边空位复制符号位（负数补 1，正数补 0）！",
  summaryFormal:
    "对比 8 位逻辑移位及原码、反码、补码算术移位的填补位与有效位丢失，量化左移溢出条件与负奇数右移向负无穷取整规律。",
  controls: [
    { id: "val", label: "8 位带符号数 x", kind: "range", min: -120, max: 120, step: 1, defaultValue: -25 },
    {
      id: "dir",
      label: "移位方向",
      kind: "select",
      options: [
        { value: "right", label: "右移 (>> k，对应 ÷2^k)" },
        { value: "left", label: "左移 (<< k，对应 ×2^k)" },
      ],
      defaultValue: "right",
    },
    { id: "bits", label: "移位位数 k", kind: "range", min: 1, max: 3, step: 1, defaultValue: 1 },
  ],
  buildSteps(inputs): LessonStep[] {
    const x = Number(inputs.val ?? -25);
    const dir = String(inputs.dir ?? "right");
    const k = Number(inputs.bits ?? 1);
    const isRight = dir === "right";
    const factor = 1 << k;

    const u8 = x & 0xff;
    const sign = x < 0 ? 1 : 0;
    const mag = Math.abs(x);

    // Logical shift (on raw 8-bit twos-complement pattern)
    const logicRes = isRight ? u8 >>> k : (u8 << k) & 0xff;

    // Two's complement arithmetic shift
    const twosArithVal = isRight ? x >> k : ((x << k) << 24) >> 24;
    const twosArithU8 = twosArithVal & 0xff;
    const leftOverflow = !isRight && (x * factor < -128 || x * factor > 127);

    // Sign-magnitude arithmetic shift (sign stays, numeric shifts with 0)
    const smMagShifted = isRight ? mag >>> k : (mag << k) & 0x7f;
    const smBin = String(sign) + toBin(smMagShifted, 7);
    const smVal = sign ? -smMagShifted : smMagShifted;

    // Ones'-complement arithmetic shift (sign stays, fill with sign bit)
    const onesNum = sign ? (~mag) & 0x7f : mag;
    let onesShifted = 0;
    if (isRight) {
      const fillMask = sign ? ((1 << k) - 1) << (7 - k) : 0;
      onesShifted = (onesNum >>> k) | fillMask;
    } else {
      const fillLow = sign ? (1 << k) - 1 : 0;
      onesShifted = ((onesNum << k) & 0x7f) | fillLow;
    }
    const onesBin = String(sign) + toBin(onesShifted, 7);

    const cTruncDiv = Math.trunc(x / factor);
    const diffFromC = isRight && twosArithVal !== cTruncDiv;

    const wrongTwos = isRight ? (logicRes >= 128 ? logicRes - 256 : logicRes) : twosArithVal + (twosArithVal === 0 ? 2 : -1);
    const safeWrong = wrongTwos === twosArithVal ? twosArithVal + 1 : wrongTwos;

    return [
      {
        id: "co05-s0",
        index: 0,
        operatorCall: `shift.fillRules(x=${x}, dir="${dir}", k=${k})`,
        focusLabel: `对照四种移位填补位：补码${isRight ? `右移补符号位 ${sign}` : "左移低位补 0"}`,
        focusIds: ["fill-table"],
        kidAction: `记住口诀最不容易混：正数三种算术移位全补 0；负数时——原码总补 0，反码总补 1，补码“左 0 右 1”！`,
        kidWhy: `因为负数补码的末尾是加过 1 的，左边代表高位（像反码一样补 1），右边代表低位（像原码一样补 0）！`,
        formalAction: `8 位补码 [${x}]补 = ${toBin(u8, 8)}B。执行 ${isRight ? `右移 ${k} 位` : `左移 ${k} 位`}：逻辑移位补 0 → ${toBin(logicRes, 8)}B；补码算术移位${isRight ? `高位补 ${sign}` : "低位补 0"} → ${toBin(twosArithU8, 8)}B。`,
        formalWhy: `逻辑移位服务于无符号数和位串操作；算术移位服务于带符号数定标乘除 2^k，必须按编码体系决定填补位。`,
        analogyBoundary: null,
        sceneState: {
          headline: `步骤 1 · 8 位补码原值与补码算术${isRight ? "右" : "左"}移 ${k} 位`,
          formula: `[${x}]补 = ${toBin(u8, 8)}B  ${isRight ? `>> ${k}` : `<< ${k}`}  →  ${toBin(twosArithU8, 8)}B (真值 ${twosArithVal})`,
          cells: toBin(u8, 8)
            .split("")
            .map((b, i) => ({
              label: `原 b${7 - i}`,
              value: b,
              tone: i === 0 ? "accent" : b === "1" ? "active" : "muted",
            })),
          row2: toBin(twosArithU8, 8)
            .split("")
            .map((b, i) => ({
              label: `新 b${7 - i}`,
              value: b,
              tone:
                (isRight && i < k) || (!isRight && i >= 8 - k)
                  ? "ok"
                  : leftOverflow && i === 0
                    ? "alert"
                    : b === "1"
                      ? "active"
                      : "muted",
            })),
          metrics: [
            { k: "原真值 x", v: String(x) },
            { k: "补码算术结果", v: `${twosArithVal} (${toHex(twosArithU8)})` },
            { k: "逻辑移位结果", v: `${logicRes} (${toHex(logicRes)})` },
            { k: "填补位(补码)", v: isRight ? `高位补 ${sign}` : "低位补 0" },
          ],
          invariant: `负数算术移位填补口诀：原码全 0 · 反码全 1 · 补码左 0 右 1`,
        },
      },
      {
        id: "co05-s1",
        index: 1,
        operatorCall: `shift.compareAllCodes(x=${x}, dir="${dir}", k=${k})`,
        focusLabel: `四类移位位串同屏比对：逻辑 ${toBin(logicRes, 8)} / 补码 ${toBin(twosArithU8, 8)} / 原码 ${smBin} / 反码 ${onesBin}`,
        focusIds: ["code-compare"],
        kidAction: `把四套移位机器并排放一起看：逻辑移位最“傻瓜”，直接把符号位也推走了；而三种算术移位都会保住数字的符号身份！`,
        kidWhy: `如果把负数 ${x} 错误地做逻辑右移，最高位进了 0，负数瞬间就变成正数 ${logicRes} 了！`,
        formalAction: `同一位串经 ${isRight ? "右移" : "左移"} ${k} 位后：逻辑移位=${toBin(logicRes, 8)}B(${logicRes})；补码算术=${toBin(twosArithU8, 8)}B(${twosArithVal})；原码算术=${smBin}B(${smVal})；反码算术=${onesBin}B。`,
        formalWhy: `在 C 语言中，unsigned 变量右移编译为逻辑右移指令（SHR），而 signed int 右移编译为算术右移指令（SAR）！`,
        analogyBoundary: null,
        sceneState: {
          headline: `步骤 2 · 逻辑移位 vs 原/反/补码算术移位对照`,
          formula: `方向=${isRight ? "右移" : "左移"} ${k} 位  |  目标倍率=${isRight ? `÷${factor}` : `×${factor}`}`,
          cells: [
            { label: "逻辑移位 (SHR/SHL)", value: toBin(logicRes, 8), sub: `无符号 ${logicRes}`, tone: sign && isRight ? "alert" : "normal" },
            { label: "补码算术 (SAR/SAL)", value: toBin(twosArithU8, 8), sub: `真值 ${twosArithVal}`, tone: leftOverflow ? "alert" : "ok" },
            { label: "原码算术 (符号固定)", value: smBin, sub: `真值 ${smVal}`, tone: "active" },
            { label: "反码算术 (补符号位)", value: onesBin, sub: `负数补 1`, tone: "accent" },
          ],
          metrics: [
            { k: "C 整数除法/乘法", v: isRight ? `trunc(${x}/${factor})=${cTruncDiv}` : `${x}×${factor}=${x * factor}` },
            { k: "补码算术移位值", v: String(twosArithVal) },
            { k: "左移是否溢出?", v: leftOverflow ? "是 (越界!)" : "否" },
            { k: "与 C 除法差值", v: diffFromC ? "差 1 (向-∞取整!)" : "一致" },
          ],
          invariant: `补码算术左移溢出判定：移出的高位与新符号位不全相同时发生溢出`,
        },
      },
      {
        id: "co05-s2",
        index: 2,
        operatorCall: `shift.precisionAudit(x=${x}, dir="${dir}", k=${k})`,
        focusLabel: isRight
          ? `核查右移精度：补码右移向 -∞ 取整得 ${twosArithVal}，C 除法向 0 截断得 ${cTruncDiv}`
          : `核查左移溢出：理论值 ${x * factor}，8 位补码结果 ${twosArithVal}（${leftOverflow ? "发生溢出!" : "精确无溢出"}）`,
        focusIds: ["precision-audit"],
        kidAction: isRight
          ? `注意负数奇数除以 2 的小陷阱：比如 -25 ÷ 2 = -12.5，C 语言直接砍小数得到 -12，但补码右移会滑向更小的 -13！`
          : `左移就像把数字放大 ${factor} 倍：只要放大后超过 [-128, +127]，最高有效位被挤出去就会翻车溢出！`,
        kidWhy: isRight
          ? `负数补码右移每丢掉一个低位的 1，相当于减去了一个正小数，所以结果总是“向下取整”到更小的整数（floor）！`
          : `若想安全用移位代替乘法，必须确保乘积不越出 [-128, +127]！`,
        formalAction: isRight
          ? `补码算术右移恒等于 ⌊x / 2^k⌋ = ${twosArithVal}；当 x < 0 且低 ${k} 位非全 0 时，它比向零截断除法 ${cTruncDiv} 小 1（C 编译器会自动加偏置 (2^k - 1) 再右移修正）。`
          : `理想乘积 x × ${factor} = ${x * factor}，8 位截断补码值 = ${twosArithVal}，${leftOverflow ? "因超出 [-128, +127] 导致有效位丢失而溢出！" : "未越界，移位精确等价于乘法。"}`,
        formalWhy: `408 真题常考 GCC 把有符号除法 x / 2^k 编译为「若 x<0 先加 (2^k-1) 再算术右移 k 位」的底层原理！`,
        analogyBoundary: {
          whereItBreaks: "不能简单认为 C 语言的 x / 2 等价于补码算术右移 x >> 1！",
          examTruth: "对负奇数（如 -25），C 语言 -25 / 2 = -12（向 0 截断），而补码算术右移 -25 >> 1 = -13（向 -∞ 取整）！",
        },
        prompt: {
          question: `8 位补码数 x = ${x} 执行「补码算术${isRight ? "右" : "左"}移 ${k} 位」后，得到的 8 位补码真值是？`,
          ungraded: true,
          choices: [
            {
              id: "c-ok",
              label: `${twosArithVal}（${toBin(twosArithU8, 8)}B）`,
              isCorrect: true,
              feedback: `完全正确！${isRight ? `补码算术右移高位补符号位 ${sign}，等于 ⌊${x}/${factor}⌋ = ${twosArithVal}。` : `低位补 0 截断至 8 位得 ${toBin(twosArithU8, 8)}B，真值 ${twosArithVal}。`}`,
            },
            {
              id: "c-bad",
              label: `${safeWrong}`,
              isCorrect: false,
              feedback: `再核对一下填补位与符号位变化：补码算术右移高位补 ${sign}（向 -∞ 取整），左移低位补 0 哦！`,
            },
          ],
        },
        sceneState: {
          headline: `步骤 3 · 算术移位与 C 乘除语义偏差审计`,
          formula: isRight
            ? `floor(${x}/${factor}) = ${twosArithVal}  vs  trunc(${x}/${factor}) = ${cTruncDiv}`
            : `理论 ${x}×${factor} = ${x * factor}  vs  8位补码 ${twosArithVal}`,
          flow: [
            { id: "sh-in", label: `输入 x = ${x}`, sub: toBin(u8, 8), tone: "normal" },
            { id: "sh-op", label: isRight ? `SAR ${k} (补${sign})` : `SAL ${k} (补0)`, sub: isRight ? "向 -∞ 取整" : `放大 ${factor} 倍`, tone: "accent" },
            { id: "sh-out", label: `输出 ${twosArithVal}`, sub: toBin(twosArithU8, 8), tone: leftOverflow || diffFromC ? "alert" : "ok" },
          ],
          metrics: [
            { k: "补码移位结果", v: String(twosArithVal) },
            { k: "C 运算结果", v: isRight ? String(cTruncDiv) : String(x * factor) },
            { k: "偏差/溢出状态", v: leftOverflow ? "左移溢出" : diffFromC ? "向-∞差1" : "完全一致" },
            { k: "偏置修正量(x<0)", v: isRight && sign ? `+${factor - 1} 后右移` : "无需修正" },
          ],
          invariant: `补码算术右移恒等式：SAR(x, k) === Math.floor(x / 2^k)`,
        },
      },
    ];
  },
});

const CO_LAB_06 = finalizeLab({
  id: "co-lab-06",
  title: "Booth 补码一位乘法器全周期迭代推演",
  subject: "CO",
  family: "bits-memory",
  difficulty: "乘法器核心 #6",
  examLinkLabel: "408 高频 · Booth 编码 (Q0,Q-1) 决策表 / 双符号位部分积 / 算术右移",
  knowledgeId: "co.data.booth_mul",
  prerequisites: ["补码加减法", "算术右移"],
  learningGoal:
    "调节两个 4 位带符号补码乘数，逐拍观察 Booth 乘法器如何根据 (Q0, Q-1) 决定 +0 / +[X]补 / +[-X]补 并通过算术右移拼出 8 位精确补码乘积。",
  zeroIntro: {
    terms: ["辅助位 Q-1（初值 0）", "双符号位部分积 A", "Booth 规则：01加X、10减X、00/11加0"],
    prereq: "会算 5 位补码加法与算术右移即可完全看懂。",
    whyUse: "Booth 算法让符号位直接参与运算，一套硬件通吃正正、正负、负负相乘，是 408 运算器大题常客！",
  },
  summaryKid:
    "乘数末尾和跟班小尾巴 Q-1 凑成一对暗号：看到 01 就加上 X，看到 10 就减去 X，看到 00 或 11 就偷懒加 0，然后全员右移一格！",
  summaryFormal:
    "采用 5 位双符号位累加器 A 与 4 位乘数寄存器 Q+Q-1，执行 4 轮 Booth 补码一位乘迭代，直接产出 8 位带符号补码积 A[3:0]Q[3:0]。",
  controls: [
    { id: "x", label: "被乘数 X (-7..+7)", kind: "range", min: -7, max: 7, step: 1, defaultValue: -5 },
    { id: "y", label: "乘数 Y (-7..+7)", kind: "range", min: -7, max: 7, step: 1, defaultValue: 6 },
  ],
  buildSteps(inputs): LessonStep[] {
    const x = Number(inputs.x ?? -5);
    const y = Number(inputs.y ?? 6);
    const xDual = toBin(x, 5);
    const negXDual = toBin(-x, 5);

    interface BoothTrace {
      cycle: number;
      pair: string;
      action: string;
      aBeforeShift: number;
      aAfter: number;
      qAfter: number;
      qm1After: number;
    }

    let A = 0;
    let Q = y & 0x0f;
    let qm1 = 0;
    const traces: BoothTrace[] = [];

    for (let c = 1; c <= 4; c++) {
      const q0 = Q & 1;
      const pair = `${q0}${qm1}`;
      let action = "+0";
      if (pair === "01") {
        A = A + x;
        action = "+[X]补";
      } else if (pair === "10") {
        A = A - x;
        action = "+[-X]补";
      }
      const aBeforeShift = A;
      const nextQm1 = Q & 1;
      const nextQ = ((A & 1) << 3) | (Q >>> 1);
      const nextA = A >> 1;
      A = nextA;
      Q = nextQ;
      qm1 = nextQm1;
      traces.push({
        cycle: c,
        pair,
        action,
        aBeforeShift,
        aAfter: A,
        qAfter: Q,
        qm1After: qm1,
      });
    }

    const prod8U = ((A & 0x0f) << 4) | (Q & 0x0f);
    const prod8S = prod8U >= 128 ? prod8U - 256 : prod8U;
    const prodHex = toHex(prod8U, 2);

    const t2 = traces[1];
    const allActions = ["+0", "+[X]补", "+[-X]补"];
    const wrongAction = allActions.find((act) => act !== t2.action) ?? "+0";

    return [
      {
        id: "co06-s0",
        index: 0,
        operatorCall: `booth.init(X=${x}, Y=${y})`,
        focusLabel: `双符号位预备 [X]补=${xDual}、[-X]补=${negXDual}，累加器 A=00000，Q=${toBin(y, 4)}，Q-1=0`,
        focusIds: ["booth-init"],
        kidAction: `开赛前先把两位选手写好：被乘数 [X]补 = ${xDual}，它的反面 [-X]补 = ${negXDual}；乘数 Y = ${toBin(y, 4)} 后面粘一个初始为 0 的小尾巴 Q-1！`,
        kidWhy: `为什么要给部分积 A 配“双符号位”（5 位）？因为中间加减时数值可能暂时冲破 4 位，双符号位能防止中间过程假溢出！`,
        formalAction: `4 位带符号乘数 X=${x}、Y=${y}：5 位双符号位 [X]补=${xDual}B、[-X]补=${negXDual}B；初始 A=00000B，Q=${toBin(y, 4)}B，附加位 Q-1=0。`,
        formalWhy: `Booth 恒等式 Y = Σ(y_{i-1} - y_i)·2^i 将乘数相邻位差值映射为 {-1, 0, +1}，使符号位无需单独处理。`,
        analogyBoundary: null,
        sceneState: {
          headline: `步骤 1 · Booth 乘法器寄存器初始化（${x} × ${y}）`,
          formula: `[X]补=${xDual}B  |  [-X]补=${negXDual}B  |  初态 A=00000  Q=${toBin(y, 4)}  Q-1=0`,
          cells: [
            { label: "双符号 [X]补", value: xDual, sub: `真值 ${x}`, tone: "active" },
            { label: "双符号 [-X]补", value: negXDual, sub: `真值 ${-x}`, tone: "accent" },
            { label: "部分积 A (5b)", value: "00000", sub: "初值 0", tone: "normal" },
            { label: "乘数 Q (4b)", value: toBin(y, 4), sub: `真值 ${y}`, tone: "ok" },
            { label: "辅助位 Q-1", value: "0", sub: "初值必为 0", tone: "muted" },
          ],
          metrics: [
            { k: "目标乘积", v: `${x} × ${y} = ${x * y}` },
            { k: "迭代轮数", v: "4 轮 (4位整数)" },
            { k: "决策 01 / 10", v: "+[X]补 / +[-X]补" },
            { k: "决策 00 / 11", v: "+0 (直接右移)" },
          ],
          invariant: `Booth 初态恒满足 A=0, Q=[Y]补, Q-1=0`,
        },
      },
      {
        id: "co06-s1",
        index: 1,
        operatorCall: `booth.step12(t1="${traces[0].pair}:${traces[0].action}", t2="${t2.pair}:${t2.action}")`,
        focusLabel: `第 1 轮 (${traces[0].pair}→${traces[0].action}) 与第 2 轮 (${t2.pair}→${t2.action}) 算术右移推进`,
        focusIds: ["booth-s12"],
        kidAction: `第 1 轮看暗号 (${traces[0].pair}) 执行 ${traces[0].action} 再整体右移；第 2 轮看暗号 (${t2.pair}) 执行 ${t2.action} 再整体右移！`,
        kidWhy: `每次算术右移都会把 A 的最低位移进 Q 的空出的最高位，同时 Q 的最低位顺滑滚进 Q-1 当下一拍的暗号！`,
        formalAction: `第 1 轮：(Q0,Q-1)=${traces[0].pair} → ${traces[0].action}，右移后 A=${toBin(traces[0].aAfter, 5)}、Q=${toBin(traces[0].qAfter, 4)}、Q-1=${traces[0].qm1After}；第 2 轮：(${t2.pair}) → ${t2.action}，右移后 A=${toBin(t2.aAfter, 5)}、Q=${toBin(t2.qAfter, 4)}、Q-1=${t2.qm1After}。`,
        formalWhy: `每轮移位都是带符号算术右移（A 高位复制自身符号位），确保负部分积除以 2 后符号保持正确。`,
        analogyBoundary: null,
        prompt: {
          question: `在计算 ${x} × ${y} 的第 2 轮迭代中，检测到 (Q0, Q-1) = (${t2.pair})，硬件对部分积 A 执行的操作是？`,
          ungraded: true,
          choices: [
            {
              id: "c-ok",
              label: `${t2.action}，随后算术右移 1 位`,
              isCorrect: true,
              feedback: `准确！规则是 01→+[X]补、10→+[-X]补、00/11→+0，本轮 (${t2.pair}) 对应 ${t2.action}！`,
            },
            {
              id: "c-bad",
              label: `${wrongAction}，随后算术右移 1 位`,
              isCorrect: false,
              feedback: `对照 Booth 编码公式 (Q-1 - Q0)×X：01 得 +X，10 得 -X，00/11 得 0，再核对 (${t2.pair})！`,
            },
          ],
        },
        sceneState: {
          headline: `步骤 2 · 第 1~2 轮 Booth 判定与算术右移轨迹`,
          formula: `R1: (${traces[0].pair}) ${traces[0].action} → A=${toBin(traces[0].aAfter, 5)} Q=${toBin(traces[0].qAfter, 4)}  |  R2: (${t2.pair}) ${t2.action} → A=${toBin(t2.aAfter, 5)} Q=${toBin(t2.qAfter, 4)}`,
          cells: traces.slice(0, 2).flatMap((t) => [
            { label: `R${t.cycle} (Q0,Q-1)`, value: t.pair, sub: t.action, tone: t.action === "+0" ? "muted" : "accent" },
            { label: `R${t.cycle} 移位后 A:Q`, value: `${toBin(t.aAfter, 5)}:${toBin(t.qAfter, 4)}`, sub: `Q-1=${t.qm1After}`, tone: "active" },
          ]),
          metrics: [
            { k: "R1 加后 A", v: toBin(traces[0].aBeforeShift, 5) },
            { k: "R1 移位后 A", v: toBin(traces[0].aAfter, 5) },
            { k: "R2 加后 A", v: toBin(t2.aBeforeShift, 5) },
            { k: "R2 移位后 A", v: toBin(t2.aAfter, 5) },
          ],
          invariant: `每拍右移均保持双符号位算术右移 · 移出位依次落入 Q 与 Q-1`,
        },
      },
      {
        id: "co06-s2",
        index: 2,
        operatorCall: `booth.finish(A=${toBin(A, 5)}, Q=${toBin(Q, 4)}, prod=${prod8S})`,
        focusLabel: `第 3~4 轮收官！拼合 A[3:0]:Q = ${toBin(prod8U, 8)}B（${prodHex}），真值精确等于 ${prod8S}`,
        focusIds: ["booth-prod"],
        kidAction: `走完第 3 轮（${traces[2].pair}→${traces[2].action}）和第 4 轮（${traces[3].pair}→${traces[3].action}），乘数原位全被挤光，A 和 Q 拼在一起正好就是 ${x} × ${y} = ${prod8S}！`,
        kidWhy: `正负号完全不用最后“手动再变号”，这就是补码一位乘法器称霸硬件界的原因！`,
        formalAction: `第 3 轮 (${traces[2].pair})→${traces[2].action}，第 4 轮 (${traces[3].pair})→${traces[3].action}；最终 8 位补码乘积 [A3..A0, Q3..Q0] = ${toBin(prod8U, 8)}B = ${prodHex}，十进制真值 = ${prod8S} == ${x}×${y}。`,
        formalWhy: `4 位定点整数 Booth 执行 4 次加法判定与 4 次算术右移即可得 8 位精确积；全程硬件延迟规律且易流水化。`,
        analogyBoundary: {
          whereItBreaks: "408 教材讲「定点小数」Booth 乘法时，最后一步（符号位校正）只加不移位！",
          examTruth: "牢记区别：n 位定点整数 Booth 为 n 次判定 + n 次右移；n 位数值位定点小数（含符号共 n+1 位）为 n+1 次判定 + n 次右移！",
        },
        sceneState: {
          headline: `步骤 3 · 第 3~4 轮完成与 8 位补码乘积核验`,
          formula: `[${x}×${y}]补 = ${toBin(prod8U, 8)}B = ${prodHex}  (十进制真值 ${prod8S})`,
          cells: traces.map((t) => ({
            label: `第 ${t.cycle} 轮 (${t.pair})`,
            value: t.action,
            sub: `A=${toBin(t.aAfter, 5)} Q=${toBin(t.qAfter, 4)}`,
            tone: t.cycle === 4 ? "ok" : t.action === "+0" ? "muted" : "active",
          })),
          metrics: [
            { k: "最终 A[4..0]", v: toBin(A, 5) },
            { k: "最终 Q[3..0]", v: toBin(Q, 4) },
            { k: "8位积(Hex)", v: prodHex },
            { k: "真值核验", v: `${prod8S} == ${x * y}` },
          ],
          invariant: `8 位补码积 ${toBin(prod8U, 8)}B 精确还原 ${x} × ${y} = ${prod8S}`,
        },
      },
    ];
  },
});

const CO_LAB_07 = finalizeLab({
  id: "co-lab-07",
  title: "原码恢复余数与加减交替（不恢复余数）除法",
  subject: "CO",
  family: "bits-memory",
  difficulty: "除法器核心 #7",
  examLinkLabel: "408 高频 · 左移减除数 / 恢复余数开销 vs 加减交替法 / 末步负余数修正",
  knowledgeId: "co.data.restoring_div",
  prerequisites: ["定点补码加减法", "二进制左移"],
  learningGoal:
    "调节被除数、除数与除法策略，逐轮观察恢复余数法与加减交替法的余数演变、上商逻辑、末步余数修正与 ALU 操作次数差异。",
  zeroIntro: {
    terms: ["恢复余数法（减负则加回）", "加减交替法（2R+Y 合并两步）", "末步负余数修正"],
    prereq: "会竖式整数除法即可理解二进制逐位试商。",
    whyUse: "为什么不恢复余数法比恢复法更快？最后一步余数为负要不要加回除数？408 简答题与选择题年年挖坑！",
  },
  summaryKid:
    "恢复法每次减过头成负数就立刻加回去重来；加减交替法更聪明：减过头先别加，下一轮左移后直接“加上除数”，一次搞定两步活！",
  summaryFormal:
    "对 4 位无符号定点除法并行执行恢复余数法与加减交替法，推导 2(R+Y)-Y = 2R+Y 的代数等价性并校验商、余数与 ALU 次数。",
  controls: [
    { id: "dividend", label: "4 位被除数 X (5..15)", kind: "range", min: 5, max: 15, step: 1, defaultValue: 13 },
    { id: "divisor", label: "除数 Y (2..7)", kind: "range", min: 2, max: 7, step: 1, defaultValue: 3 },
    {
      id: "algo",
      label: "演示除法算法",
      kind: "select",
      options: [
        { value: "non-restoring", label: "加减交替法（不恢复余数）" },
        { value: "restoring", label: "恢复余数法" },
      ],
      defaultValue: "non-restoring",
    },
  ],
  buildSteps(inputs): LessonStep[] {
    const X = Number(inputs.dividend ?? 13);
    const Y = Number(inputs.divisor ?? 3);
    const algo = String(inputs.algo ?? "non-restoring");
    const isNonRest = algo === "non-restoring";

    // Restoring simulation
    let rRest = 0;
    let qRest = X;
    let restOps = 0;
    const restTrace: Array<{ step: number; op: string; rem: number; qBit: number }> = [];
    for (let i = 1; i <= 4; i++) {
      const topBit = (qRest >>> 3) & 1;
      rRest = (rRest << 1) | topBit;
      qRest = (qRest << 1) & 0xf;
      rRest -= Y;
      restOps++;
      if (rRest < 0) {
        rRest += Y;
        restOps++;
        restTrace.push({ step: i, op: "-Y 后 +Y 恢复", rem: rRest, qBit: 0 });
      } else {
        qRest |= 1;
        restTrace.push({ step: i, op: "-Y 成功", rem: rRest, qBit: 1 });
      }
    }

    // Non-restoring simulation
    let rNon = 0;
    let qNon = X;
    let nonOps = 0;
    const nonTrace: Array<{ step: number; op: string; rem: number; qBit: number }> = [];
    for (let i = 1; i <= 4; i++) {
      const prevNeg = rNon < 0;
      const topBit = (qNon >>> 3) & 1;
      rNon = (rNon << 1) | topBit;
      qNon = (qNon << 1) & 0xf;
      if (prevNeg) {
        rNon += Y;
        nonOps++;
      } else {
        rNon -= Y;
        nonOps++;
      }
      const qBit = rNon >= 0 ? 1 : 0;
      qNon |= qBit;
      nonTrace.push({
        step: i,
        op: prevNeg ? "左移后 +Y" : "左移后 -Y",
        rem: rNon,
        qBit,
      });
    }
    const needFinalRestore = rNon < 0;
    if (needFinalRestore) {
      rNon += Y;
      nonOps++;
    }

    const activeTrace = isNonRest ? nonTrace : restTrace;
    const exactQ = Math.floor(X / Y);
    const exactR = X % Y;
    const wrongQ = exactQ === 0 ? 1 : exactQ - 1;

    return [
      {
        id: "co07-s0",
        index: 0,
        operatorCall: `div.init(X=${X}, Y=${Y}, algo="${algo}")`,
        focusLabel: `被除数 ${toBin(X, 4)}B (${X}) ÷ 除数 ${toBin(Y, 4)}B (${Y})，余数寄存器 R=00000`,
        focusIds: ["div-init"],
        kidAction: `准备一个空的余数碗 R=0，把被除数 ${X}（${toBin(X, 4)}）排在右边，每轮把最高位倒进余数碗再跟除数 ${Y} 比大小！`,
        kidWhy: `二进制除法每步只能商 1 或 0：够减就商 1，不够减就商 0！`,
        formalAction: `4 位定点除法 X=${X}(${toBin(X, 4)}B)、Y=${Y}(${toBin(Y, 4)}B)。当前模式：${isNonRest ? "加减交替法（利用 2(R+Y)-Y = 2R+Y 省去恢复步）" : "恢复余数法（试减为负立即 +Y 恢复）"}。`,
        formalWhy: `若某轮试减后余数 R_i < 0，传统做法需先 +Y 恢复、再左移乘 2、再减 Y；而代数上 2(R_i+Y)-Y = 2R_i+Y，直接合并为下轮「左移后 +Y」！`,
        analogyBoundary: null,
        sceneState: {
          headline: `步骤 1 · 除法寄存器初始化（${X} ÷ ${Y} · ${isNonRest ? "加减交替法" : "恢复余数法"}）`,
          formula: `R = 00000  |  Q = ${toBin(X, 4)} (${X})  |  Y = ${toBin(Y, 4)} (${Y})`,
          flow: [
            { id: "d-r", label: "余数寄存器 R", sub: "初值 0 (含符号位)", tone: "active" },
            { id: "d-q", label: `被除数/商 Q`, sub: `${toBin(X, 4)}B (${X})`, tone: "accent" },
            { id: "d-y", label: `除数 Y`, sub: `${toBin(Y, 4)}B (${Y})`, tone: "normal" },
            { id: "d-alu", label: "试商规则", sub: "R≥0 商1 / R<0 商0", tone: "ok" },
          ],
          metrics: [
            { k: "理论商 Q", v: `${exactQ} (${toBin(exactQ, 4)}B)` },
            { k: "理论余数 R", v: `${exactR} (${toBin(exactR, 4)}B)` },
            { k: "当前算法", v: isNonRest ? "加减交替" : "恢复余数" },
            { k: "迭代轮数", v: "4 轮" },
          ],
          invariant: `除数 Y=${Y} > 0 · 商与余数均严格满足 X = Q·Y + R (0 ≤ R < Y)`,
        },
      },
      {
        id: "co07-s1",
        index: 1,
        operatorCall: `div.run4Cycles(algo="${algo}")`,
        focusLabel: `四轮迭代逐拍上商 ${toBin(exactQ, 4)}B，余数演变：${activeTrace.map((t) => t.rem).join(" → ")}`,
        focusIds: ["div-steps"],
        kidAction: `四轮依次上商：${activeTrace.map((t) => `第${t.step}轮 ${t.op}→余${t.rem}(商${t.qBit})`).join("；")}！`,
        kidWhy: isNonRest
          ? `看第 2~4 轮：凡是上一轮余数小于 0，本轮就不减除数而是“加除数”，每轮固定只做 1 次加减法！`
          : `看恢复法：一旦试减后余数为负，就必须多花 1 次加法把除数加回来，导致各轮耗时不统一！`,
        formalAction: `4 轮轨迹：${activeTrace.map((t) => `S${t.step}[${t.op}, R=${t.rem}, q=${t.qBit}]`).join(" → ")}。得到 4 位商 Q = ${toBin(exactQ, 4)}B (${exactQ})。`,
        formalWhy: `不恢复余数法每轮节拍固定（1 次左移 + 1 次加/减），控制逻辑比恢复余数法更规整且平均速度更快。`,
        analogyBoundary: {
          whereItBreaks: "加减交替法号称“不恢复余数”，但并不代表整个过程绝对不需要恢复！",
          examTruth: `第 4 轮结束后若余数 R < 0（本例 R_4=${nonTrace[3].rem}，${needFinalRestore ? "确实为负！" : "本例非负"}），必须额外执行一次 R = R + Y 才能得到正确的非负余数！`,
        },
        sceneState: {
          headline: `步骤 2 · 4 轮逐位试商与余数轨迹（${isNonRest ? "加减交替" : "恢复余数"}）`,
          formula: `商位流 = ${activeTrace.map((t) => t.qBit).join("")}B (${exactQ})  |  第4轮末 R = ${activeTrace[3].rem}`,
          cells: activeTrace.map((t) => ({
            label: `第 ${t.step} 轮 · 商 ${t.qBit}`,
            value: `R = ${t.rem}`,
            sub: t.op,
            tone: t.rem < 0 ? "alert" : t.qBit === 1 ? "ok" : "accent",
          })),
          metrics: [
            { k: "上商结果 Q", v: `${exactQ} (${toBin(exactQ, 4)}B)` },
            { k: "第 4 轮后 R", v: String(activeTrace[3].rem) },
            { k: "末步需 +Y 修正?", v: isNonRest ? (needFinalRestore ? "是 (+Y)" : "否") : "恢复法已恢复" },
            { k: "修正后余数", v: `${exactR}` },
          ],
          invariant: `无论恢复法还是加减交替法，4 轮上商位流完全一致 (${toBin(exactQ, 4)}B)`,
        },
      },
      {
        id: "co07-s2",
        index: 2,
        operatorCall: `div.compareOps(restoring=${restOps}, nonRestoring=${nonOps})`,
        focusLabel: `性能核算：恢复法用 ${restOps} 次加减，加减交替法用 ${nonOps} 次加减（含末步修正）`,
        focusIds: ["div-perf"],
        kidAction: `比比谁干活更省力：恢复余数法一共做了 ${restOps} 次加减法，加减交替法只做了 ${nonOps} 次就拿到一模一样的商 ${exactQ} 余 ${exactR}！`,
        kidWhy: `商 0 越多，恢复余数法浪费的“加回”步骤就越多；加减交替法最多只比 4 次多 1 次末步修正！`,
        formalAction: `结果校验：${exactQ} × ${Y} + ${exactR} = ${X}。ALU 运算次数：恢复余数法=${restOps} 次，加减交替法=${nonOps} 次（4 轮常规 + ${needFinalRestore ? "1 次末步 +Y 修正" : "0 次末步修正"}）。`,
        formalWhy: `408 必记：n 位除法中，加减交替法固定执行 n 次核心加减（外加至多 1 次末步余数恢复），而恢复余数法最坏需要 2n 次加减。`,
        analogyBoundary: null,
        prompt: {
          question: `对 ${X} ÷ ${Y} 执行 4 位加减交替除法后，最终商 Q、余数 R 以及第 4 轮结束后是否需要末步加回除数？`,
          ungraded: true,
          choices: [
            {
              id: "c-ok",
              label: `商 ${exactQ}、余 ${exactR}，末步${needFinalRestore ? "需要" : "不需要"} +Y 修正`,
              isCorrect: true,
              feedback: `完全正确！第 4 轮后中间余数为 ${nonTrace[3].rem}，${needFinalRestore ? "为负数，必须 +Y 得正确余数 " + exactR : "已非负，直接得余数 " + exactR}。`,
            },
            {
              id: "c-bad1",
              label: `商 ${exactQ}、余 ${exactR}，末步${needFinalRestore ? "不需要" : "需要"} +Y 修正`,
              isCorrect: false,
              feedback: `核对第 4 轮刚算完时的中间余数 R4 = ${nonTrace[3].rem}：只有 R4 < 0 时才需末步 +Y 修正！`,
            },
            {
              id: "c-bad2",
              label: `商 ${wrongQ}、余 ${exactR}，末步需要 +Y 修正`,
              isCorrect: false,
              feedback: `检查商值：${X} = ${exactQ} × ${Y} + ${exactR}，商应为 ${exactQ} 哦！`,
            },
          ],
        },
        sceneState: {
          headline: `步骤 3 · 恢复法 vs 加减交替法 ALU 运算开销对比`,
          formula: `${X} = ${exactQ} × ${Y} + ${exactR}  |  恢复法 ${restOps} 次 vs 加减交替 ${nonOps} 次`,
          bars: [
            { label: `恢复余数法 (${restOps}次加减)`, start: 0, end: restOps, lane: 0, tone: restOps > nonOps ? "alert" : "active" },
            { label: `加减交替法 (${nonOps}次加减)`, start: 0, end: nonOps, lane: 1, tone: "ok" },
          ],
          maxTime: Math.max(restOps, nonOps, 8),
          metrics: [
            { k: "精确商 / 余数", v: `Q=${exactQ}, R=${exactR}` },
            { k: "恢复法 ALU 次数", v: `${restOps} 次` },
            { k: "加减交替 ALU 次数", v: `${nonOps} 次` },
            { k: "节省加减次数", v: `${Math.max(0, restOps - nonOps)} 次` },
          ],
          invariant: `两种除法算法结果恒等：Q=${exactQ}, R=${exactR}, Q·Y+R=${X}`,
        },
      },
    ];
  },
});

const CO_LAB_08 = finalizeLab({
  id: "co-lab-08",
  title: "IEEE 754 单精度浮点数编码、解码与隐含前导 1",
  subject: "CO",
  family: "bits-memory",
  difficulty: "浮点数核心 #8",
  examLinkLabel: "408 必考 · 1+8+23 格式 / 偏置 127 / 隐含 1.M / 非规格化与 ±0 边界",
  knowledgeId: "co.data.ieee754_encode",
  prerequisites: ["二进制小数换算", "移码偏置 127"],
  learningGoal:
    "调节符号、整数部与 1/8 步进小数部，完整推演任意十进制数转 IEEE 754 单精度 32 位十六进制编码的全过程与特殊值边界。",
  zeroIntro: {
    terms: ["符号位 S (1位)", "阶码 E = e + 127 (8位)", "尾数 M (23位，隐含前导 1.)"],
    prereq: "知道 0.5=2^-1, 0.25=2^-2, 0.125=2^-3 就能徒手算 IEEE 754！",
    whyUse: "几乎每年 408 都会给一个十进制数（如 -13.625）求 32 位机器码，或给 0xC15A0000 反推真值！",
  },
  summaryKid:
    "浮点数就像科学计数法：先把数写成 1.xxxx × 2^e，偷偷藏起小数点前必为 1 的脑袋，把指数加 127 放中间，拼成 32 位魔法密码！",
  summaryFormal:
    "按 IEEE 754-2008 binary32 规范完成 (-1)^S × (1.M) × 2^(E-127) 的规格化编解码，并核验与底层 Float32 位模式逐比特一致。",
  controls: [
    {
      id: "sign",
      label: "符号 S",
      kind: "select",
      options: [
        { value: "+", label: "正数 (+，S=0)" },
        { value: "-", label: "负数 (-，S=1)" },
      ],
      defaultValue: "-",
    },
    { id: "intPart", label: "整数部分 (0..31)", kind: "range", min: 0, max: 31, step: 1, defaultValue: 13 },
    { id: "frac8", label: "小数部分 (k/8，步进 0.125)", kind: "range", min: 0, max: 7, step: 1, defaultValue: 5 },
  ],
  buildSteps(inputs): LessonStep[] {
    const signStr = String(inputs.sign ?? "-");
    const intPart = Number(inputs.intPart ?? 13);
    const frac8 = Number(inputs.frac8 ?? 5);
    const isNeg = signStr === "-";
    const mag = intPart + frac8 / 8;
    const val = isNeg ? -mag : mag;
    const valLabel = `${signStr}${mag}`;

    const buf = new ArrayBuffer(4);
    const dv = new DataView(buf);
    dv.setFloat32(0, val, false);
    const u32 = dv.getUint32(0, false);

    const S = (u32 >>> 31) & 1;
    const E = (u32 >>> 23) & 0xff;
    const M = u32 & 0x7fffff;
    const isZero = mag === 0;
    const unbiasedE = isZero ? 0 : E - 127;

    const hex32 = toHex(u32, 8);
    const eBin = toBin(E, 8);
    const mBin = toBin(M, 23);

    // Binary string representation of magnitude
    const intBin = intPart.toString(2);
    const fracBin = toBin(frac8, 3).replace(/0+$/, "") || "0";
    const rawBinStr = `${intBin}.${fracBin}`;
    const normMantStr = isZero ? "0.0" : `1.${mBin.replace(/0+$/, "") || "0"}`;

    // Distractor hex (e.g. off by 1 in bias: using 128 instead of 127)
    const wrongE = isZero ? 127 : (E + 1) & 0xff;
    const wrongU32 = ((S << 31) | (wrongE << 23) | M) >>> 0;
    const wrongHex = toHex(wrongU32, 8);

    return [
      {
        id: "co08-s0",
        index: 0,
        operatorCall: `ieee754.toBinary(val=${valLabel})`,
        focusLabel: `将绝对值 ${mag} 拆为二进制定点小数 ${rawBinStr}₂，符号位 S = ${S}`,
        focusIds: ["bin-split"],
        kidAction: `先把 ${mag} 拆成整数 ${intPart}（${intBin}₂）和小数 ${frac8}/8（0.${fracBin}₂），拼成二进制小数 ${rawBinStr}₂，再记下符号灯 S=${S}！`,
        kidWhy: `小数部分每次乘 2 取整：0.5 是小数点后第 1 位，0.25 是第 2 位，0.125 是第 3 位！`,
        formalAction: `十进制真值 ${valLabel}：符号位 S=${S}，整数部分 (${intPart})₁₀=(${intBin})₂，小数部分 (${frac8 / 8})₁₀=(0.${fracBin})₂，合并为 ${signStr}${rawBinStr}₂。`,
        formalWhy: `IEEE 754 采用基数 r=2，将整数与小数统一转化为二进制串是规格化移位的第一步。`,
        analogyBoundary: null,
        sceneState: {
          headline: `步骤 1 · 十进制转二进制小数（${valLabel}）`,
          formula: `${valLabel}  →  符号 S=${S}  |  二进制绝对值 = (${rawBinStr})₂`,
          flow: [
            { id: "f-sign", label: `符号位 S`, sub: `${S} (${isNeg ? "负" : "正"})`, tone: isNeg ? "alert" : "ok" },
            { id: "f-int", label: `整数 ${intPart}`, sub: `(${intBin})₂`, tone: "active" },
            { id: "f-frac", label: `小数 ${frac8}/8`, sub: `(0.${fracBin})₂`, tone: "accent" },
            { id: "f-join", label: `合并二进制`, sub: `${rawBinStr}₂`, tone: "ok" },
          ],
          metrics: [
            { k: "十进制真值", v: valLabel },
            { k: "符号位 S", v: String(S) },
            { k: "二进制绝对值", v: `${rawBinStr}₂` },
            { k: "能否精确表示", v: "是 (分母为 2^3)" },
          ],
          invariant: `凡分母为 2^k 的有理数在二进制有限位内均无截断误差`,
        },
      },
      {
        id: "co08-s1",
        index: 1,
        operatorCall: `ieee754.normalize(bin="${rawBinStr}")`,
        focusLabel: isZero
          ? `特殊值 ${valLabel}：阶码全 0、尾数全 0（无隐含 1）`
          : `规格化得 ${normMantStr}₂ × 2^(${unbiasedE})，藏起前导 1，阶码 E = ${unbiasedE} + 127 = ${E}`,
        focusIds: ["norm-box"],
        kidAction: isZero
          ? `0 找不到第一个 1，IEEE 754 专门规定阶码和尾数全填 0 来代表 ${valLabel}！`
          : `移动小数点，让它紧贴在最左边那个 1 的后面，变成 ${normMantStr}₂ × 2^${unbiasedE}！既然前面必定是 1，就把它藏起来白赚 1 位精度！`,
        kidWhy: isZero
          ? `正零和负零只差最高符号位 S，其余 31 位全为 0！`
          : `因为二进制里非零首位只能是 1，省下这 1 位，23 位尾数段实际拥有 24 位有效精度！`,
        formalAction: isZero
          ? `真值 ${valLabel} 属于 IEEE 754 全零特例：E = 00000000₂ (0)，M = 0，编码为 ${hex32}。`
          : `规格化科学计数：(-1)^${S} × ${normMantStr}₂ × 2^${unbiasedE}；移码阶码 E = e + 127 = ${unbiasedE} + 127 = ${E} (${eBin}₂)；尾数段 M 存小数点后 23 位。`,
        formalWhy: `IEEE 754 单精度偏置量为 2^(8-1) - 1 = 127（而非 128），以保留 E=0（±0/非规格化数）和 E=255（±∞/NaN）两种特殊状态。`,
        analogyBoundary: {
          whereItBreaks: "隐含前导 1 并非对所有 32 位浮点数都成立！",
          examTruth: "仅当 1 ≤ E ≤ 254（规格化数）时隐含 1.M；当 E = 0 且 M ≠ 0 时为非规格化数，前导位是 0.M 且指数固定为 -126（而非 -127）！",
        },
        sceneState: {
          headline: `步骤 2 · 规格化与 1+8+23 字段切分`,
          formula: isZero
            ? `特殊编码：S=${S} | E=00000000 (0) | M=全0`
            : `(-1)^${S} × ${normMantStr}₂ × 2^(${unbiasedE})  |  E = ${unbiasedE} + 127 = ${E}`,
          cells: [
            { label: "S (1位)", value: String(S), sub: isNeg ? "负号" : "正号", tone: isNeg ? "alert" : "ok" },
            { label: "阶码 E (8位)", value: eBin, sub: `十进制 ${E} (e=${unbiasedE})`, tone: "accent" },
            { label: "尾数高12位", value: mBin.slice(0, 12), sub: "隐含前导 1.", tone: "active" },
            { label: "尾数低11位", value: mBin.slice(12), sub: "低位补 0", tone: "muted" },
          ],
          metrics: [
            { k: "真实指数 e", v: isZero ? "特例(0)" : String(unbiasedE) },
            { k: "移码阶码 E", v: `${E} (${toHex(E, 2)})` },
            { k: "有效尾数精度", v: isZero ? "特例全 0" : "24 bit (1+23)" },
            { k: "相邻 ULP 间距", v: isZero ? "2^-149" : `2^(${unbiasedE - 23})` },
          ],
          invariant: `S(1) + E(8) + M(23) = 32 bit · 偏置常数恒为 127`,
        },
      },
      {
        id: "co08-s2",
        index: 2,
        operatorCall: `ieee754.packHex(u32=${hex32})`,
        focusLabel: `按 4 位一组转十六进制得 ${hex32}，反解码精确还原 ${valLabel}`,
        focusIds: ["hex-pack"],
        kidAction: `把 32 个 0/1 从左到右每 4 个切一刀，立刻得到 8 位十六进制密码 ${hex32}！考试看到十六进制也只要反着切回 1+8+23 就能解密！`,
        kidWhy: `把最高 4 位和次高 4 位拼在一起就能迅速心算阶码 E，这是 408 选择题 10 秒出答案的秘籍！`,
        formalAction: `32 位二进制拼接得 ${toBin(u32, 32).replace(/(.{4})/g, "$1 ").trim()} → 十六进制 ${hex32}。由 Float32 硬件视图反解码校验完全等于 ${valLabel}。`,
        formalWhy: `408 高频记忆点：最大规格化正数 (2 - 2^-23)×2^127；最小规格化正数 2^-126；最小正非规格化数 2^-149。`,
        analogyBoundary: null,
        prompt: {
          question: `十进制数 ${valLabel} 的 IEEE 754 单精度 32 位十六进制编码是？`,
          ungraded: true,
          choices: [
            {
              id: "c-ok",
              label: `${hex32}（阶码 E=${E}）`,
              isCorrect: true,
              feedback: `完全准确！S=${S}，E=${E}(${eBin}₂)，M 高位=${mBin.slice(0, 8)}…，拼接正好是 ${hex32}！`,
            },
            {
              id: "c-bad",
              label: `${wrongHex}（阶码 E=${wrongE}）`,
              isCorrect: false,
              feedback: `注意 IEEE 754 单精度阶码偏置是 +127（不是 +128），且 ±0 的阶码全为 0 哦！`,
            },
          ],
        },
        sceneState: {
          headline: `步骤 3 · 32 位十六进制打包与逆向解码核验`,
          formula: `IEEE 754 Binary32 = ${hex32}  ⇔  真值 ${valLabel}`,
          cells: hex32
            .slice(2)
            .split("")
            .map((ch, idx) => ({
              label: `Nibble ${7 - idx}`,
              value: ch,
              sub: toBin(parseInt(ch, 16), 4),
              tone: idx < 2 ? "accent" : idx === 2 ? "active" : "normal",
            })),
          metrics: [
            { k: "32位十六进制", v: hex32 },
            { k: "高字节 (S+E7..E1)", v: `0x${hex32.slice(2, 4)}` },
            { k: "次高字节 (E0+M高7)", v: `0x${hex32.slice(4, 6)}` },
            { k: "逆解码校验", v: `${valLabel} ✓` },
          ],
          invariant: `Binary32 位串 ${hex32} 与硬件 Float32 逐比特 100% 吻合`,
        },
      },
    ];
  },
});

const CO_LAB_09 = finalizeLab({
  id: "co-lab-09",
  title: "IEEE 754 浮点加减五步法：对阶、规格化与舍入",
  subject: "CO",
  family: "bits-memory",
  difficulty: "浮点运算核心 #9",
  examLinkLabel: "408 必考 · 小阶向大阶看齐 / 尾数加减 / 左规与右规 / 就近舍入到偶数",
  knowledgeId: "co.data.float_add",
  prerequisites: ["IEEE 754 单精度编码", "二进制移位"],
  learningGoal:
    "调节两个浮点数的阶码与加减运算符，完整走通「对阶 → 尾数加减 → 规格化（左规/右规）→ 舍入与溢出判定」五步流水。",
  zeroIntro: {
    terms: ["对阶（小阶向大阶看齐）", "右规（尾数 ≥ 2 右移、阶码+1）", "左规（尾数 < 1 左移、阶码-k）"],
    prereq: "会做科学计数法加法（如 1.5×10³ + 1.25×10¹）就能秒懂！",
    whyUse: "408 大题与选择题高频考：为何小阶向大阶对齐？右规最多几次？左规可能几次？大数吃小数是如何发生的？",
  },
  summaryKid:
    "两个科学计数法相加前必须先统一指数：让指数小的那位往右退步凑齐大指数，算完若超过 2 就右移 1 格，若小于 1 就左移拉回 1.xxx！",
  summaryFormal:
    "按 IEEE 754 浮点加减五阶段模型执行阶差计算、尾数右移对阶（含 G/R/S 保护位）、定点尾数加减、左/右规格化及就近舍入到偶数。",
  controls: [
    { id: "expA", label: "X = 1.5 × 2^eA 的阶 eA", kind: "range", min: 0, max: 5, step: 1, defaultValue: 3 },
    { id: "expB", label: "Y = 1.25 × 2^eB 的阶 eB", kind: "range", min: -2, max: 4, step: 1, defaultValue: 1 },
    {
      id: "op",
      label: "运算类型",
      kind: "select",
      options: [
        { value: "add", label: "浮点加法 X + Y" },
        { value: "sub", label: "浮点减法 X - Y" },
      ],
      defaultValue: "add",
    },
  ],
  buildSteps(inputs): LessonStep[] {
    const eA = Number(inputs.expA ?? 3);
    const eB = Number(inputs.expB ?? 1);
    const op = String(inputs.op ?? "add");
    const isAdd = op === "add";

    const valX = 1.5 * Math.pow(2, eA);
    const valY = 1.25 * Math.pow(2, eB);
    const exactRes = isAdd ? valX + valY : valX - valY;
    const f32Res = Math.fround(exactRes);

    const commonE = Math.max(eA, eB);
    const deltaE = Math.abs(eA - eB);
    const alignedTarget = eA >= eB ? "Y 向 X 对齐" : "X 向 Y 对齐";

    // Scaled significands relative to commonE
    const mXAligned = eA >= eB ? 1.5 : 1.5 / Math.pow(2, deltaE);
    const mYAligned = eB >= eA ? 1.25 : 1.25 / Math.pow(2, deltaE);
    const rawMant = isAdd ? mXAligned + mYAligned : mXAligned - mYAligned;
    const resSign = rawMant < 0 ? -1 : 1;
    let absMant = Math.abs(rawMant);
    let normShift = 0;
    let normKind = "无需规格化";
    let finalE = commonE;

    if (absMant >= 2.0) {
      absMant /= 2.0;
      finalE += 1;
      normShift = 1;
      normKind = "右规 1 位 (E+1)";
    } else if (absMant > 0 && absMant < 1.0) {
      while (absMant < 1.0) {
        absMant *= 2.0;
        finalE -= 1;
        normShift += 1;
      }
      normKind = `左规 ${normShift} 位 (E-${normShift})`;
    }

    const fmtBinFrac = (v: number): string => {
      const i = Math.floor(v);
      let f = v - i;
      let s = i.toString(2) + ".";
      for (let k = 0; k < 6; k++) {
        f *= 2;
        if (f >= 1) {
          s += "1";
          f -= 1;
        } else {
          s += "0";
        }
      }
      return s.replace(/0+$/, "0");
    };

    const opSym = isAdd ? "+" : "-";
    const wrongNorm =
      normKind.startsWith("右规")
        ? "左规 1 位 (E-1)"
        : normKind.startsWith("左规")
          ? "右规 1 位 (E+1)"
          : "右规 1 位 (E+1)";

    return [
      {
        id: "co09-s0",
        index: 0,
        operatorCall: `fpu.align(eA=${eA}, eB=${eB}, delta=${deltaE})`,
        focusLabel: `阶差 ΔE = ${deltaE}，执行「${alignedTarget}」，较小阶数的尾数右移 ${deltaE} 位`,
        focusIds: ["fpu-align"],
        kidAction: `X 的指数是 ${eA}，Y 的指数是 ${eB}，相差 ${deltaE} 级！必须让指数小的那一位尾数右移 ${deltaE} 位，把双方指数都对齐到 ${commonE}！`,
        kidWhy: `如果反过来让大指数左移，最高位直接被挤出小数点前面丢失，误差天翻地覆；小指数右移只丢最末尾的零头！`,
        formalAction: `对阶：ΔE = |${eA} - ${eB}| = ${deltaE}，公共阶码 E_c = max(${eA}, ${eB}) = ${commonE}。对齐后 M_X = ${mXAligned} (${fmtBinFrac(mXAligned)}₂)，M_Y = ${mYAligned} (${fmtBinFrac(mYAligned)}₂)。`,
        formalWhy: `IEEE 754 硬件在对阶右移时会在尾数右侧保留保护位(Guard)、舍入位(Round)与粘滞位(Sticky)，保证后续就近舍入精度。`,
        analogyBoundary: {
          whereItBreaks: "当两数阶差 ΔE ≥ 25（单精度）时，小数的全部有效位都会被右移出 24 位尾数之外，发生「大数吃小数」！",
          examTruth: "408 编程/概念题经典结论：浮点数加法不满足结合律 (a + b) + c ≠ a + (b + c)！",
        },
        sceneState: {
          headline: `步骤 1 · 对阶：小阶向大阶看齐（ΔE = ${deltaE}）`,
          formula: `X = 1.5×2^${eA} (${valX})  ${opSym}  Y = 1.25×2^${eB} (${valY})  →  对齐阶 ${commonE}`,
          flow: [
            { id: "fp-x", label: `X 对阶后`, sub: `${mXAligned} × 2^${commonE}`, tone: eA < eB ? "accent" : "active" },
            { id: "fp-y", label: `Y 对阶后`, sub: `${mYAligned} × 2^${commonE}`, tone: eB < eA ? "accent" : "active" },
            { id: "fp-d", label: `尾数右移`, sub: `${alignedTarget} ${deltaE}位`, tone: deltaE === 0 ? "ok" : "alert" },
          ],
          metrics: [
            { k: "阶差 ΔE", v: `${deltaE} 位` },
            { k: "公共阶码", v: `e = ${commonE} (E=${commonE + 127})` },
            { k: "对阶方向", v: deltaE === 0 ? "已同阶" : alignedTarget },
            { k: "对阶移位方向", v: "右移 (绝不左移)" },
          ],
          invariant: `对阶原则恒唯一：小阶向大阶看齐，尾数右移 ΔE 位`,
        },
      },
      {
        id: "co09-s1",
        index: 1,
        operatorCall: `fpu.mantOp(rawMant=${rawMant}, norm="${normKind}")`,
        focusLabel: `尾数${isAdd ? "相加" : "相减"}得 ${rawMant}（${fmtBinFrac(Math.abs(rawMant))}₂），触发「${normKind}」`,
        focusIds: ["fpu-norm"],
        kidAction: `对齐后直接把尾数${isAdd ? "相加" : "相减"}得到 ${rawMant} × 2^${commonE}！检查绝对值 ${Math.abs(rawMant)} 在不在 [1, 2) 里：${normKind}！`,
        kidWhy: `相加最多只可能进 1 位（介于 2 和 4 之间），所以「右规」最多右移 1 次；而相减若两个数很接近，「左规」可能连续左移很多位！`,
        formalAction: `尾数结果 M_raw = ${mXAligned} ${opSym} ${mYAligned} = ${rawMant}。经「${normKind}」处理后，规格化尾数 = ${resSign < 0 ? "-" : "+"}${absMant} (${fmtBinFrac(absMant)}₂)，最终指数 e = ${finalE}（移码 E = ${finalE + 127}）。`,
        formalWhy: `右规使阶码 +1，可能触发阶码上溢（E ≥ 255 → ±∞）；左规使阶码 -k，可能触发阶码下溢（转为非规格化数或下溢至 0）。`,
        analogyBoundary: null,
        prompt: {
          question: `对 X=1.5×2^${eA} 与 Y=1.25×2^${eB} 执行「${isAdd ? "加法 X+Y" : "减法 X-Y"}」，尾数运算后需要哪种规格化操作？`,
          ungraded: true,
          choices: [
            {
              id: "c-ok",
              label: `${normKind}（结果指数 e=${finalE}）`,
              isCorrect: true,
              feedback: `完全正确！对齐尾数运算得 |M|=${Math.abs(rawMant)}，通过「${normKind}」归入 [1, 2) 得 ${absMant}×2^${finalE}。`,
            },
            {
              id: "c-bad",
              label: `${wrongNorm}`,
              isCorrect: false,
              feedback: `核对对齐后尾数绝对值 |${mXAligned} ${opSym} ${mYAligned}| = ${Math.abs(rawMant)}：≥2 需右规，<1 需左规，在 [1,2) 内则无需规格化！`,
            },
          ],
        },
        sceneState: {
          headline: `步骤 2 · 尾数${isAdd ? "加" : "减"}法与左规/右规规格化`,
          formula: `未规：${rawMant}×2^${commonE}  →  ${normKind}  →  ${resSign < 0 ? "-" : ""}${absMant}×2^${finalE}`,
          cells: [
            { label: "M_X (对齐)", value: String(mXAligned), sub: fmtBinFrac(mXAligned), tone: "normal" },
            { label: "M_Y (对齐)", value: String(mYAligned), sub: fmtBinFrac(mYAligned), tone: "normal" },
            { label: "未规格化尾数", value: String(rawMant), sub: `阶 e=${commonE}`, tone: normShift > 0 ? "alert" : "ok" },
            { label: "规格化后", value: `${resSign < 0 ? "-" : ""}${absMant}`, sub: `阶 e=${finalE}`, tone: "ok" },
          ],
          metrics: [
            { k: "规格化类型", v: normKind },
            { k: "最终指数 e", v: `${finalE} (E=${finalE + 127})` },
            { k: "右规上限", v: "最多 1 位" },
            { k: "左规可能位数", v: "1 ~ 23 位" },
          ],
          invariant: `规格化后尾数绝对值严格满足 1.0 ≤ |M| < 2.0`,
        },
      },
      {
        id: "co09-s2",
        index: 2,
        operatorCall: `fpu.roundAndCheck(f32=${f32Res})`,
        focusLabel: `就近舍入到偶数与上/下溢核验：结果 ${f32Res}（阶码 E=${finalE + 127} ∈ [1, 254] 无溢出）`,
        focusIds: ["fpu-round"],
        kidAction: `最后看一眼尾巴超没超过 23 位（超出就按“四舍六入五凑偶”舍入），再确认指数没爆表，完美输出 ${f32Res}！`,
        kidWhy: `如果舍入进位把 1.111…1 顶成 2.0，还要顺手再做 1 次右规哦！`,
        formalAction: `按 IEEE 754 默认舍入模式（就近舍入到偶数 Round-to-Nearest-Even）修整尾数，检查移码 E=${finalE + 127} 位于 [1, 254]，无上溢/下溢，输出 ${f32Res}。`,
        formalWhy: `浮点运算是否溢出完全取决于最终**阶码**是否超出 [1, 254]；尾数溢出仅通过右规消化，本身不叫浮点溢出！`,
        analogyBoundary: null,
        sceneState: {
          headline: `步骤 3 · 舍入与阶码溢出核验（最终结果 ${f32Res}）`,
          formula: `结果 = ${f32Res}  |  E = ${finalE + 127} ∈ [1, 254]  |  误差 = ${Math.abs(f32Res - exactRes)}`,
          flow: [
            { id: "st1", label: "1. 对阶", sub: `ΔE=${deltaE}`, tone: "normal" },
            { id: "st2", label: "2. 尾数加减", sub: `M=${rawMant}`, tone: "active" },
            { id: "st3", label: "3. 规格化", sub: normKind, tone: "accent" },
            { id: "st4", label: "4. 舍入/判溢", sub: `E=${finalE + 127} 正常`, tone: "ok" },
          ],
          metrics: [
            { k: "单精度结果", v: String(f32Res) },
            { k: "精确真值", v: String(exactRes) },
            { k: "阶码上/下溢", v: "均无溢出" },
            { k: "舍入模式", v: "就近舍入到偶数" },
          ],
          invariant: `浮点溢出判定只看最终阶码 E，不看尾数进位`,
        },
      },
    ];
  },
});

const CO_LAB_10 = finalizeLab({
  id: "co-lab-10",
  title: "海明码 (Hamming Code) 校验位配置与单比特纠错",
  subject: "CO",
  family: "bits-memory",
  difficulty: "数据校验核心 #10",
  examLinkLabel: "408 高频 · 2^k ≥ n+k+1 / 2^i 位置放校验位 / 指错字 S3S2S1 定位纠错",
  knowledgeId: "co.data.hamming_ecc",
  prerequisites: ["异或 (XOR) 运算", "奇偶校验概念"],
  learningGoal:
    "调节 4 位有效数据、奇偶校验模式与信道翻转位号，实时观察 (7,4) 海明码编码生成、接收端指错字定位与单比特自动纠错。",
  zeroIntro: {
    terms: ["海明不等式 2^k ≥ n+k+1", "校验位 P1/P2/P4（置于 2^i 位）", "指错字/校正子 S3S2S1"],
    prereq: "只需知道 1 ⊕ 1 = 0、1 ⊕ 0 = 1（偶校验让每组 1 的个数为偶数）。",
    whyUse: "408 几乎隔年考海明码：给 n 位数据求最少校验位数 k，或给收到的一串海明码让你算出哪一位出错并纠错！",
  },
  summaryKid:
    "把 3 个保安（P1、P2、P4）分别派驻在 1、2、4 号位，每人管一组居民；哪位居民偷偷翻脸，管他的保安齐声报警，把保安编号一拼就是犯人门牌号！",
  summaryFormal:
    "构造标准 (7,4) 海明码（最小码距 d=3），按二进制位权分组计算校验位，并在注入任意单比特错误后由校正子 S3S2S1 精确还原原码。",
  controls: [
    { id: "dataVal", label: "4 位有效数据 D4D3D2D1 (0..15)", kind: "range", min: 0, max: 15, step: 1, defaultValue: 10 },
    {
      id: "parity",
      label: "校验极性",
      kind: "select",
      options: [
        { value: "even", label: "偶校验（每组 1 的个数为偶）" },
        { value: "odd", label: "奇校验（每组 1 的个数为奇）" },
      ],
      defaultValue: "even",
    },
    { id: "flipPos", label: "信道翻转位号 (0=无错, 1..7)", kind: "range", min: 0, max: 7, step: 1, defaultValue: 6 },
  ],
  buildSteps(inputs): LessonStep[] {
    const dataVal = Number(inputs.dataVal ?? 10);
    const parity = String(inputs.parity ?? "even");
    const flipPos = Number(inputs.flipPos ?? 6);
    const target = parity === "even" ? 0 : 1;

    // D1=b0, D2=b1, D3=b2, D4=b3
    const d1 = dataVal & 1;
    const d2 = (dataVal >>> 1) & 1;
    const d3 = (dataVal >>> 2) & 1;
    const d4 = (dataVal >>> 3) & 1;

    // Positions 1..7: H1=P1, H2=P2, H3=D1, H4=P4, H5=D2, H6=D3, H7=D4
    const p1 = d1 ^ d2 ^ d4 ^ target; // covers 1,3,5,7
    const p2 = d1 ^ d3 ^ d4 ^ target; // covers 2,3,6,7
    const p4 = d2 ^ d3 ^ d4 ^ target; // covers 4,5,6,7

    const sent = [p1, p2, d1, p4, d2, d3, d4];
    const recv = [...sent];
    if (flipPos >= 1 && flipPos <= 7) {
      recv[flipPos - 1] ^= 1;
    }

    const s1 = recv[0] ^ recv[2] ^ recv[4] ^ recv[6] ^ target;
    const s2 = recv[1] ^ recv[2] ^ recv[5] ^ recv[6] ^ target;
    const s3 = recv[3] ^ recv[4] ^ recv[5] ^ recv[6] ^ target;
    const syndrome = (s3 << 2) | (s2 << 1) | s1;
    const syndBin = `${s3}${s2}${s1}`;

    const posNames = ["P1", "P2", "D1", "P4", "D2", "D3", "D4"];
    const wrongSynd = (syndrome + 3) % 8;
    const wrongSyndBin = toBin(wrongSynd, 3);

    return [
      {
        id: "co10-s0",
        index: 0,
        operatorCall: `hamming.encode(D=${toBin(dataVal, 4)}, parity="${parity}")`,
        focusLabel: `校验位放在 2^0(1), 2^1(2), 2^2(4) 位，算得 P1=${p1}, P2=${p2}, P4=${p4}`,
        focusIds: ["ham-encode"],
        kidAction: `4 位数据至少要配 3 位校验位（2³=8 ≥ 4+3+1）。把校验位 P1、P2、P4 放进 1、2、4 号位，按${parity === "even" ? "偶校验" : "奇校验"}算出 P1=${p1}、P2=${p2}、P4=${p4}！`,
        kidWhy: `每个位置的二进制编号决定了它归哪几个保安管：比如 6 号位 = 110₂ = 4 + 2，所以它同时受 P4 和 P2 监管！`,
        formalAction: `数据位 D4D3D2D1=${toBin(dataVal, 4)}B 填入 H7,H6,H5,H3。${parity === "even" ? "偶" : "奇"}校验生成：P1=H3⊕H5⊕H7${target ? "⊕1" : ""}=${p1}，P2=H3⊕H6⊕H7${target ? "⊕1" : ""}=${p2}，P4=H5⊕H6⊕H7${target ? "⊕1" : ""}=${p4}，发送海明码 H1..H7 = ${sent.join("")}。`,
        formalWhy: `不等式 2^k ≥ n + k + 1 中的 "+1" 用于编码「全正确(000)」状态，其余 2^k - 1 种非零校正子分别一一对应 n+k 个位号。`,
        analogyBoundary: null,
        sceneState: {
          headline: `步骤 1 · (7,4) 海明码位序排布与发送端编码`,
          formula: `2^3=8 ≥ 4+3+1  |  发送码 H1..H7 = ${sent.join("")} (${parity === "even" ? "偶校验" : "奇校验"})`,
          cells: sent.map((b, i) => ({
            label: `H${i + 1}(${posNames[i]})`,
            value: String(b),
            sub: toBin(i + 1, 3),
            tone: i === 0 || i === 1 || i === 3 ? "accent" : "active",
          })),
          metrics: [
            { k: "数据位 D4..D1", v: `${toBin(dataVal, 4)}B` },
            { k: "校验位 P4P2P1", v: `${p4}${p2}${p1}` },
            { k: "最小海明码距", v: "d = 3" },
            { k: "发送 7 位码", v: sent.join("") },
          ],
          invariant: `每个校验组内所有位异或结果恒等于 ${target}（${parity === "even" ? "偶校验" : "奇校验"}）`,
        },
      },
      {
        id: "co10-s1",
        index: 1,
        operatorCall: `hamming.channelFlip(flipPos=${flipPos})`,
        focusLabel: flipPos
          ? `信道注入单比特错：H${flipPos}(${posNames[flipPos - 1]}) 翻转，接收端算出指错字 S3S2S1 = ${syndBin}₂ = ${syndrome}！`
          : `信道零误码传输：接收端算出指错字 S3S2S1 = 000₂ = 0（校验全部通过）`,
        focusIds: ["ham-syndrome"],
        kidAction: flipPos
          ? `糟了！传输中第 ${flipPos} 号位（${posNames[flipPos - 1]}）被干扰翻转了！三位保安一核对，报出暗号 S3S2S1 = ${syndBin}₂，翻译成十进制正好是 ${syndrome}！`
          : `传输一路顺风！三位保安核对后全部亮绿灯：S3S2S1 = 000₂，没有任何一位出错！`,
        kidWhy: `只有管辖第 ${flipPos || "某"} 位的保安才会报警为 1，而这些保安的权值（4、2、1）加起来刚好等于它的位号！`,
        formalAction: `接收码 H'1..H'7 = ${recv.join("")}。重算校验组得 S1=${s1}（组1,3,5,7）、S2=${s2}（组2,3,6,7）、S3=${s3}（组4,5,6,7），校正子 S3S2S1 = ${syndBin}₂ = ${syndrome}。`,
        formalWhy: `无论出错的是数据位还是校验位自身（如 H1/H2/H4），校正子 S3S2S1 都能无差别精确定位！`,
        analogyBoundary: null,
        prompt: {
          question: `当前接收码为 ${recv.join("")}（${parity === "even" ? "偶" : "奇"}校验），算出的校正子 S3S2S1 与定位出错位分别是？`,
          ungraded: true,
          choices: [
            {
              id: "c-ok",
              label: `S3S2S1 = ${syndBin}₂（${syndrome === 0 ? "无错误" : `第 ${syndrome} 位 ${posNames[syndrome - 1]} 出错`}）`,
              isCorrect: true,
              feedback: `非常精准！校正子 ${syndBin}₂ 对应十进制 ${syndrome}，${syndrome === 0 ? "说明传输无误" : `直接将 H${syndrome} 取反即完成纠错`}！`,
            },
            {
              id: "c-bad",
              label: `S3S2S1 = ${wrongSyndBin}₂（${wrongSynd === 0 ? "无错误" : `第 ${wrongSynd} 位出错`}）`,
              isCorrect: false,
              feedback: `逐组重新异或校验：S1 查 {1,3,5,7}，S2 查 {2,3,6,7}，S3 查 {4,5,6,7}！`,
            },
          ],
        },
        sceneState: {
          headline: `步骤 2 · 信道误码注入与校正子 S3S2S1 定位`,
          formula: `接收码 ${recv.join("")}  →  S3=${s3}, S2=${s2}, S1=${s1}  →  定位位号 = (${syndBin})₂ = ${syndrome}`,
          cells: sent.map((b, i) => ({
            label: `发 H${i + 1}`,
            value: String(b),
            tone: "muted",
          })),
          row2: recv.map((b, i) => ({
            label: `收 H'${i + 1}`,
            value: String(b),
            sub: i + 1 === flipPos ? "翻转!" : posNames[i],
            tone: i + 1 === flipPos ? "alert" : "ok",
          })),
          metrics: [
            { k: "S1 (1,3,5,7)", v: String(s1) },
            { k: "S2 (2,3,6,7)", v: String(s2) },
            { k: "S3 (4,5,6,7)", v: String(s3) },
            { k: "定位位号", v: syndrome === 0 ? "0 (无错)" : `H${syndrome} (${posNames[syndrome - 1]})` },
          ],
          invariant: `单比特错误下校正子数值恒等于出错位号 (${syndrome} === ${flipPos})`,
        },
      },
      {
        id: "co10-s2",
        index: 2,
        operatorCall: `hamming.correct(errPos=${syndrome})`,
        focusLabel: syndrome ? `对 H'${syndrome} 取反纠错，成功还原原始 4 位数据 ${toBin(dataVal, 4)}B` : `无需翻转，直接提取 4 位数据 ${toBin(dataVal, 4)}B`,
        focusIds: ["ham-fix"],
        kidAction: syndrome
          ? `把犯人 H'${syndrome} 的 0 和 1 翻回原样，数据瞬间恢复成完好无损的 ${toBin(dataVal, 4)}！`
          : `零错误，直接撕掉 1、2、4 号保安位，取出原汁原味的数据 ${toBin(dataVal, 4)}！`,
        kidWhy: `因为二进制只有 0 和 1 两种状态，只要找到哪一位错了，把它取反就 100% 纠回正确值！`,
        formalAction: `${syndrome ? `翻转 H'${syndrome} 后还原发送码 ${sent.join("")}` : `校验通过，保持 ${sent.join("")}`}，提取 H7H6H5H3 = ${toBin(dataVal, 4)}B。若需同时检出 2 位错（SEC-DED），需增设 1 位全局总校验位使最小码距提升至 d=4。`,
        formalWhy: `纠错能力公式：最小码距 d ≥ 2t + 1 可纠 t 位错，d ≥ e + 1 可检 e 位错；故 d=3 只能「纠 1 位」或「检 2 位」，不可同时兼得！`,
        analogyBoundary: {
          whereItBreaks: "标准 (7,4) 海明码若在信道同时翻转 2 位，校正子依然非零，会错误地把第 3 个无辜位翻坏！",
          examTruth: "408 必考扩展海明码 (SEC-DED)：再加 1 位全码总校验位 P0，若 S≠0 且总校验正常，立刻识破 2 位错并拒绝误纠！",
        },
        sceneState: {
          headline: `步骤 3 · 单比特自动纠错与 SEC-DED 双错边界`,
          formula: `纠错后码字 = ${sent.join("")}  →  还原数据 D4..D1 = ${toBin(dataVal, 4)}B (${dataVal})`,
          flow: [
            { id: "hm-rx", label: `接收码字`, sub: recv.join(""), tone: syndrome ? "alert" : "ok" },
            { id: "hm-syn", label: `校正子 ${syndBin}₂`, sub: syndrome ? `定位 H${syndrome}` : "全 0 正常", tone: "accent" },
            { id: "hm-fix", label: syndrome ? `翻转 H${syndrome}` : "直通输出", sub: sent.join(""), tone: "ok" },
            { id: "hm-data", label: `还原有效数据`, sub: `${toBin(dataVal, 4)}B`, tone: "active" },
          ],
          metrics: [
            { k: "还原 4 位数据", v: `${toBin(dataVal, 4)}B (${dataVal})` },
            { k: "标准 (7,4) 能力", v: "纠 1 错 (d=3)" },
            { k: "扩展 (8,4) 能力", v: "纠1错+检2错(d=4)" },
            { k: "编码效率", v: "4/7 ≈ 57.1%" },
          ],
          invariant: `单错纠错后数据位 100% 恢复原值 ${toBin(dataVal, 4)}B`,
        },
      },
    ];
  },
});

/* ============================================================================
 * 模块二 · 存储系统（9 个实验：co-lab-11 ~ co-lab-19）
 * ========================================================================== */

const CO_LAB_11 = finalizeLab({
  id: "co-lab-11",
  title: "主存位扩展、字扩展与片选译码地址空间",
  subject: "CO",
  family: "bits-memory",
  difficulty: "主存设计核心 #11",
  examLinkLabel: "408 必考 · 芯片数量核算 / 高位地址片选译码 / 芯片地址区间计算",
  knowledgeId: "co.mem.chip_expansion",
  prerequisites: ["二进制地址线与容量换算", "译码器基本原理"],
  learningGoal:
    "选择单颗存储芯片规格、目标主存容量与探测地址，动态推导位扩展系数、字扩展组数、片选译码器线数及各组十六进制地址范围。",
  zeroIntro: {
    terms: ["位扩展（拼数据宽度）", "字扩展（拼地址深度）", "片选信号 CS（高位地址译码）"],
    prereq: "记得 1K = 2^10、2K = 2^11、4K = 2^12 即可直接推导。",
    whyUse: "408 主存连接图几乎必考：用 1K×4 拼 8K×8 要几片？哪几根地址线进片内，哪几根进 3-8 译码器做片选？",
  },
  summaryKid:
    "小芯片不够宽就并排拼宽（位扩展，共用门牌号和开关），不够长就排队接龙（字扩展，用高位地址译码器每次只点亮其中一排）！",
  summaryFormal:
    "结合位扩展系数 W = 目标位宽/芯片位宽 与字扩展组数 N = 目标字数/芯片字数，划分片内地址线与高位片选译码线并定位激活芯片组。",
  controls: [
    {
      id: "chipSpec",
      label: "单颗存储芯片规格",
      kind: "select",
      options: [
        { value: "1Kx4", label: "1K × 4 位 (10 根地址线)" },
        { value: "2Kx8", label: "2K × 8 位 (11 根地址线)" },
        { value: "4Kx4", label: "4K × 4 位 (12 根地址线)" },
      ],
      defaultValue: "1Kx4",
    },
    {
      id: "targetKB",
      label: "目标主存容量 (× 8位)",
      kind: "select",
      options: [
        { value: 4, label: "4K × 8 位 (4 KB)" },
        { value: 8, label: "8K × 8 位 (8 KB)" },
        { value: 16, label: "16K × 8 位 (16 KB)" },
      ],
      defaultValue: 8,
    },
    { id: "probeAddr", label: "CPU 探测地址 (十进制)", kind: "range", min: 0, max: 3840, step: 256, defaultValue: 1280 },
  ],
  buildSteps(inputs): LessonStep[] {
    const chipSpec = String(inputs.chipSpec ?? "1Kx4");
    const targetKB = Number(inputs.targetKB ?? 8);
    const probeAddr = Number(inputs.probeAddr ?? 1280);

    const chipWords = chipSpec === "1Kx4" ? 1024 : chipSpec === "2Kx8" ? 2048 : 4096;
    const chipBits = chipSpec === "2Kx8" ? 8 : 4;
    const targetWords = targetKB * 1024;

    const bitFactor = 8 / chipBits;
    const wordFactor = targetWords / chipWords;
    const totalChips = bitFactor * wordFactor;

    const totalAddrBits = Math.round(Math.log2(targetWords));
    const intraBits = Math.round(Math.log2(chipWords));
    const csBits = totalAddrBits - intraBits;
    const activeGroup = Math.floor(probeAddr / chipWords);
    const intraOffset = probeAddr % chipWords;

    const shownGroups = Math.min(wordFactor, 8);
    const wrongChips = totalChips * 2;
    const wrongGroup = wordFactor > 1 ? (activeGroup + 1) % wordFactor : 1;

    return [
      {
        id: "co11-s0",
        index: 0,
        operatorCall: `mem.sizeChips(chip="${chipSpec}", target="${targetKB}Kx8")`,
        focusLabel: `位扩展 ×${bitFactor}、字扩展 ×${wordFactor} → 共需 ${totalChips} 片芯片`,
        focusIds: ["chip-count"],
        kidAction: `每片只有 ${chipBits} 位宽，目标要 8 位宽，所以每排并排摆 ${bitFactor} 片（位扩展）；每排能装 ${chipWords / 1024}K 字，目标要 ${targetKB}K 字，所以一共排 ${wordFactor} 排（字扩展），总数 ${bitFactor} × ${wordFactor} = ${totalChips} 片！`,
        kidWhy: `把「拼宽度」和「拼行数」分开算，再用乘法一乘，绝不会漏芯片！`,
        formalAction: `单芯片 ${chipSpec}（${chipWords}×${chipBits}b）构建 ${targetKB}K×8b 主存：位扩展数 W = 8/${chipBits} = ${bitFactor}，字扩展组数 N = ${targetKB}K/${chipWords / 1024}K = ${wordFactor}，总芯片数 = ${totalChips} 片。`,
        formalWhy: `片内地址线数 = log₂(${chipWords}) = ${intraBits} 根（A${intraBits - 1}..A0）；系统总地址线 = log₂(${targetWords}) = ${totalAddrBits} 根；余下高位 ${csBits} 根送片选译码器。`,
        analogyBoundary: null,
        sceneState: {
          headline: `步骤 1 · 字位同时扩展与地址线切分（共 ${totalChips} 片）`,
          formula: `总芯片 = (8/${chipBits}) × (${targetKB}K/${chipWords / 1024}K) = ${bitFactor} × ${wordFactor} = ${totalChips} 片`,
          flow: [
            { id: "m-addr", label: `CPU 地址 (${totalAddrBits}根)`, sub: `A${totalAddrBits - 1}..A0`, tone: "normal" },
            { id: "m-cs", label: csBits > 0 ? `高位片选 (${csBits}根)` : "片选常有效", sub: csBits > 0 ? `${csBits}-${wordFactor} 译码器` : "仅 1 组", tone: "accent" },
            { id: "m-in", label: `片内地址 (${intraBits}根)`, sub: `A${intraBits - 1}..A0 并联`, tone: "active" },
            { id: "m-data", label: `数据线 (8根)`, sub: bitFactor === 2 ? "高4位 + 低4位拼8位" : "直连 8 位数据线", tone: "ok" },
          ],
          metrics: [
            { k: "位扩展系数 W", v: `${bitFactor} 片/组` },
            { k: "字扩展组数 N", v: `${wordFactor} 组` },
            { k: "总芯片数", v: `${totalChips} 片` },
            { k: "片内 / 片选地址线", v: `${intraBits} 根 / ${csBits} 根` },
          ],
          invariant: `片内地址线(${intraBits}) + 片选译码线(${csBits}) === 系统总地址线(${totalAddrBits})`,
        },
      },
      {
        id: "co11-s1",
        index: 1,
        operatorCall: `mem.decodeRange(groups=${wordFactor}, chipWords=${chipWords})`,
        focusLabel: `各芯片组地址空间严格不重叠，每组占 ${toHex(chipWords, 4)} 字节`,
        focusIds: ["range-map"],
        kidAction: `高位译码器把 ${targetKB}K 空间整整齐齐切成 ${wordFactor} 段，每段大小 ${chipWords / 1024}KB，CPU 发地址时只会点亮对应的那一排芯片！`,
        kidWhy: `如果两排芯片同时被点亮，它们会同时往 8 根数据线上抢着发信号，数据立刻撞成乱码！`,
        formalAction: `地址空间 0x0000..${toHex(targetWords - 1, 4)} 均分为 ${wordFactor} 个互不相交区间，第 g 组对应 [${toHex(0, 4)} + g×${toHex(chipWords, 4)}, (g+1)×${toHex(chipWords, 4)} - 1]。`,
        formalWhy: `全译码（使用全部剩余高位地址线）保证每个存储单元只有唯一物理地址；部分译码会产生地址重叠（镜像区）。`,
        analogyBoundary: {
          whereItBreaks: "位扩展的芯片和字扩展的芯片对片选线、数据线的连法截然相反！",
          examTruth: "位扩展：共用片选 CS、共用地址线、分接不同数据线（D7..D4 与 D3..D0）；字扩展：共用数据线、共用片内地址线、各组片选 CS 互斥独立！",
        },
        sceneState: {
          headline: `步骤 2 · 各芯片组地址区间映射（每组 ${bitFactor} 片并联）`,
          formula: `第 g 组范围 = [g×${toHex(chipWords, 4)}, (g+1)×${toHex(chipWords, 4)}-1] · 当前激活组 #${activeGroup}`,
          cells: Array.from({ length: shownGroups }, (_, g) => {
            const start = g * chipWords;
            const end = start + chipWords - 1;
            return {
              label: `组 #${g} (${bitFactor}片)`,
              value: `${toHex(start, 4)}`,
              sub: `~${toHex(end, 4)}`,
              tone: g === activeGroup ? "ok" : "muted",
            };
          }),
          metrics: [
            { k: "总地址范围", v: `0x0000~${toHex(targetWords - 1, 4)}` },
            { k: "单组容量", v: `${chipWords / 1024} KB` },
            { k: "译码方式", v: csBits > 0 ? `${csBits}-${wordFactor} 全译码` : "单组直连" },
            { k: "探测地址", v: `${toHex(probeAddr, 4)} (${probeAddr})` },
          ],
          invariant: `任意时刻仅至多 1 个字扩展芯片组的片选信号有效（互斥防总线争用）`,
        },
      },
      {
        id: "co11-s2",
        index: 2,
        operatorCall: `mem.probe(addr=${toHex(probeAddr, 4)}, group=${activeGroup}, offset=${toHex(intraOffset, 4)})`,
        focusLabel: `访问地址 ${toHex(probeAddr, 4)} → 激活第 #${activeGroup} 芯片组，片内偏移 ${toHex(intraOffset, 4)}`,
        focusIds: ["probe-hit"],
        kidAction: `CPU 喊出地址 ${toHex(probeAddr, 4)}（${probeAddr}）：高位译码器算出 ${probeAddr} ÷ ${chipWords} = ${activeGroup}，立刻点亮第 #${activeGroup} 排的 ${bitFactor} 片芯片，片内取出第 ${intraOffset} 格数据！`,
        kidWhy: `用「地址 ÷ 单组字数」就是组号，取余就是片内偏移，和切二进制高/低位一模一样！`,
        formalAction: `地址 ${toHex(probeAddr, 4)}（${toBin(probeAddr, totalAddrBits)}₂）：高 ${csBits} 位 = ${csBits > 0 ? toBin(activeGroup, csBits) : "无"} → 选中组 #${activeGroup}（CS${activeGroup}=0 有效），低 ${intraBits} 位 = ${toHex(intraOffset, 4)} 作为片内单元地址。`,
        formalWhy: `该组内 ${bitFactor} 片芯片同步输出完整 8 位字节到数据总线 D7..D0。`,
        analogyBoundary: null,
        prompt: {
          question: `用 ${chipSpec} 芯片构成 ${targetKB}K×8 主存，总芯片数及地址 ${toHex(probeAddr, 4)} (${probeAddr}) 激活的芯片组编号分别是？`,
          ungraded: true,
          choices: [
            {
              id: "c-ok",
              label: `共 ${totalChips} 片，激活组 #${activeGroup}`,
              isCorrect: true,
              feedback: `完全准确！位扩展 ×${bitFactor}、字扩展 ×${wordFactor} 共 ${totalChips} 片；⌊${probeAddr}/${chipWords}⌋ = ${activeGroup}。`,
            },
            {
              id: "c-bad1",
              label: `共 ${wrongChips} 片，激活组 #${activeGroup}`,
              isCorrect: false,
              feedback: `重新核对芯片数：总容量(${targetKB}K×8) ÷ 单片容量(${chipSpec}) = ${totalChips} 片！`,
            },
            {
              id: "c-bad2",
              label: `共 ${totalChips} 片，激活组 #${wrongGroup}`,
              isCorrect: false,
              feedback: `每组覆盖 ${chipWords} 字节，组号 = ⌊${probeAddr} / ${chipWords}⌋ = ${activeGroup}！`,
            },
          ],
        },
        sceneState: {
          headline: `步骤 3 · 地址 ${toHex(probeAddr, 4)} 实时片选译码结果`,
          formula: `${toHex(probeAddr, 4)} = 组号 #${activeGroup} × ${chipWords} + 片内偏移 ${toHex(intraOffset, 4)}`,
          cells: [
            { label: "CPU 地址(Hex)", value: toHex(probeAddr, 4), sub: `十进制 ${probeAddr}`, tone: "active" },
            { label: `片选高位(${csBits}b)`, value: csBits > 0 ? toBin(activeGroup, csBits) : "N/A", sub: `激活组 #${activeGroup}`, tone: "ok" },
            { label: `片内偏移(${intraBits}b)`, value: toHex(intraOffset, 4), sub: `偏移 +${intraOffset}`, tone: "accent" },
            { label: "本组激活芯片", value: `${bitFactor} 片同时工作`, sub: bitFactor === 2 ? "各供 4 位" : "单供 8 位", tone: "normal" },
          ],
          metrics: [
            { k: "激活芯片组", v: `组 #${activeGroup}` },
            { k: "片内偏移", v: `${toHex(intraOffset, 4)}` },
            { k: "总芯片数量", v: `${totalChips} 片` },
            { k: "同时有效芯片", v: `${bitFactor} 片` },
          ],
          invariant: `地址译码唯一确定激活组 #${activeGroup} 与片内单元 ${toHex(intraOffset, 4)}`,
        },
      },
    ];
  },
});

const CO_LAB_12 = finalizeLab({
  id: "co-lab-12",
  title: "低位多体交叉存储器与流水线带宽计算",
  subject: "CO",
  family: "bits-memory",
  difficulty: "并行主存核心 #12",
  examLinkLabel: "408 必考 · 体号 = Addr mod m / 满载条件 m ≥ T/τ / 连续读耗时 T+(m-1)τ",
  knowledgeId: "co.mem.interleaved",
  prerequisites: ["主存存取周期 T 与总线周期 τ", "取模运算"],
  learningGoal:
    "调节交叉体数 m、存储周期 T 与总线传输周期 τ，通过多体流水甘特图直观验证 m ≥ T/τ 的不冲突条件与连续读带宽倍增效应。",
  zeroIntro: {
    terms: ["低位交叉（连续地址分摊到不同体）", "存取周期 T vs 总线周期 τ", "无冲突流水条件 m ≥ T/τ"],
    prereq: "类比多窗口打饭：每个窗口打饭要 T 秒，但排队刷卡只需 τ 秒。",
    whyUse: "408 每年几乎都会考低位交叉：连续读 m 个字耗时多少？体数不够时会不会撞车停顿？",
  },
  summaryKid:
    "把连续门牌号轮流分给 m 个窗口（0号给窗口0、1号给窗口1…）：只要窗口数够多，每过 τ 纳秒就能错峰启动下一个窗口，读数据像工厂流水线一样飞快！",
  summaryFormal:
    "基于低位模 m 交叉编址模拟连续 8 字读取的各存储体时序冲突，严格计算 T_low、T_high、体冲突停顿及有效主存带宽（MB/s）。",
  controls: [
    {
      id: "modules",
      label: "交叉存储体数 m",
      kind: "select",
      options: [
        { value: 2, label: "2 体交叉 (m=2)" },
        { value: 4, label: "4 体交叉 (m=4)" },
        { value: 8, label: "8 体交叉 (m=8)" },
      ],
      defaultValue: 4,
    },
    { id: "cycleT", label: "单存储体存取周期 T", kind: "range", min: 40, max: 120, step: 20, unit: "ns", defaultValue: 80 },
    { id: "busTau", label: "总线传输周期 τ", kind: "range", min: 10, max: 40, step: 10, unit: "ns", defaultValue: 20 },
  ],
  buildSteps(inputs): LessonStep[] {
    const m = Number(inputs.modules ?? 4);
    const T = Number(inputs.cycleT ?? 80);
    const tau = Number(inputs.busTau ?? 20);

    const minModules = Math.ceil(T / tau);
    const noStall = m >= minModules;

    // Exact simulation for reading 8 consecutive words (0..7)
    const bankFree = Array.from({ length: m }, () => 0);
    let busFree = 0;
    const accessTrace: Array<{ word: number; bank: number; start: number; end: number; stalled: boolean }> = [];
    for (let w = 0; w < 8; w++) {
      const bank = w % m;
      const idealStart = busFree;
      const start = Math.max(idealStart, bankFree[bank]);
      const stalled = start > idealStart;
      const end = start + T;
      busFree = start + tau;
      bankFree[bank] = end;
      accessTrace.push({ word: w, bank, start, end, stalled });
    }

    const totalTimeM = T + (m - 1) * tau;
    const highTimeM = m * T;
    const totalTime8 = Math.max(...accessTrace.map((a) => a.end));
    const seqTime8 = 8 * T;
    const bwMBps = Math.round(((8 * 4) / (totalTime8 * 1e-9)) / 1e6);
    const speedup = (seqTime8 / totalTime8).toFixed(2);
    const stallCount = accessTrace.filter((a) => a.stalled).length;

    const wrongTimeM = m * T;
    const wrongTimeM2 = T + m * tau;

    return [
      {
        id: "co12-s0",
        index: 0,
        operatorCall: `interleave.map(m=${m}, T=${T}ns, tau=${tau}ns)`,
        focusLabel: `低位交叉：字地址 W 映射到体号 W mod ${m}，满速流水最少需 ⌈T/τ⌉ = ${minModules} 体`,
        focusIds: ["bank-map"],
        kidAction: `连续 8 个字（0~7号）轮流发给 ${m} 个存储体：字 0 去 M0、字 1 去 M1…！单个体忙完要 ${T}ns，每 ${tau}ns 发一个请求，至少要 ${minModules} 个体才不会撞车！`,
        kidWhy: `如果体数 m(${m}) < T/τ(${(T / tau).toFixed(1)})，转一圈回到 M0 时 M0 还没忙完上一单，只能干等！`,
        formalAction: `低位交叉将地址低 log₂(${m})=${Math.round(Math.log2(m))} 位作为体号（Bank = Addr mod ${m}）。当前 T/τ = ${T}/${tau} = ${(T / tau).toFixed(2)}，${noStall ? `满足 m=${m} ≥ ${minModules}，连续访存无体冲突！` : `不满足 m=${m} ≥ ${minModules}，第 ${m} 个字返回 M0 时将发生体冲突停顿 ${T - m * tau}ns！`}`,
        formalWhy: `高位交叉虽便于按模块扩容，但连续地址落在同一体，无法重叠存取；低位交叉将连续地址分散至各体，是提升主存带宽的核心手段。`,
        analogyBoundary: {
          whereItBreaks: "低位交叉并非对所有访存模式都能加速！",
          examTruth: `若程序按步长 ${m}（或 ${m} 的倍数）访问数组（如 0, ${m}, ${2 * m}...），所有地址 mod ${m} 均为 0，全部撞在 M0 上，彻底退化为单体串行！`,
        },
        sceneState: {
          headline: `步骤 1 · 低位 ${m} 体交叉地址映射与冲突临界条件`,
          formula: `体号 = Addr mod ${m}  |  所需最少体数 ⌈T/τ⌉ = ⌈${T}/${tau}⌉ = ${minModules}  (${noStall ? "无冲突" : "会冲突!"})`,
          cells: Array.from({ length: 8 }, (_, w) => ({
            label: `字 Addr=${w}`,
            value: `M${w % m}`,
            sub: `第 ${Math.floor(w / m)} 行`,
            tone: w % m === 0 ? "accent" : w % m === 1 ? "active" : "normal",
          })),
          metrics: [
            { k: "交叉体数 m", v: `${m} 体` },
            { k: "存取 / 总线周期", v: `${T}ns / ${tau}ns` },
            { k: "无冲突阈值 ⌈T/τ⌉", v: `${minModules} 体` },
            { k: "当前流水状态", v: noStall ? "满速无停顿 ✓" : `停顿 ${T - m * tau}ns/轮` },
          ],
          invariant: `无体冲突充要条件：m · τ ≥ T ⇔ m ≥ T / τ`,
        },
      },
      {
        id: "co12-s1",
        index: 1,
        operatorCall: `interleave.timeline(words=8, m=${m}, total=${totalTime8}ns)`,
        focusLabel: `8 字连续读时空图：总耗时 ${totalTime8}ns（单体串行需 ${seqTime8}ns，加速 ${speedup}×）`,
        focusIds: ["bank-gantt"],
        kidAction: `看甘特图里的错峰接力：字 0 从 0ns 起跑，字 1 从 ${accessTrace[1].start}ns 起跑…${stallCount > 0 ? `注意从字 ${m} 开始撞上正在忙的 M0，被迫推迟了 ${T - m * tau}ns！` : `8 个字一路丝滑错峰，全程零撞车！`}`,
        kidWhy: `第一个字用时 ${T}ns，后面每多读 1 个字平均只需多等 ${noStall ? tau : Math.round(T / m)}ns！`,
        formalAction: `连续读取前 m=${m} 个字耗时 T + (m-1)τ = ${T} + ${m - 1}×${tau} = ${totalTimeM}ns；连续读取 8 个字实际耗时 ${totalTime8}ns（发生 ${stallCount} 次体冲突），对比高位串行 ${seqTime8}ns 加速 ${speedup} 倍。`,
        formalWhy: `每读 4B（32 位字），8 字共 32B，有效峰值带宽 = 32B / ${totalTime8}ns ≈ ${bwMBps} MB/s。`,
        analogyBoundary: null,
        sceneState: {
          headline: `步骤 2 · 连续读取 8 字的多体流水甘特图（总计 ${totalTime8} ns）`,
          formula: `读 ${m} 字=${totalTimeM}ns  |  读 8 字=${totalTime8}ns (串行 ${seqTime8}ns)  |  有效带宽 ≈ ${bwMBps} MB/s`,
          bars: accessTrace.map((a) => ({
            label: `W${a.word}(M${a.bank})`,
            start: a.start,
            end: a.end,
            lane: a.bank % Math.min(m, 4),
            tone: a.stalled ? "alert" : a.bank % 2 === 0 ? "active" : "ok",
          })),
          maxTime: totalTime8,
          metrics: [
            { k: `读 ${m} 字耗时`, v: `${totalTimeM} ns` },
            { k: "读 8 字总耗时", v: `${totalTime8} ns` },
            { k: "体冲突次数", v: `${stallCount} 次` },
            { k: "有效带宽 (4B/字)", v: `${bwMBps} MB/s` },
          ],
          invariant: `连续读 m 个不同体字固定耗时 T + (m-1)τ = ${totalTimeM} ns`,
        },
      },
      {
        id: "co12-s2",
        index: 2,
        operatorCall: `interleave.quiz(m=${m}, T=${T}, tau=${tau})`,
        focusLabel: `锁定 408 必考公式：连续读 m=${m} 字耗时 ${totalTimeM}ns，高位串行耗时 ${highTimeM}ns`,
        focusIds: ["bank-summary"],
        kidAction: `记住万能公式：连续读 ${m} 个字，第一个字花掉完整周期 ${T}ns，剩下 ${m - 1} 个字每个只多露头 ${tau}ns，合起来 ${T} + ${m - 1}×${tau} = ${totalTimeM}ns！`,
        kidWhy: `别错算成 T + m×τ（那多算了一个 τ），也别直接乘 m！`,
        formalAction: `在 m=${m}、T=${T}ns、τ=${tau}ns 下：低位交叉连续读 ${m} 字时间 = ${totalTimeM}ns；稳态持续吞吐 = 1 字 / ${Math.max(tau, Math.ceil(T / m))}ns。`,
        formalWhy: `408 真题常问「连续读 m 个字需多长时间」与「体数不小于多少才能实现不间断流水」，两者均由本公式直接给出。`,
        analogyBoundary: null,
        prompt: {
          question: `低位 ${m} 体交叉存储器（存取周期 T=${T}ns，总线传输周期 τ=${tau}ns），连续读取 ${m} 个字共需多长时间？`,
          ungraded: true,
          choices: [
            {
              id: "c-ok",
              label: `${totalTimeM} ns（公式 T + (m-1)τ）`,
              isCorrect: true,
              feedback: `非常准确！${T} + (${m} - 1) × ${tau} = ${totalTimeM} ns，比高位串行 ${highTimeM} ns 快得多！`,
            },
            {
              id: "c-bad1",
              label: `${wrongTimeM2} ns（公式 T + m·τ）`,
              isCorrect: false,
              feedback: `多算了一个 τ！第 1 个字从 t=0 开始，第 m 个字从 t=(m-1)τ 开始，因此总时长是 T + (m-1)τ！`,
            },
            {
              id: "c-bad2",
              label: `${wrongTimeM} ns（公式 m·T）`,
              isCorrect: false,
              feedback: `m·T 是高位交叉（单体串行）的耗时，低位交叉各体可并行重叠存取哦！`,
            },
          ],
        },
        sceneState: {
          headline: `步骤 3 · 低位交叉 vs 高位串行性能总结`,
          formula: `低位 ${m} 字 = ${totalTimeM}ns  vs  高位 ${m} 字 = ${highTimeM}ns  |  加速比 = ${(highTimeM / totalTimeM).toFixed(2)}×`,
          cells: [
            { label: `低位读 ${m} 字`, value: `${totalTimeM} ns`, sub: `T+(m-1)τ`, tone: "ok" },
            { label: `高位读 ${m} 字`, value: `${highTimeM} ns`, sub: `m × T`, tone: "alert" },
            { label: "8字加速比", value: `${speedup}×`, sub: `${seqTime8}→${totalTime8}ns`, tone: "accent" },
            { label: "满速体数门槛", value: `m ≥ ${minModules}`, sub: `当前 m=${m}`, tone: noStall ? "ok" : "alert" },
          ],
          metrics: [
            { k: "低位 m 字耗时", v: `${totalTimeM} ns` },
            { k: "高位 m 字耗时", v: `${highTimeM} ns` },
            { k: "8 字有效带宽", v: `${bwMBps} MB/s` },
            { k: "是否满速流水", v: noStall ? "是" : "否 (需扩容体数)" },
          ],
          invariant: `低位交叉有效带宽上限 = 字长 / max(τ, T/m)`,
        },
      },
    ];
  },
});

const CO_LAB_13 = finalizeLab({
  id: "co-lab-13",
  title: "直接映射 Cache 命中、缺失与冲突抖动模拟",
  subject: "CO",
  family: "cache-vm",
  difficulty: "Cache 核心 #13",
  examLinkLabel: "408 必考 · 直接映射取模 / 强制缺失 vs 冲突缺失 / 抖动现象 Thrashing",
  knowledgeId: "co.mem.cache_direct",
  prerequisites: ["取模运算", "Cache 块号与行号"],
  learningGoal:
    "调节直接映射 Cache 行数、访问步长与循环遍数，追踪每次访存的命中、冷缺失与冲突踢出，直观看见“空行闲置却反复抖动”的根本原因。",
  zeroIntro: {
    terms: ["直接映射（每主存块仅 1 个固定坑位）", "冷缺失/强制缺失", "冲突缺失与抖动 (Thrashing)"],
    prereq: "只需会算「主存块号 mod Cache行数」。",
    whyUse: "408 真题经常让你追踪一串地址在直接映射 Cache 中的命中率，重点考察为何有空行依然发生冲突缺失！",
  },
  summaryKid:
    "直接映射像“对号入座”：每个主存块只能坐「块号 ÷ 行数的余数」那一把椅子；如果两个热门块余数相同，它们就会在 0 号椅上来回踢走对方，旁边空椅子却只能干瞪眼！",
  summaryFormal:
    "在 L 行直接映射 Cache 上逐次模拟重复工作集访存序列，精确统计命中数、强制缺失数、冲突缺失数与 Cache 槽位利用率。",
  controls: [
    {
      id: "cacheLines",
      label: "直接映射 Cache 总行数 L",
      kind: "select",
      options: [
        { value: 4, label: "4 行直接映射" },
        { value: 8, label: "8 行直接映射" },
      ],
      defaultValue: 4,
    },
    {
      id: "stride",
      label: "工作集 4 块访问步长",
      kind: "select",
      options: [
        { value: 1, label: "步长 1（块 0, 1, 2, 3）" },
        { value: 2, label: "步长 2（块 0, 2, 4, 6）" },
        { value: 4, label: "步长 4（块 0, 4, 8, 12）" },
      ],
      defaultValue: 4,
    },
    { id: "passes", label: "循环访问遍数", kind: "range", min: 1, max: 3, step: 1, defaultValue: 2 },
  ],
  buildSteps(inputs): LessonStep[] {
    const L = Number(inputs.cacheLines ?? 4);
    const stride = Number(inputs.stride ?? 4);
    const passes = Number(inputs.passes ?? 2);

    const baseSet = [0, stride, 2 * stride, 3 * stride];
    const seq: number[] = [];
    for (let p = 0; p < passes; p++) seq.push(...baseSet);

    const slots: Array<{ valid: boolean; tag: number; blk: number }> = Array.from({ length: L }, () => ({
      valid: false,
      tag: -1,
      blk: -1,
    }));
    const seen = new Set<number>();

    let hits = 0;
    let coldMisses = 0;
    let conflictMisses = 0;
    const events: Array<{ idx: number; blk: number; line: number; tag: number; kind: "hit" | "cold" | "conflict"; evicted: number }> = [];

    seq.forEach((blk, idx) => {
      const line = blk % L;
      const tag = Math.floor(blk / L);
      const cur = slots[line];
      if (cur.valid && cur.tag === tag) {
        hits++;
        events.push({ idx, blk, line, tag, kind: "hit", evicted: -1 });
      } else {
        const evicted = cur.valid ? cur.blk : -1;
        const kind = seen.has(blk) ? "conflict" : "cold";
        if (kind === "cold") coldMisses++;
        else conflictMisses++;
        seen.add(blk);
        slots[line] = { valid: true, tag, blk };
        events.push({ idx, blk, line, tag, kind, evicted });
      }
    });

    const totalAcc = seq.length;
    const hitRate = ((hits / totalAcc) * 100).toFixed(1);
    const usedLines = slots.filter((s) => s.valid).length;
    const wrongHits = hits === 0 ? 4 : 0;

    return [
      {
        id: "co13-s0",
        index: 0,
        operatorCall: `directCache.map(L=${L}, blocks=[${baseSet.join(",")}])`,
        focusLabel: `映射函数：行号 = 块号 mod ${L} → 工作集 [${baseSet.join(",")}] 映射到行 [${baseSet.map((b) => b % L).join(",")}]`,
        focusIds: ["dm-map"],
        kidAction: `把 4 个目标块 [${baseSet.join(",")}] 分别除以 ${L} 取余，得到它们的专属椅子号：[${baseSet.map((b) => `行${b % L}`).join("、")}]！`,
        kidWhy: `只要有两个块算出的椅子号撞车，它们永远不能同时待在 Cache 里！`,
        formalAction: `直接映射 Cache 行数 L=${L}：块号 b 固定映射到行 b mod ${L}，标记 Tag = ⌊b / ${L}⌋。本工作集仅占用 ${new Set(baseSet.map((b) => b % L)).size} 个不同行（闲置 ${L - new Set(baseSet.map((b) => b % L)).size} 行）。`,
        formalWhy: `直接映射硬件最简单（只需 1 个比较器、无需替换算法），但对 2 的幂次步长访存极易发生严重冲突缺失。`,
        analogyBoundary: null,
        sceneState: {
          headline: `步骤 1 · 直接映射取模分配（${L} 行 Cache，步长 ${stride}）`,
          formula: `Line = Block mod ${L}  |  Tag = ⌊Block / ${L}⌋  |  工作集 = [${baseSet.join(", ")}]`,
          cells: baseSet.map((blk) => ({
            label: `主存块 #${blk}`,
            value: `行 ${blk % L}`,
            sub: `Tag = ${Math.floor(blk / L)}`,
            tone: baseSet.filter((x) => x % L === blk % L).length > 1 ? "alert" : "ok",
          })),
          metrics: [
            { k: "Cache 行数 L", v: `${L} 行` },
            { k: "工作集大小", v: "4 块" },
            { k: "实际映射行数", v: `${new Set(baseSet.map((b) => b % L)).size} / ${L} 行` },
            { k: "是否存在行撞车", v: new Set(baseSet.map((b) => b % L)).size < 4 ? "是 (冲突抖动!)" : "否 (分散无冲突)" },
          ],
          invariant: `直接映射下每个主存块仅有 1 个合法行号 · 替换策略恒为“直接覆盖”`,
        },
      },
      {
        id: "co13-s1",
        index: 1,
        operatorCall: `directCache.trace(passes=${passes}, total=${totalAcc})`,
        focusLabel: `执行 ${passes} 遍共 ${totalAcc} 次访存：命中 ${hits}、冷缺失 ${coldMisses}、冲突缺失 ${conflictMisses}`,
        focusIds: ["dm-trace"],
        kidAction: `连续跑完 ${passes} 遍（共 ${totalAcc} 次访问），末态 Cache 里真正坐人的椅子只有 ${usedLines} 把，${conflictMisses > 0 ? `却发生了 ${conflictMisses} 次“互相踢出”的冲突缺失！` : `一次踢出都没发生，第 2 遍起全部秒中！`}`,
        kidWhy: `第一次见到某个块没命中叫“冷缺失”（躲不掉）；明明见过却被同余块踢走了才叫“冲突缺失”！`,
        formalAction: `完整序列 [${seq.join(",")}] 模拟结束：总访存 ${totalAcc} 次，命中 ${hits} 次（${hitRate}%），冷缺失 ${coldMisses} 次，冲突缺失 ${conflictMisses} 次。`,
        formalWhy: `注意本工作集仅 4 块 ≤ Cache 总行数 ${L}，因此容量缺失 = 0；超出冷缺失的全部失误均属于直接映射导致的冲突缺失！`,
        analogyBoundary: {
          whereItBreaks: "不能以为“工作集大小 ≤ Cache 容量”就一定不会发生替换和缺失！",
          examTruth: `当步长为 ${L} 的倍数时，4 块全映射到第 0 行，即便其余 ${L - 1} 行完全空闲，命中率依然跌至 0%（典型抖动）！`,
        },
        sceneState: {
          headline: `步骤 2 · 访存轨迹与末态 ${L} 行 Cache 槽位快照`,
          formula: `命中 ${hits} / ${totalAcc} (${hitRate}%)  |  冷缺失 ${coldMisses}  |  冲突缺失 ${conflictMisses}`,
          cells: events.slice(0, 8).map((e) => ({
            label: `#${e.idx + 1} 块${e.blk}`,
            value: e.kind === "hit" ? "HIT" : e.kind === "cold" ? "COLD" : "CONF",
            sub: `行${e.line}${e.evicted >= 0 ? ` 踢${e.evicted}` : ""}`,
            tone: e.kind === "hit" ? "ok" : e.kind === "cold" ? "accent" : "alert",
          })),
          row2: slots.map((s, idx) => ({
            label: `Line ${idx}`,
            value: s.valid ? `块 #${s.blk}` : "空闲",
            sub: s.valid ? `Tag=${s.tag}` : "V=0",
            tone: s.valid ? "active" : "muted",
          })),
          metrics: [
            { k: "总访问次数", v: String(totalAcc) },
            { k: "命中次数/命中率", v: `${hits} (${hitRate}%)` },
            { k: "冷缺失 / 冲突缺失", v: `${coldMisses} / ${conflictMisses}` },
            { k: "空闲浪费行数", v: `${L - usedLines} 行` },
          ],
          invariant: `命中数(${hits}) + 冷缺失(${coldMisses}) + 冲突缺失(${conflictMisses}) === 总访存(${totalAcc})`,
        },
      },
      {
        id: "co13-s2",
        index: 2,
        operatorCall: `directCache.audit(hitRate=${hitRate}%)`,
        focusLabel: `命中率 ${hitRate}% 归因诊断与消除冲突的架构解法`,
        focusIds: ["dm-quiz"],
        kidAction: `要想治好“空椅浪费却疯狂抢座”的毛病，只要把几把椅子合并成一个组（组相联），或者加一块受害者小板凳（Victim Cache）就行啦！`,
        kidWhy: `改用 2 路或 4 路组相联后，同余的块就能和平共处，冲突缺失立刻暴跌！`,
        formalAction: `在 L=${L}、步长=${stride}、${passes} 遍循环下：命中 ${hits} 次、缺失 ${totalAcc - hits} 次（命中率 ${hitRate}%）。消除冲突缺失的经典方案是提高相联度（组相联/全相联）或调整数组填充（Padding）错开 2 的幂次步长。`,
        formalWhy: `Cache 3C 缺失模型：Compulsory（强制）、Capacity（容量）、Conflict（冲突）；直接映射冲突缺失最高，全相联冲突缺失恒为 0。`,
        analogyBoundary: null,
        prompt: {
          question: `${L} 行直接映射 Cache，按步长 ${stride} 连续访问 [${baseSet.join(",")}] 共循环 ${passes} 遍（总计 ${totalAcc} 次），总命中次数是多少？`,
          ungraded: true,
          choices: [
            {
              id: "c-ok",
              label: `${hits} 次（命中率 ${hitRate}%）`,
              isCorrect: true,
              feedback: `完全准确！冷缺失 ${coldMisses} 次、冲突缺失 ${conflictMisses} 次，实际命中 ${hits} 次！`,
            },
            {
              id: "c-bad",
              label: `${wrongHits} 次`,
              isCorrect: false,
              feedback: `把 4 个块号逐个对行数 ${L} 取余看有没有撞行：余数序列为 [${baseSet.map((b) => b % L).join(",")}]！`,
            },
          ],
        },
        sceneState: {
          headline: `步骤 3 · 3C 缺失拆解与命中率结算 (${hitRate}%)`,
          formula: `总访存 ${totalAcc} = 命中 ${hits} + 强制缺失 ${coldMisses} + 冲突缺失 ${conflictMisses} + 容量缺失 0`,
          bars: [
            { label: `命中 (${hits})`, start: 0, end: hits, lane: 0, tone: "ok" },
            { label: `冷缺失 (${coldMisses})`, start: hits, end: hits + coldMisses, lane: 0, tone: "accent" },
            { label: `冲突缺失 (${conflictMisses})`, start: hits + coldMisses, end: totalAcc, lane: 0, tone: "alert" },
          ],
          maxTime: totalAcc,
          metrics: [
            { k: "命中率", v: `${hitRate}%` },
            { k: "命中次数", v: `${hits} 次` },
            { k: "冲突缺失", v: `${conflictMisses} 次` },
            { k: "破解方案", v: "提高相联度 / 改步长" },
          ],
          invariant: `工作集 4 块 ≤ ${L} 行 → 容量缺失恒为 0，额外失误全为冲突缺失`,
        },
      },
    ];
  },
});

const CO_LAB_14 = finalizeLab({
  id: "co-lab-14",
  title: "组相联 Cache 与 LRU 替换算法推演",
  subject: "CO",
  family: "cache-vm",
  difficulty: "Cache 替换核心 #14",
  examLinkLabel: "408 必考 · 组间直接/组内全相联 / LRU 栈序更新 / 精确淘汰对象追踪",
  knowledgeId: "co.mem.cache_lru",
  prerequisites: ["直接映射 Cache", "栈与队列"],
  learningGoal:
    "调节组相联路数、组数与访存块序列，逐次追踪每组的 LRU 新旧队列变化，精确定位满组替换时的淘汰块与总命中率。",
  zeroIntro: {
    terms: ["组相联（组间取模、组内任放）", "LRU（最近最久未使用替换）", "LRU 计数器位宽 log₂(路数)"],
    prereq: "像抽屉里叠衣服：刚穿过的放最上面，抽屉满时把压箱底最久没穿的扔出去！",
    whyUse: "408 大题几乎必手算组相联 Cache 的 LRU 替换轨迹：第 k 次访问淘汰哪一块？一共命中几次？",
  },
  summaryKid:
    "把几把椅子编成一个小包厢（组）：块号先取余找包厢，进包厢后随便挑空椅坐；包厢满员时，请走待在角落最久没被叫过名字的那位（LRU）！",
  summaryFormal:
    "构建 S 组 × W 路组相联 Cache 模型，按时间局部性原则维护每组精确 LRU 栈序，记录每次命中的栈顶提升与满组淘汰块号。",
  controls: [
    {
      id: "ways",
      label: "相联路数 W (每组行数)",
      kind: "select",
      options: [
        { value: 2, label: "2 路组相联" },
        { value: 4, label: "4 路组相联" },
      ],
      defaultValue: 2,
    },
    {
      id: "sets",
      label: "Cache 组数 S",
      kind: "select",
      options: [
        { value: 2, label: "2 组 (Set = 块 mod 2)" },
        { value: 4, label: "4 组 (Set = 块 mod 4)" },
      ],
      defaultValue: 4,
    },
    {
      id: "seqPreset",
      label: "主存块访存序列",
      kind: "select",
      options: [
        { value: "thrash", label: "序列 A: 0, 4, 8, 0, 4, 12" },
        { value: "reuse", label: "序列 B: 0, 4, 0, 8, 4, 0" },
        { value: "mixed", label: "序列 C: 0, 2, 4, 0, 6, 2" },
      ],
      defaultValue: "thrash",
    },
  ],
  buildSteps(inputs): LessonStep[] {
    const W = Number(inputs.ways ?? 2);
    const S = Number(inputs.sets ?? 4);
    const preset = String(inputs.seqPreset ?? "thrash");
    const seq =
      preset === "reuse"
        ? [0, 4, 0, 8, 4, 0]
        : preset === "mixed"
          ? [0, 2, 4, 0, 6, 2]
          : [0, 4, 8, 0, 4, 12];

    // Each set is an array ordered from MRU (index 0) to LRU (last index)
    const cache: number[][] = Array.from({ length: S }, () => []);
    interface Ev {
      step: number;
      blk: number;
      setIdx: number;
      hit: boolean;
      evicted: number;
      setSnapshot: number[];
    }
    const trace: Ev[] = [];
    let hits = 0;
    let evictions = 0;

    seq.forEach((blk, idx) => {
      const setIdx = blk % S;
      const bucket = cache[setIdx];
      const pos = bucket.indexOf(blk);
      if (pos >= 0) {
        hits++;
        bucket.splice(pos, 1);
        bucket.unshift(blk);
        trace.push({ step: idx + 1, blk, setIdx, hit: true, evicted: -1, setSnapshot: [...bucket] });
      } else {
        let evicted = -1;
        if (bucket.length >= W) {
          evicted = bucket.pop()!;
          evictions++;
        }
        bucket.unshift(blk);
        trace.push({ step: idx + 1, blk, setIdx, hit: false, evicted, setSnapshot: [...bucket] });
      }
    });

    const hitRate = ((hits / seq.length) * 100).toFixed(1);
    const lruBits = Math.round(Math.log2(W));
    const firstEvict = trace.find((t) => t.evicted >= 0);
    const wrongHits = hits === 0 ? 2 : hits - 1;

    return [
      {
        id: "co14-s0",
        index: 0,
        operatorCall: `lruCache.config(sets=${S}, ways=${W}, totalLines=${S * W})`,
        focusLabel: `${W} 路 × ${S} 组（共 ${S * W} 行）：先按 块号 mod ${S} 选组，再在组内 ${W} 路并行比 Tag`,
        focusIds: ["lru-cfg"],
        kidAction: `一共有 ${S} 个包厢，每个包厢摆了 ${W} 把椅子！每来一个主存块，先除 ${S} 取余找包厢，进了包厢只要有空椅就能坐下，不会像直接映射那样刚来两个就打架！`,
        kidWhy: `每个包厢里的“热点榜”都按最近访问顺序排队：刚访问的冲到最前面（MRU），最久没人理的滑到最后面（LRU）！`,
        formalAction: `组织结构：S=${S} 组 × W=${W} 路 = ${S * W} 行。组号 Set = 块号 mod ${S}，组内需 ${W} 个并行标记比较器；精确 LRU 每行需 log₂(${W}) = ${lruBits} 位计数器（2 路只需每组 1 位）。`,
        formalWhy: `组相联融合了直接映射的低成本定位与全相联的低冲突率，是现代 CPU L1/L2/L3 Cache 的绝对主流架构。`,
        analogyBoundary: null,
        sceneState: {
          headline: `步骤 1 · ${W} 路组相联结构（${S} 组 × ${W} 路 = ${S * W} 行）`,
          formula: `Set = Block mod ${S}  |  序列 = [${seq.join(", ")}]  |  并行比较器 = ${W} 个`,
          cells: seq.map((b, i) => ({
            label: `访存 #${i + 1}`,
            value: `块 ${b}`,
            sub: `→ 组 ${b % S}`,
            tone: b % S === 0 ? "accent" : "active",
          })),
          metrics: [
            { k: "组数 × 路数", v: `${S} 组 × ${W} 路` },
            { k: "总 Cache 行数", v: `${S * W} 行` },
            { k: "硬件比较器", v: `${W} 个/次` },
            { k: "LRU 位宽/行", v: `${lruBits} bit` },
          ],
          invariant: `同组内任意时刻最多容纳 ${W} 个不同主存块 · 超过即触发 LRU 淘汰`,
        },
      },
      {
        id: "co14-s1",
        index: 1,
        operatorCall: `lruCache.step1to3(events=1..3)`,
        focusLabel: `前 3 次访存追踪：${trace.slice(0, 3).map((t) => `块${t.blk}(${t.hit ? "命中" : t.evicted >= 0 ? `踢${t.evicted}` : "装入"})`).join(" → ")}`,
        focusIds: ["lru-s13"],
        kidAction: `前 3 次访存依次进包厢：${trace.slice(0, 3).map((t) => `第${t.step}次块${t.blk}进组${t.setIdx}(${t.hit ? "命中并升到最热" : t.evicted >= 0 ? `满员踢走最冷的块${t.evicted}` : "坐空椅"})`).join("；")}！`,
        kidWhy: `注意：哪怕只是“命中”旧块，也会把它立刻挪到最热位置（刷新 LRU 时间戳），绝不能漏掉刷新！`,
        formalAction: `第 1~3 步演进：${trace.slice(0, 3).map((t) => `#${t.step} 块${t.blk}→Set${t.setIdx}[${t.hit ? "HIT" : "MISS"}${t.evicted >= 0 ? `, 淘汰块${t.evicted}` : ""}] 栈=[${t.setSnapshot.join(",")}]`).join("；")}。`,
        formalWhy: `LRU 与 FIFO 的本质差异就在「命中是否更新位置」：LRU 命中会重排至栈顶（避免踢走高频热块），而 FIFO 命中不更新队列顺序！`,
        analogyBoundary: {
          whereItBreaks: "最容易犯的笔算错误：命中某块后忘了把它的 LRU 顺序刷新到最新，导致后面算错淘汰对象！",
          examTruth: "408 判卷黄金法则：LRU 命中必刷新（移到最热端），FIFO 命中不刷新；且 2 路以上真实硬件常用树形伪 LRU（PLRU）近似！",
        },
        sceneState: {
          headline: `步骤 2 · 前 3 次访存与组内 LRU 栈序（左热右冷）`,
          formula: `规则：命中→提至栈顶(MRU)  |  满组缺失→弹出栈底(LRU)`,
          cells: trace.slice(0, 3).map((t) => ({
            label: `#${t.step} 块${t.blk} (组${t.setIdx})`,
            value: t.hit ? "HIT" : t.evicted >= 0 ? `踢块${t.evicted}` : "装入空位",
            sub: `栈[${t.setSnapshot.join(",")}]`,
            tone: t.hit ? "ok" : t.evicted >= 0 ? "alert" : "accent",
          })),
          metrics: [
            { k: "前3步命中数", v: String(trace.slice(0, 3).filter((t) => t.hit).length) },
            { k: "前3步淘汰数", v: String(trace.slice(0, 3).filter((t) => t.evicted >= 0).length) },
            { k: "栈顶 (左端)", v: "MRU 最近访问" },
            { k: "栈底 (右端)", v: "LRU 优先淘汰" },
          ],
          invariant: `LRU 具有栈性质（包含性）：增大路数 W 绝不会导致 Belady 异常`,
        },
      },
      {
        id: "co14-s2",
        index: 2,
        operatorCall: `lruCache.step4to6(hits=${hits}, evictions=${evictions})`,
        focusLabel: `后 3 次访存完成：总命中 ${hits}/6（${hitRate}%），累计淘汰 ${evictions} 次`,
        focusIds: ["lru-s46"],
        kidAction: `走完后 3 次访存，最终 6 次里命中了 ${hits} 次、发生了 ${evictions} 次替换！${firstEvict ? `首次被请出包厢的是最久没用的块 #${firstEvict.evicted}！` : `路数很宽敞，全程零淘汰！`}`,
        kidWhy: `对比一下把路数从 2 路调到 4 路：只要同组同时活跃的块数 ≤ 路数 W，抖动就会瞬间消失！`,
        formalAction: `第 4~6 步：${trace.slice(3).map((t) => `#${t.step} 块${t.blk}→Set${t.setIdx}[${t.hit ? "HIT" : "MISS"}${t.evicted >= 0 ? `, 淘汰块${t.evicted}` : ""}]`).join("；")}。累计命中 ${hits}/6（${hitRate}%），淘汰 ${evictions} 次。`,
        formalWhy: `当同组循环工作集大小 = W + 1（如 2 路组相联循环访问 3 个同组块 0,4,8）时，LRU 会退化为最坏情况（0% 命中），需增大路数或块大小破解。`,
        analogyBoundary: null,
        prompt: {
          question: `在 ${S} 组 × ${W} 路组相联（LRU 替换）下执行块序列 [${seq.join(", ")}]，总命中次数与累计淘汰次数分别是？`,
          ungraded: true,
          choices: [
            {
              id: "c-ok",
              label: `命中 ${hits} 次，淘汰 ${evictions} 次`,
              isCorrect: true,
              feedback: `完全正确！按每组取模 ${S} 与 ${W} 路 LRU 栈推演，6 次访存共命中 ${hits} 次、满组淘汰 ${evictions} 次！`,
            },
            {
              id: "c-bad",
              label: `命中 ${wrongHits} 次，淘汰 ${evictions + 1} 次`,
              isCorrect: false,
              feedback: `逐次核对每个块映射到的组号（块 mod ${S}），别忘了命中时要刷新 LRU 栈顶！`,
            },
          ],
        },
        sceneState: {
          headline: `步骤 3 · 6 次访存全记录与各组末态 LRU 栈`,
          formula: `总命中 = ${hits} / 6 (${hitRate}%)  |  累计淘汰 = ${evictions} 次`,
          cells: trace.map((t) => ({
            label: `#${t.step} 块${t.blk}`,
            value: t.hit ? "HIT" : t.evicted >= 0 ? `踢${t.evicted}` : "MISS",
            sub: `组${t.setIdx}`,
            tone: t.hit ? "ok" : t.evicted >= 0 ? "alert" : "accent",
          })),
          row2: cache.map((b, sIdx) => ({
            label: `Set ${sIdx} 末态`,
            value: b.length ? `[${b.join(", ")}]` : "空",
            sub: `占 ${b.length}/${W} 路`,
            tone: b.length === W ? "active" : "muted",
          })),
          metrics: [
            { k: "总命中次数", v: `${hits} / 6` },
            { k: "命中率", v: `${hitRate}%` },
            { k: "满组淘汰次数", v: `${evictions} 次` },
            { k: "首次淘汰块", v: firstEvict ? `块 #${firstEvict.evicted} (第${firstEvict.step}步)` : "无淘汰" },
          ],
          invariant: `组内每路均为严格 LRU 顺序 · 命中刷新栈顶、满组淘汰栈底`,
        },
      },
    ];
  },
});

const CO_LAB_15 = finalizeLab({
  id: "co-lab-15",
  title: "全相联 Cache、标记阵列与总容量 (SRAM) 精确核算",
  subject: "CO",
  family: "cache-vm",
  difficulty: "408 大题高频 #15",
  examLinkLabel: "408 必考 · 数据区容量 vs 总 SRAM 容量 / Tag+有效位+脏位+LRU / 并行比较器成本",
  knowledgeId: "co.mem.cache_capacity",
  prerequisites: ["二进制对数换算", "Cache 有效位与脏位"],
  learningGoal:
    "调节 Cache 数据区容量、块大小与映射方式，精确核算 32 位物理地址的 Tag/Index/Offset 位数、每行附加控制位与总 SRAM 位容量。",
  zeroIntro: {
    terms: ["数据区容量（标称容量）", "标记阵列（Tag + 有效位 V + 脏位 D + LRU）", "相联存储器（CAM 并行比较）"],
    prereq: "只需知道 1 KB = 1024 B = 8192 bit，2^5 = 32、2^6 = 64。",
    whyUse: "408 第 43/44 题常问「该 Cache 的总容量为多少位/字节？」——漏加 1 位有效位或 1 位脏位就会整问失分！",
  },
  summaryKid:
    "买一个 32 KB 的快递柜，除了放包裹的格子（数据区），每个格子门上还要贴门牌标签（Tag）、有人灯（有效位）和改过灯（脏位），全加起来才是总硬件容量！",
  summaryFormal:
    "在 32 位按字节编址与写回策略下，针对全相联、4 路组相联与直接映射三种组织精确计算 Tag 位宽、比较器规模与 Cache 总 SRAM 位数。",
  controls: [
    {
      id: "dataKB",
      label: "Cache 数据区容量",
      kind: "select",
      options: [
        { value: 16, label: "16 KB" },
        { value: 32, label: "32 KB" },
        { value: 64, label: "64 KB" },
      ],
      defaultValue: 32,
    },
    {
      id: "blockB",
      label: "Cache 块大小",
      kind: "select",
      options: [
        { value: 32, label: "32 B (Offset 5位)" },
        { value: 64, label: "64 B (Offset 6位)" },
      ],
      defaultValue: 64,
    },
    {
      id: "assoc",
      label: "映射方式 (写回法 D=1)",
      kind: "select",
      options: [
        { value: "full", label: "全相联 (Index=0位)" },
        { value: "4way", label: "4 路组相联 (LRU 2位)" },
        { value: "direct", label: "直接映射 (LRU 0位)" },
      ],
      defaultValue: "full",
    },
  ],
  buildSteps(inputs): LessonStep[] {
    const dataKB = Number(inputs.dataKB ?? 32);
    const blockB = Number(inputs.blockB ?? 64);
    const assoc = String(inputs.assoc ?? "full");

    const lines = (dataKB * 1024) / blockB;
    const offsetBits = Math.round(Math.log2(blockB));
    const sets = assoc === "full" ? 1 : assoc === "4way" ? lines / 4 : lines;
    const indexBits = Math.round(Math.log2(sets));
    const tagBits = 32 - indexBits - offsetBits;
    const validBit = 1;
    const dirtyBit = 1;
    const lruBits = assoc === "4way" ? 2 : 0; // Full-assoc uses random/extra note; direct=0
    const ctrlBits = tagBits + validBit + dirtyBit + lruBits;
    const dataBitsPerLine = blockB * 8;
    const totalBitsPerLine = dataBitsPerLine + ctrlBits;
    const totalSRAMBits = lines * totalBitsPerLine;
    const overheadBits = lines * ctrlBits;
    const overheadPct = ((overheadBits / totalSRAMBits) * 100).toFixed(2);
    const comparators = assoc === "full" ? lines : assoc === "4way" ? 4 : 1;

    const assocLabel = assoc === "full" ? "全相联" : assoc === "4way" ? "4 路组相联" : "直接映射";
    const wrongTag = tagBits - 2;
    const wrongCtrl = tagBits; // Classic mistake: forgetting V + D bits!

    return [
      {
        id: "co15-s0",
        index: 0,
        operatorCall: `cacheCap.split32(dataKB=${dataKB}, blockB=${blockB}, assoc="${assoc}")`,
        focusLabel: `总行数 ${lines} 行 → 32 位地址切分为 Tag(${tagBits}b) | Index(${indexBits}b) | Offset(${offsetBits}b)`,
        focusIds: ["cap-addr"],
        kidAction: `${dataKB} KB 按每块 ${blockB} B 切开，一共切出 ${lines} 行！${assoc === "full" ? `全相联不分组（Index=0 位），除了低 ${offsetBits} 位块内偏移，高 ${tagBits} 位全都是 Tag！` : `分成 ${sets} 组需 ${indexBits} 位组号，剩下高 ${tagBits} 位给 Tag！`}`,
        kidWhy: `相联度越高，组数越少，Index 越短，Tag 就必须变长来区分来自不同主存区域的块！`,
        formalAction: `行数 L = ${dataKB}KB / ${blockB}B = ${lines} 行；${assocLabel}下组数 S = ${sets}（Index = ${indexBits} 位），Offset = log₂(${blockB}) = ${offsetBits} 位，故 Tag = 32 - ${indexBits} - ${offsetBits} = ${tagBits} 位。`,
        formalWhy: `全相联没有冲突缺失，但每次访存需同时用 ${lines} 个 ${tagBits} 位比较器并行比对全部行，仅适用于小容量结构（如 TLB，32~128 项）。`,
        analogyBoundary: null,
        sceneState: {
          headline: `步骤 1 · 32 位物理地址字段切分（${assocLabel}）`,
          formula: `Tag(${tagBits}b) + Index(${indexBits}b) + Offset(${offsetBits}b) = 32 bit  |  总行数 = ${lines}`,
          flow: [
            { id: "c-tag", label: `Tag 标记位`, sub: `${tagBits} bit`, tone: "accent" },
            { id: "c-idx", label: `Index 组/行号`, sub: `${indexBits} bit (${sets}组)`, tone: indexBits === 0 ? "normal" : "active" },
            { id: "c-off", label: `Offset 块内偏移`, sub: `${offsetBits} bit (${blockB}B)`, tone: "ok" },
          ],
          metrics: [
            { k: "Cache 总行数", v: `${lines} 行` },
            { k: "Tag 位宽", v: `${tagBits} bit` },
            { k: "Index / Offset", v: `${indexBits}b / ${offsetBits}b` },
            { k: "并行比较器数", v: `${comparators} 个` },
          ],
          invariant: `地址总宽恒为 32 位：${tagBits} + ${indexBits} + ${offsetBits} === 32`,
        },
      },
      {
        id: "co15-s1",
        index: 1,
        operatorCall: `cacheCap.lineOverhead(tag=${tagBits}, V=1, D=1, lru=${lruBits})`,
        focusLabel: `单行标记阵列 = Tag(${tagBits}) + 有效位(1) + 脏位(1) + LRU(${lruBits}) = ${ctrlBits} bit`,
        focusIds: ["cap-line"],
        kidAction: `每行除了 ${dataBitsPerLine} 比特数据，还要背上 ${ctrlBits} 比特的“管理费”：${tagBits} 位门牌 Tag + 1 位有效灯 V + 1 位写回脏灯 D${lruBits ? ` + ${lruBits} 位 LRU` : ""}！`,
        kidWhy: `写回法必须记哪一行被修改过（脏位 D=1），所以不能省这 1 位；而全写法不需要脏位！`,
        formalAction: `单行总位数 = 数据区(${blockB}×8=${dataBitsPerLine}b) + 控制/标记区(${tagBits}+1+1${lruBits ? `+${lruBits}` : ""}=${ctrlBits}b) = ${totalBitsPerLine} bit。`,
        formalWhy: `全相联若采用随机替换则无需 LRU 位；若采用 4 路组相联精确 LRU，每行通常计 2 位（共 ${ctrlBits} 位附加开销）。`,
        analogyBoundary: {
          whereItBreaks: "408 审题陷阱：题目说「32 KB Cache」指的是**数据区**容量，而非含 Tag/V/D 的总容量！",
          examTruth: "做题务必看清两问区别：求「行数」用数据区容量 ÷ 块大小；求「Cache 总容量（位/字节）」必须把每行 Tag + 有效位 + 脏位 + 替换位全部乘以行数加上！",
        },
        sceneState: {
          headline: `步骤 2 · 单行 Cache 完整比特构成（共 ${totalBitsPerLine} bit/行）`,
          formula: `单行 = V(1) + D(1) + LRU(${lruBits}) + Tag(${tagBits}) + Data(${dataBitsPerLine}) = ${totalBitsPerLine} bit`,
          cells: [
            { label: "有效位 V", value: "1 b", sub: "开机清 0", tone: "ok" },
            { label: "脏位 D", value: "1 b", sub: "写回法必配", tone: "alert" },
            { label: "替换位 LRU", value: `${lruBits} b`, sub: assoc === "4way" ? "4路配2b" : "随机/无需", tone: lruBits ? "accent" : "muted" },
            { label: "Tag 标记", value: `${tagBits} b`, sub: "高位地址", tone: "accent" },
            { label: `数据区 (${blockB}B)`, value: `${dataBitsPerLine} b`, sub: `${blockB} × 8`, tone: "active" },
          ],
          metrics: [
            { k: "每行控制/标记", v: `${ctrlBits} bit` },
            { k: "每行数据区", v: `${dataBitsPerLine} bit` },
            { k: "每行总比特", v: `${totalBitsPerLine} bit` },
            { k: "标记区占比", v: `${overheadPct}%` },
          ],
          invariant: `总容量核算绝不遗漏有效位 V(1b) 与写回脏位 D(1b)`,
        },
      },
      {
        id: "co15-s2",
        index: 2,
        operatorCall: `cacheCap.totalSRAM(bits=${totalSRAMBits})`,
        focusLabel: `总 SRAM 容量 = ${lines} × ${totalBitsPerLine} = ${totalSRAMBits.toLocaleString()} bit（${(totalSRAMBits / 8 / 1024).toFixed(2)} KB）`,
        focusIds: ["cap-total"],
        kidAction: `把 ${lines} 行的全部比特加在一起：标记阵列占 ${(overheadBits / 8).toLocaleString()} 字节，数据区占 ${dataKB} KB，总计 ${(totalSRAMBits / 8 / 1024).toFixed(2)} KB！`,
        kidWhy: `注意看比较器数量：全相联要 ${lines} 个并行比较器，电路面积太大，所以 L1 Cache 用组相联，而小而精的 TLB 才用全相联！`,
        formalAction: `总 SRAM 位数 = ${lines} × ${totalBitsPerLine} = ${totalSRAMBits} bit = ${totalSRAMBits / 8} B ≈ ${(totalSRAMBits / 8 / 1024).toFixed(2)} KB；其中标记控制区占 ${overheadBits} bit（${overheadPct}%）。`,
        formalWhy: `在固定数据容量下，增大块大小会减少总行数，从而同时降低标记区总开销（但块过大可能增加缺失代价与伪共享）。`,
        analogyBoundary: null,
        prompt: {
          question: `32 位地址、写回法（1位有效+1位脏位）、${dataKB}KB 数据区、块长 ${blockB}B 的${assocLabel} Cache，每行 Tag 位数与附加控制总位数（Tag+V+D+LRU）分别是？`,
          ungraded: true,
          choices: [
            {
              id: "c-ok",
              label: `Tag ${tagBits} 位，附加总计 ${ctrlBits} 位`,
              isCorrect: true,
              feedback: `非常准确！Tag = 32 - ${indexBits} - ${offsetBits} = ${tagBits} 位，再加 V(1)+D(1)+LRU(${lruBits}) = ${ctrlBits} 位！`,
            },
            {
              id: "c-bad1",
              label: `Tag ${tagBits} 位，附加总计 ${wrongCtrl} 位`,
              isCorrect: false,
              feedback: `漏掉了有效位 V(1b) 和写回法脏位 D(1b)${lruBits ? ` 及 LRU(${lruBits}b)` : ""} 哦，这是 408 大题最常见扣分点！`,
            },
            {
              id: "c-bad2",
              label: `Tag ${wrongTag} 位，附加总计 ${wrongTag + 2} 位`,
              isCorrect: false,
              feedback: `重新计算 Tag = 32 - Index(${indexBits}) - Offset(${offsetBits}) = ${tagBits} 位！`,
            },
          ],
        },
        sceneState: {
          headline: `步骤 3 · 总 SRAM 容量与硬件比较器成本结算`,
          formula: `总容量 = ${lines} 行 × ${totalBitsPerLine} bit = ${totalSRAMBits.toLocaleString()} bit (${(totalSRAMBits / 8 / 1024).toFixed(2)} KB)`,
          cells: [
            { label: "数据区 SRAM", value: `${dataKB} KB`, sub: `${lines * dataBitsPerLine} bit`, tone: "active" },
            { label: "标记+控制 SRAM", value: `${(overheadBits / 8).toFixed(0)} B`, sub: `${overheadBits} bit (${overheadPct}%)`, tone: "accent" },
            { label: "总 SRAM 容量", value: `${(totalSRAMBits / 8 / 1024).toFixed(2)} KB`, sub: `${totalSRAMBits} bit`, tone: "ok" },
            { label: "并行比较器", value: `${comparators} 个`, sub: assoc === "full" ? "CAM 高功耗!" : "低硬件开销", tone: assoc === "full" ? "alert" : "ok" },
          ],
          metrics: [
            { k: "总行数", v: String(lines) },
            { k: "每行总位数", v: `${totalBitsPerLine} bit` },
            { k: "总 SRAM(bit)", v: totalSRAMBits.toLocaleString() },
            { k: "比较器规模", v: `${comparators} 路并行` },
          ],
          invariant: `Cache 总位数 = 行数 × (块字节×8 + Tag + V + D + LRU)`,
        },
      },
    ];
  },
});

const CO_LAB_16 = finalizeLab({
  id: "co-lab-16",
  title: "写策略对比：写回法 (Write-Back) vs 全写法 (Write-Through)",
  subject: "CO",
  family: "cache-vm",
  difficulty: "Cache 一致性 #16",
  examLinkLabel: "408 高频 · 写回+写分配 vs 全写+非写分配 / 脏位触发回写 / 写缓冲与总线流量",
  knowledgeId: "co.mem.cache_write",
  prerequisites: ["Cache 命中与缺失", "主存延迟"],
  learningGoal:
    "调节同一块内的连续写次数、写策略组合与主存延迟，量化比较写回法与全写法在主存访问次数、总线流量和总周期数上的悬殊差距。",
  zeroIntro: {
    terms: ["写回法 Write-Back（只改 Cache 置脏位，替换时回写）", "全写法 Write-Through（同步写主存）", "写分配 vs 非写分配"],
    prereq: "想象改作业：全写法每改一个字就立刻跑去给老师交一份复印件；写回法先把所有修改攒在草稿纸上，交卷时统一抄一次！",
    whyUse: "408 几乎每年都考写策略黄金搭档与脏位判定：哪种组合主存流量最小？哪种不需要脏位？",
  },
  summaryKid:
    "对同一块连改好几次数据时，全写法傻傻地每次都跑一趟慢吞吞的主存；写回法在草稿纸（Cache）上标个“脏”记号反复改，直到块被请走时才回写主存一次！",
  summaryFormal:
    "针对同一主存块经历 1 次写缺失、W-1 次写命中及最终被替换的全生命周期，精确对比 WB+WA、WT+NWA、WT+WA 的主存事务数与总周期。",
  controls: [
    { id: "writes", label: "同一块连续写次数 W", kind: "range", min: 2, max: 8, step: 1, defaultValue: 5 },
    {
      id: "policy",
      label: "重点剖析写策略组合",
      kind: "select",
      options: [
        { value: "wb_wa", label: "写回 + 写分配 (经典黄金搭档)" },
        { value: "wt_nwa", label: "全写 + 非写分配 (经典黄金搭档)" },
        { value: "wt_wa", label: "全写 + 写分配" },
      ],
      defaultValue: "wb_wa",
    },
    { id: "memLat", label: "单次主存访问延迟", kind: "range", min: 20, max: 100, step: 20, unit: "clk", defaultValue: 40 },
  ],
  buildSteps(inputs): LessonStep[] {
    const W = Number(inputs.writes ?? 5);
    const policy = String(inputs.policy ?? "wb_wa");
    const memLat = Number(inputs.memLat ?? 40);

    // 1 miss + (W-1) hits + 1 eviction at end
    const wbWaMemOps = 2; // 1 block fill + 1 dirty write-back
    const wbWaCycles = memLat + (W - 1) * 1 + memLat;

    const wtNwaMemOps = W; // every write goes straight to memory, no fill, no writeback
    const wtNwaCycles = W * memLat;

    const wtWaMemOps = 1 + W; // 1 fill + W write-throughs
    const wtWaCycles = memLat + W * memLat;

    const activeMemOps = policy === "wb_wa" ? wbWaMemOps : policy === "wt_nwa" ? wtNwaMemOps : wtWaMemOps;
    const activeCycles = policy === "wb_wa" ? wbWaCycles : policy === "wt_nwa" ? wtNwaCycles : wtWaCycles;
    const activeName =
      policy === "wb_wa" ? "写回 + 写分配" : policy === "wt_nwa" ? "全写 + 非写分配" : "全写 + 写分配";

    const wrongMemOps = policy === "wb_wa" ? W + 1 : 2;

    return [
      {
        id: "co16-s0",
        index: 0,
        operatorCall: `cacheWrite.firstMiss(policy="${policy}", memLat=${memLat})`,
        focusLabel: `第 1 次写发生写缺失：${policy === "wt_nwa" ? "非写分配直接写主存（不调块进 Cache）" : "写分配先从主存调块入 Cache 再写入"}`,
        focusIds: ["write-miss"],
        kidAction: `第 1 次往这块写数据时，Cache 里还没有它（写缺失）！${policy === "wt_nwa" ? "非写分配懒得搬整块进来，直接顺手写进主存完事！" : "写分配先花 1 趟主存时间把整块搬进 Cache，好让后面连续写全部命中！"}`,
        kidWhy: `这就是为什么写回法天生配“写分配”，而全写法常配“非写分配”——如果后面每次都要写主存，搬进来也省不了写主存的功夫！`,
        formalAction: `写缺失处理（第 1 次写）：${policy === "wb_wa" ? "调块进 Cache（1次主存读）→ 修改 Cache 并置脏位 D=1" : policy === "wt_nwa" ? "绕过 Cache 直接写入主存（1次主存写），Cache 行不分配" : "调块进 Cache（1次主存读）→ 同时写入 Cache 与主存（1次主存写）"}。`,
        formalWhy: `写命中策略（写回/全写）与写缺失策略（写分配/非写分配）属于两个正交维度，分别决定命中与缺失时的行为。`,
        analogyBoundary: null,
        sceneState: {
          headline: `步骤 1 · 写缺失决策：${activeName}（第 1 次写）`,
          formula: `首次写缺失 → ${policy === "wt_nwa" ? "直接写主存，不装入 Cache" : policy === "wb_wa" ? "装入 Cache + 置脏位 D=1（暂不写主存）" : "装入 Cache + 同步写主存"}`,
          flow: [
            { id: "w-cpu", label: "CPU 写请求 #1", sub: "Cache 缺失", tone: "alert" },
            { id: "w-act", label: policy === "wt_nwa" ? "非写分配" : "写分配调块", sub: policy === "wt_nwa" ? "跳过 Cache" : `主存读 ${memLat}clk`, tone: "accent" },
            { id: "w-dirty", label: policy === "wb_wa" ? "脏位 D = 1" : "同步写主存", sub: policy === "wb_wa" ? "Cache 独有新值" : "主存即时一致", tone: policy === "wb_wa" ? "ok" : "active" },
          ],
          metrics: [
            { k: "当前策略组合", v: activeName },
            { k: "需配置脏位 D?", v: policy === "wb_wa" ? "必须 (1 bit/行)" : "不需要" },
            { k: "主存一致性", v: policy === "wb_wa" ? "暂时不一致" : "始终一致" },
            { k: "第 1 写延迟", v: `${policy === "wt_wa" ? memLat * 2 : memLat} clk` },
          ],
          invariant: `写回法必配脏位 D · 全写法始终保持 Cache 与主存内容同步`,
        },
      },
      {
        id: "co16-s1",
        index: 1,
        operatorCall: `cacheWrite.hitsAndEvict(W=${W}, policy="${policy}")`,
        focusLabel: `后续 ${W - 1} 次连续写 + 末态被替换：${activeName} 累计产生 ${activeMemOps} 次主存访存（${activeCycles} clk）`,
        focusIds: ["write-hits"],
        kidAction: `接下来又连续改了 ${W - 1} 次同一个块：${policy === "wb_wa" ? `全都在 Cache 里 1 拍搞定（主存 0 次！），直到最后该块被换出时，看到脏灯 D=1 才一次性写回主存！` : `每次修改都要往主存同步发一趟，共跑了 ${activeMemOps} 趟主存，但最后替换时直接扔掉就行，不用回写！`}`,
        kidWhy: `改得越频繁（W 越大），写回法把多次写入合并成 1 次回写的威力就越惊人！`,
        formalAction: `完整生命周期（1 写缺失 + ${W - 1} 写命中 + 1 次块替换）：WB+WA 仅 ${wbWaMemOps} 次主存事务（${wbWaCycles} clk）；WT+NWA 需 ${wtNwaMemOps} 次主存事务（${wtNwaCycles} clk）；WT+WA 需 ${wtWaMemOps} 次（${wtWaCycles} clk）。`,
        formalWhy: `现代系统若使用全写法，常在 Cache 与主存间加设 FIFO「写缓冲（Write Buffer）」，让 CPU 写入缓冲即继续执行，缓解主存写延迟。`,
        analogyBoundary: {
          whereItBreaks: "并非写回法每次替换 Cache 行都要回写主存！",
          examTruth: "仅当被替换行的「脏位 D = 1」时才必须写回主存；若该行只被读过从未修改（D = 0），替换时直接丢弃覆盖，0 次写回！",
        },
        sceneState: {
          headline: `步骤 2 · 三种写策略全周期主存开销对比（W=${W} 次写）`,
          formula: `WB+WA: ${wbWaMemOps}次(${wbWaCycles}clk)  |  WT+NWA: ${wtNwaMemOps}次(${wtNwaCycles}clk)  |  WT+WA: ${wtWaMemOps}次(${wtWaCycles}clk)`,
          bars: [
            { label: `WB+WA (${wbWaCycles}clk, ${wbWaMemOps}趟主存)`, start: 0, end: wbWaCycles, lane: 0, tone: "ok" },
            { label: `WT+NWA (${wtNwaCycles}clk, ${wtNwaMemOps}趟主存)`, start: 0, end: wtNwaCycles, lane: 1, tone: "accent" },
            { label: `WT+WA (${wtWaCycles}clk, ${wtWaMemOps}趟主存)`, start: 0, end: wtWaCycles, lane: 2, tone: "alert" },
          ],
          maxTime: wtWaCycles,
          metrics: [
            { k: "WB+WA 主存次数", v: `${wbWaMemOps} 次 (恒定!)` },
            { k: "WT+NWA 主存次数", v: `${wtNwaMemOps} 次` },
            { k: "WT+WA 主存次数", v: `${wtWaMemOps} 次` },
            { k: "WB 相对 WT+NWA 省时", v: `${Math.max(0, wtNwaCycles - wbWaCycles)} clk` },
          ],
          invariant: `写回法将对同一块的任意 W 次写合并为至多 1 次替换回写`,
        },
      },
      {
        id: "co16-s2",
        index: 2,
        operatorCall: `cacheWrite.quiz(W=${W}, policy="${policy}")`,
        focusLabel: `总结核验：${activeName} 对同一块执行 ${W} 次写后替换，总主存事务数 = ${activeMemOps} 次`,
        focusIds: ["write-quiz"],
        kidAction: `做题直接套清单：写回+写分配 = 1次调入 + 1次脏回写 = 2次；全写+非写分配 = 每次都写主存 = ${W} 次！`,
        kidWhy: `记住“写回看脏位、全写配缓冲”，选择题一秒锁定正确答案！`,
        formalAction: `在连续 ${W} 次写入同一块（首次缺失、后续命中）并最终被替换的场景下，${activeName} 累计访问主存 ${activeMemOps} 次、总计 ${activeCycles} 时钟周期。`,
        formalWhy: `在多核共享总线系统中，写回法大幅降低内存总线争用，但需要 MESI 一致性协议协同维护脏副本。`,
        analogyBoundary: null,
        prompt: {
          question: `对同一空主存块连续执行 ${W} 次写操作（第 1 次写缺失，后 ${W - 1} 次写命中），最终该块被替换出 Cache。采用「${activeName}」共需访问主存几次？`,
          ungraded: true,
          choices: [
            {
              id: "c-ok",
              label: `${activeMemOps} 次主存访问`,
              isCorrect: true,
              feedback: `非常准确！${policy === "wb_wa" ? "1 次写分配调块 + 1 次脏块替换回写 = 2 次，与写命中次数无关！" : policy === "wt_nwa" ? `非写分配不调块且无脏回写，每次直写主存共 ${W} 次！` : `1 次调块 + ${W} 次全写同步 = ${W + 1} 次！`}`,
            },
            {
              id: "c-bad",
              label: `${wrongMemOps} 次主存访问`,
              isCorrect: false,
              feedback: `逐阶段累加「缺失调块 + 写命中主存写 + 替换回写」三项再试一次！`,
            },
          ],
        },
        sceneState: {
          headline: `步骤 3 · ${activeName} 主存事务明细拆解`,
          formula: `总主存访问 = 缺失调块(${policy === "wt_nwa" ? 0 : 1}) + 写穿透(${policy === "wb_wa" ? 0 : W}) + 脏回写(${policy === "wb_wa" ? 1 : 0}) = ${activeMemOps} 次`,
          cells: [
            { label: "写缺失调块", value: policy === "wt_nwa" ? "0 次" : "1 次", sub: policy === "wt_nwa" ? "非写分配跳过" : "写分配调入", tone: "active" },
            { label: "写入穿透主存", value: policy === "wb_wa" ? "0 次" : `${W} 次`, sub: policy === "wb_wa" ? "只改 Cache" : "每次同步", tone: policy === "wb_wa" ? "ok" : "alert" },
            { label: "替换脏块回写", value: policy === "wb_wa" ? "1 次" : "0 次", sub: policy === "wb_wa" ? "D=1 触发" : "已一致无需", tone: "accent" },
            { label: "主存总事务", value: `${activeMemOps} 次`, sub: `${activeCycles} clk`, tone: "ok" },
          ],
          metrics: [
            { k: "当前策略", v: activeName },
            { k: "主存总次数", v: `${activeMemOps} 次` },
            { k: "总周期数", v: `${activeCycles} clk` },
            { k: "多核一致性难度", v: policy === "wb_wa" ? "高 (需 MESI)" : "低 (写直达)" },
          ],
          invariant: `主存访问总次数 = 调块次数 + 写穿透次数 + 脏块回写次数`,
        },
      },
    ];
  },
});

const CO_LAB_17 = finalizeLab({
  id: "co-lab-17",
  title: "虚拟存储地址变换与 TLB 快表查表机制",
  subject: "CO",
  family: "cache-vm",
  difficulty: "虚存核心 #17",
  examLinkLabel: "408 必考 · 虚页号 VPN → 实页框号 PPN / 页内偏移不变 / TLB 快表加速",
  knowledgeId: "co.mem.vm_tlb",
  prerequisites: ["按字节编址", "全相联/组相联查找"],
  learningGoal:
    "调节页面大小、32 位虚拟地址与 TLB/页表命中情形，演练 VPN 到 PPN 的硬件地址变换、页内偏移直通拼接及三种路径的访存延迟。",
  zeroIntro: {
    terms: ["虚拟页号 VPN 与页框号 PPN", "页表（主存慢表）与页表基址寄存器 PTBR", "TLB（页表高速缓存/快表）"],
    prereq: "记得 4 KB = 2^12 B（12 位页内偏移）、8 KB = 2^13 B（13 位页内偏移）。",
    whyUse: "408 虚存大题起步第一问几乎总是：拆分 32 位虚地址的 VPN 与偏移，并判断 TLB 命中/缺失各访问几次主存！",
  },
  summaryKid:
    "进程拿着假门牌（虚地址）找房间：房间尾号（页内偏移）根本不用换，只需把楼栋号（VPN）交给随身小本本 TLB 查出真楼号（PPN），一拼接就是物理地址！",
  summaryFormal:
    "将 32 位虚拟地址拆分为高 (32-p) 位虚页号 VPN 与低 p 位页内偏移，经 TLB 相联查询或主存页表回退输出物理地址 PA = (PPN << p) | Offset。",
  controls: [
    {
      id: "pageKB",
      label: "页面大小",
      kind: "select",
      options: [
        { value: 4, label: "4 KB 页 (偏移 12 位)" },
        { value: 8, label: "8 KB 页 (偏移 13 位)" },
      ],
      defaultValue: 4,
    },
    {
      id: "vaddr",
      label: "32 位虚拟地址 VA",
      kind: "select",
      options: [
        { value: "0x00012345", label: "0x00012345" },
        { value: "0x0003A810", label: "0x0003A810" },
        { value: "0x0005F024", label: "0x0005F024" },
      ],
      defaultValue: "0x00012345",
    },
    {
      id: "scenario",
      label: "地址变换命中情形",
      kind: "select",
      options: [
        { value: "tlb_hit", label: "TLB 快表命中 (1次主存)" },
        { value: "tlb_miss", label: "TLB 缺失 · 慢表命中 (2次主存)" },
        { value: "page_fault", label: "缺页异常 (陷入 OS 读磁盘)" },
      ],
      defaultValue: "tlb_hit",
    },
  ],
  buildSteps(inputs): LessonStep[] {
    const pageKB = Number(inputs.pageKB ?? 4);
    const vaddrStr = String(inputs.vaddr ?? "0x00012345");
    const scenario = String(inputs.scenario ?? "tlb_hit");

    const offBits = pageKB === 4 ? 12 : 13;
    const vpnBits = 32 - offBits;
    const va = parseInt(vaddrStr, 16) >>> 0;
    const offMask = (1 << offBits) - 1;
    const offset = va & offMask;
    const vpn = va >>> offBits;
    const ppn = ((vpn * 7 + 5) & 0x3ff) >>> 0;
    const pa = ((ppn << offBits) | offset) >>> 0;

    const memVisits = scenario === "tlb_hit" ? 1 : scenario === "tlb_miss" ? 2 : 0;
    const latText =
      scenario === "tlb_hit"
        ? "102 ns (TLB 2ns + 主存数据 100ns)"
        : scenario === "tlb_miss"
          ? "202 ns (TLB 2ns + 查页表 100ns + 数据 100ns)"
          : "≈ 10,000,000 ns (10 ms 磁盘调页!)";

    const vpnHex = toHex(vpn, 5);
    const ppnHex = toHex(ppn, 3);
    const offHex = toHex(offset, 4);
    const paHex = toHex(pa, 8);
    const wrongPa = toHex(((ppn << offBits) | ((offset + 16) & offMask)) >>> 0, 8);

    return [
      {
        id: "co17-s0",
        index: 0,
        operatorCall: `mmu.splitVA(va=${vaddrStr}, pageKB=${pageKB})`,
        focusLabel: `${pageKB}KB 页下低 ${offBits} 位为页内偏移 ${offHex}，高 ${vpnBits} 位为虚页号 VPN = ${vpnHex}`,
        focusIds: ["va-split"],
        kidAction: `拿到 32 位虚拟地址 ${vaddrStr}：因为一页有 ${pageKB}KB（2^${offBits} 字节），最右边 ${offBits} 位就是房号偏移 ${offHex}，左边 ${vpnBits} 位就是虚页号 ${vpnHex}！`,
        kidWhy: `房号偏移 ${offHex} 在虚地址和物理地址里原封不动直通到底，MMU 只需翻译左边那一段虚页号！`,
        formalAction: `页面大小 = ${pageKB}KB = 2^${offBits}B → Offset 占 ${offBits} 位（${offHex}），VPN 占 32 - ${offBits} = ${vpnBits} 位（${vpnHex}，十进制 ${vpn}）。`,
        formalWhy: `增大页面（4KB→8KB）会减小页表项总数、扩大 TLB 覆盖内存范围（TLB Reach），但会增大页内碎片。`,
        analogyBoundary: {
          whereItBreaks: "地址变换时绝对不要改动低位页内偏移！",
          examTruth: `无论采用几级页表或 TLB，物理地址的低 ${offBits} 位永远严格等于虚拟地址的低 ${offBits} 位 (${offHex})！`,
        },
        sceneState: {
          headline: `步骤 1 · 32 位虚拟地址拆分（${pageKB} KB 页面）`,
          formula: `VA = ${vaddrStr}  →  VPN(${vpnBits}b) = ${vpnHex}  |  Offset(${offBits}b) = ${offHex}`,
          flow: [
            { id: "v-full", label: `虚拟地址 VA`, sub: vaddrStr, tone: "normal" },
            { id: "v-vpn", label: `虚页号 VPN (${vpnBits}b)`, sub: `${vpnHex} (需查表)`, tone: "accent" },
            { id: "v-off", label: `页内偏移 (${offBits}b)`, sub: `${offHex} (直通不变)`, tone: "ok" },
          ],
          metrics: [
            { k: "页面大小", v: `${pageKB} KB (2^${offBits}B)` },
            { k: "VPN 位宽/值", v: `${vpnBits}b / ${vpnHex}` },
            { k: "偏移位宽/值", v: `${offBits}b / ${offHex}` },
            { k: "页表最大项数", v: `2^${vpnBits} 项` },
          ],
          invariant: `物理页内偏移 ≡ 虚拟页内偏移 (${offHex}) · 仅高位页号参与映射`,
        },
      },
      {
        id: "co17-s1",
        index: 1,
        operatorCall: `mmu.lookupTLB(vpn=${vpnHex}, scenario="${scenario}")`,
        focusLabel:
          scenario === "tlb_hit"
            ? `TLB 快表并行命中！免查主存页表，瞬间返回 PPN = ${ppnHex}`
            : scenario === "tlb_miss"
              ? `TLB 缺失！MMU 访问主存慢表读 PTE（Valid=1），取回 PPN = ${ppnHex} 并回填 TLB`
              : `TLB 缺失且主存页表 Valid=0 → 触发缺页异常（Page Fault），陷入操作系统！`,
        focusIds: ["tlb-lookup"],
        kidAction:
          scenario === "tlb_hit"
            ? `MMU 先翻随身小本本 TLB——太棒了，第 1 秒就查到 VPN ${vpnHex} 对应实页框 ${ppnHex}，直接去主存取数据！`
            : scenario === "tlb_miss"
              ? `小本本 TLB 里没记这页！MMU 只好先跑一趟主存查大账本（页表）找到 ${ppnHex}，抄进小本本，再跑第 2 趟主存取真正数据！`
              : `大账本里写着“有效位 V=0（不在内存里）”！CPU 立刻暂停当前指令，请操作系统去慢吞吞的硬盘把这页搬进来！`,
        kidWhy: `TLB 命中只要跑 1 趟主存；TLB 缺失但页在内存要跑 2 趟主存；缺页要读磁盘，慢出好几个数量级！`,
        formalAction: `查表流程（${scenario}）：${scenario === "tlb_hit" ? `TLB 相联匹配 VPN=${vpnHex} 成功，直接输出 PPN=${ppnHex}，跳过主存页表，总耗时 ${latText}。` : scenario === "tlb_miss" ? `TLB 缺失 → 由 PTBR + VPN×4 定位主存页表项（第 1 次主存访存），得 Valid=1, PPN=${ppnHex} 并更新 TLB → 拼物理地址访数据（第 2 次主存访存）。` : `TLB 缺失 → 查主存页表发现 Valid=0 → 硬件触发缺页内中断（故障 Fault）→ OS 调度磁盘调页并更新页表后重新执行原指令。`}`,
        formalWhy: `缺页属于「故障（Fault）」型异常（而非陷阱或终止），异常处理完成后返回到**触发缺页的同一条指令**重新执行！`,
        analogyBoundary: null,
        sceneState: {
          headline: `步骤 2 · TLB 快表与主存页表分级查询路径`,
          formula: `状态 = ${scenario === "tlb_hit" ? "TLB命中" : scenario === "tlb_miss" ? "TLB缺失·页表命中" : "缺页异常"}  |  耗时 = ${latText}`,
          flow: [
            { id: "t-tlb", label: "查 TLB 快表", sub: scenario === "tlb_hit" ? "命中! (2ns)" : "缺失!", tone: scenario === "tlb_hit" ? "ok" : "alert" },
            {
              id: "t-pt",
              label: "查主存页表",
              sub: scenario === "tlb_hit" ? "跳过 (省100ns)" : scenario === "tlb_miss" ? "V=1 命中 (100ns)" : "V=0 缺页!",
              tone: scenario === "tlb_hit" ? "normal" : scenario === "tlb_miss" ? "accent" : "alert",
            },
            {
              id: "t-pa",
              label: scenario === "page_fault" ? "OS 磁盘调页" : `拼接 PA`,
              sub: scenario === "page_fault" ? "≈10ms 后重执" : paHex,
              tone: scenario === "page_fault" ? "alert" : "ok",
            },
          ],
          metrics: [
            { k: "VPN → PPN", v: scenario === "page_fault" ? `${vpnHex} → 缺页` : `${vpnHex} → ${ppnHex}` },
            { k: "物理地址 PA", v: scenario === "page_fault" ? "调页后分配" : paHex },
            { k: "单级页表主存次数", v: scenario === "page_fault" ? "查表+磁盘IO" : `${memVisits} 次` },
            { k: "缺页异常类型", v: "Fault (重执本指令)" },
          ],
          invariant: `TLB 本质是页表的局部高速缓存 · 进程上下文切换时需冲刷或带 ASID 隔离`,
        },
      },
      {
        id: "co17-s2",
        index: 2,
        operatorCall: `mmu.buildPA(ppn=${ppnHex}, offset=${offHex}, pa=${paHex})`,
        focusLabel: `高位 PPN(${ppnHex}) 拼接低位不变偏移(${offHex}) → 最终物理地址 ${paHex}`,
        focusIds: ["pa-build"],
        kidAction: `把查出来的真楼号 ${ppnHex} 和原封不动的房号 ${offHex} 拼在一起，得出唯一物理地址 ${paHex}！`,
        kidWhy: `考试时如果给 4KB 页面（12位偏移），直接抄虚拟地址最后 3 位十六进制数字就是物理地址最后 3 位，1 秒秒杀！`,
        formalAction: `物理地址合成：PA = (PPN << ${offBits}) | Offset = (${ppnHex} << ${offBits}) | ${offHex} = ${paHex}。`,
        formalWhy: `注意 4KB 页面正好占 3 个十六进制位（12 bit），故 PA 与 VA 的低 3 位十六进制必然完全一致；8KB 页面占 13 bit，低 3 位十六进制与第 4 位的最低 1 bit 保持不变！`,
        analogyBoundary: null,
        prompt: {
          question: `页面大小 ${pageKB}KB，虚地址 ${vaddrStr} 经地址变换查得物理页框号 PPN = ${ppnHex}，拼接后的物理地址 PA 是？`,
          ungraded: true,
          choices: [
            {
              id: "c-ok",
              label: `${paHex}（保留低 ${offBits} 位偏移 ${offHex}）`,
              isCorrect: true,
              feedback: `非常精准！(${ppnHex} << ${offBits}) | ${offHex} = ${paHex}，页内偏移一比特不变！`,
            },
            {
              id: "c-bad",
              label: `${wrongPa}`,
              isCorrect: false,
              feedback: `核对低 ${offBits} 位页内偏移：VA=${vaddrStr} 的页内偏移是 ${offHex}，变换时绝不会改变哦！`,
            },
          ],
        },
        sceneState: {
          headline: `步骤 3 · 物理地址拼接核验（PA = ${paHex}）`,
          formula: `PA = (${ppnHex} << ${offBits}) | ${offHex} = ${paHex}`,
          cells: [
            { label: "原虚拟地址 VA", value: vaddrStr, sub: `VPN=${vpnHex}`, tone: "normal" },
            { label: "查得页框 PPN", value: ppnHex, sub: `替换高位`, tone: "accent" },
            { label: `不变偏移(${offBits}b)`, value: offHex, sub: "直接拼接", tone: "ok" },
            { label: "物理地址 PA", value: paHex, sub: "送往 Cache/主存", tone: "active" },
          ],
          metrics: [
            { k: "物理地址 PA", v: paHex },
            { k: "页内偏移一致性", v: `${offHex} === ${offHex} ✓` },
            { k: "TLB命中主存次数", v: "1 次 (免查慢表)" },
            { k: "TLB缺失主存次数", v: "2 次 (单级页表)" },
          ],
          invariant: `对任意 ${pageKB}KB 页面变换：(PA & ${toHex(offMask, 4)}) === (VA & ${toHex(offMask, 4)})`,
        },
      },
    ];
  },
});

const CO_LAB_18 = finalizeLab({
  id: "co-lab-18",
  title: "二级页表 + TLB + Cache 联合访存全流程",
  subject: "CO",
  family: "cache-vm",
  difficulty: "408 压轴综合 #18",
  examLinkLabel: "408 压轴高频 · 缺页必不中 TLB/Cache / 二级页表 10+10+12 / 主存访问次数 0~3",
  knowledgeId: "co.mem.vm_cache_full",
  prerequisites: ["TLB 查表", "Cache 映射", "二级页表"],
  learningGoal:
    "自由组合页在主存/缺页、TLB 命中/缺失与 Cache 命中/缺失 8 种状态，一眼识破逻辑不可能组合，并精准核算合法路径的 0~3 次主存访问。",
  zeroIntro: {
    terms: ["二级页表（10b页目录 + 10b页表 + 12b偏移）", "TLB / 页表 / Cache 三者包含逻辑", "主存访问次数（0/1/2/3）"],
    prereq: "把「TLB、页表、Cache」三块拼图连成一条从 CPU 到硬盘的完整公路。",
    whyUse: "408 真题反复考的经典选择题：「在虚拟存储 + Cache 系统中，下列哪种命中/缺失组合不可能发生？」以及二级页表全路径访问几次主存！",
  },
  summaryKid:
    "先把虚页翻成实页（先问快表 TLB，没有就查主存两级大账本），拿到物理门牌号后再去 Cache 快递柜拿包裹！如果书根本没进内存（缺页），快表和快递柜里绝不可能有它！",
  summaryFormal:
    "建立 32 位二级页表（10+10+12）+ TLB + 物理地址 Cache 全链路状态机，严格校验三者布尔可行域并计算精确主存访问次数。",
  controls: [
    {
      id: "pageState",
      label: "页表状态 (Page)",
      kind: "select",
      options: [
        { value: "present", label: "页在主存 (Valid = 1)" },
        { value: "fault", label: "缺页异常 (Valid = 0)" },
      ],
      defaultValue: "present",
    },
    {
      id: "tlbState",
      label: "快表状态 (TLB)",
      kind: "select",
      options: [
        { value: "hit", label: "TLB 命中" },
        { value: "miss", label: "TLB 缺失" },
      ],
      defaultValue: "miss",
    },
    {
      id: "cacheState",
      label: "高速缓存状态 (Cache)",
      kind: "select",
      options: [
        { value: "hit", label: "Cache 命中" },
        { value: "miss", label: "Cache 缺失" },
      ],
      defaultValue: "hit",
    },
  ],
  buildSteps(inputs): LessonStep[] {
    const page = String(inputs.pageState ?? "present");
    const tlb = String(inputs.tlbState ?? "miss");
    const cache = String(inputs.cacheState ?? "hit");

    const isFault = page === "fault";
    const tlbHit = tlb === "hit";
    const cacheHit = cache === "hit";
    const impossible = isFault && (tlbHit || cacheHit);

    let memCount = 0;
    let routeDesc = "";
    if (impossible) {
      memCount = -1;
      routeDesc = "逻辑矛盾！缺页时页面不在主存，TLB 与 Cache 绝不可能命中";
    } else if (isFault) {
      memCount = 2; // L1 + L2 page table lookups detect Valid=0, then disk I/O
      routeDesc = "TLB缺失 → 查主存 L1/L2 页表(2次主存) 发现 V=0 → 触发缺页调盘";
    } else if (tlbHit && cacheHit) {
      memCount = 0;
      routeDesc = "TLB 命中得 PA → Cache 命中直接返回数据（0 次访问主存！）";
    } else if (tlbHit && !cacheHit) {
      memCount = 1;
      routeDesc = "TLB 命中得 PA → Cache 缺失 → 访问主存调块（1 次主存）";
    } else if (!tlbHit && cacheHit) {
      memCount = 2;
      routeDesc = "TLB 缺失 → 查 L1 页目录 + L2 页表（2 次主存）→ Cache 居然命中！（无第3次主存）";
    } else {
      memCount = 3;
      routeDesc = "TLB 缺失 → 查 L1 + L2 页表（2 次主存）→ Cache 缺失 → 读主存数据（共 3 次主存）";
    }

    const totalNs =
      impossible ? "非法组合" : isFault ? "> 10 ms (磁盘IO)" : `${1 + (tlbHit ? 0 : 200) + 2 + (cacheHit ? 0 : 100)} ns`;

    const comboLabel = `Page=${isFault ? "缺页" : "命中"}, TLB=${tlbHit ? "命中" : "缺失"}, Cache=${cacheHit ? "命中" : "缺失"}`;
    const answerLabel = impossible
      ? "不可能发生（违背包含关系）"
      : isFault
        ? "合法组合：查二级页表发现缺页后陷入 OS 调盘"
        : `合法组合：访问主存 ${memCount} 次`;
    const distractorLabel = impossible
      ? "合法组合：访问主存 1 次"
      : isFault
        ? "不可能发生（缺页不能查页表）"
        : `合法组合：访问主存 ${(memCount + 1) % 4} 次`;

    return [
      {
        id: "co18-s0",
        index: 0,
        operatorCall: `vmCache.validate(page="${page}", tlb="${tlb}", cache="${cache}")`,
        focusLabel: impossible
          ? `拦截非法状态！(${comboLabel}) 在物理上绝对不可能发生`
          : `状态合法性通过：${comboLabel}`,
        focusIds: ["feasibility"],
        kidAction: impossible
          ? `警报拉响！这本书压根还没搬进内存（缺页），怎么可能出现在随身小本本 TLB 或者内存快递柜 Cache 里？操作系统换出页面时早就把它们清空啦！`
          : `组合检查通过！只要页面乖乖住在主存里，TLB 和 Cache 各自独立，命中或缺失的 4 种搭配全都合法！`,
        kidWhy: `牢记包含链条：硬盘 ⊇ 主存页表 ⊇ Cache，且 主存页表 ⊇ TLB！父级都没货，子级必为空！`,
        formalAction: `三元状态 (${comboLabel}) 检验：${impossible ? "非法！当页表项 Valid=0（缺页）时，OS 在换出该页时必已冲刷对应 TLB 表项并使 Cache 中该页所有行失效，故 TLB 与 Cache 必双缺失！" : "合法！有效组合共有 5 种（页在主存时的 4 种 TLB×Cache 组合 + 三者全缺失的缺页组合）。"}`,
        formalWhy: `408 真题秒杀结论：8 种 (TLB, Page, Cache) 组合中，仅 5 种合法，其余 3 种（Page 缺失但 TLB 或 Cache 任一命中）绝不可能！`,
        analogyBoundary: {
          whereItBreaks: "最常见误区：以为「TLB 缺失时 Cache 也一定缺失」——大错特错！",
          examTruth: "TLB 存的是页表项映射，Cache 存的是数据块，二者容量与替换完全独立！完全可能「TLB 缺失，但查完页表拿到物理地址后 Cache 恰好命中」！",
        },
        sceneState: {
          headline: `步骤 1 · 三元状态可行域检验（${impossible ? "非法组合!" : "合法组合 ✓"}）`,
          formula: `${comboLabel}  →  ${impossible ? "物理不可能（8 种中非法 3 种之一）" : "属于 5 种合法访存路径之一"}`,
          cells: [
            { label: "页表 (主存)", value: isFault ? "缺失 (V=0)" : "命中 (V=1)", sub: "总父集", tone: isFault ? "alert" : "ok" },
            { label: "TLB 快表", value: tlbHit ? "命中" : "缺失", sub: "页表子集", tone: isFault && tlbHit ? "alert" : tlbHit ? "ok" : "accent" },
            { label: "物理 Cache", value: cacheHit ? "命中" : "缺失", sub: "主存子集", tone: isFault && cacheHit ? "alert" : cacheHit ? "ok" : "accent" },
            { label: "合法性判定", value: impossible ? "不可能!" : "合法 ✓", sub: "5 合法 / 3 非法", tone: impossible ? "alert" : "ok" },
          ],
          metrics: [
            { k: "全部 8 种组合", v: "5 合法 / 3 非法" },
            { k: "TLB缺 + Cache中", v: "完全合法!" },
            { k: "TLB中 + Cache缺", v: "完全合法!" },
            { k: "Page缺 + 任一中", v: "绝对不可能!" },
          ],
          invariant: `包含逻辑：TLB_Hit ⇒ Page_Hit 且 Cache_Hit ⇒ Page_Hit`,
        },
      },
      {
        id: "co18-s1",
        index: 1,
        operatorCall: `vmCache.walk2Level(tlbHit=${tlbHit}, cacheHit=${cacheHit})`,
        focusLabel: `32 位二级页表（10b 页目录 + 10b 二级页表 + 12b 偏移）→ 物理地址送 Cache`,
        focusIds: ["walk-2lvl"],
        kidAction: `如果 TLB 没命中，硬件就会按 10+10+12 切开虚地址：先查第 1 层“目录页”（主存第 1 趟），再查第 2 层“二级页表”（主存第 2 趟），拼出物理地址后再进 Cache 查 Tag！`,
        kidWhy: `二级页表把 4MB 连续大页表拆成按需分配的 4KB 小块，省下海量内存，代价是 TLB 缺失时要多跑 1 趟主存！`,
        formalAction: `地址分段：VA[31:22] 索引页目录（CR3/PDBR 指向，1024 项）→ VA[21:12] 索引二级页表（1024 项）→ 得 20 位 PPN 拼 VA[11:0] 成 32 位 PA → 送 Cache 拆 Tag|Index|Offset。当前路径：${routeDesc}。`,
        formalWhy: `在物理标记物理索引（PIPT）Cache 中，必须先完成 VA→PA 地址翻译，再拿着 PA 的高位去比对 Cache Tag。`,
        analogyBoundary: null,
        sceneState: {
          headline: `步骤 2 · 二级页表地址翻译 + Cache 访存流水`,
          formula: `VA = L1(10b) | L2(10b) | Off(12b)  →  PA = PPN(20b) | Off(12b)  →  Cache(Tag|Idx|BlkOff)`,
          flow: [
            { id: "vc-tlb", label: "1. 查 TLB", sub: tlbHit ? "命中 (0主存)" : "缺失", tone: impossible ? "alert" : tlbHit ? "ok" : "accent" },
            { id: "vc-l1", label: "2. L1+L2 页表", sub: tlbHit ? "跳过" : "主存 × 2", tone: impossible ? "alert" : tlbHit ? "normal" : "active" },
            { id: "vc-ca", label: "3. 查 Cache", sub: isFault ? "缺页中断" : cacheHit ? "命中 (0主存)" : "缺失 (主存×1)", tone: impossible || isFault ? "alert" : cacheHit ? "ok" : "accent" },
            { id: "vc-end", label: "4. 结算主存", sub: impossible ? "非法!" : isFault ? "调盘" : `共 ${memCount} 次主存`, tone: impossible ? "alert" : "ok" },
          ],
          metrics: [
            { k: "L1 页目录位宽", v: "10 bit (1024项)" },
            { k: "L2 页表位宽", v: "10 bit (1024项)" },
            { k: "主存访问次数", v: impossible ? "非法" : `${memCount} 次${isFault ? "+磁盘" : ""}` },
            { k: "估算访存延迟", v: totalNs },
          ],
          invariant: `二级页表下，TLB 缺失查表固定消耗 2 次主存访问（L1 目录 + L2 页表）`,
        },
      },
      {
        id: "co18-s2",
        index: 2,
        operatorCall: `vmCache.quiz(impossible=${impossible}, memCount=${memCount})`,
        focusLabel: `全链路结论：${answerLabel}`,
        focusIds: ["vc-quiz"],
        kidAction: `快算主存次数的懒人公式：TLB 缺失加 2 趟（二级页表），Cache 缺失加 1 趟（读数据），前提是先检查没发生“缺页却命中”的穿帮剧情！`,
        kidWhy: `所以最好情况下（TLB中+Cache中）主存访问次数是惊人的 0 次！最坏不缺页（TLB缺+Cache缺）是 2 + 1 = 3 次！`,
        formalAction: `最终判定：${answerLabel}。全路径主存访问次数公式（不缺页）：M = (TLB缺失 ? 2 : 0) + (Cache缺失 ? 1 : 0) ∈ {0, 1, 2, 3}。`,
        formalWhy: `若为单级页表则 TLB 缺失仅加 1 次主存，范围 {0, 1, 2}；若为 k 级页表则 TLB 缺失加 k 次主存！`,
        analogyBoundary: null,
        prompt: {
          question: `在「二级页表 + TLB + Cache」系统中，当前组合「${comboLabel}」的合法性与主存访问次数判定是？`,
          ungraded: true,
          choices: [
            {
              id: "c-ok",
              label: answerLabel,
              isCorrect: true,
              feedback: `完全准确！${routeDesc}`,
            },
            {
              id: "c-bad",
              label: distractorLabel,
              isCorrect: false,
              feedback: `核对两点：①缺页时 TLB 与 Cache 绝不能命中；②不缺页时主存次数 = (TLB缺失?2:0) + (Cache缺失?1:0)！`,
            },
          ],
        },
        sceneState: {
          headline: `步骤 3 · 全部 5 种合法路径与 3 种非法路径速查`,
          formula: `当前判定：${answerLabel}  |  预估延迟：${totalNs}`,
          cells: [
            { label: "TLB中·Cache中", value: "0 次主存", sub: "最快 (~3ns)", tone: !isFault && tlbHit && cacheHit ? "ok" : "muted" },
            { label: "TLB中·Cache缺", value: "1 次主存", sub: "仅调数据块", tone: !isFault && tlbHit && !cacheHit ? "ok" : "muted" },
            { label: "TLB缺·Cache中", value: "2 次主存", sub: "仅查 L1+L2", tone: !isFault && !tlbHit && cacheHit ? "ok" : "muted" },
            { label: "TLB缺·Cache缺", value: "3 次主存", sub: "L1+L2+数据", tone: !isFault && !tlbHit && !cacheHit ? "ok" : "muted" },
          ],
          metrics: [
            { k: "当前状态组合", v: comboLabel },
            { k: "当前主存次数", v: impossible ? "不可能" : `${memCount} 次` },
            { k: "单级 vs 二级差", v: "TLB缺失少 1 次主存" },
            { k: "估算总延迟", v: totalNs },
          ],
          invariant: `不缺页主存访问数 M = 2·I(TLB_Miss) + I(Cache_Miss) ∈ {0,1,2,3}`,
        },
      },
    ];
  },
});

const CO_LAB_19 = finalizeLab({
  id: "co-lab-19",
  title: "二维数组行优先 vs 列优先遍历与 Cache 空间局部性",
  subject: "CO",
  family: "cache-vm",
  difficulty: "408 编程+组原 #19",
  examLinkLabel: "408 必考 · C 二维数组按行存放 / 步长与块长关系 / 行优先 vs 列优先命中率",
  knowledgeId: "co.mem.array_locality",
  prerequisites: ["二维数组内存布局", "直接映射 Cache"],
  learningGoal:
    "调节遍历顺序（行优先/列优先）、Cache 块大小与矩阵维度，完整模拟 N×N 个 int 元素的真实 Cache 命中率，量化空间局部性的巨大差距。",
  zeroIntro: {
    terms: ["空间局部性（刚访问的相邻元素很快被访问）", "C 语言按行优先存储", "步长 1 vs 步长 N 访问"],
    prereq: "C 语言里 int 占 4 字节，a[i][j] 的字节偏移是 (i × N + j) × 4。",
    whyUse: "408 至少考过 5 次真题：给出两段只差 i、j 循环嵌套顺序的 C 代码，让你精确计算它们在给定 Cache 下的命中率！",
  },
  summaryKid:
    "C 语言把二维表格一行接一行铺成一条长纸带：行优先像顺着纸带一口气读完整个快递盒（块），命中率超高；列优先每次都要跨过整整一行去跳读，快递盒刚拆开就被扔掉！",
  summaryFormal:
    "在 4 行直接映射 Cache 上逐元素模拟 int a[N][N] 的行优先与列优先访存流，精确计算两者的命中数、缺失数及空间局部性利用率。",
  controls: [
    {
      id: "order",
      label: "循环遍历顺序",
      kind: "select",
      options: [
        { value: "row", label: "行优先：for i → for j 访问 a[i][j]" },
        { value: "col", label: "列优先：for j → for i 访问 a[i][j]" },
      ],
      defaultValue: "row",
    },
    {
      id: "blockB",
      label: "Cache 块大小 (4行直接映射)",
      kind: "select",
      options: [
        { value: 16, label: "16 B (4 个 int/块)" },
        { value: 32, label: "32 B (8 个 int/块)" },
        { value: 64, label: "64 B (16 个 int/块)" },
      ],
      defaultValue: 32,
    },
    {
      id: "dimN",
      label: "矩阵维度 N×N",
      kind: "select",
      options: [
        { value: 8, label: "8 × 8 (共 64 个 int, 256B)" },
        { value: 16, label: "16 × 16 (共 256 个 int, 1024B)" },
      ],
      defaultValue: 8,
    },
  ],
  buildSteps(inputs): LessonStep[] {
    const order = String(inputs.order ?? "row");
    const blockB = Number(inputs.blockB ?? 32);
    const N = Number(inputs.dimN ?? 8);
    const cacheLines = 4;
    const intsPerBlock = blockB / 4;
    const totalElems = N * N;

    const simulate = (mode: "row" | "col") => {
      const tags = Array.from({ length: cacheLines }, () => -1);
      let hits = 0;
      let misses = 0;
      const first8: Array<{ elem: string; addr: number; blk: number; line: number; hit: boolean }> = [];
      for (let outer = 0; outer < N; outer++) {
        for (let inner = 0; inner < N; inner++) {
          const i = mode === "row" ? outer : inner;
          const j = mode === "row" ? inner : outer;
          const addr = (i * N + j) * 4;
          const blk = Math.floor(addr / blockB);
          const line = blk % cacheLines;
          const tag = Math.floor(blk / cacheLines);
          const hit = tags[line] === tag;
          if (hit) hits++;
          else {
            misses++;
            tags[line] = tag;
          }
          if (first8.length < 8) {
            first8.push({ elem: `a[${i}][${j}]`, addr, blk, line, hit });
          }
        }
      }
      return { hits, misses, rate: ((hits / totalElems) * 100).toFixed(1), first8 };
    };

    const rowRes = simulate("row");
    const colRes = simulate("col");
    const cur = order === "row" ? rowRes : colRes;
    const strideBytes = order === "row" ? 4 : N * 4;
    const cacheBytes = cacheLines * blockB;
    const matrixBytes = totalElems * 4;

    const wrongRate = order === "row" ? colRes.rate : rowRes.rate;
    const safeWrongRate = wrongRate === cur.rate ? "50.0" : wrongRate;

    return [
      {
        id: "co19-s0",
        index: 0,
        operatorCall: `locality.layout(N=${N}, blockB=${blockB}, order="${order}")`,
        focusLabel: `C 数组按行铺平：${order === "row" ? "行优先步长仅 4B（紧挨着读完同块）" : `列优先步长高达 ${strideBytes}B（跨行跳跃）`}`,
        focusIds: ["arr-layout"],
        kidAction: `每个 Cache 块一次搬进 ${intsPerBlock} 个连续的 int！${order === "row" ? `行优先按顺序读 a[0][0], a[0][1], a[0][2]…，搬 1 块白嫖后面 ${intsPerBlock - 1} 次命中！` : `列优先每读一个元素就跳过 ${N} 个 int（${strideBytes} 字节），刚搬进来的其余 ${intsPerBlock - 1} 个邻居还没用上就被扔掉了！`}`,
        kidWhy: `Cache 每次都是“整块搬运”，只有顺着内存连续方向访问，才能吃满空间局部性红利！`,
        formalAction: `int a[${N}][${N}] 按行优先线性存放，总大小 ${matrixBytes}B；4 行直接映射 Cache 容量 ${cacheBytes}B，每块含 ${intsPerBlock} 个 int。当前「${order === "row" ? "行优先" : "列优先"}」相邻访存字节步长 = ${strideBytes} B。`,
        formalWhy: `行优先访存理想命中率公式：(每块元素数 - 1) / 每块元素数 = (${intsPerBlock} - 1) / ${intsPerBlock} = ${(((intsPerBlock - 1) / intsPerBlock) * 100).toFixed(1)}%！`,
        analogyBoundary: {
          whereItBreaks: "并非所有列优先循环的命中率都一定是 0%！",
          examTruth: `当 Cache 总容量(${cacheBytes}B) ≥ 整个数组大小(${matrixBytes}B) 时（如 8×8 数组 256B 配 4×64B Cache），整张矩阵都能装进 Cache，列优先也能拿到高命中率！`,
        },
        sceneState: {
          headline: `步骤 1 · 前 8 次数组访存地址流与命中追踪（${order === "row" ? "行优先" : "列优先"}）`,
          formula: `Addr(a[i][j]) = (i×${N} + j)×4  |  当前步长 = ${strideBytes}B  |  每块 ${intsPerBlock} 个 int`,
          cells: cur.first8.map((e) => ({
            label: e.elem,
            value: e.hit ? "HIT" : "MISS",
            sub: `块${e.blk}·行${e.line}`,
            tone: e.hit ? "ok" : "alert",
          })),
          metrics: [
            { k: "相邻访存步长", v: `${strideBytes} B` },
            { k: "每块 int 个数", v: `${intsPerBlock} 个` },
            { k: "矩阵 / Cache 容量", v: `${matrixBytes}B / ${cacheBytes}B` },
            { k: "前 8 次命中数", v: `${cur.first8.filter((x) => x.hit).length} / 8` },
          ],
          invariant: `C 语言二维数组物理布局永远行优先 · 循环顺序决定实际访存步长`,
        },
      },
      {
        id: "co19-s1",
        index: 1,
        operatorCall: `locality.compare(rowRate=${rowRes.rate}%, colRate=${colRes.rate}%)`,
        focusLabel: `全矩阵 ${totalElems} 次访存实测：行优先 ${rowRes.rate}% vs 列优先 ${colRes.rate}%`,
        focusIds: ["arr-compare"],
        kidAction: `跑完整个 ${N}×${N} 矩阵（${totalElems} 次读写）：行优先命中 ${rowRes.hits} 次（${rowRes.rate}%），列优先命中 ${colRes.hits} 次（${colRes.rate}%）！仅仅交换两行 for 循环，性能可能相差十倍！`,
        kidWhy: `这就是为什么写高性能矩阵乘法和图像处理代码时，程序员死守“内层循环顺着内存走”的铁律！`,
        formalAction: `完整 ${totalElems} 次访存统计：行优先命中 ${rowRes.hits} / 缺失 ${rowRes.misses}（命中率 ${rowRes.rate}%）；列优先命中 ${colRes.hits} / 缺失 ${colRes.misses}（命中率 ${colRes.rate}%）。`,
        formalWhy: `当列步长 ${N * 4}B 导致列遍历在回访第 0 行下一列前已经冲刷完整个 ${cacheLines} 行 Cache 时，空间局部性完全失效，命中率骤降至 0%！`,
        analogyBoundary: null,
        prompt: {
          question: `4 行直接映射 Cache（块长 ${blockB}B）上遍历 int a[${N}][${N}]，当前「${order === "row" ? "行优先" : "列优先"}」循环的精确 Cache 命中率是？`,
          ungraded: true,
          choices: [
            {
              id: "c-ok",
              label: `${cur.rate}%（命中 ${cur.hits} / 总 ${totalElems}）`,
              isCorrect: true,
              feedback: `非常准确！${order === "row" ? `每块 ${intsPerBlock} 个 int 首元素缺失、后 ${intsPerBlock - 1} 个命中，共命中 ${cur.hits}/${totalElems} (${cur.rate}%)！` : `列遍历步长 ${N * 4}B，4 行 Cache 容量 ${cacheBytes}B，精确模拟得命中 ${cur.hits}/${totalElems} (${cur.rate}%)！`}`,
            },
            {
              id: "c-bad",
              label: `${safeWrongRate}%`,
              isCorrect: false,
              feedback: `注意区分行优先（步长 4B）和列优先（步长 ${N * 4}B），并对比矩阵大小 ${matrixBytes}B 与 Cache 容量 ${cacheBytes}B！`,
            },
          ],
        },
        sceneState: {
          headline: `步骤 2 · 行优先 vs 列优先完整命中率对比 (${N}×${N} 矩阵)`,
          formula: `行优先: ${rowRes.hits}/${totalElems} (${rowRes.rate}%)  vs  列优先: ${colRes.hits}/${totalElems} (${colRes.rate}%)`,
          bars: [
            { label: `行优先命中 ${rowRes.hits} (${rowRes.rate}%)`, start: 0, end: rowRes.hits, lane: 0, tone: "ok" },
            { label: `失 ${rowRes.misses}`, start: rowRes.hits, end: totalElems, lane: 0, tone: "alert" },
            { label: `列优先命中 ${colRes.hits} (${colRes.rate}%)`, start: 0, end: Math.max(1, colRes.hits), lane: 1, tone: colRes.hits > 0 ? "accent" : "alert" },
            ...(colRes.misses > 0
              ? [{ label: `列优先缺失 ${colRes.misses}`, start: Math.max(1, colRes.hits), end: totalElems, lane: 1, tone: "alert" as BoxTone }]
              : []),
          ],
          maxTime: totalElems,
          metrics: [
            { k: "行优先命中率", v: `${rowRes.rate}% (${rowRes.hits}/${totalElems})` },
            { k: "列优先命中率", v: `${colRes.rate}% (${colRes.hits}/${totalElems})` },
            { k: "当前选择命中数", v: `${cur.hits} 次` },
            { k: "当前选择缺失数", v: `${cur.misses} 次` },
          ],
          invariant: `行优先命中率 = (blockB/4 - 1) / (blockB/4) = ${rowRes.rate}%`,
        },
      },
      {
        id: "co19-s2",
        index: 2,
        operatorCall: `locality.optimize(blockB=${blockB}, N=${N})`,
        focusLabel: `工程优化：循环交换 (Loop Interchange) 与分块 (Cache Blocking)`,
        focusIds: ["arr-opt"],
        kidAction: `遇到矩阵转置或乘法这种“一个按行、一个按列”的难题怎么办？把大矩阵切成能塞进 Cache 的小方块（分块算法），就能两头都高命中！`,
        kidWhy: `分块让小块在被踢出 Cache 前反复被利用，同时吃满时间局部性和空间局部性！`,
        formalAction: `408 大题优化作答要点：①若算法语义允许（如求和、清零），直接交换内外层循环使内层索引沿最右维（列下标 j）递增；②若涉及矩阵乘/转置，采用分块（Tiling/Blocking）使子块工作集小于 Cache 容量。`,
        formalWhy: `单次数组元素访问时间 AMAT = HitTime + MissRate × MissPenalty，命中率从 ${colRes.rate}% 提升至 ${rowRes.rate}% 可直接将内存停顿降低数倍。`,
        analogyBoundary: null,
        sceneState: {
          headline: `步骤 3 · 局部性优化原则与 AMAT 收益评估`,
          formula: `AMAT = 1 + MissRate × 50  →  行优先 ${(1 + (rowRes.misses / totalElems) * 50).toFixed(1)}clk vs 列优先 ${(1 + (colRes.misses / totalElems) * 50).toFixed(1)}clk`,
          cells: [
            { label: "行优先 AMAT", value: `${(1 + (rowRes.misses / totalElems) * 50).toFixed(1)} clk`, sub: `缺失率 ${((rowRes.misses / totalElems) * 100).toFixed(1)}%`, tone: "ok" },
            { label: "列优先 AMAT", value: `${(1 + (colRes.misses / totalElems) * 50).toFixed(1)} clk`, sub: `缺失率 ${((colRes.misses / totalElems) * 100).toFixed(1)}%`, tone: colRes.misses > rowRes.misses ? "alert" : "ok" },
            { label: "循环交换法", value: "外 i 内 j", sub: "步长降为 4B", tone: "active" },
            { label: "矩阵分块法", value: "B×B 子块", sub: "适配 Cache 容量", tone: "accent" },
          ],
          metrics: [
            { k: "每块元素数", v: `${intsPerBlock} int` },
            { k: "行优先缺失率", v: `${((rowRes.misses / totalElems) * 100).toFixed(1)}%` },
            { k: "列优先缺失率", v: `${((colRes.misses / totalElems) * 100).toFixed(1)}%` },
            { k: "行/列速度比", v: `${((1 + (colRes.misses / totalElems) * 50) / (1 + (rowRes.misses / totalElems) * 50)).toFixed(2)}×` },
          ],
          invariant: `空间局部性最大化 ⇔ 内层循环步长最小化（贴合底层行优先存储）`,
        },
      },
    ];
  },
});

export const CO_LABS_BATCH: InteractiveLesson[] = [
  CO_LAB_02,
  CO_LAB_03,
  CO_LAB_04,
  CO_LAB_05,
  CO_LAB_06,
  CO_LAB_07,
  CO_LAB_08,
  CO_LAB_09,
  CO_LAB_10,
  CO_LAB_11,
  CO_LAB_12,
  CO_LAB_13,
  CO_LAB_14,
  CO_LAB_15,
  CO_LAB_16,
  CO_LAB_17,
  CO_LAB_18,
  CO_LAB_19,
];
