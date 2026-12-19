import assert from 'node:assert/strict'
import {sample,studioDesk,item} from '../desk.ts'
import {fresh} from '../domain.ts'
import {routeFor} from '../wires.ts'
export async function testReview(browser,port){
 const p=await browser.newPage({viewport:{width:1440,height:900},hasTouch:true,reducedMotion:'reduce'})
 const root='http://127.0.0.1:'+port
 p.setDefaultTimeout(12000)
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 const l=s=>p.locator(s).first()
 const d=async n=>l((await l('dialog').isVisible()?'dialog ':'')+'[data-d="'+n+'"]:visible').click()
 const t=n=>d('test:'+n)
 const lang=()=>l('[data-a=lang]').click()
 const fix=n=>l('[data-fix="'+n+'"]').click()
 const issue=n=>l('[data-issue="'+n+'"]').click()
 const count=()=>p.locator('.finding').count()
 const storage=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('forma-layout-1')))
 const size=width=>p.setViewportSize({width,height:width===1440?900:width===768?1024:width===390?844:800})
 const shot=async name=>{
 await p.evaluate(async()=>{await document.fonts.ready;scrollTo(0,0)})
 await p.mouse.move(1,1);await p.screenshot({path:'qa/round9/'+name+'.png'})
 assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'overflow '+name)
 }
 const old=sample(),cart=studioDesk({...fresh(),d:10})
 cart.items.find(i=>i.d===10).y+=4
 old.items[0].wire={length:Math.ceil(routeFor(old,old.items[0]).needed),bends:[],auto:true}
 const init=async desk=>{
 await p.evaluate(v=>localStorage.setItem('forma-layout-1',JSON.stringify(v)),{v:1,desk,saved:[{name:'Classic',desk:old}],cart})
 await p.goto(root+'/desk');await p.reload();await p.waitForSelector('#surface')
 }
 await p.goto(root+'/desk')
 await init(old);await t('start');await p.waitForSelector('.allClear')
 await t('margin');await p.waitForSelector('[data-issue=reserve]')
 await t('margin');await p.waitForSelector('.allClear')
 await t('example');assert.equal(await count(),6)
 for(const w of [1440,768,390,360]){
 await size(w)
 for(const locale of ['ar','en']){
 await issue('overlap')
 await shot((locale==='ar'?'ar-':'')+(w===1440?'desktop':w===390?'mobile':w))
 await l('[data-issue=short]').tap()
 await p.waitForSelector('.underCheck[aria-label="Grid 75"]')
 await l('[data-fix=direct]').press('Enter')
 await p.waitForSelector('[data-d="test:apply"]')
 await shot(w===390&&locale==='en'?'feature-mobile':w===1440&&locale==='ar'?'arabic':'route-'+locale+w)
 await t('cancel');assert.equal(await count(),6)
 await lang()
 }}
 await size(1440);await lang();await issue('balance')
 await t('locks');await t('lock10');await t('done')
 assert.equal(await p.locator('[data-fix=align]').count(),0)
 await shot('locked')
 await t('locks');await t('lock10');await t('done')
 await issue('overlap');await fix('smaller');await shot('feature')
 assert.match(await l('.checkRail').innerText(),/800/)
 await t('cancel');await issue('balance');await fix('align');await t('apply')
 assert.equal(await count(),3)
 await t('undo');assert.equal(await count(),6)
 await issue('balance');await fix('align');await t('apply')
 await issue('ports');await fix('external');await shot('ports')
 await t('apply');assert.equal(await count(),1)
 await fix('direct');await t('apply');await p.waitForSelector('.allClear')
 await shot('result')
 assert.deepEqual((await storage()).desk,old);assert.deepEqual((await storage()).cart,cart)
 await t('copy');await l('dialog [data-a=close]').click()
 assert.deepEqual((await storage()).desk,old)
 await t('copy');await t('commit');await p.waitForSelector('#surface')
 assert.deepEqual((await storage()).cart,cart);assert.deepEqual((await storage()).saved[0].desk,old)
 await d('undo');assert.deepEqual((await storage()).desk,old)
 await p.goto(root+'/cart');await shot('cart');await t('cart');await p.waitForSelector('[data-issue=balance]')
 await l('[data-d="test:map10"]').press('Enter');await fix('align');await t('apply');await p.waitForSelector('.allClear')
 await t('leave');await p.reload();await p.waitForSelector('.result')
 assert.deepEqual((await storage()).cart,cart);assert.deepEqual((await storage()).desk,old)
 await init({w:40,h:30,limit:5000,items:[item(9)]});await size(360);await t('start')
 await p.waitForSelector('[data-issue=edge]');assert.equal(await p.locator('[data-fix]').count(),0);await shot('narrow')
 await init({...old,items:[]});await t('start');await p.waitForSelector('[data-issue=empty]')
 assert.deepEqual(errors,[]);await p.close()
 console.log('Desk preflight, multiple fixes, locks, margin, cart protection, legacy state and narrow desk OK')
}

export async function testReadiness(p,flow,shot){
 await flow('ready')
 await p.waitForURL('**/readiness')
 await p.locator('[data-flow="own:arc-0-0"]').tap()
 await shot('readiness')
 await flow('batch')
 await p.waitForSelector('[data-flow=undo]')
 const state=()=>p.evaluate(()=>['forma-1','forma-layout-1'].map(k=>JSON.parse(localStorage.getItem(k))))
 let [kit,layout]=await state()
 assert.equal(kit.cart,null)
 assert.deepEqual(layout.cartOwned,['arc-0-0'])
 await flow('undo')
 await p.locator('[data-flow=undo]').waitFor({state:'detached'})
 ;[kit,layout]=await state()
 assert.equal(kit.cart.q,3)
 assert.equal(layout.cart,null)
 await flow('own:arc-0-0');await flow('batch');await flow('cart')
 assert.match(await p.locator('.sum').innerText(),/1,616/)
 await p.reload()
 assert.match(await p.locator('.sum').innerText(),/1,616/)
 console.log('readiness, ownership, rollback, reload passed')
}

export async function testReplacements(p,base,seed,flow,shot){
 const desk=key=>p.locator('[data-d="'+key+'"]:visible').first().click()
 const carts=()=>p.evaluate(()=>['forma-1','forma-layout-1'].map(k=>JSON.parse(localStorage.getItem(k)).cart))
 // Both first finishes are exhausted. The remaining blue one costs 40 more.
 await seed(2)
 await p.evaluate(()=>{
 const kit={d:0,c:0,p:0,q:5,a:[]}
 const book=JSON.parse(localStorage.getItem('forma-book-1'))
 book.orders=[0,1].map(c=>({id:crypto.randomUUID(),purchase:{kind:'kit',kit:{...kit,c}}}))
 localStorage.setItem('forma-book-1',JSON.stringify(book))
 })
 await p.goto(base+'/desk')
 await desk('cart');await desk('confirm')
 const original=await carts()
 assert.equal(original[1].items[0].c,0)
 await flow('review');await flow('reduce')
 assert.match(await p.locator('.flowSummary').innerText(),/2,505/)
 assert.match(await p.locator('.flowSummary').innerText(),/Over budget/)
 assert.equal(await p.locator('[data-flow=apply]').count(),0)
 await shot('over-budget')
 await p.reload()
 assert.deepEqual(await carts(),original)
 await flow('cart')
 assert.match(await p.locator('.sum').innerText(),/2,465/)
 for(const failed of ['forma-layout-1','forma-1']){
 await seed(2)
 const old=await carts()
 await p.goto(base+'/desk')
 await desk('cart')
 await p.evaluate(failed=>{
 const set=Storage.prototype.setItem
 Storage.prototype.setItem=function(k,v){
 if(k===failed){Storage.prototype.setItem=set;throw Error('Quota')}
 return set.call(this,k,v)
 }
 },failed)
 await desk('confirm')
 assert.match(await p.locator('dialog[open]').innerText(),/Cart update failed/)
 await shot('write-failure-'+failed)
 await p.reload()
 assert.deepEqual(await carts(),old)
 }
 const stereo=studioDesk(item(10))
 await seed(2)
 await p.evaluate(desk=>{
 const data=JSON.parse(localStorage.getItem('forma-layout-1'))
 localStorage.setItem('forma-layout-1',JSON.stringify({...data,desk}))
 },stereo)
 await p.goto(base+'/desk')
 await flow('ready')
 await flow('own:pulse-duo-0-0')
 await flow('batch');await flow('cart')
 assert.match(await p.locator('.sum').innerText(),/2,166/)
 await desk('edit');await desk('cart')
 assert.match(await p.locator('dialog[open]').innerText(),/2,166/)
 await desk('confirm')
 await p.reload()
 assert.match(await p.locator('.sum').innerText(),/2,166/)
 await shot('owned-pair')
 await desk('edit')
 await desk('sel:10');await desk('remove');await desk('cart')
 assert.match(await p.locator('dialog[open]').innerText(),/No longer matched 1/)
 await desk('confirm')
 assert.deepEqual(await p.evaluate(()=>JSON.parse(localStorage.getItem('forma-layout-1')).cartOwned),[])
 console.log('budget veto, failed target write, failed second write, owned pair edit, removal passed')
}
