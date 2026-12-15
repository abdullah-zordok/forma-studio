import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {sample,frameDesk,item} from '../desk.ts'
import {fresh,lift} from '../domain.ts'
export async function testGuide(browser,port){
 const page=await browser.newPage({viewport:{width:1440,height:900},hasTouch:true,reducedMotion:'reduce'})
 const base='http://127.0.0.1:'+port
 const errors=[]
 page.setDefaultTimeout(7500)
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
 const l=s=>page.locator(s).first()
 const d=async name=>l((await l('dialog').isVisible()?'dialog ':'')+'[data-d="'+name+'"]:visible').click()
 const lang=()=>l('[data-a="lang"]').click()
 const size=w=>page.setViewportSize({width:w,height:w===1440?900:w===768?1024:w===390?844:800})
 const shot=async name=>{
 await page.evaluate(async()=>{await document.fonts.ready;scrollTo(0,0)})
 await page.mouse.move(1,1)
 await page.screenshot({path:'qa/round7/'+name+'.png'})
 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'Overflow '+name)
 }
 const pdf=async name=>{
 await page.emulateMedia({media:'print'})
 assert.equal(await page.locator('button:visible').count(),0)
 const path='qa/round7/'+name
 const data=await page.pdf({path:path+'.pdf',format:'A4',preferCSSPageSize:true,printBackground:true})
 assert(data.length>10000)
 console.log(name,(data.toString('latin1').match(/\/Type\s*\/Page\b/g)||[]).length,'pages')
 execFileSync('pdftoppm',['-png','-r','84',path+'.pdf',path])
 await page.emulateMedia({media:'screen'})
 }
 await page.goto(base+'/desk?view=guide&id=missing');await page.waitForSelector('.needPair')
 await d('backDesk');await d('guides');await page.waitForSelector('dialog [data-d=name]')
 const old=sample(),studio=frameDesk({...fresh(),d:8,a:[lift]}),conflict=sample()
 conflict.items[0].x=28;conflict.items[0].wire={length:1,bends:[]}
 const big={w:180,h:100,limit:10000,items:[item(0,2,3),item(1,29,3),item(2,54,6),item(4,80,4),item(8,114,5),item(9,114,40),item(3,6,50),item(6,51,55),item(5,89,60),item(7,163,3)]}
 const saved=[{name:'Studio Desk',desk:studio},{name:'Focus',desk:old},{name:'Draft',desk:conflict},{name:'Empty',desk:{...old,items:[]}},{name:'Extended',desk:big}]
 await page.evaluate(s=>localStorage.setItem('forma-layout-1',JSON.stringify({v:1,desk:s[1].desk,saved:s})),saved)
 await page.reload();await d('plans');await d('guide:1')
 assert.equal(await page.locator('.guideRow').count(),5)
 await l('[data-check="0"]').tap();await page.reload();assert(await l('[data-check="0"]').isChecked())
 await d('plans');await d('guide:0')
 assert.equal(await page.locator('input:checked').count(),0)
 await l('[data-check="3"]').press('Space');await l('[data-check="5"]').tap()
 await l('[data-d="note:8"]').press('Enter')
 for(const w of [1440,768,390,360]){
 await size(w)
 for(const label of ['ar','en']){
 await page.waitForSelector('.guideMap')
 assert.equal(await page.locator('.guide .marked').count(),1)
 assert.equal(await page.locator('.guide .noted').count(),1)
 await shot(w===1440?(label==='ar'?'arabic':'desktop'):w===390&&label==='ar'?'mobile':label+'-'+w)
 await l('[data-d="pin:5"]').tap()
 await page.waitForSelector('[data-row="5"].noted')
 await l('[data-d="note:3"]').press('Enter')
 await page.waitForSelector('[data-d="pin:3"].marked')
 if(w===1440&&label==='en')await shot('feature')
 if(w===390&&label==='en')await shot('feature-mobile')
 await l('[data-d="note:8"]').press('Enter')
 await lang()
 }}
 await size(1440);await lang()
 await d('tick:7');await d('tick:8')
 assert.match(await l('.guideTotal').innerText(),/Checklist reviewed/)
 await d('editPlan');await d('swap');await d('swapApply')
 await d('name');await d('store');await d('replace')
 await d('guides');await d('guide:0')
 assert.match(await l('.guideTotal').innerText(),/3 \/ 4/)
 assert.match(await l('.guideTotal').innerText(),/3,195/)
 assert.match(await l('.changeLine').innerText(),/800/)
 assert.equal(await page.locator('input:checked').count(),3)
 await shot('changed');await d('tick:9');await page.reload();await page.waitForSelector('.guideRow')
 await shot('result')
 await page.evaluate(()=>{window.print=()=>window.printed=true});await d('print');assert(await page.evaluate(()=>window.printed))
 await pdf('print-en');await lang();await pdf('print-ar')
 await d('plans');await d('duo')
 await l('[data-side="1"]').selectOption('0')
 await d('guide:0');assert.equal(await page.locator('input:checked').count(),4)
 await d('toPair');await d('backDesk');await d('guides');await d('guide:2')
 for(const id of [0,2,7,3,5])await d('tick:'+id)
 await page.waitForSelector('.guideTotal .hold');await shot('conflict')
 await d('plans');await d('guide:3');assert.equal(await page.locator('.guideRow').count(),0)
 await d('plans');await d('guide:4');await pdf('extended')
 await lang();await pdf('extended-en');await lang()
 await d('plans');await d('guide:1');assert.equal(await page.locator('input:checked').count(),1)
 await page.evaluate(()=>Storage.prototype.setItem=()=>{throw Error('unavailable')})
 await d('tick:0');await page.waitForSelector('.guide [role=alert]')
 assert.deepEqual(errors,[])
 await page.close()
 console.log('Guide selection, change tracking, persistence, A4 and warnings OK')
}
