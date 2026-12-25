import {createRequire} from 'node:module';
import {resolve} from 'node:path';
const sharp=createRequire(import.meta.url)('sharp'),root=resolve(process.argv[2]||'../generated_images'),src=n=>resolve(root,n),out=n=>'web/58-dj-deck-'+n+'.webp';
async function alpha(n){const r=await sharp(src(n)).ensureAlpha().raw().toBuffer({resolveWithObject:true});for(let i=3;i<r.data.length;i+=4)if(r.data[i]<6)r.data[i]=0;return sharp(r.data,{raw:r.info}).png().toBuffer();}
const wheels=await alpha('exec-03ddad79-9f0a-4493-a886-3d0efa132daf.png');
for(const [i,left,top,width,height] of [[0,6,4,874,874],[1,893,4,874,874]]){
 await sharp(wheels).extract({left,top,width,height}).resize(720,720).webp({quality:93,alphaQuality:100,effort:5}).toFile(out(i?'wheel2':'wheel'));
}
const art=await alpha('exec-5b9e8889-f68b-4749-9ec2-547a4f5468f4.png');
await sharp(art).webp({quality:93,alphaQuality:100,effort:5}).toFile(out('deck-optics'));
const deck=await alpha('exec-060ee17b-26f3-4ed0-a9c8-c3eb5f9b2287.png');
await sharp(deck).extract({left:0,top:174,width:1672,height:602}).webp({quality:94,alphaQuality:100,effort:5}).toFile(out('hero'));
await sharp(src('exec-599addd9-5afb-466d-8647-bddf2d8b4bc4.png')).resize({width:1600}).webp({quality:93,effort:5}).toFile(out('bg'));
