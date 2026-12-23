export const subjects={CO:"计算机组成原理", OS:"操作系统",DS:"数据结构",CN:"计算机网络"}
export type Subject=keyof typeof subjects
export type Row=[title:string,prompt:string,labels:string,answers:number[],solution:string]
export type Case=[title:string,background:string,rows:Row[]]
export type Factory=(b:number)=>Case[]
export function cache(seq:number[],sets:number,ways:number,fifo=false,write:number[]=[]){
 const lines=Array.from({length:sets},()=>[] as number[]), dirty=new Set<number>()
 const evicted:number[]=[],misses:number[]=[],back:number[]=[]
 seq.forEach((block,i)=>{
 const q=lines[block%sets],index=q.indexOf(block)
 if(index<0){
 misses.push(i+1)
 if(q.length===ways){const old=q.shift()!;evicted.push(old);if(dirty.delete(old))back.push(old)}
 q.push(block)
 }else if(!fifo){q.splice(index,1);q.push(block)}
 if(write.includes(i+1))dirty.add(block)
 })
 return {lines,evicted,misses,back,m:misses.length,w:back.length,d:dirty.size}
}
export const ceil=Math.ceil
export const sum=(xs:number[])=>xs.reduce((a,b)=>a+b,0)
