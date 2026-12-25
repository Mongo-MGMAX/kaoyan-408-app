import { useEffect, useMemo, useRef, useState } from 'react';
import { Activity, Pause, Play, SkipBack, SkipForward } from 'lucide-react';
import { ALL_INTERACTIVE_LESSONS, findLabForQuestion } from '../data/labs';
import type { QuestionDynamicStep, QuestionItem } from '../types/uiBridge';
import { FigureStage } from './FigureStage';
import { QuestionFigure } from './QuestionFigure';
import {
  InteractiveQuestionDemo,
  hasRichInteractiveDemo,
  isPlaceholderFigure,
} from './InteractiveQuestionDemo';

interface DynamicStepsPanelProps {
  question: QuestionItem;
  /** exam-mode protection: hide answer-revealing animation until revealed */
  mute?: boolean;
  compact?: boolean;
}

const STEP_MS = 2600;

function deriveSteps(q: QuestionItem): QuestionDynamicStep[] {
  const raw = (q.analysisMd || '').split(/\n+/).map((s) => s.trim()).filter(Boolean);
  const lines = raw.length ? raw : [q.title];
  return lines.slice(0, 8).map((line, i) => ({
    id: `auto-${i}`,
    caption: line.replace(/\*\*/g, '').slice(0, 46),
    detail: line.replace(/\*\*/g, ''),
  }));
}

export function DynamicStepsPanel({ question, mute = false, compact = false }: DynamicStepsPanelProps) {
  // Prefer a tailored declarative figure; otherwise embed the real animated
  // interactive-lab SVG (tree / tcp / datapath / ...) so EVERY question shows a
  // live dynamic diagram, not plain text.
  const lab = useMemo(() => {
    const id = findLabForQuestion(question.linkedLessonId, question.knowledgeIds, question.subject);
    return id ? ALL_INTERACTIVE_LESSONS.find((l) => l.id === id) : undefined;
  }, [question]);

  const labSteps = useMemo(() => {
    if (!lab) return [];
    if (lab.buildSteps) {
      try {
        const ctrl: Record<string, number | string> = {};
        for (const c of lab.controls ?? []) ctrl[c.id] = c.defaultValue;
        const built = lab.buildSteps(ctrl);
        if (built.length > 0) return built;
      } catch {
        /* fall back to static steps */
      }
    }
    return lab.steps ?? [];
  }, [lab]);

  const derived = useMemo(() => deriveSteps(question), [question]);

  const realFigure =
    question.figure && !isPlaceholderFigure(question.figure) ? question.figure : undefined;
  const useInteractive = hasRichInteractiveDemo(question) || !realFigure;

  const mode: 'interactive' | 'figure' | 'lab' | 'text' = useInteractive
    ? 'interactive'
    : realFigure
      ? 'figure'
      : labSteps.length > 0
        ? 'lab'
        : 'text';

  const count =
    mode === 'figure'
      ? Math.max(1, question.dynamicSteps?.length ?? 1)
      : mode === 'lab'
        ? labSteps.length
        : derived.length;

  const [idx, setIdx] = useState(0);
  const [playing, setPlaying] = useState(true);
  const timer = useRef<number | null>(null);

  useEffect(() => {
    setIdx(0);
    setPlaying(true);
  }, [question.id]);

  useEffect(() => {
    if (mute || !playing || count <= 1) return;
    timer.current = window.setInterval(() => {
      setIdx((v) => (v + 1) % count);
    }, STEP_MS);
    return () => {
      if (timer.current) window.clearInterval(timer.current);
    };
  }, [playing, mute, count, question.id]);

  const safeIdx = Math.min(idx, count - 1);
  const figStep = question.dynamicSteps?.[safeIdx];
  const labStep = labSteps[safeIdx];
  const textStep = derived[safeIdx];

  if (mode === 'interactive') {
    return (
      <section className={`dyn-panel${compact ? ' dyn-compact' : ''}`} aria-label="本题交互式动态推演">
        <header className="dyn-head">
          <span className="dyn-title">
            <Activity size={14} /> 交互式动态推演
          </span>
          <span className="mono dyn-count">{mute ? '未解锁' : '可交互'}</span>
        </header>
        {mute ? (
          <p className="dyn-lock">防剧透保护中：作答或揭晓解析后解锁交互式动态推演。</p>
        ) : (
          <InteractiveQuestionDemo question={question} />
        )}
      </section>
    );
  }

  return (
    <section className={`dyn-panel${compact ? ' dyn-compact' : ''}`} aria-label="本题动态步骤解析">
      <header className="dyn-head">
        <span className="dyn-title">
          <Activity size={14} /> 动态步骤演示
        </span>
        <span className="mono dyn-count">{mute ? '—' : `${safeIdx + 1}/${count}`}</span>
      </header>

      {/* Live dynamic diagram */}
      {mode === 'figure' && question.figure && (
        <div className="dyn-stage">
          <QuestionFigure spec={question.figure} step={mute ? undefined : figStep} mute={mute} />
        </div>
      )}
      {mode === 'lab' && lab && labStep && (
        <div className="dyn-lab">
          <FigureStage family={lab.family} step={labStep} examHideAnswers={mute} />
        </div>
      )}
      {mode === 'text' && !mute && (
        <div className="dyn-textflow">
          {derived.map((s, i) => (
            <div key={s.id} className="dyn-line" data-state={i === safeIdx ? 'now' : i < safeIdx ? 'done' : 'todo'}>
              <span className="dyn-line-no mono">{i + 1}</span>
              <span>{s.detail ?? s.caption}</span>
            </div>
          ))}
        </div>
      )}

      {mute ? (
        <p className="dyn-lock">模考保护中：交卷或本题揭晓后播放动态步骤。</p>
      ) : (
        <>
          {mode === 'lab' && labStep ? (
            <div className="dyn-caption" key={labStep.id}>
              <strong>{labStep.kidAction}</strong>
              <p>{labStep.formalAction}</p>
            </div>
          ) : mode === 'figure' && figStep ? (
            <div className="dyn-caption" key={figStep.id}>
              <strong>{figStep.caption}</strong>
              {figStep.detail && <p>{figStep.detail}</p>}
            </div>
          ) : (
            <div className="dyn-caption" key={textStep.id}>
              <strong>{textStep.caption}</strong>
            </div>
          )}

          {mode === 'lab' && labStep?.analogyBoundary && (
            <div className="boundary-card" role="alert">
              <span>比喻边界：{labStep.analogyBoundary.whereItBreaks}</span>
              <span>考点真相：{labStep.analogyBoundary.examTruth}</span>
            </div>
          )}

          <div className="dyn-controls">
            <button type="button" className="dyn-btn" aria-label="上一步" onClick={() => { setPlaying(false); setIdx((v) => (v - 1 + count) % count); }}>
              <SkipBack size={14} />
            </button>
            <button type="button" className="dyn-btn dyn-play" aria-label={playing ? '暂停' : '播放'} onClick={() => setPlaying((v) => !v)}>
              {playing ? <Pause size={14} /> : <Play size={14} />}
            </button>
            <button type="button" className="dyn-btn" aria-label="下一步" onClick={() => { setPlaying(false); setIdx((v) => (v + 1) % count); }}>
              <SkipForward size={14} />
            </button>
            <div className="dyn-dots" role="tablist" aria-label="步骤进度">
              {Array.from({ length: count }).map((_, i) => (
                <button
                  key={i}
                  type="button"
                  className="dyn-dot"
                  data-on={i === safeIdx}
                  aria-label={`第 ${i + 1} 步`}
                  onClick={() => { setPlaying(false); setIdx(i); }}
                />
              ))}
            </div>
          </div>
        </>
      )}
    </section>
  );
}