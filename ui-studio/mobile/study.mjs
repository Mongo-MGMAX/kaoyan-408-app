
export const subjects={DS:'数据结构',CO:'计算机组成原理',OS:'操作系统',CN:'计算机网络'}
export const keys=Object.keys(subjects)
export const dayKey=(d=new Date())=>[d.getFullYear(),d.getMonth()+1,d.getDate()].join('-')
export const fresh=()=>({answers:{},stars:{},completed:{},draft:{},history:[],today:null,active:null})
export const score=(q,x)=>q.o ? +(q.a===x)*q.p : Math.min(q.p,Math.max(0,Number(x)||0))
export function record(answers,q,choice,day) {
 const prev=answers[q.id]||{}
 const ok=score(q,choice)===q.p
 return {...prev,choice,ok,day,tries:(prev.tries||0)+1,errors:(prev.errors||0)+Number(!ok)}
}
function hash(key) {
 let n=0
 for (let c of key) n=(n*31+c.charCodeAt(0))>>>0
 return n
}
// A reproducible daily queue with at least one question per subject. Frozen on first visit.
export function plan(questions,answers,day,exams=[]) {
 const weak=new Set(questions.filter(q=>answers[q.id]?.ok===false&&q.k).map(q=>q.k))
 const missed=exams.filter(q=>answers[q.id]?.ok===false)
 const weights=Object.fromEntries(keys.map(s=>[s,missed.filter(q=>q.s===s).length]))
 for(const q of missed)if(q.k)weak.add(q.k)
 const priority=q=> {
  const a=answers[q.id]
  return (a?.day===day?5:a?.ok===false?0:a?.ok?4:weak.has(q.k)?1:2)
    +hash(day+'/'+q.id+'x'+day)%997/1000-Math.min(.6,weights[q.s]*.06)
 }
 const pool=questions.filter(q=>q.o).map(q=>[q,priority(q)]).sort((a,b)=>a[1]-b[1]).map(([q])=>q)
 const ids=new Set(keys.map(s=>pool.find(q=>q.s===s)?.id).filter(Boolean))
 for (const q of pool) { if(ids.size>=10)break;ids.add(q.id) }
 return {day,ids:[...ids],done:[]}
}
export const objective=(m,t)=>m.items.slice(0,40).reduce((n,q,i)=>n+score(q,t.answers[i]),0)
export const graded=t=>Object.keys(t.marks).length===7
export const total=(m,t)=>objective(m,t)+Object.values(t.marks).reduce((a,b)=>a+b,0)
export const left=(t,now=Date.now())=>Math.max(0,Math.ceil((t.deadline-now)/1000))
export function submit(prev,exams){
 const t=prev.active
 if(!t)return prev
 const submitted=Math.min(Date.now(),t.deadline),answers={...prev.answers}
 const m=exams.find(m=>m.id===t.paper)
 for(let i=0;i<40;i++){
   const q=m.items[i]
   answers[q.id]=record(answers,q,t.answers[i]??null,dayKey(new Date(submitted)))
 }
 return {...prev,answers,active:null,history:[{...t,submitted,marks:{}},...prev.history].slice(0,30)}
}
// Only copy the text, numbers and relationships that the inline renderer needs.
function diagram(f){
 if(!f)return
 const txt=v=>['string','number'].includes(typeof v)?String(v).slice(0,300):''
 const list=x=>Array.isArray(x)?x.slice(0,128):[]
 const strings=x=>list(x).map(txt)
 const coord=v=>Number.isFinite(v)&&Math.abs(v)<5000?v:0
 switch(f.kind){
  case 'tree':case 'graph':
   return {width:Math.max(100,coord(f.width)),height:Math.max(80,coord(f.height)),
    nodes:list(f.nodes).map(n=>({id:txt(n.id),label:txt(n.label),x:coord(n.x),y:coord(n.y)})),
    edges:list(f.edges).map(e=>({from:txt(e.from),to:txt(e.to),label:txt(e.label??e.weight),directed:!!e.directed}))}
  case 'table':return {cols:strings(f.cols),rows:list(f.rows).map(strings)}
  case 'bits':return {bits:list(f.bits).map(b=>({label:txt(b.label),cells:strings(b.cells)}))}
  case 'stack':return {items:strings(f.items)}
  case 'timeline':return {lanes:strings(f.lanes),events:list(f.events).map(e=>({from:coord(e.from),to:coord(e.to),label:txt(e.label)}))}
 }
}
// Rebuild the minimal display model. Imported packs are data only, never code or HTML.
export function localPaper(rows) {
 const year=rows?.[0]?.examYear
 if(!Array.isArray(rows)||rows.length!==47||!Number.isInteger(year)||year<2021||year>2027)throw Error('请选择 2021 至 2027 年的完整单年卷，每卷 47 题。')
 const str=x=>typeof x==='string'?x:''
 const items=rows.slice().sort((a,b)=>a.slot-b.slot).map((r,i)=>{
   const o=i<40&&Array.isArray(r.options)?r.options.map(x=>str(x.textMd)):undefined
   const a=o?r.options.findIndex(x=>x.id===r.correctOptionId):-1
   if(r.examYear!==year||r.slot!==i+1||!keys.includes(r.subject)||!str(r.stemText)||!Number.isInteger(r.points)||r.points<=0||r.points>20||
    (i<40&&(o?.length!==4||a<0||o.some(x=>!x))))throw Error(year+' 年第 '+(i+1)+' 题字段不完整，请检查原文件。')
   return {id:'local-'+year+'-'+(i+1),s:r.subject,p:r.points,t: str(r.title)||'第 '+(i+1)+' 题',b:r.stemText,
    o,a,why:str(r.analysisMd),sol:str(r.acceptedSolutions?.[0]?.codeOrSteps),code:str(r.codeSnippet),
    year,num:i+1,status:str(r.reviewStatus),figure:diagram(r.figure)}
 })
 return {year,items}
}
