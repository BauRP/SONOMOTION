import {createRequire} from 'node:module';
import {resolve} from 'node:path';
const sharp=createRequire(import.meta.url)('sharp'),root=resolve(process.argv[2]||'../generated_images'),src=n=>resolve(root,n),out=n=>'web/53-moon-mountains-'+n+'.webp';
await sharp(src('exec-ad7caa82-a5ee-4de4-a46e-a26f1d7f2859.png')).resize(1440,810,{fit:'fill'}).webp({quality:91,effort:5}).toFile(out('bg'));
await sharp(src('exec-76ebd7c6-8691-4136-8c0a-6d8875644124.png')).resize(810,1440,{fit:'fill'}).webp({quality:90,effort:5}).toFile(out('portrait'));
await sharp(src('exec-e519a06c-57ac-4a69-9df5-2ef41888795e.png')).resize(960,1200,{fit:'fill'}).webp({quality:90,effort:5}).toFile(out('medium-portrait'));
async function alpha(n){const r=await sharp(src(n)).ensureAlpha().raw().toBuffer({resolveWithObject:true});for(let i=3;i<r.data.length;i+=4)if(r.data[i]<7)r.data[i]=0;return await sharp(r.data,{raw:r.info}).png().toBuffer();}
const clouds=await alpha('exec-e0544d74-8014-4434-a477-3199d3d0ae4d.png');
for(let i=0;i<4;i++){
 const left=(i%2)*768,top=Math.floor(i/2)*512;
 await sharp(clouds).extract({left,top,width:768,height:512}).resize(550,367,{fit:'fill'}).webp({quality:88,alphaQuality:100,effort:5}).toFile(out('cloud'+(i?i+1:'')));
}
const light=await alpha('exec-00d66891-a4d8-4953-bae7-3f877483a72d.png');
await sharp(light).webp({quality:92,alphaQuality:100,effort:5}).toFile(out('moonlight'));
