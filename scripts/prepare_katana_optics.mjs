import {createRequire} from 'node:module';
import {resolve} from 'node:path';
const sharp=createRequire(import.meta.url)('sharp'),src=resolve(process.argv[2]||'../generated_images'),input=n=>resolve(src,n);
async function alpha(name){const r=await sharp(input(name)).ensureAlpha().raw().toBuffer({resolveWithObject:true});for(let j=3;j<r.data.length;j+=4)if(r.data[j]<7)r.data[j]=0;return r;}
const blade=await alpha('exec-042c41e2-0e2c-4748-8eab-65753b9b984d.png');
await sharp(blade.data,{raw:blade.info}).webp({quality:92,alphaQuality:100,effort:5}).toFile('web/52-sakura-katana-hero.webp');
const fx=await alpha('exec-06c9b10b-743b-467d-96a4-47353ff1242d.png');
await sharp(fx.data,{raw:fx.info}).webp({quality:92,alphaQuality:100,effort:5}).toFile('web/52-sakura-katana-optics.webp');
await sharp(input('exec-96548df6-7476-48c9-ba5a-3ea3f8a21bfc.png')).resize(1440,810,{fit:'cover'}).webp({quality:88,effort:5}).toFile('web/52-sakura-katana-bg.webp');
await sharp(input('exec-4d110390-fb73-432d-988d-8534c620bcc6.png')).resize(1440,720,{fit:'cover'}).webp({quality:88,effort:5}).toFile('web/52-sakura-katana-floor.webp');
const flowers=await alpha('exec-0819b12e-1857-43f9-8df2-3ca4a8688a9a.png');
const fs=await sharp(flowers.data,{raw:flowers.info}).png().toBuffer();
for(const [i,rect] of [[0,[0,205,746,454]],[1,[753,20,601,643]],[2,[1372,119,800,560]]]){
 const [left,top,width,height]=rect;
 await sharp(fs).extract({left,top,width,height}).resize(450,450,{fit:'inside'}).webp({quality:91,alphaQuality:100,effort:5}).toFile('web/52-sakura-katana-flower'+(i?i+1:'')+'.webp');
}
