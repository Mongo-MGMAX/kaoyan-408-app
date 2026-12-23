import { useState, useEffect } from "react";
import {
  GRAD_STREAK_TARGET,
  GRAD_THRESHOLD,
  isModeExposed,
  plan,
  guide,
  readList,
  track,
  save,
  today,
  type Log,
  type Result,
  type Mode,
} from "../data/sprint";
import { recordExposure } from "../data/smartVariants";
import type { QuestionItem } from "../types/uiBridge";

export function Sprint({
  bank,
  all,
  open,
  exit,
  openLab,
}: {
  bank: QuestionItem[];
  all: Mode[];
  open: (id: string) => void;
  exit: (id: string) => void;
  openLab?: (labId: string) => void;
}) {
  const [day, setDay] = useState(today);
  useEffect(() => {
    const t = setInterval(() => setDay(today()), 30000);
    return () => clearInterval(t);
  }, []);
  const [logs, setLogs] = useState(() => readList<Log>("log"));
  const rawHistory = readList<Result>("history");
  const history = track(rawHistory);
  const list = plan(rawHistory, bank, all, logs, day);
  const streak = history.at(-1)?.streak || 0;
  const recent = history.filter((r) => r.full && !r.pending).at(-1);
  const reservedPapers = all.filter((m) => m.reservedGraduation);
  const unseenGradNext = reservedPapers.find(
    (m) => !rawHistory.some((r) => r.id === m.id) && !isModeExposed(m, rawHistory),
  );
  const next =
    unseenGradNext ||
    all.find(
      (m) =>
        m.items.length === 47 &&
        m.reviewed !== false &&
        !rawHistory.some((r) => r.id === m.id) &&
        !isModeExposed(m, rawHistory),
    );
  const pending = history
    .slice()
    .reverse()
    .find((r) => r.pending);
  const tasks = list.filter(
    (t) => !logs.some((l) => l.day === day && l.key === t.key),
  );
  const estTotalMin = list.reduce((s, t) => s + (t.estMinutes ?? 4), 0);
  const [index, setIndex] = useState(0);
  const [pick, setPick] = useState<number>();
  const [reveal, show] = useState(false);
  const [error, setError] = useState(false);
  const [active, start] = useState(false);
  const current = list[index];
  const q = current?.q;
  const focus = (active ? current : tasks[0])?.topic;
  const [tip, lesson, fallbackLab] = guide(focus || "");
  const activeLabId = (active ? current : tasks[0])?.prereqLabId || fallbackLab;

  useEffect(() => {
    start(false);
    show(false);
    setPick(undefined);
    setIndex(0);
  }, [day]);

  const done = list.length - tasks.length;
  function go(n: number) {
    setIndex(n);
    setPick(undefined);
    show(false);
    start(true);
  }

  function mark(ok: boolean, i?: number) {
    const updated: Log[] = [
      ...logs.filter((l) => !(l.day === day && l.key === current.key)),
      {
        key: current.key,
        topic: current.topic,
        day,
        ok,
        source: "sprint",
        errorTag: current.errorTag,
      },
    ];
    try {
      save("log", updated);
      recordExposure([current.key], current.templateFamily, day % 31);
      setLogs(updated);
      setPick(i);
      show(true);
      setError(false);
    } catch {
      setError(true);
    }
  }

  const completed =
    current && logs.find((l) => l.key === current.key && l.day === day);
  const repeatedFails = focus
    ? logs.filter((l) => l.topic === focus && !l.ok).length
    : 0;

  return (
    <section className="sprint">
      <h2>125+ 冲刺计划与陌生卷毕业考试</h2>
      <p>
        {recent ? "上次整卷 " + recent.score + " 分 · " : ""}
        {streak >= GRAD_STREAK_TARGET
          ? `已通过陌生卷毕业达标（${streak} / ${GRAD_STREAK_TARGET}，继续维护复测）`
          : `陌生卷连续达标 ${streak} / ${GRAD_STREAK_TARGET}`}
        　·　仅统计不同未曝光整卷首次限时独立作答且 ≥ {GRAD_THRESHOLD} 分的成绩（125 恰好达标，含主观题自评，不保证真实考场分数）。
      </p>
      <p style={{ fontSize: 12.5, opacity: 0.85 }}>
        已预留隔离陌生毕业卷 {reservedPapers.length} 套（与日常刷题隔离）；未核分、用过提示、看过解析、重做、含已曝光题或未审卷均不计入连胜，有效新卷低于 {GRAD_THRESHOLD} 分将重置连胜。
      </p>
      {pending && (
        <button onClick={() => open(pending.id)}>
          继续分步核分 · {all.find((m) => m.id === pending.id)?.title}
        </button>
      )}
      <div className="ex-gap">
        <div className="ex-line">
          <b>
            {new Date().toLocaleDateString()}　今日任务　{done} / {list.length}（预计约 {estTotalMin} 分钟）
          </b>
          {tasks.length > 0 && (
            <button
              className="ex-main"
              onClick={() => go(list.indexOf(tasks[0]))}
            >
              {done ? "继续练习" : "开始练习"}
            </button>
          )}
        </div>
        <progress value={done} max={list.length || 1} />
        <p>
          {!list.length
            ? "等待本地题库。若题库未加载，请先做下方的四科模拟卷。"
            : !history.length
              ? "优先攻克组成原理与操作系统：先做专项热身，再用未曝光整卷定位弱项。"
              : tasks.length
                ? "按薄弱点与 1/3/7/14 天间隔复测排序。做完对照解析，写下漏看的条件。"
                : "今日练习已完成。明天按答题情况自动重新排题。"}
        </p>
        {focus && (
          <div>
            <b>
              先学 5 分钟 · {focus}
              {repeatedFails >= 2 ? "（多次出错 → 建议先回看先修课/动态实验）" : ""}
            </b>
            <p>
              {tip}{" "}
              {lesson && (
                <button onClick={() => exit(lesson)}>去练这节课 →</button>
              )}{" "}
              {activeLabId && openLab && (
                <button onClick={() => openLab(activeLabId)}>
                  打开配套动态实验 →
                </button>
              )}
            </p>
          </div>
        )}
        {list.map((t, i) => (
          <button
            key={t.key}
            aria-pressed={index === i && active}
            onClick={() => go(i)}
          >
            {tasks.includes(t)
              ? i + 1
              : logs.find((l) => l.day === day && l.key === t.key)?.ok
                ? "✓"
                : "×"}
            　{t.topic}
            {t.templateFamily ? " · 智能变式" : ""}
          </button>
        ))}
        {error && <p role="alert">记录未保存，请检查本机存储空间。</p>}
        {active && q && (
          <div key={day + current.key} className="ex-answer">
            <b>
              第 {index + 1} 题　{current.topic}
              {current.errorTag ? `（易错：${current.errorTag}）` : ""}
            </b>
            <p className="ex-stem">{q.stem}</p>
            {q.options
              ? q.options.map((o, j) => (
                  <button
                    className="ex-choice"
                    key={j}
                    disabled={!!completed}
                    data-result={
                      completed
                        ? j === q.key
                          ? "right"
                          : pick === j
                            ? "lost"
                            : ""
                        : ""
                    }
                    onClick={() => mark(j === q.key, j)}
                  >
                    {"ABCD"[j]}　{o}
                  </button>
                ))
              : !reveal &&
                !completed && (
                  <>
                    <p>先在纸上写出步骤与答案，再核对。</p>
                    <button onClick={() => show(true)}>核对思路</button>
                  </>
                )}
            {(completed || reveal) && (
              <>
                {completed && (
                  <b>{completed.ok ? "答对了" : "已记录，加入 1/3/7/14 天复习队列"}</b>
                )}
                <p>{q.why || q.steps.map((s) => s[1]).join("\n")}</p>
                {q.lab && <pre>{q.lab.solution}</pre>}
                {!completed ? (
                  <>
                    <button onClick={() => mark(false)}>还没掌握</button>
                    <button onClick={() => mark(true)}>独立答对</button>
                  </>
                ) : (
                  tasks.length > 0 && (
                    <button
                      className="ex-main"
                      onClick={() => go(list.indexOf(tasks[0]))}
                    >
                      下一题
                    </button>
                  )
                )}
                {q.lesson &&
                  (!q.options || current.key.startsWith("full:")) && (
                    <button onClick={() => exit(q.lesson)}>打开对应课程</button>
                  )}
                {current.prereqLabId && openLab && (
                  <button onClick={() => openLab(current.prereqLabId!)}>
                    去动态实验看推演 →
                  </button>
                )}
              </>
            )}
          </div>
        )}
      </div>
      <p>
        同类题优先选未曝光题，并自动插入经独立计算器验算的智能变式。答错次日起优先安排，连续答对后间隔 1、3、7、14 天复测；反复出错自动引导回先修课与动态实验。
      </p>
      {next && (
        <button className="ex-main" onClick={() => open(next.id)}>
          {next.reservedGraduation ? "开始陌生毕业卷 · " : "下次整卷 · "}
          {next.title}
        </button>
      )}
      <details>
        <summary>考试记录与毕业追溯　{history.length} 次（历史成绩已保留并按 125 阈值重算）</summary>
        {history
          .slice()
          .reverse()
          .map((r) => (
            <p key={r.id + r.start}>
              {new Date(r.end).toLocaleDateString()}　
              {all.find((m) => m.id === r.id)?.title || r.id}　
              {r.pending ? "待分步自评" : r.score + " / " + (r.full ? 150 : 13)}　
              [{r.gradReason}]
            </p>
          ))}
      </details>
      <h3>历年限时复测（2021–2025 已审卷 · 综合题均含分步评分细则）</h3>
      <p>
        本地整理卷，180 分钟。部分图题用文字还原。综合题按分步得分点逐项核分（2026 含争议第 17 题、2027 仍待核，均不计入毕业达标）。
      </p>
      {all
        .filter((m) => m.id.startsWith("year-"))
        .map((m) => (
          <button key={m.id} onClick={() => open(m.id)}>
            {m.title} →
          </button>
        ))}
    </section>
  );
}
