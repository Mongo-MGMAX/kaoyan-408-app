const bank = require('./bank.js')
const labs = bank.ALL_INTERACTIVE_LESSONS
let app
Page({
 data:{formal:0,params:false,types:['故事讲解','考研推导'],playing:false},
 onLoad({i,resume}){
  app=getApp()
  this.index=Number(i)
  this.lab=labs[this.index]
  if(!this.lab){wx.switchTab({url:'/pages/learn/index'});return}
  this.key='l'+this.index
  this.setData({name:this.lab.title,subject:app.labels[this.lab.subject],done:!!app.stats.completed[this.key]})
  const p=resume==='1'&&app.read('recent',{})
  if(p&&p.type==='lab'&&p.i===this.index&&p.title===this.lab.title){
   this.setData({formal:p.formal===1?1:0})
   return this.restore(p)
  }
  this.restore({})
 },
 reset(){this.restore({})},
 restore(p){
  this.values={}
  for(const c of this.lab.controls||[]){
   const v=(p.values||{})[c.id]
   const valid=c.kind==='range'?Number.isFinite(v)&&v>=c.min&&v<=c.max:(c.options||[]).some(o=>o.value===v)
   this.values[c.id]=valid?v:c.defaultValue
  }
  this.update(p.step)
 },
 remember(){
  app.save('recent',{type:'lab',title:this.lab.title,i:this.index,values:this.values,formal:this.data.formal,step:this.data.i})
 },
 update(pos=0){
  this.stop()
  const controls=(this.lab.controls||[]).map(c=>Object.assign({},c,{value:this.values[c.id],pos:c.options?c.options.findIndex(o=>o.value===this.values[c.id]):0}))
  this.steps=this.lab.buildSteps?this.lab.buildSteps(this.values):this.lab.steps
  this.setData({controls})
  this.show(Number.isInteger(pos)&&pos>=0&&pos<this.steps.length?pos:0)
 },
 show(i){
  const step=this.steps[i],s=step.sceneState||{},max=this.steps.length
  const bars=(s.bars||[]).map(b=>Object.assign({},b,{offset:100*b.start/s.maxTime,length:100*(b.end-b.start)/s.maxTime}))
  const nodes=(s.nodes||[]).map(n=>n.val+' (BF '+n.bf+')').join('　')
  this.setData({step,s,bars,nodes,i,max,progress:100*(i+1)/max,anchor:(s.activeAnchors||[]).join(' → ')})
  this.remember()
  if(i+1===max)this.stop()
 },
 mode(e){this.setData({formal:Number(e.currentTarget.dataset.i)});this.remember()},
 params(){this.setData({params:!this.data.params})},
 adjust(e){
  const c=this.data.controls[e.currentTarget.dataset.i]
  this.values[c.id]=c.kind==='range'?Number(e.detail.value):c.options[Number(e.detail.value)].value
  this.update()
 },
 move(e){
  this.stop()
  const n=this.data.i+Number(e.currentTarget.dataset.by)
  if(n>=0&&n<this.steps.length)this.show(n)
 },
 stop(){clearInterval(this.timer);if(this.data.playing)this.setData({playing:false})},
 play(){
  if(this.data.playing)return this.stop()
  if(this.data.i+1===this.steps.length)this.show(0)
  this.setData({playing:true})
  this.timer=setInterval(()=>{if(this.data.i+1<this.steps.length)this.show(this.data.i+1);else this.stop()},3600)
 },
 onHide(){this.stop()},onUnload(){clearInterval(this.timer)},
 done(){this.setData({done:app.complete(this.key)})}
})
