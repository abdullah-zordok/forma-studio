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
