import {createRequire} from 'node:module';
import {resolve} from 'node:path';
const sharp=createRequire(import.meta.url)('sharp');
const source=id=>sharp(resolve(process.argv[2]||'../generated_images','exec-'+id+'.png'));
const save=(name,input)=>input.webp({quality:92,alphaQuality:97}).toFile('web/68-amber-owl-'+name+'.webp');
await save('embers',source('635a2066-0b69-4958-bdaa-269cfcc0573e').resize(1500));
await save('chest',source('cf7dfd37-dccb-4af1-8250-3bf53ba60bf1').trim({threshold:10}).resize(840));
await save('face',source('16af4fb9-4a2b-44ab-a118-c7f6b56531f7').trim({threshold:10}).resize(1000));
// Use the same optical centres as the head. Both eyes share the face's lighting.
const {data,info}=await sharp('web/68-amber-owl-face.webp').extract({left:205,top:266,width:590,height:222}).ensureAlpha().raw().toBuffer({resolveWithObject:true});
for(let y=0;y<info.height;y++)for(let x=0;x<info.width;x++){
 const distance=Math.hypot((Math.abs(x-295)-183)/89,(y-113)/96);
 data[(y*info.width+x)*4+3]=Math.round(255*Math.max(0,Math.min(1,(1-distance)*6)));
}
await save('eyes',sharp(data,{raw:info}));
