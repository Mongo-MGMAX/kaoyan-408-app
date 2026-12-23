import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  GitCompare,
  PackageCheck,
  PlayCircle,
  RefreshCw,
  ShieldCheck,
  X,
} from 'lucide-react';
import type {
  DesktopPackInfo,
  KnowledgeNode,
  PaperSummary,
  RegradeDiffItem,
} from '../types/uiBridge';
import { SubjectBadge } from './SubjectBadge';

interface ReviewUpdateViewProps {
  papers: PaperSummary[];
  knowledgeNodes: KnowledgeNode[];
  regradeDiffs: RegradeDiffItem[];
  onConfirmRegrade: (questionId: string) => void;
  onOpenLesson: (lessonId: string) => void;
  onOpenRegradeDrawer: () => void;
}

export function ReviewUpdateView({
  papers,
  knowledgeNodes,
  regradeDiffs,
  onConfirmRegrade,
  onOpenLesson,
  onOpenRegradeDrawer,
}: ReviewUpdateViewProps) {
  const [importState, setImportState] = useState<'idle' | 'verifying' | 'done' | 'error'>('idle');
  const [importMessage, setImportMessage] = useState<string>('');
  const [installedPacks, setInstalledPacks] = useState<DesktopPackInfo[]>([]);
  const isElectronDesktop = Boolean(window.study408);

  useEffect(() => {
    if (!window.study408) return;
    window.study408
      .status()
      .then((rows) => setInstalledPacks(rows))
      .catch(() => {});
  }, []);

  const handleImportPack = async () => {
    setImportState('verifying');
    setImportMessage('');
    if (window.study408) {
      try {
        const res = await window.study408.choosePack();
        if (!res) {
          setImportState('idle');
          return;
        }
        const rows = await window.study408.status();
        setInstalledPacks(rows);
        setImportMessage(`Electron 原生桥验签通过并已入库：${res.packId} (release ${res.release})`);
        setImportState('done');
      } catch (err) {
        setImportMessage(err instanceof Error ? err.message : '导入验签失败，已自动回滚保留旧版');
        setImportState('error');
      }
      return;
    }
    window.setTimeout(() => {
      setImportMessage(
        '浏览器模拟桥验签通过（2027.0.2-recall）：检测到 2 道已作答旧题发生答案修订，原得分已锁定保护，请打开三列重评抽屉确认。'
      );
      setImportState('done');
    }, 550);
  };

  return (
    <div className="panel-scroll">
      <div className="panel-container">
        {/* Offline Signed Pack Manager */}
        <section className="surface-card">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
            <div>
              <h2 style={{ margin: 0, fontSize: 17, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8 }}>
                <PackageCheck size={19} color="var(--subj-ds)" />
                本地离线签名题库包管理（个人/朋友自用通道）
              </h2>
              <p style={{ margin: '4px 0 0', fontSize: 13.5, color: 'var(--ink-secondary)' }}>
                导入前逐文件校验 SHA-256 摘要、JSON Schema v0.2、图锚点对齐与禁重放规则，失败自动回滚保留旧版。
              </p>
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button type="button" className="btn-primary" onClick={handleImportPack}>
                <RefreshCw size={14} />
                {importState === 'verifying'
                  ? '验签与 SQLite 原子切换中...'
                  : isElectronDesktop
                    ? '选择本地 .408pack 签名包导入'
                    : '模拟导入 2027.0.2 修订包'}
              </button>
              <button type="button" className="btn-secondary" onClick={onOpenRegradeDrawer}>
                <GitCompare size={14} /> 打开三列重评抽屉
              </button>
            </div>
          </div>

          <div className="mono" style={{ marginTop: 10, fontSize: 12, color: 'var(--ink-muted)' }}>
            运行桥接：{isElectronDesktop ? 'Electron 真实沙箱 IPC (window.study408)' : '浏览器预览模拟桥 (mockBridge)'}
            {' · '}已激活 SQLite 包：{installedPacks.length > 0 ? installedPacks.map((p) => `${p.packId}@r${p.release}`).join(', ') : '尚未导入外部签名包（使用内置样例）'}
            {' · '}豆包实盘 2024–2027 题位：187/188 已捕获（仅 2027 #47 待补抓）
          </div>

          {importState === 'done' && (
            <div className="q-callout" data-tone="pending" style={{ marginTop: 14 }}>
              <ShieldCheck size={17} color="var(--success)" style={{ flexShrink: 0, marginTop: 2 }} />
              <div>
                <strong>导入完成：</strong>
                {importMessage}
              </div>
            </div>
          )}

          {importState === 'error' && (
            <div className="q-callout" data-tone="disputed" style={{ marginTop: 14 }}>
              <ShieldCheck size={17} color="var(--boundary-signal)" style={{ flexShrink: 0, marginTop: 2 }} />
              <div>
                <strong>验签/导入拦截（旧版本未受影响）：</strong>
                {importMessage}
              </div>
            </div>
          )}

          <table className="regrade-table">
            <thead>
              <tr>
                <th>套卷年份</th>
                <th>包版本号</th>
                <th>来源性质</th>
                <th>已复核 / 待核 / 争议（共 47 题位）</th>
              </tr>
            </thead>
            <tbody>
              {papers.map((p) => (
                <tr key={p.year}>
                  <td style={{ fontWeight: 700 }}>{p.year} 考研 408</td>
                  <td className="mono">{p.packVersion}</td>
                  <td>{p.year === 2027 ? '回忆版（持续修订）' : '多源精校回忆版'}</td>
                  <td className="mono">
                    已核 {p.verifiedCount} / 待核 {p.pendingCount} / 争议 {p.disputedCount}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        {/* Knowledge Dependency Graph & Bidirectional Jump */}
        <section className="surface-card">
          <h2 style={{ margin: '0 0 6px', fontSize: 17, fontWeight: 700 }}>
            四科知识依赖图谱（双层讲法 × 真题反链）
          </h2>
          <p style={{ margin: '0 0 14px', fontSize: 13.5, color: 'var(--ink-secondary)' }}>
            每个考点同时记录先修依赖、7 岁一句话直觉与 408 考纲核心，支持一键直达交互实验台。
          </p>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 12 }}>
            {knowledgeNodes.map((node) => (
              <div
                key={node.id}
                style={{
                  padding: 15,
                  borderRadius: 'var(--radius-md)',
                  border: '1px solid var(--border-subtle)',
                  background: 'var(--bg-surface-subtle)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 8,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                  <SubjectBadge subject={node.subject} />
                  <span style={{ fontSize: 11.5, color: 'var(--ink-muted)' }}>{node.examFrequency}</span>
                </div>
                <div style={{ fontWeight: 700, fontSize: 15 }}>{node.title}</div>
                <div style={{ fontSize: 12.5, color: 'var(--ink-muted)' }}>
                  先修知识：{node.prerequisites.join(' → ')}
                </div>
                <div style={{ fontSize: 13.5 }}>
                  <strong style={{ color: 'var(--kid-accent)' }}>7 岁直觉：</strong>
                  {node.kidHook}
                </div>
                <div style={{ fontSize: 13, color: 'var(--ink-secondary)' }}>
                  <strong>考纲核心：</strong>
                  {node.formalKey}
                </div>
                {node.linkedLessonId && (
                  <button
                    type="button"
                    className="btn-secondary"
                    style={{ alignSelf: 'flex-start', marginTop: 4 }}
                    onClick={() => onOpenLesson(node.linkedLessonId!)}
                  >
                    <PlayCircle size={14} /> 启动动态图解实验
                  </button>
                )}
              </div>
            ))}
          </div>
        </section>

        {/* Inline preview of pending regrade items */}
        <section className="surface-card">
          <h2 style={{ margin: '0 0 6px', fontSize: 16, fontWeight: 700 }}>
            待确认的旧卷修订差异（{regradeDiffs.filter((d) => !d.regradeConfirmed).length} 题）
          </h2>
          <table className="regrade-table">
            <thead>
              <tr>
                <th>题位</th>
                <th>你当时选</th>
                <th>旧答案</th>
                <th>新答案</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              {regradeDiffs.map((d) => (
                <tr key={d.questionId}>
                  <td>
                    <div style={{ fontWeight: 600 }}>
                      {d.examYear} #{d.slot} · {d.title}
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--ink-muted)' }}>{d.reason}</div>
                  </td>
                  <td className="mono" style={{ fontWeight: 700 }}>{d.userSelectedLabel}</td>
                  <td className="mono">{d.oldAnswerLabel}</td>
                  <td className="mono" style={{ fontWeight: 700, color: 'var(--subj-ds)' }}>{d.newAnswerLabel}</td>
                  <td>
                    {d.regradeConfirmed ? (
                      <span className="status-badge" data-status="reviewed">
                        <CheckCircle2 size={12} /> 已追加重评
                      </span>
                    ) : (
                      <button
                        type="button"
                        className="btn-secondary"
                        onClick={() => onConfirmRegrade(d.questionId)}
                      >
                        确认追加重评
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </div>
    </div>
  );
}

/* ---------- Slide-Over 3-Column Regrade Drawer ---------- */

interface RegradeDrawerProps {
  open: boolean;
  diffs: RegradeDiffItem[];
  onClose: () => void;
  onConfirmRegrade: (questionId: string) => void;
}

export function RegradeDrawer({ open, diffs, onClose, onConfirmRegrade }: RegradeDrawerProps) {
  if (!open) return null;

  return (
    <div className="drawer-backdrop" role="dialog" aria-modal="true" aria-label="2027 题库修订三列对照重评抽屉">
      <div className="drawer-panel">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <h2 style={{ margin: 0, fontSize: 17, fontWeight: 700 }}>2027 卷修订三列对照抽屉</h2>
            <div style={{ fontSize: 12.5, color: 'var(--ink-muted)', marginTop: 2 }}>
              保留历史原得分，用户确认后仅追加重评记录，绝不静默篡改旧卷成绩
            </div>
          </div>
          <button type="button" className="chrome-btn" onClick={onClose} aria-label="关闭抽屉">
            <X size={15} />
          </button>
        </div>

        {diffs.map((item) => (
          <div
            key={item.questionId}
            style={{
              padding: 15,
              borderRadius: 'var(--radius-md)',
              border: '1px solid var(--border-subtle)',
              background: 'var(--bg-surface-subtle)',
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
              <strong style={{ fontSize: 14 }}>
                {item.examYear} #{item.slot} · {item.title}
              </strong>
              <span className="mono" style={{ fontSize: 11, color: 'var(--ink-muted)' }}>
                {item.oldPackVersion} → {item.newPackVersion}
              </span>
            </div>

            {/* 3-Column Diff strictly per Doubao + Codex Round 2 consensus */}
            <div className="three-col-diff">
              <div className="diff-col">
                <div style={{ fontSize: 11.5, color: 'var(--ink-muted)' }}>你当时选</div>
                <div className="mono" style={{ fontSize: 20, fontWeight: 800, marginTop: 4 }}>
                  {item.userSelectedLabel}
                </div>
                <div style={{ fontSize: 11.5, color: 'var(--ink-secondary)' }}>
                  历史原得分：{item.originalScore} 分
                </div>
              </div>
              <div className="diff-col">
                <div style={{ fontSize: 11.5, color: 'var(--ink-muted)' }}>旧版答案</div>
                <div className="mono" style={{ fontSize: 20, fontWeight: 800, marginTop: 4, color: 'var(--ink-secondary)' }}>
                  {item.oldAnswerLabel}
                </div>
                <div style={{ fontSize: 11.5, color: 'var(--ink-muted)' }}>作答时锁定版本</div>
              </div>
              <div className="diff-col" style={{ borderColor: 'var(--subj-ds)', background: 'var(--subj-ds-soft)' }}>
                <div style={{ fontSize: 11.5, color: 'var(--subj-ds)', fontWeight: 600 }}>新版修订答案</div>
                <div className="mono" style={{ fontSize: 20, fontWeight: 800, marginTop: 4, color: 'var(--subj-ds)' }}>
                  {item.newAnswerLabel}
                </div>
                <div style={{ fontSize: 11.5, color: 'var(--subj-ds)' }}>
                  重评后得分：{item.proposedNewScore} 分
                </div>
              </div>
            </div>

            <div style={{ fontSize: 13, color: 'var(--ink-secondary)', lineHeight: 1.55 }}>
              <strong>修订依据：</strong>
              {item.reason}
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              {item.regradeConfirmed ? (
                <span className="status-badge" data-status="reviewed">
                  <CheckCircle2 size={13} /> 已追加重评记录（原分 {item.originalScore} 分已保留）
                </span>
              ) : (
                <button
                  type="button"
                  className="btn-primary"
                  onClick={() => onConfirmRegrade(item.questionId)}
                >
                  确认追加重评（保留原分）
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
