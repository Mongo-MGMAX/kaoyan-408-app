import type { QuestionItem, RubricItem } from "../types/uiBridge";

export type StepCriterion = [number, string, string?];

function distributePoints(total: number, weights: number[]): number[] {
  const sumW = weights.reduce((a, b) => a + b, 0) || 1;
  const raw = weights.map((w) => Math.max(1, Math.floor((total * w) / sumW)));
  let diff = total - raw.reduce((a, b) => a + b, 0);
  let idx = 0;
  while (diff > 0) {
    raw[idx % raw.length]++;
    diff--;
    idx++;
  }
  while (diff < 0) {
    let shrunk = false;
    for (let i = raw.length - 1; i >= 0 && diff < 0; i--) {
      if (raw[i] > 1) {
        raw[i]--;
        diff++;
        shrunk = true;
      }
    }
    if (!shrunk) break;
  }
  return raw;
}

/**
 * Decomposes ANY composite question (mock, specialty, or historical 2009-2027)
 * into explicit step-by-step rubric criteria whose max points strictly equal q.points.
 */
export function buildRubricSteps(q: QuestionItem): StepCriterion[] {
  const total = Math.max(1, Math.round(q.points || 1));

  // 1. Prefer explicit curated rubric if sum strictly matches q.points
  if (Array.isArray(q.rubric) && q.rubric.length > 0) {
    const sum = q.rubric.reduce((acc, r) => acc + r.points, 0);
    if (sum === total) {
      return q.rubric.map((r) => [
        r.points,
        r.objective ? `[可客观核对] ${r.label}` : r.label,
        r.autoMatch,
      ]);
    }
  }

  const sol = q.acceptedSolutions?.[0];
  const body = [q.analysisMd || "", sol?.codeOrSteps || ""].join("\n");
  const stem = q.stemText || "";

  // 2. Detect numbered sub-questions like (1) / （1） / 1) in stem or solution
  const subMatches: Array<{ num: string; text: string; explicitPts?: number }> = [];
  const lines = stem.split(/\r?\n/);
  for (const line of lines) {
    const m = line.match(/^\s*(?:[（(](\d+)[)）]|(\d+)[)）、.])\s*(.+)$/);
    if (m) {
      const num = m[1] || m[2];
      const text = m[3].trim();
      const ptsM = text.match(/[（(]\s*(\d+)\s*分\s*[)）]/);
      subMatches.push({
        num,
        text: text.slice(0, 72),
        explicitPts: ptsM ? Number(ptsM[1]) : undefined,
      });
    }
  }

  // Extract solution sub-blocks matching (1)/(2)/(3)...
  const solParts = new Map<string, string>();
  for (const line of body.split(/\r?\n/)) {
    const m = line.match(/^\s*(?:[-*]\s*)?(?:[（(](\d+)[)）]|第\s*(\d+)\s*问)\s*[:：]?\s*(.+)$/);
    if (m) {
      const n = m[1] || m[2];
      if (!solParts.has(n)) solParts.set(n, m[3].trim().slice(0, 95));
    }
  }

  // 3. Algorithm design questions (slot 41 or DS >= 12 pts)
  if (q.subject === "DS" && (q.slot === 41 || total >= 12)) {
    const alloc = distributePoints(total, [3, 6, 2, 2]);
    const rule = sol?.equivalenceRule ? `（${sol.equivalenceRule.slice(0, 68)}）` : "";
    return [
      [alloc[0], `算法基本设计思想清晰正确，说明数据结构与核心不变量${rule}`],
      [alloc[1], `核心代码/伪代码实现等价正确，边界（空/单元素/极值）处理无越界`],
      [alloc[2], `关键步骤逻辑推进完整，辅助变量与指针更新无断链/死循环`],
      [alloc[3], `准确给出时间复杂度与空间复杂度分析（与所写算法一致）`],
    ];
  }

  // 4. Multi-part sub-question decomposition (e.g. CO 43/44, OS 45/46, CN 47, DS 42)
  if (subMatches.length >= 2 && subMatches.length <= 6) {
    const allExplicit = subMatches.every((s) => typeof s.explicitPts === "number");
    const explicitSum = subMatches.reduce((a, s) => a + (s.explicitPts || 0), 0);
    const pts =
      allExplicit && explicitSum === total
        ? subMatches.map((s) => s.explicitPts!)
        : distributePoints(
            total,
            subMatches.map((s) => s.explicitPts || 2),
          );
    return subMatches.map((s, idx) => {
      const ref = solParts.get(s.num);
      const desc = ref
        ? `第 (${s.num}) 问：${s.text} → 要点：${ref}`
        : `第 (${s.num}) 问：${s.text}（公式/推导与最终结论完整）`;
      return [pts[idx], desc];
    });
  }

  // 5. Fallback structured 3-step academic rubric (never a single lump-sum!)
  if (total >= 6) {
    const alloc = distributePoints(total, [2, 3, 2]);
    const ruleHint = sol?.equivalenceRule ? sol.equivalenceRule.slice(0, 66) : "步骤与等价判定规则一致";
    return [
      [alloc[0], `审题建模与公式/信号量/数据结构定义准确（${q.title}）`],
      [alloc[1], `核心推导、计算过程或同步逻辑完整无跳步（${ruleHint}）`],
      [alloc[2], `最终数值、单位、边界情形或复杂度结论准确`],
    ];
  }

  if (total >= 2) {
    const a = Math.floor(total / 2);
    const b = total - a;
    return [
      [a, `核心原理与中间推导过程正确（${q.title}）`],
      [b, `最终答案、单位与边界结论准确`],
    ];
  }

  return [[total, `完整写出解题步骤与最终结论（${q.title}）`]];
}

/**
 * Evaluates strictly objective sub-items (when autoMatch is provided and student wrote text).
 * Returns sparse score suggestions; never overwrites manual self-grading silently.
 */
export function autoGradeObjectiveSteps(
  steps: StepCriterion[],
  studentNote: string,
  compiledPassRatio?: number,
): Array<{ index: number; suggested: number; max: number; matched: boolean; reason: string }> {
  const results: Array<{
    index: number;
    suggested: number;
    max: number;
    matched: boolean;
    reason: string;
  }> = [];
  const normalized = (studentNote || "").replace(/\s+/g, " ").trim();

  steps.forEach(([max, label, autoMatch], index) => {
    if (typeof compiledPassRatio === "number" && /正常输出正确|覆盖空结果|核心代码/.test(label)) {
      const suggested = Math.round(max * Math.max(0, Math.min(1, compiledPassRatio)));
      results.push({
        index,
        suggested,
        max,
        matched: compiledPassRatio >= 1,
        reason: `客观编译评测通过率 ${Math.round(compiledPassRatio * 100)}%（仍需核对复杂度与代码规范）`,
      });
      return;
    }
    if (!autoMatch || !normalized) return;
    try {
      const re = new RegExp(autoMatch, "i");
      const matched = re.test(normalized);
      results.push({
        index,
        suggested: matched ? max : 0,
        max,
        matched,
        reason: matched ? "作答文本命中客观核验值" : "作答文本未检测到预期关键数值/结论",
      });
    } catch {
      // Ignore malformed pattern safely
    }
  });
  return results;
}

export function validateRubricSum(rubric: RubricItem[], expectedPoints: number): boolean {
  return rubric.length > 0 && rubric.reduce((s, r) => s + r.points, 0) === expectedPoints;
}
