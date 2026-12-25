import {createRequire} from 'node:module';
import {resolve} from 'node:path';
const sharp=createRequire(import.meta.url)('sharp'),src=resolve(process.argv[2]||'../generated_images'),input=n=>resolve(src,n);
async function alpha(name){const r=await sharp(input(name)).ensureAlpha().raw().toBuffer({resolveWithObject:true});for(let j=3;j<r.data.length;j+=4)if(r.data[j]<7)r.data[j]=0;return r;}
const hero=await alpha('exec-6ed9d736-4f01-455d-af8e-f57d09e1f286.png');
const main=await sharp(hero.data,{raw:hero.info}).resize(1024,1024,{fit:'contain',background:'#00000000'}).raw().toBuffer({resolveWithObject:true});
await sharp(main.data,{raw:main.info}).webp({quality:91,alphaQuality:100,effort:5}).toFile('web/51-shattered-world-hero.webp');
// Registered emissive mask: keep the actual orange/red pigment, never invent new cracks.
const mask=Buffer.from(main.data);
for(let j=0;j<mask.length;j+=4){const r=mask[j],g=mask[j+1],b=mask[j+2],heat=Math.max(0,Math.min(1,(r-Math.max(g,b)-18)/105))*Math.max(0,Math.min(1,(r-60)/160));mask[j+3]=Math.round(mask[j+3]*heat);}
await sharp(mask,{raw:main.info}).webp({quality:92,alphaQuality:100,effort:5}).toFile('web/51-shattered-world-crack-mask.webp');
const fx=await alpha('exec-3e9886cb-873e-4a9b-8d84-4408e824b389.png');
await sharp(fx.data,{raw:fx.info}).webp({quality:92,alphaQuality:100,effort:5}).toFile('web/51-shattered-world-magma-art.webp');
await sharp(input('exec-0f944b5e-7b41-4047-9557-3ef052e7bcba.png')).resize(1440,810,{fit:'cover'}).webp({quality:87,effort:5}).toFile('web/51-shattered-world-bg.webp');
const debris=await alpha('exec-033bcf87-c797-4345-b2af-de710093cae8.png');
await sharp(debris.data,{raw:debris.info}).resize(960,720,{fit:'fill'}).webp({quality:91,alphaQuality:100,effort:5}).toFile('web/51-shattered-world-debris.webp');
