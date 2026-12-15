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
 await p.screenshot({path:process.env.FORMA_ROUND16?'qa/round16/fifteen-'+name+'.png':'qa/round15/'+name+'.png'})
 console.log(name,await p.evaluate(()=>[innerWidth,document.documentElement.scrollWidth]))
 }
 await p.goto('http://127.0.0.1:'+port+'/')
 await p.waitForSelector('#viewer canvas')
 assert.equal(await state(),null)
 await a('lang');await a('color2');await a('pad1');await a('go/compare')
 const kit=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('forma-1')))
 if(mode==='before'){
 await shot('before')
 console.log(await l('table').innerText(),(await kit()).k)
 await a('open4');await p.goBack();await p.waitForSelector('table');console.log('After back', (await kit()).k)
 }else{
 const {trial}=await import('./trip.mjs')
 await trial({mode,p,l,a,d,state,shot,kit})
 }
 assert.deepEqual(errors,[])
}finally{await browser?.close();await server.close()}

if(mode==='final'){
 process.env.FORMA_ROUND15='1'
 execSync('node qa/ten.mjs previous',{stdio:'inherit'})
 execSync('node qa/eleven.mjs previous',{stdio:'inherit'})
 execSync('node qa/twelve.mjs previous',{stdio:'inherit'})
 execSync('node qa/thirteen.mjs previous',{stdio:'inherit'})
 execSync('node qa/fourteen.mjs previous',{stdio:'inherit'})
 await import('./smoke.mjs')
}





