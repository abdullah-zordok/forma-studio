import {colors} from './palette'
import type {Item} from './desk'
import {monitor} from './frame-art'
import {devices,screen,baseSize,panel,lift} from './domain.ts'

// Orthographic illustrations use the same finishes and measured footprint as the viewer.
export function top(p:Item,scope='desk'){
 const id=scope+p.d,c=colors[p.c],kind=devices[p.d===11?10:p.d].kind
 const ink='#182026',light='#f9fbfc'
 const ref=(key:string)=>'url(#'+id+key+')'
 const r=(x:number,y:number,w:number,h:number,rad:number,fill:string)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rad}" fill="${fill}"/>`
 const label=(x:number,y:number,s:string,color:string,size=5)=>`<text text-anchor="middle" x="${x}" y="${y}" font-family="Arial,sans-serif" font-weight="600" font-size="${size}" fill="${color}">${s}</text>`
 const repeat=(n:number,f:(i:number)=>string)=>Array.from({length:n},(_,i)=>f(i)).join('')
 const mark=(x:number,y:number,color:string)=>`<image href="/brand/${color===light?'inverse':'mark'}.svg" x="${x-9}" y="${y-9}" width="18" height="18"/>`
 let art='',w=100,h=100
 const casing=ref('shell'),fabric=ref('fabric')
 if(p.d===10||p.d===11){
 w=120;h=140
 art=r(1,1,118,138,16,casing)+r(6,4,108,5,2,ink)+r(1,114,118,25,12,ink)+r(2,116,116,19,9,fabric)+r(72,43,39,46,9,ink)+label(92,77,p.d===10?'L':'R',light,32)+r(43,124,34,4,2,'#55caff')
 }else if(screen(p.d)){
 if(!scope.startsWith('desk'))return monitor(p,false,true)
 const [width,depth]=baseSize(p),span=panel(p.d).width
 return '<svg viewBox="0 0 '+width+' '+depth+'" style="overflow:visible" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="'+id+'metal"><stop stop-color="#798792"/><stop offset=".4" stop-color="'+c+'"/><stop offset="1" stop-color="#64717c"/></linearGradient></defs>'+
 r(0,0,width,depth,1.3,ref('metal'))+r(.5,.5,width-1,depth-1,1,c)+r(width/2-2,2,4,depth-4,1,ink)+r(width/2-1.5,3,3,depth-6,1,'#6e8191')+
 r((width-span)/2,2,span,3,.55,ink)+r((width-span)/2+.3,2.2,span-.6,1.8,.38,ref('metal'))+r((width-span)/2+1,4.65,span-2,.32,.1,'#1987ff')+
 label(width/2,depth-1.2,p.a.includes(lift)?'LIFT':'FORMA',p.c?light:ink,1.45)+'</svg>'
 }else if(kind===2){
 const mini=p.d===6,n=mini?10:12
 w=n*20+10;h=110
 const legends=['1234567890−=','QWERTYUIOP[]','ASDFGHJKL;↵↵','⇧ZXCVBNM,./↑','⌘⌥      ◀▼▶+']
 art=r(0,0,w,h,8,casing)+r(3,3,w-6,h-6,6,'#28323a')+repeat(5,j=>repeat(n,i=>{
 if(j===4&&i>2&&i<8)return ''
 const space=j===4&&i===2,blue=(!i&&!j),dark=i>9||j===4&&!space,x=5+i*20,y=5+j*20,b=space?118:18
 return r(x,y,b,19,3,blue?'#003892':dark?'#111920':'#9da6af')+r(x,y,b,16.5,3,blue?'#0057d9':dark?'#49545d':ref('key'))+label(x+b/2,y+10,space?'':legends[j][i],dark||blue?light:ink,6)
 }))
 }else if(kind===0){
 w=110;h=120
 art=`<path d="M12 83C-15 -14 125 -14 98 83" fill="none" stroke="${ink}" stroke-width="11"/><path d="M11 80C-15 -17 125 -17 99 80" fill="none" stroke="${casing}" stroke-width="8"/>`+
 repeat(2,i=>`<g transform="translate(${i?110:0} 0) scale(${i?-1:1} 1) rotate(-10 23 88)">`+r(11,48,8,22,4,casing)+r(2,60,21,55,10,casing)+r(21,61,23,53,10,p.p?'#565f68':ink)+r(23,62,18,51,9,fabric)+r(8,80,3,13,1,ink)+r(9,96,2,4,1,'#0057d9')+'</g>')
 }else if(kind===1){
 w=150;h=64
 art=r(0,0,w,h,18,casing)+r(3,5,144,54,15,fabric)+r(47,21,56,22,10,ink)+label(60,35,'−',light,10)+label(75,35,'▶',light,9)+label(90,35,'+',light,10)+r(68,51,14,2,1,'#49abff')
 }else if(kind===3){
 w=60;h=104
 art=r(0,0,60,104,28,casing)+`<path d="M30 0v46M2 47q28 12 56 0" fill="none" stroke="#10181e" stroke-width="1"/>`+r(24,13,12,28,6,ink)+repeat(8,i=>r(26,16+i*3,8,1.5,.7,'#98a5b2'))+mark(30,76,p.c?light:ink)
 }else{
 w=100;h=80
 art=r(0,0,100,80,12,casing)+r(3,53,94,25,9,ink)+repeat(4,i=>r(10+i*21,61,16,8,4,'#b2c0cb')+r(11+i*21,62,14,6,3,ink)+r(14+i*21,64,8,2,1,'#228cff'))+mark(50,25,p.c?light:ink)+label(50,43,'45 W',p.c?light:ink,7)
 }
 return `<svg aria-hidden="true" viewBox="0 0 ${w} ${h}" preserveAspectRatio="${scope.startsWith('desk')?'none':'xMidYMid meet'}" xmlns="http://www.w3.org/2000/svg">
 <defs>
 <linearGradient id="${id}shell" x2="1" y2=".28"><stop stop-color="${c}"/><stop offset=".24" stop-color="${c}"/><stop offset=".5" stop-color="${p.c===0?'#f6f9fc':p.c===1?'#53616b':'#4e93ee'}"/><stop offset=".85" stop-color="${c}"/><stop offset="1" stop-color="${p.c===0?'#8898a5':p.c===1?'#222c34':'#074598'}"/></linearGradient>
 <linearGradient id="${id}key" x2="0" y2="1"><stop stop-color="#ffffff"/><stop offset="1" stop-color="#dce4ea"/></linearGradient>
 <pattern id="${id}fabric" width="3" height="3" patternUnits="userSpaceOnUse"><rect width="3" height="3" fill="#242d34"/><circle cx="1" cy="1" r=".82" fill="${p.p?'#8698a5':'#4d5761'}"/></pattern>
 </defs>${art}</svg>`
}
