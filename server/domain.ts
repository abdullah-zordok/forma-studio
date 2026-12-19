import {z} from 'zod'
import {check,devices,editions,extras,frames,grams,panel,price,screen,stock,total,valid,type Kit} from '../domain.ts'
import {cost,inspect,sizes,validDesk,watts,type Desk} from '../desk.ts'
import {routes} from '../wires.ts'
import {estimate,parseTrip,type Fields} from '../listening.ts'
import {evaluateWorkspace} from '../workspace.ts'
import {amount,available,inventory,units,variant,owned,payable,validSelection,type Purchase} from '../commerce.ts'

const cap=512*1024
const int=(min:number,max:number)=>z.number().int().min(min).max(max)
const kitFields={d:int(0,10),c:int(0,2),p:int(0,1),q:int(1,5),a:z.array(int(0,extras.length-1)).max(extras.length)}
const config=z.strictObject(kitFields).refine(valid)
const bundle=config.refine(k=>k.q<=stock(k))
const goal=z.strictObject({use:z.enum(['work','travel','music']),limit:int(1,99999)}).nullable()
const point=z.strictObject({x:z.number().min(0).max(180),y:z.number().min(0).max(100)})
const wire=z.strictObject({length:int(1,999),bends:z.array(point).max(6),auto:z.boolean().optional()})
const piece=z.strictObject({...kitFields,d:int(0,11),x:int(0,180),y:int(0,100),turn:z.boolean(),wire:wire.optional()})
const desk=z.strictObject({w:int(40,180),h:int(30,100),limit:int(1,99999),zone:int(0,24).optional(),mains:point.optional(),outlet:point.optional(),items:z.array(piece).max(12)}).refine(validDesk)
const ids=z.array(int(0,11)).max(12)
const progress=z.strictObject({done:ids,removed:ids,delta:z.number().int(),resized:z.boolean(),changed:z.record(z.string().regex(/^(?:[0-9]|1[01])$/),z.array(z.enum(['added','position','kit','route','fit'])).max(5))})
const purchase=z.discriminatedUnion('kind',[
 z.strictObject({kind:z.literal('kit'),kit:bundle}),
 z.strictObject({kind:z.literal('desk'),desk:desk.refine(s=>inspect(s).ok),owned:z.array(z.string().max(40)).max(100).optional()})
]).refine(validSelection)
const digits=z.string().regex(/^[0-9٠-٩۰-۹]{1,6}$/)
const comparison=z.strictObject({ids:ids.min(2).max(3),diff:z.boolean(),workspace:z.array(digits).length(6).optional(),trip:z.array(digits).length(4).optional()}).refine(c=>{
 const group=[editions,frames,[3,6],[2,10]].find(g=>c.ids.every(i=>g.includes(i)))
 return !!group&&new Set(c.ids).size===c.ids.length&&(!c.workspace||group===frames&&!!evaluateWorkspace(c.workspace))&&(!c.trip||group===editions&&!!parseTrip(c.trip as Fields).plan)
})
const schema=z.strictObject({
 v:z.literal(1),en:z.boolean(),k:config,goal,
 saved:z.array(z.strictObject({kit:bundle,goal})).max(300),
 desk,plans:z.array(z.strictObject({desk,guideId:z.uuid().optional(),progress:progress.optional()})).max(300),
 cart:purchase.nullable(),orders:z.array(z.strictObject({id:z.uuid(),purchase})).max(300),
 comparisons:z.array(comparison).max(50),arc:comparison.refine(c=>c.ids.every(i=>editions.includes(i)))
})
function line(k:Kit){
 return {variant:variant(k),quantity:k.q,unit:price(k),extras:k.a.map(i=>({id:i,price:extras[i].price})),total:total(k)}
}
function quote(p:Purchase){return {kind:p.kind,lines:units(p).map(k=>{
 const row=line(k)
 return {...row,unit:owned(p,row.variant)?0:row.unit,extras:row.extras.filter(x=>!owned(p,row.variant+':'+x.id)),total:payable(p,k)}
}),total:amount(p),currency:'SAR'}}
function layout(s:Desk){
 const v=inspect(s)
 return {desk:s,total:cost(s),fits:v.ok,free:v.free,overBudget:v.over,edge:[...v.edge],conflicts:[...v.conflict],powerIssue:v.power,routes:routes(s).map(({d,needed,length,short,port})=>({d,needed,length,short,port}))}
}
export function project(input:unknown,previous:unknown|null):{state:unknown;tables:Record<string,unknown[]>}{
 if(Buffer.byteLength(JSON.stringify(input)??'')>cap)throw Error('Snapshot too large')
 const state=schema.parse(input)
 const old=previous===null?[]:schema.parse(previous).orders
 const byId=new Map(state.orders.map(o=>[o.id,o]))
 if(byId.size!==state.orders.length||old.some(o=>JSON.stringify(o)!==JSON.stringify(byId.get(o.id))))throw Error('Order history mismatch')
 if(state.orders.some(o=>amount(o.purchase)===0))throw Error('Empty order')
 const taken=inventory(state.orders)
 if(state.cart&&!available(state.cart,state.orders))throw Error('Cart exceeds stock')
 const guideIds=state.plans.flatMap(p=>p.guideId?[p.guideId]:[])
 if(new Set(guideIds).size!==guideIds.length)throw Error('Duplicate desk')
 const variants=devices.flatMap((device,d)=>[0,1,2].flatMap(c=>(device.kind?[0]:[0,1]).map(p=>{
 const k={d,c,p,q:1,a:[]}
 return {id:variant(k),device:device.id,c,p,price:price(k),stock:stock(k)}
 })))
 const tables={
 devices:devices.map(({id,name,kind,price})=>({id,name,kind,price})),
 specifications:devices.map((v,i)=>({device:v.id,grams:grams(v.weight),battery:v.battery,ports:v.ports,dimensions:sizes[i],watts:screen(i)?panel(i).watts:watts[i],panel:screen(i)?panel(i):null,accessories:extras.flatMap((x,j)=>check(i,j)==='ok'?[{id:j,name:x.name,price:x.price}]:[])})),
 variants,inventory:variants.map(v=>({variant:v.id,initial:v.stock,remaining:v.stock-(taken.get(v.id)??0)})),
 bundles:[{active:true,kit:state.k,goal:state.goal},...state.saved.map(s=>({...s,active:false}))].map(b=>({...b,...line(b.kit),inStock:stock(b.kit)-(taken.get(variant(b.kit))??0)>=b.kit.q,overBudget:b.goal?Math.max(0,total(b.kit)-b.goal.limit):0})),
 comparisons:[state.arc,...state.comparisons].map((c,i)=>({...c,active:i===0,models:c.ids.map(d=>devices[d].id),space:c.workspace?evaluateWorkspace(c.workspace):null,listening:c.trip?c.ids.map(d=>estimate(parseTrip(c.trip as Fields).plan!,devices[d].battery)):null})),
 desk_plans:[{draft:true,...layout(state.desk)},...state.plans.map(p=>({...p,draft:false,...layout(p.desk)}))],
 carts:state.cart?[quote(state.cart)]:[],
 orders:state.orders.map(o=>({id:o.id,...quote(o.purchase),status:'demo'}))
 }
 if(Object.values(tables).reduce((n,t)=>n+t.length,0)>2500||Buffer.byteLength(JSON.stringify(state))>cap||Buffer.byteLength(JSON.stringify(tables))>cap*2)throw Error('Projection too large')
 return JSON.parse(JSON.stringify({state,tables}))
}
