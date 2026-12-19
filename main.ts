import {store,current as freshSnapshot} from './sync.ts'
import {type Purchase} from './commerce.ts'
import {mountCloud} from './cloud/client.ts'
import * as studio from './studio-client.ts'
let workspace:typeof import('./workspace-ui')|undefined
let trip:typeof import('./trip')|undefined
import '@fontsource-variable/cairo'
import '@fontsource-variable/space-grotesk'
import './style.css'
import {screen,lift,frames,panel} from './domain.ts'
import * as displays from './frame-ui'
import * as deskStore from './desk-store'
import {sizes,watts} from './desk.ts'
let illustrations:typeof import('./accessories')|undefined
let sessions:typeof import('./sessions-ui')|undefined
let energy:typeof import('./energy-ui')|undefined
import {editions,goalValid,suggest,uses,savedValid,type Saved,type Goal} from './domain.ts'
import {createElement, ShoppingBag,Search,Globe,ArrowLeft,ArrowRight,ChevronLeft,ChevronRight, RotateCcw,ZoomIn,Layers,SlidersHorizontal,Check,X,Plus,Minus,Share2,Printer,Headphones,Box,Columns2,MoveHorizontal,Info, List,Rotate3d} from 'lucide'
import {devices,extras,price,stock,total,check,change,valid,fresh,grams,type Kit} from './domain.ts'
import {colors} from './palette'
const app=document.querySelector<HTMLElement>('#app')!,dialog=document.querySelector('dialog')!
const clean=({d,c,p,a,q}:Kit):Kit=>({d,c,p,a,q})
let k=fresh(),cart:Kit|null=null,en=false,storage=true,undo:Kit|null=null,notice='',diff=false,filter=-1
let saved:Saved[]=[],goal:Goal|null=null,compatible=false,compareIds=[...editions]
const safe=(s:string)=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const key='forma-1'
const initial=studio.load()
compareIds=initial.ids;diff=initial.diff
const arcSelection=()=>({ids:compareIds,diff})
try{
 const s=JSON.parse(localStorage.getItem(key)||'null')
 if(s?.v===1||s?.v===2){
 if(goalValid(s.goal))goal=s.goal
 if(Array.isArray(s.saved))saved=s.saved.filter(savedValid).map((v:Saved)=>({name:v.name,kit:clean(v.kit),goal:v.goal}))
 if(valid(s.k))k=clean(s.k);if(valid(s.cart)&&stock(s.cart))cart=clean(s.cart);en=s.en===true}
}catch{storage=false}
function save(){
 try{studio.persist(arcSelection());store(key,JSON.stringify({v:2,en,k,cart,saved,goal}));storage=true}catch{storage=false}
}
const t=(ar:string,eng:string)=>en?eng:ar
const num=(v:number)=>v.toLocaleString(t('ar-SA-u-nu-latn','en-US'))
const money=(v:number)=>'<bdi>'+num(v)+' '+t('ر.س','SAR')+'</bdi>'
const icons=new Map<typeof Search,string>()
function icon(i:typeof Search){
 if(!icons.has(i))icons.set(i,createElement(i,{width:20,height:20,'stroke-width':1.75}).outerHTML)
 return icons.get(i)!
}
const arrow=()=>icon(en?ArrowRight:ArrowLeft)
const B=(action:string,text:string,cls='',label='')=>`<button data-a="${action}" class="${cls}" ${label?'aria-label="'+label+'" title="'+label+'"':''}>${text}</button>`
const I=(action:string,i:typeof Search,label:string,cls='')=>B(action,icon(i),'icon '+cls,label)
const D=()=>devices[k.d]
const path=()=>location.pathname.split('/')[1]
const finish=()=>[t('فضي','Silver'),t('جرافيت','Graphite'),t('أزرق','Blue')]
const pads=()=>[t('جلد صناعي','Vegan leather'),t('نسيج شبكي','Mesh fabric')]
const type=(i:number)=>i===10?t('زوج مكبّرات مكتبية','Desk speaker pair'):[t('سماعات رأس لاسلكية','Wireless headphones'),t('مكبّر محمول','Portable speaker'),t('لوحة مفاتيح','Keyboard'),t('فأرة لاسلكية','Wireless mouse'),t('شاحن بأربعة مخارج','Four-port charger'),t('شاشة مكتبية','Monitor')][devices[i].kind]
const partNames=()=>k.d===7?[t('مؤشر الطاقة','Power indicator'),t('مخارج الشحن','Charging outputs')]:k.d===5?[t('عجلة التمرير','Scroll wheel'),t('منفذ الشحن','Charging port')]:[t('أدوات التحكم','Controls'),t('منفذ الشحن','Charging port'),t('الوسادات','Cushions')].slice(0,D().kind?2:3)
const caps:()=>Record<string,string>=()=>({output:t('شحن أجهزة','Power output'),audio:t('صوت رقمي','Digital audio'),hires:t('صوت عالي الدقة','Hi-res audio'),data:t('نقل بيانات','Data transfer'),charge:t('شحن','Charging')})
function specs(i:number){
 if(screen(i))return displays.frameSpecs(i)
 if(i===2||i===10){
 const duo=i===10
 return [[t('التكوين','Format'),duo?t('زوج مكتبي','Desktop pair'):t('محمول','Portable')],[t('الوزن الإجمالي','Total weight'),grams(devices[i].weight)+t(' جم',' g')],[t('البطارية','Battery'),duo?t('دون بطارية','No battery'):'18 h'],[t('أبعاد الوحدة بالسم','Each unit in cm'),'<bdi dir="ltr">'+sizes[i].join(' × ')+'</bdi>'],[t('القدرة','Power'),duo?'2 × 12 W':'18 W'],[t('المنافذ','Ports'),duo?'USB-C · AUX 3.5 mm · LINK':'USB-C'],[t('التزامن','Pairing'),duo?t('لاسلكي بين الجانبين','Wireless L/R sync'):'—'],[t('سعر المجموعة','Set price'),money(devices[i].price)]]
 }
 const d=devices[i]
 return [[t('الوزن','Weight'),num(grams(d.weight))+t(' جم',' g')],[t('البطارية','Battery'),d.battery===null?t('غير متوفر','Unknown'):num(d.battery)+t(' ساعة',' h')],[t('الأبعاد بالسم','Size in cm'),'<bdi dir="ltr">'+sizes[i].join(' × ')+'</bdi>'],[t('القدرة','Power'),(i===7?45:watts[i])+' W'],[t('المنفذ','Port'),i===7?'4 × USB-C':'USB-C'],[t('الوظائف','Capabilities'),d.ports.map(x=>caps()[x]).join(' / ')],[t('السعر الأساسي','Base price'),money(d.price)]]
}
const thumbnail=(i:number,c=0,p=0)=>i===10?displays.pulseThumb(c):screen(i)?displays.frameThumb({...fresh(),d:i,c}):`<div class="thumb" data-model="${i},${c},${p}"></div>`
// One shared import. A route change can detach the target before it resolves.
type Viewer=typeof import('./viewer')
let view:Viewer|undefined
let loading:Promise<Viewer>|undefined
function withViewer(el:HTMLElement,show:(v:Viewer)=>void){
 if(view){show(view);return}
 loading??=import('./viewer')
 loading.then(v=>{
  view=v
  if(el.isConnected)show(v)
 },()=>{
  loading=undefined
  if(el.isConnected&&el.id==='viewer'){
   el.removeAttribute('aria-busy')
   el.innerHTML=B('retryViewer',t('إعادة المحاولة','Retry'),'outline')
  }
 })
}
function drawThumb(el:HTMLElement){
 const [i,c,p]=el.dataset.model!.split(',').map(Number)
 withViewer(el,v=>v.draw(el,devices[i].kind,c,p,true,i===4,i===6))
}
// Only the product gallery extends below the fold. Keep comparison and print views eager.
const gallery=new IntersectionObserver(entries=>{
 for(const entry of entries){
  if(!entry.isIntersecting||!entry.target.isConnected)continue
  gallery.unobserve(entry.target)
  drawThumb(entry.target as HTMLElement)
 }
},{rootMargin:'240px'})
function thumbs(scope:Element){
 scope.querySelectorAll<HTMLElement>('[data-model]').forEach(el=>{
  if(el.closest('.gallery'))gallery.observe(el)
  else drawThumb(el)
 })
}
function select(i:number){
 if(i===k.d)return
 const next=change(k,i),lost=k.a.filter(x=>!next.a.includes(x))
 if(lost.length){undo=k;notice=lost.map(x=>extras[x].name).join(', ')+t(' — أُزيل لعدم توافقه مع الإصدار الجديد',' removed due to model or function mismatch')}
 const sameSeries=editions.includes(i)&&editions.includes(k.d)
 k=next
 if(!sameSeries)view?.reset()
 displays.face()
}
function replaceCart(p:Purchase|null){
 if(!freshSnapshot())throw Error('Stale cart')
 const next=p?.kind==='kit'?p.kit:null
 const raw=JSON.stringify({v:2,en,k,cart:next,saved,goal})
 if(deskStore.count()||p?.kind==='desk'){
  deskStore.setCart(p?.kind==='desk'?p.desk:null,p?.kind==='desk'?p.owned:[],[key,raw])
 }else store(key,raw)
 cart=next
}
function tryReplace(p:Purchase|null){
 try{replaceCart(p);return true}
 catch{modal(t('تعذر تحديث السلة','Cart update failed'),'<p role="alert">'+t('لم يُعتمد التغيير. راجع التخزين وأعد تحميل الصفحة.','Change not applied. Check storage and reload.')+'</p>');return false}
}
const flowContext=()=>({cart:studio.purchase(cart),orders:studio.historyOrders(),thumbnail,go,render,replace:replaceCart})
function route(){
 flow?.resetView()
 if(dialog.open)dialog.close()
 const recall=history.state?.comparison
 if(recall){diff=recall.diff;if(recall.ids.every((id:number)=>editions.includes(id)))compareIds=recall.ids}
 if(trip)compareIds=trip.restored(compareIds)
 const id=devices.findIndex(x=>x.id===location.pathname.split('/')[2])
 if(path()==='device'&&id>=0)select(id)
 const code=new URLSearchParams(location.search).get('kit')
 if(code)try{const config=JSON.parse(code);if(valid(config)){k=clean(config);goal=null};history.replaceState({},'',location.pathname)}catch{}
 render()
}
function go(url:string){const group=url.startsWith('/compare')?history.state?.group:undefined;history.pushState(url.startsWith('/compare')&&location.pathname==='/compare'&&history.state?.workspace?{workspace:history.state.workspace}:url.startsWith('/compare')&&location.pathname==='/compare'&&history.state?.trip?{trip:{...history.state.trip,ids:compareIds}}:{},'',url);if(group!=null)history.replaceState({...history.state,group},'');window.scrollTo(0,0);route()}
function header(){
 const nav=[['/',t('المعرض','Gallery')],['/device/frame24',t('الشاشات','Monitors')],['/customize',t('التخصيص','Customize')],['/compare',t('المقارنة','Compare')],['/kit',t('الباقة','Kit')],['/desk',t('جهّز مكتبك','Desk')]]
 return `<header><div class="wrap bar">
 ${B('go/','<img class="brandF" alt="" src="/brand/mark.svg" width="36" height="36">FORMA <span>Studio</span>','logo')}
 <nav>${nav.map(([url,name])=>B('go'+url,name,(url.includes('frame')?screen(k.d)&&path()==='device':path()===url.slice(1))?'active':'')).join('')}</nav>
 <div class="actions">${I('search',Search,t('بحث','Search'))}${B('lang',icon(Globe)+t('EN','عربي'))}${B('go/cart',icon(ShoppingBag)+(cart||deskStore.count()?'<sup>'+(cart?.q??deskStore.count())+'</sup>':''),'',t('السلة','Cart'))}</div></div></header>`
}
function viewerHint(v:Viewer|undefined){
 if(!v)return t('جارٍ تحميل العرض…','Loading preview…')
 return v.flat?t('رسم مبسّط · التفاصيل في دليل الأجزاء','Flat view · Details in parts guide'):t('اسحب للتدوير · اضغط الرقم للتقريب','Drag to rotate · Select a number to zoom')
}
function stage(){
 const names=partNames()
 return `<section class="stage">
 <div id="viewer" ${view?'':'aria-busy="true"'} tabindex="0" role="group" aria-label="${D().name} · ${t('استخدم الأسهم للتدوير','Rotate with arrow keys')}">
 ${names.map((n,i)=>B('point'+i,'<svg aria-hidden="true" width="1" height="1"><line/><circle r="4"/></svg><span>0'+(i+1)+'</span>','pin n'+i,n)).join('')}</div>
 <div class="stageHead">${B('parts',icon(List)+t('دليل الأجزاء','Parts guide'),'pill')}
 <span dir="ltr" class="index">${String(k.d+1).padStart(2,'0')} <em>/ ${devices.length}</em></span></div>
 <div class="tools" role="group" aria-label="${t('أدوات العرض','View controls')}">${I('left',ChevronLeft,t('تدوير لليسار','Rotate left'))}${B('angles',icon(Rotate3d)+'360°','',t('زاوية العرض','Viewing angle'))}${I('right',ChevronRight,t('تدوير لليمين','Rotate right'))}<i></i>${B('zoom',icon(ZoomIn)+'<span id="level" aria-live="polite">1×</span>','zoom',t('تبديل التكبير','Toggle zoom'))}${!D().kind?I('explode',Layers,t('تفكيك وتجميع','Explode or assemble'),view?.separated()?'on':''):''}${I('resetView',RotateCcw,t('إعادة الزاوية','Reset view'))}</div>
 <div class="hint">${viewerHint(view)}</div><aside hidden></aside></section>`
}
function options(){
 return `<div class="options">
 ${D().kind?'':`<div class="field">${t('الإصدار','Edition')}</div><div class="choices">${editions.map(i=>B('device'+i,devices[i].name,k.d===i?'sel':'')).join('')}</div>`}
 <div class="field">${t('لون الهيكل','Finish')} <span> / &nbsp; ${finish()[k.c]}</span></div>
 <div class="swatches">${colors.map((c,i)=>B('color'+i,'<i style="background:'+c+'">'+(i===k.c?icon(Check):'')+'</i>',k.c===i?'chosen':'',finish()[i])).join('')}</div>
 ${D().kind?'':`<div class="field">${t('خامة الوسادات','Ear cushions')}</div><div class="choices">${pads().map((v,i)=>B('pad'+i,'<i class="texture t'+i+'"></i>'+v,i===k.p?'sel':'')).join('')}</div>`}
 </div>`
}
function home(){
 const hero=k.d===10?displays.pulseHome(k,options()):screen(k.d)?displays.frameHome(k,options().replace('<div class="options">','').replace(/<\/div>\s*$/,'')):`<div class="studio">${stage()}<section class="panel">
 <div class="line eyebrow"><span>${type(k.d)} · ${t('تجريبي','Demo')}</span>${B('specs',icon(Info)+t('المواصفات','Specs'),'link')}</div>
 <h1 dir="ltr">${D().name}</h1>
 <div class="line pricing"><strong>${money(price(k))}</strong><small>${studio.stockLeft(k)?t('متوفر','In stock')+' · '+studio.stockLeft(k):t('نفد المخزون','Sold out')}</small></div>
 ${k.d===2?B('open10','Pulse Duo · '+t('زوج مكتبي','Desktop pair')+arrow(),'link'):''}${options()}
 ${undo&&editions.includes(k.d)?'<div role="status" class="editionChange">'+notice+B('undo',t('تراجع','Undo'),'link')+'</div>':''}
 <div class="buy">${B(studio.stockLeft(k)?'go/kit':'stock',t('كوّن باقتك','Build your kit')+arrow(),'primary')}${B('go/compare',icon(Columns2)+t('قارن','Compare'),'outline')}</div>
 ${B('box',icon(Box)+t('ماذا في العلبة؟','What’s in the box?'),'more')}</section></div>
 `
 return hero+`<section class="gallery"><div class="line"><h2>${t('استكشف الأجهزة','Explore devices')}</h2><div class="galleryLinks">${displays.discover()}${B('search',icon(SlidersHorizontal)+t('الفئات','Categories'),'link')}</div></div>
 <div class="rail">${[0,1,2,10,3,4,5,6,7,8,9].map(i=>B('open'+i,thumbnail(i,[0,1,2,0,2,2,1,0,0,1,2][i])+'<span><bdi>'+devices[i].name+'</bdi><small>'+type(i)+'</small></span>'+arrow(),i===k.d?'current':'')).join('')}</div></section>`
}
function heading(title:string){return '<div class="heading">'+I('go/',en?ArrowLeft:ArrowRight,t('رجوع للمعرض','Back to gallery'))+'<h1>'+title+'</h1></div>'}
function compare(){
 if(studio.group(k.d)===frames&&workspace?.active())return workspace.page()
 if(history.state?.group==null&&!screen(k.d)&&D().kind&&D().kind!==2&&D().kind!==1)return heading(t('المقارنة','Compare'))+'<p>'+t('لا يوجد إصدار آخر في هذه الفئة.','No other edition in this category.')+'</p>'+B('open0',t('عرض السماعات','See headphones'),'outline')
 const group=studio.group(k.d)
 const ids=group.length===2?group:compareIds
 const arc=group===editions,planning=arc&&trip?.active()
 return (planning?'<div class="tripHead"><h1>'+t('مدة الاستماع','Listening time')+'</h1>'+B('go/compare',t('المواصفات','Specifications'),'outline')+'</div>':heading(t('مقارنة الإصدارات','Compare editions')))+`<div class="compareTools"><div class="choices">${group.length===2?group.map(i=>B('open'+i,devices[i].name)).join(''):group.map(i=>B('pick'+i,(ids.includes(i)?icon(Check):icon(Plus))+devices[i].name,ids.includes(i)?'sel':'')).join('')}</div>
 <div class="compareModes">${group===frames?B('go/compare?view=workspace',t('مساحة العمل','Workspace size'),'primary'):''}${arc&&!planning?B('go/compare?view=trip',t('خطّط للاستماع','Plan listening'),'primary'):''}
 ${planning?'':B('diff',(diff?icon(Check):icon(Columns2))+t('الاختلافات فقط','Differences only'),'outline '+(diff?'sel':''))}</div></div>`+(planning?trip!.page(ids,thumbnail):`
 <div class="tableWrap"><table class="triple"><thead><tr><th>${t('الخاصية','Feature')}</th>${ids.map(i=>'<th>'+thumbnail(i,group.indexOf(i))+'<bdi>'+devices[i].name+'</bdi></th>').join('')}</tr></thead><tbody>
 ${specs(ids[0]).map(([label],i)=>{const values=ids.map(d=>specs(d)[i][1]);return diff&&new Set(values).size===1?'':'<tr><th>'+(label==='Capabilities'?'Supports':label)+'</th>'+values.map(v=>'<td>'+v+'</td>').join('')+'</tr>'}).join('')}
 <tr><th></th>${ids.map(i=>'<td>'+B('open'+i,t('تخصيص','Customize'),'outline')+B('kit'+i,t('كوّن باقة','Build kit'),'primary')+'</td>').join('')}</tr></tbody></table></div>`)
}
const reason=(i:number)=>({included:t('مضمّن في العلبة','Included'),model:t('لا يناسب هذا الطراز','Model mismatch'),plug:t('الموصل مختلف','Connector mismatch'),unknown:t('معلومات الوظيفة ناقصة','Function unknown'),function:t('المنفذ لا يدعم ','Port does not support ')+caps()[extras[i].cap!]?.toLowerCase(),ok:t('متوافق','Compatible')})[check(k.d,i)]
function switchInfo(previous:Kit){
 const lost=previous.a.filter(i=>!k.a.includes(i))
 const names=lost.map(i=>'<li><bdi>'+extras[i].name+'</bdi> · '+reason(i)+'</li>').join('')
 return '<section class="switchInfo"><div role="status"><strong>'+t('تغيّر الجهاز من ','Changed from ')+'<bdi>'+devices[previous.d].name+'</bdi>'+t(' إلى ',' to ')+'<bdi>'+D().name+'</bdi></strong>'+
 '<div>'+t('الإجمالي السابق ','Previous total ')+money(total(previous))+' · '+t('الآن ','Now ')+money(total(k))+'</div>'+
 (lost.length?'<div>'+t('أُزيل من الباقة','Removed from kit')+'</div><ul>'+names+'</ul>':'')+
 '</div>'+B('undo',icon(RotateCcw)+t('تراجع','Undo'),'outline')+'</section>'
}
function explainAccessory(i:number){
 const x=extras[i],status=check(k.d,i)
 const supported=D().ports.map(v=>caps()[v]??v).join(en?', ':'، ')
 const note=status==='included'?t('هذا الكابل ضمن العلبة، ولا تُضاف تكلفته.','This cable comes in the box at no extra cost.'):
 status==='model'&&x.models?t('يلائم ','Fits ')+x.models.map(d=>devices[d].name).join(' / '):
 status==='unknown'?t('لا تتوفر مواصفات كافية لتأكيد التوافق.','There is not enough information to confirm compatibility.'):
 t('يدعم الجهاز ','Device supports ')+supported
 modal(x.name,'<section class="rejection"><div>'+illustrations!.illustration(i)+'<div><bdi>'+D().name+'</bdi><strong>'+reason(i)+'</strong></div></div><p>'+note+'</p><p>'+t('لم يتغيّر إجمالي الباقة','Kit total unchanged')+' · '+money(total(k))+'</p>'+
 B('showCompatible',t('عرض الملحقات المتوافقة','Show compatible accessories'),'primary')+'</section>')
}
function accessory(i:number){
 const x=extras[i],ok=check(k.d,i)==='ok',chosen=k.a.includes(i)
 return B('add'+i,illustrations!.illustration(i)+'<span><bdi>'+x.name+'</bdi><small>'+[x.plug,x.cap&&caps()[x.cap],reason(i)].filter(Boolean).join(' · ')+'</small></span>'+(i===2?'':money(x.price))+icon(chosen?Check:ok?Plus:Info),'extra '+(chosen?'sel':''))
}
function summary(v:Kit){
 const left=studio.stockLeft(v)
 return `<section class="summary">${screen(v.d)?displays.frameThumb(v):thumbnail(v.d,v.c,v.p)}<h2>${devices[v.d].name}</h2>
 <p>${finish()[v.c]} ${devices[v.d].kind?'':' / '+pads()[v.p]}</p>
 <div class="line">${v.d===10?t('الزوج','Pair'):t('الجهاز','Device')}${money(price(v))}</div>
 ${v.a.map(i=>'<div class="line">'+extras[i].name+money(extras[i].price)+'</div>').join('')}
 <div class="line">${v.d===10?t('عدد الأزواج','Pairs'):t('الكمية','Quantity')}<div class="qty">${I('minus',Minus,t('تقليل','Decrease'))}<output aria-label="${t('الكمية','Quantity')}">${v.q}</output>${I('plus',Plus,t('زيادة','Increase'))}</div></div>
 <div class="line stockLine ${v.q>left?'blocked':''}">${t('المتاح بعد طلباتك','Available after orders')}<bdi>${left}</bdi>${path()==='cart'&&v.q>left?'<button class="link" data-flow="review">'+t('مراجعة التوفر','Review stock')+'</button>':''}</div>
 <div class="line sum">${t('الإجمالي','Total')}${money(total(v))}</div></section>`
}
const useNames=()=>[t('عمل','Work'),t('سفر','Travel'),t('موسيقى','Music')]
let draft:Goal={use:'travel',limit:900},alias=''
const read=(id:string)=>(document.getElementById(id) as HTMLInputElement)?.value.trim()||''
function advisor(){
 modal(t('مساعد الباقة','Kit assistant'),`<form id="advisor"><label>${t('الاستخدام','Use case')}<select id="use">${uses.map((u,i)=>'<option value="'+u+'" '+(draft.use===u?'selected':'')+'>'+useNames()[i]+'</option>').join('')}</select></label>
 <label>${t('الميزانية بالريال','Budget in SAR')}<input id="limit" inputmode="numeric" value="${draft.limit}"></label>
 ${B('recommend',t('اعرض الاقتراح','Find a kit'),'primary')}<div role="status" id="offer"></div></form>`)
}
function offer(){
 const node=document.getElementById('offer')!
 const limit=Number(read('limit').replace(/[٠-٩]/g,d=>String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))))
 const use=read('use') as Goal['use']
 if(!goalValid({use,limit})){node.textContent=t('أدخل عددًا صحيحًا من 1 إلى 99,999','Use a whole number from 1 to 99,999');return}
 draft={use,limit}
 const {best,over}=suggest(draft)
 const why=[
 t('لوحة للعمل المكتبي تدعم نقل البيانات.','A keyboard with data support for desk work.'),
 t('أخف سماعة في المعرض بوزن 178 جم.','Our lightest headphones at 178 g.'),
 best.d===2?t('مكبّر للاستماع اللاسلكي بسعر أقل من السماعات.','A wireless speaker costs less than the headphones.'):best.d===1?t('يدعم صوتًا عالي الدقة مع كابل الاستوديو.','Hi-res audio with the studio cable.'):t('سماعة تدعم الصوت الرقمي.','Headphones with digital audio.')
 ][uses.indexOf(use)]
 node.innerHTML='<div class="line">'+thumbnail(best.d)+'<bdi>'+[devices[best.d].name,...best.a.map(i=>extras[i].name)].join(' + ')+'</bdi>'+money(total(best))+'</div><p>'+why+' '+(best.a.length?t('الملحق متوافق ومحتسب في الإجمالي.','Compatible accessory included in total.'):t('مع كابل الشحن المضمّن فقط.','Only the bundled charging cable.'))+'</p>'+
 (over?'<p class="alert">'+t('لا توجد باقة لهذا الاستخدام ضمن الميزانية. ارفع الحد بمقدار ','No kit fits this use. Increase your limit by ')+money(over)+'</p>'+B('raise',t('رفع الميزانية إلى ','Raise budget to ')+money(total(best)),'outline'):B('apply',t('اعتماد الباقة · المتبقي ','Use kit · Remaining ')+money(limit-total(best)),'primary'))
 thumbs(node)
}
function library(){
 modal(t('باقاتي','Saved kits'),saved.length?saved.map((v,i)=>'<div class="stored">'+B('load:'+i,'<span><bdi>'+safe(v.name)+'</bdi><small>'+devices[v.kit.d].name+' · '+money(total(v.kit))+'</small></span>'+arrow(),'extra')+I('erase:'+i,X,t('حذف','Delete'))+'</div>').join(''):'<p>'+t('لا توجد باقات مسماة بعد.','No named kits yet.')+'</p>')
}
function nameKit(){
 modal(t('حفظ باقة باسم','Save named kit'),'<form id="naming"><label>'+t('اسم الباقة','Kit name')+'<input id="alias" aria-describedby="nameStatus" maxlength="36" value="'+safe(alias)+'"></label><div id="nameStatus" role="status"></div>'+B('store',t('حفظ محليًا','Save locally'),'primary')+'</form>')
 dialog.querySelector('input')?.select()
}
function commitName(replace=false){
 const name=read('alias')
 if(!name){
 const field=dialog.querySelector<HTMLInputElement>('#alias')!
 field.setAttribute('aria-invalid','true')
 dialog.querySelector('#nameStatus')!.textContent=t('اكتب اسمًا للباقة. لا تكفي المسافات وحدها.','Enter a kit name. Spaces alone are not enough.')
 field.focus();return
 }
 const i=saved.findIndex(v=>v.name===name)
 if(i>=0&&!replace){
 dialog.querySelector('[role=status]')!.innerHTML='<p>'+t('الاسم موجود. غيّر الاسم لحفظ نسخة أو أكّد التحديث.','Name in use. Change the name for a copy or confirm update.')+'</p>'+B('replace',t('تحديث الباقة','Update kit'),'outline')
 return
 }
 alias=name
 const v={name,kit:structuredClone(k),goal}
 if(i>=0)saved[i]=v;else saved.push(v)
 dialog.close();notice=t('حُفظت الباقة · ','Saved · ')+safe(name);render()
}
function kit(){
 const sorted=extras.map((_,i)=>i).sort((a,b)=>Number(check(k.d,b)==='ok')-Number(check(k.d,a)==='ok'))
 const over=goal&&total(k)>goal.limit
 return heading(t('كوّن باقتك','Build your kit'))+`<div class="kitActions">${B('advisor',icon(SlidersHorizontal)+t('مساعد الباقة','Kit assistant'),'outline')}${B('library',icon(Box)+t('باقاتي','Saved kits')+' ('+saved.length+')','outline')}</div>
 <div class="split kit"><section>
 <div class="line"><h2>${D().name}</h2>${B('go/customize',t('تعديل الخامة واللون','Edit materials'),'link')}</div>
 <div class="choices models">${devices.map((d,i)=>B('device'+i,d.name,k.d===i?'sel':'')).join('')}</div>
 ${undo?switchInfo(undo):''}
 <div class="line"><h2>${t('الملحقات','Accessories')}</h2>${B('compatible',compatible?icon(Check)+t('عرض الكل','Show all'):icon(SlidersHorizontal)+t('المتوافق فقط','Compatible only'),'link')}</div>
 <div class="items">${sorted.filter(i=>!compatible||check(k.d,i)==='ok').map(accessory).join('')||'<p>'+t('لا توجد إضافات متوافقة. كابل الشحن في العلبة.','No compatible add-ons. Charging cable in the box.')+'</p>'}</div>
 </section><div class="receipt">${summary(k)}
 <div class="dock"><div class="dockTotal"><span>${t('الإجمالي','Total')}</span><strong>${money(total(k))}</strong></div>
 ${B(studio.stockLeft(k)?'save':'stock',studio.stockLeft(k)?t('حفظ في السلة','Save to cart'):t('نفد المخزون','Sold out'),'primary')}
 ${B(studio.stockLeft(k)?'name':'stock',t('حفظ باسم','Save as'),'outline')}
 ${goal?'<div class="budget '+(over?'alert':'')+'">'+(over?t('تجاوز الميزانية بمقدار ','Over by ')+money(total(k)-goal.limit):t('ضمن الميزانية ','Within ')+money(goal.limit))+B('advisor',t('اقتراح','Review'),'link')+I('cancelGoal',X,t('إزالة الميزانية','Remove budget'))+'</div>':''}</div>
 ${screen(k.d)?'<button class="more" data-d="framePreview">'+t('معاينة مكتب بالشاشة','Preview monitor desk')+'</button>':''}<button class="more" data-d="import">${icon(Plus)}${k.d===10?t('أضف الزوج إلى مكتبك','Add pair to desk'):t('أضف وحدة إلى مكتبك','Add one to your desk')}</button>${B('share',icon(Share2)+t('مشاركة التكوين','Share configuration'),'more')}</div></div>`
}
// A budget message or expanded warning can change the fixed bar's height.
const dockSelector='.kit .dock,.deskDock,.planner.result .sum'
let fixedBar:HTMLElement|null=null
function revealFocus(){
 const el=document.activeElement
 if(!(el instanceof HTMLElement)||!fixedBar||!app.contains(el)||fixedBar.contains(el))return
 const rect=el.getBoundingClientRect(),bar=fixedBar.getBoundingClientRect()
 if(rect.bottom>bar.top-12&&rect.top<innerHeight&&rect.bottom>0){
 const shift=Math.min(rect.top-10,rect.bottom-bar.top+12)
 if(shift>0)window.scrollBy(0,Math.ceil(shift))
 }
}
function measureBar(){
 const height=fixedBar&&getComputedStyle(fixedBar).position==='fixed'?fixedBar.offsetHeight:0
 document.documentElement.style.setProperty('--fixed-bar',height+'px')
 if(height)revealFocus()
}
const barObserver=new ResizeObserver(measureBar)
app.addEventListener('focusin',()=>{
 if(fixedBar&&getComputedStyle(fixedBar).position==='fixed')requestAnimationFrame(revealFocus)
})
type DeskTools=typeof import('./desk-tools')
let tools:DeskTools|undefined
let flow:typeof import('./flow')|undefined
let basket:typeof import('./cart')|undefined
let request=0
function withDeskTools(run:(modules:DeskTools)=>void){
 if(tools){run(tools);return}
 loadTools(import('./desk-tools'),module=>{tools=module;run(module)})
}
function loadTools<T>(pending:Promise<T>,run:(modules:T)=>void){
 const id=++request
 app.setAttribute('aria-busy','true')
 pending.then(modules=>{
  if(id!==request)return
  app.removeAttribute('aria-busy')
  run(modules)
 },()=>{
  if(id!==request)return
  app.removeAttribute('aria-busy')
  modal(t('تعذّر تحميل الأدوات','Could not load tools'),B('reloadTools',t('إعادة المحاولة','Retry'),'primary'))
 })
}
function render(){
 // Ignore a late import if the user has already left the destination.
 ++request
 app.removeAttribute('aria-busy')
 const page=path()
 if(page==='desk-sessions'&&!sessions)return loadTools(import('./sessions-ui'),m=>{sessions=m;render()})
 if(page==='energy'&&!energy)return loadTools(import('./energy-ui'),m=>{energy=m;render()})
 if(page==='kit'&&!illustrations)return loadTools(import('./accessories'),m=>{illustrations=m;render()})
 if(page==='compare'){
  const mode=new URLSearchParams(location.search).get('view')
  if(mode==='workspace'&&!workspace)return loadTools(import('./workspace-ui'),module=>{workspace=module;render()})
  if(mode==='trip'&&!trip)return loadTools(import('./trip'),module=>{
   trip=module
   compareIds=trip.restored(compareIds)
   render()
  })
 }
 const needsFlow=location.pathname.startsWith('/setup/')||location.pathname==='/readiness'||location.pathname==='/cart/reconcile'
 // Only a desk receipt needs the planner. Empty and kit carts are independent.
 const isCart=page==='cart'&&!needsFlow
 const deskCart=isCart&&deskStore.count()>0
 if(needsFlow&&!flow)return loadTools(import('./flow'),module=>{tools=flow=module;render()})
 if((page==='desk'||deskCart)&&!tools)return withDeskTools(render)
 if(isCart&&!deskCart&&!basket)return loadTools(import('./cart'),module=>{basket=module;render()})
 const current=document.activeElement as HTMLElement|null
 const old=current?.dataset.a
 const action=current?.dataset.d
 const selector=action?'[data-d="'+CSS.escape(action)+'"]':''
 const index=action&&current?Array.from(app.querySelectorAll(selector)).indexOf(current):-1
 gallery.disconnect()
 view?.stop();save();document.documentElement.lang=en?'en':'ar';document.documentElement.dir=en?'ltr':'rtl'
 function cartPage(){
  const actions=studio.controls('cart',cart,k.d)
  return deskCart?tools!.planner.receipt()+actions:basket!.basket(cart,actions,{heading,summary,icon,B,printIcon:icon(Printer)})
 }
 app.innerHTML=header()+'<main class="wrap">'+studio.recovery()+(!storage&&freshSnapshot()?t('التخزين غير متاح','Storage unavailable'):'')+(notice&&!(undo&&(page==='kit'||(editions.includes(k.d)&&['','customize','device'].includes(page))))?'<div class="banner" role="status">'+notice+(undo?B('undo',t('تراجع','Undo'),'link'):'')+'</div>':'')+(page==='desk-sessions'?sessions!.page(deskStore.desk):page==='energy'?energy!.page(deskStore.desk):needsFlow?flow!.page(flowContext()):page==='desk'?tools!.planner.page():page==='compare'?compare():page==='kit'?kit():page==='cart'?cartPage():home())+(needsFlow||isCart?'':studio.controls(page,cart,k.d))+'</main><footer class="wrap line">'+t('نموذج تجريبي · جميع الأجهزة والأسعار والمواصفات افتراضية','Demo · Concept devices, prices and specifications')+B('clear',t('إعادة الضبط','Reset demo'))+'</footer>'
 const el=document.getElementById('viewer')
 if(el)withViewer(el,v=>{
  el.removeAttribute('aria-busy')
  el.parentElement!.querySelector('.hint')!.textContent=viewerHint(v)
  v.draw(el,D().kind,k.c,k.p,false,k.d===4,k.d===6)
  if(v.selected()>=0)part(v.selected(),false)
 })
 app.querySelectorAll('button:is(.choices *, .swatches *, .extra)').forEach(b=>b.setAttribute('aria-pressed',String(b.matches('.sel,.chosen'))))
 if(page==='desk-sessions')sessions!.bind(deskStore.desk)
 if(page==='energy')energy!.bind(deskStore.desk)
 displays.bindFrame(render);thumbs(app);trip?.bind(compareIds);workspace?.bind();if(page==='desk')tools!.planner.bind(render)
 barObserver.disconnect()
 fixedBar=app.querySelector<HTMLElement>(dockSelector)
 if(fixedBar)barObserver.observe(fixedBar)
 measureBar()
 app.querySelector('nav .active')?.setAttribute('aria-current','page')
 app.querySelectorAll('.deskRow[data-d],#surface [data-piece]').forEach(el=>el.setAttribute('aria-pressed',String(el.matches('.current,.picked'))))
 if(old)app.querySelector<HTMLElement>('[data-a="'+CSS.escape(old)+'"]')?.focus({preventScroll:true})
 else if(index>=0)app.querySelectorAll<HTMLElement>(selector)[index]?.focus({preventScroll:true})
}

function modal(title:string,content:string){
 dialog.innerHTML='<div class="line"><h2 id="dialogTitle">'+title+'</h2>'+I('close',X,t('إغلاق','Close'))+'</div>'+content
 dialog.setAttribute('aria-labelledby','dialogTitle')
 if(!dialog.open)dialog.showModal()
}
function search(){
 modal(t('المعرض','Gallery'),'<input type="search" placeholder="'+t('ابحث باسم أو ميزة أو منفذ','Search device, feature or port')+'"><div class="filters">'+[t('الكل','All'),t('الصوت','Audio'),t('طرفيات','Peripherals'),t('ملحقات','Accessories'),t('شاشات','Displays')].map((v,i)=>B('filter'+i,v,i===filter+1?'sel':'')).join('')+'</div><div id="results"></div>')
 const input=dialog.querySelector('input')!
 input.focus()
 const update=()=>{
 const q=input.value.toLowerCase().trim()
 dialog.querySelector('#results')!.innerHTML=(devices.map((d,i)=>(filter===-1||filter===(screen(i)?3:d.kind>=2?1:0))&&(d.name+type(i)+specs(i).flat().join(' ')).toLowerCase().includes(q)?B('open'+i,d.name+arrow(),'extra'):'').join('')+
 extras.map((x,i)=>(filter===-1||filter===2)&&(x.name+x.plug+caps()[x.cap!]+[t('كابل','Cable'),t('كابل','Cable'),t('كابل','Cable'),t('حافظة','Case'),t('وسادات','Pads'),t('كابل','Cable'),t('كابل','Cable'),t('كابل','Cable'),t('قبضة','Grip'),t('حافظة','Sleeve'),t('حامل','Stand')][i]).toLowerCase().includes(q)?B('extra'+i,x.name+arrow(),'extra'):'').join(''))||'<p>'+t('لا توجد نتائج','No results')+'</p>'
 }
 input.oninput=update;update()
}
function part(i:number,focus=true){
 view?.target(i)
 const aside=app.querySelector('aside')!
 aside.hidden=false
 aside.innerHTML='<div class="line"><b>0'+(i+1)+' · '+partNames()[i]+'</b>'+I('hide',X,t('إغلاق','Close'))+'</div>'+
 [k.d===5?t('حرّك العجلة للتمرير واضغط للنقر الأوسط.','Scroll or press for middle click.'):k.d===7?t('يعرض حالة إمداد الطاقة.','Indicates power status.'):D().kind===2?t('مفاتيح التحكم في الصوت أعلى اللوحة','Media keys on the top row'):t('اضغط لضبط الصوت أو إيقاف التشغيل مؤقتًا.','Press to change volume or pause playback.'),(k.d===7?'<bdi>4 × USB-C · 45 W</bdi> · ':'<bdi>USB-C</bdi> · ')+D().ports.map(x=>caps()[x]).join(' / '),t('وسادات قابلة للفصل والتبديل.','Detachable, replaceable cushions.')][i]
 if(focus)aside.querySelector('button')?.focus({preventScroll:true})
}
function handle(a:string,btn:HTMLElement){
 const n=Number(a.match(/\d+$/)?.[0]),action=a.replace(/\d+$/,'')
 if(a==='retryViewer'||a==='reloadTools'){location.reload();return}
 if(!view&&['resetView','left','right','zoom','angle','hide','explode','point'].includes(action)){
  withViewer(btn,()=>handle(a,btn))
  return
 }
 if(a==='tripReset'){trip?.reset(compareIds);return}
 if(action==='peek'&&editions.includes(n)){
 modal(devices[n].name,thumbnail(n,editions.indexOf(n))+'<p>'+t('للاطلاع فقط. تبقى باقتك دون تغيير.','Preview only. Your kit stays unchanged.')+'</p>'+specs(n).map(([label,v])=>'<div class="peekLine"><strong>'+label+'</strong><span>'+v+'</span></div>').join(''))
 thumbs(dialog);return
 }
 if(a==='recommend'){offer();return}
 if(a==='store'||a==='replace'){commitName(a==='replace');return}
 if(dialog.open)dialog.close()
 if(a.startsWith('load:')){const v=saved[Number(a.split(':')[1])];k=structuredClone(v.kit);alias=v.name;goal=v.goal;view?.reset();notice='';undo=null;go('/kit');return}
 if(a.startsWith('erase:')){modal(t('حذف هذه الباقة؟','Delete this kit?'),B('delete:'+a.split(':')[1],t('حذف','Delete'),'outline'));return}
 if(a.startsWith('delete:')){saved.splice(Number(a.split(':')[1]),1);render();library();return}
 if(studio.action(action,n,{modal,render,cart,audit:tools?.planner.audit,workspace,trip,d:k.d,arc:arcSelection(),clearCart:()=>replaceCart(null)}))return
 if(a==='close')return
 if(a==='lang'){en=!en;render();return}
 if(a==='undo'&&undo){
 displays.face();k=undo;undo=null;notice=''
 if(path()==='device')history.replaceState({},'','/device/'+D().id)
 render()
 app.querySelector<HTMLButtonElement>('.models .sel,.panel .choices [data-a^=device].sel')?.focus({preventScroll:true})
 return
 }
 if(action==='device'&&n===k.d)return
 if(action==='add'&&check(k.d,n)!=='ok'){explainAccessory(n);return}
 if(a==='compatible'||a==='showCompatible'){
 compatible=a==='showCompatible'||!compatible
 render()
 const filter=app.querySelector<HTMLButtonElement>('[data-a="compatible"]')
 filter?.focus({preventScroll:true})
 filter?.scrollIntoView({block:a==='showCompatible'?'center':'nearest'})
 return
 }
 if(!['resetView','left','right','zoom','angle','angles','hide','point','parts','explode','specs','box'].includes(action)){
 notice='';undo=null
 }
 if((a==='save'||a==='name')&&goal&&total(k)>goal.limit){
 modal(t('تجاوز الميزانية','Over budget'),'<p>'+t('تزيد الباقة عن الحد بمقدار ','Your kit exceeds the limit by ')+money(total(k)-goal.limit)+'</p>'+B('advisor',t('مراجعة الاقتراح','Review suggestion'),'primary')+B(a==='save'?'saveAnyway':'nameAnyway',t('متابعة رغم التجاوز','Continue over budget'),'more'));return}
 if(a.startsWith('go')){if(a.includes('frame'))displays.face();go(a.slice(2));return}
 if(view&&['resetView','left','right','zoom','angle','hide'].includes(action)){
 const aside=app.querySelector('aside')!
 aside.hidden=true
 if(a==='left'||a==='right')view.move(a==='left'?-.35:.35)
 else if(a==='zoom')view.magnify()
 else if(a==='hide'){view.target(-1);document.getElementById('viewer')?.focus()}
 else{view.reset();app.querySelector('[data-a=explode]')?.classList.remove('on');if(action==='angle')view.move([.71,-.86,Math.PI][n])}
 return
 }
 switch(action){
 case 'library':library();return

 case 'advisor':draft=goal??draft;advisor();return
 case 'raise':draft={...draft,limit:total(suggest(draft).best)};advisor();offer();return
 case 'apply':k=suggest(draft).best;goal=draft;alias='';view?.reset();compatible=false;window.scrollTo(0,0);break
 case 'cancelGoal':goal=null;break
 case 'nameAnyway':case 'name':nameKit();return
 case 'search':filter=-1;search();return
 case 'filter':filter=n-1;search();return
 case 'explode':btn.classList.toggle('on');view?.explode(btn.classList.contains('on'));return
 case 'angles':modal(t('زاوية العرض','Viewing angle'),[t('أمام','Front'),t('جانب','Side'),t('خلف','Rear')].map((l,i)=>B('angle'+i,l,'extra')).join(''));return
 case 'parts':modal(t('دليل الأجزاء','Parts guide'),partNames().map((v,i)=>B('point'+i,'0'+(i+1)+' · '+v+arrow(),'extra')).join(''));return
 case 'point':part(n);return
 case 'specs':modal(D().name,specs(k.d).map(([x,y])=>'<p class="line">'+x+'<bdi>'+y+'</bdi></p>').join(''));return
 case 'box':modal(t('ماذا في العلبة؟','In the box'),'<p>'+D().name+'</p>'+(screen(k.d)?'<p>'+t('قاعدة قياسية · كابل HDMI · سلك كهرباء','Standard base · HDMI cable · AC cord')+'</p>':k.d===10?'<p>'+t('مكبّران يسار ويمين · كابلان USB-C بطول 180 سم لكل منهما','Left and right speakers · Two 180 cm USB-C cables')+'</p>':k.d===7?'<p>'+t('سلك التغذية','Power cord')+'</p>':'<p>Link Power · USB-C</p>'));return
 case 'open':displays.face();select(n);go('/device/'+D().id);return
 case 'kit':select(n);go('/kit');return
 case 'front':case 'back':displays.face(a==='back');break
 case 'detail':displays.magnify();break
 case 'previewFrame':modal(t('معاينة الاستبدال','Preview replacement'),displays.swapInfo(k,n));return
 case 'ports':modal(t('المنافذ الخلفية','Rear connections'),'<p>'+displays.frameSpecs(k.d)[5][1]+'</p><p>'+t('مدخل AC مستقل للكهرباء. ينقل HDMI وDisplayPort الصورة.','Separate AC power input. HDMI and DisplayPort carry video.')+'</p>');return
 case 'standard':case 'lift':k.a=a==='lift'?[lift]:[];break
 case 'device':{const old=k;select(n);if(old.d!==n&&path()==='kit')undo=old;else if(screen(old.d)&&screen(n)&&old.d!==n){undo=old;notice=t('تم تغيير الشاشة','Monitor changed')}}
 if(path()==='device')history.replaceState({},'','/device/'+D().id);break
 case 'color':k.c=n;break
 case 'pad':k.p=n;break
 case 'pick':
 if(compareIds.includes(n)&&compareIds.length===2)notice=t('اختر إصدارين على الأقل.','Select at least two editions.')
 else compareIds=editions.filter(i=>i===n?!compareIds.includes(i):compareIds.includes(i))
 break
 case 'diff':diff=!diff;break
 case 'stock':modal(t('نفد المخزون','Sold out'),B('go/customize',t('اختر لونًا آخر','Choose another finish'),'outline'));return
 case 'extra':{
 const show=()=>{go('/kit');modal(extras[n].name,accessory(n))}
 if(illustrations)show()
 else loadTools(import('./accessories'),m=>{illustrations=m;show()})
 return
 }
 case 'add':

 k.a=k.a.includes(n)?k.a.filter(i=>i!==n):[...k.a,n];break
 case 'minus':case 'plus':{
 const v=path()==='cart'?cart!:k
 if(a==='plus'&&v.q>=studio.stockLeft(v)){notice=t('الكمية المتاحة ','Available quantity ')+studio.stockLeft(v);break}
 v.q=Math.max(1,v.q+(a==='plus'?1:-1));break}
 case 'saveAnyway':case 'save':if(k.q>studio.stockLeft(k)){notice=t('خفّض الكمية إلى ','Reduce quantity to ')+studio.stockLeft(k);break}if(cart||deskStore.count()){modal(t('استبدال الباقة المحفوظة؟','Replace saved kit?'),B('confirm',t('حفظ','Save'),'primary'));return}
 case 'confirm':if(tryReplace({kind:'kit',kit:structuredClone(k)}))go('/cart');return
 case 'edit':alias='';if(cart)k=structuredClone(cart);go('/kit');return
 case 'remove':if(!tryReplace(null))return;render();app.querySelector<HTMLButtonElement>('.emptyCart button')?.focus();return
 case 'print':window.print();return
 case 'download':if(cart)basket!.download(cart,{finish,pads,specs,money});return
 case 'share':modal(t('رابط الباقة','Kit link'),'<input readonly dir="ltr" value="'+location.origin+'/kit?kit='+encodeURIComponent(JSON.stringify(k))+'">');dialog.querySelector('input')?.select();return
 case 'clear':modal(t('مسح التخصيص والسلة والباقات والمكاتب؟','Reset configuration, cart, kits and desks?'),B('wipe',t('تأكيد','Confirm'),'primary'));return
 case 'wipe':withDeskTools(({planner})=>{studio.clear();planner.reset();alias='';draft={use:'travel',limit:900};saved=[];goal=null;compatible=false;compareIds=[...editions];k=fresh();cart=null;diff=false;view?.reset();go('/')});return
 }
 render()
 if(action==='device')app.querySelector('.switchInfo')?.scrollIntoView({block:'nearest'})
}
dialog.oninput=()=>{dialog.querySelector('#alias')?.removeAttribute('aria-invalid');const node=document.querySelector('#offer,#naming [role=status]');if(node)node.innerHTML=''}
dialog.onsubmit=e=>{e.preventDefault();if(document.getElementById('advisor'))offer();else commitName()}
document.onclick=e=>{
 if(studio.interrupted()&&!(e.target as Element).closest('[data-a=resume],[data-a=refresh],[data-a=lang],[data-a=close]')){e.preventDefault();return}
 const task=(e.target as Element).closest<HTMLElement>('[data-flow]')
 if(task){
  e.preventDefault()
  const action=task.dataset.flow!
  if(action==='ready')go('/readiness')
  else if(action==='review')go('/cart/reconcile')
  else flow?.handle(action,flowContext())
  return
 }
 const deskButton=(e.target as Element).closest<HTMLElement>('[data-d]')
 if(deskButton){e.preventDefault();withDeskTools(({planner})=>planner.command(deskButton.dataset.d!,{render,go,modal,kit:k,hasCart:!!cart,replace:tryReplace}));return}
 const btn=(e.target as Element).closest<HTMLElement>('[data-a]');if(btn){e.preventDefault();handle(btn.dataset.a!,btn)}}
window.onpopstate=route
route()
mountCloud({
 capture:()=>studio.capture(en,k,goal,saved,cart,arcSelection()),
 restore:state=>studio.replace(state),
 reset:()=>studio.replace(),
 summary:studio.summary
})
