// Shared by the header, checkout and cloud snapshots even before the planner opens.
import {replacePair,store as saveKey} from './sync.ts'
import {sample,validDesk,inspect,products,type Desk,type Plan} from './desk.ts'
import {validSelection} from './commerce.ts'
import type {Layout} from './guide-state.ts'

export const key='forma-layout-1'
export let cartOwned:string[]=[]
export let stored:string|null=null
export let desk=sample(),saved:Layout[]=[],cart:Desk|null=null,offline=false

try{
 stored=localStorage.getItem(key)
 const store=JSON.parse(stored||'null')
 if(store?.v===1||store?.v===2){
 if(validDesk(store.desk))desk=store.desk
 if(validDesk(store.cart)&&inspect(store.cart).ok){cart=store.cart;if(validSelection({kind:'desk',desk:store.cart,owned:store.cartOwned}))cartOwned=store.cartOwned??[]}
 if(Array.isArray(store.saved))saved=store.saved.filter((p:Plan)=>p&&typeof p.name==='string'&&p.name.length<=32&&validDesk(p.desk))
 }
}catch{offline=true}

export function persist(next=desk){
 desk=next
 try{if(localStorage.getItem(key)!==stored){offline=true;return}
 const raw=JSON.stringify({v:2,desk,saved,cart,cartOwned})
 saveKey(key,raw);stored=raw;offline=false}catch{offline=true}
}
export function setCart(next:Desk|null,owned:string[]=[],kit?:[string,string]){
 if(next&&(!inspect(next).ok||!validSelection({kind:'desk',desk:next,owned})))throw Error('Invalid desk cart')
 const raw=JSON.stringify({v:2,desk,saved,cart:next,cartOwned:owned})
 const layout:[string,string]=[key,raw]
 replacePair(!kit?[layout]:next?[layout,kit]:[kit,layout])
 cart=next;cartOwned=owned;stored=raw;offline=false
}
export function snapshot(){
 return {desk,plans:saved.map(({desk,guideId,progress})=>({desk,guideId,progress})),cart,cartOwned}
}
export const count=()=>cart?products(cart).length:0
export function resetDesk(){desk=sample();saved=[];setCart(null)}

export function saveCopy(value:string,plan:Layout){
 saveKey(key,value)
 stored=value
 saved.push(plan)
 offline=false
}
