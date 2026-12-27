import { HandPicker, HandPrompt, useHandwriting } from "./HandPractice";
import { CodeReplay, traceLine } from "./CodeReplay";
import { PaneDivider, SolutionReader } from "./SolutionReader";
import type { TraceResult } from "../types/uiBridge";
import { ExamRoom } from "./ExamRoom";
import { dijkstraC } from "../data/dijkstraC";
import {
  guide,
  exercises,
  units,
  groups,
  words,
  lessonNumber,
  CODE_TEMPLATES,
} from "../data/curriculum";
import { teaching } from "../data/teachingCompletion";
import { closeBrackets } from "@codemirror/autocomplete";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { EditorState, Compartment } from "@codemirror/state";
import { EditorView, keymap } from "@codemirror/view";
import { basicSetup } from "codemirror";
import { cpp } from "@codemirror/lang-cpp";
import { syntaxHighlighting } from "@codemirror/language";
import { classHighlighter } from "@lezer/highlight";
import { oneDark } from "@codemirror/theme-one-dark";
import { setDiagnostics, type Diagnostic } from "@codemirror/lint";
import {
  ArrowRight, BookOpen, CheckCheck, ChevronDown, Ellipsis, FileText,
  GraduationCap, LibraryBig, Lightbulb, Maximize2, Minimize2, PanelsTopLeft,
  PencilLine, RotateCcw, SquarePlay,
  AlertCircle,
  CheckCircle2,
  Code2,
  FilePlus2,
  Play,
  Terminal,
  TestTube2,
  X,
  XCircle,
} from "lucide-react";
import { type CodeWorkspaceFile } from "../data/codeTemplates";
import type {
  CodeLanguage,
  CodeRunResult,
  CompilerDiagnostic,
  ToolchainInfo,
} from "../types/uiBridge";

import "./studio.css";

interface CodeStudioViewProps {
  appTheme: "light" | "dark";
  initialFileId?: string | null;
  onOpenLesson?: (lessonId: string) => void;
}

function buildScratchStub(file: CodeWorkspaceFile): string {
  const lines = file.code.replace(/\r/g, "").split("\n");
  const headerLines: string[] = [];
  let inStruct = false;
  for (const line of lines) {
    const t = line.trim();
    if (
      t.startsWith("#include") ||
      t.startsWith("#define") ||
      t.startsWith("using namespace")
    ) {
      headerLines.push(line);
      continue;
    }
    if (t.startsWith("typedef struct") || t.startsWith("struct ")) {
      inStruct = true;
      headerLines.push(line);
      if (t.includes("}") && t.endsWith(";")) inStruct = false;
      continue;
    }
    if (inStruct) {
      headerLines.push(line);
      if (t.includes("}") && t.endsWith(";")) inStruct = false;
      continue;
    }
    if (/^(int|void|Node\s*\*|BTree|bool|double|long\s+long)\s+\w+\s*\([^;]*\)\s*\{/.test(t) && !t.startsWith("int main")) {
      headerLines.push(line.replace(/\{.*$/, "{"));
      headerLines.push("    // 在此从零编写核心实现");
      headerLines.push("}");
      headerLines.push("");
    }
  }
  const hasMainSig = lines.find((l) => /^\s*int\s+main\s*\(/.test(l));
  const mainHead = hasMainSig
    ? hasMainSig.replace(/\{.*$/, "{")
    : file.language === "cpp"
      ? "int main() {"
      : "int main(void) {";
  return [
    ...headerLines,
    "",
    `/* 【从零手写模式】${file.filename}`,
    ` * 要求：${file.description.replace(/\*\//g, "")}`,
    ` * 样例输入：${file.defaultStdin.replace(/\n/g, " / ") || "(无)"}`,
    ` * 说明：交卷评测通过前不展示参考实现；可随时点击「评测」检验边界与极端输入。`,
    " */",
    mainHead,
    "    // 在此从零编写你的完整解答",
    "    return 0;",
    "}",
    "",
  ].join("\n");
}

interface JudgeCaseResult {
  name: string;
  passed: boolean;
  expected: string;
  actual: string;
  durationMs: number;
  error?: string;
  input?: string;
}

const LANG_LABEL = { c: "C", cpp: "C++" };
const LANG_EXT = { c: ".c", cpp: ".cpp" };
function normalizeOut(text: string): string {
  return text
    .replace(/\r\n/g, "\n")
    .split("\n")
    .map((line) => line.trimEnd())
    .join("\n")
    .trim();
}

export function CodeStudioView({
  appTheme,
  initialFileId,
  onOpenLesson,
}: CodeStudioViewProps) {
  const [exam, setExam] = useState(false);
  const [doneScratch, setDoneScratch] = useState<string[]>(() => {
    try {
      const data = JSON.parse(localStorage.getItem("408.done.scratch") || "[]");
      return Array.isArray(data) ? data.filter((x) => typeof x === "string") : [];
    } catch {
      return [];
    }
  });
  const [scratchDrafts, setScratchDrafts] = useState<Record<string, string>>(() => {
    try {
      const raw = JSON.parse(localStorage.getItem("408.scratch.drafts") || "{}");
      return raw && typeof raw === "object" ? raw : {};
    } catch {
      return {};
    }
  });
  const [help, setHelp] = useState(() => {
    try {
      return localStorage.getItem("408.help") !== "off";
    } catch {
      return true;
    }
  });
  const [done, setDone] = useState<string[]>(() => {
    try {
      const data = JSON.parse(localStorage.getItem("408.done") || "[]");
      return exercises
        .filter((t) => Array.isArray(data) && data.includes(t.id))
        .map((t) => t.id);
    } catch {
      return [];
    }
  });
  const [storageError, setStorageError] = useState(false);
  useEffect(() => {
    try {
      localStorage.setItem("408.done", JSON.stringify(done));
      localStorage.setItem("408.done.scratch", JSON.stringify(doneScratch));
      localStorage.setItem("408.scratch.drafts", JSON.stringify(scratchDrafts));
      localStorage.setItem("408.help", help ? "on" : "off");
    } catch {
      setStorageError(true);
    }
  }, [done, doneScratch, scratchDrafts, help]);
  const [first] = useState(() => {
    let id = initialFileId;
    try {
      id = id || localStorage.getItem("408.last");
    } catch {}
    return exercises.find((f) => f.id === id)?.id || CODE_TEMPLATES[0].id;
  });
  const completion = useRef(new Compartment());
  const [files, setFiles] = useState<CodeWorkspaceFile[]>(() =>
    exercises.map((f) => ({ ...f })),
  );
  const [openTabIds, setOpenTabIds] = useState<string[]>([first]);
  const [activeFileId, setActiveFileId] = useState<string>(first);
  const [dirtyIds, setDirtyIds] = useState<Record<string, boolean>>({});
  const [stdinText, setStdinText] = useState<string>(
    CODE_TEMPLATES[0].defaultStdin,
  );
  const [demo, setDemo] = useState<TraceResult | string | null>(null);
  const generation = useRef(0);
  const [tracing, setTracing] = useState(false);
  const [editorTheme, setEditorTheme] = useState<"dark" | "light">(appTheme);
  const [showSolution, setShowSolution] = useState(false);
  const [fontSize, setFontSize] = useState<number>(15);
  const [folded, setFolded] = useState(false);
  const [bottomTab, selectTab] = useState<
    "terminal" | "problems" | "judge" | "stdin"
  >("terminal");
  const setBottomTab = useCallback((tab: typeof bottomTab) => {
    selectTab(tab);
    setFolded(false);
  }, []);
  const [toolchains, setToolchains] = useState<ToolchainInfo[]>([]);
  const [running, setRunning] = useState(false);
  const [judging, setJudging] = useState(false);
  const [lastResult, setLastResult] = useState<CodeRunResult | null>(null);
  const [judgedWithHelp, setJudgedWithHelp] = useState(false);
  const [judgeResults, setJudgeResults] = useState<JudgeCaseResult[]>([]);
  const [showProblemCard, setShowProblemCard] = useState(true);
  const [paneWidth, setPaneWidth] = useState(40);
  const readingRef = useRef<HTMLDivElement | null>(null);

  const editorHostRef = useRef<HTMLDivElement | null>(null);
  const viewRef = useRef<EditorView | null>(null);
  const langComp = useRef(new Compartment());
  const themeComp = useRef(new Compartment());
  const fontComp = useRef(new Compartment());
  const runHandlerRef = useRef<() => void>(() => {});

  const activeFile = useMemo(
    () => files.find((f) => f.id === activeFileId) ?? files[0],
    [files, activeFileId],
  );

  const hand = useHandwriting(activeFile.id, activeFile.language);
  const { task, mode: codingMode, language } = hand;
  const testCases = task?.cases ?? activeFile.testCases;
  const inputKey = task ? "hand:" + task.id : activeFile.id;
  const defaultInput = task ? task.cases[0].stdin : activeFile.defaultStdin;
  const displayedCode = useMemo(() => {
    if (task) return hand.code;
    if (codingMode === "scratch") {
      return scratchDrafts[activeFile.id] ?? buildScratchStub(activeFile);
    }
    return activeFile.code;
  }, [codingMode, scratchDrafts, activeFile, task, hand.code]);
  const runSource = task ? hand.source : displayedCode;

  // Sync external deep link (e.g. clicking "在代码编译器中手写运行" from a 408 question)
  useEffect(() => {
    if (!initialFileId) return;
    const target = files.find((f) => f.id === initialFileId);
    if (!target) return;
    setActiveFileId(target.id);
    setOpenTabIds((prev) =>
      prev.includes(target.id) ? prev : [...prev, target.id],
    );
    setLastResult(null);
    setShowSolution(false);
    setJudgeResults([]);
  }, [initialFileId]);

  // Detect real local GCC / G++ toolchains from Codex Electron IPC
  useEffect(() => {
    if (!window.study408?.detectToolchains) return;
    window.study408
      .detectToolchains()
      .then((list) => setToolchains(list))
      .catch(() => {});
  }, []);

  const openFile = (fileId: string) => {
    if (activeFileId === fileId) return;
    const target = files.find((f) => f.id === fileId);
    if (!target) return;
    setActiveFileId(target.id);
    // One tab per unit. Each exercise keeps its own source and input.
    setOpenTabIds((prev) => {
      const n = lessonNumber(target.id);
      const index = prev.findIndex(
        (id) => id === target.id || (n && lessonNumber(id) === n),
      );
      return index < 0
        ? [...prev, target.id]
        : prev.map((id, i) => (i === index ? target.id : id));
    });
    setJudgeResults([]);
  };

  function openHand(id: string) {
    closeDemo();
    setShowProblemCard(true);
    setShowSolution(false);
    hand.selectMode(id, "hand");
    openFile(id);
  }

  const closeTab = (fileId: string) => {
    if (openTabIds.length <= 1) return;
    const nextTabs = openTabIds.filter((id) => id !== fileId);
    setOpenTabIds(nextTabs);
    if (activeFileId === fileId) {
      setActiveFileId(nextTabs[nextTabs.length - 1]);
    }
  };

  const createCustomFile = () => {
    const num = files.filter((f) => f.folder === "自定义练习").length + 1;
    const id = `custom-${Date.now()}`;
    const newFile: CodeWorkspaceFile = {
      id,
      filename: `my_ds_practice_${num}.c`,
      folder: "自定义练习",
      language: "c",
      description:
        "自由编写并编译运行你的数据结构与算法练习代码（支持 C / C++ 随时切换）。",
      complexityTarget: "自定义实验",
      kidHint:
        "试试自己写一个链表反转或栈括号匹配，按 Ctrl+Enter 立刻用本机 GCC 真编译运行！",
      defaultStdin: "",
      code: `#include <stdio.h>

int main(void) {
    printf("Hello 408 数据结构编译器!\\n");
    return 0;
}
`,
      testCases: [],
    };
    setFiles((prev) => [...prev, newFile]);
    setOpenTabIds((prev) => [...prev, id]);
    setActiveFileId(id);
    setStdinText("");
  };

  const syncing = useRef(false);
  const updateActiveCode = useCallback(
    (nextCode: string) => {
      if (task) {
        hand.edit({ code: nextCode });
        setJudgeResults([]);
        setLastResult(null);
        return;
      }
      if (codingMode === "scratch") {
        setScratchDrafts((prev) => ({ ...prev, [activeFile.id]: nextCode }));
        setDirtyIds((prev) => ({ ...prev, [activeFile.id]: true }));
        return;
      }
      setFiles((prev) =>
        prev.map((f) =>
          f.id === activeFile.id ? { ...f, code: nextCode } : f,
        ),
      );
      setDirtyIds((prev) => ({ ...prev, [activeFile.id]: true }));
    },
    [activeFile.id, codingMode, language],
  );

  const graphDrafts = useRef<Partial<Record<CodeLanguage, string>>>({});
  const updateActiveLanguage = (lang: CodeLanguage) => {
    if (activeFile.id === "ds-dijkstra-cpp")
      graphDrafts.current[activeFile.language] = activeFile.code;
    setLastResult(null);
    setShowSolution(false);
    setBottomTab("terminal");
    setJudgeResults([]);
    applyDiagnosticsToEditor([]);
    setFiles((prev) =>
      prev.map((f) => {
        if (f.id !== activeFile.id) return f;
        const base = f.filename.replace(/\.(c|cpp)$/i, "");
        const code =
          f.id === "ds-dijkstra-cpp"
            ? (graphDrafts.current[lang] ??
              (lang === "c"
                ? dijkstraC
                : CODE_TEMPLATES.find((t) => t.id === f.id)!.code))
            : f.code;
        return {
          ...f,
          code,
          language: lang,
          filename: `${base}${LANG_EXT[lang]}`,
        };
      }),
    );
  };

  function loadInput(v: string) {
    setStdinText(v);
    setInputs((p) => ({ ...p, [inputKey]: v }));
    setBottomTab("stdin");
  }

  function restartHand() {
    if (!hand.restart()) return;
    setInputs((p) => ({ ...p, [inputKey]: defaultInput }));
    setStdinText(defaultInput);
    setBottomTab("terminal");
    setLastResult(null);
    setShowSolution(false);
    setJudgeResults([]);
  }

  const resetActiveTemplate = () => {
    const orig = exercises.find((t) => t.id === activeFile.id);
    if (!orig) return;
    if (orig.id === "ds-dijkstra-cpp") graphDrafts.current = {};
    setFiles((prev) =>
      prev.map((f) => (f.id === activeFile.id ? { ...orig } : f)),
    );
    setStdinText(orig.defaultStdin);
    setInputs((p) => ({ ...p, [orig.id]: orig.defaultStdin }));
    setDirtyIds((prev) => ({ ...prev, [activeFile.id]: false }));
    setLastResult(null);
    setShowSolution(false);
    setJudgeResults([]);
  };

  // Push GCC/G++ diagnostics straight into CodeMirror inline squiggles
  const applyDiagnosticsToEditor = useCallback(
    (diags: CompilerDiagnostic[]) => {
      const view = viewRef.current;
      if (!view) return;
      const doc = view.state.doc;
      const cmDiags: Diagnostic[] = diags
        .filter((d) => d.line >= 1 && d.line <= doc.lines)
        .map((d) => {
          const lineInfo = doc.line(d.line);
          const from = Math.min(
            lineInfo.from + Math.max(0, d.col - 1),
            lineInfo.to,
          );
          const to = Math.min(Math.max(from + 1, lineInfo.to), doc.length);
          return {
            from,
            to,
            severity: d.severity,
            message: d.message,
          };
        });
      view.dispatch(setDiagnostics(view.state, cmDiags));
    },
    [],
  );

  const jumpToDiagnostic = (diag: CompilerDiagnostic) => {
    const view = viewRef.current;
    if (!view) return;
    const lineNum = Math.max(1, Math.min(diag.line, view.state.doc.lines));
    const line = view.state.doc.line(lineNum);
    const pos = Math.min(line.from + Math.max(0, diag.col - 1), line.to);
    view.dispatch({
      selection: { anchor: pos },
      scrollIntoView: true,
    });
    view.focus();
  };

  const handleRun = useCallback(async () => {
    if (running || judging || hand.empty) return;
    closeDemo();
    const runView = viewRef.current;
    setRunning(true);
    setBottomTab("terminal");
    applyDiagnosticsToEditor([]);

    if (!window.study408?.runCode) {
      setLastResult({
        ok: false,
        phase: "error",
        stdout: "",
        stderr:
          "当前在纯浏览器预览模式，无法直接调用本机 GCC。请在 D:\\kaoyan-408-app\\desktop 中通过 Electron 桌面端运行以启用真实本机 C/C++ 编译器。",
        exitCode: -1,
        durationMs: 0,
        compilerUsed: "mock-browser",
        diagnostics: [],
      });
      setRunning(false);
      return;
    }

    try {
      const res = await window.study408.runCode({
        language,
        code: runSource,
        stdin: stdinText,
        timeoutMs: 5000,
      });
      if (viewRef.current !== runView || runView?.state.doc.toString() !== displayedCode) return;
      setLastResult(res);
      if (codingMode === "guided") setShowSolution(true);
      applyDiagnosticsToEditor(res.diagnostics ?? []);
      if (!res.ok && res.diagnostics && res.diagnostics.length > 0) {
        setBottomTab("problems");
      }
    } catch (err) {
      if (viewRef.current !== runView) return;
      setLastResult({
        ok: false,
        phase: "error",
        stdout: "",
        stderr: err instanceof Error ? err.message : String(err),
        exitCode: -1,
        durationMs: 0,
        compilerUsed: language,
        diagnostics: [],
      });
    } finally {
      setRunning(false);
    }
  }, [
    running,
    judging,
    language,
    codingMode,
    hand.empty,
    runSource,
    displayedCode,
    stdinText,
    applyDiagnosticsToEditor,
  ]);

  runHandlerRef.current = handleRun;

  const handleRunJudge = async () => {
    if (judging || running || hand.empty || testCases.length === 0) return;
    closeDemo();
    setJudging(true);
    setJudgedWithHelp(!!hand.attempt?.consulted);
    setBottomTab("judge");
    setJudgeResults([]);
    applyDiagnosticsToEditor([]);

    if (!window.study408?.runCode) {
      setJudgeResults([
        {
          name: "需要 Electron 桌面环境",
          passed: false,
          expected: "Electron IPC runCode",
          actual: "浏览器预览无本地编译器权限",
          durationMs: 0,
        },
      ]);
      setJudging(false);
      return;
    }

    const judgeView = viewRef.current;
    const isCurrentSubmission = () =>
      viewRef.current === judgeView && judgeView?.state.doc.toString() === displayedCode;
    const results: JudgeCaseResult[] = [];
    for (const tc of testCases) {
      if (!isCurrentSubmission()) break;
      try {
        const res = await window.study408.runCode({
          language,
          code: runSource,
          stdin: tc.stdin,
          timeoutMs: 5000,
        });
        if (!res.ok) {
          if (isCurrentSubmission())
            applyDiagnosticsToEditor(res.diagnostics ?? []);
          results.push({
            name: tc.name,
            input: tc.stdin,
            passed: false,
            expected: normalizeOut(tc.expectedStdout),
            actual: normalizeOut(res.stdout),
            durationMs: res.durationMs,
            error: res.stderr || `退出码 ${res.exitCode}`,
          });
          if (res.phase === "compile" || res.phase === "timeout") break;
        } else {
          const act = normalizeOut(res.stdout);
          const exp = normalizeOut(tc.expectedStdout);
          results.push({
            name: tc.name,
            input: tc.stdin,
            passed: act === exp,
            expected: exp,
            actual: act,
            durationMs: res.durationMs,
          });
        }
      } catch (err) {
        results.push({
          name: tc.name,
          input: tc.stdin,
          passed: false,
          expected: normalizeOut(tc.expectedStdout),
          actual: "",
          durationMs: 0,
          error: err instanceof Error ? err.message : String(err),
        });
      }
    }

    const current = isCurrentSubmission();
    if (
      current &&
      results.length === testCases.length &&
      results.every((r) => r.passed)
    ) {
      setDone((prev) =>
        prev.includes(activeFile.id) ? prev : [...prev, activeFile.id],
      );
      if (task) hand.complete();
      if (codingMode === "scratch" || (task && !hand.attempt?.consulted)) {
        setDoneScratch((prev) =>
          prev.includes(activeFile.id) ? prev : [...prev, activeFile.id],
        );
      }
    }
    if (current) setJudgeResults(results);
    setJudging(false);
  };

  // Mount CodeMirror 6 instance once and re-sync when switching files/lang/theme/font
  useEffect(() => {
    if (!editorHostRef.current) return;

    const runKeymap = keymap.of([
      {
        key: "Mod-Enter",
        run: () => {
          runHandlerRef.current();
          return true;
        },
      },
      {
        key: "F5",
        run: () => {
          runHandlerRef.current();
          return true;
        },
      },
    ]);

    const state = EditorState.create({
      doc: displayedCode,
      selection: task && displayedCode === task.starter
        ? { anchor: displayedCode.lastIndexOf("\n}") } : undefined,
      extensions: [
        completion.current.of(teaching(help, language === "cpp")),
        traceLine.of([]),
        basicSetup,
        closeBrackets(),
        EditorView.lineWrapping,
        runKeymap,
        langComp.current.of(cpp()),
        themeComp.current.of(editorTheme === "dark" ? oneDark : syntaxHighlighting(classHighlighter)),
        fontComp.current.of(
          EditorView.theme({
            "&": { height: "100%", fontSize: `${fontSize}px` },
            ".cm-scroller": {
              fontFamily: "var(--font-mono)",
              lineHeight: "1.6",
            },
          }),
        ),
        EditorView.updateListener.of((update) => {
          if (update.docChanged && !syncing.current) {
            updateActiveCode(update.state.doc.toString());
          }
        }),
      ],
    });

    const view = new EditorView({
      state,
      parent: editorHostRef.current,
    });
    viewRef.current = view;

    return () => {
      view.destroy();
      viewRef.current = null;
    };
    // Re-create cleanly on activeFile.id or codingMode switch so undo history stays isolated
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeFile.id, codingMode, hand.session, task ? language : null]);

  // Keep editor synced if template reset button replaced displayedCode externally
  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    const currentDoc = view.state.doc.toString();
    if (currentDoc !== displayedCode) {
      syncing.current = true;
      view.dispatch({
        changes: { from: 0, to: currentDoc.length, insert: displayedCode },
      });
      syncing.current = false;
    }
  }, [displayedCode]);

  useEffect(() => {
    viewRef.current?.dispatch({
      effects: langComp.current.reconfigure(cpp()),
    });
  }, [activeFile.language]);

  useEffect(() => {
    viewRef.current?.dispatch({
      effects: themeComp.current.reconfigure(
        editorTheme === "dark" ? oneDark : syntaxHighlighting(classHighlighter),
      ),
    });
  }, [editorTheme]);

  useEffect(() => {
    viewRef.current?.dispatch({
      effects: fontComp.current.reconfigure(
        EditorView.theme({
          "&": { height: "100%", fontSize: `${fontSize}px` },
          ".cm-scroller": { fontFamily: "var(--font-mono)", lineHeight: "1.6" },
        }),
      ),
    });
  }, [fontSize]);

  useEffect(() => setEditorTheme(appTheme), [appTheme]);

  const activeToolchain = toolchains.find(
    (t) => t.language === language,
  );
  const groupedFolders = groups;
  const number = lessonNumber(activeFile.id);
  const unit = units[number - 1] || [];
  const pos = unit.findIndex((t) => t.id === activeFile.id);
  const orig = unit[pos];
  const completed = (n: number) =>
    units[n - 1]?.filter((f) => done.includes(f.id)).length || 0;
  const next = unit[pos + 1] || CODE_TEMPLATES[number];
  const [inputs, setInputs] = useState<Record<string, string>>({});
  const closeDemo = () => {
    generation.current++;
    setDemo(null);
  };
  useEffect(() => {
    closeDemo();
  }, [activeFile.id, activeFile.code, language, codingMode, stdinText, exam]);
  async function simulate() {
    if (demo !== null) {
      closeDemo();
      return;
    }
    if (!window.study408?.traceCode) {
      setDemo("请重新启动桌面版，演示需要本地 GCC 与 GDB。");
      return;
    }
    const token = ++generation.current;
    setTracing(true);
    setDemo("正在编译并记录执行步骤…");
    try {
      const result = await window.study408.traceCode({
        language,
        code: activeFile.code,
        stdin: stdinText,
      });
      if (token === generation.current) setDemo(result);
    } catch (e) {
      if (token === generation.current) setDemo("未能生成演示。" + String(e));
    } finally {
      setTracing(false);
    }
  }
  useEffect(() => {
    if (number)
      try {
        localStorage.setItem("408.last", activeFile.id);
      } catch {
        setStorageError(true);
      }
  }, [activeFile.id, number]);
  useEffect(() => {
    viewRef.current?.dispatch({
      effects: completion.current.reconfigure(
        teaching(help, language === "cpp"),
      ),
    });
  }, [language, help]);

  const [step, setStep] = useState(0);
  const [answer, setAnswer] = useState("");
  const lesson = guide[activeFile.id];
  // Close the previous lesson before the next prompt can paint its solution.
  useLayoutEffect(() => {
    setStep(0);
    setAnswer("");
    setBottomTab("terminal");
    setLastResult(null);
    setShowSolution(false);
    setJudgeResults([]);
    setStdinText(inputs[inputKey] ?? defaultInput);
  }, [activeFile.id, codingMode, language]);
  function go(i: number) {
    setStep(i);
    if (i === 2) setBottomTab(activeFile.defaultStdin ? "stdin" : "terminal");
    const v = viewRef.current;
    if (i === 1 && v && lesson) {
      const code = v.state.doc.toString();
      const pos = code.indexOf(
        lesson[4],
        Math.max(0, code.indexOf("// 关键一步")),
      );
      if (pos >= 0) {
        const line = v.state.doc.lineAt(pos);
        v.dispatch({
          selection: { anchor: line.from, head: line.to },
          effects: EditorView.scrollIntoView(pos, { y: "center" }),
        });
        v.focus();
      }
    }
  }
  const diagCount = lastResult?.diagnostics?.length ?? 0;
  const reading = showProblemCard && demo === null;
  const courseName = guide[unit[0]?.id]?.[0] ?? activeFile.filename;
  const topicLabel = task
    ? ({ "cn-u01": "计算机网络", "co-u03": "计算机组成原理",
         "os-u14": "操作系统", "os-u15": "操作系统" } as Record<string, string>)[task.id] ?? task.group
    : activeFile.folder.split(" · ").at(-1);

  useLayoutEffect(() => {
    readingRef.current?.scrollTo(0, 0);
  }, [showSolution, inputKey]);
  useEffect(() => {
    function closeOthers(event: Event) {
      for (const el of document.querySelectorAll<HTMLDetailsElement>(".studio-menu[open]")) {
        if (!(event.target instanceof Node && el.contains(event.target))) el.open = false;
      }
    }
    function onKey(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      const menu = document.querySelector<HTMLDetailsElement>(".studio-menu[open]");
      if (menu) {
        menu.open = false;
        menu.querySelector("summary")?.focus();
      } else if (!showProblemCard) setShowProblemCard(true);
      else setShowSolution(false);
    }
    document.addEventListener("pointerdown", closeOthers);
    document.addEventListener("focusin", closeOthers);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", closeOthers);
      document.removeEventListener("focusin", closeOthers);
      document.removeEventListener("keydown", onKey);
    };
  }, [showProblemCard]);

  return (
    <>
      {exam && (
        <ExamRoom
          dark={appTheme === "dark"}
          openLab={onOpenLesson}
          exit={(id) => {
            setExam(false);
            if (id) openFile(id);
          }}
        />
      )}
      <div className="ide-shell studio" style={exam ? { display: "none" } : undefined}
        data-mode={codingMode} data-reading={reading}>
        <div className="ide-main">
          <header className="ide-topbar unit-bar">
            <label className="studio-choice course-choice" title={courseName}>
              <LibraryBig size={17} />
              <span>{number ? `第 ${number} 单元` : "自由练习"}</span>
              <b>{courseName}</b>
              <ChevronDown size={14} />
              <select
                className="practice-picker"
                aria-label="选择练习"
                value={unit[0]?.id ?? activeFile.id}
                onChange={(e) => openFile(e.target.value)}
              >
                {groupedFolders.map((folder) => (
                  <optgroup label={folder} key={folder}>
                    {files
                      .filter((f) => f.folder === folder && !f.id.includes("::"))
                      .map((f) => (
                        <option key={f.id} value={f.id}>
                          {completed(lessonNumber(f.id)) === 5 ? "✓ " : ""}
                          {lessonNumber(f.id) ? lessonNumber(f.id) + " · " : ""}
                          {f.linkedQuestionId ? f.id.slice(0, 4) + " · " : ""}
                          {guide[f.id]?.[0] ?? f.filename}
                          {completed(lessonNumber(f.id)) > 0
                            ? "　" + completed(lessonNumber(f.id)) + "/5"
                            : ""}
                          {dirtyIds[f.id] ? " •" : ""}
                        </option>
                      ))}
                  </optgroup>
                ))}
              </select>
            </label>
            {lesson && (
              <div className="unit-switch">
                <div className="unit-nums" role="group" aria-label="单元练习">
                  {unit.map((f, i) => (
                    <button
                      key={f.id}
                      title={guide[f.id][0]}
                      aria-label={
                        "第 " +
                        (i + 1) +
                        " 题 " +
                        guide[f.id][0] +
                        (done.includes(f.id) ? " 已通过" : "")
                      }
                      aria-pressed={i === pos}
                      disabled={running || judging}
                      onClick={() => openFile(f.id)}
                    >
                      {i + 1}
                      {done.includes(f.id) && <sup>✓</sup>}
                    </button>
                  ))}
                </div>
                <small title="本单元已完成">{completed(number)}/5</small>
              </div>
            )}
            <div className="studio-tools">
              {demo !== null &&
                <button type="button" className="unit-demo" onClick={closeDemo}>
                  <X size={15} /> 退出演示
                </button>}
              <details className="practice-open studio-menu">
                <summary aria-label="已打开的练习" title="已打开的练习"><PanelsTopLeft size={17}/></summary>
                <div>
                  <strong>已打开的练习</strong>
                  {openTabIds.map((id) => {
                    const f = files.find((item) => item.id === id);
                    if (!f) return null;
                    return (
                      <div className="studio-file" key={id}>
                        <button onClick={(e) => {
                          openFile(id);
                          e.currentTarget.closest("details")!.open = false;
                        }} aria-current={id === activeFile.id}>
                          <Code2 size={14} />
                          <span>{guide[id]?.[0] ?? f.filename}</span>
                          {dirtyIds[id] && <i className="ide-dirty-dot" title="已修改" />}
                        </button>
                        {openTabIds.length > 1 &&
                          <button aria-label={`关闭 ${f.filename}`} onClick={() => closeTab(id)}><X size={14} /></button>}
                      </div>
                    );
                  })}
                </div>
              </details>
              <button className="tool-icon" title="新建练习" aria-label="新建练习" onClick={createCustomFile}>
                <FilePlus2 size={16} />
              </button>
              <label className="studio-choice hand-choice" data-active={!!task}>
                <PencilLine size={15} /><span>常考手写</span><ChevronDown size={13} />
                <HandPicker records={hand.records} open={openHand} disabled={judging || running} />
              </label>
              <button className="ex-entry" onClick={() => setExam(true)}>
                <GraduationCap size={17} /> <span>考试</span><b>125+</b>
              </button>
            </div>
          </header>

          {(hand.saveError || storageError) && <div role="alert">本地存储不可用，请复制保存代码和笔记。</div>}
          <div className="study-desk" style={{ gridTemplateColumns: reading
              ? `minmax(300px, min(${paneWidth}%, 100% - 390px)) 12px minmax(0, 1fr)`
              : "minmax(0, 1fr)" }}>
            <aside className="study-page" hidden={!reading} aria-label="学习材料">
              <div className="pane-bar page-tools">
                <div className="reading-modes" role="group" aria-label="阅读内容">
                  <button aria-pressed={!showSolution} onClick={() => setShowSolution(false)}>
                    <FileText size={15} /> 题目
                  </button>
                  <button className={task ? "hand-answer" : undefined}
                    aria-pressed={showSolution}
                    title={task ? "查看后本轮计为参考练习，保留手写稿" : "查看原理和逐行注释"}
                    disabled={!!task && !showSolution && (judging || running)}
                    onClick={() => {
                      if (task && !showSolution) hand.consult();
                      setShowSolution(true);
                    }}>
                    <Lightbulb size={16} /> {task ? "参考解" : "代码解析"}
                  </button>
                </div>
                {task ? (
                  <button className="open-lesson" disabled={running || judging} onClick={() => {
                    hand.consult();
                    hand.selectMode(activeFile.id, "guided");
                  }} title="查看示例和演示，本轮将计为参考练习">
                    <BookOpen size={15} /> 看原课
                  </button>
                ) : (
                  <button className="enter-writing" disabled={judging || running}
                    onClick={() => {
                      if (hand.topic) return openHand(activeFile.id);
                      closeDemo();
                      hand.selectMode(activeFile.id, codingMode === "guided" ? "scratch" : "guided");
                    }}>
                    <PencilLine size={15} />
                    {hand.topic ? "返回常考手写" : codingMode === "scratch" ? "看示例" : "从零手写"}
                  </button>
                )}
              </div>
              <div className="study-scroll" key={inputKey} ref={readingRef} tabIndex={0} aria-label={showSolution ? "解题讲解" : "练习题目"}>
                <div className="lesson-heading">
                  <div className="lesson-context">
                    <span>{topicLabel}</span>
                    {task && (hand.attempt?.consulted ? (
                      <span className="practice-type hand-assist" title="本轮已查看讲解，选择重新手写后可再独立评测">参考练习</span>
                    ) : <span className="practice-type">独立手写</span>)}
                    {done.includes(activeFile.id) && <span className="lesson-passed"><CheckCircle2 size={14} /> 已通过</span>}
                  </div>
                  <h2>{task?.title ?? lesson?.[0] ?? activeFile.filename}</h2>
                </div>
                {showSolution ? (
                  <SolutionReader
                    isHand={!!task}
                    source={task?.solution ?? displayedCode}
                    sample={task?.id === "cn-u01" ? task.cases[0].stdin : undefined}
                    explanation={task ? task.explain : [
                      lesson?.[5] || activeFile.description,
                      lesson?.[2] ? `默认输入预期结果为 ${lesson[2]}。` : "",
                      activeFile.complexityTarget,
                    ].filter(Boolean).join(" ")}
                  />
                ) : task ? (
                  <HandPrompt task={task} hand={hand} onSample={loadInput} />
                ) : lesson ? (
                  <section className="learn-strip">
                    <div className="learn-steps">
                      <span
                        className="guide-progress" title={activeFile.folder}
                      >
                        累计{" "}
                        {done.length}/{exercises.length} 题 · 独立手写{" "}
                        {doneScratch.length}/{exercises.length}
                      </span>
                      {["先猜一猜", "看关键行", "动手验证"].map((label, i) => (
                        <button
                          key={label}
                          aria-pressed={step === i}
                          onClick={() => go(i)}
                        >
                          {i + 1}　{label}
                        </button>
                      ))}

                      <details>
                        <summary>题目要求</summary>
                        <div>
                          {activeFile.description}
                          <br />
                          {activeFile.id === "ds-dijkstra-cpp" &&
                          activeFile.language === "c"
                            ? "邻接矩阵 · 时间 O(V²)，空间 O(V²)"
                            : activeFile.complexityTarget}
                        </div>
                      </details>
                    </div>
                    <div className="learn-task">
                      <strong>
                        {step === 0
                          ? lesson[1]
                          : step === 1
                            ? lesson[5]
                            : lesson[6]}
                      </strong>
                      {step === 0 ? (
                        <div className="choices">
                          {(lesson[0].length % 2
                            ? [lesson[2], lesson[3]]
                            : [lesson[3], lesson[2]]
                          ).map((choice) => (
                            <button
                              key={choice}
                              aria-pressed={answer === choice}
                              onClick={() => setAnswer(choice)}
                            >
                              {choice}
                            </button>
                          ))}
                        </div>
                      ) : step === 1 ? (
                        <button className="chrome-btn" onClick={() => go(2)}>
                          试一试 →
                        </button>
                      ) : (
                        <button
                          className="chrome-btn"
                          onClick={() => {
                            if ((pos > 0 || activeFile.id === "ds-kmp-nextval") && activeFile.testCases[1]) {
                              const v = activeFile.testCases[1].stdin;
                              setStdinText(v);
                              setInputs((p) => ({ ...p, [activeFile.id]: v }));
                            }
                            setBottomTab(
                              activeFile.defaultStdin ? "stdin" : "terminal",
                            );
                          }}
                        >
                          {pos > 0 || activeFile.id === "ds-kmp-nextval"
                            ? "填入对比样例"
                            : activeFile.defaultStdin
                              ? "修改输入"
                              : "查看输出"}
                        </button>
                      )}
                    </div>
                    {step === 0 && answer && (
                      <div role="status" className="learn-note">
                        {answer === lesson[2] ? "答对了！" : "再想一想。"}{" "}
                        {lesson[5]}{" "}
                        <button onClick={() => go(1)}>定位关键行 →</button>
                      </div>
                    )}
                    {step === 2 && (
                      <div className="learn-note">
                        {help ? (
                          <>
                            空行输入 <code>{words[activeFile.id]}</code>，按 Enter
                            补齐，Tab 跳到下一处。试写后撤销，再点评测。
                          </>
                        ) : (
                          "可在 ••• 中开启教学补全。"
                        )}{" "}
                      </div>
                    )}
                    {step === 1 && !activeFile.code.includes(lesson[4]) && (
                      <div>
                        代码已改动，原来的关键行是 <code>{lesson[4]}</code>
                      </div>
                    )}
                  </section>
                ) : (
                  <p className="study-text">{activeFile.description}</p>
                )}
              </div>
              <footer className="study-foot">
                {task ? (
                  <>
                    <div className="hand-meter">
                      <span>独立通过 <b>{hand.count} / {hand.total}</b></span>
                      <progress aria-label="独立通过" value={hand.count} max={hand.total}/>
                    </div>
                    <button className="unit-next" disabled={judging || running}
                      title={hand.next.title} onClick={() => openHand(hand.next.id)}>
                      下一道手写 <ArrowRight size={15} />
                    </button>
                  </>
                ) : (
                  <>
                    <button className="unit-demo" title="使用本地调试器运行当前代码，请只演示可信代码"
                      disabled={judging || running || tracing || codingMode === "scratch"} onClick={simulate}>
                      <SquarePlay size={16} /> 演示模拟
                    </button>
                    {lesson && next &&
                      <button className="unit-next" disabled={judging || running} onClick={() => openFile(next.id)}>
                        {pos === 4 ? "下一单元" : "下一题"} <ArrowRight size={15} />
                      </button>}
                  </>
                )}
              </footer>
            </aside>
            {reading && <PaneDivider width={paneWidth} change={setPaneWidth} />}

            <section className="code-page" aria-label="编程工作区" data-editor={editorTheme}>
              <div className="pane-bar ide-actions">
                <label className="studio-choice language-choice">
                  <Code2 size={17} />
                  <span>{LANG_LABEL[language]}</span>
                  <ChevronDown size={13} />
                  <select
                    className="chrome-btn"
                    value={language}
                    onChange={(e) =>
                      task ? hand.selectLanguage(e.target.value as CodeLanguage)
                        : updateActiveLanguage(e.target.value as CodeLanguage)
                    }
                    disabled={
                      running ||
                      judging ||
                      (!task && orig?.language === "cpp" &&
                        activeFile.id !== "ds-dijkstra-cpp")
                    }
                    aria-label="编程语言"
                    title={
                      !task && orig?.language === "cpp" &&
                      activeFile.id !== "ds-dijkstra-cpp"
                        ? "本课使用 C++ 标准库"
                        : activeToolchain?.version
                    }
                  >
                    {Object.entries(LANG_LABEL).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v}
                      </option>
                    ))}
                  </select>
                </label>
                <span className="editor-hint">{task ? "只写函数，系统负责输入输出" : activeFile.filename}</span>
                <div className="edit-tools">
                  {task && <button className="tool-icon restart-hand" title="重新手写" aria-label="重新手写"
                    disabled={running || judging} onClick={restartHand}><RotateCcw size={16}/></button>}
                  <button className="tool-icon focus-code" aria-label={reading ? "专注写码" : "显示题目"}
                    title={reading ? "专注写码" : "显示题目"} onClick={() => {
                      if (demo !== null) closeDemo();
                      setShowProblemCard(!reading);
                    }}>
                    {reading ? <Maximize2 size={15} /> : <Minimize2 size={15} />}
                  </button>
                  <details className="practice-settings studio-menu">
                    <summary aria-label="更多设置"><Ellipsis size={18} /></summary>
                    <div>
                      <button
                        aria-pressed={help}
                        onClick={() => setHelp((v) => !v)}
                      >
                        教学补全 {help ? "开" : "关"}
                      </button>
                      <button
                        onClick={() => setFontSize((s) => (s >= 19 ? 13 : s + 1))}
                      >
                        字号 {fontSize}px
                      </button>
                      <button
                        onClick={() =>
                          setEditorTheme((t) => (t === "dark" ? "light" : "dark"))
                        }
                      >
                        {editorTheme === "dark" ? "浅色" : "深色"}编辑器
                      </button>
                      {hand.topic && scratchDrafts[activeFile.id] != null && codingMode !== "scratch" && (
                        <button disabled={judging || running} onClick={() => {
                          closeDemo();
                          hand.selectMode(activeFile.id, "scratch");
                        }}>打开旧手写稿</button>
                      )}
                      {lesson && codingMode === "guided" && (
                        <button
                          onClick={() => {
                            if (
                              !dirtyIds[activeFile.id] ||
                              confirm("恢复示例会覆盖本题修改，继续吗？")
                            )
                              resetActiveTemplate();
                          }}
                        >
                          恢复示例
                        </button>
                      )}
                    </div>
                  </details>
                </div>
                <div className="run-tools">
                  <button className="btn-primary" disabled={running || judging || hand.empty}
                    onClick={handleRun} title={hand.empty ? "先在函数内写下你的解答" : "Ctrl + Enter 或 F5"}>
                    <Play size={14} fill="currentColor" />
                    {running ? "运行中…" : "运行"}
                  </button>
                  {testCases.length > 0 &&
                    <button className="btn-secondary" disabled={judging || running || hand.empty}
                      title={hand.empty ? "先在函数内写下你的解答" : "评测全部用例"} onClick={handleRunJudge}>
                      <CheckCheck size={16} />
                      {judging ? "评测中…" : "评测"}
                    </button>}
                </div>
              </div>
              <div className="trace-split">
                <div className="ide-editor-host" ref={editorHostRef} />
                {demo !== null && (
                  <CodeReplay
                    data={demo}
                    editor={viewRef}
                    code={activeFile.code}
                    anchor={lesson?.[4] || ""}
                    why={dirtyIds[activeFile.id] ? "" : lesson?.[5] || ""}
                    close={closeDemo}
                  />
                )}
              </div>
              <section
                className="ide-bottom-panel" data-folded={folded} data-empty={bottomTab === "terminal" && !lastResult && !running}
                aria-label="编译器终端与自动评测"
              >
                <div className="ide-bottom-tabs">
                  <button
                    type="button"
                    className="ide-bottom-tab"
                    data-active={bottomTab === "terminal"}
                    onClick={() => setBottomTab("terminal")}
                  >
                    <Terminal size={13} /> 输出
                  </button>
                  {diagCount > 0 && (
                    <button
                      type="button"
                      className="ide-bottom-tab"
                      data-active={bottomTab === "problems"}
                      onClick={() => setBottomTab("problems")}
                    >
                      <AlertCircle size={13} /> 诊断 ({diagCount})
                    </button>
                  )}
                  {testCases.length > 0 && (
                    <button
                      type="button"
                      className="ide-bottom-tab"
                      data-active={bottomTab === "judge"}
                      onClick={() => setBottomTab("judge")}
                    >
                      <TestTube2 size={13} /> 评测 (
                      {judgeResults.filter((r) => r.passed).length}/
                      {testCases.length})
                    </button>
                  )}
                  <button
                    type="button"
                    className="ide-bottom-tab"
                    data-active={bottomTab === "stdin"}
                    onClick={() => setBottomTab("stdin")}
                  >
                    输入
                  </button>

                  <button className="console-fold tool-icon" aria-label={folded ? "展开控制台" : "收起控制台"} aria-expanded={!folded}
                    onClick={() => setFolded((v) => !v)}><ChevronDown size={15} /></button>
                  {lastResult && (
                    <div
                      className="mono"
                      style={{
                        marginLeft: "auto",
                        fontSize: 11.5,
                        color: "var(--ink-muted)",
                      }}
                    >
                      {lastResult.ok
                        ? "运行成功"
                        : lastResult.phase === "timeout"
                          ? "运行超时"
                          : "运行失败"}{" "}
                      · {lastResult.durationMs} ms
                    </div>
                  )}
                </div>

                <div className="ide-bottom-body" hidden={folded}>
                  {bottomTab === "terminal" && (
                    <div className="ide-terminal-out mono">
                      {!lastResult ? (
                        <div className="terminal-placeholder">{running ? "正在运行…" : <><kbd>Ctrl</kbd> + <kbd>Enter</kbd> 运行当前输入，点「评测」检查全部用例。</>}</div>
                      ) : (
                        <>
                          {lastResult.stdout && (
                            <pre className="ide-pre">{lastResult.stdout}</pre>
                          )}
                          {lastResult.stderr && (
                            <pre
                              className="ide-pre"
                              style={{ color: "var(--boundary-signal)" }}
                            >
                              {lastResult.stderr}
                            </pre>
                          )}
                          {!lastResult.stdout && !lastResult.stderr && (
                            <span style={{ color: "var(--ink-muted)" }}>
                              （程序正常退出，无输出）
                            </span>
                          )}
                        </>
                      )}
                    </div>
                  )}

                  {bottomTab === "problems" && (
                    <div className="ide-problems-list">
                      {diagCount === 0 ? (
                        <div style={{ color: "var(--success)", fontSize: 13 }}>
                          未发现编译错误或警告。
                        </div>
                      ) : (
                        lastResult?.diagnostics.map((d, idx) => (
                          <button
                            key={`${d.line}-${d.col}-${idx}`}
                            type="button"
                            className="ide-problem-row"
                            onClick={() => jumpToDiagnostic(d)}
                          >
                            <span
                              className="status-badge"
                              data-status={
                                d.severity === "error" ? "disputed" : "pending"
                              }
                            >
                              {d.severity === "error" ? "错误" : "警告"}
                            </span>
                            <span
                              className="mono"
                              style={{ color: "var(--ink-muted)" }}
                            >
                              行 {d.line}, 列 {d.col}
                            </span>
                            <span>{d.message}</span>
                          </button>
                        ))
                      )}
                    </div>
                  )}

                  {bottomTab === "judge" && (
                    <div className="ide-judge-list">
                      {task && judgeResults.length === testCases.length && judgeResults.every((r) => r.passed) && (
                        <div className="hand-verdict" role="status">
                          {judgedWithHelp ? "参考练习通过" : "独立手写通过"} · {testCases.length} 组用例全部通过。请自行核对时间和空间复杂度。
                        </div>
                      )}
                      {testCases.length === 0 ? (
                        <div style={{ color: "var(--ink-muted)", fontSize: 13 }}>
                          本题没有预设用例，请修改输入后运行。
                        </div>
                      ) : judgeResults.length === 0 ? (
                        <div style={{ color: "var(--ink-muted)", fontSize: 13 }}>
                          点击「评测」检查所有预设样例。
                        </div>
                      ) : (
                        judgeResults.map((r) => (
                          <div key={r.name} className="ide-judge-row">
                            {r.passed ? (
                              <CheckCircle2 size={16} color="var(--success)" />
                            ) : (
                              <XCircle size={16} color="var(--boundary-signal)" />
                            )}
                            <div style={{ flex: 1 }}>
                              <div style={{ fontWeight: 700, fontSize: 13 }}>
                                {r.name} ·{" "}
                                <span
                                  style={{
                                    color: r.passed
                                      ? "var(--success)"
                                      : "var(--boundary-signal)",
                                  }}
                                >
                                  {r.passed ? "PASS" : "FAIL"}
                                </span>
                                <span
                                  className="mono"
                                  style={{
                                    marginLeft: 8,
                                    fontSize: 11.5,
                                    color: "var(--ink-muted)",
                                  }}
                                >
                                  {r.durationMs}ms
                                </span>
                              </div>
                              {task && !r.passed && r.input && (
                                <button type="button" className="hand-retry" onClick={() => loadInput(r.input!)}>
                                  载入失败用例　{r.input.trim()}
                                </button>
                              )}
                              {!r.passed && (
                                <div
                                  className="mono"
                                  style={{
                                    fontSize: 12,
                                    marginTop: 4,
                                    color: "var(--ink-secondary)",
                                  }}
                                >
                                  {r.error ? (
                                    <span
                                      style={{ color: "var(--boundary-signal)" }}
                                    >
                                      {r.error}
                                    </span>
                                  ) : (
                                    <>
                                      期望：<code>{r.expected}</code> ｜ 实际：
                                      <code>{r.actual || "(空)"}</code>
                                    </>
                                  )}
                                </div>
                              )}
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  )}

                  {bottomTab === "stdin" && (
                    <textarea
                      className="ide-stdin-area mono" aria-label="程序输入"
                      value={stdinText}
                      onChange={(e) => {
                        const v = e.target.value;
                        setStdinText(v);
                        setInputs((p) => ({ ...p, [inputKey]: v }));
                      }}
                      placeholder="输入给程序标准输入（scanf / cin）的测试数据..."
                    />
                  )}
                </div>
              </section>
            </section>
          </div>
        </div>
      </div>
    </>
  );
}
