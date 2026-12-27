// node verify.mjs [path to ui-studio]. Input files stay local.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {fresh,dayKey,plan,submit,graded,objective,total,left,localPaper} from './study.mjs'
const here=path.dirname(fileURLToPath(import.meta.url))
const ui=path.resolve(here,process.argv[2]||'..')
const {data,sprint,exams,course,hand}=JSON.parse(fs.readFileSync(path.join(here,'dist/bank.json')))
assert.equal(course.flat().length,520)
assert.equal(hand.length,24)
assert.equal(sprint.length,336)
assert.equal(new Set(sprint.map(q=>q.k)).size,168)
assert([...data,...sprint,...exams.flatMap(m=>m.items)].every(q=>q.t&&q.b&&q.why&&q.p&&(!q.o||(q.o.length===4&&q.o[q.a]))))
assert(!data.some(q=>q.year||q.id.startsWith('local-')))
const d=dayKey(),today=plan(data,{},d)
assert.deepEqual(today,plan(data,{},d))
assert.equal(new Set(today.ids).size,10)
assert.equal(new Set(data.filter(q=>today.ids.includes(q.id)).map(q=>q.s)).size,4)
const missed=data.find(q=>q.o&&!today.ids.includes(q.id))
assert(plan(data,{[missed.id]:{ok:false}},d).ids.includes(missed.id))
for(const m of exams){
 const t={paper:m.id,answers:Object.fromEntries(m.items.slice(0,40).map((q,i)=>[i,q.a])),deadline:123}
 assert.equal(left(t,123),0)
 const p=submit({...fresh(),active:t},exams)
 assert.equal(p.active,null)
 assert.equal(p.history[0].submitted,123)
 assert.equal(submit(p,exams),p)
 const row=p.history[0]
 assert.equal(objective(m,row),80)
 assert(!graded(row))
 for(let i=40;i<47;i++)row.marks[i]=m.items[i].p
 assert(graded(row))
 assert.equal(total(m,row),150)
 const fail=submit({...fresh(),active:{...t,answers:{}}},exams)
 assert.equal(Object.values(fail.answers).filter(a=>!a.ok).length,40)
 assert.equal(objective(m,fail.history[0]),0)
}
let n=0,figures=0
for(let y=2021;y<=2027;y++){
 const file=path.resolve(ui,'../content/banks/paper-'+y+'.json')
 if(!fs.existsSync(file))continue
 const rows=JSON.parse(fs.readFileSync(file))
 const {items}=localPaper(rows)
 assert.equal(items.length,47)
 assert.equal(items.filter(q=>q.o?.length&&q.o[q.a]).length,40)
 assert.equal(items.filter(q=>q.figure).length,rows.filter(q=>q.figure).length)
 assert.throws(()=>localPaper(rows.slice(1)))
 n+=items.length
 figures+=items.filter(q=>q.figure).length
}
assert.throws(()=>localPaper([]))
console.log('PASS: daily plan, wrong answers, '+exams.length+' mocks (0/80, 80/80, 150/150, timeout), '+n+' local questions, '+figures+' diagrams')
