import {createServer} from 'node:http'
import {once} from 'node:events'
import {chromium} from 'playwright'
import {existsSync,readFileSync,writeFileSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
import {resolve,sep,extname} from 'node:path'
import assert from 'node:assert/strict'
const [name,out]=process.argv.slice(2)
const dir=resolve(name.startsWith('baseline')?out+'/before':'dist')
const cache=new Map()
const server=createServer((req,res)=>{
 const route=new URL(req.url,'http://localhost').pathname
 const file=resolve(dir,'.'+(extname(route)?route:'/index.html'))
 if(!file.startsWith(dir+sep)||!existsSync(file)){res.writeHead(404);return res.end()}
 if(!cache.has(file))cache.set(file,gzipSync(readFileSync(file)))
 const data=cache.get(file)
 const type={'.js':'text/javascript','.woff2':'font/woff2','.css':'text/css','.svg':'image/svg+xml','.html':'text/html; charset=utf-8'}[extname(file)]
 res.writeHead(200,{'Content-Type':type,'Cache-Control':'no-store','Content-Encoding':'gzip','Content-Length':data.length})
 res.end(data)
}).listen(5718,'127.0.0.1')
await once(server,'listening')
let browser
try{
 const chrome='C:/Program Files (x86)/Google/Chrome/Application/chrome.exe'
 browser=await chromium.launch({executablePath:chrome,args:['--enable-unsafe-swiftshader','--disable-background-networking']})
 const runs=[]
 for(const path of ['/','/','/','/desk','/cart']){
  const ctx=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:1})
  const p=await ctx.newPage()
  const cdp=await ctx.newCDPSession(p)
  await cdp.send('Network.enable')
  await cdp.send('Network.setCacheDisabled',{cacheDisabled:true})
  await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:100,downloadThroughput:500000,uploadThroughput:500000,connectionType:'cellular4g'})
  await cdp.send('Emulation.setCPUThrottlingRate',{rate:4})
  await p.addInitScript(()=>{
   const m=window.metrics={cls:0,draws:0}
   for(const type of ['largest-contentful-paint','layout-shift'])new PerformanceObserver(list=>{
    for(const e of list.getEntries()){
     if(type==='largest-contentful-paint'){m.lcp=e.startTime;m.element=e.element?.tagName}
     else if(!e.hadRecentInput)m.cls+=e.value
    }
   }).observe({type,buffered:true})
   const draw=CanvasRenderingContext2D.prototype.drawImage
   CanvasRenderingContext2D.prototype.drawImage=function(...args){
    const result=draw.apply(this,args)
    if(this.canvas.parentElement?.id==='viewer'&&args[0] instanceof HTMLCanvasElement){
     if(!m.draws++){m.draw=performance.now();requestAnimationFrame(()=>requestAnimationFrame(()=>m.frame=performance.now()))}
    }
    return result
   }
   const observer=new MutationObserver(()=>{
    if(document.querySelector('.studio h1')){m.title=performance.now();observer.disconnect()}
   })
   observer.observe(document,{subtree:true,childList:true})
  })
  await p.goto('http://127.0.0.1:5718'+path)
  if(path==='/')await p.waitForFunction(()=>window.metrics.frame)
  else await p.waitForSelector(path==='/desk'?'#surface':'.emptyCart')
  await p.waitForLoadState('networkidle')
  await p.evaluate(()=>document.fonts.ready)
  const data=await p.evaluate(()=>{
   const resources=performance.getEntriesByType('resource').map(e=>[e.name.split('/').at(-1),Math.round(e.startTime),Math.round(e.responseEnd),e.encodedBodySize,e.transferSize])
   const js=resources.filter(x=>x[0].endsWith('.js'))
   return {...window.metrics,fcp:performance.getEntriesByName('first-contentful-paint')[0].startTime,js:js.reduce((s,x)=>s+x[3],0),transfer:js.reduce((s,x)=>s+x[4],0),resources}
  })
  if(path==='/'){
   assert.equal(await p.locator('.studio h1').innerText(),'Arc One')
   assert.equal(await p.locator('#viewer .pin:visible').count(),3)
   assert(await p.locator('.brandF').evaluate(e=>e.complete&&e.naturalWidth>0))
  }
  if(!runs.some(x=>x.path===path))await p.screenshot({path:out+'/'+name+'-'+(path.slice(1)||'home')+'.png'})
  runs.push({path,...data})
  console.log(path,data.fcp,data.lcp,data.element,data.draw,data.frame,data.cls,data.js)
  await ctx.close()
 }
 const medians={}
 for(const key of ['fcp','lcp','title','draw','frame','cls','js','transfer'])medians[key]=runs.slice(0,3).map(x=>x[key]).sort((a,b)=>a-b)[1]
 writeFileSync(out+'/'+name+'.json',JSON.stringify({chrome:browser.version(),medians,runs},null,2))
}finally{await browser?.close();server.close()}
