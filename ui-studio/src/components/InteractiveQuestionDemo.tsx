import type { QuestionDemoSpec, QuestionFigureSpec, QuestionItem } from '../types/uiBridge';
import { annotate408Terms } from '../utils/termGlossary';
import { CodeFlowDemo } from './demos/CodeFlowDemo';
import {
  CnDelayBwDemo,
  CnFrameMacDemo,
  CnIpRouteDemo,
  CnProtocolSeqDemo,
} from './demos/CnDemos';
import {
  CoBitsFloatDemo,
  CoCacheMemDemo,
  CoIsaBranchDemo,
  CoPipelineCpuDemo,
} from './demos/CoDemos';
import {
  DsGraphDemo,
  DsLinearStackDemo,
  DsSortSearchDemo,
  DsTreeHeapDemo,
} from './demos/DsDemos';
import { OsFsDiskDemo, OsSchedSyncDemo, OsVmPageDemo } from './demos/OsDemos';
import './interactiveDemo.css';

/**
 * 识别题库中自动生成的无效占位图（例如全 0 的 bits 占位图，或旧版自动生成的“考点动态推演”图）
 */
export function isPlaceholderFigure(spec?: QuestionFigureSpec): boolean {
  if (!spec) return false;
  if (spec.caption && spec.caption.startsWith('考点动态推演（数据取自题干：')) {
    return true;
  }
  if (
    spec.kind === 'bits' &&
    spec.bits &&
    spec.bits.length > 0 &&
    spec.bits.every((r) => r.cells && r.cells.length > 0 && r.cells.every((c) => c === '0'))
  ) {
    return true;
  }
  return false;
}

/**
 * 所有题目均已由 16 套专属交互动画引擎覆盖
 */
export function hasRichInteractiveDemo(q: QuestionItem): boolean {
  return Boolean(q.demoSpec || q.subject);
}

function buildFallbackSpec(q: QuestionItem): QuestionDemoSpec {
  const raw = (q.analysisMd || '')
    .replace(/【[^】]+】/g, '\n')
    .replace(/\*\*/g, '')
    .split(/[。；\n]+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 4)
    .slice(0, 4);
  const steps = (raw.length ? raw : [q.title]).map((detail, i) => ({
    title: `步骤 ${i + 1}`,
    detail,
  }));
  if (q.codeSnippet) {
    return { engine: 'code-flow', steps };
  }
  if (q.subject === 'CN') return { engine: 'cn-protocol-seq', steps };
  if (q.subject === 'CO') return { engine: 'co-isa-branch', steps };
  if (q.subject === 'DS') return { engine: 'ds-tree-heap', steps };
  return { engine: 'os-sched-sync', steps };
}

export function InteractiveQuestionDemo({ question }: { question: QuestionItem }) {
  const rawSpec = question.demoSpec ?? buildFallbackSpec(question);
  const spec: QuestionDemoSpec = {
    ...rawSpec,
    steps: rawSpec.steps.map((s) => ({
      ...s,
      detail: annotate408Terms(s.detail),
    })),
  };

  switch (spec.engine) {
    case 'code-flow':
      return <CodeFlowDemo question={question} spec={spec} />;
    case 'cn-protocol-seq':
      return <CnProtocolSeqDemo question={question} spec={spec} />;
    case 'cn-ip-route':
      return <CnIpRouteDemo question={question} spec={spec} />;
    case 'cn-frame-mac':
      return <CnFrameMacDemo question={question} spec={spec} />;
    case 'cn-delay-bw':
      return <CnDelayBwDemo question={question} spec={spec} />;
    case 'co-isa-branch':
      return <CoIsaBranchDemo question={question} spec={spec} />;
    case 'co-bits-float':
      return <CoBitsFloatDemo question={question} spec={spec} />;
    case 'co-pipeline-cpu':
      return <CoPipelineCpuDemo question={question} spec={spec} />;
    case 'co-cache-mem':
      return <CoCacheMemDemo question={question} spec={spec} />;
    case 'ds-tree-heap':
      return <DsTreeHeapDemo question={question} spec={spec} />;
    case 'ds-graph':
      return <DsGraphDemo question={question} spec={spec} />;
    case 'ds-sort-search':
      return <DsSortSearchDemo question={question} spec={spec} />;
    case 'ds-linear-stack':
      return <DsLinearStackDemo question={question} spec={spec} />;
    case 'os-sched-sync':
      return <OsSchedSyncDemo question={question} spec={spec} />;
    case 'os-vm-page':
      return <OsVmPageDemo question={question} spec={spec} />;
    case 'os-fs-disk':
      return <OsFsDiskDemo question={question} spec={spec} />;
    default:
      return <OsSchedSyncDemo question={question} spec={spec} />;
  }
}
