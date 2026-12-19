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

import {remaining,restock,available,amount} from '../commerce.ts'
test('reconcile only on confirmation, stock and pair',()=>{
 const f=fixture(),cart={kind:'kit',kit:{...f.k,q:4}}
 assert.equal(remaining(f.k,f.orders),3)
 assert(!available(cart,f.orders))
 const repaired=restock(cart,f.orders)
 assert.equal(cart.kit.q,4)
 assert.equal(amount(repaired),3441)
 assert.equal(project({...f,cart:repaired},null).tables.carts[0].total,3441)
 assert.equal(amount({kind:'desk',desk:studioDesk(item(10))}),3265)
})

test('desk selections exclude only exact owned variants or add-ons',()=>{
 const f=fixture()
 f.cart.desk.limit=3000
 f.cart.desk.items[0].a=[4]
 f.cart.owned=['arc-0-0']
 const quote=project(f,null).tables.carts[0]
 assert.equal(quote.total,1715)
 assert.equal(quote.lines[0].total,99)
 f.cart.owned=['arc-0-0:4']
 assert.equal(project(f,null).tables.carts[0].total,2465)
 for(const owned of [['arc-0-1'],['arc-0-0:3'],['arc-0-0','arc-0-0']]){
 f.cart.owned=owned;assert.throws(()=>project(f,null))
 }
 f.cart={kind:'desk',desk:studioDesk(item(10)),owned:['pulse-duo-0-0']}
 assert.equal(amount(f.cart),3265-1099)
})

import {eligible,deskPurchase} from '../commerce.ts'
test('stock alternative cannot bypass desk cap, owned matches exact parts after edits',()=>{
 const f=fixture()
 f.orders=[0,1].map(c=>({id:crypto.randomUUID(),purchase:{kind:'kit',kit:{d:0,c,p:0,q:5,a:[]}}}))
 const proposed=restock(f.cart,f.orders)
 assert.equal(amount(proposed),2505)
 assert(!eligible(proposed,f.orders))
 assert.throws(()=>project({...f,cart:proposed},null))
 assert.equal(amount(f.cart),2465)
 const stereo=studioDesk(item(10)),owned=['pulse-duo-0-0']
 assert.equal(amount(deskPurchase(stereo,owned)),2166)
 stereo.items.filter(x=>x.d>=10).forEach(x=>x.c=1)
 assert.equal(amount(deskPurchase(stereo,owned)),3265)
})
