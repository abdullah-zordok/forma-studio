import {type Desk,watts} from './desk.ts'
import {panel,screen} from './domain.ts'

// USB draw already includes each physical half of a stereo pair. A monitor
// has a separate AC rating. Port 4's output is not another consumption load.
export const loadWatts=(d:number)=>screen(d)?panel(d).watts:watts[d]
export type Schedule={days:string,hours:Record<number,string>}
export type Scenarios=[Schedule,Schedule]
export const defaults=():Scenarios=>[{days:'30',hours:{}},{days:'30',hours:{}}]
export function hours(s:Schedule,d:number,index:number){
 return s.hours[d]??(index===0?'8':'6')
}
export function parseField(raw:string,days=false){
 const text=raw.trim().replace(/[٠-٩۰-۹]/g,c=>String(c.charCodeAt(0)&15)).replace(/[٫,]/,'.')
 if(!(days?/^\d{1,3}$/:/^\d{1,2}(?:\.\d{1,2})?$/).test(text))return null
 const value=Number(text)
 if(days)return value>=1&&value<=365?value:null
 return value<=24?Math.round(value*100):null
}
export function calculate(desk:Desk,settings:Scenarios){
 return settings.map((s,i)=>{
  const days=parseField(s.days,true)
  const invalid:number[]=[]
  if(days===null)invalid.push(-1)
  let total=0
  const rows=desk.items.map(({d})=>{
   const power=loadWatts(d)
   const duration=power===0?0:parseField(hours(s,d,i))
   if(duration===null)invalid.push(d)
   // Integer hundredths of a watt-hour. Round only when formatting.
   const value=days===null||duration===null?null:power*duration*days
   total+=value??0
   return {d,power,kwh:value===null?null:value/100000}
  })
  return {invalid,rows,kwh:invalid.length?null:total/100000}
 })
}
export function decode(raw:string|null):Scenarios{
 if(raw===null)return defaults()
 const data=JSON.parse(raw)
 if(data?.version!==1||!Array.isArray(data.plans)||data.plans.length!==2)throw Error('Invalid energy plans')
 const plans=defaults()
 for(const [index,s] of plans.entries()){
  const source=data.plans[index]
  if(typeof source?.days!=='string'||parseField(source.days,true)===null||
   !source.hours||typeof source.hours!=='object'||Array.isArray(source.hours))throw Error('Invalid schedule')
  s.days=source.days.trim()
  for(const [id,value] of Object.entries(source.hours)){
   if(!/^([0-9]|1[01])$/.test(id)||typeof value!=='string'||parseField(value)===null)throw Error('Invalid hours')
   s.hours[+id]=value.trim()
  }
 }
 return plans
}
