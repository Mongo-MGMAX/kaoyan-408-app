const bank = require('./bank.js')
const {course,hand} = bank
let app
Page({
 data:{letters:['A','B'],numbers:[1,2,3,4,5],reveal:false},
 onLoad({i,hand:h,resume}){
  app=getApp()
  this.i=Number(i)
  this.writing=h==='1'
  if(!Number.isInteger(this.i)||!(this.writing?hand:course)[this.i]){
   wx.switchTab({url:'/pages/learn/index'});return
  }
  if(this.writing){
   const item=hand[this.i]
   this.key='h'+this.i
   const old=app.read('draft'+this.i,{})
   this.setData({item,writing:true,code:old.code==null?item.starter:old.code,done:!!app.stats.completed[this.key]})
   app.save('recent',{type:'hand',i:this.i,title:app.guide.hand[this.i].title})
  }else{
   const p=resume==='1'&&app.read('recent',{})
   if(p&&p.type==='course'&&p.i===this.i&&Number.isInteger(p.step)&&course[this.i][p.step])this.show(p.step,p.pick)
   else this.show(0)
  }
 },
 remember(){
  app.save('recent',{type:'course',title:app.guide.course[this.i].title,i:this.i,step:this.data.j,pick:this.data.pick})
 },
 show(j,oldPick=-1){
  const item=course[this.i][j],g=item.guess
  this.key='c'+this.i+'-'+j
  const correct=(this.i*13+j*7)%2
  const pick=oldPick===0||oldPick===1?oldPick:-1
  this.setData({item,title:item.name,code:item.code,guess:g,options:correct?[g[2],g[1]]:[g[1],g[2]],correct,j,pick,done:!!app.stats.completed[this.key]})
  this.remember()
  wx.pageScrollTo({scrollTop:0,duration:0})
 },
 switchTo(e){this.show(Number(e.currentTarget.dataset.j))},
 next(){if(this.data.j<4)this.show(this.data.j+1);else wx.navigateBack({delta:1})},
 guess(e){this.setData({pick:Number(e.currentTarget.dataset.n)});this.remember()},
 edit(e){this.draft=e.detail.value;clearTimeout(this.delay);this.delay=setTimeout(()=>this.save(),300)},
 save(){if(this.writing&&this.draft!=null)app.save('draft'+this.i,{code:this.draft})},
 onHide(){this.save()},
 onUnload(){clearTimeout(this.delay);this.save()},
 reveal(){this.setData({reveal:!this.data.reveal})},
 done(){this.setData({done:app.complete(this.key)})}
})
