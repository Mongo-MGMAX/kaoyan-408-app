import type { SubjectCode } from '../types/uiBridge';

/**
 * Per-scope "memory position" persistence (localStorage).
 * Remembers the last question reached + answers/drafts/reveals for each
 * papers-year / subjects-filter scope, so study resumes where it left off.
 */
export interface ScopeRecord {
  mode: 'papers' | 'subjects';
  year: number;
  subject: 'ALL' | SubjectCode;
  sourceScope: 'all' | 'specialty' | 'real';
  currentId: string;
  answers: Record<string, string>;
  drafts: Record<string, string>;
  revealed: Record<string, boolean>;
  slot: number;
  examYear: number;
  subjectCode: SubjectCode;
  title: string;
  answered: number;
  total: number;
  updatedAt: number;
}

export interface MemoryStore {
  scopes: Record<string, ScopeRecord>;
  manual?: ManualMark | null;
}

/** Explicit user-pinned "save position" bookmark (global, cross-mode). */
export interface ManualMark {
  mode: 'papers' | 'subjects';
  year: number;
  subject: 'ALL' | SubjectCode;
  sourceScope: 'all' | 'specialty' | 'real';
  questionId: string;
  slot: number;
  examYear: number;
  subjectCode: SubjectCode;
  title: string;
  savedAt: number;
}

const KEY = '408.progressMemory.v1';

export function scopeKeyOf(
  mode: 'papers' | 'subjects',
  year: number,
  subject: 'ALL' | SubjectCode,
  sourceScope: 'all' | 'specialty' | 'real'
): string {
  return mode === 'papers' ? `papers:${year}` : `subjects:${subject}:${sourceScope}`;
}

export function readStore(): MemoryStore {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return { scopes: {} };
    const parsed = JSON.parse(raw) as MemoryStore;
    return { scopes: parsed.scopes ?? {}, manual: parsed.manual ?? null };
  } catch {
    return { scopes: {} };
  }
}

export function getManual(): ManualMark | null {
  return readStore().manual ?? null;
}

export function setManual(mark: ManualMark): void {
  try {
    const store = readStore();
    store.manual = mark;
    localStorage.setItem(KEY, JSON.stringify(store));
  } catch {
    /* ignore */
  }
}

export function clearManual(): void {
  try {
    const store = readStore();
    store.manual = null;
    localStorage.setItem(KEY, JSON.stringify(store));
  } catch {
    /* ignore */
  }
}

export function getScope(key: string): ScopeRecord | undefined {
  return readStore().scopes[key];
}

export function writeScope(key: string, rec: ScopeRecord): void {
  try {
    const store = readStore();
    store.scopes[key] = rec;
    localStorage.setItem(KEY, JSON.stringify(store));
  } catch {
    /* storage full / unavailable: ignore, feature degrades gracefully */
  }
}

export type PositionedRecord = ScopeRecord & { key: string };

export function listPositions(mode: 'papers' | 'subjects'): PositionedRecord[] {
  return Object.entries(readStore().scopes)
    .filter(([, r]) => r.mode === mode)
    .map(([key, r]) => ({ ...r, key }))
    .sort((a, b) => b.updatedAt - a.updatedAt);
}

export function scopeLabel(r: Pick<ScopeRecord, 'mode' | 'year' | 'subject' | 'sourceScope'>): string {
  if (r.mode === 'papers') return `${r.year} 真题`;
  const subj = r.subject === 'ALL' ? '全部' : r.subject;
  const src = r.sourceScope === 'specialty' ? '·专项' : r.sourceScope === 'real' ? '·真题' : '';
  return `四科 ${subj}${src}`;
}

export function relTime(ts: number): string {
  const d = Date.now() - ts;
  if (d < 60_000) return '刚刚';
  if (d < 3_600_000) return `${Math.floor(d / 60_000)} 分钟前`;
  if (d < 86_400_000) return `${Math.floor(d / 3_600_000)} 小时前`;
  return `${Math.floor(d / 86_400_000)} 天前`;
}