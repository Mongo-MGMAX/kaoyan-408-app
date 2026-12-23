import type { FigureFamily } from "../types/uiBridge";

interface CellSpec {
  label: string;
  value: string;
  sub?: string;
  tone?: "normal" | "active" | "alert" | "ok" | "accent" | "muted";
}

interface BarSegment {
  label: string;
  start: number;
  end: number;
  lane?: number;
  tone?: "normal" | "active" | "alert" | "ok" | "accent";
}

interface FlowBox {
  id: string;
  label: string;
  sub?: string;
  tone?: "normal" | "active" | "alert" | "ok" | "accent";
}

function toneColors(tone?: string) {
  switch (tone) {
    case "alert":
      return {
        fill: "var(--boundary-soft)",
        stroke: "var(--boundary-signal)",
        text: "var(--boundary-signal)",
      };
    case "ok":
      return {
        fill: "var(--success-soft)",
        stroke: "var(--success)",
        text: "var(--success)",
      };
    case "accent":
      return {
        fill: "var(--kid-soft)",
        stroke: "var(--kid-accent)",
        text: "var(--kid-accent)",
      };
    case "active":
      return {
        fill: "var(--subj-ds-soft)",
        stroke: "var(--subj-ds)",
        text: "var(--subj-ds)",
      };
    case "muted":
      return {
        fill: "var(--bg-chrome)",
        stroke: "var(--border-subtle)",
        text: "var(--ink-muted)",
      };
    default:
      return {
        fill: "var(--bg-surface)",
        stroke: "var(--border-strong)",
        text: "var(--ink-primary)",
      };
  }
}

/**
 * Rich parametric SVG stage for the 7 v2 domain simulation families:
 * bits-memory, cache-vm, cpu-pipeline, os-sched-sync, os-fs-disk, ds-struct, cn-net.
 * Renders real computed bit lanes, memory maps, Cache/TLB tables, Gantt/Pipeline grids,
 * FSM/Semaphore queues, inode/disk tracks, DS arrays/trees, and network hops.
 */
export function LabStageV2({
  family,
  sceneState,
}: {
  family: Exclude<FigureFamily, "tree" | "tcp" | "datapath-highlight">;
  sceneState: Record<string, unknown>;
}) {
  const headline = String(sceneState.headline ?? "");
  const formula = String(sceneState.formula ?? "");
  const invariant = String(sceneState.invariant ?? "领域不变量已校验");
  const cells = (sceneState.cells as CellSpec[]) ?? [];
  const row2 = (sceneState.row2 as CellSpec[]) ?? [];
  const bars = (sceneState.bars as BarSegment[]) ?? [];
  const flow = (sceneState.flow as FlowBox[]) ?? [];
  const maxTime = Number(sceneState.maxTime ?? 0);
  const metrics = (sceneState.metrics as Array<{ k: string; v: string }>) ?? [];

  const renderCells = (list: CellSpec[], y: number, h: number) => {
    if (!list.length) return null;
    const totalW = 652;
    const gap = 6;
    const w = Math.max(24, (totalW - gap * (list.length - 1)) / list.length);
    return (
      <g transform={`translate(24, ${y})`}>
        {list.map((c, idx) => {
          const x = idx * (w + gap);
          const col = toneColors(c.tone);
          return (
            <g key={`${c.label}-${idx}`} transform={`translate(${x}, 0)`}>
              <rect
                width={w}
                height={h}
                rx={7}
                fill={col.fill}
                stroke={col.stroke}
                strokeWidth={c.tone && c.tone !== "normal" ? 2.2 : 1.4}
              />
              <text
                x={w / 2}
                y={14}
                textAnchor="middle"
                fontSize={list.length > 10 ? "9.5" : "10.5"}
                fontFamily="var(--font-mono)"
                fill="var(--ink-muted)"
              >
                {c.label}
              </text>
              <text
                x={w / 2}
                y={h / 2 + 6}
                textAnchor="middle"
                fontSize={list.length > 10 ? "12" : list.length > 6 ? "13" : "14.5"}
                fontWeight="700"
                fontFamily="var(--font-mono)"
                fill={col.text}
              >
                {c.value}
              </text>
              {c.sub && (
                <text
                  x={w / 2}
                  y={h - 7}
                  textAnchor="middle"
                  fontSize="9.5"
                  fontFamily="var(--font-mono)"
                  fill="var(--ink-secondary)"
                >
                  {c.sub}
                </text>
              )}
            </g>
          );
        })}
      </g>
    );
  };

  const renderFlow = (boxes: FlowBox[], y: number) => {
    if (!boxes.length) return null;
    const totalW = 652;
    const arrowW = 18;
    const w = Math.max(60, (totalW - arrowW * (boxes.length - 1)) / boxes.length);
    return (
      <g transform={`translate(24, ${y})`}>
        {boxes.map((b, idx) => {
          const x = idx * (w + arrowW);
          const col = toneColors(b.tone);
          return (
            <g key={b.id}>
              <rect
                x={x}
                y={0}
                width={w}
                height={52}
                rx={9}
                fill={col.fill}
                stroke={col.stroke}
                strokeWidth={b.tone && b.tone !== "normal" ? 2.4 : 1.5}
              />
              <text
                x={x + w / 2}
                y={21}
                textAnchor="middle"
                fontSize="12"
                fontWeight="700"
                fill={col.text}
              >
                {b.label}
              </text>
              {b.sub && (
                <text
                  x={x + w / 2}
                  y={39}
                  textAnchor="middle"
                  fontSize="10.5"
                  fontFamily="var(--font-mono)"
                  fill="var(--ink-secondary)"
                >
                  {b.sub}
                </text>
              )}
              {idx < boxes.length - 1 && (
                <g>
                  <line
                    x1={x + w + 2}
                    y1={26}
                    x2={x + w + arrowW - 4}
                    y2={26}
                    stroke="var(--border-strong)"
                    strokeWidth="2"
                  />
                  <polygon
                    points={`${x + w + arrowW - 5},22 ${x + w + arrowW - 1},26 ${x + w + arrowW - 5},30`}
                    fill="var(--border-strong)"
                  />
                </g>
              )}
            </g>
          );
        })}
      </g>
    );
  };

  const renderTimeline = (segs: BarSegment[], y: number) => {
    if (!segs.length) return null;
    const endMax = Math.max(
      maxTime || 1,
      ...segs.map((s) => s.end),
    );
    const lanes = Math.max(1, ...segs.map((s) => (s.lane ?? 0) + 1));
    const laneH = lanes > 2 ? 26 : 36;
    const totalW = 640;
    const scale = totalW / endMax;
    return (
      <g transform={`translate(30, ${y})`}>
        {segs.map((s, idx) => {
          const col = toneColors(s.tone);
          const x = s.start * scale;
          const w = Math.max(16, (s.end - s.start) * scale - 2);
          const ly = (s.lane ?? 0) * (laneH + 6);
          return (
            <g key={`${s.label}-${idx}`}>
              <rect
                x={x}
                y={ly}
                width={w}
                height={laneH}
                rx={6}
                fill={col.fill}
                stroke={col.stroke}
                strokeWidth="1.8"
              />
              <text
                x={x + w / 2}
                y={ly + laneH / 2}
                textAnchor="middle"
                dominantBaseline="central"
                fontSize="11"
                fontWeight="700"
                fontFamily="var(--font-mono)"
                fill={col.text}
              >
                {s.label}
              </text>
            </g>
          );
        })}
        {/* Time axis ticks */}
        <line
          x1={0}
          y1={lanes * (laneH + 6) + 2}
          x2={totalW}
          y2={lanes * (laneH + 6) + 2}
          stroke="var(--border-strong)"
          strokeWidth="1.4"
        />
        {Array.from(new Set([0, ...segs.map((s) => s.start), ...segs.map((s) => s.end)]))
          .sort((a, b) => a - b)
          .slice(0, 14)
          .map((t) => (
            <g key={t} transform={`translate(${t * scale}, ${lanes * (laneH + 6) + 2})`}>
              <line x1={0} y1={-3} x2={0} y2={4} stroke="var(--ink-muted)" strokeWidth="1.2" />
              <text
                x={0}
                y={15}
                textAnchor="middle"
                fontSize="10"
                fontFamily="var(--font-mono)"
                fill="var(--ink-muted)"
              >
                {t}
              </text>
            </g>
          ))}
      </g>
    );
  };

  return (
    <svg
      viewBox="0 0 700 296"
      role="img"
      aria-label={`${family} 交互模拟舞台：${headline || invariant}`}
    >
      {/* Top Banner: Headline & Formula */}
      <rect
        x="24"
        y="10"
        width="652"
        height="38"
        rx="8"
        fill="var(--bg-surface)"
        stroke="var(--border-subtle)"
      />
      <text
        x="36"
        y="26"
        fontSize="12.5"
        fontWeight="700"
        fill="var(--ink-primary)"
      >
        {headline}
      </text>
      {formula && (
        <text
          x="36"
          y="41"
          fontSize="11"
          fontFamily="var(--font-mono)"
          fill="var(--subj-ds)"
        >
          {formula}
        </text>
      )}

      {/* Main visual rows depending on payload */}
      {flow.length > 0 && renderFlow(flow, 58)}
      {cells.length > 0 && renderCells(cells, flow.length > 0 ? 120 : 58, row2.length > 0 ? 54 : 66)}
      {row2.length > 0 && renderCells(row2, flow.length > 0 ? 182 : 132, 54)}
      {bars.length > 0 && renderTimeline(bars, flow.length > 0 ? 122 : cells.length > 0 ? 136 : 62)}

      {/* Optional compact metrics chips */}
      {metrics.length > 0 && (
        <g transform="translate(24, 212)">
          {metrics.slice(0, 4).map((m, idx) => {
            const w = (652 - 18) / Math.min(4, metrics.length);
            const x = idx * (w + 6);
            return (
              <g key={m.k} transform={`translate(${x}, 0)`}>
                <rect
                  width={w}
                  height={32}
                  rx={6}
                  fill="var(--bg-surface-subtle)"
                  stroke="var(--border-subtle)"
                />
                <text
                  x={10}
                  y={13}
                  fontSize="9.5"
                  fill="var(--ink-muted)"
                >
                  {m.k}
                </text>
                <text
                  x={10}
                  y={26}
                  fontSize="11.5"
                  fontWeight="700"
                  fontFamily="var(--font-mono)"
                  fill="var(--ink-primary)"
                >
                  {m.v}
                </text>
              </g>
            );
          })}
        </g>
      )}

      {/* Domain Invariant Footer */}
      <g transform="translate(24, 256)">
        <rect
          width="652"
          height="28"
          rx="7"
          fill="var(--bg-surface)"
          stroke="var(--success)"
          strokeWidth="1.2"
        />
        <text
          x="14"
          y="14"
          dominantBaseline="central"
          fontSize="11.5"
          fontFamily="var(--font-mono)"
          fontWeight="600"
          fill="var(--ink-primary)"
        >
          不变量核验 · {invariant}
        </text>
      </g>
    </svg>
  );
}
