import {items,type Item} from './bank'

export const KEY='408.ultimate.v1'
export const DAY=86400000
export type Stage='initial'|'proof'|'revise'|'wait'|'retest'|'done'
export type Entry={
 stage:Stage; variant:0|1; fields:string[]; proof:string; due:number; failures:number; note:string
}
export interface RecordBook {cursor:string; byId:Record<string,Entry>}
export function fresh(failures=0,note=''):Entry{
 return {stage:'initial',variant:0,fields:[],proof:'',due:0,failures,note}
}
export function readRecord(raw:string|null):RecordBook{
 const data=JSON.parse(raw||'{}'),byId:Record<string,Entry>={}
 for(const {id} of items){
 const e=data?.byId?.[id]
 if(!e || !['initial','proof','revise','wait','retest','done'].includes(e.stage) || ![0,1].includes(e.variant) ||
 !Array.isArray(e.fields)||!e.fields.every((x:unknown)=>typeof x==='string')||
 typeof e.proof!=='string'||typeof e.note!=='string'||!Number.isSafeInteger(e.failures)||!Number.isFinite(e.due))continue
 byId[id]=e
 }
 return {cursor:items.some(x=>x.id===data?.cursor)?data.cursor:items[0].id,byId}
}
export function ready(e:Entry|undefined,now:number){
 return e?.stage==='wait'&&e.due<=now || e?.stage==='retest'
}
export function readInt(s:string){
 const t=(s||'').normalize('NFKC').trim().replace(/^−/,'-')
 return /^[+-]?\d+$/.test(t)&&Number.isSafeInteger(Number(t))?Number(t):NaN
}
export function enough(text:string){return text.replace(/\s/g,'').length>=8}
export function canSubmit(item:Item,e:Entry){
 return (e.stage==='initial'||e.stage==='retest') && enough(e.proof)&&item.forms[e.variant].labels.every((_,i)=>Number.isFinite(readInt(e.fields[i])))
}
export function judge(item:Item,e:Entry):Entry{
 if(!canSubmit(item,e))return e
 const ok=item.forms[e.variant].answer.every((v,i)=>v===readInt(e.fields[i]))
 return {...e,note:ok?e.note:"",stage:ok?'proof':'revise',failures:e.failures+Number(!ok)}
}
export function checkReason(e:Entry,agrees:boolean,now:number):Entry{
 if(e.stage!=='proof')return e
 if(!agrees)return {...e,failures:e.failures+1,note:'',stage:'revise'}
 return {...e,stage:e.variant?'done':'wait',due:e.variant?0:now+DAY}
}
export function beginRetest(e:Entry,now:number):Entry{
 if(e.stage!=='wait'||now<e.due)return e
 return {...fresh(e.failures,e.note),variant:1,stage:'retest'}
}
