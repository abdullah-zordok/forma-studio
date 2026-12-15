import {crossings,detour} from './detour'
import {partName,stereo,boxesFor} from './desk.ts'
import {createElement,Cable,Check,Plus,Minus,Mouse,RotateCcw,ArrowLeft,ArrowRight,ArrowUp,ArrowDown,TriangleAlert,MapPin} from 'lucide'
import {screen} from './domain.ts'
import type {Desk,Item,Point} from './desk.ts'
import {movement,routeFor,routes,moveNode,addBend} from './wires.ts'
const t=(ar:string,en:string)=>document.documentElement.lang==='ar'?ar:en
const icon=(i:typeof Cable)=>createElement(i,{width:18,height:18,'stroke-width':1.8}).outerHTML
const cm=(v:number)=>'<bdi dir="ltr">'+Number(v.toFixed(1)).toLocaleString('en-US')+t(' سم',' cm')+'</bdi>'
const b=(a:string,html:string,title='',style='')=>'<button type="button" data-d="wire:'+a+'" class="'+style+'" '+(title?'title="'+title+'" aria-label="'+title+'"':'')+'>'+html+'</button>'
let node=0,solo=false
let candidate:{stamp:string,result:ReturnType<typeof detour>}|undefined
const stamp=(s:Desk,d:number)=>JSON.stringify([d,s])
export function invalidate(){candidate=undefined}
function proposal(s:Desk,d:number){
 if(candidate&&candidate.stamp!==stamp(s,d))invalidate()
 return candidate
}
export const active=()=>new URLSearchParams(location.search).get('view')==='cables'&&location.pathname==='/desk'
export function mode(on:boolean){
 invalidate();solo=false
 history.replaceState({},'',on?'/desk?view=cables':'/desk')
 node=0
}
export function modes(){
 return '<div class="modes">'+b('layout',t('الأجهزة','Layout'),'',active()?'':'on')+b('mode',icon(Cable)+t('الكابلات','Cables'),'',active()?'on':'')+'</div>'
}
function selectedNode(s:Desk,p:Item){
 const r=routeFor(s,p)
 if((node===-1&&r.port!==null)||node>=r.bends.length)node=0
 return node===-1?r.end:r.bends[node]
}
function path(s:Desk,selected:number,editing=false){
 const unit=editing?s.items.find(p=>p.d===selected):undefined
 const hits=unit?crossings(s,unit):[]
 const preview=unit?proposal(s,selected)?.result:null
 const zone=movement(s)
 const lines=routes(s).filter(v=>!editing||!solo||selected===v.d).sort((a,b)=>Number(a.d===selected)-Number(b.d===selected))
 const scale=Math.min(1,s.w/80)
 return `<svg class="paths" viewBox="0 0 ${s.w} ${s.h}" preserveAspectRatio="none" aria-hidden="true">
 ${zone?'<rect class="clearance '+(zone.bad?'problem':'')+'" x="'+zone.x+'" y="'+zone.y+'" width="'+zone.w+'" height="'+zone.h+'" rx="2"/>':''}
 ${s.items.filter(p=>hits.includes(p.d)).map(p=>boxesFor(p).map(([x,y,x2,y2])=>'<rect class="wireHit" x="'+x+'" y="'+y+'" width="'+(x2-x)+'" height="'+(y2-y)+'"/>').join('')).join('')}
 ${lines.map(r=>{
 const color=preview&&r.d===selected?'#a43924':r.short||r.port===0?'#ad3216':r.d===selected?'#0057d9':'#62778b'
 const coords=r.points.map(p=>p.x+','+p.y).join(' ')
 return '<g stroke-linejoin="round" fill="none" stroke-linecap="round" stroke="'+color+'"><polyline points="'+coords+'" stroke="white" stroke-width="'+(r.d===selected?6:4)+'"/><polyline points="'+coords+'" stroke-width="'+(r.d===selected?3.6:2)+'" '+((preview&&r.d===selected)||r.short||r.port===0?'stroke-dasharray="5 4"':'')+'/>'+[r.start,r.end].map(p=>'<circle cx="'+p.x+'" cy="'+p.y+'" r="'+(.52*scale)+'" fill="'+color+'" stroke="white" stroke-width="1.5"/>').join('')+'</g>'
 }).join('')}
 ${preview?'<polyline class="routeCandidate" points="'+preview.line.points.map(p=>p.x+','+p.y).join(' ')+'"/>':''}</svg>`
}
function marker(s:Desk,pt:Point,i:number){
 return '<button type="button" class="joint '+(node===i?'chosen':'')+'" aria-label="'+(i===-1?t('موصل خارجي','External outlet'):t('انحناء ','Bend ')+(i+1))+'" data-node="'+i+'" style="left:'+pt.x*100/s.w+'%;top:'+pt.y*100/s.h+'%"><span>'+(i===-1?icon(MapPin):i+1)+'</span></button>'
}
export function overlay(s:Desk,id:number,read=false){
 const p=s.items.find(v=>v.d===id&&v.d!==7)
 let handles=''
 if(p&&!read){
 selectedNode(s,p)
 const r=routeFor(s,p)
 const visible:Point[]=[]
 const order=r.bends.map((pt,i)=>({pt,i}))
 if(r.port===null)order.push({pt:r.end,i:-1})
 const px=Math.min(9,Math.max(1,(window.innerWidth<900?window.innerWidth*.76:window.innerWidth*.49)/s.w))
 handles=order.sort((a,b)=>Number(b.i===node)-Number(a.i===node)).map(({pt,i})=>{
 if(visible.some(v=>Math.hypot(pt.x-v.x,pt.y-v.y)*px<23))return ''
 visible.push(pt)
 return marker(s,pt,i)
 }).join('')
 }
 return path(s,id,!read)+handles
}
function lengthText(s:Desk,p:Item){
 const r=routeFor(s,p)
 return '<strong>'+cm(r.needed)+'</strong> / '+cm(r.length)+'<small class="'+(r.short?'short':'')+'">'+(r.short?t('ينقص ','Short by ')+cm(r.short):t('متبقٍ ','Spare ')+cm(r.length-r.needed))+'</small>'
}
export function summary(s:Desk){
 const zone=movement(s)
 const bad=routes(s).filter(r=>r.short)
 const errors=bad.map(r=>'<bdi>'+partName(r.d)+'</bdi> · '+t('ينقص ','Short by ')+cm(r.short))
 if(zone?.edge)errors.push(t('حركة الفأرة تتجاوز سطح المكتب','Mouse area exceeds the desk'))
 if(zone?.hits.length)errors.push(t('حركة الفأرة تتداخل مع ','Mouse area overlaps ')+zone.hits.map(i=>partName(i)).join(' / '))
 return errors.length?'<div class="warning wireWarning">'+icon(TriangleAlert)+'<span>'+errors.join('<br>')+'</span></div>':''
}
export function listing(s:Desk,selected:number,read=false){
 return routes(s).map(r=>{
 const text='<span><bdi>'+partName(r.d)+'</bdi><small>'+(screen(r.d)?t('مقبس كهرباء AC','AC outlet'):r.port===null?t('موصل خارجي','External outlet'):r.port===0?t('لا مخرج متاح','No port available'):'Port 4 · C'+r.port)+'</small></span><span>'+cm(r.needed)+' / '+cm(r.length)+'</span>'+icon(r.short||r.port===0?TriangleAlert:Check)
 const cls='wireRow '+(r.d===selected?'current ':'')+(r.short||r.port===0?'short':'')
 return read?'<div class="'+cls+'">'+text+'</div>':'<button class="'+cls+'" data-d="sel:'+r.d+'">'+text+'</button>'
 }).join('')
}
export function zoneControl(s:Desk){
 const z=movement(s)
 if(!s.items.some(p=>p.d===5))return ''
 return b('zone',icon(Mouse)+t('حركة الفأرة','Mouse area')+'<bdi>'+(z?'<bdi dir="ltr">'+z.w+' × '+z.h+'</bdi> '+t('سم','cm'):t('معطّلة','Off'))+'</bdi>','','zoneButton '+(z?.bad?'short':''))
}
function routeCheck(s:Desk,p:Item){
 const hits=crossings(s,p),r=routeFor(s,p),q=proposal(s,p.d)
 const legend=(name:string,line:typeof r)=>'<div><b>'+name+'</b> '+cm(line.needed)+' · '+(line.short?'<strong class="short">'+t('ينقص ','Short by ')+cm(line.short)+'</strong>':t('متبقٍ ','Spare ')+cm(line.length-line.needed))+'</div>'
 return `<div class="routeCheck">
 <div class="routeTop"><span class="${hits.length?'short':''}">${hits.length?t('يعبر ','Crosses ')+hits.map(d=>'<bdi>'+partName(d)+'</bdi>').join(' / '):t('لا تقاطع مع أجهزة أخرى','No device crossings')}</span>
 <button aria-pressed="${solo}" data-d="wire:solo">${solo?t('إظهار الكل','Show all'):t('عزل','Isolate')}</button>
 ${!q&&hits.length&&r.port!==0?b('avoid',t('تفادي العوائق','Find detour'),'','primary'):''}</div>
 ${q?`<div class="routePreview" role="status">${q.result?legend(t('الحالي','Current'),r)+legend(t('المقترح','Proposed'),q.result.line):t('لم نجد مسارًا داخل السطح بست نقاط أو أقل.','No route found on the desk with six bends or fewer.')}</div>
 <div class="routeButtons">${b('dismiss',t('إلغاء','Cancel'),'','outline')}${q.result?b('accept',q.result.line.short?t('اعتماد مع نقص','Apply with deficit'):t('اعتماد المسار','Apply route'),'','primary'):''}</div>`:''}
 <small>${t('تقدير مسطّح لبصمات الأجهزة وإسقاط الشاشة. ملامسة الحافة مسموحة.','2D estimate using footprints and screen projections. Edge contact is allowed.')}</small>
 </div>`
}
export function controls(s:Desk,p?:Item){
 if(!p||p.d===7)return '<p>'+t('أضف جهازًا لتوجيه كابل الشحن','Add a device to route its charging cable')+'</p>'
 const r=routeFor(s,p),pt=selectedNode(s,p)
 return `<div class="wirePanel"><div class="wireStat">
 <button class="devicePick" data-d="wire:pick"><bdi>${partName(p.d)}</bdi><small>${screen(p.d)?t('مقبس كهرباء AC','AC outlet'):r.port===null?t('موصل خارجي','External outlet'):r.port===0?t('مخارج ممتلئة','No port'):'Port 4 · C'+r.port} ▾</small></button>
 <span class="lengthText" aria-live="polite">${lengthText(s,p)}</span>
 ${b('length',t('طول الكابل','Cable length'),'','outline')}</div>
 ${routeCheck(s,p)}
 <div class="nodeControls"><div class="nodes">
 ${b('prev',pt?(node===-1?t('الموصل','Outlet'):t('نقطة ','Bend ')+'<bdi dir="ltr">'+(node+1)+' / '+r.bends.length+'</bdi>'):t('مباشر','Direct'),t('اختر نقطة','Choose point'),'chooseNode')}
 ${r.bends.length<6?b('plus',icon(Plus),t('إضافة انحناء','Add bend')):''}
 ${pt&&node!==-1?b('minus',icon(Minus),t('حذف الانحناء','Remove bend')):''}
 ${b('reset',icon(RotateCcw),t('استعادة المسار التلقائي','Reset route'))}</div>
 <div class="nudges" dir="ltr">${pt?[ArrowLeft,ArrowUp,ArrowDown,ArrowRight].map((ic,i)=>b('nudge'+i,icon(ic),[t('يسار','Left'),t('أعلى','Up'),t('أسفل','Down'),t('يمين','Right')][i])).join(''):''}</div></div></div>
 <p class="deskHint">${t('اسحب النقاط أو حرّكها بالأسهم. الأطوال تقريبية على سطح المكتب فقط.','Drag points or use arrows. Lengths are estimates on the desk surface only.')}</p>`
}
type Hooks={modal:(title:string,body:string)=>void,render:()=>void,commit:(s:Desk)=>void}
export function command(op:string,s:Desk,p:Item|undefined,h:Hooks){
 const dialog=document.querySelector('dialog')!
 const finish=()=>{dialog.close();h.render()}
 if(op==='mode'||op==='layout'){mode(op==='mode');finish();return}
 if(op==='zone'){
 h.modal(t('مساحة حركة الفأرة','Mouse movement area'),'<p>'+t('مساحة متمركزة حول الفأرة. يظهر تنبيه عند تداخلها مع جهاز أو تجاوز حدود المكتب.','Centered on the mouse. Warnings flag nearby devices and desk edges.')+'</p>'+[16,20,24,0].map(w=>b('area'+w,(w?w+' × '+cm(w+4):t('إيقاف','Off'))+((s.zone??16)===w?icon(Check):''),'','extra')).join(''));return}
 if(op.startsWith('area')){s.zone=Number(op.slice(4));h.commit(s);finish();return}
 if(!p)return
 const r=routeFor(s,p)
 if(op==='solo'){solo=!solo;finish();return}
 if(op==='avoid'){candidate={stamp:stamp(s,p.d),result:detour(s,p)};finish();document.querySelector<HTMLButtonElement>('[data-d="wire:accept"]')?.focus({preventScroll:true});return}
 if(op==='dismiss'){invalidate();finish();return}
 if(op==='accept'){
 const q=proposal(s,p.d)
 if(!q?.result||!active())return
 p.wire=q.result.wire;invalidate();node=0;h.commit(s);finish();return
 }
 if(op==='pick'){h.modal(t('مسار الجهاز','Device route'),listing(s,p.d));return}
 if(op==='length'){
 h.modal(t('طول الكابل المتاح','Available cable length'),'<p>'+t('الطول بالسنتيمتر للتجربة فقط. لا يغيّر السعر.','Illustrative length in centimeters. Price stays the same.')+'</p><label>'+partName(p.d)+'<input id="wireLength" inputmode="numeric" value="'+r.length+'"></label><p role="status"></p>'+b('apply',t('تطبيق','Apply'),'','primary'));return}
 if(op==='apply'){
 const v=Number((dialog.querySelector('#wireLength') as HTMLInputElement).value.replace(/[٠-٩]/g,x=>String('٠١٢٣٤٥٦٧٨٩'.indexOf(x))))
 if(!Number.isInteger(v)||v<1||v>999){dialog.querySelector('[role=status]')!.textContent=t('أدخل عددًا صحيحًا بين 1 و999','Use a whole number from 1 to 999');return}
 p.wire={length:v,bends:r.bends,auto:!p.wire||!!p.wire.auto}
 }else if(op==='prev'){
 h.modal(t('اختر نقطة للتحريك','Select point to move'),r.bends.map((pt,i)=>b('choose'+i,t('انحناء ','Bend ')+(i+1)+' · X '+pt.x.toFixed(1)+' Y '+pt.y.toFixed(1),'','extra')).join('')+(r.port===null?b('choose-1',screen(p.d)?t('مقبس كهرباء AC','AC outlet'):t('موصل خارجي','External outlet'),'','extra'):'')+(r.bends.length<6?b('plus',t('إضافة انحناء','Add bend'),'','more'):''));return
 }else if(op.startsWith('choose')){node=Number(op.slice(6));finish();return}
 else if(op==='plus'){const i=addBend(s,p);if(i<0)return;node=i}
 else if(op==='minus'&&node>=0){p.wire={length:r.length,bends:r.bends.filter((_,i)=>i!==node)};node=Math.max(0,node-1)}
 else if(op==='reset'){delete p.wire;node=0;if(r.length!==(screen(p.d)?150:stereo(p.d)?180:100))p.wire={length:r.length,bends:[],auto:true}}
 else if(op.startsWith('nudge')){
 const i=Number(op.at(-1)),pt=selectedNode(s,p);if(!pt)return
 moveNode(s,p,node,{x:pt.x+[-1,0,0,1][i],y:pt.y+[0,-1,1,0][i]})
 }else return
 h.commit(s);finish()
}
export function bind(s:Desk,id:number,h:Hooks){
 const surface=document.getElementById('surface')!
 for(const joint of surface.querySelectorAll<HTMLElement>('[data-node]')){
 const i=Number(joint.dataset.node)
 joint.onkeydown=e=>{
 const key=['ArrowLeft','ArrowUp','ArrowDown','ArrowRight'].indexOf(e.key)
 if(key<0&&e.key!=='Enter'&&e.key!==' ')return
 e.preventDefault();node=i
 if(key>=0)document.querySelector<HTMLButtonElement>('[data-d="wire:nudge'+key+'"]')?.click()
 else h.render()
 document.querySelector<HTMLElement>('[data-node="'+i+'"]')?.focus({preventScroll:true})
 }
 joint.onpointerdown=e=>{
 e.preventDefault()
 node=i;joint.setPointerCapture(e.pointerId)
 const next=structuredClone(s),p=next.items.find(v=>v.d===id)!
 const rect=surface.getBoundingClientRect(),pt=selectedNode(next,p)!
 let changed=false
 joint.onpointermove=m=>{
 if(Math.hypot(m.clientX-e.clientX,m.clientY-e.clientY)<2&&!changed)return
 changed=true
 moveNode(next,p,i,{x:Math.round(pt.x+(m.clientX-e.clientX)*s.w/rect.width),y:Math.round(pt.y+(m.clientY-e.clientY)*s.h/rect.height)})
 const at=selectedNode(next,p)!
 joint.style.left=at.x*100/s.w+'%';joint.style.top=at.y*100/s.h+'%'
 surface.querySelector('.paths')!.outerHTML=path(next,id,true)
 document.querySelector('.routeCheck')!.outerHTML=routeCheck(next,p)
 document.querySelector('.lengthText')!.innerHTML=lengthText(next,p)
 }
 joint.onlostpointercapture=()=>{joint.onpointermove=null;if(changed)h.commit(next);h.render()}
 }
 }
}
