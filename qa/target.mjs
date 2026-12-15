import assert from 'node:assert/strict'
import {upgrade} from '../upgrade.ts'
import {audit} from '../check.ts'
export async function trial({mode,p,l,a,d,state,shot}){
 const base=await state(),edge=mode==='edge'
 const up=n=>l('[data-d="up:'+n+'"]')
 const check=async()=>{
 const h=await p.evaluate(()=>history.state.upgrade)
 const from=base.saved[h.pair[h.side]].desk,target=h.versions?.[h.side].at(-1)??base.saved[h.pair[1-h.side]].desk
 const r=upgrade(from,target,h.owned[h.side])
 const report=audit(target)
 assert.equal(Number((await l('.upTotal strong').innerText()).replace(/\D/g,'')),r.total)
 assert.equal(await p.locator('.upLine').count(),r.buy.length)
 assert.equal(await p.locator('.findings button').count(),report.list.length)
 assert.deepEqual(await state(),base)
 return r.total
 }
 const tap=async op=>{await up(op).tap();return check()}
 await p.evaluate(()=>Object.defineProperty(navigator,'clipboard',{value:undefined,configurable:true}))
 await d('upgrade');assert.equal(await check(),4065)
 assert.equal(await tap('all'),1799)
 const copy=async(op,pattern)=>{
 await up(op).tap();await p.waitForSelector('dialog textarea')
 const msg=await l('dialog textarea').inputValue()
 console.log(msg)
 if(!edge){
 assert.match(msg,/Reuse|إعادة استخدام/)
 assert.match(msg,/Spare|فائض/)
 await shot(op==='copy'?'manual':'manual-ar',false)
 }
 assert.match(msg,pattern);assert.match(await l('dialog p').innerText(),/Automatic|تعذّر/)
 assert(await l('dialog textarea').evaluate(e=>e.selectionEnd===e.value.length))
 await a('close')
 }
 await copy('copy',/Blocker.*665/)
 await tap('see1')
 assert(await p.locator('[data-unit="3"][data-flag="soft"]').count())
 await tap('see0')
 if(!edge){
 assert.equal(await p.locator('.budgetFlag').count(),1)
 assert.equal(await p.locator('[data-flag="hard"]').count(),0)
 assert.equal(await p.locator('[data-flag="soft"]').count(),1)
 assert.match(await l('.soft').innerText(),/Short by 43.3/)
 }
 await shot(edge?'edge':'after')
 const smaller=l('[data-repair="smaller"]')
 assert.match(await smaller.innerText(),/1,799/)
 await tap('item0');assert.match(await smaller.innerText(),/999/)
 await tap('item0')
 await a('lang');await check()
 await smaller.locator('button').press('Enter');assert.equal(await check(),0)
 await copy('report',/تنبيه.*Grid 75/)
 if(!edge)assert.equal(await p.locator('.budgetFlag').count(),0)
 await p.reload();await p.waitForSelector('.upTotal');assert.equal(await check(),0)
 await p.goBack();await p.waitForSelector('.deskPair');await p.goForward();await p.waitForSelector('.upTotal');assert.equal(await check(),0)
 assert.equal(await tap('flip'),3265);assert.equal(await tap('all'),999)
 assert.equal(await tap('flip'),0);assert.equal(await tap('undo'),1799)
 await a('lang')
 await tap('see0')
 if(!edge){
 for(const width of [1440,768,390,360]){
 await p.setViewportSize({width,height:width===1440?900:width===768?1024:width===390?844:800})
 for(const locale of ['en','ar']){
 await shot((locale==='ar'?'ar-':'')+(width===1440?'desktop':width===390?'mobile':width))
 assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 await check();await a('lang')
 }}
 }
 await smaller.scrollIntoViewIfNeeded();await shot(edge?'edge-quote':'quote',false)
 await smaller.locator('button').tap();assert.equal(await check(),0)
 await shot(edge?'edge-zero':'zero')
 await tap('undo');await up('back').tap();await p.waitForSelector('.deskPair');assert.deepEqual(await state(),base)
 console.log('Target review matched independent quotes, manual reports, navigation, undo and preservation')
}
