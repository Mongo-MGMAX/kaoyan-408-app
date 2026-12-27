// From ui-studio/mobile: node build.mjs. Run after installing ui-studio dependencies.
import fs from 'node:fs'
import path from 'node:path'
import {createRequire} from 'node:module'
import {createHash} from 'node:crypto'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
const home = path.dirname(fileURLToPath(import.meta.url))
const ui = path.resolve(home, process.argv[2] || '..')
const require = createRequire(path.join(ui, 'package.json'))
const es = require('esbuild')
const out = path.join(home, 'dist')
fs.mkdirSync(out,{recursive:true})
const save=(file,s)=>fs.writeFileSync(path.join(out,file),s)
const read=p=>fs.readFileSync(path.join(home,p),'utf8')
const content=(folder,file)=> JSON.parse(fs.readFileSync(path.join(ui,'../content',folder,file),'utf8'))
const list=(folder,reg)=>fs.readdirSync(path.join(ui,'../content',folder)).filter(f=>reg.test(f)).sort().map(f=>content(folder,f))
const single=q=>q.kind==='single'
const lite=q=>({
  id:q.id,s:q.subject,t:q.title,b:q.stemText,p:q.points,
  o:q.options?.map(o=>o.textMd),a:q.options?.findIndex(o=>o.id===q.correctOptionId)??-1,
  why:q.analysisMd,k:q.knowledgeIds?.[0],code:q.codeSnippet,figure:q.figure,
  steps:q.rubric?.map(r=>[r.points,r.label]),sol:q.acceptedSolutions?.[0]?.codeOrSteps,
  math:q.mathLatex
})
const original=list("banks",/^chapter-.*\.json$/).flat()
assert(original.length>=1856)
for(const q of original) {
  assert(!q.examYear && q.origin==='original' && q.rightsStatus==='original_cleared' && q.reviewStatus==='reviewed',q.id)
  assert(q.analysisMd && q.stemText)
  if(single(q)) assert(q.options.length===4&&q.options.some(o=>o.id===q.correctOptionId))
}
const data=original.map(lite)
function source(file){
 const mod=es.buildSync({entryPoints:[path.join(ui,'src',file)],platform:'node',bundle:true,format:'cjs',write:false})
 // Evaluate only local project modules at build time, never imported user files.
 return new Function('require','var module={};'+mod.outputFiles[0].text+';return module.exports')(require)
}
const {papers}=source('ultimate/papers.ts')
const sprint=papers.flatMap(q=>q.forms.map((f,i)=>({
 id:'s-'+q.id+'-'+i,s:q.subject,p:q.points,t:q.title,b:[f.stem,...f.parts.map(([ask,n],j)=>'（'+(j+1)+'）'+ask+'（'+n+'分）')].join('\n'),
 o:q.big?undefined:f.options,a:f.correct,why:f.why||f.parts.map((part,j)=>'（'+(j+1)+'）'+part[2]).join('\n'),
 steps:f.parts.map(p=>[p[1],p[2]]),k:q.id,v:i
})))
const sets=[{title:"基础模拟卷",id:"full",items:source('data/mock408.ts').paper},...list("mocks",/^grad-\d+\.json$/)]
const exams=sets.map(m=>({id:m.id,name:m.title,items:m.items.map((q,i)=>({
 id:'m-'+m.id+'-'+i,s:q.sub,p:q.points,t:q.topic,b:q.stem,o:q.options,a:q.key??-1,k:q.knowledgeId,why:q.why||q.steps.map(step=>step[1]).join('\n'),
 steps:q.steps,sol:q.lab?.solution
}))}))
for(const m of exams) {
 assert(m.items.length===47 && m.items.reduce((n,q)=>n+q.p,0)===150)
 assert(m.items.slice(0,40).every(q=>q.o.length===4&&q.o[q.a]))
}
const {units,guide}=source('data/curriculum.ts')
const course=units.map(u=>u.map(f=>({id:f.id,group:f.folder,name:guide[f.id][0],guess:guide[f.id].slice(1,7),code:f.code,language:f.language,stdin:f.defaultStdin,stdout:f.testCases[0]?.expectedStdout})))
const {handTasks}=source('data/handwrite.ts')
const hand=handTasks.map(({driver,cases,...rest})=>({...rest,cases:cases.map(({name,stdin,expectedStdout})=>[name,stdin,expectedStdout])}))
const labs=source("data/labs/index.ts").ALL_INTERACTIVE_LESSONS
for(const l of labs) {
 const steps=l.buildSteps?l.buildSteps(Object.fromEntries(l.controls.map(c=>[c.id,c.defaultValue]))):l.steps
 assert(steps.length>0,l.id)
}
const all=[...data,...sprint,...exams.flatMap(m=>m.items)]
assert.equal(new Set(all.map(q=>q.id)).size,all.length)
const text=JSON.stringify({data,sprint,exams,course,hand})
assert(!/personal_local_pack|user_local_only|_bu2026_source/.test(text))
const js=await es.build({entryPoints:[path.join(home,'main.jsx')],write:false,format:'iife',jsx:'automatic',bundle:true,tsconfig:path.join(ui,'tsconfig.json'),
 define:{'process.env.NODE_ENV':'"production"'},target:'safari16',alias:{'@labs':path.join(ui,'src/data/labs/index.ts')},
 nodePaths:[path.join(ui,'node_modules')],minify:true,legalComments:'inline'})
const assets={'app.js':js.outputFiles[0].contents,'app.css':read('app.css'),'bank.json':text}
const mark=createHash("sha256")
for(const [f,s] of Object.entries(assets)){save(f,s);mark.update(s)}
for(const f of ['manifest.webmanifest','touch.png','icon-192.png','icon-512.png']){const buf=fs.readFileSync(path.join(home,f));save(f,buf);mark.update(buf)}
mark.update(read('index.html')).update(read('sw.js'))
const version=mark.digest("hex").slice(0,12)
save("index.html",read('index.html').replaceAll('REVISION',version))
save("sw.js",read('sw.js').replaceAll('REVISION',version))
console.log({version,questions:data.length,sprint:sprint.length,exams:exams.length,hand:hand.length,course:course.flat().length,labs:labs.length,bytes:Buffer.byteLength(text)})
