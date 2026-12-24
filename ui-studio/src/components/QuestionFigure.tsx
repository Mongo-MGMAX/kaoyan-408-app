import { useId } from 'react';
import type { QuestionDynamicStep, QuestionFigureSpec } from '../types/uiBridge';

interface QuestionFigureProps {
  spec: QuestionFigureSpec;
  step?: QuestionDynamicStep;
  /** hide answer-revealing highlights (exam mode) */
  mute?: boolean;
}

type NodeStatus = 'normal' | 'alert' | 'pivot' | 'added' | 'ghost' | 'dim';

function statusOf(id: string, step?: QuestionDynamicStep, mute?: boolean): NodeStatus {
  if (mute || !step) return 'normal';
  if (step.removed?.includes(id)) return 'ghost';
  if (step.added?.includes(id)) return 'added';
  if (step.highlight?.includes(id)) return 'alert';
  if (step.focus?.includes(id)) return 'pivot';
  if (step.dim?.includes(id)) return 'dim';
  return 'normal';
}

const PALETTE: Record<NodeStatus, { fill: string; stroke: string; text: string }> = {
  normal: { fill: 'var(--bg-surface)', stroke: 'var(--subj-ds)', text: 'var(--ink-primary)' },
  alert: { fill: 'var(--boundary-soft)', stroke: 'var(--boundary-signal)', text: 'var(--boundary-signal)' },
  pivot: { fill: 'var(--kid-soft)', stroke: 'var(--kid-accent)', text: 'var(--kid-accent)' },
  added: { fill: 'var(--success-soft)', stroke: 'var(--success)', text: 'var(--success)' },
  ghost: { fill: 'transparent', stroke: 'var(--ink-muted)', text: 'var(--ink-muted)' },
  dim: { fill: 'var(--bg-surface)', stroke: 'var(--border-subtle)', text: 'var(--ink-muted)' },
};

function NodeGraph({ spec, step, mute }: QuestionFigureProps) {
  const uid = useId().replace(/[:]/g, '');
  const nodes = spec.nodes ?? [];
  const edges = spec.edges ?? [];
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const W = spec.width ?? 700;
  const H = spec.height ?? 300;
  const isTree = spec.kind === 'tree';
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={spec.caption ?? '题目配图'}>
      <defs>
        <marker id={`arr-${uid}`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--border-strong)" />
        </marker>
        <marker id={`arr-hot-${uid}`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--boundary-signal)" />
        </marker>
      </defs>
      {edges.map((e) => {
        const a = byId.get(e.from);
        const b = byId.get(e.to);
        if (!a || !b) return null;
        const eid = e.id ?? `${e.from}-${e.to}`;
        const hot = !mute && (step?.highlight?.includes(eid) || step?.focus?.includes(eid));
        const gone = !mute && step?.removed?.includes(eid);
        // shorten line so arrow head sits outside node circle
        const dx = b.x - a.x, dy = b.y - a.y;
        const len = Math.hypot(dx, dy) || 1;
        const r = 24;
        const x1 = a.x + (dx / len) * r, y1 = a.y + (dy / len) * r;
        const x2 = b.x - (dx / len) * r, y2 = b.y - (dy / len) * r;
        return (
          <g key={eid} opacity={gone ? 0.25 : 1}>
            <line
              x1={x1} y1={y1} x2={x2} y2={y2}
              stroke={hot ? 'var(--boundary-signal)' : 'var(--border-strong)'}
              strokeWidth={hot ? 3 : 2}
              strokeDasharray={gone ? '5 4' : undefined}
              markerEnd={e.directed ? `url(#${hot ? 'arr-hot-' : 'arr-'}${uid})` : undefined}
            />
            {e.label && (
              <text
                x={(x1 + x2) / 2} y={(y1 + y2) / 2 - 6}
                textAnchor="middle" fontSize="12" fontFamily="var(--font-mono)" fontWeight="700"
                fill={hot ? 'var(--boundary-signal)' : 'var(--ink-secondary)'}
              >
                {e.label}
              </text>
            )}
          </g>
        );
      })}
      {nodes.map((n) => {
        const st = statusOf(n.id, step, mute);
        const c = PALETTE[st];
        const fill = n.tone === 'red' ? '#e5484d' : n.tone === 'black' ? '#2b2b33' : c.fill;
        const stroke = n.tone === 'red' ? '#b3261e' : n.tone === 'black' ? '#0c0c10' : c.stroke;
        const text = n.tone ? '#ffffff' : c.text;
        return (
          <g key={n.id} className="svg-anim-node" style={{ transform: `translate(${n.x}px, ${n.y}px)`, opacity: st === 'ghost' ? 0.45 : st === 'dim' ? 0.55 : 1 }}>
            {isTree ? (
              <circle r={24} fill={fill} stroke={stroke} strokeWidth={st === 'alert' || st === 'pivot' ? 3 : 2.2} strokeDasharray={st === 'ghost' ? '5 4' : undefined} />
            ) : (
              <rect x={-26} y={-20} width={52} height={40} rx={9} fill={fill} stroke={stroke} strokeWidth={st === 'alert' || st === 'pivot' ? 3 : 2.2} strokeDasharray={st === 'ghost' ? '5 4' : undefined} />
            )}
            <text textAnchor="middle" dominantBaseline="central" fontSize="15" fontWeight="700" fontFamily="var(--font-mono)" fill={text}>
              {n.label}
            </text>
            {n.sub && (
              <text y={isTree ? 38 : 32} textAnchor="middle" fontSize="10.5" fontFamily="var(--font-mono)" fill="var(--ink-muted)">
                {n.sub}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}

function TableFigure({ spec, step, mute }: QuestionFigureProps) {
  const cols = spec.cols ?? [];
  const rows = spec.rows ?? [];
  const focus = new Set((mute ? [] : step?.cellFocus ?? []).map(([r, c]) => `${r}:${c}`));
  const W = spec.width ?? 700;
  const rowH = 34, headH = 36;
  const H = spec.height ?? headH + rows.length * rowH + 16;
  const colW = (W - 24) / Math.max(1, cols.length);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={spec.caption ?? '题目表格'}>
      {cols.map((c, ci) => (
        <g key={ci}>
          <rect x={12 + ci * colW} y={8} width={colW} height={headH} fill="var(--bg-chrome)" stroke="var(--border-subtle)" />
          <text x={12 + ci * colW + colW / 2} y={8 + headH / 2} textAnchor="middle" dominantBaseline="central" fontSize="12.5" fontWeight="700" fill="var(--ink-primary)">
            {c}
          </text>
        </g>
      ))}
      {rows.map((row, ri) =>
        row.map((cell, ci) => {
          const hot = focus.has(`${ri}:${ci}`);
          return (
            <g key={`${ri}-${ci}`}>
              <rect
                x={12 + ci * colW} y={8 + headH + ri * rowH} width={colW} height={rowH}
                fill={hot ? 'var(--kid-soft)' : 'var(--bg-surface)'}
                stroke={hot ? 'var(--kid-accent)' : 'var(--border-subtle)'}
                strokeWidth={hot ? 2 : 1}
                style={{ transition: 'fill .3s ease, stroke .3s ease' }}
              />
              <text
                x={12 + ci * colW + colW / 2} y={8 + headH + ri * rowH + rowH / 2}
                textAnchor="middle" dominantBaseline="central" fontSize="12.5" fontFamily="var(--font-mono)"
                fontWeight={hot ? 700 : 500} fill={hot ? 'var(--kid-accent)' : 'var(--ink-secondary)'}
              >
                {cell}
              </text>
            </g>
          );
        })
      )}
    </svg>
  );
}

const EVENT_COLOR: Record<string, string> = {
  ok: 'var(--subj-cn)',
  ack: 'var(--success)',
  loss: 'var(--boundary-signal)',
  retry: 'var(--kid-accent)',
};

function TimelineFigure({ spec, step, mute }: QuestionFigureProps) {
  const lanes = spec.lanes ?? ['A', 'B'];
  const events = spec.events ?? [];
  const W = spec.width ?? 700;
  const H = spec.height ?? 300;
  const stage = mute ? 0 : step?.stage ?? events.length;
  const xs = lanes.map((_, i) => 90 + (i * (W - 180)) / Math.max(1, lanes.length - 1));
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={spec.caption ?? '时序图'}>
      {lanes.map((l, i) => (
        <g key={l}>
          <rect x={xs[i] - 62} y={8} width={124} height={30} rx={8} fill="var(--subj-cn-soft)" stroke="var(--subj-cn)" strokeWidth={1.5} />
          <text x={xs[i]} y={23} textAnchor="middle" dominantBaseline="central" fontSize="12.5" fontWeight="700" fill="var(--subj-cn)">{l}</text>
          <line x1={xs[i]} y1={38} x2={xs[i]} y2={H - 16} stroke="var(--border-strong)" strokeWidth={2.2} />
        </g>
      ))}
      {events.map((e, i) => {
        if (i >= stage) return null;
        const x1 = xs[e.from], x2 = xs[e.to];
        const color = EVENT_COLOR[e.kind ?? 'ok'];
        const loss = e.kind === 'loss';
        const mx = (x1 + x2) / 2;
        return (
          <g key={i} className="svg-anim-node">
            <line x1={x1} y1={e.y} x2={loss ? mx : x2} y2={e.y + 14} stroke={color} strokeWidth={2.4} strokeDasharray={e.kind === 'ack' ? '6 3' : loss ? '5 4' : undefined} />
            {loss ? (
              <g>
                <circle cx={mx + 8} cy={e.y + 15} r={11} fill="var(--boundary-soft)" stroke="var(--boundary-signal)" strokeWidth={2} />
                <text x={mx + 8} y={e.y + 15} textAnchor="middle" dominantBaseline="central" fontSize="12" fontWeight="800" fill="var(--boundary-signal)">×</text>
              </g>
            ) : (
              <path d={`M ${x2 - 8} ${e.y + 10} L ${x2} ${e.y + 14} L ${x2 - 9} ${e.y + 18}`} fill="none" stroke={color} strokeWidth={2.2} />
            )}
            <text x={mx} y={e.y - 4} textAnchor="middle" fontSize="11.5" fontFamily="var(--font-mono)" fontWeight="700" fill={color}>{e.label}</text>
          </g>
        );
      })}
    </svg>
  );
}

function BitsFigure({ spec, step, mute }: QuestionFigureProps) {
  const rows = spec.bits ?? [];
  const focus = new Set(mute ? [] : step?.bitFocus ?? []);
  const W = spec.width ?? 700;
  const cellW = 34, cellH = 34, labelW = 110;
  const maxCells = Math.max(1, ...rows.map((r) => r.cells.length));
  const H = spec.height ?? rows.length * (cellH + 14) + 20;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={spec.caption ?? '位段图'}>
      {rows.map((row, ri) => (
        <g key={ri}>
          <text x={12} y={16 + ri * (cellH + 14) + cellH / 2} dominantBaseline="central" fontSize="12" fontWeight="700" fill="var(--ink-secondary)">{row.label}</text>
          {row.cells.map((c, ci) => {
            const hot = focus.has(ci);
            return (
              <g key={ci}>
                <rect
                  x={labelW + ci * cellW} y={16 + ri * (cellH + 14)} width={cellW} height={cellH}
                  fill={hot ? 'var(--kid-soft)' : 'var(--bg-surface)'}
                  stroke={hot ? 'var(--kid-accent)' : 'var(--border-subtle)'} strokeWidth={hot ? 2 : 1}
                  style={{ transition: 'fill .3s ease' }}
                />
                <text x={labelW + ci * cellW + cellW / 2} y={16 + ri * (cellH + 14) + cellH / 2} textAnchor="middle" dominantBaseline="central" fontSize="12" fontFamily="var(--font-mono)" fontWeight={hot ? 700 : 500} fill={hot ? 'var(--kid-accent)' : 'var(--ink-secondary)'}>
                  {c}
                </text>
              </g>
            );
          })}
          {row.cells.length < maxCells && null}
        </g>
      ))}
    </svg>
  );
}

function StackFigure({ spec, step, mute }: QuestionFigureProps) {
  const items = spec.items ?? [];
  const count = mute ? items.length : step?.itemCount ?? items.length;
  const shown = items.slice(0, count);
  const W = spec.width ?? 700, H = spec.height ?? 300;
  const boxW = 150, boxH = 36, x = W / 2 - boxW / 2;
  const baseY = H - 30;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={spec.caption ?? '栈示意图'}>
      <line x1={x - 14} y1={baseY + 4} x2={x + boxW + 14} y2={baseY + 4} stroke="var(--border-strong)" strokeWidth={3} />
      <line x1={x - 14} y1={baseY + 4} x2={x - 14} y2={baseY - shown.length * boxH - 20} stroke="var(--border-strong)" strokeWidth={2} />
      <line x1={x + boxW + 14} y1={baseY + 4} x2={x + boxW + 14} y2={baseY - shown.length * boxH - 20} stroke="var(--border-strong)" strokeWidth={2} />
      {shown.map((it, i) => {
        const y = baseY - (i + 1) * boxH;
        const isTop = i === shown.length - 1;
        const hot = !mute && isTop && (step?.highlight?.includes('top') || step?.focus?.includes('top'));
        return (
          <g key={`${it}-${i}`} className="svg-anim-node">
            <rect x={x} y={y} width={boxW} height={boxH - 4} rx={6}
              fill={hot ? 'var(--kid-soft)' : 'var(--bg-surface)'}
              stroke={hot ? 'var(--kid-accent)' : 'var(--subj-ds)'} strokeWidth={hot ? 2.6 : 1.8} />
            <text x={x + boxW / 2} y={y + (boxH - 4) / 2} textAnchor="middle" dominantBaseline="central" fontSize="14" fontFamily="var(--font-mono)" fontWeight="700" fill={hot ? 'var(--kid-accent)' : 'var(--ink-primary)'}>
              {it}
            </text>
            {isTop && (
              <text x={x + boxW + 26} y={y + (boxH - 4) / 2} dominantBaseline="central" fontSize="11.5" fontWeight="700" fill="var(--ink-muted)">← 栈顶</text>
            )}
          </g>
        );
      })}
    </svg>
  );
}

export function QuestionFigure({ spec, step, mute = false }: QuestionFigureProps) {
  return (
    <div className="q-figure-host">
      {spec.kind === 'tree' || spec.kind === 'graph' ? (
        <NodeGraph spec={spec} step={step} mute={mute} />
      ) : spec.kind === 'table' ? (
        <TableFigure spec={spec} step={step} mute={mute} />
      ) : spec.kind === 'timeline' ? (
        <TimelineFigure spec={spec} step={step} mute={mute} />
      ) : spec.kind === 'bits' ? (
        <BitsFigure spec={spec} step={step} mute={mute} />
      ) : (
        <StackFigure spec={spec} step={step} mute={mute} />
      )}
      {spec.caption && <div className="q-figure-caption">{spec.caption}</div>}
    </div>
  );
}