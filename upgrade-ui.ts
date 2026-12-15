import {available,retention,suggestName} from './retain'
import type {Layout} from './guide-state'
import './retain.css'
import {targetReview} from './target'
import {titles,detail,actionTitle} from './review'
import {partName} from './desk'
import type {Problem} from './check'
import {type Unit} from './upgrade.ts'
import {devices} from './domain.ts'
import {left,right,type Plan,type Desk} from './desk.ts'
import {choice} from './desk-compare'
import './upgrade.css'

type T=(ar:string,en:string)=>string
type State={pair:number[],snapshot:string,side:number,owned:number[][],versions?:Desk[][],issue?:number}
type UI={t:T,b:(op:string,label:string,style?:string)=>string,esc:(s:string)=>string,money:(n:number)=>string,board:(s:Desk,r:boolean,key:string)=>string}
const consentKey='forma-upgrade-preview'
let fallbackToken=''
function authorizePreview(id:string){
 fallbackToken=id
 try{sessionStorage.setItem(consentKey,id)}catch{}
}
function currentPreview(id:string){
 try{return sessionStorage.getItem(consentKey)===id}catch{return fallbackToken===id}
}
export const active=()=>!!history.state?.upgrade
export function open(saved:Plan[],pair:number[],render:()=>void){
 authorizePreview('')
 const upgrade:State={pair,snapshot:JSON.stringify(pair.map(i=>saved[i])),side:0,owned:[[],[]]}
 history.pushState({upgrade},'','/desk?view=compare&upgrade=1')
 scrollTo(0,0);render()
}
function read(saved:Plan[]){
 const state:State=history.state.upgrade
 const plans=state.pair.map(i=>saved[i])
 if(JSON.stringify(plans)!==state.snapshot)return null
 choice.pair=state.pair
 const from=plans[state.side],to=plans[1-state.side],owned=state.owned[state.side]
 state.versions??=[[],[]]
 const stack=state.versions[state.side]
 const target=stack.at(-1)??structuredClone(to.desk)
 return {state,from,to,owned,stack,target,...targetReview(from.desk,target,owned,state.issue)}
}
function label(u:Unit,t:T){
 if(u.a>=0)return u.name+' · '+devices[u.d].name
 const finish=[t('فضي','Silver'),t('جرافيت','Graphite'),t('أزرق','Blue')][u.c]
 const pad=devices[u.d].kind?'':u.p?t(' · شبكي',' · Mesh'):t(' · جلد صناعي',' · Vegan leather')
 return u.name+(u.d===left?t(' (زوج)',' (pair)'):'')+' · '+finish+pad
}
function finding(p:Problem,t:T){
 const unit=p.reason==='budget'?t(' ر.س',' SAR'):p.reason==='watts'?' W':p.reason==='ports'?'':t(' سم',' cm')
 const devices=p.reason==='budget'?'':p.ids.map(partName).join(' / ')
 return [p.hard?t('عائق','Blocker'):t('تنبيه','Warning'),titles()[p.reason],devices,p.amount?(p.reason==='short'?t('ينقص ','Short by '):'')+p.amount+unit:''].filter(Boolean).join(' · ')
}
export function page(saved:Layout[],ui:UI){
 const {t,b,esc,money,board}=ui
 const data=read(saved)
 const back=b('up:back',t('للمقارنة','Compare desks'),'outline')
 if(!data)return '<p>'+t('تغيّر المكتبان. افتح المقارنة من جديد.','Saved desks changed. Reopen comparison.')+'</p>'+back
 if(history.state.retain)return preview(data,saved,ui)
 const {from,to,owned,r,report,issue,options,target,stack}=data
 const names=[from,to].map(x=>'<bdi>'+esc(x.name)+'</bdi>')
 const keep=t('إعادة استخدام','Reuse'),buy=t('شراء','Buy'),extra=t('فائض','Spare')
 const line=(x:Unit)=>'<bdi>'+label(x,t)+'</bdi>'
 const count=(v:typeof report)=>t('عوائق ','Blockers ')+v.hard+' · '+t('تنبيهات ','Warnings ')+(v.list.length-v.hard)
 const amount=(n:number)=>'<bdi dir="ltr">'+(n>0?'+':'')+n.toLocaleString('en-US')+'</bdi> '+t('ر.س','SAR')
 const budget=report.list.find(p=>p.reason==='budget')
 const affected=issue&&issue.reason!=='budget'?[issue]:report.list.filter(p=>p.reason!=='budget')
 const map=board(target,true,'deskUpgrade').replace(/data-unit="(\d+)"/g,(_,id)=>{
 const d=+id===right?left:+id
 const need=r.buy.some(u=>u.d===d),has=r.keep.some(u=>u.d===d)
 const faults=affected.filter(p=>p.ids.includes(+id))
 const flag=faults.length?(faults.some(x=>x.hard)?'hard':'soft'):''
 return 'data-flag="'+flag+'" data-unit="'+id+'" data-kind="'+(need?has?'mix':'buy':'keep')+'"'
 })
 const inventory=(units:Unit[])=>units.map(line).join(' / ')||'—'
 const changes=options.map(({fix,next,after,change},i)=>`
 <article class="repairQuote" data-repair="${fix.action}">
 <strong>${actionTitle(fix)}</strong>
 <div class="quotePrice">${t('الشراء','Purchases')} ${money(r.total)} ${t('←','→')} ${money(next.total)} <span>(${amount(change)})</span></div>
 <div>${t('قيمة المكتب','Desk value')} ${money(after.v.price)} (${amount(fix.delta)}) · ${count(after)}</div>
 <div>${t('تشتري','Buy')} · ${inventory(next.buy)}</div>
 <div>${keep} · ${inventory(next.keep)}</div>
 <div>${extra} · ${inventory(next.spare)}</div>
 ${fix.action==='external'?t('يفترض توفر مصادر خارجية بلا تكلفة.','Assumes external sources at no cost.'):''}
 ${b('up:try'+i,t('تجربة على النسخة','Try on copy'),'primary')}</article>`).join('')
 const status=count(report)
 const checkPanel=`<section class="targetCheck" tabindex="-1">
 <div class="line"><h2>${t('فحص الهدف','Target check')}</h2>${stack.length?b('up:undo',t('تراجع','Undo'),'outline'):''}</div>
 <small>${t('قيمة التجهيز / الميزانية','Full desk / budget')} · ${money(report.v.price)} / ${money(target.limit)}</small>
 ${stack.length?'<div class="keepEntry">'+t('تعديلات مؤقتة','Temporary edits')+' · '+stack.length+b('up:retain',t('حفظ كمكتب مستقل','Save as new desk'),'primary')+'</div>':''}
 <div class="findings">${report.list.map((p,j)=>'<button class="'+(p.hard?'hard':'soft')+'" aria-pressed="'+(issue===p)+'" data-d="up:see'+j+'">'+finding(p,t)+'<span>'+(issue===p?'−':'+')+'</span></button>').join('')}</div>
 ${issue?'<div class="repairPanel"><div>'+detail(issue,target,0)+'</div><p>'+t('تظل ملكيتك كما هي. معاينة الأثر قبل التجربة','Ownership stays unchanged. Preview before trying')+'</p>'+(changes||t('لا يوجد إصلاح تلقائي مناسب. راجع المخطط.','No suitable automatic fix. Review the planner.'))+'</div>':''}
 </section>`
 const tally=(list:Unit[])=>list.map(u=>'<div class="upLine">'+line(u)+money(u.value)+'</div>').join('')
 const item=(u:Unit,i:number)=>{
 const checked=owned.includes(i),j=r.origin.indexOf(i)
 const result=j<0?extra:keep+(u.d===r.target[j].d?'':' · '+devices[r.target[j].d].name)
 return '<button data-d="up:item'+i+'" aria-pressed="'+checked+'"><i aria-hidden="true">'+(checked?'✓':'')+'</i>'+line(u)+'<small>'+(checked?result:t('غير مملوك','Not owned'))+'</small></button>'
 }
 return `<section class="upgrade duo">
 <div class="line upTitle"><h1>${t('تكلفة الترقية','Upgrade cost')}</h1>${back}</div>
 <div class="upFlow"><div><small>${t('المصدر','Source')}</small>${names[0]}</div>${b('up:flip','⇄ '+t('عكس','Swap'),'outline')}<div><small>${t('المكتب المطلوب','Target')}</small>${names[1]}</div></div>
 <div class="upGrid">
 <div class="upMap">
 <div class="upTotal" role="status"><div><small>${t('مشترياتك','To buy')} · ${r.buy.length}</small><strong>${money(r.total)}</strong></div><div><small>${t('وفّرت بإعادة الاستخدام','Saved by reuse')}</small>${money(r.saved)}</div></div>
 <button class="upJump" data-d="up:list"><span>${r.buy.length?r.buy.slice(0,2).map(u=>'<bdi>'+u.name+'</bdi>').join(' + ')+(r.buy.length>2?' …':''):t('كل القطع متوفرة','All items covered')}</span><span>${t('القائمة ↓','View list ↓')}</span></button>
 <button class="auditLink" data-d="up:check">${t('فحص الهدف','Target check')} · ${status} ↓</button><div class="upPlot">${budget?'<div class="budgetFlag">'+t('فوق ميزانية المكتب بـ ','Desk over budget by ')+money(budget.amount)+'</div>':''}${map}</div>
 <div class="upKey"><span>+ ${buy} · ${r.buy.length}</span><span>✓ ${keep} · ${r.keep.length}</span>${map.includes('data-kind="mix"')?'<span>± '+t('مختلط','Mixed')+'</span>':''}</div>
 <p>${t('فرق سعري المكتبين','Desk price difference')} <bdi dir="ltr">${r.net>0?'+':''}${r.net.toLocaleString('en-US')}</bdi> ${t('ر.س','SAR')} · ${t('لا نخصم قيمة بيع الفائض.','No resale credit.')}</p>
 </div>
 <div class="upInventory">${checkPanel}<div class="line"><h2>${t('ما الذي تملكه؟','What do you own?')}</h2>${b('up:all',owned.length===r.source.length?t('إلغاء الكل','Clear all'):t('أملك الكل','I own all'),'link')}</div>
 <div class="upRows">${r.source.map(item).join('')||t('المصدر فارغ','Empty source')}</div>
 <div class="line"><h2 tabindex="-1" id="upList">${t('قائمة المشتريات','Shopping list')} · ${r.buy.length}</h2>${b(r.buy.length?'up:copy':'up:report',t('نسخ التقرير','Copy report'),'link')}</div>
 <button class="auditLink" data-d="up:check">${status} ↑</button><div class="upBuy">${tally(r.buy)||t('لا تحتاج لشراء قطع إضافية.','No additional purchases needed.')}</div>
 <div class="upSum">${t('إجمالي الشراء','Purchase total')} ${money(r.total)}</div>
 <p>${extra} · ${r.spare.length} ${r.spare.map(line).join(' / ')}</p>
 <small>${t('أسعار الكتالوج التجريبي. تبقى السلة والمكاتب دون تغيير.','Demo catalogue prices. Desks and cart stay unchanged.')}</small>
 </div></div></section>`
}
type Hooks={render:()=>void,modal:(a:string,b:string)=>void,t:T,go:(url:string)=>void,stored:string|null,save:(expected:string,target:Desk,name:string,id:string)=>boolean}
export function command(op:string,saved:Layout[],hooks:Hooks){
 const {render,modal,t}=hooks
 if(op==='back'){history.back();return}
 const data=read(saved)
 if(!data)return
 if(history.state.retain){void retainAction(op,data,saved,hooks);return}
 const {state,owned,r,to,target,stack,report,options}=data
 if(op==='retain'&&stack.length){
 const retain:Pending={id:crypto.randomUUID(),signature:JSON.stringify(state),expected:hooks.stored,name:suggestName(to.name,t('تعديل','Revised'),saved),done:false}
 authorizePreview(retain.id)
 history.pushState({upgrade:state,retain},'','/desk?view=compare&upgrade=1&retain=1')
 scrollTo(0,0);render();return
 }
 const i=Number(op.slice(4))
 if(op==='list'){
 const list=document.getElementById('upList')!
 list.focus({preventScroll:true});list.scrollIntoView({block:'start'});return
 }
 if(op==='check'){
 const panel=document.querySelector<HTMLElement>('.targetCheck')!
 panel.focus({preventScroll:true});panel.scrollIntoView({block:'start'});return
 }
 if(op==='copy'||op==='report'){
 const currency=t(' ر.س',' SAR')
 const text=[to.name+(stack.length?t(' · نسخة مؤقتة',' · Temporary copy'):''),
 t('عوائق ','Blockers ')+report.hard+' · '+t('تنبيهات ','Warnings ')+(report.list.length-report.hard),
 ...report.list.map(p=>finding(p,t)),
 t('قيمة التجهيز / الميزانية ','Full desk / budget ')+report.v.price+' / '+target.limit+currency,
 t('المشتريات','Purchases'),...r.buy.map(u=>'1 × '+label(u,t)+' — '+u.value+currency),t('إجمالي الشراء','Purchase total')+' '+r.total+currency,
 t('إعادة استخدام','Reuse')+' · '+r.keep.length,...r.keep.map(u=>label(u,t)),
 t('فائض','Spare')+' · '+r.spare.length,...r.spare.map(u=>label(u,t))].join('\n')
 const manual=()=>{
 modal(t('نسخ يدوي','Copy manually'),'<p>'+t('تعذّر النسخ التلقائي. حدّد النص واختر نسخ أو اضغط Ctrl+C.','Automatic copy unavailable. Select the text and choose Copy or press Ctrl+C.')+'</p><textarea readonly aria-label="'+t('قائمة المشتريات','Shopping list')+'" rows="9" style="width:100%"></textarea>')
 const field=document.querySelector('dialog textarea') as HTMLTextAreaElement
 field.value=text;field.focus();field.select();field.scrollTop=0
 }
 if(!navigator.clipboard)return manual()
 navigator.clipboard.writeText(text).then(()=>modal(t('نُسخت القائمة','List copied'),'<p>'+t('لم تتغير السلة.','Your cart is unchanged.')+'</p>'),manual)
 return
 }
 if(op==='flip'||op==='all'||op.startsWith('item')||op.startsWith('try')||op==='undo')authorizePreview('')
 if(op==='flip'){state.side=1-state.side;state.issue=-1}
 if(op.startsWith('see'))state.issue=state.issue===+op.slice(3)?-1:+op.slice(3)
 if(op.startsWith('try')){
 const proposal=options[+op.slice(3)]
 if(!proposal)return
 stack.push(proposal.fix.desk);state.issue=-1
 }
 if(op==='undo'){stack.pop();state.issue=-1}
 if(op==='all')state.owned[state.side]=owned.length===r.source.length?[]:r.source.map((_,i)=>i)
 if(op.startsWith('item')&&r.source[i])state.owned[state.side]=owned.includes(i)?owned.filter(j=>j!==i):[...owned,i]
 history.replaceState({upgrade:state},'');render()
 if(op.startsWith('try')||op==='undo'||op.startsWith('see')){
 const panel=document.querySelector<HTMLElement>('.targetCheck')!
 const focus=op.startsWith('see')?panel.querySelector<HTMLElement>('[data-d="up:'+op+'"]')!:panel
 focus.focus({preventScroll:true});panel.scrollIntoView({block:'nearest'});return
 }
 document.querySelector<HTMLButtonElement>('[data-d="up:'+op+'"]')?.focus({preventScroll:true})
}

type Pending={id:string,signature:string,expected:string|null,name:string,done:boolean}
type Review=NonNullable<ReturnType<typeof read>>
function preview(data:Review,saved:Layout[],{t,b,esc,money,board}:UI){
 const pending:Pending=history.state.retain
 const {from,to,owned,target,report}=data
 const {before,after,changed,diff}=retention(from.desk,to.desk,target,owned)
 const index=saved.findIndex(p=>p.guideId===pending.id)
 if(!pending.done&&!currentPreview(pending.id))return '<section class="retain expiredCopy"><h1>'+t('انتهت المعاينة','Preview expired')+'</h1><p>'+t('تغيّرت المراجعة. افتح معاينة جديدة قبل الحفظ.','Review changed. Open a new preview before saving.')+'</p>'+b('up:back',t('العودة للمراجعة','Back to review'),'outline')+'</section>'
 const done=pending.done&&index>=0
 const pane=(desk:Desk,label:string,price:number,purchase:number,scope:string)=>`
 <article class="keepPane">
 <div class="line"><strong>${label}</strong><bdi><span dir="ltr" class="keepSize">${desk.w} × ${desk.h}</span> ${t('سم','cm')}</bdi></div>
 <div class="plane"><div style="aspect-ratio:${diff.width}/${diff.depth};width:min(100%,${diff.width*29/diff.depth}vh)"><div style="width:${100*desk.w/diff.width}%">${board(desk,true,scope).replace(/data-unit="(\d+)"/g,(_,n)=>'data-modified="'+changed.has(+n)+'"')}</div></div></div>
 <div class="keepCost"><span>${t('قيمة المكتب','Desk value')} <b>${money(price)}</b></span><span>${t('شراء','To buy')} <b>${money(purchase)}</b></span></div></article>`
 const list=report.list.map(p=>'<div class="'+(p.hard?'blocked':'warn')+'">'+finding(p,t)+'</div>').join('')
 const title=done?t('حُفظ مكتب مستقل','New desk saved'):t('حفظ مكتب مستقل','Save a new desk')
 return `<section class="duo retain">
 <div class="line"><h1>${title}</h1>${b('up:back',done?t('للمراجعة','Review'):t('إلغاء','Cancel'),'outline')}</div>
 <div class="keepNames">${!pending.done?b('up:nameJump',t('إلى الاسم ↓','Name copy ↓'),'nameJump'):''}<bdi>${esc(to.name)}</bdi> · ${t('المصدر','Source')} <bdi>${esc(from.name)}</bdi></div>
 <div class="keepPair">${pane(to.desk,t('الهدف الأصلي','Original target'),diff.from.price,before.total,'deskUpgradeOriginal')}${pane(target,t('بعد الإصلاح','Revised target'),diff.to.price,after.total,'deskUpgradeRevised')}</div>
 <div class="keepChange">${t('تغيّر','Changed')} · ${[...changed].map(d=>'<bdi>'+partName(d)+'</bdi>').join(' / ')} · ${t('مقياس موحّد','Same scale')}</div>
 <div class="keepGrid">
 <div><strong>${report.hard?t('مسودة بها عوائق','Draft with blockers'):t('فحص النسخة','Copy check')}</strong>
 ${list||'<div>'+t('لا عوائق أو تنبيهات','No blockers or warnings')+'</div>'}
 <p>${t('تُحفظ الأجهزة وترتيبها ومساراتها فقط. الملكية مؤقتة ولا تُحفظ.','Ownership is temporary. The desk keeps its devices, layout and routes.')}</p></div>
 <div class="keepForm">
 ${done?'<strong role="status">'+t('تم الحفظ · ','Saved · ')+'<bdi>'+esc(saved[index].name)+'</bdi></strong><div class="keepActions">'+b('guide:'+index,t('دليل التجهيز','Setup guide'),'primary')+b('up:compareCopy',t('قارن بالأصل','Compare original'),'outline')+'</div>':pending.done?'<p>'+t('لم تعد النسخة متاحة','Copy unavailable')+'</p>':
 '<label for="keepName">'+t('اسم النسخة','New desk name')+'</label><input id="keepName" maxlength="32" value="'+esc(pending.name)+'"><div role="status"></div>'+b('up:confirm',report.hard?t('حفظ مسودة بعوائق','Save blocked draft'):t('حفظ نسخة','Save copy'),'primary')}
 </div></div></section>`
}

export function bind(){
 const input=document.querySelector<HTMLInputElement>('#keepName')
 if(!input)return
 input.oninput=()=>{
 const page=history.state
 if(!page?.retain)return
 page.retain.name=input.value
 history.replaceState(page,'')
 }
 input.onkeydown=e=>{
 if(e.key==='Enter'&&!e.isComposing){e.preventDefault();document.querySelector<HTMLButtonElement>('[data-d="up:confirm"]')?.click()}
 }
}
let writing=false
async function retainAction(op:string,data:Review,saved:Layout[],{render,go,t,save,stored}:Hooks){
 const pending:Pending=history.state.retain
 const index=saved.findIndex(p=>p.guideId===pending.id)
 if(op==='nameJump'){document.getElementById('keepName')?.focus();return}
 if(op==='compareCopy'&&pending.done&&index>=0){
 choice.pair=[data.state.pair[1-data.state.side],index];choice.side=1;choice.single=false;go('/desk?view=compare');return
 }
 if(op!=='confirm'||pending.done||writing)return
 const button=document.querySelector<HTMLButtonElement>('[data-d="up:confirm"]')!
 const input=document.querySelector<HTMLInputElement>('#keepName')!
 const name=input.value.trim()
 const message=(v:string)=>{const el=document.querySelector('.keepForm [role=status]');if(el)el.textContent=v}
 if(!available(name,saved)){message(t('اختر اسمًا جديدًا غير مستخدم.','Choose an unused desk name.'));input.focus();return}
 writing=true;button.disabled=true;input.readOnly=true
 const commit=()=>{
 const page=history.state
 if(page?.retain?.id!==pending.id||page.retain.done)return
 if(!currentPreview(pending.id)||stored!==pending.expected||!stored||index>=0||!data.stack.length||JSON.stringify(page.upgrade)!==pending.signature||page.retain.name.trim()!==name||!save(stored,data.target,name,pending.id)){
 message(t('تغيّرت البيانات. أعد تحميل الصفحة وافتح المراجعة من جديد.','Data changed. Reload and reopen the review.'));return
 }
 page.retain.done=true;page.retain.expected=null
 history.replaceState(page,'');render()
 document.querySelector<HTMLButtonElement>('.keepActions button')?.focus({preventScroll:true})
 }
 try{
 if(navigator.locks)await navigator.locks.request('forma-layout-1',commit)
 else commit()
 }catch{message(t('تعذّر الحفظ. تحقّق من مساحة التخزين وحاول مجددًا.','Save failed. Check storage space and retry.'))}
 finally{writing=false;button.disabled=false;input.readOnly=false}
}
