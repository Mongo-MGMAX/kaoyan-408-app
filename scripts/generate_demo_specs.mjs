import fs from 'node:fs';
import path from 'node:path';

const BANKS_DIR = 'D:/kaoyan-408-app/content/banks';

function splitAnalysisSteps(q) {
  const raw = (q.analysisMd || '')
    .replace(/【[^】]+】/g, '\n')
    .replace(/\*\*/g, '')
    .split(/[。；\n]+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 5);

  const labels = ['审题定位', '核心推演', '关键计算', '避坑核对', '得出结论'];
  const picked = (raw.length ? raw : [q.title || q.stemText.slice(0, 48)]).slice(0, 5);
  return picked.map((detail, i) => ({
    title: labels[Math.min(i, labels.length - 1)],
    detail,
  }));
}

function extractCodeLines(q) {
  const src =
    q.codeSnippet ||
    (q.acceptedSolutions && q.acceptedSolutions[0] && q.acceptedSolutions[0].codeOrSteps) ||
    '';
  const lines = src
    .split(/\r?\n/)
    .map((l) => l.trimEnd())
    .filter((l) => l.trim().length > 0 && !l.trim().startsWith('【'))
    .slice(0, 14);
  if (lines.length >= 3) return lines;
  return [
    `// ${q.title}`,
    'init_state();        // 1. 初始化指针/辅助结构',
    'while (has_next()) { // 2. 按题干条件遍历或迭代',
    '  process_current(); // 3. 更新状态与最值/计数',
    '}',
    'return result;       // 4. 返回最终结果',
  ];
}

function extractArrayParam(text) {
  const m = text.match(/\[(\s*-?\d+(?:\s*,\s*-?\d+){2,15}\s*)\]/);
  if (!m) return undefined;
  return m[1].split(',').map((s) => Number(s.trim()));
}

function buildDemoSpec(q) {
  const text = `${q.title || ''} ${q.stemText || ''} ${q.codeSnippet || ''}`;
  const baseSteps = splitAnalysisSteps(q);

  // 1. 代码 / 算法题 -> code-flow
  const isCode =
    Boolean(q.codeSnippet) ||
    /#include|int\s+\w+\s*\(|void\s+\w+\s*\(|for\s*\(|while\s*\(|编写算法|算法思想|时间复杂度.*空间复杂度/.test(
      text
    );
  if (isCode) {
    const codeLines = extractCodeLines(q);
    const arr = extractArrayParam(q.stemText || '');
    const steps = baseSteps.map((s, i) => {
      const line = Math.min(codeLines.length - 1, Math.floor((i / Math.max(1, baseSteps.length - 1)) * (codeLines.length - 1)));
      const vars = {};
      if (arr) {
        vars.L = Math.min(arr.length - 1, i);
        vars.R = Math.min(arr.length - 1, i + Math.floor(arr.length / 2));
        vars.len = Math.max(1, vars.R - vars.L + 1);
      } else {
        vars.step = `${i + 1}/${baseSteps.length}`;
        vars.line = line + 1;
      }
      return { ...s, line, vars, badge: i === baseSteps.length - 1 ? '执行完成' : `行 ${line + 1}` };
    });
    return {
      engine: 'code-flow',
      variant: arr ? 'array-code' : 'general-code',
      params: arr ? { array: arr } : {},
      codeLines,
      steps,
    };
  }

  // 2. 计算机网络 -> 4 大动态交互引擎
  if (q.subject === 'CN') {
    if (/时延|带宽|吞吐量|卫星|传播|香农|奈奎斯特|比特率|波特率|存储转发/.test(text)) {
      const bwMatch = text.match(/(\d+)\s*Mbps/i);
      const distMatch = text.match(/(\d+)\s*km/i);
      return {
        engine: 'cn-delay-bw',
        variant: 'pipeline-delay',
        params: {
          bwMbps: bwMatch ? Number(bwMatch[1]) : 20,
          distKm: distMatch ? Number(distMatch[1]) : 480,
          pkts: 1000,
          pktBytes: 1000,
        },
        steps: baseSteps,
      };
    }
    if (/IP|子网|CIDR|路由|RIP|OSPF|BGP|NAT|DHCP|分片|掩码|聚合|转发表/.test(text)) {
      const pMatch = text.match(/\/(\d{1,2})\b/);
      return {
        engine: 'cn-ip-route',
        variant: /NAT/.test(text) ? 'nat' : 'cidr',
        params: {
          prefixLen: pMatch ? Math.min(30, Math.max(8, Number(pMatch[1]))) : 24,
        },
        steps: baseSteps,
      };
    }
    if (/以太网|CSMA|MAC|交换机|802\.11|ARP|VLAN|CRC|海明|帧|透明网桥|冲突域/.test(text)) {
      return {
        engine: 'cn-frame-mac',
        variant: /802\.11/.test(text) ? 'wifi' : /交换机/.test(text) ? 'switch' : 'mac',
        params: {},
        steps: baseSteps,
      };
    }
    // 其余计网（TCP/UDP/SR/GBN/DNS/HTTP/协议层次）均走动态时序与窗口交互引擎
    const isSr = /选择重传|SR/.test(text);
    const isGbn = /回退|GBN/.test(text);
    const isDns = /DNS|HTTP/.test(text);
    const packets = isSr
      ? [
          { from: 'L', label: '发送 0,1,2,3 号帧', kind: 'ok' },
          { from: 'R', label: 'ACK0~ACK3 (窗口滑至 4~7)', kind: 'ack' },
          { from: 'L', label: '乱序到达 5,6 号帧 (缓存)', kind: 'ok' },
          { from: 'L', label: 't2 重复到达 2 号帧', kind: 'loss' },
          { from: 'R', label: '丢弃数据，重发 ACK2', kind: 'ack' },
        ]
      : isDns
        ? [
            { from: 'L', label: 'TCP SYN / 查询请求', kind: 'ok' },
            { from: 'R', label: 'SYN+ACK 建连确认', kind: 'ack' },
            { from: 'L', label: '发送应用层请求报文', kind: 'ok' },
            { from: 'R', label: '返回解析/响应结果', kind: 'ack' },
          ]
        : [
            { from: 'L', label: '发送报文段 (seq=x)', kind: 'ok' },
            { from: 'R', label: '确认报文段 (ack=x+1)', kind: 'ack' },
            { from: 'L', label: '后续数据 / 窗口更新', kind: 'ok' },
          ];
    return {
      engine: 'cn-protocol-seq',
      variant: isSr ? 'sr' : isGbn ? 'gbn' : isDns ? 'dns' : 'tcp',
      params: {
        leftNode: isDns ? '客户端 / 本地域名' : '发送方 / 主机甲',
        rightNode: isDns ? '服务器 / 权威域名' : '接收方 / 主机乙',
        winSize: 4,
        seqTotal: 8,
        packets,
      },
      steps: baseSteps,
    };
  }

  // 3. 计算机组成原理 -> 4 大引擎
  if (q.subject === 'CO') {
    if (/流水线|转发|阻塞|冒险|CPI|主频|数据通路|微程序|控制器|异常|中断/.test(text)) {
      return { engine: 'co-pipeline-cpu', variant: 'pipeline', params: {}, steps: baseSteps };
    }
    if (/Cache|主存|交叉编址|DRAM|SRAM|TLB|DMA|总线|I\/O|命中率|块大小|组相联/.test(text)) {
      return {
        engine: 'co-cache-mem',
        variant: /交叉编址/.test(text) ? 'interleaved' : 'cache',
        params: {},
        steps: baseSteps,
      };
    }
    if (/补码|原码|反码|移码|IEEE|浮点|NaN|小端|大端|溢出|定点数|short|unsigned/.test(text)) {
      const mMatch = text.match(/=\s*(\d{4,5})/);
      return {
        engine: 'co-bits-float',
        variant: /IEEE|浮点|NaN/.test(text) ? 'ieee754' : 'endian',
        params: { val: mMatch ? Number(mMatch[1]) : 65531 },
        steps: baseSteps,
      };
    }
    const nMatch = text.match(/连续的?\s*(\d+)\s*条/);
    return {
      engine: 'co-isa-branch',
      variant: /调用指令|压栈/.test(text) ? 'call-stack' : 'branch',
      params: {
        n: nMatch ? Math.min(12, Math.max(2, Number(nMatch[1]))) : 10,
        immBits: 15,
        shift: 2,
      },
      steps: baseSteps,
    };
  }

  // 4. 数据结构 -> 4 大引擎
  if (q.subject === 'DS') {
    if (/树|AVL|红黑|B树|B\+|哈夫曼|堆|线索|森林|先序|中序|后序/.test(text)) {
      return {
        engine: 'ds-tree-heap',
        variant: /堆/.test(text) ? 'heap' : 'tree',
        params: {},
        steps: baseSteps,
      };
    }
    if (/图|Dijkstra|Prim|Kruskal|Floyd|拓扑|关键路径|BFS|DFS|邻接|连通/.test(text)) {
      return { engine: 'ds-graph', variant: 'graph', params: {}, steps: baseSteps };
    }
    if (/排序|快排|归并|希尔|冒泡|插入|基数|折半|二分|散列|哈希|KMP|查找/.test(text)) {
      return {
        engine: 'ds-sort-search',
        variant: /折半|二分/.test(text) ? 'bsearch' : 'sort',
        params: {},
        steps: baseSteps,
      };
    }
    return { engine: 'ds-linear-stack', variant: 'linear', params: {}, steps: baseSteps };
  }

  // 5. 操作系统 -> 3 大引擎
  if (/页表|虚拟|缺页|LRU|FIFO|OPT|CLOCK|工作集|抖动|分段|分页|TLB|内存|置换/.test(text)) {
    return { engine: 'os-vm-page', variant: 'vm', params: {}, steps: baseSteps };
  }
  if (/文件|磁盘|FAT|inode|索引|目录|电梯|SCAN|SSTF|SPOOLing|缓冲|I\/O/.test(text)) {
    return { engine: 'os-fs-disk', variant: 'fs', params: {}, steps: baseSteps };
  }
  return { engine: 'os-sched-sync', variant: 'sched', params: {}, steps: baseSteps };
}

const files = fs.readdirSync(BANKS_DIR).filter((f) => f.endsWith('.json'));
const counts = {};
let total = 0;

for (const file of files) {
  const full = path.join(BANKS_DIR, file);
  const data = JSON.parse(fs.readFileSync(full, 'utf8'));
  const qs = Array.isArray(data) ? data : data.questions || [];
  for (const q of qs) {
    q.demoSpec = buildDemoSpec(q);
    counts[q.demoSpec.engine] = (counts[q.demoSpec.engine] || 0) + 1;
    total++;
  }
  fs.writeFileSync(full, JSON.stringify(data, null, 2) + '\n', 'utf8');
}

console.log('Generated demoSpec for ALL questions:', total);
console.table(counts);
