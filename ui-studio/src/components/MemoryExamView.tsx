import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  ClipboardCheck,
  Clock,
  RotateCcw,
  Send,
  Shuffle,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { readStore } from '../data/progressMemory';
import { papers as ultimatePapers, letters } from '../ultimate/papers';
import type { QuestionItem, SubjectCode } from '../types/uiBridge';
import { annotate408Terms } from '../utils/termGlossary';
import { SubjectBadge } from './SubjectBadge';

interface MemoryExamViewProps {
  questions: QuestionItem[];
}

interface ExamCard {
  uid: string;
  source: 'memory' | 'ultimate';
  wasWrong?: boolean;
  subject: SubjectCode;
  badgeText: string;
  title: string;
  stem: string;
  options: Array<{ label: string; text: string }>;
  correctIdx: number;
  analysis: string;
}

function shuffleArr<T>(arr: T[]): T[] {
  const copy = arr.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function fmtSec(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function MemoryExamView({ questions }: MemoryExamViewProps) {
  // 1. 扫描 localStorage 答题记忆，统计已答过 & 历史错题
  const memoryPool = useMemo(() => {
    const store = readStore();
    const answeredMap = new Map<string, string>(); // qid -> last chosen optionId
    const scopes = Object.values(store.scopes).sort((a, b) => a.updatedAt - b.updatedAt);
    for (const sc of scopes) {
      for (const [qid, optId] of Object.entries(sc.answers ?? {})) {
        if (optId) answeredMap.set(qid, optId);
      }
    }

    const answeredSingle: Array<{ q: QuestionItem; wasWrong: boolean }> = [];
    for (const q of questions) {
      if (q.kind !== 'single' || !q.options || q.options.length < 2 || !q.correctOptionId) continue;
      if (!answeredMap.has(q.id)) continue;
      const chosen = answeredMap.get(q.id)!;
      answeredSingle.push({ q, wasWrong: chosen !== q.correctOptionId });
    }
    return answeredSingle;
  }, [questions]);

  const wrongCount = useMemo(() => memoryPool.filter((x) => x.wasWrong).length, [memoryPool]);

  // 终极题库单选池（142 题）
  const ultimateSinglePool = useMemo(
    () => ultimatePapers.filter((p) => !p.big && p.forms[0].options.length === 4),
    []
  );

  // 组卷参数
  const [memCount, setMemCount] = useState<number>(15);
  const [ultCount, setUltCount] = useState<number>(5);
  const [preferWrong, setPreferWrong] = useState<boolean>(true);
  const [limitMin, setLimitMin] = useState<number>(30); // 0 = 不限时

  // 考试状态
  const [phase, setPhase] = useState<'setup' | 'testing' | 'result'>('setup');
  const [examCards, setExamCards] = useState<ExamCard[]>([]);
  const [idx, setIdx] = useState(0);
  const [choices, setChoices] = useState<Record<string, number>>({});
  const [remainSec, setRemainSec] = useState(0);
  const [onlyWrongReview, setOnlyWrongReview] = useState(false);

  // 真实倒计时
  useEffect(() => {
    if (phase !== 'testing' || limitMin <= 0) return;
    const id = window.setInterval(() => {
      setRemainSec((s) => {
        if (s <= 1) {
          window.clearInterval(id);
          setPhase('result');
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [phase, limitMin]);

  function startExam() {
    // A. 从答题记忆中抽题（支持错题优先）
    let selectedMem: Array<{ q: QuestionItem; wasWrong: boolean }> = [];
    if (memoryPool.length > 0) {
      if (preferWrong) {
        const wrongs = shuffleArr(memoryPool.filter((x) => x.wasWrong));
        const rights = shuffleArr(memoryPool.filter((x) => !x.wasWrong));
        selectedMem = [...wrongs, ...rights].slice(0, Math.min(memCount, memoryPool.length));
      } else {
        selectedMem = shuffleArr(memoryPool).slice(0, Math.min(memCount, memoryPool.length));
      }
    }

    const memCards: ExamCard[] = selectedMem.map(({ q, wasWrong }) => {
      const opts = q.options ?? [];
      const correctIdx = Math.max(
        0,
        opts.findIndex((o) => o.id === q.correctOptionId)
      );
      return {
        uid: `mem-${q.id}`,
        source: 'memory',
        wasWrong,
        subject: q.subject,
        badgeText: wasWrong ? '记忆错题抽测' : '记忆已答抽测',
        title: q.title,
        stem: q.stemText,
        options: opts.map((o) => ({ label: o.label, text: o.textMd })),
        correctIdx,
        analysis: q.analysisMd || '暂无文字解析。',
      };
    });

    // B. 附加终极题库随机抽题（随机挑首测或变式复测）
    const pickedUlt = shuffleArr(ultimateSinglePool).slice(0, Math.min(ultCount, ultimateSinglePool.length));
    const ultCards: ExamCard[] = pickedUlt.map((p) => {
      const form = p.forms[Math.random() < 0.5 ? 0 : 1];
      return {
        uid: `ult-${p.id}`,
        source: 'ultimate',
        subject: p.subject as SubjectCode,
        badgeText: `终极题库加试 · ${p.id}`,
        title: p.title,
        stem: form.stem,
        options: form.options.map((text, i) => ({ label: letters[i] || String(i + 1), text })),
        correctIdx: form.correct,
        analysis: form.why,
      };
    });

    // C. 四科纯随机混排
    const combined = shuffleArr([...memCards, ...ultCards]);
    if (combined.length === 0) return;

    setExamCards(combined);
    setChoices({});
    setIdx(0);
    setOnlyWrongReview(false);
    setRemainSec(limitMin * 60);
    setPhase('testing');
  }

  // 阅卷统计
  const summary = useMemo(() => {
    let right = 0;
    let memTotal = 0, memRight = 0;
    let ultTotal = 0, ultRight = 0;
    const bySubj: Record<SubjectCode, { total: number; right: number }> = {
      DS: { total: 0, right: 0 },
      CO: { total: 0, right: 0 },
      OS: { total: 0, right: 0 },
      CN: { total: 0, right: 0 },
    };
    for (const c of examCards) {
      const ok = choices[c.uid] === c.correctIdx;
      if (ok) right++;
      bySubj[c.subject].total++;
      if (ok) bySubj[c.subject].right++;
      if (c.source === 'memory') {
        memTotal++;
        if (ok) memRight++;
      } else {
        ultTotal++;
        if (ok) ultRight++;
      }
    }
    return {
      total: examCards.length,
      right,
      rate: examCards.length ? Math.round((right / examCards.length) * 100) : 0,
      memTotal,
      memRight,
      ultTotal,
      ultRight,
      bySubj,
    };
  }, [examCards, choices]);

  /* ---------------- 1. 组卷配置界面 ---------------- */
  if (phase === 'setup') {
    const actualMem = Math.min(memCount, memoryPool.length);
    const totalPlanned = actualMem + Math.min(ultCount, ultimateSinglePool.length);
    return (
      <div style={{ height: '100%', overflowY: 'auto', padding: '24px 28px', background: 'var(--bg-app)' }}>
        <div style={{ maxWidth: 820, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div style={{
            padding: '20px 24px',
            borderRadius: 'var(--radius-lg)',
            border: '1px solid var(--border-subtle)',
            background: 'var(--bg-surface)',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
              <ClipboardCheck size={22} color="var(--formal-accent)" />
              <h2 style={{ margin: 0, fontSize: 20 }}>记忆抽测 · 考试模式</h2>
            </div>
            <p style={{ margin: 0, color: 'var(--ink-secondary)', fontSize: 13.5, lineHeight: 1.7 }}>
              自动读取你在「历年 408 真题卷」和「四科专项题库」中的历史作答记忆，随机抽取已答过的题目（支持错题优先），并附加若干道「408 综合冲刺与预测」终极题库加试题，四科纯随机混排生成防剧透模拟试卷。
            </p>
          </div>

          {/* 记忆统计卡片 */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 12 }}>
            <div style={{ padding: 16, borderRadius: 'var(--radius-md)', border: '1px solid var(--border-subtle)', background: 'var(--bg-surface)' }}>
              <div style={{ fontSize: 12, color: 'var(--ink-muted)' }}>记忆库已答单选</div>
              <div className="mono" style={{ fontSize: 24, fontWeight: 700, color: 'var(--formal-accent)', marginTop: 4 }}>
                {memoryPool.length} <span style={{ fontSize: 12, fontWeight: 500 }}>题</span>
              </div>
            </div>
            <div style={{ padding: 16, borderRadius: 'var(--radius-md)', border: '1px solid var(--border-subtle)', background: 'var(--bg-surface)' }}>
              <div style={{ fontSize: 12, color: 'var(--ink-muted)' }}>其中历史错题</div>
              <div className="mono" style={{ fontSize: 24, fontWeight: 700, color: 'var(--danger)', marginTop: 4 }}>
                {wrongCount} <span style={{ fontSize: 12, fontWeight: 500 }}>题</span>
              </div>
            </div>
            <div style={{ padding: 16, borderRadius: 'var(--radius-md)', border: '1px solid var(--border-subtle)', background: 'var(--bg-surface)' }}>
              <div style={{ fontSize: 12, color: 'var(--ink-muted)' }}>可附加终极题库</div>
              <div className="mono" style={{ fontSize: 24, fontWeight: 700, color: 'var(--subj-cn)', marginTop: 4 }}>
                {ultimateSinglePool.length} <span style={{ fontSize: 12, fontWeight: 500 }}>题</span>
              </div>
            </div>
          </div>

          {/* 组卷参数设置 */}
          <div style={{
            padding: '20px 24px',
            borderRadius: 'var(--radius-lg)',
            border: '1px solid var(--border-subtle)',
            background: 'var(--bg-surface)',
            display: 'flex',
            flexDirection: 'column',
            gap: 16,
          }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
              <div>
                <div style={{ fontWeight: 700, fontSize: 14 }}>1. 从答题记忆随机抽取</div>
                <div style={{ fontSize: 12, color: 'var(--ink-muted)' }}>
                  {memoryPool.length === 0
                    ? '当前尚未在题库作答，本次将仅从终极题库抽题（建议先刷几道题积累记忆）'
                    : `当前记忆库共 ${memoryPool.length} 题，本次实抽 ${actualMem} 题`}
                </div>
              </div>
              <div style={{ display: 'flex', gap: 6 }}>
                {[10, 15, 20, 30].map((v) => (
                  <button
                    key={v}
                    type="button"
                    className="idemo-tab"
                    data-active={memCount === v}
                    onClick={() => setMemCount(v)}
                  >
                    {v} 题
                  </button>
                ))}
              </div>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12, paddingTop: 12, borderTop: '1px solid var(--border-subtle)' }}>
              <div>
                <div style={{ fontWeight: 700, fontSize: 14 }}>2. 附加「408 综合冲刺与预测」终极题库</div>
                <div style={{ fontSize: 12, color: 'var(--ink-muted)' }}>随机混入高含金量预测题与双变体综合题</div>
              </div>
              <div style={{ display: 'flex', gap: 6 }}>
                {[3, 5, 8, 10].map((v) => (
                  <button
                    key={v}
                    type="button"
                    className="idemo-tab"
                    data-active={ultCount === v}
                    onClick={() => setUltCount(v)}
                  >
                    +{v} 题
                  </button>
                ))}
              </div>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12, paddingTop: 12, borderTop: '1px solid var(--border-subtle)' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 13.5, fontWeight: 600 }}>
                <input
                  type="checkbox"
                  checked={preferWrong}
                  onChange={(e) => setPreferWrong(e.target.checked)}
                />
                历史错题优先抽测（优先把之前做错的题抽出来复考）
              </label>

              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12.5 }}>
                <Clock size={14} color="var(--ink-muted)" />
                <span>限时：</span>
                {[0, 20, 30, 45].map((m) => (
                  <button
                    key={m}
                    type="button"
                    className="idemo-tab"
                    data-active={limitMin === m}
                    onClick={() => setLimitMin(m)}
                  >
                    {m === 0 ? '不限时' : `${m}分钟`}
                  </button>
                ))}
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingTop: 14, borderTop: '1px solid var(--border-subtle)' }}>
              <span style={{ fontSize: 13, color: 'var(--ink-secondary)' }}>
                本卷共 <strong className="mono">{totalPlanned}</strong> 题（记忆 {actualMem} + 终极加试 {Math.min(ultCount, ultimateSinglePool.length)}），四科纯随机打散
              </span>
              <button
                type="button"
                className="idemo-btn idemo-btn-primary"
                style={{ padding: '9px 20px', fontSize: 14, display: 'inline-flex', alignItems: 'center', gap: 6 }}
                disabled={totalPlanned === 0}
                onClick={startExam}
              >
                <Shuffle size={15} /> 生成试卷并开考
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  /* ---------------- 2. 严格考试作答界面 ---------------- */
  if (phase === 'testing') {
    const cur = examCards[idx];
    const answeredCount = Object.keys(choices).length;

    return (
      <div style={{ height: '100%', display: 'flex', flexDirection: 'column', background: 'var(--bg-app)' }}>
        {/* 顶部考试状态栏 */}
        <div style={{
          padding: '10px 20px',
          borderBottom: '1px solid var(--border-subtle)',
          background: 'var(--bg-surface)',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10,
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <strong>记忆抽测 · 模拟考场</strong>
            <span className="idemo-badge" data-tone="primary">
              已答 {answeredCount} / {examCards.length}
            </span>
            {limitMin > 0 && (
              <span className="idemo-badge" data-tone={remainSec < 180 ? 'danger' : 'warn'}>
                <Clock size={12} /> {fmtSec(remainSec)}
              </span>
            )}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <button type="button" className="idemo-btn" onClick={() => setPhase('setup')}>
              返回组卷
            </button>
            <button
              type="button"
              className="idemo-btn idemo-btn-primary"
              style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}
              onClick={() => setPhase('result')}
            >
              <Send size={13} /> 立即交卷阅卷
            </button>
          </div>
        </div>

        {/* 题号快速跳转条 */}
        <div style={{
          padding: '8px 20px',
          borderBottom: '1px solid var(--border-subtle)',
          background: 'var(--bg-chrome)',
          display: 'flex',
          flexWrap: 'wrap',
          gap: 6,
        }}>
          {examCards.map((c, i) => {
            const done = choices[c.uid] !== undefined;
            return (
              <button
                key={c.uid}
                type="button"
                className="idemo-tab"
                data-active={i === idx}
                style={{
                  minWidth: 32,
                  borderStyle: c.source === 'ultimate' ? 'dashed' : 'solid',
                  borderColor: done && i !== idx ? 'var(--success)' : undefined,
                }}
                title={c.badgeText}
                onClick={() => setIdx(i)}
              >
                {i + 1}
              </button>
            );
          })}
        </div>

        {/* 题目主体 */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '22px 24px' }}>
          {cur && (
            <div style={{
              maxWidth: 820,
              margin: '0 auto',
              padding: '22px 26px',
              borderRadius: 'var(--radius-lg)',
              border: '1px solid var(--border-subtle)',
              background: 'var(--bg-surface)',
              display: 'flex',
              flexDirection: 'column',
              gap: 14,
            }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
                <span className="mono" style={{ fontWeight: 700, fontSize: 14 }}>
                  第 {idx + 1} / {examCards.length} 题
                </span>
                <SubjectBadge subject={cur.subject} />
                <span
                  className="idemo-badge"
                  data-tone={cur.source === 'ultimate' ? 'warn' : cur.wasWrong ? 'danger' : 'primary'}
                >
                  {cur.source === 'ultimate' && <Sparkles size={11} />}
                  {cur.badgeText}
                </span>
              </div>

              <h3 style={{ margin: 0, fontSize: 16.5 }}>{cur.title}</h3>
              <div style={{ fontSize: 15, lineHeight: 1.8, whiteSpace: 'pre-line', color: 'var(--ink-primary)' }}>
                {cur.stem}
              </div>

              <div className="option-list">
                {cur.options.map((opt, oi) => {
                  const selected = choices[cur.uid] === oi;
                  return (
                    <button
                      key={opt.label}
                      type="button"
                      className="option-btn"
                      data-selected={selected || undefined}
                      onClick={() => setChoices((prev) => ({ ...prev, [cur.uid]: oi }))}
                    >
                      <span className="option-letter">{opt.label}</span>
                      <span>{opt.text}</span>
                    </button>
                  );
                })}
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: 12, borderTop: '1px solid var(--border-subtle)' }}>
                <button type="button" className="idemo-btn" disabled={idx === 0} onClick={() => setIdx(idx - 1)}>
                  上一题
                </button>
                {idx < examCards.length - 1 ? (
                  <button type="button" className="idemo-btn idemo-btn-primary" onClick={() => setIdx(idx + 1)}>
                    下一题
                  </button>
                ) : (
                  <button type="button" className="idemo-btn idemo-btn-primary" onClick={() => setPhase('result')}>
                    完成并交卷
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  /* ---------------- 3. 交卷成绩单与逐题复盘 ---------------- */
  const reviewList = onlyWrongReview
    ? examCards.filter((c) => choices[c.uid] !== c.correctIdx)
    : examCards;

  return (
    <div style={{ height: '100%', overflowY: 'auto', padding: '22px 26px', background: 'var(--bg-app)' }}>
      <div style={{ maxWidth: 860, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 16 }}>
        {/* 成绩单总览 */}
        <div style={{
          padding: '20px 24px',
          borderRadius: 'var(--radius-lg)',
          border: '1px solid var(--border-subtle)',
          background: 'var(--bg-surface)',
          display: 'flex',
          flexDirection: 'column',
          gap: 14,
        }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
            <div>
              <h2 style={{ margin: 0, fontSize: 20 }}>模拟考试成绩单</h2>
              <div style={{ fontSize: 13, color: 'var(--ink-secondary)', marginTop: 4 }}>
                答对 <strong className="mono">{summary.right} / {summary.total}</strong> 题 · 正确率{' '}
                <strong className="mono" style={{ color: summary.rate >= 70 ? 'var(--success)' : 'var(--danger)' }}>
                  {summary.rate}%
                </strong>
                {'  |  '}记忆题 {summary.memRight}/{summary.memTotal} · 终极加试题 {summary.ultRight}/{summary.ultTotal}
              </div>
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button
                type="button"
                className="idemo-tab"
                data-active={onlyWrongReview}
                onClick={() => setOnlyWrongReview((v) => !v)}
              >
                {onlyWrongReview ? '显示全部题目' : '仅看错题复盘'}
              </button>
              <button
                type="button"
                className="idemo-btn idemo-btn-primary"
                style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}
                onClick={() => setPhase('setup')}
              >
                <RotateCcw size={13} /> 重新抽卷再考
              </button>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 8 }}>
            {(['DS', 'CO', 'OS', 'CN'] as SubjectCode[]).map((s) => {
              const st = summary.bySubj[s];
              return (
                <div key={s} style={{ padding: '8px 10px', borderRadius: 'var(--radius-sm)', background: 'var(--bg-chrome)', fontSize: 12 }}>
                  <SubjectBadge subject={s} />
                  <div className="mono" style={{ marginTop: 6, fontWeight: 700 }}>
                    {st.total ? `${st.right} / ${st.total} (${Math.round((st.right / st.total) * 100)}%)` : '本卷未抽到'}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* 逐题复盘列表 */}
        {reviewList.map((c) => {
          const picked = choices[c.uid];
          const ok = picked === c.correctIdx;
          const origNo = examCards.indexOf(c) + 1;
          return (
            <div
              key={c.uid}
              style={{
                padding: '16px 20px',
                borderRadius: 'var(--radius-md)',
                border: `1px solid ${ok ? 'var(--subj-os-border)' : 'var(--boundary-border)'}`,
                background: 'var(--bg-surface)',
                display: 'flex',
                flexDirection: 'column',
                gap: 8,
              }}
            >
              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  {ok ? <CheckCircle2 size={16} color="var(--success)" /> : <XCircle size={16} color="var(--danger)" />}
                  <strong className="mono">第 {origNo} 题</strong>
                  <SubjectBadge subject={c.subject} />
                  <span className="idemo-badge" data-tone={c.source === 'ultimate' ? 'warn' : 'primary'}>{c.badgeText}</span>
                </div>
                <span className="mono" style={{ fontSize: 12.5, fontWeight: 700, color: ok ? 'var(--success)' : 'var(--danger)' }}>
                  你的选择：{picked !== undefined ? c.options[picked]?.label : '未答'} · 正确答案：{c.options[c.correctIdx]?.label}
                </span>
              </div>
              <div style={{ fontWeight: 600, fontSize: 14 }}>{c.title}</div>
              <div style={{ fontSize: 13.5, color: 'var(--ink-secondary)', whiteSpace: 'pre-line', lineHeight: 1.65 }}>
                {c.stem}
              </div>
              <div style={{
                padding: '10px 12px',
                borderRadius: 'var(--radius-sm)',
                background: 'var(--bg-stage)',
                border: '1px solid var(--border-subtle)',
                fontSize: 13,
                lineHeight: 1.7,
              }}>
                <strong>解析：</strong>{annotate408Terms(c.analysis)}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
