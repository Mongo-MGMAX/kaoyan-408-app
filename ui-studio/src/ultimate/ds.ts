import {sum,type Factory} from './model'
function count(n:number,h:number,first=0){
 const memo=new Map<string,number>()
 function f(i:number,d:number):number{
 const k=i+':'+d
 if(i===n)return 1
 if(!memo.has(k))memo.set(k,(d<h?f(i+1,d+1):0)+(d?f(i,d-1):0))
 return memo.get(k)!
 }
 return first?first>h?0:f(first,first-1):f(0,0)
}
function merge(weights:number[],k:number){
 let a=weights.slice(),cost=0,steps:number[]=[]
 while((a.length-1)%(k-1))a.push(0)
 while(a.length>1){a.sort((a,b)=>a-b);const w=sum(a.splice(0,k));steps.push(w);a.push(w);cost+=w}
 return {cost,steps}
}
function probe(values:number[],size:number){
 const table=Array(size).fill(-1),probes:number[]=[]
 for(const v of values){let i=v%size,p=1;while(table[i]!==-1){i=(i+1)%size;p++}table[i]=v;probes.push(p)}
 const search=table.map((_,i)=>{let p=1;while(table[i]!==-1){i=(i+1)%size;p++}return p})
 return {table,probes,search}
}
export const ds:Factory=b=>{
const x=4+b,y=6+2*b,z=5+b
const path=[x+5+4,x+2+z,y+3+4,y+1+z]
const end=Math.max(...path),n=8+b,h=3+b
const weights=b?[3,4,6,7,10,13,19,27]:[2,3,5,7,11,13,17,23],two=merge(weights,2),three=merge(weights,3)
const size=11+2*b,keys=[size-1,size*2-1,0,size,3+4*b,2*size-1+size,5+4*b,4*size]
const t=probe(keys,size),s=probe(keys.slice().sort((a,b)=>a-b),size)
const w=3+b,alt=2*w+1
const height=10+b,low=[0,1]
for(let i=2;i<=height+2;i++)low.push(1+low[i-1]+low[i-2])
return [
['关键路径与工期反转',`单源 S、单汇 T 的 AOE 网。活动及工期为 S→A ${x}，S→B ${y}，A→C 5，A→D 2，B→C 3，B→D 1，C→T 4，D→T ${z}。活动可充分并行，每问单独改变原图。`,
[
['事件和活动不可混用','求 C、D 的最早事件时刻和最短项目工期。','C 最早/D 最早/工期',[Math.max(x+5,y+3),Math.max(x+2,y+1),end],`每个事件取所有前驱的最大到达时刻。按 AC、AD、BC、BD 顺序的四条路径长度为 ${path.join('、')}，工期取最大。`],
['逆推总时差','工期不变，求事件 A 的最迟时刻、活动 A→D 的总时差和自由时差。','A 最迟/总时差/自由时差',[end-Math.max(9,z+2),end-z-x-2,Math.max(x+2,y+1)-x-2],`从汇点逆推，C、D 的最迟时刻分别为工期减 4 和减 ${z}。总时差看 D 的最迟时刻，自由时差只能用最早时刻。`],
['压缩一条边够不够','把 B→C 从 3 压为 1，求新工期、关键路径条数和项目实际缩短时间。','新工期/关键路径/缩短',(()=>{const a=path.map((v,i)=>i===2?v-2:v),m=Math.max(...a);return [m,a.filter(v=>v===m).length,end-m]})(),`只改变经过 BC 的路径。新路径长度为 ${path.map((v,i)=>i===2?v-2:v).join('、')}，达到最大值的每条路径都关键。`],
['资源约束破坏并行','C→T 和 D→T 独占同一台机器，不能抢占。分别求先 C 后 D、先 D 后 C 的最早完工时间，并求最优方案比原工期多几天。','先 C/先 D/增加',(()=>{const c=Math.max(x+5,y+3),d=Math.max(x+2,y+1),p=Math.max(c+4,d)+z,q=Math.max(d+z,c)+4;return [p,q,Math.min(p,q)-end]})(),`比较两种顺序。后一道工序的开工时间是自身就绪时刻与机器释放时刻的较大者，不能直接把两个工期加到原关键路径上。`]
]],
['栈排列的容量约束',`按 1 至 ${n} 压入一个栈，压入和弹出任意交错，栈深不得超过 ${h}。输出必须包含全部元素。不同操作轨迹只要输出不同就分别计数。`,
[
['计数与反证','求不限制栈深的总数、在给定容量下可实现的总数。推导中解释为什么不会重复计数。','无限制/受限',[count(n,n),count(n,h)],`令 F(i,d) 表示已压入 i 个且深度 d 的余下方案。能压则加 F(i+1,d+1)，能弹则加 F(i,d−1)，i=n 时只剩清栈一种。给定下一个输出，必须恰好压到它或直接弹顶，轨迹唯一。`],
['恰好摸到上界','求最大深度恰为容量的序列数、容量减一后仍合法的序列数。','恰好达到/仍合法',[count(n,h)-count(n,h-1),count(n,h-1)],`把容量限制看成嵌套集合。分别计算容量 ${h} 和 ${h-1} 下的方案数 ${count(n,h)}、${count(n,h-1)}，差集就是恰好触顶的序列。`],
['首个输出的条件计数','求首项为 2 的序列数和首项等于容量的序列数。','首项 2/首项等于容量',[count(n,h,2),count(n,h,h)],`首个输出 k 强制先压 k 次再弹一次，后续从 (k,k−1) 继续。边界为深度 0 只能压，满栈只能弹，已压完只有一种收尾。`],
['提前清栈','求直到最后才第一次回到空栈的序列数，以及第一次回到空栈恰好发生在第三次弹出时的序列数。','最后才空/第三次弹出时首次空',[count(n-1,h-1),count(2,h-1)*count(n-3,h)],`第一次回空时弹出元素 1。若发生在第 k 次弹出，内层 k−1 项只能使用 ${h-1} 格，后面的 ${n}−k 项重新使用整个栈。两段方案数相乘。`]
]],
['外部归并的最优调度',`有 8 个初始有序段，长度（块）依次为 ${weights.join('、')}。段间不共享块。每归并一组，读一次全部输入并写完整结果。虚段为零，无额外 I/O。`,
[
['归并树带权代价','按每次取最短两段的最优二路归并，求倒数第二次生成段的块数和总读写块数。','倒数第二段/总读写块数',[two.steps.at(-2)!,two.cost*2],`每次取两个最短段，合并后重排。生成序列 ${two.steps.join('、')}，求和后读写各计一次。`],
['三路补段','每次严格三路，允许补最少的虚段。求虚段数、实际归并次数、最少读写块数。','虚段/次数/读写 块',[1,three.steps.length,three.cost*2],`每次合并净减两个段，叶数需为奇数。补一个零段后生成 ${three.steps.join('、')}。`],
['均衡趟数的代价','按给定顺序每两个相邻段一组，两两归并直至结束。求总读写块数，以及比最优二路多读写几块。','总 I O/多读写',[6*sum(weights),6*sum(weights)-2*two.cost],`8 段做 3 趟，每块都要 3 读 3 写。最优树中长段深度更浅，单向累计读 ${two.cost} 块。`],
['禁止先拆的超长段','若最长段只能在最后一次二路归并时参与，求最小单向读量及比不受限最优方案多读多少块。','单向读取/差值',[merge(weights.slice(0,-1),2).cost+sum(weights),merge(weights.slice(0,-1),2).cost+sum(weights)-two.cost],`最长段为根的一个孩子。其他七段在另一侧构造最优二路树，代价 ${merge(weights.slice(0,-1),2).cost}，最后再读所有块一次。`]
]],
['开放定址的环形聚集',`空散列表长度 ${size}，h(k)=k mod ${size}，从 0 编号。按 ${keys.join('、')} 顺序线性探测插入，探测环绕。查到目标或首个真正空槽都算一次。`,
[
['成功查找的总成本','求最后一个键所在下标、所有键各成功查一次的总探测次数及最大成功探测次数。','下标/总次数/最大',[t.table.indexOf(keys[7]),sum(t.probes),Math.max(...t.probes)],`无删除时插入探测次数等于成功查找次数。按插入顺序为 ${t.probes.join('、')}，从表尾绕回下标零。`],
['失败查找不是按键平均','假定每个初始散列地址各发生一次失败查找。求探测总数、最坏探测次数及达到最坏的起点数。','总数/最坏/起点数',[sum(t.search),Math.max(...t.search),t.search.filter(x=>x===Math.max(...t.search)).length],`逐个初址向后找到第一个空槽。依下标顺序探测数为 ${t.search.join('、')}，尾首相接的连续占用段要连起来算。`],
['错误删除的连锁反应',`删除键 ${keys[1]}。若直接改成空槽，求余下无法查到的键数；若使用墓碑，从其原始散列地址开始失败查找需几次探测？`,'丢失键数/墓碑探测',[keys.filter(v=>v!==keys[1]&&(t.table.indexOf(keys[1])-v%size+size)%size<(t.table.indexOf(v)-v%size+size)%size).length,t.search[keys[1]%size]],`被删键位于下标 ${t.table.indexOf(keys[1])}。逐键重放，凡到目标前经过该位置的都会提前停止。墓碑不终止失败搜索。`],
['次序与不变量','改按键值升序重新插入，求成功查找总探测数、最坏成功次数和失败查找总探测数。','成功总数/最坏成功/失败总数',[sum(s.probes),Math.max(...s.probes),sum(s.search)],`新插入代价 ${s.probes.join('、')}。键的位置会变，但线性探测时互换相邻插入顺序不改变最终占用集合，失败成本只取决于占用。`]
]],
['最短路树不等于最小生成树',`无向图边 AB=${w}、AC=${w+1}、BC=2、BD=${w}、CD=2、DE=3、CE=${alt}、BE=${w+4}。从 A 出发，距离相等时选字母序较小的前驱。`,
[
['同距前驱选择','求 A 到 D、E 的最短距离与按规则得到的最短路树总边权。','到 D/到 E/树权',[w+3,w+6,w+(w+1)+(b?2:w)+3],`B 和 C 均由 A 直达。到 D 比较 2w 与 w+3，等长时选 B；E 经 D 到达。树权只加每个顶点的最后一条入树边。`],
['最小生成树的代价','求 MST 总权、树中 A 到 E 的距离及这个距离比原图最短路多多少。','总权/树上距离/差值',[w+7,w+7,1],`BC 和 CD 均取 2，E 由 DE 接入，A 由 AB 接入。树上从 A 到 E 沿 A–B–C–D–E 才能到达。`],
['删边后的两种损失','彻底删除 CD。求新 MST 总权和 A 到 E 的新最短距离。','新树权/新距离',[2*w+5,2*w+3],`MST 需要 BC、AB、BD、DE。最短路比较 A–B–D–E 的 2w+3、经 BE 的 2w+4 和经 CE 的 3w+2。`],
['逆推边权','保留全部边，只将 AC 改为正整数 x。求使指定树 {AB,BC,CD,DE} 成为唯一 MST 的最小 x，以及使 A–B–C 成为到 C 的唯一最短路的最小 x。','唯一 MST/唯一最短路',[w+1,w+3],`加 AC 形成的回路上最大树边是 AB，要严格大于 w 才不引入另一棵 MST。要使直达不再并列最短，还必须严格大于 w+2。`]
]],
['AVL 极值与删除代价',`AVL 高度按层计，空树高 0，根高 ${height}。所有键互异。最少结点数用 N(h) 表示。需要论证上下界能同时达到。`,
[
['根两边的极端不对称','求整树最少结点数及根两侧结点数最大差。','最少结点/最大差',[low[height],2**(height-1)-1-low[height-2]],`最少结点递推 N(h)=1+N(h−1)+N(h−2)。一边取高 h−1 的满树，另一边取高 h−2 的最小树，根仍平衡，极值可达。`],
['反推最大高度','把总节点预算限制到恰好 N(h)−1 个，允许少用。求可达到的最大高度以及在该高度最小树基础上还剩多少预算。','最大高度/剩余节点',[height-1,low[height-2]],`缺一个就不够 h 层。扣掉 N(h−1) 后由递推式正好剩 N(h−2)。`],
['最小树的叶子和单支点','限定整树达到最少结点。求叶结点、只有一个孩子的结点和两个孩子的结点数。','叶子/单支/双支',[low[height-2]+1,low[height]-2*(low[height-2]+1)+1,low[height-2]],`最小树的叶数满足 L(1)=L(2)=1，之后左右相加，故 L(h)=N(h−2)+1。双支数比叶数少一，剩余为单支。`],
['删除后的上界','从最小树删除一个叶子并恢复平衡。只考虑能够让高度降一层的删除。求此时剩余节点数、相同新高度的理论容量和未填位置数。','剩余/容量/空位',[low[height]-1,2**(height-1)-1,2**(height-1)-low[height]],`先把含根高度减一，再按满二叉树求容量。删除只少一个节点，旋转不会减少节点。可沿最小树较高孩子递归删除使高度下降。`]
]]
]
}