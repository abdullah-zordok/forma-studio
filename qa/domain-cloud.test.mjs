import assert from 'node:assert/strict'
import test from 'node:test'
import {fixture} from './fixture.mjs'
import {project} from '../server/domain.ts'
import {tables} from '../server/config.ts'
import {studioDesk,item} from '../desk.ts'
test('all configured rows, accurate accessory and variant totals and repeat save',()=>{
 const f=fixture(),p=project(f,null)
 assert.deepEqual(p.state,f)
 assert.deepEqual(project(p.state,p.state),p)
 for(const name of tables)assert(p.tables[name].length,name)
 assert.equal(p.tables.orders[0].total,(849+40+70+89+99)*2)
 assert.equal(p.tables.inventory.find(x=>x.variant==='arc-2-1').remaining,3)
 assert.equal(p.tables.carts[0].total,2465)
 assert.equal(p.tables.comparisons[1].space.results[1].dx,0)
 assert.equal(p.tables.comparisons[2].listening[2].gap,-36000)
})
test('strict schema, prices, invalid wires, models, stock, overflow and incompatible carts',()=>{
 for(const mutate of [x=>x.k.price=1,x=>x.cart.desk.limit=1,x=>x.saved[0].kit.a=[6],x=>x.k.a=[0,0],x=>x.cart.total=0,x=>x.arc.ids=[0,2],x=>x.comparisons[0].workspace[0]='-1',x=>x.orders[0].purchase.kit={d:1,c:2,p:0,q:1,a:[]},x=>x.desk.items[1].wire={length:20,bends:[{x:800,y:2}]},x=>x.saved[0].name='test',x=>x.big='x'.repeat(524289)]){
 const f=fixture();mutate(f);assert.throws(()=>project(f,null))
 }
})
test('immutable demo orders, remaining inventory and pair charged once',()=>{
 const f=fixture(),copy=structuredClone(f)
 copy.orders[0].purchase.kit.q=1
 assert.throws(()=>project(copy,f))
 copy.orders=[];assert.throws(()=>project(copy,f))
 copy.orders=[...f.orders,...f.orders];assert.throws(()=>project(copy,null))
 copy.orders=f.orders;copy.cart={kind:'kit',kit:{...copy.k,q:4}}
 assert.throws(()=>project(copy,null))
 copy.k.q=4
 copy.cart={kind:'desk',desk:studioDesk(item(10))}
 assert.equal(project(copy,null).tables.bundles[0].inStock,false)
 assert.equal(project(copy,null).tables.carts[0].total,3265)
})
