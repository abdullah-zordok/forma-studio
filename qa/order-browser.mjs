import {testDesk,testInstallation} from './desk.mjs'
import {testReadiness,testReview,testReplacements} from './check.mjs'
import {preview} from 'vite'
import {chromium} from 'playwright'
import {fixture} from './fixture.mjs'
import {mkdirSync,existsSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const [mode,out]=process.argv.slice(2)
const server=await preview({preview:{host:'127.0.0.1',port:5718,strictPort:true}})
const local=process.env.LOCALAPPDATA+'/ms-playwright/chromium_headless_shell-1248/chrome-headless-shell-win64/chrome-headless-shell.exe'
let browser
try{
 browser=await chromium.launch({executablePath:existsSync(local)?local:undefined,args:['--enable-unsafe-swiftshader']})
 if(mode==='regression'){
 const cwd=process.cwd()
 try{
 for(const i of [3,9])mkdirSync(out+'/qa/round'+i,{recursive:true})
 process.chdir(out)
 await testDesk(browser,5718)
 await testReview(browser,5718)
 }finally{process.chdir(cwd)}
 }else{
 const base='http://127.0.0.1:5718',f=fixture()
 const errors=[]
 const context=await browser.newContext({hasTouch:true,reducedMotion:'reduce',viewport:{width:390,height:844}})
 const p=await context.newPage()
 p.on('pageerror',e=>errors.push(e.message))
 p.setDefaultTimeout(8000)
 const click=a=>p.locator('[data-a="'+a+'"]:visible').first().click()
 const flow=a=>p.locator('[data-flow="'+a+'"]:visible').first().click()
 const shot=async(name)=>{
 await p.evaluate(()=>document.fonts.ready)
 assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'overflow '+name)
 if(out){mkdirSync(out,{recursive:true});await p.screenshot({path:out+'/'+name+'.png'})}
 }
 const seed=async(q=4)=>{
 await p.goto(base+'/cart')
 await p.evaluate(({f,q})=>{
 localStorage.setItem('forma-1',JSON.stringify({v:2,en:true,k:f.k,cart:{...f.k,q},saved:[],goal:null}))
 localStorage.setItem('forma-layout-1',JSON.stringify({v:2,desk:f.desk,saved:[],cart:null}))
 localStorage.setItem('forma-book-1',JSON.stringify({orders:f.orders,comparisons:[],arc:f.arc}))
 },{f,q})
 await p.reload()
 await p.waitForSelector('.sum')
 }
 await seed()
 const metrics=()=>p.evaluate(()=>({load:performance.getEntriesByType('navigation')[0].loadEventEnd}))
 console.log(mode,await metrics())
 await shot(mode+'-cart')
 if(mode==='before'){
 await click('plus')
 console.log('old total after plus',await p.locator('.sum').innerText())
 }else await run()
 assert.deepEqual(errors,[])
 async function run(){
 await flow('review')
 await p.waitForURL('**/cart/reconcile')
 await flow('model-1')
 assert.match(await p.locator('.purchaseFlow').innerText(),/Removed · incompatible with Arc Pro/)
 await shot('alternative')
 await flow('cancel')
 assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('forma-1')).cart.d),0)
 await flow('reduce')
 assert.match(await p.locator('.purchaseFlow').innerText(),/3,441/)
 await flow('apply')
 await flow('undo')
 await flow('reduce')
 await flow('apply')
 await p.waitForSelector('[data-flow=undo]')
 await p.goto(base+'/cart')
 await click('plus')
 assert.match(await p.locator('.sum').innerText(),/3,441/)
 await p.goto(base+'/kit')
 await click('plus');await click('plus')
 assert.match(await p.locator('.sum').innerText(),/3,441/)
 console.log('stock, model cancel, repair and undo passed')
 if(mode==='one')return
 await more()
 }
 async function more(){
 await p.goto(base+'/cart')
 await testReadiness(p,flow,shot)
 if(mode==='two')return
 await testReplacements(p,base,seed,flow,shot)
 await seed(3)
 await testReadiness(p,flow,shot)
 const guide=await testInstallation(p,click,flow,shot,out)
 const timings=[]
 for(const width of [360,390,768,1440]){
 await p.setViewportSize({width,height:width>1000?960:844})
 for(const lang of ['ar','en']){
 if(await p.locator('html').getAttribute('lang')!==lang)await click('lang')
 for(const [name,url] of [['setup',guide],['ready',base+'/readiness']]){
 const start=Date.now()
 await p.goto(url)
 await p.waitForSelector('.flowMap')
 timings.push([name,width,lang,Date.now()-start])
 await shot(name+'-'+lang+'-'+width)
 }
 }
 }
 console.log('navigation to visible map ms',JSON.stringify(timings))
 if(out)writeFileSync(out+'/'+mode+'-timings.json',JSON.stringify(timings))
 await seed(3)
 await p.goto(base+'/')
 assert.match(await p.locator('.pricing').innerText(),/In stock · 3/)
 await click('go/kit')
 await click('plus');await click('plus')
 assert.match(await p.locator('.sum').innerText(),/3,441/)
 await click('save');await click('confirm')
 await flow('review')
 assert.match(await p.locator('.flowSummary').innerText(),/3,441/)
 await flow('cart')
 const tab=await context.newPage()
 await tab.goto(base+'/cart')
 await tab.locator('[data-a=checkout]').click()
 const get=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('forma-book-1')))
 await click('checkout')
 await p.evaluate(()=>{
 const original=Storage.prototype.setItem
 Storage.prototype.setItem=function(k,v){
 if(k==='forma-1'&&JSON.parse(v).cart===null){
 Storage.prototype.setItem=original
 throw Error('simulated clear failure')
 }
 return original.call(this,k,v)
 }
 const el=document.querySelector('[data-a=placeOrder]');el.click();el.click()
 })
 await p.waitForSelector('[data-a=resume]')
 const saved=await get()
 assert.equal(saved.orders.length,2)
 assert.equal(saved.orders[1].id,saved.clearing)
 await shot('recovery')
 await tab.locator('[data-a=placeOrder]').click()
 assert.equal((await get()).orders.length,2)
 assert.match(await tab.locator('dialog[open]').innerText(),/unavailable/)
 await tab.close()
 await p.reload()
 await click('resume')
 await p.locator('dialog [data-a^="go/setup/"]').click()
 await p.reload()
 assert.equal(p.url(),base+'/setup/'+saved.clearing)
 assert.equal((await get()).clearing,undefined)
 assert.equal((await get()).orders.length,2)
 assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('forma-1')).cart),null)
 await p.goto(base+'/')
 assert.match(await p.locator('.pricing').innerText(),/Sold out/)
 await p.goto(base+'/setup/missing')
 assert.match(await p.locator('.purchaseFlow').innerText(),/not found/)
 console.log('clear interruption, repeat click, stale tab, retry, sold out passed')
 await seed()
 for(const width of [360,390,768,1440]){
 await p.setViewportSize({width,height:width>1000?960:844})
 for(const lang of ['ar','en']){
 if(await p.locator('html').getAttribute('lang')!==lang)await click('lang')
 await p.goto(base+'/cart/reconcile')
 await flow('reduce')
 await p.evaluate(()=>scrollTo(0,0))
 await shot('repair-'+lang+'-'+width)
 }
 }
 }
 }
}finally{await browser?.close();await server.close()}
