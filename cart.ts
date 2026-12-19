import {Box,Download,ShoppingBag} from 'lucide'
import {devices,price,type Kit} from './domain.ts'

const t=(ar:string,en:string)=>document.documentElement.lang==='ar'?ar:en
type CartUI={
 printIcon:string
 heading:(title:string)=>string
 summary:(kit:Kit)=>string
 icon:(shape:typeof Box)=>string
 B:(action:string,label:string,cls:string)=>string
}
export function basket(cart:Kit|null,actions:string,{heading,summary,icon,B,printIcon}:CartUI){
 return '<div class="cartHeading">'+heading(t('سلّة تجريبية','Demo cart'))+B('library',icon(Box)+t('باقاتي','Saved kits'),'outline')+'</div>'+(cart?`<div class="split">${summary(cart)}<div class="cartTools">${B('edit',t('تعديل الباقة','Edit kit'),'primary')}${B('print',printIcon+t('طباعة الملخص','Print summary'),'outline')}${B('download',icon(Download)+t('تنزيل المواصفات','Download specs'),'outline')}${B('remove',t('إفراغ السلة','Clear cart'),'more')}${actions}</div></div>`:'<section class="emptyCart">'+icon(ShoppingBag)+'<h2>'+t('السلة فارغة','Your cart is empty')+'</h2><p>'+t('اختر جهازًا وملحقاته، ثم احفظ الباقة في السلة.','Choose a device and accessories, then save the kit to your cart.')+'</p>'+B('go/kit',t('كوّن باقتك','Build your kit'),'primary')+'</section>'+actions)
}

type SpecUI={
 finish:()=>string[]
 pads:()=>string[]
 specs:(i:number)=>string[][]
 money:(n:number)=>string
}
export function download(cart:Kit,{finish,pads,specs,money}:SpecUI){
 const link=document.createElement('a')
 link.href=URL.createObjectURL(new Blob(['\ufeff',t('تجريبي','Demo'),' · ',devices[cart.d].name,'\n',finish()[cart.c],' ',devices[cart.d].kind?'':pads()[cart.p],'\n',specs(cart.d).map(row=>row.join(' — ')).join('\n').replace(/<[^>]+>/g,''),'\n',money(price(cart)).replace(/<[^>]+>/g,'')],{type:'text/plain;charset=utf-8'}));link.download='Forma.txt';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000)
}
