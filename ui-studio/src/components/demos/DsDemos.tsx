import { useState } from 'react';
import type { QuestionDemoSpec, QuestionItem } from '../../types/uiBridge';
import { useAutoStep } from './demoHooks';

/* ============================================================================
 * 1. 数据结构：树 / 堆 / AVL / 红黑树 交互动画引擎
 * ============================================================================ */
export function DsTreeHeapDemo({
  question,
  spec,
}: {
  question: QuestionItem;
  spec: QuestionDemoSpec;
}) {
  const isHeap = spec.variant === 'heap' || /堆/.test(question.title + question.stemText);
  const [heapN, setHeapN] = useState(10);
  const steps = spec.steps;
  const { step, playing, setPlaying, go, prev, next } = useAutoStep(steps.length, question.id, 2200);
  const cur = steps[step] ?? { title: '树形结构推演', detail: question.title };

  if (isHeap) {
    const total = heapN + 1;
    const swaps = Math.floor(Math.log2(total));
    const levels = swaps + 1;
    return (
      <div className="idemo-root">
        <div className="idemo-topbar">
          <label className="idemo-ctrl">
            <span>原堆结点数 n = <strong className="mono">{heapN}</strong></span>
            <input type="range" min={2} max={31} value={heapN} onChange={(e) => setHeapN(Number(e.target.value))} />
          </label>
          <span className="idemo-badge" data-tone="primary">最多交换 ⌊log₂({total})⌋ = {swaps} 次</span>
        </div>
        <div className="idemo-fmt-bar">
          {Array.from({ length: levels }).map((_, lv) => (
            <div key={lv} className="idemo-fmt-seg" style={{ flex: 1 }} data-hot={lv === 0 || lv === levels - 1}>
              <div>第 {lv + 1} 层</div>
              <strong>{lv === 0 ? '根结点' : lv === levels - 1 ? `新插入 a_${total}` : `上滤第 ${levels - 1 - lv} 次`}</strong>
            </div>
          ))}
        </div>
        <div className="idemo-footer">
          <div className="idemo-explain"><strong>{cur.title}：</strong>{cur.detail}</div>
        </div>
      </div>
    );
  }

  // 通用二叉树遍历 / 旋转动态点亮动画
  const nodes = [
    { id: 'A', x: 240, y: 28 },
    { id: 'B', x: 140, y: 78 },
    { id: 'C', x: 340, y: 78 },
    { id: 'D', x: 90, y: 128 },
    { id: 'E', x: 190, y: 128 },
    { id: 'F', x: 290, y: 128 },
    { id: 'G', x: 390, y: 128 },
  ];
  const edges = [
    [0, 1], [0, 2], [1, 3], [1, 4], [2, 5], [2, 6],
  ];
  const activeIdx = step % nodes.length;

  return (
    <div className="idemo-root">
      <div className="idemo-topbar">
        <div className="idemo-tabs">
          {steps.map((s, i) => (
            <button key={i} type="button" className="idemo-tab" data-active={step === i} onClick={() => go(i)}>
              {i + 1}. {s.title.slice(0, 9)}
            </button>
          ))}
        </div>
        <button type="button" className="idemo-play-btn" onClick={() => setPlaying((p) => !p)}>
          {playing ? '⏸ 暂停' : '▶ 遍历动画'}
        </button>
      </div>
      <svg viewBox="0 0 480 156" style={{ width: '100%', height: 150 }}>
        {edges.map(([a, b], i) => (
          <line key={i} x1={nodes[a].x} y1={nodes[a].y} x2={nodes[b].x} y2={nodes[b].y} stroke="var(--border-strong)" strokeWidth={2} />
        ))}
        {nodes.map((nd, i) => {
          const hot = i === activeIdx;
          const visited = i < activeIdx;
          return (
            <g key={nd.id} transform={`translate(${nd.x}, ${nd.y})`}>
              <circle
                r={18}
                fill={hot ? 'var(--formal-soft)' : visited ? 'var(--success-soft)' : 'var(--bg-surface)'}
                stroke={hot ? 'var(--formal-accent)' : visited ? 'var(--success)' : 'var(--subj-ds)'}
                strokeWidth={hot ? 3 : 2}
              />
              <text textAnchor="middle" dominantBaseline="central" fontSize={13} fontWeight={700} fill={hot ? 'var(--formal-accent)' : 'var(--ink-primary)'}>
                {nd.id}
              </text>
            </g>
          );
        })}
      </svg>
      <div className="idemo-footer">
        <div className="idemo-explain"><strong>{cur.title}：</strong>{cur.detail}</div>
        <div className="idemo-nav">
          <button type="button" className="idemo-btn" disabled={step === 0} onClick={prev}>上一步</button>
          <button type="button" className="idemo-btn idemo-btn-primary" onClick={next}>下一步</button>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * 2. 数据结构：图论算法（BFS / DFS / Dijkstra / Prim / 拓扑排序）
 * ============================================================================ */
export function DsGraphDemo({
  question,
  spec,
}: {
  question: QuestionItem;
  spec: QuestionDemoSpec;
}) {
  const steps = spec.steps;
  const { step, playing, setPlaying, go, prev, next } = useAutoStep(steps.length, question.id, 2200);
  const cur = steps[step] ?? { title: '图算法推演', detail: question.title };

  const nodes = [
    { id: 'v0', x: 70, y: 78 },
    { id: 'v1', x: 190, y: 30 },
    { id: 'v2', x: 190, y: 126 },
    { id: 'v3', x: 330, y: 30 },
    { id: 'v4', x: 330, y: 126 },
    { id: 'v5', x: 440, y: 78 },
  ];
  const edges = [
    { a: 0, b: 1, w: 2 }, { a: 0, b: 2, w: 5 }, { a: 1, b: 2, w: 1 },
    { a: 1, b: 3, w: 4 }, { a: 2, b: 4, w: 2 }, { a: 3, b: 5, w: 3 }, { a: 4, b: 5, w: 1 },
  ];

  return (
    <div className="idemo-root">
      <div className="idemo-topbar">
        <div className="idemo-tabs">
          {steps.map((s, i) => (
            <button key={i} type="button" className="idemo-tab" data-active={step === i} onClick={() => go(i)}>
              {i + 1}. {s.title.slice(0, 9)}
            </button>
          ))}
        </div>
        <button type="button" className="idemo-play-btn" onClick={() => setPlaying((p) => !p)}>
          {playing ? '⏸ 暂停' : '▶ 松弛/遍历'}
        </button>
      </div>
      <svg viewBox="0 0 510 156" style={{ width: '100%', height: 150 }}>
        {edges.map((e, i) => {
          const hot = i <= step;
          return (
            <g key={i}>
              <line
                x1={nodes[e.a].x} y1={nodes[e.a].y} x2={nodes[e.b].x} y2={nodes[e.b].y}
                stroke={hot ? 'var(--formal-accent)' : 'var(--border-strong)'}
                strokeWidth={hot ? 3 : 1.8}
              />
              <text
                x={(nodes[e.a].x + nodes[e.b].x) / 2}
                y={(nodes[e.a].y + nodes[e.b].y) / 2 - 6}
                textAnchor="middle" fontSize={11} fontWeight={700} fontFamily="var(--font-mono)"
                fill={hot ? 'var(--formal-accent)' : 'var(--ink-muted)'}
              >
                {e.w}
              </text>
            </g>
          );
        })}
        {nodes.map((nd, i) => {
          const hot = i === step % nodes.length;
          const done = i < step % nodes.length;
          return (
            <g key={nd.id} transform={`translate(${nd.x}, ${nd.y})`}>
              <circle
                r={18}
                fill={hot ? 'var(--formal-soft)' : done ? 'var(--success-soft)' : 'var(--bg-surface)'}
                stroke={hot ? 'var(--formal-accent)' : done ? 'var(--success)' : 'var(--border-strong)'}
                strokeWidth={hot ? 3 : 2}
              />
              <text textAnchor="middle" dominantBaseline="central" fontSize={12} fontWeight={700} fontFamily="var(--font-mono)" fill="var(--ink-primary)">
                {nd.id}
              </text>
            </g>
          );
        })}
      </svg>
      <div className="idemo-footer">
        <div className="idemo-explain"><strong>{cur.title}：</strong>{cur.detail}</div>
        <div className="idemo-nav">
          <button type="button" className="idemo-btn" disabled={step === 0} onClick={prev}>上一步</button>
          <button type="button" className="idemo-btn idemo-btn-primary" onClick={next}>下一步</button>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * 3. 数据结构：折半查找 / 排序趟次 / 散列与 KMP 动态演示
 * ============================================================================ */
export function DsSortSearchDemo({
  question,
  spec,
}: {
  question: QuestionItem;
  spec: QuestionDemoSpec;
}) {
  const [target, setTarget] = useState(4);
  const steps = spec.steps;
  const { step, playing, setPlaying, go, prev, next } = useAutoStep(steps.length, question.id, 2200);
  const cur = steps[step] ?? { title: '查找与排序推演', detail: question.title };

  if (spec.variant === 'bsearch' || /折半|二分/.test(question.title + question.stemText)) {
    const seq: number[] = [];
    let lo = 1, hi = 10;
    while (lo <= hi) {
      const mid = Math.floor((lo + hi) / 2);
      seq.push(mid);
      if (mid === target) break;
      if (target < mid) hi = mid - 1;
      else lo = mid + 1;
    }
    const visited = new Set(seq);
    return (
      <div className="idemo-root">
        <div className="idemo-topbar">
          <span className="idemo-ctrl">点击任意 V1~V10 观察折半查找合法序列：</span>
          <span className="idemo-badge" data-tone="primary">{seq.map((v) => `V${v}`).join(' → ')}</span>
        </div>
        <div className="idemo-strip" style={{ gridTemplateColumns: 'repeat(10, minmax(0, 1fr))' }}>
          {Array.from({ length: 10 }).map((_, i) => {
            const v = i + 1;
            return (
              <button
                key={v}
                type="button"
                className="idemo-cell"
                style={{ cursor: 'pointer' }}
                data-state={v === target ? 'target' : visited.has(v) ? 'pc' : undefined}
                onClick={() => setTarget(v)}
              >
                <strong>V{v}</strong>
                <div className="idemo-cell-sub">{v === target ? '目标' : visited.has(v) ? '中点' : ''}</div>
              </button>
            );
          })}
        </div>
        <div className="idemo-footer">
          <div className="idemo-explain"><strong>{cur.title}：</strong>{cur.detail}</div>
        </div>
      </div>
    );
  }

  // 排序趟次动态数组演示
  const passes = [
    [49, 38, 65, 97, 76, 13, 27, 49],
    [27, 38, 13, 49, 76, 97, 65, 49],
    [13, 27, 38, 49, 49, 65, 76, 97],
  ];
  const arr = passes[Math.min(step, passes.length - 1)];

  return (
    <div className="idemo-root">
      <div className="idemo-topbar">
        <div className="idemo-tabs">
          {steps.map((s, i) => (
            <button key={i} type="button" className="idemo-tab" data-active={step === i} onClick={() => go(i)}>
              {i + 1}. {s.title.slice(0, 9)}
            </button>
          ))}
        </div>
        <button type="button" className="idemo-play-btn" onClick={() => setPlaying((p) => !p)}>
          {playing ? '⏸ 暂停' : '▶ 排序趟次'}
        </button>
      </div>
      <div className="idemo-strip" style={{ gridTemplateColumns: `repeat(${arr.length}, minmax(0, 1fr))` }}>
        {arr.map((v, i) => (
          <div key={i} className="idemo-cell" data-state={i === step % arr.length ? 'pc' : i < step ? 'target' : undefined}>
            <div><strong>{v}</strong></div>
            <div className="idemo-cell-sub">[{i}]</div>
          </div>
        ))}
      </div>
      <div className="idemo-footer">
        <div className="idemo-explain"><strong>{cur.title}：</strong>{cur.detail}</div>
        <div className="idemo-nav">
          <button type="button" className="idemo-btn" disabled={step === 0} onClick={prev}>上一步</button>
          <button type="button" className="idemo-btn idemo-btn-primary" onClick={next}>下一步</button>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * 4. 数据结构：线性表 / 栈 / 队列 / 滑动窗口动态演示
 * ============================================================================ */
export function DsLinearStackDemo({
  question,
  spec,
}: {
  question: QuestionItem;
  spec: QuestionDemoSpec;
}) {
  const steps = spec.steps;
  const { step, playing, setPlaying, go, prev, next } = useAutoStep(steps.length, question.id, 2200);
  const cur = steps[step] ?? { title: '线性结构推演', detail: question.title };
  const items = (spec.params?.items as Array<string | number>) || ['a1', 'a2', 'a3', 'a4', 'a5', 'a6'];

  return (
    <div className="idemo-root">
      <div className="idemo-topbar">
        <div className="idemo-tabs">
          {steps.map((s, i) => (
            <button key={i} type="button" className="idemo-tab" data-active={step === i} onClick={() => go(i)}>
              {i + 1}. {s.title.slice(0, 9)}
            </button>
          ))}
        </div>
        <button type="button" className="idemo-play-btn" onClick={() => setPlaying((p) => !p)}>
          {playing ? '⏸ 暂停' : '▶ 动态演示'}
        </button>
      </div>
      <div className="idemo-strip" style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}>
        {items.map((it, i) => (
          <div key={i} className="idemo-cell" data-state={i === step % items.length ? 'pc' : i < step ? 'target' : undefined}>
            <div><strong>{String(it)}</strong></div>
            <div className="idemo-cell-sub">{i === step % items.length ? '当前指针' : `[${i}]`}</div>
          </div>
        ))}
      </div>
      <div className="idemo-footer">
        <div className="idemo-explain"><strong>{cur.title}：</strong>{cur.detail}</div>
        <div className="idemo-nav">
          <button type="button" className="idemo-btn" disabled={step === 0} onClick={prev}>上一步</button>
          <button type="button" className="idemo-btn idemo-btn-primary" onClick={next}>下一步</button>
        </div>
      </div>
    </div>
  );
}
