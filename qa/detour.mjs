import assert from 'node:assert/strict'
import {detour,crossings} from '../detour.ts'
import {routeFor} from '../wires.ts'
import {cost} from '../desk.ts'
export async function trial({mode,p,l,a,d,state,shot}){
 const bounds=async()=>p.evaluate(()=>{
 const el=document.querySelector('[data-d="wire:accept"]'),dock=document.querySelector('.deskDock')
 return [el.getBoundingClientRect().bottom,dock.getBoundingClientRect().top]})
 const base=await state(),edge=mode==='edge',w=n=>d('wire:'+n)
 const btn=n=>l('[data-d="wire:'+n+'"]')
 const length=async v=>{await w('length');await p.fill('#wireLength',v);await w('apply')}
 const closed=async()=>assert.equal(await p.locator('.routeCandidate').count(),0)
 const same=async()=>assert.deepEqual(await state(),base)
 assert.match(await l('.routeTop').innerText(),/Pulse Mini/)
 assert.equal(await p.locator('.wireHit').count(),1)
 await btn('solo').tap()
 assert.equal(await p.locator('.paths g').count(),1)
 await btn('avoid').tap();await same()
 if(edge)await shot('edge')
 await a('lang');assert.match(await l('.routePreview').innerText(),/المقترح/)
 if(mode==='inspect'){
 await shot('edge-ar');console.log('Arabic bottom and dock',await bounds())
 await a('lang');await length('٤٤');await w('avoid');await shot('edge-short');console.log('Short bottom and dock',await bounds());return
 }
 await w('dismiss');await same()
 await a('lang');await w('avoid');await length('٤٤');await closed()
 await w('avoid')
 const desk=(await state()).desk
 const q=detour(desk,desk.items[0])
 console.log('compare',await l('.routePreview').innerText())
 assert.match(await l('.routePreview').innerText(),/Short/)
 assert((await l('.routePreview').innerText()).includes(q.line.short+' cm'))
 await w('pick');await d('sel:2');await closed()
 await w('pick');await d('sel:0');await w('avoid')
 await w('plus');await closed()
 await d('undo');await w('avoid');await w('layout');await d('sel:2');await d('step:2');await w('mode');await closed()
 await d('undo');await w('pick');await d('sel:0')
 await w('avoid');await p.reload();await p.waitForSelector('.routing');await closed()
 await w('pick');await d('sel:0')
 await w('avoid')
 if(!edge){
 await btn('solo').tap()
 await shot('after')
 assert.match(await btn('accept').innerText(),/deficit/)
 for(const width of [1440,768,390,360]){
 await p.setViewportSize({width,height:width===1440?900:width===768?1024:width===390?844:800})
 for(const locale of ['en','ar']){
 await shot((locale==='ar'?'ar-':'')+(width===1440?'desktop':width===390?'mobile':width))
 assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 const [bottom,dock]=await bounds()
 console.log(width,locale,bottom,dock)
 if(width<=768)assert(bottom+12<=dock)
 else assert(bottom<=880 && await l(".routePreview").evaluate(el=>el.getBoundingClientRect().bottom<=innerHeight))
 assert.equal(await p.locator('.routePreview strong.short').count(),1)
 await a('lang')
 }}
 }
 await btn('accept').press('Enter')
 const applied=await state()
 assert.deepEqual(applied.desk.items[0].wire,q.wire)
 assert.equal(cost(applied.desk),cost(base.desk))
 assert.deepEqual(applied.cart,base.cart)
 assert.deepEqual(crossings(applied.desk,applied.desk.items[0]),[])
 assert.deepEqual(routeFor(applied.desk,applied.desk.items[0]),q.line)
 await d('undo');assert.deepEqual((await state()).desk,desk)
 await w('avoid');await btn('accept').tap()
 await d('name');await p.fill('#deskName','Bypass');await d('store')
 await p.reload();await p.waitForSelector('.routing')
 await w('layout');await d('sel:2');await d('step:2')
 await d('plans');await d('load:0')
 assert.deepEqual((await state()).desk,applied.desk)
 assert.deepEqual((await state()).cart,base.cart)
 await p.goBack();await p.goForward();await p.waitForSelector('#surface');await closed()
 if(!edge){
 const trapped=structuredClone(applied)
 const keyboard=trapped.desk.items.find(v=>v.d===3)
 keyboard.x=14;keyboard.y=20
 await p.evaluate(s=>localStorage.setItem('forma-layout-1',JSON.stringify(s)),trapped)
 await p.goto(new URL('/desk?view=cables',p.url()).href)
 await p.reload();await w('pick');await d('sel:0');await w('avoid')
 assert.match(await l('.routePreview').innerText(),/No route found/)
 assert.equal(await btn('accept').count(),0)
 await shot('unreachable')
 await w('dismiss');assert.deepEqual(await state(),trapped)
 }
 console.log('Manual route, cable length, Arabic input, solo, undo, restore and cart verified')
}
