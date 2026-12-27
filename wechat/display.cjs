// Formatting and editorial corrections specific to the WeChat distribution.
// Keep mathematical expressions in selectable text; never execute author markup.
const symbols={
  implies:'⇒',iff:'⇔',bmod:' mod ',propto:'∝',eta:'η',approx:'≈',times:'×',tau:'τ',
  log:'log',cdot:'·',ge:'≥',le:'≤',min:'min',max:'max',lfloor:'⌊',rfloor:'⌋',mu:'μ',
  in:'∈',dots:'…',cdots:'…',left:'',right:'',land:'∧',to:'→',sum:'∑',lim:'lim',
  infty:'∞',oplus:'⊕',Delta:'Δ',ll:'≪',gg:'≫',lceil:'⌈',rceil:'⌉',checkmark:'✓',
  longrightarrow:'→',div:'÷',ln:'ln',Theta:'Θ',alpha:'α',big:'',langle:'⟨',
  rangle:'⟩',Omega:'Ω',deg:'°',forall:'∀',parallel:'∥',quad:'  ',qquad:'    '
}
function formula(s){
 if(!s)return ''
 const sup='⁰¹²³⁴⁵⁶⁷⁸⁹',sub='₀₁₂₃₄₅₆₇₈₉'
 let v=s.replace(/\\[,;:! ]/g,' ').replace(/\\([#%|])/g,'$1').replace(/\\\{/g,'⦃').replace(/\\\}/g,'⦄')
  .replace(/\\to(?=\\|[A-Z]|lchild|count)/g,'→').replace(/\\mu(?=\\)/g,'μ')
 for(let j=0;j<10;j++){
  const before=v
  v=v.replace(/\\text\{([^{}]*)\}/g,'$1')
   .replace(/\\frac\{([^{}]*)\}\{([^{}]*)\}/g,'($1) / ($2)')
   .replace(/\\binom\{([^{}]*)\}\{([^{}]*)\}/g,'C($1, $2)')
   .replace(/\\sqrt\[3\]\{([^{}]*)\}/g,'∛($1)')
   .replace(/\\sqrt\{([^{}]*)\}/g,'√($1)')
   .replace(/\\xrightarrow\{([^{}]*)\}/g,' ─$1→ ')
   .replace(/\\bar\{([^{}]*)\}/g,'$1̅')
   .replace(/([_^])\{([^{}]*)\}/g,(_,op,k)=>/^\d+$/.test(k)?Array.from(k,x=>(op==='^'?sup:sub)[Number(x)]).join(''):op+'('+k+')')
   .replace(/([_^])(\d)(?!\d)/g,(_,op,k)=>(op==='^'?sup:sub)[Number(k)])
  if(v===before)break
 }
 return v.replace(/\\mus\b/g,'μs').replace(/\\to(?=[A-Z]|lchild|count)/g,'→')
  .replace(/\\([a-zA-Z]+)/g,(raw,name)=>Object.hasOwn(symbols,name)?symbols[name]:raw)
  .replace(/⦃/g,'{').replace(/⦄/g,'}').replace(/ {2,}/g,' ').trim()
}
function plain(v){
 if(typeof v!=='string')return v
 return v.replace(/\*\*([^*]+)\*\*/g,'$1')
  .replace(/\$([^$\n]+)\$/g,(s,expr)=>/[\u3000-\u303f，。；]/.test(expr)?s:formula(expr))
  .replace(/\x60\x60\x60[a-zA-Z+]*\s*\n?/g,'\n').replace(/\x60([^\x60\n]+)\x60/g,'$1')
  .replace(/2027 真题场景/g,'本题的分支跳转场景')
  .replace(/（408 2018 真题核心思想）|（408 2017 真题核心模型）|（408 真题同源变体）|（高频真题型）|（408 真题高频模型）/g,'')
  .replace(/408 真题经典设计（2019 408 原型）/g,'循环队列设计')
  .replace(/408 第 41 题（如 2009、2019 真题）常胜套路/g,'链表题的常用方法')
  .replace(/第三阶 · 历年 41 题练习/g,'第三阶 · 算法设计专项')
  .replace(/第四阶 · 2026 迁移训练/g,'第四阶 · 算法迁移训练')
  .replace(/陌生毕业卷 (\d+) · 原创 408 全真模拟/g,'综合模拟卷 $1')
  .trim()
}
// Self-assessment guidance for originals that had an explanation but no mark breakdown.
const marking={
 '408-cdx-19':[[2,'列出快慢指针首次相遇的轮数和结点'],[2,'写出寻找入口的步骤'],[3,'用环长和入环距离证明两指针在入口相遇'],[1,'分析时间与额外空间']],
 '408-cdx-20':[[2,'正推各事件最早时间'],[2,'逆推各事件最迟时间'],[2,'找全关键活动'],[2,'比较缩短活动后各条路径的总长']],
 '408-cdx-39':[[2,'根据地址步长推导组号周期'],[2,'解释逐列访问的冲突'],[2,'计算逐列缺失次数和命中率'],[2,'重新计算逐行访问的结果']],
 '408-cdx-40':[[2,'分别求两种流水线的时钟周期'],[2,'计入装入、排空和停顿时间'],[2,'计算加速比'],[2,'由严格不等式得到最大整数停顿数']],
 '408-cdx-59':[[2,'正确求出 Need 矩阵'],[2,'写出全部安全序列'],[2,'独立试分配 P0 并验证'],[2,'回到原状态后试分配 P1 并验证']],
 '408-cdx-60':[[2,'定义信号量和初值'],[2,'保证操作 C 等待两个前驱'],[2,'阻止下一轮提前开始'],[2,'给出无死锁和不串轮的理由']],
 '408-cdx-79':[[3,'分别确定三个子网的前缀'],[1,'列出剩余的连续地址块'],[1,'正确划分第一条链路上的分片'],[3,'列出第二次分片的总长、相对原报文的偏移和 MF']],
 '408-cdx-80':[[3,'按轮计算发送段数'],[1,'按在途数据量计算门限'],[2,'按字节计算累计确认号'],[2,'比较两个窗口后确定下一轮可发数据量']],
 '408-mcn-29':[[3,'选取每个子网的前缀长度并对齐地址'],[2,'给出各段可用主机范围'],[2,'正确聚合路由'],[2,'说明 NAT 前后地址和端口的变化']],
 '408-mcn-30':[[4,'列出各轮开始时间、发送窗口和累计数据量'],[2,'计算首次全部收到确认的时间'],[3,'按新接收窗口重新推算轮数和耗时']],
 '408-mco-29':[[5,'由块长、容量和相联度计算三个地址字段'],[3,'计算数组覆盖的块数'],[3,'区分读写次数及每块首次缺失'],[2,'计算缺失次数与缺失率']],
 '408-mco-30':[[3,'找全 RAW 相关'],[4,'分析旁路路径与需要的气泡'],[3,'按约定计算总周期数']],
 '408-mds-29':[[3,'定位中点并断开链表'],[3,'原地逆置后半段'],[4,'交错合并并处理奇偶长度和尾指针'],[1,'处理空表和单结点'],[2,'分析时间、额外空间']],
 '408-mds-30':[[2,'以根深度 0 为起点维护深度'],[3,'识别叶结点并累加带权路径长度'],[5,'给出可执行的遍历逻辑并正确处理空树'],[3,'分析访问次数和递归栈空间']],
 '408-mos-29':[[2,'定义初值、方向计数和互斥锁'],[3,'写出双向进出桥代码，允许同向并发'],[2,'说明排队公平性如何避免饥饿']],
 '408-mos-30':[[2,'给出虚拟地址各字段位宽'],[2,'拆分目标虚拟地址'],[2,'计算物理地址'],[2,'按改进型 Clock 说明扫描与淘汰结果']]
}
function normalize(q){
 const f=q.figure
 const diagram=!f?'':f.nodes?f.edges.map(e=>f.nodes.find(n=>n.id===e.from).label+' → '+f.nodes.find(n=>n.id===e.to).label).join('   '):
 f.rows?[f.cols,...f.rows].map(r=>r.join('  |  ')).join('\n'):f.events?f.events.map(e=>f.lanes[e.from]+' → '+f.lanes[e.to]+'   '+e.label).join('\n'):
 f.bits?f.bits.map(b=>b.label+'   '+b.cells.join('')).join('\n'):(f.items||[]).join('  ')
 // Expose data tables required to solve a question, but never worked examples.
 const afterOnly=['408-VIS-04','408-VIS-05','408-VIS-07'].includes(q.id)
 const steps=(q.steps?.length?q.steps:marking[q.id]||[]).map(([score,text])=>[score,plain(text)])
 const append={
  '408-mco-29':'设 int 为 4 B，Cache 初始为空，按一次读取和一次写回 Cache 分别计数，忽略其他访存。',
  '408-mco-30':'假设含向存储指令写数据通路的转发，所有指令均按 5 级计时。',
  '408-mos-29':'假定阻塞队列按 FIFO 唤醒，调度公平，每人都可在有限时间内过桥。'
 }
 return {...q,figure:undefined,math:undefined,t:plain(q.t),b:plain(q.b)+(append[q.id]?'\n'+append[q.id]:''),
  why:plain(q.why),sol:plain(q.sol),o:q.o?.map(plain),formula:formula(q.math)||undefined,
  diagram:afterOnly?'':diagram,answerDiagram:afterOnly?diagram:undefined,steps}
}
module.exports={normalize,plain,formula}
