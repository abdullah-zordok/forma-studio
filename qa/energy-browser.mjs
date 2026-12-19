import {preview} from 'vite'
import {chromium} from 'playwright'
import {existsSync,readFileSync,writeFileSync} from 'node:fs'
import {gzipSync,brotliCompressSync} from 'node:zlib'
import assert from 'node:assert/strict'
import {sample,studioDesk,item} from '../desk.ts'
const [mode,out]=process.argv.slice(2)
const before=mode==='baseline'
const dir=before?out+'/before':'dist'
const server=await preview({build:{outDir:dir},preview:{host:'127.0.0.1',port:5718,strictPort:true}})
const root='http://127.0.0.1:5718'
const local=process.env.LOCALAPPDATA+'/ms-playwright/chromium_headless_shell-1248/chrome-headless-shell-win64/chrome-headless-shell.exe'
let browser
try{
 browser=await chromium.launch({executablePath:existsSync(local)?local:undefined,args:['--enable-unsafe-swiftshader']})
 const metrics={},errors=[]
 const create=async(width=390)=>{
 const context=await browser.newContext({viewport:{width,height:width===1440?960:844},hasTouch:true,reducedMotion:'reduce'})
 const p=await context.newPage()
 p.setDefaultTimeout(10000)
 p.on('pageerror',e=>errors.push(e.message))
 return p
 }
 const shot=async(p,name)=>{
 await p.evaluate(()=>document.fonts.ready)
 assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),name+' overflow')
 await p.screenshot({path:out+'/'+name+'.png',fullPage:true})
 }
 for(const [path,locator] of [['/','#viewer canvas'],['/desk','#surface'],['/cart','.emptyCart'],...(before?[]:[['/energy','#energy-result']])]){
 const p=await create()
 const files=new Set()
 p.on('response',r=>{if(r.url().endsWith('.js'))files.add(new URL(r.url()).pathname)})
 await p.goto(root+path)
 await p.waitForSelector(locator)
 await p.waitForLoadState('networkidle')
 let raw=0,gzip=0,br=0
 for(const name of files){
 const bytes=readFileSync(dir+name)
 raw+=bytes.length;gzip+=gzipSync(bytes).length;br+=brotliCompressSync(bytes).length
 }
 if(path==='/desk')await shot(p,mode+'-desk')
 if(!before&&path!=='/energy')assert(![...files].some(f=>f.includes('energy-')))
 metrics[path]={raw,gzip,br,files:[...files]}
 console.log(path,raw,gzip,br)
 await p.context().close()
 }
 writeFileSync(out+'/'+mode+'-bytes.json',JSON.stringify(metrics,null,2))
 if(!before)await journey()
 assert.deepEqual(errors,[])
 async function journey(){
  const shell=await create()
  await shell.route('**/assets/index-*.js',r=>r.fulfill({contentType:'application/javascript',body:''}))
  await shell.goto(root+'/energy')
  assert(await shell.locator('.brandF').evaluate(el=>el.complete&&el.naturalWidth>0))
  await shot(shell,'initial-logo')
  await shell.context().close()
  const p=await create(360)
  const button=a=>p.locator('[data-a="'+a+'"]:visible').first()
  const field=(d,i=0)=>p.locator('[data-load="'+d+'"][data-period="'+i+'"]')
  const action=a=>p.locator('[data-energy="'+a+'"]')
  const value=letter=>p.locator('#energy-'+letter).innerText()
  const energy=()=>p.waitForSelector('#energy-result')
  const stored=()=>p.evaluate(()=>localStorage.getItem('forma-energy-1'))
  await p.goto(root+'/desk')
  await button('go/energy').tap()
  await energy()
  assert.equal(await value('A'),'8.88 kWh')
  assert.equal(await value('B'),'6.66 kWh')
  await field(0).fill('١٫٥')
  await field(-1,1).fill('۲۰')
  assert.equal(await value('A'),'7.125 kWh')
  assert.equal(await value('B'),'4.44 kWh')
  await action('save').press('Enter')
  assert(await stored())
  await field(-1,1).fill('0')
  assert(await action('save').isDisabled())
  await shot(p,'invalid')
  await action('undo').tap()
  assert.equal(await value('B'),'4.44 kWh')
  await p.goBack()
  await p.waitForSelector('#surface')
  await p.goForward()
  await energy()
  await p.reload()
  await energy()
  assert.equal(await value('A'),'7.125 kWh')
  for(const width of [360,390,768,1440]){
   await p.setViewportSize({width,height:width===1440?960:844})
   for(const lang of ['ar','en']){
    if(await p.locator('html').getAttribute('lang')!==lang)await button('lang').tap()
    assert.equal(await value('B'),'4.44 kWh')
    assert.equal(await p.locator('html').getAttribute('dir'),lang==='ar'?'rtl':'ltr')
    await shot(p,lang+'-'+width)
   }
  }
  await button('go/desk').click()
  await p.locator('[data-d="add"]:visible').first().click()
  await p.locator('[data-d="new:6"]').click()
  await button('go/energy').click()
  assert.equal(await field(0).inputValue(),'١٫٥')
  assert.equal(await field(6).inputValue(),'8')
  const previous=await stored()
  await p.evaluate(()=>{
   const set=Storage.prototype.setItem
   Storage.prototype.setItem=function(k,v){
    if(k==='forma-energy-1')throw Error('quota')
    return set.call(this,k,v)
   }
  })
  await field(0).fill('9')
  await action('save').click()
  assert.match(await p.locator('#energy-status').innerText(),/Could not save/)
  assert.equal(await stored(),previous)
  await p.reload();await energy()
  const other=await p.context().newPage()
  await other.goto(root+'/energy')
  await other.waitForSelector('#energy-result')
  await field(0).fill('4')
  await action('save').click()
  const latest=await stored()
  await other.locator('[data-load="0"][data-period="0"]').fill('6')
  await other.locator('[data-energy=save]').click()
  assert.match(await other.locator('#energy-status').innerText(),/another tab/)
  assert.equal(await stored(),latest)
  await other.close()
  const layout=async s=>{
   await p.evaluate(desk=>localStorage.setItem('forma-layout-1',JSON.stringify({v:2,desk,cart:null,saved:[]})),s)
   await p.reload()
  }
  await layout(studioDesk(item(10)))
  await energy()
  assert.equal(await value('A'),'14.4 kWh')
  await field(11).fill('0')
  assert.equal(await value('A'),'11.52 kWh')
  await shot(p,'pair')
  await action('save').click()
  await layout(sample())
  await energy()
  assert.equal(await field(0).inputValue(),'4')
  await layout(studioDesk(item(10)))
  await energy()
  assert.equal(await field(11).inputValue(),'0')
  await layout({...sample(),items:[]})
  await p.waitForSelector('.enEmpty')
  await shot(p,'empty')
  await p.locator('.enEmpty button').click()
  await p.waitForSelector('#surface')
  await button('go/cart').click()
  await p.waitForSelector('.emptyCart')
  await button('go/kit').click()
  await button('add1').click()
  await p.waitForSelector('dialog[open] .rejection')
  await p.keyboard.press('Escape')
  await button('add0').click();await button('save').click()
  await p.waitForSelector('.sum')
  await p.locator('[data-a=checkout]').click()
  await p.waitForSelector('[data-a=placeOrder]')
  await p.keyboard.press('Escape')
  await p.evaluate(desk=>localStorage.setItem('forma-layout-1',JSON.stringify({v:2,desk,cart:desk,saved:[]})),sample())
  await p.goto(root+'/cart')
  await p.waitForSelector('.planner.result')
  await p.locator('[data-a=checkout]').click()
  await p.waitForSelector('[data-a=placeOrder]')
  console.log('energy, RTL, touch, keyboard, history, persistence, conflict, pair, empty, kit and cart passed')
  await p.context().close()
 }
}finally{await browser?.close();await server.close()}
