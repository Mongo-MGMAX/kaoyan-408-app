/**
 * Shared UI Bridge Contract (Antigravity <-> Codex alignment v0.2)
 * Controlled component types so ui-studio previews standalone in browser
 * and mounts cleanly inside desktop/ Electron via typed preload adapters.
 */

export type SubjectCode = 'DS' | 'CO' | 'OS' | 'CN';
export type QuestionKind = 'single' | 'composite';
export type OriginType = 'recall' | 'original' | 'official_reference';
export type ReviewStatus = 'pending' | 'disputed' | 'reviewed' | 'withdrawn';
export type RightsStatus = 'personal_local_pack' | 'original_cleared' | 'restricted';
export type LearningTrack = 'kid' | 'formal';
export type MotionMode = 'normal' | 'reduced';
export type PlayerStatus = 'ready' | 'playing' | 'paused' | 'awaitingInput' | 'completed' | 'error';

export interface QuestionOption {
  id: string;
  label: 'A' | 'B' | 'C' | 'D';
  textMd: string;
  mathLatex?: string;
}

export interface AcceptedSolutionRule {
  id: string;
  title: string;
  equivalenceRule: string;
  codeOrSteps: string;
}

export interface QuestionSourceRecord {
  sourceId: string;
  label: string;
  upstreamGroup: string;
  capturedAt: string;
  covers: ('stem' | 'figure' | 'answer')[];
}

export interface RubricItem {
  id: string;
  points: number;
  label: string;
  /** Optional objective auto-check pattern (regex string or exact token list) */
  autoMatch?: string;
  objective?: boolean;
}

/* ---------- Per-question Figure & Dynamic Step Demo (Doubao visual pack) ---------- */

export type QuestionFigureKind = 'tree' | 'graph' | 'table' | 'timeline' | 'bits' | 'stack';

export interface FigureNodeSpec {
  id: string;
  label: string;
  x: number;
  y: number;
  sub?: string;
  /** Optional semantic node color (e.g. red-black tree node color) */
  tone?: 'red' | 'black';
}

export interface FigureEdgeSpec {
  id?: string;
  from: string;
  to: string;
  label?: string;
  directed?: boolean;
}

export interface FigureTimelineEvent {
  from: number;
  to: number;
  y: number;
  label: string;
  kind?: 'ok' | 'loss' | 'ack' | 'retry';
}

export interface FigureBitRow {
  label: string;
  cells: string[];
}

export interface QuestionFigureSpec {
  kind: QuestionFigureKind;
  width?: number;
  height?: number;
  caption?: string;
  nodes?: FigureNodeSpec[];
  edges?: FigureEdgeSpec[];
  cols?: string[];
  rows?: string[][];
  lanes?: string[];
  events?: FigureTimelineEvent[];
  bits?: FigureBitRow[];
  /** stack / queue bottom->top items */
  items?: string[];
}

export interface QuestionDynamicStep {
  id: string;
  caption: string;
  detail?: string;
  highlight?: string[];
  focus?: string[];
  dim?: string[];
  added?: string[];
  removed?: string[];
  cellFocus?: Array<[number, number]>;
  stage?: number;
  bitFocus?: number[];
  itemCount?: number;
}

export type QuestionDemoEngine =
  | 'code-flow'
  | 'cn-protocol-seq'
  | 'cn-ip-route'
  | 'cn-frame-mac'
  | 'cn-delay-bw'
  | 'co-isa-branch'
  | 'co-bits-float'
  | 'co-pipeline-cpu'
  | 'co-cache-mem'
  | 'ds-tree-heap'
  | 'ds-graph'
  | 'ds-sort-search'
  | 'ds-linear-stack'
  | 'os-sched-sync'
  | 'os-vm-page'
  | 'os-fs-disk';

export interface QuestionDemoStep {
  title: string;
  detail: string;
  line?: number;
  vars?: Record<string, string | number>;
  highlight?: string[];
  badge?: string;
}

export interface QuestionDemoSpec {
  engine: QuestionDemoEngine;
  variant?: string;
  title?: string;
  params?: Record<string, unknown>;
  codeLines?: string[];
  steps: QuestionDemoStep[];
}

export interface QuestionItem {
  id: string;
  revision: number;
  /** Exam year (e.g. 2009-2027) or 0 for dedicated chapter practice bank */
  examYear: number;
  slot: number;
  subject: SubjectCode;
  kind: QuestionKind;
  points: number;
  origin: OriginType;
  reviewStatus: ReviewStatus;
  rightsStatus: RightsStatus;
  title: string;
  stemText: string;
  mathLatex?: string;
  codeSnippet?: string;
  /** Declarative figure rendered as real SVG below the stem (visual pack) */
  figure?: QuestionFigureSpec;
  /** Ordered dynamic step demo driving the right-side animation panel */
  dynamicSteps?: QuestionDynamicStep[];
  /** Per-question interactive animation spec across all 2185 questions */
  demoSpec?: QuestionDemoSpec;
  options?: QuestionOption[];
  /** Hidden in UI during exam mode until submitted */
  correctOptionId?: string;
  /** Multi-solution rules for composite questions */
  acceptedSolutions?: AcceptedSolutionRule[];
  /** Explicit step-by-step rubric strictly summing to points */
  rubric?: RubricItem[];
  analysisMd: string;
  disputeNote?: string;
  withdrawnNote?: string;
  knowledgeIds: string[];
  linkedLessonId?: string;
  prereqLessonId?: string;
  errorTags?: string[];
  sources: QuestionSourceRecord[];
}

export interface PaperSummary {
  year: number;
  title: string;
  examDate: string;
  origin: OriginType;
  packVersion: string;
  totalSlots: number;
  verifiedCount: number;
  pendingCount: number;
  disputedCount: number;
}

/* ---------- Interactive Lesson & Figure Stage ---------- */

export type FigureFamily =
  | 'tree'
  | 'tcp'
  | 'datapath-highlight'
  | 'bits-memory'
  | 'cache-vm'
  | 'cpu-pipeline'
  | 'os-sched-sync'
  | 'os-fs-disk'
  | 'ds-struct'
  | 'cn-net';

export interface LabControlSpec {
  id: string;
  label: string;
  kind: 'range' | 'select';
  min?: number;
  max?: number;
  step?: number;
  unit?: string;
  options?: Array<{ value: string | number; label: string }>;
  defaultValue: number | string;
}

export interface ZeroTo125Intro {
  terms: string[];
  prereq: string;
  whyUse: string;
}

export interface StepPromptChoice {
  id: string;
  label: string;
  isCorrect: boolean;
  feedback: string;
}

export interface StepPrompt {
  question: string;
  choices: StepPromptChoice[];
  /** Ungraded & infinitely retryable per Round 2 pedagogical consensus */
  ungraded: true;
}

export interface AnalogyBoundaryCard {
  /** Must stay <= 2 concise lines */
  whereItBreaks: string;
  examTruth: string;
}

export interface LessonStep {
  id: string;
  index: number;
  operatorCall: string;
  focusLabel: string;
  focusIds: string[];
  /** Kid-friendly 7-year-old story track */
  kidAction: string;
  kidWhy: string;
  /** Formal 408 syllabus exam track (shares exact same step state!) */
  formalAction: string;
  formalWhy: string;
  /** Triggered ONLY on the exact step where the metaphor breaks */
  analogyBoundary: AnalogyBoundaryCard | null;
  /** Interactive ungraded checkpoint that pauses autoplay */
  prompt?: StepPrompt;
  /** Domain snapshot payload interpreted by each family renderer */
  sceneState: Record<string, unknown>;
}

export interface InteractiveLesson {
  id: string;
  title: string;
  subject: SubjectCode;
  family: FigureFamily;
  difficulty: string;
  examLinkLabel: string;
  summaryKid: string;
  summaryFormal: string;
  knowledgeId?: string;
  prerequisites?: string[];
  learningGoal?: string;
  zeroIntro?: ZeroTo125Intro;
  controls?: LabControlSpec[];
  buildSteps?: (inputs: Record<string, number | string>) => LessonStep[];
  steps: LessonStep[];
}

/* ---------- Revision & 3-Column Regrade Record ---------- */

export interface RegradeDiffItem {
  questionId: string;
  examYear: number;
  slot: number;
  title: string;
  oldPackVersion: string;
  newPackVersion: string;
  userSelectedLabel: string;
  oldAnswerLabel: string;
  newAnswerLabel: string;
  originalScore: number;
  proposedNewScore: number;
  reason: string;
  regradeConfirmed: boolean;
}

export interface KnowledgeNode {
  id: string;
  subject: SubjectCode;
  title: string;
  prerequisites: string[];
  kidHook: string;
  formalKey: string;
  examFrequency: string;
  linkedLessonId?: string;
  linkedQuestionIds: string[];
}

/* ---------- Codex Electron Preload Bridge (contracts/ui-bridge.ts) ---------- */

export interface DesktopPackInfo {
  packId: string;
  release: number;
}

export type CodeLanguage = 'c' | 'cpp';

export interface ToolchainInfo {
  language: CodeLanguage;
  available: boolean;
  command: string;
  version: string;
}

export interface CompilerDiagnostic {
  line: number;
  col: number;
  severity: 'error' | 'warning';
  message: string;
}

export interface CodeRunRequest {
  language: CodeLanguage;
  code: string;
  stdin?: string;
  timeoutMs?: number;
}

export interface CodeRunResult {
  ok: boolean;
  phase: 'compile' | 'run' | 'timeout' | 'error';
  stdout: string;
  stderr: string;
  exitCode: number | null;
  durationMs: number;
  compilerUsed: string;
  diagnostics: CompilerDiagnostic[];
}

export interface MockPaperItemDoc {
  id: string;
  slot: number;
  sub: SubjectCode;
  topic: string;
  stem: string;
  points: number;
  lesson: string;
  knowledgeId?: string;
  options?: string[];
  key?: number;
  why: string;
  steps?: [number, string][];
  autoChecks?: (string | null)[];
  labId?: string;
}

export interface MockPaperDoc {
  id: string;
  title: string;
  minutes: number;
  reservedGraduation?: boolean;
  reviewed?: boolean;
  version?: string;
  items: MockPaperItemDoc[];
}

export interface ContentBanksPayload {
  questions: QuestionItem[];
  bankFiles: Array<{ file: string; count: number }>;
  mockPapers?: MockPaperDoc[];
  gapInventory: unknown | null;
  conflicts: unknown[];
}

export interface DesktopBridge {
  status(): Promise<DesktopPackInfo[]>;
  choosePack(): Promise<DesktopPackInfo | null>;
  detectToolchains?: () => Promise<ToolchainInfo[]>;
  traceCode?: (req: CodeRunRequest)=>Promise<TraceResult>;
  runCode?: (req: CodeRunRequest) => Promise<CodeRunResult>;
  loadContentBanks?: () => Promise<ContentBanksPayload>;
  onBanksRefresh?: (listener: (banks: ContentBanksPayload) => void) => () => void;
}

declare global {
  interface Window {
    study408?: DesktopBridge;
  }
}


export interface TraceResult {frames:{line:number;fn:string;vars:Record<string,string>}[];limited:boolean;exit:number|null;output:string}
