// Derive precisely registered window-dimming layers from the original generated
// building artwork. Dark pixels are untouched; only lit cyan/pink glass is dimmed.
import {createRequire} from 'node:module';
const sharp=createRequire(import.meta.url)('sharp');
for(let i=0;i<4;i++){
 const suffix=i?String(i+1):'',file='web/59-neon-coupe-building'+suffix+'.webp';
 const {data,info}=await sharp(file).ensureAlpha().raw().toBuffer({resolveWithObject:true});
 const rgba=Buffer.alloc(data.length),smooth=(a,b,v)=>{const f=Math.max(0,Math.min(1,(v-a)/(b-a)));return f*f*(3-2*f);};
 for(let p=0;p<data.length;p+=4){const [r,g,b,a]=data.subarray(p,p+4),m=Math.max(r,g,b),n=Math.min(r,g,b),v=smooth(68,150,m)*smooth(16,65,m-n);rgba[p]=Math.round(r*.13+3);rgba[p+1]=Math.round(g*.16+5);rgba[p+2]=Math.round(b*.19+8);rgba[p+3]=Math.round(a*v);}
 await sharp(rgba,{raw:info}).webp({quality:93,alphaQuality:100,effort:5}).toFile('web/59-neon-coupe-window-mask'+suffix+'.webp');
}
