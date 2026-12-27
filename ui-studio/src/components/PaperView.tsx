import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Ban,
  Bookmark,
  BookOpenCheck,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Code2,
  Eye,
  FileWarning,
  GitCompare,
  Maximize2,
  Minimize2,
  PlayCircle,
  RefreshCw,
  Search,
  Send,
  ShieldCheck,
  Shuffle,
  XCircle,
  Zap,
} from 'lucide-react';
import { CODE_TEMPLATES } from '../data/codeTemplates';
import { findLabForQuestion } from '../data/labs';
import {
  clearManual,
  getScope,
  listPositions,
  scopeKeyOf,
  setManual,
  writeScope,
  type ManualMark,
  type PositionedRecord,
} from '../data/progressMemory';
import { recordExternalPractice } from '../data/sprint';
import type { PaperSummary, QuestionItem, SubjectCode } from '../types/uiBridge';
import { MathText } from './MathText';
import { MemoryPanel, type CompositeEntry } from './MemoryPanel';
import { CompositeCodeLab } from './CompositeCodeLab';
import { QuestionFigure } from './QuestionFigure';
import { DynamicStepsPanel } from './DynamicStepsPanel';
import { isPlaceholderFigure } from './InteractiveQuestionDemo';
import { annotate408Terms } from '../utils/termGlossary';
import { ReviewStatusBadge, SubjectBadge } from './SubjectBadge';

interface PaperViewProps {
  mode: 'papers' | 'subjects';
  papers: PaperSummary[];
  questions: QuestionItem[];
  bankFiles: Array<{ file: string; count: number }>;
  reloadingBanks: boolean;
  onReloadBanks: () => void;
  onOpenLesson: (lessonId: string) => void;
  onOpenCodeFile: (fileId: string) => void;
  onOpenRegradeDrawer: () => void;
  /** Global manual "save position" bookmark captured at app boot (auto-resume). */
  resumeMark?: ManualMark | null;
  /** Switch app route when the manual bookmark lives in the other mode. */
  onCrossModeResume?: (mark: ManualMark) => void;
}

function renderInlineMd(text: string) {
  const tokens = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return tokens.map((tok, i) => {
    if (tok.startsWith('**') && tok.endsWith('**') && tok.length > 4) {
      return <strong key={i}>{tok.slice(2, -2)}</strong>;
    }
    if (tok.startsWith('`') && tok.endsWith('`') && tok.length > 2) {
      return (
        <code
          key={i}
          className="mono"
          style={{
            padding: '1px 5px',
            borderRadius: 4,
            background: 'var(--bg-chrome)',
            fontSize: '0.9em',
          }}
        >
          {tok.slice(1, -1)}
        </code>
      );
    }
    return <Fragment key={i}>{tok}</Fragment>;
  });
}

/* ---- composite code-lab helpers ---- */
function compositeCodeText(q: { acceptedSolutions?: { codeOrSteps?: string }[]; codeSnippet?: string }): string {
  return ((q.acceptedSolutions || []).map((s) => s.codeOrSteps || '').join('\n') + '\n' + (q.codeSnippet || ''));
}
function compositeNeedsCode(q: { acceptedSolutions?: { codeOrSteps?: string }[]; codeSnippet?: string }): boolean {
  return /#include|int\s+\w+\s*\([^;)]*\)\s*\{|for\s*\(|while\s*\(/.test(compositeCodeText(q));
}
function extractRefCode(q: { acceptedSolutions?: { codeOrSteps?: string }[]; codeSnippet?: string }): string {
  const all = compositeCodeText(q);
  const inc = all.indexOf('#include');
  if (inc >= 0) return all.slice(inc).trim();
  const fn = all.match(/(?:int|void|char|double)\s+\w+\s*\([^)]*\)\s*\{[\s\S]*?\n\}/);
  return fn ? fn[0] : all.trim();
}

export function PaperView({
  mode,
  papers,
  questions,
  bankFiles,
  reloadingBanks,
  onReloadBanks,
  onOpenLesson,
  onOpenCodeFile,
  onOpenRegradeDrawer,
  resumeMark = null,
  onCrossModeResume,
}: PaperViewProps) {
  const [selectedYear, setSelectedYear] = useState<number>(
    resumeMark && resumeMark.mode === 'papers' ? resumeMark.year : 2027
  );
  const [selectedSubject, setSelectedSubject] = useState<'ALL' | SubjectCode>(
    resumeMark && resumeMark.mode === 'subjects' ? resumeMark.subject : 'ALL'
  );
  const [subjectSourceScope, setSubjectSourceScope] = useState<'all' | 'specialty' | 'real'>(
    resumeMark && resumeMark.mode === 'subjects' ? resumeMark.sourceScope : 'all'
  );
  const [searchQuery, setSearchQuery] = useState('');
  /** 'practice' = instant explanation right after answering each question (DEFAULT); 'exam' = strict mock exam until submit */
  const [studyMode, setStudyMode] = useState<'practice' | 'exam'>('practice');
  const [submitted, setSubmitted] = useState(false);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});
  const [shuffleSeed, setShuffleSeed] = useState<number>(() => {
    try {
      const saved = Number(localStorage.getItem('408.subjects.shuffleSeed'));
      if (Number.isFinite(saved) && saved > 0) return saved;
      const freshSeed = Math.floor(Math.random() * 1e9) + 1;
      localStorage.setItem('408.subjects.shuffleSeed', String(freshSeed));
      return freshSeed;
    } catch {
      return 20270408;
    }
  });

  const availableYears = useMemo(() => {
    const set = new Set<number>(papers.map((p) => p.year));
    for (const q of questions) {
      if (q.examYear >= 2009) set.add(q.examYear);
    }
    return Array.from(set).sort((a, b) => b - a);
  }, [papers, questions]);

  const countByYear = useMemo(() => {
    const map: Record<number, number> = {};
    for (const q of questions) {
      map[q.examYear] = (map[q.examYear] ?? 0) + 1;
    }
    return map;
  }, [questions]);

  const scopedSubjectPool = useMemo(() => {
    if (subjectSourceScope === 'specialty') {
      return questions.filter((q) => q.examYear === 0);
    }
    if (subjectSourceScope === 'real') {
      return questions.filter((q) => q.examYear >= 2009);
    }
    return questions;
  }, [questions, subjectSourceScope]);

  const countBySubject = useMemo(() => {
    const map: Record<string, number> = {
      ALL: scopedSubjectPool.length,
      DS: 0,
      CO: 0,
      OS: 0,
      CN: 0,
    };
    for (const q of scopedSubjectPool) {
      map[q.subject] = (map[q.subject] ?? 0) + 1;
    }
    return map;
  }, [scopedSubjectPool]);

  const filteredQuestions = useMemo(() => {
    let base = questions;
    if (mode === 'papers') {
      base = questions.filter((q) => q.examYear === selectedYear);
    } else {
      base = scopedSubjectPool;
      if (selectedSubject !== 'ALL') {
        base = base.filter((q) => q.subject === selectedSubject);
      }
    }
    const qText = searchQuery.trim().toLowerCase();
    if (qText) {
      base = base.filter(
        (q) =>
          q.title.toLowerCase().includes(qText) ||
          q.stemText.toLowerCase().includes(qText) ||
          String(q.slot) === qText ||
          q.id.toLowerCase().includes(qText)
      );
    }
    if (mode === 'papers') {
      return [...base].sort((a, b) =>
        a.examYear !== b.examYear ? b.examYear - a.examYear : a.slot - b.slot
      );
    }
    // 四科专项题库：使用可复现 Fisher-Yates 纯随机乱序，让四科题目彻底随机穿插不枯燥
    const arr = [...base];
    let seed = shuffleSeed >>> 0;
    for (let i = arr.length - 1; i > 0; i--) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      const j = seed % (i + 1);
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }, [mode, questions, scopedSubjectPool, selectedYear, selectedSubject, searchQuery, shuffleSeed]);

  const [currentQuestionId, setCurrentQuestionId] = useState<string>(
    resumeMark?.questionId ?? questions[0]?.id ?? ''
  );

  const currentIdx = Math.max(
    0,
    filteredQuestions.findIndex((q) => q.id === currentQuestionId)
  );
  const currentQuestion = filteredQuestions[currentIdx] ?? filteredQuestions[0];

  // 右侧答题卡按「年份/专项 → 四科」两级分组，每组支持纯随机抽题
  const sheetGroups = useMemo(() => {
    const yearMap = new Map<number, QuestionItem[]>();
    for (const q of filteredQuestions) {
      const y = q.examYear >= 2009 ? q.examYear : 0;
      const list = yearMap.get(y);
      if (list) list.push(q);
      else yearMap.set(y, [q]);
    }
    const years = Array.from(yearMap.keys()).sort((a, b) => {
      if (a === 0) return 1;
      if (b === 0) return -1;
      return b - a;
    });
    const subjOrder: Array<{ code: SubjectCode; label: string }> = [
      { code: 'DS', label: '数据结构' },
      { code: 'CO', label: '计算机组成原理' },
      { code: 'OS', label: '操作系统' },
      { code: 'CN', label: '计算机网络' },
    ];
    return years.map((year) => {
      const yList = yearMap.get(year)!;
      const subjs = subjOrder
        .map(({ code, label }) => ({
          code,
          label,
          items: yList.filter((q) => q.subject === code),
        }))
        .filter((s) => s.items.length > 0);
      return {
        year,
        key: String(year),
        label: year >= 2009 ? `${year} 年真题` : '专项精题库',
        items: yList,
        subjs,
      };
    });
  }, [filteredQuestions]);

  const pickRandomFrom = (list: QuestionItem[]) => {
    if (list.length === 0) return;
    const pool = list.length > 1 ? list.filter((q) => q.id !== currentQuestion?.id) : list;
    const picked = pool[Math.floor(Math.random() * pool.length)];
    if (picked) setCurrentQuestionId(picked.id);
  };

  /* ---- Memory position: persist & resume last question per scope ---- */
  const scopeKey = useMemo(
    () => scopeKeyOf(mode, selectedYear, selectedSubject, subjectSourceScope),
    [mode, selectedYear, selectedSubject, subjectSourceScope]
  );
  const [positions, setPositions] = useState<PositionedRecord[]>(() => listPositions(mode));
  const [manualMark, setManualMark] = useState<ManualMark | null>(resumeMark);
  const [saveFlash, setSaveFlash] = useState(false);
  const [focusMode, setFocusMode] = useState(false);
  const [openSheetYears, setOpenSheetYears] = useState<Record<string, boolean>>({});
  const [openSheetSubjs, setOpenSheetSubjs] = useState<Record<string, boolean>>({});
  const bootRef = useRef(true);
  const jumpFirstAfterShuffleRef = useRef(false);

  const handleShuffleRestart = () => {
    const nextSeed = (Math.floor(Math.random() * 1e9) + 1) >>> 0;
    jumpFirstAfterShuffleRef.current = true;
    setShuffleSeed(nextSeed);
    try {
      localStorage.setItem('408.subjects.shuffleSeed', String(nextSeed));
    } catch {
      /* ignore storage quota */
    }
  };

  useEffect(() => {
    if (jumpFirstAfterShuffleRef.current && filteredQuestions.length > 0) {
      jumpFirstAfterShuffleRef.current = false;
      setCurrentQuestionId(filteredQuestions[0].id);
    }
  }, [filteredQuestions]);

  useEffect(() => {
    const rec = getScope(scopeKey);
    const preferManual =
      bootRef.current &&
      !!resumeMark &&
      resumeMark.mode === mode &&
      scopeKey ===
        scopeKeyOf(resumeMark.mode, resumeMark.year, resumeMark.subject, resumeMark.sourceScope);
    if (rec) {
      setAnswers(rec.answers ?? {});
      setDrafts(rec.drafts ?? {});
      setRevealedIds(rec.revealed ?? {});
      const id = preferManual ? resumeMark!.questionId : rec.currentId;
      if (id) setCurrentQuestionId(id);
    } else {
      setAnswers({});
      setDrafts({});
      setRevealedIds({});
      if (preferManual) {
        setCurrentQuestionId(resumeMark!.questionId);
      } else {
        const first = filteredQuestions[0];
        if (first) setCurrentQuestionId(first.id);
      }
    }
    bootRef.current = false;
    setPositions(listPositions(mode));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scopeKey]);

  // If the manual bookmark lives in the other route, hand off to App to switch.
  useEffect(() => {
    if (resumeMark && resumeMark.mode !== mode && onCrossModeResume) onCrossModeResume(resumeMark);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!currentQuestion) return;
    const t = window.setTimeout(() => {
      writeScope(scopeKey, {
        mode,
        year: selectedYear,
        subject: selectedSubject,
        sourceScope: subjectSourceScope,
        currentId: currentQuestion.id,
        answers,
        drafts,
        revealed: revealedIds,
        slot: currentQuestion.slot,
        examYear: currentQuestion.examYear,
        subjectCode: currentQuestion.subject,
        title: currentQuestion.title,
        answered: Object.keys(answers).length,
        total: filteredQuestions.length,
        updatedAt: Date.now(),
      });
      setPositions(listPositions(mode));
    }, 250);
    return () => window.clearTimeout(t);
  }, [
    scopeKey,
    currentQuestion,
    answers,
    drafts,
    revealedIds,
    filteredQuestions.length,
    mode,
    selectedYear,
    selectedSubject,
    subjectSourceScope,
  ]);

  const handleJumpScope = (key: string) => {
    const rec = getScope(key);
    if (!rec) return;
    if (rec.mode === 'papers') {
      setSelectedYear(rec.year);
    } else {
      setSelectedSubject(rec.subject);
      setSubjectSourceScope(rec.sourceScope);
    }
    setCurrentQuestionId(rec.currentId);
  };

  /* ---- 26/27 composite application quick nav (left column) ---- */
  const composites = useMemo<CompositeEntry[]>(
    () =>
      questions
        .filter((q) => (q.examYear === 2026 || q.examYear === 2027) && q.kind === 'composite')
        .sort((a, b) => a.examYear - b.examYear || a.slot - b.slot)
        .map((q) => ({ year: q.examYear, slot: q.slot, title: q.title, needsCode: compositeNeedsCode(q) })),
    [questions]
  );
  const handleJumpComposite = (year: number, slot: number) => {
    setSelectedYear(year);
    const q = questions.find((x) => x.examYear === year && x.slot === slot && x.kind === 'composite');
    if (q) setCurrentQuestionId(q.id);
  };

  /* ---- Manual "save position" button ---- */
  const handleManualSave = () => {
    if (!currentQuestion) return;
    const now = Date.now();
    const mark: ManualMark = {
      mode,
      year: selectedYear,
      subject: selectedSubject,
      sourceScope: subjectSourceScope,
      questionId: currentQuestion.id,
      slot: currentQuestion.slot,
      examYear: currentQuestion.examYear,
      subjectCode: currentQuestion.subject,
      title: currentQuestion.title,
      savedAt: now,
    };
    setManual(mark);
    setManualMark(mark);
    writeScope(scopeKey, {
      mode,
      year: selectedYear,
      subject: selectedSubject,
      sourceScope: subjectSourceScope,
      currentId: currentQuestion.id,
      answers,
      drafts,
      revealed: revealedIds,
      slot: currentQuestion.slot,
      examYear: currentQuestion.examYear,
      subjectCode: currentQuestion.subject,
      title: currentQuestion.title,
      answered: Object.keys(answers).length,
      total: filteredQuestions.length,
      updatedAt: now,
    });
    setPositions(listPositions(mode));
    setSaveFlash(true);
    window.setTimeout(() => setSaveFlash(false), 1600);
  };

  const handleJumpManual = () => {
    if (!manualMark) return;
    if (manualMark.mode !== mode) {
      onCrossModeResume?.(manualMark);
      return;
    }
    if (manualMark.mode === 'papers') setSelectedYear(manualMark.year);
    else {
      setSelectedSubject(manualMark.subject);
      setSubjectSourceScope(manualMark.sourceScope);
    }
    setCurrentQuestionId(manualMark.questionId);
  };

  const handleClearManual = () => {
    clearManual();
    setManualMark(null);
  };

  const activePaper =
    papers.find((p) => p.year === (currentQuestion?.examYear ?? selectedYear)) ?? papers[0];
  const userChoice = currentQuestion ? answers[currentQuestion.id] : undefined;

  // Data-integrity guard: duplicated option texts = corrupted/stale pack.
  // Never auto-grade such a question; surface a warning instead.
  const hasDuplicateOptions = useMemo(() => {
    const opts = currentQuestion?.options;
    if (!opts || opts.length < 2) return false;
    const seen = new Set<string>();
    for (const o of opts) {
      const t = (o.textMd ?? '').trim();
      if (seen.has(t)) return true;
      seen.add(t);
    }
    return false;
  }, [currentQuestion]);

  const isCurrentRevealed = Boolean(
    currentQuestion &&
      (submitted ||
        (studyMode === 'practice' &&
          (Boolean(answers[currentQuestion.id]) || Boolean(revealedIds[currentQuestion.id]))))
  );

  const isSingleChoiceCorrect = Boolean(
    currentQuestion &&
      currentQuestion.kind === 'single' &&
      currentQuestion.reviewStatus !== 'disputed' &&
      !hasDuplicateOptions &&
      userChoice &&
      userChoice === currentQuestion.correctOptionId
  );

  const correctOptionObj =
    currentQuestion?.options?.find((o) => o.id === currentQuestion.correctOptionId) ?? null;

  const linkedCodeTemplate = currentQuestion
    ? CODE_TEMPLATES.find((t) => t.linkedQuestionId === currentQuestion.id)
    : undefined;

  const handleSelectOption = (optionId: string) => {
    if (!currentQuestion || currentQuestion.reviewStatus === 'withdrawn') return;
    if (studyMode === 'exam' && submitted) return;
    setAnswers((prev) => ({ ...prev, [currentQuestion.id]: optionId }));
    if (studyMode === 'practice') {
      setRevealedIds((prev) => ({ ...prev, [currentQuestion.id]: true }));
      if (currentQuestion.kind === 'single' && currentQuestion.reviewStatus !== 'disputed' && !hasDuplicateOptions) {
        recordExternalPractice({
          questionId: currentQuestion.id,
          subject: currentQuestion.subject,
          title: currentQuestion.title,
          ok: optionId === currentQuestion.correctOptionId,
          errorTag: currentQuestion.errorTags?.[0],
        });
      }
    }
  };

  const resolvedLabId = currentQuestion
    ? findLabForQuestion(
        currentQuestion.linkedLessonId,
        currentQuestion.knowledgeIds,
        currentQuestion.subject
      )
    : undefined;

  return (
    <div className="paper-layout" data-focus={focusMode || undefined}>
      <MemoryPanel
        positions={positions}
        currentKey={scopeKey}
        currentSlot={mode === 'subjects' ? currentIdx + 1 : currentQuestion?.slot ?? 0}
        currentTotal={filteredQuestions.length}
        currentAnswered={Object.keys(answers).length}
        currentTitle={currentQuestion?.title ?? ''}
        onJump={handleJumpScope}
        manualMark={manualMark}
        onJumpManual={handleJumpManual}
        onClearManual={handleClearManual}
        composites={mode === 'papers' ? composites : []}
        onJumpComposite={handleJumpComposite}
        onShuffleRestart={mode === 'subjects' ? handleShuffleRestart : undefined}
      />
      <div className="paper-stage">
        {/* Top Mode & Year / Subject Switcher */}
        <div className="paper-topbar">
          {mode === 'papers' ? (
            <div className="paper-tabs" role="tablist" aria-label="历年真题卷">
              {availableYears.map((yr) => (
                <button
                  key={yr}
                  type="button"
                  role="tab"
                  className="year-tab"
                  data-active={selectedYear === yr}
                  onClick={() => {
                    setSelectedYear(yr);
                    const first = questions
                      .filter((q) => q.examYear === yr)
                      .sort((a, b) => a.slot - b.slot)[0];
                    if (first) setCurrentQuestionId(first.id);
                  }}
                >
                  <span className="mono">{yr}</span>
                  <span>真题</span>
                  <span className="mono" style={{ fontSize: 11, opacity: 0.85 }}>
                    ({countByYear[yr] ?? 0}题)
                  </span>
                  {yr === 2027 && <span className="recall-dot" title="2027 考生回忆校订中" />}
                </button>
              ))}
            </div>
          ) : (
            <div className="paper-tabs" role="tablist" aria-label="四科专项筛选">
              {(
                [
                  ['ALL', `全部 (${countBySubject.ALL})`],
                  ['DS', `数据结构 (${countBySubject.DS})`],
                  ['CO', `计算机组成原理 (${countBySubject.CO})`],
                  ['OS', `操作系统 (${countBySubject.OS})`],
                  ['CN', `计算机网络 (${countBySubject.CN})`],
                ] as const
              ).map(([code, label]) => (
                <button
                  key={code}
                  type="button"
                  role="tab"
                  className="year-tab"
                  data-active={selectedSubject === code}
                  onClick={() => setSelectedSubject(code)}
                >
                  {label}
                </button>
              ))}
              <div
                className="mode-switch"
                role="group"
                aria-label="题源筛选"
                style={{ marginLeft: 4 }}
              >
                {(
                  [
                    ['all', '全部来源'],
                    ['specialty', '仅专项精题'],
                    ['real', '仅历年真题'],
                  ] as const
                ).map(([scope, text]) => (
                  <button
                    key={scope}
                    type="button"
                    className="mode-pill"
                    style={{ padding: '2px 8px', fontSize: 11.5 }}
                    data-track="formal"
                    data-active={subjectSourceScope === scope}
                    onClick={() => setSubjectSourceScope(scope)}
                  >
                    {text}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
            {/* Instant Practice vs Strict Mock Exam Toggle */}
            <div className="mode-switch" role="group" aria-label="刷题或模考模式">
              <button
                type="button"
                className="mode-pill"
                style={{ padding: '3px 10px', fontSize: 12 }}
                data-track="formal"
                data-active={studyMode === 'practice'}
                onClick={() => setStudyMode('practice')}
                title="每选完一题立即在下方展示答案与详细解析"
              >
                <Zap size={12} /> 刷题即看解析
              </button>
              <button
                type="button"
                className="mode-pill"
                style={{ padding: '3px 10px', fontSize: 12 }}
                data-track="kid"
                data-active={studyMode === 'exam'}
                onClick={() => setStudyMode('exam')}
                title="全卷交卷前隐藏解析，模拟考场环境"
              >
                <ShieldCheck size={12} /> 模考防泄题
              </button>
            </div>

            <div style={{ position: 'relative', display: 'inline-flex', alignItems: 'center' }}>
              <Search
                size={13}
                style={{ position: 'absolute', left: 8, color: 'var(--ink-muted)', pointerEvents: 'none' }}
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="搜考点/题号..."
                aria-label="搜索题目"
                style={{
                  height: 28,
                  width: 132,
                  padding: '0 8px 0 26px',
                  fontSize: 12,
                  borderRadius: 'var(--radius-sm)',
                  border: '1px solid var(--border-subtle)',
                  background: 'var(--bg-surface-subtle)',
                }}
              />
            </div>

            <button
              type="button"
              className="chrome-btn"
              onClick={onReloadBanks}
              disabled={reloadingBanks}
              title={`从 D:\\kaoyan-408-app\\content\\banks 实时重新加载题库（当前外部文件 ${bankFiles.length} 个）`}
            >
              <RefreshCw size={12} />
              {reloadingBanks ? '刷新中' : `刷新 (${questions.length}题)`}
            </button>

            <button
              type="button"
              className="chrome-btn"
              data-active={focusMode}
              onClick={() => setFocusMode((v) => !v)}
              title={focusMode ? '退出专注模式，恢复两侧栏' : '进入专注模式，隐藏左右辅助栏沉浸刷题'}
            >
              {focusMode ? <Minimize2 size={13} /> : <Maximize2 size={13} />}
              {focusMode ? '退出专注' : '专注模式'}
            </button>
            {mode === 'subjects' && (
              <button
                type="button"
                className="chrome-btn"
                title="重新生成四科纯随机题序并从第 1 题开始"
                onClick={handleShuffleRestart}
              >
                <Shuffle size={13} /> 重新乱序
              </button>
            )}
            {currentQuestion?.examYear === 2027 && (
              <button type="button" className="chrome-btn" onClick={onOpenRegradeDrawer}>
                <GitCompare size={13} /> 三列对照
              </button>
            )}
          </div>
        </div>

        {/* Main Question Sheet */}
        <div className="question-scroll">
          {!currentQuestion ? (
            <div className="question-sheet" style={{ textAlign: 'center', padding: 48 }}>
              <div style={{ fontWeight: 700, fontSize: 15 }}>没有找到匹配的题目</div>
              <div style={{ fontSize: 13, color: 'var(--ink-muted)', marginTop: 6 }}>
                试试清空搜索关键词，或点击右上角「刷新」加载豆包最新写入的完整试卷。
              </div>
            </div>
          ) : (
            <article className="question-sheet">
              <header className="q-header">
                <div className="q-meta-left">
                  <span className="q-slot">
                    {currentQuestion.examYear >= 2009
                      ? `${currentQuestion.examYear} 年 · 第 ${String(currentQuestion.slot).padStart(2, '0')} 题`
                      : `专项精题 · 第 ${String(currentQuestion.slot).padStart(2, '0')} 题`}
                  </span>
                  <SubjectBadge subject={currentQuestion.subject} />
                  <span
                    className="status-badge"
                    style={{ background: 'var(--bg-chrome)', color: 'var(--ink-secondary)' }}
                  >
                    {currentQuestion.kind === 'single' ? '单项选择题' : '综合应用题'} ·{' '}
                    {currentQuestion.points} 分
                  </span>
                  <ReviewStatusBadge status={currentQuestion.reviewStatus} />
                  <button
                    type="button"
                    className="mem-save-btn"
                    data-flash={saveFlash}
                    onClick={handleManualSave}
                    title="主动保存当前题位；下次启动 APP 自动跳到此处"
                  >
                    <Bookmark size={13} />
                    {saveFlash ? '已保存位置' : '保存位置'}
                  </button>
                </div>

                <div className="mono q-pack-rev" style={{ fontSize: 11.5, color: 'var(--ink-muted)' }}>
                  {activePaper.packVersion} · rev.{currentQuestion.revision}
                </div>
              </header>

              <h3 style={{ margin: '0 0 10px', fontSize: 17, fontWeight: 700 }}>
                {currentQuestion.title}
              </h3>

              {/* Status Callouts */}
              {currentQuestion.reviewStatus === 'pending' && (
                <div className="q-callout" data-tone="pending">
                  <FileWarning
                    size={17}
                    style={{ flexShrink: 0, marginTop: 2, color: 'var(--status-pending)' }}
                  />
                  <div>
                    <strong>回忆待核题位：</strong>
                    当前已匹配 {currentQuestion.sources.length} 个来源集群；后续导入更高版本题库包若修订答案，将锁定本次作答并提供三列对照重评。
                  </div>
                </div>
              )}

              {currentQuestion.reviewStatus === 'disputed' && currentQuestion.disputeNote && (
                <div className="q-callout" data-tone="disputed">
                  <AlertTriangle
                    size={17}
                    style={{ flexShrink: 0, marginTop: 2, color: 'var(--status-disputed)' }}
                  />
                  <div>
                    <strong>多源分歧保护：</strong>
                    {currentQuestion.disputeNote}
                  </div>
                </div>
              )}

              {currentQuestion.reviewStatus === 'withdrawn' && currentQuestion.withdrawnNote && (
                <div className="q-callout" data-tone="withdrawn">
                  <Ban size={17} style={{ flexShrink: 0, marginTop: 2 }} />
                  <div>
                    <strong>本题已暂撤：</strong>
                    {currentQuestion.withdrawnNote}
                  </div>
                </div>
              )}

              {hasDuplicateOptions && (
                <div className="q-callout" data-tone="disputed">
                  <AlertTriangle
                    size={17}
                    style={{ flexShrink: 0, marginTop: 2, color: 'var(--status-disputed)' }}
                  />
                  <div>
                    <strong>选项重复保护：</strong>
                    检测到本题存在文字完全相同的选项（数据异常或旧版题库残留），已禁用自动判分。请点右上角「刷新」加载最新题库包，或重启 APP 更新内置基线。
                  </div>
                </div>
              )}

              {/* Stem Text + Offline KaTeX + Code */}
              <div className="q-stem" style={{ whiteSpace: 'pre-line' }}>
                {currentQuestion.stemText}
              </div>

              {currentQuestion.mathLatex && <MathText latex={currentQuestion.mathLatex} displayMode />}

              {currentQuestion.codeSnippet && (
                <pre className="q-code-block">
                  <code>{currentQuestion.codeSnippet}</code>
                </pre>
              )}

              {/* Real declarative figure (visual pack): hide auto-generated placeholders; base layer always, highlights after reveal */}
              {currentQuestion.figure && !isPlaceholderFigure(currentQuestion.figure) && (
                <QuestionFigure
                  spec={currentQuestion.figure}
                  step={isCurrentRevealed ? currentQuestion.dynamicSteps?.[0] : undefined}
                  mute={!isCurrentRevealed}
                />
              )}

              {/* Single Choice Options */}
              {currentQuestion.kind === 'single' && currentQuestion.options && (
                <div className="option-list" role="radiogroup" aria-label="题目选项">
                  {currentQuestion.options.map((opt) => {
                    const selected = userChoice === opt.id;
                    let resultState: 'correct' | 'wrong' | undefined;
                    if (isCurrentRevealed && currentQuestion.reviewStatus !== 'disputed' && !hasDuplicateOptions) {
                      if (opt.id === currentQuestion.correctOptionId) resultState = 'correct';
                      else if (selected) resultState = 'wrong';
                    }
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        className="option-btn"
                        disabled={studyMode === 'exam' && submitted}
                        data-selected={selected}
                        data-result={resultState}
                        onClick={() => handleSelectOption(opt.id)}
                      >
                        <span className="option-key">{opt.label}</span>
                        <span>{opt.textMd}</span>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Composite Question Scratchpad + Instant Reveal Button */}
              {currentQuestion.kind === 'composite' && currentQuestion.reviewStatus !== 'withdrawn' && (
                <div style={{ marginTop: 16 }}>
                  <label
                    htmlFor="composite-draft"
                    style={{
                      display: 'block',
                      fontSize: 13,
                      fontWeight: 600,
                      color: 'var(--ink-secondary)',
                    }}
                  >
                    我的解题草稿 / 伪代码（写完可立即在下方展开自研解析与等价解对照）
                  </label>
                  <textarea
                    id="composite-draft"
                    className="composite-draft mono"
                    placeholder="在这里写下思路、P/V 操作、地址拆分或 C 代码……"
                    value={drafts[currentQuestion.id] ?? ''}
                    onChange={(e) =>
                      setDrafts((prev) => ({ ...prev, [currentQuestion.id]: e.target.value }))
                    }
                  />
                  {compositeNeedsCode(currentQuestion) && (
                    <CompositeCodeLab
                      questionId={currentQuestion.id}
                      referenceCode={extractRefCode(currentQuestion)}
                      language="c"
                    />
                  )}
                  {studyMode === 'practice' && (
                    <div style={{ marginTop: 10, display: 'flex', alignItems: 'center', gap: 10 }}>
                      <button
                        type="button"
                        className="btn-primary"
                        onClick={() =>
                          setRevealedIds((prev) => ({
                            ...prev,
                            [currentQuestion.id]: !prev[currentQuestion.id],
                          }))
                        }
                      >
                        <BookOpenCheck size={15} />
                        {isCurrentRevealed ? '收起本题解析' : '提交草稿并查看本题解析'}
                      </button>
                      <span style={{ fontSize: 12, color: 'var(--ink-muted)' }}>
                        综合大题支持多等价解对照自评
                      </span>
                    </div>
                  )}
                </div>
              )}

              {/* Instant Per-Question Explanation Card (ALWAYS right below options/draft after answering!) */}
              {isCurrentRevealed ? (
                <section
                  aria-label="本题答案与自研解析"
                  style={{
                    marginTop: 18,
                    padding: '16px 18px',
                    borderRadius: 'var(--radius-md)',
                    background: 'var(--bg-surface-subtle)',
                    border:
                      currentQuestion.kind === 'single' && currentQuestion.reviewStatus !== 'disputed'
                        ? isSingleChoiceCorrect
                          ? '1.5px solid var(--success)'
                          : '1.5px solid var(--boundary-border)'
                        : '1.5px solid var(--subj-ds-border)',
                  }}
                >
                  {/* Instant Correct/Wrong Banner for Single Choice */}
                  {currentQuestion.kind === 'single' && currentQuestion.reviewStatus !== 'disputed' && !hasDuplicateOptions && (
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 10,
                        flexWrap: 'wrap',
                        marginBottom: 10,
                        paddingBottom: 10,
                        borderBottom: '1px solid var(--border-subtle)',
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 7,
                          fontWeight: 700,
                          fontSize: 14.5,
                          color: isSingleChoiceCorrect ? 'var(--success)' : 'var(--boundary-signal)',
                        }}
                      >
                        {isSingleChoiceCorrect ? (
                          <>
                            <CheckCircle2 size={18} /> 回答正确！
                          </>
                        ) : (
                          <>
                            <XCircle size={18} /> 回答有误 · 再看下面解析彻底弄懂
                          </>
                        )}
                      </div>
                      {correctOptionObj && (
                        <div className="mono" style={{ fontSize: 13, fontWeight: 700 }}>
                          正确答案：<span style={{ color: 'var(--success)' }}>{correctOptionObj.label}</span>
                        </div>
                      )}
                    </div>
                  )}

                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700, fontSize: 14, marginBottom: 6 }}>
                    <BookOpenCheck size={16} color="var(--subj-ds)" />
                    本题详解（100% 自研重写）
                  </div>
                  <p style={{ margin: '0 0 12px', fontSize: 14.5, lineHeight: 1.75, whiteSpace: 'pre-line' }}>
                    {renderInlineMd(
                      annotate408Terms(
                        currentQuestion.analysisMd || '本题解析整理中，可先参考下方等价解或来源核对。'
                      )
                    )}
                  </p>

                  {/* Per-question dynamic step demo right below the explanation */}
                  <DynamicStepsPanel question={currentQuestion} compact />

                  {currentQuestion.acceptedSolutions && currentQuestion.acceptedSolutions.length > 0 && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                      <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--ink-secondary)' }}>
                        等价解与采分判定规则（共 {currentQuestion.acceptedSolutions.length} 种等价结构）：
                      </div>
                      {currentQuestion.acceptedSolutions.map((sol, solIdx) => (
                        <div
                          key={sol.id ?? `sol-${solIdx}`}
                          style={{
                            padding: '12px 14px',
                            borderRadius: 'var(--radius-md)',
                            background: 'var(--bg-surface)',
                            border: '1px solid var(--border-subtle)',
                          }}
                        >
                          <div style={{ fontWeight: 700, fontSize: 13.5 }}>{sol.title}</div>
                          <div style={{ fontSize: 12.5, color: 'var(--ink-secondary)', margin: '4px 0 8px' }}>
                            等价判定规则：{sol.equivalenceRule}
                          </div>
                          <pre className="q-code-block" style={{ margin: 0 }}>
                            <code>{sol.codeOrSteps}</code>
                          </pre>
                        </div>
                      ))}
                    </div>
                  )}

                  {currentQuestion.sources.length > 0 && (
                    <div style={{ marginTop: 12, fontSize: 12, color: 'var(--ink-muted)' }}>
                      来源聚类台账：
                      {currentQuestion.sources
                        .map((s) => `${s.label} [${s.upstreamGroup}]`)
                        .join(' · ')}
                    </div>
                  )}
                </section>
              ) : (
                <div
                  style={{
                    marginTop: 16,
                    fontSize: 12.5,
                    color: 'var(--ink-muted)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 8,
                    flexWrap: 'wrap',
                  }}
                >
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    {studyMode === 'practice' ? (
                      <>
                        <Zap size={14} color="var(--subj-ds)" />
                        选择任意选项后，本题答案与详细解析会立刻在下方展开。
                      </>
                    ) : (
                      <>
                        <ShieldCheck size={14} /> 模考保护已开启：交卷前不加载答案字段与解析标注层。
                      </>
                    )}
                  </span>
                  {studyMode === 'practice' && currentQuestion.kind === 'single' && (
                    <button
                      type="button"
                      className="chrome-btn"
                      onClick={() =>
                        setRevealedIds((prev) => ({ ...prev, [currentQuestion.id]: true }))
                      }
                    >
                      <Eye size={13} /> 直接看解析
                    </button>
                  )}
                </div>
              )}

              {/* Deep Links: Interactive Visual Lab & VS Code Compiler */}
              {(currentQuestion.linkedLessonId || linkedCodeTemplate) && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 16 }}>
                  {linkedCodeTemplate && (
                    <div
                      style={{
                        padding: '11px 14px',
                        borderRadius: 'var(--radius-md)',
                        background: 'var(--subj-ds-soft)',
                        border: '1px solid var(--subj-ds-border)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 12,
                        flexWrap: 'wrap',
                      }}
                    >
                      <div style={{ fontSize: 13.5 }}>
                        <strong>真机实操：</strong>
                        直接在内置代码练习里打开 <code className="mono">{linkedCodeTemplate.filename}</code>，用本机 GCC 真编译跑评测！
                      </div>
                      <button
                        type="button"
                        className="btn-primary"
                        onClick={() => onOpenCodeFile(linkedCodeTemplate.id)}
                      >
                        <Code2 size={15} /> 在代码练习中手写运行
                      </button>
                    </div>
                  )}

                  {resolvedLabId && (
                    <div
                      style={{
                        padding: '11px 14px',
                        borderRadius: 'var(--radius-md)',
                        background: 'var(--kid-soft)',
                        border: '1px solid var(--kid-border)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 12,
                        flexWrap: 'wrap',
                      }}
                    >
                      <div style={{ fontSize: 13.5 }}>
                        <strong>卡住了？</strong> 进入「7 岁孩子也能看懂」参数可调动态图解，边调参数边学透这道题原理！
                      </div>
                      <button
                        type="button"
                        className="btn-primary"
                        onClick={() => onOpenLesson(resolvedLabId)}
                      >
                        <PlayCircle size={15} /> 打开配套动态图解
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* Bottom Prev / Next Question Bar */}
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  marginTop: 22,
                  paddingTop: 14,
                  borderTop: '1px solid var(--border-subtle)',
                }}
              >
                <button
                  type="button"
                  className="btn-secondary"
                  disabled={currentIdx <= 0}
                  onClick={() => setCurrentQuestionId(filteredQuestions[currentIdx - 1].id)}
                >
                  <ChevronLeft size={15} /> 上一题
                </button>
                <span className="mono" style={{ fontSize: 12.5, color: 'var(--ink-muted)', alignSelf: 'center' }}>
                  第 {currentIdx + 1} / {filteredQuestions.length} 题
                </span>
                <button
                  type="button"
                  className="btn-secondary"
                  disabled={currentIdx >= filteredQuestions.length - 1}
                  onClick={() => setCurrentQuestionId(filteredQuestions[currentIdx + 1].id)}
                >
                  下一题 <ChevronRight size={15} />
                </button>
              </div>
            </article>
          )}
        </div>
      </div>

      {/* Right Answer Sheet Sidebar */}
      <aside className="sheet-sidebar" aria-label="答题卡与交卷控制">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, minHeight: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
            <span style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--ink-secondary)' }}>
              分组答题卡（{filteredQuestions.length} 题）
            </span>
            <button
              type="button"
              className="chrome-btn"
              style={{ padding: '2px 8px', fontSize: 11.5 }}
              onClick={() => pickRandomFrom(filteredQuestions)}
              title="从当前视图全部题目中随机抽 1 题"
            >
              <Shuffle size={11} /> 随机抽题
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, overflowY: 'auto', paddingRight: 2 }}>
            {sheetGroups.map((yg) => {
              const curYearKey = String(currentQuestion && currentQuestion.examYear >= 2009 ? currentQuestion.examYear : 0);
              const isYearOpen = openSheetYears[yg.key] ?? (yg.key === curYearKey || sheetGroups.length === 1);
              const yAnswered = yg.items.filter((q) => Boolean(answers[q.id] || drafts[q.id])).length;

              return (
                <div
                  key={yg.key}
                  style={{
                    border: '1px solid var(--border-subtle)',
                    borderRadius: 'var(--radius-sm)',
                    background: 'var(--bg-surface)',
                    overflow: 'hidden',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 6,
                      padding: '6px 8px',
                      background: 'var(--bg-chrome)',
                      fontSize: 12,
                      fontWeight: 700,
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => setOpenSheetYears((prev) => ({ ...prev, [yg.key]: !isYearOpen }))}
                      style={{
                        flex: 1,
                        textAlign: 'left',
                        background: 'transparent',
                        border: 'none',
                        padding: 0,
                        color: 'var(--ink-primary)',
                        fontWeight: 700,
                        fontSize: 12,
                        cursor: 'pointer',
                      }}
                    >
                      {isYearOpen ? '▾ ' : '▸ '}
                      {yg.label}
                      <span className="mono" style={{ marginLeft: 6, fontWeight: 500, color: 'var(--ink-muted)', fontSize: 11 }}>
                        {yAnswered}/{yg.items.length}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => pickRandomFrom(yg.items)}
                      title={`从「${yg.label}」随机抽 1 题`}
                      style={{
                        border: '1px solid var(--border-strong)',
                        background: 'var(--bg-surface)',
                        color: 'var(--formal-accent)',
                        borderRadius: 4,
                        padding: '1px 6px',
                        fontSize: 11,
                        fontWeight: 600,
                        cursor: 'pointer',
                      }}
                    >
                      随机
                    </button>
                  </div>

                  {isYearOpen && (
                    <div style={{ padding: '6px 6px 8px', display: 'flex', flexDirection: 'column', gap: 6 }}>
                      {yg.subjs.map((sg) => {
                        const sKey = `${yg.key}:${sg.code}`;
                        const defaultOpen = yg.year >= 2009 || currentQuestion?.subject === sg.code;
                        const isSubjOpen = openSheetSubjs[sKey] ?? defaultOpen;
                        const sAnswered = sg.items.filter((q) => Boolean(answers[q.id] || drafts[q.id])).length;
                        return (
                          <div key={sKey}>
                            <div
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                gap: 4,
                                marginBottom: isSubjOpen ? 5 : 0,
                              }}
                            >
                              <button
                                type="button"
                                onClick={() => setOpenSheetSubjs((prev) => ({ ...prev, [sKey]: !isSubjOpen }))}
                                style={{
                                  flex: 1,
                                  textAlign: 'left',
                                  background: 'transparent',
                                  border: 'none',
                                  padding: '2px 2px',
                                  color: 'var(--ink-secondary)',
                                  fontWeight: 600,
                                  fontSize: 11.5,
                                  cursor: 'pointer',
                                }}
                              >
                                {isSubjOpen ? '▾ ' : '▸ '}
                                {sg.label}
                                <span className="mono" style={{ marginLeft: 4, color: 'var(--ink-muted)', fontSize: 11 }}>
                                  ({sAnswered}/{sg.items.length})
                                </span>
                              </button>
                              <button
                                type="button"
                                onClick={() => pickRandomFrom(sg.items)}
                                title={`从「${yg.label} · ${sg.label}」随机抽 1 题`}
                                style={{
                                  border: '1px solid var(--border-subtle)',
                                  background: 'var(--bg-stage)',
                                  color: 'var(--ink-secondary)',
                                  borderRadius: 4,
                                  padding: '1px 5px',
                                  fontSize: 10.5,
                                  cursor: 'pointer',
                                }}
                              >
                                随机
                              </button>
                            </div>

                            {isSubjOpen && (
                              <div className="sheet-grid">
                                {sg.items.map((q, si) => (
                                  <button
                                    key={q.id}
                                    type="button"
                                    className="sheet-cell"
                                    data-current={q.id === currentQuestion?.id}
                                    data-answered={Boolean(answers[q.id] || drafts[q.id])}
                                    onClick={() => setCurrentQuestionId(q.id)}
                                    title={`${yg.label} · ${sg.label} #${q.slot} ${q.title}`}
                                  >
                                    {yg.year >= 2009 ? q.slot : si + 1}
                                    <span className="cell-dot" data-status={q.reviewStatus} />
                                  </button>
                                ))}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <div style={{ fontSize: 12, color: 'var(--ink-muted)', lineHeight: 1.7 }}>
          <div>● 绿色：已多源复核</div>
          <div>● 琥珀：回忆待核</div>
          <div>● 橙色：跨站争议（禁自动判分）</div>
          <div>● 灰色：已暂撤题（保留统计）</div>
        </div>

        <div style={{ marginTop: 'auto', display: 'flex', flexDirection: 'column', gap: 8 }}>
          <button
            type="button"
            className="btn-primary"
            onClick={() => setSubmitted((v) => !v)}
          >
            <Send size={14} />
            {submitted ? '隐藏全卷解析' : '整卷交卷并展开全部解析'}
          </button>
          <button type="button" className="btn-secondary" onClick={onOpenRegradeDrawer}>
            <GitCompare size={14} /> 演练 2027 修订三列重评
          </button>
        </div>
      </aside>
    </div>
  );
}
