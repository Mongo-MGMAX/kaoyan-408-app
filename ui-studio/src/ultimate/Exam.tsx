import { useState, useEffect, useRef } from "react";
import { Swords, ArrowRight } from "lucide-react";
import {
  papers,
  KEY,
  order,
  letters,
  grade,
  blank,
  retry,
  type Answer,
  type Paper,
} from "./papers";
import { subjects } from "./model";
import { annotate408Terms } from "../utils/termGlossary";
import "./exam.css";

const bigCount = papers.filter((p) => p.big).length;

type Book = {
  cursor: string;
  records: Record<string, Answer>;
  notes: Record<string, string>;
};
function restore(): Book {
  const empty = { cursor: papers[0].id, records: {}, notes: {} };
  try {
    const r = JSON.parse(localStorage.getItem(KEY) || "null");
    return r?.records && r.notes && papers.some((p) => p.id === r.cursor)
      ? r
      : empty;
  } catch {
    return empty;
  }
}
const isDue = (r?: Answer, now = Date.now()) =>
  r?.phase === "wait" && now >= r.due;
function status(r: Answer | undefined, now: number) {
  if (!r) return "未作答";
  if (isDue(r, now)) return "可复测";
  if (r.phase === "edit")
    return r.variant ? "变式复测" : r.errors ? "重练" : "作答中";
  return { wait: "已通过", done: "已掌握", mark: "待自评", miss: "待订正" }[
    r.phase
  ];
}
export default function Exam({ legacy }: { legacy: () => void }) {
  const [book, save] = useState(restore);
  const [now, clock] = useState(Date.now);
  const [sub, setSub] = useState("");
  const [kind, setKind] = useState("");
  const [failed, setFailed] = useState(false);
  const list = useRef<HTMLDivElement>(null),
    result = useRef<HTMLDivElement>(null);
  const { cursor, records, notes } = book;
  const x = papers.find((p) => p.id === cursor)!;
  const r = records[cursor] || blank(),
    q = x.forms[r.variant],
    locked = r.phase !== "edit";
  const due = papers.filter(
    (p) =>
      isDue(records[p.id], now) ||
      (records[p.id]?.phase === "edit" && records[p.id]?.variant === 1),
  );
  function matches(p: Paper, s = sub, k = kind) {
    const a = records[p.id];
    if (s && p.subject !== s) return false;
    switch (k) {
      case "big":
        return p.big;
      case "single":
        return !p.big;
      case "review":
        return !!a?.errors && a.phase !== "done";
      case "new":
        return !a;
      case "due":
        return due.includes(p);
      case "mark":
        return a?.phase === "mark";
      default:
        return true;
    }
  }
  const shown = papers.filter((p) => matches(p));
  function go(p: Paper) {
    save({ ...book, cursor: p.id });
  }
  function filter(s: string, k: string) {
    setSub(s);
    setKind(k);
    const first = papers.find((p) => matches(p, s, k));
    if (first && !matches(x, s, k)) go(first);
  }
  function put(a: Answer) {
    const copy = { ...records, [cursor]: a };
    save({
      ...book,
      records: copy,
      notes:
        r.phase === "miss" && a.phase === "edit"
          ? { ...notes, [cursor]: r.note }
          : notes,
    });
  }
  function next() {
    const i = papers.indexOf(x);
    const rest = [...papers.slice(i + 1), ...papers.slice(0, i)].filter((p) =>
      matches(p),
    );
    const p =
      rest.find(
        (p) =>
          !records[p.id] || records[p.id].phase === "edit" || due.includes(p),
      ) || rest[0];
    if (p) go(p);
    else filter("", "");
  }
  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(book));
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }, [book]);
  useEffect(() => {
    const t = setInterval(() => clock(Date.now()), 10000);
    return () => clearInterval(t);
  }, []);
  useEffect(() => {
    list.current
      ?.querySelector("[aria-current=true]")
      ?.scrollIntoView({ block: "nearest" });
  }, [cursor, sub, kind]);
  useEffect(() => {
    if (locked) result.current?.scrollIntoView({ block: "nearest" });
  }, [r.phase, locked]);
  const can = x.big
    ? q.parts.every((_, i) => r.text[i]?.trim())
    : r.choice >= 0;
  const pass = papers.filter((p) => records[p.id]?.phase === "done").length;
  const [y, no] = q.ref.split("-");
  const score = x.big
    ? r.grades.reduce((s, t) => s + t, 0)
    : r.choice === q.correct
      ? 2
      : 0;
  return (
    <section className="ug sim408" aria-label="408 综合冲刺与预测">
      <header className="ug-head">
        <div className="ug-logo">
          <Swords size={20} />
        </div>
        <div>
          <h1>408 综合冲刺与预测</h1>
          <small>408 仿真训练 · {papers.length - bigCount} 道单选 · {bigCount} 道综合</small>
        </div>
        <div className="ug-score">
          <button onClick={() => filter("", "due")} disabled={!due.length}>
            到期复测 <b>{due.length}</b>
          </button>
          <span>
            掌握 <b>{pass}</b> / {papers.length}
          </span>
          <button className="legacy-go" onClick={legacy}>
            旧版推演
          </button>
        </div>
      </header>
      {failed && <div role="alert">本机存储不可用，离开前请保存作答。</div>}
      <div className="ug-body">
        <aside>
          <div className="ug-filter">
            <select
              value={sub}
              aria-label="筛选学科"
              onChange={(e) => filter(e.target.value, kind)}
            >
              <option value="">全部学科</option>
              {order.map((s) => (
                <option key={s} value={s}>
                  {subjects[s]}
                </option>
              ))}
            </select>
            <select
              value={kind}
              aria-label="题型或状态"
              onChange={(e) => filter(sub, e.target.value)}
            >
              <option value="">全部题目</option>
              <option value="single">单项选择</option>
              <option value="big">综合应用</option>
              <option value="new">未作答</option>
              <option value="review">错题回练</option>
              <option value="mark">待自评</option>
              <option value="due">到期复测</option>
            </select>
          </div>
          <div className="ug-count">
            训练目录 <span>{shown.length} 题</span>
          </div>
          <div className="ug-catalog" ref={list}>
            {shown.map((p) => (
              <button key={p.id} aria-current={p === x} onClick={() => go(p)}>
                <span className="ug-kicker">
                  <span>
                    {p.id} · {p.big ? "综合" : "单选"}
                  </span>
                  <span
                    className={
                      records[p.id]?.phase === "miss"
                        ? "ug-red"
                        : records[p.id]?.phase === "done"
                          ? "ug-green"
                          : ""
                    }
                  >
                    {status(records[p.id], now)}
                  </span>
                </span>
                <strong>{p.title}</strong>
              </button>
            ))}
            {!shown.length && (
              <div className="ug-empty">
                该筛选下暂无题目。
                <button onClick={() => filter("", "")}>查看全部</button>
              </div>
            )}
          </div>
        </aside>
        <div className="ug-scroll" key={cursor + "-" + r.variant}>
          <article>
            <div className="ug-line">
              <span className="ug-key">
                {subjects[x.subject]}　/　{x.id}　·　
                {r.variant ? "变式复测" : "首轮训练"}
              </span>
              <button className="ug-link" onClick={next}>
                下一题 <ArrowRight size={15} />
              </button>
            </div>
            <h2>{q.title}</h2>
            <div className="paper-meta">
              {x.big ? "综合应用题" : "单项选择题"} · {x.points}{" "}
              分　｜　原创模拟，题型参考本地 20{y} 年回忆卷第 {Number(no)} 题
            </div>
            <p className="ug-context">{q.stem}</p>
            {!x.big ? (
              <fieldset disabled={locked}>
                <legend>请选择一项</legend>
                {q.options.map((o, i) => (
                  <label
                    key={i}
                    className={
                      "paper-opt " +
                      (locked && q.correct === i
                        ? "good"
                        : r.choice === i
                          ? locked
                            ? "bad"
                            : "picked"
                          : "")
                    }
                  >
                    <input
                      type="radio"
                      name="answer"
                      checked={r.choice === i}
                      onChange={() => put({ ...r, choice: i })}
                    />
                    <b>{letters[i]}</b>
                    <span>{o}</span>
                    {locked && (i === q.correct || i === r.choice) && (
                      <strong>{i === q.correct ? "正确" : "误选"}</strong>
                    )}
                  </label>
                ))}
              </fieldset>
            ) : (
              q.parts.map(([ask, pts], i) => (
                <label key={i} className="paper-ask">
                  （{i + 1}）{ask}（{pts} 分）
                  <textarea
                    rows={i === 1 ? 5 : 3}
                    readOnly={locked}
                    maxLength={6000}
                    placeholder="写出主要步骤、理由或代码"
                    value={r.text[i] || ""}
                    onChange={(e) =>
                      put({
                        ...r,
                        text: q.parts.map((_, j) =>
                          i === j ? e.target.value : r.text[j] || "",
                        ),
                      })
                    }
                  />
                </label>
              ))
            )}
            {!locked ? (
              <div className="ug-line ug-actions">
                <small>
                  {x.big
                    ? "逐问作答，提交后按参考解答自评。"
                    : "选定后再提交，提交后展示解析。"}
                </small>
                <button
                  className="ug-primary submit-paper"
                  disabled={!can}
                  onClick={() => put(grade(x, r, Date.now()))}
                >
                  {x.big ? "提交并自评" : "提交判卷"}
                </button>
              </div>
            ) : (
              <div className="ug-result" ref={result} role="status">
                <h4>
                  {r.phase === "mark"
                    ? "逐问自评 · 对照步骤给分"
                    : (r.phase === "miss"
                        ? "需要订正"
                        : r.phase === "done"
                          ? "已掌握"
                          : "首轮通过") +
                      "　" +
                      score +
                      " / " +
                      x.points +
                      " 分"}
                </h4>
                {!x.big ? (
                  <p>
                    正确选项 {letters[q.correct]}。{annotate408Terms(q.why)}
                  </p>
                ) : (
                  q.parts.map(([ask, pts, sol], i) => (
                    <div key={i} className="paper-sol">
                      <b>
                        （{i + 1}）{ask}
                      </b>
                      <details>
                        <summary>核对我的作答</summary>
                        <p>{r.text[i]}</p>
                      </details>
                      <p>{sol}</p>
                      <label>
                        本问得分　
                        <select
                          aria-label={"第" + (i + 1) + "问得分"}
                          disabled={r.phase !== "mark"}
                          value={r.grades[i] ?? -1}
                          onChange={(e) =>
                            put({
                              ...r,
                              grades: q.parts.map((_, j) =>
                                i === j
                                  ? Number(e.target.value)
                                  : (r.grades[j] ?? -1),
                              ),
                            })
                          }
                        >
                          <option value={-1}>请选择</option>
                          {Array.from({ length: pts + 1 }, (_, j) => (
                            <option key={j} value={j}>
                              {j} / {pts}
                            </option>
                          ))}
                        </select>
                      </label>
                    </div>
                  ))
                )}
                {notes[cursor] && <p>上次错因　{notes[cursor]}</p>}
                {r.phase === "mark" && (
                  <button
                    className="ug-primary confirm-paper"
                    disabled={!q.parts.every((_, i) => r.grades[i] >= 0)}
                    onClick={() => put(grade(x, r, Date.now()))}
                  >
                    确认自评分数
                  </button>
                )}
                {r.phase === "miss" && (
                  <>
                    <label>
                      记录错因后重练
                      <textarea
                        rows={2}
                        value={r.note}
                        maxLength={400}
                        placeholder="哪一步判断错了？"
                        onChange={(e) => put({ ...r, note: e.target.value })}
                      />
                    </label>
                    <button
                      disabled={!r.note.trim()}
                      className="redo-paper"
                      onClick={() => put(retry(r, Date.now()))}
                    >
                      重新练习
                    </button>
                  </>
                )}
                {r.phase === "wait" &&
                  (isDue(r, now) ? (
                    <button
                      className="ug-primary retest-paper"
                      onClick={() => put(retry(r, Date.now()))}
                    >
                      开始变式复测
                    </button>
                  ) : (
                    <p>
                      变式复测于 {new Date(r.due).toLocaleString("zh-CN")}{" "}
                      开放。
                    </p>
                  ))}
                {r.phase !== "mark" && (
                  <button className="ug-link" onClick={next}>
                    下一题 <ArrowRight size={15} />
                  </button>
                )}
              </div>
            )}
            <details>
              <summary>掌握标准与成绩说明</summary>
              <p>
                单选自动判分，综合题按分问自评，等价解法可给分。首轮满分 24
                小时后开放变式，复测满分计入掌握。失分后先订正，再从首轮开始。训练成绩独立保存，不计入整卷模考。
              </p>
            </details>
          </article>
        </div>
      </div>
    </section>
  );
}
