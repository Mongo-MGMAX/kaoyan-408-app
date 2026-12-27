// Page modules can be registered before the app instance finishes launching.
const guide=require('../guide')
const all=require('../catalog')
const info=require('../public-info')
const opts=['全部','数据结构','计组','操作系统','计网']
const categories=['四科专项','冲刺 A 卷','冲刺 B 卷','错题本','收藏夹']
const routes=['home','bank','learn','exams','profile']
const shareTitles=['408 理科图鉴 · 四科每日练习','408 理科图鉴 · 四科专项题库','408 理科图鉴 · 交互实验与 C/C++ 练习']
module.exports = function section(tab){
 let app
 return {
 ...(shareTitles[tab]?{
   onShareAppMessage(){return {title:shareTitles[tab],path:'/pages/'+routes[tab]+'/index',imageUrl:'/logo.png'}}
 }:{}),
 data:{tab,categories,opts,subjects:[],mode:0,kind:0,sub:0,query:'',learn:['交互实验','代码课','常考手写'],papers:guide.exams,info},
 onLoad(){this.limit=24;app=getApp()},
 onShow(){
  const target=app.nextSection
  if(target&&target.tab===tab){
   app.nextSection=null
   this.limit=24
   this.setData({query:'',sub:target.sub,mode:target.mode,kind:target.kind})
   wx.pageScrollTo({scrollTop:0,duration:0})
  }
  this.refresh()
 },
 refresh(){
  app=getApp()
  if(!app.stats)app.restore()
  app.sync()
  if(tab===1||tab===2){this.filter();return}
  const s=app.stats,d=s.today,subjects=app.ids.map((id,i)=>{
   const qs=all.filter(q=>!q.g&&q.s===id)
   const n=qs.filter(q=>s.answers[q.id]!=null).length
   return {id,name:app.labels[id],i:i+1,n,count:qs.length,percent:Math.round(n*100/qs.length)}
  })
  const a=Object.values(s.answers),today=new Date()
  const history=s.history.map(h=>{
    const d=new Date(h.id),n=Object.keys(h.marks).length
    return {...h,title:guide.exams[h.paper].title,date:(d.getMonth()+1)+' 月 '+d.getDate()+' 日',pending:7-n,score:h.points+Object.values(h.marks).reduce((a,b)=>a+b,0)}
  })
  this.setData({subjects,n:d.done.length,date:(today.getMonth()+1)+' 月 '+today.getDate()+' 日　星期'+'日一二三四五六'[today.getDay()],
    wrong:a.filter(x=>!x).length,star:Object.values(s.stars).filter(Boolean).length,total:a.length,
    rate:a.length?Math.round(a.filter(Boolean).length*100/a.length)+'%':'—',history,active:!!app.active,
    recent:app.lastStudy(),examPosition:app.active?app.active.index+1:0,
    hit:history.filter(h=>!h.pending).slice(0,3).filter(h=>h.score>=125).length})
  this.filter()
 },
 change(e){
   const d=e.currentTarget.dataset
   if(d.tab!=null&&Number(d.tab)!==tab){
    const t=Number(d.tab)
    if(!routes[t])return
    const target={tab:t,mode:Number(d.mode||0),kind:Number(d.kind||0),sub:Number(d.sub||0)}
    app.nextSection=target
    return wx.switchTab({url:'/pages/'+routes[t]+'/index',fail:()=>{
      if(app.nextSection===target)app.nextSection=null
      wx.showToast({title:'暂时无法打开，请重试',icon:'none'})
    }})
   }
   this.limit=24
   const next=d.sub!=null?{}:{query:'',sub:0}
   if(d.kind!=null)next.kind=Number(d.kind)
   if(d.mode!=null)next.mode=Number(d.mode)
   if(d.sub!=null)next.sub=Number(d.sub)
   this.setData(next);this.filter();wx.pageScrollTo({scrollTop:0,duration:0})
 },
 query(e){this.limit=24;this.setData({query:e.detail.value});this.filter()},
 filter(){
  const {tab,mode,query,sub,kind}=this.data,s=app.stats
  if(tab!==1&&tab!==2)return
  const hit=query.trim().toLowerCase()
  if(tab===1){
   this.list=all.filter(q=>(mode===3?s.answers[q.id]===false:mode===4?s.stars[q.id]:q.g===mode)&&(!sub||q.s===app.ids[sub-1])&&(q.t+' '+(q.k||'')+' '+app.labels[q.s]).toLowerCase().includes(hit))
   this.setData({len:this.list.length,rows:this.list.slice(0,this.limit).map(q=>({title:q.t,sub:app.labels[q.s]+' · '+(q.single?'单选':'综合'),status:s.answers[q.id]==null?'':s.answers[q.id]?'已掌握':'待复习'}))})
  }else{
   this.list=[guide.labs,guide.course,guide.hand][kind].filter(q=>q.title.toLowerCase().includes(hit)&&(!sub||kind!==0||q.sub===app.ids[sub-1]))
   this.setData({len:this.list.length,rows:this.list.slice(0,this.limit).map(q=>({title:q.title,sub:app.labels[q.sub]||q.sub,status:kind===1?Array.from({length:5},(_,j)=>s.completed['c'+q.i+'-'+j]).filter(Boolean).length+'/5':s.completed[(kind===0?'l':'h')+q.i]?'已完成':''}))})
  }
 },
 onReachBottom(){if(this.list&&this.limit<this.list.length){this.limit+=24;this.filter()}},
 daily(){
  app.sync()
  const d=app.stats.today
  app.practice(d.ids.map(x=>app.byId[x]),Math.max(0,d.ids.findIndex(id=>!d.done.includes(id))),'今日练习')
 },
 resume(){app.resumeStudy()},
 about(){wx.navigateTo({url:'/pages/about/index'})},
 resetProgress(){
  app.sync()
  if(app.active)return wx.showModal({title:'模拟考试正在进行',content:'请先交卷，再清空本机记录。',showCancel:false})
  wx.showModal({
   title:'清空本机学习记录？',confirmText:'确认清空',confirmColor:'#b23d30',
   content:'将删除本机的答题记录、收藏、考试记录、进度和草稿。清空后无法恢复。',
   success:r=>{
    if(!r.confirm)return
    try{
     if(!app.clearStudy())return
     this.refresh()
     wx.showToast({title:'本机记录已清空',icon:'none'})
    }catch(e){
     app.restore();this.refresh()
     wx.showToast({title:'部分记录未能清空，请重试',icon:'none'})
    }
   }
  })
 },
 open(e){
  const i=Number(e.currentTarget.dataset.i),{tab,kind,mode}=this.data,q=this.list[i]
  if(tab===1)return app.practice(this.list,i,categories[mode])
  wx.navigateTo({url:(kind===0?'/lab/index':'/code/index')+'?i='+q.i+'&hand='+(kind===2?1:0)})
 },
 exam(e){
  const d=e.currentTarget.dataset
  if(d.review)return wx.navigateTo({url:'/exam/index?review='+d.review})
  if(app.active)return wx.navigateTo({url:'/exam/index'})
  if(d.i==null)return this.refresh()
  wx.showModal({title:'开始 180 分钟模拟考试？',content:'单选 40 题计 80 分，综合 7 题计 70 分。离开页面后仍计时，到期自动交卷。',confirmText:'开始计时',confirmColor:'#006c60',success:r=>{if(r.confirm)wx.navigateTo({url:'/exam/index?i='+d.i})}})
 }
 }
}
