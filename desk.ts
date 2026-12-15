import {screen,panel,baseSize,change,devices,fresh,valid,total,stock,type Kit} from './domain.ts'
// Right is a physical part only, never a second catalogue entry.
export const left=10,right=11
export const stereo=(d:number)=>d===left||d===right
export const partName=(d:number)=>stereo(d)?'Pulse Duo · '+(d===left?'L':'R'):devices[d].name
export const products=(s:Desk)=>s.items.filter(p=>p.d!==right)
export const sizes=[[20,22,8],[20,22,8],[21,9,10],[36,15,4],[18,20,7],[7,12,4],[28,12,3],[10,8,4],[54,17,43],[72,21,57],[12,14,20],[12,14,20]]
export const watts=[9,12,18,5,8,5,7,0,0,0,12,12]
export type Point={x:number,y:number}
export type Item=Kit&{wire?:{length:number,bends:Point[],auto?:boolean}}&{x:number,y:number,turn:boolean}
export type Desk={zone?:number,mains?:Point,outlet?:Point,w:number,h:number,limit:number,items:Item[]}
export type Plan={name:string,desk:Desk}
export function item(d:number,x=0,y=0,c=0):Item{return {...fresh(),d,x,y,c,turn:false}}
export const sample=():Desk=>({w:80,h:45,limit:2500,items:[item(0,4,10),item(2,32,5,1),item(7,64,5),item(3,27,24),item(5,68,25,2)]})
export const cost=(s:Desk)=>products(s).reduce((a,b)=>a+total(b),0)
export function dims(p:Item){
 const [w,h]=screen(p.d)?baseSize(p):sizes[p.d]
 return p.turn?[h,w]:[w,h]
}
// The screen spans the stand, but only its foot consumes surface area.
export function panelBounds(p:Item){
 const [w,h]=dims(p),half=panel(p.d).width/2
 return p.turn?[p.x+w-5,p.y+h/2-half,p.x+w-2,p.y+h/2+half]:
 [p.x+w/2-half,p.y+2,p.x+w/2+half,p.y+5]
}
export function boxesFor(p:Item){return screen(p.d)?[bounds(p),panelBounds(p)]:[bounds(p)]}
function intersects([x,y,r,t]:number[],[u,v,e,f]:number[],gap=0){
 return x<e+gap&&u<r+gap&&y<f+gap&&v<t+gap
}
export const bounds=(p:Item)=>{const [w,h]=dims(p);return [p.x,p.y,p.x+w,p.y+h]}
export function overlap(a:Item,b:Item){
 return boxesFor(a).some(a=>boxesFor(b).some(b=>intersects(a,b)))
}
const int=(v:number,min:number,max:number)=>Number.isSafeInteger(v)&&v>=min&&v<=max
function pointOk(p:Point,s:Desk){return !!p&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&p.x>=0&&p.x<=s.w&&p.y>=0&&p.y<=s.h}
export function validDesk(s:Desk){
 return !!s&&int(s.w,40,180)&&int(s.h,30,100)&&int(s.limit,1,99999)&&Array.isArray(s.items)&&s.items.length<=devices.length+1&&
 (s.mains===undefined||pointOk(s.mains,s))&&(s.zone===undefined||[0,16,20,24].includes(s.zone))&&(s.outlet===undefined||pointOk(s.outlet,s))&&
 s.items.every(p=>!!p&&(p.d===right?valid({...p,d:left})&&p.a.length===0:valid(p))&&(p.wire===undefined||(p.wire&&(p.wire.auto===undefined||typeof p.wire.auto==='boolean')&&int(p.wire.length,1,999)&&Array.isArray(p.wire.bends)&&p.wire.bends.length<=6&&p.wire.bends.every(v=>pointOk(v,s))))&&p.q===1&&stock(p)&&typeof p.turn==='boolean'&&int(p.x,0,180)&&int(p.y,0,100))&&
 new Set(s.items.map(p=>p.d)).size===s.items.length&&
 s.items.find(p=>p.d===left)?.c===s.items.find(p=>p.d===right)?.c
}
export function outside(s:Desk,p:Item){return boxesFor(p).some(([x,y,r,t])=>x<0||y<0||r>s.w||t>s.h)}
export function inspect(s:Desk){
 const conflict=new Set<number>(),edge=new Set<number>()
 const grid=new Uint8Array(s.w*s.h)
 for(const p of s.items){
 if(outside(s,p))edge.add(p.d)
 for(const b of s.items)if(b!==p&&overlap(p,b))conflict.add(p.d)
 const [x,y,r,t]=bounds(p)
 for(let j=Math.max(y,0);j<Math.min(t,s.h);j++)grid.fill(1,j*s.w+Math.min(s.w,Math.max(x,0)),j*s.w+Math.min(s.w,r))
 }
 const free=grid.length-grid.reduce((n,v)=>n+v,0)
 const hub=s.items.some(p=>p.d===7),draw=s.items.reduce((n,p)=>n+watts[p.d],0)
 const ports=s.items.filter(p=>!screen(p.d)&&p.d!==7).length,power=hub&&(ports>4||draw>45)
 const over=Math.max(0,cost(s)-s.limit)
 return {conflict,edge,free,hub,draw,ports,power,over,ok:!!s.items.length&&validDesk(s)&&!conflict.size&&!edge.size&&!power&&!over}
}
const centers=[[.17,.47],[.17,.47],[.53,.21],[.56,.7],[.17,.47],[.89,.7],[.52,.71],[.86,.21],[.5,.19],[.5,.2],[.09,.22],[.91,.22]]
export function fit(s:Desk,part:Item,padding=1){
 const [cx,cy]=centers[part.d]
 let best:Item|null=null,score=Infinity
 const boxes=s.items.flatMap(boxesFor)
 for(const turn of (screen(part.d)||stereo(part.d))?[part.turn]:[part.turn,!part.turn]){
 const p={...part,turn},[w,h]=dims(p)
 for(let y=padding;y<=s.h-h-padding;y++)for(let x=padding;x<=s.w-w-padding;x++){
 const dist=(x+w/2-cx*s.w)**2+(y+h/2-cy*s.h)**2+(turn===part.turn?0:300)
 if(dist>=score)continue
 const candidate={...p,x,y}
 if(!outside(s,candidate)&&boxesFor(candidate).every(a=>boxes.every(b=>!intersects(a,b,padding)))){
 best={...p,x,y};score=dist}
 }}
 return best
}
export function arrange(s:Desk){
 const sorted=[...s.items].sort((a,b)=>Number(screen(b.d))-Number(screen(a.d))||Math.max(...dims(b))-Math.max(...dims(a)))
 for(const pad of [2,0]){
 const result:Desk={...s,items:[]}
 for(const p of sorted){
 const placed=fit(result,p,pad)
 if(!placed)break
 result.items.push(placed)}
 if(result.items.length===s.items.length)return result
 }
 return null
}
export function insert(s:Desk,k:Kit){
 if(!valid(k)||!stock(k)||s.items.some(p=>p.d===k.d))return null
 if(k.d===left){
 const a={...item(left),...k,q:1},b=item(right,s.w-12,0,k.c)
 const balanced=balance({...s,items:[...s.items,a,b]})
 if(balanced)return balanced
 const first=fit(s,a,0)??a
 const second=fit({...s,items:[...s.items,first]},b,0)??b
 return {...s,items:[...s.items,first,second]}
 }
 const p={...k,q:1,x:0,y:0,turn:false}
 return {...s,items:[...s.items,fit(s,p,2)??fit(s,p,0)??(screen(p.d)?{...p,x:Math.max(0,Math.floor((s.w-dims(p)[0])/2))}:p)]}
}
export function replaceFrame(s:Desk,from:number,to:number){
 if(!screen(from)||!screen(to)||!s.items.some(p=>p.d===from)||s.items.some(p=>p.d===to))return null
 const next=structuredClone(s),p=next.items.find(v=>v.d===from)!
 const [w,h]=dims(p)
 Object.assign(p,change(p,to))
 const [nw,nh]=dims(p)
 if(p.turn)p.y=Math.max(0,p.y+(h-nh)/2)
 else p.x=Math.max(0,p.x+(w-nw)/2)
 return next
}
export function frameDesk(cfg:Kit):Desk{
 const monitor={...item(cfg.d),...cfg,q:1}
 monitor.x=(100-baseSize(monitor)[0])/2;monitor.y=5
 return {w:100,h:55,limit:3500,items:[monitor,item(3,31,33),item(5,76,34,2),item(7,87,6)]}
}

export function spacing(s:Desk){
 const get=(d:number)=>{const p=s.items.find(x=>x.d===d)!
 const [w,h]=dims(p);return {x:p.x+w/2,y:p.y+h/2}}
 const a=get(left),b=get(right)
 return {a,b,cm:Math.round(Math.hypot(a.x-b.x,a.y-b.y)*10)/10}
}
export function balance(s:Desk):Desk|null{
 const a=s.items.find(p=>p.d===left),b=s.items.find(p=>p.d===right)
 if(!a||!b)return null
 const fixed=s.items.filter(p=>!stereo(p.d)),frame=fixed.find(p=>screen(p.d))
 const center=frame?frame.x+dims(frame)[0]/2:s.w/2
 const clearance=frame?(frame.turn?dims(frame)[0]:panel(frame.d).width)/2:0
 const max=Math.min(center,s.w-center)-6
 const min=clearance+7
 const y0=frame?frame.y:4
 let best=Infinity,result:Desk|null=null
 for(let y=0;y<=s.h-14;y++)for(let gap=max;gap>=min;gap--){
 const score=Math.abs(y-y0)*2+Math.abs(gap-Math.max(min+3,Math.round(s.w*.34)))
 if(score>=best)continue
 const l={...a,x:center-gap-6,y,turn:false},r={...b,x:center+gap-6,y,turn:false}
 if(fixed.some(p=>overlap(l,p)||overlap(r,p)))continue
 result={...s,items:s.items.map(p=>p.d===left?l:p.d===right?r:p)}
 best=score
 }
 return result
}
export function studioDesk(k:Kit):Desk{
 const s=frameDesk({...fresh(),d:8})
 s.w=112;s.limit=4500
 for(const p of s.items)p.x+=6
 Object.assign(s.items[3],{x:96,y:31})
 return insert(s,k)!
}
export function removePart(s:Desk,d:number){
 return {...s,items:s.items.filter(p=>stereo(d)?!stereo(p.d):p.d!==d)}
}

