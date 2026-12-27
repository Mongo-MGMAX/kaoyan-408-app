import { ArrowDownToLine, ArrowRight, ChevronDown, Gauge, NotebookPen } from "lucide-react";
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
    total: handTasks.length,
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
  const values = sample.stdin.trim().split(/\s+/);
  return (
    <div className="hand-prompt">
      <p className="study-text">{task.prompt}</p>
      <div className="study-constraint"><Gauge size={15} /> {task.target}</div>
      <h3>输入格式</h3>
      <p className="study-text">{task.format}</p>
      <div className="solution-caption">
        <h3>样例</h3>
        <button className="load-sample" type="button" onClick={() => onSample(sample.stdin)}>
          <ArrowDownToLine size={14} /> 载入样例
        </button>
      </div>
      <div className="sample-io">
        <div><span>输入</span><code>{sample.stdin.trim()}</code></div>
        <div><span>输出</span><code>{sample.expectedStdout}</code></div>
      </div>
      {task.id === "ds-reverse" && (
        <div className="list-example" aria-label="逆置前后的结点顺序">
          {[values.slice(1), sample.expectedStdout.split(" ")].map((seq, row) =>
            <div key={row}>
              <span>{row ? "逆置后" : "原链表"}</span>
              {seq.map((v, i) => <span key={i}><b>{v}</b><ArrowRight size={14} /></span>)}
              <span>∅</span>
            </div>
          )}
        </div>
      )}
      <details className="hand-note">
        <summary><NotebookPen size={16} /> 思路与复杂度
          {hand.attempt?.note && !hand.saveError && <small>已保存</small>}
          <ChevronDown size={15} />
        </summary>
        <textarea aria-label="解题思路与复杂度" rows={4} maxLength={1500}
          value={hand.attempt?.note ?? ""}
          placeholder="记录解题思路，估算时间和空间复杂度…"
          onChange={(e) => hand.edit({ note: e.target.value })} />
      </details>
    </div>
  );
}
