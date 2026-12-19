import assert from 'node:assert/strict'
import {preview} from 'vite'
import {chromium} from 'playwright'
import {existsSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'

const [, ,out,stage='after']=process.argv
const before=stage==='before'
const server=await preview({build:{outDir:before?resolve(out,'before'):'dist'},preview:{port:5718,host:'127.0.0.1',strictPort:true}})
const root='http://127.0.0.1:5718'
const chrome='C:/Program Files (x86)/Google/Chrome/Application/chrome.exe'
let browser
try{
 browser=await chromium.launch({executablePath:existsSync(chrome)?chrome:undefined,args:['--enable-unsafe-swiftshader']})
 const results=[]
 for(const width of [390,1440,360])for(const lang of ['ar','en']){
  const p=await browser.newPage({viewport:{width,height:width===1440?1540:844},reducedMotion:'reduce',hasTouch:width<600})
  p.setDefaultTimeout(8000)
  const click=key=>p.locator('[data-a="'+key+'"]:visible').first().click()
  async function capture(page){
   await p.mouse.move(0,0)
   await p.evaluate(()=>document.fonts.ready)
   const state=await p.evaluate(()=>{
    const rects=selector=>[...document.querySelectorAll(selector)].map(n=>{
     const {x,y,width,height}=n.getBoundingClientRect()
     return [x,y,width,height]
    })
    return {nav:rects('.bar nav button'),buttons:rects('.compareModes button'),rail:rects('.rail button'),overflow:document.documentElement.scrollWidth>innerWidth}
   })
   assert.equal(state.overflow,false)
   if(out)await p.screenshot({path:resolve(out,stage+'-'+lang+'-'+page+'-'+width+'.png')})
   return state
  }
  await p.goto(root+'/compare')
  await p.waitForSelector('.compareModes button')
  if(lang==='en'){
   await click('lang')
   await p.reload()
   await p.waitForSelector('.compareModes button')
  }
  assert.equal(await p.locator('html').getAttribute('lang'),lang)
  const initial=await capture('compare')
  const [a,b]=initial.buttons
  const adjacent=a[1]===b[1]&&a[3]===b[3]&&a[3]>=44&&(a[0]+a[2]<=b[0]||b[0]+b[2]<=a[0])
  if(!before)assert.ok(adjacent,lang+' '+width+' comparison actions must share a row without overlap')
  await click('go/compare?view=trip')
  await p.waitForSelector('.tripFields')
  await p.goBack()
  await p.waitForSelector('.compareModes button')
  const trip=await capture('trip-return')
  await click('go/desk')
  await p.waitForSelector('#surface')
  await click('go/compare')
  await p.waitForSelector('.compareModes button')
  const desk=await capture('desk-return')
  await click('go/')
  await p.waitForSelector('#viewer canvas')
  await p.waitForSelector('#viewer .pin:visible')
  const returned=await capture('home-return')
  await p.goto(root+'/')
  await p.waitForSelector('#viewer canvas')
  await p.waitForSelector('#viewer .pin:visible')
  const home=await capture('home')
  if(!before){
   assert.deepEqual(trip,initial)
   assert.deepEqual(desk,initial)
   assert.deepEqual(returned,home)
   assert.deepEqual(home.nav,initial.nav)
  }
  console.log(lang,width,'adjacent',adjacent,'same nav after desk',JSON.stringify(initial.nav)===JSON.stringify(desk.nav),'same rail',JSON.stringify(home.rail)===JSON.stringify(returned.rail))
  results.push({width,lang,adjacent,initial,trip,desk,home,returned})
  await p.close()
 }
 if(out)writeFileSync(resolve(out,stage+'.json'),JSON.stringify(results,null,2))
}finally{await browser?.close();await server.close()}
