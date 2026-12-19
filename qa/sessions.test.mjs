import assert from 'node:assert/strict'
import test from 'node:test'
import {sample,item,studioDesk,inspect} from '../desk.ts'
import {compareModes,measure,initialModes,restoreModes,copyMode} from '../sessions.ts'
const mode=(...ids)=>({activity:'work',ids})
test('sample desk, source and destination differences, no input mutation',()=>{
 const d=sample(),start=structuredClone(d)
 const v=compareModes(d,initialModes(d))
 assert.deepEqual(v.added,[2]);assert.deepEqual(v.removed,[0]);assert.deepEqual(v.shared,[7,3,5])
 assert.equal(v.first.draw,19);assert.equal(v.second.draw,28);assert.equal(v.delta,9)
 assert.equal(v.first.ports,3)
 assert.deepEqual(d,start)
})
test('pair uses both 12 W ports, monitor consumes only AC. No phantom load on missing half',()=>{
 const s=studioDesk(item(10))
 const v=measure(s,mode(10,7,8))
 assert.deepEqual([v.count,v.ports,v.draw,v.ac,v.total],[3,2,24,26,50])
 const broken=measure({...s,items:s.items.filter(x=>x.d!==11)},mode(10))
 assert.deepEqual(broken.missing,[10]);assert.equal(broken.total,0)
})
test('USB conflicts apply only to Port 4. Empty and missing retain requirements',()=>{
 const d=sample();d.items.push(item(1))
 const all=measure(d,mode(0,1,2,3,5,7))
 assert.equal(all.power,inspect(d).power);assert.equal(all.power,true)
 assert.equal(all.draw,49);assert.equal(all.ports,5)
 assert.equal(measure(d,mode(0,1,2,3,5)).power,false)
 assert.deepEqual(measure(d,mode(8)).missing,[8])
 assert.equal(measure(d,mode()).total,0)
})
test('copy, restore and reject invalid IDs, duplicate physical sides and invalid activity',()=>{
 const desk=sample(),m=initialModes(desk)
 const copy=copyMode(m,0)
 assert.equal(compareModes(desk,copy).delta,0)
 copy[1].ids.pop();assert.notDeepEqual(copy[1].ids,m[0].ids)
 assert.deepEqual(restoreModes(JSON.stringify({version:1,modes:m}),desk),m)
 for(const x of [mode(10,11),mode(5,5),mode(-1),mode('0'),{activity:'x',ids:[]},null])
 assert.throws(()=>restoreModes(JSON.stringify({version:1,modes:[x,m[1]]}),desk))
})
