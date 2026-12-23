import type { MockPaperDoc, QuestionItem, SubjectCode } from "../types/uiBridge";
import { modes, type Item } from "./mock408";
import { challenges } from "./practical";
import { retry } from "./retry";
import { buildRubricSteps } from "./rubric";
import {
  generateSmartVariant,
  readExposure,
  recordExposure,
  type ExposureRecord,
} from "./smartVariants";

export const GRAD_THRESHOLD = 125;
export const GRAD_STREAK_TARGET = 3;

export interface Mode {
  id: string;
  title: string;
  minutes: number;
  items: Item[];
  reservedGraduation?: boolean;
  reviewed?: boolean;
  questionIds?: string[];
  kind?: "mock" | "year" | "algo";
}

export type Result = {
  id: string;
  start: number;
  end: number;
  scores: number[];
  pending: boolean;
  source?: "exam" | "paper" | "specialty" | "algo";
  usedHint?: boolean;
  viewedAnalysis?: boolean;
  leaked?: boolean;
  reviewed?: boolean;
  unseen?: boolean;
  includesSelfGrade?: boolean;
  questionIds?: string[];
};

export type TrackedResult = Result & {
  score: number;
  first: boolean;
  full: boolean;
  streak: number;
  eligibleForGrad: boolean;
  gradReason: string;
};

export type Task = {
  key: string;
  topic: string;
  q: Item;
  estMinutes?: number;
  prereqLabId?: string;
  errorTag?: string;
  templateFamily?: string;
};

export type Log = {
  key: string;
  topic: string;
  day: number;
  ok: boolean;
  source?: "sprint" | "paper" | "exam";
  errorTag?: string;
};

export const today = (d = new Date()) =>
  Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000;

export function readList<T>(key: string): T[] {
  try {
    const a = JSON.parse(localStorage.getItem("408.sprint." + key) || "[]");
    return Array.isArray(a) ? a : [];
  } catch {
    return [];
  }
}

export function save(key: string, a: unknown) {
  localStorage.setItem("408.sprint." + key, JSON.stringify(a));
}

export function record(r: Result) {
  const all = readList<Result>("history").filter(
    (x) => x.id !== r.id || x.start !== r.start,
  );
  save(
    "history",
    [...all, { includesSelfGrade: r.scores.length === 47, ...r }].sort(
      (a, b) => a.end - b.end,
    ),
  );
  if (r.questionIds?.length) {
    recordExposure(r.questionIds);
  }
}

/**
 * Syncs answers from PaperView / specialty practice into unified deduplicated sprint logs
 * and exposure ledger without duplicating same-day same-question entries.
 */
export function recordExternalPractice(params: {
  questionId: string;
  subject: SubjectCode;
  title: string;
  ok: boolean;
  day?: number;
  errorTag?: string;
}) {
  const day = params.day ?? today();
  const key = "bank:" + params.questionId;
  const topic = skill({
    sub: params.subject,
    topic: params.title,
    stem: "",
    points: 2,
    steps: [],
    lesson: "",
  });
  const logs = readList<Log>("log").filter(
    (l) => !(l.day === day && l.key === key),
  );
  logs.push({
    key,
    topic,
    day,
    ok: params.ok,
    source: "paper",
    errorTag: params.errorTag,
  });
  try {
    save("log", logs);
  } catch {}
  recordExposure([params.questionId]);
}

/**
 * Evaluates full exam graduation streak under the strict 125+ unseen exam rule:
 * - 3 consecutive DIFFERENT full papers (47 items, 150 pts)
 * - First-time independent sitting (`first`), >= 125/150 (`125` exact passes, `124` fails)
 * - Excludes pending/ungraded, hint-used, analysis-viewed, repeat, leaked, or unreviewed/disputed papers
 * - Valid eligible unseen paper scoring < 125 resets streak to 0
 * - Preserves all legacy records and recalculates streak against the 125 threshold
 */
export function track(history: Result[]): TrackedResult[] {
  const seenFull = new Set<string>();
  const exposedPrior = new Set<string>();
  let streak = 0;

  return history.map((r) => {
    const full = r.scores.length === 47;
    const first = full && !seenFull.has(r.id);
    if (full) seenFull.add(r.id);

    const score = r.scores.reduce((a, b) => a + b, 0);
    const hasOverlap = Boolean(
      r.questionIds?.some((qid) => exposedPrior.has(qid)),
    );
    const leaked = Boolean(r.leaked || hasOverlap);

    let eligibleForGrad = false;
    let gradReason = "";
    if (!full) {
      gradReason = "单项/算法专项不计毕业连胜";
    } else if (!first) {
      gradReason = "重做卷不计毕业连胜";
    } else if (r.pending) {
      gradReason = "待完成综合题核分";
    } else if (r.usedHint) {
      gradReason = "作答期间使用过提示，不计毕业";
    } else if (r.viewedAnalysis) {
      gradReason = "交卷前查看过解析，不计毕业";
    } else if (leaked) {
      gradReason = "含已曝光题目（与练习或专项重题），不计毕业";
    } else if (r.reviewed === false || r.id === "year-2026" || r.id === "year-2027") {
      gradReason = "未审/含争议题卷，不计稳定达标";
    } else {
      eligibleForGrad = true;
      if (score >= GRAD_THRESHOLD) {
        streak += 1;
        gradReason = `有效陌生首考达标（${score} ≥ ${GRAD_THRESHOLD}，含自评）`;
      } else {
        streak = 0;
        gradReason = `有效首考未达 ${GRAD_THRESHOLD} 分（${score} 分），连续达标已重置`;
      }
    }

    // Track question exposure after evaluating this attempt
    if (r.questionIds) {
      for (const qid of r.questionIds) exposedPrior.add(qid);
    } else if (r.id === "x-range" || r.id === "full") {
      // Preserve historical knowledge that legacy `full` #41 shared `x-range`
      exposedPrior.add("x-range");
    }

    return {
      ...r,
      leaked,
      score,
      first,
      full,
      streak,
      eligibleForGrad,
      gradReason,
    };
  });
}

function item(q: QuestionItem): Item {
  const opts = q.options?.length ? q.options : undefined;
  const steps = opts
    ? []
    : buildRubricSteps(q).map(([pts, label]) => [pts, label] as [number, string]);
  return {
    topic: q.title,
    sub: q.subject,
    points: q.points,
    lesson: q.linkedLessonId || q.prereqLessonId || "",
    stem: [q.stemText, q.codeSnippet].filter(Boolean).join("\n"),
    options: opts?.map((o) => o.textMd),
    key: opts?.findIndex((o) => o.id === q.correctOptionId),
    why: q.analysisMd,
    steps,
  };
}

/**
 * Historical local papers (2021-2027 only per latest scope).
 * Composite questions now carry structured multi-step rubrics strictly summing to q.points!
 * 2026 (disputed #17) and 2027 (recall pending) are excluded from graduation streak automatically.
 */
export function years(bank: QuestionItem[]): Mode[] {
  return [2021, 2022, 2023, 2024, 2025].flatMap((y) => {
    const rows = bank
      .filter((q) => q.examYear === y)
      .sort((a, b) => a.slot - b.slot);
    if (
      rows.length !== 47 ||
      rows.reduce((n, q) => n + q.points, 0) !== 150 ||
      !rows.every(
        (q, i) =>
          q.slot === i + 1 &&
          q.reviewStatus === "reviewed" &&
          (i >= 40
            ? q.kind === "composite"
            : q.points === 2 &&
              q.options?.some((o) => o.id === q.correctOptionId)),
      )
    )
      return [];
    return [
      {
        id: "year-" + y,
        title: y + " 年整理卷",
        minutes: 180,
        items: rows.map(item),
        reviewed: true,
        kind: "year",
        questionIds: rows.map((r) => r.id),
      },
    ];
  });
}

/**
 * Converts isolated original mock papers from content/mocks/*.json into Mode entries.
 * Reserved graduation papers stay strictly isolated from daily practice & recommendations.
 */
export function mockModes(mockPapers: MockPaperDoc[] = []): Mode[] {
  const labById = new Map(challenges.map((c) => [c.id, c]));
  return mockPapers
    .filter(
      (doc) =>
        doc &&
        Array.isArray(doc.items) &&
        doc.items.length === 47 &&
        doc.items.reduce((s, x) => s + x.points, 0) === 150,
    )
    .map((doc) => ({
      id: doc.id,
      title: doc.title,
      minutes: doc.minutes || 180,
      reservedGraduation: Boolean(doc.reservedGraduation),
      reviewed: doc.reviewed !== false,
      kind: "mock" as const,
      questionIds: doc.items.map((x) => x.id),
      items: doc.items.map((x) => ({
        sub: x.sub,
        topic: x.topic,
        stem: x.stem,
        points: x.points,
        lesson: x.lesson || "",
        options: x.options,
        key: x.key,
        why: x.why,
        steps: x.steps || [],
        lab: x.labId ? labById.get(x.labId) : undefined,
      })),
    }));
}

export function isModeExposed(
  mode: Mode,
  history: Result[],
  exposure: ExposureRecord = readExposure(),
): boolean {
  const exposed = new Set(exposure.exposedIds);
  for (const r of history) {
    if (r.id === "x-range") exposed.add("x-range");
    if (r.questionIds) for (const qid of r.questionIds) exposed.add(qid);
  }
  if (mode.id === "full" && exposed.has("x-range")) return true;
  if (mode.questionIds?.some((qid) => exposed.has(qid))) return true;
  return false;
}

const rules = [
  "链表|改链|分流",
  "顺序表|线性表",
  "AVL|平衡二叉",
  "哈夫曼|最优编码",
  "BST|搜索树|排序树",
  "树与森林|森林|遍历重建|二叉树",
  "栈|后缀表达式|严格更小值",
  "队列",
  "排序|归并|快排|堆排",
  "图与路径|路径|图的|拓扑|先修|DAG|AOE",
  "复杂度",
  "流水",
  "Cache|高速缓存",
  "TLB|页表|虚页|共享页|缺页|平均访问时间",
  "浮点|IEEE",
  "补码|移位|标志位|溢出",
  "字节编址|端序|对齐|交叉编址|存储体",
  "数据通路|控制器",
  "指令|寻址|机器码|ISA",
  "中断|异常|系统调用",
  "同步|信号量|互斥|并发|死锁",
  "调度|时间片|抢占|进程状态",
  "线程|进程",
  "inode|文件|索引块|硬链接",
  "DMA|设备",
  "TCP|拥塞|窗口|上传",
  "路由|OSPF|RIP",
  "子网|CIDR|IP 地址",
  "VLAN|交换机",
  "信道|带宽|香农",
  "无线|802.11",
  "HTTP|缓存",
];

export function skill(q: Item) {
  if (q.sub === "CN" && /TCP|拥塞|上传/i.test(q.topic)) return "CN · TCP";
  if (q.sub === "OS" && /调度|抢占|进程状态/.test(q.topic)) return "OS · 调度";
  if (q.sub === "OS" && /信号量|同步|互斥|死锁/.test(q.topic)) return "OS · 同步";
  if (q.sub === "CO" && /补码|溢出|移位|符号扩展/.test(q.topic)) return "CO · 补码与溢出";
  if (q.sub === "CO" && /端序|字节编址|对齐/.test(q.topic)) return "CO · 字节编址与端序";
  const match = rules.find((r) => new RegExp(r, "i").test(q.topic));
  return q.sub + " · " + (match?.split("|")[0] || q.topic);
}

export function plan(
  history: Result[],
  bank: QuestionItem[],
  all: Mode[],
  logs: Log[],
  day: number,
  exposure: ExposureRecord = readExposure(),
) {
  // Collect reserved graduation question IDs so they NEVER leak into daily practice!
  const reservedQids = new Set<string>(exposure.reservedPaperIds);
  for (const m of all) {
    if (m.reservedGraduation && m.questionIds) {
      for (const qid of m.questionIds) reservedQids.add(qid);
    }
  }

  const pool: Task[] = [];
  function add(key: string, q: Item, topic = skill(q), extra?: Partial<Task>) {
    pool.push({
      key,
      q,
      topic,
      estMinutes: q.options ? 3 : 10,
      ...extra,
    });
  }

  // Only draw practice fillers from specialty banks (examYear===0) and NEVER from reserved graduation mocks
  const rotated = bank
    .slice(day % Math.max(bank.length, 1))
    .concat(bank.slice(0, day % Math.max(bank.length, 1)));
  for (const b of rotated) {
    if (
      !b.examYear &&
      b.reviewStatus === "reviewed" &&
      !reservedQids.has(b.id) &&
      b.options?.some((o) => o.id === b.correctOptionId)
    ) {
      add("bank:" + b.id, item(b), undefined, {
        prereqLabId: b.prereqLessonId || b.linkedLessonId,
        errorTag: b.errorTags?.[0],
      });
    }
  }

  const weak = new Map<string, { weight: number; since: number; fails: number }>();
  for (const r of history) {
    const m = all.find((x) => x.id === r.id);
    if (!m) continue;
    m.items.forEach((q, i) => {
      const miss = q.points - (r.scores[i] ?? 0);
      if (miss <= 0 || (!q.options && r.pending)) return;
      const topic = skill(q);
      const old = weak.get(topic);
      weak.set(topic, {
        weight: (old?.weight || 0) + miss,
        since: today(new Date(r.end)),
        fails: (old?.fails || 0) + 1,
      });
      const key = m.id + ":" + i;
      if (!pool.some((t) => t.key === key)) add(key, q, topic);
      if (m.id === "full" && i < 40 && !pool.some((t) => t.key === "v" + i)) {
        const [stem, a, b, why] = retry[i],
          k = stem.length % 2;
        add(
          "v" + i,
          {
            ...q,
            stem: "原题条件：" + q.stem + "\n变式：" + stem,
            options: k ? [b, a] : [a, b],
            key: k,
            why,
          },
          topic,
        );
      }
    });
  }

  for (const l of logs) {
    if (l.day < day && !l.ok) {
      const old = weak.get(l.topic);
      weak.set(l.topic, {
        weight: (old?.weight || 0) + 2,
        since: Math.max(old?.since || 0, l.day),
        fails: (old?.fails || 0) + 1,
      });
    }
  }

  const prior = logs.filter((l) => l.day < day);
  const due = [...weak]
    .flatMap(([topic, w]) => {
      const attempts = prior.filter(
        (l) => l.topic === topic && l.day >= w.since,
      );
      const last = attempts.at(-1);
      const days = [...new Set(attempts.map((l) => l.day))].reverse();
      let wins = 0;
      for (const d of days) {
        if (attempts.some((l) => l.day === d && !l.ok)) break;
        wins++;
      }
      // Spaced repetition intervals: 1 / 3 / 7 / 14 days
      const gap = [1, 1, 3, 7, 14][Math.min(wins, 4)];
      const wait = last ? last.day + gap - day : w.since - day;
      const failCount = attempts.filter((l) => !l.ok).length + w.fails;
      return wait > 0
        ? []
        : [
            {
              topic,
              failCount,
              priority:
                Math.min(18, w.weight) +
                Math.max(0, -wait) +
                failCount * 3 +
                // CO & OS priority tilt per user focus
                (topic.startsWith("CO") || topic.startsWith("OS") ? 2 : 0),
            },
          ];
    })
    .sort((a, b) => b.priority - a.priority);

  const tasks: Task[] = [];
  const age = (t: Task) =>
    prior.filter((l) => l.key === t.key).at(-1)?.day || 0;
  const sorted = pool.sort((a, b) => age(a) - age(b));

  for (const { topic, failCount } of due.slice(0, 3)) {
    const group = sorted.filter((t) => t.topic === topic);
    const subCode = topic.slice(0, 2) as SubjectCode;
    const sv = generateSmartVariant({
      topic,
      subject: ["DS", "CO", "OS", "CN"].includes(subCode) ? subCode : undefined,
      daySeed: day + failCount,
      exposure,
    });
    if (sv) {
      group.splice(1, 0, {
        topic,
        key: "gen:" + sv.templateFamily + ":" + day,
        estMinutes: 4,
        prereqLabId: sv.prereqLessonId,
        errorTag: sv.errorTag,
        templateFamily: sv.templateFamily,
        q: {
          sub: sv.subject,
          topic: sv.topic,
          stem: sv.stem,
          points: 2,
          steps: [],
          lesson: sv.prereqLessonId,
          options: [...sv.options],
          key: sv.key,
          why: sv.why,
        },
      });
    }
    group.sort(
      (a, b) =>
        Number(b.key.includes(":") && !b.key.startsWith("bank:") && !age(b)) -
        Number(a.key.includes(":") && !a.key.startsWith("bank:") && !age(a)),
    );
    // Repeated mistakes (>= 2 fails) schedule extra similar drills!
    const n = failCount >= 2 ? 3 : tasks.length ? 2 : 3;
    tasks.push(...group.slice(0, n));
  }

  // Priority subject fill order: CO -> OS -> DS -> CN
  for (const sub of ["CO", "OS", "DS", "CN"]) {
    const filler = sorted.find(
      (t) => t.q.sub === sub && t.key.startsWith("bank:") && !weak.has(t.topic),
    );
    if (filler && tasks.length < 6 && !tasks.some((t) => t.q.sub === sub))
      tasks.push(filler);
  }
  for (const t of sorted)
    if (
      tasks.length < 6 &&
      t.key.startsWith("bank:") &&
      !tasks.includes(t) &&
      !weak.has(t.topic) &&
      !tasks.some((x) => x.topic === t.topic)
    )
      tasks.push(t);
  return tasks;
}

const coaching: Record<string, [string, string?, string?]> = {
  链表: ["画出当前结点和后继。先保存后继，再断开原来的边。", "x-list"],
  顺序表: [
    "写出首尾下标，圈出挪动的区间，按末下标减首下标加一计数。",
    "ds-list",
  ],
  AVL: ["先标子树高度，再沿修改路径向上检查平衡因子。", "ds-avl-rotate", "avl-delete"],
  BST: [
    "沿查找路径更新候选，测试精确命中、区间为空和并列三种情况。",
    "x-range",
  ],
  树与森林: [
    "先定位根，再区分左右子树。孩子兄弟表示中，右指针指向下一个兄弟。",
    "ds-tree",
  ],
  哈夫曼: [
    "每次合并最小的两个权重并放回队列，所有合并代价之和就是带权路径长度。",
  ],
  栈: ["按输入顺序画栈，检查目标元素弹出时有没有别的元素压在上面。", "x-pop"],
  队列: ["标记队头、队尾各指向什么，检查是否预留一个位置来区分空和满。"],
  排序: ["每一趟分别记录比较次数、移动次数和已经有序的区间。", "ds-quick"],
  图与路径: [
    "先圈出边的方向和权重，再判断要维护访问标记、距离还是入度。",
    "ds-dijkstra-cpp",
  ],
  复杂度: ["写出每层循环变量的变化规律，再求和找最高阶。"],
  补码与溢出: [
    "最高位权值 -2^(n-1)，同号相加得异号即溢出 OF=1；扩展带符号数用符号扩展。",
    "co-twos-cache",
    "co-lab-twos-cache",
  ],
  字节编址与端序: [
    "小端低字节存低地址、大端高字节存低地址，字节内部 8 比特顺序永不翻转。",
    "co-twos-cache::3",
    "co-lab-twos-cache",
  ],
  流水: ["画出 5 级时空图，标清 Load-Use 停顿拍数与转发旁路。", "x-isa", "cpu-mux-datapath"],
  Cache: [
    "先除以块长向下取整得块号，再对组数取余得组号，更高位为 Tag。",
    "co-twos-cache::5",
    "co-lab-twos-cache",
  ],
  TLB: ["先砍掉页内偏移位，再按组相联结构拆分标记与组号。", "x-tlb", "co-lab-twos-cache"],
  浮点: ["拆分 1 位符号、8 位阶码（偏置 127）和 23 位隐含 1 的尾数。"],
  数据通路: ["从目标寄存器倒推来源，列出多路选择器控制位与写使能。", "x-isa", "cpu-mux-datapath"],
  指令: ["先划操作码与寄存器位，再看立即数是零扩展还是符号扩展。", "x-isa"],
  调度: [
    "在时间轴上依次标到达、时钟抢占与完工事件；区分就绪与阻塞边界。",
    "os-proc-sched-pv::2",
    "os-lab-sched-pv",
  ],
  同步: [
    "同步 P 一定在互斥 P 之前，记录型信号量 S<0 时 |S| 即阻塞进程数。",
    "os-proc-sched-pv::4",
    "os-lab-sched-pv",
  ],
  inode: ["先用偏移除以块长算逻辑块号，再对照直接/一次/二次间接分界。", "x-inode"],
  TCP: [
    "每轮记录已确认字节数、cwnd 与 rwnd 取小值；超时 cwnd=1，3 次冗余 ACK 快恢复。",
    "x-tcp",
    "tcp-loss-rto",
  ],
  子网: ["按主机位算块大小 2^(32-前缀)，网络号与广播地址不可分配主机。"],
  路由: ["RIP 邻居路由先加 1 再比对，原下一跳发来更新无条件覆盖。"],
};

export function guide(topic: string): [string, string?, string?] {
  const short = topic.split(" · ")[1] || topic;
  return (
    coaching[short] || [
      "先把题干条件列成表，对照公式与边界条件逐步核验。",
      undefined,
      topic.startsWith("CO")
        ? "co-lab-twos-cache"
        : topic.startsWith("OS")
          ? "os-lab-sched-pv"
          : undefined,
    ]
  );
}

export { modes };
