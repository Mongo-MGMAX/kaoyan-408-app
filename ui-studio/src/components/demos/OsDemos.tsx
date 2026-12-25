import { useState } from 'react';
import type { QuestionDemoSpec, QuestionItem } from '../../types/uiBridge';
import { useAutoStep } from './demoHooks';

/* ============================================================================
 * 1. 操作系统：进程调度甘特图 / PV 信号量 / 银行家死锁推演
 * ============================================================================ */
export function OsSchedSyncDemo({
  question,
  spec,
}: {
  question: QuestionItem;
  spec: QuestionDemoSpec;
}) {
  const steps = spec.steps;
  const { step, playing, setPlaying, go, prev, next } = useAutoStep(steps.length, question.id, 2400);
  const cur = steps[step] ?? { title: '操作系统机制推演', detail: question.title };
  const text = `${question.title} ${question.stemText}`;

  const isInterrupt = /中断|异常|断点|隐指令|系统调用|访管/.test(text);
  const isCowOrMicro = /写时复制|COW|fork|微内核|分时操作系统/.test(text);
  const isDeadlock = /死锁|银行家|安全序列|必要条件/.test(text);
  const isStateTrans = /就绪态|阻塞态|运行态|状态转换|状态变化/.test(text);
  const isSync = /信号量|PV|互斥|同步|临界区/.test(text);
  const [mutex, setMutex] = useState(1);
  const [brokenCond, setBrokenCond] = useState<number>(-1);

  // 1. 中断 / 异常 / 系统调用：硬件隐指令 vs 软件服务程序 双泳道分工动画
  if (isInterrupt) {
    const phases = [
      { lane: 'hw', tag: '硬件 · 中断隐指令', action: '1. 关中断 & 保存断点(PC)', note: 'Ⅲ 由硬件完成（非服务程序）', tone: 'warn' as const },
      { lane: 'hw', tag: '硬件 · 中断隐指令', action: '2. 保存运行模式(PSW) & 跳入口', note: 'Ⅳ 由硬件完成（非服务程序）', tone: 'warn' as const },
      { lane: 'sw', tag: '软件 · 中断服务程序', action: '3. 保护现场 & 开中断(允许嵌套)', note: 'Ⅰ 由服务程序完成 ✓', tone: 'target' as const },
      { lane: 'sw', tag: '软件 · 中断服务程序', action: '4. 更新系统时间 / 时间片 & 返回', note: 'Ⅱ 由服务程序完成 ✓', tone: 'target' as const },
    ];
    const activePhase = step % phases.length;
    return (
      <div className="idemo-root">
        <div className="idemo-topbar">
          <div className="idemo-tabs">
            {['1. 硬件存断点', '2. 硬件存PSW', '3. 软件开中断', '4. 软件更新时间'].map((label, i) => (
              <button key={label} type="button" className="idemo-tab" data-active={activePhase === i} onClick={() => go(i)}>
                {label}
              </button>
            ))}
          </div>
          <button type="button" className="idemo-play-btn" onClick={() => setPlaying((p) => !p)}>
            {playing ? '⏸ 暂停' : '▶ 播放中断流程'}
          </button>
        </div>

        <div className="idemo-section">
          <div className="idemo-sec-head">
            <span>硬/软件职责双泳道（橙色 = CPU 硬件隐指令瞬间完成；绿色 = 操作系统服务程序软件执行）</span>
            <span className="idemo-badge" data-tone={activePhase < 2 ? 'warn' : 'success'}>
              {activePhase < 2 ? '当前阶段：硬件隐指令' : '当前阶段：中断服务程序 (软件)'}
            </span>
          </div>
          <div className="idemo-strip" style={{ gridTemplateColumns: 'repeat(4, minmax(0, 1fr))' }}>
            {phases.map((p, i) => (
              <div
                key={p.action}
                className="idemo-cell"
                data-state={i === activePhase ? p.tone : i < activePhase ? 'pc' : undefined}
                style={{ textAlign: 'left', padding: '8px 8px' }}
              >
                <div style={{ fontSize: 10.5, opacity: 0.8, marginBottom: 3 }}>{p.tag}</div>
                <div style={{ fontWeight: 700, fontSize: 11.5 }}>{p.action}</div>
                <div className="idemo-cell-sub" style={{ marginTop: 4 }}>{p.note}</div>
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

  // 2. 写时复制 / 微内核 / OS 演进：双态对比与演进轨道
  if (isCowOrMicro) {
    const cards = /分时操作系统/.test(text)
      ? [
          { title: '1965 · MULTICS', sub: '过于庞大复杂，催生精简重写' },
          { title: '1969 · UNIX', sub: 'Ken Thompson 精简分时系统' },
          { title: '1987 · MINIX', sub: 'Tanenbaum 教学用微内核' },
          { title: '1991 · Linux', sub: 'Linus 开源宏内核普及' },
        ]
      : /微内核/.test(text)
        ? [
            { title: '用户态客户端', sub: '发起文件/进程服务请求' },
            { title: '陷入微内核', sub: '仅做 IPC 消息转发与调度' },
            { title: '用户态服务进程', sub: '执行驱动/文件系统逻辑' },
            { title: '经内核返回结果', sub: '模式切换多，但隔离可靠' },
          ]
        : [
            { title: '1. fork() 创建', sub: '父子共享同一物理页框' },
            { title: '2. 标为只读保护', sub: '不立即复制，极速创建' },
            { title: '3. 任一方尝试写入', sub: '触发写保护缺页异常' },
            { title: '4. 分配新页并复制', sub: '修改各自页表，恢复可写' },
          ];
    return (
      <div className="idemo-root">
        <div className="idemo-topbar">
          <div className="idemo-tabs">
            {cards.map((c, i) => (
              <button key={c.title} type="button" className="idemo-tab" data-active={step % 4 === i} onClick={() => go(i)}>
                {c.title}
              </button>
            ))}
          </div>
          <button type="button" className="idemo-play-btn" onClick={() => setPlaying((p) => !p)}>
            {playing ? '⏸ 暂停' : '▶ 播放流程'}
          </button>
        </div>
        <div className="idemo-strip" style={{ gridTemplateColumns: 'repeat(4, minmax(0, 1fr))' }}>
          {cards.map((c, i) => (
            <div key={c.title} className="idemo-cell" data-state={i === step % 4 ? 'pc' : i < step % 4 ? 'target' : undefined}>
              <div><strong>{c.title}</strong></div>
              <div className="idemo-cell-sub">{c.sub}</div>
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

  // 2.5 死锁四大必要条件 + 预防交互开关
  if (isDeadlock) {
    const conds = [
      { name: '1. 互斥条件', breakWay: '改用 SPOOLing 共享化' },
      { name: '2. 占有并等待', breakWay: '静态一次性全部分配' },
      { name: '3. 不可剥夺', breakWay: '申请失败时主动释放已占资源' },
      { name: '4. 循环等待', breakWay: '资源按编号递增顺序申请' },
    ];
    return (
      <div className="idemo-root">
        <div className="idemo-topbar">
          <span className="idemo-ctrl"><strong>点击任意一个必要条件，验证“破坏其一即可防死锁”</strong></span>
          <span className="idemo-badge" data-tone={brokenCond >= 0 ? 'success' : 'danger'}>
            {brokenCond >= 0 ? '✓ 已破坏条件，死锁消除' : '⚠ 四条件全满足：存在死锁风险'}
          </span>
        </div>
        <div className="idemo-strip" style={{ gridTemplateColumns: 'repeat(4, minmax(0, 1fr))' }}>
          {conds.map((c, i) => {
            const broken = brokenCond === i;
            return (
              <button
                key={c.name}
                type="button"
                className="idemo-cell"
                style={{ cursor: 'pointer', textAlign: 'left', padding: 8 }}
                data-state={broken ? 'target' : 'danger'}
                onClick={() => setBrokenCond(broken ? -1 : i)}
              >
                <div style={{ fontWeight: 700, fontSize: 11.5 }}>{c.name}</div>
                <div className="idemo-cell-sub" style={{ marginTop: 3 }}>
                  {broken ? `已破坏：${c.breakWay}` : '点击尝试破坏'}
                </div>
              </button>
            );
          })}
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

  // 2.6 进程三态转换图（明确标注合法路径与两大红线）
  if (isStateTrans) {
    const trans = [
      { label: '就绪态 → 运行态', cause: '被调度程序选中分得 CPU', ok: true },
      { label: '运行态 → 就绪态', cause: '时间片用完 / 被高优先级抢占', ok: true },
      { label: '运行态 → 阻塞态', cause: '主动等待 I/O 或 P(S) 阻塞', ok: true },
      { label: '阻塞态 → 就绪态', cause: 'I/O 完成或 V(S) 唤醒（不可直转运行!）', ok: true },
    ];
    return (
      <div className="idemo-root">
        <div className="idemo-topbar">
          <span className="idemo-ctrl"><strong>进程三态合法转换（红线：就绪✕→阻塞、阻塞✕→运行）</strong></span>
          <button type="button" className="idemo-play-btn" onClick={() => setPlaying((p) => !p)}>
            {playing ? '⏸ 暂停' : '▶ 播放转换'}
          </button>
        </div>
        <div className="idemo-strip" style={{ gridTemplateColumns: 'repeat(4, minmax(0, 1fr))' }}>
          {trans.map((t, i) => (
            <div key={t.label} className="idemo-cell" data-state={i === step % 4 ? 'pc' : i < step % 4 ? 'target' : undefined} style={{ textAlign: 'left', padding: 8 }}>
              <div style={{ fontWeight: 700, fontSize: 11.5 }}>{t.label}</div>
              <div className="idemo-cell-sub" style={{ marginTop: 3 }}>{t.cause}</div>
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

  // 3. 信号量 PV 同步互斥 vs 普通 CPU 调度
  const stages = isSync
    ? ['等待资源 / 队列', 'P(S) 申请与加锁', '临界区互斥执行', 'V(S) 释放与唤醒']
    : ['创建 / 就绪队列', '调度程序选中', 'CPU 占用运行', '时间片到 / 完成'];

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
          {isSync && (
            <button type="button" className="idemo-tab" data-active={mutex === 0} onClick={() => setMutex((m) => (m > 0 ? 0 : 1))}>
              mutex = {mutex} ({mutex > 0 ? '空闲' : '已加锁'})
            </button>
          )}
          <button type="button" className="idemo-play-btn" onClick={() => setPlaying((p) => !p)}>
            {playing ? '⏸ 暂停' : '▶ 播放状态'}
          </button>
        </div>
      </div>

      <div className="idemo-strip" style={{ gridTemplateColumns: 'repeat(4, minmax(0, 1fr))' }}>
        {stages.map((phase, i) => (
          <div key={phase} className="idemo-cell" data-state={i === step % 4 ? 'pc' : i < step % 4 ? 'target' : undefined}>
            <div><strong>{phase}</strong></div>
            <div className="idemo-cell-sub">{i === step % 4 ? '当前阶段' : `阶段 ${i + 1}`}</div>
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
 * 2. 操作系统：虚拟内存 / 两级页表自映射 / 页面置换 (LRU/FIFO/OPT)
 * ============================================================================ */
export function OsVmPageDemo({
  question,
  spec,
}: {
  question: QuestionItem;
  spec: QuestionDemoSpec;
}) {
  const steps = spec.steps;
  const { step, playing, setPlaying, go, prev, next } = useAutoStep(steps.length, question.id, 2300);
  const cur = steps[step] ?? { title: '虚存地址翻译', detail: question.title };

  const isReplace = /LRU|FIFO|OPT|CLOCK|置换|缺页/.test(question.title + question.stemText) && !/两级页表|自映射/.test(question.title);
  const seq = [7, 0, 1, 2, 0, 3, 0, 4];

  if (isReplace) {
    const curPage = seq[step % seq.length];
    return (
      <div className="idemo-root">
        <div className="idemo-topbar">
          <span className="idemo-ctrl">访问页面序列（3 个物理页框）：</span>
          <div className="idemo-tabs">
            <span className="idemo-badge" data-tone="warn">当前访问页号：{curPage}</span>
            <button type="button" className="idemo-play-btn" onClick={() => setPlaying((p) => !p)}>
              {playing ? '⏸ 暂停' : '▶ 置换演练'}
            </button>
          </div>
        </div>
        <div className="idemo-strip" style={{ gridTemplateColumns: `repeat(${seq.length}, minmax(0, 1fr))` }}>
          {seq.map((p, i) => (
            <div key={i} className="idemo-cell" data-state={i === step % seq.length ? 'pc' : i < step % seq.length ? 'target' : undefined}>
              <div><strong>页 {p}</strong></div>
              <div className="idemo-cell-sub">{i === step % seq.length ? '访存中' : `t=${i + 1}`}</div>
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
        <span className="idemo-badge" data-tone="success">32位虚址：10 + 10 + 12</span>
      </div>
      <div className="idemo-fmt-bar">
        <div className="idemo-fmt-seg" style={{ flex: 10 }} data-hot={step === 0 || step === 1}>
          <div>一级页号 (10位)</div><strong>查页目录项</strong>
        </div>
        <div className="idemo-fmt-seg" style={{ flex: 10 }} data-hot={step === 1 || step === 2}>
          <div>二级页号 (10位)</div><strong>查二级页表项</strong>
        </div>
        <div className="idemo-fmt-seg" style={{ flex: 12 }} data-hot={step >= 2}>
          <div>页内偏移 (12位)</div><strong>4KB 页内直拼</strong>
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
 * 3. 操作系统：文件系统索引 (FAT/inode) 与磁盘移臂调度动画
 * ============================================================================ */
export function OsFsDiskDemo({
  question,
  spec,
}: {
  question: QuestionItem;
  spec: QuestionDemoSpec;
}) {
  const steps = spec.steps;
  const { step, playing, setPlaying, go, prev, next } = useAutoStep(steps.length, question.id, 2300);
  const cur = steps[step] ?? { title: '文件与磁盘推演', detail: question.title };

  const tracks = [53, 65, 67, 98, 122, 124, 183];
  const isDisk = /磁盘|磁道|SCAN|SSTF|电梯|移臂/.test(question.title + question.stemText);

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
          {playing ? '⏸ 暂停' : '▶ 播放寻道'}
        </button>
      </div>

      {isDisk ? (
        <div className="idemo-strip" style={{ gridTemplateColumns: `repeat(${tracks.length}, minmax(0, 1fr))` }}>
          {tracks.map((t, i) => (
            <div key={t} className="idemo-cell" data-state={i === step % tracks.length ? 'pc' : i < step % tracks.length ? 'target' : undefined}>
              <div><strong>磁道 {t}</strong></div>
              <div className="idemo-cell-sub">{i === step % tracks.length ? '磁头在此' : `步 ${i + 1}`}</div>
            </div>
          ))}
        </div>
      ) : (
        <div className="idemo-fmt-bar">
          {['目录项 / FCB', 'FAT / inode 索引', '间址块查表', '数据簇 / 磁盘块'].map((seg, i) => (
            <div key={seg} className="idemo-fmt-seg" style={{ flex: 1 }} data-hot={i === step % 4}>
              <div>第 {i + 1} 级</div><strong>{seg}</strong>
            </div>
          ))}
        </div>
      )}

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
