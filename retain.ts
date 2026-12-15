import {validDesk,type Desk,type Plan} from './desk.ts'
import {difference} from './desk-diff.ts'
import {upgrade} from './upgrade.ts'

export function available(name:string,saved:Plan[]){
 const normal=name.trim().toLowerCase()
 return !!normal&&name.trim().length<=32&&!saved.some(x=>x.name.trim().toLowerCase()===normal)
}
export function suggestName(base:string,suffix:string,saved:Plan[]){
 for(let n=1;;n++){
 const tail=' · '+suffix+(n===1?'':' '+n)
 const name=base.slice(0,32-tail.length).trim()+tail
 if(available(name,saved))return name
 }
}
export function retention(from:Desk,to:Desk,target:Desk,owned:number[]){
 const diff=difference(to,target)
 const before=upgrade(from,to,owned),after=upgrade(from,target,owned)
 const changed=new Set<number>()
 for(const p of [...to.items,...target.items]){
 const same=to.items.find(x=>x.d===p.d),next=target.items.find(x=>x.d===p.d)
 if(JSON.stringify(same)!==JSON.stringify(next))changed.add(p.d)
 }
 return {diff,before,after,changed}
}
export function appendCopy(raw:string|null,expected:string|null,target:Desk,name:string,id:string){
 if(!raw||raw!==expected)return null
 const data=JSON.parse(raw)
 if(![1,2].includes(data.v)||!Array.isArray(data.saved)||!available(name,data.saved)||!validDesk(target)||data.saved.some((v:{guideId?:string})=>v.guideId===id))return null
 const plan={name:name.trim(),guideId:id,desk:structuredClone(target)}
 data.saved.push(plan)
 return {plan,value:JSON.stringify(data)}
}
