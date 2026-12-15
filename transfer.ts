import {copyName,goodSize,relocate,roomier,settings,shift,type Settings} from './relocate.ts'
import {partName,products,stereo,right,cost,type Plan,type Desk} from './desk.ts'
import {createElement,ArrowLeft,ArrowRight,ArrowUp,ArrowDown,Lock,Unlock,Undo2,Save,Check} from 'lucide'
import './transfer.css'

const t=(ar:string,en:string)=>document.documentElement.lang==='ar'?ar:en
const icon=(i:typeof Lock)=>createElement(i,{width:18,height:18,'aria-hidden':'true'}).outerHTML
const money=(n:number)=>'<bdi>'+n.toLocaleString('en-US')+t(' ر.س',' SAR')+'</bdi>'
const esc=(s:string)=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const btn=(action:string,text:string,cls='',attrs='')=>'<button data-d="move:'+action+'" class="'+cls+'" '+attrs+'>'+text+'</button>'
const key='forma-move-draft-1'
type Session={id:string,origin:Plan,opt:Settings,selected:number,side:number,w:string,h:string,name:string,auto:boolean}
let session:Session|undefined,undo:Settings[]=[],message='',volatile=false
export const active=()=>new URLSearchParams(location.search).get('view')==='move'
const id=()=>new URLSearchParams(location.search).get('id')
const same=(p:Plan,b:Plan)=>p.name===b.name&&JSON.stringify(p.desk)===JSON.stringify(b.desk)
const num=(s:string)=>/^[0-9٠-٩]+$/.test(s.trim())?Number(s.trim().replace(/[٠-٩]/g,c=>String('٠١٢٣٤٥٦٧٨٩'.indexOf(c)))):NaN
function waiting(x:Session){
 const w=num(x.w),h=num(x.h)
 if(!goodSize(w,h))return t('أدخل عرضًا بين 40 و180 وعمقًا بين 30 و100 بأعداد صحيحة.','Whole centimeters only. Width 40–180, depth 30–100.')
 return w===x.opt.w&&h===x.opt.h?'':t('اضغط معاينة لتحديث الرسم قبل الحفظ.','Preview the new dimensions before saving.')
}
function refreshForm(x:Session){
 const pending=waiting(x),root=document.querySelector<HTMLElement>('.transfer')
 if(!root)return
 const status=root.querySelector<HTMLElement>('.moveMsg')!
 status.textContent=pending||(message==='blocked'?t('تعذّر التحريك. راجع الحافة والتداخل والتثبيت.','Move blocked. Check edges, overlap and locks.'):volatile?t('المعاينة مؤقتة حتى التحديث','Preview will not survive reload'):'')
 root.classList.toggle('pendingMove',!!pending)
 root.querySelector<HTMLButtonElement>('[data-d="move:save"]')!.disabled=!!pending||root.dataset.valid!=='true'
 for(const e of root.querySelectorAll<HTMLElement>('.moveFeedback,.stepKeys,.moveParts'))e.inert=!!pending
}
function persist(){
 try{if(session)sessionStorage.setItem(key,JSON.stringify(session));else sessionStorage.removeItem(key);volatile=false}catch{volatile=true}
}
export function reset(){session=undefined;undo=[];message='';persist()}
function ensure(saved:Plan[]){
 if(session?.id!==id()){
 undo=[]
 try{
 const x:Session=JSON.parse(sessionStorage.getItem(key)||'null')
 const o=x?.opt
 session=x&&x.id===id()&&typeof x.name==='string'&&typeof x.w==='string'&&typeof x.h==='string'&&x.origin&&goodSize(o.w,o.h)&&Array.isArray(o.locks)&&Array.isArray(o.omit)&&o.positions&&Object.values(o.positions).every(p=>Number.isInteger(p.x)&&Number.isInteger(p.y))?x:undefined
 }catch{session=undefined}
 }
 return session&&saved.some(p=>same(p,session!.origin))?session:undefined
}
function label(s:Desk){return '<bdi dir="ltr">'+s.w+' × '+s.h+'</bdi>'+t(' سم',' cm')}
function changeName(x:Session,saved:Plan[]){
 if(x.auto)x.name=copyName(x.origin.name,x.opt.w,x.opt.h,saved.map(p=>p.name))
}
type Board=(s:Desk,read:boolean,scope:string,focus:number)=>string
export function page(saved:Plan[],board:Board){
 const x=ensure(saved)
 if(!x)return '<section class="needPair"><h2>'+t('المعاينة غير متاحة','Preview unavailable')+'</h2><p>'+t('أعد فتح النقل من مكاتبك المحفوظة.','Start again from your saved desks.')+'</p>'+btn('exit',t('المخطط','Planner'),'primary')+'</section>'
 const s=x.origin.desk,o=x.opt,r=relocate(s,o),dest=r.target
 const large=r.missed.length?roomier(s,o):undefined
 const width=Math.max(s.w,dest.w),depth=Math.max(s.h,dest.h)
 const cm=t(' سم',' cm')
 const sum=(next:boolean)=>Math.round(r.lines.reduce((total,l)=>total+(next?l.after?.needed??0:l.before.needed),0)*10)/10
 const short=r.lines.filter(l=>l.after?.short).length
 const status=r.missed.length?t('لم يتّسع','Unplaced')+' · '+r.missed.map(partName).join(' / '):!dest.items.length?t('اختر جهازًا واحدًا على الأقل','Keep at least one device'):r.v.over?t('تجاوز الميزانية','Over budget'):r.v.power?t('راجع مخارج الشاحن','Check charger capacity'):short?t('كابلات قصيرة','Short cables')+' · '+short:t('اتّسعت كل الأجهزة المختارة','All selected devices fit')
 const pane=(desk:Desk,n:number)=>{
 const title=n?t('البديل','New desk'):t('الأصل','Original')
 return `<div class="transferPane ${x.side===n?'visibleDesk':''}"><div class="moveCaption"><strong>${title}</strong><b>${label(desk)}</b></div>
 <div class="plane"><div style="aspect-ratio:${width}/${depth};width:min(100%,${width*34/depth}vh)"><div style="width:${100*desk.w/width}%">${board(desk,true,'deskMove'+n,x.selected)}</div></div></div>
 <div class="moveCaption"><span>${t('المسارات','Cable runs')} · ${sum(!!n)+cm}</span><strong>${money(n?r.price:cost(s))}</strong></div></div>`
 }
 const fields=['w','h'].map((k,j)=>'<label>'+[t('العرض','Width'),t('العمق','Depth')][j]+'<input id="move'+k+'" inputmode="numeric" maxlength="4" value="'+esc(j?x.h:x.w)+'"></label>').join('')
 const picked=dest.items.find(p=>p.d===x.selected)
 const lines=s.items.map(p=>{
 const q=dest.items.find(i=>i.d===p.d),excluded=o.omit.includes(p.d),locked=o.locks.includes(p.d),wire=r.lines.find(w=>w.id===p.d)
 const channel=stereo(p.d)
 const text=excluded?t('مستبعد','Excluded'):!q?t('خارج السطح','Unplaced'):'<bdi dir="ltr">X '+q.x+' · Y '+q.y+'</bdi>'
 const coords='<small><bdi dir="ltr">X '+p.x+' · Y '+p.y+'</bdi> → '+text+'</small>'
 const cable=wire&&q&&wire.after?'<small class="'+(wire.after.short?'trouble':'')+'">'+t('مسار ','Run ')+'<bdi dir="ltr">'+wire.before.needed+' → '+wire.after.needed+' / '+wire.after.length+'</bdi>'+cm+(wire.after.short?t(' · ينقص ',' · Short ')+wire.after.short:'')+'</small>':''
 return '<div class="moveRow '+(p.d===x.selected?'currentPart ':'')+(r.missed.includes(p.d)?'missedPart':'')+'">'+btn('pick'+p.d,'<bdi>'+partName(p.d)+'</bdi>'+coords+cable,'pickPart','aria-pressed="'+(x.selected===p.d)+'"')+
 btn('pin'+p.d,icon(locked?Lock:Unlock),'lockPart','aria-label="'+t('تثبيت ','Lock ')+partName(p.d)+'" aria-pressed="'+locked+'" '+(excluded?'disabled':''))+
 (p.d===right?'<span>'+t('مع اليسار','With left')+'</span>':btn('omit'+p.d,(excluded?t('استعادة','Restore'):t('استبعاد','Omit'))+(channel?t(' الزوج',' pair'):''),'omitPart',(locked||channel&&o.locks.includes(right)?'disabled':'')))+'</div>'
 }).join('')
 const keys=[ArrowLeft,ArrowUp,ArrowDown,ArrowRight].map((ic,i)=>btn('step'+i,icon(ic),'outline','aria-label="'+[t('يسار','Left'),t('أعلى','Up'),t('أسفل','Down'),t('يمين','Right')][i]+'" '+(!picked||o.locks.includes(x.selected)?'disabled':''))).join('')
 const price=r.delta?(r.delta>0?t('زيادة ','Add '):t('توفير ','Save '))+money(Math.abs(r.delta)):t('السعر ثابت','Same price')
 return `<section class="transfer duo" data-valid="${r.ok}">
 <div class="moveTop"><div><small>${t('نقل مكتب محفوظ','Move saved desk')}</small><h1><bdi>${esc(x.origin.name)}</bdi></h1></div>${btn('exit',t('إلغاء النقل','Discard'),'outline')}</div>
 <div class="sizeForm"><div class="sizeInputs">${fields}${btn('resize',t('معاينة','Preview'),'primary')}</div><div class="movePresets">${[[80,45],[100,55],[120,60],[s.w,s.h]].map(([w,h],i)=>btn('preset'+i,i===3?t('الأصلي','Original'):'<bdi dir="ltr">'+w+' × '+h+'</bdi>','outline','aria-pressed="'+(w===o.w&&h===o.h)+'"')).join('')}</div></div>
 <div class="moveMsg" role="status"></div>
 <div class="moveSwitch">${btn('side0',t('الأصل','Original'),'outline','aria-pressed="'+!x.side+'"')}${btn('side1',t('البديل','New desk'),'outline','aria-pressed="'+!!x.side+'"')}</div>
 <div class="moveMaps">${pane(s,0)}${pane(dest,1)}</div>
 <div class="moveFeedback ${!r.ok||short?'hasIssue':''}"><div><strong>${status}</strong><small>${t('كل مربع 10 سم · التظليل خارج السطح','10 cm grid · Hatching is outside the desk')+(r.missed.length?t(' · السعر يشمل الأجهزة غير الموضوعة',' · Price includes unplaced items'):'')}</small></div>
 ${large?btn('larger',t('جرّب ','Try ')+'<bdi dir="ltr">'+large.join(' × ')+'</bdi>','outline'):''}</div>
 <div class="moveControls"><div><h2>${t('مواضع الأجهزة','Device positions')}</h2><small>${t('ثبّت الإحداثيات الأصلية بالقفل. التحريك بخطوة 1 سم.','Lock original coordinates. Move in 1 cm steps.')}</small></div>
 <div class="stepKeys" dir="ltr"><bdi>${x.selected>=0?partName(x.selected):''}</bdi>${keys}</div></div>
 <div class="moveParts">${lines}</div>
 <p class="mapKey">${t('المسار قبل النقل ← بعد النقل / المتاح. تتغيّر نقاط الانحناء الخارجة عن الحدود فقط. التكلفة للأجهزة، ولا تشمل السطح.','Routes show before → after / available. Outlying bends are clipped to the new surface. Device price excludes the desk.')}</p>
 <div class="moveDock">${btn('undo',icon(Undo2)+t('تراجع','Undo'),'outline',undo.length?'':'disabled')}<strong>${price}</strong>${btn('save',icon(Save)+t('حفظ نسخة','Save copy'),'primary',r.ok?'':'disabled')}</div></section>`
}
type Hooks={go:(s:string)=>void,render:()=>void,modal:(a:string,b:string)=>void,store:(plan:Plan)=>boolean}
export function command(action:string,saved:Plan[],h:Hooks){
 const dialog=document.querySelector('dialog')!,i=Number(action.match(/\d+$/)?.[0])
 if(action.startsWith('start')){
 const plan=saved[i]
 if(!plan)return
 const initial=settings(plan.desk.w,plan.desk.h)
 session={id:crypto.randomUUID(),origin:structuredClone(plan),opt:initial,w:String(initial.w),h:String(initial.h),side:1,selected:plan.desk.items[0]?.d??-1,name:'',auto:true}
 changeName(session,saved);message='';undo=[];persist()
 dialog.close();h.go('/desk?view=move&id='+session.id);return
 }
 if(action==='exit'){reset();dialog.close();h.go('/desk');return}
 const x=ensure(saved)
 if(!x)return
 const o=x.opt,s=x.origin.desk,next=structuredClone(o)
 message=''
 if(waiting(x)&&/^(save|confirm|step|pin|omit|larger)/.test(action)){refreshForm(x);return}
 if(action==='save'){
 if(!relocate(s,o).ok)return
 h.modal(t('حفظ مكتب مستقل','Save separate desk'),'<p>'+t('يظل الأصل والمسودة والسلة كما هي.','Original, draft and cart stay unchanged.')+'</p><label>'+t('الاسم الجديد','New name')+'<input id="moveName" maxlength="32" value="'+esc(x.name)+'"></label><p role="status"></p>'+btn('confirm',t('حفظ نسخة','Save copy'),'primary'))
 return
 }
 if(action==='confirm'){
 const name=(document.getElementById('moveName') as HTMLInputElement).value.trim()
 const error=(v:string)=>dialog.querySelector('[role=status]')!.textContent=v
 if(!name||name.length>32||saved.some(p=>p.name.toLowerCase()===name.toLowerCase())){error(t('اختر اسمًا جديدًا غير مستخدم.','Choose an unused name.'));return}
 const r=relocate(s,o)
 if(!r.ok||!h.store({name,desk:r.target})){error(t('تعذّر الحفظ. بقيت النسخة في المعاينة.','Save failed. Preview retained.'));return}
 reset();dialog.close();h.go('/desk')
 document.querySelector<HTMLButtonElement>('[data-d=plans]')?.click();return
 }
 if(action.startsWith('pick'))x.selected=i
 if(action.startsWith('side'))x.side=i
 if(action==='undo'&&undo.length)x.opt=undo.pop()!
 if(action.startsWith('pin')){
 if(o.omit.includes(i))return
 next.locks=o.locks.includes(i)?o.locks.filter(d=>d!==i):[...o.locks,i]
 delete next.positions[i];x.selected=i
 }
 if(action.startsWith('omit')){
 const ids=stereo(i)?[10,11]:[i]
 if(ids.some(d=>o.locks.includes(d)))return
 next.omit=o.omit.includes(i)?o.omit.filter(d=>!ids.includes(d)):[...o.omit,...ids]
 next.positions={}
 }
 if(action.startsWith('step')){
 const shifted=shift(s,o,x.selected,i)
 if(!shifted)message='blocked'
 else next.positions=shifted.positions
 }
 if(action.startsWith('preset')||action==='resize'||action==='larger'){
 const wh=action==='larger'?roomier(s,o):action==='resize'?[num(x.w),num(x.h)]:[[80,45],[100,55],[120,60],[s.w,s.h]][i]
 if(!wh||!goodSize(wh[0],wh[1])){refreshForm(x);return}
 else{[next.w,next.h]=wh;x.w=String(next.w);x.h=String(next.h);next.positions={};x.side=1}
 }
 if(JSON.stringify(o)!==JSON.stringify(next)){
 undo.push(o);if(undo.length>30)undo.shift();x.opt=next
 }
 if(x.opt!==o){
 x.w=String(x.opt.w);x.h=String(x.opt.h);x.side=1
 changeName(x,saved)
 }
 persist();h.render()
 document.querySelector<HTMLButtonElement>('[data-d="move:'+action+'"]')?.focus({preventScroll:true})
}
export function bind(){
 const x=session
 if(!x||!document.querySelector('.transfer'))return
 refreshForm(x)
 for(const key of ['w','h'] as const){
 const el=document.querySelector<HTMLInputElement>('#move'+key)
 if(!el)continue
 el.oninput=()=>{x[key]=el.value;message='';persist();refreshForm(x)}
 el.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();document.querySelector<HTMLButtonElement>('[data-d="move:resize"]')?.click()}}
 }
 for(const el of document.querySelectorAll<HTMLButtonElement>('.pickPart')){
 el.onkeydown=e=>{
 const i=['ArrowLeft','ArrowUp','ArrowDown','ArrowRight'].indexOf(e.key)
 if(i===-1)return
 e.preventDefault()
 const d=Number(el.dataset.d?.slice(9))
 if(x.selected!==d)el.click()
 document.querySelector<HTMLButtonElement>('[data-d="move:step'+i+'"]')?.click()
 document.querySelector<HTMLButtonElement>('[data-d="move:pick'+d+'"]')?.focus({preventScroll:true})
 }
 }
}
