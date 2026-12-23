import type { FigureFamily, LessonStep } from '../types/uiBridge';
import { LabStageV2 } from './LabStageV2';

interface FigureStageProps {
  family: FigureFamily;
  step: LessonStep;
  examHideAnswers?: boolean;
}

interface TreeNodeView {
  id: string;
  val: number;
  x: number;
  y: number;
  bf: string;
  status: 'normal' | 'target' | 'alert' | 'pivot' | 'ghost' | 'handoff' | 'verified';
}

interface TreeEdgeView {
  from: string;
  to: string;
}

function AvlTreeSvg({ sceneState }: { sceneState: Record<string, unknown> }) {
  const nodes = (sceneState.nodes as TreeNodeView[]) ?? [];
  const edges = (sceneState.edges as TreeEdgeView[]) ?? [];
  const inorder = (sceneState.inorder as number[]) ?? [];
  const rootVal = sceneState.rootVal as number;
  const balanced = Boolean(sceneState.balanced);

  const byId = new Map(nodes.map((n) => [n.id, n]));

  const nodeColors = (status: TreeNodeView['status']) => {
    switch (status) {
      case 'alert':
        return { fill: 'var(--boundary-soft)', stroke: 'var(--boundary-signal)', text: 'var(--boundary-signal)' };
      case 'pivot':
        return { fill: 'var(--kid-soft)', stroke: 'var(--kid-accent)', text: 'var(--kid-accent)' };
      case 'handoff':
        return { fill: 'var(--subj-cn-soft)', stroke: 'var(--subj-cn)', text: 'var(--subj-cn)' };
      case 'verified':
        return { fill: 'var(--success-soft)', stroke: 'var(--success)', text: 'var(--success)' };
      case 'target':
        return { fill: 'var(--status-pending-soft)', stroke: 'var(--status-pending)', text: 'var(--status-pending)' };
      case 'ghost':
        return { fill: 'transparent', stroke: 'var(--ink-muted)', text: 'var(--ink-muted)' };
      default:
        return { fill: 'var(--bg-surface)', stroke: 'var(--subj-ds)', text: 'var(--ink-primary)' };
    }
  };

  return (
    <svg viewBox="0 0 700 286" role="img" aria-label={`AVL 树可视化，当前根为 ${rootVal}，中序遍历 ${inorder.join(',')}`}>
      {/* Edges */}
      {edges.map((e) => {
        const a = byId.get(e.from);
        const b = byId.get(e.to);
        if (!a || !b) return null;
        const isHandoff = b.status === 'handoff';
        return (
          <line
            key={`${e.from}-${e.to}`}
            x1={a.x}
            y1={a.y}
            x2={b.x}
            y2={b.y}
            stroke={isHandoff ? 'var(--subj-cn)' : 'var(--border-strong)'}
            strokeWidth={isHandoff ? 3 : 2.2}
            strokeDasharray={isHandoff ? '6 4' : undefined}
          />
        );
      })}

      {/* Nodes */}
      {nodes.map((n) => {
        const c = nodeColors(n.status);
        const isGhost = n.status === 'ghost';
        return (
          <g
            key={n.id}
            className="svg-anim-node"
            style={{ transform: `translate(${n.x}px, ${n.y}px)`, opacity: isGhost ? 0.48 : 1 }}
          >
            <circle
              r={25}
              fill={c.fill}
              stroke={c.stroke}
              strokeWidth={n.status === 'alert' || n.status === 'pivot' ? 3 : 2.2}
              strokeDasharray={isGhost ? '5 4' : undefined}
            />
            <text
              textAnchor="middle"
              dominantBaseline="central"
              fontSize="17"
              fontWeight="700"
              fontFamily="var(--font-mono)"
              fill={c.text}
            >
              {n.val}
            </text>
            {/* Balance Factor Tag */}
            <rect
              x={22}
              y={-28}
              rx={5}
              width={n.bf.length > 3 ? 62 : 34}
              height={20}
              fill={n.status === 'alert' ? 'var(--boundary-signal)' : 'var(--bg-chrome)'}
              stroke={n.status === 'alert' ? 'var(--boundary-signal)' : 'var(--border-subtle)'}
            />
            <text
              x={22 + (n.bf.length > 3 ? 31 : 17)}
              y={-18}
              textAnchor="middle"
              dominantBaseline="central"
              fontSize="11"
              fontWeight="700"
              fontFamily="var(--font-mono)"
              fill={n.status === 'alert' ? '#ffffff' : 'var(--ink-secondary)'}
            >
              {n.bf}
            </text>
          </g>
        );
      })}

      {/* Domain Invariant Footer Strip */}
      <g transform="translate(24, 252)">
        <rect
          width="652"
          height="28"
          rx="7"
          fill="var(--bg-surface)"
          stroke={balanced ? 'var(--success)' : 'var(--boundary-signal)'}
          strokeWidth="1.2"
        />
        <text
          x="14"
          y="14"
          dominantBaseline="central"
          fontSize="12"
          fontFamily="var(--font-mono)"
          fontWeight="600"
          fill="var(--ink-primary)"
        >
          领域不变量校验 · 根={rootVal} · 中序=[{inorder.join(', ')}] · 状态=
          {balanced ? '全部 |BF| ≤ 1 (通过)' : 'BF(4)=+2 (失衡待右旋)'}
        </text>
      </g>
    </svg>
  );
}

function TcpTimelineSvg({ sceneState }: { sceneState: Record<string, unknown> }) {
  const stage = (sceneState.stage as number) ?? 1;
  const timerText = (sceneState.timerText as string) ?? '';

  return (
    <svg viewBox="0 0 700 284" role="img" aria-label={`TCP 时序图，阶段 ${stage}`}>
      <defs>
        <marker id="arrow-ok" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--subj-cn)" />
        </marker>
        <marker id="arrow-ack" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--success)" />
        </marker>
        <marker id="arrow-retry" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--kid-accent)" />
        </marker>
      </defs>

      {/* Host Headers */}
      <rect x="86" y="10" width="128" height="32" rx="8" fill="var(--subj-cn-soft)" stroke="var(--subj-cn)" strokeWidth="1.6" />
      <text x="150" y="26" textAnchor="middle" dominantBaseline="central" fontSize="13" fontWeight="700" fill="var(--subj-cn)">
        发送端 Host A
      </text>

      <rect x="486" y="10" width="128" height="32" rx="8" fill="var(--subj-ds-soft)" stroke="var(--subj-ds)" strokeWidth="1.6" />
      <text x="550" y="26" textAnchor="middle" dominantBaseline="central" fontSize="13" fontWeight="700" fill="var(--subj-ds)">
        接收端 Host B
      </text>

      {/* Timelines */}
      <line x1="150" y1="42" x2="150" y2="248" stroke="var(--border-strong)" strokeWidth="2.4" />
      <line x1="550" y1="42" x2="550" y2="248" stroke="var(--border-strong)" strokeWidth="2.4" />

      {/* Stage 1: seq=101 -> ack=201 */}
      <g opacity={stage >= 1 ? 1 : 0.2}>
        <line x1="154" y1="68" x2="544" y2="96" stroke="var(--subj-cn)" strokeWidth="2.4" markerEnd="url(#arrow-ok)" />
        <text x="350" y="68" textAnchor="middle" fontSize="12" fontFamily="var(--font-mono)" fontWeight="700" fill="var(--subj-cn)">
          seq=101, len=100B (正常送达)
        </text>
        <line x1="546" y1="104" x2="156" y2="128" stroke="var(--success)" strokeWidth="2.2" strokeDasharray="6 3" markerEnd="url(#arrow-ack)" />
        <text x="350" y="107" textAnchor="middle" fontSize="12" fontFamily="var(--font-mono)" fontWeight="700" fill="var(--success)">
          ACK=201
        </text>
      </g>

      {/* Stage 2: seq=201 LOST mid-flight (NO receive event on Host B!) */}
      {stage >= 2 && (
        <g>
          <line x1="154" y1="146" x2="368" y2="162" stroke="var(--boundary-signal)" strokeWidth="2.6" strokeDasharray="5 4" />
          <circle cx="378" cy="163" r="12" fill="var(--boundary-soft)" stroke="var(--boundary-signal)" strokeWidth="2" />
          <text x="378" y="163" textAnchor="middle" dominantBaseline="central" fontSize="13" fontWeight="800" fill="var(--boundary-signal)">
            ×
          </text>
          <text x="275" y="144" textAnchor="middle" fontSize="12" fontFamily="var(--font-mono)" fontWeight="700" fill="var(--boundary-signal)">
            seq=201, len=100B (丢包!)
          </text>
          <text x="562" y="164" fontSize="11.5" fill="var(--ink-muted)">
            无接收事件
          </text>
          {/* RTO Bracket on Host A */}
          <path d="M 136 146 L 122 146 L 122 204 L 136 204" fill="none" stroke="var(--kid-accent)" strokeWidth="2.2" />
          <text x="115" y="175" textAnchor="end" fontSize="11.5" fontWeight="700" fill="var(--kid-accent)">
            RTO 超时
          </text>
        </g>
      )}

      {/* Stage 3: Timeout retransmit seq=201 -> ack=301 */}
      {stage >= 3 && (
        <g>
          <line x1="154" y1="204" x2="544" y2="226" stroke="var(--kid-accent)" strokeWidth="2.8" markerEnd="url(#arrow-retry)" />
          <text x="350" y="202" textAnchor="middle" fontSize="12" fontFamily="var(--font-mono)" fontWeight="700" fill="var(--kid-accent)">
            [超时重传] seq=201, len=100B (非新数据)
          </text>
          <line x1="546" y1="234" x2="156" y2="248" stroke="var(--success)" strokeWidth="2.2" strokeDasharray="6 3" markerEnd="url(#arrow-ack)" />
          <text x="350" y="247" textAnchor="middle" fontSize="12" fontFamily="var(--font-mono)" fontWeight="700" fill="var(--success)">
            ACK=301 (累计确认推进)
          </text>
        </g>
      )}

      {/* Footer status */}
      <g transform="translate(24, 256)">
        <rect width="652" height="24" rx="6" fill="var(--bg-surface)" stroke="var(--border-subtle)" />
        <text x="14" y="12" dominantBaseline="central" fontSize="11.5" fontFamily="var(--font-mono)" fill="var(--ink-secondary)">
          时序状态 · {timerText} · 约束验证：丢包段不触发 Host B 接收事件
        </text>
      </g>
    </svg>
  );
}

function CpuDatapathSvg({
  sceneState,
  examHideAnswers,
}: {
  sceneState: Record<string, unknown>;
  examHideAnswers?: boolean;
}) {
  const rawAnchors = (sceneState.activeAnchors as string[]) ?? [];
  const activeAnchors = examHideAnswers ? [] : rawAnchors;
  const muxSelect = examHideAnswers ? null : (sceneState.muxSelect as number | null);
  const showOverlay = !examHideAnswers && Boolean(sceneState.showAnswerLayer);

  const isOn = (anchor: string) => activeAnchors.includes(anchor);

  return (
    <svg viewBox="0 0 700 280" role="img" aria-label="CPU 单周期数据通路 SVG 底图与锚点覆盖层">
      {/* Base Layer: Whitelisted Static Schematic (shared viewBox) */}
      <g id="base-schematic">
        {/* RegFile */}
        <rect
          x="42"
          y="42"
          width="130"
          height="112"
          rx="10"
          fill={isOn('reg-file') ? 'var(--subj-co-soft)' : 'var(--bg-surface)'}
          stroke={isOn('reg-file') ? 'var(--subj-co)' : 'var(--border-strong)'}
          strokeWidth={isOn('reg-file') ? 2.8 : 1.8}
        />
        <text x="107" y="70" textAnchor="middle" fontSize="13" fontWeight="700" fill="var(--ink-primary)">
          寄存器堆
        </text>
        <text x="107" y="90" textAnchor="middle" fontSize="11" fontFamily="var(--font-mono)" fill="var(--ink-muted)">
          reg-file
        </text>
        <text x="107" y="114" textAnchor="middle" fontSize="11" fontFamily="var(--font-mono)" fill="var(--ink-secondary)">
          rs1=x6 · rd=x5
        </text>

        {/* ImmGen */}
        <rect
          x="42"
          y="176"
          width="130"
          height="54"
          rx="10"
          fill={isOn('bus-imm') ? 'var(--kid-soft)' : 'var(--bg-surface)'}
          stroke={isOn('bus-imm') ? 'var(--kid-accent)' : 'var(--border-strong)'}
          strokeWidth={isOn('bus-imm') ? 2.6 : 1.8}
        />
        <text x="107" y="198" textAnchor="middle" fontSize="12.5" fontWeight="700" fill="var(--ink-primary)">
          立即数扩展 ImmGen
        </text>
        <text x="107" y="217" textAnchor="middle" fontSize="11.5" fontFamily="var(--font-mono)" fill="var(--kid-accent)">
          SignExt(12)
        </text>

        {/* Bus A: RegFile -> ALU */}
        <path
          d="M 172 78 L 430 78"
          fill="none"
          stroke={isOn('bus-a') ? 'var(--subj-co)' : 'var(--border-strong)'}
          strokeWidth={isOn('bus-a') ? 3.5 : 2}
        />
        <text x="300" y="68" textAnchor="middle" fontSize="11" fontFamily="var(--font-mono)" fill="var(--ink-muted)">
          bus-a (Reg[x6])
        </text>

        {/* RegFile Read2 -> MUX(0) */}
        <path
          d="M 172 132 L 292 132"
          fill="none"
          stroke="var(--border-strong)"
          strokeWidth="2"
          strokeDasharray={muxSelect === 1 ? '4 4' : undefined}
        />
        <text x="232" y="123" textAnchor="middle" fontSize="11" fontFamily="var(--font-mono)" fill="var(--ink-muted)">
          通道 0: ReadData2
        </text>

        {/* bus-imm -> MUX(1) */}
        <path
          d="M 172 203 L 244 203 L 244 172 L 292 172"
          fill="none"
          stroke={isOn('bus-imm') ? 'var(--kid-accent)' : 'var(--border-strong)'}
          strokeWidth={isOn('bus-imm') ? 3.5 : 2}
        />
        <text x="238" y="218" textAnchor="middle" fontSize="11" fontFamily="var(--font-mono)" fill={isOn('bus-imm') ? 'var(--kid-accent)' : 'var(--ink-muted)'}>
          bus-imm (通道 1)
        </text>

        {/* MUX trapezoid: mux-alubsrc */}
        <polygon
          points="292,114 344,126 344,178 292,190"
          fill={isOn('mux-alubsrc') ? 'var(--subj-ds-soft)' : 'var(--bg-surface)'}
          stroke={isOn('mux-alubsrc') ? 'var(--subj-ds)' : 'var(--border-strong)'}
          strokeWidth={isOn('mux-alubsrc') ? 3 : 2}
        />
        <text x="318" y="148" textAnchor="middle" fontSize="12" fontWeight="800" fontFamily="var(--font-mono)" fill="var(--ink-primary)">
          MUX
        </text>
        <text x="304" y="135" fontSize="10.5" fontFamily="var(--font-mono)" fill="var(--ink-muted)">
          0
        </text>
        <text x="304" y="175" fontSize="10.5" fontWeight="700" fontFamily="var(--font-mono)" fill={muxSelect === 1 ? 'var(--subj-ds)' : 'var(--ink-muted)'}>
          1
        </text>

        {/* Control signal ctrl-alusrc */}
        <path
          d="M 318 24 L 318 119"
          fill="none"
          stroke={isOn('ctrl-alusrc') ? 'var(--boundary-signal)' : 'var(--ink-muted)'}
          strokeWidth={isOn('ctrl-alusrc') ? 2.8 : 1.6}
          strokeDasharray="5 3"
        />
        <rect
          x="258"
          y="10"
          width="120"
          height="24"
          rx="6"
          fill={isOn('ctrl-alusrc') ? 'var(--boundary-soft)' : 'var(--bg-chrome)'}
          stroke={isOn('ctrl-alusrc') ? 'var(--boundary-signal)' : 'var(--border-subtle)'}
        />
        <text
          x="318"
          y="22"
          textAnchor="middle"
          dominantBaseline="central"
          fontSize="11.5"
          fontWeight="700"
          fontFamily="var(--font-mono)"
          fill={isOn('ctrl-alusrc') ? 'var(--boundary-signal)' : 'var(--ink-secondary)'}
        >
          ALUSrc = {muxSelect === null ? '?' : muxSelect}
        </text>

        {/* MUX -> ALU */}
        <path
          d="M 344 152 L 430 152"
          fill="none"
          stroke={isOn('mux-alubsrc') ? 'var(--subj-ds)' : 'var(--border-strong)'}
          strokeWidth={isOn('mux-alubsrc') ? 3.5 : 2}
        />

        {/* ALU main */}
        <polygon
          points="430,52 528,84 528,150 430,182 430,130 452,117 430,104"
          fill={isOn('alu-main') ? 'var(--success-soft)' : 'var(--bg-surface)'}
          stroke={isOn('alu-main') ? 'var(--success)' : 'var(--border-strong)'}
          strokeWidth={isOn('alu-main') ? 3 : 2}
        />
        <text x="488" y="114" textAnchor="middle" fontSize="14" fontWeight="800" fontFamily="var(--font-mono)" fill="var(--ink-primary)">
          ALU
        </text>
        <text x="488" y="132" textAnchor="middle" fontSize="10.5" fontFamily="var(--font-mono)" fill="var(--ink-muted)">
          alu-main
        </text>

        {/* Writeback bus-w */}
        <path
          d="M 528 117 L 620 117 L 620 242 L 107 242 L 107 154"
          fill="none"
          stroke={isOn('bus-w') ? 'var(--success)' : 'var(--border-strong)'}
          strokeWidth={isOn('bus-w') ? 3.4 : 1.8}
        />
        <text x="460" y="235" textAnchor="middle" fontSize="11" fontFamily="var(--font-mono)" fontWeight="600" fill={isOn('bus-w') ? 'var(--success)' : 'var(--ink-muted)'}>
          bus-w (写回 Reg[x5], RegWrite=1)
        </text>
      </g>

      {/* Overlay Badge */}
      <g transform="translate(24, 254)">
        <rect width="652" height="22" rx="6" fill="var(--bg-surface)" stroke="var(--border-subtle)" />
        <text x="12" y="11" dominantBaseline="central" fontSize="11" fontFamily="var(--font-mono)" fill="var(--ink-secondary)">
          图层状态：{showOverlay ? `覆盖层已激活 (${activeAnchors.join(', ')})` : '试题原图层（交卷前零答案泄露）'}
        </text>
      </g>
    </svg>
  );
}

export function FigureStage({ family, step, examHideAnswers = false }: FigureStageProps) {
  return (
    <div className="figure-stage-box" aria-live="polite">
      <div className="stage-header-row">
        <span className="mono">
          算子调用：<strong style={{ color: 'var(--ink-primary)' }}>{step.operatorCall}</strong>
        </span>
        <span className="mono">
          图族：{family} · 步骤 {step.index + 1}
        </span>
      </div>
      <div className="stage-svg-host">
        {family === 'tree' && <AvlTreeSvg sceneState={step.sceneState} />}
        {family === 'tcp' && <TcpTimelineSvg sceneState={step.sceneState} />}
        {family === 'datapath-highlight' && (
          <CpuDatapathSvg sceneState={step.sceneState} examHideAnswers={examHideAnswers} />
        )}
        {family !== 'tree' && family !== 'tcp' && family !== 'datapath-highlight' && (
          <LabStageV2 family={family} sceneState={step.sceneState} />
        )}
      </div>
    </div>
  );
}
