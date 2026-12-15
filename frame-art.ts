import {lift,type Kit} from './domain.ts'
let serial=0
const repeat=(n:number,f:(i:number)=>string)=>Array.from({length:n},(_,i)=>f(i)).join('')
export function monitor(k:Kit,rear=false,mini=false){
 const id='fr'+ ++serial
 const big=k.d===9,arm=k.a.includes(lift)
 const [low,mid,high]=[['#78858e','#cad2d8','#f5f9fc'],['#151d23','#3e4852','#79858f'],['#00398c','#1560ba','#68b5ff']][k.c]
 const url=(v:string)=>'url(#'+id+v+')'
 const grad=(key:string,stops:string[],axis='x2="1" y2="0"')=>'<linearGradient id="'+id+key+'" '+axis+'>'+stops.map((c,i)=>'<stop offset="'+i/(stops.length-1)+'" stop-color="'+c+'"/>').join('')+'</linearGradient>'
 const steel=url('steel'),face=url('face'),black='#10171e'
 const rect=(x:number,y:number,w:number,h:number,r:number,fill:string)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"/>`
 const logo=(x:number,y:number,_color:string,scale=1)=>`<image href="/brand/${k.c?'inverse':'mark'}.svg" x="${x-scale*16}" y="${y-scale*16}" width="${32*scale}" height="${32*scale}"/>`
 const text=(x:number,y:number,s:string,c:string,n=12)=>`<text x="${x}" y="${y}" font-size="${n}" fill="${c}" font-family="Arial,sans-serif" text-anchor="middle" font-weight="bold">${s}</text>`
 const waves=big?`<path d="M-50 320C240 810 440 -80 1020 100L1050 680H-50" fill="${url('blue')}"/>
 <path d="M-30 200C360 840 520 12 1040 440V620H-30" fill="${url('deep')}"/>
 ${repeat(mini?14:76,i=>{const f=i/(mini?14:76);return '<path d="M-20 '+(60+f*430)+' C280 '+(970-f*830)+' 645 '+(-490+f*1260)+' 1010 '+(235-f*150)+'" stroke="'+(i%4?'#59ccff':'#c7f1ff')+'" stroke-opacity="'+(.24+f*.5)+'" fill="none" stroke-width="1.4"/>'})}`:
 `<circle cx="711" cy="123" r="199" fill="#ecfaff" opacity=".58"/>
 <path d="M-20 130C330 560 539 330 1050 30V620H-20" fill="${url('ice')}"/>
 <path d="M-10 540C400 -120 440 510 1050 125V620H-10" fill="${url('blue')}"/>
 <path d="M-20 560Q320 450 390 359T1030 259V620H-20" fill="${url('deep')}"/>
 ${repeat(mini?12:55,i=>'<path d="M-50 '+(175+i*8)+' C290 '+(695-i*10)+' 705 '+(-212+i*14)+' 1010 '+(80+i*6)+'" fill="none" stroke="white" stroke-opacity=".43" stroke-width="1.2"/>')}`
 const foot=arm?184:big?335:375
 const stand=`<ellipse cx="500" cy="750" rx="${foot*.8}" ry="16" fill="#233443" opacity=".16" filter="${url('blur')}"/>
 <path d="M${500-foot/2+28} 710h${foot-56}l28 31q0 10 -9 10H${500-foot/2+9}q-9 0 -9 -10Z" fill="${steel}"/>
 <path d="M${500-foot/2+28} 710h${foot-56}l28 29H${500-foot/2}Z" fill="${face}"/>
 ${arm?`<path d="M500 717V637L605 561V350L500 290" fill="none" stroke="#19242d" stroke-width="43" stroke-linejoin="round"/><path d="M500 716V637L605 561V350L500 290" fill="none" stroke="${steel}" stroke-width="33" stroke-linejoin="round"/>${[[500,637],[605,561],[605,350]].map(([x,y])=>'<circle cx="'+x+'" cy="'+y+'" r="24" fill="'+black+'"/><circle cx="'+x+'" cy="'+y+'" r="16" fill="'+mid+'"/>').join('')}`:
 rect(448,317,104,412,10,steel)+rect(460,336,80,388,6,face)+rect(480,624,40,60,20,low)+rect(484,628,32,52,16,'#dfe6eb')}`
 const ports=rect(615,386,302,88,11,'#25333f')+rect(619,390,294,80,8,black)+
 ['AC', 'HDMI', big?'HDMI 2':'', 'DP'].map((port,i)=>{
 if(!port)return ''
 const x=658+i*70
 return text(x,416,port,'#f2f7fb',13)+rect(x-24,428,48,23,4,'#909fac')+rect(x-21,431,42,17,3,'#090f14')+(i?rect(x-15,436,30,5,1,'#556881'):repeat(2,n=>'<circle cx="'+(x-9+n*18)+'" cy="439" r="4" fill="#8294a1"/>'))
 }).join('')
 const back=rect(0,0,1000,580,19,steel)+rect(4,4,992,572,17,face)+
 repeat(mini?0:116,i=>rect(97+i*7,46,3.6,22,1.8,low))+
 rect(58,107,884,397,36,low)+rect(60,108,880,392,35,face)+
 logo(500,172,k.c?'#edf4f9':'#445662',1.55)+
 rect(421,222,158,160,16,low)+rect(426,227,148,150,11,steel)+
 repeat(4,i=>'<circle cx="'+(441+(i%2)*118)+'" cy="'+(242+Math.floor(i/2)*118)+'" r="6" fill="#27333a"/>')+
 rect(110,371,182,71,3,mid)+text(201,399,big?'FRAME   32':'FRAME   24',black,16)+text(201,422,'FORMA    /    STUDIO',black,11)+ports+
 repeat(13,i=>rect(111+i*10,242,5,82,2,low))
 const front=rect(0,0,1000,580,15,steel)+rect(2,2,996,574,14,'#0e141a')+
 `<g clip-path="${url('crop')}">${rect(10,10,980,547,4,url('sky'))}${waves}</g>`+
 rect(2,555,996,23,5,steel)+logo(500,567,k.c?'#fff':'#202932',.62)+rect(951,565,15,3,1,'#0067df')
 return `<svg viewBox="-30 -30 1060 835" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" class="monitorArt">
 <defs>${grad('steel',[low,high,mid,low,mid,high,low])}${grad('face',[mid,high,mid],'x2=".6" y2="1"')}
 ${grad('sky',big?['#05131e','#002969','#0c91dc']:['#f4fbff','#a6e3ff','#428aed'],'x2=".8" y2="1"')}
 ${grad('ice',['#2caef1','#b1f9ff','#248aea'],'x2=".75" y2=".7"')}
 ${grad('blue',['#0050df','#38dfff','#0047cf','#001757'],'x2=".6" y2=".9"')}
 ${grad('deep',['#001437','#0067e7','#001735'],'x2=".84" y2=".5"')}
 <clipPath id="${id}crop">${rect(10,10,980,547,5,'white')}</clipPath>
 <filter id="${id}blur" x="-40%" y="-200%" width="180%" height="500%"><feGaussianBlur stdDeviation="10"/></filter></defs>
 ${rear?back+stand:stand+front}</svg>`
}
