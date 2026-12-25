import { useEffect, useState } from 'react';
import type { QuestionDemoSpec, QuestionItem } from '../../types/uiBridge';
import { useAutoStep } from './demoHooks';

/* ============================================================================
 * 1. 计组：分支指令相对寻址 / CALL压栈 / 指令格式与标志位
 * ============================================================================ */
export function CoIsaBranchDemo({
  question,
  spec,
}: {
  question: QuestionItem;
  spec: QuestionDemoSpec;
}) {
  const variant = spec.variant || 'branch';
  const defaultN = Number(spec.params?.n || 10);
  const immBits = Number(spec.params?.immBits || 15);
  const shift = Number(spec.params?.shift || 2);

  const [step, setStep] = useState(1);
  const [n, setN] = useState(defaultN);
  const [bitMode, setBitMode] = useState<'mag' | 'inv' | 'twos'>('twos');

  useEffect(() => {
    setStep(1);
    setN(defaultN);
    setBitMode('twos');
  }, [question.id, defaultN]);

  // CALL/RET 压栈子视图
  if (variant === 'call-stack') {
    const spHex = step === 1 || step === 3 ? 'BFFF0108H' : 'BFFF0104H';
    const pcHex = step === 1 ? '00002000H (CALL)' : step === 2 ? '子程序入口' : '00002004H (返回)';
    const cur = spec.steps[Math.min(step - 1, spec.steps.length - 1)];
    return (
      <div className="idemo-root">
        <div className="idemo-topbar">
          <div className="idemo-tabs">
            {['1. CALL 前', '2. 压栈后', '3. RET 返回'].map((label, i) => (
              <button key={label} type="button" className="idemo-tab" data-active={step === i + 1} onClick={() => setStep(i + 1)}>
                {label}
              </button>
            ))}
          </div>
          <div className="idemo-tabs">
            <span className="idemo-badge" data-tone="primary">SP = {spHex}</span>
            <span className="idemo-badge" data-tone="success">PC = {pcHex}</span>
          </div>
        </div>
        <div className="idemo-strip" style={{ gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', minWidth: 320 }}>
          <div className="idemo-cell" data-state={step === 1 || step === 3 ? 'pc' : undefined}>
            <div>旧栈顶数据</div>
            <div className="idemo-cell-sub">BFFF0108H {step === 1 || step === 3 ? '← SP' : ''}</div>
          </div>
          <div className="idemo-cell" data-state={step === 2 ? 'target' : undefined}>
            <div><strong>{step === 2 ? '00002004H (返回地址)' : step === 3 ? '已弹出送 PC' : '空闲栈单元'}</strong></div>
            <div className="idemo-cell-sub">BFFF0104H {step === 2 ? '← SP (SP−4)' : ''}</div>
          </div>
          <div className="idemo-cell">
            <div>低地址方向</div>
            <div className="idemo-cell-sub">BFFF0100H</div>
          </div>
        </div>
        <div className="idemo-footer">
          <div className="idemo-explain"><strong>{cur?.title || '栈指针推演'}：</strong>{cur?.detail || question.title}</div>
          <div className="idemo-nav">
            <button type="button" className="idemo-btn" disabled={step === 1} onClick={() => setStep(step - 1)}>上一步</button>
            <button type="button" className="idemo-btn idemo-btn-primary" onClick={() => setStep(step < 3 ? step + 1 : 1)}>下一步</button>
          </div>
        </div>
      </div>
    );
  }

  // 默认：分支指令相对寻址 + imm 补码标准推演
  const instBytes = 1 << shift;
  const pcOffset = (n - 1) * instBytes;
  const byteDelta = -pcOffset;
  const immVal = byteDelta / instBytes;
  const absVal = Math.abs(immVal);
  const mask = (1 << immBits) - 1;
  const toBits = (v: number) => ((v & mask) >>> 0).toString(2).padStart(immBits, '0');
  const activeBits = bitMode === 'mag' ? toBits(absVal) : bitMode === 'inv' ? toBits(~absVal) : toBits(immVal);
  const hexDigits = Math.ceil(immBits / 4);
  const hexStr = ((immVal & mask) >>> 0).toString(16).toUpperCase().padStart(hexDigits, '0') + 'H';
  const padCount = hexDigits * 4 - immBits;
  const groups: Array<{ bits: string; pad: number }> = [];
  let cursor = 0;
  for (let g = 0; g < hexDigits; g++) {
    const take = g === 0 ? 4 - padCount : 4;
    groups.push({ bits: activeBits.slice(cursor, cursor + take), pad: g === 0 ? padCount : 0 });
    cursor += take;
  }
  const xStart = ((n - 0.5) / n) * 600;
  const xEnd = (0.5 / n) * 600;
  const curStepSpec = spec.steps[Math.min(step - 1, spec.steps.length - 1)];

  return (
    <div className="idemo-root">
      <div className="idemo-topbar">
        <div className="idemo-tabs">
          {['1. 算字节偏移', '2. 右移得 imm', `3. ${immBits}位补码`, '4. 转十六进制'].map((label, i) => (
            <button
              key={label}
              type="button"
              className="idemo-tab"
              data-active={step === i + 1}
              onClick={() => {
                setStep(i + 1);
                if (i + 1 === 3) setBitMode('mag');
                if (i + 1 === 4) setBitMode('twos');
              }}
            >
              {label}
            </button>
          ))}
        </div>
        <label className="idemo-ctrl">
          <span>指令数 <strong className="mono">{n}</strong></span>
          <input type="range" min={2} max={12} value={n} onChange={(e) => setN(Number(e.target.value))} />
        </label>
      </div>

      <div className="idemo-section">
        <div className="idemo-sec-head">
          <span>指令排布（每条 {instBytes}B）</span>
          <span className="idemo-badge">Target: +0 | PC: +{pcOffset}</span>
        </div>
        <div className="idemo-scroll-x">
          <div style={{ minWidth: 420 }}>
            <svg viewBox="0 0 600 34" style={{ width: '100%', height: 34, overflow: 'visible' }}>
              <defs>
                <marker id={`co-arr-${question.id}`} markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto">
                  <polygon points="0 0, 7 3.5, 0 7" fill="var(--formal-accent)" />
                </marker>
              </defs>
              <path
                d={`M ${xStart} 32 C ${xStart} 6, ${xEnd} 6, ${xEnd} 30`}
                fill="none"
                stroke="var(--formal-accent)"
                strokeWidth={2}
                strokeDasharray="4 3"
                markerEnd={`url(#co-arr-${question.id})`}
              />
              <rect x={195} y={1} width={210} height={19} rx={9} fill="var(--bg-surface)" stroke="var(--formal-accent)" />
              <text x={300} y={14} textAnchor="middle" fontSize={12} fill="var(--formal-accent)" fontFamily="var(--font-mono)" fontWeight={600}>
                {step === 1 ? `字节偏移 = ${byteDelta} B` : `回跳 ${absVal} 条 (imm = ${immVal})`}
              </text>
            </svg>
            <div className="idemo-strip" style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}>
              {Array.from({ length: n }).map((_, i) => (
                <div key={i} className="idemo-cell" data-state={i === 0 ? 'target' : i === n - 1 ? 'pc' : undefined}>
                  <div><strong>I{i + 1}</strong></div>
                  <div className="idemo-cell-sub">+{i * instBytes}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="idemo-section">
        <div className="idemo-sec-head">
          <div className="idemo-tabs">
            {([['mag', `+|${absVal}|原码`], ['inv', '按位取反'], ['twos', '末位+1补码']] as const).map(([m, l]) => (
              <button key={m} type="button" className="idemo-tab" data-active={bitMode === m} onClick={() => setBitMode(m)}>
                {l}
              </button>
            ))}
          </div>
          <span className="idemo-badge" data-tone="primary">imm = {hexStr}</span>
        </div>
        <div className="idemo-scroll-x">
          <div className="idemo-bits-row">
            {groups.map((g, gi) => {
              const nh = parseInt(g.bits, 2).toString(16).toUpperCase();
              return (
                <div key={gi} className="idemo-nibble-card" data-hot={step === 4}>
                  <div className="idemo-nibble-bits">
                    {Array.from({ length: g.pad }).map((_, pi) => (
                      <span key={pi} className="idemo-bit" data-pad="true">0</span>
                    ))}
                    {g.bits.split('').map((b, bi) => (
                      <span key={bi} className="idemo-bit" data-val={b}>{b}</span>
                    ))}
                  </div>
                  <div className="idemo-hex-tag" data-hot={step === 4 && bitMode === 'twos'}>{nh}H</div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="idemo-footer">
        <div className="idemo-explain">
          <strong>{curStepSpec?.title || `第 ${step} 步`}：</strong>
          {question.id === '408-2027-18'
            ? step === 1
              ? `PC 指向 I${n}(+${pcOffset})，目标 I1(+0)，字节偏移 = ${byteDelta} B。`
              : step === 2
                ? `SEXT(imm) << ${shift} = ${byteDelta} ⇒ imm = ${immVal}。`
                : step === 3
                  ? `求 ${immVal} 的 ${immBits} 位补码：+${absVal} 原码取反加 1。`
                  : `低位每 4 位一组，最高组补 ${padCount} 个 0，合并得 ${hexStr}。`
            : curStepSpec?.detail || question.title}
        </div>
        <div className="idemo-nav">
          <button type="button" className="idemo-btn" disabled={step === 1} onClick={() => setStep(step - 1)}>上一步</button>
          <button type="button" className="idemo-btn idemo-btn-primary" onClick={() => setStep(step < 4 ? step + 1 : 1)}>
            {step === 4 ? '重头演示' : '下一步'}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * 2. 计组：数据表示（大小端 / 补码转换 / IEEE 754 浮点）
 * ============================================================================ */
export function CoBitsFloatDemo({
  question,
  spec,
}: {
  question: QuestionItem;
  spec: QuestionDemoSpec;
}) {
  const isFloat = spec.variant === 'ieee754' || /IEEE|浮点|NaN|阶码/.test(question.title + question.stemText);
  const [preset, setPreset] = useState(0);
  const [endian, setEndian] = useState<'little' | 'big'>('little');
  const defaultVal = Number(spec.params?.val || 65531);
  const [val, setVal] = useState(defaultVal);

  const steps = spec.steps;
  const { step, playing, setPlaying, prev, next } = useAutoStep(steps.length, question.id, 2400);
  const cur = steps[step] ?? { title: '机器数推演', detail: question.title };

  if (isFloat) {
    const presets = [
      { label: '7FC00000H (NaN)', hex: '7FC00000' },
      { label: '7F400000H (规格化)', hex: '7F400000' },
      { label: '7F800000H (+∞)', hex: '7F800000' },
      { label: 'BFC00000H (-1.5)', hex: 'BFC00000' },
    ];
    const hex = presets[preset].hex;
    const bin = parseInt(hex, 16).toString(2).padStart(32, '0');
    const expVal = parseInt(bin.slice(1, 9), 2);
    const fracVal = parseInt(bin.slice(9), 2);
    const kind = expVal === 255 ? (fracVal ? 'NaN (非数)' : '±∞ (无穷)') : '规格化浮点数';
    return (
      <div className="idemo-root">
        <div className="idemo-topbar">
          <div className="idemo-tabs">
            {presets.map((p, i) => (
              <button key={p.hex} type="button" className="idemo-tab" data-active={preset === i} onClick={() => setPreset(i)}>
                {p.label}
              </button>
            ))}
          </div>
          <span className="idemo-badge" data-tone={expVal === 255 && fracVal ? 'danger' : 'primary'}>{kind}</span>
        </div>
        <div className="idemo-fmt-bar">
          <div className="idemo-fmt-seg" style={{ flex: 2 }} data-hot={bin[0] === '1'}>
            <div>S (1位)</div><strong>{bin[0]}</strong>
          </div>
          <div className="idemo-fmt-seg" style={{ flex: 8 }} data-hot={expVal === 255}>
            <div>阶码 E (8位) = {expVal}</div><strong>{bin.slice(1, 9)}</strong>
          </div>
          <div className="idemo-fmt-seg" style={{ flex: 14 }} data-hot={expVal === 255 && fracVal !== 0}>
            <div>尾数 M (23位)</div><strong>{bin.slice(9, 17)} {bin.slice(17, 25)} {bin.slice(25)}</strong>
          </div>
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

  const u16 = val & 0xffff;
  const s16 = u16 >= 0x8000 ? u16 - 0x10000 : u16;
  const hex = u16.toString(16).toUpperCase().padStart(4, '0');
  const hi = hex.slice(0, 2) + 'H';
  const lo = hex.slice(2, 4) + 'H';

  return (
    <div className="idemo-root">
      <div className="idemo-topbar">
        <label className="idemo-ctrl">
          <span>无符号值 <strong className="mono">{u16}</strong> ({hex}H)</span>
          <input type="range" min={65520} max={65535} value={u16} onChange={(e) => setVal(Number(e.target.value))} />
        </label>
        <div className="idemo-tabs">
          <button type="button" className="idemo-tab" data-active={endian === 'little'} onClick={() => setEndian('little')}>小端</button>
          <button type="button" className="idemo-tab" data-active={endian === 'big'} onClick={() => setEndian('big')}>大端</button>
          <button type="button" className="idemo-play-btn" onClick={() => setPlaying((p) => !p)}>{playing ? '⏸' : '▶'}</button>
        </div>
      </div>
      <div className="idemo-strip" style={{ gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', minWidth: 320 }}>
        <div className="idemo-cell" data-state="pc">
          <div><strong>{endian === 'little' ? lo : hi}</strong></div>
          <div className="idemo-cell-sub">低地址字节</div>
        </div>
        <div className="idemo-cell">
          <div><strong>{endian === 'little' ? hi : lo}</strong></div>
          <div className="idemo-cell-sub">高地址字节</div>
        </div>
        <div className="idemo-cell" data-state="target">
          <div><strong>{s16}</strong></div>
          <div className="idemo-cell-sub">16位补码真值</div>
        </div>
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
 * 3. 计组：五段流水线时空甘特图与转发/阻塞演示
 * ============================================================================ */
export function CoPipelineCpuDemo({
  question,
  spec,
}: {
  question: QuestionItem;
  spec: QuestionDemoSpec;
}) {
  const [forwarding, setForwarding] = useState(true);
  const steps = spec.steps;
  const { step, playing, setPlaying, go, prev, next } = useAutoStep(steps.length, question.id, 2200);
  const cur = steps[step] ?? { title: '流水线时空推演', detail: question.title };

  const rows = forwarding
    ? [
        { name: 'I1 (LW)', stages: ['IF', 'ID', 'EX', 'MEM', 'WB', '', '', ''] },
        { name: 'I2 (ADD)', stages: ['', 'IF', 'ID', 'STALL', 'EX', 'MEM', 'WB', ''] },
        { name: 'I3 (SUB)', stages: ['', '', 'IF', 'STALL', 'ID', 'EX', 'MEM', 'WB'] },
      ]
    : [
        { name: 'I1 (LW)', stages: ['IF', 'ID', 'EX', 'MEM', 'WB', '', '', ''] },
        { name: 'I2 (ADD)', stages: ['', 'IF', 'ID', 'STALL', 'STALL', 'EX', 'MEM', 'WB'] },
        { name: 'I3 (SUB)', stages: ['', '', 'IF', 'STALL', 'STALL', 'ID', 'EX', 'MEM'] },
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
        <div className="idemo-tabs">
          <button type="button" className="idemo-tab" data-active={forwarding} onClick={() => setForwarding((v) => !v)}>
            {forwarding ? '✓ 已开启转发' : '✕ 关闭转发'}
          </button>
          <button type="button" className="idemo-play-btn" onClick={() => setPlaying((p) => !p)}>
            {playing ? '⏸ 暂停' : '▶ 播放时钟'}
          </button>
        </div>
      </div>

      <div className="idemo-scroll-x">
        <div className="idemo-gantt">
          <div className="idemo-gantt-row" style={{ gridTemplateColumns: '78px repeat(8, minmax(0, 1fr))' }}>
            <span className="mono" style={{ fontSize: 11, color: 'var(--ink-muted)' }}>指令 / 周期</span>
            {[1, 2, 3, 4, 5, 6, 7, 8].map((c) => (
              <div key={c} className="idemo-gantt-cell" style={{ background: 'var(--bg-chrome)' }}>T{c}</div>
            ))}
          </div>
          {rows.map((r) => (
            <div key={r.name} className="idemo-gantt-row" style={{ gridTemplateColumns: '78px repeat(8, minmax(0, 1fr))' }}>
              <strong className="mono" style={{ fontSize: 11 }}>{r.name}</strong>
              {r.stages.map((st, ci) => (
                <div
                  key={ci}
                  className="idemo-gantt-cell"
                  data-stage={st || undefined}
                  style={{ opacity: ci <= step + 3 ? 1 : 0.35 }}
                >
                  {st === 'STALL' ? '阻塞' : st}
                </div>
              ))}
            </div>
          ))}
        </div>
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
 * 4. 计组：Cache 组相联地址划分 / 交叉编址多模块访存
 * ============================================================================ */
export function CoCacheMemDemo({
  question,
  spec,
}: {
  question: QuestionItem;
  spec: QuestionDemoSpec;
}) {
  const isInterleaved = spec.variant === 'interleaved' || /交叉编址/.test(question.title + question.stemText);
  const [offset, setOffset] = useState(4);
  const [ways, setWays] = useState(4);
  const steps = spec.steps;
  const { step, go, prev, next } = useAutoStep(steps.length, question.id, 2400);
  const cur = steps[step] ?? { title: '存储层次推演', detail: question.title };

  if (isInterleaved) {
    const reads = Math.ceil((offset + 8) / 8);
    return (
      <div className="idemo-root">
        <div className="idemo-topbar">
          <label className="idemo-ctrl">
            <span>起始偏移 <strong className="mono">{offset}</strong></span>
            <input type="range" min={0} max={7} value={offset} onChange={(e) => setOffset(Number(e.target.value))} />
          </label>
          <span className="idemo-badge" data-tone={reads > 1 ? 'warn' : 'success'}>读 8B 需访存 {reads} 次</span>
        </div>
        {[0, 1].map((row) => (
          <div key={row} className="idemo-strip" style={{ gridTemplateColumns: '74px repeat(8, minmax(0, 1fr))' }}>
            <div className="idemo-cell" style={{ background: 'var(--bg-chrome)', fontWeight: 700 }}>第 {row + 1} 组</div>
            {Array.from({ length: 8 }).map((_, m) => {
              const bi = row * 8 + m;
              const hit = bi >= offset && bi < offset + 8;
              return (
                <div key={m} className="idemo-cell" data-state={hit ? (row === 0 ? 'pc' : 'warn') : undefined}>
                  <strong>M{m}</strong>
                </div>
              );
            })}
          </div>
        ))}
        <div className="idemo-footer">
          <div className="idemo-explain"><strong>{cur.title}：</strong>{cur.detail}</div>
        </div>
      </div>
    );
  }

  const sets = 32 / ways;
  const setBits = Math.round(Math.log2(sets));
  const tagBits = 24 - setBits - 5;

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
        <label className="idemo-ctrl">
          <span>相联度</span>
          <select value={ways} onChange={(e) => setWays(Number(e.target.value))}>
            <option value={1}>直接映射 (1路)</option>
            <option value={2}>2路组相联</option>
            <option value={4}>4路组相联</option>
            <option value={8}>8路组相联</option>
          </select>
        </label>
      </div>
      <div className="idemo-fmt-bar">
        <div className="idemo-fmt-seg" style={{ flex: tagBits }} data-hot={true}>
          <div>Tag 标记 ({tagBits}位)</div><strong>高 {tagBits} 位</strong>
        </div>
        <div className="idemo-fmt-seg" style={{ flex: Math.max(3, setBits) }} data-hot={true}>
          <div>组号 ({setBits}位)</div><strong>共 {sets} 组</strong>
        </div>
        <div className="idemo-fmt-seg" style={{ flex: 5 }}>
          <div>块内偏移 (5位)</div><strong>32B / 块</strong>
        </div>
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
