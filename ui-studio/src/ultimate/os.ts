import {cache,ceil,sum,type Factory} from './model'
function schedule(cpu:number[],arrival:number[],quantum:number,late=false){
 const rem=cpu.slice(),first=cpu.map(()=>-1),end=cpu.map(()=>0),q=[0],trace:string[]=[]
 let i=1,t=0
 while(q.length){
 const x=q.shift()!,dt=Math.min(rem[x],quantum)
 if(first[x]<0)first[x]=t
 trace.push('ABCD'[x]+t+'–'+(t+dt));t+=dt;rem[x]-=dt
 while(i<4&&(arrival[i]<t||(!late&&arrival[i]===t)))q.push(i++)
 if(rem[x])q.push(x);else end[x]=t
 while(i<4&&arrival[i]<=t)q.push(i++)
 }
 const turn=end.map((x,i)=>x-arrival[i])
 return {trace:trace.join('，'),end,turn:sum(turn),wait:sum(turn)-sum(cpu),response:sum(first)-sum(arrival),switches:trace.filter((s,i)=>i&&s[0]!==trace[i-1][0]).length}
}
function clock(ref:number[],n:number){
 let hand=0
 const a=Array(n).fill(-1),r=Array(n).fill(0),victims:number[]=[]
 let scans=0,misses=0
 for(const x of ref){let i=a.indexOf(x)
 if(i<0){misses++
 while(r[hand]){scans++;r[hand]=0;hand=(hand+1)%n}
 scans++;i=hand;hand=(hand+1)%n;if(a[i]>=0)victims.push(a[i]);a[i]=x}
 r[i]=1
 }
 return {hand,scans,misses,victims}
}
function safe(alloc:number[][],need:number[][],work:number[]){
 const order:string[]=[]
 function walk(w:number[],s:string){
 if(s.length===4)order.push(s)
 for(let i=0;i<4;i++)if(!s.includes(String(i))&&need[i].every((n,j)=>n<=w[j]))walk(w.map((n,j)=>n+alloc[i][j]),s+i)
 }
 walk(work,'');return order
}
export const os:Factory=b=>{
const a=[0,1,3,6],cpu=[8+b,5,4+b,2],r=schedule(cpu,a,3),s=schedule(cpu,a,3,true),t=schedule(cpu,a,2)
const ref=b?[1,2,3,4,1,2,5,1,2,3,4,5,7,8,9,7,4,1,6]:[1,2,3,4,1,2,5,1,2,3,4,5,3,2,6,5,1]
const fifo=cache(ref,1,3,true),wide=cache(ref,1,4,true),lru=cache(ref,1,3),cl=clock(ref,3)
const alloc=[[1,0],[0,2],[2,1],[1,1]],need=[[1,1],[2,0],[0,2],[3,1]],work=[1+b,1]
const start=safe(alloc,need,work)
function grant(i:number,x:number,y:number){
const copy=(arr:number[][],sign:number)=>arr.map((row,k)=>row.map((n,j)=>n+(i===k?sign*[x,y][j]:0)))
return safe(copy(alloc,1),copy(need,-1),[work[0]-x,1-y])}
const grantA=grant(2,0,1),grantB=grant(0,1,0)
const m=5+b, items=11+2*b
const d=6+b*2,p=256,tail=257+b*255,blocks=d+p+tail,extra=2+ceil(tail/p),bytes=(blocks-1)*1024+107
const h=8+b*2,total=2*h+4
const head=53+7*b,requests=[3,15,39,65,76,108,148,187]
const page=b?1024:512,va=[page-1,page,page+1,page*page-1,page*page,page*page+1],size=page*8
const L=4+b,T=9+2*b,Q=6+b
return [
['同刻事件下的轮转调度',`单核 A、B、C、D 到达时刻分别为 ${a.join('、')} ms，CPU 时间分别为 ${cpu.join('、')} ms，均无 I/O。时间片 3 ms，切换开销为 0。新到达先入队，时间片耗尽的未完成进程后入队。派发含连续派发同一进程。`,
[
['同刻到达优先','求 B、C 的完成时刻与四进程响应时间之和。','B 完成/C 完成/总响应',[r.end[1],r.end[2],r.response],`按队列推演为 ${r.trace}。响应只算首次上机减到达，不是周转时间。`],
['派发与切换','求总等待、派发次数，以及不同进程之间的切换次数（不计空闲切入）。','等待 ms/派发/切换',[r.wait,r.trace.split('，').length,r.switches],`结束时刻 ${r.end.join('、')}，总周转 ${r.turn}，再减总运行 ${sum(cpu)}。调度序列 ${r.trace}。`],
['交换入队规则','只有恰好同时发生时让用尽片的进程先入队。求 A、D 的完成时刻和总等待时间。','A 完成/D 完成/总等待',[s.end[0],s.end[3],s.wait],`在 3 和 6 ms 重新排队，较早到达者仍排在前面。得到 ${s.trace}。完成时间总和减到达及运行总和。`],
['缩短时间片','按最初规则，改为 2 ms。求总响应、总周转和切换次数。','总响应/总周转/切换',[t.response,t.turn,t.switches],`时间轴 ${t.trace}。首次运行和最终完成要分开列，连续的相同进程不计切换。`]
]],
['页框增多反而缺页',`页引用串 ${ref.join(' ')}，初始内存空。每次从头独立模拟，按访问顺序从 1 编号。写请求仅在第 2、5、7、10、14、16 次，其余为读，写回式，结束不刷盘。`,
[
['FIFO 的拐点','比较 3 帧和 4 帧的 FIFO 缺页次数，并给出仅看前 12 次时 4 帧比 3 帧多缺页几次。','3 帧/4 帧/前缀差',[fifo.m,wide.m,1],`前三帧缺失序号 ${fifo.misses.join('、')}，四帧为 ${wide.misses.join('、')}。前 12 次分别是 9、10，后续可能抵消异常。`],
['按代价选策略','3 帧时缺页读入耗 4 ms，脏页换出额外 7 ms。求 FIFO 与 LRU 的换出写盘次数及 FIFO 比 LRU 多耗的毫秒数（可负）。','FIFO 写盘/LRU 写盘/差 ms',(()=>{const x=cache(ref,1,3,true,[2,5,7,10,14,16]),y=cache(ref,1,3,false,[2,5,7,10,14,16]);return [x.w,y.w,(x.m-y.m)*4+(x.w-y.w)*7]})(),`FIFO 淘汰顺序为 ${fifo.evicted.join('、')}，LRU 为 ${lru.evicted.join('、')}。每次重新装入先清脏位，若本次是写再置脏。总时差为缺页数差×4 加脏换出数差×7。`],
['Clock 扫描成本','3 帧编号 0 至 2，指针从 0 起。命中置 1 且不移动指针。缺页从指针开始，遇 1 清零后前进，遇空或 0 装入、置 1 并前进。求缺页、指针检查槽位总数（含空槽，不含命中）和末指针。','缺页/检查次数/末指针',[cl.misses,cl.scans,cl.hand],`被换出的页为 ${cl.victims.join('、')}。${cl.misses} 次最终落位加 ${cl.scans-cl.misses} 次清位。总检查数模 3 即末指针。`],
['最优置换的下界','3 帧，用未来最晚使用算法。下次不再使用者优先。求前 12 次缺页数和全串缺页数。','前缀/全串', [7,opt(ref)],`在第 4 次应换 3，第 7 次换 4。前 12 次共 7 次缺失。之后每次看各驻留页的下一次使用，最晚者换出，余下增加 ${opt(ref)-7} 次。`]
]],
['银行家与不安全边界',`四进程 P0 至 P3。两类可重用资源。已分配向量分别为 (1,0)、(0,2)、(2,1)、(1,1)，剩余最大需求为 (1,1)、(2,0)、(0,2)、(3,1)。可用 (${work[0]},1)。每问从初态开始。安全序列按完整进程顺序区分。`,
[
['安全路径计数','求系统两种资源总量与全部安全序列数。','A 总量/B 总量/序列数',[work[0]+4,5,start.length],`已分配共 (4,4)。每轮选择需求不超过 Work 的进程，终止后只加回原分配。可行顺序 ${start.join('、')}。`],
['申请最后的 B','P2 申请 (0,1)。试分配后立即可完成的进程有几个？完整安全序列有几条？','首步候选/安全序列',[b,grantA.length],`新的 Work 为 (${work[0]},0)，P2 还缺一个 B。只有 A 够 2 时 P1 才能先行。${grantA.length?'可行顺序 '+grantA.join('、'):'无法推进，这不等于已经发生实际死锁'}。`],
['申请最后的 A 之前','P0 申请 (1,0)。求试分配后安全序列数、其中以 P0 开头的条数，以及 P0 先完成时 Work 的 A 分量。','全部/首位为 P0/释放后 A',[grantB.length,grantB.filter(x=>x.startsWith('0')).length,work[0]+1],`P0 还需 (0,1)，完成时归还 (2,0)。可行序列 ${grantB.join('、')}。`],
['撤走空闲资源','管理员可撤走任意空闲资源，求保持安全时最多能撤走几件，及达到这个最大值的撤走向量有几种。','最多件数/向量种数',[b,b?2:1],`P0 先行至少要留 (1,1)，P1 先行至少留 (2,0)，P2 要求两个 B 而初态没有。两种可能的最小保留向量都需两件，检查原可用量能否满足。`]
]],
['生产者的预留槽位',`容量 ${m} 的环形队列初始空。生产者依次 P(empty)、P(mutex)、写一件、V(mutex)、V(full)，消费者对称。记录型信号量先减再判负，V 直接把许可给被唤醒者。某刻已完成 ${items} 次写入，其中 2 次尚未 V(full)；已读出 ${items-3} 件，其中 1 次尚未 V(empty)。另有 1 人持有 empty 未写，1 人持有 full 未读。除明确说明外无等待。`,
[
['元素与令牌错位','求实际在队元素数、empty 值、full 值。','在队/empty/full',[3,m-5,0],`写减读为 3。empty 还要扣未归还的 1 个空位和预留的 1 个空位。full 只计已发布且未被领取的许可，3−2−1=0。`],
['批量阻塞','此时再有 4 个生产者各 P(empty)，3 个消费者各 P(full)，都停在该步。求两个信号量的值和总阻塞数。','empty/full/阻塞',[m-9,-3,12-m],`empty 由 ${m-5} 再减 4，full 从 0 减 3。两个负值的绝对值相加，已取得许可但未进入临界区的人不算阻塞。`],
['唤醒不是完成','从材料初态再执行 4 次 P(empty) 和 3 次 P(full)。随后补齐最初欠下的两次 V(full) 和一次 V(empty)，被唤醒者尚未执行。求仍阻塞人数、持有 full 未读人数及实际队长。','阻塞/持 full/队长',[9-m,3,3],`三次 V 各唤醒一个等待者，令牌直接交付。原有一名持 full 者，再加两名，数据区没有任何新读写。`],
['倒推可达状态','换成从空队列重新运行。某时 empty=−2，full=−3，无延迟 V，恰有 2 名持 empty 未写。求队长、持 full 未读人数、涉及上述四种持有或等待状态的线程总数。','队长/持 full/线程总数',[m-2,m-2,m+5],`负值表示没有自由许可。容量被队中数据和两个预留空位分完。队中每一件均有持 full 者，再加 2+3 名阻塞者。`]
]],
['跨越二次间接边界',`块长 1 KiB，块号 4 B。inode 有 ${d} 个直接地址及一次、二次间接地址各一。文件无空洞，长 ${bytes} B，偏移从 0 数。只有 inode 常驻，索引块按需分配。无日志及额外预读。`,
[
['找出隐藏的叶表','求数据块数、额外索引块数、最后一块内部碎片字节数。','数据块/索引块/碎片 B',[blocks,extra,917],`每表 256 项。二次间接覆盖 ${tail} 个数据块，需 ${ceil(tail/p)} 张叶表，另加二次根和一次索引。末块用 107 B。`],
['末字节寻址','求最后一字节在二次间接根表中的索引、下级索引（均从零算）和冷缓存读块次数。','根索引/叶索引/读块',[Math.floor((tail-1)/p),(tail-1)%p,3],`扣除直接区和一次区后，末块在二次区编号 ${tail-1}。除 256 的商余就是两个下标，还要读数据本身。`],
['跨表顺序读',`从一次间接区最后一块的末 10 字节开始，连续读 ${2+255*b} KiB。缓存足够，开始时仅 inode 在内存。求不同数据块数、不同索引块数与累计访盘数。`,'数据/索引/访盘',[3+255*b,3+b,6+256*b],`先读 10 B，中间 ${1+255*b} 个整块，末段 1014 B。除了一次表、二次根，还要为二次区的 ${2+255*b} 个数据块读取 ${1+b} 张叶表。`],
['截断与最后一次关闭',`文件截到恰好 ${d+512} KiB。随后删除最后一个硬链接，但仍有描述符打开。求截断释放的总块数、取消链接当下新增释放块数和最后关闭释放块数。不计目录及 inode 表。`,'截断释放/删链接释放/关闭释放',[tail-256+1,0,d+512+3],`截断后只保留二次区第一张叶表，释放 ${tail-256} 个数据块和一张叶表。最后的打开引用消失才释放余下数据和三张索引表。`]
]],
['写时复制的真实开销',`P 有 ${total} 个已驻留私有可写页，页长 4 KiB。P 先后 fork 出 A、B，中间无写。全部采用写时复制。A 写页 0 至 ${h-1}，B 写 2 至 ${h+1}，P 写 0 至 ${h+1}，按此顺序，各页写一次。独占的只读映射被写仍触发一次保护异常，但可原地改权限。不计页表空间。`,
[
['复制和异常分账','所有写结束后，求保护异常数、真实复制次数、物理数据页总数。','异常/复制/页数',[3*h+2,2*h+4,total+2*h+4],`A、B 各复制 ${h} 页。两者交集 ${h-2} 页的原件已归 P 独占，P 只需再复制并集两端共 4 页。但 P 仍逐页触发异常。`],
['引用数直方图','写完后统计恰被 1、2、3 个进程映射的物理页数量。','一份映射/两份/三份',[3*(h+2),0,total-h-2],`并集内每页至少被两人写过，因此三方最终互不共享。并集外仍三方共用，按映射总数 3×${total} 反查。`],
['一个子进程提前退出','A 写完后立即退出，B、P 仍按原顺序写。求 A 退出时释放的页数、P 随后复制数和全部结束时的物理数据页数。','释放/P 复制/最终页',[h,2,total+h+2],`A 私有副本全部收回。B 写过的原件留给 P，P 只需再分离 0 和 1。未触及部分父子共享。`],
['交换写入顺序','改为 P、A、B 依次执行各自写集。求 P、A、B 的实际复制次数。','P/A/B',[h+2,h,2],`P 在三方共享时先复制整个并集。A 面对两方共享再复制自己的区间。B 的交集部分已独占，只在最右两页需要复制。`]
]],
['电梯调度与回程代价',`柱面 0 至 199，磁头在 ${head}，向高号移动。所有请求在时刻 0 排好，柱面为 ${requests.join('、')}。移动一柱面耗 1 ms，每个请求服务 2 ms，回绕也算路程，最后一项完成即停。`,
[
['SCAN 与 LOOK','SCAN 必到上界才反向，LOOK 到最高请求反向。求各自总路程和 LOOK 最后完成时间。','SCAN/LOOK/时间 ms',[199-head+196,187-head+184,187-head+200],`下行终点为 3。两者的转折差 12 个柱面，往返差 24。服务时间合计 16。`],
['循环扫描','C-SCAN 从 199 回到 0，C-LOOK 从最大请求回到最小请求，回绕段不服务。求两者路程及 C-LOOK 中柱面 15 的完成时刻。','循环扫描/循环 LOOK/完成 ms',[199-head+199+39,187-head+184+36,187-head+184+12+14],`高侧先服务 5 个，低侧依次 3、15、39。到 15 包含 7 次服务，回绕不能省略。`],
['平均等待的分子','按 LOOK 求 8 个请求的完成时刻之和，以及最高柱面请求与最后一个请求的完成时刻差。','总和 ms/差 ms',[sum(requests.slice(3).map(x=>x-head))+sum(requests.slice(0,3).map(x=>374-head-x))+72,190],`高侧每项移动量 x−起点，低侧为 374−起点−x。累积服务量 2×(1+…+8)=72。折返后移动 184 并服务三项。`],
['最短寻道与饥饿','改用 SSTF，平局先小号。求第一项柱面、路程和最后一项柱面。','第一项/总路程/末项',sstf(head,requests),`每次只在未服务请求中选最近者。实际次序 ${seekOrder(head,requests).join('→')}，对相邻位置作差取绝对值累加。`]
]],
['稀疏映射与 TLB 失效',`三级页表，每项 8 B，每张表占一页，页长 ${size} B，每级均取满索引位。进程只映射虚页 ${va.join('、')}，均已驻留。根常驻，按需分配整页页表，无大页。`,
[
['跨两级边界','求虚拟地址位数、末级表页数、含根的页表总页数。','位数/末级/总页',[Math.log2(size)+3*Math.log2(page),4,7],`每表 ${page} 项。虚页号先除 ${page} 向下取整得四种，再除一次剩两种，根另占一页。`],
['逆向求页表地址',`虚页 ${page*page+1} 的末级表在物理页框 37，该虚页对应页框 91。求根索引、末级表项的物理字节地址及该虚页最后一字节的物理地址。`,'根索引/PTE 地址/数据地址',[1,37*size+8,92*size-1],`三级下标是 1、0、1。末项偏移按条目大小乘 8，数据偏移则是页长减一。`],
['按需回收',`先解除最大的两个虚页，再解除列表前 ${3+b} 个虚页。每步立刻回收空表，根不撤销。求两次分别释放多少页表页及还剩多少页表页。`,'首次/再次/剩余',[2,2+2*b,3-2*b],`最大的两项独占一张末级表和对应上级表。${b?"其余四项占三张末级表，全部撤销还会收回上级表。":"前三项占两张末级表，但同一上级还有一条映射。"}`],
['循环访存',`保持初始映射，按给出顺序读各页首字节，连续三轮。TLB 空、${b?"8 组直接映射":"4 组 2 路"}、按虚页号低位选组、LRU。TLB 缺失时三级均读主存，无其他缓存。求缺失总次数与含数据在内的主存读次数。`,'TLB 缺失/主存读取',[6+12*b,36+36*b],`两组三页反复落在相同的三个组。${b?"直接映射时每次都要替换，18 次数据读加 54 次表项读。":"每组恰好装得下两页，后两轮全命中，18 次数据读加 18 次表项读。"}`]
]],
['优先级反转与继承',`单核严格抢占，数字越大优先级越高。L(1) 从时刻 0 持锁执行 ${L} ms 后释放并退出。H(3) 在 1 到达立即申请同一把锁，拿到后运行 ${Q} ms 并退出。M(2) 时刻 2 到达，纯计算 ${T} ms。申请、阻塞、唤醒及切换无开销。`,
[
['普通互斥锁','H 等锁时阻塞，无继承。求 L 与 H 的完成时刻及 H 总阻塞时间。','L 完成/H 完成/阻塞',[L+T,L+T+Q,L+T-1],`L 在 0 到 2 共执行两毫秒，然后被 M 抢占 ${T} 毫秒。H 自时刻 1 等到 L 结束。`],
['继承协议','启用优先级继承。求 H 完成时刻、M 的周转时间及 H 比普通互斥锁少等多久。','H 完成/M 周转/少等',[L+Q,L+Q+T-2,T],`L 临时提升到 3，M 无法抢占。L 完成后 H 运行，最后 M 获得 CPU，周转要扣除到达时刻 2。`],
['把自旋放到单核','改为 H 不阻塞且始终自旋，无继承、不让出 CPU。到时刻 30 为止，求 H 自旋时长、L 未完成工作量及 M 等待时长。','自旋/剩余/等待',[29,L-1,28],`H 以最高优先级占用从 1 到 30 的全部时间，持锁者反而无法运行，M 从 2 起也从未获调度。`],
['嵌套阻塞传播',`新增持有锁 B 的 X，优先级 0，时刻 0 还需运行 3 ms 才释放并退出。L 在已运行 2 ms 时仍持原锁并申请 B，拿到后立刻归还再完成余下计算。采用传递式优先级继承。求 X 完成、H 完成、M 首次执行时刻。`,'X 完成/H 完成/M 首次',[5,L+3+Q,L+3+Q],`时刻 2 继承链 H→L→X 令 X 优先级升至 3。X 连跑 3 ms，L 再跑 ${L-2} ms，直到 H 退出才轮到 M。`]
]]
]
}
function opt(a:number[]){const s:number[]=[];let m=0;for(const [i,x] of a.entries())if(!s.includes(x)){m++;if(s.length===3){const next=(y:number)=>{let j=a.indexOf(y,i+1);return j===-1?Infinity:j};s.sort((a,b)=>next(b)-next(a));s.shift();}s.push(x)}return m}
function seekOrder(x:number,a:number[]){let r=a.slice(),p:number[]=[];while(r.length){r.sort((u,v)=>Math.abs(x-u)-Math.abs(x-v)||u-v);x=r.shift()!;p.push(x)}return p}
function sstf(x:number,a:number[]){let p=seekOrder(x,a);return [p[0],sum(p.map((v,i)=>Math.abs(v-(p[i-1]??x)))),p[p.length-1]]}
