import { useEffect, useState, type RefObject } from "react";
import { Decoration, EditorView } from "@codemirror/view";
import { Compartment } from "@codemirror/state";
import { Play, Pause, RotateCcw, X } from "lucide-react";
import type { TraceResult } from "../types/uiBridge";
import "./practice.css";

export const traceLine = new Compartment();
function explain(line: string, tip: string) {
  if (tip) return tip;
  if (/scanf|cin\s*>>/.test(line))
    return "从输入区读取数据。下一步查看哪些变量接收了新值。";
  if (/printf|puts\(|cout\s*<<|putchar/.test(line))
    return "这里要输出数据。试着从当前变量推算，最后一步可以核对输出。";
  if (/\.push(_back)?\(/.test(line))
    return "即将放入新元素，注意容器里哪一端发生了变化。";
  if (/\.pop(_back)?\(/.test(line))
    return "移走一个元素。下一步看容器中还剩下哪些值。";
  if (/\b(if|else if)\s*\(/.test(line))
    return "先判断条件是否成立，再看下一步会走到哪一行。";
  if (/\b(while|for)\s*\(/.test(line))
    return "在循环头检查条件。观察计数器，想想何时会退出循环。";
  if (/\breturn\b/.test(line))
    return "把结果交给调用者。主函数返回后程序结束。";
  if (/\b(int|char|double|long|vector|stack|queue|Node)\b/.test(line))
    return "留意新变量从哪里得到初值，执行后在下方核对。";
  return "高亮行即将执行，点下一步对比执行前后的局部变量。";
}
function Values({
  value,
  old,
  name,
  code,
}: {
  value: string;
  old?: string;
  name: string;
  code: string;
}) {
  const parts = (s: string) =>
    /^[\[{][^{}[\]]*[\]}]$/.test(s)
      ? s.slice(1, -1).split(", ").filter(Boolean)
      : [];
  const arr = parts(value),
    before = parts(old || "");
  const sym = name.replace(/[^a-zA-Z0-9_]/g, "_");
  const kind = new RegExp("\\bstack<[^;]+?>\\s*" + sym + "\\b").test(code)
    ? "栈底 → 栈顶"
    : new RegExp("\\bqueue<[^;]+?>\\s*" + sym + "\\b").test(code)
      ? "队首 → 队尾"
      : "";
  const removed =
    before.length === arr.length + 1 && kind && before.length <= 16;
  return (
    <div className="trace-var" data-changed={value !== old}>
      <b>{name}</b>
      {kind && <small>{kind}</small>}
      {removed && (
        <small>
          已移出 {kind.startsWith("栈") ? before.at(-1) : before[0]}
        </small>
      )}
      {arr.length ? (
        <div className="trace-cells">
          {arr.map((x, i) => (
            <code key={i} data-new={x !== before[i]} title={"下标 " + i}>
              {x}
            </code>
          ))}
        </div>
      ) : (
        <code>
          {old !== undefined &&
            old !== value &&
            old.length < 15 &&
            value.length < 25 && <del>{old} → </del>}
          {value === "[]" ? "空" : value}
        </code>
      )}
    </div>
  );
}
export function CodeReplay({
  data,
  editor,
  code,
  anchor,
  why,
  close,
}: {
  data: TraceResult | string;
  editor: RefObject<EditorView | null>;
  code: string;
  anchor: string;
  why: string;
  close: () => void;
}) {
  const [i, seek] = useState(0),
    [playing, play] = useState(false),
    [speed, pace] = useState(1100);
  const trace = typeof data === "string" ? null : data;
  const count = trace?.frames.length || 0;
  const frame = trace?.frames[i],
    prev = trace?.frames[i - 1];
  const text = frame ? code.split("\n")[frame.line - 1]?.trim() || "" : "";
  const lines = code.split("\n");
  const marker = lines.findIndex((l) => l.includes("// 关键一步"));
  const anchorStep =
    trace?.frames.findIndex(
      (x) =>
        x.line > marker + 1 && !!anchor && lines[x.line - 1]?.includes(anchor),
    ) ?? -1;
  const vars = Object.entries(frame?.vars || {});
  const before = frame?.fn === prev?.fn ? prev?.vars : {};
  function move(n: number) {
    play(false);
    seek(n);
  }
  useEffect(() => {
    if (!playing || i >= count) {
      play(false);
      return;
    }
    const t = setTimeout(() => seek(i + 1), speed);
    return () => clearTimeout(t);
  }, [i, speed, count, playing]);
  useEffect(() => {
    const v = editor.current;
    if (!v || !frame || frame.line > v.state.doc.lines) return;
    const pos = v.state.doc.line(frame.line).from;
    v.dispatch({
      effects: [
        traceLine.reconfigure(
          EditorView.decorations.of(
            Decoration.set([
              Decoration.line({ class: "demo-current" }).range(pos),
            ]),
          ),
        ),
        EditorView.scrollIntoView(pos, { y: "center" }),
      ],
    });
    return () => {
      if (editor.current === v)
        v.dispatch({ effects: traceLine.reconfigure([]) });
    };
  }, [editor, frame]);
  return (
    <aside className="trace-pane" aria-label="代码演示模拟">
      <div className="trace-heading">
        <b>演示模拟</b>
        <span>
          {trace && (i === count ? "演示结束" : i + 1 + " / " + count)}
        </span>
        <button aria-label="关闭演示" onClick={close}>
          <X size={16} />
        </button>
      </div>
      {typeof data === "string" ? (
        <p role="status">{data}</p>
      ) : (
        <>
          <div className="trace-controls">
            <button disabled={!i} onClick={() => move(i - 1)}>
              上一步
            </button>
            <button
              className="trace-auto"
              onClick={() => {
                if (i >= count) seek(0);
                play(!playing);
              }}
            >
              {playing ? (
                <Pause size={14} />
              ) : i === count ? (
                <RotateCcw size={14} />
              ) : (
                <Play size={14} />
              )}
              {playing ? "暂停" : i === count ? "重播" : "播放"}
            </button>
            <button disabled={i === count} onClick={() => move(i + 1)}>
              下一步
            </button>
            <select
              aria-label="演示速度"
              value={speed}
              onChange={(e) => pace(+e.target.value)}
            >
              <option value="2000">慢速</option>
              <option value="1100">常速</option>
              <option value="430">快速</option>
            </select>
          </div>
          <input
            type="range"
            aria-label="演示进度"
            min={0}
            max={count}
            value={i}
            onChange={(e) => move(+e.target.value)}
          />
          <div className="trace-body" key={i}>
            {frame ? (
              <>
                <div className="trace-heading">
                  <b>
                    {frame.fn} · 第 {frame.line} 行执行前
                  </b>
                  {anchorStep >= 0 && (
                    <button onClick={() => move(anchorStep)}>到关键行</button>
                  )}
                </div>
                <pre>{text}</pre>
                <p>
                  {explain(
                    text,
                    frame.line > marker + 1 && anchor && text.includes(anchor)
                      ? why
                      : "",
                  )}
                </p>
                <small>局部变量 · 变化项高亮</small>
                {vars.length ? (
                  vars
                    .sort(
                      ([a, x], [b, y]) =>
                        Number(y !== before?.[b]) - Number(x !== before?.[a]),
                    )
                    .map(([name, value]) => (
                      <Values
                        key={name}
                        name={name}
                        code={code}
                        value={value}
                        old={before?.[name]}
                      />
                    ))
                ) : (
                  <p>当前还没有可显示的变量。</p>
                )}
              </>
            ) : (
              <>
                <b>
                  {data.limited
                    ? "已到演示步数上限，请缩小输入。"
                    : data.exit === 0
                      ? "运行完成"
                      : "程序提前结束，请检查输入或代码。"}
                </b>
                <p>程序输出</p>
                <pre>{data.output || "无输出"}</pre>
                {why && <p>{why}</p>}
                <button onClick={() => move(0)}>回到开头</button>
              </>
            )}
            <small>
              调试演示会合并重复停靠，长数组只看前几项。未赋值的局部变量可能显示占位值。
            </small>
          </div>
        </>
      )}
    </aside>
  );
}
