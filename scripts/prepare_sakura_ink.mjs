// Original generated ink sheet and handmade paper. Source names are recorded
// so the registered sprite rectangles remain reproducible. No reference pixels.
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
const sharp=createRequire(import.meta.url)('sharp'),src=resolve(process.argv[2]||'../generated_images');
const sheet=resolve(src,'exec-4a0a66cf-fe23-42b7-a8b1-b661c1cd3f7d.png');
const paper=resolve(src,'exec-8a3d2589-4db3-44b1-b979-737745d0a50e.png');
const {data,info}=await sharp(sheet).ensureAlpha().raw().toBuffer({resolveWithObject:true});
if(info.width!==1536||info.height!==1024||info.channels!==4)throw Error('Unexpected source art dimensions');
// Clear residual transparent matte only; keep the original brush bristles.
for(let i=3;i<data.length;i+=4)if(data[i]<9)data[i]=0;
await sharp(data,{raw:info}).webp({quality:91,alphaQuality:100,effort:5}).toFile('web/47-ink-sakura-ink-art.webp');
await sharp(paper).resize(1440,810,{fit:'cover'}).modulate({saturation:.67,brightness:.98}).webp({quality:86,effort:5}).toFile('web/47-ink-sakura-bg.webp');
// Individual original plum branch and blossoms, transparent extraction.
const plum=resolve(src,'exec-80135206-74dd-488d-a197-2110dbb6e9dd.png');
const plumRaw=await sharp(plum).ensureAlpha().raw().toBuffer({resolveWithObject:true});
for(let i=3;i<plumRaw.data.length;i+=4)if(plumRaw.data[i]<9)plumRaw.data[i]=0;
const source=await sharp(plumRaw.data,{raw:plumRaw.info}).png().toBuffer();
const crop=(left,top,width,height)=>sharp(source).extract({left,top,width,height});
await crop(0,0,1504,727).resize(1000,484).webp({quality:91,alphaQuality:100}).toFile('web/47-ink-sakura-hero.webp');
await crop(35,820,672,146).webp({quality:91,alphaQuality:100}).toFile('web/47-ink-sakura-branch.webp');
await crop(784,818,114,110).webp({quality:91,alphaQuality:100}).toFile('web/47-ink-sakura-flower.webp');
const blossoms=[];
for(const [left,top,width,height] of [[784,818,114,110],[945,835,100,92],[1080,818,122,109],[1236,839,105,93],[1378,817,120,110]]){
 const i=blossoms.length;blossoms.push({input:await crop(left,top,width,height).resize(120,120,{fit:'contain',background:'#00000000'}).png().toBuffer(),left:i*128+4,top:4});
}
await sharp({create:{width:640,height:128,channels:4,background:'#00000000'}}).composite(blossoms).webp({quality:91,alphaQuality:100}).toFile('web/47-ink-sakura-sprigs.webp');
