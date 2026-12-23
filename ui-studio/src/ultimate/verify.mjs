// Alternative solvers for stateful questions. Closed forms use hand-calculated regression vectors.
import assert from 'node:assert/strict'
import {build} from 'esbuild'
const bundle=await build({stdin:{contents:"export * from './src/ultimate/bank'; export * from './src/ultimate/progress'",resolveDir:process.cwd()},bundle:true,write:false,format:'esm'})
const {items,groups,readRecord,judge,fresh,canSubmit,beginRetest,checkReason,DAY,readInt}=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].contents).toString('base64'))
assert.equal(groups.length,30)
assert.equal(items.length,120)
assert.equal(new Set(items.map(x=>x.id)).size,120)
assert.equal(new Set(items.map(x=>x.title)).size,120)
assert.deepEqual(['CO','OS','DS','CN'].map(s=>items.filter(x=>x.subject===s).length),[36,36,24,24])
assert.ok(groups.every(g=>g.items.length===4))
assert.ok(!/undefined|NaN|Infinity|\$\{/.test(JSON.stringify(items)))
const sum=a=>a.reduce((x,y)=>x+y,0)
const seq=n=>Array.from({length:n},(_,i)=>i)
assert.equal(readInt('−４'),-4)
for(const invalid of ['',' ','1e2','1.25','0xff','-','+','9,999','-3 ns','999999999999999999'])assert.ok(Number.isNaN(readInt(invalid)))
let blanks=0
for(const x of items){
 const [a,b]=x.forms
 assert.notDeepEqual(a.answer,b.answer,x.id)
 assert.ok(a.context!==b.context||a.prompt!==b.prompt)
 let e=fresh()
 for(const f of x.forms){
 assert.ok(f.answer.length>=2&&f.answer.every(Number.isSafeInteger),x.id)
 assert.equal(new Set(f.labels).size,f.answer.length,x.id)
 assert.equal(f.labels.length,f.answer.length)
 assert.ok(f.solution.length>19&&f.prompt.length>12&&f.context.length>20,x.id)
 e.fields=f.answer.map(String)
 assert.ok(!canSubmit(x,e))
 e.proof="边界推演测试，过程覆盖"
 assert.ok(canSubmit(x,e))
 for(const i of f.answer.keys()){
 const fields=e.fields.slice();fields[i]=String(f.answer[i]+1)
 assert.equal(judge(x,{...e,fields}).stage,'revise',x.id)
 blanks++
 }
 const p=judge(x,e)
 assert.equal(p.stage,'proof',x.id)
 assert.equal(checkReason(p,false,0).stage,'revise')
 e=checkReason(p,true,100)
 if(f===a){
 assert.equal(e.stage,'wait')
 assert.equal(beginRetest(e,DAY+99).stage,'wait')
 e=beginRetest(e,DAY+100)
 assert.equal(e.stage,'retest')
 assert.equal(e.fields.length,0)
 assert.equal(e.proof,'')
 }else assert.equal(e.stage,'done')
 }
 assert.deepEqual(readRecord(JSON.stringify({cursor:x.id,byId:{[x.id]:e}})).byId[x.id],e)
}
console.log('PASS: 30 groups, 120 unique tasks, 240 forms, '+blanks+' numeric fields. Every single-field mutation rejected; 24h and proof gates exercised.')

// Reference cache with timestamped lines instead of ordered queues.
function memory(keys,sets,ways,writes=[],fifo=false){
 const tables=seq(sets).map(()=>new Map()), misses=[]
 let backs=0
 for(const [i,key] of keys.entries()){
  const t=tables[key%sets]
  if(!t.has(key)){
   misses.push(i)
   if(t.size===ways){
    const [victim,line]=Array.from(t.entries()).sort((a,b)=>a[1].time-b[1].time)[0]
    if(line.dirty)backs++
    t.delete(victim)
   }
   t.set(key,{time:i,dirty:false})
  }
  if(!fifo)t.get(key).time=i
  if(writes.includes(i+1))t.get(key).dirty=true
 }
 return {misses,m:misses.length,w:backs,d:tables.flatMap(t=>[...t.values()]).filter(l=>l.dirty).length}
}
// Exhaustively minimize future page faults across all replacement choices.
function faults(s){
 let memo=new Map()
 function best(i,ram){
 if(i===s.length)return 0
 const k=i+'|'+ram.join()
 if(!memo.has(k)){
 const x=s[i]
 memo.set(k,ram.includes(x)?best(i+1,ram):1+(ram.length<3?best(i+1,[...ram,x]):Math.min(...ram.map(v=>best(i+1,[...ram.filter(y=>v!==y),x].sort())))))
 }
 return memo.get(k)
 }
 return best(0,[])
}
function perms(a){return a.length?a.flatMap(x=>perms(a.filter(y=>y!==x)).map(p=>[x,...p])):[[]]}
function safe(v,i=-1,take=[0,0]){
 const owns=[[1,0],[0,2],[2,1],[1,1]],max=[[2,1],[2,2],[2,3],[4,2]]
 const start=[v[0]-take[0],v[1]-take[1]]
 if(i>=0)owns[i]=owns[i].map((a,j)=>a+take[j])
 function works(p){
 let [a,b]=start
 for(const k of p){
 a+=owns[k][0];b+=owns[k][1]
 if(a<max[k][0]||b<max[k][1])return false
 }
 return true
 }
 return [seq(4).filter(k=>works([k])).length,perms(seq(4)).filter(works)]
}
// Stack permutation enumeration. Each output must be reached by exactly one path.
function stacks(n){
 const out=[]
 function walk(i,stack,s,h,empty){
 if(s.length===n){out.push({s,h,empty});return}
 if(i<=n)walk(i+1,[...stack,i],s,Math.max(h,stack.length+1),empty)
 if(stack.length)walk(i,stack.slice(0,-1),s+stack.at(-1),h,empty||(stack.length===1?s.length+1:0))
 }
 walk(1,[],'',0,0)
 assert.equal(new Set(out.map(x=>x.s)).size,out.length)
 return out
}
// Enumerate all paths and all 4-edge subsets for the 5-vertex graph.
function graph(w,x=w+1,cut=false){
 const edges=[['A','B',w],['A','C',x],['B','C',2],['B','D',w],['C','D',2],['D','E',3],['C','E',2*w+1],['B','E',w+4]].filter(([a,b])=>!cut||a+b!=='CD')
 function paths(sub){
 const p={A:[],B:[],C:[],D:[],E:[]}
 function step(s,d,last){
 const end=s.at(-1);p[end].push({s,d,last})
 for(const [a,b,c] of sub){
 const next=end===a?b:end===b?a:null
 if(next&&!s.includes(next))step(s+next,d+c,c)
 }}
 step('A',0,0)
 for(const arr of Object.values(p))arr.sort((a,b)=>a.d-b.d||(a.s.at(-2)||'').localeCompare(b.s.at(-2)||''))
 return p
 }
 const p=paths(edges),trees=[]
 for(let mask=0;mask<2**edges.length;mask++){
 const sub=edges.filter((_,i)=>mask&(1<<i))
 if(sub.length!==4)continue
 const q=paths(sub)
 if(Object.values(q).every(a=>a.length))trees.push([sum(sub.map(e=>e[2])),q.E[0].d,sub.map(([a,b])=>a+b).join()])
 }
 trees.sort((a,b)=>a[0]-b[0])
 return {p,trees,dist:p.E[0].d,tree:sum(Object.values(p).map(a=>a[0].last))}
}
// Forward each fragment on its own, keeping original byte offsets.
function transmit(input,mtu){
 const out=[]
 for(let [offset,len] of input){
 while(len>mtu-20){const n=mtu-20-(mtu-20)%8;out.push([offset,n]);offset+=n;len-=n}
 out.push([offset,len])
 }
 return out
}
let counted=0
for(const b of [0,1]){
const seen=new Set()
function verify(s,k,...results){
 for(const v of results){
 const id=s+'-'+String(k++).padStart(2,'0')
 assert.ok(!seen.has(id))
 seen.add(id)
 assert.deepEqual(items.find(t=>t.id===id).forms[b].answer,v,id+' form '+b)
 counted++
 }}
const pick=(a,c)=>b?c:a
const co=(k,...a)=>verify('CO',k,...a)
const os=(k,...a)=>verify('OS',k,...a)
const ds=(k,...a)=>verify('DS',k,...a)
const cn=(k,...a)=>verify('CN',k,...a)
const blocks=pick([0,4,0,8,4,1,5,9,0,8,1,12,0,5,4,1],[1,5,1,9,5,2,6,10,1,9,2,13,1,6,5,17])
const writes=pick([1,3,5,7,8,11,13],[2,4,6,9,12,14,16])
const lru=memory(blocks,4,2,writes),fifo=memory(blocks,4,2,writes,true),first=new Set(blocks).size
const traffic=t=>32*(t.m+t.w)
co(1,[lru.m,lru.w,lru.d],[first,0,lru.m-first],[fifo.m,fifo.w,traffic(fifo)-traffic(lru)],pick([612,17,640],[786,19,704]))
const vpn=pick([1,5,1,9,5,2,6,2,10,1,6,9],[6,2,6,10,2,7,3,7,11,2,7,10])
const physical=pick({1:6,5:4,9:2,2:9,6:13,10:5},{6:12,2:3,10:8,7:9,3:17,11:6})
const addr=vpn.map((v,i)=>physical[v]*64+(i&1)),t=memory(vpn,4,2),d=memory(addr,128,2),u=memory(vpn,2,4)
co(5,[t.m,d.m,t.misses.filter(x=>d.misses.includes(x)).length],pick([38,1568],[29,1498]),[1,4,b?24:20],[u.m,memory(addr,64,4).m,3*(t.m-u.m)])
co(9,...pick([[14,26,84],[-4,76,8],[3,2,68],[32,60,24]],[[33,39,136],[-4,124,12],[3,2,100],[48,94,42]]))
// Enumerate representable floats in [1,4), scaled to units of u/16. Tie-break by even significand.
const units=pick(16,32)*16,lo=units+pick(32,64),z=lo+pick(9,11)
function round(x,step=16){
 const points=seq(units/step).flatMap(i=>[[units+i*step,i%2],[2*units+i*2*step,i%2]])
 return points.sort(([a,i],[c,j])=>Math.abs(x-a)-Math.abs(x-c)||i-j)[0][0]
}
const rel=x=>(x-units)/16
co(13,[rel(round(z)),rel(round(round(z,8))),Math.abs(round(z)-round(round(z,8)))/16],[round(z)-lo,z-lo],[-8,pick(16,48),pick(48,112)].map(x=>(round(2*units+x)-2*units)/16),pick([16,24],[32,48]))
co(17,...pick([[8158,16380,16336],[16048,332,2],[4,32,1056],[7684,8704,256]],[[8388,16636,16592],[16304,332,2],[4,33,1057],[7940,8960,256]]))
co(21,...pick([[96,475,1531],[97,291,1059],[64,96,1056],[14,622,3116]],[[80,395,1915],[81,243,1523],[64,160,1760],[12,546,2584]]))
function bank(stride,n){
 const last=new Map();let time=-1,id
 for(const j of seq(pick(32,48))){
 id=(3+stride*j)%n
 time=Math.max(time+1,(last.get(id)??-99)+pick(7,9))
 last.set(id,time)
 }
 return {id,time,used:last.size}
}
const stride=pick(6,12),g=bank(stride,8),q=bank(stride+1,8),n=pick(32,48)
const minimum=[1,2,4,8,16,32,64].find(k=>bank(stride,k).time===n-1)
co(25,[g.used,g.id,n/g.used],[g.time,g.time+4,g.time-n+1],[q.used,q.time,g.time-q.time],[minimum,bank(stride,minimum).used])
co(29,...pick([[23,36,3120],[1560,2536],[6,624],[31,4096]],[[25,41,6400],[3024,5168],[16,6384],[34,3276]]))
co(33,...pick([[400,100,32800],[320,48800,12200],[76000,43200],[51,400]],[[480,120,48480],[480,77280,16100],[127200,78720],[75,480]]))

// Round robin, one tick at a time.
function rr(slice,late=false){
 const arrives=[0,1,3,6],cpu=pick([8,5,4,2],[9,5,5,2]),len=sum(cpu)
 const queue=[],finish=[],start=[]
 let count=0,switches=0,running=-1,spent=0
 for(let i=0;i<=len;i++){
 const arrival=arrives.indexOf(i)
 const done=running!==-1&&!cpu[running]
 if(arrival!==-1&&!late)queue.push(arrival)
 if(done)finish[running]=i
 else if(spent===slice)queue.push(running)
 if(arrival!==-1&&late)queue.push(arrival)
 if(i===len)break
 if(done||spent===slice||i===0){
 const id=queue.shift();if(i&&id!==running)switches++
 running=id;spent=0;count++;start[id]??=i
 }
 spent++;cpu[running]--
 }
 const turn=sum(finish)-sum(arrives)
 return {finish,count,switches,turn,response:sum(start)-sum(arrives),wait:turn-len}
}
const r=rr(3),s=rr(3,true),r2=rr(2)
os(1,[r.finish[1],r.finish[2],r.response],[r.wait,r.count,r.switches],[s.finish[0],s.finish[3],s.wait],[r2.response,r2.turn,r2.switches])
const ref=[1,2,3,4,1,2,5,1,2,3,4,5,...pick([3,2,6,5,1],[7,8,9,7,4,1,6])]
const wr=[2,5,7,10,14,16],a=memory(ref,1,3,wr,true),c=memory(ref,1,3,wr)
const disk=l=>4*l.m+7*l.w
os(5,[a.m,memory(ref,1,4,[],true).m,1],[a.w,c.w,disk(a)-disk(c)],pick([13,28,1],[15,30,0]),[faults(ref.slice(0,12)),faults(ref)])
const v=pick([1,1],[2,1]),p2=safe(v,2,[0,1]),p0=safe(v,0,[1,0])
const free=seq(v[0]+1).flatMap(x=>[0,1].filter(y=>safe([x,y])[1].length).map(y=>sum(v)-x-y))
os(9,[v[0]+4,5,safe(v)[1].length],[p2[0],p2[1].length],[p0[1].length,p0[1].filter(k=>k[0]===0).length,v[0]+1],[Math.max(...free),free.filter(k=>k===Math.max(...free)).length])
os(13,...pick([[3,0,0],[-4,-3,7],[4,3,3],[3,3,10]],[[3,1,0],[-3,-3,6],[3,3,3],[4,4,11]]))
const len=pick(2,257)*1024,visit=new Set()
for(let j=-10;j<len-10;j+=1){
 const idx=Math.floor(j/1024);visit.add(idx)
 if(idx<0)visit.add('single')
 else{visit.add('root');visit.add('leaf'+Math.floor(idx/256))}
}
const data=[...visit].filter(v=>typeof v==='number').length
os(17,pick([519,4,917],[776,4,917]),pick([1,0,3],[1,255,3]),[data,visit.size-data,visit.size],pick([2,0,521],[257,0,523]))
const h=pick(8,10)
function cow(order){
 const owners=seq(2*h+4).map(()=>[new Set('ABP')])
 const copies={},ns={A:seq(h),B:seq(h).map(x=>x+2),P:seq(h+2)}
 for(const id of order){
 if(id==='-'){owners.forEach(p=>p.forEach(x=>x.delete('A')));continue}
 copies[id]=0
 for(const i of ns[id]){
 const group=owners[i].find(x=>x.has(id))
 if(group.size>1){group.delete(id);copies[id]++;owners[i].push(new Set(id))}
 }}
 const physical=owners.flat().filter(x=>x.size)
 return {copies,total:physical.length,hist:[1,2,3].map(n=>physical.filter(x=>x.size===n).length)}
}
const f=cow('ABP'),exit=cow('A-BP')
os(21,[3*h+2,sum(Object.values(f.copies)),f.total],f.hist,[h,exit.copies.P,exit.total],Object.values(cow('PAB').copies))
const head=pick(53,60)
function schedule(xs){
 let pos=head,dist=0;const ends=[]
 for(const x of xs){dist+=Math.abs(pos-x);pos=x;if(x&&x!==199)ends.push(dist+2*(ends.length+1))}
 return {dist,ends}
}
const up=[65,76,108,148,187],down=[39,15,3],back=down.slice().reverse()
const look=schedule([...up,...down]),loop=schedule([...up,...back])
os(25,[schedule([...up,199,...down]).dist,look.dist,look.ends.at(-1)],[schedule([...up,199,0,...back]).dist,loop.dist,loop.ends[6]],[sum(look.ends),look.ends.at(-1)-look.ends[4]],[65,look.dist,3])
const page=pick(512,1024),pages=[page-1,page,page+1,page*page-1,page*page,page*page+1]
function tables(p){
 const levels=[1,2].map(k=>new Set(p.map(x=>Math.floor(x/page**k))).size)
 return [levels[0],1+sum(levels)]
}
const top=tables(pages),remaining=tables(pages.slice(0,4))[1],final=tables(pages.slice(b?4:3,4))[1]
const misses=memory([...pages,...pages,...pages],pick(4,8),pick(2,1)).m
os(29,[pick(39,43),...top],pick([1,151560,376831],[1,303112,753663]),[top[1]-remaining,remaining-final,final],[misses,18+misses*3])
os(33,...pick([[13,19,12],[10,17,9],[29,3,28],[5,13,13]],[[16,23,15],[12,21,11],[29,4,28],[5,15,15]]))
ds(1,...pick([[9,7,13],[4,2,1],[13,1,0],[18,16,3]],[[11,9,15],[6,2,2],[15,1,0],[21,19,4]]))
const nn=8+b,height=3+b,all=stacks(nn),allowed=all.filter(a=>a.h<=height),how=fn=>allowed.filter(fn).length
ds(5,[all.length,allowed.length],[how(x=>x.h===height),how(x=>x.h<height)],[how(x=>x.s[0]==2),how(x=>x.s[0]==height)],[how(x=>x.empty===nn),how(x=>x.empty===3)])
ds(9,...pick([[47,436],[1,4,288],[486,50],[229,11]],[[53,482],[1,4,316],[534,52],[250,9]]))
ds(13,...pick([[6,23,7],[47,9,1],[4,9],[23,7,47]],[[4,20,5],[36,7,1],[4,7],[20,5,36]]))
const w=3+b,original=graph(w),cut=graph(w,w+1,true),[weight,dist]=original.trees[0],choices=seq(12).map(i=>graph(w,i+1))
ds(17,[original.p.D[0].d,original.dist,original.tree],[weight,dist,dist-original.dist],[cut.trees[0][0],cut.dist],[1+choices.findIndex(g=>g.trees[0][2]==='AB,BC,CD,DE'&&g.trees[0][0]<g.trees[1][0]),1+choices.findIndex(g=>g.p.C[0].s==='ABC'&&g.p.C[0].d<g.p.C[1].d)])
ds(21,...pick([[143,457],[9,54],[55,34,54],[142,511,369]],[[232,935],[10,88],[89,55,88],[231,1023,792]]))
const packet=[[0,pick(4000,4800)]],mtu=pick(620,684),firstHop=transmit(packet,pick(1500,1300)),secondHop=transmit(firstHop,mtu),direct=transmit(packet,mtu)
const next=secondHop.findIndex(p=>p[0]===firstHop[2][0]),lost=secondHop[next-1]
cn(1,[firstHop.length,firstHop.at(-1)[0]/8,firstHop.at(-1)[1]+20],[secondHop.length,secondHop.at(-2)[0]/8,sum(secondHop.slice(0,-1).map(p=>20+p[1]))],[direct.length,20*(firstHop.length+secondHop.length-1-direct.length)],[lost[0],lost[1],secondHop[next][0]/8])
cn(5,...pick([[4294966296,4294967295,500],[4,2,56],[5000,1500,1000],[48,8500,8501]],[[4294966096,4294967295,600],[4,3,70],[6000,2400,1200],[60,12000,12001]]))
cn(9,...pick([[8,4,4],[4,16,3600],[14,9,20],[40,10,16]],[[10,4,5],[12,24,3600],[18,11,28],[48,12,16]]))
cn(13,...pick([[47,10,117],[3,35],[520,1154,16],[33,140]],[[57,12,189],[5,66],[620,1880,10],[35,212]]))
cn(17,...pick([[26,128,992],[4,4,9],[5,512,64],[960,434]],[[25,0,1008],[3,3,7],[5,512,128],[896,378]]))
cn(21,...pick([[9,3200,2],[3,2,5],[3,3,3],[3,2460,590400]],[[9,4800,2],[4,2,5],[1,4,1],[3,3660,878400]]))
assert.equal(seen.size,items.length)
}
console.log('PASS: '+counted+' answer vectors checked by independent simulations, enumerations and regression fixtures.')
