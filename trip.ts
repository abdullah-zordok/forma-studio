import {devices,editions} from './domain.ts'
import {defaults,estimate,parseTrip,type Fields} from './listening.ts'
import './trip.css'
const t=(ar:string,en:string)=>document.documentElement.lang==='ar'?ar:en
export const active=()=>location.pathname==='/compare'&&new URLSearchParams(location.search).get('view')==='trip'
function fields():Fields{
 const f=history.state?.trip?.fields
 return Array.isArray(f)&&f.length===4&&f.every(x=>typeof x==='string')?[...f] as Fields:[...defaults]
}
export function restored(ids:number[]){
 const list=history.state?.trip?.ids
 return active()&&Array.isArray(list)&&list.length>=2&&list.every(x=>editions.includes(x))&&new Set(list).size===list.length?list:ids
}
function remember(ids:number[],values=fields()){
 history.replaceState({...history.state,trip:{ids,fields:values}},'')
}
function duration(sec:number){
 const h=Math.floor(sec/3600),m=Math.floor(sec/60)%60,s=sec%60
 return '<bdi>'+[h?h+t(' س','h'):'',m||!h&&!s?m+t(' د','m'):'',s?s+t(' ث','s'):''].filter(Boolean).join(' ')+'</bdi>'
}
function values(ids:number[]){
 const {plan,errors}=parseTrip(fields())
 const messages=[t('الأيام من 1 إلى 365','Days must be 1–365'),t('حتى 24 ساعة في اليوم','At most 24 hours a day'),t('الدقائق من 0 إلى 59 والمدة دقيقة على الأقل','Minutes must be 0–59 with at least one minute daily'),t('الشحن من 0 إلى 100','Charge must be 0–100')]
 document.querySelectorAll('.tripFields input').forEach((el,i)=>el.setAttribute('aria-invalid',String(errors[i])))
 const msg=document.querySelector('.tripErrors')!
 msg.textContent=plan?'':[t('أدخل أعدادًا صحيحة','Use whole numbers'),...messages.filter((_,i)=>errors[i])].join(' · ')
 const chart=document.querySelector<HTMLElement>('.tripChart')!
 chart.hidden=!plan
 if(!plan)return
 const scores=ids.map(i=>estimate(plan,devices[i].battery))
 const scale=Math.max(plan.required,...scores.map(x=>x?.available??0))
 chart.style.setProperty('--tripNeed',100*plan.required/scale+'%')
 chart.querySelector('.tripNeed')!.innerHTML=duration(plan.required)
 chart.querySelector('.tripMax')!.innerHTML=duration(scale)
 chart.querySelectorAll<HTMLElement>('.tripScore').forEach((el,j)=>{
 const x=scores[j]
 if(!x){el.innerHTML=t('مدة البطارية غير متاحة','Battery duration unavailable');return}
 const {gap,available,stop,cap}=x
 const state=gap<0?'shortage':gap?'surplus':'exact'
 const status=gap<0?t('ينقص','Short by'):gap?t('فائض','Spare'):t('تطابق تام','Exact fit')
 const note=stop?t('ينفد في اليوم ','Runs out on day ')+stop.day+(stop.elapsed?t(' بعد ',' after ')+duration(stop.elapsed)+t(' من استماع ذلك اليوم',' of listening that day'):t(' قبل بدء الاستماع',' before listening')):''
 el.innerHTML=`<div class="tripNumbers ${state}"><span>${t('متاح','Available')} <strong>${duration(available)}</strong></span><b>${status} ${gap?duration(Math.abs(gap)):''}</b></div>
 <div class="tripTrack ${state}" aria-hidden="true"><i style="width:${100*available/scale}%"></i></div>
 <div class="tripDetail">${note?'<span>'+note+'</span>':''}<span>${t('الحد اليومي','Daily limit')} · ${duration(cap*60)}</span></div>`
 })
}
export function page(ids:number[],thumb:(i:number,c:number)=>string){
 const labels=[t('أيام','Days'),t('ساعات','Hours'),t('دقائق','Minutes'),t('الشحن %','Charge %')]
 return `<section class="trip">
 <div class="tripForm"><h2>${t('هل تكفي شحنة واحدة؟','Will one charge last?')}</h2>
 <p>${t('حدّد أيام الرحلة ومدة الاستماع اليومية والشحن عند البداية.','Enter your trip length, daily listening time and starting charge.')}</p>
 <div class="tripFields">${labels.map((title,i)=>'<label>'+title+'<input id="trip'+i+'" inputmode="numeric" dir="ltr" autocomplete="off" aria-describedby="tripErrors"></label>').join('')}</div>
 <div class="tripErrors" id="tripErrors" role="alert"></div>
 <button data-a="tripReset">${t('استعادة المثال','Reset example')}</button>
 <details class="tripRule"><summary>${t('تقدير خطّي لشحنة واحدة','Linear estimate · one charge')}</summary><p>${t('تقدير خطّي من ساعات الفهرس ونسبة البداية دون إعادة شحن أو استهلاك خامل. الحد اليومي مقرب للأسفل لدقيقة كاملة. الأداء الفعلي قد يختلف.','Linear estimate from catalogue hours and starting charge, without recharge or idle drain. Daily limits round down to whole minutes. Actual performance may vary.')}</p></details>
 </div>
 <div class="tripChart" aria-live="polite">
 <div class="tripKey"><span>${t('المطلوب للرحلة','Trip requirement')} <b class="tripNeed"></b></span><small>${t('المقياس','Scale')} · 0 – <span class="tripMax"></span></small></div>
 ${ids.map(i=>'<article class="tripRow" data-trip="'+i+'"><button class="tripView" data-a="peek'+i+'">'+thumb(i,editions.indexOf(i))+'<span><bdi>'+devices[i].name+'</bdi><small>'+t('التفاصيل','Details')+' ↗</small></span></button><div class="tripScore"></div></article>').join('')}
 </div></section>`
}
export function bind(ids:number[]){
 if(!document.querySelector('.tripFields'))return
 remember(ids)
 document.querySelectorAll<HTMLInputElement>('.tripFields input').forEach((el,i)=>{
 el.value=fields()[i]
 el.oninput=()=>{const f=fields();f[i]=el.value;remember(ids,f);values(ids)}
 })
 values(ids)
}
export function reset(ids:number[]){remember(ids,[...defaults]);bind(ids)}
export {parseTrip}
