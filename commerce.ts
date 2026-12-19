import {devices,extras,price,stock,valid,type Kit} from './domain.ts'
import {products,inspect,type Desk} from './desk.ts'

export type Purchase={kind:'kit',kit:Kit}|{kind:'desk',desk:Desk,owned?:string[]}
export type Order={id:string,purchase:Purchase}
export type Comparison={ids:number[],diff:boolean,workspace?:string[],trip?:string[]}
export const variant=(k:Kit)=>[devices[k.d].id,k.c,k.p].join('-')
export function units(p:Purchase):Kit[]{
 return p.kind==='kit'?[p.kit]:products(p.desk)
}
export function parts(k:Kit){
 const id=variant(k)
 return [{id,value:price(k),name:devices[k.d].name},...k.a.map(i=>({id:id+':'+i,value:extras[i].price,name:extras[i].name}))]
}
export const owned=(p:Purchase,id:string)=>p.kind==='desk'&&!!p.owned?.includes(id)
export function validSelection(p:Purchase){
 if(p.kind!=='desk'||!p.owned)return true
 const ids=new Set(units(p).flatMap(k=>parts(k).map(x=>x.id)))
 return Array.isArray(p.owned)&&new Set(p.owned).size===p.owned.length&&p.owned.every(id=>ids.has(id))
}
export const payable=(p:Purchase,k:Kit)=>parts(k).reduce((sum,x)=>sum+(owned(p,x.id)?0:x.value*k.q),0)
export const amount=(p:Purchase)=>units(p).reduce((n,u)=>n+payable(p,u),0)
export function inventory(orders:Order[]){
 const taken=new Map<string,number>()
 for(const order of orders)for(const u of units(order.purchase)){
 if(owned(order.purchase,variant(u)))continue
 const key=variant(u),count=(taken.get(key)??0)+u.q
 if(count>stock(u))throw Error('Insufficient stock')
 taken.set(key,count)
 }
 return taken
}
export function available(p:Purchase,orders:Order[]){
 const taken=inventory(orders)
 return validSelection(p)&&units(p).every(k=>owned(p,variant(k))||k.q<=stock(k)-(taken.get(variant(k))??0))
}


export function remaining(k:Kit,orders:Order[]){
 return stock(k)-(inventory(orders).get(variant(k))??0)
}
export function restock(p:Purchase,orders:Order[]):Purchase|null{
 const result=structuredClone(p)
 for(const k of units(result)){
  if(owned(p,variant(k)))continue
  const left=remaining(k,orders)
  if(left>=k.q)continue
  if(left){k.q=left;continue}
  const c=[0,1,2].find(c=>remaining({...k,c},orders)>=k.q)
  if(c===undefined)return null
  if(result.kind==='desk'&&result.owned){
   const id=variant(k)
   result.owned=result.owned.map(x=>x.startsWith(id+':')?variant({...k,c})+x.slice(id.length):x)
  }
  k.c=c
  if(result.kind==='desk'&&k.d===10)result.desk.items.find(i=>i.d===11)!.c=c
 }
 return result
}

export function deskPurchase(desk:Desk,existing:string[]=[]):Extract<Purchase,{kind:'desk'}>{
 const ids=new Set(products(desk).flatMap(k=>parts(k).map(x=>x.id)))
 const matched=existing.filter(x=>ids.has(x))
 return {kind:'desk',desk,...(matched.length?{owned:matched}:{})}
}
export function eligible(p:Purchase,orders:Order[]){
 return (p.kind==='desk'?inspect(p.desk).ok:valid(p.kit))&&available(p,orders)&&amount(p)>0
}
