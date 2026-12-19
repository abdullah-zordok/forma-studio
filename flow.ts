import {top} from './top.ts'
import {type Desk,validDesk,inspect,partName,products} from './desk.ts'
import {planner} from './desk-tools'
import {snapshot,count} from './desk-store.ts'
import {Box,Printer,Download,ShoppingBag} from 'lucide'
import {routes} from './wires.ts'
import {audit} from './check.ts'
import {titles,detail} from './review.ts'
import {eligible,variant,owned,parts,payable} from './commerce.ts'
import {screen,type Kit,change,devices,editions,extras,price,check} from './domain.ts'
import {type Order,type Purchase,amount,units,restock,remaining} from './commerce.ts'
import {current,exclusive} from './sync.ts'
import './flow.css'

export {planner}

export type Context={cart:Purchase|null,orders:Order[],thumbnail:(i:number,c:number,p:number)=>string,
 go:(s:string)=>void,render:()=>void,replace:(p:Purchase|null)=>void}
export const t=(ar:string,en:string)=>document.documentElement.lang==='ar'?ar:en
export const cash=(v:number)=>'<bdi>'+v.toLocaleString('en-US')+t(' ر.س',' SAR')+'</bdi>'
export const btn=(act:string,label:string,cls='outline')=>'<button class="'+cls+'" data-flow="'+act+'">'+label+'</button>'
const finish=(k:Kit)=>[t('فضي','Silver'),t('جرافيت','Graphite'),t('أزرق','Blue')][k.c]+(devices[k.d].kind?'':' · '+(k.p?t('قماش','Mesh'):t('جلد صناعي','Vegan leather')))
const same=(a:unknown,b:unknown)=>JSON.stringify(a)===JSON.stringify(b)
let selected:Set<string>|undefined,focus=-1
const setupId=()=>location.pathname.match(/^\/setup\/([0-9a-f-]+)$/i)?.[1]
const setup=()=>location.pathname.startsWith('/setup/')
const ready=()=>location.pathname==='/readiness'
let proposal:Purchase|null=null
let undo:{was:Purchase|null,now:Purchase}|null=null
let error='',busy=false
export function resetView(){installation=undefined;selected=undefined;focus=-1;proposal=null;undo=null;error=''}
export function isFlow(){return setup()||ready()||location.pathname==='/cart/reconcile'}
type CartUI={
 heading:(title:string)=>string
 summary:(kit:Kit)=>string
 icon:(shape:typeof Box)=>string
 B:(action:string,label:string,cls:string)=>string
}
export function basket(cart:Kit|null,actions:string,{heading,summary,icon,B}:CartUI){
 if(count())return planner.receipt()+actions
 return '<div class="cartHeading">'+heading(t('سلّة تجريبية','Demo cart'))+B('library',icon(Box)+t('باقاتي','Saved kits'),'outline')+'</div>'+(cart?`<div class="split">${summary(cart)}<div class="cartTools">${B('edit',t('تعديل الباقة','Edit kit'),'primary')}${B('print',icon(Printer)+t('طباعة الملخص','Print summary'),'outline')}${B('download',icon(Download)+t('تنزيل المواصفات','Download specs'),'outline')}${B('remove',t('إفراغ السلة','Clear cart'),'more')}${actions}</div></div>`:'<section class="emptyCart">'+icon(ShoppingBag)+'<h2>'+t('السلة فارغة','Your cart is empty')+'</h2><p>'+t('اختر جهازًا وملحقاته، ثم احفظ الباقة في السلة.','Choose a device and accessories, then save the kit to your cart.')+'</p>'+B('go/kit',t('كوّن باقتك','Build your kit'),'primary')+'</section>'+actions)
}
function lines(k:Kit,n:Kit,orders:Order[],p:Purchase,q:Purchase){
 const stock=remaining(n,orders)
 const addons=[...new Set([...k.a,...n.a])]
 return '<div class="flowLine"><strong><bdi>'+devices[k.d].name+'</bdi> · '+finish(k)+'</strong>'+cash(owned(p,variant(k))?0:price(k)*k.q)+'</div>'+
 '<div class="flowLine"><span>'+t('الكمية','Quantity')+' '+k.q+t(' ← ',' → ')+n.q+' · '+t('المتاح','Available')+' '+(owned(q,variant(n))?t('مملوك','Owned'):stock)+'</span>'+cash(owned(q,variant(n))?0:price(n)*n.q)+'</div>'+
 addons.map(i=>'<div class="flowLine"><bdi>'+extras[i].name+'</bdi><span>'+cash(k.a.includes(i)&&!owned(p,variant(k)+':'+i)?extras[i].price*k.q:0)+t(' ← ',' → ')+cash(n.a.includes(i)&&!owned(q,variant(n)+':'+i)?extras[i].price*n.q:0)+'</span></div>'+
 (check(n.d,i)!=='ok'?'<p class="blocked">'+t('سيُزال لعدم توافقه مع ','Removed · incompatible with ')+devices[n.d].name+'</p>':'')).join('')+
 '<div class="flowLine"><strong>'+devices[n.d].name+' · '+finish(n)+'</strong>'+cash(payable(q,n))+'</div>'
}
function reconcile(h:Context){
 const p=h.cart
 if(!p)return '<p>'+t('السلة فارغة','Cart is empty')+'</p>'+btn('kit',t('كوّن باقتك','Build your kit'))
 const q=proposal??p,ok=eligible(q,h.orders)
 const mismatch=q.kind==='desk'?audit(q.desk).list.filter(x=>x.hard):[]
 const sold=units(q).filter(k=>!owned(q,variant(k))&&remaining(k,h.orders)<k.q)
 const issues=q.kind==='desk'?mismatch.map(x=>x.reason==='budget'?detail(x,q.desk,0):titles()[x.reason]+' · '+detail(x,q.desk,0)).join(' / '):''
 return '<div class="flowSummary"><div><strong>'+cash(amount(q))+'</strong> · '+t('الفرق ','Change ')+cash(amount(q)-amount(p))+'</div>'+
 (ok?t('متاح','Available'):'<b class="blocked">'+(issues||(sold.length?t('الكمية تتجاوز المتاح','Quantity exceeds stock'):t('لا مشتريات مطلوبة','No purchase needed')))+'</b>')+
 '<div class="flowActions">'+(proposal?btn('cancel',t('إلغاء','Cancel'))+(ok?btn('apply',t('اعتماد التعديل','Apply changes'),'primary'):''):
 (sold.length&&restock(q,h.orders)?btn('reduce',t('معاينة الحل','Preview repair'),'primary'):'')+
 (undo?btn('undo',t('تراجع','Undo')):'')+btn('cart',t('العودة للسلة','Back to cart')))+'</div></div>'+
 (sold.length?'<div class="flowActions">'+sold.map(k=>btn('jump:'+k.d,devices[k.d].name,'link')).join('')+'</div>':'')+
 units(p).map((k,i)=>{
 const n=units(q)[i]
 return '<article class="flowItem" tabindex="-1" id="stock-'+n.d+'">'+(q.kind==='desk'?'<div class="partThumb">'+top(products(q.desk)[i],'repair')+'</div>':h.thumbnail(n.d,n.c,n.p))+'<div>'+lines(k,n,h.orders,p,q)+'</div></article>'
 }).join('')+
 (p.kind==='kit'?'<div class="flowActions">'+(editions.includes(p.kit.d)?editions.filter(i=>i!==p.kit.d).map(i=>btn('model-'+i,devices[i].name)).join(''):'')+
 [0,1,2].filter(i=>i!==p.kit.c).map(i=>btn('finish-'+i,finish({...p.kit,c:i}))).join('')+'</div>':'')+
 '<p>'+t('الأسعار والمخزون تجريبية لكل ضيف. التغييرات تخص السلة فقط.','Prices and inventory are per guest. Only the demo cart changes.')+'</p>'
}
export function page(h:Context){
 return '<section class="purchaseFlow"><h1>'+(setup()?t('دليل التركيب','Setup guide'):ready()?t('جاهزية المكتب','Desk readiness'):t('مراجعة التوفر','Check availability'))+'</h1>'+
 (!current()?'<p class="blocked">'+t('تغيّرت البيانات أو تعذر التخزين. أعد تحميل الصفحة.','Storage unavailable or changed. Reload to continue.')+'</p>'+btn('reload',t('تحديث','Reload')):
 (error?'<p class="blocked" role="alert">'+error+'</p>':'')+(setup()?guide(h):ready()?readiness(h):reconcile(h)))+'</section>'
}
export function handle(a:string,h:Context){
 if(busy)return
 if(a==='reload'){location.reload();return}
 if(a==='plan'||a==='check'){h.go('/desk'+(a==='check'?'?view=check':''));return}
 if(a.startsWith('setup:')){editSetup(a,h);return}
 if(a.startsWith('jump:')){
 const el=document.getElementById('stock-'+Number(a.slice(5)))
 el?.focus();el?.scrollIntoView({block:'center'});return
 }
 if(a.startsWith('own:')&&selected){
 const id=a.slice(4)
 if(selected.has(id))selected.delete(id);else selected.add(id)
 h.render();document.querySelector<HTMLElement>('[data-flow="'+a+'"]')?.focus({preventScroll:true});return
 }
 if(a.startsWith('pin:')){
 focus=Number(a.slice(4));h.render()
 const map=document.querySelector<HTMLElement>('.flowMap')
 map?.focus({preventScroll:true});map?.scrollIntoView({block:'center'});return
 }
 if(a==='review'){h.go('/cart/reconcile');return}
 if(a==='cart'||a==='kit'){h.go('/'+a);return}
 const p=h.cart
 if(a==='cancel')proposal=null
 if(a==='reduce'&&p)proposal=restock(p,h.orders)
 const [op,id]=a.split('-')
 if(p?.kind==='kit'&&(op==='model'||op==='finish')){
 const k=op==='model'?change(p.kit,+id):{...p.kit,c:+id}
 if(!remaining(k,h.orders)){
 const c=[0,1,2].find(c=>remaining({...k,c},h.orders)>=k.q)
 if(op==='model'&&c!==undefined)k.c=c
 }
 proposal={kind:'kit',kit:k}
 }
 if(a==='batch'&&selected){
 const desk=snapshot().desk
 if(!inspect(desk).ok)return
 proposal={kind:'desk',desk:structuredClone(desk),...(selected.size?{owned:[...selected]}:{})}
 a='apply'
 }
 if(a==='apply'||a==='undo'){
 const chosen=proposal,rollback=undo
 busy=true
 exclusive(()=>{
 if(!current())throw Error()
 if(a==='undo'&&rollback&&same(p,rollback.now)){h.replace(rollback.was);undo=null;selected=undefined}
 if(a==='apply'&&chosen&&eligible(chosen,h.orders)){
 h.replace(chosen);undo={was:p,now:chosen}
 }
 error='';proposal=null
 }).catch(()=>{error=t('تعذر تحديث السلة. حاول مجددًا.','Cart update failed. Retry.')}).finally(()=>{busy=false;h.render()})
 return
 }
 h.render()
}

function map(s:Desk){
 const {list}=audit(s)
 const targets=focus<0?list.flatMap(x=>x.ids):[focus]
 return '<div class="flowMap" tabindex="-1">'+planner.board(s,true,'deskCheck',focus,targets)+
 list.map(x=>'<div class="flowIssue '+(x.hard?'blocked':'')+'"><strong>'+
 (x.hard?t('مانع','Blocker'):t('تنبيه','Warning'))+' · '+titles()[x.reason]+'</strong> '+detail(x,s,0)+
 x.ids.map(d=>btn('pin:'+d,partName(d),'link')).join('')+'</div>').join('')+
 routes(s).map(l=>{
 const end=screen(l.d)?t('مصدر AC خارجي','External AC'):l.port===null?t('مصدر USB-C خارجي','External USB-C'):l.port?'Port 4 · C'+l.port:t('لا مخرج شاغر','No free port')
 return '<div class="flowLine">'+'<span class="printLabel">'+partName(l.d)+'</span>'+btn('pin:'+l.d,partName(l.d),'link')+'<bdi dir="ltr">'+(screen(l.d)?'AC':'USB-C')+' → '+end+'</bdi><span class="'+(l.short?'blocked':'')+'">'+l.needed+' / '+l.length+t(' سم',' cm')+'</span></div>'
 }).join('')+'</div>'
}
function readiness(h:Context){
 const desk=snapshot().desk,cart=h.cart
 const configs=products(desk),ids=configs.flatMap(k=>parts(k).map(x=>x.id))
 selected??=new Set(ids.filter(id=>cart&&owned(cart,id)))
 const next:Purchase={kind:'desk',desk,...(selected.size?{owned:[...selected]}:{})}
 const existing=cart?units(cart).flatMap(k=>parts(k).filter(x=>!owned(cart,x.id)).map(x=>({...x,q:k.q}))):[]
 const removed=existing.map(x=>({...x,q:x.q-Number(ids.includes(x.id)&&!owned(next,x.id))})).filter(x=>x.q)
 const {hard,list}=audit(desk)
 const unavailable=configs.filter(k=>!owned(next,variant(k))&&!remaining(k,h.orders))
 const blocks=hard+unavailable.length
 const sum=amount(next),before=cart?amount(cart):0
 const applied=same(cart,next)
 return '<div class="flowSummary" role="status"><strong>'+cash(sum)+'</strong> · '+t('فرق السلة ','Cart change ')+cash(sum-before)+
 '<div class="'+(blocks?'blocked':'')+'">'+t('موانع ','Blockers ')+blocks+' · '+t('تنبيهات ','Warnings ')+(list.length-hard)+'</div>'+
 '<div class="flowActions">'+(applied?btn('cart',t('عرض السلة','View cart'),'primary'):hard?btn('check',t('فحص المكتب','Check desk'),'primary'):unavailable.length?unavailable.map(k=>btn('pin:'+k.d,devices[k.d].name+t(' · نفد',' · Sold out'))).join(''):sum?btn('batch',t('استبدال السلة','Replace cart'),'primary'):t('لا مشتريات مطلوبة','No purchase needed'))+
 (undo?btn('undo',t('تراجع','Undo')):'')+btn('plan',t('المخطط','Planner'))+'</div></div>'+
 '<p>'+t('حدّد ما تملكه لاستبعاده من الشراء. يحلّ هذا التجهيز محل السلة بالكامل.','Mark what you own to exclude it from the purchase. This setup replaces the entire cart.')+'</p>'+
 (removed.length?'<p class="blocked">'+t('سيخرج من السلة ','Leaving cart ')+removed.map(x=>x.name+' × '+x.q).join(' · ')+'</p>':'')+
 '<div class="flowColumns">'+map(desk)+'<div>'+configs.map(k=>'<article class="flowItem"><div class="partThumb">'+top(k,'purchase')+'</div><div><strong>'+finish(k)+'</strong>'+
 parts(k).map(x=>{
 const mine=owned(next,x.id)
 const missing=x.id===variant(k)&&unavailable.includes(k)
 const status=mine?t('مملوك','Owned'):missing?t('نفد المخزون','Sold out'):existing.some(y=>y.id===x.id)?t('في السلة','In cart'):t('ناقص','Missing')
 return '<div class="flowLine"><span><bdi>'+x.name+'</bdi> · '+cash(mine?0:x.value)+'<br><b class="'+(missing?'blocked':'')+'">'+status+'</b></span><button class="outline" aria-pressed="'+mine+'" data-flow="own:'+x.id+'" aria-label="'+t('أملك ','I own ')+x.name+'">'+(mine?'✓ ':'')+t('أملكه','I own this')+'</button></div>'
 }).join('')+'</div></article>').join('')+'</div></div>'
}

type Install={desk?:Desk,done:string[]}
type LocalGuide={id:string,raw:string|null,data:Install,undo?:Install}
let installation:LocalGuide|undefined
function initial(order:Order):Install{
 return {desk:order.purchase.kind==='desk'?structuredClone(order.purchase.desk):undefined,done:[]}
}
function loadSetup(order:Order):LocalGuide{
 const raw=localStorage.getItem('forma-setup-'+order.id)
 const data:Install=raw?JSON.parse(raw):initial(order)
 const source=order.purchase
 if(!Array.isArray(data.done)||!data.done.every(x=>typeof x==='string'))throw Error()
 if(source.kind==='desk'){
  const s=data.desk
  if(!s||!validDesk(s)||s.w!==source.desk.w||s.h!==source.desk.h||
   !same(s.items.map(i=>[i.d,i.c,i.p,i.a]),source.desk.items.map(i=>[i.d,i.c,i.p,i.a])))throw Error()
 }else if(data.desk)throw Error()
 return {id:order.id,raw,data}
}
function guide(h:Context){
 const order=h.orders.find(o=>o.id===setupId())
 if(!order)return '<p>'+t('هذا الطلب غير موجود على هذا الجهاز.','Order not found on this device.')+'</p>'+btn('cart',t('طلباتي','My orders'))
 try{installation??=loadSetup(order)}catch{return '<p role="alert">'+t('تعذرت قراءة نسخة التركيب المحلية.','Cannot read local installation.')+'</p>'+btn('cart',t('السلة','Cart'))}
 const {data,undo}=installation,p=order.purchase,s=data.desk
 const info=s&&audit(s)
 const steps=[
  ['place',t('توزيع الأجهزة','Position devices')],
  ['ports',t('مراجعة المنافذ والملحقات','Review ports and accessories')],
  ['power',t('مراجعة مصادر الطاقة','Review power sources')],
  ['wires',t('مراجعة أطوال الكابلات','Check cable lengths')]
 ]
 const count=steps.filter(([key])=>data.done.includes(key)).length
 const help=s?[
  s.w+' × '+s.h+t(' سم · مواضع X وY من أعلى اليسار',' cm · X and Y from top left'),
  t('طابق كل جهاز بمخرجه في الرسم.','Match each device to its port on the drawing.'),
  (info!.v.hub?'Port 4 · '+info!.v.draw+' / 45 W':t('مصادر خارجية','External sources'))+(s.items.some(i=>screen(i.d))?' · AC':''),
  t('المطلوب / المتاح في الرسم بالسنتيمتر.','Required / available in cm on the drawing.')
 ]:[t('باقة مستقلة دون مخطط.','Standalone kit without a desk layout.'),devices[units(p)[0].d].ports.join(' · '),t('راجع مواصفات الجهاز.','Review the device specifications.'),t('لا مسارات مقاسة لهذه الباقة.','No measured routes for this kit.')]
 const changed=s&&p.kind==='desk'&&!same(s,p.desk)
 return '<div class="flowSummary"><bdi>#'+order.id.slice(0,8)+'</bdi> · <strong>'+cash(amount(p))+'</strong> · '+t('خطوات ','Steps ')+count+'/4'+
 (info?'<div class="'+(info.hard?'blocked':'')+'">'+t('موانع ','Blockers ')+info.hard+' · '+t('تنبيهات ','Warnings ')+(info.list.length-info.hard)+'</div>':'')+
 '<div class="flowActions">'+btn('setup:print',t('طباعة','Print'),'primary')+(undo?btn('setup:undo',t('تراجع','Undo')):'')+(changed?btn('setup:reset',t('استعادة التوزيع','Restore layout')):'')+btn('cart',t('السلة','Cart'))+'</div></div>'+
 '<p>'+t('تقديرات تجريبية. تبقى التعديلات والتقدم على هذا الجهاز فقط، والطلب ثابت.','Illustrative estimates. Progress and edits stay on this device. The original order stays intact.')+'</p>'+
 '<div class="flowColumns">'+(s?map(s):'<div>'+h.thumbnail(units(p)[0].d,units(p)[0].c,units(p)[0].p)+'</div>')+
 '<div>'+steps.map(([key,title],i)=>{
 const done=data.done.includes(key)
 return '<div class="flowLine setupStep"><span class="printLabel">'+(done?'✓ ':'□ ')+title+'</span><button class="outline" aria-pressed="'+done+'" data-flow="setup:'+key+'">'+(done?'✓ ':'○ ')+title+'</button><small>'+help[i]+'</small></div>'
 }).join('')+
 '<h2>'+t('نسخة التركيب','Installation copy')+'</h2>'+
 (s?s.items:units(p)).map(k=>{
 const right=k.d===11
 const label=partName(k.d)+' × '+k.q
 const row=right?t('ضمن الزوج','Included'):cash(payable(p,k))
 const item=s?.items.find(x=>x.d===k.d)
 return '<div class="setupItem"><div class="flowLine"><bdi>'+label+'</bdi>'+row+'</div>'+
 (right?'':parts(k).map((x,i)=>i||owned(p,x.id)?'<small>'+x.name+(owned(p,x.id)?t(' · مملوك',' · Owned'):'')+'</small> ':'').join(''))+
 (item?'<div class="flowLine"><bdi>X '+item.x+' · Y '+item.y+t(' سم',' cm')+'</bdi><div dir="ltr">'+
 ['←','↑','↓','→'].map((arrow,i)=>'<button class="outline" data-flow="setup:move:'+k.d+':'+i+'" aria-label="'+label+' '+t('تحريك ١ سم ','Move 1 cm ')+arrow+'">'+arrow+'</button>').join('')+'</div></div>':'')+'</div>'
 }).join('')+'</div></div>'
}
function editSetup(a:string,h:Context){
 if(a==='setup:print'){window.print();return}
 const g=installation,order=h.orders.find(o=>o.id===g?.id)
 if(!g||!order||busy)return
 const [,op,id,dir]=a.split(':')
 let next=structuredClone(g.data)
 if(op==='undo'&&g.undo)next=g.undo
 else if(op==='reset')next=initial(order)
 else if(op==='move'&&next.desk){
  const s=next.desk,p=s.items.find(i=>i.d===Number(id))!
  p.x+=[-1,0,0,1][+dir];p.y+=[0,-1,1,0][+dir]
  if(!validDesk(s)){error=t('تعذّر تجاوز نطاق المخطط','Outside the planner range');h.render();return}
  next.done=next.done.filter(k=>k==='ports'||k==='power')
  focus=p.d
 }else if(['place','power','ports','wires'].includes(op)){
  next.done=next.done.includes(op)?next.done.filter(k=>k!==op):[...next.done,op]
 }else return
 const key='forma-setup-'+g.id
 busy=true
 exclusive(()=>{
  if(!current()||localStorage.getItem(key)!==g.raw)throw Error()
  const raw=JSON.stringify(next)
  localStorage.setItem(key,raw)
  g.undo=op==='undo'?undefined:g.data;g.data=next;g.raw=raw;error=''
 }).catch(()=>{error=t('تعذر حفظ التعديل أو تغيّرت النسخة. أعد التحميل.','Could not save or another tab edited this copy. Reload.')}).finally(()=>{
  busy=false;h.render()
  document.querySelector<HTMLElement>('[data-flow="'+a+'"]')?.focus({preventScroll:true})
  if(error)document.querySelector('[role=alert]')?.scrollIntoView({block:'center'})
 })
}
