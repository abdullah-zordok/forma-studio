import test from 'node:test'
import assert from 'node:assert/strict'
import {fresh,check,total,valid,change,devices,grams,stock} from '../domain.ts'
test('capability, plug, model, missing, bundled',()=>{
 assert.deepEqual(Array.from({length:8},(_,i)=>check(0,i)),['ok','function','included','ok','ok','function','plug','unknown'])
 assert.equal(total({...fresh(),a:[2,1]}),849)
})
test('config and migration',()=>{
 const k={...fresh(),a:[0,4],c:2,p:1,q:2}
 assert.equal(total(k),2294)
 assert.deepEqual(change(k,1).a,[0])
 assert.equal(stock(change(k,1)),0)
 assert.deepEqual(change(k,3).a,[])
 assert.equal(valid(k),true)
 for(const a of [[1],[0,0],[99],null])assert.equal(valid({...k,a}),false)
})
test('weight and missing value',()=>{
 assert.equal(grams(devices[0].weight),grams(devices[1].weight))
 assert.equal(devices[3].battery,null)
})
import {suggest,uses,goalValid,savedValid} from '../domain.ts'
test('budget proof for all whole-riyal thresholds through 1600',()=>{
 for(const use of uses)for(let limit=1;limit<=1600;limit++){
 const {best,over}=suggest({use,limit})
 assert(valid(best)&&stock(best))
 assert.equal(over,Math.max(0,total(best)-limit))
 assert.equal(over>0,limit<({work:629,travel:599,music:449})[use])
 }
 assert.equal(goalValid({use:'work',limit:0}),false)
 assert.equal(savedValid({name:'',kit:fresh(),goal:null}),false)
 assert.equal(suggest({use:'travel',limit:738}).best.a[0],3)
 assert.equal(suggest({use:'music',limit:1298}).best.a[0],5)
 assert.deepEqual(change({...fresh(),d:1,a:[5,3]},4).a,[3])
})
import {arrange,item,inspect,sample,cost,validDesk,insert,overlap} from '../desk.ts'
test('desk dimensions, union, rotated contact and clipping',()=>{
 const s=sample(),a=item(3),b=item(5,36)
 assert(!overlap(a,b))
 b.x=35
 assert(overlap(a,b))
 s.items=[a,b]
 assert.equal(inspect(s).free,3600-540-84+12)
 b.x=79
 assert.equal(inspect(s).free,3600-540-12)
 assert(!inspect(s).ok)
 b.x=36;b.turn=true
 assert(inspect(s).ok)
 s.items.push({...a})
 assert(!validDesk(s))
})
test('desk cart, charger, exact budget, malformed state and packing',()=>{
 const s=sample()
 assert(inspect(s).ok)
 assert.equal(cost(s),2465)
 assert.equal(insert(s,fresh()),null)
 assert.equal(insert(s,{...fresh(),d:1,c:2}),null)
 const extra=insert(s,{...fresh(),d:6,q:4,a:[9]})
 assert.equal(cost(extra),2465+479+79)
 assert(inspect(extra).power)
 assert(!inspect(extra).ok)
 s.limit=cost(s)
 assert(inspect(s).ok)
 s.limit--
 assert.equal(inspect(s).over,1)
 assert(!validDesk({...s,h:0}))
 assert(!validDesk({...s,items:[{...item(5),a:[9]}]}))
 assert(!validDesk({...s,items:[{...item(5),x:Infinity}]}))
 assert(!inspect({...s,items:[]}).ok)
 s.items[3].x=0;s.items[3].y=0
 assert(inspect(s).conflict.size>0)
 const packed=arrange(s)
 assert.equal(inspect(packed).conflict.size,0)
 assert.equal(arrange({...s,w:40,h:30}),null)
})

import {routeFor,distance,movement,resizeWires,moveNode,addBend} from '../wires.ts'
test('cable measurement, editing, limits, rotation, outlet and pricing',()=>{
 const s=sample(),p=s.items[3],price=cost(s)
 assert.equal(distance([{x:0,y:0},{x:3,y:4},{x:3,y:9}]),10)
 const initial=routeFor(s,p)
 assert.equal(initial.port,3)
 assert.equal(initial.short,0)
 assert.equal(addBend(s,p),1)
 assert.equal(routeFor(s,p).needed,initial.needed)
 moveNode(s,p,0,{x:-6,y:111})
 assert.deepEqual(p.wire.bends[0],{x:0,y:45})
 p.wire.length=10
 assert.equal(routeFor(s,p).short,Math.round((routeFor(s,p).needed-10)*10)/10)
 const old=routeFor(s,p).start
 p.turn=true
 assert.notDeepEqual(routeFor(s,p).start,old)
 s.w=54;resizeWires(s)
 assert(validDesk(s));assert.equal(cost(s),price)
 p.wire.length=0;assert(!validDesk(s));p.wire.length=100
 for(let i=0;i<5;i++)addBend(s,p)
 assert.equal(p.wire.bends.length,6);assert.equal(addBend(s,p),-1)
 s.items=s.items.filter(v=>v.d!==7)
 moveNode(s,p,-1,{x:22,y:12});assert.deepEqual(routeFor(s,p).end,{x:22,y:12})
 s.outlet.x=NaN;assert(!validDesk(s))
})
test('mouse area contact, overlap and edge independent of desk price',()=>{
 const s=sample()
 assert.equal(movement(s).bad,false)
 s.zone=24
 assert(movement(s).edge)
 assert.deepEqual(movement(s).hits,[3])
 assert.equal(cost(s),2465)
 s.zone=0
 assert.equal(movement(s),null)
 s.zone=123;assert(!validDesk(s))
 delete s.zone;s.items=s.items.filter(p=>p.d!==5)
 assert.equal(movement(s),null);assert(validDesk(s))
})
import {frameDesk,replaceFrame,dims,outside} from '../desk.ts'
import {lift,screen} from '../domain.ts'
test('screen base, overhang and horizontal collision',()=>{
 const base=item(8,16,5)
 const s={...sample(),w:54,h:40,items:[base]}
 assert.equal(outside(s,base),false)
 assert.equal(inspect(s).free,54*40-22*17)
 assert(overlap(base,item(5,2,4)))
 assert(!overlap(base,item(5,2,12)))
 s.w=53
 assert(outside(s,base))
 base.turn=true
 assert(outside(s,base))
 assert(!inspect(s).ok)
})
test('Frame configuration and replacement, independent AC, unique price',()=>{
 const v={...fresh(),d:8,a:[lift]}
 assert(screen(8));assert.equal(check(8,lift),'ok');assert.equal(check(0,lift),'model')
 assert.equal(check(8,2),'plug')
 assert(!valid({...v,a:[lift,lift]}))
 assert.equal(total(v),1228)
 const s=frameDesk(v)
 assert(inspect(s).ok)
 assert.deepEqual(dims(s.items[0]),[18,14])
 assert.equal(cost(s),2395)
 assert.equal(inspect(s).ports,2)
 assert.equal(inspect(s).draw,10)
 const wire=routeFor(s,s.items[0])
 assert.equal(wire.port,null)
 moveNode(s,s.items[0],-1,{x:12,y:1})
 assert.deepEqual(s.mains,{x:12,y:1})
 assert.equal(s.outlet,undefined)
 assert.equal(routeFor(s,s.items[1]).port,1)
 const next=replaceFrame(s,8,9)
 assert.equal(cost(next),3195)
 assert(inspect(next).ok)
 assert.equal(cost(s),2395)
 assert.equal(replaceFrame({...s,items:[...s.items,item(9)]},8,9),null)
 assert.equal(insert(s,v),null)
 assert.equal(arrange({...s,w:40,h:30}),null)
})

import {difference,assess} from '../desk-diff.ts'
test('same scale bounds, BOM, reversible changes and old desks',()=>{
 const a=sample(),b=frameDesk({...fresh(),d:9,a:[lift]}),original=structuredClone([a,b])
 const diff=difference(a,b),opposite=difference(b,a)
 assert.equal(diff.width,100);assert.equal(diff.depth,55)
 assert.equal(diff.price,730);assert.equal(diff.free,inspect(b).free-inspect(a).free)
 assert.equal(diff.shared.length,3);assert.equal(diff.added.length,2)
 assert.deepEqual(diff.added,opposite.removed)
 assert.equal(opposite.cable,-diff.cable)
 assert.deepEqual([a,b],original)
 assert.deepEqual(difference(a,a).added,[])
})
test('warnings address the correct device and never change desk cost',()=>{
 const s=sample(),before=cost(s)
 s.items[0].wire={length:1,bends:[]}
 assert(assess(s).targets.has(0));assert(assess(s).ok)
 s.items[1].x=4;s.items[1].y=10
 assert(assess(s).targets.has(2));assert(!assess(s).ok)
 assert.equal(cost(s),before)
 assert(!assess({...s,items:[]}).ok)
})


import {review,revise,progress} from '../guide-state.ts'
test('guide migration and monitor swap keep independent checks',()=>{
 const s=frameDesk({...fresh(),d:8,a:[lift]}),legacy={name:'Work',desk:s}
 assert.deepEqual(progress(legacy).done,[])
 const p={...legacy,progress:{done:[8,3,5,7]}}
 assert(review(p).complete)
 const next=revise(p,replaceFrame(s,8,9))
 assert.deepEqual(next.progress.done,[3,5,7])
 assert.deepEqual(next.progress.removed,[8]);assert.equal(next.progress.delta,800)
 assert.deepEqual(next.progress.changed[9],['added'])
 assert(!review(next).complete);assert(review(p).complete)
 assert.deepEqual(revise(next,next.desk).progress,next.progress)
})
test('guide checks follow geometry, accessory, warnings and cable endpoints',()=>{
 const desk=sample(),plan={desk,name:'Desk',progress:{done:[0,2,7,3,5,5,99]}}
 const moved=structuredClone(desk);moved.items[2].x+=1
 assert.deepEqual(revise(plan,moved).progress.done,[])
 const wired=structuredClone(desk);wired.items[0].wire={length:1,bends:[]}
 assert.deepEqual(revise(plan,wired).progress.done,[2,7,3,5])
 assert(review({...plan,desk:wired}).blocked)
 const kit=structuredClone(desk);kit.items[0].a=[3]
 assert.deepEqual(revise(plan,kit).progress.done,[2,7,3,5])
 assert(!review({...plan,desk:{...desk,limit:1}}).complete)
 assert(!review({...plan,desk:{...desk,items:[]}}).complete)
 assert.deepEqual(progress({...plan,progress:{done:'invalid'}}).done,[])
})


import {balance,studioDesk,spacing,products,removePart} from '../desk.ts'
const pairKit={...fresh(),d:10}
test('Pulse pair is atomic, uniquely billed and independent of legacy desks',()=>{
 const s=studioDesk(pairKit),before=removePart(s,11)
 assert(validDesk(s));assert(inspect(s).ok)
 assert.equal(cost(s),3265);assert.equal(cost(s)-cost(before),1099)
 assert.equal(products(s).length,5);assert.equal(inspect(s).ports,4)
 assert.deepEqual(difference(before,s).added,['Pulse Duo'])
 assert.equal(insert(s,pairKit),null)
 assert(!validDesk({...s,items:s.items.slice(0,-1)}))
 assert(!valid({...pairKit,d:11}));assert(validDesk(sample()))
 const bad=structuredClone(s);bad.items.at(-1).c=2;assert(!validDesk(bad))
 const wired=assess(s).lines.filter(x=>x.d>=10)
 assert.equal(wired.length,2);assert.notEqual(wired[0].port,wired[1].port)
 assert.equal(wired[0].length,180)
})
test('Pulse spacing, symmetric placement, contact and selective review',()=>{
 const s=studioDesk(pairKit),wider=replaceFrame(s,8,9)
 assert.equal(spacing(s).cm,76)
 assert(inspect(wider).conflict.has(10));assert(inspect(wider).conflict.has(11))
 const fixed=balance(wider);assert(fixed&&inspect(fixed).ok)
 assert.equal(cost(fixed),4065);assert.equal(balance({...s,w:55}),null)
 const changed=structuredClone(s);changed.items.at(-1).x++
 assert.deepEqual(revise({desk:s,name:'Studio',progress:{done:[10,11]}},changed).progress.done,[10])
 changed.items.at(-1).x=110;assert(inspect(changed).edge.has(11))
 const odd=insert({w:75,h:50,items:[],limit:1200},pairKit)
 assert(validDesk(odd));assert.equal(spacing(odd).a.x+spacing(odd).b.x,75)
})


import {audit,checkSample,fixes} from '../check.ts'
test('preflight keeps originals, resolves multiple faults, respects locks and quotes savings',()=>{
 const s=checkSample(),original=structuredClone(s)
 const report=audit(s)
 assert(validDesk(s));assert.equal(report.hard,4)
 assert.deepEqual(report.list.map(v=>v.reason),['overlap','overlap','ports','watts','short','balance'])
 const opts=fixes(s,report.list[0])
 assert.equal(opts.find(v=>v.action==='smaller').delta,-800)
 assert(!fixes(s,report.list[0],[10]).some(v=>v.action==='align'))
 const aligned=opts.find(v=>v.action==='align').desk
 assert.equal(audit(aligned).list.length,3)
 const external=fixes(aligned,audit(aligned).list[0])[0]
 assert.equal(external.delta,-269)
 const corrected=fixes(external.desk,audit(external.desk).list[0])[0]
 assert.equal(corrected.action,'direct');assert.equal(corrected.remaining,0)
 assert.deepEqual(s,original)
})
test('legacy desk, insufficient room, exact cable length and allowance',()=>{
 const s=sample()
 assert.equal(audit(s).list.length,0)
 const p=s.items[0]
 p.wire={length:Math.ceil(routeFor(s,p).needed),auto:true,bends:[]}
 const issue=audit(s,10).list.find(p=>p.reason==='reserve')
 assert(issue);assert.equal(audit(s).list.length,0)
 assert.deepEqual(fixes(s,issue,[0],10),[])
 const narrow={w:40,h:30,limit:5000,items:[item(9,0,0)]}
 assert.equal(audit(narrow).list[0].reason,'edge')
 assert.deepEqual(fixes(narrow,audit(narrow).list[0]),[])
 assert.equal(audit({...narrow,items:[]}).list[0].reason,'empty')
})


test('preflight matches a remaining cable warning to its replacement and never changes cable stock',()=>{
 const s=checkSample()
 delete s.items.find(p=>p.d===3).wire
 s.items[0].wire={length:1,auto:true,bends:[]}
 const issue=audit(s).list.find(p=>p.reason==='overlap')
 const smaller=fixes(s,issue).find(f=>f.action==='smaller')
 assert(smaller);assert.equal(smaller.desk.items[0].wire.length,1)
 assert(audit(smaller.desk).list.some(p=>p.key==='short-8'))
 assert(!fixes(s,issue,[9]).some(f=>f.action==='smaller'))
})


import {relocate,settings,roomier,shift,copyName} from '../relocate.ts'
test('transfer honors fixed coordinates, reports unplaced hardware and preserves originals',()=>{
 const src=studioDesk(pairKit),old=structuredClone(src)
 const opt=settings(40,30);opt.locks=[7]
 const fail=relocate(src,opt)
 assert(!fail.ok);assert(fail.missed.includes(7));assert(fail.missed.includes(8))
 assert.equal(fail.price,cost(src));assert.deepEqual(src,old)
 const [w,h]=roomier(src,opt)
 const next=relocate(src,{...opt,w,h})
 assert(next.ok);assert.deepEqual(next.target.items.find(p=>p.d===7),src.items.find(p=>p.d===7))
 assert.equal(shift(src,{...opt,w,h},7,1),null)
 assert.throws(()=>relocate(src,settings(39,30)))
 assert.equal(copyName('A',80,45,['A · 80×45']),'A · 80×45 (2)')
})
test('transfer adjusts routes and recalculates cost once for the speaker pair',()=>{
 const s=studioDesk(pairKit),o=settings(100,55)
 o.omit=[10,11]
 const r=relocate(s,o)
 assert(r.ok);assert.equal(r.delta,-1099);assert.equal(r.lines.filter(l=>!l.after).length,2)
 assert(r.lines.some(l=>l.after&&l.before.needed!==l.after.needed))
 assert.equal(r.target.items.filter(p=>p.d===7).length,1)
})


import {upgrade} from '../upgrade.ts'
test('upgrade excludes hypothetical resale and accounts for the pair only once',()=>{
 const a=studioDesk(item(10)),b=replaceFrame(a,8,9),copy=structuredClone([a,b])
 const r=upgrade(a,b)
 assert.equal(r.net,800);assert.equal(r.total,1799);assert.equal(r.spare[0].d,8)
 assert.equal(upgrade(b,a).total,999)
 assert.equal(upgrade(a,a).total,0)
 assert.equal(upgrade(a,b,[]).total,cost(b))
 assert.equal(r.keep.filter(u=>u.d===10).length,1)
 assert.deepEqual([a,b],copy)
})
test('upgrade matches exact variants and consumes compatible extras once',()=>{
 const a=frameDesk({...fresh(),d:8,a:[lift]}),b=frameDesk({...fresh(),d:9,a:[lift]})
 assert.equal(upgrade(a,b).total,1799)
 const old=sample(),next=structuredClone(old)
 next.items[0].p=1;next.items[1].c=0
 assert.equal(difference(old,next).added.length,2)
 assert.equal(upgrade(old,next).total,total(next.items[0])+total(next.items[1]))
 const double=structuredClone(b);double.items[0].q=2
 const r=upgrade(a,double)
 assert.equal(r.buy.filter(u=>u.a===lift).length,1)
 assert.equal(r.total+r.saved,cost(double))
 assert.equal(upgrade(a,b,[1,1]).total,cost(b)-229)
})

import {targetReview} from '../target.ts'
test('target repairs reprice from ownership, not the difference in desk value',()=>{
 const from=studioDesk(item(10)),to=balance(replaceFrame(from,8,9))
 to.limit=3400
 to.items.find(x=>x.d===3).wire={length:5,bends:[]}
 const initial=structuredClone([from,to])
 for(const owned of [[],[1,2,3,4],[0,1,2,3,4]]){
 const view=targetReview(from,to,owned,0)
 assert.equal(view.report.hard,1)
 assert.equal(view.report.list[1].reason,'short')
 assert.deepEqual(view.r,upgrade(from,to,owned))
 const option=view.options.find(o=>o.fix.action==='smaller')
 assert.equal(option.fix.delta,-800)
 assert.equal(option.change,owned.includes(0)?-1799:-800)
 assert.deepEqual(option.next,upgrade(from,option.fix.desk,owned))
 assert.equal(option.after.hard,0)
 assert.equal(option.after.list[0].reason,'short')
 if(owned.length===5)assert.equal(option.next.total,0)
 }
 assert.deepEqual(initial,[from,to])
})
test('target check for identical desks and overlap uses independent quote per proposal',()=>{
 const s=sample(),bad=structuredClone(s)
 bad.items[1].x=bad.items[0].x
 const all=[0,1,2,3,4]
 assert.equal(targetReview(s,s,all).r.total,0)
 const view=targetReview(s,bad,all,0)
 assert(view.options.length)
 for(const o of view.options)assert.deepEqual(o.next,upgrade(s,o.fix.desk,all))
})

import {appendCopy,retention,suggestName,available} from '../retain.ts'
test('retention creates a separate named plan with no ownership and no stale write',()=>{
 const from=studioDesk(item(10)),to=balance(replaceFrame(from,8,9)),owned=[0,1,2,3,4]
 const v=retention(from,to,from,owned)
 assert.equal(v.after.total,0);assert.equal(v.before.total,1799)
 assert(v.changed.has(8)&&v.changed.has(9))
 const saved=[{desk:to,name:'Original · Revised'}],base={v:2,desk:to,cart:from,saved},raw=JSON.stringify(base)
 assert.equal(suggestName('Original','Revised',saved),'Original · Revised 2')
 assert(!available(' ORIGINAL · revised ',saved));assert(!available(' ',saved))
 assert(suggestName('a'.repeat(32),'Revised',saved).length<=32)
 assert.equal(appendCopy(raw,raw+' ',from,'New','id'),null)
 assert.equal(appendCopy(raw,raw,{...to,w:-1},'New','id'),null)
 const x=appendCopy(raw,raw,from,'New','id'),result=JSON.parse(x.value)
 assert.deepEqual(result.saved.pop(),{name:'New',desk:from,guideId:'id'})
 assert.deepEqual(result,base)
 assert.equal(appendCopy(x.value,x.value,from,'Duplicate','id'),null)
})

import {crosses,crossings,detour} from '../detour.ts'
test('open rectangles allow grazing, corners and edge-following, detect strict entries',()=>{
 const hit=(x,y,u,v)=>crosses({x,y},{x:u,y:v},[3,3,7,7])
 assert(!hit(0,3,8,3));assert(!hit(7,9,7,1));assert(!hit(0,6,6,0))
 assert(hit(3,3,7,7));assert(hit(5,5,5,5));assert(!hit(3,3,3,3))
 assert(hit(8,3.000001,0,3.000001))
})
test('Port 4 detour preserves manual wire, device values and preflight semantics',()=>{
 const s=sample(),p=s.items[0]
 s.items[1].y=11;p.wire={length:44,bends:[]}
 const old=structuredClone(s)
 assert.deepEqual(crossings(s,p),[2])
 assert.equal(routeFor(s,p).needed,43.6)
 assert(!audit(s).list.some(x=>x.reason==='short'))
 const q=detour(s,p)
 assert.deepEqual(s,old);assert(q.line.short>0)
 p.wire=q.wire;assert.deepEqual(routeFor(s,p),q.line);assert.deepEqual(crossings(s,p),[])
 assert.equal(cost(s),cost(old));assert(validDesk(s));assert(q.wire.bends.length<=6)
 assert(audit(s).list.some(x=>x.reason==='short'))
})
test('rotated obstacles, multiple footprints, external outlet, inaccessible and clipped endpoints',()=>{
 const p={...item(5,0,20),wire:{length:10,bends:[]}}
 const s={...sample(),items:[p,{...item(2,20,8),turn:true},item(0,45,10)],outlet:{x:80,y:20}}
 assert.deepEqual(crossings(s,p),[2,0])
 const q=detour(s,p)
 assert(q.line.short>0);assert(q.line.bends.length<=6)
 assert.deepEqual(crossings(s,{...p,wire:q.wire}),[])
 s.outlet={x:21,y:20};assert.equal(detour(s,p),null)
 s.outlet={x:20,y:20};assert(detour(s,p))
 p.x=90;assert.equal(detour(s,p),null)
})
test('screen routes to mains and regards Port 4 as an obstacle',()=>{
 const s=frameDesk({...fresh(),d:8}),p=s.items[0],hub=s.items[3]
 p.wire={length:150,bends:[]};hub.x=67;hub.y=4;s.mains={x:90,y:8}
 assert.deepEqual(crossings(s,p),[7])
 const q=detour(s,p)
 assert.equal(q.line.port,null);assert.deepEqual(q.line.end,s.mains)
 assert.deepEqual(crossings(s,{...p,wire:q.wire}),[])
})

import {parseTrip,estimate,defaults} from '../listening.ts'
test('Arc trip single-charge demand and catalogue times',()=>{
 const plan=parseTrip(defaults).plan
 const [one,pro,air]=[0,1,4].map(i=>estimate(plan,devices[i].battery))
 assert.equal(one.gap,0);assert.equal(one.stop,null)
 assert.equal(pro.gap,18*3600);assert.equal(air.gap,-10*3600)
 assert.deepEqual(air.stop,{day:6,elapsed:7200})
 assert.equal(air.cap,274)
 for(const h of [null,undefined,Infinity,NaN,0,-1])assert.equal(estimate(plan,h),null)
})
test('Arc trip zero, day boundary, seconds, Arabic numerals and malformed values',()=>{
 const plan=parseTrip(['٧','٦','١','٠']).plan
 assert.equal(plan.daily,21660);assert.deepEqual(estimate(plan,42).stop,{day:1,elapsed:0})
 const fraction=estimate(parseTrip(['۱','۰','۲۶','۱']).plan,42)
 assert.equal(fraction.available,1512);assert.equal(fraction.gap,-48)
 assert.deepEqual(estimate(parseTrip(['3','1','0','100']).plan,2).stop,{day:2,elapsed:3600})
 for(const values of [['','2','0','50'],['1','24','1','0'],['1','0','0','0'],['1','1','60','0'],['0','5','1','45'],['1','0','2','101'],['1','0','2','-1'],['1e1','0','2','1'],['1','6.5','0','1']])assert.equal(parseTrip(values).plan,null)
})

import {evaluateWorkspace,logical,readSize} from '../workspace.ts'
test('Frame equivalence, exact limit and single pixel overflows',()=>{
 const setup=['960','1080','944','720','100','200']
 const q=evaluateWorkspace(setup)
 assert.deepEqual(q.results.map(x=>[x.w,x.h,x.dx,x.dy,x.ok]),[[1920,1080,0,0,true],[1920,1080,0,0,true]])
 assert.deepEqual(q.results.map(x=>x.best),[100,200])
 const over=evaluateWorkspace(['٩٦١','١٠٨١','٩٤٤','٧٢٠','100','200'])
 assert(over.results.every(x=>x.dx===-1&&x.dy===-1&&!x.ok))
 assert.equal(over.results[0].best,undefined)
})
test('Frame independent scales round down both dimensions and reject malformed inputs',()=>{
 assert.deepEqual(logical('1920 × 1080',133),{w:1443,h:812})
 assert.deepEqual(logical('3840 × 2160',175),{w:2194,h:1234})
 assert.equal(logical('missing',100),null)
 assert.equal(logical('1920 × 1080',0),null)
 for(const raw of ['','0','-3','55.5','١٤e٢','10000','+8','١ ٥'])assert.equal(readSize(raw),null)
 assert.equal(evaluateWorkspace(['1','2','3','4','0','100']),null)
 assert.equal(readSize('۱۲۴'),124)
})
