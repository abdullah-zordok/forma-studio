export const devices=[
 {id:'arc',name:'Arc One',price:849,weight:[0.25,'kg'],battery:42,ports:['charge','audio'],kind:0},
 {id:'pro',name:'Arc Pro',price:1149,weight:[250,'g'],battery:60,ports:['charge','audio','hires'],kind:0},
 {id:'pulse',name:'Pulse Mini',price:449,weight:[510,'g'],battery:18,ports:['charge'],kind:1},
 {id:'grid',name:'Grid 75',price:629,weight:[720,'g'],battery:null,ports:['charge','data'],kind:2},
 {id:'air',name:'Arc Air',price:599,weight:[178,'g'],battery:32,ports:['charge','audio'],kind:0},
 {id:'glide',name:'Glide',price:229,weight:[78,'g'],battery:96,ports:['charge','data'],kind:3},
 {id:'mini',name:'Grid Mini',price:479,weight:[455,'g'],battery:72,ports:['charge','data'],kind:2},
 {id:'port',name:'Port 4',price:269,weight:[180,'g'],battery:null,ports:['output'],kind:4},
 {id:'frame24',name:'Frame 24',price:999,weight:[3.9,'kg'],battery:null,ports:['HDMI','DP','AC'],kind:5},
 {id:'frame32',name:'Frame 32',price:1799,weight:[6.4,'kg'],battery:null,ports:['HDMI','HDMI','DP','AC'],kind:5},
 {id:'pulse-duo',name:'Pulse Duo',price:1099,weight:[2.4,'kg'],battery:null,ports:['charge','audio'],kind:1}
] as const
export const extras=[
 {name:'Link Audio',price:89,cap:'audio',plug:'USB-C'},
 {name:'Link Data',price:59,cap:'data',plug:'USB-C'},
 {name:'Link Power',price:49,cap:'charge',plug:'USB-C'},
 {name:'Shell Case',price:139,models:[0,1,4]},
 {name:'Air Pads',price:99,models:[0]},
 {name:'Link Studio',price:149,cap:'hires',plug:'USB-C'},
 {name:'Link Mini',price:39,cap:'charge',plug:'Micro USB'},
 {name:'Link X',price:69,plug:'USB-C'},
 {name:'Glide Grip',price:39,models:[5]},
 {name:'Mini Sleeve',price:79,models:[6]},
 {name:'Lift',price:229,models:[8,9]}
]
export type Kit={d:number,c:number,p:number,a:number[],q:number}
export const fresh=():Kit=>({d:0,c:0,p:0,a:[],q:1})
export function check(d:number,i:number){
 const x=extras[i]
 if(screen(d)&&x.plug)return 'plug'
 if(i===2)return d===7?'function':'included'
 if(x.models)return x.models.includes(d)?'ok':'model'
 if(x.plug!=='USB-C')return 'plug'
 if(!x.cap)return 'unknown'
 return (devices[d].ports as readonly string[]).includes(x.cap)?'ok':'function'
}
export const grams=([n,u]:readonly [number,string])=>u==='kg'?n*1000:n
export const stock=(k:Kit)=>k.d===1&&k.c===2?0:5
export const price=(k:Kit)=>devices[k.d].price+[0,0,40][k.c]+k.p*70
export const total=(k:Kit)=>(price(k)+k.a.reduce((s,i)=>s+(check(k.d,i)==='ok'?extras[i].price:0),0))*k.q
export function valid(k:Kit){
 return !!k&&[k.c,k.p,k.d,k.q].every(Number.isInteger)&&!!devices[k.d]&&k.c>=0&&k.c<3&&k.p>=0&&k.p<=(devices[k.d].kind?0:1)&&Array.isArray(k.a)&&new Set(k.a).size===k.a.length&&k.a.every(i=>Number.isInteger(i)&&extras[i]&&check(k.d,i)==='ok')&&k.q>=1&&k.q<=5
}
export function change(k:Kit,d:number):Kit{
 return {...k,d,p:devices[d].kind?0:k.p,a:k.a.filter(i=>check(d,i)==='ok')}
}

export const editions=[0,1,4]
export type Use='work'|'travel'|'music'
export const uses:Use[]=['work','travel','music']
export type Goal={use:Use,limit:number}
export const goalValid=(goal:Goal)=>!!goal&&uses.includes(goal.use)&&Number.isSafeInteger(goal.limit)&&goal.limit>0&&goal.limit<=99999
const bundles:Record<Use,number[][]>={
 work:[[3,1],[3]],
 travel:[[4,3],[4]],
 music:[[1,5],[0,0],[4,0],[4],[2]]
}
export function suggest(goal:Goal){
 if(!goalValid(goal))throw new RangeError('Invalid budget')
 const ranked=bundles[goal.use].map(([d,...a])=>({...fresh(),d,a})).filter(v=>valid(v)&&stock(v))
 const under=ranked.filter(v=>total(v)<=goal.limit)
 const best=under[0]??ranked.reduce((a,b)=>total(a)<total(b)?a:b)
 return {best,over:Math.max(0,total(best)-goal.limit)}
}
export type Saved={name:string,kit:Kit,goal:Goal|null}
export const savedValid=(s:Saved)=>!!s&&typeof s.name==='string'&&s.name.trim().length>0&&s.name.length<=36&&valid(s.kit)&&!!stock(s.kit)&&(s.goal===null||goalValid(s.goal))
export const screen=(d:number)=>devices[d]?.kind===5
export const frames=[8,9]
export const lift=10
export const panels=[
 {inches:24,width:54,height:32,base:[22,17],hz:100,res:'1920 × 1080',watts:26},
 {inches:32,width:72,height:42,base:[28,21],hz:144,res:'3840 × 2160',watts:56}
]
export const panel=(d:number)=>panels[d-8]
export const baseSize=(k:Kit)=>k.a.includes(lift)?[18,14]:panel(k.d).base
