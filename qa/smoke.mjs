import {preview} from 'vite'
import {chromium} from 'playwright'
import {resolve} from 'node:path'
import {mkdirSync,existsSync} from 'node:fs'
import assert from 'node:assert/strict'
let port=4718
const start=()=>preview({preview:{host:'127.0.0.1',port,strictPort:true}})
const server=await start().catch(e=>{if(!['EACCES','EADDRINUSE'].includes(e.code))throw e; port=14718;return start()})
console.log('preview',port)
const root=process.cwd()
if(process.env.FORMA_ROUND16==='1'||process.env.FORMA_ROUND15==='1'||process.env.FORMA_ROUND14==='1'||process.env.FORMA_ROUND13==='1'||process.env.FORMA_ROUND12==='1'||process.env.FORMA_ROUND10==='1'||process.env.FORMA_ROUND11==='1'){
 const sink=resolve(root,process.env.FORMA_ROUND16==='1'?'qa/round16/regression':process.env.FORMA_ROUND15==='1'?'qa/round15/regression':process.env.FORMA_ROUND14==='1'?'qa/round14/regression':process.env.FORMA_ROUND13==='1'?'qa/round13/regression':process.env.FORMA_ROUND12==='1'?'qa/round12/regression':process.env.FORMA_ROUND11==='1'?'qa/round11/regression':'qa/round10/regression')
 mkdirSync(sink,{recursive:true})
 process.chdir(sink)
}
const local=process.env.LOCALAPPDATA+'/ms-playwright/chromium_headless_shell-1248/chrome-headless-shell-win64/chrome-headless-shell.exe'
let browser
try{
 browser=await chromium.launch({executablePath:existsSync(local)?local:undefined,args:['--enable-unsafe-swiftshader']})
 const {testReview}=await import('./check.mjs')
 await testReview(browser,port)
 const {testPulse}=await import('./pulse.mjs')
 await testPulse(browser,port)
 const {testGuide}=await import('./guide.mjs')
 await testGuide(browser,port)
 const {testPair}=await import('./pair.mjs')
 await testPair(browser,port)
 const {testFrames}=await import('./frames.mjs')
 await testFrames(browser,port)
 const {testWires}=await import('./wires.mjs')
 await testWires(browser,port)
 const {testDesk}=await import('./desk.mjs')
 await testDesk(browser,port)
 const page=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce'})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text())})
 page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
 page.setDefaultTimeout(5000)
 await page.addInitScript(()=>{
 window.metrics={cls:0,lcp:0}
 new PerformanceObserver(l=>l.getEntries().forEach(e=>{if(!e.hadRecentInput)window.metrics.cls+=e.value})).observe({type:'layout-shift',buffered:true})
 new PerformanceObserver(l=>l.getEntries().forEach(e=>window.metrics.lcp=e.startTime)).observe({type:'largest-contentful-paint',buffered:true})
 })
 const click=async a=>page.locator((await page.locator('body > dialog').isVisible()?'dialog ':'')+'[data-a="'+a+'"]:visible').first().click()
 const shot=async name=>{await page.evaluate(()=>document.fonts.ready);await page.screenshot({path:'qa/'+name+'.png',fullPage:true})}
 const width=async()=>assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'overflow '+page.url())
 await page.goto('http://127.0.0.1:'+port+'/')
 await page.waitForSelector('#viewer canvas')
 await shot('desktop')
 console.log(await page.evaluate(()=>window.metrics),errors)
 for(const [w,h] of [[1440,900],[390,844],[768,1024],[360,800]]){
 await page.setViewportSize({width:w,height:h})
 await width();await shot('ar-'+w)
 const pins=await page.locator('.pin:visible').evaluateAll(nodes=>nodes.map(n=>{const b=n.getBoundingClientRect();return [b.x,b.y,b.width]}))
 assert.equal(pins.length,3)
 pins.forEach(([x,y,width],i)=>{assert(width>=44);for(const [u,v] of pins.slice(i+1))assert(Math.hypot(u-x,v-y)>=55)})
 await click('lang');await width();await shot('en-'+w);await click('lang')
 await click('right');await click('parts');await click('point0');await click('hide')
 await click('parts');await click('point1');if(w===390)await shot('mobile-port');await click('hide')
 await click('explode');if(w===1440)await shot('parts');await click('explode')
 await click('color2');await click('pad1')
 await click('go/compare');await width();await click('diff');if(w===390)await shot('compare')
 await click('kit0');await width();if(w===390)await page.screenshot({path:'qa/kit.png'})
 await click('add1');assert.match(await page.locator('body > dialog').innerText(),/لا يدعم/)
 await page.keyboard.press('Escape');await click('add0')
 await click('device2');await click('undo')
 await click('save');await width()
 assert.match(await page.locator('.sum').innerText(),/1,048/)
 await page.reload();await page.waitForSelector('.sum')
 assert.match(await page.locator('.sum').innerText(),/1,048/)
 await click('plus');assert.match(await page.locator('.sum').innerText(),/2,096/)
 await click('edit');await click('share');await click('close')
 await page.goBack();await page.waitForSelector('.sum')
 await click('clear');await click('wipe')
 console.log(w,'ok')
 }
 const {extra}=await import('./extra.mjs')
 await extra(page,click,shot,width)
 const {features}=await import('./features.mjs')
 await features(page,click,shot,width)
 assert.deepEqual(errors,[])
}finally{await browser?.close();await server.close();process.chdir(root)}

