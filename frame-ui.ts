import {devices,extras,lift,panel,screen,baseSize,price,total,change,fresh,type Kit} from './domain.ts'
import {monitor} from './frame-art'
import {createElement,ArrowLeft,ArrowRight,Columns2,Box,Monitor,ZoomIn,ZoomOut,RotateCcw,Info} from 'lucide'
import './frames.css'
const t=(ar:string,en:string)=>document.documentElement.lang==='ar'?ar:en
const icon=(i:typeof Box)=>createElement(i,{width:19,height:19,'stroke-width':1.7}).outerHTML
const money=(n:number)=>'<bdi>'+n.toLocaleString('en-US')+t(' ر.س',' SAR')+'</bdi>'
const btn=(a:string,content:string,cls='',label='')=>'<button data-a="'+a+'" class="'+cls+'" '+(label?'aria-label="'+label+'" title="'+label+'"':'')+'>'+content+'</button>'
let rear=false,zoom=false
export function face(back=false){rear=back;zoom=false}
export function magnify(){zoom=!zoom}
export function frameSpecs(i:number){
 const d=panel(i)
 return [
 [t('القطر','Diagonal'),d.inches+t(' بوصة',' in')],
 [t('الدقة','Resolution'),'<bdi>'+d.res+'</bdi>'],
 [t('التردد','Refresh'),d.hz+' Hz'],
 [t('عرض اللوحة','Panel width'),d.width+t(' سم',' cm')],
 [t('القاعدة بالسم','Base in cm'),'<bdi>'+d.base.join(' × ')+'</bdi>'],
 [t('المداخل','Inputs'),(i===8?'HDMI':'2 × HDMI')+' + DisplayPort'],
 [t('الطاقة','Power'),'AC · '+d.watts+' W'],
 [t('التثبيت','Mount'),'Lift · 100 × 100 mm'],
 [t('الوزن','Weight'),devices[i].weight[0]+t(' كجم',' kg')],
 [t('السعر الأساسي','Base price'),money(devices[i].price)]]
}
export const frameThumb=(v:Kit)=>'<div class="thumb frameThumb">'+monitor(v,false,true)+'</div>'
export const discover=()=>btn('open8',icon(Monitor)+t('شاشات المكتب','Monitors'),'link discover')
export function frameHome(k:Kit,swatches:string){
 const m=panel(k.d),raised=k.a.includes(lift),name=devices[k.d].name
 const other=change(k,k.d===8?9:8)
 return `<section class="studio frameStudio">
 <section class="stage frameStage">
 <div class="line frameTools"><div class="faceTabs">${btn('front',t('الأمام','Front'),rear?'':'sel')}${btn('back',t('الخلف','Rear'),rear?'sel':'')}</div>
 ${btn('detail',icon(zoom?ZoomOut:ZoomIn),'icon',t('تبديل التكبير','Toggle zoom'))}</div>
 <div id="frameView" tabindex="0" role="group" aria-label="${name} · ${t('اسحب أو استخدم السهمين لتغيير الوجه','Swipe or use arrow keys to change view')}" class="${zoom?'closer ':''}${rear?'rear':''}">${monitor(k,rear)}</div>
 <div class="measure" dir="ltr"><i></i>${m.width} ${t('سم','cm')}<i></i></div>
 <div class="frameCaption" dir="ltr">${rear?btn('ports',icon(Info)+(k.d===9?'2 × ':'')+'HDMI · DP · AC','link'):'<span>'+m.inches+'″ &nbsp; / &nbsp; '+m.res+' &nbsp; / &nbsp; '+m.hz+' Hz</span>'}</div>
 </section>
 <section class="panel">
 <div class="line eyebrow"><span>${t('شاشة مكتبية · تجريبي','Monitor · Demo')}</span>${btn('specs',icon(Info)+t('المواصفات','Specifications'),'link')}</div>
 <h1 dir="ltr">${name}</h1>
 <div class="line pricing"><strong>${money(total({...k,q:1}))}</strong><small>${t('متوفر','In stock')}</small></div>
 <div class="options"><div class="field">${t('مقاس الشاشة','Screen size')}</div><div class="choices">${[8,9].map(i=>btn(i===k.d?'specs':'previewFrame'+i,panel(i).inches+'″ · '+(i===8?'FHD':'4K'),i===k.d?'sel':'')).join('')}</div>
 ${swatches}
 <div class="field">${t('الحامل','Stand')} <span> / <bdi>${baseSize(k).join(' × ')}</bdi> ${t('سم','cm')}</span></div>
 <div class="choices">${btn('standard',t('القاعدة المرفقة','Included base'),raised?'':'sel')}${btn('lift','Lift · +'+money(extras[lift].price),raised?'sel':'')}</div>
 </div>
 <div class="buy">${btn('go/kit',t('كوّن باقتك','Build your kit')+icon(t('ar','en')==='ar'?ArrowLeft:ArrowRight),'primary')}${btn('go/compare',icon(Columns2)+t('قارن','Compare'),'outline')}</div>
 <div class="frameActions"><button data-d="framePreview" class="link">${icon(Monitor)}${t('جرّب على مكتب','Try on a desk')}</button>${btn('box',icon(Box)+t('داخل العلبة','In the box'),'link')}</div>
 </section></section>`
}
export function bindFrame(render:()=>void){
 const el=document.getElementById('frameView')
 if(!el)return
 if(el.dataset.pulse){
 const c=Number(el.dataset.pulse),side=rear
 import('./pulse-art').then(({artwork})=>{if(el.isConnected)el.innerHTML=artwork(c,side)}).catch(()=>{el.innerHTML=btn('front',t('إعادة المحاولة','Retry'),'outline')})
 }
 let start:number|null=null
 el.onpointerdown=e=>{start=e.clientX;el.setPointerCapture(e.pointerId)}
 el.onpointercancel=()=>start=null
 el.onpointerup=e=>{if(start!==null&&Math.abs(e.clientX-start)>30){face(!rear);render()}start=null}
 el.onkeydown=e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();face(!rear);render();document.getElementById('frameView')?.focus({preventScroll:true})}}
}
export function swapInfo(k:Kit,i:number){
 const next=change(k,i)
 return '<div class="frameSwap">'+[k,next].map(v=>'<div>'+frameThumb(v)+'<strong>'+devices[v.d].name+'</strong><small>'+panel(v.d).width+t(' سم عرض',' cm wide')+'</small>'+money(total({...v,q:1}))+'</div>').join('')+'</div><p>'+t('فرق السعر للوحدة','Unit price change')+' '+money(price(next)-price(k))+'</p>'+btn('device'+i,t('تطبيق الاستبدال','Apply replacement'),'primary')
}


export function pulseThumb(c:number){
 return '<div class="thumb stereoThumb" style="--housing:'+['#c8d2da','#4b5660','#347bc0'][c]+'"><i></i><i></i></div>'
}
export function pulseHome(k:Kit,options:string){
 return `<section class="studio frameStudio pulseStudio">
 <section class="stage frameStage">
 <div class="line frameTools"><div class="faceTabs">${btn('front',t('الأمام','Front'),rear?'':'sel')}${btn('back',t('الخلف','Rear'),rear?'sel':'')}</div>
 ${btn('detail',icon(zoom?ZoomOut:ZoomIn),'icon',t('تبديل التكبير','Toggle zoom'))}</div>
 <div id="frameView" data-pulse="${k.c}" tabindex="0" role="group" aria-label="Pulse Duo · ${t('اسحب أو استخدم السهمين لتغيير الوجه','Swipe or use arrow keys to change view')}" class="${zoom?'closer ':''}${rear?'rear':''}"></div>
 <div class="frameCaption" dir="ltr">${rear?btn('specs',icon(Info)+'USB-C · AUX · LINK','link'):'L &nbsp; / &nbsp; R &nbsp; · &nbsp; 2 × 12 W'}</div>
 </section><section class="panel">
 <div class="line eyebrow"><span>${t('زوج مكبّرات مكتبية · تجريبي','Desktop speakers · Demo')}</span>${btn('specs',icon(Info)+t('المواصفات','Specs'),'link')}</div>
 <h1 dir="ltr">Pulse Duo</h1>
 <div class="line pricing"><strong>${money(price(k))}</strong><small>${t('سعر الزوج','Price per pair')}</small></div>
 <div class="field">${t('فئة الصوت','Speakers')}</div><div class="choices">${btn('open2','Pulse Mini')}${btn('specs','Pulse Duo','sel')}</div>
 ${options}
 <div class="duoFacts"><span>${t('لكل مكبّر','Each unit')}</span><bdi dir="ltr">12 × 14 × 20 ${t('سم','cm')}</bdi></div>
 <div class="buy"><button class="primary" data-d="studio">${icon(Monitor)}${t('جرّب التوزيع','Try on a desk')}</button>${btn('go/compare',icon(Columns2)+t('قارن','Compare'),'outline')}</div>
 <div class="frameActions">${btn('go/kit',t('كوّن باقتك','Build your kit'),'link')}${btn('box',icon(Box)+t('داخل العلبة','In the box'),'link')}</div>
 </section></section>`
}
