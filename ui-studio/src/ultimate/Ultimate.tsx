import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  Check,
  CheckCircle2,
  CircleAlert,
  Clock3,
  RotateCcw,
  Swords,
} from "lucide-react";
import { groups, items, type Item } from "./bank";
import { subjects, type Subject } from "./model";
import {
  KEY,
  fresh,
  readRecord,
  judge,
  beginRetest,
  checkReason,
  canSubmit,
  readInt,
  ready,
  enough,
  type Entry,
  type RecordBook,
} from "./progress";
import "./ultimate.css";

const short = { CO: "计算机组成原理", OS: "操作系统", DS: "数据结构", CN: "计算机网络" };
const statuses = {
  initial: "首轮",
  proof: "核对推导",
  revise: "需订正",
  wait: "等待复测",
  retest: "变式复测",
  done: "已掌握",
};
const pad = (x: number) => String(x).padStart(2, "0");
const deadline = (time: number) => {
  const d = new Date(time);
  return (
    d.getMonth() +
    1 +
    " 月 " +
    d.getDate() +
    " 日 " +
    pad(d.getHours()) +
    ":" +
    pad(d.getMinutes())
  );
};
function tick(e: Entry | undefined, now: number) {
  if (ready(e, now)) return "due";
  if (e?.stage === "revise" || (e?.failures && e.stage === "initial"))
    return "wrong";
  return e?.stage || "initial";
}
function firstRead() {
  try {
    return readRecord(localStorage.getItem(KEY));
  } catch {
    return readRecord(null);
  }
}
import Exam from "./Exam";
export default function Ultimate() {
  const [legacy, setLegacy] = useState(false);
  return legacy ? (
    <Legacy back={() => setLegacy(false)} />
  ) : (
    <Exam legacy={() => setLegacy(true)} />
  );
}
function Legacy({ back }: { back: () => void }) {
  const [book, setBook] = useState<RecordBook>(firstRead);
  const [issue, setIssue] = useState(false);
  const [subject, setSubject] = useState<Subject | "">("");
  const [filter, setFilter] = useState("");
  const [now, setNow] = useState(Date.now);
  const solution = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const { cursor, byId } = book;
  const active = items.find((x) => x.id === cursor)!;
  const group = groups.find((g) => g.items.includes(active))!;
  const e = byId[cursor] || fresh();
  const form = active.forms[e.variant];
  const locked = e.stage !== "initial" && e.stage !== "retest";
  const due = items
    .filter((x) => ready(byId[x.id], now))
    .sort((a, b) => byId[a.id].due - byId[b.id].due);
  const mastered = items.filter((x) => byId[x.id]?.stage === "done").length;
  const passed = items.filter(
    (x) => byId[x.id]?.stage === "wait" || byId[x.id]?.variant === 1,
  ).length;
  const matches = (x: Item) => {
    const entry = byId[x.id];
    if (subject && subject !== x.subject) return false;
    if (filter === "due") return ready(entry, now);
    if (filter === "work")
      return Boolean(entry?.failures) && entry.stage !== "done";
    if (filter === "new")
      return !entry || (entry.stage === "initial" && !entry.failures);
    if (filter === "proof") return entry?.stage === "proof";
    return true;
  };
  const shown = groups.filter((g) => g.items.some(matches));
  function update(value: Entry) {
    setBook({ ...book, byId: { ...byId, [cursor]: value } });
  }
  function go(x: Item) {
    setBook((prev) => ({ ...prev, cursor: x.id }));
  }
  function choose(x: Subject | "", f: string) {
    setSubject(x);
    setFilter(f);
  }
  function next() {
    const i = items.indexOf(active);
    const after = [...items.slice(i + 1), ...items.slice(0, i)];
    const target =
      after.find(
        (x) =>
          matches(x) &&
          (!byId[x.id] ||
            !["done", "wait"].includes(byId[x.id].stage) ||
            ready(byId[x.id], now)),
      ) ||
      after.find(matches) ||
      after.find((x) => byId[x.id]?.stage !== "done");
    if (target) {
      if (!matches(target)) choose("", "");
      go(target);
    }
  }
  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(book));
      setIssue(false);
    } catch {
      setIssue(true);
    }
  }, [book]);
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 10000);
    return () => clearInterval(t);
  }, []);
  useEffect(() => {
    list.current
      ?.querySelector("[aria-current=true]")
      ?.scrollIntoView({ block: "nearest" });
  }, [cursor, subject, filter]);
  useEffect(() => {
    if (locked) solution.current?.scrollIntoView({ block: "nearest" });
  }, [e.stage, locked]);
  const countLabel = shown.reduce(
    (n, g) => n + g.items.filter(matches).length,
    0,
  );
  const nextDisabled = !items.some(
    (x) => x !== active && (matches(x) || byId[x.id]?.stage !== "done"),
  );
  return (
    <section className="ug" aria-label="408 综合冲刺与预测（数值推演模式）">
      <header className="ug-head">
        <div className="ug-logo">
          <Swords size={21} />
        </div>
        <div>
          <h1>旧版推演</h1>
          <small>
            {groups.length} 组材料 · {items.length} 道原创推演题
          </small>
        </div>
        <div className="ug-score">
          <button className="back-paper" onClick={back}>
            返回仿真题
          </button>
          <span>
            首轮通过 <b>{passed}</b>
          </span>
          <button
            disabled={!due.length}
            onClick={() => {
              choose("", "due");
              go(due[0]);
            }}
          >
            到期复测 <b>{due.length}</b>
          </button>
          <span>
            已掌握 <b>{mastered}</b> / {items.length}
          </span>
        </div>
      </header>
      {issue && (
        <div role="alert">无法保存到本机。请先复制推导，避免离开后丢失。</div>
      )}
      <div className="ug-body">
        <aside>
          <div className="ug-filter">
            <select
              aria-label="筛选学科"
              value={subject}
              onChange={(event) =>
                choose(event.target.value as Subject | "", filter)
              }
            >
              <option value="">全部学科</option>
              {(Object.keys(short) as Subject[]).map((s) => (
                <option key={s} value={s}>
                  {subjects[s]}
                </option>
              ))}
            </select>
            <select
              aria-label="筛选进度"
              value={filter}
              onChange={(event) => choose(subject, event.target.value)}
            >
              <option value="">全部进度</option>
              <option value="new">待挑战</option>
              <option value="work">错题回练</option>
              <option value="proof">待核对</option>
              <option value="due">到期复测</option>
            </select>
          </div>
          <div className="ug-count">
            材料目录{" "}
            <span>
              {shown.length} 组 · {countLabel} 题
            </span>
          </div>
          <div className="ug-catalog" ref={list}>
            {!shown.length && (
              <div className="ug-empty">
                当前没有符合条件的题。
                <button onClick={() => choose("", "")}>查看全部</button>
              </div>
            )}
            {shown.map((g) => (
              <button
                key={g.name}
                aria-current={g === group}
                onClick={() =>
                  go(
                    g.items.find(
                      (x) =>
                        matches(x) &&
                        !["done", "wait"].includes(tick(byId[x.id], now)),
                    ) || g.items.find(matches)!,
                  )
                }
              >
                <span className="ug-kicker">
                  <span>
                    {pad(groups.indexOf(g) + 1)}　{short[g.subject]}
                  </span>
                  <span className="ug-dots" aria-label="四题进度">
                    {g.items.map((x) => (
                      <i
                        data-mark={tick(byId[x.id], now)}
                        key={x.id}
                        title={
                          x.title +
                          " · " +
                          (ready(byId[x.id], now)
                            ? "可复测"
                            : statuses[byId[x.id]?.stage || "initial"])
                        }
                      />
                    ))}
                  </span>
                </span>
                <strong>{g.name}</strong>
              </button>
            ))}
          </div>
        </aside>
        <div className="ug-scroll" key={cursor + e.variant}>
          <article>
            <div className="ug-line">
              <span className="ug-key">
                {subjects[group.subject]}　/　材料{" "}
                {pad(groups.indexOf(group) + 1)}
              </span>
              <button
                className="ug-link"
                onClick={next}
                disabled={nextDisabled}
              >
                下一题 <ArrowRight size={15} />
              </button>
            </div>
            <h2>{group.name}</h2>
            <p className="ug-context">{form.context}</p>
            <div className="ug-tabs">
              {group.items.map((x, i) => (
                <button
                  aria-pressed={cursor === x.id}
                  onClick={() => go(x)}
                  key={x.id}
                  title={x.title}
                  data-mark={tick(byId[x.id], now)}
                >
                  第 {i + 1} 题{" "}
                  {byId[x.id]?.stage === "done" ? (
                    <Check size={14} />
                  ) : (
                    <i data-mark={tick(byId[x.id], now)} />
                  )}
                </button>
              ))}
            </div>
            <div className="ug-question">
              <h3>{active.title}</h3>
              <span data-mark={tick(e, now)}>
                {active.id} ·{" "}
                {ready(e, now) && locked ? "可复测" : statuses[e.stage]}
              </span>
            </div>
            <p>{form.prompt}</p>
            <form
              onSubmit={(event) => {
                event.preventDefault();
                update(judge(active, e));
              }}
            >
              <div className="ug-answers">
                {form.labels.map((label, i) => {
                  const v = e.fields[i] || "",
                    bad = v !== "" && !Number.isFinite(readInt(v)),
                    wrong = locked && readInt(v) !== form.answer[i];
                  return (
                    <label key={label}>
                      {label}
                      <input
                        type="text"
                        autoComplete="off"
                        maxLength={18}
                        readOnly={locked}
                        value={v}
                        placeholder="填整数"
                        aria-invalid={bad || wrong}
                        onChange={(event) => {
                          const fields = form.labels.map((_, j) =>
                            j === i ? event.target.value : e.fields[j] || "",
                          );
                          update({ ...e, fields });
                        }}
                      />
                      {bad ? (
                        <small className="ug-red">请填十进制整数</small>
                      ) : (
                        locked && (
                          <small className={wrong ? "ug-red" : "ug-green"}>
                            {wrong ? "应为 " + form.answer[i] : "✓ 正确"}
                          </small>
                        )
                      )}
                    </label>
                  );
                })}
              </div>
              <label className="ug-proof">
                关键推导 <small>提交后对照解析自查</small>
                <textarea
                  readOnly={locked}
                  value={e.proof}
                  maxLength={2000}
                  rows={3}
                  placeholder="写出计算式、关键状态或反例，至少 8 个非空白字符。"
                  onChange={(event) =>
                    update({ ...e, proof: event.target.value })
                  }
                />
              </label>
              {!locked && (
                <div className="ug-line ug-actions">
                  <small>
                    每空都要算对。推导核对通过后，隔 24 小时做变式。
                  </small>
                  <button
                    className="ug-primary"
                    disabled={!canSubmit(active, e)}
                  >
                    提交判卷
                  </button>
                </div>
              )}
            </form>
            {locked && (
              <div className="ug-result" ref={solution} role="status">
                <h4>
                  {e.stage === "revise" ? (
                    <>
                      <CircleAlert size={17} />
                      需要订正
                    </>
                  ) : (
                    <>
                      <CheckCircle2 size={17} />
                      数值全对
                    </>
                  )}
                </h4>
                <p>{form.solution}</p>
                {e.stage === "proof" && (
                  <>
                    <p>
                      你的推导能解释每个结果吗？猜中、漏掉边界或看过答案都选「需要重做」。
                    </p>
                    <div className="ug-buttons">
                      <button
                        onClick={() =>
                          update(checkReason(e, false, Date.now()))
                        }
                      >
                        需要重做
                      </button>
                      <button
                        className="ug-primary"
                        onClick={() => update(checkReason(e, true, Date.now()))}
                      >
                        推导一致，确认通过
                      </button>
                    </div>
                  </>
                )}
                {e.stage === "revise" && (
                  <>
                    <label>
                      第 {e.failures} 次失误 · 写下错误原因和修正方法
                      <textarea
                        rows={2}
                        maxLength={600}
                        value={e.note}
                        placeholder="至少 8 个非空白字符。订正后从首轮重新挑战。"
                        onChange={(event) =>
                          update({ ...e, note: event.target.value })
                        }
                      />
                    </label>
                    <button
                      disabled={!enough(e.note)}
                      onClick={() => update(fresh(e.failures, e.note))}
                    >
                      <RotateCcw size={15} />
                      订正后重做首轮
                    </button>
                  </>
                )}
                {e.stage === "wait" &&
                  (ready(e, now) ? (
                    <button
                      className="ug-primary"
                      onClick={() => update(beginRetest(e, Date.now()))}
                    >
                      开始变式复测
                    </button>
                  ) : (
                    <div className="ug-wait">
                      <Clock3 size={16} />
                      已通过首轮，{deadline(e.due)} 开放变式复测。
                    </div>
                  ))}
                {e.stage === "done" && (
                  <strong className="ug-green">变式复测通过 · 已掌握</strong>
                )}
                {e.note && e.stage !== "revise" && <p>上次订正　{e.note}</p>}
                {e.stage !== "proof" && (
                  <button
                    className="ug-link"
                    disabled={nextDisabled}
                    onClick={next}
                  >
                    下一题 <ArrowRight size={15} />
                  </button>
                )}
              </div>
            )}
            <details>
              <summary>如何判定掌握</summary>
              <p>
                每组四题共用一份材料。每道题按自己的进度切换首轮和变式，切题时请重新读条件。输入十进制整数，不加单位。软件只判数值，你负责逐步核对推导。首轮通过至少
                24
                小时后，独立做对变式并核对推导才算掌握。任何一轮失误都要订正，重新通过首轮再等
                24 小时。进度保存在本机，独立于模考成绩。
              </p>
            </details>
          </article>
        </div>
      </div>
    </section>
  );
}
