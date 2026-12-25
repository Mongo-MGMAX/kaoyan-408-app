import {
  AlertTriangle,
  Ban,
  CheckCircle2,
  Clock,
  Cpu,
  GitBranch,
  Layers,
  Network,
} from 'lucide-react';
import type { ReviewStatus, SubjectCode } from '../types/uiBridge';

const SUBJECT_META: Record<SubjectCode, { label: string; Icon: typeof GitBranch }> = {
  DS: { label: '数据结构', Icon: GitBranch },
  CO: { label: '计算机组成原理', Icon: Cpu },
  OS: { label: '操作系统', Icon: Layers },
  CN: { label: '计算机网络', Icon: Network },
};

export function SubjectBadge({ subject }: { subject: SubjectCode }) {
  const { label, Icon } = SUBJECT_META[subject];
  return (
    <span className="subject-badge" data-subject={subject}>
      <Icon size={13} strokeWidth={2.2} aria-hidden="true" />
      {label}
    </span>
  );
}

const STATUS_META: Record<ReviewStatus, { label: string; Icon: typeof CheckCircle2 }> = {
  reviewed: { label: '已多源复核', Icon: CheckCircle2 },
  pending: { label: '回忆待核', Icon: Clock },
  disputed: { label: '存在争议 · 禁自动判分', Icon: AlertTriangle },
  withdrawn: { label: '已暂撤题', Icon: Ban },
};

export function ReviewStatusBadge({ status }: { status: ReviewStatus }) {
  const { label, Icon } = STATUS_META[status];
  return (
    <span className="status-badge" data-status={status}>
      <Icon size={12} strokeWidth={2.2} aria-hidden="true" />
      {label}
    </span>
  );
}
