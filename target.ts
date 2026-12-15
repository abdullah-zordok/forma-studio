import {audit,fixes} from './check.ts'
import {upgrade} from './upgrade.ts'
import type {Desk} from './desk.ts'

// The catalogue and the desk budget are independent of which units are owned.
export function targetReview(source:Desk,target:Desk,owned:number[],selected=-1){
 const report=audit(target),r=upgrade(source,target,owned)
 const issue=report.list[selected]
 const options=issue?fixes(target,issue).map(fix=>{
 const next=upgrade(source,fix.desk,owned)
 const after=audit(fix.desk)
 return {fix,next,after,change:next.total-r.total}
 }):[]
 return {report,r,issue,options}
}
