import { INTERACTIVE_LESSONS as WEEK1_LESSONS } from "../mockContent";
import type { InteractiveLesson, SubjectCode } from "../../types/uiBridge";
import { CO_LABS } from "./coLabs";
import { CO_LABS_BATCH } from "./coLabsBatch";
import { CO_LABS_BATCH_2 } from "./coLabsBatch2";
import { OS_LABS } from "./osLabs";
import { OS_LABS_BATCH } from "./osLabsBatch";
import { OS_LABS_BATCH_2 } from "./osLabsBatch2";
import { DS_LABS_BATCH } from "./dsLabsBatch";
import { CN_LABS_BATCH } from "./cnLabsBatch";

export const ALL_INTERACTIVE_LESSONS: InteractiveLesson[] = [
  ...CO_LABS,
  ...CO_LABS_BATCH,
  ...CO_LABS_BATCH_2,
  ...OS_LABS,
  ...OS_LABS_BATCH,
  ...OS_LABS_BATCH_2,
  ...WEEK1_LESSONS,
  ...DS_LABS_BATCH,
  ...CN_LABS_BATCH,
];

export const KNOWLEDGE_TO_LAB: Record<string, string> = {
  "co.data.twos_comp": "co-lab-twos-cache",
  "co.data.overflow": "co-lab-twos-cache",
  "co.data.c_cast": "co-lab-twos-cache",
  "co.mem.addressing": "co-lab-twos-cache",
  "co.mem.endian": "co-lab-twos-cache",
  "co.mem.alignment": "co-lab-twos-cache",
  "co.mem.cache": "co-lab-twos-cache",
  "co.mem.cache_size": "co-lab-twos-cache",
  "co.mem.cache_write": "co-lab-twos-cache",
  "co.cpu.datapath": "cpu-mux-datapath",
  "os.process.state": "os-lab-sched-pv",
  "os.sched.srtf": "os-lab-sched-pv",
  "os.sched.rr": "os-lab-sched-pv",
  "os.sched.mfq": "os-lab-sched-pv",
  "os.sched.switch": "os-lab-sched-pv",
  "os.sync.semaphore": "os-lab-sched-pv",
  "os.sync.producer_consumer": "os-lab-sched-pv",
  "os.deadlock.prevention": "os-lab-sched-pv",
  "ds.tree.avl": "avl-delete",
  "ds.tree.properties": "avl-delete",
  "ds.avl.balance": "avl-delete",
  "ds.bst.search": "avl-delete",
  // hyphenated aliases used by real-exam / visual packs -> linear-list labs
  "ds.linear.seq-list": "ds-lab-02",
  "ds.linear.linked-list": "ds-lab-03",
  "ds.stack.basic": "ds-lab-04",
  "ds.queue.basic": "ds-lab-05",
  "cn.trans.rto": "tcp-loss-rto",
  "cn.trans.congestion": "tcp-loss-rto",
};

for (const lab of ALL_INTERACTIVE_LESSONS) {
  if (lab.knowledgeId && !KNOWLEDGE_TO_LAB[lab.knowledgeId]) {
    KNOWLEDGE_TO_LAB[lab.knowledgeId] = lab.id;
  }
}

export function findLabForQuestion(
  linkedLessonId?: string,
  knowledgeIds?: string[],
  subject?: SubjectCode,
): string | undefined {
  if (linkedLessonId && ALL_INTERACTIVE_LESSONS.some((l) => l.id === linkedLessonId)) {
    return linkedLessonId;
  }
  if (knowledgeIds) {
    for (const kid of knowledgeIds) {
      const hit = KNOWLEDGE_TO_LAB[kid];
      if (hit) return hit;
    }
  }
  if (subject) {
    return ALL_INTERACTIVE_LESSONS.find((l) => l.subject === subject)?.id;
  }
  return undefined;
}
