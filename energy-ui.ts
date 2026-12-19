import './energy.css'
import {calculate,decode,defaults,hours,loadWatts,type Scenarios} from './energy.ts'
import {partName,type Desk} from './desk.ts'
import {screen} from './domain.ts'
import {top} from './top.ts'
import {current} from './sync.ts'

const key='forma-energy-1'
const t=(ar:string,en:string)=>document.documentElement.lang==='ar'?ar:en
let raw:string|null=null,plans=defaults(),saved=defaults()
let state:'draft'|'saved'|'failed'|'corrupt'|'stale'='draft'
const edits:Scenarios[]=[]
try{
 raw=localStorage.getItem(key)
 saved=decode(raw)
 plans=structuredClone(saved)
 if(raw)state='saved'
}catch{state='corrupt'}
const name=(i:number)=>i?'B':'A'
const number=(kwh:number)=>String(Number(kwh.toFixed(5)))
function input(d:number,i:number){
 const label=(d===-1?t('الأيام','Days'):partName(d)+' · '+t('ساعات يومية','Hours per day'))+' · '+name(i)
 return '<div class="enCell"><input dir="ltr" autocomplete="off" inputmode="'+(d===-1?'numeric':'decimal')+'" aria-label="'+label+'" aria-describedby="energy-validation" maxlength="6" data-period="'+i+'" data-load="'+d+'">'+
 (d===-1?'':'<small dir="ltr" data-kwh></small>')+'</div>'
}
function row(id:number,title:string){
 return '<div class="enRow">'+title+input(id,0)+input(id,1)+'</div>'
}
export function page(desk:Desk){
 const devices=desk.items.filter(x=>loadWatts(x.d))
 const charger=desk.items.some(x=>x.d===7)
 const title='<div class="enTitle"><h1>'+t('استهلاك الطاقة','Energy calculator')+'</h1><button class="outline" data-a="go/desk">'+t('العودة للمكتب','Back to desk')+'</button></div>'
 if(!devices.length)return '<section class="energy">'+title+'<div class="enEmpty"><h2>'+t('أضف جهازًا إلى المكتب','Add a device to your desk')+'</h2><p>'+
 (charger?t('لا نعدّ قدرة خرج Port 4 استهلاكًا مستقلًا.','The output rating of Port 4 is not a separate load.'):t('المخطط فارغ. أضف جهازًا لمقارنة استهلاكه.','Your layout is empty. Add a device to compare energy use.'))+'</p><button class="primary" data-a="go/desk">'+t('فتح المخطط','Open planner')+'</button></div></section>'
 const labels=t('ساعات التشغيل يوميًا','Hours per day')
 return '<section class="energy">'+title+
 '<div class="enLayout"><div class="enOverview"><section id="energy-result" aria-live="polite" aria-atomic="true"></section>'+
 '<div class="enActions"><button class="primary" data-energy="save">'+t('حفظ المقارنة','Save comparison')+'</button><button class="outline" data-energy="undo">'+t('تراجع','Undo')+'</button></div>'+
 '<div id="energy-status" role="status"></div></div>'+
 '<div class="enSchedule"><div class="enRow enHeader"><h2>'+labels+'</h2><b>A</b><b>B</b></div>'+
 row(-1,'<div><strong>'+t('عدد الأيام','Days')+'</strong><small dir="ltr">1 – 365</small></div>')+
 '<p id="energy-validation" role="alert"></p>'+
 devices.map(p=>row(p.d,'<div class="enItem"><div class="enArt">'+top(p,'energy')+'</div><div><bdi>'+partName(p.d)+'</bdi><small dir="ltr">'+loadWatts(p.d)+' W · '+(screen(p.d)?'AC':'USB')+'</small></div></div>')).join('')+
 '<div class="enNotes">'+t('التقدير لكل جهاز = الواط × ساعات التشغيل اليومية × الأيام ÷ ١٠٠٠. نفترض قدرة ثابتة خلال التشغيل. الأرقام توضيحية.','Estimate per device = watts × daily hours × days ÷ 1,000. Assumes constant draw during use. Figures are illustrative.')+
 (charger?'<p>'+t('يُحسب استهلاك الأجهزة المتصلة فقط. لا نضيف قدرة خرج Port 4 أو فواقد الشحن.','Port 4 output and charging losses are excluded. Connected devices count individually.')+'</p>':'')+'</div></div></div></section>'
}
function comparison(values:(number|null)[]){
 const [a,b]=values
 const max=Math.max(a??0,b??0)
 const diff=a===null||b===null?null:Number((b-a).toFixed(5))
 return '<h2>'+t('إجمالي الاستهلاك','Total energy')+'</h2>'+values.map((v,i)=>
 '<div class="enBar"><div><b>'+name(i)+'</b><output dir="ltr" id="energy-'+name(i)+'">'+(v===null?'—':number(v))+' <small>kWh</small></output></div>'+
 '<div class="enTrack"><span style="width:'+(max&&v!==null?v/max*100:0)+'%"></span></div></div>').join('')+
 '<div class="enDelta" id="energy-delta">'+(diff===null?t('راجع القيم المعلّمة','Check highlighted values'):diff===0?t('الاستهلاك متساوٍ','Equal consumption'):
 t(diff<0?'استهلاك B أقل بمقدار ':'استهلاك B أعلى بمقدار ','B uses ')+'<bdi dir="ltr">'+number(Math.abs(diff))+' kWh</bdi>'+t('',diff<0?' less':' more'))+'</div>'
}
export function bind(desk:Desk){
 const root=document.querySelector<HTMLElement>('.energy')!
 const result=root.querySelector<HTMLElement>('#energy-result')
 if(!result)return
 const fields=Array.from(root.querySelectorAll('input'))
 const undo=root.querySelector<HTMLButtonElement>('[data-energy=undo]')!
 const save=root.querySelector<HTMLButtonElement>('[data-energy=save]')!
 const status=root.querySelector<HTMLElement>('#energy-status')!
 const validation=root.querySelector<HTMLElement>('#energy-validation')!
 function update(reset=false){
  const data=calculate(desk,plans)
  const bad=data.some(plan=>plan.invalid.length)
  for(const field of fields){
   const d=Number(field.dataset.load),i=Number(field.dataset.period)
   if(reset)field.value=d===-1?plans[i].days:hours(plans[i],d,i)
   field.setAttribute('aria-invalid',String(data[i].invalid.includes(d)))
   if(d!==-1){
    const v=data[i].rows.find(row=>row.d===d)!.kwh
    field.nextElementSibling!.textContent=v===null?'—':number(v)+' kWh'
   }
  }
  result!.innerHTML=comparison(data.map(x=>x.kwh))
  validation.textContent=bad?t('أدخل من ١ إلى ٣٦٥ يومًا صحيحًا، ومن ٠ إلى ٢٤ ساعة بمنزلتين عشريتين كحد أقصى.','Use 1–365 whole days and 0–24 hours with up to two decimal places.'):''
  undo.disabled=!edits.length
  save.disabled=bad||state==='stale'||state==='saved'
  status.textContent={
   draft:t('احفظ الساعات والأيام على هذا الجهاز فقط.','Save hours and days on this device only.'),
   saved:t('تم الحفظ على هذا الجهاز.','Saved on this device.'),
   stale:t('تغيّرت البيانات في تبويب آخر. أعد التحميل لمراجعتها.','Data changed in another tab. Reload to review it.'),
   failed:t('تعذر الحفظ. بقيت تعديلاتك هنا، حاول مجددًا.','Could not save. Edits are still here. Try again.'),
   corrupt:t('تعذرت قراءة الإعدادات. الحفظ سيستبدلها بالقيم المعروضة.','Could not read settings. Saving replaces them with the values shown.')
  }[state]
 }
 for(const field of fields){
  let started=false
  field.onfocus=()=>{started=false}
  field.oninput=()=>{
   if(!started){
    edits.push(structuredClone(plans))
    if(edits.length>50)edits.shift()
    started=true
   }
   const d=Number(field.dataset.load),plan=plans[Number(field.dataset.period)]
   if(d===-1)plan.days=field.value
   else plan.hours[d]=field.value
   if(state!=='corrupt'&&state!=='stale')state='draft'
   update()
  }
 }
 undo.onclick=()=>{
  const previous=edits.pop()
  if(!previous)return
  plans=previous
  if(state!=='stale'&&state!=='corrupt')state='draft'
  update(true)
 }
 save.onclick=()=>{
  if(calculate(desk,plans).some(x=>x.invalid.length))return
  try{
   if(localStorage.getItem(key)!==raw||!current())state='stale'
   else{
    // Keep the previous saved hours for temporarily absent devices.
    const active=structuredClone(saved)
    for(const [i,plan] of plans.entries()){
     active[i].days=plan.days.trim()
     for(const {d} of desk.items)if(loadWatts(d))active[i].hours[d]=hours(plan,d,i).trim()
    }
    const next=JSON.stringify({version:1,plans:active})
    localStorage.setItem(key,next)
    saved=active;raw=next;state='saved'
   }
  }catch{state='failed'}
  update()
 }
 update(true)
}
