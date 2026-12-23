import { useEffect, useMemo, useState } from "react";
import {
  AlertOctagon,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Compass,
  Eye,
  HelpCircle,
  Pause,
  Play,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Sparkles,
  Zap,
} from "lucide-react";
import type {
  InteractiveLesson,
  LearningTrack,
  PlayerStatus,
  SubjectCode,
} from "../types/uiBridge";
import { FigureStage } from "./FigureStage";
import { SubjectBadge } from "./SubjectBadge";

interface LessonPlayerProps {
  lessons: InteractiveLesson[];
  activeLessonId: string;
  onSelectLesson: (id: string) => void;
  track: LearningTrack;
  onChangeTrack: (track: LearningTrack) => void;
}

function defaultControlsFor(lesson: InteractiveLesson): Record<string, number | string> {
  const out: Record<string, number | string> = {};
  for (const c of lesson.controls ?? []) out[c.id] = c.defaultValue;
  return out;
}

export function LessonPlayer({
  lessons,
  activeLessonId,
  onSelectLesson,
  track,
  onChangeTrack,
}: LessonPlayerProps) {
  const [subjectFilter, setSubjectFilter] = useState<"ALL" | SubjectCode>("ALL");
  const [searchText, setSearchText] = useState("");
  const lesson = lessons.find((l) => l.id === activeLessonId) ?? lessons[0];
  const [stepIndex, setStepIndex] = useState(0);
  const [status, setStatus] = useState<PlayerStatus>("ready");
  const [speed, setSpeed] = useState<0.75 | 1 | 1.5>(1);
  const [selectedChoiceId, setSelectedChoiceId] = useState<string | null>(null);
  const [promptSolvedSteps, setPromptSolvedSteps] = useState<Record<string, boolean>>({});
  const [examLayerPreview, setExamLayerPreview] = useState(false);
  const [controlValues, setControlValues] = useState<Record<string, number | string>>(() =>
    defaultControlsFor(lesson),
  );

  // Reset step & controls ONLY when switching to a different lesson — NEVER when switching kid <-> formal!
  useEffect(() => {
    setStepIndex(0);
    setStatus("ready");
    setSelectedChoiceId(null);
    setExamLayerPreview(false);
    setControlValues(defaultControlsFor(lesson));
  }, [lesson.id]);

  const activeSteps = useMemo(() => {
    if (lesson.buildSteps) {
      try {
        const built = lesson.buildSteps(controlValues);
        if (built.length > 0) return built;
      } catch {
        // Fallback safely to static steps
      }
    }
    return lesson.steps;
  }, [lesson, controlValues]);

  const filteredLessons = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    return lessons.filter((item) => {
      if (subjectFilter !== "ALL" && item.subject !== subjectFilter) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.examLinkLabel.toLowerCase().includes(q) ||
        (item.knowledgeId ?? "").toLowerCase().includes(q)
      );
    });
  }, [lessons, subjectFilter, searchText]);

  const countBySub = useMemo(() => {
    const m: Record<string, number> = { ALL: lessons.length, CO: 0, OS: 0, DS: 0, CN: 0 };
    for (const l of lessons) m[l.subject] = (m[l.subject] ?? 0) + 1;
    return m;
  }, [lessons]);

  const safeIdx = Math.min(stepIndex, Math.max(0, activeSteps.length - 1));
  const currentStep = activeSteps[safeIdx] ?? activeSteps[0];
  const promptKey = `${lesson.id}:${currentStep.id}:${JSON.stringify(controlValues)}`;
  const hasUnsolvedPrompt = Boolean(currentStep.prompt && !promptSolvedSteps[promptKey]);

  useEffect(() => {
    if (status === "playing" && hasUnsolvedPrompt) {
      setStatus("awaitingInput");
    }
  }, [status, hasUnsolvedPrompt]);

  useEffect(() => {
    if (status !== "playing") return;
    if (safeIdx >= activeSteps.length - 1) {
      setStatus("completed");
      return;
    }
    const ms = Math.round(2800 / speed);
    const timer = window.setTimeout(() => {
      setStepIndex((prev) => Math.min(prev + 1, activeSteps.length - 1));
    }, ms);
    return () => window.clearTimeout(timer);
  }, [status, safeIdx, speed, activeSteps.length]);

  const goStep = (nextIdx: number) => {
    const clamped = Math.max(0, Math.min(activeSteps.length - 1, nextIdx));
    setStepIndex(clamped);
    setSelectedChoiceId(null);
    const nextStep = activeSteps[clamped];
    const nextKey = `${lesson.id}:${nextStep.id}:${JSON.stringify(controlValues)}`;
    if (nextStep.prompt && !promptSolvedSteps[nextKey]) {
      setStatus("awaitingInput");
    } else if (clamped === activeSteps.length - 1) {
      setStatus("completed");
    } else {
      setStatus("paused");
    }
  };

  const togglePlay = () => {
    if (hasUnsolvedPrompt) {
      setStatus("awaitingInput");
      return;
    }
    if (status === "playing") {
      setStatus("paused");
    } else {
      if (safeIdx >= activeSteps.length - 1) setStepIndex(0);
      setStatus("playing");
    }
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (e.key === "ArrowRight") {
        e.preventDefault();
        goStep(safeIdx + 1);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        goStep(safeIdx - 1);
      } else if (e.key === " ") {
        e.preventDefault();
        togglePlay();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  const handlePromptChoice = (choiceId: string, isCorrect: boolean) => {
    setSelectedChoiceId(choiceId);
    if (isCorrect) {
      setPromptSolvedSteps((prev) => ({ ...prev, [promptKey]: true }));
      setStatus("paused");
    }
  };

  const selectedChoice = currentStep.prompt?.choices.find((c) => c.id === selectedChoiceId);

  return (
    <div className="lab-layout">
      {/* Left Catalog: Subject Filter + Search + All Interactive Labs */}
      <aside className="lab-catalog" aria-label="交互实验样例列表">
        <div style={{ fontSize: 12, fontWeight: 700, color: "var(--ink-muted)", padding: "2px 4px" }}>
          可操作动态实验库（共 {lessons.length} 个）
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 4, marginBottom: 4 }}>
          {(
            [
              ["ALL", `全 ${countBySub.ALL}`],
              ["CO", `组原 ${countBySub.CO}`],
              ["OS", `OS ${countBySub.OS}`],
              ["DS", `DS ${countBySub.DS}`],
              ["CN", `计网 ${countBySub.CN}`],
            ] as const
          ).map(([code, label]) => (
            <button
              key={code}
              type="button"
              className="chrome-btn"
              style={{ padding: "2px 7px", fontSize: 11 }}
              data-active={subjectFilter === code}
              onClick={() => setSubjectFilter(code)}
            >
              {label}
            </button>
          ))}
        </div>
        <div style={{ position: "relative", marginBottom: 6 }}>
          <Search
            size={12}
            style={{
              position: "absolute",
              left: 8,
              top: "50%",
              transform: "translateY(-50%)",
              color: "var(--ink-muted)",
              pointerEvents: "none",
            }}
          />
          <input
            type="search"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            placeholder="搜实验主题/考点..."
            aria-label="搜索交互实验"
            style={{
              width: "100%",
              height: 27,
              padding: "0 8px 0 24px",
              fontSize: 12,
              borderRadius: "var(--radius-sm)",
              border: "1px solid var(--border-subtle)",
              background: "var(--bg-surface-subtle)",
              boxSizing: "border-box",
            }}
          />
        </div>
        {filteredLessons.map((item) => {
          const active = item.id === lesson.id;
          return (
            <button
              key={item.id}
              type="button"
              className="lesson-card"
              data-active={active}
              onClick={() => onSelectLesson(item.id)}
            >
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 6 }}>
                <SubjectBadge subject={item.subject} />
                <span className="mono" style={{ fontSize: 11, color: "var(--ink-muted)" }}>
                  {item.controls?.length ? "参数可调 · " : ""}
                  {item.steps.length} 步
                </span>
              </div>
              <div style={{ fontWeight: 700, fontSize: 13.5, color: "var(--ink-primary)" }}>{item.title}</div>
              <div style={{ fontSize: 11.5, color: "var(--ink-secondary)", lineHeight: 1.45 }}>
                {track === "kid" ? item.summaryKid : item.summaryFormal}
              </div>
              <div className="mono" style={{ fontSize: 10.5, color: "var(--ink-muted)" }}>
                {item.difficulty}
              </div>
            </button>
          );
        })}
      </aside>

      {/* Right Main Interactive Stage */}
      <section className="lab-stage-wrap" aria-label="交互实验舞台">
        {/* Top Toolbar: State-Preserving Dual-Track Switch */}
        <div className="stage-toolbar">
          <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
              <SubjectBadge subject={lesson.subject} />
              <h2 style={{ margin: 0, fontSize: 15.5, fontWeight: 700 }}>{lesson.title}</h2>
            </div>
            <span className="mono" style={{ fontSize: 11.5, color: "var(--ink-muted)" }}>
              {lesson.examLinkLabel}
              {lesson.knowledgeId ? ` · 考点 ID: ${lesson.knowledgeId}` : ""}
            </span>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
            {lesson.family === "datapath-highlight" && (
              <button
                type="button"
                className="chrome-btn"
                data-active={examLayerPreview}
                onClick={() => setExamLayerPreview((v) => !v)}
                title="验证模考原图层与解析标注层分离"
              >
                <Eye size={13} />
                {examLayerPreview ? "当前：模考原图层" : "模拟防泄题原图"}
              </button>
            )}

            <div className="mode-switch" role="group" aria-label="讲解模式切换（原地保留当前步骤）">
              <button
                type="button"
                className="mode-pill"
                data-track="kid"
                data-active={track === "kid"}
                onClick={() => onChangeTrack("kid")}
              >
                <Sparkles size={14} />7 岁故事模式
              </button>
              <button
                type="button"
                className="mode-pill"
                data-track="formal"
                data-active={track === "formal"}
                onClick={() => onChangeTrack("formal")}
              >
                <BookOpen size={14} />408 严谨考纲
              </button>
            </div>
          </div>
        </div>

        {/* Zero-Based Beginner Intro Strip (Terms / Prereq / Why) */}
        {lesson.zeroIntro && (
          <details
            style={{
              padding: "8px 12px",
              borderRadius: "var(--radius-md)",
              background: "var(--bg-surface-subtle)",
              border: "1px solid var(--border-subtle)",
              fontSize: 12.5,
            }}
          >
            <summary style={{ cursor: "pointer", fontWeight: 700, color: "var(--ink-secondary)" }}>
              零基础导读（先看术语、先修知识与 408 考法）
            </summary>
            <div style={{ marginTop: 6, lineHeight: 1.65 }}>
              <div>
                <strong>核心术语：</strong>
                {lesson.zeroIntro.terms.join(" · ")}
              </div>
              <div>
                <strong>先修前置：</strong>
                {lesson.zeroIntro.prereq}
              </div>
              <div>
                <strong>为什么学：</strong>
                {lesson.zeroIntro.whyUse}
              </div>
            </div>
          </details>
        )}

        {/* Adjustable Parameter Controls Bar */}
        {lesson.controls && lesson.controls.length > 0 && (
          <div
            aria-label="实验参数调节面板"
            style={{
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              gap: 12,
              padding: "9px 12px",
              borderRadius: "var(--radius-md)",
              background: "var(--bg-surface)",
              border: "1px solid var(--border-subtle)",
            }}
          >
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 5,
                fontSize: 12,
                fontWeight: 700,
                color: "var(--subj-co)",
              }}
            >
              <SlidersHorizontal size={14} /> 调参数实算：
            </span>
            {lesson.controls.map((ctrl) => (
              <label
                key={ctrl.id}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                  fontSize: 12,
                  color: "var(--ink-secondary)",
                }}
              >
                <span>{ctrl.label}</span>
                {ctrl.kind === "range" ? (
                  <>
                    <input
                      type="range"
                      min={ctrl.min}
                      max={ctrl.max}
                      step={ctrl.step ?? 1}
                      value={Number(controlValues[ctrl.id] ?? ctrl.defaultValue)}
                      onChange={(e) => {
                        setSelectedChoiceId(null);
                        setControlValues((prev) => ({ ...prev, [ctrl.id]: Number(e.target.value) }));
                      }}
                      style={{ width: 92 }}
                    />
                    <span className="mono" style={{ fontWeight: 700, minWidth: 34, color: "var(--ink-primary)" }}>
                      {controlValues[ctrl.id]}
                      {ctrl.unit ?? ""}
                    </span>
                  </>
                ) : (
                  <select
                    value={String(controlValues[ctrl.id] ?? ctrl.defaultValue)}
                    onChange={(e) => {
                      const raw = e.target.value;
                      const match = ctrl.options?.find((o) => String(o.value) === raw);
                      setSelectedChoiceId(null);
                      setControlValues((prev) => ({
                        ...prev,
                        [ctrl.id]: match ? match.value : raw,
                      }));
                    }}
                    style={{
                      fontSize: 12,
                      padding: "2px 6px",
                      borderRadius: "var(--radius-sm)",
                      border: "1px solid var(--border-subtle)",
                      background: "var(--bg-surface-subtle)",
                      color: "var(--ink-primary)",
                    }}
                  >
                    {(ctrl.options ?? []).map((opt) => (
                      <option key={String(opt.value)} value={String(opt.value)}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                )}
              </label>
            ))}
            <button
              type="button"
              className="chrome-btn"
              style={{ marginLeft: "auto", fontSize: 11.5 }}
              onClick={() => {
                setSelectedChoiceId(null);
                setControlValues(defaultControlsFor(lesson));
              }}
            >
              恢复默认参数
            </button>
          </div>
        )}

        {/* SVG Figure Stage */}
        <FigureStage family={lesson.family} step={currentStep} examHideAnswers={examLayerPreview} />

        {/* Step-Triggered Analogy Boundary Warning Card */}
        {currentStep.analogyBoundary && (
          <div className="boundary-card" role="alert">
            <AlertOctagon size={18} className="boundary-card-icon" />
            <div className="boundary-card-body">
              <div>
                <span className="boundary-card-title">比喻边界警示（本步触发）</span>
                {currentStep.analogyBoundary.whereItBreaks}
              </div>
              <div style={{ fontWeight: 600, marginTop: 2 }}>{currentStep.analogyBoundary.examTruth}</div>
            </div>
          </div>
        )}

        {/* 4-Beat Teaching Rhythm (Beats 1-3) */}
        <div className="four-beat-grid">
          <div className="beat-card">
            <div className="beat-label">
              <Compass size={14} /> ① 看哪里
            </div>
            <div className="beat-text">{currentStep.focusLabel}</div>
          </div>
          <div className="beat-card">
            <div className="beat-label">
              <Zap size={14} /> ② 发生什么（{track === "kid" ? "童趣故事" : "严谨步骤"}）
            </div>
            <div className="beat-text">
              {track === "kid" ? currentStep.kidAction : currentStep.formalAction}
            </div>
          </div>
          <div className="beat-card">
            <div className="beat-label">
              <BookOpen size={14} /> ③ 为什么这样
            </div>
            <div className="beat-text">
              {track === "kid" ? currentStep.kidWhy : currentStep.formalWhy}
            </div>
          </div>
        </div>

        {/* Beat 4: Awaiting Input Interactive Checkpoint (Ungraded & Infinite Retry) */}
        {currentStep.prompt && (
          <div className="prompt-panel">
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 6, fontWeight: 700, fontSize: 14 }}>
                <HelpCircle size={16} color="var(--subj-ds)" />④ 预测下一步（不计分 · 可无限重试）
              </div>
              <span className="status-badge" data-status={promptSolvedSteps[promptKey] ? "reviewed" : "pending"}>
                {promptSolvedSteps[promptKey] ? "已解锁下一步" : "awaitingInput 等待交互"}
              </span>
            </div>
            <div style={{ marginTop: 6, fontSize: 14 }}>{currentStep.prompt.question}</div>
            <div className="prompt-choices">
              {currentStep.prompt.choices.map((choice) => (
                <button
                  key={choice.id}
                  type="button"
                  className="prompt-choice-btn"
                  onClick={() => handlePromptChoice(choice.id, choice.isCorrect)}
                >
                  {choice.label}
                </button>
              ))}
            </div>
            {selectedChoice && (
              <div className="prompt-feedback" data-kind={selectedChoice.isCorrect ? "correct" : "retry"}>
                {selectedChoice.feedback}
                {selectedChoice.isCorrect && safeIdx < activeSteps.length - 1 && (
                  <button
                    type="button"
                    className="btn-primary"
                    style={{ marginLeft: 12, padding: "4px 10px", fontSize: 12.5 }}
                    onClick={() => goStep(safeIdx + 1)}
                  >
                    看下一步动画 →
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {/* Transport Bar */}
        <div className="player-bar">
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <button
              type="button"
              className="btn-secondary"
              disabled={safeIdx === 0}
              onClick={() => goStep(safeIdx - 1)}
            >
              <ChevronLeft size={15} /> 上一步
            </button>
            <button type="button" className="btn-primary" onClick={togglePlay}>
              {status === "playing" ? <Pause size={15} /> : <Play size={15} />}
              {status === "playing" ? "暂停" : hasUnsolvedPrompt ? "请先完成提问" : "自动演示"}
            </button>
            <button
              type="button"
              className="btn-secondary"
              disabled={safeIdx >= activeSteps.length - 1}
              onClick={() => goStep(safeIdx + 1)}
            >
              下一步 <ChevronRight size={15} />
            </button>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => {
                setPromptSolvedSteps({});
                goStep(0);
              }}
              title="重置本实验"
            >
              <RotateCcw size={14} /> 重播
            </button>
          </div>

          <div className="step-dots" aria-label="步骤快速跳转">
            {activeSteps.map((s) => (
              <button
                key={s.id}
                type="button"
                className="step-dot-btn"
                data-active={s.index === safeIdx}
                onClick={() => goStep(s.index)}
              >
                {s.index + 1}
              </button>
            ))}
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 5, fontSize: 12, color: "var(--ink-muted)" }}>
            {([0.75, 1, 1.5] as const).map((sp) => (
              <button
                key={sp}
                type="button"
                className="chrome-btn mono"
                data-active={speed === sp}
                onClick={() => setSpeed(sp)}
              >
                {sp}x
              </button>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
