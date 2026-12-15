import {partName} from './desk.ts'
import {difference} from './desk-diff.ts'
import {screen} from './domain.ts'
import type {Plan,Desk} from './desk.ts'
import './desk-compare.css'
export const comparing=()=>new URLSearchParams(location.search).get('view')==='compare'
export const choice={pair:[0,1],side:1,single:false}
export function comparePage(saved:Plan[],ui:{
 t:(a:string,b:string)=>string,b:(a:string,text:string,c?:string)=>string,
 money:(n:number)=>string,esc:(s:string)=>string,size:(x:number,y:number)=>string,
 board:(s:Desk,read:boolean,scope:string)=>string,issues:(s:Desk)=>string,summary:(s:Desk)=>string
}){
 const {t,b,money,esc,size,board,issues,summary}=ui
 const head='<div class="deskHead line"><h1>'+t('مقارنة مكتبين','Compare desks')+'</h1>'+b('backDesk',t('العودة للمخطط','Back to planner'),'outline')+'</div>'
 if(saved.length<2)return '<section class="duo">'+head+'<div class="needPair"><h2>'+t('احفظ مكتبين للمقارنة','Save two desks to compare')+'</h2><p>'+t('احفظ التخطيط، ثم غيّر الترتيب أو أضف جهازًا واحفظ باسم آخر.','Save your layout, change the arrangement or add a device, then save with a different name.')+'</p>'+b('saveNext',t('تسمية التخطيط الحالي','Name current layout'),'primary')+'</div></section>'
 if(choice.pair.some(i=>!saved[i])||choice.pair[0]===choice.pair[1])choice.pair=[0,1]
 const {pair,side,single}=choice,plans=pair.map(i=>saved[i]),diff=difference(plans[0].desk,plans[1].desk)
 const v=[diff.from,diff.to],letter=['A','B'],names=plans.map(p=>'<bdi>'+esc(p.name)+'</bdi>')
 const signed=(n:number)=>'<bdi dir="ltr">'+(n>0?'+':'')+n.toLocaleString('en-US')+'</bdi>'
 const cm=t(' سم',' cm'),field=(label:string,d:string)=>'<div><small>'+label+'</small><strong>'+d+'</strong></div>'
 const items=(label:string,list:string[])=>'<div><strong>'+label+' · '+list.length+'</strong><span>'+(list.map(x=>'<bdi>'+x+'</bdi>').join(' / ')||'—')+'</span></div>'
 const view=(p:Plan,i:number)=>{
 const s=p.desk
 return `<article class="optionDesk ${side===i?'chosen':''}">
 <div class="pairName"><b>${letter[i]}</b><select data-side="${i}" aria-label="${t('المكتب','Desk')+' '+letter[i]}">${saved.map((plan,j)=>'<option value="'+j+'" '+(pair[i]===j?'selected':pair[1-i]===j?'disabled':'')+'>'+esc(plan.name)+'</option>').join('')}</select><strong>${money(v[i].price)}</strong></div>
 <div class="plane"><div style="aspect-ratio:${diff.width}/${diff.depth};width:min(100%,${diff.width*38/diff.depth}vh)"><div style="width:${100*s.w/diff.width}%">${board(s,true,'desk'+letter[i])}</div></div></div>
 <div class="pairFoot"><span>${size(s.w,s.h)}</span><span>${t('متاح','Free')} ${v[i].free}${cm}²</span><span class="${!v[i].ok||v[i].targets.size?'trouble':''}">${!v[i].ok?t('تعارض','Conflict'):v[i].targets.size?t('تنبيه','Warning'):t('متوافق','Fits')}</span></div></article>`
 }
 const wires=[...new Set(v.flatMap(x=>x.lines.map(r=>r.d)))].map(d=>'<div><bdi>'+partName(d)+'</bdi>'+v.map(x=>{
 const line=x.lines.find(r=>r.d===d)
 return line?'<span class="'+(line.short?'trouble':'')+'"><bdi dir="ltr">'+line.needed+' / '+line.length+'</bdi><small>'+(screen(d)?'AC':line.port===null?t('خارجي','External'):line.port?'Port 4 · C'+line.port:t('لا مخرج','No port'))+'</small></span>':'<span>—</span>'
 }).join('')+'</div>').join('')
 return `<section class="duo ${single?'singleDesk':''}">${head}
 <div class="upEntry">${b('upgrade',t('مراجعة تكلفة الترقية','Review upgrade cost'),'primary')}<span>${t('حدّد ما تملكه لحساب ثمن المشتريات.','Choose what you own to price your shopping list.')}</span></div>
 <div class="duoBar"><div class="switchDesk">${plans.map((_,i)=>b('side:'+i,letter[i]+' · '+names[i],side===i?'activeSide':'')).join('')}</div>
 <span>${t('كل مربّع 10 سم · مقياس موحّد','10 cm grid · Same scale')}</span>${b('single',single?t('جنبًا إلى جنب','Side by side'):t('تبديل في موضع واحد','Switch in place'),'outline')}</div>
 <div class="deskPair">${plans.map(view).join('')}</div>
 <div class="deltas"><b dir="ltr">A → B</b>${field(t('فرق السعر','Price change'),signed(diff.price)+t(' ر.س',' SAR'))}${field(t('المساحة الخالية','Free area'),signed(diff.free)+cm+'²')}${field(t('طول المسارات','Cable run'),signed(diff.cable)+cm)}</div>
 <div class="partList">${items(t('إضافات','Added'),diff.added)}${items(t('مشترك','Shared'),diff.shared)}${items(t('محذوفات','Removed'),diff.removed)}</div>
 <div class="pairHealth">${plans.map((p,i)=>'<div><b>'+letter[i]+' · '+names[i]+'</b>'+(issues(p.desk)+summary(p.desk)||'<p>'+t('لا تعارضات أو نقص في الكابلات','No conflicts or short cables')+'</p>')+'</div>').join('')}</div>
 <details class="wireDiff"><summary>${t('الكابلات · المطلوب والمتاح بالسم','Cables · Required and available in cm')}</summary><div><b>${t('الجهاز','Device')}</b><b>A</b><b>B</b></div>${wires||t('لا مسارات','No routes')}</details>
 <div class="pickDesk"><strong>${letter[side]} · ${names[side]} ${money(v[side].price)}</strong>${b('guide:'+pair[side],t('دليل التجهيز','Setup guide'),'outline')}${b('cloneDesk',t('نسخ للتعديل','Copy to edit'),'outline')}${b('reviewDesk',t('معاينة السلة','Preview cart'),'primary')}</div></section>`
}
