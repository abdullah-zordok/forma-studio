import {replacePair,store as saveKey} from './sync.ts'
import {appendCopy} from './retain.ts'
import * as upgradeUI from './upgrade-ui'
import * as transfer from './transfer'
import * as reviewUI from './review'
import {partName,left,right,stereo,products,spacing,removePart,balance,studioDesk} from './desk.ts'
import {currentGuide,guidePage,showingGuide} from './guide'
import {progress,revise,type Layout} from './guide-state.ts'
let guideFocus=-1
import {comparePage,choice,comparing} from './desk-compare'
import {assess} from './desk-diff.ts'
import {screen,panel,lift,devices,extras,check,total,fresh,type Kit} from './domain.ts'
import {replaceFrame,frameDesk,sample,cost,dims,validDesk,inspect,arrange,insert,type Desk,type Plan,type Item} from './desk.ts'
import {top} from './top'
import {createElement,ArrowDown,ArrowLeft,ArrowRight,ArrowUp,RotateCw,Undo2,Plus,Trash2,Settings2,Check,Maximize2,FolderOpen,Shuffle,Printer,Save,ShoppingBag,TriangleAlert,SlidersHorizontal} from 'lucide'
import './planner.css'
import * as cables from './cable-ui'
import {resizeWires} from './wires'
import './cables.css'
const key='forma-layout-1'
import {deskPurchase,type Purchase,validSelection,amount,payable} from './commerce.ts'
let cartOwned:string[]=[]
let stored:string|null=null
let desk=sample(),saved:Layout[]=[],cart:Desk|null=null,historyStack:Desk[]=[],selected=3,alias='',msg='',offline=false
const copy=structuredClone
try{
 stored=localStorage.getItem(key)
 const store=JSON.parse(stored||'null')
 if(store?.v===1||store?.v===2){
 if(validDesk(store.desk))desk=store.desk
 if(validDesk(store.cart)&&inspect(store.cart).ok){cart=store.cart;if(validSelection({kind:'desk',desk:store.cart,owned:store.cartOwned}))cartOwned=store.cartOwned??[]}
 if(Array.isArray(store.saved))saved=store.saved.filter((p:Plan)=>p&&typeof p.name==='string'&&p.name.length<=32&&validDesk(p.desk))
 }
}catch{offline=true}
function persist(){
 try{if(localStorage.getItem(key)!==stored){offline=true;return}
 const raw=JSON.stringify({v:2,desk,saved,cart,cartOwned})
 saveKey(key,raw);stored=raw;offline=false}catch{offline=true}
}
export function setCart(next:Desk|null,owned:string[]=[],kit?:[string,string]){
 if(next&&(!inspect(next).ok||!validSelection({kind:'desk',desk:next,owned})))throw Error('Invalid desk cart')
 const raw=JSON.stringify({v:2,desk,saved,cart:next,cartOwned:owned})
 const layout:[string,string]=[key,raw]
 replacePair(!kit?[layout]:next?[layout,kit]:[kit,layout])
 cart=next;cartOwned=owned;stored=raw;offline=false
}
export function snapshot(){
 return {desk,plans:saved.map(({desk,guideId,progress})=>({desk,guideId,progress})),cart,cartOwned}
}
export const count=()=>cart?products(cart).length:0
export function clearCart(){setCart(null)}
export function reset(){transfer.reset();reviewUI.stopReview();desk=sample();selected=3;historyStack=[];saved=[];alias='';msg='';clearCart()}
const t=(ar:string,en:string)=>document.documentElement.lang==='ar'?ar:en
const num=(n:number)=>n.toLocaleString(t('ar-SA-u-nu-latn','en-US'))
const money=(n:number)=>'<bdi>'+num(n)+t(' ر.س',' SAR')+'</bdi>'
const esc=(s:string)=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const ico=(i:typeof Plus)=>createElement(i,{width:18,height:18,'stroke-width':1.8}).outerHTML
const b=(a:string,html:string,style='',label='')=>'<button data-d="'+a+'" class="'+style+'" '+(label?'aria-label="'+label+'" title="'+label+'"':'')+'>'+html+'</button>'
const field=(id:string,label:string,value:number)=>'<label>'+label+'<input type="text" inputmode="numeric" id="'+id+'" value="'+value+'"></label>'
const cm=()=>t('سم','cm')
const size=(w:number,h:number)=>'<bdi dir="ltr">'+w+' × '+h+'</bdi> '+cm()
export function board(s:Desk,readOnly=false,scope="desk",focus=-1,targets:number[]=[],affected:number[]=[]){
 const checking=scope==="deskCheck"
 const guide=scope==="deskGuide"
 const hasFrame=s.items.some(p=>screen(p.d))
 const info=inspect(s),wired=scope!=='desk'||cables.active()||readOnly&&(hasFrame||s.zone!==undefined||s.items.some(p=>p.wire)||!!s.outlet)
 const gap=s.items.some(p=>p.d===right)?spacing(s):null
 const scale=10
 return `<div class="drawing"><div class="deskFrame" dir="ltr" style="--ratio:${s.w/s.h};width:min(100%,${54*s.w/s.h}vh);aspect-ratio:${s.w}/${s.h};--dx:${scale*100/s.w}%;--dy:${scale*100/s.h}%">
 ${readOnly?'':'<span class="rulerUnit">'+cm()+'</span>'}
 <div class="rulerX">${Array.from({length:Math.floor(s.w/scale)+1},(_,i)=>i%Math.ceil(s.w/100)?'':'<span style="left:'+i*scale*100/s.w+'%">'+i*scale+'</span>').join('')}</div>
 <div class="rulerY">${Array.from({length:Math.floor(s.h/scale)+1},(_,i)=>'<span style="top:'+i*scale*100/s.h+'%">'+i*scale+'</span>').join('')}</div>
 <div ${scope==='desk'?'id="surface"':''} class="surface ${hasFrame?'hasFrame':''}">${s.items.map((p,n)=>{
 const [w,h]=dims(p),edge=info.edge.has(p.d),active=!readOnly&&selected===p.d
 const x=Math.max(0,Math.min(p.x,s.w-w)),y=Math.max(0,Math.min(p.y,s.h-h))
 return '<div class="piece '+(screen(p.d)?'panelPiece ':'')+(edge||info.conflict.has(p.d)?'bad ':'')+(scope.startsWith('deskMove')&&focus===p.d?'movePicked':checking&&targets.includes(p.d)?'underCheck':guide&&p.d===focus?'marked':active?'picked':'')+'" '+(scope.startsWith('deskUpgrade')?'data-unit="'+p.d+'"':checking&&affected.includes(p.d)?'role="button" tabindex="0" data-d="test:map'+p.d+'"':guide?'role="button" tabindex="0" aria-pressed="'+(p.d===focus)+'" data-index="'+(n+1)+'" data-d="pin:'+p.d+'"':readOnly?'':'role="button" tabindex="0" data-piece="'+p.d+'"')+' aria-label="'+partName(p.d)+'" style="left:'+x*100/s.w+'%;top:'+y*100/s.h+'%;width:'+w*100/s.w+'%;height:'+h*100/s.h+'%"><div class="shape" style="'+(p.turn?'width:'+h*100/w+'%;height:'+w*100/h+'%;transform:translate(-50%,-50%) rotate(90deg)':'')+'">'+top(p,scope)+'</div></div>'
 }).join('')}${gap&&!cables.active()?'<i aria-hidden="true" class="pairSpan" style="left:'+Math.min(gap.a.x,gap.b.x)*100/s.w+'%;width:'+Math.abs(gap.a.x-gap.b.x)*100/s.w+'%"></i>':''}${wired?cables.overlay(s,guide||checking||scope.startsWith('deskMove')?focus:readOnly?-1:selected,readOnly):''}</div></div></div>`
}
function issues(s:Desk){
 const v=inspect(s),errors:string[]=[]
 if(!s.items.length)errors.push(t('أضف جهازًا للبدء','Add a device to start'))
 if([...v.edge].some(screen))errors.push(t('عرض الشاشة يتجاوز حافة المكتب','Screen extends beyond desk edge'))
 else if(v.edge.size)errors.push(t('خارج الحدود. جرّب الترتيب التلقائي','Out of bounds. Try auto arrange'))
 if(v.conflict.size)errors.push(t('تداخل بين ','Overlap · ')+[...v.conflict].map(i=>partName(i)).join(' / '))
 if(v.hub&&v.ports>4)errors.push(t('المخارج لا تكفي. أزل جهازًا أو افصل الشاحن','Not enough ports. Remove a device or the charger.'))
 if(v.hub&&v.draw>45)errors.push(t('تجاوز الحمل 45 واط. أزل جهازًا','Power exceeds 45 W. Remove a device.'))
 if(v.over)errors.push(t('تجاوز الميزانية بمقدار ','Over budget by ')+money(v.over))
 return errors.length?'<div class="warning" role="alert">'+ico(TriangleAlert)+'<span>'+errors.join('<br>')+'</span></div>':''
}
function readings(s:Desk){
 const v=inspect(s)
 return '<div class="readings"><span>'+t('مساحة خالية','Free area')+'<strong>'+num(v.free)+' '+t('سم²','cm²')+'</strong></span><span>'+t('مخارج الشحن','Charge ports')+'<strong dir="ltr">'+(v.hub?v.ports+' / 4':'—')+'</strong></span><span>'+t('قدرة USB','USB power')+'<strong dir="ltr">'+v.draw+(v.hub?' / 45':'')+' W</strong></span></div>'
}
function rows(s:Desk,edit=true){
 return (edit?s.items:products(s)).map(p=>{
 const [w,h]=dims(p)
 const text='<span class="mini">'+top(p,'list')+'</span><span class="itemName"><bdi>'+(p.d===left&&!edit?'Pulse Duo · L + R':partName(p.d))+'</bdi><small>'+(screen(p.d)?t('قاعدة ','Base '):'')+size(w,h)+(p.a.length?' · '+p.a.map(i=>extras[i].name).join(' + '):'')+'</small></span>'+(p.d===right?t('ضمن الزوج','Included'):money(s===cart?payable({kind:'desk',desk:s,owned:cartOwned},p):total(p)))
 return edit?b('sel:'+p.d,text,'deskRow '+(selected===p.d?'current':'')):'<div class="deskRow">'+text+'</div>'
 }).join('')
}
function alerts(s:Desk,routing:boolean){
 const v=assess(s),main=issues(s),wire=routing||s.zone!==undefined||s.items.some(v=>v.wire)?cables.summary(s):''
 if(!main&&!wire)return ''
 const jumps=[...v.targets].map(d=>b((v.short.some(x=>x.d===d)||d===5&&v.zone?.bad?'jumpWire:':'jump:')+d,partName(d),'outline')).join('')
 const text=(main+wire).replace(/<svg.*?<\/svg>/g,'').replaceAll('<br>',' · ').replace(/<[^>]*>/g,' ')
 return '<details class="alertTray" '+(innerWidth>900?'open':'')+'><summary class="warning '+(wire?'wireWarning':'')+'">'+ico(TriangleAlert)+'<span>'+text+'</span><b>'+t('إخفاء التنبيهات','Hide alerts')+'</b></summary><div>'+main+wire+jumps+'</div></details>'
}
export function page(){
 if(!cables.active())cables.invalidate()
 if(transfer.active())return transfer.page(saved,board)
 if(reviewUI.inReview())return reviewUI.reviewPage(desk,cart,board)
 reviewUI.stopReview()
 if(showingGuide())return guidePage(currentGuide(saved),guideFocus,offline,{t,b,money,esc,size,board,issues,summary:cables.summary,printer:ico(Printer)})
 if(comparing()&&upgradeUI.active())return upgradeUI.page(saved,{t,b,money,esc,board})
 if(comparing())return comparePage(saved,{t,b,money,esc,size,board,issues,summary:cables.summary})
 const routing=cables.active()
 if(!desk.items.some(p=>p.d===selected&&(!routing||p.d!==7)))selected=desk.items.find(i=>!routing||i.d!==7)?.d??-1
 const p=desk.items.find(i=>i.d===selected),valid=inspect(desk).ok
 return `<section class="planner ${routing?'routing':''}">
 <div class="deskHead line"><h1>${t('جهّز مكتبك','Desk planner')}</h1><div><button class="outline" data-flow="ready">${t('جاهزية المكتب','Desk readiness')}</button>${b('plans',ico(FolderOpen)+t('مكاتبي','My desks'))}${b('settings',ico(Settings2)+size(desk.w,desk.h),'outline')}</div></div>
 <div class="compareEntry">${reviewUI.entry(desk)}${b('guides',ico(Printer)+t('دليل التجهيز','Setup guide'),'link')}${b('duo',t('قارن مكتبين','Compare desks')+' · '+saved.length,'link')}</div>
 <div class="layout">
 <section class="station">
 <div class="line planTools">${cables.modes()}<div>${b('undo',ico(Undo2),'icon',t('تراجع','Undo'))}${routing?cables.zoneControl(desk):b('auto',ico(Shuffle)+t('ترتيب تلقائي','Auto arrange'))}</div></div>
 ${board(desk)}
 ${!routing&&desk.items.some(p=>p.d===left)?'<div class="balanceBar"><span><bdi>L ↔ R</bdi> · '+spacing(desk).cm+' '+cm()+'</span>'+b('balance',t('توزيع متوازن','Balance pair'),'outline')+'</div>':''}
 ${routing?cables.controls(desk,p):`<div class="moveBar">${p?'<span><bdi>'+partName(p.d)+'</bdi><small dir="ltr">X '+p.x+' · Y '+p.y+' '+cm()+'</small></span><div dir="ltr">'+[ArrowLeft,ArrowUp,ArrowDown,ArrowRight].map((i,n)=>b('step:'+n,ico(i),'icon',[t('يسار','Left'),t('أعلى','Up'),t('أسفل','Down'),t('يمين','Right')][n])).join('')+b('turn',ico(RotateCw),'icon',t('تدوير 90 درجة','Rotate 90°'))+b('remove',ico(Trash2),'icon',stereo(p.d)?t('إزالة الزوج','Remove pair'):t('إزالة','Remove'))+'</div>':b('add',ico(Plus)+t('إضافة جهاز','Add device'))}</div>
 ${readings(desk)}
 <p class="deskHint">${t('اسحب للترتيب أو حرّك بالأسهم كل 1 سم. المقاسات والقدرة تقديرية لأجهزة تجريبية.','Drag to arrange or move 1 cm with arrows. Dimensions and power are illustrative.')}</p>`}
 </section>
 <section class="inventory"><div class="line"><h2>${routing?t('مسارات الشحن','Charging routes'):t('الأجهزة','Devices')} <small>· ${routing?desk.items.filter(p=>p.d!==7).length:products(desk).length}</small></h2>${b('add',ico(Plus)+t('إضافة','Add'),'link')}</div>
 ${routing?cables.listing(desk,selected)+readings(desk):rows(desk)}
 ${p&&screen(p.d)&&!routing?'<div class="screenActions"><div>'+t('عرض الشاشة','Panel width')+' · '+panel(p.d).width+' '+cm()+' · AC '+panel(p.d).watts+' W</div>'+b('swap',t('استبدال الشاشة','Replace monitor'),'outline')+'</div>':''}
 ${p&&!routing&&p.d!==right?b('extras',ico(SlidersHorizontal)+t('ملحقات','Accessories for')+' <bdi>'+partName(p.d)+'</bdi>','more'):''}
 <div class="budgetLine line">${t('الميزانية','Budget')}${b('settings',money(desk.limit)+ico(Settings2),'link')}</div>
 <div class="meter${cost(desk)>desk.limit?' overLimit':''}"><i style="width:${Math.min(100,cost(desk)*100/desk.limit)}%"></i></div>
 <div class="deskDock"><div class="signals" role="status">${offline?t('التخزين غير متاح','Storage unavailable'):msg}${alerts(desk,routing)}</div>
 <div class="deskPrice">${t('الإجمالي','Total')}<strong>${money(cost(desk))}</strong></div>
 ${b('name',ico(Save)+t('حفظ','Save'),'outline')}${b('cart',ico(ShoppingBag)+(valid?t('إلى السلة','Add to cart'):t('راجع الخطة','Review')),'primary')}</div>
 </section>
 </div></section>`
}
export function receipt(){
 if(!cart)return ''
 return '<section class="planner result"><div class="deskHead line"><h1>'+t('مكتبك في السلة','Your desk in the cart')+'</h1>'+b('print',ico(Printer)+t('طباعة','Print'),'outline')+'</div><div class="layout"><section class="station"><div class="line"><h2>'+size(cart.w,cart.h)+'</h2><span>'+t('تجريبي','Demo')+'</span></div>'+board(cart,true)+readings(cart)+((cart.zone!==undefined||cart.items.some(p=>p.wire||screen(p.d))||cart.outlet)?cables.listing(cart,-1,true)+cables.summary(cart):'')+'</section><section class="inventory">'+reviewUI.entry(cart,true)+rows(cart,false)+'<div class="line sum">'+t('الإجمالي','Total')+money(amount({kind:'desk',desk:cart,owned:cartOwned}))+(cartOwned.length?'<small>'+t('بعد استبعاد المملوك','Owned parts excluded')+'</small>':'')+'</div>'+b('edit',t('تعديل المكتب','Edit desk'),'primary')+b('drop',t('إزالة من السلة','Remove from cart'),'more')+'</section></div></section>'
}

type Hooks={go:(url:string)=>void,render:()=>void,modal:(title:string,content:string)=>void,kit:Kit,hasCart:boolean,replace:(p:Purchase|null)=>boolean}
function update(next:Desk){cables.invalidate();historyStack.push(copy(desk));if(historyStack.length>40)historyStack.shift();desk=next;persist()}
export function command(a:string,h:Hooks){
 const [op,n]=a.split(':'),i=Number(n),next=copy(desk),p=next.items.find(x=>x.d===selected)
 const {go,render,modal}=h,dialog=document.querySelector('dialog')!
 const offer=(layout:Desk)=>deskPurchase(layout,cartOwned)
 const submit=(layout:Desk)=>{
  if(h.replace(offer(copy(layout)))){dialog.close();go('/cart')}
 }
 const preview=(layout:Desk)=>{
  const proposed=offer(layout),kept=proposed.owned?.length??0
  return '<p class="line sum">'+t('الإجمالي','Total')+money(amount(proposed))+'</p>'+
   (cartOwned.length?'<p>'+t('مملوك مطابق ','Matching owned parts ')+kept+' · '+t('لم يعد مطابقًا ','No longer matched ')+(cartOwned.length-kept)+'</p>':'')
 }
 const read=(id:string)=>(document.getElementById(id) as HTMLInputElement).value.trim()
 const number=(id:string)=>Number(read(id).replace(/[٠-٩]/g,ch=>String('٠١٢٣٤٥٦٧٨٩'.indexOf(ch))))
 const error=(s:string)=>{dialog.querySelector('[role=status]')!.textContent=s}
 const list=()=>modal(t('مكاتبي','My desks'),b('duo',t('قارن مكتبين','Compare desks'),'more')+(saved.map((v,j)=>'<div class="stored savedDesk">'+b('load:'+j,'<span>'+esc(v.name)+'<small>'+size(v.desk.w,v.desk.h)+' · '+money(cost(v.desk))+'</small></span>'+ico(FolderOpen),'extra')+b('guide:'+j,ico(Printer),'icon',t('دليل التجهيز','Setup guide'))+b('del:'+j,ico(Trash2),'icon',t('حذف','Delete'))+b('move:start'+j,t('نقل إلى مساحة جديدة','Move to new space'),'moveLaunch')+'</div>').join('')||'<p>'+t('لا يوجد مكتب محفوظ','No saved desks')+'</p>'))
 msg=''
 switch(op){
 case 'upgrade':upgradeUI.open(saved,choice.pair,render);return
 case 'up':upgradeUI.command(n,saved,{render,modal,t,go,stored,save:(expected,target,name,id)=>{
 const next=appendCopy(localStorage.getItem(key),expected,target,name,id)
 if(!next||expected!==stored)return false
 saveKey(key,next.value)
 stored=next.value;saved.push(next.plan);offline=false
 return true
 }});return
 case 'move':transfer.command(n,saved,{go,render,modal,store:plan=>{
 saved.push(plan);persist()
 if(offline){saved.pop();return false}
 return true
 }});return
 case 'test':reviewUI.handleTest(n,desk,cart,{go,render,modal,commit:v=>{alias='';selected=v.items[0]?.d??-1;update(v)}});return
 case 'guides':
 modal(t('دليل التجهيز','Setup guide'),saved.length?saved.map((plan,j)=>b('guide:'+j,'<bdi>'+esc(plan.name)+'</bdi>'+ico(Printer),'extra')).join(''):'<p>'+t('احفظ مكتبك أولًا لفتح دليل التجهيز.','Save your desk first to create a guide.')+'</p>'+b('name',t('حفظ المكتب','Save desk'),'primary'));return
 case 'guide':{
 const plan=saved[i]
 if(!plan)return
 if(!plan.guideId||typeof plan.guideId!=='string'){plan.guideId=crypto.randomUUID();persist()}
 guideFocus=-1;dialog.close();go('/desk?view=guide&id='+encodeURIComponent(plan.guideId)+(comparing()?'&pair=1':''));return}
 case 'toPair':go('/desk?view=compare');return
 case 'editPlan':{
 const plan=currentGuide(saved)
 if(!plan)return
 alias=plan.name;update(copy(plan.desk));selected=desk.items.some(p=>p.d===guideFocus)?guideFocus:desk.items[0]?.d??-1;go('/desk');return}
 case 'pin':case 'note':case 'tick':{
 const plan=currentGuide(saved)
 if(!plan?.desk.items.some(v=>v.d===i))return
 guideFocus=i
 if(op==='tick'){
 const state=progress(plan)
 state.done=state.done.includes(i)?state.done.filter(d=>d!==i):[...state.done,i]
 plan.progress=state;persist()
 }
 render()
 const target=op==='tick'?'[data-check="'+i+'"]':op==='note'?'[data-d="note:'+i+'"]':'[data-d="pin:'+i+'"]'
 document.querySelector<HTMLElement>(target)?.focus({preventScroll:true})
 if(op==='pin')document.querySelector('[data-row="'+i+'"]')?.scrollIntoView({block:'nearest'})
 if(op==='note')document.querySelector('.guideMap')?.scrollIntoView({block:'nearest'})
 return}
 case 'duo':dialog.close();choice.pair=[Math.max(0,saved.length-2),Math.max(1,saved.length-1)];choice.side=1;go('/desk?view=compare');return
 case 'backDesk':go('/desk');return
 case 'saveNext':go('/desk');command('name',h);return
 case 'single':case 'side':
 if(op==='single')choice.single=!choice.single
 else choice.side=i
 render();document.querySelector<HTMLButtonElement>('[data-d="'+a+'"]')?.focus({preventScroll:true});return
 case 'jump':case 'jumpWire':
 selected=i;history.replaceState({},'',op==='jumpWire'?'/desk?view=cables':'/desk');render()
 document.querySelector<HTMLElement>('[data-piece="'+i+'"]')?.focus({preventScroll:true})
 document.querySelector('.station')?.scrollIntoView({block:'center'});return
 case 'cloneDesk':case 'reviewDesk':case 'takeDesk':{
 const plan=saved[choice.pair[choice.side]]
 if(!plan||!comparing())return
 const layout=plan.desk
 if(op==='cloneDesk'){
 alias='';selected=layout.items[0]?.d??-1;update(copy(layout));dialog.close();go('/desk');return}
 const valid=inspect(layout).ok
 if(op==='takeDesk'&&valid){submit(layout);return}
 modal(t('معاينة السلة','Cart preview'),'<h3><bdi>'+esc(plan.name)+'</bdi></h3>'+rows(layout,false)+issues(layout)+cables.summary(layout) +preview(layout)+(valid?'<p>'+(cart||h.hasCart?t('سيحل المكتب محل محتوى السلة بالكامل.','This replaces the entire cart.'):t('سيُضاف المكتب مرة واحدة.','One desk will be added.'))+'</p>'+b('takeDesk',cart||h.hasCart?t('تأكيد الاستبدال','Confirm replacement'):t('تأكيد الإضافة','Confirm addition'),'primary'):b('cloneDesk',t('انسخ لحل التعارض','Copy to fix conflicts'),'primary')));return}
 case 'studio':case 'studioStart':{
 if(h.kit.d!==left)return
 const model=studioDesk(h.kit)
 if(op==='studioStart'){alias='';selected=left;update(model);dialog.close();go('/desk');return}
 modal(t('مكتب تجريبي','Studio layout'),'<div class="sampleMap">'+board(model,true,'deskSample')+'</div><p class="line">'+size(model.w,model.h)+money(cost(model))+'</p><p>'+t('يستبدل المسودة فقط ويمكن التراجع.','Replaces the draft only. Undo is available.')+'</p>'+b('studioStart',t('جرّب التوزيع','Use layout'),'primary')+b('import',t('أضف الزوج لمكتبي الحالي','Add pair to my current desk'),'more'));return}
 case 'balance':case 'applyBalance':{
 const model=balance(desk)
 if(!model){modal(t('لا توجد مساحة متناظرة','No symmetric space'),'<p>'+t('زِد عرض المكتب أو حرّك الأجهزة حول الشاشة.','Widen the desk or move devices away from the display.')+'</p>'+b('settings',t('الأبعاد','Dimensions'),'primary'));return}
 if(op==='applyBalance'){update(model);selected=left;break}
 modal(t('معاينة التوزيع','Balance preview'),'<div class="sampleMap">'+board(model,true,'deskSample')+'</div><p class="line"><bdi dir="ltr">'+spacing(desk).cm+' → '+spacing(model).cm+' '+cm()+'</bdi>'+money(cost(model))+'</p><p>'+ (desk.items.some(p=>screen(p.d))?t('حول مركز الشاشة الأولى','Centered on the first monitor'):t('حول مركز المكتب','Centered on the desk'))+'</p>'+issues(model)+cables.summary(model)+b('applyBalance',t('اعتماد التوزيع','Apply balance'),'primary')+b('cancelBalance',t('إلغاء','Cancel'),'more'));return}
 case 'cancelBalance':dialog.close();return
 case 'framePreview':{
 if(!screen(h.kit.d))return
 const layout=frameDesk(h.kit)
 modal(t('جرّب الشاشة على مكتب','Try a monitor setup'),'<p>'+t('استخدم مكتبًا تجريبيًا بمقاس 100 × 55 سم بدل التخطيط الحالي. يمكنك التراجع وتبقى المكاتب المسماة محفوظة.','Replace this layout with a 100 × 55 cm sample desk. Undo is available. Named desks stay saved.')+'</p>'+rows(layout,false)+'<p class="line">'+t('الإجمالي','Total')+money(cost(layout))+'</p>'+b('frameStart',t('فتح التخطيط التجريبي','Use sample layout'),'primary')+b('import',t('إضافة للمكتب الحالي فقط','Add to my current desk instead'),'more'));return}
 case 'frameStart':if(screen(h.kit.d)){
 alias='';selected=h.kit.d;update(frameDesk(h.kit));dialog.close();go('/desk')}return
 case 'swap':case 'swapApply':{
 if(!p||!screen(p.d))return
 const other=p.d===8?9:8,model=replaceFrame(next,p.d,other)
 if(!model){modal(t('الشاشة موجودة','Already present'),'<p>'+t('أزل الشاشة المكررة قبل الاستبدال','Remove the other monitor before replacing.')+'</p>');return}
 if(op==='swapApply'){update(model);selected=other;break}
 const v=inspect(model)
 modal(t('معاينة الاستبدال','Replacement preview'),'<div class="frameSwap">'+[p,model.items.find(x=>x.d===other)!].map(v=>'<div><span class="mini">'+top(v,'swap')+'</span><bdi>'+partName(v.d)+'</bdi><small>'+panel(v.d).width+' '+cm()+'</small>'+money(total(v))+'</div>').join('')+'</div><p class="line">'+t('الإجمالي بعد التبديل','New total')+money(cost(model))+'</p><p class="line">'+t('تغيّر السعر','Price change')+money(cost(model)-cost(desk))+'</p><p class="line">'+t('المساحة الخالية','Free area')+'<bdi>'+num(v.free)+' cm²</bdi></p>'+issues(model)+b('swapApply',v.ok?t('تطبيق الاستبدال','Apply replacement'):t('تطبيق كمسودة','Apply as draft'),'primary'));return}
 case 'wire':cables.command(n,next,p,{render,modal,commit:update});return
 case 'sel':selected=i;break
 case 'step':if(p){p.x=Math.max(0,Math.min(next.w-dims(p)[0],p.x+[-1,0,0,1][i]));p.y=Math.max(0,Math.min(next.h-dims(p)[1],p.y+[0,-1,1,0][i]));update(next)}break
 case 'turn':if(p){p.turn=!p.turn;p.x=Math.max(0,Math.min(p.x,next.w-dims(p)[0]));p.y=Math.max(0,Math.min(p.y,next.h-dims(p)[1]));update(next)}break
 case 'remove':update(removePart(next,selected));break
 case 'undo':cables.invalidate();if(historyStack.length){desk=historyStack.pop()!;persist()}else msg=t('لا تعديل سابق','No previous edit');break
 case 'auto':{const result=arrange(desk);if(result)update(result);else msg=t('تعذر الترتيب، زِد الأبعاد أو أزل جهازًا','Could not arrange. Increase dimensions or remove a device.');break}
 case 'settings':
 modal(t('سطح المكتب والميزانية','Surface and budget'),field('dw',t('العرض بالسم','Width in cm')+' (40–180)',desk.w)+field('dh',t('العمق بالسم','Depth in cm')+' (30–100)',desk.h)+field('db',t('الميزانية بالريال','Budget in SAR'),desk.limit)+'<p role="status"></p>'+b('resize',t('تطبيق','Apply'),'primary'));return
 case 'resize':
 next.w=number('dw');next.h=number('dh');next.limit=number('db')
 if(next.w>=40&&next.h>=30)resizeWires(next)
 if(!validDesk(next)){error(t('تحقّق من الحدود واكتب أعدادًا صحيحة وميزانية بين 1 و99,999','Check dimensions and enter whole numbers with budget 1–99,999'));return}
 for(const part of next.items){part.x=Math.max(0,Math.min(part.x,next.w-dims(part)[0]));part.y=Math.max(0,Math.min(part.y,next.h-dims(part)[1]))}
 update(next);break
 case 'extras':if(p){
 modal(partName(p.d),'<small>'+(screen(p.d)?t('يتغير مقاس القاعدة مع الحامل','The stand changes the footprint'):t('ملحقات خارج مساحة القياس','Accessories excluded from the footprint'))+'</small>'+extras.map((x,j)=>b('toggle:'+j,x.name+money(x.price)+ico(p.a.includes(j)?Check:Plus),'extra '+(p.a.includes(j)?'sel':''))).join('')+'<p role="status"></p>')}return
 case 'toggle':if(p){
 const status=check(p.d,i)
 if(status!=='ok'){error(({model:t('غير متوافق مع الطراز','Wrong model'),plug:t('موصل مختلف','Wrong connector'),function:t('الوظيفة غير مدعومة','Unsupported capability'),included:t('مضمّن بالفعل','Already included'),unknown:t('الوظيفة غير معروفة','Unknown capability')})[status]);return}
 const [w,h]=dims(p)
 p.a=p.a.includes(i)?p.a.filter(j=>j!==i):[...p.a,i]
 if(i===lift){const [nw,nh]=dims(p);p.x=Math.max(0,p.x+(w-nw)/2);p.y=Math.max(0,p.y+(h-nh)/2)}
 update(next)}break
 case 'add':
 modal(t('أضف إلى المكتب','Add to desk'),b('import',t('استخدم تخصيصي الحالي','Use my current kit')+' · '+partName(h.kit.d),'outline')+devices.map((v,j)=>b('new:'+j,'<span class="mini">'+top({...itemFor(j)},'picker')+'</span>'+v.name+(desk.items.some(x=>x.d===j)?ico(Check):money(v.price)),'extra')).join(''));return
 case 'new':case 'import':{
 const cfg=op==='import'?{...h.kit,q:1}:{...fresh(),d:i}
 const existing=next.items.find(x=>x.d===cfg.d)
 if(existing&&op==='import'){
 if(!validDesk({...desk,items:next.items.map(it=>it===existing?{...it,...cfg}:cfg.d===left&&it.d===right?{...it,c:cfg.c}:it)})){msg=t('الاختيار غير متوفر','Unavailable selection');break}
 Object.assign(existing,cfg);if(cfg.d===left)next.items.find(it=>it.d===right)!.c=cfg.c;update(next);msg=t('تم تحديث الجهاز دون تكراره','Updated without duplicating')
 }else if(existing)msg=t('الجهاز موجود بالفعل','Already on this desk')
 else{const more=insert(desk,cfg);if(more)update(more);else msg=t('الاختيار غير متوفر','Unavailable configuration')}
 selected=cfg.d;dialog.close();if(location.pathname==='/desk')render();else go('/desk');return}
 case 'name':modal(t('حفظ مخطط المكتب','Save desk layout'),'<label>'+t('اسم المكتب','Desk name')+'<input id="deskName" maxlength="32" value="'+esc(alias)+'"></label><p role="status"></p>'+b('store',t('حفظ','Save'),'primary'));return
 case 'store':case 'replace':{
 const name=read('deskName'),idx=saved.findIndex(v=>v.name===name)
 if(!name||name.length>32){error(t('أدخل اسمًا','Enter a name'));return}
 if(idx>=0&&op==='store'){dialog.querySelector('[role=status]')!.innerHTML=b('replace',t('تأكيد تحديث المكتب الحالي','Confirm update'),'outline');return}
 const v={name,desk:copy(desk)}
 if(idx<0)saved.push(v);else saved[idx]=revise(saved[idx],v.desk)
 alias=name;persist();msg=t('حُفظ المكتب','Desk saved');break}
 case 'plans':list();return
 case 'load':if(showingGuide()){dialog.close();go('/desk')}alias=saved[i].name;update(copy(saved[i].desk));selected=desk.items[0]?.d??-1;break
 case 'del':modal(t('حذف المكتب؟','Delete desk?'),b('erase:'+i,t('حذف','Delete'),'outline'));return
 case 'erase':saved.splice(i,1);persist();list();return
 case 'cart':case 'confirm':{
 if(!inspect(desk).ok){modal(t('راجع المكتب','Review desk'),issues(desk)+reviewUI.entry(desk)+b('settings',t('تعديل الحدود','Edit limits'),'outline')+b('auto',t('ترتيب تلقائي','Auto arrange'),'outline'));return}
 if(op==='cart'&&(h.hasCart||cart)){modal(t('استبدال محتوى السلة؟','Replace cart contents?'),preview(desk)+b('confirm',t('استبدال','Replace'),'primary'));return}
 submit(desk);return}
 case 'edit':if(cart){alias='';update(copy(cart))}go('/desk');return
 case 'drop':if(!h.replace(null))return;break
 case 'print':window.print();return
 }
 dialog.close();render()
}
function itemFor(d:number):Item{return {...fresh(),d,x:0,y:0,turn:false}}
export function bind(render:()=>void){
 if(transfer.active()){transfer.bind();return}
 if(reviewUI.inReview()){
 for(const el of document.querySelectorAll<HTMLElement>('.checkPage [role=button]'))el.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();el.click()}}
 return
 }
 if(showingGuide()){
 for(const el of document.querySelectorAll<HTMLElement>('.guide [role=button]')){
 el.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();el.click()}}
 }
 return
 }
 if(comparing()){
 upgradeUI.bind()
 for(const el of document.querySelectorAll<HTMLSelectElement>('[data-side]')){
 const side=Number(el.dataset.side)
 el.onchange=()=>{choice.pair[side]=Number(el.value);choice.side=side;render();document.querySelector<HTMLSelectElement>('[data-side="'+side+'"]')?.focus({preventScroll:true})}
 }
 document.querySelectorAll('.switchDesk button').forEach((el,i)=>el.setAttribute('aria-pressed',String(i===choice.side)))
 return
 }
 const surface=document.getElementById('surface')
 if(!surface)return
 if(cables.active())cables.bind(desk,selected,{commit:update,render,modal:()=>{}})
 const select=(el:HTMLElement)=>{selected=Number(el.dataset.piece);msg=''}
 for(const el of surface.querySelectorAll<HTMLElement>('[data-piece]')){
 if(cables.active()){el.onclick=()=>{if(Number(el.dataset.piece)!==7){select(el);render()}};el.onkeydown=e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();el.click();document.querySelector<HTMLElement>(`[data-piece="${el.dataset.piece}"]`)?.focus({preventScroll:true})}};continue}
 el.onkeydown=e=>{
 const step=['ArrowLeft','ArrowUp','ArrowDown','ArrowRight'].indexOf(e.key)
 if(step===-1&&e.key!=='Enter'&&e.key!==' ')return
 e.preventDefault();select(el)
 if(step>=0)document.querySelector<HTMLButtonElement>('[data-d="step:'+step+'"]')?.click();else render()
 document.querySelector<HTMLElement>('[data-piece="'+selected+'"]')?.focus({preventScroll:true})
 }
 el.onpointerdown=e=>{
 select(el);el.setPointerCapture(e.pointerId)
 const next=copy(desk),part=next.items.find(i=>i.d===selected)!,{x,y}=part
 const bounds=surface.getBoundingClientRect(),[w,h]=dims(part)
 el.onpointermove=m=>{
 part.x=Math.max(0,Math.min(desk.w-w,Math.round(x+(m.clientX-e.clientX)*desk.w/bounds.width)))
 part.y=Math.max(0,Math.min(desk.h-h,Math.round(y+(m.clientY-e.clientY)*desk.h/bounds.height)))
 el.style.left=part.x*100/desk.w+'%';el.style.top=part.y*100/desk.h+'%'
 el.classList.toggle('bad',inspect(next).conflict.has(selected))
 }
 el.onlostpointercapture=()=>{el.onpointermove=null;if(part.x!==x||part.y!==y)update(next);render()}
 }
 }
}
