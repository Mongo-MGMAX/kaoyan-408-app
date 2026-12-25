import { useMemo } from 'react';
import type { QuestionDemoSpec, QuestionItem } from '../../types/uiBridge';
import { useAutoStep } from './demoHooks';

/**
 * 代码执行流程动画引擎（覆盖全库 141+ 道代码/算法题）
 * 支持：代码逐行高亮执行、变量/指针实时监视器、数组/双指针联动条、自动播放/单步调试
 */
export function CodeFlowDemo({
  question,
  spec,
}: {
  question: QuestionItem;
  spec: QuestionDemoSpec;
}) {
  const codeLines = useMemo(() => {
    if (spec.codeLines && spec.codeLines.length > 0) return spec.codeLines;
    const raw =
      question.codeSnippet ||
      question.acceptedSolutions?.[0]?.codeOrSteps ||
      '// 依据题干算法流程逐步推演\ninit(); // 1. 初始化状态与边界\nwhile (cond) { // 2. 核心迭代/递归\n  update(); // 3. 更新结果与指针\n}\nreturn ans; // 4. 输出最终解';
    return raw
      .split(/\r?\n/)
      .map((l) => l.trimEnd())
      .filter((l) => l.trim().length > 0)
      .slice(0, 14);
  }, [spec.codeLines, question.codeSnippet, question.acceptedSolutions]);

  const steps = spec.steps.length > 0
    ? spec.steps
    : [{ title: '初始化', detail: question.title, line: 0, vars: { status: 'ready' } }];

  const { step, playing, setPlaying, go, prev, next } = useAutoStep(steps.length, question.id, 2200);
  const cur = steps[step];
  const activeLine = cur.line !== undefined ? Math.min(codeLines.length - 1, Math.max(0, cur.line)) : step % codeLines.length;

  const sampleArr = Array.isArray(spec.params?.array)
    ? (spec.params?.array as Array<number | string>)
    : undefined;
  const leftPtr = typeof cur.vars?.L === 'number' ? cur.vars.L : typeof cur.vars?.i === 'number' ? cur.vars.i : undefined;
  const rightPtr = typeof cur.vars?.R === 'number' ? cur.vars.R : typeof cur.vars?.j === 'number' ? cur.vars.j : undefined;

  return (
    <div className="idemo-root">
      <div className="idemo-topbar">
        <div className="idemo-tabs">
          {steps.map((s, i) => (
            <button
              key={i}
              type="button"
              className="idemo-tab"
              data-active={step === i}
              onClick={() => go(i)}
            >
              {i + 1}. {s.title.slice(0, 10)}
            </button>
          ))}
        </div>
        <button
          type="button"
          className="idemo-play-btn"
          onClick={() => setPlaying((p) => !p)}
        >
          {playing ? '⏸ 暂停执行' : '▶ 自动单步'}
        </button>
      </div>

      {/* 若题目包含数组/序列，展示指针联动条 */}
      {sampleArr && sampleArr.length > 0 && (
        <div className="idemo-section">
          <div className="idemo-sec-head">
            <span>数据结构/数组状态联动</span>
            {cur.badge && <span className="idemo-badge" data-tone="success">{cur.badge}</span>}
          </div>
          <div className="idemo-scroll-x">
            <div
              className="idemo-strip"
              style={{ gridTemplateColumns: `repeat(${sampleArr.length}, minmax(0, 1fr))` }}
            >
              {sampleArr.map((v, idx) => {
                const inRange =
                  leftPtr !== undefined && rightPtr !== undefined && idx >= leftPtr && idx <= rightPtr;
                const state =
                  idx === leftPtr
                    ? 'warn'
                    : idx === rightPtr
                      ? 'target'
                      : inRange
                        ? 'pc'
                        : undefined;
                return (
                  <div key={idx} className="idemo-cell" data-state={state}>
                    <div><strong>{String(v)}</strong></div>
                    <div className="idemo-cell-sub">
                      {idx === leftPtr && idx === rightPtr
                        ? 'L/R'
                        : idx === leftPtr
                          ? 'L'
                          : idx === rightPtr
                            ? 'R'
                            : `[${idx}]`}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* 代码高亮区 + 变量监视区 */}
      <div className="idemo-code-layout">
        <div className="idemo-code-box" role="region" aria-label="代码执行追踪">
          {codeLines.map((line, i) => (
            <div key={i} className="idemo-code-line" data-active={i === activeLine}>
              <span className="idemo-code-ln">{i + 1}</span>
              <span>{line}</span>
            </div>
          ))}
        </div>

        <div className="idemo-vars-box">
          <div className="idemo-sec-head" style={{ marginBottom: 2 }}>
            <strong>变量 &amp; 状态监视</strong>
            <span className="mono">行 {activeLine + 1}</span>
          </div>
          {cur.vars && Object.keys(cur.vars).length > 0 ? (
            Object.entries(cur.vars).map(([k, v]) => (
              <div key={k} className="idemo-var-row">
                <span style={{ color: 'var(--ink-secondary)' }}>{k}</span>
                <strong style={{ color: 'var(--formal-accent)' }}>{String(v)}</strong>
              </div>
            ))
          ) : (
            <div className="idemo-var-row">
              <span>当前阶段</span>
              <strong>{cur.title}</strong>
            </div>
          )}
          {cur.badge && !sampleArr && (
            <span className="idemo-badge" data-tone="primary" style={{ alignSelf: 'flex-start', marginTop: 4 }}>
              {cur.badge}
            </span>
          )}
        </div>
      </div>

      <div className="idemo-footer">
        <div className="idemo-explain">
          <strong>执行说明（第 {step + 1}/{steps.length} 步）：</strong>
          {cur.detail}
        </div>
        <div className="idemo-nav">
          <button type="button" className="idemo-btn" disabled={step === 0} onClick={prev}>
            上一步
          </button>
          <button type="button" className="idemo-btn idemo-btn-primary" onClick={next}>
            {step === steps.length - 1 ? '重头执行' : '单步向下'}
          </button>
        </div>
      </div>
    </div>
  );
}
