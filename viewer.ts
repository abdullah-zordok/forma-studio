import * as T from 'three'
import {model,badges} from './model'
import {colors} from './palette'
let renderer:T.WebGLRenderer|undefined
try{
 const canvas=document.createElement('canvas'),context=canvas.getContext('webgl2',{alpha:true,antialias:true})
 if(context)renderer=new T.WebGLRenderer({canvas,context,alpha:true,antialias:true})
}catch{}
export const flat=!renderer
const mask=document.createElement('canvas')
mask.width=mask.height=128
const pixels=mask.getContext('2d',{willReadFrequently:true})!
const scene=new T.Scene(),cam=new T.OrthographicCamera(-3,3,3,-3,.1,100)
cam.position.z=10
scene.add(new T.HemisphereLight(0xffffff,0xbac0c5,1.85))
for(const [x,y,z,v] of [[-4,5,3,2.5],[3,2,-4,3],[5,-1,3,.85]]){
 const l=new T.DirectionalLight(0xffffff,v);l.position.set(x,y,z);scene.add(l)}
const start=-.71
let angle=start,zoom=1,spread=0,focus=-1,cleanup=()=>{},paint=()=>{}
export const stop=()=>cleanup()
export function move(step:number){angle+=step;focus=-1;zoom=1;paint()}
export function reset(){cancelAnimationFrame(frame);angle=start;zoom=1;focus=-1;spread=0;expanded=false;paint()}
export function magnify(){zoom=zoom===1?1.38:1;focus=-1;paint()}
export function target(i:number){focus=i;angle=i<0?start:i===2?.48:-.32;zoom=i<0?1:1.82;paint()}
let frame=0,expanded=false
export function explode(on:boolean){
 cancelAnimationFrame(frame)
 expanded=on
 const from=spread,to=Number(on),t=performance.now()
 function tick(){const k=matchMedia('(prefers-reduced-motion: reduce)').matches?1:Math.min(1,(performance.now()-t)/500)
 spread=from+(to-from)*k*k*(3-2*k);paint();if(k<1)frame=requestAnimationFrame(tick)}
 tick()}
export function separated(){return expanded}
const cache=new Map<string,HTMLCanvasElement>()
export function draw(el:HTMLElement,kind:number,c:number,p:number,small=false,air=false,mini=false){
 const canvas=document.createElement('canvas');el.prepend(canvas)
 const ctx=canvas.getContext('2d')!,pins=[...el.querySelectorAll<HTMLElement>('.pin')]
 const key=[kind,air,mini,c,p,el.clientWidth,el.clientHeight,devicePixelRatio].join(':')
 const cached=small&&cache.get(key)
 if(cached){canvas.width=cached.width;canvas.height=cached.height;ctx.drawImage(cached,0,0);return}
 const obj=model(kind,c,p,air,mini),root=obj.root
 const ray=new T.Raycaster()
 let width=0,height=0
 function render(){
 if(!small){
 el.classList.toggle('closeup',zoom>1)

 const level=document.getElementById('level')
 if(level){
 const text=zoom.toFixed(1)+'×'
 if(level.textContent!==text)level.textContent=text
 level.parentElement!.setAttribute('aria-pressed',String(zoom>1))
 }
 el.parentElement!.querySelector('[data-a="explode"]')?.setAttribute('aria-pressed',String(expanded))
 if(focus<0)el.parentElement!.querySelector('aside')!.hidden=true
 }
 const w=el.clientWidth,h=el.clientHeight
 if(!w||!h)return
 width=w;height=h
 const ratio=Math.min(Math.max(devicePixelRatio,!small&&zoom>1?1.5:1),2)
 canvas.width=w*ratio;canvas.height=h*ratio
 const a=small?start:angle,s=small?0:spread
 root.rotation.order='YXZ';root.rotation.y=kind===2?a+.39:a;root.rotation.z=kind===0?-.135:0
 if(kind<2)root.rotation.x=.18
 obj.layers.forEach(([g,v])=>g.position.x=v*s)
 const size=Math.max(kind===0?4.91:5.3,(kind===0?4.66+s*1.35:5.55)*h/w)/(small?1:zoom)
 root.position.set(0,kind?0:.04,0);root.updateMatrixWorld()
 if(!small&&obj.points[focus])root.position.addScaledVector(obj.points[focus].getWorldPosition(new T.Vector3()).setZ(0),-.88).y+=w<550?.68:.28
 cam.top=size/2;cam.bottom=-cam.top;cam.right=cam.top*w/h;cam.left=-cam.right;cam.updateProjectionMatrix()
 if(renderer){
 scene.add(root);renderer.setSize(canvas.width,canvas.height,false);renderer.render(scene,cam);ctx.drawImage(renderer.domElement,0,0);scene.remove(root)
 }else{
 ctx.translate(canvas.width/2,canvas.height/2);ctx.scale(canvas.height/size,canvas.height/size)
 const graphite='#252d33',finish=colors[c],fabric=p?'#636f78':'#31393f'
 function rect(x:number,y:number,w:number,h:number,r:number,color:string){
 ctx.fillStyle=color;ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill()}
 function oval(x:number,y:number,rx:number,ry:number,color:string){
 ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,2*Math.PI);ctx.fill()}
 if(!kind){
 const r=1.43*(.42+.58*Math.abs(Math.cos(a)))
 if(!small&&focus!==-1)ctx.translate(-r*.84,-1.35)
 ctx.strokeStyle=finish;ctx.lineWidth=air?.125:.235;ctx.beginPath();ctx.ellipse(0,.2,r,1.99,0,Math.PI,2*Math.PI);ctx.stroke()
 for(const b of [-1,1]){
 ctx.save();ctx.translate(b*r,.88+b*Math.sin(a)*-.13);ctx.scale(b,air?.82:1);ctx.rotate(-.12)
 rect(-.14,-1.17,.28,.6,.1,finish)
 oval(-.24-s*.59,0,.42,.92,fabric)
 oval(-.33-s*.59,0,.23,.65,'#15191b')
 oval(.07,0,.27,.87,graphite)
 oval(.34+s*.58,0,.44,.92,finish)
 oval(.4+s*.58,0,.3,.71,'#ffffff22')
 ctx.save();ctx.translate(.36+s*.58,0);ctx.scale(b,1);ctx.drawImage(badges[c?1:0],-.17,-.17,.34,.34);ctx.restore()
 rect(.06+s*.58,-.04,.06,.24,.025,graphite);rect(.11+s*.58,.42,.14,.065,.025,graphite)
 ctx.restore()}}
 else if(kind===1){
 ctx.scale(.65+.35*Math.abs(Math.cos(a)),1)
 rect(-2,-1,4,2,.42,finish);rect(-1.89,-.85,3.78,1.76,.36,graphite)
 for(let x=-1.65;x<1.7;x+=.1)for(let y=-.67;y<.76;y+=.1)oval(x,y,.022,.022,'#657079')
 rect(-.3,-.1,.6,.28,.04,finish)
 }else if(kind===3){oval(0,0,1.16,1.95,finish);rect(-.18,-1.32,.36,.75,.16,graphite)}
 else if(kind===4){rect(-1.82,-1.42,3.64,2.84,.38,finish);for(let i=0;i<4;i++)rect(-1.45+i*.8,.68,.59,.26,.1,graphite)}
 else{
 ctx.rotate(a*.13);rect(-2.4,-1,4.8,2,.16,finish)
 for(let i=0;i<12;i++)for(let j=0;j<5;j++)rect(-2.31+i*.387,-.91+j*.37,.35,.325,.04,i===0&&!j?'#0057d9':i>9?graphite:'white')
 }
 }
 if(!pins.length)return
 pixels.clearRect(0,0,128,128);pixels.drawImage(canvas,0,0,128,128)
 const maskData=pixels.getImageData(0,0,128,128).data
 const occupied=(x:number,y:number)=>maskData[4*(Math.floor(x*128/w)+128*Math.floor(y*128/h))+3]>45
 // Reserve the tool strips even when the zoomed canvas fills the stage.
 const stage=el.parentElement!
 const tools=stage.querySelector<HTMLElement>('.tools')!
 const head=stage.querySelector<HTMLElement>('.stageHead')!
 const topLimit=Math.max(24,head.offsetTop+head.offsetHeight-el.offsetTop+26)
 const bottomLimit=Math.min(h-24,tools.offsetTop-el.offsetTop-27)
 const labels:number[][]=[]
 const anchors=obj.points.map(o=>{
 const v=o.getWorldPosition(new T.Vector3()).project(cam)
 return [(1+v.x)*w/2,(1-v.y)*h/2]
 })
 function distance(x:number,y:number,u:number,v:number,px:number,py:number){
 const dx=u-x,dy=v-y
 const t=Math.max(0,Math.min(1,((px-x)*dx+(py-y)*dy)/(dx*dx+dy*dy||1)))
 return Math.hypot(px-x-t*dx,py-y-t*dy)
 }
 pins.forEach((btn,i)=>{
 const pos=obj.points[i].getWorldPosition(new T.Vector3()),v=pos.clone().project(cam)
 ray.set(pos.clone().add(new T.Vector3(0,0,10)),new T.Vector3(0,0,-1))
 const hit=ray.intersectObject(root)[0]
 btn.hidden=!renderer||(focus!==-1?focus!==i:!!(hit&&hit.distance<9.945))
 const x=(v.x+1)*w/2,y=(1-v.y)*h/2
 btn.hidden ||= x<8||x>w-8||y<10||y>h-8
 if(btn.hidden)return
 let bx=x,by=y,score=Infinity
 const compact=w<560
 // Scan outward around the projected anchor for a clear, reachable label.
 for(let r=compact?54:85;r<=Math.max(w,h);r+=14){
 if(r>score)break
 for(let j=0;j<32;j++){
 const theta=j*Math.PI/16,dx=r*Math.cos(theta),dy=r*Math.sin(theta)
 const u=x+dx,v=y+dy
 if(u<24||u>w-24||v<topLimit||v>bottomLimit||(focus>=0&&v>h-(compact?180:112))||labels.some(([a,b])=>Math.hypot(a-u,b-v)<57))continue
 let cost=r+(i===2?dx:-dx)*.24+(i===1?-dy:dy)*.2
 if(focus<0){
 if(!kind&&i===0&&dy>0)cost+=85
 if(!kind&&i===2&&dy<0)cost+=48
 if(anchors.some(([ax,ay],j)=>j!==i&&(distance(x,y,u,v,ax,ay)<13||Math.hypot(ax-u,ay-v)<36)))cost+=240
 for(const [lx,ly,ax,ay] of labels){
 if(distance(x,y,u,v,lx,ly)<27||distance(ax,ay,lx,ly,u,v)<27)cost+=200
 const cross=(a:number,b:number,c:number,d:number,e:number,f:number)=>(c-a)*(f-b)-(d-b)*(e-a)
 if(cross(x,y,u,v,ax,ay)*cross(x,y,u,v,lx,ly)<0&&cross(ax,ay,lx,ly,x,y)*cross(ax,ay,lx,ly,u,v)<0)cost+=220
 }
 }
 for(let n=0;n<8;n++)if(occupied(u+22*Math.cos(n*.785),v+22*Math.sin(n*.785)))cost+=52
 for(let n=1;n<10;n++)if(occupied(x+dx*n/10,y+dy*n/10))cost+=4
 if(cost<score){score=cost;bx=u;by=v}
 }
 }
 if(!Number.isFinite(score)){btn.hidden=true;return}
 labels.push([bx,by,x,y])
 btn.style.left=bx+'px';btn.style.top=by+'px'
 btn.classList.toggle('focused',focus===i)
 const line=btn.querySelector('line')!,dot=btn.querySelector('circle')!
 for(const [axis,amount] of [['x',x-bx],['y',y-by]] as const){
 line.setAttribute(axis+'2',String(amount));dot.setAttribute('c'+axis,String(amount))}
 })
 }
 function dispose(){root.traverse(m=>{if(m instanceof T.Mesh){m.geometry.dispose();m.material.map?.dispose();m.material.dispose()}})}
 if(small){render();dispose();if(cache.size>26)cache.clear();cache.set(key,canvas);return}
 paint=render
 const observer=new ResizeObserver(()=>{
  if(width!==el.clientWidth||height!==el.clientHeight)render()
 })
 observer.observe(el);render()
 let last:number|null=null
 canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);last=e.clientX}
 canvas.onpointermove=e=>{if(last!==null){move((e.clientX-last)*.01);last=e.clientX}}
 canvas.onlostpointercapture=()=>last=null
 el.onkeydown=e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();move(e.key==='ArrowLeft'?-.25:.25)}}
 cleanup=()=>{observer.disconnect();dispose();paint=()=>{}}
}
export const selected=()=>focus
