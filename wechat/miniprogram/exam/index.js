const bank = require('./bank.js')
const app = getApp()
function time(ms){const s=Math.max(0,Math.ceil(ms/1000));return [Math.floor(s/3600),Math.floor(s/60)%60,s%60].map(x=>('0'+x).slice(-2)).join(':')}
Page({
 data:{letters:['A','B','C','D'],exam:true,card:false,running:true,length:47},
 onLoad(opts){
   if(opts.review)return this.review(Number(opts.review))
   if(!app.active&&opts.i!=null)app.start(Number(opts.i),bank[Number(opts.i)].items)
   if(!app.active){this.home();return}
   const t=app.active
   this.test=t;this.items=bank[t.paper].items;this.answers=t.answers;this.display(t.index)
 },
 onShow(){
  if(!this.test||this.record)return
  clearInterval(this.timer);this.timer=setInterval(()=>this.tick(),1000);this.tick()
 },
 onHide(){clearInterval(this.timer)},
 onUnload(){clearInterval(this.timer)},
 tick(){
   if(!this.test||this.record)return
   const remain=this.test.deadline-Date.now()
   if(!app.active||remain<=0){this.finish();return}
   this.setData({clock:time(remain)})
 },
 review(id){
  clearInterval(this.timer)
  const h=app.stats.history.find(r=>r.id===id)
  if(!h)return this.home()
  this.record=h;this.items=bank[h.paper].items;this.answers=app.read('review'+id,{})
  this.setData({running:false,title:'考后复盘',known:true})
  this.display(0);this.card()
 },
 display(i){
  const q=this.items[i],value=q.o?this.answers[i]:this.record&&this.record.marks[i]
  const visible=this.record?q:{s:q.s,o:q.o,b:q.b,p:q.p,code:q.code||'',diagram:q.diagram||''}
  this.setData({q:visible,subject:app.labels[q.s],i,pick:value==null?-1:value,note:q.o?'':this.answers[i]||'',card:false,progress:100*(i+1)/47,grades:Array.from({length:q.p+1},(_,j)=>j)})
  if(!this.record&&app.active){this.test.index=i;app.save('exam',this.test)}
  wx.pageScrollTo({scrollTop:0,duration:0})
 },
 answer(v){
  if(this.record)return
  if(!app.active||this.test.deadline<=Date.now())return this.finish()
  this.answers[this.data.i]=v
  app.save('exam',this.test)
  if(typeof v==='number')this.setData({pick:v})
 },
 choose(e){this.answer(Number(e.currentTarget.dataset.n))},
 note(e){this.answer(e.detail.value)},
 grade(e){
  if(!this.record||this.data.i<40)return
  const n=Number(e.currentTarget.dataset.n)
  this.record.marks[this.data.i]=n;app.persist();this.setData({pick:n})
 },
 move(e){
  const j=this.data.i+Number(e.currentTarget.dataset.step)
  if(j<0)return
  if(j===47)return this.card()
  this.display(j)
 },
 nextMark(){const i=this.items.findIndex((q,j)=>j>=40&&this.record.marks[j]==null);if(i>=0)this.display(i)},
 jump(e){this.display(Number(e.currentTarget.dataset.to))},
 toggleCard(){if(this.data.card)this.display(this.data.i);else this.card()},
 card(){
  const r=this.record
  const cells=this.items.map((q,j)=>{
    const a=this.answers[j]
    if(!r)return a!=null&&String(a).trim()?'selected':''
    if(j<40)return a===q.a?'right':'incorrect'
    return r.marks[j]==null?'':r.marks[j]===q.p?'right':'incorrect'
  })
  const marks=r?Object.values(r.marks):[]
  this.setData({card:true,cells,count:cells.filter(Boolean).length,pending:7-marks.length,points:r?r.points:0,total:r?r.points+marks.reduce((x,y)=>x+y,0):0})
  wx.pageScrollTo({scrollTop:0,duration:0})
 },
 handIn(){
  if(this.record)return
  const n=Object.values(this.answers).filter(a=>String(a).trim()).length
  wx.showModal({title:'确认交卷？',content:'已填写 '+n+' 题，交卷后不能再更改作答。',confirmText:'确认交卷',confirmColor:'#006c60',success:r=>{if(r.confirm&&!this.record)this.finish()}})
 },
 finish(){
   clearInterval(this.timer)
   if(this.record)return
   if(app.active&&app.active.started===this.test.started)app.submit()
   this.review(this.test.started)
 },
 home(){wx.navigateBack({delta:1})}
})
