import {assess} from './desk-diff.ts'
import {item,studioDesk,balance,cost,dims,left,overlap,outside,removePart,replaceFrame,right,spacing,stereo,validDesk,type Desk,type Item} from './desk.ts'
import {fresh,change,screen} from './domain.ts'
import {movement,routeFor} from './wires.ts'

export type Reason='empty'|'edge'|'overlap'|'ports'|'watts'|'budget'|'short'|'reserve'|'mouse'|'balance'
export type Problem={key:string,reason:Reason,ids:number[],hard:boolean,amount:number}
export function audit(s:Desk,reserve=0){
 const v=assess(s),list:Problem[]=[]
 const add=(reason:Reason,ids:number[],amount=0,hard=true)=>list.push({key:reason+'-'+ids.join('-'),reason,ids,hard,amount})
 if(!s.items.length)add('empty',[])
 for(const d of v.edge)add('edge',[d])
 for(const [i,p] of s.items.entries())for(const q of s.items.slice(i+1)){
 if(overlap(p,q))add('overlap',[p.d,q.d].sort((a,b)=>a-b))
 }
 if(v.hub&&v.ports>4)add('ports',[7,...v.lines.filter(l=>l.port===0).map(l=>l.d)],v.ports-4)
 if(v.hub&&v.draw>45)add('watts',[7,...v.lines.filter(l=>l.port!==null).map(l=>l.d)],v.draw-45)
 if(v.over)add('budget',s.items.map(p=>p.d),v.over)
 for(const line of v.lines){
 if(line.short)add('short',[line.d],line.short,false)
 else if(line.needed+reserve>line.length)add('reserve',[line.d],Math.round((line.needed+reserve-line.length)*10)/10,false)
 }
 if(v.zone?.bad)add('mouse',[5,...v.zone.hits],0,false)
 const frame=s.items.find(p=>screen(p.d))
 const center=frame?frame.x+dims(frame)[0]/2:s.w/2
 if(s.items.some(p=>p.d===right)){
 const {a,b}=spacing(s)
 const miss=Math.max(Math.abs(a.y-b.y),Math.abs((a.x+b.x)/2-center))
 if(miss>1||a.x>=center||b.x<=center)add('balance',[left,right],miss,false)
 }
 return {list,hard:list.filter(x=>x.hard).length,center,v}
}
type Action='move'|'direct'|'align'|'compact'|'smaller'|'external'
export type Fix={desk:Desk,action:Action,ids:number[],delta:number,remaining:number}
const same=(a:Item|undefined,b:Item|undefined)=>JSON.stringify(a)===JSON.stringify(b)
export function fixes(s:Desk,issue:Problem,locks:number[]=[],reserve=0){
 const before=audit(s,reserve),out:Fix[]=[]
 const {reason,ids}=issue
 const byId=(d:number)=>s.items.find(p=>p.d===d)
 const propose=(action:Action,desk:Desk|null)=>{
 if(!desk||!validDesk(desk))return false
 const changed=s.items.filter(p=>!same(p,desk.items.find(q=>q.d===p.d))).map(p=>p.d)
 if(!changed.length||changed.some(id=>locks.includes(id)))return false
 const after=audit(desk,reserve)
 // A swap can rename an existing finding. Match its original device before comparing.
 const originalKey=(p:Problem)=>{
 const mapped=p.ids.map(id=>action==='smaller'&&id===8?9:action==='compact'&&id===6?3:id)
 if(p.reason==='overlap')mapped.sort((a,b)=>a-b)
 return p.reason+'-'+mapped.join('-')
 }
 if(after.list.length>=before.list.length||after.list.some(x=>{
 const key=originalKey(x),prior=before.list.find(y=>y.key===key)
 return key===issue.key||!prior||x.amount>prior.amount
 }))return false
 if(locks.some(d=>{
 const a=before.v.lines.find(r=>r.d===d),b=after.v.lines.find(r=>r.d===d)
 return JSON.stringify(a)!==JSON.stringify(b)
 }))return false
 out.push({desk,action,ids:changed,delta:cost(desk)-cost(s),remaining:after.list.length})
 return true
 }
 if(reason==='empty')return out
 if(reason==='ports'||reason==='watts')propose('external',removePart(s,7))
 if(reason==='balance'||(ids.some(stereo)&&['overlap','edge'].includes(reason)))propose('align',balance(s))
 const cable=reason==='short'||reason==='reserve'
 if(cable){
 const p=byId(ids[0])!
 const direct={...p,wire:{length:routeFor(s,p).length,bends:[]}}
 propose('direct',{...s,items:s.items.map(q=>q===p?direct:q)})
 }
 if(['edge','overlap','mouse','short','reserve'].includes(reason)){
 for(const d of ids){
 const p=byId(d)
 if(!p||locks.includes(d)||stereo(d))continue
 const [w,h]=dims(p),fixed=s.items.filter(q=>q!==p)
 const options:{x:number,y:number,dist:number}[]=[]
 for(let y=0;y<=s.h-h;y++)for(let x=0;x<=s.w-w;x++){
 const dist=(x-p.x)**2+(y-p.y)**2
 if(dist)options.push({x,y,dist})
 }
 options.sort((a,b)=>a.dist-b.dist)
 for(const {x,y} of options){
 const moved={...p,x,y}
 if(outside(s,moved)||fixed.some(q=>overlap(moved,q)))continue
 const next={...s,items:s.items.map(q=>p===q?moved:q)}
 if(reason==='mouse'&&movement(next)?.bad)continue
 if(cable){
 const line=routeFor(next,moved)
 if(line.needed+reserve>line.length)continue
 }
 if(propose('move',next))break
 }
 }
 }
 if(ids.includes(9)&&!byId(8))propose('smaller',replaceFrame(s,9,8))
 if(ids.includes(3)&&!byId(6)&&!byId(3)!.a.length){
 propose('compact',{...s,items:s.items.map(p=>p.d===3?change(p,6) as Item:p)})
 }
 return out.sort((a,b)=>a.remaining-b.remaining||Math.abs(a.delta)-Math.abs(b.delta))
}

export function checkSample(){
 const desk=replaceFrame(studioDesk({...fresh(),d:left}),8,9)!
 const speaker=desk.items.find(p=>p.d===left)!
 speaker.x=9;speaker.y=1
 desk.items.push({...item(2,5,34,1),wire:{length:150,bends:[],auto:true}})
 desk.limit=5000
 desk.items.find(p=>p.d===3)!.wire={length:72,bends:[{x:4,y:48},{x:90,y:0}]}
 return desk
}
