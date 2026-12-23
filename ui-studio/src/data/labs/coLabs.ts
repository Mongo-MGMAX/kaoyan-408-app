import type { InteractiveLesson, LessonStep } from "../../types/uiBridge";

function toBin8(n: number): string {
  return (n & 0xff).toString(2).padStart(8, "0");
}
function toHex(n: number, digits = 4): string {
  return "0x" + (n >>> 0).toString(16).toUpperCase().padStart(digits, "0");
}

/**
 * Batch 1 Hero CO Lab: 二进制与补码 → 字节编址与端序 → 直接/组相联 Cache 映射联动实验
 * Every parameter dynamically recomputes exact bits, addresses, Tag/Index/Offset, and prediction prompt!
 */
export const CO_BATCH1_LAB: InteractiveLesson = {
  id: "co-lab-twos-cache",
  title: "二进制补码 → 字节编址 → Cache 映射全链路",
  subject: "CO",
  family: "bits-memory",
  difficulty: "125+ 组原核心主线 #1",
  examLinkLabel: "组原首攻主线 · 覆盖补码溢出 / 小端字节编址 / 组相联 Cache",
  knowledgeId: "co.data.twos_comp",
  prerequisites: ["二进制权值", "十六进制换算"],
  learningGoal:
    "亲手调节带符号整数、大小端模式与访存地址，一条主线打通「数怎么存进字节 → 字节如何映射到 Cache 行」。",
  zeroIntro: {
    terms: ["补码（Two's Complement）", "按字节编址（Byte Addressing）", "标记 Tag / 组号 Index / 块内偏移 Offset"],
    prereq: "只需会十进制转二进制与 2 的幂次（2^5=32, 2^6=64）。",
    whyUse: "408 组原几乎每年第 13–17 题与第 43/44 综合大题都把补码、字节地址和 Cache 串在一起考！",
  },
  summaryKid:
    "把负数装进 8 个开关盒（补码），再按门牌号排进大仓库（字节编址），最后用快递柜编号瞬间找到它在哪一格（Cache）！",
  summaryFormal:
    "从 8 位补码模运算与符号扩展出发，经小端/大端字节编址定位，完成 32 位地址到组相联 Cache 的 Tag/Index/Offset 拆分。",
  controls: [
    { id: "val", label: "8 位带符号整数 x", kind: "range", min: -128, max: 127, step: 1, defaultValue: -19 },
    {
      id: "endian",
      label: "存储端序",
      kind: "select",
      options: [
        { value: "little", label: "小端 Little-Endian" },
        { value: "big", label: "大端 Big-Endian" },
      ],
      defaultValue: "little",
    },
    { id: "addr", label: "访存主存地址（十进制）", kind: "range", min: 0, max: 4092, step: 4, defaultValue: 320 },
    {
      id: "ways",
      label: "Cache 路数（总 64 行，块 32B）",
      kind: "select",
      options: [
        { value: 1, label: "直接映射 (1路·64组)" },
        { value: 2, label: "2 路组相联 (32组)" },
        { value: 4, label: "4 路组相联 (16组)" },
      ],
      defaultValue: 4,
    },
  ],
  buildSteps(inputs): LessonStep[] {
    const x = Number(inputs.val ?? -19);
    const endian = String(inputs.endian ?? "little");
    const addr = Number(inputs.addr ?? 320);
    const ways = Number(inputs.ways ?? 4);

    const b8 = toBin8(x);
    const hex8 = (x & 0xff).toString(16).toUpperCase().padStart(2, "0");
    const signBit = b8[0];
    const ext32Hex =
      (signBit === "1" ? "FFFFFF" : "000000") + hex8;
    const rawBytes = [
      ext32Hex.slice(0, 2),
      ext32Hex.slice(2, 4),
      ext32Hex.slice(4, 6),
      ext32Hex.slice(6, 8),
    ];
    const memBytes = endian === "little" ? [...rawBytes].reverse() : rawBytes;

    const blockSize = 32; // 2^5
    const blockExp = 5;
    const totalLines = 64;
    const sets = totalLines / ways;
    const setExp = Math.round(Math.log2(sets));
    const tagBits = 32 - setExp - blockExp;
    const offset = addr & (blockSize - 1);
    const blockNo = addr >>> blockExp;
    const setIdx = blockNo % sets;
    const tagVal = addr >>> (blockExp + setExp);

    const wrongSet = (setIdx + 1) % sets;
    const wrongTag = tagVal + 1;

    return [
      {
        id: "co-tc-s0",
        index: 0,
        operatorCall: `bits.twosComplement(${x}, width=8)`,
        focusLabel: `观察最高位符号权值 -128 与 8 位补码 ${b8}B（${hex8}H）`,
        focusIds: ["bit-7"],
        kidAction: `把数字 ${x} 放进 8 个小灯泡里：最左边那盏灯代表“欠了 128 颗糖”，右边 7 盏灯代表“还回多少糖”，拼起来恰好等于 ${x}！`,
        kidWhy: `最高位亮起（1）就表示 -128，加上后面 7 位的正数 ${(x & 0x7f)}，正好得到 ${signBit === "1" ? -128 + (x & 0x7f) : x & 0x7f}。`,
        formalAction: `8 位补码 [${x}]补 = ${b8}B = 0x${hex8}。符号位 b7=${signBit}（权值 -2^7），低 7 位无符号值 = ${x & 0x7f}。`,
        formalWhy: `补码满足模 2^8 同余，使加法器用同一套电路处理加减法；唯一编码 0（00000000B），多出 10000000B 表示 -128。`,
        analogyBoundary: null,
        sceneState: {
          headline: `步骤 1 · 8 位补码编码：x = ${x} → 0x${hex8}`,
          formula: `真值 = -b7×128 + Σ(b_i×2^i) = ${signBit === "1" ? `-128 + ${x & 0x7f}` : `${x & 0x7f}`} = ${x}`,
          cells: b8.split("").map((bit, i) => ({
            label: i === 0 ? "b7(-128)" : `b${7 - i}(+${1 << (7 - i)})`,
            value: bit,
            tone: i === 0 && bit === "1" ? "alert" : bit === "1" ? "active" : "muted",
          })),
          metrics: [
            { k: "十进制真值", v: String(x) },
            { k: "8位补码(Hex)", v: `0x${hex8}` },
            { k: "按无符号解释", v: String(x & 0xff) },
            { k: "32位符号扩展", v: `0x${ext32Hex}` },
          ],
          invariant: `8位补码范围 [-128, +127] · 位串 ${b8}B 唯一映射真值 ${x}`,
        },
      },
      {
        id: "co-tc-s1",
        index: 1,
        operatorCall: `mem.store32(base=${toHex(addr)}, val=0x${ext32Hex}, endian="${endian}")`,
        focusLabel: `32 位符号扩展后按「${endian === "little" ? "小端（低位存低址）" : "大端（高位存低址）"}」排入 4 个连续字节`,
        focusIds: ["byte-0"],
        kidAction: `把 32 位大数 0x${ext32Hex} 切成 4 节火车厢，按门牌号 ${toHex(addr)} ~ ${toHex(addr + 3)} 依次停进内存站台！`,
        kidWhy:
          endian === "little"
            ? `小端就像倒着挂车厢：尾巴最低字节 ${rawBytes[3]}H 停在最小门牌号 ${toHex(addr)}！`
            : `大端就像顺着写数字：脑袋最高字节 ${rawBytes[0]}H 停在最小门牌号 ${toHex(addr)}！`,
        formalAction: `按字节编址下 32 位 int 占 4 个连续地址（${toHex(addr)}..${toHex(addr + 3)}），${endian === "little" ? "小端序低有效字节 LSB 放低地址" : "大端序高有效字节 MSB 放低地址"}。`,
        formalWhy: `408 高频考点：指针按 char* 逐字节读取或反汇编读机器码时，必须依据端序判断低地址字节！`,
        analogyBoundary: {
          whereItBreaks: "端序只交换「字节与字节」的存放次序，绝不反转单个字节内部的 8 个比特顺序。",
          examTruth: `字节 ${hex8}H 内部仍是 ${b8}B，不会因为小端变成镜像比特串！`,
        },
        prompt: {
          question: `当前为${endian === "little" ? "小端" : "大端"}模式，写入 0x${ext32Hex} 到 ${toHex(addr)} 后，低地址 ${toHex(addr)} 单元存放的字节是？`,
          ungraded: true,
          choices: [
            {
              id: "c-ok",
              label: `0x${memBytes[0]}`,
              isCorrect: true,
              feedback: `准确！${endian === "little" ? "小端模式低字节存低址" : "大端模式高字节存低址"}，故 ${toHex(addr)} 存放 0x${memBytes[0]}。`,
            },
            {
              id: "c-bad",
              label: `0x${memBytes[3]}`,
              isCorrect: false,
              feedback: `那是高地址 ${toHex(addr + 3)} 处存放的字节哦，注意区分大小端方向，再点一次试试！`,
            },
          ],
        },
        sceneState: {
          headline: `步骤 2 · 按字节编址与端序存放（${endian === "little" ? "小端" : "大端"}）`,
          formula: `32位值 0x${ext32Hex} → 基址 ${toHex(addr)}（4B 对齐：${addr % 4 === 0 ? "是" : "否"}）`,
          cells: memBytes.map((b, i) => ({
            label: toHex(addr + i),
            value: `0x${b}`,
            sub: i === 0 ? "低地址" : i === 3 ? "高地址" : `偏移 +${i}`,
            tone: i === 0 ? "accent" : "active",
          })),
          metrics: [
            { k: "起始地址", v: toHex(addr) },
            { k: "低址字节", v: `0x${memBytes[0]}` },
            { k: "高址字节", v: `0x${memBytes[3]}` },
            { k: "边界对齐", v: addr % 4 === 0 ? "4B 已对齐" : "未对齐" },
          ],
          invariant: `4 字节连续地址空间无重叠 · 仅字节序重排，字节内 bit 序不变`,
        },
      },
      {
        id: "co-tc-s2",
        index: 2,
        operatorCall: `cache.map(addr=${toHex(addr)}, lines=64, block=32B, ways=${ways})`,
        focusLabel: `将 32 位地址切为 Tag(${tagBits}b) | Index(${setExp}b) | Offset(5b)，定位第 ${setIdx} 组`,
        focusIds: ["cache-set"],
        kidAction: `快递员拿门牌号 ${addr} 找快取快递柜：先除以每格 32 字节算出第 ${blockNo} 号包裹，再对 ${sets} 排柜子取余，一秒钟锁死第 ${setIdx} 排！`,
        kidWhy: `只要组数=${sets}，不管地址多大，同一个块号除以 ${sets} 的余数就是唯一排号（Index=${setIdx}），剩下高位写进门牌标签 Tag=${toHex(tagVal)}！`,
        formalAction: `64 行 ÷ ${ways} 路 = ${sets} 组（Index=${setExp} 位）；块长 32B（Offset=5 位）；Tag = 32 - ${setExp} - 5 = ${tagBits} 位。addr=${addr} → 块号=${blockNo} → 组号=${setIdx}，偏移=${offset}，Tag=${toHex(tagVal)}。`,
        formalWhy: `改大路数（${ways} 路）会让组数变少、Index 位数变短、Tag 位数同步增长，并需要 ${ways} 个并行标记比较器！`,
        analogyBoundary: null,
        prompt: {
          question: `当地址为 ${addr}、${ways} 路组相联（${sets} 组、块长 32B）时，它映射到的 Cache 组号与 Tag 分别是？`,
          ungraded: true,
          choices: [
            {
              id: "c-cache-ok",
              label: `组号 ${setIdx}，Tag ${toHex(tagVal)}`,
              isCorrect: true,
              feedback: `完全正确！(${addr} >> 5) % ${sets} = ${setIdx}，高 ${tagBits} 位 Tag = ${toHex(tagVal)}。`,
            },
            {
              id: "c-cache-bad",
              label: `组号 ${wrongSet}，Tag ${toHex(wrongTag)}`,
              isCorrect: false,
              feedback: `再算一下：先整除块长 32 得主存块号 ${blockNo}，再对组数 ${sets} 取余哦！`,
            },
          ],
        },
        sceneState: {
          headline: `步骤 3 · ${ways} 路组相联 Cache 地址切分与定位`,
          formula: `Tag(${tagBits}b)=${toHex(tagVal)} | Index(${setExp}b)=${setIdx} | Offset(5b)=${offset}`,
          flow: [
            { id: "f-addr", label: `物理地址 ${toHex(addr)}`, sub: `十进制 ${addr}`, tone: "normal" },
            { id: "f-tag", label: `Tag (${tagBits}位)`, sub: toHex(tagVal), tone: "accent" },
            { id: "f-idx", label: `组号 Index (${setExp}位)`, sub: `第 ${setIdx} 组 / 共 ${sets} 组`, tone: "active" },
            { id: "f-off", label: `块内偏移 (5位)`, sub: `+${offset} B / 32 B`, tone: "ok" },
          ],
          cells: Array.from({ length: ways }, (_, w) => ({
            label: `组 ${setIdx} · 第 ${w} 路`,
            value: w === 0 ? `V=1 Tag=${toHex(tagVal)}` : `V=0 空闲`,
            sub: w === 0 ? "并行比较命中/装入" : `比较器 #${w + 1}`,
            tone: w === 0 ? "ok" : "muted",
          })),
          metrics: [
            { k: "主存块号", v: String(blockNo) },
            { k: "映射组号", v: `${setIdx} (0..${sets - 1})` },
            { k: "并行比较器", v: `${ways} 个` },
            { k: "Tag 位宽", v: `${tagBits} bit` },
          ],
          invariant: `Tag(${tagBits}) + Index(${setExp}) + Offset(5) = 32 bit · 总行数 ${sets}×${ways}=${totalLines}`,
        },
      },
    ];
  },
  steps: [],
};

CO_BATCH1_LAB.steps = CO_BATCH1_LAB.buildSteps!({
  val: -19,
  endian: "little",
  addr: 320,
  ways: 4,
});

export const CO_LABS: InteractiveLesson[] = [CO_BATCH1_LAB];
