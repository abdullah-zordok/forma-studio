import {preview} from 'vite'
import {chromium} from 'playwright'
import {existsSync} from 'node:fs'
import {execSync} from 'node:child_process'
import assert from 'node:assert/strict'
const mode=process.argv[2]
if(mode!=='before'&&mode!=='previous'){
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
 const p=await browser.newPage({viewport:{width:360,height:800},hasTouch:true,reducedMotion:'reduce'})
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
 await p.screenshot({path:process.env.FORMA_ROUND16?'qa/round16/eleven-'+name+'.png':(mode==='previous'&&process.env.FORMA_ROUND14?'qa/round14/upgrade-':mode==='previous'&&process.env.FORMA_ROUND15?'qa/round15/upgrade-':mode==='previous'?(process.env.FORMA_ROUND13?'qa/round13/upgrade-':'qa/round12/upgrade-'):'qa/round11/')+name+'.png'})
 console.log(name,await p.evaluate(()=>[innerWidth,document.documentElement.scrollWidth]))
 }
 await p.goto('http://127.0.0.1:'+port+'/')
 await p.waitForSelector('#viewer canvas')
 assert.equal(await state(),null)
 await a('lang');await a('open10');await d('studio');await d('studioStart')
 await d('name');await p.fill('#deskName','Studio North');await d('store')
 await d('cart');await a('go/desk')
 await d('sel:8');await d('swap');await d('swapApply');await d('balance');await d('applyBalance')
 await d('name');await p.fill('#deskName','Studio Wide');await d('store')
 await d('duo');await p.waitForSelector('.deskPair')
 console.log(await l('.deltas').innerText())
 if(mode==='before'){
 await p.setViewportSize({width:1440,height:900})
 await shot('before')
 }else{
 const {trial}=await import('./upgrade.mjs')
 await trial({mode,p,l,a,d,state,shot})
 }
 assert.deepEqual(errors,[])
}finally{await browser?.close();await server.close()}

if(mode==='final'){
 execSync('node qa/ten.mjs previous',{stdio:'inherit'})
 process.env.FORMA_ROUND11='1'
 await import('./smoke.mjs')
}

