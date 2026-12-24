import { useMemo, useRef, useState } from 'react';
import { Play, FileCode2, Eraser, Loader2 } from 'lucide-react';

interface Props {
  questionId: string;
  /** reference C/C++ code extracted from acceptedSolutions, used as starter / fill-in */
  referenceCode: string;
  language?: 'c' | 'cpp';
}

interface Diag { line: number; col: number; severity: string; message: string }
interface RunResult {
  ok: boolean; phase: string; stdout: string; stderr: string;
  exitCode: number | null; durationMs: number; compilerUsed: string;
  diagnostics?: Diag[]; truncated?: boolean;
}

const STARTER = `#include <stdio.h>\n\n/* 在此实现题目要求的算法函数，并在 main 中自测 */\n\nint main(void) {\n    /* TODO: 调用你的函数并打印结果 */\n    return 0;\n}\n`;

export function CompositeCodeLab({ questionId, referenceCode, language = 'c' }: Props) {
  const [code, setCode] = useState<string>(STARTER);
  const [stdin, setStdin] = useState('');
  const [lang, setLang] = useState<'c' | 'cpp'>(language);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<RunResult | null>(null);
  const abortRef = useRef(false);

  const hasBridge = typeof window !== 'undefined' && Boolean(window.study408?.runCode);
  const diags = useMemo(() => result?.diagnostics ?? [], [result]);

  async function run() {
    if (!window.study408?.runCode || busy) return;
    abortRef.current = false;
    setBusy(true);
    setResult(null);
    try {
      const res = (await window.study408.runCode({ language: lang, code, stdin, timeoutMs: 6000 })) as RunResult;
      if (!abortRef.current) setResult(res);
    } catch (e) {
      setResult({ ok: false, phase: 'error', stdout: '', stderr: String(e), exitCode: null, durationMs: 0, compilerUsed: '' });
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="code-lab" aria-label="综合题代码编译运行">
      <header className="code-lab-head">
        <span className="code-lab-title"><FileCode2 size={15} /> 代码编译器（本机 gcc/g++ 沙箱）</span>
        <div className="code-lab-actions">
          <select className="code-lab-lang" value={lang} onChange={(e) => setLang(e.target.value as 'c' | 'cpp')} aria-label="语言">
            <option value="c">C (gcc)</option>
            <option value="cpp">C++ (g++)</option>
          </select>
          <button type="button" className="code-lab-btn" onClick={() => setCode(referenceCode || STARTER)} title="把参考解填入编辑器">
            <FileCode2 size={13} /> 填入参考解
          </button>
          <button type="button" className="code-lab-btn" onClick={() => { setCode(STARTER); setResult(null); }} title="清空">
            <Eraser size={13} /> 清空
          </button>
          <button type="button" className="code-lab-run" onClick={run} disabled={busy || !hasBridge}>
            {busy ? <Loader2 size={14} className="spin" /> : <Play size={14} />}
            {busy ? '编译运行中…' : '编译并运行'}
          </button>
        </div>
      </header>

      {!hasBridge && (
        <div className="code-lab-warn">当前为浏览器预览，未连接桌面编译桥；请在桌面 APP 中使用编译运行。</div>
      )}

      <textarea
        className="code-lab-editor mono"
        spellCheck={false}
        value={code}
        onChange={(e) => setCode(e.target.value)}
        aria-label="代码编辑器"
      />

      <label className="code-lab-stdin-label">
        标准输入 stdin（可选，供 scanf/cin 读取）
        <textarea className="code-lab-stdin mono" spellCheck={false} value={stdin} onChange={(e) => setStdin(e.target.value)} />
      </label>

      {result && (
        <div className="code-lab-result" data-ok={result.ok}>
          <div className="code-lab-result-head">
            <strong>{result.ok ? '运行成功' : result.phase === 'compile' ? '编译失败' : result.phase === 'timeout' ? '超时' : '运行结束'}</strong>
            <span className="mono">exit={result.exitCode ?? '—'} · {result.durationMs}ms · {result.compilerUsed || '—'}</span>
          </div>
          {diags.length > 0 && (
            <ul className="code-lab-diags">
              {diags.map((d, i) => (
                <li key={i} data-sev={d.severity}>
                  <span className="mono">L{d.line}:{d.col}</span> {d.severity}: {d.message}
                </li>
              ))}
            </ul>
          )}
          {result.stdout && <pre className="code-lab-out mono">{result.stdout}</pre>}
          {result.stderr && <pre className="code-lab-err mono">{result.stderr}</pre>}
          {result.truncated && <div className="code-lab-warn">输出过长已截断。</div>}
        </div>
      )}
      <p className="code-lab-foot">代码在临时目录编译运行，限时 6s、输出限幅；仅用于本题自测，不影响作答记录。题位 {questionId}。</p>
    </section>
  );
}