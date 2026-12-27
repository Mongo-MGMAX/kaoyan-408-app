import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import {
  BookMarked,
  Code2,
  FileSpreadsheet,
  FlaskConical,
  GitCompare,
  Moon,
  Package,
  PanelLeftClose,
  PanelLeftOpen,
  Sun,
  ClipboardCheck,
  Swords,
} from 'lucide-react';
import { ALL_INTERACTIVE_LESSONS } from './data/labs';
import {
  KNOWLEDGE_NODES,
  PAPER_SUMMARIES,
  SAMPLE_QUESTIONS,
  SAMPLE_REGRADE_DIFFS,
} from './data/mockContent';
import { EXPANDED_BASELINE_QUESTIONS } from './data/expandedBank';
import { CodeStudioView } from './components/CodeStudioView';
import { LessonPlayer } from './components/LessonPlayer';
import { PaperView } from './components/PaperView';
import { MemoryExamView } from './components/MemoryExamView';
import { getManual } from './data/progressMemory';
import { RegradeDrawer, ReviewUpdateView } from './components/ReviewUpdateView';
import type {
  LearningTrack,
  MotionMode,
  QuestionItem,
  RegradeDiffItem,
} from './types/uiBridge';

const Ultimate = lazy(() => import('./ultimate/Ultimate'));

type ActiveRoute = 'ultimate' | 'memory-exam' | 'lab' | 'code' | 'papers' | 'subjects' | 'review';

function mergeQuestionBanks(
  builtIn: QuestionItem[],
  external: QuestionItem[]
): QuestionItem[] {
  const byId = new Map<string, QuestionItem>();
  for (const q of builtIn) {
    byId.set(q.id, q);
  }
  for (const q of external) {
    if (!q || typeof q.id !== 'string' || !q.stemText) continue;
    const prev = byId.get(q.id);
    byId.set(q.id, {
      ...prev,
      ...q,
      // Preserve interactive lesson link if built-in curated one exists
      linkedLessonId: q.linkedLessonId ?? prev?.linkedLessonId,
      sources: Array.isArray(q.sources) ? q.sources : prev?.sources ?? [],
      knowledgeIds: Array.isArray(q.knowledgeIds) ? q.knowledgeIds : prev?.knowledgeIds ?? [],
    });
  }
  return Array.from(byId.values()).filter(q => !q.examYear || q.examYear >= 2021).sort((a, b) =>
    a.examYear !== b.examYear ? b.examYear - a.examYear : a.slot - b.slot
  );
}

export function App() {
  const [route, setRoute] = useState<ActiveRoute>(() => {
    const m = getManual();
    return m ? m.mode : 'lab';
  });
  const [bootMark] = useState(() => getManual());
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try {
      const saved = localStorage.getItem('408.theme');
      if (saved === 'light' || saved === 'dark') return saved;
    } catch {
      /* ignore */
    }
    return 'dark';
  });
  const [motion] = useState<MotionMode>('normal');
  const [mainCompact, setMainCompact] = useState(false);
  const [studioCompact, setStudioCompact] = useState(true);
  const [railCollapsed, setRailCollapsed] = route === 'code'
    ? [studioCompact, setStudioCompact] as const
    : [mainCompact, setMainCompact] as const;
  const [zoomScale] = useState<100 | 125 | 150>(100);
  const [track, setTrack] = useState<LearningTrack>('kid');
  const [activeLessonId, setActiveLessonId] = useState<string>(ALL_INTERACTIVE_LESSONS[0].id);
  const [activeCodeFileId, setActiveCodeFileId] = useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [regradeDiffs, setRegradeDiffs] = useState<RegradeDiffItem[]>(SAMPLE_REGRADE_DIFFS);
  const [externalQuestions, setExternalQuestions] = useState<QuestionItem[]>([]);
  const [bankFiles, setBankFiles] = useState<Array<{ file: string; count: number }>>([]);
  const [reloadingBanks, setReloadingBanks] = useState(false);

  const builtInQuestions = useMemo(
    () => mergeQuestionBanks(SAMPLE_QUESTIONS, EXPANDED_BASELINE_QUESTIONS),
    []
  );

  const allQuestions = useMemo(
    () => mergeQuestionBanks(builtInQuestions, externalQuestions),
    [builtInQuestions, externalQuestions]
  );

  const reloadLocalBanks = useCallback(async () => {
    if (!window.study408?.loadContentBanks) return;
    setReloadingBanks(true);
    try {
      const payload = await window.study408.loadContentBanks();
      if (Array.isArray(payload?.questions)) {
        setExternalQuestions(payload.questions);
      }
      if (Array.isArray(payload?.bankFiles)) {
        setBankFiles(payload.bankFiles);
      }
    } catch {
      // Keep built-in bank cleanly if local content folder not yet populated
    } finally {
      setReloadingBanks(false);
    }
  }, []);

  useEffect(() => {
    reloadLocalBanks();
    const unsub = window.study408?.onBanksRefresh?.((payload) => {
      if (Array.isArray(payload?.questions)) {
        setExternalQuestions(payload.questions);
      }
      if (Array.isArray(payload?.bankFiles)) {
        setBankFiles(payload.bankFiles);
      }
    });
    return () => {
      unsub?.();
    };
  }, [reloadLocalBanks]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem('408.theme', theme);
    } catch {
      /* ignore */
    }
  }, [theme]);

  useEffect(() => {
    document.documentElement.setAttribute('data-motion', motion);
  }, [motion]);

  const pendingRegrades = regradeDiffs.filter((d) => !d.regradeConfirmed).length;

  const handleOpenLesson = (lessonId: string) => {
    setActiveLessonId(lessonId);
    setRoute('lab');
  };

  const handleOpenCodeFile = (fileId: string) => {
    setActiveCodeFileId(fileId);
    setRoute('code');
  };

  const handleConfirmRegrade = (questionId: string) => {
    setRegradeDiffs((prev) =>
      prev.map((d) => (d.questionId === questionId ? { ...d, regradeConfirmed: true } : d))
    );
  };

  const realExamCount = useMemo(
    () => allQuestions.filter((q) => q.examYear >= 2009).length,
    [allQuestions]
  );

  const specialtyCount = useMemo(
    () => allQuestions.filter((q) => q.examYear === 0).length,
    [allQuestions]
  );

  const yearSpanLabel = useMemo(() => {
    const years = Array.from(
      new Set(allQuestions.filter((q) => q.examYear >= 2009).map((q) => q.examYear))
    ).sort((a, b) => a - b);
    if (years.length === 0) return '2024–2027';
    if (years.length === 1) return String(years[0]);
    return `${years[0]}–${years[years.length - 1]}`;
  }, [allQuestions]);

  const routeLabel: Record<ActiveRoute, string> = {
    lab: '动态交互实验台 · 7 岁故事 ↔ 408 严谨双轨',
    code: '代码练习',
    papers: `历年真题模考 · ${yearSpanLabel} 全卷（真题 ${realExamCount} 题 / 总库 ${allQuestions.length} 题）`,
    subjects: `四科专项题库 · DS / CO / OS / CN（专项精题 ${specialtyCount} 题 / 含真题共 ${allQuestions.length} 题）`,
    ultimate: '计算机学科专业基础 408 综合冲刺与预测（168 题双变体复测 · 含代码大题）',
    'memory-exam': '记忆抽测 · 考试模式（根据已答记忆随机组卷 + 附加终极题库）',
    review: '知识图谱与离线签名题库包管理',
  };

  return (
    <div
      className="app-shell"
      data-route={route}
      style={
        zoomScale === 100
          ? undefined
          : {
              fontSize: `${Math.round((15 * zoomScale) / 100)}px`,
            }
      }
    >
      {/* Desktop App Chrome Titlebar */}
      <header className="app-titlebar">
        <div className="titlebar-left">
          <button
            type="button"
            className="chrome-btn"
            onClick={() => setRailCollapsed((v) => !v)}
            aria-label={railCollapsed ? '展开左侧导航栏' : '收起左侧导航栏'}
            title="折叠/展开导航"
          >
            {railCollapsed ? <PanelLeftOpen size={14} /> : <PanelLeftClose size={14} />}
          </button>
          <div className="app-brand">
            <span className="brand-mark">408</span>
            <span>{route === 'code' ? '理科图鉴' : '理科图鉴 · 交互实验台'}</span>
          </div>
          <span className="titlebar-sep" />
          <span className="titlebar-crumb">{routeLabel[route]}</span>
        </div>

        <div className="titlebar-controls">
          {pendingRegrades > 0 && (
            <button
              type="button"
              className="chrome-btn"
              onClick={() => setDrawerOpen(true)}
              title="查看 2027 卷修订三列对照重评"
            >
              <GitCompare size={13} />
              待复核 ({pendingRegrades})
            </button>
          )}

          <button
            type="button"
            className="chrome-btn"
            onClick={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}
            aria-label="切换浅色或深色护眼主题"
          >
            {theme === 'light' ? <Moon size={13} /> : <Sun size={13} />}
            {theme === 'light' ? '深色' : '浅色'}
          </button>
        </div>
      </header>

      {/* Main Desktop Body */}
      <div className="app-body" data-rail-collapsed={railCollapsed}>
        <nav className="nav-rail" aria-label="主功能导航">
          <div className="nav-group">
            {!railCollapsed && <div className="nav-section-label">学习与刷题工作台</div>}
            <button
              type="button"
              className="nav-item"
              data-active={route === 'lab'}
              onClick={() => setRoute('lab')}
              title="动态交互实验台"
            >
              <FlaskConical size={17} />
              {route === 'code' && railCollapsed && <span className="rail-short">实验</span>}
              {!railCollapsed && (
                <>
                  <span>动态交互实验台</span>
                  <span className="nav-item-meta">{ALL_INTERACTIVE_LESSONS.length}例</span>
                </>
              )}
            </button>

            <button
              type="button"
              className="nav-item"
              data-active={route === 'code'}
              onClick={() => setRoute('code')}
              title="C 和 C++ 代码练习"
            >
              <Code2 size={17} />
              {route === 'code' && railCollapsed && <span className="rail-short">代码</span>}
              {!railCollapsed && (
                <>
                  <span>代码练习</span>
                  <span className="nav-item-meta">C / C++</span>
                </>
              )}
            </button>

            <button
              type="button"
              className="nav-item"
              data-active={route === 'papers'}
              onClick={() => setRoute('papers')}
              title={`${yearSpanLabel} 历年真题`}
            >
              <FileSpreadsheet size={17} />
              {route === 'code' && railCollapsed && <span className="rail-short">真题</span>}
              {!railCollapsed && (
                <>
                  <span>历年 408 真题卷</span>
                  <span className="nav-item-meta">{realExamCount}题</span>
                </>
              )}
            </button>

            <button
              type="button"
              className="nav-item"
              data-active={route === 'subjects'}
              onClick={() => setRoute('subjects')}
              title="四科专项题库"
            >
              <BookMarked size={17} />
              {route === 'code' && railCollapsed && <span className="rail-short">专项</span>}
              {!railCollapsed && (
                <>
                  <span>四科专项题库</span>
                  <span className="nav-item-meta">{allQuestions.length}题</span>
                </>
              )}
            </button>

            <button
              type="button"
              className="nav-item"
              data-active={route === 'ultimate'}
              onClick={() => setRoute('ultimate')}
              title="408 综合冲刺与预测"
            >
              <Swords size={17} />
              {route === 'code' && railCollapsed && <span className="rail-short">冲刺</span>}
              {!railCollapsed && (
                <>
                  <span>408 综合冲刺与预测</span>
                  <span className="nav-item-meta">168题</span>
                </>
              )}
            </button>

            <button
              type="button"
              className="nav-item"
              data-active={route === 'memory-exam'}
              onClick={() => setRoute('memory-exam')}
              title="记忆抽测 · 考试模式"
            >
              <ClipboardCheck size={17} />
              {route === 'code' && railCollapsed && <span className="rail-short">抽测</span>}
              {!railCollapsed && (
                <>
                  <span>记忆抽测 · 考试模式</span>
                  <span className="nav-item-meta">随机组卷</span>
                </>
              )}
            </button>

            <button
              type="button"
              className="nav-item"
              data-active={route === 'review'}
              onClick={() => setRoute('review')}
              title="知识图谱与题库包"
            >
              <Package size={17} />
              {route === 'code' && railCollapsed && <span className="rail-short">图谱</span>}
              {!railCollapsed && (
                <>
                  <span>知识图谱与题库包</span>
                  <span className="nav-item-meta">v0.5</span>
                </>
              )}
            </button>
          </div>

          {!railCollapsed && route !== 'code' && (
            <div className="rail-footer">
              <div style={{ fontWeight: 600, color: 'var(--ink-secondary)' }}>408 桌面学习版 v0.5</div>
              <div className="mono" style={{ fontSize: 11, marginTop: 2 }}>
                D:\kaoyan-408-app
              </div>
              <div style={{ fontSize: 11.5, marginTop: 4 }}>
                当前已载入 {allQuestions.length} 题 · 真题 {realExamCount} + 专项 {specialtyCount}
              </div>
            </div>
          )}
        </nav>

        <main className="workspace-main">
          {route === 'ultimate' && (
            <Suspense fallback={<div role="status">正在载入推演题…</div>}>
              <Ultimate />
            </Suspense>
          )}
          {route === 'memory-exam' && <MemoryExamView questions={allQuestions} />}
          {route === 'lab' && (
            <LessonPlayer
              lessons={ALL_INTERACTIVE_LESSONS}
              activeLessonId={activeLessonId}
              onSelectLesson={setActiveLessonId}
              track={track}
              onChangeTrack={setTrack}
            />
          )}

          {route === 'code' && (
            <CodeStudioView
              appTheme={theme}
              initialFileId={activeCodeFileId}
              onOpenLesson={handleOpenLesson}
            />
          )}

          {(route === 'papers' || route === 'subjects') && (
            <PaperView
              mode={route}
              papers={PAPER_SUMMARIES}
              questions={allQuestions}
              bankFiles={bankFiles}
              reloadingBanks={reloadingBanks}
              onReloadBanks={reloadLocalBanks}
              onOpenLesson={handleOpenLesson}
              onOpenCodeFile={handleOpenCodeFile}
              onOpenRegradeDrawer={() => setDrawerOpen(true)}
              resumeMark={bootMark}
              onCrossModeResume={(m) => setRoute(m.mode)}
            />
          )}

          {route === 'review' && (
            <ReviewUpdateView
              papers={PAPER_SUMMARIES}
              knowledgeNodes={KNOWLEDGE_NODES}
              regradeDiffs={regradeDiffs}
              onConfirmRegrade={handleConfirmRegrade}
              onOpenLesson={handleOpenLesson}
              onOpenRegradeDrawer={() => setDrawerOpen(true)}
            />
          )}
        </main>
      </div>

      {/* Global Slide-over 3-Column Regrade Drawer */}
      <RegradeDrawer
        open={drawerOpen}
        diffs={regradeDiffs}
        onClose={() => setDrawerOpen(false)}
        onConfirmRegrade={handleConfirmRegrade}
      />
    </div>
  );
}
export default App;
