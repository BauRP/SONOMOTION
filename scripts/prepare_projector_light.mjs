// Original photographic optical texture atlas and separate dark background.
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
const sharp=createRequire(import.meta.url)('sharp'),src=resolve(process.argv[2]||'../generated_images');
const {data,info}=await sharp(resolve(src,'exec-984516d3-b0c4-4468-a74a-9b589f4b1358.png')).ensureAlpha().raw().toBuffer({resolveWithObject:true});
if(info.width!==1536||info.height!==1024||info.channels!==4)throw Error('Unexpected atlas dimensions');
for(let i=3;i<data.length;i+=4)if(data[i]<5)data[i]=0;
// Feather the lower optical cone boundary, preserving its bright central axis.
for(let y=438;y<493;y++)for(let x=0;x<1536;x++)data[(y*1536+x)*4+3]*=(493-y)/55;
await sharp(data,{raw:info}).webp({quality:91,alphaQuality:100,effort:5}).toFile('web/48-film-projector-light-art.webp');
await sharp(resolve(src,'exec-423108c8-df82-4f08-9747-8205b71aef88.png')).resize(1440,810,{fit:'cover'}).webp({quality:87,effort:5}).toFile('web/48-film-projector-bg.webp');
