import './sessions.css'
import {activities,compareModes,copyMode,initialModes,restoreModes,type Modes,type Mode,type measure} from './sessions.ts'
import {left,right,products,watts,type Desk} from './desk.ts'
import {devices,panel,screen} from './domain.ts'
import {top} from './top.ts'
import {current,exclusive} from './sync.ts'

const key='forma-sessions-1'
const t=(ar:string,en:string)=>document.documentElement.lang==='ar'?ar:en
const letter=(i:number)=>i?'B':'A'
const name=(d:number)=>'<bdi>'+devices[d].name+(d===left?' · L + R':'')+'</bdi>'
const titles=()=>({work:t('عمل','Work'),focus:t('تركيز','Focus'),meeting:t('اجتماعات','Meetings')})
const list=(ids:number[])=>ids.map(name).join(t('، ', ', '))||'—'
const signed=(n:number,unit='')=>'<bdi dir="ltr">'+(n>0?'+':'')+n+unit+'</bdi>'
const undo:Modes[]=[]
let modes:Modes,raw:string|null=null,busy=false
let state:'draft'|'saved'|'failed'|'corrupt'|'stale'='draft'
function load(s:Desk){
 if(modes)return
 try{
  raw=localStorage.getItem(key)
  modes=restoreModes(raw,s)
  if(raw)state='saved'
 }catch{modes=initialModes(s);state='corrupt'}
}
function summary(mode:Mode,i:number,r:ReturnType<typeof measure>){
 const label=t('نشاط الوضع ','Activity ')+letter(i)
 const warning=r.power?[(r.ports>4?t('منافذ غير كافية','Not enough ports'):''),(r.draw>45?t('تجاوز 45 واط','Over 45 W'):'')].filter(Boolean).join(' · '):''
 return '<article class="dsCard"><div class="dsLine"><b>'+letter(i)+'</b><select data-activity="'+i+'" aria-label="'+label+'">'+activities.map(x=>'<option value="'+x+'" '+(mode.activity===x?'selected':'')+'>'+titles()[x]+'</option>').join('')+'</select></div>'+
 '<output dir="ltr" id="session-'+letter(i)+'">'+r.total+' <small>W</small></output>'+
 '<div class="dsLoad"><bdi dir="ltr">USB '+r.draw+(r.hub?' / 45':'')+' W</bdi> · <bdi dir="ltr">AC '+r.ac+' W</bdi></div>'+
 (r.hub?'<div class="dsMeter"><i style="width:'+Math.min(100,r.draw*100/45)+'%"></i></div>':'<div class="dsNoHub"></div>')+
 '<div>'+t('منافذ USB','USB ports')+' <strong dir="ltr">'+r.ports+(r.hub?' / 4':'')+'</strong></div>'+
 '<small>'+(r.hub?'Port 4':r.ports?t('مصادر خارجية','External sources'):t('دون موزّع','No hub'))+'</small>'+
 (warning?'<p class="dsAlert">'+warning+'</p>':'')+
 (r.missing.length?'<p class="dsAlert">'+t('مفقود','Missing')+' · '+list(r.missing)+'</p>':'')+
 (!mode.ids.length?'<p>'+t('لم تختر أجهزة','No devices selected')+'</p>':'')+'</article>'
}
function section(desk:Desk){
 const {first,second,added,removed,shared,delta,portDelta}=compareModes(desk,modes)
 const ids=[...new Set([...products(desk).map(p=>p.d),...modes[0].ids,...modes[1].ids])]
 const missing=new Set([...first.missing,...second.missing])
 const message={
  draft:t('مسودة محلية','Local draft'),saved:t('محفوظ على هذا الجهاز','Saved on this device'),
  failed:t('تعذر الحفظ. بقيت التغييرات هنا.','Save failed. Your edits are still here.'),
  stale:t('تغيّرت البيانات في تبويب آخر. أعد التحميل قبل الحفظ.','Another tab changed the data. Reload before saving.'),
  corrupt:t('تعذرت قراءة النسخة المحلية. الحفظ يستبدلها.','Cannot read local data. Saving replaces it.')
 }[state]
 return '<div class="dsGrid"><section><div class="dsCards">'+summary(modes[0],0,first)+summary(modes[1],1,second)+'</div>'+
 '<div id="session-diff" aria-live="polite"><div class="dsLine"><strong dir="ltr">A → B</strong><span>'+signed(delta,' W')+' · '+signed(portDelta)+' '+t('منافذ USB','USB ports')+'</span></div>'+
 [[t('أضف','Add'),list(added)],[t('استبعد','Remove'),list(removed)],[t('مشترك','Shared'),list(shared)]].map(([k,v])=>'<div class="dsChange"><strong>'+k+'</strong><span>'+v+'</span></div>').join('')+'</div>'+
 '<div class="dsActions"><button class="primary" data-session="save" '+(busy||state==='stale'||state==='saved'?'disabled':'')+'>'+t('حفظ الوضعين','Save modes')+'</button><button class="outline" data-session="undo" '+(!undo.length||busy?'disabled':'')+'>'+t('تراجع','Undo')+'</button></div>'+
 '<p class="dsStatus" role="status">'+message+'</p></section>'+
 '<section class="dsDevices"><div class="dsRow"><h2>'+t('الأجهزة المطلوبة','Required devices')+'</h2><b>A</b><b>B</b></div>'+
 ids.map(d=>{
  const p=desk.items.find(x=>x.d===d)
  const power=d===7?t('موزّع','Hub'):d===left?watts[left]+' + '+watts[right]+' W':(screen(d)?panel(d).watts:watts[d])+' W'
  return '<div class="dsRow" data-device="'+d+'"><div class="dsModel">'+(p?'<div class="dsArt">'+top(p,'sessions')+'</div>':'')+
    '<div>'+name(d)+'<small class="'+(missing.has(d)?'dsAlert':'')+'">'+(missing.has(d)?t('غير موجود بالمكتب','Missing from desk'):'<bdi>'+power+'</bdi>')+'</small></div></div>'+
    modes.map((m,i)=>{
     const on=m.ids.includes(d)
     return '<button data-session="pick:'+i+':'+d+'" aria-label="'+letter(i)+' · '+devices[d].name+'" aria-pressed="'+on+'" '+(!on&&missing.has(d)?'disabled':'')+'>'+(on?'✓':'+')+'</button>'
    }).join('')+'</div>'
 }).join('')+
 '<div class="dsActions"><button class="outline" data-session="copy:0">'+t('نسخ','Copy')+' <bdi dir="ltr">A → B</bdi></button><button class="outline" data-session="copy:1">'+t('نسخ','Copy')+' <bdi dir="ltr">B → A</bdi></button></div>'+
 '<p class="dsNote">'+t('القدرة التقديرية للأجهزة الموجودة فقط. يستهلك الزوج منفذين. حدّ 45 واط يخص Port 4 ولا يشمل الشاشات. لا يتحكم التخطيط بأجهزة حقيقية.','Estimates include only devices on the desk. The pair uses two ports. The 45 W limit applies to Port 4, excluding monitors. No hardware is controlled.')+'</p></section></div>'
}
export function page(desk:Desk){
 load(desk)
 const empty=!desk.items.length
 return '<section id="desk-sessions"><div class="dsTitle dsLine"><h1>'+t('أوضاع المكتب','Desk modes')+'</h1><button class="outline" data-a="go/desk">'+t('العودة للمكتب','Back to desk')+'</button></div>'+
 (empty?'<div class="dsEmpty"><h2>'+t('المكتب فارغ','Empty desk')+'</h2><p>'+t('أضف أجهزة من المخطط لبدء المقارنة.','Add devices in the planner to compare modes.')+'</p><button data-a="go/desk" class="primary">'+t('فتح المخطط','Open planner')+'</button></div>':'')+
 '<div id="session-body">'+(empty&&!modes.some(m=>m.ids.length)?'':section(desk))+'</div></section>'
}
export function bind(desk:Desk){
 const node=document.querySelector<HTMLElement>('#session-body')!
 const update=(el:HTMLElement)=>{
  node.innerHTML=section(desk)
  const attr=el.hasAttribute('data-activity')?'data-activity':'data-session'
  node.querySelector<HTMLElement>('['+attr+'="'+el.getAttribute(attr)+'"]')?.focus({preventScroll:true})
 }
 function change(next:Modes,el:HTMLElement,rollback=false){
  if(!rollback){
   undo.push(modes)
   if(undo.length>40)undo.shift()
  }
  modes=next
  if(state!=='stale'&&state!=='corrupt')state='draft'
  update(el)
 }
 node.onchange=e=>{
  const select=e.target as HTMLSelectElement
  if(busy||!select.hasAttribute('data-activity'))return
  const next=structuredClone(modes)
  next[Number(select.dataset.activity)].activity=select.value as Mode['activity']
  change(next,select)
 }
 node.onclick=e=>{
  const button=(e.target as Element).closest<HTMLButtonElement>('[data-session]')
  if(!button||busy)return
  const [op,index,id]=button.dataset.session!.split(':')
  const i=Number(index) as 0|1,d=Number(id)
  if(op==='copy')change(copyMode(modes,i),button)
  if(op==='undo'&&undo.length)change(undo.pop()!,button,true)
  if(op==='pick'){
   const next=structuredClone(modes)
   const ids=next[i].ids
   next[i].ids=ids.includes(d)?ids.filter(x=>x!==d):[...ids,d]
   change(next,button)
  }
  if(op==='save'){
   busy=true
   exclusive(()=>{
    if(!current()||localStorage.getItem(key)!==raw){state='stale';return}
    const value=JSON.stringify({version:1,modes})
    localStorage.setItem(key,value)
    raw=value;state='saved'
   }).catch(()=>{state='failed'}).finally(()=>{busy=false;update(button)})
  }
 }
}
