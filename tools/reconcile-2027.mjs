// reconcile-2027.mjs — cross-check 2027 against authoritative full key
// (renrendoc 答案版 544616698 + 王道微博答案表, two independent sources agree on all 40).
import fs from 'node:fs';
const F = 'D:/kaoyan-408-app/content/banks/paper-2027.json';
const arr = JSON.parse(fs.readFileSync(F, 'utf8'));
const KEY = 'B B A B A C A C B C B D B A A D B D C C C A C A C C B D A A C C C D B A B C D D'.split(' ');
const L2I = { A: 'opt-a', B: 'opt-b', C: 'opt-c', D: 'opt-d' };
const RESOLVED = {
  4: '已复核（人人文库答案版＋王道答案表双源一致＝B）：「第二条最短路径」指除源点外第二个被确定的顶点（顶点1），松弛 1→2 后 path[2]=1，故 path[1..5]=0,1,-1,5,0＝B。原争议系误把源点计为第一条所致。',
  32: '已复核（双源一致＝C；王道带*仅表社区讨论）：Ⅰ措辞不严谨（NPU 为独立加速器，并非提升 CPU 本身性能），Ⅱ、Ⅲ、Ⅳ 正确，故 C。',
  36: '已复核（人人文库＋王道表＋新东方三源一致＝A）：3 比特序号 SR 最大合理窗口=2^(3-1)=4，2 号帧仍在接收窗口内且已接收过，重复帧应丢弃并重发该帧 ACK2。',
  38: '已复核（双源一致＝C）：乙 ISN=1000，纯 ACK 不消耗序号故 x=1001；乙随后发送 100B 数据，y=1001。',
};
let fixed = 0, resolved = 0, srcAdded = 0;
for (const q of arr) {
  if (q.kind === 'single') {
    const want = L2I[KEY[q.slot - 1]];
    if (q.correctOptionId !== want) { q.correctOptionId = want; fixed++; }
    q.reviewStatus = 'reviewed';
    if (q.slot === 3) {
      const b = q.options.find((o) => o.label === 'B');
      if (b && b.textMd !== '仅Ⅰ、Ⅲ、Ⅳ') { b.textMd = '仅Ⅰ、Ⅲ、Ⅳ'; fixed++; }
    }
    if (RESOLVED[q.slot]) { q.disputeNote = RESOLVED[q.slot]; resolved++; }
  }
  if (!q.sources.some((s) => s.sourceId === 'renrendoc-2027')) {
    q.sources.push({ sourceId: 'renrendoc-2027', label: '人人文库2027答案版/解析版', upstreamGroup: 'renrendoc', capturedAt: '2026-12-24T11:00:00+08:00', covers: ['stem', 'options', 'answer'] });
    srcAdded++;
  }
}
fs.writeFileSync(F, JSON.stringify(arr, null, 2) + '\n', 'utf8');
console.log(`answerFixed=${fixed} disputesResolved=${resolved} sourceAdded=${srcAdded}`);