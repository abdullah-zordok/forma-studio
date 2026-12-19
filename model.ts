/// <reference types="vite/client" />
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {colors} from './palette'
import mark from '/brand/mark.svg?inline'
import inverse from '/brand/inverse.svg?inline'

// This module is lazy. Finish both textures before any viewer or thumbnail can draw.
export const badges=await Promise.all([mark,inverse].map(async src=>{
 const image=new Image()
 image.src=src
 await image.decode()
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=128
 canvas.getContext('2d')!.drawImage(image,0,0,128,128)
 return canvas
}))
export function model(kind:number,c:number,p:number,air=false,mini=false){
 const root=new T.Group(), points:T.Object3D[]=[], layers:[T.Group,number][]=[]
 function mat(color:string,metalness=.18,roughness=.44){return new T.MeshStandardMaterial({color,metalness,roughness})}
 const body=mat(colors[c],.57,.26), metal=mat('#aab3b9',.8,.22),ink=mat('#111619'), rubber=mat(p?'#59616a':'#24282c',0,.8),blue=mat('#006bfd'),white=mat('#eeeeee')
 const tex=document.createElement('canvas');tex.width=tex.height=128
 const ctx=tex.getContext('2d')!
 ctx.fillStyle='#aaa';ctx.fillRect(0,0,128,128)
 for(let i=0;i<128;i+=4)for(let j=0;j<128;j+=4){
 ctx.fillStyle='#333';ctx.fillRect(i+(j%8?1:0),j,2,2)}
 const fabric=new T.CanvasTexture(tex);fabric.wrapS=fabric.wrapT=T.RepeatWrapping;fabric.repeat.set(6,3)
 rubber.bumpMap=fabric;rubber.bumpScale=p?.83:.42;rubber.map=fabric
 fabric.repeat.set(p?3.2:5,1.9)
 fabric.anisotropy=4
 const thread=new T.LineBasicMaterial({color:p?'#c1cbd3':'#919ba3'})
 const satin=mat('#8496a3',.65,.27)
 function add(parent:T.Object3D,geo:T.BufferGeometry,m:T.Material,x=0,y=0,z=0){
 const obj=new T.Mesh(geo,m);parent.add(obj);obj.position.set(x,y,z);return obj}
 function badge(parent:T.Object3D,size:number,x:number,y:number,z:number,dark=!!c){
 const map=new T.CanvasTexture(badges[Number(dark)])
 map.colorSpace=T.SRGBColorSpace
 return add(parent,new T.PlaneGeometry(size,size),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}),x,y,z)}
 // Reuse identical parts only within this scene, including mirrored earcups.
 const shapes=new Map<string,T.BufferGeometry>()
 function shared(key:string,build:()=>T.BufferGeometry){
  if(!shapes.has(key))shapes.set(key,build())
  return shapes.get(key)!
 }
 function box(g:T.Object3D,m:T.Material,w:number,h:number,d:number,r:number,x=0,y=0,z=0){
 return add(g,shared([w,h,d,r].join(),()=>new RoundedBoxGeometry(w,h,d,4,r)),m,x,y,z)}
 function point(g:T.Object3D,x:number,y:number,z:number){let o=new T.Object3D();g.add(o);o.position.set(x,y,z);points.push(o)}
 if(kind===3){
 const dome=new T.SphereGeometry(1,96,48,0,Math.PI*2,0,Math.PI/2)
 const vertices=dome.attributes.position
 for(let i=0;i<vertices.count;i++){
 const x=vertices.getX(i),y=vertices.getY(i),z=vertices.getZ(i)
 vertices.setXYZ(i,1.16*x*(1+.08*z),-.17+.94*y*(1+.16*z),1.96*z)}
 dome.computeVertexNormals()
 add(root,dome,body)
 root.rotation.x=.88
 const foot=add(root,new T.LatheGeometry([[0,-.45],[.87,-.45],[.97,-.37],[1,-.235],[1,-.17],[0,-.17]].map(([r,h])=>new T.Vector2(r,h)),96),ink)
 foot.scale.set(1.16,1,1.96)
 const seam=(path:T.Vector3[])=>add(root,new T.TubeGeometry(new T.CatmullRomCurve3(path),48,.013,7,false),ink)
 seam(Array.from({length:33},(_,i)=>{const a=i*Math.PI/64;return new T.Vector3(0,-.17+.941*Math.sin(a)*(1-.16*Math.cos(a)),-1.96*Math.cos(a))}))
 seam(Array.from({length:65},(_,i)=>{const a=i*Math.PI/64;return new T.Vector3(1.16*Math.cos(a),-.17+.941*Math.sin(a),0)}))
 box(root,ink,.39,.13,1.01,.064,0,.714,-.45)

 const wheel=add(root,new T.CylinderGeometry(.31,.31,.234,48),metal,0,.763,-.46);wheel.rotation.z=1.571
 for(let i=-5;i<=5;i++)box(root,ink,.225,.014,.02,.006,0,.764+.311*Math.cos(i*.216),-.46+.311*Math.sin(i*.216))
 badge(root,.32,0,.743,.87).rotation.x=-1.27
 box(root,ink,.45,.16,.12,.06,0,.005,1.94)
 box(root,metal,.26,.03,.04,.013,0,0,2.005)
 point(root,0,1.09,-.46);point(root,0,0,2.04)
 }else if(kind===4){
 box(root,body,3.6,1.58,2.9,.43)
 box(root,ink,3.28,1.32,.25,.124,0,0,1.38)
 for(let i=0;i<4;i++){
 const x=.7*i-1.05
 box(root,metal,.562,.26,.064,.032,x,0,1.51)
 box(root,ink,.49,.195,.05,.025,x,0,1.54)
 box(root,blue,.36,.052,.035,.017,x,0,1.571)
 box(root,white,.12,.03,.012,.006,x,-.27,1.515)}
 badge(root,.79,0,.8,0).rotation.x=-Math.PI/2
 box(root,blue,.34,.025,.068,.012,1.14,.79,.72)
 root.rotation.x=.54
 point(root,1.14,.82,.72);point(root,.35,0,1.59)
 }else if(kind===1){
 box(root,body,3.9,2,1.65,.48)
 box(root,rubber,3.67,1.77,.58,.29,0,0,.64)
 for(let i=-1;i<=1;i++)box(root,ink,.32,.05,.18,.025,i*.5,1,0)
 box(root,ink,.34,.12,.1,.05,1.05,-.94,.51)
 for(const side of [-1,1]){
 const ring=add(root,new T.TorusGeometry(.57,.042,12,56),metal,side*1.91,0,0);ring.rotation.y=Math.PI/2
 const cone=add(root,new T.CylinderGeometry(.51,.51,.08,48),ink,side*1.93,0,0);cone.rotation.z=Math.PI/2
 box(root,ink,.55,.12,.93,.06,side*1.1,-.99,0)}
 box(root,metal,.53,.24,.08,.04,0,0,.933)
 badge(root,.207,0,0,.983,true)
 box(root,blue,.14,.035,.052,.014,.95,.82,.825)
 point(root,.48,1,0);point(root,1.05,-.94,.55)
 }else if(kind===2){
 root.rotation.x=.87;box(root,body,mini?3.98:4.7,.38,2,.15,mini?-.36:0)
 for(let i=0;i<(mini?10:12);i++)for(let j=0;j<5;j++){
 if(j===4&&i>2&&i<8)continue
 box(root,i===0&&j===0?blue:i>9||mini&&j===4?ink:white,j===4&&i===2?2.15:.335,.2,.33,.052,(j===4&&i===2?4.5:i)*.366-2,.26,j*.36-.72)}
 const legends=document.createElement('canvas');legends.width=1200;legends.height=500
 const lc=legends.getContext('2d')!
 lc.font='bold 33px sans-serif';lc.textAlign='center'
 const rows=['1234567890−=','QWERTYUIOP[]','ASDFGHJKL;↵↵','⇧ZXCVBNM,./↑','⌘⌥      ◀▼▶+']
 for(let j=0;j<5;j++)for(let i=0;i<(mini?10:12);i++){lc.fillStyle=i>9||(!i&&!j)||mini&&j===4?'white':'#202629';lc.fillText(rows[j][i],50+i*100,60+j*100)}
 const glyphs=new T.CanvasTexture(legends);glyphs.anisotropy=8
 add(root,new T.PlaneGeometry(4.392,1.8),new T.MeshBasicMaterial({map:glyphs,transparent:true}),.013,.362,0).rotation.x=-Math.PI/2
 box(root,ink,.34,.1,.08,.04,1.5,0,.99)
 if(mini){for(const part of root.children)part.position.x+=.36}
 point(root,mini?1.65:1.95,.38,-.7);point(root,mini?1.86:1.5,0,1)
 }else{
 // Sweep a rounded rectangular headband cross section around the arch.
 function arch(r:number,w:number,d:number,m:T.Material){
 const shape=new T.Shape(),a=w/2,b=d/2,f=Math.min(a,b)*.9
 shape.moveTo(-a+f,-b);shape.lineTo(a-f,-b);shape.quadraticCurveTo(a,-b,a,-b+f);shape.lineTo(a,b-f);shape.quadraticCurveTo(a,b,a-f,b);shape.lineTo(-a+f,b);shape.quadraticCurveTo(-a,b,-a,b-f);shape.lineTo(-a,-b+f);shape.quadraticCurveTo(-a,-b,-a+f,-b)
 const path=new T.CatmullRomCurve3(Array.from({length:61},(_,i)=>new T.Vector3(r*Math.cos(i*Math.PI/60),.29+r*Math.sin(i*Math.PI/60),0)))
 add(root,new T.ExtrudeGeometry(shape,{extrudePath:path,steps:90,bevelEnabled:false}),m)}
 if(air){arch(1.56,.22,.088,body);arch(1.44,.19,.1,satin)}
 else{arch(1.56,.51,.112,body);arch(1.42,.49,.19,rubber)}
 for(const side of [1,-1]){
 const g=new T.Group();root.add(g);g.scale.x=side
 box(g,body,.18,.54,.54,.085,1.54,.31)
 box(g,ink,.151,.035,.47,.012,1.54,.05)
 box(g,metal,.115,.66,.27,.054,1.54,-.225)
 box(g,ink,.126,.035,.28,.01,1.54,-.22)
 const cup=new T.Group();g.add(cup);cup.position.set(1.41,-.95,0);cup.rotation.z=.158
 if(air){cup.scale.set(.89,.82,.94);cup.position.y=-.75}
 const layer=(offset:number)=>{let group=new T.Group();cup.add(group);layers.push([group,offset]);return group}
 const shell=layer(.53),mesh=layer(-.12),pad=layer(-.65)
 function turn(group:T.Group,m:T.Material,profile:number[][],scale=1.21){
 const geo=shared(JSON.stringify([profile,scale]),()=>{
  const shape=new T.LatheGeometry((profile[0][0]===0?profile.reverse():profile).map(([x,y])=>new T.Vector2(y,-x)),112)
  return shape.rotateZ(Math.PI/2).scale(1,scale,1)
 })
 add(group,geo,m)}
 turn(shell,body,[[0,0],[0,.73],[.02,.78],[.075,.8],[.22,.8],[.31,.78],[.39,.73],[.45,.63],[.482,.49],[.495,0]])
 turn(shell,ink,[[.441,.641],[.458,.637],[.466,.61],[.46,.6]])
 turn(shell,body,[[.459,.616],[.475,.609],[.489,.585],[.51,.49],[.531,.25],[.535,0]])
 turn(shell,metal,[[.07,.8],[.085,.804],[.098,.8]])
 turn(mesh,ink,[[.012,0],[.012,.759],[-.05,.767],[-.087,.742],[-.087,0]])
 turn(mesh,rubber,[[-.09,.52],[-.094,0]])
 turn(pad,rubber,[[-.08,.46],[-.08,.7],[-.12,.77],[-.2,.799],[-.35,.8],[-.445,.77],[-.51,.69],[-.53,.59],[-.51,.49],[-.44,.43],[-.32,.409],[-.17,.42],[-.08,.46]])
 turn(pad,ink,[[-.19,.798],[-.2,.803],[-.212,.802]])
 box(shell,body,.26,.43,.37,.116,.25,.92)
 const pivot=add(shell,new T.CylinderGeometry(.122,.122,.05,40),metal,.38,.972);pivot.rotation.z=1.57
 const stitch:number[]=[]
 for(let n=0;n<100;n++)for(const t of [n,n+.58]){
 const a=t*Math.PI/50;stitch.push(-.257,.803*1.21*Math.cos(a),.803*Math.sin(a))}
 pad.add(new T.LineSegments(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(stitch,3)),thread))
 if(air){
 turn(shell,satin,[[.54,0],[.54,.475],[.512,.5]].reverse())
 const trim=add(shell,new T.TorusGeometry(.483,.028,12,80),metal,.539);trim.rotation.y=1.57;trim.scale.y=1.2
 for(let i=-5;i<=5;i++)box(shell,ink,.024,.034,.68*Math.sqrt(1-i*i/36),.012,.549,i*.08)
 }else badge(shell,.416,.539,0,0).rotation.y=Math.PI/2
 for(let i=-3;i<=3;i++)box(shell,ink,.033,.075,.03,.014,.19,.79,i*.051)
 if(side===1){
 for(const y of [.17,-.14])box(shell,ink,.127,.241,.092,.045,.19,y,.783)
 box(shell,ink,.22,.113,.092,.044,.195,-.553,.642).rotation.x=-.61
 box(shell,metal,.125,.027,.02,.008,.195,-.535,.686)
 box(shell,blue,.053,.056,.034,.015,.195,-.335,.758)
 point(shell,.19,.12,.84);point(shell,.195,-.55,.69);point(pad,-.32,-.08,.82)
 }
 }
 }
 return {root,points,layers}
}
