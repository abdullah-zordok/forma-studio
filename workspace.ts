import {frames,panel} from './domain.ts'
export const gutter=16
export const levels=[100,110,125,133,150,175,200,225,250]
export const example=['1200','1050','960','900','100','150']
export function readSize(input:string){
 const raw=input.trim().replace(/[٠-٩۰-۹]/g,n=>String(n.charCodeAt(0)&15))
 return /^\d+$/.test(raw)&&+raw>=1&&+raw<=9999?+raw:null
}
export function logical(res:string,percent:number){
 const m=/^(\d+)\s*×\s*(\d+)$/.exec(res)
 if(!m||!levels.includes(percent)||!+m[1]||!+m[2])return null
 return {w:Math.floor(+m[1]*100/percent),h:Math.floor(+m[2]*100/percent)}
}
export function evaluateWorkspace(fields:string[]){
 const vals=fields.map(readSize)
 if(fields.length!==6||vals.includes(null))return null
 const [a,b,c,d,s,t]=vals as number[]
 const width=a+gutter+c,height=Math.max(b,d)
 const panels=frames.map((id,i)=>{
 const spec=panel(id),scale=i?t:s
 const screen=logical(spec.res,scale)
 if(!screen)return null
 const dx=screen.w-width,dy=screen.h-height
 const best=levels.slice().reverse().find(n=>{
 const room=logical(spec.res,n)
 return room&&room.w>=width&&room.h>=height
 })
 return {id,spec,scale,...screen,dx,dy,ok:dx>=0&&dy>=0,best}
 })
 if(!panels[0]||!panels[1])return null
 const results=[panels[0],panels[1]]
 return {windows:[{x:0,w:a,h:b},{x:a+gutter,w:c,h:d}],width,height,results,maxW:Math.max(...results.map(x=>x.w)),maxH:Math.max(...results.map(x=>x.h))}
}
