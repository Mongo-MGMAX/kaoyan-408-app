import { big as c, type Builder } from "./format";

/**
 * Gemini 原创：2026–2027 真题风向综合代码大题（共 8 道，四科各 2 道，不偏科，双变体共 16 Form）
 * 紧扣 2026–2027 命题风向：41 题 O(n) 滑动窗口/树分治、软硬件位运算编码、Cache 局部性模拟、
 * 多线程 PV 同步、两级页表与 CLOCK 置换、CIDR 最长前缀匹配与 SR 模运算滑动窗口。
 */

export const codeDS: Builder = (v) => [
  c(
    "27-41",
    "代码综合 · 滑动窗口最短覆盖子序列",
    `【2027-41 风向创新代码题】给定整数集合 S={0,1,…,m−1}（其中 m=${v ? 5 : 4}）和长度为 n 的整型数组 A[0..n−1]，A 中每个元素均属于 S。请设计时间与空间尽可能高效的 C/C++ 算法，求包含 S 中全部元素的最短连续子数组长度；若不存在则返回 0。`,
    [
      [
        "简述算法的基本设计思想（说明如何避免 O(n²) 暴力枚举）。",
        4,
        `采用左右双指针 L、R 维护滑动窗口，配合频次数组 cnt[0..m−1] 与已覆盖种类数 have。R 右移扩张并更新 cnt[A[R]]，当首次出现某元素时 have++；一旦 have==m（即覆盖全部 ${v ? 5 : 4} 种元素），持续更新最短长度 R−L+1 并尝试右移 L 收缩窗口，直至不再覆盖全集。`,
      ],
      [
        "用 C/C++ 写出核心函数 int minCoverLen(int A[], int n, int m) 的完整实现并加关键注释。",
        7,
        "int minCoverLen(int A[], int n, int m) {\n  int cnt[16]={0}, have=0, L=0, ans=n+1;\n  for (int R=0; R<n; R++) {\n    if (++cnt[A[R]] == 1) have++; // 新覆盖一种元素\n    while (have == m) {\n      if (R - L + 1 < ans) ans = R - L + 1;\n      if (--cnt[A[L++]] == 0) have--; // 左端收缩\n    }\n  }\n  return ans <= n ? ans : 0;\n}",
      ],
      [
        "分析所设计算法的时间复杂度与空间复杂度。",
        2,
        `左右指针 L、R 均单调递增，每个元素最多进出窗口各一次，时间复杂度严格为 O(n)；仅使用大小为 m=${v ? 5 : 4} 的辅助计数数组，空间复杂度为 O(m)（因 m 为常数亦可视为 O(1)）。`,
      ],
    ],
  ),
  c(
    "26-41",
    "代码综合 · 二叉树路径权值与最近公共祖先",
    `【2026–2027 树形分治风向题】给定一棵带权二叉树（结点结构含 val, left, right），所有结点值互异。请设计递归算法：${v ? "求任意两个给定结点 p、q 的最近公共祖先（LCA）指针" : "判断是否存在从根到叶子的路径，其结点权值之和恰好等于目标值 target"}。`,
    [
      [
        "简述递归分治的核心思想与递归边界条件。",
        4,
        v
          ? "采用后序遍历分治：若当前根为空或等于 p/q 则直接返回根；分别在左、右子树递归寻找 p 和 q。若左右均返回非空，说明 p、q 分布在两侧，当前根即为最近公共祖先；否则返回非空那一侧的结果。"
          : "采用先序递归：若根为空返回 false；若当前为叶子结点（左右均空），判断 root->val == target；否则将目标值减去 root->val 后递归检查左子树或右子树，任意一侧成立即返回 true。",
      ],
      [
        "写出对应的 C/C++ 递归函数实现代码。",
        7,
        v
          ? "TreeNode* lca(TreeNode* root, TreeNode* p, TreeNode* q) {\n  if (!root || root==p || root==q) return root;\n  TreeNode* L = lca(root->left, p, q);\n  TreeNode* R = lca(root->right, p, q);\n  if (L && R) return root; // p,q 分别在左右子树\n  return L ? L : R;\n}"
          : "bool hasPathSum(TreeNode* root, int target) {\n  if (!root) return false;\n  if (!root->left && !root->right) return root->val == target;\n  int rem = target - root->val;\n  return hasPathSum(root->left, rem) || hasPathSum(root->right, rem);\n}",
      ],
      [
        "分析算法在最坏情况（单支斜树）与平衡二叉树下的时间与空间复杂度。",
        2,
        "每个结点至多访问一次，时间复杂度恒为 O(n)；递归栈深度等于树高 h，空间复杂度 O(h)（平衡树为 O(log n)，最坏退化为单支树时为 O(n)）。",
      ],
    ],
  ),
];

export const codeCO: Builder = (v) => [
  c(
    "27-18",
    "代码综合 · 分支指令 15 位相对寻址编码器",
    `【2027-18 软硬件协同代码题】某 32 位 RISC 机按字节编址，分支指令高 15 位（31~17 位）存放有符号立即数 imm，目标地址为 PC + (SEXT(imm) << 2)。请用 C 语言位运算编写函数，实现${v ? "由 32 位指令机器码反向解码出有符号字节偏移量" : "由分支指令地址 pc 与目标地址 target 编码出 15 位 imm 字段（低 15 位有效）"}。`,
    [
      [
        "说明位运算中符号扩展（SEXT）或截断掩码的关键原理。",
        4,
        v
          ? "先无符号右移 17 位取出 15 位 imm；为在 32 位 int 中完成 15 位符号扩展，可将原指令直接算术左移或先左移 17 位再算术右移 17 位（(int32_t)inst >> 17），最后左移 2 位还原字节偏移。"
          : "字节偏移 delta = (int32_t)(target - pc)，需先右移 2 位（除以 4）得到字偏移 imm，再与 15 位掩码 0x7FFF 按位与，截断为 15 位补码无符号表示（如 -9 得 0x7FF7）。",
      ],
      [
        "写出对应的 C 语言位运算实现代码。",
        6,
        v
          ? "int32_t decodeBranchOffset(uint32_t inst) {\n  int32_t imm = ((int32_t)inst) >> 17; // 算术右移自动完成 15 位符号扩展\n  return imm << 2; // 还原为字节偏移量\n}"
          : "uint16_t encodeBranchImm(uint32_t pc, uint32_t target) {\n  int32_t delta = (int32_t)(target - pc);\n  int32_t imm = delta >> 2; // 字节偏移转为字偏移\n  return (uint16_t)(imm & 0x7FFF); // 截取低 15 位补码\n}",
      ],
      [
        `代入 2027 真题场景（连续 ${v ? 12 : 10} 条指令末条回跳首条），写出函数输入与返回结果。`,
        2,
        v
          ? "inst 高 15 位为 0x7FF5（即 -11），算术右移 17 位得 imm=-11，左移 2 位返回字节偏移 -44 字节。"
          : "target - pc = -36 字节，右移 2 位得 imm = -9，与 0x7FFF 按位与后返回 0x7FF7（7FF7H）。",
      ],
    ],
  ),
  c(
    "27-43",
    "代码综合 · 组相联 Cache 地址拆解与 LRU 命中模拟",
    `【2027-43 硬件模拟代码题】某机主存地址 24 位，数据 Cache 容量 1 KiB，块长 32 B，采用 ${v ? 2 : 4} 路组相联映射与 LRU 替换策略。请用 C/C++ 编写模拟函数，对给定的主存地址序列统计 Cache 命中次数。`,
    [
      [
        "计算该 Cache 的块内偏移位数、组号位数与 Tag 标记位数，并写出位提取表达式。",
        4,
        `块长 32 B 占 5 位（addr & 0x1F）；总行数 1024/32=32 行，${v ? 2 : 4} 路共 ${v ? 16 : 8} 组，组号占 ${v ? 4 : 3} 位（(addr >> 5) & ${v ? "0xF" : "0x7"}）；Tag 占 ${v ? 15 : 16} 位（addr >> ${v ? 9 : 8}）。`,
      ],
      [
        "用 C/C++ 编写单次访存函数 bool accessCache(uint32_t addr)，维护有效位、Tag 与 LRU 时间戳。",
        6,
        `bool accessCache(uint32_t addr) {\n  uint32_t set = (addr >> 5) & ${v ? "0xF" : "0x7"}, tag = addr >> ${v ? 9 : 8};\n  int victim = 0;\n  for (int w = 0; w < ${v ? 2 : 4}; w++) {\n    if (valid[set][w] && tags[set][w] == tag) { lru[set][w] = ++tick; return true; }\n    if (!valid[set][w] || lru[set][w] < lru[set][victim]) victim = w;\n  }\n  valid[set][victim] = 1; tags[set][victim] = tag; lru[set][victim] = ++tick;\n  return false;\n}`,
      ],
      [
        "解释为什么按行优先遍历二维数组 char a[N][32] 比按列优先命中率高得多。",
        2,
        "C 语言二维数组按行连续存放，每块 32 B 恰好装入一整行 32 个 char；行优先遍历仅每行第 0 个元素缺失 1 次（空间局部性极佳，命中率 31/32≈96.9%），而列优先每次跨行极易冲突缺失。",
      ],
    ],
  ),
];

export const codeOS: Builder = (v) => [
  c(
    "27-46",
    "代码综合 · 多线程售票与有界缓冲 PV 同步代码",
    `【2027-46 并发代码题】某售票系统共享余票变量 tickets（初值 ${v ? 200 : 100}），另有容量为 K 的出票任务队列。多名售票线程需先检查并扣减余票，再向队列写入出票凭证；打印线程从队列取凭证打印。请用信号量 P/V 伪代码实现线程安全同步。`,
    [
      [
        "列出所需信号量及其初值，并说明各自作用。",
        3,
        "mutex_t = 1（保护共享余票 tickets 互斥读写）；mutex_q = 1（保护任务队列互斥操作）；empty = K（队列剩余空槽数）；full = 0（队列待打印凭证数）。",
      ],
      [
        "写出售票线程与打印线程的完整 P/V 同步伪代码（严防死锁与超卖）。",
        7,
        "void seller() {\n  while (true) {\n    P(mutex_t);\n    if (tickets <= 0) { V(mutex_t); break; } // 防超卖\n    tickets--;\n    V(mutex_t);\n    P(empty); P(mutex_q); enqueue_ticket(); V(mutex_q); V(full);\n  }\n}\nvoid printer() {\n  while (true) { P(full); P(mutex_q); dequeue_and_print(); V(mutex_q); V(empty); }\n}",
      ],
      [
        "说明若把 P(empty) 与 P(mutex_q) 顺序颠倒会导致什么严重后果。",
        2,
        "若队列已满时售票线程先持有了 mutex_q 再阻塞在 P(empty) 上，打印线程也无法获取 mutex_q 来取出元素并执行 V(empty)，系统立即陷入死锁。",
      ],
    ],
  ),
  c(
    "27-45",
    "代码综合 · 两级页表地址翻译与 CLOCK 置换模拟",
    `【2027-45 虚存代码题】某 32 位系统虚拟地址按 10+10+12 划分（页大小 4 KiB），请用 C 语言编写${v ? "简化 CLOCK（时钟）页面置换算法的缺页替换函数" : "两级页表虚拟地址到物理地址的翻译函数"}。`,
    [
      [
        "说明核心数据结构与位字段/指针规则。",
        3,
        v
          ? "维护循环指针 hand、物理页框数组 frame[M] 及访问位 ref[M]。缺页时顺时针扫描：若 ref[hand]==1 则清零并后移；遇到 ref[hand]==0 即选为牺牲页换出，装入新页并置 ref=1、hand 前移。"
          : "对 32 位虚址 va：一级页号 p1 = (va >> 22) & 0x3FF，二级页号 p2 = (va >> 12) & 0x3FF，页内偏移 off = va & 0xFFF；先查一级页表得二级页表基址，再查二级页表项 PTE 验证存在位后拼物理地址。",
      ],
      [
        "写出完整的 C 语言实现代码。",
        7,
        v
          ? "int clockReplace(int page, int M) {\n  for (int i=0; i<M; i++) if (frame[i]==page) { ref[i]=1; return 0; } // 命中\n  while (ref[hand] == 1) { ref[hand] = 0; hand = (hand + 1) % M; }\n  frame[hand] = page; ref[hand] = 1; hand = (hand + 1) % M;\n  return 1; // 发生缺页并替换\n}"
          : "uint32_t translate(uint32_t va, uint32_t *pgdir) {\n  uint32_t p1 = (va >> 22) & 0x3FF, p2 = (va >> 12) & 0x3FF, off = va & 0xFFF;\n  if (!(pgdir[p1] & 1)) return PAGE_FAULT; // 一级页表项无效\n  uint32_t *pt = (uint32_t*)(pgdir[p1] & ~0xFFF);\n  if (!(pt[p2] & 1)) return PAGE_FAULT;    // 二级页表项缺页\n  return (pt[p2] & ~0xFFF) | off;\n}",
      ],
      [
        "分析该算法的时间复杂度与实际硬件加速手段。",
        2,
        v
          ? "最坏扫描一圈多 1 步，单次置换时间复杂度 O(M)；硬件 MMU 在访问页时自动将 PTE 的访问位 R 置 1。"
          : "两级页表翻译需 2 次访存查表，时间 O(1)；实际 CPU 通过快表 TLB 缓存热门映射，命中时可省去 2 次页表访存。",
      ],
    ],
  ),
];

export const codeCN: Builder = (v) => [
  c(
    "27-47",
    "代码综合 · CIDR 路由表最长前缀匹配查找",
    `【2027-47 网络工程代码题】路由器转发表存有 N 条 CIDR 表项（含 /24 与 /${v ? 26 : 27} 子网），每条含 32 位网络前缀 net、前缀长度 prefixLen（0~32）及出接口 iface。请用 C 语言编写函数，对给定的 32 位目的 IP 地址执行最长前缀匹配，返回最佳出接口编号。`,
    [
      [
        "说明如何用 32 位无符号位运算安全构造前缀掩码（特别注意 prefixLen == 0 的默认路由边界）。",
        3,
        `C 语言中对 uint32_t 左移 32 位属于未定义行为！因此必须特判：当 prefixLen == 0 时掩码 mask = 0；否则 mask = 0xFFFFFFFFu << (32 - prefixLen)。匹配条件为 (destIP & mask) == (net & mask)。`,
      ],
      [
        "写出完整的 C 语言最长前缀匹配查找函数 int lookupRoute(...)。",
        7,
        "int lookupRoute(uint32_t destIP, RouteEntry tbl[], int n) {\n  int bestLen = -1, bestIf = -1;\n  for (int i = 0; i < n; i++) {\n    uint32_t mask = tbl[i].prefixLen == 0 ? 0u : (0xFFFFFFFFu << (32 - tbl[i].prefixLen));\n    if ((destIP & mask) == (tbl[i].net & mask) && tbl[i].prefixLen > bestLen) {\n      bestLen = tbl[i].prefixLen; bestIf = tbl[i].iface;\n    }\n  }\n  return bestIf;\n}",
      ],
      [
        `若路由表同时含 192.168.3.0/24（接口 E2）与 192.168.3.0/${v ? 26 : 27}（接口 E1），目的地址 192.168.3.10 最终走哪个接口？`,
        2,
        `192.168.3.10 同时匹配 /24 与 /${v ? 26 : 27}，因 ${v ? 26 : 27} > 24，按最长前缀匹配原则优先走接口 E1。`,
      ],
    ],
  ),
  c(
    "27-36",
    "代码综合 · SR 选择重传接收窗口与重复帧 ACK 逻辑",
    `【2027-36 协议算法代码题】SR（选择重传）协议采用 3 位帧序号（模 8），收发窗口大小均为 W=4。当前接收窗口起点 rcvBase=4，缓存标记数组 rcvd[8]（5、6 已缓存，本次将验证收到 ${v ? "4" : "2"} 号帧）。请用 C 语言编写接收端收到序号为 seq 的无差错帧时的处理函数，返回需要发送的 ACK 序号。`,
    [
      [
        "说明在模 8 循环序号空间中，如何用减法取模准确判断 seq 位于当前接收窗口内还是旧重复帧区间。",
        3,
        "令 dist = (seq - rcvBase + 8) % 8：若 dist < 4，则 seq 落在当前接收窗口 [rcvBase, rcvBase+3] 内；若 dist >= 4（即落在 [rcvBase-4, rcvBase-1] 模 8），则属于已确认过的旧重复帧。",
      ],
      [
        "写出完整的 C 语言 SR 接收端处理函数 int onRecvFrame(int seq)。",
        7,
        "int onRecvFrame(int seq) {\n  int dist = (seq - rcvBase + 8) % 8;\n  if (dist < 4) { // 落在当前接收窗口内\n    rcvd[seq] = 1;\n    while (rcvd[rcvBase]) { rcvd[rcvBase] = 0; rcvBase = (rcvBase + 1) % 8; } // 按序交付并滑动\n    return seq; // 回复 ACK(seq)\n  }\n  return seq; // 旧重复帧：不缓存数据，但必须重发 ACK(seq) 防止发送方卡死\n}",
      ],
      [
        `若当前 rcvBase=4，5 和 6 已缓存，此时收到 ${v ? "4" : "2"} 号帧，请写出返回 ACK 与更新后的 rcvBase。`,
        2,
        v
          ? "dist=(4-4+8)%8=0<4，4 号帧到达后连续交付 4、5、6 号帧，rcvBase 滑动至 7，返回 ACK4。"
          : "dist=(2-4+8)%8=6≥4，2 号帧为旧重复帧：丢弃数据、rcvBase 保持 4 不变，但重发 ACK2。",
      ],
    ],
  ),
];
