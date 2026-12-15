import {preview} from 'vite'
import {chromium} from 'playwright'
import {existsSync} from 'node:fs'
import {execSync} from 'node:child_process'
import assert from 'node:assert/strict'
const mode=process.argv[2]
if(mode==='final'||mode==='edge'){
 execSync('npm test',{stdio:'inherit'})
 execSync('npm run build',{stdio:'inherit'})
}
let port=4718
const start=()=>preview({preview:{host:'127.0.0.1',port,strictPort:true}})
const server=await start().catch(e=>{if(!['EACCES','EADDRINUSE'].includes(e.code))throw e;port=14718;return start()})
const local=process.env.LOCALAPPDATA+'/ms-playwright/chromium_headless_shell-1248/chrome-headless-shell-win64/chrome-headless-shell.exe'
let browser
try{
 console.log('trial',mode,'port',port)
 browser=await chromium.launch({executablePath:existsSync(local)?local:undefined,args:['--enable-unsafe-swiftshader']})
 const context=await browser.newContext({viewport:{width:360,height:800},hasTouch:true,reducedMotion:'reduce'})
 const p=await context.newPage()
 const errors=[]
 p.setDefaultTimeout(11000)
 p.on('pageerror',e=>errors.push(e.message))
 p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
 const l=s=>p.locator(s).first()
 const act=async(attr,n)=>l((await l('dialog').isVisible()?'dialog ':'')+'[data-'+attr+'="'+n+'"]:visible').click()
 const a=n=>act('a',n),d=n=>act('d',n)
 const state=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('forma-layout-1')))
 const shot=async(name,top=true)=>{
 await p.evaluate(async top=>{await document.fonts.ready;if(top)scrollTo(0,0)},top)
 await p.mouse.move(1,1)
 await p.screenshot({path:process.env.FORMA_ROUND16?'qa/round16/thirteen-'+name+'.png':(mode==='previous'&&process.env.FORMA_ROUND15?'qa/round15/retain-':mode==='previous'?'qa/round14/retain-':'qa/round13/')+name+'.png'})
 console.log(name,await p.evaluate(()=>[innerWidth,document.documentElement.scrollWidth]))
 }
 await p.goto('http://127.0.0.1:'+port+'/')
 await p.waitForSelector('#viewer canvas')
 assert.equal(await state(),null)
 await a('lang');await a('open10');await d('studio');await d('studioStart')
 await d('name');await p.fill('#deskName','Studio North');await d('store')
 await d('cart');await a('go/desk')
 await d('sel:8');await d('swap');await d('swapApply');await d('balance');await d('applyBalance')
 await d('settings');await p.fill('#db','3400');await d('resize')
 await d('wire:mode');await d('sel:3');await d('wire:length');await p.fill('#wireLength','5');await d('wire:apply');await d('wire:layout')
 await d('name');await p.fill('#deskName','Studio Wide');await d('store')
 await d('duo');await p.waitForSelector('.deskPair')
 console.log(await l('.deltas').innerText())
 if(mode==='before'){
 await p.setViewportSize({width:1440,height:900})
 await d('upgrade');await d('up:all');await d('up:see0');await l('[data-repair=smaller] button').click();await shot('before')
 console.log(await l('.upInventory').innerText())
 }else{
 const {trial}=await import('./retain.mjs')
 await trial({mode,p,l,a,d,state,shot})
 }
 assert.deepEqual(errors,[])
}finally{await browser?.close();await server.close()}

if(mode==='final'){
 process.env.FORMA_ROUND13='1'
 execSync('node qa/ten.mjs previous',{stdio:'inherit'})
 execSync('node qa/eleven.mjs previous',{stdio:'inherit'})
 execSync('node qa/twelve.mjs previous',{stdio:'inherit'})
 await import('./smoke.mjs')
}

