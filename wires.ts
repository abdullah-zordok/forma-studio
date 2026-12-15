import {screen} from './domain.ts'
import {stereo,dims,bounds,type Desk,type Point,type Item} from './desk.ts'
export const clamp=(n:number,limit:number)=>Math.max(0,Math.min(n,limit))
export function inside(s:Desk,p:Point){return {x:clamp(p.x,s.w),y:clamp(p.y,s.h)}}
export function distance(points:Point[]){
 return points.slice(1).reduce((sum,p,i)=>sum+Math.hypot(p.x-points[i].x,p.y-points[i].y),0)
}
function anchor(p:Item,x:number,y:number){
 const [w,h]=dims(p)
 return {x:p.x+w*(p.turn?1-y:x),y:p.y+h*(p.turn?x:y)}
}
export function routeFor(s:Desk,p:Item){
 const hub=!screen(p.d)&&s.items.find(v=>v.d===7)
 const rank=s.items.filter(v=>v.d!==7&&!screen(v.d)).sort((a,b)=>a.d-b.d).findIndex(v=>v.d===p.d)
 const port=rank>=0&&rank<4?rank:-1
 const end=hub?anchor(hub,.18+.21*Math.max(0,port),.93):screen(p.d)?s.mains??{x:s.w*.8,y:0}:s.outlet??{x:s.w*.9,y:0}
 const start=screen(p.d)?anchor(p,.5,.18):p.d===2?anchor(p,1,.5):[0,1,4].includes(p.d)?anchor(p,1,.67):anchor(p,.5,0)
 const y=clamp(end.y+(start.y>end.y?1:-1)*(3+Math.max(0,rank)*1.5),s.h)
 const bends=p.wire&&!p.wire.auto?p.wire.bends:(p.d===2?[{x:start.x+3,y:start.y},{x:start.x+3,y:end.y+2},{x:end.x,y:end.y+2}]:[ {x:start.x,y},{x:end.x,y} ]).map(pt=>inside(s,pt))
 const points=[start,...bends,end],length=p.wire?.length??(screen(p.d)?150:stereo(p.d)?180:100)
 const needed=Math.ceil(distance(points)*10-1e-8)/10
 return {start,end,points,bends,length,needed,short:Math.max(0,Math.round((needed-length)*10)/10),port:hub?port+1:null}
}
export function routes(s:Desk){return s.items.filter(p=>p.d!==7).map(p=>({d:p.d,...routeFor(s,p)}))}
export function movement(s:Desk){
 const p=s.items.find(v=>v.d===5),w=s.zone??16
 if(!p||!w)return null
 const h=w+4,{x:cx,y:cy}=anchor(p,.5,.5),x=cx-w/2,y=cy-h/2
 const hits=s.items.filter(other=>{
 if(other===p)return false
 const [l,t,r,b]=bounds(other)
 return x<r&&y<b&&x+w>l&&y+h>t
 }).map(other=>other.d)
 const edge=x<0||y<0||x+w>s.w||y+h>s.h
 return {x,y,w,h,hits,edge,bad:edge||hits.length>0}
}
export function addBend(s:Desk,p:Item){
 const {points,bends,length}=routeFor(s,p)
 if(bends.length>=6)return -1
 const spans=points.slice(1).map((pt,i)=>distance([points[i],pt]))
 const i=spans.indexOf(Math.max(...spans))
 const a=points[i],b=points[i+1]
 const next=bends.slice()
 next.splice(i,0,{x:(a.x+b.x)/2,y:(a.y+b.y)/2})
 p.wire={length,bends:next}
 return i
}
export function moveNode(s:Desk,p:Item,i:number,pt:Point){
 if(i===-1){if(screen(p.d))s.mains=inside(s,pt);else if(!s.items.some(v=>v.d===7))s.outlet=inside(s,pt);return}
 const {length,bends}=routeFor(s,p)
 if(!bends[i])return
 const next=bends.slice()
 next[i]=inside(s,pt)
 p.wire={length,bends:next}
}
export function resizeWires(s:Desk){
 if(s.mains)s.mains=inside(s,s.mains)
 if(s.outlet)s.outlet=inside(s,s.outlet)
 for(const p of s.items)if(p.wire)p.wire.bends=p.wire.bends.map(pt=>inside(s,pt))
}
