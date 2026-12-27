// Run with Node 22+ from wechat/. Only mock storage is used. No WeChat login or remote calls.
const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path')
const vm=require('node:vm'),{execFileSync}=require('node:child_process')
const base=path.join(__dirname,'miniprogram')
const conf=require('./miniprogram/app.json')
const sitemap=require('./miniprogram/sitemap.json')
const routes=['home','bank','learn','exams','profile'].map(name=>'pages/'+name+'/index')
assert.deepEqual(conf.tabBar.list.map(t=>t.pagePath),routes)
assert.equal(conf.lazyCodeLoading,'requiredComponents')
const publicRoutes=routes.slice(0,3)
assert.deepEqual(sitemap.rules,[...publicRoutes.map(page=>({action:'allow',page})),{action:'disallow',page:'*'}])
for(const id of [...conf.pages,...conf.subPackages.flatMap(p=>p.pages.map(v=>p.root+'/'+v))]){
 for(const ext of ['js','json','wxml'])assert(fs.existsSync(path.join(base,id+'.'+ext)),id+' missing '+ext)
}
const files=fs.readdirSync(base,{recursive:true,withFileTypes:true}).filter(e=>e.isFile()).map(e=>'./'+path.relative(base,path.join(e.parentPath,e.name)).replaceAll('\\','/'))
const size={}
for(const p of files){
 const data=fs.readFileSync(path.join(base,p))
 const key=conf.subPackages.find(g=>p.startsWith('./'+g.root+'/'))?.root||'main'
 size[key]=(size[key]||0)+data.length
 assert(/\.(?:js|json|wxml|wxss|png)$/.test(p)&&!/(?:paper-\d|\.private\.|\.config\.|\.draft\.|\.local\.)/.test(p),p)
 assert(!/paper-\d|user_local_only|personal_local_pack|private\.config|__BU2026_SOURCE|wx\.(?:request|uploadFile|downloadFile|login|getUserProfile|getLocation|connectSocket)\(|<web-view|wx\.cloud\.|wx[0-9a-f]{16}|-----BEGIN (?:RSA )?PRIVATE KEY/i.test(data.toString()),p)
}
for(const [p,n] of Object.entries(size))assert(n<2097152,p+' exceeds 2 MiB')
const tools=process.env.WX_COMPILERS||'D:/WechatDevTools/resources/app.asar.unpacked/node_modules/wcc-exec'
let wcc
const compile=(bin,files)=>execFileSync(path.join(tools,bin),files,{cwd:base,encoding:'utf8',maxBuffer:5e6})
if(fs.existsSync(path.join(tools,'wcc.exe'))){
 const wx=compile('wcc.exe',files.filter(s=>s.endsWith('.wxml')))
 assert(compile('wcsc.exe',['./app.wxss']).length>300)
 const ctx={window:{},console,__WXML_GLOBAL__:{ops_cached:{},ops_set:{},ops_init:{},ops_values:{},ops:[],modules:{}},__wxAppCode__:{}}
 vm.runInNewContext(wx,ctx); wcc=ctx.$gwx
}
let app,handler,to='',views=0
const cache=new Map()
global.App=x=>app=x
global.getApp=()=>app
global.Page=x=>handler=x
global.wx={
 getStorageInfoSync:()=>({keys:Array.from(cache.keys())}),
 getStorageSync:k=>structuredClone(cache.get(k)),
 setStorageSync:(k,v)=>{assert(Buffer.byteLength(JSON.stringify(v))<1048576);cache.set(k,structuredClone(v))},
 removeStorageSync:k=>cache.delete(k),navigateTo:e=>to=e.url,redirectTo:e=>to=e.url,
 switchTab:e=>{assert(routes.includes(e.url.slice(1)));to=e.url},
 navigateBack:()=>to='back',pageScrollTo(){},showToast(e){throw Error(e.title)},
 showModal(e){e.success({confirm:true})}
}
const tap=dataset=>({currentTarget:{dataset}}),input=value=>({detail:{value}})
function page(p,opts={}){
 const f=path.join(base,p+'.js')
 delete require.cache[f];handler=null;require(f);assert(handler,p)
 const x={...handler,data:structuredClone(handler.data),setData(d){Object.assign(this.data,structuredClone(d))}}
 x.onLoad?.(opts);x.onShow?.();return x
}
function check(p,x,expected) {
 if(!wcc)return
 const html=wcc('./'+p+'.wxml')(x.data,{})
 const out=JSON.stringify(html)
 assert(out.includes(expected),p+' missing '+expected)
 views++
}
require('./miniprogram/app.js');app.onLaunch();app.onShow()
const home=page('pages/home/index')
check('pages/home/index',home,'今日学习')
const bankPage=page(routes[1]),learn=page(routes[2]),examsPage=page(routes[3]),profile=page(routes[4])
const tabs=[home,bankPage,learn,examsPage,profile]
const about=page('pages/about/index')
check('pages/about/index',about,'记录保存在这台设备上')
assert.equal(about.onShareAppMessage,undefined)
for(const [i,p] of tabs.entries()){
 assert.equal(p.data.tab,i)
 if(i<3){
  const share=p.onShareAppMessage()
  assert.equal(share.path,'/'+publicRoutes[i])
  assert.equal(share.imageUrl,'/logo.png')
  assert.deepEqual(Object.keys(share).sort(),['imageUrl','path','title'])
 }else assert.equal(p.onShareAppMessage,undefined)
}
check(routes[3],examsPage,'模拟考试');check(routes[4],profile,'我的学习')
function go(from,params){
 from.change(tap(params))
 assert.equal(to,'/'+routes[params.tab])
 const target=tabs[params.tab];target.onShow();assert.equal(app.nextSection,null)
 return target
}
go(home,{tab:1,sub:2});assert.equal(bankPage.list.length,579)
bankPage.query(input('Cache'));assert(bankPage.list.length>0)
learn.onShow();bankPage.onShow()
assert.equal(bankPage.data.query,'Cache')
assert(bankPage.list.every(q=>q.s==='CO'))
go(home,{tab:2,kind:2});assert.equal(learn.list.length,24)
go(profile,{tab:3});assert.equal(examsPage.data.tab,3)
assert.equal(app.catalog.length,2192)
assert.equal(app.catalog.filter(q=>q.g===0).length,1856)
assert.equal(new Set(app.stats.today.ids).size,10)
assert.equal(new Set(app.stats.today.ids.map(id=>app.byId[id].s)).size,4)
const initial=app.stats.today.ids
let formulas=0,composites=0,hiddenDiagrams=0
function audit(q){
 assert(q.b&&q.why&&q.b.trim()&&q.why.trim()&&Number.isInteger(q.p)&&q.p>0,q.id)
 assert(!JSON.stringify(q).includes('真题'),q.id)
 if(q.formula){assert(!q.formula.includes('\\'),q.id);formulas++}
 if(q.answerDiagram){assert(!q.diagram);hiddenDiagrams++}
 if(q.o){
  assert.equal(q.o.length,4,q.id)
  assert.equal(new Set(q.o.map(o=>o.trim())).size,4,q.id)
  assert(Number.isInteger(q.a)&&q.o[q.a]&&q.o.every(o=>o.trim()),q.id)
 }else{
  assert(q.steps.length&&q.steps.every(([p,label])=>p>0&&label.trim()),q.id)
  assert.equal(q.steps.reduce((n,x)=>n+x[0],0),q.p,q.id)
  composites++
 }
}
for(const subject of app.ids){
 const items=require('./miniprogram/'+subject+'/bank')
 const list=app.catalog.filter(q=>q.s===subject)
 assert.equal(items.length,list.length)
 app.practice(list)
 const stage=page(subject+'/index')
 for(const [i,q] of items.entries()){
  assert.equal(list[i].id,q.id);assert.equal(list[i].i,i)
  audit(q)
  stage.f.i=i;stage.display()
  assert(!stage.data.known)
  check(subject+'/index',stage,q.o?'单选':'综合')
  if(q.o)stage.setData({known:true,pick:q.a})
  else stage.reveal()
  check(subject+'/index',stage,q.o?'参考答案':'解题思路')
 }
}
assert.equal(formulas,562)
assert.equal(hiddenDiagrams,3)
home.daily()
for(let i=0;i<10;i++){
 const s=app.byId[initial[i]].s
 assert.equal(to,'/'+s+'/index')
 const x=page(s+'/index')
 check(s+'/index',x,i===9?'完成练习':'下一题')
 x.choose(tap({n:i?(x.q.a):((x.q.a+1)%4)}));assert(x.data.known)
 check(s+'/index',x,'参考答案')
 if(!i)x.star()
 x.move(tap({step:1}))
}
assert.equal(to,'back');app.onLaunch();home.onShow()
assert.equal(home.data.wrong,1);assert.equal(home.data.star,1);assert.equal(home.data.n,10)
go(home,{tab:1,mode:3});assert.equal(bankPage.list.length,1)
bankPage.open(tap({i:0}));let redo=page(to.slice(1))
redo.choose(tap({n:redo.q.a}));home.onShow();assert.equal(home.data.wrong,0)
for(const mode of [0,1,2]){
 go(home,{tab:1,mode});assert.equal(bankPage.list.length,mode?168:1856)
 check(routes[1],bankPage,'四科专项')
}
const big=app.catalog.find(q=>!q.single)
app.practice([big]);const b=page(big.s+'/index');b.note(input('草稿'));b.reveal();b.grade(tap({n:b.q.p}))
check(big.s+'/index',b,'解题思路')
go(home,{tab:2,kind:0});assert.equal(learn.list.length,101)
check(routes[2],learn,'交互实验')
function reopen(){
 app.onLaunch();home.onShow()
 assert(home.data.recent);check(routes[0],home,'接着学')
 home.resume()
 const [p,opt]=to.slice(1).split('?')
 return page(p,Object.fromEntries(new URLSearchParams(opt)))
}
let continued=reopen()
assert.equal(continued.data.note,'草稿');assert.equal(continued.data.pick,b.q.p);assert(continued.data.known)
app.practice(app.catalog.filter(q=>!q.g),35,'四科专项')
let session=page(to.slice(1));session.choose(tap({n:session.q.a}))
continued=reopen();assert.equal(continued.data.i,35);assert.equal(continued.data.length,1856);assert(continued.data.known)
let lesson=page('code/index',{i:9})
lesson.show(3);lesson.guess(tap({n:1}));continued=reopen()
assert.equal(continued.data.j,3);assert.equal(continued.data.pick,1)
let draft=page('code/index',{i:3,hand:'1'})
draft.edit(input('int x = 408;'));draft.onHide();draft.onUnload()
continued=reopen();assert.equal(continued.data.code,'int x = 408;')
let lab=page('lab/index',{i:0})
lab.adjust({currentTarget:{dataset:{i:0}},detail:{value:29}})
lab.adjust({currentTarget:{dataset:{i:1}},detail:{value:1}})
lab.mode(tap({i:1}));lab.show(1)
continued=reopen();assert.equal(continued.data.formal,1);assert.equal(continued.data.i,1);assert.deepEqual(continued.values,lab.values)
app.save('recent',{type:'course',i:99999,title:'invalid'})
assert.equal(app.lastStudy(),null)
app.save('recent',{type:'practice',day:'1900-1-1',id:initial[0]});assert.equal(app.lastStudy(),null)
let steps=0
for(let i=0;i<101;i++){
 const p=page('lab/index',{i})
 p.mode(tap({i:1}));p.params()
 for(let j=0;j<p.steps.length;j++){p.show(j);check('lab/index',p,'考研推导');steps++}
 p.onUnload()
}
for(let i=0;i<104;i++){
 const c=page('code/index',{i});for(let j=0;j<5;j++){c.show(j);c.guess(tap({n:c.data.correct}));check('code/index',c,'示例输出')}
}
for(let i=0;i<24;i++){
 const h=page('code/index',{i,hand:'1'});h.edit(input('int c;'));h.onUnload();h.reveal();check('code/index',h,'参考解')
 assert.equal(page('code/index',{i,hand:'1'}).data.code,'int c;')
}
const exams=require('./miniprogram/exam/bank')
for(let i=0;i<6;i++){
 const m=exams[i]
 let x=page('exam/index',{i});x.onHide()
 assert.equal(x.items.length,47)
 assert(!('a' in x.data.q||'why' in x.data.q))
 for(let j=0;j<47;j++){
  x.display(j)
  audit(m.items[j])
  assert(!['why','sol','formula','answerDiagram','a','steps','t'].some(k=>k in x.data.q))
  check('exam/index',x,'交卷')
  if(j<40)x.choose(tap({n:m.items[j].a}));else x.note(input('大题'+j))
  if(j===13){app.onLaunch();x=page('exam/index');x.onHide();assert.equal(x.data.i,j)}
 }
 x.handIn();assert.equal(x.data.points,80);assert.equal(x.data.pending,7)
 check('exam/index',x,'继续自评')
 for(let j=40;j<47;j++){x.nextMark();assert.equal(x.data.note,'大题'+j);x.grade(tap({n:m.items[j].p}));x.card()}
 assert.equal(x.data.total,150);assert.equal(x.data.pending,0);x.onUnload()
}
let x=page('exam/index',{i:0});x.test.deadline=Date.now()-5;x.tick();assert.equal(x.data.points,0);assert.equal(x.data.pending,7);x.onUnload()
// Destructive controls are exercised only on the in-memory test store.
cache.set('unrelated-key',1)
const snapshot=structuredClone(cache)
wx.showModal=e=>e.success({confirm:false})
profile.resetProgress();assert.deepEqual(cache,snapshot)
let message
wx.showModal=e=>e.success?.({confirm:true})
wx.showToast=e=>message=e.title
app.start(0,exams[0].items)
profile.resetProgress()
assert(app.active&&cache.has('p408:exam'));app.submit()
profile.resetProgress()
assert.equal(message,'本机记录已清空')
assert.equal(cache.get('unrelated-key'),1)
assert.equal(app.stats.history.length,0);assert.equal(app.lastStudy(),null)
assert.equal(app.stats.today.done.length,0);assert.deepEqual(app.stats.completed,{})
assert(![...cache.keys()].some(k=>/^p408:(draft|review|exam|practiceList)/.test(k)))
console.log('PASS',JSON.stringify({sizes:size,wxCompiled:!!wcc,rendered:views,steps,exams:6,timeout:true,reopen:true,tabs:tabs.length,indexAllowed:publicRoutes.length,questions:app.catalog.length,hand:24,code:520,formulas,composites,hiddenDiagrams,clearTestStore:true}))
