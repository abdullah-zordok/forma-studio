import {devices,stock,total,type Kit} from './domain.ts'
import {products,type Desk} from './desk.ts'

export type Purchase={kind:'kit',kit:Kit}|{kind:'desk',desk:Desk}
export type Order={id:string,purchase:Purchase}
export type Comparison={ids:number[],diff:boolean,workspace?:string[],trip?:string[]}
export const variant=(k:Kit)=>[devices[k.d].id,k.c,k.p].join('-')
export function units(p:Purchase):Kit[]{
 return p.kind==='kit'?[p.kit]:products(p.desk)
}
export const amount=(p:Purchase)=>units(p).reduce((n,u)=>n+total(u),0)
export function inventory(orders:Order[]){
 const taken=new Map<string,number>()
 for(const order of orders)for(const u of units(order.purchase)){
 const key=variant(u),count=(taken.get(key)??0)+u.q
 if(count>stock(u))throw Error('Insufficient stock')
 taken.set(key,count)
 }
 return taken
}
export function available(p:Purchase,orders:Order[]){
 const taken=inventory(orders)
 return units(p).every(k=>k.q<=stock(k)-(taken.get(variant(k))??0))
}

