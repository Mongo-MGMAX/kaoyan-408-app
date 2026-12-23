import { useMemo } from 'react';
import katex from 'katex';
import 'katex/dist/katex.min.css';

interface MathTextProps {
  latex: string;
  displayMode?: boolean;
}

export function MathText({ latex, displayMode = false }: MathTextProps) {
  const html = useMemo(() => {
    try {
      return katex.renderToString(latex, {
        displayMode,
        throwOnError: false,
        strict: 'warn',
        trust: false,
      });
    } catch {
      return null;
    }
  }, [latex, displayMode]);

  if (!html) {
    return <code className="mono">{latex}</code>;
  }

  return (
    <span
      className={displayMode ? 'math-display' : 'math-inline'}
      style={
        displayMode
          ? {
              display: 'block',
              margin: '12px 0',
              padding: '10px 14px',
              background: 'var(--bg-surface-subtle)',
              borderRadius: 'var(--radius-md)',
              border: '1px solid var(--border-subtle)',
              overflowX: 'auto',
            }
          : undefined
      }
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
