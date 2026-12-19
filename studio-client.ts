import {store,current,exclusive} from './sync.ts'
import type {audit} from './check.ts'
import {eligible} from './commerce.ts'
import {remaining,parts,owned} from './commerce.ts'
import {type Kit,type Goal,type Saved,devices,editions,frames} from './domain.ts'
import {type Order,type Comparison,type Purchase,units,amount} from './commerce.ts'
import {snapshot} from './desk-store.ts'
import type {Fields} from './listening.ts'
import './studio-client.css'
const book='forma-book-1'
let orders:Order[]=[],comparisons:Comparison[]=[]
const t=(ar:string,en:string)=>document.documentElement.lang==='ar'?ar:en
const button=(a:string,v:string,c='outline')=>'<button class="'+c+'" data-a="'+a+'">'+v+'</button>'
const value=(p:Purchase)=>amount(p).toLocaleString('en-US')+t(' ر.س',' SAR')
const label=(p:Purchase)=>units(p).flatMap(k=>parts(k).filter(x=>!owned(p,x.id)).map(x=>x.name+' × '+Number(k.q))).join(' / ')
export function load():Comparison{
 try{
 const data=JSON.parse(localStorage.getItem(book)||'null')
 if(Array.isArray(data?.orders))orders=data.orders
 if(orders.some(o=>o.id===data?.clearing))clearing=data.clearing
 if(Array.isArray(data?.comparisons))comparisons=data.comparisons
 if(data?.arc?.ids?.length>=2&&data.arc.ids.every((i:number)=>editions.includes(i)))return data.arc
 }catch{}
 return {ids:[...editions],diff:false}
}
export function clear(){orders=[];comparisons=[];pending=undefined;clearing=''}
export function recovery(){
 if(!current())return '<div class="banner" role="alert">'+t('تغيرت البيانات أو تعذر التخزين.','Storage changed or unavailable.')+button('refresh',t('تحديث','Reload'))+'</div>'
 if(!clearing)return ''
 return '<div class="banner" role="alert">'+t('حُفظ الطلب. استأنف تفريغ السلة دون طلب جديد.','Order saved. Finish clearing the cart without placing a new order.')+button('resume',t('استئناف','Resume'),'primary')+'</div>'
}
export const interrupted=()=>!!clearing||busy
export const historyOrders=()=>orders
export const stockLeft=(k:Kit)=>remaining(k,orders)
export function persist(arc:Comparison){store(book,JSON.stringify({orders,comparisons,arc,...(clearing?{clearing}:{})}))}
export function purchase(cart:Kit|null):Purchase|null{
 const {cart:desk,cartOwned}=snapshot()
 return desk?{kind:'desk',desk,...(cartOwned.length?{owned:cartOwned}:{})}:cart?{kind:'kit',kit:cart}:null
}
export function capture(en:boolean,k:Kit,goal:Goal|null,saved:Saved[],cart:Kit|null,arc:Comparison){
 if(!current()||interrupted())throw Error('Stale guest snapshot')
 const {desk,plans}=snapshot()
 return {v:1,en,k,goal,saved:saved.map(({kit,goal})=>({kit,goal})),desk,plans,cart:purchase(cart),arc,orders,comparisons}
}
type State=ReturnType<typeof capture>
export function summary(s:State){
 return t('مكاتب','Desks')+' '+s.plans.length+' · '+t('مقارنات','Comparisons')+' '+s.comparisons.length+' · '+t('طلبات تجريبية','Demo orders')+' '+s.orders.length+(s.cart?' · '+value(s.cart):'')
}
export function replace(s?:State){
 if(!current()||interrupted())throw Error('Stale guest snapshot')
 const keys=['forma-1','forma-layout-1',book]
 const old=keys.map(key=>localStorage.getItem(key))
 const data=s?[
 {v:2,k:s.k,goal:s.goal,en:s.en,cart:s.cart?.kind==='kit'?s.cart.kit:null,saved:s.saved.map((v,i)=>({...v,name:(s.en?'Kit ':'باقة ')+(i+1)}))},
 {v:2,desk:s.desk,cartOwned:s.cart?.kind==='desk'?s.cart.owned:[],cart:s.cart?.kind==='desk'?s.cart.desk:null,saved:s.plans.map((v,i)=>({...v,name:(s.en?'Desk ':'مكتب ')+(i+1)}))},
 {orders:s.orders,comparisons:s.comparisons,arc:s.arc}]:null
 try{
 keys.forEach((key,i)=>data?localStorage.setItem(key,JSON.stringify(data[i])):localStorage.removeItem(key))
 sessionStorage.removeItem('forma-move-draft-1')
 sessionStorage.removeItem('forma-upgrade-preview')
 history.replaceState({},'','/')
 }catch(e){
 keys.forEach((key,i)=>old[i]===null?localStorage.removeItem(key):localStorage.setItem(key,old[i]!))
 throw e
 }
}
export function group(d:number){
 const kind=devices[history.state?.group??d]?.kind
 return kind===5?frames:kind===1?[2,10]:kind===2?[3,6]:editions
}
export function controls(page:string,cart:Kit|null,d:number){
 if(page!=='compare'&&page!=='cart')return ''
 const comparable=history.state?.group!=null||[0,1,2,5].includes(devices[d].kind)
 const buttons=page==='compare'?(comparable?button('bookmark',t('حفظ المقارنة','Save comparison')):'')+button('bookmarks',t('مقارناتي','My comparisons')+' · '+comparisons.length):
 '<button class="outline" data-flow="ready">'+t('جاهزية المكتب','Desk readiness')+'</button>'+(purchase(cart)?'<button class="outline" data-flow="review">'+t('مراجعة التوفر','Check availability')+'</button>'+button('checkout',t('مراجعة طلب تجريبي','Review demo order'),'primary'):'')+button('orderLog',t('طلباتي التجريبية','Demo orders')+' · '+orders.length)
 return '<section class="studioActions"><div>'+buttons+'</div><small>'+t('الحفظ السحابي اختياري. تُستعاد الباقات والمكاتب بأسماء مرقّمة.','Optional cloud backups restore kits and desks with numbered names.')+'</small></section>'
}
let pending:{id:string,json:string}|undefined
let clearing='',busy=false
const setupButton=(o:Order)=>button('go/setup/'+encodeURIComponent(o.id),t('دليل التركيب','Setup guide'))
function orderValid(p:Purchase,orders:Order[]){
 return orders.length<300&&eligible(p,orders)
}
function commitOrder(h:Hooks,resume:boolean){
 if(busy)return
 const attempt=pending
 busy=true
 exclusive(()=>{
  if(!current())throw Error()
  const p=purchase(h.cart)
  if(!resume){
   if(!attempt||clearing||!p||JSON.stringify(p)!==attempt.json||!orderValid(p,orders))throw Error()
   clearing=attempt.id
   orders.push({id:clearing,purchase:structuredClone(p)})
   // The receipt and retry marker share one atomic localStorage record.
   try{persist(h.arc)}catch(e){orders.pop();clearing='';throw e}
   pending=undefined
  }
  const order=orders.find(o=>o.id===clearing)
  if(!order)throw Error()
  if(p&&JSON.stringify(p)===JSON.stringify(order.purchase))h.clearCart()
  clearing=''
  try{persist(h.arc)}catch(e){clearing=order.id;throw e}
  busy=false
  h.render()
  h.modal(t('تم حفظ الطلب التجريبي','Demo order saved'),'<p>'+label(order.purchase)+' · '+value(order.purchase)+'</p>'+setupButton(order))
 }).catch(()=>{
  busy=false
  h.render()
  if(!clearing)h.modal('Forma Studio',t('تعذر حفظ الطلب. تحقّق من السلة والتخزين.','Order not saved. Check cart and storage.'))
 }).finally(()=>{busy=false})
}
type Hooks={trip?:typeof import('./trip'),workspace?:typeof import('./workspace-ui'),audit?:typeof audit,modal:(a:string,b:string)=>void,render:()=>void,clearCart:()=>void,arc:Comparison,d:number,cart:Kit|null}
export function action(a:string,n:number,h:Hooks){
 const {modal,render,arc,cart}=h
 const show=(text:string)=>modal('Forma Studio','<p>'+text+'</p>')
 if(a==='refresh'){location.reload();return true}
 if(a==='resume'&&clearing){commitOrder(h,true);return true}
 if(a==='bookmark'){
 const list=group(h.d)
 const record:Comparison={ids:list===editions?arc.ids.slice():list.slice(),diff:arc.diff}
 const numbers=(v:string[])=>v.every(x=>/^[0-9٠-٩۰-۹]{1,6}$/.test(x))
 if(document.querySelector('.ws')){
 const values=Array.from(document.querySelectorAll<HTMLInputElement>('.ws input,.ws select'),el=>el.value.trim())
 if(!numbers(values)||!h.workspace?.evaluateWorkspace(values)){show(t('راجع الأبعاد','Check dimensions'));return true}
 record.workspace=values
 }
 if(document.querySelector('.tripFields')){
 const v=Array.from(document.querySelectorAll<HTMLInputElement>('.tripFields input'),el=>el.value.trim())
 if(!numbers(v)||!h.trip?.parseTrip(v as Fields).plan){show(t('راجع مدة الرحلة','Check duration'));return true}
 record.trip=v
 }
 if(!comparisons.some(c=>c.diff===record.diff&&String(c.ids)===String(record.ids)&&String(c.workspace)===String(record.workspace)&&String(c.trip)===String(record.trip))){
 if(comparisons.length>=50){show(t('احذف مقارنة أولًا','Remove a saved comparison first'));return true}
 comparisons.push(record)
 }
 render();a='bookmarks'
 }
 if(a==='unpin'){comparisons.splice(n,1);render();a='bookmarks'}
 if(a==='bookmarks'){
 modal(t('مقارناتي','My comparisons'),comparisons.map((c,i)=>'<div class="studioList">'+button('recall'+i,c.ids.map(j=>devices[j].name).join(' / ')+(c.trip?' · '+t('استماع','Trip'):c.workspace?' · '+t('مساحة','Workspace'):''),'link')+button('unpin'+i,t('حذف','Remove'))+'</div>').join('')||t('لا مقارنات محفوظة','No saved comparisons'))
 return true
 }
 if(a==='recall'){
 const c=comparisons[n]
 if(!c)return true
 history.pushState({group:c.ids[0],comparison:c,workspace:c.workspace,trip:c.trip?{fields:c.trip,ids:c.ids}:undefined},'','/compare'+(c.trip?'?view=trip':c.workspace?'?view=workspace':''))
 window.scrollTo(0,0);window.dispatchEvent(new PopStateEvent('popstate'));return true
 }
 if(a==='checkout'||a==='placeOrder'){
 const p=purchase(cart)
 if(orders.length>=300){show(t('بلغت الحد الأقصى للطلبات التجريبية.','Demo order limit reached.'));return true}
 if(!current()||!p||!orderValid(p,orders)){show(t('الكمية غير متاحة بعد الطلبات السابقة.','Quantity unavailable after earlier orders.'));return true}
 if(a==='checkout'){
 const json=JSON.stringify(p)
 if(pending?.json!==json)pending={id:crypto.randomUUID(),json}
 const warnings=p.kind==='desk'?h.audit!(p.desk).list.length:0
 modal(t('طلب تجريبي دون دفع أو شحن','Demo order · no payment or shipping'),'<p>'+label(p)+'</p><p>'+value(p)+'</p>'+(warnings?'<p>'+t('تنبيهات المكتب ','Desk warnings ')+warnings+'</p>':'')+button('placeOrder',t('تأكيد الطلب التجريبي','Confirm demo order'),'primary'))
 return true
 }
 commitOrder(h,false);return true
 }
 if(a==='orderLog'){
 modal(t('طلبات تجريبية','Demo orders'),orders.slice().reverse().map(o=>'<p class="studioList"><span>'+label(o.purchase)+'</span><bdi>'+value(o.purchase)+'</bdi>'+setupButton(o)+'</p>').join('')||t('لا طلبات بعد','No orders yet'))
 return true
 }
 return false
}
