import { useState } from 'react';
import type { QuestionDemoSpec, QuestionItem } from '../../types/uiBridge';
import { useAutoStep } from './demoHooks';

/* ============================================================================
 * 1. 计网协议动态时序与窗口交互引擎 (TCP/拥塞控制/SR/GBN/DNS/HTTP)
 * ============================================================================ */
export function CnProtocolSeqDemo({
  question,
  spec,
}: {
  question: QuestionItem;
  spec: QuestionDemoSpec;
}) {
  const steps = spec.steps;
  const { step, playing, setPlaying, go, prev, next } = useAutoStep(steps.length, question.id, 2300);
  const cur = steps[step] ?? { title: '传输阶段', detail: question.title };
  const text = `${question.title} ${question.stemText}`;

  // A. TCP/IP 与 OSI 协议分层封装动画
  if (/应用层|传输层|网络层|数据链路层|物理层|OSI|体系结构|下一层/.test(text) && !/seq|ack|窗口|重传/.test(text)) {
    const layers = [
      { name: '5. 应用层', pdu: '报文 (HTTP/DNS/SMTP)', desc: '面向用户应用进程间通信' },
      { name: '4. 传输层', pdu: '报文段 (TCP/UDP)', desc: '端到端进程复用、可靠传输/拥塞控制' },
      { name: '3. 网络层', pdu: 'IP 分组 / 数据报', desc: '路由选择与跨网段逻辑寻址' },
      { name: '2. 数据链路层', pdu: '帧 (MAC/CRC)', desc: '相邻节点成帧、差错检测与介质访问' },
      { name: '1. 物理层', pdu: '比特流 (Bit)', desc: '透明传输原始 0/1 物理信号' },
    ];
    const activeLayer = step % layers.length;
    return (
      <div className="idemo-root">
        <div className="idemo-topbar">
          <span className="idemo-ctrl"><strong>TCP/IP 五层协议栈（点击逐层查看封装与服务）</strong></span>
          <button type="button" className="idemo-play-btn" onClick={() => setPlaying((p) => !p)}>
            {playing ? '⏸ 暂停' : '▶ 逐层封装'}
          </button>
        </div>
        <div className="idemo-strip" style={{ gridTemplateColumns: 'repeat(5, minmax(0, 1fr))' }}>
          {layers.map((ly, i) => (
            <button
              key={ly.name}
              type="button"
              className="idemo-cell"
              style={{ cursor: 'pointer', textAlign: 'left', padding: 8 }}
              data-state={i === activeLayer ? 'pc' : i < activeLayer ? 'target' : undefined}
              onClick={() => go(i)}
            >
              <div style={{ fontWeight: 700, fontSize: 11.5 }}>{ly.name}</div>
              <div className="idemo-cell-sub" style={{ marginTop: 3 }}>{ly.pdu}</div>
              <div className="idemo-cell-sub" style={{ marginTop: 2 }}>{ly.desc}</div>
            </button>
          ))}
        </div>
        <div className="idemo-footer">
          <div className="idemo-explain"><strong>{cur.title}：</strong>{cur.detail}</div>
          <div className="idemo-nav">
            <button type="button" className="idemo-btn" disabled={step === 0} onClick={prev}>上一层</button>
            <button type="button" className="idemo-btn idemo-btn-primary" onClick={next}>下一层</button>
          </div>
        </div>
      </div>
    );
  }

  // B. DHCP 四步租约交互流程
  if (/DHCP/.test(text)) {
    const dhcpSteps = [
      { title: '1. Discover (发现)', dir: '客户端 → 广播', ip: '0.0.0.0 → 255.255.255.255' },
      { title: '2. Offer (提供)', dir: '服务器 → 客户端', ip: '分配候选 IP 与租期' },
      { title: '3. Request (请求)', dir: '客户端 → 广播', ip: '0.0.0.0 确认选用该服务器' },
      { title: '4. ACK (确认)', dir: '服务器 → 客户端', ip: '正式生效；T1 时刻单播续租' },
    ];
    return (
      <div className="idemo-root">
        <div className="idemo-topbar">
          <span className="idemo-ctrl"><strong>DHCP 动态地址获取四步握手（基于 UDP 67/68）</strong></span>
          <button type="button" className="idemo-play-btn" onClick={() => setPlaying((p) => !p)}>
            {playing ? '⏸ 暂停' : '▶ 播放租约'}
          </button>
        </div>
        <div className="idemo-strip" style={{ gridTemplateColumns: 'repeat(4, minmax(0, 1fr))' }}>
          {dhcpSteps.map((ds, i) => (
            <div key={ds.title} className="idemo-cell" data-state={i === step % 4 ? 'pc' : i < step % 4 ? 'target' : undefined} style={{ textAlign: 'left', padding: 8 }}>
              <div style={{ fontWeight: 700, fontSize: 11.5 }}>{ds.title}</div>
              <div className="idemo-cell-sub" style={{ marginTop: 2 }}>{ds.dir}</div>
              <div className="idemo-cell-sub" style={{ marginTop: 2 }}>{ds.ip}</div>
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

  const variant = spec.variant || 'tcp';
  const leftLabel = String(spec.params?.leftNode || '发送方 / 主机甲');
  const rightLabel = String(spec.params?.rightNode || '接收方 / 主机乙');
  const packets = (spec.params?.packets as Array<{ from: 'L' | 'R'; label: string; kind?: 'ok' | 'ack' | 'loss' }>) || [
    { from: 'L', label: 'SYN / 数据帧 (seq=x)', kind: 'ok' },
    { from: 'R', label: 'SYN+ACK (ack=x+1)', kind: 'ack' },
    { from: 'L', label: 'ACK / 重传确认', kind: 'ok' },
  ];

  // 如果是 SR / 滑动窗口，叠加可交互窗口状态条
  const winSize = Number(spec.params?.winSize || 4);
  const seqTotal = Number(spec.params?.seqTotal || 8);

  return (
    <div className="idemo-root">
      <div className="idemo-topbar">
        <div className="idemo-tabs">
          {steps.map((s, i) => (
            <button key={i} type="button" className="idemo-tab" data-active={step === i} onClick={() => go(i)}>
              {i + 1}. {s.title.slice(0, 10)}
            </button>
          ))}
        </div>
        <button type="button" className="idemo-play-btn" onClick={() => setPlaying((p) => !p)}>
          {playing ? '⏸ 暂停发包' : '▶ 动态发包'}
        </button>
      </div>

      {/* SVG 交互式双端时序发包动画 */}
      <div className="idemo-section">
        <div className="idemo-sec-head">
          <span>双端协议交互时序（实时高亮当前报文）</span>
          <span className="idemo-badge" data-tone="primary">
            {cur.badge || variant.toUpperCase()}
          </span>
        </div>
        <div className="idemo-scroll-x">
          <svg
            viewBox={`0 0 560 ${Math.max(130, 56 + packets.length * 34)}`}
            style={{ width: '100%', minWidth: 400, height: Math.max(130, 56 + packets.length * 34) }}
          >
            {/* 左右两端节点与生命线 */}
            <rect x={28} y={8} width={140} height={28} rx={7} fill="var(--subj-cn-soft)" stroke="var(--subj-cn)" strokeWidth={1.6} />
            <text x={98} y={26} textAnchor="middle" fontSize={12} fontWeight={700} fill="var(--subj-cn)">
              {leftLabel}
            </text>
            <line x1={98} y1={36} x2={98} y2={48 + packets.length * 34} stroke="var(--border-strong)" strokeWidth={2} />

            <rect x={392} y={8} width={140} height={28} rx={7} fill="var(--subj-ds-soft)" stroke="var(--subj-ds)" strokeWidth={1.6} />
            <text x={462} y={26} textAnchor="middle" fontSize={12} fontWeight={700} fill="var(--subj-ds)">
              {rightLabel}
            </text>
            <line x1={462} y1={36} x2={462} y2={48 + packets.length * 34} stroke="var(--border-strong)" strokeWidth={2} />

            {packets.map((p, i) => {
              const visible = i <= step;
              const isNow = i === Math.min(step, packets.length - 1);
              const y = 58 + i * 32;
              const x1 = p.from === 'L' ? 102 : 458;
              const x2 = p.from === 'L' ? 454 : 106;
              const mid = (x1 + x2) / 2;
              const color =
                p.kind === 'loss'
                  ? 'var(--danger)'
                  : p.kind === 'ack'
                    ? 'var(--success)'
                    : 'var(--formal-accent)';
              return (
                <g key={i} opacity={visible ? 1 : 0.2}>
                  <line
                    x1={x1}
                    y1={y}
                    x2={p.kind === 'loss' ? mid : x2}
                    y2={y + 10}
                    stroke={color}
                    strokeWidth={isNow ? 3 : 2}
                    strokeDasharray={p.kind === 'ack' ? '5 3' : p.kind === 'loss' ? '4 4' : undefined}
                  />
                  {p.kind === 'loss' ? (
                    <text x={mid + 8} y={y + 13} fontSize={14} fontWeight={800} fill="var(--danger)">
                      ✕ 丢包/重复
                    </text>
                  ) : (
                    <circle cx={x2} cy={y + 10} r={isNow ? 5 : 3.5} fill={color} className={isNow ? 'idemo-pulse' : undefined} />
                  )}
                  <rect
                    x={mid - 110}
                    y={y - 13}
                    width={220}
                    height={17}
                    rx={5}
                    fill="var(--bg-surface)"
                    stroke={isNow ? color : 'var(--border-subtle)'}
                    strokeWidth={1}
                  />
                  <text
                    x={mid}
                    y={y - 1}
                    textAnchor="middle"
                    fontSize={11.5}
                    fontFamily="var(--font-mono)"
                    fontWeight={isNow ? 700 : 500}
                    fill={color}
                  >
                    {p.label}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      </div>

      {/* 窗口滑块状态（适用于 SR / GBN / TCP 滑动窗口） */}
      {(variant === 'sr' || variant === 'gbn' || variant === 'window') && (
        <div className="idemo-section">
          <div className="idemo-sec-head">
            <span>滑动窗口状态（窗口大小 = {winSize}）</span>
            <span className="idemo-badge" data-tone="warn">
              当前窗口：[{step} ~ {(step + winSize - 1) % seqTotal}]
            </span>
          </div>
          <div className="idemo-strip" style={{ gridTemplateColumns: `repeat(${seqTotal}, minmax(0, 1fr))` }}>
            {Array.from({ length: seqTotal }).map((_, seq) => {
              const inWin = seq >= step && seq < step + winSize;
              const done = seq < step;
              const state = inWin ? (seq === step ? 'pc' : 'target') : undefined;
              return (
                <div key={seq} className="idemo-cell" data-state={state}>
                  <div><strong>帧 {seq}</strong></div>
                  <div className="idemo-cell-sub">{done ? '已确认' : inWin ? '窗口内' : '待发'}</div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className="idemo-footer">
        <div className="idemo-explain">
          <strong>{cur.title}：</strong>{cur.detail}
        </div>
        <div className="idemo-nav">
          <button type="button" className="idemo-btn" disabled={step === 0} onClick={prev}>上一步</button>
          <button type="button" className="idemo-btn idemo-btn-primary" onClick={next}>
            {step === steps.length - 1 ? '重播时序' : '下一帧'}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * 2. IP / CIDR 子网划分 / 最长前缀路由匹配 / NAT 交互引擎
 * ============================================================================ */
export function CnIpRouteDemo({
  question,
  spec,
}: {
  question: QuestionItem;
  spec: QuestionDemoSpec;
}) {
  const steps = spec.steps;
  const { step, playing, setPlaying, go, prev, next } = useAutoStep(steps.length, question.id, 2400);
  const cur = steps[step] ?? { title: '路由与地址匹配', detail: question.title };

  const defaultPrefix = Number(spec.params?.prefixLen || 24);
  const [prefixLen, setPrefixLen] = useState(Math.min(30, Math.max(8, defaultPrefix)));
  const hostBits = 32 - prefixLen;
  const usableHosts = Math.max(0, Math.pow(2, hostBits) - 2);
  const maskBytes = [0, 1, 2, 3].map((i) => {
    const bits = Math.min(8, Math.max(0, prefixLen - i * 8));
    return bits === 0 ? 0 : (0xff << (8 - bits)) & 0xff;
  });

  const routes = (spec.params?.routes as Array<{ net: string; nextHop: string; iface: string; len: number }>) || [
    { net: '192.168.3.0/27', nextHop: '直连', iface: 'E2', len: 27 },
    { net: '192.168.3.64/26', nextHop: '直连', iface: 'E1', len: 26 },
    { net: '192.168.3.0/24', nextHop: '192.168.3.2', iface: 'E2', len: 24 },
    { net: '0.0.0.0/0', nextHop: '默认网关', iface: 'L0', len: 0 },
  ];

  return (
    <div className="idemo-root">
      <div className="idemo-topbar">
        <div className="idemo-tabs">
          {steps.map((s, i) => (
            <button key={i} type="button" className="idemo-tab" data-active={step === i} onClick={() => go(i)}>
              {i + 1}. {s.title.slice(0, 10)}
            </button>
          ))}
        </div>
        <label className="idemo-ctrl">
          <span>CIDR 前缀 <strong className="mono">/{prefixLen}</strong></span>
          <input type="range" min={16} max={30} value={prefixLen} onChange={(e) => setPrefixLen(Number(e.target.value))} />
        </label>
      </div>

      {/* 32位 IP 网络号 / 主机号实时划分条 */}
      <div className="idemo-section">
        <div className="idemo-sec-head">
          <span>子网掩码：<code className="mono">{maskBytes.join('.')}</code></span>
          <span className="idemo-badge" data-tone="primary">
            网络位 {prefixLen}b | 主机位 {hostBits}b | 可用主机 {usableHosts}
          </span>
        </div>
        <div className="idemo-fmt-bar">
          <div className="idemo-fmt-seg" style={{ flex: prefixLen }} data-hot={true}>
            网络前缀 ({prefixLen} 位)
          </div>
          <div className="idemo-fmt-seg" style={{ flex: Math.max(4, hostBits) }}>
            主机号 ({hostBits} 位)
          </div>
        </div>
      </div>

      {/* 路由表最长前缀匹配表 */}
      <div className="idemo-section">
        <div className="idemo-sec-head">
          <span>路由转发表匹配演示（按最长前缀优先）</span>
          <button type="button" className="idemo-play-btn" onClick={() => setPlaying((p) => !p)}>
            {playing ? '⏸ 暂停' : '▶ 演练匹配'}
          </button>
        </div>
        <table className="idemo-route-table">
          <thead>
            <tr>
              <th>目的网络 / 前缀</th>
              <th>下一跳</th>
              <th>接口</th>
              <th>匹配状态</th>
            </tr>
          </thead>
          <tbody>
            {routes.map((r, i) => {
              const isBest = i === step % routes.length;
              return (
                <tr key={r.net + i} data-match={isBest ? 'best' : undefined}>
                  <td>{r.net}</td>
                  <td>{r.nextHop}</td>
                  <td>{r.iface}</td>
                  <td>{isBest ? '✓ 最长前缀命中' : '候选表项'}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="idemo-footer">
        <div className="idemo-explain">
          <strong>{cur.title}：</strong>{cur.detail}
        </div>
        <div className="idemo-nav">
          <button type="button" className="idemo-btn" disabled={step === 0} onClick={prev}>上一步</button>
          <button type="button" className="idemo-btn idemo-btn-primary" onClick={next}>下一步</button>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * 3. 数据链路层：交换机自学习 / 802.11 帧 / CSMA/CD / ARP 拓扑交互引擎
 * ============================================================================ */
export function CnFrameMacDemo({
  question,
  spec,
}: {
  question: QuestionItem;
  spec: QuestionDemoSpec;
}) {
  const steps = spec.steps;
  const { step, playing, setPlaying, go, prev, next } = useAutoStep(steps.length, question.id, 2400);
  const cur = steps[step] ?? { title: '链路帧转发', detail: question.title };
  const text = `${question.title} ${question.stemText}`;

  if (/ARP/.test(text) && !/802\.11/.test(text)) {
    const arpSteps = [
      { title: '1. 查本地 ARP 缓存', note: '已知目标 IP，缺失对应 MAC' },
      { title: '2. 广播 ARP 请求帧', note: '目的 MAC = FF-FF-FF-FF-FF-FF（限本局域网）' },
      { title: '3. 目标主机单播应答', note: '返回自身 MAC，沿交换机单播回源端口' },
      { title: '4. 写入 ARP 缓存表', note: '后续帧直接封装单播 MAC 发送' },
    ];
    return (
      <div className="idemo-root">
        <div className="idemo-topbar">
          <span className="idemo-ctrl"><strong>ARP 地址解析（IP → MAC：广播请求 + 单播应答）</strong></span>
          <button type="button" className="idemo-play-btn" onClick={() => setPlaying((p) => !p)}>
            {playing ? '⏸ 暂停' : '▶ 播放解析'}
          </button>
        </div>
        <div className="idemo-strip" style={{ gridTemplateColumns: 'repeat(4, minmax(0, 1fr))' }}>
          {arpSteps.map((a, i) => (
            <div key={a.title} className="idemo-cell" data-state={i === step % 4 ? 'pc' : i < step % 4 ? 'target' : undefined} style={{ textAlign: 'left', padding: 8 }}>
              <div style={{ fontWeight: 700, fontSize: 11.5 }}>{a.title}</div>
              <div className="idemo-cell-sub" style={{ marginTop: 3 }}>{a.note}</div>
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

  const ports = ['主机 A (端口1)', '交换机 / AP', '主机 B (端口2)', '主机 C (端口3)'];

  return (
    <div className="idemo-root">
      <div className="idemo-topbar">
        <div className="idemo-tabs">
          {steps.map((s, i) => (
            <button key={i} type="button" className="idemo-tab" data-active={step === i} onClick={() => go(i)}>
              {i + 1}. {s.title.slice(0, 10)}
            </button>
          ))}
        </div>
        <button type="button" className="idemo-play-btn" onClick={() => setPlaying((p) => !p)}>
          {playing ? '⏸ 暂停' : '▶ 动态转发'}
        </button>
      </div>

      <div className="idemo-section">
        <div className="idemo-sec-head">
          <span>局域网链路层帧转发与地址学习拓扑</span>
          <span className="idemo-badge" data-tone="success">{cur.badge || '帧转发演示'}</span>
        </div>
        <div className="idemo-strip" style={{ gridTemplateColumns: 'repeat(4, minmax(0, 1fr))' }}>
          {ports.map((p, i) => {
            const state =
              i === 0 && step === 0
                ? 'pc'
                : i === 1 && step >= 1
                  ? 'warn'
                  : i === 2 && step >= 2
                    ? 'target'
                    : undefined;
            return (
              <div key={p} className="idemo-cell" data-state={state}>
                <div><strong>{p}</strong></div>
                <div className="idemo-cell-sub">
                  {state === 'pc' ? '发送帧' : state === 'warn' ? '学习源MAC/查表' : state === 'target' ? '精准单播接收' : '静默/泛洪检测'}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="idemo-footer">
        <div className="idemo-explain">
          <strong>{cur.title}：</strong>{cur.detail}
        </div>
        <div className="idemo-nav">
          <button type="button" className="idemo-btn" disabled={step === 0} onClick={prev}>上一步</button>
          <button type="button" className="idemo-btn idemo-btn-primary" onClick={next}>下一步</button>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * 4. 时延 / 带宽 / 卫星存储转发流水线交互引擎
 * ============================================================================ */
export function CnDelayBwDemo({
  question,
  spec,
}: {
  question: QuestionItem;
  spec: QuestionDemoSpec;
}) {
  const defaultBw = Number(spec.params?.bwMbps || 20);
  const defaultDist = Number(spec.params?.distKm || 480);
  const defaultPkts = Number(spec.params?.pkts || 1000);
  const pktBytes = Number(spec.params?.pktBytes || 1000);

  const [bw, setBw] = useState(defaultBw);
  const [pkts, setPkts] = useState(defaultPkts);

  const tProp = (defaultDist / 300000) * 1000;
  const tSendOne = ((pktBytes * 8) / (bw * 1e6)) * 1000;
  const tSendAll = pkts * tSendOne;
  const total = tSendAll + tProp + tSendOne + tProp;

  const cur = spec.steps[0] ?? { title: '存储转发流水线', detail: question.title };

  return (
    <div className="idemo-root">
      <div className="idemo-topbar">
        <label className="idemo-ctrl">
          <span>带宽 <strong className="mono">{bw} Mbps</strong></span>
          <input type="range" min={10} max={100} step={10} value={bw} onChange={(e) => setBw(Number(e.target.value))} />
        </label>
        <label className="idemo-ctrl">
          <span>分组数 <strong className="mono">{pkts}</strong></span>
          <input type="range" min={100} max={2000} step={100} value={pkts} onChange={(e) => setPkts(Number(e.target.value))} />
        </label>
        <span className="idemo-badge" data-tone="primary">总时延 = {total.toFixed(1)} ms</span>
      </div>

      <div className="idemo-fmt-bar">
        <div className="idemo-fmt-seg" style={{ flex: 6 }} data-hot={true}>
          <div>连续发送 {pkts} 组</div>
          <strong>{tSendAll.toFixed(1)} ms</strong>
        </div>
        <div className="idemo-fmt-seg" style={{ flex: 2 }}>
          <div>上行传播</div>
          <strong>{tProp.toFixed(1)} ms</strong>
        </div>
        <div className="idemo-fmt-seg" style={{ flex: 2 }} data-hot={true}>
          <div>末组转发</div>
          <strong>{tSendOne.toFixed(2)} ms</strong>
        </div>
        <div className="idemo-fmt-seg" style={{ flex: 2 }}>
          <div>下行传播</div>
          <strong>{tProp.toFixed(1)} ms</strong>
        </div>
      </div>

      <div className="idemo-footer">
        <div className="idemo-explain">
          <strong>{cur.title}：</strong>{cur.detail}
        </div>
      </div>
    </div>
  );
}
