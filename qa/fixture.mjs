import {sample} from '../desk.ts'
import {fresh} from '../domain.ts'
export function fixture(){
 const k={...fresh(),c:2,p:1,a:[0,4],q:2}
 return {v:1,en:true,k,goal:null,saved:[{kit:k,goal:{use:'music',limit:900}}],
 desk:sample(),plans:[{desk:sample()}],cart:{kind:'desk',desk:sample()},
 orders:[{id:'fb51e967-f337-4097-be9a-cf7618d2a01e',purchase:{kind:'kit',kit:{...k}}}],
 comparisons:[{ids:[8,9],diff:false,workspace:['960','1080','944','720','100','200']},{ids:[0,1,4],trip:['7','6','0','100'],diff:false}],
 arc:{ids:[0,4],diff:true}}
}
