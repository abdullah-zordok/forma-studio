import assert from 'node:assert/strict'
export async function trial({mode,p,l,a,d,state,shot,kit}){
 const edge=mode==='edge'
 const click=n=>l('[data-a="'+n+'"]').tap()
 const field=i=>l('#trip'+i)
 const enter=async values=>{for(const [i,value] of values.entries())await field(i).fill(value)}
 const rows=()=>p.locator('.tripRow').count()
 const read=async id=>l('[data-trip="'+id+'"]').innerText()
 const size=width=>p.setViewportSize({width,height:width===1440?900:width===768?1024:width===390?844:800})
 const table=async()=>{
 await p.waitForSelector('table')
 const label=p.locator('tbody th').filter({hasText:'Supports'}).first()
 assert(await label.evaluate(e=>{const r=document.createRange();r.selectNodeContents(e);return r.getClientRects().length===1}))
 assert.equal(await p.locator('thead th').count(),4)
 }
 await table()
 if(!edge)await shot('table-360')
 await a('go/kit');await a('save');await a('go/desk')
 await d('name');await p.fill('#deskName','Travel');await d('store')
 await a('go/compare')
 const snapshot=await kit(),desks=await state()
 assert(snapshot.cart&&desks.saved.length)
 const same=async()=>{const {en,...after}=await kit(),{en:lang,...before}=snapshot;assert.deepEqual(after,before);assert.deepEqual(await state(),desks)}
 await click('go/compare?view=trip')
 assert.match(await read(0),/Exact fit/);assert.match(await read(1),/18h/);assert.match(await read(4),/day 6 after 2h/)
 if(edge)await shot('edge')
 await enter(['٧','٦','٠','٠'])
 assert.match(await read(0),/before listening/)
 await enter(['١','٠','٢٦','١']);assert.match(await read(0),/25m 12s/);assert.match(await read(0),/48s/)
 if(!edge){
 await a('go/compare');await click('go/compare?view=trip')
 assert.equal(await field(2).inputValue(),'٢٦')
 await shot('fraction')
 }
 await click('pick1');assert.equal(await rows(),2)
 await click('pick0');assert.equal(await rows(),2)
 await field(0).fill('1e2');assert(await l('.tripChart').isHidden())
 await a('lang');assert.match(await l('.tripErrors').innerText(),/صحيحة/)
 await p.reload();await p.waitForSelector('.tripFields')
 assert.equal(await field(0).inputValue(),'1e2');assert(await l('.tripChart').isHidden())
 await field(0).fill('١');assert.equal(await rows(),2)
 await click('peek4');assert.match(await l('dialog').innerText(),/Arc Air/);await same()
 await p.keyboard.press('Escape')
 await a('lang')
 await a('go/kit');await p.goBack();await p.waitForSelector('.tripFields')
 assert.equal(await rows(),2);assert.equal(await field(2).inputValue(),'٢٦')
 await click('pick1');assert.equal(await rows(),3)
 await click('tripReset');assert.match(await read(0),/Exact fit/)
 await l('[data-a="peek1"]').press('Enter');await same();assert.match(await l('dialog').innerText(),/Arc Pro/)
 await shot(edge?'edge-detail':'detail',false);await a('close')
 if(!edge){
 await shot('after')
 for(const width of [1440,768,390,360]){
 await size(width)
 for(const lang of ['en','ar']){
 await shot((lang==='ar'?'ar-':'')+(width===1440?'desktop':width===390?'mobile':width))
 assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 assert(await l('.tripHead .outline').evaluate(el=>el.getBoundingClientRect().width<=215))
 assert(await l('.tripForm>p').isVisible())
 const bottom=await l('[data-trip="4"] .tripDetail').evaluate(e=>e.getBoundingClientRect().bottom)
 console.log('Last result',bottom)
 assert(bottom<=(await p.viewportSize()).height)
 const bars=await p.locator('.tripTrack i').evaluateAll(xs=>xs.map(x=>x.getBoundingClientRect().width))
 assert(Math.abs(bars[0]/bars[1]-42/60)<.005);assert(Math.abs(bars[2]/bars[1]-32/60)<.005)
 await a('lang')
 }}
 }
 await same();await a('go/compare');await table();await a('diff');await same()
 console.log('Arc trip, comparison, preview, language, navigation and data verified')
}
