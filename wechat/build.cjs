const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const base=path.resolve(process.argv[2]||path.join(__dirname,'../ui-studio'))
const dist=path.join(base,'mobile/dist')
const out=path.join(__dirname,'miniprogram')
const es=require(require.resolve('esbuild',{paths:[base]}))
function write(file,buf){
 const p=path.join(out,file);fs.mkdirSync(path.dirname(p),{recursive:true});fs.writeFileSync(p,buf)
}
const js=(file,x)=>{output[file]=x}
const {data,sprint,exams,course,hand}=JSON.parse(fs.readFileSync(path.join(dist,'bank.json'),'utf8'))
const {normalize,plain}=require('./display.cjs')
// Compare the generated mobile input with the reviewed original chapters in this workspace.
const chapters=path.join(base,'../content/banks')
const originals=fs.readdirSync(chapters).filter(n=>n.startsWith('chapter-')&&n.endsWith('.json'))
 .flatMap(n=>JSON.parse(fs.readFileSync(path.join(chapters,n),'utf8')))
const byId=new Map(originals.map(q=>[q.id,q]))
assert.equal(originals.length,data.length)
assert.equal(originals.length,byId.size)
for(const q of data){
 const src=byId.get(q.id)
 assert(src&&src.examYear===0&&src.origin==='original'&&src.rightsStatus==='original_cleared'&&src.reviewStatus==='reviewed',q.id)
 assert.equal(src.stemText,q.b,q.id)
 assert.equal(src.analysisMd,q.why,q.id)
}
for(const unit of course)for(const q of unit)q.group=plain(q.group)
for(const m of exams)m.name=plain(m.name)
const output={}
const catalog=[]
for(const subject of ['DS','CO','OS','CN']){
 const items=[...data,...sprint].filter(q=>q.s===subject).map(normalize)
 js(subject+'/bank',items)
 write(subject+'/index.js',"Page(require('../common/practice')(require('./bank')))\n")
 write(subject+'/index.wxml','<include src="../common/reader.wxml"/>\n')
 write(subject+'/index.json','{"navigationBarTitleText":"专项练习"}')
 items.forEach((q,i)=>catalog.push({id:q.id,t:q.t,s:q.s,k:q.k||'',i,single:!!q.o,g:q.v==null?0:q.v+1}))
}
js('catalog',catalog)
js('exam/bank',exams.map(m=>({...m,items:m.items.map(normalize)})))
js('code/bank',{course,hand})
const compiled=es.buildSync({entryPoints:[path.join(base,'src/data/labs/index.ts')],target:'es2017',bundle:true,minify:true,charset:'utf8',platform:'browser',format:'cjs',write:false})
write('lab/bank.js',compiled.outputFiles[0].contents)
const labs=require('./miniprogram/lab/bank').ALL_INTERACTIVE_LESSONS
js('guide',{exams:exams.map(m=>({id:m.id,title:m.name})),course:course.map((u,i)=>({title:u[0].name,sub:u[0].group,i})),hand:hand.map((h,i)=>({title:h.title,sub:h.group,i})),labs:labs.map((l,i)=>({title:l.title,sub:l.subject,i}))})
write('logo.png',fs.readFileSync(path.join(dist,'touch.png')))
assert.equal(catalog.length,data.length+sprint.length)
assert.equal(new Set(catalog.map(q=>q.id)).size,catalog.length)
assert(catalog.every(q=>q.t))
assert(data.every(q=>!q.year&&!q.id.startsWith('local-')))
assert.equal(labs.length,101)
console.log('专项',data.length,'冲刺',sprint.length,'模拟',exams.length,'代码',course.flat().length,'手写',hand.length,'实验',labs.length)

for(const [file,data] of Object.entries(output))write(file+'.js','module.exports='+JSON.stringify(data)+'\n')
