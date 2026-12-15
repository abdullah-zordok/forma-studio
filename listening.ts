export type Fields=[string,string,string,string]
export const defaults:Fields=['7','6','0','100']
function whole(v:string){
 const digits=v.trim().replace(/[٠-٩۰-۹]/g,x=>String(x.charCodeAt(0)&15))
 return /^\d+$/.test(digits)?Number(digits):NaN
}
export function parseTrip(fields:Fields){
 const [days,hours,minutes,percent]=fields.map(whole)
 const daily=hours*3600+minutes*60
 const errors=[!(days>=1&&days<=365),!(hours>=0&&hours<=24)||daily>86400,!(minutes>=0&&minutes<60)||daily===0,!(percent>=0&&percent<=100)]
 return {errors,plan:errors.some(Boolean)?null:{days,daily,percent,required:days*daily}}
}
export function estimate(plan:NonNullable<ReturnType<typeof parseTrip>['plan']>,hours:number|null|undefined){
 if(hours==null||!Number.isFinite(hours)||hours<=0)return null
 const available=Math.round(hours*36*plan.percent)
 const gap=available-plan.required
 const day=available===0?1:Math.ceil(available/plan.daily)
 const stop=gap<0?{day,elapsed:available-(day-1)*plan.daily}:null
 return {available,gap,stop,cap:Math.min(1440,Math.floor(available/plan.days/60))}
}
