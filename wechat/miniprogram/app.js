const catalog=require('./catalog')
const guide=require('./guide')
const practicePage=require('./common/practice')
const labels={DS:'数据结构',CO:'计算机组成原理',OS:'操作系统',CN:'计算机网络'}
const ids=Object.keys(labels)
function day(){const d=new Date();return [d.getFullYear(),d.getMonth()+1,d.getDate()].join('-')}
function noise(s){let v=5381;for(let i=0;i<s.length;i++)v=(v*33+s.charCodeAt(i))>>>0;return v%1009/1010}
function read(key,f){try{return wx.getStorageSync('p408:'+key)||f}catch(e){return f}}
function save(key,v){try{wx.setStorageSync('p408:'+key,v)}catch(e){wx.showToast({title:'存储不足，进度未保存',icon:'none'})}}
App({
 labels,ids,guide,catalog,read,save,day,
 onLaunch(){this.restore()},
 restore(){
  this.flow=null
  this.nextSection=null
  this.stats=Object.assign({answers:{},stars:{},completed:{},history:[]},read('stats',{}))
  this.active=read('exam',null)
  this.byId=Object.create(null)
  for(const q of catalog)this.byId[q.id]=q
  this.sync()
 },
 onShow(){if(this.stats)this.sync()},
 sync(){
  if(this.active&&this.active.deadline<=Date.now())this.submit()
  const key=day(),s=this.stats
  if(s.today&&s.today.key===key&&Array.isArray(s.today.ids)&&s.today.ids.length===10&&Array.isArray(s.today.done)&&s.today.ids.every(id=>this.byId[id]))return
  const weak=new Set(catalog.filter(q=>s.answers[q.id]===false&&q.k).map(q=>q.k))
  const losses=(s.history[0]||{}).losses||{}
  const pool=catalog.filter(q=>q.single&&!q.g).map(q=>{
    const a=s.answers[q.id],rank=a===false?0:a===true?3:weak.has(q.k)?1:2
    return {q,rank:rank+noise(q.id+'#'+key)-Math.min(.6,(losses[q.s]||0)*.06)}
  }).sort((a,b)=>a.rank-b.rank)
  const chosen=new Set(ids.map(k=>pool.find(p=>p.q.s===k).q.id))
  for(const x of pool){if(chosen.size===10)break;chosen.add(x.q.id)}
  s.today={key,ids:Array.from(chosen),done:[]}
  this.persist()
 },
 persist(){save('stats',this.stats)},
 clearStudy(){
  this.sync()
  if(this.active)return false
  const keys=wx.getStorageInfoSync().keys.filter(k=>k.startsWith('p408:'))
  for(const k of keys)wx.removeStorageSync(k)
  this.restore()
  return true
 },
 mark(id,correct){
  this.sync()
  const s=this.stats
  s.answers[id]=correct
  if(s.today.ids.includes(id)&&!s.today.done.includes(id))s.today.done.push(id)
  this.persist()
 },
 practice:practicePage.start,
 // Only store native page state. Never save an arbitrary URL or include drafts in a link.
 lastStudy(){
  const p=read('recent',null)
  if(!p)return null
  if(p.type==='practice'){
   const q=this.byId[p.id]
   if(!q||(p.day&&p.day!==day()))return null
   return {title:q.t,label:labels[q.s]+' · '+p.title}
  }
  const groups={lab:guide.labs,course:guide.course,hand:guide.hand}
  const list=groups[p.type],entry=Array.isArray(list)&&list[p.i]
  if(!entry||entry.title!==p.title||!Number.isInteger(p.i))return null
  const label=p.type==='lab'?'交互实验 · 第 '+(p.step+1)+' 步':p.type==='course'?'代码课 · 第 '+(p.step+1)+' / 5 题':'常考手写 · 本机草稿'
  return {title:entry.title,label}
 },
 resumeStudy(){
  if(!this.lastStudy())return wx.showToast({title:'请从目录重新选择',icon:'none'})
  const p=read('recent',{})
  if(p.type==='practice')return practicePage.resume(this,p)
  wx.navigateTo({url:(p.type==='lab'?'/lab/index':'/code/index')+'?i='+p.i+'&hand='+(p.type==='hand'?1:0)+'&resume=1'})
 },
 complete(id){
   const done=this.stats.completed
   done[id]=!done[id];this.persist();return done[id]
 },
 start(paper,items){
   const started=Date.now()
   this.active={paper,started,deadline:started+10800000,index:0,answers:{},keys:items.slice(0,40).map(q=>[q.s,q.a])}
   save('exam',this.active)
 },
 submit(){
   const t=this.active
   if(!t)return
   const losses={},wrong=[]
   t.keys.forEach(([s,k],i)=>{if(t.answers[i]!==k){wrong.push(i);losses[s]=(losses[s]||0)+1}})
   const result={id:t.started,paper:t.paper,losses,wrong,marks:{},points:80-2*wrong.length}
   save('review'+t.started,t.answers)
   const history=this.stats.history
   this.stats.history=[result,...history.filter(h=>h.id!==result.id)]
   if(this.stats.history.length>20){const old=this.stats.history.pop();wx.removeStorageSync('p408:review'+old.id)}
   this.persist()
   this.active=null
   wx.removeStorageSync('p408:exam')
   return result
 }
})
