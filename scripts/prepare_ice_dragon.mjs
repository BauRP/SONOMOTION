import {createRequire} from 'node:module';
import {resolve} from 'node:path';
const sharp=createRequire(import.meta.url)('sharp'),src=resolve(process.argv[2]||'../generated_images'),input=n=>resolve(src,n);
async function alpha(name){const r=await sharp(input(name)).ensureAlpha().raw().toBuffer({resolveWithObject:true});for(let j=3;j<r.data.length;j+=4)if(r.data[j]<7)r.data[j]=0;return r;}
const hero=await alpha('exec-e62de910-b42b-43f2-a08e-686950721a89.png');
// Feather only the cropped lower neck edge for short and narrow compositions.
for(let y=895;y<hero.info.height;y++)for(let x=0;x<hero.info.width;x++)hero.data[(y*hero.info.width+x)*4+3]*=Math.min(1,(hero.info.height-y)/129);
await sharp(hero.data,{raw:hero.info}).webp({quality:91,alphaQuality:100,effort:5}).toFile('web/50-ice-dragon-hero.webp');
const fx=await alpha('exec-03dc8c2e-c4d2-4db4-81f5-37bfdbc2195e.png'),source=await sharp(fx.data,{raw:fx.info}).png().toBuffer();
await sharp(source).extract({left:0,top:0,width:1536,height:540}).webp({quality:92,alphaQuality:100}).toFile('web/50-ice-dragon-crystal-art.webp');
for(const [i,r] of [[0,[0,548,764,228]],[1,[775,541,761,225]],[2,[0,785,764,239]],[3,[775,773,761,251]]]){
 const [left,top,width,height]=r;await sharp(source).extract({left,top,width,height}).webp({quality:92,alphaQuality:100}).toFile('web/50-ice-dragon-detail'+(i?i+1:'')+'.webp');
}
await sharp(input('exec-1664b833-cb38-4079-9a76-2953a65217af.png')).resize(1440,810,{fit:'cover'}).webp({quality:88,effort:5}).toFile('web/50-ice-dragon-bg.webp');
