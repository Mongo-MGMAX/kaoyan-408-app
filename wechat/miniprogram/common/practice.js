// The app creates the session, and each subject supplies its own questions on demand.
function start(list,i=0,title='专项练习',results={}){
 if(!list[i])return
 const prev=this.flow
 this.flow={list,i,title,results}
 wx.navigateTo({url:'/'+list[i].s+'/index',fail:()=>{
  this.flow=prev
  wx.showToast({title:'请联网加载科目后重试',icon:'none'})
 }})
}
function resume(app,p){
 const saved=app.read('practiceList',[])
 const list=Array.isArray(saved)?saved.map(id=>app.byId[id]).filter(Boolean):[]
 const i=list.findIndex(q=>q.id===p.id)
 if(i<0)return start.call(app,[app.byId[p.id]],0,p.title,{[p.id]:p.answer||{}})
 const f=app.flow
 const results=f&&f.list.length===list.length&&f.list.every((q,j)=>q.id===list[j].id)?f.results:{[p.id]:p.answer||{}}
 start.call(app,list,i,p.title,results)
}
function practicePage(items){
 let app
 return {
 data:{letters:['A','B','C','D'],exam:false,running:false,card:false},
 onLoad(){
   app=getApp()
   this.f=app.flow
   if(!this.f){wx.switchTab({url:'/pages/bank/index'});return}
   if(!this.f.started){
    app.save('practiceList',this.f.list.map(q=>q.id))
    this.f.started=true
   }
   this.display()
 },
 remember(){
  if(!this.f||!this.q||this.f.finished)return
  const f=this.f,id=this.q.id
  if(f.list[f.i].id!==id)return
  app.save('recent',{type:'practice',id,title:f.title,day:f.title==='今日练习'?app.day():'',answer:f.results[id]||{}})
 },
 display(){
   const f=this.f,ref=f.list[f.i],q=items[ref.i],ans=f.results[q.id]||{}
   this.q=q
   this.remember()
   this.setData({title:f.title,q,i:f.i,length:f.list.length,progress:100*(f.i+1)/f.list.length,
    known:ans.reveal||ans.pick!=null,pick:ans.pick==null?-1:ans.pick,
    note:ans.note||'',saved:!!app.stats.stars[q.id],subject:app.labels[q.s],grades:Array.from({length:q.p+1},(_,n)=>n)})
   wx.pageScrollTo({scrollTop:0,duration:0})
 },
 answer(data){
  const f=this.f,id=this.q.id
  f.results[id]=Object.assign({},f.results[id],data)
   if(data.note==null)this.remember()
 },
 note(e){
  this.answer({note:e.detail.value})
  clearTimeout(this.delay);this.delay=setTimeout(()=>this.remember(),300)
 },
 onHide(){clearTimeout(this.delay);this.remember()},
 onUnload(){clearTimeout(this.delay);this.remember()},
 reveal(){this.answer({reveal:true});this.setData({known:true,note:(this.f.results[this.q.id]||{}).note||''})},
 choose(e){
   if(this.data.known)return
   const pick=Number(e.currentTarget.dataset.n)
   app.mark(this.q.id,pick===this.q.a)
   this.answer({pick});this.setData({pick,known:true})
 },
 grade(e){
   const pick=Number(e.currentTarget.dataset.n)
   app.mark(this.q.id,pick===this.q.p)
   this.answer({pick});this.setData({pick})
 },
 star(){
  app.stats.stars[this.q.id]=!this.data.saved;app.persist()
  this.setData({saved:!this.data.saved})
 },
 move(e){
   const f=this.f,j=f.i+Number(e.currentTarget.dataset.step)
   if(j>=f.list.length)return this.home()
   if(j<0)return
   const prev=f.i;f.i=j
   if(f.list[j].s!==this.q.s){
    wx.redirectTo({url:'/'+f.list[j].s+'/index',fail:()=>{f.i=prev;wx.showToast({title:'请联网加载下一科',icon:'none'})}})
   }else this.display()
 },
 home(){
   this.f.finished=true
   wx.removeStorageSync('p408:recent')
   wx.removeStorageSync('p408:practiceList')
   wx.navigateBack({delta:1})
 }
}}
practicePage.start=start
practicePage.resume=resume
module.exports=practicePage
