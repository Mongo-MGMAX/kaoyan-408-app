import { co } from './co'
import { os } from './os'
import { ds } from './ds'
import { cn } from './cn'
import {subjects,type Subject} from './model'
const factories={co,os,ds,cn}
export const groups = (Object.keys(subjects) as Subject[]).flatMap(subject=>{
const make=factories[subject.toLowerCase() as keyof typeof factories]
const variants=make(1)
return make(0).map(([name,context,rows],i)=>({
subject,name,items:rows.map((row,j)=>({
id:subject+'-'+String(i*4+j+1).padStart(2,'0'),subject, name, title:row[0],
forms:[row,variants[i][2][j]].map(([,prompt,labels,answer,solution],v)=>({
context:v?variants[i][1]:context,prompt,labels:labels.split('/'),answer,solution
}))
}))
}))
})
export const items=groups.flatMap(g=>g.items)
export type Item=typeof items[number]
