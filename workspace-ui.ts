import {devices,frames,panel} from './domain.ts'
import {evaluateWorkspace,example,gutter,levels,readSize} from './workspace.ts'
import './workspace.css'

const t=(ar:string,en:string)=>document.documentElement.lang==='ar'?ar:en
export const active=()=>new URLSearchParams(location.search).get('view')==='workspace'
type Layout=NonNullable<ReturnType<typeof evaluateWorkspace>>
const dims=(w:number,h:number)=>'<bdi dir="ltr">'+w+' × '+h+'</bdi>'
const current=()=>{
 const values=history.state?.workspace
 return Array.isArray(values)&&values.length===6&&values.every(x=>typeof x==='string')?[...values] as string[]:[...example]
}
function save(values:string[]){
 history.replaceState({...history.state,workspace:values},'')
}
function drawing(plan:Layout,index:number){
 const {w,h,ok}=plan.results[index],id='wsClip'+index
 const x=(plan.maxW-w)/2,y=(plan.maxH-h)/2
 const windows=plan.windows.map((v,i)=>{
 const accents=i?['#047a70','#d4f4ed']:['#0058d9','#deedff']
 const unit=Math.min(v.w/900,v.h/700,1.15)
 const rows=Array.from({length:5},(_,j)=>`<rect x="50" y="${205+j*91}" width="41" height="41" rx="9" fill="${accents[1]}"/><rect x="120" y="${208+j*91}" width="${300-j%3*53}" height="16" rx="7" fill="#91a6b9"/><rect x="120" y="${238+j*91}" width="200" height="9" rx="4" fill="#cedae4"/>`).join('')
 const bars=[120,260,190,330,220,360,430].map((n,j)=>'<rect x="'+(82+j*110)+'" y="'+(635-n)+'" width="66" height="'+n+'" rx="10" fill="'+(j===6?accents[0]:'#92bcfa')+'"/>').join('')
 return `<g transform="translate(${v.x} 0)"><rect width="${v.w}" height="${v.h}" fill="#fff"/>
 <rect width="${v.w}" height="${Math.min(132*unit,v.h)}" fill="${accents[0]}"/>
 <g transform="scale(${unit})"><text x="54" y="96" font-size="88" font-family="Arial" font-weight="700" fill="white">${i?'B':'A'}</text>
 ${[0,1,2].map(n=>'<circle cx="'+(v.w/unit-55-n*40)+'" cy="68" r="11" fill="white" opacity=".85"/>').join('')}
 ${i?rows:bars}</g></g>`
 }).join('')
 return `<svg class="wsScene" dir="ltr" aria-hidden="true" viewBox="0 0 ${plan.maxW} ${plan.maxH}">
 <defs><clipPath id="${id}"><rect width="${w}" height="${h}"/></clipPath>
 <pattern id="${id}grid" width="80" height="80" patternUnits="userSpaceOnUse"><path d="M80 0H0V80" fill="none" stroke="#b1c8db" stroke-width="3"/></pattern></defs>
 <g transform="translate(${x} ${y})">
 <rect class="wsSpace" width="${w}" height="${h}" fill="#d2e3f1"/><rect width="${w}" height="${h}" fill="url(#${id}grid)"/>
 <g class="wsWindows" clip-path="url(#${id})">${windows}</g>
 <rect width="${w}" height="${h}" fill="none" stroke="#273743" stroke-width="2" vector-effect="non-scaling-stroke"/>
 ${!ok&&plan.width>w?'<path d="M'+(w-10)+' 0V'+h+'" stroke="#c6391d" stroke-width="4" vector-effect="non-scaling-stroke"/>':''}
 ${!ok&&plan.height>h?'<path d="M0 '+(h-10)+'H'+w+'" stroke="#c6391d" stroke-width="4" vector-effect="non-scaling-stroke"/>':''}
 </g></svg>`
}
export function page(){
 const fields=[t('العرض','Width'),t('الارتفاع','Height')]
 return `<section class="ws">
 <div class="wsHead"><h1>${t('مساحة العمل','Workspace size')}</h1><button class="outline" data-a="go/compare">${t('المواصفات','Specifications')}</button></div>
 <div class="wsTools">
 ${['A','B'].map((v,i)=>'<fieldset><legend>'+t('نافذة ','Window ')+v+'</legend>'+fields.map((title,j)=>'<label>'+title+'<input id="ws'+(i*2+j)+'" dir="ltr" inputmode="numeric" autocomplete="off" aria-describedby="wsError"></label>').join('')+'</fieldset>').join('')}
 <div class="wsAction"><button id="wsExample">${t('مثال العمل','Work example')}</button><small>${t('فاصل ثابت','Fixed gap')} · ${gutter} px</small></div></div>
 <div id="wsError" role="alert"></div>
 <div class="wsNote"><span id="wsRequired"></span><span>${t('مقياس منطقي موحّد، والأحجام المعروضة نسبية','Same logical scale · not actual size')}</span></div>
 <div class="wsPair">${frames.map((d,i)=>`<article><div class="wsTitle">
 <div><strong>${devices[d].name}</strong><small>${panel(d).inches}″ · <bdi dir="ltr">${panel(d).res}</bdi> px</small></div>
 <label>${t('التكبير','Scale')} <select id="ws${4+i}" aria-label="${devices[d].name+' '+t('نسبة التكبير','Scale')}" dir="ltr">${levels.map(n=>'<option value="'+n+'">'+n+'%</option>').join('')}</select></label></div><div class="wsOut" aria-live="polite"></div></article>`).join('')}</div>
 <p class="wsFoot">${t('القطر بالبوصة والدقة الأصلية يصفان الشاشة. نحسب المساحة المنطقية بقسمة الدقة على معامل التكبير وتقريب كل بُعد للأسفل دون أشرطة النظام. الحافة الحمراء تعني تجاوز المساحة. المحاكاة لا تغيّر إعداداتك.','Diagonal in inches and native pixels describe the panel. Logical pixels are native dimensions divided by scale, rounded down without system bars. Red edges mark overflow. This estimate leaves your settings unchanged.')}</p>
 </section>`
}
function draw(values:string[]){
 const plan=evaluateWorkspace(values)
 const message=document.getElementById('wsError')!
 message.textContent=plan?'':t('أدخل أبعادًا صحيحة من 1 إلى 9999 بكسل.','Enter whole dimensions from 1 to 9999 pixels.')
 document.querySelectorAll<HTMLInputElement>('.wsTools input').forEach((el,i)=>el.setAttribute('aria-invalid',String(readSize(values[i])===null)))
 document.getElementById('wsRequired')!.innerHTML=plan?t('المطلوب ','Required ')+dims(plan.width,plan.height)+' px':''
 const delta=(n:number)=>n===0?t('تطابق','Exact'):Math.abs(n)+' '+(n>0?t('متبقٍ','spare'):t('عجز','short'))
 document.querySelectorAll<HTMLElement>('.wsOut').forEach((el,i)=>{
 if(!plan){el.innerHTML='';return}
 const result=plan.results[i]
 el.innerHTML=`<div class="wsArea">${drawing(plan,i)}</div>
 <div class="wsVerdict"><strong>${dims(result.w,result.h)} px</strong><b class="${result.ok?'yes':'no'}">${result.ok?t('تتسعان','Fits'):t('لا تتسعان','Does not fit')}</b></div>
 <div class="wsDelta"><span>${t('العرض','Width')} · ${delta(result.dx)}</span><span>${t('الارتفاع','Height')} · ${delta(result.dy)}</span></div>
 ${result.best?'<button class="wsBest" data-best="'+i+'" '+(result.scale===result.best?'disabled':'')+'>'+t('أكبر تكبير مناسب','Largest fitting scale')+' · <bdi dir="ltr">'+result.best+'%</bdi></button>':'<small>'+t('لا تتسعان عند أي تكبير متاح.','No available scale fits.')+'</small>'}`
 const best=el.querySelector<HTMLButtonElement>('.wsBest')
 if(best)best.onclick=()=>{
 const next=current()
 next[4+i]=String(result.best)
 save(next);bind();document.getElementById('ws'+(4+i))!.focus({preventScroll:true})
 }
 })
}
export function bind(){
 if(!document.querySelector('.ws'))return
 const values=current()
 document.querySelectorAll<HTMLInputElement|HTMLSelectElement>('.ws input,.ws select').forEach((el,i)=>{
 el.value=values[i]
 el.oninput=()=>{values[i]=el.value;save(values);draw(values)}
 })
 document.getElementById('wsExample')!.onclick=()=>{save([...example]);bind()}
 draw(values)
}
export {evaluateWorkspace}
