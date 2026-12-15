import {boxesFor,type Desk,type Item,type Point} from './desk.ts'
import {inside,routeFor} from './wires.ts'

// Intersect the open intervals of t where both coordinates lie strictly inside.
export function crosses(a:Point,b:Point,box:number[]){
 let lo=0,hi=1
 for(const [axis,i] of [['x',0],['y',1]] as const){
 const d=b[axis]-a[axis],x=a[axis]
 if(!d){if(x<=box[i]||x>=box[i+2])return false;continue}
 const t=(box[i]-x)/d,u=(box[i+2]-x)/d
 lo=Math.max(lo,Math.min(t,u));hi=Math.min(hi,Math.max(t,u))
 }
 return hi-lo>1e-10
}
function obstacles(s:Desk,p:Item){
 const end=routeFor(s,p).port
 return s.items.filter(v=>v.d!==p.d&&!(v.d===7&&end!==null&&end>0))
 .flatMap(v=>boxesFor(v).map(box=>({d:v.d,box})))
}
export function crossings(s:Desk,p:Item){
 const {points}=routeFor(s,p)
 return [...new Set(obstacles(s,p).filter(({box})=>points.slice(1).some((b,i)=>crosses(points[i],b,box))).map(x=>x.d))]
}
export function detour(s:Desk,p:Item){
 const {start,end,length,port}=routeFor(s,p)
 const obs=obstacles(s,p)
 const clear=(a:Point,b:Point)=>!obs.some(x=>crosses(a,b,x.box))
 const usable=(a:Point)=>a.x>=0&&a.x<=s.w&&a.y>=0&&a.y<=s.h&&clear(a,a)
 if(port===0||!usable(start)||!usable(end))return null
 const nodes=[start,end]
 for(const {box:[x,y,r,b]} of obs){
 for(const pt of [{x,y},{x:r,y},{x:r,y:b},{x,y:b}]){
 const v=inside(s,pt)
 if(usable(v)&&!nodes.some(n=>n.x===v.x&&n.y===v.y))nodes.push(v)
 }}
 // A shortest visible chain for each number of links; seven links allow six bends.
 const edges=nodes.map(a=>nodes.map(b=>clear(a,b)?Math.hypot(a.x-b.x,a.y-b.y):Infinity))
 type Chain={dist:number,bends:Point[]}
 let last=new Map<number,Chain>([[0,{dist:0,bends:[]}]])
 let best:Chain|undefined
 for(let n=0;n<=6;n++){
 const next=new Map<number,Chain>()
 for(const [i,path] of last)for(let j=1;j<nodes.length;j++){
 const dist=path.dist+edges[i][j]
 if(j===i||!Number.isFinite(dist)||dist>=(best?.dist??Infinity)-1e-9)continue
 if(j===1)best={dist,bends:path.bends}
 else if(dist<(next.get(j)?.dist??Infinity))next.set(j,{dist,bends:[...path.bends,nodes[j]]})
 }
 last=next
 }
 if(!best)return null
 const wire={length,bends:best.bends}
 const line=routeFor(s,{...p,wire})
 return {wire,line}
}
