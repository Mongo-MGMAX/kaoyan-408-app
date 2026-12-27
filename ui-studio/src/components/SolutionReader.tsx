import { useMemo, useState, type ReactNode } from "react";
import { cppLanguage } from "@codemirror/lang-cpp";
import { classHighlighter, highlightCode } from "@lezer/highlight";
import { ChevronDown, MessageSquareText, MoveHorizontal } from "lucide-react";
import { annotateCppCode } from "../utils/codeAnnotator";
import { annotate408Terms } from "../utils/termGlossary";

// Use the editor's own C++ parser, with selectable text and no second editable view.
function colorize(source: string) {
  const lines: ReactNode[][] = [[]];
  highlightCode(source, cppLanguage.parser.parse(source), classHighlighter,
    (text, style) => {
      const current = lines[lines.length - 1];
      current.push(style ? <span className={style} key={current.length}>{text}</span> : text);
    },
    () => { lines.push([]); },
  );
  return lines;
}

export function SolutionReader({ source, explanation, isHand, sample }: {
  source: string;
  explanation: string;
  isHand: boolean;
  sample?: string;
}) {
  const [comments, setComments] = useState(false);
  const rows = useMemo(() => annotateCppCode(source.trimEnd()), [source]);
  const formatted = useMemo(() => colorize(source.trimEnd()), [source]);
  return (
    <div className="solution-reader" role="region" aria-label={isHand ? "手写参考解" : "代码解析"}>
      <p className="study-text">{annotate408Terms(explanation)}</p>
      {sample && <RateComparison sample={sample} />}
      <div className="solution-caption">
        <h3>{isHand ? "参考代码" : "当前代码"}</h3>
        <button className="comment-switch" aria-pressed={comments}
          onClick={() => setComments((s) => !s)}>
          <MessageSquareText size={14} /> 逐行注释
          <ChevronDown size={13} />
        </button>
      </div>
      <div className="solution-source" tabIndex={0} aria-label="代码与注释">
        {rows.map((row, i) => (
          <div className="solution-line" key={row.no} data-key={!!row.highlight}>
            <span aria-hidden="true">{row.no}</span>
            <code>{formatted[i] ?? row.code}</code>
            {comments && row.comment && <small>{row.comment}</small>}
          </div>
        ))}
      </div>
    </div>
  );
}

function RateComparison({ sample }: { sample: string }) {
  const [width, levels, snr] = sample.trim().split(/\s+/).map(Number);
  const limits = [2 * width * Math.log2(levels), width * Math.log2(1 + snr)];
  return (
    <figure className="rate-comparison">
      <figcaption>样例中的两种上限 <span>bit/s</span></figcaption>
      {limits.map((rate, i) => (
        <div key={i} data-limit={rate === Math.min(...limits)}>
          <span>{i ? "香农" : "奈奎斯特"}</span>
          <i aria-hidden="true"><b style={{ width: `${100 * rate / Math.max(...limits)}%` }} /></i>
          <strong>{rate.toLocaleString("zh-CN", { maximumFractionDigits: 2 })}</strong>
        </div>
      ))}
    </figure>
  );
}

export function PaneDivider({ width, change }: { width: number; change: (size: number) => void }) {
  function resize(percent: number) {
    change(Math.max(30, Math.min(58, Math.round(percent))));
  }
  return (
    <div className="study-divider" role="separator" aria-orientation="vertical" tabIndex={0}
      aria-label="题目栏宽度" aria-valuemin={30} aria-valuemax={58} aria-valuenow={width}
      aria-valuetext={width + "%"} title="拖动调节宽度，双击恢复"
      onDoubleClick={() => change(40)}
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft") resize(width - 2);
        else if (e.key === "ArrowRight") resize(width + 2);
        else if (e.key === "Home") resize(30);
        else if (e.key === "End") resize(58);
        else return;
        e.preventDefault();
      }}
      onPointerDown={(e) => {
        if (e.button !== 0) return;
        e.preventDefault();
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
        const bounds = e.currentTarget.parentElement!.getBoundingClientRect();
        resize((e.clientX - bounds.left) * 100 / bounds.width);
      }}>
      <MoveHorizontal size={12} />
    </div>
  );
}
