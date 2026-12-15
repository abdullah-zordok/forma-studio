import assert from 'node:assert/strict'
export async function trial({mode,p,l,a,d,state,shot}){
 const original=await state(),edge=mode==='edge'
 const up=n=>l('[data-d="up:'+n+'"]')
 const amount=async n=>assert((await l('.upTotal strong').innerText()).includes(n),await l('.upTotal').innerText())
 await d('upgrade');await amount('4,065')
 await up('all').tap();await amount('1,799')
 assert.equal(await p.locator('.upLine').count(),1)
 assert.equal(await p.locator('[data-kind=keep]').count(),5)
 await shot(edge?'edge':'after')
 if(!edge){
 assert.match(await l('.upJump').innerText(),/Frame 32/)
 await up('list').tap()
 assert.equal(await p.evaluate(()=>document.activeElement.id),'upList')
 await shot('shopping',false)
 await p.evaluate(()=>scrollTo(0,0))
 }
 await up('item4').press('Space');await amount('2,898')
 console.log('after keyboard',await p.evaluate(()=>[window.scrollY,document.activeElement.dataset.d]))
 await a('lang');await amount('2,898');await up('flip').tap()
 await amount('3,265');await up('all').tap();await amount('999')
 await p.reload();await p.waitForSelector('.upTotal');await amount('999')
 await p.goBack();await p.waitForSelector('.deskPair')
 await p.goForward();await p.waitForSelector('.upTotal');await amount('999')
 await up('flip').tap();await amount('2,898')
 await up('item4').tap();await amount('1,799')
 if(!edge)assert.equal(await l('.upMap p bdi').getAttribute('dir'),'ltr')
 await shot(edge?'edge-ar':'after-ar')
 await a('lang')
 if(!edge){
 for(const width of [1440,768,390,360]){
 await p.setViewportSize({width,height:width===1440?900:width===768?1024:width===390?844:800})
 for(const locale of ['en','ar']){
 await shot((locale==='ar'?'ar-':'')+(width===1440?'desktop':width===390?'mobile':width))
 assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 assert(await p.evaluate(()=>document.querySelector('.upJump').getBoundingClientRect().bottom<innerHeight))
 assert(await p.evaluate(()=>document.querySelector('.upTitle').getBoundingClientRect().top>=document.querySelector('header').getBoundingClientRect().bottom+8))
 await a('lang')
 }}
 }
 await up('copy').tap()
 await p.waitForSelector('dialog[open]')
 console.log('clipboard',await l('dialog').innerText())
 if(await p.locator('dialog textarea').count())assert.match(await l('dialog textarea').inputValue(),/1799/)
 await a('close')
 await up('back').tap();await p.waitForSelector('.deskPair')
 assert.deepEqual(await state(),original)
 await d('backDesk');await d('name');await p.fill('#deskName','Studio Twin');await d('store');await d('duo')
 await d('upgrade');await up('all').tap()
 assert.equal(await p.locator('.upLine').count(),0)
 assert.equal(await p.locator('[data-d="up:copy"]').count(),0)
 assert.deepEqual((await state()).cart,original.cart)
 await shot(edge?'edge-zero':'zero')
 console.log('Upgrade trial passed')
}
