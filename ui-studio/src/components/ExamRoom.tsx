import { Sprint } from "./Sprint";
import {
  GRAD_THRESHOLD,
  isModeExposed,
  mockModes,
  readList,
  type Mode,
  type Result,
  record,
  years,
} from "../data/sprint";
import { autoGradeObjectiveSteps } from "../data/rubric";
import type { MockPaperDoc, QuestionItem } from "../types/uiBridge";
import { retry } from "../data/retry";
function Variation({ n }: { n: number }) {
  const [pick, choose] = useState("");
  const [prompt, yes, no, why] = retry[n];
  return (
    <div className="ex-variation">
      <small>换个条件 · 不计入成绩</small>
      <p>{prompt}</p>
      {(prompt.length % 2 ? [yes, no] : [no, yes]).map((x) => (
        <button key={x} aria-pressed={pick === x} onClick={() => choose(x)}>
          {x}
        </button>
      ))}
      {pick && (
        <p role="status">
          {pick === yes ? "答对了。" : "再推一步。"}
          {why}
        </p>
      )}
    </div>
  );
}
import { useEffect, useState, useRef } from "react";
import {
  EditorView,
  keymap,
  lineNumbers,
  highlightActiveLine,
} from "@codemirror/view";
import { history, historyKeymap, defaultKeymap } from "@codemirror/commands";
import {
  syntaxHighlighting,
  defaultHighlightStyle,
} from "@codemirror/language";
import { cpp } from "@codemirror/lang-cpp";
import { oneDark } from "@codemirror/theme-one-dark";
import {
  ArrowLeft,
  ChevronRight,
  Clock3,
  Code2,
  BookOpen,
  ClipboardList,
} from "lucide-react";
import { program, type Lab } from "../data/practical";
import { modes, names, targets, type Item } from "../data/mock408";
import { picks, reasons, sources, longAnswers } from "../data/review2026";
import "./exam.css";

type ReturnTo = (lesson?: string) => void;
type Attempt = {
  start: number;
  end: number;
  submitted?: number;
  index: number;
  selected: Record<number, number>;
  notes: Record<number, string>;
  code: string;
  lang: "c" | "cpp";
  scores: Record<number, number[]>;
  checked: number[];
  flags: number[];
  runs?: string[];
  usedHint?: boolean;
  viewedAnalysis?: boolean;
  leakedAtStart?: boolean;
};
const key = (id: string) => "408.exam.v1." + id;
function read(id: string): Attempt | undefined {
  try {
    const a = JSON.parse(localStorage.getItem(key(id)) || "null");
    if (
      a?.start &&
      a.end &&
      a.notes &&
      a.selected &&
      a.scores &&
      a.checked &&
      a.flags
    )
      return a;
  } catch {}
}
const fresh = (mode: Mode): Attempt => ({
  start: Date.now(),
  end: Date.now() + mode.minutes * 60000,
  index: 0,
  selected: {},
  notes: {},
  code: "",
  lang: "c",
  scores: {},
  checked: [],
  flags: [],
});
const score = (a: Attempt, q: Item, i: number) =>
  q.options
    ? a.selected[i] === q.key
      ? 2
      : 0
    : (a.scores[i] || []).reduce((s, x) => s + (x || 0), 0);
const sum = (a: Attempt, items: Item[]) =>
  items.reduce((n, q, i) => n + score(a, q, i), 0);
const answered = (a: Attempt, q: Item, i: number) =>
  q.options
    ? a.selected[i] !== undefined
    : !!(
        a.notes[i]?.trim() ||
        (q.lab && a.code.trim() && a.code !== starter(q.lab))
      );
const starter = (lab: Lab) => lab.stub + " {\n    // 在这里作答\n\n}";
function duration(ms: number) {
  return [Math.floor(ms / 60000), Math.floor(ms / 1000) % 60]
    .map((n) => String(n).padStart(2, "0"))
    .join(":");
}
const total = (m: Mode) => (m.items.length === 1 ? 13 : 150);
const last = (a: Attempt, m: Mode) =>
  !a.submitted
    ? Date.now() < a.end
      ? "继续考试"
      : "查看到时答卷"
    : m.items.every(
          (q, i) => q.options || !answered(a, q, i) || a.checked.includes(i),
        )
      ? sum(a, m.items) + " / " + total(m) + " 分"
      : "待自评";
function AnswerBox({
  lab,
  value,
  change,
  dark,
}: {
  lab: Lab;
  value: string;
  change: (code: string) => void;
  dark: boolean;
}) {
  const host = useRef<HTMLDivElement>(null);
  const send = useRef(change);
  send.current = change;
  useEffect(() => {
    const view = new EditorView({
      parent: host.current!,
      doc: value || starter(lab),
      extensions: [
        cpp(),
        history(),
        lineNumbers(),
        highlightActiveLine(),
        EditorView.lineWrapping,
        EditorView.contentAttributes.of({ "aria-label": "算法作答区" }),
        keymap.of([...defaultKeymap, ...historyKeymap]),
        syntaxHighlighting(defaultHighlightStyle, { fallback: true }),
        dark ? oneDark : [],
        EditorView.updateListener.of((u) => {
          if (u.docChanged) send.current(u.state.doc.toString());
        }),
      ],
    });
    return () => view.destroy();
  }, [lab, dark]);
  return <div ref={host} className="ex-editor" />;
}
function Walkthrough({ exit }: { exit: ReturnTo }) {
  return (
    <article className="ex-read">
      <h2>2026 年 408 · 逐题试做</h2>
      <p>
        按本机整理卷的选项顺序作答，并对照公开解析。检索时已见部分参考答案，因此不记作闭卷成绩。第
        17 题有争议，第 29 题不同版本选项有差异，按内容判断。
      </p>
      <div className="ex-key">
        {[0, 10, 20, 30].map((n) => (
          <div key={n}>
            <small>
              {n + 1}–{n + 10}
            </small>{" "}
            <b>
              {picks.slice(n, n + 5)}　{picks.slice(n + 5, n + 10)}
            </b>
          </div>
        ))}
      </div>
      {["数据结构", "计算机组成原理", "操作系统", "计算机网络"].map(
        (name, s) => (
          <details key={name}>
            <summary>{name} · 单选推导</summary>
            {reasons.map((r, i) =>
              i >= [0, 11, 22, 32][s] && i < [11, 22, 32, 40][s] ? (
                <p key={i}>
                  <b>
                    {i + 1}　{picks[i]}
                  </b>
                  　{r}
                </p>
              ) : null,
            )}
          </details>
        ),
      )}
      {longAnswers.map(([t, r, id], i) => (
        <details key={t}>
          <summary>
            {i + 41}　{t} · {[13, 10, 10, 13, 7, 8, 9][i]} 分
          </summary>
          <p>{r}</p>
          <button onClick={() => exit(id)}>打开对应练习 →</button>
        </details>
      ))}
      <h3>怎样练到 125 分以上</h3>
      <p>
        先用未曝光的陌生整卷测一次。选择题每少对一道，综合题就要多拿 2 分。一种常见达标路径是单选 35 道（70 分）加综合 55 分（合计 125 分），不限定每科最低分；科目训练参考为 DS 38、CO 36、OS 29、CN 22。
      </p>
      <p>
        ① 选择不足 34
        道。按失分学科重做，把错因记成一句能执行的检查，例如“先除块长，再对组数取模”。交卷后每道单选下都有一道变式，隔天重试。
      </p>
      <p>
        ② 算法不足 10 分。用 25
        分钟写完思路、函数和边界。依次手算空结果、单一答案和并列答案，再跑测试。机试通过后仍要脱离编辑器手写一次。
      </p>
      <p>
        ③ 第 42 题目标 8
        分。用小规模输入列出所有合法序列，把“不能先弹出谁”解释清楚，再尝试一般计数。先拿判断、举例和说明理由的分。
      </p>
      <p>
        ④ 第 43、44 题合计不足 18
        分。先圈字长、地址单位、字段，再写寄存器传送式，最后看多路选择器端口。小问尽量独立列式，不把一次算错带到后面。
      </p>
      <p>
        ⑤ 第 45 至 47 题目标合计 20
        分。调度画事件时间轴，文件题分开算数据块与索引块，网络题每轮写下序号、在途字节与有效窗口。第
        3 天、第 7 天重新限时做不同输入。
      </p>
      <p>
        以上是练习分配建议。用至少两套未提前看答案的真题复测，把不会解释的猜对题也记下来。
      </p>
      <h3>题面核对 · 公开整理版</h3>
      {sources.map(([t, u]) => (
        <p key={u}>
          {t}
          <br />
          <code>{u}</code>
        </p>
      ))}
    </article>
  );
}
export function ExamRoom({
  exit,
  dark,
  openLab,
}: {
  exit: ReturnTo;
  dark: boolean;
  openLab?: (labId: string) => void;
}) {
  const [page, setPage] = useState("home");
  useState(() => {
    const prev = readList<Result>("history");
    for (const mode of modes) {
      const a = read(mode.id);
      if (
        a?.submitted &&
        !prev.some((r) => r.id === mode.id && r.start === a.start)
      )
        try {
          record({
            id: mode.id,
            start: a.start,
            end: a.submitted,
            pending: mode.items.some(
              (q, i) =>
                !q.options && answered(a, q, i) && !a.checked.includes(i),
            ),
            scores: mode.items.map((q, i) => score(a, q, i)),
            source: mode.items.length === 1 ? "algo" : "exam",
            usedHint: a.usedHint,
            viewedAnalysis: a.viewedAnalysis,
            leaked: a.leakedAtStart,
            reviewed: true,
          });
        } catch {}
    }
    return true;
  });
  const [bank, load] = useState<QuestionItem[]>([]);
  const [extMocks, setExtMocks] = useState<MockPaperDoc[]>([]);
  useEffect(() => {
    window.study408
      ?.loadContentBanks?.()
      .then((r) => {
        load(r.questions || []);
        setExtMocks(r.mockPapers || []);
      })
      .catch(() => {
        load([]);
        setExtMocks([]);
      });
  }, []);
  const all: Mode[] = [...modes, ...mockModes(extMocks), ...years(bank)];
  const extraMockModes = all.filter((x) => x.kind === "mock");
  const m = all.find((m) => m.id === page);
  if (m)
    return (
      <Sitting
        key={m.id}
        mode={m}
        home={() => setPage("home")}
        exit={exit}
        dark={dark}
      />
    );
  const result = read("full");
  return (
    <section className="ex-room">
      <header>
        <button onClick={() => exit()}>
          <ArrowLeft size={16} />
          代码练习
        </button>
        <b>考试 · 125+</b>
        <button
          aria-pressed={page === "review"}
          onClick={() => setPage(page === "home" ? "review" : "home")}
        >
          <BookOpen size={16} />
          {page === "home" ? "2026 真题试做" : "返回考试目录"}
        </button>
      </header>
      <div className="ex-scroll">
        {page === "review" ? (
          <Walkthrough exit={exit} />
        ) : (
          <article className="ex-home">
            <Sprint all={all} bank={bank} open={setPage} exit={exit} openLab={openLab} />
            <h2>限时考试</h2>
            <p>先独立写，再按分步得分点核分。草稿自动保存在本机，离开页面或恢复草稿均不重置计时，到时自动锁卷。</p>
            <div className="ex-hero">
              <div>
                <h3>
                  <ClipboardList size={21} />
                  四科模拟卷
                </h3>
                <p>按 2026 卷型原创 · 40 道单选 + 7 道综合</p>
                <b>180 分钟　150 分</b>
              </div>
              <button className="ex-main" onClick={() => setPage("full")}>
                {result ? last(result, modes[0]) : "开始整卷"}
                <ChevronRight size={16} />
              </button>
            </div>
            {extraMockModes.length > 0 && (
              <>
                <h3>
                  <ClipboardList size={19} /> 原创独立整卷与陌生毕业卷（共 {extraMockModes.length} 套）
                </h3>
                <div className="ex-list">
                  {extraMockModes.map((x, idx) => {
                    const a = read(x.id);
                    return (
                      <button key={x.id} onClick={() => setPage(x.id)}>
                        <small>{String(idx + 2).padStart(2, "0")}</small>
                        <b>
                          {x.title}
                          {x.reservedGraduation ? " · 隔离毕业卷" : ""}
                        </b>
                        <span>{a ? last(a, x) : "开始独立限时"}</span>
                        <ChevronRight size={15} />
                      </button>
                    );
                  })}
                </div>
              </>
            )}
            <h3>
              <Code2 size={19} />第 41 题专项{" "}
              <small>每次 25 分钟 · 13 分 · C / C++</small>
            </h3>
            <div className="ex-list">
              {modes.slice(1).map((x, i) => {
                const a = read(x.id);
                return (
                  <button key={x.id} onClick={() => setPage(x.id)}>
                    <small>0{i + 1}</small>
                    <b>{x.title}</b>
                    <span>{a ? last(a, x) : "开始考试"}</span>
                    <ChevronRight size={15} />
                  </button>
                );
              })}
            </div>
            <h3>
              目标 125 分 <small>125 恰好达标 · 含自评，不预测实考分数</small>
            </h3>
            <p>
              单选 70 分（35 题）加综合 55 分是一种达标路径，不限定每科最低分。以下为科目训练参考配分（合计 125 分），优先强化组原与操作系统：
            </p>
            <div className="ex-goals">
              {Object.entries(targets).map(([s, t], i) => (
                <div key={s}>
                  {names[s]}{" "}
                  <b>
                    {t} / {[45, 45, 35, 25][i]}
                  </b>
                </div>
              ))}
            </div>
            <p>
              整卷建议用 65 分钟完成单选，25 分钟写算法，80 分钟做余下六题，最后 10 分钟查单位、下标、边界和漏答。原第 1 套模拟卷与首个算法专项共用第 41 题，若已先练过该题系统会自动标记曝光、不计入陌生卷毕业连胜。
            </p>
          </article>
        )}
      </div>
    </section>
  );
}
function nextDrill(q: Item, j: number) {
  if (!q.lesson) return "先独立重做，再核对解析中的关键条件。";
  if (q.options) return "先解释所选干扰项违反了哪个条件，再做解析下的变式。";
  if (q.lab)
    return "先在纸上走一遍边界用例，再核对每次循环留下的候选和复杂度。";
  return [
    "用两列表格记录栈内元素和已经输出的元素。先找第一个无法继续的操作。",
    "画出 16 位字段边界。将立即数写成补码后，按四位一组转成十六进制。",
    "从目标寄存器倒着找到数据来源，逐个写下经过的选择器端口。",
    "把到达、时钟、完成分别写在时间轴上，区分何时能抢占和何时会降级。",
    "先用文件偏移除以块长，再检查是否跨过直接、一次或二次间接寻址的分界。",
    "按每轮 RTT 列出已确认的字节数、拥塞窗口和接收窗口，单独标记握手与挥手。",
  ][j - 41];
}
function Sitting({
  mode,
  home,
  exit,
  dark,
}: {
  mode: Mode;
  home: () => void;
  exit: ReturnTo;
  dark: boolean;
}) {
  const [a, set] = useState<Attempt>(() => {
    const existing = read(mode.id);
    if (existing) return existing;
    const f = fresh(mode);
    f.leakedAtStart = isModeExposed(mode, readList<Result>("history"));
    return f;
  });
  const [now, clock] = useState(Date.now);
  const [fail, error] = useState(false);
  const [summary, show] = useState(() => !!a.submitted || a.end <= Date.now());
  const [testing, busy] = useState(false);
  const [sample, log] = useState("");
  const runVersion = useRef(0);
  const [confirming, ask] = useState<"submit" | "reset" | null>(null);
  const main = useRef<HTMLDivElement>(null);
  const { items } = mode,
    i = a.index,
    q = items[i],
    single = items.length === 1;
  const seconds = Math.max(0, a.end - now);
  const review = !!a.submitted || seconds <= 0;
  const todo = items.flatMap((item, n) =>
    !item.options && !a.checked.includes(n) && answered(a, item, n) ? [n] : [],
  );
  const missing = items.filter((item, n) => !answered(a, item, n)).length;
  const go = (index: number) => {
    set((old) => ({ ...old, index }));
    show(false);
    ask(null);
    log("");
  };
  const patch = (change: Partial<Attempt>) =>
    set((old) => ({ ...old, ...change }));
  const write = (change: Partial<Attempt>) => {
    if (!a.submitted && Date.now() < a.end) {
      if ("code" in change || "lang" in change) {
        runVersion.current++;
        log("");
      }
      patch(change);
    }
  };
  useEffect(() => {
    main.current?.scrollTo(0, 0);
  }, [i, summary]);
  useEffect(() => {
    try {
      localStorage.setItem(key(mode.id), JSON.stringify(a));
      if (a.submitted)
        record({
          id: mode.id,
          start: a.start,
          end: a.submitted,
          pending: !!todo.length,
          scores: items.map((q, j) => score(a, q, j)),
          source: single ? "algo" : mode.kind === "year" ? "paper" : "exam",
          usedHint: a.usedHint,
          viewedAnalysis: a.viewedAnalysis,
          leaked: a.leakedAtStart,
          reviewed: mode.reviewed !== false,
          unseen: Boolean(mode.reservedGraduation && !a.leakedAtStart),
          includesSelfGrade: !single || true,
          questionIds: mode.questionIds,
        });
    } catch {
      error(true);
    }
  }, [a, mode.id]);
  useEffect(() => {
    if (a.submitted) return;
    function tick() {
      const time = Date.now();
      clock(time);
      if (time >= a.end) {
        set((old) => ({ ...old, submitted: old.end }));
        ask(null);
        show(true);
      }
    }
    tick();
    const t = setInterval(tick, 500);
    return () => clearInterval(t);
  }, [a.end, a.submitted]);
  function submit() {
    const time = Math.min(a.end, Date.now());
    set((old) => ({ ...old, submitted: time }));
    show(true);
    ask(null);
  }
  async function test(all: boolean) {
    if (!q.lab || testing || !a.code || !window.study408?.runCode) return;
    busy(true);
    log("");
    const lab = q.lab;
    const version = ++runVersion.current;
    const report: string[] = [];
    try {
      const pairs = all ? lab.cases : lab.cases.slice(0, 1);
      for (const [stdin, expected] of pairs) {
        const r = await window.study408.runCode({
          code: program(lab, a.code),
          stdin,
          language: a.lang,
          timeoutMs: 5000,
        });
        if (version !== runVersion.current) return;
        const ok =
          r.ok &&
          r.stdout.trim().replace(/\s+/g, " ") ===
            expected.trim().replace(/\s+/g, " ");
        report.push(
          (ok ? "✓ 通过" : "未通过") +
            " · 输入 " +
            stdin.replace(/\n/g, " / ") +
            " · 预期 " +
            expected +
            " · 实际 " +
            (r.stdout.trim().slice(0, 140) || "无输出") +
            (r.ok
              ? ""
              : "\n" +
                (r.phase === "timeout"
                  ? "运行超时"
                  : r.stderr.slice(0, 380) || "退出码 " + r.exitCode)),
        );
        if (r.phase === "compile" || r.phase === "timeout") break;
      }
      if (all) patch({ runs: report });
      else log(report.join("\n"));
    } catch (e) {
      if (version === runVersion.current) log(String(e));
    } finally {
      busy(false);
    }
  }
  const points = sum(a, items);
  const mc = items.reduce((s, t, j) => s + (t.options ? score(a, t, j) : 0), 0);
  const deficits = Object.keys(names)
    .map((sub) => {
      const list = items
        .map((t, j) => ({ t, j, lost: t.points - score(a, t, j) }))
        .filter((x) => x.t.sub === sub);
      const max = list.reduce((s, x) => s + x.t.points, 0);
      const loss = list.reduce((s, x) => s + x.lost, 0);
      const target = single ? 10 : targets[sub];
      return {
        sub,
        max,
        points: max - loss,
        target,
        gap: target - max + loss,
        miss: list.filter((x) => x.lost).sort((x, y) => y.lost - x.lost),
      };
    })
    .filter((d) => d.max)
    .sort((x, y) => y.gap - x.gap);
  const missed = items
    .map((t, j) => (t.points > score(a, t, j) ? j : -1))
    .filter((n) => n >= 0);
  const step = (j: number) => a.scores[i]?.[j] || 0;
  return (
    <section className="ex-room">
      <header>
        <button onClick={home} disabled={testing}>
          <ArrowLeft size={15} />
          考试目录
        </button>
        <b>{single ? "代码专项" : mode.title}</b>
        {review ? (
          <>
            <span>
              已交卷 · 用时 {duration((a.submitted ?? a.end) - a.start)}
            </span>
            <button
              onClick={() => {
                show(true);
                ask(null);
              }}
            >
              成绩与复习
            </button>
          </>
        ) : (
          <>
            <span className="ex-timer">
              <Clock3 size={16} />
              {duration(seconds)}
            </span>
            <button className="ex-main" onClick={() => ask("submit")}>
              交卷
            </button>
          </>
        )}
      </header>
      {fail && <p role="alert">本地保存失败，请勿退出。</p>}
      {confirming && (
        <div className="ex-confirm" role="alert">
          {confirming === "submit"
            ? "还有 " + missing + " 题未作答，交卷后答案锁定。"
            : "重考将替换本次答卷，已记录的成绩和错题保留。"}
          <button onClick={() => ask(null)}>取消</button>
          <button
            className="ex-main"
            onClick={() => {
              if (confirming === "submit") submit();
              else {
                set(fresh(mode));
                clock(Date.now());
                show(false);
                ask(null);
                log("");
              }
            }}
          >
            {confirming === "submit" ? "确认交卷" : "重新开始"}
          </button>
        </div>
      )}
      <div className={"ex-layout" + (single ? " solo" : "")}>
        {!single && (
          <aside>
            <strong>
              {review
                ? "复查答题卡"
                : "已答 " + (items.length - missing) + " / 47"}
            </strong>
            {["单选题", "综合题"].map((label, k) => (
              <div key={label}>
                <p>{label}</p>
                <div className="ex-grid">
                  {items.map((t, j) => {
                    if (!!t.options !== (k === 0)) return null;
                    const state = review
                      ? todo.includes(j)
                        ? "pending"
                        : score(a, t, j) === t.points
                          ? "right"
                          : "lost"
                      : answered(a, t, j)
                        ? "filled"
                        : "empty";
                    return (
                      <button
                        key={j}
                        data-state={state}
                        aria-current={!summary && i === j}
                        title={
                          review
                            ? t.topic +
                              " · " +
                              (state === "pending"
                                ? "待自评"
                                : score(a, t, j) + " 分")
                            : names[t.sub]
                        }
                        onClick={() => go(j)}
                      >
                        {j + 1}
                        {!review && a.flags.includes(j)
                          ? "·"
                          : review
                            ? state === "lost"
                              ? "−"
                              : state === "pending"
                                ? "?"
                                : "✓"
                            : ""}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
            <p>
              {review ? "✓ 满分　− 失分　? 待评" : "蓝底为已答，· 表示标记"}
            </p>
          </aside>
        )}
        <div className="ex-scroll" ref={main}>
          {review && summary ? (
            <article className="ex-results">
              <h2>
                {todo.length
                  ? "先核对综合题"
                  : single
                    ? "代码专项成绩"
                    : "本次模拟成绩"}
              </h2>
              <div className="ex-hero">
                <div>
                  <small>
                    {todo.length ? "已计分 · 自评未完成" : "练习估分 · 含自评"}
                  </small>
                  <h2>
                    {points} / {total(mode)} 分
                  </h2>
                  <span>
                    {!single && "单选 " + mc + "/80　"}综合 {points - mc}/
                    {single ? 13 : 70}　未答 {missing} 题
                  </span>
                </div>
                <button
                  className="ex-main"
                  onClick={() => go(todo[0] ?? missed[0] ?? 0)}
                >
                  {todo.length
                    ? "待自评 " + todo.length + " 题"
                    : single
                      ? "查看答卷"
                      : missed.length
                        ? "复盘失分题"
                        : "查看详解"}{" "}
                  →
                </button>
              </div>
              {!single && (
                <p>
                  {mc < GRAD_THRESHOLD - 70
                    ? "单选答对 " +
                      mc / 2 +
                      " 道，即使综合题满分（70 分），想达到 " +
                      GRAD_THRESHOLD +
                      " 分也需再答对至少 " +
                      Math.ceil((GRAD_THRESHOLD - 70 - mc) / 2) +
                      " 道单选。"
                    : "这次单选答对 " +
                      mc / 2 +
                      " 道（" +
                      mc +
                      " 分）。按整分计，综合题至少要拿 " +
                      Math.max(0, GRAD_THRESHOLD - mc) +
                      " / 70 分即可达到 " +
                      GRAD_THRESHOLD +
                      " 分（例如单选 70 + 综合 55）。"}
                </p>
              )}
              {!todo.length && (
                <>
                  <p>
                    {single
                      ? points >= 10
                        ? "已到本题训练目标。换一道题，检查方法能否迁移。"
                        : "建议先补思路与边界，再做一次限时练习。"
                      : points >= GRAD_THRESHOLD
                        ? `达到本卷 ${GRAD_THRESHOLD} 分达标线（125 恰好达标，含主观题自评，不保证实考分数）。请继续用未曝光陌生整卷完成连续 3 套毕业验证。`
                        : "距本卷 " +
                          GRAD_THRESHOLD +
                          " 分达标目标还差 " +
                          (GRAD_THRESHOLD - points) +
                          " 分。" +
                          (mc < 70
                            ? "单选离 35 题（70 分参考）还差 " +
                              (35 - mc / 2) +
                              " 题。"
                            : "单选已达 70 分参考，优先检查综合题分步得分点。")}
                  </p>
                  {deficits.map((d) => (
                    <div className="ex-gap" key={d.sub}>
                      <b>
                        {names[d.sub]}　{d.points}/{d.max}
                      </b>
                      　目标 {d.target} 分
                      <progress max={d.max} value={d.points} />
                      {d.miss.length > 0 && (
                        <p>{nextDrill(d.miss[0].t, d.miss[0].j)}</p>
                      )}
                      {d.miss.length > 0 && (
                        <button onClick={() => go(d.miss[0].j)}>
                          先看第 {single ? 41 : d.miss[0].j + 1} 题 ·{" "}
                          {d.miss[0].t.topic}（失 {d.miss[0].lost} 分）→
                        </button>
                      )}
                    </div>
                  ))}
                </>
              )}
              <p>
                只给实际写出的步骤计分。未作答计 0
                分。复习时先看漏掉的条件，隔一天遮住解析再写。
              </p>
              <button onClick={home}>查看今日冲刺计划</button>{" "}
              <button
                onClick={() => ask("reset")}
                disabled={testing || !!todo.length}
              >
                重新考试
              </button>
            </article>
          ) : (
            <article className="ex-question">
              <div className="ex-line">
                <b>
                  {names[q.sub]}　·　第 {single ? 41 : i + 1} 题　{q.points} 分
                </b>
                {!review && !single && (
                  <button
                    aria-pressed={a.flags.includes(i)}
                    onClick={() =>
                      write({
                        flags: a.flags.includes(i)
                          ? a.flags.filter((j) => j !== i)
                          : [...a.flags, i],
                      })
                    }
                  >
                    {a.flags.includes(i) ? "取消标记" : "标记复查"}
                  </button>
                )}
                {review && (
                  <b>{todo.includes(i) ? "待自评" : score(a, q, i) + " 分"}</b>
                )}
              </div>
              {(review || q.lab) && <h3>{q.topic}</h3>}
              <p className="ex-stem">{q.stem}</p>
              {q.options ? (
                q.options.map((s, j) => (
                  <button
                    className="ex-choice"
                    aria-pressed={a.selected[i] === j}
                    key={s}
                    disabled={review}
                    data-result={
                      review
                        ? j === q.key
                          ? "right"
                          : a.selected[i] === j
                            ? "lost"
                            : ""
                        : ""
                    }
                    onClick={() =>
                      write({ selected: { ...a.selected, [i]: j } })
                    }
                  >
                    <b>{"ABCD"[j]}</b>
                    {s}
                    {review && j === q.key ? "　✓ 正确答案" : ""}
                    {review && a.selected[i] === j ? "　你的选择" : ""}
                  </button>
                ))
              ) : (
                <>
                  <label>
                    {q.lab ? "设计思路和复杂度" : "分问作答，保留计算过程"}
                    <textarea
                      rows={q.lab ? 3 : 9}
                      maxLength={8000}
                      readOnly={review}
                      value={a.notes[i] || ""}
                      onChange={(e) =>
                        write({ notes: { ...a.notes, [i]: e.target.value } })
                      }
                    />
                  </label>
                  {q.lab && (
                    <>
                      <pre>{q.lab.pre}</pre>
                      <div className="ex-line">
                        <b>只写函数 · {a.lang === "c" ? "C11" : "C++17"}</b>
                        {!review && (
                          <select
                            aria-label="考试语言"
                            value={a.lang}
                            onChange={(e) =>
                              write({ lang: e.target.value as Attempt["lang"] })
                            }
                          >
                            <option value="c">C</option>
                            <option value="cpp">C++</option>
                          </select>
                        )}
                      </div>
                      {review ? (
                        <pre>{a.code || "未提交代码"}</pre>
                      ) : (
                        <AnswerBox
                          lab={q.lab}
                          change={(code) => {
                            write({ code });
                          }}
                          value={a.code}
                          dark={dark}
                        />
                      )}
                      <p>
                        样例输入　{q.lab.cases[0][0].replace(/\n/g, " / ")}
                        　预期输出　{q.lab.cases[0][1]}
                      </p>
                      {window.study408?.runCode ? (
                        <button
                          disabled={testing || !a.code.trim()}
                          onClick={() => test(review)}
                        >
                          {testing
                            ? "编译运行中…"
                            : review
                              ? "实测全部用例"
                              : "试跑公开样例"}
                        </button>
                      ) : (
                        <span>请使用桌面端编译</span>
                      )}
                      <small>
                        {" "}
                        仅运行自己编写的可信代码。输入与主函数已提供。
                      </small>
                      {sample && <pre role="status">{sample}</pre>}
                      {review && a.runs && <pre>{a.runs.join("\n")}</pre>}
                    </>
                  )}
                </>
              )}

              {review && (
                <div className="ex-answer">
                  <h3>{q.options ? "解题依据" : "按步骤核对答案"}</h3>
                  {q.options ? (
                    <>
                      <p>{q.why}</p>
                      {mode.id === "full" && <Variation key={i} n={i} />}
                    </>
                  ) : (
                    <>
                      {q.lab && (
                        <>
                          <p>
                            先实测，再对照思路 4 分、实现 9
                            分逐项自评。通过样例不能证明满足复杂度要求。
                          </p>
                          <details>
                            <summary>参考代码</summary>
                            <pre>{q.lab.solution}</pre>
                          </details>
                        </>
                      )}
                      {q.lab && a.runs && a.runs.length > 0 && (
                        <div style={{ marginBottom: 8 }}>
                          <button
                            type="button"
                            onClick={() => {
                              const passCount = a.runs!.filter((s) => s.startsWith("✓")).length;
                              const ratio = passCount / a.runs!.length;
                              const auto = autoGradeObjectiveSteps(
                                q.steps.map(([p, l]) => [p, l]),
                                a.notes[i] || "",
                                ratio,
                              );
                              if (auto.length > 0) {
                                const nextScores = q.steps.map((_, n) => {
                                  const hit = auto.find((x) => x.index === n);
                                  return hit ? hit.suggested : step(n);
                                });
                                patch({
                                  scores: { ...a.scores, [i]: nextScores },
                                  checked: a.checked.filter((n) => n !== i),
                                });
                              }
                            }}
                          >
                            按实测通过率预填客观代码得分点（仍保留手工核对）
                          </button>
                        </div>
                      )}
                      {q.steps.map(([max, label], j) => (
                        <label className="ex-mark" key={j}>
                          <span>{label}</span>
                          <select
                            aria-label={"第 " + (j + 1) + " 步自评分"}
                            disabled={!answered(a, q, i)}
                            value={step(j)}
                            onChange={(e) => {
                              const scores = q.steps.map((_, n) =>
                                n === j ? +e.target.value : step(n),
                              );
                              patch({
                                scores: { ...a.scores, [i]: scores },
                                checked: a.checked.filter((n) => n !== i),
                              });
                            }}
                          >
                            {Array.from({ length: max + 1 }, (_, n) => (
                              <option value={n} key={n}>
                                {n} / {max} 分
                              </option>
                            ))}
                          </select>
                        </label>
                      ))}
                      {answered(a, q, i) ? (
                        <button
                          className="ex-main"
                          onClick={() => {
                            patch({ checked: [...new Set([...a.checked, i])] });
                            const next = todo.find((n) => n !== i);
                            if (next !== undefined) go(next);
                            else show(true);
                          }}
                        >
                          {todo.some((n) => n !== i)
                            ? "保存并评下一题"
                            : "保存并查看成绩"}
                        </button>
                      ) : (
                        <p>本题未作答，计 0 分。</p>
                      )}
                    </>
                  )}
                  {q.lesson &&
                    (!q.options ||
                      [
                        1, 2, 3, 6, 7, 8, 10, 16, 18, 19, 23, 24, 25, 28, 29,
                        30, 31, 37, 38,
                      ].includes(i + 1)) && (
                      <button onClick={() => exit(q.lesson)}>
                        打开相关练习 →
                      </button>
                    )}
                </div>
              )}
              {!single && (
                <div className="ex-line">
                  <button disabled={!i} onClick={() => go(i - 1)}>
                    上一题
                  </button>
                  <button
                    className="ex-main"
                    onClick={() =>
                      i < 46 ? go(i + 1) : review ? show(true) : ask("submit")
                    }
                  >
                    {i < 46 ? "下一题" : review ? "成绩与复习" : "交卷"}
                  </button>
                </div>
              )}
            </article>
          )}
        </div>
      </div>
    </section>
  );
}
