import assert from 'node:assert/strict'
export async function trial({mode,p,l,a,d,state,shot}){
 const edge=mode==='edge'
 const m=op=>d('move:'+op)
 const log=async label=>console.log(label,await p.evaluate(()=>({width:innerWidth,document:document.documentElement.scrollWidth,fields:[...document.querySelectorAll('.sizeInputs input')].map(x=>x.value),message:document.querySelector('.moveMsg')?.innerText,feedback:document.querySelector('.moveFeedback')?.innerText,save:document.querySelector('[data-d="move:save"]')?.disabled})))
 const size=width=>p.setViewportSize({width,height:width===1440?900:width===768?1024:width===390?844:800})
 const original=await state()
 const equal=async()=>assert.deepEqual(await state(),original)
 const enter=async(w,h)=>{
 await p.fill('#movew',String(w));await p.fill('#moveh',String(h))
 await l('#moveh').press('Enter')
 }
 await m('start0');await p.waitForSelector('.transfer')
 await enter('٣٩','٣٠');await log('below minimum')
 if(edge)await shot('edge')
 else{
 assert(await l('[data-d="move:save"]').isDisabled())
 assert(!await l('.moveFeedback').isVisible())
 await shot('after')
 }
 console.log('Can save after invalid?',await l('[data-d="move:save"]').isEnabled())
 await a('lang');await log('language switch after invalid')
 if(!edge){
 assert.match(await l('.moveMsg').innerText(),/أدخل/)
 await shot('after-ar')
 await p.fill('#movew','٨٠')
 assert(await l('[data-d="move:save"]').isDisabled())
 assert.match(await l('.moveMsg').innerText(),/معاينة/)
 }
 await enter('٤٠','٣٠');await m('pin7');await log('minimum pinned')
 if(edge)await shot('tiny')
 else{await shot('unplaced');assert.match(await l('.moveFeedback').innerText(),/Port 4/);assert.match(await l('.moveFeedback').innerText(),/Frame 24/)}
 assert(await l('[data-d="move:save"]').isDisabled())
 const url=p.url()
 await p.reload();await p.waitForSelector('.transfer');await log('refresh')
 assert.equal(await l('#movew').inputValue(),'40')
 assert.equal(await l('[data-d="move:pin7"]').getAttribute('aria-pressed'),'true')
 await p.goBack();await p.waitForSelector('#surface');await equal()
 await p.goForward();await p.waitForSelector('.transfer');assert.equal(p.url(),url)
 await m('larger');await log('suitable size');await equal()
 assert(await l('[data-d="move:save"]').isEnabled())
 assert.match(await l('[data-d="move:pick7"] small').innerText(),/X 96 · Y 31.*X 96 · Y 31/)
 if(!edge)await shot('larger')
 await a('lang')
 await m('pin7');await m('preset0');await log('80x45')
 await m('preset1');await log('100x55')
 await m('pick3')
 const pos=async()=>l('[data-d="move:pick3"] small').innerText()
 const before=await pos()
 await l('[data-d="move:pick3"]').press('ArrowLeft')
 console.log('arrow left',before,await pos())
 assert.notEqual(await pos(),before)
 if(edge)await shot('edit',false)
 else{
 await shot('keyboard',false)
 await m('undo');assert.equal(await pos(),before)
 await l('[data-d="move:step0"]').tap()
 assert.notEqual(await pos(),before)
 }
 await m('omit10');await log('omit pair')
 assert.match(await l('.moveDock').innerText(),/1,099/)
 await m('save')
 await p.fill('#moveName','Studio North');await m('confirm')
 assert((await l('dialog [role=status]').innerText()).length>0)
 await a('close');await m('exit');await equal()
 await p.goBack()
 assert.equal(await p.locator('.transfer').count(),0)
 await p.goForward();await p.waitForSelector('#surface')
 await d('plans');await m('start0');await m('preset1')
 if(!edge){
 await m('pick3')
 for(const w of [1440,768,390,360]){
 await size(w)
 for(const lang of ['en','ar']){
 const name=(lang==='ar'?'ar-':'')+(w===1440?'desktop':w===390?'mobile':w)
 await shot(name)
 assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 const rect=async index=>l('.transferPane:nth-child('+index+') .deskFrame').evaluate(e=>e.getBoundingClientRect().width)
 const to=await rect(2)
 if(w<681)await l('[data-d="move:side0"]').tap()
 const from=await rect(1)
 assert(Math.abs(from*100/112-to)<.6)
 if(w<681)await m('side1')
 await a('lang')
 }
 }
 await size(1440);await m('preset0');await shot('compact')
 await m('preset1')
 }
 await m('save');console.log('copy name',await l('#moveName').inputValue());await m('confirm')
 const result=await state()
 assert.deepEqual(result.saved[0],original.saved[0]);assert.deepEqual(result.cart,original.cart);assert.deepEqual(result.desk,original.desk)
 assert.equal(result.saved.length,2)
 assert.equal(result.saved[1].desk.w,100)
 if(!edge){
 await shot('saved')
 await d('load:1');await d('plans');await d('duo')
 await p.waitForSelector('.deskPair');await shot('legacy')
 assert.deepEqual((await state()).cart,original.cart)
 }else await a('close')
 console.log('Move edge session complete')
}
