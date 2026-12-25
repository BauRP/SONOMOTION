// New independent original wolf, frost spectrum, forest and backdrop.
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
const sharp=createRequire(import.meta.url)('sharp'),src=resolve(process.argv[2]||'../generated_images');
const input=n=>resolve(src,n);
async function alpha(name){const r=await sharp(input(name)).ensureAlpha().raw().toBuffer({resolveWithObject:true});for(let j=3;j<r.data.length;j+=4)if(r.data[j]<7)r.data[j]=0;return r;}
const wolf=await alpha('exec-3c7c4cc6-14cc-48c8-9b46-ed7282f149a0.png');
// Dissolve the lower edge naturally into foreground fog instead of a rectangular cut.
for(let y=850;y<wolf.info.height;y++)for(let x=0;x<wolf.info.width;x++)wolf.data[(y*wolf.info.width+x)*4+3]*=Math.min(1,(wolf.info.height-y)/174);
await sharp(wolf.data,{raw:wolf.info}).webp({quality:91,alphaQuality:100,effort:5}).toFile('web/49-moon-wolf-hero.webp');
// Independent mane section, feather the two anchored cut edges only.
const {data,info}=await sharp(wolf.data,{raw:wolf.info}).extract({left:0,top:100,width:760,height:650}).raw().toBuffer({resolveWithObject:true});
for(let y=0;y<info.height;y++)for(let x=0;x<info.width;x++)data[(y*info.width+x)*4+3]*=Math.min(1,(info.width-x)/100,(info.height-y)/65,y/48);
await sharp(data,{raw:info}).webp({quality:90,alphaQuality:100}).toFile('web/49-moon-wolf-detail.webp');
const ice=await alpha('exec-a7e2a790-bf9d-44d8-a005-655e1259a90b.png');
await sharp(ice.data,{raw:ice.info}).webp({quality:91,alphaQuality:100,effort:5}).toFile('web/49-moon-wolf-frost-art.webp');
const forest=await alpha('exec-7960648d-741b-4d19-8760-9798586d844f.png');
await sharp(forest.data,{raw:forest.info}).extract({left:0,top:450,width:1536,height:574}).webp({quality:90,alphaQuality:100}).toFile('web/49-moon-wolf-forest.webp');
await sharp(input('exec-51b5a097-643f-470d-843a-216cd4779e81.png')).resize(1440,810,{fit:'cover'}).webp({quality:87,effort:5}).toFile('web/49-moon-wolf-bg.webp');
