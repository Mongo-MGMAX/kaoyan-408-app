import { Bookmark, BookmarkCheck, History, PlayCircle, Shuffle, Trash2, Code2 } from 'lucide-react';
import { relTime, scopeLabel, type ManualMark, type PositionedRecord } from '../data/progressMemory';

export interface CompositeEntry {
  year: number;
  slot: number;
  title: string;
  needsCode: boolean;
}

interface MemoryPanelProps {
  positions: PositionedRecord[];
  currentKey: string;
  currentSlot: number;
  currentTotal: number;
  currentAnswered: number;
  currentTitle: string;
  onJump: (key: string) => void;
  manualMark: ManualMark | null;
  onJumpManual: () => void;
  onClearManual: () => void;
  composites?: CompositeEntry[];
  onJumpComposite?: (year: number, slot: number) => void;
  onShuffleRestart?: () => void;
}

export function MemoryPanel({
  positions,
  currentKey,
  currentSlot,
  currentTotal,
  currentAnswered,
  currentTitle,
  onJump,
  manualMark,
  onJumpManual,
  onClearManual,
  composites = [],
  onJumpComposite,
  onShuffleRestart,
}: MemoryPanelProps) {
  const last = positions[0];
  const pct = currentTotal > 0 ? Math.round((currentAnswered / currentTotal) * 100) : 0;
  const canResume = Boolean(last && last.key !== currentKey);

  return (
    <aside className="memory-sidebar" aria-label="记忆位置与学习进度">
      <header className="mem-head">
        <span className="mem-title">
          <History size={15} /> 记忆位置
        </span>
        <span className="mem-auto">自动保存</span>
      </header>

      {/* Current scope progress */}
      <div className="mem-current">
        <div className="mem-current-row">
          <span className="mono mem-slot">第 {String(currentSlot).padStart(2, '0')} 题</span>
          <span className="mem-of">/ 共 {currentTotal} 题</span>
        </div>
        <div className="mem-title-line" title={currentTitle}>{currentTitle}</div>
        <div className="mem-bar" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
          <div className="mem-bar-fill" style={{ width: `${pct}%` }} />
        </div>
        <div className="mem-stat">
          已答 <strong>{currentAnswered}</strong> · 进度 <strong>{pct}%</strong>
        </div>
      </div>

      {/* Resume last global position */}
      <button
        type="button"
        className="mem-resume"
        disabled={!canResume}
        onClick={() => last && onJump(last.key)}
        title={canResume ? `回到 ${scopeLabel(last)} 第 ${last.slot} 题` : '当前视图即上次学习位置'}
      >
        <PlayCircle size={15} />
        {canResume ? `继续上次 · ${scopeLabel(last)} #${last.slot}` : '当前即上次位置'}
      </button>

      {/* Random shuffle & restart from #1 */}
      {onShuffleRestart && (
        <button
          type="button"
          className="mem-resume"
          style={{
            marginTop: 6,
            borderColor: 'var(--subj-ds-border)',
            background: 'var(--subj-ds-soft)',
            color: 'var(--subj-ds)',
          }}
          onClick={onShuffleRestart}
          title="重新随机打乱四科题目顺序，并从第 1 题开始"
        >
          <Shuffle size={15} />
          随机重来（打乱题序）
        </button>
      )}

      {/* Explicit manual save point */}
      {manualMark && (
        <div className="mem-manual">
          <div className="mem-manual-head">
            <Bookmark size={13} /> 手动保存点
            <span className="mem-item-time">{relTime(manualMark.savedAt)}</span>
          </div>
          <div className="mem-item-mid">
            <span className="mono">#{String(manualMark.slot).padStart(2, '0')}</span>
            <span className="mem-item-title" title={manualMark.title}>{manualMark.title}</span>
          </div>
          <div className="mem-manual-sub">{scopeLabel(manualMark)} · 下次启动自动跳到此处</div>
          <div className="mem-manual-actions">
            <button type="button" className="mem-manual-jump" onClick={onJumpManual}>
              <PlayCircle size={13} /> 跳到保存点
            </button>
            <button type="button" className="mem-manual-clear" onClick={onClearManual} title="清除手动保存点">
              <Trash2 size={13} />
            </button>
          </div>
        </div>
      )}

      {/* Saved positions list */}
      <div className="mem-list-head">
        <BookmarkCheck size={13} /> 各视图记忆点
      </div>
      <div className="mem-list">
        {positions.length === 0 && (
          <div className="mem-empty">作答或翻题后自动记录，重启不丢失。</div>
        )}
        {positions.map((p) => (
          <button
            key={p.key}
            type="button"
            className="mem-item"
            data-current={p.key === currentKey}
            onClick={() => onJump(p.key)}
          >
            <div className="mem-item-top">
              <span className="mem-item-label">{scopeLabel(p)}</span>
              <span className="mem-item-time">{relTime(p.updatedAt)}</span>
            </div>
            <div className="mem-item-mid">
              <span className="mono">#{String(p.slot).padStart(2, '0')}</span>
              <span className="mem-item-title" title={p.title}>{p.title}</span>
            </div>
            <div className="mem-item-sub">
              已答 {p.answered}/{p.total}
            </div>
          </button>
        ))}
      </div>

      {/* 26/27 composite application questions quick nav */}
      {composites.length > 0 && onJumpComposite && (
        <>
          <div className="mem-comp-head">
            <Code2 size={13} /> 26/27 综合应用题
          </div>
          {[2026, 2027].map((yr) => {
            const items = composites.filter((c) => c.year === yr);
            if (!items.length) return null;
            return (
              <div className="mem-comp-group" key={yr}>
                <div className="mem-comp-year">{yr} 年 · 41–47</div>
                {items.map((c) => (
                  <button
                    key={`${yr}-${c.slot}`}
                    type="button"
                    className="mem-comp-item"
                    onClick={() => onJumpComposite(yr, c.slot)}
                    title={`${yr} 年第 ${c.slot} 题 · ${c.title}`}
                  >
                    <span className="mono">#{c.slot}</span>
                    <span className="mem-comp-item-title">{c.title}</span>
                    {c.needsCode && <span className="mem-comp-code">代码</span>}
                  </button>
                ))}
              </div>
            );
          })}
        </>
      )}

      <p className="mem-foot">进度存于本机 localStorage，刷新 / 重启 APP 后自动回到上次题位。</p>
    </aside>
  );
}