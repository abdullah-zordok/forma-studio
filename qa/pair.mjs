import assert from 'node:assert/strict'
import {sample,frameDesk} from '../desk.ts'
import {fresh,lift} from '../domain.ts'
export async function testPair(browser,port){
 const page=await browser.newPage({viewport:{width:1440,height:900},hasTouch:true,reducedMotion:'reduce'})
 page.setDefaultTimeout(7000)
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
 const base='http://127.0.0.1:'+port
 const loc=sel=>page.locator(sel).first()
 const a=name=>loc('[data-a="'+name+'"]:visible').click()
 const d=async name=>loc((await page.locator('body > dialog').isVisible()?'dialog ':'')+'[data-d="'+name+'"]:visible').click()
 const size=width=>page.setViewportSize({width,height:width===1440?900:width===768?1024:width===390?844:800})
 const shot=async(name,top=true)=>{
 await page.evaluate(async top=>{await document.fonts.ready;if(top)scrollTo(0,0)},top)
 await page.mouse.move(1,1)
 await page.screenshot({path:'qa/round6/'+name+'.png'})
 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'overflow '+name)
 }
 await page.goto(base+'/')
 await page.evaluate(async()=>{
 for(const name of ['favicon','mark','inverse']){
 const img=new Image(16,16);img.src='/brand/'+name+'.svg';await img.decode()
 const c=document.createElement('canvas');c.width=c.height=16
 const ctx=c.getContext('2d');ctx.drawImage(img,0,0,16,16)
 if(ctx.getImageData(0,0,16,16).data.filter((v,i)=>i%4===3&&v>80).length<45)throw Error(name)
 }
 })
 await page.waitForSelector('#viewer canvas')
 for(const w of [1440,768,390,360]){
 await size(w)
 for(const lang of ['ar','en']){
 await loc('.brandF').evaluate(img=>img.decode())
 assert.equal(await loc('.brandF').getAttribute('alt'),'')
 assert.equal(await loc('link[rel=icon]').getAttribute('href'),'/brand/favicon.svg')
 assert.equal(await loc('.brandF').evaluate(el=>getComputedStyle(el).transform),'none')
 await shot(lang==='en'&&w===1440?'desktop':lang==='ar'&&w===390?'mobile':'brand-'+lang+'-'+w)
 await a('lang')
 }}
 await a('go/desk');await d('duo');await page.waitForSelector('.needPair')
 await d('saveNext');await page.fill('#deskName','مكتبي');await d('store')
 await d('duo');await page.waitForSelector('.needPair')
 const old=sample(),wide=frameDesk({...fresh(),d:9,a:[lift]}),bad=sample()
 bad.items[1].x=5;bad.items[1].y=10;bad.items[0].wire={length:1,bends:[]}
 const saved=[{name:'Draft <&>',desk:bad},{name:'Focus',desk:old},{name:'Studio 32',desk:wide}]
 await page.evaluate(data=>localStorage.setItem('forma-layout-1',JSON.stringify(data)),{v:1,desk:old,saved,cart:old})
 await page.goto(base+'/desk');await page.reload()
 await d('plans');await d('duo')
 const scale=async()=>loc('.chosen .deskFrame').evaluate(el=>el.getBoundingClientRect().width)
 for(const w of [1440,768,390,360]){
 await size(w)
 for(const lang of ['ar','en']){
 await page.waitForSelector('.chosen')
 assert.match(await loc('.deltas').innerText(),/730/)
 assert(await page.evaluate(()=>{
 const price=document.querySelector('.pickDesk strong bdi:last-child').getBoundingClientRect()
 const copy=document.querySelector('.pickDesk .outline').getBoundingClientRect()
 const select=document.querySelector('.chosen select')
 return price.width>50&&price.bottom<innerHeight&&(price.right<=copy.left||price.left>=copy.right||price.bottom<=copy.top)&&getComputedStyle(select).color!=='rgb(255, 255, 255)'
 }),'Selected price and name must remain readable')
 const widePx=await scale()
 await loc('[data-d="side:0"]').tap()
 assert(Math.abs(await scale()-widePx*.8)<.2)
 await loc('[data-d="side:1"]').press('Enter')
 await shot(lang==='en'&&w===1440?'feature':lang==='ar'&&w===1440?'arabic':lang==='en'&&w===390?'feature-mobile':'pair-'+lang+'-'+w)
 await d('reviewDesk');assert.match(await loc('dialog .sum').innerText(),/3,195/)
 await a('close');await a('lang')
 }}
 await a('lang')
 await loc('.wireDiff summary').click()
 assert.match(await loc('.wireDiff').innerText(),/AC/)
 await loc('.wireDiff').evaluate(el=>el.scrollIntoView({block:'center'}));await shot('wires',false)
 await loc('select[data-side="1"]').selectOption('0')
 await shot('conflicts');await d('reviewDesk');assert.equal(await page.locator('[data-d=takeDesk]').count(),0)
 await page.locator('dialog [data-d=cloneDesk]').click()
 await loc('.alertTray summary').tap();await shot('alerts',false)
 await d('jumpWire:0');await page.waitForSelector('.routing [data-piece="0"].picked')
 await loc('.alertTray summary').tap();await d('jump:2')
 await page.waitForSelector('[data-piece="2"].picked')
 await d('name');assert.equal(await loc('#deskName').inputValue(),'');await a('close')
 await d('undo');await d('duo');await size(1440);await d('single')
 await d('side:0');await d('side:1');await shot('switch')
 await d('reviewDesk');await shot('preview');await d('takeDesk');await page.reload()
 await page.waitForSelector('.result');await shot('result')
 assert.match(await loc('.sum').innerText(),/3,195/)
 const state=await page.evaluate(()=>JSON.parse(localStorage.getItem('forma-layout-1')))
 assert.deepEqual(state.saved,saved);assert.deepEqual(state.cart,wide);assert.deepEqual(state.desk,old)
 assert.deepEqual(errors,[])
 await page.close()
 console.log('Desk comparison, scale, alerts, brand, clone, old data and replacement OK')
}
