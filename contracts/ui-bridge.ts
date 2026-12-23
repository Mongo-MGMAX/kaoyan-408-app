export type Status = "pending" | "disputed" | "reviewed" | "withdrawn";
export type Mode = "story" | "408";
export interface Badge {
  examYear: number;
  origin: "recall" | "original" | "authorized";
  reviewStatus: Status;
  revision: number;
}
export interface Question extends Badge {
  id: string;
  stemBlocks: ReadonlyArray<{
    type: "text" | "math" | "code" | "figure";
    value: string;
  }>;
  options?: ReadonlyArray<{ id: string; text: string }>;
  parts?: ReadonlyArray<{ id: string; text: string }>;
}
export interface Review {
  attemptId: number;
  questionId: string;
  chosen: string;
  oldAnswer: string;
  newAnswer: string | null;
  oldRevision: number;
  newRevision: number | null;
  originalScore: number | null;
  canRegrade: boolean;
}
export interface Prediction {
  prompt: string;
  choices: readonly string[];
  feedback?: string;
  scored: false;
  retries: "unlimited";
}
export interface Boundary {
  limit: string;
  formal: string;
}
export type PlayerStatus =
  "ready" | "paused" | "playing" | "awaitingInput" | "completed";
export type Intent =
  | { type: "selectOption"; id: string }
  | { type: "saveDraft"; text: string }
  | { type: "navigate"; id: string }
  | {
      type:
        | "submit"
        | "play"
        | "pause"
        | "back"
        | "next"
        | "replay"
        | "choosePack"
        | "retry";
    }
  | { type: "pickTarget"; id: string }
  | { type: "seek"; index: number }
  | { type: "answerPrompt"; choice: string }
  | { type: "mode"; mode: Mode }
  | { type: "requestRegrade"; attemptId: number; revision: number };
type Controlled = { onIntent: (intent: Intent) => void };
export type QuestionViewProps = Controlled & {
  question: Question;
  draft: string;
};
export type PaperViewProps = QuestionViewProps & {
  sessionId: string;
  release: number;
  remainingSeconds: number;
  cards: readonly Badge[];
};
export type FigureStageProps = Controlled & {
  scene: Readonly<Record<string, unknown>>;
  frame: number;
  reducedMotion: boolean;
  alt: string;
};
export type LessonPlayerProps = FigureStageProps & {
  mode: Mode;
  status: PlayerStatus;
  stepId: string;
  text: string;
  awaitingInput?: Prediction;
  analogyBoundary?: Boundary;
};
export type ReviewViewProps = Controlled & { review: Review };
export type UpdatePanelProps = Controlled & {
  state: "idle" | "loading" | "offline" | "error" | "installed";
  progress: number;
  message?: string;
};
export interface PackInfo {
  packId: string;
  release: number;
}

export type Language = "c" | "cpp";
export interface Toolchain {
  language: Language;
  available: boolean;
  command: string;
  version: string;
}
export interface RunRequest {
  language: Language;
  code: string;
  stdin?: string;
  timeoutMs?: number;
}
export interface Diagnostic {
  line: number;
  col: number;
  severity: "error" | "warning";
  message: string;
}
export interface RunResult {
  ok: boolean;
  phase: "compile" | "run" | "timeout" | "error";
  stdout: string;
  stderr: string;
  exitCode: number | null;
  durationMs: number;
  compilerUsed: string;
  diagnostics: Diagnostic[];
  truncated?: boolean;
}
export interface ContentBanks {
  questions: unknown[];
  bankFiles: Array<{ file: string; count: number }>;
  gapInventory: unknown | null;
  conflicts: unknown[];
}
export interface Bridge {
  detectToolchains(): Promise<Toolchain[]>;
  traceCode?(req: RunRequest): Promise<TraceResult>;
  runCode(req: RunRequest): Promise<RunResult>;
  loadContentBanks(): Promise<ContentBanks>;
  onBanksRefresh?(listener: (banks: ContentBanks) => void): () => void;

  status(): Promise<PackInfo[]>;
  choosePack(): Promise<PackInfo | null>;
}
declare global {
  interface Window {
    study408?: Bridge;
  }
}
export function realBridge(): Bridge {
  if (!window.study408) throw Error("Desktop bridge unavailable");
  return window.study408;
}
export function mockBridge(
  sample: PackInfo = { packId: "sample", release: 1 },
): Bridge {
  let active: PackInfo[] = [];
  return {
    async detectToolchains() {
      return [];
    },
    async runCode() {
      return {
        ok: false,
        phase: "error",
        stdout: "",
        stderr: "请在桌面端运行代码",
        exitCode: null,
        durationMs: 0,
        compilerUsed: "",
        diagnostics: [],
      };
    },
    async loadContentBanks() {
      return {
        questions: [],
        bankFiles: [],
        gapInventory: null,
        conflicts: [],
      };
    },
    async status() {
      return structuredClone(active);
    },
    async choosePack() {
      active = [sample];
      return { ...sample };
    },
  };
}

export interface TraceResult {frames:{line:number;fn:string;vars:Record<string,string>}[];limited:boolean;exit:number|null;output:string}
