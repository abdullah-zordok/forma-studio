import {audit,fixes,checkSample,type Problem,type Fix,type Reason} from './check.ts'
import {right,cost,partName,type Desk} from './desk.ts'
import {createElement,ArrowLeft,ArrowRight,Check,Lock,Undo2,ScanLine} from 'lucide'
import './review.css'

const t=(ar:string,en:string)=>document.documentElement.lang==='ar'?ar:en
const icon=(i:typeof Check)=>createElement(i,{width:18,height:18,'aria-hidden':'true'}).outerHTML
const money=(n:number)=>'<bdi>'+n.toLocaleString('en-US')+t(' ر.س',' SAR')+'</bdi>'
const diff=(n:number)=>n?(n>0?t('زيادة ','Add '):t('توفير ','Save '))+money(Math.abs(n)):t('دون تكلفة إضافية','No price change')
const btn=(action:string,body:string,style='',attrs='')=>'<button data-d="test:'+action+'" class="'+style+'" '+attrs+'>'+body+'</button>'
const names=(ids:number[])=>ids.map(d=>'<bdi>'+partName(d)+'</bdi>').join(' · ')
export const inReview=()=>new URLSearchParams(location.search).get('view')==='check'
const fromCart=()=>new URLSearchParams(location.search).get('source')==='cart'
type State={source:Desk,current:Desk,stack:Desk[],cart:boolean,locks:number[],margin:number,index:number,preview:Fix|null,sample:boolean,last:string}
let state:State|undefined
export function stopReview(){state=undefined}
function init(s:Desk,cart:boolean,sample=false){
 state={source:s,current:structuredClone(sample?checkSample():s),stack:[],cart,locks:[],margin:0,index:0,preview:null,sample,last:''}
}
export function entry(s:Desk,cart=false){
 const count=audit(s).list.length
 return btn(cart?'cart':'start',icon(ScanLine)+t('فحص المكتب','Desk check')+(count?' <b>'+count+'</b>':icon(Check)),'checkEntry')
}
export const titles=():Record<Reason,string>=>({
 empty:t('المكتب فارغ','Empty desk'),edge:t('تجاوز حافة المكتب','Outside the desk'),overlap:t('تداخل جهازين','Overlapping devices'),
 ports:t('مخارج غير كافية','Not enough ports'),watts:t('تجاوز قدرة الشاحن','Charger overloaded'),budget:t('تجاوز الميزانية','Over budget'),
 short:t('كابل أقصر من المسار','Cable too short'),reserve:t('هامش غير كافٍ','Not enough spare length'),
 mouse:t('حركة الفأرة محدودة','Mouse area blocked'),balance:t('توزيع غير متوازن','Uneven speaker spacing')
})
export function detail(p:Problem,s:Desk,reserve:number){
 const {v,center}=audit(s,reserve),cm=t(' سم',' cm')
 switch(p.reason){
 case 'empty':return t('افتح المخطط وأضف جهازًا لبدء الفحص.','Open the planner and add a device to begin.')
 case 'edge':return t('جزء من الجهاز يتجاوز حدود السطح.','Part of the device extends past the surface.')
 case 'overlap':return t('تتداخل مساحتا الجهازين على سطح المكتب.','These two footprints intersect on the desk.')
 case 'ports':return t('المخارج المطلوبة ','Ports needed ')+v.ports+t(' والمتاح 4.',' with only 4 available.')
 case 'watts':return '<bdi dir="ltr">'+v.draw+' W / 45 W</bdi> · '+t('الزيادة ','Excess ')+p.amount+' W'
 case 'budget':return t('الزيادة على الميزانية ','Over budget by ')+money(p.amount)
 case 'reserve':case 'short':{
 const line=v.lines.find(l=>l.d===p.ids[0])!
 return '<bdi dir="ltr">'+line.needed+(reserve?' + '+reserve:'')+' / '+line.length+cm+'</bdi> · '+t('ينقص ','Short by ')+Number((line.needed+reserve-line.length).toFixed(1))+cm}
 case 'mouse':return t('منطقة حركة الفأرة تتجاوز الحافة أو تتقاطع مع جهاز.','The movement area crosses an edge or another device.')
 case 'balance':return t('يُقاس التماثل حول محور يبعد ','Symmetry axis at ')+center+cm+t(' عن اليسار، بهامش 1 سم.',' from the left, with 1 cm tolerance.')
 }
}
export function actionTitle(f:Fix){
 return ({move:t('تحريك ','Move ')+names(f.ids),direct:t('مسار مباشر دون انحناءات','Straighten cable route'),align:t('توزيع الزوج بالتساوي','Center speaker pair'),compact:'Grid 75 → Grid Mini',smaller:'Frame 32 → Frame 24',external:t('إزالة Port 4 واستخدام مصادر خارجية','Remove Port 4 and use external sources')})[f.action]
}
type Board=(s:Desk,read:boolean,scope:string,focus:number,others:number[],affected:number[])=>string
export function reviewPage(desk:Desk,cart:Desk|null,board:Board){
 const source=fromCart()?cart:desk
 if(!source)return '<section class="needPair"><h2>'+t('لا يوجد مكتب في السلة','No desk in the cart')+'</h2>'+btn('planner',t('المخطط','Planner'),'primary')+'</section>'
 if(!state||state.source!==source||state.cart!==fromCart())init(source,fromCart())
 const x=state!,s=x.current,{list,hard,v}=audit(s,x.margin)
 if(!list[x.index])x.index=0
 const selected=list[x.index],f=x.preview,shown=f?.desk??s,after=audit(shown,x.margin)
 const targets=f?f.ids.map(d=>f.action==='compact'?6:f.action==='smaller'?8:d):selected?.ids??[]
 const active=targets[0]??-1
 const options=selected&&!f?fixes(s,selected,x.locks,x.margin):[]
 const cm=t(' سم',' cm')
 const status=(n:number)=>n?t('ملاحظات','Findings')+' · '+n:t('اجتاز الفحص التجريبي','Demo checks passed')
 const title=t('فحص المكتب','Desk check')
 const returnText=x.cart?t('السلة','Cart'):t('المخطط','Planner')
 const lockText=t('تثبيت الأجهزة','Lock devices')
 const cap=t('هامش 10 سم','10 cm spare')
 const choices=options.map((option,i)=>btn('preview'+i,'<span>'+actionTitle(option)+'<small>'+diff(option.delta)+'</small></span>'+icon(t('ar','en')==='ar'?ArrowLeft:ArrowRight),'repair','data-fix="'+option.action+'"')).join('')
 const hint=t('لا يوجد حل يقلل الملاحظات دون مشكلة جديدة. جرّب تعديل الأبعاد أو المواضع في المخطط.','No change reduces findings without adding a new issue. Check dimensions or move devices manually.')
 const line=(label:string,value:string)=>'<div class="checkMetric"><small>'+label+'</small><strong>'+value+'</strong></div>'
 const affected=[...new Set(list.flatMap(p=>p.ids))]
 const cards=list.map((p,i)=>btn('select'+i,'<b class="'+(p.hard?'redFlag':'blueFlag')+'">'+(i+1)+'</b><span>'+titles()[p.reason]+'<small>'+(p.reason==='budget'?money(p.amount):names(p.ids))+'</small></span>'+icon(t('ar','en')==='ar'?ArrowLeft:ArrowRight),'finding','data-issue="'+p.reason+'" aria-pressed="'+(i===x.index)+'"')).join('')
 return `<section class="checkPage">
 <div class="checkHead"><div>${btn('leave',icon(t('ar','en')==='ar'?ArrowRight:ArrowLeft)+returnText,'link')}<h1>${title}</h1></div>
 ${!f?btn('example',x.sample?t('العودة لتجهيزي','My setup'):t('جرّب مثالًا','Try sample'),'outline'):''}</div>
 <div class="checkMode">${x.sample?t('مثال تجريبي · مكتب منفصل','Demo · Sample desk'):x.cart?t('نسخة من السلة · السلة محفوظة','Cart copy · Original cart protected'):t('نسخة مؤقتة · المسودة محفوظة','Working copy · Draft protected')}
 ${!f?'<div>'+btn('locks',icon(Lock)+lockText+(x.locks.length?' · '+x.locks.length:''),'outline')+btn('margin',(x.margin?icon(Check):'')+cap,'outline','aria-pressed="'+!!x.margin+'"')+'</div>':''}</div>
 <div class="checkGrid">
 <section class="inspectMap"><div class="checkPanel">
 <div class="mapLegend"><strong>${f?t('معاينة الإصلاح','Fix preview'):status(list.length)}</strong><bdi dir="ltr">${s.w} × ${s.h+cm}</bdi></div>
 ${board(shown,true,'deskCheck',active,targets,f?[]:affected)}
 <div class="checkMetrics">${line(t('الإجمالي','Total'),money(cost(shown)))}${line(t('المخارج','Ports'),after.v.hub?'<bdi dir="ltr">'+after.v.ports+' / 4</bdi>':t('خارجية','External'))}${line(t('القدرة','USB load'),'<bdi dir="ltr">'+after.v.draw+' W</bdi>')}${line(t('المتاح','Free area'),'<bdi>'+after.v.free+cm+'²</bdi>')}</div></div>
 ${!f&&selected?'<div class="checkDetail" aria-live="polite"><strong>'+titles()[selected.reason]+'</strong> · '+names(selected.ids)+'<p>'+detail(selected,s,x.margin)+'</p></div>':''}
 ${!f&&x.last?'<p role="status" class="checkNote">'+x.last+'</p>':''}
 </section>
 <section class="checkRail">
 ${f?`<h2>${actionTitle(f)}</h2><p>${diff(f.delta)}</p>
 <div class="effect"><span>${t('الملاحظات','Findings')}</span><bdi dir="ltr">${list.length} → ${f.remaining}</bdi></div>
 <div class="effect"><span>${t('إجمالي المكتب','Desk total')}</span><bdi dir="ltr">${money(cost(s))} → ${money(cost(shown))}</bdi></div>
 ${f.ids.map(d=>{const before=s.items.find(p=>p.d===d)!,next=shown.items.find(p=>p.d===d)
 return '<div class="effect"><bdi>'+partName(d)+'</bdi><bdi dir="ltr">'+(f.action==='direct'?v.lines.find(l=>l.d===d)!.needed+' → '+after.v.lines.find(l=>l.d===d)!.needed+cm:next?'('+before.x+', '+before.y+') → ('+next.x+', '+next.y+')':f.action==='external'?t('إزالة','Remove'):partName(active))+'</bdi></div>'}).join('')}
 <p>${f.action==='external'?t('يفترض توفر مصادر خارجية مستقلة دون تكلفة ضمن النموذج.','Assumes separate external sources at no additional cost in this demo.'):t('يُطبّق التعديل على نسخة الفحص فقط.','Only the working copy changes.')}</p>
 ${btn('apply',t('اعتماد وإعادة الفحص','Apply and recheck'),'primary')}${btn('cancel',t('إلغاء المعاينة','Cancel preview'),'more')}`:
 selected?`<div class="checkSummary"><h2>${t('نتيجة الفحص','Check results')}</h2><span>${hard} ${t('مانعة','blocking')} · ${list.length-hard} ${t('تنبيه','advisory')}</span></div>
 <div class="findingList">${cards}</div>
 <h3>${t('معاينة الحلول','Preview fixes')}</h3>${choices||'<p>'+(x.locks.length?t('جرّب فك التثبيت. ','Try unlocking devices. '):'')+(selected.reason==='empty'?detail(selected,s,0):hint)+'</p>'}`:
 `<div class="allClear">${icon(Check)}<h2>${status(0)}</h2><p>${t('لا تعارضات ظاهرة في بيانات هذا التصميم.','No conflicts found in this layout.')}</p>
 ${[t('المساحة والحواف','Space and edges'),t('المخارج والحمل','Ports and load'),t('أطوال الكابلات','Cable runs'),...(s.items.some(p=>p.d===right)?[t('تماثل المكبّرين','Speaker symmetry')]:[])].map(v=>'<div>'+icon(Check)+v+'</div>').join('')}</div>`}
 </section></div>
 <p class="mapKey">${t('فحص افتراضي. يضيف خيار الهامش 10 سم للطول المطلوب فقط. التثبيت يحمي الجهاز ومساره أثناء الفحص.','Demo only. Spare length adds 10 cm to the requirement. Locks protect each device and its route during checks.')}</p>
 ${!f?'<div class="checkDock">'+btn('undo',icon(Undo2)+t('تراجع','Undo'),'outline',x.stack.length?'':'disabled')+'<strong>'+money(cost(s))+'</strong>'+btn(x.stack.length||x.sample?'copy':'leave',x.stack.length||x.sample?t('نقل للمخطط','Use in planner'):t('عودة','Return'),'primary')+'</div>':''}
 </section>`
}
type Hooks={go:(url:string)=>void,render:()=>void,modal:(title:string,html:string)=>void,commit:(s:Desk)=>void}
export function handleTest(key:string,desk:Desk,cart:Desk|null,h:Hooks){
 const dialog=document.querySelector('dialog')!
 if(key==='start'||key==='cart'){
 stopReview();dialog.close();h.go('/desk?view=check'+(key==='cart'?'&source=cart':''));return
 }
 if(key==='planner'){h.go('/desk');return}
 if(!state||state.source!==(state.cart?cart:desk)){stopReview();dialog.close();h.render();return}
 const x=state,s=x.current
 const before=audit(s,x.margin),i=Number(key.match(/\d+$/)?.[0])
 const prev=x.preview
 const count=(n:number)=>t('الملاحظات ','Findings ')+ '<bdi dir="ltr">'+before.list.length+' → '+n+'</bdi>'
 const choose=()=>{x.index=0;x.preview=null;x.last=''}
 if(key==='leave'){stopReview();h.go(x.cart?'/cart':'/desk');return}
 if(key==='example'){
 if(x.stack.length){h.modal(t('تبديل النسخة؟','Switch copy?'),'<p>'+t('ستفقد تعديلات الفحص فقط.','Only temporary check edits will be discarded.')+'</p>'+btn('switch',t('متابعة','Continue'),'primary'));return}
 key='switch'
 }
 if(key==='switch')init(x.source,x.cart,!x.sample)
 if(key==='locks'){
 h.modal(t('تثبيت الأجهزة','Lock devices'),'<p>'+t('لا تقترح تغييرات على موضع الجهاز أو مساره.','Exclude changes to the device and its cable route.')+'</p>'+s.items.map(p=>btn('lock'+p.d,partName(p.d)+(x.locks.includes(p.d)?icon(Check):icon(Lock)),'extra','aria-pressed="'+x.locks.includes(p.d)+'"')).join('')+btn('done',t('تم','Done'),'primary'));return
 }
 if(/^lock\d/.test(key)){
 x.locks=x.locks.includes(i)?x.locks.filter(d=>d!==i):[...x.locks,i]
 const el=dialog.querySelector<HTMLButtonElement>('[data-d="test:'+key+'"]')!
 el.setAttribute('aria-pressed',String(x.locks.includes(i)))
 el.innerHTML=partName(i)+icon(x.locks.includes(i)?Check:Lock)
 h.render();return
 }
 if(key==='margin'){x.margin=x.margin?0:10;choose()}
 if(key.startsWith('select'))x.index=i
 if(key.startsWith('map')){
 const n=before.list.findIndex(p=>p.ids.includes(i))
 if(n<0||x.preview)return
 x.index=n
 }
 if(key.startsWith('preview')){
 const problem=before.list[x.index]
 if(!problem)return
 x.preview=fixes(s,problem,x.locks,x.margin)[i]??null
 }
 if(key==='cancel')x.preview=null
 if(key==='apply'&&prev){
 x.stack.push(s);x.current=prev.desk;choose()
 x.last=count(audit(x.current,x.margin).list.length)+' · '+diff(prev.delta)
 }
 if(key==='undo'&&x.stack.length){x.current=x.stack.pop()!;choose();x.last=t('تم التراجع','Undone')+' · '+count(audit(x.current,x.margin).list.length)}
 if(key==='copy'){
 h.modal(t('نقل النسخة إلى المخطط؟','Use copy in planner?'),'<p>'+t('تستبدل المسودة فقط. تظل السلة والمكاتب المحفوظة كما هي. يمكنك التراجع من المخطط.','Replace the draft only. Your cart and saved desks stay unchanged. Undo is available in the planner.')+'</p><div class="effect"><span>'+t('المسودة ← النسخة','Draft to copy')+'</span><bdi dir="ltr">'+money(cost(desk))+' → '+money(cost(s))+'</bdi></div><p>'+t('الملاحظات المتبقية ','Remaining findings ')+before.list.length+'</p>'+btn('commit',t('تأكيد النقل','Confirm copy'),'primary'));return
 }
 if(key==='commit'){dialog.close();h.commit(structuredClone(s));stopReview();h.go('/desk');return}
 dialog.close();h.render()
 const page=document.querySelector('.checkPage')
 const active=page?.querySelector<HTMLElement>('.finding[aria-pressed=true]')
 if(active)active.scrollIntoView({inline:'nearest',block:'nearest'})
 if(key.startsWith('select')||key.startsWith('map')||key.startsWith('preview')||['apply','cancel','undo','switch'].includes(key))page?.scrollIntoView({block:'start'})
 const focus=key.startsWith('preview')?'apply':key==='apply'||key==='undo'||key==='cancel'?'select'+x.index:key==='done'?'locks':key
 const el=page?.querySelector<HTMLElement>('[data-d="test:'+focus+'"]')??page?.querySelector<HTMLElement>('.checkDock .primary')
 el?.focus({preventScroll:true})
}
