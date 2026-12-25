import { useEffect, useState } from 'react';

/**
 * 统一的交互式步进 & 自动播放 Hook
 */
export function useAutoStep(total: number, resetKey: string, intervalMs = 2400) {
  const safeTotal = Math.max(1, total);
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    setStep(0);
    setPlaying(false);
  }, [resetKey, safeTotal]);

  useEffect(() => {
    if (!playing || safeTotal <= 1) return;
    const id = window.setInterval(() => {
      setStep((s) => (s + 1) % safeTotal);
    }, intervalMs);
    return () => window.clearInterval(id);
  }, [playing, safeTotal, intervalMs]);

  const go = (next: number) => {
    setPlaying(false);
    setStep(((next % safeTotal) + safeTotal) % safeTotal);
  };

  return {
    step: Math.min(step, safeTotal - 1),
    playing,
    setPlaying,
    go,
    prev: () => go(Math.max(0, step - 1)),
    next: () => go(step + 1),
  };
}
