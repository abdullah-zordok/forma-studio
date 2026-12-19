// Guard against rewriting any part of a newer guest snapshot from a stale tab.
const keys=['forma-book-1','forma-1','forma-layout-1']
const seen=new Map<string,string|null>()
try{for(const key of keys)seen.set(key,localStorage.getItem(key))}catch{}
export function current(){
 try{return keys.every(k=>localStorage.getItem(k)===seen.get(k))}catch{return false}
}
export function store(key:string,raw:string){
 if(!current())throw Error('Stale guest snapshot')
 if(raw!==seen.get(key))localStorage.setItem(key,raw)
 seen.set(key,raw)
}
export function exclusive(work:()=>void){
 return navigator.locks?navigator.locks.request('forma-cart',work):Promise.resolve().then(work)
}

// Write the destination before retiring the previous cart. Do not change the
// in-memory cart until both writes succeed. Avoid undoing concurrent tab edits.
export function replacePair(entries:[string,string][]){
 if(!current())throw Error('Stale cart')
 const written:[string,string,string|null][]=[]
 try{
  for(const [key,value] of entries){
   const previous=seen.get(key)??null
   if(previous===value)continue
   store(key,value)
   written.push([key,value,previous])
  }
 }catch(error){
  for(const [key,value,previous] of written.reverse()){
   if(localStorage.getItem(key)!==value)continue
   if(previous===null)localStorage.removeItem(key)
   else localStorage.setItem(key,previous)
   seen.set(key,previous)
  }
  throw error
 }
}
