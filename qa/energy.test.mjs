import test from 'node:test'
import assert from 'node:assert/strict'
import {calculate,defaults,decode,loadWatts,parseField} from '../energy.ts'
import {inspect,sample,studioDesk,item} from '../desk.ts'

test('actual desk, fixed-point contributions, per-plan days',()=>{
 const s=sample(),v=defaults()
 assert.equal(inspect(s).draw,37)
 assert.deepEqual(calculate(s,v).map(x=>x.kwh),[8.88,6.66])
 v[0].hours[0]='١٫٢٥';v[0].days='۲'
 const [a,b]=calculate(s,v)
 assert.equal(a.kwh,0.4705)
 assert.equal(a.rows[0].kwh,0.0225)
 assert.equal(b.kwh,6.66)
 assert.equal(calculate({...s,items:[]},v)[0].kwh,0)
})
test('one wattage per physical speaker, no charger duplication, separate AC',()=>{
 const s=studioDesk(item(10)),v=defaults()
 assert.deepEqual([7,8,9,10,11].map(loadWatts),[0,26,56,12,12])
 assert.equal(calculate(s,v)[0].kwh,(inspect(s).draw+26)*8*30/1000)
 v[0].hours[10]='0';v[0].hours[11]='0.01';v[0].days='1'
 assert.deepEqual(calculate(s,v)[0].rows.filter(x=>x.d>=10).map(x=>x.kwh),[0,0.00012])
})
test('invalid fields withhold totals only for the affected plan',()=>{
 const v=defaults()
 for(const text of ['','24.01','-1','0.111','1e2','NaN','<b>'])assert.equal(parseField(text),null)
 for(const text of ['0','366','1.5','-1'])assert.equal(parseField(text,true),null)
 assert.equal(parseField('٣٦٥',true),365)
 assert.equal(parseField('۲۴'),2400)
 v[0].hours[0]=''
 assert.deepEqual(calculate(sample(),v).map(x=>x.kwh),[null,6.66])
})
test('changes follow model IDs, not order or finish. Malformed storage is rejected',()=>{
 const s=sample(),v=defaults()
 v[0].hours[0]='3'
 const stored=decode(JSON.stringify({version:1,plans:v}))
 s.items.reverse();s.items.at(-1).c=2
 assert.equal(calculate(s,stored)[0].rows.at(-1).kwh,0.81)
 for(const raw of ['{}','bad','{"version":1,"plans":[null,{}]}',JSON.stringify({version:1,plans:[{days:'1',hours:{'17':'3'}},v[1]]})])assert.throws(()=>decode(raw))
})
