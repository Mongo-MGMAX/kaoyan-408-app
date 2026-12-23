import type { SubjectCode } from "../types/uiBridge";

export type VariantDifficulty = "base" | "exam" | "hard";

export interface SmartVariantQuestion {
  id: string;
  templateFamily: string;
  subject: SubjectCode;
  knowledgeId: string;
  topic: string;
  errorTag: string;
  prereqLessonId: string;
  difficulty: VariantDifficulty;
  stem: string;
  options: [string, string, string, string];
  key: 0 | 1 | 2 | 3;
  why: string;
  verifiedByCalculator: true;
}

export interface ExposureRecord {
  exposedIds: string[];
  variantTemplatesUsed: Record<string, number[]>;
  reservedPaperIds: string[];
}

const EXPOSURE_KEY = "408.exposure.v1";

export function readExposure(): ExposureRecord {
  try {
    const raw = JSON.parse(localStorage.getItem(EXPOSURE_KEY) || "null");
    if (raw && Array.isArray(raw.exposedIds)) {
      return {
        exposedIds: raw.exposedIds,
        variantTemplatesUsed: raw.variantTemplatesUsed || {},
        reservedPaperIds: Array.isArray(raw.reservedPaperIds) ? raw.reservedPaperIds : [],
      };
    }
  } catch {}
  return { exposedIds: [], variantTemplatesUsed: {}, reservedPaperIds: [] };
}

export function recordExposure(
  ids: string[],
  templateFamily?: string,
  seed?: number,
): ExposureRecord {
  const cur = readExposure();
  const set = new Set(cur.exposedIds);
  for (const id of ids) if (id) set.add(id);
  const used = { ...cur.variantTemplatesUsed };
  if (templateFamily && typeof seed === "number") {
    const list = new Set(used[templateFamily] || []);
    list.add(seed);
    used[templateFamily] = [...list].slice(-64);
  }
  const next: ExposureRecord = {
    exposedIds: [...set],
    variantTemplatesUsed: used,
    reservedPaperIds: cur.reservedPaperIds,
  };
  try {
    localStorage.setItem(EXPOSURE_KEY, JSON.stringify(next));
  } catch {}
  return next;
}

function packOptions(
  answer: string,
  distractors: string[],
  seed: number,
): { options: [string, string, string, string]; key: 0 | 1 | 2 | 3 } {
  const uniq = [answer];
  for (const d of distractors) {
    if (d && !uniq.includes(d)) uniq.push(d);
    if (uniq.length === 4) break;
  }
  let fallback = 1;
  while (uniq.length < 4) {
    const cand = `${answer} + ${fallback++}`;
    if (!uniq.includes(cand)) uniq.push(cand);
  }
  const key = (((seed % 4) + 4) % 4) as 0 | 1 | 2 | 3;
  const arr = [...uniq];
  if (key !== 0) {
    const tmp = arr[0];
    arr[0] = arr[key];
    arr[key] = tmp;
  }
  return { options: arr as [string, string, string, string], key };
}

export interface VariantTemplate {
  family: string;
  subject: SubjectCode;
  knowledgeId: string;
  topic: string;
  errorTag: string;
  prereqLessonId: string;
  difficulty: VariantDifficulty;
  generate: (seed: number) => SmartVariantQuestion;
}

export const VARIANT_TEMPLATES: VariantTemplate[] = [
  // ================= CO (Priority #1) =================
  {
    family: "co-twos-overflow",
    subject: "CO",
    knowledgeId: "co.data.twos_comp",
    topic: "CO · 补码与溢出",
    errorTag: "符号位溢出误判",
    prereqLessonId: "co-lab-twos-cache",
    difficulty: "exam",
    generate(seed) {
      const pairs: [number, number][] = [
        [75, 62],
        [-70, -65],
        [90, 50],
        [-80, -55],
        [100, 40],
        [-95, -45],
      ];
      const [a, b] = pairs[seed % pairs.length];
      const raw = a + b;
      const wrapped = ((raw + 128) % 256 + 256) % 256 - 128;
      const hex = (wrapped & 0xff).toString(16).toUpperCase().padStart(2, "0") + "H";
      const wrong1 = (((raw & 0xff) ^ 0x80) & 0xff).toString(16).toUpperCase().padStart(2, "0") + "H";
      const ans = `溢出，8 位补码截断结果为 ${hex}（真值 ${wrapped}）`;
      const { options, key } = packOptions(
        ans,
        [
          `未溢出，8 位补码结果为 ${hex}（真值 ${raw}）`,
          `溢出，8 位补码截断结果为 ${wrong1}（真值 ${wrapped}）`,
          `仅产生无符号进位 CF=1，有符号标志 OF=0`,
        ],
        seed,
      );
      return {
        id: `var:co-twos-overflow:${seed}`,
        templateFamily: "co-twos-overflow",
        subject: "CO",
        knowledgeId: "co.data.twos_comp",
        topic: "CO · 补码与溢出",
        errorTag: "符号位溢出误判",
        prereqLessonId: "co-lab-twos-cache",
        difficulty: "exam",
        stem: `在 8 位带符号补码加法器中计算 (${a}) + (${b})，下列关于结果与溢出标志 OF 的结论正确的是：`,
        options,
        key,
        why: `8 位补码表示范围为 [-128, +127]。(${a}) + (${b}) = ${raw} 超出范围，同号相加得异号，故 OF=1；模 256 截断后补码为 ${hex}，对应带符号真值 ${wrapped}。`,
        verifiedByCalculator: true,
      };
    },
  },
  {
    family: "co-endian-align",
    subject: "CO",
    knowledgeId: "co.mem.endian",
    topic: "CO · 字节编址与端序",
    errorTag: "大小端高低字节颠倒",
    prereqLessonId: "co-lab-twos-cache",
    difficulty: "base",
    generate(seed) {
      const vals = [0x12345678, 0x2048abcd, 0x3a5c7e91, 0x416283a4, 0x0f1e2d3c];
      const v = vals[seed % vals.length];
      const base = 0x1000 + (seed % 5) * 4;
      const offset = (seed % 4);
      const isLittle = seed % 2 === 0;
      const bytes = [
        (v >>> 24) & 0xff,
        (v >>> 16) & 0xff,
        (v >>> 8) & 0xff,
        v & 0xff,
      ];
      const stored = isLittle ? [...bytes].reverse() : bytes;
      const ansByte = stored[offset].toString(16).toUpperCase().padStart(2, "0") + "H";
      const d1 = bytes[offset].toString(16).toUpperCase().padStart(2, "0") + "H";
      const d2 = stored[(offset + 1) % 4].toString(16).toUpperCase().padStart(2, "0") + "H";
      const d3 = stored[(offset + 2) % 4].toString(16).toUpperCase().padStart(2, "0") + "H";
      const d4 = stored[(offset + 3) % 4].toString(16).toUpperCase().padStart(2, "0") + "H";
      const hexV = v.toString(16).toUpperCase().padStart(8, "0") + "H";
      const addrHex = (base + offset).toString(16).toUpperCase() + "H";
      const baseHex = base.toString(16).toUpperCase() + "H";
      const { options, key } = packOptions(ansByte, [d1, d2, d3, d4].filter((x) => x !== ansByte), seed);
      return {
        id: `var:co-endian-align:${seed}`,
        templateFamily: "co-endian-align",
        subject: "CO",
        knowledgeId: "co.mem.endian",
        topic: "CO · 字节编址与端序",
        errorTag: "大小端高低字节颠倒",
        prereqLessonId: "co-lab-twos-cache",
        difficulty: "base",
        stem: `某按字节编址的 32 位机采用${isLittle ? "小端（Little-Endian）" : "大端（Big-Endian）"}方式存储。若 32 位整数 ${hexV} 存放在起始地址 ${baseHex} 处，则地址 ${addrHex} 单元存放的字节值是：`,
        options,
        key,
        why: `${isLittle ? "小端模式低有效字节存低地址" : "大端模式高有效字节存低地址"}：从 ${baseHex} 起 4 个字节依次为 ${stored.map((b) => b.toString(16).toUpperCase().padStart(2, "0") + "H").join("、")}，故偏移 +${offset}（${addrHex}）处为 ${ansByte}。`,
        verifiedByCalculator: true,
      };
    },
  },
  {
    family: "co-cache-set-assoc",
    subject: "CO",
    knowledgeId: "co.mem.cache",
    topic: "CO · Cache",
    errorTag: "块内偏移与组号位数混淆",
    prereqLessonId: "co-lab-twos-cache",
    difficulty: "exam",
    generate(seed) {
      const waysList = [2, 4, 8];
      const ways = waysList[seed % waysList.length];
      const setsExp = 4 + (seed % 3); // 16, 32, 64 sets
      const sets = 1 << setsExp;
      const blockExp = 5 + (seed % 2); // 32B or 64B
      const blockSize = 1 << blockExp;
      const addr = 0x10000 + ((seed * 137 + 29) & 0xfff) * 4 + (seed % 19);
      const offset = addr & (blockSize - 1);
      const setIdx = (addr >>> blockExp) & (sets - 1);
      const tag = addr >>> (blockExp + setsExp);
      const ans = `组号 ${setIdx}，块内偏移 ${offset}，标记 0x${tag.toString(16).toUpperCase()}`;
      const wrongSet1 = `组号 ${(setIdx + 1) % sets}，块内偏移 ${offset}，标记 0x${tag.toString(16).toUpperCase()}`;
      const wrongSet2 = `组号 ${(addr >>> (blockExp - 1)) & (sets - 1)}，块内偏移 ${offset}，标记 0x${(tag >>> 1).toString(16).toUpperCase()}`;
      const wrongSet3 = `组号 ${setIdx}，块内偏移 ${(offset + 4) % blockSize}，标记 0x${(tag + 1).toString(16).toUpperCase()}`;
      const { options, key } = packOptions(ans, [wrongSet1, wrongSet2, wrongSet3], seed);
      return {
        id: `var:co-cache-set-assoc:${seed}`,
        templateFamily: "co-cache-set-assoc",
        subject: "CO",
        knowledgeId: "co.mem.cache",
        topic: "CO · Cache",
        errorTag: "块内偏移与组号位数混淆",
        prereqLessonId: "co-lab-twos-cache",
        difficulty: "exam",
        stem: `按字节编址主存配合 ${ways} 路组相联 Cache：共 ${sets} 组，每块 ${blockSize} B。主存字节地址 0x${addr.toString(16).toUpperCase()} 映射到的 Cache 组号、块内偏移与标记（十六进制）分别是：`,
        options,
        key,
        why: `块长 ${blockSize}=2^${blockExp} B → 块内偏移占低 ${blockExp} 位（${offset}）；组数 ${sets}=2^${setsExp} → 组号占接下来 ${setsExp} 位（(addr >> ${blockExp}) % ${sets} = ${setIdx}）；更高位为标记 0x${tag.toString(16).toUpperCase()}。注意路数影响标记数组总容量，但组号位数由“组数”而非“总行数”决定。`,
        verifiedByCalculator: true,
      };
    },
  },
  {
    family: "co-cache-tag-ram",
    subject: "CO",
    knowledgeId: "co.mem.cache_size",
    topic: "CO · Cache",
    errorTag: "遗漏有效位或脏位开销",
    prereqLessonId: "co-lab-twos-cache",
    difficulty: "hard",
    generate(seed) {
      const addrBits = 32;
      const blockExp = 5 + (seed % 2); // 32B / 64B
      const blockSize = 1 << blockExp;
      const ways = seed % 2 === 0 ? 4 : 2;
      const lines = 256 * (1 << (seed % 2)); // 256 or 512 lines
      const sets = lines / ways;
      const setBits = Math.log2(sets);
      const tagBits = addrBits - setBits - blockExp;
      const writeBack = seed % 2 === 0;
      const metaBitsPerLine = tagBits + 1 + (writeBack ? 1 : 0); // Tag + Valid (+ Dirty)
      const totalTagBits = metaBitsPerLine * lines;
      const totalDataBits = lines * blockSize * 8;
      const totalBits = totalTagBits + totalDataBits;
      const ans = `${totalBits} bit（标记阵列每行 ${metaBitsPerLine} bit）`;
      const { options, key } = packOptions(
        ans,
        [
          `${(metaBitsPerLine - 1) * lines + totalDataBits} bit（标记阵列每行 ${metaBitsPerLine - 1} bit）`,
          `${(metaBitsPerLine + 1) * lines + totalDataBits} bit（标记阵列每行 ${metaBitsPerLine + 1} bit）`,
          `${(tagBits - 1 + (writeBack ? 2 : 1)) * lines + totalDataBits} bit（按总行数计算组号位数）`,
        ],
        seed,
      );
      return {
        id: `var:co-cache-tag-ram:${seed}`,
        templateFamily: "co-cache-tag-ram",
        subject: "CO",
        knowledgeId: "co.mem.cache_size",
        topic: "CO · Cache",
        errorTag: "遗漏有效位或脏位开销",
        prereqLessonId: "co-lab-twos-cache",
        difficulty: "hard",
        stem: `32 位字节编址系统，${ways} 路组相联数据 Cache 共 ${lines} 行、块长 ${blockSize} B，采用${writeBack ? "回写法（Write-Back，含 1 位脏位）" : "全写法（Write-Through，无脏位）"}，每行含 1 位有效位，不计替换算法位。该 Cache 总容量（数据区+标记阵列）为：`,
        options,
        key,
        why: `组数=${lines}/${ways}=${sets}=2^${setBits}，块偏移=${blockExp} 位 → Tag=32-${setBits}-${blockExp}=${tagBits} 位。每行附加位=1(有效)${writeBack ? "+1(脏位)" : ""}，标记阵列每行 ${metaBitsPerLine} bit，总计 ${lines}×(${metaBitsPerLine}+${blockSize * 8})=${totalBits} bit。`,
        verifiedByCalculator: true,
      };
    },
  },
  {
    family: "co-pipeline-cpi",
    subject: "CO",
    knowledgeId: "co.cpu.pipeline",
    topic: "CO · 流水",
    errorTag: "Load-Use 停顿拍数漏算",
    prereqLessonId: "cpu-mux-datapath",
    difficulty: "exam",
    generate(seed) {
      const insts = 5 + (seed % 5); // 5..9 instructions
      const loadStalls = 1 + (seed % 2); // 1 or 2 load-use hazards
      const branchPenalty = 2;
      const hasBranch = seed % 2 === 1;
      const totalCycles = 5 + (insts - 1) + loadStalls + (hasBranch ? branchPenalty : 0);
      const ans = `${totalCycles} 个时钟周期`;
      const { options, key } = packOptions(
        ans,
        [
          `${5 + (insts - 1)} 个时钟周期`,
          `${totalCycles - 1} 个时钟周期`,
          `${totalCycles + 2} 个时钟周期`,
        ],
        seed,
      );
      return {
        id: `var:co-pipeline-cpi:${seed}`,
        templateFamily: "co-pipeline-cpi",
        subject: "CO",
        knowledgeId: "co.cpu.pipeline",
        topic: "CO · 流水",
        errorTag: "Load-Use 停顿拍数漏算",
        prereqLessonId: "cpu-mux-datapath",
        difficulty: "exam",
        stem: `支持 EX→EX、MEM→EX 完整转发的五级流水线（IF/ID/EX/MEM/WB）连续执行 ${insts} 条指令：其中包含 ${loadStalls} 次 Load-Use 数据冒险（每次停顿 1 拍）${hasBranch ? "，以及 1 次分支预测失败（冲刷 2 拍）" : "，无分支预测失败"}。共需多少个时钟周期完成全部指令？`,
        options,
        key,
        why: `无停顿基线为 5 + (${insts}-1) = ${5 + insts - 1} 拍；加上 ${loadStalls} 次 Load-Use 停顿（+ ${loadStalls} 拍）${hasBranch ? "与 1 次分支冲刷（+ 2 拍）" : ""}，共需 ${totalCycles} 拍。`,
        verifiedByCalculator: true,
      };
    },
  },
  {
    family: "co-dram-expand",
    subject: "CO",
    knowledgeId: "co.mem.expand",
    topic: "CO · 交叉编址",
    errorTag: "按字节与按字片数混淆",
    prereqLessonId: "co-lab-twos-cache",
    difficulty: "base",
    generate(seed) {
      const targetMB = [1, 2, 4][seed % 3];
      const busBits = seed % 2 === 0 ? 32 : 16;
      const chipK = 256;
      const chipBits = 8;
      const wordBytes = busBits / 8;
      const targetWords = (targetMB * 1024) / wordBytes; // in K words
      const wordMult = targetWords / chipK;
      const bitMult = busBits / chipBits;
      const totalChips = wordMult * bitMult;
      const ans = `${totalChips} 片（字扩展 ${wordMult} 组 × 位扩展 ${bitMult} 片）`;
      const { options, key } = packOptions(
        ans,
        [
          `${totalChips / 2} 片（仅按一半位宽计算）`,
          `${totalChips * 2} 片（重复计入字节宽度）`,
          `${wordMult + bitMult} 片（误将字位扩展相加）`,
        ],
        seed,
      );
      return {
        id: `var:co-dram-expand:${seed}`,
        templateFamily: "co-dram-expand",
        subject: "CO",
        knowledgeId: "co.mem.expand",
        topic: "CO · 交叉编址",
        errorTag: "按字节与按字片数混淆",
        prereqLessonId: "co-lab-twos-cache",
        difficulty: "base",
        stem: `用 256K × 8 bit 的 SRAM 芯片构成总容量 ${targetMB} MB、数据总线宽度 ${busBits} 位的主存系统，所需芯片总数为：`,
        options,
        key,
        why: `目标总容量 ${targetMB} MB = ${targetWords}K × ${busBits} bit。位扩展需 ${busBits}/${chipBits}=${bitMult} 片拼成一个主存字；字扩展需 ${targetWords}K/${chipK}K=${wordMult} 组；总计 ${wordMult}×${bitMult}=${totalChips} 片。`,
        verifiedByCalculator: true,
      };
    },
  },

  // ================= OS (Priority #2) =================
  {
    family: "os-srtf-turnaround",
    subject: "OS",
    knowledgeId: "os.sched.srtf",
    topic: "OS · 调度",
    errorTag: "抢占时刻剩余时间算错",
    prereqLessonId: "os-lab-sched-pv",
    difficulty: "exam",
    generate(seed) {
      const b1 = 6 + (seed % 3); // 6,7,8
      const b2 = 3 + (seed % 2); // 3,4
      const b3 = 2;
      // P1(0, b1), P2(2, b2), P3(3, b3)
      // Simulate exact SRTF tick-by-tick!
      const procs = [
        { id: "P1", arr: 0, rem: b1, done: 0 },
        { id: "P2", arr: 2, rem: b2, done: 0 },
        { id: "P3", arr: 3, rem: b3, done: 0 },
      ];
      let t = 0;
      let finished = 0;
      while (finished < 3) {
        const ready = procs.filter((p) => p.arr <= t && p.rem > 0).sort((x, y) => x.rem - y.rem || x.arr - y.arr);
        if (ready.length) {
          ready[0].rem--;
          t++;
          if (ready[0].rem === 0) {
            ready[0].done = t;
            finished++;
          }
        } else {
          t++;
        }
      }
      const sumT = procs.reduce((s, p) => s + (p.done - p.arr), 0);
      const ans = `${sumT} ms（平均 ${(sumT / 3).toFixed(2)} ms）`;
      const { options, key } = packOptions(
        ans,
        [
          `${sumT + 3} ms（平均 ${((sumT + 3) / 3).toFixed(2)} ms）`,
          `${sumT - 2} ms（平均 ${((sumT - 2) / 3).toFixed(2)} ms）`,
          `${sumT + 5} ms（平均 ${((sumT + 5) / 3).toFixed(2)} ms）`,
        ],
        seed,
      );
      return {
        id: `var:os-srtf-turnaround:${seed}`,
        templateFamily: "os-srtf-turnaround",
        subject: "OS",
        knowledgeId: "os.sched.srtf",
        topic: "OS · 调度",
        errorTag: "抢占时刻剩余时间算错",
        prereqLessonId: "os-lab-sched-pv",
        difficulty: "exam",
        stem: `单核 CPU 采用抢占式最短剩余时间优先（SRTF）调度，三进程（到达时刻, 服务时间）分别为 P1(0, ${b1}ms)、P2(2, ${b2}ms)、P3(3, ${b3}ms)。三进程周转时间之和及平均周转时间为：`,
        options,
        key,
        why: `按 1ms 步进模拟：P1 于 t=${procs[0].done} 完成（周转 ${procs[0].done - procs[0].arr}），P2 于 t=${procs[1].done} 完成（周转 ${procs[1].done - procs[1].arr}），P3 于 t=${procs[2].done} 完成（周转 ${procs[2].done - procs[2].arr}）。周转之和 = ${sumT} ms，均值 ${(sumT / 3).toFixed(2)} ms。`,
        verifiedByCalculator: true,
      };
    },
  },
  {
    family: "os-semaphore-queue",
    subject: "OS",
    knowledgeId: "os.sync.semaphore",
    topic: "OS · 同步",
    errorTag: "信号量负值含义混淆",
    prereqLessonId: "os-lab-sched-pv",
    difficulty: "base",
    generate(seed) {
      const init = 2 + (seed % 3); // 2, 3, 4
      const pOps = init + 3 + (seed % 4);
      const vOps = 1 + (seed % 2);
      const finalS = init - pOps + vOps;
      const blocked = finalS < 0 ? -finalS : 0;
      const ans = `信号量值 S = ${finalS}，当前阻塞队列中有 ${blocked} 个进程等待`;
      const { options, key } = packOptions(
        ans,
        [
          `信号量值 S = ${finalS}，当前阻塞队列中有 ${blocked + 1} 个进程等待`,
          `信号量值 S = ${Math.abs(finalS)}，表示仍有 ${Math.abs(finalS)} 个可用资源`,
          `信号量值 S = ${finalS + 1}，当前阻塞队列中有 ${Math.max(0, blocked - 1)} 个进程等待`,
        ],
        seed,
      );
      return {
        id: `var:os-semaphore-queue:${seed}`,
        templateFamily: "os-semaphore-queue",
        subject: "OS",
        knowledgeId: "os.sync.semaphore",
        topic: "OS · 同步",
        errorTag: "信号量负值含义混淆",
        prereqLessonId: "os-lab-sched-pv",
        difficulty: "base",
        stem: `记录型信号量 S 初值为 ${init}，在依次经历了 ${pOps} 次 P(S) 操作与 ${vOps} 次 V(S) 操作后，S 的当前值与阻塞队列状态为：`,
        options,
        key,
        why: `每次 P 减 1、每次 V 加 1：S = ${init} - ${pOps} + ${vOps} = ${finalS}。记录型信号量小于 0 时，其绝对值 |S| = ${blocked} 精确表示阻塞在该信号量队列上的进程数。`,
        verifiedByCalculator: true,
      };
    },
  },
  {
    family: "os-deadlock-pigeonhole",
    subject: "OS",
    knowledgeId: "os.deadlock.pigeonhole",
    topic: "OS · 同步",
    errorTag: "抽屉原理加 1 遗漏",
    prereqLessonId: "os-lab-sched-pv",
    difficulty: "base",
    generate(seed) {
      const n = 3 + (seed % 4); // 3..6 processes
      const k = 3 + ((seed >> 1) % 3); // each needs 3..5
      const minRes = n * (k - 1) + 1;
      const ans = `${minRes} 台`;
      const { options, key } = packOptions(
        ans,
        [`${n * (k - 1)} 台`, `${n * k} 台`, `${n * (k - 1) - 1} 台`],
        seed,
      );
      return {
        id: `var:os-deadlock-pigeonhole:${seed}`,
        templateFamily: "os-deadlock-pigeonhole",
        subject: "OS",
        knowledgeId: "os.deadlock.pigeonhole",
        topic: "OS · 同步",
        errorTag: "抽屉原理加 1 遗漏",
        prereqLessonId: "os-lab-sched-pv",
        difficulty: "base",
        stem: `系统中有 ${n} 个并发进程共享某类同类不可剥夺资源，每个进程最多需要 ${k} 台该资源才能完成并释放。为保证系统绝不发生死锁，系统至少应配备该类资源：`,
        options,
        key,
        why: `最坏情况每个进程恰好拿到 k-1=${k - 1} 台（共 ${n}×${k - 1}=${n * (k - 1)} 台）而全部卡死；只要再多 1 台（共 ${minRes} 台），至少有一个进程能凑齐 ${k} 台运行完并归还全部资源，彻底避免死锁。`,
        verifiedByCalculator: true,
      };
    },
  },
  {
    family: "os-tlb-eat",
    subject: "OS",
    knowledgeId: "os.mem.tlb_eat",
    topic: "OS · TLB",
    errorTag: "TLB 命中与缺失公式漏加 TLB 耗时",
    prereqLessonId: "os-lab-sched-pv",
    difficulty: "exam",
    generate(seed) {
      const tlb = 10 + (seed % 2) * 10; // 10 or 20 ns
      const mem = 100;
      const hitPct = [80, 85, 90, 95][seed % 4];
      const p = hitPct / 100;
      // Serial lookup (TLB first, then page table if miss):
      // hit: tlb + mem; miss: tlb + 2*mem
      const eat = Math.round((p * (tlb + mem) + (1 - p) * (tlb + 2 * mem)) * 10) / 10;
      const wrong1 = Math.round((p * mem + (1 - p) * (2 * mem)) * 10) / 10;
      const wrong2 = Math.round((p * (tlb + mem) + (1 - p) * (2 * mem)) * 10) / 10;
      const ans = `${eat} ns`;
      const { options, key } = packOptions(
        ans,
        [`${wrong1} ns`, `${wrong2} ns`, `${eat + tlb} ns`],
        seed,
      );
      return {
        id: `var:os-tlb-eat:${seed}`,
        templateFamily: "os-tlb-eat",
        subject: "OS",
        knowledgeId: "os.mem.tlb_eat",
        topic: "OS · TLB",
        errorTag: "TLB 命中与缺失公式漏加 TLB 耗时",
        prereqLessonId: "os-lab-sched-pv",
        difficulty: "exam",
        stem: `某单级分页系统无缺页，先查快表 TLB（耗时 ${tlb} ns），未命中再查主存页表（访存耗时 ${mem} ns）。若 TLB 命中率为 ${hitPct}%，则有效内存访问时间 EAT 为：`,
        options,
        key,
        why: `串联查询：命中耗时 ${tlb}+${mem}=${tlb + mem} ns；未命中需查 TLB + 查页表 + 访数据 = ${tlb}+2×${mem}=${tlb + 2 * mem} ns。EAT = ${p}×${tlb + mem} + ${(1 - p).toFixed(2)}×${tlb + 2 * mem} = ${eat} ns。`,
        verifiedByCalculator: true,
      };
    },
  },
  {
    family: "os-lru-faults",
    subject: "OS",
    knowledgeId: "os.vm.lru",
    topic: "OS · TLB",
    errorTag: "LRU 更新最近使用次序遗漏",
    prereqLessonId: "os-lab-sched-pv",
    difficulty: "exam",
    generate(seed) {
      const seqs = [
        [1, 2, 3, 2, 4, 1, 5, 2, 1, 2, 3, 4],
        [7, 0, 1, 2, 0, 3, 0, 4, 2, 3, 0, 3],
        [2, 3, 2, 1, 5, 2, 4, 5, 3, 2, 5, 2],
        [4, 3, 2, 1, 4, 3, 5, 4, 3, 2, 1, 5],
      ];
      const seq = seqs[seed % seqs.length];
      const cap = 3;
      const frames: number[] = [];
      let faults = 0;
      for (const p of seq) {
        const idx = frames.indexOf(p);
        if (idx >= 0) {
          frames.splice(idx, 1);
          frames.push(p);
        } else {
          faults++;
          if (frames.length === cap) frames.shift();
          frames.push(p);
        }
      }
      const ans = `${faults} 次`;
      const { options, key } = packOptions(
        ans,
        [`${faults - 1} 次`, `${faults + 1} 次`, `${faults - 2} 次`],
        seed,
      );
      return {
        id: `var:os-lru-faults:${seed}`,
        templateFamily: "os-lru-faults",
        subject: "OS",
        knowledgeId: "os.vm.lru",
        topic: "OS · TLB",
        errorTag: "LRU 更新最近使用次序遗漏",
        prereqLessonId: "os-lab-sched-pv",
        difficulty: "exam",
        stem: `进程分得 3 个初始为空的物理页框，页面访问串为 ${seq.join(", ")}。采用 LRU（最近最久未使用）置换算法，全程共发生多少次缺页（含初始装入）？`,
        options,
        key,
        why: `由独立 LRU 队列模拟器逐次核验：每次命中须将该页移至队尾（最新），缺页满框时淘汰队首（最久未用）。整串共缺页 ${faults} 次，最终驻留页框为 [${frames.join(", ")}]。`,
        verifiedByCalculator: true,
      };
    },
  },
  {
    family: "os-inode-block",
    subject: "OS",
    knowledgeId: "os.fs.inode",
    topic: "OS · inode",
    errorTag: "逻辑块从 0 编号分界算错",
    prereqLessonId: "os-lab-sched-pv",
    difficulty: "hard",
    generate(seed) {
      const blockSize = seed % 2 === 0 ? 4096 : 2048;
      const ptrBytes = 4;
      const direct = 10;
      const perIdx = blockSize / ptrBytes;
      const kindIdx = seed % 3;
      // 0: direct, 1: single indirect, 2: double indirect
      const logicalBlock =
        kindIdx === 0
          ? 7
          : kindIdx === 1
            ? direct + 15 + (seed % 20)
            : direct + perIdx + 12 + (seed % 30);
      const byteOffset = logicalBlock * blockSize + 123;
      const diskReads = kindIdx === 0 ? 1 : kindIdx === 1 ? 2 : 3;
      const zoneName =
        kindIdx === 0 ? "直接地址区" : kindIdx === 1 ? "一次间接索引区" : "二次间接索引区";
      const ans = `逻辑块 ${logicalBlock}（${zoneName}），inode 已在内存时需读盘 ${diskReads} 次`;
      const { options, key } = packOptions(
        ans,
        [
          `逻辑块 ${logicalBlock}（${zoneName}），inode 已在内存时需读盘 ${diskReads + 1} 次`,
          `逻辑块 ${logicalBlock + 1}（${zoneName}），inode 已在内存时需读盘 ${diskReads} 次`,
          `逻辑块 ${logicalBlock}（${kindIdx === 2 ? "一次间接索引区" : "二次间接索引区"}），需读盘 ${kindIdx === 2 ? 2 : 3} 次`,
        ],
        seed,
      );
      return {
        id: `var:os-inode-block:${seed}`,
        templateFamily: "os-inode-block",
        subject: "OS",
        knowledgeId: "os.fs.inode",
        topic: "OS · inode",
        errorTag: "逻辑块从 0 编号分界算错",
        prereqLessonId: "os-lab-sched-pv",
        difficulty: "hard",
        stem: `文件系统盘块长 ${blockSize} B，块号占 4 B。某文件 inode 含 ${direct} 个直接地址、1 个一次间接与 1 个二次间接地址，且 inode 已常驻内存。访问字节偏移 ${byteOffset} 对应的逻辑块号与最少读盘次数为：`,
        options,
        key,
        why: `逻辑块号 = floor(${byteOffset} / ${blockSize}) = ${logicalBlock}。直接区覆盖 0..${direct - 1}，一次间接覆盖 ${direct}..${direct + perIdx - 1}，之外进入二次间接区。故落在${zoneName}，含数据块共读盘 ${diskReads} 次。`,
        verifiedByCalculator: true,
      };
    },
  },

  // ================= DS =================
  {
    family: "ds-huffman-wpl",
    subject: "DS",
    knowledgeId: "ds.tree.huffman",
    topic: "DS · 哈夫曼",
    errorTag: "合并节点后未重新排序",
    prereqLessonId: "avl-delete",
    difficulty: "base",
    generate(seed) {
      const sets = [
        [2, 3, 5, 7, 11],
        [3, 4, 6, 8, 12],
        [2, 4, 5, 8, 9],
        [1, 3, 6, 7, 10, 14],
      ];
      const arr = [...sets[seed % sets.length]];
      const orig = [...arr];
      let wpl = 0;
      while (arr.length > 1) {
        arr.sort((a, b) => a - b);
        const s = arr.shift()! + arr.shift()!;
        wpl += s;
        arr.push(s);
      }
      const ans = `${wpl}`;
      const { options, key } = packOptions(
        ans,
        [`${wpl - 2}`, `${wpl + 3}`, `${wpl + 6}`],
        seed,
      );
      return {
        id: `var:ds-huffman-wpl:${seed}`,
        templateFamily: "ds-huffman-wpl",
        subject: "DS",
        knowledgeId: "ds.tree.huffman",
        topic: "DS · 哈夫曼",
        errorTag: "合并节点后未重新排序",
        prereqLessonId: "avl-delete",
        difficulty: "base",
        stem: `给定叶结点权值集合 {${orig.join(", ")}}，由它们构造的哈夫曼树的最小带权路径长度（WPL）为：`,
        options,
        key,
        why: `每次取最小两权值合并并放回优先队列，所有非叶结点权值之和即 WPL = ${wpl}。`,
        verifiedByCalculator: true,
      };
    },
  },
  {
    family: "ds-bsearch-depth",
    subject: "DS",
    knowledgeId: "ds.search.bsearch",
    topic: "DS · 顺序表",
    errorTag: "判定树高度取整方向错",
    prereqLessonId: "avl-delete",
    difficulty: "base",
    generate(seed) {
      const ns = [100, 255, 256, 511, 512, 1000];
      const n = ns[seed % ns.length];
      const maxCmp = Math.floor(Math.log2(n)) + 1;
      const ans = `${maxCmp} 次`;
      const { options, key } = packOptions(
        ans,
        [`${maxCmp - 1} 次`, `${maxCmp + 1} 次`, `${maxCmp + 2} 次`],
        seed,
      );
      return {
        id: `var:ds-bsearch-depth:${seed}`,
        templateFamily: "ds-bsearch-depth",
        subject: "DS",
        knowledgeId: "ds.search.bsearch",
        topic: "DS · 顺序表",
        errorTag: "判定树高度取整方向错",
        prereqLessonId: "avl-delete",
        difficulty: "base",
        stem: `对包含 ${n} 个关键字的有序顺序表进行折半查找，查找成功时最多需要比较的次数为：`,
        options,
        key,
        why: `折半查找判定树高度 h = floor(log2(${n})) + 1 = ${maxCmp}（等价于 ceil(log2(${n + 1}))），故成功时最多比较 ${maxCmp} 次。`,
        verifiedByCalculator: true,
      };
    },
  },

  // ================= CN =================
  {
    family: "cn-cidr-hosts",
    subject: "CN",
    knowledgeId: "cn.net.cidr",
    topic: "CN · 子网",
    errorTag: "忘记减网络号和广播地址",
    prereqLessonId: "tcp-loss-rto",
    difficulty: "base",
    generate(seed) {
      const prefix = 25 + (seed % 4); // /25, /26, /27, /28
      const hostBits = 32 - prefix;
      const block = 1 << hostBits;
      const usable = block - 2;
      const lastOctet = block + 5;
      const netLast = Math.floor(lastOctet / block) * block;
      const bcastLast = netLast + block - 1;
      const ans = `网络号 192.168.8.${netLast}，广播地址 192.168.8.${bcastLast}，可用主机 ${usable} 台`;
      const { options, key } = packOptions(
        ans,
        [
          `网络号 192.168.8.${netLast}，广播地址 192.168.8.${bcastLast}，可用主机 ${block} 台`,
          `网络号 192.168.8.0，广播地址 192.168.8.255，可用主机 ${usable} 台`,
          `网络号 192.168.8.${Math.max(0, netLast - block)}，广播地址 192.168.8.${bcastLast}，可用主机 ${usable} 台`,
        ],
        seed,
      );
      return {
        id: `var:cn-cidr-hosts:${seed}`,
        templateFamily: "cn-cidr-hosts",
        subject: "CN",
        knowledgeId: "cn.net.cidr",
        topic: "CN · 子网",
        errorTag: "忘记减网络号和广播地址",
        prereqLessonId: "tcp-loss-rto",
        difficulty: "base",
        stem: `主机 IP 为 192.168.8.${lastOctet}/${prefix}，该子网的网络号、直接广播地址与最多可分配主机数分别是：`,
        options,
        key,
        why: `主机位 ${hostBits} 位，子网步长 2^${hostBits}=${block}。${lastOctet} 落在 [${netLast}, ${bcastLast}] 区间，去掉全 0 与全 1 得可用主机 ${block}-2=${usable} 台。`,
        verifiedByCalculator: true,
      };
    },
  },
  {
    family: "cn-tcp-congestion",
    subject: "CN",
    knowledgeId: "cn.trans.congestion",
    topic: "CN · TCP",
    errorTag: "超时与 3 次冗余 ACK 混淆",
    prereqLessonId: "tcp-loss-rto",
    difficulty: "exam",
    generate(seed) {
      const cwnd = 12 + (seed % 5) * 2; // 12,14,16,18,20
      const isTimeout = seed % 2 === 0;
      const newSsthresh = Math.max(2, Math.floor(cwnd / 2));
      const newCwnd = isTimeout ? 1 : newSsthresh;
      const ans = `ssthresh = ${newSsthresh} MSS，cwnd = ${newCwnd} MSS`;
      const { options, key } = packOptions(
        ans,
        [
          `ssthresh = ${newSsthresh} MSS，cwnd = ${isTimeout ? newSsthresh : 1} MSS`,
          `ssthresh = ${cwnd} MSS，cwnd = ${newSsthresh} MSS`,
          `ssthresh = ${newSsthresh + 2} MSS，cwnd = ${newCwnd} MSS`,
        ],
        seed,
      );
      return {
        id: `var:cn-tcp-congestion:${seed}`,
        templateFamily: "cn-tcp-congestion",
        subject: "CN",
        knowledgeId: "cn.trans.congestion",
        topic: "CN · TCP",
        errorTag: "超时与 3 次冗余 ACK 混淆",
        prereqLessonId: "tcp-loss-rto",
        difficulty: "exam",
        stem: `TCP Reno 连接当前 cwnd = ${cwnd} MSS，此时发生「${isTimeout ? "重传计时器超时" : "收到 3 个冗余 ACK"}」。调整后的慢开始门限 ssthresh 与新拥塞窗口 cwnd 分别为：`,
        options,
        key,
        why: `两种丢包信号均将 ssthresh 设为 floor(${cwnd}/2)=${newSsthresh} MSS；区别在于「超时」将 cwnd 重置为 1 MSS 重新慢开始，「3 个冗余 ACK（快恢复）」将 cwnd 直接设为新 ssthresh=${newSsthresh} MSS 进入拥塞避免。`,
        verifiedByCalculator: true,
      };
    },
  },
];

/**
 * Generates an unseen smart variant tailored to topic / knowledgeId / errorTag,
 * checking exposure records to avoid repeating recently seen seeds.
 */
export function generateSmartVariant(params: {
  topic?: string;
  subject?: SubjectCode;
  knowledgeId?: string;
  daySeed: number;
  exposure?: ExposureRecord;
}): SmartVariantQuestion | null {
  const { topic = "", subject, knowledgeId, daySeed, exposure } = params;
  const pool = VARIANT_TEMPLATES.filter((t) => {
    if (knowledgeId && t.knowledgeId === knowledgeId) return true;
    if (topic && (t.topic === topic || topic.includes(t.topic.split(" · ")[1] || ""))) return true;
    return false;
  });
  const candidates =
    pool.length > 0
      ? pool
      : subject
        ? VARIANT_TEMPLATES.filter((t) => t.subject === subject)
        : VARIANT_TEMPLATES;
  if (candidates.length === 0) return null;

  const tpl = candidates[Math.abs(daySeed) % candidates.length];
  const used = new Set(exposure?.variantTemplatesUsed?.[tpl.family] || []);
  let seed = Math.abs(daySeed) % 31;
  for (let tries = 0; tries < 31; tries++) {
    if (!used.has(seed)) break;
    seed = (seed + 1) % 31;
  }
  return tpl.generate(seed);
}
