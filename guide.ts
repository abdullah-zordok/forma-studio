import {partName,stereo,right,spacing} from './desk.ts'
import {devices,extras,total,screen,panel} from './domain.ts'
import {dims,type Desk} from './desk.ts'
import {assess} from './desk-diff.ts'
import {review,type Layout} from './guide-state.ts'
import './guide.css'
export const showingGuide=()=>new URLSearchParams(location.search).get('view')==='guide'
export function currentGuide(saved:Layout[]){
 const id=new URLSearchParams(location.search).get('id')
 return id?saved.find(v=>v.guideId===id):undefined
}
type UI={
 t:(a:string,b:string)=>string,b:(a:string,text:string,c?:string)=>string,
 money:(n:number)=>string,esc:(s:string)=>string,size:(x:number,y:number)=>string,
 board:(s:Desk,read:boolean,scope:string,focus:number)=>string,issues:(s:Desk)=>string,summary:(s:Desk)=>string,
 printer:string
}
export function guidePage(plan:Layout|undefined,selected:number,offline:boolean,ui:UI){
 const {t,b,money,esc,size,board,issues,summary,printer}=ui
 const back=b('backDesk',t('المخطط','Planner'),'link')+b('plans',t('مكاتبي','My desks'),'link')
 if(!plan)return '<section class="needPair"><h1>'+t('الدليل غير متاح','Guide unavailable')+'</h1><p>'+t('اختر مكتبًا محفوظًا في هذا المتصفح.','Choose a desk saved in this browser.')+'</p>'+back+'</section>'
 const s=plan.desk,v=assess(s),r=review(plan),count=s.items.length
 const active=s.items.some(p=>p.d===selected)?selected:s.items[0]?.d
 const activeLine=v.lines.find(x=>x.d===active)
 const cm=t(' سم',' cm')
 const tags={added:t('جديد','New'),position:t('تغيّر الموضع','Moved'),kit:t('تغيّر التخصيص','Kit changed'),route:t('تغيّر المسار','Route changed'),fit:t('تغيّر التوافق','Fit changed')}
 const card=(n:number)=>{
 const p=s.items[n],id=p.d,device=devices[id===right?10:id],line=v.lines.find(x=>x.d===id),[w,h]=dims(p)
 const finish=[t('فضي','Silver'),t('جرافيت','Graphite'),t('أزرق','Blue')][p.c]
 const parts=p.a.map(i=>'<bdi>'+extras[i].name+'</bdi>').join(' + ')
 const pad=device.kind===0?' · '+(p.p?t('نسيج شبكي','Mesh fabric'):t('جلد صناعي','Vegan leather')):''
 const cable=line?(screen(id)?'AC':line.port===null?t('خارجي','External'):line.port?'Port 4 · C'+line.port:t('لا مخرج','No port'))+' · <bdi dir="ltr">'+line.needed+' / '+line.length+'</bdi>'+cm+(line.short?' · '+t('ينقص ','Short ')+line.short+cm:''):''
 const change=r.changed[id]?.map(x=>tags[x]).join(' · ')
 return `<div class="guideRow ${id===active?'noted':''}" data-row="${id}">
 <div class="entry" role="button" tabindex="0" aria-pressed="${active===id}" data-d="note:${id}">
 <span class="seq">${n+1}</span><div class="description">
 <div class="entryTitle"><bdi>${partName(id)}</bdi>${id===right?t('ضمن الزوج','Included'):money(total(p))}</div>
 <div>${finish+pad}${stereo(id)?' · '+(id===right?t('يمين','Right'):t('يسار · سعر الزوج','Left · Pair price')):''}${parts?' · '+parts:''}</div>
 <div>${screen(id)?t('قاعدة ','Base '):''}${size(w,h)} · <bdi dir="ltr">X ${p.x} · Y ${p.y}${p.turn?' · 90°':''}</bdi>${screen(id)?' · '+t('عرض الشاشة ','Panel ')+panel(id).width+cm:''}</div>
 ${line?'<div class="lineNote '+(line.short?'short':'')+'">'+cable+'</div>':''}
 ${change?'<em>'+change+'</em>':''}</div></div>
 <label class="tick"><input type="checkbox" data-d="tick:${id}" data-check="${id}" aria-label="${t('مراجعة','Review')} ${partName(id)}" ${r.done.includes(id)?'checked':''}><span aria-hidden="true">${r.done.includes(id)?'✓':''}</span></label>
 </div>`
 }
 const status=r.blocked?t('توجد ملاحظات','Needs attention'):r.complete?t('تمت مراجعة البنود','Checklist reviewed'):t('بنود مُراجعة','Items reviewed')
 const changes=[r.resized?t('تغيّرت الأبعاد','Resized'):'',r.removed.length?t('أُزيل ','Removed ')+r.removed.map(d=>partName(d)).join(' / '):'',r.delta?(r.delta>0?t('زيادة السعر ','Price increase '):t('انخفاض السعر ','Price decrease '))+money(Math.abs(r.delta)):''].filter(Boolean)
 const fromPair=new URLSearchParams(location.search).has('pair')
 return `<section class="guide">
 <div class="guideNav">${back}${fromPair?b('toPair',t('المقارنة','Comparison'),'link'):''}</div>
 <div class="paperBrand" dir="ltr"><img src="/brand/mark.svg" width="26" height="26" alt=""> FORMA Studio</div>
 <div class="guideHead"><div><small>${t('دليل التجهيز · تجريبي','Setup guide · Demo')}</small><h1><bdi>${esc(plan.name)}</bdi></h1></div>
 <div class="guideActions">${b('editPlan',t('تعديل المكتب','Edit desk'),'outline')}${count?b('print',printer+t('طباعة A4','Print A4'),'primary'):''}</div></div>
 ${offline?'<p class="warning" role="alert">'+t('تعذّر الحفظ. التغييرات مؤقتة.','Storage unavailable. Changes are temporary.')+'</p>':''}
 ${changes.length?'<div class="changeLine">'+changes.join(' · ')+'</div>':''}
 ${count?`<div class="guideGrid">
 <div class="mapSide"><div class="guideMap">
 <div class="mapLegend"><strong>${size(s.w,s.h)}</strong><span>${t('كل مربع كبير 10 سم','10 cm grid')}</span></div>
 ${board(s,true,'deskGuide',active)}
 ${s.items.some(p=>p.d===right)?'<div class="duoMeasure">'+t('المسافة بين المركزين','Center spacing')+' · '+spacing(s).cm+cm+'</div>':''}
 <div class="mapLegend"><span>${t('مجموع أطوال المسارات','Total cable length')}</span><strong>${v.cable+cm}</strong></div>
 </div>
 <div class="selectedInfo" aria-live="polite"><span class="seq">${s.items.findIndex(p=>p.d===active)+1}</span><bdi>${partName(active)}</bdi><span>${activeLine?'<bdi dir="ltr">'+activeLine.needed+'</bdi>'+cm:t('بدون مسار','No route')}</span></div>
 <p class="mapKey">${t('الإحداثيات من أعلى اليسار بالسنتيمتر. طول المسار المطلوب / المتاح. القياسات تقديرية.','Coordinates in cm from top left. Cable run shown as required / available. Measurements are approximate.')}</p>
 ${issues(s)+summary(s)}
 </div>
 <div class="guideList">
 <div class="guideTotal"><div role="status" class="${r.blocked?'hold':''}">${status} · <bdi dir="ltr">${r.done.length} / ${count}</bdi></div><strong>${money(v.price)}</strong></div>
 <progress value="${r.done.length}" max="${count}" aria-label="${status}"></progress>
 ${s.items.map((_,n)=>card(n)).join('')}
 <p class="mapKey">${t('يشمل كل سعر تخصيص الجهاز وملحقاته.','Each price includes the finish and accessories.')+(offline?'':t(' تُحفظ علامات المراجعة محليًا.',' Review marks are saved locally.'))}</p>
 </div></div>`:'<p class="needPair">'+t('المكتب فارغ. افتح التعديل وأضف جهازًا ثم حدّث التصميم.','Empty desk. Edit it, add a device and update the design.')+'</p>'}
 </section>`
}
