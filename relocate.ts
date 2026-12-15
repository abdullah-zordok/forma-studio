import {cost,dims,fit,inspect,left,outside,overlap,right,stereo,validDesk,type Item,type Desk} from './desk.ts'
import {routes,resizeWires} from './wires.ts'
import {screen} from './domain.ts'

export type Settings={w:number,h:number,locks:number[],omit:number[],positions:Record<number,{x:number,y:number}>}
export function settings(w:number,h:number):Settings{return {w,h,locks:[],omit:[],positions:{}}}
export function goodSize(w:number,h:number){
 return Number.isInteger(w)&&Number.isInteger(h)&&w>=40&&w<=180&&h>=30&&h<=100
}
export function copyName(name:string,w:number,h:number,used:string[]){
 const base=name.slice(0,17).trim()+' · '+w+'×'+h
 let next=base,n=1
 while(used.includes(next))next=base.slice(0,25)+' ('+(++n)+')'
 return next
}
// Repack from the saved desk, not from previously clipped coordinates.
export function relocate(original:Desk,opt:Settings){
 const {w,h,locks,omit,positions}=opt
 if(!goodSize(w,h))throw RangeError('size')
 const source=structuredClone(original)
 const target:Desk={...source,w,h,items:[]}
 const excluded=source.items.filter(p=>omit.includes(p.d))
 const active=source.items.filter(p=>!omit.includes(p.d))
 const rank=(p:Item)=>locks.includes(p.d)?0:positions[p.d]?1:screen(p.d)?2:stereo(p.d)?3:4
 const sorted=active.slice().sort((a,b)=>rank(a)-rank(b)||Math.max(...dims(b))-Math.max(...dims(a)))
 const missed:number[]=[]
 const allowed=(p:Item)=>!outside(target,p)&&target.items.every(q=>!overlap(p,q))
 for(const p of sorted){
 const keep=locks.includes(p.d)
 const [width,depth]=dims(p)
 const scaled={...p,x:Math.round((p.x+width/2)*w/source.w-width/2),y:Math.round((p.y+depth/2)*h/source.h-depth/2)}
 const desired=keep?p:positions[p.d]?{...p,...positions[p.d]}:scaled
 const found=allowed(desired)?desired:keep||positions[p.d]?null:fit(target,p,1)??fit(target,p,0)
 if(found)target.items.push(found);else missed.push(p.d)
 }
 // A partial stereo set is not a product. Never silently split it or bill half.
 if(missed.some(stereo)){
 for(const id of [left,right])if(!missed.includes(id))missed.push(id)
 target.items=target.items.filter(p=>!stereo(p.d))
 }
 target.items.sort((a,b)=>active.findIndex(p=>p.d===a.d)-active.findIndex(p=>p.d===b.d))
 resizeWires(target)
 const v=inspect(target)
 const oldRoutes=routes(original),newRoutes=routes(target)
 const lines=oldRoutes.map(line=>({id:line.d,before:line,after:newRoutes.find(x=>x.d===line.d)}))
 const price=cost({...original,items:active})
 const ok=!missed.length&&v.ok&&validDesk(target)
 return {target,missed,excluded,lines,price,delta:price-cost(original),ok,v}
}
export function roomier(s:Desk,opt:Settings){
 const presets=[[s.w,s.h],[60,40],[75,45],[80,45],[90,50],[100,55],[112,55],[120,60],[140,70],[160,80],[180,100]]
 const sizes=presets.map(([w,h])=>[Math.max(opt.w,w),Math.max(opt.h,h)]).sort(([w,h],[a,b])=>w*h-a*b)
 return sizes.find(([w,h])=>(w>opt.w||h>opt.h)&&relocate(s,{...opt,w,h,positions:{}}).ok)
}
export function shift(s:Desk,opt:Settings,id:number,step:number){
 const p=relocate(s,opt).target.items.find(q=>q.d===id)
 if(!p||opt.locks.includes(id)||step<0||step>3)return null
 const pos={x:p.x+[-1,0,0,1][step],y:p.y+[0,-1,1,0][step]}
 const changed={...opt,positions:{...opt.positions,[id]:pos}}
 const result=relocate(s,changed)
 return result.missed.length?null:changed
}

