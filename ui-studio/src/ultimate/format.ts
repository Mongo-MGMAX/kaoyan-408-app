export type Discipline='CO'|'OS'|'DS'|'CN'
export type Part=[prompt:string,points:number,solution:string]
export type Question={ref:string;title:string;stem:string;options:string[];correct:number;parts:Part[];why:string}
export type Builder=(v:boolean)=>Question[]
export function single(ref:string,title:string,stem:string,options:string,correct:number,why:string):Question{
return {ref,title,stem,options:options.split('|'),correct,why,parts:[]}
}
export function big(ref:string,title:string,stem:string,parts:Part[]):Question{
return {ref,title,stem,options:[],correct:-1,why:'',parts}
}