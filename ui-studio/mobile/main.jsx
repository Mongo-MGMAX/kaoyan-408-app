
import React,{useEffect,useState,useMemo,useRef,createContext,useContext} from 'react'
import {createRoot} from 'react-dom/client'
import {
  Sun,Library,GraduationCap,ClipboardList,UserRound,ChevronRight,ChevronLeft,ArrowRight,
  Bookmark,BookMarked,Undo2,Check,CheckCircle2,XCircle,Lightbulb,Clock3,PenLine,Search,
  Network,Cpu,Boxes,Monitor,Braces,FlaskConical,NotebookPen,Target,CloudOff,HardDrive,
  Share,Download,Timer,Grid2X2,Play,Pause,RotateCcw,FileText,TriangleAlert,ArrowUpRight
} from 'lucide-react'
import {ALL_INTERACTIVE_LESSONS as labs} from '@labs'
import {subjects,keys,dayKey,fresh,score,record,plan,objective,graded,total,left,submit,localPaper} from './study.mjs'
import {renderToString} from 'katex'
const Context=createContext(null), useApp=()=>useContext(Context)
const sections=[['home','今日',Sun],['bank','题库',Library],['study','学习',GraduationCap],['exam','考试',ClipboardList],['me','我的',UserRound]]
const icons={DS:Boxes,CO:Cpu,OS:Monitor,CN:Network}
const alpha='ABCD'
const base='408-pocket-1', localKey=base+'-papers'
const read=(k,f)=>{try{return JSON.parse(localStorage.getItem(k))||f}catch{return f}}
const persist=(k,o)=>{try{localStorage.setItem(k,JSON.stringify(o));return true}catch{return false}}
const dateShort=t=>new Date(t).toLocaleDateString('zh-CN',{month:'long',day:'numeric'})
const minutes=n=>[Math.floor(n/3600),Math.floor(n/60)%60,n%60].map(x=>String(x).padStart(2,'0')).join(':')
const answerable=q=>!q.year||q.status==='reviewed'
const label=q=>q.year?`${q.year} 年 · 第 ${q.num} 题`:q.v!=null?'冲刺 '+(q.v?'B':'A')+' 卷':subjects[q.s]
function useCache(){
 const [cache,set]=useState(window.study408Bundle?'内置题库可离线使用':'正在准备离线题库')
 useEffect(()=>{
  if(window.study408Bundle)return
  let live=true
  const done=s=>{if(live)set(s)}
  const fail=()=>done('当前仅在线可用')
  if(!('serviceWorker' in navigator))return fail()
  const timer=setTimeout(fail,45000)
  navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).then(()=>navigator.serviceWorker.ready).then(reg=>{
    const channel=new MessageChannel()
    channel.port1.onmessage=e=>{
      clearTimeout(timer)
      done(e.data===document.body.dataset.build?'离线题库已就绪':'关闭应用后重开以更新')
    }
    reg.active.postMessage('build',[channel.port2])
  }).catch(fail)
  return ()=>{live=false;clearTimeout(timer)}
 },[])
 return cache
}
function App({bank}){
 const [p,set]=useState(()=>({...fresh(),...read(base,{})}))
 const [packs,setPacks]=useState(()=>read(localKey,{}))
 const [fail,error]=useState(false)
 const [stack,navigate]=useState([{name:'home'}])
 const [day,today]=useState(dayKey())
 const [online,isOnline]=useState(navigator.onLine)
 const cache=useCache()
 const at=stack.at(-1),tab=stack[0].name
 const jump=next=>{navigate(next);window.scrollTo(0,0)}
 const root=name=>jump([{name}])
 const go=(name,params={})=>jump([...stack.slice(0,-1),{...at,scroll:window.scrollY},{name,...params}])
 const pop=()=>{if(stack.length<=1)return root('home');navigate(stack.slice(0,-1));requestAnimationFrame(()=>window.scrollTo(0,stack.at(-2).scroll||0))}
 const update=params=>navigate(st=>[...st.slice(0,-1),{...st.at(-1),...params}])
 const personal=useMemo(()=>Object.values(packs).flat(),[packs])
 const all=useMemo(()=>[...bank.data,...bank.sprint,...personal,...bank.exams.flatMap(m=>m.items)],[bank,personal])
 const dict=useMemo(()=>new Map(all.map(q=>[q.id,q])),[all])
 const daily=useMemo(()=>p.today?.day===day&&p.today.ids.every(id=>dict.has(id))?p.today:plan(bank.data,p.answers,day,bank.exams.flatMap(m=>m.items)),[p.today,day,dict])
 useEffect(()=>{if(p.today!==daily)set(x=>({...x,today:daily}))},[daily])
 useEffect(()=>{error(!persist(base,p))},[p])
 useEffect(()=>{
  const tick=()=>{
    today(dayKey())
    isOnline(navigator.onLine)
    set(x=>x.active&&!left(x.active)?submit(x,bank.exams):x)
  }
  const timer=setInterval(tick,1000)
  for(const t of ['focus','pageshow','online','offline'])window.addEventListener(t,tick)
  document.addEventListener('visibilitychange',tick);tick()
  return ()=>{clearInterval(timer);for(const t of ['focus','pageshow','online','offline'])window.removeEventListener(t,tick);document.removeEventListener('visibilitychange',tick)}
 },[])
 const available=all.filter(q=>answerable(q)&&!(p.active&&q.id.startsWith('m-'+p.active.paper+'-')))
 const wrong=available.filter(q=>p.answers[q.id]?.ok===false)
 const stars=all.filter(q=>p.stars[q.id])
 function practice(list,title,id,task=false) {
   if(!list.length)return
   go('practice',{ids:list.map(q=>q.id),title,i:Math.max(0,list.findIndex(q=>q.id===id)),task,results:{}})
 }
 const startDay=()=>practice(daily.ids.map(id=>dict.get(id)),'今日练习',daily.ids.find(id=>!daily.done.includes(id)),true)
 const value={p,set,bank,personal,packs,setPacks,dict,day,daily,online,cache,at,root,go,pop,update,practice,startDay,wrong,stars}
 const View={home:Home,bank:Bank,study:Study,exam:Exam,me:Me,practice:Practice,lab:Lab,lesson:Lesson,write:Write,run:Run,review:Review,imports:Imports,install:Install,collection:Collection}[at.name]
 const full=['run','practice','review','lab','lesson','write'].includes(at.name)
 return <Context.Provider value={value}>
   <main className={full?'full':''}>
    {fail&&<p role="alert" className="warning">存储空间不足，刚才的进度未能写入本机。</p>}
    {!online&&<div className="offline"><CloudOff size={14}/> 离线学习中</div>}
    <View key={at.name}/>
   </main>
   {!full&&<nav aria-label="主导航"><div>{sections.map(([name,text,Icon])=><button className={name===tab?'on':''} onClick={()=>root(name)} key={name} aria-current={name===tab?'page':undefined}><Icon size={23}/>{text}</button>)}</div></nav>}
 </Context.Provider>
}
function Head({title,sub,action}){return <header>{sub&&<span className="over">{sub}</span>}<div className="row"><h1>{title}</h1>{action}</div></header>}
function Top({children,action}){const {pop}=useApp();return <div className="top"><button aria-label="返回" className="icon" onClick={pop}><ChevronLeft size={25}/></button><b>{children}</b>{action||<span/>}</div>}
function Heading({children,detail,click}){return <div className="heading"><h2>{children}</h2>{click?<button className="link" onClick={click}>{detail}<ChevronRight size={16}/></button>:<small>{detail}</small>}</div>}
function Line({icon:I,title,detail,trail,onClick,tone='',disabled=false}){
 return <button className="line" onClick={onClick} disabled={disabled}>
  {I&&<i className={'tile '+tone}><I size={20}/></i>}
  <span className="grow"><b>{title}</b>{detail&&<small>{detail}</small>}</span>{trail!=null&&<small>{trail}</small>}<ChevronRight size={17}/></button>
}
function Progress({n,max}){return <div className="track"><div style={{width:(100*n/Math.max(max,1))+'%'}}/></div>}
function Seg({items,x,set}){return <div className="seg">{items.map((item,i)=><button key={i} aria-pressed={x===i} onClick={()=>set(i)}>{item}</button>)}</div>}
function Chips({items,x,set}){return <div className="chips">{items.map(([id,name])=><button key={id} aria-pressed={id===x} onClick={()=>set(id)}>{name}</button>)}</div>}
function Find({value,set,placeholder}){return <label className="search"><Search size={18}/><input type="search" value={value} onChange={e=>set(e.target.value)} placeholder={placeholder} aria-label={placeholder}/></label>}
function Grove(){
 return <svg className="grove" viewBox="0 0 150 143" aria-hidden="true">
   <path d="M-4 78Q55 21 163 29M34 146Q61 78 167 60M-10 110Q45 56 167 45" fill="none" stroke="#99efd3" strokeWidth=".6" opacity=".35"/>
   <path d="M73 101V39M34 65V53L73 32 115 53V67M14 95V86L34 74 53 86V96M94 95V86L115 74 135 86V96" fill="none" stroke="#b6efd0" strokeWidth="2.6" strokeLinejoin="round"/>
   {[ [73,29,12],[34,68,9],[115,68,9],[14,98,5],[53,98,5],[94,98,5],[135,98,5] ].map(([x,y,r],i)=><circle key={i} cx={x} cy={y} r={r} fill={i===0||i===4?'#ffcf84':i<3?'#f7fce9':'#8ee7c0'}/>)}
   <path d="M12 102Q45 94 73 111Q103 95 137 102L136 126Q105 119 73 139Q47 122 13 126Z" fill="#72d3b8"/>
   <path d="M17 98Q47 91 73 108V133Q46 115 17 120Z" fill="#fffde8"/><path d="M77 108Q104 91 132 98V120Q103 115 77 133Z" fill="#c3f5db"/>
   <path fill="#ffdc94" d="M132 18l2 6 6 2-6 2-2 6-2-6-6-2 6-2zM20 28l1 4 4 1-4 1-1 4-1-4-4-1 4-1z"/>
 </svg>
}
function Home(){
 const {p,daily,startDay,bank,go,root,wrong,stars,cache,day}=useApp()
 const count=daily.done.length,done=count===daily.ids.length
 const previous=Object.values(p.answers)
 const first=!previous.length
 const today=previous.filter(a=>a.day===day)
 const misses=daily.ids.filter(id=>p.answers[id]?.ok===false&&!daily.done.includes(id)).length
 const ongoing=p.active
 return <>
  <Head title="408 理科图鉴" sub={dateShort(Date.now())+'  '+new Date().toLocaleDateString('zh-CN',{weekday:'long'})}
    action={<button className="round" onClick={()=>go(window.study408Bundle?'imports':'install')} aria-label={window.study408Bundle?'导入试卷':'安装与离线'}><Download size={20}/></button>}/>
  <section className="daily">
   <Grove/><div className="mission"><span><Target size={16}/> 今日练习</span>
   <strong>{done?'今日已完成':<> {count} <em>/ {daily.ids.length} 题</em></>}</strong>
   <p>{done?'明天继续巩固薄弱考点':misses?'包含 '+misses+' 道待巩固错题':'四科混合 · 预计 10 分钟'}</p>
   <button onClick={startDay}>{done?'重新练习':count?'继续练习':'开始练习'}<ArrowRight size={17}/></button></div>
  </section>
  {ongoing&&<div className="list space"><Line icon={Timer} title="继续模拟考试" detail="倒计时仍在继续" onClick={()=>go('run')}/></div>}
  <div className="shortcuts">
   <button onClick={()=>go('collection',{type:'wrong'})}><Undo2/>错题本<strong>{wrong.length}</strong></button>
   <button onClick={()=>go('collection',{type:'star'})}><Bookmark/>收藏夹<strong>{stars.length}</strong></button>
  </div>
  <Heading detail="全部题库" click={()=>root('bank')}>四科专项</Heading>
  <div className="grid">{keys.map(s=>{
    const Icon=icons[s], qs=bank.data.filter(q=>q.s===s), n=qs.filter(q=>p.answers[q.id]).length
    return <button key={s} className={'subject '+s} onClick={()=>go('bank',{subject:s,fromHome:true})}>
     <div className="row"><i className={'tile '+s}><Icon size={21}/></i><ChevronRight size={16}/></div>
     <b>{subjects[s]}</b><small>{n} / {qs.length} 题</small><Progress n={n} max={qs.length}/>
    </button>
  })}</div>
  <Heading detail="学习中心" click={()=>root('study')}>动手学</Heading>
  <div className="list">
   <Line icon={FlaskConical} tone="OS" title="交互实验" detail="调参数，逐步看算法怎么运行" trail={labs.length+' 例'} onClick={()=>go('study',{mode:0})}/>
   <Line icon={NotebookPen} tone="CO" title="常考手写" detail="只写核心函数，再对照参考解" trail={bank.hand.length+' 题'} onClick={()=>go('study',{mode:2})}/>
  </div>
  <p className="note center">{!first&&'今天已练 '+today.length+' 题 · '}{cache}</p>
 </>
}

function List({items,empty='这里还没有内容',render}){
 const [limit,more]=useState(30)
 if(!items.length)return <p className="empty">{empty}</p>
 return <><div className="list">{items.slice(0,limit).map(render)}</div>{items.length>limit&&<button className="minor wide" onClick={()=>more(limit+30)}>再看 {Math.min(30,items.length-limit)} 项</button>}</>
}
function Questions({items,title}){
 const {p,practice}=useApp()
 return <List items={items} empty="没有符合条件的题目" render={(q,i)=>
  <Line key={q.id} title={q.t||q.b.slice(0,32)} detail={label(q)+' · '+(q.o?'单选':'综合')+' · '+q.p+' 分'}
    trail={p.answers[q.id]?(p.answers[q.id].ok?<CheckCircle2 className="good" size={18}/>:<XCircle className="bad" size={18}/>):p.stars[q.id]?<Bookmark size={16}/>:null}
    onClick={()=>practice(items,title,q.id)}/>}/>
}
const subjectOptions=[['','全部'],...keys.map(k=>[k,k==='CO'?'计组':k==='CN'?'计网':subjects[k]])]
function Bank(){
 const {bank,at,update,personal,p,practice,go,packs}=useApp()
 const {mode=0,subject='',term='',kind=0,year='',variant=0}=at
 const source=[bank.data,bank.sprint,personal][mode]
 const filtered=source.filter(q=>(!subject||q.s===subject)&&(!term||(q.t+' '+q.b).toLowerCase().includes(term.trim().toLowerCase()))&&
   (mode!==1||q.v===variant)&&(mode!==2||!year||String(q.year)===year)&&
   (!kind||[true,!!q.o,!q.o,!p.answers[q.id]][kind]))
 const title=subject?subjects[subject]:['专项题库','综合冲刺','历年真题'][mode]
 return <>
  {at.fromHome?<Top>专项练习</Top>:null}
  <Head title="题库" action={<button className="link" onClick={()=>go('imports')}><Download size={17}/> 本地导入</button>}/>
  <Seg items={['四科专项','冲刺 A/B','历年真题']} x={mode} set={mode=>update({mode,term:'',subject:'',kind:0})}/>
  {mode===2&&!personal.length?<section className="panel space"><FileText className="good" size={28}/><h2>带上自己的历年卷</h2><p>导入桌面版的 2021 至 2027 年单年试卷，试卷只保存在本机。</p><button className="primary" onClick={()=>go('imports')}>选择试卷文件</button></section>:<>
  <Find value={term} set={term=>update({term})} placeholder="搜考点、题干，如 缺页、链表"/>
  <Chips items={subjectOptions} x={subject} set={subject=>update({subject})}/>
  {mode===1&&<Seg items={['A 卷 · 首练','B 卷 · 迁移']} x={variant} set={variant=>update({variant})}/>}
  {mode===2&&<Chips items={[[ '', '全部年份' ],...Object.keys(packs).reverse().map(y=>[y,y])]} x={year} set={year=>update({year})}/>}
  <div className="row filter"><select aria-label="按题型筛选" value={kind} onChange={e=>update({kind:+e.target.value})}>{['全部题型','单选题','综合题','未练习'].map((k,i)=><option key={k} value={i}>{k}</option>)}</select><small>{filtered.length} 题</small><button className="link" disabled={!filtered.length} onClick={()=>practice(filtered,title,filtered.find(q=>!p.answers[q.id])?.id)}>顺序练习 <ArrowRight size={16}/></button></div>
  <Questions items={filtered} title={title}/></>}
 </>
}
function Collection(){
 const {at,wrong,stars,practice}=useApp()
 const miss=at.type==='wrong',title=miss?'错题本':'收藏夹',items=miss?wrong:stars
 return <><Top>{title}</Top>{items.length?<><button className="primary wide space" onClick={()=>practice(items,title)}>开始复习 · {items.length} 题</button><Questions items={items} title={title}/></>:<p className="empty">{miss?'暂时没有错题，答对后会自动移出。':'做题时点右上角的书签，就能在这里找到。'}</p>}</>
}
function Rich({value}){
 if(!value)return null
 const str=String(value)
 return <div className="rich">{str.split(/(\$\$[\s\S]*?\$\$|\$[^$\n]+\$|\*\*[^*\n]+\*\*|```[\s\S]*?```|`[^`\n]+`)/g).map((s,i)=>{
   if(s.startsWith('```'))return <pre key={i}>{s.slice(3,-3).replace(/^(c(pp)?|python|java|text)\s*\n/,'')}</pre>
   if(s.startsWith('`'))return <code key={i}>{s.slice(1,-1)}</code>
   if(s.startsWith('**'))return <b key={i}>{s.slice(2,-2)}</b>
   if(s.startsWith('$')&&s.endsWith('$')&&s.length<1200){
    const n=s.startsWith('$$')?2:1
    try{return <span key={i} className="math" dangerouslySetInnerHTML={{__html:renderToString(s.slice(n,-n),{output:'mathml',trust:false,strict:'ignore',maxSize:20,maxExpand:100,displayMode:n===2})}}/>}catch{}
   }
   return s
 })}</div>
}
function Figure({f}){
 if(!f)return null
 if(f.nodes){
  const node=id=>f.nodes.find(n=>n.id===id)
  return <div className="picture"><svg viewBox={`0 0 ${f.width} ${f.height}`} role="img" aria-label="题干示意图">
   <defs><marker id="head" orient="auto" markerWidth="7" markerHeight="7" refX="6" refY="3"><path d="M0,0L6,3 0,6" fill="currentColor"/></marker></defs>
   {f.edges.map((e,i)=>{
    const a=node(e.from),b=node(e.to);if(!a||!b)return null
    const k=24/Math.max(1,Math.hypot(b.x-a.x,b.y-a.y))
    return <g key={i}><line x1={a.x} y1={a.y} x2={b.x+(a.x-b.x)*k} y2={b.y+(a.y-b.y)*k} stroke="currentColor" strokeWidth="3" markerEnd={e.directed?'url(#head)':undefined}/><text x={(a.x+b.x)/2} y={(a.y+b.y)/2-8}>{e.label??e.weight}</text></g>
   })}
   {f.nodes.map(n=><g key={n.id}><circle cx={n.x} cy={n.y} r="23" fill="var(--tint)" stroke="var(--accent)" strokeWidth="3"/><text x={n.x} y={n.y+9}>{n.label}</text></g>)}
   </svg></div>
 }
 const rows=f.rows?[f.cols,...f.rows]:f.bits?f.bits.map(b=>[b.label,b.cells.join(' ')]):f.events?f.events.map(e=>[f.lanes[e.from],'→',f.lanes[e.to],e.label]):[f.items||[]]
 return <div className="picture"><table><tbody>{rows.map((r,i)=><tr key={i}>{r.map((v,j)=><td key={j}>{String(v)}</td>)}</tr>)}</tbody></table></div>
}
function Question({q,choice,onChoose,locked=false,blind=false}){
 const flag=q.status==='disputed'?'答案有争议，供对照，不计入练习。':q.year&&q.status!=='reviewed'?'回忆版待核对，供对照，不计入练习。':''
 return <>
  <div className="meta">{blind?subjects[q.s]:label(q)} · {q.o?'单项选择':'综合题'} · {q.p} 分</div>
  {flag&&<p className="warning">{flag}</p>}
  {!blind&&q.t&&q.t!==q.b&&<h2 className="qtitle">{q.t}</h2>}
  <div className="stem"><Rich value={q.b}/></div>
  {q.code&&<pre>{q.code}</pre>}<Figure f={q.figure}/>
  {q.o&&<div className="options">{q.o.map((text,i)=>{
    const display=locked&&!blind,sel=i===choice,good=display&&q.a===i
    return <button key={i} disabled={locked} aria-pressed={sel} className={good?'right':sel?display?'incorrect':'selected':''} onClick={()=>onChoose(i)}><span>{alpha[i]}</span><Rich value={text}/>{good?<Check size={18}/>:sel&&display?<XCircle size={18}/>:null}</button>
  })}</div>}
 </>
}
function Explanation({q,choice}){
 const correct=choice===q.a
 const steps=q.steps||[]
 return <section className="panel detail">
  <h3 className={q.o&&!correct?'bad':'good'}><Lightbulb size={18}/>{q.o?(choice==null?'本题未答':correct?'回答正确':'再想一想')+' · 参考答案 '+alpha[q.a]:'解题思路'}</h3>
  <Rich value={q.why||'请按下列参考解自行核对。'}/>
  {q.math&&!q.why?.includes(q.math)&&<Rich value={'$$'+q.math+'$$'}/>}
  {steps.length>0&&!steps.every(x=>q.why?.includes(x[1]))&&<><h3>评分要点</h3>{steps.map(([v,s],i)=><div className="point" key={i}><b>{v} 分</b><Rich value={s}/></div>)}</>}
  {q.sol&&q.sol!==q.why&&<details><summary>完整参考解</summary><pre>{q.sol}</pre></details>}
 </section>
}
function Mark({q,x,set}){return <section className="panel detail"><h3>给自己的作答评分</h3><div className="marks">{Array.from({length:q.p+1},(_,i)=><button key={i} aria-pressed={x===i} onClick={()=>set(i)}>{i}</button>)}</div></section>}
function Practice(){
 const {at,p,set,dict,update,pop,day,daily}=useApp()
 const {ids,title,i,task,results}=at,q=dict.get(ids[i])
 const data=results[q.id]||{},choice=data.choice
 const known=choice!=null,star=!!p.stars[q.id]
 function patch(x){update({results:{...results,[q.id]:{...data,...x}}})}
 function answer(value){
  if(q.o&&known)return
  patch({choice:value})
  if(!answerable(q))return
  set(prev=>({...prev,answers:{...prev.answers,[q.id]:record(prev.answers,q,value,day)},today:daily.ids.includes(q.id)?{...daily,done:[...new Set([...daily.done,q.id])]}:daily}))
 }
 function move(j){update({i:j});window.scrollTo(0,0)}
 return <><Top action={<button className="icon" aria-label={star?'取消收藏':'收藏'} onClick={()=>set({...p,stars:{...p.stars,[q.id]:!star}})}><Bookmark size={22} fill={star?'currentColor':'none'}/></button>}>{title} · {i+1}/{ids.length}</Top>
 <Progress n={i+1} max={ids.length}/>
 <Question q={q} choice={choice} locked={known} onChoose={answer}/>
 {!q.o&&<><textarea className="draft" value={data.note||''} placeholder="写下思路或在纸上完成，再核对评分点。" aria-label="综合题作答" onChange={e=>patch({note:e.target.value})}/>{!data.reveal&&<button className="primary wide" onClick={()=>patch({reveal:true})}>查看解析与评分点</button>}</>}
 {(known||data.reveal)&&<><Explanation q={q} choice={choice}/>{!q.o&&answerable(q)&&<Mark q={q} x={choice} set={answer}/>}</>}
 <div className="dock"><button className="minor" disabled={!i} onClick={()=>move(i-1)}>上一题</button>
  {i+1<ids.length?<button className="primary" onClick={()=>move(i+1)}>下一题 <ArrowRight size={18}/></button>:<button className="primary" onClick={pop}>{task?'返回今日':'返回列表'}</button>}
 </div></>
}

function Study(){
 const {p,bank,at,update,go}=useApp()
 const {mode=0,term='',subject=''}=at
 const match=s=>s.toLowerCase().includes(term.trim().toLowerCase())
 const pool=[labs,bank.course,bank.hand][mode]
 const list=pool.map((l,i)=>[l,i]).filter(([l])=>mode===0?(!subject||l.subject===subject)&&match(l.title):mode===1?l.some(t=>match(t.name+' '+t.group)):match(l.title+' '+l.group))
 return <><Head title="学习" sub="408 理科图鉴"/>
  <Seg items={['交互实验','代码课','常考手写']} x={mode} set={mode=>update({mode,term:'',subject:''})}/>
  <Find value={term} set={term=>update({term})} placeholder={['搜索实验，如 补码','搜索课程，如 指针','搜索手写题，如 反转'][mode]}/>
  {!mode&&<Chips items={subjectOptions} x={subject} set={subject=>update({subject})}/>}
  <Heading detail={mode===0?list.length+' 例':mode===1?list.length+' 单元 · 每单元 5 题':list.length+' 题'}>{['分步推演','C / C++ 读代码','手写自查'][mode]}</Heading>
  <List items={list} render={([l,i])=>mode===0?<Line key={l.id} icon={icons[l.subject]} title={l.title} tone={l.subject} detail={subjects[l.subject]} trail={p.completed['L'+l.id]?'已学':''} onClick={()=>go('lab',{i})}/>:mode===1?<Line key={i} title={(i+1)+' · '+l[0].name} detail={l[0].group} trail={l.filter(f=>p.completed[f.id]).length+'/5'} onClick={()=>go('lesson',{i,j:0})}/>:<Line key={l.id} title={l.title} detail={l.group} trail={p.completed['H'+l.id]?'已自查':p.draft[l.id]?'有草稿':''} onClick={()=>go('write',{i})}/>}/>
 </>
}
function Finish({id}){
 const {set,p}=useApp(),done=p.completed[id]
 return <button className="minor wide" aria-pressed={!!done} onClick={()=>set({...p,completed:{...p.completed,[id]:!done}})}>{done?<><Check size={17}/> 已完成</>:'标记完成'}</button>
}
function Scene({scene:s}){
 if(!s)return null
 return <div className="scene">
  {s.headline&&<b>{s.headline}</b>}
  {s.nodes&&<Figure f={{...s,width:700,height:280,nodes:s.nodes.map(n=>({...n,label:n.val}))}}/>}
  {s.timerText&&<p>发送方 → 接收方 · {s.timerText}</p>}
  {s.activeAnchors&&<p>MUX · {String(s.muxSelect)} → {s.activeAnchors.join(' → ')}</p>}
  {s.bars?.map((b,i)=><div className="bar" key={i}><small>{b.label} ｜ {b.start} – {b.end}</small><div className="track"><div style={{marginLeft:b.start/s.maxTime*100+'%',width:(b.end-b.start)/s.maxTime*100+'%'}}/></div></div>)}
  {s.flow?.length>0&&<div className="flow">{s.flow.map((c,i)=><div className={c.tone} key={i}><b>{c.label}</b> {c.sub}</div>)}</div>}
  {[s.cells,s.row2].map((cells,row)=>cells?.length>0?<div className="cells" key={row}>{cells.map((c,i)=><div key={i} className={c.tone}><small>{c.label}</small><b>{String(c.value)}</b></div>)}</div>:null)}
  {s.formula&&<div className="formula">{s.formula}</div>}
  {s.metrics?.map((m,i)=><div className="stat" key={i}><small>{m.k}</small><b>{String(m.v)}</b></div>)}
 </div>
}
function Lab(){
 const {at}=useApp(),l=labs[at.i],controls=l.controls||[]
 const init=()=>Object.fromEntries(controls.map(c=>[c.id,c.defaultValue]))
 const [vals,input]=useState(init),[step,move]=useState(0),[formal,switchMode]=useState(0),[playing,play]=useState(false)
 const steps=useMemo(()=>l.buildSteps?l.buildSteps(vals):l.steps,[vals])
 const s=steps[step],end=step===steps.length-1
 useEffect(()=>{
   if(!playing)return
   if(end){play(false);return}
   const handle=setTimeout(()=>move(step+1),3500)
   return ()=>clearTimeout(handle)
 },[step,playing,end])
 function adjust(c,x){input({...vals,[c.id]:x});move(0);play(false)}
 return <><Top>{subjects[l.subject]} · 实验</Top><h2>{l.title}</h2>
 <Seg items={['故事讲解','考研推导']} x={formal} set={switchMode}/>
 {controls.length>0&&<details className="params"><summary>调整实验参数 · {controls.length} 项</summary>{controls.map(c=><label key={c.id}>
  <span>{c.label}</span>{c.kind==='range'?<><b>{vals[c.id]}</b><input type="range" min={c.min} max={c.max} step={c.step} value={vals[c.id]} onChange={e=>adjust(c,+e.target.value)}/></>:<select value={vals[c.id]} onChange={e=>adjust(c,c.options.find(o=>String(o.value)===e.target.value).value)}>{c.options.map(o=><option key={o.value} value={o.value}>{o.label}</option>)}</select>}</label>)}
 <button className="link" onClick={()=>{input(init());move(0);play(false)}}><RotateCcw size={15}/> 恢复默认</button></details>}
 <div className="panel space"><div className="row"><span className="good">第 {step+1} / {steps.length} 步</span><button className="link" onClick={()=>{if(end)move(0);play(!playing)}}>{playing?<><Pause size={16}/> 暂停</>:<><Play size={16}/> {end?'重播':'自动播放'}</>}</button></div>
 <Progress n={step+1} max={steps.length}/><p>{formal?s.formalAction:s.kidAction}</p>
 <Scene scene={s.sceneState} key={step}/><p>{formal?s.formalWhy:s.kidWhy}</p>
 {s.analogyBoundary&&<p className="warning">{s.analogyBoundary.whereItBreaks} {s.analogyBoundary.examTruth}</p>}
 {formal&&s.sceneState?.invariant&&<p className="note">{s.sceneState.invariant}</p>}</div>
 <div className="dock"><button className="minor" disabled={!step} onClick={()=>{move(step-1);play(false)}}>上一步</button>{end?<Finish id={'L'+l.id}/>:<button className="primary" onClick={()=>{move(step+1);play(false)}}>下一步 <ArrowRight size={17}/></button>}</div></>
}
function Lesson(){
 const {bank,at,update,p}=useApp(),{i,j}=at
 const list=bank.course[i],l=list[j]
 const [q,yes,no,line,why,task]=l.guess
 const options=l.id.split('').reduce((n,c)=>n+c.charCodeAt(0),0)%2?[yes,no]:[no,yes]
 function change(j){update({j,choice:null});window.scrollTo(0,0)}
 return <><Top>第 {i+1} 单元 · {l.language==='cpp'?'C++':'C'}</Top>
  <Chips items={list.map((f,k)=>[k,(k+1)+(p.completed[f.id]?' ✓':'')])} x={j} set={change}/>
  <h2>{l.name}</h2><pre>{l.code}</pre>{l.stdin&&<p className="note">样例输入　{l.stdin}</p>}
  <h3>{q}</h3><div className="options">{options.map((o,k)=><button className={at.choice==null?'':o===yes?'right':k===at.choice?'incorrect':''} onClick={()=>update({choice:k})} key={k}><span>{alpha[k]}</span><Rich value={o}/></button>)}</div>
  {at.choice!=null&&<section className="panel detail"><h3 className="good">{options[at.choice]===yes?'猜对了':'对照关键行'} · {line}</h3><Rich value={why}/>{l.stdout!=null&&<><h3>示例输出</h3><pre>{l.stdout}</pre></>}<Rich value={task}/></section>}
  <div className="dock"><Finish id={l.id}/>{j<4&&<button className="primary" onClick={()=>change(j+1)}>下一题</button>}</div>
 </>
}
function Write(){
 const {p,set,bank,at}=useApp(),l=bank.hand[at.i]
 const [reveal,show]=useState(false)
 const code=p.draft[l.id]??l.starter
 return <><Top>常考手写 · 自查</Top>
  <h2>{l.title}</h2><p>{l.prompt}</p><small>{l.target} · {l.format}</small>
  <textarea className="draft code" aria-label="手写代码" value={code} maxLength={18000} spellCheck="false" autoCapitalize="none" autoCorrect="off" onChange={e=>set({...p,draft:{...p.draft,[l.id]:e.target.value}})}/>
  <small>草稿保存在本机。手机版用样例自查，编译评测请用桌面版。</small>
  <Heading>测试样例</Heading>
  <div className="list">{l.cases.map(([name,stdin,stdout],i)=><details key={i}><summary>{name}</summary><small>输入</small><pre>{stdin}</pre><small>期望输出</small><pre>{stdout}</pre></details>)}</div>
  <button className="primary wide space" onClick={()=>show(!reveal)}>{reveal?'收起参考解':'对照参考解'}</button>
  {reveal&&<><p>{l.explain}</p><pre>{l.solution}</pre><Finish id={'H'+l.id}/></>}</>
}

function Exam(){
 const {bank,p,go,at,update,set}=useApp()
 const chosen=bank.exams.find(m=>m.id===at.preview)
 const recent=p.history.filter(graded).slice(0,3).map(t=>total(bank.exams.find(m=>m.id===t.paper),t))
 function start(){
  const now=Date.now()
  set({...p,active:{paper:chosen.id,started:now,deadline:now+180*60000,answers:{},index:0}})
  go('run')
 }
 return <><Head title="模拟考试" sub="全真计时 · 180 分钟"/>
  {p.active?<div className="list"><Line icon={Timer} title="继续未交卷的考试" detail="退出后计时继续，到时自动交卷" onClick={()=>go('run')}/></div>:
  chosen?<section className="panel"><h2>{chosen.name}</h2><p>单选 40 题共 80 分，综合 7 题共 70 分。交卷后按要点给综合题自评，全部完成后计入总分。</p><small>开始后持续计时，进度保存在这台设备。</small><div className="row space"><button className="minor" onClick={()=>update({preview:null})}>重选</button><button className="primary" onClick={start}>开始计时</button></div></section>:
  <section className="panel"><h2>目标 125 / 150</h2><p className="note">{recent.length?'最近已评完的 '+recent.length+' 次成绩为 '+recent.join('、')+' 分，含综合题自评分。':'单选争取 70 分，综合题争取 55 分。'}</p><Progress n={recent.filter(x=>x>=125).length} max={3}/><small>最近 3 次达标 {recent.filter(x=>x>=125).length} 次</small></section>}
  {!p.active&&!chosen&&<><Heading detail="每套 47 题">选择试卷</Heading><div className="list">{bank.exams.map((m,i)=><Line key={m.id} icon={ClipboardList} tone={i?'CO':'DS'} title={m.name||'模拟卷 '+(i+1)} onClick={()=>update({preview:m.id})}/>)}</div></>}
  <Heading detail="本机最近 30 次">考试记录</Heading>
  <List items={p.history} empty="交卷后可在这里回看解析。" render={t=>{
   const m=bank.exams.find(m=>m.id===t.paper)
   return <Line key={t.started} title={m.name} detail={dateShort(t.started)+' · '+(graded(t)?'含自评':'待评 '+(7-Object.keys(t.marks).length)+' 题')} trail={graded(t)?total(m,t)+' / 150':'单选 '+objective(m,t)+'/80'} onClick={()=>go('review',{id:t.started})}/>
  }}/>
 </>
}
function Clock({t}){
 const [s,seconds]=useState(left(t))
 useEffect(()=>{const h=setInterval(()=>seconds(left(t)),500);return ()=>clearInterval(h)},[t.deadline])
 return <span className={s<600?'bad':'good'}>{minutes(s)}</span>
}
function CardGrid({m,t,i,move,review=false}){
 return <div className="cardgrid">{m.items.map((q,j)=>{
  const x=t.answers[j],present=q.o?x!=null:!!x?.trim()
  const isDone=q.o||t.marks?.[j]!=null
  const kind=review?isDone?score(q,q.o?x:t.marks[j])===q.p?'right':'incorrect':'':present?'selected':''
  return <button key={j} aria-pressed={i===j} onClick={()=>move(j)} className={kind}>{j+1}</button>
 })}</div>
}
function Run(){
 const {p,set,bank,go,root}=useApp(),t=p.active
 const [card,open]=useState(false),[confirm,ask]=useState(false)
 if(!t)return <><Top>考试结束</Top><section className="panel"><h2>已交卷</h2><p>选择题已评分，可继续核对综合题。</p><button className="primary" onClick={()=>root('exam')}>查看考试记录</button></section></>
 const m=bank.exams.find(m=>m.id===t.paper),i=t.index,q=m.items[i],choice=t.answers[i]
 function patch(data){set(prev=>prev.active&&left(prev.active)?{...prev,active:{...prev.active,...data}}:submit(prev,bank.exams))}
 function move(index){patch({index});open(false);ask(false);window.scrollTo(0,0)}
 function answer(x){patch({answers:{...t.answers,[i]:x}})}
 const count=Object.values(t.answers).filter(x=>String(x).trim().length).length
 return <><Top action={<button className="icon" aria-label="答题卡" onClick={()=>{open(!card);ask(false);window.scrollTo(0,0)}}><Grid2X2 size={20}/></button>}><Clock t={t}/>　{i+1}/47</Top>
 {confirm?<section className="panel"><h2>确认交卷？</h2><p>已作答 {count} 题，还有 {47-count} 题未在手机上填写。交卷后不能改答案。</p>
  <div className="row"><button className="minor" onClick={()=>ask(false)}>继续作答</button><button className="primary" onClick={()=>{set(prev=>submit(prev,bank.exams));root('exam')}}>确认交卷</button></div></section>:
 card?<><h2>答题卡</h2><p className="note">已填写 {count} / 47 题，退出后继续计时。</p><CardGrid m={m} t={t} i={i} move={move}/><button className="primary wide" onClick={()=>ask(true)}>交卷</button></>:
 <><Progress n={i+1} max={47}/><Question q={q} choice={choice} onChoose={answer} blind/>
 {!q.o&&<textarea className="draft long" value={choice||''} aria-label="综合题答案" placeholder="在这里作答或写在纸上，交卷后自评。" maxLength={8000} onChange={e=>answer(e.target.value)}/>}
 <div className="dock"><button className="minor" disabled={!i} onClick={()=>move(i-1)}>上一题</button><button className="link" onClick={()=>{ask(true);window.scrollTo(0,0)}}>交卷</button><button className="primary" onClick={()=>i<46?move(i+1):open(true)}>{i<46?'下一题':'答题卡'}</button></div></>}
 </>
}
function Review(){
 const {p,set,bank,at,update,practice,go}=useApp()
 const t=p.history.find(t=>t.started===at.id),m=bank.exams.find(m=>m.id===t.paper)
 const i=at.i??null,q=m.items[i]
 const move=i=>{update({i});window.scrollTo(0,0)}
 function mark(n){set({...p,answers:{...p.answers,[q.id]:record(p.answers,q,n,dayKey())},history:p.history.map(h=>h===t?{...h,marks:{...h.marks,[i]:n}}:h)})}
 const wrong=m.items.filter((q,i)=>q.o&&t.answers[i]!==q.a)
 const weak=keys.map(s=>[s,wrong.filter(q=>q.s===s).length]).sort((a,b)=>b[1]-a[1])[0][0]
 return <><Top action={q?<button aria-label="回到答题卡" className="icon" onClick={()=>move(null)}><Grid2X2 size={20}/></button>:null}>{q?'考后复盘 · '+(i+1)+'/47':'考试复盘'}</Top>
 {!q?<><section className="panel"><h2>{graded(t)?total(m,t)+' / 150 分':'单选 '+objective(m,t)+' / 80 分'}</h2><p className="note">{graded(t)?'含综合题自评 · 单选 '+objective(m,t)+' 分':'尚有 '+(7-Object.keys(t.marks).length)+' 道综合题待自评，暂不计算总分。'}</p>
 {!graded(t)&&<button className="primary" onClick={()=>move(m.items.findIndex((q,i)=>i>=40&&t.marks[i]==null))}>继续自评</button>}
 </section>
 <Heading detail="点题号看解析">答题卡</Heading><CardGrid m={m} t={t} move={move} review/>
 {wrong.length>0&&<div className="list"><Line icon={Undo2} title={'重做单选错题 · '+wrong.length+' 题'} detail="包含未作答题目" onClick={()=>practice(wrong,'考后重练')}/><Line icon={icons[weak]} title={'重点练习 · '+subjects[weak]} detail="本卷单选失分最多的科目" onClick={()=>go('bank',{subject:weak,fromHome:true})}/></div>}</>:
 <><Question q={q} locked choice={t.answers[i]}/>{!q.o&&<><h3>我的答案</h3><pre>{t.answers[i]||'未在手机填写'}</pre></>}<Explanation q={q} choice={t.answers[i]}/>{!q.o&&<Mark q={q} x={t.marks[i]} set={mark}/>}
 <div className="dock"><button className="minor" onClick={()=>move(null)}>看总分</button>{i<46&&<button className="primary" onClick={()=>move(i+1)}>下一题</button>}</div></>}
 </>
}

function Me(){
 const {p,stars,wrong,go,cache,personal}=useApp()
 const done=Object.values(p.answers), mastered=done.filter(a=>a.ok).length
 return <><Head title="我的学习" sub="本机记录"/>
  <section className="panel summary"><div><strong>{done.length}</strong><small>练习题数</small></div><div><strong>{done.length?Math.round(100*mastered/done.length)+'%':'—'}</strong><small>最近答对率</small></div><div><strong>{p.history.length}</strong><small>已交卷</small></div></section>
  <Heading>复习</Heading>
  <div className="list"><Line icon={Undo2} title="错题本" trail={wrong.length} onClick={()=>go('collection',{type:'wrong'})}/><Line icon={BookMarked} title="收藏夹" trail={stars.length} onClick={()=>go('collection',{type:'star'})}/><Line icon={Clock3} title="考试记录" onClick={()=>go('exam')}/></div>
  <Heading>设备与题库</Heading>
  <div className="list">{!window.study408Bundle&&<Line icon={Download} title="添加到 iPhone 主屏幕" detail={cache} onClick={()=>go('install')}/>}<Line icon={HardDrive} title="本地试卷" trail={personal.length+' 题'} onClick={()=>go('imports')}/></div>
  <p className="note">答题、草稿和导入的试卷只保存在本机。{window.study408Bundle?'删除应用也会清除这些数据。':'清除网站数据会丢失记录。建议先从主屏幕图标打开，再开始练习。'}</p>
 </>
}
function Install(){
 const {cache}=useApp()
 const installed=window.navigator.standalone||window.matchMedia('(display-mode: standalone)').matches
 return <><Top>安装与离线</Top>
  <section className="panel center"><img className="logo" src="./touch.png" width="76" height="76" alt=""/><h2>408 理科图鉴</h2><p className="good">{installed?'已独立打开 · ':''}{cache}</p></section>
  <Heading>在 iPhone 上使用</Heading>
  <div className="list steps"><div><Share size={21}/>用 Safari 打开此页，点「分享」。</div><div><Grid2X2 size={21}/>选择「添加到主屏幕」，如有「作为网页 App 打开」选项，请开启它，再点「添加」。</div><div><HardDrive size={21}/>从主屏幕打开，保持联网，等「我的」里显示「离线题库已就绪」再断网。</div></div>
  <p className="note">主屏幕和浏览器可能使用不同的本机存储。建议固定从图标打开。若缓存被系统清理，请联网重新打开。</p></>
}
function Imports(){
 const {packs,setPacks,go}=useApp()
 const [msg,notice]=useState(''),[busy,lock]=useState(false)
 async function pick(e){
  const files=Array.from(e.target.files||[]);e.target.value=''
  if(!files.length)return
  if(files.length>7)return notice('一次最多导入 7 份试卷。')
  lock(true)
  try{
   const next={...packs},seen=new Set()
   for(const f of files){
    if(f.size>2*1024*1024)throw Error('文件过大，请选择单年的 JSON 试卷。')
    const {year,items}=localPaper(JSON.parse((await f.text()).replace(/^\uFEFF/,'')))
    if(seen.has(year))throw Error('同一年只选一份试卷。')
    seen.add(year);next[year]=items
   }
   if(!persist(localKey,next))throw Error('设备空间不足，未导入。')
   setPacks(next);notice('已导入 '+seen.size+' 份试卷，仅保存在本设备。')
  }catch(err){notice(err instanceof SyntaxError?'文件格式错误，请选择原始 JSON 文件。':err.message)}finally{lock(false)}
 }
 return <><Top>本地试卷</Top><section className="panel"><h2>导入历年真题</h2><p>在桌面项目的 <code>content/banks</code> 中，选择自己有权使用的 <code>paper-年份.json</code>，通过「文件」传到 iPhone。支持 2021 至 2027 年。</p>
  <label className="primary upload"><Download size={18}/>{busy?'正在检查…':'从文件选择'}<input type="file" accept=".json,application/json" multiple disabled={busy} onChange={pick}/></label>
  <p className="note">同年导入会替换原卷。未核定与有争议的题只供对照。</p>
  {msg&&<p role="status">{msg}</p>}</section>
  {!!Object.keys(packs).length&&<><Heading>已导入</Heading><div className="list">{Object.keys(packs).reverse().map(y=><Line key={y} icon={FileText} title={y+' 年 · 47 题'} onClick={()=>go('bank',{mode:2,year:y,fromHome:true})}/>)}</div></>}</>
}
const root=createRoot(document.getElementById('root'))
async function boot(){
 try{
  if(window.study408Bundle){root.render(<App bank={window.study408Bundle}/>);return}
  const response=await fetch('./bank.json?v='+document.body.dataset.build)
  if(!response.ok)throw Error('missing bank')
  const bank=await response.json()
  if(!bank.data?.length)throw Error('empty bank')
  root.render(<App bank={bank}/>)
 }catch{
  root.render(<main className="startup"><TriangleAlert size={36}/><h2>暂时打不开题库</h2><p>首次使用请联网打开并完成登录。</p><button className="primary" onClick={()=>location.reload()}>重新加载</button></main>)
 }
}
boot()
