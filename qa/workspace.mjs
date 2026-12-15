import assert from 'node:assert/strict'
export async function trial({mode,p,l,a,d,state,shot,kit}){
 const edge=mode==='edge',field=i=>l('#ws'+i),open=()=>l('[data-a="go/compare?view=workspace"]').tap()
 await a('go/kit');await a('save');await a('go/desk');await d('name');await p.fill('#deskName','Frame test');await d('store');await a('go/compare')
 const base=await state(),original=await kit()
 assert(original.cart&&base.saved.length)
 await open()
 const set=async values=>{for(const [i,v] of values.entries())await field(i).fill(v)}
 const scale=(i,n)=>field(i).selectOption(String(n))
 const sizes=()=>p.locator('.wsVerdict strong').allInnerTexts()
 await shot(edge?'edge':'after')
 await scale(5,200);await set(['٩٦٠','١٠٨٠','٩٤٤','٧٢٠'])
 assert.deepEqual(await sizes(),['1920 × 1080 px','1920 × 1080 px'])
 assert.equal(await p.locator('.wsVerdict .yes').count(),2)
 await shot(edge?'edge-equal':'equal')
 await field(0).fill('961');await field(1).fill('1081')
 assert.equal(await p.locator('.wsDelta span').filter({hasText:'1 short'}).count(),4)
 await scale(4,133);assert.equal((await sizes())[0],'1443 × 812 px')
 for(const v of ['','-1','3.5','1e3','0','10000']){
 await field(2).fill(v);assert.equal(await p.locator('.wsScene').count(),0)
 assert.equal(await field(2).getAttribute('aria-invalid'),'true')
 }
 await a('lang');assert.match(await l('#wsError').innerText(),/أدخل/)
 await p.reload();await p.waitForSelector('.ws');assert.equal(await field(2).inputValue(),'10000')
 await l('#wsExample').tap()
 await l('.wsBest').press('Enter')
 assert.equal(await field(5).inputValue(),'175')
 await a('go/compare');await p.waitForSelector('table')
 await p.goBack();await p.waitForSelector('.ws')
 assert.equal(await field(5).inputValue(),'175')
 await p.goForward();await open();assert.equal(await field(5).inputValue(),'175')
 await a('lang');await l('#wsExample').tap()
 if(!edge){
 for(const width of [1440,768,390,360]){
 await p.setViewportSize({width,height:width===1440?900:width===768?1024:width===390?844:800})
 for(const lang of ['en','ar']){
 await shot((lang==='ar'?'ar-':'')+(width===1440?'desktop':width===390?'mobile':width))
 assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 assert(await p.evaluate(()=>[...document.querySelectorAll('.wsWindows')].every(el=>{
 const id=el.getAttribute('clip-path').slice(5,-1)
 return document.getElementById(id)?.localName==='clipPath'&&document.querySelectorAll('#'+id).length===1
 })))
 assert(await p.evaluate(()=>document.querySelectorAll('.wsVerdict')[1].getBoundingClientRect().bottom<innerHeight))
 const widths=await p.locator('.wsSpace').evaluateAll(xs=>xs.map(el=>el.getBoundingClientRect().width))
 assert(Math.abs(widths[0]/widths[1]-.75)<.005)
 await a('lang')
 }}
 }
 assert.deepEqual(await state(),base);assert.deepEqual(await kit(),original)
 await a('go/compare');await a('diff');await p.waitForSelector('table')
 console.log('Frame workspace, limits, navigation, preview scale and stored data passed')
}
