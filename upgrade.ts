import {products,type Desk} from './desk.ts'
import {devices,extras,price,check} from './domain.ts'

export function inventory(desk:Desk){
 return products(desk).flatMap(p=>Array.from({length:p.q},()=>[
  {key:'d/'+p.d+'/'+p.c+'/'+p.p,d:p.d,a:-1,c:p.c,p:p.p,name:devices[p.d].name,value:price(p)},
  ...p.a.filter(i=>check(p.d,i)==='ok').map(i=>({key:'a/'+i,d:p.d,a:i,c:0,p:0,name:extras[i].name,value:extras[i].price}))
 ]).flat())
}
export type Unit=ReturnType<typeof inventory>[number]
export function upgrade(from:Desk,to:Desk,owned?:number[]){
 const source=inventory(from),target=inventory(to)
 const free=new Set(source.map((_,i)=>i).filter(i=>!owned||owned.includes(i)))
 // Reserve exact host matches before moving a compatible accessory to another device.
 const origin=target.map(()=>-1)
 for(const local of [true,false])target.forEach((v,j)=>{
  if(origin[j]>=0)return
  const i=source.findIndex((u,i)=>free.has(i)&&v.key===u.key&&(!local||v.d===u.d))
  if(i>=0){origin[j]=i;free.delete(i)}
 })
 const keep=target.filter((_,j)=>origin[j]>=0),buy=target.filter((_,j)=>origin[j]<0)
 const spare=source.filter((_,i)=>free.has(i))
 const sum=(rows:Unit[])=>rows.reduce((n,x)=>n+x.value,0)
 return {source,target,keep,buy,spare,origin,total:sum(buy),saved:sum(keep),net:sum(target)-sum(source)}
}
