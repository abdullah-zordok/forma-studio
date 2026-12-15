// Two independent enclosures. Artwork is fetched only for the full product view.
export function artwork(color:number,rear:boolean){
 const [light,mid,dark]=[['#fff','#ccd5dc','#798692'],['#798690','#333d46','#161e25'],['#69aff5','#2166ac','#0a3766']][color]
 const linear=(name:string,palette:string[])=>'<linearGradient id="'+name+'">'+palette.map((v,i)=>'<stop offset="'+i/(palette.length-1)+'" stop-color="'+v+'"/>').join('')+'</linearGradient>'
 const circle=(x:number,y:number,r:number,fill:string)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`
 const box=(x:number,y:number,w:number,h:number,r:number,fill:string)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"/>`
 const metal='url(#alloy)',ink='#10181f',text=(x:number,y:number,label:string,size=10)=>`<text x="${x}" y="${y}" font-size="${size}" text-anchor="middle" fill="#e8f1f7" font-family="Arial" letter-spacing="1.5">${label}</text>`
 const screws=[[27,29],[253,29],[27,425],[253,425]].map(([x,y])=>circle(x,y,4,'#677680')+circle(x,y,3,ink)+box(x-2,y-.6,4,1.2,.5,'#89969f')).join('')
 function unit(right:boolean){
 const side=right?'R':'L'
 const rearPlate=box(29,204,222,204,14,'#1f2a33')+screws+circle(140,111,65,ink)+circle(140,111,60,'url(#cone)')+circle(140,111,40,'#070d11')+
 text(140,233,'PULSE DUO  /  '+side,13)+text(140,252,'FORMA   •   12 W')+
 Array.from({length:21},(_,i)=>box(58+i*8,270,4,31,2,'#090f15')).join('')+
 box(45,320,190,71,7,ink)+box(60,337,49,18,9,metal)+box(63,340,43,12,6,'#060c13')+box(69,344,31,4,2,'#69adff')+
 text(84,377,'USB-C',9)+circle(148,346,12,metal)+circle(148,346,8,'#060a10')+text(148,377,'AUX',9)+circle(202,346,11,'#4a5861')+circle(202,346,7,'#111820')+text(202,377,'LINK',9)
 const front=box(11,10,258,432,24,'url(#mesh)')+
 [circle(140,89,65,ink),circle(140,89,63,'url(#cone)'),circle(140,89,38,'#080d12'),circle(140,89,34,'url(#alloy)'),circle(140,89,31,'url(#cap)'),circle(140,89,30,'url(#holes)')].join('')+
 circle(140,275,115,ink)+circle(140,275,112,'url(#rim)')+circle(140,275,108,'url(#suspension)')+circle(140,275,88,'url(#cone)')+
 Array.from({length:23},(_,i)=>`<circle cx="140" cy="275" r="${41+i*2}" stroke="#9badb7" stroke-opacity=".13" stroke-width=".65" fill="none"/>`).join('')+
 circle(140,275,39,ink)+circle(140,275,37,'url(#cap)')+
 '<image href="/brand/inverse.svg" x="36" y="396" width="26" height="26"/>'+text(140,415,side,14)+
 (right?circle(226,408,24,ink)+circle(226,408,20,metal)+circle(226,408,17,'#26323b')+box(225,391,2,10,1,'white'):box(207,406,28,4,2,'#65c6ff'))
 return `<g transform="translate(${right?490:130} 27)">`+box(21,442,238,15,6,ink)+box(0,0,280,452,32,'url(#housing)')+box(4,3,272,445,30,'url(#edge)')+(rear?rearPlate:front)+'</g>'
 }
 return `<svg class="monitorArt" viewBox="0 0 900 520" aria-hidden="true"><defs>
 ${linear('housing',[dark,light,mid,dark])}${linear('edge',[dark,mid,light,mid,dark])}
 ${linear('alloy',['#7c8791','#f1f8fd','#a5b4bf','#616970'])}${linear('rim',[dark,mid,light,dark])}
 <radialGradient id="cap" cx="35%" cy="21%" r="76%"><stop stop-color="#627382"/><stop offset=".52" stop-color="#303b46"/><stop offset="1" stop-color="#0a1016"/></radialGradient>
 <radialGradient id="cone" cx="49%" cy="43%" r="57%"><stop stop-color="#131a20"/><stop offset=".56" stop-color="#212d36"/><stop offset=".95" stop-color="#48535e"/><stop offset="1" stop-color="#171e23"/></radialGradient>
 <radialGradient id="suspension"><stop offset=".78" stop-color="#080e14"/><stop offset=".88" stop-color="#343e46"/><stop offset=".96" stop-color="#141b22"/><stop offset="1" stop-color="#090e11"/></radialGradient>
 <pattern id="mesh" width="5" height="5" patternUnits="userSpaceOnUse"><rect width="5" height="5" fill="#26333d"/><circle cx="2" cy="2" r="1.65" fill="#0d141a"/></pattern>
 <pattern id="holes" width="4" height="4" patternUnits="userSpaceOnUse"><circle cx="1.5" cy="1.5" r="1.25" fill="#070c12"/></pattern>
 <radialGradient id="shadow"><stop stop-color="#142131" stop-opacity=".44"/><stop offset="1" stop-color="#142131" stop-opacity="0"/></radialGradient></defs>
 <ellipse cx="270" cy="485" rx="225" ry="27" fill="url(#shadow)"/><ellipse cx="630" cy="485" rx="225" ry="27" fill="url(#shadow)"/>
 ${unit(false)}${unit(true)}</svg>`
}

