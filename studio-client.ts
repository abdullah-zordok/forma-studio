import {type Kit,type Goal,type Saved,devices,editions,frames} from './domain.ts'
import {type Order,type Comparison,type Purchase,available,units,amount} from './commerce.ts'
import * as planner from './planner.ts'
import {evaluateWorkspace} from './workspace.ts'
import {parseTrip,type Fields} from './listening.ts'
import './studio-client.css'
const book='forma-book-1'
let orders:Order[]=[],comparisons:Comparison[]=[]
const t=(ar:string,en:string)=>document.documentElement.lang==='ar'?ar:en
const button=(a:string,v:string,c='outline')=>'<button class="'+c+'" data-a="'+a+'">'+v+'</button>'
const value=(p:Purchase)=>amount(p).toLocaleString('en-US')+t(' ر.س',' SAR')
const label=(p:Purchase)=>units(p).map(u=>devices[u.d].name+' × '+Number(u.q)).join(' / ')
export function load():Comparison{
 try{
 const data=JSON.parse(localStorage.getItem(book)||'null')
 if(Array.isArray(data?.orders))orders=data.orders
 if(Array.isArray(data?.comparisons))comparisons=data.comparisons
 if(data?.arc?.ids?.length>=2&&data.arc.ids.every((i:number)=>editions.includes(i)))return data.arc
 }catch{}
 return {ids:[...editions],diff:false}
}
export function clear(){orders=[];comparisons=[]}
export function persist(arc:Comparison){localStorage.setItem(book,JSON.stringify({orders,comparisons,arc}))}
function purchase(cart:Kit|null):Purchase|null{
 const desk=planner.snapshot().cart
 return desk?{kind:'desk',desk}:cart?{kind:'kit',kit:cart}:null
}
export function capture(en:boolean,k:Kit,goal:Goal|null,saved:Saved[],cart:Kit|null,arc:Comparison){
 const {desk,plans}=planner.snapshot()
 return {v:1,en,k,goal,saved:saved.map(({kit,goal})=>({kit,goal})),desk,plans,cart:purchase(cart),arc,orders,comparisons}
}
type State=ReturnType<typeof capture>
export function summary(s:State){
 return t('مكاتب','Desks')+' '+s.plans.length+' · '+t('مقارنات','Comparisons')+' '+s.comparisons.length+' · '+t('طلبات تجريبية','Demo orders')+' '+s.orders.length+(s.cart?' · '+value(s.cart):'')
}
export function replace(s?:State){
 const keys=['forma-1','forma-layout-1',book]
 const old=keys.map(key=>localStorage.getItem(key))
 const data=s?[
 {v:2,k:s.k,goal:s.goal,en:s.en,cart:s.cart?.kind==='kit'?s.cart.kit:null,saved:s.saved.map((v,i)=>({...v,name:(s.en?'Kit ':'باقة ')+(i+1)}))},
 {v:2,desk:s.desk,cart:s.cart?.kind==='desk'?s.cart.desk:null,saved:s.plans.map((v,i)=>({...v,name:(s.en?'Desk ':'مكتب ')+(i+1)}))},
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
 (purchase(cart)?button('checkout',t('مراجعة طلب تجريبي','Review demo order'),'primary'):'')+button('orderLog',t('طلباتي التجريبية','Demo orders')+' · '+orders.length)
 return '<section class="studioActions"><div>'+buttons+'</div><small>'+t('الحفظ السحابي اختياري. تُستعاد الباقات والمكاتب بأسماء مرقّمة.','Optional cloud backups restore kits and desks with numbered names.')+'</small></section>'
}
let pending=''
type Hooks={modal:(a:string,b:string)=>void,render:()=>void,clearCart:()=>void,arc:Comparison,d:number,cart:Kit|null}
export function action(a:string,n:number,h:Hooks){
 const {modal,render,arc,cart}=h
 const show=(text:string)=>modal('Forma Studio','<p>'+text+'</p>')
 if(a==='bookmark'){
 const list=group(h.d)
 const record:Comparison={ids:list===editions?arc.ids.slice():list.slice(),diff:arc.diff}
 const numbers=(v:string[])=>v.every(x=>/^[0-9٠-٩۰-۹]{1,6}$/.test(x))
 if(document.querySelector('.ws')){
 const values=Array.from(document.querySelectorAll<HTMLInputElement>('.ws input,.ws select'),el=>el.value.trim())
 if(!numbers(values)||!evaluateWorkspace(values)){show(t('راجع الأبعاد','Check dimensions'));return true}
 record.workspace=values
 }
 if(document.querySelector('.tripFields')){
 const v=Array.from(document.querySelectorAll<HTMLInputElement>('.tripFields input'),el=>el.value.trim())
 if(!numbers(v)||!parseTrip(v as Fields).plan){show(t('راجع مدة الرحلة','Check duration'));return true}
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
 if(!p||!available(p,orders)){show(t('الكمية غير متاحة بعد الطلبات السابقة.','Quantity unavailable after earlier orders.'));return true}
 if(a==='checkout'){
 pending=JSON.stringify(p)
 modal(t('طلب تجريبي دون دفع أو شحن','Demo order · no payment or shipping'),'<p>'+label(p)+'</p><p>'+value(p)+'</p>'+button('placeOrder',t('تأكيد الطلب التجريبي','Confirm demo order'),'primary'))
 return true
 }
 if(JSON.stringify(p)!==pending)return true
 pending=''
 orders.push({id:crypto.randomUUID(),purchase:structuredClone(p)})
 try{persist(arc)}catch{orders.pop();show(t('تعذر حفظ الطلب','Order could not be saved'));return true}
 h.clearCart();render();a='orderLog'
 }
 if(a==='orderLog'){
 modal(t('طلبات تجريبية','Demo orders'),orders.slice().reverse().map(o=>'<p class="studioList"><span>'+label(o.purchase)+'</span><bdi>'+value(o.purchase)+'</bdi></p>').join('')||t('لا طلبات بعد','No orders yet'))
 return true
 }
 return false
}
