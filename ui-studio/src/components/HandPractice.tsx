import { useEffect, useState } from "react";
import { handById, handTasks, handGroups, isBlankAnswer, withDriver } from "../data/handwrite";
import type { CodeLanguage } from "../types/uiBridge";

type Task = (typeof handTasks)[number];
type Mode = "hand" | "guided" | "scratch";
interface Attempt {
  code?: string;
  consulted?: boolean;
  note?: string;
}
interface RecordEntry {
  language?: CodeLanguage;
  c?: Attempt;
  cpp?: Attempt;
  independent?: boolean;
  assisted?: boolean;
}
type Progress = Record<string, RecordEntry>;
const storageKey = "408.handwrite.v1";

function load(): Progress {
  try {
    const stored = JSON.parse(localStorage.getItem(storageKey) || "{}");
    return Object.fromEntries(handTasks.flatMap(({ id }) => {
      const rec = stored?.[id];
      if (!rec || typeof rec !== "object") return [];
      const read = (a?: Attempt) => ({
        code: typeof a?.code === "string" ? a.code : undefined,
        note: typeof a?.note === "string" ? a.note : undefined,
        consulted: a?.consulted === true,
      });
      return [[id, {
        language: rec.language === "cpp" ? "cpp" : "c",
        c: read(rec.c), cpp: read(rec.cpp),
        independent: rec.independent === true,
        assisted: rec.assisted === true,
      }]];
    }));
  } catch {
    return {};
  }
}

export function useHandwriting(id: string, defaultLanguage: CodeLanguage) {
  const [records, update] = useState<Progress>(load);
  const [modes, setModes] = useState<Record<string, Mode>>({});
  const [saveError, setSaveError] = useState(false);
  const [session, setSession] = useState(0);
  const topic = handById.get(id);
  const mode = modes[id] ?? (topic ? "hand" : "guided");
  const task = mode === "hand" ? topic : undefined;
  const record = records[id];
  const language = task ? (record?.language ?? defaultLanguage) : defaultLanguage;
  const attempt = record?.[language];
  const code = task ? (attempt?.code ?? task.starter) : "";
  const empty = !!task && isBlankAnswer(task, code);
  const index = task ? handTasks.indexOf(task) : -1;
  const next = handTasks[(index + 1) % handTasks.length];
  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(records));
      setSaveError(false);
    } catch {
      setSaveError(true);
    }
  }, [records]);

  function edit(patch: Partial<Attempt>) {
    update((prev) => ({ ...prev, [id]: {
      ...prev[id], language, [language]: { ...prev[id]?.[language], ...patch },
    }}));
  }
  function consult() {
    // Viewing an answer affects both language buffers for this question.
    update((prev) => ({ ...prev, [id]: {
      ...prev[id], language,
      c: { ...prev[id]?.c, consulted: true },
      cpp: { ...prev[id]?.cpp, consulted: true },
    }}));
  }
  function restart() {
    const message = `重新手写会清空当前 ${language === "c" ? "C" : "C++"} 草稿和思路，保留历史通过记录。继续吗？`;
    if ((attempt?.code || attempt?.note) && !window.confirm(message)) return false;
    update((prev) => ({ ...prev, [id]: { ...prev[id], language, [language]: {} }}));
    setSession((s) => s + 1); // create a fresh undo history
    return true;
  }
  function complete() {
    update((prev) => ({ ...prev, [id]: {
      ...prev[id], language, [attempt?.consulted ? "assisted" : "independent"]: true,
    }}));
  }
  return {
    task, topic, mode, language, code, empty, session, saveError, attempt, next,
    records, edit, consult, restart, complete,
    source: task ? withDriver(task, code) : "",
    selectMode: (key: string, m: Mode) => setModes((p) => ({ ...p, [key]: m })),
    selectLanguage: (lang: CodeLanguage) =>
      update((p) => ({ ...p, [id]: { ...p[id], language: lang } })),
    count: handTasks.filter((t) => records[t.id]?.independent).length,
  };
}

export function HandPicker({ records, open, disabled }: {
  records: Progress;
  open: (id: string) => void;
  disabled: boolean;
}) {
  return (
    <select className="hand-picker" aria-label="常考手写" value=""
      disabled={disabled} onChange={(e) => open(e.target.value)}>
      <option value="" disabled>常考手写</option>
      {handGroups.map((group) => (
        <optgroup key={group} label={group}>
          {handTasks.filter((t) => t.group === group).map((t) => {
            const r = records[t.id];
            const mark = r?.independent ? "✓ " : r?.assisted ? "参考通过 · " :
              r?.c?.code || r?.cpp?.code ? "草稿 · " : "";
            return <option value={t.id} key={t.id}>{mark}{t.title}</option>;
          })}
        </optgroup>
      ))}
    </select>
  );
}

export function HandPrompt({ task, hand, onSample }: {
  task: Task;
  hand: ReturnType<typeof useHandwriting>;
  onSample: (input: string) => void;
}) {
  const sample = task.cases[0];
  return (
    <div className="hand-prompt">
      <div className="hand-meta">
        <strong>独立通过 {hand.count}/{handTasks.length}</strong>
        <span>{task.target}</span>
        <span>只写函数，系统负责读写</span>
        {hand.attempt?.consulted && <span className="hand-assist">已看讲解，再次评测计入参考练习</span>}
      </div>
      <p>{task.prompt}</p>
      <div className="hand-example">
        <span>样例输入 <code>{sample.stdin.trim()}</code></span>
        <span>输出 <code>{sample.expectedStdout}</code></span>
        <button type="button" onClick={() => onSample(sample.stdin)}>载入样例</button>
        <details className="hand-note">
          <summary>写思路与复杂度</summary>
          <textarea aria-label="解题思路与复杂度" rows={3} maxLength={1500}
            value={hand.attempt?.note ?? ""}
            placeholder="先写算法思想，再估算时间和辅助空间。这里供自己复盘，不参与判分。"
            onChange={(e) => hand.edit({ note: e.target.value })} />
        </details>
      </div>
      <div className="hand-format">输入格式　{task.format}</div>
    </div>
  );
}
